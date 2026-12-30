// Run with: node --experimental-default-type=module scripts/test-table-game-regressions.mjs
import assert from "node:assert/strict";
import { Shoe, makeCard } from "../docs/js/blackjack/cards.js";
import { createHand } from "../docs/js/blackjack/hand.js";
import { BlackjackGame, Action, defaultConfig } from "../docs/js/blackjack/game.js";
import { legalActions, createTableState } from "../docs/js/blackjack/rules.js";
import { HoldemTable, BettingAction, Street } from "../docs/js/holdem/game.js";
import { cashOut, takeToTable } from "../docs/js/holdem/bankroll.js";
import { evaluateFiveUci, evaluateFiveCards, cardsFromUciRow, compareScores, DATASET_FIXTURES } from "../docs/js/holdem/hand_eval.js";
import { CrapsTable, makeRoll, placeBet, takeDownBet } from "../docs/js/craps.js";
import { BET_TYPES, WHEEL_ORDER, layoutProblem, resolveBet, settleSpin } from "../docs/js/roulette.js";
import { teardownHostedView } from "../docs/js/activity-teardown.js";
import { createRuntime } from "../docs/js/ui/shell.js";
import { advise } from "../docs/js/ui/craps-renderers.js";
import { POCKET, planSpin } from "../docs/js/ui/wheel-motion.js";
import { FACES, planThrow, turn } from "../docs/js/ui/dice-motion.js";
import { PlayerSession } from "../docs/js/core.js";
import { dealerShiftSeed, getOnDutyDealer, getSessionDealer } from "../docs/js/dealers.js";

const c = (r, s = "spades") => makeCard(r, s);
let cases = 0;
const test = (name, run) => { run(); cases++; console.log(`PASS ${name}`); };

