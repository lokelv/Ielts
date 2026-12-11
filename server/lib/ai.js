// Local AI adapter. No paid API keys: talks to a local Ollama server, or optionally to the
// Claude Code CLI already installed on this computer (uses your existing Claude Code login).
// If neither is reachable every feature falls back to rule-based logic that is labelled as such.
import { spawn, spawnSync } from 'node:child_process';

const OLLAMA_URL = (process.env.OLLAMA_URL || 'http://127.0.0.1:11434').replace(/\/$/, '');
const PREFERRED = (process.env.OLLAMA_MODEL ? [process.env.OLLAMA_MODEL] : []).concat(['qwen2.5:7b', 'qwen2.5', 'llama3.1:latest', 'llama3.1', 'llama3:latest', 'mistral', 'gemma2', 'phi3']);
const PROVIDER = (process.env.AI_PROVIDER || 'auto').toLowerCase(); // auto|ollama|claude-cli|none

let cache = { at: 0, status: null };

function claudeCliPath() {
  if (process.env.CLAUDE_CLI) return process.env.CLAUDE_CLI;
  const r = spawnSync(process.platform === 'win32' ? 'where' : 'which', ['claude'], { encoding: 'utf8' });
  return r.status === 0 ? r.stdout.split(/\r?\n/)[0].trim() : null;
}

export async function status(force = false) {
  if (!force && cache.status && Date.now() - cache.at < 30000) return cache.status;
  let s = { available: false, provider: 'none', model: null, detail: 'No local AI found. Rule-based feedback is used (clearly labelled).' };
  if (PROVIDER === 'none') s.detail = 'AI disabled by configuration (AI_PROVIDER=none).';
  if (PROVIDER === 'auto' || PROVIDER === 'ollama') {
    try {
      const r = await fetch(`${OLLAMA_URL}/api/tags`, { signal: AbortSignal.timeout(2500) });
      const j = await r.json();
      const names = (j.models || []).map(m => m.name);
      const model = PREFERRED.find(p => names.includes(p)) || names.find(n => !/embed/i.test(n));
      if (model) s = { available: true, provider: 'ollama', model, detail: `Ollama (${model}) running locally — free, private, no credits.` };
      else s.detail = 'Ollama is running but has no chat model. Run: ollama pull qwen2.5:7b';
    } catch { if (PROVIDER === 'ollama') s.detail = 'Ollama not reachable at ' + OLLAMA_URL + '. Start the Ollama app.'; }
  }
  if (!s.available && (PROVIDER === 'claude-cli' || (PROVIDER === 'auto' && process.env.CLAUDE_CLI))) {
    const p = claudeCliPath();
    if (p) s = { available: true, provider: 'claude-cli', model: 'Claude Code CLI', path: p, detail: 'Claude Code CLI on this computer (uses your Claude Code login).' };
  }
  cache = { at: Date.now(), status: s };
  return s;
}

function toPrompt(system, messages) {
  return `${system}\n\n` + messages.map(m => `${m.role === 'assistant' ? 'Assistant' : 'User'}: ${m.content}`).join('\n\n') + '\n\nAssistant:';
}

function runClaude(path, prompt, timeoutMs) {
  return new Promise((resolve, reject) => {
    const child = spawn(path, ['-p', '--output-format', 'text'], { shell: process.platform === 'win32', windowsHide: true });
    let out = '', err = '';
    const t = setTimeout(() => { child.kill(); reject(new Error('AI timed out')); }, timeoutMs);
    child.stdout.on('data', d => out += d); child.stderr.on('data', d => err += d);
    child.on('close', code => { clearTimeout(t); code === 0 ? resolve(out.trim()) : reject(new Error(err || 'Claude CLI failed')); });
    child.stdin.end(prompt);
  });
}

export async function complete({ system, messages, json = false, timeoutMs = 180000, temperature = 0.4 }) {
  const s = await status();
  if (!s.available) throw Object.assign(new Error('AI unavailable'), { code: 'AI_UNAVAILABLE' });
  if (s.provider === 'claude-cli') return runClaude(s.path, toPrompt(system + (json ? '\nRespond with ONLY valid JSON, no prose, no code fences.' : ''), messages), timeoutMs);
  const r = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(timeoutMs),
    body: JSON.stringify({ model: s.model, stream: false, format: json ? 'json' : undefined, options: { temperature, num_ctx: 8192 }, messages: [{ role: 'system', content: system }, ...messages] })
  });
  if (!r.ok) throw new Error(`Ollama error ${r.status}`);
  const j = await r.json();
  return j.message?.content || '';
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

// Streams tokens to onToken; resolves with the full text.
export async function stream({ system, messages, onToken, timeoutMs = 180000 }) {
  const s = await status();
  if (!s.available) throw Object.assign(new Error('AI unavailable'), { code: 'AI_UNAVAILABLE' });
  if (s.provider === 'claude-cli') { const t = await runClaude(s.path, toPrompt(system, messages), timeoutMs); onToken(t); return t; }
  const r = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(timeoutMs),
    body: JSON.stringify({ model: s.model, stream: true, options: { temperature: 0.5, num_ctx: 8192 }, messages: [{ role: 'system', content: system }, ...messages] })
  });
  if (!r.ok) throw new Error(`Ollama error ${r.status}`);
  const dec = new TextDecoder(); let buf = '', full = '';
  for await (const chunk of r.body) {
    buf += dec.decode(chunk, { stream: true });
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line) continue;
      try { const j = JSON.parse(line); const t = j.message?.content || ''; if (t) { full += t; onToken(t); } } catch { }
    }
  }
  return full;
}
