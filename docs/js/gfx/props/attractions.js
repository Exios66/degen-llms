/** The attractions wing: the shopping arcade, the sky bridge, the expo hall and the arena. */
import { FONT_DISPLAY, FONT_SCRIPT, FONT_UI, PAL, css, defineProp } from "../kit.js";

const FLAT = [-Math.PI / 2, 0, 0];
const RING = [Math.PI / 2, 0, 0];
/** Dark tint: pale glass turns milky under the room lights. */
const GLAZE = 0x24383f;
const ink = (hex) => (typeof hex === "string" ? hex : css(hex));

// ─── Painting helpers ──────────────────────────────────────────────────────

function wash(ctx, w, h, top, bottom) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, ink(top)); g.addColorStop(1, ink(bottom));
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
}

/** Centred lettering. Size and y are fractions of the height. */
function letter(ctx, w, h, text, y, size, color = "#fff6dc", font = FONT_DISPLAY, { x = 0.5, max = 0.9, align = "center", weight = "" } = {}) {
  ctx.fillStyle = ink(color); ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.font = `${weight} ${size * h}px ${font}`;
  ctx.fillText(text, w * x, h * y, w * max);
}

/** A sign face: a wash behind any number of `letter` argument lists. */
const face = (top, bottom, ...lines) => (ctx, w, h) => {
  wash(ctx, w, h, top, bottom);
  for (const line of lines) letter(ctx, w, h, ...line);
};

// ─── Mandalay Place: goods and mannequins ──────────────────────────────────

const TONES = {
  gowns: [0xc23a5e, 0x2a6f8a, 0xe2ac4a, 0x5a3a8c],
  jewels: [0x6ad8ff, 0xff6a9a, 0xa8ffcf, 0xffe28a],
  bags: [0xb0522c, 0x23202c, 0xd8b078, 0x8a2440],
  shoes: [0xff5a3c, 0x2fb6b4, 0xf4f0e6, 0xffc83a],
  surf: [0xff7a4a, 0x2fc0c0, 0xffd45a, 0xf25c8a],
  gifts: [0xf25c8a, 0xffc24a, 0x3fb0c8, 0x7a4ce0],
};

/** One shelf item, about 0.3 wide, standing on the origin. */
const GOODS = {
  gowns(p, c) {
    p.cyl(0.13, 0.13, 0.15, { at: [0, 0.075, 0], color: c, mat: "satin", seg: 16 });
    p.cyl(0.14, 0.14, 0.05, { at: [0, 0.17, 0], color: 0xf3e6cd, seg: 16 });
  },
  jewels(p, c) {
    p.lathe([[0.001, 0], [0.09, 0], [0.05, 0.1], [0.1, 0.2], [0.05, 0.28], [0.001, 0.29]], { color: 0x201626, mat: "fabric", seg: 14 });
    p.torus(0.075, 0.012, { at: [0, 0.2, 0.04], rot: [0.9, 0, 0], color: PAL.goldLight, mat: "metal", seg: 16 });
    p.sphere(0.032, { at: [0, 0.14, 0.1], color: c, mat: "glow", boost: 1.6, seg: 6 });
  },
  bags(p, c) {
    p.box(0.26, 0.19, 0.12, { at: [0, 0.1, 0], color: c, mat: "gloss", bevel: 0.03 });
    p.torus(0.085, 0.012, { at: [0, 0.18, 0], arc: Math.PI, color: c, mat: "gloss", seg: 12 });
    p.box(0.06, 0.035, 0.02, { at: [0, 0.13, 0.065], color: PAL.goldLight, mat: "metal", bevel: 0.006 });
  },
  shoes(p, c) {
    p.mirror((s) => p.group({ at: [s * 0.07, 0, 0], rot: [0, 0.3, 0] }, () => {
      p.box(0.1, 0.035, 0.27, { at: [0, 0.018, 0], color: 0xfaf6ec, bevel: 0.015 });
      p.box(0.09, 0.07, 0.24, { at: [0, 0.07, 0], color: c, mat: "satin", bevel: 0.03 });
      p.box(0.085, 0.08, 0.11, { at: [0, 0.13, -0.06], color: c, mat: "satin", bevel: 0.03 });
    }));
  },
  surf(p, c) {
    for (let i = 0; i < 3; i += 1) p.box(0.27, 0.05, 0.2, { at: [0, 0.03 + i * 0.055, 0], color: i % 2 ? 0xfaf0dc : c, mat: "fabric", bevel: 0.02, seg: 1 });
  },
  gifts(p, c) {
    if (p.rand() < 0.5) {
      p.cone(0.13, 0.2, { at: [0, 0.1, 0], rot: [0, Math.PI / 4, 0], color: c, mat: "gloss", seg: 4 });
    } else {
      p.cyl(0.09, 0.1, 0.05, { at: [0, 0.025, 0], color: PAL.walnut, mat: "gloss", seg: 14 });
      p.sphere(0.085, { at: [0, 0.12, 0], color: c, grad: 0xf4fbff, mat: "lacquer", seg: 12 });
    }
  },
};

/** Shop mannequin, 1.5 tall. `look`: "gown" | "suit" | "shorts". */
function mannequin(p, { at, ry = 0, c, look = "gown" }) {
  const skin = 0xe6d5ba;
  p.group({ at, rot: [0, ry, 0] }, () => {
    p.cyl(0.19, 0.21, 0.03, { at: [0, 0.015, 0], color: PAL.gold, mat: "metal", seg: 16 });
    p.sphere(0.115, { at: [0, 1.4, 0], scale: [0.86, 1.18, 0.95], color: skin, mat: "gloss", seg: 14 });
    p.cyl(0.04, 0.05, 0.14, { at: [0, 1.24, 0], color: skin, mat: "gloss", seg: 10 });
    if (look === "gown") {
      p.lathe([[0.3, 0.04], [0.24, 0.25], [0.15, 0.62], [0.105, 0.82], [0.14, 1.04], [0.12, 1.14], [0.001, 1.16]], { color: c, mat: "satin", scale: [1, 1, 0.85], seg: 20 });
      p.torus(0.108, 0.018, { at: [0, 0.82, 0], rot: RING, scale: [1, 0.85, 1], color: PAL.goldLight, mat: "metal", seg: 18 });
    } else {
      const dark = look === "suit";
      p.lathe([[0.001, 0.68], [0.13, 0.68], [0.125, 0.8], [0.155, 1.05], [0.1, 1.17], [0.001, 1.18]], { color: c, mat: dark ? "satin" : "fabric", scale: [1.05, 1, 0.75], seg: 18 });
      p.mirror((s) => {
        p.capsule(0.062, dark ? 0.52 : 0.2, { at: [s * 0.075, dark ? 0.38 : 0.55, 0], color: dark ? c : 0x2fb6b4, mat: "fabric", seg: 10 });
        if (!dark) p.capsule(0.05, 0.4, { at: [s * 0.075, 0.28, 0], color: skin, mat: "gloss", seg: 10 });
      });
      if (dark) p.box(0.09, 0.26, 0.02, { at: [0, 1.02, 0.108], color: 0xfaf4e6, bevel: 0.006 });
    }
    p.mirror((s) => p.capsule(0.037, 0.36, { at: [s * 0.2, 0.93, 0.03], rot: [-0.25, 0, s * 0.22], color: look === "gown" ? skin : c, mat: "satin", seg: 8 }));
  });
}

