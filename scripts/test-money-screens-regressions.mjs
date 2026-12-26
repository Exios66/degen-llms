#!/usr/bin/env node
/** The cage, the account, player stats and the guide: the arithmetic and the facts on those screens. */
import assert from "node:assert/strict";
import { achievementList, onAchievement, track, trackWin } from "../docs/js/achievements.js";
import {
  BANK_RESORT_PURCHASES, OUTSIDE_EXPENSE_CATEGORIES, OUTSIDE_EXPENSE_GROUPS, buyInForSession, ensureBank, fundBankFromOutside, purchaseBankResortItem, resortPurchaseAvailable,
} from "../docs/js/bank-account.js";
import { BUY_CHIPS_MAX, bankWithdrawMaxForSession } from "../docs/js/chip-limits.js";
import { PlayerSession, TransactionKind } from "../docs/js/core.js";
import { leastToSit, holdemGames } from "../docs/js/holdem/stakes.js";
import { TICKET_TYPES, scaledTicketPrice } from "../docs/js/lottery.js";
import { ODDS_MODULES } from "../docs/js/odds/index.js";
import { BET_LABELS } from "../docs/js/racing-tote.js";
import { TIERS } from "../docs/js/rewards.js";
import { MACHINES } from "../docs/js/slots.js";
import { STAKE_TIERS } from "../docs/js/stakes.js";
import { countOut, sliderScale } from "../docs/js/ui/cage-counter.js";
import { GUIDE_CHAPTERS } from "../docs/js/ui/guide-renderers.js";
import { expectedResults, ledgerByGame, resortSpending } from "../docs/js/ui/meta-renderers.js";
import { compact, niceTop, signed, thin } from "../docs/js/ui/money-charts.js";
import { expenseArt } from "../docs/js/ui/resort-art.js";
import { entry } from "../docs/js/ui/stakes-ui.js";
import { waitingAt } from "../docs/js/waiting-at.js";
import { ARCADE_GAMES } from "../docs/js/arcade/catalog.js";

let passed = 0;
async function test(name, run) {
  await run();
  passed += 1;
  console.log(`PASS ${name}`);
}

await test("every tier can move at least the largest chip purchase, so the account is never stuck", () => {
  for (const { minWagered } of TIERS) {
    const session = new PlayerSession({ chips: 0 });
    session.rewards = { lifetimeWagered: minWagered, unlockedComps: [], redeemedComps: [] };
    assert.ok(bankWithdrawMaxForSession(session) >= BUY_CHIPS_MAX);
    fundBankFromOutside(session, BUY_CHIPS_MAX);
    assert.equal(buyInForSession(session, BUY_CHIPS_MAX), "from_bank");
    assert.equal(buyInForSession(session, BUY_CHIPS_MAX + 1, { useOutsideFunds: true }), "over_buy_limit");
  }
});

await test("choosing cash from home leaves the account alone", () => {
  const session = new PlayerSession({ chips: 0 });
  fundBankFromOutside(session, 5_000);
  assert.equal(buyInForSession(session, 500, { outsideOnly: true }), "outside_funds");
  assert.deepEqual([session.wallet.balance, ensureBank(session).balance], [500, 5_000]);
  assert.equal(buyInForSession(session, 500, { useOutsideFunds: true }), "from_bank");
  assert.deepEqual([session.wallet.balance, ensureBank(session).balance], [1_000, 4_500]);
  for (const bad of [0, -5, NaN, Infinity]) assert.throws(() => buyInForSession(session, bad));
});

await test("whatever a guest has left at a game stays in reach without chips", () => {
  const empty = new PlayerSession({ chips: 0 });
  for (const id of ["trading_desk", "craps", "sportsbook", "arcade", "slots", "horse_racing", "blackjack", "lottery"]) assert.equal(waitingAt(empty, id), null, id);
  const left = [
    ["trading_desk", (s) => { s.tradingDeskData = { positions: [{}] }; }],
    ["craps", (s) => { s.statFor("craps").table = { point: 6, bets: { pass: 5 } }; }],
    ["sportsbook", (s) => { s.sportsbookData = { pending: [{}] }; }],
    ["sportsbook", (s) => { s.sportsbookData = { unpaid: [{}] }; }],
    ["sportsbook", (s) => { s.sportsbookData = { predictions: { positions: [{}] } }; }],
    ["arcade", (s) => { s.arcadeData = { tickets: 400 }; }],
    ["slots", (s) => { s.ensureRpgState().flags.arcade_slot_voucher = true; }],
    ["horse_racing", (s) => { s.ensureRpgState().flags.stables = { biscuit: { name: "Glue" } }; }],
  ];
  for (const [id, leave] of left) {
    const session = new PlayerSession({ chips: 0 });
    leave(session);
    assert.ok(waitingAt(session, id), id);
  }
  const bare = new PlayerSession({ chips: 0 });
  bare.statFor("craps").table = { point: null, bets: {} };
  assert.equal(waitingAt(bare, "craps"), null, "an empty craps table is nobody's");
});

