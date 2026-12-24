/**
 * A small sculpting kit for people. Everything a person wears is a bent grid:
 * lofts, balls, tubes and patches written straight into one indexed, skinned
 * geometry, with colour painted per vertex and smooth weights at the joints.
 */
import { BufferAttribute, BufferGeometry, Color, Euler, MathUtils, Matrix4, Quaternion, Vector3 } from "../../vendor/three.bundle.js";

const TAU = Math.PI * 2;

/** Joints of the figure, in skeleton order. `prop` carries whatever is held, `base` never moves. */
export const B = {
  torso: 0, head: 1, armL: 2, armR: 3, legL: 4, legR: 5, foreL: 6, foreR: 7, shinL: 8, shinR: 9, footL: 10, footR: 11,
  lids: 12, eyeL: 13, eyeR: 14, mouth: 15, tail: 16, prop: 17, base: 18,
};
export const { clamp, lerp, smoothstep } = MathUtils;
export const spow = (v, e) => Math.sign(v) * Math.abs(v) ** e;
/** 1 at `at`, falling to 0 `width` away. */
export const bump = (v, at, width) => { const k = clamp(1 - Math.abs(v - at) / width, 0, 1); return k * k * (3 - 2 * k); };

/** Value at `x` in a table of [x, a, b, ...] rows, eased between them. */
export function table(rows, x, i = 1) {
  if (x <= rows[0][0]) return rows[0][i];
  for (let r = 1; r < rows.length; r += 1) {
    if (x > rows[r][0]) continue;
    const k = (x - rows[r - 1][0]) / (rows[r][0] - rows[r - 1][0]);
    return lerp(rows[r - 1][i], rows[r][i], k * k * (3 - 2 * k) * 0.5 + k * 0.5);
  }
  return rows[rows.length - 1][i];
}

// ─── Colour ────────────────────────────────────────────────────────────────

const linear = new Map();
const tmpColor = new Color();
/** Hex → linear [r, g, b]; a triple comes back as it is. Whites stop short of paper white, or lamps blow them out. */
export function lin(hex) {
  if (typeof hex !== "number") return hex;
  let c = linear.get(hex);
  if (c) return c;
  tmpColor.set(hex);
  const k = Math.min(1, 0.72 / Math.max(tmpColor.r, tmpColor.g, tmpColor.b, 1e-4));
  c = [tmpColor.r * k, tmpColor.g * k, tmpColor.b * k];
  linear.set(hex, c);
  return c;
}
export const mix = (a, b, k) => { const p = lin(a); const q = lin(b); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k]; };
export const dim = (c, k) => { const p = lin(c); return [p[0] * k, p[1] * k, p[2] * k]; };

/** [roughness, metalness, glow] by finish. */
const FINISH = {
  skin: [0.56, 0, 0], cloth: [0.94, 0, 0], wool: [0.82, 0, 0], satin: [0.42, 0, 0], silk: [0.3, 0.12, 0], leather: [0.32, 0, 0], patent: [0.12, 0.04, 0],
  hair: [0.62, 0, 0], eye: [0.18, 0, 0], sequin: [0.24, 0.55, 0], metal: [0.24, 1, 0], glow: [1, 0, 1], spark: [0.6, 0, 0.75],
};

// ─── Sculptor ──────────────────────────────────────────────────────────────

const v = new Vector3(); const e1 = new Vector3(); const e2 = new Vector3(); const n = new Vector3();
const euler = new Euler(); const quat = new Quaternion();
const matrixOf = ({ at = [0, 0, 0], rot = null, scale = 1 }) => new Matrix4().compose(
  new Vector3(...at), rot ? quat.setFromEuler(euler.set(...rot)) : quat.identity(), Array.isArray(scale) ? new Vector3(...scale) : new Vector3(scale, scale, scale),
);

export class Sculptor {
  /** `detail` below 1 gives round things fewer sides, for a figure seen from across a room. */
  constructor(detail = 1) {
    this.detail = detail;
    this.pos = []; this.nor = []; this.col = []; this.surf = []; this.bones = []; this.weights = []; this.index = [];
    this.stack = [new Matrix4()];
    /** Bone index, or (x, y, z, u, v) → [bone, weight, ...] with up to four pairs. */
    this.bind = 0;
  }

