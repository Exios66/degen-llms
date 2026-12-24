/** The hotel wing: lobbies, lifts, guest floors, the suite, the Delano and the spa. */
import { PlaneGeometry } from "../../../vendor/three.bundle.js";
import { FONT_DISPLAY, FONT_SCRIPT, FONT_UI, PAL, css, defineProp, seeded, valueNoise } from "../kit.js";
import { FLOORS, WALLS } from "../surfaces.js";

const TAU = Math.PI * 2;
/** Turns a ring flat, or a cylinder to point at the camera. */
const FLAT = [Math.PI / 2, 0, 0];
const ACROSS = [0, 0, Math.PI / 2];
const CREAM = 0xe2cfa8;
const TEAK = 0x7a4a28;
const LINEN = 0xf2ece0;
const GOLD = { color: PAL.gold, mat: "metal" };
const PALE_GOLD = { color: PAL.goldLight, mat: "metal" };
/** Gilding for broad upright faces: true metal only mirrors the dark there. */
const GILT = { color: 0xd8982e, mat: "gloss" };
const PALE_GILT = { color: 0xf0c060, mat: "gloss" };

// ─── Shared pieces ─────────────────────────────────────────────────────────

/** Lightly bevelled box: a third of the triangles of `p.box`. */
const slab = (p, w, h, d, opts) => p.box(w, h, d, { seg: 1, ...opts });
/** Unbevelled box, for tiles, slats and strips. */
const tile = (p, w, h, d, opts) => p.box(w, h, d, { bevel: 0, ...opts });
const strip = (p, w, h, d, at, color, boost = 1.6) => tile(p, w, h, d, { at, color, mat: "glow", boost });
/** Horizontal brass ring. */
const ring = (p, r, y, tube = 0.02, opts = {}) => p.torus(r, tube, { at: [0, y, 0], rot: FLAT, ...GOLD, tubeSeg: 6, ...opts });
const knob = (p, x, y, z, r = 0.022) => p.sphere(r, { at: [x, y, z], ...PALE_GOLD, seg: 7 });
/** Evenly spaced positions across a width: calls `fn(x, i)`. */
const across = (n, w, fn) => { for (let i = 0; i < n; i += 1) fn(-w / 2 + (i + 0.5) * (w / n), i); };

function candle(p, x, y, z, h = 0.16, r = 0.035) {
  p.cyl(r, r, h, { at: [x, y + h / 2, z], color: 0xf3e6cd, grad: 0xffc98a, seg: 9 });
  p.sphere(r * 0.62, { at: [x, y + h + r, z], scale: [0.8, 1.7, 0.8], color: 0xffb050, mat: "glow", boost: 2.2, seg: 6 });
}

/** Flat leaf from its four corners [x, y]: top left, top right, bottom left, bottom right. Shows both sides. */
function blade(p, corners, opts, lie = false) {
  const geo = new PlaneGeometry(1, 1); corners.forEach(([x, y], i) => geo.attributes.position.setXYZ(i, x, y, 0));
  p.add(lie ? geo.rotateX(-Math.PI / 2) : geo, { mat: "leaf", ...opts });
}

/** Broad tropical leaves fanning from a point. */
function leaves(p, n, len, { at = [0, 0, 0], width = 0.14, lift = 0.95, droop = 1.3, turn = 0, light = PAL.leafLight } = {}) {
  p.group({ at, rot: [0, turn, 0] }, () => {
    for (let i = 0; i < n; i += 1) {
      p.group({ rot: [0, (i / n) * TAU + p.rand() * 0.4, 0] }, () => {
        const step = (len * (0.8 + p.rand() * 0.35)) / 4;
        let y = 0; let z = 0; let pitch = lift + (p.rand() - 0.5) * 0.4;
        const wide = (s) => width * Math.sin(((s + 0.3) / 4.4) * Math.PI) + 0.01;
        for (let s = 0; s < 4; s += 1) {
          // Two halves folded along the midrib, dark where they leave the stem.
          const [w0, w1] = [wide(s), wide(s + 1)]; const color = [PAL.leafDark, PAL.leaf, PAL.leaf, light][s];
          for (const [a, b] of [[0, 1], [-1, 0]]) blade(p, [[a * w0, 0], [b * w0, 0], [a * w1, -step], [b * w1, -step]], { at: [0, y, z], rot: [-pitch, 0, a ? 0.4 : -0.4], color }, true);
          y += Math.sin(pitch) * step; z += Math.cos(pitch) * step; pitch -= droop / 4;
        }
      });
    }
  });
}

/** One arching orchid stem, leaning toward +Z of its own frame. */
function orchid(p, x, y, z, { h = 0.5, c = 0xf6eef6, lip = 0xd0407c, turn = 0, reach = 0.24, n = 6, s = 1 } = {}) {
  p.group({ at: [x, y, z], rot: [0, turn, 0], scale: s }, () => {
    p.tube([[0, 0, 0], [0, h * 0.6, 0.01], [0, h * 0.95, reach * 0.5], [0, h * 0.82, reach * 1.2]], 0.008, { color: 0x5c7a3a, seg: 3, steps: 7 });
    for (let i = 0; i < n; i += 1) {
      const a = i / Math.max(1, n - 1); const side = i % 2 ? 1 : -1;
      p.group({
        at: [side * 0.035, h * (0.62 + Math.sin(a * 2.3) * 0.34), reach * (0.1 + a * 1.15) + 0.03],
        rot: [-0.65, side * 0.3, 0], scale: 1.15 - a * 0.35,
      }, () => {
        for (let k = 0; k < 5; k += 1) {
          const t = (k / 5) * TAU;
          p.disc(0.036, { at: [Math.sin(t) * 0.036, Math.cos(t) * 0.036, (k % 2) * 0.004], rot: [0, 0, 0], color: c, seg: 5 });
        }
        p.cone(0.016, 0.03, { at: [0, -0.006, 0.016], rot: FLAT, color: lip, seg: 4 });
      });
    }
  });
}

function orchidPot(p, x, y, z, { c = 0xf6eef6, lip = 0xd0407c, pot = LINEN, stems = 3, h = 0.5, r = 0.11 } = {}) {
  p.lathe([[0.001, 0], [r * 0.65, 0], [r, r * 1.25], [r * 0.9, r * 1.3], [0.001, r * 1.2]], { at: [x, y, z], color: pot, mat: "gloss", seg: 14 });
  leaves(p, 5, h * 0.42, { at: [x, y + r * 1.2, z], width: 0.05, lift: 0.6 });
  for (let i = 0; i < stems; i += 1) orchid(p, x, y + r * 1.1, z, { h: h * (1 - i * 0.12), c, lip, turn: (i - (stems - 1) / 2) * 1.1, n: 5 });
}

function lamp(p, x, y, z, { h = 0.5, c = 0xffd9a0, base = PAL.gold, r = 0.15 } = {}) {
  p.lathe([[0.001, 0], [0.09, 0], [0.09, 0.02], [0.03, 0.05], [0.06, h * 0.3], [0.02, h * 0.5], [0.012, h * 0.65], [0.001, h * 0.65]], { at: [x, y, z], color: base, mat: "metal", seg: 12 });
  p.cyl(r * 0.68, r, h * 0.42, { at: [x, y + h * 0.8, z], color: c, mat: "glow", boost: 1.05, seg: 18 });
  p.halo({ at: [x, y + h * 0.8, z], color: c, size: 1.3, alpha: 0.26 });
}

/** Water down a face, with streaks that slide for ever. Its foot must stand inside stone or water. */
function cascade(p, x, y, z, w, h, { c = 0x8fe8ee, deep = 0x2a93a8, boost = 0.75, speed = 1.1 } = {}) {
  tile(p, w, h, 0.04, { at: [x, y + h / 2, z], color: deep, grad: c, mat: "glow", boost });
  const gap = 0.42; const cols = Math.max(2, Math.round(w / 0.16));
  p.move({ at: [x, y, z + 0.026] }, (m) => {
    across(cols, w, (cx, i) => {
      for (let k = 0; k * gap < h - 0.25; k += 1) {
        tile(m, 0.022 + m.rand() * 0.03, 0.2 + m.rand() * 0.1, 0.008, {
          at: [cx + (m.rand() - 0.5) * 0.05, 0.12 + k * gap + (i % 3) * 0.1, 0], color: 0xdffcff, mat: "glow", boost: 0.95,
        });
      }
    });
  }, (o, t) => { o.position.y = -((t * speed) % gap); });
}

const pillow = (p, x, y, z, w, h, color, { rot = [-0.5, 0, 0], d = 0.15 } = {}) => (
  p.box(w, h, d, { at: [x, y, z], rot, color, mat: "fabric", bevel: d * 0.45 }));

/** `n` folded towels stacked up from `y`. */
function folded(p, x, y, z, w, d, n, tones) {
  for (let i = 0; i < n; i += 1) p.box(w, 0.06, d, { at: [x, y + 0.03 + i * 0.062, z], color: tones[i % tones.length], mat: "fabric", bevel: 0.026, seg: 1 });
}

const towelRoll = (p, x, y, z, color, { r = 0.07, len = 0.3, rot = FLAT } = {}) => p.cyl(r, r, len, { at: [x, y, z], rot, color, mat: "fabric", seg: 12 });

function suitcase(p, w, h, d, c, at, turn = 0) {
  p.group({ at, rot: [0, turn, 0] }, () => {
    slab(p, w, h, d, { at: [0, h / 2 + 0.03, 0], color: c, mat: "satin", bevel: 0.04 });
    for (const s of [-0.28, 0.28]) slab(p, 0.045, h + 0.012, d + 0.012, { at: [s * w, h / 2 + 0.03, 0], color: 0x3a2216, bevel: 0 });
    p.torus(0.07, 0.013, { at: [0, h + 0.03, 0], arc: Math.PI, ...GOLD, seg: 10, tubeSeg: 5 });
    p.mirror((s) => slab(p, 0.05, 0.05, 0.02, { at: [s * w * 0.28, h * 0.72, d / 2 + 0.01], ...GOLD, bevel: 0 }));
  });
}

/** Cloth hanging in folds along X, centred on `x`. */
function drape(p, x, w, h, z, c, folds = Math.round(w * 4.5)) {
  const fw = w / folds;
  across(folds, w, (fx, i) => p.cyl(fw * 0.52, fw * 0.62, h, {
    at: [x + fx, h / 2 + 0.02, z + (i % 2 ? 0.035 : 0)], scale: [1, 1, 0.62], color: c, mat: "fabric", seg: 8, open: true,
  }));
}

/** Upholstered dining chair with its back on +Z. */
function chair(p, x, z, ry, c, wood = 0x2c1a14) {
  p.group({ at: [x, 0, z], rot: [0, ry, 0] }, () => {
    p.mirror((s) => { for (const q of [-0.17, 0.17]) p.cyl(0.02, 0.014, 0.42, { at: [s * 0.18, 0.21, q], color: wood, mat: "gloss", seg: 6 }); });
    slab(p, 0.46, 0.1, 0.44, { at: [0, 0.46, 0], color: c, bevel: 0.04 });
    slab(p, 0.46, 0.5, 0.08, { at: [0, 0.76, 0.21], rot: [0.12, 0, 0], color: c, bevel: 0.038 });
  });
}

function glass(p, x, y, z, color, s = 1) {
  p.group({ at: [x, y, z], scale: s }, () => {
    p.cyl(0.03, 0.03, 0.006, { color: 0xffffff, mat: "gloss", seg: 10 });
    p.post(0.006, 0.1, { color: 0xffffff, mat: "gloss", seg: 5 });
    p.cyl(0.055, 0.008, 0.08, { at: [0, 0.14, 0], color, mat: "gloss", seg: 12 });
  });
}

/** Tall bottle with a brass cap. */
function bottle(p, x, y, z, h, color) {
  p.cyl(0.042, 0.046, h, { at: [x, y + h / 2, z], color, mat: "gloss", seg: 9 });
  p.cyl(0.014, 0.022, 0.1, { at: [x, y + h + 0.04, z], color, mat: "gloss", seg: 6 });
  p.sphere(0.02, { at: [x, y + h + 0.1, z], ...PALE_GOLD, seg: 5 });
}

/** Ice bucket with a chilled bottle in it. */
function iceBucket(p, x, y, z) {
  p.lathe([[0.001, 0], [0.09, 0], [0.12, 0.2], [0.1, 0.2], [0.001, 0.15]], { at: [x, y, z], color: PAL.chrome, mat: "metal", seg: 16 });
  p.cyl(0.036, 0.046, 0.2, { at: [x, y + 0.22, z], rot: [0, 0, -0.25], color: 0x2a5a34, mat: "gloss", seg: 9 });
  knob(p, x + 0.028, y + 0.335, z, 0.028);
}

/** A drawer front with its knob, on a +Z face. */
function drawer(p, x, y, z, w, h, color = 0x6a3e26) {
  slab(p, w, h, 0.02, { at: [x, y, z], color, mat: "gloss" });
  knob(p, x, y, z + 0.022);
}

function words(ctx, text, x, y, size, color, font = FONT_DISPLAY, max = undefined) {
  ctx.fillStyle = color; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = `${size}px ${font}`; ctx.fillText(text, x, y, max);
}
function wash(ctx, w, h, stops, x1 = 0, y1 = h) {
  const g = ctx.createLinearGradient(0, 0, x1, y1);
  stops.forEach(([at, c]) => g.addColorStop(at, c));
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
}

// ─── The wing's own floors and walls ───────────────────────────────────────

/** Repeats `fn` around the canvas so whatever crosses an edge still tiles. */
const tiled = (ctx, w, h, fn) => { for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { ctx.save(); ctx.translate(dx, dy); fn(); ctx.restore(); } };

/** Tileable stone: a ground, soft clouds, wandering veins and `n` slabs across. */
function slabStone(ctx, w, h, { base, cloud, vein, veins = 8, n = 4, joint = vein, line = 2, tone = 0.07, seed = 1 }) {
  const rand = seeded(seed); const k = w / 768; const s = w / n;
  ctx.fillStyle = css(base); ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 18; i += 1) {
    const x = rand() * w; const y = rand() * h; const r = (90 + rand() * 170) * k;
    tiled(ctx, w, h, () => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(cloud, 0.45)); g.addColorStop(1, css(cloud, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); });
  }
  for (let i = 0; i < veins; i += 1) {
    let x = rand() * w; let y = rand() * h; let a = 0.5 + rand() * 0.7; const points = [[x, y]];
    for (let q = 0; q < 26; q += 1) { a += (rand() - 0.5) * 0.7; x += Math.cos(a) * 22 * k; y += Math.sin(a) * 22 * k; points.push([x, y]); }
    tiled(ctx, w, h, () => { for (const [lw, o] of [[9, 0.07], [3.4, 0.16], [1.2, 0.5]]) { ctx.strokeStyle = css(vein, o); ctx.lineWidth = lw * k; ctx.beginPath(); points.forEach((q) => ctx.lineTo(...q)); ctx.stroke(); } });
  }
  for (let r = 0; r < n; r += 1) for (let c = 0; c < n; c += 1) { ctx.fillStyle = rand() > 0.5 ? `rgba(255,250,240,${rand() * tone})` : `rgba(10,8,16,${rand() * tone})`; ctx.fillRect(c * s, r * s, s, s); }
  ctx.strokeStyle = css(joint, 0.75); ctx.lineWidth = line * k;
  for (let i = 0; i <= n; i += 1) { ctx.beginPath(); ctx.moveTo(i * s, 0); ctx.lineTo(i * s, h); ctx.moveTo(0, i * s); ctx.lineTo(w, i * s); ctx.stroke(); }
}

