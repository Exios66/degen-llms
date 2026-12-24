#!/usr/bin/env node
/**
 * The Las Vegas round every outdoor room and window (docs/js/gfx/vegas/view.js): each place within its triangles and its three draw calls, the right
 * buildings in sight and the hidden ones left out, bearings true, and the hours of the day (hours.js) without a jump and with the sun where it stands.
 */
import assert from "node:assert/strict";
import { BUILDINGS, PLACES, sight } from "../docs/js/gfx/vegas/data.js";
import { FRAMES, cityView } from "../docs/js/gfx/vegas/view.js";
import { PHASE_CLOCK, applyHour, hourAt, newHour } from "../docs/js/gfx/vegas/hours.js";
import { SKY } from "../docs/js/gfx/kit.js";
import { CITY } from "../docs/js/gfx/vegas/kit.js";
import { RoomLight, lightAt, resolveTheme } from "../docs/rpg/js/world3d/themes.js";
import { ROOMS } from "../docs/rpg/js/world3d/rooms/index.js";

let passed = 0;
const check = (name, fn) => { fn(); passed += 1; console.log(`  ok  ${name}`); };
const views = Object.fromEntries(Object.keys(PLACES).map((k) => [k, cityView(k, { quality: "medium" })]));
const sees = (place, ...keys) => { for (const k of keys) assert(views[place].seen.includes(k), `${place} should see ${k}`); };
const not = (place, ...keys) => { for (const k of keys) assert(!views[place].seen.includes(k), `${place} should not see ${k}`); };