function surfboard(p, at, c, h = 1.8, rz = 0) {
  const pts = [];
  for (let i = 0; i <= 20; i += 1) { const t = i / 20; pts.push([Math.sin(t * Math.PI) ** 0.62 * 0.21, t * h]); }
  const outline = [...pts, ...pts.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
  p.group({ at, rot: [-0.12, 0, rz] }, () => {
    p.extrude(outline, 0.03, { color: c, mat: "lacquer", bevel: 0.015 });
    p.box(0.03, h * 0.9, 0.012, { at: [0, h / 2, 0.034], color: 0xfffaf0, mat: "gloss", bevel: 0 });
    p.box(0.34, 0.12, 0.012, { at: [0, h * 0.62, 0.034], rot: [0, 0, 0.5], color: 0xfffaf0, mat: "gloss", bevel: 0 });
  });
}

/** What stands in a display window `w` wide; `bay` varies one window from the next. */
function display(p, kind, w, bay = 0) {
  const tones = TONES[kind];
  const spots = (n, fn) => { for (let i = 0; i < n; i += 1) fn(((i + 0.5) / n - 0.5) * w, i); };
  if (kind === "gowns") spots(Math.max(1, Math.round(w / 0.75)), (x, i) => mannequin(p, { at: [x, 0, 0], c: tones[(i + bay * 3) % 4], look: (i + bay) % 2 ? "suit" : "gown", ry: x * -0.3 }));
  else if (kind === "surf") {
    spots(Math.round(w / 0.5), (x, i) => (i % 3 === 1 ? mannequin(p, { at: [x, 0, 0.1], c: tones[i % 4], look: "shorts" }) : surfboard(p, [x, 0, -0.05], tones[(i + 1) % 4], 1.7, (i % 2 ? 1 : -1) * 0.06)));
  } else {
    spots(Math.round(w / 0.46), (x, i) => {
      const h = [0.35, 0.72, 0.52][(i + bay) % 3];
      p.block(0.34, h, 0.34, { at: [x, 0, 0.02], color: 0xf0e2c8, mat: "gloss", bevel: 0.02 });
      p.box(0.36, 0.02, 0.36, { at: [x, h, 0.02], color: PAL.gold, mat: "metal", bevel: 0 });
      p.group({ at: [x, h + 0.01, 0.02], scale: 1.25 }, () => GOODS[kind](p, tones[(i + bay * 2) % 4]));
    });
  }
}

/** Lit shelving, `w` wide, against a wall at -Z. */
function shelves(p, kind, w, { rows = 3, y0 = 0.5, step = 0.52, glow = 0xffd9a0 } = {}) {
  p.box(w, rows * step + 0.2, 0.05, { at: [0, y0 + (rows * step) / 2, -0.16], color: glow, grad: 0x8a5a30, mat: "glow", boost: 0.6, bevel: 0 });
  for (let r = 0; r < rows; r += 1) {
    const y = y0 + r * step;
    p.box(w, 0.04, 0.34, { at: [0, y, 0], color: PAL.gold, mat: "brushed", bevel: 0.008 });
    p.box(w, 0.015, 0.02, { at: [0, y - 0.03, 0.165], color: 0xffe2b0, mat: "glow", boost: 1.5, bevel: 0 });
    const n = Math.floor(w / 0.42);
    for (let i = 0; i < n; i += 1) p.group({ at: [((i + 0.5) / n - 0.5) * w, y + 0.02, 0], rot: [0, (p.rand() - 0.5) * 0.5, 0] }, () => GOODS[kind](p, TONES[kind][(i + r) % 4]));
  }
}

const fascia = (name, c, accent) => (ctx, w, h) => {
  wash(ctx, w, h, c, 0x120a14);
  ctx.strokeStyle = css(accent, 0.8); ctx.lineWidth = h * 0.03; ctx.strokeRect(h * 0.09, h * 0.1, w - h * 0.18, h * 0.8);
  ctx.shadowColor = css(accent); ctx.shadowBlur = h * 0.2;
  letter(ctx, w, h, name, 0.54, 0.6, "#fff6e0", FONT_DISPLAY, { max: 0.86 });
};

/** Shop interior seen through an open door. */
const beyond = (accent) => (ctx, w, h) => {
  wash(ctx, w, h, 0xfff0d0, 0xc88a4a);
  ctx.fillStyle = css(accent, 0.4); ctx.fillRect(0, 0, w, h * 0.7);
  for (let r = 0; r < 3; r += 1) for (let i = 0; i < 5; i += 1) {
    ctx.fillStyle = ["#fff6dc", "#7a3a2a", "#e8b84a", "#3a6a7a"][(i + r) % 4];
    ctx.fillRect(w * (0.12 + i * 0.16), h * (0.2 + r * 0.16), w * 0.1, h * 0.09);
  }
  ctx.fillStyle = "#5a2f1c"; ctx.fillRect(0, h * 0.72, w, h * 0.28);
  ctx.fillStyle = css(0xffe2b0, 0.5); ctx.beginPath(); ctx.moveTo(w * 0.35, h * 0.72); ctx.lineTo(w * 0.65, h * 0.72); ctx.lineTo(w * 0.95, h); ctx.lineTo(w * 0.05, h); ctx.fill();
};

/** Shopfront for the north wall, `w` × 1.2: an open door between two lit windows. */
defineProp("storefront", (p, { name = "Boutique", kind = "gowns", c = 0x4a1830, accent = PAL.goldLight, w = 4.2 }) => {
  const bay = (w - 1.5) / 2;
  p.block(w, 3.3, 0.1, { at: [0, 0, -0.55], color: c, mat: "satin", bevel: 0.02 });
  p.block(w + 0.06, 0.09, 1.24, { color: PAL.stone, mat: "gloss", bevel: 0.03 });
  p.mirror((s) => {
    p.block(0.2, 2.75, 1.1, { at: [s * (w / 2 - 0.1), 0.06, 0], color: 0xd9c7a4, mat: "gloss", bevel: 0.03 });
    p.block(0.14, 2.6, 0.24, { at: [s * 0.72, 0.06, 0.4], color: PAL.goldDeep, grad: PAL.gold, mat: "metal", bevel: 0.03 });
    p.group({ at: [s * (0.72 + bay / 2), 0, 0] }, () => {
      p.block(bay - 0.1, 0.4, 1, { at: [0, 0.06, 0], color: c, mat: "gloss", bevel: 0.04 });
      p.box(bay - 0.16, 0.03, 0.03, { at: [0, 0.4, 0.51], color: accent, mat: "glow", boost: 1.7, bevel: 0 });
      p.box(bay - 0.12, 1.75, 0.03, { at: [0, 1.38, -0.46], color: accent, grad: 0xffe8c4, mat: "glow", boost: 0.62, bevel: 0 });
      p.group({ at: [0, 0.46, 0.02] }, () => display(p, kind, bay - 0.24, s < 0 ? 0 : 1));
      p.box(bay - 0.1, 1.75, 0.02, { at: [0, 1.38, 0.52], color: GLAZE, mat: "glass", bevel: 0 });
    });
  });
  p.picture(1.3, 2.25, { key: `shopdoor-${accent}`, at: [0, 1.2, -0.48], res: 192, boost: 1, draw: beyond(accent) });
  p.mirror((s) => p.block(0.05, 2.2, 0.7, { at: [s * 0.6, 0.08, -0.1], color: PAL.gold, mat: "metal", bevel: 0.01 }));
  p.box(1.1, 0.02, 0.9, { at: [0, 0.1, 0.1], color: c, mat: "fabric", bevel: 0 });
  p.box(w + 0.08, 0.6, 0.3, { at: [0, 2.62, 0.44], rot: [-0.16, 0, 0], color: 0x140c16, mat: "lacquer", bevel: 0.05 });
  p.picture(w - 0.3, 0.46, { key: `fascia-${name}`, at: [0, 2.645, 0.6], rot: [-0.16, 0, 0], res: 640, boost: 1.35, draw: fascia(name, c, accent) });
  p.box(w + 0.14, 0.06, 0.36, { at: [0, 2.94, 0.4], color: PAL.gold, mat: "metal", bevel: 0.02 });
  p.box(w, 0.1, 0.16, { at: [0, 3.32, -0.5], color: PAL.gold, mat: "metal", bevel: 0.03 });
  p.block(w - 0.5, 0.2, 0.34, { at: [0, 2.94, 0.36], color: 0x2a1c30, mat: "lacquer", bevel: 0.03 });
  planting(p, w - 0.5, 0.34, 3.12, { tall: 0.42 });
  p.light({ at: [0, 2.9, 1.3], color: accent, intensity: 5, distance: 5, halo: 2.4, haloAlpha: 0.12 });
}, { solid: [4.2, 1.2] });

/**
 * Corner shop, 4.4 × 4, open to the sky so you see inside. Windows face south;
 * the door faces the promenade on the `side` (1 east, -1 west).
 */
defineProp("shopCorner", (p, { name = "Shop", kind = "surf", c = 0x0f5a66, accent = PAL.aqua, side = 1 }) => {
  const W = 4.4; const D = 4;
  p.block(W, 0.1, D, { color: PAL.stone, mat: "gloss", bevel: 0.03 });
  for (let i = 0; i < 9; i += 1) p.box(W - 0.3, 0.02, 0.38, { at: [0, 0.105, -D / 2 + 0.35 + i * 0.41], color: i % 2 ? 0x8a5a32 : 0x7c4e2a, mat: "gloss", bevel: 0 });
  p.block(W, 2.7, 0.14, { at: [0, 0, -D / 2 + 0.07], color: c, mat: "satin", bevel: 0.03 });
  p.box(W + 0.06, 0.08, 0.24, { at: [0, 2.72, -D / 2 + 0.08], color: PAL.gold, mat: "metal", bevel: 0.02 });
  p.group({ at: [-side * 0.1, 0.1, -D / 2 + 0.34] }, () => shelves(p, kind, W - 0.7, { rows: 4, glow: accent }));
  // Till, display table and a rail of stock.
  p.group({ at: [-side * 1.2, 0.1, -0.55] }, () => {
    p.block(1.3, 0.85, 0.5, { color: c, mat: "gloss", bevel: 0.04 });
    p.box(1.42, 0.06, 0.62, { at: [0, 0.88, 0], color: 0xf0e2c8, mat: "lacquer", bevel: 0.02 });
    p.box(0.26, 0.2, 0.04, { at: [0.3, 1.04, 0], rot: [-0.3, 0, 0], color: 0x15101c, mat: "gloss", bevel: 0.012 });
    p.box(1.2, 0.03, 0.02, { at: [0, 0.76, 0.26], color: accent, mat: "glow", boost: 1.6, bevel: 0 });
  });
  p.group({ at: [side * 0.75, 0.1, -0.3] }, () => {
    p.cyl(0.5, 0.42, 0.5, { at: [0, 0.25, 0], color: 0xf0e2c8, mat: "gloss", seg: 28 });
    p.torus(0.5, 0.02, { at: [0, 0.5, 0], rot: RING, color: PAL.gold, mat: "metal", seg: 32 });
    p.radial(5, 0.3, (i) => GOODS[kind](p, TONES[kind][i % 4]), { y: 0.51 });
  });
  // Glazed corner with the window display.
  const post = (x, z, h = 2.3) => p.block(0.13, h, 0.13, { at: [x, 0, z], color: PAL.goldDeep, grad: PAL.gold, mat: "metal", bevel: 0.025 });
  const zf = D / 2 - 0.1; const xs = side * (W / 2 - 0.1);
  for (const x of [-W / 2 + 0.1, 0, W / 2 - 0.1]) post(x, zf);
  post(xs, -0.2); post(xs, -1.75);
  p.block(W - 0.3, 0.3, 0.9, { at: [0, 0.06, zf - 0.46], color: c, mat: "gloss", bevel: 0.04 });
  p.box(W - 0.3, 0.03, 0.02, { at: [0, 0.3, zf + 0.02], color: accent, mat: "glow", boost: 1.8, bevel: 0 });
  p.group({ at: [0, 0.36, zf - 0.46] }, () => display(p, kind, W - 0.6));
  p.box(W - 0.2, 1.7, 0.02, { at: [0, 1.15, zf], color: GLAZE, mat: "glass", bevel: 0 });
  p.box(0.02, 1.9, 2, { at: [xs, 1.1, 0.8], color: GLAZE, mat: "glass", bevel: 0 });
  p.box(W + 0.1, 0.5, 0.16, { at: [0, 2.32, zf + 0.02], rot: [-0.18, 0, 0], color: 0x140c16, mat: "lacquer", bevel: 0.04 });
  p.picture(W - 0.2, 0.4, { key: `fascia-${name}`, at: [0, 2.335, zf + 0.115], rot: [-0.18, 0, 0], res: 640, boost: 1.35, draw: fascia(name, c, accent) });
  p.box(0.14, 0.34, D - 0.2, { at: [xs, 2.3, 0], color: 0x140c16, mat: "lacquer", bevel: 0.04 });
  p.box(0.02, 0.04, D - 0.4, { at: [xs + side * 0.075, 2.18, 0], color: accent, mat: "glow", boost: 1.8, bevel: 0 });
  p.light({ at: [0, 3.1, -0.4], color: accent, intensity: 7, distance: 6, halo: 3.4, haloAlpha: 0.12 });
}, { solid: [4.4, 4] });

// ─── Mandalay Place: escalator, fountain, seating ──────────────────────────

/** Escalator rising north, 1.7 × 5.6, to a lit landing at the wall. `dir` 1 climbs. */
defineProp("escalator", (p, { dir = 1, label = "LEVEL 2" }) => {
  const RISE = 3; const Z0 = 2.3; const Z1 = -1.9; const run = Z0 - Z1; const pitch = 0.35;
  const slope = Math.atan2(RISE, run); const len = Math.hypot(RISE, run);
  p.box(1.5, 0.05, 1, { at: [0, 0.03, 2.6], color: PAL.steel, mat: "brushed", bevel: 0.015 });
  p.box(1.1, 0.02, 0.05, { at: [0, 0.062, 2.18], color: 0xffd45a, mat: "glow", boost: 1.1, bevel: 0 });
  // Truss sides and the lacquer panels under the glass.
  p.mirror((s) => {
    p.extrude([[Z0 + 0.4, 0], [Z0, 0.22], [Z1, RISE + 0.22], [Z1 - 0.9, RISE + 0.22], [Z1 - 0.9, RISE - 0.35], [Z1, RISE - 0.35], [Z0 - 0.75, 0]],
      0.14, { at: [s * 0.72, 0, 0], rot: [0, -Math.PI / 2, 0], color: 0x2a1c30, mat: "lacquer", bevel: 0.015 });
    const mid = [s * 0.72, RISE / 2 + 0.56, (Z0 + Z1) / 2];
    p.box(0.025, 0.62, len, { at: mid, rot: [slope, 0, 0], color: 0xbfe8f0, mat: "glass", bevel: 0 });
    p.box(0.03, 0.03, len, { at: [s * 0.72, RISE / 2 + 0.24, (Z0 + Z1) / 2], rot: [slope, 0, 0], color: 0x9fe8f0, mat: "glow", boost: 1.7, bevel: 0 });
    p.tube([[s * 0.72, 0.2, Z0 + 0.62], [s * 0.72, 0.62, Z0 + 0.72], [s * 0.72, 0.9, Z0 + 0.4], [s * 0.72, 1.04, Z0 - 0.15],
      [s * 0.72, RISE + 0.72, Z1 + 0.35], [s * 0.72, RISE + 0.92, Z1 - 0.1], [s * 0.72, RISE + 0.92, Z1 - 0.85]], 0.055, { color: 0x17121c, mat: "satin", steps: 40, seg: 8, tension: 0.2 });
  });
  p.box(1.3, len, 0.05, { at: [0, RISE / 2 - 0.28, (Z0 + Z1) / 2], rot: [slope - Math.PI / 2, 0, 0], color: 0x120d18, mat: "matte", bevel: 0 });
  const n = Math.ceil(run / pitch) + 1; const dy = (pitch * RISE) / run;
  p.move({}, (m) => {
    for (let i = 0; i < n; i += 1) {
      m.box(1.28, 0.2, pitch, { at: [0, i * dy - 0.11, Z0 - i * pitch], color: 0x8a8f9a, mat: "brushed", bevel: 0.01 });
      m.box(1.2, 0.012, 0.035, { at: [0, i * dy - 0.004, Z0 - i * pitch + pitch / 2 - 0.02], color: 0xffd45a, bevel: 0 });
    }
  }, (o, t) => { const k = dir > 0 ? (t * 0.9) % 1 : 1 - ((t * 0.9) % 1); o.position.set(0, k * dy, -k * pitch); });
  // Landing and its archway.
  p.block(1.7, 0.2, 0.95, { at: [0, RISE - 0.16, Z1 - 0.44], color: PAL.stone, mat: "gloss", bevel: 0.03 });
  p.picture(1.3, 1.3, { key: `escalator-${label}`, at: [0, RISE + 0.72, Z1 - 0.86], res: 192, boost: 1.2, draw: face(0xffe2a0, 0xb8683a, [label, 0.3, 0.17, "#5a1e14"], [dir > 0 ? "▲" : "▼", 0.62, 0.3, "#5a1e14", FONT_UI]) });
  p.mirror((s) => p.block(0.16, 1.5, 0.2, { at: [s * 0.74, RISE, Z1 - 0.84], color: PAL.gold, mat: "metal", bevel: 0.03 }));
  p.box(1.8, 0.2, 0.26, { at: [0, RISE + 1.5, Z1 - 0.82], color: PAL.gold, mat: "metal", bevel: 0.04 });
  p.light({ at: [0, 3.9, -1.2], color: 0xffd9a0, intensity: 7, distance: 5, halo: 1.8, haloAlpha: 0.2 });
}, { solid: [1.7, 5.6] });

/** Tiered lotus fountain for a pool whose water sits just below the floor. */
defineProp("lotusFountain", (p) => {
  p.grounding = 0;
  const stone = 0xb88a52; const pool = 0x1c9aa4;
  p.lathe([[0.001, -0.4], [1.02, -0.4], [1.02, 0.08], [1.1, 0.12], [1.1, 0.2], [0.7, 0.26], [0.5, 0.34], [0.001, 0.34]], { color: stone, mat: "gloss", seg: 40 });
  p.torus(1.08, 0.025, { at: [0, 0.16, 0], rot: RING, color: PAL.gold, mat: "metal", seg: 48 });
  const petals = (n, r, y, len, tilt, c) => p.radial(n, r, () => p.sphere(len, { at: [0, 0, len * 0.35], rot: [-tilt, 0, 0], scale: [0.42, 0.13, 1], color: c, grad: 0xfff0d0, mat: "satin", seg: 12 }), { y });
  petals(14, 0.62, 0.36, 0.38, 0.35, 0xe08aa4); petals(10, 0.42, 0.46, 0.34, 0.75, 0xf2a8ba);
  p.lathe([[0.3, 0.3], [0.2, 0.55], [0.15, 0.85], [0.24, 1.0], [0.62, 1.1], [0.98, 1.26], [1, 1.33], [0.94, 1.33], [0.6, 1.2], [0.001, 1.18]], { color: stone, mat: "gloss", seg: 44 });
  p.torus(0.985, 0.025, { at: [0, 1.33, 0], rot: RING, color: PAL.gold, mat: "metal", seg: 48 });
  p.cyl(0.92, 0.92, 0.02, { at: [0, 1.29, 0], color: pool, mat: "lacquer", seg: 40 });
  p.lathe([[0.18, 1.2], [0.12, 1.5], [0.1, 1.72], [0.2, 1.84], [0.5, 1.96], [0.52, 2.02], [0.46, 2.02], [0.001, 1.94]], { color: stone, mat: "gloss", seg: 32 });
  p.torus(0.51, 0.02, { at: [0, 2.02, 0], rot: RING, color: PAL.gold, mat: "metal", seg: 36 });
  p.cyl(0.46, 0.46, 0.02, { at: [0, 2, 0], color: pool, mat: "lacquer", seg: 30 });
  p.radial(8, 0.14, () => p.sphere(0.2, { at: [0, 0.12, 0.02], rot: [-1.05, 0, 0], scale: [0.42, 0.16, 1], color: PAL.gold, grad: PAL.goldLight, mat: "metal", seg: 10 }), { y: 2.02 });
  p.sphere(0.1, { at: [0, 2.3, 0], color: 0xfff0c0, mat: "glow", boost: 1.6, seg: 12 });
  // Falling water: threads that run down from the lip of each bowl.
  p.move({}, (m) => {
    const fall = (n, r, top, rows, spread) => {
      for (let row = 0; row < rows; row += 1) m.radial(n, r + (row / rows) * spread, (i) => m.capsule(0.013, 0.17, { at: [0, top - row * 0.25 - (i % 3) * 0.07, 0], rot: [-0.12, 0, 0], color: 0xa8ecf4, mat: "glow", boost: 0.85, seg: 4 }));
    };
    fall(34, 1.02, 1.22, 5, 0.2); fall(18, 0.53, 1.92, 2, 0.12);
  }, (o, t) => { o.position.y = 0.12 - ((t * 1.3) % 1) * 0.25; });
  // Koi circle the plinth.
  for (const [dir, r, tone] of [[1, 1.6, 0], [-1, 2.02, 1]]) p.move({ at: [0, -0.07, 0] }, (m) => m.radial(5, r, (i) => {
    const c = [0xff7a2c, 0xfff0e0, 0xffa83a][(i + tone) % 3];
    m.sphere(0.17, { scale: [1.5, 0.3, 0.5], color: c, mat: "gloss", seg: 10 });
    m.cone(0.09, 0.16, { at: [-dir * 0.3, 0, 0], rot: [0, 0, -dir * Math.PI / 2], scale: [1, 1, 0.3], color: c, mat: "satin", seg: 6 });
  }), (o, t) => { o.rotation.y = dir * t * 0.28; });
  p.radial(7, 2.05, (i) => {
    p.cyl(0.2 + (i % 3) * 0.05, 0.2, 0.02, { at: [0, -0.05, 0], color: PAL.leafLight, mat: "satin", seg: 14 });
    if (i % 2) for (let k = 0; k < 6; k += 1) p.sphere(0.07, { at: [Math.sin(k * 1.05) * 0.06, 0.02, Math.cos(k * 1.05) * 0.06], scale: [0.7, 1, 0.7], color: 0xffa8c4, seg: 6 });
  }, { start: 0.4 });
  p.radial(4, 1.35, () => p.halo({ at: [0, 0.05, 0], color: 0x5af0f0, size: 1.9, alpha: 0.24 }));
  p.light({ at: [0, 2.9, 0.9], color: 0x9ff0ee, intensity: 9, distance: 7, halo: 0 });
});

const BLOOMS = [0xff8fb0, 0xffd27a, 0xf4f0ff, 0xf25c8a, 0xff7a4a];

/** A bed of broad leaves and blossom filling `w` × `d` at height `y`. */
function planting(p, w, d, y, { tall = 0.5, bloom = 1 } = {}) {
  const n = Math.round(w * d * 11);
  for (let i = 0; i < n; i += 1) {
    const x = (((i * 0.618) % 1) - 0.5) * (w - 0.2); const z = ((i + 0.5) / n - 0.5) * (d - 0.2);
    const len = tall * (0.65 + p.rand() * 0.55); const turn = p.rand() * 6;
    p.group({ at: [x, y, z], rot: [0, turn, 0] }, () => p.radial(6, 0.03, (k) => {
      p.sphere(len / 2, { at: [0, len * 0.36, len * 0.24], rot: [0.62 + (k % 2) * 0.34, 0, 0], scale: [0.24, 1, 0.05], color: PAL.leafDark, grad: (i + k) % 3 ? PAL.leaf : PAL.leafLight, mat: "leaf", seg: 6 });
    }));
    if (i % 2 === 0) for (let k = 0; k < 3 * bloom; k += 1) p.sphere(0.05, { at: [x + (p.rand() - 0.5) * 0.24, y + len * 0.72 + p.rand() * 0.08, z + (p.rand() - 0.5) * 0.24], scale: [1, 0.75, 1], color: BLOOMS[(i / 2) % 5 | 0], seg: 6 });
  }
}

/** Stone trough of tropical planting, `w` × `d`. */
defineProp("planterTrough", (p, { w = 2, d = 0.8, h = 0.45, c = 0xb08a5a, tall = 0.5 }) => {
  p.block(w, h, d, { color: c, mat: "gloss", bevel: 0.05 });
  p.box(w + 0.05, 0.05, d + 0.05, { at: [0, h, 0], color: PAL.gold, mat: "metal", bevel: 0.015 });
  p.box(w - 0.12, 0.04, d - 0.12, { at: [0, h + 0.01, 0], color: 0x2c1c14, mat: "matte", bevel: 0 });
  planting(p, w, d, h, { tall });
});

/** Slatted teak bench on brass legs, `w` wide. */
defineProp("teakBench", (p, { w = 2, back = true }) => {
  p.mirror((s) => {
    p.block(0.07, 0.4, 0.5, { at: [s * (w / 2 - 0.15), 0, 0], color: PAL.gold, mat: "metal", bevel: 0.02 });
    if (back) p.box(0.06, 0.5, 0.06, { at: [s * (w / 2 - 0.15), 0.6, -0.24], rot: [-0.15, 0, 0], color: PAL.gold, mat: "metal", bevel: 0.015 });
  });
  for (let i = 0; i < 5; i += 1) p.box(w, 0.045, 0.095, { at: [0, 0.43, -0.22 + i * 0.112], color: i % 2 ? 0x9a6238 : 0x8a5630, mat: "satin", bevel: 0.012 });
  if (back) for (let i = 0; i < 3; i += 1) p.box(w, 0.1, 0.04, { at: [0, 0.6 + i * 0.13, -0.235 - i * 0.02], rot: [-0.15, 0, 0], color: i % 2 ? 0x9a6238 : 0x8a5630, mat: "satin", bevel: 0.012 });
});

// ─── Mandalay Place: counters ──────────────────────────────────────────────

/** Backdrop, floor and counter shared by the staffed booths: `w` × 2.8, clerk in the middle. */
function staffedBooth(p, { w, c, accent, title, key = title }) {
  p.block(w, 0.06, 2.8, { color: 0x1c1420, mat: "lacquer", bevel: 0.02 });
  p.block(w, 2.5, 0.16, { at: [0, 0, -1.3], color: c, mat: "satin", bevel: 0.03 });
  p.mirror((s) => p.block(0.2, 2.6, 0.3, { at: [s * (w / 2 - 0.1), 0, -1.24], color: PAL.goldDeep, grad: PAL.gold, mat: "metal", bevel: 0.04 }));
  p.box(w + 0.1, 0.56, 0.3, { at: [0, 2.72, -1.2], rot: [-0.16, 0, 0], color: 0x140c16, mat: "lacquer", bevel: 0.05 });
  p.picture(w - 0.3, 0.44, { key: `booth-${key}`, at: [0, 2.74, -1.04], rot: [-0.16, 0, 0], res: 512, boost: 1.4, draw: fascia(title, c, accent) });
  p.block(w, 0.9, 0.56, { at: [0, 0, 0.92], color: c, mat: "gloss", bevel: 0.04 });
  p.box(w + 0.1, 0.07, 0.72, { at: [0, 0.94, 0.94], color: 0xf0e2c8, mat: "lacquer", bevel: 0.025 });
  p.box(w - 0.1, 0.03, 0.02, { at: [0, 0.85, 1.215], color: accent, mat: "glow", boost: 1.8, bevel: 0 });
  p.box(w - 0.1, 0.06, 0.03, { at: [0, 0.1, 1.205], color: PAL.gold, mat: "metal", bevel: 0.01 });
  p.light({ at: [0, 3, 0], color: accent, intensity: 7, distance: 5.5, halo: 2.6, haloAlpha: 0.14 });
}

const LOTTO = [0xe8384a, 0xffc22e, 0x2f8fe0, 0x3fb45a, 0xf07ab8, 0xfaf4e6];

/** Lottery counter: jackpot board behind, scratcher racks in front. */
defineProp("lotteryCounter", (p, { w = 5 }) => {
  staffedBooth(p, { w, c: 0x1f6a48, accent: 0xffe07a, title: "Mandalay Mega" });
  p.picture(w - 1, 1.3, {
    key: "lotto-board", at: [0, 1.7, -1.21], res: 512, boost: 1.2,
    draw: (ctx, cw, h) => {
      wash(ctx, cw, h, 0x0c3a2a, 0x04160f);
      letter(ctx, cw, h, "TONIGHT'S ESTIMATED JACKPOT", 0.14, 0.1, "#bff0c8", FONT_UI, { weight: 700 });
      letter(ctx, cw, h, "$41,000,000", 0.38, 0.32, "#ffe58a", FONT_UI, { weight: 800 });
      [7, 13, 24, 31, 40, 8].forEach((n, i) => {
        const x = cw * (0.14 + i * 0.144);
        ctx.fillStyle = css(LOTTO[i]); ctx.beginPath(); ctx.arc(x, h * 0.7, h * 0.105, 0, 7); ctx.fill();
        ctx.fillStyle = i === 5 ? "#8a1420" : "#fff"; ctx.font = `800 ${h * 0.12}px ${FONT_UI}`; ctx.fillText(String(n), x, h * 0.71);
      });
      letter(ctx, cw, h, "Odds: do not ask", 0.91, 0.08, "#8ac8a0", FONT_UI, { weight: 600 });
    },
  });
  const n = Math.floor((w - 0.4) / 0.36);
  for (let i = 0; i < n; i += 1) {
    const x = ((i + 0.5) / n - 0.5) * (w - 0.3); const c = LOTTO[i % 6];
    p.box(0.28, 0.42, 0.02, { at: [x, 0.46, 1.215], color: c, grad: 0xfff4d0, mat: "gloss", bevel: 0.006 });
    p.sphere(0.06, { at: [x, 0.5, 1.226], scale: [1, 1, 0.3], color: PAL.goldLight, mat: "metal", seg: 8 });
  }
  for (const x of [-1.7, 1.5]) {
    p.box(0.44, 0.34, 0.05, { at: [x, 1.16, 1.02], rot: [-0.35, 0, 0], color: 0x15101c, mat: "gloss", bevel: 0.015 });
    p.box(0.38, 0.27, 0.01, { at: [x, 1.17, 1.05], rot: [-0.35, 0, 0], color: 0x8af0b0, mat: "glow", boost: 0.8, bevel: 0 });
  }
  for (let i = 0; i < 4; i += 1) p.box(0.1, 0.012, 0.34, { at: [0.5 + i * 0.13, 0.99, 1.06], rot: [0, i * 0.12 - 0.2, 0], color: LOTTO[i], mat: "satin", bevel: 0 });
}, { solid: [5, 2.8] });

/** Glass globe of tumbling lottery balls on a brass stand, 1 × 1. */
defineProp("lottoGlobe", (p) => {
  p.lathe([[0.001, 0], [0.46, 0], [0.48, 0.06], [0.3, 0.14], [0.26, 0.62], [0.36, 0.76], [0.38, 0.84], [0.001, 0.84]], { color: 0x8a1c34, mat: "lacquer", seg: 30 });
  for (const [r, y] of [[0.48, 0.05], [0.38, 0.82]]) p.torus(r, 0.025, { at: [0, y, 0], rot: RING, color: PAL.gold, mat: "metal", seg: 32 });
  p.radial(8, 0.29, (i) => p.sphere(0.035, { at: [0, 0.4, 0], color: i % 2 ? 0xffe28a : 0xff8a5a, mat: "glow", boost: 1.6, seg: 8 }));
  p.sphere(0.6, { at: [0, 1.4, 0], color: 0xd8f4ff, mat: "glass", seg: 24 });
  p.torus(0.605, 0.022, { at: [0, 1.4, 0], color: PAL.gold, mat: "metal", seg: 40 });
  p.torus(0.605, 0.022, { at: [0, 1.4, 0], rot: [0, Math.PI / 2, 0], color: PAL.gold, mat: "metal", seg: 40 });
  p.lathe([[0.16, 0], [0.12, 0.08], [0.04, 0.12], [0.03, 0.22], [0.001, 0.24]], { at: [0, 1.98, 0], color: PAL.gold, mat: "metal", seg: 18 });
  for (const [k, speed] of [[0, 1.7], [1, -1.3]]) p.move({ at: [0, 1.4, 0] }, (m) => {
    for (let i = 0; i < 16; i += 1) {
      const a = i * 2.4 + k; const e = (((i * 7) % 16) / 16 - 0.5) * 2; const r = 0.46 * (0.72 + 0.28 * ((i * 5) % 7) / 7);
      m.sphere(0.085, { at: [Math.cos(a) * Math.sqrt(1 - e * e) * r, e * r, Math.sin(a) * Math.sqrt(1 - e * e) * r], color: LOTTO[(i + k) % 6], mat: "lacquer", seg: 12 });
    }
  }, (o, t) => { o.rotation.set(t * speed, t * 0.9, Math.sin(t * 1.3) * 0.8); });
  p.halo({ at: [0, 1.4, 0.4], color: 0xffe28a, size: 2, alpha: 0.18 });
}, { solid: [1, 1] });

function suitcase(p, at, c, { w = 0.5, h = 0.36, d = 0.3, ry = 0 } = {}) {
  p.group({ at, rot: [0, ry, 0] }, () => {
    p.block(w, h, d, { color: c, mat: "gloss", bevel: 0.05 });
    p.mirror((s) => p.box(0.04, h + 0.012, d + 0.012, { at: [s * w * 0.3, h / 2, 0], color: PAL.gold, mat: "metal", bevel: 0.01 }));
    p.torus(0.06, 0.014, { at: [0, h, 0], arc: Math.PI, color: 0x2a1a14, mat: "satin", seg: 10 });
  });
}

function shoppingBag(p, at, c, k = 1, ry = 0) {
  p.group({ at, rot: [0, ry, 0], scale: k }, () => {
    p.block(0.3, 0.36, 0.16, { color: c, mat: "satin", bevel: 0.01 });
    p.box(0.24, 0.02, 0.1, { at: [0, 0.37, 0], color: 0xfffaf0, mat: "fabric", bevel: 0 });
    p.mirror((s) => p.torus(0.07, 0.008, { at: [0, 0.36, s * 0.07], arc: Math.PI, color: PAL.goldLight, mat: "satin", seg: 10, tubeSeg: 5 }));
    p.sphere(0.05, { at: [0, 0.2, 0.08], scale: [1, 1, 0.2], color: PAL.goldLight, mat: "metal", seg: 8 });
  });
}

/** Shopping-bag check: numbered cubbies full of other people's decisions. */
defineProp("bagCheck", (p, { w = 5 }) => {
  staffedBooth(p, { w, c: 0x2a4a72, accent: 0x9fdcff, title: "Bag Check" });
  const tones = [0xb0522c, 0x7a2440, 0x2f8f8c, 0xd8a24a, 0x4a3a7a, 0xe8d8b8];
  p.group({ at: [0, 0, -1.05] }, () => {
    for (let r = 0; r <= 3; r += 1) p.box(w - 0.6, 0.05, 0.4, { at: [0, 0.35 + r * 0.6, 0], color: PAL.oak, mat: "satin", bevel: 0.01 });
    const n = 6;
    for (let i = 0; i <= n; i += 1) p.box(0.05, 1.85, 0.4, { at: [(i / n - 0.5) * (w - 0.6), 1.26, 0], color: PAL.oak, mat: "satin", bevel: 0.01 });
    for (let r = 0; r < 3; r += 1) for (let i = 0; i < n; i += 1) {
      const at = [((i + 0.5) / n - 0.5) * (w - 0.6), 0.38 + r * 0.6, 0]; const c = tones[(i * 5 + r * 2) % 6];
      if ((i + r) % 3 === 0) suitcase(p, at, c); else shoppingBag(p, at, c, 1.1, (p.rand() - 0.5) * 0.5);
    }
  });
  for (let i = 0; i < 5; i += 1) p.box(0.7, 0.5, 0.02, { at: [(i - 2) * 0.94, 0.45, 1.21], color: 0x3a5f8c, mat: "gloss", bevel: 0.01 });
  suitcase(p, [-1.7, 0.98, 0.95], 0xd2683a, { ry: 0.2 }); shoppingBag(p, [-1.1, 0.98, 0.95], 0xf25c8a, 1, -0.2);
  p.sphere(0.08, { at: [1.1, 0.98, 1.05], to: Math.PI / 2, color: PAL.gold, mat: "metal", seg: 14 });
  p.sphere(0.018, { at: [1.1, 1.07, 1.05], color: PAL.gold, mat: "metal", seg: 8 });
  p.box(0.4, 0.03, 0.28, { at: [1.75, 0.99, 1], rot: [0, -0.2, 0], color: 0xfaf4e6, bevel: 0.006 });
}, { solid: [5, 2.8] });

/** Coffee bar, `w` × 1, customers on +Z. */
defineProp("cafeBar", (p, { w = 4, name = "Grounds for Appeal" }) => {
  p.block(w, 0.9, 0.64, { at: [0, 0, 0.1], color: 0x7a3a24, mat: "gloss", bevel: 0.04 });
  const tiles = Math.round(w / 0.2);
  for (let r = 0; r < 3; r += 1) for (let i = 0; i < tiles; i += 1) p.box(0.17, 0.17, 0.02, { at: [((i + 0.5) / tiles - 0.5) * w, 0.24 + r * 0.2, 0.425], color: [0x2f9a94, 0xf0e2c8, 0x1f7078][(i + r * 2) % 3], mat: "gloss", bevel: 0 });
  p.box(w + 0.12, 0.07, 0.86, { at: [0, 0.94, 0.12], color: 0xf0e2c8, mat: "lacquer", bevel: 0.025 });
  p.block(w, 1.5, 0.12, { at: [0, 0, -0.42], color: PAL.walnut, mat: "satin", bevel: 0.02 });
  p.box(w, 0.5, 0.1, { at: [0, 1.72, -0.4], rot: [-0.3, 0, 0], color: 0x140c16, mat: "lacquer", bevel: 0.02 });
  p.picture(w - 0.1, 0.44, { key: `cafe-${name}`, at: [0, 1.735, -0.345], rot: [-0.3, 0, 0], res: 512, boost: 1.25, draw: fascia(name, 0x5a2414, 0xffb870) });
  // Espresso machine, grinder, pastry case, cups.
  p.group({ at: [-w * 0.28, 0.98, 0] }, () => {
    p.block(0.8, 0.42, 0.42, { color: 0xb3263e, mat: "lacquer", bevel: 0.05 });
    p.box(0.84, 0.05, 0.46, { at: [0, 0.44, 0], color: PAL.chrome, mat: "metal", bevel: 0.015 });
    p.mirror((s) => { p.cyl(0.05, 0.05, 0.07, { at: [s * 0.2, 0.2, 0.24], color: PAL.chrome, mat: "metal", seg: 12 }); p.box(0.03, 0.025, 0.2, { at: [s * 0.2, 0.18, 0.34], color: 0x17121c, bevel: 0.008 }); });
    for (let i = 0; i < 8; i += 1) p.cyl(0.045, 0.035, 0.07, { at: [-0.3 + (i % 4) * 0.2, 0.5, i < 4 ? -0.08 : 0.1], color: 0xfaf4e6, mat: "gloss", seg: 10 });
  });
  p.group({ at: [w * 0.2, 0.98, 0.05] }, () => {
    p.box(1.3, 0.04, 0.5, { at: [0, 0.02, 0], color: PAL.gold, mat: "metal", bevel: 0.01 });
    for (let i = 0; i < 10; i += 1) p.capsule(0.05, 0.07, { at: [-0.52 + (i % 5) * 0.26, 0.09, i < 5 ? -0.1 : 0.12], rot: [0, p.rand() * 3, Math.PI / 2], color: [0xd8923c, 0x8a4a24, 0xf0b8c0][i % 3], mat: "satin", seg: 8 });
    p.box(1.3, 0.34, 0.5, { at: [0, 0.2, 0], color: 0xd8f0f4, mat: "glass", bevel: 0 });
  });
  p.light({ at: [0, 2.9, 0.7], color: 0xffb870, intensity: 6, distance: 5, halo: 2.2, haloAlpha: 0.16 });
}, { solid: [4, 1] });

/** Bistro table with two or more bentwood chairs around it. */
defineProp("bistroSet", (p, { chairs = 2, c = 0x2f8f8c }) => {
  p.lathe([[0.001, 0], [0.24, 0], [0.25, 0.03], [0.04, 0.07], [0.035, 0.68], [0.001, 0.68]], { color: 0x2a1c20, mat: "satin", seg: 18 });
  p.cyl(0.42, 0.42, 0.04, { at: [0, 0.7, 0], color: 0xf0e2c8, mat: "gloss", seg: 28 });
  p.torus(0.42, 0.016, { at: [0, 0.7, 0], rot: RING, color: PAL.gold, mat: "metal", seg: 28 });
  p.group({ at: [0.14, 0.72, 0.1] }, () => { p.cyl(0.055, 0.04, 0.07, { at: [0, 0.045, 0], color: 0xfaf4e6, mat: "gloss", seg: 12 }); p.cyl(0.05, 0.05, 0.008, { at: [0, 0.078, 0], color: 0x4a2414, seg: 12 }); p.cyl(0.09, 0.08, 0.012, { at: [0, 0.008, 0], color: 0xfaf4e6, mat: "gloss", seg: 14 }); });
  p.capsule(0.045, 0.08, { at: [-0.15, 0.76, -0.04], rot: [0, 0.5, Math.PI / 2], color: 0xd8923c, seg: 8 });
  p.radial(chairs, 0.78, () => {
    p.radial(4, 0.17, () => p.post(0.018, 0.44, { color: PAL.gold, mat: "metal", seg: 6 }), { start: Math.PI / 4 });
    p.cyl(0.21, 0.2, 0.06, { at: [0, 0.46, 0], color: c, mat: "satin", seg: 18 });
    p.torus(0.2, 0.02, { at: [0, 0.6, 0.04], rot: [0, 0, 0], arc: Math.PI, scale: [1, 1.5, 1], color: PAL.gold, mat: "metal", seg: 16 });
  }, { start: Math.PI / 2 });
}, { solid: [1, 1] });

/** Coin massage recliner. */
defineProp("massageChair", (p, { c = 0x3a2430 }) => {
  p.block(0.72, 0.3, 0.9, { color: 0x17121c, mat: "gloss", bevel: 0.08 });
  p.box(0.56, 0.2, 0.7, { at: [0, 0.38, 0.1], color: c, mat: "satin", bevel: 0.08, seg: 3 });
  p.box(0.58, 0.86, 0.22, { at: [0, 0.82, -0.36], rot: [-0.32, 0, 0], color: c, mat: "satin", bevel: 0.09, seg: 3 });
  p.capsule(0.08, 0.3, { at: [0, 1.2, -0.38], rot: [0, 0, Math.PI / 2], color: PAL.goldLight, mat: "satin", seg: 10 });
  p.box(0.5, 0.16, 0.4, { at: [0, 0.26, 0.62], rot: [0.45, 0, 0], color: c, mat: "satin", bevel: 0.06 });
  p.mirror((s) => { p.box(0.15, 0.2, 0.78, { at: [s * 0.36, 0.5, 0.02], color: 0x231a2c, mat: "gloss", bevel: 0.06 }); p.box(0.02, 0.03, 0.6, { at: [s * 0.44, 0.42, 0.02], color: 0x7de8e0, mat: "glow", boost: 1.6, bevel: 0 }); });
  p.box(0.12, 0.1, 0.16, { at: [0.36, 0.63, 0.22], rot: [-0.4, 0, 0], color: 0x9fdcff, mat: "glow", boost: 1, bevel: 0.01 });
}, { solid: [0.9, 1.2] });

/** Oversized gold shopping bag for photographs. */
defineProp("giantBag", (p) => {
  p.cyl(1.05, 1.12, 0.16, { at: [0, 0.08, 0], color: 0x1c1420, mat: "lacquer", seg: 40 });
  p.torus(1.07, 0.02, { at: [0, 0.16, 0], rot: RING, color: PAL.goldLight, mat: "glow", boost: 1.7, seg: 48 });
  p.block(1.25, 1.4, 0.62, { at: [0, 0.16, 0], color: PAL.goldDeep, grad: PAL.goldLight, mat: "metal", bevel: 0.05 });
  p.picture(1.05, 0.8, { key: "giant-bag", at: [0, 0.9, 0.315], res: 256, lit: true, finish: { roughness: 0.4 }, draw: face(0x8a1c34, 0x5a0f22, ["Shoppes at", 0.27, 0.13, "#ffe0a0"], ["Mandalay", 0.52, 0.3, "#fff2d0", FONT_SCRIPT], ["all sales are feelings", 0.8, 0.08, "#ffd0a0", FONT_UI]) });
  p.mirror((s) => p.torus(0.3, 0.03, { at: [0, 1.55, s * 0.24], arc: Math.PI, color: 0x8a1c34, mat: "satin", seg: 24 }));
  for (let i = 0; i < 9; i += 1) p.blobby(0.17, { at: [(p.rand() - 0.5) * 0.9, 1.6 + p.rand() * 0.12, (p.rand() - 0.5) * 0.36], color: [0xfff2e0, 0xffd0dc][i % 2], mat: "fabric", rough: 0.5 });
  p.halo({ at: [0, 1.1, 0.7], color: PAL.goldLight, size: 2.4, alpha: 0.14 });
}, { solid: [2, 1.6] });

/** Compass rose inlaid in the floor, radius `r`. */
defineProp("floorMedallion", (p, { r = 2.2, text = "MANDALAY PLACE · LAS VEGAS · " }) => {
  p.shadow = false;
  p.picture(r * 2, r * 2, {
    key: `medallion-${text}`, at: [0, 0.015, 0], rot: FLAT, res: 768, lit: true, transparent: true, finish: { roughness: 0.4 },
    draw: (ctx, w) => {
      const c = w / 2; const disc = (k, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(c, c, c * k, 0, 7); ctx.fill(); };
      disc(0.99, "#c08a3c"); disc(0.965, "#5a1a2c"); disc(0.76, "#c08a3c"); disc(0.74, "#e8d8b8"); disc(0.7, "#17606a");
      ctx.save(); ctx.translate(c, c);
      for (const [len, wide, light, dark, off] of [[0.62, 0.1, "#d8a850", "#8a5a24", Math.PI / 4], [0.7, 0.14, "#f4e2b8", "#b8842e", 0]]) for (let i = 0; i < 4; i += 1) {
        ctx.save(); ctx.rotate(i * Math.PI / 2 + off);
        for (const side of [1, -1]) { ctx.fillStyle = side > 0 ? light : dark; ctx.beginPath(); ctx.moveTo(0, -c * len); ctx.lineTo(side * c * wide, -c * wide); ctx.lineTo(0, 0); ctx.fill(); }
        ctx.restore();
      }
      ctx.fillStyle = "#f2d9a0"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `${w * 0.075}px ${FONT_DISPLAY}`;
      const chars = [...text]; chars.forEach((ch, i) => { ctx.save(); ctx.rotate((i / chars.length) * Math.PI * 2 - 1.2); ctx.fillText(ch, 0, -c * 0.865); ctx.restore(); });
      ctx.restore();
      disc(0.09, "#c08a3c"); disc(0.06, "#5a1a2c");
    },
  });
});

/** Two-wheeled gelato cart, 1.9 × 1. */
defineProp("gelatoCart", (p) => {
  p.block(1.7, 0.62, 0.8, { at: [0, 0.22, 0], color: 0xf2a8b8, mat: "gloss", bevel: 0.07 });
  p.box(1.72, 0.06, 0.82, { at: [0, 0.32, 0], color: PAL.gold, mat: "metal", bevel: 0.015 });
  p.box(1.8, 0.06, 0.92, { at: [0, 0.86, 0], color: 0xfaf0dc, mat: "lacquer", bevel: 0.02 });
  for (let i = 0; i < 10; i += 1) p.cyl(0.075, 0.075, 0.02, { at: [-0.77 + i * 0.171, 0.8, 0.41], rot: RING, color: i % 2 ? 0xfaf0dc : 0x2fb6b4, mat: "satin", seg: 12 });
  const flavours = [0xf7d9e0, 0x9fd8a0, 0x6a3a24, 0xffb04a, 0xf25c8a, 0xf6ecd0, 0x8ad0e8, 0xc8a0e8];
  flavours.forEach((c, i) => {
    const at = [-0.6 + (i % 4) * 0.33, 0.89, i < 4 ? -0.17 : 0.17];
    p.cyl(0.14, 0.14, 0.05, { at, color: PAL.chrome, mat: "metal", seg: 16 });
    p.sphere(0.125, { at: [at[0], 0.93, at[2]], scale: [1, 0.62, 1], color: c, mat: "satin", seg: 12 });
  });
  for (let i = 0; i < 3; i += 1) p.cone(0.055, 0.2, { at: [0.72, 0.97 + i * 0.07, -0.12], rot: [Math.PI, 0, 0], color: 0xd89a4c, mat: "matte", seg: 10 });
  p.mirror((s) => p.group({ at: [0.45, 0.24, s * 0.46], rot: [0, 0, 0] }, () => {
    p.torus(0.23, 0.025, { color: PAL.gold, mat: "metal", seg: 24 });
    for (let k = 0; k < 4; k += 1) p.box(0.44, 0.02, 0.02, { rot: [0, 0, (k * Math.PI) / 4], color: PAL.gold, mat: "metal", bevel: 0 });
  }));
  p.mirror((s) => p.tube([[-0.8, 0.6, s * 0.3], [-1.05, 0.72, s * 0.3], [-1.12, 0.8, s * 0.2]], 0.025, { color: PAL.gold, mat: "metal" }));
  p.picture(1.2, 0.26, { key: "gelato-cart", at: [-0.1, 0.56, 0.405], res: 256, lit: true, draw: face(0xf2a8b8, 0xf2a8b8, ["The Cold Streak", 0.54, 0.78, "#8a1c44", FONT_SCRIPT]) });
}, { solid: [2, 1] });

// ─── Sky bridge ────────────────────────────────────────────────────────────

/** One bay of the glazed wall, `w` long, inner side on +Z. The ribs arch in overhead. */
defineProp("bridgeBay", (p, { w = 2, rib = true }) => {
  p.block(w, 0.3, 0.28, { at: [0, 0, -0.1], color: 0x6a3a24, mat: "gloss", bevel: 0.03 });
  p.box(w, 0.05, 0.38, { at: [0, 0.32, -0.08], color: PAL.gold, mat: "metal", bevel: 0.012 });
  p.box(w, 0.03, 0.03, { at: [0, 0.06, 0.06], color: 0xffb86a, mat: "glow", boost: 1.9, bevel: 0 });
  p.group({ at: [0, 0.34, -0.08], rot: [-0.1, 0, 0] }, () => {
    p.box(w, 2.1, 0.02, { at: [0, 1.05, 0], color: GLAZE, mat: "glass", bevel: 0 });
    for (const y of [0.75, 1.5]) p.box(w, 0.03, 0.05, { at: [0, y, 0], color: PAL.gold, mat: "metal", bevel: 0 });
    p.box(w, 0.1, 0.16, { at: [0, 2.12, 0], color: PAL.gold, mat: "metal", bevel: 0.025 });
    p.box(0.08, 2.1, 0.12, { at: [-w / 2, 1.05, 0], color: PAL.goldDeep, grad: PAL.gold, mat: "metal", bevel: 0.02 });
    p.box(0.035, 2.1, 0.06, { at: [0, 1.05, 0], color: PAL.gold, mat: "metal", bevel: 0 });
  });
  if (rib) p.tube([[-w / 2, 2.4, -0.3], [-w / 2, 2.95, -0.12], [-w / 2, 3.3, 0.35], [-w / 2, 3.42, 0.95]], 0.05, { color: PAL.gold, mat: "metal", steps: 12 });
  if (rib) { p.sphere(0.1, { at: [-w / 2, 3.36, 0.98], color: 0xffd9a0, mat: "glow", boost: 1.8, seg: 10 }); p.halo({ at: [-w / 2, 3.3, 1], color: 0xffc27a, size: 1.3, alpha: 0.2 }); }
});

/** The bridge's end wall, `w` wide, with a clear opening for the door `dx` off centre. */
defineProp("bridgePortal", (p, { w = 8, dx = 0.5, text = "Convention Center", sub = "badges past this point, dignity optional" }) => {
  p.mirror((s) => {
    const side = w / 2 - s * dx - 1.1; const mid = dx + s * (1.1 + side / 2); const bays = Math.round(side / 0.85);
    p.block(side, 2.9, 0.24, { at: [mid, 0, -0.14], color: 0x5a1f30, mat: "satin", bevel: 0.03 });
    p.block(side, 0.34, 0.14, { at: [mid, 0, 0.02], color: PAL.walnut, mat: "gloss", bevel: 0.03 });
    for (let i = 0; i <= bays; i += 1) p.block(0.09, 2.7, 0.08, { at: [mid + (i / bays - 0.5) * (side - 0.1), 0.05, 0.02], color: PAL.gold, mat: "metal", bevel: 0.02 });
    for (let i = 0; i < bays; i += 1) p.box(side / bays - 0.4, 1.5, 0.03, { at: [mid + ((i + 0.5) / bays - 0.5) * (side - 0.1), 1.45, 0], color: 0xffa860, grad: 0xffe0b0, mat: "glow", boost: 0.55, bevel: 0 });
  });
  p.box(w + 0.1, 0.96, 0.34, { at: [0, 3.18, -0.06], color: 0x140c16, mat: "lacquer", bevel: 0.06 });
  p.box(w + 0.2, 0.08, 0.42, { at: [0, 3.7, -0.06], color: PAL.gold, mat: "metal", bevel: 0.025 });
  p.box(w - 0.2, 0.04, 0.03, { at: [0, 2.68, 0.12], color: 0xffb86a, mat: "glow", boost: 1.8, bevel: 0 });
  p.picture(w - 1, 0.74, { key: `portal-${text}`, at: [0, 3.27, 0.12], res: 768, boost: 1.3, draw: face(0x1c0f1c, 0x0c0610, [sub, 0.14, 0.17, "#e8a888", FONT_UI], [text.toUpperCase(), 0.56, 0.56, "#ffdc94"]) });
  p.light({ at: [dx, 2.9, 1.4], color: 0xffc27a, intensity: 6, distance: 6, halo: 0 });
});

/** Pair of moving walkways, 2.6 wide and `len` long, running north and south. */
defineProp("movingWalkway", (p, { len = 7.5 }) => {
  p.box(2.6, 0.06, len + 0.7, { at: [0, 0.03, 0], color: PAL.steel, mat: "brushed", bevel: 0.02 });
  for (const s of [1, -1]) p.box(2.3, 0.02, 0.06, { at: [0, 0.065, s * (len / 2 + 0.12)], color: 0xffd45a, mat: "glow", boost: 1.2, bevel: 0 });
  for (const x of [-1.24, 0, 1.24]) {
    p.block(0.14, 0.24, len, { at: [x, 0, 0], color: 0x2a1c30, mat: "lacquer", bevel: 0.03 });
    p.box(0.03, 0.55, len - 0.2, { at: [x, 0.5, 0], color: 0x5fa8b4, mat: "glass", bevel: 0 });
    p.mirror((s) => p.box(0.02, 0.03, len - 0.2, { at: [x + s * 0.075, 0.2, 0], color: 0x7de8e0, mat: "glow", boost: 1.7, bevel: 0 }));
    p.tube([[x, 0.12, len / 2 + 0.05], [x, 0.5, len / 2 + 0.16], [x, 0.8, len / 2 - 0.1], [x, 0.81, 0], [x, 0.8, -len / 2 + 0.1], [x, 0.5, -len / 2 - 0.16], [x, 0.12, -len / 2 - 0.05]], 0.05, { color: 0x8a1c34, mat: "satin", steps: 36, seg: 8, tension: 0.15 });
  }
  const pitch = 0.5; const n = Math.floor((len - 0.1) / pitch) - 1;
  for (const s of [1, -1]) p.move({ at: [s * 0.62, 0.075, 0] }, (m) => {
    m.shadow = false;
    for (let i = 0; i < n; i += 1) {
      const z = (i - (n - 1) / 2) * pitch;
      m.box(1.04, 0.012, pitch - 0.03, { at: [0, 0, z], color: 0x3a3844, mat: "brushed", bevel: 0 });
      if (i % 3 === 1) m.mirror((k) => m.box(0.28, 0.008, 0.06, { at: [k * 0.09, 0.012, z], rot: [0, k * s * 0.7, 0], color: 0xffc85a, mat: "glow", boost: 0.9, bevel: 0 }));
    }
  }, (o, t) => { o.position.z = -s * (((t * 0.55) % 1.5) - 0.75) * 0.32; });
}, { solid: [2.6, 7.5] });

/** Woven rug, open guitar case, microphone and a lantern or two. */
defineProp("buskerPitch", (p) => {
  p.picture(3, 2.1, {
    key: "busker-rug", at: [0, 0.018, 0.1], rot: FLAT, res: 512, lit: true, finish: { roughness: 0.95 },
    draw: (ctx, w, h) => {
      ctx.fillStyle = "#6a1f2c"; ctx.fillRect(0, 0, w, h);
      const band = (k, c) => { ctx.strokeStyle = c; ctx.lineWidth = h * 0.05; ctx.strokeRect(w * k, w * k, w - 2 * w * k, h - 2 * w * k); };
      band(0.03, "#e0a44a"); band(0.075, "#173f56"); band(0.12, "#c8502c");
      for (let i = 0; i < 3; i += 1) {
        const x = w * (0.28 + i * 0.22); const y = h / 2;
        [["#e0a44a", 0.24], ["#173f56", 0.18], ["#f0dcb0", 0.11], ["#c8502c", 0.06]].forEach(([c, k]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, y - h * k); ctx.lineTo(x + h * k, y); ctx.lineTo(x, y + h * k); ctx.lineTo(x - h * k, y); ctx.fill(); });
      }
      ctx.fillStyle = "#f0dcb0"; for (let i = 0; i < 26; i += 1) for (const x of [0.004, 0.978]) ctx.fillRect(w * x, (i / 26) * h, w * 0.018, h * 0.018);
    },
  });
  p.tube([[-0.95, 0.04, -0.3], [-0.6, 0.03, 0.05], [-0.2, 0.03, -0.35], [0, 0.03, -0.2]], 0.014, { color: 0x15101c });
  p.group({ at: [0.32, 0.02, 0.3] }, () => {
    p.cyl(0.14, 0.16, 0.03, { at: [0, 0.015, 0], color: 0x1c1822, mat: "gloss", seg: 18 });
    p.post(0.013, 1.12, { color: PAL.chrome, mat: "metal", seg: 8 });
    p.capsule(0.035, 0.07, { at: [-0.05, 1.16, -0.04], rot: [0.5, 0, 0.6], color: 0x2a2632, mat: "metal", seg: 10 });
  });
  // The case: velvet lining, coins and folded notes.
  p.group({ at: [-0.35, 0.03, 0.86], rot: [0, 0.12, 0] }, () => {
    const body = (h, y, c, k, mat) => { p.box(0.5 * k, h, 0.38 * k, { at: [-0.36, y, 0], color: c, mat, bevel: h * 0.4 }); p.box(0.72, h, 0.2 * k, { at: [0.2, y, 0], color: c, mat, bevel: h * 0.4 }); };
    body(0.1, 0.05, 0x1c1418, 1, "gloss"); body(0.02, 0.1, 0xa82438, 0.86, "fabric");
    p.group({ at: [0, 0.1, -0.2], rot: [-1.95, 0, 0] }, () => { p.box(0.5, 0.05, 0.38, { at: [-0.36, 0, 0.19], color: 0x1c1418, mat: "gloss", bevel: 0.02 }); p.box(0.72, 0.05, 0.2, { at: [0.2, 0, 0.12], color: 0x1c1418, mat: "gloss", bevel: 0.02 }); });
    for (let i = 0; i < 16; i += 1) p.cyl(0.024, 0.024, 0.008, { at: [-0.4 + (p.rand() - 0.5) * 0.36, 0.118 + (i % 3) * 0.006, (p.rand() - 0.5) * 0.26], rot: [p.rand() * 0.3, 0, 0], color: i % 4 ? PAL.gold : PAL.chrome, mat: "metal", seg: 10 });
    for (let i = 0; i < 4; i += 1) p.box(0.13, 0.006, 0.06, { at: [0 + i * 0.12, 0.12, (p.rand() - 0.5) * 0.06], rot: [0.1, p.rand() * 2, 0], color: 0x6aa87a, bevel: 0 });
  });
  p.group({ at: [1.12, 0.02, 0.62], rot: [0, -0.35, 0] }, () => {
    p.box(0.52, 0.42, 0.03, { at: [0, 0.24, 0], rot: [-0.24, 0, 0], color: PAL.oak, bevel: 0.01 });
    p.picture(0.46, 0.36, { key: "busker-card", at: [0, 0.243, 0.018], rot: [-0.24, 0, 0], res: 192, lit: true, draw: face(0x1c2a26, 0x14201c, ["Songs", 0.24, 0.26, "#fff4d8", FONT_SCRIPT], ["tips accepted", 0.5, 0.13, "#ffd98a", FONT_UI], ["Freebird: $100", 0.68, 0.13, "#ffd98a", FONT_UI], ["silence: $20", 0.85, 0.12, "#ff9a8a", FONT_UI]) });
  });
  for (const [x, z] of [[1.25, -0.5], [-1.3, 0.75]]) {
    p.cyl(0.1, 0.12, 0.04, { at: [x, 0.04, z], color: PAL.gold, mat: "metal", seg: 14 }); p.cyl(0.075, 0.085, 0.2, { at: [x, 0.16, z], color: 0xffb45a, mat: "glow", boost: 1.5, seg: 12 });
    p.cone(0.12, 0.1, { at: [x, 0.31, z], color: PAL.gold, mat: "metal", seg: 14 }); p.halo({ at: [x, 0.2, z], color: 0xffa050, size: 1.3, alpha: 0.32, flicker: 0.1 });
  }
});

