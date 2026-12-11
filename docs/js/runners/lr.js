// Listening & Reading: question runner and answer review.
import { post } from '../api.js';
import { html, raw, esc, setHTML, $, $$, icon, toast, fmtBand, cap, sampleTag } from '../ui.js';
import { ScriptPlayer, loadVoices, ttsSupported, accentName, stopSpeaking, pickVoice } from '../speech.js';
import { navigate } from '../app.js';

const ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii'];
const L = i => String.fromCharCode(65 + i);
const optLabel = (g, i) => (g.optionStyle === 'roman' || g.type === 'heading') ? ROMAN[i] : L(i);

function optionsBox(g, set) {
  if (!['match', 'heading', 'map'].includes(g.type) || !g.options) return '';
  if (g.type === 'map') return html`${g.image && !set.generated ? html`<div class="chart-box mb">${raw(g.image)}</div>` : ''}`;
  return html`<div class="card flat mb" style="padding:10px 14px">${g.type === 'heading' ? html`<div class="label mb">List of headings</div>` : ''}${g.options.map((o, i) => html`<div class="small" style="padding:2px 0"><strong>${optLabel(g, i)}</strong> ${o}</div>`)}</div>`;
}

function questionInput(g, q, val, key, exam) {
  const opts = q.options || g.options || [];
  if (g.type === 'gap') return html`<input class="input gap-input" data-k="${key}" value="${val ?? ''}" autocomplete="off" autocapitalize="off" spellcheck="${exam ? 'false' : 'true'}" aria-label="Answer to question ${q.id}">${g.limit ? html`<div class="tiny faint" style="margin-left:36px">${g.limit}</div>` : ''}`;
  if (g.type === 'tfng' || g.type === 'ynng') return html`<div class="opts" role="radiogroup">${opts.map(o => html`<label class="opt ${val === o ? 'sel' : ''}"><input type="radio" name="${key}" data-k="${key}" value="${o}" ${val === o ? 'checked' : ''}> ${o}</label>`)}</div>`;
  if (g.type === 'mcq') return html`<div class="opts" role="radiogroup">${opts.map((o, i) => html`<label class="opt ${val === L(i) ? 'sel' : ''}"><input type="radio" name="${key}" data-k="${key}" value="${L(i)}" ${val === L(i) ? 'checked' : ''}><span><strong>${L(i)}</strong> ${o}</span></label>`)}</div>`;
  if (g.type === 'multi') { const v = Array.isArray(val) ? val : []; return html`<div class="opts">${opts.map((o, i) => html`<label class="opt ${v.includes(L(i)) ? 'sel' : ''}"><input type="checkbox" data-k="${key}" data-multi="${g.count || 2}" value="${L(i)}" ${v.includes(L(i)) ? 'checked' : ''}><span><strong>${L(i)}</strong> ${o}</span></label>`)}</div>`; }
  return html`<select class="input" data-k="${key}" aria-label="Answer to question ${q.id}"><option value="">Choose…</option>${opts.map((o, i) => html`<option value="${L(i)}" ${val === L(i) ? 'selected' : ''}>${optLabel(g, i)}${g.type === 'map' ? '' : ` — ${String(o).slice(0, 70)}`}</option>`)}</select>`;
}

