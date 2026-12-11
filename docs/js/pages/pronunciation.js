import { api } from '../api.js';
import { wordSuggestions } from './word-suggestions.js';
import { $, html, icon, modal, setHTML } from '../ui.js';
import { Recorder, loadVoices, pickVoice, micSupported, speak, stopSpeaking, sttSupported, ttsSupported } from '../speech.js';

const guides = {
  "θ": [
    "think",
    "Rest the tip of your tongue lightly between your teeth. Blow gently without using your voice.",
    "thin, thought, bath"
  ],
  "ð": [
    "this",
    "Put your tongue tip lightly between your teeth and let your voice vibrate as air passes.",
    "this, those, breathe"
  ],
  "ɪ": [
    "sit",
    "Lift the front of your tongue slightly and keep your lips relaxed. Keep the vowel short.",
    "sit, ship, bit"
  ],
  "i": [
    "see",
    "Lift the front of your tongue high and spread your lips slightly.",
    "see, seat, sheep"
  ],
  "ə": [
    "about",
    "Relax your jaw and tongue. Use a quick, unstressed vowel like the first sound in about.",
    "about, again, support"
  ],
  "ɛ": [
    "bed",
    "Keep the tongue toward the front and open your jaw a little. Use the vowel in bed.",
    "bed, pen, set"
  ],
  "æ": [
    "cat",
    "Open your jaw wider than for bed and keep the tongue near the front.",
    "cat, bad, pan"
  ],
  "ʌ": [
    "cup",
    "Keep your lips relaxed and use a short open vowel in the middle of your mouth.",
    "cup, cut, luck"
  ],
  "ɑ": [
    "father",
    "Open your jaw and keep your tongue low and toward the back.",
    "father, palm, spa"
  ],
  "ɒ": [
    "lot",
    "Open your jaw and round your lips slightly, as in the British pronunciation of lot.",
    "lot, hot, shop"
  ],
  "ɔ": [
    "thought",
    "Round your lips with the tongue toward the back. Listen to how your selected accent says thought.",
    "thought, law, caught"
  ],
  "ʊ": [
    "book",
    "Round your lips a little and keep the vowel short and relaxed.",
    "book, good, foot"
  ],
  "u": [
    "food",
    "Round your lips more than in foot and raise your tongue.",
    "food, moon, pool"
  ],
  "eɪ": [
    "day",
    "Start with the vowel in day and glide upward toward the sound in see.",
    "day, face, late"
  ],
  "aɪ": [
    "my",
    "Start with an open jaw and glide upward toward the sound in sit.",
    "my, time, light"
  ],
  "aʊ": [
    "now",
    "Start with an open jaw, then round your lips as you glide.",
    "now, house, loud"
  ],
  "oʊ": [
    "go",
    "Start with a rounded vowel and round your lips further as it glides.",
    "go, coat, home"
  ],
  "əʊ": [
    "go",
    "Begin with a relaxed vowel and then round your lips.",
    "go, coat, home"
  ],
  "ɔɪ": [
    "boy",
    "Start with rounded lips and glide toward the vowel in sit.",
    "boy, choice, coin"
  ],
  "ŋ": [
    "sing",
    "Raise the back of your tongue and let your voice flow through your nose. Finish sing with that nasal sound.",
    "sing, ring, long"
  ],
  "s": [
    "see",
    "Put your tongue close to the ridge behind your top teeth. Let air hiss through without using your voice.",
    "see, sip, bus"
  ],
  "z": [
    "zoo",
    "Use the tongue position for s and add a buzz with your voice.",
    "zoo, zip, buzz"
  ],
  "ʃ": [
    "ship",
    "Round your lips slightly, lift your tongue just behind the ridge, and blow air without voicing.",
    "ship, shell, wash"
  ],
  "ʒ": [
    "measure",
    "Use the mouth position for sh and add a buzz with your voice.",
    "measure, vision, usual"
  ],
  "tʃ": [
    "chair",
    "Stop the air with your tongue, then release it into a short sh sound.",
    "chair, choose, match"
  ],
  "dʒ": [
    "jump",
    "Stop the air with your tongue, then release it with a voiced buzzing sound.",
    "jump, jam, edge"
  ],
  "p": [
    "pin",
    "Press your lips together briefly, then release a small puff of air.",
    "pin, pay, cap"
  ],
  "b": [
    "bin",
    "Press your lips together, then release them with your voice on.",
    "bin, bay, cab"
  ],
  "t": [
    "ten",
    "Touch your tongue to the ridge behind your top teeth and release air.",
    "ten, time, late"
  ],
  "d": [
    "den",
    "Touch the ridge behind your top teeth with your tongue, then release it with your voice on.",
    "den, day, loud"
  ],
  "k": [
    "key",
    "Touch the back of your tongue to the soft roof of your mouth and release the air.",
    "key, coat, back"
  ],
  "ɡ": [
    "go",
    "Use the same tongue contact as k, then release with your voice on.",
    "go, gate, bag"
  ],
  "f": [
    "fan",
    "Rest your top teeth lightly against your lower lip and blow air through.",
    "fan, fine, leaf"
  ],
  "v": [
    "van",
    "Rest your top teeth lightly against your lower lip and add a buzz with your voice.",
    "van, vine, leave"
  ],
  "m": [
    "map",
    "Close your lips and keep your voice flowing through your nose.",
    "map, moon, same"
  ],
  "n": [
    "net",
    "Touch the tip of your tongue behind your upper teeth and let the sound flow through your nose.",
    "net, night, ten"
  ],
  "l": [
    "light",
    "Touch the tongue tip behind your upper teeth and let air flow around the sides of your tongue.",
    "light, leaf, bell"
  ],
  "ɹ": [
    "red",
    "Pull the tongue back slightly without touching the roof of your mouth.",
    "red, right, arrive"
  ],
  "h": [
    "hat",
    "Let air flow gently through your open throat into the next vowel.",
    "hat, house, ahead"
  ],
  "w": [
    "wet",
    "Round your lips, then open them quickly into the next vowel.",
    "wet, way, away"
  ],
  "j": [
    "yes",
    "Start with your tongue high and toward the front, then glide into the vowel.",
    "yes, you, beyond"
  ]
};

