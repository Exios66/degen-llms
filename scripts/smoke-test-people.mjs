#!/usr/bin/env node
/**
 * The people (docs/js/gfx/people.js and docs/assets/people) without a browser: every look finds somebody who is dressed for it, every body is whole and stays
 * within its budget, moves without falling apart, and holds real things in the same one draw.
 * What is solid is measured with cubes of 3 cm (scripts/realism/voxel/figures/solid.mjs).
 * Run: node scripts/smoke-test-people.mjs
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { castLook, isFemme } from "../docs/js/gfx/casting.js";
import { CAST } from "../docs/js/gfx/cast.js";
import { Frame } from "../docs/js/gfx/figure-frame.js";
import { openThings } from "../docs/js/gfx/figure-vox.js";
import { folk, readFrom } from "../docs/js/gfx/folk.js";
import { CARRIES, HAIRSTYLES, OUTFITS, POSES, randomGuest } from "../docs/js/gfx/looks.js";
import { loadMotion, loadPart, MOTION, Mover } from "../docs/js/gfx/motion.js";
import { Person } from "../docs/js/gfx/people.js";
import { parseVox, unzip } from "../docs/js/gfx/voxel/vox-file.js";
import { contacts, depth, put, solids } from "./realism/voxel/figures/solid.mjs";
import { Vector3 } from "../docs/vendor/three.bundle.js";

const people = join(dirname(fileURLToPath(import.meta.url)), "../docs/assets/people"); let passed = 0;
const check = async (name, fn) => { await fn(); passed += 1; console.log(`  ok  ${name}`); };
const read = (path) => { const b = readFileSync(join(people, path)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const book = JSON.parse(readFileSync(join(people, "cast.json"), "utf8")); await loadMotion(read("motion.bin"));
openThings(await unzip(read("things.vox"))); for (const part of new Set(Object.values(MOTION.parts).flat())) await loadPart(part, read(`motion-${part}.bin`));
const id = (o) => o.id ?? o; const ids = Object.keys(book.people); const files = new Map(); const near = new Map(); readFrom(async (path) => read(path)); await folk.open();
for (const name of ids) { files.set(name, { large: await unzip(read(`vox/${name}.vox`)), small: await unzip(read(`vox/${name}_s.vox`)) }); near.set(name, await folk._load(name, true)); }
const figure = (name) => near.get(name).figure;
/** Which share of the outside of each piece has the colour of skin. */
function coloured(bytes) {
  const { header, tone, mosaic, w, h } = parseVox(bytes); const bare = header.paint.map((p) => p.stuff === "skin"); const all = {}; let i = 0; let m = 0;
  for (const part of header.parts) for (let k = part.n.reduce((a, b) => a + b, 0); k > 0; k -= 1, i += 1) { const size = w[i] * h[i]; const own = (all[part.name] ??= [0, 0]); own[1] += size; const skin = (t) => { const [a, b] = header.tones[t]; return bare[a * 256 + b - 1] ? 1 : 0; }; if (tone[i]) own[0] += size * skin(tone[i] - 1); else { for (let c = 0; c < size; c += 1) own[0] += skin(mosaic[m + c]); m += size; } }
  return Object.fromEntries(Object.entries(all).map(([name, [a, b]]) => [name, a / b]));
}
const cast = (look, seed = 1) => { const got = castLook(look, book, { seed }); assert.ok(got.id && near.has(got.id), `somebody plays ${JSON.stringify(look)}`); return got; };

