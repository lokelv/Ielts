// Full-screen activity runner: timer, autosave, auto-submit, then results.
import { get, post, put } from '../api.js';
import { html, setHTML, $, icon, toast, confirmDialog, loading, errorBox, cap } from '../ui.js';
import { navigate } from '../app.js';

const pad = n => String(n).padStart(2, '0');
const fmtClock = s => `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}`;

export async function render(root, { params }) {
  const id = +params[0];
  let data, cleanup = [];
  loading(root);
  try { data = await get(`/attempts/${id}`); } catch (e) { return errorBox(root, e, () => render(root, { params })); }
  const a = data.attempt;
  const back = a.assessmentId ? `#/assessment/${a.assessmentId}` : `#/${a.skill}`;

  if (a.status === 'in_progress') return runActivity(root, data, back);
  // results / waiting
  setHTML(root, html`<div class="topbar" style="position:sticky"><a class="btn ghost sm" href="${back}">← Back</a><div class="title">${cap(a.skill)} — results</div></div><div class="content" id="res"></div>`);
  const res = $('#res');
  if (a.status === 'grading') {
    setHTML(res, html`<div class="card" style="text-align:center;padding:40px"><div class="spinner"></div><h2 class="mt">Evaluating your ${a.skill}…</h2><p class="muted">This runs on your own computer. With a local AI model it can take one to several minutes. You can leave this page — the result will be saved and you'll get a notification.</p></div>`);
    const t = setInterval(async () => { const d = await get(`/attempts/${id}`).catch(() => null); if (d && d.attempt.status !== 'grading') { clearInterval(t); render(root, { params }); } }, 4000);
    return { cleanup: () => clearInterval(t) };
  }
  if (a.status === 'error') {
    setHTML(res, html`<div class="card"><div class="notice bad">${data.result?.error || 'Evaluation failed.'}</div><button class="btn mt" id="retry">Retry evaluation</button></div>`);
    $('#retry').addEventListener('click', async () => { await post(`/attempts/${id}/regrade`); render(root, { params }); });
    return;
  }
  if (a.status === 'abandoned') { setHTML(res, html`<div class="card"><p>This activity was abandoned.</p><a class="btn" href="${back}">Back</a></div>`); return; }
  if (data.hidden) {
    setHTML(res, html`<div class="card" style="text-align:center;padding:36px"><div style="font-size:2.5rem">✓</div><h2>${cap(a.skill)} section submitted</h2><p class="muted">Section results are shown together once all four sections are complete, so they don't affect how you approach the rest of the test.</p><a class="btn" href="${back}">Continue the assessment</a></div>`);
    return;
  }
  const mod = await import(a.skill === 'writing' ? '../runners/writing.js' : a.skill === 'speaking' ? '../runners/speaking.js' : '../runners/lr.js');
  return mod.results(res, data, { back, rerender: () => render(root, { params }) });
}

