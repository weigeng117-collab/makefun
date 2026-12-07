import assert from 'node:assert/strict';
import test from 'node:test';
import { Cube } from '../cube.mjs';
import { solveCube } from '../solver.mjs';
import min2phase from '../min2phase.cjs';
import { parseMoves } from '../cube.mjs';
import { ROTATIONS, rotate, inverse, originalMoves, simplify } from '../views.mjs';

function generatedMoves(seed, count) {
  const moves = [];
  for (let i = 0; i < count; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    moves.push(seed % 18);
  }
  return moves;
}

const same = (left, right) => assert.equal(left.toFacelets(), right.toFacelets());

test('each rotation preserves solved state and conjugates every face turn', () => {
  for (const view of ROTATIONS) {
    assert.ok(rotate(new Cube(), view).isSolved());
    for (let seed = 1; seed <= 12; seed++) {
      const cube = new Cube().apply(generatedMoves(seed, 20));
      const rotated = rotate(cube, view);
      for (let move = 0; move < 18; move++) {
        const mapped = view.faces[Math.floor(move / 3)] * 3 + move % 3;
        same(rotate(cube.clone().turn(move), view), rotated.clone().turn(mapped));
      }
    }
  }
});

test('inverse states and mapped inverse solutions restore the original cube', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const cube = new Cube().apply(generatedMoves(seed, 18));
    const inv = inverse(cube);
    assert.ok(cube.clone().cornerMultiply(inv).edgeMultiply(inv).isSolved());
    for (const view of ROTATIONS) {
      const sequence = generatedMoves(seed, 18).map(m => view.faces[Math.floor(m / 3)] * 3 + m % 3);
      const undo = sequence.slice().reverse().map(m => Math.floor(m / 3) * 3 + 2 - m % 3);
      assert.ok(rotate(cube, view).apply(undo).isSolved());
      assert.ok(inverse(rotate(cube, view)).apply(sequence).isSolved());
      assert.ok(cube.clone().apply(originalMoves(undo, view, false)).isSolved());
      assert.ok(cube.clone().apply(originalMoves(sequence, view, true)).isSolved());
    }
  }
});

test('turn simplification preserves the full cube state', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const sequence = generatedMoves(seed, 80);
    const reduced = simplify(sequence);
    assert.ok(reduced.length <= sequence.length);
    same(new Cube().apply(sequence), new Cube().apply(reduced));
  }
});

test('solver restores solved, every single move, and an unseen short sequence', () => {
  assert.deepEqual(solveCube(new Cube()), []);
  for (let move = 0; move < 18; move++) {
    const cube = new Cube().turn(move);
    assert.ok(cube.clone().apply(solveCube(cube)).isSolved());
  }
  const cube = new Cube().apply([0, 3, 6, 10, 14, 17, 1, 4]);
  assert.ok(cube.clone().apply(solveCube(cube)).isSolved());
});

test('tight search bounds retain short subgroup and unrestricted solutions', () => {
  const subgroup = [0, 1, 2, 4, 7, 9, 10, 11, 13, 16];
  for (let seed = 100; seed < 124; seed++) {
    const sample = generatedMoves(seed, 7);
    for (const turns of [sample, sample.map(turn => subgroup[turn % subgroup.length])]) {
      const cube = new Cube().apply(turns);
      const search = new min2phase.Search();
      const result = search.boundedSolution(cube.toFacelets(), turns.length, 500, { left: 100_000 }, true);
      const moves = parseMoves(result);
      assert.ok(moves, `missing short solution for seed ${seed}`);
      assert.ok(cube.clone().apply(moves).isSolved());
    }
  }
});

test('expired work allowance ends a search without inventing a solution', () => {
  const cube = new Cube().apply(generatedMoves(17, 18));
  const search = new min2phase.Search();
  assert.equal(search.boundedSolution(cube.toFacelets(), 22, 50_000, { left: 0 }, false), 'Error 8');
});
