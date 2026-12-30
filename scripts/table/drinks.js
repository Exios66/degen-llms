/** Every drink on the resort's lists as a small model: the glass, what is in it, the ice and the garnish. */
import { BoxGeometry, CapsuleGeometry, CatmullRomCurve3, CircleGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Group, IcosahedronGeometry, Mesh, RoundedBoxGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector3 } from "/vendor/three.bundle.js";
import { seeded } from "/js/gfx/hash.js";
import { DRINKS } from "/js/ui/drink-art.js";
import { GLASSES, filledProfile, radiusAt, rounded, smoothProfile } from "/js/ui/glass-shapes.js";
import { blade, crystal, glass, lathe, liquid, painted, solid, steel, surface } from "./studio.js";

const HALF = Math.PI / 2;
const TAU = Math.PI * 2;

/** Put a shape in a scene or group. */
export function put(into, geometry, material, { at = [0, 0, 0], rot = [0, 0, 0], scale = 1, order = 0, casts = true } = {}) {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(...at);
  mesh.rotation.set(...rot);
  if (Array.isArray(scale)) mesh.scale.set(...scale); else mesh.scale.setScalar(scale);
  mesh.renderOrder = order;
  mesh.castShadow = casts;
  mesh.receiveShadow = true;
  into.add(mesh);
  return mesh;
}
export function groupAt(into, { at = [0, 0, 0], rot = [0, 0, 0], scale = 1 } = {}) {
  const group = new Group();
  group.position.set(...at);
  group.rotation.set(...rot);
  if (Array.isArray(scale)) group.scale.set(...scale); else group.scale.setScalar(scale);
  into.add(group);
  return group;
}
export const tube = (points, r, steps = 40) => new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), steps, r, 14);
/** Push every point of a shape in or out by smooth noise. */
export function rough(geometry, amount, freq = 3, seed = 1) {
  const pos = geometry.attributes.position;
  const v = new Vector3();
  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i);
    const n = Math.sin(v.x * freq + seed) * Math.cos(v.z * freq * 1.3 + seed * 2.1) + 0.5 * Math.sin(v.y * freq * 2.1 + v.x * freq * 1.7 + seed * 0.7) + 0.35 * Math.cos(v.z * freq * 3.1 + v.x * freq * 2.7);
    const k = 1 + (n * amount) / Math.max(0.2, v.length());
    pos.setXYZ(i, v.x * k, v.y * k, v.z * k);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** The plastic beach cup is only ever photographed: nobody mixes in one. */
const CUP = { inside: [[0, 0.1], [0.6, 0.1], [0.66, 0.16], [0.88, 2.9]], outside: [[0, 0], [0.62, 0], [0.7, 0.08], [0.93, 2.9]], base: 0.1, brim: 2.8 };
const shapeOf = (kind) => (kind === "cup" ? CUP : GLASSES[kind]);
const profileOf = (kind) => (kind === "cup" ? CUP.inside : smoothProfile(kind));

/* ── Glass ───────────────────────────────────────────────────────────── */

export function vessel(into, kind) {
  const shape = shapeOf(kind);
  const inside = profileOf(kind);
  const [rimR, rimY] = inside.at(-1);
  const outside = shape.outside ?? inside.map(([r, y], i) => [r + (i ? 0.035 : 0), y - (i < 4 ? 0.03 : 0)]);
  const shell = lathe(outside);
  put(into, shell, glass({ back: true }), { order: 1, casts: false });
  put(into, shell.clone(), glass({}), { order: 8, casts: false });
  if (shape.outside) put(into, lathe([...outside.slice(0, 3), [shape.inside[2][0] + 0.02, shape.base + 0.05], [shape.inside[1][0], shape.base], [0, shape.base]]), crystal({ body: 0.3, freq: 1.2, writes: false }), { order: 2, casts: false });
  const lip = shape.outside ? (outside.at(-1)[0] + rimR) / 2 : rimR + 0.02;
  put(into, new TorusGeometry(lip, shape.outside ? 0.032 : 0.022, 12, 96), crystal({ body: 0.4, freq: 0.5, writes: false }), { at: [0, rimY, 0], rot: [HALF, 0, 0], order: 9, casts: false });
  if (shape.stem) {
    const { stem, foot } = shape;
    const mid = Math.max(0.12, stem * 0.45);
    put(into, lathe([[0, 0], [foot, 0], [foot + 0.012, 0.025], [foot - 0.04, 0.05], [foot * 0.5, 0.075], [0.13, 0.13], [0.07, Math.min(0.26, mid)], [0.05, mid], [0.06, stem - 0.12], [0.13, stem - 0.02], [0.16, stem + 0.03], [0, stem + 0.05]]), crystal({ body: 0.3, freq: 1.4, writes: false }), { order: 2, casts: false });
  }
  return { rimR, rimY };
}

/* ── Garnish ─────────────────────────────────────────────────────────── */

const citrusFace = (rind, pith, flesh, deep) => painted(256, 256, (ctx) => {
  ctx.translate(128, 128);
  for (const [r, c] of [[128, rind], [116, pith], [103, deep]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); }
  for (let i = 0; i < 9; i += 1) {
    ctx.save(); ctx.rotate((i / 9) * TAU);
    const g = ctx.createRadialGradient(0, -30, 6, 0, -62, 70); g.addColorStop(0, pith); g.addColorStop(0.35, flesh); g.addColorStop(1, deep);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -9); ctx.quadraticCurveTo(-24, -40, -30, -88); ctx.quadraticCurveTo(0, -108, 30, -88); ctx.quadraticCurveTo(24, -40, 0, -9); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.4)"; ctx.lineWidth = 2;
    for (const s of [-11, 0, 11]) { ctx.beginPath(); ctx.moveTo(s * 0.4, -30); ctx.lineTo(s, -86); ctx.stroke(); }
    ctx.strokeStyle = pith; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.rotate(TAU / 18); ctx.lineTo(0, -106); ctx.stroke();
    ctx.restore();
  }
});
const CITRUS = {
  lime: ["#3f8f2a", "#e2f0b0", "#96cc3e", "#6cab2a"], lemon: ["#f2b80c", "#fff2b8", "#ffd93a", "#f0b814"], orange: ["#ee6c08", "#ffdca0", "#ff961c", "#f07408"],
};
/** A wheel, or a half of one, lying in x and y. */
export function citrus(into, kind, r, place, { half = false, thick = 0.09 } = {}) {
  const [rind, ...rest] = CITRUS[kind];
  const map = citrusFace(rind, ...rest);
  const arc = half ? Math.PI : TAU;
  const wheel = groupAt(into, place);
  const flesh = solid({ map, rough: 0.4, wet: 0.35, glowThrough: 0.15, side: DoubleSide });
  for (const s of [1, -1]) put(wheel, new CircleGeometry(r, 48, 0, arc), flesh, { at: [0, 0, (s * thick) / 2], scale: [1, 1, s] });
  put(wheel, new CylinderGeometry(r, r, thick, 48, 1, true, HALF, arc), solid({ color: rind, rough: 0.35, wet: 0.5, bump: 0.25, bumpFreq: 30, side: DoubleSide }), { rot: [HALF, 0, 0] });
  if (half) put(wheel, new BoxGeometry(r * 2, 0.012, thick), solid({ color: rest[1], rough: 0.3, wet: 0.8, glowThrough: 0.4 }), {});
  return wheel;
}