await check("everybody is whole, dressed and within the budget", () => {
  const { bones } = book; assert.ok(bones.length <= 80 && book.parent.every((p, i) => p < i), "one skeleton, parents first");
  for (const name of ids) {
    const { shape, figure: f } = near.get(name); const g = shape.geometry; const { position, skinIndex, skinWeight } = g.attributes; const count = position.count;
    assert.ok(position.array.every(Number.isFinite), `${name}: every point is a number`); assert.ok(g.index.array.every((i) => i < count), `${name}: every corner exists`); assert.ok(shape.slots.every((s) => bones.includes(s.bone)), `${name}: every bone exists`);
    // One bone a point, or the two it lies between: an arm, a leg, a skirt is one piece, nothing can tear and nothing can hang on a third.
    const mixes = new Set([...shape.parts.values()].flat().flatMap(({ mix }) => (mix ?? []).slice(1).map(([, to], i) => `${mix[i][1]} ${to}`)));
    for (let i = 0; i < count; i += 1) { const [a, b, c, d] = skinWeight.array.subarray(i * 4, i * 4 + 4); const [p, q] = [skinIndex.getX(i), skinIndex.getY(i)]; assert.ok(p < shape.slots.length && q < shape.slots.length, `${name}: piece of point ${i}`); assert.ok(a + b === 255 && c === 0 && d === 0, `${name}: weights of point ${i}`); if (b) assert.ok(mixes.has(`${shape.slots[p].name} ${shape.slots[q].name}`), `${name}: point ${i} hangs between ${shape.slots[p].name} and ${shape.slots[q].name}`); }
    const [full, mid, low] = shape.ranges.map(([, n]) => n / 3); assert.ok(full <= 6000 && mid <= 3500 && low <= 1200, `${name}: ${full}, ${mid}, ${low} triangles`); assert.ok(shape.ranges.every(([from, n]) => from + n <= g.index.count && n > 900), `${name}: three versions`);
    // Under a gown that reaches the floor nobody has legs.
    const gown = shape.slots.some((s) => s.under !== undefined && s.under < 0.12);
    for (const level of [0, 1, 2]) for (const part of ["head", "neck", "mid", "hips", "armL", "armR", "footL", "footR", ...(gown ? ["skirt0"] : ["thighL", "thighR"]), ...(level ? [] : ["restL", "restR", "gripL", "gripR"])]) assert.ok(shape.parts.get(level).some((p) => p.name === part), `${name}: ${part} in version ${level}`);
    for (const level of [1, 2]) for (const side of ["L", "R"]) assert.ok(shape.parts.get(level).some((p) => p.name === `paw${side}` || p.name === `rest${side}`), `${name}: a hand in version ${level}`);
    const { eyes, mouth, brow, colours } = shape.drawn; for (const lid of ["open", "half", "shut"]) assert.ok(eyes[lid].slice(2).some((row) => /d/.test(row)), `${name}: eyes ${lid}`); for (const say of ["rest", "smile", "wide", "talk1", "talk2", "talk3", "round"]) assert.ok(mouth[say].length > 3, `${name}: mouth ${say}`); assert.ok(brow.length > 2 && colours.d, `${name}: brows`);
    // Both halves of a face are the same: nobody has a crooked eye.
    for (const lid of ["open", "half", "shut"]) { const rows = eyes[lid].slice(2).map((row) => row.replace(/[^.]/g, "x")); const wide = Math.max(...rows.map((row) => row.length)); assert.ok(rows.every((row) => { const full = row.padEnd(wide, "."); return full === [...full].reverse().join(""); }), `${name}: eyes ${lid} are not alike`); }
    // With both files read, each version must still find its face among the paints: a cube without a paint is black.
    const { data, paint, faceDots } = shape; for (let i = 0; i < data.length / 4; i += 1) assert.ok(!data[i * 4 + 3] || data[i * 4] * 256 + data[i * 4 + 1] <= paint.length, `${name}: every cube has a paint`);
    const cells = new Set(); for (let i = 1; i < faceDots.length; i += 2) cells.add(paint[(faceDots[i] - (faceDots[i] % 5)) / 5 - 1].cell.join()); for (const x of [-4, 3]) for (const y of [-1, 0, 1]) assert.ok(cells.has(`${x},${y}`), `${name}: nothing to draw an eye on at ${x}, ${y}`); assert.ok(cells.size > 120, `${name}: a face of ${cells.size} cubes`);
    const child = book.people[name].sex === "c"; assert.ok(child ? f.tall > 0.8 : f.tall > 1.4 && f.tall < 2.2, `${name}: a grown-up's height`);
  }
  for (const name of ids) assert.ok(book.people[name].named || (book.people[name].tags ?? []).length, `${name}: it is known what they wear`);
});

