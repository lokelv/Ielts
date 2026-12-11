import * as ai from './ai.js';
import { analyzeWriting, analyzeSpeaking, applyCorrections, roundOverall, speakingBand } from './scoring.js';

const validCrit = (o, keys) => o && o.criteria && keys.every(k => Number.isFinite(+o.criteria[k]) && +o.criteria[k] >= 0 && +o.criteria[k] <= 9);
const clamp9 = x => Math.max(0, Math.min(9, Math.round(+x)));

export async function evaluateWriting({ text, prompt, task, testType }) {
  const rules = analyzeWriting(text, { task, testType, prompt });
  const base = { ...rules, band: roundOverall(rules.taskBand), corrected: applyCorrections(text, rules.errors) };
  const st = await ai.status();
  if (!st.available || rules.stats.words < 20) return { ...base, aiNote: st.available ? 'Too short for AI evaluation.' : st.detail };
  const crit1 = task === 1 ? (testType === 'general' ? 'Task Achievement (letter: covers all three bullet points, clear purpose, appropriate tone)' : 'Task Achievement (accurate overview of main trends, key features supported with data, no opinions)') : 'Task Response (answers all parts of the question, clear position throughout, developed and supported ideas)';
  const system = `You are an experienced IELTS Writing examiner and teacher. Assess the candidate's response using the public IELTS Writing band descriptors.
Criteria: ta = ${crit1}; cc = Coherence and Cohesion; lr = Lexical Resource; gra = Grammatical Range and Accuracy.
Give each criterion a WHOLE band 0-9. Be realistic and strict like a real examiner; do not inflate. Responses under ${task === 1 ? 150 : 250} words must be penalised in ${task === 1 ? 'Task Achievement' : 'Task Response'}.
Prefer natural, accurate language over rare or showy words in your suggestions. Teach: explain WHY.
Return JSON exactly in this shape:
{"criteria":{"ta":6,"cc":6,"lr":6,"gra":6},
"explanations":{"ta":"...","cc":"...","lr":"...","gra":"..."},
"summary":"2-3 sentence overall feedback",
"corrections":[{"original":"exact phrase from the text","suggestion":"corrected phrase","explanation":"why","category":"grammar|vocabulary|spelling|punctuation|coherence"}],
"paragraphFeedback":[{"index":1,"feedback":"..."}],
"vocabulary":[{"original":"word or phrase used","better":"more precise/natural alternative","example":"example sentence"}],
"structure":"analysis of the essay/report structure",
"nextSteps":["specific action 1","specific action 2","specific action 3"],
"improvedVersion":"a rewritten version of the candidate's response at about one band higher, keeping their ideas"}
Check spelling, capitalization, sentence endings, punctuation, apostrophes, and grammatical agreement. Use at most 12 corrections and 6 vocabulary items. "original" must be copied exactly from the candidate text.`;
  const user = `Test: IELTS ${testType === 'general' ? 'General Training' : 'Academic'} Writing Task ${task}.\nQuestion: ${prompt.text}${prompt.chart ? `\nChart data (JSON): ${JSON.stringify(prompt.chart)}` : ''}${prompt.image ? '\nA chart image was displayed to the learner. You only have the prompt text. Explain any limits on checking chart accuracy.' : ''}\n\nMeasured statistics (computed, reliable): ${JSON.stringify({ words: rules.stats.words, paragraphs: rules.stats.paragraphs, sentences: rules.stats.sentences, linkingDevices: Object.keys(rules.stats.linkers).length, detectedErrors: rules.errors.length })}\n\nCandidate response:\n"""\n${text}\n"""`;
  try {
    const out = await ai.completeJSON({ system, messages: [{ role: 'user', content: user }], timeoutMs: 240000, temperature: 0.2 }, o => validCrit(o, ['ta', 'cc', 'lr', 'gra']));
    const criteria = Object.fromEntries(['ta', 'cc', 'lr', 'gra'].map(k => [k, clamp9(out.criteria[k])]));
    if (rules.stats.words < (task === 1 ? 150 : 250) * 0.6) criteria.ta = Math.min(criteria.ta, 5);
    const taskBand = (criteria.ta + criteria.cc + criteria.lr + criteria.gra) / 4;
    const corrections = (Array.isArray(out.corrections) ? out.corrections : []).filter(c => c && c.original && text.includes(c.original)).slice(0, 15);
    return {
      method: 'ai', provider: st.provider, model: st.model, criteria, criteriaNames: rules.criteriaNames, taskBand: +taskBand.toFixed(2), band: roundOverall(taskBand),
      explanations: out.explanations || {}, summary: out.summary || '', errors: [...corrections, ...rules.errors.filter(e => !corrections.some(c => c.original === e.original))].slice(0, 25),
      paragraphs: rules.paragraphs.map(p => ({ ...p, feedback: [...(out.paragraphFeedback || []).filter(f => +f.index === p.index).map(f => f.feedback), ...p.feedback.filter(f => f !== 'Clear paragraph.')] })),
      vocabulary: Array.isArray(out.vocabulary) ? out.vocabulary.slice(0, 8) : [], structure: out.structure || '', nextSteps: Array.isArray(out.nextSteps) ? out.nextSteps : [],
      corrected: out.improvedVersion || base.corrected, improvedIsAI: !!out.improvedVersion,
      stats: rules.stats, notes: rules.notes, rulesCriteria: rules.criteria,
      limitations: `AI estimate by a local model (${st.model}). Automated scoring can differ from a trained examiner by a band or more; treat it as guidance, not an official score.`
    };
  } catch (e) {
    return { ...base, aiNote: `Local AI evaluation failed (${e.message}); showing rule-based estimate.` };
  }
}

