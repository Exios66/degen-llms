/**
 * Stage sets for the venue screens: the bars seen from a stool, the dining rooms
 * seen from your chair, the pool deck at eye level, the club's acts and the reef's
 * animals. Built from the same props and people as the 3D walk and photographed
 * by capture-venue-sets.cjs, which serves this file to the page.
 */
import { Vector3 } from "/vendor/three.bundle.js";
import { PAL, SHARED, defineProp, loadKitFonts } from "/js/gfx/kit.js";
import { CAST, castForNpc } from "/js/gfx/cast.js";
import { randomGuest } from "/js/gfx/looks.js";
import { buildMapLayersForId, getMapDefinition, getNpcsForMap, installWorld } from "/rpg/js/systems/MapData.js";
import { loadWorld } from "/rpg/js/systems/MapLoader.js";
import { TILE } from "/rpg/js/systems/MapTiles.js";
import { crowdActors } from "/rpg/js/world3d/crowd.js";
import { dressingFor } from "/rpg/js/world3d/dressing.js";
import { View3D } from "/rpg/js/world3d/View3D.js";

const HALF = Math.PI / 2;
const TAU = Math.PI * 2;

/* ── Props only a close-up needs ─────────────────────────────────────── */

/** A laid table for one, seen from the chair: cloth, cutlery, candle and folded napkin. */
defineProp("chairSideTable", (p, { cloth = 0xf6efe6, band = 0x7a1c46, wood = false }) => {
  p.box(4.6, 0.05, 1.5, { at: [0, 0.76, 0], color: cloth, mat: wood ? "gloss" : "fabric", bevel: 0.02, seg: 3 });
  if (!wood) p.box(4.6, 0.7, 0.03, { at: [0, 0.42, 0.75], color: cloth, mat: "fabric", bevel: 0.01 });
  p.box(4.6, 0.006, 0.16, { at: [0, 0.788, 0.42], color: band, mat: "fabric", bevel: 0 });
  const steel = { color: 0xd8dde4, mat: "metal" };
  for (const x of [-0.5, -0.4]) {
    p.box(0.018, 0.008, 0.2, { at: [x, 0.792, 0.2], ...steel, bevel: 0.003 });
    for (const k of [-1, 0, 1]) p.box(0.006, 0.008, 0.1, { at: [x + k * 0.013, 0.792, 0.06], ...steel, bevel: 0.002 });
    p.box(0.036, 0.008, 0.03, { at: [x, 0.792, 0.1], ...steel, bevel: 0.004 });
  }
  p.box(0.02, 0.01, 0.16, { at: [0.45, 0.792, 0.22], ...steel, bevel: 0.004 });
  p.box(0.03, 0.006, 0.18, { at: [0.45, 0.792, 0.05], ...steel, bevel: 0.003 });
  p.cyl(0.05, 0.045, 0.1, { at: [-0.86, 0.84, -0.16], color: 0xffd9a0, grad: 0xffb060, mat: "glow", boost: 0.9, seg: 20 });
  p.sphere(0.018, { at: [-0.86, 0.93, -0.16], scale: [0.8, 1.9, 0.8], color: 0xffd080, mat: "glow", boost: 2.6, seg: 10 });
  p.halo({ at: [-0.86, 0.93, -0.12], color: 0xffa050, size: 0.3, alpha: 0.28 });
  p.light({ at: [-0.8, 1.15, -0.05], color: 0xffb060, intensity: 0.7, distance: 2.4, halo: 0 });
  p.cone(0.11, 0.2, { at: [0.95, 0.88, -0.1], color: 0xfffaf2, mat: "fabric", seg: 5 });
}, {});

/** Flames in an iron grate, behind a carved steakhouse hearth. */
defineProp("grillHearth", (p, { w = 4.2 }) => {
  p.box(w + 0.9, 3.1, 0.5, { at: [0, 1.55, -0.1], color: 0x2c1410, mat: "matte", bevel: 0.04 });
  for (let r = 0; r < 12; r += 1) for (let i = 0; i < 12; i += 1) p.box(0.4, 0.2, 0.06, { at: [(i - 5.5) * 0.42 + (r % 2 ? 0.2 : 0), 0.14 + r * 0.26, 0.15], color: [0x4a2a22, 0x573228, 0x40241e][(i * 5 + r * 3) % 3], mat: "matte", bevel: 0.02 });
  p.box(w, 1.35, 0.1, { at: [0, 1.5, 0.17], color: 0x0c0604, mat: "matte", bevel: 0.02 });
  p.box(w + 0.5, 0.16, 0.5, { at: [0, 2.32, 0.3], color: 0x5a3018, mat: "gloss", bevel: 0.03 });
  p.box(w + 0.3, 0.14, 0.6, { at: [0, 0.8, 0.34], color: PAL.goldDeep, mat: "metal", bevel: 0.03 });
  for (let i = 0; i < 46; i += 1) {
    const x = (p.rand() - 0.5) * (w - 0.5); const h = 0.2 + p.rand() * 0.55;
    p.lathe([[0.001, 0], [0.07, 0.1], [0.085, 0.28], [0.06, 0.55], [0.025, 0.8], [0.001, 1]], { at: [x, 0.92, 0.26 + p.rand() * 0.14], rot: [0, 0, (p.rand() - 0.5) * 0.24], scale: [1.1, h, 1], color: 0xff5a14, grad: 0xffb040, mat: "glow", boost: 1.15, seg: 10 });
  }
  for (let i = 0; i < 16; i += 1) p.sphere(0.09 + p.rand() * 0.05, { at: [(p.rand() - 0.5) * (w - 0.4), 0.94, 0.32], color: 0xff4a14, mat: "glow", boost: 1.1, seg: 7 });
  for (let i = 0; i < 22; i += 1) p.box(0.02, 0.02, 0.36, { at: [(i - 10.5) * (w - 0.3) / 21, 1.36, 0.36], color: 0x1c1a1e, mat: "metal", bevel: 0 });
  for (const x of [-1.2, -0.4, 0.4, 1.2]) p.sphere(0.17, { at: [x, 1.42, 0.36], scale: [1.25, 0.38, 0.85], color: 0x5a2414, mat: "gloss", seg: 14 });
  p.halo({ at: [0, 1.3, 0.6], color: 0xff7a2a, size: 3, alpha: 0.2 });
  p.light({ at: [-0.9, 1.5, 1], color: 0xff7a34, intensity: 5, distance: 5, halo: 0 });
  p.light({ at: [0.9, 1.5, 1], color: 0xff9a44, intensity: 5, distance: 5, halo: 0 });
}, {});

