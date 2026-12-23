// Builds puzzles: sample many sentences about a hidden grid, then remove
// every sentence that is not needed for a unique answer.
import { TYPES, cellIndex, cellName, ruleCells } from '../site/js/rules.js';
import { solve } from './solver.mjs';
import { randomGrid, randomRule } from './pool.mjs';

export const LOCAL = ['sum', 'product', 'balance', 'greater', 'equal', 'differ', 'odd', 'even', 'rise', 'peak', 'neighbours', 'before', 'between', 'apart'];
export const GLOBAL = ['touch', 'knight', 'diagonal'];

/** Bits of information: how unlikely the sentence is on a random grid. */
const bitsCache = new Map();
export function bits(rule, N, R) {
  const key = N + JSON.stringify(rule);
  if (bitsCache.has(key)) return bitsCache.get(key);
  const T = TYPES[rule.t];
  let ok = 0; const total = 400;
  const cells = T.pairs ? null : T.cells(rule, N).map((c) => cellIndex(c, N));
  for (const g of samples(N, R, total)) {
    if (T.pairs) ok += T.pairs(N, rule).every(([a, b]) => !T.bad(g[a], g[b]));
    else ok += T.test(cells.map((i) => g[i]), rule);
  }
  const b = -Math.log2((ok + 0.5) / total);
  bitsCache.set(key, b);
  return b;
}
const sampleSets = {};
const samples = (N, R, n) => (sampleSets[N] ??= Array.from({ length: n }, () => randomGrid(N, R)));

/** Can the sentence be true at all on an N-grid? Keeps silly lies out. */
export const possible = (rule, N) => solve({ size: N, lies: 0, rules: [rule] }, 1).length > 0;

export const fits = (rule, M) => {
  const named = [...(rule.c ? [rule.c].flat() : []), ...(rule.a ?? []), ...(rule.b ?? [])];
  if (named.some((c) => c.charCodeAt(0) - 65 >= M || Number(c[1]) > M)) return false;
  if (rule.line && (rule.line >= 'A' ? rule.line.charCodeAt(0) - 65 >= M : Number(rule.line) > M)) return false;
  return !(rule.x > M || rule.y > M);
};

/**
 * opts: size, lies, liars (forced false rules), meta (add a self-referring
 * rule), start (sentences sampled), max (sentences allowed), perType, limits
 * (function giving a cell/value limit per sampled rule).
 */
export function attempt(opts, R) {
  const { size: N, lies = 1, meta = false, start = 22, max = 8, perType = 2, types = [...LOCAL, ...GLOBAL] } = opts;
  let grid;
  const forced = opts.liars ?? [];
  const isTrue = (r, g) => (TYPES[r.t].pairs
    ? TYPES[r.t].pairs(N, r).every(([a, b]) => g[a] !== g[b])
    : TYPES[r.t].test(ruleCells(r, N).map((i) => g[i]), r));
  for (let i = 0; ; i++) {
    grid = randomGrid(N, R);
    if (forced.every((r) => !isTrue(r, grid))) break;
    if (i > 300) return null;
  }
  const liars = [...forced];
  while (liars.length < lies) {
    const r = randomRule(R.pick(types), grid, N, false, R, opts.limit?.(R) ?? N);
    if (r && possible(r, N) && bits(r, N, R) > 1) liars.push(r);
  }
  const seen = new Set(liars.map((r) => JSON.stringify(r)));
  const cand = [];
  for (let i = 0; i < start * 12; i++) {
    const r = randomRule(R.pick(types), grid, N, true, R, opts.limit?.(R) ?? N);
    const key = JSON.stringify(r);
    if (!r || seen.has(key)) continue;
    seen.add(key);
    cand.push({ r, w: bits(r, N, R) + R.next() * 2 });
  }
  cand.sort((a, b) => b.w - a.w);
  const count = {};
  for (const l of liars) count[l.t] = (count[l.t] ?? 0) + 1;
  let truths = [];
  for (const { r } of cand) {
    if (truths.length >= start) break;
    if ((count[r.t] ?? 0) >= perType) continue;
    count[r.t] = (count[r.t] ?? 0) + 1;
    truths.push(r);
  }
  // A self-referring sentence needs the lie to keep its position.
  const slot = R.int(Math.min(N, max - 1));
  const build = (ts) => {
    const rules = [...ts];
    if (meta) {
      if (rules.length < slot) return null;
      rules.splice(slot, 0, liars[0]);
    } else rules.unshift(...liars);
    return { size: N, lies, rules };
  };
  if (meta) {
    const cells = grid.map((v, i) => (v === slot + 1 ? i : -1)).filter((i) => i >= 0);
    truths = R.shuffle(truths);
    truths.splice(R.int(4), 0, { t: 'points', c: cellName(R.pick(cells), N) });
  }
  const unique = (ts) => { const p = build(ts); return p && solve(p, 2).length === 1; };
  if (!unique(truths)) return null;
  for (const r of truths.slice().reverse()) {
    if (r.t === 'points') continue;
    const rest = truths.filter((x) => x !== r);
    if (unique(rest)) truths = rest;
  }
  if (truths.length + lies > max) return null;
  const metaRule = truths.find((r) => r.t === 'points');
  if (meta && unique(truths.filter((x) => x !== metaRule))) return null;
  const p = build(truths);
  if (!meta) p.rules = R.shuffle(p.rules);
  const [s] = solve(p, 2);
  return { ...p, grid: s.grid, liars: s.liars };
}
