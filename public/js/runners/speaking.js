// Speaking: virtual examiner, recording, transcription, feedback.
import { post } from '../api.js';
import { html, setHTML, $, icon, toast, fmtBand, sampleTag } from '../ui.js';
import { speak, stopSpeaking, loadVoices, Recorder, sttSupported, micSupported, ttsSupported } from '../speech.js';
import { navigate, state } from '../app.js';

// recordings stay in this browser tab only (never uploaded)
const AUDIO = window.__speakingAudio = window.__speakingAudio || {};

function buildSteps(sp) {
  const E = sp.examiner; const steps = [];
  const q = (part, text, max) => steps.push({ type: 'q', part, text, max });
  if (sp.part === 'full') {
    q(1, E.intro, 30); steps.push({ type: 'say', text: E.part1Intro });
    sp.part1.forEach(x => q(1, x, 45));
    steps.push({ type: 'say', text: E.part2Intro }); steps.push({ type: 'card' }); q(2, sp.card.card, 120); steps.push({ type: 'say', text: E.part2End });
    steps.push({ type: 'say', text: E.part3Intro }); sp.part3.forEach(x => q(3, x, 75));
  } else if (sp.part === '1') { steps.push({ type: 'say', text: E.part1Intro }); sp.questions.forEach(x => q(1, x, 45)); }
  else if (sp.part === '2') { steps.push({ type: 'say', text: E.part2Intro }); steps.push({ type: 'card' }); q(2, sp.card.card, 120); steps.push({ type: 'say', text: E.part2End }); }
  else { steps.push({ type: 'say', text: E.part3Intro }); sp.questions.forEach(x => q(3, x, 75)); }
  return steps;
}

