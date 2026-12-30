/** Single-zero roulette: the wheel, every spot on the layout and how a spin settles. */
import { secureRandomInt } from "./secure-random.js";

/** Pockets clockwise from zero, as on a real European wheel. */
export const WHEEL_ORDER = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
  5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];

export const RED_NUMBERS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

const upTo36 = Array.from({ length: 36 }, (_, i) => i + 1);
const range = (from, to) => upTo36.slice(from - 1, to);

/** What each kind of bet pays, to one. */
export const PAYOUTS = {
  straight: 35, split: 17, street: 11, trio: 11, corner: 8, four: 8, line: 5, column: 2, dozen: 2, even: 1,
};

const outside = (kind, label, group, numbers) => ({ kind, label, group, payout: PAYOUTS[group], numbers: new Set(numbers) });

/** The single number, then every bet outside the grid. All but the first lose on zero. */
export const BET_TYPES = [
  { kind: "straight", label: "Single number", group: "straight", payout: PAYOUTS.straight, numbers: null },
  outside("red", "Red", "even", RED_NUMBERS),
  outside("black", "Black", "even", upTo36.filter((n) => !RED_NUMBERS.has(n))),
  outside("odd", "Odd", "even", upTo36.filter((n) => n % 2 === 1)),
  outside("even", "Even", "even", upTo36.filter((n) => n % 2 === 0)),
  outside("low", "1 to 18", "even", range(1, 18)),
  outside("high", "19 to 36", "even", range(19, 36)),
  outside("dozen1", "First dozen", "dozen", range(1, 12)),
  outside("dozen2", "Second dozen", "dozen", range(13, 24)),
  outside("dozen3", "Third dozen", "dozen", range(25, 36)),
  outside("column1", "First column", "column", upTo36.filter((n) => n % 3 === 1)),
  outside("column2", "Second column", "column", upTo36.filter((n) => n % 3 === 2)),
  outside("column3", "Third column", "column", upTo36.filter((n) => n % 3 === 0)),
];

const INSIDE_LABELS = {
  straight: ([n]) => `Number ${n}`,
  split: ([a, b]) => `Split ${a} and ${b}`,
  street: (n) => `Street ${n[0]} to ${n[2]}`,
  trio: (n) => `Trio ${n.join(", ")}`,
  corner: (n) => `Corner ${n.join(", ")}`,
  four: () => "First four, 0 to 3",
  line: (n) => `Six line ${n[0]} to ${n[5]}`,
};

function buildSpots() {
  const spots = new Map();
  const inside = (kind, numbers) => {
    const id = `${kind}:${numbers.join("-")}`;
    spots.set(id, { id, kind, group: kind, label: INSIDE_LABELS[kind](numbers), payout: PAYOUTS[kind], numbers: new Set(numbers), inside: true });
  };
  for (let n = 0; n <= 36; n += 1) inside("straight", [n]);
  for (const n of [1, 2, 3]) inside("split", [0, n]);
  for (const n of upTo36) {
    if (n % 3) inside("split", [n, n + 1]);
    if (n <= 33) inside("split", [n, n + 3]);
  }
  inside("trio", [0, 1, 2]);
  inside("trio", [0, 2, 3]);
  inside("four", [0, 1, 2, 3]);
  for (let n = 1; n <= 34; n += 3) {
    inside("street", [n, n + 1, n + 2]);
    if (n > 31) continue;
    inside("line", [n, n + 1, n + 2, n + 3, n + 4, n + 5]);
    inside("corner", [n, n + 1, n + 3, n + 4]);
    inside("corner", [n + 1, n + 2, n + 4, n + 5]);
  }
  for (const bet of BET_TYPES.slice(1)) spots.set(bet.kind, { id: bet.kind, ...bet, inside: false });
  return spots;
}

/** Every place a chip can go, by id: "straight:17", "split:17-20", "red", "column2" and so on. */
export const SPOTS = buildSpots();

