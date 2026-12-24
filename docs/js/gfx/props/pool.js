/** Pool wing: the beach and wave pool, cabanas, beach club, night rave and Shark Reef. */
import { FONT_DISPLAY, FONT_SCRIPT, FONT_UI, PAL, css, defineProp, fbm, finishMaterial, hash2 } from "../kit.js";
import { Sea, looseWater, seaOf } from "../surf.js";
import { waterMaterial } from "../surfaces.js";
import { RIDER_COUNT, Rider, SURFER_COUNT, Surfer, slideRun } from "../sea-life.js";
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, CircleGeometry, CylinderGeometry, IcosahedronGeometry, LatheGeometry, Mesh, PlaneGeometry, Quaternion, RepeatWrapping, Shape, SphereGeometry, Vector2, Vector3 } from "../../../vendor/three.bundle.js";

const HALF = Math.PI / 2;
const TAU = Math.PI * 2;
const TEAK = 0x9a6438;
const TEAK_DARK = 0x6b4124;
const BAMBOO = 0xc79a54;
const FRUIT = [0xff8a2a, 0xe23a3a, 0xf6c83a, 0x7a3a9a, 0x8ac04a];
const BLOOMS = [0xff5a7a, 0xffb03a, 0xf4f0ff, 0xe0409a, 0xff7a3c];

// ─── Shared parts ──────────────────────────────────────────────────────────

const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

function rock(p, r, at, { scale = [1, 0.7, 0.9], c = 0x6a5240, top = 0xc8a47c, turn = p.rand() * TAU } = {}) {
  p.blobby(r, { at, scale, rot: [0, turn, 0], detail: r > 0.45 ? 2 : 1, rough: 0.22, color: c, grad: top, mat: "matte" });
}

/** A length of cloth hung from `y` and tied at the waist. */
function drape(p, x, z, y, c, r = 0.2) {
  p.lathe([[r * 0.95, 0.04], [r * 0.8, y * 0.2], [r * 0.38, y * 0.42], [r * 0.7, y * 0.66], [r * 1.05, y]], { at: [x, 0, z], color: c, mat: "fabric", seg: 14 });
  p.torus(r * 0.42, 0.022, { at: [x, y * 0.42, z], rot: [HALF, 0, 0], color: PAL.gold, mat: "metal", seg: 14, tubeSeg: 6 });
}

/** Rectangular thatched hip roof: stepped tiers with a ragged straw edge. */
function thatch(p, { w, d, h = 1.2, y = 2.4, tiers = 4 }) {
  const tones = [0xb98a48, 0xd0a45e, 0xa87a3c, 0xdcb670];
  for (let t = 0; t < tiers; t += 1) {
    const k0 = 1 - (t / tiers) * 0.86; const k1 = 1 - ((t + 1.25) / tiers) * 0.86;
    const y0 = y + (t / tiers) * h; const rise = (h / tiers) * 1.25;
    p.group({ at: [0, y0 + rise / 2 - 0.04, 0], scale: [w, 1, d] }, () => p.cyl(Math.max(0.03, k1) * 0.7071, k0 * 0.7071, rise, {
      rot: [0, Math.PI / 4, 0], seg: 4, open: true, color: 0x5a3a1c, mat: "matte",
    }));
    for (let side = 0; side < 4; side += 1) {
      const span = (side % 2 ? d : w) * k0; const out = (side % 2 ? w : d) * k0 / 2; const inset = (side % 2 ? w : d) * k1 / 2;
      const slope = Math.atan2(rise, out - inset); const len = Math.hypot(rise, out - inset) * 1.08;
      const n = Math.max(3, Math.round(span / 0.11));
      p.group({ rot: [0, side * HALF, 0] }, () => {
        for (let i = 0; i < n; i += 1) {
          const u = (i + 0.5) / n - 0.5;
          const l = len * (1 + p.rand() * 0.22);
          p.box(span / n * 1.25, 0.05, l, {
            at: [u * (span + (k1 - k0) * (side % 2 ? d : w) * 0.5), y0 + rise / 2 - 0.03 + p.rand() * 0.02, (out + inset) / 2 + (l - len) * 0.5],
            rot: [slope, u * 0.35, 0], bevel: 0, color: tones[Math.floor(p.rand() * 4)], mat: "matte" });
        }
      });
    }
  }
  p.box(Math.max(0.3, w - d + 0.4), 0.16, 0.3, { at: [0, y + h * 1.02, 0], color: 0x8a6230, mat: "matte", bevel: 0.06, seg: 1 });
}

function bladeTuft(p, x, z, { n = 9, len = 0.6, c = PAL.leaf, tip = PAL.leafLight, y = 0.04, wide = 0.07 } = {}) {
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * TAU + p.rand() * 0.5; const lean = 0.35 + p.rand() * 0.6; const l = len * (0.75 + p.rand() * 0.4);
    p.group({ at: [x, y, z], rot: [0, a, 0] }, () => p.cone(wide, l, { at: [0, Math.cos(lean) * l / 2, Math.sin(lean) * l / 2], rot: [lean, 0, 0], scale: [1, 1, 0.3], seg: 5, color: c, grad: tip, mat: "leaf" }));
  }
}

function broadLeaves(p, x, z, { n = 7, len = 0.75, c = PAL.leaf, y = 0.15 } = {}) {
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * TAU + p.rand() * 0.6; const lift = 0.5 + p.rand() * 0.45;
    p.group({ at: [x, y, z], rot: [0, a, 0] }, () => {
      p.box(0.02, 0.02, len * 0.6, { at: [0, Math.sin(lift) * len * 0.3, Math.cos(lift) * len * 0.3], rot: [-lift, 0, 0], bevel: 0, color: PAL.leafDark, mat: "leaf" });
      p.sphere(len * 0.34, { at: [0, Math.sin(lift) * len * 0.62, Math.cos(lift) * len * 0.8], rot: [-lift * 0.35, 0, 0], scale: [0.62, 0.05, 1], seg: 8, color: c, grad: PAL.leafLight, mat: "leaf" });
    });
  }
}

/** Two scoops of cushion on a base: the seat used by every daybed and lounge here. */
function cushions(p, w, d, y, c, n = Math.max(1, Math.round(w / 0.8))) {
  for (let i = 0; i < n; i += 1) p.box(w / n - 0.03, 0.17, d, { at: [-w / 2 + (i + 0.5) * (w / n), y, 0], color: c, mat: "fabric", bevel: 0.07, seg: 2 });
}

function pillow(p, at, c, { s = 0.36, rot = [-0.5, 0, 0] } = {}) {
  p.box(s, s * 0.8, 0.15, { at, rot, color: c, mat: "fabric", bevel: 0.07, seg: 2 });
}

function fruitBowl(p, at) {
  p.group({ at }, () => {
    p.lathe([[0.001, 0], [0.09, 0], [0.09, 0.02], [0.2, 0.12], [0.23, 0.14], [0.17, 0.12], [0.001, 0.05]], { color: TEAK_DARK, mat: "gloss", seg: 18 });
    for (let i = 0; i < 9; i += 1) {
      const a = i * 2.4; const r = i < 6 ? 0.12 : 0.05;
      p.sphere(0.062, { at: [Math.cos(a) * r, 0.15 + (i > 5 ? 0.07 : 0), Math.sin(a) * r], color: FRUIT[i % 5], mat: "satin", seg: 9 });
    }
    p.sphere(0.075, { at: [0, 0.3, 0], scale: [1, 1.35, 1], color: 0xd89a34, grad: 0xb8742a, mat: "matte", seg: 10 });
    bladeTuft(p, 0, 0, { n: 7, len: 0.17, y: 0.37, wide: 0.022 });
  });
}

function tropicalDrink(p, at, c = 0xffa03a) {
  p.group({ at }, () => {
    p.lathe([[0.001, 0], [0.035, 0], [0.012, 0.02], [0.04, 0.06], [0.036, 0.11], [0.045, 0.16], [0.001, 0.16]], { color: c, mat: "gloss", seg: 10 });
    p.cone(0.055, 0.03, { at: [0.03, 0.2, 0], rot: [0.3, 0, -0.4], color: PAL.rose, mat: "matte", seg: 8 });
  });
}

/** Flame: two nested teardrops plus a flickering halo. */
function flame(p, at, s = 1) {
  const [x, y, z] = at;
  p.lathe([[0.001, 0], [0.09, 0.05], [0.1, 0.12], [0.05, 0.24], [0.001, 0.36]].map(([r, h]) => [r * s, h * s]), { at, color: 0xff7a1a, grad: 0xff4a10, mat: "glow", boost: 1.5, seg: 10 });
  p.lathe([[0.001, 0], [0.05, 0.03], [0.055, 0.08], [0.001, 0.2]].map(([r, h]) => [r * s, h * s]), { at: [x, y + 0.03 * s, z + 0.05 * s], color: 0xffe08a, mat: "glow", boost: 1.9, seg: 10 });
  p.halo({ at: [x, y + 0.16 * s, z + 0.1], color: 0xff8a3a, size: 1.5 * s, alpha: 0.4, flicker: 0.22 });
}

/** Soft-edged vertical ray for god rays, stage beams and laser haze. */
function rayPicture(p, w, h, c, a, opts = {}) {
  p.picture(w, h, {
    key: `ray-${c}-${a}`, res: 64, transparent: true, double: true, ...opts,
    draw: (ctx, cw, ch) => {
      const g = ctx.createLinearGradient(0, 0, cw, 0);
      g.addColorStop(0, css(c, 0)); g.addColorStop(0.5, css(c, a * 0.99)); g.addColorStop(1, css(c, 0));
      ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
      ctx.globalCompositeOperation = "destination-in";
      const v = ctx.createLinearGradient(0, 0, 0, ch);
      v.addColorStop(0, "rgba(0,0,0,0.9)"); v.addColorStop(0.55, "rgba(0,0,0,0.45)"); v.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = v; ctx.fillRect(0, 0, cw, ch);
    },
  });
}

/** Repeat and slide a picture's texture: falling water, running screens. */
function scroll(obj, x, y) {
  obj.traverse((o) => {
    const map = o.material?.map;
    if (!map) return;
    map.wrapS = map.wrapT = RepeatWrapping;
    map.offset.set(x, y);
  });
}

/** Rounded mass of foliage: a lumpy ball, smooth enough to read as leaves rather than rock. */
function crown(p, r, opts) {
  const [across, down] = opts.fine ?? [15, 10]; const geo = new SphereGeometry(r, across, down, 0, TAU, 0, opts.cap ?? Math.PI); const pos = geo.attributes.position; const seed = Math.floor(p.rand() * 999);
  for (let i = 0; i < pos.count; i += 1) { const x = pos.getX(i) / r; const y = pos.getY(i) / r; const z = pos.getZ(i) / r; const k = 0.6 + fbm(x * 2.5 + 7, y * 2.5 + z * 2.1 + 7, { octaves: 2, seed }) * 0.82; pos.setXYZ(i, x * r * k, y * r * k, z * r * k); }
  geo.computeVertexNormals();
  return p.add(geo, opts);
}

/** Between two joints: a sleeve, a leg, an arm. */
function limb(p, pts, r, color, mat = "satin") {
  p.tube(pts, r, { color, mat, steps: 7, seg: 8 });
  p.sphere(r * 1.12, { at: pts[pts.length - 1], color, mat, seg: 8 });
}

/**
 * A modelled person for places the crowd cannot go: on boards, slides, ropes and
 * under water. Hips at the origin, facing +Z; `hands` and `feet` are where they end.
 */
function figure(p, { skin = 0xc98d62, c = 0x2fb6b4, hair = 0x2e1d16, hands = [[-0.5, 0.5, 0], [0.5, 0.5, 0]], feet = [[-0.12, -0.55, 0], [0.12, -0.55, 0]], lean = 0, suit = false }) {
  p.group({ rot: [lean, 0, 0] }, () => {
    p.lathe([[0.001, -0.08], [0.14, -0.07], [0.15, 0.02], [0.135, 0.14], [0.165, 0.32], [0.15, 0.42], [0.08, 0.48], [0.001, 0.49]], { color: suit ? c : skin, scale: [1.06, 1, 0.82], seg: 16 });
    p.lathe([[0.001, -0.1], [0.152, -0.08], [0.163, 0.05]], { color: c, mat: "fabric", scale: [1.06, 1, 0.86], seg: 16 });
    p.sphere(0.172, { at: [0, 0.66, 0], scale: [0.95, 1.04, 0.95], color: skin, seg: 16 }); p.sphere(0.182, { at: [0, 0.69, -0.015], rot: [-0.35, 0, 0], to: 1.6, color: hair, seg: 16 });
    p.mirror((s) => p.sphere(0.024, { at: [s * 0.062, 0.67, 0.152], scale: [0.8, 1.2, 0.45], color: 0x17121a, mat: "gloss", seg: 7 }));
    hands.forEach((h, i) => { const s = i ? 1 : -1; const a = [s * 0.19, 0.38, 0]; limb(p, [a, [(a[0] + h[0]) / 2 + s * 0.05, (a[1] + h[1]) / 2 - 0.06, (a[2] + h[2]) / 2], h], 0.046, suit ? c : skin); });
  });
  feet.forEach((q, i) => { const s = i ? 1 : -1; limb(p, [[s * 0.08, -0.04, 0], [(s * 0.08 + q[0]) / 2 + s * 0.04, q[1] / 2, q[2] / 2 + 0.1], q], 0.06, suit ? c : skin); });
}

/** Half-pipe swept along `pts`: water slides. Open side up, `span` radians either side of the bottom. */
function trough(p, pts, { r = 0.5, wall = 0.05, span = 1.5, steps = 90, ...opts }) {
  const curve = new CatmullRomCurve3(pts.map((v) => new Vector3(...v)));
  const ring = []; const cut = 8;
  for (let i = 0; i <= cut; i += 1) ring.push([span - (i / cut) * span * 2, r + wall]);
  for (let i = 0; i <= cut; i += 1) ring.push([-span + (i / cut) * span * 2, r]);
  ring.push(ring[0]);
  const geo = new PlaneGeometry(1, 1, steps, ring.length - 1); const pos = geo.attributes.position;
  const c = new Vector3(); const t = new Vector3(); const side = new Vector3(); const up = new Vector3();
  for (let i = 0; i <= steps; i += 1) {
    curve.getPoint(i / steps, c); curve.getTangent(i / steps, t);
    side.set(-t.z, 0, t.x).normalize(); up.crossVectors(side, t);
    ring.forEach(([a, q], k) => { const s = Math.sin(a) * q; const u = -Math.cos(a) * q; pos.setXYZ(k * (steps + 1) + i, c.x + side.x * s + up.x * u, c.y + side.y * s + up.y * u, c.z + side.z * s + up.z * u); });
  }
  geo.computeVertexNormals();
  return p.add(geo, opts);
}

/** Straight-line samples of a path for things that ride along it: [x, y, z, heading, tilt] each. */
function track(pts, n = 120) {
  const curve = new CatmullRomCurve3(pts.map((v) => new Vector3(...v)));
  return Array.from({ length: n + 1 }, (_, i) => { const c = curve.getPoint(i / n); const t = curve.getTangent(i / n); return [c.x, c.y, c.z, Math.atan2(t.x, t.z), -Math.asin(t.y)]; });
}

/** The water a part lies on. A prop shown outside a room gets a quiet pool of its own. */
const still = new Sea();
function water(o, t) {
  const sea = seaOf(o);
  if (sea) return sea;
  if (still.t !== t) still.update(t);
  return still;
}
const heading = new Quaternion(); const swing = new Quaternion(); const UP = new Vector3(0, 1, 0);
/** Let `o` float where it stands, `sink` below its own waterline. `options` are a buoy's. */
function bob(o, t, sink, options) {
  const u = o.userData;
  if (!u.buoy) { const m = o.parent.matrixWorld.elements; u.buoy = water(o, t).buoy(m[12], m[14], options); u.ry = Math.atan2(m[8], m[10]); }
  else water(o, t);
  const b = u.buoy; const c = Math.cos(u.ry); const s = Math.sin(u.ry);
  o.position.set(b.x * c - b.z * s, b.y - sink, b.x * s + b.z * c);
  // The buoy leans by the compass; the part may have been set down at an angle.
  heading.setFromAxisAngle(UP, u.ry); o.rotation.set(b.pitch, b.turn, b.roll, "YXZ"); swing.copy(o.quaternion).multiply(heading);
  o.quaternion.copy(heading.invert()).multiply(swing);
}

/** A jellyfish's beat, -1 to 1: it closes quickly and opens slowly, and no two beats take quite as long. */
const throb = (t, k) => { const b = t * 1.15 + 0.5 * Math.sin(t * 0.33 + k) + k; const c = b / TAU - Math.floor(b / TAU); return c < 0.3 ? Math.sin((c / 0.3 - 0.5) * Math.PI) : Math.cos(((c - 0.3) / 0.7) * Math.PI); };

/** Something added to a part the first time it moves: `make` returns an object to go inside it. */
const once = (make) => (o) => { if (!o.userData.made) { o.userData.made = true; o.add(make(o)); } };

/** Soft white puff: steam, spray, stage smoke. Faces up and south. */
function puff(p, s, { a = 0.11, c = 0xfffaf4, rot = [-0.6, 0, 0], at } = {}) {
  p.picture(s, s, {
    key: `puff-${c}-${a}`, res: 128, transparent: true, rot, at,
    draw: (ctx, w, h) => {
      for (let i = 0; i < 16; i += 1) {
        const x = w * (0.3 + hash2(i, 1, 8) * 0.4); const y = h * (0.3 + hash2(i, 2, 8) * 0.4); const r = w * (0.12 + hash2(i, 3, 8) * 0.16);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(c, a)); g.addColorStop(1, css(c, 0));
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      }
    },
  });
}

/** Lettering centred on a picture: fills `ctx` with one or more short lines. */
function letter(ctx, w, h, lines, { font = FONT_DISPLAY, color = "#fff", weight = "", size = 0.7, glow = null } = {}) {
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = color; if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = h * 0.12; }
  ctx.font = `${weight} ${(h / lines.length) * size}px ${font}`;
  lines.forEach((l, i) => ctx.fillText(l, w / 2, h * ((i + 0.54) / lines.length), w * 0.94));
}

// ─── Planting and torches ──────────────────────────────────────────────────

/** Planted island: palms go beside it. `n` varies the planting. */
defineProp("tropicBed", (p, { w = 2, d = 1.2, n = 0, rocks = true }) => {
  for (let i = 0; i < n; i += 1) p.rand();
  p.sphere(0.5, { at: [0, -0.02, 0], scale: [w * 0.96, 0.34, d * 0.96], to: HALF, seg: 22, color: 0x4a3020, grad: 0x2f5a30, mat: "matte" });
  const ring = Math.round((w + d) * 3.2);
  for (let i = 0; rocks && i < ring; i += 1) {
    const a = (i / ring) * TAU;
    rock(p, 0.14 + p.rand() * 0.07, [Math.sin(a) * w * 0.49, 0.03, Math.cos(a) * d * 0.49], { scale: [1.1, 0.75, 1], c: 0x94806a, top: 0xe0d0b4 });
  }
  const spots = Math.max(3, Math.round(w * d * 2.2));
  for (let i = 0; i < spots; i += 1) {
    const a = i * 2.399; const r = Math.sqrt((i + 0.5) / spots) * 0.42;
    const x = Math.cos(a) * r * w; const z = Math.sin(a) * r * d;
    const kind = (i + n) % 4;
    if (kind === 0) broadLeaves(p, x, z, { len: 0.7, c: i % 2 ? PAL.leaf : 0x3a8a3a });
    else if (kind === 1) bladeTuft(p, x, z, { n: 11, len: 0.62, c: PAL.leafDark });
    else if (kind === 2) {
      for (let k = 0; k < 4; k += 1) p.blobby(0.17, { at: [x + (p.rand() - 0.5) * 0.3, 0.22 + p.rand() * 0.12, z + (p.rand() - 0.5) * 0.3], color: PAL.leafDark, grad: PAL.leaf, mat: "leaf" });
      for (let k = 0; k < 8; k += 1) {
        const fx = x + (p.rand() - 0.5) * 0.5; const fz = z + (p.rand() - 0.5) * 0.4; const c = BLOOMS[(i + n) % 5];
        p.group({ at: [fx, 0.44 + p.rand() * 0.08, fz] }, () => { p.radial(5, 0.04, () => p.sphere(0.036, { scale: [1, 0.5, 1.2], color: c, seg: 6 })); p.sphere(0.02, { at: [0, 0.02, 0], color: 0xffe08a, seg: 6 }); });
      }
    } else {
      bladeTuft(p, x, z, { n: 6, len: 0.85, c: PAL.leaf, wide: 0.09 });
      for (let k = 0; k < 3; k += 1) p.group({ at: [x + (k - 1) * 0.12, 0.72 + k * 0.07, z + 0.05], rot: [0.3, k * 1.4, 0.7] }, () => { p.cone(0.035, 0.26, { color: 0xff7a1a, mat: "leaf", seg: 5 }); p.cone(0.022, 0.2, { at: [0.05, 0.02, 0], rot: [0, 0, -0.5], color: 0x3a4ac0, mat: "leaf", seg: 5 }); });
    }
  }
});

defineProp("tikiTorch", (p, { h = 1.7, light = true }) => {
  for (let i = 0; i < 5; i += 1) {
    const s = (h - 0.25) / 5;
    p.post(0.032, s, { at: [0, i * s, 0], color: BAMBOO, mat: "satin", seg: 8 });
    p.torus(0.034, 0.009, { at: [0, (i + 1) * s, 0], rot: [HALF, 0, 0], color: 0x8a6230, mat: "matte", seg: 10, tubeSeg: 5 });
  }
  p.lathe([[0.03, 0], [0.09, 0.1], [0.11, 0.24], [0.08, 0.26], [0.001, 0.2]], { at: [0, h - 0.27, 0], color: 0x7a5228, mat: "matte", seg: 12 });
  for (let i = 0; i < 3; i += 1) p.torus(0.075 + i * 0.015, 0.012, { at: [0, h - 0.2 + i * 0.07, 0], rot: [HALF, 0, 0], color: 0xd0a45e, mat: "matte", seg: 12, tubeSeg: 5 });
  flame(p, [0, h - 0.03, 0], 0.9);
  if (light) p.light({ at: [0, h + 0.5, 0.2], color: 0xff9a4a, intensity: 5, distance: 5.5, halo: 0 });
});

// ─── Beach ─────────────────────────────────────────────────────────────────

function waterfallPicture(p, w, h, opts) {
  p.picture(w, h, {
    key: "falls", res: 256, transparent: true, double: true, ...opts,
    draw: (ctx, cw, ch) => {
      const g = ctx.createLinearGradient(0, 0, cw, 0);
      g.addColorStop(0, "rgba(120,220,235,0)"); g.addColorStop(0.1, "rgba(120,220,235,0.8)"); g.addColorStop(0.9, "rgba(120,220,235,0.8)"); g.addColorStop(1, "rgba(120,220,235,0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
      for (let i = 0; i < 90; i += 1) {
        const x = cw * (0.05 + hash2(i, 1) * 0.9); const y = hash2(i, 2) * ch; const l = ch * (0.15 + hash2(i, 3) * 0.4);
        ctx.fillStyle = `rgba(255,255,255,${0.25 + hash2(i, 4) * 0.6})`;
        for (const oy of [0, -ch]) { ctx.beginPath(); ctx.ellipse(x, y + oy + l / 2, 1 + hash2(i, 5) * 2.6, l / 2, 0, 0, 7); ctx.fill(); }
      }
    },
  });
}

/** The beach's landmark: a stepped rock grotto with three falls, about `w` wide. */
defineProp("grottoFalls", (p, { w = 9 }) => {
  const cliff = { c: 0x8a705c, top: 0xe2cfb4 };
  const n = Math.round(w * 1.5);
  for (let i = 0; i < n; i += 1) {
    const u = i / (n - 1) - 0.5; const crown = 1 - Math.abs(u) ** 1.6 * 2.4;
    if (i % 2) continue;
    // Broken faces behind, clear of the sheets of water that fall in front of them.
    crag(p, 2.3, 1.7 + crown * 1.35 + p.rand() * 0.3, 1.6, [u * w * 0.92, -0.1, -1.2 - p.rand() * 0.15]);
    if (crown > 0.4) crag(p, 1.7, 2.3 + crown * 1.0, 1.1, [u * w * 0.8 + 0.4, -0.1, -1.5]);
  }
  for (let i = 0; i < 12; i += 1) { const q = 0.6 + p.rand() * 0.6; crag(p, q * 1.3, q * 0.8, q, [(p.rand() - 0.5) * w * 0.98, -0.12, 0.45 + p.rand() * 0.6], { fine: 2 }); }
  for (const [x, h] of [[-w * 0.44, 1.5], [-w * 0.135, 2.1], [w * 0.13, 2.0], [w * 0.43, 1.4]]) crag(p, 1.15, h, 1.2, [x, -0.1, -0.15]);
  for (const [x, y, z, h, fw] of [[0, 2.62, 0.02, 2.85, 1.5], [-w * 0.26, 1.85, 0.2, 2.05, 0.95], [w * 0.255, 1.75, 0.2, 1.95, 1.05]]) {
    p.mirror((s) => rock(p, 0.3, [x + s * (fw / 2 + 0.12), y + 0.08, z - 0.12], cliff));
    p.box(fw * 0.9, 0.05, 0.66, { at: [x, y + 0.18, z - 0.24], color: 0x8fe6ee, mat: "gloss", bevel: 0.02, seg: 1 });
    p.move({ at: [x, y - h / 2 + 0.16, z + 0.14] }, (m) => waterfallPicture(m, fw, h, { rot: [-0.05, 0, 0] }), (o, t) => scroll(o, 0, t * 0.55));
    // Where it lands the sea itself boils (see surf.js); over that hangs a mist that thickens and thins.
    p.move({ at: [x, 0.02, z + 0.5] }, (m) => { for (let i = 0; i < 4; i += 1) puff(m, fw * (0.75 + m.rand() * 0.4), { a: 0.13, at: [(i / 3 - 0.5) * fw * 0.8, 0.16 + m.rand() * 0.14, i * 0.05], rot: [-0.35, 0, m.rand() * TAU] }); }, (o, t) => {
      const u = o.userData; if (!u.poured) { u.poured = true; const at = o.parent.matrixWorld.elements; seaOf(o)?.pour(at[12], at[14] - 0.1, fw * 0.8); }
      o.scale.set(1.05 + 0.06 * Math.sin(t * 1.7 + x), 0.95 + 0.14 * Math.sin(t * 2.3 + x * 2) + 0.08 * Math.sin(t * 3.7 + x), 1); o.position.x = 0.05 * Math.sin(t * 1.1 + x) + 0.03 * Math.sin(t * 2.9);
    });
    p.halo({ at: [x, 0.35, z + 0.6], color: 0xcffaff, size: fw * 1.7, alpha: 0.3 });
  }
  for (const [x, y, z] of [[-w * 0.4, 1.3, 0], [-1.2, 2.55, -0.5], [1.25, 2.5, -0.5], [w * 0.4, 1.2, 0], [-1.3, 0.95, 0.35], [1.25, 0.9, 0.35], [-3, 0.5, 0.7], [3.3, 0.5, 0.7]]) {
    if (x % 1 && y > 1) broadLeaves(p, x, z, { y, n: 7, len: 0.65 }); else bladeTuft(p, x, z, { y, n: 11, len: 0.55 });
    p.sphere(0.06, { at: [x + 0.12, y + 0.32, z + 0.18], color: BLOOMS[Math.round(Math.abs(x)) % 5], seg: 8 });
  }
  terraPot(p, [-w * 0.31, 2.1, -0.95], 0.46, 0); terraPot(p, [w * 0.33, 2.0, -0.95], 0.5, 1);
  p.light({ at: [0, 3, 2], color: 0xffc890, intensity: 7, distance: 8, halo: 0 });
});

/**
 * The wave machine and the surfers who live off it, from the middle of the shore its waves run up. The room draws the
 * sea itself (see surf.js), because its water, sand and swimmers all have to agree with it.
 */
defineProp("surf", (p) => {
  const paint = [[0xff7a3c, 0xffe08a, 1.9], [0x2fb6b4, 0xfff4dc, 1.75], [0xf4ede0, 0xd2342c, 2.05]];
  for (let i = 0; i < SURFER_COUNT; i += 1) p.move({}, (m) => m.group({ at: [0, 0, -paint[i][2] / 2], rot: [HALF, 0, 0] }, () => {
    surfboard(m, ...paint[i]); m.mirror((s) => m.box(0.012, 0.14, 0.1, { at: [s * 0.07, 0.2, 0.07], color: 0x241a20, mat: "gloss", bevel: 0 }));
  }), (o, t, _, dt = 0.016) => { const sea = seaOf(o); if (sea?.surf) (o.userData.surfer ??= new Surfer(o, i, sea)).update(sea, dt); });
});

/** A run of worn stones for pool edges, `n` tiles along X. */
defineProp("lagoonEdge", (p, { n = 4, k = 0 }) => {
  for (let i = 0; i < k; i += 1) p.rand();
  const count = Math.round(n * 2.3);
  for (let i = 0; i < count; i += 1) {
    const x = ((i + 0.5) / count - 0.5) * n;
    rock(p, 0.27 + p.rand() * 0.1, [x, 0.02, (p.rand() - 0.5) * 0.12], { scale: [1.05, 0.62 + p.rand() * 0.3, 0.85], c: 0x94806a, top: 0xe6d8be });
    if (i % 4 === 2) bladeTuft(p, x, -0.22, { n: 8, len: 0.42 });
  }
});

/** Eight-panel parasol. `c2` alternates; `r` is the canopy radius. */
function parasol(p, { r = 1.15, y = 2.05, c = 0xe85a44, c2 = 0xf6ead2 }) {
  p.post(0.03, y + 0.3, { color: 0xf4ede0, mat: "satin", seg: 10 });
  p.cyl(0.16, 0.2, 0.08, { at: [0, 0.04, 0], color: 0xe9dfd0, mat: "satin", seg: 16 });
  for (let i = 0; i < 8; i += 1) {
    const panel = (pts, color) => p.add(new LatheGeometry(pts.map(([a, b]) => new Vector2(a, b)), 4, i * TAU / 8, TAU / 8), { at: [0, y, 0], color, mat: "fabric" });
    panel([[r, 0], [r * 0.72, 0.17], [r * 0.38, 0.3], [0.001, 0.38]], i % 2 ? c : c2);
    panel([[r * 0.985, -0.13], [r, 0]], i % 2 ? c2 : c);
  }
  p.sphere(0.05, { at: [0, y + 0.41, 0], color: PAL.gold, mat: "metal", seg: 10 });
}

function surfboard(p, c, c2, l = 1.95) {
  p.sphere(0.5, { at: [0, l / 2, 0], scale: [0.46, l, 0.09], color: c, mat: "gloss", seg: 20 });
  p.sphere(0.5, { at: [0, l / 2, 0.012], scale: [0.13, l * 0.97, 0.085], color: c2, mat: "gloss", seg: 14 });
  p.box(0.44, 0.13, 0.1, { at: [0, l * 0.3, 0], color: c2, mat: "gloss", bevel: 0.04, seg: 1 });
}
defineProp("surfRack", (p, { n = 5 }) => {
  const paint = [[0x2fb6b4, 0xfff4dc], [0xff7a3c, 0xffe08a], [0xf4ede0, 0xd2342c], [0xf25c8a, 0xfff4dc], [0x3a62c8, 0xffd98a], [0xf6c83a, 0x15808c]];
  const w = n * 0.56;
  for (const y of [0.5, 1.25]) p.cyl(0.045, 0.045, w + 0.3, { at: [0, y, -0.12], rot: [0, 0, HALF], color: BAMBOO, mat: "satin", seg: 8 });
  p.mirror((s) => { p.tube([[s * (w / 2 + 0.05), 0, 0.3], [s * (w / 2 + 0.05), 1.45, -0.18]], 0.05, { color: BAMBOO, steps: 3 }); p.tube([[s * (w / 2 + 0.05), 0, -0.6], [s * (w / 2 + 0.05), 1.45, -0.14]], 0.05, { color: BAMBOO, steps: 3 }); });
  for (let i = 0; i < n; i += 1) p.group({ at: [(i - (n - 1) / 2) * 0.56, 0.02, 0.24], rot: [-0.17, 0, (p.rand() - 0.5) * 0.06] }, () => surfboard(p, ...paint[i % 6], 1.8 + p.rand() * 0.3));
});

defineProp("beachBall", (p, { r = 0.24, glow = false }) => {
  const c = glow ? [0xff4fd0, 0x30e0ff, 0xa06aff] : [0xe23a3a, 0xfff8ea, 0x2f6fd0, 0xfff8ea, 0xf6c83a, 0xfff8ea];
  for (let i = 0; i < 6; i += 1) p.add(new SphereGeometry(r, 4, 12, i * TAU / 6, TAU / 6), { at: [0, r, 0], rot: [0.5, 0, 0.35], color: c[i % c.length], mat: glow ? "glow" : "satin", boost: glow ? 0.9 : 1 });
  if (glow) p.halo({ at: [0, r, 0], color: 0xc070ff, size: 1.6, alpha: 0.3 });
});

/** A sand model of the resort's three-wing tower, with its beach-day entourage. */
defineProp("sandResort", (p) => {
  const sand = { color: 0xc49a5c, grad: 0xe8c88a, mat: "matte" };
  p.sphere(0.5, { scale: [2.1, 0.22, 1.7], to: HALF, ...sand, seg: 24 });
  for (const a of [0, 2.1, -2.1]) p.group({ rot: [0, a, 0] }, () => {
    p.block(0.24, 0.78, 0.52, { at: [0, 0.06, 0.24], ...sand, bevel: 0.02, seg: 1 });
    for (let i = 0; i < 6; i += 1) p.box(0.25, 0.018, 0.53, { at: [0, 0.16 + i * 0.11, 0.24], color: 0xa87c42, mat: "matte", bevel: 0 });
  });
  p.cyl(0.1, 0.16, 0.24, { at: [0, 0.94, 0], ...sand, seg: 10 }); p.cone(0.12, 0.2, { at: [0, 1.15, 0], ...sand, seg: 10 });
  p.post(0.008, 0.3, { at: [0, 1.2, 0], color: 0xf4ede0 }); p.box(0.16, 0.09, 0.008, { at: [0.08, 1.45, 0], color: PAL.gold, mat: "satin", bevel: 0 });
  p.radial(9, 0.82, (i) => { p.cyl(0.07, 0.1, 0.2, { at: [0, 0.13, 0], ...sand, seg: 8 }); if (i % 2) p.cone(0.08, 0.1, { at: [0, 0.27, 0], ...sand, seg: 8 }); }, { start: 0.3 });
  p.cyl(0.16, 0.12, 0.24, { at: [1.05, 0.13, 0.5], rot: [0, 0, 0.12], color: 0xe23a3a, mat: "satin", seg: 14, open: false });
  p.torus(0.13, 0.012, { at: [1.05, 0.26, 0.5], color: 0xfff4dc, seg: 14 });
  p.box(0.12, 0.03, 0.18, { at: [0.75, 0.05, 0.85], rot: [0, 0.5, 0], color: 0x2f6fd0, mat: "satin", seg: 1 }); p.tube([[0.8, 0.06, 0.92], [0.98, 0.1, 1.1]], 0.02, { color: 0x2f6fd0, steps: 2 });
});

/** Inflatable drifting on the water. `kind`: ring, flamingo, lounge, duck, pizza, donut, banana. Keep `drift` near zero with a guest aboard. */
defineProp("poolFloat", (p, { kind = "ring", drift = 0.5, c = 0xff8ab0 }) => {
  p.move({}, (m) => {
    if (kind === "lounge") {
      for (let i = 0; i < 5; i += 1) m.capsule(0.13, 0.9, { at: [0, 0.1, -0.5 + i * 0.25], rot: [0, 0, HALF], color: i % 2 ? 0xfff4dc : c, mat: "gloss", seg: 10 });
      m.capsule(0.15, 0.9, { at: [0, 0.28, -0.68], rot: [0, 0, HALF], color: c, mat: "gloss", seg: 10 });
      return;
    }
    if (kind === "pizza") {
      m.extrude([[-0.72, -0.62], [0.72, -0.62], [0, 1.0]], 0.16, { at: [0, 0.1, 0], rot: [HALF, 0, 0], color: 0xffcf5a, mat: "gloss", bevel: 0.05 }); m.capsule(0.16, 1.3, { at: [0, 0.14, -0.68], rot: [0, 0, HALF], color: 0xd8903a, mat: "gloss", seg: 10 });
      for (const [x, z] of [[-0.3, -0.3], [0.32, -0.25], [0.02, 0.12], [0, 0.55]]) m.cyl(0.14, 0.14, 0.05, { at: [x, 0.24, z], color: 0xd2342c, mat: "gloss", seg: 14 }); return;
    }
    if (kind === "banana") { for (const s of [-1, 0, 1]) m.tube([[s * 0.24, 0.3, -1.0], [s * 0.3, 0.08, -0.4], [s * 0.3, 0.08, 0.4], [s * 0.24, 0.34, 1.0]], 0.19 - Math.abs(s) * 0.04, { color: s ? 0xf0b82a : 0xffdc4a, mat: "gloss", steps: 14, seg: 10 }); m.mirror((s) => m.sphere(0.11, { at: [0, 0.38, s * 1.06], color: 0x6a4a1c, mat: "gloss", seg: 8 })); return; }
    m.torus(0.42, 0.16, { at: [0, 0.1, 0], rot: [HALF, 0, 0], color: c, mat: "gloss", seg: 26, tubeSeg: 12 });
    if (kind === "donut") { m.torus(0.42, 0.166, { at: [0, 0.125, 0], rot: [HALF, 0, 0], scale: [1, 1, 0.85], color: 0xff8ab8, mat: "gloss", seg: 26, tubeSeg: 12 }); for (let i = 0; i < 26; i += 1) { const a = i * 2.4; const q = 0.42 + (m.rand() - 0.5) * 0.2; m.capsule(0.018, 0.05, { at: [Math.cos(a) * q, 0.265, Math.sin(a) * q], rot: [HALF, 0, i], color: PARTY[i % 5], seg: 5 }); } }
    if (kind === "ring") for (let i = 0; i < 6; i += 1) m.torus(0.42, 0.164, { at: [0, 0.1, 0], rot: [HALF, 0, i * TAU / 6], arc: 0.45, color: 0xfff8ea, mat: "gloss", seg: 5, tubeSeg: 12 });
    if (kind === "flamingo") {
      m.tube([[0, 0.12, 0.42], [0, 0.45, 0.62], [0, 0.8, 0.5], [0, 1.0, 0.62], [0, 0.92, 0.78]], 0.075, { color: c, mat: "gloss", steps: 18, seg: 10 });
      m.sphere(0.12, { at: [0, 0.96, 0.7], color: c, mat: "gloss", seg: 12 }); m.cone(0.06, 0.18, { at: [0, 0.86, 0.85], rot: [2.5, 0, 0], color: 0x241a20, mat: "gloss", seg: 8 });
      m.mirror((s) => { m.sphere(0.24, { at: [s * 0.44, 0.24, -0.1], rot: [0.2, 0, s * -0.3], scale: [0.35, 0.8, 1.3], color: 0xff5f94, mat: "gloss", seg: 12 }); m.sphere(0.02, { at: [s * 0.1, 1.0, 0.75], color: 0x120c12, seg: 6 }); });
    }
    if (kind === "duck") {
      m.sphere(0.24, { at: [0, 0.5, 0.42], color: c, mat: "gloss", seg: 14 }); m.box(0.2, 0.06, 0.16, { at: [0, 0.46, 0.68], color: 0xff7a1a, mat: "gloss", seg: 1 }); m.cone(0.14, 0.25, { at: [0, 0.3, -0.52], rot: [-0.6, 0, 0], color: c, mat: "gloss", seg: 10 });
      m.mirror((s) => m.sphere(0.028, { at: [s * 0.1, 0.57, 0.62], color: 0x120c12, seg: 6 }));
    }
  }, (o, t) => {
    const long = kind === "lounge" || kind === "banana" || kind === "pizza";
    bob(o, t, 0.06, { stiff: 95, damp: 9.5, grip: long ? 0.8 : 1.15, tilt: long ? 0.75 : 1, drift: drift * 0.9, spin: drift * 1.5 + 0.12, deck: true });
  });
});

defineProp("volleyNet", (p, { w = 5.6 }) => {
  p.mirror((s) => { p.post(0.055, 1.75, { at: [s * w / 2, 0, 0], color: TEAK, mat: "satin", seg: 10 }); p.cyl(0.13, 0.13, 0.55, { at: [s * w / 2, 0.45, 0], color: 0x2fb6b4, mat: "fabric", seg: 12 }); p.tube([[s * w / 2, 1.65, 0], [s * (w / 2 + 0.65), 0, 0]], 0.012, { color: 0xf4ede0, steps: 2, seg: 4 }); });
  for (const y of [1.05, 1.68]) p.box(w, 0.06, 0.02, { at: [0, y, 0], color: 0xfff4dc, mat: "fabric", bevel: 0 });
  for (let i = 1; i < 30; i += 1) p.box(0.014, 0.6, 0.008, { at: [-w / 2 + i * w / 30, 1.36, 0], color: 0x3a3038, bevel: 0 });
  for (let i = 1; i < 5; i += 1) p.box(w, 0.012, 0.008, { at: [0, 1.05 + i * 0.12, 0], color: 0x3a3038, bevel: 0 });
  p.mirror((s) => { p.box(0.05, 0.012, 5, { at: [s * (w / 2 - 0.2), 0.012, 0], color: 0x2f6fd0, bevel: 0 }); p.box(w - 0.4, 0.012, 0.05, { at: [0, 0.012, s * 2.5], color: 0x2f6fd0, bevel: 0 }); });
});

/** A-frame chalkboard. `lines` fills it. */
defineProp("poolBoard", (p, { title = "Today", lines = ["Wave sets on the hour"], c = "#7df0e0" }) => {
  p.group({ at: [0, 0, 0], rot: [-0.18, 0, 0] }, () => {
    p.box(1.0, 1.4, 0.06, { at: [0, 0.74, 0], color: TEAK, mat: "satin", bevel: 0.02, seg: 1 });
    p.picture(0.86, 1.22, {
      key: `board-${title}-${lines.join("|")}`, at: [0, 0.76, 0.034], res: 256, lit: true, boost: 1,
      draw: (ctx, w, h) => {
        ctx.fillStyle = "#1d2a2c"; ctx.fillRect(0, 0, w, h); ctx.textAlign = "center"; ctx.fillStyle = c; ctx.font = `${h * 0.17}px ${FONT_SCRIPT}`; ctx.fillText(title, w / 2, h * 0.2, w * 0.9);
        ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.beginPath(); for (let x = w * 0.15; x < w * 0.85; x += 3) ctx.lineTo(x, h * 0.27 + Math.sin(x * 0.12) * 4); ctx.stroke();
        ctx.fillStyle = "#f6ead2"; ctx.font = `600 ${h * 0.075}px ${FONT_UI}`; lines.forEach((l, i) => ctx.fillText(l, w / 2, h * (0.4 + i * 0.13), w * 0.86));
      },
    });
  });
  // The back leaf meets the front one at the hinge and never comes through it.
  p.box(0.9, 1.3, 0.05, { at: [0, 0.65, -0.48], rot: [0.23, 0, 0], color: TEAK_DARK, mat: "satin", seg: 1 });
  p.mirror((s) => { p.tube([[s * 0.47, 0.5, -0.12], [s * 0.47, 0.44, -0.31], [s * 0.47, 0.5, -0.5]], 0.008, { color: 0xe8d8b0, steps: 6, seg: 4 }); p.cyl(0.026, 0.026, 0.12, { at: [s * 0.32, 1.32, -0.3], rot: [0, 0, HALF], color: PAL.gold, mat: "metal", seg: 8 }); });
});

defineProp("iceCart", (p) => {
  p.block(1.5, 0.72, 0.76, { at: [0, 0.22, 0], color: 0x2fb6b4, grad: 0x7de8e0, mat: "gloss", bevel: 0.08, seg: 1 });
  for (let i = 0; i < 7; i += 1) p.box(0.1, 0.5, 0.02, { at: [-0.6 + i * 0.2, 0.58, 0.385], color: 0xfff4dc, mat: "gloss", bevel: 0 });
  p.box(1.6, 0.07, 0.86, { at: [0, 0.97, 0], color: 0xf4ede0, mat: "lacquer", bevel: 0.03, seg: 1 });
  const scoops = [0xff9ab8, 0xfff0c8, 0x8a5a3a, 0x9ae0b0, 0xffb45a];
  for (let i = 0; i < 5; i += 1) p.sphere(0.12, { at: [-0.5 + i * 0.25, 1.0, 0.12], to: HALF, color: scoops[i], mat: "satin", seg: 12 });
  p.mirror((s) => { p.torus(0.22, 0.03, { at: [s * 0.5, 0.24, 0.42], color: PAL.gold, mat: "metal", seg: 20 }); p.radial(1, 0, () => { for (let k = 0; k < 4; k += 1) p.box(0.4, 0.02, 0.02, { at: [s * 0.5, 0.24, 0.42], rot: [0, 0, k * Math.PI / 4], color: PAL.gold, mat: "metal", bevel: 0 }); }); });
  p.group({ at: [0.45, 0.95, -0.15] }, () => parasol(p, { r: 0.95, y: 1.15, c: 0xa8101e, c2: 0xfaf8f2 }));
  for (let i = 0; i < 3; i += 1) { p.cone(0.05, 0.16, { at: [-0.62 + i * 0.13, 1.09, -0.22], rot: [Math.PI, 0, 0], color: 0xd89a54, mat: "matte", seg: 8 }); p.sphere(0.06, { at: [-0.62 + i * 0.13, 1.2, -0.22], color: scoops[i], seg: 8 }); }
});

const SLIDE = [[0.2, 4.0, 0.9], [1.7, 3.8, 0.6], [3.6, 3.4, -0.25], [5.2, 2.95, 0.1], [5.9, 2.5, 1.5], [4.9, 2.08, 2.7], [3.6, 1.72, 2.0], [3.7, 1.3, 0.7], [4.9, 0.85, 0.15], [6.0, 0.42, 0.5], [7.0, 0.16, 1.1]];
/** Water slide off a little stone temple on its rock: once round and out into the lagoon, riders all day. Tower at the origin, 2 by 2. */
defineProp("poolSlide", (p) => {
  p.grounding = 0.15;
  const stone = { color: 0xa88f70, grad: 0xd4bf9c, mat: "matte", bevel: 0.02, seg: 1 };
  for (const [x, z] of [[-0.82, -0.82], [0.82, -0.82], [-0.82, 0.82], [0.82, 0.82]]) { p.block(0.3, 5.5, 0.3, { ...stone, at: [x, 0, z] }); for (const y of [0, 1.24, 2.54, 3.84]) p.block(0.38, 0.16, 0.38, { ...stone, at: [x, y, z] }); }
  p.block(1.4, 3.85, 0.12, { at: [0, 0, -0.86], color: 0x7c6650, grad: 0xb8a282, mat: "matte", bevel: 0 });
  for (const y of [1.3, 2.6, 3.9]) p.box(1.9, 0.12, 1.9, { ...stone, at: [0, y, 0] });
  // Arched lights between the piers, as on the real one.
  for (const y of [0, 1.42, 2.72]) p.extrude(archway(1.36, 1.14, 0.8, 0.52), 0.12, { at: [0, y, -0.76], color: 0xa88f70, grad: 0xcdb692, mat: "matte", bevel: 0.01 });
  for (const s of [-1, 1]) p.box(0.07, 0.07, 1.4, { at: [s * 0.86, 4.55, 0], color: PAL.chrome, mat: "metal", bevel: 0 });
  for (let f = 0; f < 3; f += 1) for (let i = 0; i < 7; i += 1) p.box(0.22, 0.05, 0.62, { at: [(f % 2 ? 1 : -1) * (0.7 - i * 0.23), f * 1.3 + 0.14 + i * 0.18, 0.45], color: 0xd8ccb2, mat: "matte", bevel: 0 });
  p.group({ at: [0, 5.45, 0] }, () => templeRoof(p, 1.95));
  crag(p, 1.5, 1.5, 1.1, [-0.7, -0.1, -1.25]); crag(p, 1.3, 1.0, 1, [0.75, -0.1, -1.3]); terraPot(p, [-1.32, 0, 0.72], 0.3, 0);
  trough(p, SLIDE, { r: 0.52, wall: 0.06, span: 1.45, color: 0xe6dcc4, mat: "satin" });
  trough(p, SLIDE.map(([x, y, z]) => [x, y + 0.02, z]), { r: 0.49, wall: 0.01, span: 0.85, color: 0x7ed3dc, mat: "gloss" });
  const along = track(SLIDE, 100);
  for (const k of [18, 34, 50, 64, 84]) { const [x, y, z, a] = along[k]; p.torus(0.59, 0.04, { at: [x, y, z], rot: [0, a, 0], arc: Math.PI, scale: [1, -1, 1], color: 0xb9ab90, mat: "satin", seg: 16, tubeSeg: 6 }); if (k !== 64 && k !== 50) p.block(0.2, Math.max(0.1, y - 0.1), 0.2, { at: [x, -0.45, z], color: 0xa88f70, grad: 0xcdb692, mat: "matte", bevel: 0.01, seg: 1 }); }
  // Riders go round for ever: down, splash, paddle to the side, out, along the deck and up the tower again.
  const path = track(SLIDE); const run = slideRun(path);
  const tour = [[8.4, 0, -1.3], [8.4, 0, -2.2], [1.5, 0, -2.2], [1.45, 0, 0.45], [0.75, 0.14, 0.45], [-0.7, 1.27, 0.45], [-0.62, 1.38, 0.35], [0.7, 2.57, 0.45], [0.62, 2.68, 0.35], [-0.7, 3.84, 0.45], [-0.45, 3.96, 0.7], [-0.1, 3.96, 0.9]];
  for (let i = 0; i < RIDER_COUNT; i += 1) p.move({}, (m) => m.torus(0.3, 0.11, { rot: [HALF, 0, 0], color: [0xd8242c, 0xf4f0e6, 0x2a50b8][i], mat: "gloss", seg: 18 }), (o, t, _, dt = 0.016) => {
    const u = o.userData; if (!u.rider) { const m = o.parent.matrixWorld.elements; u.base = { x: m[12], z: m[14] }; u.rider = new Rider(o, i, path, run, tour); }
    u.rider.update(water(o, t), u.base, t, dt);
  });
});

/** A small plane towing an advert across the sky along +X, so the words arrive in order. */
defineProp("poolBanner", (p, { text = "SEAFOOD TOWER  $9.99  SMALLER THAN IT LOOKS", span = 96, every = 44, c = 0xd2342c }) => {
  p.grounding = 0; p.shadow = false;
  p.move({}, (m) => {
    m.capsule(0.26, 1.5, { rot: [0, 0, HALF], color: c, mat: "gloss" }); m.cone(0.26, 0.9, { at: [-1.35, 0, 0], rot: [0, 0, HALF], color: c, mat: "gloss", seg: 14 });
    for (const y of [-0.12, 0.62]) m.box(0.62, 0.05, 3.4, { at: [0.3, y, 0], color: 0xfff4dc, mat: "satin", bevel: 0.02, seg: 1 }); for (const z of [-1.2, 1.2]) m.post(0.03, 0.74, { at: [0.3, -0.12, z], color: PAL.walnut, seg: 5 });
    m.box(0.4, 0.6, 0.05, { at: [-1.6, 0.32, 0], color: 0xfff4dc, mat: "satin", bevel: 0.02, seg: 1 }); m.box(0.4, 0.04, 1.2, { at: [-1.6, 0.06, 0], color: 0xfff4dc, mat: "satin", bevel: 0 }); m.sphere(0.2, { at: [-0.1, 0.24, 0], color: 0x8a5a30, seg: 10 });
    m.move({ at: [1.08, 0, 0] }, (q) => { q.box(0.03, 1.5, 0.1, { color: 0x2a2018, bevel: 0 }); }, (o, t) => { o.rotation.x = t * 24; });
    m.tube([[-1.6, 0, 0], [-3, -0.15, 0], [-4, 0, 0]], 0.012, { color: 0xf4ede0, steps: 6, seg: 4 });
    const w = 17;
    m.move({ at: [-4 - w / 2, 0, 0] }, (q) => q.picture(w, 1.5, { key: `banner-${text}`, res: 1024, double: true, lit: true, draw: (ctx, cw, ch) => { ctx.fillStyle = "#fff6e0"; ctx.fillRect(0, 0, cw, ch); ctx.fillStyle = "#d2342c"; ctx.fillRect(0, 0, cw, ch * 0.09); ctx.fillRect(0, ch * 0.91, cw, ch * 0.09); letter(ctx, cw, ch, [text], { font: FONT_UI, weight: 800, color: "#c0281e", size: 0.62 }); } }), (o, t) => { o.rotation.set(Math.sin(t * 1.7) * 0.12, Math.sin(t * 1.1) * 0.03, Math.sin(t * 0.9) * 0.012); });
    for (let i = 0; i <= 1; i += 1) m.post(0.03, 1.7, { at: [-4 - i * w, -0.85, 0], color: TEAK_DARK, seg: 5 });
  }, (o, t) => { const k = (t / every + 0.36) % 1; o.position.set(-span / 2 + span * k, Math.sin(t * 0.5) * 0.4, 0); o.rotation.z = Math.sin(t * 0.4) * 0.03; });
});

/** Gary the gull. `kit` is what he has stolen: chip, shades, glow, snorkel, towel, chain. */
defineProp("poolGary", (p, { kit = "chip" }) => {
  p.move({}, (m) => {
    m.sphere(0.2, { at: [0, 0.34, -0.03], rot: [-0.25, 0, 0], scale: [0.85, 0.85, 1.5], color: 0xf8f4ee, mat: "satin", seg: 14 }); m.sphere(0.13, { at: [0, 0.62, 0.2], color: 0xf8f4ee, mat: "satin", seg: 12 }); m.capsule(0.09, 0.14, { at: [0, 0.5, 0.15], rot: [0.4, 0, 0], color: 0xf8f4ee, mat: "satin", seg: 10 });
    m.cone(0.05, 0.2, { at: [0, 0.6, 0.38], rot: [HALF + 0.1, 0, 0], color: 0xf2a02a, mat: "gloss", seg: 8 }); m.sphere(0.02, { at: [0, 0.57, 0.42], color: 0xd2342c, seg: 6 });
    m.mirror((s) => { m.sphere(0.2, { at: [s * 0.15, 0.38, -0.12], rot: [-0.3, s * 0.12, 0], scale: [0.25, 0.6, 1.6], color: 0x9aa4b0, mat: "satin", seg: 10 }); m.cone(0.05, 0.24, { at: [s * 0.1, 0.34, -0.46], rot: [-HALF - 0.1, 0, 0], scale: [0.7, 1, 0.5], color: 0x1c1a20, seg: 6 }); m.post(0.016, 0.2, { at: [s * 0.07, 0, 0], color: 0xf2a02a, seg: 6 }); m.box(0.1, 0.018, 0.14, { at: [s * 0.07, 0.01, 0.04], color: 0xf2a02a, bevel: 0 }); m.sphere(0.024, { at: [s * 0.085, 0.65, 0.29], color: 0x141014, mat: "gloss", seg: 7 }); m.box(0.075, 0.016, 0.03, { at: [s * 0.08, 0.69, 0.29], rot: [0, 0, s * -0.45], color: 0x8a94a0, bevel: 0 }); });
    if (kit === "chip") { m.cyl(0.1, 0.1, 0.03, { at: [0, 0.58, 0.52], rot: [0.3, 0, HALF], color: 0xb3263e, mat: "gloss", seg: 18 }); m.cyl(0.055, 0.055, 0.034, { at: [0, 0.58, 0.52], rot: [0.3, 0, HALF], color: 0xfff4dc, mat: "gloss", seg: 14 }); }
    if (kit === "shades") { m.mirror((s) => m.box(0.11, 0.08, 0.03, { at: [s * 0.075, 0.655, 0.31], color: 0x0b0a10, mat: "lacquer", bevel: 0.02 })); m.torus(0.13, 0.02, { at: [0, 0.46, 0.13], rot: [HALF - 0.3, 0, 0], color: PAL.goldLight, mat: "metal", seg: 16 }); m.cyl(0.05, 0.05, 0.015, { at: [0, 0.35, 0.27], rot: [HALF - 0.2, 0, 0], color: PAL.goldLight, mat: "metal", seg: 12 }); }
    if (kit === "glow") { m.torus(0.11, 0.022, { at: [0, 0.5, 0.14], rot: [HALF - 0.4, 0, 0], color: 0x3affd0, mat: "glow", boost: 1.8, seg: 16 }); m.torus(0.13, 0.016, { at: [0, 0.75, 0.19], rot: [HALF, 0, 0], color: 0xff4fb8, mat: "glow", boost: 1.8, seg: 16 }); m.halo({ at: [0, 0.6, 0.2], color: 0x9affe0, size: 1.4, alpha: 0.35 }); }
    if (kit === "snorkel") { m.box(0.24, 0.1, 0.05, { at: [0, 0.66, 0.3], color: 0x3ad0e8, mat: "gloss", bevel: 0.03 }); m.tube([[0.12, 0.56, 0.36], [0.18, 0.62, 0.22], [0.18, 0.96, 0.14]], 0.022, { color: 0xff7a3c, mat: "gloss" }); }
    if (kit === "towel") { m.torus(0.15, 0.05, { at: [0, 0.46, 0.1], rot: [HALF - 0.3, 0, 0], color: 0xfff4e4, mat: "fabric", seg: 16 }); m.lathe([[0.13, 0], [0.15, 0.08], [0.1, 0.2], [0.001, 0.22]], { at: [0, 0.7, 0.18], color: 0xfff4e4, mat: "fabric", seg: 14 }); }
  }, (o, t, i) => { // He nods when he feels like it, and looks from one thing to the next instead of sweeping past them all.
    const mood = Math.sin(t * 0.9 + i) + 0.6 * Math.sin(t * 0.37 + i * 2.3); const q = Math.min(1, Math.max(0, mood - 0.75) * 4); const look = Math.sin(t * 0.5 + i * 2) + 0.5 * Math.sin(t * 0.23 + i);
    o.rotation.y = Math.tanh(look * 4) * 0.42 + look * 0.08; o.rotation.x = q * Math.sin(t * 8) * 0.12; o.position.y = q * (0.5 - 0.5 * Math.cos(t * 16)) * 0.03; });
});

const TOWEL_ART = {
  plain: (ctx, w, h) => { ctx.fillStyle = "#f2efe6"; ctx.fillRect(0, 0, w, h); ctx.fillStyle = "#8fb0d8"; for (const y of [0.08, 0.11, 0.87, 0.9]) ctx.fillRect(0, h * y, w, h * 0.014); ctx.fillStyle = "rgba(120,110,90,0.12)"; for (let i = 0; i < 40; i += 1) ctx.fillRect(hash2(i, 1) * w, hash2(i, 2) * h, w * 0.3 * hash2(i, 3), 2); },
  melon: (ctx, w, h) => { ctx.fillStyle = "#2f8a4a"; ctx.fillRect(0, 0, w, h); ctx.fillStyle = "#d8f0c0"; ctx.fillRect(w * 0.06, w * 0.06, w * 0.88, h - w * 0.12); ctx.fillStyle = "#ff5a6a"; ctx.fillRect(w * 0.12, w * 0.12, w * 0.76, h - w * 0.24); ctx.fillStyle = "#2a1418"; for (let i = 0; i < 26; i += 1) { ctx.beginPath(); ctx.ellipse(w * (0.2 + hash2(i, 1) * 0.6), h * (0.1 + hash2(i, 2) * 0.8), 5, 9, 0.3, 0, 7); ctx.fill(); } },
  sun: (ctx, w, h) => { ctx.fillStyle = "#ff8a5a"; ctx.fillRect(0, 0, w, h); ctx.translate(w / 2, h * 0.62); for (let i = 0; i < 24; i += 1) { ctx.rotate(TAU / 24); ctx.fillStyle = i % 2 ? "#ffd05a" : "#f25c5a"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-h * 0.14, -h); ctx.lineTo(h * 0.14, -h); ctx.fill(); } ctx.fillStyle = "#fff2c8"; ctx.beginPath(); ctx.arc(0, 0, w * 0.26, 0, 7); ctx.fill(); },
  ace: (ctx, w, h) => { ctx.fillStyle = "#fbf6ea"; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = "#b3263e"; ctx.lineWidth = 8; ctx.strokeRect(12, 12, w - 24, h - 24); ctx.fillStyle = "#b3263e"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `${w * 0.95}px ${FONT_DISPLAY}`; ctx.fillText("\u2665", w / 2, h * 0.52); ctx.font = `${w * 0.24}px ${FONT_DISPLAY}`; ctx.fillText("A", w * 0.18, h * 0.1); ctx.fillText("A", w * 0.82, h * 0.91); },
  wave: (ctx, w, h) => { for (let i = 0; i < 11; i += 1) { ctx.fillStyle = ["#0f6a8a", "#2fb6b4", "#f6ead2", "#7de8e0"][i % 4]; ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, i * h * 0.095); for (let x = 0; x <= w; x += 6) ctx.lineTo(x, i * h * 0.095 + Math.sin(x * 0.045 + i) * h * 0.022); ctx.lineTo(w, h); ctx.fill(); } },
};
/** A towel on the sand and what its owner left on it. */
defineProp("poolTowel", (p, { art = "sun", k = 0, w = 1 }) => {
  p.picture(w, w * 1.9, { key: `towel-${art}`, at: [0, 0.02, 0], rot: [-HALF, 0, 0], res: 256, lit: true, finish: { roughness: 1 }, draw: TOWEL_ART[art] });
  for (const s of [-1, 1]) for (let i = 0; i < 9; i += 1) p.box(0.02, 0.012, 0.08, { at: [(i - 4) * w * 0.115, 0.012, s * (w * 0.95 + 0.03)], color: 0xfff4dc, bevel: 0 });
  if (k === 0) { p.lathe([[0.001, 0], [0.2, 0], [0.24, 0.22], [0.2, 0.34], [0.19, 0.34], [0.001, 0.3]], { at: [0.78, 0, -0.6], scale: [1.3, 1, 0.8], color: 0xe0b878, mat: "fabric", seg: 16 }); p.torus(0.15, 0.02, { at: [0.78, 0.36, -0.6], color: TEAK_DARK, seg: 14 }); p.cyl(0.05, 0.05, 0.4, { at: [0.72, 0.42, -0.6], rot: [0.2, 0, 0.4], color: 0x2fb6b4, mat: "fabric", seg: 10 }); }
  if (k !== 1) p.mirror((s) => { p.box(0.1, 0.03, 0.24, { at: [-0.8 + s * 0.075, 0.018, 0.62 + s * 0.05], rot: [0, s * 0.18, 0], color: k ? 0x3a62c8 : 0xff7a3c, mat: "satin", bevel: 0.012, seg: 1 }); });
  if (k === 1) { p.box(0.5, 0.26, 0.26, { at: [-0.86, 0.13, -0.4], rot: [0, 0.3, 0], color: 0x2a2632, mat: "satin", bevel: 0.05 }); for (const x of [-0.14, 0.14]) p.cyl(0.085, 0.085, 0.02, { at: [-0.86 + x * 0.95 + 0.04, 0.13, -0.265 - x * 0.3], rot: [HALF, 0, -0.3], color: 0xf6c83a, mat: "gloss", seg: 14 }); p.post(0.008, 0.4, { at: [-0.72, 0.24, -0.44], color: PAL.chrome, mat: "metal", seg: 4 }); }
  p.cyl(0.035, 0.04, 0.17, { at: [w * 0.5 + 0.1, 0.1, 0.68], color: 0xf6c83a, mat: "satin", seg: 10 }); p.cyl(0.02, 0.03, 0.05, { at: [w * 0.5 + 0.1, 0.21, 0.68], color: 0xfff8ea, seg: 8 });
  p.group({ at: [-0.18, 0.045, -0.35], rot: [0, 0.4, 0] }, () => { p.mirror((s) => p.box(0.17, 0.03, 0.25, { at: [s * 0.085, 0.01, 0], rot: [0, 0, s * 0.16], color: 0xfbf4e4, bevel: 0 })); p.box(0.36, 0.012, 0.27, { at: [0, -0.01, 0], color: 0x15808c, bevel: 0 }); });
});

const SAND = { color: 0xb88c50, grad: 0xf0d298, mat: "matte" };
/** A fortress that got out of hand: walls, gatehouse, towers with paper flags, and the builder's tools. */
defineProp("poolCastle", (p) => {
  p.sphere(0.5, { scale: [3.2, 0.26, 2.7], to: HALF, ...SAND, seg: 26 }); p.torus(1.28, 0.07, { at: [0, 0.04, 0], rot: [HALF, 0, 0], scale: [1, 0.84, 1], color: 0x9a7038, mat: "matte", seg: 34, tubeSeg: 6 });
  const tower = (x, z, r, h, cone = true) => {
    p.cyl(r * 0.86, r, h, { at: [x, 0.08 + h / 2, z], ...SAND, seg: 14 }); p.cyl(r * 1.08, r * 0.92, 0.09, { at: [x, 0.1 + h, z], ...SAND, seg: 14 });
    p.group({ at: [x, 0, z] }, () => p.radial(7, r * 0.95, () => p.box(0.07, 0.08, 0.06, { at: [0, h + 0.18, 0], ...SAND, bevel: 0 })));
    if (cone) { p.cone(r * 0.85, r * 2, { at: [x, h + 0.14 + r, z], ...SAND, seg: 12 }); p.post(0.008, 0.28, { at: [x, h + r * 2 + 0.05, z], color: 0xf4ede0, seg: 4 }); p.extrude([[0, 0], [0.2, 0.06], [0, 0.13]], 0.008, { at: [x, h + r * 2 + 0.2, z], color: [0xd2342c, 0x2f6fd0, 0xf6c83a][Math.round(Math.abs(x) * 3) % 3], mat: "fabric" }); }
    for (let i = 0; i < 3; i += 1) p.box(0.05, 0.1, 0.02, { at: [x + (i - 1) * r * 0.5, h * 0.55, z + r * 0.93], color: 0x6a4a24, bevel: 0 });
  };
  tower(0, -0.1, 0.34, 0.95); tower(-0.78, 0.52, 0.2, 0.56); tower(0.78, 0.52, 0.2, 0.56); tower(-0.72, -0.62, 0.19, 0.62); tower(0.72, -0.62, 0.19, 0.62); tower(0.36, 0.2, 0.17, 0.7, false); tower(-0.36, 0.14, 0.17, 0.62, false);
  for (const [x, z, w, r] of [[0.46, 0.56, 0.5, 0], [-0.46, 0.56, 0.5, 0], [0, -0.66, 1.3, 0], [0.76, -0.05, 1.0, HALF], [-0.76, -0.05, 1.0, HALF]]) { p.box(w, 0.38, 0.13, { at: [x, 0.25, z], rot: [0, r, 0], ...SAND, bevel: 0.015, seg: 1 }); }
  p.box(0.3, 0.46, 0.2, { at: [0, 0.29, 0.58], ...SAND, bevel: 0.02, seg: 1 }); p.extrude([[-0.08, 0], [0.08, 0], [0.08, 0.16], [0, 0.24], [-0.08, 0.16]], 0.04, { at: [0, 0.08, 0.68], color: 0x4a3018, mat: "matte" }); p.box(0.18, 0.02, 0.36, { at: [0, 0.1, 0.88], color: TEAK, bevel: 0 });
  p.cyl(0.17, 0.13, 0.25, { at: [1.5, 0.14, 0.5], rot: [0, 0, 0.9], color: 0x2f6fd0, mat: "satin", seg: 14 }); p.cyl(0.17, 0.13, 0.25, { at: [-1.45, 0.13, 0.62], color: 0xe23a3a, mat: "satin", seg: 14 }); p.cone(0.13, 0.14, { at: [-1.45, 0.3, 0.62], ...SAND, seg: 10 });
  p.box(0.14, 0.03, 0.2, { at: [1.15, 0.05, 0.98], rot: [0, 0.7, 0], color: 0xf6c83a, mat: "satin", seg: 1 }); p.tube([[1.2, 0.06, 1.05], [1.42, 0.12, 1.26]], 0.022, { color: 0xf6c83a, steps: 2 });
});

/** One head and ten toes: a man who said "just for a minute". */
defineProp("poolBuried", (p) => {
  p.sphere(0.5, { scale: [1.0, 0.62, 2.1], to: HALF, ...SAND, seg: 22 });
  p.group({ at: [0, 0.02, -1.12], rot: [-0.95, 0, 0] }, () => { p.sphere(0.172, { at: [0, 0.12, 0.05], color: 0xf0c6a0, seg: 18 }); p.sphere(0.182, { at: [0, 0.16, 0.02], rot: [-0.35, 0, 0], to: 1.5, color: 0x8c3422, seg: 16 }); p.mirror((s) => p.box(0.1, 0.07, 0.03, { at: [s * 0.065, 0.15, 0.215], color: 0x0b0a10, mat: "lacquer", bevel: 0.02 })); p.box(0.06, 0.012, 0.01, { at: [0, 0.04, 0.21], color: 0x7e3630, bevel: 0 }); });
  p.mirror((s) => { p.sphere(0.1, { at: [s * 0.14, 0.1, 1.04], rot: [0, 0, s * -0.3], scale: [0.8, 1.35, 0.5], color: 0xf0c6a0, seg: 10 }); for (let i = 0; i < 4; i += 1) p.sphere(0.026, { at: [s * (0.09 + i * 0.045), 0.235 - i * 0.02, 1.05], color: 0xf0c6a0, seg: 6 }); });
  // Whoever buried him built on the plot: a keep with a moat, a sash of seaweed, and the bucket left behind.
  const skinY = (x, z) => 0.31 * Math.sqrt(Math.max(0, 1 - (x / 0.5) ** 2 - (z / 1.05) ** 2));
  p.group({ at: [0, 0.27, 0.16], rot: [0, 0.3, 0], scale: 0.92 }, () => {
    p.cyl(0.3, 0.36, 0.08, { at: [0, 0.03, 0], ...SAND, seg: 16 }); p.block(0.3, 0.22, 0.3, { at: [0, 0.05, 0], ...SAND, bevel: 0.015, seg: 1 }); p.box(0.08, 0.12, 0.02, { at: [0, 0.12, 0.15], color: 0x8a6230, mat: "matte", bevel: 0 });
    for (const x of [-0.16, 0.16]) for (const z of [-0.16, 0.16]) { p.cyl(0.062, 0.075, 0.32, { at: [x, 0.2, z], ...SAND, seg: 10 }); p.radial(4, 0.045, () => p.box(0.035, 0.045, 0.03, { at: [0, 0.38, 0], ...SAND, bevel: 0 }), { start: 0.78 }); }
    for (const [x, z] of [[-0.05, 0.14], [0.05, 0.14], [-0.05, -0.14], [0.05, -0.14], [0.14, 0], [-0.14, 0]]) p.box(0.05, 0.05, 0.05, { at: [x, 0.29, z], ...SAND, bevel: 0 });
    p.post(0.009, 0.36, { at: [0, 0.27, 0], color: 0xf4ede0, seg: 6 }); p.extrude([[0, 0], [0.19, 0.055], [0, 0.11]], 0.012, { at: [0.005, 0.5, 0], color: 0xe23a3a, mat: "fabric" });
  });
  const sash = Array.from({ length: 9 }, (_, i) => { const x = -0.46 + i * 0.115; const z = -0.62 + i * 0.045; return [x, skinY(x, z) + 0.018, z]; });
  p.tube(sash, 0.026, { color: 0x1f6a3a, mat: "leaf", steps: 20, seg: 6 }); sash.forEach(([x, y, z], i) => { for (const q of [-1, 1]) p.sphere(0.1, { at: [x + 0.03, y + 0.012, z + q * 0.075], rot: [q * 0.25, q * 0.5 + i * 0.3, -x * 0.9], scale: [0.4, 0.12, 1], color: i % 2 ? 0x2f8a4a : 0x4aa84e, mat: "leaf", seg: 7 }); });
  p.cyl(0.13, 0.095, 0.2, { at: [0.62, 0.1, 0.5], rot: [0, 0, -0.12], color: 0x2f6fd0, mat: "gloss", seg: 14 }); p.torus(0.13, 0.012, { at: [0.632, 0.2, 0.5], rot: [HALF, -0.12, 0], color: 0xfff4dc, seg: 14, tubeSeg: 5 }); p.sphere(0.12, { at: [0.632, 0.19, 0.5], to: HALF, scale: [1, 0.35, 1], ...SAND, seg: 10 });
  tropicalDrink(p, [0.34, 0.03, -1.25]); p.tube([[0.34, 0.19, -1.25], [0.22, 0.3, -1.2], [0.1, 0.25, -1.16]], 0.008, { color: 0xf25c8a, steps: 6, seg: 4 });
});

/** Lifeguard's buggy: roll cage, rescue cans, a board on the roof and a lamp that turns. */
defineProp("poolBuggy", (p) => {
  p.box(1.15, 0.26, 2.0, { at: [0, 0.5, 0], color: 0xd2342c, mat: "gloss", bevel: 0.1, seg: 3 }); p.box(1.0, 0.2, 0.66, { at: [0, 0.7, 0.72], rot: [0.16, 0, 0], color: 0xd2342c, mat: "gloss", bevel: 0.08, seg: 2 });
  p.mirror((s) => {
    for (const z of [-0.68, 0.7]) { p.cyl(0.34, 0.34, 0.3, { at: [s * 0.66, 0.34, z], rot: [0, 0, HALF], color: 0x1c1a20, mat: "matte", seg: 20 }); p.cyl(0.17, 0.17, 0.32, { at: [s * 0.66, 0.34, z], rot: [0, 0, HALF], color: 0xf4ede0, mat: "satin", seg: 12 }); p.radial(1, 0, () => { for (let i = 0; i < 9; i += 1) { const a = i * 0.698; p.box(0.31, 0.05, 0.1, { at: [s * 0.66, 0.34 + Math.sin(a) * 0.33, z + Math.cos(a) * 0.33], rot: [-a + HALF, 0, 0], color: 0x2a2830, bevel: 0 }); } }); }
    p.tube([[s * 0.5, 0.62, 0.45], [s * 0.48, 1.45, 0.1], [s * 0.48, 1.5, -0.7], [s * 0.5, 0.62, -0.92]], 0.035, { color: 0xf4ede0, mat: "gloss", steps: 18, tension: 0.2 });
    p.sphere(0.09, { at: [s * 0.36, 0.7, 1.05], scale: [1, 1, 0.5], color: 0xfff4d8, mat: "window", boost: 1.8, seg: 10 }); p.box(0.4, 0.12, 0.44, { at: [s * 0.25, 0.68, -0.12], color: 0x2a2632, bevel: 0.05 }); p.box(0.4, 0.42, 0.1, { at: [s * 0.25, 0.9, -0.36], rot: [-0.15, 0, 0], color: 0x2a2632, bevel: 0.05 });
  });
  p.torus(0.15, 0.022, { at: [-0.25, 0.98, 0.3], rot: [-0.6, 0, 0], color: 0x1c1a20, seg: 16 }); p.group({ at: [0, 1.6, -1.2], rot: [HALF, 0, 0] }, () => surfboard(p, 0xf4ede0, 0xd2342c, 1.9));
  p.box(0.34, 0.6, 0.12, { at: [0.2, 0.86, -0.84], rot: [0, 0, 0.3], color: 0xff7a3c, mat: "gloss", bevel: 0.05, seg: 1 });
  p.move({ at: [0, 1.68, -0.1] }, (m) => { m.cyl(0.07, 0.08, 0.12, { color: 0xffa02a, mat: "glow", boost: 1.6, seg: 12 }); m.halo({ at: [0.1, 0, 0], color: 0xffa02a, size: 1.5, alpha: 0.5 }); }, (o, t) => { o.rotation.y = t * 6; });
});

/** A dorsal fin on patrol just off the shore. It is strapped to somebody's nephew. */
defineProp("poolFin", (p) => p.move({}, (m) => {
  m.extrude([[-0.34, 0], [0.4, 0], [0.24, 0.24], [0.22, 0.46], [-0.02, 0.34]], 0.05, { rot: [0, -HALF, 0], color: 0x4a6074, grad: 0x7a92a6, mat: "gloss", bevel: 0.02 });
}, (o, t, _, dt = 0.016) => {
  // Kevin has no engine: he kicks, glides, changes his mind, and now and then goes under for effect.
  const u = o.userData; const sea = water(o, t); if (!u.at) { const m = o.parent.matrixWorld.elements; u.at = [m[12], m[14]]; u.ry = 0; u.y = 0; }
  const a = t * 0.27 + 0.4 * Math.sin(t * 0.31) + 0.05 * Math.sin(t * 1.9); const x = Math.cos(a) * 2.3 + 0.35 * Math.sin(t * 0.17); const z = Math.sin(a) * 0.5;
  const w = sea.at(u.at[0] + x, u.at[1] + z, u.sea ??= {}); let want = Math.max(0, Math.sin(t * 0.19 + 1) * 6 - 5);
  // He goes under a surfer, not through one.
  for (const { o: board } of sea.surfers) want = Math.max(want, Math.min(1, 2.4 - 1.3 * Math.hypot(board.position.x + sea.x - u.at[0] - x, board.position.z + sea.shore - u.at[1] - z)));
  u.dive = (u.dive ?? 0) + (want - (u.dive ?? 0)) * (1 - Math.exp(-dt * 5)); const { dive } = u;
  const dx = x - o.position.x; const dz = z + w.carry * 0.4 - o.position.z; const speed = Math.hypot(dx, dz) / Math.max(dt, 0.004);
  if (speed > 0.05) u.ry += Math.atan2(Math.sin(Math.atan2(dx, dz) - u.ry), Math.cos(Math.atan2(dx, dz) - u.ry)) * (1 - Math.exp(-dt * 4));
  const at = w.y - o.parent.matrixWorld.elements[13] - 0.04 - 0.6 * dive; u.y += (at - u.y) * (1 - Math.exp(-dt * 9));
  sea.wakes[0].set(u.at[0] + x - sea.x, u.at[1] + z + w.carry * 0.4 - sea.shore, u.ry, Math.min(0.9, speed) * (1 - Math.min(1, dive * 3)));
  o.position.set(x, u.y, z + w.carry * 0.4); o.rotation.set(-0.16 * w.sz + 0.05 * Math.sin(t * 2.7), u.ry + 0.13 * Math.sin(t * 5.1) * Math.min(1, speed), 0.1 * Math.sin(t * 5.1 - 0.8), "YXZ");
}));

// ─── Beyond the walls ──────────────────────────────────────────────────────

/** Clipped shrubs for the top of a garden wall, `n` tiles along X. `low` is the flowering kind for the near wall, which we look over. */
defineProp("shrubRow", (p, { n = 6, k = 0, low = false }) => {
  for (let i = 0; i < k; i += 1) p.rand();
  for (let i = 0; i < n * 2.2; i += 1) {
    const x = (i + 0.5) / 2.2 - n / 2;
    p.blobby(0.42 + p.rand() * 0.16, { at: [x, low ? 0.04 : 0.16, (p.rand() - 0.5) * (low ? 0.5 : 0.7)], scale: [1.1, low ? 0.7 : 0.85, 1], color: 0x1c2e1a, grad: i % 3 ? 0x3f5c30 : 0x5c723a, mat: "leaf" });
    if (low) for (let f = 0; f < 3; f += 1) p.sphere(0.055, { at: [x + (p.rand() - 0.5) * 0.5, 0.3 + p.rand() * 0.08, (p.rand() - 0.5) * 0.6], scale: [1, 0.7, 1], color: BLOOMS[Math.floor(p.rand() * 5)], seg: 6 });
    else if (i % 4 === 1) p.sphere(0.07, { at: [x + 0.1, 0.52, 0.3], color: BLOOMS[Math.floor(p.rand() * 5)], seg: 7 });
  }
});

/**
 * The resort itself, far beyond the garden wall: three curved wings of gold
 * glass with the name across the crown, and the pyramid next door with its beam.
 */
defineProp("poolTower", (p, { h = 17, pyramid = true }) => {
  p.grounding = 0; p.shadow = false;
  const wing = (w, d, top, at, r) => p.group({ at, rot: [0, r, 0] }, () => {
    p.block(w, top, d, { color: 0xd07c10, mat: "facade", style: "glass", bay: 0.4, storey: 0.36, lit: 0.42, bevel: 0 });
    for (let i = 0; i <= 4; i += 1) p.block(0.42, top, 0.3, { at: [(i / 4 - 0.5) * w, 0, d / 2 + 0.05], color: 0xa86410, mat: "facade", style: "plain", bevel: 0 });
    for (const y of [0.34, 0.68]) p.box(w + 0.1, 0.5, d + 0.5, { at: [0, top * y, 0], color: 0xc87818, mat: "satin", bevel: 0 });
    p.box(w + 0.5, 0.5, d + 0.7, { at: [0, top + 0.1, 0], color: PAL.goldLight, mat: "metal", bevel: 0.08, seg: 1 }); p.box(w - 0.6, 0.6, d - 0.4, { at: [0, top + 0.6, 0], color: 0xc89048, mat: "satin", bevel: 0.05, seg: 1 });
  });
  p.mirror((s) => { wing(8, 5, h, [s * 8.6, 0, 0.7], -s * 0.16); wing(8, 5, h - 0.02, [s * 16.1, 0, 3], -s * 0.4); wing(7, 5, h - 0.04, [s * 22.2, 0, 6.4], -s * 0.62); });
  p.block(10.5, h + 2.2, 6, { color: 0xe08c18, mat: "facade", style: "glass", bay: 0.4, storey: 0.36, lit: 0.42, bevel: 0 });
  for (const x of [-5.2, -3.4, 3.4, 5.2]) p.block(0.36, h + 2.6, 0.36, { at: [x, 0, 3.05], color: PAL.goldLight, mat: "facade", style: "plain", bevel: 0 });
  p.box(11.6, 0.6, 7, { at: [0, h + 2.4, 0], color: PAL.goldLight, mat: "metal", bevel: 0.1, seg: 1 }); p.block(7, 1.3, 4, { at: [0, h + 2.6, 0], color: 0xc89048, mat: "satin", bevel: 0.1, seg: 1 });
  p.box(10.6, 2.1, 0.3, { at: [0, h + 0.7, 3.2], color: 0x5a1a24, mat: "gloss", bevel: 0.05, seg: 1 });
  p.picture(10.2, 1.8, { key: "pool-crown", at: [0, h + 0.72, 3.4], res: 768, boost: 1.6, transparent: true, draw: (ctx, w, q) => letter(ctx, w, q, ["MANDALAY BAY"], { color: "#ffe6a8", size: 0.78 }) });
  p.post(0.1, 4, { at: [0, h + 3.8, 0], color: PAL.gold, mat: "metal", seg: 8 });
  for (const [x, y] of [[0, h + 7.9], [-24, h + 1], [24, h + 1]]) p.halo({ at: [x, y, x ? 7 : 0], color: 0xff4a3a, size: 3.4, alpha: 0.8, flicker: 0.6 });
  p.mirror((s) => { for (const x of [4, 12, 20]) p.halo({ at: [s * x, 1.5, 4 + x * 0.3], color: 0xffb45a, size: 9, alpha: 0.16 }); });
  if (!pyramid) return;
  p.cone(13, 13, { at: [47, 6.5, -8], rot: [0, 0.5, 0], seg: 4, color: 0x20262e, grad: 0x3a4a58, mat: "gloss" });
  p.halo({ at: [47, 13, -8], color: 0xe8f4ff, size: 7, alpha: 0.7 }); p.beam({ at: [47, 13, -8], rot: [Math.PI, 0, 0], r0: 0.2, r1: 2.2, h: 80, color: 0xdcecff, alpha: 0.4, night: true });
});

/**
 * Trees between the garden wall and the towers, `w` tiles along X, thicker
 * toward the back. Seen from thirty tiles off, so the crowns are coarse, stop
 * where the next one hides them, and the palms get by on seven fronds.
 */
defineProp("poolGrove", (p, { w = 40, k = 0, rows = 3, gap = null }) => {
  p.shadow = false; for (let i = 0; i < k; i += 1) p.rand();
  p.box(w, 0.1, 19, { at: [0, -0.03, -3], color: 0x4c5a34, mat: "matte", bevel: 0 });
  for (let i = 0; i < w * 0.55; i += 1) { const q = 0.35 + p.rand() * 0.45; crown(p, q, { at: [(p.rand() - 0.5) * w, q * 0.4, 1 + p.rand() * 4.6], scale: [1.25, 0.8, 1], fine: [8, 4], cap: 2, color: 0x1c2e1a, grad: [0x4c6636, 0x66743c, 0x3c5a30][i % 3], mat: "matte" }); }
  for (let r = 0; r < rows; r += 1) for (let i = 0; i < w * (0.8 - r * 0.12); i += 1) {
    const q = 0.6 + p.rand() * 0.6 + r * 0.2; const x = (i + p.rand()) / (0.8 - r * 0.12) - w / 2; const z = -r * 3.4 - p.rand() * 2;
    crown(p, q, { at: [x, q * 0.5 + r * 0.45, z], scale: [1.2, 0.75 + p.rand() * 0.4, 1], fine: r ? [9, 4] : [10, 5], cap: 2.1, color: [0x14241a, 0x1c2e1a, 0x18281c][i % 3], grad: [0x3c582e, 0x566c38, 0x304e2e][(i + r) % 3], mat: "matte" });
  }
  // Young fan palms and clumps of yucca, so that the edge of the planting is spiky and not a row of balls.
  for (let i = 0; i < w * 0.36; i += 1) { const x = (p.rand() - 0.5) * w; const z = 2.6 - p.rand() * 4; const y = 0.9 + p.rand() * 1.1; if (i % 3) p.group({ at: [x, 0, z] }, () => fanCrown(p, y, { s: 0.95, leaves: 11, skirt: 0 })); else bladeTuft(p, x, z, { n: 12, len: 1.3, y: y * 0.7, c: 0x3a5230, tip: 0x8a9a5c, wide: 0.09 }); }
  for (let i = 0; i < w / 5; i += 1) {
    const x = (i + 0.2 + p.rand() * 0.6) * 5 - w / 2; const z = -1 - p.rand() * 7; const h = 4.6 + p.rand() * 2.6;
    // No palm before the best of the view.
    if (gap && x > gap[0] && x < gap[1]) continue;
    p.tube([[x, 0, z], [x + 0.1, h * 0.5, z], [x + 0.25, h, z]], 0.1, { color: 0x7a5236, grad: 0x9a7250, mat: "matte", steps: 4, seg: 6 });
    p.group({ at: [x + 0.25, 0, z] }, () => fanCrown(p, h, { s: 1.25, leaves: 18, skirt: 7 }));
  }
});

// ─── The beach as it stands behind the resort ──────────────────────────────

const ASHLAR = 0xd8ccb2;
const ASHLAR_DARK = 0xa89a80;
const CLIFF = 0xa58a74;
const CLIFF_LIGHT = 0xecdcc4;
const TERRACOTTA = 0xb8623a;
const RED = 0xa8101e;
const RED_DARK = 0x780c18;
const WHITE = 0xfaf8f2;
const MESH = 0xae9a78;
const AWNING = 0x142c96;

/** Artificial rock as resorts cast it: broken faces in level beds, pale on top. Fills about `w` by `h` by `d`, standing on `at`. */
function crag(p, w, h, d, at = [0, 0, 0], { c = CLIFF, top = CLIFF_LIGHT, fine = 3, turn = p.rand() * TAU } = {}) {
  const geo = new IcosahedronGeometry(1, fine); const pos = geo.attributes.position; const seed = Math.floor(p.rand() * 999);
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i); const y = pos.getY(i); const z = pos.getZ(i);
    const n = fbm(x * 1.9 + z * 0.9 + 9, y * 2.3 - z * 1.4 + 9, { octaves: 3, seed });
    // Beds of stone: every third of the height steps back a little.
    const bed = y * 3.2 + n * 1.6; const step = bed - Math.floor(bed);
    const k = 0.7 + n * 0.62 + (step < 0.24 ? -0.11 : 0.05);
    pos.setXYZ(i, x * k, Math.min(y * k, 0.92) + (y > 0.5 ? n * 0.12 : 0), z * k);
  }
  geo.computeVertexNormals();
  p.group({ at: [at[0], at[1] + h * 0.3, at[2]], scale: [w / 2, h * 0.72, d / 2] }, () => p.add(geo, { rot: [0, turn, 0], color: c, grad: top, mat: "matte" }));
}

/** One stiff fan of a leaf on its stalk, along +Z from the crown. */
function fanLeaf(stalk, r, droop, n = 9) {
  const span = 1.75; const verts = []; const norms = [];
  const at = (a, q, y) => [Math.sin(a) * q, y - droop * (q / r) ** 2 * r, stalk + Math.cos(a) * q];
  const tri = (...pts) => { for (const [x, y, z] of pts) { verts.push(x, y, z); const l = Math.hypot(x * 0.7, 0.8, (z - stalk) * 0.5); norms.push((x * 0.7) / l, 0.8 / l, ((z - stalk) * 0.5) / l); } };
  tri([-0.022, 0, 0], [0.022, 0, 0], [0, 0, stalk + 0.05]);
  for (let i = 0; i < n; i += 1) {
    const a0 = -span + (i * 2 * span) / n; const a1 = a0 + (2 * span) / n; const am = (a0 + a1) / 2; const q = r * (1 - 0.16 * Math.abs(am / span) - 0.1 * (i % 2));
    const L = at(a0, q * 0.58, 0); const R = at(a1, q * 0.58, 0); const M = at(am, q * 0.62, 0.035); const T = at(am, q, -0.02);
    tri([0, 0, stalk], M, L); tri([0, 0, stalk], R, M); tri(L, M, T); tri(M, R, T);
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(new Float32Array(verts), 3)); geo.setAttribute("normal", new BufferAttribute(new Float32Array(norms), 3));
  return geo;
}

/** Crown of a fan palm at `y`: green fans above, and under them the dry ones that hang on as a skirt. */
function fanCrown(p, y, { s = 1, leaves = 26, skirt = 14 } = {}) {
  for (let i = 0; i < leaves; i += 1) {
    const u = i / (leaves - 1); const lift = 1.25 - u * 1.75; const green = [0x3a5e2a, 0x4a7032, 0x2f5228, 0x648a3e][i % 4];
    p.group({ at: [0, y - u * 0.2, 0], rot: [0, i * 2.399 + p.rand() * 0.3, 0], scale: s }, () => p.add(fanLeaf(0.62 + p.rand() * 0.16, 0.66, 0.25 + u * 0.4), { rot: [-lift, 0, (p.rand() - 0.5) * 0.5], color: u > 0.88 ? 0xa09048 : green, mat: "leaf" }));
  }
  for (let i = 0; i < skirt; i += 1) p.group({ at: [0, y - 0.22 - (i % 3) * 0.14, 0], rot: [0, i * 2.399, 0], scale: s }, () => p.add(fanLeaf(0.3 + p.rand() * 0.12, 0.5, 0.2, 7), { rot: [1.02 + p.rand() * 0.38, 0, 0], color: [0x8a6a40, 0xa07e4c, 0x745434][i % 3], mat: "leaf" }));
}

/**
 * Fan palm: a bare slender trunk `h` high that leans `lean` tiles at the top, and a small round crown a long way up.
 * `lit` stands a lamp at its foot; those burn after dark and wash the trunk and the underside of the crown.
 */
defineProp("fanPalm", (p, { h = 7.5, lean = 0.3, lit = false, k = 0, lamp = lit }) => {
  for (let i = 0; i < k; i += 1) p.rand();
  const r = 0.1 + h * 0.0055; const rows = Math.round(h * 4.5); const profile = [];
  for (let i = 0; i <= rows; i += 1) { const t = i / rows; const q = r * (1 - 0.36 * t) + 0.12 * Math.exp(-t * h * 3.2) + (t > 0.93 ? 0.035 : 0); profile.push(new Vector2(q * (i % 2 ? 1.1 : 0.93), t * h)); }
  const geo = new LatheGeometry(profile, 9); const pos = geo.attributes.position; const bend = (y) => lean * (y / h) ** 1.7 + Math.sin((y / h) * 4.4 + k) * 0.035 * h * 0.2;
  for (let i = 0; i < pos.count; i += 1) pos.setX(i, pos.getX(i) + bend(pos.getY(i)));
  geo.computeVertexNormals();
  // Garden lamps at the foot: strongest on the first tiles of the trunk and again on the fronds that lean over it.
  if (lit) p.flood = (x, y, z, nx, ny) => (y > h - 1.1 ? 0.3 + 0.3 * Math.max(0, -ny) : 0.75 * Math.exp(-y * 0.32) + 0.16);
  p.add(geo, { color: 0x5c3a26, grad: 0x86603f, mat: "matte" });
  p.group({ at: [bend(h), 0, 0] }, () => fanCrown(p, h, { s: 0.92 + h * 0.028 }));
  p.flood = null;
  if (!lit) return;
  p.halo({ at: [0.1, 0.4, 0.2], color: 0xffb45e, size: 1.6, alpha: 0.4, night: true });
  if (lamp) { p.cyl(0.07, 0.085, 0.13, { at: [0.36, 0.1, 0.22], rot: [-0.25, 0, 0.3], color: 0x241e1c, mat: "satin", seg: 10 }); p.disc(0.055, { at: [0.342, 0.17, 0.205], rot: [-HALF - 0.25, 0.3, 0], color: 0xffdca0, mat: "window", boost: 2, seg: 10 }); p.light({ at: [0.5, 1.5, 0.8], color: 0xffae5c, intensity: 7, distance: 6, halo: 0 }); }
});

/** Big thrown pot, `r` across the shoulder, with something green in it. */
function terraPot(p, at, r = 0.5, plant = 0) {
  p.group({ at, scale: r }, () => {
    p.lathe([[0.001, 0], [0.66, 0], [0.7, 0.05], [0.9, 0.72], [0.94, 0.76], [0.9, 0.84], [0.99, 1.24], [1.1, 1.3], [1.12, 1.44], [0.98, 1.46], [0.94, 1.3], [0.001, 1.26]], { color: TERRACOTTA, grad: 0xd68a58, mat: "matte", seg: 22 });
    if (plant === 0) for (let i = 0; i < 16; i += 1) { const a = i * 2.399; const lift = 0.35 + (i / 16) * 0.95; p.group({ at: [0, 1.28, 0], rot: [0, a, 0] }, () => p.cone(0.1, 1.15, { at: [0, Math.sin(lift) * 0.55, Math.cos(lift) * 0.55], rot: [HALF - lift, 0, 0], scale: [1, 1, 0.3], seg: 4, color: 0x567a4c, grad: 0x9cb878, mat: "leaf" })); }
    else for (let i = 0; i < 6; i += 1) p.blobby(0.5, { at: [Math.sin(i * 2.4) * 0.5, 1.5 + (i % 2) * 0.22, Math.cos(i * 2.4) * 0.5], color: 0x2f5a2c, grad: 0x6f9a48, mat: "leaf" });
  });
}

/** Rock garden for the far side of a wall: crags with terracotta pots, agaves and shrubs among them, `w` along X, highest in the middle. */
defineProp("beachRocks", (p, { w = 8, h = 2.2, k = 0, pots = 2 }) => {
  for (let i = 0; i < k; i += 1) p.rand();
  p.shadow = false; p.grounding = 0.15;
  const n = Math.max(3, Math.round(w / 1.5));
  for (let i = 0; i < n; i += 1) { const u = (i + 0.5) / n - 0.5; const y = h * (0.55 + 0.45 * Math.cos(u * 2.6)) * (0.8 + p.rand() * 0.35); crag(p, 2.5 + p.rand() * 0.8, y, 1.9, [u * w, -0.1, -0.2 - (i % 2) * 0.6]); }
  for (let i = 0; i < n; i += 1) crag(p, 1.1 + p.rand() * 0.6, h * 0.38, 1, [(p.rand() - 0.5) * w * 0.96, -0.05, 0.7 + p.rand() * 0.3], { fine: 2 });
  for (let i = 0; i < pots; i += 1) { const u = pots === 1 ? 0.06 : (i / (pots - 1) - 0.5) * 0.62; terraPot(p, [u * w, h * 0.72, 0.1], 0.5 + p.rand() * 0.14, i % 2); }
  for (let i = 0; i < w * 1.3; i += 1) { const u = p.rand() - 0.5; const q = 0.28 + p.rand() * 0.26; crown(p, q, { at: [u * w, h * (0.5 + 0.35 * Math.cos(u * 2.6)) + p.rand() * 0.2, -0.9 + p.rand() * 1.3], scale: [1.2, 0.85, 1], fine: [8, 5], cap: 2.2, color: 0x2c4c26, grad: [0x6a8c40, 0x4f7c3a, 0x86a052][i % 3], mat: "matte" }); }
});

/** The wave machine's wall along the water, `w` along X, water on +Z: pale blocks, a dark slot every few feet where the sea is pushed through. */
defineProp("waveWall", (p, { w = 5, h = 0.6, k = 0 }) => {
  p.grounding = 0.12; for (let i = 0; i < k; i += 1) p.rand();
  p.block(w, h + 0.4, 0.3, { at: [0, -0.42, 0], color: 0x8f8468, mat: "matte", bevel: 0 });
  const n = Math.max(1, Math.round(w / 0.62)); const bw = w / n; const tones = [0xd9cfa9, 0xcdc39c, 0xe0d8b8, 0xc8bd98];
  for (let r = 0; r < 2; r += 1) for (let i = 0; i < n; i += 1) p.box(bw - 0.018, h / 2 - 0.018, 0.02, { at: [-w / 2 + (i + 0.5) * bw, 0.01 + h * (0.25 + r * 0.5), 0.155], color: tones[Math.floor(p.rand() * 4)], mat: "matte", bevel: 0 });
  for (let i = 0; i < n; i += 1) p.box(bw * 0.52, 0.17, 0.03, { at: [-w / 2 + (i + 0.5) * bw, -0.09, 0.15], color: 0x1d2c30, mat: "satin", bevel: 0 });
  p.box(w + 0.05, 0.075, 0.42, { at: [0, h, 0], color: ASHLAR, grad: 0xf2ead6, mat: "matte", bevel: 0.02, seg: 1 });
});

/** Two polished rails down into the water, `w` apart. */
defineProp("poolRails", (p, { w = 1.8 }) => p.mirror((s) => {
  p.tube([[s * w / 2, 0, -0.5], [s * w / 2, 0.82, -0.5], [s * w / 2, 0.86, -0.36], [s * w / 2, 0.52, 0.42], [s * w / 2, -0.3, 0.6]], 0.032, { color: PAL.chrome, mat: "metal", steps: 18, seg: 8, tension: 0.25 });
}));

/** Slim aluminium lattice from the ground to `h`. */
function lattice(p, x, z, h, s = 0.11, y0 = 0) {
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.box(0.026, h, 0.026, { at: [x + a * s, y0 + h / 2, z + b * s], color: 0xc4c9ce, mat: "brushed", bevel: 0 });
  const n = Math.round(h / 0.3); const run = Math.hypot(h / n, s * 2); const tilt = Math.atan2(s * 2, h / n);
  for (let i = 0; i < n; i += 1) { const y = y0 + (i + 0.5) * (h / n); const f = i % 2 ? 1 : -1; for (const q of [-1, 1]) { p.box(0.016, run, 0.016, { at: [x, y, z + q * s], rot: [0, 0, f * tilt], color: 0xb4bac0, mat: "brushed", bevel: 0 }); p.box(0.016, run, 0.016, { at: [x + q * s, y, z], rot: [f * tilt, 0, 0], color: 0xb4bac0, mat: "brushed", bevel: 0 }); } }
}
/** Round stage lamp pointing along +Z: grey can, lens that burns after dark. */
function stageLamp(p, at, r = 0.13, rot = [0.35, 0, 0]) {
  p.group({ at, rot }, () => { p.lathe([[0.001, -0.2], [r * 0.6, -0.18], [r, 0.02], [r * 1.08, 0.04], [r * 0.9, 0.05], [r * 0.86, 0.0]], { rot: [HALF, 0, 0], color: 0x3a3c40, mat: "satin", seg: 14 }); p.disc(r * 0.9, { at: [0, 0, 0.012], rot: [0, 0, 0], color: 0xffe2b0, mat: "window", boost: 1.7, seg: 14 }); });
}
/** Lighting tower of the beach stage: a lattice with a crossbar of lamps (`kind` "truss"), or a pole with round lamps one above the other ("pole"). */
defineProp("beachLights", (p, { h = 5, kind = "truss", n = 5 }) => {
  p.grounding = 0.1;
  if (kind === "truss") {
    lattice(p, 0, 0, h); p.box(0.7, 0.05, 0.7, { at: [0, 0.03, 0], color: 0x5a5c60, mat: "satin", bevel: 0 }); p.box(1.1, 0.06, 0.06, { at: [0, h - 0.12, 0.1], color: 0x8a9096, mat: "brushed", bevel: 0 });
    for (const x of [-0.42, 0, 0.42]) stageLamp(p, [x, h - 0.05, 0.22]);
  } else {
    p.post(0.045, h, { color: 0x4a4540, mat: "satin", seg: 8 }); p.cyl(0.26, 0.3, 0.08, { at: [0, 0.04, 0], color: 0x3a3632, mat: "satin", seg: 16 });
    for (let i = 0; i < n; i += 1) stageLamp(p, [(i % 2 ? 1 : -1) * 0.05, h - 0.1 - i * 0.33, 0.1], 0.13, [0.2, (i % 2 ? 1 : -1) * 0.18, 0]);
    p.light({ at: [0, 3, 1.4], color: 0xffd2a0, intensity: 11, distance: 10, halo: 0 });
  }
  p.halo({ at: [0, h - (kind === "truss" ? 0.05 : n * 0.16), 0.3], color: 0xffd9a0, size: kind === "truss" ? 1.8 : 2.2, alpha: 0.42, night: true });
});

/** The concert stage on the wave wall: a deep blue canopy on aluminium legs over a dark stage, the resort's name in plain letters. */
defineProp("beachStage", (p, { w = 6.4, d = 2.6 }) => {
  p.grounding = 0.2;
  p.block(w, 0.34, d, { color: ASHLAR_DARK, grad: ASHLAR, mat: "matte", bevel: 0.02, seg: 1 }); p.box(w - 0.1, 0.04, d - 0.1, { at: [0, 0.36, 0], color: 0x2a2624, mat: "satin", bevel: 0 });
  for (let i = 0; i < 2; i += 1) p.block(1.2, 0.17 - i * 0.0, 0.24, { at: [-w / 2 + 0.9, 0, d / 2 + 0.34 - i * 0.22], color: ASHLAR, mat: "matte", bevel: 0.01, seg: 1 });
  const eave = 2.3; const rise = 0.66; const over = 0.35; const W = w + over * 2; const D = d + over * 2;
  p.mirror((s) => { for (const z of [-d / 2 + 0.12, d / 2 - 0.12]) lattice(p, s * (w / 2 - 0.12), z, eave - 0.3, 0.08, 0.36); });
  // One skin over four slopes, a little slack between the ribs; the same again inside out for the shade under it.
  const roof = (flip) => {
    const geo = new PlaneGeometry(W, D, 28, 10); const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i += 1) { const x = pos.getX(i); const z = -pos.getY(i); const up = Math.min(1, (W / 2 - Math.abs(x)) / 1.5, (D / 2 - Math.abs(z)) / (D / 2)); pos.setXYZ(i, x, eave + rise * up - 0.05 * Math.sin(up * Math.PI) - (flip ? 0.03 : 0), z); }
    geo.computeVertexNormals(); if (!flip) return geo;
    const out = geo.toNonIndexed(); const a = out.attributes.position.array;
    for (let i = 0; i < a.length; i += 9) for (let q = 0; q < 3; q += 1) [a[i + 3 + q], a[i + 6 + q]] = [a[i + 6 + q], a[i + 3 + q]];
    out.computeVertexNormals(); return out;
  };
  p.add(roof(false), { color: AWNING, mat: "fabric" }); p.add(roof(true), { color: 0x0c1650, mat: "fabric" });
  for (const [x, z, l, r] of [[0, D / 2, W, 0], [0, -D / 2, W, 0], [W / 2, 0, D, HALF], [-W / 2, 0, D, HALF]]) p.box(l, 0.26, 0.025, { at: [x, eave - 0.12, z], rot: [0, r, 0], color: 0x112480, mat: "fabric", bevel: 0 });
  const slope = Math.atan2(rise, D / 2);
  p.picture(3.1, 0.62, { key: "beach-stage", at: [0, eave + rise * 0.5 + 0.0, D / 4 + 0.03], rot: [slope - HALF, 0, 0], res: 512, lit: true, transparent: true, draw: (ctx, cw, ch) => letter(ctx, cw, ch, ["MANDALAY BAY"], { font: FONT_UI, weight: 700, color: "#f6f8ff", size: 0.62 }) });
  p.picture(2.6, 0.2, { key: "beach-stage-edge", at: [0, eave - 0.12, D / 2 + 0.016], res: 512, lit: true, transparent: true, draw: (ctx, cw, ch) => letter(ctx, cw, ch, ["LIVE ON THE SAND"], { font: FONT_UI, weight: 600, color: "#dfe6ff", size: 0.7 }) });
  // Black drapes, risers under white covers, a drum kit, wedges and a stack of speakers either side.
  p.block(w - 0.4, eave - 0.36, 0.06, { at: [0, 0.36, -d / 2 + 0.1], color: 0x14141a, mat: "fabric", bevel: 0 });
  for (let i = 0; i < 16; i += 1) p.cyl(0.05, 0.05, eave - 0.4, { at: [-w / 2 + 0.36 + i * ((w - 0.72) / 15), 0.36 + (eave - 0.4) / 2, -d / 2 + 0.14], color: 0x1b1b24, mat: "fabric", seg: 6 });
  p.block(1.7, 0.3, 1.1, { at: [0, 0.36, -0.55], color: 0x24242a, mat: "satin", bevel: 0.02, seg: 1 });
  p.group({ at: [0, 0.66, -0.55] }, () => { p.cyl(0.27, 0.27, 0.36, { at: [0, 0.29, 0.1], rot: [HALF, 0, 0], color: 0xa8182a, mat: "gloss", seg: 18 }); p.disc(0.25, { at: [0, 0.29, 0.285], rot: [0, 0, 0], color: 0xf4f0e6, seg: 18 }); p.mirror((s) => { p.cyl(0.15, 0.15, 0.2, { at: [s * 0.2, 0.62, 0.02], color: 0xa8182a, mat: "gloss", seg: 14 }); p.post(0.012, 0.86, { at: [s * 0.55, 0, 0.05], color: PAL.chrome, mat: "metal", seg: 5 }); p.cyl(0.22, 0.22, 0.012, { at: [s * 0.55, 0.88, 0.05], rot: [0.2, 0, s * 0.12], color: 0xd8b050, mat: "metal", seg: 16 }); }); });
  p.mirror((s) => { for (let i = 0; i < 2; i += 1) p.block(0.56, 0.6, 0.46, { at: [s * (w / 2 - 0.62), 0.36 + i * 0.61, 0.5], color: 0x1a1a1f, mat: "satin", bevel: 0.02, seg: 1 }); p.box(0.5, 0.2, 0.3, { at: [s * 1.1, 0.47, 0.86], rot: [-0.45, 0, 0], color: 0x1f1f25, mat: "satin", bevel: 0.02, seg: 1 }); });
  for (const x of [-0.55, 0.62]) { p.post(0.011, 1.05, { at: [x, 0.36, 0.55], color: PAL.chrome, mat: "metal", seg: 5 }); p.tube([[x, 1.38, 0.55], [x, 1.46, 0.74]], 0.011, { color: PAL.chrome, steps: 2, seg: 5 }); p.sphere(0.04, { at: [x, 1.47, 0.78], color: 0x2a2a30, seg: 8 }); }
  for (let i = 0; i < 5; i += 1) { const x = -1.9 + i * 0.95; stageLamp(p, [x, eave - 0.18, d / 2 - 0.4], 0.09, [0.9, Math.PI, 0]); p.halo({ at: [x, eave - 0.3, d / 2 - 0.4], color: [0x6a8cff, 0xffb070, 0xff6a7a][i % 3], size: 0.9, alpha: 0.4, night: true }); }
  p.light({ at: [0, 1.7, d / 2 + 0.7], color: 0x7a92ff, intensity: 6, distance: 6, halo: 0 });
});

/** White resort lounger with a beige mesh bed, feet toward +Z. `up` is how far the back stands: 0 flat, 1 to sit. `towel` "roll" or "spread". */
function meshLounger(p, { up = 0, towel = null } = {}) {
  const lift = up * 0.92; const y = 0.33; const joint = -0.2;
  p.mirror((s) => {
    p.box(0.05, 0.075, 1.24, { at: [s * 0.32, y, joint + 0.62], color: WHITE, mat: "satin", bevel: 0.014, seg: 1 });
    p.box(0.055, y + 0.02, 0.07, { at: [s * 0.32, y / 2, 0.8], rot: [0.3, 0, 0], color: WHITE, mat: "satin", bevel: 0 }); p.box(0.055, y + 0.04, 0.07, { at: [s * 0.32, y / 2, -0.42], rot: [-0.34, 0, 0], color: WHITE, mat: "satin", bevel: 0 });
    p.box(0.05, 0.06, 0.5, { at: [s * 0.32, y - 0.06, joint - 0.18], color: WHITE, mat: "satin", bevel: 0 });
  });
  p.box(0.62, 0.05, 0.05, { at: [0, y, joint + 1.23], color: WHITE, mat: "satin", bevel: 0 });
  p.box(0.6, 0.02, 1.2, { at: [0, y + 0.035, joint + 0.62], color: MESH, mat: "matte", bevel: 0 }); p.box(0.6, 0.006, 0.03, { at: [0, y + 0.048, joint + 0.05], color: 0xe9e2d2, bevel: 0 });
  p.group({ at: [0, y, joint], rot: [lift, 0, 0] }, () => {
    p.mirror((s) => p.box(0.05, 0.07, 0.76, { at: [s * 0.32, 0, -0.38], color: WHITE, mat: "satin", bevel: 0.014, seg: 1 }));
    p.box(0.68, 0.06, 0.05, { at: [0, 0, -0.76], color: WHITE, mat: "satin", bevel: 0 }); p.box(0.6, 0.02, 0.74, { at: [0, 0.035, -0.38], color: MESH, mat: "matte", bevel: 0 }); p.box(0.6, 0.02, 0.74, { at: [0, -0.01, -0.38], color: 0xa89876, mat: "matte", bevel: 0 });
    if (towel === "spread") p.box(0.5, 0.03, 0.66, { at: [0, 0.055, -0.36], color: WHITE, mat: "fabric", bevel: 0.012, seg: 1 });
    if (towel === "roll") p.cyl(0.075, 0.075, 0.44, { at: [0, 0.12, -0.6], rot: [0, 0, HALF], color: WHITE, mat: "fabric", seg: 10 });
  });
  if (towel === "spread") { p.box(0.5, 0.03, 0.98, { at: [0, y + 0.055, joint + 0.52], color: WHITE, mat: "fabric", bevel: 0.012, seg: 1 }); p.box(0.502, 0.032, 0.05, { at: [0, y + 0.055, joint + 0.86], color: 0x8fb0d8, mat: "fabric", bevel: 0 }); }
}
/** A long row of them side by side along X. `up` lists how each back stands, over and over; `towels` who has already been claimed. */
defineProp("beachLoungers", (p, { n = 6, gap = 1.1, up = [0], towels = {} }) => {
  for (let i = 0; i < n; i += 1) p.group({ at: [(i - (n - 1) / 2) * gap, 0, (p.rand() - 0.5) * 0.12], rot: [0, (p.rand() - 0.5) * 0.09, 0] }, () => meshLounger(p, { up: up[i % up.length], towel: towels[i] ?? null }));
});
/** The same, stacked for the night. */
defineProp("loungerStack", (p, { n = 9 }) => { for (let i = 0; i < n; i += 1) p.group({ at: [0, i * 0.115, (i % 2) * 0.02] }, () => { p.mirror((s) => p.box(0.05, 0.06, 1.94, { at: [s * 0.32, 0.31, 0], color: WHITE, mat: "satin", bevel: 0 })); p.box(0.6, 0.02, 1.9, { at: [0, 0.33, 0], color: MESH, mat: "matte", bevel: 0 }); if (!i) for (const z of [-0.6, 0.7]) p.box(0.68, 0.3, 0.06, { at: [0, 0.15, z], color: WHITE, mat: "satin", bevel: 0 }); }); });

/** Red padded seats at the water's edge, facing +Z, white towels over their backs. */
defineProp("redChairs", (p, { n = 2, gap = 1.05, towels = [1, 1, 0] }) => {
  for (let i = 0; i < n; i += 1) p.group({ at: [(i - (n - 1) / 2) * gap, 0, 0], rot: [0, (p.rand() - 0.5) * 0.14, 0] }, () => {
    p.mirror((s) => { p.box(0.045, 0.05, 1.2, { at: [s * 0.36, 0.24, 0.1], color: 0x2a2024, mat: "satin", bevel: 0 }); for (const z of [-0.42, 0.62]) p.post(0.024, 0.24, { at: [s * 0.36, 0, z], color: 0x2a2024, mat: "satin", seg: 6 }); p.box(0.05, 0.045, 0.52, { at: [s * 0.39, 0.52, -0.1], color: 0x2a2024, mat: "satin", bevel: 0.01, seg: 1 }); p.box(0.04, 0.3, 0.04, { at: [s * 0.39, 0.38, 0.14], color: 0x2a2024, bevel: 0 }); });
    p.box(0.68, 0.13, 0.66, { at: [0, 0.32, 0.02], color: RED, mat: "fabric", bevel: 0.05, seg: 2 }); p.box(0.66, 0.11, 0.5, { at: [0, 0.3, 0.58], color: RED, mat: "fabric", bevel: 0.045, seg: 2 });
    p.group({ at: [0, 0.34, -0.32], rot: [-0.42, 0, 0] }, () => {
      p.box(0.7, 0.76, 0.13, { at: [0, 0.36, 0], color: RED, grad: 0xb81826, mat: "fabric", bevel: 0.055, seg: 2 }); p.box(0.62, 0.7, 0.03, { at: [0, 0.35, -0.085], color: RED_DARK, mat: "fabric", bevel: 0 });
      if (towels[i % towels.length]) { p.box(0.4, 0.05, 0.2, { at: [0, 0.75, 0], color: WHITE, mat: "fabric", bevel: 0.02, seg: 1 }); p.box(0.4, 0.4, 0.028, { at: [0, 0.56, -0.115], color: WHITE, mat: "fabric", bevel: 0.01, seg: 1 }); p.box(0.4, 0.26, 0.028, { at: [0, 0.64, 0.085], color: WHITE, mat: "fabric", bevel: 0.01, seg: 1 }); }
    });
  });
});

/** Posts with a slack cord, `n` of them `gap` apart along X: this far and the seats cost extra. */
defineProp("beachRope", (p, { n = 5, gap = 1.6 }) => {
  for (let i = 0; i < n; i += 1) { const x = (i - (n - 1) / 2) * gap; p.post(0.035, 0.78, { at: [x, 0, 0], color: 0xe4d9bc, mat: "satin", seg: 8 }); p.sphere(0.048, { at: [x, 0.8, 0], color: 0xe4d9bc, mat: "satin", seg: 8 }); if (i < n - 1) p.tube([[x, 0.7, 0], [x + gap / 2, 0.46, 0], [x + gap, 0.7, 0]], 0.02, { color: 0xcdb98a, mat: "fabric", steps: 10, seg: 6 }); }
});

/** The beach's parasol, all red. Shut, the cloth hangs in folds under a strap. */
defineProp("redParasol", (p, { open = true, r = 1.25, y = 2.05, white = false }) => {
  p.cyl(0.19, 0.23, 0.09, { at: [0, 0.045, 0], color: 0xd9d2c2, mat: "matte", seg: 16 });
  if (open) {
    p.post(0.028, y + 0.36, { color: 0xdedad0, mat: "satin", seg: 8 }); const tone = (i) => (white && i % 2 ? WHITE : RED);
    for (let i = 0; i < 8; i += 1) {
      const skin = (pts, color) => p.add(new LatheGeometry(pts.map(([a, b]) => new Vector2(a, b)), 1, (i * TAU) / 8, TAU / 8), { at: [0, y, 0], color, mat: "fabric" });
      skin([[r, 0], [r * 0.5, 0.25], [0.001, 0.44]], tone(i)); skin([[0.001, 0.42], [r * 0.5, 0.23], [r * 0.99, -0.02]], white && i % 2 ? 0xcfc6b8 : RED_DARK); skin([[r * 0.985, -0.17], [r, 0]], tone(i));
    }
    p.sphere(0.045, { at: [0, y + 0.47, 0], color: 0xdedad0, mat: "satin", seg: 8 });
    p.radial(8, r * 0.48, () => p.box(0.014, 0.014, r * 0.95, { at: [0, y + 0.2, 0], rot: [0.32, 0, 0], color: 0xb8b2a4, bevel: 0 }), { start: TAU / 16 });
    return;
  }
  p.post(0.026, y + 0.5, { color: 0xdedad0, mat: "satin", seg: 8 });
  const geo = new LatheGeometry([[0.055, 0.86], [0.17, 0.95], [0.185, 1.18], [0.12, 1.42], [0.155, 1.6], [0.16, 1.95], [0.1, 2.3], [0.03, 2.42]].map(([a, b]) => new Vector2(a, b)), 24); const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) { const a = Math.atan2(pos.getX(i), pos.getZ(i)); const k = 1 + 0.2 * Math.cos(a * 8) * (pos.getY(i) < 2.3 ? 1 : 0.2); pos.setX(i, pos.getX(i) * k); pos.setZ(i, pos.getZ(i) * k); }
  geo.computeVertexNormals(); p.add(geo, { color: RED_DARK, grad: 0xb0121f, mat: "fabric" });
  p.torus(0.128, 0.018, { at: [0, 1.42, 0], rot: [HALF, 0, 0], color: 0x74101c, mat: "fabric", seg: 14, tubeSeg: 5 });
});

/** Half a wicker egg with a red cushion in it, open toward +Z. */
defineProp("wickerPod", (p, { c = RED }) => p.group({ scale: 0.88 }, () => {
  p.lathe([[0.001, 0], [0.86, 0], [0.92, 0.08], [0.9, 0.34], [0.001, 0.36]], { color: 0x3a2c24, mat: "satin", seg: 26 }); p.lathe([[0.001, 0.5], [0.76, 0.49], [0.84, 0.42], [0.84, 0.34]], { color: c, mat: "fabric", seg: 26 });
  for (let i = 0; i <= 9; i += 1) p.torus(0.9, 0.03, { at: [0, 0.34, 0], rot: [-0.1 - i * 0.155, 0, 0], arc: Math.PI, color: 0x5c4636, mat: "satin", seg: 20, tubeSeg: 5 });
  p.sphere(0.88, { at: [0, 0.34, -0.01], rot: [-0.1, 0, 0], scale: [1, 1, 1], from: 0, to: HALF, color: 0x30241e, mat: "matte", seg: 20 });
  for (const [x, col] of [[-0.42, WHITE], [0.4, WHITE]]) pillow(p, [x, 0.66, -0.36], col, { s: 0.34 });
}));

/** Cream board on a post: where the other pools are. An arrow of -1 points left, 1 right. */
defineProp("poolSignpost", (p, { rows = [["MOOREA BEACH CLUB", -1], ["WEST / EAST\nLAGOON POOLS", 1], ["BEACHSIDE BALLROOM", -1], ["LAZY RIVER", 1], ["BIKINI BAR", 1], ["WET DECK", 1]], w = 1.35, h = 1.5 }) => {
  p.block(0.1, 1.0, 0.07, { at: [0, 0, -0.04], color: 0xd9cba0, mat: "satin", bevel: 0 }); p.block(0.115, 0.34, 0.085, { at: [0, 0, -0.04], color: 0x1c1a1a, mat: "satin", bevel: 0 });
  p.box(w * 0.94, 0.06, 0.07, { at: [0, 0.9, -0.03], color: 0x1c1a1a, mat: "satin", bevel: 0 }); p.box(w, h, 0.05, { at: [0, 0.94 + h / 2, 0], color: 0xd4c6a4, mat: "satin", bevel: 0.012, seg: 1 });
  p.picture(w - 0.02, h - 0.02, { key: "pool-signpost", at: [0, 0.94 + h / 2, 0.028], res: 512, lit: true, draw: (ctx, cw, ch) => {
    ctx.fillStyle = "#ded2b2"; ctx.fillRect(0, 0, cw, ch); const total = rows.reduce((a, [t]) => a + (t.includes("\n") ? 1.55 : 1), 0); let y = 0;
    for (const [text, way] of rows) {
      const lines = text.split("\n"); const rh = (ch / total) * (lines.length > 1 ? 1.55 : 1);
      ctx.fillStyle = "rgba(96,78,44,0.42)"; ctx.fillRect(0, y + rh - 2, cw, 3); ctx.fillStyle = "rgba(255,250,232,0.55)"; ctx.fillRect(0, y + rh + 1, cw, 2);
      ctx.fillStyle = "#23201e"; ctx.textBaseline = "middle"; ctx.textAlign = "left"; ctx.font = `600 ${(ch / total) * 0.5}px ${FONT_UI}`;
      lines.forEach((l, i) => ctx.fillText(l, cw * 0.15 + (i === 0 && lines.length > 1 ? cw * 0.1 : 0), y + rh * ((i + 0.5) / lines.length), cw * 0.82));
      const s = ch * 0.026; const ax = cw * 0.075; const ay = y + rh / 2; ctx.beginPath(); ctx.moveTo(ax + way * s, ay); ctx.lineTo(ax - way * s * 0.7, ay - s); ctx.lineTo(ax - way * s * 0.7, ay + s); ctx.fill();
      y += rh;
    }
  } });
});

/** Cream notice on two legs, black print. */
defineProp("poolNotice", (p, { title = "WAVE POOL RULES", lines = ["No running"], w = 1.05, h = 0.95 }) => {
  p.mirror((s) => p.block(0.06, 0.75 + h, 0.05, { at: [s * (w / 2 - 0.08), 0, -0.05], color: 0x3a3430, mat: "satin", bevel: 0 }));
  p.box(w + 0.06, h + 0.06, 0.05, { at: [0, 0.7 + h / 2, 0], color: 0x3a3430, mat: "satin", bevel: 0.01, seg: 1 });
  p.picture(w, h, { key: `notice-${title}-${lines.join("|")}`, at: [0, 0.7 + h / 2, 0.028], res: 384, lit: true, draw: (ctx, cw, ch) => {
    ctx.fillStyle = "#e8dfc6"; ctx.fillRect(0, 0, cw, ch); ctx.strokeStyle = "#7a6c50"; ctx.lineWidth = 4; ctx.strokeRect(8, 8, cw - 16, ch - 16); ctx.fillStyle = "#26221f"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = `800 ${ch * 0.13}px ${FONT_UI}`; ctx.fillText(title, cw / 2, ch * 0.16, cw * 0.86); ctx.fillRect(cw * 0.12, ch * 0.25, cw * 0.76, 3); ctx.font = `600 ${ch * 0.092}px ${FONT_UI}`; lines.forEach((l, i) => ctx.fillText(l, cw / 2, ch * (0.36 + i * (0.56 / Math.max(4, lines.length))), cw * 0.86));
  } });
});

/** Outline of a wall `w` by `h` with a round-headed opening `o` wide that springs at `s`. */
function archway(w, h, o, s) {
  const arc = Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (1 - i / 12); return [(Math.cos(a) * o) / 2, s + (Math.sin(a) * o) / 2]; });
  return [[-w / 2, 0], [-o / 2, 0], ...arc, [o / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]];
}

/** Stepped roof of the little temple with its lantern and ball, `w` square, standing on the origin. */
function templeRoof(p, w, c = 0xb39a78, top = 0xe0cba6) {
  const stone = { color: c, grad: top, mat: "matte", bevel: 0.015, seg: 1 };
  p.block(w + 0.24, 0.14, w + 0.24, stone); p.block(w + 0.04, 0.12, w + 0.04, { ...stone, at: [0, 0.14, 0] });
  for (let i = 0; i < 6; i += 1) p.block(w * (0.98 - i * 0.12), 0.13, w * (0.98 - i * 0.12), { ...stone, at: [0, 0.26 + i * 0.13, 0] });
  const y = 1.04; p.block(w * 0.34, 0.1, w * 0.34, { ...stone, at: [0, y, 0] });
  p.mirror((s) => { for (const z of [-1, 1]) p.block(w * 0.07, 0.3, w * 0.07, { ...stone, at: [s * w * 0.11, y + 0.1, z * w * 0.11] }); }); p.block(w * 0.13, 0.28, w * 0.13, { at: [0, y + 0.1, 0], color: 0x3a2e24, mat: "matte", bevel: 0 });
  p.block(w * 0.32, 0.07, w * 0.32, { ...stone, at: [0, y + 0.4, 0] }); p.sphere(w * 0.13, { at: [0, y + 0.47, 0], to: HALF, ...stone, seg: 14 }); p.sphere(w * 0.045, { at: [0, y + 0.47 + w * 0.15, 0], ...stone, seg: 10 });
}

/** A carved gable for the top of a garden wall: steps up to a point, a wheel in the middle. */
defineProp("wallGable", (p, { w = 2.2, h = 0.85 }) => {
  const s = w / 2; p.extrude([[-s, 0], [s, 0], [s, h * 0.3], [s * 0.74, h * 0.36], [s * 0.7, h * 0.54], [s * 0.42, h * 0.62], [s * 0.36, h * 0.8], [0, h], [-s * 0.36, h * 0.8], [-s * 0.42, h * 0.62], [-s * 0.7, h * 0.54], [-s * 0.74, h * 0.36], [-s, h * 0.3]], 0.26, { color: 0xa8a08c, grad: 0xd8d0ba, mat: "matte", bevel: 0.03 });
  for (const z of [-1, 1]) { p.torus(h * 0.24, 0.035, { at: [0, h * 0.42, z * 0.16], color: 0xc9c0aa, mat: "matte", seg: 18, tubeSeg: 5 }); p.sphere(h * 0.1, { at: [0, h * 0.42, z * 0.15], scale: [1, 1, 0.5], color: 0xc9c0aa, mat: "matte", seg: 10 }); p.mirror((q) => p.box(w * 0.16, h * 0.2, 0.04, { at: [q * w * 0.33, h * 0.18, z * 0.155], color: 0x8f8874, mat: "matte", bevel: 0 })); }
});

/** Sand that wind and feet have carried over the edge of a path, `l` along X; it fades into the beach on the north side. */
defineProp("sandDrift", (p, { l = 6, d = 1, k = 0 }) => {
  p.grounding = 0; p.shadow = false;
  p.picture(l, d, { key: `sand-drift-${l}-${k}`, at: [0, 0.02, 0], rot: [-HALF, 0, 0], res: Math.min(1024, Math.round(l * 110)), lit: true, transparent: true, finish: { roughness: 1 }, draw: (ctx, cw, ch) => {
    const u = cw / l;
    for (let pass = 0; pass < 2; pass += 1) for (let x = 0; x < cw; x += 2) {
      const n = fbm(x / u * 0.9 + 3, k * 7 + 2, { octaves: 4, seed: 7 + k }); const m = fbm(x / u * 0.9 + 3, k * 7 + 12, { octaves: 4, seed: 19 + k }); const end = Math.min(1, Math.min(x, cw - x) / (u * 0.6)); const a = ch * (0.5 - (0.06 + n * 0.55) * end * (pass ? 0.8 : 1)); const b = ch * (0.5 + (0.06 + m * 0.55) * end * (pass ? 0.8 : 1));
      if (!pass) { ctx.fillStyle = "rgba(168,152,122,0.4)"; ctx.fillRect(x, ch / 2, 2, Math.max(0, b - ch / 2)); continue; }
      // The same dents and heel marks as the sand it came from.
      for (let y = a; y < b; y += 3) { const n = fbm((x / u) * 3.4 + 5, (y / u) * 3.4 + k, { octaves: 3, seed: 23 }) - fbm((x / u) * 3.4 + 5.2, (y / u) * 3.4 + k - 0.2, { octaves: 3, seed: 23 }); const s = Math.max(-1, Math.min(1, n * 3.6)); ctx.fillStyle = `rgba(${Math.round(192 + s * 30)},${Math.round(178 + s * 30)},${Math.round(150 + s * 28)},${Math.min(1, (y - a) / (ch * 0.22), (b - y) / 7).toFixed(2)})`; ctx.fillRect(x, y, 2, 3); }
    }
    for (let i = 0; i < l * 160; i += 1) { ctx.fillStyle = hash2(i, 3) > 0.5 ? "rgba(222,210,182,0.5)" : "rgba(150,134,106,0.45)"; ctx.fillRect(hash2(i, 1) * cw, ch * (0.5 + (hash2(i, 2) ** 2) * 0.42), 2, 2); }
  } });
});

/** Shingled hip roof, `w` by `d`, eaves at `y`: grey courses with ragged lower edges over a boarded soffit. */
function shingles(p, { w, d, h = 0.7, y = 2.3, c = 0x6f6a66 }) {
  const rows = 6; const tones = [c, 0x7f7a75, 0x625e5b, 0x8a857e];
  p.box(w - 0.1, 0.05, d - 0.1, { at: [0, y - 0.02, 0], color: 0xd8ccb2, mat: "matte", bevel: 0 });
  for (let r = 0; r < rows; r += 1) {
    const k = r / rows; const inset = k * (d / 2 - 0.12); const y0 = y + k * h; const step = (d / 2 - 0.12) / rows; const tilt = Math.atan2(h / rows, step); const len = Math.hypot(h / rows, step) * 1.25;
    for (let side = 0; side < 4; side += 1) {
      const span = (side % 2 ? d : w) - inset * 2; const out = (side % 2 ? w : d) / 2 - inset; const n = Math.max(2, Math.round(span / 0.34));
      p.group({ rot: [0, side * HALF, 0] }, () => { for (let i = 0; i < n; i += 1) p.box(span / n - 0.012, 0.035, len * (0.96 + p.rand() * 0.1), { at: [((i + 0.5) / n - 0.5) * span, y0 + h / rows / 2 + 0.02, out - step / 2 + 0.02], rot: [tilt, 0, 0], color: tones[Math.floor(p.rand() * 4)], mat: "matte", bevel: 0 }); });
    }
  }
  p.box(Math.max(0.3, w - d + 0.3), 0.1, 0.28, { at: [0, y + h + 0.03, 0], color: 0x5c5855, mat: "matte", bevel: 0.03, seg: 1 });
}

/** Low cream pavilion under grey shingles: towels on the shelves, clerk behind the counter to the north. */
defineProp("beachKiosk", (p, { w = 3, sign = "TOWELS" }) => {
  const wall = { color: 0xd9cdb2, grad: 0xefe6d0, mat: "matte", bevel: 0.015, seg: 1 };
  p.mirror((s) => { p.block(0.2, 2.3, 0.2, { ...wall, at: [s * (w / 2 - 0.1), 0, 0.56] }); p.block(0.12, 2.3, 1.5, { ...wall, at: [s * (w / 2 - 0.06), 0, -0.2] }); });
  p.block(w, 0.92, 0.42, { ...wall, at: [0, 0, 0.45] }); p.box(w - 0.3, 0.56, 0.02, { at: [0, 0.46, 0.67], color: 0xc9bc9e, mat: "matte", bevel: 0 }); p.box(w + 0.1, 0.07, 0.6, { at: [0, 0.95, 0.47], color: 0xf2ecdf, mat: "gloss", bevel: 0.02, seg: 1 });
  p.block(w - 0.1, 2.3, 0.1, { ...wall, at: [0, 0, -0.95] });
  for (let r = 0; r < 4; r += 1) { p.box(w - 0.3, 0.035, 0.4, { at: [0, 0.52 + r * 0.42, -0.72], color: 0xb9ab8c, mat: "matte", bevel: 0 }); for (let i = 0; i < w * 4.4; i += 1) p.cyl(0.1, 0.1, 0.34, { at: [-w / 2 + 0.3 + i * 0.22, 0.64 + r * 0.42, -0.7], rot: [HALF, 0, 0], color: (i * 7 + r * 3) % 11 ? WHITE : 0xc9d6e8, mat: "fabric", seg: 9 }); }
  for (let k = 0; k < 2; k += 1) for (let i = 0; i < 6 - k * 2; i += 1) p.box(0.42, 0.07, 0.3, { at: [-w / 2 + 0.5 + k * 0.5, 1.02 + i * 0.07, 0.45], color: WHITE, mat: "fabric", bevel: 0.03, seg: 1 });
  shingles(p, { w: w + 0.9, d: 2.5, h: 0.72, y: 2.3 });
  p.box(w * 0.62, 0.34, 0.05, { at: [0, 2.06, 0.68], color: 0xe8dfc6, mat: "satin", bevel: 0.01, seg: 1 });
  p.picture(w * 0.6, 0.3, { key: `kiosk-${sign}`, at: [0, 2.06, 0.712], res: 320, lit: true, transparent: true, draw: (ctx, cw, ch) => letter(ctx, cw, ch, [sign], { font: FONT_UI, weight: 700, color: "#26221f", size: 0.72 }) });
  p.mirror((s) => { p.sphere(0.06, { at: [s * (w / 2 - 0.35), 2.16, 0.6], color: 0xffd9a0, mat: "window", boost: 1.7, seg: 8 }); p.halo({ at: [s * (w / 2 - 0.35), 2.1, 0.75], color: 0xffc070, size: 1.3, alpha: 0.4, night: true }); });
});

/** Changing cabins in a row, `n` of them 1.5 apart, doors toward +Z: cream boards, red doors, grey shingles. */
defineProp("beachCabins", (p, { n = 4 }) => {
  for (let i = 0; i < n; i += 1) p.group({ at: [(i - (n - 1) / 2) * 1.5, 0, 0] }, () => {
    p.block(1.46, 0.12, 1.5, { color: 0xb8ae9a, mat: "matte", bevel: 0.01, seg: 1 }); p.block(1.36, 2.0, 1.16, { at: [0, 0.12, -0.08], color: 0xd9cdb2, grad: 0xf0e8d4, mat: "matte", bevel: 0.02, seg: 1 });
    p.box(0.74, 1.6, 0.05, { at: [0, 0.94, 0.51], color: 0xf0e8d4, mat: "satin", bevel: 0.01, seg: 1 }); p.box(0.62, 1.5, 0.04, { at: [0, 0.92, 0.54], color: i % 2 ? RED_DARK : 0xa8182a, mat: "satin", bevel: 0.01, seg: 1 }); for (let k = 0; k < 9; k += 1) p.box(0.46, 0.03, 0.02, { at: [0, 1.0 + k * 0.065, 0.565], rot: [0.5, 0, 0], color: 0xc42a3a, mat: "satin", bevel: 0 });
    p.sphere(0.028, { at: [0.24, 0.86, 0.58], color: PAL.chrome, mat: "metal", seg: 8 }); p.sphere(0.07, { at: [0.52, 1.72, 0.56], color: 0xffd9a0, mat: "window", boost: 1.7, seg: 8 });
    if (i % 2) p.box(0.32, 0.5, 0.04, { at: [-0.52, 1.1, 0.53], color: WHITE, mat: "fabric", bevel: 0.015, seg: 1 });
  });
  shingles(p, { w: n * 1.5 + 0.25, d: 1.9, h: 0.6, y: 2.14 });
});

/** The guard's high white chair under a red and white umbrella, ring and rescue float on its side. */
defineProp("guardChair", (p) => {
  const w = { color: WHITE, mat: "satin", bevel: 0.012, seg: 1 };
  p.mirror((s) => {
    p.tube([[s * 0.72, 0, 0.72], [s * 0.42, 1.5, 0.34]], 0.05, { color: WHITE, mat: "satin", steps: 2, seg: 7 }); p.tube([[s * 0.72, 0, -0.72], [s * 0.42, 1.5, -0.34]], 0.05, { color: WHITE, mat: "satin", steps: 2, seg: 7 });
    for (const y of [0.45, 0.95]) p.box(0.05, 0.06, 1.3 - y * 0.44, { ...w, at: [s * (0.72 - y * 0.2), y, 0] }); p.box(0.06, 0.05, 0.66, { ...w, at: [s * 0.4, 1.83, 0.02] }); p.box(0.05, 0.34, 0.05, { ...w, at: [s * 0.4, 1.66, 0.3] });
  });
  for (let i = 0; i < 5; i += 1) p.box(1.16 - i * 0.12, 0.05, 0.1, { ...w, at: [0, 0.26 + i * 0.26, 0.68 - i * 0.068] });
  p.box(0.92, 0.07, 0.84, { ...w, at: [0, 1.52, 0] }); p.box(0.7, 0.1, 0.62, { at: [0, 1.6, 0.02], color: RED, mat: "fabric", bevel: 0.04, seg: 2 });
  p.group({ at: [0, 1.6, -0.32], rot: [-0.16, 0, 0] }, () => { for (let i = 0; i < 4; i += 1) p.box(0.17, 0.86, 0.045, { ...w, at: [(i - 1.5) * 0.2, 0.42, 0] }); p.box(0.84, 0.1, 0.05, { ...w, at: [0, 0.82, 0.01] }); });
  p.post(0.026, 1.9, { at: [-0.5, 1.4, -0.4], color: PAL.chrome, mat: "metal", seg: 7 });
  for (let i = 0; i < 8; i += 1) { const skin = (pts, color) => p.add(new LatheGeometry(pts.map(([a, b]) => new Vector2(a, b)), 2, (i * TAU) / 8, TAU / 8), { at: [-0.3, 3.1, -0.2], rot: [0.1, 0, -0.1], color, mat: "fabric" }); skin([[1.15, 0], [0.6, 0.25], [0.001, 0.4]], i % 2 ? WHITE : RED); skin([[0.001, 0.38], [0.6, 0.23], [1.14, -0.02]], i % 2 ? 0xcfc6b8 : RED_DARK); skin([[1.13, -0.15], [1.15, 0]], i % 2 ? WHITE : RED); }
  p.group({ at: [0.62, 0.86, 0.3], rot: [0, HALF, 0] }, () => { p.torus(0.2, 0.055, { color: WHITE, mat: "satin", seg: 20 }); for (let i = 0; i < 4; i += 1) p.torus(0.2, 0.059, { rot: [0, 0, i * HALF], arc: 0.5, color: RED, mat: "satin", seg: 6 }); });
  p.box(0.15, 0.74, 0.09, { at: [-0.68, 0.75, 0.2], rot: [0, 0, -0.18], color: RED, mat: "gloss", bevel: 0.04, seg: 1 });
  p.box(0.86, 0.24, 0.03, { ...w, at: [0, 1.36, 0.42] }); p.picture(0.82, 0.2, { key: "guard-chair", at: [0, 1.36, 0.438], res: 256, lit: true, draw: (ctx, cw, ch) => { ctx.fillStyle = "#f6f2ea"; ctx.fillRect(0, 0, cw, ch); letter(ctx, cw, ch, ["LIFEGUARD"], { font: FONT_UI, weight: 800, color: "#b8182a", size: 0.74 }); } });
  p.post(0.02, 2.3, { at: [0.44, 1.5, -0.42], color: PAL.chrome, mat: "metal", seg: 6 });
  p.move({ at: [0.45, 3.6, -0.42] }, (m) => { m.box(0.5, 0.3, 0.015, { at: [0.26, 0, 0], color: 0x3fc060, mat: "fabric", bevel: 0 }); }, (o, t) => { o.rotation.y = 0.2 + (0.7 + 0.3 * Math.sin(t * 0.37)) * (Math.sin(t * 2.2) * 0.24 + Math.sin(t * 3.7 + 1) * 0.11); });
});

/** Way in from the resort: two cream stone piers, a lintel with the place's name, a lantern on each side. */
defineProp("stoneGate", (p, { text = "MANDALAY BAY BEACH", w = 3.4 }) => {
  const stone = { color: 0xb6a786, grad: 0xe6dabd, mat: "matte", bevel: 0.02, seg: 1 };
  p.mirror((s) => {
    const x = s * (w / 2); p.block(0.62, 0.3, 0.62, { ...stone, at: [x, 0, 0] }); p.block(0.48, 2.05, 0.48, { ...stone, at: [x, 0.3, 0] }); p.box(0.3, 1.2, 0.02, { at: [x, 1.35, 0.245], color: 0xa89a7a, mat: "matte", bevel: 0 });
    p.block(0.62, 0.12, 0.62, { ...stone, at: [x, 2.92, 0] }); p.cone(0.34, 0.34, { at: [x, 3.2, 0], rot: [0, Math.PI / 4, 0], ...stone, seg: 4 }); p.sphere(0.09, { at: [x, 3.42, 0], ...stone, seg: 10 });
    p.box(0.16, 0.3, 0.14, { at: [x, 1.75, 0.34], color: 0x2a2420, mat: "satin", bevel: 0.01, seg: 1 }); p.box(0.1, 0.2, 0.1, { at: [x, 1.75, 0.38], color: 0xffd9a0, mat: "window", boost: 1.8, bevel: 0 }); p.halo({ at: [x, 1.75, 0.55], color: 0xffb860, size: 1.3, alpha: 0.42, night: true });
  });
  p.box(w + 0.5, 0.58, 0.42, { ...stone, at: [0, 2.62, 0] }); p.box(w + 0.74, 0.1, 0.56, { ...stone, at: [0, 2.95, 0] }); p.box(w + 0.6, 0.07, 0.5, { ...stone, at: [0, 2.32, 0] });
  p.picture(w * 0.94, 0.44, { key: `gate-${text}`, at: [0, 2.62, 0.216], res: 640, lit: true, transparent: true, draw: (ctx, cw, ch) => letter(ctx, cw, ch, [text], { font: FONT_UI, weight: 700, color: "#2c3c5c", size: 0.62 }) });
});

// ─── Cabanas ───────────────────────────────────────────────────────────────

/** Hanging cloth with folds, `w` by `h`, from the origin down and inward from side `s`. */
function sheerCloth(w, h, s) {
  const geo = new PlaneGeometry(w, h, 18, 8); const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) { const u = pos.getX(i) / w + 0.5; const v = 0.5 - pos.getY(i) / h; pos.setXYZ(i, -s * (u - 0.1) * w * (1 - Math.sin(v * Math.PI) * 0.18), -v * h, Math.sin(u * 21) * 0.055 + Math.sin(v * 2.6) * 0.12 * u); }
  geo.computeVertexNormals();
  const flat = geo.toNonIndexed(); const both = flat.attributes.position.array.length; const out = new PlaneGeometry(1, 1).toNonIndexed(); const src = flat.attributes.position.array; const verts = new Float32Array(both * 2);
  verts.set(src); for (let i = 0; i < both; i += 9) { verts.set(src.subarray(i, i + 3), both + i); verts.set(src.subarray(i + 6, i + 9), both + i + 3); verts.set(src.subarray(i + 3, i + 6), both + i + 6); }
  out.deleteAttribute("uv"); out.deleteAttribute("normal"); out.setAttribute("position", new BufferAttribute(verts, 3)); out.computeVertexNormals();
  return out;
}

/** Private cabana, 3.6 by 2.7: pergola front, canopy over the sofa, fan, fruit. */
defineProp("cabana", (p, { c = 0x15808c, sheer = 0xfff4e0 }) => {
  const W = 1.72; const D = 1.22; const H = 2.35;
  p.box(3.7, 0.1, 2.75, { at: [0, 0.05, 0], color: TEAK, mat: "satin", bevel: 0.03, seg: 1 });
  for (let i = 1; i < 9; i += 1) p.box(3.68, 0.008, 0.02, { at: [0, 0.103, -1.35 + i * 0.3], color: TEAK_DARK, bevel: 0 });
  p.mirror((s) => {
    for (const z of [-D, D]) { p.block(0.13, H, 0.13, { at: [s * W, 0.1, z], color: 0xf4ede0, mat: "satin", bevel: 0.03, seg: 1 }); if (z < 0) drape(p, s * (W - 0.1), z + 0.12, H, sheer, 0.21); }
    p.box(0.1, 0.14, D * 2 + 0.3, { at: [s * W, H + 0.12, 0], color: 0xf4ede0, mat: "satin", seg: 1 });
  });
  for (const z of [-D, D]) p.box(W * 2 + 0.4, 0.16, 0.12, { at: [0, H + 0.14, z], color: 0xf4ede0, mat: "satin", seg: 1 });
  for (let i = 0; i < 4; i += 1) p.box(W * 2 + 0.24, 0.09, 0.06, { at: [0, H + 0.22, 0.12 + i * 0.32], color: 0xf4ede0, mat: "satin", seg: 1 });
  // Striped canopy over the back half, sagging a little between ribs.
  for (let i = 0; i < 9; i += 1) {
    const x = -W + (i + 0.5) * (W * 2 / 9);
    p.box(W * 2 / 9, 0.05, 1.5, { at: [x, H + 0.42, -0.66], rot: [0.26, 0, 0], color: i % 2 ? sheer : c, mat: "fabric", bevel: 0 });
    p.extrude([[-0.19, 0], [0.19, 0], [0.19, -0.16], [0, -0.27], [-0.19, -0.16]], 0.03, { at: [x, H + 0.24, 0.07], color: i % 2 ? sheer : c, mat: "fabric" });
  }
  // Front sheers loose in the breeze.
  for (const s of [-1, 1]) p.move({ at: [s * (W - 0.06), H + 0.06, D - 0.05] }, (m) => m.add(sheerCloth(0.95, H - 0.06, s), { color: sheer, mat: "fabric" }), (o, t, i) => { const g = Math.sin(t * 0.8 + i * 1.3) * 0.5 + Math.sin(t * 1.9 + i) * 0.2; o.rotation.x = -0.2 - g * 0.26; o.rotation.y = s * (0.35 + g * 0.3); o.scale.x = 0.85 + g * 0.25; });
  for (const [x, i] of [[-0.9, 0], [0, 1], [0.9, 2]]) { p.post(0.006, 0.36 + (i % 2) * 0.12, { at: [x, H - 0.3 - (i % 2) * 0.12, D], color: 0x2a1c18, seg: 4 }); paperLantern(p, [x, H - 0.5 - (i % 2) * 0.12, D], LANTERNS[i], { s: 0.9, boost: 0.9 }); }
  p.block(W * 2, 1.9, 0.04, { at: [0, 0.1, -D], color: c, mat: "fabric", bevel: 0 }); p.torus(0.42, 0.045, { at: [0, 1.45, -D + 0.05], color: PAL.gold, mat: "metal", seg: 26 }); p.radial(1, 0, () => { for (let k = 0; k < 8; k += 1) p.sphere(0.1, { at: [Math.sin(k * 0.785) * 0.22, 1.45 + Math.cos(k * 0.785) * 0.22, -D + 0.05], rot: [0, 0, -k * 0.785], scale: [0.6, 1.7, 0.3], color: PAL.goldLight, mat: "metal", seg: 8 }); });
  // L sofa with scatter cushions.
  p.block(2.9, 0.26, 0.82, { at: [0, 0.1, -0.72], color: 0x7a5030, mat: "satin", seg: 1 });
  p.group({ at: [0, 0, -0.72] }, () => { cushions(p, 2.86, 0.76, 0.45, 0xf6ead2, 3); for (let i = 0; i < 3; i += 1) p.box(0.92, 0.44, 0.18, { at: [(i - 1) * 0.95, 0.72, -0.3], rot: [-0.14, 0, 0], color: 0xf6ead2, mat: "fabric", bevel: 0.08, seg: 2 }); });
  p.block(0.8, 0.26, 0.9, { at: [-1.05, 0.1, 0.12], color: 0x7a5030, mat: "satin", seg: 1 }); p.group({ at: [-1.05, 0, 0.12] }, () => cushions(p, 0.78, 0.88, 0.45, 0xf6ead2, 1));
  pillow(p, [-1.15, 0.72, -0.78], c); pillow(p, [-0.72, 0.7, -0.74], PAL.coral, { rot: [-0.5, 0.2, 0.2] }); pillow(p, [1.1, 0.72, -0.78], c, { rot: [-0.5, -0.3, 0] }); pillow(p, [0.72, 0.7, -0.74], 0xe2ac4a, { rot: [-0.5, 0, -0.2] });
  // Table, fruit, iced pitcher.
  p.cyl(0.42, 0.42, 0.05, { at: [0.25, 0.45, 0.32], color: TEAK_DARK, mat: "gloss", seg: 26 }); p.cyl(0.06, 0.2, 0.34, { at: [0.25, 0.27, 0.32], color: TEAK, seg: 12 });
  fruitBowl(p, [0.2, 0.475, 0.28]); tropicalDrink(p, [0.5, 0.475, 0.42]); tropicalDrink(p, [0.32, 0.475, 0.62], 0xf25c8a);
  // Fridge with lit door and a screen.
  p.block(0.5, 0.75, 0.5, { at: [1.3, 0.1, 0.1], color: 0x1f2a30, mat: "gloss", bevel: 0.03, seg: 1 }); p.box(0.38, 0.52, 0.02, { at: [1.3, 0.48, 0.36], color: 0x9ff0ff, mat: "glow", boost: 0.9, bevel: 0 });
  for (let i = 0; i < 6; i += 1) p.cyl(0.035, 0.035, 0.13, { at: [1.18 + (i % 3) * 0.12, i < 3 ? 0.34 : 0.56, 0.37], color: FRUIT[i % 5], mat: "gloss", seg: 8 });
  p.sphere(0.07, { at: [1.18, 0.93, 0.1], color: 0xffc070, mat: "glow", boost: 1.6, seg: 10 }); p.torus(0.075, 0.012, { at: [1.18, 0.87, 0.1], rot: [HALF, 0, 0], color: PAL.gold, mat: "metal", seg: 12 });
  p.halo({ at: [1.18, 0.98, 0.2], color: 0xffb060, size: 1.1, alpha: 0.4 });
  p.move({ at: [0.1, H + 0.02, 0.55] }, (m) => {
    m.cyl(0.07, 0.09, 0.12, { color: PAL.gold, mat: "metal", seg: 12 });
    m.radial(4, 0.4, () => m.sphere(0.4, { scale: [0.3, 0.04, 0.9], color: 0xb98a48, mat: "satin", seg: 10 }));
  }, (o, t) => { o.rotation.y = t * 2.6; });
  p.light({ at: [0, 3.1, 1.2], color: 0xffc080, intensity: 6, distance: 5.5, halo: 0 });
});

/** Raised surround for a 5 by 5 pool cut: the map's water shows through the round well. */
defineProp("hotTub", (p, { c = 0x2fb6b4 }) => {
  const R = 1.95; const O = 2.62;
  const slab = (outer, inner) => {
    const shape = new Shape(); const hole = new Shape(); const k = 0.5;
    shape.moveTo(-outer + k, -outer); shape.lineTo(outer - k, -outer); shape.quadraticCurveTo(outer, -outer, outer, -outer + k); shape.lineTo(outer, outer - k);
    shape.quadraticCurveTo(outer, outer, outer - k, outer); shape.lineTo(-outer + k, outer); shape.quadraticCurveTo(-outer, outer, -outer, outer - k); shape.lineTo(-outer, -outer + k); shape.quadraticCurveTo(-outer, -outer, -outer + k, -outer);
    hole.absarc(0, 0, inner, 0, TAU, true); shape.holes.push(hole);
    return shape;
  };
  p.extrude(slab(O, R), 0.34, { at: [0, 0.13, 0], rot: [-HALF, 0, 0], color: 0x9a7450, mat: "satin", curveSeg: 12 });
  p.extrude(slab(O + 0.05, R - 0.04), 0.07, { at: [0, 0.34, 0], rot: [-HALF, 0, 0], color: 0xcfae84, mat: "satin", bevel: 0.02, curveSeg: 12 });
  // Mosaic band and lit bench inside the well.
  p.radial(56, R - 0.015, (i) => p.box(0.2, 0.13, 0.03, { at: [0, 0.2, 0], color: [c, 0x15808c, 0xf6ead2, PAL.gold][i % 4], mat: "gloss", bevel: 0 }));
  p.radial(12, R - 0.08, () => { p.sphere(0.055, { at: [0, 0.03, 0], color: 0x9ffaff, mat: "glow", boost: 1.7, seg: 8 }); p.halo({ at: [0, 0.1, 0], color: 0x6af0ff, size: 0.9, alpha: 0.3 }); });
  p.cyl(R - 0.02, R - 0.02, 0.4, { at: [0, -0.2, 0], open: true, color: 0x1a8a98, seg: 32 });
  // Steps, rail, towels, candles.
  p.block(1.5, 0.18, 0.5, { at: [0, 0, O + 0.2], color: 0xd8bf94, mat: "satin", bevel: 0.04, seg: 1 });
  p.mirror((s) => p.tube([[s * 0.55, 0.16, O + 0.1], [s * 0.55, 0.95, O - 0.12], [s * 0.55, 0.95, R + 0.05], [s * 0.55, 0.0, R - 0.2]], 0.026, { color: PAL.chrome, mat: "metal", steps: 18, seg: 8 }));
  for (let i = 0; i < 3; i += 1) p.cyl(0.09, 0.09, 0.42, { at: [-2.05 + i * 0.19, 0.47, 2.05], rot: [HALF, 0, 0], color: i % 2 ? 0xf6ead2 : c, mat: "fabric", seg: 10 });
  for (const [x, z] of [[2.1, 2.05], [2.28, 1.86], [-2.15, -2.05], [2.15, -2.1]]) { p.cyl(0.05, 0.05, 0.14 + (x > 2.2 ? 0.08 : 0), { at: [x, 0.45, z], color: 0xfff0d0, mat: "satin", seg: 10 }); p.cone(0.022, 0.07, { at: [x, 0.58, z], color: 0xffc060, mat: "glow", boost: 2, seg: 6 }); p.halo({ at: [x, 0.62, z], color: 0xff9a50, size: 0.7, alpha: 0.4, flicker: 0.15 }); }
  p.move({ at: [0, -0.08, 0] }, () => {}, once(() => looseWater("fizz", [{ at: [0, 0, 0], give: [1.45, 0, 0] }], 150)));
  p.cyl(0.24, 0.22, 0.03, { at: [1.2, 0.0, -0.35], color: TEAK, mat: "gloss", seg: 16 }); tropicalDrink(p, [1.12, 0.01, -0.3]); tropicalDrink(p, [1.3, 0.01, -0.42], 0xf25c8a); p.sphere(0.1, { at: [-1.1, 0.02, 0.5], color: 0xffd23a, mat: "gloss", seg: 10 }); p.sphere(0.065, { at: [-1.1, 0.13, 0.57], color: 0xffd23a, mat: "gloss", seg: 8 }); p.cone(0.03, 0.06, { at: [-1.1, 0.12, 0.65], rot: [HALF, 0, 0], color: 0xff7a1a, seg: 6 });
  for (let i = 0; i < 4; i += 1) p.move({ at: [(i - 1.5) * 0.85, 0.2, 0.3 - (i % 2) * 1.0] }, (m) => puff(m, 2.1, { a: 0.1, rot: [-0.45, 0, 0] }), (o, t, n) => {
    // Each breath of steam at its own pace, quick off the water and slowing as it cools.
    const k = (t * (0.12 + i * 0.017) + i / 4 + n * 0.21) % 1; const up = 1 - (1 - k) ** 1.7;
    o.position.set(Math.sin(t * 0.5 + i) * 0.12 + Math.sin(k * 5 + i * 2.2 + n) * 0.22 * k, up * 2.1, 0); o.scale.setScalar(Math.min(1, k * 4) * (1 - k * k) * (0.6 + up * 0.9) + 0.001);
  });
  p.light({ at: [0, 3, 0], color: 0x7af4ff, intensity: 4, distance: 6, halo: 0 });
});

/** Round shell daybed with a folding canopy. */
defineProp("daybed", (p, { c = 0xf25c8a }) => {
  p.lathe([[0.001, 0], [0.86, 0], [0.98, 0.1], [1.0, 0.3], [0.94, 0.36], [0.001, 0.36]], { color: 0x7a5434, mat: "satin", seg: 34 });
  for (let i = 0; i < 4; i += 1) p.torus(1.0, 0.012, { at: [0, 0.09 + i * 0.065, 0], rot: [HALF, 0, 0], color: 0xb48a58, mat: "satin", seg: 34, tubeSeg: 4 });
  p.lathe([[0.95, 0.35], [0.97, 0.44], [0.92, 0.53], [0.001, 0.55]], { color: 0xf6ead2, mat: "fabric", seg: 34 });
  // Quarter-shell canopy behind the pillows.
  for (let i = 0; i < 7; i += 1) {
    const a = Math.PI * 0.5 + 0.1 + (i / 7) * (Math.PI - 0.2);
    p.add(new LatheGeometry([[1.0, 0.36], [1.04, 0.8], [0.9, 1.15], [0.62, 1.4]].map(([x, y]) => new Vector2(x, y)), 3, a, (Math.PI - 0.2) / 7), { color: i % 2 ? 0xf6ead2 : c, mat: "fabric" });
    p.add(new LatheGeometry([[0.6, 1.38], [0.87, 1.13], [1.01, 0.8], [0.97, 0.36]].map(([x, y]) => new Vector2(x, y)), 3, a, (Math.PI - 0.2) / 7), { color: i % 2 ? 0xe8d8bc : c, mat: "fabric" });
  }
  for (const [x, z, r, col] of [[-0.45, -0.5, 0.5, c], [0, -0.62, 0, 0xe2ac4a], [0.45, -0.5, -0.5, c], [-0.2, -0.35, 0.2, 0xfff4e0], [0.25, -0.36, -0.15, 0x2fb6b4]]) pillow(p, [x, 0.68, z], col, { rot: [-0.45, r, 0], s: 0.38 });
  p.box(0.6, 0.03, 0.5, { at: [0.25, 0.56, 0.45], rot: [0, 0.4, 0], color: 0x2fb6b4, mat: "fabric", bevel: 0.01, seg: 1 });
  p.cyl(0.18, 0.18, 0.025, { at: [-0.3, 0.57, 0.35], color: TEAK_DARK, mat: "gloss", seg: 18 }); tropicalDrink(p, [-0.24, 0.58, 0.38]); tropicalDrink(p, [-0.37, 0.58, 0.32], 0xf25c8a);
});

/** Raised planter-basin with lotus and three gas flames: the row's centrepiece. */
defineProp("fireFountain", (p, { w = 4, d = 2 }) => {
  p.block(w, 0.4, d, { color: 0x4a3a38, grad: 0x8a6e5a, mat: "satin", bevel: 0.07, seg: 1 });
  p.box(w + 0.12, 0.08, d + 0.12, { at: [0, 0.42, 0], color: 0xe0c89c, mat: "satin", bevel: 0.03, seg: 1 });
  p.box(w - 0.35, 0.03, d - 0.35, { at: [0, 0.455, 0], color: 0x0f7a86, mat: "lacquer", bevel: 0 });
  for (let i = 0; i < Math.round(w * 3); i += 1) p.box(0.15, 0.1, 0.02, { at: [-w / 2 + 0.2 + i * 0.333, 0.24, d / 2 + 0.004], color: [0x2fb6b4, 0x15808c, PAL.gold][i % 3], mat: "gloss", bevel: 0 });
  for (const [x, s] of [[-w * 0.31, 1], [0, 1.45], [w * 0.31, 1]]) {
    p.lathe([[0.001, 0], [0.14, 0], [0.08, 0.1], [0.12, 0.26], [0.36, 0.46], [0.4, 0.5], [0.3, 0.48], [0.001, 0.42]].map(([a, b]) => [a * s, b * s]), { at: [x, 0.46, 0], color: 0x7a4a26, grad: 0xd8a050, mat: "metal", seg: 26 });
    for (let i = 0; i < 5; i += 1) flame(p, [x + Math.cos(i * 1.26) * 0.14 * s, 0.46 + 0.45 * s, Math.sin(i * 1.26) * 0.14 * s], s * (0.9 + p.rand() * 0.5));
    flame(p, [x, 0.46 + 0.45 * s, 0], s * 1.7);
  }
  for (let i = 0; i < 12; i += 1) {
    const x = (p.rand() - 0.5) * (w - 0.8); const z = (i % 2 ? 1 : -1) * (d * 0.26 + p.rand() * 0.18);
    p.cyl(0.14, 0.14, 0.012, { at: [x, 0.48, z], color: PAL.leaf, mat: "satin", seg: 12 });
    if (i % 3 === 0) p.group({ at: [x, 0.5, z] }, () => { p.radial(7, 0.05, () => p.sphere(0.055, { at: [0, 0.03, 0], rot: [0.7, 0, 0], scale: [0.5, 1.3, 0.3], color: 0xff9ac0, grad: 0xfff0f6, seg: 7 })); p.sphere(0.03, { at: [0, 0.05, 0], color: 0xffd86a, mat: "glow", boost: 1.1, seg: 7 }); });
  }
  p.light({ at: [0, 3, 0.8], color: 0xff9a4a, intensity: 12, distance: 8, halo: 0 });
});

/** Paper lantern body around the origin. `kind`: globe, tall or lotus. */
function paperLantern(p, at, c, { kind = "globe", s = 1, boost = 1.15 } = {}) {
  p.group({ at, scale: s }, () => {
    if (kind === "lotus") {
      for (let r = 0; r < 2; r += 1) p.radial(8, 0.12 + r * 0.07, () => p.sphere(0.1, { at: [0, 0.07 - r * 0.02, 0], rot: [0.75 + r * 0.35, 0, 0], scale: [0.6, 1.35, 0.25], color: c, mat: "window", boost: boost * (r ? 0.75 : 1.05), seg: 7 }), { start: r * 0.4 });
      p.sphere(0.06, { at: [0, 0.09, 0], color: 0xfff0b0, mat: "glow", boost: 1.8, seg: 8 }); p.cyl(0.24, 0.24, 0.012, { at: [0, -0.01, 0], color: PAL.leafDark, mat: "satin", seg: 12 });
    } else {
      const body = kind === "tall" ? [[0.08, -0.26], [0.15, -0.2], [0.17, 0], [0.15, 0.2], [0.08, 0.26]] : [[0.07, -0.19], [0.17, -0.12], [0.22, 0], [0.17, 0.12], [0.07, 0.19]];
      p.lathe(body, { color: c, mat: "glow", boost, seg: 14 });
      for (const [r, y] of body.slice(1, 4)) p.torus(r + 0.004, 0.006, { at: [0, y, 0], rot: [HALF, 0, 0], color: 0x6a3018, seg: 14, tubeSeg: 4 });
      for (const [y, k] of [[body[0][1] - 0.02, 1], [body[4][1] + 0.02, 1]]) p.cyl(0.08, 0.08, 0.04 * k, { at: [0, y, 0], color: 0x3a1c12, mat: "satin", seg: 10 });
      p.cyl(0.012, 0.03, 0.16, { at: [0, body[0][1] - 0.12, 0], color: PAL.crimson, mat: "fabric", seg: 6 });
    }
  });
}
const LANTERNS = [0xffa04a, 0xff6f6a, 0xffc85a, 0xf25c9a, 0x5ae0d0];

/** Lanterns on a sagging line between two bamboo poles, `w` along X; they swing together in the breeze. */
defineProp("cabLanterns", (p, { w = 7, h = 3.7, sag = 0.5, n = 6, k = 0, poles = true }) => {
  p.grounding = 0.1; const y = (u) => h - sag * (1 - (2 * u) ** 2);
  if (poles) p.mirror((s) => { p.post(0.055, h + 0.2, { at: [s * w / 2, 0, 0], color: BAMBOO, mat: "satin", seg: 8 }); for (const q of [0.3, 0.9, 1.7, 2.5, 3.3]) p.torus(0.058, 0.012, { at: [s * w / 2, q, 0], rot: [HALF, 0, 0], color: 0x8a6230, seg: 10, tubeSeg: 4 }); p.torus(0.1, 0.03, { at: [s * w / 2, 0.06, 0], rot: [HALF, 0, 0], color: TEAK_DARK, seg: 12 }); });
  p.tube(Array.from({ length: 11 }, (_, i) => [(i / 10 - 0.5) * w, y(i / 10 - 0.5), 0]), 0.012, { color: 0x2a1c18, steps: 20, seg: 4 });
  for (let g = 0; g < 2; g += 1) p.move({ at: [0, h, 0] }, (m) => {
    for (let i = g; i < n; i += 2) { const u = (i + 0.5) / n - 0.5; const top = y(u) - h; const drop = 0.34 + ((i * 7 + k) % 3) * 0.16; const c = LANTERNS[(i * 2 + k) % 5]; m.post(0.006, drop, { at: [u * w, top - drop, 0], color: 0x2a1c18, seg: 4 }); paperLantern(m, [u * w, top - drop - 0.18, 0], c, { kind: (i + k) % 3 === 1 ? "tall" : "globe", s: 1 + ((i + k) % 2) * 0.25 }); m.halo({ at: [u * w, top - drop - 0.18, 0.1], color: c, size: 1.7, alpha: 0.3 }); }
  }, (o, t, i) => { o.rotation.x = Math.sin(t * 1.1 + g * 1.7 + i) * 0.05; o.rotation.z = Math.sin(t * 0.8 + g + i) * 0.006; });
  p.light({ at: [0, h - 0.7, 0.4], color: 0xffa860, intensity: 7, distance: 7, halo: 0 });
});

/** The row's old banyan, hung with every lantern the staff could find. Roots within 1.1 of the trunk. */
defineProp("cabBanyan", (p) => {
  p.grounding = 0.2; const bark = { color: 0x5a4030, grad: 0x8a6a4e, mat: "matte" };
  for (let i = 0; i < 9; i += 1) { const a = i * 0.698; const r = 0.75 + p.rand() * 0.35; p.tube([[Math.cos(a) * r, 0, Math.sin(a) * r * 0.8], [Math.cos(a) * 0.34, 0.5, Math.sin(a) * 0.3], [Math.cos(a) * 0.2, 1.7, Math.sin(a) * 0.18], [Math.cos(a + 0.5) * 0.24, 2.9, Math.sin(a + 0.5) * 0.2]], 0.15, { ...bark, steps: 10, seg: 7 }); }
  const arms = Array.from({ length: 8 }, (_, i) => { const a = i * 0.785 + 0.3; const l = 2.1 + p.rand() * 0.8; return [Math.cos(a) * l, 3.9 + p.rand() * 0.5, Math.sin(a) * l * 0.72]; });
  arms.forEach(([x, y, z]) => { p.tube([[x * 0.05, 2.5, z * 0.05], [x * 0.45, 3.5, z * 0.45], [x, y, z]], 0.09, { ...bark, steps: 8, seg: 6 }); });
  for (let i = 0; i < 44; i += 1) { const a = i * 2.4; const q = Math.sqrt(i / 44); crown(p, 0.66 + p.rand() * 0.35, { at: [Math.cos(a) * q * 3.1, 4.7 + (1 - q) * 1.2 + p.rand() * 0.35, Math.sin(a) * q * 2.2], scale: [1.15, 0.72, 1.05], color: 0x1c4a30, grad: i % 3 ? 0x4a9a48 : 0x7ab854, mat: "leaf" }); }
  for (let i = 0; i < 12; i += 1) { const [x, y, z] = arms[i % 8]; const k = 0.5 + (i % 3) * 0.2; vine(p, x * k, y - 0.2, z * k, 0.8 + p.rand() * 0.9); }
  for (let g = 0; g < 2; g += 1) p.move({ at: [0, 4.2, 0] }, (m) => arms.forEach(([x, , z], i) => { if (i % 2 !== g) return; for (const [k, drop] of [[0.95, 0.9 + (i % 3) * 0.3], [0.55, 1.35 - (i % 2) * 0.4]]) { const c = LANTERNS[(i + (k > 0.9 ? 0 : 2)) % 5]; m.post(0.006, drop, { at: [x * k, -drop, z * k], color: 0x2a1c18, seg: 4 }); paperLantern(m, [x * k, -drop - 0.2, z * k], c, { kind: (i + (k > 0.9 ? 1 : 0)) % 2 ? "tall" : "globe", s: 1.25 }); m.halo({ at: [x * k, -drop - 0.2, z * k + 0.1], color: c, size: 2, alpha: 0.32 }); } }), (o, t) => { o.rotation.x = Math.sin(t * 0.9 + g * 2) * 0.03; o.rotation.z = Math.cos(t * 0.7 + g) * 0.025; });
  p.light({ at: [0, 3.1, 1.6], color: 0xffa860, intensity: 13, distance: 8, halo: 0 });
});

/** Stone-lipped channel along Z over a water cut, `l` long and 2 wide, with lit lotus afloat and koi beneath. */
defineProp("cabCanal", (p, { l = 6, k = 0 }) => {
  for (const s of [-1, 1]) { p.box(0.24, 0.16, l + 0.3, { at: [s * 1.06, 0.04, 0], color: 0xcfb48c, mat: "satin", bevel: 0.03, seg: 1 }); p.box(2.36, 0.16, 0.24, { at: [0, 0.04, s * (l / 2 + 0.06)], color: 0xcfb48c, mat: "satin", bevel: 0.03, seg: 1 }); for (let i = 0; i < l * 2; i += 1) p.box(0.02, 0.09, 0.34, { at: [s * 0.94, -0.02, -l / 2 + 0.25 + i * 0.5], color: [0x2fb6b4, 0x15808c, PAL.gold, 0xf6ead2][i % 4], mat: "gloss", bevel: 0 }); }
  for (let i = 0; i < l * 1.6; i += 1) { const x = (p.rand() - 0.5) * 1.5; const z = (p.rand() - 0.5) * (l - 0.6); p.cyl(0.13, 0.13, 0.012, { at: [x, -0.07, z], color: i % 3 ? PAL.leaf : PAL.leafLight, mat: "satin", seg: 10 }); }
  for (let i = 0; i < l; i += 1) p.move({ at: [((i * 7 + k) % 5) * 0.27 - 0.54, -0.05, (i + 0.5 - l / 2) * 0.92] }, (m) => { const c = [0xff9ac0, 0xffb45a, 0xfff0dc][(i + k) % 3]; paperLantern(m, [0, 0, 0], c, { kind: "lotus", s: 1.05 }); m.halo({ at: [0, 0.14, 0], color: c, size: 1.35, alpha: 0.34 }); }, (o, t) => bob(o, t, 0, { stiff: 60, damp: 9, grip: 0, tilt: 1.1, drift: 0.2, spin: 0.9 }));
  for (let i = 0; i < 3; i += 1) swim(p, { at: [0, -0.14, 0], rx: 0.5, rz: l / 2 - 0.7, speed: i % 2 ? -0.32 : 0.26, phase: i * 2.1 + k, bob: 0.02, l: 0.5 }, (m) => { fish(m, [0, 0, 0], 0.42, [0xff7a2a, 0xfff4e4, 0xffb03a][i], [0xfff4e4, 0xff5a2a, 0xfff4e4][i]); });
});

/** Inlaid path of tile, `w` by `d`: a wave border round scattered lotus. Flush with the deck. */
defineProp("cabRunner", (p, { w = 12, d = 2 }) => {
  p.picture(w, d, { key: `cab-runner-${w}-${d}`, at: [0, 0.014, 0], rot: [-HALF, 0, 0], res: 1024, lit: true, transparent: true, finish: { roughness: 0.32, envMapIntensity: 1.1 }, draw: (ctx, cw, ch) => {
    const u = ch / d; ctx.fillStyle = "#0f4a58"; ctx.fillRect(0, 0, cw, ch);
    const q = u * 0.125; for (let y = 0; y < ch / q; y += 1) for (let x = 0; x < cw / q; x += 1) { const v = hash2(x, y, 31); ctx.fillStyle = ["#12606c", "#0e4f60", "#177a80", "#0c4252"][Math.floor(v * 4)]; ctx.fillRect(x * q + 0.6, y * q + 0.6, q - 1.2, q - 1.2); }
    for (const y of [0.13, d - 0.13]) { ctx.fillStyle = "#e2b45a"; ctx.fillRect(0, (y - 0.13) * u, cw, 0.26 * u); ctx.fillStyle = "#f6e8c8"; for (let x = 0; x < cw / u * 3; x += 1) { ctx.beginPath(); ctx.arc((x + 0.5) * u / 3, y * u, u * 0.09, 0, 7); ctx.fill(); } ctx.fillStyle = "#b3403a"; for (let x = 0; x < cw / u * 3; x += 1) { ctx.beginPath(); ctx.arc((x + 0.5) * u / 3, y * u, u * 0.045, 0, 7); ctx.fill(); } }
    for (let i = 0; i < Math.round(w / 1.5); i += 1) { const x = (i + 0.5) * cw / Math.round(w / 1.5); const y = ch * (0.5 + (i % 2 ? 0.13 : -0.13)); for (let r = 0; r < 2; r += 1) for (let k = 0; k < 8; k += 1) { ctx.save(); ctx.translate(x, y); ctx.rotate(k * TAU / 8 + r * 0.39); ctx.fillStyle = r ? "#fbe6d4" : ["#e87a8a", "#f0a04a"][i % 2]; ctx.beginPath(); ctx.ellipse(0, -u * (0.24 - r * 0.09), u * 0.075, u * (0.18 - r * 0.05), 0, 0, 7); ctx.fill(); ctx.restore(); } ctx.fillStyle = "#e2b45a"; ctx.beginPath(); ctx.arc(x, y, u * 0.06, 0, 7); ctx.fill(); }
  } });
});

/** Brass misting post: three ringed nozzles and the cool cloud under them. */
defineProp("cabMister", (p) => {
  p.lathe([[0.001, 0], [0.26, 0], [0.26, 0.06], [0.1, 0.14], [0.05, 0.3], [0.045, 2.3], [0.001, 2.3]], { color: PAL.gold, mat: "metal", seg: 14 }); p.sphere(0.09, { at: [0, 2.36, 0], color: PAL.goldLight, mat: "metal", seg: 10 });
  p.radial(3, 0, () => { p.tube([[0, 2.1, 0], [0, 2.42, 0.3], [0, 2.3, 0.62]], 0.022, { color: PAL.gold, mat: "metal", steps: 8 }); p.cone(0.07, 0.12, { at: [0, 2.24, 0.63], color: 0x7de8e0, mat: "gloss", seg: 10 }); p.beam({ at: [0, 2.18, 0.63], r0: 0.04, r1: 0.5, h: 1.9, color: 0xdff8ff, alpha: 0.13 }); });
  for (let i = 0; i < 3; i += 1) p.move({}, (m) => puff(m, 1.9, { a: 0.08, c: 0xf0fcff }), (o, t, n) => { const k = (t * 0.22 + i / 3 + n * 0.17) % 1; const a = i * 2.1 + n; o.position.set(Math.cos(a) * 0.6, 1.9 - k * 1.2, Math.sin(a) * 0.5 + 0.2); o.scale.setScalar(Math.sin(k * Math.PI) * (0.5 + k * 0.7) + 0.001); });
});

/** A guest face down under a towel, stones on, not to be woken. */
defineProp("cabMassage", (p) => {
  p.block(0.86, 0.5, 1.9, { color: 0x6b4124, mat: "satin", bevel: 0.04, seg: 1 }); p.box(1.0, 0.16, 2.1, { at: [0, 0.58, 0], color: 0xf6ead2, mat: "fabric", bevel: 0.07, seg: 2 }); p.torus(0.15, 0.06, { at: [0, 0.68, -1.02], rot: [HALF, 0, 0], color: 0xf6ead2, mat: "fabric", seg: 16 });
  p.group({ at: [0, 0.74, 0.02], rot: [-HALF, Math.PI, 0] }, () => figure(p, { skin: 0xe0ac84, c: 0xfff4e4, hair: 0x5a3520, hands: [[-0.3, -0.12, 0.04], [0.3, -0.12, 0.04]], feet: [[-0.12, -0.78, 0], [0.12, -0.78, 0]] }));
  p.box(0.62, 0.12, 0.62, { at: [0, 0.8, 0.22], color: 0x2fb6b4, mat: "fabric", bevel: 0.05, seg: 2 });
  for (let i = 0; i < 4; i += 1) p.sphere(0.06, { at: [0, 0.905, -0.12 - i * 0.12], scale: [1.2, 0.5, 1], color: 0x2a2a30, mat: "gloss", seg: 9 });
  p.block(0.36, 0.5, 0.36, { at: [0.8, 0, -0.6], color: 0x6b4124, mat: "satin", bevel: 0.03, seg: 1 }); p.lathe([[0.001, 0], [0.09, 0], [0.13, 0.08], [0.001, 0.05]], { at: [0.8, 0.5, -0.6], color: PAL.gold, mat: "metal", seg: 14 }); for (let i = 0; i < 3; i += 1) p.sphere(0.035, { at: [0.76 + i * 0.045, 0.58, -0.6], color: 0xf25c8a, seg: 7 });
});

// ─── Beach club ────────────────────────────────────────────────────────────

function tikiMask(p, x, y, z, c = 0x8a4a24, s = 1) {
  p.group({ at: [x, y, z], scale: s }, () => {
    p.extrude([[-0.22, 0.5], [0.22, 0.5], [0.27, 0.2], [0.2, -0.2], [0, -0.5], [-0.2, -0.2], [-0.27, 0.2]], 0.1, { color: c, grad: 0xc07a3c, mat: "satin", bevel: 0.03 });
    p.mirror((s2) => { p.sphere(0.08, { at: [s2 * 0.11, 0.18, 0.08], scale: [1, 0.7, 0.4], color: 0xfff0c0, mat: "glow", boost: 1.2, seg: 10 }); p.box(0.17, 0.04, 0.05, { at: [s2 * 0.11, 0.3, 0.09], rot: [0, 0, s2 * -0.3], color: 0x2fb6b4, seg: 1 }); p.cone(0.05, 0.3, { at: [s2 * 0.14, 0.64, 0], rot: [0, 0, s2 * -0.25], color: s2 > 0 ? 0xf25c8a : 0xf6c83a, seg: 6 }); });
    p.box(0.08, 0.24, 0.1, { at: [0, 0.07, 0.09], color: 0xc07a3c, seg: 1 }); p.box(0.24, 0.11, 0.05, { at: [0, -0.18, 0.08], color: 0x1c0f0c, seg: 1 });
    for (let i = 0; i < 4; i += 1) p.box(0.04, 0.05, 0.03, { at: [-0.08 + i * 0.053, -0.15, 0.11], color: 0xfff0d8, bevel: 0 });
    p.cone(0.055, 0.36, { at: [0, 0.68, 0], color: 0xe0602a, seg: 6 });
  });
}

/** Thatched tiki bar, `w` wide, open to the south. Bartender stands at z -0.2. */
defineProp("tikiBar", (p, { w = 5, sign = "Tiki Tide" }) => {
  p.mirror((s) => {
    p.post(0.1, 2.6, { at: [s * (w / 2), 0, 0.85], color: TEAK_DARK, mat: "satin", seg: 12 }); p.post(0.1, 2.6, { at: [s * (w / 2), 0, -1.1], color: TEAK_DARK, mat: "satin", seg: 12 });
    tikiMask(p, s * (w / 2), 1.65, 0.98, s > 0 ? 0x8a4a24 : 0x6a3a5a);
    p.block(0.5, 0.95, 1.6, { at: [s * (w / 2 - 0.1), 0, -0.05], color: TEAK, mat: "satin", seg: 1 }); p.box(0.6, 0.08, 1.75, { at: [s * (w / 2 - 0.1), 0.99, -0.05], color: TEAK_DARK, mat: "gloss", seg: 1 });
  });
  p.block(w, 0.95, 0.5, { at: [0, 0, 0.62], color: TEAK, mat: "satin", seg: 1 });
  for (let i = 0; i < w * 5; i += 1) p.post(0.05, 0.9, { at: [-w / 2 + 0.1 + i * 0.2, 0, 0.88], color: [BAMBOO, 0xb0843e, 0xd8ae66][i % 3], mat: "satin", seg: 8 });
  p.box(w + 0.5, 0.09, 0.8, { at: [0, 0.99, 0.66], color: TEAK_DARK, mat: "gloss", bevel: 0.03, seg: 1 });
  p.box(w, 0.025, 0.025, { at: [0, 0.92, 0.95], color: 0xffb04a, mat: "glow", boost: 1.8, bevel: 0 });
  p.block(w - 0.1, 2.2, 0.12, { at: [0, 0, -1.2], color: 0x3a2418, mat: "satin", seg: 1 });
  p.box(w - 0.4, 1.2, 0.02, { at: [0, 1.5, -1.12], color: 0xff8a3a, grad: 0x7a2a3a, mat: "glow", boost: 0.5, bevel: 0 });
  for (let r = 0; r < 2; r += 1) {
    p.box(w - 0.3, 0.05, 0.3, { at: [0, 1.05 + r * 0.5, -1.0], color: BAMBOO, mat: "satin", seg: 1 });
    for (let i = 0; i < w * 5; i += 1) { const h = 0.2 + p.rand() * 0.12; const x = -w / 2 + 0.3 + i * (w - 0.6) / (w * 5 - 1); const col = [0xd8792a, 0x3f8a58, 0xf0e2c0, 0x8a2a3a, 0x3a6fb0, 0xe8b84a][Math.floor(p.rand() * 6)]; p.cyl(0.042, 0.045, h, { at: [x, 1.08 + r * 0.5 + h / 2, -0.96], color: col, mat: "gloss", seg: 8 }); p.cyl(0.014, 0.02, 0.09, { at: [x, 1.12 + r * 0.5 + h, -0.96], color: col, mat: "gloss", seg: 6 }); }
  }
  fruitBowl(p, [-w * 0.3, 1.035, 0.62]); for (let i = 0; i < 5; i += 1) tropicalDrink(p, [-w * 0.1 + i * 0.32, 1.035, 0.55 + (i % 2) * 0.2], FRUIT[i]);
  p.box(1.9, 0.42, 0.09, { at: [0, 2.22, 1.18], color: 0x3a2418, mat: "satin", bevel: 0.05, seg: 1 });
  p.picture(1.75, 0.36, { key: `tiki-${sign}`, at: [0, 2.22, 1.235], res: 320, boost: 1.4, transparent: true, draw: (ctx, cw, ch) => { ctx.font = `${ch * 0.82}px ${FONT_SCRIPT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.shadowColor = "#ff7a3c"; ctx.shadowBlur = 12; ctx.fillStyle = "#ffe6b0"; ctx.fillText(sign, cw / 2, ch * 0.52, cw * 0.95); } });
  thatch(p, { w: w + 1.3, d: 3.4, h: 1.35, y: 2.42, tiers: 4 });
  for (let i = 0; i < 4; i += 1) { const x = (i - 1.5) * (w / 4); p.sphere(0.11, { at: [x, 2.12, 1.3], scale: [1, 1.2, 1], color: [0xff8a4a, 0xffd06a, 0xff6a9a, 0x7af0e0][i], mat: "glow", boost: 1.3, seg: 12 }); p.halo({ at: [x, 2.12, 1.4], color: 0xffa060, size: 1.3, alpha: 0.32 }); }
  p.light({ at: [0, 3, 2.4], color: 0xffa860, intensity: 10, distance: 7, halo: 0 });
});

function speaker(p, at, w, h, c) {
  p.group({ at }, () => {
    p.block(w, h, w * 0.75, { color: 0x15121a, mat: "satin", bevel: 0.03, seg: 1 });
    const n = h > w * 1.3 ? 2 : 1;
    for (let i = 0; i < n; i += 1) {
      const y = h * (n === 1 ? 0.5 : 0.28 + i * 0.44); const r = Math.min(w * 0.4, (h / n) * 0.42);
      p.torus(r, 0.022, { at: [0, y, w * 0.38], color: c, mat: "glow", boost: 1.3, seg: 26, tubeSeg: 5 });
      p.lathe([[r * 0.95, 0.05], [r * 0.35, -0.02], [r * 0.3, 0.03], [0.001, 0.06]], { at: [0, y, w * 0.35], rot: [HALF, 0, 0], color: 0x2c2834, grad: 0x4a4454, mat: "satin", seg: 22 });
    }
  });
}
defineProp("poolSpeakers", (p, { c = 0xff4fa8, tall = false }) => {
  speaker(p, [0, 0, 0], 1.1, 1.0, c); if (tall) speaker(p, [0, 1.0, 0], 1.1, 1.0, c);
  speaker(p, [0, tall ? 2.0 : 1.0, 0], 0.9, 0.75, 0x5ae0ff); if (tall) speaker(p, [0, 2.75, 0.05], 0.75, 0.6, c);
});

/** DJ booth: the front is a lit panel, the performer stands at z -0.8. */
defineProp("beachDecks", (p, { w = 2.8, text = "MOOREA", c = 0xff5fa8, c2 = 0x35d6e8 }) => {
  p.block(w, 1.0, 0.74, { color: 0x17121e, mat: "gloss", bevel: 0.05, seg: 1 });
  p.picture(w - 0.2, 0.78, {
    key: `decks-${text}-${c}-${c2}`, at: [0, 0.52, 0.38], res: 512, boost: 1.15,
    draw: (ctx, cw, ch) => {
      const g = ctx.createLinearGradient(0, 0, cw, ch); g.addColorStop(0, css(c)); g.addColorStop(0.5, "#4a1a78"); g.addColorStop(1, css(c2)); ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
      ctx.strokeStyle = "rgba(255,255,255,0.3)"; ctx.lineWidth = 3;
      for (let i = 0; i < 9; i += 1) { ctx.beginPath(); for (let x = 0; x <= cw; x += 8) ctx.lineTo(x, ch * (0.15 + i * 0.1) + Math.sin(x * 0.02 + i) * ch * 0.07); ctx.stroke(); }
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.shadowColor = "#fff"; ctx.shadowBlur = 14; ctx.font = `${ch * 0.48}px ${FONT_DISPLAY}`; ctx.fillText(text, cw / 2, ch * 0.53, cw * 0.86);
    },
  });
  p.box(w + 0.12, 0.07, 0.92, { at: [0, 1.03, -0.02], color: 0x0c0a12, mat: "lacquer", bevel: 0.025, seg: 1 });
  p.box(w, 0.025, 0.02, { at: [0, 0.98, 0.42], color: c2, mat: "glow", boost: 2, bevel: 0 });
  p.mirror((s) => {
    p.box(0.52, 0.07, 0.52, { at: [s * 0.62, 1.1, -0.04], color: 0x2a2632, mat: "satin", seg: 1 }); p.cyl(0.21, 0.21, 0.03, { at: [s * 0.62, 1.15, -0.04], color: 0x0a080c, mat: "gloss", seg: 26 });
    p.torus(0.215, 0.01, { at: [s * 0.62, 1.165, -0.04], rot: [HALF, 0, 0], color: s > 0 ? c : c2, mat: "glow", boost: 1.8, seg: 26, tubeSeg: 4 }); p.cyl(0.07, 0.07, 0.034, { at: [s * 0.62, 1.155, -0.04], color: s > 0 ? c : c2, mat: "satin", seg: 14 });
  });
  p.box(0.44, 0.08, 0.5, { at: [0, 1.1, -0.04], color: 0x1c1824, mat: "satin", seg: 1 });
  for (let i = 0; i < 12; i += 1) p.cyl(0.018, 0.018, 0.03, { at: [-0.15 + (i % 4) * 0.1, 1.155, -0.2 + Math.floor(i / 4) * 0.13], color: [c, c2, 0xffe08a, 0xffffff][i % 4], mat: "glow", boost: 1.2, seg: 8 });
  p.box(0.46, 0.3, 0.02, { at: [w / 2 - 0.35, 1.24, -0.1], rot: [0.25, -0.3, 0], color: 0xc8ccd4, mat: "satin", seg: 1 });
  p.halo({ at: [0, 0.6, 0.7], color: c, size: 2.6, alpha: 0.18 });
  p.light({ at: [0, 2.9, 1.6], color: c, intensity: 7, distance: 6, halo: 0 });
});

/** Lit tile floor, flush enough to walk on. Three tile colours pulse in turn. */
defineProp("beachFloor", (p, { w = 8, d = 3, tones = [0xff4fa8, 0x35d6e8, 0x9a5aff] }) => {
  p.grounding = 0; p.shadow = false;
  p.box(w + 0.24, 0.03, d + 0.24, { at: [0, 0.015, 0], color: PAL.gold, mat: "metal", bevel: 0 });
  p.box(w, 0.034, d, { at: [0, 0.017, 0], color: 0x120e18, mat: "gloss", bevel: 0 });
  const cells = (k, fn) => { for (let x = 0; x < w * 2; x += 1) for (let z = 0; z < d * 2; z += 1) if (Math.floor(hash2(x, z, 12) * tones.length) === k) fn(x, z); };
  tones.forEach((c, k) => cells(k, (x, z) => p.box(0.45, 0.012, 0.45, { at: [x * 0.5 - w / 2 + 0.25, 0.031, z * 0.5 - d / 2 + 0.25], color: c, mat: "glow", boost: 0.14, bevel: 0 })));
  tones.forEach((c, k) => p.move({ at: [0, 0.036, 0] }, (m) => {
    cells(k, (x, z) => {
      m.box(0.45, 0.012, 0.45, { at: [x * 0.5 - w / 2 + 0.25, 0, z * 0.5 - d / 2 + 0.25], color: c, mat: "glow", boost: 0.5, bevel: 0 });
      m.box(0.3, 0.014, 0.3, { at: [x * 0.5 - w / 2 + 0.25, 0, z * 0.5 - d / 2 + 0.25], color: c, mat: "glow", boost: 0.85, bevel: 0 });
    });
  }, (o, t) => { o.position.y = Math.sin(t * 3.1 + k * 2.1) > -0.35 ? 0 : -0.03; }, 0));
  p.halo({ at: [-w * 0.25, 0.3, 0], color: tones[0], size: 3.2, alpha: 0.12 }); p.halo({ at: [w * 0.25, 0.3, 0], color: tones[1], size: 3.2, alpha: 0.12 });
});

/** Festoon bulbs along a catenary; `w` spans X. Poles stand at both ends. */
defineProp("festoon", (p, { w = 6, h = 3, sag = 0.5, poles = true, tones = [0xffd08a] }) => {
  if (poles) p.mirror((s) => { p.post(0.05, h + 0.1, { at: [s * w / 2, 0, 0], color: TEAK_DARK, mat: "satin", seg: 8 }); p.sphere(0.07, { at: [s * w / 2, h + 0.12, 0], color: PAL.gold, mat: "metal", seg: 8 }); });
  const y = (u) => h - sag * (1 - (2 * u) ** 2);
  const pts = Array.from({ length: 13 }, (_, i) => [(i / 12 - 0.5) * w, y(i / 12 - 0.5), 0]);
  p.tube(pts, 0.012, { color: 0x1c1418, steps: 24, seg: 4 });
  const n = Math.round(w * 2.2);
  for (let i = 1; i < n; i += 1) { const u = i / n - 0.5; p.sphere(0.055, { at: [u * w, y(u) - 0.07, 0], color: tones[i % tones.length], mat: "glow", boost: 1.9, seg: 8 }); if (i % 2) p.halo({ at: [u * w, y(u) - 0.07, 0.05], color: tones[i % tones.length], size: 0.75, alpha: 0.4 }); }
});

/** Stone fire pit ringed by a curved sofa open to the north and south. */
defineProp("firePitLounge", (p, { r = 2.1, c = 0xe8d8bc, accent = 0xff7a3c }) => {
  p.lathe([[0.001, 0], [0.8, 0], [0.84, 0.08], [0.8, 0.36], [0.72, 0.4], [0.58, 0.38], [0.52, 0.24], [0.001, 0.22]], { color: 0x5a4a44, grad: 0xb09a84, mat: "matte", seg: 30 });
  for (let i = 0; i < 16; i += 1) { const a = p.rand() * TAU; const q = Math.sqrt(p.rand()) * 0.45; p.blobby(0.1, { at: [Math.cos(a) * q, 0.27, Math.sin(a) * q], color: i % 3 ? 0x2a1c18 : 0xff6a1a, mat: i % 3 ? "matte" : "glow", boost: 1.1 }); }
  for (let k = 0; k < 2; k += 1) p.move({ at: [0, 0.28, 0] }, (m) => { for (let i = 0; i < 6; i += 1) { const a = i * 1.05 + k; flame(m, [Math.cos(a) * 0.24 * (i ? 1 : 0), 0, Math.sin(a) * 0.2 * (i ? 1 : 0)], 1 + m.rand() * 0.9 + (i ? 0 : 0.8)); } }, (o, t) => { o.scale.set(1, 0.85 + Math.sin(t * (7 + k * 2.3) + k) * 0.18, 1); o.rotation.y = Math.sin(t * 1.7 + k * 2) * 0.4 + k; });
  p.mirror((s) => {
    for (let i = 0; i < 5; i += 1) {
      const a = s * (HALF + (i - 2) * 0.36);
      p.group({ at: [Math.sin(a) * r, 0, Math.cos(a) * r], rot: [0, a, 0] }, () => {
        p.block(0.8, 0.28, 0.74, { color: 0x7a5434, mat: "satin", bevel: 0.03, seg: 1 }); p.box(0.76, 0.17, 0.7, { at: [0, 0.36, 0], color: c, mat: "fabric", bevel: 0.07, seg: 2 });
        p.box(0.8, 0.44, 0.2, { at: [0, 0.56, 0.32], rot: [0.12, 0, 0], color: c, mat: "fabric", bevel: 0.08, seg: 2 });
        if (i % 2) pillow(p, [0, 0.62, 0.12], i === 1 ? accent : 0x2fb6b4, { rot: [0.45, 0, 0.1], s: 0.34 });
      });
    }
  });
  p.light({ at: [0, 2.9, 0.4], color: 0xff8a3a, intensity: 12, distance: 7, halo: 0 });
});

/** Pale stone checker round the club pool: `w` by `d` with the pool cut out of it, and a sunburst for the dancers. */
defineProp("clubDeck", (p, { w = 13, d = 18, hole = [1, 2, 11, 8] }) => {
  p.picture(w, d, { key: "club-deck", at: [0, 0.012, 0], rot: [-HALF, 0, 0], res: 1024, lit: true, transparent: true, finish: { roughness: 0.3, envMapIntensity: 1.1 }, draw: (ctx, cw, ch) => {
    const u = cw / w; const tone = ["#c9bfa8", "#e6dcc6", "#bfb49c", "#ddd2ba"];
    for (let y = 0; y < d * 2; y += 1) for (let x = 0; x < w * 2; x += 1) { ctx.fillStyle = tone[((x + y) % 2) + (hash2(x, y, 6) > 0.72 ? 2 : 0)]; ctx.fillRect(x * u / 2, y * u / 2, u / 2 + 0.5, u / 2 + 0.5); ctx.strokeStyle = "rgba(90,76,56,0.3)"; ctx.lineWidth = 1; ctx.strokeRect(x * u / 2, y * u / 2, u / 2, u / 2); }
    ctx.save(); ctx.translate(cw / 2, u * 14.9); ctx.beginPath(); ctx.arc(0, 0, u * 4.2, 0, 7); ctx.clip();
    for (let i = 0; i < 32; i += 1) { ctx.rotate(TAU / 32); ctx.fillStyle = ["#b01424", "#e8d2a0", "#c4303a", "#f4ead4"][i % 4]; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-u * 0.42, -u * 4.3); ctx.lineTo(u * 0.42, -u * 4.3); ctx.fill(); } ctx.restore();
    ctx.strokeStyle = "#f0c05a"; ctx.lineWidth = u * 0.12; ctx.beginPath(); ctx.arc(cw / 2, u * 14.9, u * 4.2, 0, 7); ctx.stroke(); ctx.strokeRect(u * 0.06, u * 0.06, cw - u * 0.12, ch - u * 0.12);
    ctx.clearRect(hole[0] * u, hole[1] * u, hole[2] * u, hole[3] * u);
  } });
});

/** The club's mascot: an inflatable flamingo four and a half metres tall, moored in the middle of the pool. */
defineProp("clubFlamingo", (p) => {
  p.grounding = 0;
  p.move({}, (m) => {
    const pink = { color: 0xff5f98, grad: 0xff9ac0, mat: "gloss" };
    m.torus(1.35, 0.52, { at: [0, 0.26, 0], rot: [HALF, 0, 0], ...pink, seg: 40, tubeSeg: 14 }); m.cyl(1.2, 1.2, 0.12, { at: [0, 0.2, 0], color: 0xfff0f4, mat: "satin", seg: 28 });
    m.torus(1.35, 0.535, { at: [0, 0.26, 0], rot: [HALF, 0, 0], scale: [1, 1, 0.14], color: 0xfff4f6, mat: "gloss", seg: 40, tubeSeg: 14 });
    m.tube([[0, 0.5, 1.35], [0, 1.5, 1.95], [0, 2.7, 1.55], [0, 3.6, 1.1], [0, 4.2, 1.45], [0, 4.0, 2.05]], 0.3, { ...pink, steps: 34, seg: 14 });
    m.sphere(0.5, { at: [0, 4.05, 1.85], scale: [0.86, 0.86, 1.1], ...pink, seg: 20 }); m.sphere(0.32, { at: [0, 3.86, 2.32], scale: [0.72, 0.62, 1.1], color: 0xfff4f0, mat: "gloss", seg: 14 }); m.lathe([[0.001, 0.62], [0.12, 0.46], [0.24, 0.16], [0.24, 0]], { at: [0, 3.76, 2.45], rot: [2.2, 0, 0], color: 0x241820, mat: "gloss", seg: 14 });
    m.mirror((s) => {
      m.sphere(0.1, { at: [s * 0.38, 4.18, 2.05], color: 0xfffaf4, mat: "gloss", seg: 12 }); m.sphere(0.055, { at: [s * 0.44, 4.19, 2.1], color: 0x140c12, mat: "gloss", seg: 10 }); m.tube([[s * 0.38, 4.32, 1.94], [s * 0.44, 4.34, 2.06], [s * 0.42, 4.3, 2.18]], 0.022, { color: 0x140c12, steps: 6 });
      for (let f = 0; f < 3; f += 1) m.sphere(0.8, { at: [s * (1.5 + f * 0.06), 0.95 + f * 0.24, -0.1 - f * 0.42], rot: [0.5 + f * 0.14, 0, s * -0.42], scale: [0.26, 0.62 - f * 0.07, 1.3], color: [0xff4f8c, 0xff72a4, 0xff9ac0][f], mat: "gloss", seg: 16 });
    });
    for (let f = 0; f < 5; f += 1) m.sphere(0.5, { at: [(f - 2) * 0.26, 1.05 + (2 - Math.abs(f - 2)) * 0.2, -1.6], rot: [-0.7, (f - 2) * 0.2, 0], scale: [0.5, 0.26, 1.3], color: f % 2 ? 0xff9ac0 : 0xff4f8c, mat: "gloss", seg: 12 });
    m.mirror((s) => m.box(0.46, 0.27, 0.06, { at: [s * 0.27, 4.2, 2.26], rot: [0.05, s * 0.34, 0], color: 0x0e0b14, mat: "lacquer", bevel: 0.09, seg: 3 })); m.box(0.2, 0.05, 0.05, { at: [0, 4.26, 2.36], color: PAL.goldLight, mat: "metal", bevel: 0.01 });
    for (let i = 0; i < 9; i += 1) { const a = i * 0.698; m.sphere(0.16, { at: [Math.sin(a) * 0.38, 2.75 + Math.cos(a) * 0.06, 1.5 + Math.cos(a) * 0.4], color: [0xffd35a, 0xffffff, 0x4ad8d0][i % 3], mat: "satin", seg: 8 }); }
  }, (o, t) => bob(o, t, 0.14, { stiff: 9, damp: 3, grip: 0.4, tilt: 0.5, drift: 0.12, spin: 0.24 }));
});

/** Arching jets along a pool side: `n` streams leaping `reach` tiles toward +Z. */
defineProp("clubJets", (p, { n = 5, gap = 1.6, reach = 2.6, h = 1.7 }) => {
  p.shadow = false; const x = (i) => (i - (n - 1) / 2) * gap;
  for (let i = 0; i < n; i += 1) p.cyl(0.07, 0.1, 0.12, { at: [x(i), 0.06, 0], color: PAL.goldLight, mat: "metal", seg: 10 });
  // Up at whatever speed reaches `h`, and forward at whatever lands it at `reach`.
  const rise = Math.sqrt(2 * 8.4 * h); const air = (rise + Math.sqrt(rise * rise + 2 * 8.4 * 0.2)) / 8.4;
  p.move({}, () => {}, (o) => {
    if (o.userData.made) return; o.userData.made = true;
    o.add(looseWater("jet", Array.from({ length: n }, (_, i) => ({ at: [x(i), 0.12, 0], give: [rise, reach / air, air] })), 80));
    const m = o.parent.matrixWorld.elements; const turned = Math.abs(m[8]) > 0.7; const wide = (n - 1) * gap;
    seaOf(o)?.pour(m[12] + m[8] * reach, m[14] + m[10] * reach, turned ? 0.1 : wide, turned ? wide : 0.1);
  });
});

const PARTY = [0xff5f98, 0xffd35a, 0x4ad8d0, 0xffffff, 0x9a6aff];
/** Party cannon: a fat striped barrel that coughs foam and paper over the floor every few seconds. */
defineProp("clubCannon", (p, { delay = 0 }) => {
  p.block(0.7, 0.3, 0.7, { color: 0x2a2030, mat: "satin", bevel: 0.05, seg: 1 }); p.mirror((s) => p.box(0.08, 0.5, 0.3, { at: [s * 0.3, 0.5, 0], color: PAL.goldLight, mat: "metal", bevel: 0.02 }));
  p.group({ at: [0, 0.68, 0], rot: [0.7, 0, 0] }, () => { p.lathe([[0.001, -0.3], [0.2, -0.28], [0.22, 0], [0.18, 0.5], [0.24, 0.62], [0.24, 0.68], [0.16, 0.62]], { color: 0xff5f98, mat: "gloss", seg: 20 }); for (const y of [-0.08, 0.14, 0.36]) p.torus(0.215 - y * 0.05, 0.025, { at: [0, y, 0], rot: [HALF, 0, 0], color: 0xfff4e4, mat: "gloss", seg: 20 }); });
  for (let g = 0; g < 3; g += 1) p.move({ at: [0, 1.15, 0.5] }, (m) => { for (let i = 0; i < 20; i += 1) { const a = i * 2.4; const q = Math.sqrt(i / 20) * 0.55; if (g) m.box(0.13, 0.08, 0.012, { at: [Math.cos(a) * q, Math.sin(a) * q * 0.8, (m.rand() - 0.5) * 0.9], rot: [m.rand() * 6, m.rand() * 6, 0], color: PARTY[(i + g) % 5], mat: "satin", bevel: 0 }); else m.sphere(0.07 + m.rand() * 0.07, { at: [Math.cos(a) * q, Math.sin(a) * q, (m.rand() - 0.5) * 0.7], color: 0xffffff, mat: "matte", seg: 7 }); } }, (o, t) => {
    const k = ((t + delay + g * 0.12) % 5) / 2.6; o.visible = k < 1; if (k >= 1) return;
    o.position.set(Math.sin(g * 2) * k * 0.7, k * 3.6 - k * k * 4.6, k * (2.5 + g * 0.5)); o.scale.setScalar((0.25 + k * 1.7) * (1 - Math.max(0, k - 0.8) * 5)); o.rotation.set(k * 2 + g, k * 1.4, k);
  });
});

/** A mirrored pineapple turning over the dance floor, with lamps of its own after dark. */
defineProp("clubPineapple", (p, { y = 3.7 }) => {
  p.grounding = 0; p.shadow = false; p.post(0.012, 2, { at: [0, y + 0.95, 0], color: 0x2a2030, seg: 5 });
  p.move({ at: [0, y, 0] }, (m) => {
    for (let r = 0; r < 9; r += 1) { const v = (r + 0.5) / 9; const q = Math.sin(v * Math.PI) ** 0.6 * 0.52; const n = Math.max(6, Math.round(q * 28)); m.radial(n, q, (i) => { const hot = hash2(i, r, 4); m.box(TAU * q / n * 0.94, 0.125, 0.035, { at: [0, (v - 0.5) * 1.3, 0], color: hot > 0.8 ? 0xffffff : hot > 0.45 ? 0xffd25a : 0xe8a02a, mat: hot > 0.8 ? "glow" : "metal", boost: 1.1, bevel: 0 }); }, { start: r * 0.13 }); }
    m.sphere(0.5, { scale: [0.98, 1.28, 0.98], color: 0xa8701c, mat: "metal", seg: 16 });
    for (let r = 0; r < 3; r += 1) m.radial(7, 0.12 - r * 0.03, () => m.cone(0.07, 0.62 - r * 0.06, { at: [0, 0.85 + r * 0.13, 0.08], rot: [0.75 - r * 0.28, 0, 0], scale: [1, 1, 0.35], color: 0x1f9a5a, grad: 0x8ae06a, mat: "gloss", seg: 6 }), { start: r * 0.45 });
    PARTY.forEach((c, i) => m.beam({ at: [0, -0.3, 0], rot: [Math.cos(i * 1.257) * 0.85, 0, Math.sin(i * 1.257) * 0.85], r0: 0.1, r1: 0.5, h: 6, color: c, alpha: 0.2, night: true }));
    m.halo({ size: 3, color: 0xffd98a, alpha: 0.35 });
  }, (o, t) => { o.rotation.y = t * 0.5; }, 0);
});

/** Ice sculpture of the house swan on a seafood table: shrimp, lobster, lemons and a slow drip. */
defineProp("clubIceSwan", (p) => {
  p.cyl(1.02, 1.02, 0.7, { at: [0, 0.35, 0], color: 0xfff0f4, mat: "fabric", seg: 30 }); for (let i = 0; i < 14; i += 1) p.sphere(0.13, { at: [Math.cos(i * 0.449) * 1.0, 0.68, Math.sin(i * 0.449) * 1.0], scale: [1.2, 0.5, 0.5], rot: [0, -i * 0.449 + HALF, 0], color: 0xff8ab0, mat: "fabric", seg: 8 });
  p.cyl(1.0, 1.0, 0.05, { at: [0, 0.74, 0], color: 0xe8f6fa, mat: "gloss", seg: 30 }); const ice = { color: 0xb8e8f8, grad: 0xf4feff, mat: "gloss" };
  p.sphere(0.4, { at: [0, 1.08, -0.05], scale: [0.85, 0.7, 1.2], ...ice, seg: 12 }); p.tube([[0, 1.1, 0.35], [0, 1.4, 0.6], [0, 1.75, 0.36], [0, 2.0, 0.42], [0, 1.94, 0.6]], 0.085, { ...ice, steps: 18, seg: 7 }); p.cone(0.06, 0.2, { at: [0, 1.87, 0.72], rot: [HALF + 0.5, 0, 0], color: 0xffc060, mat: "gloss", seg: 7 }); p.sphere(0.12, { at: [0, 1.97, 0.55], ...ice, seg: 10 });
  p.mirror((s) => { for (let f = 0; f < 3; f += 1) p.sphere(0.4, { at: [s * (0.36 + f * 0.03), 1.3 + f * 0.13, -0.1 - f * 0.14], rot: [0.5, 0, s * -0.3], scale: [0.16, 0.8, 0.85], ...ice, seg: 9 }); });
  for (let i = 0; i < 26; i += 1) { const a = i * 0.483; const q = 0.72 + (i % 2) * 0.13; p.torus(0.055, 0.026, { at: [Math.cos(a) * q, 0.82, Math.sin(a) * q], rot: [0, -a, 0], arc: 4.2, color: 0xff8a5a, mat: "gloss", seg: 9, tubeSeg: 6 }); }
  for (const a of [0.6, 1.57, 2.5]) { const x = Math.cos(a) * 0.62; const z = Math.sin(a) * 0.62; p.sphere(0.1, { at: [x, 0.85, z], scale: [1.6, 0.7, 0.9], color: 0xe2382a, mat: "gloss", seg: 9 }); p.mirror((s) => p.sphere(0.06, { at: [x + s * 0.12, 0.86, z + 0.14], scale: [0.8, 0.6, 1.4], color: 0xe2382a, mat: "gloss", seg: 7 })); } for (let i = 0; i < 7; i += 1) p.sphere(0.05, { at: [Math.cos(i * 0.9 + 0.2) * 0.5, 0.8, Math.sin(i * 0.9 + 0.2) * 0.5], color: 0xffe04a, seg: 7 });
  p.halo({ at: [0, 1.4, 0.3], color: 0xa8f0ff, size: 2.6, alpha: 0.2 }); p.light({ at: [0, 2.6, 0.9], color: 0xb8f4ff, intensity: 5, distance: 5, halo: 0 });
});

/** Stacked-block game taller than its players, one pull from the end. */
defineProp("clubTower", (p) => {
  p.block(1.2, 0.1, 1.2, { color: 0xff5f98, mat: "satin", bevel: 0.03, seg: 1 });
  for (let r = 0; r < 12; r += 1) for (let i = 0; i < 3; i += 1) { if ((r * 3 + i * 5) % 7 === 2) continue; const q = (i - 1) * 0.24 + (hash2(r, i, 8) - 0.5) * 0.03; p.box(r % 2 ? 0.22 : 0.7, 0.13, r % 2 ? 0.7 : 0.22, { at: [(r % 2 ? q : 0) + Math.sin(r * 0.7) * 0.02, 0.17 + r * 0.135, r % 2 ? 0 : q], rot: [0, (hash2(i, r, 2) - 0.5) * 0.05, 0], color: [0xf2dcb0, 0xe4c48c, 0xffb0c8, 0xbfeae4][(r + i * 2) % 4], mat: "satin", bevel: 0.012, seg: 1 }); }
  for (const [x, z, r] of [[0.75, 0.3, 0.4], [-0.6, 0.62, 1.2], [0.5, 0.75, 2.3]]) p.box(0.7, 0.13, 0.22, { at: [x, 0.07, z], rot: [0, r, 0], color: 0xf2dcb0, mat: "satin", bevel: 0.012, seg: 1 });
});

/** Clam-shell lounge for people who are on a list: ribbed shell back, velvet, a bucket on ice. */
defineProp("clubShell", (p, { c = 0xff9ab8 }) => {
  p.lathe([[0.001, 0], [1.05, 0], [1.12, 0.12], [1.08, 0.32], [0.001, 0.32]], { color: 0xfff0e4, mat: "gloss", seg: 30 }); p.torus(1.09, 0.03, { at: [0, 0.18, 0], rot: [HALF, 0, 0], color: PAL.goldLight, mat: "metal", seg: 34 }); p.lathe([[0.001, 0.52], [0.92, 0.5], [1.0, 0.42], [1.0, 0.32]], { color: 0xff6f9c, mat: "fabric", seg: 30 });
  for (let i = 0; i < 9; i += 1) { const a = (i - 4) * 0.3; const l = 1.72 - Math.abs(i - 4) * 0.09; p.group({ at: [0, 0.3, -0.62], rot: [-0.3, 0, 0] }, () => p.group({ rot: [0, 0, -a] }, () => { p.sphere(0.5, { at: [0, l * 0.5, -0.03], scale: [0.42, l, 0.3], color: c, grad: 0xfff4ec, mat: "gloss", seg: 14 }); })); }
  for (const [x, r, col] of [[-0.5, 0.5, 0xffd35a], [0, 0, 0xfff4e4], [0.5, -0.5, 0x4ad8d0]]) pillow(p, [x, 0.7, -0.42], col, { rot: [-0.45, r, 0] }); p.sphere(0.13, { at: [0, 0.68, -0.05], color: 0xfffaf4, mat: "gloss", seg: 14 });
  p.lathe([[0.001, 0], [0.12, 0], [0.16, 0.26], [0.17, 0.28], [0.14, 0.27], [0.001, 0.2]], { at: [0.55, 0.51, 0.42], color: PAL.chrome, mat: "metal", seg: 16 }); p.cyl(0.035, 0.045, 0.3, { at: [0.57, 0.8, 0.42], rot: [0, 0, -0.35], color: 0x1f5a3a, mat: "gloss", seg: 10 }); p.cyl(0.02, 0.03, 0.12, { at: [0.64, 0.97, 0.42], rot: [0, 0, -0.35], color: PAL.goldLight, mat: "metal", seg: 8 });
  p.halo({ at: [0, 1.1, -0.2], color: 0xff9ac8, size: 2.6, alpha: 0.16 });
});

// ─── Night rave ────────────────────────────────────────────────────────────

function truss(p, a, b, s = 0.22) {
  const [ax, ay, az] = a; const len = Math.hypot(b[0] - ax, b[1] - ay, b[2] - az); const upright = Math.abs(b[1] - ay) > len * 0.9;
  p.group({ at: [(ax + b[0]) / 2, (ay + b[1]) / 2, (az + b[2]) / 2], rot: upright ? [0, 0, 0] : [0, 0, HALF] }, () => {
    for (const x of [-1, 1]) for (const z of [-1, 1]) p.cyl(0.028, 0.028, len, { at: [x * s, 0, z * s], color: PAL.steel, mat: "brushed", seg: 6 });
    const n = Math.round(len / 0.5);
    for (let i = 0; i < n; i += 1) { const y = -len / 2 + (i + 0.5) * (len / n); const f = i % 2 ? 1 : -1; for (const z of [-1, 1]) { p.box(0.024, 0.62, 0.024, { at: [0, y, z * s], rot: [0, 0, f * 0.72], color: PAL.chrome, mat: "brushed", bevel: 0 }); p.box(0.024, 0.62, 0.024, { at: [z * s, y, 0], rot: [f * 0.72, 0, 0], color: PAL.chrome, mat: "brushed", bevel: 0 }); } }
  });
}

function moonlight(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h); for (const [o, c] of [[0, "#12063a"], [0.42, "#5a1a8a"], [0.62, "#ff4f9a"], [0.64, "#1a2a7a"], [1, "#0a1040"]]) g.addColorStop(o, c); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i += 1) { ctx.fillStyle = `rgba(255,255,255,${0.3 + hash2(i, 3) * 0.7})`; ctx.fillRect(hash2(i, 1) * w, hash2(i, 2) * h * 0.5, 2, 2); }
  const r = h * 0.3; const cy = h * 0.4;
  const m = ctx.createRadialGradient(w / 2, cy, r * 0.3, w / 2, cy, r * 2.2); m.addColorStop(0, "rgba(255,230,200,0.75)"); m.addColorStop(1, "rgba(255,120,200,0)"); ctx.fillStyle = m; ctx.fillRect(0, 0, w, h);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, h * 0.63); ctx.clip();
  const mg = ctx.createLinearGradient(0, cy - r, 0, cy + r); mg.addColorStop(0, "#fff6dc"); mg.addColorStop(1, "#ff9ac0"); ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(w / 2, cy, r, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(200,90,160,0.35)"; for (const [x, y, q] of [[-0.35, -0.25, 0.2], [0.3, 0.1, 0.28], [-0.1, 0.45, 0.16], [0.1, -0.5, 0.12]]) { ctx.beginPath(); ctx.arc(w / 2 + x * r, cy + y * r, q * r, 0, 7); ctx.fill(); }
  ctx.restore();
  for (let i = 0; i < 22; i += 1) { const y = h * (0.65 + i * 0.016); const s = w * (0.08 + i * 0.012) * (0.6 + hash2(i, 8) * 0.8); ctx.fillStyle = `rgba(255,${190 + i * 2},210,${0.85 - i * 0.03})`; ctx.fillRect(w / 2 - s / 2 + (hash2(i, 9) - 0.5) * 30, y, s, 2.5); }
  ctx.strokeStyle = ctx.fillStyle = "#0c0426"; ctx.lineCap = "round";
  for (const [x, s, l] of [[0.07, 1, 1], [0.17, 0.75, 1], [0.93, 1.05, -1], [0.84, 0.78, -1]]) {
    const tx = x * w + l * s * 26; const ty = h * (0.95 - 0.68 * s); ctx.lineWidth = 9 * s; ctx.beginPath(); ctx.moveTo(x * w, h); ctx.quadraticCurveTo(x * w + l * 2, h * 0.6, tx, ty); ctx.stroke();
    ctx.lineWidth = 6 * s; for (let k = 0; k < 8; k += 1) { const a = Math.PI * (1.02 + k * 0.137); const q = 62 * s; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx + Math.cos(a) * q * 0.7, ty + Math.sin(a) * q * 0.8, tx + Math.cos(a) * q, ty + Math.sin(a) * q * 0.35 + q * 0.35); ctx.stroke(); }
  }
  ctx.fillStyle = "#4a1a7a"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.shadowColor = "#fff4ff"; ctx.shadowBlur = 14; ctx.font = `${h * 0.17}px ${FONT_SCRIPT}`; ctx.fillText("Moonlight", w / 2, h * 0.47); ctx.shadowBlur = 0;
}

/** The rave's landmark: a cratered moon rising inside four lit arches, with LED wings, flames and smoke either side. */
defineProp("raveStage", (p, { w = 17 }) => {
  p.grounding = 0; const cy = 0.6;
  p.block(w + 1.4, 0.5, 1.3, { at: [0, 0, 0], color: 0x15121a, mat: "satin", bevel: 0.04, seg: 1 }); p.box(w + 1.4, 0.05, 0.05, { at: [0, 0.46, 0.68], color: 0xff4fa8, mat: "glow", boost: 1.9, bevel: 0 });
  for (let i = 0; i < 24; i += 1) p.box(0.36, 0.24, 0.03, { at: [(i - 11.5) * 0.76, 0.24, 0.66], color: [0xff4fb8, 0x35e0ff, 0x9a5aff][i % 3], mat: "glow", boost: 0.7, bevel: 0 });
  // Arches, near to far, in the colours of the sky an hour before sunrise.
  [[3.05, 0xff5ac0], [3.95, 0xb45aff], [4.85, 0x4a8aff], [5.75, 0x35e8e0]].forEach(([r, c], i) => { p.torus(r, 0.15, { at: [0, cy, 0.16 - i * 0.14], arc: Math.PI, color: 0x17131f, mat: "satin", seg: 60, tubeSeg: 8 }); p.torus(r, 0.07, { at: [0, cy, 0.3 - i * 0.14], arc: Math.PI, color: c, mat: "glow", boost: 1.25, seg: 60, tubeSeg: 6 }); for (let k = 0; k <= 18; k += 1) { const a = k * Math.PI / 18; p.sphere(0.07, { at: [Math.cos(a) * (r + 0.24), cy + Math.sin(a) * (r + 0.24), 0.2 - i * 0.14], color: 0xfff0d8, mat: "glow", boost: 1.6, seg: 6 }); } });
  p.move({ at: [0, cy, 0.42] }, (m) => m.torus(1, 0.016, { arc: Math.PI, color: 0xffd8f4, mat: "glow", boost: 0.95, seg: 60, tubeSeg: 6 }), (o, t) => { const k = (t * 0.9) % 1; o.scale.set(2.4 + k * 3.6, 2.4 + k * 3.6, 1); o.visible = k < 0.92; }, 0.5);
  // The moon turns once a song.
  p.move({ at: [0, 3.05, 0.1] }, (m) => {
    const geo = new SphereGeometry(2.2, 56, 40); const pos = geo.attributes.position; const pits = Array.from({ length: 26 }, (_, i) => { const y = 1 - 2 * (i + 0.5) / 26; const a = i * 2.4; const q = Math.sqrt(1 - y * y); return [Math.cos(a) * q, y, Math.sin(a) * q, 0.14 + hash2(i, 4) * 0.26]; });
    for (let i = 0; i < pos.count; i += 1) { const x = pos.getX(i) / 2.2; const y = pos.getY(i) / 2.2; const z = pos.getZ(i) / 2.2; let k = 1 + (fbm(x * 3 + 5, y * 3 + z * 2, { octaves: 3, seed: 4 }) - 0.5) * 0.04; for (const [a, b, c, r] of pits) { const d = Math.hypot(x - a, y - b, z - c) / r; if (d < 1.3) k += d < 0.85 ? -0.085 * (1 - (d / 0.85) ** 4) : 0.03 * (1 - Math.abs(d - 1.05) / 0.25); } pos.setXYZ(i, x * 2.2 * k, y * 2.2 * k, z * 2.2 * k); }
    geo.computeVertexNormals(); m.add(geo, { color: 0xd8a8cc, grad: 0xf4dcd4, mat: "matte" });
  }, (o, t) => { o.rotation.set(0.2, t * 0.09, 0.15); });
  p.halo({ at: [0, 3.1, -2.4], color: 0xff8ad8, size: 11, alpha: 0.36 }); p.light({ at: [2.6, 5.4, 3.4], color: 0xffd8ec, intensity: 9, distance: 7, halo: 0 });
  // Screens on the wings, sea on both, moonrise across them.
  p.mirror((s) => { p.group({ at: [s * 8.4, 0, 0.5], rot: [0, s * -0.32, 0] }, () => { p.box(3.5, 4.1, 0.2, { at: [0, 2.7, -0.12], color: 0x0c0a12, mat: "satin", bevel: 0.04, seg: 1 }); p.picture(3.2, 3.8, { key: `rave-wing-${s}`, at: [0, 2.7, 0], res: 512, boost: 1.05, draw: (ctx, cw, ch) => { ctx.save(); ctx.translate(s > 0 ? -cw * 1.35 : 0, 0); moonlight(ctx, cw * 2.35, ch); ctx.restore(); } }); truss(p, [-1.95, 0, 0], [-1.95, 5.4, 0], 0.16); truss(p, [1.95, 0, 0], [1.95, 5.4, 0], 0.16); truss(p, [-1.95, 5.3, 0], [1.95, 5.3, 0], 0.16); }); });
  for (let k = 0; k < 3; k += 1) p.move({ at: [0, 0.5, 0.55] }, (m) => m.mirror((s) => { for (let i = k; i < 18; i += 3) { const bar = 0.5 + 0.9 * hash2(i, 5); m.box(0.12, bar, 0.03, { at: [s * (6.9 + i * 0.17), bar / 2 + 0.35, 0.3 - Math.abs(i - 9) * 0.012], color: 0xff3fa8, grad: 0x35e0ff, mat: "glow", boost: 1.1, bevel: 0 }); } }), (o, t) => { o.scale.y = 0.45 + 0.55 * Math.abs(Math.sin(t * (4.2 + k * 0.7) + k * 1.9)); }, 1);
  // Moving heads: four hung off the wings, six standing on the lip.
  const tones = [0xff4fb8, 0x4ae0ff, 0xa06aff, 0xffc04a, 0x4affb0];
  for (let i = 0; i < 10; i += 1) {
    const hung = i < 4; const x = hung ? [-9.4, -7.2, 7.2, 9.4][i] : (i - 6.5) * 2.1; const c = tones[i % 5]; const at = hung ? [x, 5.0, 0.6] : [x, 0.8, 0.45];
    p.cyl(0.13, 0.16, 0.3, { at: [at[0], at[1] + (hung ? 0.14 : -0.14), at[2]], color: 0x1c1824, mat: "satin", seg: 12 }); p.sphere(0.12, { at, color: c, mat: "glow", boost: 2.4, seg: 10 }); p.halo({ at: [at[0], at[1], at[2] + 0.15], color: c, size: 1.9, alpha: 0.5 });
    p.move({ at, rot: [hung ? -0.75 : -2.75, 0, 0] }, (m) => m.beam({ r0: 0.09, r1: hung ? 1 : 0.75, h: hung ? 8.5 : 10, color: c, alpha: hung ? 0.34 : 0.3 }), (o, t) => { o.rotation.z = Math.sin(t * 0.9 + i * 1.3) * 0.44; o.rotation.x = (hung ? -0.75 : -2.7) + Math.sin(t * 0.6 + i) * 0.2; }, 0);
  }
  p.light({ at: [-w * 0.34, 3.4, 3.6], color: 0xff4fb8, intensity: 16, distance: 10, halo: 0 }); p.light({ at: [w * 0.34, 3.4, 3.6], color: 0x4ad0ff, intensity: 16, distance: 10, halo: 0 });
});

/** Flame jet and cold smoke on the stage lip: fire on the drop, a white column in between. */
defineProp("raveJet", (p, { delay = 0 }) => {
  p.block(0.42, 0.34, 0.42, { color: 0x1c1824, mat: "satin", bevel: 0.04, seg: 1 }); p.cyl(0.09, 0.12, 0.16, { at: [0, 0.4, 0], color: PAL.steel, mat: "metal", seg: 10 });
  p.move({ at: [0, 0.44, 0] }, (m) => { m.lathe([[0.05, 0], [0.2, 0.5], [0.26, 1.1], [0.15, 1.9], [0.001, 2.6]], { color: 0xff6a1a, grad: 0xffb03a, mat: "glow", boost: 1.3, seg: 10 }); m.lathe([[0.03, 0], [0.12, 0.4], [0.15, 0.9], [0.001, 1.8]], { at: [0, 0, 0.1], color: 0xfff0a0, mat: "glow", boost: 1.7, seg: 8 }); m.halo({ at: [0, 1.2, 0.2], color: 0xff8a2a, size: 4.2, alpha: 0.6 }); }, (o, t) => { const k = (t + delay) % 6; const q = k < 1 ? Math.sin(k * Math.PI) ** 0.5 : 0; o.visible = q > 0.02; o.scale.set(0.8 + Math.sin(t * 31) * 0.15, q * (0.9 + Math.sin(t * 23) * 0.12) + 0.001, 0.8 + Math.sin(t * 27) * 0.15); }, 7.5 - delay);
  for (let i = 0; i < 3; i += 1) p.move({}, (m) => puff(m, 1.6, { a: 0.2, c: 0xd8e8ff, rot: [-0.4, 0, 0] }), (o, t) => { const k = (((t + delay + 3) % 6) - i * 0.12) / 1.7; o.visible = k > 0 && k < 1; if (o.visible) { o.position.set(Math.sin(i * 2) * k * 0.4, 0.6 + k * 3.2, 0.1); o.scale.setScalar((0.35 + k * 1.5) * (1 - k ** 3)); } }, 7.5 - delay);
});

/** Lasers from one box: `n` hair-thin blades that open, close and roll over the heads of the crowd. */
defineProp("laserFan", (p, { c = 0x4aff9a, n = 6, len = 26 }) => {
  p.shadow = false; p.grounding = 0;
  p.box(0.4, 0.3, 0.4, { color: 0x15121a, mat: "satin", seg: 1 }); p.box(0.28, 0.06, 0.03, { at: [0, 0, 0.21], color: c, mat: "glow", boost: 2.2, bevel: 0 }); p.halo({ at: [0, 0, 0.3], color: c, size: 1.6, alpha: 0.6 });
  for (const s of [-1, 1]) p.move({ at: [0, 0, 0.15] }, (m) => { for (let i = 0; i < n; i += 1) m.beam({ rot: [-HALF, 0, s * (i + 0.5) * 0.075], r0: 0.012, r1: 0.05, h: len, color: c, alpha: 0.6 }); }, (o, t) => { o.rotation.y = s * (0.05 + 0.34 * Math.sin(t * 0.8) ** 2); o.rotation.x = -0.02 + Math.sin(t * 0.5) * 0.1; }, 1);
});

/** A lit sea creature on a pole, held up by somebody who will not see the show: `kind` jelly, squid or fish. */
defineProp("ravePuppet", (p, { kind = "jelly", c = 0xff5ac0, c2 = 0x5ae8ff, h = 3.1 }) => {
  p.sphere(0.34, { scale: [1.3, 0.4, 1.3], to: HALF, color: 0xa88a62, mat: "matte", seg: 14 }); p.post(0.035, h, { color: BAMBOO, mat: "satin", seg: 8 });
  for (let i = 0; i < 14; i += 1) p.torus(0.042, 0.012, { at: [0, 0.25 + i * 0.15, 0], rot: [HALF + 0.35, 0, 0], color: i % 2 ? c : c2, mat: "glow", boost: 1.3, seg: 10, tubeSeg: 4 });
  p.move({ at: [0, h, 0] }, (m) => {
    if (kind === "fish") {
      m.sphere(0.6, { scale: [1.25, 0.8, 0.5], color: c, grad: c2, mat: "glow", boost: 0.85, seg: 18 }); m.extrude([[-0.6, 0], [-1.25, 0.5], [-1.1, 0], [-1.25, -0.5]], 0.06, { color: c2, mat: "glow", boost: 1 }); m.extrude([[-0.35, 0.4], [0.3, 0.44], [-0.3, 0.85]], 0.05, { color: c2, mat: "glow", boost: 1 });
      for (let i = 0; i < 4; i += 1) m.torus(0.44 - Math.abs(i - 1) * 0.05, 0.02, { at: [-0.3 + i * 0.22, 0, 0], rot: [0, HALF, 0], scale: [0.72, 1, 1], color: 0xffffff, mat: "glow", boost: 1.2, seg: 20, tubeSeg: 4 }); m.mirror((s) => { m.sphere(0.12, { at: [0.48, 0.1, s * 0.2], color: 0xffffff, mat: "glow", boost: 1.4, seg: 10 }); m.sphere(0.06, { at: [0.52, 0.1, s * 0.29], color: 0x140c22, seg: 8 }); });
    } else {
      const tall = kind === "squid"; m.lathe(tall ? [[0.4, 0], [0.42, 0.3], [0.34, 0.8], [0.16, 1.25], [0.001, 1.4]] : [[0.66, -0.04], [0.7, 0.12], [0.58, 0.42], [0.3, 0.64], [0.001, 0.7]], { color: c, grad: c2, mat: "glow", boost: 0.8, seg: 24 });
      for (let i = 0; i < 8; i += 1) { const a = i * 0.785; m.tube([[Math.cos(a) * 0.05, tall ? 1.38 : 0.7, Math.sin(a) * 0.05], [Math.cos(a) * (tall ? 0.36 : 0.52), tall ? 0.8 : 0.5, Math.sin(a) * (tall ? 0.36 : 0.52)], [Math.cos(a) * (tall ? 0.43 : 0.71), 0.08, Math.sin(a) * (tall ? 0.43 : 0.71)]], 0.018, { color: 0xffffff, mat: "glow", boost: 1.5, steps: 8, seg: 4 }); }
      if (tall) m.mirror((s) => { m.sphere(0.15, { at: [s * 0.2, 0.32, 0.34], color: 0xffffff, mat: "glow", boost: 1.3, seg: 12 }); m.sphere(0.07, { at: [s * 0.2, 0.32, 0.47], color: 0x140c22, seg: 8 }); m.extrude([[0, 1.1], [s * 0.6, 0.85], [0, 0.7]], 0.05, { color: c2, mat: "glow", boost: 1 }); });
    }
    m.halo({ at: [0, 0.3, 0.3], color: c, size: 3.4, alpha: 0.35 });
  }, (o, t, i) => { o.rotation.z = Math.sin(t * 1.6 + i) * 0.13; o.position.y = Math.abs(Math.sin(t * 3.2 + i)) * 0.12; });
  if (kind !== "fish") p.move({ at: [0, h, 0] }, (m) => { for (let i = 0; i < 10; i += 1) { const a = i * 0.628; const l = 1 + (i % 3) * 0.3; const q = kind === "squid" ? 0.32 : 0.56; m.tube([[Math.cos(a) * q, 0, Math.sin(a) * q], [Math.cos(a) * q * 1.3, -l * 0.35, Math.sin(a) * q * 1.3], [Math.cos(a) * q * 0.9, -l * 0.7, Math.sin(a) * q * 0.9], [Math.cos(a) * q * 1.25, -l, Math.sin(a) * q * 1.25]], 0.028, { color: i % 2 ? c : c2, mat: "glow", boost: 1.1, steps: 12, seg: 5 }); } }, (o, t, i) => { o.position.y = Math.abs(Math.sin(t * 3.2 + i)) * 0.12; o.rotation.set(Math.sin(t * 1.9 + i) * 0.14, Math.sin(t * 0.8 + i) * 0.5, Math.cos(t * 1.6 + i) * 0.14); });
});

/** Big glowing ball kept in the air by the crowd: hops along `span` tiles of X. */
defineProp("raveOrb", (p, { c = 0xff5ac0, r = 0.55, span = 6, phase = 0 }) => {
  p.grounding = 0; p.shadow = false;
  p.move({}, (m) => { m.sphere(r, { color: c, mat: "glow", boost: 0.85, seg: 22 }); for (let i = 0; i < 3; i += 1) m.torus(r * 1.005, 0.02, { rot: [0, i * 1.047, 0], color: 0xffffff, mat: "glow", boost: 1.3, seg: 26, tubeSeg: 4 }); m.halo({ color: c, size: r * 6, alpha: 0.42 }); }, (o, t) => { const k = t * 0.42 + phase; const hop = k % 1; o.position.set(Math.sin(k * 0.9 + phase) * span * 0.5, 2.3 + 4 * hop * (1 - hop) * 1.7, Math.cos(k * 0.6) * 1.4); o.rotation.set(t * 0.9, t * 0.4, 0); });
});

/** LED cube to dance on. */
defineProp("ravePodium", (p, { c = 0x35e0ff, k = 0 }) => {
  p.block(1.3, 0.62, 1.3, { color: 0x14111c, mat: "gloss", bevel: 0.05, seg: 1 }); p.box(1.22, 0.02, 1.22, { at: [0, 0.625, 0], color: 0x2a2440, mat: "gloss", bevel: 0 });
  for (let f = 0; f < 4; f += 1) p.group({ rot: [0, f * HALF, 0] }, () => { p.mirror((s) => p.box(0.04, 0.6, 0.04, { at: [s * 0.65, 0.31, 0.65], color: c, mat: "glow", boost: 1.8, bevel: 0 })); p.box(1.3, 0.04, 0.04, { at: [0, 0.61, 0.65], color: c, mat: "glow", boost: 1.8, bevel: 0 }); for (let i = 0; i < 15; i += 1) p.box(0.18, 0.12, 0.01, { at: [((i % 5) - 2) * 0.23, 0.14 + Math.floor(i / 5) * 0.16, 0.655], color: [0xff4fb8, c, 0x9a5aff, 0x241a3a][Math.floor(hash2(i + k, f, 9) * 4)], mat: "glow", boost: 0.8, bevel: 0 }); });
  p.halo({ at: [0, 0.5, 0.8], color: c, size: 2.2, alpha: 0.3 });
});

/** Light wands for a stretch of crowd: pairs held up at `spots` [x, z], swinging on the beat. */
defineProp("raveWands", (p, { spots = [] }) => {
  p.grounding = 0; p.shadow = false; const tones = [0x5affc0, 0xff5ac8, 0x5ad0ff, 0xffe05a];
  for (let g = 0; g < 3; g += 1) p.move({ at: [0, 1.72, 0] }, (m) => spots.forEach(([x, z], i) => { if (i % 3 !== g) return; const c = tones[i % 4]; m.mirror((s) => { m.capsule(0.032, 0.34, { at: [x + s * 0.34, 0.2, z], rot: [0, 0, s * -0.35], color: c, mat: "glow", boost: 1.5, seg: 6 }); }); m.halo({ at: [x, 0.3, z + 0.1], color: c, size: 1.5, alpha: 0.3 }); }), (o, t) => { o.position.x = Math.sin(t * 3.2 + g * 2.1) * 0.12; o.position.y = Math.abs(Math.cos(t * 3.2 + g)) * 0.1; });
});

/** The pier's big wheel, lit rim to hub, turning beyond the wall. */
defineProp("raveWheel", (p, { r = 6.4 }) => {
  p.grounding = 0; p.shadow = false;
  for (const z of [-0.9, 0.9]) p.mirror((s) => p.tube([[0, r + 1.4, z * 0.6], [s * r * 0.5, 0, z * 1.5]], 0.16, { color: 0xd8d0ea, mat: "satin", steps: 2, seg: 8 }));
  p.move({ at: [0, r + 1.4, 0] }, (m) => {
    for (const z of [-0.5, 0.5]) { m.torus(r, 0.07, { at: [0, 0, z], color: 0xff5ac0, mat: "glow", boost: 1.2, seg: 60, tubeSeg: 5 }); m.torus(r * 0.62, 0.05, { at: [0, 0, z], color: 0x35e0ff, mat: "glow", boost: 1.2, seg: 44, tubeSeg: 5 }); }
    for (let i = 0; i < 16; i += 1) { const a = i * TAU / 16; m.box(0.05, r * 2, 0.05, { at: [0, 0, i % 2 ? 0.5 : -0.5], rot: [0, 0, a / 2], color: 0xc8c0e0, mat: "satin", bevel: 0 }); for (let k = 2; k < 8; k += 1) m.sphere(0.09, { at: [Math.cos(a) * r * k / 8, Math.sin(a) * r * k / 8, 0.56], color: k % 2 ? 0xffe0a0 : 0xffffff, mat: "glow", boost: 1.5, seg: 5 }); m.sphere(0.42, { at: [Math.cos(a) * r, Math.sin(a) * r, 0], color: [0xff5ac0, 0x35e0ff, 0xffd05a, 0x9a5aff][i % 4], mat: "glow", boost: 0.8, seg: 10 }); }
    m.sphere(0.5, { scale: [1, 1, 1.6], color: 0xffd05a, mat: "glow", boost: 1.3, seg: 12 }); m.halo({ at: [0, 0, 0.8], color: 0xff8ad0, size: 11, alpha: 0.2 });
  }, (o, t) => { o.rotation.z = t * 0.12; });
});

/** Coloured stage light drifting over the ground. */
defineProp("lightPools", (p, { w = 16, d = 10, tones = [0xff4fb8, 0x35e0ff, 0x9a5aff, 0xffc04a, 0x4affb0] }) => {
  tones.forEach((c, i) => p.move({ at: [0, 0.03 + i * 0.004, 0] }, (m) => m.picture(4.6, 3.8, {
    key: `lightpool-${c}`, rot: [-HALF, 0, 0], res: 128, transparent: true,
    draw: (ctx, cw, ch) => {
      const g = ctx.createRadialGradient(cw / 2, ch / 2, 0, cw / 2, ch / 2, ch / 2);
      g.addColorStop(0, css(c, 0.42)); g.addColorStop(0.6, css(c, 0.26)); g.addColorStop(1, css(c, 0)); ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
      ctx.strokeStyle = "rgba(255,255,255,0.28)"; ctx.lineWidth = 3; for (let k = 0; k < 6; k += 1) { ctx.beginPath(); ctx.arc(cw / 2, ch / 2, ch * 0.3, k * 1.05, k * 1.05 + 0.6); ctx.stroke(); }
    },
  }), (o, t) => { o.position.x = Math.sin(t * 0.5 + i * 2.3) * (w / 2 - 1.6); o.position.z = Math.cos(t * 0.37 + i * 1.7) * (d / 2 - 1.4); o.rotation.y = t * 0.6 + i; }, 0));
});

/** Festival totem for finding your friends: a lit shape on a wrapped pole. */
defineProp("raveTotem", (p, { kind = "moon" }) => {
  const c = { moon: 0xffe6a0, star: 0xff5ac0, ray: 0x4ae0ff }[kind];
  p.sphere(0.3, { scale: [1.3, 0.4, 1.3], to: HALF, color: 0xa88a62, mat: "matte", seg: 14 });
  p.post(0.035, 2.0, { color: BAMBOO, mat: "satin", seg: 8 });
  for (let i = 0; i < 12; i += 1) p.torus(0.042, 0.012, { at: [0, 0.25 + i * 0.14, 0], rot: [HALF + 0.35, 0, 0], color: i % 2 ? c : 0x9a5aff, mat: "glow", boost: 1.3, seg: 10, tubeSeg: 4 });
  const outline = {
    moon: Array.from({ length: 25 }, (_, i) => (i < 15 ? [Math.cos(0.7 + i * 0.349) * 0.42, Math.sin(0.7 + i * 0.349) * 0.42] : [0.17 + Math.cos(5.3 - (i - 15) * 0.42) * 0.31, Math.sin(5.3 - (i - 15) * 0.42) * 0.31])),
    star: Array.from({ length: 10 }, (_, i) => [Math.sin(i * Math.PI / 5) * (i % 2 ? 0.2 : 0.46), Math.cos(i * Math.PI / 5) * (i % 2 ? 0.2 : 0.46)]),
    ray: [[0, 0.32], [0.18, 0.24], [0.56, -0.04], [0.2, -0.12], [0.04, -0.24], [0, -0.62], [-0.04, -0.24], [-0.2, -0.12], [-0.56, -0.04], [-0.18, 0.24]],
  }[kind];
  p.extrude(outline, 0.07, { at: [0, 2.3, 0], color: c, mat: "glow", boost: 1.15 });
  p.tube(outline.map(([x, y]) => [x * 1.14, 2.3 + y * 1.14, 0]), 0.016, { closed: true, tension: 0.1, color: 0xffffff, mat: "glow", boost: 1.6, steps: 60, seg: 5 });
  p.mirror((s) => p.tube([[s * 0.1, 1.95, 0], [s * 0.24, 1.6, 0.05], [s * 0.18, 1.3, 0.1]], 0.02, { color: s > 0 ? 0xff5ac0 : 0x4ae0ff, mat: "fabric" }));
  p.halo({ at: [0, 2.3, 0.2], color: c, size: 2.2, alpha: 0.35 });
});

/** Glow sticks planted in the sand around a bucket of spares. */
defineProp("glowSticks", (p, { n = 9 }) => {
  p.cyl(0.24, 0.18, 0.34, { at: [0, 0.17, 0], color: 0x7a8290, mat: "brushed", seg: 18 }); p.torus(0.24, 0.018, { at: [0, 0.34, 0], rot: [HALF, 0, 0], color: PAL.chrome, mat: "metal", seg: 18 });
  const tones = [0xff3fb0, 0x3affd0, 0xffe04a, 0x5a9aff];
  for (let i = 0; i < 9; i += 1) p.capsule(0.022, 0.34, { at: [Math.cos(i * 0.7) * 0.11, 0.44, Math.sin(i * 0.7) * 0.11], rot: [Math.sin(i * 0.7) * 0.4, 0, -Math.cos(i * 0.7) * 0.4], color: tones[i % 4], mat: "glow", boost: 1.7, seg: 6 });
  for (let i = 0; i < n; i += 1) { const a = i * 2.4; const r = 0.5 + p.rand() * 0.5; p.capsule(0.02, 0.26, { at: [Math.cos(a) * r, 0.14, Math.sin(a) * r], rot: [(p.rand() - 0.5) * 0.7, 0, (p.rand() - 0.5) * 0.7], color: tones[i % 4], mat: "glow", boost: 1.7, seg: 6 }); if (i % 2) p.halo({ at: [Math.cos(a) * r, 0.18, Math.sin(a) * r], color: tones[i % 4], size: 0.7, alpha: 0.35 }); }
  p.halo({ at: [0, 0.5, 0.1], color: 0x9affe0, size: 1.5, alpha: 0.3 });
});

/** Curved neon bar for the night beach, customers on +Z. Counter and back shelf fill 2 tiles about the origin. */
defineProp("neonBar", (p, { w = 4, c = 0xff4fb8, c2 = 0x35e0ff }) => p.group({ at: [0, 0, 0.48] }, () => {
  p.block(w, 0.95, 0.6, { color: 0x17102a, mat: "gloss", bevel: 0.05, seg: 1 });
  for (let i = 0; i < 4; i += 1) p.box(w - 0.1, 0.035, 0.03, { at: [0, 0.16 + i * 0.19, 0.31], color: i % 2 ? c2 : c, mat: "glow", boost: 1.5, bevel: 0 });
  p.box(w + 0.16, 0.08, 0.8, { at: [0, 0.99, 0.04], color: 0x9a7af0, mat: "lacquer", bevel: 0.03, seg: 1 }); p.box(w + 0.1, 0.02, 0.02, { at: [0, 0.94, 0.45], color: c2, mat: "glow", boost: 1.8, bevel: 0 });
  for (let i = 0; i < w * 2.4; i += 1) p.cyl(0.045, 0.036, 0.14, { at: [-w / 2 + 0.3 + i * 0.4, 1.1, 0.1 + (i % 3) * 0.1], color: [c, c2, 0xffe04a, 0x7affb0][i % 4], mat: "glow", boost: 0.8, seg: 10 });
  p.block(w - 0.4, 1.5, 0.3, { at: [0, 0, -1.25], color: 0x120c1e, mat: "satin", seg: 1 }); p.box(w - 0.6, 0.6, 0.02, { at: [0, 1.15, -1.09], color: c2, grad: c, mat: "glow", boost: 0.55, bevel: 0 });
  for (let i = 0; i < w * 5; i += 1) { const h = 0.22 + p.rand() * 0.12; p.cyl(0.04, 0.042, h, { at: [-w / 2 + 0.36 + i * 0.19, 0.88 + h / 2, -1.02], color: [0x7a5af0, 0xf25c8a, 0x3ad0e0, 0xf0d060][Math.floor(p.rand() * 4)], mat: "gloss", seg: 8 }); }
  p.mirror((s) => { p.post(0.045, 2.5, { at: [s * (w / 2 + 0.05), 0, -1.2], color: BAMBOO, seg: 8 }); p.post(0.045, 2.5, { at: [s * (w / 2 + 0.05), 0, 0.1], color: BAMBOO, seg: 8 }); });
  p.tube([[-w / 2, 2.5, 0.1], [-w / 4, 2.35, 0.1], [0, 2.5, 0.1], [w / 4, 2.35, 0.1], [w / 2, 2.5, 0.1]], 0.03, { color: c, mat: "glow", boost: 1.8, steps: 24 });
  p.light({ at: [0, 2.9, 1.2], color: c, intensity: 8, distance: 6, halo: 0 });
}));

// ─── Shark Reef: sea life ──────────────────────────────────────────────────

/** All swimmers face +Z. `len` is nose to tail. */
function shark(p, len, { c = 0x4a6a80, belly = 0xd8e4e4, hammer = false } = {}) {
  p.group({ scale: len }, () => {
    const body = [[0.001, -0.42], [0.018, -0.4], [0.05, -0.24], [0.092, -0.02], [0.1, 0.14], [0.082, 0.3], [0.046, 0.42], [0.001, 0.48]];
    p.lathe(body, { rot: [HALF, 0, 0], scale: [0.95, 1, 1.05], color: c, mat: "satin", seg: 16 });
    p.lathe(body.map(([r, y]) => [r * 0.93, y * 0.97]), { at: [0, -0.014, 0], rot: [HALF, 0, 0], color: belly, mat: "satin", seg: 14 });
    const fin = (pts, o) => p.extrude(pts, 0.014, { color: c, mat: "satin", bevel: 0.004, ...o });
    fin([[0.1, 0], [-0.08, 0], [-0.1, 0.13], [-0.05, 0.12]], { at: [0, 0.085, 0.03], rot: [0, -HALF, 0] });
    fin([[0.03, 0], [-0.04, 0], [-0.05, 0.04]], { at: [0, 0.04, -0.27], rot: [0, -HALF, 0] });
    fin([[0.05, 0.02], [0.02, -0.02], [-0.09, -0.13], [-0.05, -0.02], [-0.1, 0.19], [-0.05, 0.16]], { at: [0, 0.0, -0.4], rot: [0, -HALF, 0] });
    p.mirror((s) => {
      p.group({ at: [s * 0.075, -0.045, 0.14], rot: [HALF, 0, s * -0.3] }, () => fin(s > 0 ? [[0, 0.07], [0, -0.06], [0.2, -0.13], [0.19, -0.08]] : [[0, 0.07], [-0.19, -0.08], [-0.2, -0.13], [0, -0.06]]));
      if (hammer) { p.box(0.14, 0.025, 0.07, { at: [s * 0.07, 0, 0.45], color: c, mat: "satin", bevel: 0.01 }); p.sphere(0.013, { at: [s * 0.145, 0.004, 0.455], color: 0x0c0a10, mat: "gloss", seg: 8 }); }
      else { p.sphere(0.011, { at: [s * 0.058, 0.016, 0.36], color: 0x0c0a10, mat: "gloss", seg: 8 }); for (let i = 0; i < 4; i += 1) p.box(0.004, 0.05, 0.005, { at: [s * (0.09 - i * 0.002), -0.005, 0.215 + i * 0.016], rot: [0.2, 0, 0], color: 0x2a4050, bevel: 0 }); }
    });
    p.box(0.055, 0.006, 0.02, { at: [0, -0.035, 0.4], color: 0x2a1c22, bevel: 0 });
  });
}

function ray(p, s, c = 0x3a5a78) {
  p.group({ scale: s }, () => {
    p.extrude([[0, 0.42], [0.12, 0.36], [0.34, 0.14], [0.72, -0.08], [0.34, -0.2], [0.1, -0.34], [0, -0.36], [-0.1, -0.34], [-0.34, -0.2], [-0.72, -0.08], [-0.34, 0.14], [-0.12, 0.36]], 0.025, { rot: [HALF, 0, 0], color: c, mat: "satin", bevel: 0.03 });
    p.sphere(0.2, { at: [0, 0.03, 0.05], scale: [0.95, 0.42, 1.5], color: c, mat: "satin", seg: 14 });
    p.tube([[0, 0, -0.32], [0.03, 0.02, -0.7], [-0.02, 0.05, -1.05]], 0.012, { color: c, seg: 5 });
    p.mirror((k) => p.sphere(0.028, { at: [k * 0.09, 0.1, 0.27], color: 0x0c0a10, mat: "gloss", seg: 8 }));
    for (let i = 0; i < 14; i += 1) p.sphere(0.018, { at: [(p.rand() - 0.5) * 0.8, 0.055, (p.rand() - 0.6) * 0.3], scale: [1, 0.35, 1], color: 0xa8d8e8, seg: 6 });
  });
}

function fish(p, at, s, c, stripe = null) {
  p.group({ at, scale: s }, () => {
    p.sphere(0.5, { scale: [0.3, 0.6, 1], color: c, mat: "satin", seg: 8 }); p.cone(0.28, 0.4, { at: [0, 0, -0.6], rot: [HALF, 0, 0], scale: [0.25, 1, 1], color: c, seg: 5 });
    if (stripe != null) p.sphere(0.5, { at: [0, 0, 0.1], scale: [0.32, 0.61, 0.16], color: stripe, seg: 8 });
    p.cone(0.16, 0.24, { at: [0, 0.34, -0.06], scale: [0.2, 1, 1], color: stripe ?? c, seg: 4 });
  });
}

/** How each kind of body moves itself: `l` is its length, and a wave runs back along it. */
const BENDS = {
  tail: (l) => { const k = (7.5 / Math.sqrt(l)).toFixed(3); return `float back = clamp(0.34 - position.z / ${l.toFixed(2)}, 0.0, 1.0); transformed.x += ${(l * 0.17).toFixed(3)} * back * back * sin(position.z * ${(5.2 / l).toFixed(3)} + beat * ${k}) - ${(l * 0.006).toFixed(4)} * sin(beat * ${k} + 1.2);`; },
  // A whale shark is a shark: its tail goes from side to side, only slower.
  cruise: (l) => `float back = clamp(0.3 - position.z / ${l.toFixed(2)}, 0.0, 1.0); transformed.x += ${(l * 0.12).toFixed(3)} * back * back * sin(position.z * ${(3.6 / l).toFixed(3)} + beat * 1.7);`,
  wing: (l) => `float out_ = abs(position.x) / ${l.toFixed(2)}; transformed.y += ${(l * 0.34).toFixed(3)} * out_ * out_ * sin(beat * 2.6 - out_ * 2.0 + position.z * ${(1.6 / l).toFixed(3)}) + ${(l * 0.02).toFixed(3)} * sin(beat * 2.6 + 2.4);`,
  flipper: (l) => `float out_ = max(0.0, abs(position.x) / ${l.toFixed(2)} - 0.3); transformed.y += ${(l * 0.8).toFixed(3)} * out_ * sin(beat * 2.2 + position.z * 2.0); transformed.z += ${(l * 0.35).toFixed(3)} * out_ * cos(beat * 2.2 + position.z * 2.0);`,
  shoal: (l) => `transformed.x += ${(l * 0.018).toFixed(4)} * sin(position.z * ${(15 / l).toFixed(2)} + beat * 9.0 + position.y * 17.0); transformed.y += ${(l * 0.02).toFixed(4)} * sin(beat * 1.3 + position.x * 6.0 + position.z * 3.0);`,
  // A diver holding still: the legs scissor past each other from the hip, fins last, and the free arm sculls.
  diver: () => `float down = clamp(-position.y / 0.75, 0.0, 1.0), leg = position.x < 0.0 ? 0.0 : 3.1; transformed.z += 0.3 * down * sin(beat * 2.9 + leg - down * 1.3); transformed.y += 0.05 * down * down * cos(beat * 2.9 + leg - down * 1.3);
    float arm = smoothstep(0.17, 0.42, -position.x) * step(0.05, position.y); transformed.y += 0.09 * arm * sin(beat * 1.7); transformed.z += 0.08 * arm * cos(beat * 1.7);`,
};
const LIMBER = new Map();
/** The kit's own finish for a body that bends. The programs are few and shared, as the finishes are. */
function limber(bend, l) {
  const key = `${bend}:${l.toFixed(2)}`;
  if (!LIMBER.has(key)) {
    const from = finishMaterial("solid"); const mat = from.clone();
    mat.onBeforeCompile = (shader, r) => {
      from.onBeforeCompile(shader, r);
      // Where it is tells one animal's beat from the next.
      shader.vertexShader = shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\n{ float beat = uTime + (modelMatrix[3].x + modelMatrix[3].z) * 0.35; ${BENDS[bend](l)} }`);
    };
    mat.customProgramCacheKey = () => `${from.customProgramCacheKey()}:${key}`;
    LIMBER.set(key, mat);
  }
  return LIMBER.get(key);
}
/** Give everything solid in `o` a bend, on its first frame. */
function loosen(o, bend, l) {
  if (o.userData.limber) return;
  o.userData.limber = true; const solid = finishMaterial("solid"); o.traverse((m) => { if (m.isMesh && m.material === solid) m.material = limber(bend, l); });
}

/**
 * Swims a loop of radii `rx`, `rz` around `at`, quicker here and slower there, never the same loop twice, nose where it
 * is going. `bend` and `l`, a kind of BENDS and the length of the body, let it do the swimming itself.
 */
function swim(p, { at = [0, 1, 0], rx, rz, speed, phase = 0, bob = 0.15, bank = 0, bend = "tail", l = 1 }, build) {
  const where = (t, k, out) => {
    const a = k + speed * (t + 0.85 * Math.sin(t * 0.37 + k * 2) + 0.45 * Math.sin(t * 0.61 + k)); const near = 0.92 + 0.08 * Math.sin(t * 0.13 + k * 3);
    out[0] = Math.cos(a) * rx * near; out[1] = bob * (0.65 * Math.sin(t * 0.43 + k) + 0.35 * Math.sin(t * 0.71 + k * 2.7)); out[2] = Math.sin(a) * rz * near; return out;
  };
  const now = [0, 0, 0]; const soon = [0, 0, 0]; const later = [0, 0, 0];
  p.move({ at }, build, (o, t, i) => {
    loosen(o, bend, l);
    const k = phase + i * 2.1; where(t, k, now); where(t + 0.08, k, soon); where(t + 0.7, k, later);
    const yaw = Math.atan2(soon[0] - now[0], soon[2] - now[2]); const next = Math.atan2(later[0] - soon[0], later[2] - soon[2]);
    const turn = Math.atan2(Math.sin(next - yaw), Math.cos(next - yaw));
    o.position.set(now[0], now[1], now[2]); o.rotation.set(-Math.atan2(soon[1] - now[1], Math.hypot(soon[0] - now[0], soon[2] - now[2])) * 0.8, yaw, Math.max(-0.5, Math.min(0.5, -turn * (0.12 + bank * 1.6))), "YXZ");
  });
}

/** Moving sea life for a tank. `cast` lists what swims and how far it roams. */
defineProp("reefSwimmers", (p, { cast = [] }) => {
  p.shadow = false;
  cast.forEach(({ kind, s = 1, c, n = 22, ...path }, k) => swim(p, { phase: k * 1.9, ...path, bank: kind === "ray" ? 0.22 : 0.05, ...{ shark: { l: s * 2.4 }, hammer: { l: s * 2.5 }, ray: { bend: "wing", l: s }, manta: { bend: "wing", l: s * 2.6 }, whale: { bend: "cruise", l: s * 6 }, turtle: { bend: "flipper", l: 1 }, shoal: { bend: "shoal", l: s } }[kind] }, (m) => {
    if (kind === "shark") shark(m, s * 2.4, { c: c ?? 0x5a7a90 });
    if (kind === "hammer") shark(m, s * 2.5, { c: c ?? 0x6a7f86, hammer: true });
    if (kind === "ray") ray(m, s, c);
    if (kind === "manta") { ray(m, s * 2.6, c ?? 0x24344e); m.mirror((q) => m.sphere(0.3, { at: [q * 0.3 * s, 0, 1.12 * s], rot: [0, q * -0.2, 0], scale: [0.22, 0.4, 1], color: c ?? 0x24344e, mat: "satin", seg: 10 })); }
    if (kind === "whale") whale(m, s * 6);
    if (kind === "turtle") {
      m.sphere(0.4, { scale: [0.85, 0.42, 1], color: 0x4a6a3a, grad: 0x9ab060, mat: "gloss", seg: 14 }); m.sphere(0.38, { at: [0, -0.04, 0], scale: [0.85, 0.25, 1], color: 0xe0d0a0, seg: 12 }); m.sphere(0.12, { at: [0, 0.02, 0.48], scale: [0.8, 0.8, 1.2], color: 0x8a9a5a, seg: 10 });
      m.mirror((q) => { m.sphere(0.3, { at: [q * 0.42, 0, 0.2], rot: [0, q * 0.6, q * 0.25], scale: [1, 0.12, 0.42], color: 0x7a8a4a, seg: 10 }); m.sphere(0.16, { at: [q * 0.26, 0, -0.36], rot: [0, q * -0.6, 0], scale: [0.8, 0.14, 0.6], color: 0x7a8a4a, seg: 8 }); });
    }
    if (kind === "shoal") for (let i = 0; i < n; i += 1) { const a = i * 2.4; const q = Math.sqrt(i / n); fish(m, [Math.cos(a) * q * 0.55 * s, Math.sin(a) * q * 0.42 * s, (m.rand() - 0.5) * 1.7 * s], 0.16 + m.rand() * 0.07, c ?? 0xffb03a, i % 2 ? 0xfff4dc : null); }
  }));
});

const CORAL = [0xff6a7a, 0xff9a4a, 0xc05ae0, 0xffd05a, 0x4ae0b0, 0xff5ab0];
/** One coral head; `kind` 0–4 picks branch, brain, tube, fan or anemone. */
function coral(p, x, z, s, kind, c, y = 0) {
  p.group({ at: [x, y, z], scale: s, rot: [0, p.rand() * 0.8 - 0.4, 0] }, () => {
    if (kind === 0) for (let i = 0; i < 9; i += 1) { const a = i * 2.4; const l = 0.45 + p.rand() * 0.4; const q = 0.25 + p.rand() * 0.3; p.tube([[0, 0, 0], [Math.cos(a) * q * 0.5, l * 0.45, Math.sin(a) * q * 0.4], [Math.cos(a) * q, l, Math.sin(a) * q * 0.7]], 0.045, { color: c, mat: "satin", steps: 4, seg: 6 }); p.sphere(0.055, { at: [Math.cos(a) * q, l, Math.sin(a) * q * 0.7], color: 0xfff0dc, seg: 6 }); }
    if (kind === 1) { p.sphere(0.42, { at: [0, 0.12, 0], scale: [1, 0.75, 0.95], color: c, mat: "matte", seg: 16 }); for (let i = 0; i < 5; i += 1) p.torus(0.1 + i * 0.075, 0.022, { at: [0, 0.44 - i * i * 0.02, 0], rot: [HALF, 0, 0], scale: [1, 0.95, 1], color: 0xfff0dc, mat: "matte", seg: 16, tubeSeg: 4 }); }
    if (kind === 2) for (let i = 0; i < 6; i += 1) { const a = i * 1.05; const l = 0.4 + p.rand() * 0.55; const q = i ? 0.2 : 0; p.lathe([[0.07, 0], [0.09, l * 0.6], [0.115, l], [0.075, l], [0.06, l * 0.8]], { at: [Math.cos(a) * q, 0, Math.sin(a) * q], rot: [Math.sin(a) * 0.15, 0, -Math.cos(a) * 0.15], color: c, mat: "satin", seg: 10 }); p.disc(0.07, { at: [Math.cos(a) * q * 1.6, l * 0.93, Math.sin(a) * q * 1.6], color: 0x2a1030, seg: 10 }); }
    if (kind === 3) for (let i = 0; i < 11; i += 1) { const a = (i - 5) * 0.2; const l = 0.75 - Math.abs(i - 5) * 0.05; p.tube([[0, 0, 0], [Math.sin(a) * l * 0.5, Math.cos(a) * l * 0.5, 0.03], [Math.sin(a * 1.15) * l, Math.cos(a) * l, 0]], 0.022, { color: c, steps: 4, seg: 5 }); if (i % 3 === 1) p.torus(l * 0.75, 0.014, { arc: 0.9, rot: [0, 0, HALF - a - 0.45], color: c, seg: 8, tubeSeg: 4 }); }
    if (kind === 4) { p.cyl(0.16, 0.2, 0.2, { at: [0, 0.1, 0], color: 0x8a4a7a, seg: 12 }); for (let i = 0; i < 14; i += 1) { const a = i * 2.4; const q = Math.sqrt(i / 14) * 0.26; p.capsule(0.03, 0.22, { at: [Math.cos(a) * q * 1.3, 0.3, Math.sin(a) * q * 1.3], rot: [Math.sin(a) * q * 2, 0, -Math.cos(a) * q * 2], color: c, mat: "glow", boost: 0.55, seg: 5 }); } }
  });
}

function kelp(p, x, z, h) {
  const phase = p.rand() * 6;
  p.tube(Array.from({ length: 6 }, (_, i) => [x + Math.sin(phase + i) * 0.1, i / 5 * h, z]), 0.018, { color: 0x3a6a2a, seg: 4 });
  for (let i = 1; i < h * 5; i += 1) p.sphere(0.2, { at: [x + Math.sin(phase + i / h) * 0.1 + (i % 2 ? 0.14 : -0.14), i * 0.2, z], rot: [0, i, i % 2 ? 0.7 : -0.7], scale: [1, 0.3, 0.14], color: 0x3a7a34, grad: 0x8ab04a, mat: "leaf", seg: 7 });
}

/** Coral garden filling `w` by `d`; `floor` adds the seabed. */
defineProp("coralGarden", (p, { w = 6, d = 2, n = 0, floor = true, tall = 1 }) => {
  p.grounding = 0.15;
  for (let i = 0; i < n * 3; i += 1) p.rand();
  if (floor) p.sphere(0.5, { scale: [w * 1.02, 0.5, d * 1.05], to: HALF, color: 0xa89468, grad: 0xd8c08c, mat: "matte", seg: 26 });
  const count = Math.round(w * d * 1.1);
  for (let i = 0; i < count; i += 1) {
    const a = i * 2.399; const q = Math.sqrt((i + 0.4) / count) * 0.45; const x = Math.cos(a) * q * w; const z = Math.sin(a) * q * d; const y = floor ? 0.2 * (1 - q * 1.6) : 0;
    if (i % 4 === 3) rock(p, 0.3 + p.rand() * 0.2, [x, y, z], { c: 0x2a4450, top: 0x6a8a8a });
    else coral(p, x, z, (0.75 + p.rand() * 0.5) * tall, (i + n) % 5, CORAL[(i * 2 + n) % 6], y);
  }
});

function oceanBackdrop(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h); for (const [o, c] of [[0, "#7af0f0"], [0.16, "#2ab4d4"], [0.5, "#0f6aa4"], [1, "#08305c"]]) g.addColorStop(o, c); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 16; i += 1) { const x = hash2(i, 1) * w; const s = w * (0.012 + hash2(i, 2) * 0.03); const r = ctx.createLinearGradient(0, 0, 0, h * 0.85); r.addColorStop(0, "rgba(210,255,250,0.42)"); r.addColorStop(1, "rgba(210,255,250,0)"); ctx.fillStyle = r; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + s, 0); ctx.lineTo(x + s * 2.6 - w * 0.05, h * 0.85); ctx.lineTo(x - w * 0.05, h * 0.85); ctx.fill(); }
  for (const [layer, c] of [[0, "rgba(16,92,134,0.85)"], [1, "rgba(8,58,96,0.95)"]]) {
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 6) ctx.lineTo(x, h * (0.82 - fbm(x / w * (9 + layer * 5), layer * 7, { octaves: 4, seed: 9 + layer }) * (0.52 - layer * 0.16)));
    ctx.lineTo(w, h); ctx.fill();
    // Temple towers in the distance.
    if (!layer) for (const [x, q] of [[0.2, 1], [0.27, 0.7], [0.72, 1.15], [0.8, 0.75], [0.65, 0.6]]) for (let k = 0; k < 6; k += 1) { const tw = w * 0.055 * q * (1 - k * 0.15); ctx.fillRect(x * w - tw / 2, h * (0.72 - (k + 1) * 0.09 * q), tw, h * 0.1 * q); }
  }
  ctx.fillStyle = "rgba(190,240,250,0.55)";
  for (let i = 0; i < 70; i += 1) { const x = w * (0.42 + hash2(i, 5) * 0.2); const y = h * (0.22 + hash2(i, 6) * 0.2) + Math.sin(x * 0.03) * 8; ctx.beginPath(); ctx.ellipse(x, y, 5, 2, 0, 0, 7); ctx.fill(); }
}

/** Rolling seabed that sinks into blue at the back. */
function seabed(p, w, d, rise = 0.5, sand = 0x8a9a78, dip = 0x1a5a78) {
  const bed = new PlaneGeometry(w, d, Math.round(w * 2), Math.round(d * 2)); bed.rotateX(-HALF);
  const pos = bed.attributes.position; for (let i = 0; i < pos.count; i += 1) pos.setY(i, -0.42 + fbm(pos.getX(i) * 0.4, pos.getZ(i) * 0.5, { octaves: 3, seed: 5 }) * 0.4 + Math.max(0, -pos.getZ(i) / d) * rise);
  bed.computeVertexNormals(); p.add(bed, { color: dip, grad: sand, mat: "matte" });
}

/** Reef heads gathered on boulders, so the seabed reads as gardens rather than dots. */
function bommie(p, x, z, s, n) {
  rock(p, 0.62 * s, [x, 0, z], { c: 0x16384c, top: 0x4a7a84, scale: [1.3, 0.8, 0.95] }); rock(p, 0.42 * s, [x + 0.6 * s, -0.05, z + 0.25], { c: 0x16384c, top: 0x4a7a84 });
  for (let i = 0; i < 5; i += 1) { const a = i * 1.26 + n; coral(p, x + Math.cos(a) * 0.85 * s, z + Math.sin(a) * 0.55 * s, s * (0.75 + p.rand() * 0.5), (i + n) % 5, CORAL[(i + n * 2) % 6], i % 3 ? -0.12 : 0.3 * s); }
}

/** The tunnel's sea, `w` by `d`: gardens, kelp, and with `h` a painted distance and god rays. */
defineProp("reefOcean", (p, { w = 26, d = 9, h = 0 }) => {
  p.grounding = 0; p.shadow = false;
  if (h) seabed(p, w, d, 0.6, 0x1a5a78, 0x8a9a78); else seabed(p, w, d, 0.1, 0xc8b078, 0x3a7a80);
  const n = h ? Math.round(w * d / 20) : 0;
  for (let i = 0; i < n; i += 1) bommie(p, ((i + 0.5) / n - 0.5) * (w - 2.4), (((i * 3) % 5) / 4 - 0.5) * (d - 2.4) + 0.3, 1 + ((i * 7) % 4) * 0.12, i);
  if (!h) return;
  p.picture(w, h, { key: "reef-ocean", at: [0, h / 2 - 0.4, -d / 2 + 0.06], res: 1024, boost: 0.95, draw: oceanBackdrop });
  for (let i = 0; i < 16; i += 1) { const x = (i / 15 - 0.5) * (w - 1.2); if (Math.abs(x) > 3.4) kelp(p, x, -d * 0.4 + p.rand() * d * 0.2, 1.8 + p.rand() * 1.8); }
  for (let i = 0; i < 9; i += 1) rayPicture(p, 1.3 + p.rand() * 1.3, 6.4, 0xb8f4ff, 0.18, { at: [(i - 4) * 2.8 + p.rand(), 2.4, -d * 0.3 + (i % 3) * 1.9], rot: [0, 0, -0.28] });
  for (const x of [-w * 0.32, 0, w * 0.32]) p.light({ at: [x, 3.6, 1], color: 0x8ad4ff, intensity: 8, distance: 10, halo: 0 });
});

/** Acrylic tunnel along X: ribs all the way over, glazing on the far half so the room stays open to view. */
defineProp("reefTunnelShell", (p, { w = 26, r = 2.12, h = 2.9 }) => {
  const k = h / r; const bays = Math.round(w / 3.25);
  p.group({ scale: [1, k, 1] }, () => {
    for (let i = 0; i <= bays; i += 1) {
      const x = -w / 2 + 0.12 + i * ((w - 0.24) / bays);
      p.torus(r, 0.075, { at: [x, 0, 0], rot: [0, HALF, 0], arc: Math.PI, color: 0x3a6a78, mat: "metal", seg: 34, tubeSeg: 8 });
      p.torus(r - 0.08, 0.018, { at: [x, 0, 0], rot: [0, HALF, 0], arc: Math.PI, color: 0x7dfff0, mat: "glow", boost: 1.3, seg: 34, tubeSeg: 5 });
    }
    // Angles run from the floor at -Z (0) over the crown (90 degrees).
    p.add(new CylinderGeometry(r, r, w, 22, 1, true, 0.12, 1.75), { rot: [0, 0, HALF], scale: [1, 1, -1], color: 0x8fe8f4, mat: "glass" });
    for (const [a, c, q] of [[0.62, 0xe8ffff, 0.012], [0.7, 0xe8ffff, 0.006], [1.18, 0xc8fbff, 0.008]]) for (let i = 0; i < bays; i += 1) p.box(1.5 + (i % 3) * 0.4, q, q, { at: [-w / 2 + 1.7 + i * 3.2, Math.sin(a) * r * 1.002, -Math.cos(a) * r * 1.002], color: c, mat: "glow", boost: 0.8, bevel: 0 });
  });
  p.cyl(0.05, 0.05, w, { at: [0, h, 0], rot: [0, 0, HALF], color: 0x3a6a78, mat: "metal", seg: 8 });
  p.mirror((s) => { p.box(w, 0.3, 0.26, { at: [0, 0.12, s * (r + 0.02)], color: 0x16323e, grad: 0x2f6470, mat: "satin", bevel: 0.04 }); p.box(w, 0.035, 0.03, { at: [0, 0.29, s * (r - 0.1)], color: 0x5af0ff, mat: "glow", boost: 1.7, bevel: 0 }); });
});

/** Sunlight through water: a soft net that drifts over the floor. */
defineProp("causticFloor", (p, { w = 8, d = 4 }) => {
  p.move({ at: [0, 0.018, 0] }, (m) => m.picture(w, d, {
    key: `caustic-${w}-${d}`, rot: [-HALF, 0, 0], res: 768, transparent: true,
    draw: (ctx, cw, ch) => {
      const cell = cw / (w * 1.9); const nx = Math.ceil(cw / cell); const ny = Math.ceil(ch / cell);
      const at = (x, y) => [(x + (hash2(x + 9, y + 9, 21) - 0.5) * 1.1) * cell, (y + (hash2(x + 9, y + 9, 22) - 0.5) * 1.1) * cell];
      ctx.lineCap = "round";
      for (const [lw, a] of [[0.42, 0.02], [0.24, 0.028], [0.1, 0.045]]) {
        ctx.strokeStyle = `rgba(150,240,255,${a})`; ctx.lineWidth = lw * cell;
        for (let y = -1; y <= ny; y += 1) for (let x = -1; x <= nx; x += 1) for (const [dx, dy] of [[1, 0], [0, 1]]) {
          const [ax, ay] = at(x, y); const [bx, by] = at(x + dx, y + dy);
          ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo((ax + bx) / 2 + dy * cell * 0.3, (ay + by) / 2 + dx * cell * 0.3, bx, by); ctx.stroke();
        }
      }
      ctx.globalCompositeOperation = "destination-in";
      for (const [x1, y1] of [[cw, 0], [0, ch]]) {
        const g = ctx.createLinearGradient(0, 0, x1, y1);
        g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.2, "#000"); g.addColorStop(0.8, "#000"); g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
      }
    },
  }), (o, t) => { o.position.set(Math.sin(t * 0.21) * 0.35, 0, Math.cos(t * 0.17) * 0.25); });
});

/** The gentlest giant in the building: spotted, six metres long, a remora along for the ride. */
function whale(p, len) {
  p.group({ scale: len }, () => {
    const c = 0x35506e; const body = [[0.001, -0.42], [0.02, -0.4], [0.06, -0.22], [0.115, 0], [0.135, 0.18], [0.125, 0.34], [0.1, 0.44], [0.07, 0.475], [0.001, 0.48]];
    p.lathe(body, { rot: [HALF, 0, 0], scale: [1.12, 1, 0.86], color: c, mat: "satin", seg: 22 }); p.lathe(body.map(([r, y]) => [r * 0.95, y * 0.985]), { at: [0, -0.022, 0], rot: [HALF, 0, 0], scale: [1.08, 1, 0.84], color: 0xe4ece8, mat: "satin", seg: 20 });
    for (let i = 0; i < 90; i += 1) { const z = -0.3 + (i % 15) * 0.05 + (hash2(i, 1) - 0.5) * 0.02; const a = (Math.floor(i / 15) - 2.5) * 0.42 + (hash2(i, 2) - 0.5) * 0.1; const u = (z + 0.42) / 0.9; const r = Math.sin(Math.min(1, u * 1.12) * 2.3) * 0.12 + 0.012; p.sphere(0.0085, { at: [Math.sin(a) * r * 1.14, Math.cos(a) * r * 0.87, z], scale: [1, 0.5, 1], color: 0xe0f0f4, mat: "satin", seg: 5 }); }
    const fin = (pts, o) => p.extrude(pts, 0.014, { color: c, mat: "satin", bevel: 0.004, ...o });
    fin([[0.07, 0], [-0.07, 0], [-0.1, 0.1]], { at: [0, 0.09, -0.08], rot: [0, -HALF, 0] }); fin([[0.05, 0.02], [0.02, -0.02], [-0.09, -0.11], [-0.05, -0.01], [-0.12, 0.2], [-0.05, 0.16]], { at: [0, 0, -0.41], rot: [0, -HALF, 0] });
    p.mirror((s) => { p.group({ at: [s * 0.13, -0.05, 0.14], rot: [HALF, 0, s * -0.3] }, () => fin(s > 0 ? [[0, 0.07], [0, -0.06], [0.2, -0.15], [0.19, -0.09]] : [[0, 0.07], [-0.19, -0.09], [-0.2, -0.15], [0, -0.06]])); p.sphere(0.009, { at: [s * 0.118, -0.012, 0.4], color: 0x0c0a10, mat: "gloss", seg: 8 }); });
    p.box(0.17, 0.02, 0.012, { at: [0, -0.018, 0.476], color: 0x1a2430, mat: "satin", bevel: 0.005 });
  });
}

/** Rising bubbles in a loose column `h` tall. */
function bubbles(p, x, y, z, h, n = 9) {
  p.move({ at: [x, y, z] }, () => {}, once(() => looseWater("rise", [{ at: [0, 0, 0], give: [h, 0, 0] }], n * 3, 0xc4f4fc)));
}

/** Diver on shift outside the glass: squeegee, bucket on a line, a steady trail of bubbles. */
defineProp("deepDiver", (p) => {
  p.grounding = 0;
  p.move({}, (m) => {
    m.group({ rot: [0.35, 0, 0] }, () => {
      figure(m, { suit: true, c: 0x16181f, skin: 0xe0ac84, hair: 0x16181f, hands: [[-0.42, 0.2, 0.32], [0.3, 0.62, 0.42]], feet: [[-0.16, -0.62, -0.2], [0.14, -0.55, -0.34]] });
      m.capsule(0.13, 0.42, { at: [0, 0.2, -0.24], color: 0xf6c83a, mat: "gloss", seg: 14 }); m.cyl(0.05, 0.05, 0.1, { at: [0, 0.56, -0.24], color: PAL.steel, mat: "metal", seg: 8 }); m.tube([[0, 0.56, -0.2], [0.2, 0.6, 0], [0.08, 0.58, 0.17]], 0.02, { color: 0x1c1c22, steps: 8 });
      m.box(0.26, 0.13, 0.06, { at: [0, 0.68, 0.15], color: 0x5ae8f4, mat: "gloss", bevel: 0.04 }); m.torus(0.17, 0.018, { at: [0, 0.68, 0], rot: [HALF, 0, 0], color: 0xff7a3c, seg: 18 }); m.box(0.32, 0.03, 0.02, { at: [0, 0.18, 0.14], color: 0xf6c83a, mat: "satin", bevel: 0 });
      for (const [x, y, z] of [[-0.16, -0.68, -0.36], [0.14, -0.6, -0.52]]) m.box(0.17, 0.025, 0.42, { at: [x, y, z], rot: [0.9, 0, 0], color: 0xff7a3c, mat: "satin", bevel: 0.01 });
      m.post(0.016, 0.36, { at: [0.3, 0.55, 0.44], color: PAL.gold, seg: 5 }); m.box(0.34, 0.06, 0.05, { at: [0.3, 0.92, 0.46], color: 0xf25c8a, mat: "satin", bevel: 0.01 });
    });
  }, (o, t) => { loosen(o, "diver", 1); o.position.set(0.36 * Math.sin(t * 0.47) + 0.16 * Math.sin(t * 0.83 + 1), 0.07 * Math.sin(t * 0.61) + 0.04 * Math.sin(t * 1.27 + 2), 0); o.rotation.z = -0.13 * Math.cos(t * 0.47) - 0.08 * Math.cos(t * 0.83 + 1); });
  bubbles(p, 0, 0.8, 0.2, 2.6, 7);
});

/** What the old casino left on the sea bed: a table still running, a slot with an octopus on a streak, a car nobody claimed. 22 wide, 3.4 deep, low. */
defineProp("deepCasino", (p) => {
  p.grounding = 0; const rust = 0x7a5a48;
  // Slot machine on a lean, and the regular.
  p.group({ at: [-6.6, 0, -0.1], rot: [0.06, 0.24, -0.12] }, () => {
    p.box(0.92, 1.2, 0.6, { at: [0, 0.62, 0], color: 0xb3263e, mat: "gloss", bevel: 0.1, seg: 3 }); p.box(0.78, 0.44, 0.05, { at: [0, 0.82, 0.3], color: 0xf6e0a8, mat: "satin", bevel: 0.03 });
    for (let i = 0; i < 3; i += 1) { p.box(0.21, 0.32, 0.04, { at: [(i - 1) * 0.24, 0.82, 0.325], color: 0xfffaf0, mat: "glow", boost: 0.85, bevel: 0.01 }); p.sphere(0.07, { at: [(i - 1) * 0.24, 0.82, 0.35], scale: [1, 1, 0.3], color: [0xd2342c, 0xd2342c, 0xf6b02a][i], mat: "gloss", seg: 10 }); }
    p.box(0.8, 0.2, 0.06, { at: [0, 1.12, 0.29], color: 0xffd05a, mat: "glow", boost: 1.1, bevel: 0.02 }); p.box(0.6, 0.12, 0.3, { at: [0, 0.4, 0.38], color: PAL.gold, mat: "brushed", bevel: 0.04 }); p.halo({ at: [0, 0.95, 0.5], color: 0xffc06a, size: 2.2, alpha: 0.4 });
  });
  p.group({ at: [-5.5, 0.1, 0.45] }, () => {
    const c = { color: 0xf0603a, grad: 0xff9a6a, mat: "satin" };
    p.sphere(0.3, { at: [0, 0.62, -0.05], scale: [0.95, 1.2, 1], ...c, seg: 18 }); p.sphere(0.26, { at: [0, 0.3, 0], scale: [1.1, 0.8, 1.1], ...c, seg: 16 }); p.mirror((s) => { p.sphere(0.075, { at: [s * 0.13, 0.42, 0.22], color: 0xfff6e0, mat: "gloss", seg: 10 }); p.box(0.075, 0.025, 0.03, { at: [s * 0.13, 0.42, 0.285], color: 0x140c12, bevel: 0 }); });
    for (let i = 0; i < 7; i += 1) { const a = 0.3 + i * 0.72; const l = 0.75 + (i % 2) * 0.2; p.tube([[Math.cos(a) * 0.16, 0.2, Math.sin(a) * 0.16], [Math.cos(a) * l * 0.55, 0.06, Math.sin(a) * l * 0.5], [Math.cos(a + 0.3) * l * 0.85, 0.05, Math.sin(a + 0.3) * l * 0.7], [Math.cos(a + 0.8) * l * 0.85, 0.16, Math.sin(a + 0.8) * l * 0.7]], 0.065, { ...c, steps: 12, seg: 7 }); }
    p.cyl(0.11, 0.11, 0.045, { at: [0.5, 0.1, 0.42], color: 0x2f6fd0, mat: "gloss", seg: 14 });
  });
  p.move({ at: [-5.7, 0.5, 0.4] }, (m) => { m.tube([[0, 0, 0], [-0.22, 0.24, -0.06], [-0.46, 0.2, -0.2], [-0.52, 0.42, -0.3]], 0.055, { color: 0xf0603a, mat: "satin", steps: 12, seg: 7 }); m.post(0.022, 0.4, { at: [-0.54, 0.2, -0.34], color: PAL.chrome, mat: "metal", seg: 6 }); m.sphere(0.075, { at: [-0.54, 0.62, -0.34], color: 0xd2342c, mat: "gloss", seg: 10 }); }, (o, t) => { const k = (t * 0.4) % 1; o.rotation.x = k < 0.16 ? Math.sin(k / 0.16 * Math.PI) * 0.7 : 0; });
  // Roulette, tilted, wheel still going round.
  p.group({ at: [-1.5, 0.18, 0.1], rot: [0.3, 0, 0.12] }, () => {
    p.lathe([[0.001, 0], [0.9, 0], [1.12, 0.16], [1.14, 0.3], [1.0, 0.32], [0.94, 0.22]], { color: PAL.walnut, mat: "gloss", seg: 34 });
    p.move({ at: [0, 0.2, 0] }, (m) => { for (let i = 0; i < 30; i += 1) { const a = i * TAU / 30; m.box(0.36, 0.05, 0.17, { at: [Math.cos(a) * 0.72, 0, Math.sin(a) * 0.72], rot: [0, -a, 0], color: i ? (i % 2 ? 0xb3263e : 0x17131a) : 0x1f8a4a, mat: "gloss", bevel: 0 }); } m.cone(0.52, 0.2, { at: [0, 0.08, 0], color: PAL.gold, mat: "metal", seg: 24 }); m.radial(4, 0.2, () => m.sphere(0.06, { at: [0, 0.22, 0], color: PAL.goldLight, mat: "metal", seg: 8 })); m.sphere(0.045, { at: [0.72, 0.06, 0], color: 0xffffff, mat: "gloss", seg: 8 }); }, (o, t) => { o.rotation.y = t * 0.5; });
  });
  // The old sign, one letter out.
  p.group({ at: [2.3, 0, -0.9], rot: [-0.16, -0.1, 0.09] }, () => {
    p.box(3.1, 0.86, 0.2, { at: [0, 0.68, 0], color: 0x3a2030, mat: "satin", bevel: 0.06 }); p.box(3.24, 0.07, 0.24, { at: [0, 1.12, 0], color: rust, mat: "matte", bevel: 0 }); for (let i = 0; i < 13; i += 1) p.sphere(0.05, { at: [(i - 6) * 0.24, 0.3, 0.12], color: i % 4 === 1 ? 0x5a4a40 : 0xffd98a, mat: i % 4 === 1 ? "matte" : "glow", boost: 1.5, seg: 7 });
    p.picture(3, 0.74, { key: "deep-luck", at: [0, 0.74, 0.115], res: 512, transparent: true, boost: 1.5, draw: (ctx, w, h) => { letter(ctx, w, h, ["LUCK"], { color: "#ff8ad0", size: 0.95, glow: "#ff3fa8" }); } }); p.halo({ at: [0, 0.75, 0.3], color: 0xff5ab8, size: 4, alpha: 0.34 });
  });
  p.move({ at: [3.2, 0.8, -0.72], rot: [-0.16, -0.1, 0.09] }, (m) => m.picture(0.62, 0.74, { key: "deep-y", res: 128, transparent: true, boost: 1.7, draw: (ctx, w, h) => letter(ctx, w, h, ["Y"], { color: "#8af4ff", size: 0.95, glow: "#35e0ff" }) }), (o, t) => { o.visible = Math.sin(t * 13) + Math.sin(t * 5.1) > 0.4; }, 0.1);
  // Convertible, nose down in the sand, a grouper at the wheel.
  p.group({ at: [7.1, 0.02, 0.1], rot: [0.02, -0.18, -0.14] }, () => {
    const paint = { color: 0x8a1424, grad: 0xd8323a, mat: "gloss" };
    p.box(3.3, 0.42, 1.24, { at: [0, 0.36, 0], ...paint, bevel: 0.14, seg: 3 }); p.box(1.05, 0.12, 1.1, { at: [1.02, 0.6, 0], ...paint, bevel: 0.05 }); p.box(0.7, 0.12, 1.1, { at: [-1.25, 0.6, 0], ...paint, bevel: 0.05 }); p.mirror((s) => { p.extrude([[-1.7, 0.6], [-0.9, 0.62], [-1.75, 1.02]], 0.08, { at: [0, 0, s * 0.56], ...paint }); p.box(3.2, 0.05, 0.03, { at: [0, 0.4, s * 0.63], color: PAL.chrome, mat: "metal", bevel: 0 }); for (const x of [-1.05, 1.05]) { p.cyl(0.3, 0.3, 0.2, { at: [x, 0.22, s * 0.58], rot: [HALF, 0, 0], color: 0x1c1a20, seg: 18 }); p.cyl(0.18, 0.18, 0.22, { at: [x, 0.22, s * 0.58], rot: [HALF, 0, 0], color: 0xf4f0e4, mat: "gloss", seg: 14 }); } });
    p.box(1.2, 0.2, 0.96, { at: [-0.2, 0.6, 0], color: 0xf4ede0, mat: "fabric", bevel: 0.06 }); p.box(0.05, 0.38, 1.1, { at: [0.52, 0.8, 0], rot: [0, 0, 0.4], color: 0x9ae8f4, mat: "glass", bevel: 0 }); p.torus(0.15, 0.022, { at: [0.3, 0.86, 0.26], rot: [0, HALF, 0], color: 0xf4ede0, seg: 16 }); fish(p, [-0.1, 0.96, 0.26], 0.62, 0xd88a4a, 0xf4e0c0); p.sphere(0.09, { at: [1.68, 0.42, 0.4], color: 0xfff4c8, mat: "glow", boost: 1.7, seg: 9 }); p.halo({ at: [1.8, 0.42, 0.45], color: 0xffe8a0, size: 1.7, alpha: 0.5 });
  });
  // Dice, chips and the coral that has moved in.
  for (const [x, z, s, r] of [[0.4, 0.95, 0.46, 0.5], [-3.6, 0.9, 0.4, 1.1]]) p.group({ at: [x, s * 0.36, z], rot: [0.3, r, 0.25] }, () => { p.box(s, s, s, { color: 0xf0586a, mat: "gloss", bevel: s * 0.14, seg: 2 }); for (const [a, b] of [[-1, -1], [1, 1], [0, 0], [-1, 1], [1, -1]]) { p.cyl(s * 0.09, s * 0.09, 0.012, { at: [a * s * 0.25, s * 0.503, b * s * 0.25], color: 0xffffff, seg: 10 }); if (a === b) p.cyl(s * 0.09, s * 0.09, 0.012, { at: [a * s * 0.25, b * s * 0.25, s * 0.503], rot: [HALF, 0, 0], color: 0xffffff, seg: 10 }); } });
  for (let i = 0; i < 26; i += 1) { const x = -4.4 + hash2(i, 1, 3) * 8.6; const z = 0.6 + hash2(i, 2, 3) * 1.0; const n = 1 + Math.floor(hash2(i, 3, 3) * 4); for (let k = 0; k < n; k += 1) p.cyl(0.13, 0.13, 0.05, { at: [x + k * 0.008, 0.03 + k * 0.052, z], rot: [n === 1 ? 0.3 : 0, 0, n === 1 ? 0.2 : 0], color: [0xb3263e, 0x2f6fd0, 0x1f8a4a, 0xf6c83a, 0x2a2232][i % 5], mat: "gloss", seg: 14 }); }
  [[-9.6, 0.1, 1, 0, 0], [-8.7, 0.7, 0.8, 4, 1], [-3.6, -0.6, 0.9, 3, 2], [0.4, -0.7, 0.85, 1, 3], [4.7, 0.5, 0.95, 0, 4], [4.5, -0.8, 0.8, 2, 0], [9.8, 0.4, 1.1, 3, 1], [10.6, -0.5, 0.9, 1, 2], [-10.6, -0.6, 1, 2, 3]].forEach(([x, z, s, kind, c]) => coral(p, x, z, s, kind, CORAL[c % CORAL.length]));
  bubbles(p, -7.6, 0.1, -0.7, 2.2, 7); bubbles(p, 4.1, 0.1, 0.1, 2.0, 7); bubbles(p, 9, 0.5, -0.4, 2.2, 7);
  for (const [x, c] of [[-6, 0xffb06a], [1.5, 0xff7ac0], [7.4, 0x8af0ff]]) p.light({ at: [x, 1.5, 1.2], color: c, intensity: 2.2, distance: 4.5, halo: 0 });
});

/** Shafts of daylight through deep water, `w` along X, swinging slowly with the swell above. */
defineProp("deepRays", (p, { w = 24, n = 9, h = 8 }) => {
  p.grounding = 0; p.shadow = false;
  for (let g = 0; g < 3; g += 1) p.move({ at: [0, h, 0] }, (m) => { for (let i = g; i < n; i += 3) m.beam({ at: [(i / (n - 1) - 0.5) * w, 0, (hash2(i, 3) - 0.5) * 3], rot: [-0.12, 0, -0.22], r0: 0.25 + hash2(i, 1) * 0.3, r1: 1 + hash2(i, 2) * 0.9, h: h + 0.5, color: 0xc8fbff, alpha: 0.075 + hash2(i, 4) * 0.05 }); }, (o, t) => { o.rotation.z = Math.sin(t * 0.25 + g * 2) * 0.05; o.position.x = Math.sin(t * 0.17 + g) * 0.6; }, 0);
});

// ─── Shark Reef: exhibits ──────────────────────────────────────────────────

defineProp("photoKiosk", (p) => {
  p.block(1.05, 0.2, 0.75, { color: 0x12303c, mat: "gloss", bevel: 0.05 });
  p.block(0.86, 1.65, 0.46, { at: [0, 0.18, -0.06], color: 0x15707c, grad: 0x2fb6b4, mat: "gloss", bevel: 0.08 });
  p.box(0.74, 0.62, 0.05, { at: [0, 1.36, 0.17], rot: [-0.12, 0, 0], color: 0x0a0c14, mat: "gloss" });
  p.picture(0.66, 0.54, {
    key: "photo-kiosk", at: [0, 1.36, 0.2], rot: [-0.12, 0, 0], res: 256, boost: 1.15,
    draw: (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#4ad8e0"); g.addColorStop(1, "#0a3a6a"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#24485e"; ctx.beginPath(); ctx.moveTo(w * 0.14, h * 0.5); ctx.quadraticCurveTo(w * 0.45, h * 0.2, w * 0.84, h * 0.47); ctx.quadraticCurveTo(w * 0.5, h * 0.66, w * 0.14, h * 0.5); ctx.fill(); ctx.beginPath(); ctx.moveTo(w * 0.44, h * 0.34); ctx.lineTo(w * 0.48, h * 0.14); ctx.lineTo(w * 0.58, h * 0.36); ctx.fill(); ctx.beginPath(); ctx.moveTo(w * 0.17, h * 0.5); ctx.lineTo(w * 0.05, h * 0.26); ctx.lineTo(w * 0.1, h * 0.5); ctx.lineTo(w * 0.05, h * 0.68); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(w * 0.72, h * 0.42, 5, 0, 7); ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 4; for (const [x, y, a, b] of [[0.08, 0.1, 1, 1], [0.92, 0.1, -1, 1], [0.08, 0.76, 1, -1], [0.92, 0.76, -1, -1]]) { ctx.beginPath(); ctx.moveTo(x * w + a * 26, y * h); ctx.lineTo(x * w, y * h); ctx.lineTo(x * w, y * h + b * 26); ctx.stroke(); }
      ctx.fillStyle = "#ffe08a"; ctx.font = `800 ${h * 0.12}px ${FONT_UI}`; ctx.textAlign = "center"; ctx.fillText("SAY FINS", w / 2, h * 0.93);
    },
  });
  p.box(0.8, 0.1, 0.34, { at: [0, 0.92, 0.24], rot: [0.3, 0, 0], color: 0x12303c, mat: "gloss" });
  p.cyl(0.07, 0.075, 0.05, { at: [0, 0.99, 0.27], rot: [0.3, 0, 0], color: 0xff5a4a, mat: "glow", boost: 1.5, seg: 16 }); p.box(0.16, 0.012, 0.03, { at: [0.26, 0.98, 0.27], rot: [0.3, 0, 0], color: 0xffd98a, mat: "glow", boost: 1.2, bevel: 0 });
  p.box(0.34, 0.03, 0.04, { at: [-0.16, 0.6, 0.18], color: 0x0a0c14, bevel: 0 }); p.box(0.24, 0.16, 0.008, { at: [-0.16, 0.54, 0.2], rot: [-0.3, 0, 0.06], color: 0xf4f0e4, bevel: 0 }); p.box(0.19, 0.1, 0.01, { at: [-0.16, 0.55, 0.205], rot: [-0.3, 0, 0.06], color: 0x2a8aa8, bevel: 0 });
  // Oversized camera on the roof.
  p.box(0.78, 0.46, 0.4, { at: [0, 2.08, 0], color: 0x1c1a24, mat: "satin", bevel: 0.07 }); p.box(0.3, 0.12, 0.3, { at: [-0.18, 2.36, 0], color: 0x2c2a36, mat: "satin" }); p.cyl(0.06, 0.06, 0.05, { at: [0.24, 2.33, 0], color: 0xff5a4a, seg: 12 });
  p.cyl(0.2, 0.22, 0.16, { at: [0, 2.07, 0.26], rot: [HALF, 0, 0], color: PAL.gold, mat: "metal", seg: 24 }); p.sphere(0.165, { at: [0, 2.07, 0.3], scale: [1, 1, 0.5], color: 0x3ad0e8, mat: "gloss", seg: 18 }); p.sphere(0.035, { at: [-0.06, 2.14, 0.385], color: 0xffffff, mat: "glow", seg: 8 });
  p.box(0.13, 0.09, 0.03, { at: [0.28, 2.22, 0.2], color: 0xfff6dc, mat: "glow", boost: 1, bevel: 0 });
  p.halo({ at: [0, 1.36, 0.5], color: 0x5ae8f0, size: 2, alpha: 0.25 });
  
});

/** Walk-in megalodon jaws, the photo everyone takes. */
defineProp("sharkJaws", (p) => {
  p.block(2.5, 0.16, 0.9, { color: 0x1c3a44, grad: 0x3a6a70, mat: "satin", bevel: 0.05 });
  const bone = 0xe8dcc0; const cy = 1.32;
  p.torus(1.0, 0.13, { at: [0, cy, 0], scale: [1, 1.12, 1.2], color: bone, mat: "satin", seg: 44, tubeSeg: 10 });
  p.torus(0.92, 0.09, { at: [0, cy, 0.05], scale: [1, 1.12, 1], color: 0xc05a5a, mat: "gloss", seg: 44, tubeSeg: 8 });
  for (let row = 0; row < 2; row += 1) for (let i = 0; i < 26; i += 1) {
    const a = (i + row * 0.5) / 26 * TAU; const r = 0.88 - row * 0.03; const s = 0.7 + 0.5 * Math.abs(Math.cos(a));
    p.cone(0.075 * s, 0.24 * s, { at: [Math.sin(a) * r * 0.96, cy + Math.cos(a) * r * 1.08, 0.08 - row * 0.14], rot: [0, 0, Math.PI - a], scale: [1, 1, 0.4], color: 0xfffaf0, mat: "gloss", seg: 6 });
  }
  p.mirror((s) => p.sphere(0.2, { at: [s * 1.06, cy, -0.02], scale: [0.7, 1.5, 0.8], color: bone, mat: "satin", seg: 12 }));
  p.box(1.5, 0.26, 0.05, { at: [0, 0.24, 0.42], rot: [-0.3, 0, 0], color: TEAK_DARK, mat: "satin" });
  p.picture(1.4, 0.2, { key: "jaws", at: [0, 0.245, 0.45], rot: [-0.3, 0, 0], res: 256, boost: 1.2, draw: (ctx, w, h) => { ctx.fillStyle = "#3a2418"; ctx.fillRect(0, 0, w, h); ctx.fillStyle = "#ffe6b0"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `800 ${h * 0.62}px ${FONT_UI}`; ctx.fillText("STAND HERE. SMILE.", w / 2, h * 0.54, w * 0.94); } });
});

const SPECIES = {
  "Sand Tiger": { c: "#5a7a90", f: "Looks furious. Is not." }, Hammerhead: { c: "#6a7f86", f: "360 degree vision. Saw you." }, "Eagle Ray": { c: "#3a5a9a", f: "Flies. Do not tell birds." },
  "Moon Jelly": { c: "#e08ad8", f: "95% water, 5% attitude" }, "Golden Croc": { c: "#d8a53a", f: "Seldom blinks. Never tips." }, "Green Turtle": { c: "#6a9a4a", f: "Checked in in 1974" },
};
/** Tilted species panel on a rail. */
defineProp("reefPanel", (p, { name = "Sand Tiger" }) => {
  const s = SPECIES[name];
  p.mirror((k) => p.tube([[k * 0.42, 0, 0], [k * 0.42, 0.72, -0.02]], 0.028, { color: 0x3a6a78, mat: "metal", steps: 2 }));
  p.group({ at: [0, 0.84, 0.05], rot: [-0.85, 0, 0] }, () => {
    p.box(1.16, 0.62, 0.05, { color: 0x16323e, mat: "gloss", bevel: 0.02 });
    p.picture(1.08, 0.54, {
      key: `species-${name}`, at: [0, 0, 0.028], res: 256, boost: 1.05,
      draw: (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#0a4a68"); g.addColorStop(1, "#0e8a94"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = s.c; ctx.strokeStyle = "#e8ffff"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(w * 0.23, h * 0.46, w * 0.13, h * 0.15, -0.1, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(w * 0.12, h * 0.47); ctx.lineTo(w * 0.04, h * 0.3); ctx.lineTo(w * 0.05, h * 0.66); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(w * 0.31, h * 0.42, 4, 0, 7); ctx.fill();
        ctx.textAlign = "left"; ctx.fillStyle = "#eafffc"; ctx.font = `${h * 0.25}px ${FONT_DISPLAY}`; ctx.fillText(name, w * 0.41, h * 0.42, w * 0.55); ctx.fillStyle = "#9af0e4"; ctx.font = `600 ${h * 0.125}px ${FONT_UI}`; ctx.fillText(s.f, w * 0.41, h * 0.66, w * 0.55);
      },
    });
  });
  p.halo({ at: [0, 0.95, 0.2], color: 0x4ae0e8, size: 1.1, alpha: 0.2 });
});

const STONE = { color: 0x46564e, grad: 0x84927c, mat: "matte" };
function moss(p, n, spread, y) { for (let i = 0; i < n; i += 1) p.blobby(0.1 + p.rand() * 0.09, { at: [(p.rand() - 0.5) * spread[0], y + p.rand() * 0.04, (p.rand() - 0.5) * spread[1]], scale: [1.4, 0.45, 1.2], color: 0x3a6a34, grad: 0x7aa04a, mat: "matte" }); }

function vine(p, x, y, z, l) {
  const ph = p.rand() * 6; const n = Math.round(l * 5); const wave = (u) => x + Math.sin(ph + u * 5) * 0.07;
  p.tube(Array.from({ length: 6 }, (_, i) => [wave(i / 5), y - (i / 5) * l, z]), 0.02, { color: 0x4a6a2a, seg: 4 });
  for (let i = 0; i < n; i += 1) { const s = i % 2 ? 1 : -1; p.sphere(0.13 - (i / n) * 0.045, { at: [wave(i / n) + s * 0.09, y - (i + 0.4) / n * l, z + 0.06], rot: [0.7, 0, s * -0.7], scale: [1, 0.62, 0.22], color: i % 3 ? PAL.leaf : PAL.leafLight, mat: "satin", seg: 6 }); }
}

/** Creepers along a wall top, `w` tiles wide, hanging from `h`. */
defineProp("vineCurtain", (p, { w = 4, h = 3.1, n = 0 }) => {
  p.grounding = 0; for (let i = 0; i < n; i += 1) p.rand();
  for (let i = 0; i < w * 2.4; i += 1) vine(p, (i + p.rand() * 0.7) / 2.4 - w / 2, h, 0.08 + p.rand() * 0.08, 0.5 + p.rand() ** 1.6 * 1.8);
  for (let i = 0; i < w * 2.2; i += 1) p.blobby(0.24, { at: [(i + 0.5) / 2.2 - w / 2, h + 0.02, 0.05], scale: [1.3, 0.7, 1], color: PAL.leafDark, grad: PAL.leaf, mat: "leaf" });
});

/** Colossal carved face. `fall` pours water from the mouth. */
defineProp("templeHead", (p, { fall = false, eyes = 0x5affe0 }) => {
  p.block(1.7, 0.36, 1.3, { ...STONE, bevel: 0.08 });
  p.box(1.3, 1.55, 1.05, { at: [0, 1.12, -0.05], ...STONE, bevel: 0.32, seg: 4 });
  p.box(1.12, 0.6, 0.9, { at: [0, 0.68, 0.08], ...STONE, bevel: 0.26, seg: 3 });
  // Tiered crown with a lotus band.
  p.box(1.48, 0.22, 1.2, { at: [0, 1.92, -0.03], ...STONE, bevel: 0.07 }); p.radial(18, 0.74, (i) => p.sphere(0.1, { at: [0, 2.06, -0.05], scale: [0.9, 1.2, 0.5], color: i % 2 ? 0x8aa090 : 0x6a8078, mat: "matte", seg: 8 }));
  p.cyl(0.5, 0.66, 0.26, { at: [0, 2.2, -0.05], ...STONE, seg: 14 }); p.cyl(0.32, 0.46, 0.26, { at: [0, 2.44, -0.05], ...STONE, seg: 12 }); p.sphere(0.2, { at: [0, 2.64, -0.05], scale: [1, 1.3, 1], ...STONE, seg: 12 });
  p.mirror((s) => {
    p.tube([[s * 0.08, 1.52, 0.48], [s * 0.28, 1.62, 0.5], [s * 0.52, 1.46, 0.36]], 0.065, { ...STONE, seg: 8, steps: 10 });
    p.sphere(0.17, { at: [s * 0.29, 1.36, 0.42], scale: [1.25, 0.72, 0.6], ...STONE, seg: 14 }); p.box(0.3, 0.028, 0.03, { at: [s * 0.29, 1.3, 0.525], rot: [0, s * 0.18, s * 0.08], color: eyes, mat: "glow", boost: 1.7, bevel: 0 });
    p.halo({ at: [s * 0.29, 1.3, 0.6], color: eyes, size: 0.7, alpha: 0.35 });
    p.sphere(0.09, { at: [s * 0.1, 1.05, 0.55], ...STONE, seg: 10 }); p.sphere(0.2, { at: [s * 0.4, 0.92, 0.36], scale: [1, 0.9, 0.7], ...STONE, seg: 12 });
    p.capsule(0.09, 0.62, { at: [s * 0.68, 1.12, 0.0], ...STONE, seg: 10 }); p.torus(0.1, 0.035, { at: [s * 0.69, 0.72, 0.06], color: PAL.gold, mat: "metal", seg: 16 });
  });
  p.box(0.2, 0.5, 0.24, { at: [0, 1.22, 0.5], rot: [-0.12, 0, 0], ...STONE, bevel: 0.09, seg: 3 });
  p.tube([[-0.34, 0.88, 0.46], [-0.16, 0.81, 0.56], [0, 0.83, 0.58], [0.16, 0.81, 0.56], [0.34, 0.88, 0.46]], 0.055, { color: 0x6a8078, mat: "matte", seg: 8 });
  p.tube([[-0.28, 0.82, 0.46], [0, 0.7, 0.56], [0.28, 0.82, 0.46]], 0.065, { color: 0x6a8078, mat: "matte", seg: 8 });
  moss(p, 9, [1.2, 0.8], 2.05); moss(p, 8, [1.7, 1.2], 0.38); vine(p, -0.58, 2.0, 0.52, 1.1); vine(p, 0.66, 2.05, 0.46, 1.5); vine(p, 0.44, 1.98, 0.56, 0.5);
  if (fall) { p.move({ at: [0, 0.42, 0.68] }, (m) => waterfallPicture(m, 0.5, 0.86, {}), (o, t) => scroll(o, 0, t * 0.7)); p.lathe([[0.42, 0.08], [0.46, 0.22], [0.56, 0.22], [0.58, 0], [0.4, 0]].reverse(), { at: [0, 0, 0.95], ...STONE, seg: 20 }); p.cyl(0.44, 0.44, 0.02, { at: [0, 0.16, 0.95], color: 0x3ac0d0, mat: "gloss", seg: 20 }); for (let i = 0; i < 7; i += 1) p.sphere(0.07, { at: [(i - 3) * 0.075, 0.18, 0.74 + (i % 2) * 0.06], scale: [1.2, 0.6, 1], color: 0xe8ffff, mat: "matte", seg: 7 }); }
});

defineProp("ruinColumn", (p, { h = 2.4, broken = false }) => {
  p.block(0.86, 0.2, 0.86, { ...STONE, bevel: 0.05 }); p.cyl(0.33, 0.38, 0.14, { at: [0, 0.27, 0], ...STONE, seg: 16 });
  const top = broken ? h * 0.5 : h - 0.32; const n = Math.max(2, Math.round(top / 0.5));
  for (let i = 0; i < n; i += 1) p.cyl(0.285, 0.295, top / n - 0.025, { at: [(p.rand() - 0.5) * 0.03, 0.34 + (i + 0.5) * ((top - 0.34) / n), (p.rand() - 0.5) * 0.03], rot: [0, i, 0], ...STONE, seg: 14 });
  p.torus(0.3, 0.05, { at: [0, top * 0.62, 0], rot: [HALF, 0, 0], color: 0xc89a4a, mat: "brushed", seg: 20, tubeSeg: 6 });
  if (broken) { p.cyl(0.14, 0.3, 0.3, { at: [0.04, top + 0.08, 0], rot: [0.2, 0, 0.35], ...STONE, seg: 9 }); rock(p, 0.2, [0.5, 0.1, 0.35], { c: 0x46564e, top: 0x84927c }); } else { p.cyl(0.44, 0.3, 0.18, { at: [0, h - 0.24, 0], ...STONE, seg: 16 }); p.block(0.9, 0.16, 0.9, { at: [0, h - 0.16, 0], ...STONE, bevel: 0.04 }); }
  moss(p, 5, [0.6, 0.6], broken ? top + 0.12 : h + 0.01); moss(p, 4, [0.9, 0.9], 0.2); vine(p, 0.2, top, 0.27, top * 0.8); vine(p, -0.24, top, 0.22, top * 0.45);
});

function jelly(p, c, s = 1) {
  p.group({ scale: s }, () => {
    p.lathe([[0.2, -0.02], [0.215, 0.05], [0.17, 0.15], [0.09, 0.2], [0.001, 0.215]], { color: c, mat: "glow", boost: 0.8, seg: 18 });
    p.radial(4, 0.08, () => p.torus(0.045, 0.014, { at: [0, 0.17, 0], rot: [HALF - 0.4, 0, 0], color: 0xffffff, mat: "glow", boost: 1, seg: 10, tubeSeg: 4 }));
    for (let i = 0; i < 9; i += 1) { const a = i / 9 * TAU; const l = 0.35 + p.rand() * 0.35; const x = Math.cos(a) * 0.17; const z = Math.sin(a) * 0.17; p.tube([[x, -0.01, z], [x * 1.15, -l * 0.4, z * 0.9], [x * 0.8, -l * 0.7, z * 1.1], [x, -l, z]], 0.007, { color: c, mat: "glow", boost: 0.8, steps: 8, seg: 4 }); }
    for (let i = 0; i < 3; i += 1) p.tube([[0.05 * (i - 1), 0, 0], [0.07 * (i - 1) + 0.03, -0.18, 0.02], [0.05 * (i - 1), -0.36, 0]], 0.02, { color: 0xffe8ff, mat: "glow", boost: 0.6, steps: 6, seg: 5 });
  });
}

/** Lit acrylic cylinder of drifting jellyfish. */
defineProp("jellyTank", (p, { c = 0xff8ae0, c2 = 0x8ac8ff, back = 0x1a3a9a, h = 2.7 }) => {
  p.lathe([[0.001, 0], [0.98, 0], [0.98, 0.16], [0.86, 0.24], [0.86, 0.46], [0.94, 0.52], [0.94, 0.58], [0.001, 0.58]], { ...STONE, seg: 28 });
  p.radial(12, 0.87, () => p.box(0.2, 0.16, 0.03, { at: [0, 0.35, 0], color: PAL.gold, mat: "brushed", bevel: 0.02, seg: 1 }));
  p.torus(0.8, 0.025, { at: [0, 0.6, 0], rot: [HALF, 0, 0], color: c2, mat: "glow", boost: 2, seg: 36, tubeSeg: 5 });
  p.add(new CylinderGeometry(0.76, 0.76, h - 1, 20, 1, true, HALF, Math.PI), { at: [0, 0.6 + (h - 1) / 2, 0], scale: [-1, 1, 1], color: back, grad: 0x2a7ad8, mat: "glow", boost: 0.8 });
  p.cyl(0.8, 0.8, h - 1, { at: [0, 0.6 + (h - 1) / 2, 0], open: true, color: 0xb8f0ff, mat: "glass", seg: 28 });
  p.cyl(0.78, 0.78, 0.02, { at: [0, 0.62, 0], color: 0x1a4a9a, mat: "glow", boost: 0.6, seg: 28 });
  p.lathe([[0.74, 0], [0.86, 0.02], [0.9, 0.1], [0.84, 0.18], [0.74, 0.18], [0.74, 0]], { at: [0, h - 0.4, 0], color: PAL.gold, mat: "brushed", seg: 30 });
  for (let i = 0; i < 14; i += 1) p.sphere(0.012 + p.rand() * 0.014, { at: [(p.rand() - 0.5) * 0.9, 0.75 + p.rand() * (h - 1.3), (p.rand() - 0.5) * 0.9], color: 0xe8ffff, mat: "glow", boost: 0.8, seg: 5 });
  [[c, 1.7, 0], [c2, 1.25, 2.4]].forEach(([tone, s, ph], k) => p.move({ at: [k ? 0.24 : -0.2, 0.6 + (h - 1) * 0.55, 0.12] }, (m) => jelly(m, tone, s), (o, t, i) => {
    const beat = throb(t, ph + i * 1.9); o.position.set(Math.sin(t * 0.31 + ph + i) * 0.14, Math.sin(t * 0.42 + ph + i * 1.3) * (h - 1) * 0.24 + beat * 0.05, Math.cos(t * 0.27 + ph) * 0.14);
    const q = 1 - beat * 0.11; o.scale.set(q, 2 - q, q); o.rotation.z = Math.sin(t * 0.5 + ph) * 0.18;
  }));
  p.halo({ at: [0, h * 0.55, 0.8], color: c2, size: 3, alpha: 0.2 }); p.light({ at: [0, 2.9, 1.5], color: c2, intensity: 6, distance: 5.5, halo: 0 });
});

/** Galleon broken on the tank floor, bow to +X, about nine tiles long. */
defineProp("reefWreck", (p) => {
  p.grounding = 0;
  const L = 3.9; const wood = [0x8a6040, 0x74503a, 0x9c7450, 0x644632];
  const beam = (u) => 1.15 * Math.sqrt(Math.max(0, 1 - Math.abs((u + 0.12) / 1.12) ** 3.2)); const sheer = (u) => 1.35 + 0.5 * u * u + (u < -0.55 ? 0.5 : 0);
  const at = (u, f, s) => [u * L, sheer(u) * (1 - Math.cos(f * HALF)) ** 0.85, s * beam(u) * Math.sin(f * HALF) ** 0.7];
  p.group({ at: [0, -0.1, 0], rot: [0.2, 0, -0.04] }, () => {
    for (let k = 0; k < 9; k += 1) p.mirror((s) => {
      const f = (k + 1) / 9; const gap = s > 0 && k > 2 && k < 7;
      for (const [a, b] of gap ? [[-1, -0.12 - (k % 3) * 0.09], [0.24 + (k % 2) * 0.12, 1]] : [[-1, 1]]) p.tube(Array.from({ length: 9 }, (_, i) => at(mix(a, b, i / 8), f, s)), 0.1, { color: wood[(k + (s > 0 ? 1 : 0)) % 4], mat: "matte", steps: 18, seg: 6 });
    });
    for (let i = 0; i < 13; i += 1) { const u = -0.93 + i * 0.148; p.tube(Array.from({ length: 11 }, (_, k) => { const f = (k - 5) / 5; const q = at(u, Math.abs(f) || 0.02, Math.sign(f) || 1); return [q[0], q[1] + (Math.abs(f) === 1 ? 0.12 : 0), q[2] * 0.95]; }), 0.055, { color: 0x3a281c, mat: "matte", steps: 16, seg: 5 }); }
    p.tube(Array.from({ length: 9 }, (_, i) => [mix(-1, 1.02, i / 8) * L, 0.02 + Math.max(0, i - 7) * 1.1, 0]), 0.1, { color: 0x3a281c, steps: 16, seg: 6 });
    // Deck, stern cabin with lamps still lit, hatch, helm.
    for (let i = 0; i < 24; i += 1) { const u = -0.9 + i * 0.073; if (i % 7 === 5 || (i > 11 && i < 15)) continue; p.box(0.25, 0.06, beam(u) * 1.8, { at: [u * L, sheer(Math.max(u, -0.54)) * 0.86, 0], rot: [0, (p.rand() - 0.5) * 0.05, 0], color: wood[i % 4], mat: "matte", bevel: 0 }); }
    p.box(1.35, 0.85, 1.7, { at: [-L * 0.8, 1.98, 0], color: 0x6a4630, mat: "matte", bevel: 0.05 }); p.box(1.6, 0.1, 1.95, { at: [-L * 0.8, 2.44, 0], color: 0x4a3224, mat: "matte", bevel: 0.03 });
    for (let i = 0; i < 3; i += 1) { p.box(0.28, 0.4, 0.04, { at: [-L * 0.8 - 0.42 + i * 0.42, 2.0, 0.86], color: 0xffc060, mat: "glow", boost: 1.2, bevel: 0 }); p.box(0.02, 0.42, 0.05, { at: [-L * 0.8 - 0.42 + i * 0.42, 2.0, 0.87], color: 0x3a281c, bevel: 0 }); }
    p.halo({ at: [-L * 0.8, 2.0, 1.1], color: 0xffb050, size: 2, alpha: 0.35 });
    for (let i = 0; i < 9; i += 1) p.post(0.025, 0.3, { at: [-L * 0.8 - 0.7 + i * 0.175, 2.48, 0.9], color: PAL.gold, mat: "brushed", seg: 6 }); p.box(1.6, 0.04, 0.05, { at: [-L * 0.8, 2.78, 0.9], color: PAL.gold, mat: "brushed", bevel: 0 });
    // Masts, yards, torn sails and rigging.
    for (const [x, h, tilt] of [[-0.5, 3.9, 0.06], [1.7, 3.1, -0.16]]) p.group({ at: [x, 0.7, 0], rot: [0, 0, tilt] }, () => {
      p.cyl(0.055, 0.1, h, { at: [0, h / 2, 0], color: 0x5a3c28, mat: "matte", seg: 9 }); p.cyl(0.05, 0.05, 2.6, { at: [0, h * 0.74, 0.1], rot: [HALF - 0.5, 0, 0.1], color: 0x4a3224, seg: 7 });
      p.lathe([[0.001, 0], [0.24, 0], [0.32, 0.24], [0.27, 0.24], [0.2, 0.05]], { at: [0, h * 0.86, 0], color: 0x5a3c28, mat: "matte", seg: 14 });
      p.extrude([[-0.85, 0], [0.85, 0], [0.7, -0.5], [0.78, -0.9], [0.4, -0.72], [0.22, -1.25], [-0.05, -0.8], [-0.4, -1.4], [-0.55, -0.85], [-0.8, -1.0]], 0.03, { at: [0.06, h * 0.73, 0.12], rot: [-0.25, 0.35, 0.06], scale: 1.25, color: 0x8a8468, grad: 0xc8b890, mat: "fabric" });
      for (const [ex, ez] of [[1.6, 0.8], [-1.6, 0.8], [1.4, -0.8], [-1.4, -0.8]]) p.tube([[0, h * 0.86, 0], [ex * 0.6, h * 0.42, ez * 0.6], [ex, 0.8, ez]], 0.012, { color: 0xc8b48a, seg: 4, steps: 8 });
    });
    p.cyl(0.04, 0.075, 1.6, { at: [L + 0.55, 2.15, 0], rot: [0, 0, -1.15], color: 0x5a3c28, seg: 8 }); p.sphere(0.18, { at: [L + 0.12, 1.62, 0], scale: [0.8, 1.4, 0.8], color: PAL.gold, mat: "metal", seg: 12 });
    vine(p, 0.7, 1.55, 1.1, 0.7); vine(p, 2.3, 1.6, 0.85, 0.8); vine(p, -1.6, 1.55, 1.15, 0.6);
  });
  // Spilled treasure and growth on the sand.
  p.box(0.6, 0.3, 0.4, { at: [0.55, 0.2, 2.05], rot: [0, 0.3, 0], color: 0x5a3420, mat: "satin" }); p.cyl(0.2, 0.2, 0.6, { at: [0.5, 0.42, 1.88], rot: [0, 0.3, HALF], scale: 1, color: 0x6a4028, mat: "satin", seg: 14 });
  for (let i = 0; i < 46; i += 1) { const a = p.rand() * TAU; const q = p.rand() * 0.75; p.cyl(0.05, 0.05, 0.015, { at: [0.6 + Math.cos(a) * q, 0.06 + (0.75 - q) * 0.4 * p.rand(), 2.25 + Math.sin(a) * q * 0.6], rot: [p.rand(), 0, p.rand()], color: PAL.goldLight, mat: "metal", seg: 8 }); }
  p.light({ at: [0, 5.2, 3.4], color: 0xc8ecff, intensity: 16, distance: 11, halo: 0 });
});

/** Water disc for the open pools: painted ripples that turn slowly. */
function poolDisc(p, r, y, tones, sx = 1) {
  // Real water, lying still in its bowl: the ripples cross it and the bowl does not turn.
  p.group({ at: [0, y, 0], scale: [sx, 1, 1] }, () => p.move({}, () => {}, once(() => {
    const g = new CircleGeometry(r, 48); const { count } = g.attributes.position; const shore = new Float32Array(count).fill(0.72); shore[0] = 0.12;
    g.setAttribute("shore", new BufferAttribute(shore, 1));
    const disc = new Mesh(g, waterMaterial({ shallow: tones[0], deep: tones[1], glint: 0xdff8f0, opacity: 0.8, glow: 0.25, foam: 0, swell: 0 }));
    disc.rotation.x = -HALF; disc.renderOrder = 2; disc.userData.owned = true;
    return disc;
  })));
}

/** Knee-high rock pool with starfish, urchins and two small rays. */
defineProp("touchPool", (p, { r = 1.9 }) => {
  p.cyl(r, r + 0.1, 0.42, { at: [0, 0.21, 0], ...STONE, seg: 30 }); poolDisc(p, r - 0.2, 0.5, ["#1f9ab0", "#0c5a78"]);
  const ring = Math.round(r * 11); for (let i = 0; i < ring; i += 1) { const a = i / ring * TAU; rock(p, 0.3 + p.rand() * 0.07, [Math.sin(a) * (r - 0.02), 0.42 + p.rand() * 0.06, Math.cos(a) * (r - 0.02)], { c: 0x33423e, top: 0x7e8a74, scale: [1, 0.6, 0.8] }); }
  for (let i = 0; i < 7; i += 1) { const a = i * 0.93; const q = r * (0.35 + (i % 3) * 0.17); const c = [0xff7a3c, 0xe0409a, 0xffc04a][i % 3];
    p.group({ at: [Math.cos(a) * q, 0.535, Math.sin(a) * q], rot: [0, a, 0] }, () => { if (i % 3 === 2) { p.sphere(0.1, { color: 0x3a1a4a, seg: 10 }); for (let k = 0; k < 22; k += 1) { const b = k * 2.4; const e = 0.2 + (k / 22) * 1.1; p.cone(0.012, 0.16, { at: [Math.cos(b) * Math.sin(e) * 0.13, Math.cos(e) * 0.13, Math.sin(b) * Math.sin(e) * 0.13], rot: [Math.sin(b) * e, 0, -Math.cos(b) * e], color: 0x7a3a9a, seg: 4 }); } } else { p.radial(5, 0.1, () => p.capsule(0.045, 0.15, { rot: [HALF, 0, 0], scale: [1, 1, 0.6], color: c, mat: "matte", seg: 8 })); p.sphere(0.07, { scale: [1, 0.6, 1], color: c, mat: "matte", seg: 10 }); } }); }
  coral(p, 0.15, -0.25, 0.75, 0, 0xff6a7a, 0.45); coral(p, -0.4, 0.1, 0.55, 1, 0xffd05a, 0.42); coral(p, 0.55, 0.35, 0.5, 2, 0xc05ae0, 0.42);
  swim(p, { at: [0, 0.56, 0], rx: r * 0.62, rz: r * 0.62, speed: 0.35, bob: 0.012, bank: 0.02, bend: "wing", l: 0.46 }, (m) => ray(m, 0.46, 0x9a7a5a));
  p.light({ at: [0, 3, 0.5], color: 0x8af0ff, intensity: 6, distance: 5, halo: 0 });
});

/** The resident golden crocodile on her island, behind a low glass rail. */
defineProp("crocPool", (p, { w = 5.4, d = 3.8 }) => {
  p.block(w, 0.36, d, { ...STONE, bevel: 0.08 }); p.box(w - 0.5, 0.02, d - 0.5, { at: [0, 0.37, 0], color: 0x1a5a48, mat: "lacquer", bevel: 0 });
  poolDisc(p, d / 2 - 0.24, 0.395, ["#2f8a68", "#1a5a48"], (w - 0.5) / (d - 0.5));
  for (const s of [-1, 1]) { p.box(w - 0.1, 0.62, 0.03, { at: [0, 0.68, s * (d / 2 - 0.07)], color: 0xa8f0e8, mat: "glass", bevel: 0 }); p.box(w, 0.06, 0.08, { at: [0, 1.0, s * (d / 2 - 0.07)], color: PAL.gold, mat: "brushed", bevel: 0.02 }); p.box(0.03, 0.62, d - 0.1, { at: [s * (w / 2 - 0.07), 0.68, 0], color: 0xa8f0e8, mat: "glass", bevel: 0 }); p.box(0.08, 0.06, d, { at: [s * (w / 2 - 0.07), 1.0, 0], color: PAL.gold, mat: "brushed", bevel: 0.02 }); for (const z of [-1, 1]) p.post(0.05, 0.72, { at: [s * (w / 2 - 0.07), 0.34, z * (d / 2 - 0.07)], color: PAL.gold, mat: "brushed", seg: 10 }); }
  p.sphere(0.5, { at: [0.1, 0.34, 0.05], scale: [w * 0.62, 0.36, d * 0.52], to: HALF, color: 0x6a5638, grad: 0xb09a68, mat: "matte", seg: 24 });
  p.group({ at: [0.1, 0.62, 0.15], rot: [0, 1.25, 0], scale: 1.12 }, () => {
    const gold = { color: 0xa8661a, grad: 0xf0b040, mat: "brushed" };
    p.sphere(0.5, { scale: [0.62, 0.36, 1.35], ...gold, seg: 18 }); p.sphere(0.3, { at: [0, 0.03, 0.78], scale: [0.85, 0.6, 1], ...gold, seg: 14 });
    p.box(0.3, 0.1, 0.62, { at: [0, 0.04, 1.2], ...gold, bevel: 0.045, seg: 3 }); p.box(0.28, 0.07, 0.56, { at: [0, -0.05, 1.18], rot: [0.09, 0, 0], ...gold, bevel: 0.03, seg: 2 }); p.sphere(0.09, { at: [0, 0.09, 1.48], scale: [1.3, 0.6, 0.8], ...gold, seg: 10 });
    p.mirror((s) => {
      p.sphere(0.085, { at: [s * 0.13, 0.19, 0.86], ...gold, seg: 10 }); p.sphere(0.05, { at: [s * 0.165, 0.21, 0.9], color: 0x9aff6a, mat: "glow", boost: 1, seg: 8 }); p.box(0.012, 0.06, 0.02, { at: [s * 0.2, 0.21, 0.92], color: 0x0c0a08, bevel: 0 });
      for (let i = 0; i < 7; i += 1) p.cone(0.018, 0.055, { at: [s * 0.145, -0.02, 0.98 + i * 0.075], rot: [Math.PI, 0, 0], color: 0xfffae8, seg: 5 });
      for (const z of [0.42, -0.4]) { p.capsule(0.085, 0.24, { at: [s * 0.36, -0.06, z], rot: [0.3, 0, s * 1.0], ...gold, seg: 10 }); p.sphere(0.1, { at: [s * 0.52, -0.14, z + 0.08], scale: [1, 0.35, 1.3], ...gold, seg: 8 }); }
      for (let i = 0; i < 10; i += 1) p.cone(0.05, 0.1, { at: [s * 0.1, 0.17 - Math.abs(i - 5) * 0.012, 0.55 - i * 0.125], scale: [0.6, 1, 1.3], color: 0x6a4010, mat: "satin", seg: 4 });
    });
    for (let i = 0; i < 9; i += 1) { const x = Math.sin(i * 0.36) * i * 0.045; p.sphere(0.24 * (1 - i * 0.095), { at: [x, -0.02 - i * 0.008, -0.62 - i * 0.14], scale: [0.85, 0.7, 1], ...gold, seg: 10 }); p.cone(0.045, 0.13 - i * 0.008, { at: [x, 0.15 - i * 0.016, -0.62 - i * 0.14], scale: [0.5, 1, 1], color: 0x6a4010, seg: 4 }); }
  });
  for (let i = 0; i < 9; i += 1) { const a = i * 0.72; p.cyl(0.2, 0.2, 0.014, { at: [Math.cos(a) * w * 0.4, 0.42, Math.sin(a) * d * 0.38], color: i % 2 ? PAL.leaf : PAL.leafLight, mat: "satin", seg: 12 }); }
  bladeTuft(p, -w * 0.36, -d * 0.3, { n: 14, len: 0.8, y: 0.36 }); bladeTuft(p, w * 0.37, -d * 0.32, { n: 14, len: 0.9, y: 0.36 }); broadLeaves(p, w * 0.32, d * 0.12, { y: 0.45, len: 0.6 });
  p.light({ at: [0, 3, 0.8], color: 0xffd88a, intensity: 9, distance: 6, halo: 0 });
});

/** Inlaid compass of circling sharks. */
defineProp("reefMedallion", (p, { r = 1.9 }) => {
  p.picture(r * 2, r * 2, {
    key: "reef-medallion", at: [0, 0.014, 0], rot: [-HALF, 0, 0], res: 512, lit: true, transparent: true, finish: { roughness: 0.3 },
    draw: (ctx, w) => {
      const c = w / 2; ctx.translate(c, c); const ring = (r0, f) => { ctx.fillStyle = f; ctx.beginPath(); ctx.arc(0, 0, c * r0, 0, 7); ctx.fill(); };
      ring(1, "#c89a4a"); ring(0.96, "#0e3a4a"); ring(0.8, "#c89a4a"); ring(0.78, "#1a6a78"); ring(0.36, "#c89a4a"); ring(0.34, "#0c2c40");
      for (let i = 0; i < 40; i += 1) { ctx.save(); ctx.rotate(i / 40 * TAU); ctx.fillStyle = ["#2fb6b4", "#e2ac4a", "#f3e6cd", "#15808c"][i % 4]; ctx.fillRect(-c * 0.05, -c * 0.93, c * 0.1, c * 0.1); ctx.restore(); }
      for (let i = 0; i < 5; i += 1) { ctx.save(); ctx.rotate(i / 5 * TAU); ctx.translate(0, -c * 0.57); ctx.scale(c / 260, c / 260); ctx.fillStyle = "#a8d4cc"; ctx.beginPath(); ctx.moveTo(-86, 8); ctx.quadraticCurveTo(0, -46, 84, 12); ctx.quadraticCurveTo(0, 36, -62, 10); ctx.lineTo(-96, 32); ctx.lineTo(-84, 8); ctx.lineTo(-100, -26); ctx.fill(); ctx.beginPath(); ctx.moveTo(-8, -16); ctx.lineTo(-20, -52); ctx.lineTo(26, -14); ctx.fill(); ctx.restore(); }
      ctx.fillStyle = "#e2ac4a"; for (let i = 0; i < 8; i += 1) { ctx.save(); ctx.rotate(i / 8 * TAU); ctx.beginPath(); ctx.moveTo(0, -c * (i % 2 ? 0.2 : 0.32)); ctx.lineTo(c * 0.045, 0); ctx.lineTo(-c * 0.045, 0); ctx.fill(); ctx.restore(); }
    },
  });
});

defineProp("reefBench", (p, { w = 2 }) => {
  p.mirror((s) => p.block(0.3, 0.32, 0.5, { at: [s * (w / 2 - 0.3), 0, 0], ...STONE, bevel: 0.04 })); p.box(w, 0.12, 0.6, { at: [0, 0.38, 0], color: 0x2a5a64, mat: "satin", bevel: 0.05 }); p.box(w - 0.1, 0.02, 0.02, { at: [0, 0.31, 0.28], color: 0x5af0ff, mat: "glow", boost: 1.6, bevel: 0 });
  p.halo({ at: [0, 0.25, 0.4], color: 0x4ae0f0, size: w * 0.7, alpha: 0.2 });
});

/** Fallen drum, amphorae and an idol: low ruins for corners. */
defineProp("reefRuins", (p, { n = 0 }) => {
  for (let i = 0; i < n * 2; i += 1) p.rand();
  for (let i = 0; i < 3; i += 1) p.cyl(0.34, 0.34, 0.58, { at: [-0.75 + i * 0.64, 0.33, -0.1 + (i % 2) * 0.12], rot: [0, (p.rand() - 0.5) * 0.4, HALF], ...STONE, seg: 14 });
  moss(p, 8, [1.8, 0.4], 0.62);
  for (const [x, z, s, tilt] of [[0.95, 0.45, 1, 0], [0.55, 0.62, 0.75, 1.3]]) p.group({ at: [x, tilt ? 0.16 : 0, z], rot: [0, 0.5, tilt], scale: s }, () => { p.lathe([[0.001, 0], [0.09, 0], [0.1, 0.04], [0.22, 0.28], [0.2, 0.46], [0.08, 0.6], [0.08, 0.7], [0.13, 0.76], [0.06, 0.74]], { color: 0xa8623a, grad: 0xd89a62, mat: "satin", seg: 18 }); p.mirror((s2) => p.tube([[s2 * 0.09, 0.68, 0], [s2 * 0.22, 0.64, 0], [s2 * 0.2, 0.46, 0]], 0.022, { color: 0xa8623a, steps: 8 })); p.torus(0.21, 0.014, { at: [0, 0.34, 0], rot: [HALF, 0, 0], color: 0x15808c, seg: 18, tubeSeg: 4 }); });
  coral(p, -0.85, 0.5, 0.6, n % 3, CORAL[n % 6]); bladeTuft(p, 1.05, -0.3, { n: 10, len: 0.6 }); rock(p, 0.24, [-0.3, 0.06, 0.55], { c: 0x46564e, top: 0x84927c });
});

/** Tank the size of a shopfront set in temple stone, `w` by `h`; what lives in it depends on `kind`: lagoon or trench. */
defineProp("reefWindow", (p, { w = 8.4, h = 4.9, kind = "lagoon" }) => {
  const d = 1.5; const trench = kind === "trench";
  p.block(w + 1.1, 0.7, d + 0.6, { ...STONE, bevel: 0.05, seg: 1 }); p.box(w + 1.3, 0.14, d + 0.75, { at: [0, 0.72, 0], color: PAL.gold, mat: "brushed", bevel: 0.04, seg: 1 });
  p.mirror((s) => { p.block(0.6, h - 0.7, d + 0.5, { at: [s * (w / 2 + 0.25), 0.7, 0], ...STONE, bevel: 0.05, seg: 1 }); for (let i = 0; i < 5; i += 1) p.box(0.3, 0.3, 0.06, { at: [s * (w / 2 + 0.25), 1.2 + i * 0.75, d / 2 + 0.27], rot: [0, 0, HALF / 2], color: i % 2 ? PAL.gold : 0x2fb6b4, mat: "satin", bevel: 0.03, seg: 1 }); });
  p.box(w + 1.4, 0.62, d + 0.7, { at: [0, h, 0], ...STONE, bevel: 0.06, seg: 1 }); p.box(w + 1.5, 0.1, d + 0.8, { at: [0, h + 0.34, 0], color: PAL.gold, mat: "brushed", bevel: 0.03, seg: 1 }); p.box(w, 0.06, 0.1, { at: [0, h - 0.34, d / 2 + 0.1], color: trench ? 0xc08aff : 0x9affff, mat: "glow", boost: 1.9, bevel: 0 });
  for (let i = 0; i < 11; i += 1) p.box(0.44, 0.36, 0.06, { at: [(i - 5) * (w / 11), h, d / 2 + 0.36], color: i % 2 ? 0x2a4a50 : 0x3a6468, mat: "satin", bevel: 0.04, seg: 1 });
  p.picture(w, h - 0.9, { key: `reef-window-${kind}`, at: [0, h / 2 + 0.25, -d / 2 + 0.05], res: 768, boost: 1.12, draw: trench ? (ctx, cw, ch) => { const g = ctx.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, "#3a5ad8"); g.addColorStop(0.5, "#3a2a9a"); g.addColorStop(1, "#1a1048"); ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch); for (let i = 0; i < 120; i += 1) { ctx.fillStyle = `rgba(${[["160,255,240"], ["255,170,240"], ["190,200,255"]][i % 3]},${0.2 + hash2(i, 3) * 0.6})`; ctx.beginPath(); ctx.arc(hash2(i, 1) * cw, hash2(i, 2) * ch, 1 + hash2(i, 4) * 3, 0, 7); ctx.fill(); } } : oceanBackdrop });
  p.group({ at: [0, 1.15, 0] }, () => seabed(p, w, d, 0.35, 0x1a5a78, 0x8a9a78)); p.light({ at: [-w * 0.25, 2.6, 2.4], color: trench ? 0xb48aff : 0x7ae8ff, intensity: 11, distance: 8, halo: 0 }); p.halo({ at: [0, h * 0.55, d / 2 + 0.4], color: trench ? 0x9a7aff : 0x6ae0ff, size: 9, alpha: 0.16 });
  const n = 7; for (let i = 0; i < n; i += 1) { const x = ((i + 0.5) / n - 0.5) * (w - 0.8); coral(p, x, -0.1 + (i % 2) * 0.4, 0.95 + (i % 3) * 0.25, (i * 3 + (trench ? 4 : 0)) % 5, CORAL[(i * 2 + (trench ? 1 : 0)) % CORAL.length], 0.86); }
  if (trench) {
    for (let i = 0; i < 8; i += 1) p.move({ at: [((i + 0.5) / 8 - 0.5) * (w - 1), 2.4 + (i % 3) * 0.55, (i % 2) * 0.35 - 0.1] }, (m) => jelly(m, [0xff8ae0, 0x8affe8, 0xffc08a, 0xb49aff][i % 4], 1.7 + (i % 3) * 0.7), (o, t) => { const beat = throb(t, i * 1.7); const q = 1 - beat * 0.12; o.scale.set(q, 2 - q, q); o.position.y = Math.sin(t * 0.33 + i) * 0.4 + beat * 0.05; o.rotation.z = Math.sin(t * 0.4 + i) * 0.16; });
  } else {
    for (const x of [-0.46, -0.38, 0.4, 0.47]) kelp(p, x * w, -0.3, 2.4 + p.rand());
    swim(p, { at: [0, 3.1, 0.1], rx: w / 2 - 1.5, rz: 0.22, speed: 0.3, phase: 1, l: 2.1 }, (m) => shark(m, 2.1, { c: 0x5a7a90 })); swim(p, { at: [0, 2.2, 0.2], rx: w / 2 - 1.3, rz: 0.2, speed: -0.34, phase: 3, bend: "wing", l: 0.75 }, (m) => ray(m, 0.75, 0x6a5a9a));
    for (const [y, c, s, ph] of [[2.7, 0xffb03a, 0.4, 0], [1.9, 0xff6a5a, -0.36, 2], [3.6, 0x5ab0ff, 0.44, 4]]) swim(p, { at: [0, y, 0.25], rx: w / 2 - 1.2, rz: 0.15, speed: s, phase: ph, bend: "shoal" }, (m) => { for (let i = 0; i < 14; i += 1) { const a = i * 2.4; const q = Math.sqrt(i / 14); fish(m, [Math.cos(a) * q * 0.2, Math.sin(a) * q * 0.36, (m.rand() - 0.5) * 1.5], 0.17 + m.rand() * 0.07, c, i % 2 ? 0xfff4dc : null); } });
  }
  bubbles(p, -w * 0.4, 1, 0.3, h - 1.6, 8); bubbles(p, w * 0.33, 1, 0.3, h - 1.6, 8);
  for (const [x, l] of [[-w * 0.38, 2.6], [-w * 0.34, 1.6], [w * 0.4, 2.1]]) p.box(0.03, l, 0.01, { at: [x, h * 0.56, d / 2 + 0.16], rot: [0, 0, -0.4], color: 0xe8ffff, mat: "glow", boost: 0.7, bevel: 0 });
});

/** Two o'clock feeding: keeper on a jetty over the tank, a fish on a pole, and a shark who knows the time. Jetty runs toward -X. */
defineProp("reefFeeding", (p) => {
  p.group({ at: [0.2, 0, 0] }, () => {
    for (const x of [-1.7, -0.4, 0.9]) p.mirror((s) => p.post(0.07, 1.55, { at: [x, 0, s * 0.62], color: PAL.steel, mat: "brushed", seg: 8 }));
    p.box(3, 0.12, 1.4, { at: [-0.4, 1.58, 0], color: 0x3a4a50, mat: "satin", bevel: 0.03 }); for (let i = 0; i < 11; i += 1) p.box(0.2, 0.03, 1.3, { at: [-1.75 + i * 0.27, 1.66, 0], color: i % 2 ? 0x8aa0a4 : 0x6a8084, mat: "brushed", bevel: 0 });
    p.mirror((s) => { for (const x of [-1.8, -0.4, 1]) p.post(0.03, 0.7, { at: [x, 1.65, s * 0.64], color: 0xf6c83a, mat: "satin", seg: 7 }); if (s < 0) p.box(2.8, 0.05, 0.05, { at: [-0.4, 2.34, s * 0.64], color: 0xf6c83a, mat: "satin", bevel: 0.01 }); }); for (let i = 0; i < 6; i += 1) p.box(0.26, 0.06, 0.9, { at: [1.35 + i * 0.2, 1.46 - i * 0.27, 0], color: 0x6a8084, mat: "brushed", bevel: 0 });
    p.box(1.8, 0.5, 0.04, { at: [-0.2, 1.36, 0.73], color: 0xf6c83a, mat: "satin", bevel: 0.02 }); p.picture(1.7, 0.42, { key: "reef-feeding", at: [-0.2, 1.36, 0.76], res: 256, lit: true, draw: (ctx, w, h) => { ctx.fillStyle = "#1a2a30"; ctx.fillRect(0, 0, w, h); letter(ctx, w, h, ["FEEDING 2 PM", "KEEP YOUR HANDS"], { font: FONT_UI, weight: 800, color: "#ffd85a", size: 0.66 }); } });
    p.group({ at: [-0.9, 2.26, 0], rot: [0, -HALF, 0] }, () => { figure(p, { suit: true, c: 0x1f8a8a, skin: 0xc98d62, hair: 0x2e1d16, hands: [[-0.2, 0.34, 0.42], [0.24, 0.46, 0.5]], feet: [[-0.13, -0.56, 0], [0.13, -0.56, 0.05]] }); p.lathe([[0.001, 0.12], [0.16, 0.08], [0.19, 0], [0.3, -0.02], [0.3, -0.04], [0.001, -0.04]], { at: [0, 0.78, 0], color: 0xf0dcb0, mat: "fabric", seg: 18 }); });
    p.cyl(0.2, 0.16, 0.34, { at: [0.1, 1.84, 0.3], color: 0x8a98a0, mat: "metal", seg: 14 }); for (let i = 0; i < 4; i += 1) fish(p, [0.02 + (i % 2) * 0.14, 2.06 + (i % 3) * 0.03, 0.24 + i * 0.05], 0.24, 0x9ab4c4, 0xe8f0f4);
  });
  p.move({ at: [-1.2, 2.66, 0] }, (m) => { m.tube([[0, 0, 0], [-1.0, 0.32, 0], [-1.9, 0.3, 0]], 0.028, { color: BAMBOO, steps: 6, seg: 6 }); m.box(0.01, 0.5, 0.01, { at: [-1.9, 0.05, 0], color: 0xe8f0f0, bevel: 0 }); m.group({ at: [-1.9, -0.32, 0], rot: [HALF, 0, 0] }, () => fish(m, [0, 0, 0], 0.4, 0xb4c8d4, 0xf0f4f8)); }, (o, t) => { o.rotation.z = Math.sin(t * 1.3) * 0.06; });
  // Every nine seconds or so. It would not be a surprise on the dot.
  const leap = (t) => (t % 9) - hash2(Math.floor(t / 9), 3, 9) * 4.5;
  p.move({ at: [-3.1, 0.2, 0] }, (m) => shark(m, 2.7, { c: 0x5a7488 }), (o, t) => { const k = leap(t) / 1.5; o.visible = k > 0 && k < 1; if (!o.visible) return; o.position.set(0, -0.6 + Math.sin(k * Math.PI) * 2.0, -1.6 + k * 3.2); o.rotation.set(-1.15 + k * 2.3, 0, 0); });
  // Two splashes, one where he leaves and a bigger one where he lands: six jets of drops thrown out and pulled down, over a ring of foam.
  const splash = (t) => { const q = leap(t); const second = q > 0.98; return [(q - (second ? 0.98 : 0.14)) / (second ? 1.15 : 0.84), second ? 1.15 : -0.5, second ? 1.25 : 0.9]; };
  for (let j = 0; j < 6; j += 1) { const a = j * 1.047 + 0.3; p.move({ at: [-3.1, 1.32, 0] }, (m) => { for (let i = 0; i < 9; i += 1) { const u = i / 8; m.sphere(0.085 - u * 0.05, { at: [(m.rand() - 0.5) * 0.26 + Math.cos(a) * u * 0.16, u * 0.42 + m.rand() * 0.08, (m.rand() - 0.5) * 0.26 + Math.sin(a) * u * 0.16], scale: [0.8, 1.5, 0.8], color: i % 3 ? 0xe4f8ff : 0xffffff, mat: "gloss", seg: 6 }); } }, (o, t) => {
    const [k, z, big] = splash(t); o.visible = k > 0 && k < 1; if (!o.visible) return; const out = (0.18 + k * (0.85 + (j % 2) * 0.3)) * big; o.position.set(Math.cos(a) * out, (k * (3.5 + (j % 3) * 0.5) - k * k * (4 + (j % 3) * 0.5)) * big, z + Math.sin(a) * out); o.scale.setScalar(big * (1 - k * 0.72)); }); }
  p.move({ at: [-3.1, 1.36, 0] }, (m) => { for (let i = 0; i < 38; i += 1) { const a = m.rand() * TAU; const q = 1 - m.rand() ** 2 * 0.45; m.sphere(0.03 + m.rand() * 0.07, { at: [Math.cos(a) * q, 0, Math.sin(a) * q], rot: [0, -a, 0], scale: [0.8, 0.3, 2], color: 0xf4fdff, mat: "matte", seg: 6 }); } }, (o, t) => { const [k, z, big] = splash(t); o.visible = k > 0 && k < 1; if (!o.visible) return; const r = (0.35 + Math.sqrt(k) * 0.95) * big; o.position.z = z; o.scale.set(r, 1 - k * 0.9, r); });
});

/** Temple pylon with runes that light one after another; stands against a wall. */
defineProp("reefObelisk", (p, { c = 0x4affd8, h = 3.6 }) => {
  p.block(1.2, 0.3, 1.2, { ...STONE, bevel: 0.05, seg: 1 }); p.block(1.0, 0.16, 1.0, { at: [0, 0.3, 0], color: PAL.gold, mat: "brushed", bevel: 0.03, seg: 1 });
  p.cyl(0.42, 0.62, h - 0.9, { at: [0, 0.46 + (h - 0.9) / 2, 0], rot: [0, Math.PI / 4, 0], ...STONE, seg: 4 }); p.cone(0.6, 0.6, { at: [0, h - 0.14, 0], rot: [0, Math.PI / 4, 0], color: PAL.gold, mat: "metal", seg: 4 });
  for (let g = 0; g < 3; g += 1) p.move({}, (m) => { for (let f = 0; f < 4; f += 1) m.group({ rot: [0, f * HALF, 0] }, () => { const y = 0.95 + g * 0.72; const z = 0.425 - g * 0.036; const o = { color: c, mat: "glow", boost: 1.5, bevel: 0 }; m.group({ at: [0, y, z], rot: [-0.05, 0, 0] }, () => { if (g === 0) { m.torus(0.13, 0.02, { ...o, seg: 16, tubeSeg: 4 }); m.box(0.03, 0.4, 0.02, o); } if (g === 1) { m.box(0.03, 0.4, 0.02, o); m.box(0.28, 0.03, 0.02, { at: [0, 0.1, 0], rot: [0, 0, 0.6], ...o }); m.box(0.28, 0.03, 0.02, { at: [0, -0.08, 0], rot: [0, 0, -0.6], ...o }); } if (g === 2) { for (const s of [-1, 1]) m.box(0.03, 0.34, 0.02, { at: [s * 0.08, 0, 0], rot: [0, 0, s * 0.35], ...o }); m.box(0.2, 0.03, 0.02, { at: [0, 0.18, 0], ...o }); } }); }); m.halo({ at: [0, 0.95 + g * 0.72, 0.6], color: c, size: 1.5, alpha: 0.4 }); }, (o, t, i) => { o.visible = (t * 0.7 + i * 0.4) % 4 > g * 0.6; }, 3);
});

/** Mosaic processional way, `w` by `d`: sharks chasing each other round a gold key border. */
defineProp("reefWay", (p, { w = 24, d = 2.4 }) => {
  p.picture(w, d, { key: `reef-way-${w}`, at: [0, 0.013, 0], rot: [-HALF, 0, 0], res: 1024, lit: true, transparent: true, finish: { roughness: 0.3, envMapIntensity: 1.1 }, draw: (ctx, cw, ch) => {
    const u = ch / d; const q = u * 0.1; ctx.fillStyle = "#0a3040"; ctx.fillRect(0, 0, cw, ch); for (let y = 0; y < ch / q; y += 1) for (let x = 0; x < cw / q; x += 1) { ctx.fillStyle = ["#0f4654", "#135a66", "#0c3a4a", "#1a6c74"][Math.floor(hash2(x, y, 41) * 4)]; ctx.fillRect(x * q + 0.5, y * q + 0.5, q - 1, q - 1); }
    ctx.strokeStyle = "#e0b04a"; ctx.lineWidth = u * 0.07; ctx.strokeRect(u * 0.07, u * 0.07, cw - u * 0.14, ch - u * 0.14); ctx.lineWidth = u * 0.045; for (const y of [0.3, d - 0.3]) for (let x = 0.4; x < w - 0.4; x += 0.5) { ctx.beginPath(); ctx.moveTo(x * u, (y + 0.1) * u); ctx.lineTo(x * u, (y - 0.1) * u); ctx.lineTo((x + 0.32) * u, (y - 0.1) * u); ctx.lineTo((x + 0.32) * u, (y + 0.05) * u); ctx.lineTo((x + 0.14) * u, (y + 0.05) * u); ctx.stroke(); }
    for (let i = 0; i < Math.floor(w / 2.4); i += 1) { ctx.save(); ctx.translate((i + 0.5) * cw / Math.floor(w / 2.4), ch / 2 + (i % 2 ? 0.12 : -0.12) * u); ctx.scale(u * 0.95, u * 0.95); ctx.rotate(i % 2 ? 0.1 : -0.1); ctx.fillStyle = i % 2 ? "#ff9a6a" : "#8af0e4"; ctx.beginPath(); ctx.moveTo(0.85, 0); ctx.quadraticCurveTo(0.45, -0.26, 0.1, -0.2); ctx.lineTo(-0.1, -0.46); ctx.lineTo(-0.16, -0.17); ctx.quadraticCurveTo(-0.45, -0.1, -0.62, -0.04); ctx.lineTo(-0.9, -0.36); ctx.lineTo(-0.78, 0); ctx.lineTo(-0.88, 0.26); ctx.lineTo(-0.6, 0.06); ctx.quadraticCurveTo(0.2, 0.3, 0.85, 0); ctx.fill(); ctx.fillStyle = "#0c2a34"; ctx.beginPath(); ctx.arc(0.56, -0.06, 0.035, 0, 7); ctx.fill(); ctx.restore(); }
  } });
});

/** Case file on one gull, pinned up by security. */
defineProp("reefWanted", (p) => {
  p.mirror((s) => p.post(0.05, 1.6, { at: [s * 0.52, 0, 0], color: TEAK_DARK, mat: "satin", seg: 8 })); p.box(1.2, 1.5, 0.08, { at: [0, 1.12, 0], color: TEAK, mat: "satin", bevel: 0.03 });
  p.picture(1.04, 1.34, { key: "reef-wanted", at: [0, 1.12, 0.05], res: 384, lit: true, draw: (ctx, w, h) => {
    ctx.fillStyle = "#f2e2b8"; ctx.fillRect(0, 0, w, h); ctx.fillStyle = "#4a2a18"; ctx.textAlign = "center"; ctx.font = `${h * 0.15}px ${FONT_DISPLAY}`; ctx.fillText("WANTED", w / 2, h * 0.16, w * 0.9);
    ctx.fillStyle = "#bfe0e4"; ctx.fillRect(w * 0.14, h * 0.21, w * 0.72, h * 0.46); ctx.fillStyle = "#fbf8f0"; ctx.beginPath(); ctx.ellipse(w * 0.46, h * 0.55, w * 0.22, h * 0.1, -0.15, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(w * 0.6, h * 0.38, w * 0.105, 0, 7); ctx.fill(); ctx.fillRect(w * 0.52, h * 0.38, w * 0.13, h * 0.14); ctx.fillStyle = "#98a4b0"; ctx.beginPath(); ctx.ellipse(w * 0.4, h * 0.54, w * 0.19, h * 0.05, -0.2, 0, 7); ctx.fill(); ctx.fillStyle = "#f0a02a"; ctx.beginPath(); ctx.moveTo(w * 0.69, h * 0.36); ctx.lineTo(w * 0.83, h * 0.4); ctx.lineTo(w * 0.69, h * 0.42); ctx.fill(); ctx.fillStyle = "#1a1418"; ctx.beginPath(); ctx.arc(w * 0.63, h * 0.365, w * 0.016, 0, 7); ctx.fill(); ctx.fillRect(w * 0.54, h * 0.325, w * 0.16, h * 0.012);
    ctx.fillStyle = "#4a2a18"; ctx.font = `800 ${h * 0.06}px ${FONT_UI}`; ctx.fillText("GARY", w / 2, h * 0.76); ctx.font = `700 ${h * 0.045}px ${FONT_UI}`; ctx.fillText("ONE CHIP, TWO TOWELS,", w / 2, h * 0.84, w * 0.88); ctx.fillText("A PAIR OF SHADES", w / 2, h * 0.9, w * 0.88);
  } });
});