export function run(S) {
  const { data } = S; const skill = data.attempt.skill; const sets = data.sets;
  const answers = S.state.answers || {}; const flags = new Set(S.state.flags || []); const played = S.state.played || {};
  for (const s of sets) answers[s.id] = answers[s.id] || {};
  let cur = 0, player = null, mobileTab = 'q';
  const keyOf = (s, q) => `${s.id}::${q.id}`;
  const allQ = sets.flatMap(s => s.groups.flatMap(g => g.questions.map(q => ({ s, g, q }))));
  const isAns = v => Array.isArray(v) ? v.length > 0 : v != null && v !== '';

  function passageHTML(s) {
    if (skill === 'reading') return html`<h2 style="font-family:var(--font)">${s.title} ${sampleTag()}</h2>${s.intro ? html`<p class="small muted" style="font-family:var(--font)">${s.intro}</p>` : ''}${s.paragraphs.map(([lab, txt]) => html`<p data-para="${lab}">${lab && /^[A-Z]$/.test(lab) ? html`<span class="plabel">${lab}</span>` : ''}${txt}</p>`)}`;
    const sp = Object.values(s.speakers || {});
    const accents = [...new Set(sp.map(x => accentName(x.accent)))];
    const missing = [...new Set(sp.filter(x => { const v = pickVoice(x.accent, x.gender); return !v || v.lang.replace('_', '-').toLowerCase() !== x.accent.toLowerCase(); }).map(x => accentName(x.accent)))];
    const canReplay = !S.exam; const done = played[s.id];
    return html`<div class="player" id="player"><div class="row between"><div><strong>${s.title}</strong> ${sampleTag()}<div class="small muted">${s.context || ''}</div><div class="tiny faint">Written for ${accents.join(', ')} speaker${sp.length > 1 ? 's' : ''} · read by your browser's text-to-speech${missing.length ? html` — <span style="color:var(--warn)">this device has no ${missing.join('/')} voice, so the closest available voice is used</span>` : ''}</div></div><div class="wave" aria-hidden="true">${[1, 2, 3, 4, 5, 6, 7].map(() => html`<i></i>`)}</div></div>
      ${!ttsSupported() ? html`<div class="notice bad mt">This browser has no text-to-speech, so audio can't play. ${canReplay ? 'You can read the transcript instead.' : 'Try Chrome, Edge or Safari.'}</div>` : ''}
      <div class="row mt" id="pctl">${canReplay ? html`<button class="btn sm" id="pp">${icon('play', 'width="14" height="14"')} Play</button><button class="btn secondary sm" id="restart">Restart</button><label class="small">Speed <select id="rate" class="input" style="width:auto;padding:4px 8px">${[0.75, 0.9, 1, 1.15].map(r => html`<option value="${r}" ${r === 1 ? 'selected' : ''}>${r}×</option>`)}</select></label><button class="btn ghost sm" id="tr">Show transcript</button>`
        : done ? html`<span class="small muted">The recording has been played. In exam mode it plays once.</span>` : html`<button class="btn sm" id="pp">${icon('play', 'width="14" height="14"')} Play recording (once)</button><span class="small muted">Read the questions first — you have time before you press play.</span>`}</div>
      <div class="transcript mt" id="transcript" hidden></div></div>`;
  }

  function questionsHTML(s) {
    return html`${s.groups.map(g => html`<div class="qgroup"><div class="instr">${g.instructions || ''}</div>${optionsBox(g, s)}
      ${g.questions.map(q => { const k = keyOf(s, q); return html`<div class="q" id="q-${k.replace(/\W/g, '_')}"><div class="qhead"><span class="qn">${q.id}</span><div class="qtext">${q.q}</div><button class="flag ${flags.has(k) ? 'on' : ''}" data-flag="${k}" aria-label="Flag question ${q.id} for review" title="Flag for review">${icon('flag', 'width="16" height="16"')}</button></div>${questionInput(g, q, answers[s.id][q.id], k, S.exam)}</div>`; })}</div>`)}`;
  }

  function navHTML() { return html`${allQ.map(({ s, q }) => { const k = keyOf(s, q); return html`<button class="${isAns(answers[s.id][q.id]) ? 'answered' : ''} ${flags.has(k) ? 'flagged' : ''}" data-go="${k}" aria-label="Question ${q.id}">${q.id}</button>`; })}`; }

  function draw() {
    const s = sets[cur];
    setHTML(S.body, html`${sets.length > 1 ? html`<div class="tabs" style="padding:0 16px;margin:0;background:var(--surface)">${sets.map((x, i) => html`<button class="tab ${i === cur ? 'active' : ''}" data-set="${i}">${skill === 'listening' ? `Part ${x.part || i + 1}` : `Passage ${i + 1}`}</button>`)}</div>` : ''}
      ${skill === 'reading' ? html`<div class="runner-tabs"><button class="tab ${mobileTab === 'p' ? 'active' : ''}" data-mt="p">Passage</button><button class="tab ${mobileTab === 'q' ? 'active' : ''}" data-mt="q">Questions</button></div>` : ''}
      <div class="runner-body ${skill === 'listening' ? 'single' : 'tabbed'}" style="flex:1">
        ${skill === 'reading' ? html`<div class="pane passage ${mobileTab === 'p' ? 'show' : ''}" id="passage">${passageHTML(s)}</div>` : ''}
        <div class="pane ${mobileTab === 'q' ? 'show' : ''}" id="qpane">${skill === 'listening' ? passageHTML(s) : ''}${!S.exam && skill === 'reading' ? html`<p class="tiny muted">Tip: select words in the passage to highlight them or save them to your vocabulary.</p>` : ''}${questionsHTML(s)}
          <div class="row mt">${cur > 0 ? html`<button class="btn secondary" data-set="${cur - 1}">← Previous ${skill === 'listening' ? 'part' : 'passage'}</button>` : ''}${cur < sets.length - 1 ? html`<button class="btn" data-set="${cur + 1}">Next ${skill === 'listening' ? 'part' : 'passage'} →</button>` : html`<button class="btn" id="fin">Finish and submit</button>`}</div></div>
      </div><nav class="qnav" aria-label="Question navigator" id="qnav">${navHTML()}</nav>`);
    if (skill === 'listening') setupPlayer(s);
  }
  const refreshNav = () => { const n = $('#qnav', S.body); if (n) setHTML(n, navHTML()); };

  function setupPlayer(s) {
    player?.stop();
    const box = $('#player', S.body); const tr = $('#transcript', S.body);
    const drawTr = (hl = -1) => setHTML(tr, html`${s.script.map(([who, t], i) => html`<div class="line" style="${i === hl ? 'background:var(--primary-50);border-radius:6px' : ''}"><span class="who">${who}:</span>${t}</div>`)}`);
    player = new ScriptPlayer(s, { onLine: i => { if (!tr.hidden) drawTr(i); }, onState: (st, e) => {
      box.classList.toggle('playing', st === 'playing');
      const pp = $('#pp', S.body); if (pp && !S.exam) setHTML(pp, html`${icon(st === 'playing' ? 'pause' : 'play', 'width="14" height="14"')} ${st === 'playing' ? 'Pause' : st === 'ended' ? 'Play again' : 'Play'}`);
      if (st === 'ended' && S.exam) { setHTML($('#pctl', S.body), html`<span class="small muted">Recording finished. Check your answers, then move on.</span>`); }
      if (st === 'error') toast(`Audio problem: ${e?.message || 'speech failed'}`, 'bad');
    } });
    $('#pp', S.body)?.addEventListener('click', () => {
      if (S.exam) { played[s.id] = true; S.markDirty(); S.save(true); setHTML($('#pctl', S.body), html`<span class="small muted">Playing… (cannot be paused or replayed in exam mode)</span>`); player.play(0); return; }
      if (player.playing) player.pause(); else player.play(player.finished ? 0 : player.idx);
    });
    $('#restart', S.body)?.addEventListener('click', () => player.play(0));
    $('#rate', S.body)?.addEventListener('change', e => player.setRate(+e.target.value));
    $('#tr', S.body)?.addEventListener('click', e => { tr.hidden = !tr.hidden; e.target.textContent = tr.hidden ? 'Show transcript' : 'Hide transcript'; if (!tr.hidden) drawTr(player.idx); });
    if (!ttsSupported() && !S.exam) { tr.hidden = false; drawTr(); }
  }

  // input handling
  S.body.addEventListener('input', e => {
    const k = e.target.dataset.k; if (!k) return;
    const [sid, qid] = k.split('::');
    if (e.target.dataset.multi) {
      const boxes = $$(`input[data-k="${CSS.escape(k)}"]`, S.body); const max = +e.target.dataset.multi;
      let v = boxes.filter(b => b.checked).map(b => b.value);
      if (v.length > max) { e.target.checked = false; v = v.filter(x => x !== e.target.value); toast(`Choose ${max} answers only.`); }
      answers[sid][qid] = v; boxes.forEach(b => b.closest('.opt').classList.toggle('sel', b.checked));
    } else {
      answers[sid][qid] = e.target.value;
      if (e.target.type === 'radio') $$(`input[name="${CSS.escape(k)}"]`, S.body).forEach(b => b.closest('.opt').classList.toggle('sel', b.checked));
    }
    S.markDirty(); refreshNav();
  });
  S.body.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.set) { cur = +b.dataset.set; draw(); S.body.querySelector('#qpane')?.scrollTo(0, 0); }
    if (b.dataset.mt) { mobileTab = b.dataset.mt; draw(); }
    if (b.dataset.flag) { const k = b.dataset.flag; flags.has(k) ? flags.delete(k) : flags.add(k); b.classList.toggle('on'); S.markDirty(); refreshNav(); }
    if (b.dataset.go) { const [sid] = b.dataset.go.split('::'); const i = sets.findIndex(x => String(x.id) === sid); if (i !== cur) { cur = i; draw(); } mobileTab = 'q'; $(`#q-${b.dataset.go.replace(/\W/g, '_')}`, S.body)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    if (b.id === 'fin') S.submit(false);
  });
  // select elements fire 'change' (not always 'input' in older browsers)
  S.body.addEventListener('change', e => { if (e.target.tagName === 'SELECT' && e.target.dataset.k) { const [sid, qid] = e.target.dataset.k.split('::'); answers[sid][qid] = e.target.value; S.markDirty(); refreshNav(); } });
  if (skill === 'reading') { setupHighlighter(S.body); draw(); }
  else { setHTML(S.body, html`<div class="empty"><div class="spinner"></div><p>Loading voices…</p></div>`); loadVoices().then(draw); }

  return {
    snapshot: () => ({ answers, flags: [...flags], played }),
    collect: () => ({ answers }),
    unanswered: () => allQ.filter(({ s, q }) => !isAns(answers[s.id][q.id])).length,
    stop: () => { player?.stop(); stopSpeaking(); }
  };
}

