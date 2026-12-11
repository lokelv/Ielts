import { get, post, patch } from '../api.js';
import { html, setHTML, $, icon, toast, modal, confirmDialog, fmtDate, cap, loading, errorBox } from '../ui.js';
import { fresh } from '../ui.js';
import { launchTask, taskRow } from '../tasks.js';

// Task "more" menu: reschedule, skip, mark done (where allowed).
export function bindTaskMenus(root, tasks, refresh, examDate) {
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-menu]'); if (!b) return;
    const t = tasks.find(x => x.id === +b.dataset.menu); if (!t) return;
    const today = new Date().toLocaleDateString('en-CA');
    const m = modal(html`<h3>${t.title}</h3><p class="small muted">${t.minutes} min · planned for ${fmtDate(t.date)}</p>
      <label class="field"><span>Move to another day</span><input class="input" type="date" id="mv" min="${today}" max="${examDate || ''}" value="${t.date >= today ? t.date : today}"></label>
      <div class="row"><button class="btn" id="move">Move</button>${t.status !== 'skipped' ? html`<button class="btn secondary" id="skip">Skip this task</button>` : html`<button class="btn secondary" id="unskip">Restore</button>`}
      ${['vocab', 'mistakes', 'lesson'].includes(t.kind) ? html`<button class="btn ghost" id="done">Mark done</button>` : ''}<button class="btn ghost" data-close>Cancel</button></div>
      <p class="tiny muted mt">Moved tasks are kept in place when your plan is recalculated.</p>`);
    const act = async body => { try { await patch(`/tasks/${t.id}`, body); m.close(); toast('Plan updated', 'ok'); refresh(); } catch (er) { toast(er.message, 'bad'); } };
    m.el.querySelector('#move').addEventListener('click', () => act({ date: m.el.querySelector('#mv').value }));
    m.el.querySelector('#skip')?.addEventListener('click', () => act({ status: 'skipped' }));
    m.el.querySelector('#unskip')?.addEventListener('click', () => act({ status: 'pending' }));
    m.el.querySelector('#done')?.addEventListener('click', () => act({ status: 'done' }));
  });
}