/** Chevron boards: `cols` must be even. */
function chevrons(ctx, w, h, { tones, gap, cols = 4, rows = 12, line = 2, seed = 1, grain = 0.1 }) {
  const rand = seeded(seed); const cw = w / cols; const rh = h / rows; const rise = cw * 0.8;
  for (let c = 0; c < cols; c += 1) {
    const [a, b] = c % 2 ? [-rise, 0] : [0, -rise]; const over = Math.ceil(rise / rh) + 1; const pick = Array.from({ length: rows }, () => tones[Math.floor(rand() * tones.length)]);
    ctx.save(); ctx.beginPath(); ctx.rect(c * cw, 0, cw, h); ctx.clip();
    for (let r = -1; r < rows + over; r += 1) {
      const y = r * rh; const board = () => { ctx.beginPath(); ctx.moveTo(c * cw, y + a); ctx.lineTo((c + 1) * cw, y + b); ctx.lineTo((c + 1) * cw, y + b + rh); ctx.lineTo(c * cw, y + a + rh); ctx.closePath(); };
      board(); ctx.fillStyle = css(pick[(r + rows) % rows]); ctx.fill();
      for (let g = 1; g < 5; g += 1) { ctx.strokeStyle = `rgba(10,4,2,${grain})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(c * cw, y + a + g * rh * 0.2); ctx.lineTo((c + 1) * cw, y + b + g * rh * 0.2); ctx.stroke(); }
      board(); ctx.strokeStyle = css(gap); ctx.lineWidth = line; ctx.stroke();
    }
    ctx.restore();
  }
}

/** Weave showing through a carpet. */
function pile(ctx, w, h, seed) {
  const rand = seeded(seed);
  for (let i = 0; i < 9000; i += 1) { ctx.fillStyle = i % 2 ? "rgba(255,240,220,0.05)" : "rgba(0,0,0,0.09)"; ctx.fillRect(rand() * w, rand() * h, 3, 2); }
}

const POLISHED = { roughness: 0.38, metalness: 0.03, envMapIntensity: 0.95 };

// Registered beside the shared surfaces, so a room theme can name them like any other.
Object.assign(FLOORS, {
  /** Arrival: warm ivory with brass joints. */
  hotelIvory: { period: 6, res: 768, mirror: 0.34, mat: POLISHED, draw: (ctx, w, h) => slabStone(ctx, w, h, { base: 0xd8cab2, cloud: 0xc4b294, vein: 0x9a7c52, n: 3, joint: 0xb8863c, line: 3.4, seed: 11 }) },
  /** Arrival: mosaic of lagoon-green fish scales, every one outlined in gold. */
  hotelScales: {
    period: 3, res: 768, mirror: 0.34, mat: POLISHED,
    draw(ctx, w, h) {
      const n = 6; const r = w / n / 2; const rows = Math.round(h / (r / 2)); const rand = seeded("scales");
      const pick = Array.from({ length: n * rows }, () => [0x0d4650, 0x146069, 0x0f525c, 0x1d7c80, 0x0a3642, 0x2a918e][Math.floor(rand() * 6)]);
      for (let row = -2; row < rows + 3; row += 1) for (let c = -1; c <= n; c += 1) {
        const x = (c + (((row % 2) + 2) % 2 ? 1 : 0.5)) * r * 2; const y = row * r * 0.5;
        ctx.fillStyle = css(pick[(((row % rows) + rows) % rows) * n + (((c % n) + n) % n)]); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
        for (const [k, color, lw] of [[0.97, "#d9a349", 3.4], [0.68, "rgba(150,226,214,0.35)", 3], [0.4, "rgba(150,226,214,0.5)", 3]]) { ctx.strokeStyle = color; ctx.lineWidth = (lw * w) / 768; ctx.beginPath(); ctx.arc(x, y, r * k, 0, TAU); ctx.stroke(); }
      }
    },
  },
  /** Arrival carpet: coral branching over deep water. */
  hotelCoral: {
    period: 5, res: 1024, mat: { roughness: 0.96 },
    draw(ctx, w, h) {
      const rand = seeded("coral"); const k = w / 1024;
      ctx.fillStyle = "#0e3440"; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 60; i += 1) { const x = rand() * w; const y = rand() * h; const r = (20 + rand() * 70) * k; tiled(ctx, w, h, () => { ctx.strokeStyle = "rgba(70,150,156,0.28)"; ctx.lineWidth = 3 * k; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); }); }
      const grow = (x, y, a, len, lw, out) => { if (lw < 3) { out.push([x, y, 0, 0, 0]); return; } const x1 = x + Math.cos(a) * len; const y1 = y + Math.sin(a) * len; out.push([x, y, x1, y1, lw]); for (const d of [-0.42 - rand() * 0.3, 0.42 + rand() * 0.3]) grow(x1, y1, a + d, len * (0.72 + rand() * 0.16), lw * 0.72, out); };
      [[0.2, 0.3, 0xe07a5c], [0.7, 0.16, 0xd9a35a], [0.46, 0.66, 0xf0a184], [0.94, 0.6, 0xe07a5c], [0.16, 0.86, 0xd9a35a], [0.72, 0.9, 0xc85a54]].forEach(([u, v, color], i) => {
        const list = []; for (let q = 0; q < 3; q += 1) grow(u * w, v * h, i * 1.3 + q * 2.1, 58 * k, 15, list);
        tiled(ctx, w, h, () => { ctx.lineCap = "round"; ctx.strokeStyle = css(color); ctx.fillStyle = "#ffe0b0"; for (const [x, y, x1, y1, lw] of list) { ctx.beginPath(); if (lw) { ctx.lineWidth = lw * k; ctx.moveTo(x, y); ctx.lineTo(x1, y1); ctx.stroke(); } else { ctx.arc(x, y, 4 * k, 0, TAU); ctx.fill(); } } });
      });
      pile(ctx, w, h, "coral-pile");
    },
  },
  /** Tower: black-green marble ruled in brass, with a little fan at every crossing. */
  hotelDeco: {
    period: 4, res: 768, mirror: 0.46, mat: { ...POLISHED, envMapIntensity: 1.15 },
    draw(ctx, w, h) {
      slabStone(ctx, w, h, { base: 0x0f1719, cloud: 0x1c2c2c, vein: 0x7a8a7c, veins: 6, n: 2, joint: 0xc8923e, line: 5, tone: 0.04, seed: 23 });
      const s = w / 2; const m = w * 0.022;
      ctx.strokeStyle = "rgba(200,146,62,0.6)"; ctx.lineWidth = w * 0.0022;
      for (const x of [0, s]) for (const y of [0, s]) ctx.strokeRect(x + m, y + m, s - m * 2, s - m * 2);
      for (const x of [0, s, w]) for (const y of [0, s, h]) for (let q = 0; q < 16; q += 1) { const a = (q / 16) * TAU; ctx.fillStyle = q % 2 ? "#d9a750" : "#e8dcc0"; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, w * (q % 2 ? 0.05 : 0.036), a, a + TAU / 16); ctx.fill(); }
    },
  },
  /** Tower: ivory, honey and black stone laid in chevrons. */
  hotelChevron: { period: 3, res: 768, mirror: 0.36, mat: POLISHED, draw: (ctx, w, h) => chevrons(ctx, w, h, { tones: [0xd6c7a6, 0xcdb98f, 0x2a2320, 0xb98a48], gap: 0xe0b058, cols: 2, rows: 8, line: 4, grain: 0.03, seed: 31 }) },
  /** Guest floor: deep plum pile with interlaced rings, quiet enough to sleep beside. */
  hotelHush: {
    period: 3, res: 768, mat: { roughness: 0.98 },
    draw(ctx, w, h) {
      ctx.fillStyle = "#2e1c3c"; ctx.fillRect(0, 0, w, h);
      const s = w / 2;
      for (let y = -1; y < 4; y += 1) for (let x = -1; x < 4; x += 1) for (const [r, color, lw] of [[0.7, "#4a2f58", 16], [0.58, "#3c2549", 8], [0.7, "rgba(208,154,86,0.5)", 2.4]]) { ctx.strokeStyle = color; ctx.lineWidth = (lw * w) / 768; ctx.beginPath(); ctx.arc(x * s, y * s, s * r, 0, TAU); ctx.stroke(); }
      for (let y = 0; y < 3; y += 1) for (let x = 0; x < 3; x += 1) { ctx.fillStyle = "#c8925a"; ctx.save(); ctx.translate(x * s, y * s); ctx.rotate(Math.PI / 4); ctx.fillRect(-w * 0.016, -w * 0.016, w * 0.032, w * 0.032); ctx.restore(); }
      pile(ctx, w, h, "hush");
    },
  },
  /** The suite: smoked walnut chevrons, waxed. */
  hotelWalnut: { period: 4, res: 1024, mirror: 0.4, mat: { ...POLISHED, envMapIntensity: 0.8 }, draw: (ctx, w, h) => chevrons(ctx, w, h, { tones: [0x4a2e22, 0x553626, 0x3e261c, 0x5e3e2c, 0x47291f], gap: 0x1c100c, cols: 4, rows: 20, line: 2, seed: 41 }) },
  /** The Delano: milk with a little shadow in it. */
  hotelMilk: { period: 6, res: 768, mirror: 0.42, mat: POLISHED, draw: (ctx, w, h) => slabStone(ctx, w, h, { base: 0xc9ccda, cloud: 0xb0b5ca, vein: 0x8f96ac, veins: 7, n: 2, joint: 0x9ba0b2, line: 1.6, tone: 0.03, seed: 53 }) },
  /** The spa: teak that has been wet for years. */
  hotelTeak: {
    period: 4, res: 768, mirror: 0.24, mat: { roughness: 0.42, envMapIntensity: 0.8 },
    draw(ctx, w, h) { FLOORS.deckWood.draw(ctx, w, h); ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = "#8f7566"; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = "#1a100c"; for (let i = 1; i < 18; i += 2) ctx.fillRect(0, (h * i) / 18, w, 2); },
  },
  /** The spa: wet river slate. */
  hotelSlate: { period: 4, res: 768, mirror: 0.46, mat: { ...POLISHED, envMapIntensity: 1.1 }, draw: (ctx, w, h) => slabStone(ctx, w, h, { base: 0x31413d, cloud: 0x466058, vein: 0x7c9488, veins: 7, n: 4, joint: 0x16201e, line: 4, tone: 0.16, seed: 61 }) },
});

/** Tall recess with a shadow down one side, `x0`–`x1` across. */
function recess(ctx, x0, x1, y0, y1, { fill, line, arch = false }) {
  const r = (x1 - x0) / 2; ctx.beginPath(); ctx.moveTo(x0, y1); ctx.lineTo(x0, y0 + (arch ? r : 0));
  if (arch) ctx.arc(x0 + r, y0 + r, r, Math.PI, 0); else ctx.lineTo(x1, y0);
  ctx.lineTo(x1, y1); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = line; ctx.stroke();
}
Object.assign(WALLS, {
  /** Ebony and brass, stepped like a skyline. */
  hotelNoir: {
    cap: 0x0e0d10, mat: { roughness: 0.28, envMapIntensity: 1 },
    draw(ctx, w, h) {
      ctx.fillStyle = "#17171c"; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 2; i += 1) {
        const x = i * w * 0.5; ctx.lineWidth = 3;
        recess(ctx, x + w * 0.07, x + w * 0.43, h * 0.09, h * 0.86, { fill: "#1f2a2a", line: "#c8923e" });
        for (let k = 0; k < 5; k += 1) { ctx.fillStyle = k % 2 ? "#a5762e" : "#e0b058"; ctx.fillRect(x + w * (0.13 + k * 0.05), h * (0.2 + Math.abs(k - 2) * 0.06), w * 0.012, h * 0.66 - h * Math.abs(k - 2) * 0.06); }
        ctx.fillStyle = "#c8923e"; ctx.fillRect(x - w * 0.012, 0, w * 0.024, h);
      }
      for (const [y, t] of [[0, 14], [0.88, 8], [0.96, 26]]) { ctx.fillStyle = "#c8923e"; ctx.fillRect(0, h * y, w, t); }
    },
  },
  /** Plum silk above walnut. */
  hotelVelvet: {
    cap: 0x140c18, mat: { roughness: 0.75 },
    draw(ctx, w, h) {
      for (let i = 0; i < 16; i += 1) { ctx.fillStyle = i % 2 ? "#4a2c50" : "#3c2344"; ctx.fillRect((i / 16) * w, 0, w / 16 + 1, h); }
      for (let i = 0; i < 8; i += 1) for (let y = 0; y < 4; y += 1) { ctx.fillStyle = "rgba(214,164,96,0.5)"; ctx.beginPath(); ctx.arc(((i + 0.5) / 8) * w, h * (0.07 + y * 0.14 + (i % 2) * 0.07), 4, 0, TAU); ctx.fill(); }
      ctx.fillStyle = "#3a2018"; ctx.fillRect(0, h * 0.6, w, h * 0.4); ctx.lineWidth = 3;
      for (let i = 0; i < 2; i += 1) recess(ctx, w * (i * 0.5 + 0.05), w * (i * 0.5 + 0.45), h * 0.67, h * 0.93, { fill: "#4c2c20", line: "#9a6a34" });
      ctx.fillStyle = "#c8923e"; ctx.fillRect(0, h * 0.59, w, 10); ctx.fillRect(0, h - 12, w, 12);
    },
  },
  /** White plaster with arched niches; all the drawing is shadow. */
  hotelWhite: {
    cap: 0x8e92a4, mat: { roughness: 0.85 },
    draw(ctx, w, h) {
      ctx.fillStyle = "#b9bcc9"; ctx.fillRect(0, 0, w, h); ctx.lineWidth = 5;
      const g = ctx.createLinearGradient(w * 0.2, 0, w * 0.8, 0); g.addColorStop(0, "#8b90a6"); g.addColorStop(0.35, "#aeb2c2"); g.addColorStop(1, "#c6c8d2");
      recess(ctx, w * 0.2, w * 0.8, h * 0.12, h * 0.95, { fill: g, line: "#cfd1da", arch: true });
      ctx.fillStyle = "#cfd1da"; ctx.fillRect(0, h * 0.95, w, h * 0.05);
    },
  },
});

/** A sheet of cloth `w` × `d`: `fold(x, z)` is its height. Seen from above. */
function cloth(p, w, d, seg, fold, opts) {
  const geo = new PlaneGeometry(w, d, seg, Math.max(2, Math.round((seg * d) / w))); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) pos.setY(i, fold(pos.getX(i), pos.getZ(i)));
  geo.computeVertexNormals();
  p.add(geo, { mat: "fabric", ...opts });
}

/** Paint laid into a floor: `draw` works on a clear canvas, so the polish shows through. */
const inlay = (p, w, d, key, draw, { res = 1024, y = 0.03, ...opts } = {}) => p.picture(w, d, { key, at: [0, y, 0], rot: [-Math.PI / 2, 0, 0], res, lit: true, transparent: true, finish: { roughness: 0.42 }, draw, ...opts });

/**
 * Light from windows out of the picture, lying across a floor: `n` panes over `w`,
 * reaching `d` toward +Z and leaning by `skew`. `arch` rounds the far ends. The sun and then the moon
 * throw it; give it a colour `c` and the city's lamps take it over after dark.
 */
defineProp("hotelFloorLight", (p, { w = 5, d = 4, n = 3, c = null, a = 0.4, skew = 0.35, arch = false, bars = 3 }) => {
  p.shadow = false;
  p.picture(w, d, {
    key: `floor-light-${w}-${d}-${n}-${a}-${skew}-${arch}-${bars}`, at: [0, 0.03, 0], rot: [-Math.PI / 2, 0, 0], res: 512, transparent: true, hours: c == null ? "sun" : "window", tint: c,
    draw: (ctx, cw, ch) => {
      const g = ctx.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, css(PAL.white, a)); g.addColorStop(0.55, css(PAL.white, a * 0.62)); g.addColorStop(1, css(PAL.white, arch ? a * 0.45 : 0));
      // A filter counts the canvas's own pixels, of which the low graphics level has half.
      ctx.filter = `blur(${3 * ctx.getTransform().a}px)`; ctx.fillStyle = g;
      const lean = cw * skew; const pw = (cw - lean) / n; ctx.transform(1, 0, lean / ch, 1, 0, 0);
      for (let i = 0; i < n; i += 1) {
        const x0 = i * pw + pw * 0.12; const x1 = (i + 1) * pw - pw * 0.12; const r = (x1 - x0) / 2;
        for (let b = 0; b < bars; b += 1) for (let q = 0; q < 2; q += 1) {
          const y0 = ch * (0.02 + (b / bars) * 0.96); const y1 = y0 + (ch * 0.9) / bars; const xa = x0 + q * r + (q ? 2 : 0); const xb = xa + r - 4; ctx.beginPath();
          if (arch && b === bars - 1) { ctx.moveTo(xa, y0); ctx.lineTo(xb, y0); if (q) ctx.quadraticCurveTo(xb, y1, xa, y1); else { ctx.lineTo(xb, y1); ctx.quadraticCurveTo(xa, y1, xa, y0); } } else ctx.rect(xa, y0, xb - xa, y1 - y0);
          ctx.fill();
        }
      }
    },
  });
});

/** Party balloons on strings, or one that got away. `lion` paints the face on. */
function balloon(p, x, y, z, c, { s = 1, string = 1, lion = false } = {}) {
  p.group({ at: [x, y, z], scale: s }, () => {
    p.sphere(0.24, { scale: [1, 1.16, 1], color: c, mat: "gloss", seg: 16 }); p.cone(0.035, 0.06, { at: [0, -0.3, 0], color: c, seg: 7 });
    p.tube([[0, -0.32, 0], [0.04, -0.32 - string * 0.35, 0.02], [-0.03, -0.32 - string * 0.7, 0], [0, -0.32 - string, 0]], 0.006, { color: 0xf0e8dc, seg: 3, steps: 10 });
    if (!lion) return;
    for (let i = 0; i < 13; i += 1) { const a = (i / 13) * TAU; p.sphere(0.075, { at: [Math.sin(a) * 0.24, Math.cos(a) * 0.27, 0.06], color: i % 2 ? 0xe07a2c : 0xc85a20, mat: "gloss", seg: 8 }); }
    p.mirror((k) => p.sphere(0.028, { at: [k * 0.08, 0.05, 0.215], color: 0x1a1014, mat: "gloss", seg: 7 })); p.sphere(0.036, { at: [0, -0.03, 0.235], scale: [1.3, 0.8, 0.7], color: 0x7a3018, seg: 7 });
  });
}

// ─── Lobby landmarks ───────────────────────────────────────────────────────

/** Golden lion's seated figure, about 2.2 high, on its own origin. */
function wingedLion(p) {
  const deep = { color: 0xa86a1c, mat: "gloss" };
  p.capsule(0.29, 0.46, { at: [0, 0.6, -0.1], rot: [0.5, 0, 0], ...GILT });
  p.sphere(0.33, { at: [0, 0.86, 0.1], scale: [1, 1.05, 0.95], ...GILT });
  p.mirror((s) => {
    p.sphere(0.3, { at: [s * 0.24, 0.3, -0.18], scale: [0.68, 1, 1.12], ...GILT });
    p.capsule(0.09, 0.3, { at: [s * 0.32, 0.1, 0.06], rot: [Math.PI / 2, 0, s * 0.12], ...GILT });
    p.cyl(0.115, 0.085, 0.76, { at: [s * 0.18, 0.44, 0.3], rot: [-0.1, 0, 0], seg: 14, ...GILT });
    p.sphere(0.13, { at: [s * 0.18, 0.08, 0.42], scale: [0.95, 0.66, 1.25], ...GILT });
    for (const k of [-1, 0, 1]) knob(p, s * 0.18 + k * 0.055, 0.06, 0.56, 0.035);
  });
  // Mane: three collars of curls behind the face and a bib down the chest.
  for (const [n, r, y, z, size] of [[15, 0.34, 1.32, 0.06, 0.1], [13, 0.27, 1.36, 0.16, 0.085], [10, 0.2, 1.4, 0.25, 0.065]]) {
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * TAU;
      p.sphere(size, { at: [Math.sin(a) * r, y + Math.cos(a) * r * 1.02, z + (i % 2) * 0.02], scale: [1, 1.15, 0.8], ...(i % 2 ? deep : GILT), seg: 7 });
    }
  }
  for (let r = 0; r < 3; r += 1) {
    for (let i = 0; i < 4 - r; i += 1) p.sphere(0.075, { at: [(i - (3 - r) / 2) * 0.13, 1 - r * 0.12, 0.36 - r * 0.012], scale: [0.9, 1.3, 0.55], ...(r % 2 ? GILT : deep), seg: 8 });
  }
  // Head.
  p.sphere(0.235, { at: [0, 1.38, 0.22], scale: [1, 0.98, 0.95], ...GILT });
  p.sphere(0.125, { at: [0, 1.3, 0.41], scale: [1.15, 0.8, 0.9], ...PALE_GILT });
  p.sphere(0.042, { at: [0, 1.36, 0.515], scale: [1.35, 0.8, 0.8], color: 0x5a2c14, mat: "gloss", seg: 10 });
  p.box(0.15, 0.02, 0.05, { at: [0, 1.255, 0.49], color: 0x5a1c14, bevel: 0.006 });
  p.cone(0.06, 0.16, { at: [0, 1.15, 0.43], rot: [Math.PI + 0.2, 0, 0], ...GILT, seg: 10 });
  p.mirror((s) => {
    p.sphere(0.034, { at: [s * 0.095, 1.44, 0.415], color: 0x7df6ec, mat: "glow", boost: 1.5, seg: 9 });
    p.box(0.12, 0.035, 0.05, { at: [s * 0.1, 1.5, 0.4], rot: [0, 0, s * 0.35], ...PALE_GILT, bevel: 0.015 });
    p.sphere(0.075, { at: [s * 0.2, 1.58, 0.14], scale: [0.9, 1.1, 0.5], ...GILT, seg: 10 });
  });
  // Tiered crown.
  for (let i = 0; i < 4; i += 1) {
    p.cyl(0.13 - i * 0.034, 0.16 - i * 0.036, 0.07, { at: [0, 1.62 + i * 0.075, 0.12], ...(i % 2 ? { color: 0xb3263e, mat: "lacquer" } : PALE_GILT), seg: 16 });
  }
  p.cone(0.035, 0.2, { at: [0, 1.99, 0.12], ...PALE_GILT, seg: 10 });
  p.sphere(0.032, { at: [0, 2.1, 0.12], color: 0xfff0c0, mat: "glow", boost: 1.6, seg: 8 });
  // Raised wings: three overlapping rows of feathers, longest at the top.
  p.mirror((s) => p.group({ at: [s * 0.24, 0.98, -0.12], rot: [0, s * -0.28, 0] }, () => {
    for (const [n, len, z, w] of [[9, 1.12, -0.05, 0.085], [8, 0.74, 0, 0.08], [6, 0.42, 0.05, 0.075]]) {
      for (let i = 0; i < n; i += 1) {
        const k = i / (n - 1); const a = 0.2 + 1.4 * k; const l = len * (1 - k * 0.42);
        p.sphere(1, { at: [s * Math.sin(a) * l * 0.55, Math.cos(a) * l * 0.55, z - k * 0.02], rot: [0, 0, -s * a], scale: [w, l * 0.5, 0.022], ...(i % 2 ? PALE_GILT : GILT), seg: 7 });
      }
    }
    p.sphere(0.15, { at: [s * 0.03, 0.02, 0.05], scale: [1, 1.15, 0.7], ...GILT, seg: 12 });
  }));
  p.tube([[0.1, 0.18, -0.42], [0.42, 0.12, -0.46], [0.6, 0.3, -0.24], [0.56, 0.56, -0.18]], 0.035, { ...GILT, seg: 7, steps: 16 });
  p.sphere(0.09, { at: [0.55, 0.64, -0.17], scale: [0.8, 1.4, 0.8], ...deep, seg: 10 });
}

/** The golden winged lion on its lacquer plinth, 3 high. */
defineProp("hotelLion", (p) => {
  p.cyl(1.02, 1.08, 0.14, { at: [0, 0.07, 0], color: 0x2a1c22, mat: "lacquer", seg: 44 });
  p.lathe([[0.86, 0.14], [0.9, 0.24], [0.74, 0.34], [0.72, 0.66], [0.84, 0.76], [0.86, 0.84], [0.001, 0.84]], { color: 0x7d1a2c, mat: "lacquer", seg: 44 });
  for (const [r, y, t] of [[1.03, 0.15, 0.025], [0.86, 0.8, 0.03], [0.74, 0.36, 0.018]]) ring(p, r, y, t, { seg: 44 });
  p.radial(18, 0.84, () => p.sphere(0.13, { rot: [-0.5, 0, 0], scale: [0.75, 1.15, 0.3], ...GOLD, seg: 8 }), { y: 0.25 });
  p.radial(24, 0.735, (i) => tile(p, 0.09, 0.09, 0.02, { at: [0, 0.52, 0], rot: [0, 0, Math.PI / 4], color: i % 2 ? PAL.teal : PAL.goldLight, mat: "gloss" }));
  p.box(0.66, 0.24, 0.05, { at: [0, 0.52, 0.74], ...GOLD, bevel: 0.02 });
  p.picture(0.58, 0.17, {
    key: "lion-plaque", at: [0, 0.52, 0.77], res: 192, lit: true,
    draw: (ctx, w, h) => {
      ctx.fillStyle = "#3a1210"; ctx.fillRect(0, 0, w, h);
      words(ctx, "THE GOLDEN LION", w / 2, h * 0.36, h * 0.34, "#ffd98a", FONT_DISPLAY, w * 0.92);
      words(ctx, "est. whenever you like", w / 2, h * 0.72, h * 0.24, "#e2ac4a", FONT_UI, w * 0.8);
    },
  });
  p.radial(8, 0.95, () => p.sphere(0.035, { color: 0xffe0a0, mat: "glow", boost: 1.8, seg: 7 }), { y: 0.15, start: 0.39 });
  p.grounding = 0;
  p.group({ at: [0, 0.84, -0.06], scale: 1.08 }, () => wingedLion(p));
  p.light({ at: [0, 3.2, 1.6], color: 0xffdca0, intensity: 11, distance: 8, halo: 0 });
  p.halo({ at: [0, 1.9, -0.1], color: 0xffc46a, size: 4.6, alpha: 0.2 });
  // Four lamps in the ceiling have nothing else to do.
  for (const [x, z] of [[-2.4, -1.2], [2.4, -1.2], [-1.8, 2], [1.8, 2]]) p.beam({ at: [x, 6.4, z], rot: [Math.atan2(z, 5.2), 0, Math.atan2(-x, 5.2)], r0: 0.1, r1: 0.85, h: 6.2, color: 0xffd890, alpha: 0.13 });
}, { solid: [2, 2] });

/** Compass laid in the arrival floor around the lion; the bearings are honest. */
defineProp("hotelCompass", (p, { d = 7.6 }) => {
  p.shadow = false;
  inlay(p, d, d, "arrival-compass", (ctx, w) => {
    const c = w / 2; const R = w * 0.49; ctx.translate(c, c);
    const band = (r0, r1, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(0, 0, R * r1, 0, TAU); ctx.arc(0, 0, R * r0, 0, TAU, true); ctx.fill(); };
    band(0, 1, "#0b2f39"); band(0.965, 0.985, "#e0b058"); band(0.74, 0.755, "#e0b058"); band(0.43, 0.74, "#d9cbb0");
    for (let i = 0; i < 72; i += 1) { const a = (i / 72) * TAU; ctx.save(); ctx.rotate(a); ctx.fillStyle = i % 2 ? "#14606a" : "#e0b058"; ctx.beginPath(); ctx.moveTo(-R * 0.02, -R * 0.755); ctx.lineTo(0, -R * (i % 2 ? 0.79 : 0.8)); ctx.lineTo(R * 0.02, -R * 0.755); ctx.fill(); ctx.restore(); }
    for (const [n, len, wide, off, dark, pale] of [[16, 0.6, 0.05, 0.5, "#a86a2c", "#e8c078"], [8, 0.68, 0.075, 0.5, "#0f525c", "#3aa09c"], [4, 0.9, 0.11, 0, "#8c2f2a", "#e07a5c"]]) {
      for (let i = 0; i < n; i += 1) {
        ctx.save(); ctx.rotate(((i + off * (n === 16 ? 1 : 0)) / n) * TAU + (n === 8 ? TAU / 16 : 0));
        for (const [k, fill] of [[-1, dark], [1, pale]]) { ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(0, -R * len); ctx.lineTo(k * R * wide, -R * 0.2); ctx.lineTo(0, 0); ctx.fill(); }
        ctx.restore();
      }
    }
    ctx.strokeStyle = "#e0b058"; ctx.lineWidth = R * 0.008; for (const r of [0.43, 0.3]) { ctx.beginPath(); ctx.arc(0, 0, R * r, 0, TAU); ctx.stroke(); }
    // Lettering bent round the rim, readable from the front door.
    const bend = (text, mid, flip) => { ctx.font = `${R * 0.115}px ${FONT_DISPLAY}`; ctx.fillStyle = "#ffe0a0"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; const step = 0.088; [...text].forEach((ch, i) => { ctx.save(); ctx.rotate(mid + (i - (text.length - 1) / 2) * step * (flip ? -1 : 1)); ctx.translate(0, -R * 0.885); if (flip) ctx.rotate(Math.PI); ctx.fillText(ch, 0, 0); ctx.restore(); }); };
    bend("NORTH · THE CASINO", 0, false); bend("EAST · THE TOWER", TAU / 4, false); bend("SOUTH · THE STRIP", Math.PI, true); bend("WEST · YOUR CAR", -TAU / 4, false);
  }, { res: 1536 });
});

/** Hand-blown fish hung from the lobby ceiling in a slow whirlpool, held tight so it hangs between lion and desk. Wide at the top, `y` at the bottom. */
defineProp("hotelShoal", (p, { n = 84, y = 4, h = 1.2, r0 = 0.5, r1 = 1.7 }) => {
  p.grounding = 0; p.shadow = false;
  const tones = [[0xffc85a, "gloss"], [0xe2942e, "gloss"], [0x4ad0c8, "glow"], [0xff8a5c, "glow"], [0xffe6a8, "gloss"], [0x1f98a0, "gloss"]];
  const ringOf = (from, to, dir) => (m) => {
    for (let i = from; i < to; i += 1) {
      const k = i / n; const a = k * TAU * 5 + m.rand() * 0.3; const r = r0 + (r1 - r0) * k + (m.rand() - 0.5) * 0.5; const [color, mat] = tones[Math.floor(m.rand() * 6)];
      m.group({ at: [Math.sin(a) * r, k * h + (m.rand() - 0.5) * 0.4, Math.cos(a) * r], rot: [0, a + (dir > 0 ? 0 : Math.PI), m.rand() * 0.4 - 0.2], scale: 0.75 + m.rand() * 0.5 }, () => {
        m.sphere(0.12, { scale: [1.5, 0.72, 0.4], color, mat, boost: 0.8, seg: 8 });
        m.cone(0.085, 0.15, { at: [-0.22, 0, 0], rot: [0, 0, -Math.PI / 2], scale: [1, 1, 0.3], color, mat, boost: 0.6, seg: 5 });
        m.cone(0.05, 0.1, { at: [-0.02, 0.09, 0], rot: [0, 0, 0.5], scale: [1, 1, 0.3], color: 0xffe0a0, mat: "gloss", seg: 4 });
      });
      if (i % 11 === 0) m.halo({ at: [Math.sin(a) * r, k * h, Math.cos(a) * r], color: mat === "glow" ? color : 0xffd890, size: 0.9, alpha: 0.3 });
    }
  };
  p.move({ at: [0, y, 0] }, ringOf(0, Math.round(n * 0.55), 1), (o, t) => { o.rotation.y = t * 0.12; });
  p.move({ at: [0, y, 0] }, ringOf(Math.round(n * 0.55), n, 1), (o, t) => { o.rotation.y = t * 0.07; o.position.y = Math.sin(t * 0.5) * 0.06; });
});

/** Flower arch with an aisle of petals running toward +Z. */
defineProp("hotelWeddingArch", (p, { w = 2.4, h = 2.6 }) => {
  const bloom = [0xfff4ec, 0xffc0b0, 0xf0907c, 0xfff4ec, 0xffd9a0]; const r = w / 2;
  p.mirror((s) => { p.lathe([[0.001, 0], [0.24, 0], [0.2, 0.08], [0.14, 0.14], [0.22, 0.4], [0.26, 0.48], [0.001, 0.46]], { at: [s * r, 0, 0], ...GOLD, seg: 18 }); p.post(0.035, h - r, { at: [s * r, 0.4, 0], ...GOLD, seg: 8 }); drape(p, s * (r - 0.16), 0.34, h - r + 0.3, -0.06, 0xf0e6dc, 3); });
  p.torus(r, 0.035, { at: [0, h - r + 0.4, 0], arc: Math.PI, ...GOLD, seg: 26, tubeSeg: 6 });
  for (let i = 0; i < 74; i += 1) {
    const t = (i / 73) * (Math.PI + 1.7) - 0.85; const up = t < 0 ? t : t > Math.PI ? Math.PI - t : 0; const a = Math.min(Math.PI, Math.max(0, t));
    const at = [Math.cos(a) * r + (p.rand() - 0.5) * 0.2, h - r + 0.4 + Math.sin(a) * r + up * 1.6 + (p.rand() - 0.5) * 0.16, (p.rand() - 0.5) * 0.26];
    if (i % 3) p.sphere(0.075 + p.rand() * 0.05, { at, scale: [1, 0.85, 1], color: bloom[i % 5], mat: "satin", seg: 7 }); else leaves(p, 5, 0.26, { at, width: 0.07, turn: i, light: 0x3f8a4c });
  }
  p.mirror((s) => { leaves(p, 8, 0.5, { at: [s * r, 0.46, 0], width: 0.09 }); p.radial(6, 0.14, (i) => p.sphere(0.08, { color: bloom[i % 5], seg: 7 }), { y: 0.55 }); });
  p.picture(1.7, 4.4, { key: "aisle", at: [0, 0.03, 2.1], rot: [-Math.PI / 2, 0, 0], res: 320, lit: true, transparent: true, draw: (ctx, cw, ch) => {
    const rand = seeded("aisle"); ctx.fillStyle = "rgba(240,232,222,0.94)"; ctx.fillRect(cw * 0.12, 0, cw * 0.76, ch); ctx.strokeStyle = "#d9a750"; ctx.lineWidth = 3; ctx.strokeRect(cw * 0.15, -4, cw * 0.7, ch);
    for (let i = 0; i < 240; i += 1) { const edge = rand() ** 2 * 0.42; blob(ctx, cw * (i % 2 ? 0.08 + edge : 0.92 - edge), rand() * ch, 7, 4, ["#f0a090", "#ffd2c4", "#d86a5c", "#fff"][i % 4], rand() * 6); }
  } });
  p.light({ at: [0, 2.6, 1.2], color: 0xffd8c0, intensity: 6, distance: 5, halo: 3, haloAlpha: 0.14 });
}, { solid: [2.6, 0.6] });

/** A bunch of balloons tied to a small brass weight. */
defineProp("hotelBalloons", (p, { tones = [0xf0907c, 0xfff0e4, 0xe2ac4a, 0x2fa09c, 0xfff0e4], h = 1.7 }) => {
  p.sphere(0.09, { at: [0, 0.07, 0], ...GOLD, seg: 10 });
  p.move({ at: [0, 0.1, 0] }, (m) => tones.forEach((c, i) => { const a = (i / tones.length) * TAU; balloon(m, Math.sin(a) * 0.26, h + (i % 2) * 0.32, Math.cos(a) * 0.22, c, { string: h * 0.7 }); }), (o, t, i) => { o.rotation.z = Math.sin(t * 0.8 + i) * 0.05; o.rotation.x = Math.cos(t * 0.6 + i) * 0.04; });
}, { solid: [0.6, 0.6] });

/** Everybody's bags, in one pile, roped at base camp with a flag on the summit. */
defineProp("hotelLuggageHill", (p) => {
  const all = LUGGAGE.flat();
  const tiers = [[0, 12, 1.12, 0.62], [0.5, 8, 0.72, 0.56], [1, 5, 0.36, 0.5]];
  p.cyl(1.7, 1.75, 0.08, { at: [0, 0.04, 0], color: 0x7a1c2c, mat: "fabric", seg: 40 }); ring(p, 1.74, 0.04, 0.03, { seg: 44 });
  for (const [y, n, r, size] of tiers) p.radial(n, r, (i) => { const k = 0.8 + p.rand() * 0.4; suitcase(p, 0.52 * size * k + 0.2, 0.44 + p.rand() * 0.12, 0.24 + p.rand() * 0.08, all[(i * 5 + n) % 12], [0, 0, 0], p.rand() * 0.8 - 0.4); }, { y: y + 0.06, start: y });
  suitcase(p, 0.62, 0.4, 0.34, 0xb3463e, [0, 1.5, 0], 0.5); suitcase(p, 0.4, 0.3, 0.26, 0xd8b070, [0.02, 1.92, 0], -0.3);
  p.box(0.3, 0.22, 0.2, { at: [0.75, 1.12, 0.45], rot: [0, 0.6, 0.2], color: 0x2a918e, mat: "fabric", bevel: 0.08 }); p.cyl(0.17, 0.17, 0.15, { at: [-0.62, 1.12, 0.62], color: 0xe8d0c0, seg: 20 }); p.torus(0.16, 0.05, { at: [0.9, 0.62, 0.95], rot: [0.5, 0, 0], color: 0xe0a890, mat: "fabric", seg: 14 });
  p.post(0.014, 0.75, { at: [0, 2.2, 0], ...GOLD, seg: 6 });
  p.move({ at: [0.01, 2.8, 0] }, (m) => m.extrude([[0, 0], [0.42, -0.13], [0, -0.26]], 0.012, { color: PAL.crimson, mat: "fabric" }), (o, t) => { o.rotation.y = Math.sin(t * 1.4) * 0.35 - 0.3; });
}, { solid: [3, 3] });

function reefFish(p, c, stripe, s = 1) {
  p.group({ scale: s }, () => {
    p.sphere(0.075, { scale: [1.35, 0.85, 0.42], color: c, seg: 8 });
    p.cone(0.055, 0.09, { at: [-0.13, 0, 0], rot: [0, 0, -Math.PI / 2], scale: [1, 1, 0.3], color: stripe, seg: 6 });
    p.cone(0.04, 0.07, { at: [-0.01, 0.07, 0], scale: [1.2, 1, 0.25], color: stripe, seg: 5 });
    p.torus(0.062, 0.012, { at: [0.03, 0, 0], rot: [0, Math.PI / 2, 0], scale: [0.45, 0.95, 1], color: stripe, seg: 8, tubeSeg: 3 });
    p.mirror((k) => p.sphere(0.012, { at: [0.075, 0.015, k * 0.024], color: 0x0a0810, seg: 5 }));
  });
}

const CORAL = [
  // Finger coral, brain coral, sea fan, kelp, tube sponge.
  (p, x, y, z, color) => { for (let k = 0; k < 6; k += 1) p.cyl(0.032, 0.02, 0.24 + p.rand() * 0.2, { at: [x + (k - 2.5) * 0.05, y + 0.14, z], rot: [0.1, 0, (2.5 - k) * 0.2], color, seg: 7 }); },
  (p, x, y, z, color) => p.blobby(0.13, { at: [x, y + 0.05, z], color, grad: 0xffe0b0, detail: 2, rough: 0.16 }),
  (p, x, y, z, color) => { for (let k = -3; k <= 3; k += 1) p.sphere(1, { at: [x + Math.sin(k * 0.32) * 0.17, y + Math.cos(k * 0.32) * 0.2, z], rot: [0, 0, -k * 0.32], scale: [0.024, 0.19, 0.016], color, seg: 6 }); },
  (p, x, y, z) => { for (let k = -1.5; k < 2; k += 1) p.tube([[x + k * 0.07, y - 0.1, z], [x + k * 0.09 + 0.05, y + 0.3, z], [x + k * 0.1 - 0.04, y + 0.7 + k * 0.07, z]], 0.02, { color: 0x2f9c5a, seg: 4, steps: 8 }); },
  (p, x, y, z, color) => { for (let k = 0; k < 5; k += 1) p.cyl(0.035, 0.022, 0.16 + k * 0.03, { at: [x + (k - 2) * 0.06, y + 0.06, z + (k % 2) * 0.05], color, seg: 7 }); },
];

/** Two storeys of reef behind the front desk, `w` wide, glass from 0.7 to `top`. */
defineProp("hotelAquarium", (p, { w = 10, top = 2.15 }) => {
  const y0 = 0.7; const h = top - y0; const lift = h / 2.45; const d = 0.66;
  p.block(w + 0.16, y0, d + 0.1, { color: 0x3a2016, mat: "gloss", bevel: 0.04 });
  const bays = Math.round(w / 1.25);
  across(bays, w, (x) => p.box(w / bays - 0.16, 0.42, 0.03, { at: [x, 0.36, d / 2 + 0.05], color: TEAK, mat: "gloss", bevel: 0 }));
  p.box(w + 0.2, 0.06, d + 0.16, { at: [0, y0 + 0.02, 0], ...GOLD });
  p.grounding = 0;
  tile(p, w, h, 0.03, { at: [0, y0 + h / 2, -d / 2 + 0.03], color: 0x031c40, grad: 0x1aa6c4, mat: "glow", boost: 0.72 });
  tile(p, w, 0.12, d - 0.06, { at: [0, y0 + 0.08, 0], color: 0xe0c48e, mat: "matte" });
  const tones = [0xff7a5c, 0xf25c8a, 0xffb648, 0xa06ae0, 0xff9a76, 0x58d8b0];
  across(Math.round(w * 2.2), w - 0.4, (x, i) => {
    // The reef climbs at both ends and leaves open water in the middle.
    const z = -0.14 + p.rand() * 0.26; const mound = 0.1 + Math.abs(Math.sin(i * 1.7)) * 0.2 + Math.max(0, Math.abs(x) / (w / 2) - 0.45) * 2.1 * lift;
    for (let q = 0; q * 0.36 < mound; q += 1) p.blobby(0.23 + p.rand() * 0.07, { at: [x + (p.rand() - 0.5) * 0.12, y0 + 0.14 + q * 0.34, z - 0.08], scale: [1.3, 1, 0.8], color: i % 2 ? 0x5a4a6a : 0x7a5a64, mat: "matte" });
    p.group({ at: [x, y0 + 0.16 + mound, z], scale: 1.25 }, () => CORAL[i % 5](p, 0, 0, 0, tones[(i * 5) % 6]));
  });
  // They slow at each end and come about, narrowing as they pass the glass: there is no depth for a wider turn.
  const swim = (span, speed, phase, rise = 0.05) => (o, t) => {
    o.position.set(Math.sin(t * speed + phase) * span, Math.sin(t * 0.9 + phase) * rise, 0);
    const turn = Math.max(-1, Math.min(1, Math.cos(t * speed + phase) * 5)); o.scale.x = Math.sin(turn * 1.5708) || 0.01;
  };
  const school = (y, c, stripe, count, s = 1.6) => (m) => {
    for (let i = 0; i < count; i += 1) m.group({ at: [(i % 4) * 0.36 - 0.5, y + ((i * 7) % 5) * 0.1, (i % 3) * 0.08 - 0.08] }, () => reefFish(m, c, stripe, s));
  };
  p.move({}, school(y0 + 0.8 * lift, 0xffa02e, 0xfff4e0, 7), swim(w * 0.3, 0.22, 0));
  p.move({}, school(y0 + 1.25 * lift, 0xffe04a, 0x2f5ea8, 9), swim(w * 0.36, 0.17, 2.2));
  p.move({}, school(y0 + 1.75 * lift, 0xf25c8a, 0xffe0c0, 8, 1.3), swim(w * 0.4, 0.26, 4.4));
  p.move({ at: [0, y0 + 1.6 * lift, -0.02] }, (m) => {
    m.sphere(0.26, { scale: [1.1, 0.22, 1.2], color: 0x5a86b0, seg: 12 });
    m.mirror((s) => {
      m.cone(0.2, 0.42, { at: [-0.02, 0, s * 0.2], rot: [s * Math.PI / 2, 0, 0], scale: [1, 1, 0.16], color: 0x4a739c, seg: 8 });
      m.sphere(0.018, { at: [0.2, 0.05, s * 0.06], color: 0x0a0810, seg: 5 });
    });
    m.tube([[-0.24, 0, 0], [-0.5, 0.02, 0], [-0.8, 0.06, 0]], 0.012, { color: 0x3a5a80, seg: 4 });
  }, swim(w * 0.36, 0.13, 4, 0.2));
  // A turtle with nowhere to be.
  p.move({ at: [0, y0 + 1.15 * lift, 0.06] }, (m) => {
    m.sphere(0.24, { scale: [1.25, 0.55, 0.9], color: 0x4a7a4a, grad: 0x9ab85a, seg: 12 }); m.sphere(0.09, { at: [0.36, 0.03, 0], scale: [1.3, 0.9, 0.9], color: 0x8aa860, seg: 9 });
    m.mirror((s) => { m.sphere(0.16, { at: [0.12, -0.04, s * 0.2], rot: [0, s * 0.6, -0.3], scale: [0.5, 0.16, 1.2], color: 0x7a9c56, seg: 8 }); m.sphere(0.09, { at: [-0.26, -0.03, s * 0.14], scale: [1, 0.2, 0.8], color: 0x7a9c56, seg: 7 }); m.sphere(0.014, { at: [0.44, 0.06, s * 0.05], color: 0x0a0810, seg: 5 }); });
  }, swim(w * 0.2, 0.09, 1, 0.24));
  // Two chains of bubbles and light falling through the water.
  for (const x of [-0.34, 0.2]) p.move({ at: [x * w, y0 + 0.3, 0.1] }, (m) => { for (let i = 0; i < 12; i += 1) m.sphere(0.018 + (i % 3) * 0.01, { at: [Math.sin(i * 2) * 0.05, i * 0.24, 0], color: 0xd8ffff, mat: "glow", boost: 0.9, seg: 6 }); }, (o, t) => { o.position.y = ((t * 0.3) % 0.24) - 0.24; });
  across(5, w, (x) => p.beam({ at: [x, top, -0.06], rot: [0, 0, 0.12], r0: 0.12, r1: 0.55, h: h - 0.2, color: 0x9af6ff, alpha: 0.16 }));
  // Glass, waterline and brass frame.
  tile(p, w, h - 0.02, 0.02, { at: [0, y0 + h / 2, d / 2 - 0.02], color: 0x2c8c9c, mat: "glass" });
  tile(p, w, 0.012, d - 0.05, { at: [0, top - 0.09, 0], color: 0x9ff6f2, mat: "glass" });
  for (let i = 0; i <= 4; i += 1) p.block(0.09, h, 0.09, { at: [-w / 2 + (i / 4) * w, y0, d / 2 - 0.01], ...GILT, bevel: 0.015, seg: 1 });
  p.mirror((s) => {
    p.block(0.1, h, d, { at: [s * (w / 2 + 0.03), y0, 0], color: PAL.goldDeep, mat: "metal", bevel: 0.02 });
    p.box(w + 0.24, 0.13, 0.12, { at: [0, top + 0.02, s * d / 2], ...GOLD, bevel: 0.03 });
    p.lathe([[0.001, 0], [0.16, 0], [0.12, 0.08], [0.2, 0.3], [0.1, 0.44], [0.001, 0.5]], { at: [s * (w / 2 - 0.1), top + 0.08, 0], ...GILT, seg: 14 });
  });
  strip(p, w, 0.02, 0.02, [0, top - 0.06, d / 2 + 0.05], 0x8ff4ea);
  for (const s of [-0.3, 0.3]) p.light({ at: [s * w, 2.9, 1.1], color: 0x4fdce4, intensity: 9, distance: 7, halo: 5.5, haloAlpha: 0.14 });
}, { solid: [10, 0.7] });

const DESKS = {
  marble: { body: CREAM, panel: 0x15808c, top: 0x2a1c22, trim: PAL.gold, glow: 0xffce86 },
  teak: { body: TEAK, panel: 0x4e2c18, top: 0x1c1418, trim: PAL.gold, glow: 0xffb45e },
  navy: { body: 0x1c2a48, panel: 0x2f4a78, top: 0xd8c4a0, trim: PAL.gold, glow: 0xffd79a },
  spa: { body: 0xa87c4c, panel: 0x8a9c86, top: 0xd9cdb4, trim: 0xc9a86a, glow: 0xd8f4c8 },
};

function globe(p, x, y, z, trim) {
  p.group({ at: [x, y, z] }, () => {
    p.lathe([[0.001, 0], [0.12, 0], [0.12, 0.02], [0.02, 0.05], [0.02, 0.14], [0.001, 0.14]], { color: trim, mat: "metal", seg: 12 });
    p.sphere(0.19, { at: [0, 0.34, 0], color: 0x1f6f8c, mat: "gloss", seg: 20 });
    p.torus(0.215, 0.012, { at: [0, 0.34, 0], rot: [0, 0, 0.4], color: trim, mat: "metal", seg: 28, tubeSeg: 5 });
    for (let i = 0; i < 9; i += 1) {
      const a = i * 2.4; const e = Math.sin(i * 1.9) * 0.8;
      p.sphere(0.07, { at: [Math.cos(a) * Math.cos(e) * 0.142, 0.34 + Math.sin(e) * 0.142, Math.sin(a) * Math.cos(e) * 0.142], color: 0x9ab85a, seg: 7 });
    }
  });
}

/**
 * Service desk with returned ends, `w` × 2, clerks inside on -Z. `kit` picks
 * what stands on it: "front" | "bell" | "concierge" | "spa". `title` adds a brass plate.
 */
defineProp("hotelDesk", (p, { w = 5, style = "marble", kit = "front", title = null }) => {
  const s = DESKS[style]; const Z = 0.55; const T = 1.06; const end = w / 2 - 0.33;
  p.block(w - 0.1, 0.98, 0.6, { at: [0, 0, Z], color: s.body, mat: "gloss", bevel: 0.05 });
  p.mirror((k) => {
    p.block(0.56, 0.98, 1.5, { at: [k * end, 0, -0.15], color: s.body, mat: "gloss", bevel: 0.05 });
    p.box(0.68, 0.08, 1.68, { at: [k * end, 1.02, -0.13], color: s.top, mat: "lacquer", bevel: 0.03 });
    p.cyl(0.13, 0.15, 1, { at: [k * (w / 2 - 0.12), 0.5, Z + 0.24], color: s.trim, mat: "metal", seg: 16 });
  });
  p.box(w + 0.1, 0.08, 0.82, { at: [0, 1.02, Z + 0.06], color: s.top, mat: "lacquer", bevel: 0.03 });
  p.box(w + 0.12, 0.035, 0.84, { at: [0, 0.965, Z + 0.06], color: s.trim, mat: "metal", bevel: 0.012 });
  strip(p, w - 0.3, 0.025, 0.02, [0, 0.92, Z + 0.33], s.glow);
  p.box(w, 0.1, 0.66, { at: [0, 0.05, Z + 0.02], color: s.trim, mat: "metal", bevel: 0.02 });
  const n = Math.max(2, Math.round((w - 0.5) / 0.95)); const pw = (w - 0.5) / n;
  across(n, w - 0.5, (x, i) => {
    slab(p, pw - 0.14, 0.62, 0.03, { at: [x, 0.5, Z + 0.31], color: s.panel, mat: "gloss", bevel: 0.012 });
    // Brass palmette on every panel.
    for (let k = -2; k <= 2; k += 1) p.sphere(1, { at: [x + Math.sin(k * 0.5) * 0.15, 0.36 + Math.cos(k * 0.5) * 0.17, Z + 0.33], rot: [0, 0, -k * 0.5], scale: [0.03, 0.15, 0.012], color: s.trim, mat: "metal", seg: 7 });
    if (i) slab(p, 0.045, 0.74, 0.05, { at: [x - pw / 2, 0.49, Z + 0.31], color: s.trim, mat: "metal" });
  });

  if (title) {
    const tw = 0.19 * title.length;
    p.box(tw + 0.1, 0.36, 0.07, { at: [0, T + 0.2, Z + 0.3], rot: [-0.2, 0, 0], ...GOLD, bevel: 0.025 });
    p.picture(tw, 0.27, { key: `desk-${title}`, at: [0, T + 0.208, Z + 0.34], rot: [-0.2, 0, 0], res: 384, boost: 1.1, draw: (ctx, cw, ch) => { ctx.fillStyle = "#1a1018"; ctx.fillRect(0, 0, cw, ch); words(ctx, title.toUpperCase(), cw / 2, ch * 0.54, ch * 0.66, "#ffdf9a", FONT_DISPLAY, cw * 0.92); } });
  }
  const terminal = (x) => p.group({ at: [x, T, Z - 0.12] }, () => {
    p.post(0.02, 0.12, { color: PAL.charcoal, mat: "metal", seg: 8 });
    slab(p, 0.46, 0.3, 0.03, { at: [0, 0.27, 0], rot: [0.12, 0, 0], color: 0x17121e, mat: "gloss" });
    tile(p, 0.42, 0.26, 0.004, { at: [0, 0.27, -0.02], rot: [0.12, 0, 0], color: 0x8fd8ff, mat: "glow", boost: 0.8 });
    p.sphere(0.03, { at: [0, 0.27, 0.02], scale: [1, 1, 0.3], color: s.trim, mat: "metal", seg: 8 });
  });
  const bell = (x) => {
    p.cyl(0.07, 0.075, 0.02, { at: [x, T + 0.01, Z + 0.2], color: 0x2a1c16, mat: "gloss", seg: 14 });
    p.sphere(0.06, { at: [x, T + 0.025, Z + 0.2], to: Math.PI / 2, color: s.trim, mat: "metal", seg: 14 });
    knob(p, x, T + 0.092, Z + 0.2, 0.013);
  };
  const papers = (x) => {
    slab(p, 0.26, 0.02, 0.32, { at: [x, T + 0.012, Z + 0.12], rot: [0, 0.15, 0], color: 0x3a1c1c });
    tile(p, 0.2, 0.004, 0.27, { at: [x, T + 0.025, Z + 0.12], rot: [0, 0.15, 0], color: 0xfaf4e6, mat: "matte" });
  };
  if (kit === "front") {
    const seats = Math.max(1, Math.round(w / 2.6));
    across(seats, w - 0.9, (x, i) => {
      terminal(x); bell(x + 0.5); papers(x - 0.42);
      if (i) orchidPot(p, x - (w - 0.9) / seats / 2, T, Z + 0.08, { h: 0.55 });
    });
    p.mirror((k) => lamp(p, k * end, T, -0.2, { h: 0.55 }));
  } else if (kit === "bell") {
    bell(0.1); papers(-0.4); terminal(0.55); lamp(p, end, T, 0.2, { base: 0x1f6a50 });
    for (let i = 0; i < 5; i += 1) slab(p, 0.09, 0.012, 0.17, { at: [-w / 2 + 0.35 + (i % 3) * 0.1, T + 0.01 + i * 0.012, i * 0.05], rot: [0, i * 0.5, 0], color: [PAL.crimson, PAL.teal, PAL.goldLight][i % 3] });
  } else if (kit === "concierge") {
    papers(0.35); bell(-0.35); terminal(-0.75); globe(p, -end, T, 0.1, s.trim);
    orchidPot(p, end, T, 0.1, { c: 0xe89ad0, lip: 0xffe08a });
  } else {
    bell(0.3); papers(-0.3); orchidPot(p, -end, T, 0, { h: 0.6 });
    for (let i = 0; i < 3; i += 1) candle(p, w / 2 - 0.45 + i * 0.12, T, Z - 0.05 + (i % 2) * 0.12, 0.1 + i * 0.05, 0.045);
    for (let i = 0; i < 3; i += 1) towelRoll(p, 0.85 + (i % 2) * 0.13 + (i > 1 ? 0.065 : 0), T + 0.06 + (i > 1 ? 0.1 : 0), Z, i % 2 ? LINEN : 0xb8ccb4, { r: 0.06 });
  }
  p.light({ at: [0, 2.9, 1.2], color: s.glow, intensity: 7, distance: 6.5, halo: 0 });
}, { solid: [5, 2] });

/** Rock grotto with falls into a stone basin, `w` × 1.9. */
defineProp("hotelWaterfall", (p, { w = 4.4 }) => {
  const tones = [0x8a7a68, 0x74665a, 0x9a8a74, 0x665a52]; const falls = [-1.05, 0.05, 1.15];
  const rock = (x, y, z, r, sy = 0.8) => p.blobby(r, { at: [x, y, z], scale: [1.15, sy, 0.85], color: tones[Math.floor(p.rand() * 4)], grad: 0xa89880, mat: "matte", rough: 0.36 });
  p.block(w - 0.2, 2.3, 0.4, { at: [0, 0, -0.7], color: 0x4a4038, mat: "matte", bevel: 0.1 });
  across(9, w - 0.2, (x, i) => { for (let r = 0; r < 3; r += 1) rock(x, 0.45 + r * 0.72 + (i % 2) * 0.2, -0.35 - r * 0.1, 0.36 + p.rand() * 0.1); });
  for (const x of falls) rock(x, 1.05, -0.12, 0.42, 0.5);
  cascade(p, 0.05, 1.12, -0.2, 0.95, 1.4, { boost: 0.85 });
  for (const x of falls) cascade(p, x, 0.2, x === 0.05 ? 0.2 : 0.1, 0.76, 0.96);
  // Basin with a carved kerb, foam, lily pads and lotus.
  p.block(w, 0.3, 0.22, { at: [0, 0, 0.84], color: 0xb09a7c, bevel: 0.06 });
  p.mirror((s) => p.block(0.22, 0.3, 1.5, { at: [s * (w / 2 - 0.11), 0, 0.2], color: 0xb09a7c, bevel: 0.06 }));
  tile(p, w - 0.3, 0.14, 1.2, { at: [0, 0.18, 0.28], color: 0x1c98a4, mat: "glow", boost: 0.55 });
  for (let i = 0; i < 26; i += 1) p.sphere(0.05 + p.rand() * 0.05, { at: [falls[i % 3] + (p.rand() - 0.5) * 0.9, 0.26, 0.22 + p.rand() * 0.18], scale: [1.3, 0.5, 1], color: 0xe8fbff, seg: 7 });
  across(5, w - 0.4, (x, i) => {
    const z = 0.52 + (i % 2) * 0.12;
    p.disc(0.13, { at: [x, 0.265, z], color: 0x3f8a4a, seg: 14 });
    if (i % 2) p.group({ at: [x, 0.31, z] }, () => p.radial(6, 0.035, () => p.sphere(0.04, { rot: [0.5, 0, 0], scale: [0.5, 1.2, 0.3], color: 0xf7a8c8, seg: 6 })));
  });
  p.mirror((s) => {
    leaves(p, 9, 1, { at: [s * (w / 2 - 0.35), 1.7, -0.4], width: 0.17 });
    leaves(p, 7, 0.7, { at: [s * (w / 2 - 0.3), 0.5, 0.35], width: 0.13 });
    leaves(p, 6, 0.8, { at: [s * 0.65, 2.3, -0.65], width: 0.15 });
    orchid(p, s * (w / 2 - 0.5), 0.8, 0.3, { h: 0.55, c: 0xf6a0c8, lip: 0xffe08a, turn: s * -0.4 });
    orchid(p, s * 0.6, 1.2, 0.1, { h: 0.45, turn: s * 0.4 });
    p.sphere(0.05, { at: [s * 1.5, 0.3, 0.6], color: 0xffd890, mat: "glow", boost: 1.6, seg: 8 });
  });
  p.light({ at: [0, 2.9, 1.1], color: 0x8fe8e4, intensity: 8, distance: 6.5, halo: 4, haloAlpha: 0.14 });
}, { solid: [4.4, 1.9] });

/** Carved column with a gilded palm capital and planting at its foot. */
defineProp("hotelColumn", (p, { h = 3.4, c = CREAM }) => {
  const mid = 0.3 + (h - 0.6) / 2;
  p.cyl(0.62, 0.66, 0.34, { at: [0, 0.17, 0], color: 0x3a2420, mat: "lacquer", seg: 28 });
  ring(p, 0.63, 0.34, 0.025);
  p.cyl(0.26, 0.32, h - 0.6, { at: [0, mid, 0], color: c, mat: "gloss", seg: 24 });
  p.radial(12, 0.285, () => tile(p, 0.03, h - 1.1, 0.02, { at: [0, mid, 0], rot: [-0.018, 0, 0], ...GILT }));
  for (const y of [0.62, h * 0.52, h - 0.72]) { ring(p, 0.31, y, 0.04); ring(p, 0.33, y + 0.07); }
  p.radial(12, 0.3, () => p.sphere(1, { at: [0, h - 0.42, 0.1], rot: [0.55, 0, 0], scale: [0.085, 0.36, 0.03], ...GILT, seg: 8 }));
  p.radial(9, 0.24, () => p.sphere(1, { at: [0, h - 0.25, 0.04], rot: [0.3, 0, 0], scale: [0.075, 0.32, 0.03], ...PALE_GILT, seg: 8 }), { start: 0.2 });
  p.cyl(0.42, 0.36, 0.1, { at: [0, h - 0.05, 0], ...GOLD, seg: 24 });
  leaves(p, 11, 0.6, { at: [0, 0.36, 0], width: 0.12, lift: 0.8 });
  p.radial(5, 0.45, (i) => orchid(p, 0, 0.34, 0, { h: 0.42, c: i % 2 ? 0xf6eef6 : 0xf29ac0, n: 5 }));
  p.halo({ at: [0, h - 0.4, 0.3], color: 0xffcf8a, size: 2.2, alpha: 0.2 });
}, { solid: [1, 1] });

const LUGGAGE = [[0x2f5e6a, 0x9c4a2a, 0xd8b070, 0x3a2a4a], [0xb3463e, 0x2c3a52, 0x7a5a34, 0xd98a9a], [0x4a6a4a, 0xc9984a, 0x6b1d34, 0x8aa0b0]];

/** Birdcage luggage cart; `load` picks whose bags. */
defineProp("hotelLuggageCart", (p, { load = 0 }) => {
  const [a, b, c, coat] = LUGGAGE[load % 3];
  p.box(1.2, 0.07, 0.66, { at: [0, 0.2, 0], color: 0x7a1c2c, mat: "fabric", bevel: 0.03 });
  p.box(1.26, 0.05, 0.72, { at: [0, 0.155, 0], ...GOLD, bevel: 0.02 });
  p.mirror((s) => {
    for (const z of [-0.26, 0.26]) {
      p.torus(0.07, 0.03, { at: [s * 0.48, 0.09, z], color: 0x17121a, seg: 14 });
      p.tube([[s * 0.56, 0.2, z], [s * 0.56, 1.3, z], [s * 0.5, 1.62, z * 0.75], [s * 0.3, 1.78, 0]], 0.02, { ...GOLD, seg: 7, steps: 14 });
    }
  });
  p.cyl(0.02, 0.02, 0.66, { at: [0, 1.78, 0], rot: ACROSS, ...GOLD, seg: 8 });
  knob(p, 0, 1.82, 0, 0.05);
  suitcase(p, 0.62, 0.42, 0.3, a, [-0.18, 0.21, 0.1]);
  suitcase(p, 0.5, 0.34, 0.26, b, [-0.16, 0.66, 0.1], 0.12);
  suitcase(p, 0.34, 0.56, 0.24, c, [0.36, 0.21, 0.04], -0.2);
  p.cyl(0.14, 0.14, 0.13, { at: [-0.15, 1.12, 0.08], color: coat, seg: 18 });
  p.box(0.42, 0.95, 0.1, { at: [0.14, 1.2, -0.06], color: coat, mat: "fabric", bevel: 0.04 });
}, { solid: [1.2, 0.8] });

/** A few bags waiting for the bell desk. */
defineProp("hotelLuggage", (p) => {
  suitcase(p, 0.4, 0.66, 0.26, 0x2c6a74, [-0.34, 0, 0], 0.2);
  suitcase(p, 0.6, 0.4, 0.28, 0xb5703a, [0.22, 0, 0.08], -0.15);
  suitcase(p, 0.46, 0.26, 0.24, 0x7a2438, [0.2, 0.43, 0.06]);
  p.box(0.3, 0.2, 0.2, { at: [-0.05, 0.12, 0.36], color: 0xd9b476, bevel: 0.05 });
}, { solid: [1.1, 0.7] });

/** Round tufted settee around an orchid urn. */
defineProp("hotelBorne", (p, { c = 0x17606a }) => {
  p.cyl(1.02, 1, 0.1, { at: [0, 0.1, 0], color: PAL.goldDeep, mat: "metal", seg: 40 });
  p.lathe([[0.001, 0.14], [1.04, 0.14], [1.1, 0.24], [1.08, 0.4], [1, 0.45], [0.5, 0.44], [0.46, 0.46], [0.42, 0.86], [0.34, 0.92], [0.001, 0.92]], { color: c, seg: 44 });
  ring(p, 1.07, 0.17, 0.018, { seg: 44 });
  ring(p, 0.36, 0.92, 0.025, { seg: 32 });
  p.radial(16, 0.475, (i) => knob(p, 0, 0.6 + (i % 2) * 0.13, -0.02 * (i % 2), 0.018));
  p.lathe([[0.001, 0], [0.13, 0], [0.09, 0.06], [0.24, 0.26], [0.27, 0.34], [0.22, 0.34], [0.001, 0.3]], { at: [0, 0.92, 0], ...GOLD, seg: 24 });
  leaves(p, 12, 0.62, { at: [0, 1.22, 0], width: 0.13 });
  p.radial(7, 0.1, (i) => orchid(p, 0, 1.2, 0, { h: 0.62 + (i % 2) * 0.12, c: i % 2 ? 0xf7a6cc : 0xf8f2f8, reach: 0.3 }));
}, { solid: [2.1, 2.1] });

/** Teak lounge chair with loose cushions. */
defineProp("hotelLoungeChair", (p, { c = 0xe4d6b8, accent = PAL.teal }) => {
  const wood = { color: TEAK, mat: "gloss", seg: 1 };
  p.mirror((s) => {
    p.box(0.07, 0.06, 0.8, { at: [s * 0.4, 0.56, 0], ...wood, bevel: 0.022 });
    for (const z of [-0.32, 0.34]) p.cyl(0.028, 0.022, 0.56, { at: [s * 0.4, 0.28, z], ...wood, seg: 8 });
    for (let i = 0; i < 4; i += 1) p.cyl(0.012, 0.012, 0.3, { at: [s * 0.4, 0.4, -0.18 + i * 0.13], ...wood, seg: 5 });
  });
  p.box(0.78, 0.07, 0.74, { at: [0, 0.26, 0], ...wood, bevel: 0.02 });
  p.box(0.7, 0.18, 0.72, { at: [0, 0.38, 0.03], color: c, mat: "fabric", bevel: 0.07 });
  p.box(0.7, 0.54, 0.18, { at: [0, 0.68, -0.3], rot: [-0.18, 0, 0], color: c, mat: "fabric", bevel: 0.075 });
  pillow(p, 0.05, 0.6, -0.14, 0.34, 0.3, accent, { rot: [-0.35, 0, 0.12] });
}, { solid: [0.9, 0.8] });

/** Low round table with an orchid, books and a tea set. */
defineProp("hotelCoffeeTable", (p, { top = 0x2a1c18, w = 1 }) => {
  p.lathe([[0.001, 0], [0.3, 0], [0.3, 0.03], [0.14, 0.09], [0.12, 0.28], [0.2, 0.34], [0.001, 0.34]], { ...GOLD, seg: 24 });
  p.cyl(w * 0.5, w * 0.48, 0.05, { at: [0, 0.37, 0], color: top, mat: "lacquer", seg: 40 });
  ring(p, w * 0.5, 0.37, 0.018, { seg: 40 });
  orchidPot(p, -0.08, 0.395, -0.14, { h: 0.46, stems: 2, r: 0.09 });
  slab(p, 0.26, 0.03, 0.2, { at: [0.22, 0.41, 0.08], rot: [0, 0.4, 0], color: PAL.crimson });
  slab(p, 0.23, 0.025, 0.18, { at: [0.22, 0.44, 0.08], rot: [0, 0.15, 0], color: PAL.lagoon });
  for (const [x, z] of [[-0.24, 0.16], [-0.05, 0.27]]) {
    p.cyl(0.05, 0.05, 0.008, { at: [x, 0.4, z], color: LINEN, mat: "gloss", seg: 14 });
    p.cyl(0.032, 0.022, 0.045, { at: [x, 0.425, z], color: LINEN, mat: "gloss", seg: 12 });
  }
}, { solid: [0.9, 0.9] });

/** Concert grand, lid up. The keyboard and bench are on -X. `c` lacquers all of it, sharps included. */
defineProp("hotelPiano", (p, { c = 0x120e16, seat = PAL.wine }) => {
  const black = { color: c, mat: "lacquer" };
  const outline = [[-0.72, -0.72], [-0.72, 0.72], [0.1, 0.72], [0.46, 0.6], [0.72, 0.3], [0.86, -0.05], [1.02, -0.3], [1, -0.6], [0.84, -0.72]];
  p.extrude(outline, 0.28, { at: [0, 0.74, 0], rot: FLAT, ...black, bevel: 0.03 });
  p.extrude(outline.map(([x, z]) => [x * 0.9, z * 0.9]), 0.02, { at: [0.02, 0.92, 0], rot: FLAT, color: 0xc48a3a, mat: "metal" });
  for (let i = 0; i < 16; i += 1) tile(p, 1.3 - i * 0.045, 0.006, 0.008, { at: [-0.02 - i * 0.012, 0.945, -0.52 + i * 0.07], color: 0xf4e0b0, mat: "metal" });
  p.group({ at: [0.05, 0.92, -0.7], rot: [-0.95, 0, 0] }, () => p.extrude(outline.map(([x, z]) => [x, z + 0.72]), 0.03, { rot: FLAT, ...black, bevel: 0.01 }));
  p.cyl(0.014, 0.014, 0.86, { at: [0.55, 1.22, -0.26], rot: [-0.42, 0, 0], ...GOLD, seg: 6 });
  p.box(0.22, 0.06, 1.3, { at: [-0.8, 0.7, 0], ...black, bevel: 0.02 });
  tile(p, 0.15, 0.02, 1.16, { at: [-0.82, 0.74, 0], color: 0xfaf4e8, mat: "gloss" });
  for (let i = 0; i < 25; i += 1) if (![2, 6].includes(i % 7)) tile(p, 0.09, 0.022, 0.025, { at: [-0.79, 0.757, -0.55 + i * 0.046], ...black });
  slab(p, 0.03, 0.28, 0.6, { at: [-0.58, 1.02, 0], rot: [0, 0, 0.25], ...black });
  tile(p, 0.01, 0.2, 0.36, { at: [-0.61, 1.03, 0], rot: [0, 0, 0.25], color: 0xfaf4e8 });
  for (const [x, z] of [[-0.55, 0.52], [-0.55, -0.52], [0.72, -0.3]]) {
    p.lathe([[0.001, 0], [0.05, 0], [0.035, 0.08], [0.06, 0.3], [0.075, 0.6], [0.001, 0.6]], { at: [x, 0, z], ...black, seg: 12 });
  }
  p.box(0.38, 0.12, 0.8, { at: [-1.3, 0.45, 0], color: seat, bevel: 0.05 });
  p.mirror((s) => { for (const x of [-1.43, -1.17]) p.post(0.022, 0.4, { at: [x, 0, s * 0.33], ...black, seg: 7 }); });
  candle(p, 0.6, 0.9, 0.32, 0.12, 0.03);
  candle(p, 0.7, 0.9, 0.2, 0.18, 0.03);
  p.halo({ at: [0.62, 1.1, 0.25], color: 0xffb060, size: 1.2, alpha: 0.3, flicker: 0.1 });
}, { solid: [2, 1.6] });

/** Raised koi pond, 2.4 across, with lotus and circling koi. */
defineProp("hotelKoiPond", (p) => {
  p.lathe([[1.26, 0], [1.26, 0.04], [1.16, 0.12], [1.18, 0.3], [1.24, 0.4], [1.2, 0.46], [1, 0.46], [0.96, 0.4], [0.96, 0.2]], { color: 0xb8a080, seg: 48 });
  p.radial(28, 1.172, (i) => tile(p, 0.12, 0.12, 0.02, { at: [0, 0.21, 0], rot: [0, 0, Math.PI / 4], color: i % 2 ? PAL.teal : PAL.gold, mat: i % 2 ? "gloss" : "metal" }));
  p.disc(0.99, { at: [0, 0.23, 0], color: 0x1aa0a8, mat: "glow", boost: 0.42, seg: 40 });
  p.radial(12, 0.86, (i) => p.blobby(0.1, { scale: [1, 0.6, 1], color: i % 2 ? 0x7a7264 : 0x988c78, mat: "matte" }), { y: 0.25 });
  const koi = (m, c, spot, r, a) => m.group({ at: [Math.sin(a) * r, 0.29, Math.cos(a) * r], rot: [0, a + Math.PI / 2, 0] }, () => {
    m.sphere(0.09, { scale: [0.75, 0.5, 2.1], color: c, seg: 10 });
    m.sphere(0.07, { at: [0, 0.02, 0.04], scale: [0.8, 0.6, 1.1], color: spot, seg: 8 });
    m.cone(0.07, 0.13, { at: [0, 0, -0.23], rot: FLAT, scale: [1, 1, 0.25], color: c, seg: 6 });
    m.mirror((s) => m.cone(0.04, 0.1, { at: [s * 0.08, 0, 0.08], rot: [0, 0, s * -1.9], scale: [1, 1, 0.3], color: LINEN, seg: 5 }));
  });
  p.move({}, (m) => { koi(m, LINEN, 0xe8522a, 0.62, 0); koi(m, 0xf0a030, 0xf0a030, 0.5, 2.1); koi(m, LINEN, 0x2a2630, 0.68, 4); }, (o, t) => { o.rotation.y = t * 0.28; });
  p.move({}, (m) => { koi(m, 0xf2622e, LINEN, 0.32, 0.6); koi(m, 0xf4d48a, 0xe8a030, 0.4, 3.4); }, (o, t) => { o.rotation.y = t * -0.36; });
  for (const [x, z, r, bloom] of [[0.45, 0.3, 0.17, 1], [-0.5, 0.42, 0.14, 0], [-0.3, -0.5, 0.18, 1], [0.55, -0.4, 0.13, 0], [0, 0.72, 0.12, 0]]) {
    p.disc(r, { at: [x, 0.35, z], color: 0x3f9450, seg: 16 });
    if (bloom) p.group({ at: [x, 0.4, z] }, () => p.radial(8, 0.045, (i) => p.sphere(0.05, { rot: [0.6, 0, 0], scale: [0.55, 1.4, 0.3], color: i % 2 ? 0xffc8dc : 0xf590b8, seg: 6 })));
  }
  p.lathe([[0.001, 0.2], [0.2, 0.2], [0.12, 0.42], [0.08, 0.62], [0.28, 0.76], [0.3, 0.82], [0.24, 0.82], [0.001, 0.76]], { at: [0, 0, -0.05], color: 0xc8b090, seg: 24 });
  p.sphere(0.1, { at: [0, 0.86, -0.05], color: 0x9ff4f0, mat: "glow", boost: 1.1, seg: 12 });
  p.halo({ at: [0, 0.7, 0], color: 0x5fe4e0, size: 3, alpha: 0.2 });
}, { solid: [2.4, 2.4] });

function portraits(ctx, w, h, title) {
  ctx.fillStyle = "#1c3c40"; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#e2ac4a"; ctx.lineWidth = 3; ctx.strokeRect(10, 10, w - 20, h - 20);
  words(ctx, title, w / 2, h * 0.12, h * 0.1, "#ffd98a", FONT_DISPLAY, w * 0.86);
  const hair = ["#1c1518", "#7a4626", "#dcb870", "#c2bec4", "#9c3a22"];
  const skin = ["#e8bc94", "#9a6440", "#f2cfae", "#74452c", "#c08a5e"];
  const coat = ["#6b1d34", "#2fb6b4", "#23324a", "#e2ac4a", "#3f9a58"];
  const s = w * 0.07;
  const dot = (color, x, y, r) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
  for (let i = 0; i < 10; i += 1) {
    ctx.save();
    ctx.translate(w * (0.13 + (i % 5) * 0.185), h * (i < 5 ? 0.4 : 0.76)); ctx.rotate(((i * 7) % 5 - 2) * 0.03);
    ctx.fillStyle = "#fbf4e2"; ctx.fillRect(-s, -s * 1.15, s * 2, s * 2.5);
    ctx.fillStyle = "#c9dcd6"; ctx.fillRect(-s * 0.85, -s, s * 1.7, s * 1.7);
    ctx.fillStyle = coat[(i * 3) % 5]; ctx.beginPath(); ctx.ellipse(0, s * 0.7, s * 0.62, s * 0.5, 0, Math.PI, 0); ctx.fill();
    dot(hair[i % 5], 0, -s * 0.2, s * 0.46); dot(skin[(i * 2) % 5], 0, -s * 0.08, s * 0.38);
    ctx.fillStyle = "#6a5a4a"; ctx.fillRect(-s * 0.6, s * 0.95, s * 1.2, s * 0.12);
    dot("#e0453a", 0, -s * 1.05, 4);
    ctx.restore();
  }
}

/** Brass-framed notice board on an easel, `title` over pinned portraits. */
defineProp("hotelStaffBoard", (p, { title = "STAFF ON DUTY" }) => {
  p.mirror((s) => p.cyl(0.022, 0.028, 1.95, { at: [s * 0.46, 0.96, 0.02], rot: [-0.08, 0, s * -0.06], color: TEAK, mat: "gloss", seg: 8 }));
  p.cyl(0.022, 0.028, 1.8, { at: [0, 0.86, -0.3], rot: [0.26, 0, 0], color: TEAK, mat: "gloss", seg: 8 });
  p.group({ at: [0, 1.3, 0.05], rot: [-0.1, 0, 0] }, () => {
    p.box(1.42, 1.06, 0.06, { ...GOLD, bevel: 0.025 });
    p.picture(1.3, 0.94, { key: `board-${title}`, at: [0, 0, 0.035], res: 512, boost: 0.95, draw: (ctx, w, h) => portraits(ctx, w, h, title) });
    p.mirror((s) => knob(p, s * 0.71, 0.53, 0.02, 0.05));
    p.box(0.7, 0.05, 0.12, { at: [0, 0.62, 0.08], ...GOLD, bevel: 0.02 });
  });
  p.halo({ at: [0, 1.4, 0.4], color: 0xffdca0, size: 2, alpha: 0.18 });
}, { solid: [1.3, 0.6] });

// ─── Tower lobby ───────────────────────────────────────────────────────────

/** Gilded lift portal set on a wall. `open` shows the cab, which needs one tile of depth behind. */
defineProp("hotelLift", (p, { open = false, grand = false, c = 0xffd48a }) => {
  p.grounding = 0.12;
  const w = open ? 0.56 : 0.62; const black = { color: 0x191320, mat: "lacquer", bevel: 0.03 };
  p.mirror((s) => {
    p.block(0.3, 2.62, 0.2, { at: [s * (w + 0.15), 0, 0.08], ...black });
    for (const [x, d] of [[0.03, 0.26], [0.15, 0.24], [0.27, 0.22]]) p.block(0.04, 2.62, d, { at: [s * (w + x), 0, 0.08], ...GILT, bevel: 0.012, seg: 1 });
    p.block(0.4, 0.16, 0.32, { at: [s * (w + 0.15), 0, 0.12], color: 0xa86a1c, mat: "gloss" });
  });
  p.box(w * 2 + 0.74, 0.34, 0.28, { at: [0, 2.72, 0.1], ...black });
  p.box(w * 2 + 0.82, 0.06, 0.34, { at: [0, 2.91, 0.12], ...GILT, bevel: 0.02 });
  p.box(w * 2 + 0.7, 0.04, 0.3, { at: [0, 2.54, 0.12], ...GOLD, bevel: 0.012 });
  // Half-moon floor indicator, its hand forever on the way somewhere. `grand` is the tower lobby's.
  p.group({ at: [0, grand ? 2.95 : 2.6, grand ? 0 : 0.13], scale: grand ? 1 : 0.59 }, () => {
    p.extrude(Array.from({ length: 17 }, (_, i) => [Math.cos((i / 16) * Math.PI) * 0.44, Math.sin((i / 16) * Math.PI) * 0.44]), 0.05, { at: [0, 0, 0.12], ...black, bevel: 0 });
    p.torus(0.44, 0.028, { at: [0, 0, 0.15], arc: Math.PI, ...PALE_GOLD, seg: 24 }); p.box(1, 0.05, 0.12, { at: [0, 0, 0.15], ...GILT, bevel: 0.012 });
    for (let i = 0; i < 9; i += 1) { const t = (i / 8) * Math.PI; p.sphere(0.024, { at: [Math.cos(t) * 0.34, 0.04 + Math.sin(t) * 0.34, 0.16], color: 0xffe6b0, mat: "glow", boost: 1.1, seg: 6 }); }
    p.move({ at: [0, 0.04, 0.18] }, (m) => { m.box(0.03, 0.32, 0.02, { at: [0, 0.14, 0], color: 0xff5a3c, mat: "glow", boost: 1.3, bevel: 0 }); m.sphere(0.045, { ...PALE_GOLD, seg: 9 }); }, (o, t, i) => { const k = Math.sin(t * 0.23 + i * 1.9) + Math.sin(t * 0.61 + i * 2.7) * 0.45; o.rotation.z = Math.max(-1.4, Math.min(1.4, k)); });
  });
  if (open) {
    tile(p, 1.06, 2.5, 0.04, { at: [0, 1.27, -0.93], color: 0x6b3a20, grad: 0xa8683a, mat: "gloss" });
    p.box(0.74, 1.1, 0.02, { at: [0, 1.62, -0.9], color: 0xd8c4a0, mat: "metal", bevel: 0.01 });
    p.mirror((s) => {
      tile(p, 0.04, 2.5, 0.92, { at: [s * 0.52, 1.27, -0.46], color: 0x7a4426, mat: "gloss" });
      p.cyl(0.018, 0.018, 0.8, { at: [s * 0.46, 0.95, -0.46], rot: FLAT, ...PALE_GOLD, seg: 6 });
      p.block(0.07, 2.5, 0.05, { at: [s * 0.545, 0.02, -0.04], ...GILT, bevel: 0.01, seg: 1 });
    });
    p.cyl(0.02, 0.02, 0.9, { at: [0, 0.95, -0.86], rot: ACROSS, ...PALE_GOLD, seg: 6 });
    strip(p, 1, 0.03, 0.9, [0, 2.5, -0.46], c, 1.3);
    tile(p, 1.04, 0.02, 0.95, { at: [0, 0.012, -0.47], color: 0x5a1c2a, mat: "fabric" });
    p.light({ at: [0, 1.9, 0.5], color: c, intensity: 5, distance: 4.5, halo: 2.6, haloAlpha: 0.24 });
  } else {
    const relief = { color: 0x7a4a14, mat: "gloss" };
    p.mirror((s) => {
      p.block(w - 0.012, 2.5, 0.05, { at: [s * w * 0.5, 0.02, 0.03], color: 0xb87a22, grad: 0xf0c468, mat: "gloss", bevel: 0.01, seg: 1 });
      // Sunrise fanning out of the seam.
      for (let i = 0; i < 7; i += 1) {
        const a = 0.12 + i * 0.235; const len = Math.min(0.56 / Math.max(0.2, Math.sin(a)), 1.25);
        tile(p, 0.022, len, 0.016, { at: [s * Math.sin(a) * len * 0.5, 0.95 + Math.cos(a) * len * 0.5, 0.062], rot: [0, 0, -s * a], ...relief });
      }
      for (let i = 0; i < 4; i += 1) tile(p, 0.5 - i * 0.09, 0.02, 0.016, { at: [s * (0.3 - i * 0.045), 0.72 - i * 0.14, 0.062], ...relief });
    });
    p.cyl(0.17, 0.17, 0.03, { at: [0, 0.95, 0.06], rot: FLAT, ...relief, seg: 24 });
    p.sphere(0.1, { at: [0, 0.95, 0.07], scale: [1, 1, 0.35], color: 0x17808a, mat: "lacquer", seg: 14 });
    tile(p, 0.014, 2.5, 0.03, { at: [0, 1.27, 0.05], color: 0x2a1a10 });
  }
  slab(p, 0.1, 0.24, 0.03, { at: [w + 0.48, 1.15, 0.02], ...GOLD });
  p.sphere(0.024, { at: [w + 0.48, 1.19, 0.04], color: 0xffe6b0, mat: "glow", boost: 1.8, seg: 8 });
});

/** Sunrises in backlit alabaster between stepped brass pilasters, `w` long and 2.8 high; hang it above the lifts. */
defineProp("hotelDecoFrieze", (p, { w = 24, bay = 4 }) => {
  p.grounding = 0; p.shadow = false;
  const n = Math.round(w / bay); const black = { color: 0x14131a, mat: "lacquer" };
  tile(p, w, 2.8, 0.06, { at: [0, 1.4, 0.03], color: 0x1b2424, mat: "gloss" });
  across(n, w, (x) => p.group({ at: [x, 0.35, 0.08] }, () => {
    for (let i = 0; i < 9; i += 1) { const a = ((i + 0.5) / 9) * Math.PI; const len = i % 2 ? 1.9 : 1.55; p.extrude([[-0.03, 0.42], [0.03, 0.42], [0.2, len], [-0.2, len]], 0.03, { rot: [0, 0, a - Math.PI / 2], scale: [1, 1, 1], color: i % 2 ? 0xffb050 : 0xffd898, mat: "glow", boost: i % 2 ? 0.75 : 0.95 }); }
    for (let i = 0; i <= 9; i += 1) { const a = (i / 9) * Math.PI; tile(p, 0.035, 1.6, 0.05, { at: [Math.cos(a) * 1.2, Math.sin(a) * 1.2, 0.03], rot: [0, 0, a - Math.PI / 2], ...GILT }); }
    p.torus(0.4, 0.05, { at: [0, 0, 0.04], arc: Math.PI, ...PALE_GILT, seg: 20 }); p.sphere(0.32, { scale: [1, 1, 0.3], to: Math.PI / 2, color: 0xffe0a0, mat: "glow", boost: 1.2, seg: 18 });
    tile(p, bay - 0.5, 0.06, 0.08, { at: [0, -0.02, 0.03], ...GILT });
    p.halo({ at: [0, 0.6, 0.4], color: 0xffb860, size: 4.2, alpha: 0.2 });
  }));
  for (let i = 0; i <= n; i += 1) p.group({ at: [-w / 2 + (i / n) * w, 0, 0.1] }, () => { for (const [k, ph, d] of [[0.5, 2.05, 0.08], [0.34, 2.4, 0.14], [0.16, 2.75, 0.22]]) { p.block(k, ph, d, { ...black, bevel: 0.015, seg: 1 }); slab(p, k + 0.04, 0.05, d + 0.04, { at: [0, ph, 0], ...GILT, bevel: 0.01 }); } });
  p.box(w, 0.1, 0.16, { at: [0, 0.05, 0.08], ...GILT, bevel: 0.02 }); p.box(w, 0.1, 0.16, { at: [0, 2.78, 0.08], ...GILT, bevel: 0.02 });
});

/** The great clock: a dial `d` across, laid in the floor, its hands sweeping under everybody's feet. */
defineProp("hotelFloorClock", (p, { d = 9 }) => {
  p.shadow = false; p.grounding = 0;
  inlay(p, d, d, "tower-clock", (ctx, w) => {
    const R = w * 0.495; ctx.translate(w / 2, w / 2);
    const band = (r0, r1, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(0, 0, R * r1, 0, TAU); ctx.arc(0, 0, R * r0, 0, TAU, true); ctx.fill(); };
    band(0, 1, "#c8923e"); band(0, 0.985, "#14211f"); band(0.9, 0.915, "#e0b058"); band(0.61, 0.9, "#dccfae"); band(0.6, 0.612, "#c8923e");
    for (let i = 0; i < 48; i += 1) { ctx.save(); ctx.rotate((i / 48) * TAU); ctx.fillStyle = i % 2 ? "#a8742c" : "#1d3a34"; ctx.beginPath(); ctx.moveTo(0, -R * 0.2); ctx.lineTo(-R * 0.039, -R * 0.598); ctx.lineTo(R * 0.039, -R * 0.598); ctx.fill(); ctx.restore(); }
    for (let i = 0; i < 24; i += 1) { ctx.save(); ctx.rotate(((i + 0.5) / 24) * TAU); ctx.fillStyle = i % 2 ? "#e8d8b0" : "#0f1a19"; ctx.beginPath(); ctx.moveTo(0, -R * 0.15); ctx.lineTo(-R * 0.03, -R * 0.4); ctx.lineTo(0, -R * (i % 2 ? 0.55 : 0.46)); ctx.lineTo(R * 0.03, -R * 0.4); ctx.fill(); ctx.restore(); }
    for (let i = 0; i < 60; i += 1) { ctx.save(); ctx.rotate((i / 60) * TAU); ctx.fillStyle = i % 5 ? "#c8923e" : "#ffe6b0"; const t = i % 5 ? 0.012 : 0.028; ctx.fillRect(-R * t / 2, -R * 0.975, R * t, R * 0.05); ctx.restore(); }
    // Every hour is five.
    for (let i = 0; i < 12; i += 1) {
      ctx.save(); ctx.rotate((i / 12) * TAU); ctx.translate(0, -R * 0.755); ctx.fillStyle = "#17201f"; ctx.font = `${R * 0.26}px ${FONT_DISPLAY}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("V", 0, R * 0.01); ctx.restore();
      ctx.save(); ctx.rotate(((i + 0.5) / 12) * TAU); ctx.translate(0, -R * 0.755); ctx.rotate(Math.PI / 4); ctx.fillStyle = "#a8742c"; ctx.fillRect(-R * 0.03, -R * 0.03, R * 0.06, R * 0.06); ctx.restore();
    }
  }, { res: 1536 });
  const r = d / 2;
  const hand = (len, wide, color) => (m) => { m.extrude([[-0.05, -0.5], [0.05, -0.5], [wide, len * 0.62], [0, len], [-wide, len * 0.62]], 0.02, { rot: [-Math.PI / 2, 0, 0], color, mat: "gloss", bevel: 0.01 }); m.extrude([[0, len * 0.3], [wide * 0.5, len * 0.62], [0, len * 0.85], [-wide * 0.5, len * 0.62]], 0.03, { at: [0, 0.008, 0], rot: [-Math.PI / 2, 0, 0], color: 0x15211f, mat: "gloss" }); };
  p.move({ at: [0, 0.05, 0] }, hand(r * 0.6, 0.2, 0xf0c060), (o, t) => { o.rotation.y = -t * 0.012 - 2.2; });
  p.move({ at: [0, 0.07, 0] }, hand(r * 0.88, 0.14, 0xffd98a), (o, t) => { o.rotation.y = -t * 0.144 + 0.6; });
  p.move({ at: [0, 0.09, 0] }, (m) => { tile(m, 0.03, 0.012, r * 0.94, { at: [0, 0, -r * 0.47], color: 0xff6a3c, mat: "glow", boost: 1.5 }); m.halo({ at: [0, 0.05, -r * 0.92], color: 0xff7a40, size: 0.9, alpha: 0.6 }); }, (o, t) => { o.rotation.y = -Math.floor(t) * (TAU / 60) - Math.min(1, (t % 1) * 7) * (TAU / 60); });
});

