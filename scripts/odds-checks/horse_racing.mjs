/** Runs whole races off fresh cards and compares what every kind of ticket pays with the report. */
import { generateRace, MAX_FIELD, raceMarket, RACE_BETS, settleTicket, simulateRace } from "../../docs/js/horse_racing.js";
import { averageBet, stack, tickets } from "../../docs/js/racing-odds.js";
import { report } from "../../docs/js/odds/horse_racing.js";
import { checkEvent } from "./lib/horse-events.mjs";

export default async function (check) {
  checkEvent(check, {
    game: "racing", bets: RACE_BETS, report: report(), races: 60_000, edges: { win: 0.16, place: 0.16, show: 0.16, exacta: 0.19, quinella: 0.19, trifecta: 0.2 },
    stack: stack(60, generateRace, raceMarket), averageBet, tickets,
    play: (card) => simulateRace(card), settle: settleTicket,
  });
  const fields = stack(400, generateRace, raceMarket);
  check(fields.every(({ card }) => card.entries.length >= 6 && card.entries.length <= MAX_FIELD), "racing: six to eight runners");
  const best = fields.map(({ card, market }) => Math.max(...card.entries.map((h) => market.chance("win", [h.number]))));
  check(Math.max(...best) <= 0.4501 && best.reduce((a, b) => a + b, 0) / best.length > 0.28, "racing: there is a real favourite, never a certainty");
}
