// Run with: node --experimental-default-type=module scripts/test-arcade-slot-regressions.mjs
import assert from "node:assert/strict";
import { createStripCross } from "../docs/js/arcade/games/stripCross.js";
import { createShowgirlBeat } from "../docs/js/arcade/games/showgirlBeat.js";
import { paddleBounceVx } from "../docs/js/arcade/games/highRollerBreakout.js";
import { ArcadeCabinetOverlay } from "../docs/js/arcade/ArcadeCabinetOverlay.js";
import { ARCADE_GAMES } from "../docs/js/arcade/catalog.js";
import { PlayerSession } from "../docs/js/core.js";
import { createSitting, orderAndConsume, resolveEncounter, settleSitting } from "../docs/js/dining.js";
import { MACHINES, calculatePayout, contributeToProgressive, machineForTier, progressivePool, rollFeature, tryJackpot } from "../docs/js/slots.js";
import { paytableEntries } from "../docs/js/slots-ui.js";
import { STAKE_TIERS } from "../docs/js/stakes.js";
import { betLadder, betLimits, playSpin, resultSize, sitDown } from "../docs/js/ui/slot-play.js";
import { teardownHostedView } from "../docs/js/activity-teardown.js";

let cases = 0;
const test = (name, run) => { run(); cases++; console.log(`PASS ${name}`); };
const noop = () => {};
let frame = null;
let clock = performance.now();
globalThis.requestAnimationFrame = (callback) => { frame = callback; return 1; };
globalThis.cancelAnimationFrame = () => { frame = null; };
const listeners = new Map();
globalThis.window = {
  addEventListener: (type, fn) => { listeners.set(type, fn); },
  removeEventListener: (type, fn) => { if (listeners.get(type) === fn) listeners.delete(type); },
};
let context;
context = new Proxy({}, { get: (target, key) => key in target ? target[key] : () => context });
const canvas = { getContext: () => context };
const advance = (count = 6) => {
  for (let i = 0; i < count && frame; i++) {
    const next = frame; frame = null; clock += 50; next(clock);
  }
};

test("Strip Cross inputs cannot cross all traffic between animation frames", () => {
  let score = 0; let ended = 0;
  const game = createStripCross(canvas, { onHud: (s) => { score = s.score; }, onEnded: () => { ended++; } });
  game.start();
  for (let i = 0; i < 9; i++) game.input("up");
  assert.equal(score, 10); assert.equal(ended, 0);
  game.stop();
});
test("Strip Cross revisiting rows cannot farm score or tickets", () => {
  let highest = 0;
  const game = createStripCross(canvas, { onHud: (s) => { highest = Math.max(highest, s.score); } });
  game.start();
  for (let i = 0; i < 25; i++) { game.input("up"); advance(); game.input("down"); advance(); }
  assert(highest <= 10);
  game.stop();
});

globalThis.document = {
  createElement: () => ({ setAttribute: noop, appendChild: noop }),
  createTextNode: (value) => ({ value }),
};
test("arcade results settle once per paid run", () => {
  const session = new PlayerSession();
  const before = session.wallet.balance;
  const overlay = new ArcadeCabinetOverlay({ querySelector: () => null });
  overlay.setSession(session); overlay.active = true;
  const hud = { hudMsg: {}, hudTickets: {}, hudChips: {}, hudHigh: {} };
  const result = { payoutMult: 2, score: 300, cleared: true };
  overlay._settle(ARCADE_GAMES[0], result, hud);
  overlay._settle(ARCADE_GAMES[0], result, hud);
  assert.equal(session.wallet.balance, before + 10);
  assert.equal(session.arcadeData.lifetimePlays, 1);
  assert.equal(session.arcadeData.tickets, 5);
});
test("mixed slot payouts have accurate visible paytable labels", () => {
  const machine = MACHINES.find((m) => m.id === "tiger_and_dragon");
  const reels = ["tiger", "tiger", "dragon"].map((name) => machine.symbols.find((s) => s.name === name));
  assert.equal(calculatePayout(reels, 2, machine).win, 180);
  const row = paytableEntries(machine).find((entry) => entry.key === "tiger|tiger|dragon");
  assert.equal(row?.label, "Tiger, tiger, dragon");
  assert.deepEqual(row.symbols, ["tiger", "tiger", "dragon"]);
  assert.equal(row.pays, 90);
});
test("linked progressive pools preserve ineligible jackpots and reset eligible ones", () => {
  const machine = MACHINES.find((m) => m.id === "monte_carlo");
  const session = { progressivePools: { mandalay_linked: 300000 } };
  const crown = machine.symbols.find((s) => s.name === "crown");
  const reels = [crown, crown, crown];
  contributeToProgressive(session, machine, 5);
  assert.equal(tryJackpot(session, machine, reels, 1, 5), null);
  assert.equal(session.progressivePools.mandalay_linked, 300000.125);
  assert.equal(progressivePool(session, "mandalay_linked", machine.progressiveSeed), 300000);
  assert.equal(tryJackpot(session, machine, reels, 5, 5), 300000);
  assert.equal(session.progressivePools.mandalay_linked, machine.progressiveSeed);
});