/** A strung papel picado banner, `w` wide. */
defineProp("papelPicado", (p, { w = 8 }) => {
  p.shadow = false;
  const n = Math.round(w / 0.5); const y = (u) => -0.5 * (1 - (2 * u - 1) ** 2);
  p.tube(Array.from({ length: 9 }, (_, i) => [(i / 8 - 0.5) * w, y(i / 8), 0]), 0.008, { color: 0x3a1a10 });
  for (let i = 0; i < n; i += 1) {
    const u = (i + 0.5) / n;
    p.extrude([[-0.2, 0], [0.2, 0], [0.2, -0.3], [0.1, -0.24], [0, -0.32], [-0.1, -0.24], [-0.2, -0.3]], 0.006, { at: [(u - 0.5) * w, y(u), 0], color: [0xf7669a, 0xffd34f, 0x34c3bf, 0xff7a3d][i % 4], mat: "fabric", bevel: 0 });
    for (const k of [-0.1, 0, 0.1]) p.disc(0.025, { at: [(u - 0.5) * w + k, y(u) - 0.12, 0.006], color: 0x7c2f20 });
  }
}, {});

/** The three ring-toss pegs standing in the shallows. `at` pegs are named so their tips can be found. */
defineProp("ringPeg", (p, { kind = "tube" }) => {
  const tip = () => { p.sphere(0.075, { at: [0, PEG_TOP[kind], 0], color: PAL.goldLight, mat: "metal", seg: 16 }); };
  if (kind === "tube") {
    p.torus(0.52, 0.2, { at: [0, 0.12, 0], rot: [HALF, 0, 0], color: 0xff7a5c, mat: "gloss", seg: 30, tubeSeg: 14 });
    for (let i = 0; i < 6; i += 1) p.torus(0.52, 0.204, { at: [0, 0.12, 0], rot: [HALF, 0, i * TAU / 6], arc: 0.42, color: 0xfff8ea, mat: "gloss", seg: 6, tubeSeg: 14 });
    p.cyl(0.34, 0.34, 0.05, { at: [0, 0.1, 0], color: 0xfff0cd, mat: "satin", seg: 22 });
    p.cyl(0.045, 0.055, PEG_TOP.tube, { at: [0, PEG_TOP.tube / 2, 0], color: 0xfff0cd, mat: "gloss", seg: 12 });
  }
  if (kind === "tower") {
    p.mirror((s) => { for (const z of [-0.3, 0.3]) p.tube([[s * 0.5, -0.4, z * 1.4], [s * 0.34, 1.1, z]], 0.05, { color: 0xa87440, mat: "satin", steps: 3 }); });
    for (const y of [0.2, 0.65]) p.box(0.95 - y * 0.2, 0.05, 0.05, { at: [0, y, 0.38], color: 0xa87440, mat: "satin", bevel: 0.01 });
    p.box(0.95, 0.09, 0.85, { at: [0, 1.12, 0], color: 0xfff0cd, mat: "satin", bevel: 0.03 });
    p.box(0.86, 0.4, 0.76, { at: [0, 1.35, 0], color: 0xd2342c, mat: "satin", bevel: 0.04 });
    p.box(0.24, 0.06, 0.02, { at: [0, 1.35, 0.39], color: 0xffffff }); p.box(0.06, 0.24, 0.02, { at: [0, 1.35, 0.39], color: 0xffffff });
    p.box(0.98, 0.07, 0.88, { at: [0, 1.58, 0], color: 0xfff0cd, mat: "satin", bevel: 0.03 });
    p.cyl(0.045, 0.055, PEG_TOP.tower - 1.6, { at: [0, (PEG_TOP.tower + 1.6) / 2, 0], color: 0xfff0cd, mat: "gloss", seg: 12 });
  }
  if (kind === "cabana") {
    p.cyl(0.055, 0.075, PEG_TOP.cabana + 0.4, { at: [0, (PEG_TOP.cabana - 0.4) / 2, 0], color: 0x9a6a3a, mat: "satin", seg: 12 });
    for (let i = 0; i < 6; i += 1) p.torus(0.066, 0.018, { at: [0, 0.2 + i * 0.22, 0], rot: [HALF + 0.35, 0, 0], color: 0xfff0cd, mat: "fabric", seg: 16 });
    p.tube([[0.05, 1.42, 0], [0.5, 1.3, 0.05], [0.95, 1.42, 0]], 0.02, { color: 0xfff0cd });
    p.extrude([[0.06, 1.4], [0.5, 1.28], [0.95, 1.4], [0.95, 0.75], [0.72, 0.68], [0.5, 0.76], [0.28, 0.68], [0.06, 0.76]], 0.02, { color: 0x2fb6b4, mat: "fabric", bevel: 0.004 });
    p.cyl(0.04, 0.05, 1.9, { at: [0.96, 0.55, 0], color: 0x9a6a3a, mat: "satin", seg: 10 });
  }
  tip();
}, {});
const PEG_TOP = { tube: 0.72, tower: 2.02, cabana: 1.78 };

