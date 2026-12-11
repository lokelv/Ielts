import { get, post } from '../api.js';
import { html, setHTML, $, fresh, toast, loading, errorBox, cap } from '../ui.js';

const L = i => String.fromCharCode(65 + i);
export async function render(root, { params, query }) {
  root = fresh(root); loading(root);
  let l;
  try { l = await get(`/lessons/${params[0]}`); } catch (e) { return errorBox(root, e, () => render(root, { params, query })); }
  const t0 = Date.now();
  setHTML(root, html`<div class="content narrow" style="padding:0"><a href="${query.task ? '#/plan' : `#/${l.skill === 'general' ? '' : l.skill}`}" class="small">← Back</a>
    <div class="label mt">${cap(l.skill)} strategy · ${l.minutes} min</div><h1>${l.title}</h1>
    <div class="card mb">${l.sections.map(([h, t]) => html`<h3>${h}</h3><p>${t}</p>`)}</div>
    ${l.check?.length ? html`<div class="card"><h2>Check your understanding</h2><form id="ck">${l.check.map((q, i) => html`<div class="q"><div class="qhead"><span class="qn">${i + 1}</span><div class="qtext">${q.q}</div></div><div class="opts">${q.options.map((o, j) => html`<label class="opt"><input type="radio" name="c${i}" value="${L(j)}" required> <span>${o}</span></label>`)}</div><div class="fb"></div></div>`)}<button class="btn mt">Check answers</button></form></div>` : html`<button class="btn" id="done">Mark lesson complete</button>`}</div>`);
  const complete = async score => { try { await post(`/lessons/${l.id}/complete`, { taskId: query.task ? +query.task : undefined, score, elapsed: Math.round((Date.now() - t0) / 1000) }); toast('Lesson complete', 'ok'); } catch (e) { toast(e.message, 'bad'); } };
  $('#done', root)?.addEventListener('click', () => complete(null));
  $('#ck', root)?.addEventListener('submit', e => {
    e.preventDefault(); let c = 0;
    l.check.forEach((q, i) => { const v = root.querySelector(`input[name="c${i}"]:checked`)?.value; const ok = v === q.answer; if (ok) c++; setHTML(root.querySelectorAll('.fb')[i], html`<div class="feedback ${ok ? 'ok' : 'bad'}">${ok ? '✓ ' : `✗ Answer: ${q.options[q.answer.charCodeAt(0) - 65]}. `}${q.explain}</div>`); });
    e.target.querySelector('button').disabled = true;
    complete(c / l.check.length);
    e.target.insertAdjacentHTML('beforeend', `<a class="btn secondary mt" href="${query.task ? '#/plan' : '#/'}">Continue</a>`);
  });
}
