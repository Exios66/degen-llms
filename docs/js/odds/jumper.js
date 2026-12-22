/** Show jumping odds, from the same strengths and prices the window uses. */
import { generateJumper, jumperMarket, JUMPER_BETS } from "../equestrian.js";
import { eventReport, favouriteSampler, stack } from "../racing-odds.js";

let cards = null;
const markets = () => (cards ??= stack(60, () => generateJumper(), jumperMarket));

export function report({ card = null } = {}) {
  return eventReport({
    title: "Show jumping odds",
    lead: "Any rail can fall, so even the best rider in the class is beaten more often than not. Prices come from each pair's own chance of a clear round.",
    markets: markets(), bets: JUMPER_BETS, card, market: card && jumperMarket(card), nameOf: (entry) => entry.horse,
  });
}

export const sampler = () => favouriteSampler(markets(), "The favourite to win");
