import test from 'node:test';
import assert from 'node:assert/strict';
import { PUZZLES } from '../site/js/puzzles.js';
import { isSolution, ruleText } from '../site/js/rules.js';
import { solve, grade } from '../tools/solver.mjs';
import { naiveSolve } from './naive.mjs';

// ONLY=c1-8 limits a run to one puzzle, so slow puzzles can be checked in parallel.
for (const p of PUZZLES.filter((x) => !process.env.ONLY || x.id === process.env.ONLY)) {
  const name = `${p.id} ${p.title}`;
  const answer = [{ grid: p.grid, liars: p.liars }];
  test(`${name}: the stored answer obeys every rule`, () => assert.ok(isSolution(p, p.grid, p.liars)));
  test(`${name}: exactly one answer (main solver)`, () => assert.deepEqual(solve(p, 2), answer));
  test(`${name}: exactly one answer (naive solver)`, () => assert.deepEqual(naiveSolve(p), answer));
  test(`${name}: no rule is superfluous`, () => {
    p.rules.forEach((r, i) => {
      if (!p.liars.includes(i)) assert.equal(solve(p, 2, i).length, 2, ruleText(r));
    });
  });
  test(`${name}: never needs a supposition inside a supposition`, () => assert.equal(grade(p).deep, false));
}

test('the finale is made of exactly the lies exposed before it', () => {
  const finale = PUZZLES.at(-1);
  const lies = PUZZLES.slice(0, -1).flatMap((p) => p.liars.map((i) => p.rules[i]));
  assert.ok(finale.finale);
  assert.deepEqual(finale.rules, lies);
});

test('ids are unique', () => assert.equal(new Set(PUZZLES.map((p) => p.id)).size, PUZZLES.length));