await test("a stakes placard shows what the game really asks for", () => {
  const cheapest = Math.min(...Object.values(TICKET_TYPES).map((t) => t.price));
  for (const tier of Object.values(STAKE_TIERS)) {
    assert.equal(entry("lottery", tier, 2).needs, scaledTicketPrice(cheapest, tier.id), tier.id);
    const { needs } = entry("holdem", tier, 10);
    const seats = (chips) => holdemGames(tier.id, chips, Math.max(10, tier.minBet)).some((game) => game.min != null);
    assert.ok(seats(needs) && !seats(needs - 1), `${tier.id}: ${needs} is the fewest chips that sit down`);
    assert.ok(needs >= leastToSit(2, 10));
  }
});

await test("the $10,000 achievement is for one winning bet, not for a sitting", () => {
  const seen = [];
  onAchievement((award) => seen.push(award.id));
  const watching = () => achievementList().find((a) => a.id === "big_win");
  track("result", { game: "blackjack", net: 60_000, bets: 12 });
  trackWin(9_999);
  trackWin(-20_000);
  trackWin(15_000, [6_000, 5_000, 4_000]);
  trackWin(2_000, [40_000, -38_000]);
  assert.ok(!seen.includes("big_win") && !watching().earnedAt, "sittings, small wins and hedged layouts do not count");
  trackWin(12_000, [12_500, -500]);
  assert.ok(seen.includes("big_win") && watching().earnedAt);
});

await test("a drink refill needs the first drink, and brings it back", () => {
  const session = new PlayerSession({ chips: 0 });
  session.rewards = { unlockedComps: [], redeemedComps: [], lifetimeWagered: 0 };
  fundBankFromOutside(session, 5_000);
  const item = BANK_RESORT_PURCHASES.find((row) => row.id === "arcade_drink");
  assert.equal(resortPurchaseAvailable(session, item).ok, false);
  Object.assign(session.rewards, { unlockedComps: ["welcome_drink"], redeemedComps: ["welcome_drink"] });
  assert.equal(purchaseBankResortItem(session, "arcade_drink"), "ok");
  assert.deepEqual(session.rewards.redeemedComps, []);
  assert.equal(resortPurchaseAvailable(session, item).ok, false);
});

await test("chips counted out add up to the amount", () => {
  for (const amount of [1, 50, 499, 1_550, 7_221, 123_456, 999_999, BUY_CHIPS_MAX]) {
    assert.equal(countOut(amount).reduce((sum, [value, count]) => sum + value * count, 0), amount);
  }
  assert.deepEqual(countOut(0), []);
});

await test("the slider stays in range, in whole chips, and reaches both ends", () => {
  for (const [min, max] of [[50, 1_000_000], [1, 1], [1, 3], [1, 7_221], [50, 60], [1, 1_000_000_000]]) {
    const scale = sliderScale(min, max);
    assert.equal(scale.value(100), max);
    if (max > min) assert.equal(scale.value(0), min);
    let last = min;
    for (let t = 0; t <= 100; t += 0.5) {
      const value = scale.value(t);
      assert.ok(Number.isInteger(value) && value >= min && value <= max, `${min}-${max} at ${t}: ${value}`);
      assert.ok(value >= last);
      last = value;
      const at = scale.at(value);
      assert.ok(at >= -1e-9 && at <= 100 + 1e-9);
    }
  }
});

await test("charts keep the highs, the lows and the last entry", () => {
  const points = Array.from({ length: 5_000 }, (_, i) => ({ value: 1_000 + ((i * 7919) % 400), i }));
  points[1234].value = 99_000;
  points[4321].value = 3;
  const kept = thin(points);
  assert.ok(kept.length <= 260);
  assert.ok(kept.includes(points[1234]) && kept.includes(points[4321]) && kept.at(-1) === points.at(-1));
  assert.deepEqual(kept.map((p) => p.i), [...kept.map((p) => p.i)].sort((a, b) => a - b));
  for (const value of [1, 99, 100, 101, 7_221, 12_800, 999_999]) assert.ok(niceTop(value) >= value && niceTop(value) <= value * 2);
  assert.deepEqual([signed(5), signed(-1_200), signed(0), compact(20_000)], ["+$5", "-$1,200", "$0", "$20K"]);
});

