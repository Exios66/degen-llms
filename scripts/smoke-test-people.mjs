#!/usr/bin/env node
/**
 * The people (docs/js/gfx/people.js and docs/assets/people) without a browser: every look finds somebody who is dressed for it, every body is whole and stays
 * within its budget, moves without falling apart, and wears and holds real things.
 * Run: node scripts/smoke-test-people.mjs
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { castLook, isFemme } from "../docs/js/gfx/casting.js";
import { CAST } from "../docs/js/gfx/cast.js";
import { Frame } from "../docs/js/gfx/figure-frame.js";
import { loadThings, wornThings } from "../docs/js/gfx/figure-things.js";
import { figureOf, readBody, rounder, upright } from "../docs/js/gfx/folk.js";
import { CARRIES, HAIRSTYLES, HATS, OUTFITS, POSES, randomGuest } from "../docs/js/gfx/looks.js";
import { loadMotion, Mover } from "../docs/js/gfx/motion.js";
import { Box3, Vector3 } from "../docs/vendor/three.bundle.js";

const people = join(dirname(fileURLToPath(import.meta.url)), "../docs/assets/people"); let passed = 0;
const check = async (name, fn) => { await fn(); passed += 1; console.log(`  ok  ${name}`); };
const read = (path) => { const b = readFileSync(join(people, path)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const book = JSON.parse(readFileSync(join(people, "cast.json"), "utf8")); const things = await loadThings(async () => read("things.bin")); await loadMotion(read("motion.bin"));
const id = (o) => o.id ?? o; const ids = Object.keys(book.people); const near = new Map(); const far = new Map();
for (const name of ids) { near.set(name, await readBody(read(`${book.people[name].file}.bin`))); far.set(name, await readBody(read(`${book.people[name].file}.s.bin`))); }
const figure = (name) => figureOf(near.get(name), book.people[name], book);
const cast = (look, seed = 1) => { const got = castLook(look, book, { seed }); assert.ok(got.id && near.has(got.id), `somebody plays ${JSON.stringify(look)}`); return got; };

await check("everybody is whole, dressed and within the budget", () => {
  const { bones } = book; assert.ok(bones.length <= 80 && book.parent.every((p, i) => p < i), "one skeleton, parents first");
  for (const name of ids) for (const [size, bodies] of [["large", near], ["small", far]]) {
    const b = bodies.get(name); const at = `${name} (${size})`; const count = b.position.length / 3;
    assert.ok(b.position.every(Number.isFinite), `${at}: every point is a number`); assert.ok(b.index.every((i) => i < count), `${at}: every corner exists`); assert.ok(b.bones.every((i) => i < bones.length), `${at}: every bone exists`);
    for (let i = 0; i < count; i += 1) assert.equal(b.weights[i * 4] + b.weights[i * 4 + 1] + b.weights[i * 4 + 2] + b.weights[i * 4 + 3], 255, `${at}: weights of point ${i}`);
    const [full, mid, low] = b.ranges.map(([, n]) => n / 3); assert.ok(full <= 14000 && mid <= 4500 && low <= 2500, `${at}: ${full}, ${mid}, ${low} triangles`); assert.ok(b.ranges.every(([from, n]) => from + n <= b.index.length && n > 900), `${at}: three versions`);
    const box = new Box3().setFromArray(b.position); const child = book.people[name].sex === "c"; assert.ok(Math.abs(box.min.y) < 0.03, `${at}: feet on the floor`); assert.ok(child ? box.max.y > 0.8 : box.max.y > 1.4 && box.max.y < 2.2, `${at}: a grown-up's height`);
    for (const part of [0, 1, 3]) assert.ok(b.part.includes(part), `${at}: body, head and eyes`);
  }
  for (const name of ids) assert.ok((book.people[name].tags ?? []).length, `${name}: it is known what they wear`);
});

await check("whoever stands near is rounder, whole and not too heavy", () => {
  for (const name of ids) {
    const was = near.get(name); const b = rounder(was); const count = b.part.length; const [from, n] = b.ranges[0]; assert.ok(n / 3 <= 14500 && n >= was.ranges[0][1], `${name}: ${n / 3} triangles`); assert.equal(from + n, b.index.length, `${name}: every corner is drawn`);
    assert.ok(b.index.every((i) => i < count) && b.position.length === count * 3 && b.uv.length === count * 2, `${name}: every corner exists`); for (let i = 0; i < count; i += 1) assert.equal(b.weights[i * 4] + b.weights[i * 4 + 1] + b.weights[i * 4 + 2] + b.weights[i * 4 + 3], 255, `${name}: weights of point ${i}`);
    // No crack may open: an edge that had a neighbour still has one.
    const loose = (body) => { const spot = (i) => [0, 1, 2].map((k) => Math.round(body.position[i * 3 + k] * 1e5)).join(); const edges = new Map(); const [at, all] = body.ranges[0]; for (let t = at; t < at + all; t += 3) if (body.part[body.index[t]] !== 2) for (let k = 0; k < 3; k += 1) { const key = [spot(body.index[t + k]), spot(body.index[t + ((k + 1) % 3)])].sort().join("|"); edges.set(key, (edges.get(key) ?? 0) + 1); } return [...edges.values()].filter((c) => c === 1).length; };
    const before = loose(was); assert.ok(loose(b) <= before * 2, `${name}: seams stay shut`);
  }
});

await check("nobody has a triangle lying on its face", () => {
  const u = new Vector3(); const v = new Vector3(); const n = new Vector3(); const at = new Vector3();
  for (const name of ids) { const { position: p, normal: m, part, index } = upright(near.get(name)); const wide = m.length / part.length;
    for (let t = 0; t < index.length; t += 3) { const [a, b, c] = index.subarray(t, t + 3); if (part[a] === 2) continue; at.fromArray(p, a * 3); u.fromArray(p, b * 3).sub(at); v.fromArray(p, c * 3).sub(at); n.set(0, 0, 0); for (const i of [a, b, c]) n.add(at.fromArray(m, i * wide)); assert.ok(u.cross(v).dot(n) >= -1e-6, `${name}: triangle ${t / 3}`); } }
});

/** What must be among the clothes of whoever plays an outfit. */
const DRESSED = {
  tux: /tux/, suit: /suit|business/, business: /business|suit/, bachelor: /tux|evening|suit/, concierge: /staff:concierge|suit/, dealer: /staff:dealer/, server: /staff:server/, valet: /staff:valet/, security: /staff:security/, chef: /staff:chef/, housekeeper: /staff:housekeeper/, lifeguard: /staff:lifeguard/,
  gown: /gown|evening/, bride: /bride/, bridesmaid: /bridesmaid|gown|cocktail/, cocktail: /cocktail|evening/, sundress: /sundress|resort|casual/, showgirl: /showgirl/, polo: /polo|casual/, tee: /tee|casual/, hoodie: /hoodie|casual/, jersey: /jersey|sporty/, aloha: /aloha|resort/, tourist: /tourist|resort|casual/,
  cowboy: /cowboy/, biker: /biker/, jumpsuit: /jumpsuit/, robe: /robe/, swim: /pool|resort/, boxer: /boxer|sporty/, knight: /knight/,
};
/** Clothes nobody in the library owns yet, and what is worn in their place. Take a line out as soon as somebody has them. */
const INSTEAD = {
  "tux (she)": /suit|evening/, "cowboy (she)": /casual/, robe: /resort|pool/, "robe (she)": /resort|pool/, knight: /staff:valet|suit/, "knight (she)": /staff:valet|suit/, jumpsuit: /staff:valet|evening/, "jumpsuit (she)": /staff:valet|evening/, "showgirl (she)": /gown|cocktail/,
};
const HERS = new Set(["gown", "cocktail", "sundress", "bride", "bridesmaid", "showgirl"]);
await check("every outfit has somebody who wears it, men and women", () => {
  const poor = []; const instead = [];
  for (const outfit of OUTFITS.map(id)) for (const femme of HERS.has(outfit) ? [true] : [false, true]) {
    const { id: who, dyes } = cast({ outfit, femme }); const { tags, sex } = book.people[who]; assert.equal(sex, femme ? "f" : "m", `${outfit}: ${who}`); const name = `${outfit}${femme ? " (she)" : ""}`; const right = tags.some((t) => (DRESSED[outfit] ?? /./).test(t));
    if (INSTEAD[name]) { assert.ok(!right, `${name}: ${who} has it now, take the line out of INSTEAD`); assert.ok(tags.some((t) => INSTEAD[name].test(t)), `${name}: ${who} is not even dressed like it`); instead.push(`${name}: ${who}`); } else if (!right) poor.push(`${name}: ${who}`);
    for (const d of dyes) assert.ok(d === null || (d.length === 4 && d.every((v) => Number.isFinite(v) && v >= 0)), `${outfit}: dyes are colours`);
  }
  assert.deepEqual(poor, [], "nobody wears what was asked for"); if (instead.length) console.log(`      not in the library, dressed as near as can be: ${instead.join(", ")}`);
});

