// Speech on the device: text-to-speech (listening, examiner) and speech recognition + recording.
// No paid services. Note: Chrome/Edge speech recognition is processed by the browser vendor's
// speech service; recordings themselves never leave this device.

const FEMALE = /female|sonia|libby|maisie|aria|jenny|michelle|natasha|clara|emily|neerja|samantha|karen|moira|tessa|serena|zira|hazel|susan|catherine|linda|heera|kate|fiona|victoria|allison|ava|joanna|olivia|amy|emma|nicole|isla|molly|ana|elizabeth|sara|nancy|jane|leah|luna|kimberly|salli|ivy|ruth|rosa/i;
const MALE = /\bmale\b|ryan|guy|william|liam|connor|prabhat|daniel|george|david|mark|thomas|ravi|james|alfie|eric|roger|christopher|andrew|brian|davis|tony|jason|steffan|oliver|arthur|ken|justin|matthew|joey|russell|aaron|fred|gordon|lee|duncan|mitchell|clint|elliot|ethan/i;

let voicesCache = [];
export function loadVoices() {
  return new Promise(resolve => {
    if (!('speechSynthesis' in window)) return resolve([]);
    const v = speechSynthesis.getVoices();
    if (v.length) { voicesCache = v; return resolve(v); }
    const t = setTimeout(() => resolve(voicesCache = speechSynthesis.getVoices()), 1500);
    speechSynthesis.onvoiceschanged = () => { clearTimeout(t); resolve(voicesCache = speechSynthesis.getVoices()); };
  });
}
export const ttsSupported = () => 'speechSynthesis' in window;
const ACCENT_NAMES = { 'en-GB': 'British', 'en-US': 'American', 'en-AU': 'Australian', 'en-CA': 'Canadian', 'en-IE': 'Irish', 'en-IN': 'Indian', 'en-NZ': 'New Zealand', 'en-ZA': 'South African' };
export const accentName = a => ACCENT_NAMES[a] || 'English';

export function pickVoice(accent = 'en-GB', gender = 'f', avoid = []) {
  const en = voicesCache.filter(v => /^en[-_]/i.test(v.lang));
  const norm = l => l.replace('_', '-').toLowerCase();
  const score = v => {
    let s = 0;
    if (norm(v.lang) === accent.toLowerCase()) s += 100; else if (accent === 'en-IE' && /en-gb/i.test(norm(v.lang))) s += 40; else if (['en-CA', 'en-NZ'].includes(accent) && /en-(us|au)/i.test(norm(v.lang))) s += 30;
    if (gender === 'f' ? FEMALE.test(v.name) : MALE.test(v.name)) s += 20; else if (gender === 'f' ? MALE.test(v.name) : FEMALE.test(v.name)) s -= 15;
    if (/natural|online|neural|premium|enhanced/i.test(v.name)) s += 12;
    if (avoid.includes(v.name)) s -= 25;
    return s;
  };
  return en.sort((a, b) => score(b) - score(a))[0] || voicesCache[0] || null;
}

