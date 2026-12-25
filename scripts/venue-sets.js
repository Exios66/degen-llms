/**
 * Stage sets for the venue screens: the bars seen from a stool, the dining rooms
 * seen from your chair, the pool deck at eye level, the club's acts and the reef's
 * animals. Built from the same props and people as the 3D walk and photographed
 * by capture-venue-sets.cjs, which serves this file to the page.
 */
import {
  ACESFilmicToneMapping, BufferGeometry, DirectionalLight, Float32BufferAttribute, HemisphereLight, PerspectiveCamera, SRGBColorSpace, Scene, Vector3, WebGLRenderer,
} from "/vendor/three.bundle.js";
import { PAL, SHARED, defineProp, getProp, instanceProp, loadKitFonts } from "/js/gfx/kit.js";
import { CAST, castForNpc } from "/js/gfx/cast.js";
import { randomGuest } from "/js/gfx/looks.js";
import { bottle } from "/js/gfx/props/nightlife.js";
import { sheets } from "/js/gfx/figure-stuff.js";
import { OLD_ROOMS, Person } from "/js/gfx/people.js";
import { buildMapLayersForId, getMapDefinition, getNpcsForMap, installWorld } from "/rpg/js/systems/MapData.js";
import { loadWorld } from "/rpg/js/systems/MapLoader.js";
import { TILE } from "/rpg/js/systems/MapTiles.js";
import { crowdActors } from "/rpg/js/world3d/crowd.js";
import { dressingFor } from "/rpg/js/world3d/dressing.js";
import { View3D } from "/rpg/js/world3d/View3D.js";
import { PHASE_CLOCK, cityPicture } from "/js/gfx/skyline-frames.js";
import { framing } from "/js/ui/city-scene.js";
import { HOTEL_SETS, HOTEL_SPRITES, VISTAS, outside } from "/__hotel-sets.js";

const HALF = Math.PI / 2;
const TAU = Math.PI * 2;

/* ── Props only a close-up needs ─────────────────────────────────────── */

const bothSides = (right) => [...right, ...right.map(([x, y]) => [-x, y]).reverse()];
const FORK = bothSides([[0.011, 0], [0.012, 0.03], [0.006, 0.12], [0.007, 0.19], [0.021, 0.225], [0.023, 0.31], [0.016, 0.31], [0.015, 0.25], [0.01, 0.25], [0.009, 0.31], [0.003, 0.31], [0.002, 0.25]]);
const KNIFE = [[-0.009, 0], [0.009, 0], [0.012, 0.03], [0.008, 0.14], [0.01, 0.15], [0.01, 0.31], [0.002, 0.345], [-0.008, 0.3], [-0.015, 0.22], [-0.012, 0.155], [-0.008, 0.14], [-0.012, 0.03]];

