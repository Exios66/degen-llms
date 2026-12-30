/**
 * The real skyline's data: does the city still stand where it stands?
 * Expected bearings and distances come from public coordinates, heights from published figures, not from data.js itself.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BUILDINGS, PROFILES, GUITAR, CRANES, FILL, fillAt, ROADS, RIDGES, ridgeAt, ridgesFor, PLACES, onBoulevard, sight } from "../docs/js/gfx/vegas/data.js";
import { STRIP_DESTINATIONS } from "../docs/js/strip-destinations.js";

const file = readFileSync(new URL("../docs/js/gfx/vegas/data.js", import.meta.url), "utf8");
const byKey = new Map(BUILDINGS.map((b) => [b.key, b]));
const get = (key) => byKey.get(key) ?? assert.fail(`${key} is missing`);
const near = (value, want, by, what) => assert.ok(Math.abs(value - want) <= by, `${what}: ${value.toFixed(2)}, expected ${want} within ${by}`);
const turn = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
const from = (place, key) => sight(PLACES[place], get(key));

// The file itself
assert.ok(file.length < 70000, `data.js is ${file.length} bytes`);
assert.match(file, /OpenStreetMap contributors/); assert.match(file, /Open Database License/);
assert.equal(byKey.size, BUILDINGS.length, "a building key is used twice");

// Every building can be drawn
for (const b of BUILDINGS) {
  const numbers = [b.x, b.y, b.ground, b.height, b.floors, ...b.outline];
  assert.ok(numbers.every(Number.isFinite), `${b.key} has a number missing`);
  assert.ok(b.height > 0 && b.height <= 351 && (b.base ?? 0) < b.height, `${b.key} is ${b.height} m high`);
  assert.ok(b.outline.length >= 6 && b.outline.length % 2 === 0, `${b.key} has no outline`);
  let area = 0;
  for (let i = 0, n = b.outline.length; i < n; i += 2) area += b.outline[i] * b.outline[(i + 3) % n] - b.outline[(i + 2) % n] * b.outline[i + 1];
  assert.ok(area > 0, `${b.key}'s outline does not run anticlockwise`);
}
assert.ok(PROFILES.strat && PROFILES.eiffel && GUITAR.length > 5 && CRANES.length);

// Heights as published, in metres
for (const [key, height, by] of [
  ["mandalay_tower", 146, 1], ["w_tower", 148, 1], ["luxor_pyramid", 107, 1], ["strat", 350, 2], ["eiffel", 165, 3], ["high_roller", 168, 1],
  ["sphere", 112, 1], ["fontainebleau", 224, 3], ["resorts_world", 205, 2], ["wynn", 187, 3], ["cosmo_boulevard", 184, 4], ["guitar", 201, 13], ["allegiant", 69, 2],
]) near(get(key).height, height, by, `${key} height`);

// Where things stand on the ground, from public coordinates
const KX = 111320 * Math.cos((36.1 * Math.PI) / 180), KY = 110950;
for (const [key, lat, lon, by] of [
  ["strat", 36.1474, -115.1555, 60], ["high_roller", 36.1174, -115.1681, 25], ["sphere", 36.1212, -115.162, 60], ["eiffel", 36.1125, -115.1727, 60],
  ["luxor_pyramid", 36.0955, -115.1759, 60], ["allegiant", 36.0908, -115.1833, 60], ["circa_podium", 36.1713, -115.1452, 90],
]) near(Math.hypot(get(key).x - (lon + 115.1745) * KX, get(key).y - (lat - 36.0915) * KY), 0, by, `${key} is off its place by`);

// The top of Mandalay Bay, looking north: left to right as in the photographs
const row = ["luxor_pyramid", "nyny_empire", "eiffel", "high_roller", "strat", "sphere", "mgm_grand", "ballpark"].map((key) => ((from("foundation_room", key).bearing + 180) % 360) - 180);
assert.deepEqual(row, [...row].sort((a, b) => a - b), "the Strip is out of order from the Foundation Room");
near(from("foundation_room", "strat").distance, 6300, 60, "the Strat's distance");
near(from("foundation_room", "strat").bearing, 16, 0.5, "the Strat's bearing");
assert.ok(from("foundation_room", "luxor_pyramid").top < -4, "the pyramid is below the Foundation Room");
assert.ok(from("foundation_room", "strat").top > 1, "the Strat rises above the horizon");

// The wave pool, the front, the stadium side: three different skies
const pool = from("mandalay_beach", "mandalay_tower");
near(pool.bearing, 21.9, 2, "the gold tower from the beach"); assert.ok(pool.top > 24 && (pool.right - pool.left + 360) % 360 > 30, "the gold tower does not loom over the beach");
assert.ok(turn(pool.bearing, PLACES.mandalay_beach.bearing) > 140, "a guest who looks over the water has the tower at his back, as in the photographs");
const hall = from("mandalay_beach", "mandalay_convention"); assert.ok(hall.left < 225 && hall.right > 240 && hall.top > 3 && hall.top < 9, "the convention centre is not behind the wave wall");
assert.ok(turn(from("mandalay_beach", "w_tower").bearing, 329.7) < 2); assert.ok(turn(from("mandalay_beach", "allegiant").bearing, 274) < 3);
assert.ok(turn(PLACES.front_drive.bearing, 90) < 10, "the front doors look east");
assert.ok(from("ultra_arena", "allegiant").top > 9 && turn(from("ultra_arena", "allegiant").bearing, PLACES.ultra_arena.bearing) < 15, "the stadium is not across from the arena");

// Every place is outside the walls, on the map; street level falls towards downtown
const inside = (b, x, y) => { let hit = false; for (let i = 0, n = b.outline.length, j = n - 2; i < n; j = i, i += 2) { const [ax, ay, bx, by] = [b.outline[i] + b.x, b.outline[i + 1] + b.y, b.outline[j] + b.x, b.outline[j + 1] + b.y]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit; } return hit; };
for (const [key, p] of Object.entries(PLACES)) {
  assert.ok([p.x, p.y, p.ground, p.eye, p.bearing].every(Number.isFinite) && p.eye > 0 && p.bearing >= 0 && p.bearing < 360, `${key} is not a viewpoint`);
  assert.ok(RIDGES[ridgesFor(p)], `${key} has no mountains`);
  const wall = BUILDINGS.find((b) => !b.base && b.ground + b.height > p.ground + p.eye && inside(b, p.x, p.y));
  assert.ok(!wall, `${key} stands inside ${wall?.key}`);
}
for (const id of Object.keys(STRIP_DESTINATIONS)) assert.ok(PLACES[`dest_${id}`] && PLACES[`dest_${id}_out`], `the limousine's stop ${id} has no viewpoint`);
assert.ok(get("strat").ground < -10 && get("circa").ground < get("strat").ground, "the valley does not fall towards downtown");

// Mountains: highest to the west and north-west, flat to the south-east, none missing
const edge = (bearing) => Math.max(...[0, 1, 2].map((layer) => ridgeAt("south", layer, bearing)));
for (const [key, stand] of Object.entries(RIDGES)) assert.ok(stand.layers.length === 3 && stand.layers.every((l) => l.length === 720), `${key}'s horizon is not half a degree a step`);
assert.ok(edge(293) > 2.8 && edge(245) > 2.8 && edge(59) > 1.2, "Charleston, Potosi or Frenchman Mountain is missing");
assert.ok(edge(330) < 1.5 && edge(80) < 1, "there are mountains where the valley is open");
for (let a = 0; a < 360; a += 0.5) assert.ok(edge(a) > -0.5 && edge(a) < 4.5, `the horizon jumps at ${a}`);
near(ridgeAt("south", 0, 359.9), ridgeAt("south", 0, 0.1), 0.1, "the horizon's seam");

// City and roads
assert.ok(FILL.rows.length === FILL.ny && FILL.rows.every((r) => r.length === FILL.nx));
let built = 0;
for (let r = 0; r < FILL.ny; r++) for (let c = 0; c < FILL.nx; c++) { const f = fillAt(c, r); assert.ok(f.cover >= 0 && f.cover <= 1 && (f.cover === 0 || (f.height > 0 && f.height < 40)), `cell ${c}, ${r}`); built += f.cover > 0.1; }
assert.ok(built > FILL.nx * FILL.ny * 0.5, "the city is empty");
assert.ok(ROADS.every((r) => r.width > 0 && r.line.length >= 4 && r.line.every(Number.isFinite)));
assert.equal(ROADS.filter((r) => r.kind === "runway").length, 7);
assert.ok(ROADS[0].kind === "strip" && turn(onBoulevard(0).bearing, 0) < 3 && turn(onBoulevard(6000).bearing, 27) < 5 && turn(onBoulevard(6000, true).bearing, 207) < 5, "the Boulevard turns north-east past Sahara Avenue");

console.log(`vegas data: ${BUILDINGS.length} buildings, ${Object.keys(PLACES).length} viewpoints, all in place`);
