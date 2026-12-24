/**
 * Bodies and the resort wardrobe: a torso and limbs of any build, every outfit,
 * shoes, hands, and the things people carry. Heights are in model space, feet
 * on 0 and facing +Z; `f` is the build worked out once by `frameOf`.
 */
import { PAL } from "./kit.js";
import { hashString, seeded } from "./hash.js";
import { B, bump, clamp, dim, lerp, lin, mix, smoothstep, spow, table } from "./figure-mesh.js";

export const HIP = 0.56;
export const SHOULDER = 0.955;
export const ELBOW = 0.775;
export const HAND = 0.57;
export const KNEE = 0.3;
export const ANKLE = 0.06;

/** Torso half-width and half-depth by height. */
const MASC = [[0.38, 0.17, 0.142], [0.5, 0.16, 0.136], [0.56, 0.162, 0.136], [0.62, 0.159, 0.133], [0.68, 0.154, 0.127], [0.76, 0.166, 0.134], [0.84, 0.181, 0.14], [0.9, 0.184, 0.133], [0.945, 0.172, 0.114], [0.978, 0.138, 0.09], [1.005, 0.086, 0.07], [1.04, 0.058, 0.058]];
const FEMME = [[0.38, 0.172, 0.14], [0.5, 0.164, 0.132], [0.56, 0.167, 0.132], [0.62, 0.15, 0.12], [0.68, 0.125, 0.104], [0.74, 0.131, 0.106], [0.82, 0.153, 0.134], [0.87, 0.154, 0.124], [0.925, 0.149, 0.1], [0.965, 0.123, 0.08], [1, 0.074, 0.06], [1.04, 0.049, 0.05]];
const DRESSES = new Set(["gown", "cocktail", "showgirl", "bride", "bridesmaid", "sundress", "housekeeper"]);

/** Everything about somebody's build, from their look. */
export function frameOf(look) {
  const { carry: _c, wheelchair: _w, ...self } = look;
  const seed = JSON.stringify(self);
  const rand = seeded(`figure:${seed}`);
  rand.pick = hashString(seed) >>> 5;
  const femme = look.femme ?? (!look.beard && (DRESSES.has(look.outfit) || ["long", "wavy", "bun", "updo", "ponytail", "braid", "bob"].includes(look.hairstyle)));
  const b = clamp(look.build ?? 1, 0.82, 1.3);
  const old = look.old ?? false;
  const belly = look.belly ?? Math.max(0, (b - 1.06) * 3.2);
  return {
    femme, b, old, belly, rand, look, sx: (femme ? 0.158 : 0.18) * (1 + (b - 1) * 0.8), lx: (femme ? 0.08 : 0.083) * (1 + (b - 1) * 0.5), limb: 1 + (b - 1) * 0.75,
    glam: look.glam ?? ["gown", "cocktail", "showgirl", "bride", "bridesmaid"].includes(look.outfit), freckles: rand() < 0.16 && lin(look.skin)[0] > 0.5,
  };
}

/** Point on the torso `a` radians round from the front (+X side positive), `lift` off the skin. */
function on(f, a, y, lift = 0) {
  const rows = f.femme ? FEMME : MASC;
  const out = lerp(f.b, 1, smoothstep(y, 0.93, 1.02)); const gut = f.belly * bump(y, 0.67, 0.2);
  const rx = table(rows, y, 1) * out + gut * 0.022 + lift; const rz = table(rows, y, 2) * out + gut * 0.02 + lift;
  const c = Math.cos(a); const chest = f.femme ? 0.016 * bump(y, 0.835, 0.085) * bump(Math.abs(Math.sin(a)), 0.42, 0.4) : 0.004 * bump(y, 0.86, 0.09);
  return [rx * spow(Math.sin(a), 0.9), y, rz * spow(c, 0.9) + (c > 0 ? (gut * 0.055 + chest) * c : 0) - 0.006 * smoothstep(y, 0.9, 1)];
}

// ─── Weights ───────────────────────────────────────────────────────────────

const ease = (v, a, b) => smoothstep(v, a, b);
/** Cloth around the hips follows the thighs, and past the knee the shins. */
const hang = (x, y) => {
  const k = 1 - ease(y, 0.47, 0.6); const l = ease(x, -0.1, 0.1);
  if (k === 0) return [B.torso, 1];
  if (y > 0.4) return [B.torso, 1 - k * 0.92, B.legL, k * l * 0.92, B.legR, k * (1 - l) * 0.92];
  const s = 1 - ease(y, 0.2, 0.38);
  return [B.legL, l * (1 - s), B.legR, (1 - l) * (1 - s), B.shinL, l * s, B.shinR, (1 - l) * s];
};
const legBind = (d) => (x, y) => {
  const [thigh, shin] = d > 0 ? [B.legL, B.shinL] : [B.legR, B.shinR];
  if (y > 0.42) { const k = 1 - ease(y, 0.5, 0.6); return [B.torso, 1 - k, thigh, k]; }
  const k = 1 - ease(y, KNEE - 0.045, KNEE + 0.045); return [thigh, 1 - k, shin, k];
};
const armBind = (d) => (x, y) => {
  const [upper, fore] = d > 0 ? [B.armL, B.foreL] : [B.armR, B.foreR];
  if (y > 0.9) { const k = ease(Math.abs(x), 0.09, 0.15); return [B.torso, 1 - k, upper, k]; }
  const k = 1 - ease(y, ELBOW - 0.035, ELBOW + 0.035); return [upper, 1 - k, fore, k];
};
const neckBind = (x, y) => { const k = ease(y, 1.03, 1.1); return [B.torso, 1 - k, B.head, k]; };

// ─── Cloth ─────────────────────────────────────────────────────────────────

const front = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** Soft creases: across the waist and up from the hips. */
const crease = (a, y, k = 1) => k * (0.0045 * bump(y, 0.68, 0.09) * Math.sin(y * 120 + Math.sin(a * 2) * 2.4) + 0.003 * bump(y, 0.9, 0.1) * Math.sin(a * 9 + y * 30) + 0.0035 * (1 - ease(y, 0.5, 0.64)) * Math.sin(a * 8 + 0.7));

/** A layer around the torso, `open(y)` radians either side of the front left bare. */
function layer(s, f, { top = 1, bottom = 0.5, lift = 0.01, open = null, seg = 24, rows = 10, folds = 1, color, mat = "cloth", span = null, shape = null, neck = null, ...o }) {
  const liftOf = typeof lift === "function" ? lift : () => lift;
  const shade = typeof color === "function" ? color : null; const base = shade ? null : lin(color);
  const wrap = !open && !span;
  return s.grid(seg, rows, (u, w) => {
    const a0 = u * Math.PI * 2;
    let y = lerp(top, bottom, w);
    if (neck) y = lerp(neck(span ? lerp(-span, span, u) : front(a0)), bottom, w);
    const gap = open ? open(y) : 0;
    const a = span ? lerp(-span, span, u) : wrap ? a0 : lerp(gap, Math.PI * 2 - gap, u);
    if (shape) y = shape(a, y, w);
    return on(f, a, y, liftOf(y, a) + crease(a, y, folds));
  }, {
    wrap, mat, bind: hang, ...o, color: (u, w, x, y, z) => {
      const a = Math.atan2(x, z);
      const c = shade ? shade(a, y, u, w) : base;
      return dim(c, 1 + crease(a, y, folds) * 38 - 0.3 * bump(Math.abs(a), 1.57, 0.4) * bump(y, 0.86, 0.13) - 0.16 * (1 - ease(y, 0.46, 0.56)));
    },
  });
}

/** A sleeve down to `to`, with its cuff. */
function sleeves(s, f, { to = 0.612, color, mat = "cloth", loose = 0.006, cuff = null, cuffMat = "cloth", flare = 0, puff = 0, sides = [1, -1], stripe = null }) {
  const thick = f.femme ? 0.82 : 1; const shade = typeof color === "function" ? color : null; const base = shade ? null : lin(color);
  for (const d of sides) {
    const r = (y) => (table([[0.6, 0.038], [0.66, 0.041], [0.72, 0.045], [0.775, 0.048], [0.84, 0.051], [0.9, 0.056], [0.955, 0.06], [1, 0.046]], y) * thick * f.limb + loose + flare * bump(y, to, 0.16) + puff * bump(y, 0.93, 0.07));
    const lengths = to > 0.8 ? 4 : 8;
    s.grid(11, lengths + 3, (u, w) => {
      const a = u * Math.PI * 2; const j = Math.round(w * (lengths + 3));
      // The shoulder slopes off the collar before the arm drops.
      if (j === 0) return [d * (f.sx - 0.055), 0.99 + loose * 0.4 + puff * 0.7, 0];
      if (j === 1) { const k = r(0.955) * 0.76; return [d * (f.sx - 0.026) + Math.sin(a) * k, 0.958 + loose * 0.4 + puff * 0.9 - Math.sin(a) * d * 0.03, Math.cos(a) * k * 1.06 + 0.002]; }
      const y = j === lengths + 3 ? to : lerp(0.915 + puff * 0.5, to, (j - 2) / lengths) - (j === 2 ? Math.sin(a) * d * 0.012 : 0);
      const k = (j === lengths + 3 ? 0.72 : 1) * r(y) + 0.0035 * bump(y, ELBOW, 0.07) * Math.sin(y * 190 + a);
      return [d * f.sx + Math.sin(a) * k * 0.98, y, Math.cos(a) * k * 1.04 + 0.006];
    }, { wrap: true, mat, bind: armBind(d), color: (u, w, x, y) => dim(shade ? shade(u, y, d) : stripe && Math.abs(u - (d > 0 ? 0.25 : 0.75)) < 0.06 ? stripe : base, (1 - 0.26 * bump(u, d > 0 ? 0.75 : 0.25, 0.22) * ease(y, 0.66, 0.9)) * (1 + 0.16 * bump(y, ELBOW, 0.07) * Math.sin(y * 190 + u * 6.28)) * (w > 0.95 ? 0.45 : 1)) });
    if (cuff != null) s.loft([[to + 0.022, r(to) * 0.9], [to + 0.022, r(to) + 0.005], [to - 0.01, r(to) + 0.004], [to - 0.01, r(to) * 0.7]].map(([y, k]) => [y, k, k * 1.04, 0.006, d * f.sx]), { seg: 12, color: cuff, mat: cuffMat, bind: armBind(d) });
  }
}

/** Arms where the sleeve stops short, then hands. `grip` closes the right one. */
function arms(s, f, { from = null, glove = null, grip = false, gripLeft = false }) {
  const { skin } = f.look; const thick = (f.femme ? 0.8 : 1) * f.limb;
  if (from) for (const d of [1, -1]) {
    const c = (u, w, x, y) => dim(glove && y < 0.8 ? glove : skin, 1 - 0.2 * bump(u, d > 0 ? 0.75 : 0.25, 0.2));
    s.loft([...(from > 0.95 ? [[0.984, 0], [0.97, 0.72], [0.945, 1]] : [[from + 0.02, 0.8], [from, 1]]), [lerp(Math.min(from, 0.94), ELBOW, 0.5), 1], [ELBOW, 0.96], [0.73, 0.98], [0.66, 0.9], [0.6, 0.72], [0.59, 0.4]].map(([y, k]) => { const r = table([[0.6, 0.038], [0.66, 0.042], [0.775, 0.047], [0.84, 0.05], [0.9, 0.054], [0.955, 0.057], [1.02, 0.03]], y) * k * thick; return [y, r * 0.95, r, 0.006, d * (f.sx - (y > 0.95 ? (y - 0.945) * 0.9 : 0))]; }), { seg: 10, color: c, mat: glove ? "satin" : "skin", bind: armBind(d) });
  }
  const c = glove ?? skin; const m = glove ? "satin" : "skin"; const z = f.femme ? 0.9 : 1.05;
  for (const d of [1, -1]) {
    const closed = d < 0 ? grip : gripLeft;
    s.group({ at: [d * f.sx, 0.6, 0.007], scale: [d * z, z, z], bind: d > 0 ? B.foreL : B.foreR }, () => {
      s.loft([[0.024, 0.022, 0.026], [0, 0.0215, 0.028], [-0.02, 0.0205, 0.034, 0.002], [-0.045, 0.019, 0.0375, 0.003], [-0.058, 0.013, 0.031, 0.003], [-0.062, 0, 0, 0.003]], { seg: 9, color: c, mat: m });
      const nail = f.glam && !glove ? f.look.accent : null;
      for (let i = 0; i < 4; i += 1) {
        const q = 0.0285 - i * 0.0168; const len = [0.034, 0.041, 0.038, 0.028][i];
        const path = closed ? [[0, -0.05, q], [-0.004, -0.078, q], [-0.03, -0.088, q], [-0.052, -0.07, q], [-0.046, -0.05, q]] : [[0, -0.05, q], [-0.002, -0.055 - len * 0.55, q * 1.06], [-0.011, -0.058 - len, q * 1.04]];
        s.tube(path, (t) => 0.0092 - t * 0.0016, { seg: 4, steps: closed ? 5 : 3, color: nail ? (u, w) => (w > 0.8 ? lin(nail) : lin(c)) : (u, w) => dim(c, 1 - 0.18 * w), mat: m });
      }
      s.tube(closed ? [[-0.004, -0.012, 0.028], [-0.022, -0.036, 0.046], [-0.046, -0.05, 0.034]] : [[-0.003, -0.01, 0.027], [-0.01, -0.034, 0.044], [-0.014, -0.058, 0.046]], (t) => 0.0112 - t * 0.003, { seg: 5, steps: 4, color: c, mat: m });
    });
  }
}

