/** Every plate on the resort's menus as a small model, and what is left of it bite by bite. */
import { BoxGeometry, CapsuleGeometry, CircleGeometry, ConeGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry, IcosahedronGeometry, RoundedBoxGeometry, Shape, SphereGeometry, TorusGeometry, Vector2 } from "/vendor/three.bundle.js";
import { seeded } from "/js/gfx/hash.js";
import { rounded } from "/js/ui/glass-shapes.js";
import { citrus, crumbs, groupAt, mint, put, rough, strawberry, tube } from "./drinks.js";
import { blade, glass, lathe, painted, solid, steel } from "./studio.js";

const HALF = Math.PI / 2;
const TAU = Math.PI * 2;
/** The height food sits at on a plate. */
const ON = 0.1;

/* ── What it is served on ────────────────────────────────────────────── */

function plate(into, { tone = 0xfbf6ec, ring = 0xe2ac4a, slate = false } = {}) {
  put(into, lathe([[0, 0], [1.4, 0], [1.5, 0.03], [2.55, 0.25], [2.62, 0.29], [2.6, 0.33], [2.5, 0.31], [1.72, 0.13], [1.55, ON], [0, ON]], 128), solid({ color: tone, rough: slate ? 0.5 : 0.16, wet: slate ? 0.2 : 0.7, bump: slate ? 0.3 : 0, bumpFreq: 9 }));
  put(into, lathe([[2.34, 0.291], [2.37, 0.3], [2.4, 0.303]], 128), solid({ color: ring, rough: 0.28, metal: 0.8, shine: 1.7, side: DoubleSide }), { casts: false });
}
function board(into) {
  put(into, new RoundedBoxGeometry(5.1, 0.24, 2.9, 5, 0.11), solid({ color: 0xb87a44, tone: 0x824c26, toneFreq: 1.7, stretch: [0.5, 5, 5], rough: 0.42, wet: 0.25, bump: 0.15, bumpFreq: 8 }), { at: [0, 0.12, 0] });
}

/** The middle of the plate at another scale, still sitting on the porcelain. */
const portion = (into, scale) => groupAt(into, { at: [0, ON * (1 - scale), 0], scale });

/* ── Greens and sauces ───────────────────────────────────────────────── */

const GREEN = (color = 0x4fa03c, tone = 0x2f7a30) => solid({ color, tone, toneFreq: 6, rough: 0.45, wet: 0.3, glowThrough: 0.25, side: DoubleSide });
function herbs(into, spots, size = 0.2, y = ON) {
  const next = seeded("herbs");
  spots.forEach(([x, z, h = 0]) => {
    const stalk = groupAt(into, { at: [x, y + h, z], rot: [0, next() * TAU, 0] });
    for (const turn of [-0.7, 0, 0.7]) put(stalk, blade(size, size * 0.62, { curl: 0.5, cup: 0.3 }), GREEN(), { rot: [0.9, turn, 0] });
  });
}
const pool = (into, color, points, y = ON) => points.forEach(([x, z, r, flat = 1]) => put(into, new SphereGeometry(r, 28, 14), solid({ color, rough: 0.12, wet: 1, glowThrough: 0.15 }), { at: [x, y, z], scale: [1, 0.24, flat] }));
/** A smear or a trickle of sauce through a list of [x, z]. */
const swoosh = (into, color, points, r, y = ON, flat = 0.3) => put(into, tube(points.map(([x, z, h = 0]) => [x, h / flat, z]), r, 60), solid({ color, rough: 0.16, wet: 1, glowThrough: 0.12 }), { at: [0, y, 0], scale: [1, flat, 1] });
const slab = (w, h, d, bevel) => new RoundedBoxGeometry(w, h, d, 4, bevel);
function salt(into, spots, y) {
  const next = seeded("flakes");
  for (const [x, z] of spots) for (let i = 0; i < 5; i += 1) put(into, new BoxGeometry(0.05, 0.02, 0.04), solid({ color: 0xffffff, rough: 0.3, glowThrough: 0.5 }), { at: [x + (next() - 0.5) * 0.24, y, z + (next() - 0.5) * 0.24], rot: [next(), next() * 3, next()] });
}
function tomato(into, x, z, r = 0.27, y = ON) {
  put(into, new SphereGeometry(r, 32, 24), solid({ color: 0xd2281e, tone: 0xe8502a, toneFreq: 3, rough: 0.14, wet: 1, glowThrough: 0.15 }), { at: [x, y + r * 0.9, z], scale: [1, 0.92, 1] });
  for (let i = 0; i < 5; i += 1) put(groupAt(into, { at: [x, y + r * 1.8, z], rot: [0, i * 1.256, 0] }), blade(r * 0.6, r * 0.2, { curl: 0.3 }), GREEN(0x4c8a3a), { rot: [1.35, 0, 0] });
}
function raspberry(into, x, z, y = ON, tone = 0xd41440) {
  const next = seeded(`rasp${x}`);
  for (let ring = 0; ring < 5; ring += 1) for (let i = 0; i < 9 - ring; i += 1) { const a = (i / (9 - ring)) * TAU + ring * 0.4; const r = 0.19 * Math.cos(ring * 0.32); put(into, new SphereGeometry(0.068, 14, 10), solid({ color: tone, rough: 0.2, wet: 0.7, glowThrough: 0.3 }), { at: [x + Math.cos(a) * r, y + 0.07 + ring * 0.075 + next() * 0.01, z + Math.sin(a) * r] }); }
}
const blueberry = (into, x, z, y = ON) => { put(into, new SphereGeometry(0.17, 24, 18), solid({ color: 0x33346e, tone: 0x5a5f9c, toneFreq: 5, rough: 0.4, wet: 0.3 }), { at: [x, y + 0.15, z] }); put(into, new TorusGeometry(0.05, 0.02, 6, 14), solid({ color: 0x20204a, rough: 0.6 }), { at: [x, y + 0.31, z + 0.02], rot: [HALF - 0.2, 0, 0] }); };

/* ── Meat ────────────────────────────────────────────────────────────── */

