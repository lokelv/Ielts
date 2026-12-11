import { suggestWords } from './lib/spelling.js';
import { all, get, run, J, tx } from './db.js';
import { hashPw, checkPw } from './lib/password.js';
import * as ai from './lib/ai.js';
import { rawToBand, overallBand, writingBand, roundOverall } from './lib/scoring.js';
import { generatePlan, rollover, localDate, addDays, daysBetween, studyDates, currentEstimates, SKILLS, weekday } from './lib/planner.js';
import { logStudy, addXP, award, streak, badgeList, checkBadges, addMistake, reviewMistake, ensureNewCards, reviewCard, harvestVocab, readiness, weeklyChallenges, computeNotifications } from './lib/progress.js';
import { LISTENING, READING, FORMS, TASK1_ACADEMIC, TASK1_GENERAL, TASK2, MODEL_ANSWERS, generateTask2, PART1, CUE_CARDS, EXAMINER, findSet, publicSet, gradeSet, allQuestions, task1Prompt, task2Prompt } from './lib/content.js';
import { evaluateWriting, evaluateSpeaking, followUpQuestion, generateWritingPrompt, generateSet, generateExercises } from './lib/evaluate.js';
import { VOCAB, VOCAB_INDEX } from './content/vocab.js';
import { GRAMMAR, ERROR_TO_LESSON } from './content/grammar.js';
import { LESSONS, LESSON_INDEX } from './content/lessons.js';
import { LISTENING_LESSON_MAP } from './content/listening.js';
import { READING_LESSON_MAP } from './content/reading.js';

const err = (status, message) => Object.assign(new Error(message), { status });
const profileOf = uid => get('SELECT * FROM profiles WHERE user_id=?', uid);
const todayOf = uid => localDate(profileOf(uid)?.tz || 'UTC');
const loginAttempts = new Map();

function publicProfile(p) {
  if (!p) return null;
  const today = localDate(p.tz);
  const days = J(p.study_days, []);
  const sd = p.exam_date ? studyDates(today, p.exam_date, days) : [];
  return {
    testType: p.test_type, targets: J(p.targets, {}), examDate: p.exam_date, minutesPerDay: p.minutes_per_day, studyDays: days, tz: p.tz, onboarded: !!p.onboarded,
    settings: { reminderTime: '18:00', theme: 'system', gamification: true, dailyNewWords: 5, notify: {}, ...J(p.settings, {}) },
    computed: p.exam_date ? { today, daysRemaining: daysBetween(today, p.exam_date), studySessions: sd.length, totalHours: +(sd.length * (p.minutes_per_day || 0) / 60).toFixed(1) } : null
  };
}
function estimateLevel(uid, skill) { const b = currentEstimates(uid).est[skill] ?? 5.5; return b < 5.5 ? 1 : b < 7 ? 2 : 3; }
function hasActiveMock(uid) { return !!get("SELECT id FROM assessments WHERE user_id=? AND kind='mock' AND status='in_progress'", uid); }
function setUsage(uid) {
  const m = {};
  for (const r of all("SELECT content_ref, started_at FROM attempts WHERE user_id=?", uid)) { const c = J(r.content_ref, {}); for (const id of [c.setId, ...(c.sets || [])].filter(Boolean)) { m[id] = m[id] || { n: 0, last: '' }; m[id].n++; m[id].last = r.started_at > m[id].last ? r.started_at : m[id].last; } }
  return m;
}
function generatedSets(uid, skill) { return all("SELECT id, data FROM generated_content WHERE user_id=? AND kind=?", uid, `${skill}-set`).map(r => ({ ...J(r.data), id: `G${r.id}` })); }

function pickSet(uid, skill, { part, testType }) {
  const usage = setUsage(uid);
  const level = estimateLevel(uid, skill);
  let cands = skill === 'listening' ? [...LISTENING, ...generatedSets(uid, 'listening')] : [...READING, ...generatedSets(uid, 'reading')].filter(s => testType === 'general' ? (s.testType === 'general' || s.alsoGeneral) : s.testType === 'academic');
  if (part && skill === 'listening') { const p = cands.filter(s => s.part === +part); if (p.length) cands = p; }
  cands.sort((a, b) => ((usage[a.id]?.n || 0) > 0) - ((usage[b.id]?.n || 0) > 0) || Math.abs((a.difficulty || 2) - level) - Math.abs((b.difficulty || 2) - level) || (usage[a.id]?.last || '').localeCompare(usage[b.id]?.last || ''));
  const s = cands[0];
  return { set: s, repeat: (usage[s.id]?.n || 0) > 0 };
}
function pickPrompt(uid, task, testType) {
  const used = new Set(all("SELECT json_extract(content_ref,'$.promptId') p FROM attempts WHERE user_id=? AND skill='writing'", uid).map(r => r.p));
  const pool = task === 1 ? (testType === 'general' ? TASK1_GENERAL : TASK1_ACADEMIC) : TASK2;
  const level = estimateLevel(uid, 'writing');
  const fresh = pool.filter(p => !used.has(p.id)).sort((a, b) => Math.abs(a.difficulty - level) - Math.abs(b.difficulty - level));
  if (fresh.length) return fresh[0];
  if (task === 2) return generateTask2(Date.now() % 100000);
  return pool[Math.floor(Math.random() * pool.length)];
}

function customText(value, max, label) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) throw err(400, label);
  return value.trim();
}

function customWritingPrompt(input) {
  const text = customText(input.text, 6000, 'Enter a writing prompt of up to 6,000 characters.');
  const image = input.image || null;
  if (image && (typeof image !== 'string' || image.length > 2000000 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(image))) {
    throw err(400, 'The writing attachment must be a supported image under 1.5 MB after resizing.');
  }
  return { id: 'custom-' + Date.now(), text, custom: true, image };
}

function customSpeakingContent(input, part) {
  const lines = (text, label, max) => {
    const items = customText(text, 6000, 'Enter ' + label + ' before starting.').split(/\r?\n/).map(line =>
      line.trim().replace(/^\s*(?:[-•*]\s+|\d{1,2}[.)]\s*)/, '')).filter(Boolean);
    if (!items.length || items.length > max || items.some(item => item.length > 1500)) {
      throw err(400, 'Use 1–' + max + ' lines for ' + label + '.');
    }
    return items;
  };
  const common = { part, custom: true, examiner: EXAMINER, topic: 'Custom speaking practice' };
  if (part === '1' || part === '3') {
    return { ...common, questions: lines(part === '1' ? input.part1 : input.part3, 'the speaking questions', 8) };
  }
  const [card, ...points] = lines(input.cue, 'the cue card', 9);
  const cueCard = { card, points, topic: common.topic, part3: [] };
  if (part === '2') return { ...common, card: cueCard };
  return { ...common, card: cueCard, part1: lines(input.part1, 'Part 1 questions', 8), part3: lines(input.part3, 'Part 3 questions', 8) };
}

function speakingContent(uid, part, quick = false) {
  const usedCards = new Set(all("SELECT json_extract(content_ref,'$.cardId') c FROM attempts WHERE user_id=? AND skill='speaking'", uid).map(r => r.c));
  const usedTopics = all("SELECT json_extract(content_ref,'$.topic') t FROM attempts WHERE user_id=? AND skill='speaking' ORDER BY id DESC LIMIT 6", uid).map(r => r.t);
  const topics = PART1.filter(t => !usedTopics.includes(t.topic));
  const t1 = (topics.length ? topics : PART1)[Math.floor(Math.random() * (topics.length || PART1.length))];
  const cards = CUE_CARDS.filter(c => !usedCards.has(c.id));
  const card = (cards.length ? cards : CUE_CARDS)[Math.floor(Math.random() * (cards.length || CUE_CARDS.length))];
  const home = PART1[0];
  if (part === '1') return { part, topic: t1.topic, questions: t1.questions, examiner: EXAMINER };
  if (part === '2') return { part, cardId: card.id, card, examiner: EXAMINER };
  if (part === '3') return { part, cardId: card.id, topic: card.topic, questions: card.part3, examiner: EXAMINER };
  return { part: 'full', topic: t1.topic, cardId: card.id, examiner: EXAMINER, part1: [...(quick ? [] : home.questions.slice(0, 2)), ...t1.questions.slice(0, quick ? 3 : 4)], card, part3: card.part3.slice(0, quick ? 2 : 4) };
}

// ------------------------------------------------------------------ estimates
function saveEstimate(uid, skill, band, source, measured, refId) { run('INSERT INTO estimates (user_id,skill,band,source,measured,ref_id) VALUES (?,?,?,?,?,?)', uid, skill, band, source, measured ? 1 : 0, refId || null); }
function updatePredicted(uid, skill, band, weight, refId) {
  const { est } = currentEstimates(uid);
  if (est[skill] == null) return;
  const nb = Math.round((est[skill] * (1 - weight) + band * weight) * 4) / 4;
  if (Math.abs(nb - est[skill]) < 0.01) return;
  saveEstimate(uid, skill, nb, 'practice', false, refId);
  const e2 = currentEstimates(uid).est;
  const o = overallBand(e2); if (o != null) saveEstimate(uid, 'overall', o, 'practice', false, refId);
}

// ------------------------------------------------------------------ grading pipeline
function lessonForQ(skill, type) { return skill === 'listening' ? LISTENING_LESSON_MAP[type] : READING_LESSON_MAP[type]; }
function lessonForError(e) {
  const t = `${e.explanation || ''} ${e.category || ''}`.toLowerCase();
  if (/article|"an"|"a" before/.test(t)) return 'articles';
  if (/singular|plural subject|agree/.test(t)) return 'sva';
  if (/fragment|run-on|long sentence|sentence structure/.test(t)) return 'sentence-structure';
  if (/punctuation|capital|comma|space before/.test(t)) return 'punctuation';
  if (/tense|past|present perfect/.test(t)) return 'tenses';
  if (/preposition|"on"|followed by "on"|according to/.test(t)) return 'prepositions';
  return ERROR_TO_LESSON[e.category] || 'common-errors';
}

function gradeLR(attempt, answers) {
  const ref = J(attempt.content_ref, {});
  const p = profileOf(attempt.user_id);
  const sets = ref.sets || [ref.setId];
  let raw = 0, total = 0; const parts = [];
  for (const id of sets) {
    const set = findSet(id, attempt.user_id);
    const g = gradeSet(set, answers?.[id] || {}, { groups: ref.groups });
    raw += g.raw; total += g.total; parts.push({ setId: id, title: set.title, ...g });
  }
  const b = rawToBand(attempt.skill, raw, total, p.test_type);
  return { raw, total, band: b.band, scaled: b.scaled, table: b.table, parts, repeat: !!ref.repeat, partial: total < 40,
    explanation: `${raw}/${total} correct${total !== 40 ? ` (scaled to ${b.scaled}/40)` : ''} → band ${b.band} using the ${b.table} conversion guide.${total < 40 ? ' Estimates from fewer than 40 questions are less reliable.' : ''}` };
}

