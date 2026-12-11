import { all, get, run, J } from '../db.js';
import { localDate, addDays, daysBetween, weekday, SKILLS, currentEstimates } from './planner.js';
import { VOCAB, VOCAB_INDEX } from '../content/vocab.js';
import { overallBand } from './scoring.js';

// ---------------------------------------------------------------- study time & XP
export function logStudy(userId, tz, seconds) {
  if (!seconds || seconds < 0) return;
  const d = localDate(tz);
  run('INSERT INTO study_log (user_id,date,seconds) VALUES (?,?,?) ON CONFLICT(user_id,date) DO UPDATE SET seconds=seconds+excluded.seconds', userId, d, Math.min(seconds, 6 * 3600));
}
export function addXP(userId, amount, reason) { if (amount > 0) run('INSERT INTO xp_events (user_id,amount,reason) VALUES (?,?,?)', userId, Math.round(amount), reason); }
export function award(userId, badge) { const r = run('INSERT OR IGNORE INTO badges (user_id,badge) VALUES (?,?)', userId, badge); return r.changes > 0; }

export function streak(userId) {
  const p = get('SELECT tz, study_days FROM profiles WHERE user_id=?', userId);
  const days = J(p?.study_days, [0, 1, 2, 3, 4, 5, 6]);
  const today = localDate(p?.tz);
  const active = new Set([
    ...all("SELECT DISTINCT date FROM plan_tasks WHERE user_id=? AND status='done'", userId).map(r => r.date),
    ...all('SELECT date FROM study_log WHERE user_id=? AND seconds>=120', userId).map(r => r.date)
  ]);
  let s = 0, d = active.has(today) ? today : addDays(today, -1);
  for (let i = 0; i < 400; i++, d = addDays(d, -1)) {
    if (active.has(d)) { s++; continue; }
    if (!days.includes(weekday(d))) continue; // rest days never break a streak
    break;
  }
  let best = 0, cur = 0;
  const sorted = [...active].sort();
  if (sorted.length) for (let d2 = sorted[0]; d2 <= today; d2 = addDays(d2, 1)) {
    if (active.has(d2)) { cur++; best = Math.max(best, cur); } else if (days.includes(weekday(d2)) && d2 !== today) cur = 0;
  }
  return { current: s, best: Math.max(best, s), studiedToday: active.has(today) };
}

const BADGES = {
  'first-diagnostic': ['Starting line', 'Completed the diagnostic assessment'],
  'first-mock': ['Exam ready mindset', 'Completed a full mock test'],
  'streak-7': ['Week of focus', '7-day study streak'], 'streak-30': ['Habit formed', '30-day study streak'],
  'vocab-50': ['Word collector', '50 flashcards reviewed successfully'], 'vocab-200': ['Lexical resource', '200 flashcards reviewed successfully'],
  'writing-10': ['Prolific writer', '10 writing tasks submitted'], 'speaking-10': ['Confident speaker', '10 speaking practices'],
  'mistakes-20': ['Learning from errors', '20 mistakes mastered'],
  'mastery-listening': ['Listening mastery', 'Reached your Listening target (estimate)'], 'mastery-reading': ['Reading mastery', 'Reached your Reading target (estimate)'],
  'mastery-writing': ['Writing mastery', 'Reached your Writing target (estimate)'], 'mastery-speaking': ['Speaking mastery', 'Reached your Speaking target (estimate)'],
  'improved': ['On the rise', 'Improved a measured skill band by 0.5 or more']
};
export function badgeList(userId) {
  const have = Object.fromEntries(all('SELECT badge, created_at FROM badges WHERE user_id=?', userId).map(r => [r.badge, r.created_at]));
  return Object.entries(BADGES).map(([id, [name, desc]]) => ({ id, name, desc, earned: !!have[id], at: have[id] || null }));
}
export function checkBadges(userId) {
  const st = streak(userId);
  if (st.current >= 7) award(userId, 'streak-7');
  if (st.current >= 30) award(userId, 'streak-30');
  const goodReviews = get("SELECT COUNT(*) c FROM xp_events WHERE user_id=? AND reason='vocab'", userId).c;
  if (goodReviews >= 50) award(userId, 'vocab-50');
  if (goodReviews >= 200) award(userId, 'vocab-200');
  if (get("SELECT COUNT(*) c FROM attempts WHERE user_id=? AND skill='writing' AND status='submitted'", userId).c >= 10) award(userId, 'writing-10');
  if (get("SELECT COUNT(*) c FROM attempts WHERE user_id=? AND skill='speaking' AND status='submitted'", userId).c >= 10) award(userId, 'speaking-10');
  if (get("SELECT COUNT(*) c FROM mistakes WHERE user_id=? AND status='mastered'", userId).c >= 20) award(userId, 'mistakes-20');
  const p = get('SELECT targets FROM profiles WHERE user_id=?', userId); const t = J(p?.targets, {});
  const { est } = currentEstimates(userId);
  for (const s of SKILLS) if (est[s] != null && t[s] != null && est[s] >= t[s]) award(userId, `mastery-${s}`);
}

