
import { $, confirmDialog, html, icon, setHTML, toast } from '../ui.js';
import { numberedAnswers, readAnswerImages } from './answer-key-ocr.js';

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


export function parseQuestionSheet(text) {
  const questions = new Map();
  const instructions = [];
  let number = null;
  for (const raw of text.normalize('NFKC').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const start = line.match(/^(?:Q(?:uestion)?\s*)?(\d{1,2})(?:\s*[.):–—-]\s*|[ \t]+)(\S.*)$/i);
    if (start && Number(start[1]) >= 1 && Number(start[1]) <= 40) {
      number = Number(start[1]);
      questions.set(number, start[2]);
    } else if (number === null) {
      instructions.push(line);
    } else {
      questions.set(number, questions.get(number) + '\n' + line);
    }
  }
  return { questions, instructions: instructions.join('\n') };
}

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

export function youtubeListening(el, accountId, { reading = false } = {}) {
  const title = reading ? 'Custom Reading' : 'YouTube Listening';
  const home = reading ? '#/reading' : '#/listening';
  const storageKey = 'ielts-coach:' + (reading ? 'custom-reading:' : 'youtube:') + location.pathname + ':' + accountId;
  let test = null;
  let interval;
  let scan;
  let testOpen = true;
  const questionNumber = index => (test?.firstQuestion || 1) + index;
  let storageAvailable = true;
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && (reading ? typeof saved.passage === 'string' && !!saved.passage.trim() :
      /^[a-zA-Z0-9_-]{11}$/.test(saved.video?.id) && Number.isSafeInteger(saved.video.seconds) && saved.video.seconds >= 0 && saved.video.seconds <= 86400)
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


  function bindScanner(input, status, mode, receive) {
    input.onchange = async () => {
      const files = [...input.files];
      if (!files.length || scan) return;
      const isText = file => mode === 'questions' && (file.type === 'text/plain' || /\.txt$/i.test(file.name));
      if (files.length > 10 || files.some(file => (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) && !isText(file)) || file.size > 10 * 1024 * 1024)) {
        status.textContent = 'Choose up to 10 supported files, each under 10 MB.';
        input.value = '';
        return;
      }
      const controller = new AbortController();
      scan = controller;
      input.disabled = true;
      status.textContent = 'Loading the text reader…';
      try {
        const imageFiles = files.filter(file => !isText(file));
        const parts = await Promise.all(files.filter(isText).map(file => file.text()));
        if (imageFiles.length) parts.push(await readAnswerImages(imageFiles, {
          mode,
          signal: controller.signal,
          onPage: page => { status.textContent = 'Reading screenshot ' + page + ' of ' + imageFiles.length + '…'; }
        }));
        if (testOpen && !controller.signal.aborted) receive(parts.join('\n\n').trim());
      } catch {
        if (testOpen && !controller.signal.aborted) status.textContent = 'The screenshot could not be read. Try again or paste the text.';
      } finally {
        if (scan === controller) scan = null;
        input.disabled = false;
        input.value = '';
      }
    };
  }

  function showSetup() {
    setHTML(el, html`
      <div class="row between mb"><h1>${title}</h1><a class="btn secondary" href="${home}">Built-in practice</a></div>
      <form class="card stack" id="yt-setup">

        ${reading ? html`
          <label class="field"><span>Upload passage screenshots or text files</span><input class="input" id="yt-passage-images" type="file" accept="image/png,image/jpeg,image/webp,.txt,text/plain" multiple></label>
          <p class="small muted" id="yt-passage-status" role="status">Paste or upload your reading passage, then review its text.</p>
          <label class="field"><span>Reading passage</span><textarea class="input" name="passage" rows="7" maxlength="40000" required></textarea></label>`
        : html`<p>Paste an IELTS Listening video. Follow its questions on the video or a separate worksheet and enter your answers here.</p>
        <label class="field"><span>YouTube link</span><input class="input" name="link" type="url" required placeholder="https://www.youtube.com/watch?v=…" maxlength="2048"></label>`}
        <div class="grid g2">
          <label class="field"><span>Questions</span><input class="input" name="questions" type="number" min="1" max="40" step="1" value="40" required></label>
          <label class="field"><span>Time limit (minutes)</span><input class="input" name="minutes" type="number" min="1" max="120" step="1" value="${reading ? 20 : 30}" required></label>
        </div>

        <details class="yt-question-import" ${reading ? 'open' : ''}>
          <summary>Add your questions${reading ? '' : ' (optional)'}</summary>
          <div class="stack mt">
            <label class="field"><span>Upload question screenshots or text files</span>
              <input class="input" id="yt-question-images" type="file" accept="image/png,image/jpeg,image/webp,.txt,text/plain" multiple>
            </label>
            <p class="small muted" id="yt-question-status" role="status">You can upload several screenshots or paste the questions. Review any scanned text before starting.</p>
            <label class="field"><span>Question text</span>
              <textarea class="input" name="questionText" rows="6" maxlength="24000" placeholder="Write ONE WORD AND/OR A NUMBER.&#10;1. Preferred area: near the _____&#10;2. Maximum rent: $ _____ per month"></textarea>
            </label>
          </div>
        </details>
        <p class="small muted">Use 40 questions for a full test or set your own count for a single section. You can enter the video’s answer key after submitting.</p>
        <p class="notice bad" id="yt-error" role="alert" hidden></p>
        <div><button class="btn">${icon('play', 'width="16" height="16"')} Start timed practice</button></div>
      </form>`);

    const setup = $('#yt-setup', el);
    const questionsInput = setup.elements.questionText;
    const questionStatus = $('#yt-question-status', el);
    function showQuestionCount() {
      const { questions } = parseQuestionSheet(questionsInput.value);
      if (!questions.size) {
        if (questionsInput.value.trim()) questionStatus.textContent = 'Start each question with its number, such as 1. or 11.';
        return;
      }
      const first = Math.min(...questions.keys());
      const last = Math.max(...questions.keys());
      setup.elements.questions.value = last - first + 1;
      questionStatus.textContent = questions.size + ' question prompts found. Review questions ' + first + '–' + last + ' before starting.';
    }
    questionsInput.addEventListener('change', showQuestionCount);
    bindScanner($('#yt-question-images', el), questionStatus, 'questions', text => {
      if (!text) {
        questionStatus.textContent = 'No text could be read. Try a closer screenshot or paste the questions.';
        return;
      }
      questionsInput.value = [questionsInput.value.trim(), text].filter(Boolean).join('\n\n').slice(0, 24000);
      showQuestionCount();
    });
    if (reading) {
      const passage = setup.elements.passage;
      const status = $('#yt-passage-status', el);
      bindScanner($('#yt-passage-images', el), status, 'questions', text => {
        if (!text) { status.textContent = 'No text was found. Try a clearer screenshot or paste the passage.'; return; }
        const full = [passage.value.trim(), text].filter(Boolean).join('\n\n');
        passage.value = full.slice(0, passage.maxLength);
        status.textContent = full.length > passage.maxLength ? 'The passage reached its size limit. Review the text.' : 'Passage imported. Review it before starting.';
      });
    }
    setup.onsubmit = event => {
      event.preventDefault();
      const form = event.currentTarget;
      if (scan) return;
      const video = reading ? null : parseYouTubeLink(form.elements.link.value);
      if (!reading && !video) {
        const error = $('#yt-error', el);
        error.hidden = false;
        error.textContent = 'Enter a link to a specific YouTube video.';
        form.elements.link.focus();
        return;
      }
      const questions = form.elements.questions.valueAsNumber;
      const minutes = form.elements.minutes.valueAsNumber;
      if (!Number.isInteger(questions) || questions < 1 || questions > 40 || !Number.isInteger(minutes) || minutes < 1 || minutes > 120) return;
      const passage = reading ? form.elements.passage.value.trim() : '';
      if (reading && !passage) { toast('Enter a reading passage before starting.', 'bad'); return; }
      const imported = parseQuestionSheet(form.elements.questionText.value);
      const firstQuestion = imported.questions.size ? Math.min(...imported.questions.keys()) : 1;
      const highest = imported.questions.size ? Math.max(...imported.questions.keys()) : firstQuestion;
      if ((reading || form.elements.questionText.value.trim()) && (!imported.questions.size || highest >= firstQuestion + questions || firstQuestion + questions > 41)) {
        const error = $('#yt-error', el);
        error.hidden = false;
        error.textContent = 'Check the question numbering and count. Use numbers from 1 to 40 and include room for every imported question.';
        form.elements.questionText.focus();
        return;
      }
      test = {
        video, passage, firstQuestion, answers: Array(questions).fill(''),
        questions: Array.from({ length: questions }, (_, index) => imported.questions.get(firstQuestion + index) || ''),
        instructions: imported.instructions, flags: [], endAt: Date.now() + minutes * 60000
      };
      save();
      draw();
    };
  }

  function showResults() {
    const watch = reading ? '' : videoLinks(test.video).watch;
    setHTML(el, html`
      <div class="row between mb"><h1>${title} results</h1><button class="btn secondary" id="yt-new">New test</button></div>
      <div class="card stack mb">
        <p><strong>${test.timedOut ? 'Time is up.' : 'Answer sheet submitted.'}</strong> ${test.answers.filter(answer => answer.trim()).length} of ${test.answers.length} answered.</p>
        ${watch ? html`<a href="${watch}" target="_blank" rel="noopener noreferrer">Review the video on YouTube ↗</a>` : ''}
        <form id="yt-grade" class="stack">
          <label class="field"><span>Read answer key from screenshots</span>
            <input class="input" id="yt-key-images" type="file" accept="image/png,image/jpeg,image/webp" multiple>
          </label>
          <p class="small muted" id="yt-scan-status" role="status">Add a clear screenshot of the numbered answers. The image is read on this device.</p>
          <label class="field"><span>Answer key (optional)</span>
            <textarea class="input" name="key" rows="5" maxlength="12000" placeholder="1. B&#10;2. museum&#10;3. 9:30 | 9.30">${test.key || ''}</textarea>
          </label>
          <p class="small muted">Paste or type one answer per line in question order. Separate accepted alternatives with |.</p>
          <div><button class="btn secondary">Check answers</button></div>
        </form>
      </div>
      <div class="card" id="yt-results" aria-live="polite"></div>`);
    const results = $('#yt-results', el);

    const scanStatus = $('#yt-scan-status', el);
    const grade = $('#yt-grade', el);
    const keyInput = grade.elements.key;
    bindScanner($('#yt-key-images', el), scanStatus, 'answers', text => {
      const count = test.answers.length;
      const first = questionNumber(0);
      const read = numberedAnswers(text, count, first);
      const current = numberedAnswers(keyInput.value, count, first);
      const prior = scoreAnswerSheet(Array(count).fill(''), keyInput.value);
      if (prior) prior.forEach((row, i) => {
        if (!current.has(first + i) && row.alternatives.length) current.set(first + i, row.alternatives.join(' | '));
      });
      if (read.size) {
        for (const [number, answer] of read) if (!current.has(number)) current.set(number, answer);
        keyInput.value = Array.from({ length: count }, (_, i) => (first + i) + '. ' + (current.get(first + i) || '')).join('\n');
        scanStatus.textContent = current.size + ' of ' + count + ' answers filled. Review or correct the text before checking your score.';
      } else if (!keyInput.value.trim() && text) {
        keyInput.value = text;
        scanStatus.textContent = 'Text was found. Arrange it as one answer per line before checking your score.';
      } else {
        scanStatus.textContent = 'No numbered answers were found. Try a closer screenshot of the answer list.';
      }
    });

    function showScore(rows) {
      setHTML(results, html`
        <h2>${rows ? `${rows.filter(row => row.correct).length} / ${test.answers.length} correct` : 'Your answers'}</h2>
        ${rows ? html`<p class="small muted">Score based on the answer key you entered.</p>` : ''}
        <ol start="${questionNumber(0)}">${test.answers.map((answer, i) => html`<li>${answer || '—'}${rows ? html` <strong>${rows[i].correct ? '✓ Correct' : '✗ Expected ' + rows[i].alternatives.join(' or ')}</strong>` : ''}</li>`)}</ol>`);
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
      if (!await confirmDialog('Replace this answer sheet with a new test?', { title: 'New test', ok: 'Start over' }) || !testOpen) return;
      scan?.abort();
      scan = null;
      test = null;
      save();
      draw();
    };
  }

  function draw() {
    if (!test) return showSetup();
    if (test.finished) return showResults();
    if (Date.now() >= test.endAt) return finish(true);
    const links = reading ? null : videoLinks(test.video);
    setHTML(el, html`
      <div class="row between mb"><h1>${title}</h1><div class="row"><strong id="yt-clock" aria-label="Time remaining"></strong><button class="btn" id="yt-submit">Submit answers</button></div></div>
      <div class="grid youtube-listening-grid">
        ${reading ? html`<section class="card youtube-listening-video yt-reading-passage" aria-label="Reading passage"><h2>Passage</h2><div class="yt-prompt">${test.passage}</div></section>` : html`<section class="card youtube-listening-video" aria-label="Listening video">
          <iframe src="${links.embed}" title="YouTube IELTS Listening video" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>
          <p class="small muted">Press play when ready. If the video can’t play here, <a href="${links.watch}" target="_blank" rel="noopener noreferrer">open it on YouTube ↗</a>. Your timer and answers will stay here.</p>
        </section>`}
        <section class="card" aria-label="Answer sheet">
          <h2>Answer sheet</h2>
          <p id="yt-count" class="small muted"></p>
          ${test.instructions ? html`<div class="instr yt-prompt">${test.instructions}</div>` : ''}
          <div class="youtube-answer-grid ${test.questions?.some(Boolean) ? 'yt-imported' : ''}">${test.answers.map((answer, i) => html`
            <div class="yt-answer">
              <div class="row between">
                <label for="yt-answer-${i}"><strong>${questionNumber(i)}.</strong> <span class="yt-prompt">${test.questions?.[i] || 'Answer'}</span></label>
                <button class="flag ${test.flags?.includes(i) ? 'on' : ''}" data-flag="${i}" aria-label="Flag question ${questionNumber(i)} for review" aria-pressed="${test.flags?.includes(i) ? 'true' : 'false'}">${icon('flag', 'width="16" height="16"')}</button>
              </div>
              <input class="input" id="yt-answer-${i}" aria-label="Question ${questionNumber(i)}" data-answer="${i}" value="${answer}" maxlength="200" autocomplete="off" spellcheck="false">
            </div>`)}</div>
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
    $('.youtube-answer-grid', el).onclick = event => {
      const button = event.target.closest('[data-flag]');
      if (!button || test.finished) return;
      const index = Number(button.dataset.flag);
      const flags = new Set(test.flags || []);
      if (flags.has(index)) flags.delete(index);
      else flags.add(index);
      test.flags = [...flags];
      button.classList.toggle('on', flags.has(index));
      button.setAttribute('aria-pressed', String(flags.has(index)));
      save();
    };
    $('#yt-submit', el).onclick = async () => {
      if (await confirmDialog('Finish this practice test and show your answers?', { title: 'Submit answers', ok: 'Submit' }) && testOpen) finish(Date.now() >= test.endAt);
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
  return { cleanup() { testOpen = false; scan?.abort(); clearInterval(interval); el.oninput = null; } };
}
