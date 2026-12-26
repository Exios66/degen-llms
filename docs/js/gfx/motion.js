/**
 * How people move. Movements of the Rocketbox library, some recorded ones and some made by hand (docs/assets/people/motion.bin
 * and motion-<part>.bin, made by scripts/realism/people/rb_clips.py) on the 80 bones of the figures: standing about, walking,
 * talking, sitting, dealing... No drawing code and no three.js in here, so it runs in Node as well.
 *
 *   await loadMotion();            standing, walking, talking, listening, sitting; the rest comes when somebody first needs it
 *   await loadFor("dance", "deal") optional: have these poses ready before they are asked for
 *   const m = new Mover({ joints, sex: "m" | "f", seed, old, girth });     joints: Float32Array(80 * 3), metres, rest pose
 *   m.update(dt, t, { pose, speed, heading, turn, carry, lookX, lookY, cue, afloat, whoop });
 *   m.q      Float32Array(80 * 4)  turns of the bones against their parents (rest = 0, axes = the figure's axes)
 *   m.at     Float32Array(80 * 3)  place of every bone against its parent, metres; only the bones of the face ever move
 *   m.root   [x, y, z]             place of the hips bone in the figure's space
 *   m.face   { blink, mouth, smile, brow, eyeX, eyeY }     already in q and at, for whoever wants the numbers
 *   m.hold   { R: "drink" | null, L: ... }   which hand has it
 *   m.grip   { bone, at, q, thing, down } | null   where the carried thing hangs, in the space of that bone;
 *            down: both hands are busy, it stands on the floor there (bone -1 = the figure's own space)
 *   m.world(bone, out)             { p: [x, y, z], q: [x, y, z, w] } of any bone in the figure's space
 *   m.event  "deal" | "take" | "dice" | "spin" | "sip" | "shot" | "" for one update as it happens
 *
 * Part of the movements: Microsoft Rocketbox Avatar Library, MIT licence.
 * Part of the data used in this project was obtained from mocap.cs.cmu.edu.
 * The database was created with funding from NSF EIA-0196217.
 */

// ─── The files ─────────────────────────────────────────────────────────────

/** Everything in the files once it is here: `names`, `parent`, `ref`, `clips`, `groups`, `hands`, `parts`. */
export const MOTION = { ready: false, version: 0, clips: {}, groups: {} };
let loading = null; let home = null; const coming = {};

async function unpack(source) {
  const packed = source instanceof ArrayBuffer || ArrayBuffer.isView(source) ? source : await (await fetch(source)).arrayBuffer();
  const head = new Uint8Array(packed.buffer ?? packed, packed.byteOffset ?? 0, 2);
  return head[0] === 0x1f && head[1] === 0x8b ? new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer() : packed;
}

export function loadMotion(source = new URL("../../assets/people/motion.bin", import.meta.url)) {
  loading ??= (async () => {
    if (source instanceof URL || typeof source === "string") home = source;
    readMotion(await unpack(source));
    return MOTION;
  })().catch((error) => { loading = null; throw error; });
  return loading;
}

/** One more part of the movements ("seat", "party", "work", "chat", "water"). Without it people do the nearest thing they can. */
export function loadPart(part, source = null) {
  if (!source && !home) return Promise.resolve(false);
  coming[part] ??= (async () => {
    readMotion(await unpack(source ?? new URL(String(home).replace(/motion\.bin/, `motion-${part}.bin`))));
    return true;
  })().catch(() => { setTimeout(() => { delete coming[part]; }, 4000); return false; });
  return coming[part];
}

/** Everything these poses need. */
export async function loadFor(...poses) {
  await loadMotion(); const all = new Set();
  for (const pose of poses) for (const part of partsOf(pose)) all.add(part);
  await Promise.all([...all].map((part) => loadPart(part)));
}
const NONE = [];
const partsOf = (pose) => MOTION.parts?.[pose] ?? MOTION.parts?.[SAME[pose]] ?? NONE;

const TURN = 0.001;
const PLACE = 0.0005;
const HAND = 0.004;

function readMotion(raw) {
  const bytes = new Uint8Array(raw);
  const size = new DataView(raw).getUint32(4, true);
  const { clips, ref, ...head } = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + size)));
  if (head.names) {
    const { names, parent, hands } = head;
    Object.assign(MOTION, head);
    MOTION.index = Object.fromEntries(names.map((n, i) => [n, i]));
    MOTION.rest = new Float64Array(names.length * 4); for (let i = 3; i < MOTION.rest.length; i += 4) MOTION.rest[i] = 1;
    MOTION.main = head.kept; MOTION.ref = ref.m;
    MOTION.bodies = { m: new Frame(Float64Array.from(ref.m), names, parent), f: new Frame(Float64Array.from(ref.f), names, parent) };
    MOTION.refBody = MOTION.bodies.m;
    for (const k of Object.keys(hands)) hands[k] = Float32Array.from(hands[k]);
    MOTION.handMean = Float32Array.from(head.handMean); MOTION.handWays = head.handWays.map((w) => Float32Array.from(w));
  }
  let at = 8 + size;
  for (const [name, clip] of Object.entries(clips)) {
    // Every number is the zigzag of the step from the last one; low bytes first, then the high ones.
    const turns = clip.bones.length * 3; const places = turns + (clip.free ? 0 : 3); const wide = places + (clip.hands ?? 0) * 2;
    const count = wide * clip.n;
    const data = new Float32Array(count);
    for (let c = 0, i = at; c < wide; c += 1) {
      let v = 0; const unit = c < turns ? TURN : c < places ? PLACE : HAND;
      for (let k = 0; k < clip.n; k += 1, i += 1) {
        const z = bytes[i] | (bytes[i + count] << 8);
        v += (z >> 1) ^ -(z & 1);
        data[k * wide + c] = v * unit;
      }
    }
    at += count * 2;
    // What a hand does with a thing: its trunk is not played, it only tells where the hand was.
    Object.assign(clip, { name, data, wide, places, body: MOTION.bodies[clip.sex ?? "m"], own: clip.free ? clip.bones.filter((b) => /^(shoulder|arm|fore|hand)/.test(MOTION.names[b])) : null });
    clip.leg = [new Float64Array(7), new Float64Array(7)]; if (clip.feet) clip.feet.forEach((f, s) => clip.leg[s].set(f));
    if (!MOTION.clips[name]) (MOTION.groups[clip.group] ??= []).push(clip);
    MOTION.clips[name] = clip;
  }
  for (const list of Object.values(MOTION.groups)) list.sort((a, b) => (a.name < b.name ? -1 : 1)); // the same whatever came first
  MOTION.version += 1; MOTION.ready = true;
}

// ─── Turns and places in flat arrays ───────────────────────────────────────

const { sin, cos, sqrt, abs, min, max, PI, atan2, hypot, exp, floor } = Math;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * x * (x * (x * 6 - 15) + 10));

/** o = a * b */
function mul(o, oi, a, ai, b, bi) {
  const ax = a[ai]; const ay = a[ai + 1]; const az = a[ai + 2]; const aw = a[ai + 3];
  const bx = b[bi]; const by = b[bi + 1]; const bz = b[bi + 2]; const bw = b[bi + 3];
  o[oi] = aw * bx + ax * bw + ay * bz - az * by;
  o[oi + 1] = aw * by - ax * bz + ay * bw + az * bx;
  o[oi + 2] = aw * bz + ax * by - ay * bx + az * bw;
  o[oi + 3] = aw * bw - ax * bx - ay * by - az * bz;
}
/** o = inverse(a) * b */
function rel(o, oi, a, ai, b, bi) {
  const ax = -a[ai]; const ay = -a[ai + 1]; const az = -a[ai + 2]; const aw = a[ai + 3];
  const bx = b[bi]; const by = b[bi + 1]; const bz = b[bi + 2]; const bw = b[bi + 3];
  o[oi] = aw * bx + ax * bw + ay * bz - az * by;
  o[oi + 1] = aw * by - ax * bz + ay * bw + az * bx;
  o[oi + 2] = aw * bz + ax * by - ay * bx + az * bw;
  o[oi + 3] = aw * bw - ax * bx - ay * by - az * bz;
}
/** o = q turning v */
function spin(o, oi, q, qi, x, y, z) {
  const qx = q[qi]; const qy = q[qi + 1]; const qz = q[qi + 2]; const qw = q[qi + 3];
  const tx = 2 * (qy * z - qz * y); const ty = 2 * (qz * x - qx * z); const tz = 2 * (qx * y - qy * x);
  o[oi] = x + qw * tx + qy * tz - qz * ty;
  o[oi + 1] = y + qw * ty + qz * tx - qx * tz;
  o[oi + 2] = z + qw * tz + qx * ty - qy * tx;
}
function unspin(o, oi, q, qi, x, y, z) {
  K4[0] = -q[qi]; K4[1] = -q[qi + 1]; K4[2] = -q[qi + 2]; K4[3] = q[qi + 3];
  spin(o, oi, K4, 0, x, y, z);
}
const K4 = new Float64Array(4);
/** o = the turn whose axis times angle is (x, y, z) */
function fromVector(o, oi, x, y, z) {
  const a = sqrt(x * x + y * y + z * z); const k = a > 1e-8 ? sin(a / 2) / a : 0.5;
  o[oi] = x * k; o[oi + 1] = y * k; o[oi + 2] = z * k; o[oi + 3] = cos(a / 2);
}
function toVector(o, oi, q, qi) {
  const s = q[qi + 3] < 0 ? -1 : 1; const x = q[qi] * s; const y = q[qi + 1] * s; const z = q[qi + 2] * s; const w = q[qi + 3] * s;
  const n = sqrt(x * x + y * y + z * z); const k = n > 1e-8 ? (2 * atan2(n, w)) / n : 2;
  o[oi] = x * k; o[oi + 1] = y * k; o[oi + 2] = z * k;
}
function norm(q, i) {
  const k = 1 / (sqrt(q[i] ** 2 + q[i + 1] ** 2 + q[i + 2] ** 2 + q[i + 3] ** 2) || 1);
  q[i] *= k; q[i + 1] *= k; q[i + 2] *= k; q[i + 3] *= k;
}
/** Multiply bone i of q from the left by a turn given as a vector. */
const V4 = new Float64Array(4);
function add(q, i, x, y, z) { fromVector(V4, 0, x, y, z); mul(q, i, V4, 0, q, i); }

/** The turn whose y axis is a and whose z axis is near h (both xyz in arrays). */
function fromAxes(o, oi, ax, ay, az, hx, hy, hz) {
  let xx = ay * hz - az * hy; let xy = az * hx - ax * hz; let xz = ax * hy - ay * hx;
  const n = 1 / (sqrt(xx * xx + xy * xy + xz * xz) || 1); xx *= n; xy *= n; xz *= n;
  const zx = xy * az - xz * ay; const zy = xz * ax - xx * az; const zz = xx * ay - xy * ax;
  const t = xx + ay + zz;
  if (t > 0) { const s = sqrt(t + 1) * 2; o[oi] = (az - zy) / s; o[oi + 1] = (zx - xz) / s; o[oi + 2] = (xy - ax) / s; o[oi + 3] = s / 4; }
  else if (xx > ay && xx > zz) { const s = sqrt(1 + xx - ay - zz) * 2; o[oi] = s / 4; o[oi + 1] = (ax + xy) / s; o[oi + 2] = (zx + xz) / s; o[oi + 3] = (az - zy) / s; }
  else if (ay > zz) { const s = sqrt(1 + ay - xx - zz) * 2; o[oi] = (ax + xy) / s; o[oi + 1] = s / 4; o[oi + 2] = (zy + az) / s; o[oi + 3] = (zx - xz) / s; }
  else { const s = sqrt(1 + zz - xx - ay) * 2; o[oi] = (zx + xz) / s; o[oi + 1] = (zy + az) / s; o[oi + 2] = s / 4; o[oi + 3] = (xy - ax) / s; }
}

// ─── One body: rest joints and what follows from them ──────────────────────

const SIDES = ["L", "R"];
const FINGERS = ["thumb", "index", "middle", "ring", "little"];

