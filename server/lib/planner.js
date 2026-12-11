// Personalised, adaptive study-plan generator.
import { all, get, run, J, tx } from '../db.js';
import { LESSONS } from '../content/lessons.js';
import { GRAMMAR } from '../content/grammar.js';

export const SKILLS = ['listening', 'reading', 'writing', 'speaking'];
const DAY = 86400000;

export function localDate(tz = 'UTC', d = new Date()) {
  try { return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d); } catch { return d.toISOString().slice(0, 10); }
}
export const addDays = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / DAY);
export const weekday = iso => new Date(iso + 'T00:00:00Z').getUTCDay();

export function studyDates(from, examDate, studyDays) {
  const out = [];
  if (!examDate) return out;
  for (let d = from; d < examDate; d = addDays(d, 1)) if (studyDays.includes(weekday(d))) out.push(d);
  return out;
}

export function currentEstimates(userId) {
  const est = {}, measured = {};
  for (const s of [...SKILLS, 'overall']) {
    const r = get('SELECT band, source, measured, created_at FROM estimates WHERE user_id=? AND skill=? ORDER BY id DESC LIMIT 1', userId, s);
    if (r) est[s] = r.band;
    const m = get('SELECT band, source, created_at FROM estimates WHERE user_id=? AND skill=? AND measured=1 ORDER BY id DESC LIMIT 1', userId, s);
    if (m) measured[s] = m;
  }
  return { est, measured };
}

export function phasePlan(n) {
  // Returns [{key,name,share}] — combined automatically for short courses.
  if (n <= 4) return [{ key: 'exam', name: 'Exam Preparation', share: 0.6 }, { key: 'final', name: 'Final Revision', share: 0.4 }];
  if (n < 15) return [{ key: 'skills', name: 'Foundation & Skill Development', share: 0.4 }, { key: 'intensive', name: 'Intensive Practice & Exam Preparation', share: 0.45 }, { key: 'final', name: 'Final Revision', share: 0.15 }];
  if (n < 40) return [{ key: 'foundation', name: 'Foundation', share: 0.1 }, { key: 'skills', name: 'Skill Development', share: 0.3 }, { key: 'intensive', name: 'Intensive Practice', share: 0.3 }, { key: 'exam', name: 'Exam Preparation', share: 0.2 }, { key: 'final', name: 'Final Revision', share: 0.1 }];
  return [{ key: 'foundation', name: 'Foundation', share: 0.15 }, { key: 'skills', name: 'Skill Development', share: 0.35 }, { key: 'intensive', name: 'Intensive Practice', share: 0.25 }, { key: 'exam', name: 'Exam Preparation', share: 0.15 }, { key: 'final', name: 'Final Revision', share: 0.1 }];
}

function phaseForIndex(phases, i, n) {
  let acc = 0;
  for (const p of phases) { acc += p.share * n; if (i < Math.round(acc)) return p; }
  return phases[phases.length - 1];
}

export function skillWeights(targets, est) {
  const w = {};
  for (const s of SKILLS) {
    const gap = (targets?.[s] ?? targets?.overall ?? 6.5) - (est[s] ?? 5);
    w[s] = gap > 0 ? Math.pow(gap + 0.35, 1.4) : 0.18; // maintenance share for skills already at target
  }
  const sum = Object.values(w).reduce((a, c) => a + c, 0);
  for (const s of SKILLS) w[s] = w[s] / sum;
  return w;
}

function weakQtypes(userId, skill) {
  return all('SELECT qtype, correct, total FROM qtype_stats WHERE user_id=? AND skill=? AND total>=3 ORDER BY (1.0*correct/total) ASC', userId, skill)
    .filter(r => r.correct / r.total < 0.7).map(r => r.qtype);
}

function recurringGrammar(userId) {
  return all(`SELECT lesson_ref, COUNT(*) c FROM mistakes WHERE user_id=? AND lesson_ref IS NOT NULL AND lesson_ref LIKE 'grammar:%' AND status!='mastered' GROUP BY lesson_ref ORDER BY c DESC`, userId)
    .map(r => r.lesson_ref.split(':')[1]);
}

const LESSON_ORDER = {
  listening: ['ls-overview', 'ls-form', 'ls-mcq', 'ls-map', 'ls-match'],
  reading: ['rd-overview', 'rd-tfng', 'rd-headings', 'rd-matching', 'rd-mcq', 'rd-completion'],
  writing: ['wr-task2', 'wr-thesis', 'wr-cohesion'],
  speaking: ['sp-part1', 'sp-part2', 'sp-part3']
};
const QTYPE_LESSON = { listening: { gap: 'ls-form', mcq: 'ls-mcq', map: 'ls-map', match: 'ls-match', multi: 'ls-mcq' }, reading: { tfng: 'rd-tfng', ynng: 'rd-tfng', heading: 'rd-headings', match: 'rd-matching', mcq: 'rd-mcq', gap: 'rd-completion' } };

