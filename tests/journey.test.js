// End-to-end tests of the server logic (no browser). Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';

process.env.DB_FILE = path.join(os.tmpdir(), `ielts-test-${process.pid}-${Date.now()}.db`);
process.env.AI_PROVIDER = 'none'; // deterministic: rule-based scoring, also exercises the AI-failure path
const { routes } = await import('../server/api.js');
const { db, get, run, all } = await import('../server/db.js');
const { rawToBand, roundOverall, writingBand, analyzeWriting, analyzeSpeaking } = await import('../server/lib/scoring.js');
const { addDays, localDate } = await import('../server/lib/planner.js');

let cookieUser = null;
const call = async (key, { body = {}, params = {}, query = {}, user = cookieUser } = {}) => {
  let sent = null;
  const ctx = { body, params, query, user, req: { socket: { remoteAddress: '127.0.0.1' } }, res: { writeHead() { }, write() { }, end() { }, setHeader() { } }, setSession(id) { cookieUser = { id, email: 'x', name: 'x' }; }, clearSession() { }, send: (s, b) => { sent = b; } };
  const out = await routes[key](ctx);
  return out ?? sent;
};
const waitGraded = async id => { for (let i = 0; i < 100; i++) { const a = get('SELECT status FROM attempts WHERE id=?', id); if (a.status !== 'grading') return a.status; await new Promise(r => setTimeout(r, 30)); } throw new Error('grading timeout'); };

async function newUser(email, { prepDays = 60, minutes = 60, days = [1, 2, 3, 4, 5], testType = 'academic', targets } = {}) {
  cookieUser = null;
  await call('POST /api/auth/register', { body: { email, name: 'Test', password: 'password123', tz: 'UTC' }, user: null });
  const res = await call('PUT /api/profile', { body: { testType, targets: targets || { overall: 7, listening: 7, reading: 7, writing: 7, speaking: 7 }, prepDays, minutesPerDay: minutes, studyDays: days, tz: 'UTC', onboarded: true } });
  return res;
}

async function doDiagnostic(variant = 'quick', quality = 'mixed') {
  const { id } = await call('POST /api/assessments', { body: { kind: 'diagnostic', variant } });
  for (const s of ['listening', 'reading']) {
    const L = await call('POST /api/assessments/:id/sections/:section/start', { params: { id, section: s } });
    const answers = {};
    const { findSet, allQuestions } = await import('../server/lib/content.js');
    for (const set of L.sets) { answers[set.id] = {}; allQuestions(findSet(set.id)).forEach((q, i) => { answers[set.id][q.id] = quality === 'good' || i % 2 === 0 ? (Array.isArray(q.answer) && q.type !== 'multi' ? q.answer[0] : q.answer) : (q.type === 'multi' ? ['C', 'E'] : 'zzz'); }); }
    await call('POST /api/attempts/:id/submit', { params: { id: L.attempt.id }, body: { answers, elapsed: 60 } });
  }
  const W = await call('POST /api/assessments/:id/sections/:section/start', { params: { id, section: 'writing' } });
  const essay = `Whether university should be free is a controversial question. In my opinion, although free tuition widens access, a system of targeted support is fairer.\n\nOn the one hand, free education removes financial barriers for talented students from poor families. For example, many capable young people do not apply because fees are high, which is a waste of talent. Furthermore, graduates usually earn more and therefore pay more tax.\n\nOn the other hand, free university is paid for by all taxpayers, including people who never attend. Moreover, where funding is limited, free places can lead to overcrowded lectures. As a result, quality may fall.\n\nIn conclusion, I believe that low fees combined with generous grants would achieve the same aims at a lower cost to society.`;
  const texts = Object.fromEntries(W.tasks.map(t => [t.task, t.task === 1 ? 'The chart shows cycling rates in five cities. Overall, cycling increased in most cities. In 2010 Amsterdel had 38% and in 2020 it had 41%. Calder rose from 9% to 22%. Dunmore fell slightly from 21% to 20%. Eastvale grew from 5% to 14%, while Brockton increased to 19%.' : essay]));
  await call('POST /api/attempts/:id/submit', { params: { id: W.attempt.id }, body: { texts } });
  await waitGraded(W.attempt.id);
  const S = await call('POST /api/assessments/:id/sections/:section/start', { params: { id, section: 'speaking' } });
  const responses = [...S.speaking.part1, S.speaking.card.card, ...S.speaking.part3].map(q => ({ question: q, transcript: 'Well I think it depends on the situation because some people prefer to live in cities while others enjoy the countryside. For example my brother moved to the city for work and he really likes it although it is expensive.', durationSec: 20, pauses: [0.8, 3.1], confidence: 0.9 }));
  await call('POST /api/attempts/:id/submit', { params: { id: S.attempt.id }, body: { responses } });
  await waitGraded(S.attempt.id);
  return id;
}