/** A laid table for one, seen from the chair: cloth, cutlery, candle and folded napkin. */
defineProp("chairSideTable", (p, { cloth = 0xf6efe6, band = 0x7a1c46, wood = false }) => {
  p.box(4.6, 0.05, 1.5, { at: [0, 0.76, 0], color: cloth, mat: wood ? "gloss" : "fabric", bevel: 0.02, seg: 3 });
  if (!wood) p.box(4.6, 0.7, 0.03, { at: [0, 0.42, 0.75], color: cloth, mat: "fabric", bevel: 0.01 });
  p.box(4.6, 0.006, 0.16, { at: [0, 0.788, 0.42], color: band, mat: "fabric", bevel: 0 });
  const steel = { color: 0xd8dde4, mat: "metal" };
  const lay = (outline, x, z) => p.extrude(outline, 0.005, { at: [x, 0.794, z], rot: [-HALF, 0, 0], ...steel, bevel: 0.003 });
  for (const [x, k] of [[-0.51, 1], [-0.41, 0.86]]) lay(FORK.map(([a, b]) => [a * k, b * k]), x, 0.31);
  lay(KNIFE, 0.45, 0.31);
  p.cyl(0.05, 0.045, 0.1, { at: [-0.86, 0.84, -0.16], color: 0xffd9a0, grad: 0xffb060, mat: "glow", boost: 0.9, seg: 20 });
  p.sphere(0.018, { at: [-0.86, 0.93, -0.16], scale: [0.8, 1.9, 0.8], color: 0xffd080, mat: "glow", boost: 2.6, seg: 10 });
  p.halo({ at: [-0.86, 0.93, -0.12], color: 0xffa050, size: 0.3, alpha: 0.28 });
  p.light({ at: [-0.8, 1.15, -0.05], color: 0xffb060, intensity: 0.7, distance: 2.4, halo: 0 });
  p.group({ at: [0.86, 0.79, -0.14] }, () => {
    for (let i = -4; i <= 4; i += 1) p.extrude([[-0.014, 0], [0.014, 0], [0.03, 0.17], [0, 0.2], [-0.03, 0.17]], 0.006, { at: [i * 0.006, 0.02, (i % 2) * 0.008], rot: [0, i % 2 ? 0.5 : -0.5, -i * 0.17], color: i % 2 ? 0xfffaf2 : 0xf0e6da, mat: "fabric", bevel: 0.002 });
    p.torus(0.024, 0.009, { at: [0, 0.03, 0], rot: [HALF, 0, 0], color: PAL.gold, mat: "metal", seg: 24 });
  });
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
    bottle(p, x, y, z, h, tone, 12);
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

/** A planted bank with lamps, closing off the far side of the water. */
defineProp("gardenShore", (p) => {
  p.sphere(1, { scale: [26, 1.1, 2.4], to: HALF, color: 0x3a2a2c, grad: 0x7a5a44, mat: "matte", seg: 40 });
  for (let i = 0; i < 90; i += 1) {
    const x = (i - 45) * 0.42; const s = 0.55 + p.rand() * 0.5;
    p.sphere(s, { at: [x, 0.75 + p.rand() * 0.25, 1.1 + p.rand() * 0.5], scale: [1, 0.78, 0.8], color: [0x1f5a3a, 0x2a6e44, 0x1a4c3c][i % 3], grad: 0x4a9a58, mat: "matte", seg: 10 });
    if (i % 5 === 2) { p.sphere(0.11, { at: [x, 0.42, 2.25], color: 0xffd08a, mat: "glow", boost: 1.7, seg: 8 }); p.halo({ at: [x, 0.45, 2.4], color: 0xffb060, size: 1, alpha: 0.3 }); }
  }
}, {});

/** Banknotes turning in the air over the stage. */
defineProp("notesFalling", (p) => {
  p.shadow = false;
  for (let i = 0; i < 46; i += 1) p.group({ at: [(p.rand() - 0.5) * 6.4, 0.3 + p.rand() * 3, (p.rand() - 0.3) * 2.4], rot: [p.rand() * 3, p.rand() * 3, p.rand() * 3] }, () => {
    p.box(0.34, 0.15, 0.006, { color: 0x4f9a62, mat: "satin", bevel: 0 }); p.box(0.3, 0.115, 0.009, { color: 0xbfe0b4, mat: "satin", bevel: 0 }); p.box(0.1, 0.085, 0.012, { color: 0x4f9a62, mat: "satin", bevel: 0 });
  });
}, {});

/** A breaking wave seen head on: hollow face, thrown lip and a crown of foam. */
defineProp("breaker", (p, { w = 9 }) => {
  const profile = [[0, 0.62], [0.1, 0.3], [0.3, 0.14], [0.55, 0.06], [0.78, 0.1], [0.94, 0.26], [1, 0.46], [0.96, 0.62], [0.88, 0.7]];
  const cols = 90; const rows = 28; const position = []; const index = [];
  const rise = (u) => Math.max(0, Math.sin(Math.PI * u)) ** 0.55 * (0.86 + 0.1 * Math.sin(u * 17) + 0.05 * Math.sin(u * 31 + 1));
  const point = (u, v) => {
    const f = v * (profile.length - 1); const i = Math.min(profile.length - 2, Math.floor(f)); const k = f - i; const e = k * k * (3 - 2 * k);
    const h = rise(u);
    return [(u - 0.5) * w, (profile[i][0] + (profile[i + 1][0] - profile[i][0]) * e) * h * 1.5, (profile[i][1] + (profile[i + 1][1] - profile[i][1]) * k) * (0.5 + h) * 1.3];
  };
  for (let c = 0; c <= cols; c += 1) for (let q = 0; q <= rows; q += 1) position.push(...point(c / cols, q / rows));
  for (let c = 0; c < cols; c += 1) for (let q = 0; q < rows; q += 1) { const a = c * (rows + 1) + q; const b = a + rows + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
  const face = new BufferGeometry(); face.setAttribute("position", new Float32BufferAttribute(position, 3)); face.setIndex(index); face.computeVertexNormals();
  p.add(face, { color: 0x0f86a8, grad: 0x7af0e4, mat: "gloss" });
  for (let i = 0; i < 34; i += 1) {
    const u = 0.08 + p.rand() * 0.72; const v = 0.12 + p.rand() * 0.62; const reach = 0.05 + p.rand() * 0.11;
    p.tube(Array.from({ length: 6 }, (_, k) => { const [x, y, z] = point(u + (k / 5) * reach, v + Math.sin(k * 0.8 + i) * 0.025 + k * 0.012); return [x, y, z + 0.012]; }), 0.006 + p.rand() * 0.012, { color: 0xeafffa, mat: "matte", seg: 5 });
  }
  for (let i = 0; i < 230; i += 1) {
    const u = 0.02 + p.rand() * 0.96; const [x, y, z] = point(u, 0.86 + p.rand() * 0.14); const s = (0.05 + p.rand() * 0.11) * (0.5 + rise(u) * 0.7);
    p.sphere(s, { at: [x, y + (p.rand() - 0.35) * 0.14, z + (p.rand() - 0.4) * 0.14], color: 0xffffff, mat: "matte", seg: 18 });
  }
  for (let i = 0; i < 40; i += 1) { const u = 0.08 + p.rand() * 0.84; const [x, y, z] = point(u, 1); p.sphere(0.018 + p.rand() * 0.03, { at: [x, y + 0.1 + p.rand() * 0.4, z + p.rand() * 0.2], color: 0xffffff, mat: "satin", seg: 7 }); }
  for (let i = 0; i < 90; i += 1) { const u = 0.02 + p.rand() * 0.96; const [x, , z] = point(u, 0); p.sphere(0.07 + p.rand() * 0.09, { at: [x, 0.02, z + p.rand() * 0.12], scale: [1.5, 0.55, 1], color: 0xe4fbf8, mat: "satin", seg: 9 }); }
}, {});

/** A striped hoop for the ring toss. */
defineProp("tossRing", (p, { c = 0xffc83a }) => {
  p.torus(0.42, 0.075, { rot: [HALF, 0, 0], color: c, mat: "gloss", seg: 44, tubeSeg: 14 });
  for (let i = 0; i < 6; i += 1) p.torus(0.42, 0.077, { rot: [HALF, 0, i * TAU / 6], arc: 0.4, color: 0xfffaf0, mat: "gloss", seg: 8, tubeSeg: 14 });
}, {});

/** A green sea turtle, nose along +Z, with a plated shell. */
defineProp("seaTurtle", (p) => {
  const skin = { color: 0x7d9a56, grad: 0xa9c47a, mat: "satin" };
  p.sphere(0.5, { scale: [0.88, 0.4, 1.08], color: 0x4a3a1c, grad: 0x9a7a38, mat: "gloss", seg: 30 }); p.sphere(0.49, { at: [0, -0.05, 0], scale: [0.88, 0.24, 1.06], color: 0xf0dfae, mat: "satin", seg: 26 });
  const plate = (x, z, r) => { const y = 0.2 * Math.sqrt(Math.max(0, 1 - (x / 0.44) ** 2 - (z / 0.54) ** 2)); p.sphere(r, { at: [x, y - 0.012, z], scale: [1, 0.3, 1.1], color: 0x6d7a30, grad: 0xb8a04a, mat: "gloss", seg: 6 }); };
  for (const z of [-0.36, -0.13, 0.12, 0.35]) plate(0, z, 0.115);
  p.mirror((s) => {
    for (const [x, z] of [[0.21, -0.27], [0.24, -0.01], [0.21, 0.24]]) plate(s * x, z, 0.115);
    p.extrude(s > 0 ? [[0, 0.1], [0.34, 0.16], [0.72, -0.16], [0.78, -0.34], [0.5, -0.24], [0.2, -0.12], [0, -0.1]] : [[0, 0.1], [0, -0.1], [-0.2, -0.12], [-0.5, -0.24], [-0.78, -0.34], [-0.72, -0.16], [-0.34, 0.16]], 0.05, { at: [s * 0.3, -0.03, 0.34], rot: [HALF, s * 0.2, 0], ...skin, bevel: 0.02 });
    p.sphere(0.2, { at: [s * 0.3, -0.05, -0.5], rot: [0, s * -0.6, 0], scale: [0.65, 0.16, 1.1], ...skin, seg: 14 }); p.sphere(0.034, { at: [s * 0.11, 0.07, 0.75], color: 0x0c0a10, mat: "gloss", seg: 12 });
  });
  p.sphere(0.155, { at: [0, 0.03, 0.68], scale: [0.9, 0.85, 1.25], ...skin, seg: 20 });
}, {});

/** A largetooth sawfish, nose along +Z: a flattened body, wide fins and the long toothed snout. */
defineProp("sawfish", (p) => {
  const c = 0x9a8a70; const body = [[0.001, -1.2], [0.05, -1.1], [0.14, -0.6], [0.24, -0.1], [0.26, 0.2], [0.2, 0.5], [0.08, 0.66], [0.001, 0.68]];
  p.lathe(body, { rot: [HALF, 0, 0], scale: [1.15, 1, 0.75], color: c, mat: "satin", seg: 20 }); p.lathe(body.map(([r, y]) => [r * 0.93, y * 0.97]), { at: [0, -0.035, 0], rot: [HALF, 0, 0], scale: [1.15, 1, 0.75], color: 0xe4dac4, mat: "satin", seg: 18 });
  const fin = (pts, o) => p.extrude(pts, 0.03, { color: 0x857660, mat: "satin", bevel: 0.008, ...o });
  fin([[0.16, 0], [-0.16, 0], [-0.26, 0.3], [-0.14, 0.28]], { at: [0, 0.13, 0], rot: [0, -HALF, 0] }); fin([[0.12, 0], [-0.12, 0], [-0.2, 0.22], [-0.11, 0.21]], { at: [0, 0.07, -0.62], rot: [0, -HALF, 0] });
  fin([[0.08, 0.02], [0.02, -0.03], [-0.16, -0.18], [-0.1, -0.02], [-0.24, 0.34], [-0.12, 0.28]], { at: [0, 0, -1.1], rot: [0, -HALF, 0] });
  p.mirror((s) => { p.extrude(s > 0 ? [[0, 0.3], [0, -0.22], [0.42, -0.2]] : [[0, 0.3], [-0.42, -0.2], [0, -0.22]], 0.03, { at: [s * 0.2, -0.05, 0.3], rot: [HALF, 0, 0], color: 0x857660, mat: "satin", bevel: 0.008 }); p.sphere(0.03, { at: [s * 0.13, 0.1, 0.5], color: 0x0c0a10, mat: "gloss", seg: 10 }); for (let i = 0; i < 11; i += 1) p.cone(0.012, 0.07, { at: [s * 0.095, -0.02, 0.72 + i * 0.065], rot: [0, 0, s * -HALF], color: 0xfff4dc, seg: 5 }); });
  p.box(0.13, 0.035, 0.86, { at: [0, -0.02, 1.05], color: 0xc8b48c, mat: "satin", bevel: 0.015 });
}, {});

/** A Pacific sea nettle: ribbed amber bell over ruffled arms and long threads. */
defineProp("seaNettle", (p) => {
  p.sphere(0.5, { to: HALF, scale: [1, 0.86, 1], color: 0xe0641c, grad: 0xffc06a, mat: "gloss", seg: 30 }); p.sphere(0.47, { to: HALF, scale: [1, 0.5, 1], color: 0x8a2c14, mat: "satin", seg: 24 });
  for (let i = 0; i < 16; i += 1) { const a = i * TAU / 16; p.tube([[0, 0.432, 0], [Math.cos(a) * 0.3, 0.35, Math.sin(a) * 0.3], [Math.cos(a) * 0.5, 0.02, Math.sin(a) * 0.5]], 0.013, { color: 0xa83c14, steps: 10, seg: 5 }); p.sphere(0.07, { at: [Math.cos(a) * 0.47, 0, Math.sin(a) * 0.47], scale: [1, 0.7, 1], color: 0xf28a3a, mat: "gloss", seg: 9 }); }
  for (let i = 0; i < 4; i += 1) { const a = i * HALF + 0.4; for (let k = 0; k < 13; k += 1) p.sphere(0.1 - k * 0.005, { at: [Math.cos(a) * 0.13 + Math.sin(k * 1.1 + i) * 0.07, -0.05 - k * 0.095, Math.sin(a) * 0.13 + Math.cos(k * 1.3 + i) * 0.05], scale: [1, 0.72, 0.8], color: 0xffd9b4, grad: 0xfff2e0, mat: "satin", seg: 8 }); }
  for (let i = 0; i < 12; i += 1) { const a = i * TAU / 12; const x = Math.cos(a) * 0.44; const z = Math.sin(a) * 0.44; p.tube(Array.from({ length: 7 }, (_, k) => [x + Math.sin(k * 1.1 + i) * 0.07 * k * 0.4, -k * 0.27, z]), 0.011, { color: 0xc8501c, steps: 18, seg: 5 }); }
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
      ...(back === null ? [] : [{ p: "nicheBackbar", v: { w: 9, n: 3, plate: true, light: 2.4, seg: 12, ...back }, at: [15, 4.02] }]),
      { p: "rollBar", v: { w: 11, taps: false, ...counter }, at: [15, COUNTER_Z] },
      ...(lamps === null ? [] : [{ p: "barPendants", v: lamps, at: [15, 6.5] }]), ...props,
    ],
    signs: sign ? [{ at: [15, 2.36, 4.42], h: 0.62, style: "neon", boost: 0.95, ...sign }] : [],
    people: [person(keeper.cast, { x: 14.42, y: 0.27, z: 5.9, facing: 0.2, ...keeper }), ...people], ...rest,
  };
}

const WAISTCOAT = { outfit: "dealer" };
const SUNSET = { base: "pool", key: { color: 0xffc890, intensity: 2.3, dir: [-0.6, 0.75, 0.55] } };

/** Skyfall is all window, so it has a picture for each of the resort's hours: dawn, midday, neon dusk and night. */
const SKYFALL_LIGHT = [
  { cove: 0xffc0a0, key: { color: 0xffc4a4, intensity: 1.6 }, ambient: { sky: 0xffd2c8, ground: 0x6a4450, intensity: 1.15 } },
  { cove: 0xffe0b8, key: { color: 0xfff4e2, intensity: 2.1 }, ambient: { sky: 0xe4f0ff, ground: 0x8a7464, intensity: 1.25 } },
  { cove: 0xffa860, key: { color: 0xffb0a0, intensity: 1.4 }, ambient: { sky: 0xb8acb8, ground: 0x54382e, intensity: 1 } },
  { cove: 0xffa860, key: { color: 0xd4dcf4, intensity: 1.2 }, ambient: { sky: 0xa6b2d0, ground: 0x4a3026, intensity: 0.95 } },
];
function skyfall(hour) {
  const { key, ...light } = SKYFALL_LIGHT[hour];
  return bar({
    vista: ["tower", hour],
    floor: [{ tile: "CARPET", x: 4, y: 4, w: 22, h: 12 }, { tile: "GLASS", x: 4, y: 1, w: 22, h: 3 }],
    theme: { base: "casino", wall: "hotel", wallHeight: 4.2, sconce: null, key: { ...key, dir: [-0.35, 0.8, 0.9] }, ...light, sky: { top: 0x070714, mid: 0x070714, low: 0x070714 } },
    back: null, counter: { c: 0x33305e, c2: 0x24224a, trim: PAL.gold, glow: 0xffb45a }, sign: { text: "Skyfall", color: 0xff9a2a, at: [15, 2.32, 5.3], h: 0.5 }, lamps: { c: 0xffd6a0 },
    keeper: { cast: "delano_dana", look: { outfit: "tux", color: 0x23203e, accent: 0xffd98a } },
    props: [{ p: "suiteWindow", v: { w: 9, h: 4.6, n: 4, view: `tower-${hour}`, frame: PAL.goldDeep }, at: [15.6, 4.1] }, { p: "lowBackbar", v: { w: 8 }, at: [15, 4.9] }],
  });
}

/** A table by itself in front of a room, with the waiter standing across it. */
function table({ theme, props, waiter, cloth, band, wood, floor = INDOOR_FLOOR, people = [], signs = [], ...rest }) {
  return {
    floor, theme: { sconce: null, ...theme }, camera: { eye: [15, 1.55, 11.1], at: [15, 0.78, 7], fov: 38 },
    props: [{ p: "chairSideTable", v: { cloth, band, wood }, at: [15, 9.2] }, ...props],
    people: [person(waiter.cast, { x: 14.1, z: 8.05, facing: 0.2, ...waiter }), ...people], signs, ...rest,
  };
}

const CLUB = { room: "gentlemans_club", crowd: false, camera: { eye: [15, 1.9, 12.2], at: [15, 1.72, 5.2], fov: 32 }, without: ["micStand", "giantLedger", "babyGrand", "drumKit", "uprightBass", "heldHorn", "ledgerChandelier"] };
const onStage = (cast, x, z, extra = {}) => person(cast, { x, z, y: 0.5, ...extra });
const PIANIST = guest("pianist", "formal", 13.8, 6.4, { y: 0.5, facing: -1.2, pose: "play", wear: { outfit: "tux", color: 0x14121c, hat: null } });

export const SETS = {
  "bar-eyecandy": bar({
    theme: { cove: 0xff4fa8 }, back: { c: 0x2a1048, glow: 0xff5aa8, glow2: 0x5a1a8a, neon: 0x34e0d8, neon2: 0xff4f9a },
    counter: { c: 0xb5306f, c2: 0x7a2a9a, glow: 0x34e0d8 }, sign: { text: "Eyecandy", color: 0xff5aa8 }, lamps: { c: 0xffc0dc },
    keeper: { cast: "mead_maya", look: { ...WAISTCOAT, color: 0x6a1f7a, accent: 0x34c3bf } },
    props: [{ p: "poolSpeakers", v: { c: 0xff4fa8, tall: true }, at: [9.9, 5] }, { p: "poolSpeakers", v: { c: 0x34e0d8, tall: true }, at: [20.1, 5] }],
  }),
  "bar-big_chill": bar({
    theme: { cove: 0x7de8f0, key: { color: 0xe8f6ff, intensity: 0.9 }, ambient: { sky: 0xa8e4ff, ground: 0x205a70, intensity: 0.6 } }, back: { c: 0x12485e, glow: 0x5ad0e0, glow2: 0x145a78, neon: 0xffd34f, neon2: 0x9aeaff, light: 1.6 },
    counter: { c: 0xd8eef2, c2: 0x3aa8c0, glow: 0x5ad8f0, top: 0x1c4452 }, sign: { text: "Big Chill", color: 0x5ae0ff }, lamps: { c: 0xf0faff, shade: 0xf4f8fa },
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
  ...Object.fromEntries([0, 1, 2, 3].map((hour) => [`bar-skyfall_lounge-${hour}`, skyfall(hour)])),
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
      { p: "lowBackbar", v: { w: 5.4, c: 0x7a4a26 }, at: [15, 4.9] }, { p: "thatchFringe", v: { w: 9 }, at: [15, 6.2], y: 2.62 }, { p: "poolTower", v: { pyramid: false }, at: [27, -34], y: -0.5, s: 0.8 },
      { p: "tropicBed", v: { w: 3.4, d: 1, n: 2 }, at: [12.2, 2.9], y: 0.85 }, { p: "palm", v: { h: 2.7 }, at: [12.6, 1.6], r: 40 }, { p: "palm", v: { h: 2.5 }, at: [17.9, 2.4], r: 120 }, { p: "palm", v: { h: 3 }, at: [19.2, -0.6], r: 60 }, { p: "stripParasol", at: [8.6, 2.8] }, { p: "poolFloat", v: { kind: "flamingo" }, at: [17.2, 1.4] },
    ],
  }),
  "bar-foundation_room": bar({
    theme: { base: "wood", wallHeight: 3.9, cove: 0xffa850, sconce: null, key: { color: 0xffd8a8, intensity: 0.9 } }, back: { c: 0x24100c, glow: 0xffb04a, glow2: 0x6a2410, neon: 0xffc24a, neon2: 0xe2902a },
    counter: { c: 0x3a1610, c2: 0x5a2418, trim: PAL.gold, glow: 0xffa040 }, sign: { text: "Foundation Room", color: 0xffb24a, h: 0.5 }, lamps: { c: 0xffc27a, shade: 0x3a1a10 },
    keeper: { cast: "sommelier_sy" },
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
    props: [{ p: "papelPicado", v: { w: 9 }, at: [15, 7], y: 2.72 }, { p: "papelPicado", v: { w: 10 }, at: [15.6, 5.6], y: 2.9 }, { p: "poolTower", v: { pyramid: false }, at: [20, -34], y: -0.5, s: 0.8 }, { p: "palm", v: { h: 4 }, at: [10.8, 4.6] }, { p: "palm", v: { h: 4.3 }, at: [19.4, 4.4], r: 100 }, { p: "tropicBed", v: { w: 5, d: 1 }, at: [18.8, 5.2] }, { p: "tropicBed", v: { w: 4, d: 1, n: 2 }, at: [11, 5.2] }, { p: "poolFloat", v: { kind: "ring" }, at: [16, 2.6] }, { p: "poolFloat", v: { kind: "flamingo" }, at: [13, 1.6] }, { p: "tikiTorch", at: [12.6, 5.6] }, { p: "tikiTorch", at: [17.6, 5.6] }],
  }),
  "dining-stripsteak": table({
    theme: { base: "wood", wallHeight: 3.8, cove: 0xff9a4a, key: { color: 0xffc890, intensity: 0.9 } }, cloth: 0x4a2414, band: 0x2a1410, wood: true, waiter: { cast: "valet_vic", look: { hat: null, outfit: "chef", accent: 0xb3263e } },
    props: [{ p: "grillHearth", at: [15.6, 4.6] }, { p: "hotelAgeingCabinet", at: [11, 4.6] }, { p: "hotelAgeingCabinet", at: [20.2, 4.6] }, { p: "barPendants", v: { n: 2, gap: 5.2, c: 0xffb46a, shade: 0x7a3a1a, y: 2.4 }, at: [15, 6.4] }],
  }),

  "pool-wave": { room: "mandalay_beach", camera: { eye: [15, 2.5, 15.6], at: [15, 1.05, 5], fov: 42 }, clear: 9.4, without: ["surf", "poolSlide"], drop: (item) => item.p === "poolFloat" && item.at[1] > 9 },
  // The same view with nothing on the water or in the air, once for each hour: "Catch a wave" lays its own moving pool over these.
  ...Object.fromEntries([0, 1, 2, 3].map((phase) => [`pool-wave-${phase}`, { room: "mandalay_beach", phase, camera: { eye: [15, 2.5, 15.6], at: [15, 1.05, 5], fov: 42 }, clear: 9.4, without: ["surf", "poolSlide", "poolFloat", "birdFlock"] }])),
  "pool-ring": {
    floor: [{ tile: "PATH", x: 1, y: 12, w: 28, h: 16 }, { tile: "WATER", x: 1, y: 0, w: 28, h: 12 }],
    theme: { base: "strip", key: { color: 0xffb890, intensity: 1.9, dir: [0.5, 0.7, 0.7] }, ambient: { sky: 0x9aaad0, ground: 0x7a5446, intensity: 1.2 }, floors: { PATH: "deckWood" }, water: { shallow: 0x4ad8dc, deep: 0x2a4ab0, glow: 0.7, coping: null } },
    camera: { eye: [15, 1.75, 13.6], at: [15, 0.95, 6], fov: 38 },
    props: [{ p: "ringPeg", v: { kind: "tube" }, at: [13.6, 8.6] }, { p: "ringPeg", v: { kind: "tower" }, at: [15, 6.2] }, { p: "ringPeg", v: { kind: "cabana" }, at: [16.5, 7.9] }, { p: "poolTower", v: { pyramid: false }, at: [17, -30], y: -0.5, s: 0.8 }, { p: "gardenShore", at: [15, -1.6] },
      { p: "palm", v: { h: 4.4, lit: true }, at: [8.6, 5.4] }, { p: "palm", v: { h: 4.6, lit: true }, at: [21.6, 5], r: 120 }, { p: "poolFloat", v: { kind: "duck", c: 0xffd23a }, at: [11, 5.4] }, { p: "tikiTorch", at: [11.4, 12.3] }, { p: "tikiTorch", at: [18.8, 12.3] }],
    people: [], marks: { tube: [13.6, PEG_TOP.tube, 8.6], tower: [15, PEG_TOP.tower, 6.2], cabana: [16.5, PEG_TOP.cabana, 7.9] },
  },
  "pool-hot_tubs": { room: "cabana_row", camera: { eye: [8.7, 2.1, 12.6], at: [8.5, 0.75, 7.6], fov: 40 }, crowd: false,
    people: [person("hot_tub_hal", { x: 7.7, z: 7.7, y: -0.68, facing: 0.5, pose: "sit" }), guest("tub2", "pool", 9.4, 7.8, { y: -0.68, facing: -0.5, pose: "sit" })] },
  "pool-cabanas": { room: "cabana_row", camera: { eye: [21.6, 1.8, 9.4], at: [21.6, 1.35, 3.4], fov: 40 }, crowd: false, without: ["hotTub"], people: [person("cabana_curtis", { x: 20.7, z: 6.3, facing: 0.3 })] },
  "pool-reef": { room: "reef_tunnel", camera: { eye: [15, 1.75, 13.4], at: [15, 1.15, 5], fov: 40 }, crowd: false, without: ["reefSwimmers", "reefPanel", "sharkJaws", "photoKiosk"] },
  "pool-beach_club": { room: "beach_club", camera: { eye: [21.2, 2.2, 10.4], at: [22.6, 1.35, 3.6], fov: 42 }, clear: 5.6, without: ["festoon"] },
  "pool-beach_rave": { room: "rave_stage", camera: { eye: [15.5, 2.7, 17.4], at: [15.5, 1.9, 4], fov: 40 }, clear: 3, without: ["laserFan"] },

  "club-trio": { ...CLUB, props: [{ p: "babyGrand", at: [13, 5.7], r: 20, y: 0.5 }, { p: "drumKit", v: { c: 0x8a1c48, riser: false, logo: "TLE" }, at: [17, 5.8], y: 0.5, r: -12 }, { p: "uprightBass", at: [15.35, 6.5], y: 0.5 }],
    people: [PIANIST, onStage("salon_pit_boss", 17, 5.1, { pose: "play", y: 0.7 }), guest("bassist", "formal", 15.1, 6.15, { y: 0.5, pose: "play", wear: { outfit: "tux", color: 0x5a0f2c, hat: null } })] },
  "club-comic": { ...CLUB, props: [{ p: "micStand", v: { h: 1.12 }, at: [15.2, 6.95], y: 0.5 }, { p: "stool", v: { back: false }, at: [16.2, 6.6], y: 0.5 }], people: [onStage("bookie_blake", 15, 6.6, { pose: "talk" })] },
  "club-magician": { ...CLUB, props: [{ p: "magicTrick", at: [15, 6.5], y: 0.5 }, { p: "cocktailTable", v: { drink: false }, at: [16.05, 6.6], y: 0.5 }], people: [onStage("high_limit_host", 15, 6.5, { pose: "cheer", look: { hat: "fedora", hatColor: 0x14121c }, facing: 0 })] },
  "club-singer": { ...CLUB, props: [{ p: "micStand", v: { h: 1.12 }, at: [15.2, 6.95], y: 0.5 }, { p: "babyGrand", at: [13, 5.7], r: 20, y: 0.5 }], people: [onStage("sofia_volume", 15, 6.6, { pose: "talk", look: { outfit: "suit", color: 0xb02040, accent: PAL.gold } }), PIANIST] },
  "club-rain": { ...CLUB, props: [{ p: "notesFalling", at: [15, 6.6], y: 0.4 }], people: [guest("rain1", "formal", 13.6, 6.3, { y: 0.5, pose: "cheer" }), guest("rain3", "formal", 16.5, 6.3, { y: 0.5, pose: "cheer" })] },
  "club-tower": { ...CLUB, camera: { eye: [15, 1.75, 9.9], at: [15, 1.28, 5.6], fov: 32 }, props: [{ p: "champagneTower", at: [15.55, 7], y: 0.02, s: 1.12 }], people: [person("club_bottle_blair", { x: 14.35, z: 6.9, facing: 0.35, pose: "serve", look: WAISTCOAT })] },
  "club-people": { ...CLUB, camera: { eye: [21.6, 1.8, 17.6], at: [18.6, 1.1, 12], fov: 40 }, crowd: true, clear: 2.4 },
  "club-games": { ...CLUB, camera: { eye: [24.6, 2.1, 14.4], at: [24.6, 0.9, 10], fov: 40 }, people: [person("doorman_dante", { x: 24.6, z: 9.3, pose: "deal", look: { outfit: "dealer", hat: null } })] },
  "club-ledger": { floor: INDOOR_FLOOR, theme: { base: "wood", wallHeight: 3.6, cove: 0xffa050, sconce: 0xffc27a }, camera: { eye: [15, 1.75, 9.6], at: [15, 0.95, 7.6], fov: 40 }, props: [{ p: "ledgerDesk", at: [15, 7.8] }, { p: "nicheBackbar", v: { c: 0x2a120c, glow: 0xb06a2a, glow2: 0x3a140c, neon: 0xc07a2a, neon2: 0x8a4a1a, light: 2 }, at: [15, 4.02] }], people: [] },
};

// The same places with nobody in them: living-still.js shows this ground where a guest has just moved away.
for (const id of ["pool-beach_rave", "pool-cabanas"]) SETS[`${id}-bare`] = { ...SETS[id], size: [1200, 800], crowd: false, people: [] };

/**
 * Cut-outs that move in front of the stills. Each is lit alone on a clear ground.
 * `fade` softens the lower edge, as a share of the height, where it sits in water.
 */
const sealife = (name, fov = 24) => ({ size: [560, 340], eye: [0, 0.35, 4.4], at: [0, 0, 0], fov, props: [name] });
const SIDE_ON = HALF - 0.2;
const swimmer = (kind, s, c, phase = -SIDE_ON) => ({ p: "reefSwimmers", v: { cast: [{ kind, s, c, at: [0, 0, 0], rx: 1e-4, rz: 1e-4, speed: 1e-3, phase, bob: 0 }] } });
export const SPRITES = {
  breaker: { size: [1500, 460], eye: [0, 1.1, 9], at: [0, 0.78, 0], fov: 18.5, fade: 0.34, light: 2.6, props: [{ p: "breaker" }] },
  rider: { size: [420, 420], eye: [0, 1.5, 4.6], at: [0, 0.46, 0], fov: 20, fade: 0.1, props: [{ p: "poolFloat", v: { kind: "ring", drift: 0, c: 0xffb02e }, s: 1.24 }], person: { look: { ...randomGuest("rider7", "pool"), outfit: "swim", color: 0xff6f5a, skin: 0xe0ac84, hair: 0x4a2a1a, hairstyle: "curly", beard: null, hat: null, glasses: "shades" }, pose: "cheer", y: -0.6 } },
  ring: { size: [260, 130], eye: [0, 1.5, 3.6], at: [0, 0, 0], fov: 14, props: [{ p: "tossRing" }] },
  sand_tiger: sealife(swimmer("shark", 0.86, 0x9a8468), 17.5),
  green_sea_turtle: { ...sealife({ p: "seaTurtle", r: 74 }), eye: [0, 2.3, 3.7] },
  golden_ray: { ...sealife(swimmer("ray", 1.25, 0xd89a30), 21.5), eye: [0, 3.4, 3] },
  sawfish: { ...sealife({ p: "sawfish", r: 78, s: 0.8 }, 22), eye: [0, 1.9, 4] },
  jellyfish: { size: [300, 440], eye: [0, -0.1, 5.6], at: [0, -0.52, 0], fov: 24, props: [{ p: "seaNettle" }] },
};

/* ── The studio ──────────────────────────────────────────────────────── */

function layersFor(rects) {
  const ground = Array.from({ length: 30 }, () => Array(30).fill(TILE.WALL));
  for (const { tile, x, y, w, h } of rects) for (let j = y; j < y + h; j += 1) for (let i = x; i < x + w; i += 1) if (ground[j]?.[i] !== undefined) ground[j][i] = TILE[tile];
  return { ground, collision: ground.map((row) => row.map(() => 0)) };
}

function specFor(set) {
  if (!set.room) return { mapId: "set", layers: layersFor(set.floor), def: { id: "set", label: "", wing: "Casino" }, doors: [], phase: set.phase, dressing: { theme: set.theme, props: set.props, signs: set.signs } };
  const own = dressingFor(set.room);
  const dressing = { ...own, theme: { ...own.theme, ...(set.theme ?? {}) }, props: [...own.props.filter((item) => !(set.without ?? []).includes(item.p) && !set.drop?.(item)), ...(set.props ?? [])] };
  return { mapId: set.room, layers: buildMapLayersForId(set.room), def: getMapDefinition(set.room), doors: [], phase: set.phase, dressing };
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

/** The most a sized picture may weigh, in base64 characters: 60 KB. */
const LIGHT = 80_000;

/** The ray-traced town behind the window of a set, square on to the glass and as wide as its VISTAS entry says. */
function cityOutside({ vista: [name, phase], props }) {
  const { sight, place, wide } = VISTAS[name]; const { w, h } = props.find((item) => item.p === "suiteWindow").v; const tall = (wide * h) / w; const low = tall * 1.15;
  const [spot, options] = sight ? framing(sight) : [place, {}];
  return cityPicture(spot, { ...options, width: 1400, height: Math.round((1400 * h) / w), pane: [-wide, wide, -low, 2 * tall - low], quality: "ultra", clock: PHASE_CLOCK[phase] });
}

/** Photograph one set. @returns {Promise<{ image: string, marks: object }>} */
export async function photograph(parent, id, { type = "image/webp", quality = 0.84 } = {}) {
  const set = SETS[id] ?? HOTEL_SETS[id];
  if (set.vista) outside.canvas = await cityOutside(set);
  const { print, marks } = await develop(parent, set);
  // Fine patterns cost bytes, so a busy picture is saved a little softer to stay light on a phone.
  let image = print.toDataURL(type, quality);
  for (let q = quality; set.size && image.length > LIGHT && q > 0.5; image = print.toDataURL(type, q)) q -= 0.04;
  return { image, marks };
}

async function develop(parent, set, seconds = 0.4) {
  await ready();
  const view = await View3D.create(parent, { tileSize: 32 });
  view.load(specFor(set));
  const people = peopleFor(set);
  const { camera } = view.stage;
  const { eye, at, fov } = set.camera;
  view.onFrame((dt, t) => {
    view.sync(people, dt, t + (set.time ?? 0));
    view.frame({ x: at[0], z: at[2] }, dt, t + (set.time ?? 0));
    SHARED.uCut.value = 0;
    // The walk's haze and lens are for a camera across the room; these stand a few steps away.
    view.stage.air.lens = 0; view.stage.air.haze = 0;
    if (view.stage.bloom) view.stage.bloom.strength = set.bloom ?? 0.24;
    camera.fov = fov;
    // A shifted lens keeps the walls upright, as an interiors photographer would.
    const { width, height } = view.stage;
    camera.setViewOffset(width, height, 0, (set.camera.shift ?? 0) * height, width, height);
    camera.position.set(...eye); camera.lookAt(...at);
  });
  let now = performance.now();
  for (let i = 0; i < Math.max(8, seconds * 10); i += 1) view.stage.frame((now += 100));
  const print = Object.assign(document.createElement("canvas"), { width: view.canvas.width, height: view.canvas.height });
  const ctx = print.getContext("2d");
  ctx.filter = set.print ?? "contrast(1.12) saturate(1.14)";
  ctx.drawImage(view.canvas, 0, 0);
  const marks = Object.fromEntries(Object.entries(set.marks ?? {}).map(([name, point]) => {
    const v = new Vector3(...point).project(camera);
    return [name, [(v.x + 1) / 2, (1 - v.y) / 2].map((n) => Number(n.toFixed(4)))];
  }));
  view.destroy();
  return { print, marks };
}

let world = null;
const ready = () => (world ??= Promise.all([loadKitFonts(), loadWorld("/rpg/js/data").then(installWorld)]));

/** Photograph one cut-out on a clear ground. */
export async function cutOut(id, { type = "image/webp", quality = 0.9 } = {}) {
  await loadKitFonts();
  const { size: [w, h], eye, at, fov, fade = 0, light = 1.5, props, person } = SPRITES[id] ?? HOTEL_SPRITES[id];
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  Object.assign(renderer, { outputColorSpace: SRGBColorSpace, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.12 });
  renderer.setSize(w * 2, h * 2, false);
  const scene = new Scene();
  const key = new DirectionalLight(0xffe6c4, 2.8); key.position.set(-2.4, 4.2, 3.6);
  const rim = new DirectionalLight(0x9ad8ff, 1.8); rim.position.set(3, 2.4, -2.6);
  scene.add(key, rim, new HemisphereLight(0xd8ecff, 0x3a6a80, light));
  for (const { p, v, s, r = 0 } of props) {
    const { group, tickers } = instanceProp(getProp(p, v), [{ x: 0, z: 0, ry: (r * Math.PI) / 180, scale: s }]);
    tickers.forEach((tick) => tick(0, 0));
    scene.add(group);
  }
  if (person) {
    const who = new Person(person.look, { size: OLD_ROOMS }); await who.ready; await sheets.settle(renderer, who.layers);
    who.pose = person.pose; who.face(person.facing ?? -0.16, true); for (let i = 0; i < 30; i += 1) who.update(0.05, 0.62 + i * 0.05, 0);
    who.root.position.y = person.y; scene.add(who.root);
  }
  const camera = new PerspectiveCamera(fov, w / h, 0.1, 40);
  camera.position.set(...eye); camera.lookAt(...at);
  SHARED.uCut.value = 0;
  renderer.render(scene, camera);
  const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(renderer.domElement, 0, 0, w, h);
  if (fade) {
    ctx.globalCompositeOperation = "destination-in";
    const edge = ctx.createLinearGradient(0, h * (1 - fade), 0, h);
    edge.addColorStop(0, "#000"); edge.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = edge; ctx.fillRect(0, 0, w, h);
  }
  renderer.dispose();
  return canvas.toDataURL(type, quality);
}