// Build the practice activity for a skill given minutes available and phase.
function practiceBlock(skill, minutes, phase, testType, counter) {
  const exam = ['intensive', 'exam', 'final'].includes(phase.key);
  const mode = exam ? 'exam' : 'learning';
  if (skill === 'listening') {
    if (minutes >= 12) { const part = (counter % 4) + 1; return { kind: 'practice', skill, minutes: 12, title: `Listening Part ${part} practice${exam ? ' (timed)' : ''}`, ref: { skill, part, mode } }; }
    return { kind: 'practice', skill, minutes: Math.max(8, minutes), title: 'Listening: one question group', ref: { skill, mode, short: true } };
  }
  if (skill === 'reading') {
    if (minutes >= 20) return { kind: 'practice', skill, minutes: 20, title: `Reading passage${exam ? ' (timed, 20 min)' : ''}`, ref: { skill, mode } };
    return { kind: 'practice', skill, minutes: Math.max(10, minutes), title: 'Reading: skimming & scanning drill (one question group)', ref: { skill, mode, short: true } };
  }
  if (skill === 'writing') {
    if (exam && minutes >= 40) return { kind: 'practice', skill, minutes: 40, title: 'Writing Task 2: full timed essay', ref: { skill, task: 2, mode: 'exam' } };
    if (minutes >= 20 && counter % 2 === 0) return { kind: 'practice', skill, minutes: 20, title: testType === 'general' ? 'Writing Task 1: letter' : 'Writing Task 1: report', ref: { skill, task: 1, mode } };
    if (minutes >= 40) return { kind: 'practice', skill, minutes: 40, title: 'Writing Task 2 essay', ref: { skill, task: 2, mode } };
    return { kind: 'practice', skill, minutes: Math.min(15, Math.max(10, minutes)), title: 'Writing: introduction + one body paragraph', ref: { skill, task: 2, micro: true, mode: 'learning' } };
  }
  const part = minutes >= 15 && exam ? 'full' : ['1', '2', '3'][counter % 3];
  return { kind: 'practice', skill, minutes: part === 'full' ? 15 : 8, title: part === 'full' ? 'Speaking: full test simulation' : `Speaking Part ${part} practice`, ref: { skill, part, mode } };
}

function mockSections(minutes) {
  if (minutes >= 45) return [{ section: 'listening', minutes: 35, title: 'Mock checkpoint: Listening (full)' }, { section: 'reading', minutes: 60, title: 'Mock checkpoint: Reading (full)' }, { section: 'writing', minutes: 60, title: 'Mock checkpoint: Writing (Tasks 1 & 2)' }, { section: 'speaking', minutes: 15, title: 'Mock checkpoint: Speaking (full)' }];
  return [{ section: 'listening', minutes: 12, mini: true, title: 'Mini checkpoint: Listening part' }, { section: 'reading', minutes: 20, mini: true, title: 'Mini checkpoint: Reading passage' }, { section: 'writing', minutes: 20, mini: true, title: 'Mini checkpoint: Writing Task 1' }, { section: 'speaking', minutes: 8, mini: true, title: 'Mini checkpoint: Speaking Part 2' }];
}

