import { get, post, patch, del } from '../api.js';
import { html, setHTML, $, fresh, toast, loading, errorBox, cap, fmtDate } from '../ui.js';

const L = i => String.fromCharCode(65 + i);
export async function render(root, { query }) {
  root = fresh(root);
  if (query.review === '1') return review(root, query);
  loading(root);
  const f = { section: query.section || '', category: query.category || '', status: query.status || '' };
  let d;
  try { d = await get(`/mistakes?${new URLSearchParams(Object.entries(f).filter(([, v]) => v))}`); } catch (e) { return errorBox(root, e, () => render(root, { query })); }
  const sections = [...new Set(d.summary.map(s => s.section))]; const cats = [...new Set(d.summary.map(s => s.category))];
  const total = d.summary.reduce((a, s) => a + s.c, 0); const mastered = d.summary.reduce((a, s) => a + (s.m || 0), 0);
  const groups = {}; for (const s of d.summary) { groups[s.category] = (groups[s.category] || 0) + s.c - (s.m || 0); }
  const top = Object.entries(groups).sort((a, b) => b[1] - a[1]).filter(([, c]) => c > 0).slice(0, 4);
  setHTML(root, html`<div class="row between mb"><h1 style="margin:0">Mistake Notebook</h1>${d.due ? html`<a class="btn" href="#/mistakes?review=1">Review ${d.due} due</a>` : ''}</div>
    <p class="muted">Every mistake from practice, tests, grammar and vocabulary is saved here with the correct answer and an explanation. Reviewed items come back at growing intervals (1, 3, 7, 14, 30 days) until you get them right three times.</p>
    <div class="grid g4 mb"><div class="card"><div class="label">Recorded</div><div class="kpi">${total}</div></div><div class="card"><div class="label">Mastered</div><div class="kpi">${mastered}</div></div><div class="card"><div class="label">Due for review</div><div class="kpi">${d.due}</div></div>
      <div class="card"><div class="label">Recurring</div>${top.length ? top.map(([c, n]) => html`<div class="small">${cap(c)}: <strong>${n}</strong></div>`) : html`<div class="small muted">—</div>`}</div></div>
    <div class="row mb"><select class="input" data-f="section" style="width:auto"><option value="">All sections</option>${sections.map(s => html`<option value="${s}" ${f.section === s ? 'selected' : ''}>${cap(s)}</option>`)}</select>
      <select class="input" data-f="category" style="width:auto"><option value="">All types</option>${cats.map(s => html`<option value="${s}" ${f.category === s ? 'selected' : ''}>${cap(s)}</option>`)}</select>
      <select class="input" data-f="status" style="width:auto"><option value="">Any status</option>${['new', 'reviewing', 'mastered'].map(s => html`<option value="${s}" ${f.status === s ? 'selected' : ''}>${cap(s)}</option>`)}</select></div>
    ${d.items.length ? d.items.map(m => html`<div class="card flat" style="margin-bottom:10px"><div class="row between"><div class="row"><span class="chip">${cap(m.section)}</span><span class="chip ${m.category === 'spelling' ? 'warn' : 'info'}">${m.category}</span>${m.times > 1 ? html`<span class="chip bad">×${m.times}</span>` : ''}<span class="chip ${m.status === 'mastered' ? 'ok' : ''}">${m.status}</span></div><span class="tiny faint">${fmtDate(m.created_at)}${m.next_review && m.status !== 'mastered' ? ` · next review ${fmtDate(m.next_review)}` : ''}</span></div>
      <p class="mt" style="margin-bottom:4px">${m.question}</p><div class="small">Your answer: <del>${m.user_answer || '(blank)'}</del> · Correct: <strong>${m.correct}</strong></div>${m.explanation ? html`<div class="small muted mt">${m.explanation}</div>` : ''}
      <div class="row mt">${m.lesson_ref ? html`<a class="btn ghost sm" href="${m.lesson_ref.startsWith('grammar:') ? `#/grammar/${m.lesson_ref.slice(8)}` : `#/lesson/${m.lesson_ref.slice(7)}`}">Related lesson</a>` : ''}${m.status !== 'mastered' ? html`<button class="btn ghost sm" data-master="${m.id}">Mark mastered</button>` : html`<button class="btn ghost sm" data-reopen="${m.id}">Review again</button>`}<button class="btn ghost sm" data-del="${m.id}">Delete</button></div></div>`) : html`<div class="empty">No mistakes recorded${f.section || f.category || f.status ? ' for this filter' : ' yet'}.</div>`}`);
  root.addEventListener('change', e => { const s = e.target.dataset.f; if (!s) return; f[s] = e.target.value; location.hash = `#/mistakes?${new URLSearchParams(Object.entries(f).filter(([, v]) => v))}`; });
  root.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    try {
      if (b.dataset.master) await patch(`/mistakes/${b.dataset.master}`, { status: 'mastered' });
      if (b.dataset.reopen) await patch(`/mistakes/${b.dataset.reopen}`, { status: 'reviewing' });
      if (b.dataset.del) await del(`/mistakes/${b.dataset.del}`);
      render(root, { query });
    } catch (er) { toast(er.message, 'bad'); }
  });
}

