/** Craps odds, by playing the table's own engine through all 36 rolls of the dice. */
import { BETS, CrapsTable, ODDS_RULES, POINTS, makeRoll } from "../craps.js";

const PIPS = [1, 2, 3, 4, 5, 6];
const ROLLS = PIPS.flatMap((a) => PIPS.map((b) => makeRoll(a, b)));
const memo = new Map();

/** A size that pays whole chips and takes an exact 5%. */
function cleanStake(id) {
  const { kind, number } = BETS[id];
  if (kind === "buy") return 100;
  if (kind === "lay") return { 4: 200, 5: 150, 6: 120, 8: 120, 9: 150, 10: 200 }[number];
  return 60;
}

/**
 * Every way a bet can be decided, as [chance, profit per chip]. Rolls that leave
 * it alone are divided out, so a place bet is judged on the roll that ends it.
 */
export function decisions(id, point = null, backing = {}) {
  const key = `${id}|${point}|${JSON.stringify(backing)}`;
  if (memo.has(key)) return memo.get(key);
  const stake = cleanStake(id);
  const out = [];
  let waiting = 0;
  for (const roll of ROLLS) {
    const table = new CrapsTable({ point, bets: { ...backing, [id]: stake } });
    const event = table.settle(roll).events.find((e) => e.id === id);
    if (event?.to) out.push(...decisions(event.to, table.point).map(([p, net]) => [p / 36, net]));
    else if (event) out.push([1 / 36, event.profit / stake]);
    else if (BETS[id].kind === "line" && table.point !== point) out.push(...decisions(id, table.point).map(([p, net]) => [p / 36, net]));
    else waiting += 1 / 36;
  }
  const result = out.map(([p, net]) => [p / (1 - waiting), net]);
  memo.set(key, result);
  return result;
}

const mean = (list, value) => list.reduce((sum, [p, net]) => sum + p * value(net), 0);

/** The point a bet needs on the felt before it can be judged. */
const openPoint = (id) => {
  const { kind, number } = BETS[id];
  if (kind === "come") return 6;
  if (kind === "odds") return number ?? 6;
  return ["place", "buy", "lay"].includes(kind) ? (number === 6 ? 8 : 6) : null;
};

/** Chance of winning, house edge and spread of one chip on a bet. */
export function betOdds(id, point = openPoint(id)) {
  const { flat } = BETS[id];
  const list = decisions(id, point, flat ? { [flat]: 60 } : {});
  const edge = -mean(list, (net) => net);
  return { chance: mean(list, (net) => (net > 0 ? 1 : 0)), edge, sd: Math.sqrt(mean(list, (net) => (net + edge) ** 2)) };
}

export function paysText(id) {
  const bet = BETS[id];
  if (id === "field") return "1 to 1, 2 to 1 on 2, 3 to 1 on 12";
  if (id === "horn") return "30 to 1 or 15 to 1 on a quarter";
  if (id === "c_and_e") return "7 to 1 or 15 to 1 on half";
  if (bet.totals) return `${Object.values(bet.totals)[0]} to 1`;
  if (bet.kind === "odds") return bet.lay ? "1 to 2, 2 to 3 or 5 to 6" : "2 to 1, 3 to 2 or 6 to 5";
  return `${bet.pays[0]} to ${bet.pays[1]}${bet.kind === "buy" || bet.kind === "lay" ? ", less 5%" : ""}`;
}

/** Edge on everything staked when the pass line is always backed with full odds. */
export function backedLineEdge(oddsRule) {
  const lineLoss = betOdds("pass").edge;
  const averageOdds = POINTS.reduce((sum, n) => sum + (ROLLS.filter((r) => r.total === n).length / 36) * ODDS_RULES[oddsRule][n], 0);
  return lineLoss / (1 + averageOdds);
}

const ROWS = [
  ["pass", "Pass line or come"], ["dont", "Don't pass or don't come"],
  ["place_6", "Place 6 or 8"], ["place_5", "Place 5 or 9"], ["place_4", "Place 4 or 10"],
  ["buy_4", "Buy 4 or 10"], ["lay_4", "Lay 4 or 10"],
  ["field", "Field"], ["hard_6", "Hard 6 or 8"], ["hard_4", "Hard 4 or 10"],
  ["any_craps", "Any craps"], ["yo", "Yo eleven or ace deuce"], ["c_and_e", "Craps and eleven"],
  ["horn", "Horn"], ["aces", "Aces or boxcars"], ["any_seven", "Any seven"],
];

const sentence = (text) => `Wins on ${text}`;

export function report({ oddsRule = "3-4-5x" } = {}) {
  const rows = ROWS.map(([id, bet]) => ({
    bet, pays: paysText(id), ...betOdds(id), note: ["pass", "dont", "place_6"].includes(id) ? sentence(BETS[id].wins) : undefined,
  }));
  rows.splice(2, 0,
    { bet: "Odds behind the line", pays: paysText("pass_odds"), chance: null, edge: betOdds("pass_odds").edge, note: "Paid at the true chance. The only free bet in the house" },
    { bet: `Pass line with full ${oddsRule} odds`, pays: "Line and odds together", chance: null, edge: backedLineEdge(oddsRule) });
  return {
    title: "Craps odds",
    lead: "The best bets are the plainest: the line, backed with as much odds as you can afford. The middle of the table is where the money goes.",
    rows,
    method: "Each bet is played through all 36 rolls by the same engine that runs the table, until the roll that decides it.",
  };
}

export function sampler() {
  const { edge, sd } = betOdds("pass");
  return {
    bet: "Pass line, one chip a decision", edge, sd,
    draw: (random) => {
      const table = new CrapsTable({ bets: { pass: 1 } });
      const pip = () => 1 + Math.floor(random() * 6);
      for (;;) {
        const { events, net } = table.settle(makeRoll(pip(), pip()));
        if (events.length) return net;
      }
    },
  };
}
