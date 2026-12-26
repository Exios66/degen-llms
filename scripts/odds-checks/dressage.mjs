/** Rides whole dressage classes and compares tickets, scores and sheets with the report. */
import { DRESSAGE_BETS, dressageMarket, generateDressage, settleDressageTicket, simulateDressage } from "../../docs/js/equestrian.js";
import { averageBet, stack, tickets } from "../../docs/js/racing-odds.js";
import { report } from "../../docs/js/odds/dressage.js";
import { checkEvent } from "./lib/horse-events.mjs";

export default async function (check) {
  checkEvent(check, {
    game: "dressage", bets: DRESSAGE_BETS, report: report(), races: 12_000, edges: { win: 0.16, place: 0.16, show: 0.16, exacta: 0.18, quinella: 0.18 },
    stack: stack(60, generateDressage, dressageMarket), averageBet, tickets,
    play: simulateDressage, settle: settleDressageTicket,
  });
  const cards = stack(300, generateDressage, dressageMarket).map(({ card }) => { simulateDressage(card); return card; });
  check(cards.every((c) => c.results.every((n, i) => !i || c.scores[c.results[i - 1]].percent > c.scores[n].percent)), "dressage: the scores put the class in its finishing order");
  check(cards.every((c) => Object.values(c.scores).every((s) => Math.abs((s.marks.flat().reduce((a, b) => a + b, 0) / 350) * 100 - s.percent) < 1e-9 && s.marks.flat().every((m) => m >= 4 && m <= 10))), "dressage: the judges' marks add up to the score");
}
