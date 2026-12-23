// Exhaustive solver and difficulty grader for Liar's Grid puzzles.
// Used at authoring time only; the game never ships it.
import { TYPES, cellIndex } from '../site/js/rules.js';

const tableCache = new Map();

/** All value tuples (as bit masks) for which a local rule is `truth`. */
function table(rule, N, truth) {
  const key = `${N}|${truth}|${JSON.stringify(rule)}`;
  const hit = tableCache.get(key);
  if (hit) return hit;
  const T = TYPES[rule.t];
  const cells = T.cells(rule, N).map((c) => cellIndex(c, N));
  const k = cells.length, out = [], v = Array(k).fill(0);
  const sameLine = (a, b) => a % N === b % N || Math.floor(a / N) === Math.floor(b / N);
  (function rec(i) {
    if (i === k) { if (T.test(v, rule) === truth) out.push(...v.map((x) => 1 << (x - 1))); return; }
    for (let x = 1; x <= N; x++) {
      let ok = true;
      for (let j = 0; j < i && ok; j++) if (v[j] === x && sameLine(cells[j], cells[i])) ok = false;
      if (ok) { v[i] = x; rec(i + 1); }
    }
  })(0);
  const res = { cells, k, tuples: Uint8Array.from(out) };
  if (tableCache.size > 20000) tableCache.clear();
  tableCache.set(key, res);
  return res;
}

const popcount = (m) => { let c = 0; while (m) { m &= m - 1; c++; } return c; };
const single = (m) => (m & (m - 1)) === 0;

/** Constraint = function(dom) -> -1 contradiction, 0 no change, 1 changed. */
function compile(rule, N, truth, liars) {
  const T = TYPES[rule.t];
  if (T.meta) {
    const i = cellIndex(T.cells(rule)[0], N);
    let mask = 0;
    for (let v = 1; v <= N; v++) if (T.metaTest(v, liars, rule) === truth) mask |= 1 << (v - 1);
    return (dom) => {
      const d = dom[i] & mask;
      if (!d) return -1;
      if (d === dom[i]) return 0;
      dom[i] = d; return 1;
    };
  }
  if (T.pairs) {
    const pairs = T.pairs(N, rule); // all pair rules so far forbid equality
    if (truth) return (dom) => {
      let ch = 0;
      for (const [a, b] of pairs) {
        if (single(dom[a]) && dom[b] & dom[a]) { dom[b] &= ~dom[a]; ch = 1; if (!dom[b]) return -1; }
        if (single(dom[b]) && dom[a] & dom[b]) { dom[a] &= ~dom[b]; ch = 1; if (!dom[a]) return -1; }
      }
      return ch;
    };
    return (dom) => {
      let only = null;
      for (const p of pairs) if (dom[p[0]] & dom[p[1]]) { if (only) return 0; only = p; }
      if (!only) return -1;
      const both = dom[only[0]] & dom[only[1]];
      if (dom[only[0]] === both && dom[only[1]] === both) return 0;
      dom[only[0]] = dom[only[1]] = both; return 1;
    };
  }
  const { cells, k, tuples } = table(rule, N, truth);
  const sup = new Uint8Array(k);
  return (dom) => {
    sup.fill(0);
    for (let p = 0; p < tuples.length; p += k) {
      let j = 0;
      while (j < k && dom[cells[j]] & tuples[p + j]) j++;
      if (j === k) for (j = 0; j < k; j++) sup[j] |= tuples[p + j];
    }
    let ch = 0;
    for (let j = 0; j < k; j++) {
      if (!sup[j]) return -1;
      if (sup[j] !== dom[cells[j]]) { dom[cells[j]] = sup[j]; ch = 1; }
    }
    return ch;
  };
}

const lineSets = {};
function lines(N) {
  return (lineSets[N] ??= [
    ...Array.from({ length: N }, (_, r) => Array.from({ length: N }, (_, c) => r * N + c)),
    ...Array.from({ length: N }, (_, c) => Array.from({ length: N }, (_, r) => r * N + c)),
  ]);
}