test("poker dataset conversion retains real suits and all ten classes", () => {
  for (const [row, category] of DATASET_FIXTURES) {
    assert.equal(evaluateFiveCards(cardsFromUciRow(row)).handClass, category);
  }
});
test("aces rank high in pairs, kickers, trips, quads, and flushes", () => {
  for (const [low, high] of [
    [[13, 13, 9, 7, 3], [1, 1, 9, 7, 3]],
    [[13, 12, 9, 7, 3], [1, 12, 9, 7, 3]],
    [[7, 7, 13, 9, 3], [7, 7, 1, 9, 3]],
    [[13, 13, 13, 9, 3], [1, 1, 1, 9, 3]],
    [[13, 13, 13, 13, 3], [1, 1, 1, 1, 3]],
  ]) assert(compareScores(evaluateFiveUci([1, 2, 3, 4, 1], high), evaluateFiveUci([1, 2, 3, 4, 1], low)) > 0);
  assert(compareScores(evaluateFiveUci([1, 1, 1, 1, 1], [1, 9, 7, 5, 3]), evaluateFiveUci([1, 1, 1, 1, 1], [13, 9, 7, 5, 3])) > 0);
  assert.equal(evaluateFiveUci([1, 2, 3, 4, 1], [1, 2, 3, 4, 5]).tiebreak[0], 5);
});
test("multiple aces retain a soft total", () => {
  const hand = createHand({ cards: [c("A"), c("A"), c("5")] });
  assert.equal(hand.value, 17);
  assert(hand.isSoft);
});
test("cut card is honored between rounds", () => {
  const shoe = new Shoe(1);
  shoe._cards = shoe._cards.slice(0, 15);
  shoe.beginRound();
  const before = shoe.shuffleCount;
  for (let i = 0; i < 5; i++) shoe.deal();
  assert.equal(shoe.shuffleCount, before);
  shoe.finishRound();
  shoe.beginRound();
  assert.equal(shoe.shuffleCount, before + 1);
});
test("a single-deck round never repeats a card when the shoe runs dry", () => {
  const shoe = new Shoe(1);
  shoe.beginRound();
  const seen = new Set();
  for (let i = 0; i < 52; i += 1) {
    const card = shoe.deal();
    assert(!seen.has(card.key()));
    seen.add(card.key());
  }
  assert.throws(() => shoe.deal(), /empty/i);
  shoe.finishRound();
  shoe.beginRound();
  assert.equal(shoe.remaining, 52);
});
const blackjack = (balance, ranks) => {
  const game = new BlackjackGame(defaultConfig(balance));
  game.shoe._cards = ranks.map((r) => c(r)).reverse();
  game.shoe._cutIndex = 0;
  game.beginRound();
  return game;
};
test("insurance precedes dealer blackjack and cannot overdraw", () => {
  const game = blackjack(500, ["10", "A", "8", "K"]);
  game.placeHumanBet(100);
  assert(game.pendingInsurance);
  game.takeInsurance(true);
  assert.equal(game.human().bankroll, 500);
  assert.equal(game.humanNet, 0);
  assert.equal(game.phase, "complete");
  const short = blackjack(110, ["10", "A", "8", "8"]);
  short.placeHumanBet(100);
  short.takeInsurance(true);
  short.playerAction(Action.STAND);
  assert.equal(short.human().roundState.insuranceBet, 10);
  assert.equal(short.human().bankroll, 0);
});
test("invalid and repeated bets cannot debit the bankroll", () => {
  const game = blackjack(500, ["10", "9", "8", "8"]);
  assert.equal(game.placeHumanBet(NaN), false);
  assert.equal(game.placeHumanBet(10.5), false);
  game.placeHumanBet(10);
  assert.equal(game.placeHumanBet(10), false);
  assert.equal(game.human().bankroll, 490);
  game.playerAction(Action.STAND);
  const settled = game.human().bankroll;
  game._settle();
  assert.equal(game.human().bankroll, settled);
});
test("both split hands lose natural status and obey total-hand limit", () => {
  const game = blackjack(500, ["10", "9", "K", "8", "A", "A"]);
  game.placeHumanBet(10);
  game.playerAction(Action.SPLIT);
  assert(game.human().roundState.hands.every((h) => h.value === 21 && !h.isBlackjack && h.splitCount === 1));
  const hand = createHand({ cards: [c("8"), c("8")], bet: 10, splitCount: 1 });
  const state = createTableState(c("6"));
  state.allowDoubleAfterSplit = false;
  assert.deepEqual(legalActions(hand, state, {}, true, 100, 4), new Set([Action.HIT, Action.STAND]));
});
const showdown = (contributions = [20, 100, 100]) => {
  const table = HoldemTable.quickTable(500, 2);
  table.players.forEach((p, i) => Object.assign(p, { stack: 0, totalInHand: contributions[i], allIn: true }));
  table.players[0].hole = [c("A"), c("A", "hearts")];
  table.players[1].hole = [c("K"), c("K", "hearts")];
  table.players[2].hole = [c("Q"), c("Q", "hearts")];
  table.community = [c("2", "clubs"), c("4", "diamonds"), c("7", "hearts"), c("9", "clubs"), c("J", "diamonds")];
  table.pot = contributions.reduce((a, b) => a + b, 0);
  return table;
};
test("short all-in winners receive only eligible pots", () => {
  const table = showdown(); table._showdown();
  assert.deepEqual(table.players.map((p) => p.stack), [60, 160, 0]);
  const excess = showdown([20, 100, 150]); excess._showdown();
  assert.deepEqual(excess.players.map((p) => p.stack), [60, 160, 50]);
  const folded = showdown(); folded.players[1].folded = true; folded._showdown();
  assert.deepEqual(folded.players.map((p) => p.stack), [60, 0, 160]);
});
test("all-in blinds run out without waiting for an actor", () => {
  const table = HoldemTable.quickTable(5, 1);
  table.players[1].stack = 10;
  table.startHand();
  assert(table.handOver); assert.equal(table.street, Street.SHOWDOWN);
  assert.equal(table.community.length, 5);
  assert.equal(table.players.reduce((n, p) => n + p.stack, 0), 15);
});
test("out-of-turn and fractional raises are rejected", () => {
  const table = HoldemTable.quickTable(500); table.startHand();
  assert.throws(() => table.applyAction(table.human, BettingAction.CALL), /turn/);
  const actor = table.players[table.actionIndex];
  assert.throws(() => table.applyAction(actor, BettingAction.RAISE, 100.5), /integer/);
});
test("short big blinds still require the full blind from active players", () => {
  const table = HoldemTable.quickTable(100, 2);
  table.players[2].stack = 2;
  table.startHand();
  assert.equal(table.currentBet, table.bigBlind);
  table.applyAction(table.human, BettingAction.CALL);
  assert.equal(table.human.betThisStreet, table.bigBlind);
});
test("short all-in raises do not reopen an earlier player's raise", () => {
  const table = HoldemTable.quickTable(500, 2); table.startHand();
  for (const p of table.players) Object.assign(p, { betThisStreet: 100, totalInHand: 100, hasActed: true, lastActionBet: 100 });
  Object.assign(table.players[1], { stack: 50, hasActed: false, lastActionBet: null });
  Object.assign(table, { actionIndex: 1, currentBet: 100, minRaise: 100, pot: 300 });
  table.applyAction(table.players[1], BettingAction.RAISE, 150);
  assert(table.legalActions(table.players[2]).has(BettingAction.CALL));
  assert(!table.legalActions(table.players[2]).has(BettingAction.RAISE));
});
test("Don't Pass establishes and resolves its point", () => {
  const table = new CrapsTable({ bets: { dont: 10 } });
  assert.equal(table.settle(makeRoll(2, 4)).credited, 0);
  assert.equal(table.point, 6);
  assert.equal(table.settle(makeRoll(3, 4)).credited, 20);
  assert.equal(table.point, null);
});
test("roulette zero excludes every outside bet and pays a straight", () => {
  for (const bet of BET_TYPES.filter((b) => b.kind !== "straight")) assert.equal(resolveBet(bet, 10, 0).win, 0);
  assert.equal(resolveBet(BET_TYPES[0], 10, 0, 0).win, 360);
});