export async function evaluateSpeaking({ responses, part }) {
  // responses: [{question, transcript, durationSec, pauses, confidence, part}]
  const per = responses.map(r => ({ ...r, analysis: analyzeSpeaking({ ...r, part: r.part || part }) }));
  const all = responses.map(r => r.transcript).join(' ');
  const totalDur = responses.reduce((a, r) => a + (r.durationSec || 0), 0);
  const pauses = responses.flatMap(r => r.pauses || []);
  const confs = responses.map(r => r.confidence).filter(c => c > 0);
  const agg = analyzeSpeaking({ transcript: all, durationSec: totalDur, pauses, confidence: confs.length ? confs.reduce((a, c) => a + c, 0) / confs.length : null, part: part === 'full' ? 2 : +part || 1 });
  const base = { ...agg, perResponse: per.map(p => ({ question: p.question, transcript: p.transcript, stats: p.analysis.stats, errors: p.analysis.errors })) };
  const st = await ai.status();
  if (!st.available || agg.stats.words < 15) return { ...base, aiNote: st.available ? 'Too little speech for AI evaluation.' : st.detail };
  const system = `You are an experienced IELTS Speaking examiner and coach. You receive automatic speech-recognition TRANSCRIPTS plus measured timing statistics. You cannot hear the audio.
Assess Fluency and Coherence (fc), Lexical Resource (lr), Grammatical Range and Accuracy (gra) as WHOLE bands 0-9 using the public IELTS descriptors, based on the transcript and the measured statistics (speech rate, pauses, fillers, repetition). Be realistic; do not inflate.
Do NOT score pronunciation (it is estimated separately from measured data). Note that transcription can hide or introduce errors.
Return JSON: {"criteria":{"fc":6,"lr":6,"gra":6},"explanations":{"fc":"...","lr":"...","gra":"..."},"summary":"...","corrections":[{"original":"exact words from transcript","suggestion":"...","explanation":"..."}],"vocabulary":[{"original":"...","better":"...","example":"..."}],"recommendations":["...","...","..."],"betterAnswer":{"question":"one of the questions","answer":"a natural band-8 style model answer using the candidate's ideas"}}`;
  const user = `Speaking test part(s): ${part}.\nMeasured statistics: ${JSON.stringify({ words: agg.stats.words, wpm: agg.stats.wpm, longPauses: agg.stats.longPauses, fillers: agg.stats.fillers, repeats: agg.stats.repeats })}\n\n` + responses.map((r, i) => `Q${i + 1}: ${r.question}\nA${i + 1} (${Math.round(r.durationSec || 0)}s): ${r.transcript || '(no speech recognised)'}`).join('\n\n');
  try {
    const out = await ai.completeJSON({ system, messages: [{ role: 'user', content: user }], timeoutMs: 180000, temperature: 0.2 }, o => validCrit(o, ['fc', 'lr', 'gra']));
    const criteria = { fc: clamp9(out.criteria.fc), lr: clamp9(out.criteria.lr), gra: clamp9(out.criteria.gra), p: agg.criteria.p };
    return {
      ...base, method: 'ai', provider: st.provider, model: st.model, criteria,
      band: speakingBand(criteria),
      explanations: { ...out.explanations, p: agg.notes.p.join(' ') }, summary: out.summary || '',
      errors: [...(Array.isArray(out.corrections) ? out.corrections : []), ...agg.errors].slice(0, 20),
      vocabulary: Array.isArray(out.vocabulary) ? out.vocabulary.slice(0, 8) : [], recommendations: Array.isArray(out.recommendations) ? out.recommendations : [], betterAnswer: out.betterAnswer || null,
      rulesCriteria: agg.criteria,
      limitations: `Fluency, vocabulary and grammar estimated by a local AI model (${st.model}) from your transcript and measured timing. Pronunciation is only approximated from speech-recogniser confidence. Not an official score.`
    };
  } catch (e) { return { ...base, aiNote: `Local AI evaluation failed (${e.message}); showing rule-based estimate.` }; }
}