const LEAF = () => solid({ color: 0x3f9a45, tone: 0x2a7a38, toneFreq: 7, rough: 0.42, wet: 0.35, bump: 0.45, bumpFreq: 11, glowThrough: 0.35, side: DoubleSide });
export function mint(into, place, size = 1) {
  const sprig = groupAt(into, { ...place, scale: size });
  const next = seeded("mint");
  for (const [ring, lean, long] of [[6, 1.05, 0.62], [5, 0.62, 0.56], [3, 0.22, 0.42]]) {
    for (let i = 0; i < ring; i += 1) {
      const turn = groupAt(sprig, { at: [0, 0.06, 0], rot: [0, (i / ring) * TAU + ring, 0] });
      put(turn, blade(long * (0.9 + next() * 0.2), long * 0.56, { curl: 0.35, cup: 0.35, ruffle: 0.06, seg: 14 }), LEAF(), { rot: [lean, 0, 0] });
    }
  }
  return sprig;
}
export function cherry(into, place, size = 1) {
  const fruit = groupAt(into, { ...place, scale: size });
  put(fruit, rough(new SphereGeometry(0.2, 32, 24), 0.004), solid({ color: 0xb00a22, rough: 0.12, wet: 1, glowThrough: 0.25 }));
  put(fruit, tube([[0, 0.17, 0], [0.05, 0.4, 0.02], [0.2, 0.64, 0.04]], 0.016), solid({ color: 0x6a7a34, rough: 0.6 }));
}
export function strawberry(into, place, size = 1) {
  const fruit = groupAt(into, { ...place, scale: size });
  const seedAt = seeded("seeds");
  put(fruit, lathe([[0, -0.36], [0.1, -0.33], [0.22, -0.17], [0.29, 0.02], [0.27, 0.16], [0.15, 0.24], [0, 0.25]], 40), solid({ color: 0xdc1836, tone: 0xb80c28, toneFreq: 9, rough: 0.22, wet: 0.9, bump: 0.35, bumpFreq: 22, glowThrough: 0.25 }));
  for (let i = 0; i < 46; i += 1) {
    const y = -0.28 + (i / 46) * 0.48; const a = i * 2.4 + seedAt() * 0.3;
    const r = radiusAt([[0, -0.36], [0.1, -0.33], [0.22, -0.17], [0.29, 0.02], [0.27, 0.16], [0.15, 0.24]], y);
    put(fruit, new SphereGeometry(0.014, 8, 6), solid({ color: 0xffd76a, rough: 0.4 }), { at: [Math.cos(a) * r, y, Math.sin(a) * r], scale: [1, 1.7, 1] });
  }
  for (let i = 0; i < 6; i += 1) put(groupAt(fruit, { at: [0, 0.24, 0], rot: [0, i * 1.047, 0] }), blade(0.26, 0.12, { curl: 0.2 }), LEAF(), { rot: [1.35, 0, 0] });
}
function flower(into, place) {
  const bloom = groupAt(into, place);
  for (let i = 0; i < 5; i += 1) put(groupAt(bloom, { rot: [0, 0, i * TAU / 5] }), blade(0.42, 0.34, { curl: 0.35, cup: 0.12, tip: 0.8 }), solid({ color: 0xffa9cc, tone: 0xf0689c, toneFreq: 2.6, rough: 0.5, glowThrough: 0.4, side: DoubleSide }), { rot: [0.5, 0, 0] });
  put(bloom, new SphereGeometry(0.075, 20, 14), solid({ color: 0xffc93c, rough: 0.6, bump: 0.8, bumpFreq: 40 }), { at: [0, 0, 0.06] });
}
function rosemary(into, place) {
  const sprig = groupAt(into, place);
  const next = seeded("rosemary");
  put(sprig, tube([[0, 0, 0], [0.03, 0.7, 0], [0.12, 1.5, 0]], 0.022), solid({ color: 0x6b7a4a, rough: 0.7 }));
  for (let i = 0; i < 70; i += 1) {
    const t = i / 70;
    const stalk = groupAt(sprig, { at: [0.03 + t * t * 0.09, 0.22 + t * 1.26, 0], rot: [0, i * 2.4, 0] });
    put(stalk, new CapsuleGeometry(0.017, 0.24 - t * 0.09, 4, 8), solid({ color: next() < 0.5 ? 0x4c8a52 : 0x6fa86c, rough: 0.5, glowThrough: 0.2 }), { at: [0, 0.08, 0.09], rot: [0.75, 0, 0] });
  }
}
const straw = (into, [x0, y0], [x1, y1], r = 0.075) => {
  const stripes = painted(64, 256, (ctx) => { ctx.fillStyle = "#fffaf2"; ctx.fillRect(0, 0, 64, 256); ctx.fillStyle = "#f04668"; for (let i = -2; i < 10; i += 1) { ctx.beginPath(); ctx.moveTo(0, i * 32); ctx.lineTo(64, i * 32 + 32); ctx.lineTo(64, i * 32 + 48); ctx.lineTo(0, i * 32 + 16); ctx.fill(); } });
  const long = Math.hypot(x1 - x0, y1 - y0);
  put(into, new CylinderGeometry(r, r, long, 24, 1, true), solid({ map: stripes, rough: 0.35, side: DoubleSide }), { at: [(x0 + x1) / 2, (y0 + y1) / 2, 0], rot: [0, 0, Math.atan2(x0 - x1, y1 - y0)] });
};
function umbrella(into, place) {
  const brolly = groupAt(into, place);
  const paper = painted(512, 128, (ctx) => {
    for (let i = 0; i < 8; i += 1) { ctx.fillStyle = i % 2 ? "#ffd36a" : "#ff5f86"; ctx.fillRect(i * 64, 0, 64, 128); ctx.fillStyle = "rgba(120,20,50,0.35)"; ctx.fillRect(i * 64 - 1, 0, 3, 128); }
    ctx.fillStyle = "rgba(255,255,255,0.75)"; ctx.fillRect(0, 92, 512, 7);
  });
  put(brolly, new ConeGeometry(0.72, 0.36, 8, 1, true), solid({ map: paper, rough: 0.7, glowThrough: 0.45, side: DoubleSide }), { at: [0, 0.98, 0] });
  put(brolly, new CylinderGeometry(0.02, 0.02, 1.5, 10), solid({ color: 0xe2c48c, rough: 0.6 }), { at: [0, 0.45, 0] });
  put(brolly, new SphereGeometry(0.045, 14, 10), solid({ color: 0xffd36a, rough: 0.3 }), { at: [0, 1.19, 0] });
}
function pineapple(into, place) {
  const wedge = groupAt(into, place);
  put(wedge, new CylinderGeometry(0.52, 0.52, 0.13, 32, 1, false, -0.55, 1.1), solid({ color: 0xffd83e, tone: 0xf2b622, toneFreq: 9, rough: 0.3, wet: 0.7, bump: 0.4, bumpFreq: 16, glowThrough: 0.35 }), { rot: [HALF, 0, 0], at: [0, 0.3, 0] });
  put(wedge, new TorusGeometry(0.53, 0.05, 10, 24, 1.1), solid({ color: 0x9a6a22, tone: 0x5e7a2a, rough: 0.7, bump: 1, bumpFreq: 20 }), { rot: [0, 0, -HALF - 0.55], at: [0, 0.3, 0] });
  for (let i = 0; i < 3; i += 1) put(wedge, blade(0.85 - i * 0.12, 0.17, { curl: 0.35, cup: 0.4 }), LEAF(), { at: [-0.06 + i * 0.05, 0.1, -0.09], rot: [0.05, 0, 0.5 - i * 0.42] });
}
function olives(into, { rimR, rimY, top }) {
  const pick = groupAt(into, { at: [0.02, top + 0.1, 0.12], rot: [0, 0, -0.62] });
  put(pick, new CylinderGeometry(0.018, 0.018, rimR * 1.9, 10), solid({ color: 0xd8c08a, rough: 0.5 }));
  put(pick, new SphereGeometry(0.05, 16, 12), solid({ color: 0xe2ac4a, rough: 0.25, metal: 1 }), { at: [0, rimR * 0.95, 0] });
  for (const y of [-0.42, -0.08]) {
    put(pick, new SphereGeometry(0.175, 28, 20), solid({ color: 0x8c9e32, tone: 0x74862a, toneFreq: 8, rough: 0.2, wet: 1, glowThrough: 0.2 }), { at: [0, y, 0], scale: [1, 1.18, 1] });
    put(pick, new SphereGeometry(0.07, 16, 12), solid({ color: 0xc8301e, rough: 0.2, wet: 1 }), { at: [0, y + 0.17, 0.02], scale: [1, 0.5, 1] });
  }
  return rimY;
}