/** Small tube amp. */
defineProp("buskerAmp", (p) => {
  p.group({ rot: [0, 0.35, 0] }, () => {
    p.block(0.66, 0.62, 0.36, { color: 0x1c1822, mat: "satin", bevel: 0.04 });
    p.box(0.56, 0.4, 0.02, { at: [0, 0.26, 0.18], color: 0x7a5a3a, mat: "fabric", bevel: 0 });
    p.box(0.6, 0.09, 0.02, { at: [0, 0.53, 0.18], color: PAL.gold, mat: "metal", bevel: 0 });
    for (let i = 0; i < 5; i += 1) p.cyl(0.018, 0.018, 0.03, { at: [-0.2 + i * 0.09, 0.53, 0.2], rot: RING, color: 0x15101c, seg: 8 });
    p.sphere(0.016, { at: [0.24, 0.53, 0.195], color: 0xff4a3a, mat: "glow", boost: 2, seg: 8 });
  });
}, { solid: [0.8, 0.6] });

/** Steel-string guitar held across the body of whoever stands on the origin. */
defineProp("heldGuitar", (p) => {
  p.grounding = 0;
  p.group({ at: [0, 0.8, 0.27], rot: [-0.12, 0, 0.42] }, () => {
    p.cyl(0.17, 0.17, 0.08, { at: [-0.12, 0, 0], rot: RING, color: 0xc87a34, mat: "lacquer", seg: 24 });
    p.cyl(0.13, 0.13, 0.08, { at: [0.07, 0, 0], rot: RING, color: 0xc87a34, mat: "lacquer", seg: 22 });
    p.cyl(0.055, 0.055, 0.084, { at: [0.0, 0, 0.001], rot: RING, color: 0x1c1010, seg: 16 });
    p.box(0.5, 0.05, 0.03, { at: [0.4, 0, 0.04], color: 0x3a2014, mat: "satin", bevel: 0.008 });
    p.box(0.13, 0.075, 0.03, { at: [0.7, 0, 0.035], color: 0x2a160e, mat: "gloss", bevel: 0.012 });
    p.box(0.05, 0.1, 0.02, { at: [-0.18, 0, 0.045], color: 0x2a160e, bevel: 0.005 });
    p.box(0.86, 0.022, 0.004, { at: [0.24, 0, 0.06], color: 0xf4e8d0, mat: "metal", bevel: 0 });
  });
});

