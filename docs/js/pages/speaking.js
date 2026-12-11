import { get, post } from '../api.js';
import { html, setHTML, fresh, icon, toast, loading, errorBox, fmtBand, fmtDate } from '../ui.js';
import { navigate, state } from '../app.js';
import { openCustomPractice } from './custom-practice.js';
import { micSupported, sttSupported, ttsSupported, micPermission } from '../speech.js';

export async function render(root) {
  root = fresh(root); loading(root);
  let c, lessons;
  try { [c, lessons] = await Promise.all([get('/practice/catalog'), get('/lessons')]); } catch (e) { return errorBox(root, e, () => render(root)); }
  const perm = await micPermission();
  const hist = c.history.filter(h => h.skill === 'speaking');
  const insecure = !window.isSecureContext;
  setHTML(root, html`<h1>Speaking</h1>
    <p class="muted">A virtual examiner asks the questions out loud. Your answer is recorded, transcribed by your browser and analysed for fluency, pauses, fillers, vocabulary and grammar. ${state.ai?.available ? `Feedback also uses ${state.ai.model} on this device.` : 'Without the local AI, feedback is rule-based.'}</p>
    <div class="card mb row between"><div><h2>Custom practice</h2><p class="muted">Paste text or upload screenshots to start a timed speaking practice.</p></div><button class="btn" id="custom-practice-open">Use my questions</button></div>
    <div class="card mb"><h3>Your device</h3><div class="row">
      <span class="chip ${micSupported() ? (perm === 'denied' ? 'bad' : 'ok') : 'bad'}">Microphone: ${!micSupported() ? 'unavailable' : perm === 'denied' ? 'blocked' : perm === 'granted' ? 'allowed' : 'will ask'}</span>
      <span class="chip ${sttSupported() ? 'ok' : 'warn'}">Speech-to-text: ${sttSupported() ? 'available' : 'not supported'}</span>
      <span class="chip ${ttsSupported() ? 'ok' : 'warn'}">Examiner voice: ${ttsSupported() ? 'available' : 'not supported'}</span></div>
      ${insecure ? html`<div class="notice warn mt small">This page isn't on a secure (https) address, so browsers block the microphone. On this computer use <strong>http://localhost:3000</strong>; on a phone use the https address shown when the server starts (see README).</div>` : ''}
      ${perm === 'denied' ? html`<div class="notice warn mt small">The microphone is blocked for this site. Allow it in your browser's site settings (padlock icon in the address bar), or type your answers instead.</div>` : ''}
      <p class="tiny muted mt" style="margin-bottom:0">Privacy: recordings stay in this browser tab for playback and are never uploaded or saved. Only the text transcript and timing figures are stored, on this device. Chrome and Edge send audio to their own speech service to produce the transcript; Safari may process it on the device.</p></div>
    <div class="grid g4 mb">
      ${[['1', 'Part 1', 'Questions about familiar topics', '4–5 min'], ['2', 'Part 2', 'Cue card: 1 min preparation, 1–2 min talk', '4 min'], ['3', 'Part 3', 'Discussion of abstract ideas', '4–5 min'], ['full', 'Full test', 'Parts 1, 2 and 3 in sequence', '11–14 min']].map(([p, t, d, m]) => html`<div class="card"><h3>${t}</h3><p class="small muted">${d} · ${m}</p><button class="btn block ${p === 'full' ? '' : 'secondary'}" data-part="${p}">Start</button></div>`)}
    </div>
    <div class="grid g2">
      <div class="card"><h2>Lessons</h2>${lessons.filter(l => l.skill === 'speaking').map(l => html`<a class="task" style="text-decoration:none;color:inherit" href="#/lesson/${l.id}"><div class="ticon">${icon('lesson')}</div><div class="tmain"><div class="ttitle">${l.title}</div><div class="small muted">${l.minutes} min</div></div>${l.done ? html`<span class="chip ok">Done</span>` : ''}</a>`)}
        <h3 class="mt">Cue card topics</h3><div class="row">${c.speaking.cards.map(x => html`<span class="chip">${x.topic}</span>`)}</div></div>
      <div class="card"><h2>History</h2>${hist.length ? html`<table><tbody>${hist.slice(0, 15).map(h => html`<tr><td><a href="#/attempt/${h.id}">${h.title}</a></td><td>${h.status === 'grading' ? html`<span class="chip info">evaluating</span>` : html`<strong>${fmtBand(h.band)}</strong>`}</td><td class="small muted">${fmtDate(h.at)}</td></tr>`)}</tbody></table>` : html`<div class="empty small">No speaking practice yet.</div>`}</div>
    </div>`);
  root.querySelector('#custom-practice-open').onclick = () => openCustomPractice('speaking');
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-part]'); if (!b) return;
    b.disabled = true;
    try { const r = await post('/practice/start', { skill: 'speaking', part: b.dataset.part, mode: b.dataset.part === 'full' ? 'exam' : 'learning' }); navigate(`#/attempt/${r.attempt.id}`); }
    catch (er) { toast(er.message, 'bad'); b.disabled = false; }
  });
}
