/**
 * Craps: every bet on the layout, what it pays and how each roll settles it.
 * Mirrored by mandalay_bay/craps.py; tests/test_wheel_dice_parity.py compares the two.
 *
 * House rules: field pays double on 2 and triple on 12; buy and lay bets pay
 * true odds less 5%, taken only when they win; place, buy and come odds are off
 * on the come-out unless the player calls them on; winning place and buy bets
 * stay up, everything else that wins comes back with its winnings.
 */
import { secureRandomInt } from "./secure-random.js";

export const POINTS = [4, 5, 6, 8, 9, 10];
export const FIELD_PAYS = { 2: 2, 3: 1, 4: 1, 9: 1, 10: 1, 11: 1, 12: 3 };

const TRUE_ODDS = { 4: [2, 1], 5: [3, 2], 6: [6, 5], 8: [6, 5], 9: [3, 2], 10: [2, 1] };
const PLACE_ODDS = { 4: [9, 5], 5: [7, 5], 6: [7, 6], 8: [7, 6], 9: [7, 5], 10: [9, 5] };
const HARD_PAYS = { 4: 7, 6: 9, 8: 9, 10: 7 };

/** Odds allowed behind a line or come bet, as multiples of it. */
export const ODDS_RULES = {
  "3-4-5x": { 4: 3, 5: 4, 6: 5, 8: 5, 9: 4, 10: 3 },
  "10x": { 4: 10, 5: 10, 6: 10, 8: 10, 9: 10, 10: 10 },
};

/** Smallest amounts that pay whole chips, or that a dealer would book. */
const ODDS_UNIT = { 4: 1, 5: 2, 6: 5, 8: 5, 9: 2, 10: 1 };
const LAY_ODDS_UNIT = { 4: 2, 5: 3, 6: 6, 8: 6, 9: 3, 10: 2 };
const PLACE_UNIT = { 4: 5, 5: 5, 6: 6, 8: 6, 9: 5, 10: 5 };
const BUY_UNIT = { 4: 5, 5: 10, 6: 5, 8: 5, 9: 10, 10: 5 };
const LAY_UNIT = { 4: 10, 5: 15, 6: 12, 8: 12, 9: 15, 10: 10 };
const LAY_MIN = { 4: 40, 5: 30, 6: 24, 8: 24, 9: 30, 10: 40 };
const BUY_MIN = 20;

/** One-roll bets that simply pay when a total comes up. */
const PROPS = {
  any_seven: { label: "Any seven", totals: { 7: 4 }, wins: "a 7 next roll" },
  any_craps: { label: "Any craps", totals: { 2: 7, 3: 7, 12: 7 }, wins: "2, 3 or 12 next roll" },
  aces: { label: "Aces", totals: { 2: 30 }, wins: "a 2 next roll" },
  ace_deuce: { label: "Ace deuce", totals: { 3: 15 }, wins: "a 3 next roll" },
  yo: { label: "Yo eleven", totals: { 11: 15 }, wins: "an 11 next roll" },
  boxcars: { label: "Boxcars", totals: { 12: 30 }, wins: "a 12 next roll" },
};

/** Props split evenly over several one-roll bets. */
const SPREADS = {
  horn: { label: "Horn", parts: ["aces", "ace_deuce", "yo", "boxcars"], wins: "2, 3, 11 or 12 next roll" },
  c_and_e: { label: "Craps and eleven", parts: ["any_craps", "yo"], wins: "2, 3, 11 or 12 next roll" },
};

