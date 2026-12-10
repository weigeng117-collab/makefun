// The shared strategy (DESIGN.md "The strategy contract"). createStrategy() is called once; onBar(hour) once per
// closed hour, in order, with that hour's bar of every symbol and nothing later; it answers target weights that fill
// at the next hour's open. State lives in this closure.
//
// Follow the weekly cross-sectional trend to capture slow drifts. Hold the book for at least three days
// between UTC-midnight rebalances to reduce turnover and execution costs.
import { reversalTargets } from './reversal.js';
import { SYMBOLS } from './universe.js';

/** The reversal's lookback: one week of hourly closes. */
export const LOOKBACK_HOURS = 168;
/** The rebalance: the bar whose close is a whole UTC day (t, in ms, a multiple of a day). */
export const DAY_MS = 86400000;
const REBALANCE_INTERVAL_MS = 3 * DAY_MS;

export function createStrategy() {
  const closes = new Map(SYMBOLS.map((symbol) => [symbol, []]));
  let book = null;
  let lastRebalance = 0;
  return {
    onBar(hour) {
      for (const symbol of SYMBOLS) {
        const bar = hour.bars[symbol];
        if (bar === undefined) continue;
        const held = closes.get(symbol);
        held.push(bar.c);
        if (held.length > LOOKBACK_HOURS + 1) held.shift();
      }
      const due = hour.t % DAY_MS === 0 && hour.t - lastRebalance >= REBALANCE_INTERVAL_MS;
      if (book === null || due) {
        const moves = [];
        for (const [symbol, held] of closes) {
          // The shared helper buys losers. Negate the return so it buys winners instead.
          if (held.length >= 2) moves.push({ symbol, move: 1 - held[held.length - 1] / held[0] });
        }
        const next = reversalTargets(moves);
        if (Object.keys(next).length > 0) {
          book = next;
          lastRebalance = hour.t;
        }
      }
      return { ...book };
    },
  };
}
