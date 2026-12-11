import { get, api, del } from '../api.js';
import { html, setHTML, $, fresh, icon, toast, loading, errorBox, confirmDialog } from '../ui.js';
import { state } from '../app.js';

const CHIPS = ['Explain my last writing feedback', 'Give me 5 practice questions on my weakest area', 'How do I answer True/False/Not Given?', 'Check this sentence for me:', 'Explain it more simply', 'Help me plan a Task 2 essay', 'Teach me 5 words about the environment'];

export async function render(root, { query }) {
  root = fresh(root); loading(root);
  let h;
  try { h = await get('/tutor/history'); } catch (e) { return errorBox(root, e, () => render(root, { query })); }
  const ctx = query.from === 'page' ? sessionStorage.getItem('tutorContext') : null;
  let ctxText = ctx;
  const msgs = h.messages;
  const blocked = h.locked ? 'The AI tutor is paused while a mock test is in progress, as it would be in a real exam.' : !h.ai.available ? null : null;
  setHTML(root, html`<div class="row between mb"><h1 style="margin:0">AI Tutor</h1><button class="btn ghost sm" id="clear">Clear conversation</button></div>
    ${h.locked ? html`<div class="notice warn mb">${blocked} <a href="#/mocks">Go to the mock test</a></div>` : ''}
    ${!h.ai.available ? html`<div class="notice warn mb"><strong>The local AI isn't running.</strong> The tutor uses a free AI model on your own computer (Ollama), so there are no usage costs. ${h.ai.detail || ''}<div class="small mt">Start the Ollama app, then reload this page. See Settings → AI for setup.</div></div>` : html`<p class="small muted">Running on ${h.ai.model} on this device — no internet or credits needed. It knows your targets, estimates and recent mistakes. AI answers can be wrong; check important points.</p>`}
    ${ctxText ? html`<div class="notice mb small" id="ctxnote">The tutor will see the page you came from. <button class="btn ghost sm" id="noctx">Don't include it</button></div>` : ''}
    <div class="chat card" style="padding:12px">
      <div class="chat-log" id="log" role="log" aria-live="polite">${msgs.length ? msgs.map(m => html`<div class="msg ${m.role}">${m.content}</div>`) : html`<div class="empty small">Ask anything about IELTS: strategies, grammar, vocabulary, your feedback, or for extra practice.</div>`}</div>
      <div class="chips" id="chips">${CHIPS.map(c => html`<button data-chip="${c}">${c}</button>`)}</div>
      <form class="chat-input" id="f"><textarea class="input" id="m" rows="2" placeholder="Type your question…" ${h.locked || !h.ai.available ? 'disabled' : ''} aria-label="Message"></textarea><button class="btn" id="send" ${h.locked || !h.ai.available ? 'disabled' : ''}>Send</button></form>
    </div>`);
  const log = $('#log', root); log.scrollTop = log.scrollHeight;
  const ta = $('#m', root);
  $('#noctx', root)?.addEventListener('click', () => { ctxText = null; $('#ctxnote', root).remove(); });
  root.addEventListener('click', e => { const c = e.target.closest('[data-chip]'); if (c) { ta.value = c.dataset.chip + (c.dataset.chip.endsWith(':') ? ' ' : ''); ta.focus(); } });
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#f', root).requestSubmit(); } });
  $('#clear', root).addEventListener('click', async () => { if (await confirmDialog('Delete the whole tutor conversation from this device?', { ok: 'Delete', danger: true })) { await del('/tutor/history'); render(root, { query: {} }); } });
  let busy = false;
  $('#f', root).addEventListener('submit', async e => {
    e.preventDefault(); const text = ta.value.trim(); if (!text || busy) return;
    busy = true; $('#send', root).disabled = true; ta.value = '';
    if (log.querySelector('.empty')) log.innerHTML = '';
    const u = document.createElement('div'); u.className = 'msg user'; u.textContent = text; log.appendChild(u);
    const a = document.createElement('div'); a.className = 'msg assistant'; a.innerHTML = '<span class="spinner sm"></span> Thinking…'; log.appendChild(a); log.scrollTop = log.scrollHeight;
    try {
      const res = await api('/tutor', { method: 'POST', body: { message: text, context: ctxText || undefined }, raw: true });
      ctxText = null; $('#ctxnote', root)?.remove();
      const reader = res.body.getReader(); const dec = new TextDecoder(); let full = '';
      for (;;) { const { done, value } = await reader.read(); if (done) break; full += dec.decode(value, { stream: true }); a.textContent = full; log.scrollTop = log.scrollHeight; }
      if (!full) a.textContent = '(No response — the local model may still be loading. Try again in a moment.)';
    } catch (er) { a.textContent = er.message; a.style.borderColor = 'var(--bad)'; }
    busy = false; $('#send', root).disabled = false; ta.focus();
  });
}
