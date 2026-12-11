import { get, post } from '../api.js';
import { html, setHTML, $, fresh, icon, toast, loading, errorBox, modal, debounce, cap } from '../ui.js';
import { speak, ttsSupported } from '../speech.js';
import { navigate } from '../app.js';

export async function render(root, { query }) {
  root = fresh(root);
  let tab = query.tab || 'review';
  const taskId = query.task ? +query.task : null;
  const t0 = Date.now();
  async function draw() {
    loading(root);
    setHTML(root, html`<h1>Vocabulary</h1><div class="tabs">${[['review', 'Daily review'], ['browse', 'Word bank'], ['saved', 'My words'], ['quiz', 'Quiz']].map(([k, l]) => html`<button class="tab ${tab === k ? 'active' : ''}" data-tab="${k}">${l}</button>`)}</div><div id="vb"></div>`);
    const vb = $('#vb', root);
    try { if (tab === 'review') await review(vb); else if (tab === 'quiz') await quiz(vb); else await browse(vb, tab === 'saved'); } catch (e) { errorBox(vb, e, draw); }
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
        <div class="flash" id="fc"><div class="flash-inner" tabindex="0" role="button" aria-label="Flip card"><div class="flash-face"><div class="word">${c.word}</div><div class="muted">${c.pos || ''}</div><p class="small faint mt">Try to recall the meaning, then tap to check.</p></div>
          <div class="flash-face flash-back"><div class="row between"><strong style="font-size:1.3rem">${c.word}</strong>${ttsSupported() ? html`<button class="icon-btn" data-say="${c.word}" aria-label="Pronounce">${icon('volume')}</button>` : ''}</div>
            <p><em>${c.pos || ''}</em> — ${c.definition || ''}</p>${c.example ? html`<p class="small">“${c.example}”</p>` : ''}
            ${c.synonyms?.length ? html`<p class="small"><strong>Synonyms:</strong> ${c.synonyms.join(', ')}</p>` : ''}${c.antonyms?.length ? html`<p class="small"><strong>Opposites:</strong> ${c.antonyms.join(', ')}</p>` : ''}${c.collocations?.length ? html`<p class="small"><strong>Collocations:</strong> ${c.collocations.join(', ')}</p>` : ''}${c.topic ? html`<span class="chip">${c.topic}</span>` : ''}</div></div></div>
        <div class="rate" id="rate" hidden>${[[0, 'Forgot', 'bad'], [1, 'Hard', 'warn'], [2, 'Good', ''], [3, 'Easy', 'ok']].map(([v, l]) => html`<button class="btn ${v < 2 ? 'secondary' : ''}" data-rate="${v}">${l}</button>`)}</div>
        <p class="tiny muted mt" style="text-align:center">Spaced repetition: words you know well appear less often; difficult words return sooner.</p>`);
      const fc = $('#fc', el); const flip = () => { fc.classList.add('flipped'); $('#rate', el).hidden = false; };
      fc.addEventListener('click', e => { if (!e.target.closest('[data-say]')) flip(); });
      fc.querySelector('.flash-inner').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
    };
    el.addEventListener('click', async e => {
      const s = e.target.closest('[data-say]'); if (s) { speak(s.dataset.say, { accent: 'en-GB' }).catch(() => { }); return; }
      const r = e.target.closest('[data-rate]'); if (!r) return;
      const rating = +r.dataset.rate; if (rating >= 2) good++;
      try { await post('/vocab/review', { id: d.cards[i].id, rating, elapsed: Math.round((Date.now() - cardStart) / 1000) }); } catch (er) { toast(er.message, 'bad'); }
      i++; show();
    });
    show();
  }

  async function browse(el, saved) {
    const topics = await get('/vocab/topics');
    let q = '', topic = '', level = '';
    el.innerHTML = '';
    setHTML(el, html`<div class="row mb"><input class="input" id="q" placeholder="Search words or meanings" style="max-width:260px">
      <select class="input" id="tp" style="width:auto"><option value="">All topics</option>${topics.map(t => html`<option>${t}</option>`)}</select>
      <select class="input" id="lv" style="width:auto"><option value="">Academic + General</option><option value="academic">Academic</option><option value="general">General Training</option></select>
      <button class="btn secondary sm" id="add">Add your own word</button></div><div id="list"></div><p class="tiny muted">Word bank written for this app. Definitions are simplified learner definitions.</p>`);
    const list = $('#list', el);
    const load = async () => {
      const items = await get(`/vocab/browse?q=${encodeURIComponent(q)}&topic=${encodeURIComponent(topic)}&level=${level}${saved ? '&saved=1' : ''}`);
      setHTML(list, items.length ? html`<div class="grid g2">${items.slice(0, 120).map(v => html`<div class="card flat"><div class="row between"><strong>${v.word}</strong><span><span class="chip">${v.topic}</span> ${v.card?.saved ? html`<button class="btn ghost sm" data-unsave="${v.word}">★ Saved</button>` : html`<button class="btn ghost sm" data-save="${v.word}">☆ Save</button>`}</span></div><div class="small"><em>${v.pos}</em> — ${v.definition}</div>${v.example ? html`<div class="small muted">“${v.example}”</div>` : ''}${v.collocations?.length ? html`<div class="tiny faint">${v.collocations.join(' · ')}</div>` : ''}</div>`)}</div>` : html`<div class="empty small">${saved ? 'You haven\'t saved any words yet. Save words from the word bank, or select words in reading passages.' : 'No matching words.'}</div>`);
    };
    $('#q', el).addEventListener('input', debounce(e => { q = e.target.value; load(); }, 250));
    $('#tp', el).addEventListener('change', e => { topic = e.target.value; load(); });
    $('#lv', el).addEventListener('change', e => { level = e.target.value; load(); });
    el.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.save) { await post('/vocab/save', { word: b.dataset.save }); toast('Saved — it will appear in your reviews', 'ok'); load(); }
      if (b.dataset.unsave) { await post('/vocab/unsave', { word: b.dataset.unsave }); load(); }
      if (b.id === 'add') {
        const m = modal(html`<h3>Add a word</h3><label class="field"><span>Word or phrase</span><input class="input" id="w"></label><button class="btn secondary sm mb" id="lk">Look up</button><label class="field"><span>Definition</span><textarea class="input" id="def" style="min-height:70px"></textarea></label><label class="field"><span>Example sentence</span><input class="input" id="ex"></label><p class="tiny muted" id="src"></p><div class="row"><button class="btn" id="sv">Save</button><button class="btn ghost" data-close>Cancel</button></div>`);
        m.el.querySelector('#lk').addEventListener('click', async ev => { ev.target.disabled = true; const r = await post('/vocab/lookup', { word: m.el.querySelector('#w').value }); m.el.querySelector('#def').value = r.definition || ''; m.el.querySelector('#ex').value = r.example || ''; m.el.querySelector('#src').textContent = r.source === 'bank' ? 'From the built-in word bank.' : r.source === 'ai' ? 'Definition from your local AI — check it.' : (r.note || 'Not found. Add your own definition.'); ev.target.disabled = false; });
        m.el.querySelector('#sv').addEventListener('click', async () => { const w = m.el.querySelector('#w').value.trim(); if (!w) return; await post('/vocab/save', { word: w, definition: m.el.querySelector('#def').value, example: m.el.querySelector('#ex').value }); m.close(); toast('Word added', 'ok'); load(); });
      }
    });
    load();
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
}
