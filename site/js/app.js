import { ROOMS, LEVELS, row } from './levels.js';
import { picture, unseen } from './art.js';
import { mount } from './play.js';
import { el, button, store } from './dom.js';

const $ = (id) => document.getElementById(id);
const solved = new Set(store('solved') ?? []);
const artOf = (l) => (solved.has(l.id) ? picture(l.room, ROOMS[l.room].levels.findIndex((x) => x.id === l.id)) : unseen());
const nextUnsolved = (from = 0) => [...LEVELS.slice(from), ...LEVELS.slice(0, from)].find((l) => !solved.has(l.id));
let wall = null;

function gallery() {
  const next = nextUnsolved();
  $('go').href = '#' + (next ?? LEVELS[0]).id;
  $('go').textContent = !solved.size ? 'Start' : next ? `Continue: ${next.title}` : 'Hang them again';
  $('rooms').replaceChildren(...ROOMS.map((room, r) => el('section', { className: 'room' },
    el('h2', { textContent: room.name }),
    el('ol', {}, ...room.levels.map((x) => {
      const l = { ...x, room: r }, a = el('a', { href: '#' + l.id, className: solved.has(l.id) ? 'done' : '' });
      const uri = 'data:image/svg+xml,' + encodeURIComponent(artOf(l));
      a.innerHTML = `<svg viewBox="0 0 160 132" aria-hidden="true"><g class="hang"><path d="M34 40L80 8L126 40" fill="none" stroke="#ecd3a0" stroke-width="2"/><rect x="14" y="44" width="138" height="92" fill="#0a222966"/><rect x="10" y="38" width="140" height="92" fill="#a86f35"/><rect x="13" y="41" width="134" height="86" fill="#d79a55"/><rect x="18" y="46" width="124" height="76" fill="#f6eedc"/><image href="${uri}" x="22" y="48.5" width="116" height="71" preserveAspectRatio="none"/></g><circle cx="80" cy="8" r="5" fill="${['#f0563f', '#58a6ff', '#f5bd3d', '#fff8e8'][r % 4]}"/></svg>`;
      a.append(el('span', { textContent: l.title }));
      if (solved.has(l.id)) a.setAttribute('aria-label', `${l.title}, solved`);
      return el('li', {}, a);
    })))));
}

const sayText = (t) => { $('say').textContent = t; };
function openWall(level, extra = {}) {
  $('title').textContent = level.title; $('rule').textContent = level.rule;
  $('stage').replaceChildren(); $('controls').replaceChildren(); sayText('');
  const key = 'at-' + level.id;
  wall = mount({
    level, stage: $('stage'), controls: $('controls'), say: sayText,
    saved: store(key), save: (s) => store(key, s), ...extra,
  });
}
function play(l) {
  const i = LEVELS.indexOf(l);
  $('count').hidden = true;
  for (const [id, x] of [['prev', LEVELS[i - 1]], ['next', LEVELS[i + 1]]]) { $(id).hidden = !x; if (x) $(id).href = '#' + x.id; }
  openWall(l, {
    art: artOf(l),
    win() {
      solved.add(l.id); store('solved', [...solved]);
      wall.setArt(artOf(l));
      const next = nextUnsolved(i + 1);
      sayText('Solved.');
      $('say').append(' ', el('a', { href: next ? '#' + next.id : '#gallery', textContent: next ? `Next: ${next.title}` : 'Every picture is hung. See the gallery' }));
    },
  });
}
let nails = store('bench-nails') ?? 3;
function workbench() {
  $('prev').hidden = $('next').hidden = true; $('count').hidden = false;
  $('count').replaceChildren(...[1, 2, 3, 4, 5].map((n) => button(n === 1 ? '1 nail' : String(n), () => { nails = n; store('bench-nails', n); route(); }, { 'aria-pressed': n === nails })));
  openWall({
    id: 'bench-' + nails, title: 'Workbench', kind: 'wind', goal: [], nails: row(['red', 'blue', 'gold', 'white', 'red'].slice(0, nails)),
    rule: 'No goal and no rules. Wind, fasten, and tap nails to pull them.',
  }, { art: picture(5, 2), win() {} });
}
function route() {
  wall?.stop(); wall = null;
  const id = location.hash.slice(1), level = LEVELS.find((l) => l.id === id), bench = id === 'workbench';
  $('gallery').hidden = Boolean(level || bench); $('wall').hidden = !(level || bench);
  if (level) play(level); else if (bench) workbench(); else gallery();
  document.title = level || bench ? `${level?.title ?? 'Workbench'} · Hang by a Thread` : 'Hang by a Thread';
  scrollTo(0, 0);
}
addEventListener('hashchange', route);
route();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
