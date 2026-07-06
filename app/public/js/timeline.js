// timeline.js — timing computation.
//
// Semantics (see _DECISIONS.md): a session has a single start time; every
// block starts where the previous one ends. Durations are the only other
// input — nothing is ever auto-adjusted.

import { toMin } from './util.js';

export const DEFAULT_START = '09:00';

export function computeTimeline(session) {
  const entries = new Map();   // blockId -> { start, end } (minutes)
  const groupMeta = new Map(); // groupId -> { start, total }

  let cursor = toMin(session.startTime || DEFAULT_START);

  const walk = (block) => {
    entries.set(block.id, { start: cursor, end: cursor + block.duration });
    cursor += block.duration;
  };

  for (const item of session.items) {
    if (item.type === 'block') {
      walk(item);
    } else {
      const start = cursor;
      let total = 0;
      for (const b of item.blocks) { walk(b); total += b.duration; }
      groupMeta.set(item.id, { start, total });
    }
  }

  return { entries, groupMeta, computedEnd: cursor };
}

export function allBlocks(session) {
  const out = [];
  for (const item of session.items) {
    if (item.type === 'block') out.push(item);
    else out.push(...item.blocks);
  }
  return out;
}
