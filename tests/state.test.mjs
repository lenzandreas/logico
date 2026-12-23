import test from 'node:test';
import assert from 'node:assert/strict';
import { PUZZLES } from '../site/js/puzzles.js';
import { ruleHolds, isSolution } from '../site/js/rules.js';
import * as S from '../site/js/state.js';

const p = PUZZLES[0];

test('writing a number clears that note along its row and column', () => {
  let s = S.writeNote(S.writeNote(S.writeNote(S.fresh(p), 1, 3), 4, 3), 5, 3);
  s = S.writeNumber(p, s, 0, 3);
  assert.deepEqual([s.notes[1], s.notes[4], s.notes[5]], [0, 0, 4]);
  assert.equal(S.writeNumber(p, s, 0, 3).cells[0], 0, 'the same number again erases it');
});

test('a supposition can be discarded or kept as a whole', () => {
  const base = S.writeNumber(p, S.fresh(p), 0, 1);
  let s = S.markRule(S.writeNumber(p, S.suppose(base), 1, 2), 0, S.LIE);
  assert.deepEqual(S.discard(s), base);
  s = S.keep(s);
  assert.deepEqual([s.cells[1], s.marks[0], s.before], [2, S.LIE, null]);
});

test('check notices wrong numbers and wrong marks, but not notes', () => {
  const s = S.fresh(p), wrong = (p.grid[0] % p.size) + 1;
  assert.equal(S.hasMistake(p, S.writeNumber(p, s, 0, p.grid[0])), false);
  assert.equal(S.hasMistake(p, S.writeNumber(p, s, 0, wrong)), true);
  assert.equal(S.hasMistake(p, S.markRule(s, p.liars[0], S.TRUST)), true);
  assert.equal(S.hasMistake(p, S.markRule(s, p.liars[0], S.LIE)), false);
  assert.equal(S.hasMistake(p, S.writeNote(s, 0, wrong)), false);
});

test('solved needs the full grid and the struck lie', () => {
  const s = { ...S.fresh(p), cells: [...p.grid] };
  assert.equal(S.isSolved(p, s), false);
  assert.equal(S.isSolved(p, S.markRule(s, p.liars[0], S.LIE)), true);
});

test('damaged saves are rejected', () => {
  assert.equal(S.valid(p, S.fresh(p)), true);
  assert.equal(S.valid(p, S.fresh(PUZZLES[5])), false);
  assert.equal(S.valid(p, null), false);
});

test('a false sentence only has to fail somewhere', () => {
  const g = [1, 2, 3, 4, 2, 1, 4, 3, 3, 4, 1, 2, 4, 3, 2, 1];
  assert.equal(ruleHolds({ t: 'odd', c: ['A1', 'B2'] }, g, 4), true);
  assert.equal(ruleHolds({ t: 'odd', c: ['A1', 'B1'] }, g, 4), false);
  assert.equal(ruleHolds({ t: 'rise', c: ['A1', 'B1', 'C1'] }, g, 4), true);
  assert.equal(ruleHolds({ t: 'between', line: '1', x: 1, y: 4, n: 5 }, g, 4), true);
  assert.equal(ruleHolds({ t: 'peak', c: 'C2' }, g, 4), true);
  assert.equal(ruleHolds({ t: 'points', c: 'B1' }, g, 4, [1]), true);
  assert.equal(isSolution({ size: 4, lies: 1, rules: [{ t: 'odd', c: ['A1', 'B1'] }] }, g, [0]), true);
});
