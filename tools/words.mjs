// Finds the shortest windings for a goal.
//
// A winding w makes the picture fall for a set of pulled nails when w, with
// those nails removed, cancels to nothing. Cut w = u v: the picture falls for
// every wanted set exactly if u and the reverse of v leave the same remainder
// for each of them. So all windings up to length 2h are found by grouping the
// windings up to length h by their remainders.
import { reduce } from '../site/js/rope.js';

const without = (w, set) => reduce(w.filter((x) => !set.includes(Math.abs(x))));

/** falls / hangs: lists of nail sets. limit: most passes per nail. */
export function shortest(n, falls, hangs, { half = 6, limit = null, max = 5 } = {}) {
  const letters = Array.from({ length: n }, (_, i) => [i + 1, -i - 1]).flat();
  const groups = new Map();
  const count = (w) => { const c = Array(n).fill(0); for (const x of w) c[Math.abs(x) - 1]++; return c; };
  const within = (w) => !limit || count(w).every((c, i) => c <= limit[i]);
  let best = Infinity, found = [];
  let layer = [[]];
  for (let len = 0; len <= half && best > 2 * len - 2; len++) {
    for (const u of layer) {
      const key = falls.map((s) => without(u, s).join()).join('|');
      const g = groups.get(key);
      if (!g) { groups.set(key, [u]); continue; }
      for (const v of g) {
        const w = reduce([...u, ...[...v].reverse().map((x) => -x)]);
        if (w.length > best || !w.length || !within(w)) continue;
        if (!hangs.every((s) => without(w, s).length)) continue;
        if (w.length < best) { best = w.length; found = []; }
        found.push(w);
      }
      g.push(u);
    }
    if (len < half) layer = layer.flatMap((u) => letters.filter((x) => u.at(-1) !== -x).map((x) => [...u, x])).filter(within);
  }
  const all = new Map(found.map((w) => [w.join(' '), w]));
  return { length: best, ways: all.size, examples: [...all.values()].slice(0, max) };
}