check("every place keeps to its triangles and three draw calls", () => {
  for (const [k, v] of Object.entries(views)) {
    assert(v.triangles <= 14000, `${k}: ${v.triangles} triangles`); assert(v.triangles > 2000, `${k} is empty`); assert(v.prop.buckets.length <= 3, k); assert.equal(v.group.children.length, v.prop.buckets.length);
    for (const { geometry } of v.prop.buckets) for (const [name, { array }] of Object.entries(geometry.attributes)) for (let i = 0; i < array.length; i += 1) if (!Number.isFinite(array[i])) assert.fail(`${k}: ${name} has a hole`);
  }
});
check("each quality has its budget", () => {
  const most = { low: 9000, medium: 14000, high: 26000, ultra: 42000 }; let last = 0;
  for (const [quality, cap] of Object.entries(most)) { const v = cityView("foundation_room", { quality }); assert(v.triangles <= cap, `${quality}: ${v.triangles}`); assert(v.triangles > last); last = v.triangles; v.dispose(); }
});
check("over the wave pool stand the convention centre and the stadium, the towers and the Strip are at your back", () => { sees("mandalay_beach", "mandalay_convention", "allegiant"); not("mandalay_beach", "mandalay_tower", "strat", "eiffel", "paris", "venetian"); });
check("the deck behind the wave wall sees the two gold towers and the pyramid's tip, and no more of the Strip", () => {
  const { seen } = cityView({ x: -145, y: -222, ground: 3, eye: 2, bearing: 15 }, { quality: "medium", lens: 0.42, dip: 8 }); for (const k of ["mandalay_tower", "w_tower", "luxor_pyramid"]) assert(seen.includes(k), k); for (const k of ["strat", "eiffel", "paris", "venetian"]) assert(!seen.includes(k), k);
});
check("the front doors look at the airport side, away from the Strip", () => {
  const { seen } = cityView("front_drive", { fov: 70 }); for (const k of ["mandalay_tower", "luxor_pyramid", "bellagio", "strat", "eiffel"]) assert(!seen.includes(k), k);
  assert(!views.front_drive.seen.includes("mandalay_tower"), "the hotel is behind you");
});
check("the top floor sees all the way up the Boulevard", () => sees("foundation_room", "luxor_pyramid", "strat", "sphere"));
check("the pavement across the road faces the hotel, with Luxor to the right", () => sees("strip_sidewalk", "mandalay_tower", "luxor_pyramid"));
check("Bellagio's door faces Paris over the lake", () => { sees("dest_bellagio_out", "eiffel"); not("dest_bellagio_out", "bellagio"); });
check("nobody sees the building they stand in", () => { for (const [k, v] of Object.entries(views)) for (const key of v.seen) { const b = BUILDINGS.find((q) => q.key === key); assert(sight(v.place, b).distance > 5, `${k} stands in ${key}`); } });
check("things stand where the map has them, whatever the lens does to their size", () => {
  const strat = BUILDINGS.find((b) => b.key === "strat"); const place = { ...PLACES.foundation_room, bearing: 0 };
  for (const lens of [1, 0.5]) {
    const v = cityView({ ...place, x: strat.x, y: strat.y - 1500 }, { lens, blocks: false, cars: false, lamps: false, ridges: false, floor: false, planes: false, palms: false, omit: BUILDINGS.map((b) => b.key).filter((k) => k !== "strat") });
    const { array } = v.prop.buckets[0].geometry.attributes.position; let top = -Infinity; let at = null; for (let i = 0; i < array.length; i += 3) if (array[i + 1] > top) { top = array[i + 1]; at = [array[i], -array[i + 2]]; }
    assert(Math.abs(at[0]) < 6, `the mast is ${at[0]} m off the middle`); assert(Math.abs(at[1] * lens - 1500) < 8, `${at[1]}`);
    assert(Math.abs(top - (strat.ground + (strat.mast ?? strat.height) - place.ground - place.eye)) < 6, `the mast reaches ${top}`); v.dispose();
  }
});
check("`omit` leaves out what the room builds itself", () => { const v = cityView("strip_sidewalk", { omit: ["mandalay_*", "luxor_pyramid"] }); assert(!v.seen.some((k) => k.startsWith("mandalay_") || k === "luxor_pyramid")); v.dispose(); });
check("frames name real places, with sane numbers", () => { for (const [k, { lens, dip = 0, rise = 1 }] of Object.entries(FRAMES)) { assert(PLACES[k], k); assert(lens > 0.2 && lens <= 1 && dip >= 0 && dip < 40 && rise === 1, k); } });
check("a view gives back its place, and level() rights a lowered horizon", () => { const v = cityView("strip_luxor"); assert.equal(v.bearing, PLACES.strip_luxor.bearing); v.level(1); assert(Math.abs(v.group.rotation.x * 180 / Math.PI - v.frame.dip) < 1e-6); v.level(0); assert.equal(v.group.rotation.x, 0); v.dispose(); });
check("the day turns without a jump, midnight included", () => {
  const n = 1440; const read = (h) => [h.sunAt.height, h.moonAt.height, h.power / 4, h.fill / 2, h.lamps, h.neon, h.stars, ...["top", "mid", "low", "sun", "light", "sky", "earth", "haze", "glow"].flatMap((c) => h[c].toArray())];
  let old = read(hourAt(1 - 1 / n)); const h = newHour();
  for (let i = 0; i <= n; i += 1) { const now = read(hourAt((i % n) / n, h)); now.forEach((v, k) => { assert(Number.isFinite(v)); assert(Math.abs(v - old[k]) < (k < 2 ? 1.5 : 0.09), `field ${k} jumps at ${i / n}: ${old[k]} to ${v}`); }); old = now; }
});
check("the sun rises in the east-south-east and sets in the west-south-west", () => {
  let up = null; let down = null; let last = hourAt(0).sunAt.height;
  for (let i = 1; i < 2880; i += 1) { const { azimuth, height } = hourAt(i / 2880).sunAt; if (last < 0 && height >= 0) up = azimuth; if (last >= 0 && height < 0) down = azimuth; last = height; }
  assert(up > 105 && up < 125, `rises at ${up}`); assert(down > 235 && down < 255, `sets at ${down}`);
});
check("the four named hours are themselves: lamps off at midday, on by night, the moon up", () => {
  const [dawn, noon, dusk, night] = PHASE_CLOCK.map((c) => hourAt(c)); assert(noon.lamps < 0.05 && night.lamps > 0.9 && dusk.lamps > 0.5 && dawn.lamps < 0.5); assert(dawn.sunAt.height > 0 && noon.sunAt.height > 25 && dusk.sunAt.height < 0); assert(night.moonAt.height > 20 && night.stars > 0.5);
});
check("the sun crosses the room by the room's own bearing", () => {
  const dusk = hourAt(0.57); applyHour(dusk, dusk.sunAt.azimuth); assert(SKY.uSunAt.value.z < -0.9, "a room that faces the sunset has it ahead"); applyHour(dusk, dusk.sunAt.azimuth - 90); assert(SKY.uSunAt.value.x > 0.9);
  for (const u of [...Object.values(SKY), ...Object.values(CITY)]) for (const v of typeof u.value === "number" ? [u.value] : u.value.toArray?.() ?? []) assert(Number.isFinite(v));
});
check("the sun is drawn over the same hill whatever lens the town is seen through", () => {
  const { azimuth, height } = hourAt(0.555).sunAt; const deg = 180 / Math.PI;
  for (const lens of [1, 0.42]) {
    applyHour(hourAt(0.555), azimuth - 30, { lens }); const { x, y, z } = SKY.uSunAt.value; assert(Math.abs(Math.hypot(x, y, z) - 1) < 1e-9);
    // A hill at the same bearing and height goes through view.js as [right, up, back / lens].
    assert(Math.abs(Math.atan2(x, -z) * deg - Math.atan(Math.tan(30 / deg) * lens) * deg) < 0.01); assert(Math.abs(Math.atan2(y, x) - Math.atan2(Math.tan(height / deg), Math.sin(30 / deg))) < 0.01);
  }
});
const themes = Object.fromEntries(Object.entries(ROOMS).map(([id, room]) => [id, resolveTheme(room.theme)]));
/** Every number of a room's light, colours as the shader gets them. */
const lit = (l) => [l.key.intensity / 4, l.ambient.intensity / 2, l.lamps / 2, l.glow, l.windows, l.shine, l.bloom / 3, l.shade, l.sky.stars, l.sky.clouds, l.outside[1], l.shaft[1],
  ...[l.sky.top, l.sky.mid, l.sky.low, l.sky.sun, l.sky.cloud, l.key.color, l.ambient.sky, l.ambient.ground, l.fog, l.ground, l.backdrop, l.outside[0], l.shaft[0]].flatMap((c) => c.toArray())];
