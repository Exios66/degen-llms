/**
 * Draws every landmark of the north half of the skyline at all three detail levels, without a browser, and checks that each
 * one is whole, reaches its real height and stays within its share of triangles.
 *
 *   node scripts/smoke-test-vegas-landmarks-north.mjs
 */
import assert from "node:assert/strict";
import { BUILDINGS } from "../docs/js/gfx/vegas/data.js";
import { CityBuilder } from "../docs/js/gfx/vegas/kit.js";
import { LANDMARKS_NORTH } from "../docs/js/gfx/vegas/landmarks-north.js";

const byKey = new Map(BUILDINGS.map((b) => [b.key, b]));
/** Triangles one landmark may cost, far, middle and near; and all of them together. */
const EACH = [320, 1700, 5200]; const TOGETHER = [6500, 22000, 48000];
/** How far a model may rise above its real height: roof signs, masts and what stands on a low casino, and the cranes over the Hard Rock's building site. */
const over = (key) => (key.startsWith("hard_rock") ? 70 : key.endsWith("_podium") ? 25 : 20);

const totals = [0, 0, 0];
for (const [key, draw] of Object.entries(LANDMARKS_NORTH)) {
  const b = byKey.get(key); assert(b, `${key} is not in data.js`);
  for (const detail of [0, 1, 2]) {
    const p = new CityBuilder(key); draw(p, b, detail); const at = p.solid.position; const where = `${key} at detail ${detail}`;
    assert(at.length && at.every(Number.isFinite), `${where}: broken corners`);
    assert(p.lamps.position.every(Number.isFinite), `${where}: broken lamps`);
    let top = 0; for (let i = 1; i < at.length; i += 3) top = Math.max(top, at[i]);
    assert(top > b.height - 6 && top < b.height + over(key), `${where}: ${top.toFixed(1)} m high, should be ${b.height}`);
    assert(p.triangles <= EACH[detail], `${where}: ${p.triangles} triangles`);
    totals[detail] += p.triangles;
  }
}
totals.forEach((n, detail) => assert(n <= TOGETHER[detail], `all at detail ${detail}: ${n} triangles`));
console.log(`vegas landmarks north: ${Object.keys(LANDMARKS_NORTH).length} buildings, ${totals.join(" / ")} triangles far / middle / near`);