await check("everybody is dressed, children from the neck to the arms", () => {
  for (const name of ids) {
    const child = book.people[name].sex === "c"; const { shape } = near.get(name); const f = files.get(name).large; const share = coloured(f);
    assert.ok((share.hips ?? 0) === 0, `${name}: hips`); assert.ok((share.skirt0 ?? 0) === 0, `${name}: skirt`); assert.ok(share.mid <= (child ? 0.06 : 0.36), `${name}: ${Math.round(share.mid * 100)} % of the chest is bare`); assert.ok(shape.paint.some((p) => p.stuff !== "skin" && p.stuff !== "hair" && p.zone !== "face"), name);
    // Nothing gapes at the waist: chest, seat and what is worn below reach into each other all the way round.
    for (const [bytes, level] of [[f, 0], [files.get(name).small, 1], [files.get(name).small, 2]]) {
      const pieces = solids(bytes, level); const ends = (n) => { const p = pieces.find((x) => x.name === n); return p && [p.origin[1] + p.low[1], p.origin[1] + p.low[1] + p.size[1] * p.cell]; }; const mid = ends("mid"); const hips = ends("hips"); const below = ends("skirt0") ?? ends("thighL");
      assert.ok(mid[0] < hips[1] - 0.007, `${name}, version ${level}: chest and seat are ${((mid[0] - hips[1]) * 100).toFixed(1)} cm apart`); assert.ok(hips[0] < below[1] - 0.007, `${name}, version ${level}: seat and what is below are ${((hips[0] - below[1]) * 100).toFixed(1)} cm apart`);
    }
  }
});

await check("every piece is shut, in one lump, and the same from both sides of a cube", () => {
  for (const name of ids) for (const [size, levels] of [["small", [1, 2]], ["large", [0]]]) for (const level of levels) { const pieces = solids(files.get(name)[size], level); for (const p of pieces) {
    const at = `${name}, ${p.name}, version ${level}`; assert.ok(p.count > 0, `${at}: something is in it`); assert.equal(p.open, 0, `${at}: every row of cubes that begins also ends`);
    // Loose bits would hover beside the body.
    // Legs under a long skirt are only there where they may show.
    if (/^thigh/.test(p.name) && near.get(name).shape.slots.some((s) => s.name === "skirt3")) continue;
    const [a, b, c] = p.size; const seen = new Uint8Array(p.full.length); let most = 0; const lumps = []; for (let from = 0; from < seen.length; from += 1) { if (!p.full[from] || seen[from]) continue; const line = [from]; seen[from] = 1; for (let k = 0; k < line.length; k += 1) { const i = line[k]; const x = i % a; const y = Math.floor(i / a) % b; const z = Math.floor(i / a / b); for (let dz = -1; dz <= 1; dz += 1) for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) { const u = x + dx; const v = y + dy; const w = z + dz; if (u < 0 || v < 0 || w < 0 || u >= a || v >= b || w >= c) continue; const j = u + a * (v + b * w); if (p.full[j] && !seen[j]) { seen[j] = 1; line.push(j); } } } most = Math.max(most, line.length); lumps.push(line); }
    // The two cups of a headset, blooms in the hair: a hat may be of several bits if each lies on the head.
    if (p.name === "hat") { const head = pieces.find((x) => x.name === "head"); const c = p.cell; const near = (i) => { const q = [(i % a) + 0.5, (Math.floor(i / a) % b) + 0.5, Math.floor(i / a / b) + 0.5].map((v, k) => p.low[k] + v * c + p.origin[k] - head.origin[k]); return [0, c, 2 * c].flatMap((e) => [[e, 0, 0], [-e, 0, 0], [0, -e, 0], [0, 0, e], [0, 0, -e]]).some((d) => depth(head, ...q.map((v, k) => v + d[k]))); }; assert.ok(lumps.every((line) => line.some(near)), `${at}: a bit of it hovers`); continue; }
    assert.ok(most >= p.count * 0.8, `${at}: ${p.count - most} of ${p.count} cubes are loose`);
  } }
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
  "tux (she)": /suit|evening/, knight: /staff:valet|suit/, "knight (she)": /staff:valet|suit/, jumpsuit: /staff:valet|evening/, "jumpsuit (she)": /staff:valet|evening/, "showgirl (she)": /gown|cocktail/,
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
  assert.ok(folk.most >= 40, "a room may hold as many different people as it has guests"); assert.ok(seen.size >= 36, `${seen.size} of 40 guests differ`); assert.ok(Math.max(...worn.values()) <= 4, `nobody stands there ${Math.max(...worn.values())} times`);
});

