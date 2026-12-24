// The Lockbox: rods cross in a square frame. Each crossing has room for one
// block. A rod carries blocks and slides `slide` steps. Free the key rod.
//
// rods: n row rods, then n column rods; each a string of n + slide characters,
// '#' = block. At position x, crossing j of a rod shows character j + slide - x.

export const blockAt = (L, i, x, j) => L.rods[i][j + L.slide - x] === '#';

/** Crossings [row, column] where two blocks would meet. */
export function collisions(L, pos) {
  const out = [];
  for (let r = 0; r < L.n; r++) for (let c = 0; c < L.n; c++)
    if (blockAt(L, r, pos[r], c) && blockAt(L, L.n + c, pos[L.n + c], r)) out.push([r, c]);
  return out;
}
export const canStand = (L, pos) => pos.every((x) => x >= 0 && x <= L.slide) && collisions(L, pos).length === 0;
export const isOpen = (L, pos) => pos[L.key] === L.slide;

export const LEVELS = [
  { name: 'Six rods', n: 3, slide: 2, key: 0, rods: ['..#..', '..#.#', '#..#.', '.#..#', '..#..', '#.#.#'] },
  { name: 'Eight rods', n: 4, slide: 2, key: 0, rods: ['..#...', '..##.#', '#..#..', '.#..#.', '.#...#', '..#...', '#.#.#.', '.....#'] },
  { name: 'Tighter', n: 4, slide: 2, key: 0, rods: ['.#.#..', '....#.', '.#...#', '.#...#', '.###.#', '.#..#.', '..#..#', '#.##..'] },
  { name: 'Long way round', n: 3, slide: 3, key: 0, rods: ['..#...', '..###.', '##..#.', '#..#.#', '...#..', '#.###.'] },
];
