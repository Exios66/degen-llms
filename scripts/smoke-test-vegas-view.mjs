#!/usr/bin/env node
/**
 * The Las Vegas round every outdoor room and window (docs/js/gfx/skyline.js, themes.js, vegas/hours.js): each place looks at the right buildings, what moves
 * out there keeps to its budget and its true bearings, and the hours of the day pass without a jump, with the sun where it stands and every room out of
 * doors following along. The pictures themselves are looked after by smoke-test-skyline.mjs.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BUILDINGS, PLACES, sight } from "../docs/js/gfx/vegas/data.js";
import { Skyline } from "../docs/js/gfx/skyline.js";
import { PHASE_CLOCK, applyHour, compass, hourAt, newHour } from "../docs/js/gfx/vegas/hours.js";
import { SKY } from "../docs/js/gfx/kit.js";
import { RoomLight, lightAt, resolveTheme } from "../docs/rpg/js/world3d/themes.js";
import { ROOMS } from "../docs/rpg/js/world3d/rooms/index.js";
import { ahead } from "../docs/rpg/js/world3d/RoomBuilder.js";

let passed = 0;
const check = (name, fn) => { fn(); passed += 1; console.log(`  ok  ${name}`); };
/** Degrees between the way a place looks and a building's middle, to the right positive. */
const aside = (place, key) => { const p = PLACES[place]; return ((sight(p, BUILDINGS.find((b) => b.key === key) ?? assert.fail(key)).bearing - p.bearing + 540) % 360) - 180; };
const sees = (place, ...keys) => { for (const k of keys) { assert(Math.abs(aside(place, k)) < 62, `${place} should have ${k} ahead, not ${aside(place, k).toFixed(0)} degrees aside`); assert(sight(PLACES[place], BUILDINGS.find((b) => b.key === k)).top > -12, k); } };
const not = (place, ...keys) => { for (const k of keys) assert(Math.abs(aside(place, k)) > 45, `${place} should not look at ${k}`); };
/** A view with its lights laid out from the file it ships with, no browser needed. */
const open = (name, quality) => { const city = new Skyline(name, { quality }); city.ready.catch(() => {}); city.view = JSON.parse(readFileSync(new URL(`../docs/assets/skyline/${name}.json`, import.meta.url), "utf8")); city._lights(); return city; };