function postProcess(attempt, result) {
  const uid = attempt.user_id;
  const p = profileOf(uid); const today = localDate(p.tz);
  const ref = J(attempt.content_ref, {});
  const isPractice = attempt.kind === 'practice' || attempt.kind === 'mini';
  if (['listening', 'reading'].includes(attempt.skill)) {
    let correct = 0;
    for (const part of result.parts) for (const r of part.results) {
      run('INSERT INTO qtype_stats (user_id,skill,qtype,correct,total) VALUES (?,?,?,?,1) ON CONFLICT(user_id,skill,qtype) DO UPDATE SET correct=correct+excluded.correct, total=total+1', uid, attempt.skill, r.type, r.correct ? 1 : 0);
      if (r.correct) { correct++; continue; }
      const category = r.note === 'spelling' ? 'spelling' : (r.note === 'blank' && attempt.mode === 'exam') ? 'time' : ['tfng', 'ynng', 'mcq', 'multi', 'heading'].includes(r.type) ? 'comprehension' : 'question-type';
      const optText = r.options ? ` [${r.options.map((o, i) => `${String.fromCharCode(65 + i)}: ${o}`).join(' | ')}]` : '';
      addMistake(uid, { section: attempt.skill, category, qtype: r.type, question: `${r.q}${optText}`, user_answer: Array.isArray(r.given) ? r.given.join(', ') : r.given, correct: Array.isArray(r.answer) ? r.answer.join(' / ') : r.answer, explanation: `${r.explain || ''}${r.evidence ? ` Evidence: "${r.evidence}"` : ''}${r.note === 'word-limit' ? ' Your answer broke the word limit.' : ''}`, lesson_ref: `lesson:${lessonForQ(attempt.skill, r.type)}`, similar_ref: { setId: part.setId, qid: r.id, type: r.type, options: r.options }, source: attempt.kind }, today);
    }
    addXP(uid, correct * 2, `${attempt.skill}-correct`);
    const set = findSet(ref.setId || ref.sets?.[0], uid);
    if (set) harvestVocab(uid, attempt.skill === 'reading' ? set.paragraphs.map(x => x[1]).join(' ') : set.script.map(x => x[1]).join(' '), attempt.skill, today, 3);
    if (isPractice && !result.repeat && result.total >= 8) updatePredicted(uid, attempt.skill, result.band, result.total >= 13 ? 0.25 : 0.15, attempt.id);
  }
  if (attempt.skill === 'writing') {
    for (const t of Object.values(result.tasks || {})) {
      for (const e of (t.errors || []).slice(0, 12)) {
        const cat = e.category === 'spelling' ? 'spelling' : e.category === 'vocabulary' ? 'vocabulary' : 'grammar';
        addMistake(uid, { section: 'writing', category: cat, qtype: `task${t.task}`, question: e.original, user_answer: e.original, correct: e.suggestion, explanation: e.explanation, lesson_ref: cat === 'vocabulary' ? null : `grammar:${lessonForError(e)}`, source: attempt.kind }, today);
      }
      harvestVocab(uid, t.text, 'writing', today, 2);
      if ((t.stats?.words || 0) >= (t.task === 1 ? 75 : 120)) addXP(uid, 15, 'writing');
    }
    if (isPractice && !ref.custom && !ref.micro && result.band != null) updatePredicted(uid, 'writing', result.band, ref.task === 2 ? 0.25 : 0.15, attempt.id);
  }
  if (attempt.skill === 'speaking') {
    for (const e of (result.errors || []).slice(0, 8)) addMistake(uid, { section: 'speaking', category: 'grammar', qtype: `part${ref.part}`, question: e.original, user_answer: e.original, correct: e.suggestion, explanation: e.explanation, lesson_ref: `grammar:${lessonForError(e)}`, source: attempt.kind }, today);
    if ((result.stats?.words || 0) >= 40) addXP(uid, 15, 'speaking');
    if (isPractice && !ref.custom && result.band != null && (result.stats?.words || 0) >= 60) updatePredicted(uid, 'speaking', result.band, 0.2, attempt.id);
  }
  if (attempt.task_id) run("UPDATE plan_tasks SET status='done', completed_at=datetime('now'), result=? WHERE id=? AND user_id=?", JSON.stringify({ band: result.band ?? null, raw: result.raw ?? null, total: result.total ?? null, attemptId: attempt.id }), attempt.task_id, uid);
  if (attempt.assessment_id) {
    run("UPDATE plan_tasks SET status='done', completed_at=datetime('now') WHERE user_id=? AND kind='mock' AND status IN ('pending','missed') AND json_extract(ref,'$.assessmentId')=? AND json_extract(ref,'$.section')=?", uid, attempt.assessment_id, attempt.skill);
    maybeCompleteAssessment(attempt.assessment_id);
  }
  checkBadges(uid);
}

const grading = new Set();
async function gradeAsync(attemptId) {
  if (grading.has(attemptId)) return; grading.add(attemptId);
  try {
    const a = get('SELECT * FROM attempts WHERE id=?', attemptId);
    const st = J(a.state, {}); const sub = st.submission || {}; const ref = J(a.content_ref, {});
    const p = profileOf(a.user_id);
    let result;
    if (a.skill === 'writing') {
      const tasks = {};
      for (const t of ref.tasks) {
        const text = sub.texts?.[t.task] || '';
        const prompt = t.prompt;
        const ev = await evaluateWriting({ text, prompt, task: t.task, testType: p.test_type });
        tasks[t.task] = { ...ev, task: t.task, text, prompt, models: MODEL_ANSWERS[prompt.id] || null, timeSpent: st.timeSpent };
      }
      const t1 = tasks[1]?.taskBand, t2 = tasks[2]?.taskBand;
      const band = ref.micro ? null : writingBand(t1, t2);
      result = { tasks, band, explanation: ref.micro ? 'Paragraph practice — feedback only, no band score.' : t1 != null && t2 != null ? `Writing band = (Task 1 ${t1} + 2 × Task 2 ${t2}) ÷ 3, rounded to the nearest half band = ${band}. Task 2 counts double.` : `Task ${t1 != null ? 1 : 2} criteria average ${t1 ?? t2}, rounded to the nearest half band = ${band}.` };
    } else {
      const ev = await evaluateSpeaking({ responses: sub.responses || [], part: ref.part });
      const typed = (sub.responses || []).filter(r => r.typed).length;
      result = { ...ev, explanation: ev.criteria.p == null ? `Speaking band = average of fluency, vocabulary and grammar (${[ev.criteria.fc, ev.criteria.lr, ev.criteria.gra].join(', ')}) rounded = ${ev.band}. Pronunciation could not be measured, so it is not included.` : `Speaking band = average of four criteria (${[ev.criteria.fc, ev.criteria.lr, ev.criteria.gra, ev.criteria.p].join(', ')}) rounded = ${ev.band}.`, ...(typed ? { typedNote: `${typed} of ${(sub.responses || []).length} answers were typed instead of spoken, so speech rate, pauses and pronunciation could not be measured for them. Treat this band as a rough guide to vocabulary and grammar only.` } : {}) };
    }
    run("UPDATE attempts SET status='submitted', result=?, band=?, submitted_at=COALESCE(submitted_at, datetime('now')) WHERE id=?", JSON.stringify(result), result.band ?? null, attemptId);
    postProcess(get('SELECT * FROM attempts WHERE id=?', attemptId), result);
  } catch (e) {
    console.error('grading failed', attemptId, e);
    run("UPDATE attempts SET status='error', result=? WHERE id=?", JSON.stringify({ error: 'Evaluation failed. You can retry grading.' }), attemptId);
  } finally { grading.delete(attemptId); }
}
export function resumeGrading() { for (const a of all("SELECT id FROM attempts WHERE status='grading'")) gradeAsync(a.id); }

// ------------------------------------------------------------------ assessments
function buildSections(kind, variant, testType, form) {
  const F = FORMS[testType][form];
  const quick = variant === 'quick';
  const t1 = testType === 'general' ? TASK1_GENERAL[form === 'A' ? 0 : 3] : TASK1_ACADEMIC[form === 'A' ? 0 : 1];
  const t2 = TASK2[form === 'A' ? 0 : 2];
  return {
    listening: { sets: quick ? [F.listening[0], F.listening[2]] : F.listening, minutes: quick ? 20 : 35, status: 'todo' },
    reading: { sets: quick ? [F.reading[0]] : F.reading, minutes: quick ? 20 : 60, status: 'todo' },
    writing: { tasks: quick ? [{ task: 2, promptId: t2.id }] : [{ task: 1, promptId: t1.id }, { task: 2, promptId: t2.id }], minutes: quick ? 40 : 60, status: 'todo' },
    speaking: { plan: quick ? 'quick' : 'full', minutes: quick ? 8 : 14, status: 'todo' }
  };
}
function maybeCompleteAssessment(aid) {
  const a = get('SELECT * FROM assessments WHERE id=?', aid);
  if (!a || a.status === 'completed') return;
  const secs = J(a.sections, {});
  const bands = {}; const detail = {};
  for (const s of SKILLS) {
    if (!secs[s]?.attemptId) return;
    const at = get('SELECT status, result, band FROM attempts WHERE id=?', secs[s].attemptId);
    if (!at || at.status !== 'submitted') return;
    bands[s] = at.band; detail[s] = J(at.result, {});
  }
  bands.overall = overallBand(bands);
  const result = { bands, explanation: `Overall = (${SKILLS.map(s => bands[s]).join(' + ')}) ÷ 4 = ${(SKILLS.reduce((x, s) => x + bands[s], 0) / 4).toFixed(3)}, rounded with IELTS rules (.25→.5, .75→next band) = ${bands.overall}.` };
  tx(() => {
    run("UPDATE assessments SET status='completed', result=?, completed_at=datetime('now') WHERE id=?", JSON.stringify(result), aid);
    const prev = currentEstimates(a.user_id).measured;
    for (const s of [...SKILLS, 'overall']) saveEstimate(a.user_id, s, bands[s], a.kind, true, aid);
    if (SKILLS.some(s => prev[s] && bands[s] - prev[s].band >= 0.5)) award(a.user_id, 'improved');
  });
  award(a.user_id, a.kind === 'diagnostic' ? 'first-diagnostic' : 'first-mock');
  addXP(a.user_id, a.variant === 'full' ? 60 : 30, `${a.kind}-complete`);
  const today = localDate(profileOf(a.user_id).tz);
  run("UPDATE plan_tasks SET status='done', completed_at=datetime('now') WHERE user_id=? AND kind='mock' AND status='pending' AND json_extract(ref,'$.assessmentId')=?", a.user_id, aid);
  run('INSERT OR IGNORE INTO notifications (user_id,type,title,body,link,dedupe) VALUES (?,?,?,?,?,?)', a.user_id, 'report', a.kind === 'diagnostic' ? 'Your diagnostic report is ready' : 'Your mock test report is ready', `Estimated overall band: ${bands.overall}`, `#/report/${aid}`, `report:${aid}`);
  try { generatePlan(a.user_id, { today }); } catch (e) { console.warn('plan generation:', e.message); }
}