function gear(p, r, teeth, color, th = 0.07) {
  p.lathe([[r * 0.62, -th / 2], [r * 0.88, -th / 2], [r * 0.88, th / 2], [r * 0.62, th / 2]], { color, mat: "gloss", seg: 30 }); p.cyl(r * 0.2, r * 0.2, th * 1.6, { color: PAL.goldLight, mat: "metal", seg: 12 });
  p.radial(teeth, r * 0.94, () => tile(p, (r * 3) / teeth, th, r * 0.2, { color, mat: "gloss" })); p.radial(5, r * 0.45, () => tile(p, r * 0.12, th * 0.7, r * 0.6, { color, mat: "gloss" }));
}
/** What drives the floor clock: brass wheels turning under a glass dome. */
defineProp("hotelClockworks", (p) => {
  const black = { color: 0x15131a, mat: "lacquer" };
  p.lathe([[0.001, 0], [0.92, 0], [0.92, 0.1], [0.84, 0.14], [0.84, 0.24], [0.76, 0.28], [0.76, 0.6], [0.86, 0.66], [0.86, 0.72], [0.001, 0.72]], { ...black, seg: 48 });
  for (const [r, y] of [[0.92, 0.1], [0.84, 0.24], [0.86, 0.72]]) ring(p, r, y, 0.022, { seg: 48 });
  p.radial(24, 0.765, (i) => tile(p, 0.05, 0.26 - (i % 2) * 0.1, 0.02, { at: [0, 0.44, 0], ...(i % 2 ? PALE_GILT : GILT) }));
  p.grounding = 0;
  p.cyl(0.78, 0.78, 0.02, { at: [0, 0.735, 0], color: 0x4a2c10, mat: "metal", seg: 40 });
  for (const [x, z, y, r, n, w, c] of [[0, 0.02, 0.82, 0.42, 22, 0.5, 0xe2ac4a], [0.46, -0.2, 0.9, 0.24, 13, -0.86, 0xc87a4a], [-0.4, -0.28, 0.88, 0.28, 15, -0.74, 0xd8d0c0], [-0.3, 0.42, 0.92, 0.2, 11, -1.02, 0xe2ac4a], [0.06, 0.02, 1.1, 0.26, 14, -0.9, 0xc87a4a]]) p.move({ at: [x, y, z] }, (m) => gear(m, r, n, c), (o, t) => { o.rotation.y = t * w; });
  p.post(0.03, 0.75, { at: [0, 0.74, 0.02], ...GOLD, seg: 8 });
  p.move({ at: [0, 1.44, 0.02] }, (m) => { m.torus(0.17, 0.018, { rot: FLAT, ...PALE_GOLD, seg: 20 }); m.box(0.34, 0.02, 0.03, { ...PALE_GOLD }); }, (o, t) => { o.rotation.y = Math.sin(t * 5) * 1.6; });
  p.sphere(0.8, { at: [0, 0.74, 0], scale: [1, 1.15, 1], to: Math.PI / 2, color: 0x6a9a98, mat: "glass", seg: 28 }); p.lathe([[0.001, 0], [0.07, 0], [0.03, 0.06], [0.05, 0.12], [0.001, 0.2]], { at: [0, 1.65, 0], ...PALE_GOLD, seg: 10 });
  p.light({ at: [0, 2.2, 0.6], color: 0xffc070, intensity: 9, distance: 6, halo: 0 });
  p.halo({ at: [0, 0.95, 0], color: 0xffa040, size: 2.6, alpha: 0.2 });
}, { solid: [1.8, 1.8] });

