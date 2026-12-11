// Browser replacement for server/lib/ai.js. The page talks straight to Ollama running on the
// visitor's own computer (free, private). Without it, features fall back to labelled rule-based logic.
const PREFERRED = ['qwen2.5:7b', 'qwen2.5', 'llama3.1:latest', 'llama3.1', 'llama3:latest', 'mistral', 'gemma2', 'phi3'];
export const ollamaUrl = () => (localStorage.getItem('ielts.ollamaUrl') || 'http://localhost:11434').replace(/\/$/, '');
export function setOllamaUrl(u) { if (u) localStorage.setItem('ielts.ollamaUrl', u); else localStorage.removeItem('ielts.ollamaUrl'); cache = { at: 0, status: null }; }

let cache = { at: 0, status: null };

export async function status(force = false) {
  if (!force && cache.status && Date.now() - cache.at < 30000) return cache.status;
  const url = ollamaUrl();
  let s = {
    available: false, provider: 'none', model: null, setup: true, origin: location.origin, url,
    detail: `No local AI found, so rule-based feedback is used (clearly labelled). For free AI feedback, run Ollama on this device and allow this site: set OLLAMA_ORIGINS=${location.origin} and restart Ollama.`
  };
  try {
    const r = await fetch(`${url}/api/tags`, { signal: AbortSignal.timeout(2500) });
    const j = await r.json();
    const names = (j.models || []).map(m => m.name);
    const model = PREFERRED.find(p => names.includes(p)) || names.find(n => !/embed/i.test(n));
    if (model) s = { available: true, provider: 'ollama', model, url, detail: `Ollama (${model}) running on this device — free, private, no credits.` };
    else s = { ...s, detail: 'Ollama is reachable but has no chat model. Run: ollama pull qwen2.5:7b' };
  } catch { /* not running, or this site is not in OLLAMA_ORIGINS */ }
  cache = { at: Date.now(), status: s };
  return s;
}

function unavailable() { return Object.assign(new Error('AI unavailable'), { code: 'AI_UNAVAILABLE' }); }

export async function complete({ system, messages, json = false, timeoutMs = 180000, temperature = 0.4 }) {
  const s = await status();
  if (!s.available) throw unavailable();
  const r = await fetch(`${s.url}/api/chat`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(timeoutMs),
    body: JSON.stringify({ model: s.model, stream: false, format: json ? 'json' : undefined, options: { temperature, num_ctx: 8192 }, messages: [{ role: 'system', content: system }, ...messages] })
  });
  if (!r.ok) throw new Error(`Ollama error ${r.status}`);
  return (await r.json()).message?.content || '';
}

export function parseJSON(text) {
  const t = text.replace(/```(json)?/g, '').trim();
  try { return JSON.parse(t); } catch { }
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a >= 0 && b > a) return JSON.parse(t.slice(a, b + 1));
  throw new Error('AI returned invalid JSON');
}

export async function completeJSON(opts, validate) {
  let lastErr;
  for (let i = 0; i < 2; i++) {
    try {
      const out = parseJSON(await complete({ ...opts, json: true }));
      if (!validate || validate(out)) return out;
      lastErr = new Error('AI response failed validation');
    } catch (e) { if (e.code === 'AI_UNAVAILABLE') throw e; lastErr = e; }
  }
  throw lastErr;
}

export async function stream({ system, messages, onToken, timeoutMs = 180000 }) {
  const s = await status();
  if (!s.available) throw unavailable();
  const r = await fetch(`${s.url}/api/chat`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(timeoutMs),
    body: JSON.stringify({ model: s.model, stream: true, options: { temperature: 0.5, num_ctx: 8192 }, messages: [{ role: 'system', content: system }, ...messages] })
  });
  if (!r.ok) throw new Error(`Ollama error ${r.status}`);
  const reader = r.body.getReader(), dec = new TextDecoder(); let buf = '', full = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line) continue;
      try { const t = JSON.parse(line).message?.content || ''; if (t) { full += t; onToken(t); } } catch { }
    }
  }
  return full;
}