async function review(root, query) {
  loading(root);
  const items = await get(`/mistakes/review?limit=${query.count || 8}`).catch(() => []);
  const taskId = query.task ? +query.task : null; const t0 = Date.now();
  let i = 0, right = 0;
  const finish = async () => {
    if (taskId) await post(`/tasks/${taskId}/complete`, { elapsed: Math.round((Date.now() - t0) / 1000), result: { reviewed: items.length, right } }).catch(() => { });
    setHTML(root, html`<div class="card" style="text-align:center;padding:32px"><h2>${items.length ? `${right} of ${items.length} correct` : 'Nothing to review right now'}</h2><p class="muted">${items.length ? 'Items you got right move to a longer interval; the others come back tomorrow.' : 'Mistakes you make in practice will appear here for review.'}</p><div class="row" style="justify-content:center"><a class="btn secondary" href="#/mistakes">Notebook</a>${taskId ? html`<a class="btn" href="#/plan">Back to plan</a>` : ''}</div></div>`);
  };
  const show = () => {
    if (i >= items.length) return finish();
    const m = items[i];
    const input = m.reask ? (m.options ? html`<div class="opts" style="margin-left:0">${m.options.map((o, j) => { const val = m.type === 'tfng' || m.type === 'ynng' ? o : L(j); return html`<label class="opt"><input type="radio" name="a" value="${val}"> <span>${m.type === 'tfng' || m.type === 'ynng' ? o : html`<strong>${L(j)}</strong> ${o}`}</span></label>`; })}</div>` : html`<input class="input" id="a" autocomplete="off" style="max-width:340px">`) : '';
    setHTML(root, html`<div class="content narrow" style="padding:0"><div class="row between mb"><h1 style="margin:0">Mistake review</h1><span class="muted">${i + 1} / ${items.length}</span></div>
      <div class="card"><div class="row"><span class="chip">${cap(m.section)}</span><span class="chip info">${m.category}</span>${m.times > 1 ? html`<span class="chip bad">missed ${m.times}×</span>` : ''}</div>
        <p class="mt"><strong>${m.question.replace(/ \[[^\]]*\]$/, '')}</strong></p><p class="small muted">Last time you answered: <del>${m.user_answer || '(blank)'}</del></p>
        ${m.reask ? html`<p class="small">Try again:</p>${input}<button class="btn mt" id="chk">Check</button>` : html`<p class="small">Recall the correct version, then reveal it.</p><button class="btn" id="rev">Reveal answer</button>`}
        <div id="fb" class="mt"></div></div></div>`);
    const after = (ok, r) => { if (ok) right++; setHTML($('#fb', root), html`<div class="feedback ${ok ? 'ok' : 'bad'}" style="margin-left:0">${ok ? '✓ Correct' : '✗ Not quite'} — correct answer: <strong>${r.correct}</strong><div class="small mt">${r.explanation || ''}</div></div><button class="btn mt" id="nx">Next</button>`); $('#nx', root).addEventListener('click', () => { i++; show(); }); };
    $('#chk', root)?.addEventListener('click', async e => { e.target.disabled = true; const v = m.options ? root.querySelector('input[name=a]:checked')?.value : $('#a', root).value; const r = await post(`/mistakes/${m.id}/review`, { answer: v ?? '' }); after(r.success, r); });
    $('#rev', root)?.addEventListener('click', async e => {
      e.target.remove();
      setHTML($('#fb', root), html`<div class="feedback" style="margin-left:0">Correct: <strong>${m.correct}</strong><div class="small mt">${m.explanation || ''}</div></div><p class="small mt">Did you remember it?</p><div class="row"><button class="btn" data-self="1">Yes</button><button class="btn secondary" data-self="0">No</button></div>`);
      root.querySelectorAll('[data-self]').forEach(b => b.addEventListener('click', async () => { const ok = b.dataset.self === '1'; const r = await post(`/mistakes/${m.id}/review`, { success: ok }); after(ok, r); }));
    });
  };
  show();
}