await check("hats sit on the head, glasses on the nose", () => {
  let hats = 0; let glasses = 0;
  for (const name of ids) {
    const f = figure(name); const { crown, nose, eyes } = f.anchors; const pieces = solids(files.get(name).large, 0); const top = (p) => p.origin[1] + p.low[1] + p.size[1] * p.cell; const head = pieces.find((p) => p.name === "head"); const hat = pieces.find((p) => p.name === "hat");
    assert.ok(Math.abs(crown[1] - Math.max(top(head), hat ? top(hat) : 0)) < 0.03, `${name}: the crown`); assert.ok(nose[2] >= eyes[2], `${name}: the nose is in front of the eyes`);
    if (hat) {
      hats += 1; assert.ok(hat.bone === "head", `${name}: the hat goes with the head`); const low = hat.origin[1] + hat.low[1]; assert.ok(low < top(head) + 0.012, `${name}: the hat hovers`);
      // Both eyes are free.
      for (const s of [-1, 1]) for (let y = -0.02; y <= 0.021; y += 0.01) for (let z = 0; z < 0.2; z += hat.cell / 2) assert.equal(depth(hat, s * eyes[0] - hat.origin[0], eyes[1] + y - hat.origin[1], eyes[2] + z - hat.origin[2]), 0, `${name}: the hat hides an eye`);
    } else assert.ok(!book.people[name].hat || !hat, name);
    if (book.people[name].glasses) { glasses += 1; const [x, y, ...rows] = near.get(name).shape.drawn.over ?? near.get(name).shape.drawn.eyes.open; assert.ok(y >= -1 && y - rows.length < 0 && x < -6 && rows[0].length + x > 6, `${name}: glasses lie before both eyes, half ones just below`); }
  }
  assert.ok(hats > 25 && glasses > 12, `${hats} hats, ${glasses} pairs of glasses`);
});

