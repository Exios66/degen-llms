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
import { ROOM, figureMaterial, worldMaterial } from "../docs/js/gfx/traced/light.js";
import { TracedLight, sharesAt } from "../docs/js/gfx/traced/room-light.js";
import { TONE, TONE_GLSL } from "../docs/js/gfx/traced/tone.js";
import { WORLD } from "../docs/js/gfx/world-files.js";
import { hourAt, newHour } from "../docs/js/gfx/vegas/hours.js";
import { DataUtils, MeshPhysicalMaterial, ShaderChunk, Vector3 } from "../docs/vendor/three.bundle.js";
import { ROOMS } from "../docs/rpg/js/world3d/rooms/index.js";

const docs = join(dirname(fileURLToPath(import.meta.url)), "../docs"); const world = join(docs, "assets/world"); let passed = 0;
const check = (name, fn) => { fn(); passed += 1; console.log(`  ok  ${name}`); };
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
  const sum = (dir) => readdirSync(join(world, dir)).filter((f) => f.endsWith(".webp")).reduce((n, f) => n + statSync(join(world, dir, f)).size, 0); const [high, low] = [sum("tex") + statSync(join(world, "traffic.glb")).size, sum("tex/low")];
  assert.ok(high <= 8e6, `${(high / 1e6).toFixed(1)} MB of materials and cars`); assert.ok(low <= 1.5e6, `${(low / 1e6).toFixed(1)} MB of materials on low`);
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
  for (const node of glb.nodes ?? []) if (node.extras?.lm != null) assert.ok(spec.atlases[node.extras.lm], `${node.name}: atlas ${node.extras.lm}`);
  if (spec.volume) { const { count: [x, y, z], layers, ys } = spec.volume; assert.equal(unpacked(`${id}/volume.bin`).length, x * y * z * 16 * 2 * layers.length, "volume"); assert.ok(y <= 4 && (!ys || ys.length === y)); assert.ok(layers.every((l) => names.includes(l))); high += bytes(`${id}/volume.bin`); low += bytes(`${id}/volume.bin`); }
  for (const { at, box } of spec.probes) assert.ok(at.every((v, i) => v > box[0][i] && v < box[1][i]), "a probe stands inside its walls");
  assert.ok(high <= 4e6, `${(high / 1e6).toFixed(1)} MB at dusk on high`); assert.ok(low <= 1.5e6, `${(low / 1e6).toFixed(1)} MB at dusk on low`);
});

console.log(`traced: ${passed} checks, ${rooms.length} rooms`);
