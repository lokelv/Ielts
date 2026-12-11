import { get, post } from '../api.js';
import { html, setHTML, $, fresh, icon, toast, loading, errorBox, modal, debounce, cap } from '../ui.js';
import { speak, ttsSupported } from '../speech.js';
import { wordSuggestions } from './word-suggestions.js';
import { pronunciation } from './pronunciation.js';

function flashcard(c) {
  return html`<div class="flash"><div class="flash-inner" tabindex="0" role="button" aria-label="Flip card"><div class="flash-face"><div class="word">${c.word}</div><div class="muted">${c.pos || ''}</div><p class="small faint mt">Try to recall the meaning, then tap to check.</p></div>
          <div class="flash-face flash-back"><div class="row between"><strong style="font-size:1.3rem">${c.word}</strong>${ttsSupported() ? html`<button class="icon-btn" data-say="${c.word}" aria-label="Pronounce">${icon('volume')}</button>` : ''}</div>
            <p><em>${c.pos || ''}</em> — ${c.definition || ''}</p>${c.example ? html`<p class="small">“${c.example}”</p>` : ''}
            ${c.synonyms?.length ? html`<p class="small"><strong>Synonyms:</strong> ${c.synonyms.join(', ')}</p>` : ''}${c.antonyms?.length ? html`<p class="small"><strong>Opposites:</strong> ${c.antonyms.join(', ')}</p>` : ''}${c.collocations?.length ? html`<p class="small"><strong>Collocations:</strong> ${c.collocations.join(', ')}</p>` : ''}${c.topic ? html`<span class="chip">${c.topic}</span>` : ''}</div></div></div>`;
}

function wireFlashcard(root, reveal) {
  const flash = $('.flash', root);
  function flip() {
    if (reveal) {
      flash.classList.add('flipped');
      reveal();
    } else flash.classList.toggle('flipped');
  }
  flash.addEventListener('click', e => {
    const audio = e.target.closest('[data-say]');
    if (audio) speak(audio.dataset.say, { accent: 'en-GB' }).catch(() => {});
    else flip();
  });
  flash.querySelector('.flash-inner').addEventListener('keydown', e => {
    if (e.target !== e.currentTarget || !['Enter', ' '].includes(e.key)) return;
    e.preventDefault();
    flip();
  });
}

async function myWords(el) {
  setHTML(el, html`
    <form id="word-lookup" class="row mb">
      <input class="input" id="lookup-word" aria-label="Word or phrase" placeholder="Enter a word or phrase" maxlength="60" required style="max-width:320px">
      <button class="btn secondary">Look up</button>
    </form>
    <div id="lookup-result" aria-live="polite"></div>
    <h2>Saved words</h2>
    <div id="saved-words"></div>`);
  const list = $('#saved-words', el);
  const input = $('#lookup-word', el);
  const result = $('#lookup-result', el);
  async function loadSaved() {
    const words = await get('/vocab/browse?saved=1');
    words.sort((a, b) => b.card.id - a.card.id);
    setHTML(list, words.length ? html`<div class="stack">${words.map((word, i) => html`
      <div class="row">
        <button class="btn secondary" data-open="${i}">${word.word}</button>
        <button class="btn ghost sm" data-remove="${i}" aria-label="Remove ${word.word}">Remove</button>
      </div>`)}</div>` : html`<p class="muted">Look up a word and add it to start your list.</p>`);
    list.onclick = async e => {
      const open = e.target.closest('[data-open]');
      if (open) {
        const word = words[+open.dataset.open];
        const dialog = modal(html`<button class="btn ghost sm mb" data-close>Close</button>${flashcard(word)}<a class="btn secondary mt" data-close href="#/vocabulary?tab=pronunciation&word=${encodeURIComponent(word.word)}">Practise pronunciation</a>`, { wide: true });
        dialog.el.setAttribute('aria-label', word.word + ' flashcard');
        wireFlashcard(dialog.el);
        return;
      }
      const remove = e.target.closest('[data-remove]');
      if (!remove || remove.disabled) return;
      remove.disabled = true;
      try {
        await post('/vocab/unsave', { word: words[+remove.dataset.remove].word });
        await loadSaved();
      } catch (error) {
        toast(error.message, 'bad');
        remove.disabled = false;
      }
    };
  }

  $('#word-lookup', el).addEventListener('submit', async e => {
    e.preventDefault();
    const word = input.value.trim();
    const button = e.currentTarget.querySelector('button');
    if (!word || button.disabled) return;
    button.disabled = true;
    input.readOnly = true;
    setHTML(result, html`<p class="muted">Looking up ${word}…</p>`);
    let entry;
    try {
      entry = await post('/vocab/lookup', { word, dictionary: true });
    } catch (error) {
      entry = { note: error.message };
    } finally {
      button.disabled = false;
      input.readOnly = false;
    }
    setHTML(result, html`
      <form class="card mb" id="save-word">
        <h3>${word}</h3>
        <p class="small muted">${entry.note || { bank: 'Built-in word bank', dictionary: 'Free Dictionary API', ai: 'Local AI definition' }[entry.source] || 'Enter your own definition.'}</p>
        <label class="field"><span>Definition</span><textarea class="input" name="definition" maxlength="300" required ${entry.source === 'bank' ? 'readonly' : ''}>${entry.definition || ''}</textarea></label>
        <label class="field"><span>Example sentence</span><input class="input" name="example" maxlength="300" value="${entry.example || ''}" ${entry.source === 'bank' ? 'readonly' : ''}></label>
        <button class="btn">Add to My words</button>
      </form>`);
    $('#save-word', result).addEventListener('submit', async event => {
      event.preventDefault();
      const form = event.currentTarget;
      const fields = new FormData(form);
      const definition = fields.get('definition').trim();
      if (!definition) return toast('Enter a definition before adding the word.', 'bad');
      const save = form.querySelector('button');
      save.disabled = true;
      try {
        await post('/vocab/save', { ...entry, word, definition, example: fields.get('example').trim() });
        await loadSaved();
        if (input.value.trim() === word) input.value = '';
        if (result.contains(form)) {
          result.innerHTML = '';
          input.focus();
        }
        toast('Added to My words', 'ok');
      } catch (error) {
        toast(error.message, 'bad');
        save.disabled = false;
      }
    });
  });
  input.addEventListener('input', () => { result.innerHTML = ''; });
  wordSuggestions(input, () => $('#word-lookup', el).requestSubmit());
  await loadSaved();
}