await test("stats count a game's bets once and leave transfers and shopping out", async () => {
  const session = new PlayerSession({ chips: 0 });
  session.wallet.buyIn(1_000);
  session.wallet.debit(100, "roulette", "Bet");
  session.wallet.credit(200, "roulette", "Win");
  session.wallet.debit(100, "roulette", "Bet");
  session.wallet.debit(50, "holdem", "Buy-in");
  session.wallet.debit(75, "shopping", "Mug");
  session.wallet.credit(500, "roulette", "Comp", TransactionKind.COMP);
  const games = ledgerByGame(session.wallet.transactions);
  assert.deepEqual(games.roulette, { wagered: 200, net: 0, bets: 2 });
  assert.equal(games.shopping, undefined);
  assert.deepEqual(resortSpending(session.wallet.transactions), [["Shopping", 75]]);
  const expected = await expectedResults(games);
  assert.ok(Math.abs(expected.roulette + 200 / 37) < 1e-9, "one zero in 37 pockets");
  assert.equal("holdem" in expected, false);
});

await test("a game without an odds module is left out, not fatal", async () => {
  assert.deepEqual(await expectedResults({ broken: { wagered: 100, net: 0, bets: 1 } }), {});
});

await test("the guide covers every game and agrees with the rules it describes", () => {
  const text = JSON.stringify(GUIDE_CHAPTERS);
  const chapter = (id) => JSON.stringify(GUIDE_CHAPTERS.find((c) => c.id === id));
  assert.equal(new Set(GUIDE_CHAPTERS.map((c) => c.id)).size, GUIDE_CHAPTERS.length);
  assert.deepEqual(GUIDE_CHAPTERS.flatMap((c) => c.odds ?? []).sort(), Object.keys(ODDS_MODULES).sort(), "every priced game shows its prices");
  assert.equal(MACHINES.length, 37);
  assert.match(chapter("slots"), /Thirty-seven machines/);
  for (const tier of Object.values(STAKE_TIERS)) assert.ok(chapter("chips").includes(tier.name));
  for (const tier of TIERS) assert.ok(chapter("resort").includes(tier.label));
  for (const [id, label] of Object.entries(BET_LABELS)) if (id !== "clear") assert.ok(chapter("racing").includes(label), label);
  for (const game of ARCADE_GAMES) assert.ok(chapter("arcade").includes(game.title) && chapter("arcade").includes(`$${game.cost}`), game.title);
  assert.ok(!/—/.test(text), "no em dashes");
});

await test("rooms, meals, drinks, shops and rides are spending, never a bet", () => {
  const session = new PlayerSession({ chips: 20_000 });
  const { wallet } = session;
  for (const place of ["hotel", "dining", "bar", "shopping", "spa", "pool", "gentlemans_club", "limo", "rideshare", "strip", "phone"]) wallet.debit(100, place, "bought");
  wallet.credit(40, "shopping", "sold back");
  assert.equal(wallet.balance, 20_000 - 1100 + 40, "the chips still move");
  assert.equal(wallet.transactions.filter((row) => row.kind === TransactionKind.SPEND).length, 12, "and the ledger still says so");
  assert.equal(wallet.totalWagered, 0);
  assert.equal(wallet.netSession, 0, "a big dinner does not put you behind at the tables");
  wallet.debit(25, "roulette", "bet");
  wallet.debit(10, "pool", "ring toss", TransactionKind.WAGER);
  assert.equal(wallet.totalWagered, 35);
  assert.equal(wallet.netSession, -35);
  // Saves from before the kind existed keep the totals they had.
  const old = JSON.parse(JSON.stringify(session.toJSON()).replaceAll('"spend"', '"wager"'));
  const back = PlayerSession.fromJSON(old);
  assert.equal(back.wallet.balance, wallet.balance);
  assert.equal(back.wallet.transactions.length, wallet.transactions.length);
  assert.ok(back.wallet.totalWagered > 35);
});

await test("every bill and privilege has its own picture", () => {
  const plain = (id) => expenseArt(id).replace(/-\d+/g, "");
  const other = plain("other");
  const ids = [...OUTSIDE_EXPENSE_CATEGORIES.map(([id]) => id), ...OUTSIDE_EXPENSE_GROUPS.map((g) => g.id), ...BANK_RESORT_PURCHASES.filter((p) => p.kind !== "chips").map((p) => p.id)];
  for (const id of ids) if (id !== "other") assert.notEqual(plain(id), other, id);
});

console.log(`\n${passed} money screen checks passed.`);
