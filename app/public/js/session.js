// session.js — session editor: header, legend, timeline with groups/blocks,
// inline editing, drag reorder.

import { el, icon, uid, toHHMM, fmtDur, inlineEdit, renderRichText } from './util.js';
import { get, mutate, touch, emit, findSession, locateBlock, locateItem } from './store.js';
import { computeTimeline, allBlocks, DEFAULT_START } from './timeline.js';

const PRESET_COLORS = ['#3d7fc1', '#56a662', '#d64f3f', '#edc843', '#8e6bbf', '#3aa8a0', '#e8883c', '#d66a9c', '#8a94a0'];

let pendingEdit = null;    // { id, field } — auto-open an editor after next render
let drag = null;           // { kind: 'block' | 'group', id }
let dropAt = null;         // { list, index } — insertion point while dragging
let session = null;        // session currently being rendered

export function renderSession(id, animate = true) {
  const data = get();
  session = findSession(id);
  if (!session) {
    location.hash = '#/';
    return el('div');
  }
  const tl = computeTimeline(session);

  const page = el('div', { class: 'page page-session' + (animate ? ' animate-in' : '') },
    el('div', { class: 'topbar' },
      el('a', { class: 'back-link', href: '#/' }, '← Sessions'),
      el('div', { id: 'save-status', class: 'save-status saved' }, 'Saved'),
    ),
    renderHeader(tl),
    renderLegend(data),
    el('div', { class: 'cols-header' },
      el('span', {}, 'Time'),
      el('span', {}),
      el('span', {}, 'Title and description'),
      el('span', {}, 'Additional info'),
    ),
    renderTimeline(tl),
    el('div', { class: 'add-bar' },
      el('button', { class: 'btn', onClick: () => addBlock(session.items) }, icon('plus'), 'Add block'),
      el('button', {
        class: 'btn',
        onClick: () => {
          const g = { type: 'group', id: uid(), title: '', collapsed: false, blocks: [] };
          pendingEdit = { id: g.id, field: 'gtitle' };
          mutate(() => { session.items.push(g); touch(session); });
        },
      }, icon('plus'), 'Add group'),
    ),
  );

  if (pendingEdit) {
    const pe = pendingEdit;
    pendingEdit = null;
    setTimeout(() => {
      const target = document.querySelector(`[data-edit="${pe.id}:${pe.field}"]`);
      if (target) target.click();
    }, 0);
  }
  return page;
}

// ---------- header ----------

function renderHeader(tl) {
  const titleEl = el('h1', {
    class: 'session-title',
    dataset: { edit: `${session.id}:title` },
    onClick: () => inlineEdit(titleEl, {
      value: session.title,
      selectAll: true,
      onCommit: (v) => mutate(() => { session.title = v.trim() || 'Untitled session'; touch(session); }),
      onCancel: () => emit(),
    }),
  }, session.title);

  const descEl = el('p', {
    class: 'session-desc' + (session.description ? '' : ' ghost'),
    dataset: { edit: `${session.id}:desc` },
    onClick: () => inlineEdit(descEl, {
      value: session.description,
      multiline: true,
      placeholder: 'Write a short description of your session',
      onCommit: (v) => mutate(() => { session.description = v.trim(); touch(session); }),
      onCancel: () => emit(),
    }),
  }, session.description || 'Write a short description of your session');

  const blocks = allBlocks(session);
  return el('header', { class: 'session-header' },
    titleEl,
    descEl,
    el('div', { class: 'session-meta' },
      metaField('Starts', timeInput()),
      metaField('Date', dateInput()),
      blocks.length
        ? el('span', { id: 'end-chip', class: 'end-chip' },
            `${toHHMM(tl.entries.get(blocks[0].id).start)} → ${toHHMM(tl.computedEnd)}`,
            el('span', { class: 'chip-dur' }, ` · ${fmtDur(blocks.reduce((s, b) => s + b.duration, 0))}`))
        : null,
    ),
  );
}

function metaField(label, input) {
  return el('label', { class: 'meta-field' }, el('span', { class: 'meta-label' }, label), input);
}

function dateInput() {
  const input = el('input', { type: 'date', class: 'meta-input' });
  input.value = session.date || '';
  input.addEventListener('change', () => {
    mutate(() => { session.date = input.value || null; touch(session); }, { silent: true });
  });
  input.addEventListener('blur', () => emit());
  return input;
}

function timeInput() {
  const input = el('input', { type: 'time', class: 'meta-input' });
  input.value = session.startTime || DEFAULT_START;
  input.addEventListener('change', () => {
    mutate(() => { session.startTime = input.value || DEFAULT_START; touch(session); }, { silent: true });
  });
  input.addEventListener('blur', () => emit());
  return input;
}