export function soundGuide(symbol) {
  const normalized = normalizeSound(symbol);
  const aliases = { e: 'ɛ', g: 'ɡ', r: 'ɹ', ɐ: 'ʌ' };
  return guides[aliases[normalized] || normalized];
}
const normalizeSound = symbol => symbol.replace(/[͜͡ːˑ]/gu, '');
const soundLabels = {"θ":"TH","ð":"TH (voiced)","ɪ":"IH","i":"EE","ə":"uh","ɛ":"EH","e":"EH","æ":"AE","ʌ":"UH","ɐ":"UH","ɑ":"AH","ɒ":"AH (rounded)","ɔ":"AW","ʊ":"UU","u":"OO","eɪ":"AY","aɪ":"EYE","aʊ":"OW","oʊ":"OH","əʊ":"OH","ɔɪ":"OY","ŋ":"NG","ʃ":"SH","ʒ":"ZH","tʃ":"CH","dʒ":"J","ɡ":"G","ɹ":"R","ɾ":"flap T","ɚ":"ER","ɝ":"ER","j":"Y"};
export function plainSound(symbol) {
  const normalized = normalizeSound(symbol);
  return soundLabels[normalized] || (/^[a-z]$/i.test(normalized) ? normalized.toUpperCase() : normalized);
}
const soundClips = {"θ":"th","ð":"th-voiced","ɪ":"ih","i":"ee","ə":"schwa","ɛ":"eh","æ":"ae","ʌ":"uh","ɑ":"ah","ɒ":"rounded-ah","ɔ":"aw","ʊ":"book-vowel","u":"oo","eɪ":"ay","aɪ":"eye","aʊ":"ow","oʊ":"oh","ɔɪ":"oy","ŋ":"ng","s":"s","z":"z","ʃ":"sh","ʒ":"zh","tʃ":"ch","dʒ":"j","p":"p","b":"b","t":"t","d":"d","k":"k","ɡ":"g","f":"f","v":"v","m":"m","n":"n","l":"l","ɹ":"r","h":"h","w":"w","j":"y","ɚ":"er","ɾ":"flap-t","ɜ":"nurse-vowel","ɐ":"open-schwa","e":"eh","g":"g","r":"r","əʊ":"oh","ɝ":"er"};
export function isolatedSoundUrl(symbol) {
  const key = normalizeSound(symbol);
  return Object.hasOwn(soundClips, key)
    ? new URL('../../audio/sounds/' + soundClips[key] + '.wav', import.meta.url)
    : null;
}
const soundName = symbol => soundGuide(symbol)?.[0] || symbol;

