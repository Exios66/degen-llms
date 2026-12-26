#!/usr/bin/env node
/**
 * The ray-traced Las Vegas (docs/js/gfx/skyline.js) without a browser: every view's files are there and fit together, the blending never jumps, things stand
 * at their true bearings, and nothing of the old city of boxes is left.
 * Run: node scripts/smoke-test-skyline.mjs
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LAMPS, burning, daylights, edgeColor, pictureFor, placeOf, skyLight } from "../docs/js/gfx/skyline-sums.js";
import { FRAMES, Skyline } from "../docs/js/gfx/skyline.js";
import { PLACES } from "../docs/js/gfx/vegas/data.js";
import { hourAt, newHour } from "../docs/js/gfx/vegas/hours.js";
import { PICTURES } from "../docs/js/gfx/vegas/pictures.js";
import { CITY_CREDITS } from "../docs/js/ui/site-credits.js";
import { ROOMS } from "../docs/rpg/js/world3d/rooms/index.js";
import { RoomLight, resolveTheme } from "../docs/rpg/js/world3d/themes.js";

const docs = join(dirname(fileURLToPath(import.meta.url)), "../docs"); const art = join(docs, "assets/skyline");
let passed = 0; const check = (name, fn) => { fn(); passed += 1; console.log(`  ok  ${name}`); };
const look = JSON.parse(readFileSync(join(art, "look.json"), "utf8")); const view = (name) => JSON.parse(readFileSync(join(art, `${name}.json`), "utf8"));
const RAD = Math.PI / 180;

/** Width and height of a WebP file. */
function size(file) {
  const b = readFileSync(join(art, file)); assert.equal(b.toString("latin1", 8, 12), "WEBP", file); const kind = b.toString("latin1", 12, 16);
  if (kind === "VP8 ") return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (kind === "VP8L") { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; }
  return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
}

