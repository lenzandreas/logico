import { PUZZLES } from './puzzles.js';
import { TYPES, ROMAN, ruleText, ruleCells, cellName } from './rules.js';
import * as S from './state.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};

// ---- saved games -----------------------------------------------------------
const KEY = 'liars-grid/1';
let saved = { solved: {}, games: {} };
try {
  const raw = JSON.parse(localStorage.getItem(KEY));
  if (raw) saved = { solved: raw.solved ?? {}, games: raw.games ?? {} };
} catch { /* private mode or damaged data: start fresh */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* play on, unsaved */ } };

const early = PUZZLES.filter((p) => !p.finale);
const finaleOpen = () => early.every((p) => saved.solved[p.id]);

// ---- contents --------------------------------------------------------------
function renderBook() {
  $('contents').replaceChildren(...PUZZLES.map((p, i) => {
    const solved = saved.solved[p.id], locked = p.finale && !finaleOpen();
    const begun = saved.games[p.id] && S.changed(saved.games[p.id].state, S.fresh(p));
    const state = solved ? 'solved' : locked ? 'needs all eight lies' : begun ? 'begun' : `${p.size} by ${p.size}`;
    const row = el(locked ? 'div' : 'a', { className: locked ? 'locked' : solved ? 'solved' : '' },
      el('span', { className: 'num', textContent: ROMAN[i] }),
      el('span', { className: 'name', textContent: p.title }),
      el('span', { className: 'dots' }),
      el('span', { className: 'state', textContent: state }));
    if (!locked) row.href = '#' + slug(p);
    return el('li', {}, row);
  }));
  $('lies').replaceChildren(...early.flatMap((p) => p.liars.map((i) => {
    const li = el('li');
    if (saved.solved[p.id]) li.append(el('span', { className: 'struck', textContent: ruleText(p.rules[i]) }));
    else li.setAttribute('aria-label', 'Not yet exposed');
    return li;
  })));
}

// ---- playing ---------------------------------------------------------------
let p = null, s = null, past = [], future = [];
let sel = 0, focus = -1, noting = false;

const slug = (q) => 'puzzle-' + (PUZZLES.indexOf(q) + 1);
const solved = () => Boolean(saved.solved[p.id]) && S.isSolved(p, s);

function open(q) {
  p = q; sel = 0; focus = -1; noting = false;
  const g = saved.games[p.id];
  const ok = g && S.valid(p, g.state);
  s = ok ? g.state : S.fresh(p);
  past = ok ? (g.past ?? []).filter((x) => S.valid(p, x)) : [];
  future = [];
  $('p-title').textContent = p.title;
  $('claim').textContent = p.lies === 1 ? 'Exactly one of these rules is false.' : 'Exactly two of these rules are false.';
  buildBoard();
  buildRules();
  say('');
  render();
}

function commit(next, message = '') {
  if (solved() || !S.changed(next, s)) return;
  past.push(s); if (past.length > 200) past.shift();
  future = []; s = next;
  settle(message);
}
function settle(message = '') {
  if (S.isSolved(p, s)) {
    s = S.keep(s);
    saved.solved[p.id] = true;
    message = '';
  } else if (S.isFull(s)) {
    message = S.isSolved(p, { ...s, marks: p.rules.map((_, i) => (p.liars.includes(i) ? S.LIE : 0)) })
      ? `Every number is in its place. Now strike out the false ${p.lies > 1 ? 'rules' : 'rule'}.`
      : 'The grid is full, but something does not agree.';
  }
  saved.games[p.id] = { state: s, past: past.slice(-60) };
  save(); say(message); render();
}
function undo() { if (past.length && !solved()) { future.push(s); s = past.pop(); settle(); } }
function redo() { if (future.length && !solved()) { past.push(s); s = future.pop(); settle(); } }
const say = (text) => { $('status').textContent = text; };

function enter(v, asNote = noting) {
  if (solved()) return;
  if (asNote && s.cells[sel]) return say('That cell already holds a number.');
  commit(asNote ? S.writeNote(s, sel, v) : S.writeNumber(p, s, sel, v));
}

// Grid lines with a slightly unsteady hand, but the same every time.
function inkLines(N) {
  let seed = 11 * N, d = '', outer = '';
  const wob = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - .5) * .035;
  for (let i = 0; i <= N; i++) for (const flip of [false, true]) {
    const at = (x, y) => (flip ? `${y} ${x}` : `${x} ${y}`);
    const path = `M${at(wob() - .02, i + wob())}C${at(N / 3, i + wob())} ${at(2 * N / 3, i + wob())} ${at(N + wob() + .02, i + wob())}`;
    if (i === 0 || i === N) outer += path; else d += path;
  }
  return `<svg class="lines" viewBox="0 0 ${N} ${N}" aria-hidden="true"><path d="${d}" stroke-width=".014"/><path d="${outer}" stroke-width=".04"/></svg>`;
}

