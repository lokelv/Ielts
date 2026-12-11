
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