/** Shaded lamps hung over a counter. */
defineProp("barPendants", (p, { n = 2, gap = 2.06, c = 0xffd6a0, shade = 0x1c1420, y = 2.16 }) => {
  for (let i = 0; i < n; i += 1) {
    const x = (i - (n - 1) / 2) * gap;
    p.post(0.008, 1.6, { at: [x, y + 0.2, 0], color: 0x15101a });
    p.lathe([[0.17, 0.01], [0.2, 0], [0.19, 0.04], [0.08, 0.2], [0.05, 0.24], [0.001, 0.25]], { at: [x, y, 0], color: shade, mat: "lacquer", seg: 24 });
    p.torus(0.205, 0.012, { at: [x, y, 0], rot: [HALF, 0, 0], color: PAL.gold, mat: "metal", seg: 26 });
    p.sphere(0.06, { at: [x, y + 0.02, 0], color: c, mat: "glow", boost: 1.3, seg: 12 });
    p.halo({ at: [x, y - 0.02, 0], color: c, size: 0.7, alpha: 0.2 });
    p.light({ at: [x * 0.8, y - 0.1, 0.35], color: c, intensity: 2.6, distance: 3.6, halo: 0 });
  }
}, {});

/** A waist-high run of bottles, for bars with something better behind them than a wall. */
defineProp("lowBackbar", (p, { w = 9, c = 0x2a1a14, glow = 0xffb45a }) => {
  p.block(w, 1, 0.5, { at: [0, 0, 0], color: c, mat: "gloss", bevel: 0.03 });
  p.box(w + 0.06, 0.05, 0.56, { at: [0, 1.02, 0], color: 0x15101a, mat: "lacquer", bevel: 0.02 });
  p.box(w - 0.1, 0.02, 0.02, { at: [0, 0.98, 0.29], color: glow, mat: "glow", boost: 1.7, bevel: 0 });
  p.box(w - 0.4, 0.16, 0.18, { at: [0, 1.12, -0.12], color: c, mat: "gloss", bevel: 0.02 });
  p.box(w - 0.44, 0.012, 0.012, { at: [0, 1.2, -0.02], color: glow, mat: "glow", boost: 1.5, bevel: 0 });
  const tones = [0xd8792a, 0x3f8a58, 0xe0cfa8, 0x8a2a3a, 0x3a6fb0, 0xe8b84a, 0x6a3a1a, 0x9a4aa0];
  for (const [z, y, gap] of [[-0.12, 1.2, 0.15], [0.12, 1.045, 0.17]]) for (let x = -w / 2 + 0.3; x < w / 2 - 0.3; x += gap) {
    const h = 0.17 + p.rand() * 0.14; const tone = tones[Math.floor(p.rand() * tones.length)];
    p.cyl(0.037, 0.041, h, { at: [x, y + h / 2, z], color: tone, mat: "gloss", seg: 12 }); p.cyl(0.013, 0.025, 0.11, { at: [x, y + h + 0.05, z], color: tone, mat: "gloss", seg: 8 });
    p.cyl(0.0385, 0.0405, h * 0.32, { at: [x, y + h * 0.42, z], color: 0xf4ead4, mat: "matte", seg: 12 });
  }
  p.light({ at: [0, 1.7, 0.7], color: glow, intensity: 4, distance: 5, halo: 0 });
}, {});

/** Churning slush machines, the pride of the frozen bar. */
defineProp("slushWall", (p) => {
  [0xff5a78, 0x5ad0ff, 0xb8f04a, 0xffb02a].forEach((tone, i) => p.group({ at: [(i - 1.5) * 0.62, 1.02, 0] }, () => {
    p.box(0.52, 0.34, 0.42, { at: [0, 0.17, 0], color: 0xf4f8fa, mat: "gloss", bevel: 0.05 });
    p.cyl(0.21, 0.21, 0.4, { at: [0, 0.56, 0.02], rot: [HALF, 0, 0], color: tone, grad: 0xffffff, mat: "glow", boost: 0.75, seg: 24 });
    p.torus(0.21, 0.025, { at: [0, 0.56, 0.22], color: 0xe8f0f4, mat: "metal", seg: 28 }); p.torus(0.1, 0.02, { at: [0, 0.56, 0.23], arc: 4.4, color: 0xffffff, mat: "gloss", seg: 20 });
    p.box(0.06, 0.12, 0.08, { at: [0, 0.2, 0.24], color: 0x22303c, mat: "gloss", bevel: 0.02 });
  }));
}, {});

/** Thatch hanging into the top of the picture. */
defineProp("thatchFringe", (p, { w = 9 }) => {
  p.box(w, 0.12, 0.5, { at: [0, 0.18, 0], color: 0x8a5a30, mat: "matte", bevel: 0.02 });
  for (let i = 0; i < w * 16; i += 1) p.box(0.055, 0.42 + p.rand() * 0.2, 0.02, { at: [-w / 2 + i / 16, 0, 0.2 + p.rand() * 0.08], rot: [0.12, 0, (p.rand() - 0.5) * 0.35], color: [0xc99a56, 0xb0803e, 0xdcb068][i % 3], mat: "matte", bevel: 0 });
}, {});

/** An upright bass on its spike, leaning back a little. */
defineProp("uprightBass", (p) => {
  p.group({ rot: [-0.12, 0, 0.08] }, () => {
    p.extrude([[-0.2, 0.14], [0.2, 0.14], [0.27, 0.3], [0.24, 0.46], [0.16, 0.56], [0.19, 0.7], [0.17, 0.84], [0.05, 0.92], [-0.05, 0.92], [-0.17, 0.84], [-0.19, 0.7], [-0.16, 0.56], [-0.24, 0.46], [-0.27, 0.3]], 0.16, { color: 0xa8541f, mat: "gloss", bevel: 0.03 });
    p.box(0.05, 0.62, 0.05, { at: [0, 1.14, 0.06], color: 0x2a1410, mat: "satin", bevel: 0.01 }); p.sphere(0.05, { at: [0, 1.48, 0.05], color: 0x4a2412, mat: "gloss", seg: 10 });
    p.box(0.12, 0.05, 0.05, { at: [0, 0.44, 0.13], color: 0xe8c890, bevel: 0.01 }); p.post(0.01, 0.16, { at: [0, 0, 0], color: 0xc4ccd6, mat: "metal" });
    for (const x of [-0.015, -0.005, 0.005, 0.015]) p.box(0.003, 1.1, 0.003, { at: [x, 0.9, 0.145], color: 0xf6e6c0, bevel: 0 });
    p.mirror((s) => p.box(0.012, 0.13, 0.004, { at: [s * 0.11, 0.44, 0.113], rot: [0, 0, s * 0.14], color: 0x2a120a, bevel: 0 }));
  });
}, {});

