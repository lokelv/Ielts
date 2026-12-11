
import nspell from './vendor/nspell.js';
import { american, british } from './vendor/spelling-data.js';

let dictionaries;
const spellings = () => dictionaries ??= [nspell(american), nspell(british)];

export function findSpellingIssues(text, known) {
  const matches = [...text.matchAll(/\b[a-z]{4,24}(?:['’][a-z]+)?\b/g)];
  if (!matches.length) return [];
  const checkers = spellings();
  const issues = [];
  const seen = new Set(known);
  for (const match of matches) {
    const original = match[0];
    const token = original.replace('’', "'");
    if (seen.has(token) || checkers.some(checker => checker.correct(token))) continue;
    seen.add(token);
    if (/[-\p{L}\p{N}_./@]/u.test(text[match.index - 1] || '') || /[-\p{L}\p{N}_/@]/u.test(text[match.index + original.length] || '')) continue;
    const suggestion = checkers.flatMap(checker => checker.suggest(token)).find(word => /^[a-z][a-z' -]*$/i.test(word));
    if (!suggestion) continue;
    issues.push({
      category: 'spelling', original, suggestion, reviewOnly: true,
      explanation: 'Possible misspelling. Check the suggested spelling in context.'
    });
    if (issues.length >= 12) break;
  }
  return issues;
}

let suggestionIndex;
function dictionaryWords() {
  if (!suggestionIndex) {
    suggestionIndex = [...new Set([american, british].flatMap(dictionary =>
      dictionary.dic.split(/\r?\n/).map(line => line.split(/[\/\t ]/, 1)[0]).filter(word => /^[a-z][a-z'-]{1,32}$/.test(word))
    ))];
  }
  return suggestionIndex;
}
export function suggestWords(value, familiar = []) {
  const q = value.trim().toLowerCase();
  if (q.length < 2 || q.length > 60 || !/^[a-z][a-z' -]*$/.test(q)) return [];
  const known = familiar.map(word => word.toLowerCase()).filter(word => word.startsWith(q));
  const prefix = /^[a-z'-]+$/.test(q) ? dictionaryWords().filter(word => word.startsWith(q))
    .sort((a, b) => a.length - b.length || a.localeCompare(b)) : [];
  const completions = [...new Set([...known, ...prefix])];
  if (completions.includes(q)) {
    completions.splice(completions.indexOf(q), 1);
    completions.unshift(q);
  }
  if (completions.length) return completions.slice(0, 8);
  if (!/^[a-z]{3,24}$/.test(q)) return [];
  return [...new Set(spellings().flatMap(checker => checker.suggest(q)))].filter(word =>
    /^[a-z][a-z' -]{1,40}$/.test(word) && word !== q
  ).slice(0, 6);
}
