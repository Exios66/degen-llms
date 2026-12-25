/**
 * Movement of the guests in numbers: every pose with every thing in hand, on big, small and heavy figures. Nothing is drawn.
 *
 *   node scripts/smoke-test-people-motion.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadMotion, MOTION, Mover } from "../docs/js/gfx/motion.js";

const file = readFileSync(new URL("../docs/assets/people/motion.bin", import.meta.url));
assert.ok(file.length < 1.2e6, `motion.bin has ${file.length} bytes`);
await loadMotion(file);
const { index, groups, clips } = MOTION; const HZ = 60;
const POSES = "idle deal play sit cheer dance drink wave serve guard phone photo lean clap talk point look_up sleep tray sweep kneel recline swim paddle surf astride tumble listen dice slot".split(" ");
const CARRIES = [null, "suitcase", "bag", "shopping", "drink", "tray", "phone", "camera", "balloon", "towel", "cane", "broom"];
const BODIES = [["m", 1, 0], ["f", 0.92, 0], ["m", 1.08, 0.7], ["f", 0.72, 0]];
const make = ([sex, k, girth], seed) => new Mover({ joints: Float32Array.from(MOTION.ref.flat(), (x) => x * k), sex, seed, girth });
const place = (m, bone) => m.world(index[bone]).p.slice();
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// 1. Everybody has a movement of their own for every pose.
for (const pose of POSES) assert.ok(groups[pose] || groups[{ serve: "tray" }[pose]], `no movement for ${pose}`);
for (const c of Object.values(clips)) assert.ok(c.n > 2 && c.dur > 0 && c.data.every(Number.isFinite), `${c.name} is broken`);

// 2. Every pose with every thing, standing and on the way: numbers stay numbers, turns stay turns, nothing flies off.
let worst = 0; let where = "";
POSES.forEach((pose, i) => CARRIES.forEach((carry, j) => {
  const m = make(BODIES[(i + j) % 4], i * 31 + j); let last = null; let t = 0;
  for (const state of [{ pose, carry }, { pose, carry, speed: 1.3 }, { pose: "idle", carry }]) for (let n = 0; n < HZ * 0.9; n += 1, t += 1 / HZ) {
    m.update(1 / HZ, t, state);
    for (let b = 0; b < m.q.length; b += 4) assert.ok(Math.abs(Math.hypot(m.q[b], m.q[b + 1], m.q[b + 2], m.q[b + 3]) - 1) < 1e-3, `${pose}/${carry}: bone ${b / 4} at ${t.toFixed(2)} s`);
    if (m.grip) assert.ok([...m.grip.at, ...m.grip.q].every(Number.isFinite) && Math.hypot(...m.grip.at) < 1.6, `${pose}/${carry}: grip`);
    const now = ["handL", "handR", "head", "footL", "footR"].map((b) => place(m, b));
    if (last) now.forEach((p, k) => { const v = dist(p, last[k]) * HZ; if (v > worst) { worst = v; where = `${pose}/${carry} at ${t.toFixed(2)} s`; } }); last = now;
  }
}));
assert.ok(worst < 14, `something jumps: ${worst.toFixed(1)} m/s, ${where}`);

// 3. A foot that carries stays where it is.
const slides = [];
for (const speed of [0.6, 1.2, 1.8, 3, 5.5]) for (const body of BODIES) {
  const m = make(body, 7); let last = null; let sum = 0; let count = 0;
  for (let n = 0; n < HZ * 6; n += 1) {
    m.update(1 / HZ, n / HZ, { speed }); const feet = ["footL", "footR"].map((b) => place(m, b));
    if (last && n > HZ) feet.forEach((p, k) => { const low = index[k ? "footR" : "footL"] * 3 + 1; if (p[1] < m.body.J[low] + 0.002 && last[k][1] < m.body.J[low] + 0.002) { sum += Math.abs((p[2] - last[k][2]) * HZ + speed); count += 1; } }); last = feet;
  }
  if (count > 10) { slides.push(sum / count); assert.ok(sum / count < 0.06 + speed * 0.06, `feet slide ${(sum / count * 100).toFixed(1)} cm/s at ${speed} m/s`); }
}

// 4. Whoever stands somewhere stays there, with the head up.
let far = 0; let tilt = 0;
for (const pose of ["idle", "talk", "listen", "guard"]) for (let s = 1; s < 7; s += 1) {
  const m = make(BODIES[s % 2], s * 53); for (let n = 0; n < HZ * 20; n += 1) { m.update(1 / HZ, n / HZ, { pose, heading: 0 }); far = Math.max(far, Math.hypot(m.root[0], m.root[2])); const [x, y, z, w] = m.world(index.head).q; tilt = Math.max(tilt, Math.abs(Math.asin(2 * (x * y + w * z)))); }
}
assert.ok(far < 0.12, `hips wander ${(far * 100).toFixed(0)} cm`); assert.ok(tilt < 0.36, `head tilts ${(tilt * 57.3).toFixed(0)} degrees`);

// 5. A seat is a seat: the hips come to its height, whatever the figure.
for (const body of BODIES) for (const seat of [0.4, 0.46, 0.75]) { const m = make(body, 5); m.seat = seat; for (let n = 0; n < HZ * 2; n += 1) m.update(1 / HZ, n / HZ, { pose: "sit" }); const y = place(m, "thighL")[1]; assert.ok(Math.abs(y - seat - 0.1 * body[1]) < 0.1, `sits at ${y.toFixed(2)} on a seat of ${seat}`); }

console.log(`ok: ${Object.keys(clips).length} movements in ${(file.length / 1024).toFixed(0)} KB, ${POSES.length} poses x ${CARRIES.length} things; fastest ${worst.toFixed(1)} m/s, feet slide ${(Math.max(...slides) * 100).toFixed(1)} cm/s at most, hips within ${(far * 100).toFixed(0)} cm, head within ${(tilt * 57.3).toFixed(0)} degrees`);
