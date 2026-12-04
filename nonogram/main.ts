import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const EMPTY = 1;
const FILLED = 2;
const UNKNOWN = EMPTY | FILLED;

const SET_WORK = 2_200_000_000;
const FIRST_ATTEMPTS = 3;
const LAST_ATTEMPT = 10;
const attemptCount = cells => cells > 3000 ? LAST_ATTEMPT : cells > 900 ? 5 : 2;

export function solve(source, work = { left: SET_WORK }, firstAttempt = 0, lastAttempt = LAST_ATTEMPT) {
  const [header, ...body] = source.trim().split(/\r?\n/);
  const [width, height] = header.split(/\s+/).map(Number);
  const clues = body.map(line => line.trim().split(/\s+/).map(Number).filter(Boolean));
  const lineCount = height + width;
  const cells = width * height;
  const lines = Array.from({ length: lineCount }, (_, line) => line < height
    ? Array.from({ length: width }, (_, x) => line * width + x)
    : Array.from({ length: height }, (_, y) => y * width + line - height));
  const rowOf = Uint8Array.from({ length: cells }, (_, i) => Math.floor(i / width));
  const colOf = Uint8Array.from({ length: cells }, (_, i) => height + i % width);
  const initial = new Uint8Array(cells).fill(UNKNOWN);
  const cache = lines.map(() => new Map());
  let budget = 85_000_000;
  const exhausted = Symbol('work budget');

  // A state (cell, run) tries a blank or the next whole block plus its gap.
  // Record both transitions whenever the suffix is feasible.
  function spend(amount) {
    work.left -= amount;
    if (work.left < 0) throw exhausted;
  }

  function constrain(line, grid) {
    const indices = lines[line];
    const runs = clues[line];
    const n = indices.length;
    let key = '';
    for (const i of indices) key += grid[i];
    if (cache[line].has(key)) return cache[line].get(key);
    const stride = n + 1;
    const cost = stride * (runs.length + 1);
    spend(cost);
    budget -= cost;
    if (budget < 0) throw exhausted;

    const memo = new Uint8Array(stride * (runs.length + 1));
    const span = new Uint8Array(stride);
    const possible = new Uint8Array(n);
    const painted = new Int32Array(stride);
    for (let i = n - 1; i >= 0; i--) if (grid[indices[i]] & FILLED) span[i] = span[i + 1] + 1;

    function visit(i, r) {
      if (i === n) return r === runs.length;
      const at = r * stride + i;
      if (memo[at]) return memo[at] === 2;
      let ok = false;
      if ((grid[indices[i]] & EMPTY) && visit(i + 1, r)) {
        possible[i] |= EMPTY;
        ok = true;
      }
      const length = runs[r];
      const end = i + length;
      if (length <= span[i] && (end === n || (grid[indices[end]] & EMPTY))
          && visit(end === n ? n : end + 1, r + 1)) {
        painted[i]++;
        painted[end]--;
        if (end < n) possible[end] |= EMPTY;
        ok = true;
      }
      memo[at] = ok ? 2 : 1;
      return ok;
    }

    let result = null;
    if (visit(0, 0)) {
      let overlap = 0;
      for (let i = 0; i < n; i++) {
        overlap += painted[i];
        if (overlap > 0) possible[i] |= FILLED;
      }
      result = possible;
    }
    if (cache[line].size >= 320) cache[line].clear();
    cache[line].set(key, result);
    return result;
  }

  function propagate(grid, seeds, remaining) {
    const queue = [...seeds];
    const queued = new Uint8Array(lineCount);
    for (const line of queue) queued[line] = 1;
    for (let next = 0; next < queue.length; next++) {
      const line = queue[next];
      queued[line] = 0;
      const masks = constrain(line, grid);
      if (!masks) return -1;
      for (let j = 0; j < masks.length; j++) {
        const i = lines[line][j];
        if (masks[j] === grid[i]) continue;
        grid[i] = masks[j];
        remaining--;
        const cross = line < height ? colOf[i] : rowOf[i];
        if (!queued[cross]) {
          queued[cross] = 1;
          queue.push(cross);
        }
      }
    }
    return remaining;
  }

  function guidedSearch(start, unsettled) {
    const messages = [new Float64Array(cells), new Float64Array(cells)];
    const models = lines.map((ids, line) => {
      const n = ids.length;
      const runs = clues[line];
      const stride = n + 2;
      const size = stride * (runs.length + 1);
      const lower = [0];
      const upper = [n + 1];
      for (const length of runs) lower.push(lower.at(-1) + length + 1);
      for (const length of [...runs].reverse()) upper.unshift(upper[0] - length - 1);
      return {
        ids, n, runs, stride, lower, upper,
        weights: new Float64Array(n + 1),
        from: new Float64Array(size),
        to: new Float64Array(size),
        delta: new Float64Array(n + 1),
        span: new Uint8Array(n + 1),
        blank: new Uint8Array(n + 1),
      };
    });
    // Charge a conservative bound for each full message sweep, including
    // both line dynamic programs and per-cell floating-point work.
    const sweepCost = models.reduce((sum, { n, runs, upper }) =>
      sum + 4 * n + runs.length * (upper[0] + 1), 0);
    let sweeps;
    let sweepLimit;
    let seed = 761339841;
    let attempt = 0;
    let damping;
    let temperature;
    let warmup;
    const bias = new Float64Array(cells);
    const prior = new Float64Array(cells);
    const random = () => {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      return (seed >>> 0) / 4294967296;
    };

    // The two families of lines exchange log odds for the unknown cells.
    // Use exact weighted path sums on each line and damp the updates.
    function update(line, grid) {
      const { ids, n, runs, stride, lower, upper, weights, from, to, delta, span, blank } = models[line];
      const axis = +(line >= height);
      const input = messages[1 - axis];
      const output = messages[axis];
      let unknown = 0;
      for (let i = n - 1; i >= 0; i--) {
        const state = grid[ids[i]];
        blank[i] = +(state !== FILLED);
        span[i] = state === EMPTY ? 0 : span[i + 1] + 1;
        unknown += +(state === UNKNOWN);
      }
      if (!unknown) return;
      blank[n] = 1;
      weights[0] = 1;
      for (let i = 0; i < n; i++) {
        const k = ids[i];
        const field = grid[k] === UNKNOWN ? input[k] * temperature + prior[k] : 0;
        weights[i + 1] = weights[i] * Math.exp(field);
      }
      from.fill(0);
      to.fill(0);
      delta.fill(0);
      // States count runs completed and cells consumed. Each block edge
      // includes its trailing gap. A block ending at n lands at n + 1.
      from[0] = 1;
      to[runs.length * stride + n + 1] = 1;

      for (let r = runs.length; r >= 0; r--) {
        const offset = r * stride;
        const len = runs[r];
        for (let i = Math.min(n, upper[r]); i >= lower[r]; i--) {
          const end = i + len;
          to[offset + i] = (blank[i] ? to[offset + i + 1] : 0)
            + (len <= span[i] && blank[end] ? to[offset + stride + end + 1] * (weights[end] / weights[i]) : 0);
        }
      }
      const total = to[0];
      if (!(total > 0 && Number.isFinite(total))) return;
      for (let r = 0; r < runs.length; r++) {
        const offset = r * stride;
        const len = runs[r];
        for (let i = lower[r]; i <= upper[r]; i++) {
          const value = from[offset + i];
          if (!value) continue;
          if (blank[i]) from[offset + i + 1] += value;
          const end = i + len;
          if (len <= span[i] && blank[end]) {
            const next = offset + stride + end + 1;
            const edge = value * (weights[end] / weights[i]);
            from[next] += edge;
            // Each completion contributes to every cell in this block.
            const prob = (edge * to[next]) / total;
            delta[i] += prob;
            delta[end] -= prob;
          }
        }
      }
      let fillProbability = 0;
      for (let i = 0; i < n; i++) {
        fillProbability += delta[i];
        const k = ids[i];
        if (grid[k] !== UNKNOWN) continue;
        const bounded = Math.min(0.99999999, Math.max(0.00000001, fillProbability));
        const logOdds = Math.log(bounded / (1 - bounded)) - input[k] * temperature - prior[k];
        output[k] = (1 - damping) * output[k] + damping * Math.max(-7, Math.min(7, logOdds));
      }
    }

    function visit(grid, remaining, first = false) {
      if (remaining <= 0) return remaining === 0 ? grid : null;
      const iterations = first ? warmup : 1;
      if (sweeps + iterations > sweepLimit) return null;
      sweeps += iterations;
      spend(iterations * sweepCost);
      for (let round = 0; round < iterations; round++) {
        const offset = attempt % 2 === 0 ? 0 : height;
        for (let line = 0; line < lineCount; line++) update((line + offset) % lineCount, grid);
      }
      let cell = -1;
      let priority = -Infinity;
      let preferred;
      if (attempt >= 4 && remaining < 250) {
        // Near completion, a small set of two-way probes avoids spending
        // many sweeps on branches that expose a contradiction immediately.
        let trials = 0;
        for (let i = 0; i < cells && trials < 10; i++) {
          if (grid[i] !== UNKNOWN) continue;
          trials++;
          const axes = [rowOf[i], colOf[i]];
          const a = grid.slice();
          const b = grid.slice();
          a[i] = FILLED;
          b[i] = EMPTY;
          const na = propagate(a, axes, remaining - 1);
          const nb = propagate(b, axes, remaining - 1);
          if (na === 0) return a;
          if (nb === 0) return b;
          if (na < 0 && nb < 0) return null;
          if (na < 0) return visit(b, nb);
          if (nb < 0) return visit(a, na);
        }
      }
      for (let i = 0; i < cells; i++) {
        if (grid[i] !== UNKNOWN) continue;
        const belief = messages[0][i] + messages[1][i] + prior[i];
        const score = Math.abs(belief) + bias[i];
        if (score > priority) {
          cell = i;
          priority = score;
          preferred = belief >= 0 ? FILLED : EMPTY;
        }
      }
      const axes = [rowOf[cell], colOf[cell]];
      for (const value of [preferred, UNKNOWN ^ preferred]) {
        if (sweeps >= sweepLimit) break;
        const next = grid.slice();
        next[cell] = value;
        const result = visit(next, propagate(next, axes, remaining - 1));
        if (result) return result;
      }
      return null;
    }

    // Restart with different tie preferences and alternate which family
    // receives the first update. The work limits never consult a clock.
    const attempts = [
      // Sweeps, message damping, message scale, warmup sweeps, priority jitter, cell prior.
      [1000, 0.65, 1, 30, 0, 0],
      [1050, 0.3, 1, 45, 0.1, 0],
      [1050, 0.5, 0.9, 28, 0.45, 0],
      [1050, 0.78, 0.94, 30, 0.6, 0],
      [1100, 0.48, 1, 12, 0.35, 0.15],
      [1100, 0.75, 1, 20, 1.2, 0.25],
      [1100, 0.44, 0.97, 32, 0.85, 0.8],
      [1100, 0.62, 0.9, 32, 1.35, 0.7],
      [1100, 0.67, 1, 20, 1.6, 0.5],
      [1100, 0.58, 0.91, 32, 2.1, 1],
    ];
    const count = Math.min(lastAttempt, attemptCount(cells));
    for (; attempt < count; attempt++) {
      const [limit, mix, scale, rounds, jitter, field] = attempts[attempt];
      sweepLimit = cells > 3000 ? limit : cells > 900 ? 650 : 240;
      damping = mix;
      temperature = scale;
      warmup = rounds;
      sweeps = 0;
      for (const axis of messages) axis.fill(0);
      for (let i = 0; i < cells; i++) {
        bias[i] = jitter ? random() * jitter : 0;
        prior[i] = field ? (random() - 0.5) * field : 0;
      }
      if (attempt < firstAttempt) continue;
      const result = visit(start, unsettled, true);
      if (result) return result;
    }
    return null;
  }

  try {
    const remaining = propagate(initial, lines.keys(), cells);
    if (remaining <= 0) return { grid: remaining === 0 ? initial : null, width, height };
    return { grid: guidedSearch(initial, remaining), width, height };
  } catch (error) {
    if (error !== exhausted) throw error;
    return { grid: null, width, height };
  }
}