export function spinWheel() {
  return secureRandomInt(0, 36);
}

export function wheelColor(number) {
  if (number === 0) return "green";
  return RED_NUMBERS.has(number) ? "red" : "black";
}

/** Newest-first spin history for the results board. */
export function appendSpinHistory(history, number, { limit = 60 } = {}) {
  return [{ number, color: wheelColor(number) }, ...(history ?? [])].slice(0, limit);
}

/**
 * Settle one bet. `win` is everything handed back, stake included.
 * Under la partage an even-money bet gets half its stake back when zero lands.
 */
export function resolveBet(bet, amount, number, straightPick = null, { laPartage = false } = {}) {
  const numbers = bet.numbers ?? new Set(straightPick == null ? [] : [straightPick]);
  if (numbers.has(number)) return { win: amount * (bet.payout + 1), reason: `${bet.label} pays ${bet.payout} to 1` };
  if (laPartage && number === 0 && bet.group === "even") {
    return { win: Math.floor(amount / 2), reason: `${bet.label} gets half back on zero` };
  }
  return { win: 0, reason: `${bet.label} loses` };
}

/** Settle every chip on the layout for one number. `bets` maps spot id to amount. */
export function settleSpin(bets, number, rules = {}) {
  const results = Object.entries(bets).map(([id, stake]) => {
    const { win, reason } = resolveBet(SPOTS.get(id), stake, number, null, rules);
    return { id, stake, win, reason, outcome: win > stake ? "win" : win > 0 ? "half" : "lose" };
  });
  const staked = results.reduce((sum, r) => sum + r.stake, 0);
  const returned = results.reduce((sum, r) => sum + r.win, 0);
  return { number, color: wheelColor(number), results, staked, returned, net: returned - staked };
}

/**
 * Why a layout cannot be spun, or null when it can. As on a real table, each
 * outside bet has to meet the minimum alone; inside bets only have to together.
 */
export function layoutProblem(bets, { minBet, balance }) {
  const dollars = `$${minBet.toLocaleString("en-US")}`;
  let total = 0;
  let insideTotal = 0;
  for (const [id, amount] of Object.entries(bets)) {
    const spot = SPOTS.get(id);
    if (!spot || !Number.isSafeInteger(amount) || amount <= 0) return "Bets are whole chips on a marked spot.";
    total += amount;
    if (spot.inside) insideTotal += amount;
    else if (amount < minBet) return `${spot.label} needs at least ${dollars}.`;
  }
  if (!total) return "Put a chip on the layout first.";
  if (insideTotal && insideTotal < minBet) return `Bets on the numbers need at least ${dollars} between them.`;
  if (total > balance) return "You do not have the chips for that layout.";
  return null;
}

/** The numbers either side of one on the wheel, for a neighbours bet. */
export function wheelNeighbours(number, each = 2) {
  const at = WHEEL_ORDER.indexOf(number);
  return Array.from({ length: each * 2 + 1 }, (_, i) => WHEEL_ORDER[(at - each + i + 37) % 37]);
}

/** Bets that cover an arc of the wheel, as units per spot. */
export const CALL_BETS = {
  voisins: {
    label: "Voisins du zero", text: "The 17 numbers around zero, in 9 chips",
    units: { "trio:0-2-3": 2, "split:4-7": 1, "split:12-15": 1, "split:18-21": 1, "split:19-22": 1, "corner:25-26-28-29": 2, "split:32-35": 1 },
  },
  tiers: {
    label: "Tiers", text: "The 12 numbers opposite zero, in 6 chips",
    units: { "split:5-8": 1, "split:10-11": 1, "split:13-16": 1, "split:23-24": 1, "split:27-30": 1, "split:33-36": 1 },
  },
  orphelins: {
    label: "Orphelins", text: "The 8 numbers left over, in 5 chips",
    units: { "straight:1": 1, "split:6-9": 1, "split:14-17": 1, "split:17-20": 1, "split:31-34": 1 },
  },
};