/** What goes on or in the glass. @param {{ rimR: number, rimY: number, top: number, base: number }} g */
const GARNISH = {
  lime: (into, { rimR, rimY }) => citrus(into, "lime", 0.36, { at: [rimR - 0.02, rimY + 0.06, 0.14], rot: [-0.1, -0.42, 0.2] }),
  lemon: (into, { rimR, rimY }) => citrus(into, "lemon", 0.37, { at: [rimR - 0.02, rimY + 0.06, 0.14], rot: [-0.1, -0.42, 0.2] }),
  orange: (into, { rimR, rimY }) => citrus(into, "orange", 0.42, { at: [rimR - 0.04, rimY + 0.08, 0.14], rot: [-0.1, -0.42, 0.2] }),
  cherry: (into, { top, rimR }) => cherry(into, { at: [-rimR * 0.42, top + 0.12, rimR * 0.4], rot: [0, 0.4, -0.2] }),
  mint: (into, { rimR, top, rimY }) => mint(into, { at: [-rimR * 0.36, Math.max(top + 0.1, rimY - 0.16), 0.08], rot: [0.1, 0, 0.28] }),
  rosemary: (into, { top }) => rosemary(into, { at: [-0.32, top - 0.5, 0.05], rot: [0, 0, -0.42] }),
  flower: (into, { rimR, rimY }) => flower(into, { at: [rimR - 0.08, rimY + 0.05, 0.2], rot: [-0.25, -0.2, 0.2] }),
  berry: (into, { rimR, rimY }) => strawberry(into, { at: [rimR * 0.72, rimY + 0.16, 0.28], rot: [0.15, 0, -0.5] }),
  olive: olives,
  pineapple: (into, { rimR, rimY }) => pineapple(into, { at: [rimR - 0.02, rimY - 0.12, 0.3], rot: [-0.05, -0.3, -0.34], scale: 1.15 }),
  umbrella: (into, { rimR, rimY }) => umbrella(into, { at: [-rimR * 0.4, rimY - 0.25, 0.1], rot: [0.22, 0, 0.42] }),
  straw: (into, { base, rimR, rimY }) => straw(into, [-rimR * 0.2, base + 0.2], [rimR * 0.5, rimY + 0.95]),
};

/* ── Ice and froth ───────────────────────────────────────────────────── */

const ICE_MAT = () => crystal({ body: 0.5, frost: 0.4, freq: 1.7, tint: 0xf4fbff });
function ice(into, kind, { base, top, inside }) {
  const lump = (geometry, place) => put(into, geometry, ICE_MAT(), { order: 3, casts: false, ...place });
  const floor = (size) => Math.max(base + size * 0.5 + 0.02, top - size * 0.34);
  if (kind === "cubes") {
    const wide = radiusAt(inside, top) - 0.36;
    [[-0.5, 0.1, 0.5, 0], [0.55, 0.55, 0.3, 0.02], [0.02, -0.45, -0.3, 0.04], [-0.42, -0.55, 0.9, -0.42], [0.45, 0.25, 0.2, -0.46], [0, 0.6, 1.3, -0.5]].forEach(([x, z, turn, drop], i) => {
      const y = floor(0.46) + drop;
      if (i > 2 && y < base + 0.22) return;
      lump(new RoundedBoxGeometry(0.46, 0.46, 0.46, 3, 0.07), { at: [x * Math.max(0.2, wide), Math.max(base + 0.25, y), z * Math.max(0.2, wide)], rot: [turn, turn * 2, turn * 0.6] });
    });
  }
  if (kind === "block") lump(new RoundedBoxGeometry(0.98, 0.98, 0.98, 4, 0.1), { at: [0.02, floor(0.98), 0], rot: [0.05, 0.5, 0.08] });
  if (kind === "sphere") lump(new SphereGeometry(0.62, 48, 32), { at: [0, floor(1.24) + 0.06, 0] });
  if (kind === "spear") lump(new RoundedBoxGeometry(0.52, 2.5, 0.52, 3, 0.07), { at: [0, base + 1.28, 0], rot: [0.02, 0.5, 0.05] });
}