/** Brass finger-post. `ways`: [text, heading] where heading is "left" | "right" | "up" | "down". */
defineProp("wayfinder", (p, { ways = [] }) => {
  const arrow = { left: "←", right: "→", up: "↑", down: "↓" };
  p.lathe([[0.001, 0], [0.24, 0], [0.25, 0.04], [0.08, 0.1], [0.04, 0.16], [0.04, 2.02], [0.001, 2.02]], { color: PAL.gold, mat: "metal", seg: 18 });
  p.sphere(0.1, { at: [0, 2.1, 0], color: 0xffe0a0, mat: "glow", boost: 1.5, seg: 12 });
  ways.forEach(([text, to], i) => {
    const y = 1.76 - i * 0.36; const s = to === "left" ? -1 : 1; const flat = to === "up" || to === "down";
    p.extrude([[-0.66, -0.15], [0.62, -0.15], [flat ? 0.62 : 0.8, 0], [0.62, 0.15], [-0.66, 0.15]].map(([x, yy]) => [x * s, yy]), 0.05, { at: [0, y, 0.07], color: [0x8a1c34, 0x17606a, 0x5a3a14][i % 3], mat: "lacquer", bevel: 0.012 });
    p.picture(1.2, 0.24, { key: `way-${text}-${to}`, at: [0, y, 0.112], res: 256, boost: 1.1, transparent: true, draw: (ctx, w, h) => letter(ctx, w, h, to === "left" ? `${arrow[to]}  ${text}` : `${text}  ${arrow[to]}`, 0.54, 0.62, "#fff0cc") });
  });
  p.halo({ at: [0, 2.1, 0], color: 0xffd9a0, size: 1.1, alpha: 0.24 });
}, { solid: [0.6, 0.6] });

/** Coin-operated binoculars, looking along -Z. */
defineProp("viewfinder", (p) => {
  p.lathe([[0.001, 0], [0.24, 0], [0.25, 0.05], [0.09, 0.12], [0.07, 0.2], [0.07, 0.95], [0.12, 1.02], [0.001, 1.04]], { color: 0x17606a, mat: "lacquer", seg: 20 });
  p.group({ at: [0, 1.18, 0], rot: [0.12, 0, 0] }, () => {
    p.box(0.42, 0.26, 0.34, { color: PAL.chrome, mat: "metal", bevel: 0.1, seg: 3 });
    p.mirror((s) => { p.cyl(0.085, 0.1, 0.22, { at: [s * 0.105, 0.01, -0.24], rot: RING, color: PAL.chrome, mat: "metal", seg: 14 }); p.cyl(0.05, 0.05, 0.08, { at: [s * 0.085, 0.02, 0.2], rot: RING, color: 0x17121c, seg: 12 }); });
    p.box(0.1, 0.07, 0.03, { at: [0, -0.07, 0.17], color: PAL.gold, mat: "metal", bevel: 0.01 });
  });
}, { solid: [0.6, 0.6] });

// ─── The Strip, seen from the bridge ───────────────────────────────────────

