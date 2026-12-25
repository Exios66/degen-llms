/**
 * How people move. Recorded movement (docs/assets/people/motion.bin, made by scripts/realism/people/clips.py) on the
 * 58 bones of the figures: standing about, walking, talking, sitting, dealing... No drawing code and no three.js in
 * here, so it runs in Node as well.
 *
 *   await loadMotion();
 *   const m = new Mover({ joints, sex: "m" | "f", seed, old, girth });     joints: Float32Array(58 * 3), metres, rest pose
 *   m.update(dt, t, { pose, speed, heading, turn, carry, lookX, lookY, cue, afloat, whoop });
 *   m.q      Float32Array(59 * 4)  turns of the bones against their parents (rest = 0, axes = the figure's axes)
 *   m.root   [x, y, z]             place of the hips bone in the figure's space
 *   m.face   { blink, mouth, smile, brow, eyeX, eyeY }
 *   m.grip   { bone, at, q, thing } | null   where the carried thing hangs, in the space of that bone
 *   m.world(bone, out)             { p: [x, y, z], q: [x, y, z, w] } of any bone in the figure's space
 *   m.event  "deal" | "dice" | "sip" | "shot" | "" for one update as it happens
 *
 * The data used in this project was obtained from mocap.cs.cmu.edu.
 * The database was created with funding from NSF EIA-0196217.
 */

// ─── The file ──────────────────────────────────────────────────────────────

/** Everything in motion.bin once it is here: `names`, `parent`, `ref`, `clips`, `groups`, `hands`. */
export const MOTION = { ready: false };
let loading = null;

export function loadMotion(source = new URL("../../assets/people/motion.bin", import.meta.url)) {
  loading ??= (async () => {
    const packed = source instanceof ArrayBuffer || ArrayBuffer.isView(source) ? source : await (await fetch(source)).arrayBuffer();
    const head = new Uint8Array(packed.buffer ?? packed, packed.byteOffset ?? 0, 2);
    const raw = head[0] === 0x1f && head[1] === 0x8b
      ? await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()
      : packed;
    readMotion(raw);
    return MOTION;
  })();
  return loading;
}

const TURN = Math.PI / 32767 * 2;
const PLACE = 0.0001;

function readMotion(raw) {
  const bytes = new Uint8Array(raw);
  const size = new DataView(raw).getUint32(4, true);
  const head = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + size)));
  Object.assign(MOTION, head);
  let at = 8 + size;
  MOTION.groups = {};
  for (const [name, clip] of Object.entries(head.clips)) {
    // Every number is the zigzag of the step from the last one; low bytes first, then the high ones.
    const wide = clip.bones.length * 3 + (clip.free ? 0 : 3);
    const count = wide * clip.n;
    const data = new Float32Array(count);
    for (let c = 0, i = at; c < wide; c += 1) {
      let v = 0;
      for (let k = 0; k < clip.n; k += 1, i += 1) {
        const z = bytes[i] | (bytes[i + count] << 8);
        v += (z >> 1) ^ -(z & 1);
        data[k * wide + c] = v * (c < clip.bones.length * 3 ? TURN : PLACE);
      }
    }
    at += count * 2;
    Object.assign(clip, { name, data, wide });
    (MOTION.groups[clip.group] ??= []).push(clip);
  }
  const { names, parent, ref } = MOTION;
  MOTION.index = Object.fromEntries(names.map((n, i) => [n, i]));
  MOTION.refBody = new Frame(Float64Array.from(ref.flat()), names, parent);
  MOTION.ready = true;
}

// ─── Turns and places in flat arrays ───────────────────────────────────────

const { sin, cos, sqrt, abs, min, max, PI, atan2, hypot, exp, floor, acos, sign } = Math;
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
        const f1 = new Float64Array(4); const f2 = new Float64Array(4);
        fromAxes(f1, 0, u[0], u[1], u[2], ...h); fromAxes(f2, 0, v[0], v[1], v[2], ...h);
        // The bend axis as the first bone carries it.
        const z = new Float64Array(3); spin(z, 0, f1, 0, 0, 0, 1);
        return { a: at[a + s], b: at[b + s], c: at[c + s], l1: u[3], l2: v[3], f1, f2, h: z, d1: u, d2: v };
      };
      return { leg: set("thigh", "shin", "foot", true), arm: set("arm", "fore", "hand", false) };
    });
    this.leg = this.limb[0].leg.l1 + this.limb[0].leg.l2;
    this.arm = this.limb[0].arm.l1 + this.limb[0].arm.l2;
    this.hipsY = y("hips"); this.thighY = y("thighL"); this.ankleY = y("footL");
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

/** Bend two bones so that the end of the second lies at (x, y, z). G, P: turns and places of the bones in the world. */
const E3 = new Float64Array(3); const Q4 = new Float64Array(4);
function bend(limb, G, P, x, y, z) {
  const { a, b, c, l1, l2, f1, f2, h } = limb;
  const px = P[a * 3]; const py = P[a * 3 + 1]; const pz = P[a * 3 + 2];
  let dx = x - px; let dy = y - py; let dz = z - pz; const far = sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
  dx /= far; dy /= far; dz /= far;
  const L = clamp(far, abs(l1 - l2) + 0.03, (l1 + l2) * 0.9995);
  spin(E3, 0, G, a * 4, h[0], h[1], h[2]);
  // The joint lies along d x (axis of the bend).
  let ex = dy * E3[2] - dz * E3[1]; let ey = dz * E3[0] - dx * E3[2]; let ez = dx * E3[1] - dy * E3[0];
  let n = sqrt(ex * ex + ey * ey + ez * ez) || 1; ex /= n; ey /= n; ez /= n;
  const k = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1); const s = sqrt(1 - k * k);
  const ax = dx * k + ex * s; const ay = dy * k + ey * s; const az = dz * k + ez * s;
  let bx = dx * L - ax * l1; let by = dy * L - ay * l1; let bz = dz * L - az * l1; n = 1 / (sqrt(bx * bx + by * by + bz * bz) || 1); bx *= n; by *= n; bz *= n;
  const hx = ey * dz - ez * dy; const hy = ez * dx - ex * dz; const hz = ex * dy - ey * dx;
  fromAxes(Q4, 0, ax, ay, az, hx, hy, hz); Q4[4] = 0;
  mulConj(G, a * 4, Q4, f1); fromAxes(Q4, 0, bx, by, bz, hx, hy, hz); mulConj(G, b * 4, Q4, f2);
  P[b * 3] = px + ax * l1; P[b * 3 + 1] = py + ay * l1; P[b * 3 + 2] = pz + az * l1;
  P[c * 3] = P[b * 3] + bx * l2; P[c * 3 + 1] = P[b * 3 + 1] + by * l2; P[c * 3 + 2] = P[b * 3 + 2] + bz * l2;
}
/** o = a * inverse(b) */
const C4 = new Float64Array(4);
function mulConj(o, oi, a, b) { C4[0] = -b[0]; C4[1] = -b[1]; C4[2] = -b[2]; C4[3] = b[3]; mul(o, oi, a, 0, C4, 0); }

