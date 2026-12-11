import { get } from '../api.js';
import { html, setHTML, fresh, icon, loading, errorBox, fmtBand, fmtDate, cap, barChart, SKILL_COLORS } from '../ui.js';
import { navigate } from '../app.js';

const SK = ['listening', 'reading', 'writing', 'speaking'];
export async function render(root, { params }) {
  root = fresh(root); loading(root);
  let r;
  try { r = await get(`/assessments/${params[0]}/report`); } catch (e) { return errorBox(root, e, () => render(root, { params })); }
  if (!r.complete) return navigate(`#/assessment/${params[0]}`);
  const gapChip = g => g <= 0 ? html`<span class="chip ok">Target met</span>` : html`<span class="chip ${g >= 1 ? 'bad' : 'warn'}">${g.toFixed(1)} below target</span>`;
  const realCls = { met: 'ok', realistic: 'ok', ambitious: 'warn', unlikely: 'bad' }[r.preparation.level];
  const crit = (obj, names) => Object.entries(names).map(([k, n]) => html`<div class="crit"><span>${n}</span><span class="score">${obj[k] != null ? (+obj[k]).toFixed(1) : '—'}</span></div>`);
  setHTML(root, html`
    <div class="row between mb no-print"><a href="#/" class="small">← Home</a><div class="row"><button class="btn secondary sm" id="print">${icon('download', 'width="15" height="15"')} Print / PDF</button><a class="btn sm" href="#/plan">View my study plan</a></div></div>
    <h1>${r.assessment.kind === 'mock' ? 'Mock test' : 'Diagnostic'} report</h1>
    <p class="muted">${cap(r.assessment.variant)} version · form ${r.assessment.form} · completed ${fmtDate(r.assessment.completedAt, { day: 'numeric', month: 'long', year: 'numeric' })}</p>
    <div class="notice warn mb"><strong>Estimated scores.</strong> ${r.disclaimer}</div>
    <div class="grid g-scores mb">
      <div class="card hero"><div class="label">Estimated overall</div><div class="big-band">${fmtBand(r.bands.overall)}</div><div class="small">Target ${fmtBand(r.targets.overall)}</div></div>
      ${SK.map(s => html`<div class="card skill-card skill-${s[0]}"><div class="label">${cap(s)}</div><div class="band">${fmtBand(r.bands[s])}</div><div class="small muted">Target ${fmtBand(r.targets[s] ?? r.targets.overall)}</div>${gapChip(r.gaps[s])}</div>`)}
    </div>
    <p class="small muted">${r.explanation}</p>
    <div class="grid g2 mb">
      <div class="card"><h3>Current vs target</h3>${barChart(SK.flatMap(s => [{ label: `${cap(s)}`, value: r.bands[s], color: SKILL_COLORS[s] }, { label: 'target', value: r.targets[s] ?? r.targets.overall, color: 'var(--border)' }]), { max: 9 })}</div>
      <div class="card"><h3>Summary</h3>
        <p><strong>Strongest:</strong> ${cap(r.strongest)} (${fmtBand(r.bands[r.strongest])}) · <strong>Weakest:</strong> ${cap(r.weakest)} (${fmtBand(r.bands[r.weakest])})</p>
        <h4>Priorities</h4><ol class="small">${r.priorities.map(p => html`<li>${p}</li>`)}</ol>
        <div class="notice ${realCls}"><strong>Is the target realistic?</strong> ${r.preparation.text}<div class="tiny muted mt">Based on ${r.preparation.studySessions} scheduled sessions and a rough rule of thumb (~40 focused hours per half band per skill). Individual progress varies a lot.</div></div></div>
    </div>
    <div class="grid g2 mb">
      <div class="card"><h3>Areas to improve</h3>${r.areas.length ? html`<ul class="small">${r.areas.map(a => html`<li>${a.area}${a.lesson ? html` — <a href="#/lesson/${a.lesson}">strategy lesson</a>` : ''}</li>`)}</ul>` : html`<p class="small muted">No specific weak question types found.</p>`}</div>
      <div class="card"><h3>Writing &amp; Speaking criteria</h3><div class="label mt">Writing (average of tasks)</div>${crit(r.writingCriteria, { ta: 'Task Achievement / Response', cc: 'Coherence & Cohesion', lr: 'Lexical Resource', gra: 'Grammatical Range & Accuracy' })}
        <div class="label mt">Speaking</div>${crit(r.speakingCriteria, { fc: 'Fluency & Coherence', lr: 'Lexical Resource', gra: 'Grammatical Range & Accuracy', p: 'Pronunciation (approximate)' })}</div>
    </div>
    <div class="card"><h3>Section details</h3><div class="row">${SK.map(s => r.sections[s] ? html`<a class="btn secondary sm" href="#/attempt/${attemptIdOf(r, s)}">Review ${s}</a>` : '')}</div>
      ${['listening', 'reading'].map(s => r.sections[s]?.result?.raw != null ? html`<p class="small mt">${cap(s)}: ${r.sections[s].result.explanation}</p>` : '')}
      ${r.sections.writing?.result?.explanation ? html`<p class="small">Writing: ${r.sections.writing.result.explanation}</p>` : ''}
      ${r.sections.speaking?.result?.explanation ? html`<p class="small">Speaking: ${r.sections.speaking.result.explanation}</p>` : ''}</div>`);
  root.querySelector('#print').addEventListener('click', () => print());
}
function attemptIdOf(r, s) { return r.sections[s]?.attemptId || ''; }