/** Aerial view of blocks and boulevard, `w` × 42. Emissive: the city lights itself. */
defineProp("cityGround", (p, { w = 11, road = 3, side = 1 }) => {
  p.shadow = false;
  const L = 42;
  p.picture(w, L, {
    key: `city-${w}-${road}-${side}`, rot: FLAT, res: 512, boost: 0.95,
    draw: (ctx, cw, ch) => {
      const u = cw / w; const rand = (() => { let k = side > 0 ? 7 : 41; return () => { k = (k * 16807) % 2147483647; return k / 2147483647; }; })();
      const g = ctx.createLinearGradient(0, 0, cw, 0); g.addColorStop(side > 0 ? 0 : 1, "#150b26"); g.addColorStop(side > 0 ? 1 : 0, "#3a1a42"); ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
      for (let i = 0; i < 130; i += 1) { ctx.fillStyle = ["#241236", "#2e183c", "#1a1030", "#3c2040"][Math.floor(rand() * 4)]; ctx.fillRect(rand() * cw, rand() * ch, u * (0.6 + rand() * 1.6), u * (0.6 + rand() * 1.4)); }
      for (let i = 0; i < 64; i += 1) {
        const x = rand() * cw; const y = rand() * ch; const r = u * (0.5 + rand() * 1.1); const c = ["255,170,80", "255,90,150", "90,210,230", "255,210,130"][Math.floor(rand() * 4)];
        const glow = ctx.createRadialGradient(x, y, 0, x, y, r); glow.addColorStop(0, `rgba(${c},0.5)`); glow.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = glow; ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      const street = (x, y, sw, sh) => { ctx.fillStyle = "#0e0a18"; ctx.fillRect(x, y, sw, sh); };
      for (const z of [6, 13, 21.6, 29.2, 37]) { street(0, z * u, cw, u * 0.8); ctx.fillStyle = "rgba(255,196,120,0.75)"; for (let x = 0.2; x < w; x += 0.5) ctx.fillRect(x * u, (z + 0.38) * u, u * 0.2, u * 0.035); }
      const rx = (side > 0 ? road : w - road) * u;
      street(rx - u * 1.05, 0, u * 2.1, ch);
      for (const [off, c] of [[-1.05, "255,190,110"], [1.02, "255,190,110"], [-0.03, "255,226,150"]]) { ctx.fillStyle = `rgba(${c},0.85)`; ctx.fillRect(rx + off * u, 0, u * 0.045, ch); }
      for (let z = 0; z < L; z += 0.55) for (const off of [-0.55, 0.5]) { ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(rx + off * u, z * u, u * 0.03, u * 0.26); }
      for (let i = 0; i < 420; i += 1) { ctx.fillStyle = ["#ffd28a", "#ff9ac0", "#9ae8f0", "#fff0d0"][i % 4]; ctx.globalAlpha = 0.35 + rand() * 0.6; ctx.fillRect(rand() * cw, rand() * ch, 2.4, 2.4); } ctx.globalAlpha = 1;
    },
  });
});

/** Headlights one way, tail lights the other, along Z. */
defineProp("cityTraffic", (p, { len = 42 }) => {
  p.shadow = false; p.grounding = 0;
  for (const s of [1, -1]) p.move({ at: [s * 0.5, 0.05, 0] }, (m) => {
    m.shadow = false;
    for (let i = 0; i < 36; i += 1) {
      const z = ((i * 0.618) % 1 - 0.5) * (len - 3); const x = (i % 2 ? 0.24 : -0.2);
      m.box(0.13, 0.07, 0.3, { at: [x, 0.02, z], color: [0x3a3048, 0xe8b84a, 0x8a2438, 0xc8c8d8][i % 4], mat: "gloss", bevel: 0 });
      m.box(0.12, 0.035, 0.03, { at: [x, 0.03, z + 0.16], color: s > 0 ? 0xfff0cc : 0xff3a2c, mat: "glow", boost: 2, bevel: 0 });
      m.box(0.12, 0.004, 0.5, { at: [x, -0.02, z + 0.42], color: s > 0 ? 0xc8a060 : 0x8a1c18, mat: "glow", boost: 0.7, bevel: 0 });
    }
  }, (o, t) => { o.position.z = s * (((t * 0.7) % 3) - 1.5); });
});

/** Rows of small lit windows on the +Z and ±X faces of a `w` × `d` block. */
function windows(p, w, h, d, y0, { rows, cols, c = 0xffd08a, lit = 0.72 }) {
  const wall = (len, place) => {
    const n = Math.max(2, Math.round(cols * len));
    for (let r = 0; r < rows; r += 1) for (let i = 0; i < n; i += 1) {
      if (p.rand() > lit) continue;
      const o = { mat: "glow", bevel: 0, w: (len / n) * 0.62, h: (h / rows) * 0.5 };
      place(((i + 0.5) / n - 0.5) * len * 0.94, y0 + ((r + 0.5) / rows) * h, o, 0.7 + p.rand() * 0.75);
    }
  };
  wall(w, (u, y, o, b) => p.box(o.w, o.h, 0.01, { ...o, at: [u, y, d / 2 + 0.004], color: c, boost: b }));
  p.mirror((s) => wall(d, (u, y, o, b) => p.box(0.01, o.h, o.w, { ...o, at: [s * (w / 2 + 0.004), y, u], color: c, boost: b })));
}

/** Miniature landmarks for the view. `kind` picks one; each stands about 2 to 5 high. */
const LANDMARKS = {
  goldTower(p) {
    p.block(3.4, 0.5, 1.7, { color: 0x6a4a28, mat: "satin", bevel: 0.05 });
    for (const [a, len] of [[0, 1.7], [2.2, 1.5], [-2.2, 1.5]]) p.group({ at: [Math.sin(a) * len * 0.45, 0.4, Math.cos(a) * -0.2 + 0.1], rot: [0, a * 0.55, 0] }, () => {
      p.block(1.25, 4, 0.5, { color: 0xb8842c, grad: 0xffd27a, mat: "metal", bevel: 0.04 });
      for (let i = 1; i < 14; i += 1) p.box(1.27, 0.025, 0.52, { at: [0, i * 0.28, 0], color: 0x5a3a12, bevel: 0 });
      windows(p, 1.25, 3.8, 0.5, 0.1, { rows: 14, cols: 7, lit: 0.4, c: 0xffe6b0 });
      p.box(1.32, 0.16, 0.58, { at: [0, 4.06, 0], color: 0xffd98a, mat: "metal", bevel: 0.03 });
      p.box(1.2, 0.05, 0.02, { at: [0, 4.06, 0.3], color: 0xffc85a, mat: "glow", boost: 1.8, bevel: 0 });
    });
    p.halo({ at: [0, 3, 0.8], color: 0xffb84a, size: 4, alpha: 0.13 });
  },
  pyramid(p) {
    const R = 4.4; const H = 4.6;
    p.block(6.6, 0.14, 6.6, { color: 0x3a2c3c, mat: "satin", bevel: 0.03 });
    const base = R / Math.SQRT2; const slant = Math.hypot(H, base);
    p.radial(4, base, () => p.extrude([[-base, 0], [base, 0], [0, slant]], 0.02, { rot: [-Math.atan2(base, H), 0, 0], color: 0x17131f, grad: 0x2c2438, mat: "lacquer" }), { y: 0.1 });
    for (let i = 1; i < 12; i += 1) { const t = i / 12; const half = (R / Math.SQRT2) * (1 - t); for (let k = 0; k < 4; k += 1) p.group({ rot: [0, (k * Math.PI) / 2, 0] }, () => p.box(half * 2, 0.02, 0.02, { at: [0, 0.1 + t * H, half + 0.012], color: 0xe8a04a, mat: "glow", boost: 0.65 + (i % 3) * 0.2, bevel: 0 })); }
    for (let k = 0; k < 4; k += 1) { const a = k * Math.PI / 2 + Math.PI / 4; p.tube([[Math.sin(a) * R, 0.1, Math.cos(a) * R], [0, H + 0.1, 0]], 0.03, { color: 0xffe0a0, mat: "glow", boost: 1.6, steps: 1, seg: 5 }); }
    p.cone(0.22, 0.24, { at: [0, H + 0.02, 0], rot: [0, Math.PI / 4, 0], color: 0xffffff, mat: "glow", boost: 2.4, seg: 4 });
    for (let i = 0; i < 7; i += 1) p.halo({ at: [0, H + 0.3 + i * 0.7, 0], color: 0xdfe8ff, size: 1.6 - i * 0.05, alpha: 0.3 - i * 0.03 });
  },
  castle(p) {
    p.block(3.2, 0.8, 2.2, { color: 0xe8ddc8, mat: "satin", bevel: 0.04 });
    windows(p, 3.2, 0.7, 2.2, 0.08, { rows: 3, cols: 6 });
    const tones = [0xd2342c, 0x3a5fc8, 0xf0b83a, 0x8a3ab0];
    [[-1.4, 0.8], [-0.6, 0.3], [0.2, 0.8], [1, 0.2], [1.4, 0.9], [-1.1, -0.7], [0.4, -0.6], [1.3, -0.8]].forEach(([x, z], i) => {
      const h = 1.5 + ((i * 5) % 4) * 0.35;
      p.cyl(0.21, 0.23, h, { at: [x, h / 2, z], color: 0xf4ead4, grad: 0xffd8a0, mat: "satin", seg: 12 }); p.cone(0.3, 0.6, { at: [x, h + 0.3, z], color: tones[i % 4], mat: "gloss", seg: 12 });
      p.box(0.07, 0.12, 0.02, { at: [x, h * 0.7, z + 0.215], color: 0xffcf7a, mat: "glow", boost: 1.4, bevel: 0 }); p.sphere(0.04, { at: [x, h + 0.62, z], color: 0xfff0c0, mat: "glow", boost: 2, seg: 6 });
    });
    p.halo({ at: [0, 1.3, 1.2], color: 0xffc890, size: 3.4, alpha: 0.14 });
  },
  emeraldTower(p) {
    p.block(2.2, 0.35, 1.8, { color: 0x1c3a34, mat: "satin", bevel: 0.04 });
    p.block(1.7, 3.2, 0.8, { at: [0, 0.3, 0], color: 0x0f5a48, grad: 0x2fb088, mat: "gloss", bevel: 0.04 }); windows(p, 1.7, 3, 0.8, 0.4, { rows: 14, cols: 7, c: 0xa8ffd8, lit: 0.6 });
    p.block(0.8, 2.6, 1.5, { at: [0, 0.3, 0], color: 0x0f5a48, grad: 0x2fb088, mat: "gloss", bevel: 0.04 }); windows(p, 0.8, 2.5, 1.5, 0.35, { rows: 11, cols: 7, c: 0xa8ffd8, lit: 0.6 });
    p.box(1.6, 0.1, 0.04, { at: [0, 3.42, 0.42], color: 0x5aff9a, mat: "glow", boost: 1.8, bevel: 0 }); p.halo({ at: [0, 2.2, 0.9], color: 0x5affa8, size: 3.6, alpha: 0.13 });
  },
  roseTower(p) {
    p.block(1.9, 0.3, 1.5, { color: 0x3a1a34, bevel: 0.04 });
    p.cyl(0.62, 0.7, 3.5, { at: [0, 2, 0], color: 0x5a1f4a, grad: 0xd05a8a, mat: "gloss", seg: 26 });
    for (let i = 0; i < 16; i += 1) p.torus(0.69 - i * 0.0045, 0.013, { at: [0, 0.45 + i * 0.21, 0], rot: RING, color: 0xffb0d0, mat: "glow", boost: 0.6 + (i % 4) * 0.25, seg: 26, tubeSeg: 4 });
    p.lathe([[0.7, 0], [0.75, 0.1], [0.5, 0.22], [0.12, 0.3], [0.03, 0.9], [0.001, 0.95]], { at: [0, 3.72, 0], color: PAL.gold, mat: "metal", seg: 24 }); p.halo({ at: [0, 3, 0.9], color: 0xff7ab8, size: 3.4, alpha: 0.15 });
  },
  needle(p) {
    p.radial(3, 0.4, () => p.tube([[0, 0, 0.4], [0, 1.4, 0], [0, 4.2, -0.3]], 0.05, { color: 0xe8e0e8, mat: "satin", steps: 10 }));
    p.lathe([[0.1, 0], [0.55, 0.3], [0.6, 0.45], [0.4, 0.62], [0.1, 0.7], [0.03, 1.5], [0.001, 1.55]], { at: [0, 4.1, 0], color: 0xd8d0e0, mat: "gloss", seg: 22 });
    p.torus(0.6, 0.03, { at: [0, 4.52, 0], rot: RING, color: 0xff5a8a, mat: "glow", boost: 2, seg: 30 }); p.sphere(0.05, { at: [0, 5.66, 0], color: 0xff4040, mat: "glow", boost: 2.4, seg: 8 }); p.halo({ at: [0, 4.5, 0.3], color: 0xff6a9a, size: 2.2, alpha: 0.2 });
  },
  wheel(p) {
    p.mirror((s) => p.mirror((k) => p.tube([[k * 0.8, 0, s * 0.3], [0, 1.9, s * 0.16]], 0.05, { color: 0xf0e8f0, mat: "satin", steps: 1 })));
    p.move({ at: [0, 1.9, 0] }, (m) => {
      for (const z of [-0.09, 0.09]) m.torus(1.55, 0.035, { at: [0, 0, z], color: 0x7ad0ff, mat: "glow", boost: 1.5, seg: 48, tubeSeg: 5 });
      for (let i = 0; i < 16; i += 1) { const a = (i / 16) * Math.PI * 2; m.sphere(0.11, { at: [Math.cos(a) * 1.68, Math.sin(a) * 1.68, 0], color: [0xff7ac0, 0xffd27a, 0x8af0e0][i % 3], mat: "glow", boost: 1.3, seg: 8 }); if (i % 2) m.box(1.52, 0.012, 0.012, { at: [Math.cos(a) * 0.78, Math.sin(a) * 0.78, 0], rot: [0, 0, a], color: 0xa8d8ff, mat: "glow", boost: 0.8, bevel: 0 }); }
      m.cyl(0.14, 0.14, 0.34, { rot: RING, color: 0xfff0d0, mat: "glow", boost: 1.3, seg: 14 });
    }, (o, t) => { o.rotation.z = t * 0.12; });
    p.halo({ at: [0, 1.9, 0.4], color: 0x7ac8ff, size: 4.2, alpha: 0.16 });
  },
  block(p) {
    [[-0.8, 0.7, 1.1, 0x3a2a4a], [0.35, 1.1, 1.3, 0x4a2c3c], [1.1, 0.5, 0.8, 0x2c2c50]].forEach(([x, h, w, c], i) => {
      p.group({ at: [x, 0, (i - 1) * 0.3] }, () => { p.block(w, h, 1, { color: c, mat: "satin", bevel: 0.03 }); windows(p, w, h, 1, 0, { rows: Math.round(h * 5), cols: 6, c: [0xffd08a, 0xff9ac0, 0x9ae0ff][i] }); p.box(w * 0.7, 0.04, 0.04, { at: [0, h + 0.03, 0.4], color: [0xffa04a, 0xff5aa0, 0x5ad8ff][i], mat: "glow", boost: 1.8, bevel: 0 }); });
    });
  },
  palms(p) {
    for (let i = 0; i < 9; i += 1) {
      const x = (p.rand() - 0.5) * 2.4; const z = (p.rand() - 0.5) * 2.4;
      p.cyl(0.02, 0.03, 0.42, { at: [x, 0.21, z], color: 0x8a6a48, seg: 5 });
      for (let k = 0; k < 6; k += 1) p.group({ at: [x, 0.42, z], rot: [0, k * 1.05 + i, 0] }, () => p.box(0.07, 0.012, 0.24, { at: [0, -0.01, 0.11], rot: [0.35, 0, 0], color: PAL.leaf, grad: PAL.leafLight, bevel: 0 }));
      p.halo({ at: [x, 0.12, z], color: 0xffb060, size: 0.6, alpha: 0.2 });
    }
  },
};
defineProp("skyline", (p, { kind = "block" }) => { p.grounding = 0.5; p.shadow = false; LANDMARKS[kind](p); });

/** Lit tube from the bridge's side door to the pyramid, `len` long, running along -Z. */
defineProp("bridgeSpur", (p, { len = 3 }) => {
  p.box(2, 0.2, len, { at: [0, -0.1, -len / 2], color: PAL.stone, mat: "gloss", bevel: 0.03 });
  p.mirror((s) => { p.box(0.08, 0.05, len, { at: [s, 0.02, -len / 2], color: 0xffb86a, mat: "glow", boost: 1.8, bevel: 0 }); });
  for (let i = 0; i <= Math.round(len); i += 1) p.torus(1, 0.05, { at: [0, 0, -(i / Math.round(len)) * len], arc: Math.PI, scale: [1, 1.7, 1], color: PAL.gold, mat: "metal", seg: 24 });
  p.cyl(1, 1, len, { at: [0, 0, -len / 2], rot: RING, scale: [1, 1, 1.7], open: true, seg: 24, color: GLAZE, mat: "glass" });
});

// ─── Convention center ─────────────────────────────────────────────────────

/** Friendly keynote robot, 1.7 tall. One arm waves. */
function robot(p, at, ry = 0, c = 0x2fb6b4) {
  p.group({ at, rot: [0, ry, 0] }, () => {
    const shell = 0xe8ecf0;
    p.cyl(0.24, 0.3, 0.14, { at: [0, 0.07, 0], color: 0x2a2632, mat: "gloss", seg: 22 });
    p.torus(0.27, 0.02, { at: [0, 0.14, 0], rot: RING, color: c, mat: "glow", boost: 1.8, seg: 26 });
    p.lathe([[0.001, 0.16], [0.12, 0.16], [0.1, 0.36], [0.2, 0.5], [0.26, 0.78], [0.2, 1], [0.07, 1.08], [0.001, 1.08]], { color: shell, mat: "gloss", seg: 24 });
    p.sphere(0.07, { at: [0, 0.82, 0.21], scale: [1, 1, 0.4], color: c, mat: "glow", boost: 1.8, seg: 12 });
    p.box(0.46, 0.36, 0.34, { at: [0, 1.32, 0], color: shell, mat: "gloss", bevel: 0.13, seg: 4 });
    p.box(0.37, 0.24, 0.04, { at: [0, 1.32, 0.165], color: 0x0c0a14, mat: "lacquer", bevel: 0.018 });
    p.mirror((s) => { p.sphere(0.036, { at: [s * 0.09, 1.34, 0.19], scale: [0.8, 1.2, 0.3], color: c, mat: "glow", boost: 2, seg: 8 }); p.cyl(0.05, 0.05, 0.05, { at: [s * 0.25, 1.32, 0], rot: [0, 0, Math.PI / 2], color: c, mat: "satin", seg: 12 }); });
    p.post(0.012, 0.16, { at: [0, 1.48, 0], color: PAL.chrome, mat: "metal", seg: 6 }); p.sphere(0.04, { at: [0, 1.66, 0], color: 0xff5a8a, mat: "glow", boost: 2, seg: 8 });
    const arm = (m) => { m.sphere(0.07, { color: c, mat: "satin", seg: 10 }); m.capsule(0.045, 0.3, { at: [0, -0.2, 0], color: shell, mat: "gloss", seg: 10 }); m.sphere(0.065, { at: [0, -0.42, 0], color: 0x2a2632, mat: "gloss", seg: 10 }); };
    p.group({ at: [-0.29, 0.92, 0], rot: [-0.3, 0, -0.15] }, () => arm(p));
    p.move({ at: [0.29, 0.92, 0] }, arm, (o, t) => { o.rotation.set(-0.2, 0, 2.5 + Math.sin(t * 4) * 0.35); });
  });
}

/** Lectern facing +Z. */
function lectern(p, at, c = 0x17606a) {
  p.group({ at }, () => {
    p.block(0.6, 0.05, 0.46, { color: PAL.gold, mat: "metal", bevel: 0.015 }); p.block(0.5, 0.92, 0.34, { at: [0, 0.04, 0], color: c, mat: "lacquer", bevel: 0.05 });
    p.box(0.64, 0.05, 0.46, { at: [0, 1.0, 0], rot: [-0.22, 0, 0], color: 0x2a1c18, mat: "gloss", bevel: 0.015 });
    p.tube([[0.1, 1.02, -0.05], [0.12, 1.22, -0.08], [0.06, 1.3, -0.16]], 0.01, { color: 0x17121c, seg: 5 });
    p.sphere(0.13, { at: [0, 0.62, 0.17], scale: [1, 1, 0.15], color: PAL.goldLight, mat: "metal", seg: 16 });
  });
}

/** Keynote stage, 12 × 3.4: LED wall, light fins, two lecterns, a robot and a spinning idea. */
defineProp("keynoteStage", (p) => {
  const Y = 0.5;
  p.block(12, Y, 3.4, { color: 0x1a1522, mat: "gloss", bevel: 0.05 });
  p.box(11.9, 0.03, 0.03, { at: [0, Y - 0.05, 1.71], color: 0x7de8f8, mat: "glow", boost: 1.9, bevel: 0 });
  for (let i = 0; i < 30; i += 1) p.box(0.34, 0.26, 0.02, { at: [-5.8 + i * 0.4, 0.2, 1.7], color: i % 2 ? 0x2a2238 : 0x35294a, mat: "gloss", bevel: 0.008 });
  p.mirror((s) => { for (let i = 0; i < 2; i += 1) p.block(1.5, 0.17 * (2 - i), 0.32, { at: [s * 4.4, 0, 1.86 + i * 0.3], color: 0x2a2238, mat: "gloss", bevel: 0.02 }); });
  p.block(9.2, 3.5, 0.2, { at: [0, 0, -1.55], color: 0x0c0a14, mat: "gloss", bevel: 0.04 });
  p.picture(8.8, 2.75, {
    key: "keynote-wall", at: [0, Y + 1.55, -1.43], res: 1024, boost: 1.15,
    draw: (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#1a1050"); g.addColorStop(0.5, "#5a1e78"); g.addColorStop(1, "#0a5a70"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(255,255,255,0.09)"; ctx.lineWidth = 2; for (let i = 0; i < 24; i += 1) { ctx.beginPath(); ctx.moveTo((i / 24) * w, h * 0.58); ctx.lineTo(((i - 12) / 3 + 0.5) * w, h); ctx.stroke(); }
      letter(ctx, w, h, "GENERALLY INTELLIGENT EXPO 2026", 0.15, 0.09, "#9ff4ff", FONT_UI, { weight: 700 });
      letter(ctx, w, h, "The Future Is a Slide Deck", 0.4, 0.23, "#ffffff", FONT_DISPLAY, { max: 0.86 });
      letter(ctx, w, h, "now with 40% more AI · sponsored by nobody who read the contract", 0.6, 0.07, "#ffd0f0", FONT_UI, { weight: 600 });
      ctx.strokeStyle = "#ffd45a"; ctx.lineWidth = h * 0.025; ctx.lineJoin = "round"; ctx.beginPath(); [[0.12, 0.88], [0.3, 0.87], [0.46, 0.88], [0.62, 0.85], [0.74, 0.8], [0.86, 0.68]].forEach(([x, y]) => ctx.lineTo(x * w, y * h)); ctx.stroke();
      letter(ctx, w, h, "actual   →", 0.94, 0.06, "#ffd45a", FONT_UI, { x: 0.2, max: 0.3 }); letter(ctx, w, h, "projected", 0.76, 0.06, "#ffd45a", FONT_UI, { x: 0.9, max: 0.2 });
    },
  });
  p.box(9.3, 0.1, 0.3, { at: [0, 3.54, -1.5], color: PAL.gold, mat: "metal", bevel: 0.03 });
  p.mirror((s) => { for (let i = 0; i < 3; i += 1) p.group({ at: [s * (4.85 + i * 0.42), Y, -1.3 + i * 0.12], rot: [0, s * -0.25, 0] }, () => { p.block(0.3, 2.9 - i * 0.55, 0.14, { color: 0x2a1c44, mat: "gloss", bevel: 0.03 }); p.box(0.05, 2.7 - i * 0.55, 0.02, { at: [0, 1.42 - i * 0.27, 0.08], color: i % 2 ? 0xff6ac0 : 0x7de8f8, mat: "glow", boost: 1.7, bevel: 0 }); }); });
  lectern(p, [-3.2, Y, 0.7]); lectern(p, [3.2, Y, 0.7]);
  robot(p, [1.7, Y, 0.35], -0.2);
  // The Idea: a caged light that never stops pivoting.
  p.cyl(0.42, 0.5, 0.2, { at: [-0.9, Y + 0.1, -0.2], color: 0x2a2238, mat: "lacquer", seg: 28 }); p.torus(0.45, 0.02, { at: [-0.9, Y + 0.2, -0.2], rot: RING, color: 0xff6ac0, mat: "glow", boost: 1.8, seg: 30 });
  p.move({ at: [-0.9, Y + 1.05, -0.2] }, (m) => {
    m.blobby(0.26, { color: 0xffb0f0, mat: "glow", boost: 1.2, rough: 0.25 });
    for (let i = 0; i < 3; i += 1) m.torus(0.46, 0.018, { rot: [i * 1.05, i * 0.7, 0], color: PAL.goldLight, mat: "metal", seg: 36 });
  }, (o, t) => { o.rotation.set(t * 0.5, t * 0.9, 0); o.position.y = Math.sin(t * 1.3) * 0.06; });
  p.halo({ at: [-0.9, Y + 1.05, 0.2], color: 0xff8ae0, size: 2.4, alpha: 0.24 });
  p.mirror((s) => p.group({ at: [s * 5.3, Y, 1.05] }, () => { p.block(0.5, 0.9, 0.42, { color: 0x15101c, mat: "satin", bevel: 0.04 }); for (const y of [0.26, 0.62]) p.cyl(0.15, 0.15, 0.03, { at: [0, y, 0.21], rot: RING, color: 0x3a3448, mat: "gloss", seg: 18 }); }));
  p.light({ at: [0, 3.4, 1.4], color: 0xc8a8ff, intensity: 10, distance: 9, halo: 0 });
}, { solid: [12, 3.4] });

/** `n` padded conference chairs side by side, 1 apart, facing -Z. */
defineProp("chairRow", (p, { n = 4, c = 0x2c5a8a }) => {
  for (let i = 0; i < n; i += 1) p.group({ at: [i - (n - 1) / 2, 0, 0] }, () => {
    p.mirror((s) => { for (const z of [-0.2, 0.2]) p.post(0.018, 0.42, { at: [s * 0.21, 0, z], color: PAL.gold, mat: "metal", seg: 6 }); });
    p.box(0.5, 0.09, 0.48, { at: [0, 0.45, 0], color: c, mat: "fabric", bevel: 0.035 });
    p.box(0.48, 0.48, 0.07, { at: [0, 0.76, 0.24], rot: [0.12, 0, 0], color: c, mat: "fabric", bevel: 0.03 });
    p.box(0.52, 0.05, 0.05, { at: [0, 1.0, 0.27], color: PAL.gold, mat: "metal", bevel: 0.015 });
  });
}, { solid: [4, 0.6] });

const list = (rows, color = "#ffffff") => (ctx, w, h) => rows.forEach(([a, b, tone], i) => {
  const y = 0.34 + i * (0.62 / rows.length); const size = 0.36 / rows.length + 0.02;
  ctx.fillStyle = `rgba(255,255,255,${i % 2 ? 0.03 : 0.08})`; ctx.fillRect(0, h * (y - 0.3 / rows.length), w, h * 0.6 / rows.length);
  letter(ctx, w, h, a, y, size, color, FONT_UI, { x: 0.05, max: 0.66, align: "left", weight: 600 });
  if (b) letter(ctx, w, h, b, y, size * 1.1, tone ?? "#ffd98a", FONT_UI, { x: 0.95, max: 0.24, align: "right", weight: 800 });
});

/** Expo booths: what the back wall says, and what stands in front of it. */
const BOOTHS = {
  trading: {
    c: 0x10283c, accent: 0x6affb0, title: "Terminal Velocity",
    wall: (ctx, w, h) => {
      wash(ctx, w, h, 0x04140f, 0x020806);
      for (let i = 0; i < 6; i += 1) {
        const x = (i % 3) * (w / 3) + w * 0.012; const y = Math.floor(i / 3) * (h / 2) + h * 0.03; const sw = w / 3 - w * 0.024; const sh = h / 2 - h * 0.06;
        ctx.fillStyle = "#0a221c"; ctx.fillRect(x, y, sw, sh);
        let v = 0.5; for (let k = 0; k < 22; k += 1) { const d = Math.sin(k * 1.7 + i * 2.1) * 0.13 + (i % 2 ? 0.012 : -0.01); ctx.fillStyle = d > 0 ? "#4af08a" : "#ff5a5a"; const cx = x + sw * (0.04 + k * 0.043); ctx.fillRect(cx, y + sh * (0.75 - Math.max(v, v + d) * 0.6), sw * 0.026, Math.max(3, sh * Math.abs(d) * 0.6)); ctx.fillRect(cx + sw * 0.011, y + sh * (0.7 - v * 0.6), sw * 0.004, sh * 0.16); v = Math.min(0.95, Math.max(0.1, v + d)); }
        ctx.fillStyle = "#d8ffe8"; ctx.font = `700 ${sh * 0.15}px ${FONT_UI}`; ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.fillText(["COPE 41.20", "HOPE 3.07", "DGEN 777", "BAGS 0.41", "YOLO 12.9", "RENT 1,850"][i], x + sw * 0.04, y + sh * 0.05);
      }
    },
    build(p) {
      p.box(2.9, 0.06, 0.7, { at: [0, 0.8, -0.35], color: 0x2a1c18, mat: "gloss", bevel: 0.02 }); p.mirror((s) => p.block(0.08, 0.78, 0.6, { at: [s * 1.36, 0.06, -0.35], color: PAL.gold, mat: "metal", bevel: 0.02 }));
      for (let i = 0; i < 3; i += 1) { p.box(0.5, 0.02, 0.18, { at: [-0.95 + i * 0.95, 0.845, -0.2], color: 0x17121c, bevel: 0.006 }); p.box(0.44, 0.006, 0.13, { at: [-0.95 + i * 0.95, 0.857, -0.2], color: [0x4af08a, 0xffa04a, 0x6ad0ff][i], mat: "glow", boost: 0.7, bevel: 0 }); }
      // Candlesticks that never settle.
      p.block(1.75, 0.86, 0.34, { at: [-0.8, 0.06, 0.98], color: 0x0a1a18, mat: "lacquer", bevel: 0.04 }); p.box(1.6, 0.03, 0.02, { at: [-0.8, 0.8, 1.155], color: 0x6affb0, mat: "glow", boost: 1.6, bevel: 0 });
      for (const k of [0, 1]) p.move({ at: [0, 1.0, 0.98] }, (m) => { for (let i = k; i < 12; i += 2) { const h = 0.2 + ((i * 7) % 5) * 0.09; m.box(0.09, h, 0.09, { at: [-1.5 + i * 0.125, 0.22, 0], color: (i * 3) % 4 ? 0x4af08a : 0xff5a5a, mat: "glow", boost: 1, bevel: 0 }); m.box(0.016, h + 0.18, 0.016, { at: [-1.5 + i * 0.125, 0.22, 0], color: 0xf4fff8, bevel: 0 }); } }, (o, t) => { o.position.y = 0.04 + Math.sin(t * 1.6 + k * 2.4) * 0.05; });
    },
  },
  predictions: {
    c: 0x3a1a5a, accent: 0xc89aff, title: "The Oracle Exchange",
    wall: (ctx, w, h) => { wash(ctx, w, h, 0x241048, 0x0e0620); letter(ctx, w, h, "WILL IT HAPPEN?  YES · NO · PROBABLY A FEE", 0.13, 0.09, "#d8b8ff", FONT_UI, { weight: 800 }); list([["Keynote ends on time", "3¢", "#ff8a8a"], ["Robot apologizes on stage", "61¢", "#7af0b0"], ["Free lunch is a wrap", "97¢", "#7af0b0"], ["Someone says \"synergy\"", "99¢", "#7af0b0"], ["You break even", "8¢", "#ff8a8a"]])(ctx, w, h); },
    build(p) {
      p.lathe([[0.001, 0], [0.42, 0], [0.44, 0.06], [0.2, 0.16], [0.16, 0.62], [0.36, 0.76], [0.38, 0.84], [0.001, 0.84]], { at: [-0.9, 0.06, -0.15], color: 0x5a2a8a, mat: "lacquer", seg: 28 });
      p.torus(0.37, 0.025, { at: [-0.9, 0.9, -0.15], rot: RING, color: PAL.gold, mat: "metal", seg: 30 }); p.sphere(0.4, { at: [-0.9, 1.24, -0.15], color: 0x6a3ab0, mat: "glass", seg: 24 });
      p.move({ at: [-0.9, 1.24, -0.15] }, (m) => { m.torus(0.2, 0.05, { color: 0xb07aff, mat: "glow", boost: 1.1, seg: 24 }); m.torus(0.13, 0.035, { rot: [1.2, 0.4, 0], color: 0xff8ae0, mat: "glow", boost: 1.3, seg: 20 }); m.sphere(0.06, { color: 0xfff0c8, mat: "glow", boost: 1.8, seg: 8 }); }, (o, t) => { o.rotation.set(t * 0.8, t * 1.1, 0); });
      p.halo({ at: [-0.9, 1.24, 0.2], color: 0xb07aff, size: 2.2, alpha: 0.26 });
      p.mirror((s) => p.group({ at: [1.0 + s * 0.42, 0.06, -0.4] }, () => { p.cyl(0.3, 0.34, 0.5, { at: [0, 0.25, 0], color: s < 0 ? 0x1f7a4c : 0x9a2438, mat: "gloss", seg: 24 }); p.sphere(0.24, { at: [0, 0.52, 0], scale: [1, 0.6, 1], color: s < 0 ? 0x5affa0 : 0xff5a5a, mat: "glow", boost: 0.9, seg: 16 }); }));
    },
  },
  dental: {
    c: 0x1f8a94, accent: 0xa8fff4, title: "Floss & Found",
    wall: face(0x2fa8b0, 0x0f5a68, ["PLAQUE IS A PROCESS", 0.22, 0.13, "#ffffff"], ["Western Hygienists' Summit", 0.42, 0.12, "#d8fffa", FONT_SCRIPT], ["You said \"twice a day.\" We both know.", 0.63, 0.085, "#ffffff", FONT_UI, { weight: 700 }], ["CE credit for eye contact", 0.82, 0.08, "#ffe28a", FONT_UI, { weight: 700 }]),
    build(p) {
      p.cyl(0.72, 0.78, 0.18, { at: [-0.7, 0.14, -0.1], color: 0x0f5a68, mat: "lacquer", seg: 34 }); p.torus(0.74, 0.02, { at: [-0.7, 0.23, -0.1], rot: RING, color: 0xa8fff4, mat: "glow", boost: 1.8, seg: 36 });
      p.move({ at: [-0.7, 0.22, -0.1] }, (m) => {
        const enamel = { color: 0xf0f4f4, mat: "lacquer" };
        m.box(0.92, 0.7, 0.82, { at: [0, 0.92, 0], bevel: 0.24, seg: 5, ...enamel });
        for (const x of [-1, 1]) for (const z of [-1, 1]) { m.sphere(0.25, { at: [x * 0.22, 1.22, z * 0.18], scale: [1, 0.62, 1], seg: 14, ...enamel }); m.cone(0.2, 0.72, { at: [x * 0.24, 0.36, z * 0.17], rot: [Math.PI + z * 0.12, 0, x * -0.14], seg: 14, ...enamel }); }
        m.mirror((s) => m.sphere(0.055, { at: [s * 0.18, 1.0, 0.41], scale: [0.8, 1.3, 0.4], color: 0x17121c, mat: "gloss", seg: 10 })); m.torus(0.13, 0.022, { at: [0, 0.88, 0.415], rot: [0, 0, Math.PI], arc: Math.PI, color: 0xc84a5a, seg: 14 });
      }, (o, t) => { o.rotation.y = Math.sin(t * 0.5) * 0.7; });
      p.group({ at: [1.2, 0.06, -0.5], rot: [0, 0, -0.16] }, () => { p.capsule(0.09, 1.3, { at: [0, 0.8, 0], color: 0xff7ab0, mat: "gloss", seg: 12 }); p.box(0.16, 0.42, 0.1, { at: [0, 1.62, 0], color: 0xff7ab0, mat: "gloss", bevel: 0.04 }); for (let i = 0; i < 6; i += 1) p.box(0.13, 0.05, 0.14, { at: [0, 1.46 + i * 0.065, 0.11], color: i % 2 ? 0xffffff : 0x7de8f8, mat: "satin", bevel: 0.012 }); });
    },
  },
  robotics: {
    c: 0x2a2648, accent: 0x7de8f8, title: "Synergy.ai",
    wall: face(0x20306a, 0x0c0a24, ["We replaced the demo", 0.25, 0.15, "#ffffff"], ["with a demo of the demo", 0.45, 0.13, "#7de8f8"], ["HALLUCINATION-FREE*", 0.69, 0.12, "#ffd45a", FONT_UI, { weight: 800 }], ["*this claim was generated", 0.85, 0.065, "#c8c0f0", FONT_UI]),
    build(p) {
      robot(p, [1.15, 0.06, -0.35], -0.25, 0xff7ac0);
      p.cyl(0.4, 0.5, 0.3, { at: [-0.8, 0.21, -0.2], color: 0xffa03a, mat: "gloss", seg: 26 });
      p.move({ at: [-0.8, 0.36, -0.2] }, (m) => {
        const joint = (y, z, r) => m.cyl(r, r, 0.3, { at: [0, y, z], rot: [0, 0, Math.PI / 2], color: 0x2a2632, mat: "gloss", seg: 16 });
        joint(0.12, 0, 0.17); m.box(0.2, 0.86, 0.2, { at: [0, 0.52, -0.14], rot: [-0.32, 0, 0], color: 0xffa03a, mat: "gloss", bevel: 0.06 }); joint(0.94, -0.28, 0.15);
        m.box(0.16, 0.78, 0.16, { at: [0, 1.1, 0.08], rot: [1.15, 0, 0], color: 0xffa03a, mat: "gloss", bevel: 0.05 }); joint(1.26, 0.44, 0.1); m.mirror((s) => m.box(0.03, 0.22, 0.06, { at: [s * 0.07, 1.13, 0.5], rot: [-0.3, 0, 0], color: PAL.chrome, mat: "metal", bevel: 0.01 }));
        m.box(0.2, 0.2, 0.2, { at: [0, 0.98, 0.54], color: 0x7de8f8, mat: "glow", boost: 0.9, bevel: 0.02 });
      }, (o, t) => { o.rotation.y = Math.sin(t * 0.7) * 0.9; });
    },
  },
  swag: {
    c: 0x8a3a18, accent: 0xffc07a, title: "Booth 114",
    wall: face(0xc8622a, 0x5a1f10, ["Leverage as a Service", 0.26, 0.16, "#fff6e0"], ["4,000 pens. 0 sales. 1 dream.", 0.5, 0.1, "#ffe0a0", FONT_UI, { weight: 700 }], ["Ask Val about nothing in particular", 0.72, 0.11, "#ffffff", FONT_SCRIPT]),
    build(p) {
      for (let i = 0; i < 4; i += 1) shoppingBag(p, [-1.5 + (i % 2) * 0.42, 0.06, -0.7 + Math.floor(i / 2) * 0.32], [0xffd45a, 0x2fb6b4, 0xf25c8a, 0xfaf0dc][i], 1.35, i * 0.2 - 0.3);
      for (let i = 0; i < 3; i += 1) { p.cyl(0.12, 0.1, 0.2, { at: [0.9 + i * 0.32, 1.03, 0.95], color: [0x17606a, 0xb3263e, 0xe2ac4a][i], mat: "gloss", seg: 14 }); for (let k = 0; k < 7; k += 1) p.cyl(0.012, 0.012, 0.2, { at: [0.9 + i * 0.32 + (p.rand() - 0.5) * 0.12, 1.2, 0.95 + (p.rand() - 0.5) * 0.1], rot: [(p.rand() - 0.5) * 0.5, 0, (p.rand() - 0.5) * 0.5], color: LOTTO[k % 6], mat: "gloss", seg: 6 }); }
      p.group({ at: [1.35, 0.06, -0.5] }, () => { p.block(0.9, 0.66, 0.6, { color: 0xc89a5c, mat: "matte", bevel: 0.02 }); p.block(0.6, 0.46, 0.44, { at: [-0.06, 0.66, 0], color: 0xb88a4c, mat: "matte", bevel: 0.02 }); p.box(0.1, 0.48, 0.45, { at: [-0.06, 0.89, 0], color: 0xf0e2c0, bevel: 0 }); });
    },
  },
  finance: {
    c: 0x1f3a2c, accent: 0xffd98a, title: "Ledgerdemain LLP",
    wall: face(0x2a6a4a, 0x0c2418, ["Accrual World Tour", 0.25, 0.17, "#fff4d0"], ["Is it fraud or is it Q4?", 0.48, 0.12, "#c8f0b8", FONT_SCRIPT], ["CPE CREDITS WHILE YOU SLEEP", 0.72, 0.09, "#ffd98a", FONT_UI, { weight: 800 }]),
    build(p) {
      p.cyl(0.6, 0.66, 0.2, { at: [-0.75, 0.16, -0.2], color: 0x1c1420, mat: "lacquer", seg: 30 });
      p.group({ at: [-0.75, 0.86, -0.2], rot: [0, -0.5, 0] }, () => {
        const pink = { color: 0xf08aa0, mat: "lacquer" };
        p.sphere(0.5, { scale: [1.2, 0.95, 0.95], seg: 24, ...pink }); p.cyl(0.17, 0.19, 0.2, { at: [0.62, -0.02, 0], rot: [0, 0, Math.PI / 2], seg: 16, ...pink });
        for (const x of [-0.3, 0.3]) for (const z of [-0.22, 0.22]) p.cyl(0.09, 0.08, 0.26, { at: [x, -0.46, z], seg: 10, ...pink });
        p.mirror((s) => { p.cone(0.12, 0.2, { at: [0.3, 0.46, s * 0.24], rot: [s * 0.4, 0, -0.3], seg: 10, ...pink }); p.sphere(0.04, { at: [0.5, 0.16, s * 0.22], color: 0x17121c, mat: "gloss", seg: 8 }); }); p.box(0.3, 0.02, 0.06, { at: [0, 0.475, 0], color: 0x3a1020, bevel: 0 });
      });
      p.move({ at: [-0.75, 1.62, -0.2] }, (m) => { m.cyl(0.17, 0.17, 0.035, { rot: RING, color: PAL.goldLight, mat: "metal", seg: 24 }); m.torus(0.13, 0.012, { at: [0, 0, 0.02], color: PAL.gold, mat: "metal", seg: 20 }); }, (o, t) => { o.rotation.y = t * 1.8; o.position.y = Math.abs(Math.sin(t * 1.5)) * 0.18; });
      for (let i = 0; i < 9; i += 1) p.box(0.52, 0.09, 0.38, { at: [1.2 + (p.rand() - 0.5) * 0.06, 0.11 + i * 0.095, -0.5], rot: [0, (p.rand() - 0.5) * 0.2, 0], color: [0x8a2438, 0x2a4a72, 0xe0c890][i % 3], mat: "satin", bevel: 0.012 });
    },
  },
};

/** Expo booth, 4.6 × 3: lit back wall, header, counter at the front and the exhibit between. */
defineProp("expoBooth", (p, { kind = "swag" }) => {
  const { c, accent, title, wall, build } = BOOTHS[kind]; const W = 4.6;
  p.block(W, 0.06, 3, { color: c, mat: "fabric", bevel: 0.02 });
  p.box(W - 0.1, 0.02, 0.05, { at: [0, 0.06, 1.46], color: accent, mat: "glow", boost: 1.7, bevel: 0 });
  p.block(W, 2.3, 0.14, { at: [0, 0, -1.42], color: c, mat: "satin", bevel: 0.03 });
  p.picture(W - 0.9, 1.45, { key: `expo-${kind}`, at: [0, 1.42, -1.34], res: 640, boost: 1.1, draw: wall });
  p.mirror((s) => { p.block(0.16, 2.5, 0.26, { at: [s * (W / 2 - 0.08), 0, -1.36], color: PAL.chrome, mat: "metal", bevel: 0.03 }); p.block(0.08, 0.85, 1.5, { at: [s * (W / 2 - 0.04), 0, -0.6], color: c, mat: "gloss", bevel: 0.025 }); p.box(0.1, 0.03, 1.5, { at: [s * (W / 2 - 0.04), 0.87, -0.6], color: accent, mat: "glow", boost: 1.4, bevel: 0 }); });
  p.box(W + 0.12, 0.52, 0.26, { at: [0, 2.5, -1.3], rot: [-0.16, 0, 0], color: 0x120d18, mat: "lacquer", bevel: 0.05 });
  p.picture(W - 0.3, 0.42, { key: `expo-title-${kind}`, at: [0, 2.52, -1.16], rot: [-0.16, 0, 0], res: 512, boost: 1.35, draw: fascia(title, c, accent) });
  p.block(1.9, 0.9, 0.5, { at: [1.2, 0.02, 0.95], color: c, mat: "gloss", bevel: 0.1 }); p.box(2, 0.06, 0.62, { at: [1.2, 0.94, 0.95], color: 0xf0e8dc, mat: "lacquer", bevel: 0.02 }); p.box(1.6, 0.03, 0.02, { at: [1.2, 0.8, 1.21], color: accent, mat: "glow", boost: 1.7, bevel: 0 });
  build(p);
  p.light({ at: [0, 3, 0.4], color: accent, intensity: 6, distance: 5.5, halo: 2.6, haloAlpha: 0.12 });
}, { solid: [4.6, 3] });

/** Registration counter with badge printers and a wall of lanyards, 5 × 1. */
defineProp("badgeDesk", (p) => {
  const w = 5;
  p.block(w, 0.92, 0.62, { color: 0x24406e, mat: "gloss", bevel: 0.06 }); p.box(w + 0.1, 0.07, 0.78, { at: [0, 0.95, 0], color: 0xf0e8dc, mat: "lacquer", bevel: 0.025 });
  p.picture(w - 0.5, 0.46, { key: "badge-desk", at: [0, 0.52, 0.316], res: 512, boost: 1.05, draw: face(0x2f6ab8, 0x1a3a70, ["REGISTRATION", 0.4, 0.5, "#fff6dc"], ["no badge, no floor", 0.8, 0.24, "#ffd98a", FONT_UI, { weight: 700 }]) });
  p.box(w - 0.1, 0.03, 0.02, { at: [0, 0.86, 0.32], color: 0x8ad0ff, mat: "glow", boost: 1.8, bevel: 0 });
  for (let i = 0; i < 3; i += 1) p.group({ at: [-1.8 + i * 1.5, 0.98, -0.06] }, () => { p.box(0.44, 0.02, 0.28, { at: [0, 0.012, 0], color: 0x3a3844, mat: "brushed", bevel: 0.006 }); p.box(0.44, 0.3, 0.02, { at: [0, 0.16, 0.16], rot: [0.25, 0, 0], color: 0x9aa0ac, mat: "metal", bevel: 0.008 }); });
  for (let i = 0; i < 14; i += 1) p.box(0.13, 0.012, 0.18, { at: [-1.05 + (i % 5) * 0.02 + Math.floor(i / 5) * 1.5, 0.99 + (i % 5) * 0.012, 0.18], rot: [0, (p.rand() - 0.5) * 0.4, 0], color: [0xfffaf0, 0xffd45a, 0x7de8f8][Math.floor(i / 5)], bevel: 0 });
  for (let i = 0; i < 9; i += 1) { const x = 1.65 + (i % 3) * 0.24; p.capsule(0.014, 0.24, { at: [x, 1.0, -0.2 + Math.floor(i / 3) * 0.2], rot: [0, i, Math.PI / 2], color: LOTTO[i % 6], seg: 6 }); }
}, { solid: [5, 1] });

/** Pull-up banner. */
defineProp("rollBanner", (p, { title = "EXPO", line = "", c = 0x5a1e78, c2 = 0x17606a }) => {
  p.block(0.95, 0.09, 0.3, { color: PAL.chrome, mat: "metal", bevel: 0.03 }); p.post(0.012, 1.9, { at: [0, 0.06, -0.06], color: PAL.chrome, mat: "metal", seg: 6 }); p.box(0.92, 0.04, 0.05, { at: [0, 1.96, -0.04], color: PAL.chrome, mat: "metal", bevel: 0.012 });
  p.picture(0.86, 1.84, {
    key: `banner-${title}-${line}`, at: [0, 1.03, 0], res: 256, lit: true, double: true,
    draw: (ctx, w, h) => {
      wash(ctx, w, h, c, c2); ctx.fillStyle = "rgba(255,255,255,0.13)"; for (let i = 0; i < 5; i += 1) { ctx.beginPath(); ctx.arc(w * (0.1 + i * 0.22), h * (0.8 - (i % 2) * 0.1), w * 0.26, 0, 7); ctx.fill(); }
      title.split("|").forEach((t, i) => letter(ctx, w, h, t, 0.16 + i * 0.105, 0.105, "#ffffff", FONT_DISPLAY, { max: 0.88 }));
      line.split("|").forEach((t, i) => letter(ctx, w, h, t, 0.57 + i * 0.08, 0.062, "#ffe8b0", FONT_UI, { max: 0.86, weight: 700 }));
    },
  });
}, { solid: [0.9, 0.4] });

/** Coffee cart with a striped canopy, 2.2 × 1. */
defineProp("coffeeCart", (p) => {
  p.block(2, 0.7, 0.8, { at: [0, 0.2, 0], color: 0x1f5a54, mat: "gloss", bevel: 0.06 }); p.box(2.1, 0.06, 0.92, { at: [0, 0.93, 0], color: PAL.oak, mat: "gloss", bevel: 0.02 });
  p.picture(1.5, 0.42, { key: "coffee-cart", at: [0, 0.56, 0.405], res: 320, lit: true, draw: face(0x1f5a54, 0x1f5a54, ["Series B(rew)", 0.4, 0.56, "#ffe0a0", FONT_SCRIPT], ["$14 POUR-OVER · PRE-REVENUE", 0.82, 0.2, "#fff6e0", FONT_UI, { weight: 700 }]) });
  p.mirror((s) => p.group({ at: [s * 0.68, 0.24, 0.42] }, () => { p.torus(0.22, 0.03, { color: PAL.gold, mat: "metal", seg: 24 }); for (let k = 0; k < 4; k += 1) p.box(0.42, 0.02, 0.02, { rot: [0, 0, (k * Math.PI) / 4], color: PAL.gold, mat: "metal", bevel: 0 }); }));
  p.group({ at: [-0.5, 0.96, -0.05] }, () => { p.block(0.7, 0.4, 0.44, { color: PAL.gold, mat: "metal", bevel: 0.06 }); p.sphere(0.17, { at: [0, 0.42, 0], to: Math.PI / 2, color: PAL.gold, mat: "metal", seg: 16 }); p.mirror((s) => p.cyl(0.04, 0.04, 0.09, { at: [s * 0.17, 0.16, 0.24], color: 0x17121c, seg: 10 })); });
  for (let i = 0; i < 9; i += 1) p.cyl(0.055, 0.042, 0.13, { at: [0.2 + (i % 3) * 0.14, 1.03 + (i > 5 ? 0 : 0), -0.18 + Math.floor(i / 3) * 0.14], color: i % 3 ? 0xfaf4e6 : 0xb0522c, mat: "satin", seg: 10 });
  for (let i = 0; i < 5; i += 1) p.sphere(0.065, { at: [0.78 + (i % 2) * 0.13, 1.0 + (i > 3 ? 0.08 : 0), -0.18 + Math.floor(i / 2) * 0.15], scale: [1, 0.7, 1], color: 0xc87a34, mat: "satin", seg: 10 });
  p.light({ at: [0, 2.9, 0.4], color: 0xffc08a, intensity: 4, distance: 4.5, halo: 0 });
}, { solid: [2.2, 1] });

/** Lead-generation prize wheel, 1.6 wide. */
defineProp("prizeWheel", (p) => {
  p.block(1.3, 0.12, 0.8, { color: 0x2a2238, mat: "lacquer", bevel: 0.04 });
  p.mirror((s) => p.box(0.09, 1.3, 0.09, { at: [s * 0.3, 0.7, -0.1], rot: [0, 0, s * 0.2], color: PAL.gold, mat: "metal", bevel: 0.02 }));
  p.torus(0.79, 0.045, { at: [0, 1.32, 0], color: PAL.gold, mat: "metal", seg: 44 });
  p.move({ at: [0, 1.32, 0.02] }, (m) => {
    m.cyl(0.78, 0.78, 0.06, { rot: RING, color: 0x1a1522, mat: "gloss", seg: 40 });
    m.picture(1.5, 1.5, { key: "prize-wheel", at: [0, 0, 0.035], res: 384, transparent: true, boost: 1, draw: (ctx, w) => {
      const c = w / 2; ["TOTE BAG", "A CALL", "PEN", "TWO CALLS", "STICKER", "A DEMO", "PEN", "YOUR EMAIL"].forEach((t, i) => {
        ctx.save(); ctx.translate(c, c); ctx.rotate((i * Math.PI) / 4); ctx.fillStyle = ["#e8384a", "#17808a", "#e8a83a", "#6a3aa8"][i % 4]; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, c * 0.98, -Math.PI / 8, Math.PI / 8); ctx.fill();
        ctx.fillStyle = "#fff8e8"; ctx.textAlign = "right"; ctx.textBaseline = "middle"; ctx.font = `800 ${w * 0.062}px ${FONT_UI}`; ctx.fillText(t, c * 0.9, 0, c * 0.66); ctx.restore();
      });
    } });
    m.cyl(0.12, 0.12, 0.08, { at: [0, 0, 0.05], rot: RING, color: PAL.goldLight, mat: "metal", seg: 18 });
  }, (o, t) => { const k = (t % 9) / 9; o.rotation.z = -(1 - (1 - Math.min(1, k * 1.5)) ** 3) * Math.PI * 9.25 - Math.floor(t / 9) * Math.PI * 9.25; });
  p.cone(0.09, 0.2, { at: [0, 2.13, 0.08], rot: [Math.PI, 0, 0], color: 0xff5a5a, mat: "glow", boost: 1.2, seg: 10 });
  p.radial(1, 0, () => { for (let i = 0; i < 16; i += 1) { const a = (i / 16) * Math.PI * 2; p.sphere(0.035, { at: [Math.cos(a) * 0.79, 1.32 + Math.sin(a) * 0.79, 0.05], color: 0xfff0c0, mat: "glow", boost: 1.8, seg: 6 }); } });
}, { solid: [1.6, 1] });

