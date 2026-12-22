/** Counts every digit draw and Mega match, and reads thousands of printed scratch tickets back. */
import {
  JACKPOT, PRINT_RUN, SCRATCH_PRIZES, TICKET_ORDER, TICKET_TYPES, playsFor, readScratchTicket, resolveScratcher, scaledTicketPrice, scoreDigits, scratchPrize,
} from "../../docs/js/lottery.js";
import { megaChance, prizeTable, sampler, ticketFigures } from "../../docs/js/odds/lottery.js";
import { TIER_ORDER } from "../../docs/js/stakes.js";

const digitsOf = (n, size) => String(n).padStart(size, "0").split("").map(Number);
const near = (a, b, tolerance = 1e-9) => Math.abs(a - b) < tolerance;

export default async function check(check) {
  const inBand = (rtp) => rtp >= 0.6 && rtp <= 0.75;

  for (const [ticketId, picks] of [["pick3", ["123", "112", "111"]], ["pick4", ["1234", "1123", "1122", "1112", "1111"]]]) {
    const size = TICKET_TYPES[ticketId].digits;
    const draws = Array.from({ length: 10 ** size }, (_, n) => digitsOf(n, size));
    let ok = true;
    for (const text of picks) {
      const digits = [...text].map(Number);
      for (const { id: play } of playsFor(digits)) {
        const paid = draws.reduce((sum, draw) => sum + scoreDigits(digits, draw, 2, { ticketId, play }).win, 0) / (2 * draws.length);
        ok &&= inBand(paid) && near(paid, ticketFigures(ticketId, { digits, play }).rtp);
      }
    }
    check(ok, `lottery: ${ticketId} returns 60% to 75% on every pattern and play, counted over all ${draws.length.toLocaleString("en-US")} draws`);
  }

  let total = 0;
  for (let m = 0; m <= 5; m += 1) total += megaChance(m, true) + megaChance(m, false);
  check(near(total, 1), "lottery: Mega match chances add up to one");
  check(Math.round(1 / megaChance(5, true)) === 302_575_350, "lottery: the jackpot is 1 in 302,575,350");
  for (const jackpot of [JACKPOT.start, JACKPOT.cap]) {
    const { rtp } = ticketFigures("mega", { jackpot });
    check(inBand(rtp), `lottery: Mega returns ${(rtp * 100).toFixed(1)}% with the jackpot at ${(jackpot / 1e6).toFixed(0)} million`);
  }

  for (const [ticketId, rows] of Object.entries(SCRATCH_PRIZES)) {
    const { rtp } = ticketFigures(ticketId);
    let paid = 0;
    for (let roll = 0; roll < PRINT_RUN; roll += 1) paid += scratchPrize(rows, roll);
    let honest = true;
    for (let i = 0; i < 4_000; i += 1) {
      const ticket = resolveScratcher(ticketId, { price: 20 });
      honest &&= readScratchTicket(ticket.layout) * 20 === ticket.win;
    }
    check(inBand(rtp) && near(paid / PRINT_RUN, rtp), `lottery: ${ticketId} returns ${(rtp * 100).toFixed(1)}% over its whole print run`);
    check(honest, `lottery: 4,000 printed ${ticketId} tickets each show exactly the prize they pay`);
  }

  const flat = TICKET_ORDER.every((ticketId) => TIER_ORDER.every((tier) => {
    const price = scaledTicketPrice(TICKET_TYPES[ticketId].price, tier);
    const rows = prizeTable(ticketId, { price });
    return rows.every((r) => Number.isInteger(r.prize)) && near(ticketFigures(ticketId, { price }).rtp, ticketFigures(ticketId).rtp);
  }));
  check(flat, "lottery: no stake tier changes the return of any ticket");

  const { edge, draw } = sampler();
  let sum = 0;
  for (let i = 0; i < PRINT_RUN; i += 1) sum += draw(() => (i + 0.5) / PRINT_RUN);
  check(near(-sum / PRINT_RUN, edge, 1e-6), "lottery: the bankroll sampler averages the stated edge");
}