/** Alabaster bowl on a stepped black column, throwing its light up. */
defineProp("hotelTorchere", (p, { h = 1.9, c = 0xffc878 }) => {
  for (const [r, y0, y1] of [[0.34, 0, 0.08], [0.27, 0.08, 0.16], [0.2, 0.16, 0.26]]) p.cyl(r, r, y1 - y0, { at: [0, (y0 + y1) / 2, 0], color: 0x15131a, mat: "lacquer", seg: 8 });
  p.cyl(0.13, 0.1, h - 0.5, { at: [0, h / 2 - 0.02, 0], color: 0x1b2c2a, mat: "lacquer", seg: 8 }); p.radial(4, 0.12, () => tile(p, 0.03, h - 0.5, 0.02, { at: [0, h / 2 - 0.02, 0], ...GILT }));
  p.grounding = 0;
  p.lathe([[0.001, 0], [0.12, 0], [0.2, 0.1], [0.34, 0.3], [0.38, 0.42], [0.33, 0.42], [0.001, 0.2]], { at: [0, h - 0.3, 0], color: c, grad: 0xfff0d0, mat: "glow", boost: 1, seg: 24 });
  ring(p, 0.37, h + 0.11, 0.018); ring(p, 0.2, h - 0.2, 0.02);
  p.halo({ at: [0, h + 0.1, 0], color: c, size: 2.8, alpha: 0.34 });
}, { solid: [0.7, 0.7] });

/** An upside-down skyscraper of light, hung at `y`. */
defineProp("hotelDecoLight", (p, { y = 3.4 }) => {
  p.grounding = 0; p.shadow = false;
  for (const [r, y0, h, c] of [[0.2, 0, 0.5, 0xffe6b0], [0.38, 0.35, 0.5, 0xffd08a], [0.58, 0.72, 0.42, 0xffbc68]]) { p.radial(Math.round(r * 40), r, () => tile(p, 0.05, h, 0.03, { at: [0, y + y0 + h / 2, 0], color: c, mat: "glow", boost: 0.95 })); ring(p, r + 0.02, y + y0, 0.018); ring(p, r + 0.02, y + y0 + h, 0.018); }
  p.cyl(0.02, 0.02, 1.6, { at: [0, y + 1.9, 0], ...GOLD, seg: 6 }); p.sphere(0.07, { at: [0, y - 0.05, 0], ...PALE_GOLD, seg: 9 });
  p.light({ at: [0, y - 0.5, 0.2], color: 0xffcc88, intensity: 8, distance: 7, halo: 3.4, haloAlpha: 0.24 });
});

/** One gentleman's dress shoe on the lost-property cushion, a wilting buttonhole beside it. */
defineProp("hotelLostShoe", (p) => {
  const patent = { color: 0x2a222c, mat: "lacquer" };
  p.lathe([[0.001, 0], [0.24, 0], [0.24, 0.04], [0.1, 0.1], [0.08, 0.42], [0.2, 0.5], [0.001, 0.5]], { ...GOLD, seg: 20 }); p.box(0.62, 0.14, 0.62, { at: [0, 0.57, 0], color: 0x8a1c34, mat: "fabric", bevel: 0.06 }); p.mirror((s) => { for (const z of [-0.29, 0.29]) p.sphere(0.035, { at: [s * 0.29, 0.57, z], ...PALE_GOLD, seg: 8 }); });
  p.group({ at: [0, 0.64, 0], scale: 1.15 }, () => lostShoe(p, patent));
  p.halo({ at: [0, 0.9, 0.1], color: 0xffe0a0, size: 1.6, alpha: 0.2 });
}, { solid: [0.7, 0.7] });

function lostShoe(p, patent) {
  p.sphere(0.12, { at: [0, 0.075, 0.12], scale: [0.95, 0.6, 1.5], ...patent, seg: 14 }); p.sphere(0.1, { at: [0, 0.1, -0.1], scale: [0.95, 0.95, 1.1], ...patent, seg: 12 }); slab(p, 0.19, 0.03, 0.46, { at: [0, 0.018, 0.03], color: 0x8a5a34 });
  p.torus(0.07, 0.02, { at: [0, 0.18, -0.1], rot: [FLAT[0] - 0.2, 0, 0], ...patent, seg: 14 }); p.mirror((s) => p.torus(0.035, 0.008, { at: [s * 0.035, 0.155, 0.05], rot: [FLAT[0], 0, s * 0.4], color: 0x3a3440, seg: 9, tubeSeg: 4 }));
  p.group({ at: [0.19, 0.03, 0.1] }, () => { p.cyl(0.008, 0.008, 0.18, { rot: [FLAT[0], 0, 0.5], color: PAL.leaf, seg: 4 }); p.radial(6, 0.03, () => p.sphere(0.035, { color: 0xffd8d0, seg: 6 })); });
}

/** Mahogany pigeonholes with brass keys and a clock, `w` wide. */
defineProp("hotelKeyRack", (p, { w = 3.8 }) => {
  const cols = Math.round(w * 2.4); const rows = 4; const cw = w / cols; const rh = 1.32 / rows;
  p.block(w, 0.7, 0.44, { color: 0x3a1c12, mat: "gloss", bevel: 0.03 });
  tile(p, w, 1.35, 0.1, { at: [0, 1.375, -0.14], color: 0x24120c });
  for (let i = 0; i <= cols; i += 1) tile(p, 0.03, 1.35, 0.3, { at: [-w / 2 + i * cw, 1.38, 0], color: 0x5e3018, mat: "gloss" });
  for (let r = 0; r <= rows; r += 1) tile(p, w + 0.03, 0.03, 0.32, { at: [0, 0.71 + r * rh, 0], color: 0x6e3a1e, mat: "gloss" });
  across(cols, w, (x, i) => {
    for (let r = 0; r < rows; r += 1) {
      const y = 0.71 + r * rh; const k = p.rand();
      knob(p, x, y + 0.02, 0.165);
      if (k > 0.3) {
        p.torus(0.035, 0.009, { at: [x, y + 0.23, 0.12], ...PALE_GOLD, seg: 10, tubeSeg: 4 });
        tile(p, 0.05, 0.1, 0.016, { at: [x, y + 0.14, 0.12], color: [PAL.crimson, PAL.teal, 0xe8a03a][(i + r) % 3], mat: "gloss" });
      }
      if (k < 0.5) tile(p, 0.2, 0.15, 0.012, { at: [x + 0.03, y + 0.1, 0.02], rot: [0, 0, 0.25], color: 0xf6eeda });
    }
  });
  p.box(w + 0.16, 0.14, 0.44, { at: [0, 2.12, 0], color: 0x4e2814, mat: "gloss", bevel: 0.04 });
  p.box(w + 0.18, 0.03, 0.46, { at: [0, 2.06, 0], ...GOLD, bevel: 0.01 });
  p.cyl(0.27, 0.27, 0.12, { at: [0, 2.34, 0.05], rot: FLAT, ...GOLD, seg: 28 });
  p.cyl(0.225, 0.225, 0.02, { at: [0, 2.34, 0.115], rot: FLAT, color: 0xfff4da, mat: "glow", boost: 0.85, seg: 28 });
  tile(p, 0.02, 0.17, 0.01, { at: [0.03, 2.4, 0.13], rot: [0, 0, -0.5], color: 0x1c1018 });
  tile(p, 0.026, 0.12, 0.01, { at: [-0.05, 2.36, 0.13], rot: [0, 0, 1.2], color: 0x1c1018 });
  strip(p, w - 0.2, 0.02, 0.02, [0, 2.02, 0.17], 0xffcf8a);
  p.halo({ at: [0, 1.5, 0.5], color: 0xffc880, size: 3.2, alpha: 0.18 });
}, { solid: [3.8, 0.6] });

/** Glass wine tower with lit racks and a wine angel riding her cable. */
defineProp("hotelWineTower", (p, { h = 3.7 }) => {
  const black = { color: 0x17121e, mat: "lacquer", bevel: 0.05 }; const tall = h - 0.5;
  const tones = [0x5a1424, 0x2a4a2c, 0x7a5a1c, 0x3a1430, 0x8a2436];
  p.block(2.1, 0.34, 2.1, black);
  p.box(2.14, 0.05, 2.14, { at: [0, 0.35, 0], ...GOLD, bevel: 0.015 });
  p.grounding = 0;
  tile(p, 0.34, tall, 0.34, { at: [0, 0.36 + tall / 2, 0], color: 0x8a2a5a, grad: 0xffa24a, mat: "glow", boost: 0.7 });
  for (let l = 0; l < Math.floor((h - 0.7) / 0.46); l += 1) {
    const y = 0.42 + l * 0.46;
    tile(p, 1.34, 0.025, 1.34, { at: [0, y, 0], ...GOLD });
    for (let side = 0; side < 4; side += 1) p.group({ rot: [0, side * Math.PI / 2, 0] }, () => {
      for (let i = 0; i < 14; i += 1) {
        const r = i % 2; const x = -0.5 + Math.floor(i / 2) * 0.165 + r * 0.04; const by = y + 0.09 + r * 0.17;
        p.cyl(0.052, 0.052, 0.3, { at: [x, by, 0.42], rot: FLAT, color: tones[(i * 3 + l + side) % 5], mat: "gloss", seg: 7 });
        p.cyl(0.02, 0.026, 0.13, { at: [x, by, 0.63], rot: FLAT, color: r ? PAL.goldLight : 0xb3263e, seg: 5 });
      }
    });
  }
  for (let side = 0; side < 4; side += 1) p.group({ rot: [0, side * Math.PI / 2, 0] }, () => {
    tile(p, 1.78, tall, 0.02, { at: [0, 0.36 + tall / 2, 0.92], color: 0x6a3428, mat: "glass" });
    for (const y of [1.2, 2.2]) tile(p, 1.84, 0.03, 0.03, { at: [0, y, 0.93], color: PAL.chrome, mat: "metal" });
    p.block(0.07, tall, 0.07, { at: [0.92, 0.36, 0.92], color: PAL.chrome, mat: "metal", bevel: 0.015, seg: 1 });
  });
  p.box(2.06, 0.16, 2.06, { at: [0, h - 0.08, 0], ...black });
  strip(p, 2.1, 0.03, 2.1, [0, h - 0.17, 0], 0xffb86a, 1.5);
  p.move({ at: [0.45, 1.75, 0.8] }, (m) => {
    const skin = 0xe8bc94; const suit = 0x14101a;
    m.cyl(0.005, 0.005, 1.6, { at: [0, 0.98, 0], color: PAL.chrome, mat: "metal", seg: 4 });
    m.capsule(0.055, 0.13, { at: [0, 0.03, 0], color: suit, seg: 10 });
    m.sphere(0.06, { at: [0, 0.2, 0], color: skin, seg: 10 });
    m.sphere(0.064, { at: [0, 0.215, -0.012], color: 0x7a2c1c, to: 1.7, seg: 10 });
    m.mirror((s) => {
      m.capsule(0.02, 0.16, { at: [s * 0.03, -0.16, 0.03], rot: [0.4, 0, 0], color: suit, seg: 6 });
      m.capsule(0.017, 0.12, { at: [s * 0.075, 0.08, 0.05], rot: [-0.9, 0, 0], color: skin, seg: 6 });
      m.sphere(0.1, { at: [s * 0.1, 0.09, -0.06], rot: [0, 0, s * -0.6], scale: [0.5, 1.2, 0.15], color: 0xffffff, seg: 8 });
    });
    m.cyl(0.025, 0.025, 0.12, { at: [0, 0.05, 0.14], color: 0x5a1424, mat: "gloss", seg: 7 });
  }, (o, t) => { o.position.y = Math.sin(t * 0.45) * 0.95; });
  p.light({ at: [0, 2.9, 1.6], color: 0xffa868, intensity: 6, distance: 6.5, halo: 0 });
}, { solid: [2.1, 2.1] });

/** Restaurant podium with a lit nameplate, menus and a lamp. */
defineProp("hotelHostStand", (p, { name = "RESORT DINING", line = "Seating now", c = 0x6b1d34 }) => {
  p.block(0.9, 1, 0.5, { color: c, mat: "lacquer", bevel: 0.05 });
  p.block(0.98, 0.09, 0.58, GOLD);
  p.box(1, 0.06, 0.62, { at: [0, 1.03, 0], rot: [0.12, 0, 0], color: 0x1c1218, mat: "lacquer", bevel: 0.02 });
  p.box(0.82, 0.62, 0.03, { at: [0, 0.54, 0.26], ...GOLD, bevel: 0.012 });
  p.picture(0.76, 0.56, {
    key: `host-${name}`, at: [0, 0.54, 0.28], res: 320, boost: 1.05,
    draw: (ctx, w, h) => {
      wash(ctx, w, h, [[0, css(c)], [1, "#140a12"]]);
      const parts = name.split(" ");
      parts.forEach((t, i) => words(ctx, t, w / 2, h * (parts.length > 1 ? 0.3 + i * 0.24 : 0.42), h * 0.23, "#ffdf9a", FONT_DISPLAY, w * 0.88));
      ctx.fillStyle = "#e2ac4a"; ctx.fillRect(w * 0.3, h * 0.68, w * 0.4, 2);
      words(ctx, line, w / 2, h * 0.82, h * 0.15, "#fff0d8", FONT_SCRIPT, w * 0.8);
    },
  });
  slab(p, 0.3, 0.02, 0.36, { at: [-0.1, 1.08, 0.02], rot: [0.12, 0.1, 0], color: 0xfaf0dc, mat: "matte" });
  for (let i = 0; i < 3; i += 1) slab(p, 0.2, 0.018, 0.3, { at: [-0.36, 1.08 + i * 0.019, 0], rot: [0.12, i * 0.12, 0], color: c });
  p.tube([[0.36, 1.04, -0.12], [0.36, 1.42, -0.14], [0.26, 1.52, 0.02]], 0.014, GOLD);
  p.cone(0.09, 0.12, { at: [0.24, 1.5, 0.06], rot: [0.4, 0, 0.3], ...GOLD, seg: 14 });
  p.sphere(0.04, { at: [0.235, 1.46, 0.08], color: 0xffe0a0, mat: "glow", boost: 2, seg: 8 });
  p.halo({ at: [0.2, 1.35, 0.2], color: 0xffcf8a, size: 1.6, alpha: 0.3 });
}, { solid: [1, 0.7] });

/** Round table laid for dinner, chairs included. */
defineProp("hotelDiningTable", (p, { c = PAL.wine, seats = 2 }) => {
  const cloth = { color: LINEN, mat: "fabric" };
  p.cyl(0.5, 0.58, 0.68, { at: [0, 0.36, 0], ...cloth, seg: 28 });
  p.radial(14, 0.545, () => p.capsule(0.03, 0.52, { at: [0, 0.34, 0], rot: [-0.1, 0, 0], ...cloth, seg: 5 }));
  p.cyl(0.52, 0.52, 0.03, { at: [0, 0.71, 0], ...cloth, seg: 32 });
  p.cyl(0.36, 0.36, 0.005, { at: [0, 0.729, 0], color: c, seg: 28 });
  candle(p, 0, 0.73, 0, 0.12, 0.04);
  p.radial(5, 0.09, () => p.sphere(0.04, { color: 0xe8406a, seg: 7 }), { y: 0.75 });
  p.radial(seats, 0.33, () => {
    p.cyl(0.12, 0.1, 0.012, { at: [0, 0.738, 0], color: 0xffffff, mat: "gloss", seg: 18 });
    p.cyl(0.07, 0.07, 0.006, { at: [0, 0.747, 0], ...GOLD, seg: 14 });
    p.cone(0.04, 0.09, { at: [0, 0.79, 0], color: LINEN, seg: 6 });
    glass(p, 0.17, 0.725, -0.06, 0x7a1428, 0.9);
  }, { start: Math.PI / 2 });
  p.radial(seats, 0.82, () => chair(p, 0, 0, 0, c), { start: Math.PI / 2 });
  p.halo({ at: [0, 0.95, 0], color: 0xffb060, size: 1.6, alpha: 0.28, flicker: 0.08 });
}, { solid: [1.8, 1.2] });

/** Dry-ageing cabinet: ribs on hooks in front of a glowing salt wall. */
defineProp("hotelAgeingCabinet", (p, { w = 2.6 }) => {
  const black = { color: 0x1a1216, mat: "lacquer", bevel: 0.04 }; const steel = { color: PAL.chrome, mat: "metal" };
  p.block(w, 0.5, 0.74, black);
  p.box(w + 0.04, 0.04, 0.78, { at: [0, 0.5, 0], color: 0xc87a4a, mat: "metal", bevel: 0.012 });
  p.grounding = 0;
  tile(p, w, 1.6, 0.08, { at: [0, 1.3, -0.32], color: 0x2a1418, mat: "matte" });
  const salt = [0xf08a6a, 0xe87058, 0xf6a284, 0xd85e4c]; const n = Math.round(w * 2.4);
  for (let r = 0; r < 6; r += 1) across(n, w, (x, i) => tile(p, w / n - 0.02, 0.24, 0.05, { at: [x, 0.64 + r * 0.26, -0.27], color: salt[(i * 3 + r * 5) % 4], mat: "glow", boost: 0.6 }));
  p.cyl(0.02, 0.02, w - 0.1, { at: [0, 1.98, 0], rot: ACROSS, ...steel, seg: 7 });
  across(6, w - 0.1, (x, i) => p.group({ at: [x, 1.62, 0], rot: [0, 0.4 + i, 0] }, () => {
    p.cyl(0.008, 0.008, 0.2, { at: [0, 0.28, 0], ...steel, seg: 4 });
    p.sphere(0.17, { scale: [0.95, 1.35, 0.6], color: 0x8a2420, seg: 12 });
    p.sphere(0.165, { at: [-0.04, 0.01, 0], scale: [0.85, 1.38, 0.62], color: 0xf0dcc0, seg: 10 });
    for (let k = 0; k < 3; k += 1) p.capsule(0.016, 0.16, { at: [0.12, 0.1 - k * 0.1, 0], rot: [0, 0, 1.1], color: 0xf4e8d4, seg: 5 });
  }));
  across(5, w - 0.1, (x) => p.box(0.34, 0.08, 0.26, { at: [x, 0.58, 0.08], color: 0x9c2c28, bevel: 0.03 }));
  tile(p, w - 0.04, 1.5, 0.02, { at: [0, 1.28, 0.33], color: 0x5a2820, mat: "glass" });
  for (let i = 0; i <= 3; i += 1) p.block(0.06, 1.6, 0.07, { at: [-w / 2 + 0.03 + (i / 3) * (w - 0.06), 0.5, 0.33], color: 0x2a1a1c, mat: "metal", bevel: 0.012, seg: 1 });
  p.box(w + 0.06, 0.16, 0.8, { at: [0, 2.16, 0], ...black });
  strip(p, w, 0.02, 0.02, [0, 2.06, 0.36], 0xff9a6a);
  p.light({ at: [0, 1.6, 1.2], color: 0xff8a62, intensity: 4, distance: 5, halo: 0 });
}, { solid: [2.6, 0.8] });

/** Brass-framed standing sign; `rows` of [place, floor]. */
defineProp("hotelDirectory", (p, { title = "DIRECTORY", rows = [] }) => {
  p.cyl(0.26, 0.3, 0.05, { at: [0, 0.025, 0], color: PAL.goldDeep, mat: "metal", seg: 24 });
  p.post(0.03, 0.75, { ...GOLD, seg: 10 });
  p.group({ at: [0, 1.2, 0.02], rot: [-0.14, 0, 0] }, () => {
    p.box(0.92, 1.08, 0.07, { ...GOLD, bevel: 0.03 });
    p.picture(0.8, 0.96, {
      key: `dir-${title}-${JSON.stringify(rows)}`, at: [0, 0, 0.042], res: 384, boost: 1,
      draw: (ctx, w, h) => {
        ctx.fillStyle = "#141b30"; ctx.fillRect(0, 0, w, h);
        words(ctx, title, w / 2, h * 0.1, h * 0.085, "#ffd98a", FONT_DISPLAY, w * 0.86);
        ctx.fillStyle = "#e2ac4a"; ctx.fillRect(w * 0.1, h * 0.17, w * 0.8, 2);
        const step = 0.76 / rows.length;
        ctx.font = `600 ${h * Math.min(0.066, step * 0.62)}px ${FONT_UI}`;
        rows.forEach(([place, floor], i) => {
          const y = h * (0.22 + (i + 0.5) * step);
          ctx.textAlign = "left"; ctx.fillStyle = "#f6ecd8"; ctx.fillText(place, w * 0.09, y, w * 0.6);
          ctx.textAlign = "right"; ctx.fillStyle = "#8fe8e0"; ctx.fillText(floor, w * 0.91, y, w * 0.24);
        });
      },
    });
    p.extrude([[-0.2, 0], [0.2, 0], [0, 0.16]], 0.07, { at: [0, 0.54, 0], ...PALE_GOLD, bevel: 0.01 });
  });
  p.halo({ at: [0, 1.25, 0.4], color: 0xffe0a0, size: 1.7, alpha: 0.18 });
}, { solid: [0.8, 0.5] });

// ─── Guest floor ───────────────────────────────────────────────────────────

/** Numbered guest-room door on a wall. `hero` is the player's own suite; `tag` is "dnd" or "clean". */
defineProp("hotelRoomDoor", (p, { n = "24-100", hero = false, tag = null, c = 0x5a3018 }) => {
  p.grounding = 0.16;
  const W = hero ? 1.24 : 1.06; const H = 2.24; const jamb = hero ? 0.2 : 0.13;
  const frame = hero ? GILT : { color: 0xd0bb94, mat: "gloss" };
  p.mirror((s) => {
    p.block(jamb, H + 0.06, 0.2, { at: [s * (W / 2 + jamb / 2), 0, 0.08], ...frame, bevel: 0.03 });
    if (hero) strip(p, 0.03, H - 0.1, 0.03, [s * (W / 2 + 0.02), H / 2, 0.17], 0xffd48a);
  });
  p.box(W + jamb * 2 + 0.1, 0.18, 0.26, { at: [0, H + 0.13, 0.1], ...frame, bevel: 0.04 });
  if (hero) {
    p.extrude([[-0.5, 0], [0.5, 0], [0, 0.3]], 0.16, { at: [0, H + 0.22, 0.1], ...PALE_GOLD, bevel: 0.02 });
    p.sphere(0.08, { at: [0, H + 0.32, 0.2], scale: [1, 1, 0.5], color: 0x7df6ec, mat: "glow", boost: 1.3, seg: 12 });
  }
  p.block(W, H, 0.08, { at: [0, 0.01, 0.05], color: c, mat: "gloss", bevel: 0.012, seg: 1 });
  for (const [y, h] of [[0.52, 0.72], [1.38, 0.78]]) {
    slab(p, W - 0.3, h, 0.03, { at: [0, y, 0.09], color: PAL.goldDeep, mat: "metal", bevel: 0.01 });
    slab(p, W - 0.35, h - 0.05, 0.03, { at: [0, y, 0.098], color: c, grad: 0x8a5230, mat: "gloss", bevel: 0.012 });
  }
  slab(p, W - 0.08, 0.14, 0.02, { at: [0, 0.1, 0.1], ...GOLD });
  p.picture(0.52, 0.18, {
    key: `room-${n}`, at: [0, 1.93, 0.108], res: 160, boost: 1.05,
    draw: (ctx, w, h) => {
      ctx.fillStyle = "#e6b75a"; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#1c1220"; ctx.fillRect(4, 4, w - 8, h - 8);
      words(ctx, n, w / 2, h * 0.54, h * 0.62, "#ffe2a0", FONT_DISPLAY, w * 0.88);
    },
  });
  // Card lock, handle and whatever hangs from it.
  const hx = W / 2 - 0.13;
  slab(p, 0.09, 0.26, 0.03, { at: [hx, 1.02, 0.105], color: 0x1a141e, mat: "gloss" });
  p.sphere(0.016, { at: [hx, 1.1, 0.125], color: 0x6af09a, mat: "glow", boost: 1.8, seg: 6 });
  p.cyl(0.016, 0.016, 0.17, { at: [hx - 0.05, 0.96, 0.15], rot: ACROSS, ...PALE_GOLD, seg: 7 });
  if (tag) {
    const color = tag === "dnd" ? 0xd8303c : 0x3f9a58;
    p.torus(0.035, 0.008, { at: [hx - 0.09, 0.95, 0.16], color, seg: 10, tubeSeg: 4 });
    slab(p, 0.12, 0.27, 0.012, { at: [hx - 0.09, 0.78, 0.165], rot: [0, 0, 0.06], color });
    tile(p, 0.08, 0.03, 0.014, { at: [hx - 0.09, 0.78, 0.168], rot: [0, 0, 0.06], color: LINEN });
  }
  tile(p, W + 0.1, 0.02, 0.55, { at: [0, 0.012, 0.5], color: hero ? 0x7a1c2c : 0x14181f, mat: "fabric" });
  const lx = W / 2 + jamb + 0.22;
  slab(p, 0.1, 0.26, 0.04, { at: [lx, 1.78, 0.03], ...GOLD });
  p.cyl(0.07, 0.1, 0.18, { at: [lx, 1.88, 0.14], color: 0xffd9a0, mat: "glow", boost: 1.35, seg: 14 });
  p.halo({ at: [lx, 1.85, 0.25], color: 0xffc27a, size: 1.7, alpha: 0.3 });
  if (hero) p.light({ at: [0, 2.7, 1.3], color: 0xffd49a, intensity: 8, distance: 6, halo: 0 });
});

const blob = (ctx, x, y, rx, ry, color, turn = 0) => { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, turn, 0, 7); ctx.fill(); };

const PAINTINGS = {
  palms(ctx, w, h) {
    wash(ctx, w, h, [[0, "#24305e"], [0.5, "#d8607a"], [0.75, "#ffb45e"], [1, "#ffb45e"]]);
    blob(ctx, w * 0.62, h * 0.6, h * 0.13, h * 0.13, "#ffe6a8");
    ctx.fillStyle = "#2a1a44"; ctx.fillRect(0, h * 0.76, w, h);
    ctx.strokeStyle = "#1c1030"; ctx.lineCap = "round"; ctx.lineWidth = w * 0.016;
    for (const [x, t] of [[0.2, 0.2], [0.36, 0.34], [0.86, 0.26]]) {
      const cx = w * (x + 0.02); const cy = h * t;
      ctx.beginPath(); ctx.moveTo(w * x, h); ctx.quadraticCurveTo(w * (x + 0.05), h * 0.6, cx, cy); ctx.stroke();
      for (let i = 0; i < 8; i += 1) {
        const c = Math.cos((i / 8) * TAU); const s = Math.sin((i / 8) * TAU);
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.quadraticCurveTo(cx + c * w * 0.08, cy + (s * 0.1 - 0.07) * h, cx + c * w * 0.14, cy + (s * 0.12 + 0.07) * h); ctx.stroke();
      }
    }
  },
  koi(ctx, w, h) {
    ctx.fillStyle = "#0f4a58"; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(160,240,236,0.35)"; ctx.lineWidth = 2;
    for (let i = 1; i < 7; i += 1) { ctx.beginPath(); ctx.arc(w * 0.3, h * 0.35, i * h * 0.12, 0, 7); ctx.stroke(); }
    for (const [x, y, turn, body, spot] of [[0.34, 0.4, 0.6, "#f2622e", "#fff4e6"], [0.62, 0.62, -0.7, "#fff4e6", "#e8412a"], [0.72, 0.26, 2.4, "#f4b03a", "#fff4e6"]]) {
      ctx.save(); ctx.translate(w * x, h * y); ctx.rotate(turn);
      blob(ctx, 0, 0, h * 0.2, h * 0.075, body);
      ctx.beginPath(); ctx.moveTo(-h * 0.17, 0); ctx.lineTo(-h * 0.32, -h * 0.1); ctx.lineTo(-h * 0.27, 0); ctx.lineTo(-h * 0.32, h * 0.1); ctx.fill();
      blob(ctx, h * 0.04, 0, h * 0.07, h * 0.055, spot);
      ctx.restore();
    }
  },
  wave(ctx, w, h) {
    ctx.fillStyle = "#f2e2c0"; ctx.fillRect(0, 0, w, h);
    blob(ctx, w * 0.74, h * 0.3, h * 0.16, h * 0.16, "#e8644a");
    ["#7fc8c4", "#3f98a8", "#1f6a8a", "#143f64"].forEach((color, i) => {
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, h);
      for (let u = 0; u <= 1; u += 0.025) ctx.lineTo(u * w, h * (0.42 + i * 0.15 + Math.sin(u * 9 + i * 1.9) * 0.07 - Math.max(0, Math.sin(u * 4.4 + i)) * 0.1));
      ctx.lineTo(w, h); ctx.fill(); ctx.strokeStyle = "#fff8ea"; ctx.lineWidth = 3; ctx.stroke();
    });
  },
  temple(ctx, w, h) {
    wash(ctx, w, h, [[0, "#1a4a58"], [1, "#e8a860"]]);
    for (const [x, s, color] of [[0.2, 0.6, "#8a4a3a"], [0.8, 0.6, "#8a4a3a"], [0.5, 1, "#d8983a"]]) {
      ctx.fillStyle = color;
      for (let i = 0; i < 6; i += 1) {
        const half = w * 0.24 * s * (1 - i / 6.5); const y = h * (0.92 - i * 0.12 * s); const mid = y - h * 0.1;
        ctx.beginPath(); ctx.moveTo(w * x - half, y); ctx.quadraticCurveTo(w * x, mid, w * x, y - h * 0.16); ctx.quadraticCurveTo(w * x, mid, w * x + half, y); ctx.fill();
      }
    }
    ctx.fillStyle = "#2a1c30"; ctx.fillRect(0, h * 0.92, w, h * 0.1);
  },
};

/** Framed picture with its own brass light, hung at 1.6. */
defineProp("hotelArt", (p, { art = "palms", w = 1.2, h = 0.8, y = 1.62 }) => {
  p.grounding = 0; const top = y + h / 2;
  p.box(w + 0.16, h + 0.16, 0.07, { at: [0, y, 0.04], color: PAL.goldDeep, grad: PAL.gold, mat: "metal", bevel: 0.03 });
  tile(p, w + 0.02, h + 0.02, 0.03, { at: [0, y, 0.07], color: LINEN });
  p.picture(w - 0.1, h - 0.1, { key: `paint-${art}`, at: [0, y, 0.09], res: 256, boost: 0.85, draw: PAINTINGS[art] });
  p.tube([[0, top + 0.08, 0.03], [0, top + 0.2, 0.12], [0, top + 0.18, 0.24]], 0.012, { ...GOLD, seg: 5 });
  p.cyl(0.03, 0.03, w * 0.5, { at: [0, top + 0.17, 0.25], rot: ACROSS, ...PALE_GOLD, seg: 8 });
  p.halo({ at: [0, y + 0.3, 0.3], color: 0xffd8a0, size: 1.6, alpha: 0.16 });
});

/** Console table with a round mirror, lamps and flowers; its back is on the wall. */
defineProp("hotelConsole", (p, { c = 0x2c1a18, mirror = true }) => {
  p.box(1.5, 0.07, 0.4, { at: [0, 0.82, 0.2], color: CREAM, mat: "gloss", bevel: 0.02 });
  p.box(1.4, 0.14, 0.34, { at: [0, 0.71, 0.2], color: c, mat: "gloss", bevel: 0.02 });
  p.mirror((s) => {
    p.tube([[s * 0.64, 0.66, 0.3], [s * 0.72, 0.42, 0.34], [s * 0.6, 0.16, 0.28], [s * 0.68, 0.02, 0.34]], 0.025, { ...GOLD, seg: 7 });
    knob(p, s * 0.3, 0.71, 0.38);
    lamp(p, s * 0.55, 0.855, 0.18, { h: 0.52, r: 0.14 });
  });
  p.box(1.2, 0.04, 0.28, { at: [0, 0.2, 0.2], ...GOLD, bevel: 0.012 });
  if (mirror) {
    p.torus(0.4, 0.045, { at: [0, 1.62, 0.04], ...GOLD, seg: 36 });
    p.cyl(0.39, 0.39, 0.02, { at: [0, 1.62, 0.03], rot: FLAT, color: 0xb4c4d0, mat: "metal", seg: 32 });
  }
  orchidPot(p, 0, 0.855, 0.2, { h: 0.42, pot: PAL.lagoon });
}, { solid: [1.5, 0.5] });

/** Upright snack or drinks machine. */
defineProp("hotelVending", (p, { c = 0xb3263e, title = "SNACKS" }) => {
  p.block(1.05, 1.95, 0.76, { color: c, grad: 0x2a1220, mat: "gloss", bevel: 0.06 });
  p.grounding = 0;
  tile(p, 0.7, 1.16, 0.03, { at: [-0.11, 1, 0.38], color: 0xfff0d8, mat: "glow", boost: 0.55 });
  const tones = [0xe8522a, 0xf2c43a, 0x3f9a58, 0x2f7fc0, 0xd8407c, 0x7a4ce0];
  for (let r = 0; r < 5; r += 1) {
    const y = 0.46 + r * 0.225;
    tile(p, 0.68, 0.02, 0.08, { at: [-0.11, y, 0.42], color: PAL.steel, mat: "metal" });
    for (let i = 0; i < 5; i += 1) {
      const opts = { at: [-0.38 + i * 0.135, y + 0.09, 0.42], color: tones[(i + r * 2) % 6], mat: "gloss" };
      if (r % 2) p.cyl(0.042, 0.042, 0.15, { ...opts, seg: 9 }); else slab(p, 0.1, 0.15, 0.05, opts);
    }
  }
  tile(p, 0.72, 1.18, 0.02, { at: [-0.11, 1, 0.47], color: 0xe8f8ff, mat: "glass" });
  p.box(0.7, 0.2, 0.06, { at: [-0.11, 0.27, 0.38], color: 0x120c14, mat: "gloss", bevel: 0.02 });
  p.picture(0.94, 0.24, {
    key: `vend-${title}-${c}`, at: [0, 1.75, 0.386], res: 192, boost: 1.25,
    draw: (ctx, w, h) => { ctx.fillStyle = css(c); ctx.fillRect(0, 0, w, h); words(ctx, title, w / 2, h * 0.54, h * 0.72, "#fff4d8", FONT_DISPLAY, w * 0.86); },
  });
  slab(p, 0.2, 0.62, 0.03, { at: [0.39, 1.2, 0.385], color: 0x1c141c, mat: "gloss" });
  strip(p, 0.14, 0.09, 0.01, [0.39, 1.41, 0.404], 0x7af0c0, 1.2);
  for (let i = 0; i < 9; i += 1) p.sphere(0.018, { at: [0.345 + (i % 3) * 0.045, 1.26 - Math.floor(i / 3) * 0.055, 0.402], color: LINEN, seg: 6 });
  p.halo({ at: [0, 1.1, 0.7], color: c, size: 2.6, alpha: 0.2 });
}, { solid: [1.1, 0.8] });