test('IELTS band rules', () => {
  assert.equal(roundOverall(6.125), 6); assert.equal(roundOverall(6.25), 6.5); assert.equal(roundOverall(6.75), 7); assert.equal(roundOverall(6.625), 6.5);
  assert.equal(rawToBand('listening', 30).band, 7); assert.equal(rawToBand('reading', 30, 40, 'academic').band, 7); assert.equal(rawToBand('reading', 30, 40, 'general').band, 6);
  assert.equal(rawToBand('listening', 10, 20).scaled, 20);
  assert.equal(writingBand(6, 7), 6.5); // (6 + 2×7)/3 = 6.67 → 6.5 (Task 2 counts double)
  assert.equal(writingBand(7, 6), 6.5); // 6.33 → nearest half band 6.5
  assert.equal(writingBand(5, 6), 5.5); // 5.67 → 5.5
});

test('writing and speaking analysers produce bounded, explained estimates', () => {
  const short = analyzeWriting('I think yes.', { task: 2 });
  assert.ok(short.criteria.ta <= 2);
  const e = analyzeWriting('people is happy. i am agree with this and we must to go. there is many reason.', { task: 2 });
  assert.ok(e.errors.length >= 3, 'detects common grammar errors');
  const s = analyzeSpeaking({ transcript: 'um um I like like my city', durationSec: 30, pauses: [3, 4], confidence: null });
  assert.ok(s.stats.longPauses === 2 && s.criteria.fc <= 5);
  assert.equal(s.stats.pronunciationMeasured, false);
  // No confidence data -> no pronunciation score is invented, and the band uses the other three criteria.
  assert.equal(s.criteria.p, null);
  assert.equal(s.band, roundOverall((s.criteria.fc + s.criteria.lr + s.criteria.gra) / 3));
});

test('full journey: onboarding → diagnostic → report → personalised plan', async () => {
  const prof = await newUser('a@test.com', { prepDays: 60, minutes: 60 });
  assert.ok(prof.profile.computed.studySessions > 30);
  const aid = await doDiagnostic('quick');
  const rep = await call('GET /api/assessments/:id/report', { params: { id: aid } });
  assert.equal(rep.complete, true, 'report complete');
  for (const s of ['listening', 'reading', 'writing', 'speaking', 'overall']) assert.equal(typeof rep.bands[s], 'number');
  assert.ok(rep.disclaimer.includes('not official'));
  const plan = await call('GET /api/plan');
  assert.ok(plan.days.length > 30, 'plan covers remaining days');
  const over = plan.days.filter(d => d.minutes > 60 && !d.tasks.some(t => t.kind === 'mock' || t.carried));
  assert.equal(over.length, 0, 'no regular day exceeds the daily time');
  assert.ok(plan.days.some(d => d.tasks.some(t => t.kind === 'mock')), 'mock checkpoints scheduled');
  const phases = new Set(plan.days.map(d => d.phase)); assert.ok(phases.size >= 4, `phases: ${[...phases]}`);
  const dash = await call('GET /api/dashboard');
  assert.ok(dash.diagnosticDone && dash.todayTasks.length);
});

test('weak skill receives more practice than a strong one', async () => {
  await newUser('b@test.com', { prepDays: 45, minutes: 45, targets: { overall: 7, listening: 6, reading: 6, writing: 7.5, speaking: 6 } });
  await doDiagnostic('quick', 'good'); // strong L/R, rule-capped W
  const plan = await call('GET /api/plan');
  const mins = {}; for (const d of plan.days) for (const t of d.tasks) if (t.kind === 'practice') mins[t.skill] = (mins[t.skill] || 0) + t.minutes;
  assert.ok(mins.writing > mins.listening, `writing ${mins.writing} vs listening ${mins.listening}`);
});