export function solveSet(sources, work = { left: SET_WORK }) {
  // Try every puzzle before spending the shared allowance on restarts.
  const answers = sources.map(source => solve(source, work, 0, FIRST_ATTEMPTS));
  for (let first = FIRST_ATTEMPTS; first < LAST_ATTEMPT && work.left > 0; first += 3) {
    for (const [index, answer] of answers.entries()) {
      const size = answer.width * answer.height;
      if (!answer.grid && work.left > 0 && first < attemptCount(size)) {
        answers[index] = solve(sources[index], work, first, first + 3);
      }
    }
    if (answers.every(answer => answer.grid)) break;
  }
  return answers;
}

export function run() {
  const input = process.env.MAKEFUN_INPUT_DIR ?? '/input';
  const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  const ids = readdirSync(input).sort();
  const answers = solveSet(ids.map(id => readFileSync(join(input, id, 'puzzle.txt'), 'utf8')));
  for (const [i, id] of ids.entries()) {
    const { grid, width, height } = answers[i];
    // Preserve the required answer shape when the search budget runs out.
    const rows = [];
    for (let y = 0; y < height; y++) {
      let row = '';
      for (let x = 0; x < width; x++) row += grid?.[y * width + x] === FILLED ? '#' : '.';
      rows.push(row);
    }
    mkdirSync(join(output, id), { recursive: true });
    writeFileSync(join(output, id, 'solution.txt'), rows.join('\n') + '\n');
  }
}

if (import.meta.main) run();
