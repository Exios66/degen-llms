/** Pool wing: the beach and wave pool, cabanas, beach club, night rave and Shark Reef. */
import { FONT_DISPLAY, FONT_SCRIPT, FONT_UI, PAL, css, defineProp, fbm, hash2 } from "../kit.js";
import { CylinderGeometry, LatheGeometry, PlaneGeometry, RepeatWrapping, Shape, SphereGeometry, Vector2 } from "../../../vendor/three.bundle.js";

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

/** Round thatched cone for palapas and huts. */
function thatchRound(p, { r, h = 0.8, y = 2.1, tiers = 3 }) {
  const tones = [0xb98a48, 0xd0a45e, 0xa87a3c, 0xdcb670];
  for (let t = 0; t < tiers; t += 1) {
    const r0 = r * (1 - (t / tiers) * 0.8); const r1 = Math.max(0.02, r * (1 - ((t + 1.3) / tiers) * 0.8));
    const y0 = y + (t / tiers) * h; const rise = (h / tiers) * 1.3; const slope = Math.atan2(rise, r0 - r1); const len = Math.hypot(rise, r0 - r1);
    p.radial(Math.round(r0 * 24), (r0 + r1) / 2, () => p.box(r0 * 0.3, 0.045, len * (1.05 + p.rand() * 0.25), {
      at: [0, y0 + rise / 2 - 0.02, 0], rot: [slope, 0, 0], bevel: 0, color: tones[Math.floor(p.rand() * 4)], mat: "matte" }));
  }
  p.cone(0.14, 0.26, { at: [0, y + h * 1.04, 0], color: 0x8a6230, mat: "matte", seg: 8 });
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

// ─── Planting and torches ──────────────────────────────────────────────────

/** Planted island: palms go beside it. `n` varies the planting. */
defineProp("tropicBed", (p, { w = 2, d = 1.2, n = 0, rocks = true }) => {
  for (let i = 0; i < n; i += 1) p.rand();
  p.sphere(0.5, { at: [0, -0.02, 0], scale: [w * 0.96, 0.34, d * 0.96], to: HALF, seg: 22, color: 0x4a3020, grad: 0x2f5a30, mat: "matte" });
  const ring = Math.round((w + d) * 3.2);
  for (let i = 0; rocks && i < ring; i += 1) {
    const a = (i / ring) * TAU;
    rock(p, 0.14 + p.rand() * 0.07, [Math.sin(a) * w * 0.49, 0.03, Math.cos(a) * d * 0.49], { scale: [1.1, 0.75, 1] });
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

/** Bamboo gateway with a carved, lit name board. */
defineProp("beachArch", (p, { text = "Mandalay Beach", w = 3.4, c = 0x7df0e0 }) => {
  p.mirror((s) => {
    const x = s * (w / 2);
    for (const [ox, oz, r] of [[0, 0, 0.075], [0.13, 0.05, 0.055], [-0.03, 0.14, 0.055]]) p.post(r, 2.75, { at: [x + ox * s, 0, oz], color: BAMBOO, mat: "satin", seg: 10 });
    for (const y of [0.35, 1.25, 2.2]) p.torus(0.15, 0.03, { at: [x + 0.03 * s, y, 0.06], rot: [HALF, 0, 0], color: 0x6b4a28, mat: "matte", seg: 14, tubeSeg: 6 });
    rock(p, 0.3, [x + 0.1 * s, 0.08, 0.12]); rock(p, 0.2, [x + 0.36 * s, 0.05, 0.3]);
    bladeTuft(p, x + 0.25 * s, 0.28, { n: 10, len: 0.6 });
    p.group({ at: [x + 0.05 * s, 2.72, 0.05] }, () => broadLeaves(p, 0, 0, { n: 6, len: 0.55, y: 0 }));
  });
  p.extrude([[-w / 2 - 0.1, 0.1], [-w / 2 + 0.2, -0.02], [w / 2 - 0.2, -0.02], [w / 2 + 0.1, 0.1], [w / 2 - 0.05, 0.62], [w * 0.22, 0.72], [0, 0.8], [-w * 0.22, 0.72], [-w / 2 + 0.05, 0.62]], 0.12, { at: [0, 2.15, 0.1], color: TEAK_DARK, grad: TEAK, mat: "satin", bevel: 0.03 });
  p.picture(w * 0.86, w * 0.17, {
    key: `arch-${text}-${c}`, at: [0, 2.5, 0.205], res: 640, boost: 1.35, transparent: true,
    draw: (ctx, cw, ch) => {
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `${ch * 0.78}px ${FONT_SCRIPT}`;
      ctx.shadowColor = css(c); ctx.shadowBlur = ch * 0.2; ctx.fillStyle = "#fffdf0"; ctx.fillText(text, cw / 2, ch * 0.52, cw * 0.95);
    },
  });
  p.halo({ at: [0, 2.5, 0.5], color: c, size: 2.6, alpha: 0.16 });
});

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
  const cliff = { c: 0x4a372e, top: 0xa88468 };
  const n = Math.round(w * 1.5);
  for (let i = 0; i < n; i += 1) {
    const u = i / (n - 1) - 0.5; const crown = 1 - Math.abs(u) ** 1.6 * 2.4;
    rock(p, 0.95, [u * w * 0.92, 0.35, -0.55 + p.rand() * 0.3], { ...cliff, scale: [1, 0.9 + crown * 0.5, 0.9] });
    if (crown > 0.45) rock(p, 0.85, [u * w * 0.8, 1.45 + p.rand() * 0.2, -0.85], { ...cliff, scale: [1.05, 0.75 + crown * 0.35, 0.8] });
    if (crown > 0.75) rock(p, 0.75, [u * w * 0.75, 2.35, -1.05], { ...cliff, scale: [1.1, 0.8, 0.75] });
  }
  for (let i = 0; i < 14; i += 1) rock(p, 0.28 + p.rand() * 0.22, [(p.rand() - 0.5) * w * 0.98, 0.05, 0.45 + p.rand() * 0.7], cliff);
  for (const [x, y, z, h, fw] of [[0, 2.62, 0.02, 2.85, 1.5], [-w * 0.26, 1.85, 0.2, 2.05, 0.95], [w * 0.255, 1.75, 0.2, 1.95, 1.05]]) {
    p.mirror((s) => rock(p, 0.3, [x + s * (fw / 2 + 0.12), y + 0.08, z - 0.12], cliff));
    p.box(fw * 0.9, 0.05, 0.66, { at: [x, y + 0.18, z - 0.24], color: 0x8fe6ee, mat: "gloss", bevel: 0.02, seg: 1 });
    p.move({ at: [x, y - h / 2 + 0.16, z + 0.14] }, (m) => waterfallPicture(m, fw, h, { rot: [-0.05, 0, 0] }), (o, t) => scroll(o, 0, t * 0.55));
    p.move({ at: [x, 0.02, z + 0.4] }, (m) => {
      for (let i = 0; i < 12; i += 1) m.sphere(0.1 + m.rand() * 0.1, { at: [(i / 11 - 0.5) * fw * 1.15, 0, (m.rand() - 0.5) * 0.35], scale: [1.2, 0.7, 1], color: 0xf4ffff, mat: "matte", seg: 8 });
    }, (o, t) => { o.scale.y = 0.8 + Math.sin(t * 7 + x) * 0.25; o.position.x = Math.sin(t * 5 + x) * 0.03; });
    p.halo({ at: [x, 0.35, z + 0.6], color: 0xcffaff, size: fw * 1.7, alpha: 0.3 });
  }
  for (const [x, y, z] of [[-w * 0.4, 1.3, 0], [-1.2, 2.55, -0.5], [1.25, 2.5, -0.5], [w * 0.4, 1.2, 0], [-1.3, 0.95, 0.35], [1.25, 0.9, 0.35], [-3, 0.5, 0.7], [3.3, 0.5, 0.7]]) {
    if (x % 1 && y > 1) broadLeaves(p, x, z, { y, n: 7, len: 0.65 }); else bladeTuft(p, x, z, { y, n: 11, len: 0.55 });
    p.sphere(0.06, { at: [x + 0.12, y + 0.32, z + 0.18], color: BLOOMS[Math.round(Math.abs(x)) % 5], seg: 8 });
  }
  p.light({ at: [0, 3, 2], color: 0x9ff4ff, intensity: 7, distance: 8, halo: 0 });
});

/**
 * Rolling crest for `surf`: a sheet lifted into a breaking profile along Z.
 * With a `foam` seed it becomes the white water instead, a finer sheet whose
 * noise carries it above the wave only in ragged patches near the lip.
 */
function crest(w, d, h, foam = 0) {
  const geo = new PlaneGeometry(w, d, foam ? 150 : 44, foam ? 22 : 9);
  geo.rotateX(-HALF);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i); const t = pos.getZ(i) / d + 0.5;
    const up = t < 0.7 ? smooth(t / 0.7) : 1 - smooth((t - 0.7) / 0.3);
    const edge = 1 - Math.abs((2 * x) / w) ** 10;
    const bend = Math.sin(x * 0.55) * 0.22;
    const patch = foam ? (fbm(x * 1.5 + foam * 9, t * 7, { octaves: 3, seed: foam }) - 0.36 - Math.abs(t - 0.74) * 1.5) * 0.3 : 0;
    pos.setY(i, up * h * edge * (0.82 + 0.18 * Math.sin(x * 1.7)) + Math.max(-0.06, patch));
    pos.setZ(i, pos.getZ(i) + bend);
  }
  geo.computeVertexNormals();
  return geo;
}

