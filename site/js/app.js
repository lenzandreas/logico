import { button, store } from './ui.js';
import * as thread from './thread.js';
import * as rings from './rings.js';
import * as lockbox from './lockbox.js';

const $ = (id) => document.getElementById(id);
const GAMES = { thread, rings, lockbox };
const solved = new Set(store('solved') ?? []);
let game = 'thread', level = 0, unmount = null;

function open(g, l) {
  unmount?.();
  game = g; level = l;
  const G = GAMES[g];
  $('games').replaceChildren(...Object.entries(GAMES).map(([k, x]) => button(x.title, () => go(k, 0), { 'aria-pressed': k === g })));
  $('title').textContent = G.LEVELS[l].name;
  scrollTo(0, 0);
  $('rule').textContent = G.rule;
  $('stage').replaceChildren(); $('controls').replaceChildren(); $('say').textContent = '';
  chips();
  unmount = G.mount({
    level: G.LEVELS[l], stage: $('stage'), controls: $('controls'),
    say: (t) => { $('say').textContent = t; },
    win: (t) => { solved.add(`${g}-${l}`); store('solved', [...solved]); $('say').textContent = t; chips(); },
  });
}
function chips() {
  $('levels').replaceChildren(...GAMES[game].LEVELS.map((x, i) =>
    button(i + 1 + (solved.has(`${game}-${i}`) ? ' ✓' : ''), () => go(game, i), { 'aria-pressed': i === level, 'aria-label': `Level ${i + 1}: ${x.name}` })));
}
const go = (g, l) => { const h = `${g}-${l + 1}`; if (location.hash.slice(1) === h) open(g, l); else location.hash = h; };
function route() {
  const [g, l] = location.hash.slice(1).split('-');
  if (GAMES[g]?.LEVELS[l - 1]) open(g, l - 1); else open('thread', 0);
}
addEventListener('hashchange', route);
route();