check("the sky of every sun height is there", () => assert.equal(statSync(join(art, look.sky.file)).size, look.sky.width * look.sky.height * look.sky.depth * 8));
check("the high clouds are one square sheet, and their light follows the sun without a jump", () => {
  const [w, h] = size("look.clouds.webp"); assert(w === h && w <= 2048 && Math.log2(w) % 1 === 0, `${w} x ${h}`); assert(statSync(join(art, "look.clouds.webp")).size < 400 * 1024);
  const heights = look.veil.map(([height]) => height); assert.deepEqual(heights, [...heights].sort((a, b) => a - b)); assert.deepEqual(skyLight(look.veil, -90), look.veil[0][1]); assert.deepEqual(skyLight(look.veil, 90), look.veil.at(-1)[1]);
  for (let height = -20; height < 40; height += 0.1) skyLight(look.veil, height).forEach((v, i) => assert(v >= 0 && Math.abs(v - skyLight(look.veil, height + 0.1)[i]) < 0.04, `at ${height}`));
});
check("the light at the pools changes without a jump when the sun goes behind the convention center", () => {
  const light = new RoomLight(resolveTheme({}, "Pool")); const seen = (c) => { light.at(c); return [light.key.intensity, light.ambient.intensity, ...light.ambient.sky.toArray(), ...light.ambient.ground.toArray(), ...light.fog.toArray()]; };
  let old = seen(0.3); for (let c = 0.3; c < 1; c += 0.0005) { const now = seen(c); now.forEach((v, i) => assert(Number.isFinite(v) && Math.abs(v - old[i]) < 0.12, `${i} jumps at ${c.toFixed(4)}: ${old[i]} to ${v}`)); old = now; }
});
check("every view has all its layers, in one size, and a small sheet that fits them", () => {
  assert(Object.keys(PICTURES).length, "no views at all");
  for (const name of Object.keys(PICTURES)) {
    const v = view(name); const order = [...["dawn", "morning", "noon", "gold", "dusk", "night"].map((d) => `day_${d}`), ...LAMPS.map((l) => `lamp_${l}`), "lamp_thin", "matte"];
    assert.deepEqual([...v.small.order].sort(), order.sort(), name); let kb = 0;
    for (const layer of order) { assert.deepEqual(size(`${name}.${layer}.webp`), [v.w, v.h], `${name}.${layer}`); kb += statSync(join(art, `${name}.${layer}.webp`)).size / 1024; if (layer !== "matte") assert(v.layers[layer].k > 0 && v.layers[layer].S > 0, `${name}.${layer} cannot be read`); }
    assert.deepEqual(size(`${name}.small.webp`), [v.small.w, v.small.h * order.length], `${name}'s small sheet`); const small = statSync(join(art, `${name}.small.webp`)).size / 1024;
    assert(small < 900, `${name}: the first thing to load weighs ${small.toFixed(0)} KB`); assert(kb < 9000, `${name} weighs ${kb.toFixed(0)} KB`);
    assert(v.w <= 8192 && v.small.w <= 2048 && v.small.h * order.length <= 8192, `${name} is too large for a phone`); assert(v.eye.every(Number.isFinite) && v.bearing >= 0 && v.bearing < 360, name);
    for (const [, run] of v.roads) for (const [u, w, m] of run) assert(u >= 0 && u <= 1 && w >= 0 && w <= 1 && m > 0, `${name}: a road leaves the picture`);
  }
});
check("no file in the folder belongs to nobody", () => { for (const f of readdirSync(art)) assert(f.startsWith("look.") || PICTURES[f.split(".")[0]], f); });
check("daylight and lamps change without a jump, all day and over midnight", () => {
  const n = 2880; const h = newHour(); let old = null;
  for (let i = 0; i <= n; i += 1) {
    hourAt((i % n) / n, h); const d = daylights(look, h.sunAt.height, h.solar); const now = { night: 0, dawn: 0, morning: 0, noon: 0, gold: 0, dusk: 0 }; now[d.from] += 1 - d.mix; now[d.to] += d.mix; for (const g of [...LAMPS, "beam", "edges", "beacons"]) now[g] = burning(look, g, h.sunAt.height, h.solar);
    if (old) for (const k of Object.keys(now)) { assert(now[k] >= 0 && now[k] <= 1.0001, k); assert(Math.abs(now[k] - old[k]) < 0.05, `${k} jumps at ${(i / n).toFixed(3)}: ${old[k]} to ${now[k]}`); } old = now;
  }
});
check("dawn has a morning's light and evening an evening's", () => { const at = (el, solar) => daylights(look, el, solar); assert.equal(at(4, 7).to === "dawn" || at(4, 7).from === "dawn", true); assert(["gold", "dusk"].includes(at(3, 17).from)); assert.equal(at(-30, 0).from, "night"); assert.equal(at(-30, 0).mix, 0); });
check("the pyramid's edges keep to their colours", () => { for (let m = 0; m < 40; m += 0.25) for (const v of edgeColor(look, m)) assert(v >= 0 && v <= 1); });
check("a bearing and a height are found where the camera put them", () => {
  const ring = { pano: true, fov: 360, w: 3600, h: 500, below: 0.2 }; const [u, v] = placeOf(ring, 90 * RAD, Math.tan(10 * RAD)); assert(Math.abs(u - 0.75) < 1e-9 && Math.abs(v - (1 - (10 / 50 + 0.2))) < 1e-9);
  const pane = { fov: 80, pitch: -4, w: 2000, h: 1000 }; const [x, y] = placeOf(pane, 40 * RAD, 0); assert(x > 0.98 && x < 1.01 && y > 0.4 && y < 0.5); const mid = placeOf(pane, 0, Math.tan(-4 * RAD)); assert(Math.abs(mid[0] - 0.5) < 1e-9 && Math.abs(mid[1] - 0.5) < 1e-9);
});
check("every room and window that asks for the city gets a picture that looks its way", () => {
  for (const [id, room] of Object.entries(ROOMS)) {
    const asks = [...(room.theme?.city ? [room.theme.city === true ? { place: id } : { place: id, ...room.theme.city }] : []), ...[room.theme?.glass ?? []].flat()];
    for (const { place, bearing } of asks) { const spot = typeof place === "string" ? PLACES[place] : place; if (!spot) continue; const name = pictureFor({ ...spot, bearing: bearing ?? spot.bearing }, typeof place === "string" ? place : ""); assert(name, id); const [, , , b, wide] = PICTURES[name]; assert(Math.abs((((bearing ?? spot.bearing) - b + 540) % 360) - 180) <= Math.max(4, wide / 2), `${id} looks past ${name}`); }
  }
});
check("the gardens by the pools look at the towers, not at the wall beside the beach", () => { for (const name of ["beach_club", "cabana_row", "rave_stage"]) assert([name, "lazy_river"].includes(pictureFor(PLACES[name], name)), name); });
check("frames name real places, with sane numbers", () => { for (const [k, { lens, dip }] of Object.entries(FRAMES)) { assert(PLACES[k], k); assert(lens > 0.2 && lens <= 1.2 && dip >= 0 && dip < 40, k); } });
check("a lowered horizon is lowered straight ahead, whichever way the camera faces", () => {
  const city = new Skyline("strip_sidewalk", { quality: "low" }); city.ready.catch(() => {});
  for (const yaw of [0, 0.7, -1.2]) { city.face(yaw); const m = city.uniforms.uDip.value.elements; const d = -city.frame.dip * RAD; const ray = [-Math.sin(yaw) * Math.cos(d), Math.sin(d), -Math.cos(yaw) * Math.cos(d)]; const out = [0, 1, 2].map((r) => m[r] * ray[0] + m[r + 3] * ray[1] + m[r + 6] * ray[2]); assert(Math.abs(out[1]) < 1e-9 && Math.abs(out[0] + Math.sin(yaw)) < 1e-9, `${yaw}: ${out}`); }
  city.dispose();
});
check("the Bellagio's live jets rise from the nozzles of the picture", () => {
  // The picture holds the lamplit show; jets beside it would be a second one.
  const model = readFileSync(join(docs, "../scripts/skyline/special.py"), "utf8"); const [, tall] = model.match(/for k,H_ in\((\(-62.*?\))\): jets/); const five = [...tall.matchAll(/\((-?\d+),(\d+)\)/g)].map(([, k, high]) => [+k, +high]);
  const city = new Skyline("dest_bellagio", { quality: "low" }); city.ready.catch(() => {}); city.view = view("dest_bellagio"); city._lights();
  const { info, position } = city.points.geometry.attributes; const jets = []; for (let i = 0; i < info.count; i += 1) if (info.getX(i) === 3) jets.push({ wide: info.getZ(i), high: info.getW(i), at: [position.getX(i), position.getZ(i)] });
  assert.equal(jets.length, 48 + 26 + 5); assert.deepEqual(jets.slice(-5).map((j) => j.high), five.map(([, high]) => high)); assert(jets.every((j) => j.wide > 1 && j.high > 10));
  const [first, last] = [jets.at(-5).at, jets.at(-1).at]; assert(Math.abs(Math.hypot(first[0] - last[0], first[1] - last[1]) - 124) < 0.5); city.dispose();
});
check("the city of boxes is gone, and nothing asks for it", () => {
  const gone = ["vegas/view", "vegas/kit", "vegas/ground", "vegas/elevation", "vegas/landmarks-north", "vegas/landmarks-south"]; const props = /"(?:stripSkyline|stripMidtown|stripHotel|cityGround|cityTraffic|vistaTowers|vistaGround|luxorPyramid|excaliburCastle)"/;
  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : /\.c?m?js$/.test(e.name) ? [join(dir, e.name)] : []));
  for (const f of [...walk(join(docs, "js")), ...walk(join(docs, "rpg/js")), ...walk(join(docs, "../scripts"))].filter((name) => !name.endsWith("smoke-test-skyline.mjs"))) {
    const text = readFileSync(f, "utf8"); assert(!gone.some((name) => f.endsWith(`${name}.js`)), `${f} is back`); assert(!props.test(text), `${f}: ${text.match(props)}`);
    for (const [, from] of text.matchAll(/(?:from|import\()\s*["']([^"']+)["']/g)) assert(!gone.some((name) => join(f, "..", from).endsWith(`${name}.js`)), `${f} asks for ${from}`);
  }
});
check("whoever plays can read whose map the city is built on", () => {
  const text = CITY_CREDITS.flat().map(([words]) => words).join(""); for (const name of ["OpenStreetMap contributors", "Overture Maps Foundation", "Open Database License (ODbL) 1.0", "openstreetmap.org/copyright", "U.S. Geological Survey 3DEP", "modified Copernicus Sentinel data 2026"]) assert(text.includes(name), name);
  assert.match(readFileSync(join(docs, "js/ui/system-menu.js"), "utf8"), /creditsPanel = [^;]*CITY_CREDITS/); assert.match(readFileSync(join(docs, "../CREDITS.md"), "utf8"), /OpenStreetMap contributors[^]*Sentinel/);
});
console.log(`skyline: ${passed} checks passed, ${Object.keys(PICTURES).length} views`);
process.exit(0);
