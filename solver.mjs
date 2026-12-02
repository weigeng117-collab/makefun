import { solve, initTables } from './twophase.mjs';
import { ROTATIONS, rotate, inverse, originalMoves, simplify } from './views.mjs';

export { initTables };

// These are the quarter turns outside the phase-two subgroup.
const PRE_MOVES = [3, 5, 6, 8, 12, 14, 15, 17];
const inverseMove = (move) => move + 2 - 2 * (move % 3);

/** A fixed node allowance makes the result independent of machine speed. */
export function solveCube(cube, nodesPerView = 5500000) {
  if (cube.isSolved()) return [];
  let best = solve(cube, {maxLength:22, first:true}).moves;
  if (!best) throw new Error('two-phase fallback found no solution');
  best = simplify(best);
  function consider(moves, view, inverted) {
    const candidate = simplify(originalMoves(moves, view, inverted));
    if (candidate.length >= best.length) return;
    if (!cube.clone().apply(candidate).isSolved()) throw new Error('search returned an invalid solution');
    best = candidate;
  }
  const views = [];
  for (const view of ROTATIONS) {
    const transformed = rotate(cube, view);
    for (const inverted of [false,true]) {
      const subject = inverted ? inverse(transformed) : transformed;
      views.push({view, inverted, reverse: inverse(subject)});
      const result = solve(subject, {maxLength: best.length - 1, nodes: nodesPerView});
      if (result.moves) consider(result.moves, view, inverted);
    }
  }
  for (const move of PRE_MOVES) {
    for (const {view, inverted, reverse} of views) {
      // Solving P*C with X means C*X*P is solved. Applying the inverse
      // turn to C^-1 and inverting the result gives P*C.
      const premoved = inverse(reverse.clone().turn(inverseMove(move)));
      const result = solve(premoved, {maxLength: best.length - 1, nodes: Math.floor(nodesPerView / 6)});
      if (result.moves) consider([...result.moves, move], view, inverted);
    }
  }
  return best;
}
