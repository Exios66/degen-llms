#!/usr/bin/env node
/**
 * Arcade Alley: catalog, prizes and what they cost the house, save round-trip,
 * redeem flags wired into Rewards and slots, and each cabinet played by its own
 * attract-mode pilot on slow, fast and uneven screens.
 */
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const js = (...p) => join(root, "docs", "js", ...p);

let failed = 0;
function check(cond, msg) {
  if (!cond) {
    console.error(`FAIL: ${msg}`);
    failed += 1;
  } else {
    console.log(`ok  — ${msg}`);
  }
}

const {
  ARCADE_GAMES, REDEEM_OFFERS, ticketsFromScore, payoutFromMult, runPrize, getArcadeGame,
} = await import(js("arcade/catalog.js"));
const {
  ArcadeState, ensureArcade, persistArcade, applyArcadeRedeemFlag,
  hasArcadeSlotVoucher, consumeArcadeSlotVoucher,
} = await import(js("arcade/state.js"));
const { PlayerSession } = await import(js("core.js"));
const { createStripCross } = await import(js("arcade/games/stripCross.js"));
const { createNeonInvaders } = await import(js("arcade/games/neonInvaders.js"));
const { createHighRollerBreakout } = await import(js("arcade/games/highRollerBreakout.js"));
const { createShowgirlBeat } = await import(js("arcade/games/showgirlBeat.js"));
const { ArcadeCabinetOverlay } = await import(js("arcade/ArcadeCabinetOverlay.js"));

check(ARCADE_GAMES.length === 4, "four starter cabinets");
check(ARCADE_GAMES.every((g) => g.cost >= 5 && g.cost <= 25), "play costs in 5–25 range");
check(
  ["strip_cross", "neon_invaders", "high_roller_breakout", "showgirl_beat"].every((id) => getArcadeGame(id)),
  "catalog ids match plan cabinets",
);
check(typeof createStripCross === "function", "Strip Cross factory");
check(typeof createNeonInvaders === "function", "Neon Invaders factory");
check(typeof createHighRollerBreakout === "function", "High-Roller Breakout factory");
check(typeof createShowgirlBeat === "function", "Showgirl Beat factory");
check(typeof ArcadeCabinetOverlay === "function", "ArcadeCabinetOverlay class");

check(ticketsFromScore(250) === 2, "ticketsFromScore base");
check(ticketsFromScore(250, { cleared: true }) === 4, "ticketsFromScore clear bonus");
check(ticketsFromScore(99_999, { cleared: true, per: 500, cap: 10 }) === 10, "ticketsFromScore stops at its cap");
check(payoutFromMult(10, 0.25) === 2, "payoutFromMult mid");
check(payoutFromMult(10, 9) === 5, "payoutFromMult capped at half the coin");
check(payoutFromMult(10, -1) === 0 && payoutFromMult(10, NaN) === 0, "payoutFromMult never negative");

const bestRate = Math.max(...REDEEM_OFFERS.filter((o) => o.kind === "chips").map((o) => o.amount / o.costTickets));
for (const game of ARCADE_GAMES) {
  const top = runPrize(game, { score: game.par * 100, cleared: true });
  const atPar = runPrize(game, { score: game.par });
  check(top.tickets === game.cost && top.tickets === atPar.tickets && top.payout === atPar.payout, `${game.id}: the prize stops growing at par`);
  check(top.payout + top.tickets * bestRate < game.cost, `${game.id}: a perfect run is worth ${(top.payout + top.tickets * bestRate).toFixed(2)} chips, less than its ${game.cost}`);
  check(runPrize(game, { score: 0 }).tickets === 0 && runPrize(game, { score: 0 }).payout === 0, `${game.id}: nothing for a score of nothing`);
}

const state = new ArcadeState();
state.recordPlay("strip_cross", 350, ticketsFromScore(350, { cleared: true }));
check(state.tickets === 5, "recordPlay awards tickets (3+2)");
check(state.highScores.strip_cross === 350, "high score stored");
check(state.lifetimePlays === 1, "lifetime plays bumped");

check(state.redeem("chips_50").ok === false && state.tickets === 5, "a prize that costs too much is refused");
state.tickets = 220;
const chip = state.redeem("chips_50");
check(chip.ok && chip.chips === 50, "chip pack redeem");
check(state.tickets === 95, "tickets deducted for chip pack");
check(state.redeem("keepsake_token").ok && !state.redeem("keepsake_token").ok && state.tickets === 65, "a keepsake is bought once");

const session = new PlayerSession({ playerName: "Arcade Smoke" });
session.rpg = { flags: {} };
session.rewards = {
  unlockedComps: ["welcome_drink"],
  redeemedComps: ["welcome_drink"],
  notifications: [],
};
session.rpg.flags.redeemed_welcome_drink = true;

const drink = state.redeem("welcome_refill", session);
check(drink.ok, "welcome drink refill redeem ok");
check(session.rpg.flags.arcade_drink_refill === true, "drink refill sets rpg flag");
check(session.rpg.flags.has_welcome_drink_comp === true, "welcome drink re-unlocked");
check(!session.rewards.redeemedComps.includes("welcome_drink"), "welcome_drink removed from redeemed");