// ---------------------------------------------------------------- mistakes notebook
const INTERVALS = [1, 3, 7, 14, 30];
export function addMistake(userId, m, today) {
  const ex = get('SELECT id, times FROM mistakes WHERE user_id=? AND section=? AND IFNULL(question,\'\')=IFNULL(?,\'\') AND category=? AND status!=\'mastered\'', userId, m.section, m.question || null, m.category);
  if (ex) { run("UPDATE mistakes SET times=times+1, user_answer=?, status='reviewing', interval_days=1, next_review=? WHERE id=?", m.user_answer ?? null, addDays(today, 1), ex.id); return ex.id; }
  return run('INSERT INTO mistakes (user_id,section,category,qtype,question,user_answer,correct,explanation,lesson_ref,similar_ref,source,next_review) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
    userId, m.section, m.category, m.qtype || null, m.question || null, m.user_answer ?? null, m.correct ?? null, m.explanation || null, m.lesson_ref || null, m.similar_ref ? JSON.stringify(m.similar_ref) : null, m.source || null, addDays(today, 1)).lastInsertRowid;
}
export function reviewMistake(userId, id, success, today) {
  const m = get('SELECT * FROM mistakes WHERE id=? AND user_id=?', id, userId);
  if (!m) return null;
  if (success) {
    const idx = Math.max(0, INTERVALS.indexOf(m.interval_days)) + 1;
    if (idx >= 3) { run("UPDATE mistakes SET status='mastered', next_review=NULL WHERE id=?", id); addXP(userId, 5, 'mistake-mastered'); return 'mastered'; }
    run("UPDATE mistakes SET status='reviewing', interval_days=?, next_review=? WHERE id=?", INTERVALS[idx], addDays(today, INTERVALS[idx]), id);
    addXP(userId, 2, 'mistake-review'); return 'reviewing';
  }
  run("UPDATE mistakes SET status='reviewing', interval_days=1, next_review=?, times=times+1 WHERE id=?", addDays(today, 1), id);
  return 'reset';
}

// ---------------------------------------------------------------- vocabulary (SM-2 spaced repetition)
export function vocabCard(word) { return VOCAB_INDEX[word.toLowerCase()] || null; }
export function ensureNewCards(userId, testType, n, today) {
  const have = new Set(all('SELECT word FROM vocab_cards WHERE user_id=?', userId).map(r => r.word.toLowerCase()));
  const pool = VOCAB.filter(v => !have.has(v.word.toLowerCase()) && (v.level === 'both' || (testType === 'general' ? v.level === 'gen' : v.level === 'ac')));
  const pick = pool.slice(0, n);
  for (const v of pick) run('INSERT OR IGNORE INTO vocab_cards (user_id,word,due,source) VALUES (?,?,?,?)', userId, v.word, today, 'daily');
  return pick.length;
}
export function reviewCard(userId, id, rating, today) {
  // rating: 0 again, 1 hard, 2 good, 3 easy
  const c = get('SELECT * FROM vocab_cards WHERE id=? AND user_id=?', id, userId);
  if (!c) return null;
  let { ease, interval_days: iv, reps, lapses } = c;
  if (rating === 0) { reps = 0; lapses++; iv = 0; ease = Math.max(1.3, ease - 0.2); }
  else {
    reps++;
    if (reps === 1) iv = rating === 3 ? 3 : 1; else if (reps === 2) iv = rating === 1 ? 3 : 6; else iv = Math.round(iv * (rating === 1 ? 1.2 : rating === 3 ? ease * 1.3 : ease));
    ease = Math.max(1.3, ease + (rating === 1 ? -0.15 : rating === 3 ? 0.15 : 0));
    addXP(userId, 1, 'vocab');
  }
  const due = addDays(today, iv);
  run('UPDATE vocab_cards SET ease=?, interval_days=?, reps=?, lapses=?, due=? WHERE id=?', ease, iv, reps, lapses, due, id);
  return { due, interval: iv };
}
// Add bank words that appear in a text the learner worked with (reading, listening, writing).
export function harvestVocab(userId, text, source, today, max = 4) {
  if (!text) return [];
  const lt = text.toLowerCase();
  const have = new Set(all('SELECT word FROM vocab_cards WHERE user_id=?', userId).map(r => r.word.toLowerCase()));
  const found = VOCAB.filter(v => !have.has(v.word.toLowerCase()) && new RegExp(`\\b${v.word.toLowerCase().split(' ')[0].replace(/[^a-z-]/g, '').slice(0, Math.max(4, v.word.length - 2))}`).test(lt)).slice(0, max);
  for (const v of found) run('INSERT OR IGNORE INTO vocab_cards (user_id,word,due,source) VALUES (?,?,?,?)', userId, v.word, today, source);
  return found.map(v => v.word);
}

