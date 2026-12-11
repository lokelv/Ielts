
import { $, confirmDialog, html, icon, setHTML, toast } from '../ui.js';

export function parseYouTubeLink(input) {
  let url;
  try { url = new URL(input.trim()); } catch { return null; }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port) return null;
  const path = url.pathname.split('/').filter(Boolean);
  const host = url.hostname.toLowerCase();
  let id;
  if (host === 'youtu.be') id = path.length === 1 ? path[0] : null;
  else if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com'].includes(host)) {
    if (url.pathname === '/watch') id = url.searchParams.get('v');
    else if (path.length === 2 && ['embed', 'shorts', 'live'].includes(path[0])) id = path[1];
  }
  if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{11}$/.test(id)) return null;
  const time = url.searchParams.get('t') || url.searchParams.get('start') || '';
  const parts = time.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/i);
  const seconds = /^\d+$/.test(time) ? Number(time) : parts ? 3600 * (parts[1] || 0) + 60 * (parts[2] || 0) + Number(parts[3] || 0) : 0;
  return { id, seconds: Number.isSafeInteger(seconds) && seconds <= 86400 ? seconds : 0 };
}

function videoLinks(video) {
  const embed = new URL('https://www.youtube-nocookie.com/embed/' + video.id);
  embed.searchParams.set('playsinline', '1');
  const watch = new URL('https://www.youtube.com/watch');
  watch.searchParams.set('v', video.id);
  if (video.seconds) {
    embed.searchParams.set('start', video.seconds);
    watch.searchParams.set('t', video.seconds + 's');
  }
  return { embed: embed.href, watch: watch.href };
}

const normalize = answer => String(answer ?? '').normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ');

export function scoreAnswerSheet(answers, key) {
  const lines = key.trim().split(/\r?\n/);
  if (lines.length !== answers.length) return null;
  return answers.map((answer, i) => {
    const alternatives = lines[i].replace(/^\s*\d{1,2}[.):]\s*/, '').split('|').map(normalize).filter(Boolean);
    return { answer, alternatives, correct: alternatives.includes(normalize(answer)) };
  });
}

