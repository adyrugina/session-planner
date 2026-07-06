// main.js — boot + hash router ('' → home, '#/s/<id>' → session editor)

import { init, subscribe } from './store.js';
import { renderHome } from './home.js';
import { renderSession } from './session.js';
import { el } from './util.js';

const app = document.getElementById('app');
let lastHash = null;

function route() {
  const animate = location.hash !== lastHash;
  lastHash = location.hash;
  const m = location.hash.match(/^#\/s\/(.+)$/);
  app.replaceChildren(m ? renderSession(m[1], animate) : renderHome(animate));
}

window.addEventListener('hashchange', () => {
  window.scrollTo(0, 0);
  route();
});
subscribe(route);

try {
  await init();
  route();
} catch (err) {
  app.replaceChildren(
    el('div', { class: 'boot-error' },
      el('h1', {}, 'Could not load data'),
      el('p', {}, String(err.message || err)),
      el('p', { class: 'muted' }, 'Check data.json in the Session-Planner folder — if it was hand-edited, it may contain a JSON syntax error. A last-good copy is kept in data.json.bak.'),
    ),
  );
}
