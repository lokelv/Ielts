import { get } from '../api.js';
import { html, setHTML, $, icon, fmtDate, loading, errorBox, modal, SKILL_COLORS, cap } from '../ui.js';
import { fresh } from '../ui.js';
import { launchTask, taskRow } from '../tasks.js';
import { bindTaskMenus } from './plan.js';

const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const iso = d => d.toLocaleDateString('en-CA');
const addD = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };
const COL = { ...SKILL_COLORS, vocabulary: 'var(--warn)', grammar: 'var(--accent)', review: 'var(--bad)', general: 'var(--faint)' };

export async function render(root, { query }) {
  root = fresh(root);
  loading(root);
  let d;
  try { d = await get('/plan'); } catch (e) { return errorBox(root, e, () => render(root, { query })); }
  const byDate = Object.fromEntries(d.days.map(x => [x.date, x]));
  const tasks = d.days.flatMap(x => x.tasks);
  let view = query.view || (matchMedia('(max-width: 640px)').matches ? 'week' : 'month');
  let cursor = query.d || d.today;

  function cellTags(x) { return x ? x.tasks.slice(0, 3).map(t => html`<span class="tag" style="background:color-mix(in srgb, ${COL[t.skill] || 'var(--primary)'} 18%, transparent);color:${COL[t.skill] || 'var(--primary)'}">${t.kind === 'mock' ? '★ ' : ''}${t.title}</span>`) : ''; }
  function dayStatus(x) { return !x ? '' : x.date === d.today ? 'st-today' : `st-${x.status}`; }

  function draw() {
    let body;
    if (view === 'month') {
      const c = new Date(cursor + 'T12:00:00'); const first = new Date(c.getFullYear(), c.getMonth(), 1, 12);
      const start = addD(iso(first), -((first.getDay() + 6) % 7));
      const cells = []; for (let i = 0; i < 42; i++) cells.push(addD(start, i));
      body = html`<div class="cal">${DOW.map(x => html`<div class="dow">${x}</div>`)}${cells.map(ds => { const x = byDate[ds]; return html`<button class="cell ${ds.slice(0, 7) !== cursor.slice(0, 7) ? 'other' : ''} ${ds === d.today ? 'today' : ''} ${ds === d.examDate ? 'exam' : ''}" data-day="${ds}" aria-label="${fmtDate(ds)}${x ? `, ${x.tasks.length} tasks, ${x.status}` : ''}">
        <span class="row between"><span class="num">${+ds.slice(8)}</span>${x ? html`<span class="status-dot ${dayStatus(x)}"></span>` : ''}</span>${ds === d.examDate ? html`<span class="tag" style="background:var(--accent);color:#fff">EXAM</span>` : ''}${cellTags(x)}${x && x.tasks.length > 3 ? html`<span class="faint">+${x.tasks.length - 3}</span>` : ''}</button>`; })}</div>`;
    } else if (view === 'week') {
      const c = new Date(cursor + 'T12:00:00'); const start = addD(cursor, -((c.getDay() + 6) % 7));
      body = html`${[0, 1, 2, 3, 4, 5, 6].map(i => { const ds = addD(start, i); const x = byDate[ds]; return html`<div class="day" style="padding:12px 14px"><div class="row mb"><span class="status-dot ${dayStatus(x)}"></span><strong>${ds === d.today ? 'Today' : fmtDate(ds)}</strong>${ds === d.examDate ? html`<span class="chip accent">Exam day</span>` : ''}${x ? html`<span class="right small muted">${x.minutes} min · ${x.phase}</span>` : html`<span class="right small faint">Rest day</span>`}</div>${x ? x.tasks.map(t => taskRow(t, { today: d.today })) : ''}</div>`; })}`;
    } else {
      const x = byDate[cursor];
      body = html`<div class="card"><div class="row mb"><span class="status-dot ${dayStatus(x)}"></span><h2 style="margin:0">${fmtDate(cursor, { weekday: 'long', day: 'numeric', month: 'long' })}</h2></div>${x ? html`<p class="small muted"><strong>${x.phase}</strong>${x.objective ? ` — ${x.objective}` : ''}</p>${x.tasks.map(t => taskRow(t, { today: d.today }))}` : html`<div class="empty">${cursor === d.examDate ? 'Exam day — good luck!' : 'No study tasks scheduled for this day.'}</div>`}</div>`;
    }
    const title = view === 'month' ? new Date(cursor + 'T12:00:00').toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : view === 'week' ? `Week of ${fmtDate(addD(cursor, -((new Date(cursor + 'T12:00:00').getDay() + 6) % 7)), { day: 'numeric', month: 'short' })}` : fmtDate(cursor);
    setHTML(root, html`<div class="row between mb"><h1 style="margin:0">Study Calendar</h1><div class="tabs" style="margin:0;border:0">${['day', 'week', 'month'].map(v => html`<button class="tab ${view === v ? 'active' : ''}" data-view="${v}">${cap(v)}</button>`)}</div></div>
      <div class="row between mb"><div class="row"><button class="icon-btn" id="prev" aria-label="Previous">‹</button><button class="btn secondary sm" id="today">Today</button><button class="icon-btn" id="next" aria-label="Next">›</button></div><strong>${title}</strong></div>
      ${body}
      <div class="legend mt"><span><i class="status-dot st-done"></i>Completed</span><span><i class="status-dot st-partial"></i>Partly done</span><span><i class="status-dot st-missed"></i>Missed</span><span><i class="status-dot st-upcoming"></i>Upcoming</span><span><i class="status-dot st-today"></i>Today</span>
      ${['listening', 'reading', 'writing', 'speaking', 'vocabulary', 'grammar'].map(s => html`<span><i style="width:10px;height:10px;border-radius:3px;background:${COL[s]};display:inline-block"></i>${cap(s)}</span>`)}</div>
      <p class="tiny muted mt">Use the ⋯ button on a task to move it to another day. Moved tasks stay where you put them when the plan is recalculated.</p>`);
  }
  draw();
  root.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.view) { view = t.dataset.view; draw(); }
    else if (t.id === 'today') { cursor = d.today; draw(); }
    else if (t.id === 'prev' || t.id === 'next') { const s = t.id === 'prev' ? -1 : 1; if (view === 'month') { const c = new Date(cursor + 'T12:00:00'); c.setDate(1); c.setMonth(c.getMonth() + s); cursor = iso(c); } else cursor = addD(cursor, s * (view === 'week' ? 7 : 1)); draw(); }
    else if (t.dataset.day) { cursor = t.dataset.day; view = 'day'; draw(); }
    else if (t.dataset.start) { t.disabled = true; launchTask(tasks.find(x => x.id === +t.dataset.start)).finally(() => t.disabled = false); }
  });
  bindTaskMenus(root, tasks, () => render(root, { query: { view, d: cursor } }), d.examDate);
}
