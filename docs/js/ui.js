// UI helpers: safe HTML templating, toasts, dialogs, icons, charts.
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ESC[c]);
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = s => new Raw(s);
// Tagged template: interpolations are escaped unless wrapped in raw(); arrays are joined.
export function html(strings, ...vals) {
  let out = '';
  strings.forEach((s, i) => {
    out += s;
    if (i < vals.length) {
      const v = vals[i];
      if (v == null || v === false) return;
      if (Array.isArray(v)) out += v.map(x => x instanceof Raw ? x.s : esc(x)).join('');
      else out += v instanceof Raw ? v.s : esc(v);
    }
  });
  return raw(out);
}
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export function setHTML(el, h) { el.innerHTML = h instanceof Raw ? h.s : String(h); return el; }
// Replace an element with an empty clone so re-renders never stack event listeners.
export function fresh(el) { const n = el.cloneNode(false); el.replaceWith(n); return n; }
export function on(root, event, selector, fn) { root.addEventListener(event, e => { const t = e.target.closest(selector); if (t && root.contains(t)) fn(e, t); }); }

export function toast(msg, type = '') {
  const el = document.createElement('div'); el.className = `toast ${type}`; el.textContent = msg;
  document.getElementById('toasts').appendChild(el);
  setTimeout(() => el.remove(), type === 'bad' ? 6000 : 3500);
}

export function modal(content, { wide = false, onClose } = {}) {
  const back = document.createElement('div'); back.className = 'modal-backdrop';
  setHTML(back, html`<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">${content}</div>`);
  const prev = document.activeElement;
  const close = () => { back.remove(); document.removeEventListener('keydown', key); prev?.focus?.(); onClose?.(); };
  const key = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', key);
  back.addEventListener('click', e => { if (e.target === back || e.target.closest('[data-close]')) close(); });
  document.body.appendChild(back);
  setTimeout(() => (back.querySelector('[autofocus], input, button, textarea, select') || back.querySelector('.modal')).focus?.(), 30);
  return { el: back.querySelector('.modal'), close };
}

export function confirmDialog(message, { title = 'Are you sure?', ok = 'Confirm', danger = false, typeToConfirm = null, input = null } = {}) {
  return new Promise(resolve => {
    const m = modal(html`<h2>${title}</h2><p class="muted">${message}</p>
      ${typeToConfirm ? html`<label class="field"><span>Type ${typeToConfirm} to confirm</span><input class="input" id="cf-type" autocomplete="off"></label>` : ''}
      ${input ? html`<label class="field"><span>${input.label}</span><input class="input" id="cf-input" type="${input.type || 'text'}" autocomplete="${input.autocomplete || 'off'}"></label>` : ''}
      <div class="row" style="justify-content:flex-end"><button class="btn secondary" data-close>Cancel</button><button class="btn ${danger ? 'danger' : ''}" id="cf-ok" ${typeToConfirm ? 'disabled' : ''}>${ok}</button></div>`, { onClose: () => resolve(false) });
    const okBtn = m.el.querySelector('#cf-ok');
    m.el.querySelector('#cf-type')?.addEventListener('input', e => okBtn.disabled = e.target.value !== typeToConfirm);
    okBtn.addEventListener('click', () => { const v = m.el.querySelector('#cf-input')?.value; resolve(input ? v : true); m.el.parentElement.remove(); });
  });
}

export function loading(el, text = 'Loading…') { setHTML(el, html`<div class="empty"><div class="spinner"></div><p class="mt">${text}</p></div>`); }
export function errorBox(el, e, retry) {
  setHTML(el, html`<div class="card"><div class="notice bad"><strong>Something went wrong.</strong> ${e?.message || e}</div>${retry ? html`<button class="btn secondary mt" id="retry">Try again</button>` : ''}</div>`);
  if (retry) el.querySelector('#retry').addEventListener('click', retry);
}