function runActivity(root, data, back) {
  const a = data.attempt;
  const st = a.state || {};
  const S = { data, state: st, remaining: st.remaining ?? null, mode: a.mode, exam: a.mode === 'exam', dirty: false };
  let lastSave = Date.now(), unsavedSecs = 0, tick, saveTimer, submitted = false, runner;
  window.__examActive = true;
  const titles = { listening: 'Listening', reading: 'Reading', writing: 'Writing', speaking: 'Speaking' };
  const kindLabel = a.assessmentId ? (a.kind === 'mock' ? 'Mock test' : 'Diagnostic') : a.kind === 'mini' ? 'Mini-assessment' : 'Practice';
  setHTML(root, html`<div class="runner">
    <div class="runner-bar"><button class="icon-btn" id="exit" aria-label="Save and exit">${icon('x')}</button>
      <div style="flex:1;min-width:0"><strong>${titles[a.skill]}</strong> <span class="chip ${S.exam ? 'warn' : 'primary'}">${S.exam ? 'Exam mode' : 'Learning mode'}</span> <span class="small muted">${kindLabel}</span></div>
      <span class="small faint" id="savestate" aria-live="polite"></span>
      ${S.remaining != null ? html`<span class="timer" id="timer" role="timer" aria-label="Time remaining">${fmtClock(S.remaining)}</span>` : html`<span class="timer" id="timer" title="Time spent">0:00</span>`}
      <button class="btn" id="submit">Submit</button></div>
    <div id="rbody" style="flex:1;display:flex;flex-direction:column;min-height:0"></div></div>`);

  S.body = $('#rbody');
  S.markDirty = () => { S.dirty = true; $('#savestate').textContent = 'Unsaved'; clearTimeout(saveTimer); saveTimer = setTimeout(save, 4000); };
  async function save(force) {
    if (submitted || (!S.dirty && !force && unsavedSecs < 30)) return;
    const elapsed = Math.round((Date.now() - lastSave) / 1000); lastSave = Date.now();
    try { await put(`/attempts/${a.id}`, { state: { ...runner?.snapshot?.(), remaining: S.remaining }, elapsed }); S.dirty = false; unsavedSecs = 0; $('#savestate') && ($('#savestate').textContent = 'Saved'); }
    catch (e) { $('#savestate') && ($('#savestate').textContent = 'Not saved'); if (e.status === 409) { submitted = true; toast(e.message, 'bad'); } }
  }
  S.save = save;
  let spent = 0;
  tick = setInterval(() => {
    unsavedSecs++; spent++;
    const t = $('#timer'); if (!t) return;
    if (S.remaining != null) {
      if (S.paused) return;
      S.remaining = Math.max(0, S.remaining - 1);
      t.textContent = fmtClock(S.remaining);
      t.classList.toggle('low', S.remaining <= 300);
      if (S.remaining === 300) toast('5 minutes remaining');
      if (S.remaining === 0) { toast('Time is up — your answers are being submitted.'); submit(true); }
    } else t.textContent = fmtClock(spent);
    if (unsavedSecs >= 20) save(true);
  }, 1000);
  const vis = () => { if (document.visibilityState === 'hidden') save(true); };
  document.addEventListener('visibilitychange', vis);

  async function submit(auto = false) {
    if (submitted) return;
    const payload = runner.collect();
    if (!auto) {
      const missing = runner.unanswered?.() || 0;
      const msg = missing ? `You have ${missing} unanswered item${missing > 1 ? 's' : ''}. Submit anyway?` : 'Submit your answers now? You cannot change them afterwards.';
      if (!await confirmDialog(msg, { title: 'Submit?', ok: 'Submit' })) return;
    }
    submitted = true; $('#submit').disabled = true;
    runner.stop?.();
    const elapsed = Math.round((Date.now() - lastSave) / 1000);
    try {
      await post(`/attempts/${a.id}/submit`, { ...payload, auto, elapsed });
      end(); toast(auto ? 'Submitted automatically when time ran out.' : 'Submitted', 'ok');
      navigate(`#/attempt/${a.id}`);
    } catch (e) { submitted = false; $('#submit').disabled = false; toast(e.message, 'bad'); }
  }
  S.submit = submit;
  function end() { window.__examActive = false; clearInterval(tick); clearTimeout(saveTimer); document.removeEventListener('visibilitychange', vis); runner?.stop?.(); }
  $('#submit').addEventListener('click', () => submit(false));
  $('#exit').addEventListener('click', async () => {
    const msg = S.exam && S.remaining != null ? 'Your answers are saved. The timer keeps your remaining time, and you can continue later.' : 'Your work is saved and you can continue later.';
    if (!await confirmDialog(msg, { title: 'Leave this activity?', ok: 'Save and leave' })) return;
    await save(true); end(); navigate(back);
  });

  import(a.skill === 'writing' ? '../runners/writing.js' : a.skill === 'speaking' ? '../runners/speaking.js' : '../runners/lr.js').then(m => { runner = m.run(S); });
  return { cleanup: () => { if (!submitted) save(true); end(); } };
}
