// Builds the browser-only version into docs/ (ready for GitHub Pages or any static host).
// The app's server code is reused as-is; three Node-only modules are swapped for browser versions.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'docs');
const p = (...a) => path.join(root, ...a);
const copy = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); };
const copyDir = (from, to, skip = []) => {
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    if (skip.includes(e.name)) continue;
    const a = path.join(from, e.name), b = path.join(to, e.name);
    e.isDirectory() ? copyDir(a, b) : copy(a, b);
  }
};

fs.rmSync(out, { recursive: true, force: true });

// 1. The web app itself
copyDir(p('public'), out);

// 2. Server logic that runs in the browser
copy(p('server/api.js'), path.join(out, 'server/api.js'));
copy(p('server/schema.js'), path.join(out, 'server/schema.js'));
copyDir(p('server/content'), path.join(out, 'server/content'));
copyDir(p('server/lib'), path.join(out, 'server/lib'), ['ai.js', 'password.js']);

// 3. Browser replacements for the Node-only pieces
copy(p('web/db.js'), path.join(out, 'server/db.js'));
copy(p('web/ai.js'), path.join(out, 'server/lib/ai.js'));
copy(p('web/password.js'), path.join(out, 'server/lib/password.js'));
copy(p('web/boot.js'), path.join(out, 'web/boot.js'));
copy(p('web/local-server.js'), path.join(out, 'web/local-server.js'));
copyDir(p('web/vendor'), path.join(out, 'web/vendor'));

// 4. index.html: security policy for a static host, the SQLite engine, and the web entry point
const CSP = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' https://api.dictionaryapi.dev http://localhost:11434 http://127.0.0.1:11434; worker-src 'self'; frame-src https://www.youtube-nocookie.com; base-uri 'self'; form-action 'self'";
let index = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
const entry = '<script type="module" src="js/app.js"></script>';
if (!index.includes(entry)) throw new Error('index.html entry script not found');
index = index
  .replace('<meta charset="utf-8">', `<meta charset="utf-8">\n  <meta http-equiv="Content-Security-Policy" content="${CSP}">\n  <meta name="referrer" content="no-referrer">`)
  .replace('runs on your own computer', 'runs in your browser')
  .replace(entry, '<script src="web/vendor/sql-wasm.js"></script>\n  <script type="module" src="web/boot.js"></script>');
fs.writeFileSync(path.join(out, 'index.html'), index);
fs.writeFileSync(path.join(out, '.nojekyll'), '');

// 5. Safety check: nothing Node-only may reach the browser build
const bad = [];
const scan = dir => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const f = path.join(dir, e.name); if (e.isDirectory()) scan(f); else if (f.endsWith('.js') && !f.includes('vendor') && /from\s+['"]node:|require\(['"]node:|process\.env/.test(fs.readFileSync(f, 'utf8'))) bad.push(path.relative(out, f)); } };
scan(out);
if (bad.length) { console.error('Node-only code found in the web build:', bad); process.exit(1); }

let files = 0, bytes = 0;
const count = dir => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const f = path.join(dir, e.name); e.isDirectory() ? count(f) : (files++, bytes += fs.statSync(f).size); } };
count(out);
console.log(`Web build ready in docs/ — ${files} files, ${(bytes / 1024).toFixed(0)} KB`);