const CRUST = () => solid({ color: 0x6a3014, tone: 0x3a160a, toneFreq: 3.4, rough: 0.42, wet: 0.55, bump: 0.7, bumpFreq: 9 });
/** The inside of a steak: dark at the edge, rose in the middle, with threads of fat. */
const meatFace = (rare = "#c8424a", fat = 10, marbled = false) => painted(512, 256, (ctx, w, h) => {
  const next = seeded(`meat${rare}${fat}`);
  ctx.fillStyle = "#4a1c0e"; ctx.fillRect(0, 0, w, h);
  for (const [inset, color, blur] of [[12, "#8a4a34", 10], [30, "#b85a50", 16], [52, rare, 22]]) { ctx.filter = `blur(${blur}px)`; ctx.fillStyle = color; ctx.fillRect(inset, inset, w - inset * 2, h - inset * 2); }
  ctx.filter = "blur(1px)"; ctx.lineCap = "round";
  for (let i = 0; i < fat; i += 1) {
    ctx.strokeStyle = `rgba(255,${marbled ? 226 : 205},${marbled ? 214 : 180},${marbled ? 0.7 : 0.5})`; ctx.lineWidth = 1.5 + next() * (marbled ? 3.5 : 3); ctx.beginPath();
    let [x, y] = [30 + next() * (w - 60), 24 + next() * (h - 48)]; ctx.moveTo(x, y); const way = next() * TAU;
    for (let k = 0; k < 5; k += 1) { x += Math.cos(way + (next() - 0.5) * 1.6) * 24; y += Math.sin(way + (next() - 0.5) * 1.6) * 16; ctx.lineTo(x, y); }
    ctx.stroke();
  }
});

/** One slice of meat, its cut face to the front. */
function slice(into, face, place, [w, h, d] = [0.95, 0.52, 0.24]) {
  const piece = groupAt(into, place);
  put(piece, slab(w, h, d, 0.07), CRUST());
  const front = new ExtrudeGeometry(pill(w - 0.04, h - 0.04, 0.1), { depth: 0.01, bevelEnabled: false });
  const { position, uv } = front.attributes;
  for (let i = 0; i < position.count; i += 1) uv.setXY(i, position.getX(i) / w + 0.5, position.getY(i) / h + 0.5);
  put(piece, front, solid({ map: face, rough: 0.34, wet: 0.65, glowThrough: 0.12 }), { at: [0, 0, d / 2 + 0.006] });
}
function pill(w, h, r) {
  const s = new Shape(); const [x, y] = [w / 2, h / 2];
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
}

/** A grilled steak lying flat, eaten back to `cut` along x. */
function steak(into, { at, wide = 1.62, deep = 0.98, thick = 0.4, cut = 9, turn = 0, marks = 6, face }) {
  const body = groupAt(into, { at, rot: [0, turn, 0] });
  const edge = Array.from({ length: 64 }, (_, i) => { const a = (i / 64) * TAU; const k = 1 + 0.07 * Math.sin(a * 2 + 0.6) + 0.05 * Math.sin(a * 3 + 2) - 0.09 * Math.exp(-(((a - 4.4) / 0.4) ** 2)); return [Math.min(cut, Math.cos(a) * wide * k), Math.sin(a) * deep * k]; });
  const shape = new Shape(edge.map(([x, y]) => new Vector2(x, y)));
  const round = 0.12;
  put(body, new ExtrudeGeometry(shape, { depth: thick - round * 2, bevelEnabled: true, bevelSize: 0.07, bevelThickness: round, bevelSegments: 6, curveSegments: 20 }), CRUST(), { rot: [-HALF, 0, 0], at: [0, round, 0] });
  const inOutline = (x, z) => ((x / wide) ** 2 + (z / deep) ** 2) < 0.8 && x < cut - 0.08;
  for (let i = 0; i < marks; i += 1) {
    const x0 = -wide * 0.86 + (i / (marks - 1)) * wide * 1.62;
    const run = Array.from({ length: 24 }, (_, k) => [x0 + (k / 23 - 0.5) * 0.9, (k / 23 - 0.5) * deep * 2]).filter(([x, z]) => inOutline(x, z));
    if (run.length > 4) put(body, tube(run.map(([x, z]) => [x, 0, z]), 0.05, 30), solid({ color: 0x1c0a05, rough: 0.5, wet: 0.4 }), { at: [0, thick + 0.005, 0], scale: [1, 0.35, 1] });
  }
  const chord = edge.filter(([x]) => x >= cut - 1e-6).map(([, z]) => z);
  if (chord.length > 1) {
    const [low, high] = [Math.min(...chord), Math.max(...chord)];
    const open = groupAt(body, { at: [cut + 0.075, thick / 2, -(low + high) / 2], rot: [0, HALF, 0] });
    const front = new ExtrudeGeometry(pill(high - low, thick - 0.03, 0.1), { depth: 0.01, bevelEnabled: false });
    const { position, uv } = front.attributes;
    for (let i = 0; i < position.count; i += 1) uv.setXY(i, position.getX(i) / (high - low) + 0.5, position.getY(i) / thick + 0.5);
    put(open, front, solid({ map: face, rough: 0.32, wet: 0.7, glowThrough: 0.12 }));
  }
  return body;
}

/* ── The menus ───────────────────────────────────────────────────────── */

const gone = { 4: 0, 3: 1, 2: 2, 1: 3, 0: 4 };
/** Of three things on a plate: how whole each still is after so many bites. */
const ofThree = (left) => [[1, 1, 1], [1, 1, 0.45], [1, 1, 0], [1, 0, 0], [0, 0, 0]][gone[left]];