/** Trousers, shorts or bare legs. `to` is the hem. */
function legs(s, f, { to = 0.072, color, mat = "cloth", loose = 0, flare = 0, crisp = false, cuff = null, stripe = null, hard = false, stocking = null, bare = true }) {
  const { skin } = f.look; const k = f.limb * (f.femme ? 0.97 : 1); const { lx } = f; const shade = typeof color === "function" ? color : null;
  const r = (y) => table([[0.07, 0.054], [0.16, 0.056], [0.26, 0.061], [0.34, 0.068], [0.44, 0.083], [0.52, 0.09], [0.6, 0.084]], y) * k;
  for (const d of [1, -1]) {
    const x = d * lx; const bind = legBind(d);
    if (color != null) {
      const rows = to > 0.25 ? 5 : 9;
      s.grid(hard ? 16 : 10, rows + 1, (u, w) => {
        const a = u * Math.PI * 2; const j = Math.round(w * (rows + 1)); const y = j > rows ? to + 0.004 : lerp(0.615, to, j / rows);
        const c = Math.cos(a); const q = (r(y) + loose * (1 - ease(y, 0.42, 0.6)) + flare * bump(y, to, 0.2)) * (j > rows ? 0.6 : 1) + 0.003 * bump(y, KNEE, 0.06) * Math.sin(y * 150 + a) + 0.0025 * bump(y, to + 0.03, 0.05) * Math.sin(y * 260);
        return [x + Math.sin(a) * q * (y > 0.5 && Math.sign(Math.sin(a)) !== d ? 0.92 : 1), y, c * q * lerp(1.06, 1.24, ease(y, 0.44, 0.6)) + (crisp && c > 0.9 ? 0.006 : 0) - 0.004];
      }, { wrap: true, mat, hard, bind, color: (u, w, px, y) => {
        const c = shade ? shade(u, y, d) : stripe != null && Math.abs(u - (d > 0 ? 0.25 : 0.75)) < 0.05 ? stripe : color;
        const inner = bump(u, d > 0 ? 0.75 : 0.25, 0.24);
        return dim(c, (1 - 0.34 * inner * ease(y, 0.2, 0.5)) * (1 + 0.14 * bump(y, KNEE, 0.06) * Math.sin(y * 150 + u * 6.28)) * (crisp && Math.abs(u % 1) < 0.03 ? 1.22 : 1) * (w > 0.95 ? 0.4 : 1));
      } });
      if (cuff != null) s.loft([[to + 0.028, 0.96], [to + 0.028, 1.1], [to, 1.1], [to, 0.8]].map(([y, q]) => { const p = r(to) + loose + flare; return [y, p * q, p * q * 1.06, -0.004, x]; }), { seg: 12, color: cuff, bind });
    }
    if (bare && (color == null || to > 0.1)) {
      const top = color == null ? 0.6 : to + 0.06;
      const leg = [[top, r(top) * 0.98], ...[0.5, 0.42, 0.36, 0.3, 0.24, 0.19, 0.13, 0.08, 0.05].filter((y) => y < top - 0.02).map((y) => [y, table([[0.05, 0.034], [0.08, 0.034], [0.13, 0.042], [0.19, 0.053], [0.24, 0.053], [0.3, 0.054], [0.36, 0.062], [0.42, 0.072], [0.5, 0.085]], y) * k * (f.femme ? 0.95 : 1)])];
      s.loft(leg.map(([y, q]) => [y, q, q * (y > 0.45 ? 1.18 : 1.06), y < 0.3 ? -0.007 * bump(y, 0.2, 0.1) : 0, x]), { seg: 11, bind, mat: stocking ? "satin" : "skin", color: (u, w, px, y) => dim(stocking && y < (stocking.to ?? 1) ? stocking.color : skin, (1 - 0.24 * bump(u, d > 0 ? 0.75 : 0.25, 0.24) * ease(y, 0.2, 0.5)) * (1 + 0.1 * bump(y, KNEE + 0.01, 0.03) * Math.cos(u * 6.28))) });
    }
  }
}

const SHOES = {
  oxford: { mat: "patent", sole: 0x14100e, thick: 0.012, heel: 0.01 }, loafer: { mat: "leather", sole: 0x1c1410, thick: 0.012, heel: 0.008 },
  sneaker: { mat: "satin", sole: 0xf6f2ea, thick: 0.024, heel: 0, laces: true }, heel: { mat: "patent", thick: 0.008, heel: 0.052, low: true },
  sandal: { mat: "skin", sole: 0x6a4426, thick: 0.014, heel: 0, low: true, straps: true }, boot: { mat: "leather", sole: 0x1a120e, thick: 0.014, heel: 0.018, shaft: 0.25 }, slipper: { mat: "cloth", sole: 0xe8e0d0, thick: 0.014, heel: 0, low: true }, bare: { mat: "skin", thick: 0.004, heel: 0, low: true },
};
function shoes(s, f, kind, color, o = {}) {
  const k = { ...SHOES[kind], ...o }; const { skin } = f.look; const upper = kind === "sandal" || kind === "bare" ? skin : color; const wide = (f.femme ? 0.88 : 1) * (0.7 + 0.3 * f.limb);
  const width = (t) => table([[0, 0], [0.04, 0.02], [0.14, 0.034], [0.36, 0.033], [0.66, 0.046], [0.86, 0.039], [0.96, 0.021], [1, 0]], t) * wide * (kind === "heel" && !k.block ? 1 - 0.25 * ease(t, 0.75, 1) : 1);
  const zOf = (t) => lerp(-0.066, 0.142, t); const rise = (t) => k.heel * (1 - ease(t, 0.16, kind === "heel" ? 0.68 : 0.4));
  const tall = (t) => table([[0, 0.035], [0.12, k.low ? 0.045 : 0.07], [0.34, k.low ? 0.05 : 0.072], [0.58, 0.05], [0.85, 0.031], [1, 0.008]], t);
  for (const d of [1, -1]) s.group({ at: [d * f.lx, 0, 0], rot: [0, d * 0.1, 0], bind: d > 0 ? B.footL : B.footR }, () => {
    s.grid(7, 8, (u, w) => { const a = u * Math.PI; const h = tall(w) * (kind === "heel" ? (w > 0.42 && w < 0.72 ? 0.55 : 0.9) : 1); return [Math.cos(a) * width(w) * (1 + 0.06 * Math.sin(a)), k.thick + rise(w) + Math.sin(a) ** 0.8 * h, zOf(w)]; },
      { mat: k.mat, face: [0, 1, 0], color: (u, w) => (kind === "heel" && w > 0.34 && w < 0.7 && Math.sin(u * 3.14) > 0.5 ? lin(skin) : k.cap && w > 0.76 ? lin(k.cap) : dim(upper, 0.8 + 0.2 * Math.sin(u * Math.PI))) });
    s.grid(14, 3, (u, w) => { const a = u * Math.PI * 2; const t = (1 - Math.cos(a)) / 2; const j = Math.round(w * 3); const edge = j === 1 || j === 2 ? 1.1 : 0; return [Math.sign(Math.sin(a)) * width(t) * edge, (j < 2 ? 0 : k.thick) + rise(t) - (kind === "heel" ? 0 : j < 2 ? rise(t) : 0), zOf(edge ? t : 0.5)]; }, { wrap: true, mat: "satin", color: k.sole ?? dim(color, 0.55) });
    if (kind === "heel") s.tube([[0, 0.058, -0.05], [0, 0.03, -0.054], [0, 0.002, -0.055]], (t) => lerp(0.014, k.block ? 0.012 : 0.0065, t), { seg: 6, steps: 3, color, mat: "patent" });
    if (k.laces) for (let i = 0; i < 3; i += 1) s.tube([[-0.02, 0.062 - i * 0.008, 0.028 + i * 0.02], [0, 0.079 - i * 0.012, 0.03 + i * 0.02], [0.02, 0.062 - i * 0.008, 0.028 + i * 0.02]], 0.0036, { seg: 4, steps: 3, color: k.lace ?? 0xffffff, mat: "cloth" });
    if (k.straps) { for (const z of [0.018, 0.076]) s.tube([[-0.047, 0.016, z], [-0.03, 0.058 - z * 0.24, z], [0, 0.074 - z * 0.38, z], [0.03, 0.058 - z * 0.24, z], [0.047, 0.016, z]].map(([x, y, q]) => [x * wide, y, q]), () => [0.012, 0.005], { seg: 5, steps: 8, color, mat: "leather", up: (x) => [x, 0.03, 0] }); }
    if (k.shaft) s.loft([[k.shaft, 0.05], [k.shaft + 0.004, 0.066], [k.shaft - 0.01, 0.068], [0.17, 0.06], [0.1, 0.05], [0.06, 0.047]].map(([y, q]) => [y, q * f.limb, q * 1.08 * f.limb, -0.005]), { seg: 12, mat: k.mat, color: (u, w) => dim(color, 0.85 + 0.2 * Math.abs(Math.sin(u * 12.6 + w * 5))), bind: d > 0 ? [B.shinL, 1] : [B.shinR, 1] });
  });
}

/** Neck and whatever skin the neckline shows. `low` is how far down. */
function chest(s, f, low = 0.9, span = null) {
  const { skin } = f.look; const r = (f.femme ? 0.047 : 0.058) * (0.6 + 0.4 * f.b);
  s.loft([[0.99, r * 1.3, r * 1.16, -0.006], [1.03, r * 1.06, r * 1.02, -0.006], [1.07, r, r, 0], [1.13, r * 1.02, r * 1.04, 0.004]], { seg: 12, mat: "skin", bind: neckBind, color: (u, w) => dim(skin, 0.86 - 0.3 * ease(w, 0.35, 1)) });
  if (low < 0.97) layer(s, f, { top: 1.02, bottom: low, lift: 0.0005, folds: 0, rows: Math.max(3, Math.ceil((1.02 - low) * 26)), seg: 22, mat: "skin", color: (a, y) => {
    let c = lin(skin);
    if (!f.femme) { c = mix(c, dim(skin, 0.7), bump(y, 0.815, 0.018) * bump(Math.abs(a), 0.5, 0.55) * 0.7 + bump(Math.abs(a), 0, 0.06) * bump(y, 0.76, 0.18) * 0.4); c = mix(c, dim(skin, 0.68), Math.abs(Math.sin(y * 52)) > 0.94 && y < 0.8 && Math.abs(a) < 0.45 && f.belly < 0.2 ? 0.35 : 0); }
    return mix(c, dim(skin, 0.72), bump(y, 0.985, 0.016) * bump(Math.abs(a), 0.55, 0.5) * 0.6);
  }, ...(span ? { span } : {}) });
}

/** Stand something on the body at angle `a`: x across, z outward. */
function pin(s, f, a, y, lift, fn) {
  const p = on(f, a, y, lift); const q = on(f, a, y + 0.02, lift);
  s.group({ at: p, rot: [Math.atan2(Math.hypot(p[0], p[2]) - Math.hypot(q[0], q[2]), 0.02) * -1, a, 0] }, fn);
}
const button = (s, f, a, y, lift, color, r = 0.0095, mat = "metal") => pin(s, f, a, y, lift, () => s.ball([r, r, r * 0.5], { seg: 7, rows: 4, color, mat }));
const badge = (s, f, a, y, lift, w, h, color, mat = "metal") => pin(s, f, a, y, lift, () => s.box(w, h, 0.007, { color, mat }));
/** A strap or chain lying on the body through [angle, height] points. */
const strap = (s, f, points, lift, r, o) => s.tube(points.map(([a, y]) => on(f, a, y, lift)), r, { seg: 5, up: (x, y, z) => [x, 0, z], bind: hang, ...o });

function shirtCollar(s, f, color, spread = 0.7, open = false) {
  const r = f.femme ? 0.062 : 0.073;
  for (const d of [-1, 1]) s.grid(4, 3, (u, w) => {
    const a = lerp(open ? 0.4 : 0.16, 1.5, u) * d; const inner = [Math.sin(a) * (r + 0.004), 1.04 - (open ? 0.014 * (1 - u) : 0), Math.cos(a) * (r + 0.004) - 0.004];
    const outer = on(f, a * (open ? 0.9 : 0.8), 0.995 - (0.034 * (1 - u) + 0.004) * spread, open ? 0.024 : 0.018);
    return inner.map((v, i) => lerp(v, outer[i], w) + (i ? 0.006 * Math.sin(w * 3.1) : 0));
  }, { color: (u, w) => dim(color, 1 - 0.14 * w), face: [0, 0.4, 1] });
  s.loft([[1.0, r + 0.012, r + 0.01, -0.006], [1.042, r, r, -0.002], [1.044, r - 0.01, r - 0.01, -0.002]], { seg: 14, color: dim(color, 0.92) });
}
function tie(s, f, color, { pattern = 0, low = 0.7, lift = 0.012 } = {}) {
  const stripe = (w) => (pattern === 1 ? (Math.sin(w * 60) > 0.3 ? mix(color, 0xffffff, 0.45) : lin(color)) : pattern === 2 ? mix(color, 0x000000, 0.4 * (Math.sin(w * 46) > 0)) : lin(color));
  s.ball([0.021, 0.018, 0.013], { at: on(f, 0, 0.982, 0.027), seg: 8, color: dim(color, 0.86), mat: "satin" });
  s.grid(4, 12, (u, w) => { const y = lerp(0.968, low, w); const wide = w > 0.95 ? 0 : lerp(0.014, 0.033, w); const p = on(f, 0, y, lift + 0.004 * Math.sin(u * Math.PI) + 0.012 * (1 - w) ** 3); return [(u - 0.5) * 2 * wide, w > 0.95 ? y : y + (w > 0.85 ? 0.006 : 0), p[2]]; }, { mat: "satin", face: [0, 0, 1], bind: B.torso, color: (u, w) => dim(stripe(w + (u - 0.5) * 0.12), 0.85 + 0.2 * Math.sin(u * 3.14)) });
}
function bow(s, f, color, k = 1) {
  const [, y, z] = on(f, 0, 0.982, 0.034);
  s.group({ at: [0, y, z], scale: k }, () => {
    for (const d of [-1, 1]) s.grid(8, 4, (u, w) => { const a = u * Math.PI * 2; const r = table([[0, 0.005], [0.5, 0.02], [0.85, 0.026], [1, 0.016]], w); return [d * lerp(0.004, 0.05, w), Math.sin(a) * r, Math.cos(a) * r * 0.42]; }, { wrap: true, color: (u) => dim(color, 0.8 + 0.25 * Math.sin(u * 6.28)), mat: "satin" });
    s.ball([0.012, 0.013, 0.012], { seg: 7, color: dim(color, 0.8), mat: "satin" });
  });
}
const belt = (s, f, y, color, buckle = 0xd8c08a, lift = 0.012, h = 0.015) => {
  s.grid(22, 3, (u, w) => { const j = Math.round(w * 3); return on(f, u * Math.PI * 2, y + (j < 2 ? h : -h), lift + (j === 1 || j === 2 ? 0.007 : 0)); }, { wrap: true, color, mat: "leather", bind: hang });
  if (buckle != null) pin(s, f, 0, y, lift + 0.01, () => s.box(0.036, h * 2.3, 0.008, { color: buckle, mat: "metal" }));
};