function fizz(into, { base, top, inside }) {
  const next = seeded("fizz");
  const bead = crystal({ body: 0.75, freq: 1, writes: false });
  const dot = new SphereGeometry(1, 10, 8);
  for (let i = 0; i < 60; i += 1) {
    const y = base + 0.08 + (top - base - 0.1) * next() ** 0.8; const r = radiusAt(inside, y) * (0.3 + 0.66 * Math.sqrt(next())); const a = (next() - 0.5) * 2.7 + HALF;
    put(into, dot, bead, { at: [Math.cos(a) * r, y, Math.sin(a) * r], scale: 0.012 + next() * 0.018, order: 6, casts: false });
  }
  const rim = radiusAt(inside, top);
  for (let i = 0; i < 64; i += 1) { const a = next() * TAU; put(into, dot, bead, { at: [Math.cos(a) * rim * 0.95, top + 0.01, Math.sin(a) * rim * 0.95], scale: 0.016 + next() * 0.02, order: 7, casts: false }); }
}

function froth(into, color, r, y, h, seed = 1) {
  put(into, rough(lathe([[0, -0.04], [r * 0.98, -0.03], [r, h * 0.05], [r * 0.95, h * 0.26], [r * 0.86, h * 0.45], [r * 0.6, h * 0.78], [r * 0.3, h * 0.96], [0, h]], 72), 0.05, 5, seed), solid({ color, rough: 0.6, wet: 0.25, bump: 0.45, bumpFreq: 13, glowThrough: 0.75 }), { at: [0, y, 0], order: 0 });
}

/* ── A drink ─────────────────────────────────────────────────────────── */

/**
 * A see-through glass with a drink in it.
 * @param {number} level how full it still is, 0 to 1
 * @param {{ dressed?: boolean, lift?: number }} [options] `lift` is how high above the table the glass stands
 */
export function pourOut(into, spec, level, { dressed = true, lift = 0 } = {}) {
  const shape = shapeOf(spec.glass);
  const inside = profileOf(spec.glass);
  const { rimR, rimY } = vessel(into, spec.glass);
  const full = shape.base + (shape.brim - shape.base) * (spec.fill ?? 1);
  const top = shape.base + (full - shape.base) * level;
  const g = { rimR, rimY, top: Math.max(top, shape.base + 0.02), base: shape.base, inside };
  if (level > 0) {
    const thick = Boolean(spec.frozen);
    const body = filledProfile(inside, top).map(([r, y], i) => [Math.max(0, r - 0.012), y + (i === 0 ? 0.004 : 0)]);
    put(into, lathe(body), liquid(spec.look, { from: shape.base + lift, to: top + lift, body: thick ? 1 : 0.78, clarity: thick ? 0 : 0.35 }), { order: 4, casts: true });
    const r = radiusAt(inside, top) - 0.012;
    if (thick) froth(into, spec.frozen, level > 0.9 ? Math.min(r, rimR) : r, top, level > 0.9 ? 0.5 : 0.1, spec.glass.length);
    else {
      put(into, new CircleGeometry(r, 72), surface(spec.look.at(-1)), { at: [0, top, 0], rot: [-HALF, 0, 0], order: 5, casts: false });
      put(into, new TorusGeometry(r - 0.012, 0.014, 8, 96), surface(spec.look.at(-1), { shine: 2.2 }), { at: [0, top + 0.004, 0], rot: [HALF, 0, 0], order: 6, casts: false });
    }
  }
  if (spec.rim) salt(into, rimR + 0.02, rimY);
  if (!dressed) return g;
  if (spec.ice) ice(into, spec.ice, g);
  if (spec.fizz && level > 0) fizz(into, g);
  const stays = level > 0 ? spec.garnish : spec.garnish.filter((name) => ["straw", "umbrella", "olive"].includes(name));
  for (const name of stays) GARNISH[name](into, g);
  return g;
}

function salt(into, r, y) {
  const next = seeded("salt");
  const grain = new BoxGeometry(1, 1, 1);
  const white = solid({ color: 0xffffff, rough: 0.35, glowThrough: 0.5 });
  for (let i = 0; i < 900; i += 1) {
    const a = next() * TAU; const b = next() * TAU; const k = 0.03 + next() * 0.035;
    put(into, grain, white, { at: [Math.cos(a) * (r + Math.cos(b) * k), y + Math.sin(b) * k * 1.3 - 0.01, Math.sin(a) * (r + Math.cos(b) * k)], rot: [next() * 3, next() * 3, 0], scale: 0.018 + next() * 0.02 });
  }
}

/* ── Bottles ─────────────────────────────────────────────────────────── */

const emblem = { shield: (ctx) => { ctx.beginPath(); ctx.moveTo(-34, -36); ctx.quadraticCurveTo(0, -48, 34, -36); ctx.quadraticCurveTo(36, 20, 0, 46); ctx.quadraticCurveTo(-36, 20, -34, -36); ctx.fill(); },
  crown: (ctx) => { ctx.beginPath(); ctx.moveTo(-38, 26); ctx.lineTo(-42, -22); ctx.lineTo(-18, 2); ctx.lineTo(0, -36); ctx.lineTo(18, 2); ctx.lineTo(42, -22); ctx.lineTo(38, 26); ctx.fill(); },
  spade: (ctx) => { ctx.beginPath(); ctx.moveTo(0, -44); ctx.bezierCurveTo(10, -18, 44, -6, 40, 16); ctx.bezierCurveTo(36, 34, 12, 32, 5, 18); ctx.quadraticCurveTo(6, 36, 16, 44); ctx.lineTo(-16, 44); ctx.quadraticCurveTo(-6, 36, -5, 18); ctx.bezierCurveTo(-12, 32, -36, 34, -40, 16); ctx.bezierCurveTo(-44, -6, -10, -18, 0, -44); ctx.fill(); },
  stag: (ctx) => { ctx.lineWidth = 7; ctx.lineCap = "round"; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 8, 6); ctx.quadraticCurveTo(s * 34, -6, s * 30, -40); ctx.moveTo(s * 26, -10); ctx.lineTo(s * 44, -24); ctx.moveTo(s * 22, -4); ctx.lineTo(s * 14, -26); ctx.stroke(); } ctx.beginPath(); ctx.ellipse(0, 20, 13, 22, 0, 0, TAU); ctx.fill(); } };