/** Round demo plinth with a product nobody can explain hovering over it. */
defineProp("demoPod", (p, { c = 0x7de8f8, text = "WHAT IS IT?" }) => {
  p.cyl(0.8, 0.9, 0.12, { at: [0, 0.06, 0], color: 0x15101c, mat: "lacquer", seg: 36 }); p.torus(0.82, 0.022, { at: [0, 0.13, 0], rot: RING, color: c, mat: "glow", boost: 1.7, seg: 44 });
  p.lathe([[0.001, 0.12], [0.44, 0.12], [0.34, 0.5], [0.52, 0.86], [0.55, 0.92], [0.001, 0.92]], { color: 0xe8ecf0, mat: "gloss", seg: 34 }); p.torus(0.53, 0.02, { at: [0, 0.92, 0], rot: RING, color: c, mat: "glow", boost: 1.8, seg: 40 });
  p.picture(0.62, 0.2, { key: `pod-${text}`, at: [0, 0.68, 0.47], rot: [0.34, 0, 0], res: 192, boost: 1.1, draw: face(0x17121c, 0x17121c, [text, 0.54, 0.56, "#ffffff", FONT_UI, { weight: 800 }]) });
  p.move({ at: [0, 1.35, 0] }, (m) => { m.box(0.34, 0.34, 0.34, { color: 0x2a2440, mat: "lacquer", bevel: 0.07, seg: 3 }); for (const r of [RING, [0, 0, 0], [0, Math.PI / 2, 0]]) m.torus(0.255, 0.014, { rot: r, color: c, mat: "glow", boost: 1.5, seg: 30 }); }, (o, t) => { o.rotation.set(0.6, t * 0.9, 0.4); o.position.y = Math.sin(t * 1.4) * 0.07; });
  p.halo({ at: [0, 1.35, 0.3], color: c, size: 1.9, alpha: 0.24 });
}, { solid: [1.6, 1.6] });