function assessmentReport(uid, aid) {
  const a = get('SELECT * FROM assessments WHERE id=? AND user_id=?', aid, uid);
  if (!a) throw err(404, 'Assessment not found');
  const p = profileOf(uid); const t = J(p.targets, {});
  const res = J(a.result, {}); const secs = J(a.sections, {});
  const sections = {};
  for (const s of SKILLS) if (secs[s]?.attemptId) { const at = get('SELECT * FROM attempts WHERE id=?', secs[s].attemptId); sections[s] = { attemptId: at.id, status: at.status, band: at.band, result: J(at.result, {}), state: { answers: J(at.state, {}).answers } }; }
  if (a.status !== 'completed') return { assessment: { ...a, sections: secs, result: res }, sections, complete: false };
  const bands = res.bands;
  const gaps = Object.fromEntries([...SKILLS, 'overall'].map(s => [s, +((t[s] ?? t.overall) - bands[s]).toFixed(1)]));
  const sorted = SKILLS.slice().sort((x, y) => bands[y] - bands[x]);
  const areas = [];
  for (const s of ['listening', 'reading']) {
    const byType = {};
    for (const part of sections[s].result.parts || []) for (const r of part.results) { byType[r.type] = byType[r.type] || { c: 0, n: 0 }; byType[r.type].n++; if (r.correct) byType[r.type].c++; }
    for (const [ty, v] of Object.entries(byType)) if (v.n >= 2 && v.c / v.n < 0.6) areas.push({ skill: s, area: `${cap1(s)}: ${QT_NAMES[ty] || ty} questions (${v.c}/${v.n} correct)`, lesson: lessonForQ(s, ty) });
    const spell = (sections[s].result.parts || []).flatMap(pp => pp.results).filter(r => r.note === 'spelling').length;
    if (spell) areas.push({ skill: s, area: `${cap1(s)}: spelling in completion answers (${spell} near-misses marked wrong)` });
  }
  const crit = (s, names) => { const c = s === 'writing' ? Object.values(sections.writing.result.tasks || {}).map(x => x.criteria) : [sections.speaking.result.criteria]; const avg = {}; for (const k of Object.keys(names)) { const v = c.map(y => y?.[k]).filter(x => x != null); avg[k] = v.length ? v.reduce((x, y) => x + y, 0) / v.length : null; } return avg; };
  const wNames = { ta: 'Task Achievement/Response', cc: 'Coherence & Cohesion', lr: 'Lexical Resource', gra: 'Grammatical Range & Accuracy' };
  const sNames = { fc: 'Fluency & Coherence', lr: 'Lexical Resource', gra: 'Grammatical Range & Accuracy', p: 'Pronunciation (approximate)' };
  const wc = crit('writing', wNames), sc = crit('speaking', sNames);
  const lowest = o => Object.entries(o).filter(([, v]) => v != null).sort((x, y) => x[1] - y[1])[0]; const wLow = lowest(wc); const sLow = lowest(sc);
  areas.push({ skill: 'writing', area: `Writing: ${wNames[wLow[0]]} is your lowest criterion (${wLow[1].toFixed(1)})` });
  areas.push({ skill: 'speaking', area: `Speaking: ${sNames[sLow[0]]} is your lowest criterion (${sLow[1].toFixed(1)})` });
  const today = localDate(p.tz);
  const sd = studyDates(today, p.exam_date, J(p.study_days, []));
  const hoursAvailable = sd.length * p.minutes_per_day / 60;
  // Rough rule of thumb used for planning only: ~40 focused hours per half band per skill (wide individual variation).
  const hoursNeeded = SKILLS.reduce((x, s) => x + Math.max(0, gaps[s]) / 0.5 * 40, 0) / 2;
  const ratio = hoursNeeded ? hoursAvailable / hoursNeeded : Infinity;
  const realism = hoursNeeded === 0 ? { level: 'met', text: 'Your estimated bands already meet your targets. The plan focuses on consistency and exam technique.' }
    : ratio >= 1 ? { level: 'realistic', text: `Your target looks realistic: about ${Math.round(hoursNeeded)} focused hours may be needed and you have about ${Math.round(hoursAvailable)} hours scheduled.` }
      : ratio >= 0.6 ? { level: 'ambitious', text: `Your target is ambitious: roughly ${Math.round(hoursNeeded)} hours may be needed but about ${Math.round(hoursAvailable)} are scheduled. Consider adding study time or days.` }
        : { level: 'unlikely', text: `Your target may be hard to reach in time: roughly ${Math.round(hoursNeeded)} hours may be needed but only about ${Math.round(hoursAvailable)} are scheduled. Consider a later exam date, more daily time, or adjusting the target.` };
  const priorities = SKILLS.filter(s => gaps[s] > 0).sort((x, y) => gaps[y] - gaps[x]).map(s => `${s[0].toUpperCase() + s.slice(1)}: close a ${gaps[s].toFixed(1)}-band gap`);
  if (!priorities.length) priorities.push('Maintain all four skills and practise under timed conditions.');
  return {
    assessment: { id: a.id, kind: a.kind, variant: a.variant, form: a.form, completedAt: a.completed_at }, complete: true, bands, targets: t, gaps,
    strongest: sorted[0], weakest: sorted[sorted.length - 1], areas, priorities, preparation: { hoursNeeded: Math.round(hoursNeeded), hoursAvailable: Math.round(hoursAvailable), studySessions: sd.length, ...realism },
    explanation: res.explanation, sections, writingCriteria: wc, speakingCriteria: sc,
    disclaimer: 'These are practice estimates produced by this app, not official IELTS results. No score is guaranteed.'
  };
}
const cap1 = s => s[0].toUpperCase() + s.slice(1);
const QT_NAMES = { gap: 'Completion', mcq: 'Multiple choice', multi: 'Choose TWO', map: 'Map labelling', match: 'Matching', tfng: 'True/False/Not Given', ynng: 'Yes/No/Not Given', heading: 'Matching headings' };

function startSection(uid, a, section) {
  const secs = J(a.sections, {});
  const sec = secs[section]; if (!sec) throw err(400, 'Unknown section');
  if (sec.attemptId) { const at = get('SELECT * FROM attempts WHERE id=?', sec.attemptId); if (at.status === 'in_progress') return launchPayload(at); throw err(409, 'This section is already submitted.'); }
  let ref;
  if (section === 'listening' || section === 'reading') ref = { sets: sec.sets, assessment: true };
  else if (section === 'writing') ref = { tasks: sec.tasks.map(t => ({ task: t.task, prompt: t.task === 1 ? task1Prompt(t.promptId) : task2Prompt(t.promptId) })), promptId: sec.tasks.map(t => t.promptId).join(',') };
  else ref = speakingContent(uid, 'full', sec.plan === 'quick');
  const id = run('INSERT INTO attempts (user_id,assessment_id,kind,skill,content_ref,mode,state) VALUES (?,?,?,?,?,?,?)', uid, a.id, a.kind, section, JSON.stringify(ref), 'exam', JSON.stringify({ remaining: sec.minutes * 60 })).lastInsertRowid;
  secs[section] = { ...sec, attemptId: id, status: 'in_progress' };
  run('UPDATE assessments SET sections=? WHERE id=?', JSON.stringify(secs), a.id);
  return launchPayload(get('SELECT * FROM attempts WHERE id=?', id));
}

function launchPayload(at) {
  const ref = J(at.content_ref, {});
  const out = { attempt: { id: at.id, kind: at.kind, skill: at.skill, mode: at.mode, status: at.status, state: J(at.state, {}), assessmentId: at.assessment_id, taskId: at.task_id }, ref };
  if (['listening', 'reading'].includes(at.skill)) out.sets = (ref.sets || [ref.setId]).map(id => publicSet(findSet(id, at.user_id), { groups: ref.groups }));
  if (at.skill === 'writing') out.tasks = ref.tasks;
  if (at.skill === 'speaking') out.speaking = ref;
  return out;
}

// ------------------------------------------------------------------ dashboard
function dashboard(uid) {
  const p = profileOf(uid); const today = localDate(p.tz);
  const { est, measured } = currentEstimates(uid);
  const t = J(p.targets, {});
  const todayTasks = all('SELECT * FROM plan_tasks WHERE user_id=? AND date=? ORDER BY ord', uid, today).map(taskOut);
  const upcoming = all("SELECT * FROM plan_tasks WHERE user_id=? AND date>? AND status='pending' ORDER BY date, ord LIMIT 6", uid, today).map(taskOut);
  const wd = weekday(today); const monday = addDays(today, -((wd + 6) % 7));
  const sum = (sql, ...a) => get(sql, ...a).s || 0;
  const time = { today: sum('SELECT SUM(seconds) s FROM study_log WHERE user_id=? AND date=?', uid, today), week: sum('SELECT SUM(seconds) s FROM study_log WHERE user_id=? AND date>=?', uid, monday), total: sum('SELECT SUM(seconds) s FROM study_log WHERE user_id=?', uid) };
  const totalTasks = get("SELECT COUNT(*) c FROM plan_tasks WHERE user_id=?", uid).c;
  const doneTasks = get("SELECT COUNT(*) c FROM plan_tasks WHERE user_id=? AND status='done'", uid).c;
  const mocks = all("SELECT id, kind, variant, result, completed_at FROM assessments WHERE user_id=? AND status='completed' ORDER BY id DESC LIMIT 5", uid).map(r => ({ id: r.id, kind: r.kind, variant: r.variant, at: r.completed_at, bands: J(r.result, {}).bands }));
  const recent = all("SELECT id, kind, skill, band, result, submitted_at, content_ref FROM attempts WHERE user_id=? AND status='submitted' ORDER BY submitted_at DESC LIMIT 6", uid).map(r => { const res = J(r.result, {}); return { id: r.id, kind: r.kind, skill: r.skill, band: r.band, raw: res.raw, total: res.total, at: r.submitted_at }; });
  const weakTypes = all('SELECT skill, qtype, correct, total FROM qtype_stats WHERE user_id=? AND total>=3 ORDER BY 1.0*correct/total LIMIT 4', uid).filter(r => r.correct / r.total < 0.7).map(r => ({ text: `${r.skill}: ${QT_NAMES[r.qtype] || r.qtype} (${Math.round(100 * r.correct / r.total)}% correct)`, link: `#/${r.skill}` }));
  const recurring = all("SELECT category, section, COUNT(*) c FROM mistakes WHERE user_id=? AND status!='mastered' GROUP BY category, section HAVING c>=3 ORDER BY c DESC LIMIT 3", uid).map(r => ({ text: `Recurring ${r.category} mistakes in ${r.section} (${r.c})`, link: '#/mistakes' }));
  const below = SKILLS.filter(s => est[s] != null && est[s] < (t[s] ?? t.overall)).map(s => ({ text: `${s[0].toUpperCase() + s.slice(1)} estimate ${est[s]} vs target ${t[s] ?? t.overall}`, link: `#/${s}` }));
  const history = all("SELECT skill, band, source, measured, created_at FROM estimates WHERE user_id=? ORDER BY id", uid);
  const xp = get('SELECT IFNULL(SUM(amount),0) s FROM xp_events WHERE user_id=?', uid).s;
  const dueVocab = get('SELECT COUNT(*) c FROM vocab_cards WHERE user_id=? AND due<=?', uid, today).c;
  return {
    profile: publicProfile(p), estimates: est, measured, targets: t, daysLeft: p.exam_date ? daysBetween(today, p.exam_date) : null,
    todayTasks, upcoming, time, completion: totalTasks ? Math.round(100 * doneTasks / totalTasks) : 0, tasks: { total: totalTasks, done: doneTasks },
    streak: streak(uid), mocks, recent, attention: [...below, ...weakTypes, ...recurring].slice(0, 6), history, xp, level: Math.floor(Math.sqrt(xp / 50)) + 1,
    readiness: readiness(uid), challenges: weeklyChallenges(uid), badges: badgeList(uid).filter(b => b.earned).slice(-4), dueVocab,
    diagnosticDone: !!get("SELECT id FROM assessments WHERE user_id=? AND kind='diagnostic' AND status='completed'", uid),
    diagnosticInProgress: get("SELECT id FROM assessments WHERE user_id=? AND kind='diagnostic' AND status='in_progress' ORDER BY id DESC", uid)?.id || null,
    mockInProgress: get("SELECT id FROM assessments WHERE user_id=? AND kind='mock' AND status='in_progress' ORDER BY id DESC", uid)?.id || null,
    hasPlan: totalTasks > 0
  };
}
const taskOut = t => ({ ...t, ref: J(t.ref, {}), result: J(t.result, null) });