export const fmtBand = b => b == null ? '—' : Number(b).toFixed(1);
export const fmtMin = s => { const m = Math.round((s || 0) / 60); return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`; };
export const fmtDate = (iso, opts = { weekday: 'short', day: 'numeric', month: 'short' }) => { if (!iso) return ''; const d = new Date(iso.length === 10 ? iso + 'T12:00:00' : iso.replace(' ', 'T') + (iso.includes('Z') || iso.length === 10 ? '' : 'Z')); return d.toLocaleDateString(undefined, opts); };
export const cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';
export const SKILL_COLORS = { listening: 'var(--l)', reading: 'var(--r)', writing: 'var(--w)', speaking: 'var(--s)', overall: 'var(--primary)' };
export const SKILL_CLASS = { listening: 'skill-l', reading: 'skill-r', writing: 'skill-w', speaking: 'skill-s' };
export const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

// ---- icons (inline SVG, stroke-based)
const P = {
  home: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z', plan: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01', listening: 'M3 14v-2a9 9 0 0 1 18 0v2M21 15a2 2 0 0 1-2 2h-1v-6h1a2 2 0 0 1 2 2zM3 15a2 2 0 0 0 2 2h1v-6H5a2 2 0 0 0-2 2z',
  reading: 'M2 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H2zM22 5h-7a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h8z', writing: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z', speaking: 'M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zM19 10v2a7 7 0 0 1-14 0v-2M12 19v3',
  mock: 'M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9', tutor: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2zM8 9h8M8 13h5', vocab: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM9 7h7M9 11h5',
  grammar: 'M4 7V4h16v3M9 20h6M12 4v16', mistakes: 'M12 9v4M12 17h.01M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z', progress: 'M3 3v18h18M7 15l4-4 3 3 6-6',
  calendar: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  bell: 'M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0', moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z', sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  play: 'M6 4l14 8-14 8z', pause: 'M6 4h4v16H6zM14 4h4v16h-4z', flag: 'M4 22V4s1-1 4-1 5 2 8 2 4-1 4-1v12s-1 1-4 1-5-2-8-2-4 1-4 1', more: 'M4 6h16M4 12h16M4 18h16', check: 'M20 6L9 17l-5-5', x: 'M18 6L6 18M6 6l12 12',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2', star: 'M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z', fire: 'M12 22c4 0 7-3 7-7 0-5-5-7-5-12-2 2-4 4-4 7-1-1-2-2-2-3-2 2-3 5-3 8 0 4 3 7 7 7z',
  volume: 'M11 5L6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14', lesson: 'M22 10L12 5 2 10l10 5zM6 12v5c3 2 9 2 12 0v-5', review: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5', sparkle: 'M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4zM19 17l.8 2.2L22 20l-2.2.8L19 23l-.8-2.2L16 20l2.2-.8z',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9', download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3', trash: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6'
};
export const icon = (name, extra = '') => raw(`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}><path d="${P[name] || P.star}"/></svg>`);
export const KIND_ICON = { lesson: 'lesson', grammar: 'grammar', vocab: 'vocab', mistakes: 'mistakes', mock: 'mock', mini: 'mock', practice: null };

// ---- charts (SVG)
export function lineChart(series, { yMin = 0, yMax = 9, height = 220, labels = [], target = null, yStep = 1 } = {}) {
  // series: [{name, color, points:[{x: index|date-string, y, measured}], dashed}]
  const W = 640, H = height, pl = 34, pr = 12, pt = 12, pb = 28;
  const xs = [...new Set(series.flatMap(s => s.points.map(p => p.x)))].sort();
  if (!xs.length) return raw('<div class="empty small">No data yet</div>');
  const X = x => pl + (xs.length === 1 ? (W - pl - pr) / 2 : xs.indexOf(x) * (W - pl - pr) / (xs.length - 1));
  const Y = y => pt + (1 - (y - yMin) / (yMax - yMin)) * (H - pt - pb);
  let g = '';
  for (let y = yMin; y <= yMax; y += yStep) g += `<line class="axis" x1="${pl}" x2="${W - pr}" y1="${Y(y)}" y2="${Y(y)}"/><text x="${pl - 6}" y="${Y(y) + 4}" text-anchor="end">${y}</text>`;
  if (target != null) g += `<line x1="${pl}" x2="${W - pr}" y1="${Y(target)}" y2="${Y(target)}" stroke="var(--accent)" stroke-dasharray="5 4"/><text x="${W - pr}" y="${Y(target) - 4}" text-anchor="end" style="fill:var(--accent)">target ${target}</text>`;
  const step = Math.max(1, Math.ceil(xs.length / 7));
  xs.forEach((x, i) => { if (i % step === 0 || i === xs.length - 1) g += `<text x="${X(x)}" y="${H - 8}" text-anchor="middle">${esc(labels[i] ?? (String(x).length >= 10 ? fmtDate(String(x).slice(0, 10), { day: 'numeric', month: 'short' }) : x))}</text>`; });
  for (const s of series) {
    const pts = s.points.filter(p => p.y != null);
    if (pts.length > 1) g += `<polyline fill="none" stroke="${s.color}" stroke-width="2.5" ${s.dashed ? 'stroke-dasharray="6 5"' : ''} points="${pts.map(p => `${X(p.x)},${Y(p.y)}`).join(' ')}"/>`;
    for (const p of pts) g += p.measured === false ? `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="3" fill="var(--surface)" stroke="${s.color}" stroke-width="2"><title>${esc(s.name)}: ${p.y} (predicted)</title></circle>` : `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="4.5" fill="${s.color}"><title>${esc(s.name)}: ${p.y} (measured)</title></circle>`;
  }
  return raw(`<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Line chart">${g}</svg></div>`);
}