/** Naked and hidden singles. */
function latin(dom, N) {
  let ch = 0;
  for (const L of lines(N)) {
    let once = 0, twice = 0;
    for (const i of L) { twice |= once & dom[i]; once |= dom[i]; }
    if (once !== (1 << N) - 1) return -1;
    const uniq = once & ~twice;
    for (const i of L) {
      if (dom[i] & uniq && !single(dom[i])) {
        dom[i] &= uniq; ch = 1;
        if (!single(dom[i])) return -1;
      }
      if (single(dom[i])) for (const j of L) if (j !== i && dom[j] & dom[i]) {
        dom[j] &= ~dom[i]; ch = 1;
        if (!dom[j]) return -1;
      }
    }
  }
  return ch;
}

export function propagate(dom, cons, N) {
  for (;;) {
    let ch = 0, r;
    while ((r = latin(dom, N))) { if (r < 0) return false; ch = 1; }
    for (const f of cons) { r = f(dom); if (r < 0) return false; ch |= r; }
    if (!ch) return true;
  }
}

/** Every possible set of false rules. `skip` marks a rule as absent. */
export function hypotheses(puzzle, skip = -1) {
  const ids = puzzle.rules.map((_, i) => i).filter((i) => i !== skip);
  if (puzzle.lies === 0) return [[]];
  if (puzzle.lies === 1) return ids.map((i) => [i]);
  return ids.flatMap((a) => ids.filter((b) => b > a).map((b) => [a, b]));
}

const start = (N) => new Uint8Array(N * N).fill((1 << N) - 1);
const constraints = (p, liars, skip = -1) => p.rules
  .map((r, i) => (i === skip ? null : compile(r, p.size, !liars.includes(i), liars)))
  .filter(Boolean);

/** Up to `cap` solutions {grid, liars} over all hypotheses. */
export function solve(puzzle, cap = 2, skip = -1) {
  const N = puzzle.size, found = [];
  for (const liars of hypotheses(puzzle, skip)) {
    const cons = constraints(puzzle, liars, skip);
    (function dfs(dom) {
      if (!propagate(dom, cons, N)) return;
      let best = -1, bc = 99;
      for (let i = 0; i < dom.length; i++) {
        const c = popcount(dom[i]);
        if (c > 1 && c < bc) { bc = c; best = i; }
      }
      if (best < 0) { found.push({ grid: [...dom].map((m) => Math.log2(m) + 1), liars }); return; }
      for (let m = dom[best]; m && found.length < cap; m &= m - 1) {
        const d = dom.slice(); d[best] = m & -m; dfs(d);
      }
    })(start(N));
    if (found.length >= cap) break;
  }
  return found;
}

/**
 * Models a careful human. For each hypothesis "these rules are the lie" it
 * applies direct logic, then single suppositions ("if this cell were 3 ...").
 *   survive - hypotheses direct logic alone cannot refute
 *   steps   - successful suppositions needed in total
 *   deep    - true if a supposition inside a supposition would be needed
 */
export function grade(puzzle) {
  const N = puzzle.size;
  let survive = 0, steps = 0, deep = false;
  for (const liars of hypotheses(puzzle)) {
    const cons = constraints(puzzle, liars), dom = start(N);
    if (!propagate(dom, cons, N)) continue;
    survive++;
    let alive = true;
    while (alive && !dom.every(single)) {
      let progress = false;
      const order = [...dom.keys()].filter((i) => !single(dom[i])).sort((a, b) => popcount(dom[a]) - popcount(dom[b]));
      search: for (const i of order) for (let m = dom[i]; m; m &= m - 1) {
        const bit = m & -m, d = dom.slice();
        d[i] = bit;
        if (!propagate(d, cons, N)) {
          steps++; progress = true;
          dom[i] &= ~bit;
          alive = dom[i] !== 0 && propagate(dom, cons, N);
          break search;
        }
      }
      if (!progress) { deep = true; break; }
    }
  }
  return { survive, of: hypotheses(puzzle).length, steps, deep };
}
