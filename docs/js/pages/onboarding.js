import { put } from '../api.js';
import { html, setHTML, $, $$, toast, fmtDate } from '../ui.js';
import { state, navigate } from '../app.js';

const BANDS = []; for (let b = 4; b <= 9; b += 0.5) BANDS.push(b);
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MINUTES = [15, 30, 45, 60, 90, 120];

export function render(root) {
  const p = state.profile || {};
  const data = {
    testType: p.testType || 'academic',
    targets: { overall: 6.5, listening: 6.5, reading: 6.5, writing: 6.5, speaking: 6.5, ...(p.targets || {}) },
    dateMode: 'date', examDate: p.examDate || '', prepDays: 60,
    minutes: p.minutesPerDay || 60, studyDays: p.studyDays?.length ? p.studyDays : [1, 2, 3, 4, 5]
  };
  let step = 0;
  const today = new Date(); const minDate = new Date(today.getTime() + 86400000).toISOString().slice(0, 10);

  const steps = [
    () => html`<h2>Which IELTS test are you taking?</h2><p class="muted">Reading and Writing Task 1 differ between the two versions.</p>
      <div class="choice-grid" style="grid-template-columns:1fr 1fr">${[['academic', 'Academic', 'For university study or professional registration'], ['general', 'General Training', 'For work, migration or secondary education']].map(([v, l, d]) => html`<label class="choice"><input type="radio" name="tt" value="${v}" ${data.testType === v ? 'checked' : ''}><span style="text-align:left;padding:16px"><strong>${l}</strong><br><small class="muted">${d}</small></span></label>`)}</div>`,
    () => html`<h2>What are your target band scores?</h2><p class="muted">Choose the scores you need. You can change them later.</p>
      ${['overall', 'listening', 'reading', 'writing', 'speaking'].map(k => html`<div class="band-select"><label for="t-${k}" style="font-weight:${k === 'overall' ? 700 : 500}">${k[0].toUpperCase() + k.slice(1)}</label><select class="input" id="t-${k}" data-target="${k}">${BANDS.map(b => html`<option value="${b}" ${data.targets[k] === b ? 'selected' : ''}>${b.toFixed(1)}</option>`)}</select></div>`)}
      <button class="btn ghost sm" id="same">Use the overall target for every skill</button>`,
    () => html`<h2>When is your exam?</h2><p class="muted">Enter your exam date, or how many days you want to prepare.</p>
      <div class="tabs"><button class="tab ${data.dateMode === 'date' ? 'active' : ''}" data-mode="date">I have an exam date</button><button class="tab ${data.dateMode === 'days' ? 'active' : ''}" data-mode="days">Number of days</button></div>
      ${data.dateMode === 'date' ? html`<label class="field"><span>Exam date</span><input class="input" type="date" id="exam" min="${minDate}" value="${data.examDate}"></label>`
        : html`<label class="field"><span>Days of preparation</span><input class="input" type="number" id="pdays" min="1" max="730" value="${data.prepDays}"></label><div class="row">${[14, 30, 60, 90, 180].map(d => html`<button class="btn secondary sm" data-pd="${d}">${d} days</button>`)}</div>`}`,
    () => html`<h2>How much time can you study each day?</h2><p class="muted">Be realistic — a plan you can keep beats an ambitious one.</p>
      <div class="choice-grid">${MINUTES.map(m => html`<label class="choice"><input type="radio" name="min" value="${m}" ${data.minutes === m ? 'checked' : ''}><span>${m >= 60 ? `${m / 60} hour${m > 60 ? 's' : ''}` : `${m} minutes`}</span></label>`)}</div>
      <label class="field mt"><span>Custom (minutes)</span><input class="input" type="number" id="cmin" min="10" max="360" value="${MINUTES.includes(data.minutes) ? '' : data.minutes}" placeholder="e.g. 25"></label>`,
    () => html`<h2>Which days can you study?</h2>
      <div class="row mb">${[['Every day', [0, 1, 2, 3, 4, 5, 6]], ['Weekdays', [1, 2, 3, 4, 5]], ['Weekends', [0, 6]]].map(([l, d]) => html`<button class="btn secondary sm" data-preset="${d.join(',')}">${l}</button>`)}</div>
      <div class="choice-grid" style="grid-template-columns:repeat(7,1fr)">${[1, 2, 3, 4, 5, 6, 0].map(d => html`<label class="choice"><input type="checkbox" value="${d}" data-day ${data.studyDays.includes(d) ? 'checked' : ''}><span style="padding:10px 2px">${DAYS[d]}</span></label>`)}</div>
      <div id="summary" class="notice mt"></div>`
  ];

  function summary() {
    const exam = data.dateMode === 'date' ? data.examDate : new Date(Date.now() + data.prepDays * 86400000).toISOString().slice(0, 10);
    if (!exam || !data.studyDays.length) return 'Choose at least one day.';
    let n = 0; for (let d = new Date(); d.toISOString().slice(0, 10) < exam; d.setDate(d.getDate() + 1)) if (data.studyDays.includes(d.getDay())) n++;
    return `That gives about ${n} study sessions (≈${Math.round(n * data.minutes / 60)} hours) before ${fmtDate(exam, { day: 'numeric', month: 'long', year: 'numeric' })}.`;
  }

  function draw() {
    setHTML(root, html`<div class="auth-wrap"><div class="card" style="width:min(620px,100%)">
      <div class="steps" aria-label="Step ${step + 1} of 5">${steps.map((_, i) => html`<span class="${i <= step ? 'done' : ''}"></span>`)}</div>
      <div class="label mb">Step ${step + 1} of 5</div>
      <div id="body">${steps[step]()}</div>
      <div id="err" class="notice bad mt" hidden></div>
      <div class="row between mt-lg"><button class="btn secondary" id="back" ${step === 0 ? 'disabled' : ''}>Back</button><button class="btn" id="next">${step === 4 ? 'Create my plan' : 'Continue'}</button></div>
    </div></div>`);
    const body = $('#body');
    body.addEventListener('change', e => {
      const t = e.target;
      if (t.name === 'tt') data.testType = t.value;
      if (t.dataset.target) data.targets[t.dataset.target] = +t.value;
      if (t.id === 'exam') data.examDate = t.value;
      if (t.id === 'pdays') data.prepDays = +t.value;
      if (t.name === 'min') { data.minutes = +t.value; $('#cmin').value = ''; }
      if (t.id === 'cmin' && t.value) { data.minutes = +t.value; $$('input[name=min]').forEach(r => r.checked = false); }
      if ('day' in t.dataset) data.studyDays = $$('[data-day]').filter(x => x.checked).map(x => +x.value);
      if ($('#summary')) $('#summary').textContent = summary();
    });
    body.addEventListener('input', e => { if (e.target.id === 'pdays') data.prepDays = +e.target.value; if (e.target.id === 'cmin' && e.target.value) data.minutes = +e.target.value; });
    body.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      e.preventDefault();
      if (b.id === 'same') { for (const k of ['listening', 'reading', 'writing', 'speaking']) data.targets[k] = data.targets.overall; draw(); }
      if (b.dataset.mode) { data.dateMode = b.dataset.mode; draw(); }
      if (b.dataset.pd) { data.prepDays = +b.dataset.pd; $('#pdays').value = data.prepDays; }
      if (b.dataset.preset) { data.studyDays = b.dataset.preset.split(',').map(Number); draw(); }
    });
    if ($('#summary')) $('#summary').textContent = summary();
    $('#back').addEventListener('click', () => { step--; draw(); });
    $('#next').addEventListener('click', next);
  }

  async function next() {
    const err = $('#err'); err.hidden = true;
    const fail = m => { err.textContent = m; err.hidden = false; };
    if (step === 2) { if (data.dateMode === 'date' && (!data.examDate || data.examDate < minDate)) return fail('Choose a future exam date.'); if (data.dateMode === 'days' && !(data.prepDays >= 1 && data.prepDays <= 730)) return fail('Enter between 1 and 730 days.'); }
    if (step === 3 && !(data.minutes >= 10 && data.minutes <= 360)) return fail('Daily time must be between 10 and 360 minutes.');
    if (step === 4 && !data.studyDays.length) return fail('Choose at least one study day.');
    if (step < 4) { step++; return draw(); }
    const btn = $('#next'); btn.disabled = true;
    try {
      const res = await put('/profile', { testType: data.testType, targets: data.targets, ...(data.dateMode === 'date' ? { examDate: data.examDate } : { prepDays: data.prepDays }), minutesPerDay: data.minutes, studyDays: data.studyDays, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, onboarded: true });
      state.profile = res.profile;
      toast('Profile saved. Next: a diagnostic assessment to measure your starting level.', 'ok');
      navigate('#/diagnostic');
    } catch (e) { fail(e.message); btn.disabled = false; }
  }
  draw();
}