export function barChart(items, { max = null, height = 200, unit = '', color = 'var(--primary)' } = {}) {
  // items: [{label, value, color}]
  if (!items.length) return raw('<div class="empty small">No data yet</div>');
  const W = 640, H = height, pl = 34, pb = 34, pt = 14;
  const m = max ?? Math.max(1, ...items.map(i => i.value));
  const bw = (W - pl - 10) / items.length;
  let g = `<line class="axis" x1="${pl}" x2="${W - 10}" y1="${H - pb}" y2="${H - pb}"/>`;
  items.forEach((it, i) => {
    const h = (it.value / m) * (H - pb - pt); const x = pl + i * bw + bw * 0.18; const w = bw * 0.64;
    g += `<rect x="${x}" y="${H - pb - h}" width="${w}" height="${Math.max(0, h)}" rx="4" fill="${it.color || color}"><title>${esc(it.label)}: ${it.value}${unit}</title></rect>`;
    g += `<text x="${x + w / 2}" y="${H - pb - h - 4}" text-anchor="middle">${esc(it.display ?? it.value)}${unit}</text>`;
    g += `<text x="${x + w / 2}" y="${H - 12}" text-anchor="middle">${esc(String(it.label).slice(0, 14))}</text>`;
  });
  return raw(`<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Bar chart">${g}</svg></div>`);
}