await check("every head of hair and everybody in the cast can be had", () => {
  for (const hairstyle of HAIRSTYLES.map(id)) for (const femme of [false, true]) cast({ outfit: "suit", femme, hairstyle });
  for (const [name, look] of Object.entries(CAST)) { const { id: who } = cast(look); if (look.who) assert.equal(who, look.who, `${name} is there`); assert.equal(book.people[who].sex === "f", isFemme(look), name); }
});

await check("a full house has few twins", () => {
  const worn = new Map(); const seen = new Set(); for (let i = 0; i < 40; i += 1) { const look = randomGuest(`guest-${i}`, "casino"); const got = castLook(look, book, { seed: i * 31 + 5, worn }); worn.set(got.id, (worn.get(got.id) ?? 0) + 1); seen.add(JSON.stringify([got.id, got.dyes])); }
  assert.ok(seen.size >= 36, `${seen.size} of 40 guests differ`); assert.ok(Math.max(...worn.values()) <= 4, `nobody stands there ${Math.max(...worn.values())} times`);
});

await check("hats sit on the head, glasses on the nose", () => {
  const at = new Vector3(); const frame = new Frame();
  for (const name of ids) {
    const f = figure(name); if (f.hatted || book.people[name].sex === "c") continue; frame.fit(f.joints, f.parents); frame.solve(); const { crown, nose } = f.anchors; const points = near.get(name); let top = -Infinity; for (let i = 0; i < points.part.length; i += 1) if (points.part[i] === 1) top = Math.max(top, points.position[i * 3 + 1]);
    assert.ok(Math.abs(crown[1] - top) < 0.05, `${name}: the crown`); assert.ok(nose[2] > f.anchors.eyes[2], `${name}: the nose is in front of the eyes`);
    for (const hat of HATS.map(id)) {
      const list = wornThings(f, { hat }, false); assert.ok(list.length, `${hat} is there`); let low = Infinity;
      for (const { object, follow } of list) { follow(frame); const p = object.geometry.attributes.position; for (let i = 0; i < p.count; i += 1) { at.fromBufferAttribute(p, i).applyMatrix4(object.matrix); low = Math.min(low, Math.abs(at.y - crown[1])); assert.ok(at.y > f.anchors.eyes[1] - (hat === "veil" ? 0.7 : 0.45), `${hat} is on the head of ${name}`); } }
      assert.ok(low < 0.05, `${hat} touches the crown of ${name}`);
    }
    for (const glasses of ["clear", "shades"]) assert.ok(f.glasses || wornThings(f, { glasses }, false).length, "glasses have a frame");
  }
});

