
import { api } from '../api.js';
import { html, icon, setHTML } from '../ui.js';

export function wordSuggestions(input, onChoose) {
  const container = document.createElement('div');
  container.className = 'word-suggestions';
  input.before(container);
  container.append(input);
  const list = document.createElement('div');
  list.id = input.id + '-suggestions';
  list.className = 'word-suggestion-list';
  list.role = 'listbox';
  list.setAttribute('aria-label', 'Suggested words');
  list.hidden = true;
  container.append(list);
  input.autocomplete = 'off';
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-controls', list.id);
  input.setAttribute('aria-expanded', 'false');

  let timer, controller, active = -1, words = [];
  function hide() {
    clearTimeout(timer);
    controller?.abort();
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  }
  function select(index) {
    active = index;
    [...list.children].forEach((option, i) => option.setAttribute('aria-selected', String(i === active)));
    input.setAttribute('aria-activedescendant', list.children[active].id);
    list.children[active].scrollIntoView({ block: 'nearest' });
  }
  function choose(word) {
    input.value = word;
    hide();
    onChoose(word);
  }
  function request() {
    hide();
    const query = input.value.trim();
    if (query.length < 2 || input.readOnly) return;
    timer = setTimeout(async () => {
      controller = new AbortController();
      const signal = controller.signal;
      try {
        const values = await api('/vocab/suggestions?q=' + encodeURIComponent(query), { signal });
        if (signal.aborted || !container.isConnected || document.activeElement !== input || input.value.trim() !== query) return;
        words = values;
        active = -1;
        setHTML(list, html`${words.map((word, i) => html`<div role="option" aria-selected="false" class="word-suggestion" id="${list.id}-${i}" data-suggest="${i}">${icon('vocab', 'width="15" height="15"')} ${word}</div>`)}`);
        list.hidden = !words.length;
        input.setAttribute('aria-expanded', String(words.length > 0));
      } catch { /* Dictionary lookup still works when suggestions cannot load. */ }
    }, 120);
  }
  list.addEventListener('pointerdown', event => event.preventDefault());
  list.addEventListener('click', event => {
    const option = event.target.closest('[data-suggest]');
    if (option) choose(words[Number(option.dataset.suggest)]);
  });
  input.addEventListener('input', request);
  input.addEventListener('focus', request);
  input.addEventListener('blur', hide);
  input.addEventListener('keydown', event => {
    if (event.key === 'Escape') return hide();
    if (!list.hidden && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();
      const next = active === -1 ? (event.key === 'ArrowDown' ? 0 : words.length - 1)
        : (active + (event.key === 'ArrowDown' ? 1 : -1) + words.length) % words.length;
      select(next);
    }
    if (event.key === 'Enter' && !list.hidden && active >= 0) {
      event.preventDefault();
      choose(words[active]);
    }
  });
  input.form?.addEventListener('submit', hide);
}
