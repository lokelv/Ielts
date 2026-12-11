
import { post } from '../api.js';
import { $, html, modal, toast } from '../ui.js';
import { navigate } from '../app.js';
import { readAnswerImages } from './answer-key-ocr.js';

const writingInput = html`
  <label class="field"><span>Writing task</span><select class="input" name="part">
    <option value="2">Task 2 essay · 40 minutes</option><option value="1">Task 1 · 20 minutes</option>
  </select></label>
  <label class="field"><span>Prompt</span><textarea class="input" name="prompt" rows="6" maxlength="6000" required></textarea></label>
  <label class="field"><span>Chart or task image (optional)</span><input id="custom-visual" class="input" type="file" accept="image/png,image/jpeg,image/webp"></label>
  <p class="small muted">A chart image is shown during the test. Include key chart values in the prompt if you want the feedback to consider them.</p>`;

const questionInput = (label, name, hint) => html`
  <label class="field" data-part-field="${name}"><span>${label}</span>
    <textarea class="input" name="${name}" rows="4" maxlength="6000" placeholder="${hint}"></textarea>
  </label>`;

const speakingInput = html`
  <label class="field"><span>Speaking format</span><select class="input" name="part">
    <option value="1">Part 1 questions</option><option value="2">Part 2 cue card</option>
    <option value="3">Part 3 discussion</option><option value="full">Full Speaking practice</option>
  </select></label>
  ${questionInput('Part 1 questions', 'part1', 'One question per line')}
  ${questionInput('Part 2 cue card', 'cue', 'Topic on the first line, bullet points on the lines below')}
  ${questionInput('Part 3 questions', 'part3', 'One question per line')}`;

const imageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
async function resizeVisual(file) {
  if (!imageTypes.has(file.type) || file.size > 10 * 1024 * 1024) throw new Error('Choose a PNG, JPEG, or WebP image up to 10 MB.');
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.82);
  } finally { bitmap.close(); }
}

export function openCustomPractice(skill) {
  const writing = skill === 'writing';
  let controller;
  let closed = false;
  const dialog = modal(html`
    <h2>${writing ? 'Use your own Writing prompt' : 'Use your own Speaking questions'}</h2>
    <form class="stack" id="custom-practice">
      ${writing ? writingInput : speakingInput}
      ${writing ? '' : html`<label class="field"><span>Import into</span>
        <select class="input" name="destination">
          <option value="part1">Part 1 questions</option><option value="cue">Part 2 cue card</option><option value="part3">Part 3 questions</option>
        </select></label>`}
      <label class="field"><span>Import text file or screenshots</span><input class="input" id="custom-source" type="file" accept=".txt,text/plain,image/png,image/jpeg,image/webp" multiple></label>
      <p class="small muted" id="custom-status" role="status">You can paste text directly or import it and review it before starting.</p>
      <div class="row"><button class="btn" type="submit">Start timed practice</button><button class="btn secondary" type="button" data-close>Cancel</button></div>
    </form>`, { wide: true, onClose: () => { closed = true; controller?.abort(); } });
  dialog.el.setAttribute('aria-label', writing ? 'Custom Writing practice' : 'Custom Speaking practice');
  const form = $('#custom-practice', dialog.el);
  const fileInput = $('#custom-source', dialog.el);
  const status = $('#custom-status', dialog.el);
  const button = form.querySelector('button[type="submit"]');
  const fields = { '1': ['part1'], '2': ['cue'], '3': ['part3'], full: ['part1', 'cue', 'part3'] };
  function updatePart() {
    if (writing) return;
    const visible = fields[form.elements.part.value];
    for (const label of form.querySelectorAll('[data-part-field]')) {
      label.hidden = !visible.includes(label.dataset.partField);
      label.querySelector('textarea').required = !label.hidden;
    }
    for (const option of form.elements.destination.options) option.disabled = !visible.includes(option.value);
    if (!visible.includes(form.elements.destination.value)) form.elements.destination.value = visible[0];
    form.elements.destination.closest('label').hidden = visible.length === 1;
  }
  form.elements.part.addEventListener('change', updatePart);
  updatePart();

  fileInput.onchange = async () => {
    const files = [...fileInput.files];
    if (!files.length || controller) return;
    if (files.length > 10 || files.some(file => file.size > 10 * 1024 * 1024 || (!imageTypes.has(file.type) && !/\.txt$/i.test(file.name)))) {
      status.textContent = 'Choose up to 10 text files or PNG, JPEG, or WebP screenshots, each under 10 MB.';
      fileInput.value = '';
      return;
    }
    const field = writing ? form.elements.prompt : form.elements[form.elements.destination.value];
    controller = new AbortController();
    const signal = controller.signal;
    button.disabled = true;
    fileInput.disabled = true;
    try {
      const images = files.filter(file => imageTypes.has(file.type));
      const pieces = await Promise.all(files.filter(file => !imageTypes.has(file.type)).map(file => file.text()));
      if (images.length) {
        status.textContent = 'Loading the text reader…';
        pieces.push(await readAnswerImages(images, {
          signal, mode: 'questions',
          onPage: page => { status.textContent = 'Reading screenshot ' + page + ' of ' + images.length + '…'; }
        }));
      }
      if (closed) return;
      const imported = pieces.map(piece => piece.trim()).filter(Boolean).join('\n\n');
      if (!imported) {
        status.textContent = 'No text was found. Try a clearer screenshot or paste the prompt.';
        return;
      }
      const combined = [field.value.trim(), imported].filter(Boolean).join('\n\n');
      field.value = combined.slice(0, field.maxLength);
      status.textContent = combined.length > field.maxLength ? 'Import reached the field limit. Review the text before starting.' : 'Text imported. Review or edit it before starting.';
    } catch {
      if (!closed) status.textContent = 'The file could not be read. Try again or paste the text.';
    } finally {
      controller = null;
      fileInput.value = '';
      fileInput.disabled = false;
      button.disabled = false;
    }
  };

  form.onsubmit = async event => {
    event.preventDefault();
    if (button.disabled) return;
    button.disabled = true;
    const part = form.elements.part.value;
    try {
      let custom;
      if (writing) {
        const image = $('#custom-visual', dialog.el).files[0];
        custom = { text: form.elements.prompt.value.trim(), image: image ? await resizeVisual(image) : null };
      } else custom = Object.fromEntries(fields[part].map(field => [field, form.elements[field].value.trim()]));
      if (closed) return;
      const result = await post('/practice/start', { skill, task: Number(part), part, mode: 'exam', custom });
      if (closed) return;
      dialog.close();
      navigate('#/attempt/' + result.attempt.id);
    } catch (error) {
      if (!closed) toast(error.message, 'bad');
      button.disabled = false;
    }
  };
}
