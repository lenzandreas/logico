// Hang by a Thread: the rope as a curve in the plane, and what it is wound on.
//
// The rope is a chain of points. Every change moves one point at a time and is
// allowed only if no nail lies in the area swept, so the rope can never slip
// through a nail. Whether the picture hangs is decided exactly, by `word`.

const inTriangle = (n, a, b, c) => {
  const s = (p, q) => (q[0] - p[0]) * (n.y - p[1]) - (q[1] - p[1]) * (n.x - p[0]);
  const x = s(a, b), y = s(b, c), z = s(c, a);
  return !((x < 0 || y < 0 || z < 0) && (x > 0 || y > 0 || z > 0));
};
const clear = (nails, a, b, c) => !nails.some((n) => inTriangle(n, a, b, c));
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** One tightening pass. Later rope keeps further out, so windings stay visible. */
export function tighten(pts, nails, { near = 9, spread = 17, min = 3, max = 7 } = {}) {
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], p = pts[i], b = pts[i + 1];
    let q = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const R = near + spread * (i / pts.length);
    for (const n of nails) {
      if (Math.hypot(q[0] - n.x, q[1] - n.y) >= R) continue;
      const d = Math.hypot(p[0] - n.x, p[1] - n.y) || 1;
      q = [n.x + ((p[0] - n.x) / d) * R, n.y + ((p[1] - n.y) / d) * R];
    }
    for (let t = 1; t > 0.1; t /= 2) {
      const m = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      if (clear(nails, a, p, m) && clear(nails, p, m, b)) { pts[i] = m; break; }
    }
  }
  for (let i = 1; i < pts.length - 1; i++)
    if (dist(pts[i - 1], pts[i + 1]) < min * 2 && clear(nails, pts[i - 1], pts[i], pts[i + 1])) pts.splice(i, 1);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    if (dist(a, b) > max) pts.splice(i, 0, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
  }
  return pts;
}

/** Winding word: +k when the rope passes above nail k to the right, -k to the
 *  left, with direct opposites cancelled. */
export function word(pts, nails) {
  const out = [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    nails
      .filter((n) => (a[0] < n.x) !== (b[0] < n.x))
      .map((n) => ({ n, t: (n.x - a[0]) / (b[0] - a[0]) }))
      .filter(({ n, t }) => a[1] + (b[1] - a[1]) * t < n.y)
      .sort((u, v) => u.t - v.t)
      .forEach(({ n }) => out.push(a[0] < b[0] ? n.id : -n.id));
  }
  return reduce(out);
}
export function reduce(w) {
  const s = [];
  for (const x of w) if (s.length && s.at(-1) === -x) s.pop(); else s.push(x);
  return s;
}
/** Does it still hang once the nails in `pulled` are gone? */
export const hangs = (w, pulled = []) => reduce(w.filter((x) => !pulled.includes(Math.abs(x)))).length > 0;
export const passes = (w, tests) => tests.every((t) => hangs(w, t.pull) === t.hangs);

const R = 'red', B = 'blue', G = 'gold';
const row = (...c) => c.map((color, i) => ({ id: i + 1, color, x: 180 + (i - (c.length - 1) / 2) * 96, y: c.length === 3 && i === 1 ? 118 : 150 }));
const t = (pull, hangs, text) => ({ pull, hangs, text });
export const LEVELS = [
  { name: 'Only red', nails: row(R, B), tests: [t([], true, 'It hangs'), t([1], false, 'Pull red: it falls'), t([2], true, 'Pull blue: it stays')] },
  { name: 'Either one', nails: row(R, B), tests: [t([], true, 'It hangs'), t([1], false, 'Pull red: it falls'), t([2], false, 'Pull blue: it falls')] },
  { name: 'Red, or both blues', nails: row(B, R, B), tests: [t([], true, 'It hangs'), t([2], false, 'Pull red: it falls'), t([1], true, 'Pull the left blue: it stays'), t([3], true, 'Pull the right blue: it stays'), t([1, 3], false, 'Pull both blues: it falls')] },
  { name: 'Any two', nails: row(R, B, G), tests: [t([], true, 'It hangs'), t([1], true, 'Pull red: it stays'), t([2], true, 'Pull blue: it stays'), t([3], true, 'Pull gold: it stays'), t([1, 2], false, 'Pull red and blue: it falls'), t([1, 3], false, 'Pull red and gold: it falls'), t([2, 3], false, 'Pull blue and gold: it falls')] },
  { name: 'Any one of three', nails: row(R, B, G), tests: [t([], true, 'It hangs'), t([1], false, 'Pull red: it falls'), t([2], false, 'Pull blue: it falls'), t([3], false, 'Pull gold: it falls')] },
];