export async function render(root, { query }) {
  root = fresh(root);
  let tab = query.tab || 'review';
  const taskId = query.task ? +query.task : null;
  const t0 = Date.now();
  let cleanupPronunciation;
  async function draw() {
    cleanupPronunciation?.();
    cleanupPronunciation = null;
    loading(root);
    setHTML(root, html`<header class="vocabulary-heading"><h1>Vocabulary</h1><p>Find a word, hear it, and save it for review.</p></header><div class="tabs">${[['review', 'Daily review'], ['browse', 'Word bank'], ['saved', 'My words'], ['pronunciation', 'Pronunciation'], ['quiz', 'Quiz']].map(([k, l]) => html`<button class="tab ${tab === k ? 'active' : ''}" data-tab="${k}">${l}</button>`)}</div><div id="vb"></div>`);
    const vb = $('#vb', root);
    if (tab === 'pronunciation') {
      cleanupPronunciation = pronunciation(vb, query.word);
      return;
    }
    try { if (tab === 'review') await review(vb); else if (tab === 'quiz') await quiz(vb); else if (tab === 'saved') await myWords(vb); else await browse(vb); } catch (e) { errorBox(vb, e, draw); }
  }
  root.addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { tab = b.dataset.tab; draw(); } });

  async function review(el) {
    const d = await get(`/vocab/due?limit=${query.count || 20}`);
    let i = 0, cardStart = Date.now(), good = 0;
    const header = html`<div class="row between mb"><span class="small muted">${d.learned} words learned · ${d.totalCards} in your deck · new words today: ${d.newToday}/${d.goal}</span>${taskId ? html`<span class="chip primary">Plan task</span>` : ''}</div>`;
    const done = async () => {
      setHTML(el, html`${header}<div class="card" style="text-align:center;padding:32px"><div style="font-size:2.4rem">✓</div><h2>Review complete</h2><p class="muted">${d.cards.length ? `${good} of ${d.cards.length} recalled well. Cards you found hard will come back sooner.` : 'No cards are due right now. Come back tomorrow, or browse the word bank.'}</p><div class="row" style="justify-content:center"><button class="btn secondary" data-tab="quiz">Take a quiz</button><button class="btn secondary" data-tab="browse">Browse words</button>${taskId ? html`<a class="btn" href="#/plan">Back to plan</a>` : ''}</div></div>`);
      if (taskId) { await post(`/tasks/${taskId}/complete`, { elapsed: Math.round((Date.now() - t0) / 1000), result: { reviewed: d.cards.length, good } }).catch(() => { }); }
    };
    const show = () => {
      if (i >= d.cards.length) return done();
      const c = d.cards[i]; cardStart = Date.now();
      setHTML(el, html`${header}<div class="small muted mb" style="text-align:center">Card ${i + 1} of ${d.cards.length}${c.reps === 0 ? ' · new word' : ''}</div>
        ${flashcard(c)}
        <div class="rate" id="rate" hidden>${[[0, 'Forgot', 'bad'], [1, 'Hard', 'warn'], [2, 'Good', ''], [3, 'Easy', 'ok']].map(([v, l]) => html`<button class="btn ${v < 2 ? 'secondary' : ''}" data-rate="${v}">${l}</button>`)}</div>
        <p class="tiny muted mt" style="text-align:center">Spaced repetition: words you know well appear less often; difficult words return sooner.</p>`);
      wireFlashcard(el, () => { $('#rate', el).hidden = false; });
    };
    el.addEventListener('click', async e => {
      const r = e.target.closest('[data-rate]'); if (!r) return;
      const rating = +r.dataset.rate; if (rating >= 2) good++;
      try { await post('/vocab/review', { id: d.cards[i].id, rating, elapsed: Math.round((Date.now() - cardStart) / 1000) }); } catch (er) { toast(er.message, 'bad'); }
      i++; show();
    });
    show();
  }


  async function browse(el) {
    const topics = await get('/vocab/topics');
    let revision = 0;
    let lookupEntry;
    setHTML(el, html`
      <form class="row mb word-bank-tools" id="word-bank-search">
        <input class="input" id="q" aria-label="Search words or meanings" placeholder="Search any English word" maxlength="60">
        <button class="btn">Search</button>
        <select class="input" id="tp" aria-label="Topic" style="width:auto"><option value="">All topics</option>${topics.map(t => html`<option>${t}</option>`)}</select>
        <select class="input" id="lv" aria-label="Level" style="width:auto"><option value="">Academic + General</option><option value="academic">Academic</option><option value="general">General Training</option></select>
        <button class="btn secondary sm" id="add" type="button">Add your own word</button>
      </form>
      <div id="word-dictionary" aria-live="polite"></div><div id="list"></div>`);
    const input = $('#q', el);
    const topic = $('#tp', el);
    const level = $('#lv', el);
    const list = $('#list', el);
    const dictionary = $('#word-dictionary', el);

    function wordCard(v) {
      return html`<article class="card flat word-bank-card">
        <div class="row between">
          <div><h3>${v.word}</h3><span class="chip">${v.source === 'dictionary' ? 'Dictionary' : v.topic || 'My words'}</span></div>
          <div class="row">
            <a class="btn ghost sm" href="#/vocabulary?tab=pronunciation&word=${encodeURIComponent(v.word)}">Pronounce</a>
            ${v.card?.saved ? html`<button class="btn secondary sm" data-unsave="${v.word}">★ Saved</button>`
              : html`<button class="btn secondary sm" data-save="${v.word}">☆ Save</button>`}
          </div>
        </div>
        <p>${v.pos ? html`<em>${v.pos}</em> · ` : ''}${v.definition || 'Definition unavailable.'}</p>
        ${v.example ? html`<p class="small muted">“${v.example}”</p>` : ''}
        ${v.collocations?.length ? html`<p class="small muted">${v.collocations.join(' · ')}</p>` : ''}
      </article>`;
    }

    async function load() {
      const request = ++revision;
      const word = input.value.trim();
      const lower = word.toLowerCase();
      const current = () => request === revision && input.value.trim() === word && el.isConnected;
      lookupEntry = null;
      setHTML(dictionary, '');
      try {
        const queryString = new URLSearchParams({ q: word, topic: topic.value, level: level.value });
        const items = await get('/vocab/browse?' + queryString);
        if (!current()) return;
        items.sort((a, b) => Number(b.word.toLowerCase() === lower) - Number(a.word.toLowerCase() === lower));
        setHTML(list, items.length ? html`<div class="grid g2">${items.slice(0, 120).map(wordCard)}</div>` : '');
        const needsLookup = lower.length >= 2 && /^[a-z][a-z' -]*$/i.test(word)
          && !items.some(item => item.word.toLowerCase() === lower && item.definition);
        if (!needsLookup) {
          if (!items.length) setHTML(list, html`<p class="empty small">No matching words in this view.</p>`);
          return;
        }
        setHTML(dictionary, html`<p class="small muted">Looking up ${word}…</p>`);
        const entry = await post('/vocab/lookup', { word, dictionary: true, dictionaryOnly: true });
        if (!current()) return;
        if (entry.definition) {
          lookupEntry = entry;
          setHTML(dictionary, html`<div class="mb">${wordCard({ ...entry, card: items.find(item => item.word.toLowerCase() === lower)?.card })}</div>`);
        } else {
          setHTML(dictionary, html`<p class="small muted">No dictionary definition found for “${word}”. Try a suggestion or add your own definition.</p>`);
        }
      } catch (error) {
        if (current()) errorBox(dictionary, error, load);
      }
    }

    const schedule = debounce(load, 520);
    input.addEventListener('input', () => {
      revision++;
      setHTML(dictionary, '');
      schedule();
    });
    $('#word-bank-search', el).onsubmit = event => { event.preventDefault(); load(); };
    wordSuggestions(input, load);
    topic.onchange = load;
    level.onchange = load;

    el.addEventListener('click', async event => {
      const b = event.target.closest('button');
      if (!b) return;
      if (b.dataset.save || b.dataset.unsave) {
        b.disabled = true;
        try {
          if (b.dataset.save) {
            const word = b.dataset.save;
            await post('/vocab/save', lookupEntry?.word === word ? lookupEntry : { word });
            toast('Saved to My words', 'ok');
          } else await post('/vocab/unsave', { word: b.dataset.unsave });
          await load();
        } catch (error) {
          toast(error.message, 'bad');
          b.disabled = false;
        }
        return;
      }
      if (b.id !== 'add') return;
      const m = modal(html`<h3>Add a word</h3><form class="stack" id="custom-word-form">
        <label class="field"><span>Word or phrase</span><input class="input" id="w" value="${input.value.trim()}" maxlength="60" required></label>
        <button class="btn secondary sm" id="lk" type="button">Look up</button>
        <label class="field"><span>Definition</span><textarea class="input" id="def" required maxlength="300"></textarea></label>
        <label class="field"><span>Example sentence</span><input class="input" id="ex" maxlength="300"></label>
        <p class="small muted" id="src" role="status"></p><div class="row"><button class="btn">Save</button><button class="btn ghost" type="button" data-close>Cancel</button></div>
      </form>`);
      const custom = $('#w', m.el);
      const def = $('#def', m.el);
      const ex = $('#ex', m.el);
      const note = $('#src', m.el);
      const lookup = $('#lk', m.el);
      let entry;
      async function getEntry() {
        const word = custom.value.trim();
        if (!word || lookup.disabled) return;
        lookup.disabled = true;
        try {
          entry = await post('/vocab/lookup', { word, dictionary: true });
          if (custom.value.trim() !== word) return;
          def.value = entry.definition || '';
          ex.value = entry.example || '';
          note.textContent = entry.definition ? 'Review the definition before saving.' : 'Enter your own definition.';
        } catch (error) {
          note.textContent = error.message;
        } finally { lookup.disabled = false; }
      }
      lookup.onclick = getEntry;
      wordSuggestions(custom, getEntry);
      $('#custom-word-form', m.el).onsubmit = async event => {
        event.preventDefault();
        const word = custom.value.trim();
        if (!word || !def.value.trim()) return;
        const fields = entry?.word?.toLowerCase() === word.toLowerCase() ? entry : {};
        try {
          await post('/vocab/save', { ...fields, word, definition: def.value.trim(), example: ex.value.trim() });
          m.close();
          toast('Saved to My words', 'ok');
          load();
        } catch (error) { note.textContent = error.message; }
      };
    });
    await load();
  }

  async function quiz(el) {
    const qs = await get('/vocab/quiz'); const results = []; let i = 0; const start = Date.now();
    const show = () => {
      if (i >= qs.length) {
        post('/vocab/quiz', { results, elapsed: Math.round((Date.now() - start) / 1000) }).catch(() => { });
        const c = results.filter(r => r.correct).length;
        setHTML(el, html`<div class="card" style="text-align:center;padding:30px"><h2>${c} / ${qs.length}</h2><p class="muted">Words you missed were added to your mistake notebook and scheduled for review.</p><button class="btn" data-tab="quiz">New quiz</button></div>`); return;
      }
      const q = qs[i];
      setHTML(el, html`<div class="card" style="max-width:640px;margin:0 auto"><div class="small muted mb">Question ${i + 1} of ${qs.length} · ${q.type === 'gap' ? 'Complete the sentence' : 'Which word matches this meaning?'}</div><p style="font-size:1.1rem"><strong>${q.q}</strong></p>${q.type === 'gap' ? html`<p class="small muted">Hint: ${q.hint}</p>` : ''}
        <div class="stack">${q.options.map(o => html`<button class="btn secondary block" data-opt="${o}" style="justify-content:flex-start">${o}</button>`)}</div><div id="fb" class="mt"></div></div>`);
    };
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-opt]'); if (!b || b.disabled) return;
      const q = qs[i]; const ok = b.dataset.opt === q.answer;
      results.push({ word: q.word, q: q.q, given: b.dataset.opt, correct: ok });
      el.querySelectorAll('[data-opt]').forEach(x => { x.disabled = true; if (x.dataset.opt === q.answer) x.style.borderColor = 'var(--ok)'; });
      if (!ok) b.style.borderColor = 'var(--bad)';
      setHTML($('#fb', el), html`<div class="notice ${ok ? 'ok' : 'bad'}">${ok ? 'Correct!' : `The answer is "${q.answer}".`} <button class="btn sm" id="nx">Next</button></div>`);
      $('#nx', el).addEventListener('click', () => { i++; show(); });
    });
    show();
  }
  draw();
  return { cleanup: () => cleanupPronunciation?.() };
}
