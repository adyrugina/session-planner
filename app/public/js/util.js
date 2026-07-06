// util.js — dom helpers, time formatting, icons

export const uid = () => crypto.randomUUID().slice(0, 8);

export function toMin(hhmm) {
  if (!hhmm) return 0;
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function toHHMM(min) {
  min = ((Math.round(min) % 1440) + 1440) % 1440;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function fmtDur(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
}

export function fmtDate(iso) {
  if (!iso) return '';
  const d = new Date(iso + 'T12:00:00');
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

export function fmtEdited(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  if (sameDay) return 'today, ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return 'yesterday';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric' });
}

// el('div', {class: 'x', onClick: fn}, child, ...) — tiny hyperscript
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'dataset') Object.assign(node.dataset, v);
    else if (k.startsWith('on')) node.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'html') node.innerHTML = v;
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    node.append(c.nodeType ? c : document.createTextNode(c));
  }
  return node;
}

const ICONS = {
  chevron: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6l4 4 4-4"/></svg>',
  grip: '<svg viewBox="0 0 16 16" fill="currentColor"><circle cx="5.5" cy="3.5" r="1.3"/><circle cx="10.5" cy="3.5" r="1.3"/><circle cx="5.5" cy="8" r="1.3"/><circle cx="10.5" cy="8" r="1.3"/><circle cx="5.5" cy="12.5" r="1.3"/><circle cx="10.5" cy="12.5" r="1.3"/></svg>',
  plus: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M8 3v10M3 8h10"/></svg>',
  minus: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 8h10"/></svg>',
  trash: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M2.5 4.5h11M5.5 4.5V3a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v1.5M4 4.5l.6 8.4a1 1 0 0 0 1 .93h4.8a1 1 0 0 0 1-.93l.6-8.4"/></svg>',
  copy: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="5.5" y="5.5" width="8" height="8" rx="1.2"/><path d="M10.5 5.5v-2a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2"/></svg>',
  pencil: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M2.8 13.2l.6-2.7 7.6-7.6a1.2 1.2 0 0 1 1.7 0l.4.4a1.2 1.2 0 0 1 0 1.7l-7.6 7.6-2.7.6z"/></svg>',
};

export function icon(name, cls = '') {
  const s = document.createElement('span');
  s.className = 'icon ' + cls;
  s.innerHTML = ICONS[name];
  return s;
}

// Lightweight formatting: lines starting "- " become bullets; other lines, paragraphs.
export function renderRichText(text, cls = 'rich') {
  const box = el('div', { class: cls });
  if (!text) return box;
  let ul = null;
  for (const line of text.split('\n')) {
    if (line.startsWith('- ')) {
      if (!ul) { ul = el('ul'); box.append(ul); }
      ul.append(el('li', {}, line.slice(2)));
    } else {
      ul = null;
      if (line.trim()) box.append(el('p', {}, line));
    }
  }
  return box;
}

// Swap a display element for an input/textarea; commit on blur/Enter, cancel on Esc.
export function inlineEdit(target, { value = '', multiline = false, placeholder = '', onCommit, onCancel, selectAll = false, type = 'text' }) {
  const editor = multiline
    ? el('textarea', { class: 'inline-editor', rows: 1 })
    : el('input', { class: 'inline-editor', type });
  editor.value = value;
  if (placeholder) editor.placeholder = placeholder;

  const grow = () => {
    if (!multiline) return;
    editor.style.height = 'auto';
    editor.style.height = editor.scrollHeight + 'px';
  };
  editor.addEventListener('input', grow);

  let done = false;
  const finish = (fn, arg) => {
    if (done) return;
    done = true;
    fn && fn(arg);
  };
  editor.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter' && (!multiline || e.metaKey)) { e.preventDefault(); finish(onCommit, editor.value); }
    if (e.key === 'Escape') { e.preventDefault(); finish(onCancel); }
  });
  editor.addEventListener('blur', () => finish(onCommit, editor.value));
  // don't let clicks inside the editor bubble into row-level click handlers
  editor.addEventListener('click', (e) => e.stopPropagation());

  target.replaceWith(editor);
  editor.focus();
  grow();
  if (selectAll) editor.select();
  return editor;
}