const HIM = ids.find((n) => book.people[n].sex === "m"); const HER = ids.find((n) => book.people[n].sex === "f");
const wearing = async (name, look, pose = "idle", speed = 0) => { const who = new Person({ who: name, ...look }); await who.ready; assert.equal(who.id, name); who._level = 0; who.pose = pose; for (let k = 1; k < 80; k += 1) who.update(1 / 30, k / 30, speed); who.frame.due = true; who.frame.update(); return who; };
/** Middle and reach of what hangs on a slot, in the space of the body. */
const spread = (who, slot) => {
  const { shape, frame } = who; const s = shape.slots.findIndex((x) => x.name === slot); assert.ok(s >= 0, `${slot} is there`); const g = shape.geometry.attributes; const m = frame.boneMatrices.subarray(s * 16, s * 16 + 16); const list = []; for (let i = 0; i < g.position.count; i += 1) if (g.skinIndex.getX(i) === s) list.push(put(m, g.position.getX(i), g.position.getY(i), g.position.getZ(i), [0, 0, 0]));
  assert.ok(list.length, `${slot} has cubes`); const low = [0, 1, 2].map((k) => Math.min(...list.map((p) => p[k]))); const high = [0, 1, 2].map((k) => Math.max(...list.map((p) => p[k]))); const faces = []; const index = shape.geometry.index.array; const at = (i) => put(m, g.position.getX(i), g.position.getY(i), g.position.getZ(i), [0, 0, 0]); for (let i = 0; i < index.length; i += 3) if (g.skinIndex.getX(index[i]) === s) faces.push([at(index[i]), at(index[i + 1]), at(index[i + 2])]); return { low, high, list, faces };
};
const bone = (who, name) => { const i = who.names.indexOf(name) * 3; return [...who.frame.at.subarray(i, i + 3)].map((v, k) => v - (k === 0 ? who.frame.rig.shift[0] : k === 2 ? who.frame.rig.shift[1] : 0)); };
/** How far a place is from the nearest side of a thing. */
const reach = ({ faces }, p) => Math.min(...faces.map(([a, b, c]) => {
  // Each triangle is half of a rectangle: its corner with the right angle and the two sides from there.
  const from = (o, q) => q.map((v, k) => v - o[k]); const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2]; const [o, q, r] = [[a, b, c], [b, c, a], [c, a, b]].reduce((x, y) => (Math.abs(dot(from(y[0], y[1]), from(y[0], y[2]))) < Math.abs(dot(from(x[0], x[1]), from(x[0], x[2]))) ? y : x));
  const u = from(o, q); const v = from(o, r); const d = from(o, p); const s = Math.min(1, Math.max(0, dot(d, u) / dot(u, u))); const w = Math.min(1, Math.max(0, dot(d, v) / dot(v, v))); return Math.hypot(...d.map((x, k) => x - u[k] * s - v[k] * w));
}));
const one = (who, what) => { const meshes = []; who.root.traverse((o) => o.isMesh && meshes.push(o)); assert.equal(meshes.length, 1, `${what}: one draw`); assert.ok(who.shape.ranges[0][1] / 3 < 7600 && who.shape.ranges[2][1] / 3 < (what === "wheelchair" ? 1800 : 1600), `${what}: ${who.shape.ranges.map(([, n]) => n / 3)} triangles`); assert.ok(who.frame.boneMatrices.every(Number.isFinite), `${what}: numbers`); };
await check("everything that can be carried lies in a hand, and is one draw with whoever has it", async () => {
  for (const name of [HIM, HER]) for (const carry of CARRIES.map(id)) {
    const who = await wearing(name, { carry }, carry === "broom" ? "sweep" : "idle", carry === "suitcase" ? 1.1 : 0); one(who, carry); const { grip } = who.move; assert.ok(grip && [...grip.at].every(Number.isFinite), `${carry} has its place`); const thing = spread(who, `+${carry}`);
    // The palm lies .09 m from the wrist. A suitcase stands on its own while its owner does.
    const far = Math.min(...["middle1L", "middle1R"].map((b) => reach(thing, bone(who, b)))); assert.ok(far < (["towel", "tray"].includes(carry) ? 0.2 : 0.11), `${carry}: ${(far * 100).toFixed(0)} cm from the hand of ${name}`); assert.ok(thing.low[1] > -0.03, `${carry} is in the floor by ${(-thing.low[1] * 100).toFixed(0)} cm`); who.dispose();
  }
  for (const worn of ["badge", "lanyard", "wristband"]) { const who = await wearing(HIM, { worn }); one(who, worn); const at = worn === "wristband" ? bone(who, "handL") : bone(who, "top"); assert.ok(reach(spread(who, `+${worn}`), at) < 0.2, worn); who.dispose(); }
  const who = await wearing(HIM, { wheelchair: true, worn: "badge" }); one(who, "wheelchair"); const chair = spread(who, "+chair"); assert.ok(chair.low[1] > -0.01 && Math.abs(chair.low[0] + chair.high[0]) < 0.03, "the wheelchair stands on the floor"); for (const wheel of ["+wheelL", "+wheelR"]) { const w = spread(who, wheel); assert.ok(Math.abs(w.low[1]) < 0.02 && w.high[1] < 0.65, `${wheel} rolls on the floor`); }
  const was = who.frame.boneMatrices.slice(); for (let k = 0; k < 10; k += 1) who.update(1 / 30, 4 + k / 30, 1); who.frame.due = true; who.frame.update(); const s = who.shape.slots.findIndex((x) => x.name === "+wheelL") * 16; assert.ok(Math.abs(was[s + 5] - who.frame.boneMatrices[s + 5]) > 0.01, "the wheels turn"); who.dispose();
});