/** Cards arching from hand to hand over a dove that was not there a moment ago. */
defineProp("magicTrick", (p) => {
  for (let i = 0; i < 9; i += 1) {
    const a = Math.PI * (0.12 + (i / 8) * 0.76);
    p.group({ at: [Math.cos(a) * 0.62, 1.5 + Math.sin(a) * 0.52, 0.1], rot: [0.1, 0, a - HALF] }, () => { p.box(0.12, 0.17, 0.006, { color: 0xfffaf0, bevel: 0.002 }); p.box(0.045, 0.045, 0.008, { rot: [0, 0, Math.PI / 4], color: i % 2 ? 0x17101c : 0xc8102e, bevel: 0 }); });
  }
  p.halo({ at: [0, 2.05, 0], color: 0xffd98a, size: 1.6, alpha: 0.16 });
  p.group({ at: [1.05, 1.62, 0.1], rot: [0, -0.7, 0] }, () => {
    const white = { color: 0xfdfaf4, mat: "satin" };
    p.sphere(0.12, { scale: [1.5, 0.95, 0.9], ...white, seg: 16 }); p.sphere(0.07, { at: [-0.18, 0.08, 0], ...white, seg: 14 }); p.cone(0.016, 0.05, { at: [-0.26, 0.075, 0], rot: [0, 0, HALF], color: 0xff9a2e, seg: 8 });
    p.sphere(0.01, { at: [-0.215, 0.1, 0.055], color: 0x17101c, seg: 6 }); p.mirror((s) => p.sphere(0.2, { at: [0.02, 0.17, s * 0.1], rot: [s * -0.5, 0, 0.35], scale: [0.55, 1, 0.12], ...white, seg: 14 }));
    p.sphere(0.12, { at: [0.24, 0, 0], scale: [1.1, 0.22, 0.7], ...white, seg: 12 });
  });
}, {});

/** A card table lit from above for the small games. */
defineProp("ledgerDesk", (p) => {
  p.box(3.4, 0.08, 1.7, { at: [0, 0.76, 0], color: 0x4a2414, mat: "gloss", bevel: 0.03 });
  p.box(3.44, 0.03, 1.74, { at: [0, 0.71, 0], color: PAL.gold, mat: "metal", bevel: 0.01 });
  p.group({ at: [0, 0.81, 0.18], rot: [0.04, 0.1, 0] }, () => {
    p.box(1.3, 0.03, 0.86, { at: [0, 0, 0], color: 0x7a1c46, mat: "satin", bevel: 0.01 });
    p.mirror((s) => {
      p.box(0.6, 0.05, 0.78, { at: [s * 0.31, 0.035, 0], rot: [0, 0, s * 0.05], color: 0xfff4dc, mat: "matte", bevel: 0.015 });
      for (let i = 0; i < 9; i += 1) p.box(0.46 - (i % 3) * 0.07, 0.003, 0.012, { at: [s * 0.31 - (i % 3) * 0.02, 0.066, -0.29 + i * 0.07], rot: [0, 0, s * 0.05], color: i === 3 && s > 0 ? 0xc8102e : 0x8a7458, bevel: 0 });
    });
    p.box(0.03, 0.02, 0.98, { at: [0.02, 0.07, 0.04], color: 0xc8102e, mat: "satin", bevel: 0 });
  });
  p.tube([[0.62, 0.82, 0.55], [0.95, 0.9, 0.2]], 0.016, { color: 0x17101c, mat: "lacquer" }); p.cone(0.014, 0.05, { at: [0.6, 0.815, 0.575], rot: [1.4, 0, 0.9], color: PAL.gold, mat: "metal", seg: 8 });
  p.cyl(0.14, 0.17, 0.04, { at: [-1.15, 0.82, -0.3], color: PAL.gold, mat: "metal", seg: 20 }); p.post(0.018, 0.42, { at: [-1.15, 0.84, -0.3], color: PAL.gold, mat: "metal" });
  p.capsule(0.11, 0.36, { at: [-1.08, 1.28, -0.24], rot: [0, 0, HALF], scale: [1, 1, 0.8], color: 0x1f7a52, grad: 0x5affb0, mat: "glow", boost: 0.8, seg: 14 });
  p.halo({ at: [-1.08, 1.16, -0.1], color: 0xffd08a, size: 0.8, alpha: 0.2 }); p.light({ at: [-0.8, 1.35, 0.1], color: 0xffcf8a, intensity: 1.4, distance: 3.4, halo: 0 });
}, {});

/* ── Rooms ───────────────────────────────────────────────────────────── */

const person = (cast, extra = {}) => ({ look: { ...CAST[cast], ...(extra.look ?? {}) }, x: 15, z: 5.42, facing: 0, pose: "idle", ...extra, ...(extra.look ? { look: { ...CAST[cast], ...extra.look } } : {}) });
const guest = (seed, theme, x, z, extra = {}) => ({ look: { ...randomGuest(seed, theme), ...(extra.wear ?? {}) }, x, z, facing: 0, pose: "idle", ...extra });

/** You are on a stool; the bartender works on a raised duckboard across the counter. */
const STOOL = { eye: [15.3, 1.62, 9.55], at: [15.05, 1.5, 4.6], fov: 32 };
const INDOOR_FLOOR = [{ tile: "CARPET", x: 5, y: 4, w: 20, h: 12 }];
const BAR_THEME = { base: "club", wallHeight: 3.7, sconce: null, fog: { color: 0x0a0514, near: 30, far: 60 }, key: { color: 0xffe0d0, intensity: 1.1, dir: [-0.35, 0.8, 0.9] } };
const COUNTER_Z = 6.6;

