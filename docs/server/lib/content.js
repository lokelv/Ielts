import { LISTENING } from '../content/listening.js';
import { READING, FORMS } from '../content/reading.js';
import { TASK1_ACADEMIC, TASK1_GENERAL, TASK2, MODEL_ANSWERS, generateTask2 } from '../content/writing.js';
import { PART1, CUE_CARDS, EXAMINER } from '../content/speaking.js';
import { checkAnswer } from './scoring.js';
import { get, J } from '../db.js';

export { LISTENING, READING, FORMS, TASK1_ACADEMIC, TASK1_GENERAL, TASK2, MODEL_ANSWERS, generateTask2, PART1, CUE_CARDS, EXAMINER };

export function findSet(id, userId) {
  if (!id) return null;
  if (String(id).startsWith('G')) {
    const r = get('SELECT data, user_id FROM generated_content WHERE id=?', Number(String(id).slice(1)));
    if (!r || (userId && r.user_id !== userId)) return null;
    return { ...J(r.data), id };
  }
  return LISTENING.find(s => s.id === id) || READING.find(s => s.id === id) || null;
}

export function allQuestions(set, groupIdx) {
  const out = [];
  set.groups.forEach((g, gi) => {
    if (groupIdx && !groupIdx.includes(gi)) return;
    g.questions.forEach(q => out.push({ ...q, type: g.type, group: gi, options: q.options || g.options, limit: g.limit }));
  });
  return out;
}
export const marksOf = q => q.marks || 1;

// Strip answers/explanations before sending to the browser.
export function publicSet(set, { groups } = {}) {
  const clone = JSON.parse(JSON.stringify(set));
  clone.groups = clone.groups.map((g, gi) => ({ ...g, index: gi, questions: g.questions.map(({ answer, explain, evidence, ...q }) => q) }))
    .filter(g => !groups || groups.includes(g.index));
  return clone;
}

export function gradeSet(set, answers = {}, { groups } = {}) {
  const qs = allQuestions(set, groups);
  let raw = 0, total = 0;
  const results = qs.map(q => {
    const key = String(q.id);
    const given = answers[key];
    const max = marksOf(q);
    total += max;
    let pts = 0, correct = false, note = null;
    if (q.type === 'multi') {
      const g = (Array.isArray(given) ? given : []).map(x => String(x).toUpperCase());
      pts = g.slice(0, q.answer.length).filter(x => q.answer.includes(x)).length;
      correct = pts === max;
    } else {
      const r = checkAnswer(q, given); correct = r.correct; note = r.note || null; pts = correct ? 1 : 0;
    }
    if (given == null || given === '' || (Array.isArray(given) && !given.length)) note = note || 'blank';
    raw += pts;
    return { id: key, type: q.type, q: q.q, options: q.options, given: given ?? null, answer: q.answer, correct, points: pts, max, explain: q.explain, evidence: q.evidence, note, group: q.group };
  });
  return { raw, total, results };
}

export function task1Prompt(id) { return TASK1_ACADEMIC.find(p => p.id === id) || TASK1_GENERAL.find(p => p.id === id) || null; }
export function task2Prompt(id) { return TASK2.find(p => p.id === id) || null; }