function buildBets() {
  const bets = {};
  const add = (id, bet) => { bets[id] = { id, unit: 1, ...bet }; };
  add("pass", { kind: "line", label: "Pass line", pays: [1, 1], wins: "7 or 11 on the come-out, then the point before a 7" });
  add("dont", { kind: "line", label: "Don't pass", pays: [1, 1], wins: "2 or 3 on the come-out, then a 7 before the point. 12 pushes" });
  add("come", { kind: "come", label: "Come", pays: [1, 1], wins: "like a pass line bet that starts on the next roll" });
  add("dont_come", { kind: "come", label: "Don't come", pays: [1, 1], wins: "like a don't pass bet that starts on the next roll" });
  add("pass_odds", { kind: "odds", label: "Pass line odds", flat: "pass", wins: "with the pass line, at true odds" });
  add("dont_odds", { kind: "odds", label: "Don't pass odds", flat: "dont", lay: true, wins: "with don't pass, at true odds" });
  for (const n of POINTS) {
    const [a, b] = TRUE_ODDS[n];
    add(`come_${n}`, { kind: "traveled", number: n, label: `Come bet on ${n}`, pays: [1, 1], wins: `${n} before a 7` });
    add(`come_odds_${n}`, { kind: "odds", number: n, flat: `come_${n}`, label: `Come odds on ${n}`, wins: `${n} before a 7, at true odds` });
    add(`dont_come_${n}`, { kind: "traveled", number: n, label: `Don't come on ${n}`, pays: [1, 1], wins: `7 before ${n === 8 ? "an" : "a"} ${n}` });
    add(`dont_come_odds_${n}`, { kind: "odds", number: n, flat: `dont_come_${n}`, lay: true, label: `Don't come odds on ${n}`, wins: `7 before the ${n}, at true odds` });
    add(`place_${n}`, { kind: "place", number: n, label: `Place ${n}`, pays: PLACE_ODDS[n], unit: PLACE_UNIT[n], wins: `${n} before a 7` });
    add(`buy_${n}`, { kind: "buy", number: n, label: `Buy ${n}`, pays: [a, b], unit: BUY_UNIT[n], least: BUY_MIN, wins: `${n} before a 7, at true odds less 5%` });
    add(`lay_${n}`, { kind: "lay", number: n, label: `Lay ${n}`, pays: [b, a], unit: LAY_UNIT[n], least: LAY_MIN[n], wins: `7 before ${n === 8 ? "an" : "a"} ${n}, at true odds less 5%` });
  }
  for (const [n, pays] of Object.entries(HARD_PAYS)) {
    add(`hard_${n}`, { kind: "hardway", number: Number(n), label: `Hard ${n}`, pays: [pays, 1], least: 1, wins: `${n / 2} and ${n / 2} before a 7 or any other ${n}` });
  }
  add("field", { kind: "one_roll", label: "Field", totals: FIELD_PAYS, wins: "2, 3, 4, 9, 10, 11 or 12 next roll" });
  for (const [id, prop] of Object.entries(PROPS)) add(id, { kind: "one_roll", least: 1, ...prop });
  for (const [id, spread] of Object.entries(SPREADS)) add(id, { kind: "one_roll", unit: spread.parts.length, least: spread.parts.length, ...spread });
  return bets;
}

export const BETS = buildBets();

export function makeRoll(die1, die2) {
  const total = die1 + die2;
  const isHard = die1 === die2 && total >= 4 && total <= 10;
  return { die1, die2, total, isHard, label: `${die1}-${die2} (${total}${isHard ? " hard" : ""})` };
}

export function rollDice() {
  return makeRoll(secureRandomInt(1, 6), secureRandomInt(1, 6));
}

/** The house's 5%, rounded down but never less than a chip. */
export const vigOn = (amount) => Math.max(1, Math.floor(amount / 20));

/** What a one-roll bet wins on a total, or null when it loses. */
function oneRollWin(bet, stake, total) {
  if (bet.parts) {
    const each = stake / bet.parts.length;
    const hit = bet.parts.find((id) => BETS[id].totals[total]);
    return hit ? each * BETS[hit].totals[total] - each * (bet.parts.length - 1) : null;
  }
  return bet.totals[total] ? stake * bet.totals[total] : null;
}

