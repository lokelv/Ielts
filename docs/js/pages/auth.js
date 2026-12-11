import { post } from '../api.js';
import { html, setHTML, $, toast } from '../ui.js';
import { refreshMe, route } from '../app.js';

export function render(root, mode) {
  const reg = mode === 'register';
  setHTML(root, html`<div class="auth-wrap"><div class="auth-card">
    <div class="row mb" style="justify-content:center"><img src="icon.svg" width="48" height="48" alt=""><h1 style="margin:0">IELTS Coach</h1></div>
    <div class="card">
      <h2>${reg ? 'Create your account' : 'Welcome back'}</h2>
      <p class="muted small">${reg ? (window.__WEB_BUILD__ ? 'Your account and progress are saved only in this browser on this device. Nothing is uploaded.' : 'Your account and study data are stored only on this computer.') : 'Sign in to continue your study plan.'}</p>
      <form id="f" novalidate>
        ${reg ? html`<label class="field"><span>Name</span><input class="input" name="name" autocomplete="name" required maxlength="60"></label>` : ''}
        <label class="field"><span>Email</span><input class="input" name="email" type="email" autocomplete="email" required></label>
        <label class="field"><span>Password</span><input class="input" name="password" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" required minlength="8">${reg ? html`<small class="muted">At least 8 characters.</small>` : ''}</label>
        <div id="err" class="notice bad mb" hidden></div>
        <button class="btn block lg" type="submit">${reg ? 'Create account' : 'Sign in'}</button>
      </form>
      <p class="small mt" style="text-align:center">${reg ? html`Already have an account? <a href="#/login">Sign in</a>` : html`New here? <a href="#/register">Create an account</a>`}</p>
    </div>
    <p class="tiny faint mt" style="text-align:center">Independent practice app. Not affiliated with, or endorsed by, IELTS, the British Council, IDP: IELTS Australia or Cambridge University Press &amp; Assessment. Scores shown are estimates.</p>
  </div></div>`);
  $('#f').addEventListener('submit', async e => {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(e.target));
    const btn = e.target.querySelector('button'); btn.disabled = true;
    const errBox = $('#err'); errBox.hidden = true;
    try {
      await post(reg ? '/auth/register' : '/auth/login', { ...fd, tz: Intl.DateTimeFormat().resolvedOptions().timeZone });
      await refreshMe();
      location.hash = reg ? '#/onboarding' : '#/';
      route();
    } catch (er) { errBox.textContent = er.message; errBox.hidden = false; btn.disabled = false; }
  });
}
