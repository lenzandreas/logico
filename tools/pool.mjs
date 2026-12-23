// Seeded randomness and random rule sampling for the generator.
import { TYPES, cellName, ruleHolds } from '../site/js/rules.js';

export function rng(seed) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (n) => Math.floor(next() * n);
  const pick = (a) => a[int(a.length)];
  const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return { next, int, pick, shuffle };
}

export function randomGrid(N, R) {
  const g = Array(N * N).fill(0);
  (function fill(i) {
    if (i === N * N) return true;
    const r = Math.floor(i / N), c = i % N;
    for (const v of R.shuffle(Array.from({ length: N }, (_, k) => k + 1))) {
      let ok = true;
      for (let k = 0; k < c && ok; k++) if (g[r * N + k] === v) ok = false;
      for (let k = 0; k < r && ok; k++) if (g[k * N + c] === v) ok = false;
      if (ok) { g[i] = v; if (fill(i + 1)) return true; }
    }
    g[i] = 0; return false;
  })(0);
  return g;
}

/** A random rule whose truth on `grid` equals `truth`. `M` limits cells and
 *  values so that the sentence also makes sense on a smaller grid. */
export function randomRule(type, grid, N, truth, R, M = N) {
  const cells = [];
  for (let r = 0; r < M; r++) for (let c = 0; c < M; c++) cells.push(cellName(r * N + c, N));
  const at = (c) => grid[(Number(c[1]) - 1) * N + 'ABCDEFGH'.indexOf(c[0])];
  const some = (k) => R.shuffle(cells).slice(0, k);
  const near = (c, all = true) => cells.filter((d) => {
    const dx = Math.abs(d.charCodeAt(0) - c.charCodeAt(0)), dy = Math.abs(d[1] - c[1]);
    return d !== c && (all ? Math.max(dx, dy) === 1 : dx + dy === 1);
  });
  const path = (k) => {
    const p = [R.pick(cells)];
    while (p.length < k) { const o = near(p.at(-1)).filter((c) => !p.includes(c)); if (!o.length) return null; p.push(R.pick(o)); }
    return p;
  };
  const line = () => R.pick([...'ABCDEFGH'.slice(0, M), ...'12345678'.slice(0, M)]);
  const sameLine = (a, b) => a[0] === b[0] || a[1] === b[1];
  const two = () => R.shuffle(Array.from({ length: M }, (_, k) => k + 1)).slice(0, 2);
  // For false statements, nudge the number so that it is wrong but believable.
  const off = (n, lo, hi) => {
    if (truth) return n;
    const o = [n - 2, n - 1, n + 1, n + 2].filter((x) => x >= lo && x <= hi);
    return o.length ? R.pick(o) : null;
  };
  for (let tries = 0; tries < 400; tries++) {
    let r = null;
    switch (type) {
      case 'sum': { const c = path(R.pick([2, 3, 3])); const s = c.reduce((a, x) => a + at(x), 0); r = { t: type, c: c.sort(), n: off(s, c.length + 1, c.length * M - 1) }; break; }
      case 'product': { const c = path(2).sort(); const n = off(at(c[0]) * at(c[1]), 2, M * M); r = { t: type, c, n }; break; }
      case 'balance': { const c = some(R.pick([3, 4])); r = { t: type, a: c.slice(0, 2).sort(), b: c.slice(2).sort() }; break; }
      case 'greater': { const c = R.pick(cells); r = { t: type, c: [c, R.pick(near(c))] }; break; }
      case 'equal': { const c = some(R.pick([2, 3])).sort(); if (c.some((a, i) => c.some((b, j) => i < j && sameLine(a, b)))) continue; r = { t: type, c }; break; }
      case 'differ': { const c = path(2).sort(); r = { t: type, c, n: off(Math.abs(at(c[0]) - at(c[1])), 1, M - 1) }; if (!r.n) continue; break; }
      case 'odd': case 'even': r = { t: type, c: some(R.pick([2, 3])).sort() }; break;
      case 'rise': { const c = path(R.pick([3, 4, 4])); if (!c) continue; r = { t: type, c }; break; }
      case 'peak': r = { t: type, c: R.pick(cells) }; break;
      case 'neighbours': case 'before': { const [x, y] = two(); r = { t: type, line: line(), x, y }; if (type === 'neighbours' && x > y) { r.x = y; r.y = x; } break; }
      case 'between': {
        const [x, y] = two().sort((a, b) => a - b), l = line();
        const v = TYPES.between.cells({ line: l }, N).map((c) => at(c));
        const [a, b] = [v.indexOf(x), v.indexOf(y)].sort((p, q) => p - q);
        const s = v.slice(a + 1, b).reduce((p, q) => p + q, 0);
        r = { t: type, line: l, x, y, n: off(s, 1, 99) };
        if (!r.n) continue; break;
      }
      case 'apart': r = { t: type, line: line() }; break;
      default: r = { t: type };
    }
    if (r && r.n !== null && ruleHolds(r, grid, N) === truth) return r;
  }
  return null;
}