function mutateItems(fn) {
  mutate(() => {
    fn();
    touch(session);
  });
}

// ---------- legend ----------

function renderLegend(data) {
  const row = el('div', { class: 'legend' });
  for (const entry of data.legend) {
    const labelEl = el('span', {
      class: 'legend-label',
      dataset: { edit: `${entry.id}:legend` },
      onClick: () => inlineEdit(labelEl, {
        value: entry.label,
        selectAll: true,
        placeholder: 'Label',
        onCommit: (v) => mutate(() => { entry.label = v.trim() || 'Untitled'; }),
        onCancel: () => emit(),
      }),
    }, entry.label);
    row.append(el('span', { class: 'legend-chip' },
      el('span', { class: 'swatch', style: `background:${entry.color}` }),
      labelEl,
      el('button', {
        class: 'legend-remove', title: 'Remove colour',
        onClick: () => mutate(() => { data.legend = data.legend.filter((l) => l.id !== entry.id); }),
      }, '×'),
    ));
  }
  row.append(el('button', {
    class: 'legend-add', title: 'Add a colour',
    onClick: () => {
      const used = new Set(data.legend.map((l) => l.color));
      const color = PRESET_COLORS.find((c) => !used.has(c)) || PRESET_COLORS[data.legend.length % PRESET_COLORS.length];
      const entry = { id: uid(), color, label: '' };
      pendingEdit = { id: entry.id, field: 'legend' };
      mutate(() => data.legend.push(entry));
    },
  }, icon('plus'), 'colour'));
  return row;
}

// ---------- timeline ----------

function renderTimeline(tl) {
  const timeline = el('div', { class: 'timeline' });

  session.items.forEach((item, idx) => {
    if (item.type === 'group') {
      timeline.append(renderGroup(item, idx, tl));
    } else {
      timeline.append(renderBlockRow(item, tl, session.items, idx, null));
    }
  });

  if (!session.items.length) {
    timeline.append(el('div', { class: 'empty-state' },
      el('p', { class: 'empty-title' }, 'Empty timeline'),
      el('p', { class: 'muted' }, 'Add a block or a group to start planning.'),
    ));
  }

  // catch-all: dragging below everything drops at the end of the session
  timeline.addEventListener('dragover', (e) => {
    if (!drag) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDropMark(timeline, 'drop-end');
    dropAt = { list: session.items, index: session.items.length };
  });
  timeline.addEventListener('drop', onDrop);

  return timeline;
}

// ---------- blocks ----------