/** The ice machine, humming, with a bucket filling up. */
defineProp("hotelIceMachine", (p) => {
  p.block(1.05, 1.9, 0.76, { color: 0x9fb2be, grad: 0xc8d4da, mat: "brushed", bevel: 0.05 });
  p.grounding = 0;
  p.box(0.74, 0.56, 0.24, { at: [0, 0.86, 0.3], color: 0x15242e, bevel: 0.03 });
  strip(p, 0.66, 0.02, 0.02, [0, 1.1, 0.42], 0xa8ecff, 1.8);
  p.lathe([[0.1, 0], [0.16, 0.2], [0.18, 0.24]], { at: [0, 1, 0.36], color: PAL.chrome, mat: "metal", seg: 14 });
  p.lathe([[0.001, 0], [0.13, 0], [0.17, 0.24], [0.15, 0.24], [0.001, 0.18]], { at: [0, 0.6, 0.42], ...GOLD, seg: 18 });
  for (let i = 0; i < 16; i += 1) {
    const r = Math.sqrt(i / 16) * 0.13;
    slab(p, 0.06, 0.06, 0.06, { at: [Math.cos(i * 2.4) * r, 0.87 - r * 0.25, 0.42 + Math.sin(i * 2.4) * r], rot: [i, i * 2, i * 3], color: 0xdff6ff, mat: "gloss", bevel: 0.012 });
  }
  p.box(0.86, 0.1, 0.24, { at: [0, 0.54, 0.4], color: PAL.steel, mat: "metal", bevel: 0.02 });
  p.picture(0.84, 0.34, {
    key: "ice-head", at: [0, 1.58, 0.386], res: 192, boost: 1.25,
    draw: (ctx, w, h) => {
      wash(ctx, w, h, [[0, "#04263f"], [1, "#0d5a86"]]);
      words(ctx, "ICE", w / 2, h * 0.54, h * 0.76, "#f4fdff");
      ctx.strokeStyle = "#dff6ff"; ctx.lineWidth = 3;
      for (const x of [0.16, 0.84]) for (let i = 0; i < 3; i += 1) {
        const c = Math.cos((i * Math.PI) / 3) * h * 0.26; const s = Math.sin((i * Math.PI) / 3) * h * 0.26;
        ctx.beginPath(); ctx.moveTo(w * x - c, h / 2 - s); ctx.lineTo(w * x + c, h / 2 + s); ctx.stroke();
      }
    },
  });
  p.light({ at: [0, 1.5, 1], color: 0x8fdcff, intensity: 5, distance: 4.5, halo: 0 });
  // The glow sits on the ice, clear of the name above it.
  p.halo({ at: [0, 0.8, 0.7], color: 0x8fdcff, size: 1.6, alpha: 0.18 });
}, { solid: [1.1, 0.8] });

/** Housekeeping cart: linen, bottles, a laundry sack and a feather duster. */
defineProp("hotelHousekeeping", (p) => {
  const sage = 0x9fc4bc;
  p.mirror((s) => {
    for (const z of [-0.24, 0.24]) {
      p.torus(0.06, 0.028, { at: [s * 0.55, 0.08, z], color: 0x17121a, seg: 12 });
      p.post(0.02, 1, { at: [s * 0.62, 0.1, z], color: PAL.goldDeep, mat: "metal", seg: 7 });
    }
  });
  for (const y of [0.18, 0.56, 1]) p.box(1.3, 0.05, 0.58, { at: [0, y, 0], color: 0x5a3420, mat: "gloss", bevel: 0.015 });
  folded(p, -0.36, 0.21, 0, 0.46, 0.38, 4, [LINEN, 0xe8dcc6]);
  folded(p, 0.22, 0.21, 0, 0.5, 0.38, 5, [sage, LINEN]);
  folded(p, -0.34, 0.59, 0, 0.5, 0.38, 5, [LINEN, sage]);
  folded(p, 0.24, 0.59, 0, 0.44, 0.38, 4, [LINEN, 0xf0d8c0]);
  folded(p, -0.32, 1.025, -0.16, 0.4, 0.2, 2, [LINEN]);
  for (let i = 0; i < 10; i += 1) {
    const x = -0.5 + (i % 5) * 0.11; const z = 0.08 + Math.floor(i / 5) * 0.12;
    p.cyl(0.03, 0.034, 0.14, { at: [x, 1.095, z], color: [0x2fb6b4, 0xf2c46a, 0xf6eef6][i % 3], mat: "gloss", seg: 9 });
    p.cyl(0.014, 0.014, 0.04, { at: [x, 1.185, z], ...GOLD, seg: 6 });
  }
  p.box(0.3, 0.16, 0.24, { at: [0.24, 1.1, 0.1], color: 0xd8b888, bevel: 0.03 });
  p.lathe([[0.001, 0.1], [0.24, 0.12], [0.3, 0.4], [0.27, 0.86], [0.3, 0.94], [0.2, 0.92], [0.001, 0.84]], { at: [0.95, 0, 0], color: 0xe4d8c0, mat: "fabric", seg: 18 });
  p.group({ at: [0.95, 0.94, 0] }, () => p.radial(5, 0.1, (i) => p.blobby(0.13, { color: i % 2 ? LINEN : sage, mat: "fabric" })));
  p.cyl(0.014, 0.014, 1.3, { at: [-0.74, 0.72, 0.1], rot: [0, 0, 0.08], color: PAL.bamboo, seg: 6 });
  for (let i = 0; i < 9; i += 1) p.sphere(0.055, { at: [-0.8 + Math.cos(i * 0.7) * 0.04, 1.42 + (i % 3) * 0.05, 0.1 + Math.sin(i * 0.7) * 0.04], color: 0xf28ab0, mat: "fabric", seg: 6 });
}, { solid: [1.9, 0.7] });

const TERRY = { color: 0xeae4da, mat: "fabric" };
const shades = (p, y, z, w = 0.07) => { p.mirror((s) => p.sphere(w * 0.62, { at: [s * w * 0.72, y, z], scale: [1, 0.8, 0.4], color: 0x15121a, mat: "gloss", seg: 9 })); p.box(w * 0.9, 0.012, 0.012, { at: [0, y + 0.01, z], color: 0x15121a, bevel: 0 }); };
/** Folded towels with ambitions. They face +Z. */
const TOWELS = {
  elephant(p) { p.mirror((s) => { towelRoll(p, s * 0.13, 0.09, 0, 0xeae4da, { r: 0.09, len: 0.5 }); p.sphere(0.17, { at: [s * 0.2, 0.42, 0.1], rot: [0, s * 0.5, 0], scale: [1, 1.15, 0.22], ...TERRY, seg: 12 }); }); p.box(0.36, 0.2, 0.46, { at: [0, 0.22, -0.02], ...TERRY, bevel: 0.09 }); p.sphere(0.15, { at: [0, 0.4, 0.14], ...TERRY, seg: 12 }); p.tube([[0, 0.38, 0.24], [0, 0.24, 0.34], [0, 0.12, 0.38], [0, 0.12, 0.5]], 0.05, { ...TERRY, seg: 8 }); p.mirror((s) => p.sphere(0.018, { at: [s * 0.06, 0.45, 0.275], color: 0x15121a, seg: 6 })); },
  swan(p) { p.sphere(0.22, { at: [0, 0.16, -0.04], scale: [0.9, 0.7, 1.3], ...TERRY, seg: 14 }); p.mirror((s) => p.sphere(0.2, { at: [s * 0.16, 0.24, -0.1], rot: [0.5, 0, s * -0.3], scale: [0.3, 0.7, 1.2], ...TERRY, seg: 10 })); p.tube([[0, 0.2, 0.16], [0, 0.42, 0.26], [0, 0.6, 0.18], [0, 0.62, 0.32]], 0.05, { ...TERRY, seg: 8 }); p.cone(0.03, 0.09, { at: [0, 0.61, 0.39], rot: FLAT, color: 0xe88a3a, seg: 7 }); },
  rabbit(p) { p.sphere(0.17, { at: [0, 0.17, 0], scale: [1, 1, 1.1], ...TERRY, seg: 12 }); p.sphere(0.12, { at: [0, 0.38, 0.06], ...TERRY, seg: 12 }); p.mirror((s) => { p.capsule(0.035, 0.22, { at: [s * 0.06, 0.6, 0.02], rot: [-0.15, 0, s * -0.16], ...TERRY, seg: 8 }); p.sphere(0.06, { at: [s * 0.1, 0.05, 0.16], scale: [0.8, 0.7, 1.4], ...TERRY, seg: 8 }); }); shades(p, 0.4, 0.17); },
  cobra(p) { p.torus(0.2, 0.075, { at: [0, 0.08, -0.02], rot: FLAT, ...TERRY, seg: 20 }); p.torus(0.12, 0.07, { at: [0, 0.2, 0], rot: FLAT, ...TERRY, seg: 16 }); p.tube([[0, 0.24, -0.08], [0, 0.42, -0.06], [0, 0.6, 0.06]], 0.065, { ...TERRY, seg: 8 }); p.sphere(0.15, { at: [0, 0.58, 0.02], scale: [1, 1.05, 0.4], ...TERRY, seg: 12 }); p.sphere(0.07, { at: [0, 0.68, 0.1], ...TERRY, seg: 9 }); shades(p, 0.7, 0.16, 0.05); },
  crab(p) { p.sphere(0.24, { at: [0, 0.14, 0], scale: [1.2, 0.5, 0.85], ...TERRY, seg: 14 }); p.mirror((s) => { for (let i = 0; i < 3; i += 1) p.capsule(0.028, 0.16, { at: [s * 0.32, 0.07, (i - 1) * 0.12], rot: [0, 0, s * 1.1], ...TERRY, seg: 7 }); p.sphere(0.1, { at: [s * 0.3, 0.2, 0.26], scale: [0.8, 0.8, 1.2], ...TERRY, seg: 9 }); p.sphere(0.03, { at: [s * 0.07, 0.3, 0.14], color: 0x15121a, mat: "gloss", seg: 7 }); }); },
};
/** One of Hana's towel animals: elephant, swan, rabbit, cobra or crab. */
defineProp("hotelTowelBeast", (p, { kind = "elephant" }) => { p.grounding = 0.2; TOWELS[kind](p); });

/** A lion-faced balloon nobody has hold of. */
defineProp("hotelLostBalloon", (p) => {
  p.grounding = 0;
  p.move({ at: [0, 2.35, 0] }, (m) => balloon(m, 0, 0, 0, 0xf2b83a, { s: 1.25, string: 1.1, lion: true }), (o, t) => { o.position.x = Math.sin(t * 0.33) * 0.3; o.position.y = Math.sin(t * 0.9) * 0.1; o.rotation.y = Math.sin(t * 0.4) * 0.5; o.rotation.z = Math.sin(t * 0.7) * 0.07; });
});

/** A window on the Strip at the hour it is, `w` × `h`, with a cushioned seat under it unless `seat` is false. */
defineProp("hotelNightWindow", (p, { w = 5, h = 2.1, y = 0.8, seat = true }) => {
  p.grounding = 0; const wood = { color: 0x2c1810, mat: "gloss" }; const n = Math.max(2, Math.round(w / 1.3));
  p.sky(w, h, { at: [0, y + h / 2, 0.01], horizon: y + h * 0.3, far: h * 1.9 });
  p.view(w, h, { key: `strip-window-${w}-${h}`, at: [0, y + h / 2, 0.02], res: 1024, boost: 1.35, draw: skyline });
  for (let i = 0; i <= n; i += 1) p.block(0.07, h, 0.12, { at: [-w / 2 + (i / n) * w, y, 0.06], ...wood, bevel: 0.015, seg: 1 });
  for (const [yy, t] of [[y, 0.1], [y + h, 0.12], [y + h * 0.7, 0.05]]) p.box(w + 0.14, t, 0.18, { at: [0, yy, 0.07], ...wood, bevel: 0.02 });
  p.box(w + 0.3, 0.035, 0.22, { at: [0, y + h + 0.08, 0.08], ...GOLD, bevel: 0.01 });
  p.halo({ at: [0, y + h * 0.5, 0.5], color: 0x9a7aff, size: w * 1.1, alpha: 0.16, night: true });
  p.mirror((s) => p.group({ at: [s * (w / 2 + 0.28), 0, 0] }, () => drape(p, 0, 0.6, y + h, 0.16, 0x5a2348, 4)));
  if (!seat) return;
  p.block(w + 0.1, 0.36, 0.7, { at: [0, 0, 0.4], ...wood, bevel: 0.03 }); p.box(w, 0.14, 0.66, { at: [0, 0.43, 0.4], color: 0x6a3a78, mat: "fabric", bevel: 0.06 });
  p.mirror((s) => { pillow(p, s * (w / 2 - 0.3), 0.66, 0.26, 0.42, 0.38, 0xc8843a, { rot: [-0.3, s * -0.4, 0] }); pillow(p, s * (w / 2 - 0.72), 0.62, 0.24, 0.34, 0.3, 0x2f7f8a, { rot: [-0.35, s * -0.2, 0] }); });
  p.light({ at: [0, 1.9, 1.3], color: 0xa088ff, intensity: 6, distance: 6, halo: 0, from: "window" });
});

/** Petals dropped by somebody in a hurry, along Z. */
defineProp("hotelPetalTrail", (p, { l = 8 }) => {
  p.shadow = false;
  p.picture(1.2, l, { key: `petals-${l}`, at: [0, 0.034, 0], rot: [-Math.PI / 2, 0, 0], res: 200, lit: true, transparent: true, draw: (ctx, w, h) => {
    const rand = seeded("hurry"); for (let i = 0; i < l * 11; i += 1) { const y = rand() * h; blob(ctx, w * (0.5 + Math.sin(y / 90) * 0.2 + (rand() - 0.5) * 0.4), y, 7, 4.4, ["#f0a090", "#ffd8cc", "#fff4ee"][i % 3], rand() * 6); }
  } });
});

/** A bucket of ice that did not make it back to the room, and the puddle's yellow chaperone. */
defineProp("hotelIceSpill", (p) => {
  p.disc(0.55, { at: [0, 0.02, 0], scale: [1.3, 0.8, 1], color: 0x9fd0e4, mat: "lacquer", seg: 24 });
  for (let i = 0; i < 16; i += 1) slab(p, 0.09, 0.08, 0.09, { at: [(p.rand() - 0.5) * 1.1, 0.05, (p.rand() - 0.5) * 0.6], rot: [i, i * 2, 0], color: 0xdaf4ff, mat: "gloss", bevel: 0.015 });
  p.cyl(0.16, 0.12, 0.26, { at: [-0.5, 0.14, 0.1], rot: [0, 0.4, 1.45], color: PAL.chrome, mat: "metal", seg: 18, open: true });
  for (const k of [-1, 1]) p.group({ at: [0.62, 0, 0.3], rot: [k * 0.24, 0.3, 0] }, () => p.box(0.34, 0.66, 0.02, { at: [0, 0.32, k * -0.09], color: 0xf2c22e, mat: "gloss", bevel: 0.008 }));
  p.picture(0.26, 0.4, { key: "wet-floor", at: [0.62 + 0.03, 0.36, 0.3 + 0.115], rot: [-0.24, 0.3, 0], res: 128, lit: true, draw: (ctx, w, h) => { ctx.fillStyle = "#f2c22e"; ctx.fillRect(0, 0, w, h); words(ctx, "WET", w / 2, h * 0.3, h * 0.22, "#1a1418", FONT_UI, w * 0.9); words(ctx, "ISH", w / 2, h * 0.56, h * 0.22, "#1a1418", FONT_UI, w * 0.9); } });
}, { solid: [1, 0.7] });

/** Last night's room service, left on the carpet. `lid` hides the evidence. */
defineProp("hotelTray", (p, { lid = false }) => {
  const steel = { color: 0xc4ccd2, mat: "metal" };
  p.box(0.64, 0.03, 0.44, { at: [0, 0.03, 0], ...steel, bevel: 0.012 });
  p.cyl(0.15, 0.12, 0.02, { at: [-0.12, 0.06, 0.03], color: 0xffffff, mat: "gloss", seg: 18 });
  if (lid) {
    p.sphere(0.14, { at: [-0.12, 0.07, 0.03], to: Math.PI / 2, ...steel, seg: 18 });
    knob(p, -0.12, 0.22, 0.03);
  } else {
    p.box(0.13, 0.05, 0.09, { at: [-0.13, 0.09, 0.03], rot: [0, 0.5, 0], color: 0xd8923a, bevel: 0.02 });
    p.sphere(0.03, { at: [-0.06, 0.08, 0.08], color: 0x4a8a3a, seg: 6 });
  }
  p.cyl(0.035, 0.03, 0.12, { at: [0.12, 0.105, -0.1], color: 0xff9a4a, mat: "gloss", seg: 10 });
  p.cyl(0.04, 0.05, 0.16, { at: [0.22, 0.12, -0.04], ...steel, seg: 12 });
  p.cyl(0.018, 0.024, 0.1, { at: [0.2, 0.095, 0.13], color: LINEN, mat: "gloss", seg: 8 });
  p.cyl(0.005, 0.005, 0.13, { at: [0.2, 0.2, 0.13], color: PAL.leaf, seg: 4 });
  p.sphere(0.032, { at: [0.2, 0.28, 0.13], color: 0xd82a48, seg: 8 });
  p.box(0.16, 0.03, 0.1, { at: [0.05, 0.06, 0.14], rot: [0, 0.6, 0], color: LINEN, mat: "fabric", bevel: 0.012 });
});

const RUGS = {
  medallion(ctx, w, h, a, b, g) {
    const r = Math.min(w, h) * 0.34;
    const lozenge = (x, y, s, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.7, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s * 0.7, y); ctx.fill(); };
    const petals = (x, y, n, off, rx, ry, fill, line) => {
      for (let i = 0; i < n; i += 1) {
        ctx.save(); ctx.translate(x, y); ctx.rotate((i / n) * TAU); blob(ctx, 0, -r * off, r * rx, r * ry, fill);
        if (line) { ctx.strokeStyle = line; ctx.lineWidth = r * 0.014; ctx.stroke(); }
        ctx.restore();
      }
    };
    // A fine lozenge field, then three rings of outlined petals.
    const step = r * 0.3;
    for (let y = step, row = 0; y < h; y += step * 0.5, row += 1) for (let x = (row % 2 ? 0.5 : 1) * step; x < w; x += step) lozenge(x, y, r * 0.022, b);
    blob(ctx, w / 2, h / 2, r * 1.06, r * 1.06, a);
    petals(w / 2, h / 2, 24, 0.8, 0.085, 0.2, a, g); petals(w / 2, h / 2, 24, 0.78, 0.04, 0.12, b);
    petals(w / 2, h / 2, 16, 0.5, 0.075, 0.15, b, g); petals(w / 2, h / 2, 8, 0.24, 0.07, 0.13, g);
    blob(ctx, w / 2, h / 2, r * 0.09, r * 0.09, b);
    for (const x of [0.1, 0.9]) for (const y of [0.13, 0.87]) { petals(w * x, h * y, 8, 0.16, 0.035, 0.09, b, g); blob(ctx, w * x, h * y, r * 0.05, r * 0.05, g); }
  },
  runner(ctx, w, h, a, b, g) {
    for (let y = w * 0.5, i = 0; y < h; y += w * 0.62, i += 1) {
      ctx.lineWidth = w * 0.012;
      for (const [s, fill, line] of [[0.3, b, g], [0.2, a, g], [0.09, g, null]]) {
        ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(w / 2, y - w * s); ctx.lineTo(w / 2 + w * s, y); ctx.lineTo(w / 2, y + w * s); ctx.lineTo(w / 2 - w * s, y); ctx.closePath(); ctx.fill();
        if (line) { ctx.strokeStyle = line; ctx.stroke(); }
      }
      for (const s of [-1, 1]) blob(ctx, w / 2 + s * w * 0.29, y + w * 0.31, w * 0.03, w * 0.05, g);
    }
  },
  waves(ctx, w, h, a, b, g) {
    ctx.lineWidth = h * 0.014;
    for (let r = 0; r < 14; r += 1) {
      ctx.strokeStyle = r % 3 ? b : g; ctx.beginPath();
      for (let x = 0; x <= 60; x += 1) ctx.lineTo(w * (0.06 + 0.88 * (x / 60)), h * (0.12 + (r / 13) * 0.76 + Math.sin(x * 0.42 + r * 0.9) * 0.02));
      ctx.stroke();
    }
  },
};

/** Flat woven rug with a bound edge, `w` × `d`. */
defineProp("hotelRug", (p, { w = 4, d = 3, style = "medallion", c = 0x143e46, c2 = 0x2f8f94, trim = 0xd9b060 }) => {
  p.shadow = false;
  p.picture(w, d, {
    key: `rug-${style}-${w}-${d}-${c}-${c2}`, at: [0, 0.018, 0], rot: [-Math.PI / 2, 0, 0], res: Math.min(640, (2048 * w) / d), lit: true, finish: { roughness: 0.96 },
    draw: (ctx, cw, ch) => {
      const e = cw / w; const inset = (m, line, color) => { ctx.strokeStyle = color; ctx.lineWidth = e * line; ctx.strokeRect(e * m, e * m, cw - e * m * 2, ch - e * m * 2); };
      ctx.fillStyle = css(c); ctx.fillRect(0, 0, cw, ch);
      RUGS[style](ctx, cw, ch, css(c), css(c2), css(trim));
      inset(0.12, 0.06, css(trim)); inset(0.22, 0.02, css(trim)); inset(0, 0.08, css(c2));
      const rand = seeded(style);
      for (let i = 0; i < 2600; i += 1) { ctx.fillStyle = i % 2 ? "rgba(255,240,220,0.05)" : "rgba(0,0,0,0.08)"; ctx.fillRect(rand() * cw, rand() * ch, 3, 2); }
    },
  });
});

// ─── The suite ─────────────────────────────────────────────────────────────

/**
 * The Strip from the tower, on clear canvas for `p.view`: by daylight, or (`lit`) only its lamps. Far things
 * let some of the sky through, which is all the haze they need.
 */
const skyline = (lit) => (ctx, w, h) => {
  const rand = seeded("strip-night"); const ground = h * 0.86;
  const glow = (color, blur) => { ctx.shadowColor = color; ctx.shadowBlur = blur; };
  // Whatever stands in front hides the lamps behind it.
  const body = (fill, path) => { ctx.globalCompositeOperation = lit ? "destination-out" : "source-over"; ctx.fillStyle = lit ? "#000" : fill; ctx.beginPath(); path(); ctx.fill(); ctx.globalCompositeOperation = "source-over"; };
  if (!lit) {
    for (const [base, amp, c, k] of [[0.56, 0.09, "rgba(150,136,160,0.55)", 1.3], [0.66, 0.07, "rgba(150,122,120,0.8)", 0.4]]) {
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, ground);
      for (let i = 0; i <= 90; i += 1) ctx.lineTo((i / 90) * w, h * (base + Math.sin(i * 0.4 + k) * amp * 0.36 + Math.sin(i * 0.166 + k * 3) * amp * 0.6 + Math.sin(i * 1.7) * 0.006));
      ctx.lineTo(w, ground); ctx.fill();
    }
    const haze = ctx.createLinearGradient(0, h * 0.6, 0, ground); haze.addColorStop(0, "rgba(176,158,140,0)"); haze.addColorStop(1, "rgba(176,158,140,0.9)"); ctx.fillStyle = haze; ctx.fillRect(0, h * 0.6, w, ground - h * 0.6);
  }

  const warm = ["#ffd890", "#ffb45e", "#fff0c8", "#ff8a6a"]; const cool = ["#8fe4ff", "#b8c8ff", "#fff0c8"]; const gilt = ["#ffcf6a", "#ffb03a", "#ffe6a8"];
  const building = (x, bw, bh, stone, glass, tones, dense, cap) => {
    const s = h * 0.021; const y = ground - bh;
    body(stone, () => ctx.rect(x, y, bw, bh));
    if (!lit) { const side = ctx.createLinearGradient(x, 0, x + bw, 0); side.addColorStop(0, "rgba(255,248,232,0.22)"); side.addColorStop(0.5, "rgba(255,248,232,0)"); side.addColorStop(1, "rgba(24,24,60,0.34)"); ctx.fillStyle = side; ctx.fillRect(x, y, bw, bh); }
    for (let yy = y + s; yy < ground - s; yy += s * 1.45) for (let xx = x + s * 0.7; xx < x + bw - s * 0.6; xx += s * 1.25) {
      const tone = rand() < dense ? tones[Math.floor(rand() * tones.length)] : null;
      if (lit && !tone) continue;
      ctx.fillStyle = lit ? tone : glass; ctx.fillRect(xx, yy, s * 0.62, s * 0.7);
    }
    if (cap && lit) { glow(cap, 12); ctx.fillStyle = cap; ctx.fillRect(x, y - 4, bw, 4); glow(cap, 0); } else if (cap) { ctx.fillStyle = "#e8dcc8"; ctx.fillRect(x, y - 4, bw, 5); }
  };
  for (let i = 0; i < 34; i += 1) building(rand() * w, w * (0.018 + rand() * 0.03), h * (0.14 + rand() * 0.24), ["#b8a08c", "#a8a0a4", "#c4ae92"][i % 3], "rgba(52,66,92,0.62)", i % 3 ? warm : cool, 0.34);
  for (const [x, bw, bh, stone, glass, tones, cap] of [
    [0.055, 0.05, 0.5, "#c8963c", "#8a5e1e", gilt, "#ffd24a"], [0.108, 0.05, 0.56, "#d2a046", "#93661f", gilt, "#ffd24a"], [0.4, 0.045, 0.46, "#6f94b4", "#36587c", cool, "#6ad8ff"],
    [0.565, 0.05, 0.52, "#b87c78", "#5e3444", warm, "#ff5a9a"], [0.86, 0.055, 0.44, "#6ea69c", "#2f5f60", cool, "#5af0c8"], [0.93, 0.04, 0.54, "#a492b4", "#4c4270", warm, "#c08aff"],
  ]) building(x * w, bw * w, bh * h, stone, glass, tones, 0.7, cap);

  // Black pyramid and its beam.
  const px = w * 0.25; const tip = ground - h * 0.36; const half = w * 0.075; const side = (x0, x1) => () => { ctx.moveTo(px + x0 * half, ground); ctx.lineTo(px, tip); ctx.lineTo(px + x1 * half, ground); };
  if (lit) { const beam = ctx.createLinearGradient(0, 0, 0, tip); beam.addColorStop(0, "rgba(220,240,255,0)"); beam.addColorStop(1, "rgba(240,250,255,0.85)"); ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(px - 3, tip); ctx.lineTo(px - 13, 0); ctx.lineTo(px + 13, 0); ctx.lineTo(px + 3, tip); ctx.fill(); }
  body("#24222e", side(-1, 1));
  if (!lit) body("#4a4a5c", side(-1, -0.3));
  else { ctx.strokeStyle = "#ffe8b0"; ctx.lineWidth = 2; ctx.setLineDash([3, 5]); ctx.beginPath(); side(-1, 1)(); ctx.stroke(); ctx.setLineDash([]); }

  // Observation wheel.
  const wx = w * 0.72; const wy = ground - h * 0.3; const wr = h * 0.27; ctx.lineWidth = 3;
  for (let i = 0; i < 20; i += 1) {
    const x = wx + Math.cos((i / 20) * TAU) * wr; const y = wy + Math.sin((i / 20) * TAU) * wr;
    ctx.strokeStyle = lit ? "rgba(255,150,220,0.35)" : "rgba(236,238,244,0.5)"; ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(x, y); ctx.stroke();
    blob(ctx, x, y, 4, 4, !lit ? "#dfe6ee" : i % 2 ? "#ff8ad0" : "#8af0ff");
  }
  if (!lit) { ctx.strokeStyle = "#dfe2ea"; ctx.lineWidth = 6; for (const s of [-0.5, 0.5]) { ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + s * wr, ground); ctx.stroke(); } ctx.lineWidth = 4; }
  ctx.strokeStyle = lit ? "#ff6ac0" : "#f0eef4"; if (lit) glow("#ff6ac0", 14); ctx.beginPath(); ctx.arc(wx, wy, wr, 0, 7); ctx.stroke(); glow("#ff6ac0", 0);

  // Needle tower, lattice tower and a glowing globe.
  ctx.strokeStyle = lit ? "rgba(232,220,248,0.45)" : "#dcd4cc"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(w * 0.5, ground); ctx.lineTo(w * 0.5, h * 0.16); ctx.stroke();
  blob(ctx, w * 0.5, h * 0.24, w * 0.014, h * 0.035, lit ? "#ff5a6a" : "#b8483e"); ctx.fillStyle = lit ? "#fff" : "#e8e2da"; ctx.fillRect(w * 0.499, h * 0.06, 2.5, h * 0.14);
  ctx.strokeStyle = lit ? "#ffc25a" : "#8a6a4a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(w * 0.33, ground);
  ctx.quadraticCurveTo(w * 0.348, h * 0.55, w * 0.35, h * 0.3); ctx.quadraticCurveTo(w * 0.352, h * 0.55, w * 0.37, ground);
  for (const [y, d] of [[0.68, 0.012], [0.54, 0.006]]) { ctx.moveTo(w * (0.35 - d), h * y); ctx.lineTo(w * (0.35 + d), h * y); }
  ctx.stroke();
  const gx = w * 0.64; const gr = h * 0.12; const ball = ctx.createRadialGradient(gx - gr * 0.3, ground - gr * 1.3, 2, gx, ground - gr, gr);
  (lit ? ["#9af4ff", "#4a5ae8", "#8a2ac0"] : ["#b8ecf0", "#4a8ad0", "#5a4aa8"]).forEach((c, i) => ball.addColorStop([0, 0.6, 1][i], c)); blob(ctx, gx, ground - gr * 0.92, gr, gr, ball);

  // The boulevard: red one way, white the other. By day the cars have paint.
  body("#7c7672", () => ctx.rect(0, ground, w, h - ground));
  for (let i = 0; i < 240; i += 1) {
    const away = i % 2; ctx.fillStyle = !lit ? ["#e8e4dc", "#a83a34", "#3a5a80", "#2a2a30", "#c89a3a"][i % 5] : away ? "rgba(255,80,60,0.9)" : "rgba(255,244,214,0.95)";
    ctx.fillRect(rand() * w, ground + h * ((away ? 0.085 : 0.035) + rand() * 0.03), 4 + rand() * 12, lit ? 2.2 : 4);
  }
  for (let i = 0; i < 46; i += 1) { const x = (i / 46) * w + rand() * 10; body(i % 3 ? "#4e7440" : "#3c6238", () => ctx.ellipse(x, ground + 1, h * 0.022, h * 0.022, 0, 0, 7)); if (lit) { ctx.fillStyle = "#ffd890"; ctx.fillRect((i / 46) * w, ground - 3, 2.5, 5); } }
};

/** The nearer blocks: roofs, rooms, signs and palms on clear canvas, by daylight or (`lit`) only their lamps. */
const rooftops = (lit) => (ctx, w, h) => {
  const rand = seeded("rooftops");
  for (let x = -20; x < w;) {
    const bw = w * (0.035 + rand() * 0.05); const bh = h * (0.25 + rand() * 0.55); const y = h - bh; const s = h * 0.035;
    const stone = ["#a08a78", "#b89c80", "#8c8a90"][Math.floor(rand() * 3)];
    ctx.globalCompositeOperation = lit ? "destination-out" : "source-over"; ctx.fillStyle = stone; ctx.fillRect(x, y, bw, bh); ctx.fillRect(x + bw * 0.3, y - h * 0.05, bw * 0.2, h * 0.05); ctx.globalCompositeOperation = "source-over";
    if (!lit) { const side = ctx.createLinearGradient(x, 0, x + bw, 0); side.addColorStop(0, "rgba(255,246,228,0.2)"); side.addColorStop(1, "rgba(24,24,60,0.36)"); ctx.fillStyle = side; ctx.fillRect(x, y, bw, bh); ctx.fillStyle = "rgba(255,248,236,0.55)"; ctx.fillRect(x, y, bw, h * 0.012); }
    for (let yy = y + s; yy < h; yy += s * 1.7) for (let xx = x + s; xx < x + bw - s; xx += s * 1.5) {
      const tone = rand() < 0.42 ? ["#ffcf80", "#ff9a5a", "#8fd8ff", "#ffe8c0"][Math.floor(rand() * 4)] : null;
      if (lit && !tone) continue;
      ctx.fillStyle = lit ? tone : "#3a4660"; ctx.fillRect(xx, yy, s * 0.7, s * 0.8);
    }
    if (rand() > 0.5) { const c = ["#ff4f9a", "#5af0ff", "#ffd24a", "#a07aff"][Math.floor(rand() * 4)]; if (lit) { ctx.shadowColor = c; ctx.shadowBlur = 18; } ctx.strokeStyle = lit ? c : "#e6ddd0"; ctx.lineWidth = 4; ctx.strokeRect(x + bw * 0.15, y + s * 0.6, bw * 0.7, s * 1.6); ctx.shadowBlur = 0; }
    x += bw + w * rand() * 0.03;
  }
};

/**
 * The suite's glass wall, `w` × `h`: the hour's sky, the Strip painted far off, nearer roofs in
 * front of it, traffic, searchlights and a late flight moving between the two.
 */
defineProp("hotelSkyWindow", (p, { w = 16, h = 6.3 }) => {
  p.grounding = 0; p.shadow = false;
  const dark = { color: 0x1a1420, mat: "metal" }; const n = Math.round(w / 2);
  p.sky(w, h, { at: [0, h / 2, -0.82], horizon: h * 0.3, far: 11 });
  p.view(w, h, { key: "strip-far", at: [0, h / 2, -0.8], res: 1536, boost: 1.25, draw: skyline });
  p.view(w, h * 0.34, { key: "strip-near", at: [0, h * 0.17, -0.42], res: 1280, boost: 1.15, draw: rooftops });
  for (const [x, c, speed, lean] of [[-4.6, 0xcfe0ff, 0.21, 0.5], [3.4, 0xffb0e0, 0.16, 0.6], [6.2, 0xcfe0ff, 0.13, 0.4]]) p.move({ at: [x, 0.6, -0.62] }, (m) => m.beam({ rot: [Math.PI, 0, 0], r0: 0.05, r1: 0.5, h: h - 0.8, color: c, alpha: 0.42, night: true }), (o, t) => { o.rotation.z = Math.sin(t * speed + x) * lean; }, 0);
  for (const [y, c, dir] of [[0.5, 0xff5a40, 1], [0.32, 0xfff0d0, -1]]) p.move({ at: [0, y, -0.36] }, (m) => { for (let i = -1; i < Math.ceil(w / 0.8) + 1; i += 1) for (const o of [0, 0.09]) m.sphere(0.026, { at: [-w / 2 + i * 0.8 + ((i * 7) % 3) * 0.14 + o, 0, 0], color: c, mat: "window", boost: 2, seg: 5 }); }, (o, t) => { o.position.x = dir * ((t * 0.7) % 0.8); });
  p.move({ at: [0, h * 0.82, -0.6] }, (m) => { m.capsule(0.022, 0.13, { rot: ACROSS, color: 0xe4e8ee, seg: 6 }); m.halo({ color: 0xffffff, size: 0.7, alpha: 0.9, night: true }); m.halo({ at: [0.3, 0.02, 0], color: 0xff4040, size: 0.5, alpha: 0.9, flicker: 1, night: true }); }, (o, t) => { const k = (t * 0.035) % 1; o.position.set(w * (k - 0.5) * 0.94, -k * h * 0.18, 0); });
  tile(p, w, 0.1, 0.9, { at: [0, 0.05, -0.4], color: 0x14101a });
  tile(p, w, 0.82, 0.02, { at: [0, 0.52, -0.2], color: 0xa8dcf0, mat: "glass" });
  p.cyl(0.03, 0.03, w, { at: [0, 0.95, -0.2], rot: ACROSS, ...GOLD, seg: 8 });
  for (let i = 0; i <= n; i += 1) p.block(0.06, h, 0.12, { at: [-w / 2 + 0.04 + (i / n) * (w - 0.08), 0, 0], ...dark, bevel: 0.012, seg: 1 });
  for (const y of [3.05, h - 0.02]) p.box(w, 0.08, 0.14, { at: [0, y, 0], ...dark, bevel: 0.015 });
  p.box(w, 0.07, 0.16, { at: [0, 0.035, 0.02], color: PAL.goldDeep, mat: "metal", bevel: 0.015 });
  for (const [x, c] of [[-0.34, 0x8a7aff], [0, 0xff7ab8], [0.34, 0x7a9aff]]) p.light({ at: [x * w, 2.6, 1.6], color: c, intensity: 7, distance: 7.5, halo: 0, from: "window" });
}, { solid: [16, 0.6] });

