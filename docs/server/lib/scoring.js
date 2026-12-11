import { findSpellingIssues } from './spelling.js';
// IELTS-style scoring. Everything here is an ESTIMATE, never an official result.
// Raw-score conversion tables follow widely published IELTS guidance (approximate; the
// official tables vary slightly between test versions).

const LISTENING = [[39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [18, 5.5], [16, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [2, 2], [1, 1], [0, 0]];
const READING_AC = [[39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [2, 2], [1, 1], [0, 0]];
const READING_GT = [[40, 9], [39, 8.5], [37, 8], [36, 7.5], [34, 7], [32, 6.5], [30, 6], [27, 5.5], [23, 5], [19, 4.5], [15, 4], [12, 3.5], [9, 3], [6, 2.5], [3, 2], [1, 1], [0, 0]];

export function rawToBand(skill, raw, total = 40, testType = 'academic') {
  const scaled = total === 40 ? raw : Math.round((raw / Math.max(1, total)) * 40);
  const table = skill === 'listening' ? LISTENING : testType === 'general' ? READING_GT : READING_AC;
  for (const [min, band] of table) if (scaled >= min) return { band, scaled, table: skill === 'listening' ? 'Listening' : testType === 'general' ? 'General Training Reading' : 'Academic Reading' };
  return { band: 0, scaled, table: '' };
}

// Official overall rounding: .25 rounds up to .5, .75 rounds up to the next whole band.
export function roundOverall(avg) {
  const whole = Math.floor(avg);
  const frac = avg - whole;
  if (frac < 0.25) return whole;
  if (frac < 0.75) return whole + 0.5;
  return whole + 1;
}
export const roundHalf = roundOverall;

export function overallBand(b) {
  const vals = ['listening', 'reading', 'writing', 'speaking'].map(k => b[k]).filter(v => typeof v === 'number');
  if (vals.length < 4) return null;
  return roundOverall(vals.reduce((a, c) => a + c, 0) / 4);
}

// Task 2 counts twice as much as Task 1.
export function writingBand(t1, t2) {
  if (t1 == null && t2 == null) return null;
  if (t1 == null) return roundOverall(t2);
  if (t2 == null) return roundOverall(t1);
  return roundOverall((t1 + 2 * t2) / 3);
}

export const clampBand = b => Math.max(0, Math.min(9, Math.round(b * 2) / 2));

// ---------------------------------------------------------------- text analysis
const COMMON = new Set(`the be to of and a in that have i it for not on with he as you do at this but his by from they we say her she or an will my one all would there their what so up out if about who get which go me when make can like time no just him know take people into year your good some could them see other than then now look only come its over think also back after use two how our work first well way even new want because any these give day most us is are was were been has had did does said made went got thing things very much many more lot lots really big small get gets getting go goes going be being am each every same different important problem problems good bad better best way ways child children kid kids country countries life world person school money job jobs home family friend friends place places`.split(/\s+/));
const LINKERS = ['however', 'moreover', 'furthermore', 'in addition', 'therefore', 'consequently', 'as a result', 'on the other hand', 'nevertheless', 'although', 'whereas', 'while', 'for example', 'for instance', 'in contrast', 'similarly', 'firstly', 'secondly', 'finally', 'in conclusion', 'to conclude', 'overall', 'because', 'since', 'thus', 'hence', 'despite', 'in spite of', 'not only', 'such as', 'this means', 'as well as', 'meanwhile', 'subsequently', 'in other words', 'to sum up', 'besides', 'otherwise', 'unless', 'even though'];
const SUBORDINATORS = ['although', 'because', 'which', 'who', 'whom', 'whose', 'where', 'when', 'if', 'unless', 'whereas', 'while', 'since', 'so that', 'even though', 'that'];
const FILLERS = ['um', 'uh', 'er', 'erm', 'ah', 'hmm', 'like', 'you know', 'i mean', 'sort of', 'kind of', 'basically', 'actually', 'literally', 'well'];
const INFORMAL = ['gonna', 'wanna', 'gotta', 'kinda', 'stuff', 'cos', 'ok', 'okay', 'yeah', 'nope', 'loads of', 'a lot of'];
const MISSPELLINGS = { recieve: 'receive', beleive: 'believe', goverment: 'government', enviroment: 'environment', untill: 'until', alot: 'a lot', definately: 'definitely', seperate: 'separate', occured: 'occurred', accomodation: 'accommodation', wich: 'which', becuase: 'because', becouse: 'because', thier: 'their', freind: 'friend', tommorow: 'tomorrow', begining: 'beginning', neccessary: 'necessary', necesary: 'necessary', succesful: 'successful', sucessful: 'successful', advertisment: 'advertisement', arguement: 'argument', commitee: 'committee', concious: 'conscious', embarass: 'embarrass', existance: 'existence', foriegn: 'foreign', grammer: 'grammar', independant: 'independent', knowlege: 'knowledge', occassion: 'occasion', priviledge: 'privilege', publically: 'publicly', recomend: 'recommend', refered: 'referred', relevent: 'relevant', responsability: 'responsibility', truely: 'truly', wierd: 'weird', writting: 'writing', developement: 'development', enviromental: 'environmental', oppinion: 'opinion', opinon: 'opinion', populer: 'popular', comunity: 'community', technolgy: 'technology', tecnology: 'technology', experiance: 'experience', diffrent: 'different', importent: 'important', usefull: 'useful', helpfull: 'helpful', beautifull: 'beautiful', carefull: 'careful', peoples: 'people', informations: 'information', advices: 'advice', equipments: 'equipment', furnitures: 'furniture', researchs: 'research', knowledges: 'knowledge', childs: 'children', womens: 'women', mens: 'men', staffs: 'staff', homeworks: 'homework', evidences: 'evidence', luggages: 'luggage', transportation: null, studing: 'studying', comming: 'coming', runing: 'running', writen: 'written', choosen: 'chosen', tought: 'thought', thougth: 'thought', wheather: 'whether', loose: null, lenght: 'length', strenght: 'strength', heigth: 'height', fourty: 'forty', ninty: 'ninety', percents: 'per cent', persentage: 'percentage', procent: 'per cent', increse: 'increase', decrese: 'decrease', dramaticaly: 'dramatically', significently: 'significantly', basicly: 'basically', finaly: 'finally', realy: 'really', especialy: 'especially', generaly: 'generally', ussually: 'usually', usualy: 'usually' };
const UNCOUNTABLE_PL = new Set(['informations', 'advices', 'equipments', 'furnitures', 'researchs', 'knowledges', 'homeworks', 'evidences', 'luggages', 'staffs']);

export function tokenize(text) { return (text.toLowerCase().match(/[a-z']+/g) || []); }
export function sentences(text) { return text.replace(/\s+/g, ' ').split(/(?<=[.!?])\s+(?=[A-Za-z"“(])/).map(s => s.trim()).filter(Boolean); }


function writingMechanics(text) {
  const issues = [];
  const add = (index, original, suggestion, explanation) => {
    if (issues.length < 35) issues.push({ category: 'punctuation', index, original, suggestion, explanation });
  };
  for (const m of text.matchAll(/(?:^|\n\s*\n|[!?][”"')\]]*\s+|(?<!\b(?:Mr|Ms|Dr|Jr|Sr|St|vs|e\.g|i\.e))\.(?<!\b[A-Z]\.)[”"')\]]*\s+)[“"'(\[]?([a-z][\p{L}'’]*)/gu)) {
    const word = m[1];
    const index = m.index + m[0].lastIndexOf(word);
    add(index, word, word[0].toUpperCase() + word.slice(1), 'Start a sentence or paragraph with a capital letter.');
  }
  for (const m of text.matchAll(/[^\n]+(?:\n(?!\s*\n)[^\n]+)*/g)) {
    const line = m[0].trimEnd();
    if (/^(?:dear\b|(?:yours|sincerely|regards|best wishes)\b)/i.test(line.trim()) && !line.includes('\n')) continue;
    if ((line.match(/[\p{L}\p{N}]+/gu)?.length || 0) < 5 || /[.!?:;][”"')\]]*$/.test(line)) continue;
    const tail = line.match(/([\p{L}\p{N}'’]+)([”"')\]]*)$/u);
    if (tail) add(m.index + tail.index, tail[0], tail[1] + '.' + tail[2], 'Check the end of this paragraph for a missing full stop.');
  }
  for (const m of text.matchAll(/[^\S\n]+([,.;!?])/g)) {
    add(m.index, m[0], m[1], 'Remove the extra space before punctuation.');
  }
  for (const m of text.matchAll(/([,;!?])([A-Za-z])/g)) {
    add(m.index, m[0], m[1] + ' ' + m[2], 'Leave a space after punctuation.');
  }
  for (const m of text.matchAll(/\b(dont|doesnt|didnt|shouldnt|wouldnt|couldnt|havent|hasnt|isnt|arent|wasnt|werent)\b/gi)) {
    const word = m[0];
    add(m.index, word, word.slice(0, -1) + "'" + word.slice(-1), 'Add the missing apostrophe in this contraction.');
  }
  return issues;
}

// Rule-based error finder. Returns sentence-level corrections with explanations.
export function findErrors(text, { academic = true, mechanics = false } = {}) {
  const errs = [];
  const add = (category, original, suggestion, explanation) => { if (errs.length < 60) errs.push({ category, original, suggestion, explanation }); };
  const words = text.match(/[A-Za-z']+/g) || [];
  // spelling + uncountables
  const seen = new Set();
  for (const w of words) {
    const lw = w.toLowerCase();
    if (seen.has(lw)) continue;
    if (lw in MISSPELLINGS && MISSPELLINGS[lw]) {
      seen.add(lw);
      if (UNCOUNTABLE_PL.has(lw)) add('grammar', w, MISSPELLINGS[lw], `"${MISSPELLINGS[lw]}" is uncountable, so it has no plural -s form.`);
      else if (lw === 'peoples' || lw === 'childs' || lw === 'womens' || lw === 'mens') add('grammar', w, MISSPELLINGS[lw], `Irregular plural: use "${MISSPELLINGS[lw]}".`);
      else add('spelling', w, MISSPELLINGS[lw], `Spelling: "${MISSPELLINGS[lw]}".`);
    }
  }
  // lowercase i
  if (/(^|[^A-Za-z'])i([^A-Za-z']|$)/.test(text)) add('grammar', 'i', 'I', 'The pronoun "I" is always capitalised.');
  // doubled words
  for (const m of text.matchAll(/\b([A-Za-z]+)\s+\1\b/gi)) if (!['had', 'that'].includes(m[1].toLowerCase())) add('grammar', m[0], m[1], 'Repeated word.');
  // a/an
  for (const m of text.matchAll(/\b(a)\s+([aeio][a-z]+)/gi)) { if (!/^(one|uni|use|eu|uk)/i.test(m[2])) add('grammar', m[0], `an ${m[2]}`, 'Use "an" before a vowel sound.'); }
  for (const m of text.matchAll(/\b(an)\s+([bcdfgjklmnpqrstvwxyz][a-z]+)/gi)) { if (!/^(hour|honest|honou?r|heir)/i.test(m[2])) add('grammar', m[0], `a ${m[2]}`, 'Use "a" before a consonant sound.'); }
  // subject-verb agreement (common patterns)
  const sva = [
    [/\b(he|she|it|this|that|everyone|everybody|nobody|somebody)\s+(have|do|don't|were|are)\b/gi, (m) => { const fix = { have: 'has', do: 'does', "don't": "doesn't", were: 'was', are: 'is' }[m[2].toLowerCase()]; return [`${m[1]} ${fix}`, 'Third-person singular subjects take a singular verb.']; }],
    [/\b(people|children|they|we|students|governments)\s+(is|was|has|does|doesn't)\b/gi, (m) => { const fix = { is: 'are', was: 'were', has: 'have', does: 'do', "doesn't": "don't" }[m[2].toLowerCase()]; return [`${m[1]} ${fix}`, 'Plural subjects take a plural verb.']; }],
    [/\b(there is)\s+(many|several|a lot of|lots of|few|two|three)\b/gi, (m) => [`there are ${m[2]}`, '"There are" is used before plural nouns.']],
    [/\b(more|less)\s+(better|worse|easier|harder|bigger|smaller|faster|cheaper)\b/gi, (m) => [m[2], 'Double comparative: the comparative form already means "more".']],
    [/\b(can|could|should|would|must|will|may|might)\s+to\s+([a-z]+)/gi, (m) => [`${m[1]} ${m[2]}`, 'Modal verbs are followed by the bare infinitive (no "to").']],
    [/\b(can|could|should|would|must|will|may|might)\s+(goes|has|does|makes|gets|takes|is)\b/gi, (m) => [`${m[1]} ${({ goes: 'go', has: 'have', does: 'do', makes: 'make', gets: 'get', takes: 'take', is: 'be' })[m[2].toLowerCase()]}`, 'After a modal verb use the base form.']],
    [/\b(didn't|did not|doesn't|does not|don't|do not)\s+(went|had|made|took|saw|got|came|did)\b/gi, (m) => [`${m[1]} ${({ went: 'go', had: 'have', made: 'make', took: 'take', saw: 'see', got: 'get', came: 'come', did: 'do' })[m[2].toLowerCase()]}`, 'After do/does/did use the base form of the verb.']],
    [/\b(is|are|was|were)\s+(agree|disagree)\b/gi, (m) => [m[2], '"Agree" is a verb: say "I agree", not "I am agree".']],
    [/\b(discuss|emphasise|emphasize|mention)\s+about\b/gi, (m) => [m[1], `"${m[1]}" takes a direct object — no "about".`]],
    [/\b(according)\s+(with|for)\b/gi, () => ['according to', 'The correct phrase is "according to".']],
    [/\b(depend|depends|depending)\s+(of|from)\b/gi, (m) => [`${m[1]} on`, '"Depend" is followed by "on".']],
    [/\bin the other hand\b/gi, () => ['on the other hand', 'Fixed phrase: "on the other hand".']],
    [/\bmost of people\b/gi, () => ['most people', 'Use "most people" (or "most of the people" for a specific group).']],
    [/\bthe most of\b/gi, () => ['most of', 'Use "most of", without "the".']],
    [/\b(a|one) (\w+ )?(people|children|students)\b/gi, (m) => [m[0].replace(/^(a|one) /i, ''), 'Plural nouns do not take "a/one".']],
  ];
  for (const [re, fn] of sva) for (const m of text.matchAll(re)) { const [s, e] = fn(m); add('grammar', m[0], s, e); }
  if (mechanics) {
    const fixes = writingMechanics(text).filter(error => !(error.original === 'i' && error.suggestion === 'I'));
    const known = new Set([...errs, ...fixes.filter(error => /apostrophe/.test(error.explanation))].map(error => error.original.toLowerCase()));
    errs.push(...fixes, ...findSpellingIssues(text, known));
  }
  // sentence-level
  const sents = sentences(text);
  for (const s of sents) {
    if (!mechanics && /^[a-z]/.test(s)) add('punctuation', s.slice(0, 40), s[0].toUpperCase() + s.slice(1, 40), 'Start every sentence with a capital letter.');
    const wc = (s.match(/[A-Za-z']+/g) || []).length;
    const commas = (s.match(/[,;:]/g) || []).length;
    if (wc > 45 && commas < 2) add('sentence-structure', s.slice(0, 60) + '…', 'Split into two or three sentences', 'This sentence is very long with little punctuation, which makes it hard to follow (possible run-on).');
    if (/^(because|which|although)\b[^,]*\.$/i.test(s) && wc < 12) add('sentence-structure', s, 'Join this to the previous sentence', 'This looks like a sentence fragment: a dependent clause cannot stand alone.');
  }
  if (!mechanics) for (const m of text.matchAll(/\s+([,.;:!?])/g)) { add('punctuation', m[0], m[1], 'No space before punctuation.'); break; }
  if (academic) {
    for (const f of INFORMAL) { const re = new RegExp(`\\b${f}\\b`, 'i'); const m = text.match(re); if (m && f !== 'a lot of') add('vocabulary', m[0], 'more formal alternative', `"${m[0]}" is informal for an academic task.`); }
    const contr = text.match(/\b(can't|won't|don't|doesn't|isn't|aren't|it's|I'm|they're|we're|didn't|shouldn't|wouldn't)\b/i);
    if (contr) add('vocabulary', contr[0], 'full form (e.g. "do not")', 'Avoid contractions in formal writing.');
  }
  return errs;
}

export function lexicalStats(text) {
  const toks = tokenize(text);
  const content = toks.filter(t => !COMMON.has(t) && t.length > 2);
  const uniq = new Set(toks);
  const freq = {};
  for (const t of content) freq[t] = (freq[t] || 0) + 1;
  const overused = Object.entries(freq).filter(([w, c]) => c >= 4 && c / Math.max(1, toks.length) > 0.02).sort((a, b) => b[1] - a[1]).slice(0, 5);
  // moving-average TTR over 50-word windows (more stable than plain TTR)
  let mattr = uniq.size / Math.max(1, toks.length);
  if (toks.length >= 60) {
    let sum = 0, n = 0;
    for (let i = 0; i + 50 <= toks.length; i += 10) { sum += new Set(toks.slice(i, i + 50)).size / 50; n++; }
    mattr = sum / n;
  }
  const longWords = toks.filter(t => t.length >= 8).length / Math.max(1, toks.length);
  const lessCommon = content.length / Math.max(1, toks.length);
  return { words: toks.length, unique: uniq.size, mattr: +mattr.toFixed(3), longWordRatio: +longWords.toFixed(3), lessCommonRatio: +lessCommon.toFixed(3), overused };
}

function countPhrases(text, list) {
  const lt = ' ' + text.toLowerCase().replace(/[^a-z' ]/g, ' ').replace(/\s+/g, ' ') + ' ';
  const found = {};
  for (const p of list) { const re = new RegExp(`\\s${p.replace(/ /g, '\\s')}\\s`, 'g'); const c = (lt.match(re) || []).length; if (c) found[p] = c; }
  return found;
}

const band = x => Math.max(1, Math.min(9, Math.round(x)));

// Transparent rule-based writing estimate. Used when local AI is unavailable, and always
// shown alongside AI results as measured text statistics. Capped at 7: rules cannot judge
// the qualities that separate bands 8 and 9.
export function analyzeWriting(text, { task = 2, testType = 'academic', prompt = {} } = {}) {
  const academic = !(testType === 'general' && task === 1);
  const paras = text.split(/\n\s*\n|\r\n\s*\r\n/).map(p => p.trim()).filter(Boolean);
  const sents = sentences(text);
  const lex = lexicalStats(text);
  const wc = lex.words;
  const minWords = task === 1 ? 150 : 250;
  const linkers = countPhrases(text, LINKERS);
  const linkerTypes = Object.keys(linkers).length;
  const linkerTotal = Object.values(linkers).reduce((a, c) => a + c, 0);
  const subs = countPhrases(text, SUBORDINATORS);
  const complexRatio = sents.filter(s => SUBORDINATORS.some(w => new RegExp(`\\b${w}\\b`, 'i').test(s))).length / Math.max(1, sents.length);
  const lens = sents.map(s => (s.match(/[A-Za-z']+/g) || []).length);
  const avgLen = lens.reduce((a, c) => a + c, 0) / Math.max(1, lens.length);
  const lenSd = Math.sqrt(lens.reduce((a, c) => a + (c - avgLen) ** 2, 0) / Math.max(1, lens.length));
  const errors = findErrors(text, { academic, mechanics: true });
  const grammarErrors = errors.filter(e => e.category === 'grammar' || e.category === 'sentence-structure').length;
  const spellErrors = errors.filter(e => e.category === 'spelling').length;
  const errRate = (grammarErrors + spellErrors * 0.6) / Math.max(1, wc / 100);
  const lt = text.toLowerCase();
  const notes = { ta: [], cc: [], lr: [], gra: [] };

  // ---- Task achievement / response
  let ta = 6;
  if (wc < minWords) { const short = (minWords - wc) / minWords; ta -= short > 0.4 ? 2.5 : short > 0.15 ? 1.5 : 0.5; notes.ta.push(`Under length: ${wc} words (minimum ${minWords}). Examiners penalise short answers.`); }
  else notes.ta.push(`Length OK: ${wc} words.`);
  const promptWords = new Set(tokenize(`${prompt.text || ''} ${(prompt.bullets || []).join(' ')}`).filter(t => t.length > 4 && !COMMON.has(t)));
  const covered = [...promptWords].filter(w => lt.includes(w.slice(0, Math.max(5, w.length - 2))));
  const coverage = promptWords.size ? covered.length / promptWords.size : 0.6;
  if (coverage < 0.3) { ta -= 1; notes.ta.push('Few key ideas from the question appear in your answer — check you are answering the exact question.'); }
  if (task === 1 && testType === 'academic') {
    if (/\boverall\b|\bin general\b|\bit is clear\b|\bit is evident\b/.test(lt)) { ta += 0.5; notes.ta.push('Overview statement detected (needed for band 6+).'); }
    else { ta -= 1; notes.ta.push('No clear overview found. Academic Task 1 needs a summary of the main trends (e.g. "Overall, …").'); }
    const nums = (text.match(/\d+(\.\d+)?\s?(%|per cent|percent|million|billion|thousand)?/g) || []).length;
    if (nums >= 4) notes.ta.push(`${nums} data references found — good use of figures.`); else { ta -= 0.5; notes.ta.push('Very few figures — support key features with data.'); }
  } else if (task === 1) {
    const hasGreeting = /^\s*dear\b/i.test(text);
    const hasClose = /(yours (sincerely|faithfully)|best (wishes|regards)|kind regards|regards|all the best|love)\s*,?/i.test(text);
    if (!hasGreeting) { ta -= 0.5; notes.ta.push('No greeting found ("Dear …,").'); }
    if (!hasClose) { ta -= 0.5; notes.ta.push('No sign-off found (e.g. "Yours faithfully", "Best wishes").'); }
    const bullets = prompt.bullets || [];
    let hit = 0;
    for (const b of bullets) { const kw = tokenize(b).filter(t => t.length > 4 && !COMMON.has(t)); if (kw.some(k => lt.includes(k.slice(0, 5)))) hit++; }
    if (bullets.length) { notes.ta.push(`About ${hit} of ${bullets.length} bullet points appear to be addressed.`); if (hit < bullets.length) ta -= (bullets.length - hit) * 0.75; }
  } else {
    if (/\b(i (strongly )?(believe|think|agree|disagree)|in my (view|opinion)|this essay (will )?(argue|argues|discuss))/i.test(text)) notes.ta.push('A clear position/purpose statement was found.');
    else { ta -= 0.75; notes.ta.push('No clear position statement found. State your view in the introduction and conclusion.'); }
    if (/\b(in conclusion|to conclude|to sum up|in summary|overall,)/i.test(text)) notes.ta.push('Conclusion signposting found.'); else { ta -= 0.5; notes.ta.push('No clear conclusion found.'); }
    if (/\b(for example|for instance|such as|e\.g\.)/i.test(text)) { ta += 0.25; notes.ta.push('Supporting examples found.'); } else notes.ta.push('Add specific examples to support your main ideas.');
  }

  // ---- Coherence & cohesion
  let cc = 6;
  const expectParas = task === 1 ? 3 : 4;
  if (paras.length <= 1) { cc -= 1.5; notes.cc.push('Only one paragraph — organise ideas into clear paragraphs.'); }
  else if (paras.length < expectParas) { cc -= 0.5; notes.cc.push(`${paras.length} paragraphs; ${expectParas}+ is usual for this task.`); }
  else notes.cc.push(`${paras.length} paragraphs — clear paragraphing.`);
  if (linkerTypes >= 6) { cc += 0.5; notes.cc.push(`Good range of linking devices (${linkerTypes} different).`); }
  else if (linkerTypes <= 2) { cc -= 1; notes.cc.push('Very few linking devices — connect ideas with words like "however", "as a result".'); }
  else notes.cc.push(`${linkerTypes} different linking devices used.`);
  if (linkerTotal / Math.max(1, sents.length) > 0.9) { cc -= 0.5; notes.cc.push('Linking words may be overused/mechanical (almost every sentence starts with one).'); }
  if (/\b(this|these|such|it|they)\b/i.test(text)) notes.cc.push('Referencing words (this/these/they) found.');

  // ---- Lexical resource
  let lr = 5;
  if (lex.mattr >= 0.72) lr += 1.5; else if (lex.mattr >= 0.66) lr += 1; else if (lex.mattr < 0.55) lr -= 0.5;
  if (lex.lessCommonRatio >= 0.38) lr += 0.75; else if (lex.lessCommonRatio >= 0.3) lr += 0.25;
  if (lex.longWordRatio >= 0.14) lr += 0.25;
  notes.lr.push(`Lexical variety (moving TTR) ${lex.mattr}; ${Math.round(lex.lessCommonRatio * 100)}% less-common words.`);
  if (lex.overused.length) { lr -= 0.5; notes.lr.push(`Repeated words: ${lex.overused.map(([w, c]) => `"${w}" ×${c}`).join(', ')} — use synonyms or rephrase.`); }
  if (spellErrors) { lr -= Math.min(1.5, spellErrors * 0.3); notes.lr.push(`${spellErrors} spelling error(s) detected.`); }
  const informal = errors.filter(e => e.category === 'vocabulary').length;
  if (informal) { lr -= 0.5; notes.lr.push('Some informal vocabulary for the register.'); }

  // ---- Grammatical range & accuracy
  let gra = 5;
  if (complexRatio >= 0.5) gra += 1.25; else if (complexRatio >= 0.3) gra += 0.75; else gra -= 0.25;
  if (lenSd >= 6) gra += 0.5;
  notes.gra.push(`${Math.round(complexRatio * 100)}% of sentences contain a subordinate/relative clause; average sentence ${avgLen.toFixed(1)} words.`);
  if (/\b(had|has|have) been\b|\bwould have\b|\bif\b.*\bwould\b|\b(is|are|was|were|be|been) [a-z]+ed\b/i.test(text)) { gra += 0.5; notes.gra.push('Complex forms detected (perfect/conditional/passive).'); }
  if (errRate > 4) { gra -= 1.5; notes.gra.push(`High error density (~${errRate.toFixed(1)} detected errors per 100 words).`); }
  else if (errRate > 2) { gra -= 0.75; notes.gra.push(`Some errors (~${errRate.toFixed(1)} per 100 words).`); }
  else if (errRate < 0.6 && wc > 80) { gra += 0.5; notes.gra.push('Few detectable errors.'); }

  const cap = 7;
  const crit = { ta: Math.min(cap, band(ta)), cc: Math.min(cap, band(cc)), lr: Math.min(cap, band(lr)), gra: Math.min(cap, band(gra)) };
  if (wc < 20) { crit.ta = crit.cc = crit.lr = crit.gra = wc === 0 ? 0 : 1; }
  const taskBand = (crit.ta + crit.cc + crit.lr + crit.gra) / 4;
  const paragraphs = paras.map((p, i) => {
    const ps = sentences(p); const pw = (p.match(/[A-Za-z']+/g) || []).length;
    const fb = [];
    if (pw < 30 && i > 0 && i < paras.length - 1) fb.push('Short body paragraph — develop the idea with explanation and an example.');
    if (pw > 160) fb.push('Very long paragraph — consider splitting it.');
    if (ps.length && ps[0].split(' ').length > 35) fb.push('Opening sentence is long; make the topic sentence short and clear.');
    const pl = Object.keys(countPhrases(p, LINKERS));
    if (i > 0 && i < paras.length - 1 && !pl.length) fb.push('No linking words — show how this paragraph connects to your argument.');
    if (!fb.length) fb.push('Clear paragraph.');
    return { index: i + 1, words: pw, sentences: ps.length, feedback: fb };
  });
  return {
    method: 'rules',
    criteria: crit,
    criteriaNames: task === 1 ? { ta: 'Task Achievement', cc: 'Coherence & Cohesion', lr: 'Lexical Resource', gra: 'Grammatical Range & Accuracy' } : { ta: 'Task Response', cc: 'Coherence & Cohesion', lr: 'Lexical Resource', gra: 'Grammatical Range & Accuracy' },
    taskBand: +taskBand.toFixed(2),
    notes, errors, paragraphs,
    stats: { words: wc, paragraphs: paras.length, sentences: sents.length, avgSentenceLength: +avgLen.toFixed(1), complexSentenceRatio: +complexRatio.toFixed(2), linkers, ...lex },
    limitations: 'Rule-based estimate: measures length, structure, linking, vocabulary variety and detectable errors. It cannot judge idea quality, nuance or naturalness, so it never awards above band 7. Start Ollama for a fuller AI evaluation.'
  };
}

// Apply rule fixes to produce a corrected version (used when no AI is available).
export function applyCorrections(text, errors) {
  let out = text;
  const positioned = errors.filter(error => Number.isInteger(error.index)).sort((a, b) => b.index - a.index);
  let right = text.length;
  for (const error of positioned) {
    if (error.index + error.original.length > right) continue;
    out = out.slice(0, error.index) + error.suggestion + out.slice(error.index + error.original.length);
    right = error.index;
  }
  for (const e of errors) {
    if (e.reviewOnly || Number.isInteger(e.index) || !e.suggestion || /alternative|Split|Join|full form/.test(e.suggestion) || e.original.endsWith('…')) continue;
    if (e.original === 'i') { out = out.replace(/(^|[^A-Za-z'])i(?=[^A-Za-z']|$)/g, '$1I'); continue; }
    out = out.split(e.original).join(e.suggestion);
  }
  return out;
}

// Speaking: transcript + measured timing data from the browser (pauses via microphone level).
// Average of the assessed criteria; pronunciation is left out when it could not be measured.
export function speakingBand(c) { const v = [c.fc, c.lr, c.gra, c.p].filter(x => x != null); return roundOverall(v.reduce((a, x) => a + x, 0) / v.length); }

export function analyzeSpeaking({ transcript = '', durationSec = 0, pauses = [], confidence = null, part = 1 }) {
  const toks = tokenize(transcript);
  const wc = toks.length;
  const wpm = durationSec > 3 ? Math.round(wc / (durationSec / 60)) : null;
  const fillerHits = countPhrases(transcript, FILLERS);
  const fillers = Object.entries(fillerHits).reduce((a, [k, v]) => a + (['like', 'well', 'actually'].includes(k) ? Math.floor(v / 2) : v), 0);
  const longPauses = pauses.filter(p => p >= 2.5).length;
  let repeats = 0; const repeatedPhrases = [];
  for (let i = 1; i < toks.length; i++) if (toks[i] === toks[i - 1] && !['very', 'that', 'had'].includes(toks[i])) { repeats++; repeatedPhrases.push(`${toks[i]} ${toks[i]}`); }
  const bigrams = {};
  for (let i = 0; i + 2 < toks.length; i++) { const k = toks.slice(i, i + 3).join(' '); bigrams[k] = (bigrams[k] || 0) + 1; }
  Object.entries(bigrams).filter(([k, c]) => c >= 3 && !/^(i think i|it is a|a lot of)$/.test(k)).forEach(([k, c]) => { repeats += c - 2; repeatedPhrases.push(`"${k}" ×${c}`); });
  const lex = lexicalStats(transcript);
  const errors = findErrors(transcript.replace(/^./, c => c.toUpperCase()), { academic: false }).filter(e => e.category === 'grammar');
  const notes = { fc: [], lr: [], gra: [], p: [] };
  const minWords = part === 2 ? 120 : part === 3 ? 60 : 25;
  let fc = 6;
  if (wpm != null) {
    notes.fc.push(`Speech rate: ${wpm} words/minute (natural conversational speech is roughly 110–160).`);
    if (wpm < 70) fc -= 1.5; else if (wpm < 95) fc -= 0.75; else if (wpm >= 120 && wpm <= 180) fc += 0.5;
  }
  if (wc < minWords) { fc -= 1; notes.fc.push(`Short answer (${wc} words). Extend answers with reasons and examples.`); }
  const fillerRate = fillers / Math.max(1, wc / 100);
  if (fillers) notes.fc.push(`${fillers} filler(s): ${Object.entries(fillerHits).map(([k, v]) => `"${k}" ×${v}`).join(', ')}.`);
  if (fillerRate > 6) fc -= 1; else if (fillerRate > 3) fc -= 0.5;
  if (longPauses) { notes.fc.push(`${longPauses} long pause(s) of 2.5 s or more detected.`); fc -= Math.min(1.5, longPauses * 0.4); }
  if (repeats > 2) { fc -= 0.5; notes.fc.push(`Repetition: ${repeatedPhrases.slice(0, 4).join(', ')}.`); }
  const linkers = Object.keys(countPhrases(transcript, LINKERS)).length;
  if (linkers >= 3) { fc += 0.5; notes.fc.push(`Uses discourse markers (${linkers} types).`); } else notes.fc.push('Use more linking phrases ("the main reason is…", "on the other hand…").');
  let lr = 5;
  if (lex.mattr >= 0.7) lr += 1.5; else if (lex.mattr >= 0.62) lr += 1; else if (lex.mattr < 0.5) lr -= 0.5;
  if (lex.lessCommonRatio >= 0.3) lr += 0.5;
  notes.lr.push(`Vocabulary variety ${lex.mattr}; ${Math.round(lex.lessCommonRatio * 100)}% less-common words.`);
  if (lex.overused.length) notes.lr.push(`Repeated words: ${lex.overused.map(([w]) => w).join(', ')}.`);
  let gra = 5.5;
  const complex = Object.keys(countPhrases(transcript, SUBORDINATORS)).length;
  if (complex >= 4) gra += 1; else if (complex >= 2) gra += 0.5;
  if (errors.length) { gra -= Math.min(2, errors.length * 0.5); notes.gra.push(`${errors.length} grammar issue(s) detected.`); } else notes.gra.push('No common grammar errors detected in the transcript (transcription may hide some errors).');
  let p = null;
  if (confidence != null && confidence > 0) {
    p = confidence >= 0.92 ? 7 : confidence >= 0.85 ? 6 : confidence >= 0.75 ? 5 : 4;
    notes.p.push(`Speech-recogniser confidence averaged ${(confidence * 100).toFixed(0)}%. This is only a rough proxy for clarity — it is NOT a phonetic pronunciation assessment.`);
  } else notes.p.push('Pronunciation could not be measured (no recogniser confidence available). The speaking band is the average of the other three criteria only.');
  const crit = { fc: Math.min(7, band(fc)), lr: Math.min(7, band(lr)), gra: Math.min(7, band(gra)) };
  crit.p = p != null ? Math.min(7, p) : null; // never invent a pronunciation score
  if (wc < 5) { crit.fc = crit.lr = crit.gra = wc === 0 ? 0 : 2; if (crit.p != null) crit.p = crit.fc; }
  return {
    method: 'rules', criteria: crit,
    criteriaNames: { fc: 'Fluency & Coherence', lr: 'Lexical Resource', gra: 'Grammatical Range & Accuracy', p: 'Pronunciation' },
    band: speakingBand(crit),
    notes, errors,
    stats: { words: wc, durationSec: Math.round(durationSec), wpm, fillers, fillerBreakdown: fillerHits, longPauses, pauses: pauses.map(x => +x.toFixed(1)), repeats, repeatedPhrases, ...lex, pronunciationMeasured: p != null },
    limitations: 'Rule-based estimate from your transcript and measured timing. Browser speech recognition can mis-hear words, and pronunciation is only approximated from recogniser confidence. Capped at band 7.'
  };
}

export function normalizeAnswer(s) {
  return String(s ?? '').toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9.'/ -]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^(the|a|an) /, '');
}

export function checkAnswer(q, given) {
  if (q.type === 'multi') {
    const g = (Array.isArray(given) ? given : []).map(x => String(x).toUpperCase()).sort();
    const a = [...q.answer].map(x => x.toUpperCase()).sort();
    return { correct: g.length === a.length && g.every((x, i) => x === a[i]), points: 1 };
  }
  if (['gap', 'short'].includes(q.type)) {
    const accepted = (Array.isArray(q.answer) ? q.answer : [q.answer]).map(normalizeAnswer);
    const g = normalizeAnswer(given);
    const correct = accepted.includes(g);
    let note = null;
    if (!correct && g) {
      // detect near-miss spelling for feedback (still marked wrong, like the real test)
      for (const a of accepted) if (levenshtein(a, g) <= Math.max(1, Math.floor(a.length / 6))) note = 'spelling';
      if (q.limit && /ONE WORD/i.test(q.limit) && !/AND\/OR A NUMBER|TWO|THREE/i.test(q.limit) && g.split(' ').length > 1) note = 'word-limit';
      if (q.limit && /TWO WORDS/i.test(q.limit) && g.split(' ').filter(w => !/^\d/.test(w)).length > 2) note = 'word-limit';
    }
    return { correct, note };
  }
  return { correct: String(given ?? '').trim().toUpperCase() === String(q.answer).toUpperCase() };
}

export function levenshtein(a, b) {
  const m = a.length, n = b.length; const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}
