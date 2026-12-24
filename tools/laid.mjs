// Searches for laid ropes where few choices of places satisfy a goal.
//   node tools/laid.mjs <goal> [seed] [seconds]
import { curve, gap } from '../site/js/laid.js';
import { hangs } from '../site/js/rope.js';

const has = (s, ...x) => x.every((i) => s.includes(i));
export const GOALS = {
  either: { n: 2, falls: (s) => s.length > 0, bends: [7, 10], rooms: [8, 15], most: 1 },
  redOrBoth: { n: 3, falls: (s) => has(s, 2) || has(s, 1, 3), bends: [8, 12], rooms: [9, 18], most: 2 },
  anyTwo: { n: 3, falls: (s) => s.length > 1, bends: [9, 15], rooms: [9, 26], most: 2 },
  anyOne: { n: 3, falls: (s) => s.length > 0, bends: [11, 17], rooms: [10, 28], most: 2 },
};
/** The areas a rope encloses: a roomy point in each, and how much room. */
export function rooms(pts, step = 4.5) {
  const W = Math.round(360 / step), H = Math.round(320 / step), id = new Int16Array(W * H).fill(-1), g = new Float32Array(W * H).fill(40);
  // Distances matter only near the rope, so each piece updates its surroundings.
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
    const from = (u, v) => Math.max(0, Math.floor((Math.min(u, v) - 40) / step)), to = (u, v, m) => Math.min(m - 1, Math.ceil((Math.max(u, v) + 40) / step));
    for (let y = from(ay, by); y <= to(ay, by, H); y++) for (let x = from(ax, bx); x <= to(ax, bx, W); x++) {
      const px = x * step + 2 - ax, py = y * step + 2 - ay, t = Math.max(0, Math.min(1, (px * dx + py * dy) / l2));
      const d = Math.hypot(px - t * dx, py - t * dy);
      if (d < g[y * W + x]) g[y * W + x] = d;
    }
  }
  const out = [];
  for (let s = 0; s < W * H; s++) {
    if (id[s] >= 0 || g[s] < 3.2) continue;
    const q = [s]; id[s] = out.length; let best = s, open = false;
    for (const u of q) {
      if (g[u] > g[best]) best = u;
      const x = u % W, y = (u - x) / W;
      if (!x || !y || x === W - 1 || y === H - 1) open = true;
      for (const v of [x && u - 1, x < W - 1 && u + 1, y && u - W, y < H - 1 && u + W]) if (v && id[v] < 0 && g[v] >= 3.2) { id[v] = out.length; q.push(v); }
    }
    out.push({ at: [(best % W) * step + 2, Math.floor(best / W) * step + 2], room: g[best], open });
  }
  return out;
}
/** How often the rope passes over a point, in rope order: [place, direction]. */
function crossings(pts, [x, y]) {
  const out = [];
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
    if ((ax < x) === (bx < x)) continue;
    const t = (x - ax) / (bx - ax);
    if (ay + (by - ay) * t < y) out.push([i + t, ax < bx ? 1 : -1]);
  }
  return out;
}
export function answers(pts, goal, list) {
  const { n, falls } = goal, ids = Array.from({ length: n }, (_, i) => i + 1);
  const sets = Array.from({ length: 1 << n }, (_, m) => ids.filter((i) => (m >> (i - 1)) & 1));
  const over = list.map((r) => crossings(pts, r.at)), net = over.map((c) => c.reduce((a, [, d]) => a + d, 0));
  // If the picture must fall once only nail k is left, the rope's turns around k must add up to zero.
  const zero = ids.map((k) => falls(ids.filter((i) => i !== k)));
  const found = [], pick = [];
  (function rec(k) {
    if (k === n) {
      const w = pick.flatMap((r, i) => over[r].map(([t, d]) => [t, d * (i + 1)])).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
      if (sets.every((s) => hangs(w, s) === !falls(s))) found.push([...pick]);
      return;
    }
    for (let r = 0; r < list.length; r++) if (!pick.includes(r) && over[r].length && !(zero[k] && net[r])) { pick.push(r); rec(k + 1); pick.pop(); }
  })(0);
  return found;
}
if (process.argv[1].endsWith('laid.mjs')) {
  const [, , name, seed = 1, secs = 40] = process.argv, G = GOALS[name];
  let s = Number(seed) * 7919;
  const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const best = []; let tried = 0;
  for (const t0 = Date.now(); Date.now() - t0 < secs * 1000;) {
    tried++;
    const k = G.bends[0] + Math.floor(rnd() * (G.bends[1] - G.bends[0] + 1)), P = [];
    for (let guard = 0; P.length < k && guard < 200; guard++) {
      const p = [36 + Math.round(rnd() * 288), 84 + Math.round(rnd() * 196)], q = P.at(-1) ?? [146, 336], r = P.at(-2);
      const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (d < 70 || d > 210) continue;
      if (r) { const a = (q[0] - r[0]) * (p[0] - q[0]) + (q[1] - r[1]) * (p[1] - q[1]); if (a / d / Math.hypot(q[0] - r[0], q[1] - r[1]) < -0.75) continue; }
      P.push(p);
    }
    const pts = curve(P);
    if (pts.some(([x, y], i) => x < 14 || x > 346 || y < 72 || (y > 300 && i > 14 && i < pts.length - 14))) continue;
    const all = rooms(pts), inner = all.filter((r) => !r.open), good = inner.filter((r) => r.room >= 10);
    if (inner.some((r) => r.room > 6.5 && r.room < 10)) continue; // no doubt about where a nail fits
    if (good.length < G.rooms[0] || good.length > G.rooms[1]) continue;
    if (inner.length - good.length > G.n) continue; // slivers make a drawing hard to read
    const a = answers(pts, G, good), kinds = new Set(a.map((x) => [...x].sort((p, q) => p - q).join()));
    if (!kinds.size || kinds.size > G.most) continue;
    const score = good.length * 2 - kinds.size * 2 - (inner.length - good.length) * 3 + Math.min(...good.map((r) => r.room)) * 0.5;
    best.push({ score, rooms: good.length, slivers: inner.length - good.length, ways: kinds.size, answer: a[0].map((r) => good[r].at), rope: P });
    best.sort((x, y) => y.score - x.score); best.length = Math.min(best.length, 6);
  }
  console.log(`# ${name}: ${tried} ropes tried`);
  for (const b of best) console.log(JSON.stringify(b));
}