// ─── Reading a clip ────────────────────────────────────────────────────────

/** Turns (as quaternions, by bone) and the place of the hips at `time` seconds. Curves run through the keys. */
function sample(clip, time, q, root) {
  const { n, dur, loop, bones, data, wide } = clip;
  let x = loop ? (((time / dur) % 1) + 1) % 1 * n : clamp(time / dur, 0, 1) * (n - 1);
  let i1 = floor(x); if (!loop && i1 > n - 2) i1 = max(0, n - 2);
  const f = x - i1; const wrap = loop ? (i) => ((i % n) + n) % n : (i) => clamp(i, 0, n - 1);
  if (loop) i1 = wrap(i1);
  const a = wrap(i1 - 1) * wide; const b = i1 * wide; const c = wrap(i1 + 1) * wide; const d = wrap(i1 + 2) * wide;
  const f2 = f * f; const f3 = f2 * f;
  const wa = -0.5 * f3 + f2 - 0.5 * f; const wb = 1.5 * f3 - 2.5 * f2 + 1; const wc = -1.5 * f3 + 2 * f2 + 0.5 * f; const wd = 0.5 * f3 - 0.5 * f2;
  const at = (k) => data[a + k] * wa + data[b + k] * wb + data[c + k] * wc + data[d + k] * wd;
  let k = 0;
  for (const bone of bones) { fromVector(q, bone * 4, at(k), at(k + 1), at(k + 2)); k += 3; }
  if (root && !clip.free) { root[0] = at(k); root[1] = at(k + 1); root[2] = at(k + 2); }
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
const SAME = { serve: "tray", slot: "play_slot", dice: "dice", ready: "guard", reach: "point", hold: "idle", drive: "sit" };
const BLINK = 0.16;
const NOTHING = {};

export class Mover {
  constructor({ joints, sex = "m", seed = 0, old = false, girth = 0, width = null }) {
    const { names, parent } = MOTION;
    this.names = names; this.parent = parent; this.count = names.length;
    this.body = new Frame(Float64Array.from(joints.length > names.length * 3 ? joints.slice(0, names.length * 3) : joints), names, parent);
    this.sex = sex; this.seed = abs(Math.trunc(seed)) % 1000003; this.old = old; this.girth = girth; this.width = width;
    const n = this.count;
    this.q = new Float32Array((n + 1) * 4); for (let i = 0; i <= n; i += 1) this.q[i * 4 + 3] = 1;
    this.root = [0, this.body.hipsY, 0];
    this.face = { blink: 0, mouth: 0, smile: 0, brow: 0, eyeX: 0, eyeY: 0 };
    this.grip = null; this.event = "";
    this.seat = null; this.rail = null;
    this.S = new Float64Array(n * 4); // the clip as it is
    this.L = new Float64Array(n * 4); // what the figure does
    for (let i = 0; i < n; i += 1) this.S[i * 4 + 3] = this.L[i * 4 + 3] = 1;
    this.G = new Float64Array(n * 4); this.P = new Float64Array(n * 3);
    this.RG = new Float64Array(n * 4); this.RP = new Float64Array(n * 3);
    this.sr = new Float64Array(3); this.lr = new Float64Array(3);
    // What is left of the last movement while the new one takes over: turns as vectors, and how fast they move.
    this.gap = new Float64Array(n * 3); this.gapV = new Float64Array(n * 3); this.was = new Float64Array(n * 3 + 3); this.pace = 10;
    this.rootGap = new Float64Array(3); this.rootV = new Float64Array(3); this.fading = false;
    this.last = new Float64Array(n * 4); this.lastRoot = new Float64Array(3); this.lastDt = 0;
    this.feet = SIDES.map(() => ({ x: 0, y: 0, z: 0, yaw: 0, step: -1, lift: 0, held: [0, 0, 0, 0], rot: new Float64Array(3), up: 0, tx: 0, ty: 0, tz: 0, off: [0, 0, 0] }));
    this.hands = SIDES.map(() => ({ off: new Float64Array(3), was: new Float64Array(3), gap: new Float64Array(3), pose: new Float64Array(20), init: false }));
    this.headX = new Follow(5); this.headY = new Follow(5); this.eyeX = 0; this.eyeY = 0; this.tail = [new Follow(6), new Follow(6)];
    this.clip = null; this.over = null; this.overIn = 0; this.time = 0; this.age = 0; this.phase = chance(this.seed, 5); this.wanted = null; this.turned = 0; this.puff = 0; this.nextBlink = 1 + chance(this.seed, 9) * 3; this.blinkAt = -1; this.heading = null;
    this.kept = MOTION.kept; this.cycle = 0;
    this.scale = this.body.leg / MOTION.refBody.leg;
  }

  /** The clips somebody like this has for a pose. */
  choices(pose) {
    const { groups } = MOTION; const all = groups[pose] ?? groups[SAME[pose]] ?? groups.idle;
    const mine = all.filter((c) => !c.sex || c.sex === this.sex);
    return mine.length ? mine : all;
  }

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
    dt = min(dt, 0.1);
    this.event = "";
    const moving = speed > 0.05 && !wheelchair;
    this._choose(dt, t, wheelchair ? "wheelchair" : afloat?.tread && !SWIMS.has(pose) ? (AFLOAT[pose] ?? "swim") : pose, moving ? speed : 0);
    const { clip } = this;
    // 1. the recording
    this.S.set(MOTION.rest);
    if (clip.legs === "walk") this._walk(speed, dt); else { sample(clip, this.time, this.S, this.sr); }
    this._carry(dt, t, carry, pose, moving);
    this._blend(dt);
    // 2. what every living body adds
    this._alive(dt, t, { pose, moving, speed, lookX, lookY, turn, cue, afloat, whoop });
    // 3. on this figure's own bones: feet on the floor, hands where they belong
    this._stand(dt, heading, moving, cue);
    this._reach(dt, t, moving);
    this._finish(dt, t);
    this._face(dt, t, pose, afloat);
    this.age += dt;
  }

  // ─── What to do ──────────────────────────────────────────────────────────

  _choose(dt, t, pose, speed) {
    const last = this.wanted; const before = this.time; let { clip } = this;
    if (speed > 0) {
      if (clip?.legs !== "walk") { this._gait(speed); this._switch(this.gait[0], 0, 12); this.phase = this._startPhase(); }
      this.wanted = "walk";
      return;
    }
    const seated = SITS.has(pose); const sat = SITS.has(last);
    if (last !== pose) {
      this.wanted = pose; this.cycle = 0; this.next = null;
      let to = this._pick(pose);
      if (last && seated !== sat && clip?.legs !== "walk" && MOTION.groups.sitdown) {
        const by = this._pick(seated ? "sitdown" : "standup");
        this.next = to; to = by;
      }
      const start = this.age === 0 && to.loop ? chance(this.seed, 3) * to.dur : 0;
      this._switch(to, start, to.pace ?? (clip?.legs === "walk" ? 8 : 9));
      return;
    }
    this.time += dt * (this.old ? 0.86 : 1) * (clip.loop ? 0.94 + chance(this.seed, 2) * 0.12 : 1);
    clip = this.clip;
    for (const [when, what] of clip.events ?? []) if (this.time % clip.dur >= when && (before % clip.dur < when || this.time % clip.dur < before % clip.dur)) this.event = what;
    if (this.time >= clip.dur) {
      if (this.next) { const to = this.next; this.next = null; this._switch(to, 0, 7); return; }
      if (!clip.loop) { this._switch(this._pick(pose, this.cycle += 1), 0, 7); return; }
      // Once round: stay, or do something else of the same kind.
      this.time -= clip.dur;
      const { length } = this.choices(pose);
      if (length > 1 && clip.change && chance(this.seed, floor(t), 4) < clip.change) { this.cycle += 1 + floor(chance(this.seed, floor(t), 6) * (length - 1)); const to = this._pick(pose, this.cycle); if (to !== clip) this._switch(to, to.loop ? chance(this.seed, floor(t), 8) * to.dur : 0, 5); }
    }
  }

  /** The two walks this speed lies between, and how much of the second. */
  _gait(speed) {
    const v = speed / this.scale; const list = this.walks ??= this._walks();
    let i = 0; while (i < list.length - 2 && list[i + 1].speed < v) i += 1;
    const a = list[i]; const b = list[i + 1];
    // Walking and running do not mix: over at once, in the middle between the two.
    let w = clamp((v - a.speed) / (b.speed - a.speed), 0, 1); if (a.run !== b.run) w = w > 0.45 ? 1 : 0;
    this.gait = [a, b, w];
  }

  _walks() {
    const all = (g) => (MOTION.groups[g] ?? []).filter((c) => !c.sex || c.sex === this.sex).sort((x, y) => x.speed - y.speed);
    const mine = all(this.old ? "walk_old" : "walk"); const pick = [];
    // Of walks of nearly the same pace everybody has one of their own.
    for (let i = 0; i < mine.length;) { let j = i; while (j < mine.length && mine[j].speed < mine[i].speed * 1.12) j += 1; pick.push(mine[i + floor(chance(this.seed, 23, i) * (j - i))]); i = j; }
    return [...pick, ...all("run")];
  }

  /** The moment of the walk that is most like the way the feet stand now: off on the foot that carries least. */
  _startPhase() { return this.feet[0].z > this.feet[1].z ? 0.12 : 0.62; }

  _walk(speed, dt) {
    this._gait(speed);
    const [a, b, w] = this.gait; const v = speed / this.scale;
    const la = a.speed * a.dur; const lb = b.speed * b.dur;
    let long = lerp(la, lb, w);
    const top = lerp(a.speed, b.speed, w);
    // Slower than the slowest: shorter steps, and slower ones. Faster than the fastest: longer ones, and quicker.
    this.stretch = v < top ? max(0.45, (v / top) ** 0.55) : min(1.32, (v / top) ** 0.6);
    long *= this.stretch;
    this.phase = (this.phase + (dt * v) / long) % 1;
    const main = w > 0.5 ? b : a; this.clip = main; this.time = this.phase * main.dur;
    sample(main, this.time, this.S, this.sr);
    const k = w > 0.5 ? 1 - w : w;
    if (k > 0.01) {
      const other = w > 0.5 ? a : b; const T = this.T ??= new Float64Array(this.count * 4); const tr = this.tr ??= new Float64Array(3);
      T.set(MOTION.rest); sample(other, this.phase * other.dur, T, tr);
      for (const i of this.kept) mix(this.S, i * 4, T, i * 4, k);
      for (let c = 0; c < 3; c += 1) this.sr[c] = lerp(this.sr[c], tr[c], k);
    }
    this.puff = max(this.puff, clamp((speed - 2.6) / 3, 0, 1));
  }

  /** Something in hand: the arm that has it does what it must, the rest of the body goes on. */
  _carry(dt, t, carry, pose, moving) {
    const { clip } = this;
    this.thing = clip.thing ? (carry && ALIKE[clip.thing]?.has(carry) ? carry : clip.thing) : carry;
    let hold = null;
    if (carry && !(clip.busy && !moving)) hold = MOTION.clips[(moving && MOTION.clips[`hold_${carry}_walk`]) ? `hold_${carry}_walk` : SITS.has(pose) && MOTION.clips[`hold_${carry}_sit`] ? `hold_${carry}_sit` : `hold_${carry}`] ?? null;
    if (hold !== this.over) { if (this.age > 0) { this.fading = true; this.fresh = true; this.pace = min(this.pace, 9); } this.over = hold; this.overAt = hold?.loop ? chance(this.seed, 31) * hold.dur : 0; }
    if (hold) { this.overAt += dt; sample(hold, this.overAt, this.S, null); for (const [when, what] of hold.events ?? []) if (this.overAt % hold.dur >= when && (this.overAt - dt) % hold.dur < when) this.event = what; }
    this.pins = hold?.pins ? { ...clip.pins, ...hold.pins } : clip.pins;
    this.hands[0].want = this._fingers(hold?.fingers?.L ? hold : clip, hold?.fingers?.L ? this.overAt : this.time, "L");
    this.hands[1].want = this._fingers(hold?.fingers?.R ? hold : clip, hold?.fingers?.R ? this.overAt : this.time, "R");
  }

  _fingers(clip, time, side) {
    const keys = clip.fingers?.[side]; if (!keys) return MOTION.hands.rest;
    if (typeof keys === "string") return MOTION.hands[keys] ?? MOTION.hands.rest;
    const x = clip.loop ? time % clip.dur : time; let name = keys[keys.length - 1][1];
    if (x >= keys[0][0]) for (const [when, what] of keys) if (x >= when) name = what;
    return MOTION.hands[name] ?? MOTION.hands.rest;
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
    add(L, at.spine * 4, drift(t, seed) * 0.008 * sway, 0, drift(t * 0.8, seed + 2) * 0.008 * sway);
    if (this.old) { const k = moving ? 0.8 : 1; add(L, at.spine * 4, 0.1 * k, 0, 0); add(L, at.chest * 4, 0.12 * k, 0, 0); add(L, at.neck * 4, -0.06, 0, 0); add(L, at.head * 4, -0.12, 0, 0); }
    // Where they look: the eyes first, then the head, then a little of the back.
    const free = moving ? 0.55 : clip.look ?? 0.7;
    const cyc = 2.1 + chance(seed, 51) * 1.7; const n = floor((t + seed % 17) / cyc); const eyes = floor((t + seed % 13) / 0.93);
    let hx = 0; let hy = 0; let ex = (chance(seed, eyes, 52) - 0.5) * 0.34; let ey = (chance(seed, eyes, 53) - 0.55) * 0.14;
    if (chance(seed, eyes, 54) < 0.55) { ex *= 0.25; ey *= 0.25; }
    if (lookX !== null) { hx = lookX; hy = lookY ?? 0; ex *= 0.35; ey *= 0.35; }
    else {
      if (chance(seed, n, 55) < 0.45) { hx = (chance(seed, n, 56) - 0.5) * 1.1 * free; hy = (chance(seed, n, 57) - 0.55) * 0.24 * free; }
      hx += clamp(turn, -1.2, 1.2) * 0.6;
    }
    // What the recording's own head does counts too: nobody looks over his shoulder further than a neck goes.
    const X = this.headX.to(clamp(hx, -1.25, 1.25), dt, lookX === null ? 4.2 : 6.5); const Y = this.headY.to(clamp(hy, -0.7, 0.6), dt, lookX === null ? 4.2 : 6.5);
    add(L, at.top * 4, Y * 0.06, X * 0.16, 0); add(L, at.neck * 4, Y * 0.36, X * 0.34, 0); add(L, at.head * 4, Y * 0.52, X * 0.44, 0);
    const gx = clamp(hx - X, -0.5, 0.5) * 0.9 + ex; const gy = clamp(hy - Y, -0.3, 0.3) * 0.9 + ey;
    // Eyes jump, they do not glide.
    const snap = 1 - exp(-dt * 38); this.eyeX += (clamp(gx, -0.55, 0.55) - this.eyeX) * snap; this.eyeY += (clamp(gy, -0.3, 0.3) - this.eyeY) * snap;
    if (abs(gx - this.eyeX) > 0.25 && this.blinkAt < 0 && chance(seed, floor(t * 7), 58) < 0.3) this.blinkAt = 0;
    if (afloat) this._afloat(dt, t, afloat);
    if (whoop) {
      const k = wave(t * 5.3) * 0.6 + wave(t * 8.7 + 1) * 0.4;
      add(L, at.spine * 4, -0.12, 0, k * 0.05); add(L, at.top * 4, -0.12, k * 0.05, 0);
    }
    if (cue && pose === "surf") { const { crouch = 0.35, lean = 0 } = cue; this.lr[1] -= (crouch - 0.35) * 0.32; add(L, at.spine * 4, (crouch - 0.35) * 0.45 - lean * 0.1, 0, 0); add(L, at.chest * 4, 0, 0, lean * 0.12); }
    if (moving && speed > 0) add(L, at.hips * 4, clamp(turn, -1, 1) * 0, 0, -clamp(turn, -1, 1) * min(0.14, speed * 0.03));
  }

  /** The sea's say in it: lifted chin before a wave, a jump over it, a duck under it, cold feet at the edge. */
  _afloat(dt, t, { chin = 0, jump = 0, duck = 0, step = 0 }) {
    const { L } = this; const { index: at } = MOTION;
    if (chin) { add(L, at.neck * 4, -0.22 * chin, 0, 0); add(L, at.head * 4, -0.12 * chin, 0, 0); add(L, at.chest * 4, -0.08 * chin, 0, 0); }
    if (duck > 0.01) { add(L, at.spine * 4, 0.3 * duck, 0, 0); add(L, at.chest * 4, 0.25 * duck, 0, 0); add(L, at.neck * 4, 0.25 * duck, 0, 0); add(L, at.head * 4, 0.2 * duck, 0, 0); }
    if (jump > 0.01) this.reachUp = jump;
    else this.reachUp = 0;
    this.toes = step;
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

  _stand(dt, heading, moving, cue) {
    const { body, clip, G, P, RG, RP, L, S, scale: k } = this; const ref = MOTION.refBody; const { index: at } = MOTION;
    this._fk(ref, S, this.sr, RG, RP);
    // The hips: as high as these legs are long, or as high as the seat is.
    const r = this.root; r[0] = this.lr[0] * k; r[2] = this.lr[2] * k;
    r[1] = body.hipsY + (this.lr[1] - ref.hipsY) * k;
    let seat = 0;
    if (clip.seat !== undefined && clip.legs === "seat") {
      const want = this.seat ?? clip.at ?? SEAT;
      // From the seat to the joint of the hip a grown-up measures about ten centimetres.
      seat = want + 0.098 * k * (1 + this.girth * 0.6) - (body.thighY + (clip.seat - ref.thighY) * k);
    }
    this.lift = this.lift === undefined || this.age === 0 ? seat : lerp(this.lift, seat, 1 - exp(-dt * 8));
    r[1] += this.lift;
    this._fk(body, L, r, G, P);
    const spun = heading === null || this.heading === null ? 0 : atan2(sin(heading - this.heading), cos(heading - this.heading)); this.heading = heading;
    const stand = clip.legs === "stand"; const changed = this.legsWere !== undefined && (this.clip !== this.clipWas) && !(clip.legs === "walk" && this.clipWas?.legs === "walk"); this.clipWas = clip;
    const swim = clip.legs === "free";
    for (let s = 0; s < 2; s += 1) {
      const foot = this.feet[s]; const { leg } = body.limb[s]; const f = leg.c; const m = s ? -1 : 1;
      // Where the recording has this foot, on this figure.
      let tx = (RP[f * 3] - this.sr[0]) * k + this.sr[0] * k + m * (body.ankleX - ref.ankleX * k);
      let tz = RP[f * 3 + 2] * k; let ty = body.J[f * 3 + 1] + (RP[f * 3 + 1] - ref.J[f * 3 + 1]) * k;
      if (clip.legs === "walk") { const st = this.stretch ?? 1; tz *= st; ty = body.J[f * 3 + 1] + (ty - body.J[f * 3 + 1]) * lerp(1, st, 0.7); }
      if (clip.legs === "seat") {
        // A higher seat needs a rest for the feet, a lower one has them further out.
        const drop = this.lift; if (this.rail !== null) { ty += this.rail; tz -= 0.1; } else if (drop > 0.12) ty += drop * 0.75; else if (drop < -0.03) tz -= drop * 0.8;
      }
      const yaw = headingOf(RG, f * 4);
      if (this.legsWere === undefined) foot.x = foot.z = foot.yaw = 0;
      else if (stand && !swim) {
        // A foot stays where it stands when the body turns above it or takes another stance; then it steps.
        if (changed) { foot.x = foot.tx - tx; foot.z = foot.tz - tz; foot.yaw = angle(foot.tyaw - yaw); foot.up = foot.ty - ty; foot.step = -1; foot.wait = foot.up > 0.03 ? 0 : 0.06; }
        else if (spun) {
          const c = cos(-spun); const n = sin(-spun); const x = tx + foot.x; const z = tz + foot.z;
          foot.x = x * c + z * n - tx; foot.z = -x * n + z * c - tz; foot.yaw = angle(foot.yaw - spun);
        }
      } else if (changed) { foot.off[0] = foot.tx - tx; foot.off[1] = foot.ty - ty; foot.off[2] = foot.tz - tz; foot.x = foot.z = foot.yaw = foot.up = 0; foot.step = -1; }
      foot.goal = [tx, ty, tz, yaw];
    }
    if (stand) this._steps(dt, abs(spun) > 0.004); 
    // With both feet still elsewhere the weight stays over them.
    if (stand) { r[0] += (this.feet[0].x + this.feet[1].x) * 0.35; r[2] += (this.feet[0].z + this.feet[1].z) * 0.35; }
    let sink = 0;
    for (let s = 0; s < 2; s += 1) {
      const foot = this.feet[s]; const { leg } = body.limb[s]; const e = exp(-dt * 13); const m = s ? -1 : 1;
      foot.up *= exp(-dt * 16); for (let c = 0; c < 3; c += 1) foot.off[c] *= e;
      let [x, y, z, yaw] = foot.goal;
      x += foot.x + foot.off[0]; y += foot.lift + max(foot.up, -0.02) + foot.off[1]; z += foot.z + foot.off[2]; yaw += foot.yaw;
      if (this.toes && !moving) { const up = max(0, m * wave(this.age * 6.4)) * this.toes; y += up * 0.12; }
      if (clip.legs !== "free") y = max(y, body.J[leg.c * 3 + 1] - 0.004 + (this.rail && clip.legs === "seat" ? this.rail : 0));
      foot.tx = x; foot.ty = y; foot.tz = z; foot.tyaw = yaw;
      if (clip.legs !== "seat" && clip.legs !== "free") {
        const hx = P[leg.a * 3] + (stand ? r[0] - P[0] : 0) - x; const hz = P[leg.a * 3 + 2] + (stand ? r[2] - P[2] : 0) - z; const long = (leg.l1 + leg.l2) * 0.9992;
        sink = max(sink, P[leg.a * 3 + 1] - y - sqrt(max(0.05, long * long - hx * hx - hz * hz)));
      }
    }
    // A long step or a wide stance brings the hips down, softly.
    this.sink = this.age === 0 ? sink : max(sink, (this.sink ?? 0) * exp(-dt * 9)); r[1] -= this.sink;
    this._fk(body, L, r, G, P);
    for (let s = 0; s < 2; s += 1) {
      const foot = this.feet[s]; const { leg } = body.limb[s]; const f = leg.c * 4;
      // The sole as in the recording, turned the way this foot stands.
      fromVector(V4, 0, 0, foot.yaw, 0); mul(Q4, 0, V4, 0, RG, f);
      if (changed || this.legsWere === undefined) { if (this.legsWere !== undefined) { mulInv(V4, foot.held, 0, Q4, 0); toVector(foot.rot, 0, V4, 0); } } else for (let c = 0; c < 3; c += 1) foot.rot[c] *= exp(-dt * 13);
      fromVector(V4, 0, foot.rot[0] + (foot.step >= 0 ? sin(foot.step * PI) * 0.16 : 0), foot.rot[1], foot.rot[2]); mul(Q4, 0, V4, 0, Q4, 0);
      const h = Q4.slice(0, 4); foot.held = h;
      bend(leg, G, P, foot.tx, foot.ty, foot.tz);
      for (let c = 0; c < 4; c += 1) G[f + c] = h[c];
      const p = this.parent[leg.a] * 4;
      rel(L, leg.a * 4, G, p, G, leg.a * 4); rel(L, leg.b * 4, G, leg.a * 4, G, leg.b * 4); rel(L, f, G, leg.b * 4, G, f);
    }
    this.legsWere = clip.legs;
  }

  /** One foot after the other to where it should be. */
  _steps(dt, turning) {
    const [a, b] = this.feet; const far = (f) => hypot(f.x, f.z) + abs(f.yaw) * 0.22;
    for (const f of this.feet) {
      if (f.wait > 0) f.wait -= dt;
      if (f.step < 0) { f.lift *= exp(-dt * 20); continue; }
      const was = ease(f.step); f.step = min(1, f.step + dt / f.time); const now = ease(f.step); const k = was >= 1 ? 0 : (1 - now) / (1 - was);
      f.x *= k; f.z *= k; f.yaw *= k; f.lift = sin(f.step * PI) * f.high;
      if (f.step >= 1) { f.step = -1; f.x = f.z = f.yaw = f.lift = 0; }
    }
    const [one, two] = far(a) >= far(b) ? [a, b] : [b, a];
    if (one.step < 0 && !(two.step >= 0 && two.step < 0.72) && !(one.wait > 0)) {
      const d = far(one); const enough = turning ? 0.075 : 0.022;
      if (d > enough) { one.step = 0; one.time = clamp(0.24 + d * 0.35, 0.26, 0.42) * (turning ? 0.8 : 1) * (this.old ? 1.25 : 1); one.high = clamp(0.018 + d * 0.14, 0.02, 0.065); }
      else if (d > 0) { const k = exp(-dt * 0.8); one.x *= k; one.z *= k; one.yaw *= k; }
    }
  }

  // ─── Hands ───────────────────────────────────────────────────────────────

  _reach(dt, t, moving) {
    const { body, G, P, RG, RP, L, scale: k } = this; const ref = MOTION.refBody; const { index: at } = MOTION; const reachK = body.arm / ref.arm;
    const changed = this.pinsWere !== this.pins; this.pinsWere = this.pins;
    for (let s = 0; s < 2; s += 1) {
      const { arm } = body.limb[s]; const h = arm.c; const hand = this.hands[s]; const m = s ? -1 : 1; const pin = this.pins?.[SIDES[s]];
      let gx = P[h * 3]; let gy = P[h * 3 + 1]; let gz = P[h * 3 + 2]; let use = false;
      const x0 = gx; const y0 = gy; const z0 = gz;
      if (pin) {
        // The wrist where the recording has it, seen from the part of the body it belongs to.
        const name = typeof pin === "string" ? pin : pin[0];
        const to = PIN[name](this, body, ref, at, k, reachK);
        unspin(E3, 0, RG, to.bone * 4, RP[h * 3] - to.rx, RP[h * 3 + 1] - to.ry, RP[h * 3 + 2] - to.rz);
        spin(E3, 0, G, to.bone * 4, E3[0] * to.kx, E3[1] * to.ky, E3[2] * to.kz + (to.front ?? 0));
        gx = to.x + E3[0]; gy = to.y + E3[1]; gz = to.z + E3[2]; use = true;
      }
      const spot = this._thing(s, moving, t); if (spot) { [gx, gy, gz] = spot; use = true; }
      if (this.reachUp > 0.01) { const u = this.reachUp; gx = lerp(gx, P[at.top * 3] + m * 0.42 * reachK, u); gy = lerp(gy, P[at.top * 3 + 1] + 0.62 * reachK, u); gz = lerp(gz, P[at.top * 3 + 2] + 0.16, u); use = true; }
      // Not through the body: round it, by its own width.
      const w = this.width; if (w || this.girth > 0) { const g = clear(this, gx, gy, gz, m, w); if (g) { gx = g[0]; gz = g[1]; use = true; } }
      let cx = gx - x0; let cy = gy - y0; let cz = gz - z0;
      if (changed && this.age > 0) { hand.gap[0] = hand.was[0] - cx; hand.gap[1] = hand.was[1] - cy; hand.gap[2] = hand.was[2] - cz; }
      const e = exp(-dt * 9); for (let c = 0; c < 3; c += 1) hand.gap[c] *= e;
      cx += hand.gap[0]; cy += hand.gap[1]; cz += hand.gap[2]; hand.was[0] = cx; hand.was[1] = cy; hand.was[2] = cz;
      if (use || abs(hand.gap[0]) + abs(hand.gap[1]) + abs(hand.gap[2]) > 0.002) {
        const keep = G.slice(h * 4, h * 4 + 4);
        bend(arm, G, P, x0 + cx, y0 + cy, z0 + cz);
        for (let c = 0; c < 4; c += 1) G[h * 4 + c] = keep[c];
        const p = this.parent[arm.a] * 4;
        rel(L, arm.a * 4, G, p, G, arm.a * 4); rel(L, arm.b * 4, G, arm.a * 4, G, arm.b * 4); rel(L, h * 4, G, arm.b * 4, G, h * 4);
      }
    }
  }

  /** Where the hand has to be for things that stand on the floor. */
  _thing(s, moving, t) {
    if (s !== 1 || this.over === null) return null;
    const { body } = this; const x = -(body.shoulderX + 0.09);
    if (this.over.name === "hold_suitcase") return [x - 0.03, 0.92 * this.body.hipsY / 0.93, 0.02];
    if (this.over.name === "hold_suitcase_walk") return [x + 0.05, 0.74 * this.body.hipsY / 0.93, -0.3 + this.P[2]];
    if (this.over.name === "hold_cane" || this.over.name === "hold_cane_walk") {
      const p = this.phase * 2 * PI; const go = moving ? sin(p) : 0; return [x - 0.02, 0.88 + (moving ? max(0, cos(p)) * 0.03 : 0), 0.17 + go * 0.15 + this.P[2]];
    }
    return null;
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
      // Fingers close the way their joints go; they are never quite still.
      const hand = this.hands[s]; const want = hand.want ?? MOTION.hands.rest; const k = hand.init ? 1 - exp(-dt * 13) : 1; hand.init = true;
      for (let i = 0; i < 20; i += 1) hand.pose[i] += (want[i] - hand.pose[i]) * k;
      for (let f = 0; f < 5; f += 1) {
        const own = (chance(this.seed, f, 60 + s) - 0.5) * 0.12 + drift(t * 0.9, this.seed + f * 1.7 + s * 5) * 0.05;
        for (let j = 0; j < 3; j += 1) {
          const { bone, curl, spread } = body.finger[s][f][j]; const c = hand.pose[f * 4 + j] + own * (f ? 1 : 0.4); const o = j === 0 ? hand.pose[f * 4 + 3] * (s ? -1 : 1) : 0;
          fromVector(L, bone * 4, curl[0] * c + spread[0] * o, curl[1] * c + spread[1] * o, curl[2] * c + spread[2] * o);
        }
      }
    }
    fromVector(L, at.eyeL * 4, this.eyeY, this.eyeX, 0); fromVector(L, at.eyeR * 4, this.eyeY, this.eyeX, 0);
    for (let i = 0; i < count * 4; i += 1) q[i] = L[i];
    // Long hair hangs down whatever the head does, and comes after it.
    const G = this.G; const h = at.head * 4; spin(E3, 0, G, h, 0, 1, 0);
    unspin(E3, 0, G, h, 0, -1, 0); const px = atan2(E3[2], -E3[1]); const pz = atan2(E3[0], -E3[1]);
    fromVector(V4, 0, clamp(this.tail[0].to(-px, dt), -0.7, 0.5) * 0.8, 0, clamp(this.tail[1].to(pz, dt), -0.5, 0.5) * 0.8);
    for (let c = 0; c < 4; c += 1) q[count * 4 + c] = V4[c];
    this._grip();
  }

  _grip() {
    const { thing } = this; if (!thing) { this.grip = null; return; }
    const { index: at } = MOTION; const s = LEFT.has(thing) ? 0 : 1; const bone = at["hand" + SIDES[s]]; const { arm } = this.body.limb[s]; const { G } = this;
    const g = this.grip ??= { bone, at: [0, 0, 0], q: [0, 0, 0, 1], thing }; g.bone = bone; g.thing = thing; g.hand = SIDES[s];
    // The middle of the closed hand: out along it and under it.
    const f = this.body.finger[s][2][0]; const k = this.body.knuckle; const back = f.spread; const m = s ? -1 : 1; const d = this.palm ??= [];
    d[s] ??= (() => { const J = this.body.J; const b = at["middle1" + SIDES[s]] * 3; return [0, 1, 2].map((c) => (J[b + c] - J[bone * 3 + c]) * 0.92 - back[c] * m * 0.032 * (k / 0.1)); })();
    g.at[0] = d[s][0]; g.at[1] = d[s][1]; g.at[2] = d[s][2];
    // Upright in the world, but for the tip of a glass at the mouth.
    const tip = thing === "drink" ? this._tip() : 0;
    const yaw = headingOf(G, bone * 4, s); fromVector(Q4, 0, tip, 0, 0); fromVector(V4, 0, 0, clamp(yaw, -1, 1) * 0, 0); mul(Q4, 0, V4, 0, Q4, 0);
    rel(g.q, 0, G, bone * 4, Q4, 0); if (arm) norm(g.q, 0);
  }

  /** How far a glass is tipped: with the hand up at the mouth. */
  _tip() {
    const { P } = this; const { index: at } = MOTION; const h = at.handR * 3; const e = at.head * 3;
    return -0.95 * ease(1 - (P[e + 1] - P[h + 1] + 0.03) / 0.16) * ease(1.6 - hypot(P[e] - P[h], P[e + 2] - P[h + 2]) / 0.2);
  }

  world(bone, out = { p: [0, 0, 0], q: [0, 0, 0, 1] }) {
    const { q, body, parent } = this; const { off } = body;
    if (bone === 0) { for (let c = 0; c < 4; c += 1) out.q[c] = q[c]; for (let c = 0; c < 3; c += 1) out.p[c] = this.root[c]; return out; }
    const p = bone >= this.count ? MOTION.index.head : parent[bone]; this.world(p, out);
    if (bone < this.count) { spin(E3, 0, out.q, 0, off[bone * 3], off[bone * 3 + 1], off[bone * 3 + 2]); for (let c = 0; c < 3; c += 1) out.p[c] += E3[c]; }
    mul(out.q, 0, out.q, 0, q, bone * 4);
    return out;
  }

  // ─── Face ────────────────────────────────────────────────────────────────

  _face(dt, t, pose, afloat) {
    const { face, seed, clip } = this; const mood = clip.face ?? NOTHING;
    if (this.blinkAt >= 0) { this.blinkAt += dt; if (this.blinkAt > BLINK) { this.blinkAt = -1; this.nextBlink = chance(seed, floor(t * 3), 71) < 0.14 ? 0.12 : 1.6 + chance(seed, floor(t * 3), 72) * 4.2; } } else if ((this.nextBlink -= dt) < 0) this.blinkAt = 0;
    // Shut in a third of the time, open again in the rest.
    const x = this.blinkAt / BLINK; const shut = this.blinkAt < 0 ? 0 : x < 0.34 ? ease(x / 0.34) : ease((1 - x) / 0.66);
    const go = 1 - exp(-dt * 9); const glide = (key, to) => { face[key] += (to - face[key]) * go; };
    this.lids = lerp(this.lids ?? 0, mood.lids ?? 0, go); face.blink = max(shut, this.lids, afloat?.duck > 0.4 ? 1 : 0, clamp(this.eyeY * 0.5, 0, 0.2));
    let mouth = mood.mouth ?? 0;
    if (mood.talk) {
      // Syllables in phrases, with the pauses of somebody who thinks of the next word.
      const p = t * 0.42 + seed; const on = clamp((wave(p) + wave(p * 2.3 + 1) * 0.6 + 0.75) * 2, 0, 1); const s = t * 13.5 + wave(t * 3.1) * 1.3;
      mouth = on * clamp(0.3 + 0.32 * wave(s) + 0.2 * wave(s * 0.53 + 2) + 0.14 * wave(s * 1.7), 0, 0.85) * mood.talk; face.mouth += (mouth - face.mouth) * (1 - exp(-dt * 26));
      face.brow += (on * (0.25 + 0.35 * max(0, wave(p * 3.1))) - face.brow) * go;
    } else { glide("mouth", max(mouth, (afloat?.jump ?? 0) * 0.8, this.puff * 0.22)); glide("brow", mood.brow ?? 0.05 + 0.05 * drift(t, seed)); }
    glide("smile", clamp((mood.smile ?? 0.12) + (chance(seed, 73) - 0.4) * 0.25 + drift(t * 0.4, seed + 3) * 0.08, 0, 1));
    face.eyeX = this.eyeX; face.eyeY = this.eyeY;
  }
}

