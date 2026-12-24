import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../site/js/thread-core.js';
import * as G from '../site/js/rings-core.js';
import * as K from '../site/js/lockbox-core.js';

// ---- Hang by a Thread
const ANSWERS = [[1], [1, 2, -1, -2], [2, 1, 3, -2, -3, -1], [1, 2, 3, -1, -2, -3], [1, 2, -1, -2, 3, 2, 1, -2, -1, -3]];
/** A curve that winds as the word says: below the nails between windings. */
function curve(w, nails) {
  const pts = [[146, 336]];
  for (const x of w) {
    const n = nails.find((m) => m.id === Math.abs(x)), s = Math.sign(x);
    pts.push([n.x - 40 * s, 230], [n.x - 40 * s, n.y - 40], [n.x + 40 * s, n.y - 40], [n.x + 40 * s, 230]);
  }
  return [...pts, [214, 336]];
}
T.LEVELS.forEach((L, i) => test(`thread "${L.name}": solvable, and tightening never changes the winding`, () => {
  const w = ANSWERS[i], pts = curve(w, L.nails);
  assert.ok(T.passes(w, L.tests));
  assert.deepEqual(T.word(pts, L.nails), w);
  for (let k = 0; k < 1500; k++) T.tighten(pts, L.nails);
  assert.deepEqual(T.word(pts, L.nails), w);
  for (const t of L.tests) {
    const left = L.nails.filter((n) => !t.pull.includes(n.id)), q = curve(w, L.nails);
    for (let k = 0; k < 3000; k++) T.tighten(q, left);
    const len = q.reduce((s, p, j) => (j ? s + Math.hypot(p[0] - q[j - 1][0], p[1] - q[j - 1][1]) : 0), 0);
    assert.equal(len > 250, t.hangs, `${t.text}: rope length ${Math.round(len)}`); // the simulated rope agrees with the algebra
  }
}));

// ---- Entangled Rings
const parse = (s) => s.split(' ').map((m) => ({ ring: 'AB'.indexOf(m[0]), dir: m[1] ? -1 : 1 }));
const TURNS = ["A' B' A B", "A B A B' A B A A B' A B A B'", "A A B B A B' A B A' A' B' A B' A' A' A'", "A A A B' A' B' A' A' B A' A' B A A B' A' B' A A A B A B"];
G.LEVELS.forEach((L, i) => test(`rings "${L.name}": solvable, and not solved at the start`, () => {
  const start = G.startOf(L), B = G.BOARDS[L.board];
  assert.equal(G.isHome(start), false);
  assert.ok(G.isHome(G.run(B, start, parse(TURNS[i]))));
  assert.deepEqual(G.run(B, G.run(B, start, parse(TURNS[i])), G.inverse(parse(TURNS[i]))), start);
}));

// ---- The Lockbox
export function shortest(L) {
  const start = Array(2 * L.n).fill(0), seen = new Map([[start.join(''), null]]), q = [start];
  for (const p of q) {
    if (K.isOpen(L, p)) { const path = []; for (let u = p; u; u = seen.get(u.join(''))) path.unshift(u); return path; }
    for (let i = 0; i < p.length; i++) for (const d of [1, -1]) {
      const v = [...p]; v[i] += d;
      if (K.canStand(L, v) && !seen.has(v.join(''))) { seen.set(v.join(''), p); q.push(v); }
    }
  }
  return null;
}
const MOVES = [20, 26, 30, 38];
K.LEVELS.forEach((L, i) => test(`lockbox "${L.name}": shortest solution has ${MOVES[i]} moves`, () => {
  assert.ok(K.canStand(L, Array(2 * L.n).fill(0)));
  assert.equal(shortest(L).length - 1, MOVES[i]);
}));