/** Lit bottle wall, counter, lamps, neon name, and somebody pouring. */
function bar({ theme, back, counter, sign, keeper, lamps, props = [], people = [], ...rest }) {
  return {
    floor: INDOOR_FLOOR, theme: { ...BAR_THEME, ...theme }, camera: STOOL,
    props: [
      ...(back === null ? [] : [{ p: "nicheBackbar", v: { w: 9, n: 3, plate: true, light: 2.4, ...back }, at: [15, 4.02] }]),
      { p: "rollBar", v: { w: 11, taps: false, ...counter }, at: [15, COUNTER_Z] },
      ...(lamps === null ? [] : [{ p: "barPendants", v: lamps, at: [15, 6.5] }]), ...props,
    ],
    signs: sign ? [{ at: [15, 2.36, 4.42], h: 0.62, style: "neon", boost: 0.95, ...sign }] : [],
    people: [person(keeper.cast, { x: 14.42, y: 0.27, z: 5.9, facing: 0.2, ...keeper }), ...people], ...rest,
  };
}

const WAISTCOAT = { outfit: "dealer" };
const SUNSET = { base: "pool", sky: { top: 0x2a3f9a, mid: 0xff9a7a, low: 0xffb87a, stars: 0.15 }, key: { color: 0xffc890, intensity: 2.3, dir: [-0.6, 0.75, 0.55] } };

/** A table by itself in front of a room, with the waiter standing across it. */
function table({ theme, props, waiter, cloth, band, wood, floor = INDOOR_FLOOR, people = [], signs = [], ...rest }) {
  return {
    floor, theme: { sconce: null, ...theme }, camera: { eye: [15, 1.55, 11.1], at: [15, 0.78, 7], fov: 38 },
    props: [{ p: "chairSideTable", v: { cloth, band, wood }, at: [15, 9.2] }, ...props],
    people: [person(waiter.cast, { x: 14.1, z: 8.05, facing: 0.2, ...waiter }), ...people], signs, ...rest,
  };
}

const CLUB = { room: "gentlemans_club", crowd: false, camera: { eye: [15, 1.9, 12.2], at: [15, 1.72, 5.2], fov: 32 }, without: ["micStand", "ledgerRunway"] };
const onStage = (cast, x, z, extra = {}) => person(cast, { x, z, y: 0.5, ...extra });

