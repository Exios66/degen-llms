#!/usr/bin/env node
/**
 * The traced rooms (docs/js/gfx/traced/, docs/assets/world/) without a browser: the tone curve is the city's, layers burn as the city's do, and every
 * room that is listed has all its files, in the form and within the size the game expects.
 * Run: node scripts/smoke-test-traced.mjs
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { burning, daylights } from "../docs/js/gfx/skyline-sums.js";
import { SHARED } from "../docs/js/gfx/kit.js";
import { ROOM, figureMaterial, worldMaterial } from "../docs/js/gfx/traced/light.js";
import { TracedLight, sharesAt } from "../docs/js/gfx/traced/room-light.js";
import { TONE, TONE_GLSL } from "../docs/js/gfx/traced/tone.js";
import { NO_MIRROR, ONLY_MIRROR } from "../docs/js/gfx/post.js";
import { Pond } from "../docs/js/gfx/voxel/pond.js";
import { Reef } from "../docs/js/gfx/voxel/reef.js";
import { RoomCubes } from "../docs/js/gfx/voxel/room-cubes.js";
import { Things, sharpParts } from "../docs/js/gfx/voxel/things.js";
import { Atlas, lightSheet, parseVox, readVox } from "../docs/js/gfx/voxel/vox-file.js";
import { WORLD } from "../docs/js/gfx/world-files.js";
import { hourAt, newHour } from "../docs/js/gfx/vegas/hours.js";
import { Box3, DataUtils, Matrix4, MeshPhysicalMaterial, PerspectiveCamera, ShaderChunk, Vector3, Vector4 } from "../docs/vendor/three.bundle.js";
import { Traffic } from "../docs/rpg/js/world3d/Traffic.js";
import { View3D } from "../docs/rpg/js/world3d/View3D.js";
import { compileMap } from "../docs/rpg/js/systems/MapLoader.js";
import { ROOMS } from "../docs/rpg/js/world3d/rooms/index.js";
import { cubesInTheWay } from "./cubes-in-the-way.mjs";

const docs = join(dirname(fileURLToPath(import.meta.url)), "../docs"); const world = join(docs, "assets/world"); let passed = 0;
// PART=2/3 runs every third check, beginning with the second: three runs side by side make one whole run.
const [part, parts] = (process.env.PART ?? "1/1").split("/").map(Number); let nth = 0;
const check = (name, fn) => { if (nth++ % parts !== part - 1) return; fn(); passed += 1; console.log(`  ok  ${name}`); };
const json = (path) => JSON.parse(readFileSync(join(world, path), "utf8")); const look = JSON.parse(readFileSync(join(docs, "assets/skyline/look.json"), "utf8"));
const { rooms } = json("rooms.json"); const library = json("materials.json");

check("files are found from the published bundle too", () => {
  assert.equal(WORLD.href, new URL("../docs/assets/world/", import.meta.url).href);
  const all = readdirSync(docs, { recursive: true }).filter((f) => /^(rpg\/)?js\/.*\.js$/.test(f)); for (const file of all) if (/new URL\([^)]*import\.meta\.url/.test(readFileSync(join(docs, file), "utf8"))) assert.doesNotMatch(readFileSync(join(docs, file), "utf8"), /new URL\(["'`](\.\.\/){3}/, `${file}: three folders up is outside the published site`);
});

check("one tone curve for rooms, people and city", () => {
  assert.deepEqual([TONE.power, TONE.saturation], [look.power, look.saturation]);
  assert.ok(ShaderChunk.tonemapping_pars_fragment.includes(TONE_GLSL), "three.js' custom curve is the city's");
});

check("layers burn by the city's clock and never jump", () => {
  const spec = { layers: { always: {}, day_noon: {}, day_gold: {}, day_dusk: {}, day_night: {}, day_dawn: {}, day_morning: {}, lamp_streets: {}, lamp_bar: { as: "signs" }, lamp_desk: {}, lamp_lawn: { share: [[-6, 1], [4, 0]] } } };
  const hour = newHour(); let before = null;
  for (let i = 0; i <= 2000; i += 1) {
    hourAt(i / 2000, hour); const now = { ...sharesAt(spec, look, hour) }; const day = daylights(look, hour.sunAt.height, hour.solar);
    const sum = Object.entries(now).filter(([n]) => n.startsWith("day_")).reduce((n, [, s]) => n + s, 0); assert.ok(Math.abs(sum - 1) < 0.005, `daylight adds up to ${sum}`);
    assert.ok(Math.abs(now[`day_${day.to}`] - day.mix) < 0.01 || day.from === day.to); assert.equal(now.always, 1); assert.equal(now.lamp_desk, 1);
    assert.ok(Math.abs(now.lamp_streets - burning(look, "streets", hour.sunAt.height, hour.solar)) < 0.002); assert.ok(Math.abs(now.lamp_bar - burning(look, "signs", hour.sunAt.height, hour.solar)) < 0.002);
    if (before) for (const [name, s] of Object.entries(now)) assert.ok(Math.abs(s - (before[name] ?? 0)) < 0.06, `${name} jumps at ${i / 2000}`);
    before = now;
  }
});

check("a room without one of the daylights takes the nearest", () => {
  const hour = hourAt(0.375); const shares = sharesAt({ layers: { day_dusk: {}, day_gold: {} } }, look, hour); assert.ok(shares.day_gold > 0.99, JSON.stringify(shares));
});

check("the light in the air is read point by point", () => {
  // Two points across, one high, one deep: dark and bright red, the second with light from above and in the sun.
  const cells = [[0.25, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [1, 0, 0.5, 0, 0.5, 0, 0.25, 0, 0, 0, 0, 0, 1, 0, 0, 0]].flat(); const data = new Uint16Array(cells.map((v) => DataUtils.toHalfFloat(v)));
  const spec = { layers: { day_noon: { sun: { dir: [0, 1, 0], color: [2, 2, 2] } } }, atlases: [], volume: { min: [0, 1, 0], step: [2, 1, 2], count: [2, 1, 1], layers: ["day_noon"] } };
  const light = new TracedLight({ id: "x", spec, volume: data }, look, { quality: "low" }); light.show(hourAt(0.375), 0); const from = new Vector3();
  assert.ok(Math.abs(light.volume.at(0, 1, 0) - 0.2126 * 0.25) < 1e-3); assert.ok(Math.abs(light.volume.at(2, 1, 0, from) - (0.2126 + 0.7152 * 0.5)) < 2e-3); assert.ok(from.y > 0.2 && from.x === 0);
  const seen = [0, 1].map((x) => DataUtils.fromHalfFloat(light.volume.bits[(3 * 2 + x) * 4])); assert.deepEqual(seen, [0, 1], "the sun is seen from the second point only"); assert.ok(light.sun.color.r > 1.9);
  light.bind(from); assert.equal(ROOM.uTraced.value, 1); light.dispose(); assert.equal(ROOM.uTraced.value, 0);
});

check("a figure's own shader is kept, and its light added", () => {
  const seen = []; const material = new MeshPhysicalMaterial(); material.onBeforeCompile = (s) => { seen.push("own"); s.fragmentShader = `// mine\n${s.fragmentShader}`; }; material.customProgramCacheKey = () => "mine";
  figureMaterial(material, { kind: "mixed" }); assert.match(material.customProgramCacheKey(), /mixed.*mine/); figureMaterial(material, { kind: "skin" });
  const shader = { uniforms: {}, vertexShader: "#include <common>\n#include <fog_vertex>", fragmentShader: "#include <common>\n#include <envmap_physical_pars_fragment>\n#include <lights_fragment_begin>\n#include <lights_fragment_maps>" }; material.onBeforeCompile(shader);
  assert.deepEqual(seen, ["own"]); for (const word of ["// mine", "fgSkin", "roomFacing", "roomReflect", "figureShade"]) assert.ok(shader.fragmentShader.includes(word), word); assert.ok(shader.uniforms.tVolume);
  const plain = worldMaterial(new MeshPhysicalMaterial(), { mirror: 0.5, cut: true }); assert.ok("ROOM_MIRROR" in plain.defines && "ROOM_CUT" in plain.defines && "PHYSICAL" in plain.defines);
});

check("materials have their pictures", () => {
  for (const [name, m] of Object.entries(library)) for (const k of ["map", "normal", "orm"]) if (m[k]) for (const at of ["tex", "tex/low"]) assert.ok(existsSync(join(world, at, m[k])), `${name}: ${at}/${m[k]}${at === "tex" ? "" : " (run scripts/realism/small.py)"}`);
});

check("what the rooms share is small enough", () => {
  // What drives on the boulevard comes from the things of cubes, near and far.
  const cars = ["car_saloon", "car_sport", "car_suv", "car_taxi", "car_limo", "bus", "billboard_truck"].flatMap((name) => [`${name}.vox`, `${name}_lo.vox`]).reduce((n, f) => n + statSync(join(world, "things", f)).size, 0);
  const sum = (dir) => readdirSync(join(world, dir)).filter((f) => f.endsWith(".webp")).reduce((n, f) => n + statSync(join(world, dir, f)).size, 0); const [high, low] = [sum("tex") + cars, sum("tex/low")];
  assert.ok(high <= 8e6, `${(high / 1e6).toFixed(1)} MB of materials and cars`); assert.ok(low <= 1.5e6, `${(low / 1e6).toFixed(1)} MB of materials on low`);
});

check("no two fields of colour share a place in the atlas", () => {
  const atlas = new Atlas(256, 64); const taken = new Map(); let seed = 7; const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1500; i += 1) {
    const w = 1 + Math.floor(dice() * dice() * 80); const h = 1 + Math.floor(dice() * dice() * 90); const [x, y] = atlas.place(w, h); assert.ok(x >= 0 && x + w <= atlas.width && y + h <= atlas.height, "inside the atlas");
    for (let b = y; b < y + h; b += 1) for (let a = x; a < x + w; a += 1) { const k = b * atlas.width + a; assert.ok(!taken.has(k), `fields ${taken.get(k)} and ${i} overlap`); taken.set(k, i); }
  }
  assert.ok(taken.size > 0.8 * atlas.width * atlas.low, "little of it stays empty");
});
check("fish swim where they look, never jump, stay in the tank, and rest in calm mode", () => {
  const box = [0, 1, 0, 9, 2.6, 1.2]; const reef = new Reef({ box }); const m = new Matrix4(); const last = new Map();
  for (let t = 0; t < 120; t += 0.05) {
    reef.tick(t, false);
    reef.shoals.forEach(({ body, fish, kind }) => fish.forEach((_, i) => {
      body.getMatrixAt(i, m); const at = new Vector3().setFromMatrixPosition(m); const looks = new Vector3(1, 0, 0).transformDirection(m); const key = `${kind.name} ${i}`; const was = last.get(key); last.set(key, at);
      assert.ok(at.x > box[0] && at.x < box[3] && at.y > box[1] && at.y < box[4] && at.z > box[2] && at.z < box[5], `${key} is out of the water`); if (!was) return;
      assert.ok(at.distanceTo(was) < 0.04, `${key} jumps`); if (Math.abs(looks.x) > 0.9) assert.ok((at.x - was.x) * looks.x >= 0, `${key} swims backwards`);
    }));
  }
  const now = () => reef.shoals.map(({ body }) => [...body.instanceMatrix.array].join()).join("|"); reef.tick(3, true); const still = now(); reef.tick(99, true); assert.equal(now(), still, "still in calm mode"); reef.dispose();
});
check("koi stay in their pond, look where they swim, and rest in calm mode", () => {
  const spec = { at: [5, 0.37, 7], r: 1.07, floor: 0.025 }; const pond = new Pond(spec, { quality: "high" }); const m = new Matrix4(); const last = [];
  for (let t = 0; t < 90; t += 0.1) { pond.tick(t, false); pond.koi.forEach(({ body, half }, i) => { body.getMatrixAt(0, m); const at = new Vector3().setFromMatrixPosition(m); const looks = new Vector3(1, 0, 0).transformDirection(m); assert.ok(Math.hypot(at.x, at.z) + half < spec.r && at.y > spec.floor && at.y < spec.at[1], `koi ${i} leaves the water`); if (last[i]) { const way = at.clone().sub(last[i]); assert.ok(way.length() < 0.05 && way.dot(looks) > 0, `koi ${i} swims backwards or jumps`); } last[i] = at; }); }
  const now = () => pond.koi.map(({ body }) => [...body.instanceMatrix.array].join()).join("|"); pond.tick(3, true); const still = now(); pond.tick(99, true); assert.equal(now(), still, "still in calm mode"); pond.dispose();
});
check("the open front wall shows nothing beyond the ends of the side walls", () => {
  const walls = ROOM.uWalls.value.clone(); ROOM.uWalls.value.set(2, 28, 28, 0.45); const ray = new Vector3(); const cam = { pitch: 10.5, dist: 7.6, fov: 46, look: 1.5, ahead: 1.1, rise: 0.7, margin: 0.7, roof: 6.9, min: [2.5, 4], max: [27.5, 36], end: 27.4, front: true }; globalThis.window = { matchMedia: () => ({ matches: true }) };
  for (const aspect of [16 / 9, 4 / 3, 390 / 844]) {
    const camera = new PerspectiveCamera(46, aspect, 0.1, 100); const view = Object.assign(Object.create(View3D.prototype), { stage: { camera, height: 900 }, room: { traced: true, theme: { cam }, update() {}, draw() {} }, spot: { position: new Vector3() }, focus: new Vector3(), userZoom: 1, _lead: { x: 0, z: 0 }, _arrive: 0, _shake: 0, _still: 0, _finish() {} }); view._fit();
    for (let x = 2.5; x <= 27.5; x += 1) for (let z = 18; z <= 27.5; z += 0.5) {
      if (Math.min(x, 30 - x) < 3 && z > 27) continue; // a palm stands there
      view._snap = true; view._tracedFrame({ x, z }, 0.016, 0); camera.updateMatrixWorld(); const { position: eye } = camera; const front = 27.55;
      if (eye.z > front) for (const [u, v] of [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]) { ray.set(u, v, 0.5).unproject(camera).sub(eye); const at = eye.x + (ray.x * (eye.z - front)) / -ray.z; assert.ok(at > 1.98 && at < 28.02, `guest at ${x}, ${z}, ${aspect.toFixed(2)}: the edge of the picture passes the wall at ${at.toFixed(2)}`); }
      ray.set(x, 1, z).project(camera); assert.ok(Math.abs(ray.x) < 0.9 && Math.abs(ray.y) < 0.95, `the guest at ${x}, ${z}, ${aspect.toFixed(2)} is in the picture: ${ray.x.toFixed(2)} ${ray.y.toFixed(2)}, eye ${eye.toArray().map((n) => n.toFixed(1))}`);
    }
  }
  ROOM.uWalls.value.copy(walls); delete globalThis.window;
});
check("things of cubes: each has its files, leaner from afar, small enough, and rooms ask for none that is missing", () => {
  const list = json("things/list.json"); const bytes = (name) => readFileSync(join(world, "things", `${name}.vox`)); let sum = 0; const atlas = new Atlas(2048, 256);
  for (const name of Object.keys(list)) {
    const files = [bytes(name), bytes(`${name}_lo`)]; sum += files[0].length + files[1].length; const [near, far] = files.map((file) => { const raw = gunzipSync(file); return readVox(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length), { atlas }); });
    const levels = [...near.parts, ...far.parts].map((part) => (part.geometry?.index.count ?? 0) / 3); const sharp = sharpParts(far.header); assert.ok(levels[0] || sharp.length, `${name}: nothing to see`); assert.ok(!near.header.keen, `${name}: its sharp parts stand twice, pack it again`); assert.ok(near.parts.length === 1 && far.parts.length >= 1 && far.parts.length <= 2, `${name}: levels`);
    if (levels[1] > 2600) assert.ok(levels.length === 3 && levels[2] < levels[1], `${name}: ${levels} triangles, no leaner level`); for (const part of sharp) assert.ok(part.geometry.index.count > 0, `${name}: ${part.material}`);
  }
  assert.ok(sum < 12e6, `${(sum / 1e6).toFixed(1)} MB of things`); atlas.dispose();
  for (const id of rooms) for (const { is, at } of json(`${id}/room.json`).things ?? []) { assert.ok(list[is], `${id}: there is no ${is}`); assert.ok(at.length && at.every((place) => place.length >= 3 && place.every(Number.isFinite)), `${id}: ${is} stands nowhere`); }
});
const { fetch: online } = globalThis; globalThis.fetch = async (url) => new Response(readFileSync(fileURLToPath(url)));
const glasses = new Things([{ is: "martini", at: [[1, 0, 1]] }, { is: "card_hand", at: [[2, 0, 1]] }, { is: "street_lamp", at: [[4, 0, 1]] }], { quality: "medium", probes: [{ at: new Vector3(), uniforms: { uBoxMin: { value: new Vector3() }, uBoxMax: { value: new Vector3(9, 9, 9) } } }], materials: { get: () => { const made = new MeshPhysicalMaterial(); made.defines = {}; return made; } } });
const poured = await glasses.ready.then(() => null, (error) => error); globalThis.fetch = online;
check("a thing with nothing left of its cubes from afar does not cost the room its furniture", () => {
  assert.ifError(poured); const cubes = glasses.meshes.filter((o) => o.name === "things-cubes"); assert.equal(cubes.length, 2, "the martini keeps its fine cubes; the lamp, which is tall, lies in a heap of its own"); assert.ok(glasses.placed.length > 2); const feet = glasses.feet(); assert.equal(feet.length, 1, "only the lamp darkens the floor"); assert.ok(feet[0].wide > 0.1 && feet[0].deep > 0.1);
});
check("things show the levels their quality can bear", () => {
  const things = Object.assign(Object.create(Things.prototype), { placed: [] }); const eye = new Vector3(0, 2, 0); const made = () => Array.from({ length: 12 }, (_, i) => ({ mesh: { bring() {} }, id: i, is: `thing ${i}`, levels: [0, 1, 2], level: 2, fine: true, cells: [0.0125, 0.025, 0.05], count: [40000, 10000, 3000], middle: new Vector3(0, 1, -2 - i * 3), reach: 1 }));
  SHARED.uFocus.value.set(0, 0, -5); const extra = {};
  for (const quality of ["low", "medium", "high", "ultra"]) { things.quality = quality; things.items = made(); if (quality === "low") for (const item of things.items) { item.fine = false; item.levels.shift(); item.cells.shift(); item.count.shift(); item.level = 1; } things.look(eye, 1100); extra[quality] = things.items.reduce((n, item) => n + item.count[item.level] - item.count.at(-1), 0); const by = [...things.items].sort((a, b) => a.id - b.id); assert.ok(by[0].count[by[0].level] >= by[11].count[by[11].level], `${quality}: the nearest is the finest`); }
  assert.ok(extra.low <= 3e4 && extra.low < extra.medium && extra.medium < extra.high && extra.high <= 2e5 && extra.high < extra.ultra, JSON.stringify(extra));
  things.quality = "high"; things.items = [-3, 3, -3.1, 3.1].map((x, i) => ({ ...made()[0], id: i, is: "urn", count: [90000, 10000, 3000], middle: new Vector3(x, 1, -6) })); SHARED.uFocus.value.set(0, 0, -5); things.look(eye, 1100); assert.equal(new Set(things.items.map((item) => item.level)).size, 1, "twins look the same");
  things.quality = "high"; things.items = made(); SHARED.uFocus.value.set(0, 0, 5); things.look(eye, 1100); assert.ok(things.items.slice(2).every((item) => item.level === 2), "nothing is spent on what is behind the eye"); SHARED.uFocus.value.set(0, 0, 0);
});
check("what stands before the lens or the guest gives way as a whole, and comes back", () => {
  const shown = new Map(); const mesh = { setColorAt() {}, setVisibleAt: (id, on) => shown.set(id, on) }; const put = (id, min, max) => ({ mesh, id, at: new Vector3((min[0] + max[0]) / 2, 0, (min[2] + max[2]) / 2), seen: true, dye: new Vector4(1, 1, 1, 1), box: new Box3(new Vector3(...min), new Vector3(...max)) });
  const statue = put(0, [14.8, 1, 14.8], [16.2, 3, 16.2]); const beside = put(1, [18, 0, 14], [19, 2, 15]); const beyond = put(2, [15, 0, 8], [16, 3, 9]); const near = put(3, [14.4, 1.6, 17.5], [15, 2.8, 18.1]);
  const things = Object.assign(Object.create(Things.prototype), { placed: [statue, beside, beyond, near] }); const eye = new Vector3(15.5, 2.9, 18.6); const before = [SHARED.uCut.value, SHARED.uFocus.value.clone()]; SHARED.uCut.value = 1; SHARED.uFocus.value.set(15.5, 0, 11.2);
  for (let i = 0; i < 20; i += 1) things._yield(eye, i * 33); assert.deepEqual(things.placed.map((o) => o.dye.w), [0, 1, 1, 0]); assert.equal(shown.get(0), false, "it costs nothing while it is gone"); assert.ok(things.gone(15.5, 15.5) && !things.gone(18.5, 14.5), "its name can go with it");
  SHARED.uFocus.value.set(15.5, 0, 24); for (let i = 0; i < 20; i += 1) things._yield(eye.clone().setZ(31.5), 660 + i * 33); assert.ok(things.placed.every((o) => o.dye.w === 1 && !o.gone)); assert.equal(shown.get(0), true);
  // A machine 9 cm beside the line to a guest by the west wall, whom it covers by half (casino_floor_south 4,11): it stays by itself, and goes when it asks for room.
  const machine = (id, clear) => ({ ...put(id, [4.22, 0.05, 14.4], [4.78, 2.27, 15.06]), clear }); const pair = [machine(4, 0), machine(5, 0.3)]; things.placed = pair; SHARED.uFocus.value.set(4.5, 0, 11.5);
  for (let i = 0; i < 20; i += 1) things._yield(new Vector3(5.36, 2.89, 18.93), 2000 + i * 33); assert.deepEqual(pair.map((o) => o.dye.w), [1, 0]);
  [SHARED.uCut.value] = before; SHARED.uFocus.value.copy(before[1]);
});

check("a file of cubes becomes faces, colours and places in the light", () => {
  // Two cubes of 10 cm side by side seen from above, one gold, one red; and the red one's side, of one colour.
  const header = { tones: [[250, 200, 90, 0], [200, 20, 30, 1]], stuffs: [{ rough: 0.25, metal: 1, glow: 0, coat: 0, vary: 0.1, tilt: 1, grain: 1 }, { rough: 0.5, metal: 0, glow: 4, coat: 0, vary: 0, tilt: 0, grain: 2, dye: 1 }], parts: [{ name: "a", n: [1, 0, 1, 0, 0, 0], cell: 0.1, at: [1, 0, 2], light: 1, hollow: 0, cut: 1 }], sheet: [64, 32], columns: [] };
  const columns = [[1, 0], [0, 0], [0, 0], [0, 1], [0, 0], [2, 0], [0, 1], []]; header.columns = columns.map((c) => c.length); let head = JSON.stringify(header); head += " ".repeat((4 - (head.length % 4)) % 4);
  const file = new Uint8Array(8 + head.length + columns.flat().length); file.set([..."VOX1"].map((c) => c.charCodeAt(0))); new DataView(file.buffer).setUint32(4, head.length, true); file.set([...head].map((c) => c.charCodeAt(0)), 8); file.set(columns.flat(), 8 + head.length);
  const atlas = new Atlas(64, 16); const { parts: [{ geometry, cut }], rects } = readVox(file, { atlas }); const at = (name, i) => Array.from({ length: geometry.attributes[name].itemSize }, (_, k) => geometry.attributes[name].array[i * geometry.attributes[name].itemSize + k]); assert.equal(rects, 2); assert.equal(cut, 1);
  const { min, max } = geometry.boundingBox; assert.deepEqual([min, max].flatMap((p) => p.toArray().map((x) => +x.toFixed(3))), [1, 0, 2, 1.2, 0.1, 2.1]);
  for (let r = 0; r < 2; r += 1) { const [a, b, c] = [0, 1, 2].map((k) => new Vector3(...at("position", r * 4 + k))); const n = b.sub(a).cross(c.sub(a)).normalize(); assert.ok(n.distanceTo(new Vector3(...at("normal", r * 4).slice(0, 3)).divideScalar(127)) < 1e-3, "faces look outwards"); }
  assert.equal(at("_look", 0)[2], 64, "the red one glows"); assert.equal(at("_look", 4)[1], 255, "gold is metal"); const dot = (i) => { const [x, y] = at("_texel", i); const o = (Math.floor(y / 2) * atlas.width + Math.floor(x / 2)) * 4; return [...atlas.data.slice(o, o + 3)]; }; assert.deepEqual(dot(0), [200, 20, 30]); assert.deepEqual(dot(4), [250, 200, 90]);
  assert.deepEqual([...lightSheet([2, 3, 1], [1, 2, 2], 4).x], [0, 0, 3], "high ones first, in their order"); assert.equal(lightSheet([2, 3, 1], [1, 2, 2], 4).height, 3);
});

/** The JSON inside a glb. */
const unpacked = (path) => { const b = readFileSync(join(world, path)); return b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b; };
function model(path) { const b = unpacked(path); assert.equal(b.toString("latin1", 0, 4), "glTF", path); return JSON.parse(b.toString("utf8", 20, 20 + b.readUInt32LE(12))); }
const bytes = (path) => statSync(join(world, path)).size;