function foamLace(p, w, d, opts) {
  p.picture(w, d, {
    key: `foam-${w}`, res: 768, transparent: true, ...opts,
    draw: (ctx, cw, ch) => {
      const edge = (x) => ch * (0.72 + 0.1 * Math.sin(x * 0.021) + 0.07 * Math.sin(x * 0.053 + 1) + 0.03 * Math.sin(x * 0.13));
      const g = ctx.createLinearGradient(0, 0, 0, ch * 0.9);
      g.addColorStop(0, "rgba(130,226,226,0.55)"); g.addColorStop(1, "rgba(215,250,245,0.55)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0);
      for (let x = 0; x <= cw; x += 6) ctx.lineTo(x, edge(x));
      ctx.lineTo(cw, 0); ctx.fill();
      ctx.lineWidth = ch * 0.07; ctx.strokeStyle = "rgba(255,255,255,0.95)"; ctx.beginPath();
      for (let x = 0; x <= cw; x += 6) ctx.lineTo(x, edge(x) - ch * 0.03);
      ctx.stroke();
      ctx.lineWidth = 2;
      for (let i = 0; i < 260; i += 1) {
        const x = hash2(i, 1, 4) * cw; const y = hash2(i, 2, 4) ** 0.6 * edge(x) * 0.95; const r = 2 + hash2(i, 3, 4) * 9;
        ctx.strokeStyle = `rgba(255,255,255,${0.35 + hash2(i, 4, 4) * 0.5})`; ctx.beginPath(); ctx.ellipse(x, y, r * 1.5, r * 0.7, 0, 0, 7); ctx.stroke();
      }
      ctx.globalCompositeOperation = "destination-in";
      const e = ctx.createLinearGradient(0, 0, cw, 0);
      e.addColorStop(0, "rgba(0,0,0,0)"); e.addColorStop(0.04, "#000"); e.addColorStop(0.96, "#000"); e.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = e; ctx.fillRect(0, 0, cw, ch);
    },
  });
}

/** Wave machine output: crests rolling south to a shoreline at z 0, then wash up the sand. */
defineProp("surf", (p, { w = 14, d = 7.5 }) => {
  p.shadow = false;
  p.picture(w + 1.2, 1.9, {
    key: "wetsand", at: [0, 0.012, 0.85], rot: [-HALF, 0, 0], res: 256, transparent: true, lit: true, finish: { roughness: 0.25 },
    draw: (ctx, cw, ch) => {
      const g = ctx.createLinearGradient(0, 0, 0, ch);
      g.addColorStop(0, "rgba(120,86,50,0.85)"); g.addColorStop(0.55, "rgba(140,102,62,0.6)"); g.addColorStop(1, "rgba(150,112,70,0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
      ctx.globalCompositeOperation = "destination-in";
      const e = ctx.createLinearGradient(0, 0, cw, 0);
      e.addColorStop(0, "rgba(0,0,0,0)"); e.addColorStop(0.08, "#000"); e.addColorStop(0.92, "#000"); e.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = e; ctx.fillRect(0, 0, cw, ch);
    },
  });
  for (let i = 0; i < 3; i += 1) {
    p.move({ at: [0, -0.13, 0] }, (m) => {
      m.add(crest(w - 0.1, 1.7, 0.5), { color: 0x0f7f9c, grad: 0x59d6d2, mat: "gloss" });
      m.add(crest(w - 0.1, 1.7, 0.5, i + 1), { at: [0, 0.01, 0], color: 0xe8fbf8, mat: "matte" });
    }, (o, t) => {
      const k = (t * 0.115 + i / 3) % 1;
      o.position.z = mix(-d, -0.75, k ** 0.9);
      o.scale.y = 0.02 + smooth(Math.min(1, k * 2.6)) * (1 - smooth(Math.max(0, (k - 0.82) / 0.18)));
    });
  }
  for (let i = 0; i < 2; i += 1) {
    p.move({ at: [0, 0.024 + i * 0.008, 0] }, (m) => foamLace(m, w, 1.9, { rot: [-HALF, 0, 0] }), (o, t) => {
      const k = (t * 0.115 * 1.5 + i / 2 + 0.2) % 1;
      const reach = Math.sin(k * Math.PI) ** 0.8;
      o.position.set(i * 0.4, 0, mix(-0.95, 0.42, reach)); o.scale.z = 0.5 + reach * 0.5;
    });
  }
});

/** A run of worn stones for pool edges, `n` tiles along X. */
defineProp("lagoonEdge", (p, { n = 4, k = 0 }) => {
  for (let i = 0; i < k; i += 1) p.rand();
  const count = Math.round(n * 2.3);
  for (let i = 0; i < count; i += 1) {
    const x = ((i + 0.5) / count - 0.5) * n;
    rock(p, 0.27 + p.rand() * 0.1, [x, 0.02, (p.rand() - 0.5) * 0.12], { scale: [1.05, 0.62 + p.rand() * 0.3, 0.85], c: 0x7a604a, top: 0xd6b48a });
    if (i % 4 === 2) bladeTuft(p, x, -0.22, { n: 8, len: 0.42 });
  }
});

defineProp("lifeguardTower", (p) => {
  p.mirror((s) => { for (const z of [-0.6, 0.6]) p.tube([[s * 0.86, 0, z * 1.25], [s * 0.66, 1.35, z]], 0.06, { color: TEAK, mat: "satin", steps: 3, seg: 8 }); });
  p.tube([[-0.84, 0.15, 0.73], [0.68, 1.2, 0.62]], 0.03, { color: TEAK, mat: "satin", steps: 3 });
  p.block(1.7, 0.12, 1.6, { at: [0, 1.32, 0], color: 0xe9dfd0, mat: "satin", seg: 1 });
  p.block(1.36, 1.05, 1.0, { at: [0, 1.44, -0.22], color: 0xd2342c, grad: 0xe85a44, mat: "satin", bevel: 0.04, seg: 1 });
  p.box(1.0, 0.46, 0.03, { at: [0, 2.05, 0.29], color: 0x9fe4f0, mat: "gloss", bevel: 0.02, seg: 1 });
  p.box(1.1, 0.06, 0.07, { at: [0, 1.8, 0.3], color: 0xf4ede0, mat: "satin", seg: 1 }); p.box(1.1, 0.06, 0.07, { at: [0, 2.3, 0.3], color: 0xf4ede0, mat: "satin", seg: 1 });
  p.picture(1.2, 0.27, { key: "lifeguard", at: [0, 1.62, 0.292], res: 256, lit: true, draw: (ctx, w, h) => { ctx.fillStyle = "#d2342c"; ctx.fillRect(0, 0, w, h); ctx.fillStyle = "#fff8ec"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `800 ${h * 0.62}px ${FONT_UI}`; ctx.fillText("LIFEGUARD", w / 2, h * 0.54, w * 0.94); } });
  p.extrude([[-1.02, 0], [1.02, 0], [0.92, 0.12], [0, 0.42], [-0.92, 0.12]], 1.62, { at: [0, 2.5, -0.08], color: 0xf4ede0, mat: "satin", bevel: 0.03 });
  for (let i = -2; i <= 2; i += 1) p.mirror((s) => p.box(1.0, 0.02, 0.17, { at: [s * 0.5, 2.79, -0.08 + i * 0.36], rot: [0, 0, s * -0.32], color: 0xd2342c, mat: "satin", bevel: 0 }));
  for (let i = 0; i < 6; i += 1) p.box(0.5, 0.05, 0.12, { at: [0, 0.2 + i * 0.21, 1.42 - i * 0.12], color: 0xe9dfd0, mat: "satin", seg: 1 });
  p.mirror((s) => { p.tube([[s * 0.27, 0.02, 1.52], [s * 0.27, 1.38, 0.78]], 0.03, { color: TEAK, steps: 3 }); p.tube([[s * 0.8, 1.44, 0.74], [s * 0.8, 1.86, 0.74], [s * 0.8, 1.86, -0.3]], 0.025, { color: 0xf4ede0, steps: 8, tension: 0 }); });
  p.torus(0.2, 0.06, { at: [0.5, 1.68, 0.8], color: 0xf4ede0, mat: "satin", seg: 20 });
  for (let i = 0; i < 4; i += 1) p.torus(0.2, 0.064, { at: [0.5, 1.68, 0.8], rot: [0, 0, i * HALF], arc: 0.5, color: 0xd2342c, mat: "satin", seg: 6 });
  p.box(0.17, 0.72, 0.09, { at: [-0.62, 1.82, 0.62], rot: [-0.2, 0, 0.12], color: 0xd2342c, mat: "gloss", bevel: 0.04, seg: 1 });
  p.post(0.025, 1.0, { at: [0.72, 2.6, -0.6], color: PAL.chrome, mat: "metal" });
  p.move({ at: [0.73, 3.42, -0.6] }, (m) => { m.box(0.6, 0.36, 0.015, { at: [0.3, 0, 0], color: 0x3fc060, mat: "fabric", bevel: 0 }); }, (o, t) => { o.rotation.y = 0.2 + Math.sin(t * 2.2) * 0.35; });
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
defineProp("palapa", (p, { r = 1.35 }) => {
  p.post(0.07, 2.4, { color: TEAK_DARK, mat: "matte", seg: 10 });
  p.radial(6, 0.42, () => p.box(0.04, 0.04, 0.95, { at: [0, 2.12, 0], rot: [0.5, 0, 0], color: TEAK_DARK, mat: "matte", bevel: 0 }));
  thatchRound(p, { r, y: 1.98, h: 0.85 });
  p.cyl(0.42, 0.42, 0.05, { at: [0, 0.72, 0], color: TEAK, mat: "satin", seg: 24 });
  tropicalDrink(p, [0.24, 0.745, 0.18]); tropicalDrink(p, [-0.22, 0.745, 0.2], 0xf25c8a);
});

/** Teak lounger, feet toward +Z. */
function lounger(p, { c = 0xf3e6cd, towel = 0x2fb6b4, stuff = true }) {
  p.mirror((s) => { p.box(0.06, 0.07, 1.9, { at: [s * 0.32, 0.27, 0], color: TEAK, mat: "satin", seg: 1 }); for (const z of [-0.8, 0.8]) p.post(0.03, 0.26, { at: [s * 0.32, 0, z], color: TEAK_DARK, seg: 8 }); });
  p.box(0.6, 0.1, 1.2, { at: [0, 0.34, 0.33], color: c, mat: "fabric", bevel: 0.045, seg: 2 });
  p.group({ at: [0, 0.32, -0.26], rot: [0.62, 0, 0] }, () => {
    p.box(0.66, 0.04, 0.78, { at: [0, -0.04, -0.38], color: TEAK, mat: "satin", bevel: 0.01, seg: 1 });
    p.box(0.6, 0.1, 0.76, { at: [0, 0.03, -0.38], color: c, mat: "fabric", bevel: 0.045, seg: 2 });
    p.box(0.42, 0.11, 0.2, { at: [0, 0.12, -0.6], color: towel, mat: "fabric", bevel: 0.05, seg: 2 });
  });
  p.box(0.46, 0.025, 0.86, { at: [0, 0.4, 0.46], color: towel, mat: "fabric", bevel: 0.01, seg: 1 });
  for (const z of [0.12, 0.72, 0.82]) p.box(0.462, 0.027, 0.045, { at: [0, 0.4, z], color: 0xf6ead2, mat: "fabric", bevel: 0 });
  p.box(0.61, 0.05, 0.02, { at: [0, 0.39, 0.95], color: towel, mat: "fabric", bevel: 0 });
  if (stuff) {
    p.cyl(0.17, 0.17, 0.03, { at: [0.62, 0.3, -0.2], color: TEAK, mat: "satin", seg: 16 }); p.post(0.025, 0.3, { at: [0.62, 0, -0.2], color: TEAK_DARK, seg: 8 });
    tropicalDrink(p, [0.62, 0.315, -0.2]);
    p.mirror((s) => p.box(0.08, 0.025, 0.2, { at: [0.56 + s * 0.055, 0.015, 0.42], color: 0xe85a44, mat: "satin", bevel: 0.01, seg: 1 }));
  }
}

/** One lounger per towel, `gap` apart along X; `c` plants an umbrella behind the middle. */
defineProp("loungerRow", (p, { towels = [0x2fb6b4, 0xff9a76], gap = 1.7, c = null }) => {
  towels.forEach((towel, i) => p.group({ at: [(i - (towels.length - 1) / 2) * gap, 0, 0] }, () => lounger(p, { towel })));
  if (c != null) p.group({ at: [towels.length > 1 ? 0 : -0.7, 0, -0.6] }, () => parasol(p, { c }));
});

/** Thatched towel desk, clerk side to the north. */
defineProp("towelHut", (p, { w = 3 }) => {
  p.mirror((s) => { for (const z of [-0.85, 0.45]) p.post(0.07, 2.45, { at: [s * (w / 2 - 0.05), 0, z], color: BAMBOO, mat: "satin", seg: 10 }); });
  p.block(w, 0.9, 0.5, { at: [0, 0, 0.45], color: TEAK, mat: "satin", seg: 1 });
  for (let i = 0; i < w * 4; i += 1) p.post(0.05, 0.86, { at: [-w / 2 + 0.14 + i * 0.25, 0, 0.71], color: i % 2 ? BAMBOO : 0xb0843e, mat: "satin", seg: 8 });
  p.box(w + 0.16, 0.08, 0.68, { at: [0, 0.94, 0.46], color: TEAK_DARK, mat: "gloss", bevel: 0.03, seg: 1 });
  p.block(w - 0.2, 1.9, 0.1, { at: [0, 0, -0.95], color: TEAK_DARK, mat: "satin", seg: 1 });
  const tones = [0x2fb6b4, 0xf6ead2, 0xff9a76, 0xf6ead2];
  for (let r = 0; r < 4; r += 1) {
    p.box(w - 0.3, 0.04, 0.4, { at: [0, 0.52 + r * 0.4, -0.72], color: BAMBOO, mat: "satin", bevel: 0.01, seg: 1 });
    for (let i = 0; i < w * 4.4; i += 1) p.cyl(0.1, 0.1, 0.34, { at: [-w / 2 + 0.3 + i * 0.22, 0.64 + r * 0.4, -0.7], rot: [HALF, 0, 0], color: tones[(i + r) % 4], mat: "fabric", seg: 10 });
  }
  for (let i = 0; i < 5; i += 1) p.box(0.42, 0.075, 0.3, { at: [-w / 2 + 0.45, 1.02 + i * 0.075, 0.45], color: tones[i % 4], mat: "fabric", bevel: 0.03, seg: 1 });
  p.torus(0.1, 0.012, { at: [w / 2 - 0.4, 1.09, 0.45], color: PAL.gold, mat: "metal", seg: 16 }); p.sphere(0.07, { at: [w / 2 - 0.4, 0.98, 0.45], to: HALF, color: PAL.gold, mat: "metal" });
  p.picture(1.5, 0.42, { key: "towels", at: [0.1, 0.46, 0.77], res: 256, lit: true, draw: (ctx, cw, ch) => { ctx.fillStyle = "#f3e6cd"; ctx.fillRect(0, 0, cw, ch); ctx.strokeStyle = "#15808c"; ctx.lineWidth = 6; ctx.strokeRect(6, 6, cw - 12, ch - 12); ctx.fillStyle = "#15808c"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `${ch * 0.6}px ${FONT_SCRIPT}`; ctx.fillText("Towels & Tubes", cw / 2, ch * 0.54, cw * 0.88); } });
  thatch(p, { w: w + 0.9, d: 2.3, h: 0.95, y: 2.3, tiers: 3 });
  p.mirror((s) => { p.sphere(0.08, { at: [s * (w / 2 - 0.2), 2.1, 0.75], color: 0xffc070, mat: "glow", boost: 1.7, seg: 10 }); p.halo({ at: [s * (w / 2 - 0.2), 2.1, 0.85], color: 0xffb060, size: 1.2, alpha: 0.35 }); });
});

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

/** Inflatable drifting on the water. `kind`: ring, flamingo, lounge, duck. */
defineProp("poolFloat", (p, { kind = "ring", drift = 0.5, c = 0xff8ab0 }) => {
  p.move({}, (m) => {
    if (kind === "lounge") {
      for (let i = 0; i < 5; i += 1) m.capsule(0.13, 0.9, { at: [0, 0.1, -0.5 + i * 0.25], rot: [0, 0, HALF], color: i % 2 ? 0xfff4dc : c, mat: "gloss", seg: 10 });
      m.capsule(0.15, 0.9, { at: [0, 0.28, -0.68], rot: [0, 0, HALF], color: c, mat: "gloss", seg: 10 });
      return;
    }
    m.torus(0.42, 0.16, { at: [0, 0.1, 0], rot: [HALF, 0, 0], color: c, mat: "gloss", seg: 26, tubeSeg: 12 });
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
  }, (o, t, i) => {
    const k = t * 0.18 + i * 1.7 + kind.length;
    o.position.set(Math.sin(k) * drift, Math.sin(t * 1.4 + i * 2) * 0.05 - 0.06, Math.cos(k * 0.8) * drift * 0.6);
    o.rotation.set(Math.sin(t * 1.1 + i) * 0.06, Math.sin(k * 0.7) * 0.7, Math.cos(t * 1.3 + i) * 0.06);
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
  p.box(0.9, 1.3, 0.05, { at: [0, 0.66, -0.32], rot: [0.22, 0, 0], color: TEAK_DARK, mat: "satin", seg: 1 });
});

defineProp("iceCart", (p) => {
  p.block(1.5, 0.72, 0.76, { at: [0, 0.22, 0], color: 0x2fb6b4, grad: 0x7de8e0, mat: "gloss", bevel: 0.08, seg: 1 });
  for (let i = 0; i < 7; i += 1) p.box(0.1, 0.5, 0.02, { at: [-0.6 + i * 0.2, 0.58, 0.385], color: 0xfff4dc, mat: "gloss", bevel: 0 });
  p.box(1.6, 0.07, 0.86, { at: [0, 0.97, 0], color: 0xf4ede0, mat: "lacquer", bevel: 0.03, seg: 1 });
  const scoops = [0xff9ab8, 0xfff0c8, 0x8a5a3a, 0x9ae0b0, 0xffb45a];
  for (let i = 0; i < 5; i += 1) p.sphere(0.12, { at: [-0.5 + i * 0.25, 1.0, 0.12], to: HALF, color: scoops[i], mat: "satin", seg: 12 });
  p.mirror((s) => { p.torus(0.22, 0.03, { at: [s * 0.5, 0.24, 0.42], color: PAL.gold, mat: "metal", seg: 20 }); p.radial(1, 0, () => { for (let k = 0; k < 4; k += 1) p.box(0.4, 0.02, 0.02, { at: [s * 0.5, 0.24, 0.42], rot: [0, 0, k * Math.PI / 4], color: PAL.gold, mat: "metal", bevel: 0 }); }); });
  p.group({ at: [0.45, 0.95, -0.15] }, () => parasol(p, { r: 0.95, y: 1.15, c: 0xf25c8a, c2: 0xfff4dc }));
  for (let i = 0; i < 3; i += 1) { p.cone(0.05, 0.16, { at: [-0.62 + i * 0.13, 1.09, -0.22], rot: [Math.PI, 0, 0], color: 0xd89a54, mat: "matte", seg: 8 }); p.sphere(0.06, { at: [-0.62 + i * 0.13, 1.2, -0.22], color: scoops[i], seg: 8 }); }
});

// ─── Beyond the walls ──────────────────────────────────────────────────────

/** Clipped shrubs for the top of a garden wall, `n` tiles along X. */
defineProp("shrubRow", (p, { n = 6, k = 0 }) => {
  for (let i = 0; i < k; i += 1) p.rand();
  for (let i = 0; i < n * 2.2; i += 1) {
    const x = (i + 0.5) / 2.2 - n / 2;
    p.blobby(0.42 + p.rand() * 0.16, { at: [x, 0.16, (p.rand() - 0.5) * 0.7], scale: [1.1, 0.85, 1], color: PAL.leafDark, grad: i % 3 ? PAL.leaf : PAL.leafLight, mat: "leaf" });
    if (i % 4 === 1) p.sphere(0.07, { at: [x + 0.1, 0.52, 0.3], color: BLOOMS[Math.floor(p.rand() * 5)], seg: 7 });
  }
});

/** The gold glass tower's lower floors, seen over the north wall. */
defineProp("resortFacade", (p, { night = false }) => {
  p.grounding = 0; p.shadow = false;
  const glass = (w, h, at, r, key) => p.group({ at, rot: [0, r, 0] }, () => {
    p.picture(w, h, {
      key: `facade-${key}-${night}`, at: [0, h / 2, 0.02], res: 768, boost: night ? 0.95 : 0.8,
      draw: (ctx, cw, ch) => {
        const g = ctx.createLinearGradient(0, 0, cw * 0.3, ch);
        for (const [o, c] of night ? [[0, "#2a1a3a"], [1, "#4a2434"]] : [[0, "#ffe2a0"], [0.5, "#d99a44"], [1, "#a86a30"]]) g.addColorStop(o, c);
        ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
        const nx = Math.round(w * 1.6); const ny = Math.round(h * 1.9); const sx = cw / nx; const sy = ch / ny;
        for (let y = 0; y < ny; y += 1) for (let x = 0; x < nx; x += 1) {
          const v = hash2(x, y, key.length); const lit = v > (night ? 0.52 : 0.8);
          ctx.fillStyle = lit ? (night ? ["#ffc877", "#ffe0a8", "#ff9a62"][Math.floor(v * 30) % 3] : "#fff2c8") : (night ? "rgba(12,8,28,0.7)" : `rgba(120,66,26,${0.25 + v * 0.35})`);
          ctx.fillRect(x * sx + sx * 0.1, y * sy + sy * 0.16, sx * 0.8, sy * 0.66);
        }
        ctx.fillStyle = night ? "rgba(255,190,100,0.35)" : "rgba(255,240,200,0.75)";
        for (let x = 0; x <= nx; x += 4) ctx.fillRect(x * sx - 2, 0, 4, ch);
      },
    });
    p.box(w + 0.2, 0.3, 0.5, { at: [0, h + 0.1, 0], color: PAL.gold, mat: "metal", bevel: 0.05, seg: 1 });
  });
  glass(14, 13, [0, 2.6, -4], 0, "mid"); glass(17, 13, [-14.4, 2.6, -1.2], 0.36, "west"); glass(17, 13, [14.4, 2.6, -1.2], -0.36, "east");
  // Podium with lit arcades.
  p.block(44, 2.7, 2.4, { at: [0, 0, 0.4], color: night ? 0x5a4048 : 0xc09a6a, mat: "matte", bevel: 0.1, seg: 1 });
  p.box(44.4, 0.3, 2.8, { at: [0, 2.75, 0.4], color: PAL.gold, mat: "satin", bevel: 0.08, seg: 1 });
  for (let i = 0; i < 17; i += 1) {
    const x = (i - 8) * 2.6;
    p.extrude([[-0.75, 0], [0.75, 0], [0.75, 1.3], [0.5, 1.8], [0, 2.02], [-0.5, 1.8], [-0.75, 1.3]], 0.1, { at: [x, 0.2, 1.62], color: 0xffb868, grad: 0x7a3418, mat: "glow", boost: night ? 0.8 : 0.7 });
    p.extrude([[-0.95, 0], [0.95, 0], [0.95, 1.4], [0.62, 2.0], [0, 2.26], [-0.62, 2.0], [-0.95, 1.4]], 0.06, { at: [x, 0.2, 1.6], color: night ? 0x3a2430 : 0x8a5a38, mat: "matte" });
    p.mirror((s) => p.box(0.05, 1.9, 0.05, { at: [x + s * 0.25, 1.1, 1.7], color: 0x4a2a1c, bevel: 0 })); p.box(1.5, 0.05, 0.05, { at: [x, 1.35, 1.7], color: 0x4a2a1c, bevel: 0 });
    p.post(0.14, 2.5, { at: [x + 1.3, 0, 1.75], color: 0xe6cba0, mat: "satin", seg: 12 });
  }
});

// ─── Cabanas ───────────────────────────────────────────────────────────────

/** Private cabana, 3.6 by 2.7: pergola front, canopy over the sofa, fan, fruit. */
defineProp("cabana", (p, { c = 0x15808c, sheer = 0xfff4e0 }) => {
  const W = 1.72; const D = 1.22; const H = 2.35;
  p.box(3.7, 0.1, 2.75, { at: [0, 0.05, 0], color: TEAK, mat: "satin", bevel: 0.03, seg: 1 });
  for (let i = 1; i < 9; i += 1) p.box(3.68, 0.008, 0.02, { at: [0, 0.103, -1.35 + i * 0.3], color: TEAK_DARK, bevel: 0 });
  p.mirror((s) => {
    for (const z of [-D, D]) { p.block(0.13, H, 0.13, { at: [s * W, 0.1, z], color: 0xf4ede0, mat: "satin", bevel: 0.03, seg: 1 }); drape(p, s * (W - 0.1), z + (z > 0 ? -0.12 : 0.12), H, sheer, 0.21); }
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
  p.block(W * 2, 1.9, 0.04, { at: [0, 0.1, -D], color: c, mat: "fabric", bevel: 0 });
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
  for (let i = 0; i < 26; i += 1) { const a = p.rand() * TAU; const r = Math.sqrt(p.rand()) * 1.2; p.sphere(0.03 + p.rand() * 0.045, { at: [Math.cos(a) * r, -0.05, Math.sin(a) * r], scale: [1, 0.5, 1], color: 0xffffff, mat: "gloss", seg: 6 }); }
  for (let i = 0; i < 3; i += 1) p.move({ at: [(i - 1) * 0.85, 0.2, 0.2 - (i % 2) * 0.7] }, (m) => steam(m, 1.5), (o, t, n) => {
    const k = (t * 0.16 + i / 3 + n * 0.21) % 1;
    o.position.set(Math.sin(t * 0.5 + i) * 0.2, k * 1.7, 0); o.scale.setScalar(Math.sin(k * Math.PI) * (0.7 + k * 0.7) + 0.001);
  });
  p.light({ at: [0, 3, 0], color: 0x7af4ff, intensity: 4, distance: 6, halo: 0 });
});

function steam(p, s) {
  p.picture(s, s, {
    key: "steam", res: 128, transparent: true, rot: [-0.7, 0, 0],
    draw: (ctx, w, h) => {
      for (let i = 0; i < 16; i += 1) {
        const x = w * (0.3 + hash2(i, 1, 8) * 0.4); const y = h * (0.3 + hash2(i, 2, 8) * 0.4); const r = w * (0.12 + hash2(i, 3, 8) * 0.16);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, "rgba(255,250,244,0.11)"); g.addColorStop(1, "rgba(255,250,244,0)");
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      }
    },
  });
}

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
  }, (o, t) => { o.position.y = Math.sin(t * 3.1 + k * 2.1) > -0.35 ? 0 : -0.03; }));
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

// ─── Night rave ────────────────────────────────────────────────────────────

function truss(p, a, b, s = 0.22) {
  const [ax, ay, az] = a; const len = Math.hypot(b[0] - ax, b[1] - ay, b[2] - az); const upright = Math.abs(b[1] - ay) > len * 0.9;
  p.group({ at: [(ax + b[0]) / 2, (ay + b[1]) / 2, (az + b[2]) / 2], rot: upright ? [0, 0, 0] : [0, 0, HALF] }, () => {
    for (const x of [-1, 1]) for (const z of [-1, 1]) p.cyl(0.028, 0.028, len, { at: [x * s, 0, z * s], color: PAL.steel, mat: "brushed", seg: 6 });
    const n = Math.round(len / 0.5);
    for (let i = 0; i < n; i += 1) { const y = -len / 2 + (i + 0.5) * (len / n); const f = i % 2 ? 1 : -1; for (const z of [-1, 1]) { p.box(0.024, 0.62, 0.024, { at: [0, y, z * s], rot: [0, 0, f * 0.72], color: PAL.chrome, mat: "brushed", bevel: 0 }); p.box(0.024, 0.62, 0.024, { at: [z * s, y, 0], rot: [f * 0.72, 0, 0], color: PAL.chrome, mat: "brushed", bevel: 0 }); } }
  });
}

/** The rave's landmark: truss gate, a moon-over-lagoon LED wall, moving heads. */
defineProp("raveStage", (p, { w = 15, h = 4.4 }) => {
  p.grounding = 0;
  const top = h + 1.1;
  p.mirror((s) => { truss(p, [s * (w / 2 + 0.55), 0, 0], [s * (w / 2 + 0.55), top, 0]); p.block(0.9, 0.12, 0.9, { at: [s * (w / 2 + 0.55), 0, 0], color: 0x2a2632, mat: "satin", seg: 1 }); p.box(0.07, h, 0.05, { at: [s * (w / 2 + 0.15), h / 2 + 0.5, 0.1], color: 0x35e0ff, mat: "glow", boost: 1.7, bevel: 0 }); });
  truss(p, [-w / 2 - 0.55, top, 0], [w / 2 + 0.55, top, 0]);
  p.block(w + 0.2, 0.5, 0.5, { at: [0, 0, -0.1], color: 0x15121a, mat: "satin", seg: 1 });
  p.box(w + 0.2, h + 0.14, 0.14, { at: [0, h / 2 + 0.52, -0.1], color: 0x0a0810, mat: "satin", bevel: 0.03, seg: 1 });
  p.picture(w, h, { key: "rave-moon", at: [0, h / 2 + 0.52, -0.02], res: 768, boost: 1.05, draw: moonlight });
  // Equaliser running along the wall's foot.
  for (let k = 0; k < 3; k += 1) p.move({ at: [0, 0.52, 0.03] }, (m) => {
    for (let i = k; i < 45; i += 3) { const x = (i / 44 - 0.5) * (w - 0.4); const bar = 0.35 + 0.75 * hash2(i, 5) * (1 - Math.abs(x) / w); m.box(0.2, bar, 0.03, { at: [x, bar / 2, 0], color: 0xff3fa8, grad: 0x35e0ff, mat: "glow", boost: 1.1, bevel: 0 }); }
  }, (o, t) => { o.scale.y = 0.55 + 0.45 * Math.abs(Math.sin(t * (4.2 + k * 0.7) + k * 1.9)); });
  p.box(w + 0.2, 0.05, 0.05, { at: [0, 0.48, 0.18], color: 0xff4fa8, mat: "glow", boost: 1.9, bevel: 0 });
  // Moving heads hang off the top truss and sweep the sand.
  const tones = [0xff4fb8, 0x4ae0ff, 0xa06aff, 0xffc04a, 0x4ae0ff, 0xff4fb8];
  tones.forEach((c, i) => {
    const x = (i - 2.5) * (w / 6);
    p.cyl(0.13, 0.16, 0.3, { at: [x, top - 0.4, 0.1], color: 0x1c1824, mat: "satin", seg: 12 }); p.sphere(0.12, { at: [x, top - 0.56, 0.16], color: c, mat: "glow", boost: 2.4, seg: 10 }); p.halo({ at: [x, top - 0.56, 0.35], color: c, size: 2.1, alpha: 0.5 });
    p.move({ at: [x, top - 0.56, 0.16], rot: [-0.95, 0, 0] }, (m) => rayPicture(m, 1.7, 11, c, 0.42, { at: [0, -5.5, 0], boost: 1.1 }), (o, t) => { o.rotation.z = Math.sin(t * 0.9 + i * 1.3) * 0.42; o.rotation.x = Math.sin(t * 0.6 + i) * 0.12; });
  });
  p.light({ at: [-w * 0.3, 3.6, 3], color: 0xff4fb8, intensity: 14, distance: 9, halo: 0 }); p.light({ at: [w * 0.3, 3.6, 3], color: 0x4ad0ff, intensity: 14, distance: 9, halo: 0 });
});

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

/** Fan of thin beams that opens and closes; aim it with `r`. */
defineProp("laserFan", (p, { c = 0x4aff9a, n = 7, len = 14 }) => {
  p.shadow = false;
  p.block(0.4, 0.3, 0.4, { color: 0x15121a, mat: "satin", seg: 1 }); p.box(0.28, 0.06, 0.03, { at: [0, 0.2, 0.21], color: c, mat: "glow", boost: 2.2, bevel: 0 });
  p.halo({ at: [0, 0.25, 0.3], color: c, size: 1.4, alpha: 0.5 });
  for (const s of [-1, 1]) p.move({ at: [0, 0.22, 0.15] }, (m) => {
    for (let i = 0; i < n; i += 1) m.group({ rot: [-0.32, s * (i + 0.5) * 0.085, 0] }, () => m.box(0.016, 0.016, len, { at: [0, 0, len / 2], color: c, mat: "glow", boost: 1.3, bevel: 0 }));
  }, (o, t) => { o.rotation.y = s * (0.12 + 0.3 * Math.sin(t * 0.8) ** 2); o.rotation.x = Math.sin(t * 0.5) * 0.09; });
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
  }), (o, t) => { o.position.x = Math.sin(t * 0.5 + i * 2.3) * (w / 2 - 1.6); o.position.z = Math.cos(t * 0.37 + i * 1.7) * (d / 2 - 1.4); o.rotation.y = t * 0.6 + i; }));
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

/** Curved neon bar for the night beach, customers on +Z. */
defineProp("neonBar", (p, { w = 4, c = 0xff4fb8, c2 = 0x35e0ff }) => {
  p.block(w, 0.95, 0.6, { color: 0x17102a, mat: "gloss", bevel: 0.05, seg: 1 });
  for (let i = 0; i < 4; i += 1) p.box(w - 0.1, 0.035, 0.03, { at: [0, 0.16 + i * 0.19, 0.31], color: i % 2 ? c2 : c, mat: "glow", boost: 1.5, bevel: 0 });
  p.box(w + 0.16, 0.08, 0.8, { at: [0, 0.99, 0.04], color: 0x9a7af0, mat: "lacquer", bevel: 0.03, seg: 1 }); p.box(w + 0.1, 0.02, 0.02, { at: [0, 0.94, 0.45], color: c2, mat: "glow", boost: 1.8, bevel: 0 });
  for (let i = 0; i < w * 2.4; i += 1) p.cyl(0.045, 0.036, 0.14, { at: [-w / 2 + 0.3 + i * 0.4, 1.1, 0.1 + (i % 3) * 0.1], color: [c, c2, 0xffe04a, 0x7affb0][i % 4], mat: "glow", boost: 0.8, seg: 10 });
  p.block(w - 0.4, 1.5, 0.3, { at: [0, 0, -1.25], color: 0x120c1e, mat: "satin", seg: 1 }); p.box(w - 0.6, 0.6, 0.02, { at: [0, 1.15, -1.09], color: c2, grad: c, mat: "glow", boost: 0.55, bevel: 0 });
  for (let i = 0; i < w * 5; i += 1) { const h = 0.22 + p.rand() * 0.12; p.cyl(0.04, 0.042, h, { at: [-w / 2 + 0.36 + i * 0.19, 0.88 + h / 2, -1.02], color: [0x7a5af0, 0xf25c8a, 0x3ad0e0, 0xf0d060][Math.floor(p.rand() * 4)], mat: "gloss", seg: 8 }); }
  p.mirror((s) => { p.post(0.045, 2.5, { at: [s * (w / 2 + 0.05), 0, -1.2], color: BAMBOO, seg: 8 }); p.post(0.045, 2.5, { at: [s * (w / 2 + 0.05), 0, 0.1], color: BAMBOO, seg: 8 }); });
  p.tube([[-w / 2, 2.5, 0.1], [-w / 4, 2.35, 0.1], [0, 2.5, 0.1], [w / 4, 2.35, 0.1], [w / 2, 2.5, 0.1]], 0.03, { color: c, mat: "glow", boost: 1.8, steps: 24 });
  p.light({ at: [0, 2.9, 1.2], color: c, intensity: 8, distance: 6, halo: 0 });
});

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

/** Swims a loop of radii `rx`, `rz` around `at`; the heading follows the path. */
function swim(p, { at = [0, 1, 0], rx, rz, speed, phase = 0, bob = 0.15, sway = 0.12, bank = 0 }, build) {
  const dir = Math.sign(speed);
  p.move({ at }, build, (o, t, i) => {
    const a = t * speed + phase + i * 2.1;
    o.position.set(Math.cos(a) * rx, Math.sin(a * 2.3) * bob, Math.sin(a) * rz);
    o.rotation.set(0, Math.atan2(-Math.sin(a) * rx * dir, Math.cos(a) * rz * dir) + Math.sin(t * 3.2 + phase) * sway, Math.sin(t * 1.3 + phase) * bank);
  });
}

/** Moving sea life for a tank. `cast` lists what swims and how far it roams. */
defineProp("reefSwimmers", (p, { cast = [] }) => {
  p.shadow = false;
  cast.forEach(({ kind, s = 1, c, n = 22, ...path }, k) => swim(p, { phase: k * 1.9, ...path, bank: kind === "ray" ? 0.22 : 0.05, sway: kind === "shoal" ? 0.04 : 0.12 }, (m) => {
    if (kind === "shark") shark(m, s * 2.4, { c: c ?? 0x5a7a90 });
    if (kind === "hammer") shark(m, s * 2.5, { c: c ?? 0x6a7f86, hammer: true });
    if (kind === "ray") ray(m, s, c);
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
    if (kind === 4) { p.cyl(0.16, 0.2, 0.2, { at: [0, 0.1, 0], color: 0x8a4a7a, seg: 12 }); for (let i = 0; i < 20; i += 1) { const a = i * 2.4; const q = Math.sqrt(i / 20) * 0.26; p.capsule(0.026, 0.22, { at: [Math.cos(a) * q * 1.3, 0.3, Math.sin(a) * q * 1.3], rot: [Math.sin(a) * q * 2, 0, -Math.cos(a) * q * 2], color: c, mat: "glow", boost: 0.55, seg: 5 }); } }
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
function seabed(p, w, d, rise = 0.5) {
  const bed = new PlaneGeometry(w, d, Math.round(w * 2), Math.round(d * 2)); bed.rotateX(-HALF);
  const pos = bed.attributes.position; for (let i = 0; i < pos.count; i += 1) pos.setY(i, -0.42 + fbm(pos.getX(i) * 0.4, pos.getZ(i) * 0.5, { octaves: 3, seed: 5 }) * 0.4 + Math.max(0, -pos.getZ(i) / d) * rise);
  bed.computeVertexNormals(); p.add(bed, { color: 0x8a9a78, grad: 0x1a5a78, mat: "matte" });
}

/** Reef heads gathered on boulders, so the seabed reads as gardens rather than dots. */
function bommie(p, x, z, s, n) {
  rock(p, 0.62 * s, [x, 0, z], { c: 0x16384c, top: 0x4a7a84, scale: [1.3, 0.8, 0.95] }); rock(p, 0.42 * s, [x + 0.6 * s, -0.05, z + 0.25], { c: 0x16384c, top: 0x4a7a84 });
  for (let i = 0; i < 7; i += 1) { const a = i * 0.9 + n; coral(p, x + Math.cos(a) * 0.85 * s, z + Math.sin(a) * 0.55 * s, s * (0.75 + p.rand() * 0.5), (i + n) % 5, CORAL[(i + n * 2) % 6], i % 3 ? -0.12 : 0.3 * s); }
}

/** The tunnel's sea, `w` by `d`: gardens, kelp, and with `h` a painted distance and god rays. */
defineProp("reefOcean", (p, { w = 26, d = 9, h = 0 }) => {
  p.grounding = 0; p.shadow = false;
  seabed(p, w, d, h ? 0.6 : 0.1);
  const n = Math.round(w * d / 17);
  for (let i = 0; i < n; i += 1) bommie(p, ((i + 0.5) / n - 0.5) * (w - 2.4), (((i * 3) % 5) / 4 - 0.5) * (d - 2.4) + 0.3, h ? 1 + ((i * 7) % 4) * 0.12 : 0.85, i);
  if (!h) return;
  p.picture(w, h, { key: "reef-ocean", at: [0, h / 2 - 0.4, -d / 2 + 0.06], res: 1024, boost: 0.95, draw: oceanBackdrop });
  for (let i = 0; i < 16; i += 1) { const x = (i / 15 - 0.5) * (w - 1.2); if (Math.abs(x) > 3.4) kelp(p, x, -d * 0.4 + p.rand() * d * 0.2, 1.8 + p.rand() * 1.8); }
  for (let i = 0; i < 9; i += 1) rayPicture(p, 1.3 + p.rand() * 1.3, 6.4, 0xb8f4ff, 0.3, { at: [(i - 4) * 2.8 + p.rand(), 2.4, -d * 0.3 + (i % 3) * 1.9], rot: [0, 0, -0.28] });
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
  p.light({ at: [0, 3, 1], color: 0xffc890, intensity: 5, distance: 4.5, halo: 0 });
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
    const b = t * 1.5 + ph + i; o.position.set(Math.sin(t * 0.31 + ph + i) * 0.14, Math.sin(t * 0.42 + ph + i * 1.3) * (h - 1) * 0.24 + Math.sin(b) * 0.03, Math.cos(t * 0.27 + ph) * 0.14);
    const q = 1 + Math.sin(b) * 0.11; o.scale.set(q, 2 - q, q); o.rotation.z = Math.sin(t * 0.5 + ph) * 0.18;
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
  p.group({ at: [0, y, 0], scale: [sx, 1, 1] }, () => p.move({}, (m) => m.picture(r * 2, r * 2, {
    key: `disc-${tones.join("-")}`, rot: [-HALF, 0, 0], res: 384, transparent: true, lit: true, finish: { roughness: 0.12, envMapIntensity: 1.2 },
    draw: (ctx, w) => {
      const c = w / 2; const g = ctx.createRadialGradient(c, c, 0, c, c, c); g.addColorStop(0, tones[0]); g.addColorStop(1, tones[1]); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c, c, c, 0, 7); ctx.fill(); ctx.save(); ctx.clip();
      for (let i = 0; i < 64; i += 1) { ctx.strokeStyle = `rgba(220,255,245,${0.12 + hash2(i, 3, 2) * 0.25})`; ctx.lineWidth = 1.5 + hash2(i, 4, 2) * 2; ctx.beginPath(); ctx.arc(hash2(i, 1, 2) * w, hash2(i, 2, 2) * w, 12 + hash2(i, 5, 2) * 26, hash2(i, 6, 2) * 6, hash2(i, 6, 2) * 6 + 2.4); ctx.stroke(); }
      ctx.restore();
    },
  }), (o, t) => { o.rotation.y = Math.sin(t * 0.12) * 0.5; }));
}

/** Knee-high rock pool with starfish, urchins and two small rays. */
defineProp("touchPool", (p, { r = 1.9 }) => {
  p.cyl(r, r + 0.1, 0.42, { at: [0, 0.21, 0], ...STONE, seg: 30 }); poolDisc(p, r - 0.2, 0.5, ["#1f9ab0", "#0c5a78"]);
  const ring = Math.round(r * 11); for (let i = 0; i < ring; i += 1) { const a = i / ring * TAU; rock(p, 0.3 + p.rand() * 0.07, [Math.sin(a) * (r - 0.02), 0.42 + p.rand() * 0.06, Math.cos(a) * (r - 0.02)], { c: 0x33423e, top: 0x7e8a74, scale: [1, 0.6, 0.8] }); }
  for (let i = 0; i < 7; i += 1) { const a = i * 0.93; const q = r * (0.35 + (i % 3) * 0.17); const c = [0xff7a3c, 0xe0409a, 0xffc04a][i % 3];
    p.group({ at: [Math.cos(a) * q, 0.535, Math.sin(a) * q], rot: [0, a, 0] }, () => { if (i % 3 === 2) { p.sphere(0.1, { color: 0x3a1a4a, seg: 10 }); for (let k = 0; k < 22; k += 1) { const b = k * 2.4; const e = 0.2 + (k / 22) * 1.1; p.cone(0.012, 0.16, { at: [Math.cos(b) * Math.sin(e) * 0.13, Math.cos(e) * 0.13, Math.sin(b) * Math.sin(e) * 0.13], rot: [Math.sin(b) * e, 0, -Math.cos(b) * e], color: 0x7a3a9a, seg: 4 }); } } else { p.radial(5, 0.1, () => p.capsule(0.045, 0.15, { rot: [HALF, 0, 0], scale: [1, 1, 0.6], color: c, mat: "matte", seg: 8 })); p.sphere(0.07, { scale: [1, 0.6, 1], color: c, mat: "matte", seg: 10 }); } }); }
  coral(p, 0.15, -0.25, 0.75, 0, 0xff6a7a, 0.45); coral(p, -0.4, 0.1, 0.55, 1, 0xffd05a, 0.42); coral(p, 0.55, 0.35, 0.5, 2, 0xc05ae0, 0.42);
  swim(p, { at: [0, 0.56, 0], rx: r * 0.62, rz: r * 0.62, speed: 0.35, bob: 0.01, sway: 0.1, bank: 0.08 }, (m) => ray(m, 0.46, 0x9a7a5a));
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