// ---------------------------------------------------------------- readiness
export function readiness(userId) {
  const p = get('SELECT targets, exam_date, tz FROM profiles WHERE user_id=?', userId);
  const t = J(p?.targets, {});
  const mocks = all("SELECT result, completed_at FROM assessments WHERE user_id=? AND status='completed' ORDER BY id DESC LIMIT 3", userId).map(r => ({ ...J(r.result, {}), at: r.completed_at }));
  const { est } = currentEstimates(userId);
  const reasons = [], next = [];
  if (!mocks.length) return { score: 0, status: 'Foundation building', reasons: ['No completed diagnostic or mock assessment yet.'], next: ['Complete the diagnostic assessment.'], components: {} };
  const last = mocks[0].bands || {};
  // 1. recent measured performance vs targets (40)
  let perf = 0;
  for (const s of SKILLS) { const gap = (t[s] ?? t.overall ?? 7) - (last[s] ?? 0); perf += gap <= 0 ? 10 : gap <= 0.5 ? 7 : gap <= 1 ? 4 : gap <= 1.5 ? 2 : 0; }
  // 2. consistency (15)
  let cons = 8;
  if (mocks.length >= 2) { const o = mocks.map(m => m.bands?.overall).filter(x => x != null); const spread = Math.max(...o) - Math.min(...o); cons = spread <= 0.5 ? 15 : spread <= 1 ? 9 : 4; }
  else reasons.push('Only one assessment so far — consistency cannot be judged yet.');
  // 3. course completion (15)
  const tot = get("SELECT COUNT(*) c FROM plan_tasks WHERE user_id=? AND date<=?", userId, localDate(p.tz)).c;
  const done = get("SELECT COUNT(*) c FROM plan_tasks WHERE user_id=? AND status='done'", userId).c;
  const comp = tot ? Math.min(1, done / tot) : 0;
  // 4. timed performance (15)
  const timed = all("SELECT result FROM attempts WHERE user_id=? AND mode='exam' AND status='submitted' AND skill IN ('listening','reading') ORDER BY id DESC LIMIT 6", userId).map(r => J(r.result, {}));
  const tAcc = timed.length ? timed.reduce((a, r) => a + (r.raw || 0) / Math.max(1, r.total || 1), 0) / timed.length : null;
  // 5. remaining weaknesses (15)
  const below = SKILLS.filter(s => (est[s] ?? 0) < (t[s] ?? t.overall ?? 7));
  const components = { performance: perf, consistency: cons, completion: Math.round(comp * 15), timed: tAcc == null ? 5 : Math.round(tAcc * 15), weaknesses: Math.round(15 * (1 - below.length / 4)) };
  const score = Math.round(Object.values(components).reduce((a, c) => a + c, 0));
  const allMeet = SKILLS.every(s => (last[s] ?? 0) >= (t[s] ?? t.overall ?? 7)) && (last.overall ?? 0) >= (t.overall ?? 0);
  const status = allMeet && (mocks.length >= 2 ? mocks[1].bands && SKILLS.every(s => (mocks[1].bands[s] ?? 0) >= (t[s] ?? 7)) : false) ? 'Consistently meeting target' : score >= 60 ? 'Approaching target' : score >= 35 ? 'Developing' : 'Foundation building';
  reasons.push(`Latest assessment: overall ${last.overall ?? '—'} vs target ${t.overall ?? '—'}.`);
  if (below.length) reasons.push(`Skills currently estimated below target: ${below.join(', ')}.`); else reasons.push('Every skill is currently estimated at or above target.');
  reasons.push(`Course completion so far: ${Math.round(comp * 100)}% of scheduled tasks.`);
  if (tAcc != null) reasons.push(`Accuracy in timed Listening/Reading practice: ${Math.round(tAcc * 100)}%.`); else reasons.push('No timed (exam-mode) practice yet.');
  if (below.length) next.push(`Prioritise ${below[0]}: complete the targeted tasks in your plan and review its mistakes.`);
  if (mocks.length < 2) next.push('Take another mock test to confirm your level.');
  if (tAcc == null || tAcc < 0.7) next.push('Do more practice in exam mode (timed, no replay) to build speed.');
  if (comp < 0.7) next.push('Catch up on scheduled tasks — consistency matters more than long sessions.');
  if (!next.length) next.push('Keep your routine, focus on accuracy, and avoid overloading the final days.');
  return { score, status, reasons, next, components, disclaimer: 'Readiness is a guide based on your practice data, not a prediction of your official IELTS result.' };
}

