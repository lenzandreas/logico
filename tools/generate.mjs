// Searches one chapter slot for a fixed time and prints the best candidates.
//   node tools/generate.mjs <slot 1-7> [seed] [seconds]
// The lies are fixed by the finale: every exposed lie returns there.
import { attempt, possible } from './make.mjs';
import { grade } from './solver.mjs';
import { rng } from './pool.mjs';
import { ruleText } from '../site/js/rules.js';

const LIES = {
  diagonal: { t: 'diagonal' },
  odd: { t: 'odd', c: ['A2', 'A4', 'B4'] },
  top: { t: 'rise', c: ['B1', 'C1', 'D1', 'E1'] },
  hook: { t: 'rise', c: ['A5', 'B5', 'C5', 'C4'] },
  twenty: { t: 'product', c: ['E2', 'E3'], n: 20 },
  peak: { t: 'peak', c: 'F4' },
  between: { t: 'between', line: 'C', x: 3, y: 4, n: 12 },
  equal: { t: 'equal', c: ['A3', 'D6', 'E2'] },
};
const basic = ['sum', 'balance', 'greater', 'equal', 'differ', 'odd', 'even', 'rise', 'neighbours', 'before'];
// target: [min, max] suppositions needed; survive: lies that direct logic cannot rule out
export const SLOTS = [
  { size: 4, liars: [LIES.diagonal], max: 4, start: 10, perType: 1, types: basic, target: [0, 1], survive: 2 },
  { size: 4, liars: [LIES.odd], max: 5, start: 12, perType: 1, target: [2, 5], survive: 3 },
  { size: 5, liars: [LIES.top], max: 6, start: 16, perType: 2, target: [4, 8], survive: 4 },
  { size: 5, liars: [LIES.hook], max: 7, start: 18, perType: 2, target: [7, 17], survive: 4 },
  { size: 5, liars: [LIES.twenty], max: 8, start: 18, perType: 2, meta: true, target: [10, 40], survive: 4 },
  { size: 6, liars: [LIES.peak], max: 9, start: 22, perType: 2, target: [30, 50], survive: 7 },
  { size: 6, liars: [LIES.between, LIES.equal], lies: 2, max: 9, start: 24, perType: 2, target: [60, 160], survive: 12 },
];

const slot = Number(process.argv[2]), seed = Number(process.argv[3] ?? 1), secs = Number(process.argv[4] ?? 45);
const spec = SLOTS[slot - 1];
for (const l of spec.liars) if (!possible(l, spec.size)) throw new Error('impossible lie: ' + ruleText(l));
const R = rng(seed * 1000 + slot), best = [];
const t0 = Date.now();
let tried = 0;
while (Date.now() - t0 < secs * 1000) {
  tried++;
  const p = attempt(spec, R);
  if (!p) continue;
  const g = grade(p);
  if (g.deep || g.survive < spec.survive || g.steps < spec.target[0] || g.steps > spec.target[1]) continue;
  const types = new Set(p.rules.map((r) => r.t)).size;
  best.push({ score: 3 * types - 2.5 * p.rules.length + g.survive / g.of, g, p });
  best.sort((a, b) => b.score - a.score);
  best.length = Math.min(best.length, 3);
}
console.log(`# slot ${slot}, ${tried} attempts`);
for (const { g, p } of best) {
  console.log(`survive ${g.survive}/${g.of} steps ${g.steps} lies ${p.liars.map((i) => i + 1)}`);
  p.rules.forEach((r, i) => console.log(`   ${i + 1}. ${ruleText(r, p.lies)}`));
  console.log('JSON ' + JSON.stringify(p));
}
