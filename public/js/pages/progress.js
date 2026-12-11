import { get } from '../api.js';
import { html, setHTML, fresh, icon, loading, errorBox, lineChart, barChart, fmtBand, fmtDate, cap, SKILL_COLORS } from '../ui.js';

const SK = ['listening', 'reading', 'writing', 'speaking'];
export async function render(root) {
  root = fresh(root); loading(root);
  let d;
  try { d = await get('/progress'); } catch (e) { return errorBox(root, e, () => render(root)); }
  const series = ['overall', ...SK].map(s => ({ name: cap(s), color: SKILL_COLORS[s], points: d.history.filter(h => h.skill === s).map(h => ({ x: h.created_at, y: h.band, measured: !!h.measured })) }));
  const measuredOnly = ['overall', ...SK].map(s => ({ name: cap(s), color: SKILL_COLORS[s], points: d.history.filter(h => h.skill === s && h.measured).map(h => ({ x: h.created_at, y: h.band, measured: true })) }));
  const acc = sk => d.accuracy.filter(a => a.skill === sk && a.pct != null).map((a, i) => ({ x: i + 1, y: a.pct, measured: a.mode === 'exam' }));
  const qt = d.qtypes.map(q => ({ label: `${q.skill[0].toUpperCase()}: ${q.name}`, value: Math.round(100 * q.correct / q.total), color: SKILL_COLORS[q.skill], display: `${Math.round(100 * q.correct / q.total)}` }));
  const r = d.readiness;
  setHTML(root, html`<div class="row between mb"><h1 style="margin:0">Progress Reports</h1><div class="row no-print"><a class="btn secondary sm" href="#" data-download="/export/csv">${icon('download', 'width="15" height="15"')} CSV</a><button class="btn secondary sm" id="pr">Print / PDF</button></div></div>
    <div class="notice warn mb small">All scores are practice estimates. <strong>Measured</strong> scores come from completed diagnostic and mock tests; <strong>predicted</strong> scores blend in recent practice and are less reliable.</div>
    <div class="grid g2 mb">
      <div class="card"><h3>Readiness: ${r.score}/100 — ${r.status}</h3><div class="progress mb"><span style="width:${r.score}%"></span></div>
        ${r.components && Object.keys(r.components).length ? html`<table class="small"><tbody>${[['performance', 'Performance vs targets', 40], ['consistency', 'Study consistency', 15], ['completion', 'Course completion', 15], ['timed', 'Timed accuracy', 15], ['weaknesses', 'Remaining weaknesses', 15]].map(([k, l, m]) => html`<tr><td>${l}</td><td>${r.components[k] ?? 0} / ${m}</td></tr>`)}</tbody></table>` : ''}
        <ul class="small">${r.reasons.map(x => html`<li>${x}</li>`)}</ul><strong class="small">Next steps</strong><ul class="small">${r.next.map(x => html`<li>${x}</li>`)}</ul><p class="tiny muted">${r.disclaimer}</p></div>
      <div class="card"><h3>Best measured bands</h3><div class="grid g2">${SK.map(s => html`<div><div class="label">${cap(s)}</div><div class="kpi">${fmtBand(d.bests[s])}</div><div class="tiny muted">target ${fmtBand(d.targets[s] ?? d.targets.overall)}</div></div>`)}</div>
        <div class="row mt"><span class="chip warn">${icon('fire', 'width="12" height="12"')} streak ${d.streak.current} (best ${d.streak.best})</span><span class="chip accent">${d.xp} XP</span></div></div>
    </div>
    <div class="card mb"><h3>Band estimates over time</h3>${d.history.length ? lineChart(series, { yMin: 3, yMax: 9, target: d.targets.overall }) : html`<div class="empty small">No estimates yet.</div>`}<p class="tiny muted">Filled dots: measured. Hollow dots: predicted from practice.</p></div>
    ${d.mocks.length > 1 ? html`<div class="card mb"><h3>Measured results only</h3>${lineChart(measuredOnly, { yMin: 3, yMax: 9, target: d.targets.overall })}</div>` : ''}
    <div class="grid g2 mb">
      <div class="card"><h3>Listening accuracy (%)</h3>${lineChart([{ name: 'Listening', color: SKILL_COLORS.listening, points: acc('listening') }], { yMin: 0, yMax: 100, yStep: 20 })}<p class="tiny muted">Filled dots: exam mode.</p></div>
      <div class="card"><h3>Reading accuracy (%)</h3>${lineChart([{ name: 'Reading', color: SKILL_COLORS.reading, points: acc('reading') }], { yMin: 0, yMax: 100, yStep: 20 })}</div>
      <div class="card"><h3>Writing estimates</h3>${lineChart([{ name: 'Writing', color: SKILL_COLORS.writing, points: d.writing.filter(w => w.band != null).map((w, i) => ({ x: i + 1, y: w.band, measured: w.method === 'ai' })) }], { yMin: 3, yMax: 9 })}<p class="tiny muted">Filled dots: AI-evaluated; hollow: rule-based.</p></div>
      <div class="card"><h3>Speaking rate (words/min)</h3>${lineChart([{ name: 'WPM', color: SKILL_COLORS.speaking, points: d.speaking.filter(s => s.wpm).map((s, i) => ({ x: i + 1, y: s.wpm })) }], { yMin: 40, yMax: 200, yStep: 40 })}</div>
    </div>
    <div class="card mb"><h3>Accuracy by question type (%)</h3>${barChart(qt, { max: 100 })}</div>
    <div class="card mb"><h3>Study time per week (minutes)</h3>${barChart(d.weeks.map(w => ({ label: fmtDate(w.start, { day: 'numeric', month: 'short' }), value: Math.round(w.s / 60) })), {})}</div>
    <div class="grid g2"><div class="card"><h3>Mock & diagnostic history</h3>${d.mocks.length ? html`<table><thead><tr><th>Date</th><th>Type</th><th>L</th><th>R</th><th>W</th><th>S</th><th>Overall</th></tr></thead><tbody>${d.mocks.slice().reverse().map(m => html`<tr><td><a href="#/report/${m.id}">${fmtDate(m.at)}</a></td><td>${m.kind}</td>${SK.map(s => html`<td>${fmtBand(m.bands?.[s])}</td>`)}<td><strong>${fmtBand(m.bands?.overall)}</strong></td></tr>`)}</tbody></table>` : html`<div class="empty small">None yet.</div>`}</div>
      <div class="card"><h3>Achievements</h3><div class="grid g3">${d.badges.map(b => html`<div class="badge-tile ${b.earned ? '' : 'locked'}" title="${b.desc}"><div class="medal">${icon('star')}</div><div class="small"><strong>${b.name}</strong></div><div class="tiny muted">${b.desc}</div></div>`)}</div></div></div>`);
  root.querySelector('#pr').addEventListener('click', () => print());
}