  /** The way the current group's +Z points: "outward" for something laid on a surface. */
  get out() { const e = this.stack[this.stack.length - 1].elements; return [e[8], e[9], e[10]]; }

  /** Run `fn` with everything it makes moved, turned and fixed to a bone. */
  group(transform, fn) {
    const bind = this.bind;
    this.stack.push(this.stack[this.stack.length - 1].clone().multiply(matrixOf(transform)));
    if (transform.bind !== undefined) this.bind = transform.bind;
    fn();
    this.stack.pop();
    this.bind = bind;
  }

  /**
   * A grid of `nu` by `nv` cells through `at(u, v) → [x, y, z]`, u and v 0..1.
   * `wrap` joins the last column to the first. `color` is a hex, a linear triple
   * or (u, v, x, y, z) → either. `hard` colours whole cells for stripes and
   * checks. Faces turn outward by themselves; `face` settles flat pieces, and
   * `exact` keeps the columns as given at any level of detail.
   */
  grid(nu, nv, at, { color = 0xffffff, mat = "cloth", wrap = false, hard = false, face = null, exact = false, bind = this.bind, ...place } = {}) {
    if (this.detail < 1 && wrap && !hard && !exact) nu = Math.max(4, Math.round((nu * this.detail) / 2) * 2);
    const m = place.at || place.rot || place.scale ? this.stack[this.stack.length - 1].clone().multiply(matrixOf(place)) : this.stack[this.stack.length - 1];
    const cols = wrap ? nu : nu + 1;
    const count = cols * (nv + 1);
    const P = new Float32Array(count * 3); const N = new Float32Array(count * 3);
    let cx = 0; let cy = 0; let cz = 0;
    for (let j = 0, k = 0; j <= nv; j += 1) {
      for (let i = 0; i < cols; i += 1, k += 3) {
        const p = at(i / nu, j / nv);
        v.set(p[0], p[1], p[2]).applyMatrix4(m);
        P[k] = v.x; P[k + 1] = v.y; P[k + 2] = v.z;
        cx += v.x; cy += v.y; cz += v.z;
      }
    }
    cx /= count; cy /= count; cz /= count;
    const quads = [];
    let outward = 0;
    const tri = (a, b, c) => {
      e1.set(P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]);
      e2.set(P[c * 3] - P[a * 3], P[c * 3 + 1] - P[a * 3 + 1], P[c * 3 + 2] - P[a * 3 + 2]);
      n.crossVectors(e1, e2);
      if (n.lengthSq() < 1e-16) return false;
      for (const q of [a, b, c]) { N[q * 3] += n.x; N[q * 3 + 1] += n.y; N[q * 3 + 2] += n.z; }
      outward += face ? n.x * face[0] + n.y * face[1] + n.z * face[2]
        : n.x * (P[a * 3] - cx) + n.y * (P[a * 3 + 1] - cy) + n.z * (P[a * 3 + 2] - cz);
      return true;
    };
    for (let j = 0; j < nv; j += 1) {
      for (let i = 0; i < nu; i += 1) {
        const a = j * cols + i; const b = j * cols + ((i + 1) % cols); const c = a + cols; const d = b + cols;
        quads.push(a, b, c, d, tri(a, b, d) ? 1 : 0, tri(a, d, c) ? 1 : 0);
      }
    }
    const flip = outward < 0 ? -1 : 1;
    const finish = Array.isArray(mat) ? mat : FINISH[mat];
    const paint = typeof color === "function" ? color : null;
    const flat = paint ? null : lin(color);
    const put = (q, u, w) => {
      const [x, y, z] = [P[q * 3], P[q * 3 + 1], P[q * 3 + 2]];
      const len = flip * (Math.hypot(N[q * 3], N[q * 3 + 1], N[q * 3 + 2]) || 1);
      const c = flat ?? lin(paint(u, w, x, y, z));
      this.pos.push(x, y, z); this.nor.push(N[q * 3] / len, N[q * 3 + 1] / len, N[q * 3 + 2] / len);
      this.col.push(c[0], c[1], c[2]); this.surf.push(finish[0], finish[1], finish[2]);
      this._weigh(bind, x, y, z, u, w);
      return this.pos.length / 3 - 1;
    };
    const face3 = (a, b, c) => { if (flip > 0) this.index.push(a, b, c); else this.index.push(a, c, b); };
    if (hard) {
      for (let k = 0; k < quads.length; k += 6) {
        const cell = k / 6; const u = ((cell % nu) + 0.5) / nu; const w = (Math.floor(cell / nu) + 0.5) / nv;
        const [a, b, c, d] = [0, 1, 2, 3].map((i) => put(quads[k + i], u, w));
        if (quads[k + 4]) face3(a, b, d);
        if (quads[k + 5]) face3(a, d, c);
      }
      return this;
    }
    const base = this.pos.length / 3;
    for (let j = 0, q = 0; j <= nv; j += 1) for (let i = 0; i < cols; i += 1, q += 1) put(q, i / nu, j / nv);
    for (let k = 0; k < quads.length; k += 6) {
      if (quads[k + 4]) face3(base + quads[k], base + quads[k + 1], base + quads[k + 3]);
      if (quads[k + 5]) face3(base + quads[k], base + quads[k + 3], base + quads[k + 2]);
    }
    return this;
  }

  _weigh(bind, x, y, z, u, w) {
    const pairs = typeof bind === "function" ? bind(x, y, z, u, w) : [bind, 1];
    let sum = 0;
    for (let i = 1; i < pairs.length; i += 2) sum += pairs[i];
    let left = 255;
    for (let i = 3; i >= 0; i -= 1) {
      const share = i ? Math.min(left, Math.round(((pairs[i * 2 + 1] ?? 0) / sum) * 255)) : left;
      left -= share;
      this.bones.push(pairs[i * 2] ?? 0); this.weights.push(share);
    }
  }

  /** Ellipsoid. `round` below 1 squares it off into a cushion or a box. */
  ball(r, { seg = 12, rows = Math.ceil(seg * 0.62), from = 0, to = Math.PI, round = 1, ...o } = {}) {
    const [rx, ry, rz] = Array.isArray(r) ? r : [r, r, r];
    if (this.detail < 1) rows = Math.max(3, Math.round(rows * this.detail));
    return this.grid(seg, rows, (u, w) => {
      const a = (u + (round < 1 ? 0.5 / seg : 0)) * TAU; const b = from + (to - from) * w; const s = spow(Math.sin(b), round);
      return [rx * s * spow(Math.sin(a), round), ry * spow(Math.cos(b), round), rz * s * spow(Math.cos(a), round)];
    }, { mat: "skin", wrap: true, ...o });
  }

  /** Box with soft edges. */
  box(w, h, d, { bevel = Math.min(w, h, d) * 0.22, ...o } = {}) {
    const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([sx, sz]) => {
      const corner = [[sx, sz, 1, 0], [sx, sz, 0, 1]];
      return sx * sz > 0 ? corner.reverse() : corner;
    });
    const steps = [[1, 0], [0, 0], [0, 1], [1, 1]];
    return this.grid(8, 5, (u, t) => {
      const [sx, sz, ix, iz] = ring[Math.round(u * 8) % 8];
      const row = Math.round(t * 5);
      if (row === 0 || row === 5) return [0, (row ? 1 : -1) * h / 2, 0];
      const [inset, top] = steps[row - 1];
      const y = (top ? 1 : -1) * (h / 2 - (inset ? 0 : bevel));
      return [sx * (w / 2 - bevel * (inset ? 1 : ix)), y, sz * (d / 2 - bevel * (inset ? 1 : iz))];
    }, { wrap: true, exact: true, ...o });
  }

  /** Stack of rings [y, rx, rz, z = 0, x = 0], closed at any end whose radius is 0. */
  loft(rings, { seg = 14, round = 1, ...o } = {}) {
    return this.grid(seg, rings.length - 1, (u, t) => {
      const [y, rx, rz, z = 0, x = 0] = rings[Math.round(t * (rings.length - 1))];
      const a = u * TAU;
      return [x + rx * spow(Math.sin(a), round), y, z + rz * spow(Math.cos(a), round)];
    }, { wrap: true, ...o });
  }

  /**
   * Tube through points, both ends closed. `r` is a radius or t → radius or
   * [across, thick]; `up(x, y, z)` says which way the thickness faces.
   */
  tube(points, r, { seg = 6, steps = points.length * 3, up = null, closed = false, taper = !closed, wave = null, ...o } = {}) {
    const rad = typeof r === "function" ? r : () => r;
    const last = points.length - 1;
    const point = (t) => {
      const f = closed ? t * points.length : clamp(t, 0, 1) * last;
      const i = closed ? Math.floor(f) : Math.min(last - 1, Math.floor(f));
      const k = f - i;
      const get = (j) => points[closed ? ((j % points.length) + points.length) % points.length : clamp(j, 0, last)];
      const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)];
      return [0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * k + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * k * k + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * k * k * k));
    };
    if (this.detail < 1) steps = Math.max(2, Math.ceil(steps * this.detail));
    const rows = steps + (taper ? 2 : 0);
    const frames = [];
    const side = new Vector3(); const top = new Vector3(0, 0, 1); const dir = new Vector3();
    for (let j = 0; j <= rows; j += 1) {
      const t = taper ? clamp((j - 1) / steps, 0, 1) : j / steps;
      const p = point(t); const q = point(Math.min(1, t + 0.01)); const b = point(Math.max(0, t - 0.01));
      dir.set(q[0] - b[0], q[1] - b[1], q[2] - b[2]).normalize();
      if (up) { const w = up(p[0], p[1], p[2]); top.set(w[0], w[1], w[2]); }
      side.crossVectors(dir, top);
      if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
      side.normalize(); top.crossVectors(side, dir).normalize();
      let s = rad(t); if (!Array.isArray(s)) s = [s, s];
      if (taper && (j === 0 || j === rows)) s = [0, 0];
      const lift = wave ? wave(t) : 0;
      frames.push([p[0] + side.x * lift, p[1] + side.y * lift, p[2] + side.z * lift, side.x, side.y, side.z, top.x, top.y, top.z, s[0], s[1]]);
    }
    return this.grid(seg, rows, (u, t) => {
      const f = frames[Math.round(t * rows)]; const a = u * TAU; const c = Math.cos(a) * f[9]; const s = Math.sin(a) * f[10];
      return [f[0] + f[3] * c + f[6] * s, f[1] + f[4] * c + f[7] * s, f[2] + f[5] * c + f[8] * s];
    }, { wrap: true, ...o });
  }

  finish() {
    const count = this.pos.length / 3;
    const geo = new BufferGeometry();
    const unit = (list, Type, max) => { const a = new Type(list.length); for (let i = 0; i < a.length; i += 1) a[i] = Math.round(clamp(list[i], Type === Int16Array ? -1 : 0, 1) * max); return a; };
    geo.setAttribute("position", new BufferAttribute(new Float32Array(this.pos), 3));
    geo.setAttribute("normal", new BufferAttribute(unit(this.nor, Int16Array, 32767), 3, true));
    geo.setAttribute("color", new BufferAttribute(unit(this.col, Uint16Array, 65535), 3, true));
    geo.setAttribute("surf", new BufferAttribute(unit(this.surf, Uint8Array, 255), 3, true));
    geo.setAttribute("skinIndex", new BufferAttribute(new Uint8Array(this.bones), 4));
    geo.setAttribute("skinWeight", new BufferAttribute(new Uint8Array(this.weights), 4, true));
    geo.setIndex(new BufferAttribute(count > 65535 ? new Uint32Array(this.index) : new Uint16Array(this.index), 1));
    return geo;
  }
}