/** A tailored coat over a shirt front: lapels, collar, pockets, buttons. */
function jacket(s, f, { color, lapel = null, lapelMat = "wool", mat = "wool", hem = 0.445, button: close = 0.72, shirt = 0xf6f1e8, buttons = 0x17141a, n = 2, wide = 1, shawl = false, square = null, cuffs = 0xf6f1e8, double = false, pattern = null, lift = 0.017, pockets = true, sleeve = {} }) {
  const lap = lapel ?? (lin(color)[1] < 0.045 ? mix(color, 0xa8b0d0, 0.1) : dim(color, 0.72));
  if (shirt != null) layer(s, f, { top: 1.012, bottom: 0.56, span: 0.85, lift: 0.005, folds: 0.3, seg: 10, rows: 8, color: (a, y) => (y > close - 0.045 ? shirt : dim(color, 0.55)) });
  const open = (y) => (y > close ? 0.03 + 0.56 * ((y - close) / (1 - close)) ** 0.85 : 0.03 + (close - y) * (double ? 0.05 : 0.42));
  layer(s, f, { top: 1.0, bottom: hem, open, lift: (y) => lift + 0.012 * (1 - ease(y, 0.46, 0.62)), color: pattern ?? color, mat, rows: 12, seg: 26, folds: 0.8 });
  const reach = shawl ? (y) => 0.02 + 0.26 * bump(y, 0.89, 0.19) : (y) => (y > 0.915 && y < 0.94 ? 0.13 : 0.03 + 0.34 * bump(y, 0.905, 0.2));
  for (const d of [-1, 1]) {
    const ys = [close - 0.015, 0.76, 0.81, 0.86, 0.9, 0.914, 0.928, 0.955, 0.985, 1.008].map((y) => Math.max(y, close - 0.015));
    s.grid(3, ys.length - 1, (u, w) => { const y = ys[Math.round(w * (ys.length - 1))]; return on(f, d * (open(y) - 0.02 + u * reach(y) * wide), y, lift + 0.004 + 0.008 * Math.sin(u * Math.PI * 0.8 + 0.3)); }, { mat: lapelMat, face: [0, 0, 1], bind: B.torso, color: (u, w) => dim(lap, 0.84 + 0.3 * u) });
    if (pockets) pin(s, f, d * 0.82, 0.575, lift + 0.012, () => s.box(0.075, 0.022, 0.008, { color: dim(color, 0.76), mat, bind: hang }));
  }
  s.tube([0.5, 1, 1.7, 2.5, 3.14, 3.78, 4.58, 5.28, 5.78].map((a) => [Math.sin(a) * (f.femme ? 0.078 : 0.09), 1.012 + 0.014 * (Math.cos(a) < 0 ? 1 : 0.2), Math.cos(a) * 0.078 - 0.008]), () => [0.021, 0.008], { seg: 6, steps: 18, color: lap, mat: lapelMat, up: (x, y, z) => [x, 0.05, z] });
  for (let i = 0; i < n; i += 1) for (const d of double ? [-1, 1] : [1]) button(s, f, d * (double ? 0.24 : 0.07 + i * 0.03), close - 0.012 - i * 0.062, lift + 0.01, buttons, 0.0095, "satin");
  if (square != null) pin(s, f, 0.66, 0.862, lift + 0.012, () => { s.box(0.05, 0.007, 0.006, { color: dim(color, 0.7), mat }); for (const i of [-1, 0, 1]) s.ball([0.01, 0.018, 0.005], { at: [i * 0.012, 0.012, 0], rot: [0, 0, -i * 0.4], seg: 6, rows: 4, color: square, mat: "satin" }); });
  sleeves(s, f, { color: pattern ? (u, y) => pattern(u * 6.28, y) : color, mat, loose: 0.008, ...sleeve });
  if (cuffs != null) for (const d of [-1, 1]) s.loft([[0.614, 0.036], [0.6, 0.04], [0.598, 0.03]].map(([y, r]) => [y, r * f.limb * (f.femme ? 0.85 : 1), r * 1.05 * f.limb, 0.006, d * f.sx]), { seg: 12, color: cuffs, bind: d > 0 ? B.foreL : B.foreR });
}
/** A pulled-on top: tee, polo, jumper. */
function top(s, f, { color, hem = 0.5, sleeve = 0.845, lift = 0.012, loose = 0.013, neck = 1.012, mat = "cloth", trim = null, folds = 1, sleeveColor = color, cuff = trim, paint = null, stripe = null, hard = false }) {
  layer(s, f, { top: neck, bottom: hem, lift: (y) => lift + 0.012 * (1 - ease(y, 0.5, 0.64)), color: paint ?? color, mat, folds, ...(hard ? { hard: true, rows: 15 } : {}) });
  if (trim != null) s.tube([0, 1, 2, 3, 4, 5, 6, 7].map((i) => on(f, i * 0.785, neck - 0.008 - 0.012 * Math.cos(i * 0.785), lift - 0.004)), 0.008, { closed: true, seg: 5, steps: 18, color: trim, mat });
  sleeves(s, f, { to: sleeve, color: sleeveColor, mat, loose, cuff, stripe });
}

/** Bodice and skirt in one. */
function dress(s, f, { color, hem = 0.3, flare = 0.06, waist = 0.68, pleats = 9, depth = 0.012, neck = "sweet", mat = "satin", skirtMat = mat, sash = null, train = 0, paint = null, tiers = 0, low = null }) {
  const line = { sweet: (a) => 0.9 + 0.022 * bump(Math.abs(a), 0.5, 0.42) - 0.012 * bump(Math.abs(a), 0, 0.2) - 0.02 * ease(Math.abs(a), 1.4, 2.6), scoop: (a) => 0.965 - 0.07 * bump(a, 0, 0.8) - 0.02 * ease(Math.abs(a), 1.6, 2.6), high: () => 1.014, vee: (a) => 0.985 - 0.15 * bump(a, 0, 0.5) - 0.05 * ease(Math.abs(a), 1.8, 2.8) }[neck];
  const c = paint ?? (() => lin(color));
  layer(s, f, { neck: line, top: 0.95, bottom: waist, lift: 0.007, color: (a, y, u, w) => dim(c(a, y), w < 0.12 ? 1.25 : 1), mat, rows: 8, folds: 0.5 });
  const rows = hem < 0.2 ? 10 : 7;
  s.grid(36, rows, (u, w) => {
    const a = u * Math.PI * 2; const y = lerp(waist + 0.006, hem, w); const t = w ** 0.9; const p = on(f, a, Math.max(y, 0.5), 0.009);
    const fold = depth * ease(w, 0.12, 1) * (Math.sin(a * pleats) + 0.35 * Math.sin(a * (pleats * 2 + 1) + 1)); const out = flare * t + fold + (tiers ? 0.016 * ((w * tiers) % 1) : 0);
    const len = Math.hypot(p[0], p[2]) || 1;
    return [p[0] * (1 + out / len), y + (low ? low(a) * w : 0), p[2] * (1 + out / len) - (Math.cos(a) < 0 ? train * t * t * -Math.cos(a) : 0)];
  }, { wrap: true, mat: skirtMat, bind: hang, color: (u, w, x, y, z) => { const a = u * Math.PI * 2; return dim(c(a, y, w), 0.94 + 0.2 * ease(w, 0.12, 0.7) * Math.sin(a * pleats) - 0.2 * bump(w, 0, 0.12) + (tiers ? 0.16 * ((w * tiers) % 1) : 0)); } });
  if (sash != null) belt(s, f, waist + 0.004, sash, null, 0.008, 0.014);
}
const straps = (s, f, color, kind) => {
  if (kind === "halter") for (const d of [-1, 1]) strap(s, f, [[d * 0.5, 0.905], [d * 0.55, 0.95], [d * 0.8, 1.0], [d * 1.6, 1.034]], 0.006, () => [0.013, 0.004], { steps: 8, color, mat: "satin" });
  else if (kind === "one") strap(s, f, [[0.6, 0.9], [0.95, 0.955], [1.4, 0.985], [2.2, 0.95], [2.6, 0.88]], 0.008, () => [0.03, 0.005], { steps: 10, color, mat: "satin" });
  else if (kind === "thin") for (const d of [-1, 1]) strap(s, f, [[d * 0.55, 0.905], [d * 0.85, 0.96], [d * 1.35, 0.985], [d * 2.1, 0.95], [d * 2.6, 0.88]], 0.004, () => [0.007, 0.004], { steps: 10, color, mat: "satin" });
  else if (kind === "off") for (const d of [-1, 1]) s.tube([[0, 0.905, 0.115], [d * 0.1, 0.92, 0.108], [d * (f.sx + 0.03), 0.905, 0.05], [d * (f.sx + 0.045), 0.9, -0.01], [d * (f.sx + 0.01), 0.905, -0.07], [d * 0.08, 0.9, -0.1]], () => [0.024, 0.008], { seg: 6, steps: 14, color, mat: "satin", up: (x, y, z) => [x, 0, z] });
};
function necklace(s, f, color, stones = 0) {
  const at = (a) => on(f, a, 0.972 - 0.03 * bump(a, 0, 0.9), 0.006);
  s.tube([-2.2, -1.4, -0.8, -0.3, 0, 0.3, 0.8, 1.4, 2.2].map(at), 0.0042, { seg: 5, steps: 16, color, mat: "metal" });
  for (let i = 0; i < stones; i += 1) { const a = (i - (stones - 1) / 2) * 0.24; s.ball(0.0085 - Math.abs(a) * 0.004, { at: [at(a)[0], at(a)[1] - 0.008, at(a)[2] + 0.002], seg: 6, color: 0xeaf6ff, mat: "spark" }); }
  if (!stones) s.ball([0.01, 0.013, 0.006], { at: [0, at(0)[1] - 0.014, at(0)[2]], seg: 7, color, mat: "metal" });
}
/** Points of light sewn on from the bodice down. */
const glitter = (s, f, n, color, low) => { for (let i = 0; i < n; i += 1) { const y = lerp(0.9, low, (i / n) ** 1.3); pin(s, f, i * 2.4, Math.max(0.5, y), 0.012 + 0.12 * Math.max(0, 0.6 - y), () => s.ball([0.0065, 0.0065, 0.004], { at: [0, Math.min(0, y - 0.5), 0], seg: 4, rows: 2, color, mat: "spark" })); } };
/** Hibiscus and leaves scattered over a shirt. */
function print(s, f, colors, n, { lift = 0.022, low = 0.52, high = 0.94, gap = 0.2, sleeve = true } = {}) {
  const flower = (r, c, turn) => s.grid(10, 2, (u, w) => { const a = u * Math.PI * 2; const q = [0, 0.3, 0.66 + 0.36 * Math.abs(Math.cos(a * 2.5))][Math.round(w * 2)] * r; return [Math.sin(a + turn) * q, Math.cos(a + turn) * q, 0.004 * (1 - w)]; }, { wrap: true, face: s.out, color: (u, w) => (w < 0.1 ? lin(0xffe08a) : w < 0.6 ? dim(c, 0.8) : lin(c)) });
  const leaf = (r, turn) => s.grid(2, 3, (u, w) => { const k = Math.sin(Math.PI * w) * r * 0.32 * (u - 0.5) * 2; const l = (w - 0.5) * 2 * r; return [Math.cos(turn) * k - Math.sin(turn) * l, Math.sin(turn) * k + Math.cos(turn) * l, 0.003 * (1 - Math.abs(u - 0.5))]; }, { face: s.out, color: (u) => dim(colors[colors.length - 1], u === 0.5 ? 0.75 : 1) });
  for (let i = 0; i < n; i += 1) {
    const a = gap + 0.12 + ((i * 0.618 + f.rand() * 0.05) % 1) * (Math.PI * 2 - gap * 2 - 0.24); const y = lerp(low, high, (i * 0.377 + f.rand() * 0.08) % 1);
    pin(s, f, a, y, lift, () => { const turn = f.rand() * 6; if (i % 3 === 2) { leaf(0.034, turn); leaf(0.03, turn + 0.9); } else flower(0.026 + f.rand() * 0.008, colors[i % (colors.length - 1)], turn); });
  }
  if (sleeve) for (const d of [-1, 1]) for (let i = 0; i < 3; i += 1) { const a = d * (0.4 + i * 1.1); s.group({ at: [d * f.sx + Math.sin(a) * 0.068 * f.limb, 0.915 - (i % 2) * 0.035, Math.cos(a) * 0.072 * f.limb + 0.006], rot: [0, a, 0], bind: d > 0 ? B.armL : B.armR }, () => flower(0.024, colors[(i + 1) % (colors.length - 1)], i)); }
}
const apron = (s, f, color, { hem = 0.22, topY = 0.66, bib = null, lift = 0.026, span = 1.15, flare = 0.02 } = {}) => {
  s.grid(12, 8, (u, w) => { const a = lerp(-span, span, u); const y = lerp(topY, hem, w); const p = on(f, a, Math.max(y, 0.5), lift + flare * w + 0.004 * Math.sin(a * 9) * w); return [p[0], y, p[2]]; }, { color: (u, w) => dim(color, 0.92 + 0.12 * Math.sin(u * 26) * w - (w > 0.93 ? 0.15 : 0)), face: [0, 0, 1], bind: hang });
  if (bib) { s.grid(6, 4, (u, w) => on(f, lerp(-0.62, 0.62, u) * (1 - 0.15 * (1 - w)), lerp(bib, topY, w), lift - 0.006), { color, face: [0, 0, 1], bind: B.torso }); for (const d of [-1, 1]) strap(s, f, [[d * 0.5, bib], [d * 0.75, 0.96], [d * 1.1, 1.0], [d * 2, 0.97], [d * 2.7, 0.8], [d * 2.9, 0.67]], lift - 0.004, () => [0.012, 0.004], { steps: 11, color }); }
  belt(s, f, topY, color, null, lift - 0.006, 0.012);
  for (const d of [-1, 1]) s.ball([0.036, 0.018, 0.01], { at: [d * 0.035, topY, on(f, Math.PI, topY, lift)[2] - 0.01], rot: [0, 0, d * 0.4], seg: 7, color, bind: B.torso });
};
const lanyard = (s, f, color, card = 0xffffff) => {
  for (const d of [-1, 1]) strap(s, f, [[d * 2.4, 1.0], [d * 1.2, 1.02], [d * 0.5, 0.96], [d * 0.16, 0.86], [d * 0.02, 0.79]], 0.024, () => [0.007, 0.003], { steps: 10, color, mat: "satin" });
  pin(s, f, 0, 0.752, 0.028, () => { s.box(0.062, 0.08, 0.007, { color: card, mat: "satin" }); s.box(0.062, 0.02, 0.0085, { at: [0, 0.03, 0], color, mat: "satin" }); s.box(0.024, 0.026, 0.0085, { at: [-0.012, -0.004, 0], color: 0xb08a6a, mat: "satin" }); s.box(0.04, 0.005, 0.0085, { at: [0, -0.026, 0], color: 0x2a2a34, mat: "satin" }); });
};