// Reading: highlight selected text, save words.
function setupHighlighter(body) {
  let pop = null;
  const close = () => { pop?.remove(); pop = null; };
  body.addEventListener('mouseup', () => setTimeout(() => {
    const sel = getSelection(); const txt = sel.toString().trim();
    close();
    if (!txt || !sel.rangeCount) return;
    const range = sel.getRangeAt(0); const passage = body.querySelector('#passage');
    if (!passage || !passage.contains(range.commonAncestorContainer)) return;
    const r = range.getBoundingClientRect();
    pop = document.createElement('div'); pop.className = 'sel-pop';
    pop.style.left = `${r.left + scrollX}px`; pop.style.top = `${r.bottom + scrollY + 6}px`;
    const oneWord = /^[A-Za-z'-]+( [A-Za-z'-]+){0,2}$/.test(txt);
    setHTML(pop, html`<button data-a="hl">Highlight</button><button data-a="clear">Clear highlights</button>${oneWord ? html`<button data-a="save">Save "${txt.slice(0, 24)}"</button>` : ''}`);
    document.body.appendChild(pop);
    pop.addEventListener('mousedown', e => e.preventDefault());
    pop.addEventListener('click', async e => {
      const a = e.target.dataset.a;
      if (a === 'hl') { try { const m = document.createElement('mark'); m.appendChild(range.extractContents()); range.insertNode(m); } catch { } sel.removeAllRanges(); }
      if (a === 'clear') passage.querySelectorAll('mark').forEach(m => m.replaceWith(...m.childNodes));
      if (a === 'save') { try { await post('/vocab/save', { word: txt.toLowerCase(), source: 'reading' }); toast(`Saved "${txt}" to your vocabulary`, 'ok'); } catch (er) { toast(er.message, 'bad'); } }
      close();
    });
  }, 10));
  document.addEventListener('mousedown', e => { if (pop && !pop.contains(e.target)) close(); });
}