const labelArt = (paper, ink, trim, mark) => painted(512, 384, (ctx, w, h) => {
  const g = ctx.createLinearGradient(0, 0, w, 0); g.addColorStop(0, paper); g.addColorStop(0.5, "#ffffff"); g.addColorStop(1, paper);
  ctx.fillStyle = paper; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 0.25; ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1;
  ctx.strokeStyle = trim; ctx.lineWidth = 12; ctx.strokeRect(20, 20, w - 40, h - 40); ctx.lineWidth = 3; ctx.strokeRect(38, 38, w - 76, h - 76);
  ctx.save(); ctx.translate(w / 2, 140); ctx.scale(1.7, 1.7); ctx.fillStyle = ink; ctx.strokeStyle = ink; emblem[mark](ctx); ctx.restore();
  ctx.fillStyle = trim; for (const [y, wide, tall] of [[258, 230, 11], [284, 160, 7], [310, 196, 7]]) ctx.fillRect((w - wide) / 2, y, wide, tall);
});

const FIZZ_BOTTLE = rounded([[0, 0.05], [0.4, 0.02], [0.5, 0.06], [0.52, 0.16], [0.52, 1.8], [0.49, 2.15], [0.38, 2.5], [0.25, 2.85], [0.18, 3.2], [0.165, 3.6]], 4);
const BOTTLES = {
  dom: { shape: FIZZ_BOTTLE, glassy: 0x16301e, foil: 0x23281f, label: ["#dfe0b8", "#2c4a30", "#8a7a3a", "shield"], shield: true },
  cristal: { shape: FIZZ_BOTTLE, glassy: ["#b87818", "#f0c050"], clear: 2.9, foil: 0xe8b84e, label: ["#fff3d0", "#a8701c", "#c8923a", "crown"] },
  ace: { shape: FIZZ_BOTTLE, metal: 0xe8b040, foil: 0x17131a, label: ["#17131a", "#f0c868", "#e2ac4a", "spade"], shield: true },
  scotch: { shape: [...rounded([[0, 0.04], [0.52, 0.02], [0.6, 0.08], [0.62, 0.2], [0.62, 1.76], [0.58, 2.05], [0.4, 2.28], [0.24, 2.42], [0.2, 2.6], [0.19, 2.95]], 4), [0.235, 2.97], [0.235, 3.07], [0.19, 3.08]], glassy: ["#6a2606", "#b85c14"], clear: 2.36, stopper: 0x2a1812, label: ["#f4e6c6", "#6a2f14", "#a8742c", "stag"] },
};

/** One of the house's bottles, standing on its own. */
export function bottle(into, id, place = {}) {
  if (id === "louis") { decanter(into, 1, place); return; }
  const { shape, glassy, clear: seeThrough, metal, foil, stopper, label, shield } = BOTTLES[id];
  const body = groupAt(into, place);
  const r = shape[4][0];
  if (metal) put(body, lathe(shape), solid({ color: metal, rough: 0.2, metal: 1, shine: 1.35 }));
  else {
    if (seeThrough) {
      put(body, lathe(filledProfile(shape, seeThrough)), liquid(glassy, { from: 0, to: seeThrough, body: 0.95, clarity: 0.9, glow: 1.2 }), { order: 4 });
      put(body, lathe(shape), glass({ back: true }), { order: 1, casts: false });
    }
    else put(body, lathe(shape), solid({ color: glassy, rough: 0.1, wet: 1, shine: 1.4, glowThrough: 0.5 }));
    put(body, lathe(shape.map(([a, b]) => [a + 0.012, b])), glass({ body: 0.05 }), { order: 8, casts: false });
  }
  if (foil !== undefined) {
    put(body, lathe([[0.3, 2.78], [0.285, 2.86], [0.245, 3.03], [0.21, 3.2], [0.195, 3.6], [0.215, 3.62], [0.225, 3.78], [0.19, 3.9], [0.1, 3.98], [0, 4]]), solid({ color: foil, rough: 0.36, metal: 0.85, bump: 0.3, bumpFreq: 14, shine: 1.4 }), { order: 0 });
    put(body, new TorusGeometry(0.23, 0.022, 8, 40), solid({ color: 0xe2ac4a, rough: 0.25, metal: 1 }), { at: [0, 3.7, 0], rot: [HALF, 0, 0] });
  }
  if (stopper !== undefined) {
    put(body, new CylinderGeometry(0.24, 0.24, 0.42, 36), solid({ color: stopper, rough: 0.4, wet: 0.5 }), { at: [0, 3.3, 0] });
    put(body, new TorusGeometry(0.245, 0.024, 8, 40), solid({ color: 0xe2ac4a, rough: 0.25, metal: 1 }), { at: [0, 3.14, 0], rot: [HALF, 0, 0] });
  }
  const [paper, ink, trim, mark] = label;
  const wide = shield ? 1.5 : 2; const tall = shield ? 0.98 : 1;
  put(body, new CylinderGeometry(r + 0.022, r + 0.022, tall, 48, 1, true, -wide / 2, wide), solid({ map: labelArt(paper, ink, trim, mark), rough: 0.5, metal: 0 }), { at: [0, 1.02, 0], order: 9 });
}