const JEANS = [0x33415c, 0x26324a, 0x4a5f80, 0x20242e];
const KHAKI = [0xc9b48c, 0xb09a72, 0x8a8f78, 0x5b6474, 0xd8cdb4];

/** Everything below the chin. `grip` closes the right hand round what it holds. */
export function sculptBody(s, look, f) {
  const { color, accent, skin, outfit } = look; const dark = dim(color, 0.6); const { rand } = f; const pick = (list) => list[rand.pick % list.length];
  s.bind = B.torso;
  const grip = GRIPS.has(look.carry); const gripLeft = look.carry === "shopping" || look.carry === "broom";
  const hands = (o = {}) => arms(s, f, { grip, gripLeft, ...o });
  switch (outfit) {
    case "tux":
      chest(s, f, 1);
      jacket(s, f, { color, lapelMat: "silk", shawl: rand.pick % 3 === 0, square: 0xf6f1e8, button: 0.7, n: 1, buttons: 0x0c0a10 });
      for (let i = 0; i < 3; i += 1) for (const d of [-1, 1]) strap(s, f, [[d * (0.09 + i * 0.075), 0.945], [d * (0.08 + i * 0.045), 0.76]], 0.007, 0.0028, { seg: 4, steps: 2, color: 0xd9d2c6 });
      for (let i = 0; i < 3; i += 1) button(s, f, 0, 0.92 - i * 0.055, 0.009, 0x14121a, 0.007, "patent");
      shirtCollar(s, f, 0xf6f1e8); bow(s, f, accent === 0xe2ac4a || accent === 0xb3263e ? 0x0f0c14 : accent);
      legs(s, f, { color: dim(color, 0.8), mat: "wool", crisp: true, stripe: dim(color, 0.45) }); shoes(s, f, "oxford", 0x100e14); hands(); break;
    case "suit": case "concierge": {
      const crisp = outfit === "concierge"; const plaid = !crisp && rand.pick % 4 === 0; const pin2 = !crisp && rand.pick % 4 === 1;
      chest(s, f, f.femme ? 0.9 : 1);
      jacket(s, f, { color, lapel: crisp ? accent : null, lapelMat: crisp ? "satin" : "wool", square: crisp ? null : mix(accent, 0xffffff, 0.3), shirt: f.femme && !crisp ? mix(accent, 0xffffff, 0.6) : 0xf6f1e8, double: rand.pick % 7 === 3,
        pattern: plaid ? (a, y) => dim(color, 1 + 0.24 * (Math.abs(Math.sin(a * 8)) > 0.9) + 0.2 * (Math.abs(Math.sin(y * 60)) > 0.88)) : pin2 ? (a) => dim(color, Math.abs(Math.sin(a * 13)) > 0.93 ? 1.5 : 1) : null });
      shirtCollar(s, f, 0xf6f1e8, 1, f.femme && !crisp);
      if (crisp && f.femme) { s.tube([-1.6, -0.8, 0, 0.8, 1.6].map((a) => [Math.sin(a) * 0.075, 1.022, Math.cos(a) * 0.072]), 0.013, { seg: 6, steps: 10, color: accent, mat: "satin" }); for (const d of [-1, 1]) s.ball([0.018, 0.034, 0.008], { at: [d * 0.018, 0.985, 0.1], rot: [0.3, 0, d * 0.45], seg: 7, color: mix(accent, 0xffffff, 0.2), mat: "satin" }); }
      else if (!f.femme) tie(s, f, crisp ? dim(accent, 0.75) : accent, { pattern: rand.pick % 3 });
      if (crisp) { badge(s, f, -0.62, 0.86, 0.03, 0.052, 0.016, 0xe8c060); for (const d of [-1, 1]) pin(s, f, 0.42 + d * 0.05, 0.93, 0.034, () => s.box(0.006, 0.028, 0.006, { rot: [0, 0, d * 0.7], color: 0xffd98a, mat: "metal" })); }
      if (f.femme && crisp && rand.pick % 2) { dressSkirt(s, f, dim(color, 0.9)); legs(s, f, { stocking: { color: dim(skin, 0.62) } }); shoes(s, f, "heel", 0x17121a, { block: true }); }
      else { legs(s, f, { color: dim(color, 0.86), mat: "wool", crisp: true }); shoes(s, f, f.femme ? "heel" : "oxford", f.femme ? 0x17121a : pick([0x17121a, 0x4a2a1a, 0x17121a]), f.femme ? { block: true } : {}); }
      hands(); break;
    }
    case "dealer": case "server": {
      const shirt = outfit === "server" && rand.pick % 2 ? 0x1c1a22 : 0xf4efe6; const open = (y) => 0.02 + (y > 0.76 ? 0.75 * ((y - 0.76) / 0.24) ** 0.7 : (0.76 - y) * 0.35);
      chest(s, f, 1);
      layer(s, f, { top: 1.012, bottom: 0.53, lift: 0.008, color: shirt }); sleeves(s, f, { color: shirt, loose: 0.011, cuff: shirt });
      layer(s, f, { top: 0.985, bottom: 0.56, open, lift: (y) => 0.017 + 0.004 * (1 - ease(y, 0.55, 0.65)), shape: (a, y, w) => y - (w > 0.8 ? 0.045 * bump(front(a), 0, 0.5) * (w - 0.8) * 5 : 0) + 0.012 * bump(Math.abs(front(a)), 1.57, 0.5) * w, color: (a) => (Math.abs(a) > 1.45 ? dim(color, 0.62) : lin(color)), mat: "silk", folds: 0.4 });
      for (const d of [-1, 1]) { strap(s, f, [[d * open(0.75), 0.75], [d * open(0.82), 0.82], [d * open(0.89), 0.89], [d * open(0.95), 0.95], [d * open(0.985), 0.985]], 0.02, 0.005, { steps: 8, color: accent, mat: "satin" }); pin(s, f, d * 0.7, 0.655, 0.021, () => s.box(0.05, 0.01, 0.006, { color: dim(color, 0.5), mat: "satin" })); s.loft([[0.862, 0.06], [0.862, 0.066], [0.846, 0.066], [0.846, 0.058]].map(([y, r]) => [y, r * f.limb * (f.femme ? 0.85 : 1), r * 1.04 * f.limb * (f.femme ? 0.87 : 1), 0.006, d * f.sx]), { seg: 12, color: accent, mat: "satin", bind: d > 0 ? B.armL : B.armR }); }
      for (let i = 0; i < 4; i += 1) button(s, f, 0.03, 0.742 - i * 0.044, 0.024, PAL.goldLight, 0.0085);
      shirtCollar(s, f, shirt); bow(s, f, accent === PAL.gold ? 0x17121a : accent, 0.95);
      badge(s, f, 0.62, 0.862, 0.026, 0.058, 0.018, 0xf0c060);
      legs(s, f, { color: 0x1b1a22, mat: "wool", crisp: true }); shoes(s, f, "oxford", 0x121016);
      if (outfit === "server") { apron(s, f, shirt === 0xf4efe6 ? 0x1c1a22 : 0xf2ece0, { hem: 0.2, topY: 0.64 }); s.group({ bind: B.torso, at: [-0.1, 0.61, 0.17 + f.belly * 0.05], rot: [-0.1, -0.4, 0.1] }, () => { s.box(0.05, 0.07, 0.012, { color: 0x2a2028, mat: "leather" }); s.box(0.04, 0.05, 0.004, { at: [0, 0.018, 0.007], color: 0xfaf6ee }); }); }
      hands(); break;
    }
    case "gown": case "bride": {
      const bride = outfit === "bride"; const c = bride ? 0xf8f2e8 : color; const cut = pick(["halter", "one", "thin", "off"]); const sparkle = !bride && rand.pick % 5 > 1;
      chest(s, f, 0.84);
      dress(s, f, { color: c, hem: 0.034, flare: bride ? 0.2 : 0.09 + (rand.pick % 3) * 0.03, pleats: bride ? 13 : 8, depth: bride ? 0.02 : 0.013, neck: "sweet", waist: 0.67, mat: "satin", train: bride ? 0.22 : 0.05, sash: bride ? 0xe8dcc8 : accent,
        paint: (a, y) => (sparkle ? mix(color, dim(color, 0.45), ease(-y, -0.62, -0.05) * 0.85) : lin(c)) });
      if (sparkle || bride) glitter(s, f, bride ? 16 : 34, bride ? 0xffffff : mix(color, 0xffffff, 0.6), bride ? 0.62 : 0.3);
      straps(s, f, c, bride ? "off" : cut); necklace(s, f, bride ? 0xf0e8e0 : PAL.goldLight, bride || rand.pick % 2 ? 7 : 0);
      if (!bride && rand.pick % 6 === 0) arms(s, f, { from: 0.985, glove: accent, grip }); else arms(s, f, { from: 0.985, grip, gripLeft });
      for (const d of [-1, 1]) if (d > 0 || rand.pick % 2) s.loft([[0.632, 0.03], [0.632, 0.038], [0.618, 0.038], [0.618, 0.03]].map(([y, r]) => [y, r * 0.9 * f.limb, r * f.limb, 0.006, d * f.sx]), { seg: 10, color: PAL.goldLight, mat: "metal", bind: d > 0 ? B.foreL : B.foreR });
      if (bride && look.carry == null) bouquet(s, f, accent);
      legs(s, f, {}); shoes(s, f, "heel", bride ? 0xf4ece0 : accent); break;
    }
    case "cocktail": case "bridesmaid": case "sundress": {
      const maid = outfit === "bridesmaid"; const sun = outfit === "sundress"; const kind = rand.pick % 3; const petals = [mix(color, 0xffffff, 0.75), mix(accent, 0xffffff, 0.2), mix(color, 0x103018, 0.5)];
      chest(s, f, 0.84);
      dress(s, f, sun ? { color, hem: 0.24, flare: 0.1, pleats: 10, neck: "scoop", mat: "cloth", sash: accent, tiers: rand.pick % 2 ? 3 : 0 } : maid ? { color, hem: 0.3, flare: 0.09, pleats: 11, neck: "sweet", mat: "satin", sash: mix(color, 0xffffff, 0.4) }
        : [{ color, hem: 0.34, flare: 0.012, pleats: 5, depth: 0.004, neck: "vee", mat: "satin", sash: accent }, { color, hem: 0.33, flare: 0.1, pleats: 10, neck: "sweet", mat: "satin", sash: accent },
          { color, hem: 0.35, flare: 0.03, pleats: 18, depth: 0.004, neck: "scoop", mat: "satin", tiers: 4 }][kind]);
      if (!sun && !maid && kind === 2) glitter(s, f, 26, accent, 0.4);
      if (sun) print(s, f, petals, 13, { lift: 0.014, low: 0.7, high: 0.88, gap: 0, sleeve: false });
      straps(s, f, color, sun ? "thin" : maid ? "off" : ["thin", "one", "thin"][kind]); necklace(s, f, PAL.goldLight, kind === 1 ? 5 : 0);
      if (maid) sash(s, f, 0xffffff, accent);
      arms(s, f, { from: 0.985, grip, gripLeft });
      s.loft([[0.632, 0.029], [0.632, 0.037], [0.616, 0.037], [0.616, 0.029]].map(([y, r]) => [y, r * 0.92 * f.limb, r * f.limb, 0.006, f.sx]), { seg: 10, color: accent, mat: "metal", bind: B.foreL });
      legs(s, f, {}); shoes(s, f, sun ? "sandal" : "heel", sun ? 0x9a6a3a : accent); break;
    }
    case "polo": case "tee": case "jersey": case "bachelor": {
      const polo = outfit === "polo"; const jersey = outfit === "jersey"; const stag = outfit === "bachelor"; const light = mix(color, 0xffffff, 0.55); const style = rand.pick % 3;
      const striped = (polo || outfit === "tee") && style === 1;
      chest(s, f, f.femme && !polo ? 0.94 : 1);
      top(s, f, { color: stag ? 0x17151c : color, trim: polo ? null : jersey ? accent : dim(stag ? 0x17151c : color, 0.8), cuff: polo || jersey ? (jersey ? accent : light) : null, hem: 0.49, hard: striped, paint: striped ? (a, y, u, w) => (Math.floor(w * 15) % 4 < 2 ? lin(color) : light) : null });
      if (polo) { shirtCollar(s, f, light, 1.1, true); pin(s, f, 0, 0.945, 0.016, () => s.box(0.028, 0.085, 0.005, { color: dim(color, 0.88) })); for (const i of [0, 1]) button(s, f, 0, 0.965 - i * 0.034, 0.022, 0xf4efe6, 0.0065, "satin"); badge(s, f, 0.6, 0.885, 0.018, 0.02, 0.02, accent, "satin"); }
      if (outfit === "tee" && style !== 1) pin(s, f, 0, 0.85, 0.018, () => { if (style) { s.ball([0.05, 0.05, 0.004], { seg: 14, rows: 4, color: accent }); for (const i of [-1, 0, 1]) s.box(0.08 - Math.abs(i) * 0.02, 0.006, 0.008, { at: [0, i * 0.022 - 0.01, 0], color }); } else for (let i = 0; i < 5; i += 1) s.box(0.012, 0.03 + (i % 2) * 0.03, 0.006, { at: [(i - 2) * 0.022, 0, 0], color: i % 2 ? accent : light }); });
      if (jersey) { const n = 1 + (rand.pick % 9); for (const side of [0, Math.PI]) digit(s, f, side, 0.82, n, light); sleeveBands(s, f, light); }
      if (stag) { // A dinner jacket, printed on a T-shirt.
        layer(s, f, { top: 0.99, bottom: 0.72, span: 0.4, shape: (a, y) => y, lift: (y, a) => 0.018 + (Math.abs(a) > 0.06 + (y - 0.72) * 1.2 ? -0.02 : 0), folds: 0, seg: 12, rows: 6, color: 0xf6f1e8, bind: B.torso });
        for (const d of [-1, 1]) strap(s, f, [[d * 0.05, 0.72], [d * 0.24, 0.84], [d * 0.42, 0.96]], 0.02, () => [0.014, 0.003], { steps: 5, color: accent, mat: "cloth" });
        for (const i of [0, 1, 2]) button(s, f, 0, 0.87 - i * 0.05, 0.022, 0x17151c, 0.007, "cloth");
        pin(s, f, 0, 0.945, 0.024, () => { for (const d of [-1, 1]) s.ball([0.024, 0.015, 0.004], { at: [d * 0.022, 0, 0], rot: [0, 0, d * 0.25], seg: 6, rows: 4, color: accent }); });
      }
      const short = rand.pick % 4 === 0;
      if (f.femme && polo && rand.pick % 2) { dressSkirt(s, f, pick(KHAKI)); legs(s, f, {}); } else legs(s, f, short ? { to: 0.3, color: pick(KHAKI), loose: 0.014 } : { color: polo ? pick(KHAKI) : pick(JEANS), cuff: polo ? null : dim(pick(JEANS), 1.6) });
      if (polo) belt(s, f, 0.52, 0x4a2c1a, 0xd8d0c0, 0.004, 0.013);
      shoes(s, f, polo && !short && style === 0 ? "loafer" : "sneaker", polo && style === 0 ? 0x5a3420 : pick([0xf0ece4, 0x2c3448, color, 0xe8e4dc]), polo && style === 0 && !short ? {} : { lace: 0xffffff }); arms(s, f, { from: 0.87, grip, gripLeft }); break;
    }
    case "aloha": case "tourist": {
      const bright = [0xffe3a1, 0xff7f6e, 0xffffff, 0x2f9a6a]; const tourist = outfit === "tourist"; const open = (y) => 0.05 + 0.34 * ease(y, 0.86, 1) + (0.62 - Math.min(0.62, y)) * 0.5;
      chest(s, f, 0.88);
      layer(s, f, { top: 1.0, bottom: 0.53, lift: 0.006, color: tourist ? 0xf4efe6 : f.femme ? mix(accent, 0xffffff, 0.4) : 0xf4efe6, span: 0.6, seg: 8, rows: 6 });
      layer(s, f, { top: 1.0, bottom: 0.465, open, lift: (y) => 0.017 + 0.014 * (1 - ease(y, 0.48, 0.66)), color }); sleeves(s, f, { to: 0.845, color, loose: 0.017, flare: 0.006 });
      print(s, f, bright, 24, { lift: 0.03, low: 0.52 }); shirtCollar(s, f, color, 1.5, true);
      for (let i = 0; i < 4; i += 1) button(s, f, 0.08, 0.86 - i * 0.075, 0.026, 0xf4efe6, 0.0075, "satin");
      if (tourist) { bumBag(s, f, accent); if (look.carry !== "camera") lanyard(s, f, 0x3a3a44, 0xffe08a); }
      legs(s, f, { to: 0.31, color: pick([0xd8c6a0, 0x5b6474, 0xe8dcc4]), loose: 0.018, stocking: tourist ? { color: 0xf4f0e8, to: 0.17 } : null });
      shoes(s, f, "sandal", 0x6a4022, tourist ? {} : {}); arms(s, f, { from: 0.87, grip, gripLeft }); break;
    }
    case "swim": case "lifeguard": {
      const guard = outfit === "lifeguard"; const c = guard ? 0xd2342c : color; const light = mix(c, 0xffffff, 0.6);
      const vest = !guard && !f.femme && rand.pick % 2 ? mix(accent, 0xffffff, 0.12) : null; const loud = rand.pick % 3; const trunks = (a, y) => (guard ? lin(c) : [Math.abs(Math.sin(a * 6)) > 0.72, Math.abs(Math.sin(y * 62)) > 0.7, Math.sin(a * 7) * Math.sin(y * 70) > 0.35][loud] ? mix(accent, 0xffffff, 0.3) : lin(c));
      chest(s, f, 0.5);
      if (f.femme) {
        layer(s, f, { neck: (a) => 0.94 - 0.07 * bump(a, 0, 0.7) - 0.16 * ease(Math.abs(a), 1.5, 2.6), top: 0.94, bottom: 0.5, lift: 0.006, mat: "satin", folds: 0.2, color: (a, y) => (!guard && Math.abs(Math.sin(y * 34 + 1)) > 0.86 ? light : lin(c)) }); straps(s, f, c, "thin");
        if (!guard && rand.pick % 2) { s.grid(26, 6, (u, w) => { const a = u * Math.PI * 2; const y = lerp(0.6, 0.34 - 0.12 * Math.max(0, Math.sin(a)), w); const p = on(f, a, Math.max(0.5, y), 0.014 + 0.03 * w + 0.006 * Math.sin(a * 9) * w); return [p[0], y, p[2]]; }, { wrap: true, bind: hang, color: (u, w) => mix(accent, 0xffffff, 0.35 * Math.abs(Math.sin(w * 9 + u * 12))) }); s.ball([0.03, 0.02, 0.016], { at: on(f, 1.2, 0.59, 0.03), seg: 7, color: accent }); }
        else legs(s, f, { to: 0.45, color: c, mat: "satin", bare: false });
      } else {
        // Trunks up to the waist in a loud print; every other bather wears a rash vest, so a head above the water has a collar.
        layer(s, f, { top: 0.635, bottom: 0.47, lift: 0.012, rows: 6, color: trunks }); layer(s, f, { top: 0.642, bottom: 0.606, lift: 0.016, rows: 2, color: light });
        if (guard) layer(s, f, { neck: (a) => 0.97 - 0.08 * bump(a, 0, 0.8) - 0.14 * bump(Math.abs(a), 1.57, 0.5), top: 0.97, bottom: 0.58, lift: 0.01, color: 0xf6f1e8 });
        else if (vest) { layer(s, f, { top: 1.02, bottom: 0.6, lift: 0.008, mat: "satin", folds: 0.4, color: (a, y) => (Math.abs(y - 0.86) < 0.035 ? lin(c) : lin(vest)) }); sleeves(s, f, { to: 0.845, color: c, mat: "satin", loose: 0.004 }); }
        for (const d of [-1, 1]) s.tube([[d * 0.004, 0.618, on(f, 0, 0.618, 0.02)[2]], [d * 0.016, 0.58, on(f, 0, 0.58, 0.026)[2]], [d * 0.012, 0.545, on(f, 0, 0.55, 0.03)[2]]], 0.0036, { seg: 4, steps: 4, color: 0xffffff });
      }
      if (guard) { pin(s, f, 0.55, 0.87, 0.014, () => { s.box(0.036, 0.012, 0.005, { color: c === 0xd2342c && f.femme ? 0xffffff : c }); s.box(0.012, 0.036, 0.0052, { color: c === 0xd2342c && f.femme ? 0xffffff : c }); }); for (const d of [-1, 1]) strap(s, f, [[d * 2, 1.0], [d * 0.8, 0.98], [d * 0.1, 0.84]], 0.014, 0.0035, { steps: 7, color: 0xffd23a }); s.ball([0.016, 0.014, 0.012], { at: on(f, 0, 0.828, 0.024), seg: 7, color: 0xffd23a, mat: "metal" }); }
      if (!f.femme) legs(s, f, { to: 0.34, loose: 0.022, color: (u, y) => (Math.abs(y - 0.365) < 0.014 ? light : trunks(u * 6.28, y)) }); else legs(s, f, {});
      shoes(s, f, rand.pick % 3 ? "sandal" : "bare", rand.pick % 2 ? c : 0x2a2a34); arms(s, f, { from: vest && !guard ? 0.87 : 0.985, grip, gripLeft }); break;
    }
    case "boxer": {
      const trim = mix(accent, 0xffffff, 0.35); chest(s, f, 0.5);
      if (f.femme) { layer(s, f, { top: 0.95, bottom: 0.76, lift: 0.006, mat: "satin", folds: 0.2, color }); straps(s, f, color, "thin"); }
      layer(s, f, { top: 0.66, bottom: 0.47, lift: (y) => 0.012 + 0.014 * (1 - ease(y, 0.5, 0.6)), rows: 6, mat: "satin", color: (a, y) => lin(y > 0.605 ? trim : color) });
      legs(s, f, { to: 0.31, loose: 0.032, flare: 0.012, mat: "satin", color: (u, y, d) => (Math.abs(u - (d > 0 ? 0.25 : 0.75)) < 0.07 || y < 0.33 ? trim : lin(color)) }); shoes(s, f, "boot", 0xf0ece4, { shaft: 0.2, sole: color }); arms(s, f, { from: 0.985, grip: true, gripLeft: true });
      for (const d of [-1, 1]) s.group({ at: [d * f.sx, 0.56, 0.012], bind: d > 0 ? B.foreL : B.foreR }, () => { s.ball([0.082, 0.098, 0.092], { at: [0, -0.012, 0.012], seg: 14, rows: 9, color, mat: "patent" }); s.ball([0.034, 0.056, 0.04], { at: [-d * 0.062, 0.004, 0.046], seg: 9, rows: 6, color: dim(color, 0.88), mat: "patent" }); s.loft([[0.05, 0.056], [0.058, 0.064], [0.108, 0.058], [0.112, 0.045]].map(([y, r]) => [y, r, r]), { seg: 12, color: trim, mat: "satin" }); });
      break;
    }
    case "security":
      chest(s, f, 1); jacket(s, f, { color, shirt: 0x22242e, cuffs: null, n: 2, button: 0.71 }); shirtCollar(s, f, 0x22242e); tie(s, f, 0x0e0e14, { low: 0.72 });
      pin(s, f, 0.62, 0.862, 0.032, () => { s.ball([0.026, 0.03, 0.006], { seg: 6, rows: 4, color: 0xf0c060, mat: "metal" }); s.ball([0.012, 0.012, 0.009], { seg: 8, rows: 4, color: 0x2a3a6a, mat: "satin" }); });
      s.tube([[0.19, 1.27, -0.02], [0.17, 1.18, -0.07], [0.1, 1.09, -0.085], [0.07, 1.03, -0.085]], 0.0045, { seg: 5, steps: 10, color: 0xe8e4dc, mat: "satin", bind: neckBind });
      s.box(0.036, 0.07, 0.028, { at: on(f, -1.35, 0.55, 0.042), rot: [0, -1.35, 0], color: 0x15151c, mat: "satin", bind: hang }); s.tube([on(f, -1.35, 0.58, 0.042), on(f, -1.35, 0.63, 0.044)], 0.004, { seg: 4, steps: 2, color: 0x15151c });
      legs(s, f, { color: dim(color, 0.85), mat: "wool", crisp: true }); shoes(s, f, "oxford", 0x101016); hands(); break;
    case "valet":
      chest(s, f, 1);
      layer(s, f, { top: 1.03, bottom: 0.52, lift: (y) => 0.015 + 0.004 * (1 - ease(y, 0.52, 0.6)), color, mat: "wool", folds: 0.5, shape: (a, y, w) => y - (w > 0.85 ? 0.03 * bump(a, 0, 0.5) : 0) }); sleeves(s, f, { color, mat: "wool", loose: 0.008, cuff: 0xf0c060, cuffMat: "metal" });
      for (const d of [-1, 1]) {
        for (let i = 0; i < 5; i += 1) button(s, f, d * (0.3 + i * 0.012), 0.92 - i * 0.075, 0.02, PAL.goldLight, 0.0105);
        strap(s, f, [[d * 0.42, 0.97], [d * 0.44, 0.78], [d * 0.34, 0.6]], 0.017, 0.0045, { steps: 8, color: 0xf0c060, mat: "metal" });
        s.group({ at: [d * (f.sx - 0.012), 0.995, 0.005], rot: [0, 0, d * -0.3] }, () => { s.box(0.085, 0.014, 0.07, { color: 0xf0c060, mat: "metal" }); for (let i = 0; i < 5; i += 1) s.tube([[d * 0.043, 0, (i - 2) * 0.014], [d * 0.05, -0.03, (i - 2) * 0.015]], 0.0045, { seg: 4, steps: 1, color: 0xd8a040, mat: "metal" }); });
      }
      s.tube([0, 1, 2, 3, 4, 5].map((i) => [Math.sin(i * 1.047) * 0.077, 1.036, Math.cos(i * 1.047) * 0.075 - 0.004]), 0.007, { closed: true, seg: 5, steps: 16, color: 0xf0c060, mat: "metal" });
      belt(s, f, 0.555, 0x17121a, 0xf0c060, 0.02, 0.012); legs(s, f, { color: dim(color, 0.42), mat: "wool", stripe: 0xd8a040, crisp: true }); shoes(s, f, "oxford", 0x100e14); hands({ glove: 0xf6f2ea }); break;
    case "chef": {
      const white = look.color && lin(look.color)[1] > 0.6 ? color : 0xf5f2ec;
      chest(s, f, 1); layer(s, f, { top: 1.022, bottom: 0.47, lift: (y) => 0.015 + 0.012 * (1 - ease(y, 0.5, 0.62)), color: (a) => dim(white, Math.abs(a - 0.5) < 0.07 ? 0.8 : 1) }); sleeves(s, f, { to: 0.66, color: white, loose: 0.012, cuff: white });
      for (let i = 0; i < 4; i += 1) for (const a of [-0.42, 0.34]) button(s, f, a, 0.93 - i * 0.07, 0.021, 0x2a2a30, 0.0085, "satin");
      s.tube([0, 1, 2, 3, 4, 5].map((i) => [Math.sin(i * 1.047) * 0.08, 1.022, Math.cos(i * 1.047) * 0.077]), 0.017, { closed: true, seg: 6, steps: 16, color: accent, mat: "cloth" }); for (const d of [-1, 1]) s.ball([0.016, 0.036, 0.009], { at: [d * 0.02, 0.98, 0.112], rot: [0.3, 0, d * 0.4], seg: 6, color: accent });
      apron(s, f, white === 0xf5f2ec ? mix(accent, 0x1a1a22, 0.5) : white, { hem: 0.24, topY: 0.61 });
      legs(s, f, { hard: true, color: (u, y) => ((Math.floor(u * 16) + Math.floor(y * 26)) % 2 ? lin(0x3c3f4a) : lin(0xd8d4cc)), loose: 0.008 }); shoes(s, f, "loafer", 0x1a1a22); arms(s, f, { from: 0.69, grip, gripLeft }); break;
    }
    case "hoodie": {
      const zip = rand.pick % 3 === 0;
      chest(s, f, 1); layer(s, f, { top: 1.012, bottom: 0.485, lift: (y, a) => 0.024 + 0.012 * bump(y, 0.57, 0.08) + 0.004 * Math.sin(a * 5 + y * 20), color, folds: 1.5 });
      layer(s, f, { top: 0.515, bottom: 0.475, rows: 2, lift: 0.021, color: (a) => dim(color, 0.72 + 0.12 * Math.sin(a * 60)), folds: 0, seg: 32 }); sleeves(s, f, { color, loose: 0.018, cuff: dim(color, 0.74) });
      // Hood lying on the shoulders.
      s.grid(18, 8, (u, w) => { const a = u * Math.PI * 2; const back = Math.max(0, -Math.cos(a)); const b = w * Math.PI * 2; const r = 0.022 + 0.026 * back; const R = 0.088 + 0.022 * back; return [Math.sin(a) * (R + Math.cos(b) * r), 1.012 + Math.sin(b) * r * 1.15 + 0.03 * back - 0.03 * Math.max(0, Math.cos(a)), Math.cos(a) * (R + Math.cos(b) * r) - 0.012 - 0.03 * back]; }, { wrap: true, color: (u, w) => dim(color, 0.76 + 0.2 * Math.sin(w * 6.28)) });
      layer(s, f, { top: 0.665, bottom: 0.535, span: 0.72, lift: (y, a) => 0.046 - 0.016 * (Math.abs(a) / 0.72) ** 4, shape: (a, y, w) => y - (1 - w) * 0.03 * (Math.abs(a) / 0.72) ** 2, rows: 3, seg: 10, color: dim(color, 0.88), folds: 0 });
      if (zip) strap(s, f, [[0, 0.98], [0, 0.8], [0, 0.66]], 0.03, 0.005, { steps: 5, color: 0xd8dce4, mat: "metal" }); else pin(s, f, 0, 0.83, 0.031, () => { for (let i = 0; i < 6; i += 1) s.box(0.018, 0.034, 0.005, { at: [(i - 2.5) * 0.024, 0, -0.0015 * (i - 2.5) ** 2], color: mix(accent, 0xffffff, 0.15) }); s.box(0.15, 0.007, 0.005, { at: [0, -0.034, -0.004], color: mix(accent, 0xffffff, 0.15) }); });
      for (const d of [-1, 1]) s.tube([[d * 0.03, 0.985, 0.112], [d * 0.034, 0.93, 0.158], [d * 0.032, 0.88, 0.17]], 0.0042, { seg: 4, steps: 5, color: 0xf4f0e8 });
      legs(s, f, { color: pick(JEANS), cuff: dim(pick(JEANS), 1.5), loose: 0.006 }); shoes(s, f, "sneaker", pick([0xf0ece4, accent, 0x22242e])); hands(); break;
    }
    case "showgirl": {
      chest(s, f, 0.84); layer(s, f, { neck: (a) => 0.9 + 0.024 * bump(Math.abs(a), 0.5, 0.42) - 0.12 * ease(Math.abs(a), 1.6, 2.6), top: 0.9, bottom: 0.49, lift: 0.008, folds: 0, mat: "sequin", seg: 30, rows: 14, color: (a, y) => mix(color, Math.abs(a) < 0.5 - Math.abs(y - 0.75) ? accent : 0xffffff, Math.abs(a) < 0.5 - Math.abs(y - 0.75) ? 0.75 : 0.25 * Math.abs(Math.sin(a * 21) * Math.sin(y * 110))) });
      belt(s, f, 0.575, 0xf0c060, 0xffe8b0, 0.012, 0.014); for (let i = 0; i < 12; i += 1) { const a = i * 0.524; const p = on(f, a, 0.56, 0.02); s.tube([p, [p[0] * 1.12, 0.5, p[2] * 1.12], [p[0] * 1.14, 0.44, p[2] * 1.14]], 0.005, { seg: 4, steps: 3, color: PAL.goldLight, mat: "metal", bind: hang }); s.ball(0.011, { at: [p[0] * 1.14, 0.43, p[2] * 1.14], seg: 6, color: accent, mat: "spark", bind: hang }); }
      for (let i = 0; i < 11; i += 1) { const a = (i - 5) * 0.25; const len = 0.55 - Math.abs(i - 5) * 0.03; const p = (t, b) => [Math.sin(a) * len * t * 1.05, 0.62 + Math.cos(a) * len * t, -0.13 - b]; s.tube([p(0, 0), p(0.4, 0.07), p(0.8, 0.12), p(1, 0.2), p(0.98, 0.27)], (t) => [0.07 * Math.sin(Math.PI * (0.1 + t * 0.76)) ** 0.8, 0.01], { seg: 5, steps: 6, up: () => [0, 0.1, 1], bind: B.torso, color: (u, w) => mix(mix(color, i % 2 ? 0xffffff : accent, w * 0.6), 0x000000, 0.22 * Math.abs(Math.sin(w * 22))) }); }
      necklace(s, f, PAL.goldLight, 9); arms(s, f, { from: 0.985, glove: mix(color, 0x000000, 0.1), grip }); legs(s, f, { stocking: { color: mix(skin, 0xffe8d8, 0.12) } }); shoes(s, f, "heel", 0xf0c060); break;
    }
    case "biker": {
      const c = lin(color)[0] < 0.12 ? color : 0x1b1a20;
      chest(s, f, 1); layer(s, f, { top: 1.01, bottom: 0.52, lift: 0.006, color: pick([0xd8d4cc, 0x8a2c34, 0x3a3a44]), rows: 7 });
      const open = (y) => 0.16 + 0.5 * ease(y, 0.66, 1); layer(s, f, { top: 1.0, bottom: 0.505, open, lift: (y) => 0.021 + 0.014 * (1 - ease(y, 0.51, 0.62)), color: c, mat: "leather", folds: 1.2 }); sleeves(s, f, { color: c, mat: "leather", loose: 0.012, cuff: dim(c, 0.7), cuffMat: "leather" });
      for (const d of [-1, 1]) { strap(s, f, [[d * open(0.53), 0.53], [d * open(0.7), 0.7], [d * open(0.85), 0.85], [d * open(0.98), 0.98]], 0.026, 0.0045, { steps: 9, color: 0xd8dce4, mat: "metal" }); s.grid(3, 4, (u, w) => on(f, d * (open(lerp(0.8, 1, w)) + u * 0.36 * Math.sin(Math.PI * clamp(w * 0.85 + 0.1, 0, 1))), lerp(0.8, 1, w), 0.026 + 0.008 * Math.sin(u * 3)), { face: [0, 0, 1], color: dim(c, 1.6), mat: "leather" }); strap(s, f, [[d * 0.75, 0.7], [d * 0.95, 0.63]], 0.025, 0.004, { steps: 3, color: 0xd8dce4, mat: "metal" }); s.box(0.07, 0.01, 0.05, { at: [d * (f.sx - 0.032), 0.99, 0], rot: [0, 0, d * -0.42], color: dim(c, 1.5), mat: "leather" }); }
      belt(s, f, 0.525, 0x2a1810, 0xe8e2d8, 0.013, 0.014); legs(s, f, { color: 0x20242e, mat: "cloth" }); shoes(s, f, "boot", 0x17121a, { shaft: null }); hands(); break;
    }
    case "robe": {
      const open = (y) => (y > 0.86 ? 0.02 + 0.3 * ((y - 0.86) / 0.14) : 0.02 + Math.max(0, 0.7 - y) * 0.25); const light = mix(color, 0xffffff, 0.35);
      chest(s, f, 0.72); layer(s, f, { top: 1.0, bottom: 0.67, open, lift: 0.02, color, folds: 1.4 });
      s.grid(30, 8, (u, w) => { const y = lerp(0.675, 0.2, w); const g = open(y); const a = lerp(g, Math.PI * 2 - g, u); const p = on(f, a, Math.max(0.5, y), 0.022 + 0.03 * w + 0.008 * w * Math.sin(a * 8)); return [p[0], y, p[2]]; }, { bind: hang, color: (u, w) => dim(color, 0.95 + 0.12 * w * Math.sin(u * 50) - (w > 0.93 ? 0.12 : 0)) });
      for (const d of [-1, 1]) strap(s, f, [[d * 2.4, 1.01], [d * 1.2, 1.01], [d * 0.4, 0.965], [d * 0.16, 0.88], [d * 0.05, 0.7]], 0.026, () => [0.027, 0.01], { seg: 6, steps: 12, color: light });
      belt(s, f, 0.68, accent, null, 0.024, 0.018); for (const d of [-1, 1]) s.tube([[0.04, 0.68, on(f, 0.2, 0.68, 0.045)[2]], [0.04 + d * 0.022, 0.6, on(f, 0.2, 0.6, 0.05)[2]], [0.04 + d * 0.026, 0.5, on(f, 0.2, 0.5, 0.055)[2]]], () => [0.012, 0.006], { seg: 5, steps: 6, color: accent, up: () => [0, 0, 1], bind: hang });
      sleeves(s, f, { to: 0.65, color, loose: 0.02, flare: 0.012, cuff: light }); arms(s, f, { from: 0.68, grip, gripLeft }); legs(s, f, {}); shoes(s, f, "slipper", light); break;
    }
    case "cowboy": {
      const yoke = mix(color, 0x000000, 0.4); chest(s, f, 1);
      top(s, f, { color, sleeve: 0.612, cuff: yoke, hem: 0.52, loose: 0.009, paint: (a, y) => (y > 0.9 + 0.035 * Math.abs(Math.sin(a * 1.5)) ? yoke : dim(color, 1 + 0.14 * (Math.abs(Math.sin(a * 9)) > 0.88) + 0.14 * (Math.abs(Math.sin(y * 48)) > 0.88))) }); shirtCollar(s, f, yoke, 1.3, true);
      for (let i = 0; i < 6; i += 1) button(s, f, 0, 0.96 - i * 0.07, 0.016, 0xf6f1e8, 0.0075, "satin"); for (const d of [-1, 1]) { pin(s, f, d * 0.55, 0.85, 0.014, () => { s.box(0.062, 0.05, 0.006, { color: dim(color, 0.85) }); s.box(0.064, 0.018, 0.008, { at: [0, 0.02, 0.001], color: yoke }); }); strap(s, f, [[d * 0.6, 1.0], [d * 0.12, 0.95], [d * 0.08, 0.84]], 0.018, 0.0038, { steps: 7, color: 0x2a1810, mat: "leather" }); }
      s.ball([0.02, 0.024, 0.008], { at: on(f, 0, 0.945, 0.024), seg: 8, color: 0x3fb8b0, mat: "patent" });
      belt(s, f, 0.528, 0x5a3420, null, 0.029, 0.019); pin(s, f, 0, 0.528, 0.042, () => { s.ball([0.036, 0.026, 0.009], { seg: 12, rows: 5, color: 0xe8e2d8, mat: "metal" }); s.ball([0.018, 0.013, 0.013], { seg: 8, rows: 4, color: 0xf0c060, mat: "metal" }); });
      legs(s, f, { color: pick(JEANS), loose: 0.003, to: 0.17, bare: false }); shoes(s, f, "boot", 0x7a4526, { shaft: 0.225 }); hands(); break;
    }
    case "jumpsuit": {
      const c = color; const gem = (a, y, r, k, lift = 0.02) => pin(s, f, a, y, lift, () => s.ball([r, r, r * 0.6], { seg: 5, rows: 2, color: k, mat: "spark" })); const open = (y) => 0.02 + 0.5 * ease(y, 0.78, 1);
      chest(s, f, 0.78); layer(s, f, { top: 1.0, bottom: 0.5, open, lift: 0.012, color: c, mat: "satin" }); sleeves(s, f, { to: 0.63, color: c, mat: "satin", loose: 0.006, flare: 0.034, cuff: accent });
      // Winged collar.
      for (const d of [-1, 1]) s.grid(6, 3, (u, w) => { const a = lerp(0.42, 2.7, u) * d; const r = 0.08 + w * 0.05 + 0.012 * w * Math.cos(a); return [Math.sin(a) * r, lerp(0.985, 1.115 - 0.06 * (1 - u) ** 2, w), Math.cos(a) * r - 0.012]; }, { color: (u, w) => (w > 0.7 ? lin(accent) : dim(c, 0.95)), mat: "satin", face: [d, 0, 0.6] });
      for (const d of [-1, 1]) for (let i = 0; i < 9; i += 1) gem(d * (0.3 + 0.32 * Math.sin(i * 0.36)), 0.95 - i * 0.045, 0.011, [accent, 0xe8f4ff, 0x3f7fe0][i % 3]);
      for (let i = 0; i < 8; i += 1) gem(Math.PI + (i - 3.5) * 0.16, 0.9 - Math.abs(i - 3.5) * 0.045, 0.012, i % 2 ? accent : 0xe8f4ff);
      belt(s, f, 0.585, accent, null, 0.016, 0.03); pin(s, f, 0, 0.585, 0.034, () => { s.ball([0.06, 0.042, 0.01], { seg: 14, rows: 5, color: 0xf0c060, mat: "metal" }); s.ball([0.026, 0.02, 0.016], { seg: 8, rows: 4, color: 0xe8f4ff, mat: "spark" }); });
      for (const d of [-1, 1]) s.tube([on(f, d * 1.2, 0.565, 0.03), on(f, d * 0.6, 0.5, 0.045), on(f, 0, 0.475, 0.05)], 0.0055, { seg: 4, steps: 6, color: PAL.goldLight, mat: "metal", bind: hang });
      legs(s, f, { color: c, mat: "satin", flare: 0.045, to: 0.045, crisp: true, stripe: accent }); shoes(s, f, "boot", 0xf4f0e8, { shaft: null }); strap(s, f, [[-0.6, 0.97], [-1.1, 1.0], [-2, 0.97]], 0.03, () => [0.03, 0.006], { steps: 6, color: accent, mat: "satin" }); hands(); break;
    }
    case "business": {
      const shirt = mix(color, 0xffffff, 0.72); chest(s, f, 1);
      layer(s, f, { top: 1.012, bottom: 0.52, lift: 0.012, color: (a) => dim(shirt, Math.abs(Math.sin(a * 14)) > 0.92 ? 0.8 : 1), folds: 1.3 }); sleeves(s, f, { to: rand.pick % 2 ? 0.74 : 0.612, color: shirt, loose: 0.012, cuff: shirt }); shirtCollar(s, f, 0xf6f1e8);
      if (f.femme) strap(s, f, [[0, 0.98], [0, 0.6]], 0.014, 0.004, { steps: 5, color: dim(shirt, 0.8) }); else tie(s, f, accent, { pattern: 1 + (rand.pick % 2), lift: 0.018 }); lanyard(s, f, dim(accent, 0.8));
      belt(s, f, 0.535, 0x2a1810, 0xe0d8c8, 0.012, 0.013); if (f.femme && rand.pick % 2) { dressSkirt(s, f, 0x23222c); legs(s, f, { stocking: { color: dim(skin, 0.62) } }); shoes(s, f, "heel", 0x17121a, { block: true }); } else { legs(s, f, { color: pick([0x2c3040, 0x3a3f4e, 0x4a4438]), mat: "wool", crisp: true }); shoes(s, f, "oxford", pick([0x17121a, 0x4a2a1a])); }
      arms(s, f, { from: 0.76, grip, gripLeft }); break;
    }
    case "housekeeper": {
      chest(s, f, 1);
      if (f.femme) { dress(s, f, { color, hem: 0.27, flare: 0.055, pleats: 8, depth: 0.008, neck: "high", mat: "cloth" }); legs(s, f, { stocking: { color: mix(skin, 0xffffff, 0.12) } }); } else { top(s, f, { color, hem: 0.49 }); legs(s, f, { color: 0x3a3f4e }); }
      sleeves(s, f, { to: 0.845, color, loose: 0.012, puff: f.femme ? 0.014 : 0, cuff: 0xf6f2ea }); shirtCollar(s, f, 0xf6f2ea, 1.4); apron(s, f, 0xf6f2ea, { hem: 0.31, topY: 0.67, bib: 0.89, flare: f.femme ? 0.075 : 0.02 }); badge(s, f, 0.72, 0.9, 0.018, 0.05, 0.016, 0xf0c060);
      shoes(s, f, "loafer", 0xf0ece4); arms(s, f, { from: 0.87, grip, gripLeft }); break;
    }
    case "knight": {
      const steel = 0xb8c0cc; const plate = (rings, d, bind) => s.loft(rings.map(([y, r]) => [y, r * f.limb, r * 1.05 * f.limb, 0.005, d * (bind === B.torso ? 0 : f.sx)]), { seg: 12, color: (u, w) => dim(steel, 0.8 + 0.3 * w), mat: "metal", bind });
      chest(s, f, 1); layer(s, f, { top: 1.0, bottom: 0.6, lift: (y) => 0.016 + 0.012 * bump(y, 0.85, 0.12), color: (a, y) => dim(steel, Math.abs(Math.sin(y * 40)) > 0.94 && y < 0.76 ? 0.5 : 1), mat: "metal", folds: 0 });
      s.tube([0, 1, 2, 3, 4, 5].map((i) => [Math.sin(i * 1.047) * 0.085, 1.022, Math.cos(i * 1.047) * 0.082]), 0.017, { closed: true, seg: 6, steps: 16, color: dim(steel, 0.8), mat: "metal" });
      sleeves(s, f, { color: 0x4a505c, mat: "satin", loose: 0.004 });
      for (const d of [-1, 1]) { const [up, low] = d > 0 ? [B.armL, B.foreL] : [B.armR, B.foreR]; for (const i of [0, 1]) s.ball([0.078 - i * 0.008, 0.05, 0.078 - i * 0.006], { at: [d * (f.sx + 0.002 + i * 0.01), 0.945 - i * 0.042, 0], rot: [0, 0, d * -0.35], to: 1.75, seg: 12, rows: 5, color: dim(steel, 1.05 - i * 0.2), mat: "metal", bind: up }); plate([[0.735, 0.05], [0.72, 0.058], [0.64, 0.05], [0.615, 0.056], [0.612, 0.04]], d, low); }
      // Tabard, quartered in the house colours.
      for (const back of [0, Math.PI]) s.grid(6, 11, (u, w) => { const y = lerp(0.9, 0.33, w); const p = on(f, lerp(-0.62, 0.62, u), Math.max(0.5, y), 0.034 + 0.02 * w); return [p[0] * (back ? -1 : 1), y - 0.012 * Math.abs(Math.sin(u * 9.4)) * (w > 0.95), p[2] * (back ? -1 : 1)]; }, { hard: true, face: [0, 0, back ? -1 : 1], bind: hang, color: (u, w) => ((u < 0.5) === (w < 0.45) ? lin(accent) : lin(look.hatColor ?? 0x2f5ea8)) });
      belt(s, f, 0.6, 0x3a2016, 0xf0c060, 0.036, 0.014); legs(s, f, { color: 0x4a505c, mat: "satin" });
      for (const d of [-1, 1]) { s.loft([[0.26, 0.062], [0.25, 0.07], [0.12, 0.06], [0.075, 0.066], [0.07, 0.05]].map(([y, r]) => [y, r, r * 1.05, 0, d * f.lx]), { seg: 12, color: steel, mat: "metal", bind: d > 0 ? B.shinL : B.shinR }); s.ball([0.05, 0.045, 0.035], { at: [d * f.lx, KNEE + 0.005, 0.045], seg: 9, color: steel, mat: "metal", bind: d > 0 ? B.shinL : B.shinR }); }
      shoes(s, f, "oxford", 0x9aa2ae, { mat: "metal" }); hands({ glove: 0x6a7280 }); break;
    }
    default: chest(s, f, 1); top(s, f, { color }); legs(s, f, { color: dark }); shoes(s, f, "sneaker", 0xf0ece4); arms(s, f, { from: 0.87, grip, gripLeft });
  }
  if (!["gown", "bride", "showgirl", "swim", "lifeguard", "robe", "cocktail", "bridesmaid"].includes(outfit) && rand.pick % 2 && look.worn !== "wristband") watch(s, f);
  if (look.worn) WORN[look.worn](s, f, look.wornColor ?? accent);
}