// (Re)generate all future, non-pinned tasks. Completed and pinned tasks are kept.
export function generatePlan(userId, { today, carry = [] } = {}) {
  const p = get('SELECT * FROM profiles WHERE user_id=?', userId);
  if (!p?.exam_date) throw new Error('Set an exam date first');
  const targets = J(p.targets, {});
  const days = J(p.study_days, [0, 1, 2, 3, 4, 5, 6]);
  const M = p.minutes_per_day || 30;
  const { est } = currentEstimates(userId);
  if (!SKILLS.every(s => est[s] != null)) throw new Error('Complete the diagnostic assessment first');
  today = today || localDate(p.tz);
  const meta = get('SELECT * FROM plan_meta WHERE user_id=?', userId);
  const info = J(meta?.info, {});
  const startDate = info.startDate && info.startDate <= today ? info.startDate : today;
  // Keep today's tasks once the day has started (unless it has none yet).
  const todayHasTasks = get("SELECT COUNT(*) c FROM plan_tasks WHERE user_id=? AND date=?", userId, today).c > 0;
  const from = todayHasTasks ? addDays(today, 1) : today;
  const allDates = studyDates(startDate, p.exam_date, days);
  const futureDates = allDates.filter(d => d >= from);
  const phases = phasePlan(allDates.length);
  const weights = skillWeights(targets, est);
  const doneLessons = new Set(all("SELECT json_extract(ref,'$.id') id FROM plan_tasks WHERE user_id=? AND kind='lesson' AND status='done'", userId).map(r => r.id));
  const scheduledPast = new Set(all("SELECT json_extract(ref,'$.id') id FROM plan_tasks WHERE user_id=? AND kind='lesson' AND date<?", userId, from).map(r => r.id));
  const grammarRecurring = recurringGrammar(userId);
  const mistakesOpen = get("SELECT COUNT(*) c FROM mistakes WHERE user_id=? AND status!='mastered'", userId).c;

  // lesson queue per skill: weak question types first, then default order
  const lessonQueue = {};
  for (const s of SKILLS) {
    const weak = (weakQtypes(userId, s) || []).map(q => QTYPE_LESSON[s]?.[q]).filter(Boolean);
    let base = LESSON_ORDER[s];
    if (s === 'writing') base = p.test_type === 'general' ? ['wr-letter', ...base] : ['wr-task1-ac', ...base];
    lessonQueue[s] = [...new Set([...weak, ...base])].filter(id => !doneLessons.has(id) && !scheduledPast.has(id));
  }
  const grammarQueue = [...new Set([...grammarRecurring, ...(est.writing < (targets.writing ?? 7) || est.speaking < (targets.speaking ?? 7) ? ['tenses', 'articles', 'sva', 'complex', 'common-errors', 'sentence-structure', 'passive', 'conditionals', 'relative', 'prepositions', 'punctuation'] : ['complex', 'common-errors'])])];
  const doneGrammar = new Set(all("SELECT json_extract(ref,'$.id') id FROM plan_tasks WHERE user_id=? AND kind='grammar' AND (status='done' OR date<?)", userId, from).map(r => r.id));
  const gQueue = grammarQueue.filter(g => !doneGrammar.has(g) && GRAMMAR.some(x => x.id === g));

  // mock checkpoints (indices within allDates)
  const N = allDates.length;
  const mockIdx = new Set();
  if (N >= 3) {
    const count = N < 8 ? 1 : Math.min(6, Math.max(1, Math.floor(N / 10)));
    const startI = Math.max(1, Math.round(N * (N < 15 ? 0.4 : 0.4)));
    const endI = Math.max(startI, N - Math.max(2, Math.round(N * 0.08)));
    for (let k = 0; k < count; k++) mockIdx.add(Math.round(startI + (count === 1 ? (endI - startI) / 2 : (endI - startI) * k / (count - 1))));
  }

  const credit = Object.fromEntries(SKILLS.map(s => [s, 0]));
  const counters = Object.fromEntries(SKILLS.map(s => [s, 0]));
  const rows = [];
  let pendingMock = [];
  let mockNo = 0;
  const carryQueue = [...carry];
  const pinnedMinutes = Object.fromEntries(all("SELECT date, SUM(minutes) m FROM plan_tasks WHERE user_id=? AND pinned=1 AND date>=? GROUP BY date", userId, from).map(r => [r.date, r.m]));

  allDates.forEach((date, i) => {
    const phase = phaseForIndex(phases, i, N);
    if (mockIdx.has(i)) { mockNo++; pendingMock = mockSections(M).map(s => ({ ...s, mockNo })); }
    if (date < from) { // advance counters for consistency with already-past days
      for (const s of SKILLS) credit[s] += weights[s] * M;
      return;
    }
    const tasks = [];
    let budget = M - (pinnedMinutes[date] || 0);
    const isLast = i === N - 1;
    const add = (t) => { tasks.push({ ...t, phase: phase.name }); budget -= t.minutes; };

    if (isLast) {
      add({ kind: 'lesson', skill: 'general', minutes: 10, title: 'Exam strategy and the final days', ref: { id: 'exam-day' } });
      if (budget >= 5) add({ kind: 'vocab', skill: 'vocabulary', minutes: 5, title: 'Light vocabulary review', ref: { count: 10 } });
      if (budget >= 8) add({ kind: 'practice', skill: 'speaking', minutes: 8, title: 'Speaking Part 1 warm-up', ref: { skill: 'speaking', part: '1', mode: 'learning' } });
      rows.push({ date, objective: 'Rest and light review — be fresh for exam day', tasks });
      return;
    }
    // 1. mock checkpoint sections take the day if pending
    if (pendingMock.length) {
      const sec = pendingMock[0];
      if (sec.minutes > M && tasks.length === 0) { pendingMock.shift(); add({ kind: 'mock', skill: sec.section, minutes: sec.minutes, title: sec.title, ref: { section: sec.section, mini: !!sec.mini, mockNo: sec.mockNo, extended: true } }); }
      while (pendingMock.length && pendingMock[0].minutes <= budget) { const s = pendingMock.shift(); add({ kind: 'mock', skill: s.section, minutes: s.minutes, title: s.title, ref: { section: s.section, mini: !!s.mini, mockNo: s.mockNo } }); }
      if (tasks.length) { rows.push({ date, objective: `Checkpoint: measure your progress under exam conditions`, tasks }); return; }
    }
    // 2. carried-over tasks (missed earlier) — capped so days are never overloaded
    const extra = Math.max(5, Math.round(M * 0.2));
    while (carryQueue.length && carryQueue[0].minutes <= budget + extra && tasks.reduce((a, t) => a + t.minutes, 0) + carryQueue[0].minutes <= M + extra) {
      const c = carryQueue.shift(); add({ ...c, carried: 1, title: c.title.startsWith('Catch-up') ? c.title : `Catch-up: ${c.title}` });
      break; // at most one carried task per day
    }
    // 3. small daily habits
    const small = M <= 15;
    if (i === 0 && !doneLessons.has('intro-test') && !scheduledPast.has('intro-test') && budget >= 10) add({ kind: 'lesson', skill: 'general', minutes: 10, title: 'How the IELTS test works', ref: { id: 'intro-test' } });
    if (!small || i % 2 === 0) if (budget >= 8) add({ kind: 'vocab', skill: 'vocabulary', minutes: small ? 3 : 5, title: 'Vocabulary flashcards (spaced repetition)', ref: { count: small ? 6 : 10 } });
    if ((mistakesOpen > 0 || i > 2) && M >= 30 && i % 2 === 1 && budget >= 10) add({ kind: 'mistakes', skill: 'review', minutes: 5, title: 'Mistake notebook revision', ref: { count: 5 } });
    // 4. phase-specific lesson / grammar
    const lessonDay = ['foundation', 'skills'].includes(phase.key) || (phase.key === 'intensive' && i % 3 === 0);
    // pick main skill by weighted credit
    for (const s of SKILLS) credit[s] += weights[s] * M;
    const pick = () => SKILLS.slice().sort((a, b) => credit[b] - credit[a])[0];
    let main = pick();
    if (lessonDay && lessonQueue[main]?.length && budget >= 10) {
      const id = lessonQueue[main].shift(); const L = LESSONS.find(l => l.id === id);
      if (L) { add({ kind: 'lesson', skill: main, minutes: L.minutes, title: L.title, ref: { id } }); credit[main] -= L.minutes; }
    }
    if (['foundation', 'skills', 'intensive'].includes(phase.key) && gQueue.length && i % 3 === 2 && budget >= 15) {
      const gid = gQueue.shift(); const G = GRAMMAR.find(x => x.id === gid);
      add({ kind: 'grammar', skill: 'grammar', minutes: 10, title: `Grammar: ${G.title}`, ref: { id: gid } });
      credit.writing -= 5; credit.speaking -= 5;
    }
    if (phase.key === 'final' && budget >= 10 && i % 2 === 0) {
      const rev = LESSON_ORDER[main]?.[0];
      if (rev) add({ kind: 'lesson', skill: main, minutes: 10, title: `Review strategies: ${LESSONS.find(l => l.id === rev).title}`, ref: { id: rev, review: true } });
    }
    // 5. mini-assessment every 7th study day (from day 5)
    if (i >= 5 && i % 7 === 5 && budget >= 10 && !['final'].includes(phase.key)) {
      const weakest = SKILLS.slice().sort((a, b) => (est[a] - (targets[a] ?? 7)) - (est[b] - (targets[b] ?? 7)))[0];
      const blk = practiceBlock(weakest, Math.min(12, budget), { key: 'intensive' }, p.test_type, counters[weakest]++);
      add({ ...blk, kind: 'mini', title: `Mini-assessment: ${blk.title.replace(' (timed)', '')}`, ref: { ...blk.ref, mode: 'exam' } });
      credit[weakest] -= blk.minutes;
    }
    // 6. fill the rest with practice, rotating skills by weight
    let guard = 0;
    while (budget >= 8 && guard++ < 6) {
      main = pick();
      const blk = practiceBlock(main, budget, phase, p.test_type, counters[main]++);
      if (blk.minutes > budget) { credit[main] -= M * 0.3; continue; }
      add(blk); credit[main] -= blk.minutes;
    }
    if (budget >= 3 && !tasks.some(t => t.kind === 'vocab')) add({ kind: 'vocab', skill: 'vocabulary', minutes: Math.min(5, budget), title: 'Vocabulary flashcards', ref: { count: 6 } });
    const focus = tasks.filter(t => SKILLS.includes(t.skill)).map(t => t.skill);
    const top = focus.sort((a, b) => focus.filter(x => x === b).length - focus.filter(x => x === a).length)[0];
    rows.push({ date, objective: objectiveFor(phase, top, est, targets), tasks });
  });

  tx(() => {
    run("DELETE FROM plan_tasks WHERE user_id=? AND date>=? AND pinned=0 AND status='pending'", userId, from);
    for (const r of rows) r.tasks.forEach((t, k) => run('INSERT INTO plan_tasks (user_id,date,phase,objective,kind,skill,title,minutes,ref,ord,carried) VALUES (?,?,?,?,?,?,?,?,?,?,?)', userId, r.date, t.phase, r.objective, t.kind, t.skill, t.title, t.minutes, JSON.stringify(t.ref || {}), k, t.carried || 0));
    const newInfo = { startDate, examDate: p.exam_date, studyDays: allDates.length, remainingStudyDays: futureDates.length, minutesPerDay: M, totalHours: +(allDates.length * M / 60).toFixed(1), remainingHours: +(futureDates.length * M / 60).toFixed(1), phases: phases.map(ph => ({ ...ph, days: Math.round(ph.share * N) })), weights, estimatesUsed: est, mocks: mockIdx.size, generatedFor: today, droppedCarry: carryQueue.length };
    run('INSERT INTO plan_meta (user_id, generated_at, info) VALUES (?,datetime(\'now\'),?) ON CONFLICT(user_id) DO UPDATE SET generated_at=excluded.generated_at, info=excluded.info', userId, JSON.stringify(newInfo));
  });
  return get('SELECT info FROM plan_meta WHERE user_id=?', userId);
}

