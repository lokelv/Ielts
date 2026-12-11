// Listening and Reading hubs.
import { get, post } from '../api.js';
import { html, setHTML, fresh, icon, toast, loading, errorBox, fmtBand, fmtDate, cap, sampleTag } from '../ui.js';
import { navigate, state } from '../app.js';
import { youtubeListening } from './youtube-listening.js';

export async function render(root, { params, query = {} }) {
  root = fresh(root);
  const skill = params[0];
  if (skill === 'listening' && query.source === 'youtube') return youtubeListening(root, state.user?.id ?? 'local');
  if (skill === 'reading' && query.source === 'custom') return youtubeListening(root, state.user?.id ?? 'local', { reading: true });
  loading(root);
  let c, lessons;
  try { [c, lessons] = await Promise.all([get('/practice/catalog'), get('/lessons')]); } catch (e) { return errorBox(root, e, () => render(root, { params })); }
  const sets = c[skill]; const hist = c.history.filter(h => h.skill === skill);
  const myLessons = lessons.filter(l => l.skill === skill);
  setHTML(root, html`<h1>${cap(skill)}</h1>
    <p class="muted">${skill === 'listening' ? 'Recordings are read aloud by your browser\'s built-in voices. Scripts are written for British, American, Australian, Irish, Canadian and Indian speakers; how many accents you actually hear depends on the voices your device has (Microsoft Edge\'s natural voices cover the most). Learning mode lets you pause, slow down, replay and read the transcript; exam mode plays once.' : 'Highlight text, save new words, and see the exact evidence for every answer afterwards. Exam mode adds a strict timer.'}</p>
    ${skill === 'listening' ? html`<div class="card mb"><div class="row between"><div><h2>Practise with YouTube</h2><p class="muted">Use an IELTS video with its own questions and a timed answer sheet.</p></div><a class="btn" href="#/listening?source=youtube">Use a YouTube video</a></div></div>` : ''}
    ${skill === 'reading' ? html`<div class="card mb row between"><div><h2>Custom practice</h2><p class="muted">Upload your own passage and questions, then answer them against a timer.</p></div><a class="btn" href="#/reading?source=custom">Use my passage</a></div>` : ''}
    <div class="card mb"><h2>Quick start</h2><div class="row">
      <button class="btn" data-go="learning">${icon('play', 'width="15" height="15"')} Next set — learning mode</button>
      <button class="btn secondary" data-go="exam">Next set — exam mode (timed)</button>
      <button class="btn ghost" data-go="short">Short drill (one question group)</button>
      ${skill === 'listening' ? html`<select class="input" id="part" style="width:auto"><option value="">Any part</option>${[1, 2, 3, 4].map(p => html`<option value="${p}">Part ${p}</option>`)}</select>` : ''}</div>
      <p class="small muted mt" style="margin-bottom:0">The app picks a set you haven't done that suits your current level.</p></div>
    <div class="card mb"><div class="card-h"><h2>All ${skill === 'listening' ? 'recordings' : 'passages'}</h2>${sampleTag()}</div>
      <div class="table-wrap"><table><thead><tr><th>Title</th>${skill === 'listening' ? html`<th>Part</th>` : ''}<th>Level</th><th>Questions</th><th>Done</th><th>Best</th><th></th></tr></thead><tbody>
      ${sets.map(s => html`<tr><td>${s.title}${s.generated ? html` <span class="chip accent">AI-generated</span>` : ''}</td>${skill === 'listening' ? html`<td>${s.part}</td>` : ''}<td>${['', 'Foundation', 'Intermediate', 'Advanced'][s.difficulty] || '—'}</td><td>${s.questions}</td><td>${s.attempts ? `${s.attempts}×` : '—'}</td><td>${s.best != null ? `${Math.round(s.best * 100)}%` : '—'}</td>
        <td><button class="btn sm secondary" data-set="${s.id}" data-mode="learning">Learn</button> <button class="btn sm ghost" data-set="${s.id}" data-mode="exam">Exam</button></td></tr>`)}</tbody></table></div>
      <div class="row mt"><button class="btn secondary sm" id="gen">${icon('sparkle', 'width="15" height="15"')} Create a new ${skill} set with local AI</button><span class="small muted">${state.ai?.available ? `Uses ${state.ai.model} on this device. Takes a minute or two.` : 'Needs Ollama running (free). See Settings → AI.'}</span></div>
      <p class="tiny muted mt">Repeating a set you've already done is useful practice, but it doesn't update your estimated band.</p></div>
    <div class="grid g2">
      <div class="card"><h2>Strategy lessons</h2>${myLessons.map(l => html`<a class="task" style="text-decoration:none;color:inherit" href="#/lesson/${l.id}"><div class="ticon">${icon('lesson')}</div><div class="tmain"><div class="ttitle">${l.title}</div><div class="small muted">${l.minutes} min</div></div>${l.done ? html`<span class="chip ok">Done</span>` : ''}</a>`)}</div>
      <div class="card"><h2>History</h2>${hist.length ? html`<table><tbody>${hist.slice(0, 12).map(h => html`<tr><td><a href="#/attempt/${h.id}">${h.title || cap(h.skill)}</a></td><td class="small">${h.mode}</td><td>${h.raw != null ? `${h.raw}/${h.total}` : ''}</td><td><strong>${fmtBand(h.band)}</strong></td><td class="small muted">${fmtDate(h.at)}</td></tr>`)}</tbody></table>` : html`<div class="empty small">No ${skill} practice yet.</div>`}</div>
    </div>`);
  root.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    const start = async body => { b.disabled = true; try { const r = await post('/practice/start', { skill, ...body }); navigate(`#/attempt/${r.attempt.id}`); } catch (er) { toast(er.message, 'bad'); b.disabled = false; } };
    const part = root.querySelector('#part')?.value || undefined;
    if (b.dataset.go === 'learning') start({ mode: 'learning', part });
    if (b.dataset.go === 'exam') start({ mode: 'exam', part, timed: true });
    if (b.dataset.go === 'short') start({ mode: 'learning', short: true, part });
    if (b.dataset.set) start({ setId: b.dataset.set, mode: b.dataset.mode, timed: b.dataset.mode === 'exam' });
    if (b.id === 'gen') {
      b.disabled = true; const old = b.innerHTML; b.innerHTML = '<span class="spinner sm"></span> Generating on your device…';
      try { const r = await post('/generate/set', { skill }); toast(`Created "${r.title}"`, 'ok'); const n = await post('/practice/start', { skill, setId: r.setId, mode: 'learning' }); navigate(`#/attempt/${n.attempt.id}`); }
      catch (er) { toast(er.message, 'bad'); b.disabled = false; b.innerHTML = old; }
    }
  });
}