function renderBlockRow(block, tl, list, index, group) {
  const data = get();
  const t = tl.entries.get(block.id);
  const legendEntry = data.legend.find((l) => l.id === block.colorId);

  const row = el('div', { class: 'block-row', dataset: { id: block.id } });

  // TIME cell
  const timeLine = el('div', { class: 'time-line' },
    el('span', { class: 'mono time-text' }, toHHMM(t.start)),
  );

  const durLine = el('div', {
    class: 'dur-line',
    dataset: { edit: `${block.id}:dur` },
    title: 'Duration — click to edit',
    onClick: () => {
      const editor = inlineEdit(durLine, {
        value: String(block.duration),
        type: 'number',
        onCommit: (v) => {
          const n = parseInt(v, 10);
          mutate(() => { if (!isNaN(n) && n > 0) block.duration = n; touch(session); });
        },
        onCancel: () => emit(),
      });
      editor.min = '1';
      editor.classList.add('dur-editor');
    },
  }, el('span', { class: 'mono' }, el('b', {}, String(block.duration)), 'm'));

  const timeCell = el('div', { class: 'cell-time' }, timeLine, durLine);

  // TITLE cell
  const titleEl = el('div', {
    class: 'block-title' + (block.title ? '' : ' ghost'),
    dataset: { edit: `${block.id}:title` },
    onClick: () => inlineEdit(titleEl, {
      value: block.title,
      placeholder: 'Block title',
      selectAll: true,
      onCommit: (v) => mutate(() => { block.title = v.trim(); touch(session); }),
      onCancel: () => emit(),
    }),
  }, block.title || 'Untitled block');

  const descEl = el('div', {
    class: 'block-desc' + (block.description ? '' : ' ghost-hover'),
    dataset: { edit: `${block.id}:desc` },
    onClick: () => inlineEdit(descEl, {
      value: block.description,
      multiline: true,
      placeholder: 'Description — lines starting “- ” become bullets',
      onCommit: (v) => mutate(() => { block.description = v; touch(session); }),
      onCancel: () => emit(),
    }),
  }, block.description ? renderRichText(block.description) : 'Add description');

  // INFO cell
  const infoEl = el('div', {
    class: 'cell-info' + (block.info ? '' : ' ghost-hover'),
    dataset: { edit: `${block.id}:info` },
    onClick: () => inlineEdit(infoEl, {
      value: block.info,
      multiline: true,
      placeholder: 'Additional info',
      onCommit: (v) => mutate(() => { block.info = v; touch(session); }),
      onCancel: () => emit(),
    }),
  }, block.info ? renderRichText(block.info) : 'Add info');

  // toolbar
  const grip = el('button', { class: 'icon-btn grip', title: 'Drag to reorder' }, icon('grip'));
  makeDraggable(grip, row, 'block', block.id);

  const tools = el('div', { class: 'row-tools' },
    grip,
    el('button', {
      class: 'icon-btn', title: '−5 min',
      onClick: () => mutate(() => { block.duration = Math.max(5, block.duration - 5); touch(session); }),
    }, icon('minus')),
    el('button', {
      class: 'icon-btn', title: '+5 min',
      onClick: () => mutate(() => { block.duration += 5; touch(session); }),
    }, icon('plus')),
    colorButton(block, legendEntry),
    el('button', {
      class: 'icon-btn', title: 'Duplicate',
      onClick: () => mutateItems(() => {
        const copy = structuredClone(block);
        copy.id = uid();
        list.splice(index + 1, 0, copy);
      }),
    }, icon('copy')),
    el('button', {
      class: 'icon-btn danger', title: 'Delete',
      onClick: () => {
        if (block.title && !confirm(`Delete “${block.title}”?`)) return;
        mutateItems(() => { list.splice(index, 1); });
      },
    }, icon('trash')),
  );

  row.append(
    timeCell,
    el('div', { class: 'color-bar', style: legendEntry ? `background:${legendEntry.color}` : '' }),
    el('div', { class: 'cell-title' }, titleEl, descEl),
    infoEl,
    tools,
  );

  // drop target for block drags; top-level rows also position group drags
  row.addEventListener('dragover', (e) => {
    if (!drag) return;
    if (drag.kind === 'block') {
      if (drag.id === block.id) return;
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = 'move';
      const before = isBefore(e, row);
      setDropMark(row, before ? 'drop-before' : 'drop-after');
      dropAt = { list, index: index + (before ? 0 : 1) };
    } else if (drag.kind === 'group' && !group) {
      e.preventDefault();
      e.stopPropagation();
      const before = isBefore(e, row);
      setDropMark(row, before ? 'drop-before' : 'drop-after');
      dropAt = { list: session.items, index: index + (before ? 0 : 1) };
    }
    // group drag over a grouped block: bubble to the band handler
  });
  row.addEventListener('drop', onDrop);

  return row;
}

function colorButton(block, legendEntry) {
  const wrap = el('span', { class: 'color-btn-wrap' });
  const btn = el('button', { class: 'icon-btn', title: 'Colour' },
    el('span', { class: 'swatch', style: `background:${legendEntry ? legendEntry.color : 'var(--bar-grey)'}` }),
  );
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (wrap.querySelector('.popover')) { wrap.querySelector('.popover').remove(); return; }
    const pop = el('div', { class: 'popover' });
    for (const entry of get().legend) {
      pop.append(el('button', { class: 'popover-item' + (block.colorId === entry.id ? ' active' : ''), onClick: () => pick(entry.id) },
        el('span', { class: 'swatch', style: `background:${entry.color}` }), entry.label));
    }
    pop.append(el('button', { class: 'popover-item' + (block.colorId == null ? ' active' : ''), onClick: () => pick(null) },
      el('span', { class: 'swatch', style: 'background:var(--bar-grey)' }), 'None'));
    wrap.append(pop);
    setTimeout(() => document.addEventListener('click', () => pop.remove(), { once: true }), 0);
  });
  const pick = (colorId) => mutate(() => { block.colorId = colorId; touch(session); });
  wrap.append(btn);
  return wrap;
}

// ---------- groups ----------