const voucher = state.redeem("slot_voucher", session);
check(voucher.ok, "slot voucher redeem ok");
check(hasArcadeSlotVoucher(session), "slot voucher available");
check(consumeArcadeSlotVoucher(session) === true, "consume slot voucher once");
check(!hasArcadeSlotVoucher(session), "voucher gone after consume");
check(state.flags.arcade_slot_voucher === true, "shop still marks voucher owned");
check(state.redeem("slot_voucher", session).ok === false, "cannot re-buy owned voucher");

const roundTrip = ArcadeState.fromJSON(state.toJSON());
check(roundTrip.tickets === state.tickets, "toJSON/fromJSON tickets");
check(roundTrip.highScores.strip_cross === 350, "toJSON/fromJSON high scores");

persistArcade(session, roundTrip);
const ensured = ensureArcade(session);
check(ensured.lifetimePlays === 1, "ensureArcade round-trip via session.arcadeData");

const payload = session.toJSON();
check(payload.arcade && payload.arcade.tickets === ensured.tickets, "PlayerSession save includes arcade");
const restored = PlayerSession.fromJSON(payload);
check(restored.arcadeData?.highScores?.strip_cross === 350, "PlayerSession restore arcadeData");

for (let score = 1; score <= 14; score += 1) ensured.recordPlay("neon_invaders", score * 1000, 0, { name: "Jordan", level: score, at: score });
ensured.recordGrade("feathers:1", "B"); ensured.recordGrade("feathers:1", "D"); ensured.recordGrade("feathers:1", "A");
const kept = ArcadeState.fromJSON(JSON.parse(JSON.stringify(ensured.toJSON())));
check(kept.scoreboards.neon_invaders.map((r) => r.score / 1000).join() === "14,13,12,11,10,9,8,7,6,5", "the ten best runs are kept, highest first");
check(kept.grades["feathers:1"] === "A", "only a better grade replaces a grade");
const board = kept.board("neon_invaders");
check(board.length === 10 && board.every((r, i) => !i || board[i - 1].score >= r.score) && board[0].name === "Neon Ray", "house and player share one table in order");

const css = readFileSync(join(root, "docs", "css", "screens", "arcade.css"), "utf8");
check(css.includes(".arcade-overlay--open"), "arcade overlay CSS present");
check(/\.cab__screen \{[^}]*aspect-ratio: var\(--cab-w\) \/ var\(--cab-h\)/.test(css), "the picture keeps its own shape on every screen");
const html = readFileSync(join(root, "docs", "index.html"), "utf8");
check(html.includes('id="arcade-overlay"'), "#arcade-overlay mount in index.html");
check(html.includes("css/screens/arcade.css"), "arcade.css linked in index.html");

const core = readFileSync(js("core.js"), "utf8");
check(core.includes('floor: "Arcade Alley"'), "ACTIVITIES.arcade floor registered");
check(core.includes('"Arcade Alley"'), "FLOOR_ORDER includes Arcade Alley");