await check("boxing gloves close round the hands and go where they go", async () => {
  for (const name of ids.filter((n) => book.people[n].tags.includes("boxer"))) for (const pose of ["idle", "cheer", "wave"]) {
    const who = await wearing(name, { gloves: 0xb3263e }, pose); one(who, "gloves"); for (const side of ["L", "R"]) {
      const { low, high, list } = spread(who, `+glove${side}`); const hand = bone(who, `middle1${side}`); const mid = low.map((v, k) => (v + high[k]) / 2); const far = Math.max(...list.map((p) => Math.hypot(...p.map((v, k) => v - hand[k])))); assert.ok(far < 0.24, `${name}: a glove of ${far.toFixed(2)} m`); assert.ok(Math.hypot(...mid.map((v, k) => v - hand[k])) < 0.08, `${name}, ${pose}: the hand is inside`);
      for (const kind of ["rest", "grip"]) { const s = who.shape.slots.findIndex((x) => x.name === kind + side) * 16; assert.ok(who.frame.boneMatrices.subarray(s, s + 12).every((v) => v === 0), `${name}: no hand looks out of the glove`); }
    } who.dispose();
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
  // Cubes of 3 cm: one of them deep is a sleeve that touches. Who lies, kneels, rides or swims has the feet elsewhere.
  const TOUCH = 0.061; const all = POSES.map(id).filter((p) => !["swim", "recline", "sleep", "kneel", "paddle", "surf", "astride", "tumble"].includes(p)); const some = ["Business_Male_01", "Gown_01", "Female_Adult_11", "Male_Adult_04"]; const bad = new Map(); let worst = { arm: 0 };
  let open = { gap: 0 };
  for (const name of [...some, ...ids.filter((n) => !some.includes(n))]) {
    const pieces = solids(files.get(name).small, 1); const fine = solids(files.get(name).large, 0); const walk = "walk"; const child = book.people[name].sex === "c"; const gown = near.get(name).shape.slots.some((s) => s.name.startsWith("skirt") && s.under < 0.05); // its feet may stay under the cloth
    for (const pose of some.includes(name) ? [...all, walk] : ["idle", "talk", walk]) {
      const who = new Person({ who: name }); await who.ready; who.pose = pose === walk ? "idle" : pose; let t = 0; const at = () => `${name}, ${pose} at ${t.toFixed(1)} s`;
      for (let k = 0; k < 120; k += 1) {
        t += 1 / 30; who.update(1 / 30, t, pose === walk ? 1.3 : 0); if (t < 0.7 || k % (some.includes(name) ? 12 : 24)) continue; const c = contacts(who, pieces, fine); if (c.arm > worst.arm) worst = { ...c, at: at() }; if (c.gap > open.gap) open = { ...c, at: at() };
const wrong = (what, how) => { const key = `${name}, ${pose}: ${what}`; if (how > (bad.get(key)?.[0] ?? 0)) bad.set(key, [how, `${key}, ${how.toFixed(1)} at ${t.toFixed(1)} s`]); };
        if (c.arm >= TOUCH) wrong(`${c.where} (cm)`, c.arm * 100); if (c.gap >= 0.2) wrong(`${c.joint} is open (%)`, c.gap * 100); if (c.low < -0.012) wrong("in the floor (cm)", -c.low * 100); if (c.low > 0.02 && !(c.low === Infinity && gown) && !child && !["cheer", "dance", "sit", "table", "slot"].includes(pose)) wrong("in the air (cm)", c.low * 100);
      }
      who.dispose();
    }
  }
  assert.deepEqual([...bad.values()].map(([, text]) => text), [], "nobody does what no body can"); console.log(`      deepest ${(worst.arm * 100).toFixed(1)} cm (${worst.at}, ${worst.where}), joints open by ${(open.gap * 100).toFixed(0)} % at most (${open.at}, ${open.joint})`);
});

await check("the files are small, and none is missing", () => {
  const size = (path) => { assert.ok(existsSync(join(people, path)), path); return statSync(join(people, path)).size; }; const known = new Set();
  for (const name of ids) { let kb = 0; for (const s of ["", "_s"]) { const file = `vox/${name}${s}.vox`; known.add(file); kb += size(file) / 1024; } assert.ok(kb < 30, `${name}: ${kb.toFixed(0)} KB`); }
  for (const file of readdirSync(join(people, "vox"))) assert.ok(known.has(`vox/${file}`), `vox/${file} belongs to nobody`);
  assert.match(readFileSync(join(people, "LICENSE-rocketbox.txt"), "utf8"), /MIT License[\s\S]*Permission is hereby granted/, "the licence of the people lies beside them");
  let bytes = 0; for (const file of [...known, "cast.json", "motion.bin", "things.vox"]) bytes += size(file); assert.ok(bytes < 6e6, `${(bytes / 1e6).toFixed(1)} MB`); console.log(`      ${ids.length} people, ${(bytes / 1e6).toFixed(2)} MB`);
});

console.log(`people: ${passed} checks`);