/** The cognac, in the crystal it comes in. */
function decanter(into, level, place = {}) {
  const body = groupAt(into, place);
  const inside = [[0, 0.2], [0.5, 0.22], [0.86, 0.42], [1.02, 0.85], [0.98, 1.3], [0.76, 1.68], [0.42, 1.92], [0.2, 2.06]];
  const curve = inside.flatMap(([r, y], i) => { const next = inside[i + 1]; return next ? [0, 0.25, 0.5, 0.75].map((t) => [r + (next[0] - r) * t + Math.sin(t * Math.PI) * 0.03, y + (next[1] - y) * t]) : [[r, y]]; });
  const flat = { scale: [1, 1, 0.56] };
  const top = 0.2 + 1.36 * level;
  if (level > 0) {
    put(body, lathe(filledProfile(curve, top)), liquid(["#8a2e10", "#c85a18", "#e88a2e"], { from: 0.2, to: top, body: 0.92, glow: 1.25 }), { order: 4, ...flat });
    put(body, new CircleGeometry(radiusAt(curve, top), 48), surface("#e88a2e"), { at: [0, top, 0], rot: [-HALF, 0, 0], scale: [1, 0.56, 1], order: 5, casts: false });
  }
  const outside = curve.map(([r, y]) => [r + 0.07, y]);
  put(body, lathe(outside), glass({ back: true }), { order: 1, casts: false, ...flat });
  put(body, lathe(outside), glass({ body: 0.08 }), { order: 8, casts: false, ...flat });
  put(body, lathe([[0, 0], [0.5, 0], [0.56, 0.05], [0.5, 0.16], [0.4, 0.24], [0, 0.26]]), crystal({ body: 0.4, freq: 4 }), { order: 2, casts: false, ...flat });
  for (let i = 0; i < 15; i += 1) {
    const a = -HALF + 0.42 + (i / 14) * (TAU - 0.84);
    put(body, new IcosahedronGeometry(0.105, 1), crystal({ body: 0.55, freq: 5, bend: 0.62 }), { at: [Math.cos(a) * 1.06, 1.03 + Math.sin(a) * 0.98, 0], order: 7, casts: false });
  }
  put(body, lathe([[0.26, 2], [0.3, 2.06], [0.24, 2.14], [0.22, 2.42], [0.3, 2.46], [0.3, 2.56], [0.2, 2.58]]), solid({ color: 0xf0bc58, rough: 0.22, metal: 1, shine: 1.8 }));
  const top3 = groupAt(body, { at: [0, 2.62, 0] });
  put(top3, new SphereGeometry(0.17, 8, 6), crystal({ body: 0.6, freq: 4, bend: 0.62 }), { at: [0, 0.1, 0], order: 7, casts: false });
  for (const [turn, long] of [[0, 1], [-0.72, 0.78], [0.72, 0.78]]) put(top3, new SphereGeometry(0.16, 8, 6), crystal({ body: 0.6, freq: 4, bend: 0.62 }), { at: [Math.sin(-turn) * 0.36, 0.2 + Math.cos(turn) * 0.4 * long, 0], rot: [0, 0, turn], scale: [0.85, 2.3 * long, 0.55], order: 7, casts: false });
  put(body, new CylinderGeometry(0.34, 0.34, 0.05, 40), solid({ color: 0xf6c86a, rough: 0.34, metal: 0.75, shine: 2 }), { at: [0, 0.98, 0.62], rot: [HALF - 0.05, 0, 0], order: 0 });
  put(body, new TorusGeometry(0.27, 0.02, 8, 40), solid({ color: 0xa8702a, rough: 0.35, metal: 1, shine: 1.6 }), { at: [0, 0.98, 0.65] });
  put(body, blade(0.36, 0.22, { curl: 0.05, cup: 0.05 }), solid({ color: 0xa8702a, rough: 0.35, metal: 1, shine: 1.6, side: DoubleSide }), { at: [0, 0.8, 0.655] });
}

function bucket(into, place) {
  const pail = groupAt(into, place);
  put(pail, lathe([[0, 0], [0.6, 0], ...rounded([[0.66, 0.04], [0.84, 0.4], [0.94, 0.85], [0.96, 1.3], [0.95, 1.58]]), [1.03, 1.62], [1.05, 1.7], [0.98, 1.72], [0.9, 1.6], [0.6, 0.1], [0, 0.08]]), steel());
  put(pail, new TorusGeometry(0.965, 0.022, 8, 80), solid({ color: 0xf0bc58, rough: 0.22, metal: 1, shine: 1.8 }), { at: [0, 1.18, 0], rot: [HALF, 0, 0] });
  for (const s of [-1, 1]) put(pail, new TorusGeometry(0.17, 0.035, 10, 30), solid({ color: 0xf0bc58, rough: 0.22, metal: 1, shine: 1.8 }), { at: [s * 1.06, 1.3, 0], rot: [0, 0.4 * s, 0] });
  const next = seeded("bucket");
  for (let i = 0; i < 46; i += 1) {
    const a = next() * TAU; const r = 0.8 * Math.sqrt(next());
    put(pail, new RoundedBoxGeometry(0.3, 0.3, 0.3, 2, 0.05), solid({ color: 0xeef8ff, rough: 0.12, wet: 1, glowThrough: 0.45, bump: 0.3, bumpFreq: 5, shine: 1.6 }), { at: [Math.cos(a) * r, 1.52 + next() * 0.22 + (0.8 - r) * 0.16, Math.sin(a) * r], rot: [next() * 3, next() * 3, next() * 3] });
  }
}

function sparkler(into, place) {
  const wand = groupAt(into, place);
  put(wand, new CylinderGeometry(0.02, 0.02, 0.5, 8), solid({ color: 0x8a8f98, rough: 0.4, metal: 1 }), { at: [0, -0.2, 0] });
  const next = seeded("sparks");
  for (let i = 0; i < 90; i += 1) {
    const [a, b, long] = [next() * TAU, next() * 2 - 1, 0.24 + next() * 0.4];
    const spark = put(wand, new CylinderGeometry(0.004, 0.011, long, 5), ember(1 - long), { order: 10, casts: false });
    const way = new Vector3(Math.cos(a) * Math.sqrt(1 - b * b), b, Math.sin(a) * Math.sqrt(1 - b * b));
    spark.position.copy(way).multiplyScalar(0.07 + long / 2 + next() * 0.12);
    spark.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), way);
  }
  put(wand, new SphereGeometry(0.09, 16, 12), ember(1), { order: 10, casts: false });
}
const ember = (heat) => { const m = solid({ color: 0x000000 }); m.emissive.setRGB(3.2, 1.1 + heat * 1.5, 0.25 + heat * 1.6); m.onBeforeCompile = () => {}; m.customProgramCacheKey = () => "table-ember"; return m; };

/* ── Things that are not one glass ───────────────────────────────────── */

const HOUSE_POUR = { dom: { glass: "flute", look: ["#eec45c", "#fbeeb4"], fizz: true, garnish: [] }, dram: { glass: "rocks", look: ["#8a3c0c", "#d58a30"], garnish: [], fill: 0.42 } };