check("each quality has its budget of moving lights, in three draw calls with the sky and the ground at the rim", () => {
  const most = { low: 260, medium: 820, high: 1540, ultra: 2560 };
  for (const name of ["foundation_room", "strip_sidewalk", "mandalay_beach"]) { let last = 0; for (const [quality, cap] of Object.entries(most)) {
    const city = open(name, quality); city.meet([15, 15], [15, 15], 0.15); const { count, array } = city.points.geometry.attributes.position; assert(count <= cap, `${name}, ${quality}: ${count}`); assert(count >= last); last = count;
    assert(city.group.children.length <= 3); for (const v of array) if (!Number.isFinite(v)) assert.fail(`${name}: a light nowhere`); city.dispose();
  } }
});
check("over the wave pool stand the convention centre and the stadium, the towers and the Strip are at your back", () => { sees("mandalay_beach", "mandalay_convention", "allegiant"); not("mandalay_beach", "mandalay_tower", "strat", "eiffel", "paris", "venetian"); });
check("the front doors look at the airport side, away from the Strip", () => not("front_drive", "mandalay_tower", "luxor_pyramid", "bellagio", "strat", "eiffel"));
check("the top floor sees all the way up the Boulevard", () => sees("foundation_room", "luxor_pyramid", "strat", "sphere"));
check("the pavement across the road faces the hotel, with Luxor to the right", () => { sees("strip_sidewalk", "mandalay_tower", "luxor_pyramid"); assert(aside("strip_sidewalk", "luxor_pyramid") > aside("strip_sidewalk", "mandalay_tower")); });
check("Bellagio's door faces Paris over the lake", () => { sees("dest_bellagio_out", "eiffel"); not("dest_bellagio_out", "bellagio"); });
check("nobody stands in a building", () => { for (const [k, place] of Object.entries(PLACES)) for (const b of BUILDINGS) assert(sight(place, b).distance > 5, `${k} stands in ${b.key}`); });
check("moving things stand where the map has them", () => {
  const strat = BUILDINGS.find((b) => b.key === "strat"); const city = open("foundation_room", "medium"); const [x, y, z] = city._here(strat.x, strat.y, strat.ground + strat.height); const [ex, ey, ez] = city.eye; const deg = 180 / Math.PI;
  const true_ = sight({ x: ex, y: ey, ground: 0, eye: ez }, strat); assert(Math.abs(((Math.atan2(x, -z) * deg + city.bearing - true_.bearing + 540) % 360) - 180) < 0.01, "bearing"); assert(Math.abs(Math.atan2(y, Math.hypot(x, z)) * deg - true_.top) < 0.6, "height"); city.dispose();
});
check("the day turns without a jump, midnight included", () => {
  const n = 1440; const read = (h) => [h.sunAt.height, h.moonAt.height, h.lamps, h.neon, h.stars, ...["top", "mid", "low", "sun", "cloud"].flatMap((c) => h[c].toArray())];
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
  for (const u of Object.values(SKY)) for (const v of typeof u.value === "number" ? [u.value] : u.value.toArray?.() ?? []) assert(Number.isFinite(v));
});
check("the sun is drawn over the same hill whatever lens the town is seen through", () => {
  const { azimuth, height } = hourAt(0.555).sunAt; const deg = 180 / Math.PI;
  for (const lens of [1, 0.42]) {
    applyHour(hourAt(0.555), azimuth - 30, { lens }); const { x, y, z } = SKY.uSunAt.value; assert(Math.abs(Math.hypot(x, y, z) - 1) < 1e-9);
    // A hill at the same bearing and height goes through the lens as [right, up, back / lens].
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
check("a room's named hours are the middle of the clock's, and only a room without sky or window never changes", () => {
  for (const [id, theme] of Object.entries(themes)) {
    const light = new RoomLight(theme); const hours = PHASE_CLOCK.map((c) => lit(light.at(c))); PHASE_CLOCK.forEach((c, phase) => assert.deepEqual(lit(lightAt(theme, phase)), hours[phase], id));
    const kinds = new Set(hours.map((h) => h.join())).size; assert.equal(light.timed, Boolean(theme.outdoor || theme.view), id); assert.equal(kinds, light.timed ? 4 : 1, `${id}: ${kinds} kinds of light`);
  }
});
check("dusk turns the town on bit by bit and dawn turns it off", () => {
  const h = newHour(); for (const [from, to, way] of [[0.5, 0.73, 1], [0, 0.27, -1]]) { let last = hourAt(from, h).lamps; const first = last; for (let c = from; c <= to; c += 0.005) { const { lamps } = hourAt(c, h); assert((lamps - last) * way > -1e-6, `at ${c}`); assert(Math.abs(lamps - last) < 0.12); last = lamps; } assert(Math.abs(last - first) > 0.85); }
});
const outside = Object.entries(themes).filter(([, theme]) => theme.outdoor);
check("every room out of doors looks its hour at eight hours of the day, under the one sky of the city", () => {
  assert(outside.length >= 10, `${outside.length} rooms out of doors`); const lum = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  const HOURS = [0.02, 0.12, 0.25, 0.375, 0.5, 0.588, 0.62, 0.87]; const [NOON, DUSK, NIGHT] = [3, 6, 7]; const hour = newHour();
  for (const [id, theme] of outside) {
    const light = new RoomLight(theme); assert(light.timed, `${id} keeps its hour`); assert.equal(theme.haze.amount, 0, `the haze of ${id} draws a line across the town where its ground ends`);
    const looks = HOURS.map((clock) => { const l = light.at(clock); hourAt(clock, hour); for (const part of ["top", "mid", "low", "cloud", "sun"]) assert.deepEqual(l.sky[part].toArray(), hour[part].toArray(), `${id} has a sky of its own at ${clock}`); return { all: lit(l), light: lum(l.key.color) * l.key.intensity + lum(l.ambient.sky) * l.ambient.intensity, lamps: l.windows, room: l.lamps, ground: l.ground.clone(), sky: l.ambient.sky.clone() }; });
    looks.forEach((a, i) => looks.slice(i + 1).forEach((b, j) => assert(a.all.some((v, k) => Math.abs(v - b.all[k]) > 0.02), `${id} looks the same at ${HOURS[i]} and ${HOURS[i + 1 + j]}`)));
    assert(looks[NOON].light > looks[DUSK].light && looks[DUSK].light > looks[NIGHT].light * 1.3, `${id} is not brightest at noon and darkest at night`); assert(looks[NOON].lamps < 0.05 && looks[NIGHT].lamps > 0.9 && looks[NIGHT].room > looks[NOON].room * 3, `${id} burns its lamps at the wrong hour`);
    // No violet: beside the grey and gold of the city a lilac set looks cut out. The light of the sky may be blue, never redder than green.
    for (const [i, { sky, ground }] of looks.entries()) { assert(sky.r <= sky.g * 1.06, `${id} stands in violet light at ${HOURS[i]}`); assert(ground.r - ground.g <= 0.05 || ground.b < ground.g, `${id} stands on violet ground at ${HOURS[i]}`); }
  }
});
check("from dawn to dusk the sun goes over noon, never back through the night", () => {
  const [dawn, noon, dusk, night] = PHASE_CLOCK; assert(ahead(dawn, dusk) > 0 && ahead(dusk, dawn) > 0); assert(ahead(dawn, noon) > 0 && ahead(noon, dusk) > 0 && ahead(dusk, night) > 0 && ahead(night, dawn) > 0); assert(ahead(noon, dawn) < 0);
});
check("the painted sky that waits for the pictures is as neutral as they are", () => {
  const h = newHour(); for (let c = 0; c < 1; c += 0.01) { hourAt(c, h); for (const part of ["top", "mid", "low"]) { const { r, g, b } = h[part]; assert(Math.min(r, b) - g < 0.06 && Math.min(r, b) < g * 1.55 + 0.01, `${part} is violet at ${c.toFixed(2)}: ${h[part].getHexString()}`); } }
  const out = compass(90, 0, 0); assert(out.x > 0.999 && Math.abs(out.z) < 1e-9, "east is to the right of a room that looks north");
});
console.log(`Las Vegas views: ${passed} checks passed over ${Object.keys(PLACES).length} places`);
process.exit(0);
