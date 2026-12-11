import { get, post } from '../api.js';
import { html, setHTML, $, $$, fresh, toast, loading, errorBox, modal } from '../ui.js';
import { state } from '../app.js';

const L = i => String.fromCharCode(65 + i);
const norm = s => String(s || '').toLowerCase().trim().replace(/\s+/g, ' ');

export async function render(root, { params, query }) {
  root = fresh(root); loading(root);
  if (!params[0]) return list(root);
  let g;
  try { g = await get(`/grammar/${params[0]}`); } catch (e) { return errorBox(root, e, () => render(root, { params, query })); }
  const t0 = Date.now();
  const qHTML = (q, i, name) => q.type === 'mcq' ? html`<div class="opts" style="margin-left:0">${q.options.map((o, j) => html`<label class="opt"><input type="radio" name="${name}${i}" value="${L(j)}"> <span><strong>${L(j)}</strong> ${o}</span></label>`)}</div>` : html`<input class="input" name="${name}${i}" autocomplete="off" style="max-width:340px">`;
  setHTML(root, html`<a href="#/grammar" class="small">← Grammar Centre</a><h1 class="mt">${g.title}</h1><p class="muted">${g.summary}</p>
    <div class="card mb">${g.sections.map(([h, t]) => html`<h3>${h}</h3><p>${t}</p>`)}<h3>Examples</h3><ul>${g.examples.map(x => html`<li>${x}</li>`)}</ul></div>
    <div class="card mb"><h2>Practice <span class="small muted">(instant feedback)</span></h2>${g.exercises.map((q, i) => html`<div class="q" data-ex="${i}"><div class="qhead"><span class="qn">${i + 1}</span><div class="qtext">${q.q}</div></div><div style="margin-left:36px">${qHTML(q, i, 'ex')}<button class="btn sm secondary mt" data-check="${i}">Check</button><div class="fb"></div></div></div>`)}</div>
    <div class="card mb"><h2>Mini-assessment</h2><p class="small muted">Answers are checked when you submit. Missed items go to your mistake notebook.</p><form id="as">${g.assessment.map((q, i) => html`<div class="q"><div class="qhead"><span class="qn">${i + 1}</span><div class="qtext">${q.q}</div></div><div style="margin-left:36px">${qHTML(q, i, 'as')}</div></div>`)}<button class="btn mt">Submit assessment</button></form><div id="ares" class="mt"></div></div>
    ${state.ai?.available ? html`<div class="card"><h3>Need more practice?</h3><button class="btn secondary" id="more">Generate new exercises with local AI</button><div id="gen" class="mt"></div></div>` : ''}`);
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-check]');
    if (b) {
      const i = +b.dataset.check; const q = g.exercises[i];
      const v = q.type === 'mcq' ? root.querySelector(`input[name="ex${i}"]:checked`)?.value : root.querySelector(`input[name="ex${i}"]`).value;
      const ok = q.type === 'mcq' ? v === q.answer : q.answer.map(norm).includes(norm(v));
      setHTML(b.nextElementSibling, html`<div class="feedback ${ok ? 'ok' : 'bad'}" style="margin-left:0">${ok ? '✓ Correct. ' : `✗ Answer: ${Array.isArray(q.answer) ? q.answer[0] : `${q.answer}`}. `}${q.explain}</div>`);
    }
    if (e.target.id === 'more') {
      const btn = e.target; btn.disabled = true; btn.innerHTML = '<span class="spinner sm"></span> Generating…';
      try {
        const r = await post('/generate/exercises', { topic: g.title });
        setHTML($('#gen', root), html`<p class="small muted">Written by your local AI — check anything that looks wrong.</p>${(r.items || []).map((x, i) => html`<details class="mb"><summary>${i + 1}. ${x.q}</summary><p class="small">${x.options ? x.options.map((o, j) => `${L(j)}: ${o}`).join(' · ') : ''}</p><p class="small"><strong>Answer:</strong> ${x.answer} — ${x.explain || ''}</p></details>`)}`);
      } catch (er) { toast(er.message, 'bad'); }
      btn.disabled = false; btn.textContent = 'Generate new exercises with local AI';
    }
  });
  $('#as', root).addEventListener('submit', async e => {
    e.preventDefault();
    const answers = Object.fromEntries(g.assessment.map((q, i) => [i, q.type === 'mcq' ? root.querySelector(`input[name="as${i}"]:checked`)?.value : root.querySelector(`input[name="as${i}"]`).value]));
    try {
      const r = await post(`/grammar/${g.id}/submit`, { answers, taskId: query.task ? +query.task : undefined, elapsed: Math.round((Date.now() - t0) / 1000) });
      setHTML($('#ares', root), html`<div class="notice ${r.score >= 0.75 ? 'ok' : 'warn'}"><strong>${Math.round(r.score * 100)}%</strong> ${r.score >= 0.75 ? 'Well done.' : 'Review the explanations below and try the practice again.'}</div>${r.results.map((x, i) => html`<div class="feedback ${x.correct ? 'ok' : 'bad'}" style="margin-left:0;margin-top:6px">${i + 1}. ${x.correct ? '✓' : `✗ Answer: ${Array.isArray(x.answer) ? x.answer[0] : x.answer}.`} ${x.explain}</div>`)}${query.task ? html`<a class="btn mt" href="#/plan">Back to plan</a>` : ''}`);
      e.target.querySelector('button').disabled = true;
    } catch (er) { toast(er.message, 'bad'); }
  });
}

async function list(root) {
  let items;
  try { items = await get('/grammar'); } catch (e) { return errorBox(root, e, () => list(root)); }
  setHTML(root, html`<h1>Grammar Centre</h1><p class="muted">Lessons on the grammar that matters most for IELTS. Topics linked to your own mistakes are marked as recommended.</p>
    <div class="grid g3">${items.map(g => html`<a class="card" href="#/grammar/${g.id}" style="text-decoration:none;color:inherit;display:block"><div class="row between"><h3 style="margin:0">${g.title}</h3>${g.recommended ? html`<span class="chip warn">Recommended</span>` : ''}</div><p class="small muted mt">${g.summary}</p>${g.mistakes ? html`<div class="tiny" style="color:var(--warn)">${g.mistakes} related mistake${g.mistakes > 1 ? 's' : ''} in your notebook</div>` : ''}${g.bestScore != null ? html`<div class="tiny faint">Best assessment: ${Math.round(g.bestScore * 100)}%</div>` : ''}</a>`)}</div>`);
}
