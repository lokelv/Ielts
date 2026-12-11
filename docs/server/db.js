// Browser replacement for server/db.js: SQLite (sql.js / WebAssembly) kept in memory and
// saved to this browser's IndexedDB after every change. Same all/get/run/tx API as the Node version.
import { SCHEMA } from './schema.js';

const IDB_NAME = 'ielts-coach', STORE = 'files', KEY = 'db';

function idb() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(IDB_NAME, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
async function idbGet() {
  const d = await idb();
  return new Promise((resolve, reject) => { const q = d.transaction(STORE).objectStore(STORE).get(KEY); q.onsuccess = () => resolve(q.result || null); q.onerror = () => reject(q.error); });
}
async function idbPut(bytes) {
  const d = await idb();
  return new Promise((resolve, reject) => { const t = d.transaction(STORE, 'readwrite'); t.objectStore(STORE).put(bytes, KEY); t.oncomplete = () => resolve(); t.onerror = () => reject(t.error); });
}

const SQL = await globalThis.initSqlJs({ locateFile: f => new URL(`../web/vendor/${f}`, import.meta.url).href });
const saved = await idbGet();
export let db = new SQL.Database(saved ? new Uint8Array(saved) : undefined);
const pragmas = () => db.exec('PRAGMA foreign_keys = ON;');
pragmas();
db.exec(SCHEMA);

// ---- persistence: debounce writes, flush when the page is hidden or closed
let dirty = false, timer = null, inTx = 0;
export const saveError = { message: null };
export async function flush() {
  if (!dirty) return;
  dirty = false; clearTimeout(timer); timer = null;
  try { await idbPut(db.export()); saveError.message = null; }
  catch (e) { dirty = true; saveError.message = e.message; console.error('Saving failed', e); }
  pragmas(); // export() reopens the database, which resets pragmas
}
function changed() { dirty = true; if (!inTx && !timer) timer = setTimeout(flush, 400); }
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
addEventListener('pagehide', () => { flush(); });

// ---- query helpers (same shape as node:sqlite)
const norm = p => p.map(v => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
export const J = (s, d = null) => { if (s == null) return d; try { return JSON.parse(s); } catch { return d; } };
export function all(sql, ...p) {
  const st = db.prepare(sql);
  try { st.bind(norm(p)); const rows = []; while (st.step()) rows.push(st.getAsObject()); return rows; }
  finally { st.free(); }
}
export function get(sql, ...p) { return all(sql, ...p)[0]; }
export function run(sql, ...p) {
  db.run(sql, norm(p));
  const changes = db.getRowsModified();
  const lastInsertRowid = db.exec('SELECT last_insert_rowid()')[0]?.values[0][0] ?? 0;
  changed();
  return { changes, lastInsertRowid };
}
export function tx(fn) {
  db.exec('BEGIN'); inTx++;
  try { const r = fn(); db.exec('COMMIT'); return r; }
  catch (e) { db.exec('ROLLBACK'); throw e; }
  finally { inTx--; changed(); }
}

// ---- whole-database backup / restore (browser storage can be cleared, so offer a file backup)
export function exportFile() { return db.export(); }
export async function importFile(bytes) {
  const test = new SQL.Database(new Uint8Array(bytes));
  try { test.exec('SELECT count(*) FROM users'); } catch { test.close(); throw Object.assign(new Error('That file is not an IELTS Coach backup.'), { status: 400 }); }
  test.close();
  db.close();
  db = new SQL.Database(new Uint8Array(bytes)); pragmas(); db.exec(SCHEMA);
  dirty = true; await flush();
}