/** Souvenirs that show: `look.worn` names one, `look.wornColor` tints it. */
const WORN = {
  lanyard: (s, f, c) => lanyard(s, f, c, 0xfaf6ee),
  wristband: (s, f, c) => s.loft([[0.612, 0.044], [0.612, 0.052], [0.642, 0.053], [0.642, 0.045]].map(([y, r]) => [y, r * f.limb, r * 1.06 * f.limb, 0.006, f.sx]), { seg: 14, color: (u) => (Math.abs(u - 0.25) < 0.09 ? lin(0xffffff) : lin(c)), mat: "satin", bind: B.foreL }),
  badge: (s, f, c) => pin(s, f, -0.62, 0.87, 0.034, () => { s.ball([0.032, 0.032, 0.007], { seg: 16, rows: 4, color: 0xf0c060, mat: "metal" }); s.ball([0.024, 0.024, 0.009], { seg: 14, rows: 4, color: c, mat: "satin" }); s.ball([0.009, 0.006, 0.011], { seg: 7, rows: 4, color: 0xffffff, mat: "satin" }); }),
};

const watch = (s, f) => { s.group({ at: [f.sx + 0.038 * f.limb, 0.626, 0.006], rot: [0, Math.PI / 2, 0], bind: B.foreL }, () => { s.ball([0.017, 0.017, 0.007], { seg: 9, rows: 4, color: 0xf0c060, mat: "metal" }); s.ball([0.012, 0.012, 0.009], { seg: 8, rows: 4, color: 0xf6f2ea, mat: "satin" }); }); };
/** A straight or A-line skirt on its own. */
const dressSkirt = (s, f, color, hem = 0.31, flare = 0.02) => s.grid(24, 6, (u, w) => { const a = u * Math.PI * 2; const y = lerp(0.6, hem, w); const p = on(f, a, Math.max(0.5, y), 0.012 + flare * w + 0.003 * w * Math.sin(a * 7)); return [p[0], y, p[2]]; }, { wrap: true, bind: hang, mat: "wool", color: (u, w) => dim(color, 0.96 + 0.08 * w * Math.sin(u * 44)) });
const sash = (s, f, color, trim) => { const path = [[1.1, 1.0], [0.6, 0.93], [0.1, 0.83], [-0.5, 0.72], [-1.1, 0.63]]; strap(s, f, path, 0.017, () => [0.03, 0.004], { seg: 6, steps: 12, color, mat: "satin" }); for (let i = 0; i < 7; i += 1) { const t = 0.16 + i * 0.1; const a = lerp(1.1, -1.1, t); pin(s, f, a, lerp(0.99, 0.63, t), 0.024, () => s.box(0.012, 0.022, 0.004, { rot: [0, 0, -0.5], color: trim })); } };
const bouquet = (s, f, accent) => s.group({ at: [f.sx, 0.545, 0.05], bind: B.foreL }, () => { for (let i = 0; i < 12; i += 1) { const a = i * 2.4; const r = 0.018 * Math.sqrt(i); s.ball([0.022, 0.02, 0.022], { at: [Math.cos(a) * r, -0.02 * (r / 0.06) ** 2, 0.03 + Math.sin(a) * r], seg: 7, color: i % 3 ? (i % 2 ? 0xfff4ec : accent) : 0x4f8a5c }); } });
const bumBag = (s, f, color) => { belt(s, f, 0.6, 0x23222c, null, 0.03, 0.01); pin(s, f, 0.15, 0.592, 0.055, () => { s.ball([0.07, 0.04, 0.036], { seg: 14, round: 0.7, color, mat: "satin" }); s.tube([[-0.055, 0.012, 0.028], [0, 0.017, 0.036], [0.055, 0.012, 0.028]], 0.0035, { seg: 4, steps: 5, color: 0xe8e2d8, mat: "metal" }); }); };
const SEGMENTS = ["abcdef", "bc", "abged", "abgcd", "fgbc", "afgcd", "afgedc", "abc", "abcdefg", "abcdfg"];
const digit = (s, f, a, y, n, color) => pin(s, f, a, y, 0.02, () => { const [w, h] = [0.05, 0.05]; const bars = { a: [0, h, 1], b: [w / 2, h / 2, 0], c: [w / 2, -h / 2, 0], d: [0, -h, 1], e: [-w / 2, -h / 2, 0], f: [-w / 2, h / 2, 0], g: [0, 0, 1] }; for (const key of SEGMENTS[n]) { const [x, q, flat] = bars[key]; s.box(flat ? w + 0.014 : 0.015, flat ? 0.015 : h, 0.006, { at: [x, q, 0], color }); } });
const sleeveBands = (s, f, color) => { for (const d of [-1, 1]) s.loft([[0.9, 0.07], [0.9, 0.0745], [0.884, 0.0745], [0.884, 0.07]].map(([y, r]) => [y, r * f.limb * (f.femme ? 0.85 : 1), r * 1.04 * f.limb * (f.femme ? 0.85 : 1), 0.006, d * f.sx]), { seg: 12, color, bind: d > 0 ? B.armL : B.armR }); };