const purse = (balance) => ({
  balance,
  debit(n) { if (n > this.balance) return false; this.balance -= n; return true; },
  credit(n) { this.balance += n; },
});
test("craps refuses bad wagers without touching any chips", () => {
  const wallet = purse(50);
  const table = new CrapsTable();
  for (const amount of [100, Number(""), NaN, 5.5, -5, "10", Infinity]) assert(placeBet(table, wallet, "pass", amount, { minBet: 5 }), `${amount} was taken`);
  assert(placeBet(table, wallet, "pass", 4, { minBet: 5 }));
  assert(placeBet(table, wallet, "come_6", 10));
  assert.equal(wallet.balance, 50);
  assert.deepEqual(table.bets, {});
  assert.equal(placeBet(table, wallet, "pass", 40, { minBet: 5 }), null);
  assert(placeBet(table, wallet, "field", 20, { minBet: 5 }));
  assert.equal(wallet.balance, 10);
  assert.deepEqual(table.bets, { pass: 40 });
});
test("roulette refuses bad layouts, and settles mixed bets once", () => {
  for (const bets of [{}, { red: 4 }, { "straight:7": 5.5 }, { "straight:37": 5 }, { red: 60 }, { red: NaN }, { red: -5 }, { red: Infinity }, { red: "25" }, { red: 2 ** 53 }, { "straight:-1": 5 }, { "straight:7": 4 }]) assert(layoutProblem(bets, { minBet: 5, balance: 50 }), JSON.stringify(bets));
  assert.equal(layoutProblem({ "straight:7": 2, "split:7-8": 3, red: 5 }, { minBet: 5, balance: 50 }), null);
  const spin = settleSpin({ "straight:7": 2, "split:7-8": 3, red: 5, dozen2: 5 }, 7);
  assert.equal(spin.returned, 2 * 36 + 3 * 18 + 10);
  assert.equal(spin.net, spin.returned - 15);
});

