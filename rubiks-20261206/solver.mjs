import min2phase from './min2phase.cjs';
import { parseMoves } from './cube.mjs';
import { ROTATIONS, rotate, inverse, originalMoves, simplify } from './views.mjs';

export const initTables = min2phase.initFull;

// All work allowances count candidate moves and pre-move steps, never time.
const BATCH_WORK = 430_000_000;
const SEED_WORK = 400_000;
const FULL_SCORE_LENGTH = 14;
const VIEW_WORK = 1_150_000;
const DEEP_WORK = 72_000_000;
const NO_MOVES = [];

function attempt(cube, bound, pool, allowance, first = false) {
  const budget = Math.min(pool.left, allowance);
  if (budget <= 0 || bound < 0) return null;

  const work = { left: budget };
  const search = new min2phase.Search();
  const result = search.boundedSolution(cube.toFacelets(), bound, 160_000, work, first);
  pool.left -= budget - Math.max(0, work.left);
  if (result.startsWith('Error')) {
    if (/^Error [78]$/.test(result)) return null;
    throw new Error(result);
  }
  const moves = parseMoves(result);
  if (!moves || !cube.clone().apply(moves).isSolved()) throw new Error('Invalid search result');
  return moves;
}

function consider(state, moves, rotation, inverted = false, prefix = NO_MOVES) {
  if (!moves) return;
  const candidate = simplify(originalMoves([...prefix, ...moves], rotation, inverted));
  if (candidate.length >= state.best.length) return;
  if (!state.cube.clone().apply(candidate).isSolved()) throw new Error('Invalid mapped solution');
  state.best = candidate;
}

export function solveCubes(cubes) {
  initTables();
  const pool = { left: BATCH_WORK };
  // Find a legal answer for every position before refining any of them.
  const states = cubes.map(cube => {
    if (cube.isSolved()) return { cube, best: [] };
    const best = attempt(cube, 22, pool, SEED_WORK, true) ?? attempt(cube, 24, pool, 3_000_000, true);
    if (!best) throw new Error('No seed solution within the fixed work allowance');
    return { cube, best };
  });

  for (const state of states) {
    for (const [index, rotation] of ROTATIONS.entries()) {
      if (state.best.length <= FULL_SCORE_LENGTH) break;
      const turned = rotate(state.cube, rotation);
      const inverted = index % 2 === 1;
      const subject = inverted ? inverse(turned) : turned;
      consider(state, attempt(subject, state.best.length - 1, pool, VIEW_WORK), rotation, inverted);
    }
  }

  // A first short solution saves the rest of a deep pass for other cubes.
  // Begin with the longest incumbents, leaving easy answers intact.
  const priority = states.slice().sort((a, b) => b.best.length - a.best.length);
  for (const state of priority) {
    if (state.best.length <= 19) break;
    consider(state, attempt(state.cube, state.best.length - 1, pool, 10_000_000, true), ROTATIONS[0]);
  }
  for (const state of priority) {
    if (state.best.length <= 17 || pool.left <= 0) break;
    consider(state, attempt(state.cube, Math.min(18, state.best.length - 1), pool, DEEP_WORK, true), ROTATIONS[0]);
  }

  // Prepending a turn gives the second search ordering a different root.
  for (const state of priority) {
    if (state.best.length <= 17) continue;
    for (const move of [3, 6, 12, 15, 5, 8, 14, 17]) {
      if (pool.left <= 0 || state.best.length <= 17) break;
      const view = ROTATIONS[(move + 5) % ROTATIONS.length];
      const subject = rotate(state.cube, view).turn(move);
      consider(state, attempt(subject, state.best.length - 2, pool, 1_000_000), view, false, [move]);
    }
  }
  return states.map(({ best }) => best);
}

export function solveCube(cube) {
  return solveCubes([cube])[0];
}