// ─── Carried things ────────────────────────────────────────────────────────

/** Things the right hand closes around. */
const GRIPS = new Set(["suitcase", "drink", "cane", "broom", "balloon", "phone", "shopping"]);
/** What a pose needs in hand when the look brings nothing. */
export const POSE_PROPS = { drink: "drink", serve: "tray", tray: "tray", phone: "phone", photo: "phone", sweep: "broom" };
/** Where the `prop` joint rests, in model space, and what it hangs from. */
export function propRest(carry, f) {
  switch (carry) {
    case "suitcase": return { on: "base", at: [-f.sx - 0.06, 0, -0.1] };
    case "balloon": return { on: "base", at: [-f.sx - 0.02, 1.95, 0.02] };
    case "cane": return { on: "base", at: [-f.sx - 0.05, 0, 0.16] };
    case "camera": return { on: "torso", at: [0, 0.79, 0.19] };
    case "broom": return { on: "torso", at: [0, 0.62, 0.3] };
    case "bag": return { on: "torso", at: [f.sx + 0.03, 0.62, -0.01] };
    case "shopping": return { on: "foreL", at: [f.sx, 0.53, 0.01] };
    default: return { on: "foreR", at: [-f.sx + 0.03, 0.535, 0.012] };
  }
}

export function sculptCarry(s, look, f) {
  const { carry, accent, color } = look; const { rand } = f; const pick = (list) => list[rand.pick % list.length];
  const { at } = propRest(carry, f);
  s.group({ at, bind: B.prop }, () => {
    switch (carry) {
      case "suitcase": {
        const c = look.bagColor ?? pick([0xb3263e, 0x2f6f86, 0x23262e, 0xd58a3a, 0x7a4ce0, 0x8fb8b0]);
        s.box(0.23, 0.33, 0.13, { at: [0, 0.2, 0], bevel: 0.03, color: c, mat: "satin" });
        for (let i = 0; i < 4; i += 1) for (const d of [-1, 1]) s.box(0.012, 0.27, 0.008, { at: [(i - 1.5) * 0.052, 0.2, d * 0.065], color: dim(c, 0.72), mat: "satin" });
        s.box(0.236, 0.008, 0.136, { at: [0, 0.27, 0], color: 0x1a1a22, mat: "metal" });
        for (const x of [-0.09, 0.09]) for (const z of [-0.045, 0.045]) s.ball([0.012, 0.02, 0.02], { at: [x, 0.02, z], seg: 8, color: 0x17171c, mat: "satin" });
        for (const d of [-1, 1]) s.tube([[d * 0.05, 0.35, -0.03], [d * 0.05, 0.58, -0.03]], 0.0058, { seg: 5, steps: 1, color: 0xd8dce4, mat: "metal" });
        s.tube([[-0.055, 0.585, -0.03], [0, 0.59, -0.03], [0.055, 0.585, -0.03]], 0.011, { seg: 6, steps: 3, color: 0x1a1a22, mat: "satin" });
        s.tube([[0.03, 0.37, 0.03], [0.05, 0.33, 0.075], [0.055, 0.29, 0.08]], 0.003, { seg: 4, steps: 3, color: 0xf4efe6 }); s.box(0.034, 0.052, 0.005, { at: [0.057, 0.266, 0.078], rot: [0, 0, 0.15], color: 0xffd98a, mat: "satin" });
        break;
      }
      case "drink": drink(s, pick(["highball", "martini", "beer", "tiki", "wine"]), accent); break;
      case "tray":
        s.group({ at: [0, 0.05, 0] }, () => {
          s.loft([[0, 0, 0], [0, 0.15, 0.15], [0.02, 0.166, 0.166], [0.02, 0.158, 0.158], [0.007, 0.148, 0.148], [0.007, 0, 0]], { seg: 24, color: (u, w) => (w > 0.75 ? mix(0x2a1c22, 0x6b1d34, 0.4) : lin(0xe8c060)), mat: "metal" });
          [["martini", -0.07, 0.05], ["highball", 0.06, 0.06], ["tiki", 0, -0.075]].forEach(([kind, x, z], i) => s.group({ at: [x, 0.05, z], scale: 0.92 }, () => drink(s, kind, [accent, 0xff9a3c, 0x3fc0a0][i])));
          s.box(0.05, 0.008, 0.05, { at: [0.09, 0.012, -0.045], rot: [0, 0.5, 0], color: 0xfaf6ee });
        });
        break;
      case "phone":
        s.group({ at: [0.004, 0.028, 0.004], rot: [-0.62, 0, 0] }, () => { s.box(0.05, 0.1, 0.01, { color: 0x17171c, mat: "patent" }); s.box(0.043, 0.088, 0.003, { at: [0, 0, -0.0055], color: 0xa8d4ff, mat: "glow" }); s.box(0.034, 0.02, 0.0035, { at: [0, 0.022, -0.0062], color: 0xff9ac0, mat: "glow" }); s.ball([0.008, 0.008, 0.004], { at: [-0.013, 0.036, 0.006], seg: 6, rows: 3, color: 0x3a4a6a, mat: "patent" }); });
        break;
      case "camera":
        s.box(0.115, 0.074, 0.05, { color: 0x1c1b22, mat: "satin" }); s.box(0.117, 0.022, 0.052, { at: [0, 0.024, 0], color: 0xc8ccd4, mat: "metal" }); s.box(0.04, 0.024, 0.036, { at: [0, 0.046, 0], color: 0x1c1b22, mat: "satin" });
        s.loft([[0, 0.032, 0.032], [0.035, 0.03, 0.03], [0.045, 0.034, 0.034], [0.05, 0.026, 0.026], [0.044, 0, 0]], { at: [0, -0.004, 0.022], rot: [Math.PI / 2, 0, 0], seg: 14, mat: "patent", color: (u, w) => (w > 0.9 ? lin(0x4a6ac0) : lin(0x26252e)) }); s.ball(0.007, { at: [0.04, 0.042, 0.01], seg: 6, color: 0xd2342c, mat: "satin" });
        break;
      case "broom":
        s.group({ rot: [0.42, 0, 0.1] }, () => { s.tube([[0, 0.42, 0], [0, -0.5, 0]], 0.011, { seg: 7, steps: 1, color: 0xb98a4a, mat: "satin" }); s.box(0.2, 0.04, 0.045, { at: [0, -0.52, 0], color: 0xb3263e, mat: "satin" }); s.grid(16, 3, (u, w) => { const a = u * Math.PI * 2; const q = 1 + 0.25 * w; return [spow(Math.sin(a), 0.5) * 0.095 * q, -0.54 - w * 0.085, spow(Math.cos(a), 0.5) * 0.02 * (1 + w)]; }, { wrap: true, color: (u) => dim(0xe0c070, 0.7 + 0.3 * Math.abs(Math.sin(u * 60))) }); });
        break;
      case "bag": {
        const c = look.bagColor ?? pick([accent, 0x7a4a28, 0xd9c9a8, 0x2f6f86, 0x23222c]); const small = f.glam;
        if (small) { s.box(0.05, 0.09, 0.13, { at: [0, -0.02, 0], bevel: 0.02, color: c, mat: "leather" }); s.box(0.054, 0.045, 0.134, { at: [0.002, 0.008, 0], bevel: 0.02, color: dim(c, 0.8), mat: "leather" }); s.box(0.008, 0.016, 0.026, { at: [0.03, -0.012, 0], color: 0xf0c060, mat: "metal" }); }
        else { s.grid(18, 6, (u, w) => { const a = u * Math.PI * 2; const t = [0.0, 0.0, 0.3, 0.7, 1, 0.96][Math.min(5, Math.round(w * 6))]; const j = Math.round(w * 6); const k = j === 0 ? 0 : j === 6 ? 0.9 : 1; return [spow(Math.sin(a), 0.6) * 0.055 * k * (1 + 0.12 * Math.sin(t * 5)), lerp(-0.15, 0.06, j === 6 ? 0.96 : t) + 0.008 * Math.cos(a * 2) * t, spow(Math.cos(a), 0.6) * 0.12 * k * lerp(0.92, 1.06, t)]; }, { wrap: true, mat: "cloth", color: (u, w) => dim(w > 0.6 && w < 0.8 ? mix(c, 0xffffff, 0.5) : c, w > 0.95 ? 0.4 : 0.92 + 0.1 * Math.sin(u * 25)) }); s.box(0.03, 0.03, 0.08, { at: [-0.005, 0.07, 0.02], color: 0xf4efe6 }); }
        break;
      }
      case "shopping":
        [[0, 0, accent], [0.045, -0.02, mix(color, 0xffffff, 0.5)]].forEach(([x, dz, c], i) => s.group({ at: [x, -0.05, dz] }, () => { s.box(0.07, 0.17, 0.13, { at: [0, -0.13, 0], bevel: 0.005, color: c, mat: "satin" }); s.box(0.072, 0.05, 0.132, { at: [0, -0.12, 0], bevel: 0.004, color: i ? 0xf4efe6 : 0xf0c060, mat: "satin" }); s.ball([0.03, 0.03, 0.05], { at: [0, -0.04, 0], seg: 8, color: 0xffffff }); for (const q of [-1, 1]) s.tube([[q * 0.02, -0.045, 0.035], [q * 0.01 - x, 0.045, 0], [q * 0.02, -0.045, -0.035]], 0.0034, { seg: 4, steps: 6, color: 0xf4efe6 }); }));
        break;
      case "balloon":
        s.group({}, () => { const c = look.balloonColor ?? pick([0xf25c8a, 0xe2ac4a, 0x2fb6b4, 0xb3263e, 0x7a4ce0]); s.loft(Array.from({ length: 13 }, (_, i) => { const t = i / 12; const r = 0.15 * Math.sin(Math.PI * t) ** 0.8 * (1 - 0.24 * t); return [0.17 - t * 0.34, r, r]; }), { seg: 18, mat: [0.2, 0.25, 0], color: (u, w) => mix(c, 0xffffff, 0.32 * bump(w, 0.25, 0.25) * bump(u, 0.12, 0.2)) }); s.loft([[-0.165, 0, 0], [-0.17, 0.008, 0.008], [-0.188, 0.018, 0.018], [-0.188, 0, 0]], { seg: 8, color: c }); });
        break;
      case "cane": s.tube([[0, 0.004, 0], [0, 0.48, 0], [0, 0.535, 0.01], [0, 0.555, 0.045], [0, 0.535, 0.08]], 0.0115, { seg: 7, steps: 12, color: (u, w) => lin(w < 0.06 ? 0x17171c : w > 0.72 ? 0xe0b050 : 0x5a3420), mat: "satin" }); break;
      default: break;
    }
  });
  if (carry === "camera") for (const d of [-1, 1]) s.tube([[d * 0.055, 0.81, 0.19], [d * 0.085, 0.9, 0.16], [d * 0.09, 0.985, 0.09], [d * 0.075, 1.03, -0.02], [d * 0.03, 1.02, -0.09]], () => [0.009, 0.0035], { seg: 5, steps: 12, color: 0xb3263e, up: (x, y, z) => [x, 0.05, z], bind: (x, y) => { const k = 1 - ease(y, 0.82, 0.98); return [B.torso, 1 - k, B.prop, k]; } });
  if (carry === "bag") for (const d of f.glam ? [0] : [-1, 1]) s.tube([[f.sx + 0.03, 0.66, 0.05 * (d || 1)], [f.sx + 0.035, 0.85, 0.06 * (d || 1)], [f.sx - 0.01, 1.02, 0.02 * d], ...(d ? [] : [[f.sx + 0.035, 0.85, -0.06], [f.sx + 0.03, 0.66, -0.05]])], d ? () => [0.011, 0.004] : 0.0045, { seg: 5, steps: 12, color: f.glam ? 0xf0c060 : 0x5a3420, mat: f.glam ? "metal" : "leather", up: () => [1, 0.2, 0], bind: (x, y) => { const k = 1 - ease(y, 0.7, 0.92); return [B.torso, 1 - k, B.prop, k]; } });
  if (carry === "balloon") s.tube([[-f.sx + 0.03, 0.54, 0.02], [at[0], 1.2, 0.02], [at[0], at[1] - 0.185, at[2]]], 0.0032, { seg: 4, steps: 10, color: 0xf4efe6, bind: (x, y) => { const k = clamp((y - 0.54) / 1.2, 0, 1); return [B.foreR, 1 - k, B.prop, k]; } });
  if (carry === "towel") {
    const c = look.bagColor ?? pick([0x2fb6b4, 0xff7a3c, 0xf25c8a, 0xffd24a]);
    s.grid(5, 16, (u, w) => { const z = lerp(0.17, -0.17, w); const over = 1 - Math.abs(w - 0.5) * 2; const y = over > 0.42 ? 1.02 + 0.012 * Math.sin((over - 0.42) * 2.7) : lerp(0.66, 1.02, over / 0.42); const p = lerp(0.105, f.sx + 0.045, u); return [p + 0.004 * Math.sin(w * 30), y - 0.018 * (u - 0.4) ** 2 * 8 + 0.008 * Math.sin(u * 9), over > 0.42 ? z * 0.62 : Math.sign(z) * (0.135 + 0.02 * (1 - over) + f.belly * 0.02) + 0.005 * Math.sin(u * 14 + w * 4)]; }, { hard: true, face: [0.2, 0.6, 0.4], bind: B.torso, color: (u, w) => (Math.floor(w * 16) % 4 < 2 ? lin(c) : lin(0xfaf6ee)) });
  }
}