export const SETS = {
  "bar-eyecandy": bar({
    theme: { cove: 0xff4fa8 }, back: { c: 0x2a1048, glow: 0xff5aa8, glow2: 0x5a1a8a, neon: 0x34e0d8, neon2: 0xff4f9a },
    counter: { c: 0xb5306f, c2: 0x7a2a9a, glow: 0x34e0d8 }, sign: { text: "Eyecandy", color: 0xff5aa8 }, lamps: { c: 0xffc0dc },
    keeper: { cast: "mead_maya", look: { ...WAISTCOAT, color: 0x6a1f7a, accent: 0x34c3bf } },
    props: [{ p: "poolSpeakers", v: { c: 0xff4fa8, tall: true }, at: [9.9, 5] }, { p: "poolSpeakers", v: { c: 0x34e0d8, tall: true }, at: [20.1, 5] }],
  }),
  "bar-big_chill": bar({
    theme: { cove: 0x7de8f0, key: { color: 0xe8f6ff, intensity: 1.3 }, ambient: { sky: 0xc0f0ff, ground: 0x205a70, intensity: 1 } }, back: { c: 0x1a5a72, glow: 0x9af0f0, glow2: 0x1a7a9a, neon: 0xffd34f, neon2: 0xeafcff },
    counter: { c: 0xf0f8fa, c2: 0x5ac8d8, glow: 0x7af0ff, top: 0x2a5a6a }, sign: { text: "Big Chill", color: 0x5ae0ff }, lamps: { c: 0xf0faff, shade: 0xf4f8fa },
    keeper: { cast: "strip_vendor_viv" }, props: [{ p: "slushWall", at: [17.2, 4.62] }],
  }),
  "bar-rhythm_riiffs": bar({
    theme: { base: "wood", wallHeight: 3.7, cove: 0xffa040, sconce: null }, back: { c: 0x3a1a10, glow: 0xffb04a, glow2: 0x8a2a1a, neon: 0xffa24a, neon2: 0x5ad0ff },
    counter: { c: 0x7a3a1a, c2: 0x9a5024, trim: PAL.gold, glow: 0xffa24a }, sign: { text: "Rhythm & Riffs", color: 0xff9a3a, h: 0.54 },
    keeper: { cast: "busker_bo", pose: "serve", look: { outfit: "dealer", color: 0x7a3a1a, accent: 0xff7a3c } },
    props: [{ p: "guitarRack", at: [19.6, 4.9], r: -14 }, { p: "guitarRack", v: { set: 1 }, at: [10.4, 4.9], r: 14 }, { p: "heldGuitar", at: [18.3, 4.5], y: 1.6 }],
  }),
  "bar-betty_bar": bar({
    theme: { base: "wood", wallHeight: 3.7, cove: 0xff4f9a, sconce: null }, back: {}, counter: { cake: true }, sign: { text: "Betty\u2019s", color: 0xff3a86, h: 0.8 },
    keeper: { cast: "barkeep_betty" }, lamps: { shade: 0x8a1c38 },
    props: [{ p: "jukebox", at: [9.8, 4.9], s: 1.25, r: 12 }, { p: "neonSign", v: { shape: "flamingo" }, at: [20.3, 4.2], y: 2 }],
  }),
  "bar-skyfall_lounge": bar({
    floor: [{ tile: "CARPET", x: 4, y: 4, w: 22, h: 12 }, { tile: "GLASS", x: 4, y: 1, w: 22, h: 3 }],
    theme: { base: "casino", wall: "hotel", wallHeight: 4.2, cove: 0xffa860, sconce: null, key: { color: 0xcdd4ff, intensity: 1.2, dir: [-0.35, 0.8, 0.9] }, ambient: { sky: 0xaab8ff, ground: 0x4a2c30, intensity: 0.95 }, sky: { top: 0x070714, mid: 0x070714, low: 0x070714 } },
    back: null, counter: { c: 0x33305e, c2: 0x24224a, trim: PAL.gold, glow: 0xffb45a }, sign: { text: "Skyfall", color: 0xff9a2a, at: [15, 2.32, 5.3], h: 0.5 }, lamps: { c: 0xffd6a0 },
    keeper: { cast: "delano_dana", look: { outfit: "tux", color: 0x23203e, accent: 0xffd98a } },
    props: [{ p: "skylineWindow", at: [16.4, 4.1] }, { p: "lowBackbar", v: { w: 8 }, at: [15, 4.9] }],
  }),
  "bar-velvet_ledger": bar({
    theme: { cove: 0xff5aa8, trim: 0xc89048 }, back: { c: 0x3a1030, glow: 0xffb45a, glow2: 0x8a2050, neon: 0xffc24a, neon2: 0xff5aa8 },
    counter: { c: 0x8a1c48, c2: 0xb02a5a, trim: PAL.gold, glow: 0xffb45a }, sign: { text: "The Ledger", color: 0xff5fa0 }, lamps: { shade: 0x5a0f2c },
    keeper: { cast: "club_bottle_blair", look: WAISTCOAT },
    props: [{ p: "hotelDrapes", v: { w: 1.5, c: 0x8a1238, tie: true }, at: [10.2, 4.3] }, { p: "hotelDrapes", v: { w: 1.5, c: 0x8a1238, tie: true }, at: [19.8, 4.3] }],
  }),
  "bar-pool_beach_club": bar({
    floor: [{ tile: "PATH", x: 1, y: 3, w: 28, h: 25 }, { tile: "WATER", x: 2, y: -4, w: 26, h: 7 }, { tile: "SAND", x: 1, y: 3, w: 28, h: 1 }],
    theme: { ...SUNSET, base: "pool", floors: { PATH: "deckWood" }, water: { shallow: 0x3fe0d4, deep: 0x0a6a9a, glow: 0.6, coping: null } },
    back: null, lamps: null, counter: { c: 0x1f8a90, c2: 0xf0e0c0, trim: PAL.gold, top: 0x6a4024, glow: 0xffb45a }, sign: null,
    keeper: { cast: "cocktail_cora", look: { outfit: "aloha", color: 0x1f8a90 } },
    props: [
      { p: "lowBackbar", v: { w: 5.4, c: 0x7a4a26 }, at: [15, 4.9] }, { p: "thatchFringe", v: { w: 9 }, at: [15, 6.2], y: 2.62 }, { p: "resortFacade", at: [24, -34], y: -0.5 },
      { p: "palm", v: { h: 4 }, at: [10.6, 3.4] }, { p: "palm", v: { h: 4.4 }, at: [19.6, 3.2], r: 120 }, { p: "palm", v: { h: 4.6 }, at: [21.8, 2.4], r: 60 }, { p: "stripParasol", at: [8.6, 2.8] }, { p: "poolFloat", v: { kind: "flamingo" }, at: [17.2, 1.4] },
    ],
  }),
  "bar-foundation_room": bar({
    theme: { base: "wood", wallHeight: 3.9, cove: 0xffa850, sconce: null, key: { color: 0xffd8a8, intensity: 0.9 } }, back: { c: 0x24100c, glow: 0xffb04a, glow2: 0x6a2410, neon: 0xffc24a, neon2: 0xe2902a },
    counter: { c: 0x3a1610, c2: 0x5a2418, trim: PAL.gold, glow: 0xffa040 }, sign: { text: "Foundation Room", color: 0xffb24a, h: 0.5 }, lamps: { c: 0xffc27a, shade: 0x3a1a10 },
    keeper: { cast: "host_alexandra", look: { outfit: "suit", color: 0x4a1860, accent: PAL.gold } },
    props: [{ p: "hotelCandles", at: [10.3, 5] }, { p: "hotelCandles", at: [19.7, 5] }],
  }),

  "dining-aureole": table({
    theme: { base: "hotel", wallHeight: 4, cove: 0xffcf8a }, cloth: 0xf6efe6, band: 0x7a1c46, waiter: { cast: "herald_henry", look: { hat: null, outfit: "tux", color: 0x1a1a2a } },
    props: [{ p: "hotelWineTower", v: { h: 3.7 }, at: [16.5, 4.9] }, { p: "hotelDiningTable", v: { c: 0x6b1d34 }, at: [11.2, 5.8] }, { p: "hotelDiningTable", v: { c: 0x6b1d34 }, at: [19.6, 6] }, { p: "hotelDrapes", v: { w: 2.4, c: 0x6b1d34 }, at: [9.4, 4.2] }, { p: "hotelDrapes", v: { w: 2.4, c: 0x6b1d34 }, at: [20.8, 4.2] }],
    people: [guest("a1", "formal", 10.4, 5.8, { facing: HALF, pose: "sit" }), guest("a4", "formal", 20.4, 6, { facing: -HALF, pose: "sit" })],
  }),
  "dining-border_grill": table({
    floor: [{ tile: "PATH", x: 1, y: 5, w: 28, h: 20 }, { tile: "WATER", x: 2, y: 0, w: 26, h: 5 }],
    theme: { ...SUNSET, floors: { PATH: "deckWood" }, water: { shallow: 0x3fe0d4, deep: 0x0a6a9a, glow: 0.6, coping: 0xf0d8a8 } }, cloth: 0xf6e2b8, band: 0x1f8f8a, waiter: { cast: "cab_line_carl", look: { hat: null, outfit: "aloha", color: 0xd2652f, hairstyle: "short" } },
    props: [{ p: "papelPicado", v: { w: 9 }, at: [15, 7], y: 2.72 }, { p: "papelPicado", v: { w: 10 }, at: [15.6, 5.6], y: 2.9 }, { p: "resortFacade", at: [24, -34], y: -0.5 }, { p: "palm", v: { h: 4 }, at: [10.8, 4.6] }, { p: "palm", v: { h: 4.3 }, at: [19.4, 4.4], r: 100 }, { p: "tropicBed", v: { w: 5, d: 1 }, at: [18.8, 5.2] }, { p: "tropicBed", v: { w: 4, d: 1, n: 2 }, at: [11, 5.2] }, { p: "poolFloat", v: { kind: "ring" }, at: [16, 2.6] }, { p: "poolFloat", v: { kind: "flamingo" }, at: [13, 1.6] }, { p: "tikiTorch", at: [12.6, 5.6] }, { p: "tikiTorch", at: [17.6, 5.6] }],
  }),
  "dining-stripsteak": table({
    theme: { base: "wood", wallHeight: 3.8, cove: 0xff9a4a, key: { color: 0xffc890, intensity: 0.9 } }, cloth: 0x4a2414, band: 0x2a1410, wood: true, waiter: { cast: "valet_vic", look: { hat: null, outfit: "chef", accent: 0xb3263e } },
    props: [{ p: "grillHearth", at: [15.6, 4.6] }, { p: "hotelAgeingCabinet", at: [11, 4.6] }, { p: "hotelAgeingCabinet", at: [20.2, 4.6] }, { p: "barPendants", v: { n: 2, gap: 5.2, c: 0xffb46a, shade: 0x7a3a1a, y: 2.4 }, at: [15, 6.4] }],
  }),

  "pool-wave": { room: "mandalay_beach", camera: { eye: [15, 2, 15.6], at: [15, 1.55, 5], fov: 42 }, clear: 7, without: ["surf", "resortFacade"], props: [{ p: "resortFacade", at: [15, -22], y: -0.5 }], drop: (item) => item.p === "poolFloat" && item.at[1] > 9 },
  "pool-ring": {
    floor: [{ tile: "PATH", x: 1, y: 12, w: 28, h: 16 }, { tile: "WATER", x: 1, y: 0, w: 28, h: 12 }],
    theme: { base: "night", sky: { top: 0x2b1c6a, mid: 0xc04a7e, low: 0xff9560, stars: 0.5 }, fog: { color: 0xa04a68, near: 40, far: 160 }, key: { color: 0xffb890, intensity: 1.9, dir: [0.5, 0.7, 0.7] }, ambient: { sky: 0xa8a0ff, ground: 0x8a4a58, intensity: 1.2 }, floors: { PATH: "deckWood" }, water: { shallow: 0x4ad8dc, deep: 0x2a4ab0, glow: 0.7, coping: null } },
    camera: { eye: [15, 1.75, 13.6], at: [15, 0.95, 6], fov: 38 },
    props: [{ p: "ringPeg", v: { kind: "tube" }, at: [13.6, 8.6] }, { p: "ringPeg", v: { kind: "tower" }, at: [15, 6.2] }, { p: "ringPeg", v: { kind: "cabana" }, at: [16.5, 7.9] }, { p: "resortFacade", v: { night: true }, at: [22, -30], y: -0.5 },
      { p: "palm", v: { h: 4.4, lit: true }, at: [8.6, 5.4] }, { p: "palm", v: { h: 4.6, lit: true }, at: [21.6, 5], r: 120 }, { p: "poolFloat", v: { kind: "duck", c: 0xffd23a }, at: [11, 5.4] }, { p: "tikiTorch", at: [11.4, 12.3] }, { p: "tikiTorch", at: [18.8, 12.3] }],
    people: [], marks: { tube: [13.6, PEG_TOP.tube, 8.6], tower: [15, PEG_TOP.tower, 6.2], cabana: [16.5, PEG_TOP.cabana, 7.9] },
  },
  "pool-hot_tubs": { room: "cabana_row", camera: { eye: [8.7, 2.1, 12.6], at: [8.5, 0.75, 7.6], fov: 40 }, crowd: false,
    people: [person("hot_tub_hal", { x: 7.7, z: 7.7, y: -0.68, facing: 0.5, pose: "sit" }), guest("tub2", "pool", 9.4, 7.8, { y: -0.68, facing: -0.5, pose: "sit" })] },
  "pool-cabanas": { room: "cabana_row", camera: { eye: [21.6, 1.8, 9.4], at: [21.6, 1.35, 3.4], fov: 40 }, crowd: false, without: ["hotTub"], people: [person("cabana_curtis", { x: 20.2, z: 5.2, facing: 0.3 })] },
  "pool-reef": { room: "reef_tunnel", camera: { eye: [15, 1.75, 13.4], at: [15, 1.15, 5], fov: 40 }, crowd: false, without: ["reefSwimmers", "reefPanel", "sharkJaws", "photoKiosk"] },
  "pool-beach_club": { room: "beach_club", camera: { eye: [21.2, 2.2, 10.4], at: [22.6, 1.35, 3.6], fov: 42 }, clear: 5.6, without: ["festoon"] },
  "pool-beach_rave": { room: "rave_stage", camera: { eye: [15.5, 2.7, 17.4], at: [15.5, 1.9, 4], fov: 40 }, clear: 3, without: ["laserFan"] },

  "club-trio": { ...CLUB, props: [{ p: "babyGrand", at: [13, 5.7], r: 20, y: 0.5 }, { p: "drumKit", v: { c: 0x8a1c48, riser: false, logo: "TLE" }, at: [17, 5.8], y: 0.5, r: -12 }, { p: "uprightBass", at: [15.35, 6.5], y: 0.5 }],
    people: [onStage("sommelier_sy", 13.8, 6.4, { facing: -1.2, pose: "play" }), onStage("salon_pit_boss", 17, 5.1, { pose: "play", y: 0.7 }), onStage("busker_bo", 15.1, 6.15, { pose: "play", look: { outfit: "tux", color: 0x5a0f2c } })] },
  "club-comic": { ...CLUB, props: [{ p: "micStand", v: { h: 1.12 }, at: [15.2, 6.95], y: 0.5 }, { p: "stool", v: { back: false }, at: [16.2, 6.6], y: 0.5 }], people: [onStage("bookie_blake", 15, 6.6, { pose: "wave" })] },
  "club-magician": { ...CLUB, props: [{ p: "magicTrick", at: [15, 6.5], y: 0.5 }, { p: "cocktailTable", v: { drink: false }, at: [16.05, 6.6], y: 0.5 }], people: [onStage("high_limit_host", 15, 6.5, { pose: "cheer", look: { hat: "fedora", hatColor: 0x14121c }, facing: 0 })] },
  "club-singer": { ...CLUB, props: [{ p: "micStand", v: { h: 1.12 }, at: [15.2, 6.95], y: 0.5 }, { p: "babyGrand", at: [13, 5.7], r: 20, y: 0.5 }], people: [onStage("sofia_volume", 15, 6.6, { pose: "wave", look: { outfit: "suit", color: 0xb02040, accent: PAL.gold } }), onStage("sommelier_sy", 13.8, 6.4, { facing: -1.2, pose: "play" })] },
  "club-people": { ...CLUB, camera: { eye: [21.6, 1.8, 17.6], at: [18.6, 1.1, 12], fov: 40 }, crowd: true, clear: 2.4 },
  "club-games": { ...CLUB, camera: { eye: [24.6, 2.1, 14.4], at: [24.6, 0.9, 10], fov: 40 }, people: [person("doorman_dante", { x: 24.6, z: 9.3, pose: "deal", look: { outfit: "dealer", hat: null } })] },
  "club-ledger": { floor: INDOOR_FLOOR, theme: { base: "wood", wallHeight: 3.6, cove: 0xffa050, sconce: 0xffc27a }, camera: { eye: [15, 1.75, 9.6], at: [15, 0.95, 7.6], fov: 40 }, props: [{ p: "ledgerDesk", at: [15, 7.8] }, { p: "nicheBackbar", v: { c: 0x2a120c, glow: 0xb06a2a, glow2: 0x3a140c, neon: 0xc07a2a, neon2: 0x8a4a1a, light: 2 }, at: [15, 4.02] }], people: [] },
};

