import { api, get, post } from './api.js';
import { html, setHTML, $, icon, toast, esc, fmtDate } from './ui.js';

export const state = { user: null, profile: null, ai: null, chrome: true, unread: 0 };
export const navigate = (h) => { if (location.hash === h) route(); else location.hash = h; };

const NAV = [
  ['#/', 'Home', 'home'], ['#/plan', 'My Study Plan', 'plan'], ['sep'], ['#/listening', 'Listening', 'listening'], ['#/reading', 'Reading', 'reading'], ['#/writing', 'Writing', 'writing'], ['#/speaking', 'Speaking', 'speaking'], ['#/mocks', 'Mock Tests', 'mock'], ['sep'],
  ['#/tutor', 'AI Tutor', 'tutor'], ['#/vocabulary', 'Vocabulary', 'vocab'], ['#/grammar', 'Grammar', 'grammar'], ['#/mistakes', 'Mistake Notebook', 'mistakes'], ['sep'], ['#/progress', 'Progress Reports', 'progress'], ['#/calendar', 'Study Calendar', 'calendar'], ['#/settings', 'Profile & Settings', 'settings']
];
const ROUTES = [
  [/^#\/?$/, 'dashboard'], [/^#\/plan$/, 'plan'], [/^#\/calendar$/, 'calendar'], [/^#\/(listening|reading)$/, 'practice'], [/^#\/writing$/, 'writing'], [/^#\/speaking$/, 'speaking'],
  [/^#\/mocks$/, 'mocks'], [/^#\/assessment\/(\d+)$/, 'assessment'], [/^#\/report\/(\d+)$/, 'report'], [/^#\/attempt\/(\d+)$/, 'attempt'], [/^#\/tutor$/, 'tutor'], [/^#\/vocabulary$/, 'vocab'],
  [/^#\/grammar$/, 'grammar'], [/^#\/grammar\/([\w-]+)$/, 'grammar'], [/^#\/lesson\/([\w-]+)$/, 'lesson'], [/^#\/mistakes$/, 'mistakes'], [/^#\/progress$/, 'progress'], [/^#\/settings$/, 'settings'], [/^#\/onboarding$/, 'onboarding'], [/^#\/diagnostic$/, 'diagnostic']
];
const TITLES = { dashboard: 'Home', plan: 'My Study Plan', calendar: 'Study Calendar', practice: '', writing: 'Writing', speaking: 'Speaking', mocks: 'Mock Tests', assessment: 'Assessment', report: 'Performance Report', attempt: 'Practice', tutor: 'AI Tutor', vocab: 'Vocabulary', grammar: 'Grammar Centre', lesson: 'Lesson', mistakes: 'Mistake Notebook', progress: 'Progress Reports', settings: 'Profile & Settings', onboarding: 'Welcome', diagnostic: 'Diagnostic Assessment' };

export function applyTheme(t = state.profile?.settings?.theme || localStorage.getItem('theme') || 'system') {
  const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  localStorage.setItem('theme', t);
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyTheme());
applyTheme();

export function parseQuery() { const q = location.hash.split('?')[1] || ''; return Object.fromEntries(new URLSearchParams(q)); }
export function setChrome(on) { state.chrome = on; document.body.classList.toggle('no-chrome', !on); }

function shell(page) {
  const app = $('#app');
  if (!$('.shell', app)) {
    setHTML(app, html`<div class="shell">
      <nav class="sidebar" aria-label="Main">
        <a class="brand" href="#/"><img src="icon.svg" alt=""> IELTS Coach</a>
        ${NAV.map(n => n[0] === 'sep' ? html`<div class="nav-sep"></div>` : html`<a class="nav-link" href="${n[0]}" data-nav="${n[0]}">${icon(n[2])}<span>${n[1]}</span></a>`)}
        <div style="flex:1"></div>
        <p class="tiny faint" style="padding:8px 10px">Practice app — not affiliated with or endorsed by IELTS, the British Council, IDP or Cambridge.</p>
      </nav>
      <div class="main">
        <header class="topbar">
          <div class="title" id="page-title"></div>
          <span class="ai-pill" id="ai-pill" title=""></span>
          <div style="position:relative"><button class="icon-btn" id="bell" aria-label="Notifications" aria-haspopup="true">${icon('bell')}<span class="dot" id="bell-dot" hidden></span></button><div id="notif-dd"></div></div>
          <button class="icon-btn" id="theme-btn" aria-label="Toggle dark mode">${icon('moon')}</button>
        </header>
        <main id="main" class="content" tabindex="-1"></main>
      </div>
      <nav class="bottom-nav" aria-label="Main mobile">
        <a href="#/" data-nav="#/">${icon('home')}Home</a><a href="#/plan" data-nav="#/plan">${icon('plan')}Plan</a>
        <button id="practice-sheet">${icon('mock')}Practice</button><a href="#/tutor" data-nav="#/tutor">${icon('tutor')}Tutor</a><button id="more-sheet">${icon('more')}More</button>
      </nav>
      <button class="fab" id="fab" aria-label="Ask the AI tutor" title="Ask the AI tutor">${icon('tutor')}</button>
    </div>`);
    $('#theme-btn').addEventListener('click', () => { const cur = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; applyTheme(cur); import('./api.js').then(m => m.put('/profile', { settings: { theme: cur } })).then(r => { if (r?.profile) state.profile = r.profile; }).catch(() => { }); });
    $('#bell').addEventListener('click', toggleNotifications);
    $('#fab').addEventListener('click', () => { sessionStorage.setItem('tutorContext', document.getElementById('main').innerText.slice(0, 2000)); navigate('#/tutor?from=page'); });
    const sheet = (items) => { const b = document.createElement('div'); b.className = 'sheet-backdrop'; setHTML(b, html`<div class="sheet">${items.map(([h, t, i]) => html`<a href="${h}">${icon(i)}${t}</a>`)}</div>`); b.addEventListener('click', () => b.remove()); document.body.appendChild(b); };
    $('#practice-sheet').addEventListener('click', () => sheet([['#/listening', 'Listening', 'listening'], ['#/reading', 'Reading', 'reading'], ['#/writing', 'Writing', 'writing'], ['#/speaking', 'Speaking', 'speaking'], ['#/mocks', 'Mock Tests', 'mock'], ['#/vocabulary', 'Vocabulary', 'vocab']]));
    $('#more-sheet').addEventListener('click', () => sheet([['#/grammar', 'Grammar', 'grammar'], ['#/mistakes', 'Mistakes', 'mistakes'], ['#/progress', 'Progress', 'progress'], ['#/calendar', 'Calendar', 'calendar'], ['#/settings', 'Settings', 'settings'], ['#/vocabulary', 'Vocabulary', 'vocab']]));
  }
  const base = location.hash.split('?')[0] || '#/';
  document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === base || (a.dataset.nav !== '#/' && base.startsWith(a.dataset.nav))));
  $('#page-title').textContent = TITLES[page] || NAV.find(item => item[0] === base)?.[1] || 'IELTS Coach';
  const pill = $('#ai-pill');
  pill.textContent = state.ai?.available ? `AI: ${state.ai.model}` : 'AI offline';
  pill.className = `ai-pill ${state.ai?.available ? 'on' : ''}`; pill.title = state.ai?.detail || '';
  $('#fab').hidden = page === 'tutor';
  const main = $('#main'); main.className = 'content'; return main;
}

async function toggleNotifications() {
  const dd = $('#notif-dd');
  if (dd.innerHTML) { dd.innerHTML = ''; return; }
  const list = await get('/notifications').catch(() => []);
  setHTML(dd, html`<div class="dropdown" role="menu"><div class="row between" style="padding:10px 14px;border-bottom:1px solid var(--border)"><strong>Notifications</strong><button class="btn ghost sm" id="mark-all">Mark all read</button></div>
    ${list.length ? list.map(n => html`<a class="notif ${n.read ? '' : 'unread'}" href="${n.link || '#/'}" data-id="${n.id}"><div style="font-weight:600">${n.title}</div>${n.body ? html`<div class="small muted">${n.body}</div>` : ''}<div class="tiny faint">${fmtDate(n.created_at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</div></a>`) : html`<div class="empty small">No notifications yet.</div>`}</div>`);
  dd.querySelector('#mark-all').addEventListener('click', async e => { e.stopPropagation(); await post('/notifications/read', { all: true }); dd.innerHTML = ''; pollNotifications(); });
  dd.querySelectorAll('.notif').forEach(a => a.addEventListener('click', () => { post('/notifications/read', { ids: [a.dataset.id] }); dd.innerHTML = ''; }));
  setTimeout(() => document.addEventListener('click', function close(e) { if (!e.target.closest('#notif-dd') && !e.target.closest('#bell')) { dd.innerHTML = ''; document.removeEventListener('click', close); } }), 0);
}

// Reminders: server decides what is due (time zone, preferences, schedule); the browser shows system notifications if permitted.
async function pollNotifications() {
  if (!state.user || !state.profile?.onboarded) return;
  try {
    const list = await get('/notifications');
    const unread = list.filter(n => !n.read);
    const dot = $('#bell-dot'); if (dot) dot.hidden = !unread.length;
    const shown = new Set(JSON.parse(localStorage.getItem('shownNotifs') || '[]'));
    const fresh = unread.filter(n => !shown.has(n.id));
    if (fresh.length && 'Notification' in window && Notification.permission === 'granted' && state.profile?.settings?.notify?.push !== false) {
      const reg = await navigator.serviceWorker?.getRegistration();
      for (const n of fresh.slice(0, 3)) { const opts = { body: n.body || '', icon: 'icon.svg', tag: `n${n.id}`, data: { link: n.link || '#/' } }; if (reg) reg.showNotification(n.title, opts); else new Notification(n.title, opts); }
    }
    for (const n of fresh) shown.add(n.id);
    localStorage.setItem('shownNotifs', JSON.stringify([...shown].slice(-200)));
  } catch { }
}

let current = null;
export async function route() {
  const hash = location.hash || '#/';
  const path = hash.split('?')[0];
  if (current?.cleanup) { try { current.cleanup(); } catch { } }
  current = null;
  if (!state.user) {
    const m = await import('./pages/auth.js');
    setChrome(false); return m.render($('#app'), path === '#/register' ? 'register' : 'login');
  }
  if (!state.profile?.onboarded && path !== '#/onboarding' && path !== '#/settings') { location.replace('#/onboarding'); return; }
  let page = 'dashboard', params = [];
  for (const [re, p] of ROUTES) { const m = path.match(re); if (m) { page = p; params = m.slice(1); break; } }
  if (path === '#/login' || path === '#/register') { location.replace('#/'); return; }
  try {
    const mod = await import(`./pages/${page}.js`);
    const full = page === 'onboarding' || page === 'attempt';
    let root;
    if (full) { const app = $('#app'); app.innerHTML = '<div id="page-root"></div>'; root = $('#page-root'); setChrome(false); }
    else { setChrome(true); root = shell(page); }
    current = (await mod.render(root, { params, query: parseQuery(), page })) || null;
    if (!full) $('#main')?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  } catch (e) {
    console.error(e);
    const root = $('#main') || $('#app');
    setHTML(root, html`<div class="card"><div class="notice bad">This page failed to load: ${e.message}</div><a class="btn secondary mt" href="#/">Go home</a></div>`);
  }
}

export async function refreshMe() {
  const me = await get('/auth/me');
  state.user = me.user; state.profile = me.profile; state.ai = me.ai;
  if (me.profile?.settings?.theme) applyTheme(me.profile.settings.theme);
  if (me.rollover?.missed) toast(`${me.rollover.missed} unfinished task(s) from earlier days were rescheduled across your plan.`);
  return me;
}

window.addEventListener('hashchange', route);
window.addEventListener('auth-expired', () => { state.user = null; route(); });
// Download links (data export, backups): fetched through api() so they also work in the browser-only build.
document.addEventListener('click', async e => {
  const a = e.target.closest('a[data-download]');
  if (!a) return;
  e.preventDefault();
  try {
    const res = await api(a.dataset.download, { raw: true });
    const name = (res.headers.get('Content-Disposition') || '').match(/filename="([^"]+)"/)?.[1] || 'download';
    const url = URL.createObjectURL(await res.blob());
    const link = Object.assign(document.createElement('a'), { href: url, download: name });
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  } catch (err) { toast(err.message, 'bad'); }
});
window.addEventListener('beforeunload', e => { if (window.__examActive) { e.preventDefault(); e.returnValue = ''; } });

(async function boot() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
  try { await refreshMe(); } catch (e) {
    setHTML($('#app'), html`<div class="auth-wrap"><div class="card auth-card"><h2>Can't connect</h2><p class="muted">${e.message}</p>${window.__WEB_BUILD__ ? '' : html`<p class="small">Start the app with <code>npm start</code> in the project folder, then reload.</p>`}<button class="btn" id="rl">Reload</button></div></div>`);
    $('#rl').addEventListener('click', () => location.reload()); return;
  }
  await route();
  pollNotifications(); setInterval(pollNotifications, 60000);
})();