test('very limited time (15 min) and short preparation (5 days)', async () => {
  await newUser('c@test.com', { prepDays: 5, minutes: 15, days: [0, 1, 2, 3, 4, 5, 6] });
  await doDiagnostic('quick');
  const plan = await call('GET /api/plan');
  assert.ok(plan.days.length >= 4);
  for (const d of plan.days) assert.ok(d.minutes <= 15 || d.tasks.some(t => t.kind === 'mock'), `day ${d.date} ${d.minutes} min`);
  assert.ok(plan.days.at(-1).tasks.some(t => t.ref.id === 'exam-day'), 'last day is light revision');
});

test('missed days are redistributed without overloading', async () => {
  await newUser('d@test.com', { prepDays: 40, minutes: 30, days: [0, 1, 2, 3, 4, 5, 6] });
  await doDiagnostic('quick');
  const uid = cookieUser.id; const today = localDate('UTC');
  // pretend the last two days were planned and missed
  for (const d of [addDays(today, -2), addDays(today, -1)]) run("INSERT INTO plan_tasks (user_id,date,phase,kind,skill,title,minutes,ref) VALUES (?,?,?,?,?,?,?,?)", uid, d, 'Skill Development', 'practice', 'writing', 'Writing Task 2 essay', 20, '{"skill":"writing","task":2}');
  run('UPDATE profiles SET last_rollover=? WHERE user_id=?', addDays(today, -1), uid);
  await call('GET /api/dashboard');
  assert.equal(get("SELECT COUNT(*) c FROM plan_tasks WHERE user_id=? AND status='missed'", uid).c, 2);
  const carried = all("SELECT date, minutes FROM plan_tasks WHERE user_id=? AND carried=1", uid);
  assert.ok(carried.length >= 1, 'missed work carried forward');
  assert.equal(new Set(carried.map(c => c.date)).size, carried.length, 'at most one catch-up task per day');
  const perDay = all("SELECT date, SUM(minutes) m FROM plan_tasks WHERE user_id=? AND date>? AND kind!='mock' GROUP BY date", uid, today);
  for (const r of perDay) assert.ok(r.m <= 30 + 6, `day ${r.date} has ${r.m} min`);
});

test('changing the exam date rebuilds the plan', async () => {
  await newUser('e@test.com', { prepDays: 60, minutes: 60 });
  await doDiagnostic('quick');
  const before = (await call('GET /api/plan')).days.length;
  const r = await call('PUT /api/profile', { body: { prepDays: 20 } });
  assert.equal(r.replanned, true);
  const after = await call('GET /api/plan');
  assert.ok(after.days.length < before);
  assert.ok(after.days.every(d => d.date < after.examDate), 'no tasks after the exam');
});

test('incomplete assessment can be resumed and does not produce scores', async () => {
  await newUser('f@test.com');
  const { id } = await call('POST /api/assessments', { body: { kind: 'diagnostic', variant: 'full' } });
  const L = await call('POST /api/assessments/:id/sections/:section/start', { params: { id, section: 'listening' } });
  await call('PUT /api/attempts/:id', { params: { id: L.attempt.id }, body: { state: { answers: { L1: { 1: 'Kowalski' } } }, elapsed: 30 } });
  const again = await call('POST /api/assessments', { body: { kind: 'diagnostic', variant: 'full' } });
  assert.equal(again.resumed, true);
  const resumed = await call('POST /api/assessments/:id/sections/:section/start', { params: { id, section: 'listening' } });
  assert.equal(resumed.attempt.state.answers.L1[1], 'Kowalski', 'answers restored');
  const rep = await call('GET /api/assessments/:id/report', { params: { id } });
  assert.equal(rep.complete, false);
  await assert.rejects(call('POST /api/plan/regenerate'), /diagnostic/i);
});

test('tutor reports AI unavailability honestly and is locked during mocks', async () => {
  await newUser('g@test.com');
  await assert.rejects(call('POST /api/tutor', { body: { message: 'hi' } }), e => e.status === 503);
  await call('POST /api/assessments', { body: { kind: 'mock', variant: 'full' } });
  await assert.rejects(call('POST /api/tutor', { body: { message: 'hi' } }), e => e.status === 423);
});