function renderGroup(group, itemIndex, tl) {
  const meta = tl.groupMeta.get(group.id);

  const band = el('section', { class: 'group-band' + (group.collapsed ? ' collapsed' : ''), dataset: { gid: group.id } });

  const nameEl = el('span', {
    class: 'g-name' + (group.title ? '' : ' ghost'),
    dataset: { edit: `${group.id}:gtitle` },
    onClick: () => inlineEdit(nameEl, {
      value: group.title,
      placeholder: 'Group name',
      selectAll: true,
      onCommit: (v) => mutate(() => { group.title = v.trim(); touch(session); }),
      onCancel: () => emit(),
    }),
  }, group.title || 'Untitled group');

  const grip = el('button', { class: 'icon-btn grip', title: 'Drag to reorder group' }, icon('grip'));
  makeDraggable(grip, band, 'group', group.id);

  const header = el('div', { class: 'group-header' },
    el('div', { class: 'gh-top' },
      el('span', { class: 'mono g-time' }, group.blocks.length ? toHHMM(meta.start) : '—'),
      el('span', { class: 'mono g-dur' }, `(${fmtDur(meta.total)})`),
    ),
    el('div', { class: 'gh-name' },
      el('button', {
        class: 'chev' + (group.collapsed ? ' closed' : ''),
        title: group.collapsed ? 'Expand' : 'Collapse',
        onClick: () => mutate(() => { group.collapsed = !group.collapsed; }),
      }, icon('chevron')),
      nameEl,
    ),
    el('div', { class: 'row-tools' },
      grip,
      el('button', { class: 'icon-btn', title: 'Add block to group', onClick: () => addBlock(group.blocks) }, icon('plus')),
      el('button', {
        class: 'icon-btn danger', title: 'Delete group',
        onClick: () => {
          const n = group.blocks.length;
          if (!confirm(`Delete group “${group.title || 'Untitled'}”${n ? ` and its ${n} block${n > 1 ? 's' : ''}` : ''}?`)) return;
          mutateItems(() => { session.items.splice(itemIndex, 1); });
        },
      }, icon('trash')),
    ),
  );

  // dropping a block on the header: top half = before the group, bottom half = into its start
  header.addEventListener('dragover', (e) => {
    if (!drag || drag.kind !== 'block') return; // group drags handled by the band
    e.preventDefault();
    e.stopPropagation();
    if (isBefore(e, header)) {
      setDropMark(band, 'drop-before');
      dropAt = { list: session.items, index: itemIndex };
    } else {
      setDropMark(header, 'drop-into');
      dropAt = { list: group.blocks, index: group.collapsed ? group.blocks.length : 0 };
    }
  });
  header.addEventListener('drop', onDrop);

  const body = el('div', { class: 'group-body' });
  group.blocks.forEach((b, i) => {
    body.append(renderBlockRow(b, tl, group.blocks, i, group));
  });
  body.append(el('button', { class: 'add-inline', onClick: () => addBlock(group.blocks) }, icon('plus'), 'Add block'));

  band.append(header, body);

  // band-level drags: position group drags around the band; append stray block drags
  band.addEventListener('dragover', (e) => {
    if (!drag) return;
    if (drag.kind === 'group') {
      if (drag.id === group.id) return;
      e.preventDefault();
      e.stopPropagation();
      const before = isBefore(e, band);
      setDropMark(band, before ? 'drop-before' : 'drop-after');
      dropAt = { list: session.items, index: itemIndex + (before ? 0 : 1) };
    } else {
      e.preventDefault();
      e.stopPropagation();
      setDropMark(band, 'drop-end');
      dropAt = { list: group.blocks, index: group.blocks.length };
    }
  });
  band.addEventListener('drop', onDrop);

  return band;
}

function addBlock(list) {
  const b = { type: 'block', id: uid(), title: '', description: '', info: '', duration: 5, colorId: null };
  pendingEdit = { id: b.id, field: 'title' };
  mutateItems(() => { list.push(b); });
}

// ---------- drag & drop plumbing ----------

function makeDraggable(handle, rowEl, kind, id) {
  handle.draggable = true;
  handle.addEventListener('dragstart', (e) => {
    drag = { kind, id };
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.setDragImage(rowEl, 24, 24);
    requestAnimationFrame(() => rowEl.classList.add('dragging'));
  });
  handle.addEventListener('dragend', () => {
    drag = null;
    rowEl.classList.remove('dragging');
    clearDropMarks();
  });
}

function isBefore(e, elm) {
  const r = elm.getBoundingClientRect();
  return e.clientY < r.top + r.height / 2;
}

function setDropMark(elm, cls) {
  clearDropMarks();
  elm.classList.add(cls);
}

function clearDropMarks() {
  document.querySelectorAll('.drop-before, .drop-after, .drop-into, .drop-end')
    .forEach((n) => n.classList.remove('drop-before', 'drop-after', 'drop-into', 'drop-end'));
  dropAt = null;
}

function onDrop(e) {
  e.preventDefault();
  e.stopPropagation();
  if (!drag || !dropAt) return;
  const { kind, id } = drag;
  const target = dropAt;
  drag = null;
  mutateItems(() => {
    const loc = kind === 'block' ? locateBlock(session, id) : locateItem(session, id);
    if (!loc) return;
    const [moved] = loc.list.splice(loc.index, 1);
    let idx = target.index;
    if (target.list === loc.list && loc.index < idx) idx--;
    target.list.splice(idx, 0, moved);
  });
}
