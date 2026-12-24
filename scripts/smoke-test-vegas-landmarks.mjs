/**
 * Builds every model of the skyline's south half at each level of detail and checks that it is where data.js says it is.
 *
 *   node scripts/smoke-test-vegas-landmarks.mjs
 */
import assert from "node:assert/strict";
import { BUILDINGS } from "../docs/js/gfx/vegas/data.js";
import { CityBuilder, CITY_HOURS, lightCity, CITY, wallsOf } from "../docs/js/gfx/vegas/kit.js";
import { EXTRAS_SOUTH, LANDMARKS_SOUTH, drawBuilding } from "../docs/js/gfx/vegas/landmarks-south.js";

const byKey = new Map(BUILDINGS.map((b) => [b.key, b]));
for (const key of Object.keys(LANDMARKS_SOUTH)) assert.ok(byKey.has(key), `${key} has a model but no place in data.js`);
const south = BUILDINGS.filter((b) => b.y < 2150);
const plain = south.filter((b) => !LANDMARKS_SOUTH[b.key]).map((b) => b.key);

/** What a builder has made: nothing broken, and its extent. */
function extent(p, name) {
  for (const [part, values] of [...Object.entries(p.solid), ...Object.entries(p.lamps)]) for (const v of values) if (!Number.isFinite(v)) assert.fail(`${name}: a ${part} that is not a number`);
  const low = [Infinity, Infinity, Infinity]; const high = low.map((v) => -v); const { position } = p.solid;
  for (let i = 0; i < position.length; i += 1) { low[i % 3] = Math.min(low[i % 3], position[i]); high[i % 3] = Math.max(high[i % 3], position[i]); }
  return { low, high };
}

/** Taller than the block on the map, on purpose: the small towers of the castle, and the tops of the cranes. */
const TALLER = { excalibur_keep_ne: 20, excalibur_keep_sw: 20, ballpark: 40 };

const total = [0, 0, 0];
for (const detail of [0, 1, 2]) for (const b of BUILDINGS) {
  if (b.y >= 2150 && detail) continue;
  const p = new CityBuilder(b.key); p.place({ key: b.key }, () => drawBuilding(p, b, detail)); const name = `${b.key} at detail ${detail}`;
  const { low, high } = extent(p, name); if (b.y < 2150) total[detail] += p.triangles;
  assert.equal(p.detail, 2, `${name}: leaves the builder at another detail`);
  const top = Math.max(b.mast ?? 0, b.height) + (TALLER[b.key] ?? 0);
  assert.ok(high[1] <= top + 16 && high[1] >= b.height * 0.7, `${name}: ${high[1].toFixed(1)} m high, not ${top}`);
  assert.ok(low[1] >= -4, `${name}: ${low[1].toFixed(1)} m below its ground`);
  const xs = b.outline.filter((_, i) => !(i % 2)); const ys = b.outline.filter((_, i) => i % 2); const room = b.key === "ballpark" ? 60 : 14;
  assert.ok(low[0] >= Math.min(...xs) - room && high[0] <= Math.max(...xs) + room && -high[2] >= Math.min(...ys) - room && -low[2] <= Math.max(...ys) + room, `${name}: reaches out of its footprint`);
}
for (const [name, extra] of Object.entries(EXTRAS_SOUTH)) for (const detail of [0, 1, 2]) { const p = new CityBuilder(name); extra.build(p, detail); extent(p, name); }

// Far away the whole half must cost less than the old skyline did (13,000 triangles), and near by it may cost three times that.
assert.ok(total[0] < 10000 && total[1] < 24000 && total[2] < 42000, `the south half costs ${total.join(", ")} triangles`);

// Two draw calls, however many buildings.
const all = new CityBuilder("all"); for (const b of south) all.place({ key: b.key, at: [b.x, b.ground, -b.y] }, () => drawBuilding(all, b, 1));
assert.deepEqual(all.finish().buckets.map((q) => q.material.name), ["vegas-wall", "vegas-light"]);

// The parts of a resort light up together, and different resorts do not.
const seedOf = (key) => { const p = new CityBuilder(); let seed; p.place({ key }, () => { seed = p.seed; }); return seed; };
assert.ok(Math.abs(seedOf("mgm_grand") - seedOf("mgm_podium")) < 0.02); assert.ok(new Set(south.map((b) => Math.floor(seedOf(b.key) * 61))).size > 20);

// Walls look the way the compass says, and the sun is in the south at noon whichever way the room looks.
assert.deepEqual(wallsOf([[0, 0], [10, 0], [10, 10], [0, 10]]).map((w) => Math.round(w.face) % 360), [180, 90, 0, 270]);
lightCity(CITY_HOURS[1], 180); assert.ok(CITY.uSunAt.value.z < -0.5, "a room that looks south has the noon sun ahead"); lightCity(CITY_HOURS[1], 0); assert.ok(CITY.uSunAt.value.z > 0.5);

console.log(`south half: ${Object.keys(LANDMARKS_SOUTH).length} models, ${plain.length} plain buildings, ${total.join(" / ")} triangles far / middle / near`);