/** Curtain panel, `w` wide, on a brass pole. `glow` washes light up from the hem. */
defineProp("hotelDrapes", (p, { w = 2, h = 3.3, c = LINEN, tie = false, glow = null }) => {
  p.grounding = 0.18;
  p.cyl(0.03, 0.03, w + 0.16, { at: [0, h + 0.05, 0.12], rot: ACROSS, ...GOLD, seg: 8 });
  p.mirror((s) => knob(p, s * (w / 2 + 0.1), h + 0.05, 0.12, 0.055));
  drape(p, 0, w, h, 0.12, c);
  if (tie) p.box(w * 1.04, 0.1, 0.24, { at: [0, h * 0.42, 0.14], ...GOLD, mat: "satin", bevel: 0.04 });
  if (glow) {
    strip(p, w - 0.1, 0.03, 0.03, [0, 0.03, 0.3], glow, 1.5);
    p.halo({ at: [0, 0.5, 0.35], color: glow, size: 2.2, alpha: 0.16 });
  }
});

/** The bed as housekeeping leaves it. */
function madeUp(p, { oat, c, throwC }) {
  // Mattress, duvet, turned-down sheet and a striped throw.
  p.box(2.2, 0.3, 2.62, { at: [0, 0.46, -0.05], color: LINEN, mat: "fabric", bevel: 0.1, seg: 3 });
  p.box(2.34, 0.2, 1.9, { at: [0, 0.57, 0.36], color: oat, mat: "fabric", bevel: 0.09, seg: 3 });
  p.box(2.36, 0.09, 0.34, { at: [0, 0.67, -0.5], color: LINEN, mat: "fabric", bevel: 0.04 });
  p.box(2.4, 0.06, 0.62, { at: [0, 0.665, 0.86], color: throwC, mat: "fabric", bevel: 0.025 });
  for (const z of [0.6, 0.86, 1.12]) tile(p, 2.41, 0.062, 0.035, { at: [0, 0.667, z], color: z === 0.86 ? c : 0xf0d490, mat: "fabric" });
  p.mirror((s) => {
    p.box(0.04, 0.4, 0.62, { at: [s * 1.19, 0.48, 0.86], color: throwC, mat: "fabric", bevel: 0.015 });
    pillow(p, s * 0.55, 0.86, -1.2, 0.9, 0.5, LINEN, { rot: [-0.45, 0, 0], d: 0.2 });
    pillow(p, s * 0.52, 0.8, -0.98, 0.8, 0.44, oat, { rot: [-0.65, 0, 0], d: 0.18 });
    pillow(p, s * 0.36, 0.8, -0.78, 0.5, 0.42, c, { rot: [-0.7, s * 0.1, 0] });
  });
  p.capsule(0.1, 0.46, { at: [0, 0.78, -0.6], rot: ACROSS, color: throwC });
}

/** The bed as guests leave it. */
function sleptIn(p, { oat, c, throwC }) {
  // Slept in by somebody who fought it: rumpled duvet, sheet dragged off one corner, pillows where they fell.
  p.box(2.2, 0.3, 2.62, { at: [0, 0.46, -0.05], color: LINEN, mat: "fabric", bevel: 0.1, seg: 3 });
  const crease = (x, z, k, seed) => (valueNoise(x * 2.1 + 9, z * 2.1 + 9, 0, seed) * 0.16 + Math.abs(valueNoise(x * 4.3 + z * 1.7 + 20, z * 3.1 + 20, 0, seed + 4) - 0.5) * 0.2) * k;
  cloth(p, 2.1, 0.9, 22, (x, z) => 0.6 + crease(x, z - 0.4, 0.5, 3), { at: [0, 0, -0.62], color: 0xfaf4ea });
  p.group({ at: [0.24, 0, 0.5], rot: [0, -0.2, 0] }, () => {
    cloth(p, 2.8, 1.9, 40, (x, z) => { const over = Math.max(0, Math.abs(x) - 1.02, z - 0.62); return Math.max(0.12 + crease(x, z, 0.4, 7), 0.64 + crease(x, z, 1.15, 7) - over * 1.9); }, { color: oat, grad: 0xfaf4e6 });
    for (let i = 0; i < 5; i += 1) p.capsule(0.08 + p.rand() * 0.03, 0.42, { at: [-0.9 + i * 0.42, 0.74 + (i % 2) * 0.03, -0.92 + Math.sin(i * 1.6) * 0.1], rot: [0, Math.sin(i * 2) * 0.35, Math.PI / 2], color: 0xf6efe2, mat: "fabric", seg: 9 });
  });
  p.group({ at: [-0.72, 0, 1.16], rot: [0, 0.5, 0] }, () => cloth(p, 1.1, 1.3, 20, (x, z) => Math.max(0.05 + crease(x, z, 0.5, 13), 0.7 + crease(x, z, 0.9, 13) - Math.max(0, z - 0.02) * 1.6), { color: throwC, grad: 0xe8a860 }));
  for (const [x, y, z, w, h, color, rot] of [[-0.58, 0.84, -1.2, 0.9, 0.5, LINEN, [-0.45, 0, 0.1]], [0.5, 0.74, -1.02, 0.86, 0.5, LINEN, [-1.2, 0.2, -0.2]], [0.72, 0.9, -1.22, 0.8, 0.44, oat, [-0.4, 0, -0.35]], [-0.2, 0.76, -0.82, 0.5, 0.42, c, [-1.1, 0.5, 0.3]]]) pillow(p, x, y, z, w, h, color, { rot, d: 0.18 });
  pillow(p, 1.46, 0.12, 0.6, 0.72, 0.46, LINEN, { rot: [-1.45, 0.4, 0], d: 0.17 });
}

/** King bed with a tufted headboard, nightstands, lamps, telephone and bench. */
defineProp("hotelKingBed", (p, { c = 0x1f5a66, sheen = 0x2f7f8a, throwC = 0xc8843a, slept = false }) => {
  const wood = 0x3a2018; const oat = 0xe9dfca;
  p.box(3.7, 1.55, 0.14, { at: [0, 0.86, -1.58], color: wood, mat: "gloss", bevel: 0.04 });
  p.box(3.74, 0.05, 0.18, { at: [0, 1.65, -1.58], ...GOLD, bevel: 0.015 });
  across(9, 2.4, (x) => p.box(0.262, 1.12, 0.14, { at: [x, 1.02, -1.47], color: c, grad: sheen, bevel: 0.065 }));
  strip(p, 2.5, 0.03, 0.03, [0, 1.6, -1.45], 0xffcf8a, 1.4);
  p.box(2.3, 0.26, 2.72, { at: [0, 0.2, -0.05], color: wood, mat: "gloss", bevel: 0.04 });
  strip(p, 2.22, 0.03, 2.66, [0, 0.075, -0.05], 0xffb868, 0.9);
  (slept ? sleptIn : madeUp)(p, { oat, c, throwC });
  // Nightstands: telephone on the right, a book on the left.
  p.mirror((s) => p.group({ at: [s * 1.52, 0, -1.2] }, () => {
    p.block(0.56, 0.5, 0.5, { color: 0x4e2c1c, mat: "gloss", bevel: 0.03 });
    for (const y of [0.16, 0.36]) drawer(p, 0, y, 0.25, 0.48, 0.17);
    p.box(0.6, 0.04, 0.54, { at: [0, 0.51, 0], color: CREAM, mat: "gloss", bevel: 0.012 });
    lamp(p, s * 0.05, 0.53, -0.06, { h: 0.62, r: 0.2 });
    if (s > 0) {
      slab(p, 0.2, 0.05, 0.14, { at: [-0.12, 0.555, 0.16], color: 0xf0e4c8, mat: "gloss" });
      p.capsule(0.022, 0.15, { at: [-0.12, 0.61, 0.16], rot: ACROSS, color: 0xf0e4c8, mat: "gloss", seg: 7 });
    } else slab(p, 0.18, 0.035, 0.13, { at: [0.12, 0.55, 0.16], rot: [0, 0.3, 0], color: PAL.crimson });
  }));
  p.box(1.7, 0.16, 0.42, { at: [0, 0.4, 1.62], color: c, bevel: 0.06 });
  p.box(1.6, 0.05, 0.36, { at: [0, 0.3, 1.62], ...GOLD, bevel: 0.012 });
  p.mirror((s) => { for (const z of [1.49, 1.75]) p.post(0.022, 0.3, { at: [s * 0.72, 0, z], ...GOLD, seg: 7 }); });
  p.light({ at: [0, 2.9, 0], color: 0xffd6a0, intensity: 7, distance: 6, halo: 0 });
}, { solid: [3.8, 3.6] });

/** A suitcase that has given up on being packed: lid back, clothes over the sides, one tie making a run for it. */
defineProp("hotelOpenCase", (p, { c = 0x2c6a74 }) => {
  p.box(0.92, 0.22, 0.62, { at: [0, 0.12, 0.1], color: c, bevel: 0.05 }); p.box(0.92, 0.62, 0.14, { at: [0, 0.42, -0.3], rot: [-0.35, 0, 0], color: c, bevel: 0.05 }); tile(p, 0.8, 0.5, 0.02, { at: [0, 0.43, -0.215], rot: [-0.35, 0, 0], color: 0xd8b48a, mat: "fabric" });
  p.mirror((s) => slab(p, 0.05, 0.23, 0.635, { at: [s * 0.3, 0.12, 0.1], color: 0x3a2216, bevel: 0.006 }));
  // Folded once, by somebody else, then sat on.
  [[-0.24, 0.06, 0.24, 0.12, [0xf2ece0, 0x9fd0cc, 0xe8a03a]], [0.06, 0.0, 0.22, -0.2, [0xb3463e, 0xf2ece0]], [0.3, 0.1, 0.22, 0.3, [0x2f5ea8, 0xf0c46a, 0x6a8a5a]]].forEach(([x, z, y, turn, tones]) => p.group({ at: [x, y, z], rot: [0.05, turn, turn * 0.4] }, () => folded(p, 0, 0, 0, 0.3, 0.36, tones.length, tones)));
  for (const [x, z, c2] of [[-0.02, 0.3, 0xe07a5a], [0.12, 0.33, 0x2a918e], [-0.36, 0.32, 0xf0c46a]]) p.sphere(0.065, { at: [x, 0.3, z], scale: [1.25, 0.85, 0.9], color: c2, mat: "fabric", seg: 10 });
  p.capsule(0.055, 0.3, { at: [0.5, 0.2, 0.2], rot: [0.2, 0, 0.7], color: 0xf6f0e4, mat: "fabric", seg: 10 }); p.capsule(0.05, 0.26, { at: [0.66, 0.06, 0.24], rot: [0, 0.3, 1.5], color: 0xf6f0e4, mat: "fabric", seg: 10 }); p.cyl(0.055, 0.055, 0.05, { at: [0.82, 0.06, 0.29], rot: [0, 0.3, 1.5], color: 0xe2ac4a, seg: 12 });
  p.tube([[-0.3, 0.3, 0.3], [-0.42, 0.22, 0.46], [-0.46, 0.03, 0.62], [-0.3, 0.025, 0.86], [-0.52, 0.025, 1.04]], 0.032, { color: PAL.crimson, mat: "fabric", seg: 5, scale: [1, 1, 1] });
  p.sphere(0.09, { at: [0.5, 0.06, 0.78], scale: [0.7, 0.6, 1.5], color: 0x17131a, mat: "lacquer", seg: 10 });
}, { solid: [1.2, 0.8] });

/** What is left of a good idea at 3 a.m.: pizza, cards, chips and one candle that has seen enough. */
defineProp("hotelAfterParty", (p) => {
  p.lathe([[0.001, 0], [0.42, 0], [0.42, 0.04], [0.16, 0.1], [0.14, 0.3], [0.3, 0.36], [0.001, 0.36]], { ...GOLD, seg: 26 }); p.cyl(0.66, 0.64, 0.05, { at: [0, 0.39, 0], color: 0x1a141c, mat: "lacquer", seg: 44 }); ring(p, 0.66, 0.39, 0.018, { seg: 44 });
  p.group({ at: [-0.16, 0.42, -0.14], rot: [0, 0.35, 0] }, () => { p.box(0.6, 0.05, 0.6, { at: [0, 0.03, 0], color: 0xc89a64, bevel: 0.01 }); p.box(0.6, 0.6, 0.03, { at: [0, 0.3, -0.33], rot: [-0.18, 0, 0], color: 0xd8ac74, bevel: 0.01 }); p.cyl(0.25, 0.25, 0.02, { at: [0, 0.065, 0], color: 0xe8a23a, seg: 26 }); for (let i = 0; i < 7; i += 1) p.cyl(0.04, 0.04, 0.01, { at: [Math.cos(i * 2.4) * 0.05 * (i % 4 + 1), 0.08, Math.sin(i * 2.4) * 0.05 * (i % 4 + 1)], color: 0xb0392a, seg: 9 }); p.extrude([[0, 0], [0.27, 0.12], [0.27, -0.12]], 0.03, { at: [0, 0.075, 0], rot: FLAT, color: 0xb8864e }); });
  for (let i = 0; i < 5; i += 1) p.group({ at: [0.32 + Math.sin(i) * 0.1, 0.42 + i * 0.004, 0.2 + i * 0.03], rot: [0, i * 0.7, 0] }, () => { tile(p, 0.11, 0.005, 0.16, { color: 0xfaf6ec }); tile(p, 0.03, 0.006, 0.05, { color: i % 2 ? 0xd8303c : 0x1a1418 }); });
  [[0.34, -0.22, 6, 0xb3263e], [0.46, -0.1, 3, 0x17606a], [0.24, -0.34, 2, 0xe2ac4a]].forEach(([x, z, n, color]) => { for (let i = 0; i < n; i += 1) p.cyl(0.045, 0.045, 0.014, { at: [x, 0.425 + i * 0.016, z], color, mat: "gloss", seg: 14 }); });
  glass(p, -0.42, 0.415, 0.3, 0xf2b04a); glass(p, -0.05, 0.415, 0.44, 0xf08a9a); bottle(p, 0.02, 0.415, 0.24, 0.3, 0x2a5a34); candle(p, 0.52, 0.415, 0.1, 0.07);
  p.group({ at: [-0.72, 0.05, 0.62], rot: [0, 0.6, 1.5] }, () => bottle(p, 0, 0, 0, 0.3, 0x2a5a34));
}, { solid: [1.3, 1.3] });

function resortChannel(ctx, w, h) {
  wash(ctx, w, h, [[0, "#1b6fa8"], [0.5, "#7fd8e0"], [0.51, "#1fa0b0"], [0.8, "#7fe8d8"], [0.82, "#f0d49a"], [1, "#f0d49a"]]);
  ctx.fillStyle = "#e8b04a"; for (let i = 0; i < 3; i += 1) ctx.fillRect(w * (0.64 + i * 0.09), h * (0.12 + Math.abs(i - 1) * 0.06), w * 0.075, h * 0.4);
  ctx.fillStyle = "rgba(255,246,216,0.6)"; for (let i = 0; i < 60; i += 1) ctx.fillRect(w * (0.65 + (i % 10) * 0.027), h * (0.2 + Math.floor(i / 10) * 0.05), w * 0.012, h * 0.02);
  ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 4;
  for (let k = 0; k < 3; k += 1) { ctx.beginPath(); for (let x = 0; x <= 40; x += 1) ctx.lineTo((x / 40) * w, h * (0.6 + k * 0.07) + Math.sin(x * 0.5 + k) * 5); ctx.stroke(); }
  ctx.fillStyle = "rgba(20,10,30,0.62)"; ctx.fillRect(0, h * 0.8, w, h * 0.2);
  words(ctx, "Welcome back", w * 0.3, h * 0.3, h * 0.16, "#fff8e6", FONT_SCRIPT, w * 0.5);
  words(ctx, "CH 1  RESORT GUIDE    CH 4  KENO    CH 9  THE POOL, LIVE", w / 2, h * 0.905, h * 0.065, "#ffe2a0", FONT_UI, w * 0.92);
}

/** Walnut media wall: slats, television and a long console. */
defineProp("hotelMediaWall", (p, { w = 4 }) => {
  p.block(w, 2.05, 0.1, { at: [0, 0, -0.2], color: 0x2c1812, bevel: 0.02 });
  across(Math.round(w * 6), w - 0.1, (x, i) => tile(p, 0.07, 1.95, 0.05, { at: [x, 1, -0.13], color: i % 3 ? 0x6a3e26 : 0x7a4a2e }));
  p.box(w + 0.06, 0.06, 0.2, { at: [0, 2.06, -0.17], ...GOLD, bevel: 0.015 });
  strip(p, 2.3, 1.22, 0.05, [0, 1.35, -0.09], 0x8ad8ff, 0.8);
  p.box(2.2, 1.14, 0.07, { at: [0, 1.35, -0.05], color: 0x0c0a12, mat: "gloss", bevel: 0.02 });
  p.picture(2.1, 1.04, { key: "suite-tv", at: [0, 1.35, -0.012], res: 512, boost: 1.15, draw: resortChannel });
  p.box(w - 0.1, 0.36, 0.46, { at: [0, 0.34, 0.08], color: 0x3a2018, mat: "gloss", bevel: 0.03 });
  strip(p, w - 0.2, 0.025, 0.4, [0, 0.14, 0.08], 0xffb868, 1.2);
  const n = Math.round(w / 0.9); across(n, w - 0.3, (x) => drawer(p, x, 0.34, 0.315, (w - 0.3) / n - 0.05, 0.27, 0x5a3422));
  p.box(w - 0.04, 0.04, 0.5, { at: [0, 0.54, 0.08], color: CREAM, mat: "gloss", bevel: 0.012 });
  if (w > 3) orchidPot(p, w / 2 - 0.4, 0.56, 0.1, { h: 0.5 });
  for (let i = 0; i < 4; i += 1) slab(p, 0.05, 0.2 + (i % 2) * 0.04, 0.16, { at: [-w / 2 + 0.3 + i * 0.06, 0.67, 0.08], color: [PAL.crimson, PAL.lagoon, PAL.gold, 0x3a2a4a][i] });
  p.halo({ at: [0, 1.35, 0.4], color: 0x8ad8ff, size: 3.4, alpha: 0.16 });
}, { solid: [4, 0.8] });

/** One ring box on the second shelf, behind the water, chilled. */
function ringBox(p) {
  p.box(0.13, 0.07, 0.1, { at: [0.1, 0.42, 0.41], color: 0x7a1c3c, mat: "fabric", bevel: 0.015 }); p.box(0.13, 0.1, 0.03, { at: [0.1, 0.49, 0.37], rot: [-0.2, 0, 0], color: 0x7a1c3c, mat: "fabric", bevel: 0.012 });
  p.mirror((s) => p.torus(0.022, 0.006, { at: [0.1 + s * 0.026, 0.465, 0.415], ...PALE_GOLD, seg: 14 })); p.halo({ at: [0.1, 0.47, 0.46], color: 0xffe6a0, size: 0.5, alpha: 0.6, flicker: 1 });
}

/** Minibar: lit glass-front fridge under a tray of temptations. */
defineProp("hotelMinibar", (p, { rings = false }) => {
  p.block(1, 0.92, 0.6, { color: 0x3a2018, mat: "gloss", bevel: 0.03 });
  p.box(1.06, 0.05, 0.68, { at: [0, 0.94, 0], color: CREAM, mat: "gloss", bevel: 0.015 });
  p.grounding = 0;
  tile(p, 0.8, 0.72, 0.02, { at: [0, 0.46, 0.3], color: 0xdff6ff, mat: "glow", boost: 0.75 });
  const tones = [0xc8342a, 0xf2a83a, 0x3f9a58, 0x2f7fc0, 0xf6eee0, 0x8a4ac0];
  for (let r = 0; r < 3; r += 1) {
    const y = 0.12 + r * 0.235;
    tile(p, 0.8, 0.015, 0.06, { at: [0, y, 0.33], color: PAL.chrome, mat: "metal" });
    across(7, 0.77, (x, i) => {
      const color = tones[(i * 5 + r * 2) % 6];
      p.cyl(0.036, 0.036, 0.12, { at: [x, y + 0.07, 0.335], color, mat: "gloss", seg: 9 });
      if (i % 2) p.cyl(0.013, 0.018, 0.05, { at: [x, y + 0.155, 0.335], color, mat: "gloss", seg: 6 });
    });
  }
  tile(p, 0.84, 0.76, 0.015, { at: [0, 0.46, 0.38], color: 0xd8f4ff, mat: "glass" });
  p.mirror((s) => { tile(p, 0.03, 0.78, 0.09, { at: [s * 0.42, 0.46, 0.35], ...GOLD }); tile(p, 0.86, 0.03, 0.09, { at: [0, 0.46 + s * 0.38, 0.35], ...GOLD }); });
  if (rings) ringBox(p);
  iceBucket(p, -0.3, 0.965, -0.05);
  for (let i = 0; i < 3; i += 1) p.cyl(0.035, 0.03, 0.1, { at: [0.02 + i * 0.1, 1.015, 0.08 - (i % 2) * 0.12], color: 0xd8ecf2, mat: "gloss", seg: 10 });
  p.group({ at: [0.36, 1.06, 0.14], rot: [-0.25, -0.3, 0] }, () => {
    slab(p, 0.21, 0.24, 0.015, GOLD);
    p.picture(0.19, 0.22, {
      key: `minibar-card-${rings}`, at: [0, 0, 0.01], res: 128, boost: 1,
      draw: (ctx, w, h) => {
        ctx.fillStyle = "#fbf4e2"; ctx.fillRect(0, 0, w, h);
        ["WATER $26", "NUTS $19", rings ? "RINGS $900" : "LOOK $5"].forEach((t, i) => words(ctx, t, w / 2, h * (0.26 + i * 0.24), h * 0.15, "#6b1d34", FONT_UI, w * 0.9));
      },
    });
  });
  p.light({ at: [0, 1, 1], color: 0xbfeaff, intensity: 3.5, distance: 3.5, halo: 1.8, haloAlpha: 0.25 });
}, { solid: [1, 0.8] });

/** Writing desk with the room console, a red telephone and a lamp. */
defineProp("hotelWritingDesk", (p) => {
  p.box(1.8, 0.07, 0.76, { at: [0, 0.76, 0], color: 0x5a3220, mat: "gloss", bevel: 0.02 });
  p.box(1.56, 0.02, 0.5, { at: [0, 0.8, 0.03], color: 0x17606a, bevel: 0.006 });
  p.box(1.84, 0.025, 0.8, { at: [0, 0.725, 0], ...GOLD, bevel: 0.008 });
  p.mirror((s) => {
    p.block(0.42, 0.62, 0.62, { at: [s * 0.62, 0.1, 0], color: 0x4a2818, mat: "gloss", bevel: 0.03 });
    for (const y of [0.24, 0.42, 0.6]) drawer(p, s * 0.62, y, 0.31, 0.34, 0.14);
    for (const z of [-0.24, 0.24]) p.cyl(0.03, 0.02, 0.12, { at: [s * 0.62, 0.06, z], ...GOLD, seg: 7 });
  });
  p.group({ at: [0, 0.82, 0.02], rot: [-0.55, 0, 0] }, () => {
    p.box(0.6, 0.4, 0.04, { at: [0, 0.18, 0], color: 0x16101c, mat: "lacquer", bevel: 0.015 });
    p.picture(0.54, 0.34, {
      key: "room-console", at: [0, 0.18, 0.023], res: 256, boost: 1.3,
      draw: (ctx, w, h) => {
        wash(ctx, w, h, [[0, "#0e4a5a"], [1, "#2a1040"]], w);
        words(ctx, "YOUR ROOM", w / 2, h * 0.16, h * 0.13, "#ffd98a");
        ["DRAPES", "LIGHTS", "72°", "TV", "PHONE", "???"].forEach((t, i) => {
          const x = w * (0.2 + (i % 3) * 0.3); const y = h * (0.44 + Math.floor(i / 3) * 0.32);
          ctx.fillStyle = ["#2fb6b4", "#e2ac4a", "#f25c8a", "#5a8ae8", "#6ac07a", "#8a5ae0"][i];
          ctx.beginPath(); ctx.roundRect(x - w * 0.13, y - h * 0.13, w * 0.26, h * 0.26, 8); ctx.fill();
          words(ctx, t, x, y + 1, h * 0.1, "#fffaf0", FONT_UI, w * 0.23);
        });
      },
    });
  });
  p.group({ at: [-0.62, 0.8, 0.02] }, () => {
    const red = { color: 0xb3263e, mat: "lacquer" };
    p.box(0.26, 0.08, 0.24, { at: [0, 0.04, 0], ...red, bevel: 0.03 });
    p.cyl(0.07, 0.07, 0.02, { at: [0, 0.09, 0.04], rot: [0.2, 0, 0], ...PALE_GOLD, seg: 16 });
    p.capsule(0.028, 0.2, { at: [0, 0.14, -0.06], rot: ACROSS, ...red, seg: 8 });
    p.mirror((s) => p.sphere(0.045, { at: [s * 0.12, 0.125, -0.06], ...red, seg: 9 }));
  });
  lamp(p, 0.68, 0.8, -0.12, { h: 0.6, r: 0.18 });
  slab(p, 0.2, 0.012, 0.27, { at: [0.36, 0.815, 0.18], rot: [0, -0.2, 0], color: 0xfaf4e4 });
  p.light({ at: [0, 1.9, 0.9], color: 0xffd8a0, intensity: 5, distance: 4.5, halo: 0 });
}, { solid: [1.9, 0.8] });

/** Freestanding bath, foam, candles and one duck. */
defineProp("hotelBathtub", (p) => {
  p.group({ scale: [1.55, 1, 1] }, () => {
    p.lathe([[0.001, 0.1], [0.34, 0.1], [0.46, 0.2], [0.54, 0.5], [0.57, 0.62], [0.55, 0.65], [0.5, 0.62], [0.46, 0.4], [0.001, 0.34]], { color: LINEN, mat: "gloss", seg: 40 });
    p.disc(0.5, { at: [0, 0.54, 0], color: 0x7fd8de, mat: "glow", boost: 0.5, seg: 32 });
  });
  p.mirror((s) => { for (const z of [-0.26, 0.26]) p.sphere(0.07, { at: [s * 0.48, 0.07, z], scale: [1, 1, 1.2], ...GOLD, seg: 9 }); });
  for (let i = 0; i < 34; i += 1) {
    const r = Math.sqrt((i + 1) / 34);
    p.sphere(0.06 + p.rand() * 0.05, { at: [Math.cos(i * 2.4) * r * 0.62 - 0.05, 0.57 + p.rand() * 0.04, Math.sin(i * 2.4) * r * 0.4], color: 0xfaf6ff, seg: 7 });
  }
  p.group({ at: [0.42, 0.68, 0.12], rot: [0, -0.7, 0] }, () => {
    const duck = { color: 0xffcf2e, mat: "gloss" };
    p.sphere(0.07, { scale: [1.25, 0.85, 1], ...duck, seg: 12 });
    p.sphere(0.047, { at: [0.05, 0.085, 0], ...duck, seg: 10 });
    p.cone(0.022, 0.05, { at: [0.11, 0.08, 0], rot: [0, 0, -Math.PI / 2], color: 0xff7a2a, seg: 7 });
  });
  p.tube([[0, 0, -0.68], [0, 0.95, -0.68], [0, 1.08, -0.56], [0, 1, -0.42]], 0.028, { ...GOLD, seg: 8 });
  p.mirror((s) => knob(p, s * 0.1, 0.84, -0.68, 0.04));
  slab(p, 0.16, 0.025, 1.16, { at: [-0.4, 0.69, 0], color: TEAK, mat: "gloss" });
  candle(p, -0.4, 0.7, 0.36, 0.1);
  candle(p, -0.42, 0.7, -0.34, 0.14);
  p.cyl(0.2, 0.18, 0.42, { at: [1.12, 0.21, 0.1], color: TEAK, mat: "gloss", seg: 18 });
  for (const [x, y, c] of [[-0.075, 0.5, LINEN], [0.075, 0.5, LINEN], [0, 0.62, 0x9fd0cc]]) towelRoll(p, 1.12 + x, y, 0.1, c);
  p.halo({ at: [-0.4, 0.95, 0], color: 0xffb868, size: 2, alpha: 0.24, flicker: 0.08 });
}, { solid: [1.8, 1.2] });

/** What a bathroom mirror sees: the bright room behind you, out of focus, and the light sliding down the glass. */
function mirrorArt(ctx, w, h) {
  wash(ctx, w, h, [[0, "#dfeaec"], [0.55, "#a9c0c6"], [1, "#7f989f"]]);
  ctx.save(); ctx.filter = `blur(${h * 0.025}px)`;
  ctx.fillStyle = "#c9a878"; ctx.fillRect(0, h * 0.8, w, h * 0.2); ctx.fillStyle = "#e9dcc2"; ctx.fillRect(w * 0.08, h * 0.14, w * 0.2, h * 0.7); ctx.fillStyle = "#6a4a30"; ctx.fillRect(w * 0.62, h * 0.24, w * 0.13, h * 0.58);
  ctx.fillStyle = "#fff2d2"; for (const x of [0.4, 0.5, 0.86]) { ctx.beginPath(); ctx.arc(w * x, h * 0.2, h * 0.06, 0, 7); ctx.fill(); }
  ctx.fillStyle = "#4f8a62"; for (const x of [0.36, 0.42, 0.47]) { ctx.beginPath(); ctx.ellipse(w * x, h * 0.72, h * 0.06, h * 0.22, (x - 0.42) * 6, 0, 7); ctx.fill(); }
  ctx.restore(); ctx.globalAlpha = 0.22; ctx.fillStyle = "#ffffff";
  for (const [x, k] of [[0.12, 0.1], [0.27, 0.03], [0.7, 0.16]]) { ctx.beginPath(); ctx.moveTo(w * (x + 0.12), 0); ctx.lineTo(w * (x + 0.12 + k), 0); ctx.lineTo(w * (x + k), h); ctx.lineTo(w * x, h); ctx.fill(); }
  ctx.globalAlpha = 1;
}

/** Double vanity in front of a lit mirror wall, `w` wide. */
defineProp("hotelVanity", (p, { w = 3 }) => {
  p.block(w + 0.3, 1.95, 0.12, { at: [0, 0, -0.3], color: 0x8a9a9a, grad: 0xb4c0bc, mat: "gloss", bevel: 0.02 });
  p.box(w + 0.36, 0.06, 0.18, { at: [0, 1.96, -0.3], ...GOLD, bevel: 0.015 });
  strip(p, w - 0.2, 0.8, 0.02, [0, 1.42, -0.232], 0xffe2b8, 0.55);
  p.picture(w - 0.3, 0.7, { key: `vanity-mirror-${w}`, at: [0, 1.42, -0.215], res: 512, boost: 0.9, draw: mirrorArt });
  p.block(w, 0.7, 0.52, { at: [0, 0.12, 0.02], color: 0x4a2a1c, mat: "gloss", bevel: 0.03 });
  p.box(w + 0.06, 0.07, 0.6, { at: [0, 0.86, 0.03], color: LINEN, mat: "gloss", bevel: 0.02 });
  const n = Math.round(w / 0.75); across(n, w, (x) => drawer(p, x, 0.5, 0.285, w / n - 0.07, 0.5));
  p.mirror((s) => p.group({ at: [s * w * 0.26, 0.895, 0.06] }, () => {
    p.lathe([[0.001, 0.02], [0.12, 0.02], [0.2, 0.09], [0.24, 0.12], [0.24, 0.14], [0.19, 0.11], [0.1, 0.04], [0.001, 0.035]], { color: 0xffffff, mat: "gloss", seg: 24 });
    p.disc(0.13, { at: [0, 0.06, 0], color: 0x8adce0, mat: "gloss", seg: 16 });
    p.tube([[0, 0, -0.24], [0, 0.26, -0.24], [0, 0.28, -0.14], [0, 0.23, -0.08]], 0.018, GOLD);
  }));
  orchidPot(p, 0, 0.895, 0, { h: 0.44, stems: 2 });
  for (let i = 0; i < 4; i += 1) p.cyl(0.025, 0.028, 0.1, { at: [w / 2 - 0.16 - i * 0.075, 0.945, 0.12], color: [PAL.teal, LINEN, 0xf2c46a, 0xd86a8a][i], mat: "gloss", seg: 8 });
  folded(p, -w / 2 + 0.24, 0.9, 0.05, 0.32, 0.24, 3, [LINEN, 0x9fd0cc]);
  p.light({ at: [0, 2.6, 1.6], color: 0xfff0d8, intensity: 3, distance: 5, halo: 0 });
}, { solid: [3.2, 0.8] });

/** Walk-in shower of clear glass with a rain head. */
defineProp("hotelShower", (p) => {
  const pane = { color: 0xc8f0f0, mat: "glass" };
  p.block(1.3, 0.08, 1.3, { color: 0x3a4a50, mat: "gloss", bevel: 0.02 });
  p.block(1.3, 2.3, 0.08, { at: [0, 0, -0.62], color: 0x6a8a8c, grad: 0x9ab4ae, mat: "gloss", bevel: 0.01 });
  for (let r = 0; r < 7; r += 1) tile(p, 1.28, 0.014, 0.012, { at: [0, 0.34 + r * 0.29, -0.575], color: 0x4a6466 });
  p.mirror((s) => {
    tile(p, 0.02, 2.1, 1.2, { at: [s * 0.63, 1.12, 0], ...pane });
    tile(p, 0.035, 0.035, 1.26, { at: [s * 0.63, 2.2, 0], ...GOLD });
    tile(p, 0.035, 2.2, 0.035, { at: [s * 0.63, 1.1, 0.62], ...GOLD });
  });
  tile(p, 0.7, 2.1, 0.02, { at: [-0.28, 1.12, 0.62], ...pane });
  tile(p, 0.035, 2.2, 0.035, { at: [0.08, 1.1, 0.62], ...GOLD });
  tile(p, 1.28, 0.035, 0.035, { at: [0, 2.2, 0.62], ...GOLD });
  p.tube([[0, 1, -0.55], [0, 2.02, -0.55], [0, 2.1, -0.3], [0, 2.04, -0.1]], 0.02, GOLD);
  p.cyl(0.2, 0.2, 0.03, { at: [0, 2, -0.1], ...GOLD, seg: 22 });
  p.box(0.4, 0.05, 0.16, { at: [0.36, 1.05, -0.5], color: TEAK, mat: "gloss", bevel: 0.01 });
  for (let i = 0; i < 3; i += 1) p.cyl(0.028, 0.03, 0.13, { at: [0.26 + i * 0.09, 1.14, -0.5], color: [PAL.teal, LINEN, 0xf2c46a][i], mat: "gloss", seg: 8 });
}, { solid: [1.3, 1.3] });

