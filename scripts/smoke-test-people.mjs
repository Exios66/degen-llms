#!/usr/bin/env node
/**
 * The people (docs/js/gfx/people.js and docs/assets/people) without a browser: every look can be cut and sewn, is dressed, stays within its budget,
 * moves without falling apart, and wears and holds real things.
 * Run: node scripts/smoke-test-people.mjs
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildFigure, fetchFigure, figurePlan, loadFigures, readFrom } from "../docs/js/gfx/figures.js";
import { Frame } from "../docs/js/gfx/figure-frame.js";
import { loadThings, wornThings } from "../docs/js/gfx/figure-things.js";
import { loadMotion, Mover } from "../docs/js/gfx/motion.js";
import { CARRIES, HAIRSTYLES, HATS, OUTFITS, POSES } from "../docs/js/gfx/people-toy.js";
import { CAST } from "../docs/js/gfx/cast.js";
import { Vector3 } from "../docs/vendor/three.bundle.js";

const people = join(dirname(fileURLToPath(import.meta.url)), "../docs/assets/people"); let passed = 0;
const check = async (name, fn) => { await fn(); passed += 1; console.log(`  ok  ${name}`); };
const read = (path) => { const b = readFileSync(join(people, path)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
readFrom(async (path) => read(path)); const book = await loadFigures(); const things = await loadThings(async () => read("things.bin")); await loadMotion(read("motion.bin"));
const cut = async (look) => { await fetchFigure(look); return buildFigure(look); };
const DRESS = /head|hands|hair|beard|shoe|legs|eyes/; const id = (o) => o.id ?? o;

await check("every outfit is cut for men and women, and nobody goes without clothes", async () => {
  for (const outfit of OUTFITS.map(id)) for (const femme of [false, true]) {
    const look = { outfit, femme }; const f = await cut(look); const name = `${outfit}${femme ? " (she)" : ""}`; const count = f.position.length / 3;
    assert.ok(figurePlan(look).pieces.some(({ piece }) => !DRESS.test(piece)), `${name} wears something`);
    assert.ok(f.position.every(Number.isFinite), `${name}: every point is a number`); assert.ok(f.index.every((i) => i < count), `${name}: every corner exists`);
    const [near, mid, far] = f.levels.map(([, n]) => n / 3); assert.ok(near <= 14000 && mid <= 4500 && far <= 2500, `${name}: ${near}, ${mid}, ${far} triangles`);
    assert.ok(f.layers.length <= 10, `${name}: ${f.layers.length} pictures`); assert.ok(f.anchors.crown.at[1] > 1.4 && f.anchors.crown.at[1] < 2.1, `${name}: a grown-up's height`);
  }
});

await check("every head of hair and everybody in the cast can be made", async () => {
  for (const hairstyle of HAIRSTYLES.map(id)) for (const femme of [false, true]) assert.ok((await cut({ outfit: "suit", femme, hairstyle })).position.length, hairstyle);
  for (const [name, look] of Object.entries(CAST)) assert.ok((await cut(look)).position.length, name);
});

await check("hats sit on the head, and hair stays under them", async () => {
  for (const hat of HATS.map(id)) for (const femme of [false, true]) {
    const look = { outfit: "suit", femme, hat, hairstyle: "curly" }; const f = await cut(look); const { add } = wornThings(f, look); assert.ok(add.length, `${hat} is there`);
    const { bone, at } = f.anchors.crown; let low = Infinity; for (const part of add) { assert.ok(part.skinIndex.every((b, i) => i % 4 || b === bone), `${hat} moves with the head`); for (let i = 1; i < part.position.length; i += 3) low = Math.min(low, Math.abs(part.position[i] - at[1])); }
    assert.ok(low < 0.05, `${hat} touches the crown`);
  }
  for (const glasses of [true, "shades"]) { const f = await cut({ outfit: "suit" }); assert.ok(wornThings(f, { glasses }).add.length, "glasses have a frame"); }
});

await check("everything that can be carried is there, and hands reach it", async () => {
  const f = await cut({ outfit: "suit" }); for (const carry of CARRIES.map(id)) {
    assert.ok(things.things[carry], carry); const m = new Mover({ joints: f.joints, sex: f.sex, seed: 7 }); for (let k = 0; k < 40; k += 1) m.update(0.05, k * 0.05, { pose: carry === "broom" ? "sweep" : "idle", speed: 0, heading: 0, turn: 0, carry });
    assert.ok(m.grip && m.grip.at.every(Number.isFinite), `${carry} has its place`);
  }
  for (const name of ["chair", "wheel", "badge", "lanyard", "wristband"]) assert.ok(things.things[name], name);
});

await check("every pose moves, in one piece, and the feet stay on the floor", async () => {
  const f = await cut({ outfit: "suit" }); const frame = new Frame(); frame.fit(f.joints, book.parent); const names = book.bones; const at = new Vector3();
  const foot = [names.indexOf("footL"), names.indexOf("footR")];
  for (const pose of POSES.map(id)) {
    const m = new Mover({ joints: f.joints, sex: f.sex, seed: 11 }); let low = Infinity;
    for (let k = 0; k < 200; k += 1) {
      m.update(0.05, k * 0.05, { pose, speed: 0, heading: 0, turn: 0 }); frame.q.set(m.q); frame.root.set(m.root); frame.due = true; frame.update(); frame.solve();
      assert.ok(frame.boneMatrices.every(Number.isFinite), `${pose} is made of numbers`); for (const b of foot) { at.fromArray(frame.at, b * 3); low = Math.min(low, at.y); }
    }
    if (["idle", "talk", "listen", "guard", "deal", "wave", "drink", "phone"].includes(pose)) assert.ok(low > 0.02 && low < 0.16, `${pose}: ankles at ${low.toFixed(3)} m`);
  }
});

await check("the files are small, and none is missing", () => {
  let bytes = 0; const add = (path) => { assert.ok(existsSync(join(people, path)), path); bytes += statSync(join(people, path)).size; };
  for (const dir of ["piece", "tex"]) for (const file of readdirSync(join(people, dir))) add(`${dir}/${file}`); for (const file of ["people.json", "motion.bin", "things.bin"]) add(file);
  for (const name of Object.keys(book.layers)) for (const kind of ["c", "n"]) assert.ok(existsSync(join(people, `tex/${name}_${kind}.webp`)), `${name}_${kind}.webp`);
  assert.ok(bytes < 5.5 * 1048576, `${(bytes / 1048576).toFixed(1)} MB`); console.log(`      ${(bytes / 1048576).toFixed(2)} MB of people`);
});

console.log(`people: ${passed} checks`);
