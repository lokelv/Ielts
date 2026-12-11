import { get, post } from '../api.js';
import { html, setHTML, $, fresh, icon, toast, confirmDialog, loading, errorBox, cap } from '../ui.js';
import { navigate } from '../app.js';

const SK = ['listening', 'reading', 'writing', 'speaking'];
const ST = { todo: ['Not started', ''], in_progress: ['In progress', 'warn'], grading: ['Being evaluated', 'info'], submitted: ['Submitted', 'ok'], error: ['Evaluation failed', 'bad'], abandoned: ['Abandoned', ''] };

export async function render(root, { params, query }) {
  root = fresh(root); loading(root);
  let a, timer;
  async function load() {
    try { a = await get(`/assessments/${params[0]}`); } catch (e) { return errorBox(root, e, load); }
    if (a.status === 'completed') return navigate(`#/report/${a.id}`);
    const secs = a.sections;
    const grading = SK.some(s => secs[s].status === 'grading');
    const label = a.kind === 'mock' ? 'Mock test' : 'Diagnostic assessment';
    setHTML(root, html`<div class="row between mb"><div><h1 style="margin:0">${label} <span class="chip">${cap(a.variant)}</span></h1><p class="muted" style="margin:0">Complete the four sections in any order. You can stop between sections.</p></div>
      ${a.status === 'in_progress' ? html`<button class="btn ghost sm" id="abandon">Abandon</button>` : ''}</div>
      ${a.status === 'abandoned' ? html`<div class="notice bad mb">This assessment was abandoned. <a href="#/${a.kind === 'mock' ? 'mocks' : 'diagnostic'}">Start a new one</a>.</div>` : ''}
      ${a.repeat ? html`<div class="notice warn mb">You've completed this test form before, so your result may be higher than your true level. Treat it as practice.</div>` : ''}
      ${a.kind === 'mock' ? html`<div class="notice mb">Exam conditions: timers run, listening plays once, spell-check is off, and the AI tutor is paused until you finish.</div>` : ''}
      <div class="grid g2">${SK.map(s => { const sec = secs[s]; const [lab, cls] = ST[sec.status] || ST.todo; const focus = query.section === s;
        return html`<div class="card" style="${focus ? 'outline:2px solid var(--primary)' : ''}"><div class="row between"><h2 style="margin:0">${cap(s)}</h2><span class="chip ${cls}">${lab}</span></div>
          <p class="small muted mt">${s === 'listening' ? `${sec.sets.length} part${sec.sets.length > 1 ? 's' : ''}` : s === 'reading' ? `${sec.sets.length} passage${sec.sets.length > 1 ? 's' : ''}` : s === 'writing' ? sec.tasks.map(t => `Task ${t.task}`).join(' + ') : sec.plan === 'quick' ? 'Shortened Parts 1–3' : 'Full Parts 1–3'} · ${sec.minutes} minutes</p>
          ${a.status === 'in_progress' && ['todo', 'in_progress'].includes(sec.status || 'todo') ? html`<button class="btn" data-start="${s}">${sec.status === 'in_progress' ? 'Resume' : 'Start'} ${s}</button>` : ''}
          ${sec.status === 'error' ? html`<button class="btn secondary" data-retry="${sec.attemptId}">Retry evaluation</button>` : ''}</div>`; })}</div>
      ${grading ? html`<p class="muted mt"><span class="spinner sm"></span> Your writing/speaking is being evaluated on this device. This can take a few minutes with a local AI model. You can keep working on other sections.</p>` : ''}
      ${SK.every(s => secs[s].status === 'submitted' || secs[s].status === 'grading') ? html`<div class="notice ok mt">All sections submitted. Your report will open as soon as evaluation finishes.</div>` : ''}`);
    clearTimeout(timer);
    if (grading) timer = setTimeout(load, 5000);
  }
  root.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.start) {
      const s = b.dataset.start;
      if (a.sections[s].status !== 'in_progress' && !await confirmDialog(`The ${cap(s)} section is timed (${a.sections[s].minutes} minutes). Once started, the timer keeps running while the section is open. Make sure you have time${s === 'listening' || s === 'speaking' ? ' and your sound/microphone work' : ''}.`, { title: `Start ${cap(s)}?`, ok: 'Start' })) return;
      b.disabled = true;
      try { const r = await post(`/assessments/${a.id}/sections/${s}/start`); navigate(`#/attempt/${r.attempt.id}`); } catch (er) { toast(er.message, 'bad'); b.disabled = false; }
    }
    if (b.dataset.retry) { try { await post(`/attempts/${b.dataset.retry}/regrade`); load(); } catch (er) { toast(er.message, 'bad'); } }
    if (b.id === 'abandon') {
      if (!await confirmDialog('Your answers for this assessment will be discarded and no scores will be recorded.', { title: 'Abandon assessment?', ok: 'Abandon', danger: true })) return;
      await post(`/assessments/${a.id}/abandon`); toast('Assessment abandoned'); navigate('#/');
    }
  });
  await load();
  return { cleanup: () => clearTimeout(timer) };
}