export function run(S) {
  const sp = S.data.speaking; const steps = buildSteps(sp);
  const responses = S.state.responses || [];
  let idx = S.state.step || 0; let rec = null, timerInt = null, typedMode = S.state.typed || false, cancelled = false;
  const aid = S.data.attempt.id; AUDIO[aid] = AUDIO[aid] || {};
  const qIndex = i => steps.slice(0, i).filter(s => s.type === 'q').length;

  async function sayText(text) { if (!ttsSupported()) return; try { await speak(text, { accent: 'en-GB', gender: 'f', rate: 0.95 }); } catch { } }

  function frame(inner) {
    const total = steps.filter(s => s.type === 'q').length; const done = Math.min(total, qIndex(idx));
    setHTML(S.body, html`<div class="runner-body single"><div class="pane" style="max-height:none">
      <div class="row between mb"><span class="label">Part ${steps[idx]?.part || (steps.slice(idx).find(s => s.part)?.part) || ''}</span><span class="small muted">${done}/${total} answered</span></div>
      <div class="progress mb"><span style="width:${100 * done / total}%"></span></div>
      ${!micSupported() || typedMode ? html`<div class="notice warn mb small">${typedMode ? 'Typed answers: speech rate, pauses and pronunciation cannot be measured, so feedback focuses on vocabulary and grammar.' : 'This browser cannot use a microphone here.'}${!micSupported() && location.protocol === 'http:' && location.hostname !== 'localhost' ? ' On a phone the microphone only works over https — see the README for the secure address.' : ''}</div>` : ''}
      ${!sttSupported() && !typedMode ? html`<div class="notice warn mb small">This browser can record but can't transcribe speech (try Chrome or Edge). You can type what you said after each answer.</div>` : ''}
      ${inner}</div></div>`);
  }
  const examiner = text => html`<div class="examiner mb"><div class="avatar" aria-hidden="true">EX</div><div class="bubble">${text}</div></div>`;

  async function step() {
    if (cancelled) return;
    S.state.step = idx; S.markDirty();
    const s = steps[idx];
    if (!s) return finish();
    if (s.type === 'say') {
      frame(html`${examiner(s.text)}<button class="btn secondary" id="skip">Continue</button>`);
      $('#skip', S.body).addEventListener('click', () => { stopSpeaking(); idx++; step(); });
      await sayText(s.text); if (steps[idx] === s && !cancelled) { idx++; step(); }
      return;
    }
    if (s.type === 'card') return cueCard();
    return question(s);
  }

  function cueCard() {
    let left = 60;
    frame(html`<div class="cue mb"><strong>${sp.card.card}</strong><div class="small mt">You should say:</div><ul>${sp.card.points.map(p => html`<li>${p}</li>`)}</ul></div>
      <div class="row"><div class="timer" id="prep">1:00</div><span class="small muted">Preparation time — make notes below.</span><button class="btn secondary sm right" id="ready">I'm ready</button></div>
      <textarea class="input mt" id="notes" placeholder="Notes (not assessed)" style="min-height:100px">${S.state.notes || ''}</textarea>`);
    $('#notes', S.body).addEventListener('input', e => { S.state.notes = e.target.value; S.markDirty(); });
    const go = async () => { clearInterval(timerInt); idx++; await sayText(sp.examiner.part2Start); step(); };
    timerInt = setInterval(() => { left--; const el = $('#prep', S.body); if (el) el.textContent = `0:${String(Math.max(0, left)).padStart(2, '0')}`; if (left <= 0) go(); }, 1000);
    $('#ready', S.body).addEventListener('click', go);
  }

  async function question(s) {
    const qi = qIndex(idx); const prev = responses[qi];
    frame(html`${s.part === 2 ? html`<div class="cue mb"><strong>${sp.card.card}</strong><ul>${sp.card.points.map(p => html`<li>${p}</li>`)}</ul></div>${S.state.notes ? html`<details class="mb"><summary class="small">Your notes</summary><p class="small" style="white-space:pre-wrap">${S.state.notes}</p></details>` : ''}` : examiner(s.text)}
      <div id="ctl" class="stack" style="text-align:center"></div>`);
    if (s.part !== 2) await sayText(s.text);
    if (cancelled || steps[idx] !== s) return;
    typedMode || !micSupported() ? typedAnswer(s, qi, prev) : micAnswer(s, qi, prev);
  }

  function typedAnswer(s, qi, prev) {
    setHTML($('#ctl', S.body), html`<textarea class="input" id="typed" style="text-align:left;min-height:140px" placeholder="Type your answer as you would say it…">${prev?.transcript || ''}</textarea>
      <div class="row" style="justify-content:center">${micSupported() ? html`<button class="btn ghost sm" id="usemic">Use microphone instead</button>` : ''}<button class="btn" id="next">Next question →</button></div>`);
    $('#typed', S.body).focus();
    $('#usemic', S.body)?.addEventListener('click', () => { typedMode = false; S.state.typed = false; question(s); });
    $('#next', S.body).addEventListener('click', () => { responses[qi] = { question: s.text, part: s.part, transcript: $('#typed', S.body).value.trim(), durationSec: 0, pauses: [], confidence: null, typed: true }; S.state.responses = responses; S.markDirty(); S.save(true); idx++; step(); });
  }

  function micAnswer(s, qi, prev) {
    const ctl = $('#ctl', S.body);
    setHTML(ctl, html`<div><button class="mic-btn" id="mic" aria-label="Start recording">${icon('speaking')}</button></div>
      <div class="row" style="justify-content:center"><div class="level" aria-hidden="true"><span id="lvl"></span></div><span class="timer" id="rt">0:00</span><span class="small faint">${s.part === 2 ? 'Speak for 1–2 minutes' : s.part === 1 ? 'Aim for 2–4 sentences' : 'Give a developed answer with reasons'}</span></div>
      <div id="live" class="small muted" style="min-height:2.5em;text-align:left" aria-live="polite">${prev?.transcript ? `Previous answer: ${prev.transcript}` : 'Press the microphone to answer. Recording starts automatically next time.'}</div>
      <div class="row" style="justify-content:center"><button class="btn ghost sm" id="type">Type instead</button>${prev ? html`<button class="btn secondary sm" id="keep">Keep previous answer</button>` : ''}</div>`);
    const mic = $('#mic', S.body);
    const start = async () => {
      try {
        rec = new Recorder({ onLevel: v => { const l = $('#lvl', S.body); if (l) l.style.width = `${Math.round(v * 100)}%`; }, onTranscript: t => { const l = $('#live', S.body); if (l) l.textContent = t; } });
        await rec.start();
      } catch (e) {
        rec = null;
        toast(e.message, 'bad');
        if (e.code === 'denied' || e.code === 'unsupported') { setHTML($('#live', S.body), html`<span>${e.message} You can allow the microphone in your browser's site settings, or type your answers.</span>`); }
        return;
      }
      S.state.autoRec = true;
      mic.classList.add('rec'); mic.setAttribute('aria-label', 'Stop recording'); setHTML(mic, icon('x'));
      let secs = 0; timerInt = setInterval(() => { secs++; const t = $('#rt', S.body); if (t) t.textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`; if (secs >= s.max) stop(); if (s.part === 2 && secs === s.max - 15) toast('15 seconds left'); }, 1000);
      $('#type', S.body).hidden = true; $('#keep', S.body)?.remove();
    };
    const stop = async () => {
      clearInterval(timerInt); if (!rec) return;
      mic.disabled = true; setHTML($('#live', S.body), html`<span class="spinner sm"></span> Finishing transcription…`);
      const r = await rec.stop(); rec = null;
      if (r.audioUrl) AUDIO[aid][qi] = r.audioUrl;
      review(s, qi, r);
    };
    mic.addEventListener('click', () => rec ? stop() : start());
    $('#type', S.body).addEventListener('click', () => { typedMode = true; S.state.typed = true; typedAnswer(s, qi, prev); });
    $('#keep', S.body)?.addEventListener('click', () => { idx++; step(); });
    if (S.state.autoRec) start();
  }

  function review(s, qi, r) {
    setHTML($('#ctl', S.body), html`${r.audioUrl ? html`<audio controls src="${r.audioUrl}" style="width:100%"></audio>` : ''}
      ${r.srError ? html`<div class="notice warn small" style="text-align:left">${r.srError} Type or correct what you said below.</div>` : ''}
      <label class="field" style="text-align:left"><span>Transcript <span class="faint small">(${r.durationSec.toFixed(0)} s${r.pauses.filter(p => p >= 2.5).length ? `, ${r.pauses.filter(p => p >= 2.5).length} long pause(s)` : ''}) — correct any words the recogniser misheard</span></span><textarea class="input" id="tx" style="min-height:90px">${r.transcript}</textarea></label>
      <div class="row" style="justify-content:center"><button class="btn secondary" id="redo">Record again</button><button class="btn" id="next">Next →</button></div>`);
    $('#redo', S.body).addEventListener('click', () => question(s));
    $('#next', S.body).addEventListener('click', () => {
      responses[qi] = { question: s.text, part: s.part, transcript: $('#tx', S.body).value.trim(), durationSec: r.durationSec, pauses: r.pauses, confidence: r.confidence };
      S.state.responses = responses; S.markDirty(); S.save(true); idx++; step();
    });
  }

  async function finish() {
    const answered = responses.filter(r => r && r.transcript).length;
    let extra = '';
    if (sp.part === '3' && !S.exam) extra = html`<button class="btn secondary" id="fu">Ask me a follow-up question</button>`;
    frame(html`${examiner(sp.examiner.close)}<p>You answered ${answered} question${answered === 1 ? '' : 's'}. Submit to get feedback on fluency, vocabulary, grammar and (approximate) pronunciation.</p><div class="row">${extra}<button class="btn" id="fin">Submit for feedback</button></div>`);
    $('#fin', S.body).addEventListener('click', () => S.submit(false));
    $('#fu', S.body)?.addEventListener('click', async () => {
      const last = responses.filter(Boolean).at(-1);
      const r = await post('/speaking/followup', { question: last?.question, transcript: last?.transcript, cardId: sp.cardId, used: responses.map(x => x?.question) }).catch(() => null);
      if (r) { steps.push({ type: 'q', part: 3, text: r.question, max: 75 }); idx = steps.length - 1; step(); }
    });
  }

  if (ttsSupported()) loadVoices().then(step); else step();
  return {
    snapshot: () => ({ responses, step: idx, notes: S.state.notes, typed: typedMode, autoRec: S.state.autoRec }),
    collect: () => ({ responses: responses.filter(Boolean) }),
    unanswered: () => steps.filter(s => s.type === 'q').length - responses.filter(r => r && r.transcript).length,
    stop: () => { cancelled = true; clearInterval(timerInt); stopSpeaking(); rec?.stop().catch(() => { }); }
  };
}

// ---------------------------------------------------------------- feedback
export function results(root, data, { back, rerender }) {
  const r = data.result; const a = data.attempt; const s = r.stats || {};
  const names = r.criteriaNames || { fc: 'Fluency & Coherence', lr: 'Lexical Resource', gra: 'Grammatical Range & Accuracy', p: 'Pronunciation' };
  const expl = k => r.explanations?.[k] || (r.notes?.[k] || []).join(' ');
  const audio = AUDIO[a.id] || {};
  setHTML(root, html`
    <div class="card hero mb"><div class="row between"><div><div class="label">Estimated Speaking band</div><div class="big-band">${fmtBand(r.band)}</div></div><div class="small" style="max-width:520px">${r.explanation}<div class="mt"><span class="chip" style="background:rgba(255,255,255,.2);color:#fff">${r.method === 'ai' ? `AI estimate · ${r.model}` : 'Rule-based estimate'}</span></div></div></div></div>
    ${r.typedNote ? html`<div class="notice warn mb">${r.typedNote}</div>` : ''}${r.aiNote ? html`<div class="notice warn mb small">${r.aiNote}</div>` : ''}
    ${r.summary ? html`<div class="card mb"><p style="margin:0">${r.summary}</p></div>` : ''}
    <div class="grid g2 mb">
      <div class="card"><h3>Criteria</h3>${Object.entries(names).map(([k, n]) => html`<div class="crit"><div><strong>${n}${k === 'p' ? ' (approximate)' : ''}</strong><div class="small muted">${expl(k)}</div></div><span class="score">${r.criteria?.[k] ?? '—'}</span></div>`)}</div>
      <div class="card"><h3>Measured delivery</h3><table class="small"><tbody>
        <tr><td>Words spoken</td><td><strong>${s.words}</strong></td></tr><tr><td>Speaking time</td><td>${s.durationSec ? `${Math.floor(s.durationSec / 60)}m ${s.durationSec % 60}s` : 'not measured'}</td></tr>
        <tr><td>Speech rate</td><td>${s.wpm != null ? `${s.wpm} words/min` : 'not measured'} <span class="faint">(natural: ~110–160)</span></td></tr>
        <tr><td>Long pauses (≥2.5 s)</td><td>${s.longPauses ?? 0}</td></tr><tr><td>Fillers</td><td>${s.fillers ?? 0}${s.fillerBreakdown && Object.keys(s.fillerBreakdown).length ? html` <span class="faint">(${Object.entries(s.fillerBreakdown).map(([k, v]) => `${k} ×${v}`).join(', ')})</span>` : ''}</td></tr>
        <tr><td>Repetition</td><td>${s.repeats ?? 0}${s.repeatedPhrases?.length ? html` <span class="faint">${s.repeatedPhrases.slice(0, 3).join(', ')}</span>` : ''}</td></tr>
        ${s.mattr != null ? html`<tr><td>Vocabulary variety</td><td>${Math.round(s.mattr * 100)}%</td></tr>` : ''}
        <tr><td>Pronunciation data</td><td>${s.pronunciationMeasured ? 'recogniser confidence only' : html`<span class="chip warn">not measured</span>`}</td></tr></tbody></table>
        <p class="tiny muted">Pauses and speaking time are measured from your microphone. Pronunciation is only roughly approximated; the app cannot assess individual sounds, stress or intonation.</p></div>
    </div>
    <div class="card mb"><h3>Your answers</h3>${(r.perResponse || []).map((p, i) => html`<div style="padding:10px 0;border-bottom:1px solid var(--border)"><div class="small muted">Q${i + 1}. ${p.question}</div>${audio[i] ? html`<audio controls src="${audio[i]}" style="width:100%;margin:6px 0"></audio>` : ''}<div>${p.transcript || html`<em class="faint">No speech recognised</em>`}</div><div class="tiny faint">${p.stats?.words || 0} words${p.stats?.wpm ? ` · ${p.stats.wpm} wpm` : ''}${p.stats?.longPauses ? ` · ${p.stats.longPauses} long pause(s)` : ''}</div></div>`)}
      ${Object.keys(audio).length ? html`<p class="tiny muted mt">Recordings are kept only in this browser tab and are discarded when you close it. They are never uploaded.</p>` : html`<p class="tiny muted mt">Audio recordings aren't stored, so playback is only available right after you record.</p>`}</div>
    ${r.errors?.length ? html`<div class="card mb"><h3>Grammar and word choice</h3>${r.errors.map(e => html`<div class="correction"><del>${e.original}</del> → <ins>${e.suggestion || ''}</ins><div class="small muted">${e.explanation || ''}</div></div>`)}</div>` : ''}
    ${r.vocabulary?.length ? html`<div class="card mb"><h3>Vocabulary upgrades</h3>${r.vocabulary.map(v => html`<div class="small" style="padding:4px 0"><del class="faint">${v.original}</del> → <strong>${v.better}</strong>${v.example ? html` — <span class="muted">${v.example}</span>` : ''}</div>`)}</div>` : ''}
    ${r.recommendations?.length ? html`<div class="card mb"><h3>How to improve</h3><ol class="small">${r.recommendations.map(x => html`<li>${x}</li>`)}</ol></div>` : ''}
    ${r.betterAnswer ? html`<div class="card mb"><h3>A stronger answer (AI-written example)</h3><p class="small muted">${r.betterAnswer.question}</p><p>${r.betterAnswer.answer}</p></div>` : ''}
    <p class="tiny muted">${r.limitations || ''}</p>
    <div class="row no-print">${!a.assessmentId ? html`<button class="btn" id="again">Practise again</button>` : ''}${!a.assessmentId && r.method !== 'ai' && state.ai?.available ? html`<button class="btn secondary" id="regrade">Re-evaluate with local AI</button>` : ''}<a class="btn secondary" href="${back}">Back</a></div>`);
  root.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'again') { try { const n = await post('/practice/start', { skill: 'speaking', part: data.speaking?.part || '1' }); navigate(`#/attempt/${n.attempt.id}`); } catch (er) { toast(er.message, 'bad'); } }
    if (b.id === 'regrade') { try { await post(`/attempts/${a.id}/regrade`); rerender(); } catch (er) { toast(er.message, 'bad'); } }
  });
}
