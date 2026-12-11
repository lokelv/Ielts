import { api } from '../api.js';
import { $, html, setHTML } from '../ui.js';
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
    <p class="small muted">Look up a word, listen to it, then record yourself saying it.</p>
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
    setHTML(card, html`<section class="card stack" style="max-width:720px">
      <div><h2>${target}</h2>
      ${ipa ? html`<p class="muted">${ipa}</p>` : ''}
      ${entry.definition ? html`<p>${entry.definition}</p>` : ''}
      ${entry.example ? html`<p class="muted">“${entry.example}”</p>` : ''}
      </div>
      ${ipa.includes('ˈ') || tips.length ? html`<div><h3>Sounds to practise</h3>
        <ul>${ipa.includes('ˈ') ? html`<li>Give the syllable after ˈ the strongest beat.</li>` : ''}${tips.map(tip => html`<li>${tip}</li>`)}</ul></div>` : ''}
      <div class="row">
        <label>Accent <select class="input" id="pron-accent" style="width:auto"><option value="en-GB">British English</option><option value="en-US">American English</option><option value="en-AU">Australian English</option></select></label>
        ${ttsSupported() ? html`<button class="btn secondary" data-listen="1">Listen</button><button class="btn secondary" data-listen="0.72">Listen slowly</button>` : ''}
        <button class="btn" id="pron-record" ${micSupported() ? '' : 'disabled'}>Record</button>
      </div>
      <p class="small muted">${!micSupported() ? 'Open the HTTPS site in a browser with microphone access.' : !sttSupported() ? 'You can record and replay here. This browser has no speech recognition.' : 'Speech recognition may use your browser’s online speech service. Replay is kept in this tab.'}</p>
      <div id="pron-feedback" aria-live="polite"></div>
    </section>`);
    const record = $('#pron-record', card);
    const accent = $('#pron-accent', card);
    const feedback = $('#pron-feedback', card);
    const players = [...card.querySelectorAll('[data-listen]')];

    for (const button of players) button.onclick = () => {
      stopSpeaking();
      speak(target, { accent: accent.value, rate: Number(button.dataset.listen) }).catch(() => {
        feedback.textContent = 'The example voice could not play. Try another accent or browser.';
      });
    };

    function restoreControls() {
      record.disabled = false;
      record.textContent = 'Record again';
      form.querySelector('button').disabled = false;
      accent.disabled = false;
      players.forEach(button => { button.disabled = false; });
    }

    async function finish(active) {
      if (active !== attempt || active.finishing) return;
      active.finishing = true;
      clearTimeout(active.timer);
      record.disabled = true;
      record.textContent = 'Checking…';
      try {
        const result = await active.recorder.stop();
        if (closed) {
          if (result.audioUrl) URL.revokeObjectURL(result.audioUrl);
          return;
        }
        audioUrl = result.audioUrl || '';
        const heard = result.transcript;
        const differences = heard ? compareWords(target, heard) : [];
        setHTML(feedback, html`
          ${heard ? html`<p><strong>Target</strong> ${target}<br><strong>Browser heard</strong> ${heard}</p>
            ${differences.length ? html`<ul>${differences.map(d => html`<li>${d.expected && d.heard ? html`Try <strong>${d.expected}</strong> again. The browser heard <strong>${d.heard}</strong>.` : d.expected ? html`The browser missed <strong>${d.expected}</strong>. Practise it on its own first.` : html`The browser picked up an extra word, <strong>${d.heard}</strong>.`}</li>`)}</ul>` : html`<p>The browser recognized the target. Compare your recording with the example for stress and rhythm.</p>`}
            <p class="small muted">This comparison uses recognized words. Use the sound tips and playback to check individual sounds.</p>`
          : html`<p>${result.srError || 'The browser didn’t recognize any words. Try speaking clearly in a quiet room.'}</p>`}
          ${audioUrl ? html`<audio controls src="${audioUrl}" aria-label="Your pronunciation recording" style="max-width:100%"></audio>` : ''}`);
      } catch (error) {
        feedback.textContent = error.message;
      } finally {
        attempt = null;
        if (!closed) restoreControls();
      }
    }

    record.onclick = async () => {
      if (attempt) return finish(attempt);
      stopSpeaking();
      clearAudio();
      const active = { recorder: new Recorder({ lang: accent.value, continuous: false }), finishing: false };
      attempt = active;
      record.disabled = true;
      form.querySelector('button').disabled = true;
      accent.disabled = true;
      players.forEach(button => { button.disabled = true; });
      feedback.textContent = 'Waiting for microphone access…';
      try {
        await active.recorder.start();
      } catch (error) {
        attempt = null;
        if (!closed) {
          feedback.textContent = error.message;
          restoreControls();
        }
        return;
      }
      if (closed) return finish(active);
      feedback.textContent = 'Recording. Say the word or phrase, then select Stop and check.';
      record.textContent = 'Stop and check';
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