const SPECIAL = {
  mug(into, spec, level) {
    const copper = solid({ color: 0xf09a68, rough: 0.26, metal: 1, bump: 0.26, bumpFreq: 3.4, shine: 1.9 });
    put(into, lathe([[0, 0], [0.78, 0], [0.86, 0.06], [0.94, 0.5], [0.97, 1.4], [0.95, 2.1], [1, 2.14], [1, 2.2], [0.93, 2.2], [0.9, 2.1], [0.9, 0.3], [0, 0.25]]), copper);
    put(into, tube([[0.9, 1.75, 0], [1.3, 1.82, 0], [1.56, 1.5, 0], [1.5, 0.95, 0], [1.2, 0.58, 0], [0.9, 0.55, 0]], 0.085, 60), solid({ color: 0xf09a68, rough: 0.2, metal: 1, shine: 1.9 }));
    for (const y of [1.75, 0.55]) put(into, new SphereGeometry(0.13, 18, 12), copper, { at: [0.95, y, 0], scale: [0.6, 1, 1] });
    const top = 0.35 + 1.62 * level;
    if (level > 0) put(into, new CircleGeometry(0.9, 64), surface("#f0d58c"), { at: [0, top, 0], rot: [-HALF, 0, 0], order: 5, casts: false });
    const next = seeded("mule");
    for (let i = 0; i < 14; i += 1) { const a = i * 2.4; const r = 0.62 * Math.sqrt((i + 0.5) / 14); put(into, new RoundedBoxGeometry(0.36, 0.36, 0.36, 3, 0.06), ICE_MAT(), { at: [Math.cos(a) * r, Math.max(0.5, top - 0.02) + next() * 0.12, Math.sin(a) * r], rot: [next() * 3, next() * 3, 0], order: 6, casts: false }); }
    if (level > 0) { const g = { rimR: 0.96, rimY: 2.2, top }; GARNISH.lime(into, g); mint(into, { at: [-0.3, 2.12, 0.1], rot: [0.1, 0, 0.3] }, 1.15); }
  },
  cup(into, spec, level) {
    pourOut(into, spec, level);
    const band = painted(1024, 512, (ctx, w, h) => {
      ctx.fillStyle = "#fff8ea"; ctx.fillRect(0, 0, w, h); ctx.fillStyle = "#2fb6b4"; ctx.fillRect(0, 0, w, 26); ctx.fillRect(0, h - 26, w, 26);
      ctx.fillStyle = "#ff8a4c"; ctx.beginPath(); ctx.arc(w / 2, 292, 126, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = "#ff8a4c"; ctx.lineWidth = 15; ctx.lineCap = "round"; for (let i = 0; i < 7; i += 1) { const a = Math.PI + ((i + 0.5) / 7) * Math.PI; ctx.beginPath(); ctx.moveTo(w / 2 + Math.cos(a) * 150, 292 + Math.sin(a) * 150); ctx.lineTo(w / 2 + Math.cos(a) * 192, 292 + Math.sin(a) * 192); ctx.stroke(); }
      ctx.strokeStyle = "#2fb6b4"; ctx.lineWidth = 19; for (const y of [336, 396]) { ctx.beginPath(); for (let x = 230; x <= 800; x += 6) ctx.lineTo(x, y + Math.sin(x / 31) * 15); ctx.stroke(); }
    });
    put(into, new CylinderGeometry(0.877, 0.775, 1.24, 64, 1, true, -1.25, 2.5), solid({ map: band, rough: 0.45 }), { at: [0, 1.5, 0], order: 0 });
  },
  flight(into, spec, level) {
    const n = spec.pours.length;
    const wood = solid({ color: 0xa4683a, tone: 0x7a4522, toneFreq: 2.4, stretch: [0.5, 6, 6], rough: 0.4, wet: 0.35 });
    put(into, new RoundedBoxGeometry(3.6, 0.2, 1.05, 4, 0.08), wood, { at: [0, 0.1, 0] });
    const gap = 3.35 / n; const size = Math.min(0.92, gap * 0.98);
    spec.pours.forEach((tone, i) => {
      const one = groupAt(into, { at: [(i - (n - 1) / 2) * gap, 0.2, 0], scale: size });
      const deep = `#${tone.slice(1)}`;
      pourOut(one, { glass: "shot", look: [deep, deep], garnish: [] }, level * (spec.foam ? 0.86 : 1));
      if (spec.foam && level > 0.2) { const y = 0.3 + level * 0.86; froth(one, 0xfff3da, radiusAt(smoothProfile("shot"), y) - 0.01, y, 0.17, i + 1); }
    });
  },
  bottle(into, spec, level) {
    if (spec.bubbles) {
      bucket(into, { at: [-0.42, 0, -0.2], scale: 0.98 });
      bottle(into, spec.bottle, { at: [-0.22, 0.32, -0.2], rot: [0, 0.12, -0.17], scale: 0.9 });
      sparkler(into, { at: [0.52, 3.98, -0.2] });
      pourOut(groupAt(into, { at: [1.2, 0, 0.5], scale: 0.62 }), HOUSE_POUR.dom, level);
      return;
    }
    bottle(into, spec.bottle, { at: [-0.52, 0, -0.2], scale: 1.06, rot: [0, 0.15, 0] });
    pourOut(groupAt(into, { at: [0.96, 0, 0.45], scale: 0.72 }), HOUSE_POUR.dram, level);
  },
  decanter(into, spec, level) {
    decanter(into, 1, { at: [-0.44, 0, -0.2], rot: [0, 0.12, 0], scale: 1.08 });
    pourOut(groupAt(into, { at: [1.18, 0, 0.5], scale: 0.62 }), { ...HOUSE_POUR.dram, glass: "snifter", look: ["#7a2c0a", "#cc7024"], fill: 0.8 }, level);
  },
  chocolate(into, spec, level) {
    put(into, new RoundedBoxGeometry(1.86, 0.03, 1.86, 2, 0.012), solid({ color: 0x17121c, tone: 0x221a2a, toneFreq: 20, rough: 0.9 }), { at: [0, 0.015, 0], rot: [0, 0.62, 0] });
    put(into, new RoundedBoxGeometry(1.7, 0.032, 1.7, 2, 0.012), solid({ color: 0xe2ac4a, rough: 0.35, metal: 1 }), { at: [0, 0.012, 0], rot: [0, 0.62, 0], scale: [1.06, 0.9, 1.06] });
    if (level <= 0) { crumbs(into, 0x4a2412, 22, 0.6, 0.05); return; }
    const choc = () => solid({ color: 0x4a2412, tone: 0x3a1a0c, toneFreq: 4, rough: 0.26, wet: 0.55 });
    const left = Math.ceil(level * 4);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].slice(0, left).forEach(([x, z], i) => {
      const square = groupAt(into, { rot: [0, 0.62, 0] });
      put(square, new RoundedBoxGeometry(0.66, 0.42, 0.66, 4, 0.07), choc(), { at: [x * 0.335, 0.24, z * 0.335] });
      put(square, new RoundedBoxGeometry(0.4, 0.05, 0.4, 3, 0.02), choc(), { at: [x * 0.335, 0.46, z * 0.335] });
      if (i === left - 1) put(square, blade(0.42, 0.26, { curl: 0.5, cup: 0.2 }), solid({ color: 0xf0bf52, rough: 0.25, metal: 1, shine: 1.5, side: DoubleSide }), { at: [x * 0.335 - 0.12, 0.5, z * 0.335 + 0.14], rot: [-1.2, 0.3, 0.6] });
    });
    if (left < 4) crumbs(into, 0x4a2412, 16, 0.75, 0.04);
  },
};

