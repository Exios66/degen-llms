/**
 * Lottery products: digit draws, the Mega draw and scratch tickets.
 * Prizes are always worked out from the price charged, so a stake tier changes
 * the size of a ticket and never its return. Mirrored in mandalay_bay/lottery.py.
 */
import { secureRandomInt } from "./secure-random.js";
import { getTierPayoutBoost } from "./stakes.js";

/**
 * Pay out the ticket that was just played: the one place lottery prizes are
 * credited. Runs as soon as the draw is decided, before anything is animated,
 * and again on teardown, where it finds nothing left to do.
 */
export function settlePendingLottery(session, state) {
  const pending = state?.pendingOutcome;
  if (!pending) return null;
  const { result, price } = pending;
  state.pendingOutcome = null;
  state.tickets = (state.tickets ?? 0) + 1;
  state.sessionNet = (state.sessionNet ?? 0) + result.win - price;
  if (result.win > 0) session.wallet.credit(result.win, "lottery", result.reason);
  state.lastResult = result;
  return result;
}

export const MEGA_BALLS = 5;
export const MEGA_BALL_MAX = 70;
export const MEGA_POWERBALL_MAX = 25;

/** Fixed Mega prizes for 5 chips, keyed "lucky numbers:Megaball". "5:1" is the jackpot. */
export const MEGA_PRIZES = {
  "5:0": 3_000_000,
  "4:1": 200_000,
  "4:0": 10_000,
  "3:1": 3_000,
  "3:0": 100,
  "2:1": 100,
  "2:0": 5,
  "1:1": 10,
  "0:1": 10,
};
/** The jackpot on a 5-chip ticket. It grows a little every draw and stops at the cap. */
export const JACKPOT = { pool: "lottery_mega", start: 400_000_000, cap: 580_000_000, growMin: 1_000_000, growMax: 7_000_000, resetOneIn: 40 };

/** What a digit game pays per chip, by how it is played and how many orders a box covers. */
const STRAIGHT = { 3: 700, 4: 7000 };
const BOX = { 3: { 6: 116, 3: 232 }, 4: { 24: 290, 12: 580, 6: 1160, 4: 1740 } };

export const PLAYS = [
  { id: "straight", label: "Straight", text: "Exact order" },
  { id: "box", label: "Box", text: "Any order" },
  { id: "split", label: "Straight and box", text: "Half on each" },
];

const pick = (id, name, digits, price) => ({ id, name, price, kind: "pick", digits, description: `Pick ${digits} digits, play them straight or boxed. Up to ${STRAIGHT[digits].toLocaleString("en-US")} for 1.` });
const mega = (id, name, price, prizeMult) => ({
  id, name, price, kind: "mega", balls: MEGA_BALLS, ballMax: MEGA_BALL_MAX, megaMax: MEGA_POWERBALL_MAX, prizeMult,
  description: prizeMult === 1 ? "Five numbers from 70 and a Megaball from 25." : `The same Mega draw at ${prizeMult} times the price and the prizes.`,
});
const scratch = (id, name, price, game, description) => ({ id, name, price, kind: "scratch", game, description });

export const TICKET_TYPES = {
  pick3: pick("pick3", "Strip Pick 3", 3, 2),
  pick4: pick("pick4", "Neon Pick 4", 4, 2),
  pick3_high: pick("pick3_high", "High Limit Pick 3", 3, 25),
  pick4_high: pick("pick4_high", "High Limit Pick 4", 4, 25),
  mega: mega("mega", "Mandalay Mega", 5, 1),
  mega_high: mega("mega_high", "High Limit Mega", 50, 10),
  mega_salon: mega("mega_salon", "Salon Mega", 500, 100),
  scratch_gold: scratch("scratch_gold", "Gold Rush", 5, "match3", "Find three matching amounts and win that amount."),
  scratch_wild: scratch("scratch_wild", "Wild Cards", 10, "beat", "Beat the house card in any hand and win that hand's prize."),
  scratch_platinum: scratch("scratch_platinum", "Platinum Skyline", 50, "numbers", "Match a winning number and win the amount under yours."),
  scratch_diamond: scratch("scratch_diamond", "Diamond Vault", 250, "bonus", "Match a vault number, then multiply by the bonus spot."),
};

