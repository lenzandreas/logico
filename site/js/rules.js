// The rule language, shared by the game and by the puzzle tools.
//
// A rule is plain data, e.g. { t: 'sum', c: ['A1', 'B2'], n: 7 }.
// Cells are named column-then-row: 'C2' is column C, row 2.
//
// Three kinds of rule exist:
//   local  - depends on a handful of cells     -> cells(r, N), test(values, r)
//   pairs  - "no two of these cells may ..."   -> pairs(N, r), bad(a, b)
//   meta   - speaks about which rule is false  -> metaTest(value, liars, r)
//
// "False" always means the negation of the whole sentence. Every text below
// must therefore stay unambiguous when negated.

const COLS = 'ABCDEFGH';

export const cellIndex = (name, N) => (Number(name[1]) - 1) * N + COLS.indexOf(name[0]);
export const cellName = (i, N) => COLS[i % N] + (Math.floor(i / N) + 1);
export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

const isRow = (line) => line >= '1' && line <= '9';
const lineCells = (line, N) =>
  Array.from({ length: N }, (_, k) => (isRow(line) ? COLS[k] + line : line + (k + 1)));
const lineText = (line) => (isRow(line) ? `row ${line}` : `column ${line}`);
const list = (a) => (a.length < 3 ? a.join(' and ') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
const sum = (a) => a.reduce((x, y) => x + y, 0);

function offsetPairs(N, offsets) {
  const out = [];
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++)
      for (const [dr, dc] of offsets) {
        const r2 = r + dr, c2 = c + dc;
        if (r2 >= 0 && r2 < N && c2 >= 0 && c2 < N) out.push([r * N + c, r2 * N + c2]);
      }
  return out;
}

function besides(name, N) {
  const i = cellIndex(name, N), r = Math.floor(i / N), c = i % N;
  return [[-1, 0], [1, 0], [0, -1], [0, 1]]
    .filter(([a, b]) => r + a >= 0 && r + a < N && c + b >= 0 && c + b < N)
    .map(([a, b]) => cellName((r + a) * N + c + b, N));
}