check("the light of every room with a sky turns without a jump, and the lamp is out when it goes from the sun to the moon", () => {
  let timed = 0;
  for (const [id, theme] of Object.entries(themes)) {
    const light = new RoomLight(theme); if (!light.timed) continue; timed += 1;
    const n = 1440; let old = lit(light.at(1 - 1 / n)); let side = light.moonlit;
    for (let i = 0; i <= n; i += 1) {
      const now = lit(light.at((i % n) / n)); now.forEach((v, k) => { assert(Number.isFinite(v), id); assert(Math.abs(v - old[k]) < 0.07, `${id}: field ${k} jumps at ${i / n}: ${old[k]} to ${v}`); }); old = now;
      if (light.moonlit !== side && theme.outdoor) assert(light.key.intensity < 0.02, `${id}: the shadows jump at ${i / n}`); side = light.moonlit;
    }
  }
  assert(timed > 8, `${timed} rooms`);
});
check("a room's named hours are the middle of the clock's, and a room with an hour of its own never changes", () => {
  for (const [id, theme] of Object.entries(themes)) {
    const light = new RoomLight(theme); const hours = PHASE_CLOCK.map((c) => lit(light.at(c))); PHASE_CLOCK.forEach((c, phase) => assert.deepEqual(lit(lightAt(theme, phase)), hours[phase], id));
    const kinds = new Set(hours.map((h) => h.join())).size; assert.equal(kinds, light.timed ? 4 : 1, `${id}: ${kinds} kinds of light`);
  }
});
check("dusk turns the town on bit by bit and dawn turns it off", () => {
  const h = newHour(); for (const [from, to, way] of [[0.5, 0.73, 1], [0, 0.27, -1]]) { let last = hourAt(from, h).lamps; const first = last; for (let c = from; c <= to; c += 0.005) { const { lamps } = hourAt(c, h); assert((lamps - last) * way > -1e-6, `at ${c}`); assert(Math.abs(lamps - last) < 0.12); last = lamps; } assert(Math.abs(last - first) > 0.85); }
});
for (const v of Object.values(views)) v.dispose();
console.log(`Las Vegas views: ${passed} checks passed over ${Object.keys(PLACES).length} places`);
process.exit(0);