/** A seated player whose wallet records what each spin did to it. */
function seated(machineId, tierId, chips) {
  const session = new PlayerSession();
  session.wallet.balance = chips;
  const runtime = { stakeTier: STAKE_TIERS[tierId], slots: { tier: STAKE_TIERS[tierId] } };
  sitDown(runtime, MACHINES.find((m) => m.id === machineId));
  return { session, runtime, spin: (bet, after) => playSpin(session, runtime.slots, runtime.stakeTier, bet, after) };
}

test("every spin moves the wallet by exactly its bet and its win", () => {
  for (const machine of MACHINES) {
    const { session, runtime, spin } = seated(machine.id, "high_limit", 2_000_000);
    const { minBet } = betLimits(session, machine, STAKE_TIERS.high_limit);
    for (let i = 0; i < 300; i += 1) {
      const before = session.wallet.balance;
      let afterStake = null;
      const out = spin(minBet, () => { afterStake = session.wallet.balance; });
      assert.equal(afterStake, before - minBet);
      assert.equal(session.wallet.balance, before - minBet + out.win);
      assert(Number.isInteger(out.win));
      if (out.win <= minBet) assert(["loss", "push"].includes(out.size));
    }
    assert.equal(runtime.slots.sessionNet, session.wallet.balance - 2_000_000);
  }
});
test("closing a slot machine in the middle of a spin settles it once", () => {
  const { session, runtime, spin } = seated("fortune", "standard", 10_000);
  session.rpg = { archetype: "weekend_warrior", archetypeChosen: true };
  const recorded = [];
  let stops = 0;
  const ctx = { session, runtime, recordActivityResult: (...args) => recorded.push(args), clearActivityVisit: noop, persist: noop };
  let bonuses = 0;
  let firstWin = null;
  for (let i = 0; i < 400; i += 1) {
    const out = spin(5);
    if (out.bonus) { bonuses += 1; assert.equal(out.bonus, Math.max(1, Math.round(out.win * 0.1))); }
    if (out.win && firstWin == null) firstWin = out.bonus;
  }
  assert.equal(bonuses, 1, "the first-win bonus is paid once");
  assert(firstWin > 0, "the first-win bonus belongs to the first win");
  runtime.slots.spinning = true;
  const settled = session.wallet.balance;
  teardownHostedView(ctx, "slots-play", { clearSlotsSpinTimers: () => { stops += 1; } });
  teardownHostedView(ctx, "slots-play", { clearSlotsSpinTimers: () => { stops += 1; } });
  assert.equal(session.wallet.balance, settled);
  assert.deepEqual(recorded, [["slots", settled - 10_000, 400]]);
  assert.equal(stops, 2);
});
test("an arcade voucher plays the machine minimum and leaves the jackpot alone", () => {
  const { session, runtime, spin } = seated("prima_fontana", "high_limit", 5_000);
  session.rpg = { flags: { arcade_slot_voucher: true } };
  const out = spin(250);
  assert.equal(out.voucher, true);
  assert.equal(out.bet, 20);
  assert.equal(session.wallet.balance, 5_000 + out.win);
  assert.equal(session.progressivePools?.bellagio_fontana, undefined);
  assert.equal(runtime.slots.lastBet, 250);
  assert.equal(spin(250).voucher, false);
});
test("a short balance never makes a small bet play for the jackpot", () => {
  const machine = MACHINES.find((m) => m.id === "beam_of_ra");
  const limits = betLimits({ wallet: { balance: 120 } }, machine, STAKE_TIERS.standard);
  assert.equal(limits.maxBet, 100);
  assert.equal(limits.qualifying, 100);
  const poor = betLimits({ wallet: { balance: 40 } }, machine, STAKE_TIERS.standard);
  assert.equal(poor.maxBet, 40);
  assert.equal(poor.qualifying, 100);
  assert(!betLadder(poor).includes(100));
});
test("spins that cannot be covered are refused and cost nothing", () => {
  const { session, spin } = seated("fortune", "standard", 12);
  for (const bet of [0, 3, 7.5, 13, 500]) assert.equal(spin(bet), null);
  assert.equal(session.wallet.balance, 12);
});
test("only more than the bet counts as a win", () => {
  const size = (win, bet, extra) => resultSize({ win, bet, ...extra });
  assert.equal(size(0, 5), "loss");
  assert.equal(size(5, 5), "push");
  assert.equal(size(5, 5, { voucher: true }), "win");
  assert.equal(size(20, 5), "win");
  assert.equal(size(75, 5), "big");
  assert.equal(size(500, 5), "mega");
  assert.equal(size(500, 5, { jackpot: true }), "jackpot");
});
test("a feature's story adds up to the prize it pays", () => {
  for (const machine of MACHINES.filter((m) => m.feature)) {
    const played = machineForTier(machine, "standard");
    for (let i = 0; i < 300; i += 1) {
      const f = rollFeature(played);
      const told = {
        wheel: () => machine.feature.segments[f.stop],
        pick: () => f.rounds.flatMap((r) => r.prizes.slice(0, r.picks)).reduce((a, b) => a + b, 0),
        freeGames: () => Math.max(machine.feature.atLeast, f.spins.reduce((a, s) => a + s.pays, 0)),
        holdSpin: () => f.steps.flat().reduce((a, c) => a + c.pays, 0) + (f.filled ? machine.feature.full : 0),
      }[f.kind]();
      assert.equal(told, f.multiple, machine.id);
      if (f.kind === "holdSpin") assert.equal(new Set(f.steps.flat().map((c) => c.cell)).size, f.steps.flat().length);
    }
  }
});
test("dining encounter gifts contribute to recorded session net once", () => {
  const session = new PlayerSession(); const before = session.wallet.balance;
  const sitting = createSitting("stripsteak");
  orderAndConsume(session, sitting, "ss_fries", "pace", () => 1);
  sitting.pendingEncounter = { id: "test_gift", title: "Gift", choices: [
    { id: "accept", label: "Accept", effect: { chips: 50 } },
  ] };
  assert(resolveEncounter(session, sitting, "accept").ok);
  settleSitting(session, sitting, 0);
  assert.equal(session.activityStats.dining.netWinnings, 32);
  assert.equal(session.wallet.balance - before, 32);
  settleSitting(session, sitting, 0);
  assert.equal(session.activityStats.dining.netWinnings, 32);
});
test("Breakout center hits keep sideways motion", () => {
  assert.equal(Math.abs(paddleBounceVx(0, 240)), 120);
  assert.equal(Math.abs(paddleBounceVx(0, -240)), 120);
  assert.equal(paddleBounceVx(0.5, 0), 180);
  assert.equal(paddleBounceVx(0.1, 0), 120);
});
test("Showgirl Beat ignores held-key auto-repeat", () => {
  // Note picks come from the CSPRNG (docs/js/secure-random.js): a constant 1
  // maps every note to index 1 (SNARE).
  const realGetRandomValues = globalThis.crypto.getRandomValues;
  globalThis.crypto.getRandomValues = (buf) => buf.fill(1);
  let lives = null; let ended = 0;
  const game = createShowgirlBeat(canvas, {
    onHud: (state) => { if (state.lives != null) lives = state.lives; },
    onEnded: () => { ended += 1; },
  });
  game.start();
  const onKey = listeners.get("keydown");
  onKey({ key: "z", repeat: false, preventDefault() {} });
  assert.equal(lives, 2, "one wrong press costs one life");
  for (let i = 0; i < 12; i += 1) {
    onKey({ key: "z", repeat: true, preventDefault() {} });
  }
  assert.equal(lives, 2, "auto-repeat must not cost more lives");
  assert.equal(ended, 0);
  game.stop();
  globalThis.crypto.getRandomValues = realGetRandomValues;
});
console.log(`${cases} arcade, slot, and dining regression cases passed.`);