/** Profit when a number, line or odds bet wins. */
export function winAmount(id, stake, point = null) {
  const bet = BETS[id];
  let [a, b] = bet.pays ?? TRUE_ODDS[bet.number ?? point];
  if (bet.kind === "odds" && bet.lay) [a, b] = [b, a];
  const gross = Math.floor((stake * a) / b);
  if (bet.kind === "buy") return gross - vigOn(stake);
  if (bet.kind === "lay") return gross - vigOn(gross);
  return gross;
}

export class CrapsTable {
  constructor({ point = null, bets = {}, rolls = [], hand = { rolls: 0, points: 0 }, numbersWork = false, oddsRule = "3-4-5x" } = {}) {
    this.point = point;
    this.bets = { ...bets };
    this.rolls = [...rolls];
    /** The current shooter's run: how long, and how many points made. */
    this.hand = { ...hand };
    /** Place, buy and come odds stay on through the come-out roll. */
    this.numbersWork = numbersWork;
    this.oddsRule = oddsRule;
  }

  toJSON() {
    const { point, bets, rolls, hand, numbersWork, oddsRule } = this;
    return { point, bets: { ...bets }, rolls: rolls.map(({ die1, die2 }) => [die1, die2]), hand: { ...hand }, numbersWork, oddsRule };
  }

  /** Rebuild a saved table, dropping anything that is not a real bet. */
  static fromJSON(data) {
    const whole = (n) => Number.isSafeInteger(n) && n > 0;
    const pip = (n) => Number.isInteger(n) && n >= 1 && n <= 6;
    const table = new CrapsTable({
      point: POINTS.includes(data?.point) ? data.point : null,
      bets: Object.fromEntries(Object.entries(data?.bets ?? {}).filter(([id, amount]) => BETS[id] && whole(amount))),
      rolls: (data?.rolls ?? []).filter((r) => Array.isArray(r) && r.every(pip)).map(([a, b]) => makeRoll(a, b)),
      hand: { rolls: data?.hand?.rolls || 0, points: data?.hand?.points || 0 },
      numbersWork: Boolean(data?.numbersWork),
      oddsRule: ODDS_RULES[data?.oddsRule] ? data.oddsRule : "3-4-5x",
    });
    for (const id of Object.keys(table.bets)) if (BETS[id].kind === "odds" && !table.oddsNumber(id)) delete table.bets[id];
    return table;
  }

  get lastRoll() {
    return this.rolls.at(-1) ?? null;
  }

  get onTable() {
    return Object.values(this.bets).reduce((sum, amount) => sum + amount, 0);
  }

  /** The number an odds bet rides on, or null when there is nothing to back. */
  oddsNumber(id) {
    const { flat, number } = BETS[id];
    return this.bets[flat] ? number ?? this.point : null;
  }

  maxOdds(id) {
    const number = this.oddsNumber(id);
    if (!number) return 0;
    const [a, b] = TRUE_ODDS[number];
    const limit = this.bets[BETS[id].flat] * ODDS_RULES[this.oddsRule][number];
    return BETS[id].lay ? Math.floor((limit * a) / b) : limit;
  }

  unit(id) {
    const bet = BETS[id];
    if (bet.kind !== "odds") return bet.unit;
    return (bet.lay ? LAY_ODDS_UNIT : ODDS_UNIT)[this.oddsNumber(id)] ?? 1;
  }

  /** Least a bet may total. Odds have no minimum of their own. */
  least(id, minBet) {
    const { kind, least = 0, unit } = BETS[id];
    if (kind === "odds") return this.unit(id);
    if (kind === "hardway" || (kind === "one_roll" && id !== "field")) return least;
    return Math.ceil(Math.max(minBet, least) / unit) * unit;
  }

  /** Why a bet cannot be made at this moment whatever its size, or null. */
  closed(id) {
    const { kind, flat } = BETS[id];
    if (kind === "line" && this.point) return "The line is closed until this point is decided.";
    if (kind === "come" && !this.point) return "Come bets open once a point is on.";
    if (kind === "traveled") return "Come bets travel here by themselves. Start in the come box.";
    if (kind === "odds" && !this.oddsNumber(id)) {
      return this.bets[flat] ? "Odds open once a point is on." : `Odds need a ${BETS[flat].label.toLowerCase()} in front of them.`;
    }
    return null;
  }