// Writing Task 1 visual (bar, line, table, pie, process, map)
export function task1Visual(chart, kind) {
  if (!chart) return raw('');
  const palette = ['#2563eb', '#db2777', '#0891b2', '#9333ea', '#ea580c', '#15803d'];
  if (kind === 'table') return html`<div class="chart-box"><strong>${chart.title}</strong><div class="table-wrap mt"><table><thead><tr>${chart.columns.map(c => html`<th>${c}</th>`)}</tr></thead><tbody>${chart.rows.map(r => html`<tr>${r.map(c => html`<td>${c}</td>`)}</tr>`)}</tbody></table></div></div>`;
  if (kind === 'process') return html`<div class="chart-box"><strong>${chart.title}</strong><ol class="mt">${chart.steps.map(s => html`<li style="padding:6px 0">${s}</li>`)}</ol></div>`;
  if (kind === 'map') return html`<div class="chart-box"><strong>${chart.title}</strong><div class="grid g2 mt">${chart.maps.map(m => html`<div><div class="label mb">${m.name}</div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px">${m.cells.flat().map(c => html`<div style="padding:10px 4px;text-align:center;border-radius:6px;font-size:.8rem;background:${/street|zone/i.test(c) ? 'var(--surface-2)' : 'var(--primary-50)'}">${c}</div>`)}</div></div>`)}</div></div>`;
  if (kind === 'pie') {
    const pies = chart.pies.map(p => {
      let a = -Math.PI / 2, s = '';
      p.slices.forEach(([lab, v], i) => { const a2 = a + v / 100 * Math.PI * 2; const large = a2 - a > Math.PI ? 1 : 0; s += `<path d="M80 80 L${80 + 70 * Math.cos(a)} ${80 + 70 * Math.sin(a)} A70 70 0 ${large} 1 ${80 + 70 * Math.cos(a2)} ${80 + 70 * Math.sin(a2)} Z" fill="${palette[i % 6]}" stroke="var(--surface)"/>`; a = a2; });
      return `<div style="text-align:center"><strong>${esc(p.name)}</strong><svg viewBox="0 0 160 160" width="170">${s}</svg>${p.slices.map(([l, v], i) => `<div class="tiny" style="text-align:left"><span style="display:inline-block;width:10px;height:10px;background:${palette[i % 6]};border-radius:2px"></span> ${esc(l)} ${v}%</div>`).join('')}</div>`;
    }).join('');
    return raw(`<div class="chart-box"><strong>${esc(chart.title)}</strong><div class="grid g2 mt">${pies}</div></div>`);
  }
  const series = chart.series || [];
  const max = Math.max(...series.flatMap(s => s.values)) * 1.1;
  const W = 620, H = 280, pl = 40, pb = 40, pt = 16;
  const n = chart.categories.length;
  const Y = v => pt + (1 - v / max) * (H - pb - pt);
  let g = '';
  for (let i = 0; i <= 5; i++) { const v = Math.round(max * i / 5); g += `<line x1="${pl}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--border)"/><text x="${pl - 5}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="var(--muted)">${v}</text>`; }
  if (kind === 'line') {
    const X = i => pl + 10 + i * (W - pl - 20) / (n - 1);
    series.forEach((s, si) => { g += `<polyline fill="none" stroke="${palette[si]}" stroke-width="2.5" points="${s.values.map((v, i) => `${X(i)},${Y(v)}`).join(' ')}"/>` + s.values.map((v, i) => `<circle cx="${X(i)}" cy="${Y(v)}" r="3.5" fill="${palette[si]}"><title>${esc(s.name)} ${esc(chart.categories[i])}: ${v}</title></circle>`).join(''); });
    chart.categories.forEach((c, i) => g += `<text x="${X(i)}" y="${H - 18}" text-anchor="middle" font-size="11" fill="var(--muted)">${esc(c)}</text>`);
  } else {
    const gw = (W - pl) / n; const bw = gw * 0.75 / series.length;
    chart.categories.forEach((c, i) => { series.forEach((s, si) => { const v = s.values[i]; const x = pl + i * gw + gw * 0.125 + si * bw; g += `<rect x="${x}" y="${Y(v)}" width="${bw - 2}" height="${H - pb - Y(v)}" fill="${palette[si]}" rx="2"><title>${esc(s.name)} ${esc(c)}: ${v}</title></rect><text x="${x + bw / 2}" y="${Y(v) - 3}" text-anchor="middle" font-size="10" fill="var(--muted)">${v}</text>`; }); g += `<text x="${pl + i * gw + gw / 2}" y="${H - 18}" text-anchor="middle" font-size="11" fill="var(--muted)">${esc(c)}</text>`; });
  }
  const legend = series.map((s, i) => `<span><i style="display:inline-block;width:12px;height:12px;background:${palette[i]};border-radius:2px"></i> ${esc(s.name)}</span>`).join('');
  return raw(`<div class="chart-box"><strong>${esc(chart.title)}</strong>${chart.unit ? ` <span class="muted small">(${esc(chart.unit)})</span>` : ''}<svg viewBox="0 0 ${W} ${H}">${g}</svg><div class="legend">${legend}</div>${chart.note ? `<div class="tiny muted">${esc(chart.note)}</div>` : ''}</div>`);
}

export const sampleTag = () => html`<span class="sample-tag" title="Original practice material written for this app — not an official IELTS paper">Sample content</span>`;