// ---------------------------------------------------------------- weekly challenges (reward real learning)
export function weeklyChallenges(userId) {
  const p = get('SELECT tz, targets FROM profiles WHERE user_id=?', userId);
  const today = localDate(p?.tz);
  const wd = weekday(today); const monday = addDays(today, -((wd + 6) % 7));
  const { est } = currentEstimates(userId); const t = J(p?.targets, {});
  const weakest = SKILLS.slice().sort((a, b) => ((est[a] ?? 0) - (t[a] ?? 7)) - ((est[b] ?? 0) - (t[b] ?? 7)))[0] || 'writing';
  const since = monday + ' 00:00:00';
  const weakDone = get("SELECT COUNT(*) c FROM attempts WHERE user_id=? AND skill=? AND status='submitted' AND submitted_at>=?", userId, weakest, since).c;
  const vocab = get("SELECT COUNT(*) c FROM xp_events WHERE user_id=? AND reason='vocab' AND created_at>=?", userId, since).c;
  const highAcc = all("SELECT result FROM attempts WHERE user_id=? AND skill IN ('listening','reading') AND status='submitted' AND submitted_at>=?", userId, since).map(r => J(r.result, {})).filter(r => r.total && r.raw / r.total >= 0.8).length;
  const mastered = get("SELECT COUNT(*) c FROM xp_events WHERE user_id=? AND reason='mistake-mastered' AND created_at>=?", userId, since).c;
  return [
    { id: 'weak', title: `Complete 3 ${weakest} practice activities`, progress: Math.min(3, weakDone), goal: 3 },
    { id: 'vocab', title: 'Recall 40 flashcards correctly', progress: Math.min(40, vocab), goal: 40 },
    { id: 'accuracy', title: 'Score 80%+ on a Listening or Reading set', progress: Math.min(1, highAcc), goal: 1 },
    { id: 'mistakes', title: 'Master 3 mistakes from your notebook', progress: Math.min(3, mastered), goal: 3 }
  ].map(c => ({ ...c, done: c.progress >= c.goal, weekOf: monday }));
}