for (const id of rooms) check(`${id}: files, format, size`, () => {
  assert.ok(ROOMS[id], "a room of the map"); const spec = json(`${id}/room.json`); const glb = model(`${id}/room.glb`); const names = Object.keys(spec.layers); assert.ok(names.length, "it has light"); assert.ok(!glb.images?.length, "no pictures in the model");
  for (const name of names) assert.match(name, /^(always|day_(dawn|morning|noon|gold|dusk|night)|lamp_\w+)$/);
  for (const m of glb.materials ?? []) assert.ok(library[m.name] || spec.materials?.[m.name] || /^water_/.test(m.name) || m.pbrMetallicRoughness, `material ${m.name}`);
  let [high, low] = [bytes(`${id}/room.glb`), bytes(`${id}/room.small.glb`)]; const hour = hourAt(0.62); const due = sharesAt(spec, look, hour);
  spec.atlases.forEach((atlas, n) => { for (const [name, { k, S }] of Object.entries(atlas.layers)) { assert.ok(k > 0 && S > 0, name); assert.ok(names.includes(name), `${name} is a layer`); for (const tag of ["", ".small"]) { const size = bytes(`${id}/lm${n}.${name}${tag}.webp`); if (due[name] > 0) { if (tag) low += size; else high += size; } } } });
  if (spec.cubes) {
    // Made of cubes: the light's sheet is worked out by the game as it was by the baker, or every wall would show the light of another.
    for (const [file, tag] of [["room.vox", ""], ["room.small.vox", ".small"]]) {
      const { header, plane, w, h, tone, mosaic, dark } = parseVox(unpacked(`${id}/${file}`)); const count = header.parts.reduce((n, p) => n + p.n.reduce((a, b) => a + b, 0), 0); assert.equal(count, plane.length, file); const [{ w: wide, h: high_, small }] = spec.atlases; assert.deepEqual(header.sheet, tag ? small : [wide, high_], `${file}: sheet`);
      let i = 0; let faces = 0; let hollow = 0; const ws = new Uint16Array(count); const hs = new Uint16Array(count); for (const part of header.parts) for (let k = part.n.reduce((a, b) => a + b, 0); k > 0; k -= 1, i += 1) { if (!tone[i]) faces += w[i] * h[i]; else assert.ok(tone[i] <= header.tones.length); if (part.hollow) hollow += w[i] * h[i]; if (part.light) { ws[i] = Math.ceil(w[i] / part.light); hs[i] = Math.ceil(h[i] / part.light); } }
      assert.equal(mosaic.length, faces, `${file}: colours`); assert.equal(dark.length, hollow, `${file}: hollows`); assert.ok(mosaic.every((t) => t < header.tones.length)); assert.ok(lightSheet(ws, hs, header.sheet[0]).height <= header.sheet[1], `${file}: the light fits`); assert.ok(count <= (tag ? 120000 : 300000), `${file}: ${count} rectangles`);
      if (tag) low += bytes(`${id}/${file}`); else high += bytes(`${id}/${file}`);
    }
  }
  for (const { is } of spec.things ?? []) for (const tag of ["", "_lo"]) assert.ok(existsSync(join(world, `things/${is}${tag}.vox`)), `thing ${is}${tag}`);
  for (const node of glb.nodes ?? []) if (node.extras?.lm != null) assert.ok(spec.atlases[node.extras.lm], `${node.name}: atlas ${node.extras.lm}`);
  if (spec.volume) { const { count: [x, y, z], layers, ys } = spec.volume; assert.equal(unpacked(`${id}/volume.bin`).length, x * y * z * 16 * 2 * layers.length, "volume"); assert.ok(y <= 4 && (!ys || ys.length === y)); assert.ok(layers.every((l) => names.includes(l))); high += bytes(`${id}/volume.bin`); low += bytes(`${id}/volume.bin`); }
  if (spec.deep) { const [power, level] = spec.deep; assert.ok(spec.deep.length === 2 && power >= 0 && power <= 1 && level > 0, "deep: [power, level]"); }
  for (const { at, box } of spec.probes) assert.ok(at.every((v, i) => v > box[0][i] && v < box[1][i]), "a probe stands inside its walls");
  assert.ok(high <= 4e6, `${(high / 1e6).toFixed(1)} MB at dusk on high`); assert.ok(low <= 1.5e6, `${(low / 1e6).toFixed(1)} MB at dusk on low`);
});

