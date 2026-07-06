// store.js — in-memory state, auto-save to the server, change notifications

import { allBlocks, DEFAULT_START } from './timeline.js';

let data = null;
const listeners = new Set();

export let saveStatus = 'saved'; // 'saved' | 'saving' | 'error'
let saveTimer = null;
let dirty = false;

export async function init() {
  const res = await fetch('/api/data');
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `server responded ${res.status}`);
  }
  data = await res.json();
  if (migrate()) scheduleSave();
}

// Legacy data shapes: an early version had header startTime/targetEndTime,
// then a version with block-level locks (lockedAt) where the first block's
// lock was the session start. The model is back to a single session
// startTime — derive it from the first block's lock and strip lock fields.
function migrate() {
  let changed = false;
  for (const s of data.sessions) {
    if (!s.startTime) {
      const first = allBlocks(s)[0];
      s.startTime = (first && first.lockedAt) || DEFAULT_START;
      changed = true;
    }
    if ('targetEndTime' in s) { delete s.targetEndTime; changed = true; }
    for (const b of allBlocks(s)) {
      if ('lockedAt' in b) { delete b.lockedAt; changed = true; }
    }
  }
  return changed;
}

export const get = () => data;

export function subscribe(fn) {
  listeners.add(fn);
}

export function emit() {
  for (const fn of listeners) fn();
}

// mutate(fn): apply a change, schedule a save, re-render.
// {silent: true} saves without re-rendering (for live input tweaks).
export function mutate(fn, { silent = false } = {}) {
  fn(data);
  scheduleSave();
  if (!silent) emit();
}

function scheduleSave() {
  dirty = true;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, 500);
  if (saveStatus !== 'saving') setStatus('saving');
}

async function save() {
  dirty = false;
  try {
    const res = await fetch('/api/data', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('save failed');
    if (!dirty) setStatus('saved');
  } catch {
    setStatus('error');
  }
}

function setStatus(s) {
  saveStatus = s;
  const elm = document.getElementById('save-status');
  if (elm) {
    elm.textContent = s === 'saving' ? 'Saving…' : s === 'error' ? 'Save failed — is the server running?' : 'Saved';
    elm.className = 'save-status ' + s;
  }
}

// Flush pending changes if the tab closes mid-debounce.
window.addEventListener('pagehide', () => {
  if (dirty && data) {
    navigator.sendBeacon('/api/data', new Blob([JSON.stringify(data)], { type: 'application/json' }));
  }
});

// ---- session/block helpers ----

export const findSession = (id) => data.sessions.find((s) => s.id === id);

export function touch(session) {
  session.lastEdited = new Date().toISOString();
}

// Locate a block anywhere in a session: returns { list, index, group|null }
export function locateBlock(session, blockId) {
  for (let i = 0; i < session.items.length; i++) {
    const item = session.items[i];
    if (item.type === 'block' && item.id === blockId) return { list: session.items, index: i, group: null };
    if (item.type === 'group') {
      const j = item.blocks.findIndex((b) => b.id === blockId);
      if (j >= 0) return { list: item.blocks, index: j, group: item };
    }
  }
  return null;
}

export function locateItem(session, itemId) {
  const i = session.items.findIndex((it) => it.id === itemId);
  return i >= 0 ? { list: session.items, index: i } : null;
}