// ─── Small print ───────────────────────────────────────────────────────────

export const SITS = new Set(["sit", "sleep", "play", "recline", "wheelchair", "astride", "drive"]);
const SWIMS = new Set(["swim", "surf", "paddle", "astride", "tumble"]);
const AFLOAT = { cheer: "swim_cheer", wave: "swim_wave", point: "swim_wave" };
/** Things that are held on the left. */
const LEFT = new Set(["shopping", "bag"]);
const ALIKE = { phone: new Set(["camera", "phone"]), camera: new Set(["camera", "phone"]), drink: new Set(["drink"]) };

const PIN = {
  mid: (m, b, r, at, k, a) => ({ bone: at.top, ...spot(m, b, r, at.top, b.mid, r.mid), kx: a, ky: a, kz: a, front: m.girth * 0.12 }),
  head: (m, b, r, at) => { const e = b.eye / r.eye; return { bone: at.head, ...joint(m, at.head), kx: e, ky: e, kz: e }; },
  hips: (m, b, r, at) => ({ bone: at.hips, ...joint(m, at.hips), kx: (b.shoulderX + b.hipX) / (r.shoulderX + r.hipX), ky: b.trunk / r.trunk, kz: 1, front: m.girth * 0.14 }),
  thighL: (m, b, r, at) => { const e = b.thigh / r.thigh; return { bone: at.thighL, ...joint(m, at.thighL), kx: e, ky: e, kz: e, front: m.girth * 0.03 }; },
  thighR: (m, b, r, at) => { const e = b.thigh / r.thigh; return { bone: at.thighR, ...joint(m, at.thighR), kx: e, ky: e, kz: e, front: m.girth * 0.03 }; },
};
const joint = ({ P, RP }, i) => ({ x: P[i * 3], y: P[i * 3 + 1], z: P[i * 3 + 2], rx: RP[i * 3], ry: RP[i * 3 + 1], rz: RP[i * 3 + 2] });
/** A point that is fixed to a bone, on this body and on the one the recording was cut for. */
const S6 = new Float64Array(6);
function spot({ P, G, RP, RG }, b, r, i, own, ref) {
  spin(S6, 0, G, i * 4, own[0] - b.J[i * 3], own[1] - b.J[i * 3 + 1], own[2] - b.J[i * 3 + 2]);
  spin(S6, 3, RG, i * 4, ref[0] - r.J[i * 3], ref[1] - r.J[i * 3 + 1], ref[2] - r.J[i * 3 + 2]);
  return { x: P[i * 3] + S6[0], y: P[i * 3 + 1] + S6[1], z: P[i * 3 + 2] + S6[2], rx: RP[i * 3] + S6[3], ry: RP[i * 3 + 1] + S6[4], rz: RP[i * 3 + 2] + S6[5] };
}