// ─── ULTRA Arena ───────────────────────────────────────────────────────────

const RED = 0xc8283c;
const BLUE = 0x2458c8;

/** Fighter in trunks and gloves, on the same proportions as the guests. */
function boxer(p, x, dir, { c, skin, hair }) {
  const phase = dir > 0 ? 0 : 1.9;
  p.group({ at: [x, 0.98, 0.1], rot: [0, dir * Math.PI / 2 - dir * 0.45, 0] }, () => {
    p.move({}, (m) => {
      const flesh = { color: skin, mat: "satin" };
      m.mirror((s) => { m.capsule(0.06, 0.34, { at: [s * 0.13, 0.32, s * 0.1], rot: [s * 0.22, 0, s * 0.16], seg: 10, ...flesh }); m.box(0.11, 0.16, 0.2, { at: [s * 0.17, 0.08, s * 0.14 + 0.03], color: c, mat: "gloss", bevel: 0.04 }); m.capsule(0.095, 0.12, { at: [s * 0.095, 0.56, s * 0.04], rot: [s * 0.2, 0, s * 0.14], color: c, mat: "satin", seg: 10 }); });
      m.lathe([[0.001, 0], [0.16, 0], [0.165, 0.06], [0.15, 0.17], [0.19, 0.36], [0.17, 0.46], [0.07, 0.53], [0.001, 0.54]], { at: [0, 0.6, 0], scale: [1.08, 1, 0.84], seg: 20, ...flesh }); m.torus(0.165, 0.028, { at: [0, 0.66, 0], rot: RING, scale: [1.06, 0.86, 1], color: PAL.goldLight, mat: "satin", seg: 22 });
      m.sphere(0.205, { at: [0, 1.32, 0.02], scale: [0.94, 1.04, 0.95], seg: 18, ...flesh }); m.sphere(0.215, { at: [0, 1.35, -0.005], rot: [-0.35, 0, 0], to: 1.5, color: hair, mat: "satin", seg: 18 });
      m.mirror((s) => { m.sphere(0.03, { at: [s * 0.072, 1.33, 0.2], scale: [0.8, 1.1, 0.4], color: 0x17121a, mat: "gloss", seg: 8 }); m.box(0.075, 0.017, 0.02, { at: [s * 0.075, 1.395, 0.2], rot: [-0.2, s * 0.25, s * 0.25], color: hair, bevel: 0.005 }); });
      m.capsule(0.055, 0.2, { at: [-0.2, 0.92, 0.1], rot: [1.1, 0, 0.3], seg: 10, ...flesh }); m.sphere(0.13, { at: [-0.13, 1.09, 0.27], scale: [0.9, 1, 1.1], color: c, mat: "lacquer", seg: 14 });
    }, (o, t) => { o.position.y = Math.abs(Math.sin(t * 3.4 + phase)) * 0.05; o.rotation.y = Math.sin(t * 1.7 + phase) * 0.12; });
    // The jab, on its own clock.
    p.move({ at: [0.2, 1.0, 0.08] }, (m) => { m.capsule(0.055, 0.22, { at: [0, 0, 0.14], rot: [Math.PI / 2, 0, 0], color: skin, mat: "satin", seg: 10 }); m.sphere(0.13, { at: [-0.03, 0.02, 0.34], scale: [0.9, 1, 1.1], color: c, mat: "lacquer", seg: 14 }); },
      (o, t) => { const k = Math.max(0, Math.sin(t * 2.3 + phase * 2)) ** 10; o.position.set(-k * 0.06, 0.06 + Math.abs(Math.sin(t * 3.4 + phase)) * 0.05, -0.04 + k * 0.32); });
  });
}

/** Regulation-ish boxing ring, 7 × 7, with a bout in progress. */
defineProp("boxingRing", (p) => {
  const H = 0.95; const R = 2.95;
  p.block(6.9, H - 0.06, 6.9, { color: 0x15101c, mat: "satin", bevel: 0.05 }); p.box(7, 0.08, 7, { at: [0, H - 0.05, 0], color: 0x2a2238, mat: "fabric", bevel: 0.03 });
  p.picture(6.7, 6.7, {
    key: "ring-canvas", at: [0, H + 0.005, 0], rot: FLAT, res: 1024, lit: true, finish: { roughness: 0.9 },
    draw: (ctx, w, h) => {
      ctx.fillStyle = "#d9c9a4"; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = "#8a1c34"; ctx.lineWidth = w * 0.02; ctx.strokeRect(w * 0.035, w * 0.035, w * 0.93, w * 0.93);
      for (const [x, y, c] of [[0, 1, RED], [1, 0, BLUE]]) { ctx.fillStyle = css(c); ctx.beginPath(); ctx.moveTo(x * w, y * h); ctx.lineTo(x * w + (x ? -1 : 1) * w * 0.2, y * h); ctx.lineTo(x * w, y * h + (y ? -1 : 1) * h * 0.2); ctx.fill(); }
      ctx.fillStyle = "#17606a"; ctx.beginPath(); ctx.arc(w / 2, h / 2, w * 0.25, 0, 7); ctx.fill(); ctx.strokeStyle = "#c08a3c"; ctx.lineWidth = w * 0.014; ctx.stroke();
      letter(ctx, w, h, "ULTRA", 0.485, 0.125, "#e8c884", FONT_DISPLAY, { max: 0.44 }); letter(ctx, w, h, "ARENA · LAS VEGAS", 0.575, 0.035, "#dcb060", FONT_UI, { max: 0.4, weight: 700 });
      letter(ctx, w, h, "THE HOUSE ALWAYS GOES THE DISTANCE", 0.905, 0.034, "#8a1c34", FONT_UI, { weight: 800 }); letter(ctx, w, h, "Sunk Cost Jewelers", 0.155, 0.06, "#8a1c34", FONT_SCRIPT);
      ctx.fillStyle = "rgba(120,50,40,0.13)"; for (const [x, y, r] of [[0.3, 0.7, 0.03], [0.62, 0.68, 0.02], [0.7, 0.35, 0.035], [0.36, 0.3, 0.018]]) { ctx.beginPath(); ctx.ellipse(w * x, h * y, w * r, w * r * 0.6, 1, 0, 7); ctx.fill(); }
    },
  });
  for (const ry of [0, Math.PI / 2, -Math.PI / 2]) p.group({ rot: [0, ry, 0] }, () => {
    p.picture(6.5, 0.62, { key: "ring-apron", at: [0, 0.46, 3.455], res: 768, lit: true, draw: face(0x8a1428, 0x4a0a18, ["ULTRA ARENA   ★   FIGHT NIGHT   ★   ULTRA ARENA", 0.53, 0.44, "#ffe0a0"]) });
    p.box(6.7, 0.03, 0.03, { at: [0, 0.85, 3.47], color: 0xffd27a, mat: "glow", boost: 1.7, bevel: 0 }); p.box(6.7, 0.03, 0.03, { at: [0, 0.07, 3.47], color: 0xff4a5a, mat: "glow", boost: 1.7, bevel: 0 });
  });
  const pads = [[-1, 1, RED], [1, -1, BLUE], [-1, -1, 0xf0e8dc], [1, 1, 0xf0e8dc]];
  for (const [x, z, c] of pads) {
    p.post(0.075, 1.5, { at: [x * R, H, z * R], color: PAL.gold, mat: "metal", seg: 14 }); p.sphere(0.11, { at: [x * R, H + 1.52, z * R], color: PAL.goldLight, mat: "metal", seg: 12 });
    p.group({ at: [x * (R - 0.14), H + 0.86, z * (R - 0.14)], rot: [0, Math.atan2(-x, -z), 0] }, () => p.box(0.24, 1.0, 0.14, { color: c, mat: "satin", bevel: 0.05, seg: 3 }));
  }
  for (let i = 0; i < 4; i += 1) { const y = H + 0.4 + i * 0.31; const c = [0xf0e8dc, RED, 0xf0e8dc, BLUE][i]; for (const s of [1, -1]) { p.cyl(0.03, 0.03, R * 2, { at: [0, y, s * R], rot: [0, 0, Math.PI / 2], color: c, mat: "satin", seg: 8 }); p.cyl(0.03, 0.03, R * 2, { at: [s * R, y, 0], rot: RING, color: c, mat: "satin", seg: 8 }); } }
  boxer(p, -0.56, 1, { c: RED, skin: 0x8a5836, hair: 0x1c1518 }); boxer(p, 0.56, -1, { c: BLUE, skin: 0xe8bc94, hair: 0x7a4626 });
  for (const [x, z, c] of [[-2.45, 2.4, RED], [2.45, -2.4, BLUE]]) { p.cyl(0.2, 0.2, 0.05, { at: [x, H + 0.4, z], color: c, mat: "satin", seg: 16 }); p.radial(3, 0.13, () => p.post(0.016, 0.38, { color: PAL.chrome, mat: "metal", seg: 6 }), { y: H }); }
  p.mirror((s) => p.group({ at: [s * 2.5, 0, s * 3.75] }, () => { for (let i = 0; i < 3; i += 1) p.block(0.9, 0.29 * (3 - i), 0.26, { at: [0, 0, s * i * 0.26], color: 0x3a3448, mat: "brushed", bevel: 0.015 }); }));
  p.light({ at: [0, 4.3, 0.4], color: 0xfff0d8, intensity: 9, distance: 10, halo: 0 });
}, { solid: [7, 7] });

const JERSEYS = { red: [RED, 0xe8506a, 0x8a1c34, 0xf0e2c8], blue: [BLUE, 0x4a8ae8, 0x1a2f6a, 0xe8ecf4], mixed: [RED, BLUE, 0xe2ac4a, 0x2f8f8c] };
const FAN_SKIN = [0xf2cfae, 0xe0ac84, 0xc98d62, 0x9a6440, 0x74452c];
const FAN_HAIR = [0x1c1518, 0x4a2c1c, 0x8a5a30, 0xdcb870, 0x9c3a22, 0xc2bec4];

/** One spectator, seated height, about 450 triangles. `up` throws both arms in the air. */
function fan(m, i, tones, up) {
  const pick = (listed, k) => listed[(i * k + 3) % listed.length]; const c = pick(tones, 7); const skin = pick(FAN_SKIN, 3); const hair = pick(FAN_HAIR, 5);
  m.lathe([[0.15, 0], [0.16, 0.2], [0.17, 0.4], [0.09, 0.53], [0.001, 0.55]], { scale: [1.1, 1, 0.85], color: c, mat: "fabric", seg: 10 });
  m.sphere(0.185, { at: [0, 0.76, 0.01], color: skin, seg: 12 }); m.sphere(0.2, { at: [0, 0.79, -0.02], rot: [-0.35, 0, 0], to: 1.55, color: hair, seg: 12 });
  if (i % 5 === 0) m.cyl(0.13, 0.13, 0.02, { at: [0, 0.84, 0.16], color: c, seg: 12 });
  m.mirror((s) => {
    m.sphere(0.024, { at: [s * 0.066, 0.77, 0.175], color: 0x17121a, mat: "gloss", seg: 5 });
    m.group({ at: [s * 0.19, 0.45, 0], rot: up ? [-0.25, 0, s * -0.3] : [-2.1, s * -0.35, 0] }, () => { m.cyl(0.045, 0.06, 0.36, { at: [0, 0.18, 0], color: c, mat: "fabric", seg: 7, open: true }); m.sphere(0.055, { at: [0, 0.38, 0], color: skin, seg: 7 }); });
  });
  if (up && i % 7 === 2) m.box(0.16, 0.36, 0.06, { at: [0.29, 1.0, 0.02], color: PAL.goldLight, mat: "satin", bevel: 0.03 });
}

/** Tiered seating, `n` seats by `rows`, facing +Z and climbing to the north. Fans included. */
defineProp("arenaStand", (p, { n = 9, rows = 4, side = "red", seed = 1 }) => {
  const DEEP = 0.9; const RISE = 0.42; const w = n * 0.86 + 0.5; const depth = rows * DEEP; const z0 = depth / 2;
  const seats = [];
  for (let r = 0; r < rows; r += 1) {
    const z = z0 - (r + 0.5) * DEEP; const y = 0.12 + r * RISE;
    p.block(w, y, DEEP, { at: [0, 0, z], color: 0x241c30, mat: "satin", bevel: 0.02 });
    p.box(w, 0.035, 0.03, { at: [0, y, z + DEEP / 2], color: side === "blue" ? 0x5a9aff : 0xff6a6a, mat: "glow", boost: 1.3, bevel: 0 });
    for (let i = 0; i < n; i += 1) {
      const x = (i - (n - 1) / 2) * 0.86; const c = side === "blue" ? 0x1c3f8a : 0x8a1c30;
      p.box(0.58, 0.09, 0.46, { at: [x, y + 0.38, z - 0.02], color: c, mat: "satin", bevel: 0.03, seg: 1 }); p.box(0.58, 0.46, 0.08, { at: [x, y + 0.64, z - 0.28], rot: [-0.12, 0, 0], color: c, mat: "satin", bevel: 0.03, seg: 1 }); p.block(0.1, 0.36, 0.3, { at: [x, y, z - 0.04], color: 0x15101c, bevel: 0 });
      if (p.rand() < 0.74) seats.push([x, y + 0.42, z]);
    }
  }
  p.mirror((s) => p.tube([[s * (w / 2 - 0.05), 0.15, z0], [s * (w / 2 - 0.05), 0.95, z0], [s * (w / 2 - 0.05), 0.95 + rows * RISE, -z0]], 0.03, { color: PAL.gold, mat: "metal", tension: 0.05 }));
  p.box(w, 0.05, 0.05, { at: [0, 0.82, z0 + 0.05], color: PAL.gold, mat: "metal", bevel: 0.012 });
  for (let i = 0; i <= Math.ceil(w / 1.8); i += 1) p.post(0.025, 0.82, { at: [(i / Math.ceil(w / 1.8) - 0.5) * (w - 0.1), 0, z0 + 0.05], color: PAL.gold, mat: "metal", seg: 6 });
  // Three sections of the crowd get up at different times.
  for (let k = 0; k < 3; k += 1) p.move({}, (m) => seats.forEach(([x, y, z], i) => { if ((i * 7 + seed) % 3 === k) m.group({ at: [x, y, z], rot: [0, (((i * 5) % 7) - 3) * 0.08, 0] }, () => fan(m, i * 3 + seed + k, JERSEYS[side], (i + k) % 3 === 0)); }),
    (o, t) => { o.position.y = Math.max(0, Math.sin(t * (2.6 + k * 0.5) + k * 2 + seed)) ** 2 * 0.13; });
}, { solid: [8.2, 3.6] });

