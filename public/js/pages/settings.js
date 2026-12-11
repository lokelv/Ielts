import { get, put, post, del } from '../api.js';
import { html, setHTML, $, fresh, toast, confirmDialog, cap } from '../ui.js';
import { state, applyTheme, refreshMe, navigate, route } from '../app.js';

const WEB = !!window.__WEB_BUILD__;
const BANDS = []; for (let b = 4; b <= 9; b += 0.5) BANDS.push(b);
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const NOTIFY = [['daily', 'Daily study reminder'], ['upcoming', 'Upcoming lesson'], ['missed', 'Missed tasks'], ['vocab', 'Vocabulary review due'], ['mock', 'Mock test tomorrow'], ['weekly', 'Weekly progress summary'], ['streak', 'Streak reminder'], ['countdown', 'Exam countdown'], ['final', 'Final preparation']];

// Browser-only build: AI comes from Ollama on the visitor's own device, which must allow this site.
function aiWebCard(ai) {
  const origin = location.origin;
  return html`<div class="card mb"><h2>AI feedback (free, runs on your device)</h2>
    <p><span class="chip ${ai.available ? 'ok' : 'warn'}">${ai.available ? `Connected: Ollama · ${ai.model}` : 'Not connected — using rule-based feedback'}</span></p><p class="small muted">${ai.detail || ''}</p>
    ${ai.available ? '' : html`<p class="small">The app works without AI: writing and speaking get rule-based estimates (clearly labelled), and the AI tutor is unavailable. For AI feedback on a <strong>Windows, Mac or Linux computer</strong>:</p>
    <ol class="small">
      <li>Install <strong>Ollama</strong> (free) from <strong>ollama.com</strong>.</li>
      <li>Download a model once (about 4.7 GB): <code>ollama pull qwen2.5:7b</code></li>
      <li>Allow this website to use it. Windows (PowerShell): <code>setx OLLAMA_ORIGINS "${origin}"</code> · Mac: <code>launchctl setenv OLLAMA_ORIGINS "${origin}"</code></li>
      <li>Quit Ollama (system tray / menu bar) and open it again, then press <em>Check again</em>. If the browser asks to access devices on your local network, choose Allow.</li>
    </ol>
    <p class="tiny muted">Phones and tablets can't run Ollama, so they use the rule-based feedback. Nothing is sent to any paid AI service and no credits are used.</p>`}
    <details class="small mt"><summary>Advanced: Ollama address</summary><form id="ourl" class="row mt"><input class="input" name="url" value="${ai.url || 'http://localhost:11434'}" style="max-width:280px" aria-label="Ollama address"><button class="btn secondary sm">Save</button></form></details>
    <button class="btn secondary sm mt" id="recheck">Check again</button></div>`;
}

export async function render(root) {
  root = fresh(root);
  await refreshMe().catch(() => { });
  const p = state.profile; const s = p.settings; const ai = await get('/ai/status').catch(() => ({}));
  const notify = { push: false, ...s.notify };
  const perm = 'Notification' in window ? Notification.permission : 'unsupported';
  setHTML(root, html`<div class="content narrow" style="padding:0"><h1>Profile &amp; Settings</h1>
    ${!p.onboarded ? html`<div class="notice mb">Finish setting up your profile: <a href="#/onboarding">continue onboarding</a>.</div>` : ''}
    <form class="card mb" id="plan"><h2>Exam &amp; schedule</h2><p class="small muted">Changing these rebuilds the rest of your study plan. Completed work and tasks you moved yourself are kept.</p>
      <label class="field"><span>Test</span><select class="input" name="testType"><option value="academic" ${p.testType === 'academic' ? 'selected' : ''}>Academic</option><option value="general" ${p.testType === 'general' ? 'selected' : ''}>General Training</option></select></label>
      <div class="grid g3">${['overall', 'listening', 'reading', 'writing', 'speaking'].map(k => html`<label class="field"><span>${cap(k)} target</span><select class="input" name="t_${k}">${BANDS.map(b => html`<option value="${b}" ${p.targets?.[k] === b ? 'selected' : ''}>${b.toFixed(1)}</option>`)}</select></label>`)}</div>
      <div class="grid g2"><label class="field"><span>Exam date</span><input class="input" type="date" name="examDate" value="${p.examDate || ''}"></label><label class="field"><span>Minutes per day</span><input class="input" type="number" name="minutes" min="10" max="360" value="${p.minutesPerDay || 60}"></label></div>
      <div class="field"><span style="font-weight:600;font-size:.88rem">Study days</span><div class="choice-grid mt" style="grid-template-columns:repeat(7,1fr)">${[1, 2, 3, 4, 5, 6, 0].map(d => html`<label class="choice"><input type="checkbox" name="day" value="${d}" ${p.studyDays?.includes(d) ? 'checked' : ''}><span style="padding:8px 2px">${DAYS[d]}</span></label>`)}</div></div>
      ${p.computed ? html`<p class="small muted">${p.computed.daysRemaining} days left · ${p.computed.studySessions} study sessions · ≈${p.computed.totalHours} hours</p>` : ''}
      <button class="btn">Save and update plan</button></form>

    <div class="card mb"><h2>Reminders</h2>
      <div class="switch"><span>Reminder time</span><input class="input" type="time" id="rtime" value="${s.reminderTime}" style="width:auto"></div>
      <div class="switch"><span>System notifications from this browser<div class="tiny muted">${perm === 'granted' ? 'Allowed.' : perm === 'denied' ? 'Blocked in browser settings.' : perm === 'unsupported' ? 'Not supported in this browser.' : 'Not yet allowed.'} Shown while the app is open (or installed and running). In-app notifications always work.</div></span>${perm === 'default' ? html`<button class="btn secondary sm" id="askperm">Allow</button>` : html`<input type="checkbox" class="toggle" data-n="push" ${notify.push && perm === 'granted' ? 'checked' : ''} ${perm !== 'granted' ? 'disabled' : ''}>`}</div>
      ${NOTIFY.map(([k, l]) => html`<div class="switch"><span>${l}</span><input type="checkbox" class="toggle" data-n="${k}" ${notify[k] !== false ? 'checked' : ''} aria-label="${l}"></div>`)}
      <p class="tiny muted mt">Email reminders aren't available: the app has no server that sends email.</p></div>

    <div class="card mb"><h2>Appearance &amp; learning</h2>
      <div class="switch"><span>Theme</span><select class="input" id="theme" style="width:auto">${['system', 'light', 'dark'].map(t => html`<option value="${t}" ${s.theme === t ? 'selected' : ''}>${cap(t)}</option>`)}</select></div>
      <div class="switch"><span>Points, streaks and badges</span><input type="checkbox" class="toggle" id="gam" ${s.gamification !== false ? 'checked' : ''}></div>
      <div class="switch"><span>New vocabulary words per day</span><input class="input" type="number" id="nw" min="0" max="30" value="${s.dailyNewWords}" style="width:90px"></div></div>

    ${WEB ? aiWebCard(ai) : html`<div class="card mb"><h2>AI (free, on this computer)</h2>
      <p><span class="chip ${ai.available ? 'ok' : 'warn'}">${ai.available ? `Connected: ${ai.provider} · ${ai.model}` : 'Not running'}</span></p><p class="small muted">${ai.detail || ''}</p>
      <ul class="small"><li>Install <strong>Ollama</strong> (free) from ollama.com, then run <code>ollama pull qwen2.5:7b</code> once.</li><li>Keep the Ollama app running; this page and the AI features detect it automatically.</li><li>No API keys or paid credits are used. Without it, writing and speaking use rule-based estimates (clearly labelled) and the tutor is unavailable.</li></ul>
      <button class="btn secondary sm" id="recheck">Check again</button></div>`}

    <div class="card mb"><h2>Your data</h2>${WEB ? html`<p class="small muted">Your account and progress are stored <strong>only in this browser on this device</strong>. Nothing is uploaded. Clearing this site's browsing data, or using another browser or device, means starting fresh — so download a backup now and then. (Speech-to-text in Chrome/Edge is handled by the browser's own service.)</p>
      <div class="row mb"><a class="btn sm" href="#" data-download="/web/backup">Download full backup</a><label class="btn secondary sm" style="cursor:pointer">Restore from backup<input type="file" id="restore" accept=".db,application/octet-stream,application/x-sqlite3" hidden></label></div>` : html`<p class="small muted">Everything is stored in a database file on this computer. Nothing is sent anywhere except speech-to-text in Chrome/Edge (handled by the browser's own service).</p>`}
      <div class="row"><a class="btn secondary sm" href="#" data-download="/export">Export all data (JSON)</a><a class="btn secondary sm" href="#" data-download="/export/csv">Export progress (CSV)</a></div>
      <hr><h3>Reset study plan</h3><p class="small muted">Deletes all scheduled tasks (including completed ones) and builds a fresh plan from your current estimates. Your test results, mistakes and vocabulary are kept.</p><button class="btn secondary sm" id="reset">Reset plan…</button>
      <hr><h3>Change password</h3><form id="pw" class="grid g2"><input class="input" type="password" name="current" placeholder="Current password" autocomplete="current-password" required><input class="input" type="password" name="next" placeholder="New password (8+ characters)" autocomplete="new-password" minlength="8" required><button class="btn secondary sm" style="width:fit-content">Update password</button></form>
      <hr><h3>Delete account</h3><p class="small muted">Permanently deletes your account and all study data from this . This cannot be undone.</p><button class="btn danger sm" id="delacc">Delete my account…</button></div>

    <div class="card mb"><button class="btn secondary" id="logout">Sign out</button></div>
    <p class="tiny faint">IELTS Coach is an independent practice tool. It is not affiliated with or endorsed by IELTS, the British Council, IDP: IELTS Australia or Cambridge University Press &amp; Assessment. All practice material is original and written for this app. Band scores are estimates and no result is guaranteed.</p></div>`);

  const saveSettings = async patchObj => { try { const r = await put('/profile', { settings: patchObj }); state.profile = r.profile; toast('Saved', 'ok'); } catch (e) { toast(e.message, 'bad'); } };
  $('#plan', root).addEventListener('submit', async e => {
    e.preventDefault(); const fd = new FormData(e.target);
    const targets = Object.fromEntries(['overall', 'listening', 'reading', 'writing', 'speaking'].map(k => [k, +fd.get(`t_${k}`)]));
    try {
      const r = await put('/profile', { testType: fd.get('testType'), targets, examDate: fd.get('examDate'), minutesPerDay: +fd.get('minutes'), studyDays: fd.getAll('day').map(Number), tz: Intl.DateTimeFormat().resolvedOptions().timeZone });
      state.profile = r.profile; toast(r.warning || (r.replanned ? 'Saved — your plan has been updated.' : 'Saved'), r.warning ? 'bad' : 'ok'); render(root);
    } catch (er) { toast(er.message, 'bad'); }
  });
  $('#rtime', root).addEventListener('change', e => saveSettings({ reminderTime: e.target.value }));
  root.querySelectorAll('[data-n]').forEach(t => t.addEventListener('change', () => { notify[t.dataset.n] = t.checked; saveSettings({ notify }); }));
  $('#askperm', root)?.addEventListener('click', async () => { const r = await Notification.requestPermission(); if (r === 'granted') { notify.push = true; await saveSettings({ notify }); } render(root); });
  $('#theme', root).addEventListener('change', e => { applyTheme(e.target.value); saveSettings({ theme: e.target.value }); });
  $('#gam', root).addEventListener('change', e => saveSettings({ gamification: e.target.checked }));
  $('#nw', root).addEventListener('change', e => saveSettings({ dailyNewWords: Math.max(0, Math.min(30, +e.target.value)) }));
  $('#recheck', root)?.addEventListener('click', async () => { state.ai = await get('/ai/status'); render(root); });
  $('#ourl', root)?.addEventListener('submit', async e => { e.preventDefault(); await post('/web/ollama-url', { url: new FormData(e.target).get('url') }); state.ai = await get('/ai/status'); render(root); });
  $('#restore', root)?.addEventListener('change', async e => {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    if (!await confirmDialog('Restoring replaces ALL accounts and progress currently stored in this browser with the contents of the backup file.', { title: 'Restore this backup?', ok: 'Replace and restore', danger: true })) return;
    try {
      const bytes = new Uint8Array(await file.arrayBuffer()); let bin = '';
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      await post('/web/restore', { data: btoa(bin) });
      toast('Backup restored. Please sign in.', 'ok'); setTimeout(() => { location.hash = '#/login'; location.reload(); }, 800);
    } catch (er) { toast(er.message, 'bad'); }
  });
  $('#reset', root).addEventListener('click', async () => {
    if (!await confirmDialog('All scheduled tasks — past and future — will be deleted and a new plan created. Test results, mistakes and vocabulary are not affected.', { title: 'Reset your study plan?', ok: 'Reset plan', danger: true, typeToConfirm: 'RESET' })) return;
    try { const r = await post('/plan/reset', { confirm: 'RESET' }); toast(r.warning || 'Plan reset', r.warning ? 'bad' : 'ok'); navigate('#/plan'); } catch (e) { toast(e.message, 'bad'); }
  });
  $('#pw', root).addEventListener('submit', async e => { e.preventDefault(); const fd = Object.fromEntries(new FormData(e.target)); try { await post('/account/password', fd); toast('Password updated', 'ok'); e.target.reset(); } catch (er) { toast(er.message, 'bad'); } });
  $('#delacc', root).addEventListener('click', async () => {
    const pw = await confirmDialog('This permanently deletes your account, results, plan, mistakes, vocabulary and tutor history from this ' + (WEB ? 'browser.' : 'computer.'), { title: 'Delete account?', ok: 'Delete everything', danger: true, input: { label: 'Enter your password to confirm', type: 'password', autocomplete: 'current-password' } });
    if (!pw) return;
    try { await del('/account', { password: pw }); state.user = null; toast('Account deleted'); location.hash = '#/login'; route(); } catch (e) { toast(e.message, 'bad'); }
  });
  $('#logout', root).addEventListener('click', async () => { await post('/auth/logout'); state.user = null; location.hash = '#/login'; route(); });
}