const HIM = ids.find((n) => book.people[n].sex === "m"); const HER = ids.find((n) => book.people[n].sex === "f");
await check("everything that can be carried is there, and hands reach it", () => {
  for (const name of [HIM, HER]) { const f = figure(name); for (const carry of CARRIES.map(id)) {
    assert.ok(things.things[carry], carry); const m = new Mover({ joints: f.joints, sex: f.sex, seed: 7 }); for (let k = 0; k < 40; k += 1) m.update(0.05, k * 0.05, { pose: carry === "broom" ? "sweep" : "idle", speed: 0, heading: 0, turn: 0, carry });
    assert.ok(m.grip && Array.from(m.grip.at).every(Number.isFinite), `${carry} has its place`);
  } }
  for (const name of ["chair", "wheel", "badge", "lanyard", "wristband"]) assert.ok(things.things[name], name);
});

await check("boxing gloves close round the hands and go where they go", () => {
  const frame = new Frame(); const at = new Vector3(); const hand = new Vector3();
  for (const name of ids.filter((n) => book.people[n].tags.includes("boxer"))) {
    const f = figure(name); frame.fit(f.joints, f.parents); const list = wornThings(f, { gloves: 0xb3263e }, false); assert.equal(list.length, 2, `${name} has two`);
    for (const lift of [0, 1.1]) for (const [k, side] of ["L", "R"].entries()) {
      const arm = book.bones.indexOf(`arm${side}`) * 4; frame.q[arm] = Math.sin(lift / 2); frame.q[arm + 3] = Math.cos(lift / 2); frame.solve(); const { object, follow } = list[k]; follow(frame); hand.fromArray(frame.at, book.bones.indexOf(`middle1${side}`) * 3);
      const p = object.geometry.attributes.position; let far = 0; const mid = new Vector3(); for (let i = 0; i < p.count; i += 1) { at.fromBufferAttribute(p, i).applyMatrix4(object.matrix); far = Math.max(far, at.distanceTo(hand)); mid.add(at); } mid.divideScalar(p.count);
      assert.ok(far < 0.24, `${name}: a glove of ${far.toFixed(2)} m`); assert.ok(mid.distanceTo(hand) < 0.08, `${name}: the hand is inside`);
    }
  }
});