class Frame {
  constructor(joints, names, parent) {
    const at = Object.fromEntries(names.map((n, i) => [n, i]));
    this.J = joints;
    const off = this.off = new Float64Array(joints.length);
    parent.forEach((p, i) => { for (let k = 0; k < 3; k += 1) off[i * 3 + k] = joints[i * 3 + k] - (p >= 0 ? joints[p * 3 + k] : 0); });
    const dir = (a, b) => { const d = [0, 1, 2].map((k) => joints[at[b] * 3 + k] - joints[at[a] * 3 + k]); const l = hypot(...d) || 1; return [d[0] / l, d[1] / l, d[2] / l, l]; };
    const y = (n) => joints[at[n] * 3 + 1];
    this.limb = SIDES.map((s) => {
      const set = (a, b, c, knee) => {
        const u = dir(a + s, b + s); const v = dir(b + s, c + s);
        const h = knee ? [1, 0, 0] : [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const f1 = new Float64Array(4); fromAxes(f1, 0, u[0], u[1], u[2], ...h);
        // The bend axis as the first bone carries it.
        const z = new Float64Array(3); spin(z, 0, f1, 0, 0, 0, 1);
        return { a: at[a + s], b: at[b + s], c: at[c + s], l1: u[3], l2: v[3], h: z, d1: u, d2: v };
      };
      return { leg: set("thigh", "shin", "foot", true), arm: set("arm", "fore", "hand", false) };
    });
    this.leg = this.limb[0].leg.l1 + this.limb[0].leg.l2;
    this.arm = this.limb[0].arm.l1 + this.limb[0].arm.l2;
    this.hipsY = y("hips"); this.thighY = y("thighL");
    this.hipX = joints[at.thighL * 3]; this.ankleX = joints[at.footL * 3]; this.shoulderX = joints[at.armL * 3];
    this.trunk = y("neck") - y("hips"); this.eye = y("eyeL") - y("head");
    this.thigh = this.limb[0].leg.l1;
    this.mid = [0, 1, 2].map((k) => (joints[at.armL * 3 + k] + joints[at.armR * 3 + k]) / 2);
    this.knuckle = hypot(...[0, 1, 2].map((k) => joints[at.middle1L * 3 + k] - joints[at.handL * 3 + k]));
    // The axes the fingers close about.
    this.finger = SIDES.map((s, side) => {
      const m = dir("hand" + s, "middle1" + s); const w = dir("little1" + s, "index1" + s); const k = side ? -1 : 1;
      const n = [(w[1] * m[2] - w[2] * m[1]) * k, (w[2] * m[0] - w[0] * m[2]) * k, (w[0] * m[1] - w[1] * m[0]) * k]; const l = hypot(...n); // out of the back of the hand
      const back = n.map((x) => x / l);
      return FINGERS.map((f, i) => [1, 2, 3].map((j) => {
        const d = j < 3 ? dir(f + j + s, f + (j + 1) + s) : dir(f + 2 + s, f + 3 + s);
        let to = back.map((x) => -x);
        if (i === 0) { const p = at["thumb1" + s] * 3; const q = at["ring1" + s] * 3; to = [0, 1, 2].map((c) => joints[q + c] - joints[p + c] - back[c] * 0.05); }
        const c = [d[1] * to[2] - d[2] * to[1], d[2] * to[0] - d[0] * to[2], d[0] * to[1] - d[1] * to[0]]; const len = hypot(...c) || 1;
        return { bone: at[f + j + s], curl: c.map((x) => x / len), spread: back.map((x) => x * k) };
      }));
    });
  }
}

/** Bend two bones so that the end of the second lies at (x, y, z). G, P: turns and places of the bones in the world. The joint
 * stays on the side it was on, and both bones keep their turn about themselves: nothing to correct leaves all as it was. */
const E3 = new Float64Array(3); const Q4 = new Float64Array(4); const B = new Float64Array(12); const S3 = new Float64Array(3);
function bend(limb, G, P, x, y, z, keep = null, most = 9, base = 0) {
  const { a, b, c, l1, l2, h, d1, d2 } = limb; const px = P[a * 3]; const py = P[a * 3 + 1]; const pz = P[a * 3 + 2];
  spin(B, 0, G, a * 4, d1[0], d1[1], d1[2]); spin(B, 3, G, b * 4, d2[0], d2[1], d2[2]); spin(B, 6, G, a * 4, h[0], h[1], h[2]);
  const ux = B[0]; const uy = B[1]; const uz = B[2]; const vx = B[3]; const vy = B[4]; const vz = B[5]; const sx = B[6]; const sy = B[7]; const sz = B[8];
  // The line from first to last as it was, and the side the joint lies on.
  let ox = ux * l1 + vx * l2; let oy = uy * l1 + vy * l2; let oz = uz * l1 + vz * l2; let n = 1 / (sqrt(ox * ox + oy * oy + oz * oz) || 1); ox *= n; oy *= n; oz *= n;
  let k = ux * ox + uy * oy + uz * oz; let ex = ux - ox * k; let ey = uy - oy * k; let ez = uz - oz * k;
  let gx = oy * sz - oz * sy; let gy = oz * sx - ox * sz; let gz = ox * sy - oy * sx; n = 1 / (sqrt(gx * gx + gy * gy + gz * gz) || 1); gx *= n; gy *= n; gz *= n;
  const right = ex * gx + ey * gy + ez * gz; const help = 0.06 + max(0, -right) * 2; ex += gx * help; ey += gy * help; ez += gz * help;
  n = 1 / (sqrt(ex * ex + ey * ey + ez * ez) || 1); ex *= n; ey *= n; ez *= n;
  // The same with the line going where it has to.
  let dx = x - px; let dy = y - py; let dz = z - pz; const far = sqrt(dx * dx + dy * dy + dz * dz) || 1e-6; dx /= far; dy /= far; dz /= far;
  const tx = oy * dz - oz * dy; const ty = oz * dx - ox * dz; const tz = ox * dy - oy * dx; const w = 1 + ox * dx + oy * dy + oz * dz; // shortest turn from the old line to the new
  Q4[0] = tx; Q4[1] = ty; Q4[2] = tz; Q4[3] = w; norm(Q4, 0); spin(E3, 0, Q4, 0, ex, ey, ez);
  if (keep) {
    // An elbow comes round, it does not snap over.
    let gone = false; const { side } = keep;
    if (side) {
      spin(S3, 0, G, base, side[0], side[1], side[2]); const on = S3[0] * dx + S3[1] * dy + S3[2] * dz; S3[0] -= dx * on; S3[1] -= dy * on; S3[2] -= dz * on; const l = hypot(S3[0], S3[1], S3[2]);
      if (l > 0.05) {
        S3[0] /= l; S3[1] /= l; S3[2] /= l;
        const s = dx * (S3[1] * E3[2] - S3[2] * E3[1]) + dy * (S3[2] * E3[0] - S3[0] * E3[2]) + dz * (S3[0] * E3[1] - S3[1] * E3[0]); const c = S3[0] * E3[0] + S3[1] * E3[1] + S3[2] * E3[2]; const turn = atan2(s, c);
        if (abs(turn) > most) { fromVector(Q4, 0, dx * most * Math.sign(turn), dy * most * Math.sign(turn), dz * most * Math.sign(turn)); spin(E3, 0, Q4, 0, S3[0], S3[1], S3[2]); gone = true; }
      }
    } else keep.side = [0, 0, 0];
    unspin(keep.side, 0, G, base, E3[0], E3[1], E3[2]); keep.late = gone;
  }
  const L = clamp(far, sqrt(l1 * l1 + l2 * l2 - 1.7 * l1 * l2), (l1 + l2) * 0.9997); // no joint folds further than 150 degrees
  k = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1); const q = sqrt(1 - k * k);
  const ax = dx * k + E3[0] * q; const ay = dy * k + E3[1] * q; const az = dz * k + E3[2] * q;
  let bx = dx * L - ax * l1; let by = dy * L - ay * l1; let bz = dz * L - az * l1; n = 1 / (sqrt(bx * bx + by * by + bz * bz) || 1); bx *= n; by *= n; bz *= n;
  const nx = E3[1] * dz - E3[2] * dy; const ny = E3[2] * dx - E3[0] * dz; const nz = E3[0] * dy - E3[1] * dx; const mx = ey * oz - ez * oy; const my = ez * ox - ex * oz; const mz = ex * oy - ey * ox;
  swing(G, a * 4, ux, uy, uz, mx, my, mz, ax, ay, az, nx, ny, nz); swing(G, b * 4, vx, vy, vz, mx, my, mz, bx, by, bz, nx, ny, nz);
  P[b * 3] = px + ax * l1; P[b * 3 + 1] = py + ay * l1; P[b * 3 + 2] = pz + az * l1;
  P[c * 3] = P[b * 3] + bx * l2; P[c * 3 + 1] = P[b * 3 + 1] + by * l2; P[c * 3 + 2] = P[b * 3 + 2] + bz * l2;
}
/** Turn a bone by what takes one pair of axes (along it, about the bend) to another. */
const F8 = new Float64Array(12);
function swing(G, i, ax, ay, az, ah, bh, ch, bx, by, bz, dh, eh, fh) {
  fromAxes(F8, 0, ax, ay, az, ah, bh, ch); fromAxes(F8, 4, bx, by, bz, dh, eh, fh); F8[0] = -F8[0]; F8[1] = -F8[1]; F8[2] = -F8[2];
  mul(F8, 8, F8, 4, F8, 0); mul(G, i, F8, 8, G, i); norm(G, i);
}
const C4 = new Float64Array(4); const H4 = new Float64Array(4);
/** What is left of a step dies away: x and its speed v, starting softly. */
function settle(x, v, w, dt) {
  const e = exp(-w * dt);
  for (let i = 0; i < x.length; i += 1) { const k = (v[i] + w * x[i]) * dt; v[i] = (v[i] - w * k) * e; x[i] = (x[i] + k) * e; }
}

/** How far a foot stands from where it belongs. */
const far = (f) => hypot(f.x, f.z) + abs(f.yaw) * 0.22;

// ─── Reading a clip ────────────────────────────────────────────────────────

/** Turns (as quaternions, by bone) and the place of the hips at `time` seconds; the ways of the fingers into `hands`. Curves run
 * through the keys. */
function sample(clip, time, q, root, hands = null) {
  const { n, dur, loop, bones, data, wide, places } = clip;
  let x = loop ? (((time / dur) % 1) + 1) % 1 * n : clamp(time / dur, 0, 1) * (n - 1);
  let i1 = floor(x); if (loop && i1 >= n) { i1 = 0; x = 0; } if (!loop && i1 > n - 2) i1 = max(0, n - 2);
  const f = x - i1;
  const a = (loop ? (i1 + n - 1) % n : max(0, i1 - 1)) * wide; const b = i1 * wide; const c = (loop ? (i1 + 1) % n : min(n - 1, i1 + 1)) * wide; const d = (loop ? (i1 + 2) % n : min(n - 1, i1 + 2)) * wide;
  const f2 = f * f; const f3 = f2 * f;
  const wa = -0.5 * f3 + f2 - 0.5 * f; const wb = 1.5 * f3 - 2.5 * f2 + 1; const wc = -1.5 * f3 + 2 * f2 + 0.5 * f; const wd = 0.5 * f3 - 0.5 * f2;
  let k = 0;
  for (let i = 0; i < bones.length; i += 1, k += 3) {
    fromVector(q, bones[i] * 4, data[a + k] * wa + data[b + k] * wb + data[c + k] * wc + data[d + k] * wd,
      data[a + k + 1] * wa + data[b + k + 1] * wb + data[c + k + 1] * wc + data[d + k + 1] * wd, data[a + k + 2] * wa + data[b + k + 2] * wb + data[c + k + 2] * wc + data[d + k + 2] * wd);
  }
  if (root && !clip.free) for (let i = 0; i < 3; i += 1) root[i] = data[a + k + i] * wa + data[b + k + i] * wb + data[c + k + i] * wc + data[d + k + i] * wd;
  if (hands && clip.hands) for (let i = places, j = 0; i < wide; i += 1, j += 1) hands[j] = data[a + i] * wa + data[b + i] * wb + data[c + i] * wc + data[d + i] * wd;
}

// ─── Chance ────────────────────────────────────────────────────────────────

