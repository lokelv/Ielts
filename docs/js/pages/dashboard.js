import { get } from '../api.js';
import { html, setHTML, $, icon, fmtBand, fmtMin, fmtDate, cap, loading, errorBox, lineChart, SKILL_COLORS, SKILL_CLASS } from '../ui.js';
import { fresh } from '../ui.js';
import { state } from '../app.js';
import { launchTask, taskRow } from '../tasks.js';
import { bindTaskMenus } from './plan.js';

const SK = ['listening', 'reading', 'writing', 'speaking'];

export async function render(root) {
  root = fresh(root);
  loading(root);
  let d;
  try { d = await get('/dashboard'); } catch (e) { return errorBox(root, e, () => render(root)); }
  const name = state.user?.name?.split(' ')[0] || '';
  const gam = d.profile.settings.gamification !== false;
  const todayMin = d.todayTasks.reduce((a, t) => a + t.minutes, 0);
  const doneMin = d.todayTasks.filter(t => t.status === 'done').reduce((a, t) => a + t.minutes, 0);
  const last = d.mocks[0];
  const estLabel = s => d.measured[s] && d.estimates[s] === d.measured[s].band ? 'measured' : d.estimates[s] != null ? 'predicted' : null;

  const series = ['overall', ...SK].map(s => ({ name: cap(s), color: SKILL_COLORS[s], points: d.history.filter(h => h.skill === s).map(h => ({ x: h.created_at, y: h.band, measured: !!h.measured })) }));

  setHTML(root, html`

    <section class="dashboard-welcome" aria-label="Study overview">
      <div class="dashboard-welcome-copy">
        <div class="dashboard-kicker">${d.profile.testType === 'general' ? 'General Training' : 'Academic'} IELTS preparation</div>
        <h1>Hello${name ? `, ${name}` : ''}.</h1>
        <p>${d.diagnosticDone ? (todayMin ? `You have ${fmtMin(todayMin * 60)} of practice planned today.` : 'Choose a skill to practise or review your study plan.') : 'Find your starting band and build a study plan around your exam date.'}</p>
        <div class="row">
          ${d.diagnosticDone ? html`<a class="btn" href="#/plan">Open my study plan</a><a class="btn ghost" href="#/progress">View progress</a>`
          : html`<a class="btn" href="${d.diagnosticInProgress ? `#/assessment/${d.diagnosticInProgress}` : '#/diagnostic'}">${d.diagnosticInProgress ? 'Resume diagnostic' : 'Start diagnostic'}</a>`}
        </div>
        <div class="row dashboard-meta">
          ${d.daysLeft != null ? html`<span>${d.daysLeft} day${d.daysLeft === 1 ? '' : 's'} until your exam</span>` : ''}
          ${gam ? html`<span>${d.streak.current}-day streak</span><span>Level ${d.level} · ${d.xp} XP</span>` : ''}
        </div>
      </div>
      <img class="dashboard-welcome-image" src="images/study-desk.webp" width="950" height="712" alt="" fetchpriority="high">
    </section>
    ${d.mockInProgress ? html`<div class="notice warn mb">You have a mock test in progress. The AI tutor is paused until you finish it. <a href="#/assessment/${d.mockInProgress}">Continue the mock</a></div>` : ''}

    <div class="row between dashboard-section-title"><h2>Practice by skill</h2><a class="small" href="#/mocks">Mock tests</a></div>
    <div class="grid g4 dash-skills">
      ${SK.map(s => html`<a class="card skill-card dash-skill ${SKILL_CLASS[s]}" href="#/${s}"><div class="row between"><span class="dash-skill-icon">${icon(s)}</span><span class="dash-arrow" aria-hidden="true">↗</span></div><div class="label">${cap(s)}</div><div class="band">${fmtBand(d.estimates[s])}</div>
        <div class="small muted">Target ${fmtBand(d.targets[s] ?? d.targets.overall)}${estLabel(s) ? html` · <span title="${estLabel(s) === 'measured' ? 'From a completed diagnostic or mock test' : 'Blended from recent practice — less reliable than a test'}">${estLabel(s)}</span>` : ''}</div></a>`)}
    </div>

    <div class="grid g-main mb">
      <div class="card">
        <div class="card-h"><h2>Today's plan</h2><span class="muted small">${fmtMin(doneMin * 60)} of ${fmtMin(todayMin * 60)} done</span></div>
        <div class="progress mb"><span style="width:${todayMin ? Math.round(100 * doneMin / todayMin) : 0}%"></span></div>
        <div id="today">${d.todayTasks.length ? d.todayTasks.map(t => taskRow(t, { today: d.profile.computed?.today })) : html`<div class="empty small">${d.hasPlan ? 'No study tasks today — it is a rest day. Enjoy it, or add extra practice from the plan page.' : d.diagnosticDone ? 'Your plan is being prepared.' : 'Your plan will appear here after the diagnostic.'}</div>`}</div>
        ${d.upcoming.length ? html`<details class="mt"><summary class="small muted" style="cursor:pointer">Coming up</summary><div class="mt">${d.upcoming.map(t => html`<div class="small" style="padding:4px 0">${fmtDate(t.date)} · ${t.title} <span class="faint">(${t.minutes} min)</span></div>`)}</div></details>` : ''}
      </div>
      <div class="stack">
        <div class="card hero"><div class="row"><div class="ring" style="--p:${d.readiness.score}"><div>${d.readiness.score}</div></div><div><div class="label">Readiness</div><strong>${d.readiness.status}</strong><div class="tiny muted">A guide, not a prediction</div></div></div></div>
        <div class="card"><div class="label">Study time</div><div class="row between mt"><div><div class="kpi">${fmtMin(d.time.today)}</div><small class="muted">today</small></div><div><div class="kpi">${fmtMin(d.time.week)}</div><small class="muted">this week</small></div><div><div class="kpi">${fmtMin(d.time.total)}</div><small class="muted">total</small></div></div></div>
        <div class="card"><div class="label">Course completion</div><div class="kpi mt">${d.completion}<small>%</small></div><div class="progress mt"><span style="width:${d.completion}%"></span></div><div class="tiny muted mt">${d.tasks.done} of ${d.tasks.total} scheduled tasks</div></div>
      </div>
    </div>

    <div class="grid g2 mb">
      <div class="card"><div class="card-h"><h3>Band estimates over time</h3><a class="small" href="#/progress">Details</a></div>
        ${d.history.length ? lineChart(series, { yMin: 3, yMax: 9, target: d.targets.overall }) : html`<div class="empty small">Complete the diagnostic to see your estimates.</div>`}
        <p class="tiny muted">Filled dots are measured (diagnostic/mock); hollow dots are predictions from practice.</p></div>
      <div class="card"><div class="card-h"><h3>Needs attention</h3></div>
        ${d.attention.length ? d.attention.map(a => html`<a class="task" style="text-decoration:none;color:inherit" href="${a.link}"><div class="ticon" style="--c:var(--warn)">${icon('mistakes')}</div><div class="tmain small">${a.text}</div></a>`) : html`<div class="empty small">Nothing flagged yet. Weak areas appear here as you practise.</div>`}
        ${d.dueVocab ? html`<a class="btn secondary sm mt" href="#/vocabulary">${d.dueVocab} vocabulary cards due</a>` : ''}
      </div>
    </div>

    <div class="grid g2">
      <div class="card"><div class="card-h"><h3>Recent activity</h3></div>
        ${d.recent.length ? html`<table><tbody>${d.recent.map(r => html`<tr><td><a href="#/attempt/${r.id}">${cap(r.skill)}</a> <span class="faint small">${r.kind}</span></td><td>${r.raw != null ? `${r.raw}/${r.total}` : ''}</td><td>${r.band != null ? html`<strong>${fmtBand(r.band)}</strong>` : ''}</td><td class="small muted">${fmtDate(r.at)}</td></tr>`)}</tbody></table>` : html`<div class="empty small">No activity yet.</div>`}
        ${last ? html`<p class="small mt">Latest ${last.kind}: overall <strong>${fmtBand(last.bands?.overall)}</strong> — <a href="#/report/${last.id}">view report</a></p>` : ''}
      </div>
      ${gam ? html`<div class="card"><div class="card-h"><h3>Weekly challenges</h3></div>${d.challenges.map(c => html`<div style="margin-bottom:10px"><div class="row between small"><span>${c.done ? '✓ ' : ''}${c.title}</span><span class="muted">${c.progress}/${c.goal}</span></div><div class="progress"><span style="width:${100 * c.progress / c.goal}%;${c.done ? 'background:var(--ok)' : ''}"></span></div></div>`)}
        ${d.badges.length ? html`<div class="row mt">${d.badges.map(b => html`<span class="chip warn" title="${b.desc}">${icon('star', 'width="12" height="12"')} ${b.name}</span>`)}</div>` : ''}</div>` : html`<div class="card"><h3>Readiness notes</h3><ul class="small">${d.readiness.next.map(n => html`<li>${n}</li>`)}</ul></div>`}
    </div>`);

  root.addEventListener('click', e => { const b = e.target.closest('[data-start]'); if (b) { b.disabled = true; launchTask(d.todayTasks.find(t => t.id === +b.dataset.start)).finally(() => b.disabled = false); } });
  bindTaskMenus(root, d.todayTasks, () => render(root), d.profile.examDate);
}
