/** Dressage odds, from the same strengths and prices the window uses. */
import { generateDressage, dressageMarket, DRESSAGE_BETS } from "../equestrian.js";
import { eventReport, favouriteSampler, stack } from "../racing-odds.js";

let cards = null;
const markets = () => (cards ??= stack(300, () => generateDressage(), dressageMarket));

export function report({ card = null } = {}) {
  return eventReport({
    title: "Dressage odds",
    lead: "Form tells you who is good and the price already knows it. Every bet gives up about a sixth of the stake over time.",
    markets: markets(), bets: DRESSAGE_BETS, card, market: card && dressageMarket(card), nameOf: (entry) => entry.horse,
  });
}

export const sampler = () => favouriteSampler(markets(), "The favourite to win");
