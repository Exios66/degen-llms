/** Roulette odds, counted over all 37 pockets with the table's own settlement. */
import { SPOTS, WHEEL_ORDER, settleSpin } from "../roulette.js";

/** Enough chips that half a bet back is exact. */
const UNIT = 100;

const ROWS = [
  ["straight:17", "Single number", "One number"],
  ["split:17-20", "Split", "Two touching numbers"],
  ["street:16-17-18", "Street or trio", "Three numbers in a row, or a trio with zero"],
  ["corner:16-17-19-20", "Corner or first four", "Four numbers that meet"],
  ["line:16-17-18-19-20-21", "Six line", "Two streets together"],
  ["column2", "Column or dozen", "Twelve numbers"],
  ["red", "Red, black, odd, even, 1 to 18, 19 to 36", "Eighteen numbers"],
];

/** Chance, edge and spread of a one-chip bet on a spot. */
export function spotOdds(id, rules = {}) {
  const nets = WHEEL_ORDER.map((n) => settleSpin({ [id]: UNIT }, n, rules).net / UNIT);
  const mean = nets.reduce((a, b) => a + b, 0) / nets.length;
  const variance = nets.reduce((a, net) => a + (net - mean) ** 2, 0) / nets.length;
  return { chance: nets.filter((net) => net > 0).length / nets.length, edge: -mean, sd: Math.sqrt(variance) };
}

export function report({ laPartage = false } = {}) {
  return {
    title: laPartage ? "French roulette odds" : "Roulette odds",
    lead: laPartage
      ? "One zero, and even-money bets get half their stake back when it lands. That makes them the best bets on the table."
      : "One zero, so every bet on the layout costs the same 2.70%. Choosing between them changes how bumpy the ride is, not the price.",
    rows: ROWS.map(([id, bet, note]) => ({ bet, note, pays: `${SPOTS.get(id).payout} to 1`, ...spotOdds(id, { laPartage }) })),
    method: "Each bet is settled on all 37 pockets by the same code that pays the table.",
  };
}

export function sampler({ laPartage = false } = {}) {
  const { edge, sd } = spotOdds("red", { laPartage });
  return {
    bet: "Red, one chip a spin", edge, sd,
    draw: (random) => settleSpin({ red: UNIT }, WHEEL_ORDER[Math.floor(random() * 37)], { laPartage }).net / UNIT,
  };
}
