// Searches for finales: eight rules on an empty 6x6 grid, one of them false,
// where enough rules also make sense on 4x4 and 5x5 grids to serve as the
// lies of the earlier puzzles.   node tools/finale.mjs [seed] [seconds]
import { attempt, fits } from './make.mjs';
import { grade } from './solver.mjs';
import { rng } from './pool.mjs';
import { ruleText } from '../site/js/rules.js';

const R = rng(Number(process.argv[2] ?? 1)), secs = Number(process.argv[3] ?? 50), best = [];
const t0 = Date.now();
while (Date.now() - t0 < secs * 1000) {
  const p = attempt({ size: 6, max: 8, start: 18, perType: 2, limit: (r) => r.pick([4, 5, 6]) }, R);
  if (p?.rules.length !== 8) continue;
  const small = (M) => p.rules.filter((r) => fits(r, M)).length;
  const types = new Set(p.rules.map((r) => r.t)).size;
  if (small(4) < 2 || small(5) < 5 || types < 7) continue;
  const g = grade(p);
  if (g.deep || g.survive < 8) continue;
  best.push({ g, p });
  best.sort((a, b) => b.g.steps - a.g.steps);
  best.length = Math.min(best.length, 5);
}
for (const { g, p } of best) {
  console.log(`steps ${g.steps}, false: ${p.liars[0] + 1}`);
  p.rules.forEach((r, i) => console.log(`   ${i + 1}. ${ruleText(r)}`));
  console.log('JSON ' + JSON.stringify(p));
}