test('mistakes notebook, vocab SRS and data deletion', async () => {
  await newUser('h@test.com');
  await doDiagnostic('quick');
  const m = await call('GET /api/mistakes');
  assert.ok(m.items.length > 0, 'mistakes recorded');
  const rev = await call('GET /api/mistakes/review', { query: { limit: 3 } });
  const v = await call('GET /api/vocab/due');
  assert.ok(v.cards.length > 0);
  const r = await call('POST /api/vocab/review', { body: { id: v.cards[0].id, rating: 2 } });
  assert.ok(r.interval >= 1);
  await assert.rejects(call('DELETE /api/account', { body: { password: 'wrong' } }), /incorrect/);
  await call('DELETE /api/account', { body: { password: 'password123' } });
  assert.equal(get('SELECT COUNT(*) c FROM mistakes WHERE user_id=?', cookieUser.id).c, 0, 'all personal data deleted');
});

test.after(() => { db.close(); try { fs.unlinkSync(process.env.DB_FILE); } catch { } });

test('General Training Reading opens, resumes with saved answers and submits', async () => {
  await newUser('general-reading@test.com', { testType: 'general' });
  const { id } = await call('POST /api/assessments', { body: { kind: 'diagnostic', variant: 'quick' } });
  const params = { id, section: 'reading' };
  const started = await call('POST /api/assessments/:id/sections/:section/start', { params });
  assert.equal(started.sets[0].id, 'GTA1');
  const attempt = { id: started.attempt.id };
  const answers = { GTA1: { 1: 'B' } };
  await call('PUT /api/attempts/:id', { params: attempt, body: { state: { answers }, elapsed: 10 } });
  const resumed = await call('POST /api/assessments/:id/sections/:section/start', { params });
  assert.equal(resumed.attempt.id, attempt.id);
  assert.deepEqual(resumed.attempt.state.answers, answers);
  await call('POST /api/attempts/:id/submit', { params: attempt, body: { answers, elapsed: 20 } });
  assert.equal(get('SELECT status FROM attempts WHERE id=?', attempt.id).status, 'submitted');
  const { findSet } = await import('../server/lib/content.js');
  for (const id of ['GTA1', 'GTA2', 'GTB1', 'GTB2']) assert.equal(findSet(id)?.id, id);
});

test('custom Writing and Speaking start timed attempts and produce feedback', async () => {
  await newUser('custom-practice@test.com', { testType: 'academic' });
  const writing = await call('POST /api/practice/start', { body: { skill: 'writing', mode: 'exam', task: 2, custom: { text: 'Should cities provide free buses?' } } });
  assert.equal(writing.tasks[0].prompt.text, 'Should cities provide free buses?');
  assert.equal(writing.attempt.state.remaining, 2400);
  const text = 'many people colour their homes. i dont think this is proffitable,however it supports the local economy';
  await call('POST /api/attempts/:id/submit', { params: { id: writing.attempt.id }, body: { texts: { 2: text }, elapsed: 40 } });
  assert.equal(await waitGraded(writing.attempt.id), 'submitted');
  const savedWriting = await call('GET /api/attempts/:id', { params: { id: writing.attempt.id } });
  const task = savedWriting.result.tasks[2];
  assert.ok(task.errors.some(error => error.original === 'proffitable' && error.suggestion === 'profitable'));
  assert.ok(task.errors.some(error => error.original === 'dont' && error.suggestion === "don't"));
  assert.ok(!task.errors.some(error => error.original === 'colour' || error.suggestion === 'cont'));
  assert.match(task.corrected, /^Many people.*\. I don't.*local economy\.$/);
  const speaking = await call('POST /api/practice/start', { body: { skill: 'speaking', part: 'full', mode: 'exam', custom: {
    part1: '1. Where do you live?', cue: 'Describe a visit to a library.\n- When you visited', part3: 'Should libraries offer online courses?'
  } } });
  assert.deepEqual(speaking.speaking.part1, ['Where do you live?']);
  assert.deepEqual(speaking.speaking.card.points, ['When you visited']);
  assert.deepEqual(speaking.speaking.part3, ['Should libraries offer online courses?']);
  assert.equal(speaking.attempt.state.remaining, 900);
  await assert.rejects(call('POST /api/practice/start', { body: { skill: 'speaking', part: '2', mode: 'exam', custom: { cue: ' ' } } }), /cue card/);
  await assert.rejects(call('POST /api/practice/start', { body: { skill: 'writing', mode: 'exam', custom: { text: 'Describe the chart.', image: 'https://example.test/remote.jpg' } } }), /attachment/);
});
