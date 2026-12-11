// IELTS Coach — local server. Zero npm dependencies: Node's http/https, node:sqlite, crypto.
import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { get, run } from './db.js';
import { routes, resumeGrading } from './api.js';
import * as ai from './lib/ai.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = path.join(root, 'public');
const PORT = +process.env.PORT || 3000;
const HTTPS_PORT = +process.env.HTTPS_PORT || 3443;
const HOST = process.env.HOST || '0.0.0.0';
const MIME = { '.webp': 'image/webp', '.woff2': 'font/woff2', '.wav': 'audio/wav', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon', '.txt': 'text/plain' };

const SECURITY_HEADERS = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; frame-ancestors 'none'; frame-src https://www.youtube-nocookie.com; base-uri 'self'; form-action 'self'",
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'microphone=(self), camera=(), geolocation=()'
};

// ---- compile route table: "METHOD /api/path/:param"
const table = Object.entries(routes).map(([key, handler]) => {
  const [method, pattern] = key.split(' ');
  const names = [];
  const re = new RegExp('^' + pattern.replace(/:([a-zA-Z]+)/g, (_, n) => { names.push(n); return '([^/]+)'; }) + '$');
  return { method, re, names, handler, pattern };
});

const sha = s => crypto.createHash('sha256').update(s).digest('hex');
function parseCookies(h = '') { return Object.fromEntries(h.split(';').map(c => c.trim().split('=')).filter(p => p[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))])); }

function sessionUser(req) {
  const tok = parseCookies(req.headers.cookie).sid;
  if (!tok) return null;
  const s = get('SELECT s.user_id, s.expires_at, u.email, u.name FROM sessions s JOIN users u ON u.id=s.user_id WHERE token_hash=?', sha(tok));
  if (!s || s.expires_at < Date.now()) return null;
  return { id: s.user_id, email: s.email, name: s.name };
}

function readBody(req, limit = 3 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(Object.assign(new Error('Request too large'), { status: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { const raw = Buffer.concat(chunks).toString('utf8'); if (!raw) return resolve({}); try { resolve(JSON.parse(raw)); } catch { reject(Object.assign(new Error('Invalid JSON'), { status: 400 })); } });
    req.on('error', reject);
  });
}

function send(res, status, body, headers = {}) {
  const isStr = typeof body === 'string' || Buffer.isBuffer(body);
  res.writeHead(status, { ...SECURITY_HEADERS, 'Cache-Control': 'no-store', 'Content-Type': isStr ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8', ...headers });
  res.end(isStr ? body : JSON.stringify(body));
}

function serveStatic(req, res, pathname) {
  let p = decodeURIComponent(pathname);
  if (p === '/' || !path.extname(p)) p = '/index.html';
  const file = path.normalize(path.join(PUBLIC, p));
  if (!file.startsWith(PUBLIC)) return send(res, 403, 'Forbidden');
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, 'Not found');
    // Revalidate on every load (cheap on a local network) so updated files show up immediately.
    const etag = `W/"${st.size.toString(16)}-${Math.floor(st.mtimeMs).toString(16)}"`;
    const headers = { ...SECURITY_HEADERS, 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache', ETag: etag };
    if (file === path.join(PUBLIC, 'vendor', 'ocr', 'worker.min.js')) {
      headers['Content-Security-Policy'] = SECURITY_HEADERS['Content-Security-Policy']
        .replace("script-src 'self'", "script-src 'self' 'wasm-unsafe-eval'");
    }
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, headers); return res.end(); }
    fs.readFile(file, (err2, data) => {
      if (err2) return send(res, 404, 'Not found');
      res.writeHead(200, headers);
      res.end(data);
    });
  });
}

async function handler(req, res) {
  const url = new URL(req.url, 'http://local');
  if (!url.pathname.startsWith('/api/')) return serveStatic(req, res, url.pathname);
  const route = table.find(r => r.method === req.method && r.re.test(url.pathname));
  if (!route) return send(res, 404, { error: 'Not found' });
  // CSRF protection for state-changing requests: require our custom header (cannot be set cross-site without CORS).
  if (req.method !== 'GET' && req.headers['x-requested-with'] !== 'ielts-coach') return send(res, 403, { error: 'Missing request header' });
  const m = url.pathname.match(route.re);
  const params = Object.fromEntries(route.names.map((n, i) => [n, decodeURIComponent(m[i + 1])]));
  const ctx = {
    req, res, params, query: Object.fromEntries(url.searchParams), user: sessionUser(req),
    secure: !!req.socket.encrypted, ip: req.socket.remoteAddress,
    setSession(userId) {
      const tok = crypto.randomBytes(32).toString('base64url');
      const exp = Date.now() + 30 * 86400000;
      run('INSERT INTO sessions (token_hash,user_id,expires_at) VALUES (?,?,?)', sha(tok), userId, exp);
      res.setHeader('Set-Cookie', `sid=${tok}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${30 * 86400}${req.socket.encrypted ? '; Secure' : ''}`);
    },
    clearSession() {
      const tok = parseCookies(req.headers.cookie).sid;
      if (tok) run('DELETE FROM sessions WHERE token_hash=?', sha(tok));
      res.setHeader('Set-Cookie', 'sid=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0');
    },
    send: (status, body, headers) => send(res, status, body, headers)
  };
  try {
    ctx.body = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) ? await readBody(req) : {};
    if (!route.pattern.startsWith('/api/auth/') && route.pattern !== '/api/ai/status' && !ctx.user) return send(res, 401, { error: 'Please sign in' });
    const out = await route.handler(ctx);
    if (!res.headersSent && out !== undefined) send(res, 200, out);
  } catch (e) {
    if (!e.status || e.status >= 500) console.error(`[${req.method} ${url.pathname}]`, e);
    if (!res.headersSent) send(res, e.status || 500, { error: e.status ? e.message : 'Something went wrong on the server. Your progress is saved — please try again.' });
    else res.end();
  }
}

run('DELETE FROM sessions WHERE expires_at<?', Date.now());
http.createServer(handler).listen(PORT, HOST, () => banner());
const pfx = path.join(root, 'certs', 'cert.pfx');
let httpsOn = false;
if (fs.existsSync(pfx)) {
  try { https.createServer({ pfx: fs.readFileSync(pfx), passphrase: process.env.CERT_PASS || 'ielts-local' }, handler).listen(HTTPS_PORT, HOST); httpsOn = true; }
  catch (e) { console.warn('HTTPS certificate could not be loaded:', e.message); }
}
resumeGrading();

async function banner() {
  const lan = Object.values(os.networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal).map(i => i.address);
  const st = await ai.status(true);
  console.log('\n  IELTS Coach is running (everything stays on this computer)\n');
  console.log(`  On this PC:     http://localhost:${PORT}`);
  for (const ip of lan) console.log(`  On your phone:  http://${ip}:${PORT}${httpsOn ? `   (microphone needs https://${ip}:${HTTPS_PORT})` : ''}`);
  if (!httpsOn && lan.length) console.log('  Tip: run "npm run cert" once to enable HTTPS so the phone microphone works.');
  console.log(`\n  AI: ${st.detail.replace(/[—–]/g, '-')}\n`); // plain dashes: older Windows consoles garble em dashes
}
