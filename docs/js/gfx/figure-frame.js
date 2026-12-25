/**
 * The bones of a figure as plain numbers: local turns in, matrices for the card out. All bones lie along the axes of the body while it stands as it was
 * modelled, so a turn of nothing is that stance. No objects of the scene, so forty people cost little.
 */
import { DataTexture, FloatType, NearestFilter, RGBAFormat } from "../../vendor/three.bundle.js";

/** Bones a figure may have, and the slots after them that carry what else belongs to one person alone: the dyes of the clothes. */
const MOST = 80; const DYE = MOST * 16; const WIDE = 24; const HIGH = 16;

/** out[o..] = a[i..] * b[j..] for quaternions x y z w. */
export function turn(out, o, a, i, b, j) {
  const ax = a[i]; const ay = a[i + 1]; const az = a[i + 2]; const aw = a[i + 3]; const bx = b[j]; const by = b[j + 1]; const bz = b[j + 2]; const bw = b[j + 3];
  out[o] = ax * bw + aw * bx + ay * bz - az * by; out[o + 1] = ay * bw + aw * by + az * bx - ax * bz; out[o + 2] = az * bw + aw * bz + ax * by - ay * bx; out[o + 3] = aw * bw - ax * bx - ay * by - az * bz;
}
/** The same with a undone first. */
export function unturn(out, o, a, i, b, j) {
  const ax = -a[i]; const ay = -a[i + 1]; const az = -a[i + 2]; const aw = a[i + 3]; const bx = b[j]; const by = b[j + 1]; const bz = b[j + 2]; const bw = b[j + 3];
  out[o] = ax * bw + aw * bx + ay * bz - az * by; out[o + 1] = ay * bw + aw * by + az * bx - ax * bz; out[o + 2] = az * bw + aw * bz + ax * by - ay * bx; out[o + 3] = aw * bw - ax * bx - ay * by - az * bz;
}

/** Stands where three.js expects a Skeleton. */
export class Frame {
  constructor() {
    this.boneMatrices = new Float32Array(WIDE * HIGH * 4); this.boneTexture = new DataTexture(this.boneMatrices, WIDE, HIGH, RGBAFormat, FloatType);
    this.boneTexture.minFilter = this.boneTexture.magFilter = NearestFilter; this.boneTexture.generateMipmaps = false; this.boneTexture.needsUpdate = true;
    this.bones = []; this.n = 0; this.due = false; this.root = new Float32Array(3); this.before = null; this.jaw = -1;
    for (let i = 0; i < MOST; i += 1) for (const k of [0, 5, 10, 15]) this.boneMatrices[i * 16 + k] = 1;
  }

  /** @param {ArrayLike<number>} joints three numbers a bone @param {ArrayLike<number>} parents */
  fit(joints, parents) {
    const n = parents.length; this.joints = joints; this.parents = parents;
    if (n !== this.n) { this.n = n; this.q = new Float32Array(n * 4); this.from = new Float32Array(n * 3); this.at = new Float32Array(n * 3); this.way = new Float32Array(n * 4); for (let i = 0; i < n; i += 1) this.q[i * 4 + 3] = 1; }
    this.root.set([joints[0], joints[1], joints[2]]); this.rest(); this.due = true;
  }

  /** Every bone as far from its parent as it was made. `from` may be changed: a lid that slides over the eye. */
  rest() { const { n, from, joints: j, parents } = this; for (let i = 0; i < n; i += 1) { const p = parents[i]; for (let k = 0; k < 3; k += 1) from[i * 3 + k] = p < 0 ? 0 : j[i * 3 + k] - j[p * 3 + k]; } }

  /** The colours of the first garment, the second and the hair: red, green, blue as light over the brightness of the grey they are painted in, and how much. */
  dye(...colours) { const m = this.boneMatrices; m.fill(0, DYE, DYE + 16); colours.forEach((c, i) => { if (c) m.set(c, DYE + i * 4); }); this.boneTexture.needsUpdate = true; }

  /** Open the mouth at least so far: 0 to 1. */
  say(open) { const j = this.jaw * 4; if (!(j >= 0)) return; const angle = Math.max(2 * Math.asin(Math.min(1, Math.max(0, this.q[j]))), open * 0.34); this.q[j] = Math.sin(angle / 2); this.q[j + 1] = this.q[j + 2] = 0; this.q[j + 3] = Math.cos(angle / 2); }

  /** Where every bone is and how it lies, in the space of the body. */
  solve() {
    const { n, q, at, way, from, parents, root } = this;
    for (let i = 0; i < n; i += 1) {
      const p = parents[i]; const a = i * 3; const b = i * 4;
      if (p < 0) { at[a] = root[0]; at[a + 1] = root[1]; at[a + 2] = root[2]; for (let k = 0; k < 4; k += 1) way[b + k] = q[b + k]; continue; }
      const c = p * 3; const d = p * 4; const x = from[a]; const y = from[a + 1]; const z = from[a + 2]; const qx = way[d]; const qy = way[d + 1]; const qz = way[d + 2]; const qw = way[d + 3];
      const tx = 2 * (qy * z - qz * y); const ty = 2 * (qz * x - qx * z); const tz = 2 * (qx * y - qy * x);
      at[a] = at[c] + x + qw * tx + qy * tz - qz * ty; at[a + 1] = at[c + 1] + y + qw * ty + qz * tx - qx * tz; at[a + 2] = at[c + 2] + z + qw * tz + qx * ty - qy * tx;
      turn(way, b, way, d, q, b);
    }
  }

  /** three.js calls this once for every picture it draws. */
  update() {
    if (!this.due || !this.n) return;
    this.due = false; this.before?.(); this.solve();
    const { n, at, way, joints: j, boneMatrices: m } = this;
    for (let i = 0; i < n; i += 1) {
      const a = i * 3; const b = i * 4; const o = i * 16; const x = way[b]; const y = way[b + 1]; const z = way[b + 2]; const w = way[b + 3]; const jx = j[a]; const jy = j[a + 1]; const jz = j[a + 2];
      const x2 = x + x; const y2 = y + y; const z2 = z + z; const xx = x * x2; const xy = x * y2; const xz = x * z2; const yy = y * y2; const yz = y * z2; const zz = z * z2; const wx = w * x2; const wy = w * y2; const wz = w * z2;
      const m0 = 1 - yy - zz; const m1 = xy + wz; const m2 = xz - wy; const m4 = xy - wz; const m5 = 1 - xx - zz; const m6 = yz + wx; const m8 = xz + wy; const m9 = yz - wx; const m10 = 1 - xx - yy;
      m[o] = m0; m[o + 1] = m1; m[o + 2] = m2; m[o + 4] = m4; m[o + 5] = m5; m[o + 6] = m6; m[o + 8] = m8; m[o + 9] = m9; m[o + 10] = m10;
      m[o + 12] = at[a] - (m0 * jx + m4 * jy + m8 * jz); m[o + 13] = at[a + 1] - (m1 * jx + m5 * jy + m9 * jz); m[o + 14] = at[a + 2] - (m2 * jx + m6 * jy + m10 * jz);
    }
    this.boneTexture.needsUpdate = true;
  }

  computeBoneTexture() { return this; }

  dispose() { this.boneTexture.dispose(); }
}