export async function render(root, { query }) {
  root = fresh(root);
  loading(root);
  let d;
  try { d = await get('/plan'); } catch (e) { return errorBox(root, e, () => render(root, { query })); }
  const meta = d.meta;
  if (!d.days.length) {
    setHTML(root, html`<div class="card"><h2>No study plan yet</h2><p class="muted">Your plan is built from your diagnostic results so it targets your weakest skills.</p><a class="btn" href="#/diagnostic">Take the diagnostic</a></div>`);
    return;
  }
  const tasks = d.days.flatMap(x => x.tasks);
  const showPast = query.past === '1';
  const days = d.days.filter(x => showPast || x.date >= d.today || x.tasks.some(t => t.status === 'missed' && x.date >= addDaysStr(d.today, -7)));
  const phases = meta?.phases || [];
  const statusDot = x => x.date === d.today ? 'st-today' : `st-${x.status}`;
  setHTML(root, html`
    <div class="row between mb"><h1 style="margin:0">My Study Plan</h1>
      <div class="row"><button class="btn secondary sm" id="add">Add extra practice</button><button class="btn secondary sm" id="regen">${icon('review', 'width="15" height="15"')} Recalculate</button></div></div>
    ${meta ? html`<div class="card mb"><div class="grid g4">
      <div><div class="label">Exam</div><strong>${fmtDate(d.examDate, { day: 'numeric', month: 'short', year: 'numeric' })}</strong></div>
      <div><div class="label">Study sessions left</div><strong>${days.filter(x => x.date >= d.today).length}</strong></div>
      <div><div class="label">Daily time</div><strong>${d.minutesPerDay} min</strong></div>
      <div><div class="label">Plan built</div><strong>${fmtDate(meta.generatedFor || meta.startDate)}</strong></div></div>
      ${phases.length ? html`<div class="mt"><div class="label mb">Phases</div><div class="row" style="gap:4px;flex-wrap:nowrap;overflow-x:auto">${phases.map(ph => html`<div style="flex:${Math.max(1, ph.days)};min-width:90px;padding:8px;border-radius:9px;background:var(--surface-2);font-size:.78rem" title="${ph.objective || ''}"><strong>${ph.name}</strong><br><span class="muted">${ph.days} day${ph.days === 1 ? '' : 's'}</span></div>`)}</div></div>` : ''}
      ${meta.weights ? html`<p class="small muted mt" style="margin-bottom:0">Time is weighted towards your largest gaps: ${(() => { const tot = Object.values(meta.weights).reduce((a, w) => a + w, 0) || 1; return Object.entries(meta.weights).sort((a, b) => b[1] - a[1]).map(([s, w]) => `${cap(s)} ${Math.round(100 * w / tot)}%`).join(' · '); })()}.</p>` : ''}
    </div>` : ''}
    <div class="row between mb"><div class="legend"><span><i class="status-dot st-done"></i>Completed</span><span><i class="status-dot st-partial"></i>Partly done</span><span><i class="status-dot st-missed"></i>Missed</span><span><i class="status-dot st-upcoming"></i>Upcoming</span></div>
      <a class="small" href="${showPast ? '#/plan' : '#/plan?past=1'}">${showPast ? 'Hide past days' : 'Show past days'}</a></div>
    <div id="days">${days.map(x => html`<details class="day" ${x.date === d.today || (x.date > d.today && x === days.find(y => y.date >= d.today)) ? 'open' : ''}>
      <summary><span class="status-dot ${statusDot(x)}"></span><strong>${x.date === d.today ? 'Today' : fmtDate(x.date)}</strong><span class="chip">${x.phase || ''}</span><span class="right small muted">${x.minutes} min · ${x.tasks.length} task${x.tasks.length === 1 ? '' : 's'}</span></summary>
      <div class="day-body">${x.objective ? html`<p class="small muted"><strong>Objective:</strong> ${x.objective}</p>` : ''}${x.tasks.map(t => taskRow(t, { today: d.today }))}</div></details>`)}</div>`);

  root.addEventListener('click', e => { const b = e.target.closest('[data-start]'); if (b) { b.disabled = true; launchTask(tasks.find(t => t.id === +b.dataset.start)).finally(() => b.disabled = false); } });
  bindTaskMenus(root, tasks, () => render(root, { query }), d.examDate);
  $('#regen').addEventListener('click', async () => {
    if (!await confirmDialog('Your remaining days will be rebuilt from your latest estimates, targets and schedule. Completed tasks and tasks you moved yourself are kept.', { title: 'Recalculate plan?', ok: 'Recalculate' })) return;
    try { await post('/plan/regenerate'); toast('Plan recalculated', 'ok'); render(root, { query }); } catch (er) { toast(er.message, 'bad'); }
  });
  $('#add').addEventListener('click', () => {
    const m = modal(html`<h3>Add extra practice</h3><p class="small muted">Extra tasks are added on top of your plan for the day you choose.</p>
      <label class="field"><span>Skill</span><select class="input" id="sk">${['listening', 'reading', 'writing', 'speaking'].map(s => html`<option value="${s}">${cap(s)}</option>`)}</select></label>
      <label class="field"><span>Day</span><input class="input" type="date" id="dt" min="${d.today}" max="${d.examDate}" value="${d.today}"></label>
      <div class="row"><button class="btn" id="ok">Add</button><button class="btn ghost" data-close>Cancel</button></div>`);
    m.el.querySelector('#ok').addEventListener('click', async () => { try { await post('/tasks/add', { skill: m.el.querySelector('#sk').value, date: m.el.querySelector('#dt').value }); m.close(); toast('Added', 'ok'); render(root, { query }); } catch (er) { toast(er.message, 'bad'); } });
  });
}
function addDaysStr(d, n) { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
