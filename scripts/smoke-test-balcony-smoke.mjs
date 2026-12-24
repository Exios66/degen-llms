/**
 * The balcony: who gets one, what a smoke does, and what there is to see.
 * Run: node scripts/smoke-test-balcony-smoke.mjs
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const js = (rel) => pathToFileURL(path.join(root, "docs/js", rel)).href;

const { PlayerSession } = await import(js("core.js"));
const { ensureHotel, findReservation, useRoomKeyToDoor, upgradeRoom } = await import(js("hotel.js"));
const {
  canEnterBalconySmoke,
  startBalconyVisit,
  createBalconySitting,
  takeBalconyHit,
  closeBalconySitting,
  BALCONY_HIT_MAX,
  BALCONY_JOINT_ID,
  BALCONY_SIGHTS,
  attachBalconySmokeToSession,
  lookAtSight,
  sightNow,
} = await import(js("balcony-smoke.js"));
const { CONSUMABLE_POTENCY } = await import(js("intoxication-effects.js"));
const { MS_PER_GAME_DAY } = await import(js("world-cycle.js"));
const { flight, balconyRail } = await import(js("ui/balcony-art.js"));
const { SIGHTS, framing } = await import(js("ui/city-scene.js"));
const { BUILDINGS, PLACES, sight: angles } = await import(js("gfx/vegas/data.js"));
const { hourAt, PHASE_CLOCK } = await import(js("gfx/vegas/hours.js"));
const { ROOM_DECISIONS } = await import(js("room-amenities.js"));

let failed = 0;
function check(cond, msg) {
  if (!cond) {
    console.error("FAIL:", msg);
    failed += 1;
  } else {
    console.log("ok:", msg);
  }
}

check(Boolean(CONSUMABLE_POTENCY[BALCONY_JOINT_ID]), "balcony joint consumable registered");
check(!ROOM_DECISIONS.balcony_smoke_pov?.roomTypes, "POV decision available for all balcony rooms");

const session = new PlayerSession({ chips: 20000 });
ensureHotel(session);
check(!canEnterBalconySmoke(session).ok, "blocked before room access");

findReservation(session);
useRoomKeyToDoor(session);
check(canEnterBalconySmoke(session).ok, "standard room + door opens balcony POV");

session.wallet.credit(1000, "blackjack", "win");
upgradeRoom(session, "suite");
useRoomKeyToDoor(session);
check(canEnterBalconySmoke(session).ok, "suite + door opens balcony POV");

const started = startBalconyVisit(session);
check(started.ok, "start balcony visit");
const sitting = createBalconySitting(session);
for (let i = 0; i < BALCONY_HIT_MAX; i += 1) {
  const hit = takeBalconyHit(session, sitting);
  check(hit.ok, `hit ${i + 1}`);
}
check(sitting.hits === BALCONY_HIT_MAX, "max hits reached");
const closed = closeBalconySitting(session, sitting);
check(closed.ok && session.balconySmoke.lifetimeHits >= BALCONY_HIT_MAX, "ledger updated");
check(session.balconySmoke.eggs.includes("high_roller_haze"), "high roller haze egg");

check(!takeBalconyHit(session, sitting).ok, "nothing left to smoke afterwards");

const found = BALCONY_SIGHTS.map((sight) => lookAtSight(session, sight.id).egg);
check(found.at(-1) === "whole_strip" && found.slice(0, -1).every((egg) => egg === null), "seeing every sight is remembered at the last one");
check(lookAtSight(session, BALCONY_SIGHTS[0].id).egg === null && !lookAtSight(session, "the_moon").ok, "and only once");
check(BALCONY_SIGHTS.every(({ at }) => at.every((share) => share > 0.05 && share < 0.95)), "every sight is inside the picture");
const reloaded = new PlayerSession({ chips: 10 });
attachBalconySmokeToSession(reloaded, JSON.parse(JSON.stringify({ balconySmoke: session.balconySmoke })));
check(reloaded.balconySmoke.sights.length === BALCONY_SIGHTS.length && reloaded.balconySmoke.eggs.length === 2, "what you saw survives a save");
attachBalconySmokeToSession(reloaded, { balconySmoke: { visits: 3, eggs: ["high_roller_haze"] } });
check(reloaded.balconySmoke.sights.length === 0 && reloaded.balconySmoke.visits === 3, "older saves still open");

attachBalconySmokeToSession(reloaded, { balconySmoke: { sights: ["pyramid", "fountains"] } });
check(reloaded.balconySmoke.sights.every((id) => BALCONY_SIGHTS.some((sight) => sight.id === id)) && reloaded.balconySmoke.sights.length === 2, "sights from older saves still count");

// The four hours: dawn, midday, neon dusk and late night.
const atHour = (hour) => { session.worldCycle.clockAnchorMs = Date.now() - (hour * 0.25 + 0.05) * MS_PER_GAME_DAY; };
const skies = PHASE_CLOCK.map((clock) => hourAt(clock));
const stills = ["balcony", "balcony-top"].map((id) => [0, 1, 2, 3].map((hour) => readFileSync(path.join(root, `docs/assets/venues/sets/${id}-${hour}.webp`))));
check(new Set(stills.flat().map((file) => file.toString("base64"))).size === 8, "each hour has its own view, and the penthouse its own four");
check(stills.flat().every((file) => file.length < 130_000), "and none of them is a heavy picture");
check(skies.every(({ moon, moonAt }, hour) => (moon > 0 && moonAt.height > 20) === (hour === 3)), "the moon is high at night only");
check(skies.every(({ lamps }, hour) => (lamps > 0.6) === (hour >= 2)), "the pyramid's beam and the lights are on at dusk and at night only");
check(skies.every(({ sunAt }, hour) => (Math.abs(sunAt.height) < 12) === (hour === 0 || hour === 2)), "a low sun at dawn and at dusk");
check([flight(), balconyRail(1), balconyRail(0)].every((view) => !/undefined|NaN/.test(view)), "nothing is missing from a view");

// Every ring lies on the real thing: its bearing and height from this very floor, through the camera that takes the picture.
for (const [id, spot] of [["balcony", "at"], ["balcony-top", "top"]]) {
  const [place, { eye, bearing, fov, up }] = framing(id); const from = { ...PLACES[place], eye }; const [w, h] = SIGHTS[id].size; const rad = Math.PI / 180; const lens = h / 2 / Math.tan((fov / 2) * rad);
  const seen = (azimuth, height) => {
    const [a, e, u] = [(azimuth - bearing) * rad, height * rad, up * rad]; const [x, y, z] = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
    const deep = z * Math.cos(u) + y * Math.sin(u); return [0.5 + ((x / deep) * lens) / w, 0.5 - (((y * Math.cos(u) - z * Math.sin(u)) / deep) * lens) / h];
  };
  for (const entry of BALCONY_SIGHTS.filter(({ key }) => key)) {
    const { left, right, foot, top } = angles(from, BUILDINGS.find(({ key }) => key === entry.key)); const [x, y] = entry[spot];
    const [x0, y0] = seen(left, top); const [x1, y1] = seen(right, foot);
    check(x > x0 - 0.01 && x < x1 + 0.01 && y > y0 - 0.01 && y < y1 + 0.01, `${id}: the ring is on ${entry.name.toLowerCase()} (${[x0, x, x1].map((v) => v.toFixed(3))}; ${[y0, y, y1].map((v) => v.toFixed(3))})`);
  }
}
const NIGHT_WORDS = /tonight|beam cuts|headliner tonight|moths live|last flight/i;
for (const hour of [0, 1, 2, 3]) {
  atHour(hour);
  const heard = Array.from({ length: BALCONY_HIT_MAX * 2 }, (_, i) => takeBalconyHit(session, { roomNumber: i, hits: i % BALCONY_HIT_MAX, closed: false }).message);
  const seen = BALCONY_SIGHTS.map((sight) => `${sightNow(session, sight).name} ${lookAtSight(session, sight.id).message}`);
  check([...heard, ...seen].some((words) => NIGHT_WORDS.test(words)) === (hour >= 2), `the words agree with the sky at hour ${hour}`);
}

if (failed) {
  console.error(`\n${failed} smoke check(s) failed`);
  process.exit(1);
}
console.log("\nAll balcony checks passed.");