/** Push a wrist out of the trunk. `width`: { hips: [halfwidth, halfdepth], waist, chest } in metres. */
function clear({ P, G, body, girth }, x, y, z, m, width) {
  const { index: at } = MOTION; const { J } = body;
  unspin(E3, 0, G, 0, x - P[0], y - P[1], z - P[2]);
  const up = E3[1] / body.trunk; if (up < -0.42 || up > 0.85) return null;
  const hips = width?.hips ?? [body.hipX + 0.075, 0.12 + girth * 0.05]; const waist = width?.waist ?? [body.shoulderX * 0.78 + girth * 0.05, 0.11 + girth * 0.12]; const chest = width?.chest ?? [body.shoulderX * 0.95, 0.13];
  const mixed = (i) => (up < 0.4 ? lerp(hips[i], waist[i], clamp((up + 0.05) / 0.4, 0, 1)) : lerp(waist[i], chest[i], (up - 0.4) / 0.4)) + 0.038;
  const w = mixed(0); const d = mixed(1); const zc = J[at.spine * 3 + 2] + 0.03 - J[2]; const u = E3[0] / w; const v = (E3[2] - zc) / d; const far = sqrt(u * u + v * v);
  if (far >= 1 || far < 1e-3) return null;
  spin(E3, 0, G, 0, (u / far) * w, E3[1], (v / far) * d + zc);
  return m === 0 ? null : [P[0] + E3[0], P[2] + E3[2]];
}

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

export const _test = { sample, Frame, acos, sign };
