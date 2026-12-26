/**
 * The tote: one probability model for every finishing-order bet at the track and
 * in the arena, the prices it implies, and how a ticket is paid.
 *
 * Runners have strengths. The winner is drawn in proportion to strength, then the
 * runner-up from whoever is left, and so on (Harville's model). Races are run and
 * bets are priced from that same rule. Mirrored in mandalay_bay/racing_tote.py.
 *
 * Prices are quoted the way a track quotes them: cents returned on a $2 ticket,
 * stake included, rounded down to the dime.
 */
import { secureRandom, secureRandomInt } from "./secure-random.js";

/** The house's share of each pool. */
export const TAKEOUT = { win: 0.16, place: 0.16, show: 0.16, clear: 0.16, exacta: 0.18, quinella: 0.18, trifecta: 0.19 };
export const BET_LABELS = { win: "Win", place: "Place", show: "Show", clear: "Clear round", exacta: "Exacta", quinella: "Quinella", trifecta: "Trifecta" };
export const BET_RULES = {
  win: "finishes first",
  place: "finishes first or second",
  show: "finishes in the first three",
  clear: "jumps a clear first round",
  exacta: "first and second, in order",
  quinella: "first and second, either order",
  trifecta: "first, second and third, in order",
};
/** How many runners each bet names. */
export const PICKS = { win: 1, place: 1, show: 1, clear: 1, exacta: 2, quinella: 2, trifecta: 3 };

const MIN_PAYOFF = 210;
/** No ticket is ever worth more than this share of its price, whatever the crowd does. */
const BEST_VALUE = 0.95;

/** Fair shuffle, in place. */
export function shuffle(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = secureRandomInt(0, i);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/** Exact chances for a field, from its strengths. Runners are indexed from 0. */
export function harville(strengths) {
  const total = strengths.reduce((a, b) => a + b, 0);
  const p = strengths.map((s) => s / total);
  const n = p.length;
  const exacta = (i, j) => (i === j ? 0 : (p[i] * p[j]) / (1 - p[i]));
  const trifecta = (i, j, k) => (i === j || i === k || j === k ? 0 : (exacta(i, j) * p[k]) / (1 - p[i] - p[j]));
  const second = p.map((_, i) => p.reduce((sum, _q, j) => sum + exacta(j, i), 0));
  const third = p.map((_, i) => {
    let sum = 0;
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) sum += trifecta(a, b, i);
    return sum;
  });
  return {
    win: p,
    place: p.map((v, i) => v + second[i]),
    show: p.map((v, i) => v + second[i] + third[i]),
    exacta,
    trifecta,
  };
}

/** Chance that a bet on `picks` (indexes) wins, given a `harville`-shaped model. */
export function betChance(model, betType, picks) {
  if (betType === "exacta") return model.exacta(picks[0], picks[1]);
  if (betType === "quinella") return model.exacta(picks[0], picks[1]) + model.exacta(picks[1], picks[0]);
  if (betType === "trifecta") return model.trifecta(...picks);
  return model[betType][picks[0]];
}

/**
 * Cents back on $2. `crowd` is what the pool thinks the chance is and sets the
 * price; `truth` only caps it, so a misjudged pool never hands out free money.
 */
export function payoffPer2(betType, crowd, truth = crowd) {
  const share = Math.min((1 - TAKEOUT[betType]) / crowd, BEST_VALUE / truth);
  return Math.max(MIN_PAYOFF, Math.floor(share * 20 + 1e-9) * 10);
}

/** Whole chips back on a winning ticket. */
export const ticketReturn = (amount, per2) => Math.floor((amount * per2 + 100) / 200);

/**
 * How the money goes on. The public leans a little towards longshots, and each
 * runner is over- or under-bet by up to three percent.
 */
export function crowdStrengths(strengths, random = secureRandom) {
  return strengths.map((s) => s ** 0.98 * (0.97 + 0.06 * random()));
}