function words(text) {
  return text.toLowerCase().replace(/[’']/g, '').match(/[\p{L}\p{N}]+/gu) || [];
}

function align(expected, heard, substitution = (a, b) => Number(a !== b)) {
  const costs = Array.from({ length: expected.length + 1 }, (_, i) =>
    Array.from({ length: heard.length + 1 }, (_, j) => i === 0 ? j : j === 0 ? i : 0));
  for (let i = 1; i <= expected.length; i++) {
    for (let j = 1; j <= heard.length; j++) {
      costs[i][j] = Math.min(costs[i - 1][j] + 1, costs[i][j - 1] + 1,
        costs[i - 1][j - 1] + substitution(expected[i - 1], heard[j - 1]));
    }
  }
  let i = expected.length, j = heard.length;
  const pairs = [];
  while (i || j) {
    if (i && j && Math.abs(costs[i][j] - costs[i - 1][j - 1] - substitution(expected[i - 1], heard[j - 1])) < 1e-8) {
      pairs.push({ expected: expected[i - 1], heard: heard[j - 1], cost: substitution(expected[i - 1], heard[j - 1]) });
      i--; j--;
    } else if (i && costs[i][j] === costs[i - 1][j] + 1) {
      pairs.push({ expected: expected[--i], cost: 1 });
    } else {
      pairs.push({ heard: heard[--j], cost: 1 });
    }
  }
  return pairs.reverse();
}


export function compareWords(target, transcript) {
  return align(words(target), words(transcript)).filter(pair => pair.cost).map(({ expected, heard }) =>
    expected && heard ? { expected, heard } : expected ? { expected } : { heard });
}

function soundUnits(ipa) {
  return ipa.normalize('NFC').replace(/[\/\[\].ˈˌ\s]/gu, '')
    .match(/(?:t[͜͡]?ʃ|d[͜͡]?ʒ|aɪ|aʊ|eɪ|oʊ|əʊ|ɔɪ|[\p{L}])(?:[ːˑ\p{M}])*/gu) || [];
}

const nearSounds = ['s z θ ð', 'f v θ ð', 't d', 'k ɡ g', 'p b', 'ʃ ʒ', 'tʃ dʒ', 'i iː ɪ', 'e ɛ æ', 'ə ʌ ɐ', 'u uː ʊ'];

export function compareSounds(targetIpa, heardIpa) {
  const expected = soundUnits(targetIpa);
  const heard = soundUnits(heardIpa);
  if (!expected.length || !heard.length) return [];
  return align(expected, heard, (a, b) => {
    const clean = x => x.replace(/[͜͡]/gu, '');
    if (clean(a) === clean(b)) return 0;
    return nearSounds.some(group => {
      const members = group.split(' ');
      return members.includes(clean(a)) && members.includes(clean(b));
    }) ? 0.6 : 1;
  }).map(({ expected, heard, cost }) => ({
    label: expected || heard,
    heard,
    state: cost === 0 ? 'match' : cost < 1 ? 'close' : 'retry'
  }));
}

function chips(items, labels, kind) {
  return html`<div class="pron-chips">${items.map(item => html`
    <button type="button" class="pron-chip" data-state="${item.state}" data-practice="${kind}" data-value="${item.label}" data-heard="${item.heard || ''}">
      <strong>${kind === 'sound' ? plainSound(item.label) : item.label}</strong><small>${labels[item.state]}</small>
      ${kind === 'sound' && item.heard && item.heard !== item.label && item.state !== 'match' ? html`<small>Heard like ${plainSound(item.heard)}</small>` : ''}
      ${kind === 'sound' && soundGuide(item.label) ? html`<small>as in ${soundName(item.label)}</small>` : ''}
    </button>`)}</div>`;
}
const lookupPronunciation = (word, signal) =>
  api('/vocab/lookup', { method: 'POST', body: { word, pronunciation: true }, signal });
const ipaOf = entry => entry.phonetics?.find(p => p.text)?.text || '';

export function pronunciation(el, initialWord = '') {
  let target = '', attempt = null, audioUrl = '', closed = false, lookup;
  let selectedAccent = 'en-CA', soundDialog = null;
  const voicesReady = loadVoices();
  let isolatedAudio;
  function stopIsolatedAudio() {
    isolatedAudio?.pause();
    isolatedAudio = null;
  }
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
    const ipa = ipaOf(entry);
    const reference = ipa.replace(/[\/\[\]]/g, '').split(/\.|(?=[ˈˌ])/u).filter(Boolean);
    const phonemes = [...new Set(soundUnits(ipa))];

    setHTML(card, html`<section class="pron-studio" aria-label="Pronunciation practice">
      <div class="pron-coach">
        <span class="pron-coach-icon">${icon('speaking')}</span>
        <div><strong>Pronunciation coach</strong>
          <p id="pron-status" data-state="ready" role="status">Listen to the coach, then record yourself saying the word or phrase.</p></div>
      </div>
      <div class="pron-target">
        <h2>${target}</h2>

        ${ipa ? html`<div class="pron-chips" aria-label="Pronunciation in plain-English sound labels">${reference.map(part => html`<button type="button" data-practice="word" data-value="${target}" class="pron-ipa${part.startsWith('ˈ') ? ' pron-stressed' : ''}" aria-label="${part.startsWith('ˈ') ? 'Stressed group. ' : ''}Hear ${target}">${soundUnits(part).map(plainSound).join(' · ')}</button>`)}</div>
          <p class="small muted">Tap a sound below to hear it in an example word.</p>
          ${chips(phonemes.map(label => ({ label, state: 'reference' })), { reference: 'Hear example' }, 'sound')}` : ''}
        <div id="pron-feedback" aria-live="polite"></div>
        ${entry.definition || entry.example || ipa ? html`<details class="pron-details">
          <summary>Word details and sound tips</summary>
          ${entry.definition ? html`<p>${entry.definition}</p>` : ''}
          ${entry.example ? html`<p>“${entry.example}”</p>` : ''}
          ${ipa ? html`<p><strong>Dictionary IPA</strong> ${ipa}</p>` : ''}
          ${ipa.includes('ˈ') ? html`<p>Give the highlighted syllable the strongest beat.</p>` : ''}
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
        <label class="pron-accent">Accent <select class="input" id="pron-accent"><option value="en-GB">British English</option><option value="en-US">American English</option><option value="en-CA">Canadian English</option><option value="en-AU">Australian English</option></select></label>
        <p class="small muted" id="pron-voice" hidden></p>
        <p class="small muted">${!micSupported() ? 'Open the HTTPS site in a browser with microphone access.' : !sttSupported() ? 'You can record and replay here. This browser has no speech recognition.' : 'Your browser may use an online speech service. Replay is kept in this tab.'}</p>
      </div>
    </section>`);
    const record = $('#pron-record', card);
    const accent = $('#pron-accent', card);

    accent.value = selectedAccent;
    const voiceNote = $('#pron-voice', card);
    async function updateVoiceNote() {
      await voicesReady;
      const voice = pickVoice(accent.value);
      voiceNote.hidden = accent.value !== 'en-CA' || voice?.lang.replace('_', '-').toLowerCase() === 'en-ca';
      voiceNote.textContent = 'Canadian recognition is selected. Your device will use its available voice for playback.';
    }
    accent.onchange = () => {
      selectedAccent = accent.value;
      stopSpeaking();
      updateVoiceNote();
    };
    updateVoiceNote();
    async function playExample(text, rate, message) {
      stopIsolatedAudio();
      audio.pause();
      await voicesReady;
      if (closed || attempt || !card.isConnected) return;
      stopSpeaking();
      try {
        await speak(text, { accent: accent.value, rate });
      } catch {
        message.textContent = 'The example voice could not play. Try another browser or accent.';
      }
    }
    card.onclick = e => {
      const button = e.target.closest('[data-practice]');
      if (!button || attempt) return;
      soundDialog?.close();
      const { practice, value, heard } = button.dataset;
      const guide = practice === 'sound' ? soundGuide(value) : null;
      const heardGuide = practice === 'sound' ? soundGuide(heard || '') : null;
      const example = guide?.[0] || (practice === 'word' ? value : target);
      const contrast = heard && heard !== value && (practice === 'word' ? heard : heardGuide?.[0]);
      const targetClip = practice === 'sound' ? isolatedSoundUrl(value) : null;
      const heardClip = practice === 'sound' && heard && heard !== value ? isolatedSoundUrl(heard) : null;
      soundDialog = modal(html`
        <h2>${practice === 'sound' ? plainSound(value) : value}</h2>
        ${guide ? html`<p><strong>As in “${example}”</strong> <span class="muted">/${value}/</span></p>` : ''}
        <p>${guide?.[1] || 'Listen slowly, repeat, then say it again at normal speed.'}</p>
        ${guide ? html`<p><strong>Try saying</strong> ${guide[2]}</p>` : ''}
        ${contrast ? html`<p>Compare with ${practice === 'sound' ? `${plainSound(heard)} as in “${contrast}”` : `the word “${contrast}”`}.</p>` : ''}
        ${targetClip || heardClip ? html`<div class="row mb">
          ${targetClip ? html`<button type="button" class="btn" data-sound-clip="${value}">${icon('volume', 'width="18" height="18"')} Hear ${plainSound(value)} alone</button>` : ''}
          ${heardClip ? html`<button type="button" class="btn secondary" data-sound-clip="${heard}">${icon('volume', 'width="18" height="18"')} Hear ${plainSound(heard)} alone</button>` : ''}
        </div>` : ''}
        <div class="row">${ttsSupported() ? html`
          <button class="btn" data-example="${example}" data-rate="0.78">${icon('volume')} Hear ${example}</button>
          ${contrast ? html`<button class="btn secondary" data-example="${contrast}" data-rate="0.78">Hear ${contrast}</button>` : ''}
          ${example !== target ? html`<button class="btn secondary" data-example="${target}" data-rate="1">Hear ${target}</button>` : ''}
        ` : ''}
        <button class="btn secondary" data-close>Done</button></div>
        <p data-audio-status role="status"></p>`, { onClose: () => { soundDialog = null; stopIsolatedAudio(); stopSpeaking(); } });
      soundDialog.el.setAttribute('aria-label', 'Pronunciation coaching');
      const dialog = soundDialog.el;
      dialog.addEventListener('click', event => {
        const clip = event.target.closest('[data-sound-clip]');
        if (clip) {
          const url = isolatedSoundUrl(clip.dataset.soundClip);
          if (!url || closed || attempt) return;
          audio.pause();
          stopSpeaking();
          stopIsolatedAudio();
          const player = new Audio(url.href);
          isolatedAudio = player;
          player.play().catch(() => {
            if (isolatedAudio === player) $('[data-audio-status]', dialog).textContent = 'This sound could not play. Try again.';
          });
          return;
        }
        const play = event.target.closest('[data-example]');
        if (play) playExample(play.dataset.example, +play.dataset.rate, $('[data-audio-status]', dialog));
      });
    };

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
      stopIsolatedAudio();
      stopSpeaking();
      audio.currentTime = 0;
      audio.play().catch(() => setStatus('Your recording could not play.', 'retry'));
    };


    for (const button of players) button.onclick = () => {
      audio.pause();
      stopSpeaking();
      playExample(target, Number(button.dataset.listen), status);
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
        const targetWords = words(target);
        const heardWords = words(heard);
        const singleMismatch = ipa && targetWords.length === 1 && heardWords.length === 1 && differences.length;
        let soundComparison = [];
        if (singleMismatch) {
          try {
            active.lookup = new AbortController();
            const heardEntry = await lookupPronunciation(heardWords[0], active.lookup.signal);
            soundComparison = compareSounds(ipa, ipaOf(heardEntry));
          } catch { /* The transcript comparison remains available. */ }
          if (closed) {
            if (audioUrl) URL.revokeObjectURL(audioUrl);
            return;
          }
        }
        const wordComparison = align(targetWords, heardWords).map(({ expected, heard, cost }) => ({
          label: expected || heard,
          heard,
          state: cost === 0 ? 'match' : 'retry'
        }));
        if (audioUrl) {
          audio.src = audioUrl;
          replay.disabled = false;
        }
        if (!heard) setStatus(result.srError || 'Try again in a quiet room. Say the word or phrase clearly.', 'retry');
        else if (differences.length) setStatus('Try again. Listen to the coach and practise the words listed below.', 'retry');
        else setStatus('The browser recognized your words. Compare your recording with the coach for stress and rhythm.', 'match');
        setHTML(feedback, html`
          ${heard ? html`<p><strong>Browser heard</strong> ${heard}</p>
            ${chips(wordComparison, { match: 'Recognized', retry: 'Try again' }, 'word')}
            ${soundComparison.length ? html`<h3>Sound comparison</h3>
              ${chips(soundComparison, { match: 'Same sound', close: 'Similar sound', retry: 'Different or missing' }, 'sound')}
              <p class="small muted">These colors compare dictionary sounds for the target and the word the browser heard. Use playback to check how you said them.</p>` : ''}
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
      stopIsolatedAudio();
      stopSpeaking();
      audio.pause();
      audio.removeAttribute('src');
      replay.disabled = true;
      clearAudio();
      feedback.innerHTML = '';
      const active = { finishing: false };
      active.recorder = new Recorder({
        lang: accent.value,
        continuous: false,
        onSilence: () => finish(active)
      });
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
      if (active.finishing) return;
      setStatus('Listening. Recording stops when you pause after speaking. Tap the microphone to stop sooner.', 'recording');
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
    stopIsolatedAudio();
    lookup = new AbortController();
    const signal = lookup.signal;
    clearAudio();
    stopSpeaking();
    card.textContent = 'Looking up ' + value + '…';
    let entry;
    try {
      entry = await lookupPronunciation(value, signal);
    } catch {
      entry = {};
    }
    if (closed || signal.aborted) return;
    target = value;
    show(entry);
  };
  wordSuggestions(form.elements.word, () => form.requestSubmit());
  if (initialWord) form.requestSubmit();
  return () => {
    closed = true;
    stopIsolatedAudio();
    lookup?.abort();
    soundDialog?.close();
    stopSpeaking();
    clearAudio();
    if (attempt) {
      clearTimeout(attempt.timer);
      attempt.lookup?.abort();
      attempt.recorder.cancel();
    }
  };
}
