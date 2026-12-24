/** The boulevard: resort facades, vehicles, street furniture, Luxor, Excalibur and the valet garage. */
import { FONT_DISPLAY, FONT_SCRIPT, FONT_UI, PAL, SHARED, css, defineProp as register, fbm, hash2 } from "../kit.js";
import { BufferAttribute, BufferGeometry, PlaneGeometry } from "../../../vendor/three.bundle.js";

const HALF = Math.PI / 2;
const ASPHALT = 0x2b2931;
const STONE = 0xc4ae8a;

/** These rooms are wide and seen from afar, so one bevel segment per edge is plenty. */
function defineProp(name, build, meta) {
  register(name, (p, v) => {
    const { box } = p;
    p.box = (w, h, d, opts) => box.call(p, w, h, d, { seg: 1, ...opts });
    build(p, v);
  }, meta);
}

// ─── Shared helpers ────────────────────────────────────────────────────────

/** Centred lettering on a coloured ground. */
function lettering(lines, { bg = "#2a0a16", fg = "#ffe2a0", font = FONT_DISPLAY, frame = null } = {}) {
  return (ctx, w, h) => {
    if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h); }
    if (frame) { ctx.strokeStyle = frame; ctx.lineWidth = h * 0.05; ctx.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h * 0.88); }
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = fg;
    lines.forEach((line, i) => {
      ctx.font = `${font === FONT_UI ? "800 " : ""}${(h / lines.length) * 0.62}px ${font}`;
      ctx.fillText(line, w / 2, (h * (i + 0.54)) / lines.length, w * 0.86);
    });
  };
}

/** Fan of arching leaves. */
function leaves(p, { at = [0, 0, 0], n = 9, len = 0.7, w = 0.12, lift = 1.1, c = PAL.leaf, tip = PAL.leafLight }) {
  for (let i = 0; i < n; i += 1) {
    p.group({ at, rot: [0, (i / n) * Math.PI * 2 + p.rand() * 0.6, 0] }, () => {
      let y = 0; let z = 0; let pitch = lift * (0.75 + p.rand() * 0.5);
      for (let s = 0; s < 3; s += 1) {
        const seg = len / 3;
        p.box(w * [0.8, 1, 0.5][s], 0.012, seg * 1.15, { at: [0, y + Math.sin(pitch) * seg / 2, z + Math.cos(pitch) * seg / 2], rot: [-pitch, 0, 0], bevel: 0, color: s === 2 ? tip : c, mat: "leaf" });
        y += Math.sin(pitch) * seg; z += Math.cos(pitch) * seg; pitch -= 0.6;
      }
    });
  }
}

const BLOOMS = [0xff8a4a, 0xf25c8a, 0xffd27a, 0xe0409a];
function blossoms(p, n, spanX, spanZ, y, tones = BLOOMS) {
  for (let i = 0; i < n; i += 1) p.sphere(0.05, { at: [(p.rand() - 0.5) * spanX, y + p.rand() * 0.12, (p.rand() - 0.5) * spanZ], scale: [1, 0.75, 1], color: tones[i % tones.length], seg: 6 });
}

/** A ring of evenly spaced glowing bulbs along a closed outline. */
function bulbs(p, points, r, color, boost = 1.8) {
  for (const [x, y, z] of points) p.sphere(r, { at: [x, y, z], color, mat: "glow", boost, seg: 6 });
}

// ─── Vehicles ──────────────────────────────────────────────────────────────

/** Smooth curve through rising-x [x, y] points that never overshoots them. */
function curve(points) {
  const slope = (i) => (points[i + 1][1] - points[i][1]) / (points[i + 1][0] - points[i][0]);
  const last = points.length - 1;
  const lean = points.map((_, i) => { if (i === 0) return slope(0); if (i === last) return slope(last - 1); const a = slope(i - 1); const b = slope(i); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); });
  return (x) => {
    if (x <= points[0][0]) return points[0][1]; if (x >= points[last][0]) return points[last][1];
    let i = 0; while (x > points[i + 1][0]) i += 1;
    const w = points[i + 1][0] - points[i][0]; const t = (x - points[i][0]) / w; const u = 1 - t;
    return (1 + 2 * t) * u * u * points[i][1] + t * u * u * w * lean[i] + t * t * (3 - 2 * t) * points[i + 1][1] - t * t * u * w * lean[i + 1];
  };
}

/** Smooth skin over a grid of points; `keep(i, j)` picks its quads, so one shape can wear two finishes. */
function skin(p, us, vs, at, opts, keep = null) {
  const n = vs.length; const pos = new Float32Array(us.length * n * 3); const all = []; const kept = [];
  us.forEach((u, i) => vs.forEach((v, j) => pos.set(at(u, v), (i * n + j) * 3)));
  for (let i = 0; i < us.length - 1; i += 1) for (let j = 0; j < n - 1; j += 1) {
    const a = i * n + j; const quad = [a, a + 1, a + n + 1, a, a + n + 1, a + n];
    all.push(...quad); if (!keep || keep(i, j)) kept.push(...quad);
  }
  const geo = new BufferGeometry(); geo.setAttribute("position", new BufferAttribute(pos, 3));
  geo.setIndex(all); geo.computeVertexNormals(); geo.setIndex(kept);
  p.add(geo, opts);
}
const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

/**
 * Bodies as curves along the car, tail at -x: `belt` the shoulder line, `roof`
 * the cabin's height above it, `top` where the roof skin runs, `posts` door pillars.
 */
const CARS = {
  sedan: { l: 2.12, w: 1.8, axles: [-1.32, 1.36], belt: [[-2.12, 0.6], [-1.98, 0.88], [-1.2, 0.93], [0.2, 0.9], [1.36, 0.85], [1.9, 0.72], [2.12, 0.52]], roof: [[-1.72, 0], [-1, 0.42], [-0.3, 0.52], [0.35, 0.44], [1.2, 0]], top: [-0.98, 0.32], posts: [-0.28] },
  sport: { l: 2.2, w: 1.98, axles: [-1.32, 1.38], r: 0.06, wheel: 0.36, belt: [[-2.2, 0.66], [-2.08, 0.88], [-1.35, 0.91], [-0.5, 0.75], [0.5, 0.71], [1.35, 0.83], [1.8, 0.66], [2.2, 0.4]], roof: [[-1.95, 0], [-1.1, 0.22], [-0.4, 0.4], [0.1, 0.4], [1.22, 0]], top: [-1.05, 0.02], posts: [-0.62] },
  suv: { l: 2.2, w: 1.9, axles: [-1.36, 1.42], wheel: 0.38, belt: [[-2.2, 0.8], [-2.12, 1.04], [-1, 1.08], [0.9, 1.06], [1.7, 1], [2.08, 0.9], [2.2, 0.66]], roof: [[-2.1, 0.1], [-1.9, 0.6], [-0.6, 0.7], [0.4, 0.62], [1.18, 0]], top: [-1.95, 0.42], posts: [-0.95, 0.02] },
  coupe: { l: 2.02, w: 1.78, axles: [-1.24, 1.28], belt: [[-2.02, 0.6], [-1.9, 0.84], [-1.2, 0.88], [0.1, 0.84], [1.28, 0.82], [1.8, 0.68], [2.02, 0.48]], roof: [[-1.6, 0], [-0.75, 0.38], [-0.15, 0.44], [0.25, 0.38], [1.05, 0]], top: [-0.72, 0.18], posts: [-0.5] },
  limo: { l: 3.65, w: 1.84, axles: [-2.8, 2.86], belt: [[-3.65, 0.62], [-3.5, 0.9], [-2.6, 0.95], [1.7, 0.92], [2.86, 0.87], [3.42, 0.74], [3.65, 0.54]], roof: [[-3.15, 0], [-2.4, 0.46], [-1.6, 0.54], [1.4, 0.54], [1.85, 0.46], [2.7, 0]], top: [-2.36, 1.82], posts: [-1.5, -0.35, 0.8] },
  cabrio: { l: 2.24, w: 1.9, axles: [-1.4, 1.46], belt: [[-2.24, 0.7], [-2.14, 0.98], [-1.5, 0.93], [0, 0.88], [1.46, 0.88], [2.08, 0.8], [2.24, 0.56]], roof: null, top: [0, 0], posts: [-0.2] },
};
CARS.taxi = CARS.sedan;
const GLASS = 0x111722;

/**
 * Traffic never stops for a close look, so its small boxes lose their rounded
 * edges (108 triangles down to 12). Runs `build` with that saving on.
 */
function sharp(p, build) {
  const { box } = p; p.box = (w, h, d, o = {}) => box.call(p, w, h, d, Math.min(w, h, d) < 0.5 ? { ...o, bevel: 0 } : o);
  build(); p.box = box;
}

/** One wheel with a five-spoke rim and a brake behind it, outer face on +Y. `far` 1 is for moving traffic, 2 for its side we never see. */
function wheel(p, r, rim = 0xc8c4c4, far = 0) {
  if (far) {
    p.lathe([[r * 0.66, -0.13], [r, -0.11], [r, 0.1], [r * 0.68, 0.13]], { color: 0x16151a, mat: "satin", seg: 16 }); p.disc(r * 0.7, { at: [0, 0.05, 0], color: 0x2a2830, mat: "metal", seg: 12 }); if (far > 1) return;
    p.torus(r * 0.66, 0.026, { at: [0, 0.11, 0], rot: [HALF, 0, 0], color: rim, mat: "metal", seg: 16, tubeSeg: 3 }); p.radial(5, r * 0.33, () => p.box(0.075, 0.035, r * 0.64, { at: [0, 0.1, 0], color: rim, mat: "metal", bevel: 0 })); p.cyl(0.05, 0.06, 0.05, { at: [0, 0.12, 0], color: PAL.gold, mat: "metal", seg: 6 });
    return;
  }
  p.lathe([[r * 0.6, -0.13], [r * 0.93, -0.13], [r, -0.09], [r, 0.09], [r * 0.93, 0.13], [r * 0.68, 0.13], [r * 0.66, 0.05]], { color: 0x16151a, mat: "satin", seg: 22 });
  p.disc(r * 0.67, { at: [0, 0.05, 0], color: 0x2a2830, mat: "metal", seg: 18 }); p.box(0.12, 0.05, 0.1, { at: [r * 0.42, 0.075, 0], color: 0xc8281e, mat: "gloss", bevel: 0 });
  p.torus(r * 0.66, 0.022, { at: [0, 0.12, 0], rot: [HALF, 0, 0], color: rim, mat: "metal", seg: 22, tubeSeg: 5 });
  p.radial(5, r * 0.33, () => { for (const x of [-0.028, 0.028]) p.box(0.026, 0.035, r * 0.62, { at: [x, 0.115, 0], rot: [-0.06, x * 4, 0], color: rim, mat: "metal", bevel: 0 }); });
  p.cyl(0.05, 0.06, 0.05, { at: [0, 0.12, 0], color: PAL.gold, mat: "metal", seg: 10 });
}

/** Lamplight thrown ahead of a car facing +X, seen in the air and on the road after dark. `far` lays the road pool as a flat beam, one draw call fewer. */
function headlights(p, l, y, z, far = false) {
  for (const s of [1, -1]) {
    p.beam({ at: [l, y, s * z], rot: [0, s * -0.03, HALF - 0.1], r0: 0.09, r1: 0.8, h: 5.5, color: 0xffeec8, alpha: 0.2, night: true, seg: far ? 8 : 12 });
    p.halo({ at: [l + 0.1, y, s * z], color: 0xfff0d0, size: 1.7, alpha: 0.7 }); p.halo({ at: [-l - 0.1, y + 0.12, s * z], color: 0xff2a20, size: 1.4, alpha: 0.6 });
  }
  if (far) { for (const [r1, h, alpha] of [[1.25, 5, 0.42], [0.7, 3.4, 0.5]]) p.beam({ at: [l + 0.15, 0.07, 0], rot: [0, 0, HALF], scale: [0.03, 1, 1], r0: 0.55, r1, h, color: 0xffe8ba, alpha, night: true, seg: 12 }); return; }
  p.picture(5, 2.2, { key: "headlight-pool", at: [l + 2.5, 0.05, 0], rot: [-HALF, 0, 0], res: 128, night: true, transparent: true, boost: 0.9, draw: (ctx, w, h) => {
    ctx.scale(w, h); for (const [x, r, a] of [[0.3, 0.3, 0.5], [0.52, 0.46, 0.3]]) { const g = ctx.createRadialGradient(x, 0.5, 0, x, 0.5, r); g.addColorStop(0, `rgba(255,232,186,${a})`); g.addColorStop(0.5, `rgba(255,232,186,${a * 0.4})`); g.addColorStop(1, "rgba(255,232,186,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, 1, 1); }
  } });
}

/** `far` builds the same car for traffic at a third of the triangles, with its best side to `seen` (1 is +Z in here); `empty` leaves an open car without its party. */
function car(p, { far = false, ...v }) { if (far) sharp(p, () => carBody(p, { far, ...v })); else carBody(p, v); }
function carBody(p, { kind = "sedan", c = 0x8c1f33, mat = "lacquer", lamps = true, beams = false, rim, glow = null, far = false, seen = 1, empty = false }) {
  const k = CARS[kind]; const { l, w, axles } = k; const side = w / 2; const r = k.r ?? 0.085; const wr = k.wheel ?? 0.34; const arch = wr + 0.055;
  const belt = curve(k.belt); const roof = k.roof && curve(k.roof);
  const plan = (x) => side * (1 - 0.15 * (Math.abs(x) / l) ** 5) + axles.reduce((sum, a) => sum + 0.045 * Math.exp(-(((x - a) / 0.42) ** 2)), 0) - 0.045;
  const sill = (x) => { for (const a of axles) if (Math.abs(x - a) < arch) return wr + Math.sqrt(arch ** 2 - (x - a) ** 2); return 0.24; };
  const flank = (x, q) => plan(x) * (1 + 0.025 * Math.sin(q * Math.PI)) - 0.09 * q * q;
  const along = [...new Set([...steps(-l, l, Math.round(l * (far ? 4.5 : 9))), ...axles.flatMap((a) => steps(0, 10, far ? 5 : 10).flatMap((i) => { const e = a + arch * Math.cos((i / 10) * Math.PI); return i === 0 || i === 10 ? [e - 0.002, e + 0.002] : [e]; }))].map((x) => Math.round(x * 1000) / 1000))].sort((a, b) => a - b);
  const around = far ? [0, 0.3, 0.45, 0.57, 0.7, 0.85, 1] : [0, 0.2, 0.36, 0.45, 0.52, 0.6, 0.7, 0.77, 0.86, 0.93, 1];
  p.group({ rot: [0, -HALF, 0] }, () => {
    const paint = { color: c, mat };
    skin(p, along, [...around.slice(1).reverse().map((v) => -v), ...around], (x, v) => {
      const s = Math.sign(v) || 1; const e = Math.abs(v); const W = plan(x); const y = belt(x);
      if (e <= 0.45) { const z = (e / 0.45) * (W - r); return [x, y + 0.05 * (1 - (z / W) ** 2), s * z]; }
      if (e <= 0.7) { const a = ((e - 0.45) / 0.25) * HALF; return [x, y - r + r * Math.cos(a), s * (W - r + r * Math.sin(a))]; }
      const q = (e - 0.7) / 0.3; return [x, y - r + (Math.min(sill(x), y - r - 0.01) - y + r) * q, s * flank(x, q)];
    }, paint);
    // Bumpers close both ends; the underbody and wheel wells are dark.
    for (const e of [1, -1]) skin(p, steps(0, 1, far ? 3 : 5), steps(-e, e, far ? 6 : 8), (u, v) => { const W = plan(l); const over = Math.max(0, Math.abs(v) * W - W + r); const lip = belt(e * l) + 0.05 * (1 - v * v) - r + Math.sqrt(Math.max(0, r * r - over * over)); return [e * (l + 0.13 * (1 - v * v) * Math.sin(Math.min(1, (1 - u) * 1.7) * HALF)), 0.24 + (lip - 0.24) * u, -v * W * (0.955 + 0.045 * u)]; }, paint);
    for (const x of axles) p.box(arch * 1.9, 0.5, w - 0.6, { at: [x, Math.min(belt(x - arch), belt(x + arch)) - 0.36, 0], color: 0x0a090d, mat: "matte", bevel: 0 }); p.box(l * 2 - 0.5, 0.05, w - 0.12, { at: [0, 0.22, 0], color: 0x121016, mat: "satin", bevel: 0 });
    if (roof) {
      const xs = steps(k.roof[0][0], k.roof[k.roof.length - 1][0], Math.round((k.roof[k.roof.length - 1][0] - k.roof[0][0]) * (far ? 5 : 9))); const phi = steps(0, 20, far ? 10 : 20);
      const at = (x, j) => { const a = (j / 20) * Math.PI; const W = plan(x) - 0.09; const cz = Math.cos(a); return [x, belt(x) - 0.02 + (roof(x) + 0.02) * Math.sin(a) ** 0.7, -Math.sign(cz) * Math.abs(cz) ** 0.6 * W * (1 - 0.07 * roof(x))]; };
      const painted = (i, j) => {
        const x = (xs[i] + xs[i + 1]) / 2; const deg = Math.abs((phi[j] + phi[j + 1]) / 2 - 10); const rail = deg > 4 && deg < 6;
        if (rail) return true; if (deg < 5) return x > k.top[0] && x < k.top[1];
        return k.posts.some((post) => Math.abs(x - post) < (far ? 0.1 : 0.06)) || (kind !== "sport" && x < k.roof[0][0] + 0.3);
      };
      skin(p, xs, phi, at, { color: GLASS, mat: "lacquer" }, (i, j) => !painted(i, j)); skin(p, xs, phi, at, paint, painted);
    } else cabin(p, k, plan, belt, { far, empty });
    // Shut lines, handles, mirrors, sills and wheels.
    p.mirror((s) => {
      for (const x of [...k.posts, axles[1] - 0.56]) p.tube([0.02, 0.3, 0.6, 0.92].map((q) => { const y = belt(x) - r; return [x + q * 0.05, y + (0.27 - y) * q, s * (flank(x, q) + 0.002)]; }), 0.007, { color: 0x08070b, seg: 3, steps: far ? 3 : 5 });
      for (const x of k.posts) p.box(0.17, 0.028, 0.03, { at: [x - 0.2, belt(x) - r - 0.05, s * (flank(x, 0.1) + 0.006)], color: 0xd8d4d0, mat: "metal", bevel: 0.01 });
      p.box(axles[1] - axles[0] - arch * 2 - 0.06, 0.05, 0.05, { at: [(axles[0] + axles[1]) / 2, 0.25, s * (flank(0, 1) + 0.01)], color: kind === "sport" ? 0x0c0a10 : 0xb8b2b0, mat: kind === "sport" ? "gloss" : "metal", bevel: 0.015 });
      const mx = k.roof ? k.roof[k.roof.length - 1][0] - 0.28 : 0.72; p.group({ at: [mx, belt(mx) + 0.07, s * (plan(mx) + 0.01)] }, () => { p.sphere(0.1, { scale: [0.8, 0.6, 1.1], ...paint, seg: far ? 7 : 10 }); p.box(0.02, 0.08, 0.14, { at: [-0.07, 0, 0], color: 0x9ab0c8, mat: "metal", bevel: 0 }); });
      for (const x of axles) p.group({ at: [x, wr, s * (plan(x) - 0.12)], rot: [s * HALF, 0, 0] }, () => wheel(p, wr, rim ?? (kind === "sport" ? 0x3a3a44 : 0xc8c4c4), far ? (s === seen ? 1 : 2) : 0));
    });
    // Faces: lamps front and rear, grille, plates.
    const ly = belt(l) - (kind === "sport" ? 0.02 : 0.07); const ty = belt(-l) - 0.05; const lz = side - 0.38; const cap = (z) => l + 0.1 * (1 - (z / plan(l)) ** 2) + 0.008;
    const front = { color: 0xfff0cc, mat: lamps ? "glow" : "gloss", boost: 1.9, bevel: 0.015 }; const rear = { color: 0xff2a24, mat: lamps ? "glow" : "gloss", boost: 1.7, bevel: 0.012 };
    p.mirror((s) => {
      if (kind === "sport") { p.box(0.3, 0.035, 0.36, { at: [l - 0.2, belt(l - 0.2) + 0.012, s * (lz - 0.02)], rot: [0, s * 0.35, -0.42], ...front }); p.box(0.05, 0.16, 0.42, { at: [cap(lz) - 0.03, 0.31, s * lz], rot: [0, s * 0.2, 0], color: 0x0a090d, mat: "gloss", bevel: 0.02 }); }
      else if (kind === "cabrio") for (const z of [lz + 0.06, lz - 0.2]) p.cyl(0.1, 0.11, 0.08, { at: [cap(z) - 0.02, ly - 0.05, s * z], rot: [0, 0, -HALF], ...front, seg: far ? 9 : 14 });
      else p.box(0.07, 0.1, 0.36, { at: [cap(lz) - 0.03, ly, s * (lz - 0.03)], rot: [0, s * 0.24, 0], ...front });
      p.box(0.05, kind === "suv" ? 0.26 : 0.07, kind === "sport" ? 0.62 : 0.42, { at: [-cap(lz) + 0.02, ty, s * (kind === "sport" ? lz - 0.1 : lz)], rot: [0, s * -0.2, 0], ...rear });
      p.box(0.09, 0.05, 0.12, { at: [-cap(0.3) + 0.02, 0.25, s * 0.42], color: 0xc8c4c4, mat: "metal", bevel: 0.02 });
    });
    if (kind !== "sport") {
      p.box(0.05, 0.17, w - 1.08, { at: [l + 0.08, ly - 0.04, 0], color: 0x0c0a10, mat: "gloss", bevel: 0.02 });
      for (let i = 0; i < 4; i += 1) p.box(0.02, 0.014, w - 1.14, { at: [l + 0.112, ly - 0.105 + i * 0.043, 0], color: 0xd8d4d0, mat: "metal", bevel: 0 });
      p.box(0.06, 0.05, w - 0.3, { at: [l + 0.075, 0.33, 0], color: 0xc8c4c0, mat: "metal", bevel: 0.02 }); p.box(0.06, 0.05, w - 0.3, { at: [-l - 0.075, 0.33, 0], color: 0xc8c4c0, mat: "metal", bevel: 0.02 });
    } else {
      // Splitter, side blades, engine louvres, diffuser and a wing.
      p.box(0.3, 0.03, w - 0.3, { at: [l - 0.02, 0.21, 0], color: 0x0c0a10, mat: "gloss", bevel: 0.01 }); p.box(0.3, 0.12, w - 0.7, { at: [-l + 0.02, 0.26, 0], color: 0x0c0a10, mat: "gloss", bevel: 0.02 });
      for (let i = 0; i < 5; i += 1) p.box(0.03, 0.02, 0.9 - i * 0.06, { at: [-1.35 - i * 0.12, belt(-1.35 - i * 0.12) + (roof(-1.35 - i * 0.12)) + 0.012, 0], color: 0x050408, mat: "gloss", bevel: 0 });
      p.box(0.32, 0.03, w - 0.16, { at: [-l + 0.16, 1.12, 0], rot: [0, 0, 0.12], ...paint, bevel: 0.012 });
      p.mirror((s) => { p.box(0.1, 0.26, 0.035, { at: [-l + 0.22, 0.99, s * 0.62], rot: [0, 0, 0.2], color: 0x0c0a10, mat: "gloss", bevel: 0 }); p.box(0.3, 0.03, 0.05, { at: [-l + 0.16, 1.14, s * (side - 0.1)], color: 0x0c0a10, bevel: 0 });
        p.extrude([[-0.9, 0.6], [-0.52, 0.68], [-0.62, 0.44], [-0.86, 0.36]], 0.03, { at: [0, 0, s * (flank(-0.7, 0.35) + 0.004)], color: 0x08070b, mat: "gloss" }); });
    }
    for (const e of [-1, 1]) p.box(0.02, 0.1, 0.34, { at: [e * (l + (kind === "sport" ? 0.1 : 0.12)), kind === "sport" ? 0.38 : 0.4, 0], color: 0xf0e2b8, bevel: 0 });
    if (kind === "taxi") {
      const mid = -0.35; const y = belt(mid) + roof(mid); p.box(0.3, 0.05, 0.9, { at: [mid, y + 0.02, 0], color: 0x1a161e, mat: "gloss", bevel: 0.01 });
      p.extrude([[-0.13, 0], [0.13, 0], [0.05, 0.24], [-0.05, 0.24]], 0.82, { at: [mid, y + 0.04, 0], color: 0xffe08a, mat: "glow", boost: 1.35 });
      p.mirror((s) => { for (let i = 0; i < 20; i += 1) { if (far && i % 2 === 0) continue; const x = -0.92 + i * 0.09; const q = 0.18 + (i % (far ? 4 : 2) === 1 ? 0.1 : 0); p.box(0.09, 0.055, 0.014, { at: [x, belt(x) - r - q * 0.56, s * (flank(x, q) + 0.001)], color: i % 2 ? 0x14121a : 0xf4ead4, bevel: 0 }); } });
    }
    if (kind === "suv") p.mirror((s) => p.tube([[-1.75, belt(-1.7) + 0.5, s * 0.6], [-1.6, belt(-1.6) + 0.68, s * 0.6], [0.1, belt(0) + 0.68, s * 0.6], [0.3, belt(0.3) + 0.5, s * 0.6]], 0.022, { color: 0xb8b2b0, mat: "metal", tension: 0.1 }));
    if (kind === "limo") {
      p.mirror((s) => { for (const y of [0.12, 0.62]) p.tube(steps(-3, 3, 8).map((x) => [x, belt(x) - r - y * 0.5, s * (flank(x, y) + 0.012)]), 0.011, { color: 0xffd28a, mat: "glow", boost: 1.6, seg: 4, steps: 16 }); });
      p.box(0.02, 0.14, 0.02, { at: [l - 0.2, belt(l - 0.2) + 0.1, 0], color: PAL.gold, mat: "metal", bevel: 0 });
    }
    if (glow != null) { p.box(axles[1] - axles[0] - 0.9, 0.02, w - 0.3, { at: [0, 0.16, 0], color: glow, mat: "glow", boost: 1.6, bevel: 0 }); p.halo({ at: [0, 0.12, 0.6], color: glow, size: 3.2, alpha: 0.35 }); p.halo({ at: [0, 0.12, -0.6], color: glow, size: 3.2, alpha: 0.35 }); }
    if (beams) headlights(p, l, ly, lz, far);
  });
}

/** Open cabin: screen, tan bench seats and a party of three going nowhere in particular. */
function cabin(p, k, plan, belt, { far = false, empty = false }) {
  p.box(2.1, 0.04, k.w - 0.42, { at: [-0.45, belt(-0.4) + 0.045, 0], color: 0x3a1a14, mat: "satin", bevel: 0 });
  for (const x of [-0.35, -1.25]) { p.box(0.5, 0.12, 1.36, { at: [x, 0.98, 0], color: 0xf2e2c0, mat: "satin", bevel: 0.05 }); p.box(0.18, 0.46, 1.38, { at: [x - 0.28, 1.14, 0], rot: [0, 0, 0.18], color: 0xf2e2c0, mat: "satin", bevel: 0.07 }); }
  p.box(0.36, 0.14, 1.4, { at: [0.5, 0.99, 0], color: 0x3a1a14, mat: "gloss", bevel: 0.06 }); p.torus(0.15, 0.02, { at: [0.26, 1.1, -0.36], rot: [0.3, HALF, 0], color: 0xf2e2c0, mat: "gloss", seg: far ? 10 : 16, tubeSeg: far ? 5 : 8 });
  const z = plan(0.7) - 0.16; const top = [[0.46, 1.42, -z + 0.1], [0.46, 1.42, z - 0.1]];
  p.tube([[0.82, 0.92, -z], ...top, [0.82, 0.92, z]], 0.026, { color: 0xd8d4d0, mat: "metal", tension: 0.05, steps: 20 }); p.box(0.02, 0.56, z * 2 - 0.16, { at: [0.64, 1.18, 0], rot: [0, 0, 0.62], color: 0xaed4ea, mat: "glass", bevel: 0 });
  if (empty) return;
  for (const [x, z2, look] of [[-0.3, -0.36, { shirt: 0x2fb6b4, face: 0xc98d62, hair: 0x1c1518, style: "quiff", pose: "drive" }], [-0.3, 0.36, { shirt: 0xf25c8a, face: 0xf2cfae, hair: 0xd8b06a, style: "tail", pose: "wave" }], [-1.2, 0, { shirt: 0xffc24a, face: 0x7a4a30, hair: 0x2e1d16, style: "curls", pose: "cheer" }]]) p.group({ at: [x, 1.02, z2] }, () => rider(p, look, far));
}

/** One of the party, sat at the origin and facing +X: shoulders, jointed arms, a haircut and real sunglasses. */
function rider(p, { shirt, face, hair, style, pose }, far) {
  const n = far ? 8 : 14; const skinTone = { color: face, mat: "satin" }; const cut = { color: hair, mat: "satin" };
  p.lathe([[0.001, 0], [0.15, 0], [0.165, 0.12], [0.185, 0.3], [0.17, 0.38], [0.075, 0.44], [0.001, 0.44]], { scale: [0.78, 1, 1.12], color: shirt, mat: "fabric", seg: n }); p.cyl(0.055, 0.065, 0.12, { at: [0, 0.46, 0], ...skinTone, seg: 8 });
  p.mirror((q) => p.sphere(0.078, { at: [0, 0.36, q * 0.18], color: shirt, mat: "fabric", seg: n - 2 }));
  // Shoulder, elbow, hand. The driver keeps both on the wheel; somebody has to.
  const arm = (q, elbow, hand) => { p.tube([[0.01, 0.35, q * 0.2], [(elbow[0] + 0.02) / 2, (elbow[1] + 0.36) / 2, q * (elbow[2] + 0.22) / 2], [elbow[0], elbow[1], q * elbow[2]], [(elbow[0] + hand[0]) / 2, (elbow[1] + hand[1]) / 2, q * (elbow[2] + hand[2]) / 2], [hand[0], hand[1], q * hand[2]]], 0.04, { ...skinTone, steps: far ? 5 : 10, seg: far ? 5 : 7 }); p.sphere(0.058, { at: [hand[0], hand[1] + 0.02, q * hand[2]], scale: [0.7, 1.15, 1], ...skinTone, seg: n - 2 }); };
  if (pose === "drive") p.mirror((q) => arm(q, [0.24, 0.16, 0.25], [0.52, 0.16, 0.11]));
  else if (pose === "wave") { arm(1, [0.04, 0.5, 0.42], [0.02, 0.82, 0.36]); arm(-1, [0.18, 0.12, 0.27], [0.36, 0.06, 0.1]); }
  else p.mirror((q) => arm(q, [0.02, 0.58, 0.38], [0.05, 0.92, 0.27]));
  p.group({ at: [0.02, 0.64, 0] }, () => {
    p.sphere(0.165, { scale: [0.98, 1.05, 0.95], ...skinTone, seg: n + 2 }); p.sphere(0.026, { at: [0.165, -0.025, 0], ...skinTone, seg: 6 }); p.box(0.012, 0.016, 0.07, { at: [0.152, -0.085, 0], color: 0x8a2a34, bevel: 0 });
    p.mirror((q) => { p.sphere(0.052, { at: [0.142, 0.03, q * 0.062], rot: [0, -q * 0.32, 0], scale: [0.35, 0.8, 1], color: 0x0b0a10, mat: "lacquer", seg: n - 2 }); p.box(0.15, 0.014, 0.012, { at: [0.07, 0.04, q * 0.156], color: 0xf2e2c0, mat: "gloss", bevel: 0 }); p.sphere(0.03, { at: [-0.01, -0.01, q * 0.158], scale: [1, 1.3, 0.6], ...skinTone, seg: 6 }); }); p.box(0.012, 0.014, 0.05, { at: [0.16, 0.045, 0], color: 0xf2e2c0, mat: "gloss", bevel: 0 });
    p.sphere(0.182, { at: [-0.022, 0.028, 0], rot: [0, 0, 0.42], to: 1.55, ...cut, seg: n + 2 });
    if (style === "quiff") for (let i = 0; i < 4; i += 1) p.sphere(0.06, { at: [0.1 - i * 0.045, 0.17 + (i === 1 ? 0.03 : 0.015), (i - 1.5) * 0.045], scale: [1.5, 0.85, 0.8], rot: [0, 0, 0.5], ...cut, seg: 7 });
    if (style === "tail") { p.sphere(0.05, { at: [-0.19, 0.07, 0], color: 0xf25c8a, mat: "fabric", seg: 7 }); p.tube([[-0.18, 0.07, 0], [-0.32, 0.12, 0.02], [-0.45, 0.04, -0.02], [-0.58, 0.08, 0.03]], 0.052, { ...cut, steps: far ? 6 : 12, seg: far ? 5 : 8 }); p.sphere(0.052, { at: [-0.58, 0.08, 0.03], scale: [1.5, 0.8, 0.8], ...cut, seg: 6 }); }
    if (style === "curls") for (let i = 0; i < (far ? 9 : 14); i += 1) { const a = i * 2.4; const y = 0.2 - (i / (far ? 9 : 14)) * 0.2; const q = Math.sqrt(Math.max(0, 0.2 - (y - 0.02) ** 2)) * 0.42; p.sphere(0.07, { at: [-0.05 + Math.cos(a) * q * 0.8, y, Math.sin(a) * q], ...cut, seg: 6 }); }
  });
}

/** The Deuce: a double-decker with lit decks and an advert down the side we see. Faces +Z. */
function deckerBus(p, { c = 0x1f4f9a, ad = "TOMB IT MAY CONCERN", seen = 1 }) {
  const l = 4.1; const w = 1.96; const H = 3.45;
  p.group({ rot: [0, -HALF, 0] }, () => {
    p.box(l * 2, H - 0.3, w, { at: [0, 0.3 + (H - 0.3) / 2, 0], color: c, mat: "gloss", bevel: 0.2 }); p.box(l * 2 - 0.2, 0.2, w - 0.2, { at: [0, 0.32, 0], color: 0x0c0b10, bevel: 0 });
    for (const [y, h] of [[1.32, 0.7], [2.72, 0.66]]) {
      p.box(l * 2 - 0.7, h, w + 0.03, { at: [-0.1, y, 0], color: 0xffe2ac, mat: "window", bevel: 0.05 }); p.box(0.04, h + 0.06, w - 0.3, { at: [l - 0.01, y + 0.02, 0], color: 0xd8f0ff, mat: "window", bevel: 0 });
      for (let i = 0; i < 8; i += 1) p.box(0.07, h, w + 0.05, { at: [-3.6 + i, y, 0], color: c, mat: "gloss", bevel: 0 });
      // Heads at the windows.
      for (let i = 0; i < 6; i += 1) p.mirror((s) => { if ((i * 5 + (y > 2 ? 2 : 0) + (s > 0 ? 1 : 0)) % 3) { p.sphere(0.13, { at: [-2.95 + i * 1.02, y - 0.12, s * (w / 2 + 0.02)], scale: [1, 1.1, 0.12], color: 0x3a2430, seg: 8 }); p.box(0.32, 0.22, 0.02, { at: [-2.95 + i * 1.02, y - 0.3, s * (w / 2 + 0.02)], color: 0x3a2430, bevel: 0 }); } });
    }
    p.mirror((s) => {
      if (s === seen) p.group({ at: [-0.2, 2.03, s * (w / 2 + 0.02)], rot: [0, s > 0 ? 0 : Math.PI, 0] }, () => p.picture(6.6, 0.56, { key: `bus-ad-${ad}`, res: 1024, boost: 1.1, draw: (ctx, W, h) => { const g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, "#ff7a3c"); g.addColorStop(0.5, "#e0409a"); g.addColorStop(1, "#5a3ae0"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, h); ctx.fillStyle = "#fff4d0"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `${h * 0.7}px ${FONT_DISPLAY}`; ctx.fillText(ad, W / 2, h * 0.55, W * 0.92); } }));
      for (const x of [-2.6, 2.5]) { p.cyl(0.52, 0.52, 0.03, { at: [x, 0.44, s * (w / 2 - 0.005)], rot: [HALF, 0, 0], color: 0x0c0b10, seg: 16 }); p.group({ at: [x, 0.42, s * (w / 2 - 0.1)], rot: [s * HALF, 0, 0] }, () => wheel(p, 0.42, undefined, s === seen ? 1 : 2)); }
      p.box(0.06, 0.16, 0.3, { at: [l + 0.01, 0.62, s * 0.7], color: 0xfff0cc, mat: "glow", boost: 1.9, bevel: 0.02 }); p.box(0.06, 0.26, 0.14, { at: [-l - 0.01, 0.8, s * 0.8], color: 0xff2a24, mat: "glow", boost: 1.6, bevel: 0.02 });
      p.box(l * 2 - 0.4, 0.05, 0.02, { at: [0, 0.74, s * (w / 2 + 0.01)], color: PAL.gold, mat: "metal", bevel: 0 });
    });
    p.box(0.05, 0.3, 1.5, { at: [l + 0.02, 2.05, 0], color: 0x120e16, mat: "gloss", bevel: 0.01 }); p.group({ at: [l + 0.05, 2.05, 0], rot: [0, HALF, 0] }, () => p.picture(1.4, 0.24, { key: "bus-blind", res: 192, boost: 1.6, draw: lettering(["DEUCE  LOOP"], { bg: "#120e16", fg: "#ffb43a", font: FONT_UI }) }));
    headlights(p, l, 0.62, 0.7, true);
  });
}

/** The camel in profile, about 170 by 140 units round the origin. */
function camelShape(ctx) {
  ctx.beginPath(); ctx.moveTo(-70, 60); ctx.lineTo(-62, -8); ctx.quadraticCurveTo(-52, -34, -24, -30); ctx.quadraticCurveTo(-4, -80, 18, -30); ctx.quadraticCurveTo(34, -20, 44, -26); ctx.quadraticCurveTo(58, -36, 58, -74); ctx.lineTo(96, -74); ctx.lineTo(96, -60); ctx.lineTo(76, -56); ctx.quadraticCurveTo(76, -6, 44, 6); ctx.lineTo(40, 60); ctx.lineTo(28, 60); ctx.lineTo(24, 12); ctx.lineTo(-34, 12); ctx.lineTo(-42, 60); ctx.lineTo(-54, 60); ctx.lineTo(-54, 20); ctx.lineTo(-58, 60); ctx.fill();
}

/** What the poster trucks advertise, one to a block: ground colours, headline, small print, and the picture on the right. */
const POSTERS = {
  slots: { tones: ["#12063a", "#a01a7a", "#ff8a3a"], text: ["Loose-ish slots", "THIS TRUCK ALSO GOES", "ROUND IN CIRCLES"], art: (ctx, w, h) => {
    for (let i = 0; i < 3; i += 1) { ctx.save(); ctx.translate(w * (0.73 + i * 0.09), h * (0.62 - i * 0.04)); ctx.rotate(-0.24 + i * 0.24); ctx.fillStyle = "#fffaf0"; ctx.beginPath(); ctx.roundRect(-w * 0.06, -h * 0.24, w * 0.12, h * 0.46, 10); ctx.fill(); ctx.fillStyle = i % 2 ? "#c81e2a" : "#1a1420"; ctx.font = `${h * 0.3}px ${FONT_DISPLAY}`; ctx.textAlign = "center"; ctx.fillText("♥♠♦"[i], 0, h * 0.1); ctx.restore(); }
  } },
  camel: { tones: ["#0c1a4a", "#8a4a1a", "#ffc24a"], text: ["Seen this camel?", "REWARD: ONE CHIP.", "NO, YOU MAY NOT RIDE IT"], art: (ctx, w, h) => {
    ctx.fillStyle = "#fff0c0"; ctx.beginPath(); ctx.arc(w * 0.82, h * 0.42, h * 0.3, 0, 7); ctx.fill(); ctx.fillStyle = "#5a2a10"; ctx.save(); ctx.translate(w * 0.805, h * 0.58); ctx.scale(h * 0.0049, h * 0.0049); camelShape(ctx); ctx.restore(); ctx.fillRect(w * 0.64, h * 0.86, w * 0.34, h * 0.02);
  } },
  knights: { tones: ["#1a0a3a", "#3a2f9a", "#d8405a"], text: ["Knights stay free", "DRAGONS PAY THE", "RESORT FEE"], art: (ctx, w, h) => {
    ctx.save(); ctx.translate(w * 0.82, h * 0.52); for (const q of [-1, 1]) { ctx.save(); ctx.rotate(q * 0.72); ctx.fillStyle = "#e8eef6"; ctx.fillRect(-h * 0.022, -h * 0.5, h * 0.044, h * 0.72); ctx.fillStyle = "#ffc24a"; ctx.fillRect(-h * 0.1, h * 0.22, h * 0.2, h * 0.04); ctx.fillRect(-h * 0.02, h * 0.24, h * 0.04, h * 0.16); ctx.restore(); }
    const shield = (q) => { ctx.beginPath(); ctx.moveTo(-q, -q); ctx.lineTo(q, -q); ctx.quadraticCurveTo(q * 1.05, q * 0.5, 0, q * 1.3); ctx.quadraticCurveTo(-q * 1.05, q * 0.5, -q, -q); }; ctx.fillStyle = "#ffd98a"; shield(h * 0.29); ctx.fill(); shield(h * 0.25); ctx.clip(); for (const [x, y, c] of [[-1, -1, "#b3263e"], [0, -1, "#f6ead0"], [-1, 0, "#f6ead0"], [0, 0, "#2f5ea8"]]) { ctx.fillStyle = c; ctx.fillRect(x * h * 0.4, y * h * 0.4, h * 0.4, h * 0.4); } ctx.restore();
  } },
};

/** A lorry whose whole job is to drive a lit poster up and down the boulevard. Faces +Z. */
function posterTruck(p, { c = 0xf2ead8, ad = "slots", seen = 1 }) {
  const l = 2.9;
  p.group({ rot: [0, -HALF, 0] }, () => {
    p.box(1.5, 0.75, 1.7, { at: [2.1, 0.72, 0], color: c, mat: "lacquer", bevel: 0.12, seg: 3 }); p.box(1.1, 0.72, 1.56, { at: [1.86, 1.36, 0], color: GLASS, mat: "lacquer", bevel: 0.14, seg: 3 }); p.box(0.9, 0.08, 1.4, { at: [1.76, 1.72, 0], color: c, mat: "lacquer", bevel: 0.03 });
    p.box(4.4, 0.16, 1.6, { at: [-0.7, 0.62, 0], color: 0x1a181e, mat: "satin", bevel: 0.03 });
    p.mirror((s) => {
      p.box(4.1, 2.1, 0.1, { at: [-0.85, 1.86, s * 0.62], color: 0x1a181e, mat: "gloss", bevel: 0.03 });
      if (s === seen) p.group({ at: [-0.85, 1.86, s * 0.68], rot: [0, s > 0 ? 0 : Math.PI, 0] }, () => p.picture(3.94, 1.94, { key: `poster-truck-${ad}`, res: 640, boost: 0.95, draw: (ctx, w, h) => {
        const { tones, text, art } = POSTERS[ad]; const g = ctx.createLinearGradient(0, 0, w, h); tones.forEach((tone, i) => g.addColorStop([0, 0.55, 1][i], tone)); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "rgba(255,240,200,0.14)"; for (let i = 0; i < 12; i += 1) { ctx.save(); ctx.translate(w * 0.82, h * 0.6); ctx.rotate((i / 12) * Math.PI * 2); ctx.fillRect(0, -h * 0.05, w, h * 0.1); ctx.restore(); }
        art(ctx, w, h);
        // The words stop short of the picture, whatever they say.
        const room = w * 0.57; ctx.textAlign = "left"; ctx.fillStyle = "#fff4d0"; ctx.font = `${h * 0.25}px ${FONT_SCRIPT}`; ctx.fillText(text[0], w * 0.05, h * 0.34, room); ctx.font = `800 ${h * 0.115}px ${FONT_UI}`; ctx.fillText(text[1], w * 0.05, h * 0.6, room); ctx.fillText(text[2], w * 0.05, h * 0.76, room);
      } }));
      p.box(4.1, 0.05, 0.06, { at: [-0.85, 2.93, s * 0.64], color: 0xff5ad0, mat: "glow", boost: 1.8, bevel: 0 });
      for (const x of [-2, -1.2, 2]) p.group({ at: [x, 0.36, s * 0.74], rot: [s * HALF, 0, 0] }, () => wheel(p, 0.36, undefined, s === seen ? 1 : 2));
      p.box(0.06, 0.14, 0.3, { at: [l - 0.03, 0.7, s * 0.6], color: 0xfff0cc, mat: "glow", boost: 1.9, bevel: 0.02 }); p.box(0.05, 0.1, 0.24, { at: [-l, 0.62, s * 0.62], color: 0xff2a24, mat: "glow", boost: 1.6, bevel: 0 });
    });
    p.halo({ at: [-0.85, 1.9, 1.2], color: 0xff6ad0, size: 5, alpha: 0.22 });
    headlights(p, l, 0.7, 0.6, true);
  });
}
const VEHICLES = { bus: [deckerBus, 4.2], poster: [posterTruck, 3] };
/** Anything that drives. Only the south side of a lane faces us, so signs and good wheels go on `seen`. */
const vehicle = (m, kind, v) => (VEHICLES[kind] ? sharp(m, () => VEHICLES[kind][0](m, v)) : car(m, { kind, beams: true, far: true, ...v }));

defineProp("car", (p, v) => car(p, v), { solid: [1.9, 4.2] });

/**
 * One lane of moving traffic, centred on x = 15 of the map. `dir` 1 drives east.
 * Vehicles keep their distance and stop short of the player. `cars` holds
 * [kind, colour, advert] records; the advert is a bus's banner or a POSTERS name.
 */
defineProp("stripTraffic", (p, { dir = 1, cars = [["sedan", 0x8c1f33]], speed = 4.2, reach = 36 }) => {
  const gap = (reach * 2) / cars.length;
  const lane = cars.map(([kind], i) => ({ s: -reach + i * gap + 4, v: speed, half: VEHICLES[kind]?.[1] ?? CARS[kind].l + 0.1 }));
  cars.forEach(([kind, c, ad], i) => p.move({ rot: [0, dir * HALF, 0] }, (m) => vehicle(m, kind, { c: c ?? undefined, ad, seen: dir }), (o, t, _, dt = 0) => {
    const me = lane[i];
    const you = SHARED.uFocus.value;
    let room = 99;
    for (const other of lane) if (other !== me) { let d = other.s - me.s; if (d < 0) d += reach * 2; room = Math.min(room, d - me.half - other.half - 1.1); }
    if (Math.abs(you.z - o.parent.matrixWorld.elements[14]) < 1.7) { const d = (you.x - 15) * dir - me.s; if (d > 1) room = Math.min(room, d - me.half - 1.3); }
    const want = room > 3 ? speed : Math.max(0, room) * (speed / 3);
    me.v += (want - me.v) * Math.min(1, dt * 4);
    me.s += me.v * Math.min(dt, 0.1);
    if (me.s > reach) me.s -= reach * 2;
    o.position.z = me.s;
  }));
});

// ─── Street ────────────────────────────────────────────────────────────────

/** Everything under foot beyond the plan, as far as the set goes: paving, and the boulevard running on to both sides. The real city lies round it (vegas/view.js). */
defineProp("stripGround", (p, { pave = 0x6e6454, road = true, back = 5, side = 7, kerb = STONE }) => {
  p.grounding = 0; p.shadow = false;
  // Street lamps reach it after dark, as they do the ground in the picture it runs into.
  p.flood = () => 0.36;
  const slab = (x, z, w, d) => p.box(w, 0.02, d, { at: [x, -0.06, z], color: pave, mat: "matte", bevel: 0 });
  // Around the plan, not under it, so pools inside it keep their depth.
  slab(0, -15 - back / 2, 30 + side * 2, back); slab(0, 24, 30 + side * 2, 18);
  p.mirror((s) => { slab(s * (15 + side / 2), 0, side, 30); if (road) slab(s * (43 + side / 2), 0, 56 - side, 11); });
  if (!road) return;
  p.mirror((s) => {
    p.box(58, 0.02, 6, { at: [s * 42, 0.02, 0], color: ASPHALT, mat: "satin", bevel: 0 });
    for (const z of [-3.12, 3.12]) p.box(58, 0.14, 0.24, { at: [s * 42, 0.06, z], color: kerb, mat: "matte", bevel: 0.03 });
    p.box(58, 0.12, 1.5, { at: [s * 42, 0.05, 0], color: 0x2f6a3c, mat: "matte", bevel: 0.04 });
    for (const z of [-2, 2]) for (let i = 0; i < 18; i += 1) p.box(1.2, 0.006, 0.1, { at: [s * (15 + i * 3), 0.035, z], color: 0xe8dcc0, bevel: 0 });
  });
});

/** Paint on the plan's own stretch of road (26 × 6): lanes, stop lines and the crossing. */
defineProp("roadPaint", (p, { cross = 4, kerb = STONE }) => {
  p.grounding = 0; p.shadow = false;
  p.picture(26, 6, { key: `road-${cross}`, at: [0, 0.02, 0], rot: [-HALF, 0, 0], res: 1664, lit: true, transparent: true, finish: { roughness: 0.7 }, draw: (ctx, w, h) => {
    const u = w / 26; const mid = w / 2; const half = (cross / 2) * u;
    ctx.fillStyle = "rgba(246,236,214,0.92)";
    for (let i = 0; i < 6; i += 1) for (const y of [0, 4]) ctx.fillRect(mid - half + 0.12 * u + i * (cross / 6) * u, (y + 0.08) * u, (cross / 6) * u * 0.56, 1.84 * u);
    for (const s of [-1, 1]) {
      ctx.fillRect(mid + s * (half + 0.45 * u) - 0.13 * u, s < 0 ? 4.1 * u : 0.1 * u, 0.26 * u, 1.8 * u);
      for (let i = 0; i < 5; i += 1) for (const y of [1, 5]) ctx.fillRect(mid + s * (half + (1.6 + i * 2.1) * u) - 0.5 * u, (y - 0.04) * u, 1 * u, 0.08 * u);
      ctx.fillStyle = "rgba(255,196,74,0.95)";
      for (const y of [1.9, 4.04]) ctx.fillRect(s < 0 ? 0 : mid + half, y * u, mid - half, 0.06 * u);
      ctx.fillStyle = "rgba(246,236,214,0.92)";
    }
    // Worn tyre tracks keep the surface from reading as flat colour.
    ctx.fillStyle = "rgba(0,0,0,0.16)";
    for (const y of [0.45, 1.35, 4.45, 5.35]) ctx.fillRect(0, y * u, w, 0.22 * u);
  } });
  for (const z of [-3.06, -1.05, 1.05, 3.06]) p.mirror((s) => p.box(11, 0.1, 0.16, { at: [s * 7.5, 0.03, z], color: Math.abs(z) > 3 ? kerb : STONE, mat: "matte", bevel: 0.03 }));
});

/** Cat's-eyes down the middle of a closed lane; its footprint keeps guests out of the traffic. */
defineProp("stripLane", (p) => {
  for (let i = 0; i < 8; i += 1) p.box(0.09, 0.03, 0.09, { at: [-4.9 + i * 1.4, 0.02, 0], color: 0xffd98a, mat: "glow", boost: 0.9, bevel: 0 });
});

/** Twin-globe boulevard lamp. */
defineProp("stripLamp", (p, { h = 3.7, c = 0xffd49a, banner = null }) => {
  p.lathe([[0.001, 0], [0.2, 0], [0.2, 0.08], [0.12, 0.16], [0.09, 0.5], [0.05, 0.62], [0.045, h - 0.2], [0.001, h - 0.2]], { color: 0x2a2430, mat: "metal", seg: 14 });
  p.torus(0.1, 0.022, { at: [0, 0.52, 0], rot: [HALF, 0, 0], color: PAL.gold, mat: "metal", seg: 16 });
  p.mirror((s) => {
    p.tube([[0, h - 0.7, 0], [s * 0.2, h - 0.35, 0], [s * 0.42, h - 0.3, 0], [s * 0.46, h - 0.12, 0]], 0.024, { color: PAL.goldDeep, mat: "metal" });
    p.cyl(0.1, 0.06, 0.06, { at: [s * 0.46, h - 0.12, 0], color: PAL.gold, mat: "metal", seg: 12 });
    p.sphere(0.15, { at: [s * 0.46, h + 0.06, 0], color: c, mat: "glow", boost: 0.95, seg: 10 });
  });
  p.sphere(0.07, { at: [0, h - 0.12, 0], color: PAL.gold, mat: "metal", seg: 10 });
  if (banner) p.picture(0.56, 1.3, { key: `banner-${banner}`, at: [0, h - 1.75, 0.07], res: 96, lit: true, draw: lettering(banner.split("|"), { bg: "#5a1230" }) });
  p.light({ at: [0, h + 0.05, 0.2], color: c, intensity: 9, distance: 7.5, halo: 1.8, haloAlpha: 0.13 });
});

/** One feathered frond along +Z: a spine and two rows of narrow leaflets, a triangle each. */
function frond(p, { len, lift, droop = 1.7, n = 12, w = 0.42, ...opts }) {
  const at = []; let y = 0; let z = 0; for (let i = 0; i <= n; i += 1) { at.push([y, z]); const a = lift - droop * (i / n) ** 1.3; y += Math.sin(a) * (len / n); z += Math.cos(a) * (len / n); }
  const pos = []; const tri = (...v) => v.forEach((q) => pos.push(...q));
  for (let i = 0; i < n; i += 1) {
    const [y0, z0] = at[i]; const [y1, z1] = at[i + 1]; const u = (i + 0.5) / n; const l = w * Math.min(1, u * 5 + 0.25) * (1 - u ** 3 * 0.75);
    tri([-0.018, y0, z0], [0.018, y0, z0], [0, y1, z1]);
    if (i) for (const s of [1, -1]) tri([0, y0, z0], [0, y1, z1], [s * l, y0 - l * 0.34 + (y1 - y0) * 1.6, z0 + (z1 - z0) * 1.9 + l * 0.42]);
  }
  const geo = new BufferGeometry(); geo.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); geo.computeVertexNormals(); p.add(geo, { mat: "leaf", ...opts });
}
/** Boulevard palm. `kind` "date" is stout under a pineapple of cut boots, "fan" slim with a skirt of dry leaves. After dark a lamp in the ground
 *  lights it from below; `rope` winds one with a spiral of white rope light. */
defineProp("stripPalm", (p, { h = 4, lit = true, kind = "date", rope = false }) => {
  const date = kind === "date"; const bend = (y) => (date ? 0.02 : 0.05) * h * (y / h) ** 2; const x = bend(h); const w = date ? 0.2 : 0.12;
  if (lit) p.flood = (_, y) => 0.75 * Math.exp(-Math.max(0, y) * 0.4) + 0.2;
  const rings = Math.round(h * 2.4); const trunk = date ? h - 0.75 : h;
  for (let i = 0; i < rings; i += 1) { const y = (i + 0.5) * (trunk / rings); const rr = w * (1 - (i / rings) * 0.18) + (i ? 0 : 0.05); p.cyl(rr * 0.9, rr * 1.07, trunk / rings + 0.02, { at: [bend(y), y, 0], color: i % 2 ? 0x9a7c5a : 0x7c6046, mat: "matte", seg: 8 }); }
  if (date) for (let k = 0; k < 7; k += 1) for (let i = 0; i < 8; i += 1) { const a = ((i + (k % 2) / 2) / 8) * Math.PI * 2; const rr = 0.2 + Math.sin(((k + 1) / 8) * Math.PI) * 0.11; p.cone(0.075, 0.17, { at: [x + Math.sin(a) * rr, h - 0.8 + k * 0.125, Math.cos(a) * rr], rot: [0.55 * Math.cos(a), 0, -0.55 * Math.sin(a)], color: k % 2 ? 0xa98a62 : 0x8a6a48, mat: "matte", seg: 4 }); }
  if (date) p.sphere(0.27, { at: [x, h - 0.4, 0], scale: [1, 1.5, 1], color: 0x4e3a28, mat: "matte", seg: 8 });
  else for (let i = 0; i < 12; i += 1) p.group({ at: [x, h - 0.1 - (i % 3) * 0.1, 0], rot: [0, i * 0.55, 0] }, () => p.box(0.16, 0.75, 0.03, { at: [0, -0.38, 0.17], rot: [0.16, 0, 0], color: i % 2 ? 0xa48a58 : 0x86704a, mat: "matte", bevel: 0 }));
  if (lit) p.flood = (_, y, z, nx, ny) => (0.9 * Math.exp(-Math.max(0, y) * 0.1)) * (ny < 0 ? 1 : 0.7);
  if (date) for (const [n, len, lift, droop] of [[9, 1.9, 0.1, 1.3], [9, 2.1, 0.62, 1.6], [8, 1.9, 1.05, 1.75], [5, 1.4, 1.4, 1.5]]) for (let i = 0; i < n; i += 1) p.group({ at: [x, h - 0.06, 0], rot: [0, (i / n) * Math.PI * 2 + p.rand() * 0.4 + lift, 0] }, () => frond(p, { len: len * (0.92 + p.rand() * 0.16), lift: lift + p.rand() * 0.16, droop, color: 0x2c5230, grad: 0x7d9a58 }));
  else for (let i = 0; i < 20; i += 1) { const lift = 1.25 - (i / 19) * 1.7; p.group({ at: [x, h, 0], rot: [0, i * 2.4, 0] }, () => p.group({ rot: [-lift, 0, 0] }, () => {
    p.box(0.025, 0.02, 0.55, { at: [0, 0, 0.27], color: 0x6f8048, mat: "matte", bevel: 0 }); const pos = []; const m = 11;
    for (let k = 0; k < m; k += 1) { const a = ((k / (m - 1)) * 2 - 1) * 1.75; const b = 0.15; const l = 0.62 - Math.abs(a) * 0.1; pos.push(0, 0, 0.5, Math.sin(a - b) * l * 0.62, 0.03, 0.5 + Math.cos(a - b) * l * 0.62, Math.sin(a) * l, -0.16, 0.5 + Math.cos(a) * l, 0, 0, 0.5, Math.sin(a) * l, -0.16, 0.5 + Math.cos(a) * l, Math.sin(a + b) * l * 0.62, 0.03, 0.5 + Math.cos(a + b) * l * 0.62); }
    const geo = new BufferGeometry(); geo.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); geo.computeVertexNormals(); p.add(geo, { mat: "leaf", color: 0x2d5a30, grad: 0x74964e });
  })); }
  p.flood = null;
  if (rope) { const turns = Math.round(h * 3.2); p.tube(Array.from({ length: turns * 7 + 1 }, (_, i) => { const u = i / (turns * 7); const y = 0.25 + u * (h - (date ? 1.15 : 0.5)); return [bend(y) + Math.cos(u * turns * 6.283) * (w * 1.1), y, Math.sin(u * turns * 6.283) * (w * 1.1)]; }), 0.02, { color: 0xfff2d8, mat: "glow", boost: 1.9, steps: turns * 9, seg: 4 }); }
  if (lit) p.halo({ at: [0.2, 0.25, 0.35], color: 0xffe0b0, size: 1.5, alpha: 0.3, night: true });
});

/** Cream stucco garden wall along X with a plain coping; lamps in the ground light it, and agaves and palmettos stand before it. */
defineProp("gardenWall", (p, { w = 6, h = 1.3, d = 0.3, plants = true, amber = false }) => {
  p.grounding = 0.15; const n = Math.max(1, Math.round(w / 1.6)); const gap = w / n; const near = (x) => Math.abs((((x + w / 2) % gap) + gap) % gap - gap / 2);
  // Every lamp throws its own fan of light, so the face is a fine grid.
  p.flood = (x, y, z, nx, ny) => (ny > 0.6 ? 0.12 : 0.95 * Math.exp(-Math.max(0, y) * 0.8) * Math.exp(-((near(x) / (0.34 + y * 0.4)) ** 2)) + 0.1);
  const m = { color: 0xe9ddc2, mat: "matte", bevel: 0 };
  p.block(w, h, d, { ...m }); p.add(new PlaneGeometry(w, h, n * 8, 5), { at: [0, h / 2, d / 2 + 0.006], ...m });
  p.box(w + 0.14, 0.12, d + 0.16, { at: [0, h + 0.04, 0], ...m, mat: "satin" }); p.box(w + 0.06, 0.05, d + 0.08, { at: [0, h - 0.06, 0], ...m });
  for (let i = 0; i < n; i += 1) { const x = -w / 2 + (i + 0.5) * gap; p.cyl(0.07, 0.07, 0.04, { at: [x, 0.03, d / 2 + 0.3], color: 0x3a3430, mat: "metal", seg: 8 }); p.disc(0.05, { at: [x, 0.055, d / 2 + 0.3], color: amber ? 0xffb85a : 0xffecc8, mat: "window", seg: 8 }); p.halo({ at: [x, 0.25, d / 2 + 0.35], color: amber ? 0xffb050 : 0xffe2b4, size: 1.6, alpha: 0.34, night: true }); }
  if (!plants) return;
  p.flood = (x, y) => 0.6 * Math.exp(-Math.max(0, y) * 0.9);
  for (let i = 0; i < Math.round(w * 1.4); i += 1) { const x = (p.rand() - 0.5) * (w - 0.5); const z = d / 2 + 0.35 + p.rand() * 0.35; if (i % 3 === 0) leaves(p, { at: [x, 0.02, z], n: 12, len: 0.5, w: 0.09, lift: 0.95, c: 0x6f9078, tip: 0xc6d8a6 }); else if (i % 3 === 1) p.group({ at: [x, 0, z], rot: [0, p.rand() * 6, 0] }, () => { for (let k = 0; k < 7; k += 1) p.group({ rot: [0, k * 0.9, 0] }, () => frond(p, { len: 0.7, lift: 1.1, droop: 1.6, n: 7, w: 0.16, color: 0x2f6a36, grad: 0x8fb25a })); }); else p.blobby(0.22, { at: [x, 0.18, z], scale: [1.2, 0.85, 1], color: 0x244c2a, grad: 0x5a8a44, mat: "leaf", rough: 0.35 }); }
});

/** Raised planting bed. `kind`: "tropic" | "flowers" | "desert" | "hedge". */
defineProp("stripBed", (p, { w = 4, d = 1, kind = "tropic", curb = STONE, glow = true }) => {
  p.block(w, 0.34, d, { color: curb, mat: "satin", bevel: 0.07 });
  p.box(w + 0.06, 0.07, d + 0.06, { at: [0, 0.34, 0], color: 0xdccaa8, mat: "satin", bevel: 0.03 });
  p.box(w - 0.24, 0.06, d - 0.24, { at: [0, 0.36, 0], color: kind === "desert" ? 0xc9a468 : 0x2c1c14, mat: "matte", bevel: 0 });
  const n = Math.max(2, Math.round(w * 1.25)); const iw = w - 0.4; const id = d - 0.36;
  for (let i = 0; i < n; i += 1) {
    const x = -iw / 2 + ((i + 0.5) / n) * iw; const z = (p.rand() - 0.5) * id;
    if (kind === "desert") {
      if (i % 3 === 0) { p.capsule(0.12, 0.7, { at: [x, 0.8, z], color: 0x4a8a58, mat: "matte", seg: 10 }); p.tube([[x, 0.75, z], [x + 0.26, 0.76, z], [x + 0.28, 1.05, z]], 0.07, { color: 0x4a8a58, mat: "matte" }); p.sphere(0.06, { at: [x, 1.28, z], color: 0xf25c8a, seg: 7 }); }
      else if (i % 3 === 1) p.blobby(0.26, { at: [x, 0.42, z], scale: [1.3, 0.8, 1], color: 0xb0835a, mat: "matte" });
      else leaves(p, { at: [x, 0.38, z], n: 11, len: 0.55, w: 0.08, lift: 1, c: 0x6a9a7a, tip: 0xa8c8a0 });
    } else if (kind === "hedge") p.blobby(0.36, { at: [x, 0.62, z * 0.3], scale: [1.1, 0.9, 0.85], color: PAL.leafDark, grad: PAL.leaf, mat: "leaf", rough: 0.16 });
    else {
      p.blobby(0.24, { at: [x, 0.5, z], color: PAL.leafDark, grad: PAL.leaf, mat: "leaf", rough: 0.4 });
      if (kind === "tropic") leaves(p, { at: [x + 0.12, 0.4, -z * 0.7], n: 8, len: 0.85 + p.rand() * 0.35, w: 0.17, lift: 1.25 });
      if (kind === "tropic" && i % 2) for (let k = 0; k < 3; k += 1) p.cone(0.045, 0.26, { at: [x + 0.12 + (k - 1) * 0.1, 1.02 + k * 0.05, -z * 0.7 + 0.1], rot: [0.5, 0, (1 - k) * 0.5], color: [0xff8a3a, 0xffc04a, 0xf2503a][k], seg: 6 });
    }
  }
  if (kind !== "desert") blossoms(p, Math.round(w * (kind === "flowers" ? 14 : 5)), iw, id, kind === "hedge" ? 0.9 : 0.62);
  if (glow) p.mirror((s) => p.halo({ at: [s * w * 0.28, 0.6, d / 2], color: 0xffb45a, size: 1.5, alpha: 0.16 }));
});

/** Round planter with a seat rim, about 2 across; stand a palm in the middle. */
defineProp("stripRing", (p, { r = 1 }) => {
  p.lathe([[r - 0.16, 0], [r - 0.06, 0], [r - 0.06, 0.32], [r, 0.36], [r, 0.44], [r - 0.3, 0.44], [r - 0.32, 0.36], [0.001, 0.36]], { color: STONE, mat: "satin", seg: 28 });
  p.cyl(r - 0.31, r - 0.31, 0.04, { at: [0, 0.38, 0], color: 0x2c1c14, mat: "matte", seg: 24 });
  p.torus(r - 0.02, 0.018, { at: [0, 0.27, 0], rot: [HALF, 0, 0], color: 0xffc878, mat: "glow", boost: 1.4, seg: 32, tubeSeg: 4 });
  p.radial(7, r * 0.42, () => p.blobby(0.2, { at: [0, 0.5, 0], color: PAL.leafDark, grad: PAL.leaf, mat: "leaf", rough: 0.3 }));
  blossoms(p, 26, r * 1.05, r * 1.05, 0.6);
});

/** Low clipped hedge that closes the plan's edge, `w` long. */
defineProp("stripHedge", (p, { w = 4 }) => {
  p.block(w, 0.2, 0.6, { color: STONE, mat: "satin", bevel: 0.05 });
  const n = Math.round(w * 1.7);
  for (let i = 0; i < n; i += 1) p.blobby(0.36, { at: [-w / 2 + ((i + 0.5) / n) * w, 0.46, 0], scale: [1.1, 0.95, 0.8], color: PAL.leafDark, grad: PAL.leaf, mat: "leaf", rough: 0.18 });
  blossoms(p, Math.round(w * 3), w - 0.3, 0.3, 0.76);
});

/** Slatted bench facing +Z. Seat height 0.42. */
defineProp("stripBench", (p, { w = 1.7 }) => {
  p.mirror((s) => { p.block(0.08, 0.4, 0.5, { at: [s * (w / 2 - 0.18), 0, 0], color: 0x2a2430, mat: "metal", bevel: 0.02 }); p.box(0.07, 0.5, 0.06, { at: [s * (w / 2 - 0.18), 0.62, -0.25], rot: [-0.16, 0, 0], color: 0x2a2430, mat: "metal", bevel: 0.02 }); });
  for (let i = 0; i < 4; i += 1) p.box(w, 0.045, 0.11, { at: [0, 0.42, -0.18 + i * 0.13], color: PAL.oak, mat: "satin", bevel: 0.015 });
  for (let i = 0; i < 3; i += 1) p.box(w, 0.1, 0.04, { at: [0, 0.56 + i * 0.13, -0.235 - i * 0.022], rot: [-0.16, 0, 0], color: PAL.oak, mat: "satin", bevel: 0.015 });
});

/** Wayfinding post with stacked finger boards; `lines` read from the south. */
defineProp("stripSignpost", (p, { lines = ["LUXOR"], c = "#123a4a" }) => {
  p.cyl(0.2, 0.24, 0.1, { at: [0, 0.05, 0], color: 0x2a2430, mat: "metal", seg: 16 });
  p.post(0.045, 1.6 + lines.length * 0.22, { color: PAL.goldDeep, mat: "metal", seg: 10 });
  lines.forEach((line, i) => {
    const y = 1.42 + (lines.length - 1 - i) * 0.4;
    p.box(1.34, 0.34, 0.08, { at: [0, y, 0.05], color: PAL.gold, mat: "metal", bevel: 0.03 });
    p.picture(1.26, 0.27, { key: `post-${line}-${c}`, at: [0, y, 0.095], res: 256, boost: 1.05, draw: lettering([line], { bg: c, fg: "#fff0cc", font: FONT_UI }) });
  });
  p.sphere(0.08, { at: [0, 1.66 + lines.length * 0.22 + 0.3 * (lines.length > 2 ? 1 : 0), 0], color: 0xffd98a, mat: "glow", boost: 1.5, seg: 10 });
});

/** Bus shelter with a bench and a lit poster. */
defineProp("busShelter", (p) => {
  const frame = { color: 0x2a2430, mat: "metal" };
  for (const x of [-1.6, 1.6]) for (const z of [-0.45, 0.45]) p.post(0.045, 2.2, { at: [x, 0, z], ...frame, seg: 10 });
  p.box(3.6, 0.1, 1.3, { at: [0, 2.25, 0], color: PAL.lagoon, mat: "lacquer", bevel: 0.045 });
  p.box(3.62, 0.05, 1.32, { at: [0, 2.19, 0], color: PAL.gold, mat: "metal", bevel: 0.02 });
  p.box(2.9, 1.5, 0.03, { at: [0, 1.35, -0.45], color: 0x9fd8e8, mat: "glass", bevel: 0 });
  p.box(3.2, 0.04, 0.05, { at: [0, 2.13, 0.45], color: 0xfff0d0, mat: "glow", boost: 1.6, bevel: 0 });
  p.box(0.12, 1.5, 0.94, { at: [1.6, 1.15, 0], color: 0x1a1420, mat: "gloss", bevel: 0.03 });
  p.picture(1.6, 0.3, { key: "bus-stop", at: [-0.5, 2.44, 0.66], res: 256, boost: 1.3, draw: lettering(["THE DEUCE · STRIP BUS"], { bg: "#0f3f58", fg: "#fff4d0", font: FONT_UI }) });
  p.box(1.66, 0.34, 0.05, { at: [-0.5, 2.44, 0.62], color: PAL.gold, mat: "metal", bevel: 0.02 });
  p.group({ at: [-0.3, 0, -0.1] }, () => {
    p.mirror((s) => p.block(0.08, 0.38, 0.36, { at: [s * 0.85, 0, 0], ...frame }));
    for (let i = 0; i < 3; i += 1) p.box(2.1, 0.05, 0.12, { at: [0, 0.4, -0.14 + i * 0.14], color: PAL.oak, mat: "satin", bevel: 0.015 });
  });
  p.picture(1.2, 1.2, { key: "bus-ad", at: [0.4, 1.4, -0.42], res: 192, boost: 1.1, draw: (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#3a1a6a"); g.addColorStop(0.6, "#e0608a"); g.addColorStop(1, "#ffb45a"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#ffe9a8"; ctx.beginPath(); ctx.arc(w / 2, h * 0.62, w * 0.2, 0, 7); ctx.fill();
    ctx.fillStyle = "#123a5a"; ctx.fillRect(0, h * 0.66, w, h * 0.34); ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.font = `${h * 0.2}px ${FONT_SCRIPT}`; ctx.fillText("Real sand.", w / 2, h * 0.24); ctx.font = `700 ${h * 0.09}px ${FONT_UI}`; ctx.fillText("MANDALAY BEACH", w / 2, h * 0.88);
  } });
  p.light({ at: [0, 2.9, 0.7], color: 0xffe6c0, intensity: 4, distance: 5, halo: 2, haloAlpha: 0.14 });
});

/** Food cart under a striped umbrella. Vendor side is -Z. */
defineProp("stripCart", (p, { c = 0xd2452f, c2 = 0xf6ead0, text = "HOT DOGS", goods = "dogs" }) => {
  p.block(1.7, 0.62, 0.84, { at: [0, 0.24, 0], color: c, mat: "lacquer", bevel: 0.06 });
  p.box(1.84, 0.07, 1, { at: [0, 0.89, 0], color: 0xd8d4d0, mat: "metal", bevel: 0.03 });
  p.picture(1.5, 0.4, { key: `cart-${text}`, at: [0, 0.55, 0.425], res: 256, boost: 1.05, draw: lettering([text], { bg: "#f6e6c0", fg: css(c), frame: css(c) }) });
  p.mirror((s) => p.group({ at: [s * 0.55, 0.24, 0.46], rot: [HALF, 0, 0] }, () => { p.torus(0.21, 0.035, { rot: [HALF, 0, 0], color: 0x17141c, seg: 18, tubeSeg: 6 }); p.radial(6, 0.1, () => p.box(0.02, 0.02, 0.2, { color: PAL.gold, mat: "metal", bevel: 0 })); }));
  for (let i = 0; i < 5; i += 1) {
    if (goods === "dogs") p.group({ at: [-0.55 + i * 0.2, 0.97, 0.18], rot: [0, 0.2, 0] }, () => { p.capsule(0.055, 0.2, { rot: [HALF, 0, 0], color: 0xd89a54, seg: 8 }); p.capsule(0.032, 0.25, { at: [0, 0.035, 0], rot: [HALF, 0, 0], color: 0xa83a24, mat: "gloss", seg: 8 }); });
    else p.group({ at: [-0.6 + i * 0.27, 0.92, 0.22] }, () => { p.block(0.2, 0.26 + (i % 2) * 0.1, 0.14, { color: [0xe2ac4a, 0x2fb6b4, 0xb3263e, 0x7a4ce0, 0xe2ac4a][i], mat: "gloss", bevel: 0.03 }); p.cone(0.12, 0.2, { at: [0, 0.46 + (i % 2) * 0.1, 0], color: 0xffd98a, mat: "metal", seg: 4 }); });
  }
  if (goods === "dogs") { p.mirror((s) => p.cyl(0.05, 0.06, 0.2, { at: [0.55 + s * 0.08, 1.02, 0.22], color: s > 0 ? 0xf2c23a : 0xc8281e, mat: "gloss", seg: 10 })); p.block(0.5, 0.18, 0.34, { at: [0.5, 0.92, -0.22], color: 0xc8c4c4, mat: "metal" }); }
  p.post(0.03, 1.5, { at: [-0.1, 0.9, -0.2], color: PAL.gold, mat: "metal", seg: 8 });
  p.group({ at: [-0.1, 2.25, -0.2] }, () => {
    p.radial(8, 0, (i) => p.extrude([[0, 0.42], [-0.45, 0.02], [0, -0.03], [0.45, 0.02]], 0.02, { at: [0, 0, 0.56], rot: [-0.95, 0, 0], color: i % 2 ? c2 : c, mat: "fabric" }));
    p.cone(1.12, 0.46, { at: [0, 0.2, 0], color: c, mat: "fabric", seg: 8 });
    p.radial(8, 0.62, (i) => { if (i % 2) p.box(0.5, 0.012, 0.95, { at: [0, 0.225, -0.06], rot: [0.39, 0, 0], color: c2, mat: "fabric", bevel: 0 }); }, { start: Math.PI / 8 });
    p.sphere(0.06, { at: [0, 0.48, 0], color: PAL.gold, mat: "metal", seg: 8 });
  });
  p.halo({ at: [0, 1.7, 0.4], color: 0xffd09a, size: 2, alpha: 0.12 });
});

/** Row of flyer and news boxes. */
defineProp("newsRacks", (p) => {
  const racks = [[0xb3263e, "SHOWS"], [0x2f5ea8, "MAPS"], [0xe2ac4a, "DEALS"], [0x2f7d44, "2 FOR 1"]];
  racks.forEach(([c], i) => p.group({ at: [-0.84 + i * 0.56, 0, 0] }, () => {
    p.block(0.1, 0.24, 0.1, { color: 0x2a2430, mat: "metal" });
    p.block(0.48, 0.78, 0.4, { at: [0, 0.2, 0], color: c, mat: "gloss", bevel: 0.04 });
    p.box(0.3, 0.04, 0.04, { at: [0, 0.44, 0.21], color: 0xd8d4d0, mat: "metal", bevel: 0 });
  }));
  p.picture(2.24, 0.42, { key: "news-racks", at: [0, 0.72, 0.205], res: 384, lit: true, transparent: true, draw: (ctx, w, h) => racks.forEach(([c, text], i) => {
    ctx.save(); ctx.translate((i / 4) * w + w * 0.03, 0); lettering([text, "FREE"], { bg: "#fdf2d4", fg: css(c), font: FONT_UI })(ctx, w * 0.19, h); ctx.restore();
  }) });
});

/** Three brass coin telescopes' worth of view; one per prop, looking +Z. */
defineProp("telescope", (p) => {
  p.lathe([[0.001, 0], [0.26, 0], [0.26, 0.06], [0.1, 0.12], [0.07, 0.95], [0.12, 1], [0.001, 1]], { color: 0x2f5a6a, mat: "gloss", seg: 16 });
  p.group({ at: [0, 1.15, 0], rot: [0.12, 0, 0] }, () => {
    p.sphere(0.2, { scale: [1.15, 0.9, 1.3], color: PAL.gold, mat: "metal", seg: 14 });
    p.mirror((s) => { p.cyl(0.07, 0.09, 0.34, { at: [s * 0.1, 0.02, 0.28], rot: [HALF, 0, 0], color: PAL.gold, mat: "metal", seg: 12 }); p.cyl(0.06, 0.06, 0.02, { at: [s * 0.1, 0.02, 0.455], rot: [HALF, 0, 0], color: 0x8ad0ff, mat: "glow", boost: 0.8, seg: 12 }); });
  });
});

// ─── Boulevard spectacle ───────────────────────────────────────────────────

/** The lights of the street lying on smooth asphalt after dark, long streaks that reach for the camera: lamps for the most part, a tail light, a sign. */
defineProp("stripWet", (p, { w = 26, d = 6, seed = 1, tones = ["255,196,120", "255,170,90", "255,214,160", "255,190,110", "255,96,70", "120,170,255"] }) => {
  p.grounding = 0; p.shadow = false;
  p.picture(w, d, { key: `wet-${w}-${d}-${seed}`, at: [0, 0.03, 0], rot: [-HALF, 0, 0], res: 1024, night: true, transparent: true, boost: 0.8, draw: (ctx, cw, ch) => {
    const u = cw / w; ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < w * 1.6; i += 1) {
      const x = hash2(i, 1, seed) * cw; const y = hash2(i, 2, seed) * ch; const half = (0.18 + hash2(i, 3, seed) * 0.6) * u; const long = (0.9 + hash2(i, 4, seed) * 1.8) * u; const a = 0.06 + hash2(i, 5, seed) * 0.13; const tone = tones[Math.floor(hash2(i, 6, seed) * tones.length)];
      ctx.save(); ctx.translate(x, y); ctx.scale(half, long); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(${tone},${a * 1.7})`); g.addColorStop(0.35, `rgba(${tone},${a * 0.7})`); g.addColorStop(1, `rgba(${tone},0)`); ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
    }
    // Ripples break the streaks into slivers.
    ctx.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 200; i += 1) { ctx.fillStyle = `rgba(0,0,0,${0.1 + hash2(i, 7, seed) * 0.3})`; ctx.beginPath(); ctx.ellipse(hash2(i, 8, seed) * cw, hash2(i, 9, seed) * ch, (0.2 + hash2(i, 10, seed) * 0.7) * u, 0.03 * u, 0, 0, 7); ctx.fill(); }
    // They fade out at the kerbs: a streak cut off along a line gives the sheet away.
    ctx.globalCompositeOperation = "destination-in"; const fade = ctx.createLinearGradient(0, 0, 0, ch); for (const [at, a] of [[0, 0], [0.35, 1], [0.65, 1], [1, 0]]) fade.addColorStop(at, `rgba(0,0,0,${a})`); ctx.fillStyle = fade; ctx.fillRect(0, 0, cw, ch); ctx.globalCompositeOperation = "source-over";
  } });
});

/** Searchlight on a trailer; its beam wanders over the skyline after dark. `lean` aims it. */
defineProp("stripSearch", (p, { c = 0xbfd4ff, h = 44, lean = 0.35, phase = 0, a = 0.16 }) => {
  p.block(1.6, 0.5, 1, { at: [0, 0.2, 0], color: 0x3a3a44, mat: "satin" });
  p.move({ at: [0, 0.9, 0] }, (m) => { m.cyl(0.5, 0.42, 0.6, { at: [0, 0.2, 0], color: 0x2a2830, mat: "metal" }); m.disc(0.44, { at: [0, 0.51, 0], color: c, mat: "glow", boost: 2.6 }); m.halo({ at: [0, 0.7, 0], color: c, size: 5, alpha: 0.6 }); m.beam({ at: [0, 0.5, 0], rot: [Math.PI, 0, 0], r0: 0.42, r1: 2.6, h, color: c, alpha: a, night: true, seg: 16 }); },
    (o, t) => { o.rotation.z = Math.sin(t * 0.23 + phase) * lean; o.rotation.x = -0.28 + Math.sin(t * 0.17 + phase * 2) * 0.16; }, 0);
});

/** Manhole breathing steam: warm air under a cold street. */
defineProp("stripSteam", (p, { c = 0xffe2c0, h = 2.6 }) => {
  p.grounding = 0; p.shadow = false;
  p.cyl(0.42, 0.42, 0.03, { at: [0, 0.03, 0], color: 0x2a2830, mat: "brushed", seg: 24 }); p.torus(0.42, 0.03, { at: [0, 0.035, 0], rot: [HALF, 0, 0], color: 0x4a4650, mat: "metal", seg: 26, tubeSeg: 5 });
  for (let i = -3; i <= 3; i += 1) p.box(0.6 - Math.abs(i) * 0.08, 0.012, 0.04, { at: [0, 0.05, i * 0.1], color: 0x0a090d, bevel: 0 });
  for (const [k, r] of [[1, 0.75], [0.7, 0.5]]) p.beam({ at: [0, 0.02, 0], rot: [Math.PI, 0, 0.12 * k], r0: 0.2 * k, r1: r, h: Math.round(h * k * 4) / 4, color: c, alpha: 0.22, seg: 14 });
  for (const [s, off] of [[1.5, 0], [1.1, 0.5]]) p.move({}, (m) => { m.halo({ at: [0.05, 0, 0], color: c, size: s, alpha: 0.13 }); m.halo({ at: [-0.1, 0.5, 0.1], color: c, size: s * 1.4, alpha: 0.09 }); }, (o, t, i) => { const k = (t * 0.32 + off + i * 0.27) % 1; o.position.set(Math.sin(t * 0.8 + off * 9) * 0.14 + k * 0.4, 0.15 + k * h, 0); });
});

/** Changing art for the big screens: each `frame` paints one slide on a 16:9 or tall panel. */
const AD_ART = {
  reef(ctx, w, h) {
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#0a6a9a"); g.addColorStop(1, "#02142e"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i += 1) { ctx.fillStyle = `hsla(${180 + hash2(i, 1) * 160},90%,65%,0.9)`; const x = hash2(i, 2) * w; const y = h * (0.5 + hash2(i, 3) * 0.45); const s = w * 0.02; ctx.beginPath(); ctx.ellipse(x, y, s * 1.4, s * 0.7, 0, 0, 7); ctx.moveTo(x - s, y); ctx.lineTo(x - s * 2.2, y - s * 0.8); ctx.lineTo(x - s * 2.2, y + s * 0.8); ctx.fill(); }
    ctx.fillStyle = "#c8dce8"; ctx.beginPath(); ctx.moveTo(w * 0.1, h * 0.46); ctx.quadraticCurveTo(w * 0.5, h * 0.24, w * 0.88, h * 0.4); ctx.quadraticCurveTo(w * 0.55, h * 0.6, w * 0.1, h * 0.46); ctx.moveTo(w * 0.48, h * 0.34); ctx.lineTo(w * 0.52, h * 0.2); ctx.lineTo(w * 0.64, h * 0.35); ctx.fill();
    ctx.fillStyle = "#04101e"; ctx.beginPath(); ctx.arc(w * 0.78, h * 0.385, w * 0.016, 0, 7); ctx.fill(); adText(ctx, w, h, "SHARK REEF", "They were here first");
  },
  show(ctx, w, h) {
    ctx.fillStyle = "#1a0420"; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 18; i += 1) { ctx.save(); ctx.translate(w / 2, h * 0.56); ctx.rotate((i / 18) * Math.PI * 2); ctx.fillStyle = i % 2 ? "#ff3a9a" : "#5a0a5a"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-w * 0.16, -h); ctx.lineTo(w * 0.16, -h); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = "#ffd98a"; for (let i = 0; i < 7; i += 1) { ctx.save(); ctx.translate(w / 2, h * 0.52); ctx.rotate(-0.9 + i * 0.3); ctx.beginPath(); ctx.ellipse(0, -h * 0.16, w * 0.055, h * 0.14, 0, 0, 7); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(w / 2, h * 0.52, w * 0.12, 0, 7); ctx.fill(); ctx.fillStyle = "#1a0420"; ctx.fillRect(w * 0.41, h * 0.5, w * 0.18, h * 0.022); adText(ctx, w, h, "FEATHERS!", "Two hours. No plot.");
  },
  buffet(ctx, w, h) {
    const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#ffb43a"); g.addColorStop(1, "#d23a2a"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#fff4e0"; ctx.beginPath(); ctx.ellipse(w / 2, h * 0.56, w * 0.38, h * 0.16, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#f0dcc0"; ctx.beginPath(); ctx.ellipse(w / 2, h * 0.56, w * 0.28, h * 0.11, 0, 0, 7); ctx.fill();
    for (let i = 0; i < 24; i += 1) { ctx.fillStyle = ["#ff7a5a", "#ffb09a", "#8ac05a", "#c84a2a"][i % 4]; ctx.beginPath(); ctx.arc(w * (0.32 + hash2(i, 4) * 0.36), h * (0.44 + hash2(i, 5) * 0.12 - Math.abs(hash2(i, 4) - 0.5) * -0.06), w * 0.05, 0, 7); ctx.fill(); } adText(ctx, w, h, "BUFFET", "Wear the other pants");
  },
  jackpot(ctx, w, h) {
    ctx.fillStyle = "#06122e"; ctx.fillRect(0, 0, w, h); for (let i = 0; i < 70; i += 1) { ctx.fillStyle = i % 3 ? "#ffd24a" : "#fff0b0"; ctx.beginPath(); ctx.ellipse(hash2(i, 6) * w, hash2(i, 7) * h, w * 0.035, w * 0.035 * (0.3 + hash2(i, 8) * 0.7), 0, 0, 7); ctx.fill(); }
    for (let i = 0; i < 3; i += 1) { ctx.fillStyle = "#fffaf0"; ctx.beginPath(); ctx.roundRect(w * (0.08 + i * 0.29), h * 0.4, w * 0.26, h * 0.26, 14); ctx.fill(); ctx.fillStyle = "#d21a2a"; ctx.font = `${h * 0.2}px ${FONT_DISPLAY}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(i < 2 ? "7" : "6", w * (0.21 + i * 0.29), h * 0.54); } adText(ctx, w, h, "SO CLOSE", "Every night since 1999");
  },
  pyramid(ctx, w, h) {
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#140a3a"); g.addColorStop(0.6, "#e0607a"); g.addColorStop(1, "#ffb45a"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.fillRect(w * 0.485, 0, w * 0.03, h * 0.36);
    ctx.fillStyle = "#120a1e"; ctx.beginPath(); ctx.moveTo(w / 2, h * 0.34); ctx.lineTo(w * 0.96, h * 0.76); ctx.lineTo(w * 0.04, h * 0.76); ctx.fill(); adText(ctx, w, h, "SLEEP AT 39°", "Luxor. Mind the ceiling.");
  },
  joust(ctx, w, h) {
    ctx.fillStyle = "#3a0a1a"; ctx.fillRect(0, 0, w, h); for (let y = 0; y < 8; y += 1) for (let x = 0; x < 6; x += 1) if ((x + y) % 2) { ctx.fillStyle = "#7a1a2e"; ctx.fillRect((x * w) / 6, (y * h) / 8, w / 6, h / 8); }
    ctx.fillStyle = "#ffd35a"; ctx.beginPath(); ctx.moveTo(w * 0.24, h * 0.3); ctx.lineTo(w * 0.76, h * 0.3); ctx.lineTo(w * 0.76, h * 0.52); ctx.quadraticCurveTo(w * 0.72, h * 0.68, w / 2, h * 0.74); ctx.quadraticCurveTo(w * 0.28, h * 0.68, w * 0.24, h * 0.52); ctx.fill();
    ctx.fillStyle = "#2f5ea8"; ctx.fillRect(w * 0.46, h * 0.32, w * 0.08, h * 0.38); ctx.fillRect(w * 0.28, h * 0.44, w * 0.44, h * 0.06); adText(ctx, w, h, "DINNER & A JOUST", "Forks sold separately");
  },
};
function adText(ctx, w, h, title, line) {
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "rgba(4,2,12,0.55)"; ctx.fillRect(0, h * 0.04, w, h * 0.19); ctx.fillRect(0, h * 0.82, w, h * 0.13);
  ctx.fillStyle = "#fff6d8"; ctx.font = `${Math.min(h * 0.14, w * 0.2)}px ${FONT_DISPLAY}`; ctx.fillText(title, w / 2, h * 0.14, w * 0.9); ctx.font = `700 ${Math.min(h * 0.07, w * 0.1)}px ${FONT_UI}`; ctx.fillText(line, w / 2, h * 0.888, w * 0.9);
}

/** A screen that changes its art every few seconds, front on +Z, centred on its own origin. */
function ledPanel(p, { w, h, at, art, boost = 0.95, hold = 5 }) {
  p.group({ at }, () => {
    p.box(w + 0.3, h + 0.3, 0.3, { at: [0, 0, -0.17], color: 0x120e18, mat: "gloss", bevel: 0.06 }); for (const s of [1, -1]) { p.box(w + 0.2, 0.05, 0.05, { at: [0, s * (h / 2 + 0.07), 0.01], color: 0xffd98a, mat: "glow", boost: 1.6, bevel: 0 }); p.box(0.05, h + 0.2, 0.05, { at: [s * (w / 2 + 0.07), 0, 0.01], color: 0xffd98a, mat: "glow", boost: 1.6, bevel: 0 }); }
    art.forEach((name, i) => p.move({ at: [0, 0, 0.02] }, (m) => m.picture(w, h, { key: `ad-${name}-${Math.round((w / h) * 10)}`, res: w > h ? 640 : 400, boost, draw: AD_ART[name] }), (o, t) => { o.visible = Math.floor(t / hold) % art.length === i; }, 0));
    p.halo({ at: [0, 0, 1], color: 0xc080ff, size: Math.max(w, h) * 1.5, alpha: 0.13 });
  });
}

/** Roadside pylon with a tall changing screen under a crown sign. */
defineProp("stripPylon", (p, { w = 3, h = 4.4, base = 2.2, text = "MANDALAY BAY", art = ["reef", "show", "buffet", "jackpot"], c = PAL.gold }) => {
  p.mirror((s) => p.block(0.34, base + 0.3, 0.5, { at: [s * w * 0.32, 0, -0.2], color: c, mat: "metal", bevel: 0.06 })); p.block(w + 0.6, 0.5, 1.3, { at: [0, 0, -0.2], color: STONE, mat: "satin", bevel: 0.08 });
  ledPanel(p, { w, h, at: [0, base + h / 2, 0], art });
  p.box(w + 0.7, 1, 0.5, { at: [0, base + h + 0.75, -0.15], color: 0x5a1226, mat: "gloss", bevel: 0.1 }); p.box(w + 0.9, 0.12, 0.62, { at: [0, base + h + 1.3, -0.15], color: c, mat: "metal", bevel: 0.04 }); p.box(w + 0.9, 0.12, 0.62, { at: [0, base + h + 0.22, -0.15], color: c, mat: "metal", bevel: 0.04 });
  p.picture(w + 0.5, 0.7, { key: `pylon-crown-${text}`, at: [0, base + h + 0.77, 0.12], res: 512, transparent: true, boost: 1.7, draw: lettering(text.split("|"), { bg: null, fg: "#ffe3a0" }) });
  for (const k of [0, 1]) p.move({}, (m) => { for (let i = 0; i < 22; i += 1) if (i % 2 === k) m.mirror((s) => m.sphere(0.055, { at: [s * (w / 2 + 0.24), base + 0.1 + (i / 21) * h, 0.02], color: 0xffe9a0, mat: "glow", boost: 2, seg: 5 })); }, (o, t) => { o.visible = Math.floor(t * 3) % 2 === k; }, 0);
});

/** Hoarding on two legs with a wide changing screen. */
defineProp("stripBoard", (p, { w = 6.4, h = 3.4, base = 2.6, art = ["jackpot", "show", "pyramid"] }) => {
  p.mirror((s) => { p.post(0.13, base + 0.4, { at: [s * w * 0.3, 0, -0.35], color: 0x3a3a44, mat: "metal", seg: 10 }); p.box(0.08, 2.2, 0.08, { at: [s * w * 0.3, 1.4, -0.9], rot: [0.5, 0, 0], color: 0x3a3a44, mat: "metal", bevel: 0 }); });
  ledPanel(p, { w, h, at: [0, base + h / 2, 0], art, hold: 6 }); p.box(w + 0.4, 0.06, 0.7, { at: [0, base - 0.24, 0.3], color: 0x2a2830, mat: "metal", bevel: 0 });
  for (let i = 0; i < 4; i += 1) p.group({ at: [(i / 3 - 0.5) * w * 0.8, base - 0.2, 0.62] }, () => { p.box(0.2, 0.1, 0.14, { color: 0x1a181e, mat: "metal" }); p.halo({ at: [0, 0.1, 0], color: 0xffe0a8, size: 1.2, alpha: 0.4 }); });
});

/** Covered footbridge over the boulevard, `l` long on Z, lit from inside, with people crossing it. */
defineProp("stripBridge", (p, { l = 11, text = "BRIDGE OPEN LATE", y = 3.9, castle = false }) => {
  p.grounding = 0.15; const steel = { color: castle ? ASHLAR : 0xd8d0c4, mat: "satin" }; if (castle) p.flood = uplit;
  p.box(2.2, 0.3, l, { at: [0, y, 0], ...steel, bevel: 0.05 }); p.box(2.4, 0.16, l + 0.3, { at: [0, y + 2.3, 0], ...steel, bevel: 0.05 }); p.box(1.9, 0.04, l - 0.2, { at: [0, y + 2.18, 0], color: 0xffeccc, mat: "glow", boost: 1.3, bevel: 0 });
  p.mirror((s) => {
    p.box(0.03, 1.9, l - 0.1, { at: [s * 1.05, y + 1.15, 0], color: 0x9fd8f0, mat: "glass", bevel: 0 }); p.box(0.07, 0.08, l, { at: [s * 1.08, y + 1.05, 0], color: PAL.gold, mat: "metal", bevel: 0.02 });
    p.box(0.05, 0.07, l + 0.1, { at: [s * 1.13, y - 0.1, 0], color: s > 0 ? 0xff5ad0 : 0x5ae0e8, mat: "glow", boost: 1.8, bevel: 0 });
    const n = Math.round(l / 1.4); for (let i = 0; i <= n; i += 1) p.box(0.09, 2.2, 0.09, { at: [s * 1.07, y + 1.15, (i / n - 0.5) * (l - 0.1)], ...steel, bevel: 0 });
    // Lift and stair towers stand on both pavements.
    p.group({ at: [0, 0, s * (l / 2 + 1)] }, () => { p.block(2.5, y + 2.9, 2, { ...steel, bevel: 0.08 }); p.box(1.4, y + 1.6, 2.04, { at: [0, y / 2 + 1, 0], color: 0xffe2ac, mat: "window", bevel: 0 }); for (let i = 0; i < 5; i += 1) p.box(1.5, 0.08, 2.1, { at: [0, 0.8 + i * 1.1, 0], ...steel, bevel: 0 }); if (castle) for (const turn of [0, HALF, Math.PI, -HALF]) p.group({ rot: [0, turn, 0] }, () => merlons(p, turn % Math.PI ? 2 : 2.5, y + 2.96, turn % Math.PI ? 2.5 : 2, ASHLAR, 0.4)); else p.box(2.8, 0.16, 2.3, { at: [0, y + 2.95, 0], color: PAL.gold, mat: "metal", bevel: 0.05 }); });
    p.group({ at: [s * 1.2, y + 2.05, 0], rot: [0, s * HALF, 0] }, () => { p.box(l * 0.62, 0.62, 0.1, { color: 0x140e1c, mat: "gloss", bevel: 0.03 }); p.picture(l * 0.6, 0.5, { key: `bridge-${text}`, at: [0, 0, 0.06], res: 768, boost: 1.6, draw: lettering([text], { bg: "#140e1c", fg: "#7de8e0", font: FONT_UI }) }); });
  });
  for (let i = 0; i < 5; i += 1) p.move({ at: [(i % 2 ? 0.45 : -0.45), y + 0.16, 0] }, (m) => { const c = [0xb5404e, 0x2f8a7a, 0xd9c9a8, 0x7c4a8a, 0xd58a3a][i]; m.capsule(0.17, 0.42, { at: [0, 0.82, 0], color: c, mat: "fabric", seg: 8 }); m.sphere(0.17, { at: [0, 1.4, 0], color: [0xf2cfae, 0x7a4a30, 0xc98d62][i % 3], seg: 10 }); m.mirror((s) => m.capsule(0.07, 0.4, { at: [s * 0.09, 0.3, 0], color: 0x2a2a38, seg: 6 })); },
    // The walk ends inside the stair towers, so nobody is seen to start it again.
    (o, t) => { const k = ((t * (0.045 + i * 0.007) + i * 0.21) % 1) * 2 - 1; const d = i % 2 ? 1 : -1; o.position.z = d * k * (l / 2 + 0.65); o.position.y = Math.abs(Math.sin(t * 5 + i)) * 0.05; });
});

/** Flagpole with a flag that streams in the wind. */
defineProp("stripFlag", (p, { h = 5.6, c = 0xb3263e, c2 = 0xffd98a }) => {
  p.lathe([[0.001, 0], [0.22, 0], [0.2, 0.16], [0.06, 0.3], [0.045, h], [0.001, h]], { color: 0xd8d4d0, mat: "metal", seg: 12 }); p.sphere(0.1, { at: [0, h + 0.06, 0], color: PAL.goldLight, mat: "metal", seg: 10 });
  const n = 7;
  const strip = (m, i) => { m.box(0.27, 0.98, 0.02, { at: [0.13, 0, 0], color: c, mat: "fabric", bevel: 0 }); for (const y of [0.4, -0.4]) m.box(0.27, 0.12, 0.026, { at: [0.13, y, 0], color: c2, mat: "fabric", bevel: 0 }); if (i === 3) m.cyl(0.24, 0.24, 0.032, { at: [0.13, 0, 0], rot: [HALF, 0, 0], color: c2, mat: "fabric", seg: 20 }); };
  // Each panel hangs from the one before it, so a ripple runs down the cloth.
  const hang = (host, i, at) => host.move(at, (m) => { strip(m, i); if (i < n - 1) hang(m, i + 1, { at: [0.26, 0, 0] }); }, (o, t, k) => { o.rotation.y = Math.sin(t * 3.4 - i * 0.85 + k) * 0.24 * (i ? 1 : 0.6); if (!i) o.rotation.z = -0.06 + Math.sin(t * 1.3 + k) * 0.03; });
  hang(p, 0, { at: [0.05, h - 0.62, 0] });
});

/** Fairy lights on a wire between two points `w` apart, sagging in the middle. */
defineProp("stripFairy", (p, { w = 8, y = 3.7, sag = 0.7, c = 0xffd08a, tones = null }) => {
  p.grounding = 0; p.shadow = false; const n = Math.round(w * 1.5); const at = (k) => [(k - 0.5) * w, y - sag * 4 * k * (1 - k), 0];
  p.tube(steps(0, 1, 10).map(at), 0.012, { color: 0x1a161e, seg: 4, steps: 20 });
  for (let i = 1; i < n; i += 1) { const [x, yy] = at(i / n); const tone = tones ? tones[i % tones.length] : c; p.sphere(0.065, { at: [x, yy - 0.1, 0], color: tone, mat: "glow", boost: 1.05, seg: 7 }); if (i % 2) p.halo({ at: [x, yy - 0.1, 0], color: tone, size: 0.55, alpha: 0.12 }); }
});

/** Rescued neon on a gravel plinth: "martini", "shoe", "arrow" or "lamp". */
defineProp("stripRelic", (p, { kind = "martini" }) => {
  const tube = (pts, color, r = 0.035, more = {}) => p.tube(pts, r, { color, mat: "glow", boost: 1.9, seg: 6, ...more }); const plate = (pts, color) => p.extrude(pts, 0.16, { color, mat: "gloss", bevel: 0.03 });
  p.block(1.7, 0.18, 0.9, { color: 0x4a3a34, mat: "matte", bevel: 0.05 }); p.block(1.5, 0.06, 0.7, { at: [0, 0.17, 0], color: 0xa08a70, mat: "matte", bevel: 0 });
  p.mirror((s) => p.box(0.07, 1.6, 0.07, { at: [s * 0.35, 0.9, -0.2], rot: [-0.08, 0, 0], color: 0x5a3a2a, mat: "satin", bevel: 0.01 }));
  p.group({ at: [0, 1.75, 0] }, () => {
    if (kind === "martini") {
      plate([[-0.85, 0.95], [0.85, 0.95], [0.1, 0.02], [0.1, -0.9], [0.5, -1.05], [0.5, -1.2], [-0.5, -1.2], [-0.5, -1.05], [-0.1, -0.9], [-0.1, 0.02]], 0x1f5a6a);
      tube([[-0.74, 0.86, 0.13], [0.74, 0.86, 0.13], [0, 0, 0.13]], 0x7df0ff, 0.035, { closed: true, tension: 0.02, steps: 60 }); tube([[0, 0, 0.13], [0, -0.98, 0.13]], 0x7df0ff); tube([[-0.42, -1.1, 0.13], [0.42, -1.1, 0.13]], 0x7df0ff);
      p.sphere(0.17, { at: [0.12, 0.52, 0.2], color: 0x8ae05a, mat: "glow", boost: 1.4, seg: 12 }); tube([[-0.24, 0.2, 0.22], [0.62, 1.2, 0.22]], 0xff5a8a, 0.022); p.halo({ at: [0, 0.4, 0.5], color: 0x5ad8ff, size: 3.6, alpha: 0.32, flicker: 0.12 });
    } else if (kind === "shoe") {
      plate([[-0.95, 0.95], [-0.6, 1.05], [-0.1, 0.35], [0.85, -0.55], [1.05, -0.85], [0.95, -1], [0.3, -0.98], [-0.42, -0.1], [-0.72, -1.05], [-0.86, -1.05], [-0.82, 0.1]], 0x7a1440);
      tube([[-0.86, 0.86, 0.13], [-0.62, 0.94, 0.13], [-0.1, 0.24, 0.13], [0.8, -0.6, 0.13], [0.95, -0.9, 0.13], [0.34, -0.9, 0.13], [-0.4, 0, 0.13], [-0.7, -0.92, 0.13], [-0.78, -0.92, 0.13], [-0.74, 0.1, 0.13]], 0xff5ab0, 0.035, { closed: true, tension: 0.2, steps: 90 });
      bulbs(p, steps(0, 1, 9).map((k) => [-0.3 + k * 0.95, 0.28 - k * 0.95, 0.15]), 0.05, 0xfff0b0, 2.2); p.halo({ at: [0, 0, 0.5], color: 0xff5ab0, size: 3.6, alpha: 0.32, flicker: 0.15 });
    } else if (kind === "arrow") {
      plate([[-1, 1.1], [0.35, 1.1], [0.35, 0], [0.8, 0], [0.05, -1], [-0.7, 0], [-0.25, 0], [-0.25, 0.55], [-1, 0.55]], 0xc87a1a);
      p.picture(1.2, 0.42, { key: "relic-motel", at: [-0.34, 0.82, 0.13], res: 192, boost: 1.4, transparent: true, draw: lettering(["MOTEL"], { bg: null, fg: "#fff2c8", font: FONT_UI }) });
      const path = [[-0.05, 0.42], [-0.05, 0.16], [-0.05, -0.1], [-0.05, -0.36], [0.05, -0.62], [-0.45, -0.1], [-0.28, -0.34], [0.55, -0.1], [0.35, -0.36]];
      for (const k of [0, 1, 2]) p.move({}, (m) => bulbs(m, path.filter((_, i) => i % 3 === k).map(([x, y]) => [x, y, 0.16]), 0.06, 0xffd25a, 1.6), (o, t) => { o.visible = Math.floor(t * 5) % 3 !== k; }, 0); p.halo({ at: [0, 0, 0.5], color: 0xffa83a, size: 3.6, alpha: 0.32 });
    } else {
      plate([[-1.15, 0.2], [-0.75, 0.05], [-0.45, -0.45], [-0.25, -0.6], [-0.4, -0.95], [0.4, -0.95], [0.25, -0.6], [0.6, -0.35], [0.85, 0.1], [0.55, 0.35], [0.1, 0.4], [0, 0.65], [-0.1, 0.4], [-0.6, 0.35]], 0x8a5a14);
      tube([[-1, 0.18, 0.13], [-0.66, 0.06, 0.13], [-0.36, -0.44, 0.13], [0.2, -0.52, 0.13], [0.5, -0.3, 0.13], [0.72, 0.1, 0.13], [0.4, 0.27, 0.13], [-0.4, 0.27, 0.13]], 0xffd24a, 0.035, { closed: true, steps: 80 }); p.torus(0.26, 0.035, { at: [0.92, -0.06, 0.1], color: 0xffd24a, mat: "glow", boost: 1.9 });
      p.move({}, (m) => m.tube([[-1.05, 0.3, 0.13], [-1.2, 0.6, 0.13], [-0.8, 0.85, 0.13], [-1, 1.15, 0.13], [-0.55, 1.35, 0.13]], 0.04, { color: 0x8a6aff, mat: "glow", boost: 2, seg: 6 }), (o, t) => { o.scale.y = 1 + Math.sin(t * 2.2) * 0.06; o.visible = t % 6 < 5.7; }, 0); p.halo({ at: [0, 0.2, 0.5], color: 0xffc04a, size: 3.6, alpha: 0.32, flicker: 0.1 });
    }
  });
});

/** Busker's pitch: amp, microphone and an open case with a hopeful amount of money in it. */
defineProp("stripBusker", (p, { sign = "WILL STOP FOR TIPS" }) => {
  p.disc(1.5, { at: [0, 0.015, 0], color: 0x7a2436, mat: "fabric", seg: 36 }); p.torus(1.42, 0.03, { at: [0, 0.02, 0], rot: [HALF, 0, 0], color: PAL.goldLight, mat: "fabric", seg: 40, tubeSeg: 4 });
  p.group({ at: [-0.95, 0, -0.55], rot: [0, 0.4, 0] }, () => { p.block(0.66, 0.6, 0.42, { color: 0x1a181e, mat: "satin", bevel: 0.04 }); p.box(0.56, 0.4, 0.02, { at: [0, 0.26, 0.215], color: 0x4a3a2c, mat: "fabric", bevel: 0 }); p.box(0.56, 0.05, 0.02, { at: [0, 0.52, 0.215], color: PAL.gold, mat: "metal", bevel: 0 }); p.sphere(0.02, { at: [0.22, 0.52, 0.23], color: 0xff3a2a, mat: "glow", boost: 2, seg: 6 }); });
  p.post(0.014, 1.35, { at: [0.12, 0, 0.42], color: 0x2a2830, mat: "metal", seg: 6 }); p.cyl(0.16, 0.18, 0.03, { at: [0.12, 0.02, 0.42], color: 0x2a2830, mat: "metal" }); p.capsule(0.035, 0.09, { at: [0.12, 1.36, 0.38], rot: [HALF - 0.4, 0, 0], color: 0x8a8a94, mat: "metal", seg: 8 });
  p.group({ at: [0.55, 0.02, 1.05], rot: [0, -0.25, 0] }, () => { p.block(1.05, 0.1, 0.42, { color: 0x1a1216, mat: "satin", bevel: 0.04 }); p.box(0.95, 0.02, 0.34, { at: [0, 0.1, 0], color: 0x8a1f3a, mat: "fabric", bevel: 0 }); p.box(1.05, 0.4, 0.05, { at: [0, 0.28, -0.26], rot: [-0.25, 0, 0], color: 0x1a1216, mat: "satin", bevel: 0.02 }); for (let i = 0; i < 6; i += 1) p.box(0.15, 0.012, 0.07, { at: [-0.34 + i * 0.13, 0.115 + (i % 3) * 0.008, (i % 2 ? 0.07 : -0.05)], rot: [0, i * 1.1, 0], color: 0x7aa86a, bevel: 0 }); for (let i = 0; i < 8; i += 1) p.cyl(0.024, 0.024, 0.01, { at: [-0.4 + i * 0.11, 0.12, 0.1 - (i % 3) * 0.08], color: PAL.goldLight, mat: "metal", seg: 8 }); });
  p.group({ at: [-0.55, 0, 1.1], rot: [-0.2, 0.2, 0] }, () => { p.box(0.7, 0.44, 0.03, { at: [0, 0.26, 0], color: 0xb08a5a, mat: "matte", bevel: 0 }); p.picture(0.66, 0.4, { key: `busk-${sign}`, at: [0, 0.26, 0.02], res: 160, lit: true, draw: lettering(sign.split("|"), { bg: "#c09a68", fg: "#2a1a14", font: FONT_UI }) }); });
});

/** Gold-painted box for a living statue. */
defineProp("stripStatueBox", (p, { text = "NOT A STATUE" }) => {
  p.block(0.9, 0.36, 0.9, { color: PAL.gold, mat: "brushed", bevel: 0.05 }); p.box(1, 0.05, 1, { at: [0, 0.36, 0], color: PAL.goldLight, mat: "metal", bevel: 0.02 }); p.picture(0.8, 0.2, { key: `statue-${text}`, at: [0, 0.18, 0.455], res: 160, lit: true, draw: lettering([text], { bg: "#7a4a14", fg: "#ffe9b0" }) });
  p.lathe([[0.001, 0], [0.14, 0], [0.19, 0.2], [0.17, 0.2], [0.12, 0.03], [0.001, 0.03]], { at: [0.62, 0, 0.5], color: 0x2a2430, mat: "satin", seg: 14 }); p.box(0.13, 0.01, 0.06, { at: [0.62, 0.17, 0.5], rot: [0.3, 0.4, 0], color: 0x7aa86a, bevel: 0 }); p.halo({ at: [0, 1.3, 0.8], color: 0xffd98a, size: 2.4, alpha: 0.2 });
});

/** Somebody's shift inside a costume: "slot" machine, "dino", "mummy" or "wizard". They wave at traffic. */
defineProp("stripMascot", (p, { kind = "slot" }) => {
  const legs = (m, c, y = 0.5) => m.mirror((s) => { m.capsule(0.09, y - 0.12, { at: [s * 0.17, y / 2 + 0.03, 0], color: c, mat: "fabric", seg: 8 }); m.sphere(0.13, { at: [s * 0.17, 0.07, 0.06], scale: [0.9, 0.55, 1.4], color: 0xf4efe6, mat: "satin", seg: 10 }); });
  p.move({}, (m) => {
    if (kind === "slot") {
      legs(m, 0x1a1420); m.box(1, 1.25, 0.6, { at: [0, 1.1, 0], color: 0xc8281e, mat: "gloss", bevel: 0.12, seg: 3 }); m.box(1.08, 0.1, 0.66, { at: [0, 0.66, 0], color: PAL.gold, mat: "metal" }); m.cyl(0.5, 0.5, 0.56, { at: [0, 1.7, 0], rot: [HALF, 0, 0], color: 0xc8281e, mat: "gloss", seg: 24 }); m.torus(0.46, 0.04, { at: [0, 1.7, 0.29], color: 0xffd98a, mat: "glow", boost: 1.6, arc: Math.PI });
      m.picture(0.8, 0.4, { key: "mascot-reels", at: [0, 1.22, 0.31], res: 192, boost: 0.7, draw: (ctx, w, h) => { ctx.fillStyle = "#fffaf0"; ctx.fillRect(0, 0, w, h); ctx.fillStyle = "#c81e2a"; ctx.font = `${h * 0.8}px ${FONT_DISPLAY}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; [0.18, 0.5, 0.82].forEach((x, i) => ctx.fillText(i === 1 ? "♣" : "7", w * x, h * 0.56)); ctx.fillStyle = "#2a1420"; ctx.fillRect(w * 0.33, 0, 4, h); ctx.fillRect(w * 0.66, 0, 4, h); } });
      m.sphere(0.17, { at: [0, 1.74, 0.24], color: 0xf2cfae, seg: 14 }); m.mirror((s) => m.sphere(0.022, { at: [s * 0.06, 1.77, 0.4], color: 0x14100f, seg: 6 })); m.torus(0.05, 0.01, { at: [0, 1.7, 0.39], rot: [0, 0, Math.PI], arc: Math.PI, color: 0x7e3630, seg: 10 }); m.capsule(0.06, 0.4, { at: [-0.62, 1.1, 0.05], rot: [0, 0, -0.35], color: 0xf4efe6, seg: 8 });
    } else if (kind === "dino") {
      const g = { color: 0x6aa84a, mat: "fabric" }; legs(m, 0x4a7a34, 0.42); m.sphere(0.52, { at: [0, 1, -0.05], scale: [1, 1.25, 1], ...g }); m.sphere(0.42, { at: [0, 1, 0.16], scale: [0.86, 1.2, 0.86], color: 0xd8dca0, mat: "fabric" });
      m.capsule(0.27, 0.5, { at: [0, 1.75, 0.12], rot: [0.25, 0, 0], ...g }); m.box(0.5, 0.36, 0.78, { at: [0, 2.16, 0.42], ...g, bevel: 0.16, seg: 3 }); m.box(0.4, 0.12, 0.6, { at: [0, 1.93, 0.44], rot: [0.2, 0, 0], color: 0xd8645a, bevel: 0.05 }); for (let i = 0; i < 6; i += 1) m.cone(0.035, 0.09, { at: [-0.18 + i * 0.07, 2, 0.78], rot: [Math.PI, 0, 0], color: 0xffffff, seg: 5 });
      m.mirror((s) => { m.sphere(0.07, { at: [s * 0.2, 2.34, 0.42], color: 0xffffff, mat: "gloss", seg: 10 }); m.sphere(0.035, { at: [s * 0.22, 2.35, 0.48], color: 0x14100f, seg: 6 }); m.capsule(0.05, 0.16, { at: [s * 0.3, 1.36, 0.5], rot: [1.2, 0, 0], ...g, seg: 8 }); }); m.tube([[0, 0.8, -0.4], [0, 0.55, -0.9], [0, 0.6, -1.3]], 0.17, { ...g, seg: 10 }); m.cone(0.17, 0.5, { at: [0, 0.72, -1.5], rot: [-1.2, 0, 0], ...g }); m.box(0.24, 0.1, 0.02, { at: [0, 1.72, 0.4], color: 0x2a3a24, bevel: 0 });
    } else if (kind === "mummy") {
      const w = { color: 0xe6dcc0, mat: "fabric" }; legs(m, 0xe6dcc0, 0.6); m.capsule(0.3, 0.5, { at: [0, 1.06, 0], ...w, seg: 14 }); m.sphere(0.27, { at: [0, 1.76, 0], ...w, seg: 16 });
      for (let i = 0; i < 9; i += 1) m.torus(i < 5 ? 0.3 : 0.26 - Math.abs(i - 6.6) * 0.03, 0.028, { at: [0, i < 5 ? 0.72 + i * 0.16 : 1.58 + (i - 5) * 0.12, 0], rot: [HALF + (i % 2 ? 0.16 : -0.12), (i % 3) * 0.1, 0], color: i % 2 ? 0xd2c49c : 0xf2ead2, mat: "fabric", seg: 20, tubeSeg: 5 });
      m.box(0.36, 0.09, 0.08, { at: [0, 1.8, 0.23], color: 0x1c1622, bevel: 0.02 }); m.mirror((s) => m.sphere(0.038, { at: [s * 0.08, 1.8, 0.275], color: 0x9affc0, mat: "glow", boost: 1.8, seg: 8 })); m.tube([[-0.3, 1.2, 0.1], [-0.5, 1.12, 0.3], [-0.46, 1.2, 0.56]], 0.07, w); m.box(0.24, 0.32, 0.03, { at: [-0.46, 1.32, 0.62], color: 0xffd35a, bevel: 0 }); m.tube([[0.2, 0.7, -0.24], [0.3, 0.4, -0.5], [0.2, 0.1, -0.9]], 0.03, w);
    } else {
      m.cone(0.52, 1.5, { at: [0, 0.77, 0], color: 0x3a2a8a, mat: "fabric", seg: 18 }); for (let i = 0; i < 9; i += 1) m.sphere(0.04, { at: [Math.sin(i * 2.4) * (0.5 - i * 0.035), 0.14 + i * 0.12, Math.cos(i * 2.4) * (0.5 - i * 0.035)], color: PAL.goldLight, mat: "metal", seg: 6 }); m.sphere(0.24, { at: [0, 1.52, 0], color: 0xf2cfae, seg: 16 }); m.cone(0.24, 0.72, { at: [0, 1.18, 0.16], rot: [Math.PI, 0, 0], color: 0xf4f0ea, mat: "fabric", seg: 12 });
      m.mirror((s) => { m.sphere(0.03, { at: [s * 0.08, 1.58, 0.22], color: 0x14100f, seg: 6 }); m.capsule(0.03, 0.1, { at: [s * 0.08, 1.66, 0.22], rot: [0, 0, HALF + s * 0.2], color: 0xf4f0ea, seg: 6 }); }); m.sphere(0.05, { at: [0, 1.52, 0.26], color: 0xe8a888, seg: 8 }); m.cyl(0.42, 0.44, 0.04, { at: [0, 1.72, 0], color: 0x3a2a8a, mat: "fabric", seg: 22 }); m.cone(0.26, 0.86, { at: [0, 2.14, -0.04], rot: [-0.1, 0, 0.08], color: 0x3a2a8a, mat: "fabric", seg: 16 }); m.torus(0.26, 0.03, { at: [0, 1.77, 0], rot: [HALF, 0, 0], color: PAL.goldLight, mat: "metal", seg: 20 });
      m.post(0.03, 1.9, { at: [-0.6, 0, 0.12], color: 0x7a5230, seg: 7 }); m.sphere(0.13, { at: [-0.6, 1.98, 0.12], color: 0x9ae8ff, mat: "glow", boost: 1.6, seg: 12 }); m.halo({ at: [-0.6, 1.98, 0.2], color: 0x8ad8ff, size: 1.8, alpha: 0.45, flicker: 0.2 }); m.capsule(0.075, 0.36, { at: [-0.42, 1.2, 0.08], rot: [0, 0, 1], color: 0x3a2a8a, mat: "fabric", seg: 8 });
    }
    m.move({ at: [{ dino: 0.4, mummy: 0.3, wizard: 0.24 }[kind] ?? 0.52, kind === "wizard" ? 1.2 : 1.45, 0] }, (a) => { a.capsule(0.055, 0.36, { at: [0.1, 0.22, 0], rot: [0, 0, -0.4], color: { dino: 0x6aa84a, mummy: 0xe6dcc0, wizard: 0x3a2a8a }[kind] ?? 0xf4efe6, seg: 8 }); a.sphere(0.09, { at: [0.2, 0.46, 0], color: 0xffffff, seg: 8 }); }, (o, t, i) => { o.rotation.z = Math.sin(t * 5.4 + i) * 0.5; });
  }, (o, t, i) => { const b = t * 3 + i * 2; o.rotation.z = Math.sin(b) * 0.07; o.position.y = Math.abs(Math.sin(b)) * 0.06; o.rotation.y = Math.sin(t * 0.5 + i) * 0.4; });
}, { solid: [1, 0.8] });

/** Terrazzo stars let into the pavement, `names` from left to right. */
defineProp("stripStars", (p, { names = ["LUCKY LOU", "THE BUFFET", "ROW F"] }) => {
  p.grounding = 0; p.shadow = false; const u = 1.35;
  p.picture(names.length * u, u, { key: `stars-${names.join("-")}`, at: [0, 0.022, 0], rot: [-HALF, 0, 0], res: names.length * 230, lit: true, transparent: true, finish: { roughness: 0.25, metalness: 0.1 }, draw: (ctx, w, h) => names.forEach((name, i) => {
    ctx.save(); ctx.translate((i + 0.5) * h, h / 2); ctx.fillStyle = "#1c1622"; ctx.fillRect(-h * 0.47, -h * 0.47, h * 0.94, h * 0.94); ctx.strokeStyle = "#c9953c"; ctx.lineWidth = h * 0.018; ctx.strokeRect(-h * 0.45, -h * 0.45, h * 0.9, h * 0.9);
    ctx.beginPath(); for (let k = 0; k < 10; k += 1) { const a = -HALF + (k / 10) * Math.PI * 2; const r = h * (k % 2 ? 0.18 : 0.42); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fillStyle = "#e0607a"; ctx.fill(); ctx.strokeStyle = "#ffd98a"; ctx.lineWidth = h * 0.014; ctx.stroke();
    ctx.fillStyle = "#fff0c8"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `800 ${h * 0.082}px ${FONT_UI}`; ctx.fillText(name, 0, 0, h * 0.42); ctx.restore();
  }) });
});

/** The camel everybody asks about: saddled, blinking, chewing, valet ticket round its neck. Faces +Z. */
defineProp("stripCamel", (p, { ticket = true }) => {
  const c = { color: 0xcf9f62, mat: "fabric" }; const d = { color: 0xa87a44, mat: "fabric" };
  p.sphere(0.62, { at: [0, 1.5, -0.1], scale: [0.72, 0.72, 1.35], ...c }); p.sphere(0.42, { at: [0, 1.98, -0.16], scale: [0.72, 0.95, 0.85], ...c });
  for (const [x, z] of [[-0.24, 0.52], [0.24, 0.52], [-0.24, -0.66], [0.24, -0.66]]) { p.cyl(0.13, 0.075, 0.62, { at: [x, 1, z], ...c, seg: 10 }); p.sphere(0.09, { at: [x, 0.7, z], ...d, seg: 8 }); p.cyl(0.07, 0.06, 0.6, { at: [x, 0.38, z], ...c, seg: 10 }); p.sphere(0.12, { at: [x, 0.06, z + 0.04], scale: [1, 0.55, 1.25], ...d, seg: 10 }); }
  p.tube([[0, 1.45, -0.9], [0, 1.2, -1.04], [0, 0.95, -1]], 0.035, { ...d }); p.sphere(0.07, { at: [0, 0.92, -1], scale: [1, 1.6, 1], ...d, seg: 8 });
  // Saddle blanket with tassels.
  p.sphere(0.65, { at: [0, 1.56, -0.12], scale: [0.74, 0.72, 0.8], color: 0xb3263e, mat: "fabric", to: 1.62 }); p.mirror((s) => { p.box(0.05, 0.56, 0.86, { at: [s * 0.47, 1.36, -0.12], rot: [0, 0, s * 0.06], color: 0xb3263e, mat: "fabric", bevel: 0.02 }); for (let i = 0; i < 5; i += 1) { p.box(0.056, 0.12, 0.12, { at: [s * 0.476, 1.4, -0.46 + i * 0.17], rot: [HALF / 2, 0, 0], color: [0xffd35a, 0x2fb6b4][i % 2], mat: "fabric", bevel: 0 }); p.cone(0.045, 0.16, { at: [s * 0.49, 1.02, -0.46 + i * 0.17], color: 0xffd35a, mat: "fabric", seg: 6 }); } });
  p.torus(0.27, 0.06, { at: [0, 2.18, -0.16], rot: [HALF, 0, 0], scale: [1, 1.3, 1], color: 0x5a3820, mat: "gloss", seg: 20 });
  p.move({ at: [0, 1.5, 0.62] }, (m) => {
    m.tube([[0, 0, -0.1], [0, -0.08, 0.28], [0, 0.35, 0.52], [0, 0.85, 0.5]], 0.17, { ...c, seg: 10 }); m.sphere(0.2, { at: [0, 0.96, 0.58], scale: [0.85, 0.9, 1.1], ...c, seg: 14 }); m.capsule(0.13, 0.22, { at: [0, 0.88, 0.82], rot: [HALF + 0.15, 0, 0], ...c, seg: 12 }); m.sphere(0.13, { at: [0, 1.12, 0.5], scale: [1, 0.7, 1], ...d, seg: 8 });
    m.mirror((s) => { m.sphere(0.036, { at: [s * 0.15, 1.02, 0.7], color: 0x14100f, mat: "gloss", seg: 8 }); m.box(0.07, 0.03, 0.09, { at: [s * 0.15, 1.05, 0.7], color: 0xa87a44, bevel: 0.01 }); m.cone(0.05, 0.13, { at: [s * 0.15, 1.16, 0.5], rot: [0, 0, -s * 0.6], ...c, seg: 6 }); m.tube([[s * 0.14, 0.9, 0.86], [s * 0.17, 0.98, 0.6], [s * 0.1, 0.8, 0.48]], 0.016, { color: 0xb3263e }); }); m.torus(0.145, 0.02, { at: [0, 0.89, 0.84], rot: [0.15, 0, 0], color: 0xb3263e, seg: 16 }); m.sphere(0.05, { at: [0, 0.68, 0.7], color: PAL.goldLight, mat: "metal", seg: 8 });
    if (ticket) m.group({ at: [0, 0.3, 0.72], rot: [-0.3, 0, 0] }, () => { m.box(0.34, 0.24, 0.015, { color: 0xffe27a, bevel: 0 }); m.picture(0.32, 0.22, { key: "camel-ticket", at: [0, 0, 0.01], res: 96, lit: true, draw: lettering(["VALET", "No. 1"], { bg: "#ffe27a", fg: "#5a1226", font: FONT_UI }) }); });
    m.move({ at: [0, 0.82, 0.86] }, (j) => j.box(0.19, 0.07, 0.24, { ...d, bevel: 0.03 }), (o, t) => { o.position.x = Math.sin(t * 2.6) * 0.035; o.position.y = -Math.abs(Math.sin(t * 2.6)) * 0.025; });
  }, (o, t) => { o.rotation.y = Math.sin(t * 0.34) * 0.45; o.rotation.x = Math.sin(t * 0.5) * 0.05; });
}, { solid: [1.2, 2.4] });

/** Nobody lights a firework until the towers have most of their windows on. */
const DARK = 0.6;
/** Fireworks over the rooftops after dark: shells open, hang and fade in turn. Place it far behind the room. */
defineProp("stripFireworks", (p, { n = 4, spread = 22, h = 17 }) => {
  p.grounding = 0; p.shadow = false; const tones = [0xffd06a, 0xff5a9a, 0x6ad8ff, 0xa88aff, 0x7aff9a];
  for (let i = 0; i < n; i += 1) for (const [stage, size, alpha] of [[0, 0.22, 0.9], [1, 0.16, 0.55]]) p.move({ at: [((i + 0.5) / n - 0.5) * spread, h + ((i * 7) % 5) * 0.9, 0] }, (m) => {
    for (let k = 0; k < 64; k += 1) { const y = 1 - (2 * (k + 0.5)) / 64; const r = Math.sqrt(1 - y * y); const a = k * 2.4; const far = 0.82 + m.rand() * 0.3; m.halo({ at: [Math.cos(a) * r * far, y * far, Math.sin(a) * r * far], color: k % 4 ? tones[i % 5] : 0xffffff, size, alpha, flicker: 0.5 }); }
    if (!stage) m.halo({ at: [0, 0, 0], color: tones[i % 5], size: 12, alpha: 0.1 });
  }, (o, t) => { const k = ((t * 0.31 + i * 0.37) % 1.4) * 2.2; const on = SHARED.uWindows.value > DARK && (stage ? k >= 0.75 && k < 1.5 : k < 0.75); o.visible = on; if (on) { const open = 1 - (1 - Math.min(1, k / 1.5)) ** 3; o.scale.setScalar(0.3 + open * 4.4); o.position.y = -k * k * 0.9; } }, 2);
});

// ─── Skyline ───────────────────────────────────────────────────────────────

const PARODY = {
  oasis: { name: "THE OASIS", w: 9, h: 9, c: 0x8fc4c0, glass: 0x5fb0ac, sign: 0x7de8e0 },
  dune: { name: "LUCKY DUNE", w: 7, h: 11, c: 0xd99a70, glass: 0xc0683e, sign: 0xffc24a },
  neon: { name: "NEON PALMS", w: 6, h: 8, c: 0xb48ac8, glass: 0x8a52a8, sign: 0xff6ad0 },
  royal: { name: "ROYALE", w: 8, h: 7, c: 0xe4dcd0, glass: 0x8c9cc0, sign: 0xffe0a0 },
};
/** Neighbouring hotel tower, front on +Z. Parody names only. */
defineProp("stripHotel", (p, { kind = "oasis" }) => {
  const k = PARODY[kind]; const frame = { color: k.c, mat: "facade", style: "plain", bevel: 0 };
  p.block(k.w, k.h, 4, { at: [0, 0, -2.02], color: k.glass, mat: "facade", style: "glass", bay: 0.33, storey: 0.38, bevel: 0 });
  p.mirror((s) => { for (const z of [-0.02, -4.02]) p.block(0.5, k.h + 0.1, 0.24, { at: [s * (k.w / 2 - 0.2), 0, z], ...frame }); });
  for (let i = 1; i < 4; i += 1) p.block(0.16, k.h, 0.16, { at: [(i / 4 - 0.5) * k.w, 0, 0.02], ...frame });
  for (const y of [k.h * 0.36, k.h * 0.7]) p.box(k.w + 0.1, 0.16, 4.16, { at: [0, y, -2.02], ...frame });
  p.block(k.w + 1.2, 1.3, 1.4, { at: [0, 0, 0.6], color: k.c, mat: "facade", style: "ribbon", storey: 0.62, bevel: 0 });
  p.box(k.w + 1.3, 0.1, 1.5, { at: [0, 1.32, 0.6], color: k.sign, mat: "glow", boost: 1.4, bevel: 0 });
  p.box(k.w + 0.3, 0.26, 4.3, { at: [0, k.h, -2], color: PAL.gold, mat: "metal", bevel: 0.05 });
  p.picture(k.w * 0.8, k.w * 0.17, { key: `hotelname-${kind}`, at: [0, k.h + 0.8, 0], res: 512, boost: 1.6, transparent: true, draw: lettering([k.name], { bg: null, fg: css(k.sign) }) });
  p.halo({ at: [0, k.h + 0.7, 0.4], color: k.sign, size: 5, alpha: 0.24 });
});

/** Stucco, sandstone, brick and tinted glass: [wall, window style]. */
const TOWERS = [
  [0xe2cfae, "punched"], [0x7fa9bc, "glass"], [0xc98f6c, "punched"], [0xeae2d4, "ribbon"], [0xb98a4a, "glass"], [0xd8b08a, "ribbon"],
  [0x6f9a94, "glass"], [0xb87a68, "punched"], [0xcfc6bc, "ribbon"], [0x8f86a8, "glass"], [0xdcc4a4, "punched"],
];
const CROWNS = [0xff6ad0, 0xffc24a, 0x5ae0e8, 0xff5a4a];

/** One tower of the far Strip on its podium. `n(k)` gives it its own numbers. */
function farTower(p, n, x, z, h) {
  const [c, style] = TOWERS[Math.floor(n(1) * TOWERS.length)];
  const w = 2.4 + n(2) * 3.4; const d = 2.2 + n(3) * 1.4;
  const wall = { color: c, mat: "facade", style, bay: 0.34 + n(4) * 0.14, storey: 0.34 + n(5) * 0.1, lit: 0.3 + n(6) * 0.25, bevel: 0 };
  const plain = { ...wall, style: "plain" };
  const neon = { color: CROWNS[Math.floor(n(7) * 4)], mat: "glow", boost: 1.2, bevel: 0 };
  const kind = n(8);
  p.group({ at: [x, 0, z], rot: [0, (n(9) - 0.5) * 0.7, 0] }, () => {
    p.block(w + 1.6, 0.9 + n(10) * 0.6, d + 1.2, { ...wall, style: "ribbon", storey: 0.5 });
    if (kind < 0.3) {
      p.block(w, h, d, wall); p.block(w + 0.14, 0.22, d + 0.14, { at: [0, h, 0], ...plain }); p.block(w * 0.4, 0.7, d * 0.5, { at: [w * 0.12, h + 0.2, 0], ...plain });
    } else if (kind < 0.5) {
      p.block(w, h * 0.62, d, wall); p.block(w * 0.72, h * 0.86, d * 0.84, wall); p.block(w * 0.44, h, d * 0.64, wall);
      p.post(0.05, h * 0.16, { at: [0, h, 0], ...plain, seg: 5 });
    } else if (kind < 0.68) {
      p.mirror((s) => p.group({ at: [s * w * 0.42, 0, 0], rot: [0, -s * 0.42, 0] }, () => p.block(w * 0.86, h, d * 0.7, wall)));
      p.block(w * 0.3, h + 0.6, d, { ...plain });
    } else if (kind < 0.84) {
      p.cyl(w * 0.42, w * 0.42, h, { at: [0, h / 2, 0], ...wall, style: "ribbon", seg: 14 }); p.cyl(w * 0.47, w * 0.47, 0.26, { at: [0, h, 0], ...plain, seg: 14 });
      p.cyl(w * 0.16, w * 0.3, 0.6, { at: [0, h + 0.4, 0], ...plain, seg: 10 });
    } else {
      p.block(w * 0.8, h * 0.86, w * 0.8, wall); p.cyl(0.02, w * 0.62, h * 0.2, { at: [0, h * 0.96, 0], rot: [0, Math.PI / 4, 0], ...plain, color: 0x6f8f8a, seg: 4 });
    }
    if (n(11) > 0.55 && kind < 0.3) p.box(w + 0.1, 0.1, d + 0.1, { at: [0, h - 0.24, 0], ...neon });
  });
}

/** The big wheel and the needle: two shapes nobody mistakes for an office block. */
function landmarks(p, wheel = true) {
  const steel = { color: 0xe8e2da, mat: "facade", style: "plain" };
  if (wheel) p.group({ at: [-15, 6.4, -9] }, () => {
    p.torus(5.4, 0.13, { ...steel, seg: 44, tubeSeg: 5 }); p.torus(4.9, 0.05, { ...steel, seg: 36, tubeSeg: 4 });
    for (let i = 0; i < 20; i += 1) {
      const a = (i / 20) * Math.PI * 2; const x = Math.cos(a); const y = Math.sin(a);
      p.tube([[0, 0, 0], [x * 5.3, y * 5.3, 0]], 0.025, { ...steel, steps: 1, seg: 3 });
      p.sphere(0.27, { at: [x * 5.75, y * 5.75, 0], color: 0xbfe6ff, mat: "window", seg: 8 });
    }
    p.mirror((s) => p.tube([[0, 0, 0.3], [s * 3, -6.4, 0.9]], 0.16, { ...steel, steps: 1, seg: 6 }));
  });
  p.group({ at: [29, 0, -20], scale: 0.6 }, () => {
    p.lathe([[1.5, 0], [0.62, 4], [0.42, 12], [0.55, 17], [0.001, 17]], { ...steel, seg: 12 });
    p.cyl(2.1, 0.7, 1.5, { at: [0, 17.6, 0], ...steel, seg: 18 }); p.cyl(1.9, 2.1, 0.7, { at: [0, 18.6, 0], color: 0xffe0a8, mat: "window", seg: 18 }); p.cyl(0.5, 1.9, 0.8, { at: [0, 19.3, 0], ...steel, seg: 18 });
    p.post(0.12, 5, { at: [0, 19.6, 0], ...steel, rTop: 0.02, seg: 6 }); p.sphere(0.2, { at: [0, 24.6, 0], color: 0xff5a4a, mat: "glow", boost: 2, seg: 6 });
  });
}

/** Bare desert ranges behind the city, faceted so the sun picks out their gullies. */
function mountains(p, w, d, z, height, seed, color) {
  const geo = new PlaneGeometry(w, d, 110, 12); const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i); const v = pos.getY(i) / d + 0.5;
    const ridge = 0.35 + 0.65 * fbm(x * 0.028 + 9, seed, { octaves: 3, seed });
    const y = Math.sin(Math.min(1, v * 1.35) * HALF) * ridge + (fbm(x * 0.16, v * 5, { octaves: 3, seed: seed + 5 }) - 0.5) * 0.34 * Math.min(1, v * 4);
    pos.setXYZ(i, x + (hash2(i, seed) - 0.5) * 1.6, Math.max(0, y) * height - 0.4, z - v * d);
  }
  p.add(geo, { color, grad: 0xa8857c, mat: "facade", style: "plain" });
}

/** The rest of the Strip, far to the north, with the desert ranges behind it. `wheel: false` where another big wheel stands in front; `wide` runs the town on past both ends for the low garden walls of the pools. */
defineProp("stripSkyline", (p, { wheel = true, wide = false }) => {
  p.grounding = 0; p.shadow = false;
  for (const [row, count, z, span, low, high] of [[0, 18, 0, 104, 4, 7.5], [1, 20, -15, 132, 5.5, 11.5], [2, 23, -38, 190, 8, 16]]) {
    for (let i = 0; i < count; i += 1) {
      const n = (k) => hash2(i * 3 + row, k, 31 + row);
      farTower(p, n, ((i + 0.5) / count - 0.5) * span + (n(12) - 0.5) * 2.4, z - n(13) * 6, low + n(14) ** 1.5 * (high - low));
    }
  }
  if (wide) for (let i = 0; i < 16; i += 1) { const n = (k) => hash2(i * 3, k, 47); farTower(p, n, (i % 2 ? 1 : -1) * (53 + (i >> 1) * 6 + n(12) * 2), -n(13) * 5, 3.6 + n(14) * 3); }
  landmarks(p, wheel);
  mountains(p, 330, 34, -66, 16, 3, 0xa07a5e);
  mountains(p, 380, 30, -96, 26, 8, 0x8a6a62);
});

/** Low-rise blocks with neon rooflines and street trees that fill the ground before the skyline. */
defineProp("stripMidtown", (p, { w = 64, n = 20 }) => {
  p.grounding = 0; p.shadow = false;
  for (let i = 0; i < n; i += 1) {
    const x = ((i + 0.5) / n - 0.5) * w + (p.rand() - 0.5) * 1.4; const z = (p.rand() - 0.5) * 7; const h = 0.9 + p.rand() * 1.9; const bw = 2 + p.rand() * 1.8;
    const neon = CROWNS[i % 4]; const c = [0xd8b48c, 0xb98068, 0xe4d6bc, 0x9fb0a4, 0xc89a86][i % 5];
    p.block(bw, h, 2.2, { at: [x, 0, z], color: c, mat: "facade", style: "punched", bay: 0.5, storey: 0.55, lit: 0.6, bevel: 0 });
    p.box(bw + 0.08, 0.07, 2.28, { at: [x, h - 0.12, z], color: neon, mat: "glow", boost: 1.3, bevel: 0 });
    p.box(bw + 0.2, 0.16, 2.4, { at: [x, h, z], color: 0xcabfae, mat: "matte", bevel: 0 }); p.block(0.7, 0.3, 0.7, { at: [x + bw * 0.2, h, z - 0.4], color: 0xa8a29a, mat: "matte", bevel: 0 });
    if (i % 3 === 0) { p.block(0.1, 0.9, 0.1, { at: [x, h, z + 0.6], color: 0x2a2430, bevel: 0 }); p.box(1.1, 0.5, 0.1, { at: [x, h + 1.1, z + 0.6], color: neon, mat: "glow", boost: 1.15, bevel: 0 }); }
  }
  // The back street: asphalt, a verge of trees and whatever is parked there.
  p.box(w * 1.8, 0.02, 2.4, { at: [0, -0.03, 6.2], color: ASPHALT, mat: "satin", bevel: 0 }); p.box(w * 1.8, 0.02, 0.07, { at: [0, -0.015, 6.2], color: 0xffd27a, mat: "matte", bevel: 0 });
  p.box(w * 1.8, 0.06, 1.1, { at: [0, -0.02, 8.1], color: 0x5f8a48, mat: "matte", bevel: 0 });
  for (let i = 0; i < 30; i += 1) {
    const x = (i / 29 - 0.5) * w * 1.5 + (p.rand() - 0.5) * 0.9; const s = 0.8 + p.rand() * 0.45;
    p.post(0.07, 0.8 * s, { at: [x, 0, 8.1], color: 0x785839, mat: "matte", seg: 5 }); p.blobby(0.52 * s, { at: [x, 1.05 * s, 8.1], scale: [1, 0.9, 1], color: PAL.leafDark, grad: PAL.leafLight, mat: "leaf" });
    if (i % 2) { const c = [0xd8d4d0, 0xb3263e, 0x2f5ea8, 0x3a3a44, 0xe2ac4a][i % 5]; p.block(1.7, 0.4, 0.78, { at: [x, 0.12, 5.4], color: c, mat: "gloss", bevel: 0.1 }); p.block(0.95, 0.32, 0.68, { at: [x - 0.08, 0.5, 5.4], color: 0x1a2230, mat: "gloss", bevel: 0.1 }); }
  }
});

/** Resort lawn beyond the plan: mown turf in a stone kerb, with a path, shrubs and flowers. */
defineProp("stripLawn", (p, { w = 14, d = 5 }) => {
  p.grounding = 0; p.shadow = false;
  p.box(w + 0.3, 0.1, d + 0.3, { at: [0, -0.03, 0], color: STONE, mat: "matte", bevel: 0 });
  for (let i = 0; i < Math.round(w); i += 1) p.box(w / Math.round(w), 0.06, d, { at: [((i + 0.5) / Math.round(w) - 0.5) * w, 0.02, 0], color: i % 2 ? 0x5f8f48 : 0x568442, mat: "matte", bevel: 0 });
  p.box(w, 0.02, 0.9, { at: [0, 0.06, d * 0.12], color: 0xd8c4a0, mat: "matte", bevel: 0 });
  for (let i = 0; i < Math.round(w * 0.9); i += 1) p.blobby(0.24 + p.rand() * 0.24, { at: [(p.rand() - 0.5) * (w - 1), 0.16, (p.rand() < 0.5 ? -1 : 1) * d * (0.3 + p.rand() * 0.14)], color: PAL.leafDark, grad: PAL.leaf, mat: "leaf", rough: 0.3 });
  blossoms(p, Math.round(w * 5), w - 1, 0.5, 0.1);
});

/** Elevated tram: piers, beam and a train that glides across. Runs along X. */
defineProp("monorail", (p, { span = 74, y = 2.7, speed = 3.2 }) => {
  for (let x = -span / 2 + 4; x < span / 2; x += 6.5) {
    p.block(0.5, y - 0.1, 0.5, { at: [x, 0, 0], color: 0xb7a68c, mat: "satin", bevel: 0.1 });
    p.block(1.3, 0.24, 0.8, { at: [x, y - 0.34, 0], color: 0xc8b89c, mat: "satin", bevel: 0.08 });
  }
  p.box(span, 0.3, 0.56, { at: [0, y, 0], color: 0xb7a68c, mat: "satin", bevel: 0.05 });
  p.box(span, 0.04, 0.03, { at: [0, y + 0.06, 0.3], color: 0x5ae0e8, mat: "glow", boost: 1.6, bevel: 0 });
  p.move({ at: [0, y + 0.18, 0] }, (m) => {
    for (let i = 0; i < 3; i += 1) m.group({ at: [(i - 1) * 3.1, 0, 0] }, () => {
      const nose = i !== 1; const s = i ? 1 : -1;
      m.box(2.9, 0.95, 0.95, { at: [0, 0.5, 0], color: 0xf2ead8, mat: "gloss", bevel: 0.22, seg: 4 });
      if (nose) m.sphere(0.46, { at: [s * 1.35, 0.44, 0], scale: [1, 0.95, 1], color: 0xf2ead8, mat: "gloss", seg: 16 });
      m.box(2.5, 0.34, 0.97, { at: [0, 0.62, 0], color: 0xffe2a4, mat: "glow", boost: 1.15, bevel: 0.03 });
      for (let k = 0; k < 6; k += 1) m.box(0.06, 0.36, 0.99, { at: [-1.25 + k * 0.5, 0.62, 0], color: 0x5a2a4a, bevel: 0 });
      m.box(2.86, 0.1, 0.98, { at: [0, 0.24, 0], color: PAL.gold, mat: "metal", bevel: 0.02 });
      if (nose) m.sphere(0.07, { at: [s * 1.76, 0.36, 0.2], color: 0xfff4d8, mat: "glow", boost: 2, seg: 8 });
    });
  }, (o, t) => { const u = (t * speed + 46) % (span + 40); o.position.x = u - (span + 40) / 2; });
});

// ─── Mandalay Bay ──────────────────────────────────────────────────────────

/** Amber glass behind a cast grille of rings and lozenges: the band of light over the resort's stone base. */
const AMBER_GRILLE = (ctx, w, h) => {
  ctx.clearRect(0, 0, w, h); const n = Math.max(1, Math.round(w / h)); const u = w / n; ctx.strokeStyle = "rgba(38,22,10,0.96)";
  for (let i = 0; i < n; i += 1) { const x = (i + 0.5) * u; const y = h / 2; ctx.lineWidth = h * 0.06; ctx.strokeRect(i * u, 0, u, h); ctx.beginPath(); ctx.arc(x, y, h * 0.36, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, h * 0.04); ctx.lineTo(x + u * 0.44, y); ctx.lineTo(x, h * 0.96); ctx.lineTo(x - u * 0.44, y); ctx.closePath(); ctx.stroke(); ctx.lineWidth = h * 0.035; for (const [a, b] of [[1, 0], [0, 1]]) { ctx.beginPath(); ctx.moveTo(x - a * u / 2, y - b * h / 2); ctx.lineTo(x + a * u / 2, y + b * h / 2); ctx.stroke(); } }
};
function amberBand(p, w, h, at) {
  p.group({ at }, () => { p.box(w, h, 0.06, { color: 0xff9a1e, grad: 0xffd05a, mat: "window", boost: 1.25, bevel: 0 }); p.picture(w, h, { key: "amber-grille", at: [0, 0, 0.035], res: Math.round(w * 110), lit: true, transparent: true, draw: AMBER_GRILLE }); p.halo({ at: [0, 0, 0.3], color: 0xffa838, size: Math.min(4, w), alpha: 0.2, night: true }); });
}
/** Slim pale pier with a stepped foot and one fine line of light up its face. */
function lightPier(p, x, z, y0, y1) { const c = { color: 0xc6bdae, mat: "satin", bevel: 0 }; const { flood } = p; p.flood = () => 0.3; p.block(0.3, y1 - y0, 0.26, { at: [x, y0, z], ...c }); p.block(0.38, 0.3, 0.34, { at: [x, y0, z], ...c }); p.block(0.2, 0.34, 0.2, { at: [x, y1, z], ...c }); p.box(0.045, y1 - y0 + 0.1, 0.03, { at: [x, (y0 + y1) / 2 + 0.2, z + 0.14], color: 0xfff0dc, mat: "window", boost: 1.7, bevel: 0 }); p.flood = flood; }

/** The resort's own entrance, 10 wide: gold doors on z = 0 in a cream stone base, an amber band, and a canopy of dark mirror glass out to z = 2 on pale piers. */
defineProp("porteCochere", (p) => {
  const stone = { color: 0xe6d8bb, mat: "satin", bevel: 0.03 }; const glassy = { color: 0x0b0d13, mat: "lacquer", bevel: 0.02 };
  p.flood = (x, y, z, nx, ny) => (ny > 0.6 ? 0.06 : 0.62 * Math.exp(-Math.max(0, y) * 0.55) + 0.08);
  p.block(10, 3.3, 0.5, { at: [0, 0, -0.3], ...stone, grad: 0xf0e4ca }); p.block(10.2, 0.4, 0.62, { at: [0, 0, -0.3], ...stone, color: 0xcdbd9c });
  for (const x of [-4.85, -2.55, 2.55, 4.85]) { p.block(0.34, 3.2, 0.2, { at: [x, 0, 0], ...stone }); p.block(0.46, 0.18, 0.3, { at: [x, 2.5, 0], ...stone }); }
  for (const y of [2.62, 3.24]) p.box(10.2, 0.1, 0.7, { at: [0, y, -0.25], ...stone });
  p.flood = null;
  p.picture(4.2, 2.4, { key: "gold-doors", at: [0, 1.22, 0], res: 512, boost: 1.1, draw: (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#ffe6a8"); g.addColorStop(0.6, "#ffc468"); g.addColorStop(1, "#8a4a1c"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(255,250,230,0.9)"; for (const x of [0.2, 0.5, 0.8]) { ctx.beginPath(); ctx.ellipse(w * x, h * 0.3, w * 0.03, h * 0.12, 0, 0, 7); ctx.fill(); }
    ctx.fillStyle = "rgba(70,24,14,0.55)"; for (const x of [0.12, 0.36, 0.62, 0.88]) { ctx.beginPath(); ctx.ellipse(w * x, h * 0.86, w * 0.05, h * 0.12, 0, 0, 7); ctx.fill(); }
    ctx.strokeStyle = "#7a4712"; for (let i = 0; i <= 4; i += 1) { ctx.lineWidth = i % 2 ? w * 0.012 : w * 0.022; ctx.beginPath(); ctx.moveTo((i / 4) * w, 0); ctx.lineTo((i / 4) * w, h); ctx.stroke(); }
    ctx.lineWidth = h * 0.03; ctx.strokeRect(0, 0, w, h); ctx.beginPath(); ctx.moveTo(0, h * 0.2); ctx.lineTo(w, h * 0.2); ctx.stroke();
    ctx.fillStyle = "#7a4712"; for (const x of [0.22, 0.28, 0.72, 0.78]) ctx.fillRect(w * x - 3, h * 0.42, 6, h * 0.24);
  } });
  for (const x of [-3.7, 0, 3.7]) amberBand(p, x ? 2.1 : 4.7, 0.5, [x, 2.93, 0.02]);
  // Canopy: a deep slab of dark glass with lines of light running out under it, and the name in white on a pale band.
  p.box(10.8, 0.62, 2.9, { at: [0, 3.66, 0.7], color: 0x23262c, mat: "satin", bevel: 0.02 }); p.box(11, 0.1, 3.1, { at: [0, 3.38, 0.7], color: 0x8d857a, mat: "brushed", bevel: 0.02 }); p.flood = () => 0.34; p.box(10.9, 0.62, 0.12, { at: [0, 3.76, 2.2], color: 0x8f8778, mat: "satin", bevel: 0.02 }); p.flood = null;
  for (let i = 0; i < 9; i += 1) p.box(0.05, 0.03, 2.6, { at: [-4.8 + i * 1.2, 3.32, 0.75], color: 0xfff0dc, mat: "glow", boost: 1.5, bevel: 0 });
  p.picture(5.6, 0.6, { key: "mandalay-canopy", at: [0, 3.77, 2.27], res: 768, boost: 1.7, transparent: true, draw: (ctx, w, h) => { ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.letterSpacing = `${h * 0.1}px`; ctx.font = `${h * 0.92}px ${FONT_DISPLAY}`; ctx.lineWidth = h * 0.02; ctx.fillText("MANDALAY BAY", w / 2, h * 0.54, w * 0.96); ctx.strokeText("MANDALAY BAY", w / 2, h * 0.54, w * 0.96); } });
  p.mirror((s) => { for (const [x, z] of [[2.7, 1.7], [5, 1.7]]) lightPier(p, s * x, z, 0, 3.3); });
  // Nothing stands on it: the tower in the picture behind goes up from here.
  p.light({ at: [0, 3, 1.9], color: 0xffd6a0, intensity: 11, distance: 8, halo: 4, haloAlpha: 0.14 });
});

/** Runner carpet, `l` long along Z. */
defineProp("stripCarpet", (p, { w = 2, l = 8, c = 0x8c1f33 }) => {
  p.grounding = 0; p.shadow = false;
  p.box(w, 0.03, l, { at: [0, 0.016, 0], color: PAL.gold, mat: "brushed", bevel: 0 });
  p.box(w - 0.14, 0.03, l - 0.14, { at: [0, 0.022, 0], color: c, mat: "fabric", bevel: 0 });
  p.mirror((s) => p.box(0.04, 0.031, l - 0.4, { at: [s * (w / 2 - 0.22), 0.023, 0], color: PAL.goldLight, mat: "fabric", bevel: 0 }));
});

/** Carved elephant with a jewelled blanket, on a plinth, facing +Z. */
defineProp("stoneElephant", (p, { c = 0xd6c09a }) => {
  p.block(1.3, 0.42, 1.9, { color: 0xb89c70, mat: "satin", bevel: 0.06 });
  p.box(1.4, 0.09, 2, { at: [0, 0.42, 0], color: PAL.gold, mat: "metal", bevel: 0.03 });
  const s1 = { color: c, mat: "satin" };
  p.group({ at: [0, 0.46, 0] }, () => {
    for (const x of [-0.27, 0.27]) for (const z of [-0.5, 0.36]) { p.cyl(0.17, 0.2, 0.7, { at: [x, 0.35, z], ...s1, seg: 14 }); p.torus(0.185, 0.03, { at: [x, 0.13, z], rot: [HALF, 0, 0], color: PAL.gold, mat: "metal", seg: 16 }); }
    p.sphere(0.6, { at: [0, 1, -0.12], scale: [0.86, 0.84, 1.18], ...s1 });
    p.sphere(0.63, { at: [0, 1.02, -0.14], scale: [0.86, 0.86, 0.72], color: PAL.crimson, mat: "satin", to: 1.45 });
    p.torus(0.52, 0.035, { at: [0, 1.09, -0.14], rot: [HALF, 0, 0], scale: [1.04, 0.87, 1], color: PAL.goldLight, mat: "metal", seg: 26 });
    p.sphere(0.4, { at: [0, 1.36, 0.62], scale: [0.92, 1, 0.92], ...s1 });
    p.sphere(0.13, { at: [0, 1.68, 0.76], color: PAL.goldLight, mat: "metal", seg: 12 });
    p.mirror((s) => {
      p.sphere(0.4, { at: [s * 0.46, 1.36, 0.5], rot: [0, s * 0.55, s * 0.12], scale: [0.95, 1.1, 0.16], ...s1 });
      p.tube([[s * 0.17, 1.14, 0.9], [s * 0.22, 1.02, 1.12], [s * 0.2, 1.1, 1.32]], 0.045, { color: 0xfff4dc, mat: "gloss", seg: 8 });
      p.sphere(0.035, { at: [s * 0.2, 1.46, 0.95], color: 0x1a1218, mat: "gloss", seg: 8 });
    });
    p.tube([[0, 1.3, 0.92], [0, 0.98, 1.14], [0, 0.86, 1.36], [0, 1.08, 1.52], [0, 1.36, 1.5]], 0.105, { ...s1, seg: 10, steps: 22 });
  });
  p.halo({ at: [0, 0.9, 1.3], color: 0xffb45a, size: 2.2, alpha: 0.18 });
});

/** Fountain for a pool of water tiles: tiered bowls, a swaying jet ring and lotus lights. */
defineProp("stripFountain", (p, { w = 5, d = 3 }) => {
  const water = { color: 0xbff4ff, mat: "glow", boost: 0.95 };
  p.grounding = 0;
  p.lathe([[0.001, -0.4], [0.7, -0.4], [0.62, 0.1], [0.3, 0.24], [0.2, 0.7], [0.86, 0.94], [0.9, 1.02], [0.78, 1], [0.18, 0.86], [0.14, 1.35], [0.46, 1.5], [0.48, 1.56], [0.1, 1.5], [0.001, 1.62]], { color: 0xe6d2a6, mat: "satin", seg: 32 });
  p.torus(0.9, 0.03, { at: [0, 1.02, 0], rot: [HALF, 0, 0], color: PAL.gold, mat: "metal", seg: 36 });
  p.cyl(0.8, 0.8, 0.02, { at: [0, 0.98, 0], color: 0x7de8f0, mat: "glow", boost: 0.7, seg: 28 });
  p.radial(12, 0, () => p.tube([[0, 1, 0.86], [0, 0.95, 1], [0, 0.5, 1.1], [0, -0.1, 1.14]], 0.022, { ...water, seg: 5, steps: 8 }));
  p.radial(8, 0, () => p.tube([[0, 1.55, 0.44], [0, 1.5, 0.55], [0, 1, 0.64]], 0.018, { ...water, seg: 5, steps: 6 }));
  p.move({ at: [0, 1.55, 0] }, (m) => { for (const [r, h] of [[0.05, 1.15], [0.09, 0.8]]) m.cone(r, h, { at: [0, h / 2, 0], ...water, seg: 8 }); for (let i = 0; i < 7; i += 1) m.sphere(0.035, { at: [Math.sin(i * 2.4) * 0.09, 0.7 + (i % 4) * 0.13, Math.cos(i * 2.4) * 0.09], ...water, seg: 6 }); }, (o, t, i) => { o.scale.y = 1 + Math.sin(t * 1.7 + i) * 0.22; });
  p.move({}, (m) => m.mirror((s) => {
    for (let k = 0; k < 5; k += 1) { const x = s * (w / 2 - 0.4); const z = -d / 2 + 0.5 + k * ((d - 1) / 4); m.tube([[x, -0.1, z], [x * 0.86, 0.85, z * 0.9], [x * 0.66, 1.02, z * 0.75], [x * 0.48, -0.1, z * 0.6]], 0.03, { ...water, seg: 5, steps: 14 }); }
  }), (o, t, i) => { o.scale.y = 0.82 + Math.sin(t * 1.3 + i * 2) * 0.24; });
  for (let i = 0; i < 7; i += 1) {
    const a = i * 2.4; const x = Math.cos(a) * (w / 2 - 0.45) * (0.8 + (i % 3) * 0.1); const z = Math.sin(a) * (d / 2 - 0.35);
    p.cyl(0.2, 0.2, 0.012, { at: [x, -0.07, z], color: PAL.leaf, seg: 12 });
    p.radial(6, 0.05, () => p.cone(0.035, 0.13, { at: [0, -0.01, 0], rot: [0.55, 0, 0], color: 0xff9ac0, seg: 5 }), { y: 0 });
    p.group({ at: [x, 0, z] }, () => { p.radial(6, 0.05, () => p.cone(0.035, 0.13, { at: [0, 0, 0], rot: [0.55, 0, 0], color: 0xffa8c8, seg: 5 })); p.sphere(0.04, { color: 0xffe28a, mat: "glow", boost: 1.5, seg: 6 }); });
  }
  p.light({ at: [0, 3, 0.8], color: 0x9ff0ff, intensity: 6, distance: 6, halo: 3.4, haloAlpha: 0.12 });
});

const diamond = (a, b, n = 56) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; const c = Math.cos(t); const s = Math.sin(t); return [Math.sign(c) * Math.abs(c) ** 1.25 * a, Math.sign(s) * Math.abs(s) ** 1.25 * b]; });
/** The boulevard's bulb-framed welcome sign, about 5 wide and 5 high. */
defineProp("welcomeSign", (p) => {
  const A = 2.35; const B = 1.32; const Y = 2.35;
  p.mirror((s) => { p.block(0.16, 4.3, 0.16, { at: [s * 1.05, 0, -0.16], color: 0x2f6fb0, mat: "gloss", bevel: 0.04 }); p.block(0.5, 0.16, 0.5, { at: [s * 1.05, 0, -0.16], color: STONE, bevel: 0.04 }); });
  p.extrude(diamond(A + 0.17, B + 0.17), 0.24, { at: [0, Y, 0], color: PAL.gold, mat: "metal", bevel: 0.03 });
  p.extrude(diamond(A + 0.06, B + 0.06), 0.2, { at: [0, Y, 0.06], color: 0xb3263e, mat: "gloss", bevel: 0.02 });
  p.picture(A * 2, B * 2, { key: "welcome-south-strip", at: [0, Y, 0.2], res: 768, boost: 0.82, transparent: true, draw: (ctx, w, h) => {
    ctx.save(); ctx.translate(w / 2, h / 2); ctx.beginPath(); diamond(w / 2 - 4, h / 2 - 4).forEach(([x, y], i) => (i ? ctx.lineTo(x, -y) : ctx.moveTo(x, -y))); ctx.closePath(); ctx.fillStyle = "#efe0c2"; ctx.fill(); ctx.clip();
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillStyle = "#1f62b8"; ctx.font = `${h * 0.17}px ${FONT_SCRIPT}`; ctx.fillText("to the", 0, -h * 0.2);
    ctx.fillStyle = "#d02a34"; ctx.font = `${h * 0.36}px ${FONT_DISPLAY}`; ctx.lineWidth = h * 0.012; ctx.strokeStyle = "#d02a34"; ctx.fillText("South Strip", 0, h * 0.035, w * 0.76); ctx.strokeText("South Strip", 0, h * 0.035, w * 0.76);
    ctx.fillStyle = "#1f62b8"; ctx.font = `800 ${h * 0.085}px ${FONT_UI}`; ctx.fillText("LAS VEGAS  ·  NEVADA", 0, h * 0.25); ctx.restore();
  } });
  const arc = (i) => 1.3 - Math.abs(i - 3) * 0.055;
  for (let i = 0; i < 7; i += 1) p.cyl(0.31, 0.31, 0.14, { at: [(i - 3) * 0.6, Y + arc(i), 0.2], rot: [HALF, 0, 0], color: PAL.gold, mat: "metal", seg: 24 });
  p.picture(4.2, 0.8, { key: "welcome-discs", at: [0, Y + 1.22, 0.28], res: 640, boost: 0.9, transparent: true, draw: (ctx, w, h) => {
    const u = w / 4.2; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `800 ${u * 0.38}px ${FONT_UI}`;
    [..."WELCOME"].forEach((ch, i) => { const x = w / 2 + (i - 3) * 0.6 * u; const y = h / 2 - (arc(i) - 1.22) * u; ctx.fillStyle = "#f3e6cc"; ctx.beginPath(); ctx.arc(x, y, u * 0.265, 0, 7); ctx.fill(); ctx.fillStyle = "#c81e2a"; ctx.fillText(ch, x, y + u * 0.02); });
  } });
  p.group({ at: [0, Y + 2.15, 0.05] }, () => {
    const star = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2 + HALF; const r = i % 2 ? 0.2 : (i % 4 ? 0.44 : 0.62); return [Math.cos(a) * r, Math.sin(a) * r]; });
    p.extrude(star, 0.12, { color: 0xffc23a, mat: "glow", boost: 1.25 });
    p.extrude(star.map(([x, y]) => [x * 0.62, y * 0.62]), 0.18, { color: 0xe02a30, mat: "glow", boost: 1.2 });
  });
  const ring = diamond(A + 0.115, B + 0.115, 52).map(([x, y]) => [x, Y + y, 0.2]);
  for (const k of [0, 1]) p.move({}, (m) => bulbs(m, ring.filter((_, i) => i % 2 === k), 0.055, 0xffe9a0, 2.1), (o, t) => { o.visible = Math.floor(t * 2.6) % 2 === k || t % 9 < 5; }, 0);
  p.halo({ at: [0, Y, 0.8], color: 0xffa050, size: 6, alpha: 0.1 });
  p.light({ at: [0, 3.4, 2.4], color: 0xffdca0, intensity: 5, distance: 6.5, halo: 0 });
}, { solid: [3.2, 0.8] });

/** Compass rose set into the paving. */
defineProp("plazaRose", (p, { d = 4, title = "SOUTH STRIP", ground = "#2a1420", field = "#7a2436" }) => {
  p.shadow = false; p.grounding = 0;
  p.picture(d, d, { key: `rose-${title}`, at: [0, 0.02, 0], rot: [-HALF, 0, 0], res: 512, lit: true, transparent: true, finish: { roughness: 0.3, metalness: 0.2 }, draw: (ctx, w) => {
    const c = w / 2; ctx.translate(c, c);
    const ring = (r, f) => { ctx.fillStyle = f; ctx.beginPath(); ctx.arc(0, 0, r * c, 0, 7); ctx.fill(); };
    ring(0.99, "#c9953c"); ring(0.95, ground); ring(0.72, "#c9953c"); ring(0.69, field);
    for (let i = 0; i < 16; i += 1) { ctx.save(); ctx.rotate((i / 16) * Math.PI * 2); const r = (i % 4 === 0 ? 0.66 : i % 2 === 0 ? 0.5 : 0.32) * c; ctx.fillStyle = i % 2 ? "#a06a24" : "#f0cc80"; ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(c * 0.09, -c * 0.12); ctx.lineTo(0, 0); ctx.fill(); ctx.fillStyle = i % 2 ? "#7a4a18" : "#b8822e"; ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(-c * 0.09, -c * 0.12); ctx.lineTo(0, 0); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = "#f4d898"; ctx.font = `${c * 0.17}px ${FONT_DISPLAY}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const text = `${title} · ${title} · `; [...text].forEach((ch, i) => { ctx.save(); ctx.rotate((i / text.length) * Math.PI * 2); ctx.fillText(ch, 0, -c * 0.835); ctx.restore(); });
  } });
});

/** Small drive-in portal: `text` over a glowing opening, 2.4 wide, facing +Z. */
defineProp("stripPortal", (p, { text = "VALET", c = 0xffc866, wall = 0xe6d8bb }) => {
  p.flood = (x, y, z, nx, ny) => (ny > 0.6 ? 0.06 : 0.5 * Math.exp(-Math.max(0, y) * 0.6) + 0.06); p.block(3.4, 3, 1.6, { at: [0, 0, -0.9], color: wall, mat: "satin", bevel: 0.04 });
  p.box(3.7, 0.3, 2, { at: [0, 3.04, -0.8], color: 0x0b0d13, mat: "lacquer", bevel: 0.03 }); p.flood = null;
  p.picture(2, 2.2, { key: `portal-${c}`, at: [0, 1.1, -0.08], res: 128, boost: 1.05, draw: (ctx, w, h) => { const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#3a2414"); g.addColorStop(0.5, css(c)); g.addColorStop(1, "#6a4420"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.fillStyle = "rgba(255,250,230,0.8)"; ctx.fillRect(w * 0.1, h * 0.1, w * 0.8, h * 0.03); ctx.fillRect(w * 0.22, h * 0.24, w * 0.56, h * 0.02); } });
  p.mirror((s) => { p.block(0.24, 2.3, 0.3, { at: [s * 1.12, 0, 0], color: PAL.gold, mat: "metal", bevel: 0.04 }); p.box(0.05, 2, 0.05, { at: [s * 0.95, 1.1, 0.04], color: c, mat: "glow", boost: 1.7, bevel: 0 }); });
  p.box(2.7, 0.5, 0.2, { at: [0, 2.55, 0.03], color: 0x1c1018, mat: "gloss", bevel: 0.05 });
  p.picture(2.4, 0.4, { key: `portal-${text}`, at: [0, 2.55, 0.14], res: 256, boost: 1.4, draw: lettering([text], { bg: "#1c1018" }) });
  p.light({ at: [0, 2.9, 1.2], color: c, intensity: 5, distance: 5, halo: 2.4, haloAlpha: 0.2 });
});

/** Low gate pylons beside a southern exit. */
defineProp("stripGate", (p, { w = 4.4, c = 0xd8bc8a }) => {
  p.mirror((s) => {
    p.block(0.56, 0.9, 0.56, { at: [s * w / 2, 0, 0], color: c, mat: "satin", bevel: 0.07 });
    p.block(0.68, 0.1, 0.68, { at: [s * w / 2, 0.88, 0], color: PAL.gold, mat: "metal", bevel: 0.03 });
    p.sphere(0.2, { at: [s * w / 2, 1.16, 0], color: 0xffd49a, mat: "glow", boost: 1.5, seg: 14 });
    p.halo({ at: [s * w / 2, 1.16, 0], color: 0xffc070, size: 2, alpha: 0.3 });
  });
});

/** Arch over a northern exit, sign facing the street. */
defineProp("streetArch", (p, { text = "MANDALAY BAY", w = 4.6, c = 0xffc866, post = 0xd8bc8a }) => {
  p.mirror((s) => {
    p.block(0.6, 0.5, 0.6, { at: [s * w / 2, 0, 0], color: STONE, mat: "satin", bevel: 0.06 });
    p.block(0.36, 2.9, 0.36, { at: [s * w / 2, 0.4, 0], color: post, mat: "satin", bevel: 0.05 });
    p.block(0.56, 0.16, 0.56, { at: [s * w / 2, 3.26, 0], color: PAL.gold, mat: "metal", bevel: 0.04 });
    p.sphere(0.19, { at: [s * w / 2, 3.58, 0], color: c, mat: "glow", boost: 1.5, seg: 12 });
    p.box(0.05, 2, 0.04, { at: [s * w / 2, 1.8, 0.2], color: c, mat: "glow", boost: 1.5, bevel: 0 });
  });
  p.box(w, 0.72, 0.22, { at: [0, 2.85, 0], color: 0x1c1018, mat: "gloss", bevel: 0.05 });
  for (const y of [2.47, 3.23]) p.box(w, 0.05, 0.3, { at: [0, y, 0], color: PAL.gold, mat: "metal", bevel: 0.015 });
  p.picture(w - 0.5, 0.56, { key: `arch-${text}`, at: [0, 2.85, 0.12], res: 512, boost: 1.5, transparent: true, draw: lettering([text], { bg: null, fg: css(c) }) });
  p.light({ at: [0, 3.2, 1.2], color: c, intensity: 6, distance: 6, halo: 3, haloAlpha: 0.14 });
});

// ─── Luxor ─────────────────────────────────────────────────────────────────

const SANDSTONE = 0xd8bd8c;
const LAPIS = 0x1f4f9a;

/** Column of invented glyphs, painted between two rules. */
function glyphs(ctx, x, y, w, h, n, ink, seed = 5) {
  ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = w * 0.07; ctx.lineCap = "round";
  const u = Math.min(w, h / n) * 0.32;
  for (let i = 0; i < n; i += 1) {
    ctx.save(); ctx.translate(x + w / 2, y + ((i + 0.5) * h) / n); ctx.beginPath();
    switch (Math.floor(hash2(i, 3, seed) * 7)) {
      case 0: ctx.ellipse(0, 0, u, u * 0.5, 0, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, u * 0.28, 0, 7); ctx.fill(); break;
      case 1: ctx.moveTo(-u, u * 0.3); for (let k = 0; k < 5; k += 1) ctx.lineTo(-u + (k + 0.5) * u * 0.4, k % 2 ? u * 0.3 : -u * 0.3); ctx.stroke(); break;
      case 2: ctx.arc(0, -u * 0.5, u * 0.42, 0, 7); ctx.moveTo(0, -u * 0.1); ctx.lineTo(0, u); ctx.moveTo(-u * 0.6, u * 0.2); ctx.lineTo(u * 0.6, u * 0.2); ctx.stroke(); break;
      case 3: ctx.moveTo(-u, u * 0.6); ctx.quadraticCurveTo(-u * 0.2, -u, u * 0.5, -u * 0.6); ctx.lineTo(u, -u * 0.4); ctx.lineTo(u * 0.4, -u * 0.2); ctx.quadraticCurveTo(u * 0.4, u * 0.6, -u, u * 0.6); ctx.fill(); break;
      case 4: ctx.moveTo(-u * 0.8, u * 0.7); ctx.lineTo(0, -u * 0.8); ctx.lineTo(u * 0.8, u * 0.7); ctx.closePath(); ctx.stroke(); break;
      case 5: ctx.arc(0, 0, u * 0.65, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, u * 0.16, 0, 7); ctx.fill(); break;
      default: ctx.moveTo(-u * 0.7, -u * 0.6); ctx.lineTo(-u * 0.7, u * 0.7); ctx.lineTo(u * 0.7, u * 0.7); ctx.lineTo(u * 0.7, -u * 0.6); ctx.moveTo(-u * 0.2, -u * 0.6); ctx.lineTo(-u * 0.2, u * 0.7); ctx.stroke();
    }
    ctx.restore();
  }
}

/** Black glass pyramid with lit ridges and a beam from the apex; half base `b`. */
defineProp("luxorPyramid", (p, { b = 8, h = 8.6 }) => {
  p.grounding = 0;
  p.cyl(0.001, b * Math.SQRT2, h, { at: [0, h / 2, 0], rot: [0, Math.PI / 4, 0], color: 0x2c2a3a, mat: "facade", style: "mirror", bay: 0.3, storey: 0.25, lit: 0.17, seg: 4 });
  for (let i = 0; i < 4; i += 1) { const a = Math.PI / 4 + i * HALF; p.tube([[Math.sin(a) * b * Math.SQRT2, 0.05, Math.cos(a) * b * Math.SQRT2], [0, h, 0]], 0.028, { color: 0x35f08a, mat: "glow", boost: 1.5, steps: 1, seg: 5 }); }
  p.sphere(0.16, { at: [0, h, 0], color: 0xffffff, mat: "glow", boost: 2.6, seg: 10 });
  p.picture(1.5, 26, { key: "luxor-beam", at: [0, h + 12.9, 0], res: 64, night: true, boost: 1.1, transparent: true, double: true, draw: (ctx, w, ph) => {
    for (let y = 0; y < ph; y += 1) { const a = (y / ph) ** 1.4; const half = w * (0.5 - 0.42 * (y / ph)); const g = ctx.createLinearGradient(w / 2 - half, 0, w / 2 + half, 0); g.addColorStop(0, "rgba(40,80,255,0)"); g.addColorStop(0.5, `rgba(70,120,255,${a * 0.85})`); g.addColorStop(1, "rgba(40,80,255,0)"); ctx.fillStyle = g; ctx.fillRect(0, y, w, 1); }
  } });
  p.halo({ at: [0, h, 0.4], color: 0xcfdcff, size: 7, alpha: 0.5 });
  // Light runs up the ridges; moths circle in the beam.
  for (let i = 0; i < 4; i += 1) { const a = Math.PI / 4 + i * HALF; p.move({}, (m) => { for (let k = 0; k < 4; k += 1) m.halo({ at: [-Math.sin(a) * k * 0.3, k * -0.28 * (h / b), -Math.cos(a) * k * 0.3], color: 0xdfe8ff, size: 1.5 - k * 0.28, alpha: 0.9 - k * 0.2 }); }, (o, t) => { const k = (t * 0.22) % 1; const r = b * Math.SQRT2 * (1 - k); o.position.set(Math.sin(a) * r, k * h, Math.cos(a) * r); }, 2); }
  p.move({ at: [0, h + 2.4, 0] }, (m) => { for (let i = 0; i < 16; i += 1) m.halo({ at: [(m.rand() - 0.5) * 1.3, (m.rand() - 0.5) * 4.6, (m.rand() - 0.5) * 1.3], color: 0xffffff, size: 0.3, alpha: 0.7, flicker: 0.6 }); }, (o, t) => { o.rotation.y = t * 0.7; o.position.y = h + 2.4 + Math.sin(t * 0.6) * 0.3; });
  p.block(b * 2 + 1, 0.4, b * 2 + 1, { at: [0, -0.1, 0], color: 0x9a7a4c, mat: "satin", bevel: 0.08 });
});

const striped = (p, n, fn) => { for (let i = 0; i < n; i += 1) fn(i, i % 2 ? LAPIS : PAL.goldLight); };
/** Lamps in the sand round a monument. */
const sunk = (x, y, z, nx, ny) => (ny > 0.6 ? 0.1 : 0.62 * Math.exp(-Math.max(0, y) * 0.26) + 0.05);
/** The sphinx, plain sand from paw to brow as it stands before the pyramid: about 3.4 wide, 5.6 long and 4 high, chest at +Z. */
defineProp("luxorSphinx", (p) => {
  const c = { color: 0xe0c795, mat: "matte" }; const shade = { color: 0xb99a66, mat: "matte" };
  p.flood = sunk;
  p.block(3.4, 0.3, 5.8, { color: 0xc4a673, mat: "matte", bevel: 0.05 }); p.block(3.2, 0.1, 5.6, { at: [0, 0.28, 0], ...c, bevel: 0.03 });
  p.group({ at: [0, 0.34, 0] }, () => {
    p.capsule(0.86, 2.4, { at: [0, 0.98, -1.2], rot: [HALF, 0, 0], ...c, seg: 20 });
    p.mirror((s) => {
      p.sphere(0.78, { at: [s * 0.62, 0.82, -2.1], scale: [0.7, 1, 1.25], ...c, seg: 16 });
      p.box(0.62, 0.5, 2.7, { at: [s * 0.98, 0.26, 1.2], ...c, bevel: 0.2, seg: 3 }); p.sphere(0.36, { at: [s * 0.98, 0.32, 2.5], scale: [1, 0.86, 0.9], ...c, seg: 14 });
      for (let i = 0; i < 3; i += 1) p.box(0.025, 0.2, 0.2, { at: [s * 0.98 + (i - 1) * 0.17, 0.28, 2.73], ...shade, bevel: 0 });
    });
    p.lathe([[0.001, 0], [0.95, 0], [0.9, 0.9], [0.62, 1.6], [0.001, 1.7]], { at: [0, 0.1, 0.1], ...c, seg: 24 });
    // Face, ears and a short beard.
    p.sphere(0.58, { at: [0, 2.42, 0.44], scale: [0.86, 1.1, 0.88], ...c, seg: 24 }); p.box(0.13, 0.27, 0.17, { at: [0, 2.39, 0.95], ...c, bevel: 0.05 }); p.box(0.17, 0.09, 0.12, { at: [0, 2.28, 0.97], ...c, bevel: 0.04 });
    p.mirror((s) => {
      p.sphere(0.1, { at: [s * 0.2, 2.5, 0.895], scale: [1.3, 0.55, 0.5], color: 0xecd8ac, mat: "matte", seg: 10 }); p.box(0.27, 0.035, 0.06, { at: [s * 0.21, 2.56, 0.915], rot: [0, s * 0.3, s * -0.06], ...c, bevel: 0.01 }); p.box(0.25, 0.012, 0.04, { at: [s * 0.2, 2.475, 0.95], rot: [0, s * 0.3, 0], ...shade, bevel: 0 });
      p.box(0.32, 0.04, 0.07, { at: [s * 0.22, 2.65, 0.89], rot: [0, s * 0.3, s * -0.08], ...c, bevel: 0.012 }); p.box(0.07, 0.2, 0.12, { at: [s * 0.5, 2.46, 0.6], ...c, bevel: 0.03 });
      // Cloth: a smooth hood that widens to the shoulders, with the faintest of pleats.
      p.extrude([[0.36, 2.9], [0.62, 2.72], [0.86, 1.98], [0.9, 1.5], [0.46, 1.42], [0.44, 2.1]].map(([x, y]) => [s * x, y]), 0.5, { at: [0, 0, 0.2], ...c, bevel: 0.05 });
      p.box(0.3, 0.75, 0.16, { at: [s * 0.46, 1.36, 0.72], rot: [-0.16, 0, 0], ...c, bevel: 0.05 }); for (let i = 0; i < 5; i += 1) p.box(0.31, 0.014, 0.17, { at: [s * 0.46, 1.1 + i * 0.13, 0.765 - i * 0.02], rot: [-0.16, 0, 0], ...shade, bevel: 0 });
      for (let i = 0; i < 6; i += 1) p.box(0.4 - i * 0.02, 0.014, 0.02, { at: [s * (0.67 - i * 0.03), 1.62 + i * 0.2, 0.505], ...shade, bevel: 0 });
    });
    p.box(0.3, 0.035, 0.05, { at: [0, 2.15, 0.93], ...shade, bevel: 0.012 }); p.box(0.26, 0.05, 0.06, { at: [0, 2.11, 0.92], ...c, bevel: 0.02 });
    p.cyl(0.09, 0.12, 0.44, { at: [0, 1.78, 0.9], rot: [-0.12, 0, 0], ...c, seg: 12 });
    p.sphere(0.66, { at: [0, 2.62, 0.26], scale: [0.96, 0.74, 0.92], ...c, seg: 24, to: 1.9 }); p.torus(0.545, 0.045, { at: [0, 2.74, 0.36], rot: [HALF - 0.2, 0, 0], scale: [1, 1, 1], color: 0x8b98a4, mat: "matte", seg: 28, tubeSeg: 5 });
    p.tube([[0, 2.8, 0.89], [0, 2.94, 0.98], [0, 3.06, 0.9]], 0.05, { ...c });
  });
  p.flood = null;
  p.mirror((s) => p.halo({ at: [s * 1.7, 0.4, 2.9], color: 0xffd8a0, size: 2, alpha: 0.3, night: true }));
  p.light({ at: [0, 3.6, 3.4], color: 0xffdcae, intensity: 7, distance: 7, halo: 0 });
});

/** Pale obelisk, `h` high to its point, on a stepped base with a carved frieze; the big one has the hotel's name down its face. */
defineProp("obelisk", (p, { h = 5.6, dark = false }) => {
  const c = dark ? 0x201a28 : 0xeadfc6; const w = h * 0.15; const body = h * 0.8; const named = !dark && h > 4; const m = { color: c, mat: dark ? "lacquer" : "matte" };
  if (!dark) p.flood = sunk;
  for (const [k, y, t] of named ? [[2.3, 0, 0.14], [2, 0.14, 0.14], [1.62, 0.28, 0.3]] : [[2, 0, 0.24], [1.55, 0.24, 0.3]]) p.block(w * k, t, w * k, { at: [0, y, 0], ...m, color: dark ? 0x9a7a4c : y > 0.2 ? c : 0xd6c5a2, bevel: 0.03 });
  p.cyl(w * 0.46, w * 0.7, body, { at: [0, 0.54 + body / 2, 0], rot: [0, Math.PI / 4, 0], ...m, seg: 4 });
  p.cyl(0.001, w * 0.46, h * 0.1, { at: [0, 0.54 + body + h * 0.05, 0], rot: [0, Math.PI / 4, 0], ...m, ...(dark ? { color: PAL.goldLight, mat: "metal" } : {}), seg: 4 });
  const lean = Math.atan((w * 0.24 * Math.SQRT1_2) / body);
  const ink = dark ? "#ffcf7a" : "rgba(122,92,56,0.8)";
  for (const a of [0, HALF, -HALF]) p.group({ rot: [0, a, 0] }, () => {
    if (named && !a) p.picture(w * 0.62, body * 0.66, { key: "obelisk-name", at: [0, 0.54 + body * 0.56, w * 0.405 + 0.02], rot: [-lean, 0, 0], res: 128, lit: true, transparent: true, draw: (ctx, cw, ch) => { ctx.fillStyle = "#4a3a26"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `700 ${cw * 0.78}px ${FONT_DISPLAY}`; [..."LUXOR"].forEach((l, i) => ctx.fillText(l, cw / 2, ((i + 0.5) * ch) / 5)); } });
    else p.picture(w * 0.5, body * 0.9, { key: `obelisk-glyphs-${dark}`, at: [0, 0.54 + body / 2, w * 0.41 + 0.012], rot: [-lean, 0, 0], res: 64, ...(dark ? { boost: 1.5 } : { lit: true }), transparent: true, draw: (ctx, cw, ch) => glyphs(ctx, 0, 0, cw, ch, 13, ink) });
    if (named) p.picture(w * 1.5, 0.24, { key: "obelisk-frieze", at: [0, 0.43, w * 0.81 + 0.006], res: 256, lit: true, transparent: true, draw: (ctx, cw, ch) => { for (let i = 0; i < 9; i += 1) glyphs(ctx, (i * cw) / 9, 0, cw / 9, ch, 1, ink, 7 + i); } });
  });
  p.flood = null;
  if (dark) p.halo({ at: [0, 0.54 + body + 0.4, 0.2], color: 0xffd98a, size: 2.6, alpha: 0.3 });
  p.mirror((s) => p.halo({ at: [s * w, 0.4, w], color: 0xffdca8, size: 1.5, alpha: 0.3, night: true }));
});

/** Small recumbent ram-headed sphinx on a plinth, for avenues. */
defineProp("ramSphinx", (p) => {
  const c = { color: 0xeadfc6, mat: "matte" };
  p.flood = sunk; p.block(0.8, 0.5, 1.5, { color: 0xd6c5a2, mat: "matte", bevel: 0.04 });
  p.block(0.88, 0.07, 1.58, { at: [0, 0.48, 0], color: 0xeadfc6, mat: "matte", bevel: 0.02 });
  p.group({ at: [0, 0.55, 0] }, () => {
    p.capsule(0.25, 0.65, { at: [0, 0.27, -0.2], rot: [HALF, 0, 0], ...c, seg: 12 });
    p.mirror((s) => { p.box(0.16, 0.14, 0.75, { at: [s * 0.19, 0.08, 0.35], ...c, bevel: 0.05 }); p.torus(0.13, 0.045, { at: [s * 0.21, 0.72, 0.28], rot: [0, HALF, 0], arc: 4.9, color: 0xcdb98f, mat: "matte", seg: 14 }); });
    p.cyl(0.16, 0.24, 0.42, { at: [0, 0.48, 0.18], ...c, seg: 14 });
    p.sphere(0.21, { at: [0, 0.74, 0.28], scale: [0.85, 0.9, 1.1], ...c, seg: 12 });
    p.box(0.17, 0.17, 0.26, { at: [0, 0.68, 0.48], ...c, bevel: 0.06 });
    p.torus(0.21, 0.035, { at: [0, 0.4, 0.18], rot: [HALF, 0, 0], color: 0xcdb98f, mat: "matte", seg: 18 });
  });
});

/** Egyptian pylon gate to walk through, 3 wide opening strip, facing +Z. */
defineProp("pylonGate", (p, { text = "LUXOR" }) => {
  p.mirror((s) => {
    p.extrude([[-0.75, 0], [0.75, 0], [0.55, 3.3], [-0.55, 3.3]], 1.1, { at: [s * 1.85, 0, -0.55], color: SANDSTONE, mat: "satin", bevel: 0.06 });
    p.box(1.4, 0.2, 1.4, { at: [s * 1.85, 3.36, -0.55], color: PAL.gold, mat: "metal", bevel: 0.05 });
    p.picture(0.8, 2.5, { key: "pylon-figure", at: [s * 1.85, 1.6, 0.075], res: 128, boost: 0.85, transparent: true, draw: (ctx, w, h) => { glyphs(ctx, 0, 0, w * 0.45, h, 9, "#6a3416", 9); glyphs(ctx, w * 0.5, 0, w * 0.45, h, 9, "#1f4f7a", 12); } });
    p.cone(0.16, 0.34, { at: [s * 2.75, 1.05, 0.2], color: 0xff9a3a, mat: "glow", boost: 1.8, seg: 8 });
    p.lathe([[0.001, 0], [0.12, 0], [0.07, 0.5], [0.2, 0.86], [0.001, 0.8]], { at: [s * 2.75, 0, 0.2], color: PAL.gold, mat: "metal", seg: 14 });
    p.halo({ at: [s * 2.75, 1.15, 0.3], color: 0xff9a3a, size: 1.8, alpha: 0.35, flicker: 0.2 });
  });
  p.box(2.6, 0.7, 1.1, { at: [0, 2.75, -0.55], color: SANDSTONE, mat: "satin", bevel: 0.05 });
  p.picture(2.3, 0.5, { key: `pylon-${text}`, at: [0, 2.75, 0.02], res: 256, boost: 1.4, draw: lettering([text], { bg: "#1a1230" }) });
  p.box(2.2, 2.3, 0.1, { at: [0, 1.15, -0.9], color: 0xffc468, grad: 0xfff0c8, mat: "glow", boost: 0.9, bevel: 0 });
  p.light({ at: [0, 3, 1.2], color: 0xffb860, intensity: 6, distance: 5.5, halo: 2.4, haloAlpha: 0.18 });
});

/** Painted pharaoh with a hole for the face. */
defineProp("pharaohCutout", (p) => {
  p.box(1.5, 2, 0.06, { at: [0, 1.06, 0], color: PAL.gold, mat: "metal", bevel: 0.02 });
  p.picture(1.4, 1.9, { key: "pharaoh-cutout", at: [0, 1.06, 0.035], res: 256, boost: 0.95, draw: (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#f0a04a"); g.addColorStop(0.6, "#e0607a"); g.addColorStop(1, "#6a2a5a"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#2a1636"; ctx.beginPath(); ctx.moveTo(w * 0.05, h * 0.74); ctx.lineTo(w * 0.3, h * 0.42); ctx.lineTo(w * 0.55, h * 0.74); ctx.fill();
    const cx = w * 0.56; const cy = h * 0.32;
    for (let i = 0; i < 9; i += 1) { ctx.fillStyle = i % 2 ? "#1f4f9a" : "#ffd35a"; ctx.beginPath(); ctx.ellipse(cx, cy + i * h * 0.012, w * (0.32 - i * 0.014), h * (0.23 - i * 0.012), 0, 0, 7); ctx.fill(); }
    ctx.fillStyle = "#c98a4a"; ctx.fillRect(cx - w * 0.22, h * 0.53, w * 0.44, h * 0.3); ctx.fillStyle = "#fff4dc"; ctx.fillRect(cx - w * 0.2, h * 0.78, w * 0.4, h * 0.22);
    for (let i = 0; i < 4; i += 1) { ctx.strokeStyle = ["#ffd35a", "#1f8a8a", "#d23a3a", "#ffd35a"][i]; ctx.lineWidth = h * 0.02; ctx.beginPath(); ctx.arc(cx, h * 0.5, w * (0.17 + i * 0.045), 0.2, 2.94); ctx.stroke(); }
    ctx.fillStyle = "#160c1c"; ctx.beginPath(); ctx.ellipse(cx, cy + h * 0.03, w * 0.13, h * 0.1, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#fff0c8"; ctx.textAlign = "center"; ctx.font = `${h * 0.075}px ${FONT_SCRIPT}`; ctx.fillText("Tomb it may concern", w / 2, h * 0.965);
  } });
  p.mirror((s) => p.box(0.06, 1.1, 0.5, { at: [s * 0.55, 0.5, -0.24], rot: [0.4, 0, 0], color: PAL.walnut, bevel: 0 }));
});

/** Camera on a tripod, lens toward +Z. */
defineProp("tripodCamera", (p) => {
  p.radial(3, 0.2, () => p.cyl(0.018, 0.022, 1.12, { at: [0, 0.54, 0], rot: [-0.34, 0, 0], color: 0x2a2430, mat: "metal", seg: 8 }));
  p.box(0.34, 0.24, 0.18, { at: [0, 1.2, 0], color: 0x17141c, mat: "gloss", bevel: 0.04 });
  p.cyl(0.09, 0.08, 0.2, { at: [0, 1.2, 0.17], rot: [HALF, 0, 0], color: 0x2a2430, mat: "metal", seg: 14 });
  p.cyl(0.07, 0.07, 0.02, { at: [0, 1.2, 0.275], rot: [HALF, 0, 0], color: 0x8ab8ff, mat: "glow", boost: 0.9, seg: 12 });
  p.box(0.14, 0.09, 0.06, { at: [0, 1.38, 0.02], color: 0xfff4d8, mat: "glow", boost: 1.3, bevel: 0.01 });
});

/** Open souvenir stall, 4 wide: goods wall at the back, counter on +Z, room between for the vendor. */
defineProp("souvenirStand", (p, { text = "PYRAMID GIFTS", c = 0x2fb6b4, c2 = 0xf6ead0 }) => {
  p.block(4, 2.5, 0.2, { at: [0, 0, -1.05], color: 0x5a3a24, mat: "satin", bevel: 0.03 });
  for (let r = 0; r < 3; r += 1) {
    p.box(3.7, 0.05, 0.34, { at: [0, 0.72 + r * 0.56, -0.82], color: PAL.oak, mat: "satin", bevel: 0 });
    for (let i = 0; i < 11; i += 1) {
      const x = -1.7 + i * 0.34; const y = 0.75 + r * 0.56; const tone = [0xe2ac4a, 0xb3263e, 0x2f5ea8, 0x7a4ce0, 0x2f7d44, 0xf2ead8][(i + r * 2) % 6];
      if ((i + r) % 3 === 0) p.cone(0.13, 0.24, { at: [x, y + 0.12, -0.8], rot: [0, 0.78, 0], color: PAL.goldLight, mat: "metal", seg: 4 });
      else if ((i + r) % 3 === 1) { p.cyl(0.07, 0.06, 0.16, { at: [x, y + 0.08, -0.8], color: tone, mat: "gloss", seg: 10 }); p.torus(0.04, 0.014, { at: [x + 0.08, y + 0.09, -0.8], color: tone, seg: 8, tubeSeg: 4 }); }
      else { p.sphere(0.1, { at: [x, y + 0.13, -0.8], color: 0xbfe8ff, mat: "gloss", seg: 10 }); p.cyl(0.08, 0.09, 0.06, { at: [x, y + 0.03, -0.8], color: tone, seg: 10 }); }
    }
  }
  p.block(4, 0.86, 0.6, { at: [0, 0, 0.75], color: 0x6a4428, mat: "satin", bevel: 0.04 });
  p.box(4.1, 0.07, 0.74, { at: [0, 0.9, 0.75], color: 0x15101a, mat: "lacquer", bevel: 0.02 });
  for (let i = 0; i < 6; i += 1) p.box(0.52, 0.5, 0.03, { at: [-1.62 + i * 0.65, 0.46, 1.06], color: i % 2 ? c : c2, mat: "satin", bevel: 0.01 });
  for (let i = 0; i < 9; i += 1) p.group({ at: [-1.7 + i * 0.32, 0.94, 0.72 + (i % 2) * 0.12] }, () => { if (i % 3) p.block(0.18, 0.05 + (i % 4) * 0.03, 0.13, { color: [0xb3263e, 0x2f5ea8, 0xe2ac4a][i % 3], bevel: 0.01 }); else p.cone(0.1, 0.18, { at: [0, 0.09, 0], rot: [0, 0.78, 0], color: 0x15101c, mat: "lacquer", seg: 4 }); });
  p.block(0.36, 0.26, 0.3, { at: [1.6, 0.93, 0.72], color: 0x2a2430, mat: "gloss", bevel: 0.04 });
  p.mirror((s) => { p.post(0.05, 2.7, { at: [s * 1.95, 0, 1.05], color: PAL.gold, mat: "metal", seg: 10 }); for (let i = 0; i < 4; i += 1) p.box(0.36, 0.3, 0.02, { at: [s * 1.96, 1.2 + i * 0.32, 0.4 - i * 0.02], rot: [0, HALF, 0], color: [0xb3263e, 0x2fb6b4, 0xe2ac4a, 0xf2ead8][i], mat: "fabric", bevel: 0 }); });
  // Striped awning slopes to the street; scallops along its lip.
  for (let i = 0; i < 9; i += 1) {
    const x = -1.92 + i * 0.48; const color = i % 2 ? c2 : c;
    p.box(0.48, 0.05, 2.35, { at: [x, 2.72, 0.12], rot: [0.17, 0, 0], color, mat: "fabric", bevel: 0 });
    p.cyl(0.24, 0.24, 0.03, { at: [x, 2.46, 1.29], rot: [HALF, 0, 0], color, mat: "fabric", seg: 14 });
  }
  // The board stands on the front lip, where it covers neither the vendor nor whoever walks behind the stall.
  p.box(2.9, 0.48, 0.1, { at: [0, 2.84, 1.2], color: 0x1a1230, mat: "gloss", bevel: 0.04 }); p.box(3, 0.05, 0.14, { at: [0, 3.1, 1.2], color: PAL.gold, mat: "metal", bevel: 0.01 });
  p.picture(2.7, 0.4, { key: `stand-${text}`, at: [0, 2.84, 1.26], res: 512, boost: 1.4, draw: lettering([text], { bg: "#1a1230" }) });
  p.halo({ at: [0, 2.1, 0.9], color: 0xffc27a, size: 4, alpha: 0.18 });
  p.light({ at: [0, 2.95, 1.7], color: 0xffcf8a, intensity: 5, distance: 5.5, halo: 0 });
});

/** Jackal-headed guard with a lit staff, 3.4 high on a black plinth. Faces +Z. */
defineProp("stripAnubis", (p) => {
  const b = { color: 0x1b1822, mat: "lacquer" }; const g = { color: PAL.goldLight, mat: "metal" };
  p.block(1, 0.5, 1, { color: SANDSTONE, mat: "satin", bevel: 0.06 }); p.box(1.06, 0.07, 1.06, { at: [0, 0.52, 0], ...g, bevel: 0.02 });
  p.group({ at: [0, 0.55, 0] }, () => {
    p.mirror((s) => { p.cyl(0.13, 0.1, 0.86, { at: [s * 0.16, 0.45, s * 0.05], ...b, seg: 12 }); p.box(0.17, 0.09, 0.36, { at: [s * 0.16, 0.05, s * 0.05 + 0.07], ...b, bevel: 0.03 }); p.sphere(0.17, { at: [s * 0.36, 1.82, 0], ...b, seg: 12 }); p.torus(0.12, 0.035, { at: [s * 0.4, 1.6, 0], rot: [HALF, 0, 0], ...g, seg: 14 }); });
    p.lathe([[0.001, 0], [0.33, 0], [0.24, 0.34], [0.22, 0.42], [0.001, 0.44]], { at: [0, 0.72, 0], color: PAL.goldLight, mat: "satin", seg: 18 }); p.box(0.16, 0.5, 0.05, { at: [0, 0.94, 0.27], rot: [-0.18, 0, 0], color: LAPIS, mat: "satin", bevel: 0.02 });
    p.lathe([[0.001, 0], [0.22, 0], [0.24, 0.2], [0.34, 0.5], [0.3, 0.68], [0.12, 0.78], [0.001, 0.8]], { at: [0, 1.14, 0], scale: [1, 1, 0.72], ...b, seg: 18 });
    for (let i = 0; i < 3; i += 1) p.torus(0.3 - i * 0.06, 0.04, { at: [0, 1.8 + i * 0.055, 0.02], rot: [HALF + 0.25, 0, 0], scale: [1, 0.8, 1], color: i % 2 ? LAPIS : PAL.goldLight, mat: "satin", seg: 18 });
    p.sphere(0.2, { at: [0, 2.16, 0], ...b, seg: 14 }); p.box(0.17, 0.15, 0.36, { at: [0, 2.12, 0.25], rot: [0.12, 0, 0], ...b, bevel: 0.05, seg: 3 }); p.sphere(0.04, { at: [0, 2.13, 0.43], ...g, seg: 8 });
    p.mirror((s) => { p.extrude([[-0.08, 0], [0.08, 0], [0.02, 0.44]], 0.05, { at: [s * 0.11, 2.26, -0.02], rot: [0, 0, s * -0.12], ...b, bevel: 0.01 }); p.sphere(0.03, { at: [s * 0.1, 2.2, 0.16], color: 0xffb43a, mat: "glow", boost: 2.4, seg: 8 }); p.box(0.1, 0.5, 0.22, { at: [s * 0.2, 1.98, -0.04], rot: [0, 0, s * 0.12], color: LAPIS, mat: "satin", bevel: 0.03 }); for (let i = 0; i < 4; i += 1) p.box(0.108, 0.04, 0.23, { at: [s * (0.21 + i * 0.012), 2.14 - i * 0.12, -0.04], rot: [0, 0, s * 0.12], ...g, bevel: 0 }); });
    p.capsule(0.075, 0.5, { at: [-0.42, 1.46, 0.02], ...b, seg: 10 }); p.capsule(0.075, 0.28, { at: [0.42, 1.56, 0.04], rot: [-0.3, 0, 0], ...b, seg: 10 }); p.capsule(0.065, 0.3, { at: [0.44, 1.42, 0.28], rot: [HALF - 0.2, 0, 0], ...b, seg: 10 });
    p.post(0.03, 2.5, { at: [0.45, 0, 0.46], ...g, seg: 8 }); p.sphere(0.11, { at: [0.45, 2.58, 0.46], color: 0x7de8ff, mat: "glow", boost: 1.8, seg: 12 }); p.torus(0.17, 0.025, { at: [0.45, 2.58, 0.46], arc: Math.PI * 1.5, rot: [0, 0, 0.8 + Math.PI], ...g, seg: 16 }); p.halo({ at: [0.45, 2.58, 0.6], color: 0x6ad8ff, size: 2, alpha: 0.4 });
  });
}, { solid: [1, 1] });

/** Wind-blown sand heaped against something, `w` wide; `fall` pours more onto it from that height. */
defineProp("stripDrift", (p, { w = 3, d = 1.6, h = 0.45, c = 0xe2b878, fall = 0 }) => {
  p.grounding = 0; if (fall) for (const [r, a] of [[0.2, 0.3], [0.1, 0.42]]) p.beam({ at: [0, fall, 0], r0: 0.07, r1: r, h: fall, color: 0xf0c078, alpha: a, seg: 10 }); p.sphere(1, { at: [0, -0.1, 0], scale: [w / 2, h, d / 2], color: 0xb98a50, grad: c, mat: "fabric", seg: 26 }); p.sphere(1, { at: [w * 0.24, -0.08, d * 0.2], scale: [w * 0.3, h * 0.6, d * 0.42], color: 0xb98a50, grad: c, mat: "fabric", seg: 20 });
});

/** Siege engine on its lunch break: a catapult loaded with a watermelon. Throws toward +X. */
defineProp("stripCatapult", (p) => {
  const wood = { color: 0x7a5230, mat: "satin", bevel: 0.03 };
  p.mirror((s) => { p.box(2.6, 0.18, 0.18, { at: [0, 0.42, s * 0.55], ...wood }); for (const x of [-0.95, 0.95]) p.group({ at: [x, 0.42, s * 0.76], rot: [HALF, 0, 0] }, () => { p.torus(0.36, 0.06, { rot: [HALF, 0, 0], color: 0x5a3820, seg: 22 }); p.radial(6, 0.18, () => p.box(0.05, 0.05, 0.36, { color: 0x8a5a34, bevel: 0 })); p.cyl(0.09, 0.09, 0.14, { color: 0x3a343c, mat: "metal", seg: 10 }); }); p.box(0.16, 1.5, 0.16, { at: [0.42, 1.1, s * 0.55], ...wood }); p.box(0.12, 1.3, 0.12, { at: [0, 0.98, s * 0.55], rot: [0, 0, -0.72], ...wood }); });
  for (const x of [-1.15, 1.15]) p.box(0.16, 0.16, 1.2, { at: [x, 0.42, 0], ...wood }); p.box(0.2, 0.2, 1.3, { at: [0.42, 1.82, 0], ...wood }); p.cyl(0.13, 0.13, 1.1, { at: [0.3, 0.56, 0], rot: [HALF, 0, 0], color: 0xc8a878, mat: "fabric", seg: 12 });
  p.move({ at: [0.3, 0.56, 0] }, (m) => { m.box(1.9, 0.13, 0.13, { at: [-0.8, 0.1, 0], ...wood }); m.lathe([[0.001, 0], [0.2, 0.04], [0.32, 0.18], [0.28, 0.18], [0.001, 0.08]], { at: [-1.75, 0.14, 0], color: 0x5a3820, seg: 16 }); m.sphere(0.25, { at: [-1.75, 0.42, 0], scale: [1.15, 1, 1], color: 0x3f8a4a, mat: "gloss", seg: 14 }); m.radial(6, 0.2, () => m.box(0.04, 0.34, 0.12, { at: [0, 0.42, 0.02], color: 0x1f5a34, bevel: 0.01 })); }, (o, t, i) => { const k = (t * 0.12 + i * 0.3) % 1; o.rotation.z = k < 0.9 ? -Math.sin(k * 18) * 0.02 : -Math.sin(((k - 0.9) / 0.1) * Math.PI) * 0.5; });
}, { solid: [3.4, 1.8] });

/** Glowing glass pyramid that sits in a pool, on a lit plinth. */
defineProp("poolPyramid", (p, { s = 1 }) => {
  p.grounding = 0;
  p.block(2.3 * s, 0.5, 2.3 * s, { at: [0, -0.4, 0], color: 0x9a7a4c, mat: "satin", bevel: 0.05 });
  p.box(2.36 * s, 0.05, 2.36 * s, { at: [0, 0.1, 0], color: 0xffc878, mat: "glow", boost: 1.4, bevel: 0 });
  p.cyl(0.001, 1.38 * s, 1.7 * s, { at: [0, 0.12 + 0.85 * s, 0], rot: [0, Math.PI / 4, 0], color: 0xffd79a, mat: "glass", seg: 4 });
  p.cyl(0.001, 0.66 * s, 0.9 * s, { at: [0, 0.12 + 0.45 * s, 0], rot: [0, Math.PI / 4, 0], color: 0xffa83a, grad: 0xfff0c0, mat: "glow", boost: 1.25, seg: 4 });
  for (let i = 0; i < 4; i += 1) { const a = Math.PI / 4 + i * HALF; p.tube([[Math.sin(a) * 1.38 * s, 0.14, Math.cos(a) * 1.38 * s], [0, 0.12 + 1.7 * s, 0]], 0.03, { color: PAL.gold, mat: "metal", steps: 1 }); }
  p.radial(4, 1.55 * s, () => { for (const x of [-0.6, 0, 0.6]) p.tube([[x * s, -0.1, 0.35], [x * s, 0.5, 0.2], [x * s, 0.6, 0], [x * s, 0.16, -0.24]], 0.02, { color: 0xbff4ff, mat: "glow", boost: 0.9, seg: 5, steps: 10 }); });
  p.light({ at: [0, 3, 0.4], color: 0xffb860, intensity: 5, distance: 5.5, halo: 3.6, haloAlpha: 0.16 });
});

/** Café parasol over a small round table with two chairs. */
defineProp("stripParasol", (p, { c = 0x2fb6b4, c2 = 0xf6ead0 }) => {
  p.lathe([[0.001, 0], [0.26, 0], [0.26, 0.04], [0.04, 0.1], [0.035, 2.3], [0.001, 2.34]], { color: PAL.goldDeep, mat: "metal", seg: 12 });
  p.cyl(0.46, 0.46, 0.05, { at: [0, 0.72, 0], color: 0xf2e6cc, mat: "gloss", seg: 24 });
  p.mirror((s) => { p.group({ at: [s * 0.82, 0, 0.05], rot: [0, -s * HALF, 0] }, () => { p.box(0.44, 0.06, 0.42, { at: [0, 0.42, 0], color: c, mat: "satin", bevel: 0.02 }); p.box(0.44, 0.4, 0.05, { at: [0, 0.7, -0.2], rot: [-0.1, 0, 0], color: c, mat: "satin", bevel: 0.02 }); for (const x of [-0.18, 0.18]) for (const z of [-0.17, 0.17]) p.post(0.016, 0.4, { at: [x, 0, z], color: PAL.goldDeep, mat: "metal", seg: 6 }); }); p.cyl(0.045, 0.035, 0.13, { at: [s * 0.2, 0.81, 0.08], color: s > 0 ? 0xffa04a : 0xf25c8a, mat: "gloss", seg: 8 }); });
  p.cone(1.16, 0.44, { at: [0, 2.22, 0], color: c, mat: "fabric", seg: 8 });
  p.radial(8, 0.62, (i) => { if (i % 2) p.box(0.5, 0.012, 1, { at: [0, 2.25, -0.06], rot: [0.37, 0, 0], color: c2, mat: "fabric", bevel: 0 }); }, { start: Math.PI / 8 });
  p.sphere(0.06, { at: [0, 2.48, 0], color: PAL.gold, mat: "metal", seg: 8 });
});

// ─── Excalibur ─────────────────────────────────────────────────────────────

const CASTLE = 0xece5d4;
const CREAM = 0xdfcfac;
/** The grey-beige stone of the bridge and the great round tower. */
const ASHLAR = 0xb9ac97;
const ROOF_RED = 0xc4201c;
const ROOF_BLUE = 0x1a5cc4;
const ROOF_GOLD = 0xd9a02a;
const ROOFS = [ROOF_RED, ROOF_BLUE, ROOF_GOLD, 0x6b3a8c];
/** Garden lamps at the foot of the walls, and small ones under each parapet. */
const uplit = (x, y, z, nx, ny, nz) => (ny > 0.6 ? 0.08 : (0.26 + 0.42 * Math.exp(-Math.max(0, y) * 0.34) + (ny < -0.3 ? 0.2 : 0)) * (0.66 + 0.4 * Math.max(0, nx * 0.5 + nz * 0.86)));

/** Outline of a low pointed (four-centred) arch, `w` wide and `h` high to its point; `rise` is how much of that is arch. */
const pointed = (w, h, rise = w * 0.34) => {
  const half = [[0.5, 0], [0.485, 0.34], [0.43, 0.58], [0.34, 0.74], [0, 1]].map(([x, y]) => [x * w, h - rise + y * rise]);
  return [[-w / 2, 0], [w / 2, 0], ...half, ...half.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
};

/** A slender cone with a swept eave, rows of small bulbs climbing round it, a gold tip and a gilt cross. Stands on its own foot. */
function spire(p, r, h, c) {
  const foot = c === ROOF_BLUE ? 0x4f9ff0 : c;
  p.lathe([[r * 0.2, -0.02], [r * 1.12, 0], [r * 0.99, h * 0.045], [r * 0.86, h * 0.13], [r * 0.72, h * 0.27]], { color: foot, grad: c, mat: "satin", seg: 20 }); p.lathe([[r * 0.72, h * 0.27], [r * 0.36, h * 0.63], [0.012, h]], { color: c, mat: "satin", seg: 20 });
  // Seams between the courses of tiles.
  for (let i = 1; i < 5; i += 1) { const y = h * (0.13 + i * 0.13); p.torus(r * 0.86 * (1 - (y / h - 0.13) / 0.87) + 0.004, 0.012, { at: [0, y, 0], rot: [HALF, 0, 0], color: c, mat: "matte", seg: 16, tubeSeg: 3 }); }
  const rows = Math.max(5, Math.round(h * 2.1)); const round = 9;
  for (let k = 0; k < rows; k += 1) {
    const u = 0.06 + (k / rows) * 0.76; const rr = r * 0.98 * (1 - u) + 0.03;
    for (let i = 0; i < (rr < r * 0.45 ? 5 : round); i += 1) { const a = (i / (rr < r * 0.45 ? 5 : round)) * Math.PI * 2 + k * 0.24; p.sphere(0.026, { at: [Math.sin(a) * rr, u * h, Math.cos(a) * rr], color: 0xfff4e0, mat: "glow", boost: 1.9, seg: 4 }); }
  }
  p.cone(r * 0.2, h * 0.2, { at: [0, h * 0.93, 0], color: PAL.goldDeep, mat: "metal", seg: 10 });
  const s = Math.max(0.1, r * 0.17); const gilt = { color: PAL.goldLight, mat: "metal", seg: 7 };
  p.group({ at: [0, h * 1.02, 0] }, () => { p.post(0.022, s * 4.4, { ...gilt }); p.sphere(s * 0.5, { at: [0, s * 0.7, 0], ...gilt }); p.sphere(s * 0.42, { at: [0, s * 4.6, 0], ...gilt }); p.radial(4, s * 0.85, () => p.sphere(s * 0.42, { at: [0, s * 2.7, 0], ...gilt })); p.box(s * 2, 0.03, 0.03, { at: [0, s * 2.7, 0], ...gilt, bevel: 0 }); p.box(0.03, 0.03, s * 2, { at: [0, s * 2.7, 0], ...gilt, bevel: 0 }); });
}

/** Round tower with a corbelled head; `roof` null leaves it open and crenellated. `fins` buttresses stand round its foot. */
function turret(p, { at = [0, 0, 0], r = 0.8, h = 5, roof = ROOF_RED, seg = 18, c = CASTLE, fins = 0, tall = 3 }) {
  p.group({ at }, () => {
    const m = { color: c, mat: "satin" };
    p.cyl(r * 0.96, r * 1.02, h, { at: [0, h / 2, 0], ...m, color: c === CASTLE ? CREAM : c, grad: c, seg });
    p.cyl(r * 1.1, r * 1.16, 0.22, { at: [0, 0.11, 0], ...m, seg }); p.cyl(r * 1.03, r * 1.09, 0.07, { at: [0, 0.255, 0], ...m, seg });
    // The head flares out over a ring of fluted corbels.
    p.lathe([[r * 0.96, h - r * 0.8], [r * 1.02, h - r * 0.66], [r * 1.08, h - r * 0.3], [r * 1.24, h - r * 0.04], [r * 1.24, h + r * 0.1], [r * 1.3, h + r * 0.1], [r * 1.3, h + r * 0.24], [r * 1.18, h + r * 0.24]], { ...m, seg: seg + 4 });
    p.radial(roof ? 14 : 10, r * 1.13, () => { p.box(r * 0.14, r * 0.62, r * 0.2, { at: [0, h - r * 0.36, 0], rot: [0.24, 0, 0], ...m, bevel: 0 }); if (!roof) p.box(r * 0.2, r * 0.18, r * 0.16, { at: [0, h - r * 0.62, -r * 0.06], ...m, bevel: 0 }); });
    if (roof) p.group({ at: [0, h + r * 0.24, 0] }, () => spire(p, r * 1.12, r * tall, roof));
    else { p.cyl(r * 1.3, r * 1.3, r * 0.34, { at: [0, h + r * 0.4, 0], ...m, seg: seg + 4 }); p.radial(9, r * 1.17, () => { p.box(r * 0.46, r * 0.48, r * 0.24, { at: [0, h + r * 0.78, 0], ...m, bevel: 0.02 }); p.box(r * 0.5, r * 0.07, r * 0.3, { at: [0, h + r * 1.03, 0], ...m, bevel: 0 }); }); }
    p.radial(fins, r * 1.02, () => p.extrude([[0, 0], [r * 0.72, 0], [r * 0.62, h * 0.12], [0, h * 0.46]], r * 0.22, { rot: [0, -HALF, 0], ...m }));
    // Pointed niches, a few with a lamp in them.
    for (let k = 0; k < Math.floor((h - 1.4) / 1.3); k += 1) for (const a of k % 2 ? [0.7, -0.7] : [0]) p.group({ rot: [0, a, 0] }, () => { p.extrude(pointed(r * 0.4, 0.66), 0.05, { at: [0, 1.32 + k * 1.3, r * 0.985], ...m }); p.extrude(pointed(r * 0.24, 0.52), 0.05, { at: [0, 1.36 + k * 1.3, r * 1.005], color: k % 2 ? 0x5a4c40 : 0xffc27a, mat: k % 2 ? "matte" : "window" }); });
  });
}

/** Merlons along X on top of a wall at `y`: tapered, capped, over a string course that steps out. */
function merlons(p, w, y, d, c, size = 0.42) {
  const m = { color: c, mat: "satin", bevel: 0 };
  [[0.06, 0.07, -0.3], [0.14, 0.07, -0.21], [0.22, 0.1, -0.11]].forEach(([out, h, at]) => p.box(w + 0.02, h, d + out, { at: [0, y + at, 0], ...m }));
  const n = Math.max(2, Math.round(w / (size * 1.75)));
  for (let i = 0; i < n; i += 1) { const x = -w / 2 + ((i + 0.5) / n) * w; p.block(size, size * 0.94, 0.26, { at: [x, y, d / 2 - 0.04], ...m }); p.block(size + 0.07, 0.07, 0.34, { at: [x, y + size * 0.94, d / 2 - 0.04], ...m }); }
}
/** Joints of large smooth blocks on a wall face at `z`, over `[y0, y1]`. */
function courses(p, w, y0, y1, z, c, gap = 0.52) {
  const line = { color: c, mat: "matte", bevel: 0 }; const n = Math.round((y1 - y0) / gap); if (n < 1) return;
  for (let k = 0; k <= n; k += 1) { const y = y0 + (k / n) * (y1 - y0); p.box(w, 0.018, 0.012, { at: [0, y, z], ...line }); if (k < n) for (let x = -w / 2 + (k % 2 ? 0.7 : 0.25) + p.rand() * 0.3; x < w / 2 - 0.2; x += 1.05 + p.rand() * 0.5) p.box(0.016, (y1 - y0) / n, 0.012, { at: [x, y + (y1 - y0) / n / 2, z], ...line }); }
}
/** Crenellated curtain wall along X, with a row of small pointed niches under the parapet. */
function rampart(p, w, h, d, at = [0, 0, 0], c = CASTLE, { niches = true, joints = false } = {}) {
  p.group({ at }, () => {
    p.block(w, h, d, { color: c === CASTLE ? CREAM : c, grad: c, mat: "satin", bevel: 0 });
    p.block(w + 0.04, 0.24, d + 0.14, { color: c, mat: "satin", bevel: 0 });
    if (joints) courses(p, w, 0.3, h - 0.4, d / 2 + 0.003, c === CASTLE ? 0xcdbf9f : 0x978b78);
    merlons(p, w, h, d, c);
    if (niches) { const n = Math.max(1, Math.round(w / 1.15)); for (let i = 0; i < n; i += 1) { const x = -w / 2 + ((i + 0.5) / n) * w; p.extrude(pointed(0.3, 0.42), 0.05, { at: [x, h - 0.92, d / 2], color: c, mat: "satin" }); p.extrude(pointed(0.19, 0.32), 0.05, { at: [x, h - 0.89, d / 2 + 0.01], color: 0x6a5c4c, mat: "matte" }); } }
  });
}

/** Wide low arch in a wall face at `z`: warm light within, stone laid in steps over it, quoins, and the teeth of a portcullis. */
function gateArch(p, { w = 3.2, h = 2.6, z = 0, c = CASTLE, teeth = true, arcade = false }) {
  const rise = w * 0.24; const stone = { color: c, mat: "satin", bevel: 0.012 };
  p.extrude(pointed(w, h, rise), 0.03, { at: [0, 0, z], color: 0xa8683a, grad: 0xffd9a0, mat: "window" });
  p.mirror((s) => {
    // A studded oak leaf stands open inside, under a lamp.
    p.box(w * 0.2, h * 0.62, 0.04, { at: [s * w * 0.36, h * 0.31, z + 0.03], color: 0x5a3018, grad: 0x7a4424, mat: "satin", bevel: 0 });
    for (let i = 0; i < 6; i += 1) p.sphere(0.025, { at: [s * w * (0.33 + (i % 2) * 0.07), h * (0.12 + Math.floor(i / 2) * 0.19), z + 0.055], color: 0x2a2024, mat: "metal", seg: 5 });
    p.box(0.05, h * 0.62, 0.05, { at: [s * w * 0.255, h * 0.31, z + 0.03], ...stone, bevel: 0 });
    for (let k = 0; k * 0.36 < h - rise - 0.1; k += 1) p.block(k % 2 ? 0.3 : 0.48, 0.34, 0.12, { at: [s * (w / 2 + (k % 2 ? 0.13 : 0.22)), k * 0.36, z + 0.03], ...stone });
    const n = 5; const foot = (x) => { const u = Math.min(1, x / (w / 2)); const line = [[0, 1], [0.68, 0.74], [0.86, 0.58], [0.97, 0.34], [1, 0]]; let i = 0; while (i < 3 && u > line[i + 1][0]) i += 1; const [a, b] = [line[i], line[i + 1]]; return h - rise + rise * (a[1] + ((u - a[0]) / (b[0] - a[0])) * (b[1] - a[1])); };
    for (let i = 0; i < n; i += 1) { const x0 = (i / n) * (w / 2 + 0.26); const x1 = ((i + 1) / n) * (w / 2 + 0.26); const y = foot(x0) - 0.02; const low = foot(x1); p.extrude([[x0, y], [x0, y + 0.42], [x1, y + 0.42], [x1, low]].map(([x, yy]) => [s * x, yy]), 0.14, { at: [0, 0, z + 0.03], color: c, mat: "satin" }); }
  });
  if (teeth) { const n = Math.round(w / 0.3); for (let i = 0; i < n; i += 1) { const x = -w / 2 + ((i + 0.5) / n) * w; const top = h - rise * (0.3 + Math.abs(x / w) * 1.1); const iron = { color: 0x241c20, mat: "metal" }; p.box(0.06, 0.5, 0.05, { at: [x, top - 0.12, z + 0.06], ...iron, bevel: 0 }); p.cone(0.05, 0.14, { at: [x, top - 0.43, z + 0.06], rot: [Math.PI, 0, 0], ...iron, seg: 4 }); } for (const y of [0.16, 0.32]) p.box(w * 0.86, 0.045, 0.045, { at: [0, h - rise * 0.95 - y + 0.12, z + 0.06], color: 0x241c20, mat: "metal", bevel: 0 }); }
  if (arcade) blindArcade(p, w, 0.62, z + 0.05, c);
}

/** A parapet of small blind pointed arches along X, `h` high, its back on `z`. */
function blindArcade(p, w, h, z, c = CASTLE) {
  const m = { color: c, mat: "satin", bevel: 0 }; const n = Math.round(w / 0.27); const u = w / n;
  p.box(w, h, 0.05, { at: [0, h / 2, z - 0.05], color: 0x74675a, mat: "matte", bevel: 0 }); p.box(w + 0.04, 0.1, 0.2, { at: [0, 0.05, z], ...m }); p.box(w + 0.04, 0.09, 0.22, { at: [0, h, z], ...m });
  for (let i = 0; i <= n; i += 1) p.box(0.065, h, 0.09, { at: [-w / 2 + i * u, h / 2, z], ...m });
  for (let i = 0; i < n; i += 1) p.mirror((s) => p.extrude([[0, h - 0.05], [s * u / 2, h - 0.05], [s * u / 2, h - 0.34], [s * u * 0.3, h - 0.2]], 0.07, { at: [-w / 2 + (i + 0.5) * u, 0, z], color: c, mat: "satin" }));
}
defineProp("castleRail", (p, { w = 4, h = 0.72 }) => { p.flood = uplit; blindArcade(p, w, h, 0, CASTLE); merlons(p, w, h + 0.36, 0.2, CASTLE, 0.3); });

/** The white castle with its thicket of coloured turrets. About 24 wide, 10 high. */
defineProp("excaliburCastle", (p) => {
  p.grounding = 0.2; p.flood = uplit;
  rampart(p, 24, 2.7, 1.6, [0, 0, 0]); rampart(p, 15, 4.3, 3, [0, 0, -2.6]); rampart(p, 7, 5.6, 3, [0, 0, -4]);
  [[-11.8, 0.1, 0.95, 3.9, null], [-7.8, 0.4, 0.8, 3.3, ROOF_BLUE], [-3.2, 0.5, 1.2, 4.2, null], [3.2, 0.5, 0.95, 4, ROOF_RED], [7.8, 0.4, 0.8, 3.3, ROOF_RED], [11.8, 0.1, 0.95, 3.9, null], [-6.6, -1.9, 0.85, 5.3, ROOF_RED], [6.6, -1.9, 0.85, 5.3, ROOF_BLUE], [-2.3, -2.2, 0.62, 6, ROOF_GOLD], [2.3, -2.2, 0.62, 6, ROOF_GOLD], [0, -3.6, 1.1, 6.6, ROOF_RED], [-4.4, -4.4, 0.7, 6.2, ROOF_BLUE], [4.4, -4.4, 0.7, 6.2, ROOF_RED]]
    .forEach(([x, z, r, h, roof]) => turret(p, { at: [x, 0, z], r, h, roof, c: x === -3.2 ? ASHLAR : CASTLE }));
  gateArch(p, { w: 3.6, h: 2.3, z: 0.81 });
  p.picture(4.8, 0.6, { key: "excalibur-name", at: [0, 3.2, -1.05], res: 640, boost: 1.6, transparent: true, draw: lettering(["EXCALIBUR"], { bg: null, fg: "#fff6e4" }) });
  for (const x of [-9, -4, 4, 9]) p.halo({ at: [x, 0.6, 1.8], color: 0xffe2b8, size: 3.6, alpha: 0.24 });
  p.light({ at: [0, 3.2, 4.4], color: 0xffe0b8, intensity: 8, distance: 8, halo: 0 });
});

/** Gatehouse to walk into: the great buttressed tower on one side, a blue spire on the other, and a drawbridge over `len` tiles of moat. */
defineProp("castleGate", (p, { text = "EXCALIBUR", len = 3 }) => {
  p.flood = uplit;
  rampart(p, 4.3, 3.7, 1.1, [-0.05, 0, -0.75], ASHLAR, { niches: false });
  gateArch(p, { w: 3, h: 2.5, z: -0.18, c: ASHLAR });
  turret(p, { at: [-3.1, 0, -0.75], r: 1.05, h: 4.4, roof: null, c: ASHLAR, fins: 9, seg: 24 });
  turret(p, { at: [1.95, 0, -1.6], r: 0.52, h: 4.8, roof: ROOF_BLUE, tall: 4 });
  turret(p, { at: [-1.5, 0, -2.6], r: 0.74, h: 5.6, roof: ROOF_RED, tall: 3.5 }); turret(p, { at: [1, 0, -3], r: 0.56, h: 5.2, roof: ROOF_GOLD, tall: 4 });
  p.flood = null;
  p.mirror((s) => {
    p.tube([[s * 1.32, 2.2, -0.1], [s * 1.32, 1, len * 0.45], [s * 1.32, 0.16, len - 0.25]], 0.035, { color: 0x3a343c, mat: "metal", steps: 10 });
    p.box(0.12, 0.12, len, { at: [s * 1.42, 0.09, len / 2], color: 0x3a2418, mat: "satin", bevel: 0.02 });
    p.halo({ at: [s * 1.85, 0.5, 0.3], color: 0xfff0d8, size: 2, alpha: 0.4, night: true });
  });
  p.picture(3.4, 0.46, { key: `gate-${text}`, at: [0, 3.06, -0.19], res: 320, boost: 1.5, transparent: true, draw: lettering([text], { bg: null, fg: "#fff6e4" }) });
  for (let i = 0; i < len * 4; i += 1) p.box(2.8, 0.07, 0.225, { at: [0, 0.05, 0.125 + i * 0.25], color: i % 2 ? 0x7a4e2c : 0x8a5a34, mat: "satin", bevel: 0.012 });
  p.light({ at: [0, 2.6, 1.6], color: 0xffd8a8, intensity: 6, distance: 5.5, halo: 0 });
});

/** Loose dry gravel: reddish brown, every stone its own shade. */
const GRAVEL = (ctx, w, h) => { ctx.fillStyle = "#8a5a44"; ctx.fillRect(0, 0, w, h); for (let i = 0; i < (w * h) / 26; i += 1) { const t = hash2(i, 3); ctx.fillStyle = t < 0.45 ? `rgba(66,36,28,${0.25 + t})` : t < 0.8 ? `rgba(176,122,94,${t * 0.75})` : `rgba(226,190,160,${t * 0.62})`; const s = 1.4 + hash2(i, 4) * 2.6; ctx.beginPath(); ctx.ellipse(hash2(i, 1) * w, hash2(i, 2) * h, s, s * 0.7, hash2(i, 5) * 3, 0, 7); ctx.fill(); } };
/** Clipped column of cypress, `h` high. */
function cypress(p, at, h = 3.4, r = 0.36) {
  const { flood } = p; p.flood = (x, y) => 0.85 * Math.exp(-Math.max(0, y) * 0.55);
  p.group({ at }, () => { p.post(0.07, 0.4, { color: 0x5a4030, mat: "matte", seg: 6 }); for (let i = 0; i < 6; i += 1) { const u = i / 5; p.blobby(r * [0.86, 1.04, 1, 0.84, 0.6, 0.32][i], { at: [(p.rand() - 0.5) * 0.05, h * (0.13 + u * 0.76), 0], scale: [1, (h * 0.15) / r / [0.86, 1.04, 1, 0.84, 0.6, 0.32][i] * 1.02, 1], color: 0x16381f, grad: 0x3c6a38, mat: "leaf", rough: 0.3, detail: 2 }); } });
  p.flood = flood;
}
defineProp("cypress", (p, { h = 3.4 }) => cypress(p, [0, 0, 0], h));

/** Dry garden under the castle walls: gravel in a red kerb, agaves, yellow brush, and cypresses along the back. `lamps` are little step lights. */
defineProp("castleGarden", (p, { w = 6, d = 2, trees = 0, kerb = true, plants = 1, lamps = 0 }) => {
  p.grounding = 0; p.flood = (x, y, z, nx, ny) => 0.42 * Math.exp(-y * 0.9) * (ny > 0.8 ? 0.4 : 1);
  p.box(w, 0.08, d, { at: [0, 0, 0], color: 0x7a4e3c, mat: "matte", bevel: 0 });
  p.picture(w, d, { key: "gravel", at: [0, 0.045, 0], rot: [-HALF, 0, 0], res: Math.round(w * 90), lit: true, finish: { roughness: 1 }, draw: GRAVEL });
  if (kerb) { const red = { color: 0xb3221c, mat: "satin", bevel: 0.03 }; p.block(w + 0.3, 0.15, 0.16, { at: [0, 0, d / 2 + 0.07], ...red }); p.mirror((s) => p.block(0.16, 0.15, d, { at: [s * (w / 2 + 0.07), 0, 0], ...red })); }
  const spot = (z) => [(p.rand() - 0.5) * (w - 0.7), 0.05, z ?? (p.rand() - 0.4) * (d - 0.6)];
  for (let i = 0; i < Math.round(w * 0.7 * plants); i += 1) { const at = spot(); leaves(p, { at, n: 13, len: 0.42 + p.rand() * 0.3, w: 0.1, lift: 0.9, c: 0x6f8f7c, tip: 0xc3d2a4 }); }
  for (let i = 0; i < Math.round(w * 0.9 * plants); i += 1) { const [x, , z] = spot(); const dry = i % 2; p.blobby(0.2 + p.rand() * 0.14, { at: [x, 0.2, z], scale: [1.15, 0.85, 1], color: dry ? 0x5c6428 : 0x2c5a30, grad: dry ? 0xa8a03a : 0x5f8f48, mat: "leaf", rough: 0.7, detail: 2 }); if (dry) for (let k = 0; k < 7; k += 1) p.sphere(0.03, { at: [x + (p.rand() - 0.5) * 0.42, 0.36 + p.rand() * 0.1, z + (p.rand() - 0.5) * 0.36], color: 0xf2d23a, seg: 5 }); }
  for (let i = 0; i < Math.round(w * 0.5 * plants); i += 1) { const [x, , z] = spot(); p.blobby(0.1 + p.rand() * 0.12, { at: [x, 0.07, z], scale: [1.3, 0.7, 1], color: 0xa58a72, mat: "matte" }); }
  for (let i = 0; i < trees; i += 1) cypress(p, [-w / 2 + ((i + 0.5) / trees) * w, 0, -d / 2 + 0.45], 3 + p.rand() * 0.9);
  for (let i = 0; i < lamps; i += 1) { const x = -w / 2 + ((i + 0.5) / lamps) * w; p.block(0.2, 0.32, 0.12, { at: [x, 0, d / 2 - 0.2], color: CASTLE, mat: "satin", bevel: 0.02 }); p.box(0.13, 0.06, 0.02, { at: [x, 0.22, d / 2 - 0.13], color: 0xffc878, mat: "window", bevel: 0 }); p.halo({ at: [x, 0.16, d / 2], color: 0xffc070, size: 1.3, alpha: 0.32, night: true }); }
});

/** A stretch of the castle for the edge of a set, `kind` "tall" (spires over a curtain wall), "low" (garden wall with a parapet) or "bridge". */
defineProp("castleRange", (p, { w = 8, kind = "tall", h = 3.2, seed = 0 }) => {
  p.flood = uplit; p.grounding = 0.15;
  if (kind === "low") { rampart(p, w, h, 0.4, [0, 0, 0], CASTLE, { niches: false, joints: true }); return; }
  if (kind === "bridge") { rampart(p, w, h, 0.6, [0, 0, 0], ASHLAR, { joints: true }); gateArch(p, { w: Math.min(4.6, w * 0.5), h: h * 0.62, z: 0.31, c: ASHLAR, arcade: true }); return; }
  rampart(p, w, h, 0.8, [0, 0, 0], CASTLE, { joints: true });
  const row = [[-0.42, 0.1, 0.62, 1.5, ROOF_RED, 3.4], [-0.16, -1.5, 0.86, 3.3, ROOF_BLUE, 3.6], [0.06, -2.7, 0.6, 4.4, ROOF_GOLD, 4.2], [0.2, 0.05, 0.86, 1.2, null, 3], [0.34, -1.8, 0.74, 3, ROOF_RED, 3.6], [0.47, -2.9, 0.9, 1.9, null, 3]];
  row.forEach(([x, z, r, up, roof, tall], i) => turret(p, { at: [(seed % 2 ? -x : x) * w, 0, z], r, h: h + up, roof: roof && [ROOF_RED, ROOF_BLUE, ROOF_GOLD][([ROOF_RED, ROOF_BLUE, ROOF_GOLD].indexOf(roof) + (seed >> 1)) % 3], tall, c: i === 5 ? CASTLE : i === 3 ? ASHLAR : CASTLE }));
});

/** Horse in a caparison, facing +Z; `rider` adds a knight with lance and shield. `gilt` casts it all in gold. */
function charger(p, { coat = 0x5a3420, c = 0xb3263e, c2 = 0xffd35a, rider = false, gilt = false }) {
  const m = (color, mat = "satin") => (gilt ? { color: PAL.gold, mat: "metal" } : { color, mat });
  const skin = m(coat);
  p.capsule(0.36, 0.95, { at: [0, 1.16, 0], rot: [HALF, 0, 0], ...skin, seg: 16 });
  for (const [x, z, a] of [[-0.2, -0.52, 0.1], [0.2, -0.52, -0.2], [-0.2, 0.52, 0.25], [0.2, 0.52, -0.1]]) p.group({ at: [x, 1, z], rot: [a, 0, 0] }, () => { p.cyl(0.13, 0.075, 0.85, { at: [0, -0.4, 0], ...skin, seg: 10 }); p.cyl(0.085, 0.11, 0.14, { at: [0, -0.88, 0], ...m(0x1c1518), seg: 10 }); });
  p.tube([[0, 1.3, 0.5], [0, 1.66, 0.78], [0, 2, 0.94]], 0.2, { ...skin, seg: 12 });
  p.sphere(0.2, { at: [0, 2.05, 1], scale: [0.85, 0.95, 1.1], ...skin, seg: 12 });
  p.capsule(0.125, 0.3, { at: [0, 1.92, 1.24], rot: [2.1, 0, 0], ...skin, seg: 12 });
  p.mirror((s) => { p.cone(0.055, 0.18, { at: [s * 0.1, 2.28, 0.94], ...skin, seg: 8 }); p.sphere(0.03, { at: [s * 0.155, 2.08, 1.1], ...m(0x14100f, "gloss"), seg: 6 }); });
  for (let i = 0; i < 6; i += 1) p.sphere(0.1, { at: [0, 1.5 + i * 0.13, 0.42 + i * 0.09], scale: [0.45, 1, 0.8], ...m(0x1c1518), seg: 8 });
  p.tube([[0, 1.36, -0.78], [0, 1.3, -1], [0, 0.8, -1.06]], 0.09, { ...m(0x1c1518), seg: 8 });
  // Cloth: a flared skirt with a scalloped, trimmed hem.
  p.box(0.86, 0.3, 1.6, { at: [0, 1.4, -0.02], ...m(c, "fabric"), bevel: 0.14, seg: 3 });
  p.mirror((s) => {
    p.box(0.05, 0.72, 1.62, { at: [s * 0.455, 0.98, -0.02], rot: [0, 0, s * 0.09], ...m(c, "fabric"), bevel: 0.02 });
    for (let i = 0; i < 6; i += 1) p.cyl(0.135, 0.135, 0.05, { at: [s * 0.492, 0.62, -0.69 + i * 0.27], rot: [0, 0, HALF + s * 0.09], ...m(i % 2 ? c2 : c, "fabric"), seg: 12 });
    p.box(0.055, 0.07, 1.62, { at: [s * 0.487, 0.68, -0.02], rot: [0, 0, s * 0.09], ...m(c2), bevel: 0 });
    for (const z of [-0.4, 0.35]) p.extrude([[-0.16, 0], [0, 0.2], [0.16, 0], [0, -0.2]], 0.02, { at: [s * 0.49, 1.05, z], rot: [0, HALF, 0], ...m(c2) });
  });
  p.box(0.3, 0.26, 0.3, { at: [0, 2.05, 1.14], rot: [0.4, 0, 0], ...m(c2, "metal"), bevel: 0.07 });
  if (!rider) return;
  const steel = m(0xc4ccd8, "metal");
  p.group({ at: [0, 1.5, -0.12] }, () => {
    p.box(0.44, 0.16, 0.6, { at: [0, 0.03, 0], ...m(0x4a2414, "gloss"), bevel: 0.06 });
    p.capsule(0.22, 0.3, { at: [0, 0.48, 0], ...steel, seg: 14 });
    p.extrude([[-0.2, 0.2], [0.2, 0.2], [0.24, -0.3], [-0.24, -0.3]], 0.02, { at: [0, 0.48, 0.23], ...m(c, "fabric") });
    p.sphere(0.22, { at: [0, 1, 0.02], scale: [0.95, 1.1, 1], ...steel, seg: 16 });
    p.box(0.3, 0.05, 0.06, { at: [0, 1.02, 0.21], color: 0x14100f, bevel: 0 });
    p.tube([[0, 1.22, -0.02], [0, 1.44, -0.12], [0, 1.4, -0.34], [0, 1.2, -0.44]], 0.07, { ...m(c, "fabric") });
    p.mirror((s) => { p.sphere(0.13, { at: [s * 0.28, 0.72, 0], ...steel, seg: 10 }); p.capsule(0.075, 0.3, { at: [s * 0.32, 0.48, 0.14], rot: [-0.9, 0, 0], ...steel, seg: 8 }); p.capsule(0.09, 0.5, { at: [s * 0.42, -0.1, 0.1], rot: [-0.25, 0, s * 0.12], ...steel, seg: 8 }); });
    p.cyl(0.035, 0.06, 2.9, { at: [0.36, 0.5, 0.95], rot: [HALF - 0.12, 0, 0], ...m(c2), seg: 10 });
    for (let i = 0; i < 5; i += 1) p.cyl(0.062 - i * 0.004, 0.066 - i * 0.004, 0.16, { at: [0.36, 0.42 + i * 0.045, 0.1 + i * 0.42], rot: [HALF - 0.12, 0, 0], ...m(c), seg: 10 });
    p.cone(0.15, 0.18, { at: [0.36, 0.47, 0.42], rot: [HALF - 0.12, 0, 0], ...steel, seg: 12 });
    p.extrude([[-0.24, 0.3], [0.24, 0.3], [0.24, -0.02], [0, -0.36], [-0.24, -0.02]], 0.05, { at: [-0.44, 0.5, 0.2], rot: [0, -0.5, 0], ...m(c2), bevel: 0.015 });
  });
}
defineProp("jouster", (p, v) => {
  const { statue = false } = v;
  if (statue) { p.block(1.5, 0.9, 2.6, { color: 0xb8ab94, mat: "satin", bevel: 0.08 }); p.block(1.64, 0.1, 2.74, { at: [0, 0.88, 0], color: PAL.gold, mat: "metal", bevel: 0.03 }); p.halo({ at: [0, 1.4, 1.6], color: 0xffc27a, size: 3.4, alpha: 0.26 }); }
  p.group({ at: [0, statue ? 0.98 : 0.02, 0] }, () => charger(p, { rider: true, gilt: statue, ...v }));
}, { solid: [1.2, 2.6] });

/** Emerald sea serpent rearing out of the moat, 3.4 high; every few seconds it breathes fire toward +Z. */
defineProp("moatDragon", (p, { s: size = 1 }) => {
  p.grounding = 0;
  const c = { color: 0x1f7a4a, grad: 0x4ac07a, mat: "gloss" }; const horn = { color: PAL.goldLight, mat: "metal" }; const flat = { color: 0x2a8a54, mat: "gloss" };
  p.group({ scale: [size, size, size] }, () => {
    p.move({}, (m) => {
      const spine = [[0, -0.7, -0.5], [0, 0.2, -0.75], [0, 1.1, -0.35], [0, 1.9, -0.15], [0, 2.5, 0.05], [0, 2.75, 0.45]];
      m.tube(spine, 0.33, { ...c, seg: 14, steps: 30 }); m.tube(spine.map(([, y, z]) => [0, y - 0.02, z + 0.12]), 0.265, { color: 0xe6d28a, mat: "satin", seg: 12, steps: 30 });
      for (let i = 0; i < 9; i += 1) m.torus(0.27, 0.014, { at: [0, 0.3 + i * 0.25, [-0.6, -0.5, -0.36, -0.24, -0.14, -0.09, -0.02, 0.04, 0.12][i]], rot: [HALF - 0.4, 0, 0], color: 0xb89a4a, seg: 14, tubeSeg: 4 });
      for (let i = 0; i < 9; i += 1) m.extrude([[-0.15, 0], [0.15, 0], [-0.08, 0.34 - Math.abs(i - 5) * 0.03]], 0.05, { at: [0, 0.2 + i * 0.31, [-1.02, -0.92, -0.76, -0.64, -0.54, -0.46, -0.38, -0.26, -0.1][i]], rot: [0, HALF, 0.9 - i * 0.05], color: 0xe2852a, mat: "satin", bevel: 0.01 });
      m.group({ at: [0, 2.82, 0.62], rot: [0.1, 0, 0] }, () => {
        m.sphere(0.42, { scale: [0.95, 0.8, 1.1], ...c, seg: 18 }); m.box(0.5, 0.26, 0.72, { at: [0, 0.02, 0.5], ...flat, bevel: 0.12, seg: 4 }); m.box(0.42, 0.1, 0.62, { at: [0, -0.26, 0.42], rot: [0.32, 0, 0], ...flat, bevel: 0.045 }); m.box(0.32, 0.04, 0.5, { at: [0, -0.19, 0.44], rot: [0.32, 0, 0], color: 0xff5a4a, mat: "glow", boost: 0.9, bevel: 0.01 });
        m.mirror((q) => {
          m.sphere(0.11, { at: [q * 0.27, 0.2, 0.26], color: 0xffd04a, mat: "glow", boost: 1.6, seg: 12 }); m.box(0.03, 0.17, 0.03, { at: [q * 0.31, 0.2, 0.36], color: 0x140f14, bevel: 0 }); m.box(0.24, 0.07, 0.24, { at: [q * 0.27, 0.31, 0.27], rot: [0.2, 0, q * -0.35], ...flat, bevel: 0.03 });
          m.tube([[q * 0.2, 0.24, -0.1], [q * 0.32, 0.55, -0.3], [q * 0.28, 0.8, -0.62]], 0.06, { ...horn, seg: 8 }); m.sphere(0.05, { at: [q * 0.13, 0.17, 0.82], ...flat, seg: 8 }); m.extrude([[0, -0.14], [0.46, 0.18], [0.3, 0], [0.42, -0.1], [0.24, -0.16], [0.24, -0.32]], 0.03, { at: [q * 0.34, 0.02, -0.12], rot: [0, q > 0 ? 0.6 : Math.PI - 0.6, 0], color: 0xe2852a, mat: "satin" });
          for (let i = 0; i < 4; i += 1) m.cone(0.028, 0.11, { at: [q * 0.2, -0.13, 0.42 + i * 0.12], rot: [Math.PI, 0, 0], color: 0xfff6e0, seg: 5 }); m.tube([[q * 0.15, 0.08, 0.84], [q * 0.4, 0, 1.02], [q * 0.56, 0.14, 1.1]], 0.014, { color: 0xe2852a, seg: 4 });
        });
        // Fire: a cone of light, three tongues and the sparks they shed.
        m.move({ at: [0, -0.12, 0.82] }, (f) => { f.beam({ rot: [-HALF - 0.22, 0, 0], r0: 0.12, r1: 0.62, h: 2.75, color: 0xff8a2a, alpha: 0.7, seg: 14 }); for (let i = 0; i < 13; i += 1) f.halo({ at: [Math.sin(i * 2.4) * i * 0.018, -0.04 - i * 0.045, 0.12 + i * 0.2], color: i < 4 ? 0xfff0b0 : i < 8 ? 0xffb43a : 0xff5a1a, size: 0.55 + i * 0.12, alpha: 0.95 - i * 0.04, flicker: 0.3 }); f.halo({ at: [0, -0.2, 1.1], color: 0xff8a2a, size: 4.2, alpha: 0.55 }); }, (o, t, i) => { const k = (t * 0.17 + i * 0.4) % 1; const on = Math.min(1, Math.max(0, Math.min(k / 0.05, (0.3 - k) / 0.08))); o.visible = on > 0.01; o.scale.set(on * (0.9 + Math.sin(t * 31) * 0.14), on * (0.9 + Math.sin(t * 27) * 0.14), on * (0.92 + Math.sin(t * 23) * 0.12) + 0.001); });
        for (const q of [0, 1]) m.move({ at: [0, -0.2, 1] }, (f) => { for (let i = 0; i < 12; i += 1) f.halo({ at: [(f.rand() - 0.5) * 1.1, (f.rand() - 0.5) * 0.9, f.rand() * 1.6], color: i % 3 ? 0xff9a3a : 0xffe08a, size: 0.34, alpha: 0.9, flicker: 0.6 }); }, (o, t, i) => { const k = (t * 0.17 + i * 0.4 - 0.05 - q * 0.08 + 1) % 1; o.visible = k < 0.42; o.position.set(Math.sin(t * 2 + q) * 0.1, k * 2.4 - 0.4, 0.8 + k * 3.4); });
      });
    }, (o, t, i) => { o.rotation.y = Math.sin(t * 0.5 + i) * 0.42; o.position.y = Math.sin(t * 0.8 + i) * 0.1; });
    for (const [x, r] of [[-1.5, 0.78], [-3.2, 0.56]]) { p.torus(r, 0.27, { at: [x, -0.18, -0.3], arc: Math.PI, ...flat, seg: 22 }); for (let i = 0; i < 5; i += 1) { const a = 0.6 + i * 0.48; p.extrude([[-0.14, 0], [0.14, 0], [0.04, 0.28]], 0.05, { at: [x + Math.cos(a) * (r + 0.24), -0.18 + Math.sin(a) * (r + 0.24), -0.3], rot: [0, 0, a - HALF], color: 0xe2852a, mat: "satin", bevel: 0.01 }); } }
    p.tube([[-4.1, -0.3, -0.3], [-4.4, 0.3, -0.3], [-4.9, 0.62, -0.3]], 0.13, { ...flat, seg: 10 }); p.extrude([[-0.3, 0], [0, 0.42], [0.3, 0], [0, 0.12]], 0.06, { at: [-4.95, 0.62, -0.3], rot: [0, 0, 0.9], color: 0xe2852a, mat: "satin", bevel: 0.01 });
  });
});

/** Hexagonal striped pavilion that sells tickets, window on +Z. */
defineProp("ticketBooth", (p, { text = "TOURNAMENT", c = 0xb3263e, c2 = 0xf6ead0 }) => {
  const R = 1.05;
  p.radial(8, 0, (i) => { if (i === 0) return; p.box(0.86, 2, 0.06, { at: [0, 1, R - 0.08], color: i % 2 ? c2 : c, mat: "fabric", bevel: 0 }); });
  p.box(0.86, 0.9, 0.08, { at: [0, 0.45, R - 0.08], color: PAL.walnut, mat: "gloss", bevel: 0.02 });
  p.box(1.1, 0.07, 0.4, { at: [0, 0.94, R], color: PAL.gold, mat: "metal", bevel: 0.02 });
  p.box(0.8, 1.02, 0.03, { at: [0, 1.48, R - 0.3], color: 0xffc87a, mat: "glow", boost: 0.95, bevel: 0 });
  p.picture(0.7, 0.3, { key: "joust-odds", at: [0, 1.7, R - 0.27], res: 128, boost: 1.1, draw: lettering(["NEXT JOUST", "7:30"], { bg: "#5a1226", font: FONT_UI }) });
  p.radial(8, 0, (i) => p.extrude([[-0.52, -0.62], [0.52, -0.62], [0, 0.72]], 0.04, { at: [0, 2.48, 0.62], rot: [-0.72, 0, 0], color: i % 2 ? c : c2, mat: "fabric" }));
  p.radial(16, R + 0.12, (i) => p.cyl(0.14, 0.14, 0.03, { at: [0, 2, 0], rot: [HALF, 0, 0], color: i % 2 ? c : c2, mat: "fabric", seg: 10 }));
  p.sphere(0.1, { at: [0, 3.02, 0], color: PAL.goldLight, mat: "metal", seg: 10 });
  p.post(0.02, 0.6, { at: [0, 3.05, 0], color: PAL.gold, mat: "metal", seg: 6 });
  p.extrude([[0, 0], [0.55, 0.12], [0, 0.26]], 0.02, { at: [0.02, 3.38, 0], color: PAL.goldLight, mat: "fabric" });
  p.box(2.1, 0.4, 0.08, { at: [0, 2.24, R + 0.22], color: 0x2a1410, mat: "gloss", bevel: 0.03 });
  p.picture(2, 0.34, { key: `booth-${text}`, at: [0, 2.24, R + 0.265], res: 256, boost: 1.4, draw: lettering([text], { bg: "#2a1410" }) });
  p.light({ at: [0, 2.9, 2], color: 0xffc27a, intensity: 5, distance: 5, halo: 2.6, haloAlpha: 0.16 });
});

/** Heraldic banner on a pole. `v` picks the device. */
defineProp("heraldBanner", (p, { c = 0xb3263e, c2 = 0xffd35a, h = 3.2, device = 0 }) => {
  p.lathe([[0.001, 0], [0.24, 0], [0.24, 0.1], [0.06, 0.18], [0.04, 0.3], [0.035, h], [0.001, h]], { color: PAL.walnut, mat: "gloss", seg: 10 });
  p.cone(0.07, 0.24, { at: [0, h + 0.1, 0], color: PAL.goldLight, mat: "metal", seg: 8 });
  p.cyl(0.025, 0.025, 1, { at: [0, h - 0.2, 0.06], rot: [0, 0, HALF], color: PAL.gold, mat: "metal", seg: 8 });
  p.move({ at: [0, h - 0.2, 0.07] }, (m) => {
    m.extrude([[-0.44, 0], [0.44, 0], [0.44, -1.35], [0.22, -1.6], [0, -1.35], [-0.22, -1.6], [-0.44, -1.35]], 0.03, { color: c, mat: "fabric" });
    m.box(0.88, 0.08, 0.04, { at: [0, -0.06, 0], color: c2, mat: "satin", bevel: 0 });
    const gold = { color: c2, mat: "satin" };
    m.group({ at: [0, -0.7, 0.025] }, () => {
      if (device === 0) { m.extrude([[-0.25, 0.28], [0.25, 0.28], [0.25, 0], [0, -0.34], [-0.25, 0]], 0.03, gold); m.box(0.07, 0.42, 0.04, { at: [0, 0.03, 0.01], color: c, bevel: 0 }); m.box(0.3, 0.07, 0.04, { at: [0, 0.1, 0.01], color: c, bevel: 0 }); }
      if (device === 1) { m.box(0.07, 0.66, 0.03, { at: [0, -0.06, 0], ...gold }); m.box(0.34, 0.07, 0.04, { at: [0, 0.14, 0], ...gold }); m.sphere(0.06, { at: [0, 0.32, 0], ...gold, seg: 8 }); m.torus(0.26, 0.03, { at: [0, -0.02, 0], ...gold, seg: 20, tubeSeg: 5 }); }
      if (device === 2) { m.extrude([[-0.28, -0.14], [0.28, -0.14], [0.32, 0.22], [0.13, 0.04], [0, 0.28], [-0.13, 0.04], [-0.32, 0.22]], 0.03, gold); m.box(0.56, 0.06, 0.04, { at: [0, -0.22, 0], ...gold }); }
    });
  }, (o, t, i) => { o.rotation.x = Math.sin(t * 1.4 + i * 1.7) * 0.07 + 0.03; });
});

/** Oak barrel cluster; `n` 1 to 4. */
defineProp("oakBarrels", (p, { n = 3, tap = false }) => {
  const one = (at, rot = null) => p.group({ at, rot }, () => {
    p.lathe([[0.001, 0], [0.27, 0], [0.34, 0.2], [0.36, 0.42], [0.34, 0.64], [0.27, 0.84], [0.001, 0.84]], { color: 0x8a5a30, mat: "satin", seg: 16 });
    for (const [y, r] of [[0.1, 0.31], [0.28, 0.355], [0.56, 0.355], [0.74, 0.31]]) p.cyl(r + 0.004, r + 0.004, 0.05, { at: [0, y, 0], color: 0x3a343c, mat: "metal", seg: 16 });
    p.cyl(0.25, 0.25, 0.02, { at: [0, 0.845, 0], color: 0xa87440, mat: "satin", seg: 16 });
  });
  const spots = [[-0.38, 0, 0], [0.38, 0, 0.04], [0, 0, 0.64]];
  spots.slice(0, Math.min(n, 3)).forEach((at) => one(at));
  if (n > 3) one([0, 0.86, 0.12]);
  if (tap) p.group({ at: [0, 0.62, 1.02] }, () => p.cyl(0.03, 0.03, 0.16, { rot: [HALF, 0, 0], color: PAL.gold, mat: "metal", seg: 8 }));
});

/** Hay bales, stacked. */
defineProp("hayBales", (p) => {
  const bale = (at, ry) => p.group({ at, rot: [0, ry, 0] }, () => { p.block(0.95, 0.44, 0.5, { color: 0xc99a3e, grad: 0xe8c468, mat: "fabric", bevel: 0.06 }); for (const x of [-0.24, 0.24]) p.box(0.04, 0.46, 0.52, { at: [x, 0.22, 0], color: 0x8a5a2a, bevel: 0 }); for (let i = 0; i < 7; i += 1) p.box(0.01, 0.01, 0.26, { at: [(p.rand() - 0.5) * 0.9, 0.44, (p.rand() - 0.5) * 0.4], rot: [0.4, p.rand() * 3, 0], color: 0xf0d080, bevel: 0 }); });
  bale([-0.5, 0, 0], 0.06); bale([0.5, 0, 0.04], -0.05); bale([0.02, 0.44, 0], 0.12);
});

/** Village stocks: head and wrists between two boards. */
defineProp("pillory", (p) => {
  p.block(1.7, 0.16, 1, { color: 0x6a4428, mat: "satin", bevel: 0.03 });
  p.mirror((s) => p.block(0.14, 1.7, 0.14, { at: [s * 0.72, 0.12, 0], color: 0x5a3820, mat: "satin", bevel: 0.03 }));
  p.box(1.5, 0.28, 0.12, { at: [0, 1.12, 0], color: 0x8a5a34, mat: "satin", bevel: 0.03 });
  p.box(1.5, 0.28, 0.12, { at: [0, 1.42, 0], color: 0x9a683c, mat: "satin", bevel: 0.03 });
  for (const [x, r] of [[-0.42, 0.075], [0, 0.14], [0.42, 0.075]]) { p.cyl(r, r, 0.13, { at: [x, 1.27, 0], rot: [HALF, 0, 0], color: 0x1a100c, seg: 16 }); p.torus(r, 0.02, { at: [x, 1.27, 0.065], color: 0x3a343c, mat: "metal", seg: 16, tubeSeg: 5 }); }
  p.picture(1, 0.24, { key: "pillory", at: [0, 1.74, 0.02], res: 192, lit: true, draw: lettering(["LATE CHECKOUT"], { bg: "#e8d6a8", fg: "#5a1226" }) });
  p.box(1.08, 0.3, 0.04, { at: [0, 1.74, -0.005], color: 0x5a3820, bevel: 0.01 });
});

// ─── Luxor atrium ──────────────────────────────────────────────────────────

/** Light from the pyramid's tip, the sun's or the moon's: a slanted shaft with dust turning in it, landing on a sun let into the floor. */
defineProp("stripSunShaft", (p, { d = 5, h = 13 }) => {
  p.grounding = 0; p.shadow = false;
  p.picture(d, d, { key: "sun-floor", at: [0, 0.025, 0], rot: [-HALF, 0, 0], res: 768, lit: true, transparent: true, finish: { roughness: 0.25, metalness: 0.2 }, draw: (ctx, w) => {
    const c = w / 2; ctx.translate(c, c); ctx.fillStyle = "#17305e"; ctx.beginPath(); ctx.arc(0, 0, c * 0.98, 0, 7); ctx.fill(); ctx.strokeStyle = "#e8b650"; ctx.lineWidth = c * 0.03; for (const r of [0.95, 0.72]) { ctx.beginPath(); ctx.arc(0, 0, c * r, 0, 7); ctx.stroke(); }
    for (let i = 0; i < 24; i += 1) { ctx.save(); ctx.rotate((i / 24) * Math.PI * 2); ctx.fillStyle = i % 2 ? "#e2933a" : "#ffd98a"; ctx.beginPath(); ctx.moveTo(-c * 0.06, -c * 0.3); ctx.lineTo(0, -c * (i % 2 ? 0.58 : 0.7)); ctx.lineTo(c * 0.06, -c * 0.3); ctx.fill(); ctx.translate(-c * 0.05, -c * 0.92); glyphs(ctx, 0, 0, c * 0.1, c * 0.17, 1, "#ffd98a", 30 + i); ctx.restore(); }
    ctx.fillStyle = "#ffe6a0"; ctx.beginPath(); ctx.arc(0, 0, c * 0.3, 0, 7); ctx.fill(); ctx.fillStyle = "#c97a28"; ctx.beginPath(); ctx.ellipse(0, 0, c * 0.2, c * 0.09, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#17305e"; ctx.beginPath(); ctx.arc(0, 0, c * 0.08, 0, 7); ctx.fill();
  } });
  // It leans away from the camera, and draws in to a thread once the player is north of it and the camera is about to pass through.
  const lean = [0.3, -0.52]; const draw = (o) => { const k = Math.min(1, Math.max(0, (SHARED.uFocus.value.z - o.parent.matrixWorld.elements[14] + 8.5) / 3.5)); return k * k * (3 - 2 * k); };
  p.move({ rot: [Math.atan(lean[1]), 0, -Math.atan(lean[0] / Math.hypot(1, lean[1]))] }, (m) => { for (const [r0, r1, alpha] of [[0.5, d * 0.46, 0.2], [0.24, d * 0.26, 0.24]]) m.beam({ at: [0, h * 1.2, 0], r0, r1, h: h * 1.2 + 0.6, alpha, sun: true, seg: 26 }); }, (o) => { const k = draw(o); o.scale.set(0.04 + 0.96 * k, 1, 0.04 + 0.96 * k); });
  p.halo({ at: [0, 0.5, 0], size: 6.5, alpha: 0.34, sun: true });
  for (const k of [0, 1]) p.move({}, (m) => { for (let i = 0; i < 24; i += 1) { const y = m.rand() * 5; const r = Math.sqrt(m.rand()) * 1.7; const a = m.rand() * 7; m.halo({ at: [Math.cos(a) * r + y * lean[0], y, Math.sin(a) * r + y * lean[1]], color: 0xffe9b8, size: 0.13 + m.rand() * 0.12, alpha: 0.8, flicker: 0.5, sun: true }); } }, (o, t) => { o.scale.setScalar(0.05 + 0.95 * draw(o)); o.position.y = Math.sin(t * 0.21 + k * 2) * 0.5 + 0.4; o.rotation.y = Math.sin(t * 0.1 + k) * 0.3; });
  p.light({ at: [0.4, 3.4, -0.4], color: 0xffd08a, intensity: 16, distance: 11, halo: 0, from: "sun" });
});

/** Winged sun disc, `w` across, to hang over a doorway. */
defineProp("stripWingedSun", (p, { w = 8, text = "LUXOR" }) => {
  p.grounding = 0; p.box(3, 0.62, 0.14, { at: [0, -1.12, 0.3], color: 0x17305e, mat: "gloss", bevel: 0.04 }); p.box(3.14, 0.07, 0.18, { at: [0, -0.8, 0.3], color: PAL.goldLight, mat: "metal", bevel: 0.02 }); p.box(3.14, 0.07, 0.18, { at: [0, -1.44, 0.3], color: PAL.goldLight, mat: "metal", bevel: 0.02 }); p.picture(2.8, 0.54, { key: `winged-${text}`, at: [0, -1.12, 0.38], res: 384, boost: 1.5, draw: lettering([text], { bg: "#17305e", fg: "#ffe3a0" }) });
  p.sphere(0.62, { scale: [1, 1, 0.35], color: 0xffb43a, mat: "glow", boost: 1.3, seg: 26 }); p.torus(0.66, 0.08, { color: PAL.goldLight, mat: "metal", seg: 36 }); p.halo({ at: [0, 0, 0.6], color: 0xffb43a, size: 4.4, alpha: 0.4 });
  p.mirror((s) => {
    for (let row = 0; row < 3; row += 1) { const n = 9 - row * 2; const reach = (w / 2 - 0.7) * (1 - row * 0.24); for (let i = 0; i < n; i += 1) { const x = 0.72 + ((i + 0.5) / n) * reach; const len = 0.62 + (i / n) * 0.34; p.box((reach / n) * 0.94, len, 0.07, { at: [s * x, 0.3 - row * 0.26 - len / 2 + (i / n) * 0.42, 0.05 * row], rot: [0, 0, s * (0.1 + (i / n) * 0.5)], color: [LAPIS, 0x2fa89a, PAL.goldLight][(row + (i % 2) * (row === 1 ? 1 : 0)) % 3], mat: row === 2 ? "metal" : "gloss", bevel: 0.02 }); } }
    p.tube([[s * 0.6, 0.3, 0.08], [s * w * 0.28, 0.5, 0.08], [s * w * 0.5, 0.86, 0.08]], 0.09, { color: PAL.gold, mat: "metal" });
    p.tube([[s * 0.3, -0.5, 0.12], [s * 0.62, -0.78, 0.16], [s * 0.78, -0.42, 0.2], [s * 0.92, -0.2, 0.26]], 0.07, { color: PAL.goldLight, mat: "metal" }); p.sphere(0.13, { at: [s * 0.95, -0.12, 0.3], scale: [1, 1.3, 0.7], color: LAPIS, mat: "gloss", seg: 10 });
  });
});

/** Pharaoh's barge, 7.6 long with the bow at +X: gilded hull, shrine, lanterns and a crew that never gets anywhere. */
defineProp("stripBarge", (p) => {
  p.grounding = 0;
  p.move({}, (m) => {
    const beam = (u) => 1.12 * (1 - Math.abs(u) ** 2.4) + 0.03; const sheer = (u) => 0.42 + 0.75 * Math.abs(u) ** 3; const us = steps(-1, 1, 24);
    const hull = (k, drop) => (u, v) => { const a = v * HALF; return [u * 3.4, sheer(u) - drop * Math.cos(a) ** 0.7 * (1 - 0.55 * u * u), Math.sin(a) * beam(u) * k]; };
    skin(m, us, steps(1, -1, 12), hull(1, 0.72), { color: 0xd8a23a, mat: "brushed" }); skin(m, us, steps(-1, 1, 12), hull(0.95, 0.3), { color: 0x6a3a1c, mat: "satin" });
    m.mirror((s) => {
      m.tube(us.map((u) => [u * 3.4, sheer(u) + 0.02, s * beam(u)]), 0.05, { color: PAL.goldLight, mat: "metal", steps: 26 }); m.tube(us.slice(3, -3).map((u) => [u * 3.4, sheer(u) - 0.17, s * (beam(u) * 0.985 + 0.02)]), 0.045, { color: LAPIS, mat: "gloss", steps: 26 }); m.tube(us.slice(4, -4).map((u) => [u * 3.4, sheer(u) - 0.28, s * (beam(u) * 0.94 + 0.02)]), 0.022, { color: 0x5ae0e8, mat: "glow", boost: 1.7, steps: 26, seg: 5 });
      for (const e of [1, -1]) m.sphere(0.07, { at: [e * 2.7, sheer(0.8) - 0.12, s * (beam(0.8) + 0.02)], color: 0xffffff, mat: "gloss", seg: 8 });
      // Oars sweep together, crew of three a side.
      m.move({ at: [0, 0.6, s * 1.02] }, (o) => { for (let i = 0; i < 3; i += 1) { const x = -2 + i * 0.52; o.cyl(0.024, 0.024, 1.1, { at: [x, -0.16, s * 0.24], rot: [s * -0.62, 0, 0], color: 0x9a6a34, seg: 6 }); o.box(0.05, 0.34, 0.16, { at: [x, -0.6, s * 0.56], rot: [s * -0.62, 0, 0], color: LAPIS, bevel: 0.01 }); } }, (o, t) => { o.rotation.y = Math.sin(t * 1.3) * 0.12 * s; o.rotation.x = Math.cos(t * 1.3) * 0.1 * s; });
      for (let i = 0; i < 3; i += 1) m.group({ at: [-1.95 + i * 0.52, 0.4, s * 0.5] }, () => { m.capsule(0.13, 0.22, { at: [0, 0.26, 0], color: [0x9a6440, 0x7a4a30, 0xc98d62][i], seg: 8 }); m.sphere(0.15, { at: [0, 0.62, 0], color: [0x9a6440, 0x7a4a30, 0xc98d62][i], seg: 10 }); m.sphere(0.165, { at: [-0.02, 0.65, 0], color: i % 2 ? LAPIS : 0xf2ead8, mat: "fabric", seg: 10, to: 1.7 }); m.torus(0.13, 0.03, { at: [0, 0.45, 0], rot: [HALF, 0, 0], color: PAL.goldLight, mat: "metal", seg: 12 }); });
    });
    for (const e of [1, -1]) { m.tube([[e * 3.3, 1.08, 0], [e * 3.85, 1.55, 0], [e * 3.95, 2.1, 0], [e * 3.6, 2.42, 0]], 0.1, { color: PAL.gold, mat: "metal", seg: 10 }); m.group({ at: [e * 3.52, 2.44, 0], rot: [0, 0, e * 1.1] }, () => { m.radial(7, 0.09, () => m.cone(0.07, 0.42, { at: [0, 0.18, 0], rot: [0.42, 0, 0], color: 0xff9ac8, mat: "satin", seg: 6 })); m.sphere(0.1, { at: [0, 0.16, 0], color: 0xffd98a, mat: "glow", boost: 1.7, seg: 8 }); }); m.halo({ at: [e * 3.5, 2.5, 0], color: 0xffb8d0, size: 1.4, alpha: 0.4 }); }
    // Shrine with curtains, a throne and a cat who runs the place.
    m.group({ at: [0.95, 0.38, 0] }, () => {
      m.box(2.1, 0.12, 1.5, { at: [0, 0.06, 0], color: 0x1c1726, mat: "lacquer", bevel: 0.03 }); for (const x of [-0.95, 0.95]) for (const z of [-0.62, 0.62]) { m.post(0.045, 1.55, { at: [x, 0.1, z], color: PAL.gold, mat: "metal", seg: 8 }); m.sphere(0.09, { at: [x, 1.6, z], color: 0x2fa89a, mat: "gloss", seg: 8 }); m.tube([[x, 1.5, z], [x * 0.9, 0.9, z * 1.04], [x, 0.3, z]], 0.07, { color: 0xb3263e, mat: "fabric", seg: 7 }); }
      m.box(2.3, 0.1, 1.7, { at: [0, 1.7, 0], color: PAL.gold, mat: "metal", bevel: 0.03 }); for (let i = 0; i < 9; i += 1) m.box(0.26, 0.07, 1.78, { at: [-1.03 + i * 0.258, 1.86 - Math.abs(i - 4) * 0.028, 0], color: i % 2 ? 0xf2ead8 : LAPIS, mat: "fabric", bevel: 0 }); m.sphere(0.13, { at: [0, 2.02, 0], color: 0xffb43a, mat: "glow", boost: 1.6, seg: 10 });
      m.box(0.6, 0.4, 0.62, { at: [-0.3, 0.32, 0], color: PAL.gold, mat: "metal", bevel: 0.05 }); m.box(0.12, 0.9, 0.62, { at: [-0.56, 0.7, 0], color: PAL.gold, mat: "metal", bevel: 0.05 }); m.box(0.5, 0.1, 0.52, { at: [-0.28, 0.56, 0], color: 0xb3263e, mat: "fabric", bevel: 0.04 });
      m.group({ at: [-0.24, 0.6, 0] }, () => { m.sphere(0.13, { at: [0, 0.12, 0], scale: [1, 1.15, 0.85], color: 0x1c1826, seg: 10 }); m.sphere(0.09, { at: [0.07, 0.32, 0], color: 0x1c1826, seg: 10 }); m.mirror((s) => m.cone(0.03, 0.08, { at: [0.06, 0.41, s * 0.045], color: 0x1c1826, seg: 4 })); m.torus(0.07, 0.016, { at: [0.04, 0.24, 0], rot: [HALF, 0, 0], color: PAL.goldLight, mat: "metal", seg: 10 }); });
    });
    for (const x of [-2.5, 2.35]) { m.post(0.02, 1.1, { at: [x, 0.5, 0], color: PAL.gold, mat: "metal", seg: 6 }); m.sphere(0.12, { at: [x, 1.66, 0], scale: [1, 1.2, 1], color: 0xffc46a, mat: "glow", boost: 1.7, seg: 10 }); m.halo({ at: [x, 1.66, 0], color: 0xffb45a, size: 2.2, alpha: 0.42 }); }
  }, (o, t) => { o.position.y = Math.sin(t * 0.8) * 0.045; o.rotation.set(Math.sin(t * 0.6) * 0.018, 0, Math.sin(t * 0.7) * 0.012); });
  p.box(0.6, 0.07, 1.6, { at: [0.2, 0.34, 1.62], rot: [0.12, 0, 0], color: 0x8a5a30, mat: "satin", bevel: 0.02 }); for (let i = 0; i < 5; i += 1) p.box(0.6, 0.03, 0.05, { at: [0.2, 0.41 - i * 0.036, 1.02 + i * 0.3], rot: [0.12, 0, 0], color: 0x5a3820, bevel: 0 });
});

/** Crocodile on a day off: sunglasses, party hat, only the top half above water. Faces +Z. */
defineProp("stripCroc", (p) => {
  p.grounding = 0;
  p.move({}, (m) => {
    const c = { color: 0x4a7a3a, mat: "satin" }; m.sphere(0.5, { at: [0, -0.06, -0.5], scale: [0.72, 0.42, 1.5], ...c, seg: 18 }); m.box(0.34, 0.16, 0.8, { at: [0, 0.05, 0.62], ...c, bevel: 0.07, seg: 3 }); m.sphere(0.24, { at: [0, 0.09, 0.2], scale: [1, 0.75, 1], ...c, seg: 14 }); m.tube([[0, 0, -1.1], [0.14, 0, -1.6], [0.02, 0.02, -2.1]], 0.1, { ...c, seg: 8 });
    for (let i = 0; i < 9; i += 1) m.mirror((s) => m.cone(0.045, 0.12, { at: [s * 0.1, 0.14 - Math.max(0, i - 5) * 0.03, -0.1 - i * 0.2], color: 0x2f5a28, seg: 4 }));
    m.mirror((s) => { m.sphere(0.075, { at: [s * 0.12, 0.27, 0.24], ...c, seg: 8 }); m.box(0.14, 0.075, 0.03, { at: [s * 0.09, 0.27, 0.33], color: 0x14121a, mat: "gloss", bevel: 0.015 }); m.sphere(0.035, { at: [s * 0.08, 0.15, 0.98], ...c, seg: 6 }); for (let i = 0; i < 5; i += 1) m.cone(0.02, 0.07, { at: [s * 0.16, 0, 0.42 + i * 0.13], rot: [Math.PI, 0, 0], color: 0xfff6e0, seg: 4 }); });
    m.cone(0.12, 0.34, { at: [0, 0.42, 0.14], color: 0xf25c8a, mat: "satin", seg: 14 }); for (let i = 0; i < 3; i += 1) m.torus(0.1 - i * 0.03, 0.012, { at: [0, 0.32 + i * 0.09, 0.14], rot: [HALF, 0, 0], color: 0xffe27a, seg: 14, tubeSeg: 4 }); m.sphere(0.04, { at: [0, 0.6, 0.14], color: 0xffe27a, mat: "glow", boost: 1.4, seg: 6 });
  }, (o, t, i) => { o.position.y = -0.04 + Math.sin(t * 0.9 + i) * 0.03; o.rotation.y = Math.sin(t * 0.25 + i) * 0.35; });
});

/** Desert majlis: woven canopy on poles over cushions, rugs, lanterns and a tea tray. 4.4 × 2.6, open on +Z. */
defineProp("stripMajlis", (p, { c = 0xb3263e, c2 = 0xe8c070 }) => {
  p.picture(4.2, 2.6, { key: "majlis-rug", at: [0, 0.02, 0.2], rot: [-HALF, 0, 0], res: 512, lit: true, draw: (ctx, w, h) => { ctx.fillStyle = "#7a1f2e"; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = "#e8c070"; ctx.lineWidth = h * 0.025; ctx.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.9); for (let i = 0; i < 9; i += 1) for (let j = 0; j < 5; j += 1) { const x = ((i + 0.5) / 9) * w; const y = ((j + 0.5) / 5) * h; const s = h * 0.075; ctx.fillStyle = ["#e8c070", "#1f4f8a", "#e07a3a"][(i + j) % 3]; ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s, y); ctx.fill(); } } });
  for (const [x, z, h] of [[-2.1, -1.1, 2], [2.1, -1.1, 2], [-2.1, 0.9, 2.3], [2.1, 0.9, 2.3], [0, -0.3, 2.9]]) { p.post(0.05, h, { at: [x, 0, z], color: 0x6a4226, seg: 8 }); p.sphere(0.08, { at: [x, h + 0.04, z], color: PAL.goldLight, mat: "metal", seg: 8 }); }
  // Cloth: a sagging skin between the ridge and the four corners.
  const y = (u, v) => 2.18 + v * 0.12 + 0.7 * Math.max(0, 1 - Math.hypot(u, v * 0.8)) ** 1.4 - 0.16 * (1 - u * u) * v * v;
  for (let k = 0; k < 7; k += 1) for (const up of [0, 1]) skin(p, steps(-1 + (k * 2) / 7, -1 + ((k + 1) * 2) / 7, 3), up ? steps(-1, 1, 10) : steps(1, -1, 10), (u, v) => [u * 2.3, y(u, v) - (up ? 0 : 0.02), -0.1 + v * 1.1], { color: k % 2 ? c2 : c, mat: "fabric" });
  for (let i = 0; i < 12; i += 1) p.cone(0.04, 0.16, { at: [-2.2 + i * 0.4, y(-0.96 + i * 0.174, 1) - 0.1, 1.0], rot: [Math.PI, 0, 0], color: i % 2 ? c : c2, mat: "fabric", seg: 6 });
  p.box(3.9, 0.3, 0.75, { at: [0, 0.16, -0.75], color: 0x1f4f8a, mat: "fabric", bevel: 0.1 }); p.mirror((s) => p.box(0.75, 0.3, 1.5, { at: [s * 1.6, 0.16, 0.2], color: 0x1f4f8a, mat: "fabric", bevel: 0.1 }));
  [[-1.5, -0.95, 0xe07a3a], [-0.8, -1, 0xe8c070], [0, -0.98, 0xb3263e], [0.8, -1, 0x2fa89a], [1.5, -0.95, 0xe07a3a], [-1.85, 0.3, 0x2fa89a], [1.85, 0.3, 0xe8c070]].forEach(([x, z, color], i) => p.box(0.52, 0.42, 0.18, { at: [x, 0.5, z], rot: [-0.24, i > 4 ? HALF : 0, 0.1], color, mat: "fabric", bevel: 0.08, seg: 3 }));
  p.cyl(0.5, 0.5, 0.04, { at: [0, 0.34, 0.25], color: PAL.gold, mat: "brushed", seg: 26 }); p.torus(0.5, 0.025, { at: [0, 0.37, 0.25], rot: [HALF, 0, 0], color: PAL.goldLight, mat: "metal", seg: 26 }); p.cyl(0.2, 0.3, 0.32, { at: [0, 0.16, 0.25], color: 0x6a4226, seg: 10 });
  p.lathe([[0.001, 0], [0.12, 0.02], [0.15, 0.1], [0.06, 0.24], [0.07, 0.28], [0.001, 0.36]], { at: [0, 0.36, 0.2], color: PAL.goldLight, mat: "metal", seg: 14 }); p.tube([[0.1, 0.44, 0.2], [0.22, 0.5, 0.2], [0.24, 0.62, 0.2]], 0.02, { color: PAL.goldLight, mat: "metal", seg: 6 }); for (let i = 0; i < 4; i += 1) p.cyl(0.035, 0.028, 0.07, { at: [Math.cos(i * 1.4 + 1) * 0.32, 0.4, 0.25 + Math.sin(i * 1.4 + 1) * 0.32], color: 0x2fa89a, mat: "gloss", seg: 8 });
  for (const [x, z, color] of [[-1.3, 0.75, 0xffb45a], [1.3, 0.75, 0xff8a5a], [0, 0.95, 0x6ad8e8]]) { const yy = y(x / 2.3, 0.8) - 0.5; p.post(0.008, 0.3, { at: [x, yy + 0.14, z], color: 0x3a2a1c, seg: 4 }); p.sphere(0.13, { at: [x, yy, z], scale: [1, 1.25, 1], color, mat: "glow", boost: 1.5, seg: 12 }); p.torus(0.12, 0.015, { at: [x, yy, z], rot: [HALF, 0, 0], color: PAL.gold, mat: "metal", seg: 14 }); p.halo({ at: [x, yy, z], color, size: 1.7, alpha: 0.42 }); }
}, { solid: [4.4, 2.6] });

/** Fallen colossus half swallowed by sand: a great cracked face, a hand and two broken drums. 4 × 2, under 1.6 high. */
defineProp("stripRuin", (p) => {
  const c = { color: 0xc49a5a, mat: "matte" };
  p.sphere(1, { at: [0, -0.12, 0], scale: [2.3, 0.42, 1.25], color: 0xb98a50, grad: 0xe2b878, mat: "fabric", seg: 28 });
  p.group({ at: [-0.5, 0.42, 0], rot: [-0.5, 0.35, 0.42] }, () => {
    p.sphere(0.72, { scale: [0.86, 1.1, 0.85], ...c, seg: 22 }); p.box(0.17, 0.46, 0.24, { at: [0, 0.02, 0.62], rot: [-0.14, 0, 0], ...c, bevel: 0.06 }); p.mirror((s) => { p.sphere(0.13, { at: [s * 0.25, 0.16, 0.54], scale: [1.35, 0.6, 0.6], color: 0xa87c42, seg: 10 }); p.box(0.3, 0.05, 0.1, { at: [s * 0.25, 0.32, 0.55], rot: [0, 0, s * 0.12], ...c, bevel: 0.02 }); p.box(0.26, 1.2, 0.5, { at: [s * 0.72, -0.12, 0], rot: [0, 0, s * 0.14], ...c, bevel: 0.08 }); for (let i = 0; i < 5; i += 1) p.box(0.28, 0.06, 0.52, { at: [s * (0.7 + i * 0.012), 0.34 - i * 0.22, 0.01], rot: [0, 0, s * 0.14], color: 0x7a86a0, bevel: 0.01 }); });
    p.box(0.36, 0.07, 0.12, { at: [0, -0.32, 0.58], color: 0xa87c42, bevel: 0.03 }); p.lathe([[0.001, 0], [0.7, 0], [0.62, 0.3], [0.001, 0.44]], { at: [0, 0.42, -0.04], scale: [1, 1, 0.92], ...c, seg: 20 }); p.tube([[0.3, 0.6, 0.42], [0.2, 0.34, 0.62], [0.34, 0.1, 0.62], [0.24, -0.2, 0.62]], 0.018, { color: 0x5a3c1c, seg: 4 });
  });
  p.group({ at: [1.35, 0.1, 0.3], rot: [0.3, -0.5, 0.1] }, () => { p.box(0.5, 0.5, 0.22, { at: [0, 0.2, 0], ...c, bevel: 0.08 }); for (let i = 0; i < 4; i += 1) p.capsule(0.065, 0.3 - Math.abs(i - 1.3) * 0.05, { at: [-0.18 + i * 0.125, 0.62, 0], ...c, seg: 8 }); p.capsule(0.07, 0.2, { at: [-0.32, 0.3, 0.05], rot: [0, 0, 0.7], ...c, seg: 8 }); });
  p.group({ at: [1.7, 0.2, -0.6], rot: [0, 0.4, 0.1] }, () => { p.cyl(0.36, 0.38, 0.6, { ...c, seg: 16 }); for (const y of [0.1, 0.2]) p.torus(0.37, 0.03, { at: [0, y, 0], rot: [HALF, 0, 0], color: 0x7a86a0, seg: 18, tubeSeg: 5 }); });
  p.block(0.7, 0.4, 0.12, { at: [0.55, 0.1, 0.95], rot: [0, 0.1, 0], color: 0x8a6234, bevel: 0.02 }); p.picture(0.64, 0.32, { key: "ruin-plaque", at: [0.557, 0.3, 1.02], rot: [0, 0.1, 0], res: 160, lit: true, draw: lettering(["LOOK ON MY WORKS", "AND TIP YOUR DEALER"], { bg: "#5a3c1c" }) });
}, { solid: [3.6, 1.8] });

/** Trail of hoofprints across sand, `l` long on X. */
defineProp("stripHoofprints", (p, { l = 6 }) => {
  p.grounding = 0; p.shadow = false;
  p.picture(l, 1, { key: `hoof-${l}`, at: [0, 0.022, 0], rot: [-HALF, 0, 0], res: 768, lit: true, transparent: true, draw: (ctx, w, h) => { const u = w / l; for (let i = 0; i < l * 2.2; i += 1) { const x = (i / (l * 2.2)) * w + u * 0.2; const y = h * (0.5 + Math.sin(i * 0.5) * 0.14 + (i % 2 ? 0.14 : -0.14)); ctx.fillStyle = "rgba(74,42,16,0.62)"; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x, y + s * u * 0.055, u * 0.1, u * 0.046, s * 0.18, 0, 7); ctx.fill(); } } } });
});

/**
 * Leaning wall of hotel floors, the inside of a pyramid. `taper` narrows it to
 * the tip; `gap` leaves room for a doorway at the foot. Room side is +Z.
 */
defineProp("pyramidTiers", (p, { w = 24, floors = 5, lean = 0.3, gap = 0, taper = true, seed = 1 }) => {
  p.grounding = 0;
  const F = 1.35; const h = floors * F; const slope = Math.tan(lean); const len = h / Math.cos(lean);
  const span = (y) => (taper ? w - 2 * slope * y : w);
  p.picture(w, len, { key: `tiers-${w}-${floors}-${gap}-${seed}-${taper}`, at: [0, h / 2, (h / 2) * slope], rot: [lean, 0, 0], res: 1536, boost: 0.8, transparent: true, draw: (ctx, cw, ch) => {
    const u = cw / w; const fh = ch / floors;
    for (let f = 0; f < floors; f += 1) {
      const top = ch - (f + 1) * fh; const half = (span((f + 0.5) * F) / 2) * u; const left = cw / 2 - half;
      const stone = ctx.createLinearGradient(0, top, 0, top + fh); stone.addColorStop(0, "#5a381e"); stone.addColorStop(0.16, "#9a6a38"); stone.addColorStop(1, "#c4935a"); ctx.fillStyle = stone; ctx.fillRect(left, top, half * 2, fh);
      const bay = 1.75 * u; const n = Math.floor((half * 2) / bay); const rt = top + fh * 0.26; const rh = fh * 0.74;
      for (let i = 0; i < n; i += 1) {
        // One guest room: a tapered door frame, a warm window, sometimes a guest at it.
        const x = cw / 2 + (i - n / 2 + 0.5) * bay; const lit = hash2(i * 3 + 1, f * 5 + 2, seed) < 0.66; const dw = bay * 0.27;
        ctx.fillStyle = "#6e4622"; ctx.beginPath(); ctx.moveTo(x - dw * 1.16, rt); ctx.lineTo(x + dw * 1.16, rt); ctx.lineTo(x + dw * 1.36, top + fh); ctx.lineTo(x - dw * 1.36, top + fh); ctx.fill();
        const g = ctx.createLinearGradient(0, rt, 0, rt + rh); g.addColorStop(0, lit ? "#ffe0a0" : "#4a2e24"); g.addColorStop(1, lit ? "#e8923e" : "#2c1a18"); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - dw, rt + fh * 0.07); ctx.lineTo(x + dw, rt + fh * 0.07); ctx.lineTo(x + dw * 1.14, top + fh); ctx.lineTo(x - dw * 1.14, top + fh); ctx.fill();
        ctx.fillStyle = "#e8b650"; ctx.fillRect(x - dw * 1.24, rt - fh * 0.02, dw * 2.48, fh * 0.035);
        if (!lit) continue;
        ctx.fillStyle = "rgba(150,44,40,0.75)"; ctx.fillRect(x - dw, rt + fh * 0.07, dw * 0.3, rh); ctx.fillRect(x + dw * 0.7, rt + fh * 0.07, dw * 0.3, rh);
        if (hash2(i, f, seed + 9) < 0.26) { ctx.fillStyle = "#4a2420"; ctx.beginPath(); ctx.arc(x, rt + rh * 0.36, u * 0.1, 0, 7); ctx.fill(); ctx.fillRect(x - u * 0.13, rt + rh * 0.46, u * 0.26, rh * 0.6); }
      }
      // Every third floor carries a painted frieze.
      if (f % 3 === 1) { ctx.fillStyle = "#1f4f8a"; ctx.fillRect(left, top + fh * 0.03, half * 2, fh * 0.17); for (let x = left; x < left + half * 2; x += u * 0.36) { ctx.save(); ctx.translate(x, top + fh * 0.045); glyphs(ctx, 0, 0, u * 0.32, fh * 0.14, 1, "#ffd98a", 3 + Math.round(x / u / 0.36) * 7 + f); ctx.restore(); } }
      const shade = ctx.createLinearGradient(0, top, 0, top + fh * 0.5); shade.addColorStop(0, "rgba(30,14,10,0.55)"); shade.addColorStop(1, "rgba(30,14,10,0)"); ctx.fillStyle = shade; ctx.fillRect(left, top, half * 2, fh * 0.5);
    }
    if (gap) { ctx.clearRect(cw / 2 - (gap / 2) * u, ch - fh * 2, gap * u, fh * 2); }
  } });
  for (let f = 1; f <= floors; f += 1) {
    const y = f * F; const z = y * slope; const W = span(y);
    const runs = gap && f === 1 ? [[-W / 4 - gap / 4, W / 2 - gap / 2], [W / 4 + gap / 4, W / 2 - gap / 2]] : [[0, W]];
    for (const [x, l] of runs) {
      p.box(l, 0.34, 0.5, { at: [x, y + 0.06, z + 0.14], rot: [lean * 0.5, 0, 0], color: 0xc89a5c, mat: "satin", bevel: 0.03 }); p.box(l, 0.05, 0.12, { at: [x, y + 0.27, z + 0.36], color: PAL.gold, mat: "metal", bevel: 0 });
      p.box(l, 0.05, 0.06, { at: [x, y - 0.13, z + 0.26], color: 0xffb860, mat: "glow", boost: 1.15, bevel: 0 });
      for (let i = 0; i < Math.round(l / 2.6); i += 1) if (hash2(i, f, seed + 3) < 0.55) { const gx = x - l / 2 + 1.1 + i * 2.6; p.blobby(0.24, { at: [gx, y + 0.24, z + 0.36], scale: [1.9, 0.6, 0.7], color: PAL.leafDark, grad: PAL.leaf, mat: "leaf", rough: 0.4 }); for (let k = 0; k < 3; k += 1) p.blobby(0.12, { at: [gx - 0.22 + k * 0.22, y - 0.02 - (k % 2) * 0.16, z + 0.47], scale: [0.8, 1.7, 0.5], color: PAL.leaf, mat: "leaf", rough: 0.4 }); }
    }
  }
  if (taper) { p.group({ at: [0, h + 0.1, h * slope + 0.1] }, () => { p.box(span(h) + 0.3, 0.4, 0.7, { color: PAL.gold, mat: "metal", bevel: 0.05 }); p.halo({ at: [0, 0.4, 0.6], color: 0xffe0a0, size: 9, alpha: 0.4 }); }); } else p.box(w, 0.3, 0.6, { at: [0, h + 0.16, h * slope], color: PAL.gold, mat: "metal", bevel: 0.05 });
});

/** Lift that climbs the leaning wall: `run` along +X, `rise` high, tipped forward by `lean` like the tiers. */
defineProp("inclinator", (p, { run = 5.4, rise = 6, lean = 0.3 }) => {
  p.grounding = 0;
  const tip = rise * Math.tan(lean); const along = (k, y = 0, z = 0) => [k * run, k * rise + y, k * tip + z];
  p.mirror((s) => p.tube([along(-0.04, 0.1 + s * 0.2, 0.1), along(1.04, 0.1 + s * 0.2, 0.1)], 0.07, { color: PAL.gold, mat: "metal", steps: 1 }));
  p.tube([along(-0.04, 0.1, 0.06), along(1.04, 0.1, 0.06)], 0.05, { color: 0x6ad8e8, mat: "glow", boost: 1.5, steps: 1, seg: 6 });
  for (let i = 0; i <= 12; i += 1) p.box(0.07, 0.5, 0.08, { at: along(i / 12, 0.1, 0.05), color: 0x2a2034, mat: "gloss", bevel: 0 });
  p.move({ at: [0, 0.4, 0.5] }, (m) => {
    for (const y of [0.06, 1.7]) m.box(1.35, 0.16, 1, { at: [0, y, 0], color: PAL.gold, mat: "metal", bevel: 0.04 });
    m.box(1.2, 1.5, 0.05, { at: [0, 0.88, -0.42], color: 0xffc878, grad: 0xffe6b0, mat: "glow", boost: 0.95, bevel: 0 });
    m.box(1.24, 1.5, 0.88, { at: [0, 0.88, 0], color: 0x9fe0f0, mat: "glass", bevel: 0 });
    for (const x of [-0.62, 0, 0.62]) m.box(0.06, 1.56, 0.06, { at: [x, 0.88, 0.44], color: PAL.goldLight, mat: "metal", bevel: 0 });
    m.cyl(0.13, 0.17, 0.62, { at: [0.3, 0.46, -0.1], color: LAPIS, seg: 10 }); m.sphere(0.15, { at: [0.3, 0.92, -0.1], color: 0xc98a5a, seg: 10 });
    m.cone(0.5, 0.5, { at: [0, 2.02, 0], rot: [0, 0.78, 0], color: 0x15101c, mat: "lacquer", seg: 4 });
  }, (o, t) => { const k = 0.5 - 0.5 * Math.cos(t * 0.22 + 0.9); const [x, y, z] = along(k * k * (3 - 2 * k)); o.position.set(x, y, z); });
});

/** Seated colossus, 3.6 high, gold and lapis, facing +Z. */
defineProp("pharaohStatue", (p, { lit = true }) => {
  const c = { color: SANDSTONE, mat: "satin" };
  p.block(1.7, 0.3, 2, { at: [0, 0, 0.1], color: 0x1c1726, mat: "lacquer", bevel: 0.05 });
  p.box(1.74, 0.05, 2.04, { at: [0, 0.3, 0.1], color: PAL.gold, mat: "metal", bevel: 0.015 });
  p.block(1.4, 1.1, 1.1, { at: [0, 0.32, -0.3], ...c, bevel: 0.05 }); p.block(1.4, 2.2, 0.26, { at: [0, 0.32, -0.72], ...c, bevel: 0.05 });
  for (const y of [0.6, 1.2]) p.box(1.42, 0.08, 1.12, { at: [0, y, -0.3], color: LAPIS, bevel: 0 });
  p.mirror((s) => {
    p.box(0.42, 0.95, 0.42, { at: [s * 0.32, 0.85, 0.66], ...c, bevel: 0.12 }); p.box(0.44, 0.34, 1.1, { at: [s * 0.32, 1.42, 0.3], ...c, bevel: 0.12 });
    p.box(0.42, 0.18, 0.62, { at: [s * 0.32, 0.42, 0.82], ...c, bevel: 0.06 });
    p.capsule(0.15, 0.5, { at: [s * 0.62, 1.95, -0.2], rot: [0.12, 0, s * 0.08], ...c, seg: 10 }); p.capsule(0.13, 0.55, { at: [s * 0.52, 1.66, 0.2], rot: [HALF, 0, 0], ...c, seg: 10 });
    p.torus(0.15, 0.04, { at: [s * 0.52, 1.66, 0.36], color: PAL.goldLight, mat: "metal", seg: 14 });
    striped(p, 5, (i, color) => p.box(0.24, 0.15, 0.3, { at: [s * (0.34 + Math.sin(i * 0.6) * 0.07), 2.88 - i * 0.145, 0.02], rot: [0, s * 0.3, s * -0.08], color, bevel: 0.03 }));
    p.sphere(0.055, { at: [s * 0.12, 2.76, 0.26], scale: [1.3, 0.6, 0.6], color: 0x14121a, mat: "gloss", seg: 8 });
  });
  p.lathe([[0.001, 0], [0.4, 0], [0.42, 0.35], [0.52, 0.75], [0.2, 0.95], [0.001, 1]], { at: [0, 1.5, -0.15], scale: [1, 1, 0.75], ...c, seg: 18 });
  for (let i = 0; i < 3; i += 1) p.torus(0.42 - i * 0.08, 0.045, { at: [0, 2.2 + i * 0.08, -0.12], rot: [HALF + 0.2, 0, 0], scale: [1, 0.8, 1], color: i % 2 ? LAPIS : PAL.goldLight, mat: "satin", seg: 20 });
  p.sphere(0.3, { at: [0, 2.7, 0], scale: [0.88, 1.1, 0.92], color: 0xe2bc7c, seg: 16 });
  p.cyl(0.05, 0.07, 0.3, { at: [0, 2.32, 0.22], color: PAL.gold, mat: "metal", seg: 8 });
  striped(p, 4, (i, color) => p.torus(0.31 - i * 0.05, 0.05, { at: [0, 2.86 + i * 0.075, -0.03], rot: [HALF - 0.15, 0, 0], color, seg: 18 }));
  p.lathe([[0.001, 0], [0.2, 0], [0.26, 0.22], [0.16, 0.48], [0.1, 0.62], [0.12, 0.7], [0.001, 0.76]], { at: [0, 3.02, -0.05], color: 0xf2ead8, mat: "satin", seg: 16 });
  if (lit) p.halo({ at: [0, 1.4, 1.2], color: 0xffb45a, size: 3.4, alpha: 0.22 });
});

/** Papyrus column with painted glyph bands. */
defineProp("glyphColumn", (p, { h = 3.4 }) => {
  p.cyl(0.52, 0.58, 0.24, { at: [0, 0.12, 0], color: 0x1c1726, mat: "lacquer", seg: 24 });
  p.cyl(0.36, 0.42, h - 0.9, { at: [0, 0.24 + (h - 0.9) / 2, 0], color: SANDSTONE, mat: "satin", seg: 24 });
  p.radial(3, 0, () => p.picture(0.5, h - 1.5, { key: "column-glyphs", at: [0, h / 2 - 0.1, 0.405], rot: [-0.02, 0, 0], res: 96, boost: 0.8, transparent: true, draw: (ctx, w, ch) => { glyphs(ctx, 0, 0, w * 0.46, ch, 9, "#7a3a16", 21); glyphs(ctx, w * 0.52, 0, w * 0.46, ch, 9, "#1f4f8a", 22); } }), { start: -0.95 });
  striped(p, 5, (i, color) => p.cyl(0.425 - i * 0.004, 0.425 - i * 0.004, 0.07, { at: [0, 0.4 + i * 0.075, 0], color, mat: "satin", seg: 24 }));
  p.lathe([[0.36, 0], [0.4, 0.1], [0.46, 0.35], [0.66, 0.58], [0.6, 0.62], [0.001, 0.62]], { at: [0, h - 0.66, 0], color: 0x2f7d6a, grad: PAL.goldLight, mat: "satin", seg: 24 });
  p.radial(12, 0.47, () => p.box(0.07, 0.42, 0.04, { at: [0, h - 0.32, 0], rot: [0.42, 0, 0], color: LAPIS, bevel: 0 }));
  p.halo({ at: [0, 0.6, 0.6], color: 0xffb45a, size: 1.8, alpha: 0.2 });
});

/** Round bar with an obelisk through the middle, 4.4 across; barkeep inside, on +Z. */
defineProp("obeliskBar", (p) => {
  const R = 1.85;
  p.lathe([[R - 0.12, 0], [R + 0.12, 0], [R + 0.12, 0.88], [R - 0.12, 0.88]], { color: 0x201a2c, mat: "lacquer", seg: 48 });
  p.lathe([[R - 0.3, 0.88], [R + 0.34, 0.88], [R + 0.36, 0.92], [R + 0.34, 0.97], [R - 0.3, 0.97], [R - 0.3, 0.88]], { color: 0x14101c, mat: "lacquer", seg: 48 });
  p.torus(R + 0.35, 0.025, { at: [0, 0.92, 0], rot: [HALF, 0, 0], color: PAL.gold, mat: "metal", seg: 60 });
  p.torus(R + 0.2, 0.025, { at: [0, 0.82, 0], rot: [HALF, 0, 0], color: 0x6ad8e8, mat: "glow", boost: 1.8, seg: 60, tubeSeg: 5 });
  p.torus(R + 0.3, 0.03, { at: [0, 0.2, 0], rot: [HALF, 0, 0], color: PAL.gold, mat: "metal", seg: 48 });
  p.radial(18, R + 0.13, (i) => p.extrude([[-0.2, -0.24], [0.2, -0.24], [0, 0.26]], 0.03, { at: [0, 0.5, 0], color: i % 2 ? LAPIS : PAL.gold, mat: i % 2 ? "gloss" : "metal" }));
  p.radial(12, R + 0.1, (i) => { if (i % 3) p.cyl(0.04, 0.03, 0.12, { at: [0, 1.03, 0], color: [0xffb65a, 0x6ad8e8, 0xff6f8a][i % 3], mat: "gloss", seg: 8 }); });
  p.group({ at: [0, 0, -0.75] }, () => {
    p.block(1.1, 0.8, 1.1, { color: 0x2a2034, mat: "gloss", bevel: 0.04 });
    for (let t = 0; t < 3; t += 1) { const s = 1 - t * 0.24; p.box(1.2 * s, 0.04, 1.2 * s, { at: [0, 0.82 + t * 0.44, 0], color: PAL.gold, mat: "metal", bevel: 0 }); p.box(1.2 * s, 0.02, 0.02, { at: [0, 0.79 + t * 0.44, 0.6 * s], color: 0xffc46a, mat: "glow", boost: 1.8, bevel: 0 }); for (let i = 0; i < 16; i += 1) { const e = -0.5 * s + ((i % 4) / 3) * s; const [x, z] = [[e, 0.5 * s], [e, -0.5 * s], [0.5 * s, e], [-0.5 * s, e]][Math.floor(i / 4)]; p.cyl(0.035, 0.045, 0.28, { at: [x, 0.98 + t * 0.44, z], color: [0xd8792a, 0x3f8a58, 0xf0e2c0, 0x3a6fb0, 0x8a2a3a][(i + t) % 5], mat: "gloss", seg: 7 }); } }
    p.cyl(0.3, 0.46, 4.6, { at: [0, 2.5, 0], rot: [0, Math.PI / 4, 0], color: 0x1a1426, mat: "lacquer", seg: 4 });
    p.cyl(0.001, 0.32, 0.55, { at: [0, 5.07, 0], rot: [0, Math.PI / 4, 0], color: PAL.goldLight, mat: "metal", seg: 4 });
    for (const a of [0, HALF, -HALF]) p.group({ rot: [0, a, 0] }, () => p.picture(0.34, 3, { key: "bar-glyphs", at: [0, 3.2, 0.27], rot: [-0.025, 0, 0], res: 64, boost: 1.7, transparent: true, draw: (ctx, w, h) => glyphs(ctx, 0, 0, w, h, 10, "#ffcf7a", 17) }));
    p.halo({ at: [0, 3.4, 0.6], color: 0xffb45a, size: 3.6, alpha: 0.18 });
  });
  p.radial(7, 2.55, () => {
    p.lathe([[0.001, 0], [0.2, 0], [0.2, 0.03], [0.035, 0.08], [0.03, 0.56], [0.001, 0.56]], { color: PAL.gold, mat: "metal", seg: 12 });
    p.cyl(0.21, 0.18, 0.1, { at: [0, 0.6, 0], color: LAPIS, mat: "satin", seg: 16 });
  }, { start: Math.PI + 0.9 - 0.45 });
  p.light({ at: [0, 3, 1.6], color: 0xffc27a, intensity: 7, distance: 6.5, halo: 0 });
});

/** Papyrus reeds and lotus for a pool edge. */
defineProp("lotusReeds", (p, { n = 9 }) => {
  p.grounding = 0;
  for (let i = 0; i < n; i += 1) {
    const x = (p.rand() - 0.5) * 1.3; const z = (p.rand() - 0.5) * 0.6; const h = 0.7 + p.rand() * 0.7;
    p.post(0.018, h, { at: [x, -0.1, z], color: PAL.leaf, mat: "leaf", seg: 5 });
    p.radial(7, 0, () => p.box(0.016, 0.012, 0.24, { at: [0, h - 0.06, 0.09], rot: [-0.5, 0, 0], color: PAL.leafLight, mat: "leaf", bevel: 0 }), { y: 0 });
    p.group({ at: [x, h - 0.08, z] }, () => p.radial(7, 0.08, () => p.box(0.02, 0.012, 0.2, { rot: [-0.55, 0, 0], color: PAL.leafLight, mat: "leaf", bevel: 0 })));
  }
  for (const [x, z] of [[-0.8, 0.45], [0.3, 0.55], [0.95, 0.3]]) {
    p.cyl(0.24, 0.24, 0.012, { at: [x, -0.075, z], color: 0x3f8a58, seg: 14 });
    p.group({ at: [x, -0.02, z] }, () => { p.radial(7, 0.06, () => p.cone(0.04, 0.17, { at: [0, 0.05, 0], rot: [0.6, 0, 0], color: 0xff9ac8, seg: 5 })); p.sphere(0.045, { at: [0, 0.07, 0], color: 0xffe28a, mat: "glow", boost: 1.5, seg: 6 }); });
  }
});

/** Upright gilded sarcophagus, facing +Z. */
defineProp("sarcophagus", (p) => {
  p.block(1.2, 0.18, 0.9, { color: 0x1c1726, mat: "lacquer", bevel: 0.04 });
  const outline = [[-0.3, 0], [0.3, 0], [0.42, 0.9], [0.5, 1.45], [0.4, 1.68], [0.32, 1.76], [0.32, 2], [0.18, 2.18], [-0.18, 2.18], [-0.32, 2], [-0.32, 1.76], [-0.4, 1.68], [-0.5, 1.45], [-0.42, 0.9]];
  p.group({ at: [0, 0.18, 0], rot: [-0.06, 0, 0] }, () => {
    p.extrude(outline, 0.42, { color: LAPIS, mat: "gloss", bevel: 0.04 });
    p.extrude(outline.map(([x, y]) => [x * 0.88, y * 0.95 + 0.05]), 0.12, { at: [0, 0, 0.26], color: PAL.gold, mat: "metal", bevel: 0.05 });
    striped(p, 7, (i, color) => p.box(0.66 + Math.min(i, 4) * 0.035, 0.07, 0.05, { at: [0, 0.3 + i * 0.13, 0.38], color, bevel: 0.015 }));
    p.sphere(0.19, { at: [0, 1.86, 0.32], scale: [0.88, 1.1, 0.7], color: 0xf0c884, mat: "satin", seg: 14 });
    p.mirror((s) => { p.sphere(0.035, { at: [s * 0.075, 1.9, 0.45], scale: [1.4, 0.7, 0.6], color: 0x14121a, seg: 6 }); p.capsule(0.06, 0.4, { at: [s * 0.14, 1.36, 0.4], rot: [0, 0, s * 0.95], color: 0xf0c884, seg: 8 }); striped(p, 5, (i, color) => p.box(0.1, 0.075, 0.12, { at: [s * 0.23, 1.98 - i * 0.075, 0.32], color, bevel: 0.015 })); });
  });
  p.halo({ at: [0, 1.3, 0.8], color: 0xffc46a, size: 2.4, alpha: 0.2 });
});

/** Bronze fire bowl on a tapered stand. */
defineProp("fireBowl", (p, { h = 1, c = 0xffa040, base = 0x1c1726 }) => {
  p.lathe([[0.001, 0], [0.26, 0], [0.24, 0.08], [0.1, 0.2], [0.09, h - 0.2], [0.34, h], [0.36, h + 0.08], [0.3, h + 0.05], [0.001, h]], { color: base, mat: "metal", seg: 18 });
  p.torus(0.355, 0.022, { at: [0, h + 0.08, 0], rot: [HALF, 0, 0], color: PAL.gold, mat: "metal", seg: 20 });
  p.move({ at: [0, h + 0.05, 0] }, (m) => { for (const [x, z, r, fh, col] of [[0, 0, 0.2, 0.62, c], [0.12, 0.05, 0.12, 0.4, 0xffc85a], [-0.11, 0.07, 0.11, 0.36, 0xffc85a], [0, 0.1, 0.1, 0.32, 0xfff0b0]]) m.cone(r, fh, { at: [x, fh / 2, z], color: col, mat: "glow", boost: 1.1, seg: 7 }); }, (o, t, i) => { o.scale.set(1, 1 + Math.sin(t * 9 + i * 3) * 0.1 + Math.sin(t * 14.3 + i) * 0.07, 1); o.rotation.y = t * 0.8; });
  p.light({ at: [0, h + 1.9, 0.3], color: c, intensity: 5, distance: 5.5, halo: 0 });
  p.halo({ at: [0, h + 0.4, 0.1], color: c, size: 1.6, alpha: 0.2, flicker: 0.15 });
});

// ─── Excalibur courtyard ───────────────────────────────────────────────────

/** Battlements for the top of a wall run along X, `w` long. */
defineProp("battlement", (p, { w = 6, c = CASTLE }) => { p.grounding = 0; p.flood = () => 0.42; p.box(w, 0.16, 0.5, { at: [0, 0.06, -0.12], color: c, mat: "satin", bevel: 0 }); merlons(p, w, 0.42, 0.34, c, 0.5); });
defineProp("castleTurret", (p, { r = 1, h = 4, roof = ROOF_RED, open = false, stone = false, fins = 0, tall = 3.4 }) => { p.flood = uplit; turret(p, { r, h, roof: open ? null : roof, fins, tall, c: stone ? ASHLAR : CASTLE }); });

/** The castle behind the throne, 15 wide: a wide low gate with a gallery over it, the great round tower, and white towers with their spires crowding up behind. */
defineProp("castleKeep", (p) => {
  p.grounding = 0.1; p.flood = uplit;
  rampart(p, 15, 4.4, 1.6, [0, 0, -0.8], CASTLE, { joints: true });
  gateArch(p, { w: 6, h: 3.4, z: 0.02 });
  p.group({ at: [0, 1.62, 0.04] }, () => { p.box(5.3, 0.1, 0.24, { at: [0, 0, 0], color: CASTLE, mat: "satin", bevel: 0 }); blindArcade(p, 5.3, 0.56, 0.08, CASTLE); });
  for (const x of [-2.6, -1.3, 1.3, 2.6]) { p.cyl(0.17, 0.19, 2.7, { at: [x, 1.35, 0.2], color: CASTLE, mat: "satin", seg: 12 }); p.cyl(0.26, 0.18, 0.2, { at: [x, 2.72, 0.2], color: CASTLE, mat: "satin", seg: 12 }); p.cyl(0.25, 0.3, 0.26, { at: [x, 0.13, 0.2], color: CASTLE, mat: "satin", seg: 12 }); p.halo({ at: [x, 0.4, 0.6], color: 0xfff4e2, size: 1.7, alpha: 0.5, night: true }); }
  turret(p, { at: [-5.6, 0, 0.1], r: 1.15, h: 4.6, roof: null, c: ASHLAR, fins: 9, seg: 24 });
  turret(p, { at: [5.2, 0, -0.1], r: 0.92, h: 4.9, roof: ROOF_BLUE, tall: 3.3 });
  [[-7.6, -0.9, 0.62, 4.6, ROOF_RED, 3.4], [-3.4, -1.5, 0.66, 5.9, ROOF_RED, 3.4], [-1.9, -2.7, 0.6, 7, ROOF_GOLD, 4.4], [-5.2, -3, 0.84, 6.4, ROOF_BLUE, 3.4], [0.7, -2.4, 0.98, 6.5, ROOF_RED, 3.3], [3.1, -3.2, 0.62, 7.3, ROOF_GOLD, 4.2], [3.5, -1.5, 0.56, 5.4, ROOF_RED, 3], [7.7, -1.2, 0.74, 5.6, null, 3], [6.6, -3, 0.66, 6.8, ROOF_RED, 3.6]].forEach(([x, z, r, h, roof, tall]) => turret(p, { at: [x, 0, z], r, h, roof, tall }));
  // A square tower with tall leaded lights, crenellated.
  p.group({ at: [-8.9, 0, -2.6] }, () => { rampart(p, 2.2, 6.2, 2.2, [0, 0, 0], CASTLE, { niches: false }); p.mirror((s) => { p.extrude(pointed(0.72, 1.7, 0.42), 0.06, { at: [s * 0.5, 3.5, 1.1], color: CASTLE, mat: "satin" }); p.extrude(pointed(0.54, 1.5, 0.36), 0.05, { at: [s * 0.5, 3.6, 1.125], color: 0xffd9a0, mat: "window" }); p.box(0.03, 1.4, 0.03, { at: [s * 0.5, 4.3, 1.16], color: 0x3a3438, bevel: 0 }); for (const y of [4, 4.4, 4.8]) p.box(0.5, 0.025, 0.03, { at: [s * 0.5, y, 1.16], color: 0x3a3438, bevel: 0 }); }); });
  p.flood = null;
  p.picture(3.9, 0.52, { key: "keep-name", at: [0, 3.98, 0.045], res: 512, boost: 1.5, transparent: true, draw: lettering(["EXCALIBUR"], { bg: null, fg: "#fff6e4" }) });
  p.mirror((s) => { p.extrude([[-0.4, 0], [0.4, 0], [0.4, -1.7], [0, -2.05], [-0.4, -1.7]], 0.05, { at: [s * 3.72, 3.2, 0.1], color: s > 0 ? 0x2f5ea8 : 0xb3263e, mat: "fabric" }); p.box(1, 0.08, 0.08, { at: [s * 3.72, 3.22, 0.13], color: PAL.goldLight, mat: "metal", bevel: 0.02 }); p.cyl(0.2, 0.2, 0.03, { at: [s * 3.72, 2.3, 0.14], rot: [HALF, 0, 0], color: PAL.goldLight, mat: "metal", seg: 18 }); });
});

/** Gilded throne under a canopy, on a three-step carpeted dais, 5 wide. */
defineProp("throneDais", (p) => {
  for (let i = 0; i < 3; i += 1) { p.block(5 - i * 0.8, 0.2, 3 - i * 0.62, { at: [0, i * 0.2, -i * 0.28], color: 0xb8ab98, mat: "satin", bevel: 0.03 }); p.box(1.5, 0.02, 0.62, { at: [0, 0.21 + i * 0.2, 1.2 - i * 0.6], color: PAL.crimson, mat: "fabric", bevel: 0 }); p.box(1.5, 0.2, 0.02, { at: [0, 0.1 + i * 0.2, 1.51 - i * 0.59], color: PAL.crimson, mat: "fabric", bevel: 0 }); }
  p.group({ at: [0, 0.6, -0.55] }, () => {
    const g = { color: PAL.gold, mat: "metal" };
    p.block(1.1, 0.45, 0.9, { ...g, bevel: 0.05 }); p.box(0.9, 0.14, 0.76, { at: [0, 0.5, 0.05], color: PAL.crimson, mat: "satin", bevel: 0.06 });
    p.extrude([[-0.55, 0], [0.55, 0], [0.6, 1.4], [0.34, 1.62], [0.2, 1.55], [0, 1.95], [-0.2, 1.55], [-0.34, 1.62], [-0.6, 1.4]], 0.14, { at: [0, 0.4, -0.4], ...g, bevel: 0.03 });
    p.box(0.84, 1.1, 0.06, { at: [0, 1.1, -0.3], color: PAL.crimson, mat: "satin", bevel: 0.05 });
    for (let i = 0; i < 9; i += 1) p.sphere(0.022, { at: [-0.26 + (i % 3) * 0.26, 0.86 + Math.floor(i / 3) * 0.26, -0.265], color: PAL.goldLight, mat: "metal", seg: 6 });
    p.sphere(0.1, { at: [0, 2.02, -0.33], color: 0xff3a4a, mat: "glow", boost: 1.1, seg: 10 });
    p.mirror((s) => { p.box(0.16, 0.12, 0.8, { at: [s * 0.52, 0.8, 0], ...g, bevel: 0.05 }); p.sphere(0.11, { at: [s * 0.52, 0.86, 0.42], ...g, seg: 10 }); p.block(0.1, 0.36, 0.1, { at: [s * 0.52, 0.42, 0.36], ...g }); p.sphere(0.09, { at: [s * 0.57, 1.92, -0.4], ...g, seg: 8 }); });
  });
  p.mirror((s) => { p.post(0.07, 3.3, { at: [s * 1.55, 0.4, -1.1], color: PAL.gold, mat: "metal", seg: 10 }); p.box(0.06, 1.9, 0.7, { at: [s * 1.5, 2.6, -1.2], rot: [0, s * 0.3, 0], color: 0x7a1a3a, mat: "fabric", bevel: 0.02 }); });
  p.box(3.3, 2.4, 0.08, { at: [0, 2.4, -1.42], color: 0x5a1230, grad: 0x8c1f43, mat: "fabric", bevel: 0 });
  p.box(3.5, 0.44, 1.2, { at: [0, 3.72, -0.9], color: 0x8c1f43, mat: "fabric", bevel: 0.06 });
  for (let i = 0; i < 9; i += 1) { const x = -1.56 + i * 0.39; p.extrude([[-0.19, 0], [0.19, 0], [0, -0.34]], 0.04, { at: [x, 3.52, -0.28], color: i % 2 ? PAL.goldLight : 0x8c1f43, mat: "fabric" }); }
  p.light({ at: [0, 3.2, 1.6], color: 0xffcf8a, intensity: 7, distance: 7, halo: 3, haloAlpha: 0.12 });
}, { solid: [5, 3] });

/** The lists, 16 × 3.6: tilt rail, striped fence and two knights who ride at each other for ever. */
defineProp("joustingLists", (p, { w = 16, d = 3.6 }) => {
  p.grounding = 0.1;
  p.box(w - 0.5, 0.02, d - 0.4, { at: [0, 0.012, 0], color: 0xb98a52, mat: "matte", bevel: 0 });
  for (let i = 0; i < 26; i += 1) p.disc(0.1, { at: [(p.rand() - 0.5) * (w - 2), 0.026, (i % 2 ? 0.95 : -0.95) + (p.rand() - 0.5) * 0.4], color: 0x8a6234, mat: "matte", seg: 7 });
  const rail = (z, y, n) => { for (let i = 0; i < n; i += 1) p.box(w / n, 0.2, 0.1, { at: [-w / 2 + ((i + 0.5) / n) * w, y, z], color: i % 2 ? 0xf2e6cc : (z ? 0x2f5ea8 : 0xb3263e), mat: "satin", bevel: 0.02 }); };
  rail(0, 0.95, 16); rail(0, 0.55, 16);
  for (let i = 0; i <= 8; i += 1) { p.block(0.14, 1.1, 0.14, { at: [-w / 2 + (i / 8) * w, 0, 0], color: PAL.walnut, mat: "satin", bevel: 0.02 }); p.mirror((s) => { p.block(0.12, 0.62, 0.12, { at: [-w / 2 + (i / 8) * w, 0, s * d / 2], color: PAL.walnut, bevel: 0.02 }); p.sphere(0.09, { at: [-w / 2 + (i / 8) * w, 0.68, s * d / 2], color: PAL.goldLight, mat: "metal", seg: 8 }); }); }
  rail(d / 2, 0.44, 16); rail(-d / 2, 0.44, 16);
  const run = w / 2 - 1.6;
  for (const s of [1, -1]) p.move({ at: [0, 0.03, s * 0.98] }, (m) => charger(m, s > 0 ? { rider: true } : { rider: true, coat: 0xd8cdbc, c: 0x2f5ea8, c2: 0xf2ead8 }), (o, t) => {
    // Wait at the end of the lists, turn, then charge.
    const u = (t * 0.16) % 2; const back = u >= 1; const k = Math.min(1, Math.max(0, ((u % 1) - 0.3) / 0.62)); const e = k * k * (3 - 2 * k);
    const dir = back ? -s : s; const turn = Math.min(1, (u % 1) / 0.22);
    o.position.x = dir * run * (e * 2 - 1);
    o.position.y = k > 0 && k < 1 ? Math.abs(Math.sin(t * 9)) * 0.12 : 0;
    o.rotation.y = dir * HALF + (1 - turn) * Math.PI;
    o.rotation.x = k > 0 && k < 1 ? Math.sin(t * 9) * 0.05 : 0;
  });
}, { solid: [16, 3.6] });

/** Suit of armour on a plinth, resting on a sword. */
defineProp("armourSuit", (p, { plume = 0xb3263e }) => {
  const m = { color: 0xaeb6c4, mat: "metal" }; const g = { color: PAL.gold, mat: "metal" };
  p.block(0.8, 0.3, 0.7, { color: 0x5a3820, mat: "gloss", bevel: 0.05 });
  p.group({ at: [0, 0.3, 0] }, () => {
    p.mirror((s) => { p.box(0.17, 0.1, 0.32, { at: [s * 0.13, 0.05, 0.06], ...m, bevel: 0.04 }); p.cyl(0.085, 0.07, 0.42, { at: [s * 0.13, 0.3, 0], ...m, seg: 12 }); p.sphere(0.095, { at: [s * 0.13, 0.54, 0.03], ...g, seg: 10 }); p.cyl(0.11, 0.09, 0.38, { at: [s * 0.13, 0.74, 0], ...m, seg: 12 }); p.sphere(0.16, { at: [s * 0.33, 1.36, 0], scale: [1, 0.85, 1], ...m, seg: 12 }); p.capsule(0.07, 0.24, { at: [s * 0.36, 1.14, 0.05], rot: [-0.3, 0, 0], ...m, seg: 8 }); p.capsule(0.065, 0.26, { at: [s * 0.22, 0.98, 0.22], rot: [-1.2, 0, s * -0.9], ...m, seg: 8 }); });
    p.lathe([[0.001, 0], [0.24, 0], [0.19, 0.12], [0.27, 0.4], [0.2, 0.56], [0.001, 0.6]], { at: [0, 0.88, 0], scale: [1, 1, 0.8], ...m, seg: 18 }); p.torus(0.2, 0.03, { at: [0, 1, 0], rot: [HALF, 0, 0], scale: [1, 0.8, 1], ...g, seg: 18 });
    p.sphere(0.18, { at: [0, 1.64, 0], scale: [0.95, 1.15, 1.05], ...m, seg: 16 }); p.box(0.24, 0.035, 0.05, { at: [0, 1.66, 0.165], color: 0x0c0a10, bevel: 0 }); p.box(0.03, 0.26, 0.05, { at: [0, 1.62, 0.185], ...g, bevel: 0 });
    p.tube([[0, 1.84, 0], [0, 2.02, -0.08], [0, 1.96, -0.26], [0, 1.74, -0.32]], 0.06, { color: plume, mat: "fabric" });
    p.box(0.07, 0.95, 0.025, { at: [0, 0.48, 0.34], color: 0xe0e6f0, mat: "metal", bevel: 0 }); p.box(0.34, 0.06, 0.06, { at: [0, 0.95, 0.34], ...g, bevel: 0.02 }); p.cyl(0.03, 0.03, 0.2, { at: [0, 1.07, 0.34], color: 0x5a1226, seg: 8 }); p.sphere(0.05, { at: [0, 1.2, 0.34], ...g, seg: 8 });
  });
});

/** Striped pavilion with drawn-back flaps, open on +Z; 3.4 across. */
defineProp("stripedTent", (p, { c = 0xb3263e, c2 = 0xf2e6cc, goods = "arms" }) => {
  const n = 16; const R = 1.65; const H = 1.7;
  for (let i = 0; i < n; i += 1) {
    const a = ((i + 0.5) / n) * Math.PI * 2; const front = Math.cos(a) > 0.8; const color = i % 2 ? c : c2;
    p.group({ rot: [0, a, 0] }, () => {
      if (!front) p.box(0.66, H, 0.05, { at: [0, H / 2, R * 0.985], color, mat: "fabric", bevel: 0 });
      p.extrude([[-0.36, 0], [0.36, 0], [0, 2.06]], 0.03, { at: [0, H, R + 0.06], rot: [-0.95, 0, 0], color, mat: "fabric" });
      p.cyl(0.18, 0.18, 0.04, { at: [0, H, R + 0.08], rot: [HALF, 0, 0], color: i % 2 ? c2 : c, mat: "fabric", seg: 10 });
    });
  }
  p.mirror((s) => { p.tube([[s * 0.98, 0, 1.38], [s * 0.86, 0.8, 1.5], [s * 0.4, H - 0.04, 1.62]], 0.1, { color: c, mat: "fabric", seg: 8 }); p.torus(0.13, 0.03, { at: [s * 0.87, 0.8, 1.5], rot: [HALF, 0, 0], color: PAL.gold, mat: "metal", seg: 12 }); });
  p.sphere(0.12, { at: [0, H + 1.24, 0], color: PAL.goldLight, mat: "metal", seg: 10 }); p.post(0.02, 0.7, { at: [0, H + 1.3, 0], color: PAL.gold, mat: "metal", seg: 6 }); p.extrude([[0, 0], [0.6, 0.14], [0, 0.3]], 0.02, { at: [0.02, H + 1.68, 0], color: c, mat: "fabric" });
  p.cyl(R * 0.94, R * 0.94, 0.02, { at: [0, 0.012, 0], color: 0x7a2a34, mat: "fabric", seg: 24 });
  p.group({ at: [0, 0, 0.15] }, () => {
    p.block(1.3, 0.5, 0.5, { at: [0, 0, 0.1], color: PAL.walnut, mat: "satin", bevel: 0.03 });
    for (let i = 0; i < 4; i += 1) {
      const x = -0.48 + i * 0.32;
      if (goods === "arms") { p.extrude([[-0.13, 0.16], [0.13, 0.16], [0.13, -0.02], [0, -0.2], [-0.13, -0.02]], 0.04, { at: [x, 0.7, 0.1], rot: [-0.3, 0, 0], color: ROOFS[i], mat: "gloss", bevel: 0.01 }); p.extrude([[-0.03, 0.12], [0.03, 0.12], [0.03, -0.12], [-0.03, -0.12]], 0.05, { at: [x, 0.7, 0.115], rot: [-0.3, 0, 0], color: PAL.goldLight }); } else { p.sphere(0.13, { at: [x, 0.62, 0.1], color: [0xe0405a, 0x3a7ae0, 0xffc24a, 0x4ac08a][i], mat: "gloss", seg: 12 }); p.cyl(0.08, 0.1, 0.05, { at: [x, 0.52, 0.1], color: PAL.gold, mat: "metal", seg: 10 }); }
    }
  });
  p.halo({ at: [0, 1.2, 1], color: 0xffb060, size: 3, alpha: 0.22 });
});

/** Mead counter, 4 wide, tapped barrels on the back rack; keeper stands between. */
defineProp("meadBar", (p) => {
  for (let i = 0; i < 4; i += 1) p.box(1, 0.86, 0.5, { at: [-1.5 + i, 0.44, 0.75], color: i % 2 ? 0x7a4e2c : 0x6a4226, mat: "satin", bevel: 0.05 });
  p.box(4.3, 0.12, 0.84, { at: [0, 0.94, 0.75], color: 0x9a683c, mat: "gloss", bevel: 0.04 });
  for (let i = 0; i < 6; i += 1) p.group({ at: [-1.75 + i * 0.68, 1, 0.78 + (i % 2) * 0.12] }, () => { p.cyl(0.075, 0.085, 0.2, { at: [0, 0.1, 0], color: i % 3 ? 0xa8743c : 0xb0b6c0, mat: i % 3 ? "satin" : "metal", seg: 12 }); p.cyl(0.075, 0.075, 0.04, { at: [0, 0.21, 0], color: 0xfff6e0, seg: 12 }); p.torus(0.055, 0.016, { at: [0.1, 0.1, 0], color: 0x6a4226, seg: 10, tubeSeg: 5 }); });
  p.block(4.2, 0.5, 0.7, { at: [0, 0, -1], color: 0x4a2c18, mat: "satin", bevel: 0.03 });
  for (let i = 0; i < 4; i += 1) p.group({ at: [-1.5 + i, 0.9, -1], rot: [HALF, 0, 0] }, () => {
    p.lathe([[0.001, -0.42], [0.32, -0.42], [0.42, 0], [0.32, 0.42], [0.001, 0.42]], { color: 0x8a5a30, mat: "satin", seg: 18 });
    for (const y of [-0.3, 0.3]) p.torus(0.36, 0.025, { at: [0, y, 0], rot: [HALF, 0, 0], color: 0x3a343c, mat: "metal", seg: 20, tubeSeg: 5 });
    p.cyl(0.27, 0.27, 0.02, { at: [0, 0.43, 0], color: 0xb0804a, seg: 16 }); p.cyl(0.03, 0.03, 0.16, { at: [0, 0.5, 0.12], color: PAL.gold, mat: "metal", seg: 8 });
  });
  p.mirror((s) => { p.block(0.14, 2.6, 0.14, { at: [s * 2.05, 0, 0.98], color: PAL.walnut, bevel: 0.02 }); p.block(0.14, 1.95, 0.14, { at: [s * 2.05, 0, -1.3], color: PAL.walnut, bevel: 0.02 }); });
  for (let i = 0; i < 9; i += 1) p.box(0.49, 0.06, 0.9, { at: [-1.96 + i * 0.49, 1.92, -1.02], rot: [0.2, 0, 0], color: i % 2 ? 0x2f5ea8 : 0xf2e6cc, mat: "fabric", bevel: 0 });
  p.box(4.3, 0.14, 0.14, { at: [0, 2.64, 0.98], color: PAL.walnut, bevel: 0.02 }); p.box(2.4, 0.5, 0.1, { at: [0, 2.36, 1.06], color: 0x4a2c18, mat: "satin", bevel: 0.04 }); p.picture(2.2, 0.4, { key: "mead-sign", at: [0, 2.36, 1.12], res: 256, boost: 1.3, draw: lettering(["MEAD & MOCKTAILS"], { bg: "#4a2c18" }) });
  p.light({ at: [0, 3, 1.9], color: 0xffb868, intensity: 5.5, distance: 5.5, halo: 2.6, haloAlpha: 0.14 });
});

/** Long feast table with benches and a proper spread. */
defineProp("feastTable", (p, { w = 3.6 }) => {
  p.box(w, 0.1, 0.95, { at: [0, 0.76, 0], color: 0x8a5a34, mat: "satin", bevel: 0.03 }); p.box(w + 0.02, 0.012, 0.34, { at: [0, 0.82, 0], color: PAL.crimson, mat: "fabric", bevel: 0 });
  p.mirror((s) => { p.block(0.14, 0.72, 0.8, { at: [s * (w / 2 - 0.4), 0, 0], color: 0x5a3820, bevel: 0.03 }); p.box(w - 0.2, 0.08, 0.32, { at: [0, 0.42, s * 0.82], color: 0x7a4e2c, mat: "satin", bevel: 0.02 }); for (const x of [-1, 1]) p.block(0.1, 0.4, 0.26, { at: [x * (w / 2 - 0.5), 0, s * 0.82], color: 0x5a3820, bevel: 0.02 }); });
  p.group({ at: [0, 0.82, 0] }, () => {
    p.cyl(0.34, 0.3, 0.04, { at: [0, 0.03, 0], color: 0xc8c4c4, mat: "metal", seg: 18 }); p.sphere(0.24, { at: [0, 0.18, 0], scale: [1.2, 0.8, 0.9], color: 0xb0662c, mat: "gloss", seg: 14 }); p.mirror((s) => p.capsule(0.055, 0.16, { at: [s * 0.27, 0.16, 0.08], rot: [0, 0, s * 0.9], color: 0xc07a38, mat: "gloss", seg: 8 }));
    for (let i = 0; i < 6; i += 1) { const x = -w / 2 + 0.4 + (i % 3) * ((w - 0.8) / 2); const z = i < 3 ? -0.32 : 0.32; if (Math.abs(x) > 0.1) { p.cyl(0.14, 0.12, 0.02, { at: [x, 0.02, z], color: 0xd8b05a, mat: "metal", seg: 14 }); p.sphere(0.06, { at: [x, 0.06, z], color: 0xc07a38, seg: 8 }); } p.cyl(0.05, 0.035, 0.15, { at: [x + 0.24, 0.085, z], color: PAL.gold, mat: "metal", seg: 10 }); }
    p.mirror((s) => { p.lathe([[0.001, 0], [0.1, 0], [0.02, 0.05], [0.02, 0.22], [0.001, 0.22]], { at: [s * 0.75, 0, 0], color: PAL.gold, mat: "metal", seg: 10 }); p.cyl(0.028, 0.03, 0.16, { at: [s * 0.75, 0.3, 0], color: 0xfff4dc, seg: 8 }); p.cone(0.025, 0.09, { at: [s * 0.75, 0.42, 0], color: 0xffc85a, mat: "glow", boost: 2, seg: 6 }); p.halo({ at: [s * 0.75, 0.42, 0], color: 0xffa850, size: 0.9, alpha: 0.4, flicker: 0.15 }); });
  });
});

/** Straw archery butt on an easel. */
defineProp("archeryButt", (p) => {
  p.mirror((s) => p.box(0.08, 1.8, 0.08, { at: [s * 0.4, 0.85, -0.12], rot: [0, 0, s * 0.16], color: 0x5a3820, bevel: 0.01 })); p.box(0.08, 1.7, 0.08, { at: [0, 0.8, -0.5], rot: [0.42, 0, 0], color: 0x5a3820, bevel: 0.01 });
  p.group({ at: [0, 1.02, 0.02], rot: [-0.12, 0, 0] }, () => {
    p.cyl(0.62, 0.62, 0.16, { rot: [HALF, 0, 0], color: 0xd8b05a, mat: "fabric", seg: 28 });
    [[0.54, 0xf4ead4], [0.43, 0x2a2430], [0.32, 0x2f7ac0], [0.21, 0xd2342c], [0.1, 0xffd35a]].forEach(([r, color], i) => p.cyl(r, r, 0.012, { at: [0, 0, 0.082 + i * 0.006], rot: [HALF, 0, 0], color, mat: "satin", seg: 28 }));
    for (const [x, y] of [[0.05, 0.03], [-0.19, 0.16], [0.24, -0.2]]) { p.cyl(0.012, 0.012, 0.55, { at: [x, y, 0.36], rot: [HALF + 0.06, 0, 0], color: 0xc79a54, seg: 6 }); p.box(0.07, 0.07, 0.12, { at: [x, y - 0.015, 0.6], color: 0xb3263e, bevel: 0 }); }
  });
});

/** Stone well with a shingled roof, coins glinting at the bottom. */
defineProp("wishingWell", (p) => {
  for (let r = 0; r < 3; r += 1) p.radial(12, 0.72, (i) => p.box(0.37, 0.25, 0.24, { at: [0, 0.13 + r * 0.25, 0], color: [0xb8ab98, 0xa89a86, 0xc4b8a4][(i + r) % 3], mat: "satin", bevel: 0.04 }), { start: r * 0.26 });
  p.cyl(0.62, 0.62, 0.02, { at: [0, 0.55, 0], color: 0x2f9ac0, mat: "glow", boost: 0.6, seg: 24 });
  p.mirror((s) => { p.block(0.13, 1.9, 0.13, { at: [s * 0.72, 0.4, 0], color: 0x5a3820, bevel: 0.02 }); for (let i = 0; i < 4; i += 1) p.box(1.9, 0.05, 0.3, { at: [0, 2.68 - i * 0.16, s * (0.12 + i * 0.2)], rot: [s * 0.68, 0, 0], color: i % 2 ? 0x8c1f33 : 0xa83a3a, mat: "satin", bevel: 0.01 }); });
  p.cyl(0.07, 0.07, 1.4, { at: [0, 1.75, 0], rot: [0, 0, HALF], color: 0x8a5a34, seg: 10 }); p.cyl(0.012, 0.012, 0.6, { at: [0, 1.42, 0], color: 0xd8c08a, seg: 6 }); p.cyl(0.14, 0.11, 0.22, { at: [0, 1.05, 0], color: 0x8a5a34, mat: "satin", seg: 12 });
});

/** Curtain wall face, `w` × `h`: smooth white courses on a battered foot, shallow buttresses, pointed niches, hanging banners and torches. Yard side is +Z. */
defineProp("stripCurtain", (p, { w = 8, h = 2.4, seed = 1, torches = 2, tones = [0xb3263e, 0x2f5ea8] }) => {
  p.grounding = 0.18; p.flood = uplit; const m = { color: CASTLE, mat: "satin", bevel: 0 };
  p.box(w, h, 0.12, { at: [0, h / 2, 0], ...m, color: CREAM, grad: CASTLE }); p.extrude([[0, 0], [0.2, 0], [0.06, 0.42], [0, 0.42]], w, { at: [0, 0, 0.05], rot: [0, -HALF, 0], color: CREAM, mat: "satin" });
  courses(p, w, 0.44, h - 0.3, 0.063, 0xcdbf9f, 0.48);
  for (const [y, out] of [[h - 0.26, 0.05], [h - 0.18, 0.1], [h - 0.08, 0.16]]) p.box(w, 0.09, out, { at: [0, y, 0.06 + out / 2], ...m });
  const n = Math.max(1, Math.round(w / 2.6));
  for (let i = 0; i <= n; i += 1) p.extrude([[0, 0], [0.34, 0], [0.24, 0.5], [0.16, h - 0.5], [0, h - 0.3]], 0.42, { at: [(i / n - 0.5) * (w - 0.5), 0, 0.05], rot: [0, -HALF, 0], color: CASTLE, mat: "satin" });
  for (let i = 0; i < torches; i += 1) {
    const x = ((i + 0.5) / torches - 0.5) * w; p.extrude(pointed(0.52, 1), 0.05, { at: [x + (seed % 2 ? 0.75 : -0.75), h * 0.32, 0.08], ...m }); p.extrude(pointed(0.36, 0.84), 0.05, { at: [x + (seed % 2 ? 0.75 : -0.75), h * 0.36, 0.09], color: 0x64564a, mat: "matte" });
    p.group({ at: [x, h * 0.66, 0.2], rot: [0.35, 0, 0] }, () => { p.cyl(0.055, 0.03, 0.42, { color: 0x4a3420, seg: 8 }); p.torus(0.06, 0.018, { at: [0, 0.14, 0], rot: [HALF, 0, 0], color: 0x2a262c, mat: "metal", seg: 10 }); });
    p.move({ at: [x, h * 0.66 + 0.2, 0.3] }, (o) => { o.cone(0.09, 0.32, { at: [0, 0.14, 0], color: 0xffa040, mat: "glow", boost: 1.2, seg: 7 }); o.cone(0.05, 0.2, { at: [0.02, 0.09, 0.03], color: 0xffe0a0, mat: "glow", boost: 1.2, seg: 6 }); }, (o, t) => { o.scale.y = 1 + Math.sin(t * 11 + i * 2) * 0.16; }); p.halo({ at: [x, h * 0.66 + 0.35, 0.44], color: 0xff9a40, size: 1.5, alpha: 0.2, flicker: 0.14 });
    const bx = x + w / torches / 2; if (i < torches - 1) { p.flood = null; p.extrude([[-0.38, 0], [0.38, 0], [0.38, -1.2], [0, -1.5], [-0.38, -1.2]], 0.04, { at: [bx, h - 0.3, 0.26], color: tones[i % tones.length], mat: "fabric", bevel: 0 }); p.box(0.92, 0.07, 0.07, { at: [bx, h - 0.28, 0.28], color: PAL.goldLight, mat: "metal", bevel: 0.02 }); p.cyl(0.18, 0.18, 0.03, { at: [bx, h - 0.92, 0.3], rot: [HALF, 0, 0], color: PAL.goldLight, mat: "metal", seg: 18 }); p.box(0.1, 0.46, 0.03, { at: [bx, h - 0.92, 0.31], color: PAL.goldLight, mat: "metal", bevel: 0 }); p.flood = uplit; }
  }
});

/** Two loose boxes under a low lean-to, `w` long: a chestnut, a grey and one very tall guest. Open on +Z. */
defineProp("stripStable", (p, { w = 4.6 }) => {
  const wood = { color: 0x7a5230, mat: "satin", bevel: 0.02 }; const n = 3; const u = w / n;
  p.box(w, 1.9, 0.1, { at: [0, 0.95, -0.7], color: 0x4a3020, mat: "satin", bevel: 0 }); p.box(w - 0.1, 0.03, 1.4, { at: [0, 0.02, 0], color: 0xd8b05a, mat: "fabric", bevel: 0 });
  for (let i = 0; i <= n; i += 1) { p.block(0.13, 1.9, 0.13, { at: [-w / 2 + i * u, 0, 0.7], ...wood }); p.box(0.07, 1, 1.4, { at: [-w / 2 + i * u, 0.5, 0], ...wood }); }
  for (let i = 0; i < n; i += 1) { const x = -w / 2 + (i + 0.5) * u; for (let k = 0; k < 4; k += 1) p.box(u - 0.16, 0.2, 0.05, { at: [x, 0.16 + k * 0.23, 0.72], ...wood }); p.box(0.07, 1.05, 0.055, { at: [x, 0.5, 0.75], rot: [0, 0, 0.95], ...wood }); p.torus(0.12, 0.025, { at: [x, 1.62, 0.8], arc: Math.PI * 1.5, rot: [0, 0, -HALF / 2 - HALF], color: PAL.goldLight, mat: "metal", seg: 16 }); }
  for (let i = 0; i < Math.round(w / 0.3); i += 1) p.box(0.29, 0.05, 1, { at: [-w / 2 + (i + 0.5) * 0.3, 2.02 + (i % 2) * 0.015, -0.24], rot: [0.16, 0, 0], color: i % 3 ? 0x9a6a3a : 0x86582e, mat: "satin", bevel: 0.01 });
  // Horses look out over the half doors.
  for (const [i, coat, mane] of [[0, 0x7a4224, 0x2a1810], [1, 0xc8c0b8, 0x8a8480]]) p.move({ at: [-w / 2 + (i + 0.5) * u, 1, 0.5] }, (m) => {
    m.capsule(0.17, 0.5, { at: [0, 0.16, 0], rot: [0.75, 0, 0], color: coat, mat: "satin", seg: 12 }); m.sphere(0.17, { at: [0, 0.46, 0.3], color: coat, seg: 12 }); m.capsule(0.115, 0.26, { at: [0, 0.34, 0.5], rot: [1.95, 0, 0], color: coat, mat: "satin", seg: 12 }); m.sphere(0.11, { at: [0, 0.26, 0.66], color: mane, seg: 10 }); m.box(0.05, 0.02, 0.36, { at: [0, 0.5, 0.52], rot: [0.4, 0, 0], color: 0xf4ead8, bevel: 0 });
    m.mirror((s) => { m.cone(0.05, 0.16, { at: [s * 0.09, 0.66, 0.24], rot: [0, 0, s * -0.2], color: coat, seg: 6 }); m.sphere(0.034, { at: [s * 0.125, 0.48, 0.4], color: 0x14100f, mat: "gloss", seg: 8 }); }); for (let k = 0; k < 5; k += 1) m.sphere(0.08, { at: [0, 0.62 - k * 0.12, 0.2 - k * 0.11], scale: [0.6, 1, 1], color: mane, mat: "fabric", seg: 8 });
  }, (o, t) => { o.scale.setScalar(1.35); o.rotation.x = Math.sin(t * 0.7 + i * 2) * 0.12; o.rotation.y = Math.sin(t * 0.43 + i) * 0.3; });
  p.box(0.86, 0.36, 0.05, { at: [w / 2 - u / 2, 1.24, 0.8], color: 0xf2e6cc, bevel: 0.02 }); p.picture(0.82, 0.32, { key: "stable-camel", at: [w / 2 - u / 2, 1.24, 0.83], res: 192, lit: true, draw: lettering(["VISITING CAMEL", "back in 11 min"], { bg: "#f2e6cc", fg: "#5a1226", font: FONT_UI }) });
  p.sphere(0.12, { at: [-u / 2, 1.72, 0.86], color: 0xffc46a, mat: "glow", boost: 1.6, seg: 10 }); p.halo({ at: [-u / 2, 1.7, 1], color: 0xffb45a, size: 3.4, alpha: 0.4 });
  p.block(0.5, 0.4, 0.36, { at: [w / 2 - u / 2 + 0.2, 0.02, 0.1], color: 0xd8b05a, mat: "fabric", bevel: 0.06 }); p.lathe([[0.001, 0], [0.15, 0], [0.19, 0.28], [0.17, 0.28], [0.14, 0.04], [0.001, 0.04]], { at: [w / 2 - u / 2 - 0.4, 0, 1.02], color: 0x8a5a34, mat: "satin", seg: 14 });
}, { solid: [4.6, 1.8] });

/** An arm out of the lake, a sword nobody has the parking for. 3 high. */
defineProp("stripLake", (p) => {
  p.grounding = 0; const skin2 = { color: 0xf2d8c0, mat: "satin" };
  for (const [r, a] of [[0.7, 0.5], [1.1, 0.3]]) p.torus(r, 0.02, { at: [0, -0.06, 0], rot: [HALF, 0, 0], color: 0xbfe8ff, mat: "glow", boost: 0.8 * a, seg: 34, tubeSeg: 4 });
  p.move({}, (m) => {
    m.cyl(0.13, 0.17, 0.9, { at: [0, 0.3, 0], color: 0xf4f6ff, mat: "satin", seg: 14 }); m.lathe([[0.15, 0], [0.24, -0.16], [0.34, -0.5], [0.2, -0.46]], { at: [0, 0.78, 0], color: 0xdfeaff, mat: "fabric", seg: 16 }); m.capsule(0.085, 0.4, { at: [0, 0.98, 0], ...skin2, seg: 12 }); m.box(0.2, 0.2, 0.17, { at: [0, 1.32, 0], ...skin2, bevel: 0.06 }); for (let i = 0; i < 4; i += 1) m.capsule(0.032, 0.1, { at: [-0.07 + i * 0.047, 1.33, 0.09], rot: [0, 0, HALF], ...skin2, seg: 6 });
    m.cyl(0.035, 0.035, 0.42, { at: [0, 1.32, 0.03], color: 0x5a1226, seg: 8 }); m.sphere(0.07, { at: [0, 1.09, 0.03], color: PAL.goldLight, mat: "metal", seg: 10 }); m.box(0.62, 0.08, 0.1, { at: [0, 1.54, 0.03], color: PAL.goldLight, mat: "metal", bevel: 0.03 }); m.extrude([[-0.075, 0], [0.075, 0], [0.06, 1.3], [0, 1.52], [-0.06, 1.3]], 0.03, { at: [0, 1.57, 0.03], color: 0xe8f4ff, mat: "glow", boost: 1.1, bevel: 0.008 });
    m.halo({ at: [0, 2.3, 0.1], color: 0x9adfff, size: 3.6, alpha: 0.45 }); m.halo({ at: [0, 3, 0.1], color: 0xffffff, size: 0.9, alpha: 0.9, flicker: 0.5 });
  }, (o, t) => { o.position.y = Math.sin(t * 0.7) * 0.1; o.rotation.y = Math.sin(t * 0.4) * 0.3; });
  p.light({ at: [0, 2.4, 0.8], color: 0x9adfff, intensity: 6, distance: 6, halo: 0 });
});

/** Minstrels' stage: round boards, a painted backcloth and footlights. Stands 3.4 across, 0.3 high. */
defineProp("stripMinstrels", (p) => {
  p.cyl(1.7, 1.76, 0.28, { at: [0, 0.14, 0], color: 0x8a5a34, mat: "satin", seg: 36 }); for (let i = -5; i <= 5; i += 1) p.box(0.02, 0.012, Math.sqrt(Math.max(0, 1.62 ** 2 - (i * 0.3) ** 2)) * 2, { at: [i * 0.3, 0.285, 0], color: 0x5a3820, bevel: 0 }); p.torus(1.74, 0.04, { at: [0, 0.24, 0], rot: [HALF, 0, 0], color: PAL.goldLight, mat: "metal", seg: 44, tubeSeg: 5 });
  for (let i = 0; i < 9; i += 1) { const a = (i / 8 - 0.5) * 2.2; p.sphere(0.055, { at: [Math.sin(a) * 1.6, 0.34, Math.cos(a) * 1.6], color: 0xffd08a, mat: "glow", boost: 1.9, seg: 7 }); if (i % 2) p.halo({ at: [Math.sin(a) * 1.6, 0.36, Math.cos(a) * 1.6], color: 0xffb860, size: 0.9, alpha: 0.4 }); }
  for (let i = 0; i < 14; i += 1) p.extrude([[-0.12, 0], [0.12, 0], [0, -0.18]], 0.02, { at: [Math.sin((i / 13 - 0.5) * 2.6) * 1.78, 0.22, Math.cos((i / 13 - 0.5) * 2.6) * 1.78], rot: [0, (i / 13 - 0.5) * 2.6, 0], color: [0xb3263e, 0xffd35a, 0x2f5ea8][i % 3], mat: "fabric" });
  // Music that has got loose.
  for (let i = 0; i < 3; i += 1) p.move({}, (m) => { const c = [0xffd35a, 0x7de8e0, 0xff8ac0][i]; m.sphere(0.075, { scale: [1.3, 0.9, 0.7], color: c, mat: "glow", boost: 1.5, seg: 8 }); m.box(0.025, 0.34, 0.025, { at: [0.08, 0.17, 0], color: c, mat: "glow", boost: 1.5, bevel: 0 }); m.box(0.14, 0.05, 0.025, { at: [0.14, 0.32, 0], rot: [0, 0, -0.4], color: c, mat: "glow", boost: 1.5, bevel: 0 }); }, (o, t) => { const k = (t * 0.22 + i / 3) % 1; o.position.set(-0.5 + i * 0.5 + Math.sin(t * 1.6 + i * 2) * 0.24, 1.7 + k * 1.5, 0); o.rotation.z = Math.sin(t * 2 + i) * 0.3; o.scale.setScalar(Math.sin(k * Math.PI) + 0.001); });
}, { solid: [3.4, 3.4] });

/** Notice board: tonight's joust, the odds, and a lost-camel notice. */
defineProp("stripNotices", (p) => {
  p.mirror((s) => { p.block(0.14, 2.3, 0.14, { at: [s * 0.95, 0, 0], color: PAL.walnut, bevel: 0.02 }); p.sphere(0.1, { at: [s * 0.95, 2.36, 0], color: PAL.goldLight, mat: "metal", seg: 8 }); }); p.box(1.86, 1.5, 0.08, { at: [0, 1.4, 0], color: 0x6a4226, mat: "satin", bevel: 0.02 }); p.mirror((s) => p.box(2.1, 0.06, 0.3, { at: [0, 2.28, s * 0.12], rot: [s * 0.6, 0, 0], color: 0x8c1f33, mat: "satin", bevel: 0.01 }));
  p.picture(1.76, 1.4, { key: "yard-notices", at: [0, 1.4, 0.05], res: 512, lit: true, transparent: true, draw: (ctx, w, h) => {
    const sheet = (x, y, ww, hh, a, bg, lines) => { ctx.save(); ctx.translate(x * w, y * h); ctx.rotate(a); ctx.fillStyle = bg; ctx.fillRect(-ww * w / 2, -hh * h / 2, ww * w, hh * h); ctx.textAlign = "center"; ctx.textBaseline = "middle"; for (const [t, ty, size, color, font] of lines) { ctx.fillStyle = color; ctx.font = `${size * h}px ${font}`; ctx.fillText(t, 0, ty * hh * h, ww * w * 0.92); } ctx.fillStyle = "#c8281e"; ctx.beginPath(); ctx.arc(0, -hh * h * 0.45, h * 0.018, 0, 7); ctx.fill(); ctx.restore(); };
    sheet(0.32, 0.5, 0.58, 0.94, -0.02, "#f4e6c0", [["TONIGHT", -0.36, 0.1, "#8c1f33", FONT_DISPLAY], ["RED v BLUE", -0.18, 0.15, "#2a1420", FONT_DISPLAY], ["the joust", -0.02, 0.12, "#8c1f33", FONT_SCRIPT], ["RED 10–11 · BLUE 10–11", 0.18, 0.055, "#2a1420", FONT_UI], ["HORSE 4–1", 0.28, 0.055, "#2a1420", FONT_UI], ["forks sold separately", 0.4, 0.05, "#5a3c30", FONT_UI]]);
    sheet(0.8, 0.3, 0.34, 0.5, 0.05, "#ffe27a", [["LOST", -0.28, 0.1, "#5a1226", FONT_DISPLAY], ["ONE CAMEL", -0.02, 0.07, "#5a1226", FONT_UI], ["answers to nothing", 0.24, 0.045, "#5a1226", FONT_UI]]);
    sheet(0.79, 0.77, 0.32, 0.36, -0.06, "#cfe6f4", [["LUTE", -0.2, 0.09, "#1a3a5a", FONT_DISPLAY], ["one string left", 0.18, 0.045, "#1a3a5a", FONT_UI]]);
  } });
  p.halo({ at: [0, 1.6, 0.6], color: 0xffc27a, size: 2.4, alpha: 0.2 });
}, { solid: [2.1, 0.5] });

/** Pennants on a line, `w` long along X, sagging in the middle. */
defineProp("stripBunting", (p, { w = 10, y = 3.8, sag = 0.7, tones = [0xb3263e, 0xffd35a, 0x2f5ea8, 0xf2e6cc] }) => {
  p.grounding = 0; p.shadow = false; const n = Math.round(w / 0.42); const at = (k) => [(k - 0.5) * w, y - sag * 4 * k * (1 - k), 0]; p.tube(steps(0, 1, 10).map(at), 0.014, { color: 0xe8dcc0, seg: 4, steps: 20 });
  for (let i = 0; i < n; i += 1) { const [x, yy] = at((i + 0.5) / n); p.extrude([[-0.17, 0], [0.17, 0], [0, -0.42]], 0.015, { at: [x, yy, 0], rot: [0.1 * Math.sin(i * 2), 0.12 * Math.sin(i), 0], color: tones[i % tones.length], mat: "leaf" }); }
});

// ─── Valet garage ──────────────────────────────────────────────────────────

/** Honeycomb of LED tubes hung from the ceiling, `n` cells wide; polished floors double it. Hang with `y`. */
defineProp("stripHexes", (p, { n = 5, rows = 2, r = 0.95, tones = [0xeaf6ff, 0x6ad8ff, 0xb58aff] }) => {
  p.grounding = 0; p.shadow = false;
  for (let j = 0; j < rows; j += 1) for (let i = 0; i < n; i += 1) {
    const cx = (i - (n - 1) / 2) * r * Math.sqrt(3) + (j % 2 ? (r * Math.sqrt(3)) / 2 : 0); const cz = (j - (rows - 1) / 2) * r * 1.5; const c = tones[hash2(i, j, 3) < 0.6 ? 0 : 1 + ((i + j) % 2)];
    for (let k = 0; k < 6; k += 1) { const a = (k / 6) * Math.PI * 2; p.group({ at: [cx, 0, cz], rot: [0, a, 0] }, () => p.box(r * 0.95, 0.05, 0.06, { at: [0, 0, r * 0.84], color: c, mat: "glow", boost: 1.35, bevel: 0 })); } p.halo({ at: [cx, -0.1, cz], color: c, size: 1.8, alpha: 0.05 });
  }
  p.light({ at: [0, -1.4, 0.2], color: 0xdceeff, intensity: 9, distance: 9, halo: 0 });
});

/** Strip light along a wall foot or bay edge, `w` long, with a pulse that runs down it. */
defineProp("stripLed", (p, { w = 6, c = 0xff3aa0, lift = 0.06, chase = true }) => {
  p.grounding = 0; p.shadow = false; p.box(w, 0.05, 0.05, { at: [0, lift, 0], color: c, mat: "glow", boost: 1.7, bevel: 0 }); for (let i = 0; i < w / 1.6; i += 1) p.halo({ at: [-w / 2 + 0.8 + i * 1.6, lift, 0.1], color: c, size: 1.9, alpha: 0.2 });
  if (chase) p.move({ at: [0, lift, 0] }, (m) => { m.box(0.7, 0.07, 0.07, { color: 0xffffff, mat: "glow", boost: 2.2, bevel: 0 }); m.halo({ at: [0, 0, 0.1], color: c, size: 1.6, alpha: 0.6 }); }, (o, t, i) => { o.position.x = (((t * 0.22 + i * 0.17) % 1) - 0.5) * (w - 0.7); }, 0);
});

/** Rubber laid down by somebody in a hurry: "ess", "donut" or a pair of straight "launch" marks. */
defineProp("stripSkids", (p, { kind = "ess", w = 7, d = 4 }) => {
  p.grounding = 0; p.shadow = false;
  p.picture(w, d, { key: `skids-${kind}-${w}-${d}`, at: [0, 0.024, 0], rot: [-HALF, 0, 0], res: 768, lit: true, transparent: true, finish: { roughness: 0.9 }, draw: (ctx, cw, ch) => {
    const u = cw / w; ctx.lineCap = "round";
    for (const off of [-0.78, 0.78]) for (let k = 0; k < 7; k += 1) { ctx.strokeStyle = `rgba(4,3,8,${0.16 + hash2(k, 3) * 0.16})`; ctx.lineWidth = u * (0.05 + hash2(k, 4) * 0.12); const j = (hash2(k, 5) - 0.5) * u * 0.16; ctx.beginPath();
      if (kind === "donut") { ctx.arc(cw / 2, ch / 2, u * (1.35 + off * 0.62) + j, k * 0.5, k * 0.5 + 4.6); } else if (kind === "launch") { ctx.moveTo(u * 0.4, ch / 2 + off * u + j); ctx.lineTo(cw - u * (0.5 + hash2(k, 6) * 2.4), ch / 2 + off * u + j * 1.6); } else { ctx.moveTo(u * 0.4, ch * 0.24 + off * u * 0.8 + j); ctx.bezierCurveTo(cw * 0.42, ch * 0.1 + off * u + j, cw * 0.5, ch * 0.9 + off * u, cw - u * 0.4, ch * 0.72 + off * u * 0.8 + j); } ctx.stroke(); }
  } });
});

/** Turntable with a gold supercar going slowly round under its own halo. 4.6 across. */
defineProp("stripTurntable", (p, { c = 0xf0b42a }) => {
  const R = 2.3; p.lathe([[0.001, 0], [R, 0], [R, 0.1], [R - 0.06, 0.2], [0.001, 0.2]], { color: 0x14121c, mat: "lacquer", seg: 64 }); for (const [r, y, tone] of [[R + 0.02, 0.06, 0xffc24a], [R - 0.14, 0.205, 0xff3aa0]]) p.torus(r, 0.028, { at: [0, y, 0], rot: [HALF, 0, 0], color: tone, mat: "glow", boost: 1.9, seg: 72, tubeSeg: 5 });
  p.radial(24, R - 0.38, (i) => p.sphere(0.04, { at: [0, 0.21, 0], color: i % 2 ? 0xffe9b0 : 0x6ad8ff, mat: "glow", boost: 1.8, seg: 6 }));
  p.move({ at: [0, 0.2, 0] }, (m) => { m.cyl(R - 0.55, R - 0.55, 0.03, { at: [0, 0.015, 0], color: 0x2a2634, mat: "metal", seg: 48 }); m.group({ at: [0, 0.03, 0], scale: [0.9, 0.9, 0.9] }, () => car(m, { kind: "sport", c, mat: "gloss", rim: 0x17141c })); }, (o, t) => { o.rotation.y = t * 0.28 + 0.6; });
  for (const [x, z, a] of [[-2.1, -2.1, 0.7], [2.1, -2.1, -0.7]]) p.group({ at: [x * 0.98, 0, z * 0.98], rot: [0, a, 0] }, () => { p.post(0.05, 2.3, { color: 0x2a2634, mat: "metal", seg: 8 }); p.box(0.36, 0.2, 0.26, { at: [0, 2.36, 0.08], rot: [0.5, 0, 0], color: 0x14121c, mat: "gloss", bevel: 0.03 }); p.beam({ at: [0, 2.3, 0.12], rot: [-0.72, 0, 0], r0: 0.12, r1: 1.1, h: 3, color: 0xffe2b0, alpha: 0.3, seg: 14 }); });
  p.group({ at: [0, 0, 2.5] }, () => { p.block(2.4, 0.5, 0.16, { color: 0x14121c, mat: "gloss", bevel: 0.03 }); p.picture(2.3, 0.4, { key: "turntable-win-this-car", at: [0, 0.27, 0.09], res: 512, boost: 1.4, draw: lettering(["WIN THIS CAR", "(or one of its photographs)"], { bg: "#14121c", fg: "#ffd35a", font: FONT_UI }) }); });
  p.light({ at: [-1.6, 3.4, -0.6], color: 0xffe0b0, intensity: 8, distance: 7.5, halo: 0 }); p.halo({ at: [0, 0.6, 0], color: 0xffb43a, size: 6.5, alpha: 0.12 });
}, { solid: [4.4, 4.8] });

/** Wash tunnel along X, `w` long: neon arches, spinning brushes, foam and wet floor. A car fits through it. */
defineProp("stripCarWash", (p, { w = 6 }) => {
  const arch = (x, c) => { p.mirror((s) => { p.block(0.3, 2.5, 0.24, { at: [x, 0, s * 1.35], color: 0x1c2436, mat: "gloss", bevel: 0.05 }); p.box(0.05, 2.3, 0.05, { at: [x + 0.17, 1.25, s * 1.23], color: c, mat: "glow", boost: 2, bevel: 0 }); }); p.box(0.3, 0.26, 2.94, { at: [x, 2.6, 0], color: 0x1c2436, mat: "gloss", bevel: 0.05 }); p.box(0.05, 0.05, 2.5, { at: [x + 0.17, 2.45, 0], color: c, mat: "glow", boost: 2, bevel: 0 }); p.halo({ at: [x + 0.3, 2.2, 0.9], color: c, size: 3, alpha: 0.3 }); };
  arch(-w / 2, 0xff3ab0); arch(0, 0x8a6aff); arch(w / 2, 0x3ad8ff);
  p.picture(w + 1.6, 3.4, { key: `wash-floor-${w}`, at: [0, 0.03, 0], rot: [-HALF, 0, 0], res: 512, transparent: true, boost: 0.7, draw: (ctx, cw, ch) => { for (const [x, c] of [[0.2, "255,60,180"], [0.5, "140,110,255"], [0.8, "60,216,255"]]) { const g = ctx.createRadialGradient(cw * x, ch / 2, 0, cw * x, ch / 2, ch * 0.72); g.addColorStop(0, `rgba(${c},0.55)`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch); } } });
  for (const [x, s] of [[-w / 4, 1], [w / 4, 1], [-w / 4, -1], [w / 4, -1]]) p.move({ at: [x, 1.2, s * 1.22] }, (m) => { m.cyl(0.07, 0.07, 2.2, { color: 0xc8c4c4, mat: "metal", seg: 8 }); for (let k = 0; k < 13; k += 1) m.group({ at: [0, -1 + k * 0.165, 0], rot: [0, k * 0.5, 0] }, () => m.radial(9, 0.13, () => m.box(0.05, 0.1, 0.26, { rot: [0.3, 0, 0], color: k % 4 < 2 ? 0xe0409a : 0x2f7ae0, mat: "fabric", bevel: 0 }))); }, (o, t) => { o.rotation.y = t * 5 * s; o.position.z = s * (1.2 + Math.sin(t * 0.8 + x) * 0.05); });
  // Suds everywhere, and a few bubbles on their way out.
  for (let i = 0; i < 46; i += 1) { const x = (p.rand() - 0.5) * w; const s = i % 2 ? 1 : -1; p.sphere(0.07 + p.rand() * 0.15, { at: [x, 0.05, s * (0.95 + p.rand() * 0.45)], scale: [1.2, 0.8, 1], color: 0xf2f6ff, mat: "gloss", seg: 8 }); }
  for (const k of [0, 1]) p.move({}, (m) => { for (let i = 0; i < 9; i += 1) m.sphere(0.04 + m.rand() * 0.07, { at: [(m.rand() - 0.5) * w, m.rand() * 0.9, (m.rand() - 0.5) * 2.6], color: 0xcfe8ff, mat: "glass", seg: 9 }); for (let i = 0; i < 4; i += 1) m.halo({ at: [(i - 1.5) * w * 0.26, 0.4, 0.6], color: 0xcfe0ff, size: 2.2, alpha: 0.12 }); }, (o, t) => { const q = (t * 0.16 + k * 0.5) % 1; o.position.set(Math.sin(t + k) * 0.1, 0.5 + q * 2, 0.2); o.scale.setScalar(Math.sin(q * Math.PI) * 0.8 + 0.2); });
  p.group({ at: [0, 3.05, 1.35] }, () => { p.box(3, 0.66, 0.14, { color: 0x141a2a, mat: "gloss", bevel: 0.04 }); p.picture(2.9, 0.58, { key: "wash-sign", at: [0, 0, 0.08], res: 512, boost: 1.6, draw: (ctx, cw, ch) => { ctx.fillStyle = "#141a2a"; ctx.fillRect(0, 0, cw, ch); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `${ch * 0.78}px ${FONT_SCRIPT}`; ctx.shadowColor = "#ff3ab0"; ctx.shadowBlur = 18; ctx.fillStyle = "#ffc8ec"; ctx.fillText("Royal Flush Wash", cw / 2, ch * 0.54, cw * 0.92); } }); });
}, { solid: [6.6, 2.9] });

/** Epoxy-painted wall graphic: a big level number in stripes. */
defineProp("stripLevel", (p, { text = "P1", w = 5, h = 1.9, c = "#ff3aa0", c2 = "#3ad8ff" }) => {
  p.grounding = 0; p.picture(w, h, { key: `level-${text}-${w}`, at: [0, h / 2, 0.02], res: 640, boost: 0.8, transparent: true, draw: (ctx, cw, ch) => { for (let i = 0; i < 4; i += 1) { ctx.fillStyle = [c, "#ffc24a", c2, "#8a6aff"][i]; ctx.fillRect(0, ch * (0.3 + i * 0.13), cw, ch * 0.085); } ctx.clearRect(cw * 0.33, 0, cw * 0.34, ch); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `900 ${ch * 0.92}px ${FONT_UI}`; ctx.fillStyle = "#fff6e0"; ctx.fillText(text, cw / 2, ch * 0.54, cw * 0.31); } });
});

/** Neon script on a wall or a gantry, `w` wide. */
defineProp("stripNeon", (p, { text = "Valet", w = 5, h = 1.5, c = 0xff3aa0, ink = "#ffd0ec" }) => {
  p.grounding = 0; p.shadow = false; p.picture(w, h, { key: `neon-${text}-${c}`, res: 768, boost: 1.7, transparent: true, draw: (ctx, cw, ch) => { ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `${ch * 0.74}px ${FONT_SCRIPT}`; ctx.shadowColor = `#${c.toString(16).padStart(6, "0")}`; ctx.shadowBlur = ch * 0.14; ctx.lineWidth = ch * 0.05; ctx.strokeStyle = ctx.shadowColor; ctx.strokeText(text, cw / 2, ch / 2, cw * 0.92); ctx.fillStyle = ink; ctx.fillText(text, cw / 2, ch / 2, cw * 0.92); } }); p.halo({ at: [0, 0, 0.4], color: c, size: Math.max(3, w * 0.9), alpha: 0.3, flicker: 0.08 });
});

/** Warm exhaust curling away from a tailpipe, drifting toward +Z. */
defineProp("stripExhaust", (p, { c = 0xb8c4e0 }) => {
  p.grounding = 0; p.shadow = false; for (const k of [0, 1, 2]) p.move({}, (m) => { m.halo({ at: [0, 0, 0], color: c, size: 1.2, alpha: 0.2 }); m.halo({ at: [0.2, 0.1, 0.24], color: c, size: 1.6, alpha: 0.13 }); }, (o, t, i) => { const q = (t * 0.3 + k / 3 + i * 0.2) % 1; o.position.set(Math.sin(t * 0.9 + k * 2) * 0.14, 0.24 + q * 0.7, q * 1.7); o.scale.setScalar(Math.max(0.01, (0.4 + q * 1.3) * Math.min(1, q * 5, (1 - q) * 5))); });
});

/** The bay in Row F with somebody's name on it: hay, a water bucket, hoofprints and no camel. Bay runs along Z. */
defineProp("stripCamelBay", (p) => {
  p.picture(2.3, 4.4, { key: "camel-bay", at: [0, 0.026, 0], rot: [-HALF, 0, 0], res: 384, lit: true, transparent: true, finish: { roughness: 0.6 }, draw: (ctx, w, h) => {
    ctx.fillStyle = "rgba(200,120,30,0.9)"; ctx.fillRect(0, 0, w, h); ctx.fillStyle = "#fff0c8"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `800 ${w * 0.15}px ${FONT_UI}`; ctx.fillText("RESERVED", w / 2, h * 0.8); ctx.fillText("CAMEL", w / 2, h * 0.88);
    ctx.save(); ctx.translate(w * 0.5, h * 0.52); ctx.scale(w * 0.0042, w * 0.0042); camelShape(ctx); ctx.restore();
    for (let i = 0; i < 7; i += 1) { ctx.fillStyle = "rgba(60,30,10,0.7)"; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(w * (0.3 + (i % 2) * 0.3) + s * w * 0.03, h * (0.06 + i * 0.045), w * 0.022, w * 0.05, 0, 0, 7); ctx.fill(); } }
  } });
  p.block(1, 0.5, 0.5, { at: [0.2, 0, -1.7], rot: [0, 0.1, 0], color: 0xd8b05a, mat: "fabric", bevel: 0.07 }); for (const x of [-0.05, 0.42]) p.box(0.03, 0.52, 0.54, { at: [x, 0.26, -1.7], rot: [0, 0.1, 0], color: 0x8a5a34, bevel: 0 }); for (let i = 0; i < 16; i += 1) p.box(0.02, 0.012, 0.26, { at: [(p.rand() - 0.4) * 1.7, 0.036, -1.7 + p.rand() * 1.1], rot: [0, p.rand() * 6, 0], color: 0xe8c878, bevel: 0 });
  p.lathe([[0.001, 0], [0.17, 0], [0.22, 0.32], [0.2, 0.32], [0.16, 0.05], [0.001, 0.05]], { at: [-0.75, 0, -1.6], color: 0x9aa4b4, mat: "metal", seg: 16 }); p.cyl(0.19, 0.19, 0.01, { at: [-0.75, 0.25, -1.6], color: 0x4ab0d8, mat: "gloss", seg: 14 }); p.torus(0.2, 0.012, { at: [-0.75, 0.32, -1.6], arc: Math.PI, color: 0x5a5a64, mat: "metal", seg: 14 });
});

/** Dark pillar with hazard bands, light rings and a bay letter. */
defineProp("garagePillar", (p, { h = 3.1, text = "A" }) => {
  p.block(0.72, h, 0.72, { color: 0x2c2b38, mat: "gloss", bevel: 0.05 }); for (const y of [1.36, 2.04]) p.box(0.77, 0.04, 0.77, { at: [0, y, 0], color: 0x3ad8ff, mat: "glow", boost: 1.7, bevel: 0 });
  for (let i = 0; i < 6; i += 1) p.box(0.76, 0.14, 0.76, { at: [0, 0.14 + i * 0.14, 0], color: i % 2 ? 0x17141c : 0xf2b51d, mat: "satin", bevel: 0 });
  p.box(0.75, 0.6, 0.75, { at: [0, 1.7, 0], color: 0x1f6a72, mat: "satin", bevel: 0.02 });
  p.picture(0.6, 0.54, { key: `pillar-${text}`, at: [0, 1.7, 0.385], res: 96, boost: 1, transparent: true, draw: lettering([text], { bg: null, fg: "#fff4dc", font: FONT_UI }) });
  p.mirror((s) => p.box(0.05, 1.1, 0.05, { at: [s * 0.36, 0.56, 0.36], color: 0xffd98a, mat: "satin", bevel: 0.015 }));
}, { solid: [0.8, 0.8] });

/** Ceiling batten with twin tubes, `w` long along X; hang it with `y`. */
defineProp("tubeLight", (p, { w = 2.4, c = 0xdff2ff }) => {
  p.grounding = 0; p.shadow = false;
  p.box(w + 0.16, 0.07, 0.34, { at: [0, 0.06, 0], color: 0xd8d8dc, mat: "gloss", bevel: 0.02 });
  p.mirror((s) => { p.cyl(0.035, 0.035, w, { at: [0, 0, s * 0.09], rot: [0, 0, HALF], color: c, mat: "glow", boost: 1.7, seg: 8 }); p.post(0.012, 0.8, { at: [s * w * 0.4, 0.08, 0], color: 0x3a3840, seg: 5 }); });
  p.light({ at: [0, -0.1, 0.2], color: c, intensity: 8, distance: 7.5, halo: 0 });
  p.halo({ at: [0, -0.05, 0.1], color: c, size: 2.6, alpha: 0.18 });
});

/** Coloured epoxy bays (`c` as r,g,b) for `n` spaces of 2.6 along X, 4.8 deep, open on +Z. */
defineProp("parkingBays", (p, { n = 3, from = 1, row = "A", c = "40,60,150" }) => {
  p.grounding = 0; p.shadow = false; const w = n * 2.6 + 0.2;
  p.picture(w, 5.4, { key: `bays-${n}-${from}-${row}-${c}`, at: [0, 0.02, 0.2], rot: [-HALF, 0, 0], res: 768, lit: true, transparent: true, finish: { roughness: 0.22, metalness: 0.15 }, draw: (ctx, cw, ch) => {
    const u = cw / w; for (let i = 0; i < n; i += 1) { ctx.fillStyle = `rgba(${c},${i % 2 ? 0.72 : 0.9})`; ctx.fillRect((0.16 + i * 2.6) * u, 0, 2.48 * u, 4.7 * u); } ctx.fillStyle = "rgba(246,214,110,0.92)";
    for (let i = 0; i <= n; i += 1) ctx.fillRect((0.04 + i * 2.6) * u, 0, 0.12 * u, 4.7 * u);
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `800 ${u * 0.5}px ${FONT_UI}`; for (let i = 0; i < n; i += 1) ctx.fillText(`${row}${from + i}`, (0.1 + 1.3 + i * 2.6) * u, 5.05 * u);
    for (let i = 0; i < n; i += 1) { const x = (1.4 + i * 2.6) * u; const g = ctx.createRadialGradient(x, 2.6 * u, 2, x, 2.6 * u, u * 0.6); g.addColorStop(0, "rgba(10,8,14,0.5)"); g.addColorStop(1, "rgba(10,8,14,0)"); ctx.fillStyle = g; ctx.fillRect(x - u, 1.6 * u, 2 * u, 2 * u); ctx.fillStyle = "rgba(246,214,110,0.92)"; }
  } });
  for (let i = 0; i < n; i += 1) p.box(1.7, 0.13, 0.2, { at: [(i - (n - 1) / 2) * 2.6, 0.07, -2.25], color: 0xc8c4c0, mat: "satin", bevel: 0.05 });
});

/** Valet stand: counter, keys on hooks behind, umbrella rack and a brass lamp. 4.4 wide. */
defineProp("valetDesk", (p) => {
  p.block(4.4, 0.96, 0.66, { at: [0, 0, 0.6], color: 0x5a1a2a, mat: "lacquer", bevel: 0.05 });
  for (let i = 0; i < 5; i += 1) p.box(0.72, 0.6, 0.03, { at: [-1.74 + i * 0.87, 0.5, 0.94], color: 0x7a2438, mat: "gloss", bevel: 0.012 });
  p.box(4.54, 0.08, 0.86, { at: [0, 1, 0.62], color: 0x15101a, mat: "lacquer", bevel: 0.03 }); p.box(4.4, 0.025, 0.02, { at: [0, 0.93, 0.965], color: 0xffc46a, mat: "glow", boost: 1.7, bevel: 0 }); p.cyl(0.03, 0.03, 4.2, { at: [0, 0.16, 1.02], rot: [0, 0, HALF], color: PAL.gold, mat: "metal", seg: 10 });
  p.block(4.4, 2.6, 0.16, { at: [0, 0, -0.95], color: 0x3a2418, mat: "satin", bevel: 0.03 }); p.box(4, 1.5, 0.04, { at: [0, 1.4, -0.85], color: 0x7a5434, mat: "satin", bevel: 0.01 });
  for (let r = 0; r < 4; r += 1) for (let i = 0; i < 16; i += 1) {
    const x = -1.86 + i * 0.248; const y = 1.98 - r * 0.36; p.sphere(0.018, { at: [x, y, -0.81], color: PAL.gold, mat: "metal", seg: 5 });
    if ((i * 7 + r * 5) % 9 > 1) { p.box(0.075, 0.1, 0.03, { at: [x, y - 0.17, -0.8], color: [0xb3263e, 0x2f5ea8, 0xf2ead8, 0xe2ac4a, 0x17141c][(i + r * 3) % 5], bevel: 0 }); p.box(0.02, 0.1, 0.015, { at: [x, y - 0.07, -0.8], color: 0xd8d4d0, mat: "metal", bevel: 0 }); }
  }
  p.box(2.5, 0.52, 0.12, { at: [0, 2.72, -0.86], color: 0x1c1018, mat: "gloss", bevel: 0.04 }); p.picture(2.3, 0.42, { key: "valet-sign", at: [0, 2.72, -0.79], res: 256, boost: 1.5, draw: lettering(["VALET PARKING"], { bg: "#1c1018" }) });
  p.group({ at: [1.7, 1.04, 0.6] }, () => { p.cyl(0.11, 0.13, 0.04, { at: [0, 0.02, 0], color: PAL.gold, mat: "metal", seg: 14 }); p.post(0.015, 0.34, { color: PAL.gold, mat: "metal", seg: 6 }); p.cyl(0.1, 0.19, 0.18, { at: [0, 0.4, 0], color: 0xffd08a, mat: "glow", boost: 1.3, seg: 16 }); p.halo({ at: [0, 0.38, 0], color: 0xffb860, size: 1.5, alpha: 0.3 }); });
  p.box(0.5, 0.03, 0.36, { at: [-0.6, 1.06, 0.62], rot: [0, 0.1, 0], color: 0xf4ead4, bevel: 0 }); p.box(0.44, 0.012, 0.3, { at: [-0.6, 1.08, 0.62], rot: [0, 0.1, 0], color: 0x2f5ea8, bevel: 0 });
  p.sphere(0.07, { at: [0.3, 1.09, 0.7], color: PAL.gold, mat: "metal", seg: 12, to: 1.6 }); for (let i = 0; i < 5; i += 1) p.box(0.08, 0.012, 0.16, { at: [0.9 + i * 0.09, 1.05, 0.7], rot: [0, i * 0.3, 0], color: [0xf2ead8, 0xe2ac4a][i % 2], bevel: 0 });
  p.light({ at: [0, 2.95, 1.1], color: 0xffcf8a, intensity: 6, distance: 6, halo: 2.6, haloAlpha: 0.14 });
});

/** Battered sit-down driving cabinet: STRIP DRIVE. Player side is +Z. */
defineProp("stripDriveCabinet", (p) => {
  const body = 0x2a1a5a;
  p.extrude([[-0.62, 0], [0.5, 0], [0.5, 0.72], [0.2, 0.92], [0.02, 1.62], [0.24, 1.74], [0.24, 2.06], [-0.62, 2.06]], 1.06, { rot: [0, -HALF, 0], color: body, mat: "gloss", bevel: 0.03 });
  p.mirror((s) => { p.extrude([[-0.62, 0.05], [0.46, 0.05], [0.46, 0.7], [0.16, 0.9], [-0.02, 1.62], [0.2, 1.76], [0.2, 2.02], [-0.62, 2.02]], 0.02, { at: [s * 0.57, 0, 0], rot: [0, -HALF, 0], color: 0xe0409a, mat: "gloss" }); p.tube([[s * 0.585, 0.7, 0.5], [s * 0.585, 0.92, 0.22], [s * 0.585, 1.62, 0.04], [s * 0.585, 1.74, 0.26], [s * 0.585, 2.06, 0.26]], 0.018, { color: 0x5ae0e8, mat: "glow", boost: 1.7, tension: 0.05 }); });
  p.picture(0.9, 0.68, { key: "strip-drive-screen", at: [0, 1.27, 0.15], rot: [-0.25, 0, 0], res: 384, boost: 1.3, draw: (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h * 0.5); g.addColorStop(0, "#1a1050"); g.addColorStop(1, "#ff7a6a"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h * 0.5); ctx.fillStyle = "#ffd98a"; ctx.beginPath(); ctx.arc(w / 2, h * 0.46, h * 0.17, 0, 7); ctx.fill();
    for (let i = 0; i < 14; i += 1) { const bh = h * (0.1 + hash2(i, 2, 5) * 0.2); ctx.fillStyle = i % 2 ? "#3a1a5a" : "#5a2a6a"; ctx.fillRect(i * w / 14, h * 0.5 - bh, w / 15, bh); }
    ctx.fillStyle = "#c98a4a"; ctx.fillRect(0, h * 0.5, w, h * 0.5); ctx.fillStyle = "#2a2834"; ctx.beginPath(); ctx.moveTo(w * 0.47, h * 0.5); ctx.lineTo(w * 0.53, h * 0.5); ctx.lineTo(w * 0.95, h); ctx.lineTo(w * 0.05, h); ctx.fill();
    ctx.fillStyle = "#fff4c8"; for (let i = 0; i < 5; i += 1) { const y = 0.53 + i * i * 0.028; ctx.fillRect(w * (0.5 - 0.004 * (i + 1)), h * y, w * 0.008 * (i + 1), h * 0.018 * (i + 1)); }
    ctx.fillStyle = "#e02a4a"; ctx.beginPath(); ctx.roundRect(w * 0.39, h * 0.78, w * 0.22, h * 0.12, 8); ctx.fill(); ctx.fillStyle = "#1a2030"; ctx.fillRect(w * 0.43, h * 0.73, w * 0.14, h * 0.07); ctx.fillStyle = "#ffe27a"; ctx.fillRect(w * 0.4, h * 0.82, w * 0.04, h * 0.03); ctx.fillRect(w * 0.56, h * 0.82, w * 0.04, h * 0.03);
    ctx.fillStyle = "#fff"; ctx.font = `800 ${h * 0.075}px ${FONT_UI}`; ctx.fillText("SCORE 04710", w * 0.04, h * 0.1); ctx.textAlign = "right"; ctx.fillText("TIME 32", w * 0.96, h * 0.1);
  } });
  p.picture(1, 0.27, { key: "strip-drive-marquee", at: [0, 1.9, 0.28], res: 256, boost: 1.6, draw: (ctx, w, h) => { const g = ctx.createLinearGradient(0, 0, w, 0); g.addColorStop(0, "#7a1050"); g.addColorStop(1, "#a83a10"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.fillStyle = "#fffbe0"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `${h * 0.72}px ${FONT_SCRIPT}`; ctx.fillText("Strip Drive", w / 2, h * 0.52); } });
  p.group({ at: [0, 0.94, 0.42], rot: [-0.55, 0, 0] }, () => { p.torus(0.19, 0.03, { color: 0x17141c, mat: "satin", seg: 22 }); for (const a of [0, 2.1, 4.2]) p.box(0.035, 0.18, 0.02, { at: [Math.sin(a) * 0.09, Math.cos(a) * 0.09, 0], rot: [0, 0, -a], color: 0xc8c4c4, mat: "metal", bevel: 0 }); p.cyl(0.05, 0.05, 0.05, { rot: [HALF, 0, 0], color: 0xe02a4a, mat: "gloss", seg: 12 }); });
  p.group({ at: [0, 0, 1.15] }, () => { p.block(0.72, 0.12, 0.95, { color: body, mat: "gloss", bevel: 0.03 }); p.box(0.56, 0.2, 0.52, { at: [0, 0.4, 0], color: 0xb3263e, mat: "satin", bevel: 0.07 }); p.box(0.56, 0.7, 0.16, { at: [0, 0.76, 0.28], rot: [0.16, 0, 0], color: 0xb3263e, mat: "satin", bevel: 0.07 }); p.block(0.3, 0.24, 0.4, { at: [0, 0.1, 0.02], color: 0x17141c }); });
  p.halo({ at: [0, 1.5, 0.6], color: 0xff7ac0, size: 3, alpha: 0.24, flicker: 0.12 });
}, { solid: [1.2, 2.2] });

/** The Row F coupe: flat tyres, dust, and a cover somebody gave up on. */
defineProp("rowFCoupe", (p) => {
  car(p, { kind: "coupe", c: 0x6d6a62, mat: "matte", lamps: false });
  p.group({ rot: [0, -HALF, 0] }, () => {
    const cloth = { color: 0xb8a684, mat: "fabric" };
    p.extrude([[-2.12, 0.42], [-2.1, 0.9], [-1.3, 0.98], [-0.72, 1.36], [0.02, 1.38], [0.16, 1.3], [0.1, 0.62], [-0.3, 0.52], [-0.9, 0.7], [-1.5, 0.46]], 1.86, { ...cloth, bevel: 0.05 });
    for (let i = 0; i < 6; i += 1) p.mirror((s) => p.tube([[-1.9 + i * 0.36, 0.98 + (i > 2 ? 0.28 : 0.02), s * 0.86], [-1.88 + i * 0.36, 0.76, s * 0.985], [-1.84 + i * 0.37, 0.52 + (i % 2) * 0.1, s * 0.99]], 0.035, { color: i % 2 ? 0xa89472 : 0xc6b592, mat: "fabric", steps: 8 }));
    p.tube([[0.12, 0.6, 0.98], [0.2, 0.95, 0.96], [0.16, 1.4, 0.7], [0.24, 1.42, 0], [0.16, 1.4, -0.7], [0.2, 0.95, -0.96], [0.12, 0.6, -0.98]], 0.06, { color: 0xc6b592, mat: "fabric", steps: 30 });
    p.box(0.02, 0.16, 0.24, { at: [2.09, 0.42, -0.5], rot: [0, 0, 0.1], color: 0x2f5ea8, bevel: 0 });
    p.box(0.26, 0.012, 0.18, { at: [0.66, 1.0, 0.36], rot: [0, 0.3, -0.62], color: 0xfff2b0, bevel: 0 });
    for (let i = 0; i < 3; i += 1) p.box(0.3, 0.008, 0.03, { at: [1.28, 0.86 - i * 0.004, -0.3 + i * 0.09], rot: [0, 0.3 * i, -0.08], color: 0x9a968a, bevel: 0 });
  });
  p.halo({ at: [0.3, 1.5, 0.8], color: 0xffd9a0, size: 2, alpha: 0.12 });
});

/** Ramp barrier: ticket post, striped arm that lifts and drops. Arm runs along +X. */
defineProp("rampGate", (p, { w = 3 }) => {
  p.block(0.5, 0.12, 0.9, { color: 0xc8c4c0, bevel: 0.03 }); p.block(0.36, 1.05, 0.46, { at: [0, 0.1, 0], color: 0xf2b51d, mat: "gloss", bevel: 0.05 });
  p.box(0.24, 0.2, 0.02, { at: [0, 0.86, 0.24], color: 0x5ae0a0, mat: "glow", boost: 1.3, bevel: 0 }); p.box(0.2, 0.04, 0.03, { at: [0, 0.62, 0.24], color: 0x17141c, bevel: 0 }); p.sphere(0.08, { at: [0, 1.2, 0], color: 0xff5a3a, mat: "glow", boost: 1.6, seg: 10 });
  p.move({ at: [0, 0.98, 0.3] }, (m) => { const n = 8; for (let i = 0; i < n; i += 1) m.box(w / n, 0.12, 0.06, { at: [0.1 + ((i + 0.5) / n) * w, 0, 0], color: i % 2 ? 0xd2342c : 0xf4ead4, mat: "gloss", bevel: 0 }); m.cyl(0.14, 0.14, 0.1, { rot: [HALF, 0, 0], color: 0x3a3840, mat: "metal", seg: 12 }); }, (o, t) => { o.rotation.z = 1.2 + Math.max(-0.7, Math.min(0.2, Math.sin(t * 0.5) * 0.9)) * 0.9; });
});

/** One very tired golf cart. */
defineProp("golfCart", (p) => {
  p.group({ rot: [0, -HALF, 0] }, () => {
    p.box(2.3, 0.16, 1.1, { at: [0, 0.36, 0], color: 0x2a2830, bevel: 0.04 }); p.box(0.62, 0.42, 1.12, { at: [0.86, 0.62, 0], color: 0xe8dcc0, mat: "gloss", bevel: 0.14, seg: 3 }); p.box(0.9, 0.36, 1.1, { at: [-0.55, 0.58, 0], color: 0xe8dcc0, mat: "gloss", bevel: 0.08 });
    p.box(0.56, 0.12, 1, { at: [-0.3, 0.82, 0], color: 0x2f7d6a, mat: "satin", bevel: 0.05 }); p.box(0.12, 0.44, 1, { at: [-0.62, 1.06, 0], rot: [0, 0, 0.14], color: 0x2f7d6a, mat: "satin", bevel: 0.05 });
    p.mirror((s) => { for (const x of [-0.82, 0.86]) p.group({ at: [x, 0.24, s * 0.5], rot: [HALF, 0, 0] }, () => { p.cyl(0.24, 0.24, 0.2, { color: 0x17141c, seg: 16 }); p.cyl(0.12, 0.12, 0.22, { color: 0xd8d4d0, mat: "metal", seg: 12 }); }); p.tube([[0.66, 0.8, s * 0.5], [0.42, 1.78, s * 0.5]], 0.022, { color: 0xd8d4d0, mat: "metal", steps: 1 }); p.tube([[-0.8, 0.74, s * 0.5], [-0.74, 1.78, s * 0.5]], 0.022, { color: 0xd8d4d0, mat: "metal", steps: 1 }); p.sphere(0.08, { at: [1.17, 0.68, s * 0.34], color: 0xfff0cc, mat: "glow", boost: 1.2, seg: 8 }); });
    p.box(1.5, 0.07, 1.24, { at: [-0.16, 1.82, 0], rot: [0, 0, 0.025], color: 0xf2ead8, mat: "gloss", bevel: 0.03 }); for (let i = 0; i < 9; i += 1) p.cyl(0.075, 0.075, 0.02, { at: [-0.86 + i * 0.176, 1.77 + i * 0.004, 0.62], rot: [HALF, 0, 0], color: i % 2 ? 0x2f7d6a : 0xf2ead8, mat: "fabric", seg: 8 });
    p.torus(0.15, 0.02, { at: [0.36, 1.02, -0.24], rot: [0, HALF, 0.5], color: 0x17141c, seg: 16 });
  });
});

/** Traffic cones, a tyre stack and a tool trolley: garage clutter picked by `kind`. */
defineProp("garageClutter", (p, { kind = "cones" }) => {
  if (kind === "cones") for (const [x, z] of [[-0.35, 0], [0.3, 0.12], [0, -0.4]]) { p.block(0.36, 0.04, 0.36, { at: [x, 0, z], color: 0xe0602a, bevel: 0.01 }); p.cyl(0.035, 0.14, 0.52, { at: [x, 0.3, z], color: 0xf0682a, mat: "satin", seg: 14 }); for (const y of [0.24, 0.4]) p.cyl(0.118 - y * 0.16, 0.13 - y * 0.16, 0.08, { at: [x, y, z], color: 0xf4ead4, seg: 14 }); }
  if (kind === "tyres") for (const [x, z, n] of [[-0.36, 0, 4], [0.4, 0.06, 2]]) for (let i = 0; i < n; i += 1) p.torus(0.25, 0.115, { at: [x + (i % 2) * 0.04, 0.12 + i * 0.22, z], rot: [HALF, 0, 0], color: 0x1c1a20, mat: "satin", seg: 20 });
  if (kind === "tools") { p.block(1, 0.86, 0.5, { at: [0, 0.1, 0], color: 0xc8281e, mat: "gloss", bevel: 0.03 }); for (let i = 0; i < 4; i += 1) { p.box(0.92, 0.16, 0.02, { at: [0, 0.24 + i * 0.2, 0.255], color: 0xe03a2c, mat: "gloss", bevel: 0 }); p.box(0.6, 0.03, 0.03, { at: [0, 0.29 + i * 0.2, 0.275], color: 0xd8d4d0, mat: "metal", bevel: 0 }); } for (let i = 0; i < 6; i += 1) p.box(0.04, 0.02, 0.26, { at: [-0.36 + i * 0.13, 0.98, 0], rot: [0, i * 0.4, 0], color: 0xd8d4d0, mat: "metal", bevel: 0 }); p.block(0.24, 0.2, 0.16, { at: [0.32, 0.97, 0], color: 0x2f5ea8, mat: "gloss", bevel: 0.02 }); }
  if (kind === "charger") { p.block(0.5, 1.6, 0.34, { color: 0xf2ead8, mat: "gloss", bevel: 0.08 }); p.box(0.34, 0.3, 0.02, { at: [0, 1.24, 0.175], color: 0x4af0a0, mat: "glow", boost: 1.2, bevel: 0 }); p.box(0.4, 0.05, 0.02, { at: [0, 0.98, 0.175], color: 0x2fb6b4, mat: "glow", boost: 1.5, bevel: 0 }); p.tube([[0.2, 0.9, 0.16], [0.42, 0.5, 0.32], [0.32, 0.16, 0.36], [0.05, 0.4, 0.3], [-0.12, 0.8, 0.2]], 0.026, { color: 0x17141c }); p.halo({ at: [0, 1.2, 0.3], color: 0x4af0a0, size: 1.4, alpha: 0.24 }); }
});

/** Bell-cart stacked with cases. */
defineProp("stripLuggage", (p) => {
  p.box(1.5, 0.08, 0.8, { at: [0, 0.26, 0], color: 0x6a1a2c, mat: "fabric", bevel: 0.02 }); p.mirror((s) => { for (const z of [-0.3, 0.3]) p.sphere(0.1, { at: [s * 0.6, 0.1, z], color: 0x17141c, seg: 8 }); p.tube([[s * 0.68, 0.28, -0.34], [s * 0.68, 1.5, -0.34], [s * 0.4, 1.86, 0], [s * 0.68, 1.5, 0.34], [s * 0.68, 0.28, 0.34]], 0.03, { color: PAL.gold, mat: "metal" }); });
  p.cyl(0.03, 0.03, 0.86, { at: [0, 1.84, 0], rot: [0, 0, HALF], color: PAL.gold, mat: "metal", seg: 8 });
  for (const [x, y, w, h, c] of [[-0.28, 0.3, 0.7, 0.36, 0x2f5ea8], [0.38, 0.3, 0.5, 0.6, 0x7a4a28], [-0.26, 0.67, 0.58, 0.3, 0xe2ac4a]]) { p.block(w, h, 0.56, { at: [x, y, 0], color: c, mat: "gloss", bevel: 0.05 }); p.box(w + 0.01, 0.04, 0.57, { at: [x, y + h * 0.5, 0], color: PAL.goldDeep, mat: "metal", bevel: 0 }); p.box(0.18, 0.04, 0.04, { at: [x, y + h + 0.03, 0], color: 0x17141c, bevel: 0.01 }); }
});

/** Painted arrow and lettering for a drive lane, pointing at +Z. */
defineProp("laneArrow", (p, { text = "" }) => {
  p.grounding = 0; p.shadow = false;
  p.picture(1.8, 3.2, { key: `lane-${text}`, at: [0, 0.02, 0], rot: [-HALF, 0, 0], res: 256, lit: true, transparent: true, finish: { roughness: 0.7 }, draw: (ctx, w, h) => {
    ctx.fillStyle = "rgba(244,236,214,0.9)"; ctx.beginPath(); for (const [x, y] of [[0.42, 0.02], [0.58, 0.02], [0.58, 0.4], [0.85, 0.4], [0.5, 0.66], [0.15, 0.4], [0.42, 0.4]]) ctx.lineTo(x * w, y * h); ctx.fill();
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `800 ${w * 0.3}px ${FONT_UI}`; ctx.fillText(text, w / 2, h * 0.86, w * 0.96);
  } });
});

/** Ceiling services along a wall: duct, sprinkler main and hangers, `w` long. Hang it with `y`. */
defineProp("garagePipes", (p, { w = 24 }) => {
  p.grounding = 0;
  p.box(w, 0.34, 0.42, { color: 0xa8aab2, mat: "brushed", bevel: 0.03 });
  for (let i = 0; i <= w / 2; i += 1) p.box(0.06, 0.4, 0.48, { at: [-w / 2 + i * 2, 0, 0], color: 0x7a7c86, mat: "metal", bevel: 0 });
  p.cyl(0.07, 0.07, w, { at: [0, -0.06, 0.4], rot: [0, 0, HALF], color: 0xc8281e, mat: "gloss", seg: 10 });
  for (let i = 0; i < w / 4; i += 1) { p.cyl(0.1, 0.1, 0.16, { at: [-w / 2 + 2 + i * 4, -0.06, 0.4], rot: [0, 0, HALF], color: 0xe8c04a, mat: "metal", seg: 10 }); p.cyl(0.02, 0.05, 0.14, { at: [-w / 2 + 2 + i * 4, -0.2, 0.4], color: PAL.gold, mat: "metal", seg: 8 }); }
});