/* ── The studio ──────────────────────────────────────────────────────── */

function layersFor(rects) {
  const ground = Array.from({ length: 30 }, () => Array(30).fill(TILE.WALL));
  for (const { tile, x, y, w, h } of rects) for (let j = y; j < y + h; j += 1) for (let i = x; i < x + w; i += 1) if (ground[j]?.[i] !== undefined) ground[j][i] = TILE[tile];
  return { ground, collision: ground.map((row) => row.map(() => 0)) };
}

function specFor(set) {
  if (!set.room) return { mapId: "set", layers: layersFor(set.floor), def: { id: "set", label: "", wing: "Casino" }, doors: [], dressing: { theme: set.theme, props: set.props, signs: set.signs } };
  const own = dressingFor(set.room);
  const dressing = { ...own, theme: { ...own.theme, ...(set.theme ?? {}) }, props: [...own.props.filter((item) => !(set.without ?? []).includes(item.p) && !set.drop?.(item)), ...(set.props ?? [])] };
  return { mapId: set.room, layers: buildMapLayersForId(set.room), def: getMapDefinition(set.room), doors: [], dressing };
}

function peopleFor(set) {
  const cast = (set.people ?? []).map((who, i) => ({ id: `cast-${i}`, ...who }));
  if (!set.room || set.crowd === false) return cast;
  const { eye } = set.camera;
  const staff = set.staff === false ? [] : getNpcsForMap(set.room).flatMap((npc) => {
    const { pose = "idle", object = false, ...look } = castForNpc(npc) ?? randomGuest(npc.id);
    return object ? [] : [{ id: npc.id, look, pose, x: npc.x + 0.5, z: npc.y + 0.5, facing: { up: Math.PI, left: -HALF, right: HALF }[npc.direction] ?? 0 }];
  });
  const keep = (a) => Math.hypot(a.x - eye[0], a.z - eye[2]) > (set.clear ?? 1.6);
  return [...staff, ...crowdActors(set.room, dressingFor(set.room)?.crowd, 1), ...cast].filter(keep);
}