for (const id of rooms) if (json(`${id}/room.json`).cubes) check(`${id}: near and far take turns, and the floor mirrors the simpler room`, () => {
  const maps = { texture: () => null }; const probes = [{ at: new Vector3(15, 2, 15), texture: null, uniforms: { uBoxMin: { value: new Vector3() }, uBoxMax: { value: new Vector3(30, 8, 30) } } }]; const lighting = { maps, probes, share: () => null };
  const fine = new RoomCubes(unpacked(`${id}/room.vox`), { quality: "high", lighting }); const plain = new RoomCubes(unpacked(`${id}/room.small.vox`), { quality: "high", lighting, light: maps }); fine.pair(plain);
  const eye = (mesh, layers) => layers.some((n) => mesh.layers.isEnabled(n)); const drawn = (mesh) => Math.min(mesh.geometry.index.count - mesh.geometry.drawRange.start, mesh.geometry.drawRange.count) / 3;
  assert.ok(plain.meshes.every((o) => o.layers.isEnabled(ONLY_MIRROR) === !o.userData.dry) && fine.meshes.every((o) => !o.layers.isEnabled(ONLY_MIRROR)), "the mirror sees one room"); assert.ok(fine.pairs.length > fine.meshes.length * 0.6, "most parts have both levels");
  for (const { near } of fine.pairs) if (near.userData.tile) assert.equal(near.geometry.index.version, 1, `${near.name}: its faces in their new order go to the graphics card again`);
  for (const { far } of fine.pairs) { const { tile } = far.userData; if (!tile) continue; const { min, max } = far.geometry.boundingBox; assert.ok(min.x > tile[0] - 0.06 && max.x < tile[2] + 0.06 && min.z > tile[1] - 0.06 && max.z < tile[3] + 0.06, `${far.name} stays on its piece of the plan`); }
  const most = fine.meshes.reduce((n, o) => n + o.geometry.index.count / 3, 0);
  for (const at of [[15, 2.9, 32], [15, 2.9, 15], [4, 2.9, 24], [15, 2.9, 32]]) {
    fine.look(new Vector3(...at), 870); let sum = 0; for (const o of [...fine.meshes, ...plain.meshes]) if (eye(o, [0, NO_MIRROR])) sum += drawn(o);
    for (const { near, far, close, inside, all } of fine.pairs) { assert.equal(eye(far, [0, NO_MIRROR]), !close, far.name); assert.equal(eye(near, [0, NO_MIRROR]), close || inside < all, near.name); assert.equal(drawn(near), (close ? all : all - inside) / 3, `${near.name}: what reaches into the next piece stays`); }
    assert.ok(sum < most * 0.72, `${Math.round(sum / 1000)} of ${Math.round(most / 1000)} thousand triangles from ${at}`);
  }
  fine.dispose(); plain.dispose();
});
for (const id of rooms) if (json(`${id}/room.json`).cubes) check(`${id}: a pier that is away stays away when the simpler room arrives, and comes back whole`, () => {
  const maps = { texture: () => null }; const probes = [{ at: new Vector3(15, 2, 15), texture: null, uniforms: { uBoxMin: { value: new Vector3() }, uBoxMax: { value: new Vector3(30, 8, 30) } } }]; const lighting = { maps, probes, share: () => null }; const was = [SHARED.uCut.value, SHARED.uFocus.value.clone()]; SHARED.uCut.value = 1; let paired = 0;
  const load = (file, light) => new RoomCubes(unpacked(`${id}/${file}`), { quality: "high", lighting, light }); const fine = load("room.vox"); const all = fine.giving; const piers = all.filter((o) => !o.wall); let now = 0;
  // The guest arrives right behind each of them; the simpler room comes a moment later.
  const stand = (one, there) => { fine.giving = [one]; const { min, max } = one.box; const x = (min.x + max.x) / 2; SHARED.uFocus.value.set(x, 0, there ? min.z - 1 : max.z + 30); const eye = new Vector3(x, Math.min(2.9, (min.y + max.y) / 2 + 0.5), max.z + (there ? 0.5 : 40)); for (let i = 0; i < 40; i += 1) fine._yield(eye, now += 33); fine.giving = all; };
  for (const one of piers) { stand(one, true); assert.equal(one.gone, 1, one.name); } const own = piers.map((one) => one.meshes.length); const plain = load("room.small.vox", maps); fine.pair(plain); paired = piers.reduce((n, one, i) => n + one.meshes.length - own[i], 0);
  for (const { name, meshes, away } of piers) assert.ok(meshes.every((mesh) => !mesh.visible && mesh.userData.gone) && away.every((share) => share.value === 1), `${name}: something of it still hides the guest`);
  for (const one of piers) { stand(one, false); assert.ok(one.meshes.every((mesh) => mesh.visible) && one.away.every((share) => share.value === 0), `${one.name}: it stands again`); }
  if (piers.length) assert.ok(paired > 0, "the simpler room has piers too"); fine.dispose(); plain.dispose(); SHARED.uCut.value = was[0]; SHARED.uFocus.value.copy(was[1]);
});
// What is to be used is there to be seen, and nobody walks through what stands on the floor. Rooms are listed here once they are clean.
for (const id of ["strip_sidewalk", "registration_lobby", "main_resort", "casino_floor_south", "mandalay_beach", "high_limit_salon", "betty_bar", "race_sports_book"]) {
  const solid = await cubesInTheWay(docs, id);
  check(`${id}: what can be used stands there, and open floor is open`, () => {
    for (const { p, at: [x, z], use, solid: foot } of ROOMS[id].props) if (use && foot) { const [w, d] = foot; let there = false; for (let a = -w / 2; a <= w / 2; a += 0.2) for (let b = -d / 2; b <= d / 2; b += 0.2) there ||= Boolean(solid.hit(x + a, z + b, { r: 0.1, from: 0.1, to: 2 })); assert.ok(there, `${p} at ${x}, ${z}: "${use.prompt}" hangs over nothing`); }
    const { collision } = compileMap(JSON.parse(readFileSync(join(docs, `rpg/js/data/maps/${id}.json`), "utf8"))); const through = [];
    collision.forEach((row, z) => row.forEach((shut, x) => { if (!shut && x > 2 && x < 27 && z > 3 && z < 27) { const name = solid.hit(x + 0.5, z + 0.5, { r: 0.12, from: 0.3, to: 1.4 }); if (name) through.push(`${x},${z} ${name}`); } })); assert.deepEqual(through, [], "one can walk through");
  });
}
// A bus and a lorry in a row hide the house one comes to see.
check("only one tall vehicle at a time before the doors, and none runs into another", () => {
  const lanes = ROOMS.strip_sidewalk.props.filter(({ p }) => p === "stripTraffic"); const [from, to] = [7, 23]; const was = SHARED.uFocus.value.clone(); const { fetch } = globalThis; globalThis.fetch = () => new Promise(() => {}); // the rules alone: no cars are loaded
  const street = new Traffic(lanes, { materials: {}, probes: [], quality: "low", lamps: null, crossing: { x: [from, to], door: [[15, 1.5, 0]] } }); globalThis.fetch = fetch; street.shade = {}; street._place = () => {}; SHARED.uFocus.value.set(15, 0, 22); let gone = 0;
  for (let k = 0; k < 12000; k += 1) {
    const before = street.all.map(({ s }) => s); street.tick(0.05); gone += street.all.filter(({ s }, i) => s < before[i]).length;
    const there = street.all.filter(({ tall, s, half, lane: { x, dir } }) => tall && x + dir * s + half > from && x + dir * s - half < to); assert.ok(there.length < 2, `${there.map(({ kind }) => kind)} after ${k / 20} s`);
    for (const { cars, reach } of street.lanes) for (const a of cars) for (const b of cars) if (a !== b) assert.ok(((b.s - a.s + reach * 2) % (reach * 2)) > a.half + b.half + 0.5, `${a.kind} in ${b.kind}`);
  }
  assert.ok(gone > 100, `the road stands still: ${gone}`); SHARED.uFocus.value.copy(was); street.over = true;
});
console.log(`traced: ${passed} checks, ${rooms.length} rooms`);