// ---------------------------------------------------------------- reminders / notifications
export function computeNotifications(userId) {
  const p = get('SELECT * FROM profiles WHERE user_id=?', userId);
  if (!p?.onboarded) return;
  const s = J(p.settings, {});
  const prefs = { daily: true, upcoming: true, missed: true, vocab: true, mock: true, weekly: true, streak: true, countdown: true, final: true, ...(s.notify || {}) };
  const tz = p.tz || 'UTC';
  const today = localDate(tz);
  const now = new Date();
  const hm = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(now);
  const reminderTime = s.reminderTime || '18:00';
  const afterReminder = hm >= reminderTime;
  const add = (type, title, body, link, dedupe) => run('INSERT OR IGNORE INTO notifications (user_id,type,title,body,link,dedupe) VALUES (?,?,?,?,?,?)', userId, type, title, body || null, link || null, dedupe);
  const todayTasks = all("SELECT * FROM plan_tasks WHERE user_id=? AND date=?", userId, today);
  const pending = todayTasks.filter(t => t.status === 'pending');
  const daysLeft = p.exam_date ? daysBetween(today, p.exam_date) : null;
  const mins = pending.reduce((a, t) => a + t.minutes, 0);
  if (prefs.daily && afterReminder && pending.length) {
    const focus = pending.find(t => ['practice', 'mock', 'mini', 'lesson'].includes(t.kind));
    add('daily', `Your ${mins}-minute IELTS lesson is ready.`, daysLeft != null && focus ? `You have ${daysLeft} days until your IELTS exam. Today's focus: ${focus.title}.` : 'Open your study plan to begin.', '#/plan', `daily:${today}`);
  }
  if (prefs.countdown && daysLeft != null && [90, 60, 30, 21, 14, 7, 3, 1].includes(daysLeft)) add('countdown', `${daysLeft} day${daysLeft === 1 ? '' : 's'} until your IELTS exam`, daysLeft <= 7 ? 'Your plan now focuses on revision and rest — no cramming needed.' : 'Stay consistent with your daily plan.', '#/', `countdown:${today}`);
  if (prefs.final && daysLeft != null && daysLeft <= 3 && daysLeft >= 1) add('final', 'Final preparation', daysLeft === 1 ? 'Tomorrow is exam day: check your ID, location and start time, then rest.' : 'Review your mistake notebook and key strategies. Keep sessions light.', '#/plan', `final:${today}`);
  if (prefs.mock) {
    const tomorrowMock = get("SELECT title FROM plan_tasks WHERE user_id=? AND date=? AND kind='mock' AND status='pending' LIMIT 1", userId, addDays(today, 1));
    if (tomorrowMock) add('mock', 'Your mock examination checkpoint is scheduled for tomorrow.', tomorrowMock.title, '#/plan', `mock:${today}`);
  }
  if (prefs.missed) {
    const y = addDays(today, -1);
    const missed = get("SELECT COUNT(*) c FROM plan_tasks WHERE user_id=? AND date=? AND status='missed'", userId, y).c;
    if (missed) add('missed', `You missed ${missed} task${missed > 1 ? 's' : ''} yesterday`, 'Important ones have been spread across your next study days without overloading them.', '#/plan', `missed:${today}`);
  }
  if (prefs.vocab) {
    const due = get('SELECT COUNT(*) c FROM vocab_cards WHERE user_id=? AND due<=?', userId, today).c;
    if (due >= 10 && afterReminder) add('vocab', `${due} vocabulary cards are due for review`, 'A 5-minute review keeps them in long-term memory.', '#/vocabulary', `vocab:${today}`);
  }
  if (prefs.streak && afterReminder && hm >= '20:00') {
    const st = streak(userId);
    if (!st.studiedToday && st.current >= 2 && J(p.study_days, []).includes(weekday(today))) add('streak', `Keep your ${st.current}-day streak going`, 'Even 10 minutes counts.', '#/plan', `streak:${today}`);
  }
  if (prefs.weekly && weekday(today) === 1) {
    const from = addDays(today, -7);
    const secs = get('SELECT IFNULL(SUM(seconds),0) s FROM study_log WHERE user_id=? AND date>=? AND date<?', userId, from, today).s;
    const done = get("SELECT COUNT(*) c FROM plan_tasks WHERE user_id=? AND status='done' AND date>=? AND date<?", userId, from, today).c;
    const imp = all("SELECT skill, band, created_at FROM estimates WHERE user_id=? AND skill!='overall' AND created_at>=? ORDER BY id", userId, from + ' 00:00:00');
    const improved = [...new Set(imp.map(r => r.skill))].filter(sk => { const rows = all('SELECT band FROM estimates WHERE user_id=? AND skill=? ORDER BY id DESC LIMIT 2', userId, sk); return rows.length === 2 && rows[0].band > rows[1].band; });
    add('weekly', 'Your weekly progress summary', `Last week: ${Math.round(secs / 60)} minutes studied, ${done} tasks completed.${improved.length ? ` You improved your estimated ${improved.join(' and ')} score. Keep going!` : ''}`, '#/progress', `weekly:${today}`);
  }
  if (prefs.upcoming && !afterReminder && pending.length) {
    const first = pending[0];
    add('upcoming', 'Upcoming lesson today', `${first.title} (${first.minutes} min)`, '#/plan', `upcoming:${today}`);
  }
}