/** Open wardrobe: robes, a dinner suit, shoes and a hat box. */
defineProp("hotelWardrobe", (p, { w = 2 }) => {
  const wood = { color: 0x3a2018, mat: "gloss" };
  tile(p, w, 2.2, 0.08, { at: [0, 1.1, -0.28], color: 0x4a2a1c });
  p.mirror((s) => p.block(0.08, 2.2, 0.62, { at: [s * (w / 2 - 0.04), 0, 0], ...wood, bevel: 0.02 }));
  p.box(w + 0.06, 0.1, 0.68, { at: [0, 2.22, 0], ...wood, bevel: 0.025 });
  p.box(w + 0.08, 0.03, 0.7, { at: [0, 2.16, 0], ...GOLD, bevel: 0.008 });
  p.block(w - 0.1, 0.4, 0.58, { color: 0x5a3422, mat: "gloss", bevel: 0.02 });
  p.mirror((s) => drawer(p, s * (w / 4 - 0.02), 0.2, 0.3, w / 2 - 0.12, 0.3));
  p.cyl(0.018, 0.018, w - 0.16, { at: [0, 1.92, 0], rot: ACROSS, ...PALE_GOLD, seg: 7 });
  strip(p, w - 0.2, 0.02, 0.03, [0, 2.1, 0.22], 0xffd8a0);
  for (const [x, c, len, rw] of [[-0.3, LINEN, 1.1, 0.46], [-0.13, 0x9fd0cc, 1.1, 0.44], [0.06, 0x1c2238, 0.92, 0.42], [0.2, 0xb3263e, 1.05, 0.36], [0.34, 0xe8a03a, 0.72, 0.38]]) {
    p.group({ at: [w * x, 1.86, 0.02], rot: [0, 0.5, 0] }, () => {
      p.box(rw, len, 0.13, { at: [0, -len / 2 - 0.08, 0], color: c, mat: "fabric", bevel: 0.05 });
      p.mirror((s) => p.capsule(0.045, len * 0.42, { at: [s * rw * 0.5, -len * 0.36, 0], rot: [0, 0, s * 0.12], color: c, mat: "fabric", seg: 7 }));
    });
  }
  for (const x of [-0.6, -0.44, 0.1, 0.26]) p.sphere(0.07, { at: [x, 0.44, 0.12], scale: [0.7, 0.5, 1.7], color: x < 0 ? LINEN : 0x2a1a18, mat: "gloss", seg: 9 });
  p.cyl(0.18, 0.18, 0.14, { at: [w * 0.33, 0.48, 0.05], color: 0xd86a8a, seg: 20 });
  p.halo({ at: [0, 1.7, 0.4], color: 0xffd8a0, size: 2.4, alpha: 0.18 });
}, { solid: [2, 0.7] });

/** Room-service trolley laid for breakfast at midnight. */
defineProp("hotelTrolley", (p) => {
  const cloth = { color: LINEN, mat: "fabric" }; const steel = { color: PAL.chrome, mat: "metal" };
  p.mirror((s) => { for (const z of [-0.24, 0.24]) p.torus(0.055, 0.024, { at: [s * 0.42, 0.075, z], color: 0x17121a, seg: 12 }); });
  p.box(1.06, 0.74, 0.66, { at: [0, 0.5, 0], ...cloth, bevel: 0.05 });
  across(7, 1.05, (x) => p.capsule(0.035, 0.6, { at: [x, 0.46, 0.33], ...cloth, seg: 6 }));
  p.box(1.1, 0.03, 0.7, { at: [0, 0.88, 0], ...cloth, bevel: 0.012 });
  tile(p, 0.36, 0.006, 0.72, { at: [0, 0.899, 0], color: PAL.teal, mat: "fabric" });
  p.cyl(0.2, 0.18, 0.02, { at: [-0.26, 0.915, 0.04], ...steel, seg: 20 });
  p.sphere(0.18, { at: [-0.26, 0.92, 0.04], to: Math.PI / 2, ...steel, seg: 22 });
  knob(p, -0.26, 1.115, 0.04, 0.026);
  p.cyl(0.13, 0.11, 0.015, { at: [0.26, 0.91, 0.12], color: 0xffffff, mat: "gloss", seg: 16 });
  p.group({ at: [0.26, 0.94, 0.12] }, () => p.radial(5, 0.05, (i) => p.sphere(0.036, { color: i % 2 ? 0xd82a48 : 0xf2a83a, mat: "gloss", seg: 7 })));
  iceBucket(p, 0.36, 0.9, -0.17);
  p.cyl(0.02, 0.028, 0.13, { at: [0, 0.965, -0.14], color: 0xffffff, mat: "gloss", seg: 8 });
  p.sphere(0.045, { at: [0, 1.06, -0.14], color: 0xf25c8a, seg: 9 });
  p.cyl(0.03, 0.026, 0.11, { at: [0.06, 0.955, 0.2], color: 0xff9a3a, mat: "gloss", seg: 9 });
}, { solid: [1.1, 0.7] });

/** Brass telescope on a tripod, trained out of the window. */
defineProp("hotelTelescope", (p) => {
  p.radial(3, 0.2, () => p.cyl(0.018, 0.024, 1.1, { at: [0, 0.52, 0.06], rot: [-0.32, 0, 0], color: TEAK, mat: "gloss", seg: 7 }));
  p.sphere(0.06, { at: [0, 1.06, 0], ...GOLD, seg: 10 });
  p.group({ at: [0, 1.14, 0], rot: [0.28, 0.3, 0] }, () => {
    p.cyl(0.075, 0.075, 0.72, { at: [0, 0, -0.12], rot: FLAT, ...GOLD, seg: 16 });
    p.cyl(0.09, 0.09, 0.1, { at: [0, 0, -0.5], rot: FLAT, ...PALE_GOLD, seg: 16 });
    p.cyl(0.05, 0.04, 0.26, { at: [0, 0, 0.34], rot: FLAT, color: 0x2a1a18, mat: "gloss", seg: 12 });
  });
}, { solid: [0.7, 0.7] });

// ─── The Delano ────────────────────────────────────────────────────────────

/** Sheer curtain hung from nowhere, `w` × `h`. Gauze between soft white folds, and the folds breathe with the air. */
defineProp("hotelSheer", (p, { w = 2.4, h = 5.2 }) => {
  p.grounding = 0; p.shadow = false;
  // Gathered at the top, loose at the hem: x and z of the cloth at `u` across and `t` down.
  const at = (u, t) => [u * w * (0.8 + t * 0.24), Math.sin(u * w * 7) * 0.16 * (0.35 + t) + Math.sin(u * 5 + t * 1.4) * 0.22 * t];
  const sheet = (from, to, across, side) => {
    const geo = new PlaneGeometry(1, h, across, 7); const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i += 1) { const t = 0.5 - pos.getY(i) / h; const [x, z] = at(from + (pos.getX(i) + 0.5) * (to - from), t); pos.setXYZ(i, x, -t * h, z + side); }
    geo.computeVertexNormals(); return geo;
  };
  p.group({ at: [0, h, 0] }, () => {
    for (const side of [-0.02, 0.02]) p.add(sheet(-0.5, 0.5, 40, side), { color: 0xe6e9f6, mat: "glass" });
    const n = Math.round(w * 2.2);
    for (let i = 0; i < n; i += 1) { const u = -0.48 + (i / (n - 1)) * 0.9; p.add(sheet(u, u + 0.05 + (i % 3) * 0.018, 2, 0), { color: 0xd9dcea, mat: "leaf" }); }
    p.cyl(0.03, 0.03, w * 0.86, { rot: ACROSS, color: 0xd8c08a, mat: "leaf", seg: 8 });
  });
});

/** The only colour in the room: a green apple the size of an armchair, on a plinth, under its own lamp. */
defineProp("hotelGiantApple", (p) => {
  const pale = { color: 0xd4d6e0, mat: "gloss" };
  p.block(1.7, 0.3, 1.7, { ...pale, bevel: 0.03 }); p.block(1.5, 0.14, 1.5, { at: [0, 0.3, 0], ...pale, bevel: 0.03 });
  p.grounding = 0.1;
  p.lathe([[0.001, 0.12], [0.16, 0.04], [0.32, 0], [0.5, 0.1], [0.68, 0.42], [0.76, 0.78], [0.7, 1.1], [0.5, 1.3], [0.28, 1.32], [0.1, 1.2], [0.001, 1.08]], { at: [0, 0.44, 0], color: 0x5f9a22, grad: 0xa4d03c, mat: "lacquer", seg: 44 });
  p.tube([[0, 1.5, 0], [0.03, 1.8, 0], [0.12, 2.08, 0.02]], 0.04, { color: 0x4a2f1c, mat: "matte", seg: 7 });
  p.group({ at: [0.08, 1.92, 0], rot: [0.1, 0.5, 0.5] }, () => p.sphere(0.3, { at: [0.3, 0, 0], scale: [1.1, 0.08, 0.5], color: 0x4f8a24, mat: "gloss", seg: 14 }));
  p.beam({ at: [0, 6.2, 0], r0: 0.12, r1: 1.15, h: 6, color: 0xf4f6ff, alpha: 0.14 });
  p.halo({ at: [0, 1.2, 0.4], color: 0xc4e87a, size: 3.4, alpha: 0.1 });
}, { solid: [1.7, 1.7] });

/** Chessboard of eight one-tile squares a side, inlaid in the floor. */
defineProp("hotelChessFloor", (p) => {
  p.shadow = false;
  inlay(p, 8.7, 8.7, "chess-floor", (ctx, w) => {
    const q = w / 8.7; const e = q * 0.35; const rand = seeded("chess-floor");
    ctx.fillStyle = "rgba(226,228,238,0.96)"; ctx.fillRect(0, 0, w, w); ctx.strokeStyle = "#8d93aa"; ctx.lineWidth = q * 0.02; ctx.strokeRect(q * 0.1, q * 0.1, w - q * 0.2, w - q * 0.2);
    for (let y = 0; y < 8; y += 1) for (let x = 0; x < 8; x += 1) {
      ctx.fillStyle = (x + y) % 2 ? "#5f667e" : "#d4d6e2"; ctx.fillRect(e + x * q, e + y * q, q, q); ctx.save(); ctx.beginPath(); ctx.rect(e + x * q, e + y * q, q, q); ctx.clip();
      ctx.strokeStyle = (x + y) % 2 ? "rgba(190,196,216,0.3)" : "rgba(120,126,150,0.26)";
      for (let i = 0; i < 4; i += 1) { ctx.lineWidth = 0.6 + rand() * 3; ctx.beginPath(); let vx = e + x * q; let vy = e + (y + rand() * 1.4 - 0.4) * q; ctx.moveTo(vx, vy); for (let k = 0; k < 9; k += 1) { vx += q * 0.14; vy += q * (0.04 + rand() * 0.12); ctx.lineTo(vx, vy); } ctx.stroke(); }
      ctx.restore();
    }
  }, { res: 1536 });
});

/** A chessman as tall as a guest. `k` is P, R, N, B, Q or K; `dark` is slate. */
defineProp("hotelChessman", (p, { k = "P", dark = false }) => {
  const o = { color: dark ? 0x7f86a0 : 0xe2e3ea, mat: "gloss" }; const H = { P: 1.05, R: 1.25, N: 1.5, B: 1.65, Q: 1.95, K: 2.1 }[k]; const b = H - 0.34;
  p.lathe([[0.001, 0], [0.4, 0], [0.41, 0.1], [0.34, 0.14], [0.36, 0.22], [0.27, 0.3], [0.15, 0.46], [0.12, b * 0.72], [0.2, b * 0.86], [0.22, b * 0.9], [0.12, b * 0.96], [0.14, b], [0.001, b]], { ...o, seg: 30 });
  ring(p, 0.41, 0.05, 0.02, { ...o });
  const at = [0, b, 0];
  if (k === "P") p.sphere(0.22, { at: [0, b + 0.16, 0], ...o, seg: 20 });
  if (k === "R") p.group({ at }, () => { p.cyl(0.25, 0.18, 0.26, { at: [0, 0.13, 0], ...o, seg: 24 }); p.radial(6, 0.2, () => p.box(0.13, 0.13, 0.1, { at: [0, 0.31, 0], ...o, bevel: 0.02 })); });
  if (k === "N") p.group({ at: [0, b - 0.12, 0], rot: [0, dark ? 0.35 : Math.PI + 0.35, 0], scale: 1.12 }, () => { p.extrude([[-0.2, 0], [0.18, 0], [0.12, 0.18], [0.3, 0.16], [0.36, 0.24], [0.33, 0.33], [0.14, 0.47], [0.09, 0.62], [0.02, 0.52], [-0.12, 0.47], [-0.24, 0.3], [-0.27, 0.12]], 0.2, { ...o, bevel: 0.06 }); for (let i = 0; i < 4; i += 1) p.sphere(0.075, { at: [-0.1 - i * 0.052, 0.5 - i * 0.12, 0], scale: [1, 1.1, 1.5], ...o, seg: 9 }); p.mirror((s) => p.group({ rot: [0, Math.PI / 2, 0] }, () => p.sphere(0.03, { at: [s * 0.17, 0.38, 0.1], color: 0x3a4058, mat: "gloss", seg: 8 }))); });
  if (k === "B") p.group({ at }, () => { p.sphere(0.2, { at: [0, 0.2, 0], scale: [1, 1.4, 1], ...o, seg: 20 }); p.sphere(0.06, { at: [0, 0.52, 0], ...o, seg: 10 }); p.box(0.03, 0.26, 0.3, { at: [0.1, 0.3, 0.06], rot: [0, 0, -0.5], color: 0x6a7088, bevel: 0 }); });
  if (k === "Q" || k === "K") p.group({ at }, () => { p.lathe([[0.001, 0], [0.14, 0], [0.27, 0.3], [0.22, 0.32], [0.001, 0.3]], { ...o, seg: 24 }); if (k === "Q") { p.radial(9, 0.235, () => p.sphere(0.05, { at: [0, 0.34, 0], ...o, seg: 9 })); p.sphere(0.1, { at: [0, 0.4, 0], ...PALE_GOLD, seg: 12 }); } else { p.box(0.08, 0.32, 0.07, { at: [0, 0.46, 0], ...PALE_GOLD, bevel: 0.02 }); p.box(0.24, 0.08, 0.07, { at: [0, 0.48, 0], ...PALE_GOLD, bevel: 0.02 }); } });
}, { solid: [0.8, 0.8] });

/** Plaster arcade for the wall above the cove, `w` long and 2.9 high: arches full of sky. */
defineProp("hotelArcade", (p, { w = 8, bay = 2 }) => {
  p.grounding = 0; p.shadow = false; const n = Math.round(w / bay); const plaster = { color: 0xb4b8c8, mat: "matte" };
  across(n, w, (x) => p.group({ at: [x, 0, 0.04] }, () => {
    p.sky(bay * 0.62, 1.5, { at: [0, 0.95, 0.01], horizon: 0.2, far: 5, eye: -x }); p.sky(0, 0, { round: bay * 0.31, at: [0, 1.7, 0.01], horizon: 0.2, far: 5, eye: -x });
    p.torus(bay * 0.33, 0.06, { at: [0, 1.7, 0.05], arc: Math.PI, ...plaster, seg: 24 }); p.mirror((s) => { p.block(0.12, 1.5, 0.14, { at: [s * bay * 0.33, 0.2, 0.05], ...plaster, bevel: 0.03, seg: 1 }); p.block(bay * 0.12, 2.8, 0.2, { at: [s * bay * 0.44, 0, 0.04], ...plaster, bevel: 0.03, seg: 1 }); });
    p.box(bay * 0.8, 0.09, 0.26, { at: [0, 0.18, 0.1], ...plaster, bevel: 0.03 });
  }));
  p.box(w, 0.16, 0.3, { at: [0, 2.78, 0.1], ...plaster, bevel: 0.05 });
});

/** Tall white wing chair, far too big on purpose. */
defineProp("hotelThrone", (p, { c = 0xece4d6, cushion = 0xb8b0a0, h = 2.1 }) => {
  p.mirror((s) => {
    for (const z of [-0.34, 0.36]) p.lathe([[0.001, 0], [0.04, 0], [0.03, 0.06], [0.055, 0.2], [0.001, 0.2]], { at: [s * 0.42, 0, z], ...GOLD, seg: 9 });
    p.capsule(0.1, 0.6, { at: [s * 0.46, 0.68, 0.06], rot: FLAT, color: c });
  });
  p.box(1.02, 0.24, 0.92, { at: [0, 0.31, 0], color: c, bevel: 0.07 });
  p.box(0.78, 0.2, 0.76, { at: [0, 0.48, 0.07], color: c, bevel: 0.08, seg: 3 });
  p.group({ at: [0, 0.4, -0.4], rot: [-0.07, 0, 0] }, () => {
    p.box(1, h - 0.5, 0.18, { at: [0, (h - 0.5) / 2, 0], color: c, bevel: 0.085, seg: 3 });
    p.capsule(0.1, 0.72, { at: [0, h - 0.48, 0.01], rot: ACROSS, color: c });
    for (let r = 0; r < 6; r += 1) across(4 - (r % 2), 0.88 - (r % 2) * 0.22, (x) => knob(p, x, 0.42 + r * 0.19, 0.09));
    p.mirror((s) => p.box(0.14, h * 0.46, 0.4, { at: [s * 0.46, h * 0.5, 0.18], rot: [0, s * -0.18, 0], color: c, bevel: 0.065, seg: 3 }));
  });
  pillow(p, 0, 0.74, -0.17, 0.48, 0.36, cushion, { rot: [-0.3, 0, 0] });
}, { solid: [1.1, 1] });

const onyx = (v) => (ctx, w, h) => {
  const rand = seeded(`onyx${v}`); const bend = (k) => (rand() - 0.5) * h * k;
  wash(ctx, w, h, [[0, "#f6dcae"], [0.5, "#fff0d2"], [1, "#e8b878"]], w);
  for (let k = 0; k < 16; k += 1) {
    const y = rand() * h;
    ctx.strokeStyle = `rgba(${150 + rand() * 60},${90 + rand() * 40},50,${0.12 + rand() * 0.3})`; ctx.lineWidth = 1 + rand() * 7;
    ctx.beginPath(); ctx.moveTo(-5, y); ctx.bezierCurveTo(w * 0.3, y + bend(0.8), w * 0.6, y + bend(0.8), w + 5, y + bend(0.5)); ctx.stroke();
  }
};

/** Glowing onyx bar with an arched back bar; `w` × 2.4, guests on +Z. */
defineProp("hotelOnyxBar", (p, { w = 7 }) => {
  const Z = 0.75; const n = Math.round(w / 1.15);
  p.block(w, 1, 0.6, { at: [0, 0, Z], color: 0xd0c6b8, mat: "gloss", bevel: 0.04 });
  across(n, w - 0.2, (x, i) => p.picture((w - 0.2) / n - 0.08, 0.7, { key: `onyx-${i % 3}`, at: [x, 0.52, Z + 0.312], res: 192, boost: 0.95, draw: onyx(i % 3) }));
  for (let i = 0; i <= n; i += 1) tile(p, 0.05, 0.84, 0.05, { at: [-(w - 0.2) / 2 + (i / n) * (w - 0.2), 0.5, Z + 0.31], ...PALE_GOLD });
  p.box(w + 0.16, 0.09, 0.84, { at: [0, 1.04, Z + 0.04], color: 0xe6e0d6, mat: "lacquer", bevel: 0.03 });
  p.box(w + 0.18, 0.025, 0.86, { at: [0, 0.985, Z + 0.04], ...PALE_GOLD, bevel: 0.008 });
  p.cyl(0.026, 0.026, w - 0.1, { at: [0, 0.14, Z + 0.46], rot: ACROSS, ...PALE_GOLD, seg: 8 });
  across(Math.round(w * 1.1), w - 1.2, (x, i) => glass(p, x, 1.085, Z + 0.16 - (i % 2) * 0.12, [0xffe0a0, 0xf4b0c0, 0xc8f0e4][i % 3]));
  p.mirror((s) => orchidPot(p, s * (w / 2 - 0.3), 1.085, Z, { h: 0.6 }));
  // Back bar: arched niches of bottles.
  p.group({ at: [0, 0, -0.95] }, () => {
    const arches = Math.round(w / 1.4); const aw = w / arches; const r = aw * 0.4;
    const niche = { color: 0xffdca8, mat: "glow", boost: 0.8 }; const tones = [0xf2c46a, 0xc8dcd8, 0xe89a6a, 0xf4ecd8, 0x9ac0c8, 0xd8b0c0];
    p.block(w, 2.5, 0.16, { at: [0, 0, -0.1], color: 0xc8c0b4, mat: "gloss", bevel: 0.03 });
    p.block(w, 0.8, 0.4, { at: [0, 0, 0.05], color: 0xd6cec0, mat: "gloss", bevel: 0.03 });
    across(arches, w, (ax, i) => p.group({ at: [ax, 0, 0] }, () => {
      tile(p, r * 2, 0.92, 0.02, { at: [0, 1.26, 0], ...niche });
      p.cyl(r, r, 0.02, { at: [0, 1.72, 0], rot: FLAT, ...niche, seg: 28 });
      p.torus(r + 0.02, 0.035, { at: [0, 1.72, 0.02], arc: Math.PI, ...PALE_GOLD, seg: 24 });
      p.mirror((s) => tile(p, 0.06, 0.92, 0.07, { at: [s * (r + 0.02), 1.26, 0.02], ...PALE_GOLD }));
      tile(p, r * 2, 0.03, 0.2, { at: [0, 1.325, 0.1], ...PALE_GOLD });
      for (const y of [0.82, 1.34]) across(6, r * 1.8, (x, k) => bottle(p, x, y, 0.12, 0.2 + p.rand() * 0.12, tones[(k * 5 + i + (y > 1 ? 1 : 0)) % 6]));
    }));
    p.box(w + 0.12, 0.12, 0.3, { at: [0, 2.52, -0.04], color: 0xe0d8ca, mat: "gloss", bevel: 0.035 });
    p.box(w + 0.14, 0.025, 0.32, { at: [0, 2.45, -0.04], ...PALE_GOLD, bevel: 0.006 });
  });
  for (const x of [-0.28, 0.28]) p.light({ at: [x * w, 2.95, 1.5], color: 0xffe0b0, intensity: 6, distance: 6, halo: 0 });
  p.halo({ at: [0, 0.6, 1.5], color: 0xffd090, size: 5, alpha: 0.14 });
}, { solid: [7, 2.4] });

/** A cluster of tall brass candlesticks. */
defineProp("hotelCandles", (p, { n = 7, spread = 0.5, tall = 1.3 }) => {
  for (let i = 0; i < n; i += 1) {
    const r = Math.sqrt(i / n) * spread; const h = tall * (0.95 - (i / n) * 0.75); const x = Math.cos(i * 2.4) * r; const z = Math.sin(i * 2.4) * r;
    p.lathe([[0.001, 0], [0.11, 0], [0.11, 0.02], [0.035, 0.06], [0.02, 0.12], [0.034, h * 0.5], [0.016, h * 0.6], [0.02, h - 0.05], [0.075, h - 0.01], [0.075, h], [0.001, h]], { at: [x, 0, z], color: i % 3 ? PAL.gold : 0xd8d0c4, mat: "metal", seg: 12 });
    candle(p, x, h, z, 0.16 + (i % 3) * 0.07, 0.048);
  }
  p.halo({ at: [0, tall * 0.85, 0.1], color: 0xffb868, size: 2.6, alpha: 0.32, flicker: 0.06 });
}, { solid: [0.9, 0.9] });

/** The curios themselves, one builder each, sitting on y 0. */
const CURIOS = [
  (p) => { const bone = 0xf0e8d6; p.sphere(0.12, { at: [0, 0.17, 0], color: bone, seg: 14 }); p.box(0.12, 0.08, 0.12, { at: [0, 0.06, 0.04], color: bone, bevel: 0.03 }); p.mirror((s) => p.sphere(0.03, { at: [s * 0.045, 0.17, 0.105], color: 0x1a1418, seg: 7 })); },
  (p) => { p.box(0.28, 0.14, 0.2, { at: [0, 0.07, 0], color: 0x7a2038, mat: "lacquer", bevel: 0.03 }); p.cone(0.05, 0.13, { at: [0, 0.21, 0], color: 0xf6c0d0, seg: 10 }); p.sphere(0.03, { at: [0, 0.3, 0], color: 0xf2cfae, seg: 8 }); },
  (p) => { for (let k = -3; k <= 3; k += 1) p.capsule(0.018, 0.18 + (k % 2) * 0.05, { at: [k * 0.035, 0.13, 0], rot: [0, 0, -k * 0.25], color: 0xff6a5a, seg: 6 }); },
  (p) => { const blue = { color: 0x2f7fa0, mat: "gloss" }; p.sphere(0.12, { at: [0, 0.12, 0], scale: [1.1, 0.9, 1], ...blue, seg: 14 }); p.tube([[0.1, 0.1, 0], [0.18, 0.14, 0], [0.2, 0.22, 0]], 0.022, blue); knob(p, 0, 0.24, 0); },
  (p) => { for (const [x, z, r] of [[-0.07, 0.03, 0.3], [0.08, -0.03, 0.9]]) p.box(0.12, 0.12, 0.12, { at: [x, 0.06, z], rot: [0, r, 0], color: 0xd8203a, mat: "lacquer", bevel: 0.02 }); },
  (p) => p.lathe([[0.001, 0], [0.09, 0], [0.07, 0.05], [0.1, 0.14], [0.05, 0.22], [0.07, 0.28], [0.03, 0.36], [0.001, 0.4]], { ...GOLD, seg: 14 }),
  (p) => { p.cyl(0.1, 0.12, 0.06, { at: [0, 0.03, 0], color: 0x3a2018, mat: "gloss", seg: 16 }); p.sphere(0.12, { at: [0, 0.17, 0], color: 0xbfe8ff, mat: "gloss", seg: 16 }); p.cone(0.05, 0.12, { at: [0, 0.32, 0], ...GOLD, seg: 4 }); },
  (p) => p.lathe([[0.001, 0], [0.09, 0], [0.09, 0.02], [0.07, 0.05], [0.012, 0.18], [0.07, 0.31], [0.09, 0.34], [0.09, 0.36], [0.001, 0.36]], { color: 0xf2d49a, mat: "gloss", seg: 14 }),
  (p) => { for (let k = 0; k < 6; k += 1) p.torus(0.1 - k * 0.015, 0.03 - k * 0.003, { at: [k * 0.026, 0.1 + k * 0.016, 0], rot: [0, 1.2, 0], color: k % 2 ? 0xf4c8a8 : 0xf8e8d8, mat: "gloss", seg: 12, tubeSeg: 5 }); },
  (p) => { for (let k = 0; k < 3; k += 1) slab(p, 0.24, 0.05, 0.18, { at: [0, 0.025 + k * 0.052, 0], rot: [0, k * 0.25, 0], color: [0x2a4a3a, 0x7a2038, 0xc8983a][k] }); },
  (p) => { for (let k = -2; k <= 2; k += 1) p.cone(0.035, 0.32 - Math.abs(k) * 0.07, { at: [k * 0.045, 0.1, 0], rot: [0, 0, -k * 0.22], color: 0xc89aff, mat: "gloss", seg: 5 }); },
  (p) => { p.sphere(0.12, { at: [0, 0.18, 0], scale: [0.85, 1.25, 0.4], color: 0xf2ece0, mat: "gloss", seg: 12 }); p.mirror((s) => p.sphere(0.022, { at: [s * 0.04, 0.2, 0.05], color: 0x1a1418, seg: 6 })); },
  (p) => { p.torus(0.12, 0.02, { at: [0, 0.18, 0], ...GOLD, seg: 22 }); p.sphere(0.07, { at: [0, 0.18, 0], color: 0xff8ab0, mat: "glow", boost: 1.1, seg: 12 }); },
  (p) => { p.sphere(0.08, { at: [0, 0.1, -0.02], scale: [0.8, 1.1, 1], ...GOLD, seg: 10 }); p.sphere(0.06, { at: [0, 0.22, 0.03], ...GOLD, seg: 10 }); },
  (p) => { const red = { color: 0xd8203a, mat: "lacquer" }; p.box(0.05, 0.26, 0.05, { at: [0.03, 0.14, 0], rot: [0, 0, -0.3], ...red }); p.box(0.18, 0.05, 0.05, { at: [0, 0.27, 0], ...red }); },
];

/** Lit cabinet of small mysteries. */
defineProp("hotelCurio", (p, { w = 2.6 }) => {
  const white = { color: 0xd8d0c2, mat: "gloss" };
  p.block(w, 0.5, 0.66, { ...white, bevel: 0.04 });
  p.mirror((s) => drawer(p, s * w * 0.245, 0.27, 0.33, w / 2 - 0.12, 0.34, 0xe6dfd2));
  p.grounding = 0;
  tile(p, w - 0.1, 1.72, 0.03, { at: [0, 1.36, -0.27], color: 0x103c48, grad: 0x3aa49e, mat: "glow", boost: 0.65 });
  for (let i = 0; i <= 3; i += 1) p.block(0.07, 1.8, 0.08, { at: [-w / 2 + 0.04 + (i / 3) * (w - 0.08), 0.5, 0.27], ...PALE_GOLD, bevel: 0.015, seg: 1 });
  p.mirror((s) => p.block(0.07, 1.8, 0.62, { at: [s * (w / 2 - 0.035), 0.5, 0], ...white, bevel: 0.015 }));
  [0.52, 1.1, 1.68].forEach((y, r) => {
    tile(p, w - 0.12, 0.03, 0.5, { at: [0, y, 0], color: 0xe8fffa, mat: "gloss" });
    across(5, w - 0.1, (x, i) => p.group({ at: [x, y + 0.015, 0.05] }, () => CURIOS[r * 5 + i](p)));
  });
  p.box(w + 0.1, 0.16, 0.74, { at: [0, 2.36, 0], color: 0xe0d8ca, mat: "gloss", bevel: 0.05 });
  p.box(w + 0.12, 0.03, 0.76, { at: [0, 2.28, 0], ...PALE_GOLD, bevel: 0.008 });
  p.extrude([[-0.6, 0], [0.6, 0], [0.3, 0.16], [0, 0.24], [-0.3, 0.16]], 0.2, { at: [0, 2.44, 0], ...PALE_GOLD, bevel: 0.02 });
  strip(p, w - 0.2, 0.02, 0.03, [0, 2.24, 0.2], 0xfff0d0, 1.7);
  tile(p, w - 0.1, 1.72, 0.015, { at: [0, 1.38, 0.29], color: 0x2c6a6c, mat: "glass" });
  p.light({ at: [0, 1.6, 1.1], color: 0x8ff0e8, intensity: 3.5, distance: 5, halo: 3.4, haloAlpha: 0.1 });
}, { solid: [2.6, 0.8] });

/** White marble chimneypiece filled with candles instead of a fire, under a sunburst mirror. */
defineProp("hotelCandleHearth", (p, { w = 2.6 }) => {
  const marble = { color: 0xdcd4c6, mat: "gloss", bevel: 0.03 };
  p.mirror((s) => {
    p.block(0.42, 1.3, 0.42, { at: [s * (w / 2 - 0.21), 0, 0], ...marble });
    slab(p, 0.26, 0.94, 0.03, { at: [s * (w / 2 - 0.21), 0.66, 0.215], color: 0xc8c0b0, mat: "gloss" });
    orchidPot(p, s * (w / 2 - 0.1), 1.43, 0.02);
  });
  p.block(w, 0.34, 0.42, { at: [0, 1, 0], ...marble });
  p.box(w + 0.24, 0.1, 0.58, { at: [0, 1.38, 0.03], ...marble });
  p.block(w + 0.1, 0.07, 0.9, { at: [0, 0, 0.2], color: 0xb8b0a2, mat: "gloss", bevel: 0.02 });
  tile(p, w - 0.84, 1, 0.04, { at: [0, 0.52, -0.15], color: 0x4a1c10, grad: 0x1c0c0c, mat: "glow", boost: 0.8 });
  across(19, w - 1, (x, i) => { const row = (i * 2) % 3; candle(p, x, 0.07, 0.24 - row * 0.15, 0.12 + row * 0.13 + ((i * 5) % 4) * 0.04, 0.05); });
  p.torus(0.52, 0.055, { at: [0, 2.06, -0.12], ...PALE_GOLD, seg: 40 });
  p.cyl(0.51, 0.51, 0.03, { at: [0, 2.06, -0.14], rot: FLAT, color: 0xc0ccd2, mat: "metal", seg: 36 });
  for (let i = 0; i < 20; i += 1) { const a = (i / 20) * TAU; p.cone(0.04, 0.18, { at: [Math.sin(a) * 0.65, 2.06 + Math.cos(a) * 0.65, -0.12], rot: [0, 0, -a], ...PALE_GOLD, seg: 5 }); }
  p.light({ at: [0, 0.9, 1.1], color: 0xff9a4a, intensity: 6, distance: 5, halo: 3, haloAlpha: 0.32 });
}, { solid: [2.8, 0.9] });

/** Daybed under a white canopy frame with tied curtains. */
defineProp("hotelDaybed", (p, { c = 0xe8e0d2, low = false }) => {
  const top = low ? 1.5 : 2.3;
  p.box(2, 0.24, 1.5, { at: [0, 0.22, 0], color: 0xb8a888, mat: "gloss", bevel: 0.04 });
  p.box(1.92, 0.26, 1.42, { at: [0, 0.44, 0], color: c, mat: "fabric", bevel: 0.1, seg: 3 });
  p.mirror((s) => {
    p.capsule(0.13, 1, { at: [s * 0.8, 0.68, 0], rot: FLAT, color: 0xd0c6b4 });
    for (const z of [-0.72, 0.72]) {
      p.block(0.08, top, 0.08, { at: [s, 0, z], ...PALE_GOLD, bevel: 0.015, seg: 1 });
      drape(p, s * 0.92, 0.32, top - 0.1, z, LINEN, 4);
      p.box(0.38, 0.07, 0.2, { at: [s * 0.92, top * 0.45, z + 0.02], ...GOLD, mat: "satin", bevel: 0.03 });
    }
    slab(p, 2.08, 0.07, 0.08, { at: [0, top, s * 0.72], ...PALE_GOLD });
    slab(p, 0.08, 0.07, 1.5, { at: [s, top, 0], ...PALE_GOLD });
  });
  for (const x of [-0.45, 0, 0.45]) pillow(p, x, 0.74, -0.42, 0.48, 0.42, x ? LINEN : 0xa8b0b0, { rot: [-0.35, 0, 0] });
  p.box(0.5, 0.04, 1.44, { at: [0.35, 0.58, 0.02], color: 0xb0b8b8, mat: "fabric", bevel: 0.015 });
}, { solid: [2.2, 1.6] });

/** Long lacquer table, candelabra down the middle, no two chairs alike. */
defineProp("hotelLongTable", (p, { w = 4.4 }) => {
  const ivory = 0xe2dbce;
  p.box(w, 0.09, 1, { at: [0, 0.74, 0], color: ivory, mat: "lacquer", bevel: 0.03 });
  p.box(w + 0.04, 0.025, 1.04, { at: [0, 0.69, 0], ...PALE_GOLD, bevel: 0.008 });
  p.mirror((s) => {
    for (const z of [-0.36, 0.36]) p.lathe([[0.001, 0], [0.05, 0], [0.035, 0.05], [0.07, 0.4], [0.045, 0.5], [0.075, 0.68], [0.001, 0.68]], { at: [s * (w / 2 - 0.25), 0, z], color: ivory, mat: "gloss", seg: 12 });
    p.group({ at: [s * w * 0.27, 0.785, 0] }, () => {
      p.lathe([[0.001, 0], [0.12, 0], [0.12, 0.02], [0.03, 0.06], [0.04, 0.3], [0.02, 0.36], [0.001, 0.36]], { ...GOLD, seg: 14 });
      for (let i = -2; i <= 2; i += 1) {
        if (i) p.tube([[0, 0.2, 0], [i * 0.07, 0.14, 0], [i * 0.13, 0.22, 0], [i * 0.13, 0.34, 0]], 0.011, { ...GOLD, seg: 5, steps: 9 });
        candle(p, i * 0.13, i ? 0.34 : 0.38, 0, 0.18, 0.026);
      }
      p.halo({ at: [0, 0.6, 0], color: 0xffb868, size: 1.8, alpha: 0.3, flicker: 0.06 });
    });
    across(4, w - 0.4, (x, i) => {
      p.cyl(0.13, 0.11, 0.012, { at: [x, 0.792, s * 0.3], color: 0xffffff, mat: "gloss", seg: 16 });
      p.cyl(0.03, 0.026, 0.1, { at: [x + 0.17, 0.835, s * 0.22], color: 0xdff0f4, mat: "gloss", seg: 8 });
      chair(p, x, s * 0.78, s > 0 ? 0 : Math.PI, [ivory, 0x8a9498, 0xc8a878, 0x4a4650][(i + (s > 0 ? 0 : 2)) % 4], i % 2 ? PAL.gold : 0xd8d0c4);
    });
  });
  orchidPot(p, 0, 0.785, 0, { h: 0.6, stems: 5, r: 0.13 });
}, { solid: [4.4, 1.8] });