export const TICKET_ORDER = [
  "pick3", "pick4", "mega", "scratch_gold", "scratch_wild", "pick3_high", "pick4_high", "mega_high",
  "scratch_platinum", "mega_salon", "scratch_diamond",
];

export function scaledTicketPrice(basePrice, tierId = null) {
  return Math.max(1, Math.round(basePrice * (tierId ? getTierPayoutBoost(tierId) : 1)));
}

export const ticketKind = (ticketId) => TICKET_TYPES[ticketId]?.kind ?? "pick";

/* ── Digit draws ───────────────────────────────────────────────────────── */

export const drawDigits = (n) => Array.from({ length: n }, () => secureRandomInt(0, 9));
export const quickPickDigits = drawDigits;

/** How many different orders a set of digits can come out in. */
export function boxWays(digits) {
  const factorial = (n) => (n < 2 ? 1 : n * factorial(n - 1));
  const counts = digits.reduce((m, d) => m.set(d, (m.get(d) ?? 0) + 1), new Map());
  return [...counts.values()].reduce((ways, c) => ways / factorial(c), factorial(digits.length));
}

/** Digits that are all the same have only one order, so they can only be played straight. */
export const playsFor = (digits) => (boxWays(digits) > 1 ? PLAYS : PLAYS.slice(0, 1));

/** For-one payouts of a set of digits under a play: { straight, box }. */
export function digitPays(digits, play = "straight") {
  const ways = boxWays(digits);
  const straight = STRAIGHT[digits.length];
  const box = BOX[digits.length]?.[ways] ?? 0;
  if (play === "box" && box) return { straight: box, box };
  if (play === "split" && box) return { straight: (straight + box) / 2, box: box / 2 };
  return { straight, box: 0 };
}

export function scoreDigits(picks, draw, price, { ticketId, play = "straight" }) {
  const { name } = TICKET_TYPES[ticketId];
  const complete = picks.length === draw.length;
  const exact = complete && picks.every((d, i) => d === draw[i]);
  const anyOrder = complete && [...picks].sort().join() === [...draw].sort().join();
  const pays = complete ? digitPays(picks, play) : { straight: 0, box: 0 };
  const win = price * (exact ? pays.straight : anyOrder ? pays.box : 0);
  const shown = draw.join(" ");
  const reason = win
    ? `${name}: ${shown} ${exact && play !== "box" ? "in order" : "in any order"} pays $${win.toLocaleString("en-US")}`
    : `${name}: drew ${shown}`;
  return { ticketId, name, price, play, playerPicks: picks, draw, win, reason };
}

export function resolvePick3(picks, price = 2, { ticketId = "pick3", play = "straight" } = {}) {
  return scoreDigits(picks, drawDigits(3), price, { ticketId, play });
}

export function resolvePick4(picks, price = 2, { ticketId = "pick4", play = "straight" } = {}) {
  return scoreDigits(picks, drawDigits(4), price, { ticketId, play });
}

/* ── Mega ──────────────────────────────────────────────────────────────── */

export function drawMega(ballMax = MEGA_BALL_MAX, megaMax = MEGA_POWERBALL_MAX, balls = MEGA_BALLS) {
  const chosen = [];
  while (chosen.length < balls) {
    const n = secureRandomInt(1, ballMax);
    if (!chosen.includes(n)) chosen.push(n);
  }
  return { balls: chosen, mega: secureRandomInt(1, megaMax) };
}

export function quickPickMega() {
  const { balls, mega: ball } = drawMega();
  return { balls: balls.sort((a, b) => a - b), mega: ball };
}

export function validateMegaPicks(balls, powerball, { ballMax = MEGA_BALL_MAX, megaMax = MEGA_POWERBALL_MAX, count = MEGA_BALLS } = {}) {
  if (!Array.isArray(balls) || balls.length !== count || new Set(balls).size !== count) {
    return `Pick ${count} different numbers from 1 to ${ballMax}.`;
  }
  if (balls.some((b) => !Number.isInteger(b) || b < 1 || b > ballMax)) return `Numbers run from 1 to ${ballMax}.`;
  if (!Number.isInteger(powerball) || powerball < 1 || powerball > megaMax) return `Pick a Megaball from 1 to ${megaMax}.`;
  return null;
}