export function crumbs(into, color, n, r, size, y = 0.03, flat = 1) {
  const next = seeded(`crumbs${color}`);
  for (let i = 0; i < n; i += 1) { const [a, d] = [next() * TAU, r * Math.sqrt(next())]; put(into, new IcosahedronGeometry(size * (0.4 + next() * 0.7), 0), solid({ color, rough: 0.8 }), { at: [Math.cos(a) * d, y + size * 0.3, Math.sin(a) * d * flat], rot: [next() * 3, next() * 3, 0] }); }
}

/** @param {string} id a drink in drink-art.js @param {number} level how much of it is left, 0 to 1 */
export function drinkModel(id, level) {
  const spec = DRINKS[id];
  return (scene) => { (SPECIAL[spec.glass] ?? pourOut)(scene, spec, level); };
}

/* ── What you pour from ──────────────────────────────────────────────── */

/** A bottle, a carafe or a champagne bottle tipped to the left, its mouth at the left of the picture. */
/** Tip Cascade's tower: a square pyramid of coupes on a gold tray, empty or filled. */
export const TOWER_ROWS = 4;
export function tower(into, filled) {
  const wide = 2.5; const tall = 2.97;
  const side = wide * TOWER_ROWS + 0.7;
  put(into, new RoundedBoxGeometry(side, 0.3, side, 4, 0.12), solid({ color: 0xe0a83c, rough: 0.3, metal: 0.7, shine: 1.6, glowThrough: 0.4 }), { at: [0, 0, 0], order: -2 });
  put(into, new RoundedBoxGeometry(side - 0.4, 0.1, side - 0.4, 3, 0.04), solid({ color: 0x3c0c26, rough: 0.12, wet: 1, shine: 1.2 }), { at: [0, 0.13, 0], order: -1 });
  const drink = { ...DRINKS.foundation_champagne, look: ["#dc9a22", "#ffdc7c"] };
  let order = 0;
  for (let row = 0; row < TOWER_ROWS; row += 1) {
    const across = TOWER_ROWS - row;
    const at = (i) => (i - (across - 1) / 2) * wide;
    // Far glasses are drawn first, so the near ones lie over them.
    for (let back = 0; back < across; back += 1) {
      for (let i = 0; i < across; i += 1) {
        const glassAt = groupAt(into, { at: [at(i), 0.18 + row * tall, at(back)] });
        const base = 0.18 + row * tall;
        pourOut(glassAt, drink, filled ? 1 : 0, { dressed: filled, lift: base });
        glassAt.traverse((node) => { node.renderOrder += order; });
        order += 12;
      }
    }
  }
}

export function pourer(into, kind, color) {
  const tipped = groupAt(into, { at: [-1.6, 0, 0], rot: [0, 0, 1.98] });
  const body = groupAt(tipped, { at: [0, -3.62, 0] });
  if (kind === "fizz") {
    put(body, lathe(FIZZ_BOTTLE), solid({ color: 0x1d3a24, rough: 0.1, wet: 1, shine: 1.4, glowThrough: 0.5 }));
    put(body, lathe([[0.2, 3.3], [0.185, 3.62], [0.12, 3.62]]), solid({ color: 0xe2ac4a, rough: 0.25, metal: 1 }));
    put(body, new CylinderGeometry(0.545, 0.545, 1, 48, 1, true, -1, 2), solid({ map: labelArt("#fff3d0", "#8a5a1c", "#c8923a", "crown"), rough: 0.5 }), { at: [0, 1.05, 0], order: 9 });
    return;
  }
  const shape = kind === "carafe"
    ? rounded([[0, 0.03], [0.62, 0], [0.74, 0.08], [0.78, 0.5], [0.66, 1.2], [0.4, 1.9], [0.3, 2.4], [0.34, 3], [0.44, 3.58]], 2)
    : rounded([[0, 0.03], [0.5, 0], [0.6, 0.07], [0.61, 0.2], [0.61, 1.85], [0.55, 2.2], [0.3, 2.5], [0.2, 2.7], [0.18, 3.1]], 4);
  put(body, lathe(filledProfile(shape, kind === "carafe" ? 3.5 : 3.05)), liquid([color, color], { from: 0, to: 3, body: 0.94, glow: 1.1 }), { order: 4 });
  put(body, lathe(shape), glass({ back: true }), { order: 1, casts: false });
  put(body, lathe(shape.map(([r, y]) => [r + 0.02, y])), glass({ body: 0.07 }), { order: 8, casts: false });
  if (kind === "carafe") { put(body, new TorusGeometry(0.43, 0.03, 10, 48), crystal({ body: 0.5 }), { at: [0, 3.59, 0], rot: [HALF, 0, 0], order: 9, casts: false }); return; }
  put(body, lathe([[0.21, 3], [0.21, 3.16], [0.13, 3.2], [0.07, 3.26], [0.055, 3.62], [0.035, 3.62]]), solid({ color: 0xd3dae2, rough: 0.2, metal: 1, shine: 1.3 }));
  put(body, new CylinderGeometry(0.635, 0.635, 1, 48, 1, true, -1, 2), solid({ map: labelArt("#f6ecd6", "#5a2440", "#c8923a", "shield"), rough: 0.5 }), { at: [0, 1.05, 0], order: 9 });
}