export async function followUpQuestion(question, transcript) {
  const st = await ai.status();
  if (!st.available) return null;
  try {
    const out = await ai.completeJSON({ system: 'You are an IELTS Speaking examiner in Part 3. Ask ONE natural, open follow-up question that builds on the candidate\'s answer and invites a more abstract discussion. Do not comment on the answer. Return JSON {"question":"..."}', messages: [{ role: 'user', content: `Previous question: ${question}\nCandidate answer: ${transcript}` }], timeoutMs: 60000, temperature: 0.7 }, o => typeof o.question === 'string' && o.question.length > 10);
    return out.question;
  } catch { return null; }
}

export async function generateWritingPrompt(task, testType) {
  const st = await ai.status();
  if (!st.available) return null;
  const spec = task === 2 ? 'an original IELTS Writing Task 2 essay question (choose a type: opinion, discussion, advantages/disadvantages, problem/solution or two-part). Return {"text":"...","type":"..."}' : testType === 'general' ? 'an original IELTS General Training Task 1 letter task with exactly three bullet points. Return {"text":"full task text","bullets":["...","...","..."],"tone":"formal|semi-formal|informal"}' : 'an original IELTS Academic Task 1 bar chart task with invented data. Return {"text":"task text","chart":{"title":"...","categories":["...4-6 items"],"series":[{"name":"...","values":[numbers]},{"name":"...","values":[numbers]}],"unit":"..."}}';
  try {
    const out = await ai.completeJSON({ system: 'You write original IELTS-style practice material. Never copy real exam papers.', messages: [{ role: 'user', content: `Write ${spec}` }], timeoutMs: 90000, temperature: 0.9 }, o => typeof o.text === 'string' && o.text.length > 40);
    if (task === 1 && testType !== 'general') { if (!out.chart?.series?.length || !out.chart.categories?.length) return null; out.kind = 'bar'; }
    return { ...out, id: `AI-${Date.now()}`, generated: 'ai' };
  } catch { return null; }
}