/** Fighters' walkout: archway, stairs of light and the jumbotron hung above it. 7 × 3.4. */
defineProp("walkoutJumbotron", (p) => {
  p.block(6.6, 0.55, 2.5, { at: [0, 0, -0.35], color: 0x17121f, mat: "gloss", bevel: 0.05 }); p.box(6.5, 0.03, 0.03, { at: [0, 0.5, 0.91], color: 0xffd27a, mat: "glow", boost: 1.8, bevel: 0 });
  for (let i = 0; i < 3; i += 1) { p.block(2.6, 0.18 * (3 - i) - 0.02, 0.3, { at: [0, 0, 1.05 + i * 0.3], color: 0x2a2238, mat: "gloss", bevel: 0.015 }); p.box(2.5, 0.025, 0.02, { at: [0, 0.18 * (3 - i) - 0.04, 1.205 + i * 0.3], color: i % 2 ? 0x5a9aff : 0xff6a6a, mat: "glow", boost: 1.7, bevel: 0 }); }
  p.picture(2.3, 1.75, { key: "walkout-smoke", at: [0, 1.42, -1.5], res: 256, boost: 1, draw: (ctx, w, h) => { wash(ctx, w, h, 0x2a1050, 0xffb878); for (let i = 0; i < 16; i += 1) { const x = ((i * 0.37) % 1) * w; const y = h * (0.45 + ((i * 0.61) % 0.5)); const g = ctx.createRadialGradient(x, y, 0, x, y, w * 0.24); g.addColorStop(0, "rgba(255,240,225,0.35)"); g.addColorStop(1, "rgba(255,240,225,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); } } });
  p.mirror((s) => { p.block(0.34, 1.9, 0.5, { at: [s * 1.35, 0.52, -1.3], color: 0x2a1c44, mat: "lacquer", bevel: 0.05 }); p.box(0.06, 1.75, 0.03, { at: [s * 1.35, 1.45, -1.03], color: s < 0 ? 0xff4a5a : 0x4a8aff, mat: "glow", boost: 2, bevel: 0 }); for (let i = 0; i < 3; i += 1) p.block(0.36, 1.5 - i * 0.35, 0.2, { at: [s * (1.9 + i * 0.52), 0.52, -1.35], color: s < 0 ? 0x6a1828 : 0x1a2f6a, grad: s < 0 ? RED : BLUE, mat: "gloss", bevel: 0.03 }); });
  p.mirror((s) => { p.cyl(0.13, 0.17, 0.26, { at: [s * 2.6, 0.66, 0.5], color: 0x15101c, mat: "metal", seg: 12 }); p.cone(0.15, 0.85, { at: [s * 2.6, 1.2, 0.5], color: 0xff8a3a, grad: 0xfff0a0, mat: "glow", boost: 1.5, seg: 10 }); p.halo({ at: [s * 2.6, 1.2, 0.7], color: 0xff9a4a, size: 2, alpha: 0.3, flicker: 0.2 }); });
  p.group({ at: [0, 3.9, -1.05], rot: [0.2, 0, 0] }, () => {
    p.box(6.6, 2.7, 0.4, { color: 0x15101c, mat: "gloss", bevel: 0.08 }); p.box(6.8, 0.14, 0.56, { at: [0, 1.4, 0], color: PAL.gold, mat: "metal", bevel: 0.04 }); p.box(6.8, 0.14, 0.56, { at: [0, -1.4, 0], color: PAL.gold, mat: "metal", bevel: 0.04 });
    p.picture(6.3, 2.4, {
      key: "jumbotron", at: [0, 0, 0.215], res: 1024, boost: 1.2,
      draw: (ctx, w, h) => {
        const half = (x, a, b) => { const g = ctx.createLinearGradient(x, 0, x + w / 2, h); g.addColorStop(0, a); g.addColorStop(1, b); ctx.fillStyle = g; ctx.fillRect(x, 0, w / 2, h); }; half(0, "#c02238", "#3a0818"); half(w / 2, "#0c1a4a", "#2a62d8");
        const L = { x: 0.25, max: 0.42 }; const Rr = { x: 0.75, max: 0.42 };
        letter(ctx, w, h, "\"THE SPREAD\"", 0.24, 0.12, "#ffd0c8", FONT_SCRIPT, L); letter(ctx, w, h, "SULLIVAN", 0.45, 0.22, "#ffffff", FONT_DISPLAY, L); letter(ctx, w, h, "−140", 0.67, 0.18, "#ffe07a", FONT_UI, { ...L, weight: 800 });
        letter(ctx, w, h, "\"PARLAY\"", 0.24, 0.12, "#c8d8ff", FONT_SCRIPT, Rr); letter(ctx, w, h, "PETE", 0.45, 0.22, "#ffffff", FONT_DISPLAY, Rr); letter(ctx, w, h, "+120", 0.67, 0.18, "#ffe07a", FONT_UI, { ...Rr, weight: 800 });
        ctx.fillStyle = "#120a18"; ctx.beginPath(); ctx.arc(w / 2, h * 0.44, h * 0.17, 0, 7); ctx.fill(); ctx.strokeStyle = "#ffd98a"; ctx.lineWidth = h * 0.014; ctx.stroke(); letter(ctx, w, h, "VS", 0.45, 0.17, "#ffd98a");
        ctx.fillStyle = "#0a0610"; ctx.fillRect(0, h * 0.82, w, h * 0.18); letter(ctx, w, h, "ROUND 7 OF 12   ·   2:14   ·   PLEASE REMAIN SEATED OR DON'T", 0.915, 0.085, "#ffe8b0", FONT_UI, { weight: 700 });
      },
    });
  });
  p.mirror((s) => p.tube([[s * 2.8, 5.5, -1.2], [s * 2.4, 7.5, -1.4]], 0.03, { color: PAL.chrome, mat: "metal", steps: 1 }));
  p.light({ at: [0, 2.6, 1.2], color: 0xffb890, intensity: 8, distance: 7, halo: 0 });
}, { solid: [7, 3.4] });

/** Truss tower with four heads aimed at the ring; `aim` ±1 leans the beams east or west. */
defineProp("lightTower", (p, { aim = 1, h = 4.2 }) => {
  p.block(0.9, 0.1, 0.9, { color: 0x15101c, mat: "metal", bevel: 0.03 });
  const leg = 0.2; for (const x of [-leg, leg]) for (const z of [-leg, leg]) p.post(0.032, h, { at: [x, 0.08, z], color: PAL.chrome, mat: "metal", seg: 6 });
  for (let i = 0; i < Math.round(h / 0.42); i += 1) { const y = 0.3 + i * 0.42; const t = i % 2 ? 1 : -1; p.box(0.5, 0.025, 0.025, { at: [0, y, leg], rot: [0, 0, t * 0.75], color: PAL.chrome, mat: "metal", bevel: 0 }); p.box(0.025, 0.025, 0.5, { at: [aim * leg, y, 0], rot: [t * 0.75, 0, 0], color: PAL.chrome, mat: "metal", bevel: 0 }); }
  p.box(1.9, 0.16, 0.2, { at: [0, h + 0.1, 0], color: PAL.chrome, mat: "metal", bevel: 0.03 });
  for (let i = 0; i < 4; i += 1) p.group({ at: [-0.72 + i * 0.48, h - 0.1, 0.12], rot: [0.75, aim * 0.6, 0] }, () => { p.cyl(0.15, 0.11, 0.34, { rot: RING, color: 0x17121c, mat: "metal", seg: 14 }); p.cyl(0.125, 0.125, 0.02, { at: [0, 0, 0.18], rot: RING, color: [0xfff0d0, 0xff8a9a, 0x9ac0ff, 0xfff0d0][i], mat: "glow", boost: 2.2, seg: 14 }); });
  for (let i = 0; i < 5; i += 1) p.halo({ at: [aim * i * 0.75, h - 0.2 - i * 0.62, 0.3 + i * 0.7], color: 0xffe8cc, size: 1.5 + i * 0.5, alpha: 0.17 - i * 0.022 });
}, { solid: [0.9, 0.9] });

/** One turnstile pedestal; the arms turn over the lane to its east. */
defineProp("turnstile", (p, { c = 0x5affa0, arms = true }) => {
  p.block(0.36, 0.95, 1, { color: 0x2a2238, mat: "gloss", bevel: 0.08 }); p.box(0.4, 0.05, 1.04, { at: [0, 0.96, 0], color: PAL.gold, mat: "metal", bevel: 0.02 });
  p.box(0.2, 0.02, 0.3, { at: [0, 0.99, 0.28], color: c, mat: "glow", boost: 1.3, bevel: 0 }); p.box(0.03, 0.03, 0.9, { at: [0.185, 0.2, 0], color: c, mat: "glow", boost: 1.7, bevel: 0 });
  if (arms) p.move({ at: [0.2, 0.74, 0], rot: [0, 0, -0.6] }, (m) => { m.cyl(0.08, 0.08, 0.1, { rot: [0, 0, Math.PI / 2], color: PAL.chrome, mat: "metal", seg: 12 }); for (let i = 0; i < 3; i += 1) m.group({ rot: [(i * Math.PI * 2) / 3, 0, 0] }, () => m.capsule(0.022, 0.46, { at: [0.2, 0.26, 0], rot: [0, 0, -0.62], color: PAL.chrome, mat: "metal", seg: 8 })); },
    (o, t, i) => { const k = (t * 0.35 + i * 0.37) % 1; o.rotation.x = ((Math.floor(t * 0.35 + i * 0.37) + Math.min(1, k * 4)) * Math.PI * 2) / 3; });
}, { solid: [0.5, 1] });

function teeShirt(p, at, c, mark, k = 1) {
  p.group({ at, scale: k }, () => {
    p.box(0.42, 0.52, 0.05, { color: c, mat: "fabric", bevel: 0.02, seg: 1 }); p.mirror((s) => p.box(0.2, 0.2, 0.05, { at: [s * 0.26, 0.17, 0], rot: [0, 0, s * -0.55], color: c, mat: "fabric", bevel: 0.02, seg: 1 }));
    p.sphere(0.09, { at: [0, 0.05, 0.028], scale: [1.2, 1, 0.12], color: mark, mat: "satin", seg: 10 }); p.box(0.24, 0.035, 0.01, { at: [0, -0.1, 0.028], color: mark, bevel: 0 });
  });
}

/** Merchandise counter: shirts on the wall, caps and foam hands on the glass. 5 × 2.8. */
defineProp("merchStand", (p) => {
  const w = 5; staffedBooth(p, { w, c: 0x7a1828, accent: 0xffd27a, title: "Fight Merch" });
  const tones = [0x15101c, RED, 0xf0e8dc, BLUE, PAL.gold];
  for (let r = 0; r < 2; r += 1) for (let i = 0; i < 6; i += 1) teeShirt(p, [(i - 2.5) * 0.74, 2.02 - r * 0.72, -1.18], tones[(i + r * 2) % 5], tones[(i + r * 2 + 2) % 5]);
  for (let i = 0; i < 5; i += 1) { const x = -2.05 + i * 0.36; p.sphere(0.13, { at: [x, 0.99, 0.92], to: Math.PI / 2, color: tones[i], mat: "fabric", seg: 12 }); p.cyl(0.1, 0.1, 0.015, { at: [x, 0.995, 1.05], color: tones[i], seg: 12 }); }
  for (let i = 0; i < 3; i += 1) p.group({ at: [0.4 + i * 0.4, 0.98, 0.92] }, () => { p.block(0.24, 0.34, 0.12, { color: tones[i + 1], mat: "satin", bevel: 0.05 }); p.block(0.09, 0.3, 0.1, { at: [0.05, 0.3, 0], color: tones[i + 1], mat: "satin", bevel: 0.035 }); });
  for (let i = 0; i < 4; i += 1) p.box(0.4, 0.05, 0.3, { at: [1.9, 1 + i * 0.055, 0.95], color: tones[(i + 1) % 5], mat: "fabric", bevel: 0.02 });
  for (let i = 0; i < 6; i += 1) p.box(0.62, 0.52, 0.02, { at: [(i - 2.5) * 0.8, 0.44, 1.21], color: i % 2 ? 0x15101c : 0x8a2438, mat: "gloss", bevel: 0.01 });
}, { solid: [5, 2.8] });

/** Concessions: popcorn machine, hot dogs and cups the size of buckets. 5 × 2.8. */
defineProp("concessionStand", (p) => {
  const w = 5; staffedBooth(p, { w, c: 0x1a3a7a, accent: 0x9ac8ff, title: "Concessions" });
  p.picture(w - 0.8, 1.7, { key: "concession-menu", at: [0, 1.5, -1.21], res: 512, boost: 1.05, draw: (ctx, cw, h) => { wash(ctx, cw, h, 0x14204a, 0x0a0e24); letter(ctx, cw, h, "Tonight's Damage", 0.15, 0.16, "#ffd98a", FONT_SCRIPT); list([["Popcorn, stadium", "$14"], ["Hot dog, undefeated", "$17"], ["Nachos (cheese is legal)", "$16"], ["Water, sparkling regret", "$9"]])(ctx, cw, h); } });
  p.group({ at: [-1.6, 0.98, 0.9] }, () => {
    p.block(0.8, 0.14, 0.56, { color: RED, mat: "lacquer", bevel: 0.03 }); p.box(0.76, 0.6, 0.52, { at: [0, 0.44, 0], color: 0xfff0d0, mat: "glass", bevel: 0 }); p.block(0.84, 0.2, 0.6, { at: [0, 0.74, 0], color: RED, mat: "lacquer", bevel: 0.05 });
    for (const x of [-0.38, 0.38]) for (const z of [-0.26, 0.26]) p.post(0.018, 0.62, { at: [x, 0.13, z], color: PAL.gold, mat: "metal", seg: 6 });
    for (let i = 0; i < 46; i += 1) p.sphere(0.05, { at: [(p.rand() - 0.5) * 0.64, 0.17 + p.rand() * 0.22, (p.rand() - 0.5) * 0.4], color: i % 3 ? 0xfff0c0 : 0xffd880, mat: "matte", seg: 5 });
  });
  for (let i = 0; i < 6; i += 1) p.cyl(0.075, 0.055, 0.22, { at: [-0.7 + i * 0.19, 1.09, 0.85 + (i % 2) * 0.17], color: i % 2 ? RED : BLUE, mat: "gloss", seg: 12 });
  p.group({ at: [1.4, 0.99, 0.92] }, () => { p.box(1.3, 0.05, 0.46, { at: [0, 0.02, 0], color: PAL.chrome, mat: "metal", bevel: 0.015 }); for (let i = 0; i < 6; i += 1) { p.capsule(0.05, 0.24, { at: [-0.5 + i * 0.2, 0.08, 0], rot: RING, color: 0xe0a45a, mat: "satin", seg: 8 }); p.capsule(0.032, 0.28, { at: [-0.5 + i * 0.2, 0.12, 0], rot: RING, color: 0xa83a24, mat: "gloss", seg: 8 }); } });
  for (let i = 0; i < 9; i += 1) p.box(0.5, 0.55, 0.02, { at: [(i - 4) * 0.53, 0.46, 1.21], color: i % 2 ? 0xf0e8dc : RED, mat: "gloss", bevel: 0 });
}, { solid: [5, 2.8] });

/** Judges' table with monitors and a bell, `w` × 0.9, seen from the public side. */
defineProp("ringsideTable", (p, { w = 3.4 }) => {
  p.block(w, 0.72, 0.6, { color: 0x15101c, mat: "fabric", bevel: 0.03 }); p.box(w + 0.1, 0.05, 0.74, { at: [0, 0.74, 0], color: 0x2a2238, mat: "gloss", bevel: 0.015 });
  p.picture(w - 0.2, 0.42, { key: "ringside", at: [0, 0.4, 0.305], res: 384, boost: 1, draw: face(0x8a1428, 0x4a0a18, ["FIGHT NIGHT — BETS CLOSE WHEN SOMEONE FALLS", 0.54, 0.4, "#ffe0a0", FONT_UI, { weight: 800 }]) });
  for (let i = 0; i < 3; i += 1) p.group({ at: [(i - 1) * 1.05, 0.77, 0] }, () => { p.box(0.42, 0.28, 0.03, { at: [0, 0.2, 0.12], rot: [0.18, 0, 0], color: 0x3a3448, mat: "gloss", bevel: 0.01 }); p.box(0.36, 0.02, 0.16, { at: [0, 0.02, -0.14], color: 0x17121c, bevel: 0.005 }); p.cyl(0.035, 0.03, 0.11, { at: [0.3, 0.055, -0.05], color: 0x5ab8e8, mat: "gloss", seg: 10 }); });
  p.sphere(0.11, { at: [w / 2 - 0.3, 0.86, 0], to: Math.PI / 2, color: PAL.gold, mat: "metal", seg: 14 });
}, { solid: [3.4, 0.9] });

/** Lit half-round tunnel, `w` wide and `len` long, running along -Z from the origin. */
defineProp("arenaTunnel", (p, { w = 3, len = 2.4, text = "TO THE EXPO" }) => {
  const r = w / 2; const n = 4;
  for (let i = 0; i < n; i += 1) {
    const z = -(i / (n - 1)) * len;
    p.torus(r, 0.09, { at: [0, 0, z], arc: Math.PI, scale: [1, 1.75, 1], color: 0x2a1c44, mat: "lacquer", seg: 26 }); p.torus(r - 0.09, 0.022, { at: [0, 0, z + 0.05], arc: Math.PI, scale: [1, 1.75, 1], color: i % 2 ? 0x5a9aff : 0xff5a6a, mat: "glow", boost: 1.8, seg: 26, tubeSeg: 5 });
  }
  p.mirror((s) => p.block(0.24, 0.34, len, { at: [s * r, 0, -len / 2], color: 0x2a1c44, mat: "lacquer", bevel: 0.04 }));
  p.group({ at: [0, r * 1.75 + 0.22, 0.02], rot: [-0.2, 0, 0] }, () => { p.box(2.3, 0.44, 0.14, { color: 0x15101c, mat: "gloss", bevel: 0.04 }); p.picture(2.15, 0.34, { key: `tunnel-${text}`, at: [0, 0, 0.075], res: 320, boost: 1.3, draw: face(0x2a1c44, 0x120a1c, [text, 0.54, 0.6, "#ffdc94"]) }); });
});

/** The belt, under glass. 1.4 × 1.4. */
defineProp("beltCase", (p) => {
  p.block(1.4, 0.16, 1.1, { color: 0x15101c, mat: "lacquer", bevel: 0.04 }); p.block(1.2, 0.66, 0.9, { at: [0, 0.14, 0], color: 0x6a1828, mat: "gloss", bevel: 0.05 }); p.box(1.26, 0.05, 0.96, { at: [0, 0.82, 0], color: PAL.gold, mat: "metal", bevel: 0.015 }); p.box(1.12, 0.02, 0.82, { at: [0, 0.85, 0], color: 0x1c2a6a, mat: "fabric", bevel: 0 });
  p.box(1.1, 0.03, 0.02, { at: [0, 0.74, 0.46], color: 0xffd27a, mat: "glow", boost: 1.8, bevel: 0 });
  p.picture(1, 0.34, { key: "belt-plaque", at: [0, 0.48, 0.456], res: 256, boost: 1, draw: face(0x3a0c14, 0x24060c, ["CHAMPION OF THE SPREAD", 0.36, 0.3, "#ffdc94"], ["(minus the points)", 0.74, 0.24, "#ffc4a0", FONT_UI, { weight: 700 }]) });
  p.group({ at: [0, 1.12, 0], rot: [-0.55, 0, 0] }, () => {
    p.box(1.05, 0.2, 0.05, { color: 0x15101c, mat: "satin", bevel: 0.02 });
    p.cyl(0.24, 0.24, 0.05, { at: [0, 0, 0.03], rot: RING, scale: [1.15, 1, 1], color: PAL.goldLight, mat: "metal", seg: 28 }); p.torus(0.2, 0.018, { at: [0, 0, 0.065], scale: [1.15, 1, 1], color: PAL.gold, mat: "metal", seg: 28 });
    p.sphere(0.07, { at: [0, 0, 0.06], color: RED, mat: "glow", boost: 0.8, seg: 10 }); p.radial(1, 0, () => { for (let i = 0; i < 8; i += 1) { const a = (i * Math.PI) / 4; p.sphere(0.02, { at: [Math.cos(a) * 0.155, Math.sin(a) * 0.135, 0.07], color: 0xe8fbff, mat: "glow", boost: 1.3, seg: 6 }); } });
    p.mirror((s) => p.cyl(0.1, 0.1, 0.05, { at: [s * 0.38, 0, 0.02], rot: RING, color: PAL.goldLight, mat: "metal", seg: 18 }));
  });
  p.box(1.16, 0.75, 0.86, { at: [0, 1.22, 0], color: GLAZE, mat: "glass", bevel: 0 });
  p.light({ at: [0, 3, 0.6], color: 0xffd9a0, intensity: 7, distance: 6, halo: 0 }); p.halo({ at: [0, 1.15, 0.4], color: 0xffd27a, size: 1.7, alpha: 0.22 });
}, { solid: [1.4, 1.2] });

/** Punch-bag strength machine, 1 × 1. */
defineProp("punchMachine", (p) => {
  p.block(0.95, 0.14, 1, { color: 0x15101c, mat: "metal", bevel: 0.03 }); p.block(0.85, 1.9, 0.32, { at: [0, 0.12, -0.3], color: 0x1a2f6a, grad: BLUE, mat: "lacquer", bevel: 0.06 });
  p.box(0.9, 0.36, 0.62, { at: [0, 2.05, -0.14], color: RED, mat: "lacquer", bevel: 0.07 });
  p.picture(0.78, 0.26, { key: "punch-title", at: [0, 2.06, 0.175], res: 192, boost: 1.3, draw: face(0x8a1428, 0x3a0810, ["HIT IT", 0.54, 0.74, "#ffe8a0", FONT_UI, { weight: 800 }]) });
  p.picture(0.62, 0.74, { key: "punch-score", at: [0, 0.6, -0.135], res: 160, boost: 1.1, draw: face(0x0c1430, 0x060a18, ["HIGH SCORE", 0.16, 0.1, "#9ac0ff", FONT_UI, { weight: 700 }], ["999", 0.42, 0.34, "#ffe07a", FONT_UI, { weight: 800 }], ["somebody's nana", 0.7, 0.09, "#ffffff", FONT_UI, { weight: 600 }]) });
  p.mirror((s) => p.box(0.04, 1.7, 0.03, { at: [s * 0.4, 1.0, -0.13], color: s < 0 ? 0xff5a6a : 0x5a9aff, mat: "glow", boost: 1.9, bevel: 0 }));
  p.move({ at: [0, 1.86, 0.02] }, (m) => { m.cyl(0.02, 0.02, 0.2, { at: [0, -0.08, 0], color: PAL.chrome, mat: "metal", seg: 8 }); m.lathe([[0.001, -0.6], [0.1, -0.57], [0.16, -0.44], [0.13, -0.26], [0.05, -0.16], [0.001, -0.15]], { color: 0xb3263e, mat: "lacquer", seg: 18 }); }, (o, t) => { const k = t % 5; o.rotation.x = -Math.cos(k * 7) * Math.exp(-k * 1.1) * 0.7; });
}, { solid: [1, 1] });

/** Screen art for the upright cabinets, drawn as the games themselves look. */
const ARCADE_FACES = {
  cross: {
    c: 0x1d2f78, trim: 0xffd24a, name: "Strip Cross", band: ["#ffd24a", "#ff7a3a"],
    screen(ctx, w, h) {
      wash(ctx, w, h, "#241a4a", "#141026");
      for (let lane = 0; lane < 5; lane += 1) {
        const y = h * (0.16 + lane * 0.15);
        ctx.fillStyle = "#2f2b45"; ctx.fillRect(0, y, w, h * 0.12);
        for (let i = 0; i < 3; i += 1) {
          ctx.fillStyle = ["#ff5a6a", "#ffd24a", "#52d6d0"][(i + lane) % 3];
          ctx.beginPath(); ctx.roundRect(w * (0.08 + i * 0.34 + (lane % 2) * 0.12), y + h * 0.025, w * 0.17, h * 0.07, 6); ctx.fill();
        }
      }
      ctx.fillStyle = "#7de08a"; ctx.beginPath(); ctx.arc(w * 0.5, h * 0.94, h * 0.04, 0, 7); ctx.fill();
    },
  },
  invaders: {
    c: 0x3c1766, trim: 0x5ae0e8, name: "Neon Invaders", band: ["#7a3cff", "#2fd0e0"],
    screen(ctx, w, h) {
      wash(ctx, w, h, "#090618", "#1b0f3a");
      for (let i = 0; i < 24; i += 1) {
        ctx.fillStyle = ["#ff6ac0", "#8affc0", "#ffd24a"][Math.floor(i / 8)];
        const x = w * (0.1 + (i % 8) * 0.105);
        const y = h * (0.2 + Math.floor(i / 8) * 0.13);
        ctx.fillRect(x, y, w * 0.065, h * 0.045); ctx.fillRect(x + w * 0.012, y - h * 0.02, w * 0.041, h * 0.09);
      }
      ctx.fillStyle = "#fff"; ctx.fillRect(w * 0.545, h * 0.62, w * 0.012, h * 0.12);
      ctx.fillStyle = "#5ae0e8"; ctx.beginPath(); ctx.moveTo(w * 0.55, h * 0.8); ctx.lineTo(w * 0.62, h * 0.9); ctx.lineTo(w * 0.48, h * 0.9); ctx.fill();
    },
  },
  beat: {
    c: 0x8a1f52, trim: 0xffa0e0, name: "Showgirl Beat", band: ["#ff4a9a", "#ffb03a"],
    screen(ctx, w, h) {
      wash(ctx, w, h, "#3a0f3a", "#1a0820");
      ["#ff6ac0", "#ffd24a", "#5ae0e8", "#9aff8a"].forEach((color, lane) => {
        const x = w * (0.2 + lane * 0.2);
        ctx.fillStyle = "rgba(255,255,255,0.08)"; ctx.fillRect(x - w * 0.07, 0, w * 0.14, h);
        ctx.fillStyle = color;
        for (const y of [0.2 + lane * 0.09, 0.62 - lane * 0.05]) { ctx.beginPath(); ctx.arc(x, h * y, w * 0.05, 0, 7); ctx.fill(); }
        ctx.lineWidth = w * 0.014; ctx.strokeStyle = color; ctx.beginPath(); ctx.arc(x, h * 0.88, w * 0.058, 0, 7); ctx.stroke();
      });
    },
  },
};

/** Stand-up arcade cabinet. The player side is +Z. */
defineProp("arcadeUpright", (p, { game = "cross" }) => {
  const art = ARCADE_FACES[game];
  const side = [[-0.42, 0], [0.34, 0], [0.34, 0.86], [0.42, 0.98], [0.06, 1.12], [-0.08, 1.66], [0.26, 1.76], [0.26, 2.04], [-0.42, 2.04]];
  p.extrude(side, 0.8, { rot: [0, -Math.PI / 2, 0], color: 0x17131f, mat: "gloss", bevel: 0.02 });
  p.mirror((s) => {
    p.extrude(side, 0.03, { at: [s * 0.42, 0, 0], rot: [0, -Math.PI / 2, 0], color: art.c, mat: "gloss" });
    p.tube([[s * 0.44, 0.86, 0.35], [s * 0.44, 0.98, 0.42], [s * 0.44, 1.12, 0.07], [s * 0.44, 1.66, -0.07], [s * 0.44, 1.76, 0.27], [s * 0.44, 2.04, 0.27]], 0.014, { color: art.trim, mat: "glow", boost: 1.6, tension: 0.05 });
  });
  p.picture(0.7, 0.54, { key: `arcade-${game}`, at: [0, 1.39, 0.03], rot: [-0.25, 0, 0], res: 320, boost: 1.35, draw: art.screen });
  p.picture(0.76, 0.24, { key: `arcade-${game}-name`, at: [0, 1.9, 0.29], res: 320, boost: 1.5, draw: face(...art.band, [art.name, 0.54, 0.62, "#fffbe8", FONT_SCRIPT]) });
  p.group({ at: [0, 1.055, 0.26], rot: [0.37, 0, 0] }, () => {
    p.cyl(0.014, 0.014, 0.12, { at: [-0.2, 0.06, 0], color: 0xc8c4c4, mat: "metal", seg: 8 });
    p.sphere(0.042, { at: [-0.2, 0.13, 0], color: 0xe02a4a, mat: "gloss", seg: 12 });
    [0xffd24a, 0x5ae0e8, 0xff6ac0].forEach((color, i) => p.cyl(0.032, 0.036, 0.03, { at: [0.06 + i * 0.1, 0.02, (i % 2) * -0.03], color, mat: "glow", boost: 1.2, seg: 12 }));
  });
  p.box(0.3, 0.34, 0.02, { at: [0, 0.5, 0.345], color: 0x2a2533, mat: "satin", bevel: 0 });
  p.mirror((s) => p.box(0.035, 0.06, 0.012, { at: [s * 0.06, 0.56, 0.36], color: 0xff9a4a, mat: "glow", boost: 1.5, bevel: 0 }));
  p.halo({ at: [0, 1.5, 0.45], color: art.trim, size: 2, alpha: 0.2, flicker: 0.1 });
}, { solid: [0.9, 0.9] });