function buildBoard() {
  const N = p.size, g = $('grid');
  g.style.setProperty('--n', N);
  document.querySelector('.board').style.setProperty('--n', N);
  g.innerHTML = inkLines(N) + `<svg class="trail" viewBox="0 0 ${N} ${N}" aria-hidden="true"><path/></svg>`;
  g.append(el('span'));
  for (let c = 0; c < N; c++) g.append(el('span', { className: 'head', textContent: 'ABCDEFGH'[c] }));
  for (let i = 0; i < N * N; i++) {
    if (i % N === 0) g.append(el('span', { className: 'head', textContent: i / N + 1 }));
    const b = el('button', { type: 'button', className: 'cell' });
    b.dataset.i = i;
    b.style.setProperty('--tilt', ((i * 37) % 9) - 4 + 'deg');
    g.append(b);
  }
  $('pad').replaceChildren(...Array.from({ length: N }, (_, k) => {
    const b = el('button', { type: 'button', textContent: k + 1 });
    b.dataset.v = k + 1;
    return b;
  }));
}

function buildRules() {
  $('rules').replaceChildren(...p.rules.map((r, i) => {
    const mark = (m, cls, label) => {
      const b = el('button', { type: 'button', className: 'mark ' + cls, textContent: label });
      b.setAttribute('aria-label', `${label === 'Lie' ? 'Mark as a lie' : 'Trust'}: rule ${i + 1}`);
      b.onclick = () => commit(S.markRule(s, i, m));
      return b;
    };
    const text = el('button', { type: 'button', className: 'say' },
      // Plain numerals, because some rules refer to a rule by its number.
      el('span', { className: 'num', textContent: i + 1 }),
      el('span', {}, el('span', { className: 'txt', textContent: ruleText(r, p.lies) })));
    text.onclick = () => { focus = focus === i ? -1 : i; render(); };
    return el('li', {}, text, mark(S.TRUST, 'yes', 'Trust'), mark(S.LIE, 'no', 'Lie'));
  }));
}

function render() {
  const N = p.size, won = solved(), rule = p.rules[focus];
  $('play').classList.toggle('won', won);
  let wash = new Set(), trail = '';
  if (rule) {
    const cells = ruleCells(rule, N), T = TYPES[rule.t];
    wash = new Set(cells);
    if (T.pairs && rule.t !== 'diagonal') {
      // Too many cells to be useful at once: show the partners of the chosen cell.
      wash = new Set(T.pairs(N, rule).filter((q) => q.includes(sel)).flat());
    }
    if (rule.t === 'rise') trail = 'M' + cells.map((c) => `${c % N + .5} ${Math.floor(c / N) + .5}`).join('L');
  }
  document.querySelector('.trail path').setAttribute('d', trail);
  const clash = S.clashes(p, s);
  for (const b of document.querySelectorAll('.cell')) {
    const i = Number(b.dataset.i), v = s.cells[i];
    const blue = s.before && v !== s.before.cells[i];
    b.className = 'cell' + (i === sel && !won ? ' sel' : '') + (wash.has(i) ? ' wash' : '') + (clash.has(i) ? ' clash' : '');
    b.tabIndex = i === sel ? 0 : -1;
    const notes = Array.from({ length: N }, (_, k) => k + 1).filter((n) => s.notes[i] >> (n - 1) & 1);
    const key = v ? `${v}${blue ? 'b' : ''}` : 'n' + notes + (s.before ? '|' + s.before.notes[i] : '');
    if (b.dataset.key !== key) { // redraw only what changed, so only new ink animates
      b.dataset.key = key;
      b.replaceChildren();
      if (v) b.append(el('b', { className: blue ? 'blue' : '', textContent: v }));
      else if (notes.length) b.append(el('span', { className: 'notes' }, ...Array.from({ length: N }, (_, k) => {
        const has = notes.includes(k + 1), old = !s.before || s.before.notes[i] >> k & 1;
        return el('span', { textContent: has ? k + 1 : '', className: has && !old ? 'blue' : '' });
      })));
    }
    b.setAttribute('aria-label', `${cellName(i, N)}, ${v || (notes.length ? 'notes ' + notes.join(' ') : 'empty')}`);
  }
  [...$('rules').children].forEach((li, i) => {
    const local = !TYPES[p.rules[i].t].pairs;
    li.className = (i === focus ? 'on ' : '') + (!won && local && ruleCells(p.rules[i], N).includes(sel) ? 'near' : '');
    li.querySelector('.say').setAttribute('aria-pressed', i === focus);
    li.querySelector('.txt').classList.toggle('struck', s.marks[i] === S.LIE);
    li.querySelector('.yes').setAttribute('aria-pressed', s.marks[i] === S.TRUST);
    li.querySelector('.no').setAttribute('aria-pressed', s.marks[i] === S.LIE);
    for (const b of li.querySelectorAll('.mark')) b.hidden = won;
  });
  $('pad').className = (noting ? 'noting ' : '') + (s.before ? 'blue' : '');
  for (const b of $('pad').children) b.classList.toggle('used', s.cells.filter((v) => v === Number(b.dataset.v)).length >= N);
  $('pad').hidden = won;
  document.querySelector('.tools').hidden = won;
  $('t-notes').setAttribute('aria-pressed', noting);
  // Checking a supposition would answer it, so Check waits until it is settled.
  $('t-suppose').hidden = $('t-check').hidden = Boolean(s.before);
  $('t-keep').hidden = $('t-discard').hidden = !s.before;
  $('t-undo').disabled = !past.length; $('t-redo').disabled = !future.length;
  renderDone(won);
}