/** A host with a real session and just enough around it to sit down and leave. */
function pit(chips = 1_000) {
  const session = new PlayerSession({ chips });
  const runtime = createRuntime();
  const booked = [];
  const ctx = {
    session, runtime, persist() {}, clearActivityVisit() {}, addStatusNote() {},
    recordActivityResult: (id, net, plays) => { booked.push([id, net, plays]); session.recordResult(id, net, plays); },
  };
  return { ctx, session, runtime, booked, leave: (view) => teardownHostedView(ctx, view) };
}
test("a sitting is booked once, and an empty one not at all", () => {
  const { runtime, booked, leave } = pit();
  Object.assign(runtime.roulette, { sessionNet: -50, spins: 3, history: [{ number: 4, color: "black" }] });
  Object.assign(runtime.craps, { sessionNet: -5, rolls: 3 });
  for (let i = 0; i < 3; i += 1) { leave("roulette"); leave("craps"); }
  assert.deepEqual(booked, [["roulette", -50, 3], ["craps", -5, 3]]);
  assert.equal(runtime.roulette.sessionNet, 0);
  assert.deepEqual(runtime.roulette.history, []);
});
test("leaving craps returns loose bets and keeps contract bets on the saved table", () => {
  const { session, runtime, leave } = pit();
  const table = new CrapsTable({ point: 6 });
  runtime.craps.table = table;
  for (const [id, amount] of [["place_8", 12], ["hard_4", 5]]) assert.equal(placeBet(table, session.wallet, id, amount), null);
  session.wallet.debit(30, "craps", "Craps line and come");
  Object.assign(table.bets, { pass: 10, come_5: 10, come_odds_5: 10 });
  leave("craps");
  assert.equal(session.wallet.balance, 1_000 - 20);
  assert.deepEqual(session.activityStats.craps.table.bets, { pass: 10, come_5: 10 });
  assert.equal(runtime.craps.table, null);
});
test("the craps guide never suggests a bet the player cannot pay for", () => {
  const purse = (balance) => ({ minBet: 10, balance });
  assert.deepEqual(advise(new CrapsTable(), purse(10)).bets, ["pass", "dont"]);
  for (const balance of [0, 3, 9]) {
    const { bets, text } = advise(new CrapsTable(), purse(balance));
    assert.deepEqual(bets, []);
    assert.match(text, /cashier/);
  }
  const lined = () => new CrapsTable({ point: 6, bets: { pass: 10 } });
  assert.ok(advise(lined(), purse(100)).bets.includes("pass_odds"));
  assert.deepEqual(advise(lined(), purse(0)).bets, []);
});
test("a craps table survives a reload with its bets, point and puck", () => {
  const { session } = pit();
  const table = new CrapsTable({ point: 5, bets: { pass: 500, come_9: 25, come_odds_9: 50 }, rolls: [makeRoll(2, 3)], hand: { rolls: 1, points: 0 } });
  session.statFor("craps").table = table.toJSON();
  const reloaded = PlayerSession.fromJSON(JSON.parse(JSON.stringify(session.toJSON())));
  const back = CrapsTable.fromJSON(reloaded.activityStats.craps.table);
  assert.deepEqual(back.toJSON(), table.toJSON());
  assert.equal(back.settle(makeRoll(1, 4)).credited, 1_000);
  const junk = CrapsTable.fromJSON({ point: 7, bets: { pass: -5, nope: 5, field: 2.5, pass_odds: 10, come_odds_4: 10, yo: 1 }, rolls: [[7, 1], "x"], oddsRule: "100x" });
  assert.equal(junk.point, null);
  assert.deepEqual(junk.bets, { yo: 1 });
  assert.equal(junk.rolls.length, 0);
});
test("a pass line bet behind a point cannot be picked up", () => {
  const wallet = purse(100);
  const table = new CrapsTable();
  placeBet(table, wallet, "pass", 10);
  assert.equal(takeDownBet(table, wallet, "pass"), 10);
  placeBet(table, wallet, "pass", 10);
  table.settle(makeRoll(4, 4));
  assert.equal(takeDownBet(table, wallet, "pass"), 0);
  assert.equal(wallet.balance, 90);
});
test("the ball lands in the drawn pocket and the dice on the drawn faces", () => {
  for (let n = 0; n <= 36; n += 1) {
    const plan = planSpin(n, n * 97 + 1, n);
    const { rotor, ball } = plan.at(plan.seconds);
    const turned = (((ball.angle - rotor) / POCKET) % 37 + 37) % 37;
    assert.equal(WHEEL_ORDER[Math.round(turned) % 37], n);
    assert(Math.abs(turned - Math.round(turned)) < 1e-6);
  }
  for (let a = 1; a <= 6; a += 1) for (let b = 1; b <= 6; b += 1) {
    const plan = planThrow([a, b], a * 10 + b);
    assert(plan.seconds > 0.5);
    plan.at(plan.seconds).dice.forEach(({ q, p }, i) => {
      assert(turn(q, FACES[[a, b][i]])[1] > 0.9999);
      assert(Math.abs(p[1] - 0.5) < 1e-9);
    });
  }
});
test("dealer rotation follows table visits only, like the Python CLI", () => {
  const session = new PlayerSession({ chips: 1_000 });
  session.statFor("blackjack").visits = 3;
  assert.equal(dealerShiftSeed(session, "blackjack"), 3);
  // An RPG blob (even one carrying the never-advanced playTimeMinutes) must not
  // shift the rotation away from mandalay_bay/dealers.py dealer_shift_seed.
  session.ensureRpgState().playTimeMinutes = 7;
  assert.equal(dealerShiftSeed(session, "blackjack"), 3);
  assert.equal(getSessionDealer(session, "blackjack").id, getOnDutyDealer("blackjack", 3).id);
});
test("leaving hold'em mid-hand plays it out, pays the wallet once and keeps every chip", () => {
  for (let i = 0; i < 20; i += 1) {
    const session = new PlayerSession({ chips: 5_000 });
    const row = takeToTable(session, 1_000, "buy-in");
    const table = HoldemTable.quickTable(1_000, 3, [5, 10]);
    table.startHand();
    const total = table.players.reduce((sum, p) => sum + p.stack + p.totalInHand, 0);
    const net = cashOut(session, { table, buyIn: 1_000, rows: [row] }, "cash out");
    assert(table.handOver);
    assert.equal(table.players.reduce((sum, p) => sum + p.stack, 0), total);
    assert.equal(session.wallet.balance, 5_000 + net);
    assert.equal(session.holdemEscrow, 0);
    assert(net >= -10);
  }
});
test("hold'em events carry the pots and readable cards", () => {
  const table = HoldemTable.quickTable(100, 2, [5, 10]);
  table.startHand();
  while (!table.handOver) {
    const player = table.players[table.actionIndex];
    const legal = table.legalActions(player);
    if (legal.has(BettingAction.RAISE)) table.applyAction(player, BettingAction.RAISE, table.maxRaiseTo(player));
    else table.applyAction(player, legal.has(BettingAction.CALL) ? BettingAction.CALL : BettingAction.CHECK);
  }
  const events = table.takeEvents();
  const streets = events.filter((e) => e.type === "street");
  assert.equal(streets.length, 3);
  for (const { view } of streets) assert.equal(view.pots.reduce((a, b) => a + b, 0), view.pot);
  assert(!table.actionLog.some((line) => line.includes("undefined")));
  assert(table.actionLog.some((line) => /^The flop: \S+ \S+ \S+\.$/.test(line)));
});
console.log(`${cases} table-game regression cases passed.`);