  /** Why `amount` more cannot go on a bet, or null when it can. */
  problem(id, amount, { minBet = 1, balance = Infinity } = {}) {
    if (!BETS[id]) return "There is no such bet.";
    if (!Number.isSafeInteger(amount) || amount <= 0) return "Bets are whole chips.";
    const closed = this.closed(id);
    if (closed) return closed;
    const { label, kind, unit } = BETS[id];
    const total = (this.bets[id] ?? 0) + amount;
    if (kind === "odds" && total > this.maxOdds(id)) return `${label} go up to $${this.maxOdds(id).toLocaleString("en-US")} here.`;
    if (total < this.least(id, minBet)) return `${label} starts at $${this.least(id, minBet).toLocaleString("en-US")}.`;
    if (kind === "one_roll" && total % unit) return `${label} is split ${unit} ways, so bet a multiple of ${unit}.`;
    if (amount > balance) return "You do not have the chips for that.";
    return null;
  }

  /**
   * How much a dealer would add for a chip of this size: rounded up so the bet
   * pays whole chips, kept inside the limits and the player's balance.
   */
  suggest(id, chip, { minBet = 1, balance = Infinity } = {}) {
    const have = this.bets[id] ?? 0;
    const unit = this.unit(id);
    const down = (n) => Math.floor(n / unit) * unit;
    let total = Math.ceil(Math.max(have + chip, this.least(id, minBet)) / unit) * unit;
    if (BETS[id].kind === "odds") total = Math.min(total, down(this.maxOdds(id)));
    if (total - have > balance) total = down(have + balance);
    return Math.max(0, total - have);
  }

  add(id, amount) {
    this.bets[id] = (this.bets[id] ?? 0) + amount;
  }

  /** A pass line or come bet is a contract once its number is set. */
  locked(id) {
    return (id === "pass" && this.point != null) || /^come_\d+$/.test(id);
  }

  /** Take a bet down, with any odds behind it. Returns what came off. */
  remove(id, amount = this.bets[id] ?? 0) {
    if (!this.bets[id] || this.locked(id)) return 0;
    const off = Math.min(amount, this.bets[id]);
    if (off < this.bets[id]) { this.bets[id] -= off; return off; }
    delete this.bets[id];
    const odds = Object.keys(this.bets).find((other) => BETS[other].flat === id);
    if (!odds) return off;
    const behind = this.bets[odds];
    delete this.bets[odds];
    return off + behind;
  }

  roll() {
    return rollDice();
  }

  /** What one bet does on a roll: null when nothing happens to it. */
  _outcome(id, stake, roll) {
    const bet = BETS[id];
    const { total } = roll;
    const comeOut = this.point == null;
    const win = (profit, keep = false) => ({ result: "win", profit, back: profit + (keep ? 0 : stake), stays: keep });
    const lose = { result: "lose", profit: -stake, back: 0, stays: false };
    const refund = (result) => ({ result, profit: 0, back: stake, stays: false });
    const race = (good, bad, keep = false) => {
      if (good) return win(winAmount(id, stake, this.point), keep);
      return bad ? lose : null;
    };

    if (bet.kind === "one_roll") {
      const profit = oneRollWin(bet, stake, total);
      return profit == null ? lose : win(profit);
    }
    if (id === "come" || id === "dont_come" || (bet.kind === "line" && comeOut)) {
      const right = id === "pass" || id === "come";
      if (total === 7 || total === 11) return right ? win(stake) : lose;
      if (total === 12 && !right) return refund("push");
      if (total === 2 || total === 3 || total === 12) return right ? lose : win(stake);
      return bet.kind === "come" ? { result: "move", profit: 0, back: 0, stays: false, to: `${id}_${total}` } : null;
    }
    const seven = total === 7;
    const number = bet.number ?? this.point;
    const hit = total === number;
    const off = comeOut && !this.numbersWork;
    if (bet.kind === "hardway") return race(hit && roll.isHard, seven || hit);
    if (bet.kind === "place" || bet.kind === "buy") return off ? null : race(hit, seven, true);
    if (bet.kind === "odds" && !bet.lay && bet.number && off) return hit || seven ? refund("return") : null;
    const against = bet.kind === "lay" || bet.lay || id === "dont" || id.startsWith("dont_come");
    return against ? race(seven, hit) : race(hit, seven);
  }