/** The Delano carpet: pale filigree that never repeats, `w` × `d`. */
defineProp("hotelEndlessCarpet", (p, { w = 13, d = 13 }) => {
  p.shadow = false;
  p.picture(w, d, {
    key: `endless-${w}-${d}`, at: [0, 0.016, 0], rot: [-Math.PI / 2, 0, 0], res: 1280, lit: true, finish: { roughness: 0.97 },
    draw: (ctx, cw, ch) => {
      // Incommensurable frequencies: the flow field has no period to find.
      const field = (x, y) => Math.sin(x * 2.3 + Math.sin(y * 1.618) * 1.4) + Math.sin(y * 2.71 + Math.cos(x * 1.414) * 1.7) + Math.sin((x + y) * 1.732);
      const rand = seeded("endless"); const inks = ["rgba(236,234,226,0.75)", "rgba(126,136,142,0.55)", "rgba(200,170,110,0.6)", "rgba(236,234,226,0.5)"];
      ctx.fillStyle = "#a4a8a9"; ctx.fillRect(0, 0, cw, ch);
      for (let i = 0; i < 900; i += 1) {
        let x = rand() * 8; let y = rand() * 8;
        ctx.strokeStyle = inks[i % 4]; ctx.lineWidth = 1.2 + (i % 3) * 1.1; ctx.beginPath();
        for (let s = 0; s < 46; s += 1) { ctx.lineTo((x / 8) * cw, (y / 8) * ch); const a = field(x, y) * 1.25; x += Math.cos(a) * 0.035; y += Math.sin(a) * 0.035; }
        ctx.stroke();
      }
      for (const [m, line, color] of [[0.012, 0.012, "#e8e2d4"], [0.025, 0.003, "#c8a45c"]]) { ctx.strokeStyle = color; ctx.lineWidth = cw * line; ctx.strokeRect(cw * m, cw * m, cw * (1 - m * 2), ch - cw * m * 2); }
    },
  });
});

/** Oversized floor lamp. */
defineProp("hotelGiantLamp", (p, { h = 2.3, c = 0xffe4bc }) => {
  p.lathe([[0.001, 0], [0.3, 0], [0.3, 0.04], [0.1, 0.12], [0.06, 0.3], [0.13, 0.5], [0.05, 0.72], [0.035, h * 0.6], [0.09, h * 0.64], [0.02, h * 0.7], [0.001, h * 0.7]], { color: 0xdcd4c6, mat: "gloss", seg: 22 });
  p.cyl(0.38, 0.56, h * 0.32, { at: [0, h * 0.84, 0], color: c, mat: "glow", boost: 0.9, seg: 32 });
  ring(p, 0.3, 0.03); ring(p, 0.56, h * 0.68, 0.015); ring(p, 0.38, h, 0.012);
  p.light({ at: [0, 2.9, 0.5], color: 0xffdcae, intensity: 5, distance: 5, halo: 0 });
  p.halo({ at: [0, h * 0.8, 0], color: 0xffd8a0, size: 3.2, alpha: 0.24 });
}, { solid: [0.8, 0.8] });

/** A tall pot of orchids. */
defineProp("hotelOrchids", (p, { c = 0xf8f2f8, lip = 0xd0407c, pot = 0xd8d0c2 }) => {
  p.lathe([[0.001, 0], [0.2, 0], [0.24, 0.05], [0.34, 0.5], [0.36, 0.62], [0.31, 0.62], [0.001, 0.56]], { color: pot, mat: "gloss", seg: 26 });
  ring(p, 0.35, 0.61, 0.018);
  leaves(p, 8, 0.52, { at: [0, 0.6, 0], width: 0.1, lift: 1.05 });
  p.radial(8, 0.12, (i) => orchid(p, 0, 0.6, 0, { h: 0.72 + (i % 3) * 0.12, reach: 0.32, c, lip, n: 7, s: 1.1 }));
}, { solid: [0.8, 0.8] });

// ─── The spa ───────────────────────────────────────────────────────────────

/** Ring of river stone to walk through, lit along its inner edge and hung with vines. */
defineProp("hotelMoonGate", (p, { r = 1.9, y = 1.0 }) => {
  p.grounding = 0.2;
  for (let i = 0; i < 34; i += 1) {
    const a = (i / 34) * TAU; if (y + Math.cos(a) * r < -0.3) continue;
    p.group({ at: [Math.sin(a) * r, y + Math.cos(a) * r, 0], rot: [0, 0, -a] }, () => p.box(0.36, 0.42 + (i % 3) * 0.04, 0.5 + (i % 2) * 0.05, { color: [0x7c8a80, 0x95a296, 0x68766e][i % 3], mat: "satin", bevel: 0.05, seg: 1 }));
  }
  p.torus(r - 0.23, 0.028, { at: [0, y, 0.12], color: 0xffcf90, mat: "glow", boost: 1.7, seg: 60, tubeSeg: 5 }); p.torus(r + 0.24, 0.03, { at: [0, y, 0.2], ...GOLD, seg: 60, tubeSeg: 6 });
  for (let i = 0; i < 17; i += 1) { const a = -0.95 + i * 0.12; vine(p, Math.sin(a) * (r + 0.1), y + Math.cos(a) * (r + 0.1), 0.26, 0.5 + p.rand() * 0.9); }
  leaves(p, 9, 0.7, { at: [-0.8, y + r - 0.1, 0.05], width: 0.12 }); leaves(p, 9, 0.8, { at: [0.5, y + r + 0.1, 0.05], width: 0.13 }); orchid(p, -0.3, y + r + 0.15, 0.1, { h: 0.45, c: 0xf6eef6 }); orchid(p, 0.9, y + r - 0.2, 0.1, { h: 0.45, c: 0xf29ac0 });
  p.light({ at: [0, y + r - 0.5, 0.8], color: 0xffc888, intensity: 7, distance: 6, halo: 4.4, haloAlpha: 0.2 });
});

/** One trailing stem of leaves, hanging down from its point. */
function vine(p, x, y, z, len) {
  const n = Math.max(3, Math.round(len / 0.15)); const lean = p.rand() * 6; const sway = (i) => x + Math.sin(i * 0.6 + lean) * 0.05;
  p.tube([[x, y, z], [sway(n / 2), y - len / 2, z + 0.03], [sway(n), y - len, z]], 0.008, { color: 0x2c5a34, seg: 3, steps: 5 });
  for (let i = 0; i < n; i += 1) {
    const s = i % 2 ? 1 : -1; const k = 1.9 - (i / n) * 0.8;
    blade(p, [[0.05 * k, 0.05 * k], [0.14 * k, 0.012], [0, 0], [0.05 * k, -0.045 * k]], { at: [sway(i), y - i * 0.15, z + 0.03 + p.rand() * 0.06], rot: [0.5, s > 0 ? 0.3 : Math.PI - 0.3, s * -0.5], color: [0x3f8a4c, 0x57a45c, 0x2f7a48][(i + n) % 3], grad: PAL.leaf });
  }
}
/** Greenery spilling from a teak trough high on a wall, `w` wide, falling `h`. Hang it by its `y`. */
defineProp("hotelHangingGarden", (p, { w = 4, h = 2.2 }) => {
  p.grounding = 0; p.shadow = false;
  slab(p, w, 0.26, 0.4, { at: [0, 0, 0.22], color: 0x6a4a2c, bevel: 0.03 }); strip(p, w - 0.1, 0.03, 0.03, [0, -0.15, 0.1], 0xffcf8a, 1.4);
  across(Math.round(w * 3.6), w - 0.1, (x, i) => vine(p, x, -0.02, 0.34 + (i % 3) * 0.06, h * (0.35 + p.rand() * 0.65)));
  across(Math.round(w * 1.2), w, (x, i) => leaves(p, 8, 0.7 + (i % 2) * 0.25, { at: [x, 0.1, 0.25], width: 0.13, turn: i, light: i % 2 ? PAL.leafLight : 0x3f9a58 }));
  p.halo({ at: [0, -0.5, 0.5], color: 0xffd8a0, size: w * 0.8, alpha: 0.12 });
});

/** Lotus candles adrift over a `w` × `d` patch of water. */
defineProp("hotelLotusLights", (p, { w = 4, d = 7, n = 8, c = 0xffb8c8 }) => {
  p.grounding = 0; p.shadow = false;
  for (const [from, k, s] of [[0, 1, 0.11], [1, -1, 0.08]]) p.move({}, (m) => {
    for (let i = from; i < n; i += 2) {
      const x = (m.rand() - 0.5) * w * 0.8; const z = ((i + 0.5) / n - 0.5) * d * 0.88;
      m.group({ at: [x, 0, z] }, () => { m.disc(0.2, { at: [0, 0.005, 0], color: 0x3f8a52, mat: "gloss", seg: 12 }); for (const [q, r, tilt, col] of [[7, 0.09, 0.9, c], [5, 0.05, 0.45, 0xffe6ea]]) m.radial(q, r, () => m.sphere(0.07, { at: [0, 0.05, 0], rot: [tilt, 0, 0], scale: [0.5, 1.2, 0.25], color: col, mat: "glow", boost: 0.62, seg: 6 })); m.sphere(0.03, { at: [0, 0.11, 0], scale: [0.8, 1.8, 0.8], color: 0xffc060, mat: "glow", boost: 2.2, seg: 6 }); m.halo({ at: [0, 0.16, 0], color: 0xffb060, size: 0.75, alpha: 0.7 }); });
    }
  }, (o, t) => { o.position.set(Math.sin(t * s) * 0.3 * k, Math.sin(t * 1.1 + from) * 0.012, Math.cos(t * s * 0.8) * 0.3); });
});

/** Warm vapour climbing off water, `w` × `d`. */
defineProp("hotelVapour", (p, { w = 4, d = 6, c = 0xe8f4ec, n = 10, a = 0.09 }) => {
  for (const o of [0, 0.5]) p.move({}, (m) => { for (let i = 0; i < n; i += 1) m.halo({ at: [(m.rand() - 0.5) * w, m.rand() * 0.8, (m.rand() - 0.5) * d], color: c, size: 1.4 + m.rand() * 1.2, alpha: a }); }, (q, t) => { q.position.set(Math.sin(t * 0.3 + o * 6) * 0.35, 0.35 + Math.sin(t * 0.37 + o * 9) * 0.3, 0); q.rotation.y = Math.sin(t * 0.16 + o * 5) * 0.35; });
});

/** Tiled steam room behind a glass front, `w` × 3: warm benches, hot stones and vapour. */
defineProp("hotelSteamRoom", (p, { w = 5 }) => {
  const h = 2.35; const teak = { color: TEAK, mat: "gloss" }; const tiled = { color: 0x5a7c74, grad: 0x9cc4b4, mat: "gloss" }; const warm = 0xffb060;
  p.block(w, 0.12, 3, { color: 0x6a7a70, mat: "gloss", bevel: 0.03 });
  tile(p, w, h, 0.12, { at: [0, h / 2, -1.42], ...tiled });
  p.mirror((s) => tile(p, 0.12, h, 2.9, { at: [s * (w / 2 - 0.06), h / 2, 0], ...tiled }));
  for (let r = 1; r < 8; r += 1) tile(p, w - 0.24, 0.012, 0.012, { at: [0, r * 0.28, -1.355], color: 0x46655e });
  across(11, w, (x) => tile(p, 0.012, h, 0.012, { at: [x, h / 2, -1.355], color: 0x46655e }));
  // Two tiers of benches with light under each lip.
  p.box(w - 0.24, 0.5, 0.9, { at: [0, 0.37, -0.92], color: 0xb08a58, bevel: 0.03 });
  p.box(w - 0.24, 0.45, 0.44, { at: [0, 0.82, -1.14], color: 0xa07a4a, bevel: 0.03 });
  across(14, w - 0.5, (x) => tile(p, 0.02, 0.012, 0.42, { at: [x, 0.626, -0.69], color: 0x6a4c2a }));
  strip(p, w - 0.3, 0.03, 0.03, [0, 0.16, -0.45], warm, 1.5);
  strip(p, w - 0.3, 0.03, 0.03, [0, 0.6, -0.905], warm, 1.3);
  folded(p, -1.5, 0.62, -0.68, 0.5, 0.38, 2, [LINEN]);
  folded(p, 1.2, 0.62, -0.68, 0.5, 0.38, 2, [0x9fd0bc]);
  p.group({ at: [w * 0.28, 0.12, 0.1] }, () => {
    p.block(0.7, 0.5, 0.6, { color: 0x4a3a30, bevel: 0.05 });
    for (let i = 0; i < 14; i += 1) {
      const r = Math.sqrt(i / 14) * 0.22; const hot = i % 3 === 0;
      p.blobby(0.1, { at: [Math.cos(i * 2.4) * r, 0.55 + (i < 5 ? 0.09 : 0), Math.sin(i * 2.4) * r], color: hot ? 0xff7a3a : 0x6a625c, mat: hot ? "glow" : "matte", boost: 0.9 });
    }
  });
  // Front: teak frame, two panes and the door standing ajar.
  for (const x of [-w / 2 + 0.06, -0.55, 0.55, w / 2 - 0.06]) p.block(0.12, h, 0.14, { at: [x, 0, 1.42], ...teak, bevel: 0.02 });
  p.mirror((s) => {
    p.box(0.14, 0.14, 2.9, { at: [s * (w / 2 - 0.06), h + 0.02, 0], ...teak, bevel: 0.03 });
    p.box(w + 0.1, 0.16, 0.2, { at: [0, h + 0.02, s * 1.42], ...teak, bevel: 0.03 });
    tile(p, w / 2 - 0.66, h - 0.1, 0.02, { at: [s * (w / 4 + 0.25), h / 2, 1.42], color: 0xd0fff0, mat: "glass" });
  });
  p.group({ at: [-0.48, 0, 1.44], rot: [0, -0.75, 0] }, () => {
    tile(p, 0.98, h - 0.12, 0.025, { at: [0.5, h / 2, 0], color: 0xe0fff4, mat: "glass" });
    p.capsule(0.02, 0.5, { at: [0.88, 1.1, 0.05], ...GOLD, seg: 7 });
    for (const y of [0.1, h - 0.1]) slab(p, 1, 0.05, 0.05, { at: [0.5, y, 0], ...teak });
  });
  for (let i = 0; i < 14; i += 1) p.halo({ at: [(p.rand() - 0.5) * (w - 1), 0.7 + p.rand() * 1.5, -1 + p.rand() * 2.1], color: 0xd8fff0, size: 2.2 + p.rand() * 1.4, alpha: 0.1 });
  p.light({ at: [0, 1.9, 0.2], color: 0xffd0a0, intensity: 6, distance: 5.5, halo: 0 });
}, { solid: [5, 3] });

/** Slate wall with water running down it into a pebble trough, `w` wide. */
defineProp("hotelWaterWall", (p, { w = 6, h = 2.9 }) => {
  const kerb = { color: 0x8a948c, bevel: 0.03 }; const n = Math.round(w * 1.4); const falls = Math.round(w / 1.5);
  p.block(w, h, 0.24, { at: [0, 0, -0.16], color: 0x2c3a3c, mat: "gloss", bevel: 0.03 });
  // Riven slate: every stone leans its own way, so the wet faces catch the light in turn.
  for (let r = 0; r < 9; r += 1) across(n, w, (x) => tile(p, (w / n) * (0.86 + p.rand() * 0.2), 0.27, 0.05 + p.rand() * 0.06, {
    at: [x + (r % 2 ? 0.05 : -0.05), 0.42 + r * 0.29, -0.03], rot: [(p.rand() - 0.5) * 0.16, (p.rand() - 0.5) * 0.1, 0], color: [0x46585a, 0x3a4a4e, 0x546a68][Math.floor(p.rand() * 3)], mat: "gloss",
  }));
  across(falls, w, (x) => cascade(p, x, 0.22, 0.09, w / falls - 0.42, h - 0.42, { c: 0xa8e8dc, deep: 0x3a8a8c, boost: 0.5, speed: 0.7 }));
  p.box(w + 0.1, 0.16, 0.44, { at: [0, h - 0.06, 0], color: 0xb08a58, bevel: 0.03 });
  strip(p, w - 0.1, 0.03, 0.03, [0, h - 0.16, 0.17], 0xc8fff0, 1.5);
  p.block(w, 0.3, 0.14, { at: [0, 0, 0.5], ...kerb });
  p.mirror((s) => p.block(0.14, 0.3, 0.6, { at: [s * (w / 2 - 0.07), 0, 0.25], ...kerb }));
  tile(p, w - 0.2, 0.1, 0.5, { at: [0, 0.18, 0.2], color: 0x2a8a90, mat: "glow", boost: 0.5 });
  across(Math.round(w * 7), w - 0.4, (x, i) => p.sphere(0.06, { at: [x, 0.24, 0.12 + p.rand() * 0.3], scale: [1.3, 0.6, 1], color: [0xd8d0c0, 0x8a8a84, 0x5a625e][i % 3], mat: "gloss", seg: 7 }));
  for (const s of [-0.3, 0.3]) p.light({ at: [s * w, 2.95, 1.2], color: 0xa8f0e0, intensity: 6, distance: 5.5, halo: 3, haloAlpha: 0.14 });
}, { solid: [6, 1] });

/** Treatment table made up with towels, hot stones and an orchid. Head on -Z. */
defineProp("hotelMassageTable", (p, { c = 0x9cc0aa }) => {
  const teak = { color: TEAK, mat: "gloss" };
  p.mirror((s) => {
    for (const z of [-0.62, 0.62]) p.block(0.09, 0.58, 0.09, { at: [s * 0.32, 0, z], ...teak, bevel: 0.02, seg: 1 });
    p.box(0.03, 0.28, 0.9, { at: [s * 0.445, 0.65, 0.42], color: c, mat: "fabric", bevel: 0.01 });
  });
  p.box(0.8, 0.06, 1.6, { at: [0, 0.24, 0], ...teak, bevel: 0.015 });
  p.box(0.86, 0.08, 1.92, { at: [0, 0.6, 0], ...teak, bevel: 0.025 });
  p.box(0.82, 0.15, 1.88, { at: [0, 0.7, 0], color: LINEN, mat: "fabric", bevel: 0.065, seg: 3 });
  p.box(0.9, 0.04, 0.9, { at: [0, 0.775, 0.42], color: c, mat: "fabric", bevel: 0.018 });
  p.torus(0.13, 0.055, { at: [0, 0.77, -0.98], rot: FLAT, color: LINEN, mat: "fabric", seg: 20 });
  towelRoll(p, 0, 0.86, -0.62, LINEN, { r: 0.075, len: 0.5, rot: ACROSS });
  for (let i = 0; i < 4; i += 1) p.sphere(0.055 - i * 0.006, { at: [0, 0.83, i * 0.16], scale: [1.3, 0.55, 1.1], color: 0x3a3a40, mat: "gloss", seg: 10 });
  folded(p, 0, 0.27, 0.3, 0.5, 0.3, 3, [LINEN, c]);
  p.lathe([[0.001, 0], [0.09, 0], [0.15, 0.09], [0.13, 0.09], [0.001, 0.04]], { at: [0, 0.27, -0.3], ...GOLD, seg: 16 });
  orchid(p, 0.2, 0.8, 0.7, { h: 0.2, n: 3, turn: -0.6 });
}, { solid: [1, 2] });

/** Teak relaxation lounger; feet toward +Z. */
defineProp("hotelLounger", (p, { c = 0xe8e0cc, towel = 0x7ab4a4 }) => {
  const teak = { color: TEAK, mat: "gloss" }; const pad = { color: c, mat: "fabric", bevel: 0.05, seg: 3 };
  p.mirror((s) => {
    for (const z of [-0.5, 0.75]) p.block(0.07, 0.28, 0.07, { at: [s * 0.32, 0, z], ...teak, bevel: 0.015, seg: 1 });
    p.box(0.07, 0.08, 1.8, { at: [s * 0.35, 0.3, 0.05], ...teak, bevel: 0.02 });
  });
  p.box(0.68, 0.12, 1.2, { at: [0, 0.39, 0.32], ...pad });
  p.box(0.68, 0.12, 0.8, { at: [0, 0.62, -0.55], rot: [0.62, 0, 0], ...pad });
  p.box(0.72, 0.05, 0.78, { at: [0, 0.55, -0.6], rot: [0.62, 0, 0], ...teak, bevel: 0.015 });
  p.capsule(0.085, 0.34, { at: [0, 0.85, -0.74], rot: ACROSS, color: towel, mat: "fabric" });
  p.box(0.7, 0.03, 0.34, { at: [0, 0.465, 0.66], color: towel, mat: "fabric", bevel: 0.012 });
  towelRoll(p, 0, 0.53, 0.34, LINEN, { r: 0.065, len: 0.4, rot: ACROSS });
}, { solid: [0.9, 1.9] });

/** Robes on brass hooks with slippers lined up below, against a teak board. */
defineProp("hotelRobeRack", (p, { w = 2.4 }) => {
  const teak = { color: TEAK, mat: "gloss", bevel: 0.02 };
  p.box(w, 0.3, 0.06, { at: [0, 1.78, 0.03], ...teak });
  p.box(w, 0.06, 0.42, { at: [0, 0.42, 0.24], ...teak });
  p.mirror((s) => p.block(0.08, 0.4, 0.36, { at: [s * (w / 2 - 0.15), 0, 0.24], ...teak }));
  across(Math.round(w / 0.5), w, (x, i) => {
    const cloth = { color: [LINEN, 0x9cc8b4, LINEN, 0xe8d8b8][i % 4], mat: "fabric" };
    knob(p, x, 1.76, 0.12, 0.035);
    p.box(0.34, 1.02, 0.12, { at: [x, 1.2, 0.12], ...cloth, bevel: 0.05 });
    p.box(0.35, 0.05, 0.14, { at: [x, 1.12, 0.12], color: i % 2 ? 0x5a8a78 : PAL.gold, bevel: 0.015 });
    p.mirror((s) => {
      p.capsule(0.05, 0.46, { at: [x + s * 0.17, 1.36, 0.14], rot: [0, 0, s * 0.1], ...cloth, seg: 7 });
      tile(p, 0.045, 0.62, 0.02, { at: [x + s * 0.045, 1.4, 0.185], rot: [0, 0, s * 0.12], color: 0xffffff, mat: "fabric" });
      p.sphere(0.06, { at: [x + s * 0.07, 0.48, 0.26], scale: [0.75, 0.5, 1.8], color: LINEN, mat: "fabric", seg: 8 });
    });
  });
}, { solid: [2.4, 0.5] });

/** Clump of bamboo in a long stone planter, `w` wide. */
defineProp("hotelBamboo", (p, { w = 1.6, h = 2.5 }) => {
  p.block(w, 0.38, 0.52, { color: 0x6a746c, bevel: 0.04 });
  p.box(w - 0.14, 0.05, 0.4, { at: [0, 0.38, 0], color: 0xd8d0bc, mat: "matte", bevel: 0.02 });
  across(Math.round(w * 6), w - 0.24, (x, i) => {
    const tall = h * (0.7 + p.rand() * 0.3) - 0.38; const r = 0.028 + p.rand() * 0.014; const lean = (p.rand() - 0.5) * 0.08;
    p.group({ at: [x, 0.38, (p.rand() - 0.5) * 0.26], rot: [lean, 0, lean] }, () => {
      for (let k = 0; k < Math.round(tall / 0.32); k += 1) {
        p.cyl(r, r, 0.31, { at: [0, (k + 0.5) * 0.32, 0], color: i % 3 ? 0x8ab04a : 0xb8b45a, mat: "gloss", seg: 7, open: true });
        p.cyl(r + 0.007, r + 0.007, 0.018, { at: [0, (k + 1) * 0.32, 0], color: 0xd8d490, seg: 6 });
        if (k > 1 && (k + i) % 2) leaves(p, 3, 0.34, { at: [0, (k + 0.9) * 0.32, 0], width: 0.035, lift: 0.5, turn: i + k });
      }
      leaves(p, 5, 0.42, { at: [0, tall, 0], width: 0.04, lift: 0.9, turn: i });
    });
  });
}, { solid: [1.6, 0.6] });

/** Raked gravel, three stones, a lantern and a bonsai; `w` × `d`. */
defineProp("hotelZenGarden", (p, { w = 4.4, d = 2.4 }) => {
  const teak = { color: TEAK, mat: "gloss", bevel: 0.03 }; const lantern = { color: 0x9a9c94, mat: "matte" };
  const stones = [[-w * 0.24, 0.1, 0.42], [w * 0.05, -d * 0.16, 0.26], [w * 0.13, d * 0.14, 0.18]];
  p.mirror((s) => {
    p.block(w, 0.24, 0.16, { at: [0, 0, s * (d / 2 - 0.08)], ...teak });
    p.block(0.16, 0.24, d, { at: [s * (w / 2 - 0.08), 0, 0], ...teak });
  });
  p.picture(w - 0.2, d - 0.2, {
    key: `zen-${w}-${d}`, at: [0, 0.17, 0], rot: [-Math.PI / 2, 0, 0], res: 768, lit: true, finish: { roughness: 1 },
    draw: (ctx, cw, ch) => {
      const k = cw / (w - 0.2); const rake = (i) => { ctx.strokeStyle = i % 2 ? "#ab9e7e" : "#e4dcc4"; };
      ctx.fillStyle = "#cfc4a8"; ctx.fillRect(0, 0, cw, ch); ctx.lineWidth = k * 0.022;
      for (let y = 0; y < d * 12; y += 1) { rake(y); ctx.beginPath(); ctx.moveTo(0, y * k * 0.085); ctx.lineTo(cw, y * k * 0.085); ctx.stroke(); }
      for (const [x, z, r] of stones) for (let i = 9; i >= 0; i -= 1) {
        rake(i); ctx.beginPath(); ctx.ellipse(cw / 2 + x * k, ch / 2 + z * k, (r + 0.06 + i * 0.05) * k * 1.15, (r + 0.03 + i * 0.05) * k, 0, 0, 7);
        if (i === 9) ctx.fill();
        ctx.stroke();
      }
    },
  });
  for (const [x, z, r] of stones) {
    p.blobby(r, { at: [x, 0.2 + r * 0.3, z], scale: [1.15, 0.85, 0.95], color: 0x6a6e70, grad: 0x9aa09c, mat: "matte", detail: 2, rough: 0.14 });
    for (let i = 0; i < 4; i += 1) p.sphere(0.07, { at: [x + Math.cos(i * 1.7) * r * 1.05, 0.18, z + Math.sin(i * 1.7) * r * 0.9], scale: [1.4, 0.5, 1.2], color: 0x6a9a4a, mat: "matte", seg: 7 });
  }
  p.group({ at: [w * 0.36, 0.17, -d * 0.12] }, () => {
    p.cyl(0.17, 0.2, 0.1, { at: [0, 0.05, 0], ...lantern, seg: 6 });
    p.cyl(0.07, 0.08, 0.34, { at: [0, 0.26, 0], ...lantern, seg: 8 });
    p.box(0.28, 0.2, 0.28, { at: [0, 0.54, 0], ...lantern, bevel: 0.02 });
    strip(p, 0.17, 0.13, 0.3, [0, 0.54, 0], 0xffc070);
    p.cyl(0.08, 0.3, 0.16, { at: [0, 0.71, 0], ...lantern, seg: 6 });
    p.sphere(0.05, { at: [0, 0.82, 0], ...lantern, seg: 8 });
    p.halo({ at: [0, 0.56, 0.1], color: 0xffb868, size: 2, alpha: 0.32 });
  });
  p.group({ at: [-w * 0.4, 0.17, -d * 0.24] }, () => {
    p.tube([[0, 0, 0], [0.08, 0.24, 0], [-0.06, 0.46, 0.04], [0.1, 0.7, 0]], 0.045, { color: 0x6a4a30, mat: "matte", seg: 7 });
    for (const [x, y, z, r] of [[0.12, 0.76, 0, 0.22], [-0.2, 0.56, 0.06, 0.17], [0.28, 0.5, 0.04, 0.15]]) p.blobby(r, { at: [x, y, z], scale: [1.3, 0.55, 1.1], color: PAL.leafDark, grad: PAL.leafLight, mat: "leaf", detail: 2 });
  });
}, { solid: [4.4, 2.4] });

/** Stone shelf at a pool's edge with bronze spouts. `hot` steams; cold carries ice. */
defineProp("hotelPoolSpout", (p, { w = 3, hot = true }) => {
  p.block(w, 0.95, 0.5, { color: 0x7a847a, grad: 0x9aa496, bevel: 0.05 });
  p.box(w + 0.12, 0.09, 0.62, { at: [0, 0.98, 0], color: 0xb4b8a8, mat: "gloss", bevel: 0.03 });
  across(Math.round(w * 3), w - 0.1, (x, i) => slab(p, 0.27, 0.16, 0.03, { at: [x, 0.32 + (i % 3) * 0.19, 0.25], color: i % 2 ? 0x8a948a : 0x6a746c, mat: "gloss" }));
  for (const k of [-1, 0, 1]) {
    const x = k * w * 0.3;
    p.cyl(0.06, 0.06, 0.24, { at: [x, 0.74, 0.34], rot: FLAT, color: PAL.brass, mat: "metal", seg: 10 });
    p.torus(0.09, 0.02, { at: [x, 0.74, 0.26], ...PALE_GOLD, seg: 14 });
    cascade(p, x, -0.12, 0.46, 0.16, 0.84, { c: hot ? 0xffe0b8 : 0xc8f4ff, deep: hot ? 0xe8a070 : 0x5ab4d8, boost: 0.8, speed: 1.4 });
  }
  p.mirror((s) => { for (let i = 0; i < 3; i += 1) candle(p, s * (w / 2 - 0.2 - i * 0.13), 1.025, (i % 2) * 0.12 - 0.05, 0.1 + i * 0.05, 0.045); });
  if (hot) for (let i = 0; i < 9; i += 1) p.halo({ at: [(p.rand() - 0.5) * (w + 1), 0.3 + p.rand() * 0.9, 0.9 + p.rand() * 4], color: 0xffe8d0, size: 2.4, alpha: 0.08 });
  else for (let i = 0; i < 12; i += 1) slab(p, 0.12, 0.09, 0.12, { at: [(p.rand() - 0.5) * w * 0.4, 1.06 + (i > 7 ? 0.07 : 0), (p.rand() - 0.5) * 0.24], rot: [i, i * 2, 0], color: 0xd8f4ff, mat: "gloss", bevel: 0.02 });
  p.light({ at: [0, 2.9, 2.6], color: hot ? 0xff9a5a : 0x5ac8ff, intensity: 6, distance: 6, halo: 0 });
  p.halo({ at: [0, 0.6, 1.4], color: hot ? 0xff9a5a : 0x5ac8ff, size: 5, alpha: 0.14 });
}, { solid: [3, 0.6] });

/** Mosaic skirting for the inside of a pool, origin at its centre. */
defineProp("hotelPoolLiner", (p, { w = 5, d = 9 }) => {
  p.shadow = false; p.grounding = 0;
  const lined = { color: 0x2c8c94, grad: 0x8ad8d0, mat: "gloss" };
  p.mirror((s) => { tile(p, 0.05, 0.46, d, { at: [s * (w / 2 - 0.02), -0.2, 0], ...lined }); tile(p, w, 0.46, 0.05, { at: [0, -0.2, s * (d / 2 - 0.02)], ...lined }); });
  // A wet stone step just under the surface, lit from its inner lip.
  const step = { color: 0x55645c, mat: "gloss", bevel: 0.03 };
  p.mirror((s) => {
    p.box(0.52, 0.08, d - 0.04, { at: [s * (w / 2 - 0.28), -0.1, 0], ...step }); p.box(w - 1, 0.08, 0.52, { at: [0, -0.1, s * (d / 2 - 0.28)], ...step });
    strip(p, 0.03, 0.03, d - 1.06, [s * (w / 2 - 0.55), -0.075, 0], 0x8af0dc, 0.9); strip(p, w - 1.1, 0.03, 0.03, [0, -0.075, s * (d / 2 - 0.55)], 0x8af0dc, 0.9);
  });
});

/** Teak and paper lanterns in three heights. */
defineProp("hotelLanterns", (p, { c = 0xffc880 }) => {
  for (const [x, z, h] of [[-0.12, -0.16, 0.95], [0.24, 0.02, 0.62], [-0.18, 0.24, 0.38]]) {
    const w = 0.26;
    tile(p, w - 0.04, h - 0.1, w - 0.04, { at: [x, h / 2, z], color: c, grad: 0xfff0cc, mat: "glow", boost: 0.95 });
    for (const y of [0.03, h * 0.5, h]) slab(p, w + (y === h ? 0.06 : 0), y === h * 0.5 ? 0.02 : 0.05, w + (y === h ? 0.06 : 0), { at: [x, y, z], color: TEAK, mat: "gloss" });
    for (const i of [-1, 1]) for (const k of [-1, 1]) tile(p, 0.03, h, 0.03, { at: [x + i * w / 2, h / 2, z + k * w / 2], color: TEAK, mat: "gloss" });
  }
  p.halo({ at: [0, 0.5, 0.1], color: c, size: 2.8, alpha: 0.24 });
}, { solid: [0.8, 0.8] });

/** Boulders, ferns and a glowing orb for a pool corner. */
defineProp("hotelPoolRocks", (p, { glow = 0xffb868 }) => {
  for (const [x, z, r] of [[0, 0, 0.3], [0.34, 0.12, 0.2], [-0.3, 0.16, 0.18], [0.1, 0.32, 0.13]]) p.blobby(r, { at: [x, r * 0.55, z], scale: [1.2, 0.8, 1], color: 0x7a7e74, grad: 0xa8ac9c, mat: "matte", detail: 2, rough: 0.16 });
  p.sphere(0.09, { at: [0.06, 0.52, 0.02], color: glow, mat: "glow", boost: 1.5, seg: 12 });
  p.torus(0.09, 0.02, { at: [0.06, 0.45, 0.02], rot: FLAT, ...GOLD, seg: 16 });
  leaves(p, 7, 0.4, { at: [-0.25, 0.25, -0.05], width: 0.07 });
  p.halo({ at: [0.06, 0.55, 0.05], color: glow, size: 1.8, alpha: 0.3 });
}, { solid: [0.8, 0.7] });

/** Tea and infused-water bar with rolled towels below, `w` wide. */
defineProp("hotelTeaBar", (p, { w = 2.6 }) => {
  const n = Math.round(w / 0.65);
  p.block(w, 0.86, 0.54, { color: 0x9a7044, mat: "gloss", bevel: 0.03 });
  p.box(w + 0.1, 0.07, 0.64, { at: [0, 0.89, 0], color: 0xd9d2c0, mat: "gloss", bevel: 0.02 });
  across(n, w, (x, i) => {
    tile(p, w / n - 0.1, 0.66, 0.03, { at: [x, 0.44, 0.27], color: 0x3a2818 });
    for (let k = 0; k < 9; k += 1) towelRoll(p, x + ((k % 3) - 1) * 0.155, 0.2 + Math.floor(k / 3) * 0.2, 0.25, (k + i) % 4 ? LINEN : 0x8abca8, { len: 0.12 });
  });
  p.mirror((s) => p.group({ at: [s * w * 0.3, 0.925, -0.04] }, () => {
    p.cyl(0.13, 0.15, 0.05, { at: [0, 0.025, 0], ...GOLD, seg: 16 });
    p.cyl(0.13, 0.12, 0.36, { at: [0, 0.23, 0], color: s > 0 ? 0xffe6a0 : 0xc8f0c0, mat: "gloss", seg: 18 });
    for (let i = 0; i < 5; i += 1) p.cyl(0.045, 0.045, 0.01, { at: [Math.cos(i * 1.4) * 0.09, 0.12 + i * 0.055, Math.abs(Math.sin(i * 1.4)) * 0.1], rot: [1.3, i, 0], color: s > 0 ? 0xf2a83a : 0x5aa84a, seg: 10 });
    p.cyl(0.05, 0.14, 0.06, { at: [0, 0.44, 0], ...GOLD, seg: 16 });
  }));
  p.lathe([[0.001, 0], [0.09, 0], [0.13, 0.08], [0.1, 0.16], [0.001, 0.18]], { at: [0, 0.925, 0], color: 0x3a4a48, mat: "gloss", seg: 18 });
  p.torus(0.1, 0.012, { at: [0, 1.1, 0], arc: Math.PI, ...GOLD, seg: 14, tubeSeg: 5 });
  across(4, 0.64, (x) => p.cyl(0.04, 0.03, 0.055, { at: [x, 0.955, 0.2], color: 0xd8e4d4, mat: "gloss", seg: 10 }));
  orchidPot(p, w / 2 - 0.16, 0.925, 0, { h: 0.42, stems: 2 });
}, { solid: [2.6, 0.7] });