await check("every pose moves, in one piece, and the feet stay on the floor", () => {
  const frame = new Frame(); const at = new Vector3(); const foot = [book.bones.indexOf("footL"), book.bones.indexOf("footR")];
  for (const name of [HIM, HER]) { const f = figure(name); frame.fit(f.joints, book.parent); for (const pose of POSES.map(id)) {
    const m = new Mover({ joints: f.joints, sex: f.sex, seed: 11 }); let low = Infinity; let moved = 0; let last = null;
    for (let k = 0; k < 200; k += 1) {
      m.update(0.05, k * 0.05, { pose, speed: 0, heading: 0, turn: 0 }); frame.q.set(m.q); if (m.at) frame.from.set(m.at); frame.root.set(m.root); frame.due = true; frame.update();
      assert.ok(frame.boneMatrices.every(Number.isFinite), `${pose} is made of numbers`); for (const b of foot) { at.fromArray(frame.at, b * 3); low = Math.min(low, at.y); } if (last) moved += frame.at.reduce((s, x, i) => s + Math.abs(x - last[i]), 0); last = frame.at.slice();
    }
    assert.ok(moved > 0.05, `${pose}: nobody is a statue`); if (["idle", "talk", "listen", "guard", "deal", "wave", "drink", "phone"].includes(pose)) assert.ok(low > 0.02 && low < 0.16, `${pose}: ankles at ${low.toFixed(3)} m`);
  } }
});

await check("the files are small, and none is missing", () => {
  const size = (path) => { assert.ok(existsSync(join(people, path)), path); return statSync(join(people, path)).size; }; const known = new Set();
  for (const name of ids) for (const [s, most] of [["", 370], [".s", 133]]) { const files = [`${s}.bin`, `_c${s}.webp`, `_n${s}.webp`, `_m${s}.webp`].map((tail) => `${book.people[name].file}${tail}`); files.forEach((f) => known.add(f)); const kb = files.reduce((sum, f) => sum + size(f), 0) / 1024; assert.ok(kb < most, `${name}${s}: ${kb.toFixed(0)} KB`); }
  for (const file of readdirSync(join(people, "cast"))) assert.ok(known.has(`cast/${file}`), `cast/${file} belongs to nobody`);
  assert.match(readFileSync(join(people, "LICENSE-rocketbox.txt"), "utf8"), /MIT License[\s\S]*Permission is hereby granted/, "the licence of the people lies beside them");
  let bytes = 0; for (const file of [...known, "cast.json", "motion.bin", "things.bin"]) bytes += size(file); assert.ok(bytes < 45e6, `${(bytes / 1e6).toFixed(1)} MB`); console.log(`      ${ids.length} people, ${(bytes / 1e6).toFixed(2)} MB`);
});

console.log(`people: ${passed} checks`);