function drink(s, kind, tint) {
  const glass = mix(0xdfeef2, tint, 0.12);
  if (kind === "martini" || kind === "wine") {
    s.loft([[-0.05, 0, 0], [-0.05, 0.028, 0.028], [-0.045, 0.006, 0.006], [0.005, 0.0045, 0.0045], ...(kind === "wine" ? [[0.018, 0.022, 0.022], [0.04, 0.03, 0.03], [0.075, 0.024, 0.024], [0.045, 0.026, 0.026], [0.045, 0, 0]] : [[0.012, 0.008, 0.008], [0.055, 0.044, 0.044], [0.048, 0.037, 0.037], [0.048, 0, 0]])], { seg: 12, mat: "eye", color: (u, w) => (w > 0.75 ? (kind === "wine" ? lin(0x6a1024) : mix(tint, 0xffffff, 0.25)) : lin(glass)) });
    if (kind === "martini") { s.tube([[-0.03, 0.06, 0], [0.03, 0.045, 0.01]], 0.0025, { seg: 4, steps: 1, color: 0xe8c060, mat: "metal" }); s.ball(0.009, { at: [0.005, 0.054, 0.005], seg: 6, color: 0x6a8a2a, mat: "satin" }); }
  } else if (kind === "beer") {
    s.loft([[-0.05, 0, 0], [-0.05, 0.024, 0.024], [0.03, 0.03, 0.03], [0.045, 0.032, 0.032], [0.06, 0.03, 0.03], [0.066, 0, 0]], { seg: 12, mat: "eye", color: (u, w) => lin(w > 0.5 ? 0xfaf4e4 : 0xe09a2a) });
  } else {
    const tiki = kind === "tiki";
    s.loft([[-0.05, 0, 0], [-0.05, 0.022, 0.022], [tiki ? 0 : -0.045, tiki ? 0.034 : 0.025, tiki ? 0.034 : 0.025], [0.035, tiki ? 0.022 : 0.027, tiki ? 0.022 : 0.027], [0.055, tiki ? 0.032 : 0.028, tiki ? 0.032 : 0.028], [0.047, 0.024, 0.024], [0.047, 0, 0]], { seg: 12, mat: "eye", color: (u, w, x, y) => (w > 0.7 ? mix(tint, 0xffffff, 0.4) : mix(mix(tint, 0xffd24a, 0.55), tint, clamp(w * 1.3, 0, 1))) });
    s.tube([[0.006, 0.03, 0], [0.02, 0.1, 0.004]], 0.0036, { seg: 5, steps: 1, color: 0xffffff }); s.ball([0.004, 0.018, 0.018], { at: [-0.026, 0.056, 0], seg: 9, color: 0xffb02e });
    if (tiki) s.loft([[0.085, 0.034, 0.034], [0.104, 0.002, 0.002], [0.082, 0.032, 0.032]], { at: [-0.014, 0, 0.01], seg: 10, color: (u) => lin(Math.floor(u * 10) % 2 ? 0xf25c8a : 0xffe08a) });
  }
}

