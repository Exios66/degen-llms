/** Horse racing odds, from the same strengths and prices the window uses. */
import { generateRace, raceMarket, RACE_BETS } from "../horse_racing.js";
import { eventReport, favouriteSampler, stack } from "../racing-odds.js";

let cards = null;
const markets = () => (cards ??= stack(200, () => generateRace(), raceMarket));

export function report({ card = null } = {}) {
  return eventReport({
    title: "Horse racing odds",
    lead: "The crowd sets the price and the track takes its cut first, so every ticket costs about the same in the long run. Pick a race you will enjoy, not a system.",
    markets: markets(), bets: RACE_BETS, card, market: card && raceMarket(card), nameOf: (entry) => entry.name,
  });
}

export const sampler = () => favouriteSampler(markets(), "The favourite to win");