/** Prize for a match on a ticket of this type at this price. */
export function megaPrize(ticketId, price, matched, megaHit, jackpot = JACKPOT.start) {
  const { price: base, prizeMult } = TICKET_TYPES[ticketId];
  const table = matched === MEGA_BALLS && megaHit ? jackpot : MEGA_PRIZES[`${matched}:${megaHit ? 1 : 0}`] ?? 0;
  return Math.round((table * prizeMult * price) / base);
}

export function scoreMega(balls, ball, draw, price, { ticketId, jackpot = JACKPOT.start }) {
  const { name } = TICKET_TYPES[ticketId];
  const matched = [...new Set(balls)].filter((b) => draw.balls.includes(b)).length;
  const megaHit = ball === draw.mega;
  const win = megaPrize(ticketId, price, matched, megaHit, jackpot);
  const hit = `${matched} of 5${megaHit ? " and the Megaball" : ""}`;
  return {
    ticketId, name, price, matched, megaHit, win, jackpot: matched === MEGA_BALLS && megaHit,
    playerPicks: [...balls, ball], draw: [...draw.balls, draw.mega],
    reason: win ? `${name}: ${hit} pays $${win.toLocaleString("en-US")}` : `${name}: matched ${hit}`,
  };
}

export function resolveMega(balls, ball, price = 5, { ticketId = "mega", jackpot = JACKPOT.start } = {}) {
  return scoreMega(balls, ball, drawMega(), price, { ticketId, jackpot });
}

/** One draw played on up to five lines of the same slip. Each line is scored on its own. */
export function playLines(ticketId, lines, linePrice, { jackpot = JACKPOT.start } = {}) {
  const { kind, digits, name } = TICKET_TYPES[ticketId];
  const draw = kind === "mega" ? drawMega() : drawDigits(digits);
  const scored = lines.map((line) => (kind === "mega"
    ? scoreMega(line.balls, line.mega, draw, linePrice, { ticketId, jackpot })
    : scoreDigits(line.digits, draw, linePrice, { ticketId, play: line.play })));
  const win = scored.reduce((sum, line) => sum + line.win, 0);
  return {
    ticketId, name, price: linePrice * lines.length, win, lines: scored, draw: scored[0].draw,
    jackpot: scored.some((line) => line.jackpot),
    reason: win ? `${name} pays $${win.toLocaleString("en-US")}` : `${name}: no prize`,
  };
}

export const MAX_LINES = 5;

export function currentJackpot(session) {
  const saved = session.progressivePools?.[JACKPOT.pool];
  return Number.isSafeInteger(saved) ? Math.min(JACKPOT.cap, Math.max(JACKPOT.start, saved)) : JACKPOT.start;
}

/** After a draw the jackpot grows, unless it was won here or by one of the ticket holders elsewhere. */
export function rollJackpot(session, won) {
  session.progressivePools ??= {};
  const next = won || secureRandomInt(1, JACKPOT.resetOneIn) === 1
    ? JACKPOT.start
    : Math.min(JACKPOT.cap, currentJackpot(session) + secureRandomInt(JACKPOT.growMin, JACKPOT.growMax));
  session.progressivePools[JACKPOT.pool] = next;
  return next;
}

/* ── Scratch tickets ───────────────────────────────────────────────────── */

/** Every scratch game is printed in runs of a million tickets. */
export const PRINT_RUN = 1_000_000;

/** [tickets in the run, prize as a multiple of the price], for each game. */
export const SCRATCH_PRIZES = {
  scratch_gold: [[15, 2000], [80, 400], [500, 100], [3_500, 20], [10_000, 10], [20_000, 4], [74_000, 2], [130_000, 1]],
  scratch_wild: [[8, 2500], [50, 500], [350, 100], [2_800, 25], [8_000, 10], [18_000, 5], [30_000, 3], [70_000, 2], [120_000, 1]],
  scratch_platinum: [[12, 2000], [36, 1000], [180, 200], [900, 50], [3_500, 20], [10_500, 10], [31_000, 4], [80_000, 2], [110_000, 1]],
  scratch_diamond: [[16, 2000], [95, 400], [700, 80], [4_000, 20], [11_000, 10], [37_000, 4], [85_000, 2], [106_000, 1]],
};

