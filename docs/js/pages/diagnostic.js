import { get, post } from '../api.js';
import { html, setHTML, $, fresh, toast, confirmDialog, loading } from '../ui.js';
import { navigate } from '../app.js';

export async function render(root) {
  root = fresh(root); loading(root);
  const list = await get('/assessments').catch(() => []);
  const inProg = list.find(a => a.kind === 'diagnostic' && a.status === 'in_progress');
  const done = list.filter(a => a.kind === 'diagnostic' && a.status === 'completed');
  setHTML(root, html`<div class="content narrow" style="padding:0">
    <h1>Diagnostic assessment</h1>
    <p class="muted">This measures your starting level in Listening, Reading, Writing and Speaking. Your results build a study plan aimed at your weakest areas. Results are estimates, not official IELTS scores.</p>
    ${inProg ? html`<div class="notice warn mb">You have a diagnostic in progress (${inProg.variant}). <a href="#/assessment/${inProg.id}">Resume it</a> or start a new one below.</div>` : ''}
    ${done.length ? html`<div class="notice ok mb">You completed a diagnostic before. <a href="#/report/${done[0].id}">View its report</a>. Taking another one replaces your measured starting point.</div>` : ''}
    <div class="grid g2">
      <div class="card"><h2>Quick</h2><p class="kpi">≈ 90 <small>minutes</small></p><ul class="small">
        <li>Listening: 2 parts (20 min)</li><li>Reading: 1 passage (20 min)</li><li>Writing: Task 2 essay (40 min)</li><li>Speaking: Parts 1–3, shortened (≈8 min)</li></ul>
        <p class="small muted">Good when you're short of time. Fewer questions make the estimate less precise.</p><button class="btn block" data-v="quick">Start quick diagnostic</button></div>
      <div class="card"><h2>Full</h2><p class="kpi">≈ 3 <small>hours</small></p><ul class="small">
        <li>Listening: 4 parts, 40 questions (35 min)</li><li>Reading: 3 passages, 40 questions (60 min)</li><li>Writing: Task 1 + Task 2 (60 min)</li><li>Speaking: full Parts 1–3 (≈14 min)</li></ul>
        <p class="small muted">Most accurate starting point, scored with the standard 40-question conversion.</p><button class="btn block" data-v="full">Start full diagnostic</button></div>
    </div>
    <div class="card mt"><h3>Before you start</h3><ul class="small">
      <li>You can stop between sections and continue later. Each section's timer keeps your remaining time.</li>
      <li>Listening audio is read by your browser's built-in voices. In the exam-style sections it plays once, as in the real test.</li>
      <li>Speaking uses your microphone. If you can't use one, you can type your answers instead (fluency then can't be measured).</li>
      <li>Results for each section stay hidden until all four are finished, so they don't influence the rest of the test.</li></ul></div>
  </div>`);
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-v]'); if (!b) return;
    if (inProg && !await confirmDialog('Starting a new diagnostic abandons the one in progress.', { ok: 'Start new' })) return;
    b.disabled = true;
    try { const r = await post('/assessments', { kind: 'diagnostic', variant: b.dataset.v, force: !!inProg }); navigate(`#/assessment/${r.id}`); }
    catch (er) { toast(er.message, 'bad'); b.disabled = false; }
  });
}