// Generate a new reading or listening set in the app's schema (validated before use).
export async function generateSet(skill, testType, difficulty = 2) {
  const st = await ai.status();
  if (!st.available) return null;
  const schema = skill === 'reading'
    ? `{"title":"...","paragraphs":[["A","~90 words"],["B","..."],["C","..."],["D","..."],["E","..."]],"groups":[{"type":"tfng","instructions":"Choose TRUE, FALSE or NOT GIVEN.","options":["TRUE","FALSE","NOT GIVEN"],"questions":[{"id":1,"q":"statement","answer":"TRUE","explain":"why","evidence":"exact quote from the passage"}]},{"type":"mcq","instructions":"Choose the correct letter, A, B or C.","questions":[{"id":6,"q":"question","options":["...","...","..."],"answer":"B","explain":"...","evidence":"exact quote"}]},{"type":"gap","limit":"ONE WORD ONLY","instructions":"Complete the sentences. Write ONE WORD ONLY from the passage.","questions":[{"id":9,"q":"sentence with ______","answer":["word"],"explain":"...","evidence":"exact quote"}]}]}`
    : `{"title":"...","part":1,"context":"one sentence","speakers":{"Name1":{"accent":"en-GB","gender":"f"},"Name2":{"accent":"en-AU","gender":"m"}},"script":[["Name1","line"],["Name2","line"]],"groups":[{"type":"gap","limit":"ONE WORD AND/OR A NUMBER","instructions":"Complete the notes.","questions":[{"id":1,"q":"... ______","answer":["answer"],"explain":"...","evidence":"exact quote from script"}]},{"type":"mcq","instructions":"Choose the correct letter, A, B or C.","questions":[{"id":6,"q":"...","options":["...","...","..."],"answer":"A","explain":"...","evidence":"exact quote"}]}]}`;
  const sys = `You write ORIGINAL IELTS-style ${skill} practice for ${testType === 'general' ? 'General Training' : 'Academic'} learners at difficulty ${difficulty}/3. Never copy real exam material. Every answer must be clearly supported by the ${skill === 'reading' ? 'passage' : 'script'}; include distractors. ${skill === 'reading' ? 'Passage 450-550 words. 5 TFNG (mix of TRUE, FALSE and NOT GIVEN), 3 MCQ, 4 gap questions.' : 'Script 350-450 words with 2 speakers, 5 gap questions and 3 MCQ; spell any names letter by letter. Accents allowed: en-GB, en-US, en-AU, en-CA, en-IE, en-IN, en-NZ.'} Return JSON only in this exact shape: ${schema}`;
  try {
    const out = await ai.completeJSON({ system: sys, messages: [{ role: 'user', content: 'Create the set now on a fresh, interesting topic.' }], timeoutMs: 300000, temperature: 0.8 }, o => {
      if (!o.title || !Array.isArray(o.groups) || !o.groups.length) return false;
      const text = skill === 'reading' ? (o.paragraphs || []).map(p => p[1]).join(' ') : (o.script || []).map(l => l[1]).join(' ');
      if (text.split(/\s+/).length < 200) return false;
      return o.groups.every(g => Array.isArray(g.questions) && g.questions.every(q => q.q && q.answer != null));
    });
    let n = 1;
    out.groups.forEach(g => g.questions.forEach(q => { q.id = n++; if (g.type === 'gap' && !Array.isArray(q.answer)) q.answer = [String(q.answer)]; if (g.type !== 'gap') q.answer = String(q.answer).toUpperCase(); }));
    return { ...out, testType, difficulty, minutes: skill === 'reading' ? 20 : 10, generated: 'ai', skill };
  } catch { return null; }
}

export async function generateExercises(topic, level) {
  const st = await ai.status();
  if (!st.available) return null;
  try {
    const out = await ai.completeJSON({ system: 'You create short, accurate English practice exercises for IELTS learners. Return JSON {"title":"...","items":[{"type":"mcq","q":"...","options":["...","...","..."],"answer":"A","explain":"..."}]} with 6 items; "answer" is the letter of the correct option.', messages: [{ role: 'user', content: `Topic: ${topic}. Learner level: about band ${level}.` }], timeoutMs: 120000, temperature: 0.6 }, o => Array.isArray(o.items) && o.items.length >= 3 && o.items.every(i => i.q && Array.isArray(i.options) && /^[A-D]$/.test(String(i.answer).toUpperCase())));
    out.items.forEach(i => i.answer = String(i.answer).toUpperCase());
    return out;
  } catch { return null; }
}