function chunks(text) { return text.match(/[^.!?]+[.!?]*["']?\s*/g)?.map(s => s.trim()).filter(Boolean) || [text]; }

// Speak one piece of text; resolves when finished.
export function speak(text, { accent = 'en-GB', gender = 'f', rate = 1, voice } = {}) {
  return new Promise((resolve, reject) => {
    if (!ttsSupported()) return reject(new Error('Text-to-speech is not supported in this browser.'));
    const v = voice || pickVoice(accent, gender);
    const parts = chunks(text); let i = 0;
    const next = () => {
      if (i >= parts.length) return resolve();
      const u = new SpeechSynthesisUtterance(parts[i++]);
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = accent;
      u.rate = rate; u.onend = next; u.onerror = e => (e.error === 'interrupted' || e.error === 'canceled') ? resolve() : reject(new Error(e.error));
      speechSynthesis.speak(u);
    };
    next();
  });
}
export function stopSpeaking() { if (ttsSupported()) speechSynthesis.cancel(); }

// Plays a multi-speaker script. Learning mode supports pause/resume/seek/rate.
export class ScriptPlayer {
  constructor(set, { onLine, onState } = {}) {
    this.set = set; this.onLine = onLine; this.onState = onState; this.idx = 0; this.rate = 1; this.playing = false; this.finished = false; this.token = 0;
    const used = []; this.voices = {};
    for (const [name, sp] of Object.entries(set.speakers || {})) { const v = pickVoice(sp.accent, sp.gender, used); this.voices[name] = v; if (v) used.push(v.name); }
  }
  async play(from = this.idx) {
    stopSpeaking(); const tok = ++this.token; this.playing = true; this.idx = from; this.onState?.('playing');
    try {
      for (; this.idx < this.set.script.length; this.idx++) {
        if (tok !== this.token) return;
        const [who, text] = this.set.script[this.idx]; this.onLine?.(this.idx);
        const sp = this.set.speakers?.[who] || {};
        await speak(text, { voice: this.voices[who], accent: sp.accent, gender: sp.gender, rate: this.rate });
        if (tok !== this.token) return;
        await new Promise(r => setTimeout(r, 350));
      }
      this.playing = false; this.finished = true; this.onState?.('ended');
    } catch (e) { this.playing = false; this.onState?.('error', e); }
  }
  pause() { this.token++; stopSpeaking(); this.playing = false; this.onState?.('paused'); }
  setRate(r) { this.rate = r; if (this.playing) this.play(this.idx); }
  stop() { this.token++; stopSpeaking(); this.playing = false; }
}

// ---------------------------------------------------------------- recording + recognition
export const sttSupported = () => !!(window.SpeechRecognition || window.webkitSpeechRecognition);
export const micSupported = () => !!navigator.mediaDevices?.getUserMedia;

export async function micPermission() {
  try { const p = await navigator.permissions?.query({ name: 'microphone' }); return p?.state || 'prompt'; } catch { return 'prompt'; }
}

export class Recorder {
  constructor({ onLevel, onTranscript, onSilence, silenceMs = 1300, lang = 'en-GB', continuous = true } = {}) {
    this.continuous = continuous;
    this.onLevel = onLevel;
    this.onTranscript = onTranscript;
    this.onSilence = onSilence;
    this.silenceMs = silenceMs;
    this.lang = lang;
  }
  async start() {
    if (!micSupported()) throw Object.assign(new Error('This browser cannot access a microphone. On a phone, open the app over https.'), { code: 'unsupported' });
    try { this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
    catch (e) { throw Object.assign(new Error(e.name === 'NotAllowedError' ? 'Microphone permission was denied.' : `Microphone unavailable: ${e.message}`), { code: e.name === 'NotAllowedError' ? 'denied' : 'unavailable' }); }
    if (this.cancelled) {
      this.stream.getTracks().forEach(track => track.stop());
      throw new Error('Recording was cancelled.');
    }
    this.t0 = performance.now(); this.finals = []; this.interim = ''; this.confs = []; this.pauses = []; this.stopped = false;
    // audio recording for playback (kept in memory on this device only)
    this.chunks = [];
    try { this.mr = new MediaRecorder(this.stream); this.mr.ondataavailable = e => e.data.size && this.chunks.push(e.data); this.mr.start(); } catch { this.mr = null; }
    // level meter + pause detection
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      try {
        this.ac = new AC();
        const src = this.ac.createMediaStreamSource(this.stream);
        this.an = this.ac.createAnalyser();
        this.an.fftSize = 1024;
        src.connect(this.an);
      } catch { this.an = null; }
    }
    const buf = new Float32Array(this.an?.fftSize || 0); let noise = 0.01, speaking = false, silenceStart = null, spokeOnce = false;
    let silenceReported = false;
    const reportSilence = () => {
      if (this.stopped || silenceReported || !this.onSilence) return;
      silenceReported = true;
      this.onSilence();
    };
    const tick = () => {
      if (this.stopped) return;
      this.an.getFloatTimeDomainData(buf); let s = 0; for (const x of buf) s += x * x; const rms = Math.sqrt(s / buf.length);
      if (!speaking) noise = noise * 0.98 + rms * 0.02;
      const th = Math.max(0.015, noise * 2.5);
      const now = performance.now();
      if (rms > th) { if (silenceStart && spokeOnce) { const d = (now - silenceStart) / 1000; if (d >= 1) this.pauses.push(d); } silenceStart = null; speaking = true; spokeOnce = true; }
      else { if (speaking) silenceStart = now; speaking = false; }
      if (spokeOnce && silenceStart !== null && now - silenceStart >= this.silenceMs) reportSilence();
      this.onLevel?.(Math.min(1, rms / 0.15));
      if (!this.stopped) this.raf = requestAnimationFrame(tick);
    };
    if (this.an) tick();
    // speech recognition (auto-restarts because browsers stop after silence)
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) {
      this.sr = new SR(); this.sr.lang = this.lang; this.sr.continuous = this.continuous; this.sr.interimResults = true; this.sr.maxAlternatives = 1;
      this.sr.onresult = e => {
        let interim = '';
        for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; if (r.isFinal) { this.finals.push(r[0].transcript.trim()); if (r[0].confidence > 0) this.confs.push(r[0].confidence); } else interim += r[0].transcript; }
        this.interim = interim; this.onTranscript?.(this.transcript(true));
      };
      this.sr.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') this.srError = 'Speech recognition was blocked by the browser.'; else if (e.error === 'network') this.srError = 'Speech recognition needs an internet connection in this browser (Chrome/Edge use an online service).'; };
      this.sr.onspeechend = () => {
        if (!this.an || this.ac.state !== 'running') reportSilence();
      };
      this.sr.onend = () => { if (this.continuous && !this.stopped) { try { this.sr.start(); } catch { } } };
      try { this.sr.start(); } catch { }
    }
    return this;
  }
  transcript(withInterim = false) { return [...this.finals, ...(withInterim && this.interim ? [this.interim] : [])].join(' ').replace(/\s+/g, ' ').trim(); }
  cancel() {
    this.cancelled = true;
    this.stopped = true;
    cancelAnimationFrame(this.raf);
    try { this.sr?.abort(); } catch {}
    try { if (this.mr?.state === 'recording') this.mr.stop(); } catch {}
    this.stream?.getTracks().forEach(track => track.stop());
    this.ac?.close().catch(() => {});
  }
  async stop() {
    this.stopped = true; cancelAnimationFrame(this.raf);
    const dur = (performance.now() - this.t0) / 1000;
    const recognition = this.sr ? new Promise(resolve => {
      try { this.sr.stop(); } catch { }
      setTimeout(resolve, 700);
    }) : Promise.resolve();
    let url = null;
    if (this.mr && this.mr.state !== 'inactive') {
      await new Promise(resolve => { this.mr.onstop = resolve; this.mr.stop(); });
      url = URL.createObjectURL(new Blob(this.chunks, { type: this.mr.mimeType || 'audio/webm' }));
    }
    this.stream.getTracks().forEach(track => track.stop());
    try { await this.ac?.close(); } catch { }
    await recognition;
    if (this.interim) { this.finals.push(this.interim); this.interim = ''; }
    return { transcript: this.transcript(), durationSec: dur, pauses: this.pauses, confidence: this.confs.length ? this.confs.reduce((a, c) => a + c, 0) / this.confs.length : null, audioUrl: url, srError: this.srError || (this.sr ? null : 'Speech recognition is not supported in this browser.') };
  }
}
