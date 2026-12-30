/** Holds the craps card to exact fractions, then plays the engine roll by roll. */
import { BETS, CrapsTable, makeRoll } from "../../docs/js/craps.js";
import { backedLineEdge, betOdds, report, sampler } from "../../docs/js/odds/craps.js";
import { seeded } from "../../docs/js/gfx/hash.js";

const near = (a, b) => Math.abs(a - b) < 1e-9;

/** House edge per decision, as known from the arithmetic of two dice. */
const EXACT = {
  pass: 7 / 495, come: 7 / 495, dont: 3 / 220, dont_come: 3 / 220, pass_odds: 0, dont_odds: 0,
  field: 1 / 36, any_seven: 1 / 6, any_craps: 1 / 9, aces: 5 / 36, boxcars: 5 / 36, ace_deuce: 1 / 9, yo: 1 / 9, horn: 1 / 8, c_and_e: 1 / 9,
  hard_4: 1 / 9, hard_6: 1 / 11, hard_8: 1 / 11, hard_10: 1 / 9,
  place_4: 1 / 15, place_5: 1 / 25, place_6: 1 / 66, place_8: 1 / 66, place_9: 1 / 25, place_10: 1 / 15,
  buy_4: 1 / 60, buy_5: 1 / 50, buy_6: 1 / 44, lay_4: 1 / 60, lay_5: 1 / 50, lay_6: 1 / 44,
};

/** Bets kept up for a whole seeded sitting, with what each should cost per decision. */
function playAll(rolls) {
  const random = seeded(3645);
  const pip = () => 1 + Math.floor(random() * 6);
  const tally = {};
  const table = new CrapsTable();
  for (let i = 0; i < rolls; i += 1) {
    for (const id of Object.keys(EXACT)) {
      if (table.bets[id] || table.closed(id)) continue;
      table.add(id, table.suggest(id, 60, { minBet: 60 }));
    }
    for (const { id, stake, profit, result } of table.settle(makeRoll(pip(), pip())).events) {
      if (result === "return") continue;
      const flat = id.replace(/^(come|dont_come)_\d+$/, "$1");
      if (!(flat in EXACT) || result === "move") continue;
      const row = (tally[flat] ??= { n: 0, sum: 0, squares: 0 });
      row.n += 1;
      row.sum += profit / stake;
      row.squares += (profit / stake) ** 2;
    }
  }
  return tally;
}

export default async function (check) {
  const wrong = Object.entries(EXACT).filter(([id, edge]) => !near(betOdds(id).edge, edge)).map(([id]) => id);
  check(wrong.length === 0, `craps: every bet's edge matches the exact fraction${wrong.length ? ` (not ${wrong})` : ""}`);
  check(near(betOdds("pass").chance, 244 / 495) && near(betOdds("dont").chance, 949 / 1980), "craps: pass wins 244 in 495, don't pass 949 in 1,980");
  check(near(backedLineEdge("3-4-5x"), 7 / 495 / (1 + 25 / 9)), "craps: full 3-4-5x odds bring the line to 0.37% of all action");
  check(report().rows.length === 18 && report().rows.every((r) => r.pays && r.edge != null), "craps: the card covers the layout");

  const tally = playAll(400_000);
  // Come bets are counted when they are decided; craps and naturals in the box count too.
  const off = Object.entries(tally).filter(([id, { n, sum, squares }]) => {
    const mean = sum / n;
    return Math.abs(mean + EXACT[id]) > 4.5 * Math.sqrt((squares / n - mean ** 2) / n);
  }).map(([id]) => id);
  check(Object.keys(tally).length === Object.keys(EXACT).length && off.length === 0, `craps: 400,000 played rolls agree with the card${off.length ? ` (not ${off})` : ""}`);
  check(Object.values(BETS).every((bet) => bet.label && bet.wins), "craps: every bet says how it wins");

  const { draw, edge, sd } = sampler();
  const random = seeded(11);
  let sum = 0;
  for (let i = 0; i < 200_000; i += 1) sum += draw(random);
  check(Math.abs(sum / 200_000 + edge) < (4 * sd) / Math.sqrt(200_000), "craps: the sampler lands on the pass line edge");
}
