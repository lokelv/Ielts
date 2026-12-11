// Writing: editor and feedback.
import { get, post } from '../api.js';
import { html, raw, esc, setHTML, $, $$, icon, toast, fmtBand, cap, task1Visual, sampleTag } from '../ui.js';
import { navigate, state } from '../app.js';

const wc = t => (String(t).match(/[A-Za-z0-9'’-]+/g) || []).length;
const minWords = t => t === 1 ? 150 : 250;

export function promptBlock(t) {
  const p = t.prompt;
  return html`<div class="card flat mb"><div class="row between"><div class="label">Writing Task ${t.task}${p.generated ? ' · AI-generated prompt' : ''}</div>${p.custom ? html`<span class="chip">Your prompt</span>` : sampleTag()}</div>
    <p class="yt-prompt" style="font-weight:600;margin-top:8px">${p.text}</p>
    ${p.bullets && !p.text.includes(p.bullets[0]) ? html`<ul>${p.bullets.map(b => html`<li>${b}</li>`)}</ul>` : ''}
    ${p.chart ? task1Visual(p.chart, p.kind) : ''}
    ${p.image ? html`<img src="${p.image}" alt="Chart or reference for this writing task" style="display:block;max-width:100%;height:auto">` : ''}
    <p class="small muted" style="margin:8px 0 0">${t.task === 1 ? `Spend about 20 minutes. Write at least 150 words.${p.tone ? ` Tone: ${p.tone}.` : ''}` : 'Spend about 40 minutes. Write at least 250 words.'}</p></div>`;
}

export function run(S) {
  const { data } = S; const ref = data.ref; const tasks = data.tasks;
  const texts = { ...(S.state.texts || {}) };
  let cur = 0;
  function draw() {
    const t = tasks[cur]; const v = texts[t.task] || ''; const n = wc(v);
    setHTML(S.body, html`<div class="runner-body single" style="padding:0"><div class="pane" style="max-height:none">
      ${tasks.length > 1 ? html`<div class="tabs">${tasks.map((x, i) => html`<button class="tab ${i === cur ? 'active' : ''}" data-t="${i}">Task ${x.task} <span class="faint small">(${wc(texts[x.task] || '')} words)</span></button>`)}</div>` : ''}
      ${ref.rewriteOf ? html`<div class="notice mb">Rewrite: your previous text is loaded. Use the feedback from <a href="#/attempt/${ref.rewriteOf}" target="_blank">your earlier attempt</a> to improve it, then resubmit.</div>` : ''}
      ${ref.micro ? html`<div class="notice mb">Short practice: write an <strong>introduction and one body paragraph</strong> (about 120–150 words). You'll get feedback but no band score.</div>` : ''}
      ${promptBlock(t)}
      ${!S.exam ? html`<details class="mb"><summary class="small" style="cursor:pointer">Planning tips</summary><ul class="small muted">${t.task === 1 ? (t.prompt.bullets ? html`<li>Open with the purpose of the letter.</li><li>One paragraph per bullet point, in order.</li><li>Match the tone (formal / informal) and close appropriately.</li>` : html`<li>Paraphrase the question in one sentence.</li><li>Write a clear overview of the main trends (no data needed there).</li><li>Group the details into two body paragraphs and compare figures.</li><li>Don't give opinions.</li>`) : html`<li>Answer every part of the question and state your position in the introduction.</li><li>Two or three body paragraphs: topic sentence → explanation → example.</li><li>Conclude by restating your view — no new ideas.</li>`}</ul></details>` : ''}
      <label class="sr-only" for="ed">Your answer for Task ${t.task}</label>
      <textarea class="input editor" id="ed" spellcheck="${S.exam ? 'false' : 'true'}" autocorrect="off" autocapitalize="${S.exam ? 'off' : 'sentences'}" autocomplete="off" placeholder="Start writing here…">${v}</textarea>
      <div class="row between mt"><span id="wc" class="small ${n < (ref.micro ? 100 : minWords(t.task)) ? 'muted' : ''}" aria-live="polite"><strong>${n}</strong> words${ref.micro ? '' : ` · minimum ${minWords(t.task)}`}</span>${S.exam ? html`<span class="tiny faint">Spell-check and auto-correct are off, as in the exam.</span>` : ''}</div>
      <div class="row mt">${cur < tasks.length - 1 ? html`<button class="btn secondary" data-t="${cur + 1}">Go to Task ${tasks[cur + 1].task} →</button>` : html`<button class="btn" id="fin">Submit for feedback</button>`}</div>
    </div></div>`);
    const ed = $('#ed', S.body);
    ed.addEventListener('input', () => { texts[t.task] = ed.value; const k = wc(ed.value); setHTML($('#wc', S.body), html`<strong>${k}</strong> words${ref.micro ? '' : ` · minimum ${minWords(t.task)}`}`); S.markDirty(); });
    if (S.exam) ed.addEventListener('paste', e => { e.preventDefault(); toast('Pasting is disabled in exam mode.'); });
    ed.focus();
  }
  S.body.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.t) { cur = +b.dataset.t; draw(); } if (b.id === 'fin') S.submit(false); });
  draw();
  return { snapshot: () => ({ texts }), collect: () => ({ texts }), unanswered: () => tasks.filter(t => wc(texts[t.task] || '') < 20).length };
}

// ---------------------------------------------------------------- feedback
function highlightErrors(text, errors) {
  const items = errors.filter(e => e.original && e.original.length > 1 && text.includes(e.original));
  if (!items.length) return esc(text);
  const pattern = new RegExp(items.map(e => e.original.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).sort((a, b) => b.length - a.length).join('|'), 'g');
  let out = '', last = 0, m;
  while ((m = pattern.exec(text))) {
    const e = items.find(x => x.original === m[0]);
    out += esc(text.slice(last, m.index)) + `<mark title="${esc(`${e.suggestion ? `→ ${e.suggestion}. ` : ''}${e.explanation || ''}`)}">${esc(m[0])}</mark>`;
    last = m.index + m[0].length; if (!m[0].length) pattern.lastIndex++;
  }
  return out + esc(text.slice(last));
}

function taskFeedback(t, attempt) {
  const names = t.criteriaNames || { ta: 'Task Achievement', cc: 'Coherence & Cohesion', lr: 'Lexical Resource', gra: 'Grammatical Range & Accuracy' };
  const expl = k => t.explanations?.[k] || (t.notes?.[k] || []).join(' ');
  const s = t.stats || {};
  return html`<div class="card mb">
    <div class="card-h"><h2>Task ${t.task}</h2><div class="row"><span class="chip ${t.method === 'ai' ? 'accent' : 'warn'}">${t.method === 'ai' ? `AI estimate · ${t.model}` : 'Rule-based estimate'}</span><span class="estimate-label">Estimated band</span> <strong style="font-size:1.4rem">${t.taskBand != null ? (+t.taskBand).toFixed(1) : '—'}</strong></div></div>
    ${promptBlock({ task: t.task, prompt: t.prompt })}
    ${t.prompt.image ? html`<p class="small muted">Chart feedback uses the written prompt and any figures you included as text.</p>` : ''}
    ${t.aiNote ? html`<div class="notice warn mb small">${t.aiNote}</div>` : ''}
    ${t.summary ? html`<p>${t.summary}</p>` : ''}
    <div class="grid g2">
      <div>${Object.entries(names).map(([k, n]) => html`<div class="crit"><div><strong>${n}</strong><div class="small muted">${expl(k)}</div></div><span class="score">${t.criteria?.[k] ?? '—'}</span></div>`)}</div>
      <div><div class="label mb">Measured statistics</div><table class="small"><tbody>
        <tr><td>Words</td><td><strong>${s.words}</strong> ${s.words < minWords(t.task) ? html`<span class="chip bad">under ${minWords(t.task)}</span>` : ''}</td></tr>
        <tr><td>Paragraphs</td><td>${s.paragraphs}</td></tr><tr><td>Sentences</td><td>${s.sentences} (avg ${s.avgSentenceLength} words)</td></tr>
        <tr><td>Complex sentences</td><td>${Math.round((s.complexSentenceRatio || 0) * 100)}%</td></tr>
        <tr><td>Linking devices</td><td>${Object.keys(s.linkers || {}).length} types${Object.keys(s.linkers || {}).length ? html`<div class="tiny faint">${Object.keys(s.linkers).slice(0, 8).join(', ')}</div>` : ''}</td></tr>
        ${s.mattr != null ? html`<tr><td>Vocabulary variety</td><td>${Math.round(s.mattr * 100)}%</td></tr>` : ''}
        ${s.overused?.length ? html`<tr><td>Repeated words</td><td>${s.overused.map(([w, c]) => `${w} ×${c}`).join(', ')}</td></tr>` : ''}
        ${attempt.timeSpent ? html`<tr><td>Time spent</td><td>${Math.round(attempt.timeSpent / 60)} min</td></tr>` : ''}</tbody></table></div>
    </div>
    <h3 class="mt">Your response <span class="small muted">(hover or tap highlighted text for corrections)</span></h3>
    <div class="card flat essay-view">${raw(highlightErrors(t.text || '', t.errors || []))}</div>
    ${t.errors?.length ? html`<h3 class="mt">Corrections (${t.errors.length})</h3>${t.errors.map(e => html`<div class="correction"><del>${e.original}</del> → <ins>${e.suggestion || ''}</ins><div class="small muted">${e.explanation || ''}${e.category ? ` · ${e.category}` : ''}</div></div>`)}` : html`<p class="small muted mt">No errors were detected automatically. That doesn't mean there are none — automated checks miss many issues.</p>`}
    ${t.paragraphs?.length ? html`<h3 class="mt">Paragraph by paragraph</h3>${t.paragraphs.map(p => html`<div class="small" style="padding:6px 0;border-bottom:1px solid var(--border)"><strong>Paragraph ${p.index}</strong> <span class="faint">(${p.words} words)</span>: ${p.feedback.length ? p.feedback.join(' ') : html`<span class="faint">no specific issues found</span>`}</div>`)}` : ''}
    ${t.structure ? html`<h3 class="mt">Structure</h3><p class="small">${t.structure}</p>` : ''}
    ${t.vocabulary?.length ? html`<h3 class="mt">Vocabulary upgrades</h3>${t.vocabulary.map(v => html`<div class="small" style="padding:4px 0"><del class="faint">${v.original}</del> → <strong>${v.better}</strong>${v.example ? html` <span class="muted">— ${v.example}</span>` : ''}</div>`)}` : ''}
    ${t.nextSteps?.length ? html`<h3 class="mt">Next steps</h3><ol class="small">${t.nextSteps.map(n => html`<li>${n}</li>`)}</ol>` : ''}
    <h3 class="mt">Compare</h3>
    <div class="side-by-side"><div><div class="label mb">Your version</div><div class="card flat essay-view small">${t.text}</div></div>
      <div><div class="label mb">${t.improvedIsAI ? 'Improved version (AI, about one band higher)' : 'Corrected version (automatic fixes only)'}</div><div class="card flat essay-view small">${t.corrected || ''}</div></div></div>
    ${t.models?.length ? html`<h3 class="mt">Sample answers ${sampleTag()}</h3>${t.models.map(m => html`<details class="mb"><summary style="cursor:pointer"><strong>Band ${m.band} sample</strong></summary><div class="card flat essay-view small mt">${m.text}</div>${m.notes ? html`<p class="small muted">${m.notes}</p>` : ''}</details>`)}` : ''}
    <p class="tiny muted mt">${t.limitations || ''}</p></div>`;
}

export function results(root, data, { back, rerender }) {
  const r = data.result; const a = data.attempt;
  const tasks = Object.values(r.tasks || {});
  setHTML(root, html`
    ${r.band != null ? html`<div class="card hero mb"><div class="row between"><div><div class="label">Estimated Writing band</div><div class="big-band">${fmtBand(r.band)}</div></div><p class="small" style="max-width:520px;margin:0">${r.explanation}</p></div></div>` : html`<div class="notice mb">${r.explanation}</div>`}
    ${tasks.map(t => taskFeedback(t, { timeSpent: a.state?.timeSpent }))}
    <div class="row no-print">${!a.assessmentId ? html`<button class="btn" id="rewrite">Rewrite and resubmit</button>` : ''}
      ${!a.assessmentId && tasks.some(t => t.method !== 'ai') && state.ai?.available ? html`<button class="btn secondary" id="regrade">Re-evaluate with local AI</button>` : ''}
      <a class="btn secondary" href="${back}">Back</a><a class="btn ghost" href="#/tutor">Ask the tutor about this feedback</a></div>`);
  root.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'rewrite') { try { const n = await post(`/writing/${a.id}/rewrite`); navigate(`#/attempt/${n.attempt.id}`); } catch (er) { toast(er.message, 'bad'); } }
    if (b.id === 'regrade') { try { await post(`/attempts/${a.id}/regrade`); rerender(); } catch (er) { toast(er.message, 'bad'); } }
  });
  sessionStorage.setItem('tutorContext', `Writing feedback. ${tasks.map(t => `Task ${t.task} prompt: ${t.prompt?.text}\nMy answer: ${t.text?.slice(0, 1200)}\nEstimated band ${t.taskBand}; ${t.summary || ''}`).join('\n')}`);
}