export const DISHES = {
  aur_amuse(plateau, left) {
    plate(plateau);
    const into = portion(plateau, 1.2);
    const whole = ofThree(left);
    [[-1.22, 0x7a1236, 0xfff0dc], [0, 0x20222c, 0xf6efe2], [1.22, 0xffa726, 0xfbe6c2]].forEach(([x, top, cream], i) => {
      swoosh(into, [0x9a1a40, 0x4a7a34, 0xe08a1e][i], [[x * 0.72 - 0.3, 0.76], [x * 0.72, 0.86], [x * 0.72 + 0.3, 0.78]], 0.06);
      if (!whole[i]) return;
      const bite = groupAt(into, { at: [x, ON, 0.02 + (i === 1 ? -0.14 : 0)] });
      const flutes = lathe([[0.34, 0], [0.4, 0.02], [0.54, 0.3], [0.56, 0.33], [0.5, 0.33], [0.46, 0.28]], 72);
      const { position } = flutes.attributes;
      for (let k = 0; k < position.count; k += 1) { const a = Math.atan2(position.getZ(k), position.getX(k)); const s = 1 + 0.035 * Math.sin(a * 22); position.setX(k, position.getX(k) * s); position.setZ(k, position.getZ(k) * s); }
      flutes.computeVertexNormals();
      put(bite, flutes, solid({ color: 0xd99a4e, tone: 0xb46a28, toneFreq: 6, rough: 0.6, wet: 0.15, bump: 0.3, side: DoubleSide }));
      const creamy = solid({ color: cream, rough: 0.35, wet: 0.35, glowThrough: 0.35 });
      if (whole[i] < 1) { put(bite, new SphereGeometry(0.45, 32, 16), creamy, { at: [0, 0.22, 0], scale: [1, 0.35, 1] }); crumbs(bite, 0xc98a42, 9, 0.8, 0.045, 0); return; }
      for (let k = 0; k < 5; k += 1) put(bite, new TorusGeometry(Math.max(0.03, 0.31 - k * 0.075), 0.125 - k * 0.008, 14, 40), creamy, { at: [0.015 * k, 0.32 + k * 0.135, 0], rot: [HALF + 0.09, 0, k] });
      if (i === 1) { const next = seeded("caviar"); for (let k = 0; k < 34; k += 1) { const a = next() * TAU; const r = 0.2 * Math.sqrt(next()); put(bite, new SphereGeometry(0.052, 14, 10), solid({ color: top, rough: 0.08, wet: 1, shine: 1.6 }), { at: [Math.cos(a) * r, 0.92 - r * 0.4 + next() * 0.09, Math.sin(a) * r] }); } }
      else put(bite, i ? new SphereGeometry(0.19, 28, 20) : slab(0.26, 0.26, 0.26, 0.05), solid({ color: top, rough: 0.12, wet: 1, glowThrough: i ? 0.4 : 0.12 }), { at: [0, 1, 0], rot: [0.1, 0.5, 0.1] });
      put(bite, blade(0.44, 0.2, { curl: 0.35, cup: 0.35 }), GREEN(0x6ab84a), { at: [0.12, 0.92, 0.05], rot: [0.2, 0.2, -0.75] });
      put(bite, blade(0.32, 0.16, { curl: 0.35, cup: 0.35 }), GREEN(0x8a2a4c, 0x5a1430), { at: [0.06, 0.94, 0.05], rot: [0.3, -0.3, 0.5] });
    });
  },
  aur_tasting(plateau, left) {
    plate(plateau, { ring: 0x8c2f5c });
    const into = portion(plateau, 1.2);
    swoosh(into, 0xf3b04c, [[-1.7, 0.5], [-0.9, 0.98], [0.2, 0.82], [1.1, 0.5], [1.75, 0.58]], 0.2, ON, 0.22);
    pool(into, 0x5a1020, [[1.5, 0.05, 0.15], [1.72, 0.3, 0.1], [-1.72, 0.02, 0.13], [-1.5, 0.94, 0.09], [1.2, 0.98, 0.1]]);
    if (!left) { crumbs(into, 0x6a3014, 14, 1.2, 0.04, ON); return; }
    const face = meatFace("#d8505a", 7);
    for (let i = 0; i < left; i += 1) slice(into, face, { at: [-0.98 + i * 0.4, ON + 0.36 + (i ? 0.02 : 0), 0.14 - i * 0.07], rot: [-0.5, 0.42, -0.06] }, [1.08, 0.66, 0.27]);
    for (let i = 0; i < Math.min(6, left * 2 - 1); i += 1) {
      const stalk = groupAt(into, { at: [0.85 + i * 0.13, ON + 0.08 + (i % 2) * 0.15, -0.55 + (i % 3) * 0.1], rot: [0.42, 0, -1.02 + i * 0.05] });
      put(stalk, new CapsuleGeometry(0.075, 1.15, 6, 16), solid({ color: 0x6aa83e, tone: 0x4c8a30, toneFreq: 3, rough: 0.34, wet: 0.7, glowThrough: 0.18 }), { at: [0, 0.35, 0] });
      put(stalk, new ConeGeometry(0.1, 0.42, 16), solid({ color: 0x4a7a34, tone: 0x6a4a6a, toneFreq: 8, rough: 0.4, wet: 0.5, bump: 0.9, bumpFreq: 14 }), { at: [0, 1.12, 0] });
    }
    herbs(into, [[-0.2, -0.35, 0.72], [-0.75, -0.02, 0.62]], 0.24);
    for (const [x, z] of [[1.02, 0.3], [-1.35, -0.55]]) for (let i = 0; i < 5; i += 1) put(groupAt(into, { at: [x, ON + 0.12, z], rot: [0.5, 0, i * TAU / 5] }), blade(0.2, 0.16, { curl: 0.3 }), solid({ color: 0xc86ae0, tone: 0xf0b0f0, toneFreq: 6, rough: 0.5, glowThrough: 0.4, side: DoubleSide }), { rot: [-0.9, 0, 0] });
  },
  aur_steak(into, left) {
    plate(into);
    pool(into, 0x3c1408, [[0.1, 0.5, 1.35, 0.42]]);
    const face = meatFace("#c83c44", 9);
    if (!left) { crumbs(into, 0x5a2a14, 16, 1.4, 0.05, ON); return; }
    steak(into, { at: [-0.62, ON, -0.1], wide: 1.32, deep: 1, thick: 0.46, cut: [0, -0.35, 0.1, 0.45, 0.45][left], turn: 0.12, marks: 5, face });
    for (let i = 0; i < left - 1; i += 1) slice(into, face, { at: [0.28 + i * 0.4, ON + 0.27, 0.2 - i * 0.13], rot: [-0.72, 0.62, -0.05] }, [1.25, 0.5, 0.26]);
    if (left > 2) {
      put(into, slab(0.42, 0.13, 0.42, 0.05), solid({ color: 0xffe48a, rough: 0.3, wet: 0.8, glowThrough: 0.35 }), { at: [-0.8, ON + 0.54, 0.02], rot: [0.05, 0.5, 0.03] });
      pool(into, 0xf6d264, [[-0.72, 0.1, 0.36, 0.8]], ON + 0.46);
      const twig = groupAt(into, { at: [-1.4, ON + 0.52, 0.2], rot: [0, 0.28, 0] });
      put(twig, tube([[0, 0, 0], [0.5, 0.05, 0], [1.1, 0.02, -0.06]], 0.022), solid({ color: 0x6b6a3a, rough: 0.7 }));
      for (let i = 0; i < 32; i += 1) put(twig, new CapsuleGeometry(0.018, 0.17, 4, 8), GREEN(0x5a9a52), { at: [0.1 + i * 0.03, 0.05, (i % 2 ? 0.07 : -0.07)], rot: [i % 2 ? 1.2 : -1.2, 0, -0.75] });
    }
    tomato(into, 1.62, 0.34); if (left > 1) tomato(into, 1.28, 0.78, 0.23); tomato(into, 1.62, -0.24, 0.21);
  },
  aur_dessert(into, left) {
    plate(into, { ring: 0x7a4a2c });
    pool(into, 0x3a1608, [[0.1, 0.24, 1.42, 0.6], [1.62, 0.52, 0.15], [1.9, 0.3, 0.09], [-1.66, 0.6, 0.12]]);
    crumbs(into, 0x5a3018, 60, 0.95, 0.07, ON + 0.05, 0.7);
    raspberry(into, -1.3, 0.12, ON + 0.02); raspberry(into, -1.05, 0.62, ON + 0.02); if (left > 1) raspberry(into, 1.4, 0.05, ON + 0.02);
    mint(into, { at: [-1.42, ON + 0.12, -0.32], rot: [0.2, 0, 0.2] }, 0.62);
    if (!left) return;
    const shell = () => solid({ color: 0x542814, tone: 0x431d0d, toneFreq: 1.6, rough: 0.15, wet: 0.9, shine: 1.25, side: DoubleSide });
    const ball = groupAt(into, { at: [0.1, ON + 0.92, -0.12] });
    if (left === 4) {
      put(ball, new SphereGeometry(0.94, 72, 48), shell());
      const next = seeded("leaf");
      for (let i = 0; i < 9; i += 1) { const a = -0.4 + next() * 1.9; const up = 0.75 + next() * 0.75; put(groupAt(ball, { rot: [0, a, 0] }), blade(0.26 + next() * 0.14, 0.2, { curl: 0.1, cup: 0.1, ruffle: 0.5, seg: 7 }), solid({ color: 0xf6c04a, rough: 0.24, metal: 1, shine: 2, side: DoubleSide }), { at: [0, Math.sin(up) * 0.95, Math.cos(up) * 0.95], rot: [-up, next() * 0.4, next() * 3] }); }
      put(ball, tube([[-0.5, 0.86, 0.2], [-0.1, 0.99, 0.12], [0.3, 0.94, 0.16], [0.62, 0.74, 0.18], [0.78, 0.4, 0.3]], 0.085), solid({ color: 0x2e1006, rough: 0.1, wet: 1 }));
      return;
    }
    const open = [0, 1.05, 1.5, 1.95][4 - left];
    put(ball, new SphereGeometry(0.94, 72, 48, 0, TAU, open, Math.PI - open), shell());
    put(ball, rough(new SphereGeometry(0.8, 48, 30), 0.05, 4), solid({ color: 0xf4dcb8, tone: 0xd8a068, toneFreq: 3, rough: 0.5, wet: 0.25, bump: 0.4 }), { at: [0, [0, -0.06, -0.34, -0.62][4 - left], 0], scale: [1.08, [0, 0.86, 0.7, 0.42][4 - left], 1.08] });
    for (let i = 0; i < 3; i += 1) put(into, new SphereGeometry(0.9, 7, 5, i * 1.3, 2.1, 0, 0.46), shell(), { at: [1.05 - i * 0.85, ON - 0.76, 0.98 - (i % 2) * 0.1], rot: [0.06, i * 1.7, 0.05] });
  },
  bg_guacamole(into, left) {
    board(into);
    const stone = solid({ color: 0x5c5860, tone: 0x3c3a42, toneFreq: 14, rough: 0.85, bump: 1.1, bumpFreq: 22 });
    const bowl = groupAt(into, { at: [0.45, 0.24, 0] });
    for (let i = 0; i < 3; i += 1) put(bowl, new ConeGeometry(0.26, 0.5, 14), stone, { at: [Math.cos(i * 2.09 + 0.52) * 0.68, 0.2, Math.sin(i * 2.09 + 0.52) * 0.68], rot: [Math.PI, 0, 0] });
    put(bowl, lathe([[0, 0.22], [0.6, 0.24], [1.05, 0.52], [1.32, 0.98], [1.38, 1.02], [1.3, 1.08], [1.18, 1.02], [0.95, 0.66], [0.5, 0.42], [0, 0.38]], 80), stone);
    if (left) {
      const h = 0.3 + left * 0.16;
      const r = [0, 0.86, 0.98, 1.06, 1.14][left];
      const mash = groupAt(bowl, { at: [0, h, 0] });
      put(mash, rough(lathe([[0, -0.05], [r, -0.03], [r * 0.93, 0.13], [r * 0.7, 0.26], [r * 0.4, 0.33], [0, 0.35]], 72), 0.075, 5, left), solid({ color: 0x8cb83e, tone: 0x5f942c, toneFreq: 3.4, rough: 0.42, wet: 0.6, bump: 0.7, bumpFreq: 9, glowThrough: 0.2 }));
      const next = seeded("guac");
      for (let i = 0; i < 9 + left * 5; i += 1) { const a = next() * TAU; const d = 0.82 * r * Math.sqrt(next()); const kind = i % 3; put(mash, slab(0.15, 0.13, 0.15, 0.03), kind === 2 ? solid({ color: 0xc88ad0, tone: 0xf6eefa, toneFreq: 7, rough: 0.3, wet: 0.6, glowThrough: 0.3 }) : solid({ color: 0xd8301e, rough: 0.2, wet: 0.9, glowThrough: 0.15 }), { at: [Math.cos(a) * d, 0.36 - (d / r) ** 2 * 0.24, Math.sin(a) * d], rot: [next(), next() * 3, next()] }); }
      herbs(mash, [[-0.2, 0.25, 0.32], [0.28, 0.05, 0.34], [0.05, -0.35, 0.3]], 0.22, 0);
    }
    const next = seeded("chips");
    const chip = (place) => {
      const s = new Shape(); s.moveTo(-0.42, -0.3); s.quadraticCurveTo(0, -0.38, 0.42, -0.3); s.quadraticCurveTo(0.26, 0.12, 0, 0.48); s.quadraticCurveTo(-0.26, 0.12, -0.42, -0.3);
      const geo = new ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2, steps: 1, curveSegments: 14 });
      const p = geo.attributes.position; for (let i = 0; i < p.count; i += 1) p.setZ(i, p.getZ(i) + 0.4 * p.getX(i) ** 2 - 0.22 * p.getY(i) ** 2);
      geo.computeVertexNormals();
      put(into, geo, solid({ color: 0xf0b04a, tone: 0xd08a2c, toneFreq: 5, rough: 0.55, wet: 0.15, bump: 0.8, bumpFreq: 14, glowThrough: 0.12 }), place);
    };
    const around = [[-1.62, 0.55, 0.2, 1.1], [-1.95, 0.42, -0.42, 1.25], [-1.35, 0.42, 0.75, 1.35], [-1.98, 0.36, 0.52, 1.45], [-1.5, 0.66, -0.3, 0.9], [-1.15, 0.98, -0.42, 0.45], [-1.72, 0.8, 0.12, 0.8], [-0.78, 1.42, -0.5, 0.2]];
    around.slice(0, left * 2).forEach(([x, y, z, lean]) => chip({ at: [x, y, z], rot: [-lean, (next() - 0.5) * 1.2, (next() - 0.5) * 1.6], scale: 1.05 }));
    if (left < 4) crumbs(groupAt(into, { at: [-1.5, 0, 0.3] }), 0xe2a040, 12, 0.7, 0.05, 0.24);
    citrus(into, "lime", 0.4, { at: [2.02, 0.42, 0.62], rot: [-0.62, -0.3, 0.1] }, { thick: 0.34 });
  },
  bg_ceviche(plateau, left) {
    plate(plateau, { ring: 0x34a3bf });
    const into = portion(plateau, 1.14);
    const whole = ofThree(left);
    [["#ffcf9e", 0xff9468, 0xffe6d8], ["#eaf2c8", 0xfaf2e8, 0xffdccb], ["#ff9f86", 0xe8545c, 0xffb0a4]].forEach(([juice, one, two], i) => {
      const cup = groupAt(into, { at: [(i - 1) * 1.34, ON, i === 1 ? -0.2 : 0.06] });
      const wall = [[0, 0.02], [0.36, 0.02], [0.4, 0.06], [0.58, 0.9]];
      put(cup, lathe(wall), glass({ back: true }), { order: 1, casts: false });
      put(cup, lathe(wall), glass({ body: 0.1 }), { order: 8, casts: false });
      put(cup, new TorusGeometry(0.585, 0.024, 10, 64), glass({ body: 0.5 }), { at: [0, 0.9, 0], rot: [HALF, 0, 0], order: 9, casts: false });
      const h = 0.16 + 0.46 * whole[i];
      put(cup, lathe([[0, 0.05], [0.36, 0.05], [0.38, 0.09], [0.36 + h * 0.2, h], [0, h]]), solid({ color: juice, rough: 0.14, wet: 1, glowThrough: 0.45 }));
      if (!whole[i]) return;
      const next = seeded(`ceviche${i}`);
      for (let k = 0; k < 26 * whole[i]; k += 1) { const a = next() * TAU; const r = 0.4 * Math.sqrt(next()); put(cup, slab(0.2, 0.17, 0.2, 0.05), solid({ color: k % 2 ? one : two, tone: k % 2 ? two : 0xffffff, toneFreq: 6, rough: 0.2, wet: 1, glowThrough: 0.3 }), { at: [Math.cos(a) * r, h + 0.04 + next() * 0.24 * (1 - r), Math.sin(a) * r], rot: [next() * 3, next() * 3, 0] }); }
      for (let k = 0; k < 4; k += 1) put(cup, new TorusGeometry(0.17 + next() * 0.08, 0.018, 8, 30, 3.6), solid({ color: 0xb0408c, tone: 0xf2d8ec, toneFreq: 5, rough: 0.25, wet: 0.8, glowThrough: 0.3 }), { at: [(next() - 0.5) * 0.4, h + 0.27, (next() - 0.5) * 0.4], rot: [1.1 + next() * 0.6, next(), next() * 3] });
      herbs(cup, [[-0.12, 0.14, h + 0.3], [0.2, -0.08, h + 0.28]], 0.2, 0);
      if (i === 1) citrus(cup, "lime", 0.3, { at: [0.5, 0.92, 0.18], rot: [-0.1, -0.35, 0.2] });
      if (i === 0) for (const x of [-0.24, 0]) put(cup, blade(0.62, 0.3, { curl: 0.4, cup: 0.35, ruffle: 0.12 }), solid({ color: 0xe8a040, rough: 0.6, bump: 0.6, side: DoubleSide }), { at: [x, 0.5, -0.24], rot: [-0.15, 0, 0.35 + x] });
    });
  },
  bg_brunch(into, left) {
    plate(into, { ring: 0xf0803a });
    const cakes = [0, 1, 3, 4, 4][left];
    for (let i = 0; i < cakes; i += 1) {
      const cake = groupAt(into, { at: [0.98 + (i % 2) * 0.05, ON + i * 0.19, -0.3], rot: [0.02 * (i % 2 ? 1 : -1), i, 0.02] });
      put(cake, lathe([[0, 0], [0.86, 0], [0.96, 0.06], [0.97, 0.12], [0.88, 0.19], [0, 0.19]], 64), solid({ color: 0xf0c27a, rough: 0.7, bump: 0.3, bumpFreq: 16 }));
      put(cake, lathe([[0, 0.196], [0.82, 0.194], [0.885, 0.178]].reverse(), 64), solid({ color: 0xc07a34, tone: 0xdc9c50, toneFreq: 2.6, rough: 0.45, wet: 0.2, side: DoubleSide }));
    }
    if (cakes) {
      const top = ON + cakes * 0.19;
      pool(into, 0xa8540e, [[1, -0.3, 0.6, 0.8]], top - 0.02);
      for (const [x, z, long] of [[0.72, 0.42, 0.42], [1.2, 0.48, 0.6], [1.66, 0.2, 0.36]]) put(into, new CapsuleGeometry(0.085, Math.min(long, cakes * 0.16), 6, 14), solid({ color: 0xa8540e, rough: 0.08, wet: 1, glowThrough: 0.25 }), { at: [x, top - 0.02 - Math.min(long, cakes * 0.16) / 2, z], scale: [1, 1, 0.6] });
      put(into, slab(0.4, 0.15, 0.4, 0.05), solid({ color: 0xffe690, rough: 0.3, wet: 0.7, glowThrough: 0.35 }), { at: [0.98, top + 0.1, -0.28], rot: [0.04, 0.6, 0.05] });
    }
    const egg = (x, z, k) => {
      put(into, rough(lathe([[0, 0], [0.78, 0], [0.84, 0.03], [0.76, 0.075], [0.4, 0.1], [0, 0.12]], 72), 0.09, 3.2, k), solid({ color: 0xfffaf0, tone: 0xfff2d4, toneFreq: 3, rough: 0.28, wet: 0.7, glowThrough: 0.2 }), { at: [x, ON, z], scale: [0.95, 1, 0.8] });
      put(into, new SphereGeometry(0.29, 36, 24), solid({ color: 0xffa81c, rough: 0.12, wet: 1, glowThrough: 0.3 }), { at: [x + 0.02, ON + 0.12, z], scale: [1, 0.66, 1] });
    };
    if (left > 1) egg(-1.02, -0.52, 1);
    if (left > 2) egg(-0.5, 0.2, 2);
    for (let i = 0; i < [0, 1, 2, 2, 3][left]; i += 1) {
      const strip = tube(Array.from({ length: 12 }, (_, k) => [-1.75 + k * 0.145, 0.1 + Math.sin(k * 1.35 + i) * 0.09, 0]), 0.1, 90);
      put(into, strip, solid({ color: 0x9a2c1c, tone: 0xf0b898, toneFreq: 3.2, stretch: [0.3, 1, 5], toneEdge: [0.5, 0.62], rough: 0.3, wet: 0.8 }), { at: [0.1, ON + 0.02, 0.72 + i * 0.2], scale: [1, 1, 0.9], rot: [0, 0.1 - i * 0.05, 0] });
    }
    if (left) { strawberry(into, { at: [1.55, ON + 0.24, 0.72], rot: [1.3, 0, 0.6] }, 0.9); blueberry(into, 1.05, 0.92); if (left > 1) { blueberry(into, 0.82, 0.78); blueberry(into, 1.9, 0.4); } }
    else { pool(into, 0xffb02e, [[-0.7, -0.1, 0.42, 0.6]]); pool(into, 0xa8540e, [[0.9, 0.1, 0.5, 0.5]]); crumbs(into, 0xc98a42, 16, 1.5, 0.05, ON); }
    if (left > 1) herbs(into, [[-1, -0.5, 0.3], [-0.46, 0.22, 0.32]], 0.13);
  },
  bg_enchiladas(into, left) {
    plate(into, { ring: 0xd8402a });
    pool(into, 0x7aa83a, [[0, 0.1, [1.3, 1.3, 1.5, 1.66, 1.72][left], 0.6]]);
    if (!left) { crumbs(into, 0xe0a85a, 12, 1.2, 0.05, ON); return; }
    const next = seeded("suizas");
    [-0.72, 0.02, 0.76].forEach((z, i) => {
      const eaten = Math.max(0, Math.min(1, (left / 4) * 3 - i));
      if (eaten < 0.2) return;
      const long = eaten < 1 ? 1.5 : 2.7;
      const one = groupAt(into, { at: [-(2.7 - long) / 2 + (i - 1) * 0.12, ON + 0.32, z], rot: [0, 0.1, 0] });
      const over = (k) => ({ rot: [0, 0, HALF], scale: [k, 1, k] });
      put(one, new CapsuleGeometry(0.34, long - 0.36, 10, 40), solid({ color: 0xf2c880, tone: 0xbc7834, toneFreq: 3.4, toneEdge: [0.55, 0.72], rough: 0.62, bump: 0.3 }), { ...over(1) });
      if (eaten < 1) put(one, new CircleGeometry(0.31, 30), solid({ color: 0xf6e6cc, tone: 0xa8683c, toneFreq: 8, rough: 0.7, bump: 1, bumpFreq: 14 }), { at: [long / 2 - 0.02, 0, 0], rot: [0, HALF, 0] });
      const blanket = (material, k, share, bumps, seed) => {
        const geo = new CapsuleGeometry(0.34, long * share, 14, 56, 24);
        const p = geo.attributes.position;
        for (let v = 0; v < p.count; v += 1) { const wave = 1 + bumps * (Math.sin(p.getY(v) * 7 + seed) * Math.cos(Math.atan2(p.getZ(v), p.getX(v)) * 3 + seed) + 0.5 * Math.sin(p.getY(v) * 15 + seed * 3)); p.setX(v, p.getX(v) * wave); p.setZ(v, p.getZ(v) * wave); p.setY(v, p.getY(v) * (1 + bumps * Math.sin(Math.atan2(p.getZ(v), p.getX(v)) * 5 + seed))); }
        geo.computeVertexNormals();
        put(one, geo, material, { ...over(k), at: [0, 0.03, 0] });
      };
      blanket(solid({ color: 0x86b440, tone: 0x639a32, toneFreq: 3, rough: 0.24, wet: 0.9, bump: 0.3, bumpFreq: 8, glowThrough: 0.15 }), 1.1, 0.56, 0.035, i);
      const melt = groupAt(one, { at: [0, 0.075, -0.01] });
      const cheese = rough(new SphereGeometry(0.4, 60, 30), 0.05, 7, i + 2);
      put(melt, cheese, solid({ color: 0xffe39a, tone: 0xe8a848, toneFreq: 4, toneEdge: [0.52, 0.8], rough: 0.3, wet: 0.7, bump: 0.35, glowThrough: 0.25 }), { scale: [long * 0.82, 0.86, 0.72] });
      const zig = Array.from({ length: 11 }, (_, k) => [(-0.36 + (k / 10) * 0.72) * long, (k % 2 ? 0.17 : -0.12)]);
      put(one, tube(zig.map(([x, y]) => [x, 0.43 - y * y * 1.1 - Math.abs(x / long) ** 2 * 0.3, y]), 0.034, 110), solid({ color: 0xffffff, rough: 0.2, wet: 0.8, glowThrough: 0.3 }));
      for (let k = 0; k < 3; k += 1) put(one, new TorusGeometry(0.13, 0.022, 8, 30), solid({ color: 0xb04490, tone: 0xf4dcee, toneFreq: 6, rough: 0.25, wet: 0.8, glowThrough: 0.3 }), { at: [(k - 1) * long * 0.24 + next() * 0.1, 0.45, 0.02], rot: [HALF - 0.25, 0.15, 0] });
      herbs(one, [[-0.16 * long, 0.12, 0.44], [0.14 * long, 0.08, 0.45]], 0.17, 0);
    });
  },
  ss_oysters(into, left) {
    put(into, lathe([[0, 0], [1.9, 0], [2, 0.06], [2.5, 0.42], [2.6, 0.44], [2.6, 0.5], [2.46, 0.5], [2.35, 0.42], [0, 0.4]], 110), solid({ color: 0xe2e9f0, rough: 0.2, metal: 1, shine: 1.9 }));
    const next = seeded("crushed");
    const chill = [0xf2fbff, 0xdcf0fa, 0xffffff].map((color) => solid({ color, rough: 0.14, wet: 1, glowThrough: 0.5, shine: 1.5 }));
    for (let i = 0; i < 420; i += 1) { const a = next() * TAU; const r = 2.3 * Math.sqrt(next()); put(into, new IcosahedronGeometry(0.1 + next() * 0.09, 0), chill[i % 3], { at: [Math.cos(a) * r, 0.44 + (1 - r / 2.3) * 0.2 + next() * 0.05, Math.sin(a) * r], rot: [next() * 3, next() * 3, 0] }); }
    const spots = [[-1.35, -0.62, 0.5], [0, -1.05, 0], [1.35, -0.62, -0.5], [-1.6, 0.42, 0.9], [-0.55, 0.12, 0.25], [0.6, 0.12, -0.25], [1.6, 0.46, -0.9], [-0.55, 1.05, 0.4], [0.6, 1.1, -0.4]];
    const full = [0, 2, 4, 7, 9][left];
    spots.forEach(([x, z, turn], i) => {
      const shell = groupAt(into, { at: [x, 0.62 + (1 - Math.hypot(x, z) / 2.3) * 0.18, z], rot: [0.16, turn, 0], scale: 1.04 });
      const curve = lathe([[0, -0.13], [0.24, -0.12], [0.44, -0.03], [0.55, 0.09], [0.57, 0.12], [0.5, 0.1], [0.38, 0.02], [0.2, -0.05], [0, -0.06]], 60);
      const p = curve.attributes.position;
      for (let k = 0; k < p.count; k += 1) { const a = Math.atan2(p.getZ(k), p.getX(k)); const s = 1 + 0.05 * Math.sin(a * 9 + i) + 0.04 * Math.sin(a * 5 + i * 2); p.setX(k, p.getX(k) * s * 0.76); p.setZ(k, p.getZ(k) * s * (Math.sin(a) > 0 ? 1.18 : 1)); p.setY(k, p.getY(k) + 0.02 * Math.sin(a * 9 + i) * Math.hypot(p.getX(k), p.getZ(k))); }
      curve.computeVertexNormals();
      put(shell, curve, solid({ color: 0xd9d2de, tone: 0x6c6880, toneFreq: 4.5, toneEdge: [0.45, 0.75], rough: 0.24, wet: 0.7, bump: 0.35, bumpFreq: 8, shine: 1.3, side: DoubleSide }));
      if (i >= full) return;
      put(shell, rough(new SphereGeometry(0.36, 36, 22), 0.03, 7, i + 1), solid({ color: 0xe6d8c2, tone: 0xa89c90, toneFreq: 4, rough: 0.1, wet: 1, glowThrough: 0.25, shine: 1.4 }), { at: [0, 0.02, 0.05], scale: [0.78, 0.3, 1.08] });
      put(shell, rough(new SphereGeometry(0.2, 24, 16), 0.02, 9, i), solid({ color: 0xf6ecdc, rough: 0.1, wet: 1, glowThrough: 0.35 }), { at: [0.02, 0.09, -0.06], scale: [0.9, 0.42, 1] });
      put(shell, new SphereGeometry(0.035, 10, 8), solid({ color: 0xd02a3a, rough: 0.2, wet: 1 }), { at: [0.05, 0.18, 0.06] });
    });
    for (const [x, z, turn] of [[2.02, 1.06, -0.3], [-1.98, 1.1, 0.4]]) citrus(into, "lemon", 0.4, { at: [x * 0.86, 0.86, z * 0.98], rot: [-0.72, turn, 0.1] }, { thick: 0.38 });
  },
  ss_wagyu(into, left) {
    plate(into, { tone: 0x2c2832, slate: true });
    swoosh(into, 0xe89a2a, [[-1.7, 0.86], [-0.8, 1.08], [0.3, 1.04], [1.1, 0.88]], 0.06);
    const face = meatFace("#e0626e", 90, true);
    const n = [0, 2, 3, 5, 6][left];
    for (let i = 0; i < n; i += 1) slice(into, face, { at: [-1.3 + i * 0.47, ON + 0.36, 0.06 - Math.abs(2.5 - i) * -0.02], rot: [-0.62, 0.34, -0.04] }, [1.24, 0.66, 0.29]);
    if (left) salt(into, Array.from({ length: n }, (_, i) => [-1.3 + i * 0.47, -0.1]), ON + 0.57);
    const wasabi = groupAt(into, { at: [1.62, ON, 0.48] });
    put(wasabi, rough(new ConeGeometry(0.28, 0.36, 40, 8), 0.035, 8), solid({ color: 0x9cc65c, rough: 0.55, bump: 0.6, bumpFreq: 16, glowThrough: 0.2 }), { at: [0, 0.17, 0] });
    for (let i = 0; i < 4; i += 1) put(groupAt(into, { at: [1.66, ON + 0.05, -0.28], rot: [0, i * 1.5, 0] }), blade(0.44, 0.38, { curl: 0.7, cup: 0.4, ruffle: 0.08 }), solid({ color: 0xffc2b4, tone: 0xffe2d2, toneFreq: 5, rough: 0.25, wet: 0.7, glowThrough: 0.45, side: DoubleSide }), { rot: [0.7, 0, 0] });
    if (left > 1) herbs(into, [[-1.55, 0.6], [1.2, 0.82]], 0.2);
    if (!left) crumbs(into, 0x8a4a34, 10, 1.1, 0.035, ON);
  },
  ss_prime(into, left) {
    plate(into);
    pool(into, 0x3c1408, [[-0.1, 0.56, 1.3, 0.4]]);
    const face = meatFace("#c4383e", 12);
    const bone = solid({ color: 0xf0e2c6, tone: 0xd0b48a, toneFreq: 3, rough: 0.42, wet: 0.35, bump: 0.25, bumpFreq: 8 });
    put(into, tube([[-1, 0.3, -0.52], [0.7, 0.34, -0.74], [1.55, 0.44, -0.95], [2.35, 0.62, -1.2]], 0.15, 60), bone, { at: [0, ON - 0.02, 0] });
    for (const z of [-0.09, 0.1]) put(into, new SphereGeometry(0.19, 24, 18), bone, { at: [2.36, ON + 0.6, -1.2 + z] });
    if (!left) { crumbs(into, 0x5a2a14, 18, 1.3, 0.05, ON); return; }
    steak(into, { at: [-0.32, ON, 0.02], wide: 1.6, deep: 1.05, thick: 0.52, cut: [0, -0.7, -0.05, 0.6, 9][left], turn: 0.1, marks: 6, face });
    if (left > 1) salt(into, [[-0.8, 0.2], [-0.4, -0.2], [-1.1, -0.1]], ON + 0.56);
    for (const [x, z, s] of [[1.5, 0.52, 1], [1.24, 0.86, 0.82]].slice(0, left > 1 ? 2 : 1)) {
      put(into, lathe([[0, 0], [0.24, 0.02], [0.32, 0.14], [0.26, 0.3], [0.1, 0.4], [0.05, 0.52], [0, 0.53]], 40), solid({ color: 0xf4e4c4, tone: 0xd49a58, toneFreq: 3.6, stretch: [3, 0.7, 3], rough: 0.42, wet: 0.45, bump: 0.6, bumpFreq: 6 }), { at: [x, ON, z], scale: s });
    }
    for (let i = 0; i < Math.min(3, left); i += 1) put(into, tube([[-1.9 + i * 0.1, 0.12, 0.3 + i * 0.24], [-1.6 + i * 0.2, 0.2, 0.56 + i * 0.22], [-1.1 + i * 0.24, 0.13, 0.74 + i * 0.2], [-0.8 + i * 0.24, 0.1, 0.76 + i * 0.16]], 0.1, 40), solid({ color: 0x5f9a3a, tone: 0x2c5a22, toneFreq: 4, rough: 0.24, wet: 0.9, bump: 0.5, bumpFreq: 6 }), { at: [0, ON, 0] });
  },
  ss_fries(into, left) {
    plate(into, { ring: 0x3a2a1c });
    const pail = groupAt(into, { at: [-0.35, ON, -0.15] });
    const next = seeded("fries");
    const fry = (into2, place, long) => put(into2, slab(0.17, long, 0.17, 0.035), solid({ color: [0xf6c254, 0xeeb044, 0xffd272][Math.floor(next() * 3)], tone: 0xd68e32, toneFreq: 3.5, toneEdge: [0.58, 0.85], rough: 0.5, wet: 0.2, bump: 0.35, bumpFreq: 10, glowThrough: 0.12 }), place);
    const n = [0, 9, 18, 30, 44][left];
    for (let i = 0; i < n; i += 1) { const a = i * 2.4; const r = 0.56 * Math.sqrt((i + 0.5) / 44); const long = 1.3 + next() * 0.5; fry(pail, { at: [Math.cos(a) * r * 1.12, 0.14 + long / 2 + left * 0.05 + (0.56 - r) * 0.3, Math.sin(a) * r], rot: [Math.sin(a) * r * 0.75 + (next() - 0.5) * 0.2, (next() - 0.5) * 0.7, -Math.cos(a) * r * 0.75 + (next() - 0.5) * 0.2] }, long); }
    put(pail, lathe([[0, 0], [0.7, 0], ...rounded([[0.76, 0.03], [0.85, 0.3], [0.88, 0.62], [0.88, 1]], 0, 6), [0.93, 1.02], [0.93, 1.07], [0.86, 1.06], [0.68, 0.08], [0, 0.06]], 80), steel());
    for (const y of [0.3, 0.74]) put(pail, new TorusGeometry(0.84 + y * 0.055, 0.014, 6, 80), steel(), { at: [0, y, 0], rot: [HALF, 0, 0] });
    const paper = lathe([[0.7, 0.35], [0.82, 1.02], [0.95, 1.32]], 60);
    const p = paper.attributes.position; for (let k = 0; k < p.count; k += 1) { const a = Math.atan2(p.getZ(k), p.getX(k)); if (p.getY(k) > 1.2) p.setY(k, p.getY(k) + 0.12 * Math.sin(a * 5) + 0.05 * Math.sin(a * 11)); }
    paper.computeVertexNormals();
    put(pail, paper, solid({ color: 0xf6ead0, tone: 0xe0c48e, toneFreq: 2.4, toneEdge: [0.5, 0.8], rough: 0.75, glowThrough: 0.2, side: DoubleSide }));
    const pot = (x, z, color) => { const cup = groupAt(into, { at: [x, ON, z] }); put(cup, lathe([[0, 0], [0.3, 0], [0.34, 0.03], [0.42, 0.34], [0.38, 0.35], [0.31, 0.12], [0, 0.1]], 48), solid({ color: 0xfbf6ec, rough: 0.16, wet: 0.7 })); put(cup, new SphereGeometry(0.37, 36, 16), solid({ color, rough: 0.14, wet: 1, glowThrough: 0.12 }), { at: [0, 0.27, 0], scale: [1, 0.2, 1] }); };
    pot(1.36, 0.28, 0xb81c18); pot(1.08, 0.92, 0xf6e2a8);
    if (left) for (const [x, z, turn] of [[-1.5, 0.76, 0.5], [-1.1, 0.96, -0.3], [0.45, 0.98, 0.9]].slice(0, left)) fry(into, { at: [x, ON + 0.09, z], rot: [HALF, 0, turn] }, 1.1);
    else crumbs(into, 0xe0a040, 16, 1.6, 0.05, ON);
    if (left > 1) herbs(pail, [[0, 0.2, 1.5 + left * 0.1], [-0.3, 0.1, 1.42 + left * 0.1], [0.34, 0, 1.42 + left * 0.1]], 0.13, 0);
  },
  ss_cheesecake(into, left) {
    plate(into, { ring: 0x8a5a35 });
    swoosh(into, 0x8c1230, [[-1.75, 0.35], [-0.9, 1], [0.4, 1.08], [1.5, 0.66]], 0.09);
    if (left) {
      const from = [0, 1.62, 1.12, 0.6, 0][left];
      const [R, half] = [2.45, 0.36];
      const wedge = groupAt(into, { at: [1.02, ON, -0.62], rot: [0, 0.34, 0] });
      const shape = new Shape(); const tip = (r, a) => [-R + Math.cos(a) * r, Math.sin(a) * r];
      if (from) { shape.moveTo(...tip(from, -half)); shape.lineTo(...tip(from, half)); } else shape.moveTo(...tip(0.02, 0));
      for (let i = 0; i <= 20; i += 1) shape.lineTo(...tip(R, half - (i / 20) * half * 2));
      const cut = (depth, bevel = 0) => new ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 24 });
      put(wedge, cut(0.86), solid({ color: 0xffe9ae, tone: 0xffdf98, toneFreq: 1.6, rough: 0.5, wet: 0.2, bump: 0.12, bumpFreq: 12, glowThrough: 0.22 }), { rot: [-HALF, 0, 0], at: [0, 0.04, 0] });
      put(wedge, cut(0.08, 0.035), solid({ color: 0x5a2a10, tone: 0x8a4c1e, toneFreq: 2.2, rough: 0.28, wet: 0.7, bump: 0.35, bumpFreq: 5 }), { rot: [-HALF, 0, 0], at: [0, 0.92, 0] });
      const back = new CylinderGeometry(R + 0.03, R + 0.03, 1, 30, 1, true, HALF - half, half * 2);
      put(wedge, back, solid({ color: 0x9a5a24, tone: 0x6a3612, toneFreq: 3, rough: 0.6, bump: 0.4, side: DoubleSide }), { at: [-R, 0.52, 0] });
    } else crumbs(into, 0xf0d08a, 26, 1.2, 0.06, ON);
    if (left > 1) { raspberry(into, -1.25, 0.52); raspberry(into, -0.92, 0.84); }
    if (left) { blueberry(into, -1.52, 0.86); blueberry(into, -0.55, 1.12); raspberry(into, 0.95, 0.92); mint(into, { at: [-1.42, ON + 0.1, 0.18], rot: [0.2, 0, 0.2] }, 0.5); }
  },
};
