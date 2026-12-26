/**
 * Smoke checks for Pool Complex graphic overlay wiring on the web terminal.
 * Run: node scripts/smoke-test-pool-overlay.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const js = (rel) => pathToFileURL(path.join(root, "docs/js", rel)).href;
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const { PlayerSession } = await import(js("core.js"));
const {
  ensurePoolComplex,
  enterZone,
  playCatchWave,
  POOL_PRICES,
  POOL_ZONES,
} = await import(js("pool-complex.js"));
const { PoolComplexOverlay } = await import(js("PoolComplexOverlay.js"));

let failed = 0;
function check(cond, msg) {
  if (!cond) {
    console.error("FAIL:", msg);
    failed += 1;
  } else {
    console.log("ok:", msg);
  }
}

const indexHtml = read("docs/index.html");
check(indexHtml.includes('id="pool-overlay"'), "index.html mounts #pool-overlay");
check(indexHtml.includes("css/pool-overlay.css"), "index.html links pool-overlay.css");
check(indexHtml.includes("js/app.js"), "index.html boots app.js");

const appJs = read("docs/js/app.js");
check(appJs.includes("openPoolComplexVisual"), "app.js exports openPoolComplexVisual");
check(appJs.includes("ensurePoolOverlay"), "app.js exports ensurePoolOverlay");
check(appJs.includes("handlePoolOverlayClosed"), "pool Esc/close returns via handlePoolOverlayClosed");
const homeJs = read("docs/js/ui/home-renderers.js");
check(/name: "Mandalay Beach"[^\n]*openPoolComplexVisual\("hub"\)/.test(homeJs), "the casino floor lists the pool and opens its overlay");
check(appJs.includes("POOL_LAUNCH_ZONES"), "deep-link zone map present");
check(appJs.includes("applyDeepView"), "launch params open pool overlay");
check(appJs.includes("function mountBarOverlay"), "bar overlay still mounted beside pool");

const hotelUi = read("docs/js/hotel-ui.js");
check(hotelUi.includes("openPoolComplexVisual") || hotelUi.includes("ensurePoolOverlay"),
  "hotel-ui opens graphic overlay");
check(hotelUi.includes('returnView: "hotel-lobby"') || hotelUi.includes('returnView = "hotel-lobby"'),
  "hotel pool exit targets hotel lobby");

const amenitiesUi = read("docs/js/casino-amenities-ui.js");
check(/label: "Pool Complex"[^\n]*run: openPool\b/.test(amenitiesUi), "the amenities screen lists the pool and opens its overlay");
check(amenitiesUi.includes("openPoolComplexVisual") || amenitiesUi.includes("poolOverlay"),
  "amenities opens graphic overlay");

const poolUi = read("docs/js/pool-complex-ui.js");
check(poolUi.includes("ensurePoolOverlay") || poolUi.includes("openPoolComplexVisual"),
  "pool-complex-ui remounts overlay when needed");

const rpgHtml = read("docs/rpg/index.html");
check(rpgHtml.includes('id="pool-overlay"'), "RPG also mounts #pool-overlay");

const session = new PlayerSession({ chips: 5000 });
ensurePoolComplex(session);
check(Boolean(session.poolComplex), "pool complex state initialized");

const enter = enterZone(session, "wave_pool");
check(enter.ok, "enter wave pool zone");
check(session.poolComplex.visitedZones.includes("wave_pool"), "wave pool visited");

const beforeWave = session.wallet.balance;
const wave = playCatchWave(session);
check(session.wallet.balance === beforeWave - POOL_PRICES.wave + wave.payout, "a ride costs its ticket and pays what it says");
check(typeof wave.ok === "boolean" && typeof wave.message === "string", "catch-wave returns result");

check(Object.keys(POOL_ZONES).length >= 6, "all pool zones defined");
check(typeof PoolComplexOverlay === "function", "PoolComplexOverlay class exportable");

// Minimal DOM shim so PoolComplexOverlay.open/close can run under Node.
const bodyClass = new Set();
globalThis.document = {
  body: {
    classList: {
      add: (c) => bodyClass.add(c),
      remove: (c) => bodyClass.delete(c),
    },
  },
  createElement: (tag) => {
    const kids = [];
    const attrs = {};
    return {
      tagName: String(tag).toUpperCase(),
      children: kids,
      style: {},
      classList: { add() {}, remove() {}, toggle() {} },
      setAttribute(k, v) { attrs[k] = v; },
      getAttribute(k) { return attrs[k] ?? null; },
      appendChild(n) { kids.push(n); return n; },
      replaceChildren(...nodes) { kids.length = 0; kids.push(...nodes); },
      addEventListener() {},
      removeEventListener() {},
      focus() {},
      click() {},
      textContent: "",
      innerHTML: "",
      disabled: false,
      isConnected: false,
      contains: () => false,
      querySelector: () => null,
      querySelectorAll: () => [],
      append(...nodes) { kids.push(...nodes); },
      remove() {},
    };
  },
  createTextNode: (t) => ({ textContent: String(t) }),
};
globalThis.requestAnimationFrame = () => 0;
globalThis.cancelAnimationFrame = () => {};
globalThis.window = {
  addEventListener() {},
  removeEventListener() {},
  setTimeout: (fn) => { fn(); return 0; },
  clearTimeout() {},
  matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }),
};

const rootEl = globalThis.document.createElement("div");
const overlay = new PoolComplexOverlay(rootEl, {});
overlay.setSession(session);
overlay.open("hub");
check(overlay.active === true && overlay.zoneId === "hub", "overlay opens hub");
check(bodyClass.has("pool-overlay-active"), "body gets pool-overlay-active");
overlay.openZone("wave_pool");
check(overlay.zoneId === "wave_pool", "overlay switches to wave pool");
for (const zone of [...Object.keys(POOL_ZONES), "events"]) {
  overlay.openZone(zone);
  check(overlay.zoneId === zone && rootEl.children.length === 1, `${zone} draws`);
}
const beforeRope = session.wallet.balance;
overlay.openZone("beach_club");
check(session.wallet.balance === beforeRope && !session.poolComplex.flags.beach_club_pass, "walking up to the beach club charges nothing");
overlay.close();
check(overlay.active === false, "overlay closes");
check(!bodyClass.has("pool-overlay-active"), "body clears pool-overlay-active");

/* The wave pool's picture has to be an honest guide to the jump, and nothing in it may move like a machine. */
const { HOURS, RING, SWELL_SHAPE, WavePool, bow, project, surface } = await import(js("ui/wave-motion.js"));
const { FRAMES, frameFor, mirrored } = await import(js("ui/wave-pool-2d.js"));
const { SWELL_BEATS } = await import(js("ui/pool-games.js"));
const { SWELLS } = await import(js("pool-complex.js"));
const STEP = 1 / 120;
check(SWELL_BEATS.ripple === 640 && SWELL_BEATS.roller === 560 && SWELL_BEATS.giant === 490, "the beats of the three swells have not changed");