/** Share of the sales of a scratch game that comes back as prizes. */
export const scratchReturn = (ticketId) => SCRATCH_PRIZES[ticketId].reduce((sum, [count, multiple]) => sum + count * multiple, 0) / PRINT_RUN;

/** Prize for a roll against [weight, prize] rows. What the rows do not cover loses. */
export function scratchPrize(rows, roll = secureRandomInt(0, PRINT_RUN - 1)) {
  let upTo = 0;
  for (const [weight, prize] of rows) {
    upTo += weight;
    if (roll < upTo) return prize;
  }
  return 0;
}

const oneOf = (list) => list[secureRandomInt(0, list.length - 1)];

function shuffled(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = secureRandomInt(0, i);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function distinct(count, max, avoid = []) {
  const out = [];
  while (out.length < count) {
    const n = secureRandomInt(1, max);
    if (!out.includes(n) && !avoid.includes(n)) out.push(n);
  }
  return out;
}

/** What is printed under the foil. It always agrees with the prize already drawn. */
const LAYOUTS = {
  /** Nine amounts: a winner shows its prize three times, nothing else more than twice. */
  match3(multiple, amounts) {
    const pool = shuffled(amounts.filter((a) => a !== multiple).flatMap((a) => [a, a]));
    return { cells: shuffled([...(multiple ? [multiple, multiple, multiple] : []), ...pool].slice(0, 9)) };
  },
  /** Four hands of one card each; at most one beats the house. Cards run 2 to 14 (ace). */
  beat(multiple, amounts) {
    const winner = multiple ? secureRandomInt(0, 3) : -1;
    return {
      hands: Array.from({ length: 4 }, (_, i) => {
        const [low, high] = distinct(2, 13).sort((a, b) => a - b).map((n) => n + 1);
        const wins = i === winner;
        const suit = () => oneOf(["spades", "hearts", "diamonds", "clubs"]);
        return { house: { rank: wins ? low : high, suit: suit() }, yours: { rank: wins ? high : low, suit: suit() }, amount: wins ? multiple : oneOf(amounts) };
      }),
    };
  },
  /** Winning numbers to match, ten of your own with an amount under each. */
  numbers(multiple, amounts, { winners = 2, spots = 10 } = {}) {
    const winning = distinct(winners, 40);
    const yours = distinct(spots, 40, winning).map((n) => ({ n, amount: oneOf(amounts) }));
    if (multiple) yours[secureRandomInt(0, spots - 1)] = { n: oneOf(winning), amount: multiple };
    return { winning, yours };
  },
  /** The same with a bonus spot that multiplies the amount matched. */
  bonus(multiple, amounts) {
    const bonus = oneOf([1, 1, 1, 2, 2, 5, 10].filter((b) => !multiple || amounts.includes(multiple / b)));
    return { ...LAYOUTS.numbers(multiple && multiple / bonus, amounts, { winners: 3, spots: 8 }), bonus };
  },
};

/** Read a scratched ticket the way a clerk would: the multiple of the price it shows. */
export function readScratchTicket({ cells, hands, winning, yours, bonus = 1 }) {
  if (cells) return cells.find((a) => cells.filter((b) => b === a).length === 3) ?? 0;
  if (hands) return hands.filter((h) => h.yours.rank > h.house.rank).reduce((sum, h) => sum + h.amount, 0);
  return yours.filter((spot) => winning.includes(spot.n)).reduce((sum, spot) => sum + spot.amount, 0) * bonus;
}

export function resolveScratcher(ticketId, { tierId = null, price = null } = {}) {
  const { name, price: base, game } = TICKET_TYPES[ticketId];
  const charged = price ?? scaledTicketPrice(base, tierId);
  const rows = SCRATCH_PRIZES[ticketId];
  const multiple = scratchPrize(rows);
  const win = multiple * charged;
  return {
    ticketId, name, price: charged, playerPicks: [], draw: [], win,
    layout: LAYOUTS[game](multiple, rows.map(([, m]) => m)),
    reason: win ? `${name} pays $${win.toLocaleString("en-US")}` : `${name}: no prize`,
  };
}