/** Photograph one set. @returns {Promise<{ image: string, marks: object }>} */
export async function photograph(parent, id, { type = "image/webp", quality = 0.84, seconds = 0.4 } = {}) {
  await ready();
  const set = SETS[id];
  const view = await View3D.create(parent, { tileSize: 32 });
  view.load(specFor(set));
  if (view.stage.bloom) view.stage.bloom.strength = set.bloom ?? 0.24;
  const people = peopleFor(set);
  const { camera } = view.stage;
  const { eye, at, fov } = set.camera;
  view.onFrame((dt, t) => {
    view.sync(people, dt, t + (set.time ?? 0));
    view.frame({ x: at[0], z: at[2] }, dt, t + (set.time ?? 0));
    SHARED.uCut.value = 0;
    camera.fov = fov; camera.updateProjectionMatrix();
    camera.position.set(...eye); camera.lookAt(...at);
  });
  let now = performance.now();
  for (let i = 0; i < Math.max(8, seconds * 10); i += 1) view.stage.frame((now += 100));
  const image = view.canvas.toDataURL(type, quality);
  const marks = Object.fromEntries(Object.entries(set.marks ?? {}).map(([name, point]) => {
    const v = new Vector3(...point).project(camera);
    return [name, [(v.x + 1) / 2, (1 - v.y) / 2].map((n) => Number(n.toFixed(4)))];
  }));
  view.destroy();
  return { image, marks };
}

let world = null;
const ready = () => (world ??= Promise.all([loadKitFonts(), loadWorld("/rpg/js/data").then(installWorld)]));
