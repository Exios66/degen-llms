#!/usr/bin/env node
/**
 * The people (docs/js/gfx/people.js and docs/assets/people) without a browser: every look finds somebody who is dressed for it, every body is whole and stays
 * within its budget, moves without falling apart, and wears and holds real things.
 * What is solid is measured with cubes of 2.5 cm (scripts/realism/voxel/people-solid.mjs).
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
import { folk, readFrom } from "../docs/js/gfx/folk.js";
import { CARRIES, HAIRSTYLES, HATS, OUTFITS, POSES, randomGuest } from "../docs/js/gfx/looks.js";
import { loadMotion, loadPart, MOTION, Mover } from "../docs/js/gfx/motion.js";
import { Person } from "../docs/js/gfx/people.js";
import { loadHeld } from "../docs/js/gfx/voxel/held.js";
import { unzip } from "../docs/js/gfx/voxel/vox-file.js";
import { contacts, solids } from "./realism/voxel/people-solid.mjs";
import { Box3, Vector3 } from "../docs/vendor/three.bundle.js";

const people = join(dirname(fileURLToPath(import.meta.url)), "../docs/assets/people"); let passed = 0;
const check = async (name, fn) => { const t=Date.now(); try { await fn(); passed += 1; console.log(`  ok  ${name}`, Date.now()-t); } catch (e) { console.log("  BAD ", name, String(e.message).slice(0,9000)); } };
const read = (path) => { const b = readFileSync(join(people, path)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const book = JSON.parse(readFileSync(join(people, "cast.json"), "utf8")); const things = await loadThings(async () => read("things.bin")); await loadMotion(read("motion.bin"));
await loadHeld(async (name) => read(name)); for (const part of new Set(Object.values(MOTION.parts).flat())) await loadPart(part, read(`motion-${part}.bin`));
const id = (o) => o.id ?? o; const ids = Object.keys(book.people).filter((n)=>["Tuxedo_Male_02","Tuxedo_Male_03","Business_Female_02","Tuxedo_Male_04","Business_Male_02","Female_Adult_15","Gown_02","Cocktail_02","Pilot_Male_02","Female_Adult_11","Pilot_Female_02","Business_Female_03","Female_Adult_13","Male_Adult_13","Male_Adult_03","Bride_01","Female_Adult_01","Bellman_01","Business_Female_01","Business_Female_04","Business_Male_03","Gown_01","Female_Adult_10","Female_Adult_06","Aloha_Male_01","Dealer_Female_06","Aloha_Male_02","Aloha_Male_03","Bellman_02","Bellman_03","Boxer_01","Boxer_02","Business_Male_04","Business_Male_05","Business_Male_06","Business_Male_07","Chef_Female_01","Chef_Male_01","Cocktail_01","Dealer_Female_01","Dealer_Female_02","Dealer_Female_03","Dealer_Female_04","Dealer_Female_05","Dealer_Female_07","Dealer_Female_08","Dealer_Female_09","Dealer_Female_11","Dealer_Male_01","Dealer_Male_02","Dealer_Male_03","Dealer_Male_04","Dealer_Male_05","Dealer_Male_06","Female_Adult_02","Female_Adult_03","Female_Adult_04","Female_Adult_05","Male_Adult_07","Male_Adult_19","Male_Adult_04","Business_Male_01"].includes(n)); const files = new Map(); const near = new Map(); readFrom(async (path) => read(path)); await folk.open();
for (const name of ids) { files.set(name, { large: await unzip(read(`vox/${name}.vox`)), small: await unzip(read(`vox/${name}_s.vox`)) }); near.set(name, await folk._load(name, true)); }
const figure = (name) => near.get(name).figure;
const cast = (look, seed = 1) => { const got = castLook(look, book, { seed }); assert.ok(got.id && near.has(got.id), `somebody plays ${JSON.stringify(look)}`); return got; };

await check("everybody is whole, dressed and within the budget", () => {
  const { bones } = book; assert.ok(bones.length <= 80 && book.parent.every((p, i) => p < i), "one skeleton, parents first");
  for (const name of ids) {
    const { shape, figure: f } = near.get(name); const g = shape.geometry; const { position, skinIndex, skinWeight } = g.attributes; const count = position.count;
    assert.ok(position.array.every(Number.isFinite), `${name}: every point is a number`); assert.ok(g.index.array.every((i) => i < count), `${name}: every corner exists`); assert.ok(shape.slots.every((s) => bones.includes(s.bone)), `${name}: every bone exists`);
    // One bone a point: nothing can bend, nothing can tear.
    for (let i = 0; i < count; i += 1) { assert.ok(skinIndex.getX(i) < shape.slots.length, `${name}: piece of point ${i}`); assert.ok(skinWeight.array[i * 4] === 255 && skinWeight.array[i * 4 + 1] === 0, `${name}: weights of point ${i}`); }
    const [full, mid, low] = shape.ranges.map(([, n]) => n / 3); assert.ok(full <= 48000 && mid <= 14000 && low <= 4500, `${name}: ${full}, ${mid}, ${low} triangles`); assert.ok(shape.ranges.every(([from, n]) => from + n <= g.index.count && n > 900), `${name}: three versions`);
    for (const level of [0, 1, 2]) for (const part of ["head", "top", "hips", "armL", "armR", "foreL", "foreR", "restL", "restR", "thighL", "thighR", "shinL", "shinR", "footL", "footR"]) assert.ok(shape.parts.get(level).some((p) => p.name === part), `${name}: ${part} in version ${level}`);
    const zones = new Set(shape.paint.map((p) => p.zone).filter(Boolean)); for (const zone of ["eyes", "mouth"]) assert.ok([...zones].some((z) => z.startsWith(zone)), `${name}: ${zone} are drawn`);
    const child = book.people[name].sex === "c"; assert.ok(child ? f.tall > 0.8 : f.tall > 1.4 && f.tall < 2.2, `${name}: a grown-up's height`);
  }
  for (const name of ids) assert.ok((book.people[name].tags ?? []).length, `${name}: it is known what they wear`);
});

await check("every piece is shut, in one lump, and the same from both sides of a cube", () => {
  for (const name of ids) for (const [size, levels] of [["small", [1, 2]], ["large", [0]]]) for (const level of levels) for (const p of solids(files.get(name)[size], level)) {
    const at = `${name}, ${p.name}, version ${level}`; assert.ok(p.count > 0, `${at}: something is in it`); assert.equal(p.open, 0, `${at}: every row of cubes that begins also ends`);
    // Loose bits would hover beside the body.
    // Legs under a long skirt are only there where they may show.
    if (/^(thigh|shin)/.test(p.name) && near.get(name).shape.slots.some((s) => s.name === "skirt3")) continue;
    const [a, b, c] = p.size; const seen = new Uint8Array(p.full.length); let most = 0; for (let from = 0; from < seen.length; from += 1) { if (!p.full[from] || seen[from]) continue; const line = [from]; seen[from] = 1; for (let k = 0; k < line.length; k += 1) { const i = line[k]; const x = i % a; const y = Math.floor(i / a) % b; const z = Math.floor(i / a / b); for (let dz = -1; dz <= 1; dz += 1) for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) { const u = x + dx; const v = y + dy; const w = z + dz; if (u < 0 || v < 0 || w < 0 || u >= a || v >= b || w >= c) continue; const j = u + a * (v + b * w); if (p.full[j] && !seen[j]) { seen[j] = 1; line.push(j); } } } most = Math.max(most, line.length); }
    assert.ok(most >= p.count * 0.8, `${at}: ${p.count - most} of ${p.count} cubes are loose`);
  }
});

await check("nobody has a triangle lying on its face", () => {
  const u = new Vector3(); const v = new Vector3(); const n = new Vector3(); const at = new Vector3();
  for (const name of ids) { const g = near.get(name).shape.geometry; const p = g.attributes.position; const m = g.attributes.normal; const index = g.index.array;
    for (let t = 0; t < index.length; t += 3) { const [a, b, c] = index.subarray(t, t + 3); at.fromBufferAttribute(p, a); u.fromBufferAttribute(p, b).sub(at); v.fromBufferAttribute(p, c).sub(at); n.fromBufferAttribute(m, a); assert.ok(u.cross(v).dot(n) > 0, `${name}: triangle ${t / 3}`); } }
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
    for (const d of dyes) assert.ok(d === null || (d.length >= 3 && d.every((v) => Number.isFinite(v) && v >= 0)), `${outfit}: dyes are colours`);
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
    const f = figure(name); if (f.hatted || book.people[name].sex === "c") continue; frame.fit(f.joints, f.parents); frame.solve(); const { crown, nose } = f.anchors; let top = -Infinity; for (const p of solids(files.get(name).large, 0)) if (p.name === "head" || p.name === "crown") top = Math.max(top, p.origin[1] + p.low[1] + p.size[1] * p.cell);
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

await check("no hand goes through the own body, no joint opens, both feet stay on the floor", async () => {
  // Cubes of 2.5 cm: one of them deep is a sleeve that touches. Who lies, kneels, rides or swims has the feet elsewhere.
  const TOUCH = 0.051; const all = POSES.map(id).filter((p) => !["swim", "recline", "sleep", "kneel", "paddle", "surf", "astride", "tumble"].includes(p)); const some = ["Business_Male_01", "Gown_01", "Female_Adult_11", "Male_Adult_04"]; const bad = new Map(); let worst = { arm: 0 };
  // Her cape is .6 m wide and falls from the shoulders: the arms move under it. Everything else is asked of her too.
  const CAPE = "Female_Adult_10"; let open = { gap: 0 };
  for (const name of [...some, ...ids.filter((n) => !some.includes(n))]) {
    const pieces = solids(files.get(name).small, 1); const fine = solids(files.get(name).large, 0); const walk = "walk"; const child = book.people[name].sex === "c";
    for (const pose of some.includes(name) ? [...all, walk] : ["idle", "talk", walk]) {
      const who = new Person({ who: name }); await who.ready; who.pose = pose === walk ? "idle" : pose; let t = 0; const at = () => `${name}, ${pose} at ${t.toFixed(1)} s`;
      for (let k = 0; k < 120; k += 1) {
        t += 1 / 30; who.update(1 / 30, t, pose === walk ? 1.3 : 0); if (t < 0.7 || k % (some.includes(name) ? 12 : 24)) continue; const c = contacts(who, pieces, fine); if (name === CAPE) c.arm = 0; if (c.arm > worst.arm) worst = { ...c, at: at() }; if (c.gap > open.gap) open = { ...c, at: at() };
const wrong = (what, how) => { const key = `${name}, ${pose}: ${what}`; if (how > (bad.get(key)?.[0] ?? 0)) bad.set(key, [how, `${key}, ${how.toFixed(1)} at ${t.toFixed(1)} s`]); };
        if (c.arm >= TOUCH) wrong(`${c.where} (cm)`, c.arm * 100); if (c.gap >= 0.2) wrong(`${c.joint} is open (%)`, c.gap * 100); if (c.low < -0.012) wrong("in the floor (cm)", -c.low * 100); if (c.low > 0.02 && !child && !["cheer", "dance", "sit", "table", "slot"].includes(pose)) wrong("in the air (cm)", c.low * 100);
      }
      who.dispose();
    }
  }
  assert.deepEqual([...bad.values()].map(([, text]) => text), [], "nobody does what no body can"); console.log(`      deepest ${(worst.arm * 100).toFixed(1)} cm (${worst.at}, ${worst.where}), joints open by ${(open.gap * 100).toFixed(0)} % at most (${open.at}, ${open.joint})`);
});

await check("the files are small, and none is missing", () => {
  const size = (path) => { assert.ok(existsSync(join(people, path)), path); return statSync(join(people, path)).size; }; const known = new Set();
  for (const name of ids) for (const [s, most] of [["", 60], ["_s", 20]]) { const file = `vox/${name}${s}.vox`; known.add(file); const kb = size(file) / 1024; assert.ok(kb < most, `${name}${s}: ${kb.toFixed(0)} KB`); }
  for (const file of readdirSync(join(people, "vox"))) assert.ok(known.has(`vox/${file}`), `vox/${file} belongs to nobody`);
  assert.match(readFileSync(join(people, "LICENSE-rocketbox.txt"), "utf8"), /MIT License[\s\S]*Permission is hereby granted/, "the licence of the people lies beside them");
  let bytes = 0; for (const file of [...known, "cast.json", "motion.bin", "things.bin", "held.vox", "worn.vox"]) bytes += size(file); assert.ok(bytes < 12e6, `${(bytes / 1e6).toFixed(1)} MB`); console.log(`      ${ids.length} people, ${(bytes / 1e6).toFixed(2)} MB`);
});

console.log(`people: ${passed} checks`);
