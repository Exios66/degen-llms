import * as blackjack from "./blackjack.js";
import * as holdem from "./holdem.js";
import * as roulette from "./roulette.js";
import * as craps from "./craps.js";
import * as slots from "./slots.js";
import * as lottery from "./lottery.js";
import * as sportsbook from "./sportsbook.js";
import * as trading_desk from "./trading_desk.js";
import * as horse_racing from "./horse_racing.js";
import * as dressage from "./dressage.js";
import * as jumper from "./jumper.js";

/**
 * The odds layer. One module per game, each working its figures out from the
 * same engine and paytables the game is played on, never from a typed-in number.
 *
 * Every module exports:
 *   report(params) -> {
 *     title, lead,                     what this is, and the one thing to know
 *     rows: [{ bet, pays, chance, edge, sd?, note? }],
 *         pays   text such as "35 to 1"
 *         chance probability of being paid, 0..1 (null where it does not apply)
 *         edge   house advantage as a share of the bet, 0.0526 = 5.26%; negative favours the player
 *         sd     standard deviation of one unit bet's result
 *     method                           one plain sentence on how the figures were obtained
 *   }
 *   sampler(params) -> { bet, edge, sd, draw(random) }
 *     the game's plainest bet, for the bankroll simulator. `draw` takes a 0..1
 *     generator and returns the net result of betting 1.
 */
export const ODDS_MODULES = { blackjack, holdem, roulette, craps, slots, lottery, sportsbook, trading_desk, horse_racing, dressage, jumper };

export async function oddsReport(gameId, params = {}) {
  return ODDS_MODULES[gameId].report(params);
}

export async function oddsSampler(gameId, params = {}) {
  return ODDS_MODULES[gameId].sampler(params);
}

/** Chance as a reader would say it: "48.6%", or "1 in 4,096" when it is rare. */
export function chanceText(p) {
  if (p == null) return "";
  if (p > 0 && p < 0.005) return `1 in ${Math.round(1 / p).toLocaleString("en-US")}`;
  return `${(p * 100).toFixed(1)}%`;
}

/** "5.26%", or "-0.12%" when the player has the best of it. */
export function edgeText(edge) {
  return edge == null ? "" : `${(edge * 100).toFixed(2)}%`;
}
