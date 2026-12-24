import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, solves, broken } from '../site/js/levels.js';
import { tighten, word, hangs, passes } from '../site/js/rope.js';
import { curve, gap } from '../site/js/laid.js';
import { shortest } from '../tools/words.mjs';
import { rooms, answers } from '../tools/laid.mjs';
import { ANSWERS } from './answers.mjs';

const subsets = (n) => Array.from({ length: 1 << n }, (_, m) => Array.from({ length: n }, (_, i) => i + 1).filter((i) => (m >> (i - 1)) & 1));
const within = (a, b) => a.every((x) => b.includes(x));
const mustFall = (l, s) => l.goal.some((x) => !x.hang && x.sets.some((t) => within(t, s)));
const mustHang = (l, s) => l.goal.some((x) => x.hang && x.sets.some((t) => within(s, t)));
/** A drawn rope for a winding, passing below the nails between turns. */
function draw(w, nails) {
  const pts = [[146, 336]];
  for (const x of w) {
    const n = nails.find((m) => m.id === Math.abs(x)), s = Math.sign(x);
    const top = n.y - 14, low = n.y + 14;
    pts.push([n.x - 26 * s, 300], [n.x - 26 * s, low], [n.x - 14 * s, top], [n.x + 14 * s, top], [n.x + 26 * s, low], [n.x + 26 * s, 300]);
  }
  return [...pts, [214, 336]];
}
const length = (q) => q.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - q[i - 1][0], p[1] - q[i - 1][1]) : 0), 0);
const withSpots = (l) => (l.kind === 'laid' ? l.nails.map((n, i) => ({ ...n, x: ANSWERS[l.id][i][0], y: ANSWERS[l.id][i][1] })) : l.nails);
const pathOf = (l) => (l.kind === 'laid' ? curve(l.rope) : draw(ANSWERS[l.id], l.nails));

test('ids are unique', () => assert.equal(new Set(LEVELS.map((l) => l.id)).size, LEVELS.length));

for (const l of LEVELS) {
  test(`${l.id}: the goal settles every possible pull, without contradiction`, () => {
    for (const s of subsets(l.nails.length)) assert.notEqual(mustFall(l, s), mustHang(l, s), JSON.stringify(s));
  });
  test(`${l.id}: can be solved, and the drawn rope behaves as calculated`, () => {
    const nails = withSpots(l), w = word(pathOf(l), nails);
    if (l.kind === 'wind' && l.id !== 'round-the-table') assert.deepEqual(w, ANSWERS[l.id]);
    assert.ok(solves(w, l));
    for (const s of subsets(nails.length)) assert.equal(hangs(w, s), !mustFall(l, s));
    for (const s of l.goal.flatMap((x) => x.sets)) {
      const left = nails.filter((n) => !s.includes(n.id)), q = pathOf(l);
      for (let k = 0; k < 2500; k++) tighten(q, left, { near: 6, spread: 6, min: 4, max: 11 });
      assert.deepEqual(word(q, left), word(pathOf(l), left));
      assert.equal(length(q) > 160, hangs(w, s), `${JSON.stringify(s)}: ${Math.round(length(q))}`);
    }
  });
  if (l.kind === 'laid') test(`${l.id}: every nail place has room, and few places work`, () => {
    const rope = curve(l.rope), list = rooms(rope).filter((r) => !r.open && r.room >= 9);
    for (const p of ANSWERS[l.id]) assert.ok(gap(p, rope) >= 9);
    const n = l.nails.length, found = answers(rope, { n, falls: (s) => mustFall(l, s) }, list);
    assert.ok(found.length >= 1 && new Set(found.map((a) => [...a].sort().join())).size === 1);
  });
}

test('worn nails: the limits cannot be lowered, and simpler methods exceed them', () => {
  const by = (id) => LEVELS.find((l) => l.id === id);
  assert.equal(shortest(3, [[1, 2], [1, 3], [2, 3]], [[1], [2], [3]], { half: 5 }).length, 6);
  assert.equal(shortest(4, [[1, 2], [2, 3], [3, 4]], [[1, 3], [1, 4], [2, 4]], { half: 5 }).length, 8);
  assert.equal(shortest(3, [[1], [2], [3]], [[]], { half: 6 }).length, 10);
  // One nail added at a time, as in "Any one of three", overloads the wall.
  const or = (a, b) => [...a, ...b, ...a.map((x) => -x).reverse(), ...b.map((x) => -x).reverse()];
  const naive = or(or(or([1], [2]), [3]), [4]);
  assert.ok(hangs(naive) && [1, 2, 3, 4].every((i) => !hangs(naive, [i])));
  assert.ok(broken(naive, by('worn-4').nails).length > 0);
  assert.equal(passes(naive, 1), 8);
});