/** Water at the ring over one swell, with the chop taken off by a second pool that has no swell. */
function rideHeights(id, due, calm = false) {
  const pool = new WavePool({ calm, seed: 5 });
  const still = new WavePool({ calm, seed: 5 });
  pool.send(id, due);
  const heights = [];
  for (let t = 0; t < due + 1.5; t += STEP) { pool.step(STEP); still.step(STEP); heights.push(surface(pool, RING.x, RING.z) - surface(still, RING.x, RING.z)); }
  return heights;
}
for (const { id } of SWELLS) {
  let worst = 0; let dips = true;
  for (let beats = 2; beats <= 6; beats += 1) {
    const due = (beats * SWELL_BEATS[id]) / 1000;
    const heights = rideHeights(id, due);
    worst = Math.max(worst, Math.abs((heights.indexOf(Math.max(...heights)) + 1) * STEP - due));
    dips &&= Math.min(...heights.slice(0, Math.round(due / STEP))) < -0.01;
  }
  check(worst < 0.02, `${id}: the crest stands in the ring on the last beat (off by ${(worst * 1000).toFixed(0)} ms)`);
  check(dips, `${id}: the water draws back before the crest`);
}
check(SWELL_SHAPE.ripple.height < SWELL_SHAPE.roller.height && SWELL_SHAPE.roller.height < SWELL_SHAPE.giant.height, "the three swells are three sizes");