// ── The cabinets themselves ────────────────────────────────────────────────
{
  const { seeded } = await import(js("gfx/hash.js"));
  const { lanesFor, laneX } = await import(js("arcade/games/stripCross.js"));
  const { WALLS, wallSpeed } = await import(js("arcade/games/highRollerBreakout.js"));
  const { fireRate } = await import(js("arcade/games/neonInvaders.js"));
  const { Judge, REACH, WINDOWS, gradeFor } = await import(js("arcade/beat/stage.js"));
  const { BLUES_SONGS, LEVELS, REVUE_SONGS, chartFor, songLength } = await import(js("arcade/beat/songs.js"));

  let queued = null;
  let now = 0;
  globalThis.requestAnimationFrame = (fn) => { queued = fn; return 1; };
  globalThis.cancelAnimationFrame = () => { queued = null; };
  const pen = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => pen), set: () => true });
  const canvas = { getContext: () => pen };

  /** Play for `seconds` with the attract pilot on a screen whose frames last `frame()` ms. */
  function watch(make, frame, seconds, options = {}) {
    const real = globalThis.crypto.getRandomValues;
    const rng = seeded(77);
    globalThis.crypto.getRandomValues = (buf) => { for (let i = 0; i < buf.length; i += 1) buf[i] = Math.floor(rng() * 2 ** 32); return buf; };
    const run = make(canvas, {}, { auto: true, countdown: 0, listen: false, ...options });
    const { game } = run;
    const scores = [];
    const step = game.step.bind(game);
    game.step = (dt, input) => { step(dt, input); scores.push(game.status().score); };
    run.start();
    for (const until = now + seconds * 1000; now < until && queued && !game.over;) { const fn = queued; queued = null; now += frame(); fn(now); }
    run.stop();
    globalThis.crypto.getRandomValues = real;
    return { scores, game };
  }
  const wobble = seeded(3);
  for (const [id, make] of [["strip_cross", createStripCross], ["neon_invaders", createNeonInvaders], ["high_roller_breakout", createHighRollerBreakout], ["showgirl_beat", createShowgirlBeat]]) {
    const runs = [() => 1000 / 60, () => 1000 / 144, () => 1000 / 30, () => 8 + wobble() * 16].map((frame) => watch(make, frame, 40, { silent: true }));
    const n = Math.min(...runs.map((r) => r.scores.length));
    const same = runs.every((r) => r.scores.slice(0, n).every((score, i) => score === runs[0].scores[i]));
    check(n > 1500 && runs[0].scores[n - 1] > 0 && same, `${id}: 30, 60, 144 Hz and uneven screens play the same game (${n} steps, ${runs[0].scores[n - 1]} points)`);
  }

  const crowded = [];
  for (let level = 1; level <= 12; level += 1) {
    for (const lane of lanesFor(level)) {
      for (let t = 0; t < 60; t += 0.7) {
        const xs = Array.from({ length: lane.n }, (_, i) => laneX(lane, i, t)).sort((a, b) => a - b);
        if (xs.some((x, i) => i && x - xs[i - 1] < lane.w + 20)) crowded.push(`${level}/${lane.row}`);
      }
      if (laneX(lane, 0, 0) < -lane.w || lane.span < 480 + lane.w * 2) crowded.push(`${level}/${lane.row} pops`);
    }
  }
  check(!crowded.length, `strip_cross: vehicles never overlap and enter from off screen ${[...new Set(crowded)].join()}`);
  check(lanesFor(5)[0].speed > lanesFor(1)[0].speed, "strip_cross: later blocks are faster");

  const { game: invaders } = watch(createNeonInvaders, () => 1000 / 60, 1);
  const lowest = () => Math.max(...invaders.signs.map((s) => s.y));
  const top = lowest();
  invaders.pilot = () => {};
  invaders.dive = () => {}; invaders.enemyFire = () => {}; invaders.fire = () => {};
  let steps = 0;
  let outside = 0;
  for (; !invaders.over && steps < 120 * 240; steps += 1) {
    invaders.step(1 / 120, { left: false, right: false, fire: false, axis: 0, pointer: null });
    outside += invaders.signs.some((s) => s.x < 10 || s.x > 470) ? 1 : 0;
    if (steps === 1200) check(lowest() - top < 90, "neon_invaders: a wave cannot fall down the screen in ten seconds");
  }
  check(steps > 120 * 25 && invaders.over, `neon_invaders: an untouched wave takes ${(steps / 120).toFixed(0)} seconds to land, and landing ends the run`);
  check(outside === 0, "neon_invaders: the formation stays between the walls");
  check(fireRate(6) > fireRate(1), "neon_invaders: later waves fire more");
  check(WALLS.length >= 8 && wallSpeed(5) > wallSpeed(1), "high_roller_breakout: eight walls, each faster");

  for (const song of [...REVUE_SONGS, ...BLUES_SONGS]) {
    const charts = LEVELS.map((_, level) => chartFor(song, level));
    const lanes = song.drummer ? 3 : 4;
    const ordered = charts.every((chart) => chart.every((n, i) => (!i || n.t >= chart[i - 1].t) && n.lane >= 0 && n.lane < lanes && n.t > 0 && n.t < songLength(song)));
    check(ordered && charts[0].length > 30 && charts[0].length < charts[1].length && charts[1].length < charts[2].length, `${song.title}: ${charts.map((c) => c.length).join(", ")} notes across the three sets`);
    const doubled = charts.some((chart) => { const last = {}; return chart.some((n) => { const near = n.t - (last[n.lane] ?? -9) < 0.09; last[n.lane] = n.t; return near; }); });
    check(!doubled, `${song.title}: no lane asks for two hits at once`);
  }

  const chart = chartFor(REVUE_SONGS[0], 1);
  const play = (offset) => { const judge = new Judge(chart, 8000); for (const n of chart) judge.press(n.lane, n.t + offset); return judge; };
  check(play(0).score === 8000 && gradeFor(play(0).accuracy) === "S", "showgirl_beat: every note on the beat scores the full 8,000 and an S");
  check(play(0.07).counts.great === chart.length && play(-0.12).counts.good === chart.length, "showgirl_beat: early and late are judged alike by the timing windows");
  check(play(0.07).score < play(0).score && play(0.12).score < play(0.07).score, "showgirl_beat: worse timing scores less");
  check(REACH === WINDOWS.at(-1).within && new Judge(chart).press(chart[0].lane, chart[0].t + REACH + 0.01) === null, "showgirl_beat: outside the last window is a stray");
  const masher = new Judge(chart, 8000);
  for (let t = 0, next = 0; t < songLength(REVUE_SONGS[0]) && masher.crowd > 0; t += 0.05, next += 1) { masher.press(next % 4, t); masher.sweep(t); }
  check(masher.crowd <= 0, `showgirl_beat: hammering every key empties the house (${masher.score} points)`);
  const silent = new Judge(chart);
  check(silent.sweep(1e9).length === chart.length && silent.crowd === 0 && silent.score === 0, "showgirl_beat: playing nothing misses every note");
}

if (failed) {
  console.error(`\n${failed} check(s) failed`);
  process.exit(1);
}
console.log("\nAll arcade smoke checks passed.");