// ------------------------------------------------------------------ tutor
function tutorSystem(uid) {
  const p = profileOf(uid); const t = J(p.targets, {}); const { est } = currentEstimates(uid);
  const mist = all("SELECT section, category, qtype, COUNT(*) c FROM mistakes WHERE user_id=? AND status!='mastered' GROUP BY section, category, qtype ORDER BY c DESC LIMIT 6", uid);
  const recentMist = all("SELECT section, question, user_answer, correct FROM mistakes WHERE user_id=? ORDER BY id DESC LIMIT 5", uid);
  const recent = all("SELECT skill, band, kind FROM attempts WHERE user_id=? AND status='submitted' ORDER BY id DESC LIMIT 6", uid);
  return `You are a patient, expert IELTS tutor inside a study app that runs on the learner's own computer. Teach the learner how to improve rather than just giving answers: ask guiding questions, explain reasoning, give short examples, then let them try. Keep replies focused and under about 250 words unless asked for more. Use simple language when asked to simplify.
Always describe band scores as estimates. Never claim to be an official IELTS service or guarantee results. Recommend natural, accurate language over rare words.
If asked to create exercises, give 3-6 numbered items and put answers at the end under "Answers" so the learner can try first.
Learner profile: IELTS ${p.test_type === 'general' ? 'General Training' : 'Academic'}; exam date ${p.exam_date}; ${p.minutes_per_day} minutes/day.
Targets: ${JSON.stringify(t)}. Current estimates: ${JSON.stringify(est)}.
Most frequent open mistakes: ${mist.map(m => `${m.section}/${m.category}/${m.qtype || '-'} ×${m.c}`).join('; ') || 'none yet'}.
Recent mistakes: ${recentMist.map(m => `[${m.section}] "${(m.question || '').slice(0, 80)}" answered "${m.user_answer || ''}" (correct: "${m.correct || ''}")`).join('; ') || 'none'}.
Recent activity: ${recent.map(r => `${r.kind} ${r.skill} band ${r.band ?? '—'}`).join('; ') || 'none'}.
The app has these features you can point to: Study Plan, Listening, Reading, Writing, Speaking, Mock Tests, Vocabulary, Grammar, Mistake Notebook, Progress.`;
}

