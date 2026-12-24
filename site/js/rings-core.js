// Entangled Rings: beads on circles that share places.
// A ring is a list of place numbers in order; a move is { ring, dir: 1 | -1 }.

/** Circles with n evenly spaced places each; coinciding places are shared. */
function layout(circles) {
  const places = [], rings = [];
  for (const { x, y, r, n, turn = 0 } of circles) {
    rings.push(Array.from({ length: n }, (_, k) => {
      const a = ((turn + (360 * k) / n) * Math.PI) / 180;
      const p = [x + r * Math.cos(a), y + r * Math.sin(a)];
      let i = places.findIndex((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1);
      if (i < 0) i = places.push(p) - 1;
      return i;
    }));
  }
  return { circles, places, rings };
}
export const BOARDS = {
  touching: layout([{ x: 98, y: 180, r: 78, n: 6 }, { x: 254, y: 180, r: 78, n: 6, turn: 180 }]),
  crossed: layout([{ x: 126, y: 180, r: 98, n: 8, turn: 45 }, { x: 126 + 98 * Math.SQRT2, y: 180, r: 98, n: 8, turn: 135 }]),
};
export function turn(board, beads, { ring, dir }) {
  const R = board.rings[ring], out = [...beads];
  R.forEach((place, k) => { out[R[(k + dir + R.length) % R.length]] = beads[place]; });
  return out;
}
export const inverse = (moves) => moves.map((m) => ({ ring: m.ring, dir: -m.dir })).reverse();
export const run = (board, beads, moves) => moves.reduce((b, m) => turn(board, b, m), beads);

// `astray` is a cycle of places: the bead of each one sits on the next.
export const LEVELS = [
  { name: 'Three astray', board: 'touching', astray: [0, 1, 6] },
  { name: 'Two astray', board: 'touching', astray: [2, 3] },
  { name: 'Three astray, crossed', board: 'crossed', astray: [2, 3, 4] },
  { name: 'Two astray, crossed', board: 'crossed', astray: [2, 3] },
];
export function startOf(level) {
  const beads = BOARDS[level.board].places.map((_, i) => i), c = level.astray;
  c.forEach((p, i) => { beads[c[(i + 1) % c.length]] = p; });
  return beads;
}
export const isHome = (beads) => beads.every((b, i) => b === i);