// ------------------------------------------------------------- review
function markEvidence(text, evidences) {
  let out = esc(text);
  for (const ev of evidences) { const e = esc(ev); if (e && out.includes(e)) out = out.replace(e, `<mark class="evidence">${e}</mark>`); }
  return raw(out);
}

export function results(root, data, { back }) {
  const r = data.result; const skill = data.attempt.skill; const full = data.full || [];
  const pct = r.total ? Math.round(100 * r.raw / r.total) : 0;
  const fmtAns = (v, res) => { if (v == null || v === '' || (Array.isArray(v) && !v.length)) return html`<em class="faint">no answer</em>`; return Array.isArray(v) ? v.join(', ') : String(v); };
  let player = null;
  setHTML(root, html`
    <div class="grid g3 mb">
      <div class="card hero"><div class="label">Score</div><div class="big-band">${r.raw}<small style="font-size:1.2rem">/${r.total}</small></div><div class="small">${pct}% correct</div></div>
      <div class="card"><div class="label">Estimated band</div><div class="big-band">${fmtBand(r.band)}</div><div class="estimate-label mt">Estimate</div></div>
      <div class="card small"><div class="label mb">How this was calculated</div>${r.explanation}${r.repeat ? html`<div class="notice warn mt">You have done this set before, so this score doesn't update your estimated band.</div>` : ''}${data.attempt.state?.submittedAuto ? html`<div class="notice mt">Submitted automatically when time ran out.</div>` : ''}</div>
    </div>
    ${r.parts.map(part => { const set = full.find(s => String(s.id) === String(part.setId));
      const evid = part.results.filter(x => x.evidence).map(x => x.evidence);
      return html`<div class="card mb"><div class="card-h"><h2>${part.title}</h2><span class="chip">${part.raw}/${part.total}</span></div>
        ${set ? html`<details class="mb"><summary style="cursor:pointer;font-weight:600">${skill === 'reading' ? 'Passage' : 'Transcript'} with answer evidence highlighted</summary>
          ${skill === 'listening' ? html`<div class="row mt"><button class="btn sm" data-replay="${set.id}">${icon('play', 'width="14" height="14"')} Replay audio</button><button class="btn ghost sm" data-stop>Stop</button></div>` : ''}
          <div class="passage mt" style="font-family:var(--serif)">${skill === 'reading' ? set.paragraphs.map(([lab, t]) => html`<p>${lab && /^[A-Z]$/.test(lab) ? html`<span class="plabel">${lab}</span>` : ''}${markEvidence(t, evid)}</p>`) : html`<div class="transcript" data-tr="${set.id}">${set.script.map(([w, t], i) => html`<div class="line" data-line="${i}"><span class="who">${w}:</span>${markEvidence(t, evid)}</div>`)}</div>`}</div></details>` : ''}
        ${part.results.map(x => html`<div class="q ${x.correct ? 'correct' : 'wrong'}"><div class="qhead"><span class="qn">${x.id}</span><div class="qtext">${x.q}${x.options && x.type !== 'tfng' && x.type !== 'ynng' ? html`<div class="tiny muted">${x.options.map((o, i) => `${String.fromCharCode(65 + i)}: ${o}`).join(' · ')}</div>` : ''}</div><span class="chip ${x.correct ? 'ok' : 'bad'}">${x.correct ? '✓' : '✗'}${x.max > 1 ? ` ${x.points}/${x.max}` : ''}</span></div>
          <div class="feedback ${x.correct ? 'ok' : 'bad'}">Your answer: <strong>${fmtAns(x.given)}</strong>${!x.correct ? html` · Correct: <strong>${Array.isArray(x.answer) ? x.answer.join(x.type === 'multi' ? ' + ' : ' / ') : x.answer}</strong>` : ''}
            ${x.note === 'spelling' ? html`<div class="small"><strong>Spelling:</strong> your answer was close, but misspelled answers are marked wrong in the test.</div>` : x.note === 'word-limit' ? html`<div class="small"><strong>Word limit:</strong> your answer used too many words.</div>` : ''}
            ${x.explain ? html`<div class="small mt">${x.explain}</div>` : ''}${x.evidence ? html`<div class="small faint">Evidence: “${x.evidence}”</div>` : ''}</div></div>`)}</div>`; })}
    <div class="row"><a class="btn secondary" href="${back}">Back</a>${!data.attempt.assessmentId ? html`<button class="btn" id="again">Practise another ${skill} set</button>` : ''}<a class="btn ghost" href="#/mistakes">Open mistake notebook</a></div>`);
  root.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'again') { try { const n = await post('/practice/start', { skill, mode: data.attempt.mode }); navigate(`#/attempt/${n.attempt.id}`); } catch (er) { toast(er.message, 'bad'); } }
    if (b.dataset.replay) { await loadVoices(); const set = full.find(s => String(s.id) === b.dataset.replay); const box = root.querySelector(`[data-tr="${b.dataset.replay}"]`); player?.stop(); player = new ScriptPlayer(set, { onLine: i => box?.querySelectorAll('.line').forEach((l, j) => l.style.background = i === j ? 'var(--primary-50)' : '') }); player.play(0); }
    if ('stop' in b.dataset) player?.stop();
  });
  return { cleanup: () => player?.stop() };
}
