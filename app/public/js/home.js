// home.js — sessions home screen: flat list sorted by last edited

import { el, icon, uid, fmtEdited, fmtDur, fmtDate, inlineEdit } from './util.js';
import { get, mutate, touch, emit } from './store.js';
import { allBlocks, DEFAULT_START } from './timeline.js';

export function renderHome(animate = true) {
  const data = get();
  const sessions = [...data.sessions].sort((a, b) => (b.lastEdited || '').localeCompare(a.lastEdited || ''));

  const list = el('div', { class: 'session-list' });

  if (!sessions.length) {
    list.append(
      el('div', { class: 'empty-state' },
        el('p', { class: 'empty-title' }, 'No sessions yet'),
        el('p', { class: 'muted' }, 'Create your first workshop plan to get started.'),
      ),
    );
  }

  sessions.forEach((s, i) => {
    const totalMin = allBlocks(s).reduce((sum, b) => sum + b.duration, 0);
    const meta = [
      s.date ? fmtDate(s.date) : null,
      totalMin ? fmtDur(totalMin) : null,
      'edited ' + fmtEdited(s.lastEdited),
    ].filter(Boolean).join(' · ');

    const titleEl = el('span', { class: 'session-item-title' }, s.title || 'Untitled session');

    const row = el('div', {
      class: 'session-item',
      style: animate ? `animation-delay: ${Math.min(i * 35, 350)}ms` : 'animation: none',
      onClick: () => { location.hash = `#/s/${s.id}`; },
    },
      el('div', { class: 'session-item-main' },
        titleEl,
        s.description ? el('span', { class: 'session-item-desc' }, s.description) : null,
      ),
      el('span', { class: 'session-item-meta' }, meta),
      el('div', { class: 'session-item-actions', onClick: (e) => e.stopPropagation() },
        actionBtn('pencil', 'Rename', () => {
          inlineEdit(titleEl, {
            value: s.title,
            selectAll: true,
            onCommit: (v) => mutate((d) => { s.title = v.trim() || 'Untitled session'; touch(s); }),
            onCancel: () => emit(),
          });
        }),
        actionBtn('copy', 'Duplicate', () => {
          mutate((d) => {
            const copy = structuredClone(s);
            copy.id = uid();
            copy.title = s.title + ' (copy)';
            regenerateIds(copy);
            touch(copy);
            d.sessions.push(copy);
          });
        }),
        actionBtn('trash', 'Delete', () => {
          if (!confirm(`Delete “${s.title}”? This cannot be undone.`)) return;
          mutate((d) => { d.sessions = d.sessions.filter((x) => x.id !== s.id); });
        }),
      ),
    );
    list.append(row);
  });

  return el('div', { class: 'page page-home' },
    el('header', { class: 'home-header' },
      el('div', {},
        el('h1', { class: 'app-title' }, 'Session Planner'),
        el('p', { class: 'app-sub' }, 'Workshop agendas, on your own disk.'),
      ),
      el('button', {
        class: 'btn btn-primary',
        onClick: () => {
          const s = {
            id: uid(),
            title: 'Untitled session',
            description: '',
            date: null,
            startTime: DEFAULT_START,
            lastEdited: new Date().toISOString(),
            items: [],
          };
          mutate((d) => d.sessions.push(s), { silent: true });
          location.hash = `#/s/${s.id}`;
        },
      }, icon('plus'), 'New session'),
    ),
    list,
    el('div', { id: 'save-status', class: 'save-status saved' }, 'Saved'),
  );
}

function actionBtn(name, title, onClick) {
  return el('button', { class: 'icon-btn', title, onClick }, icon(name));
}

function regenerateIds(session) {
  for (const item of session.items) {
    item.id = uid();
    if (item.type === 'group') for (const b of item.blocks) b.id = uid();
  }
}
