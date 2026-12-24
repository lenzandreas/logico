import { ROOMS, LEVELS, row } from './levels.js';
import { picture, unseen, framed } from './art.js';
import { THEMES } from './themes.js';
import { mount } from './play.js';
import { el, button, store } from './dom.js';

const $ = (id) => document.getElementById(id);
const solved = new Set(store('solved') ?? []);
const artOf = (l) => framed(solved.has(l.id) ? picture(l.room, ROOMS[l.room].levels.findIndex((x) => x.id === l.id)) : unseen(), THEMES[l.room].wood);
const uri = (svg) => 'data:image/svg+xml,' + encodeURIComponent(svg);
const paint = (e, { wall, panel }) => { e.style.setProperty('--wall', wall); e.style.setProperty('--panel', panel); };
const nextUnsolved = (from = 0) => [...LEVELS.slice(from), ...LEVELS.slice(0, from)].find((l) => !solved.has(l.id));
let wall = null;

function gallery() {
  const next = nextUnsolved();
  $('go').href = '#' + (next ?? LEVELS[0]).id;
  $('go').textContent = !solved.size ? 'Start' : next ? `Continue: ${next.title}` : 'Hang them again';
  $('rooms').replaceChildren(...ROOMS.map((room, r) => {
    const box = el('section', { className: 'room' }, el('h2', { textContent: room.name }), el('ol', {}, ...room.levels.map((x) => {
      const l = { ...x, room: r }, done = solved.has(l.id), a = el('a', { href: '#' + l.id, className: done ? 'done' : '' });
      a.innerHTML = `<svg viewBox="0 0 160 134" aria-hidden="true"><g class="hang"><path d="M40 38L80 9L120 38" fill="none" stroke="#2e1c0c" stroke-width="3.4"/><path d="M40 38L80 9L120 38" fill="none" stroke="#ecd3a0" stroke-width="2"/><rect x="13" y="40" width="142" height="98" rx="3" opacity=".3"/><image href="${uri(artOf(l))}" x="10" y="33" width="140" height="99.4"/></g><circle cx="80" cy="9" r="6" fill="#2b1c10"/><circle cx="80" cy="9" r="5.2" fill="#e9c27a"/><circle cx="78.5" cy="7.5" r="1.8" fill="#fff" opacity=".8"/></svg>`;
      a.append(el('span', { textContent: l.title }));
      if (done) a.setAttribute('aria-label', `${l.title}, solved`);
      return el('li', {}, a);
    })));
    paint(box, THEMES[r]);
    return box;
  }));
}
// The title picture: one nail is out, and the picture has just begun to go.
$('hero').innerHTML = `<svg viewBox="0 0 420 330" aria-hidden="true"><g transform="rotate(13 288 52)"><path d="M176 150L288 52L356 150" fill="none" stroke="#1a0f07" stroke-width="9"/><path d="M176 150L288 52L356 150" fill="none" stroke="#ecd3a0" stroke-width="6"/><path d="M176 150L288 52L356 150" fill="none" stroke="#5a3414" stroke-opacity=".35" stroke-width="6" stroke-dasharray="2.2 5"/><rect x="152" y="152" width="236" height="168" rx="4" opacity=".35"/><image href="${uri(framed(picture(0, 3), THEMES[0].wood))}" x="144" y="142" width="236" height="167.5"/></g><circle cx="291" cy="57" r="13" opacity=".4"/><circle cx="288" cy="52" r="13" fill="#2b1c10"/><circle cx="288" cy="52" r="11.5" fill="#e9c27a"/><circle cx="288" cy="52" r="9.5" fill="#5aa8ff"/><circle cx="284.5" cy="48.5" r="3" fill="#fff" opacity=".85"/><circle cx="104" cy="68" r="5" opacity=".6"/><g transform="translate(70 118) rotate(-38)"><path d="M-3.5 0H3.5L2.5 46L0 56L-2.5 46Z" fill="#b9c4c9"/><circle r="13" fill="#2b1c10"/><circle r="11.5" fill="#e9c27a"/><circle r="9.5" fill="#f25c45"/><circle cx="-3.5" cy="-3.5" r="3" fill="#fff" opacity=".85"/></g></svg>`;

const sayText = (t) => { $('say').textContent = t; };
function openWall(level, extra = {}) {
  $('title').textContent = level.title; $('rule').textContent = level.rule;
  $('stage').replaceChildren(); $('controls').replaceChildren(); sayText('');
  const theme = THEMES[level.room ?? 5];
  paint($('wall'), theme); $('wall').classList.toggle('lit', solved.has(level.id));
  document.querySelector('meta[name=theme-color]').content = theme.wall;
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
      const first = !solved.has(l.id);
      solved.add(l.id); store('solved', [...solved]);
      if (first) wall.setArt(artOf(l), true);
      $('wall').classList.add('lit');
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
  }, { art: framed(picture(5, 2), THEMES[5].wood), win() {} });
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