function renderDone(won) {
  const box = $('done'), was = box.hidden;
  box.hidden = !won;
  if (!won || !was) return;
  const next = PUZZLES.find((q) => !saved.solved[q.id] && (!q.finale || finaleOpen()));
  const kept = p.lies > 1 ? 'Both lies are kept. They will be back.' : 'The lie is kept. It will be back.';
  box.replaceChildren(
    el('h2', { textContent: 'Solved.' }),
    el('p', { textContent: p.finale ? 'The lie from the very first page was the last one standing. That was chapter one.' : kept }),
    el('a', { className: 'go', href: next ? '#' + slug(next) : '#contents', textContent: next ? `Next: ${next.title}` : 'Back to the contents' }));
  box.scrollIntoView({ block: 'nearest' });
}

// ---- input -----------------------------------------------------------------
$('grid').onclick = (e) => { const c = e.target.closest('.cell'); if (c) { sel = Number(c.dataset.i); render(); } };
$('pad').onclick = (e) => { const b = e.target.closest('button'); if (b) enter(Number(b.dataset.v)); };
$('t-notes').onclick = () => { noting = !noting; render(); };
$('t-undo').onclick = undo;
$('t-redo').onclick = redo;
$('t-suppose').onclick = () => commit(S.suppose(s), 'Blue ink, until you keep or discard it.');
$('t-keep').onclick = () => commit(S.keep(s), 'Kept.');
$('t-discard').onclick = () => commit(S.discard(s), 'Discarded.');
$('t-check').onclick = () => {
  const empty = !S.changed({ c: s.cells, m: s.marks }, { c: S.fresh(p).cells, m: S.fresh(p).marks });
  say(empty ? 'There is nothing to check yet.' : S.hasMistake(p, s) ? 'Something here is wrong.' : 'Nothing is wrong so far.');
};
// Two taps to restart; undo brings the sheet back unless it was solved.
let armed = 0;
$('restart').onclick = () => {
  if (Date.now() - armed > 4000) { armed = Date.now(); return say('Tap “Start again” once more to clear the sheet.'); }
  armed = 0;
  if (solved()) { s = S.fresh(p); past = []; future = []; $('done').hidden = true; settle(); } else commit(S.fresh(p), 'Cleared. Undo brings it back.');
};
addEventListener('keydown', (e) => {
  if ($('play').hidden || !p) return;
  const N = p.size, k = e.key, digit = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1];
  if (e.ctrlKey || e.metaKey) {
    if (k.toLowerCase() === 'z') { e.preventDefault(); (e.shiftKey ? redo : undo)(); }
    else if (k.toLowerCase() === 'y') { e.preventDefault(); redo(); }
    return;
  }
  if (e.altKey) return;
  const move = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[k];
  if (move) {
    const r = Math.min(N - 1, Math.max(0, Math.floor(sel / N) + move[0])), c = Math.min(N - 1, Math.max(0, sel % N + move[1]));
    sel = r * N + c; render();
    document.querySelector(`.cell[data-i="${sel}"]`).focus();
  } else if (digit && Number(digit) <= N) enter(Number(digit), noting || e.shiftKey);
  else if (k === 'Backspace' || k === 'Delete' || k === '0') commit(S.clearCell(s, sel));
  else if (k === 'n' || k === 'N') { noting = !noting; render(); }
  else if (k === 'z' || k === 'Z') undo();
  else if (k === 'y' || k === 'Y') redo();
  else return;
  e.preventDefault();
});

// ---- pages -----------------------------------------------------------------
function route() {
  const hash = location.hash.slice(1), m = /^puzzle-(\d+)$/.exec(hash);
  let q = m && PUZZLES[m[1] - 1];
  if (q?.finale && !finaleOpen()) q = null;
  const page = q ? 'play' : hash === 'how-to-play' ? 'help' : 'book';
  for (const id of ['book', 'help', 'play']) $(id).hidden = id !== page;
  if (q) { $('done').hidden = true; open(q); } else if (page === 'book') renderBook();
  document.title = q ? `${q.title} · Liar’s Grid` : 'Liar’s Grid';
  if (hash !== 'contents') scrollTo(0, 0);
}
addEventListener('hashchange', route);
route();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