function timerText(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export function youtubeListening(el, accountId) {
  const storageKey = 'ielts-coach:youtube:' + location.pathname + ':' + accountId;
  let test = null;
  let interval;
  let testOpen = true;
  let storageAvailable = true;
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && /^[a-zA-Z0-9_-]{11}$/.test(saved.video?.id)
      && Number.isSafeInteger(saved.video.seconds) && saved.video.seconds >= 0 && saved.video.seconds <= 86400
      && Array.isArray(saved.answers) && saved.answers.length >= 1 && saved.answers.length <= 40
      && saved.answers.every(answer => typeof answer === 'string') && Number.isFinite(saved.endAt)) test = saved;
  } catch { storageAvailable = false; }

  function save() {
    try {
      if (test) localStorage.setItem(storageKey, JSON.stringify(test));
      else localStorage.removeItem(storageKey);
    } catch {
      if (storageAvailable) toast('This browser could not save your YouTube answer sheet.', 'bad');
      storageAvailable = false;
    }
  }

  function finish(timedOut = false) {
    if (!test || test.finished) return;
    clearInterval(interval);
    test.finished = true;
    test.timedOut = timedOut;
    save();
    draw();
  }

  function showSetup() {
    setHTML(el, html`
      <div class="row between mb"><h1>YouTube Listening</h1><a class="btn secondary" href="#/listening">Built-in practice</a></div>
      <form class="card stack" id="yt-setup">
        <p>Paste an IELTS Listening video. Follow its questions on the video or a separate worksheet and enter your answers here.</p>
        <label class="field"><span>YouTube link</span><input class="input" name="link" type="url" required placeholder="https://www.youtube.com/watch?v=…" maxlength="2048"></label>
        <div class="grid g2">
          <label class="field"><span>Questions</span><input class="input" name="questions" type="number" min="1" max="40" step="1" value="40" required></label>
          <label class="field"><span>Time limit (minutes)</span><input class="input" name="minutes" type="number" min="1" max="120" step="1" value="30" required></label>
        </div>
        <p class="small muted">Use 40 questions for a full test or set your own count for a single section. You can enter the video’s answer key after submitting.</p>
        <p class="notice bad" id="yt-error" role="alert" hidden></p>
        <div><button class="btn">${icon('play', 'width="16" height="16"')} Start timed practice</button></div>
      </form>`);
    $('#yt-setup', el).onsubmit = event => {
      event.preventDefault();
      const form = event.currentTarget;
      const video = parseYouTubeLink(form.elements.link.value);
      if (!video) {
        const error = $('#yt-error', el);
        error.hidden = false;
        error.textContent = 'Enter a link to a specific YouTube video.';
        form.elements.link.focus();
        return;
      }
      const questions = form.elements.questions.valueAsNumber;
      const minutes = form.elements.minutes.valueAsNumber;
      if (!Number.isInteger(questions) || questions < 1 || questions > 40 || !Number.isInteger(minutes) || minutes < 1 || minutes > 120) return;
      test = { video, answers: Array(questions).fill(''), endAt: Date.now() + minutes * 60000 };
      save();
      draw();
    };
  }

  function showResults() {
    const watch = videoLinks(test.video).watch;
    setHTML(el, html`
      <div class="row between mb"><h1>YouTube Listening results</h1><button class="btn secondary" id="yt-new">New YouTube test</button></div>
      <div class="card stack mb">
        <p><strong>${test.timedOut ? 'Time is up.' : 'Answer sheet submitted.'}</strong> ${test.answers.filter(answer => answer.trim()).length} of ${test.answers.length} answered.</p>
        <a href="${watch}" target="_blank" rel="noopener noreferrer">Review the video on YouTube ↗</a>
        <form id="yt-grade" class="stack">
          <label class="field"><span>Answer key (optional)</span>
            <textarea class="input" name="key" rows="5" maxlength="12000" placeholder="1. B&#10;2. museum&#10;3. 9:30 | 9.30">${test.key || ''}</textarea>
          </label>
          <p class="small muted">Paste or type one answer per line in question order. Separate accepted alternatives with |.</p>
          <div><button class="btn secondary">Check answers</button></div>
        </form>
      </div>
      <div class="card" id="yt-results" aria-live="polite"></div>`);
    const results = $('#yt-results', el);
    function showScore(rows) {
      setHTML(results, html`
        <h2>${rows ? `${rows.filter(row => row.correct).length} / ${test.answers.length} correct` : 'Your answers'}</h2>
        ${rows ? html`<p class="small muted">Score based on the answer key you entered.</p>` : ''}
        <ol>${test.answers.map((answer, i) => html`<li>${answer || '—'}${rows ? html` <strong>${rows[i].correct ? '✓ Correct' : '✗ Expected ' + rows[i].alternatives.join(' or ')}</strong>` : ''}</li>`)}</ol>`);
    }
    showScore(test.key ? scoreAnswerSheet(test.answers, test.key) : null);
    $('#yt-grade', el).onsubmit = event => {
      event.preventDefault();
      const key = event.currentTarget.elements.key.value;
      const rows = scoreAnswerSheet(test.answers, key);
      if (!key.trim() || !rows || rows.some(row => !row.alternatives.length)) {
        toast('Enter one answer per line for all ' + test.answers.length + ' questions.', 'bad');
        return;
      }
      test.key = key;
      save();
      showScore(rows);
    };
    $('#yt-new', el).onclick = async () => {
      if (!await confirmDialog('Replace this answer sheet with a new test?', { title: 'New YouTube test', ok: 'Start over' }) || !testOpen) return;
      test = null;
      save();
      draw();
    };
  }

  function draw() {
    if (!test) return showSetup();
    if (test.finished) return showResults();
    if (Date.now() >= test.endAt) return finish(true);
    const { embed, watch } = videoLinks(test.video);
    setHTML(el, html`
      <div class="row between mb"><h1>YouTube Listening</h1><div class="row"><strong id="yt-clock" aria-label="Time remaining"></strong><button class="btn" id="yt-submit">Submit answers</button></div></div>
      <div class="grid youtube-listening-grid">
        <section class="card youtube-listening-video" aria-label="Listening video">
          <iframe src="${embed}" title="YouTube IELTS Listening video" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>
          <p class="small muted">Press play when ready. If the video can’t play here, <a href="${watch}" target="_blank" rel="noopener noreferrer">open it on YouTube ↗</a>. Your timer and answers will stay here.</p>
        </section>
        <section class="card" aria-label="Answer sheet">
          <h2>Answer sheet</h2>
          <p id="yt-count" class="small muted"></p>
          <div class="youtube-answer-grid">${test.answers.map((answer, i) => html`
            <label class="field"><span>Question ${i + 1}</span><input class="input" data-answer="${i}" value="${answer}" maxlength="200" autocomplete="off" spellcheck="false"></label>`)}</div>
        </section>
      </div>`);
    const clock = $('#yt-clock', el);
    const count = $('#yt-count', el);
    const refreshCount = () => { count.textContent = test.answers.filter(answer => answer.trim()).length + ' of ' + test.answers.length + ' answered'; };
    refreshCount();
    el.oninput = event => {
      if (event.target.dataset.answer === undefined || !test || test.finished) return;
      if (Date.now() >= test.endAt) return finish(true);
      test.answers[Number(event.target.dataset.answer)] = event.target.value;
      save();
      refreshCount();
    };
    $('#yt-submit', el).onclick = async () => {
      if (await confirmDialog('Finish this YouTube listening test and show your answers?', { title: 'Submit answers', ok: 'Submit' }) && testOpen) finish(Date.now() >= test.endAt);
    };
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((test.endAt - Date.now()) / 1000));
      clock.textContent = timerText(seconds);
      if (seconds === 0) finish(true);
    };
    interval = setInterval(tick, 500);
    tick();
  }

  draw();
  return { cleanup() { testOpen = false; clearInterval(interval); el.oninput = null; } };
}