function objectiveFor(phase, skill, est, targets) {
  const name = skill ? skill[0].toUpperCase() + skill.slice(1) : 'Mixed skills';
  const gap = skill ? (targets[skill] ?? 7) - (est[skill] ?? 5) : 0;
  const verbs = { foundation: 'Build foundations in', skills: 'Develop techniques for', intensive: 'Timed practice in', exam: 'Exam conditions: sharpen', final: 'Revise and consolidate', exam2: '' };
  return `${verbs[phase.key] || 'Practise'} ${name}${gap > 0 ? ` (gap to target: ${gap.toFixed(1)} band)` : ' (maintain your level)'}`;
}

// Called once per local day: marks missed tasks and redistributes the important ones.
export function rollover(userId) {
  const p = get('SELECT tz, last_rollover, exam_date FROM profiles WHERE user_id=?', userId);
  if (!p) return null;
  const today = localDate(p.tz);
  if (p.last_rollover === today) return null;
  const missed = all("SELECT * FROM plan_tasks WHERE user_id=? AND date<? AND status='pending'", userId, today);
  let carry = [];
  if (missed.length) {
    run("UPDATE plan_tasks SET status='missed' WHERE user_id=? AND date<? AND status='pending'", userId, today);
    // carry only valuable work, never vocab/mistake habits (those regenerate anyway), most recent first, max 6
    carry = missed.filter(t => ['practice', 'mock', 'mini', 'lesson', 'grammar'].includes(t.kind) && t.carried < 1)
      .sort((a, b) => (b.kind === 'mock') - (a.kind === 'mock') || b.date.localeCompare(a.date)).slice(0, 6)
      .map(t => ({ kind: t.kind, skill: t.skill, minutes: t.minutes, title: t.title, ref: J(t.ref, {}) }));
  }
  run('UPDATE profiles SET last_rollover=? WHERE user_id=?', today, userId);
  const hasPlan = get('SELECT COUNT(*) c FROM plan_tasks WHERE user_id=?', userId).c > 0;
  if (hasPlan && p.exam_date && p.exam_date > today) {
    try { generatePlan(userId, { today, carry }); } catch { }
  }
  return { missed: missed.length, carried: carry.length };
}