/** A wheelchair, bound to the still joint with its wheels on `prop`. */
export function sculptChair(s, look, f) {
  const c = look.chairColor ?? look.accent; const half = 0.19 * (0.5 + 0.5 * f.b) + 0.012;
  s.group({ bind: B.base }, () => {
    s.box(half * 2, 0.045, 0.34, { at: [0, 0.445, 0.05], bevel: 0.02, color: 0x23222c, mat: "leather" }); s.box(half * 2, 0.34, 0.035, { at: [0, 0.65, -0.165], rot: [-0.1, 0, 0], bevel: 0.015, color: 0x2a2934, mat: "cloth" });
    for (const d of [-1, 1]) {
      s.tube([[d * half, 0.92, -0.26], [d * half, 0.88, -0.2], [d * half, 0.6, -0.165], [d * half, 0.43, -0.12], [d * half, 0.42, 0.2], [d * half * 0.8, 0.36, 0.26], [d * half * 0.62, 0.17, 0.3]], 0.0125, { seg: 5, steps: 16, color: c, mat: "satin" });
      s.tube([[d * half, 0.905, -0.232], [d * half, 0.92, -0.285]], 0.017, { seg: 7, steps: 1, color: 0x17171c }); s.tube([[d * half, 0.42, 0.14], [d * half, 0.2, 0.17], [d * half, 0.1, 0.18]], 0.009, { seg: 6, steps: 4, color: 0xc8ccd4, mat: "metal" });
      s.loft([[-0.012, 0.03, 0.03], [-0.012, 0.055, 0.055], [0.012, 0.055, 0.055], [0.012, 0.03, 0.03]], { at: [d * half, 0.055, 0.18], rot: [0, 0, Math.PI / 2], seg: 10, color: 0x17171c, mat: "satin" });
      s.box(0.1, 0.014, 0.13, { at: [d * 0.075, 0.155, 0.33], rot: [-0.12, 0, 0], color: 0x3a3a44, mat: "satin" });
    }
  });
  s.group({ at: [0, 0.27, -0.03], bind: B.prop }, () => { for (const d of [-1, 1]) s.group({ at: [d * (half + 0.035), 0, 0], rot: [0, 0, d * 0.05] }, () => {
    const ring = (r, t, col, mat, x = 0) => s.tube(Array.from({ length: 12 }, (_, i) => [x, Math.cos(i * 0.5236) * r, Math.sin(i * 0.5236) * r]), t, { closed: true, seg: 4, steps: 22, color: col, mat, up: () => [1, 0, 0] });
    ring(0.255, 0.015, 0x17171c, "satin"); ring(0.222, 0.007, 0xd8dce4, "metal", d * 0.026);
    for (let i = 0; i < 8; i += 1) { const a = i * 0.785; s.tube([[0, 0, 0], [0, Math.cos(a) * 0.25, Math.sin(a) * 0.25]], 0.0032, { seg: 3, steps: 1, color: 0xd8dce4, mat: "metal" }); }
    s.ball([0.02, 0.026, 0.026], { seg: 8, color: c, mat: "metal" });
  }); });
}
