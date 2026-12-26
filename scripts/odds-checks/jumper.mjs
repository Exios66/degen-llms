/** Rides whole jumping classes and compares tickets and clear rounds with the report. */
import { generateJumper, jumperMarket, JUMPER_BETS, settleJumperTicket, simulateJumper } from "../../docs/js/equestrian.js";
import { averageBet, stack, tickets } from "../../docs/js/racing-odds.js";
import { report } from "../../docs/js/odds/jumper.js";
import { checkEvent } from "./lib/horse-events.mjs";

export default async function (check) {
  const cards = stack(40, generateJumper, jumperMarket);
  checkEvent(check, {
    game: "jumping", bets: JUMPER_BETS, report: report(), races: 30_000, edges: { win: 0.17, place: 0.17, show: 0.17, clear: 0.17, exacta: 0.19 },
    stack: cards, averageBet, tickets, play: (card) => structuredClone(simulateJumper(card)), settle: settleJumperTicket,
  });
  const clear = averageBet(cards, "clear").chance;
  check(clear > 0.22 && clear < 0.5, `jumping: ${(clear * 100).toFixed(0)}% of first rounds are clear`);
  const rounds = cards.flatMap(({ card }) => simulateJumper(card));
  check(rounds.every((r) => r.faults === 4 * (r.rails.length + (r.refusal == null ? 0 : 1)) + r.timeFaults), "jumping: four faults a rail or stop, one a second over");
}
