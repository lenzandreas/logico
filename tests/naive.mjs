// A second solver that shares no search code with tools/solver.mjs. It fills
// the grid cell by cell and asks the game's own rule checker about every rule
// whose cells are complete. Slow and simple on purpose.
import { ruleCells, ruleHolds, TYPES } from '../site/js/rules.js';

export function naiveSolve(p, cap = 2) {
  const N = p.size, found = [];
  const sets = p.lies === 1 ? p.rules.map((_, i) => [i])
    : p.rules.flatMap((_, a) => p.rules.map((_, b) => [a, b]).filter(([x, y]) => x < y));
  // Fill the cells the rules mention first; this only changes speed.
  const weight = Array(N * N).fill(0);
  for (const r of p.rules) if (!TYPES[r.t].pairs) for (const i of ruleCells(r, N)) weight[i] += 1 / ruleCells(r, N).length;
  const order = [];
  while (order.length < N * N) {
    const left = weight.map((_, i) => i).filter((i) => !order.includes(i));
    const urgency = (i) => Math.max(0, ...p.rules.filter((r) => !TYPES[r.t].pairs && ruleCells(r, N).includes(i))
      .map((r) => 1 / ruleCells(r, N).filter((c) => !order.includes(c)).length)) * 10 + weight[i];
    order.push(left.reduce((a, b) => (urgency(b) > urgency(a) ? b : a)));
  }
  const pos = order.reduce((o, cell, k) => ((o[cell] = k), o), []);
  const due = Array.from({ length: N * N }, () => []);
  const pairsDue = Array.from({ length: N * N }, () => []);
  p.rules.forEach((r, i) => {
    if (TYPES[r.t].pairs) for (const [a, b] of TYPES[r.t].pairs(N, r)) pairsDue[Math.max(pos[a], pos[b])].push([i, a, b]);
  });
  p.rules.forEach((r, i) => due[Math.max(...ruleCells(r, N).map((c) => pos[c]))].push(i));
  for (const liars of sets) {
    const g = Array(N * N).fill(0);
    (function rec(k) {
      if (found.length >= cap) return;
      if (k === N * N) { found.push({ grid: [...g], liars }); return; }
      const cell = order[k], r = Math.floor(cell / N), c = cell % N;
      for (let v = 1; v <= N; v++) {
        let ok = true;
        for (let j = 0; j < N && ok; j++) if (g[r * N + j] === v || g[j * N + c] === v) ok = false;
        if (!ok) continue;
        g[cell] = v;
        // A true "no two cells may ..." rule can already fail on one pair.
        const pairsOk = pairsDue[k].every(([i, a, b]) => liars.includes(i) || !TYPES[p.rules[i].t].bad(g[a], g[b]));
        if (pairsOk && due[k].every((i) => ruleHolds(p.rules[i], g, N, liars) !== liars.includes(i))) rec(k + 1);
        g[cell] = 0;
      }
    })(0);
  }
  return found;
}