export const TYPES = {
  sum: {
    cells: (r) => r.c,
    test: (v, r) => sum(v) === r.n,
    text: (r) => `${r.c.join(' + ')} = ${r.n}`,
  },
  product: {
    cells: (r) => r.c,
    test: (v, r) => v[0] * v[1] === r.n,
    text: (r) => `${r.c.join(' × ')} = ${r.n}`,
  },
  balance: {
    cells: (r) => [...r.a, ...r.b],
    test: (v, r) => sum(v.slice(0, r.a.length)) === sum(v.slice(r.a.length)),
    text: (r) => `${r.a.join(' + ')} = ${r.b.join(' + ')}`,
  },
  greater: {
    cells: (r) => r.c,
    test: (v) => v[0] > v[1],
    text: (r) => `${r.c[0]} is greater than ${r.c[1]}.`,
  },
  equal: {
    cells: (r) => r.c,
    test: (v) => v.every((x) => x === v[0]),
    text: (r) => `${list(r.c)} hold the same number.`,
  },
  differ: {
    cells: (r) => r.c,
    test: (v, r) => Math.abs(v[0] - v[1]) === r.n,
    text: (r) => `${r.c[0]} and ${r.c[1]} differ by exactly ${r.n}.`,
  },
  odd: {
    cells: (r) => r.c,
    test: (v) => v.every((x) => x % 2 === 1),
    text: (r) => `${list(r.c)} are ${r.c.length === 2 ? 'both' : 'all'} odd.`,
  },
  even: {
    cells: (r) => r.c,
    test: (v) => v.every((x) => x % 2 === 0),
    text: (r) => `${list(r.c)} are ${r.c.length === 2 ? 'both' : 'all'} even.`,
  },
  rise: {
    cells: (r) => r.c,
    test: (v) => v.every((x, i) => i === 0 || x > v[i - 1]),
    text: (r) => `Every step from ${r.c.join(' to ')} goes up.`,
  },
  peak: {
    cells: (r, N) => [r.c, ...besides(r.c, N)],
    test: (v) => v.every((x, i) => i === 0 || v[0] > x),
    text: (r) => `${r.c} is greater than every cell directly beside, above or below it.`,
  },
  neighbours: {
    cells: (r, N) => lineCells(r.line, N),
    test: (v, r) => Math.abs(v.indexOf(r.x) - v.indexOf(r.y)) === 1,
    text: (r) => `In ${lineText(r.line)}, ${r.x} and ${r.y} are next to each other.`,
  },
  before: {
    cells: (r, N) => lineCells(r.line, N),
    test: (v, r) => v.indexOf(r.x) < v.indexOf(r.y),
    text: (r) => `In ${lineText(r.line)}, ${r.x} is somewhere ${isRow(r.line) ? 'left of' : 'above'} ${r.y}.`,
  },
  between: {
    cells: (r, N) => lineCells(r.line, N),
    test: (v, r) => {
      const [a, b] = [v.indexOf(r.x), v.indexOf(r.y)].sort((p, q) => p - q);
      return sum(v.slice(a + 1, b)) === r.n;
    },
    text: (r) => `In ${lineText(r.line)}, the numbers between ${r.x} and ${r.y} add up to ${r.n}.`,
  },
  apart: {
    cells: (r, N) => lineCells(r.line, N),
    test: (v) => v.every((x, i) => i === 0 || Math.abs(x - v[i - 1]) !== 1),
    text: (r) => `In ${lineText(r.line)}, no two neighbours differ by exactly 1.`,
  },
  touch: {
    pairs: (N) => offsetPairs(N, [[1, 1], [1, -1]]),
    bad: (a, b) => a === b,
    text: () => 'Equal numbers never touch diagonally.',
  },
  knight: {
    pairs: (N) => offsetPairs(N, [[1, 2], [2, 1], [1, -2], [2, -1]]),
    bad: (a, b) => a === b,
    text: () => 'Equal numbers are never a knight’s move apart.',
  },
  diagonal: {
    pairs: (N) => {
      const out = [];
      for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) out.push([i * N + i, j * N + j]);
      return out;
    },
    bad: (a, b) => a === b,
    text: () => 'The full diagonal that starts at A1 repeats no number.',
  },
  points: {
    meta: true,
    cells: (r) => [r.c],
    metaTest: (value, liars) => liars.includes(value - 1),
    text: (r, liarCount = 1) => `${r.c} shows the number of ${liarCount > 1 ? 'a' : 'the'} false rule.`,
  },
};

export const ruleText = (rule, liarCount) => TYPES[rule.t].text(rule, liarCount);

/** Indices of the cells a rule talks about (used for highlighting). */
export function ruleCells(rule, N) {
  const T = TYPES[rule.t];
  if (T.pairs) return [...new Set(T.pairs(N, rule).flat())];
  return T.cells(rule, N).map((c) => cellIndex(c, N));
}

/** Is the sentence true of a completed grid, given the set of false rules? */
export function ruleHolds(rule, grid, N, liars = []) {
  const T = TYPES[rule.t];
  if (T.pairs) return T.pairs(N, rule).every(([a, b]) => !T.bad(grid[a], grid[b]));
  const v = T.cells(rule, N).map((c) => grid[cellIndex(c, N)]);
  return T.meta ? T.metaTest(v[0], liars, rule) : T.test(v, rule);
}

/** Full, independent check of an answer: Latin square + exactly the liars are false. */
export function isSolution(puzzle, grid, liars) {
  const N = puzzle.size;
  for (let i = 0; i < N; i++) {
    const row = new Set(), col = new Set();
    for (let j = 0; j < N; j++) { row.add(grid[i * N + j]); col.add(grid[j * N + i]); }
    for (let v = 1; v <= N; v++) if (!row.has(v) || !col.has(v)) return false;
  }
  if (liars.length !== puzzle.lies) return false;
  return puzzle.rules.every((r, i) => ruleHolds(r, grid, N, liars) !== liars.includes(i));
}
