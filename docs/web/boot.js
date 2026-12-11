// Entry point of the browser-only build: start the in-browser API, then the normal app.
window.__WEB_BUILD__ = true;

function fatal(msg) {
  document.getElementById('app').innerHTML = `<div class="auth-wrap"><div class="card auth-card"><h1>IELTS Coach can't start</h1><p class="muted">${msg}</p></div></div>`;
}

// Only one tab may own the database at a time, or tabs would overwrite each other's progress.
const chan = 'BroadcastChannel' in window ? new BroadcastChannel('ielts-coach') : null;
let active = true;
chan?.postMessage('hello');

try {
  if (typeof initSqlJs !== 'function') throw new Error('The database component did not load. Check your connection and reload the page.');
  if (!('indexedDB' in window)) throw new Error('This browser does not allow websites to store data (private browsing can cause this).');
  const server = await import('./local-server.js');
  window.__localFetch = server.localFetch;
  chan?.addEventListener('message', async e => {
    if (e.data !== 'hello' || !active) return;
    active = false;
    await server.flush();
    window.__localFetch = async () => new Response(JSON.stringify({ error: 'IELTS Coach is open in another tab. Reload this tab to use it here.' }), { status: 409, headers: { 'Content-Type': 'application/json' } });
    document.body.insertAdjacentHTML('beforeend', `<div class="modal-backdrop" style="z-index:9999"><div class="modal" role="alertdialog" aria-modal="true"><h2>Opened in another tab</h2><p class="muted">To keep your progress safe, IELTS Coach runs in one tab at a time.</p><div class="row" style="justify-content:flex-end"><button class="btn" id="takeover">Use it here</button></div></div></div>`);
    document.getElementById('takeover').addEventListener('click', () => location.reload());
  });
  navigator.storage?.persist?.().catch(() => { });
  await import('../js/app.js');
} catch (e) {
  console.error(e);
  fatal(e.message || 'Unknown error');
}
