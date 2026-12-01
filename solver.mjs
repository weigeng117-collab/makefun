import { solve, initTables } from './twophase.mjs';
import { ROTATIONS, rotate, inverse, originalMoves, simplify } from './views.mjs';

export { initTables };

/** A fixed node allowance makes the result independent of machine speed. */
export function solveCube(cube, nodesPerView = 8000000) {
  if (cube.isSolved()) return [];
  let best = solve(cube, {maxLength:22, first:true}).moves;
  if (!best) throw new Error('two-phase fallback found no solution');
  best = simplify(best);
  for (const view of ROTATIONS) {
    const transformed = rotate(cube, view);
    for (const inverted of [false,true]) {
      const subject = inverted ? inverse(transformed) : transformed;
      const result = solve(subject, {maxLength:best.length-1, nodes:nodesPerView});
      if (result.moves) {
        const candidate = simplify(originalMoves(result.moves,view,inverted));
        if (!cube.clone().apply(candidate).isSolved()) throw new Error('search returned an invalid solution');
        if (candidate.length < best.length) best = candidate;
      }
    }
  }
  return best;
}