/** Class limits: nobody enters a field where one runner would win more than 45% of the time. */
export function capFavourite(strengths) {
  const total = strengths.reduce((a, b) => a + b, 0);
  const top = strengths.indexOf(Math.max(...strengths));
  const limit = ((total - strengths[top]) * 0.45) / 0.55;
  return strengths.map((s, i) => (i === top ? Math.min(s, limit) : s));
}

/** Draw a finishing order. Returns indexes into `strengths`. */
export function drawOrder(strengths, random = secureRandom) {
  const left = strengths.map((strength, index) => ({ strength, index }));
  const order = [];
  while (left.length) {
    let roll = random() * left.reduce((sum, r) => sum + r.strength, 0);
    let at = left.findIndex((r) => (roll -= r.strength) < 0);
    if (at < 0) at = left.length - 1;
    order.push(left.splice(at, 1)[0].index);
  }
  return order;
}

const ODDS_STEPS = [[1, 5], [2, 5], [1, 2], [3, 5], [4, 5], [1, 1], [6, 5], [7, 5], [3, 2], [8, 5], [9, 5], [2, 1], [5, 2], [3, 1], [7, 2], [4, 1], [9, 2], [5, 1], [6, 1], [7, 1], [8, 1], [9, 1], [10, 1], [12, 1], [15, 1], [20, 1], [25, 1], [30, 1], [40, 1], [50, 1], [60, 1], [80, 1], [99, 1]];

/** Track odds nearest to a win payoff: 700 cents on $2 is "5-2". */
export function trackOdds(per2) {
  const profit = Math.max(0.01, per2 / 200 - 1);
  const miss = ([a, b]) => Math.abs(Math.log(a / b / profit));
  const [a, b] = ODDS_STEPS.reduce((best, step) => (miss(step) < miss(best) ? step : best));
  return b === 1 && a === 1 ? "Even" : `${a}-${b}`;
}

/** "$7.40" */
export const payoffText = (per2) => `$${(per2 / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Does a ticket on these entry numbers win for this finishing order? */
export function ticketWins(betType, picks, order) {
  const [a, b, c] = picks;
  if (betType === "win") return order[0] === a;
  if (betType === "exacta") return order[0] === a && order[1] === b;
  if (betType === "quinella") return a !== b && order.slice(0, 2).includes(a) && order.slice(0, 2).includes(b);
  if (betType === "trifecta") return order[0] === a && order[1] === b && order[2] === c;
  const place = order.indexOf(a) + 1;
  return place > 0 && place <= { place: 2, show: 3 }[betType];
}

export const ORDINALS = ["", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th"];

export function ticketName({ betType, picks }) {
  return `${BET_LABELS[betType]} ${picks.join(betType === "quinella" ? " and " : "-")}`;
}

/** Settle one ticket. `won` is decided by the caller for bets that are not about order. */
export function settleSlip(slip, order, won = ticketWins(slip.betType, slip.picks, order)) {
  const payout = won ? ticketReturn(slip.amount, slip.per2) : 0;
  const place = order.indexOf(slip.picks[0]) + 1;
  const reason = slip.picks.length === 1
    ? `${ticketName(slip)}, finished ${place ? ORDINALS[place] : "nowhere"}`
    : `${ticketName(slip)}, result ${order.slice(0, slip.picks.length).join("-")}`;
  return { won, payout, net: payout - slip.amount, reason };
}

/** The official payoffs once the order is known: what $2 returned on each pool. */
export function officialPayoffs(price, order, betTypes) {
  const rows = [];
  if (betTypes.includes("win")) {
    order.slice(0, 3).forEach((number, i) => rows.push({
      number,
      win: i < 1 ? price("win", [number]) : null,
      place: i < 2 ? price("place", [number]) : null,
      show: price("show", [number]),
    }));
  }
  const exotics = ["exacta", "quinella", "trifecta"].filter((t) => betTypes.includes(t))
    .map((betType) => ({ betType, picks: order.slice(0, PICKS[betType]), per2: price(betType, order.slice(0, PICKS[betType])) }));
  return { rows, exotics };
}
