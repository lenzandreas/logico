// Game state for one puzzle: pure data and pure functions, no DOM.
//   cells  0 or the number written        notes  bit mask of small numbers
//   marks  0 none, 1 trusted, 2 lie       before the sheet as it was when a
//                                         supposition began, or null
import { isSolution } from './rules.js';

export const TRUST = 1, LIE = 2;

export const fresh = (p) => ({
  cells: Array(p.size ** 2).fill(0), notes: Array(p.size ** 2).fill(0),
  marks: Array(p.rules.length).fill(0), before: null,
});

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sheet = ({ cells, notes, marks }) => ({ cells: [...cells], notes: [...notes], marks: [...marks] });

export function writeNumber(p, s, i, v) {
  const t = { ...sheet(s), before: s.before }, N = p.size;
  t.cells[i] = s.cells[i] === v ? 0 : v;
  if (t.cells[i]) {
    const r = Math.floor(i / N), c = i % N, bit = 1 << (v - 1);
    for (let k = 0; k < N; k++) { t.notes[r * N + k] &= ~bit; t.notes[k * N + c] &= ~bit; }
  }
  return t;
}
export function writeNote(s, i, v) {
  if (s.cells[i]) return s;
  const t = { ...sheet(s), before: s.before };
  t.notes[i] ^= 1 << (v - 1);
  return t;
}
export function clearCell(s, i) {
  const t = { ...sheet(s), before: s.before };
  if (t.cells[i]) t.cells[i] = 0; else t.notes[i] = 0;
  return t;
}
export function markRule(s, i, m) {
  const t = { ...sheet(s), before: s.before };
  t.marks[i] = s.marks[i] === m ? 0 : m;
  return t;
}
export const suppose = (s) => ({ ...sheet(s), before: sheet(s) });
export const keep = (s) => ({ ...sheet(s), before: null });
export const discard = (s) => ({ ...sheet(s.before), before: null });
export const changed = (a, b) => !same(a, b);

export const lies = (s) => s.marks.flatMap((m, i) => (m === LIE ? [i] : []));
export const isFull = (s) => s.cells.every(Boolean);
export const isSolved = (p, s) => isFull(s) && isSolution(p, s.cells, lies(s));

/** Is anything written so far wrong? Never says where. Notes are not judged. */
export const hasMistake = (p, s) =>
  s.cells.some((v, i) => v && v !== p.grid[i]) ||
  s.marks.some((m, i) => m && (m === LIE) !== p.liars.includes(i));

/** Cells that repeat a number in their own row or column. */
export function clashes(p, s) {
  const N = p.size, out = new Set();
  for (let i = 0; i < N * N; i++) for (let j = i + 1; j < N * N; j++)
    if (s.cells[i] && s.cells[i] === s.cells[j] && (i % N === j % N || Math.floor(i / N) === Math.floor(j / N))) { out.add(i); out.add(j); }
  return out;
}

/** Reject saved data that no longer fits the puzzle. */
export function valid(p, s) {
  const ok = (x) => x && x.cells?.length === p.size ** 2 && x.notes?.length === p.size ** 2 && x.marks?.length === p.rules.length;
  return Boolean(ok(s) && (s.before === null || ok(s.before)));
}
