/**
 * Movement of the guests in numbers: every pose with every thing in hand, on big, small and heavy figures. Nothing is drawn.
 *
 *   node scripts/smoke-test-people-motion.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadMotion, loadPart, MOTION, Mover } from "../docs/js/gfx/motion.js";

const read = (part) => readFileSync(new URL(`../docs/assets/people/motion${part}.bin`, import.meta.url));
const file = read(""); assert.ok(file.length < 360e3, `motion.bin has ${file.length} bytes`);
await loadMotion(file);
const { index } = MOTION; const HZ = 60; const DEG = 180 / Math.PI;
const POSES = "idle deal play sit cheer dance drink wave serve guard phone photo lean clap talk point look_up sleep tray sweep kneel recline swim paddle surf astride tumble listen dice slot laugh table".split(" ");
const CARRIES = [null, "suitcase", "bag", "shopping", "drink", "tray", "phone", "camera", "balloon", "towel", "cane", "broom"];
const BODIES = [["m", 1, 0], ["f", 1, 0], ["m", 1.06, 0.7], ["f", 0.72, 0]];
const make = ([sex, k, girth], seed) => new Mover({ joints: Float32Array.from(MOTION.bodies[sex].J, (x) => x * k), sex, seed, girth });
const place = (m, bone) => m.world(index[bone]).p.slice();
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const sound = (m, what) => { for (let b = 0; b < m.q.length; b += 4) assert.ok(Math.abs(Math.hypot(m.q[b], m.q[b + 1], m.q[b + 2], m.q[b + 3]) - 1) < 1e-3, `${what}: bone ${MOTION.names[b / 4]}`); assert.ok(m.at.every(Number.isFinite) && m.root.every(Number.isFinite), `${what}: places`); };

// 1. Before the other parts are here everybody does the nearest thing; when they come, the right one, without falling over.
let size = file.length;
{
  const m = make(BODIES[0], 3); let t = 0; const run = (n, state) => { for (let i = 0; i < n; i += 1, t += 1 / HZ) m.update(1 / HZ, t, state); };
  run(60, { pose: "deal" }); sound(m, "deal without its part"); assert.equal(m.clip.group, "idle");
  for (const part of new Set(Object.values(MOTION.parts).flat())) { const b = read(`-${part}`); size += b.length; assert.ok(b.length < 460e3, `motion-${part}.bin has ${b.length} bytes`); assert.ok(await loadPart(part, b)); }
  run(60, { pose: "deal" }); assert.equal(m.clip.group, "deal", "nobody deals though the cards are here"); sound(m, "deal");
}
const { groups, clips } = MOTION;

// 2. Everybody has a movement of their own for every pose, and what goes round closes.
for (const pose of POSES) assert.ok(groups[pose] || groups[{ serve: "tray" }[pose]], `no movement for ${pose}`);
for (const c of Object.values(clips)) {
  assert.ok(c.n > 2 && c.dur > 0 && c.data.every(Number.isFinite), `${c.name} is broken`);
  if (!c.loop) continue;
  // Across the seam a key is no further from the next than anywhere else.
  let most = 0; let seam = 0; for (let k = 0; k < c.n; k += 1) { let d = 0; for (let i = 0; i < c.bones.length * 3; i += 1) d = Math.max(d, Math.abs(c.data[((k + 1) % c.n) * c.wide + i] - c.data[k * c.wide + i])); if (k === c.n - 1) seam = d; else most = Math.max(most, d); }
  assert.ok(seam <= most * 1.05 + 0.03, `${c.name} does not close: ${(seam * DEG).toFixed(1)} against ${(most * DEG).toFixed(1)} degrees`);
}

// 3. Every pose with every thing, standing and on the way: numbers stay numbers, turns stay turns, nothing flies off, no joint goes
//    where none can go.
let worst = 0; let where = ""; const knee = [180, 0]; const elbow = [180, 0]; let kneeAt = "";
const bent = (m, a, b, c) => { const p = place(m, a); const q = place(m, b); const r = place(m, c); const u = p.map((x, i) => q[i] - x); const v = q.map((x, i) => r[i] - x); return Math.acos(Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / Math.hypot(...u) / Math.hypot(...v))) * DEG; };
POSES.forEach((pose, i) => CARRIES.forEach((carry, j) => {
  const m = make(BODIES[(i + j) % 4], i * 31 + j); let last = null; let t = 0;
  for (const state of [{ pose, carry }, { pose, carry, speed: 1.3 }, { pose: "idle", carry }]) for (let n = 0; n < HZ * 0.9; n += 1, t += 1 / HZ) {
    m.update(1 / HZ, t, state); sound(m, `${pose}/${carry} at ${t.toFixed(2)} s`);
    if (m.grip) assert.ok([...m.grip.at, ...m.grip.q].every(Number.isFinite) && Math.hypot(...m.grip.at) < 1.6, `${pose}/${carry}: grip`);
    const now = ["handL", "handR", "head", "footL", "footR"].map((b) => place(m, b));
    if (last) now.forEach((p, k) => { const v = dist(p, last[k]) * HZ; if (v > worst) { worst = v; where = `${pose}/${carry} at ${t.toFixed(2)} s`; } }); last = now;
    if (n % 6 === 0) for (const s of "LR") { const k = bent(m, "thigh" + s, "shin" + s, "foot" + s); if (k > knee[1]) { knee[1] = k; kneeAt = `${pose}/${carry}`; } const e = bent(m, "arm" + s, "fore" + s, "hand" + s); elbow[1] = Math.max(elbow[1], e); }
  }
}));
assert.ok(worst < 14, `something jumps: ${worst.toFixed(1)} m/s, ${where}`);
assert.ok(knee[1] < 155 && elbow[1] < 158, `knee ${knee[1].toFixed(0)} (${kneeAt}), elbow ${elbow[1].toFixed(0)} degrees`);

// 4. A foot that carries stays where it is.
const slides = [];
for (const speed of [0.6, 0.9, 1.2, 1.8, 2.6, 3, 4, 5.5]) for (const body of BODIES) {
  const m = make(body, 7); let last = null; let sum = 0; let count = 0;
  for (let n = 0; n < HZ * 6; n += 1) {
    m.update(1 / HZ, n / HZ, { speed }); const feet = ["footL", "footR"].map((b) => place(m, b));
    if (last && n > HZ) feet.forEach((p, k) => { const low = index[k ? "footR" : "footL"] * 3 + 1; if (p[1] < m.body.J[low] + 0.002 && last[k][1] < m.body.J[low] + 0.002) { sum += Math.abs((p[2] - last[k][2]) * HZ + speed); count += 1; } }); last = feet;
  }
  if (count > 10) { slides.push(sum / count); assert.ok(sum / count < 0.06 + speed * 0.06, `feet slide ${(sum / count * 100).toFixed(1)} cm/s at ${speed} m/s (${body})`); }
}

// 5. Whoever stands somewhere stays there, with the head up, the neck neither stretched nor hanging, the shoulders down.
let wide = 0; let tilt = 0; const neck = [90, -90]; let still = 0;
for (const pose of ["idle", "talk", "listen", "guard"]) for (let s = 1; s < 9; s += 1) {
  const m = make(BODIES[s % 2], s * 53); let feet = null; const lean = [];
  for (let n = 0; n < HZ * 20; n += 1) {
    m.update(1 / HZ, n / HZ, { pose, heading: 0 }); wide = Math.max(wide, Math.hypot(m.root[0], m.root[2])); const [x, y, z, w] = m.world(index.head).q; tilt = Math.max(tilt, Math.abs(Math.asin(2 * (x * y + w * z))));
    const now = ["footL", "footR"].map((b) => place(m, b)); if (feet && n > HZ) now.forEach((p, k) => { if (m.feet[k].step < 0 && Math.abs(p[1] - feet[k][1]) < 1e-4) still = Math.max(still, dist(p, feet[k]) * HZ); }); feet = now;
    if (n % 5 === 0) { const a = place(m, "neck"); const b = place(m, "head"); lean.push(Math.atan2(b[2] - a[2], b[1] - a[1]) * DEG); }
  }
  lean.sort((a, b) => a - b); neck[0] = Math.min(neck[0], lean[Math.floor(lean.length / 2)]); neck[1] = Math.max(neck[1], lean[Math.floor(lean.length / 2)]);
}
assert.ok(wide < 0.13, `hips wander ${(wide * 100).toFixed(0)} cm`); assert.ok(tilt < 0.36, `head tilts ${(tilt * DEG).toFixed(0)} degrees`);
assert.ok(neck[0] > 5 && neck[1] < 35, `necks lean ${neck.map((x) => x.toFixed(0)).join(" to ")} degrees`); assert.ok(still < 0.03, `standing feet creep ${(still * 100).toFixed(1)} cm/s`);

// 6. A seat is a seat: the hips come to its height, whatever the figure.
for (const body of BODIES) for (const seat of [0.4, 0.46, 0.75]) { const m = make(body, 5); m.seat = seat; for (let n = 0; n < HZ * 2; n += 1) m.update(1 / HZ, n / HZ, { pose: "sit" }); const y = place(m, "thighL")[1]; assert.ok(Math.abs(y - seat - 0.1 * body[1]) < 0.1, `sits at ${y.toFixed(2)} on a seat of ${seat}`); }

// 7. Everybody blinks, every two to six seconds, and nobody at the same time as the neighbour; whoever talks moves the mouth.
{
  const all = Array.from({ length: 12 }, (_, i) => make(BODIES[i % 2], i)); const shut = all.map(() => []); const was = all.map(() => 0); let mouth = 0; const phase = new Set(); const lid = index.lidTopL * 3 + 1;
  for (let n = 0; n < HZ * 40; n += 1) all.forEach((m, i) => { m.update(1 / HZ, n / HZ, { pose: i % 2 ? "talk" : "idle", lookX: i % 3 ? null : 0.6, lookY: 0 }); if (m.face.blink > 0.5 && was[i] <= 0.5) shut[i].push(n / HZ); was[i] = m.face.blink; if (i % 2) mouth = Math.max(mouth, m.face.mouth); if (m.face.blink > 0.99) assert.ok(m.at[lid] < m.body.off[lid] - 0.006, "a blink that does not close the lids"); });
  shut.forEach((list, i) => { assert.ok(list.length > 5 && list.length < 24, `guest ${i} blinks ${list.length} times in 40 s`); phase.add(list[0].toFixed(1)); });
  assert.ok(phase.size > 5, "they blink together"); assert.ok(mouth > 0.3, "talking with a shut mouth");
  // Whoever is looked at sees two eyes looking back.
  const m = all[0]; const e = m.world(index.eyeL).q; const look = Math.atan2(2 * (e[0] * e[2] + e[3] * e[1]), 1 - 2 * (e[0] ** 2 + e[1] ** 2)); assert.ok(Math.abs(look - 0.6) < 0.25, `looks ${(look * DEG).toFixed(0)} degrees aside instead of 34`);
}

// 8. Forty people cost little.
const crowd = Array.from({ length: 40 }, (_, i) => make(BODIES[i % 2], i * 7)); const states = crowd.map((_, i) => ({ pose: ["idle", "talk", "listen", "sit", "dance"][i % 5], speed: i % 4 ? 0 : 1.2, carry: i % 6 ? null : "drink" }));
for (let n = 0; n < 200; n += 1) crowd.forEach((m, i) => m.update(1 / HZ, n / HZ, states[i]));
const from = performance.now(); for (let n = 0; n < 200; n += 1) crowd.forEach((m, i) => m.update(1 / HZ, 4 + n / HZ, states[i])); const cost = (performance.now() - from) / 200;
assert.ok(cost < 8, `forty people take ${cost.toFixed(1)} ms`);

console.log(`ok: ${Object.keys(clips).length} movements in ${(size / 1024).toFixed(0)} KB (${(file.length / 1024).toFixed(0)} at once), ${POSES.length} poses x ${CARRIES.length} things; fastest ${worst.toFixed(1)} m/s, feet slide ${(Math.max(...slides) * 100).toFixed(1)} cm/s at most (standing ${(still * 100).toFixed(2)}), hips within ${(wide * 100).toFixed(0)} cm, head within ${(tilt * DEG).toFixed(0)}, necks ${neck.map((x) => x.toFixed(0)).join(" to ")} degrees, knees to ${knee[1].toFixed(0)}, elbows to ${elbow[1].toFixed(0)}; 40 people ${cost.toFixed(2)} ms`);