/** One jump: how high the guest goes, and whether every flight is a true arc. */
function jumpOf(grade, off, calm = false) {
  const pool = new WavePool({ calm, seed: 3 });
  const due = 1.96; let leapt = false; let top = -9; let under = false; let spray = 0; let bent = 0; let flew = false; const seen = new Set(); let before = [];
  pool.send("giant", due);
  for (let t = 0; t < due + 3.5; t += STEP) {
    if (!leapt && t >= due + off) { leapt = true; pool.leap(grade, -off); }
    pool.step(STEP);
    const { guest } = pool;
    seen.add(frameFor(guest));
    if (leapt) top = Math.max(top, guest.y);
    flew ||= guest.mode === "air";
    under ||= guest.mode === "under";
    if (guest.mode === "air") { before.push(guest.y); if (before.length > 2) { const [a, b, c] = before.slice(-3); bent = Math.max(bent, Math.abs((c - 2 * b + a) / STEP ** 2 + 9.8)); } } else before = [];
    for (let i = 7; i < pool.drops.length; i += 9) if (pool.drops[i] > 0) { spray += 1; break; }
  }
  return { pool, top, under, flew, spray, bent, seen, end: pool.guest.mode };
}
const played = { perfect: jumpOf("perfect", 0), good: jumpOf("good", 0.2), early: jumpOf("miss", -0.5), late: jumpOf("miss", 0.27) };
check(played.perfect.top > played.good.top + 0.3 && played.good.top > played.late.top, "a perfect jump goes higher than a good one, and a good one higher than a miss");
check(!played.perfect.under && !played.good.under && played.early.under && played.late.under, "only a miss puts the guest under");
check(played.perfect.bent < 6 && played.good.bent < 6, `a jump falls under one gravity all the way (${played.perfect.bent.toFixed(2)}, ${played.good.bent.toFixed(2)})`);
check(Object.values(played).every((p) => p.end === "float"), "every ride ends afloat");
check(Object.values(played).every((p) => [...p.seen].every((i) => Number.isInteger(i) && FRAMES[i])), "every pose has a cut-out");
const calmRide = jumpOf("perfect", 0, true);
check(calmRide.spray === 0 && calmRide.end === "float" && !calmRide.flew && !calmRide.under && played.perfect.flew, "less motion: no spray, no flight");
const calmHigh = Math.max(...rideHeights("giant", 1.96, true)); const fullHigh = Math.max(...rideHeights("giant", 1.96));
check(calmHigh < fullHigh * 0.4, `less motion: a low, slow swell (${calmHigh.toFixed(2)} of ${fullHigh.toFixed(2)} m)`);

{
  // Two minutes of nothing happening: the water at the ring must never come round to where it was.
  const pool = new WavePool({ seed: 2 }); const heard = [];
  for (let i = 0; i < 120 * 10; i += 1) { pool.step(0.1); heard.push(surface(pool, 0.4, 9)); }
  const mean = heard.reduce((a, b) => a + b, 0) / heard.length; const wave = heard.map((v) => v - mean); const power = wave.reduce((a, b) => a + b * b, 0) / wave.length;
  let again = 0;
  for (let lag = 40; lag < 600; lag += 1) { let sum = 0; for (let i = 0; i + lag < wave.length; i += 1) sum += wave[i] * wave[i + lag]; again = Math.max(again, sum / (wave.length - lag) / power); }
  check(again < 0.97, `the idle water does not loop (closest repeat ${(again * 100).toFixed(0)}%)`);
}
{
  const [u, v] = project(RING.x, 0, RING.z);
  check(Math.abs(u - 0.5) < 0.05 && v > 0.5 && v < 1, "the ring floats in the middle of the picture");
}
{
  // Left alone she does one thing and then another, for no fixed time, and drops it all when a swell comes.
  const pool = new WavePool({ seed: 4 }); const calm = new WavePool({ seed: 4, calm: true });
  const starts = []; const names = new Set(); const poses = new Set(); let last = null; let jump = 0; let was = null; let calmPaddles = false; let flipped = false;
  for (let t = 0; t < 90; t += STEP) {
    pool.step(STEP); calm.step(STEP);
    const { guest } = pool; const now = [guest.heading, guest.gaze[0], guest.act.paddle, guest.act.bask];
    if (guest.idle.name !== last) { last = guest.idle.name; if (last) { starts.push(t); names.add(last); } }
    if (was) jump = Math.max(jump, ...now.map((v, i) => Math.abs(v - was[i])));
    was = now; calmPaddles ||= calm.guest.act.paddle > 0.01; poses.add(frameFor(guest)); flipped ||= mirrored(guest);
  }
  const gaps = starts.slice(1).map((t, i) => t - starts[i]);
  check(["paddle", "bask", "gaze"].every((name) => names.has(name)) && Math.max(...gaps) - Math.min(...gaps) > 1.5, `a waiting guest paddles, basks and looks about, and not by the clock (${gaps.map((g) => g.toFixed(1)).join(", ")} s)`);
  check(jump < 0.06, `she eases from one to the next (largest step ${jump.toFixed(3)})`);
  check(!calmPaddles, "less motion: she does not paddle");
  check(poses.size >= 6 && flipped, "the flat picture has cut-outs for all of it, to both sides");
  let busy = 0;
  for (let seed = 1; seed <= 12; seed += 1) {
    const ride = new WavePool({ seed });
    for (let t = 0; t < 4 + seed * 0.7; t += STEP) ride.step(STEP);
    ride.send("giant", 2.45);
    for (let t = 0; t < 2.45; t += STEP) { ride.step(STEP); if (t > 1.2) busy = Math.max(busy, ride.guest.act.paddle, ride.guest.act.bask); }
  }
  check(busy < 0.2, `nobody is still paddling or basking when the wave arrives (${busy.toFixed(2)})`);
}
{
  // The flung lip is only for show: it must be gone before the crest is in the ring, or the jump would be timed to the wrong thing.
  const lips = {}; let atRing = 0;
  for (const [id, calm] of [["ripple", false], ["roller", false], ["giant", false], ["giant", true]]) {
    const pool = new WavePool({ seed: 6, calm }); pool.send(id, 2); let most = 0;
    for (let t = 0; t < 4; t += STEP) { pool.step(STEP); const now = pool.swells[0]?.now; if (!now) break; most = Math.max(most, now.lip); if (t > 1.93) atRing = Math.max(atRing, now.lip); }
    lips[id + (calm ? " calm" : "")] = most;
  }
  check(lips.ripple === 0 && lips.roller > 0.1 && lips.giant > lips.roller && lips["giant calm"] === 0, "a giant throws the biggest lip, a roller a smaller one, a ripple none, and none with less motion");
  check(atRing < 0.01 && bow(RING.x, 1) === 0 && bow(RING.x, -1) === 0, "neither the lip nor the bend of the crest moves the moment to jump");
}
{
  // Whoever dances in a still needs the empty place behind them, or the floor would dance too.
  const scenes = [...read("docs/js/ui/living-still.js").matchAll(/"(pool-[a-z_]+)": \{ (.*) \},?\n/g)];
  const dances = scenes.filter(([, , scene]) => (scene.match(/folk: (\[\[.*?\]\])/)?.[1] ? JSON.parse(scene.match(/folk: (\[\[.*?\]\])/)[1]) : []).some((who) => who[4] > 0.5));
  check(dances.length > 0 && dances.every(([, , scene]) => /bare: 1/.test(scene)) && scenes.filter(([, , scene]) => /bare: 1/.test(scene)).every(([, id]) => fs.existsSync(path.join(root, `docs/assets/venues/sets/${id}-bare.webp`))), "dancers in the pool's stills have the empty floor behind them");
}
check(HOURS.length === 4 && HOURS.every((_, i) => fs.existsSync(path.join(root, `docs/assets/venues/sets/pool-wave-${i}.webp`))) && fs.existsSync(path.join(root, "docs/assets/venues/sets/wave-guest.webp")), "the pool has a still for every hour, and the guest's cut-outs");