const chance = (a, b = 0, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const wave = (x) => sin(x);
/** Slow wandering between -1 and 1. */
const drift = (t, s) => sin(t * 0.71 + s) * 0.5 + sin(t * 0.313 + s * 2.3) * 0.35 + sin(t * 1.37 + s * 0.7) * 0.15;

/** A value that follows another like something with weight. */
class Follow {
  constructor(pace = 8) { this.x = 0; this.v = 0; this.pace = pace; }
  to(goal, dt, pace = this.pace) {
    const w = pace; const d = this.x - goal; const e = exp(-w * dt); const k = (this.v + w * d) * dt;
    this.v = (this.v - w * k) * e; this.x = goal + (d + k) * e;
    return this.x;
  }
}

// ─── A person's movement ───────────────────────────────────────────────────

const SEAT = 0.46;
/** Poses that go by another name in the file. */
const SAME = { serve: "tray", drive: "sit", dealing: "deal", listening: "listen", text: "phone", sit_table: "table" };
/** What somebody does until the right thing is here. */
const NEAR = { sleep: "sit", recline: "sit", wheelchair: "sit", roll: "sit", table: "sit", sit_table: "sit", sitdown: "sit", standup: "idle", clap: "listen", cheer: "listen", laugh: "listen", point: "talk", kneel: "idle" };
/** Recorded movements these figures leave out. */
const UNFIT = new Set(["sit_m3", "sit_m5", "idle_m6", "idle_f7"]);
/** Movements of half a minute: come in anywhere. */
const LONG = new Set(["idle", "listen", "sit", "table"]);
/** Where one stands at ease, the weight on one leg. */
const RESTS = new Set(["idle", "listen", "talk", "drink", "phone", "tray", "look_up", "laugh", "wave", "fidget"]);
const BLINK = 0.16;
const NOTHING = {};

export class Mover {
  constructor({ joints, sex = "m", seed = 0, old = false, girth = 0, width = null }) {
    const { names, parent } = MOTION;
    this.names = names; this.parent = parent; this.count = names.length;
    this.body = new Frame(Float64Array.from(joints), names, parent);
    this.sex = sex; this.seed = abs(Math.trunc(seed)) % 1000003; this.old = old; this.girth = girth; this.width = width;
    const n = this.count;
    this.q = new Float32Array(n * 4); for (let i = 0; i < n; i += 1) this.q[i * 4 + 3] = 1;
    this.at = Float32Array.from(this.body.off); this.at.fill(0, 0, 3); this.look = new Shapes(MOTION.index, this.body.off, this.at);
    this.root = [0, this.body.hipsY, 0];
    this.face = { blink: 0, mouth: 0, smile: 0, brow: 0, eyeX: 0, eyeY: 0 };
    this.grip = null; this.hold = { R: null, L: null }; this.event = "";
    this.seat = null; this.rail = null; this.sits = null;
    this.S = new Float64Array(n * 4); // the clip as it is
    this.L = new Float64Array(n * 4); // what the figure does
    for (let i = 0; i < n; i += 1) this.S[i * 4 + 3] = this.L[i * 4 + 3] = 1;
    this.G = new Float64Array(n * 4); this.P = new Float64Array(n * 3);
    this.RG = new Float64Array(n * 4); this.RP = new Float64Array(n * 3);
    this.or = new Float64Array(3); this.sr = new Float64Array(3); this.lr = new Float64Array(3);
    // What is left of the last movement while the new one takes over: turns as vectors, and how fast they move.
    this.gap = new Float64Array(n * 3); this.gapV = new Float64Array(n * 3); this.was = new Float64Array(n * 3 + 3); this.pace = 10;
    this.rootGap = new Float64Array(3); this.rootV = new Float64Array(3); this.fading = false;
    this.last = new Float64Array(n * 4); this.lastRoot = new Float64Array(3);
    this.feet = SIDES.map(() => ({ x: 0, y: 0, z: 0, yaw: 0, step: -1, lift: 0, rot: new Float64Array(3), rotV: new Float64Array(3), up: new Float64Array(1), upV: new Float64Array(1), tx: 0, ty: 0, tz: 0, off: new Float64Array(3), offV: new Float64Array(3), goal: new Float64Array(4), sole: new Float64Array(4), held: new Float64Array(4), slip: 0, goalZ: 0, low: false, sx: 0, sz: 0, syaw: 0, side: null, late: false }));
    this.hands = SIDES.map(() => ({ off: new Float64Array(3), was: new Float64Array(3), gap: new Float64Array(3), gapV: new Float64Array(3), pose: new Float64Array(45), own: new Float64Array(45), want: null, init: false, in: 6, out: [0, 0], side: null }));
    this.headX = new Follow(5); this.headY = new Follow(5); this.eyeX = 0; this.eyeY = 0; this.lean = new Follow(1.7); this.side = chance(this.seed, 81) < 0.5 ? -1 : 1; this.nextShift = 3 + chance(this.seed, 82) * 14; this.stance = 0; this.ways = new Float64Array(16); this.recX = 0; this.recY = 0;
    this.clip = null; this.over = null; this.time = 0; this.age = 0; this.phase = chance(this.seed, 5); this.wanted = null; this.turned = 0; this.puff = 0; this.nextBlink = 1 + chance(this.seed, 9) * 3; this.blinkAt = -1; this.heading = null;
    this.kept = MOTION.kept; this.cycle = 0; this.makeshift = false; this.version = MOTION.version;
    this.scale = this.body.leg / MOTION.bodies[sex === "f" ? "f" : "m"].leg;
  }

  /** The clips somebody like this has for a pose. What is not here yet is sent for, and meanwhile the nearest thing does. */
  choices(pose) {
    const { groups } = MOTION; let all = groups[pose] ?? groups[SAME[pose]];
    if (!all) { all = groups[NEAR[pose]] ?? groups.idle; const parts = partsOf(pose); if (parts.length) { this.makeshift = true; for (const part of parts) loadPart(part); } }
    return this._mine(all);
  }

  _mine(all) { const k = this.sex === "f" ? "ofF" : "ofM"; if (all[k]?.of !== all.length) { const mine = all.filter((c) => (!c.sex || c.sex === this.sex) && !UNFIT.has(c.name)); all[k] = mine.length ? mine : all.slice(); all[k].of = all.length; } return all[k]; }

  _pick(pose, turn = 0) {
    const all = this.choices(pose); const { length } = all;
    return all[(floor(chance(this.seed, 17, pose.length * 7 + pose.charCodeAt(0)) * length) + turn) % length];
  }

  /** Go over to another movement; the difference dies away by itself. */
  _switch(clip, time = 0, pace = 9) {
    if (this.clip && this.age > 0) { this.fading = true; this.fresh = true; this.pace = pace; }
    this.legs = this.clip?.legs; this.clip = clip; this.time = time;
  }

  update(dt, t, { pose = "idle", speed = 0, heading = null, turn = 0, carry = null, lookX = null, lookY = null, cue = null, afloat = null, whoop = false, wheelchair = false } = NOTHING) {
    if (!MOTION.ready) return;
    dt = min(dt, 0.25); this.dt = dt;
    this.event = "";
    const wet = afloat?.tread > 0.5 || SWIMS.has(pose); const go = speed > 0.05; const moving = go && !wheelchair && !wet;
    this.rate = 1;
    let act = pose;
    if (wheelchair) { act = go ? "roll" : "wheelchair"; if (go) this.rate = clamp(speed / 1.1, 0.5, 1.7); }
    else if (wet && (pose === "swim" || !SWIMS.has(pose))) { act = AFLOAT[pose] ?? "swim"; if (go && act === "swim") { act = "swim_go"; this.rate = clamp(speed / 0.8, 0.6, 1.5); } }
    else if (pose === "surf" && cue?.side < 0) act = "surf_goofy";
    else if (pose === "paddle") this.rate = clamp(cue?.rate ?? 1, 0.3, 2);
    else if (pose === "photo" && carry === "camera") act = "photocam";
    this._choose(dt, t, act, moving ? speed : 0, carry);
    const { clip } = this;
    // 1. the recording
    this.S.set(MOTION.rest); this.ways.fill(0);
    if (clip.legs === "walk") this._walk(speed, dt); else sample(clip, this.time, this.S, this.or, this.ways);
    // The hips as high as these legs are long, whoever moved here.
    const ref = this.clip.body; const k = this.scale = this.body.leg / ref.leg; this.sr[0] = this.or[0] * k; this.sr[1] = this.body.hipsY + (this.or[1] - ref.hipsY) * k; this.sr[2] = this.or[2] * k;
    this._carry(dt, t, carry, pose, moving);
    this._blend(dt);
    // 2. what every living body adds
    this._alive(dt, t, { pose, moving, speed, lookX, lookY, turn, cue, afloat, whoop });
    // 3. on this figure's own bones: feet on the floor, hands where they belong
    this._stand(dt, heading, moving, moving ? speed : 0);
    this._reach(dt, t, moving);
    this._finish(dt, t);
    this._face(dt, t, pose, afloat);
    this.age += dt;
  }

  // ─── What to do ──────────────────────────────────────────────────────────

  _choose(dt, t, pose, speed, carry) {
    const last = this.wanted; const before = this.time; let { clip } = this;
    if (speed > 0) {
      if (clip?.legs !== "walk") { this._gait(speed); this._switch(this.gait[0], 0, 12); this.phase = this._startPhase(); }
      this.wanted = "walk";
      return;
    }
    if (this.version !== MOTION.version && !this.makeshift) this.version = MOTION.version;
    const seated = SITS.has(pose); const sat = SITS.has(last);
    const here = this.makeshift && this.version !== MOTION.version && (MOTION.groups[pose] || MOTION.groups[SAME[pose]]);
    if (last !== pose || here) {
      if (seated !== sat && !MOTION.groups.sitdown && last) for (const part of partsOf("sitdown")) loadPart(part);
      this.makeshift = false; this.wanted = pose; this.cycle = 0; this.next = null;
      let to = this._pick(pose);
      if (last && seated !== sat && clip?.legs !== "walk" && (seated ? pose : last) !== "recline" && (seated ? pose : last) !== "wheelchair" && MOTION.groups.sitdown) {
        const by = this._pick(seated ? "sitdown" : "standup");
        this.next = to; to = by;
      }
      this.version = MOTION.version;
      const start = to.loop && !to.events && (this.age === 0 || LONG.has(to.group)) ? chance(this.seed, 3, this.age === 0 ? 0 : floor(t)) * to.dur : 0;
      this._switch(to, start, to.pace ?? (clip?.legs === "walk" ? 8 : 9));
      return;
    }
    this.time += dt * (this.old ? 0.86 : 1) * (clip.loop ? 0.94 + chance(this.seed, 2) * 0.12 : 1) * this.rate;
    clip = this.clip;
    if (clip.events) { const now = this.time % clip.dur; const then = before % clip.dur; for (let i = 0; i < clip.events.length; i += 1) { const when = clip.events[i][0]; if (now >= when && (then < when || now < then)) this.event = clip.events[i][1]; } }
    if (this.time >= clip.dur) {
      if (this.next) { const to = this.next; this.next = null; this._switch(to, 0, 7); return; }
      if (!clip.loop) { this._switch(this._pick(pose, this.cycle += 1), 0, 7); return; }
      // Once round: stay, or do something else of the same kind.
      this.time -= clip.dur;
      const { length } = this.choices(pose);
      if (pose === "idle" && !carry && MOTION.groups.fidget && chance(this.seed, floor(t), 11) < 0.3) { this.next = this._pick(pose, this.cycle); this._switch(this._pick("fidget", floor(t)), 0, 7); return; }
      if (length > 1 && clip.change && chance(this.seed, floor(t), 4) < clip.change) { this.cycle += 1 + floor(chance(this.seed, floor(t), 6) * (length - 1)); const to = this._pick(pose, this.cycle); if (to !== clip) this._switch(to, to.loop ? chance(this.seed, floor(t), 8) * to.dur : 0, 5); }
    }
  }

  /** The two walks this speed lies between, and how much of the second. */
  _gait(speed) {
    const list = this.walks ??= this._walks(); const own = this.own ??= this.body.leg / list[0].body.leg; const v = speed / own;
    let i = 0; while (i < list.length - 2 && list[i + 1].speed < v) i += 1;
    const a = list[i]; const b = list[i + 1];
    // Walking and running do not mix: over at once, in the middle between the two.
    let w = clamp((v - a.speed) / (b.speed - a.speed), 0, 1);
    if (a.run !== b.run) { w = w > (this.runs ? 0.66 : 0.86) ? 1 : 0; }
    const runs = Boolean((w > 0.5 ? b : a).run); if (runs !== this.runs) { if (this.runs !== undefined && this.clip?.legs === "walk") { this.fading = this.fresh = true; this.pace = 10; this.legsJump = true; } this.runs = runs; }
    const g = this.gait ??= [a, b, w]; g[0] = a; g[1] = b; g[2] = w;
  }

  _walks() {
    const all = (g) => this._mine(MOTION.groups[g]).slice().sort((x, y) => x.speed - y.speed);
    const mine = all("walk"); const pick = [];
    // Of walks of nearly the same pace everybody has one of their own.
    for (let i = 0; i < mine.length;) { let j = i; while (j < mine.length && mine[j].speed < mine[i].speed * 1.12) j += 1; pick.push(mine[i + floor(chance(this.seed, 23, i) * (j - i))]); i = j; }
    return [...pick, ...all("run")];
  }

  /** The moment of the walk that is most like the way the feet stand now: off on the foot that carries least. */
  _startPhase() { return this.feet[0].z > this.feet[1].z ? 0.12 : 0.62; }

  _walk(now, dt) {
    // Nobody goes from a stroll to a run within a step: the way of walking comes after the pace.
    this.pacing = this.legsWere === "walk" ? lerp(this.pacing ?? now, now, 1 - exp(-dt * 5)) : now;
    const speed = clamp(this.pacing, now * 0.75, now * 1.35);
    if (this.legsWere === "walk" && abs(speed - this.went) > this.went * 0.12) { this.fading = this.fresh = true; this.pace = 10; this.legsJump = true; }
    this.went = speed;
    this._gait(speed);
    const { gait, own } = this; const a = gait[0]; const b = gait[1]; const w = gait[2]; const v = speed / own;
    const la = a.speed * a.dur; const lb = b.speed * b.dur;
    let long = lerp(la, lb, w);
    const top = lerp(a.speed, b.speed, w);
    // Slower than the slowest: shorter steps, and slower ones. Faster than the fastest: longer ones, and quicker.
    this.stretch = v < top ? max(0.45, (v / top) ** 0.55) : min(1.32, (v / top) ** 0.6);
    long *= this.stretch;
    this.phase = (this.phase + (dt * now) / own / long) % 1;
    const main = w > 0.5 ? b : a; this.clip = main; this.time = this.phase * main.dur;
    sample(main, this.time, this.S, this.or, this.ways);
    const k = w > 0.5 ? 1 - w : w;
    if (k > 0.01) {
      const other = w > 0.5 ? a : b; const T = this.T ??= new Float64Array(this.count * 4); const tr = this.tr ??= new Float64Array(3);
      T.set(MOTION.rest); sample(other, this.phase * other.dur, T, tr);
      for (const i of this.kept) mix(this.S, i * 4, T, i * 4, k);
      for (let c = 0; c < 3; c += 1) this.or[c] = lerp(this.or[c], tr[c], k);
    }
    this.puff = max(this.puff, clamp((speed - 2.6) / 3, 0, 1));
  }

  /** Something in hand: the arm that has it does what it must, the rest of the body goes on. */
  _carry(dt, t, carry, pose, moving) {
    const { clip } = this; const { clips } = MOTION; const sits = SITS.has(pose);
    const own = clip.thing && !moving ? (carry && ALIKE[clip.thing]?.has(carry) ? carry : clip.thing) : null;
    const free = !own && !(clip.busy && !moving) && !(sits && FLOOR.has(carry));
    this.thing = own ?? carry; this.idleThing = !own && !free;
    let hold = null;
    if (carry && free) hold = (moving && clips[`hold_${carry}_walk`]) || (sits && clips[`hold_${carry}_sit`]) || clips[`hold_${carry}`] || null;
    if (hold !== this.over) { if (this.age > 0) { this.fading = true; this.fresh = true; this.pace = min(this.pace, 9); } this.over = hold; this.overAt = hold?.loop && this.age === 0 ? chance(this.seed, 31) * hold.dur : 0; }
    if (hold) {
      const was = this.overAt; this.overAt = hold.step ? this.phase * hold.dur : (was + dt) % hold.dur;
      const H = this.H ??= new Float64Array(this.count * 4); H.set(MOTION.rest); sample(hold, this.overAt, H, null);
      for (const b of hold.own) for (let c = b * 4; c < b * 4 + 4; c += 1) this.S[c] = H[c];
      if (hold.events) for (let i = 0; i < hold.events.length; i += 1) { const e = hold.events[i]; if (this.overAt >= e[0] && was < e[0]) this.event = e[1]; }
    }
    this.pins = hold?.pins ? ((hold.both ??= {})[clip.name] ??= { ...clip.pins, ...hold.pins }) : clip.pins;
    this.bow = lerp(this.bow ?? 0, hold?.bow ?? 0, 1 - exp(-dt * 5));
    const from = hold?.tip ? hold : clip; const time = hold?.tip ? this.overAt : this.time % clip.dur;
    this.tip = along(from.tip, time); let calm = 1; if (from.calm) for (let i = 0; i < from.calm.length; i += 1) if (time > from.calm[i][0] && time < from.calm[i][1]) calm = 0;
    this.calm = lerp(this.calm ?? 1, calm, 1 - exp(-dt * 6));
    this._fingers(0, hold?.fingers?.L ? hold : clip, hold?.fingers?.L ? this.overAt : this.time);
    this._fingers(1, hold?.fingers?.R ? hold : clip, hold?.fingers?.R ? this.overAt : this.time);
  }

  /** What the fingers of one hand are to do: as they were recorded, or a hand by its name. */
  _fingers(s, clip, time) {
    const hand = this.hands[s]; const { hands } = MOTION; const keys = clip.fingers?.[SIDES[s]];
    if (!keys && clip.hands) {
      const { own } = hand; const { handMean, handWays } = MOTION; own.set(handMean);
      for (let w = 0; w < clip.hands; w += 1) { const k = this.ways[s * clip.hands + w]; const way = handWays[w]; for (let i = 0; i < 45; i += 1) own[i] += way[i] * k; }
      hand.want = own; return;
    }
    if (!keys || typeof keys === "string") { hand.want = hands[keys] ?? hands.rest; return; }
    const x = clip.loop ? time % clip.dur : time; let name = keys[keys.length - 1][1];
    if (x >= keys[0][0]) for (let i = 0; i < keys.length; i += 1) if (x >= keys[i][0]) name = keys[i][1];
    hand.want = hands[name] ?? hands.rest;
  }

  _blend(dt) {
    const { S, L, gap, gapV, kept, sr, lr, rootGap, rootV } = this; const w = this.pace;
    if (this.fresh) {
      // The step from what the figure did last to what it is to do now, and the speed it had.
      this.fresh = false;
      for (const i of kept) {
        mulInv(Q4, this.last, i * 4, S, i * 4); toVector(gap, i * 3, Q4, 0);
        for (let c = 0; c < 3; c += 1) gapV[i * 3 + c] = clamp(this.was[i * 3 + c], -6, 6) * 0.7;
      }
      for (let c = 0; c < 3; c += 1) { rootGap[c] = this.lastRoot[c] - sr[c]; rootV[c] = 0; }
    }
    if (this.fading) {
      const e = exp(-w * dt); let rest = 0;
      const step = (x, v, i) => { const k = (v[i] + w * x[i]) * dt; v[i] = (v[i] - w * k) * e; x[i] = (x[i] + k) * e; rest = max(rest, abs(x[i])); };
      for (const i of kept) {
        for (let c = 0; c < 3; c += 1) step(gap, gapV, i * 3 + c);
        fromVector(Q4, 0, gap[i * 3], gap[i * 3 + 1], gap[i * 3 + 2]); mul(L, i * 4, Q4, 0, S, i * 4);
      }
      for (let c = 0; c < 3; c += 1) { step(rootGap, rootV, c); lr[c] = sr[c] + rootGap[c]; }
      if (rest < 0.0008) { this.fading = false; gap.fill(0); gapV.fill(0); rootGap.fill(0); }
    } else { for (const i of kept) for (let c = 0; c < 4; c += 1) L[i * 4 + c] = S[i * 4 + c]; lr.set(sr); }
    // Remember it, for the next change.
    if (dt > 0) for (const i of kept) { mulInv(Q4, L, i * 4, this.last, i * 4); toVector(V4, 0, Q4, 0); for (let c = 0; c < 3; c += 1) this.was[i * 3 + c] = this.age > 0 ? V4[c] / dt : 0; }
    this.last.set(L); this.lastRoot.set(lr);
  }

  // ─── Alive ───────────────────────────────────────────────────────────────

  _alive(dt, t, { pose, moving, speed, lookX, lookY, turn, cue, afloat, whoop }) {
    const { L, seed } = this; const { index: at } = MOTION; const { clip } = this;
    this.puff *= exp(-dt * 0.12);
    // Breath: ribs and collar bones, a little quicker after a run.
    this.breath = (this.breath ?? chance(seed, 41) * 6) + dt * lerp(1.45, 3.2, this.puff) * (0.9 + chance(seed, 42) * 0.2);
    const b = wave(this.breath) + 0.25 * wave(this.breath * 2 + 0.6); const deep = lerp(0.014, 0.034, this.puff) * (clip.still ? 1.5 : 1);
    add(L, at.chest * 4, -b * deep * 0.6, 0, 0); add(L, at.top * 4, -b * deep * 0.7, 0, 0); add(L, at.neck * 4, b * deep * 0.8, 0, 0);
    add(L, at.shoulderL * 4, 0, 0, b * deep * 1.1); add(L, at.shoulderR * 4, 0, 0, -b * deep * 1.1);
    // Nobody stands like a post.
    const sway = clip.legs === "stand" && !moving ? 1 : 0.3;
    // The weight rests on one leg, and now and then on the other: that hip up, the shoulders against it.
    const rests = clip.legs === "stand" && clip.feet && !moving && RESTS.has(clip.group);
    if (rests && (this.nextShift -= dt) < 0) { this.nextShift = 9 + chance(seed, floor(t), 83) * 17; this.side = -this.side; }
    const on = this.lean.to(rests ? this.side * lerp(0.7, 1.1, chance(seed, 84)) * (this.sex === "f" ? 0.45 : 1) : 0, dt); this.rests = rests;
    add(L, at.hips * 4, 0, 0, on * 0.05); add(L, at.hips * 4, 0, -on * 0.05, 0); add(L, at.spine * 4, 0, on * 0.03, -on * 0.045); add(L, at.top * 4, 0, 0, -on * 0.03); add(L, at.neck * 4, 0, on * 0.02, on * 0.02);
    this.lr[0] += on * 0.024;
    add(L, at.spine * 4, drift(t, seed) * 0.008 * sway, 0, drift(t * 0.8, seed + 2) * 0.008 * sway);
    if (this.old) { const k = moving ? 0.8 : 1; add(L, at.spine * 4, 0.1 * k, 0, 0); add(L, at.chest * 4, 0.12 * k, 0, 0); add(L, at.neck * 4, -0.06, 0, 0); add(L, at.head * 4, -0.12, 0, 0); }
    // Where they look: the eyes first, then the head, then a little of the back.
    const free = (moving ? 0.5 : (clip.look ?? 0.7) * (clip.hands ? 0.6 : 1)) * this.calm * (this.bow > 0.1 ? 0.2 : 1);
    const cyc = 2.1 + chance(seed, 51) * 1.7; const n = floor((t + seed % 17) / cyc); const eyes = floor((t + seed % 13) / 0.93);
    let hx = 0; let hy = 0; let ex = (chance(seed, eyes, 52) - 0.5) * 0.34; let ey = (chance(seed, eyes, 53) - 0.55) * 0.14;
    if (chance(seed, eyes, 54) < 0.55) { ex *= 0.25; ey *= 0.25; }
    if (lookX !== null) {
      // What the recording's own head does counts too: together they look there, no further than a neck goes.
      hx = clamp(lookX, -1.2, 1.2) - this.recX * 0.85; hy = (lookY ?? 0) - this.recY * 0.6; ex *= 0.35; ey *= 0.35;
    }
    else {
      if (chance(seed, n, 55) < 0.45) { hx = (chance(seed, n, 56) - 0.5) * 1.1 * free; hy = (chance(seed, n, 57) - 0.55) * 0.24 * free; }
      hx += clamp(turn, -1.2, 1.2) * 0.6;
    }
    if (lookX !== null && this.calm < 0.9) { hx *= this.calm; hy *= this.calm; }
    // The eyes have been there for a while when the head comes, and it does not go all the way.
    const part = lookX === null ? 1 : abs(hx) < 0.18 ? 0.35 : 0.86; const X = this.headX.to(clamp(hx * part, -1.15, 1.15), dt, lookX === null ? 3.4 : 5); const Y = this.headY.to(clamp(hy * 0.85, -0.5, 0.45), dt, lookX === null ? 3.4 : 5);
    const { bow } = this;
    add(L, at.top * 4, Y * 0.06 + bow * 0.1, X * 0.16, 0); add(L, at.neck * 4, Y * 0.24 + bow * 0.24, X * 0.34, 0); add(L, at.head * 4, Y * 0.68 + bow * 0.7, X * 0.44, 0);
    const gx = clamp(hx - X, -0.42, 0.42) + ex; const gy = clamp(hy - Y, -0.26, 0.26) + ey;
    // Eyes jump, they do not glide.
    const snap = 1 - exp(-dt * 38); this.eyeX += (clamp(gx, -0.44, 0.44) - this.eyeX) * snap; this.eyeY += (clamp(gy, -0.24, 0.28) - this.eyeY) * snap;
    if (abs(gx - this.eyeX) > 0.25 && this.blinkAt < 0 && chance(seed, floor(t * 7), 58) < 0.3) this.blinkAt = 0;
    this.toes = 0; let up = 0;
    if (afloat) up = this._afloat(afloat);
    if (whoop) up = 0.9 + 0.1 * wave(t * 7.1);
    this.reachUp = lerp(this.reachUp ?? 0, up, 1 - exp(-dt * 12));
    if (whoop) {
      const k = wave(t * 5.3) * 0.6 + wave(t * 8.7 + 1) * 0.4;
      add(L, at.spine * 4, -0.12, 0, k * 0.05); add(L, at.top * 4, -0.12, k * 0.05, 0);
    }
    if (cue && pose === "surf") { const { crouch = 0.35, lean = 0 } = cue; this.lr[1] -= (crouch - 0.35) * 0.32; add(L, at.spine * 4, (crouch - 0.35) * 0.45 - lean * 0.1, 0, 0); add(L, at.chest * 4, 0, 0, lean * 0.12); }
    if (moving) add(L, at.hips * 4, 0, 0, -clamp(turn, -1, 1) * min(0.14, speed * 0.03));
  }

  /** The sea's say in it: lifted chin before a wave, a jump over it, a duck under it, cold feet at the edge. */
  _afloat({ chin = 0, jump = 0, duck = 0, step = 0 }) {
    const { L } = this; const { index: at } = MOTION;
    if (chin) { add(L, at.neck * 4, -0.22 * chin, 0, 0); add(L, at.head * 4, -0.12 * chin, 0, 0); add(L, at.chest * 4, -0.08 * chin, 0, 0); }
    if (duck > 0.01) { add(L, at.spine * 4, 0.3 * duck, 0, 0); add(L, at.chest * 4, 0.25 * duck, 0, 0); add(L, at.neck * 4, 0.25 * duck, 0, 0); add(L, at.head * 4, 0.2 * duck, 0, 0); }
    this.toes = step;
    return jump;
  }

  // ─── Feet ────────────────────────────────────────────────────────────────

  _fk(body, L, root, G, P) {
    const { parent } = this; const { off } = body;
    for (const i of MOTION.main) {
      const p = parent[i];
      if (p < 0) { for (let c = 0; c < 4; c += 1) G[i * 4 + c] = L[i * 4 + c]; P[0] = root[0]; P[1] = root[1]; P[2] = root[2]; continue; }
      mul(G, i * 4, G, p * 4, L, i * 4);
      spin(E3, 0, G, p * 4, off[i * 3], off[i * 3 + 1], off[i * 3 + 2]);
      P[i * 3] = P[p * 3] + E3[0]; P[i * 3 + 1] = P[p * 3 + 1] + E3[1]; P[i * 3 + 2] = P[p * 3 + 2] + E3[2];
    }
  }

  _stand(dt, heading, moving, speed) {
    const { body, clip, G, P, RG, RP, L, S, scale: k } = this; const ref = clip.body; const { index: at } = MOTION;
    this._fk(ref, S, this.or, RG, RP);
    { const h = at.head * 4; spin(E3, 0, RG, h, 0, 0, 1); const e = 1 - exp(-dt * 9); this.recX += (atan2(E3[0], E3[2]) - this.recX) * e; this.recY += (atan2(-E3[1], hypot(E3[0], E3[2])) - this.recY) * e; }
    if (this.over) this._fk(this.over.body, this.H, this.or, this.HG ??= new Float64Array(this.count * 4), this.HP ??= new Float64Array(this.count * 3));
    // The hips: as high as these legs are long, or as high as the seat is.
    const r = this.root; r[0] = this.lr[0]; r[1] = this.lr[1]; r[2] = this.lr[2];
    let seat = 0;
    const lies = clip.legs === "lie";
    if (clip.seat !== undefined && (lies || clip.legs === "seat")) {
      const want = this.seat ?? clip.at ?? SEAT;
      // From the seat to the joint of the hip a grown-up measures about ten centimetres, if nobody has measured this one (`sits`).
      seat = want + (this.sits ?? 0.098 * k * (1 + this.girth * 0.6)) - (body.thighY + (clip.seat - ref.thighY) * k);
      // On the way down (or up) the seat counts only as far as one is there.
      if (clip.group === "sitdown") seat *= ease(this.time / clip.dur * 1.3); else if (clip.group === "standup") seat *= ease(1.2 - this.time / clip.dur * 1.6);
    }
    this.lift = this.lift === undefined || this.age === 0 ? seat : lerp(this.lift, seat, 1 - exp(-dt * 8));
    r[1] += this.lift;
    this._fk(body, L, r, G, P);
    const spun = heading === null || this.heading === null ? 0 : atan2(sin(heading - this.heading), cos(heading - this.heading)); this.heading = heading;
    const stand = clip.legs === "stand"; const changed = this.legsWere !== undefined && (this.clip !== this.clipWas) && (!(clip.legs === "walk" && this.clipWas?.legs === "walk") || this.legsJump); this.clipWas = clip; this.legsJump = false;
    const swim = clip.legs === "free";
    for (let s = 0; s < 2; s += 1) {
      const foot = this.feet[s]; const { leg } = body.limb[s]; const f = leg.c; const m = s ? -1 : 1;
      // Where the recording has this foot, on this figure.
      const at3 = clip.feet ? clip.leg[s] : null; const { sole } = foot;
      if (at3) for (let c = 0; c < 4; c += 1) sole[c] = at3[3 + c]; else for (let c = 0; c < 4; c += 1) sole[c] = RG[f * 4 + c];
      let tx = (at3 ? at3[0] : RP[f * 3]) * k + m * (body.ankleX - ref.ankleX * k);
      let tz = (at3 ? at3[2] : RP[f * 3 + 2]) * k; let ty = body.J[f * 3 + 1] + ((at3 ? at3[1] : RP[f * 3 + 1]) - ref.J[f * 3 + 1]) * k;
      if (clip.legs === "walk") { const st = this.stretch ?? 1; tz *= st; ty = body.J[f * 3 + 1] + (ty - body.J[f * 3 + 1]) * lerp(1, st, 0.7); }
      if (clip.legs === "seat") {
        // A higher seat needs a rest for the feet, a lower one has them further out.
        const drop = this.lift; if (this.rail !== null) { const on = clamp(drop * 5, 0, 1); ty += this.rail * on; tz -= 0.1 * on; } else if (drop > 0.12) ty += drop * 0.75; else if (drop < -0.03) tz -= drop * 0.8;
      } else if (lies) ty += this.lift;
      let yaw = headingOf(sole, 0);
      if (stand) {
        // Everybody has a way to stand: the leg that rests a little in front and turned out, never both feet like a soldier's.
        const idle = this.rests ? 1 : 0; const loose = this.side * m < 0 ? 1 : 0; const own = chance(this.seed, 85 + s);
        const sx = -m * (this.sex === "f" ? 0.004 : 0.03) * idle; const sz = idle * (loose ? 0.045 + own * 0.04 : -0.02 - own * 0.02); const syaw = idle * m * (loose ? 0.12 + own * 0.14 : 0.02);
        if (sx !== foot.sx || sz !== foot.sz || syaw !== foot.syaw) { if (this.legsWere === "stand" && !changed) { foot.x += foot.sx - sx; foot.z += foot.sz - sz; foot.yaw += foot.syaw - syaw; } foot.sx = sx; foot.sz = sz; foot.syaw = syaw; }
        tx += sx; tz += sz; yaw += syaw;
      }
      if (this.legsWere === undefined) foot.x = foot.z = foot.yaw = 0;
      else if (stand && !swim) {
        // A foot stays where it stands when the body turns above it or takes another stance; then it steps.
        if (changed) { foot.x = foot.tx - tx; foot.z = foot.tz - tz; foot.yaw = angle(foot.tyaw - yaw); foot.up[0] = foot.ty - ty; foot.upV[0] = 0; foot.step = -1; foot.wait = foot.up[0] > 0.03 ? 0 : 0.06; }
        else if (spun) {
          const c = cos(-spun); const n = sin(-spun); const x = tx + foot.x; const z = tz + foot.z;
          foot.x = x * c + z * n - tx; foot.z = -x * n + z * c - tz; foot.yaw = angle(foot.yaw - spun);
        }
      } else if (changed) { foot.off[0] = foot.tx - tx; foot.off[1] = foot.ty - ty; foot.off[2] = foot.tz - tz; foot.offV.fill(0); foot.x = foot.z = foot.yaw = foot.up[0] = foot.upV[0] = 0; foot.step = -1; }
      if (clip.legs === "walk") {
        // On the floor it goes with the floor, exactly; rolling over the ball it keeps what that made of it; in the air it comes back.
        const y0 = body.J[f * 3 + 1]; const was = foot.goalZ; foot.goalZ = tz; const goes = (tz - was) / max(dt, 1e-4) + speed;
        if (this.legsWere !== "walk" || changed || !(dt > 0)) foot.slip = 0;
        else if (ty < y0 + 0.012 && foot.low) foot.slip = clamp(foot.slip + was - speed * dt - tz, -0.14, 0.14);
        else if (goes > speed * 0.75) foot.slip *= exp(-dt * 11);
        foot.low = ty < y0 + 0.012; tz += foot.slip;
      } else { foot.slip = 0; foot.goalZ = tz; foot.low = false; }
      foot.goal[0] = tx; foot.goal[1] = ty; foot.goal[2] = tz; foot.goal[3] = yaw;
    }
    if (stand) this._steps(dt, abs(spun) > 0.004); 
    // With both feet still elsewhere the weight stays over them.
    const near = 1 - exp(-dt * 9); const px = r[0]; const pz = r[2];
    this.lagX = lerp(this.lagX ?? 0, stand ? (this.feet[0].x + this.feet[1].x) * 0.35 : 0, near); this.lagZ = lerp(this.lagZ ?? 0, stand ? (this.feet[0].z + this.feet[1].z) * 0.35 : 0, near);
    r[0] += this.lagX; r[2] += this.lagZ;
    let sink = 0;
    for (let s = 0; s < 2; s += 1) {
      const foot = this.feet[s]; const { leg } = body.limb[s]; const m = s ? -1 : 1;
      settle(foot.up, foot.upV, 15, dt); settle(foot.off, foot.offV, 14, dt);
      let x = foot.goal[0]; let y = foot.goal[1]; let z = foot.goal[2]; let yaw = foot.goal[3];
      x += foot.x + foot.off[0]; y += foot.lift + max(foot.up[0], -0.02) + foot.off[1] + (clip.legs === "walk" ? 0 : min(0.05, hypot(foot.off[0], foot.off[2]) * 0.3)); z += foot.z + foot.off[2]; yaw += foot.yaw;
      if (this.toes && !moving) { const up = max(0, m * wave(this.age * 6.4)) * this.toes; y += up * 0.12; }
      if (clip.legs !== "free" && !lies) y = max(y, body.J[leg.c * 3 + 1] - 0.004);
      foot.tx = x; foot.ty = y; foot.tz = z; foot.tyaw = yaw;
      if (clip.legs !== "seat" && clip.legs !== "free" && !lies) {
        const hx = P[leg.a * 3] + r[0] - px - x; const hz = P[leg.a * 3 + 2] + r[2] - pz - z; const long = (leg.l1 + leg.l2) * 0.9972;
        sink = max(sink, P[leg.a * 3 + 1] - y - sqrt(max(0.05, long * long - hx * hx - hz * hz)));
      }
    }
    // A long step or a wide stance brings the hips down, softly.
    this.sink = this.age === 0 ? sink : sink > this.sink ? lerp(this.sink, sink, 1 - exp(-dt * 30)) : max(sink, this.sink * exp(-dt * 9)); r[1] -= this.sink;
    this._fk(body, L, r, G, P);
    for (let s = 0; s < 2; s += 1) {
      const foot = this.feet[s]; const { leg } = body.limb[s]; const f = leg.c * 4;
      // The sole as in the recording, turned the way this foot stands.
      fromVector(V4, 0, 0, foot.yaw + (stand ? foot.syaw : 0), 0); mul(Q4, 0, V4, 0, foot.sole, 0);
      if (changed || this.legsWere === undefined) { if (this.legsWere !== undefined) { mulInv(V4, foot.held, 0, Q4, 0); toVector(foot.rot, 0, V4, 0); foot.rotV.fill(0); } } else settle(foot.rot, foot.rotV, 14, dt);
      fromVector(V4, 0, foot.rot[0] + (foot.step >= 0 ? sin(foot.step * PI) * 0.16 : 0), foot.rot[1], foot.rot[2]); mul(Q4, 0, V4, 0, Q4, 0);
      const h = foot.held; for (let c = 0; c < 4; c += 1) h[c] = Q4[c];
      bend(leg, G, P, foot.tx, foot.ty, foot.tz, foot, this.age === 0 ? 9 : dt * 15, 0);
      for (let c = 0; c < 4; c += 1) G[f + c] = h[c];
      const p = this.parent[leg.a] * 4;
      rel(L, leg.a * 4, G, p, G, leg.a * 4); rel(L, leg.b * 4, G, leg.a * 4, G, leg.b * 4); rel(L, f, G, leg.b * 4, G, f);
    }
    this.legsWere = clip.legs;
  }

  /** One foot after the other to where it should be. */
  _steps(dt, turning) {
    const { feet } = this; const a = feet[0]; const b = feet[1];
    for (let i = 0; i < 2; i += 1) {
      const f = feet[i];
      if (f.wait > 0) f.wait -= dt;
      if (f.step < 0) { f.lift *= exp(-dt * 20); continue; }
      const was = ease(f.step); f.step = min(1, f.step + dt / f.time); const now = ease(f.step); const k = was >= 1 ? 0 : (1 - now) / (1 - was);
      f.x *= k; f.z *= k; f.yaw *= k; f.lift = sin(f.step * PI) * f.high;
      if (f.step >= 1) { f.step = -1; f.x = f.z = f.yaw = f.lift = 0; }
    }
    const first = far(a) >= far(b); const one = first ? a : b; const two = first ? b : a;
    if (one.step < 0 && !(two.step >= 0 && two.step < 0.72) && !(one.wait > 0)) {
      const d = far(one); const enough = turning ? 0.075 : 0.022;
      if (d > enough) { one.step = 0; one.time = clamp(0.24 + d * 0.35, 0.26, 0.42) * (turning ? 0.8 : 1) * (this.old ? 1.25 : 1); one.high = clamp(0.018 + d * 0.14, 0.02, 0.065); }
      else if (d > 0) { const k = exp(-dt * 0.8); one.x *= k; one.z *= k; one.yaw *= k; }
    }
  }

  // ─── Hands ───────────────────────────────────────────────────────────────

  _reach(dt, t, moving) {
    const { body, G, P, L } = this; const { index: at } = MOTION;
    const fold = this.sex !== "f" && !this.over && this.clip.group === "sit"; const changed = this.pinsWere !== this.pins || this.overWas !== this.over || this.foldWas !== fold; this.pinsWere = this.pins; this.overWas = this.over; this.foldWas = fold;
    for (let s = 0; s < 2; s += 1) {
      const { arm } = body.limb[s]; const h = arm.c; const hand = this.hands[s]; const m = s ? -1 : 1; const pin = this.pins?.[SIDES[s]];
      const held = this.over?.pins?.[SIDES[s]]; const RG = held ? this.HG : this.RG; const RP = held ? this.HP : this.RP; const ref = held ? this.over.body : this.clip.body; const k = body.leg / ref.leg; const reachK = body.arm / ref.arm;
      let gx = P[h * 3]; let gy = P[h * 3 + 1]; let gz = P[h * 3 + 2];
      const x0 = gx; const y0 = gy; const z0 = gz;
      if (pin) {
        // The wrist where the recording has it, seen from the part of the body it belongs to.
        this._pinned(RG, RP, ref, pin === "lips" ? "mid" : pin, s, h, k, reachK); gx = GOAL[0]; gy = GOAL[1]; gz = GOAL[2];
        if (pin === "lips") {
          // Near the mouth it belongs to the head, else to the chest.
          const e = at.head * 3; const near = ease(1.6 - hypot(RP[h * 3] - RP[e], RP[h * 3 + 1] - RP[e + 1], RP[h * 3 + 2] - RP[e + 2]) / 0.28);
          if (near > 0) { this._pinned(RG, RP, ref, "head", s, h, k, reachK); gx = lerp(gx, GOAL[0], near); gy = lerp(gy, GOAL[1], near); gz = lerp(gz, GOAL[2], near); }
        }
      }
      const spot = this.over && s === 1 ? this._thing(s, moving) : null; if (spot) { gx = spot[0]; gy = spot[1]; gz = spot[2]; }
      if (this.reachUp > 0.01) { const u = this.reachUp; gx = lerp(gx, P[at.top * 3] + m * 0.42 * reachK, u); gy = lerp(gy, P[at.top * 3 + 1] + 0.62 * reachK, u); gz = lerp(gz, P[at.top * 3 + 2] + 0.16, u); }
      // One hand over the other on the knee; which knee is a matter of the person.
      const near_ = fold && this.seed % 2 ? 1 : 0;
      if (fold) { const { a, b } = body.limb[near_].leg; const f = s === near_ ? 0.70 : 0.60; const c = near_ ? 1 : -1; gx = lerp(P[a * 3], P[b * 3], f) + (s === near_ ? -0.012 : 0.062) * c; gy = lerp(P[a * 3 + 1], P[b * 3 + 1], f) + 0.075; gz = lerp(P[a * 3 + 2], P[b * 3 + 2], f) - (s === near_ ? 0.055 : 0.03); }
      // What the pin asks for counts as far as the body has got there.
      if (changed) hand.in = this.age > 0 ? 0 : 6; hand.in = min(6, hand.in + dt * 11); const part = 1 - (1 + hand.in) * exp(-hand.in);
      let cx = (gx - x0) * part; let cy = (gy - y0) * part; let cz = (gz - z0) * part;
      if (changed && this.age > 0) { hand.gap[0] = hand.was[0] - cx; hand.gap[1] = hand.was[1] - cy; hand.gap[2] = hand.was[2] - cz; hand.gapV.fill(0); } else settle(hand.gap, hand.gapV, 11, dt);
      cx += hand.gap[0]; cy += hand.gap[1]; cz += hand.gap[2]; hand.was[0] = cx; hand.was[1] = cy; hand.was[2] = cz;
      // Not through the body: round it, by its own width, and without a jerk.
      const g = (this.clip.legs === "free" && this.clip.group !== "swim") || this.clip.legs === "lie" ? null : clear(this, x0 + cx, y0 + cy, z0 + cz, m, this.width, this.fading, this.clip.hands && !held ? 0.016 : 0.03); const soft = this.age === 0 ? 1 : 1 - exp(-dt * 22);
      hand.out[0] += ((g ? g[0] - x0 - cx : 0) - hand.out[0]) * soft; hand.out[1] += ((g ? g[1] - z0 - cz : 0) - hand.out[1]) * soft;
      cx += hand.out[0]; cz += hand.out[1];
      // On the thighs, not in them: a palm is three centimetres thick.
      if (this.width?.thigh && this.clip.legs === "seat") for (let l = 0; l < 2; l += 1) {
        const { a, b } = body.limb[l].leg; this._out(G, h, s); const X = x0 + cx + E3[0] * 0.7; const Y = y0 + cy + E3[1] * 0.7; const Z = z0 + cz + E3[2] * 0.7; const ax = P[a * 3]; const ay = P[a * 3 + 1]; const az = P[a * 3 + 2]; const bx = P[b * 3] - ax; const by = P[b * 3 + 1] - ay; const bz = P[b * 3 + 2] - az; const f = clamp(((X - ax) * bx + (Y - ay) * by + (Z - az) * bz) / (bx * bx + by * by + bz * bz), 0, 1.05);
        const dx = X - ax - bx * f; const dy = Y - ay - by * f; const dz = Z - az - bz * f; const need = this.width.thigh + 0.022; const lap = max(need, this.width.lap ?? 0); /* a skirt lies wider than the legs */ const side = hypot(dx, dz); if (side < lap && dy > (lap > need ? -0.13 : -0.06)) { const up = need * sqrt(1 - (side / lap) ** 2) - dy; if (up > 0) cy += min(up, lap > need ? 0.18 : 0.12) * (lap > need ? clamp((dy + 0.13) / 0.07, 0, 1) : 1); }
      }
      if (fold && s !== near_) cy += 0.042 * part;
      {
        const keep = H4; for (let c = 0; c < 4; c += 1) keep[c] = G[h * 4 + c];
        bend(arm, G, P, x0 + cx, y0 + cy, z0 + cz, hand, this.age === 0 ? 9 : dt * 13, at.top * 4);
        if (this.width && this.clip.legs !== "free" && this.clip.legs !== "lie") this._aside(arm, hand, m, dt);
        for (let c = 0; c < 4; c += 1) G[h * 4 + c] = keep[c];
        const p = this.parent[arm.a] * 4;
        rel(L, arm.a * 4, G, p, G, arm.a * 4); rel(L, arm.b * 4, G, arm.a * 4, G, arm.b * 4); rel(L, h * 4, G, arm.b * 4, G, h * 4);
      }
    }
  }

  /** Who is broader than the one in the recording has the elbow farther out, so that the lower arm does not run through the side: the arm swings about the line from shoulder to wrist. */
  _aside(arm, hand, m, dt) {
    const { G, P } = this; const { a, b, l1, l2, d1, d2 } = arm; spin(A1, 0, G, a * 4, d1[0], d1[1], d1[2]); spin(A2, 0, G, b * 4, d2[0], d2[1], d2[2]); const ux = A1[0] * l1; const uy = A1[1] * l1; const uz = A1[2] * l1; const vx = A2[0] * l2; const vy = A2[1] * l2; const vz = A2[2] * l2;
    const x = P[a * 3]; const y = P[a * 3 + 1]; const z = P[a * 3 + 2]; const n = 1 / (hypot(ux + vx, uy + vy, uz + vz) || 1); const ox = (ux + vx) * n; const oy = (uy + vy) * n; const oz = (uz + vz) * n; let best = 0; let least = Infinity;
    // Which way round the elbow goes outward.
    spin(E3, 0, G, 0, m, 0, 0); const way = E3[0] * (oy * uz - oz * uy) + E3[1] * (oz * ux - ox * uz) + E3[2] * (ox * uy - oy * ux) < 0 ? -1 : 1;
    for (let i = 0; i < 8; i += 1) {
      const turn = i * 0.15 * way; fromVector(Q4, 0, ox * turn, oy * turn, oz * turn); spin(A1, 0, Q4, 0, ux, uy, uz); spin(A2, 0, Q4, 0, vx, vy, vz); let deep = 0; for (let k = 0; k < 4; k += 1) { const f = k * 0.27; deep = max(deep, sunk(this, x + A1[0] + A2[0] * f, y + A1[1] + A2[1] * f, z + A1[2] + A2[2] * f, 0.036)); }
      if (deep < least - 0.004) { least = deep; best = turn; } if (deep <= 0.002) break;
    }
    hand.aside = hand.aside === undefined || this.age === 0 ? best : hand.aside + (best - hand.aside) * (1 - exp(-dt * 11)); if (abs(hand.aside) < 0.004) return; fromVector(Q4, 0, ox * hand.aside, oy * hand.aside, oz * hand.aside); mul(G, a * 4, Q4, 0, G, a * 4); mul(G, b * 4, Q4, 0, G, b * 4);
    spin(A1, 0, G, a * 4, d1[0], d1[1], d1[2]); P[b * 3] = x + A1[0] * l1; P[b * 3 + 1] = y + A1[1] * l1; P[b * 3 + 2] = z + A1[2] * l1;
  }

  /** Where the recording has the wrist, seen from a part of the body, on this one. Into GOAL. */
  _pinned(RG, RP, ref, name, s, h, k, reachK) {
    const { G, P, girth, body } = this; const { index: at } = MOTION;
    // A counter, a rail, a table is as high for everybody.
    if (name === "floor") { GOAL[0] = RP[h * 3]; GOAL[1] = RP[h * 3 + 1]; GOAL[2] = RP[h * 3 + 2]; return; }
    let bone = at.top; let kx = reachK; let ky = reachK; let kz = reachK; let front = 0;
    if (name === "mid") front = girth * 0.12; else if (name === "head") { bone = at.head; kx = ky = kz = body.eye / ref.eye; }
    else if (name === "hips") { bone = 0; kx = (body.shoulderX + body.hipX) / (ref.shoulderX + ref.hipX); ky = body.trunk / ref.trunk; kz = 1; front = girth * 0.14; }
    else if (name === "thighL" || name === "thighR") { bone = at[name]; kx = ky = kz = body.thigh / ref.thigh; front = girth * 0.03; }
    // The point it is measured from: a joint, or the middle between the shoulders.
    const j = name === "shoulder" ? (s ? at.armR : at.armL) : bone; O6[0] = P[j * 3]; O6[1] = P[j * 3 + 1]; O6[2] = P[j * 3 + 2]; O6[3] = RP[j * 3]; O6[4] = RP[j * 3 + 1]; O6[5] = RP[j * 3 + 2];
    if (name === "mid") {
      const i = bone * 3; spin(E3, 0, G, bone * 4, body.mid[0] - body.J[i], body.mid[1] - body.J[i + 1], body.mid[2] - body.J[i + 2]); for (let c = 0; c < 3; c += 1) O6[c] += E3[c];
      spin(E3, 0, RG, bone * 4, ref.mid[0] - ref.J[i], ref.mid[1] - ref.J[i + 1], ref.mid[2] - ref.J[i + 2]); for (let c = 0; c < 3; c += 1) O6[3 + c] += E3[c];
    }
    unspin(E3, 0, RG, bone * 4, RP[h * 3] - O6[3], RP[h * 3 + 1] - O6[4], RP[h * 3 + 2] - O6[5]);
    spin(E3, 0, G, bone * 4, E3[0] * kx, E3[1] * ky, E3[2] * kz + front);
    GOAL[0] = O6[0] + E3[0]; GOAL[1] = O6[1] + E3[1]; GOAL[2] = O6[2] + E3[2];
  }

  /** Where the wrist has to be for things that stand or roll on the floor: their handle is where it is. */
  _thing(s, moving) {
    const { over, body, P, G } = this; if (s !== 1 || !over) return null;
    const x = -(body.shoulderX + 0.1); const h = body.limb[1].arm.c; let tx = 0; let ty = 0; let tz = 0; const z = P[2]; const high = body.mid[1];
    if (over.name === "hold_suitcase") { tx = x - 0.05; ty = min(CASE, high * 0.78); tz = z + 0.12; }
    else if (over.name === "hold_suitcase_walk") { tx = x + 0.03; ty = min(0.8, high * 0.6); tz = z - 0.3; }
    else if (over.group.startsWith("hold_cane")) {
      // The stick goes with the left foot: down as it comes down, standing while the body passes over it.
      const p = this.phase; const go = moving ? cos(p * 2 * PI) : 0;
      tx = x + 0.04; ty = min(CANE, high * 0.72) + (moving ? 0.02 * max(0, -go) : 0); tz = z + 0.19 + go * 0.1;
      this.stick = moving ? (p < 0.55 ? z + 0.36 - p / 0.55 * 0.5 : z - 0.14 + ease((p - 0.55) / 0.45) * 0.5) : z + 0.17; this.stickUp = moving && p > 0.55 ? sin((p - 0.55) / 0.45 * PI) * 0.05 : 0;
    }
    if (!ty) return null;
    this._out(G, h, 1); SPOT[0] = tx - E3[0]; SPOT[1] = ty - E3[1]; SPOT[2] = tz - E3[2]; return SPOT;
  }

  _out(G, h, s) { const d = this._palm(s); spin(E3, 0, G, h * 4, d[0], d[1], d[2]); }

  /** The middle of the closed hand, in the hand's own space: out along it and under it. */
  _palm(s) {
    const d = this.palm ??= [];
    return d[s] ??= (() => {
      const { J, finger, knuckle } = this.body; const { index: at } = MOTION; const b = at["middle1" + SIDES[s]] * 3; const h = at["hand" + SIDES[s]] * 3; const back = finger[s][2][0].spread; const m = s ? -1 : 1;
      return [0, 1, 2].map((c) => (J[b + c] - J[h + c]) * 0.92 - back[c] * m * 0.032 * (knuckle / 0.1));
    })();
  }

  // ─── Fingers, twist, the rest ────────────────────────────────────────────

  _finish(dt, t) {
    const { L, q, body, count } = this; const { index: at } = MOTION;
    for (let s = 0; s < 2; s += 1) {
      const S1 = SIDES[s]; const { arm } = body.limb[s];
      // The turn of the upper arm about itself is shared along it, and so is that of the hand along the lower arm.
      twist(L, arm.a * 4, arm.d1, true); fromAxisHalf(V4, arm.d1, TW * 0.58); fromAxisHalf(C4, arm.d1, -TW * 0.58);
      mul(L, arm.a * 4, L, arm.a * 4, C4, 0); mul(L, arm.b * 4, V4, 0, L, arm.b * 4); set4(L, at["armTwist" + S1] * 4, V4);
      twist(L, arm.c * 4, arm.d2, false); fromAxisHalf(V4, arm.d2, TW * 0.55); set4(L, at["foreTwist" + S1] * 4, V4);
      // Fingers are never quite still.
      const hand = this.hands[s]; const want = hand.want ?? MOTION.hands.rest; const own = want === hand.own; const k = hand.init ? 1 - exp(-dt * (own ? 22 : 12)) : 1; hand.init = true; const { pose } = hand; const m = s ? -1 : 1;
      for (let i = 0; i < 45; i += 1) pose[i] += (want[i] - pose[i]) * k;
      for (let f = 0; f < 5; f += 1) {
        const more = ((chance(this.seed, f, 60 + s) - 0.5) * 0.1 + drift(t * 0.9, this.seed + f * 1.7 + s * 5) * 0.035) * (f ? 1 : 0.3) * (own ? 0.6 : 1); const joints = body.finger[s][f];
        for (let j = 0; j < 3; j += 1) {
          const { bone, curl } = joints[j]; const i = f * 9 + j * 3;
          fromVector(L, bone * 4, pose[i] + curl[0] * more, pose[i + 1] * m + curl[1] * more, pose[i + 2] * m + curl[2] * more);
        }
      }
    }
    for (let i = 0; i < count * 4; i += 1) q[i] = L[i];
    this._grip();
  }

  /** Where the thing in hand is and how it hangs: worked out in the figure's space, given in that of the bone. */
  _grip() {
    const { thing, G, P, body } = this; const { index: at } = MOTION; const left = LEFT.has(thing); const s = left ? 0 : 1;
    const down = Boolean(thing) && this.idleThing; const gone = !thing || (down && !FLOOR.has(thing) && !left) || thing === "chair";
    this.hold.L = !gone && !down && left ? thing : null; this.hold.R = !gone && !down && !left ? thing : null;
    if (gone || (down && (thing === "cane" || thing === "towel"))) { this.grip = null; return; }
    const g = this.spare ??= { bone: -1, at: [0, 0, 0], q: [0, 0, 0, 1], thing: null, down: false }; this.grip = g; g.thing = thing; g.down = down;
    if (down) { g.bone = -1; const m = left ? 1 : -1; g.at[0] = m * (body.shoulderX + 0.2); g.at[1] = 0; g.at[2] = 0.05; g.q[0] = g.q[1] = g.q[2] = 0; g.q[3] = 1; return; }
    const bone = thing === "towel" ? at.foreL : at["hand" + SIDES[s]]; g.bone = bone;
    const p = this.gp ??= [0, 0, 0]; const h = body.limb[s].arm.c;
    this._out(G, h, s); for (let c = 0; c < 3; c += 1) p[c] = P[h * 3 + c] + E3[c];
    const q = Q4; // its turn in the figure's space; upright unless told otherwise
    fromVector(q, 0, 0, headingOf(G, at.top * 4), 0);
    if (thing === "drink") { fromVector(V4, 0, this.tip, 0, 0); mul(q, 0, q, 0, V4, 0); } else if (thing === "phone") {
      const b = body.finger[s][2][0].spread; const m = s ? 1 : -1; spin(E3, 0, G, h * 4, b[0] * m, b[1] * m, b[2] * m);
      const [x, y, z] = E3; const d = y; let ux = -x * d; let uy = 1 - y * d; let uz = -z * d; if (uy < 0.02) { ux = 0; uy = 0; uz = 1; } // the screen looks out of the palm, its top is up
      const n = 1 / hypot(ux, uy, uz); fromAxes(q, 0, ux * n, uy * n, uz * n, x, y, z);
    } else if (thing === "camera") {
      if (this.clip.group === "photocam") { const i = at.head * 4; for (let c = 0; c < 4; c += 1) q[c] = G[i + c]; }
      spin(E3, 0, q, 0, 0.06, 0.012, 0.0); for (let c = 0; c < 3; c += 1) p[c] += E3[c];
    } else if (thing === "suitcase") {
      const lean = Math.acos(min(1, p[1] / CASE)); if (lean > 0.05) fromAxes(q, 0, 0, Math.cos(lean + 0.1), Math.sin(lean + 0.1), 0, 0, 1); // it rolls on the wheels at its back
    } else if (thing === "cane" && this.over?.group.startsWith("hold_cane")) {
      const y = p[1] - this.stickUp; const z = p[2] - this.stick; const n = hypot(y, z); fromAxes(q, 0, 0, y / n, z / n, 0, 0, 1);
    } else if (thing === "broom") {
      // Along the line through both hands, bristles on the floor.
      const l = body.limb[0].arm.c; this._out(G, l, 0); let x = p[0] - P[l * 3] - E3[0]; let y = p[1] - P[l * 3 + 1] - E3[1]; let z = p[2] - P[l * 3 + 2] - E3[2];
      const n = (y < 0 ? -1 : 1) / (hypot(x, y, z) || 1); x *= n; z *= n; const flat = hypot(x, z); if (flat > 0.62) { x *= 0.62 / flat; z *= 0.62 / flat; } y = sqrt(1 - x * x - z * z); // never flatter than that
      const go = (1.08 * y + 0.12 * hypot(x, z) - p[1]) / y; p[0] += x * go; p[1] += y * go; p[2] += z * go; fromAxes(q, 0, x, y, z, 0, 0, 1);
    } else if (thing === "towel") {
      const e = body.limb[0].arm.b; spin(E3, 0, G, e * 4, ...body.limb[0].arm.d2.slice(0, 3)); const len = body.limb[0].arm.l2 * 0.55; for (let c = 0; c < 3; c += 1) p[c] = P[e * 3 + c] + E3[c] * len; p[1] += 0.045;
      const [x, , z] = E3; fromVector(q, 0, 0, atan2(-z, x), 0); // x along the lower arm
    } else if (left) {
      // Bags swing after the hand.
      const f = this.sway ??= new Follow(7); fromVector(V4, 0, clamp((p[2] - f.to(p[2], this.dt)) * 1.6, -0.3, 0.3), 0, 0); fromVector(q, 0, 0, PI / 2, 0); mul(q, 0, V4, 0, q, 0); // its broad side along the way
    }
    rel(g.q, 0, G, bone * 4, q, 0); norm(g.q, 0);
    unspin(g.at, 0, G, bone * 4, p[0] - P[bone * 3], p[1] - P[bone * 3 + 1], p[2] - P[bone * 3 + 2]);
  }

  world(bone, out = { p: [0, 0, 0], q: [0, 0, 0, 1] }) {
    const { q, parent } = this;
    if (bone === 0) { for (let c = 0; c < 4; c += 1) out.q[c] = q[c]; for (let c = 0; c < 3; c += 1) out.p[c] = this.root[c]; return out; }
    this.world(parent[bone], out); const o = this.at;
    spin(E3, 0, out.q, 0, o[bone * 3], o[bone * 3 + 1], o[bone * 3 + 2]); for (let c = 0; c < 3; c += 1) out.p[c] += E3[c];
    mul(out.q, 0, out.q, 0, q, bone * 4);
    return out;
  }

  /** Eyes open, for a picture that stands still. */
  open() { if (this.blinkAt < 0) return; this.blinkAt = -1; this.nextBlink = 2; this._face(0, 0, "idle", null); }

  // ─── Face ────────────────────────────────────────────────────────────────

  _face(dt, t, pose, afloat) {
    const { face, seed, clip, q, look } = this; const mood = clip.face ?? NOTHING; const { index: at } = MOTION;
    if (this.blinkAt >= 0) { this.blinkAt += dt; if (this.blinkAt > BLINK) { this.blinkAt = -1; this.nextBlink = chance(seed, floor(t * 3), 71) < 0.12 ? 0.18 : 2 + chance(seed, floor(t * 3), 72) * 3.8; } } else if ((this.nextBlink -= dt) < 0) this.blinkAt = 0;
    // Shut in a third of the time, open again in the rest.
    const x = this.blinkAt / BLINK; const shut = this.blinkAt < 0 ? 0 : x < 0.34 ? ease(x / 0.34) : ease((1 - x) / 0.66);
    const go = 1 - exp(-dt * 7); const fast = 1 - exp(-dt * 24);
    this.lids = lerp(this.lids ?? 0, mood.lids ?? 0, go); face.blink = max(shut, this.lids, afloat?.duck > 0.4 ? 1 : 0);
    let mouth = mood.mouth ?? 0; let round = 0; let brow = mood.brow ?? 0.06 + 0.08 * drift(t, seed);
    if (mood.talk) {
      // Syllables in phrases, open and round ones, with the pauses of somebody who thinks of the next word.
      const p = t * 0.42 + seed; const on = clamp((wave(p) + wave(p * 2.3 + 1) * 0.6 + 0.75) * 2, 0, 1); const u = t * 12.6 + wave(t * 3.1) * 1.3;
      mouth = on * clamp(0.26 + 0.3 * wave(u) + 0.18 * wave(u * 0.53 + 2) + 0.12 * wave(u * 1.7), 0, 0.72) * mood.talk; round = on * clamp(wave(u * 0.37 + 1) * 0.7 - 0.1, 0, 0.6);
      brow = on * 0.4 * max(0, wave(p * 3.1)); face.mouth += (mouth - face.mouth) * fast;
    } else { mouth = max(mouth * (0.8 + 0.2 * wave(t * 1.9 + seed)), (afloat?.jump ?? 0) * 0.8, this.puff * 0.22); face.mouth += (mouth - face.mouth) * go; }
    face.brow += (brow - face.brow) * go; this.round = lerp(this.round ?? 0, round, fast);
    const smile = clamp((mood.smile ?? 0.1) + (chance(seed, 73) - 0.4) * 0.16 + drift(t * 0.4, seed + 3) * 0.07, 0, 1); face.smile += (smile - face.smile) * (1 - exp(-dt * 4));
    face.eyeX = this.eyeX; face.eyeY = this.eyeY;
    // On the bones: the lids go with the eyes, lips and cheeks shift, the jaw turns.
    look.clear(); const { eyeY } = this;
    look.add("blink", face.blink * (1 - 0.1 * face.smile)); look.add("lids", (1 - face.blink) * (0.2 + clamp(eyeY * 2.6, -0.3, 0.7))); look.add("laugh", face.smile);
    look.add("open", face.mouth * (1 - 0.35 * face.smile)); look.add("round", this.round); look.add("brow", face.brow);
    fromVector(q, at.eyeL * 4, eyeY, this.eyeX, 0); fromVector(q, at.eyeR * 4, eyeY, this.eyeX, 0); fromVector(q, at.jaw * 4, face.mouth * 0.17, 0, 0);
  }
}

/** What a face can do: how far its bones shift, in millimetres (left side; the right one mirrored), as the recordings do it. */
const FACES = {
  blink: { lidTop: [-0.1, -11, 1], lidLow: [0, 2.3, -0.2], browOut: [0, -0.4, 0] },
  lids: { lidTop: [0, -7.5, 0.5], lidLow: [0, -1.6, 0] },
  laugh: { corner: [5.6, 5.8, -4.4], cheek: [4, 6.2, -0.5], canine: [2.8, 5.6, -0.2], lipUpS: [2.2, 0.8, -3.2], lipUp: [0, 0.4, -2.6], lipLowS: [4.2, -0.2, -3.8], lipLow: [0, -0.6, -3.2], lidLow: [0, 3.4, 0.1], lidTop: [0, -1.2, 0], browOut: [0, -1.4, 0], browIn: [0, 0.8, 0] },
  open: { lipLow: [0, -2.4, -0.4], lipLowS: [-0.2, -1.6, -0.6], lipUp: [0, 1.7, 0.3], lipUpS: [0, 1.1, 0], corner: [-0.8, -0.6, -0.4], cheek: [0, -0.8, 0] },
  round: { corner: [-6.2, 0.4, 3.2], canine: [-2.6, 0, 1], lipUp: [0, 0.2, 2.2], lipUpS: [-1.8, 0.2, 1.4], lipLow: [0, 0, 1.9], lipLowS: [-2.2, 0, 1.4], cheek: [-0.6, -0.4, 0] },
  brow: { browIn: [0, 5, 0.3], browMid: [0, 5, 0.4], browOut: [0, 4.6, 0.3], lidTop: [0, 0.9, 0] },
};
/** Bones of the face shifting on one figure: faces of another size shift by as much more or less. */
class Shapes {
  constructor(index, rest, at) {
    this.rest = rest; this.at = at; const size = abs(rest[index.eyeL * 3] - rest[index.eyeR * 3]) / 0.064; this.bones = []; this.lists = {};
    for (const [name, bones] of Object.entries(FACES)) {
      const list = [];
      for (const [bone, d] of Object.entries(bones)) for (const m of [1, -1]) {
        const side = m > 0 ? "L" : "R"; const own = index[bone] !== undefined ? bone : bone.endsWith("S") ? bone.slice(0, -1) + side : bone + side; if (own === bone && m < 0) continue;
        const b = index[own] * 3; if (!this.bones.includes(b)) this.bones.push(b); list.push(b, d[0] * m * 0.001 * size, d[1] * 0.001 * size, d[2] * 0.001 * size);
      }
      this.lists[name] = Float64Array.from(list);
    }
  }

  clear() { const { bones, rest, at } = this; for (let i = 0; i < bones.length; i += 1) { const b = bones[i]; at[b] = rest[b]; at[b + 1] = rest[b + 1]; at[b + 2] = rest[b + 2]; } }

  add(name, k) { if (k > -0.002 && k < 0.002) return; const l = this.lists[name]; const { at } = this; for (let i = 0; i < l.length; i += 4) { const b = l[i]; at[b] += l[i + 1] * k; at[b + 1] += l[i + 2] * k; at[b + 2] += l[i + 3] * k; } }
}

// ─── Small print ───────────────────────────────────────────────────────────

export const SITS = new Set(["sit", "table", "sit_table", "sleep", "recline", "wheelchair", "roll", "drive"]);
/** Heights of what stands on the floor: handle of a suitcase pulled out, knob of a stick. */
const CASE = 1.02; const CANE = 0.92;
const SWIMS = new Set(["swim", "surf", "paddle", "astride", "tumble"]);
const AFLOAT = { cheer: "swim_cheer", wave: "swim_wave", point: "swim_wave" };
/** Things that are held on the left. */
const LEFT = new Set(["shopping", "bag", "towel"]);
/** What is put down beside one when both hands are needed. */
const FLOOR = new Set(["suitcase", "bag", "shopping"]);
const ALIKE = { phone: new Set(["camera", "phone"]), camera: new Set(["camera", "phone"]), drink: new Set(["drink"]) };

/** Value of a list of [second, value] at a time, softly from one to the next. */
function along(keys, x) {
  if (!keys) return 0;
  let i = 0; while (i < keys.length - 1 && keys[i + 1][0] <= x) i += 1;
  const a = keys[i]; const b = keys[i + 1]; return b ? lerp(a[1], b[1], ease((x - a[0]) / (b[0] - a[0]))) : a[1];
}

const O6 = new Float64Array(6);

/** Push a wrist out of the trunk. `width`: { hips: [halfwidth, halfdepth], waist, chest } in metres. */
function clear({ P, G, body, girth }, x, y, z, m, width, aside, room = 0.03) {
  const { index: at } = MOTION; const { J } = body;
  unspin(E3, 0, G, 0, x - P[0], y - P[1], z - P[2]);
  const up = E3[1] / body.trunk; if (up < -0.42 || up > 0.85) return null;
  const hips = width?.hips ?? [body.hipX + 0.075, 0.12 + girth * 0.05]; const waist = width?.waist ?? [body.shoulderX * 0.78 + girth * 0.05, 0.11 + girth * 0.12]; const chest = width?.chest ?? [body.shoulderX * 0.95, 0.13];
  const low = clamp((up + 0.05) / 0.4, 0, 1); const high = (up - 0.4) / 0.4;
  const w = (up < 0.4 ? lerp(hips[0], waist[0], low) : lerp(waist[0], chest[0], high)) + room; const d = (up < 0.4 ? lerp(hips[1], waist[1], low) : lerp(waist[1], chest[1], high)) + room; const zc = J[at.spine * 3 + 2] + 0.03 - J[2]; const u = E3[0] / w; const v = (E3[2] - zc) / d; const far = sqrt(u * u + v * v);
  if (far >= 1) return null;
  const ends = clamp((up + 0.42) / 0.12, 0, 1) * clamp((0.85 - up) / 0.12, 0, 1); let a; let b;
  // On the way from behind to the front: round the side. Else out the shortest way: behind the back straight back, otherwise rather to the front.
  if (aside) { a = m * max(m * u, sqrt(1 - v * v)); b = v; } else if (v < -0.35 && abs(u) < 0.98) { a = u; b = -sqrt(1 - u * u); } else { const V = v + 0.55; const n = hypot(u, V) || 1; const e = u / n; const f = V / n; const k = e * u + f * v; const l = -k + sqrt(max(0, k * k + 1 - far * far)); a = u + e * l; b = v + f * l; }
  spin(E3, 0, G, 0, lerp(u, a, ends) * w, E3[1], lerp(v, b, ends) * d + zc);
  OUT2[0] = P[0] + E3[0]; OUT2[1] = P[2] + E3[2]; return OUT2;
}

/** How deep a place lies in the trunk with `room` round it, metres; 0 outside. */
function sunk({ P, G, body, width }, x, y, z, room) {
  const { J } = body; unspin(E3, 0, G, 0, x - P[0], y - P[1], z - P[2]); const up = E3[1] / body.trunk; if (up < -0.3 || up > 0.8) return 0; const { hips, waist, chest } = width; const low = clamp((up + 0.05) / 0.4, 0, 1); const high = (up - 0.4) / 0.4;
  const w = (up < 0.4 ? lerp(hips[0], waist[0], low) : lerp(waist[0], chest[0], high)) + room; const d = (up < 0.4 ? lerp(hips[1], waist[1], low) : lerp(waist[1], chest[1], high)) + room; const zc = J[MOTION.index.spine * 3 + 2] + 0.03 - J[2]; const far = hypot(E3[0] / w, (E3[2] - zc) / d); return far >= 1 ? 0 : (1 - far) * min(w, d);
}

const A1 = new Float64Array(3); const A2 = new Float64Array(3);
const GOAL = new Float64Array(3); const OUT2 = new Float64Array(2); const SPOT = new Float64Array(3);
const angle = (a) => atan2(sin(a), cos(a));
function headingOf(q, i) { spin(E3, 0, q, i, 0, 0, 1); return atan2(E3[0], E3[2]); }
function set4(o, i, v) { o[i] = v[0]; o[i + 1] = v[1]; o[i + 2] = v[2]; o[i + 3] = v[3]; }
/** o = a * inverse(b) */
function mulInv(o, a, ai, b, bi) { K4[0] = -b[bi]; K4[1] = -b[bi + 1]; K4[2] = -b[bi + 2]; K4[3] = b[bi + 3]; mul(o, 0, a, ai, K4, 0); }
/** a goes toward b by k. */
function mix(a, ai, b, bi, k) {
  const s = a[ai] * b[bi] + a[ai + 1] * b[bi + 1] + a[ai + 2] * b[bi + 2] + a[ai + 3] * b[bi + 3] < 0 ? -k : k;
  for (let c = 0; c < 4; c += 1) a[ai + c] = a[ai + c] * (1 - k) + b[bi + c] * s;
  norm(a, ai);
}
/** The part of a turn that goes about an axis, in radians, left in TW. */
let TW = 0;
function twist(q, i, d) { const s = q[i] * d[0] + q[i + 1] * d[1] + q[i + 2] * d[2]; TW = 2 * atan2(s, q[i + 3]); if (TW > PI) TW -= 2 * PI; if (TW < -PI) TW += 2 * PI; }
function fromAxisHalf(o, d, a) { const s = sin(a / 2); o[0] = d[0] * s; o[1] = d[1] * s; o[2] = d[2] * s; o[3] = cos(a / 2); }