  /**
   * Play one roll: settle every bet, move the puck and the come bets.
   * @returns {{ roll, events: Array<{ id, stake, result: "win"|"lose"|"push"|"return"|"move", profit, back, stays, to? }>,
   *   credited: number, net: number, pointBefore: number|null, point: number|null, pointMade: boolean, sevenOut: boolean, hand: object }}
   */
  settle(roll) {
    const pointBefore = this.point;
    const { total } = roll;
    const events = [];
    const moves = [];
    for (const [id, stake] of Object.entries(this.bets)) {
      const outcome = this._outcome(id, stake, roll);
      if (!outcome) continue;
      events.push({ id, stake, ...outcome });
      if (!outcome.stays) delete this.bets[id];
      if (outcome.to) moves.push([outcome.to, stake]);
    }
    for (const [id, stake] of moves) this.bets[id] = stake;

    const pointMade = pointBefore != null && total === pointBefore;
    const sevenOut = pointBefore != null && total === 7;
    if (pointMade || sevenOut) this.point = null;
    else if (pointBefore == null && POINTS.includes(total)) this.point = total;
    this.rolls = [...this.rolls, roll].slice(-40);
    const hand = { rolls: this.hand.rolls + 1, points: this.hand.points + (pointMade ? 1 : 0) };
    this.hand = sevenOut ? { rolls: 0, points: 0 } : hand;
    const sum = (key) => events.reduce((n, event) => n + event[key], 0);
    return { roll, events, credited: sum("back"), net: sum("profit"), pointBefore, point: this.point, pointMade, sevenOut, hand };
  }
}

/** Put chips down for a player. Returns what is wrong, or null once it is done. */
export function placeBet(table, wallet, id, amount, { minBet = 1 } = {}) {
  const problem = table.problem(id, amount, { minBet, balance: wallet.balance });
  if (problem) return problem;
  if (!wallet.debit(amount, "craps", `Craps ${id}`)) return "You do not have the chips for that.";
  table.add(id, amount);
  return null;
}

/** Hand a bet back to a player. Returns the chips returned; 0 for a contract bet. */
export function takeDownBet(table, wallet, id, amount) {
  const back = table.remove(id, amount);
  if (back) wallet.credit(back, "craps", `Craps ${id} taken down`);
  return back;
}

/** Hand back every bet that may be picked up. */
export function takeDownAll(table, wallet) {
  return Object.keys(table.bets).reduce((sum, id) => sum + takeDownBet(table, wallet, id), 0);
}

const NICKNAMES = {
  2: "Aces", 3: "Ace deuce", 4: "Easy four", 5: "Five, no field", 6: "Easy six", 8: "Easy eight", 9: "Nine, center field", 10: "Easy ten", 11: "Yo eleven", 12: "Boxcars",
};

/** What the stickman calls out. */
export function stickCall({ roll, pointBefore, pointMade, sevenOut }) {
  if (sevenOut) return "Seven out, line away";
  if (roll.total === 7) return "Seven, winner on the front line";
  const name = roll.isHard ? `${{ 4: "Four", 6: "Six", 8: "Eight", 10: "Ten" }[roll.total]} the hard way` : NICKNAMES[roll.total];
  if (pointMade) return `${name}, pay the line`;
  if (pointBefore != null) return name;
  if (roll.total === 11) return "Yo eleven, front line winner";
  if (!POINTS.includes(roll.total)) return `${name}, craps, line away`;
  return `${name}, mark the point`;
}
