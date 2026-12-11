// Runs the app's API inside the browser: the same route handlers the Node server uses,
// answering the page's requests with ordinary Response objects. No network server involved.
import { get, run, flush, exportFile, importFile, saveError } from '../server/db.js';
import { routes, resumeGrading } from '../server/api.js';
import { setOllamaUrl } from '../server/lib/ai.js';

const SID = 'ielts.sid';

const table = Object.entries(routes).map(([key, handler]) => {
  const [method, pattern] = key.split(' ');
  const names = [];
  const re = new RegExp('^' + pattern.replace(/:([a-zA-Z]+)/g, (_, n) => { names.push(n); return '([^/]+)'; }) + '$');
  return { method, re, names, handler, pattern };
});

function sessionUser() {
  const tok = localStorage.getItem(SID);
  if (!tok) return null;
  const s = get('SELECT s.user_id, s.expires_at, u.email, u.name FROM sessions s JOIN users u ON u.id=s.user_id WHERE token_hash=?', tok);
  if (!s || s.expires_at < Date.now()) return null;
  return { id: s.user_id, email: s.email, name: s.name };
}

const json = (status, body, headers = {}) => new Response(typeof body === 'string' ? body : JSON.stringify(body), {
  status, headers: { 'Content-Type': typeof body === 'string' ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8', ...headers }
});

// Extra routes that only exist in the browser build.
const extra = {
  'GET /api/web/backup': () => new Response(exportFile(), { headers: { 'Content-Type': 'application/x-sqlite3', 'Content-Disposition': `attachment; filename="ielts-coach-backup-${new Date().toISOString().slice(0, 10)}.db"` } }),
  'POST /api/web/restore': async (body) => { await importFile(Uint8Array.from(atob(body.data || ''), c => c.charCodeAt(0))); localStorage.removeItem(SID); return json(200, { ok: true }); },
  'POST /api/web/ollama-url': async (body) => { setOllamaUrl(String(body.url || '').trim()); return json(200, { ok: true }); }
};

export async function localFetch(input, opts = {}) {
  const url = new URL(typeof input === 'string' ? input : input.url, location.href);
  const method = (opts.method || 'GET').toUpperCase();
  const path = url.pathname.slice(url.pathname.indexOf('/api/'));
  let body = {};
  if (opts.body) { try { body = JSON.parse(opts.body); } catch { return json(400, { error: 'Invalid JSON' }); } }

  const ex = extra[`${method} ${path}`];
  if (ex) { try { return await ex(body); } catch (e) { return json(e.status || 500, { error: e.message }); } }

  const route = table.find(r => r.method === method && r.re.test(path));
  if (!route) return json(404, { error: 'Not found' });
  const m = path.match(route.re);
  const params = Object.fromEntries(route.names.map((n, i) => [n, decodeURIComponent(m[i + 1])]));

  return new Promise(resolve => {
    let streamCtl = null, done = false;
    const finish = r => { if (!done) { done = true; resolve(r); } };
    // Minimal stand-in for Node's response object, used by the streaming tutor route.
    const res = {
      get headersSent() { return done; },
      writeHead(status, headers) { finish(new Response(new ReadableStream({ start(c) { streamCtl = c; } }), { status, headers })); },
      write(t) { streamCtl?.enqueue(new TextEncoder().encode(t)); },
      end(t) { if (t) this.write(t); try { streamCtl?.close(); } catch { } }
    };
    const ctx = {
      res, params, body, query: Object.fromEntries(url.searchParams), user: sessionUser(), secure: true, ip: 'local',
      setSession(userId) {
        const tok = [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, '0')).join('');
        run('INSERT INTO sessions (token_hash,user_id,expires_at) VALUES (?,?,?)', tok, userId, Date.now() + 365 * 86400000);
        localStorage.setItem(SID, tok);
      },
      clearSession() { const tok = localStorage.getItem(SID); if (tok) run('DELETE FROM sessions WHERE token_hash=?', tok); localStorage.removeItem(SID); },
      send: (status, b, headers) => finish(json(status, b, headers))
    };
    (async () => {
      try {
        if (!route.pattern.startsWith('/api/auth/') && route.pattern !== '/api/ai/status' && !ctx.user) return finish(json(401, { error: 'Please sign in' }));
        const out = await route.handler(ctx);
        if (out !== undefined) finish(json(200, out));
        else finish(json(200, {}));
      } catch (e) {
        if (!e.status || e.status >= 500) console.error(`[${method} ${path}]`, e);
        if (!done) finish(json(e.status || 500, { error: e.status ? e.message : 'Something went wrong. Your progress is saved — please try again.' }));
        else res.end();
      }
      if (saveError.message) console.warn('Could not save to browser storage:', saveError.message);
    })();
  });
}

run('DELETE FROM sessions WHERE expires_at<?', Date.now());
resumeGrading();
export { flush };
