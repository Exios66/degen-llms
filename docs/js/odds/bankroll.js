/** Bankroll arithmetic: many simulated nights, and how a real one compares. */
import { seeded } from "../gfx/hash.js";

const POINTS = 60;

const at = (sorted, q) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];

/**
 * Play the same night many times over. A night ends early when the money no
 * longer covers the bet.
 * @param {{ draw(random: () => number): number }} game a sampler from odds/index.js
 * @returns {{ steps: number[], bands: { p10: number, p25: number, p50: number, p75: number, p90: number }[], broke: number, ahead: number, average: number, nights: number }}
 */
export function simulateNights(game, { bankroll, bet, rounds, nights = 600, seed = 1 }) {
  const random = seeded(seed);
  const points = Math.min(POINTS, rounds);
  const steps = Array.from({ length: points + 1 }, (_, i) => Math.round((i / points) * rounds));
  const stacks = steps.map(() => new Float64Array(nights));
  let broke = 0;
  let ahead = 0;
  let total = 0;
  for (let n = 0; n < nights; n += 1) {
    let money = bankroll;
    let next = 0;
    for (let r = 0; r <= rounds; r += 1) {
      if (r === steps[next]) { stacks[next][n] = money; next += 1; }
      if (r < rounds && money >= bet) money = Math.max(0, money + bet * game.draw(random));
    }
    if (money < bet) broke += 1;
    if (money > bankroll) ahead += 1;
    total += money;
  }
  const bands = stacks.map((values) => {
    values.sort();
    return { p10: at(values, 0.1), p25: at(values, 0.25), p50: at(values, 0.5), p75: at(values, 0.75), p90: at(values, 0.9) };
  });
  return { steps, bands, broke: broke / nights, ahead: ahead / nights, average: total / nights, nights };
}

/**
 * A player's own ledger for one game against what the odds say it should cost.
 * `luck` is how many standard deviations the result sits from the expected one.
 * @param {{ kind: string, activity: string, amount: number }[]} rows
 */
export function luckFor(rows, activity, { edge, sd }) {
  let wagered = 0;
  let squares = 0;
  let net = 0;
  let bets = 0;
  for (const row of rows) {
    if (row.activity !== activity || ["buy_in", "cash_out", "comp"].includes(row.kind)) continue;
    net += row.amount;
    if (row.kind !== "wager") continue;
    const stake = Math.abs(row.amount);
    bets += 1;
    wagered += stake;
    squares += stake * stake;
  }
  if (!bets) return null;
  const expected = -edge * wagered;
  const spread = sd * Math.sqrt(squares);
  return { bets, wagered, net, expected, spread, luck: spread ? (net - expected) / spread : 0 };
}