/* The ring toss: thrown, not slid, and it ends where the result says. */
const { FLIGHT, HOOP, PEGS, Toss, WATER } = await import(js("ui/ring-motion.js"));
const { pegSpot } = await import(js("ui/ring-toss-2d.js"));
for (const [i, peg] of PEGS.entries()) {
  const spot = pegSpot(i); const drawn = [[280, 515], [600, 235], [908, 272]][i];
  check(Math.hypot(spot.x - drawn[0], spot.y - drawn[1]) < 14, `peg ${i + 1}: the hoop flies to the peg in the still`);
  let ringers = true; let misses = true; let arcs = true;
  for (let seed = 1; seed <= 12; seed += 1) for (const how of [{ won: true, wide: false }, { won: false, wide: false }, { won: false, wide: true }]) for (const side of [-1, 1]) {
    const toss = new Toss(seed);
    toss.step(0.6);
    toss.throwAt(i, { ...how, side, wind: 0.2 });
    let top = -9; let wet = false;
    for (let t = 0; t < FLIGHT + 2.4; t += STEP) { toss.step(STEP); if (t < FLIGHT) top = Math.max(top, toss.hoop.y); wet ||= toss.hoop.mode === "sinking"; }
    arcs &&= top > peg.tip[1] + 0.15;
    if (how.won) ringers &&= !wet && Math.hypot(toss.hoop.x - peg.tip[0], toss.hoop.z - peg.tip[2]) < HOOP.r && Math.abs(toss.hoop.y - peg.rest) < 0.05 && toss.hoop.lean < 0.1;
    else misses &&= wet && toss.hoop.y < WATER && toss.hoop.seen < 0.05;
  }
  check(ringers, `peg ${i + 1}: a ringer comes to rest round the peg`);
  check(misses, `peg ${i + 1}: a miss ends in the water`);
  check(arcs, `peg ${i + 1}: every throw goes over the top`);
}

if (failed) {
  console.error(`\n${failed} smoke check(s) failed`);
  process.exit(1);
}
console.log("\nAll pool overlay smoke checks passed.");
