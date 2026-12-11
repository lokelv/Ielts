import { api } from '../api.js';
import { $, html, icon, setHTML } from '../ui.js';
import { Recorder, micSupported, speak, stopSpeaking, sttSupported, ttsSupported } from '../speech.js';

const sounds = {
  'θ': 'For /θ/ as in “think”, put the tip of your tongue lightly between your teeth and blow air.',
  'ð': 'For /ð/ as in “this”, use the same tongue position as “think” and let your voice vibrate.',
  'ɪ': 'For /ɪ/ as in “sit”, keep the vowel short and relaxed.',
  'iː': 'For /iː/ as in “see”, lift the front of your tongue and hold the vowel a little longer.',
  'ə': 'For /ə/ as in the first syllable of “about”, relax your mouth and keep the vowel short.',
  'æ': 'For /æ/ as in “cat”, open your jaw and keep your tongue near the front of your mouth.',
  'ŋ': 'For /ŋ/ as in “sing”, lift the back of your tongue. Let air flow through your nose.'
};

function words(text) {
  return text.toLowerCase().replace(/[’']/g, '').match(/[\p{L}\p{N}]+/gu) || [];
}

export function compareWords(target, transcript) {
  const expected = words(target);
  const heard = words(transcript);
  const costs = Array.from({ length: expected.length + 1 }, (_, i) =>
    Array.from({ length: heard.length + 1 }, (_, j) => i === 0 ? j : j === 0 ? i : 0));
  for (let i = 1; i <= expected.length; i++) {
    for (let j = 1; j <= heard.length; j++) {
      costs[i][j] = Math.min(costs[i - 1][j] + 1, costs[i][j - 1] + 1,
        costs[i - 1][j - 1] + Number(expected[i - 1] !== heard[j - 1]));
    }
  }
  let i = expected.length, j = heard.length;
  const differences = [];
  while (i || j) {
    if (i && j && costs[i][j] === costs[i - 1][j - 1] + Number(expected[i - 1] !== heard[j - 1])) {
      if (expected[i - 1] !== heard[j - 1]) differences.push({ expected: expected[i - 1], heard: heard[j - 1] });
      i--; j--;
    } else if (i && costs[i][j] === costs[i - 1][j] + 1) {
      differences.push({ expected: expected[--i] });
    } else {
      differences.push({ heard: heard[--j] });
    }
  }
  return differences.reverse();
}

export function pronunciation(el, initialWord = '') {
  let target = '', attempt = null, audioUrl = '', closed = false, lookup;
  setHTML(el, html`
    <form id="pron-lookup" class="row mb">
      <input class="input" name="word" aria-label="Word or phrase" placeholder="Enter a word or phrase" maxlength="60" required style="max-width:320px" value="${initialWord}">
      <button class="btn secondary">Look up</button>
    </form>

    <div id="pron-card"></div>`);
  const form = $('#pron-lookup', el);
  const card = $('#pron-card', el);

  function clearAudio() {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    audioUrl = '';
  }

  function show(entry) {
    const ipa = entry.phonetics?.find(p => p.text)?.text || '';
    const tips = Object.entries(sounds).filter(([symbol]) => ipa.includes(symbol)).map(([, tip]) => tip);

    setHTML(card, html`<section class="pron-studio" aria-label="Pronunciation practice">
      <div class="pron-coach">
        <span class="pron-coach-icon">${icon('speaking')}</span>
        <div><strong>Pronunciation coach</strong>
          <p id="pron-status" data-state="ready" role="status">Listen to the coach, then record yourself saying the word or phrase.</p></div>
      </div>
      <div class="pron-target">
        <h2>${target}</h2>
        ${ipa ? html`<span class="pron-ipa" aria-label="Dictionary pronunciation">${ipa}</span>` : ''}
        <div id="pron-feedback" aria-live="polite"></div>
        ${entry.definition || ipa || tips.length ? html`<details class="pron-details">
          <summary>Word details and sound tips</summary>
          ${entry.definition ? html`<p>${entry.definition}</p>` : ''}
          ${entry.example ? html`<p>“${entry.example}”</p>` : ''}
          ${ipa.includes('ˈ') || tips.length ? html`<ul>${ipa.includes('ˈ') ? html`<li>Give the syllable after ˈ the strongest beat.</li>` : ''}${tips.map(tip => html`<li>${tip}</li>`)}</ul>` : ''}
        </details>` : ''}
      </div>
      <div class="pron-controls">
        <div class="pron-playback">
          ${ttsSupported() ? html`<button class="btn secondary" data-listen="1">${icon('volume')} Coach</button><button class="btn secondary" data-listen="0.72">Slow</button>` : ''}
          <button class="btn secondary" id="pron-replay" aria-label="Play your recording" disabled>${icon('play')} You</button>
        </div>
        <audio id="pron-audio" preload="none"></audio>
        <button class="pron-record" id="pron-record" aria-pressed="false" aria-labelledby="pron-record-label" ${micSupported() ? '' : 'disabled'}>${icon('speaking')}</button>
        <div id="pron-record-label">Record</div>
        <label class="pron-accent">Accent <select class="input" id="pron-accent"><option value="en-GB">British English</option><option value="en-US">American English</option><option value="en-AU">Australian English</option></select></label>
        <p class="small muted">${!micSupported() ? 'Open the HTTPS site in a browser with microphone access.' : !sttSupported() ? 'You can record and replay here. This browser has no speech recognition.' : 'Your browser may use an online speech service. Replay is kept in this tab.'}</p>
      </div>
    </section>`);
    const record = $('#pron-record', card);
    const accent = $('#pron-accent', card);
    const feedback = $('#pron-feedback', card);
    const players = [...card.querySelectorAll('[data-listen]')];
    const replay = $('#pron-replay', card);
    const audio = $('#pron-audio', card);
    const status = $('#pron-status', card);
    const label = $('#pron-record-label', card);
    const setStatus = (text, state = 'ready') => {
      status.textContent = text;
      status.dataset.state = state;
    };
    replay.onclick = () => {
      stopSpeaking();
      audio.currentTime = 0;
      audio.play().catch(() => setStatus('Your recording could not play.', 'retry'));
    };


    for (const button of players) button.onclick = () => {
      audio.pause();
      stopSpeaking();
      speak(target, { accent: accent.value, rate: Number(button.dataset.listen) }).catch(() => {
        feedback.textContent = 'The example voice could not play. Try another accent or browser.';
      });
    };

    function restoreControls() {
      record.disabled = false;
      label.textContent = 'Record again';
      form.querySelector('button').disabled = false;
      accent.disabled = false;
      players.forEach(button => { button.disabled = false; });
    }

    async function finish(active) {
      if (active !== attempt || active.finishing) return;
      active.finishing = true;
      clearTimeout(active.timer);
      record.disabled = true;
      label.textContent = 'Checking…';
      record.setAttribute('aria-pressed', 'false');
      setStatus('Checking what the browser heard…');
      try {
        const result = await active.recorder.stop();
        if (closed) {
          if (result.audioUrl) URL.revokeObjectURL(result.audioUrl);
          return;
        }
        audioUrl = result.audioUrl || '';
        const heard = result.transcript;
        const differences = heard ? compareWords(target, heard) : [];
        if (audioUrl) {
          audio.src = audioUrl;
          replay.disabled = false;
        }
        if (!heard) setStatus(result.srError || 'Try again in a quiet room. Say the word or phrase clearly.', 'retry');
        else if (differences.length) setStatus('Try again. Listen to the coach and practise the words listed below.', 'retry');
        else setStatus('The browser recognized your words. Compare your recording with the coach for stress and rhythm.', 'match');
        setHTML(feedback, html`
          ${heard ? html`<p><strong>Browser heard</strong> ${heard}</p>
            ${differences.length ? html`<ul>${differences.map(d => html`<li>${d.expected && d.heard ? html`Try <strong>${d.expected}</strong> again. The browser heard <strong>${d.heard}</strong>.` : d.expected ? html`The browser missed <strong>${d.expected}</strong>. Practise it on its own first.` : html`The browser picked up an extra word, <strong>${d.heard}</strong>.`}</li>`)}</ul>` : ''}
            <p class="small muted">This comparison uses recognized words. Use the sound tips and playback to check individual sounds.</p>`
          : ''}`);
      } catch (error) {
        setStatus(error.message, 'retry');
      } finally {
        attempt = null;
        if (!closed) restoreControls();
      }
    }

    record.onclick = async () => {
      if (attempt) return finish(attempt);
      stopSpeaking();
      audio.pause();
      audio.removeAttribute('src');
      replay.disabled = true;
      clearAudio();
      feedback.innerHTML = '';
      const active = { recorder: new Recorder({ lang: accent.value, continuous: false }), finishing: false };
      attempt = active;
      record.disabled = true;
      form.querySelector('button').disabled = true;
      accent.disabled = true;
      players.forEach(button => { button.disabled = true; });
      setStatus('Waiting for microphone access…');
      try {
        await active.recorder.start();
      } catch (error) {
        attempt = null;
        if (!closed) {
          setStatus(error.message, 'retry');
          restoreControls();
        }
        return;
      }
      if (closed) return finish(active);
      setStatus('Listening. Say the word or phrase, then press the microphone again.', 'recording');
      label.textContent = 'Stop and check';
      record.setAttribute('aria-pressed', 'true');
      record.disabled = false;
      active.timer = setTimeout(() => finish(active), 12000);
    };
  }

  form.onsubmit = async e => {
    e.preventDefault();
    const value = form.elements.word.value.trim();
    if (attempt || !words(value).length) return;
    lookup?.abort();
    lookup = new AbortController();
    const signal = lookup.signal;
    clearAudio();
    stopSpeaking();
    card.textContent = 'Looking up ' + value + '…';
    let entry;
    try {
      entry = await api('/vocab/lookup', { method: 'POST', body: { word: value, pronunciation: true }, signal });
    } catch {
      entry = {};
    }
    if (closed || signal.aborted) return;
    target = value;
    show(entry);
  };
  if (initialWord) form.requestSubmit();
  return () => {
    closed = true;
    lookup?.abort();
    stopSpeaking();
    clearAudio();
    if (attempt) {
      clearTimeout(attempt.timer);
      attempt.recorder.cancel();
    }
  };
}