// ------------------------------------------------------------------ ROUTES
export const routes = {
  'GET /api/ai/status': async () => ai.status(true),

  // ---- auth
  'POST /api/auth/register': async (c) => {
    const { email, name, password } = c.body;
    if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw err(400, 'Enter a valid email address.');
    if (!password || password.length < 8) throw err(400, 'Password must be at least 8 characters.');
    if (!name || !name.trim()) throw err(400, 'Enter your name.');
    if (get('SELECT id FROM users WHERE email=?', email.toLowerCase())) throw err(409, 'An account with this email already exists.');
    const id = run('INSERT INTO users (email,name,pw_hash) VALUES (?,?,?)', email.toLowerCase(), name.trim().slice(0, 60), await hashPw(password)).lastInsertRowid;
    run('INSERT INTO profiles (user_id, tz) VALUES (?,?)', id, c.body.tz || 'UTC');
    c.setSession(id);
    return { ok: true };
  },
  'POST /api/auth/login': async (c) => {
    const ip = c.ip || 'local'; const rec = loginAttempts.get(ip) || { n: 0, at: Date.now() };
    if (Date.now() - rec.at > 15 * 60000) { rec.n = 0; rec.at = Date.now(); }
    if (rec.n >= 10) throw err(429, 'Too many attempts. Try again in 15 minutes.');
    const u = get('SELECT * FROM users WHERE email=?', String(c.body.email || '').toLowerCase());
    if (!u || !(await checkPw(String(c.body.password || ''), u.pw_hash))) { rec.n++; loginAttempts.set(ip, rec); throw err(401, 'Email or password is incorrect.'); }
    loginAttempts.delete(ip);
    c.setSession(u.id);
    return { ok: true };
  },
  'POST /api/auth/logout': async (c) => { c.clearSession(); return { ok: true }; },
  'GET /api/auth/me': async (c) => {
    if (!c.user) return { user: null };
    const r = rollover(c.user.id);
    return { user: c.user, profile: publicProfile(profileOf(c.user.id)), rollover: r, ai: await ai.status() };
  },

  // ---- profile & onboarding
  'PUT /api/profile': async (c) => {
    const uid = c.user.id; const b = c.body; const p = profileOf(uid);
    const tz = b.tz || p.tz || 'UTC'; const today = localDate(tz);
    const upd = {};
    if (b.testType) { if (!['academic', 'general'].includes(b.testType)) throw err(400, 'Invalid test type'); upd.test_type = b.testType; }
    if (b.targets) {
      const t = {};
      for (const k of ['overall', ...SKILLS]) { const v = +b.targets[k]; if (!(v >= 1 && v <= 9) || (v * 2) % 1) throw err(400, `Target for ${k} must be 1–9 in 0.5 steps`); t[k] = v; }
      upd.targets = JSON.stringify(t);
    }
    if (b.examDate || b.prepDays) {
      const d = b.examDate || addDays(today, +b.prepDays);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || d <= today) throw err(400, 'The exam date must be in the future.');
      if (daysBetween(today, d) > 730) throw err(400, 'Please choose a date within two years.');
      upd.exam_date = d;
    }
    if (b.minutesPerDay != null) { const m = Math.round(+b.minutesPerDay); if (!(m >= 10 && m <= 360)) throw err(400, 'Daily study time must be 10–360 minutes'); upd.minutes_per_day = m; }
    if (b.studyDays) { const d = [...new Set(b.studyDays.map(Number))].filter(x => x >= 0 && x <= 6); if (!d.length) throw err(400, 'Choose at least one study day'); upd.study_days = JSON.stringify(d.sort()); }
    if (b.settings) upd.settings = JSON.stringify({ ...J(p.settings, {}), ...b.settings });
    upd.tz = tz;
    if (b.onboarded) upd.onboarded = 1;
    const keys = Object.keys(upd);
    if (keys.length) run(`UPDATE profiles SET ${keys.map(k => `${k}=?`).join(',')} WHERE user_id=?`, ...keys.map(k => upd[k]), uid);
    const np = profileOf(uid);
    const planAffecting = ['test_type', 'targets', 'exam_date', 'minutes_per_day', 'study_days'].some(k => k in upd);
    let replanned = false;
    if (planAffecting && get('SELECT COUNT(*) c FROM plan_tasks WHERE user_id=?', uid).c) { try { generatePlan(uid, { today }); replanned = true; } catch (e) { return { profile: publicProfile(np), warning: e.message }; } }
    return { profile: publicProfile(np), replanned };
  },

  // ---- assessments (diagnostic & mock)
  'POST /api/assessments': async (c) => {
    const uid = c.user.id; const p = profileOf(uid);
    const kind = c.body.kind === 'mock' ? 'mock' : 'diagnostic';
    const variant = c.body.variant === 'quick' ? 'quick' : 'full';
    if (!p.test_type) throw err(400, 'Complete onboarding first');
    const existing = get("SELECT id FROM assessments WHERE user_id=? AND kind=? AND status='in_progress'", uid, kind);
    if (existing && !c.body.force) return { id: existing.id, resumed: true };
    if (existing) run("UPDATE assessments SET status='abandoned' WHERE id=?", existing.id);
    let form = 'A';
    if (kind === 'mock') {
      const used = all("SELECT form FROM assessments WHERE user_id=? AND status='completed'", uid).map(r => r.form);
      form = !used.includes('B') ? 'B' : !used.includes('A') ? 'A' : (used.filter(x => x === 'A').length <= used.filter(x => x === 'B').length ? 'A' : 'B');
    }
    const sections = buildSections(kind, variant, p.test_type, form);
    if (c.body.taskId) sections.taskId = +c.body.taskId;
    const id = run('INSERT INTO assessments (user_id,kind,variant,form,test_type,sections) VALUES (?,?,?,?,?,?)', uid, kind, variant, form, p.test_type, JSON.stringify(sections)).lastInsertRowid;
    if (c.body.taskId) run("UPDATE plan_tasks SET ref=json_set(ref,'$.assessmentId',?) WHERE user_id=? AND kind='mock' AND json_extract(ref,'$.mockNo')=(SELECT json_extract(ref,'$.mockNo') FROM plan_tasks WHERE id=?)", id, uid, +c.body.taskId);
    const repeat = kind === 'mock' && all("SELECT id FROM assessments WHERE user_id=? AND status='completed' AND form=?", uid, form).length > 0;
    return { id, form, repeat };
  },
  'GET /api/assessments': async (c) => all('SELECT id, kind, variant, form, status, result, created_at, completed_at FROM assessments WHERE user_id=? ORDER BY id DESC', c.user.id).map(r => ({ ...r, result: J(r.result, null) })),
  'GET /api/assessments/:id': async (c) => {
    const a = get('SELECT * FROM assessments WHERE id=? AND user_id=?', +c.params.id, c.user.id);
    if (!a) throw err(404, 'Not found');
    const secs = J(a.sections, {});
    for (const s of SKILLS) if (secs[s]?.attemptId) secs[s].status = get('SELECT status FROM attempts WHERE id=?', secs[s].attemptId)?.status;
    return { ...a, sections: secs, result: J(a.result, null), repeat: a.kind === 'mock' && !!get("SELECT id FROM assessments WHERE user_id=? AND id<? AND status='completed' AND form=?", c.user.id, a.id, a.form) };
  },
  'POST /api/assessments/:id/sections/:section/start': async (c) => {
    const a = get("SELECT * FROM assessments WHERE id=? AND user_id=? AND status='in_progress'", +c.params.id, c.user.id);
    if (!a) throw err(404, 'Assessment not found or already finished');
    return startSection(c.user.id, a, c.params.section);
  },
  'POST /api/assessments/:id/abandon': async (c) => { run("UPDATE assessments SET status='abandoned' WHERE id=? AND user_id=? AND status='in_progress'", +c.params.id, c.user.id); run("UPDATE attempts SET status='abandoned' WHERE assessment_id=? AND user_id=? AND status='in_progress'", +c.params.id, c.user.id); return { ok: true }; },
  'GET /api/assessments/:id/report': async (c) => assessmentReport(c.user.id, +c.params.id),

  // ---- practice
  'POST /api/practice/start': async (c) => {
    const uid = c.user.id; const p = profileOf(uid); const b = c.body;
    const skill = b.skill; if (!SKILLS.includes(skill)) throw err(400, 'Unknown skill');
    const mode = b.mode === 'exam' ? 'exam' : 'learning';
    const kind = b.kind === 'mini' ? 'mini' : 'practice';
    let ref;
    if (skill === 'listening' || skill === 'reading') {
      let set, repeat = false;
      if (b.setId) { set = findSet(b.setId, uid); if (!set) throw err(404, 'Set not found'); repeat = (setUsage(uid)[set.id]?.n || 0) > 0; }
      else ({ set, repeat } = pickSet(uid, skill, { part: b.part, testType: p.test_type }));
      ref = { setId: set.id, repeat, ...(b.short ? { groups: [0] } : {}) };
    } else if (skill === 'writing') {
      const task = +b.task === 1 ? 1 : 2;
      let prompt = b.custom ? customWritingPrompt(b.custom) : b.prompt && b.prompt.text ? { ...b.prompt, id: b.prompt.id || `AI-${Date.now()}` } : b.promptId ? (task === 1 ? task1Prompt(b.promptId) : task2Prompt(b.promptId)) : null;
      if (!prompt) prompt = pickPrompt(uid, task, p.test_type);
      ref = { tasks: [{ task, prompt }], promptId: prompt.id, task, micro: !!b.micro, custom: !!b.custom };
    } else {
      const part = ['1', '2', '3', 'full'].includes(String(b.part)) ? String(b.part) : '1';
      ref = b.custom ? customSpeakingContent(b.custom, part) : speakingContent(uid, part);
    }
    const minutes = skill === 'reading' ? (b.short ? 10 : 20) : skill === 'writing' ? (ref.micro ? 15 : ref.task === 1 ? 20 : 40) : skill === 'listening' ? 12 : 15;
    const id = run('INSERT INTO attempts (user_id,task_id,kind,skill,content_ref,mode,state) VALUES (?,?,?,?,?,?,?)', uid, b.taskId || null, kind, skill, JSON.stringify(ref), mode, JSON.stringify({ remaining: b.timed || mode === 'exam' ? minutes * 60 : null })).lastInsertRowid;
    return launchPayload(get('SELECT * FROM attempts WHERE id=?', id));
  },
  'GET /api/practice/catalog': async (c) => {
    const uid = c.user.id; const p = profileOf(uid); const usage = setUsage(uid);
    const best = id => get("SELECT MAX(1.0*json_extract(result,'$.raw')/json_extract(result,'$.total')) b FROM attempts WHERE user_id=? AND status='submitted' AND (json_extract(content_ref,'$.setId')=?)", uid, id)?.b;
    const fmt = s => ({ id: s.id, title: s.title, part: s.part, difficulty: s.difficulty, testType: s.testType, generated: !!s.generated, attempts: usage[s.id]?.n || 0, best: best(s.id), questions: allQuestions(s).length });
    return {
      listening: [...LISTENING, ...generatedSets(uid, 'listening')].map(fmt),
      reading: [...READING, ...generatedSets(uid, 'reading')].filter(s => p.test_type === 'general' ? (s.testType === 'general' || s.alsoGeneral) : s.testType === 'academic').map(fmt),
      writing: { task1: (p.test_type === 'general' ? TASK1_GENERAL : TASK1_ACADEMIC), task2: TASK2 },
      speaking: { part1: PART1.map(t => t.topic), cards: CUE_CARDS.map(c2 => ({ id: c2.id, topic: c2.topic })) },
      history: all("SELECT id, kind, skill, mode, band, status, result, content_ref, submitted_at FROM attempts WHERE user_id=? AND status IN ('submitted','grading','error') ORDER BY id DESC LIMIT 60", uid).map(r => { const res = J(r.result, {}); const ref = J(r.content_ref, {}); return { id: r.id, kind: r.kind, skill: r.skill, mode: r.mode, band: r.band, status: r.status, raw: res.raw, total: res.total, title: ref.setId ? findSet(ref.setId, uid)?.title : ref.tasks ? ref.tasks.map(t => `Task ${t.task}`).join(' + ') : ref.part ? `Part ${ref.part}` : r.skill, at: r.submitted_at }; })
    };
  },
  'GET /api/attempts/:id': async (c) => {
    const at = get('SELECT * FROM attempts WHERE id=? AND user_id=?', +c.params.id, c.user.id);
    if (!at) throw err(404, 'Not found');
    const out = launchPayload(at);
    out.attempt.status = at.status; out.attempt.band = at.band;
    // results of assessment sections stay hidden until the whole assessment is complete
    const hide = at.assessment_id && get('SELECT status FROM assessments WHERE id=?', at.assessment_id)?.status !== 'completed';
    out.result = hide ? null : J(at.result, null);
    out.hidden = !!hide;
    if (!hide && ['listening', 'reading'].includes(at.skill) && at.status === 'submitted') out.full = (J(at.content_ref, {}).sets || [J(at.content_ref, {}).setId]).map(id => findSet(id, c.user.id));
    return out;
  },
  'PUT /api/attempts/:id': async (c) => {
    const at = get("SELECT * FROM attempts WHERE id=? AND user_id=? AND status='in_progress'", +c.params.id, c.user.id);
    if (!at) throw err(409, 'This activity is no longer in progress.');
    const st = { ...J(at.state, {}), ...c.body.state };
    const delta = Math.max(0, Math.min(600, +c.body.elapsed || 0));
    run('UPDATE attempts SET state=?, time_spent=time_spent+? WHERE id=?', JSON.stringify(st), delta, at.id);
    logStudy(c.user.id, profileOf(c.user.id).tz, delta);
    return { ok: true };
  },
  'POST /api/attempts/:id/submit': async (c) => {
    const uid = c.user.id;
    const at = get("SELECT * FROM attempts WHERE id=? AND user_id=? AND status IN ('in_progress','error')", +c.params.id, uid);
    if (!at) throw err(409, 'Already submitted.');
    const delta = Math.max(0, Math.min(600, +c.body.elapsed || 0));
    logStudy(uid, profileOf(uid).tz, delta);
    const st = { ...J(at.state, {}), submittedAuto: !!c.body.auto };
    if (['listening', 'reading'].includes(at.skill)) {
      st.answers = c.body.answers || st.answers || {};
      const result = gradeLR(at, st.answers);
      run("UPDATE attempts SET status='submitted', state=?, result=?, band=?, time_spent=time_spent+?, submitted_at=datetime('now') WHERE id=?", JSON.stringify(st), JSON.stringify(result), result.band, delta, at.id);
      postProcess(get('SELECT * FROM attempts WHERE id=?', at.id), result);
      return { id: at.id, status: 'submitted' };
    }
    st.submission = at.skill === 'writing' ? { texts: c.body.texts || st.submission?.texts || {} } : { responses: (c.body.responses || st.submission?.responses || []).map(r => ({ question: String(r.question || '').slice(0, 400), transcript: String(r.transcript || '').slice(0, 6000), durationSec: +r.durationSec || 0, pauses: (r.pauses || []).map(Number).filter(Number.isFinite).slice(0, 200), confidence: r.confidence == null ? null : +r.confidence, part: r.part, typed: !!r.typed })) };
    if (at.skill === 'writing') for (const [k, v] of Object.entries(st.submission.texts)) st.submission.texts[k] = String(v || '').slice(0, 12000);
    run("UPDATE attempts SET status='grading', state=?, time_spent=time_spent+?, submitted_at=datetime('now') WHERE id=?", JSON.stringify(st), delta, at.id);
    gradeAsync(at.id);
    return { id: at.id, status: 'grading' };
  },
  'POST /api/attempts/:id/regrade': async (c) => {
    const at = get("SELECT * FROM attempts WHERE id=? AND user_id=? AND status IN ('error','submitted') AND skill IN ('writing','speaking')", +c.params.id, c.user.id);
    if (!at) throw err(404, 'Not found');
    if (at.status === 'submitted' && at.assessment_id) throw err(400, 'Assessment sections cannot be re-graded.');
    run("UPDATE attempts SET status='grading' WHERE id=?", at.id); gradeAsync(at.id); return { status: 'grading' };
  },
  // Rewrite & resubmit an essay: creates a new practice attempt with the same prompt
  'POST /api/writing/:id/rewrite': async (c) => {
    const at = get("SELECT * FROM attempts WHERE id=? AND user_id=? AND skill='writing'", +c.params.id, c.user.id);
    if (!at) throw err(404, 'Not found');
    const ref = J(at.content_ref, {});
    const id = run('INSERT INTO attempts (user_id,kind,skill,content_ref,mode,state) VALUES (?,?,?,?,?,?)', c.user.id, 'practice', 'writing', JSON.stringify({ ...ref, rewriteOf: at.id }), 'learning', JSON.stringify({ texts: J(at.state, {}).submission?.texts || {}, remaining: null })).lastInsertRowid;
    return launchPayload(get('SELECT * FROM attempts WHERE id=?', id));
  },
  'GET /api/writing/models/:promptId': async (c) => MODEL_ANSWERS[c.params.promptId] || [],
  'POST /api/speaking/followup': async (c) => {
    const q = await followUpQuestion(String(c.body.question || ''), String(c.body.transcript || '').slice(0, 3000));
    if (q) return { question: q, source: 'ai' };
    const card = CUE_CARDS.find(x => x.id === c.body.cardId) || CUE_CARDS[Math.floor(Math.random() * CUE_CARDS.length)];
    const used = c.body.used || [];
    return { question: card.part3.find(x => !used.includes(x)) || 'Why do you think that is?', source: 'bank' };
  },

  // ---- AI generation (local)
  'POST /api/generate/set': async (c) => {
    const skill = c.body.skill === 'listening' ? 'listening' : 'reading';
    const p = profileOf(c.user.id);
    const set = await generateSet(skill, p.test_type, estimateLevel(c.user.id, skill));
    if (!set) throw err(503, (await ai.status()).available ? 'The local AI could not produce a valid set. Please try again.' : 'Generating new sets needs the local AI (Ollama) to be running.');
    const id = run('INSERT INTO generated_content (user_id,kind,data) VALUES (?,?,?)', c.user.id, `${skill}-set`, JSON.stringify(set)).lastInsertRowid;
    return { setId: `G${id}`, title: set.title };
  },
  'POST /api/generate/prompt': async (c) => {
    const p = profileOf(c.user.id); const task = +c.body.task === 1 ? 1 : 2;
    const pr = await generateWritingPrompt(task, p.test_type);
    if (pr) return { prompt: pr, source: 'ai' };
    if (task === 2) return { prompt: generateTask2(Date.now() % 100000), source: 'template' };
    throw err(503, 'Generating new Task 1 prompts needs the local AI. Choose one from the list instead.');
  },
  'POST /api/generate/exercises': async (c) => {
    const out = await generateExercises(String(c.body.topic || 'common IELTS grammar errors').slice(0, 200), currentEstimates(c.user.id).est.overall || 6);
    if (!out) throw err(503, 'Creating new exercises needs the local AI (Ollama). The Grammar Centre has ready-made exercises you can use now.');
    return out;
  },

  // ---- lessons & grammar
  'GET /api/lessons': async (c) => { const done = new Set(all("SELECT json_extract(ref,'$.id') id FROM plan_tasks WHERE user_id=? AND kind='lesson' AND status='done'", c.user.id).map(r => r.id)); return LESSONS.map(l => ({ id: l.id, skill: l.skill, title: l.title, minutes: l.minutes, done: done.has(l.id) })); },
  'GET /api/lessons/:id': async (c) => { const l = LESSON_INDEX[c.params.id]; if (!l) throw err(404, 'Lesson not found'); return l; },
  'POST /api/lessons/:id/complete': async (c) => {
    const uid = c.user.id; logStudy(uid, profileOf(uid).tz, Math.min(1800, +c.body.elapsed || 0));
    if (c.body.taskId) run("UPDATE plan_tasks SET status='done', completed_at=datetime('now'), result=? WHERE id=? AND user_id=?", JSON.stringify({ score: c.body.score ?? null }), +c.body.taskId, uid);
    else run("UPDATE plan_tasks SET status='done', completed_at=datetime('now') WHERE user_id=? AND kind='lesson' AND status='pending' AND json_extract(ref,'$.id')=? AND date<=?", uid, c.params.id, todayOf(uid));
    if ((c.body.score ?? 0) > 0) addXP(uid, 5 + Math.round(5 * c.body.score), 'lesson');
    checkBadges(uid); return { ok: true };
  },
  'GET /api/grammar': async (c) => {
    const rec = all("SELECT lesson_ref, COUNT(*) c FROM mistakes WHERE user_id=? AND lesson_ref LIKE 'grammar:%' AND status!='mastered' GROUP BY lesson_ref", c.user.id);
    const counts = Object.fromEntries(rec.map(r => [r.lesson_ref.split(':')[1], r.c]));
    const scores = Object.fromEntries(all("SELECT json_extract(ref,'$.id') id, MAX(json_extract(result,'$.score')) s FROM plan_tasks WHERE user_id=? AND kind='grammar' AND status='done' GROUP BY id", c.user.id).map(r => [r.id, r.s]));
    const extra = Object.fromEntries(all("SELECT reason, MAX(amount) a FROM xp_events WHERE user_id=? AND reason LIKE 'grammar:%' GROUP BY reason", c.user.id).map(r => [r.reason.split(':')[1], r.a]));
    return GRAMMAR.map(g => ({ id: g.id, title: g.title, summary: g.summary, mistakes: counts[g.id] || 0, recommended: (counts[g.id] || 0) >= 2, bestScore: scores[g.id] ?? (extra[g.id] != null ? null : null), attempted: g.id in scores || g.id in extra })).sort((a, b) => b.mistakes - a.mistakes);
  },
  'GET /api/grammar/:id': async (c) => { const g = GRAMMAR.find(x => x.id === c.params.id); if (!g) throw err(404, 'Not found'); return { ...g, assessment: g.assessment.map(({ answer, explain, ...q }) => q) }; },
  'POST /api/grammar/:id/submit': async (c) => {
    const uid = c.user.id; const g = GRAMMAR.find(x => x.id === c.params.id); if (!g) throw err(404, 'Not found');
    const today = todayOf(uid); const ans = c.body.answers || {};
    const results = g.assessment.map((q, i) => { const given = ans[i]; const ok = q.type === 'gap' ? q.answer.map(a => a.toLowerCase().trim()).includes(String(given || '').toLowerCase().trim()) : String(given || '').toUpperCase() === q.answer; return { q: q.q, options: q.options, given, answer: q.answer, correct: ok, explain: q.explain }; });
    const score = results.filter(r => r.correct).length / results.length;
    for (const r of results) if (!r.correct) addMistake(uid, { section: 'grammar', category: 'grammar', qtype: g.id, question: `${r.q}${r.options ? ` [${r.options.map((o, i) => `${String.fromCharCode(65 + i)}: ${o}`).join(' | ')}]` : ''}`, user_answer: String(r.given ?? ''), correct: Array.isArray(r.answer) ? r.answer.join(' / ') : r.answer, explanation: r.explain, lesson_ref: `grammar:${g.id}`, source: 'grammar' }, today);
    logStudy(uid, profileOf(uid).tz, Math.min(1800, +c.body.elapsed || 0));
    addXP(uid, Math.round(10 * score), `grammar:${g.id}`);
    if (c.body.taskId) run("UPDATE plan_tasks SET status='done', completed_at=datetime('now'), result=? WHERE id=? AND user_id=?", JSON.stringify({ score }), +c.body.taskId, uid);
    else run("UPDATE plan_tasks SET status='done', completed_at=datetime('now'), result=? WHERE user_id=? AND kind='grammar' AND status='pending' AND json_extract(ref,'$.id')=? AND date<=?", JSON.stringify({ score }), uid, g.id, today);
    if (score >= 0.75) run("UPDATE mistakes SET status='reviewing', next_review=? WHERE user_id=? AND lesson_ref=? AND status='new'", today, uid, `grammar:${g.id}`);
    return { score, results };
  },

  // ---- vocabulary
  'GET /api/vocab/due': async (c) => {
    const uid = c.user.id; const p = profileOf(uid); const today = localDate(p.tz); const s = J(p.settings, {});
    const newToday = get("SELECT COUNT(*) c FROM vocab_cards WHERE user_id=? AND date(created_at)=date('now') AND source='daily'", uid).c;
    const goal = +s.dailyNewWords || (p.minutes_per_day >= 30 ? 5 : 3);
    if (newToday < goal) ensureNewCards(uid, p.test_type, goal - newToday, today);
    const cards = all('SELECT * FROM vocab_cards WHERE user_id=? AND due<=? ORDER BY reps=0, due LIMIT ?', uid, today, Math.min(50, +c.query.limit || 20));
    const reviewedToday = get("SELECT COUNT(*) c FROM xp_events WHERE user_id=? AND reason='vocab' AND date(created_at)=date('now')", uid).c;
    return { cards: cards.map(cd => ({ id: cd.id, word: cd.word, reps: cd.reps, saved: !!cd.saved, source: cd.source, ...(VOCAB_INDEX[cd.word.toLowerCase()] || J(cd.data, {})) })), goal, newToday: Math.max(newToday, Math.min(goal, newToday + cards.filter(x => x.reps === 0).length)), reviewedToday, totalCards: get('SELECT COUNT(*) c FROM vocab_cards WHERE user_id=?', uid).c, learned: get('SELECT COUNT(*) c FROM vocab_cards WHERE user_id=? AND reps>=3', uid).c };
  },
  'POST /api/vocab/review': async (c) => { const r = reviewCard(c.user.id, +c.body.id, Math.max(0, Math.min(3, +c.body.rating)), todayOf(c.user.id)); if (!r) throw err(404, 'Card not found'); logStudy(c.user.id, profileOf(c.user.id).tz, Math.min(120, +c.body.elapsed || 0)); checkBadges(c.user.id); return r; },
  'GET /api/vocab/browse': async (c) => {
    const uid = c.user.id; const mine = Object.fromEntries(all('SELECT word, id, saved, reps, due FROM vocab_cards WHERE user_id=?', uid).map(r => [r.word.toLowerCase(), r]));
    const q = (c.query.q || '').toLowerCase();
    const custom = all("SELECT * FROM vocab_cards WHERE user_id=? AND data IS NOT NULL", uid).map(r => ({ ...J(r.data, {}), word: r.word, custom: true }));
    return [...VOCAB, ...custom].filter(v => (!c.query.topic || v.topic === c.query.topic) && (!c.query.level || v.level === c.query.level || v.level === 'both') && (!q || v.word.toLowerCase().includes(q) || (v.definition || '').toLowerCase().includes(q)) && (c.query.saved !== '1' || mine[v.word.toLowerCase()]?.saved))
      .map(v => ({ ...v, card: mine[v.word.toLowerCase()] || null }));
  },
  'GET /api/vocab/suggestions': async c => {
    const saved = all('SELECT word FROM vocab_cards WHERE user_id=? AND saved=1', c.user.id).map(row => row.word);
    return suggestWords(String(c.query.q || ''), [...saved, ...VOCAB.map(entry => entry.word)]);
  },
  'GET /api/vocab/topics': async () => [...new Set(VOCAB.map(v => v.topic))],
  'POST /api/vocab/save': async (c) => {
    const uid = c.user.id; const word = String(c.body.word || '').trim().slice(0, 60); if (!word) throw err(400, 'Word required');
    const key = word.toLowerCase();
    const known = Object.hasOwn(VOCAB_INDEX, key) ? VOCAB_INDEX[key] : null;
    const existing = get('SELECT word FROM vocab_cards WHERE user_id=? AND lower(word)=?', uid, key);
    const trim = value => String(value ?? '').trim().slice(0, 300);
    const terms = values => Array.isArray(values) ? values.filter(v => typeof v === 'string').slice(0, 10).map(trim).filter(Boolean) : [];
    const definition = trim(c.body.definition);
    const data = known ? null : JSON.stringify({
      definition, example: trim(c.body.example), topic: 'My words', pos: trim(c.body.pos), level: 'both',
      synonyms: terms(c.body.synonyms), antonyms: terms(c.body.antonyms), collocations: terms(c.body.collocations)
    });
    run(`INSERT INTO vocab_cards (user_id,word,data,due,saved,source) VALUES (?,?,?,?,1,?)
      ON CONFLICT(user_id,word) DO UPDATE SET saved=1,
      data=CASE WHEN ? THEN excluded.data ELSE vocab_cards.data END`,
      uid, existing?.word ?? known?.word ?? key, data, todayOf(uid), c.body.source || 'saved', Number(!known && !!definition));
    return { ok: true };
  },
  'POST /api/vocab/unsave': async (c) => { run('UPDATE vocab_cards SET saved=0 WHERE user_id=? AND word=?', c.user.id, String(c.body.word || '')); return { ok: true }; },
  'POST /api/vocab/lookup': async (c) => {
    const w = String(c.body.word || '').trim().toLowerCase().slice(0, 60);
    if (!w) throw err(400, 'Word required');
    const bank = Object.hasOwn(VOCAB_INDEX, w) ? { ...VOCAB_INDEX[w], source: 'bank' } : null;
    const pronunciation = c.body.pronunciation === true;
    if (bank && !pronunciation) return bank;
    if (c.body.dictionary === true || pronunciation) {
      const saved = get('SELECT data FROM vocab_cards WHERE user_id=? AND lower(word)=?', c.user.id, w);
      const entry = J(saved?.data, {});
      const savedEntry = entry.definition ? { ...entry, word: w, source: 'saved' } : null;
      if (savedEntry && !pronunciation) return savedEntry;
      try {
        const response = await fetch('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(w), {
          signal: AbortSignal.timeout(5000), credentials: 'omit', referrerPolicy: 'no-referrer'
        });
        if (response.ok) {
          const entries = await response.json();
          const phonetics = entries.flatMap(item => [item.phonetic, ...(item.phonetics || []).map(p => p.text)])
            .filter(value => typeof value === 'string' && value.trim()).slice(0, 8).map(text => ({ text }));
          for (const entry of entries) {
            const meaning = entry.meanings?.find(m => m.definitions?.some(d => d.definition));
            const sense = meaning?.definitions.find(d => d.definition);
            if (sense) return {
              word: w, source: 'dictionary', phonetics, pos: meaning.partOfSpeech, definition: sense.definition,
              example: sense.example, synonyms: [...new Set([...(sense.synonyms || []), ...(meaning.synonyms || [])])],
              antonyms: [...new Set([...(sense.antonyms || []), ...(meaning.antonyms || [])])]
            };
          }
        }
      } catch { /* Built-in definitions, local AI and manual entry are still available. */ }
      if (pronunciation) return bank || savedEntry || { word: w, source: 'none' };
    }
    if (c.body.dictionaryOnly === true) return { word: w, source: 'none' };
    const st = await ai.status();
    if (!st.available) return { word: w, source: 'none', definition: '', note: 'Not in the built-in word bank. Add your own definition, or start Ollama for AI definitions.' };
    try { const o = await ai.completeJSON({ system: 'You are a learner dictionary for IELTS students. Return JSON {"word":"","pos":"","definition":"simple definition","example":"natural example sentence","synonyms":[""],"collocations":[""]}', messages: [{ role: 'user', content: w }], timeoutMs: 60000, temperature: 0.2 }, o => o.definition); return { ...o, source: 'ai' }; }
    catch { return { word: w, source: 'none', definition: '' }; }
  },
  'GET /api/vocab/quiz': async (c) => {
    const uid = c.user.id;
    let words = all('SELECT word FROM vocab_cards WHERE user_id=? ORDER BY RANDOM() LIMIT 10', uid).map(r => VOCAB_INDEX[r.word.toLowerCase()]).filter(Boolean);
    if (words.length < 6) words = [...words, ...VOCAB.slice().sort(() => Math.random() - 0.5).slice(0, 10 - words.length)];
    const pool = VOCAB;
    return words.slice(0, 10).map((v, i) => {
      const distract = pool.filter(x => x.word !== v.word && x.pos === v.pos).sort(() => Math.random() - 0.5).slice(0, 3);
      if (i % 2 === 0 || !v.example.toLowerCase().includes(v.word.toLowerCase().split(' ')[0])) {
        const opts = [v.word, ...distract.map(d => d.word)].sort(() => Math.random() - 0.5);
        return { type: 'definition', q: v.definition, options: opts, answer: v.word, word: v.word };
      }
      const blank = v.example.replace(new RegExp(v.word.split(' ')[0].replace(/[^a-z-]/gi, '') + '\\w*', 'i'), '_____');
      return { type: 'gap', q: blank, hint: v.definition, answer: v.word, word: v.word, options: [v.word, ...distract.map(d => d.word)].sort(() => Math.random() - 0.5) };
    });
  },
  'POST /api/vocab/quiz': async (c) => {
    const uid = c.user.id; const today = todayOf(uid); let correct = 0;
    for (const r of (c.body.results || []).slice(0, 20)) {
      if (r.correct) { correct++; continue; }
      const v = VOCAB_INDEX[String(r.word).toLowerCase()];
      addMistake(uid, { section: 'vocabulary', category: 'vocabulary', qtype: 'quiz', question: String(r.q || '').slice(0, 300), user_answer: String(r.given || ''), correct: r.word, explanation: v ? `${v.word}: ${v.definition}. e.g. ${v.example}` : '', source: 'vocab-quiz' }, today);
      run("INSERT INTO vocab_cards (user_id,word,due,source) VALUES (?,?,?,'quiz') ON CONFLICT(user_id,word) DO UPDATE SET due=excluded.due", uid, v ? v.word : r.word, today);
    }
    addXP(uid, correct * 2, 'vocab-quiz'); logStudy(uid, profileOf(uid).tz, Math.min(1200, +c.body.elapsed || 0));
    return { correct };
  },

  // ---- mistakes notebook
  'GET /api/mistakes': async (c) => {
    const { section, category, status } = c.query; const conds = ['user_id=?']; const args = [c.user.id];
    if (section) { conds.push('section=?'); args.push(section); } if (category) { conds.push('category=?'); args.push(category); } if (status) { conds.push('status=?'); args.push(status); }
    const rows = all(`SELECT * FROM mistakes WHERE ${conds.join(' AND ')} ORDER BY status='mastered', times DESC, id DESC LIMIT 300`, ...args);
    const summary = all("SELECT section, category, COUNT(*) c, SUM(status='mastered') m FROM mistakes WHERE user_id=? GROUP BY section, category", c.user.id);
    return { items: rows.map(r => ({ ...r, similar_ref: J(r.similar_ref, null) })), summary, due: get("SELECT COUNT(*) c FROM mistakes WHERE user_id=? AND status!='mastered' AND next_review<=?", c.user.id, todayOf(c.user.id)).c };
  },
  'GET /api/mistakes/review': async (c) => {
    const rows = all("SELECT * FROM mistakes WHERE user_id=? AND status!='mastered' AND (next_review IS NULL OR next_review<=?) ORDER BY times DESC, id LIMIT ?", c.user.id, todayOf(c.user.id), Math.min(20, +c.query.limit || 5));
    return rows.map(r => { const sr = J(r.similar_ref, null); return { id: r.id, section: r.section, category: r.category, qtype: r.qtype, question: r.question, user_answer: r.user_answer, explanation: r.explanation, lesson_ref: r.lesson_ref, times: r.times, reask: !!sr?.setId, options: sr?.options || null, type: sr?.type || null, correct: sr?.setId ? null : r.correct }; });
  },
  'POST /api/mistakes/:id/review': async (c) => {
    const uid = c.user.id; const m = get('SELECT * FROM mistakes WHERE id=? AND user_id=?', +c.params.id, uid); if (!m) throw err(404, 'Not found');
    let success = !!c.body.success;
    const sr = J(m.similar_ref, null);
    if (sr?.setId && c.body.answer !== undefined) {
      const set = findSet(sr.setId, uid); const q = set && allQuestions(set).find(x => String(x.id) === String(sr.qid));
      if (q) { const g = gradeSet(set, { [q.id]: c.body.answer }, {}); success = g.results.find(r => r.id === String(q.id))?.correct || false; }
    }
    const status = reviewMistake(uid, m.id, success, todayOf(uid));
    if (c.body.taskId) run("UPDATE plan_tasks SET status='done', completed_at=datetime('now') WHERE id=? AND user_id=?", +c.body.taskId, uid);
    return { success, status, correct: m.correct, explanation: m.explanation };
  },
  'PATCH /api/mistakes/:id': async (c) => { const s = c.body.status; if (!['new', 'reviewing', 'mastered'].includes(s)) throw err(400, 'Invalid status'); run('UPDATE mistakes SET status=? WHERE id=? AND user_id=?', s, +c.params.id, c.user.id); return { ok: true }; },
  'DELETE /api/mistakes/:id': async (c) => { run('DELETE FROM mistakes WHERE id=? AND user_id=?', +c.params.id, c.user.id); return { ok: true }; },

  // ---- plan & calendar
  'GET /api/plan': async (c) => {
    const uid = c.user.id; const p = profileOf(uid);
    const from = c.query.from || '0000'; const to = c.query.to || '9999';
    const tasks = all('SELECT * FROM plan_tasks WHERE user_id=? AND date>=? AND date<=? ORDER BY date, ord', uid, from, to).map(taskOut);
    const days = {};
    for (const t of tasks) { const d = days[t.date] = days[t.date] || { date: t.date, phase: t.phase, objective: t.objective, tasks: [], minutes: 0 }; d.tasks.push(t); d.minutes += t.minutes; }
    for (const d of Object.values(days)) { const st = d.tasks.map(t => t.status); d.status = st.every(s => s === 'done' || s === 'skipped') ? 'done' : st.some(s => s === 'done') ? 'partial' : st.some(s => s === 'missed') ? 'missed' : 'upcoming'; }
    return { days: Object.values(days), meta: J(get('SELECT info FROM plan_meta WHERE user_id=?', uid)?.info, null), examDate: p.exam_date, today: localDate(p.tz), studyDays: J(p.study_days, []), minutesPerDay: p.minutes_per_day };
  },
  'POST /api/plan/regenerate': async (c) => { const info = generatePlan(c.user.id, { today: todayOf(c.user.id) }); return { ok: true, info: J(info.info) }; },
  'POST /api/plan/reset': async (c) => {
    if (c.body.confirm !== 'RESET') throw err(400, 'Confirmation required');
    const uid = c.user.id;
    tx(() => { run('DELETE FROM plan_tasks WHERE user_id=?', uid); run('DELETE FROM plan_meta WHERE user_id=?', uid); });
    try { generatePlan(uid, { today: todayOf(uid) }); } catch (e) { return { ok: true, warning: e.message }; }
    return { ok: true };
  },
  'PATCH /api/tasks/:id': async (c) => {
    const uid = c.user.id; const t = get('SELECT * FROM plan_tasks WHERE id=? AND user_id=?', +c.params.id, uid); if (!t) throw err(404, 'Task not found');
    const p = profileOf(uid); const today = localDate(p.tz);
    if (c.body.date) { if (c.body.date < today || c.body.date >= p.exam_date) throw err(400, 'Choose a date between today and your exam.'); run("UPDATE plan_tasks SET date=?, pinned=1, status=CASE WHEN status='missed' THEN 'pending' ELSE status END WHERE id=?", c.body.date, t.id); }
    if (c.body.status) { if (!['pending', 'skipped', 'done'].includes(c.body.status)) throw err(400, 'Invalid status'); if (c.body.status === 'done' && !['vocab', 'mistakes', 'lesson'].includes(t.kind)) throw err(400, 'Complete the activity to mark it done.'); run("UPDATE plan_tasks SET status=?, completed_at=CASE WHEN ?='done' THEN datetime('now') ELSE completed_at END WHERE id=?", c.body.status, c.body.status, t.id); }
    return taskOut(get('SELECT * FROM plan_tasks WHERE id=?', t.id));
  },
  'POST /api/tasks/:id/complete': async (c) => {
    const uid = c.user.id; const t = get('SELECT * FROM plan_tasks WHERE id=? AND user_id=?', +c.params.id, uid); if (!t) throw err(404, 'Not found');
    if (!['vocab', 'mistakes'].includes(t.kind)) throw err(400, 'This task completes automatically when you finish the activity.');
    run("UPDATE plan_tasks SET status='done', completed_at=datetime('now'), result=? WHERE id=?", JSON.stringify(c.body.result || null), t.id);
    logStudy(uid, profileOf(uid).tz, Math.min(1800, +c.body.elapsed || 0)); checkBadges(uid);
    return { ok: true };
  },
  'POST /api/tasks/add': async (c) => {
    const uid = c.user.id; const today = todayOf(uid); const skill = c.body.skill;
    if (!SKILLS.includes(skill)) throw err(400, 'Unknown skill');
    const titles = { listening: 'Extra Listening practice', reading: 'Extra Reading passage', writing: 'Extra Writing Task 2', speaking: 'Extra Speaking practice' };
    const mins = { listening: 12, reading: 20, writing: 40, speaking: 8 };
    run('INSERT INTO plan_tasks (user_id,date,phase,objective,kind,skill,title,minutes,ref,pinned,ord) VALUES (?,?,?,?,?,?,?,?,?,1,99)', uid, c.body.date || today, 'Extra', 'Extra practice you added', 'practice', skill, titles[skill], mins[skill], JSON.stringify({ skill, mode: 'learning', ...(skill === 'writing' ? { task: 2 } : skill === 'speaking' ? { part: '2' } : {}) }));
    return { ok: true };
  },

  // ---- dashboard, progress, readiness, gamification
  'GET /api/dashboard': async (c) => { rollover(c.user.id); return dashboard(c.user.id); },
  'GET /api/progress': async (c) => {
    const uid = c.user.id;
    const history = all("SELECT skill, band, source, measured, created_at FROM estimates WHERE user_id=? ORDER BY id", uid);
    const mocks = all("SELECT id, kind, variant, form, result, completed_at FROM assessments WHERE user_id=? AND status='completed' ORDER BY id", uid).map(r => ({ id: r.id, kind: r.kind, variant: r.variant, form: r.form, at: r.completed_at, bands: J(r.result, {}).bands }));
    const qtypes = all('SELECT skill, qtype, correct, total FROM qtype_stats WHERE user_id=? ORDER BY skill, qtype', uid).map(r => ({ ...r, name: QT_NAMES[r.qtype] || r.qtype }));
    const weeks = all("SELECT strftime('%Y-%W', date) wk, MIN(date) start, SUM(seconds) s FROM study_log WHERE user_id=? GROUP BY wk ORDER BY wk DESC LIMIT 12", uid).reverse();
    const writing = all("SELECT id, result, submitted_at FROM attempts WHERE user_id=? AND skill='writing' AND status='submitted' ORDER BY id", uid).map(r => { const res = J(r.result, {}); const t = res.tasks?.[2] || res.tasks?.[1]; return { id: r.id, at: r.submitted_at, band: res.band, criteria: t?.criteria, method: t?.method, words: t?.stats?.words }; });
    const speaking = all("SELECT id, result, submitted_at FROM attempts WHERE user_id=? AND skill='speaking' AND status='submitted' ORDER BY id", uid).map(r => { const res = J(r.result, {}); return { id: r.id, at: r.submitted_at, band: res.band, wpm: res.stats?.wpm, fillers: res.stats?.fillers, longPauses: res.stats?.longPauses, method: res.method }; });
    const accuracy = all("SELECT skill, mode, result, submitted_at FROM attempts WHERE user_id=? AND skill IN ('listening','reading') AND status='submitted' ORDER BY id", uid).map(r => { const res = J(r.result, {}); return { skill: r.skill, mode: r.mode, at: r.submitted_at, pct: res.total ? Math.round(100 * res.raw / res.total) : null }; });
    const bests = Object.fromEntries(SKILLS.map(s => [s, get('SELECT MAX(band) b FROM estimates WHERE user_id=? AND skill=? AND measured=1', uid, s)?.b ?? null]));
    return { history, mocks, qtypes, weeks, writing, speaking, accuracy, readiness: readiness(uid), badges: badgeList(uid), challenges: weeklyChallenges(uid), xp: get('SELECT IFNULL(SUM(amount),0) s FROM xp_events WHERE user_id=?', uid).s, streak: streak(uid), bests, targets: J(profileOf(uid).targets, {}) };
  },

  // ---- notifications
  'GET /api/notifications': async (c) => { computeNotifications(c.user.id); return all('SELECT * FROM notifications WHERE user_id=? ORDER BY read, id DESC LIMIT 50', c.user.id); },
  'POST /api/notifications/read': async (c) => { if (c.body.all) run('UPDATE notifications SET read=1 WHERE user_id=?', c.user.id); else for (const id of (c.body.ids || [])) run('UPDATE notifications SET read=1 WHERE id=? AND user_id=?', +id, c.user.id); return { ok: true }; },

  // ---- AI tutor (streams plain text)
  'GET /api/tutor/history': async (c) => ({ messages: all('SELECT role, content, created_at FROM tutor_messages WHERE user_id=? ORDER BY id DESC LIMIT 40', c.user.id).reverse(), locked: hasActiveMock(c.user.id), ai: await ai.status() }),
  'DELETE /api/tutor/history': async (c) => { run('DELETE FROM tutor_messages WHERE user_id=?', c.user.id); return { ok: true }; },
  'POST /api/tutor': async (c) => {
    const uid = c.user.id;
    if (hasActiveMock(uid)) throw err(423, 'The AI tutor is paused while you have a mock test in progress. Submit (or abandon) the mock to use it again.');
    const msg = String(c.body.message || '').trim().slice(0, 4000); if (!msg) throw err(400, 'Message required');
    const st = await ai.status();
    if (!st.available) throw err(503, 'The AI tutor runs on a local AI model and none is running. Start the Ollama app (free) and try again.');
    const hist = all('SELECT role, content FROM tutor_messages WHERE user_id=? ORDER BY id DESC LIMIT 10', uid).reverse();
    const context = c.body.context ? `\n\n[Context the learner is looking at: ${String(c.body.context).slice(0, 2500)}]` : '';
    run('INSERT INTO tutor_messages (user_id,role,content) VALUES (?,?,?)', uid, 'user', msg);
    c.res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    let full = '';
    try { full = await ai.stream({ system: tutorSystem(uid), messages: [...hist, { role: 'user', content: msg + context }], onToken: t => c.res.write(t) }); }
    catch (e) { c.res.write(`\n\n[The local AI stopped responding: ${e.message}]`); }
    if (full) run('INSERT INTO tutor_messages (user_id,role,content) VALUES (?,?,?)', uid, 'assistant', full);
    c.res.end();
  },

  // ---- data export & account
  'GET /api/export': async (c) => {
    const uid = c.user.id; const tables = ['profiles', 'estimates', 'assessments', 'attempts', 'plan_tasks', 'mistakes', 'vocab_cards', 'tutor_messages', 'notifications', 'xp_events', 'badges', 'study_log', 'qtype_stats', 'generated_content'];
    const data = { exportedAt: new Date().toISOString(), user: c.user };
    for (const t of tables) data[t] = all(`SELECT * FROM ${t} WHERE user_id=?`, uid);
    c.send(200, JSON.stringify(data, null, 2), { 'Content-Type': 'application/json', 'Content-Disposition': 'attachment; filename="ielts-coach-data.json"' });
  },
  'GET /api/export/csv': async (c) => {
    const uid = c.user.id; const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = ['type,date,skill,band,measured,source,detail'];
    for (const e of all('SELECT * FROM estimates WHERE user_id=? ORDER BY id', uid)) lines.push(['estimate', e.created_at, e.skill, e.band, e.measured ? 'measured' : 'predicted', e.source, ''].map(esc).join(','));
    for (const a of all("SELECT * FROM attempts WHERE user_id=? AND status='submitted' ORDER BY id", uid)) { const r = J(a.result, {}); lines.push(['activity', a.submitted_at, a.skill, a.band ?? '', '', a.kind, r.raw != null ? `${r.raw}/${r.total}` : ''].map(esc).join(',')); }
    c.send(200, lines.join('\n'), { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="ielts-progress.csv"' });
  },
  'DELETE /api/account': async (c) => {
    const u = get('SELECT * FROM users WHERE id=?', c.user.id);
    if (!(await checkPw(String(c.body.password || ''), u.pw_hash))) throw err(401, 'Password is incorrect.');
    run('DELETE FROM users WHERE id=?', u.id); c.clearSession(); return { ok: true };
  },
  'POST /api/account/password': async (c) => {
    const u = get('SELECT * FROM users WHERE id=?', c.user.id);
    if (!(await checkPw(String(c.body.current || ''), u.pw_hash))) throw err(401, 'Current password is incorrect.');
    if (String(c.body.next || '').length < 8) throw err(400, 'New password must be at least 8 characters.');
    run('UPDATE users SET pw_hash=? WHERE id=?', await hashPw(c.body.next), u.id); return { ok: true };
  }
};
