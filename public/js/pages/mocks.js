import { get, post } from '../api.js';
import { html, setHTML, fresh, toast, confirmDialog, loading, errorBox, fmtDate, fmtBand, cap } from '../ui.js';
import { navigate } from '../app.js';

export async function render(root) {
  root = fresh(root); loading(root);
  let list;
  try { list = await get('/assessments'); } catch (e) { return errorBox(root, e, () => render(root)); }
  const inProg = list.find(a => a.kind === 'mock' && a.status === 'in_progress');
  const done = list.filter(a => a.status === 'completed');
  setHTML(root, html`<h1>Mock Tests</h1>
    <p class="muted">Full tests under exam conditions: strict timers, audio played once, automatic submission when time runs out, no spell-check, and the AI tutor paused. Two original test forms are included; the app gives you the one you haven't taken yet.</p>
    ${inProg ? html`<div class="notice warn mb">A mock test is in progress. <a href="#/assessment/${inProg.id}">Continue it</a></div>` : ''}
    <div class="grid g2 mb">
      <div class="card"><h2>Full mock test</h2><p class="small muted">Listening 35 min (40 questions) · Reading 60 min (40 questions) · Writing 60 min (Task 1 + 2) · Speaking ≈14 min</p><button class="btn" data-v="full">Start full mock</button></div>
      <div class="card"><h2>Short mock</h2><p class="small muted">Listening 20 min · Reading 20 min · Writing Task 2 (40 min) · Speaking ≈8 min. Less precise.</p><button class="btn secondary" data-v="quick">Start short mock</button></div>
    </div>
    <div class="card"><h2>Section-only practice tests</h2><p class="small muted">Take a single timed section in exam mode. These update your predicted score, not your measured score.</p>
      <div class="row">${['listening', 'reading', 'writing', 'speaking'].map(s => html`<button class="btn secondary sm" data-sec="${s}">Timed ${s}</button>`)}</div></div>
    <div class="card"><h2>History</h2>${done.length ? html`<div class="table-wrap"><table><thead><tr><th>Date</th><th>Type</th><th>L</th><th>R</th><th>W</th><th>S</th><th>Overall</th><th></th></tr></thead><tbody>${done.map(a => { const b = a.result?.bands || {}; return html`<tr><td>${fmtDate(a.completed_at)}</td><td>${cap(a.kind)} (${a.variant}, form ${a.form})</td><td>${fmtBand(b.listening)}</td><td>${fmtBand(b.reading)}</td><td>${fmtBand(b.writing)}</td><td>${fmtBand(b.speaking)}</td><td><strong>${fmtBand(b.overall)}</strong></td><td><a href="#/report/${a.id}">Report</a></td></tr>`; })}</tbody></table></div>` : html`<div class="empty small">No completed tests yet.</div>`}</div>`);
  root.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.v) {
      if (inProg && !await confirmDialog('This abandons the mock test you have in progress.', { ok: 'Start new mock' })) return;
      try { const r = await post('/assessments', { kind: 'mock', variant: b.dataset.v, force: !!inProg }); if (r.repeat) toast('You have taken this test form before — scores may be inflated.'); navigate(`#/assessment/${r.id}`); } catch (er) { toast(er.message, 'bad'); }
    }
    if (b.dataset.sec) { try { const r = await post('/practice/start', { skill: b.dataset.sec, mode: 'exam', timed: true, part: b.dataset.sec === 'speaking' ? 'full' : undefined }); navigate(`#/attempt/${r.attempt.id}`); } catch (er) { toast(er.message, 'bad'); } }
  });
}
