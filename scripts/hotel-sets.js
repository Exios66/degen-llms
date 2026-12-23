/**
 * The hotel's own stage sets: the front desk, the way up to your door and the
 * three rooms, each room at four hours of the resort day with the city outside
 * its window. venue-sets.js photographs them; capture-venue-sets.cjs runs it.
 */
import { PAL, defineProp } from "/js/gfx/kit.js";

const HALF = Math.PI / 2;

/* ── The city outside the window ─────────────────────────────────────── */

const noise = (a, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };

/** Curtain-wall towers for the middle distance, each a box with a painted front and flank. */
defineProp("vistaTowers", (p, { list = [], day = false }) => {
  p.grounding = 0;
  const facade = (kind) => (ctx, w, h) => {
    const [glass, lit, rib] = [["#5b7f9c", "#ffe2a8", "#c8d4dc"], ["#8a6a4c", "#ffd488", "#e8c890"], ["#4a4468", "#ffc8e0", "#8a84b0"], ["#6a7a80", "#fff0c8", "#dcd6c8"]][kind];
    ctx.fillStyle = glass; ctx.fillRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "rgba(255,235,220,0.35)"); g.addColorStop(0.5, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(16,8,30,0.45)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const cols = 12; const rows = Math.round((h / w) * 16);
    for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) {
      const n = noise(c, r, kind);
      ctx.fillStyle = n > (day ? 0.95 : 0.62) ? lit : day && n > 0.7 ? "rgba(220,238,250,0.5)" : `rgba(14,12,34,${0.25 + n * 0.45})`;
      ctx.fillRect((c + 0.16) * w / cols, (r + 0.2) * h / rows, w / cols * 0.68, h / rows * 0.56);
    }
    ctx.fillStyle = rib; for (let c = 0; c <= cols; c += 3) ctx.fillRect(c * w / cols - 1, 0, 2, h);
  };
  for (const [x, z, w, h, kind = 0, crown = PAL.goldLight] of list) p.group({ at: [x, 0, z] }, () => {
    p.block(w, h, w * 0.7, { at: [0, 0, -w * 0.35], color: [0x7a94a8, 0xa8845c, 0x5c5480, 0x8c949a][kind], mat: "satin", bevel: 0 });
    p.picture(w, h, { key: `vista-${kind}-${Math.round(h / w)}-${day}`, at: [0, h / 2, 0.02], res: 256, boost: 0.8, draw: facade(kind) });
    p.mirror((s) => p.picture(w * 0.7, h, { key: `vista-${kind}-${Math.round(h / w)}-${day}`, at: [s * (w / 2 + 0.02), h / 2, -w * 0.35], rot: [0, s * HALF, 0], res: 256, boost: 0.55, draw: facade(kind) }));
    p.box(w + 0.2, 0.2, w * 0.7 + 0.2, { at: [0, h, -w * 0.35], color: crown, mat: "glow", boost: 1, bevel: 0 });
    p.block(w * 0.5, 0.6, w * 0.3, { at: [0, h, -w * 0.35], color: 0x4a4458, mat: "matte", bevel: 0 });
  });
}, {});

/** City blocks, the boulevard and its traffic, seen from high up. */
defineProp("vistaGround", (p, { w = 240, d = 200, road = 0 }) => {
  p.grounding = 0; p.shadow = false;
  p.picture(w, d, { key: `vista-ground-${road}`, at: [0, 0.02, 0], rot: [-HALF, 0, 0], res: 2048, lit: true, draw: (ctx, cw, ch) => {
    ctx.fillStyle = "#8a7864"; ctx.fillRect(0, 0, cw, ch);
    const s = cw / w;
    for (let x = 0; x < w; x += 7) for (let y = 0; y < d; y += 6) {
      const n = noise(x, y); ctx.fillStyle = ["#a08c74", "#7c6c5e", "#94867a", "#5c6a4c", "#b09c80"][Math.floor(n * 5)];
      ctx.fillRect((x + 0.6) * s, (y + 0.6) * s, 5.8 * s, 4.8 * s);
      for (let k = 0; k < 5; k += 1) { ctx.fillStyle = noise(x + k, y) > 0.5 ? "rgba(50,40,52,0.5)" : "rgba(240,226,200,0.55)"; ctx.fillRect((x + 0.9 + noise(k, x, y) * 4) * s, (y + 0.9 + noise(k, y, x) * 3) * s, 1.3 * s, 0.9 * s); }
      ctx.fillStyle = "#3f5c3a"; for (let k = 0; k < 6; k += 1) ctx.fillRect((x + noise(k, x) * 7) * s, (y + 0.2) * s, 0.35 * s, 0.35 * s);
    }
    ctx.fillStyle = "#37343c"; ctx.fillRect((w / 2 + road - 4.4) * s, 0, 8.8 * s, ch);
    ctx.fillStyle = "#5c7048"; ctx.fillRect((w / 2 + road - 0.5) * s, 0, s, ch);
    ctx.fillStyle = "#e8dcc0"; for (let y = 0; y < ch; y += 2.4 * s) for (const k of [-3, -1.8, 1.8, 3]) ctx.fillRect((w / 2 + road + k) * s, y, 0.14 * s, 1.2 * s);
  } });
  for (let i = 0; i < 90; i += 1) { const z = d / 2 - (i / 90) * d; for (const side of [-1, 1]) { const lane = side * (1.2 + (i % 3) * 1.1); p.sphere(0.17, { at: [road + lane, 0.35, z + noise(i, side) * 2], scale: [1, 0.7, 1.5], color: side < 0 ? 0xfff2d0 : 0xff4a3a, mat: "glow", boost: 1.7, seg: 5 }); } }
  for (let i = 0; i < 60; i += 1) p.mirror((s) => { const z = d / 2 - (i / 60) * d; p.sphere(0.16, { at: [road + s * 5, 1, z], color: 0xffd090, mat: "glow", boost: 1.8, seg: 5 }); if (i % 2) p.halo({ at: [road + s * 5, 1, z], color: 0xffb45a, size: 2.4, alpha: 0.35 }); });
}, {});

/** The observation wheel, the needle and a gilt lattice tower. */
defineProp("vistaWheel", (p, { r = 7 }) => {
  p.torus(r, 0.16, { at: [0, r + 1.4, 0], color: 0xff6ac0, mat: "glow", boost: 1.3, seg: 60, tubeSeg: 6 });
  p.torus(r - 0.5, 0.06, { at: [0, r + 1.4, 0], color: 0xe8e0f0, seg: 60, tubeSeg: 5 });
  for (let i = 0; i < 24; i += 1) { const a = (i / 24) * Math.PI * 2; p.tube([[0, r + 1.4, 0], [Math.cos(a) * r, r + 1.4 + Math.sin(a) * r, 0]], 0.03, { color: 0xd8d0e8, steps: 1, seg: 4 }); p.sphere(0.36, { at: [Math.cos(a) * (r + 0.5), r + 1.4 + Math.sin(a) * (r + 0.5), 0], color: i % 2 ? 0xffe0f0 : 0xb8f0ff, mat: "glow", boost: 1, seg: 8 }); }
  p.mirror((s) => { for (const z of [-1, 1]) p.tube([[0, r + 1.4, z * 0.5], [s * 3.4, 0, z * 1.6]], 0.2, { color: 0xe8e2ee, steps: 1, seg: 7 }); });
  p.halo({ at: [0, r + 1.4, 0.5], color: 0xff5ab8, size: r * 3, alpha: 0.16 });
}, {});
defineProp("vistaNeedle", (p, { h = 24 }) => {
  for (let i = 0; i < 3; i += 1) { const a = (i / 3) * Math.PI * 2; p.tube([[Math.cos(a) * 2, 0, Math.sin(a) * 2], [Math.cos(a) * 0.6, h * 0.4, Math.sin(a) * 0.6], [Math.cos(a) * 0.4, h * 0.8, Math.sin(a) * 0.4]], 0.4, { color: 0xe4dcd4, mat: "satin", seg: 8 }); }
  p.lathe([[0.6, 0], [2.4, 0.9], [2.5, 1.5], [1.6, 2.1], [1, 2.6], [0.3, 3.2], [0.12, 6]], { at: [0, h * 0.8, 0], color: 0xd8ccc4, mat: "satin", seg: 28 });
  p.torus(2.5, 0.14, { at: [0, h * 0.8 + 1.2, 0], rot: [HALF, 0, 0], color: 0xff5a4a, mat: "glow", boost: 1.6, seg: 32, tubeSeg: 5 });
}, {});
defineProp("vistaLattice", (p, { h = 12 }) => {
  const gilt = { color: 0xe0a44a, mat: "gloss", seg: 5 };
  p.mirror((s) => { for (const z of [-1, 1]) p.tube([[s * 2.4, 0, z * 2.4], [s * 1.1, h * 0.3, z * 1.1], [s * 0.4, h * 0.66, z * 0.4], [0, h, 0]], 0.18, gilt); });
  for (let i = 1; i < 9; i += 1) { const y = h * i / 11; const r = 2.4 * (1 - i / 11) ** 1.7 + 0.1; p.box(r * 2, 0.1, r * 2, { at: [0, y, 0], color: i % 4 ? 0xc88a34 : 0xffe0a0, mat: i % 4 ? "gloss" : "glow", boost: 1.2, bevel: 0 }); }
  p.halo({ at: [0, h * 0.5, 1], color: 0xffb45a, size: h, alpha: 0.2 });
}, {});

/** Desert hills along the horizon. */
defineProp("vistaHills", (p, { w = 320 }) => {
  p.grounding = 0; p.shadow = false;
  for (const [z, c, amp] of [[0, 0x8a7080, 15], [14, 0x7a5f62, 9]]) {
    const pts = [[-w / 2, 0]]; for (let i = 0; i <= 60; i += 1) pts.push([(i / 60 - 0.5) * w, amp * (0.45 + 0.4 * Math.sin(i * 0.31 + z) * Math.cos(i * 0.13) + 0.22 * noise(i, z))]); pts.push([w / 2, 0]);
    p.extrude(pts, 1, { at: [0, 0, z], color: c, mat: "matte", bevel: 0 });
  }
}, {});

const T = {
  near: [[29, 4, 9, 17, 1], [38, -10, 9, 22, 0], [30, -30, 8, 18, 3], [41, -44, 10, 27, 2, 0xff8ac8], [27, -56, 7, 16, 1], [2, -64, 9, 20, 0], [-14, -56, 8, 24, 3], [-32, -34, 10, 19, 2, 0x8ae0ff]],
  far: Array.from({ length: 34 }, (_, i) => [-75 + i * 5.4 + noise(i) * 3, -88 - noise(i, 2) * 26, 4 + noise(i, 3) * 3.4, 8 + noise(i, 4) * 17, Math.floor(noise(i, 5) * 4), [PAL.goldLight, 0xff8ac8, 0x8ae0ff, 0xffb060][i % 4]]),
};
const city = (day, groundZ = -40) => [
  { p: "vistaGround", at: [15, groundZ] }, { p: "vistaHills", at: [15, -150] },
  { p: "vistaTowers", v: { list: T.near, day }, at: [0, 0] }, { p: "vistaTowers", v: { list: T.far, day }, at: [0, 0] },
  { p: "luxorPyramid", v: { h: 8.6 }, at: [-2, -6], r: 20 }, { p: "excaliburCastle", at: [-6, -31], r: 40, s: 1 },
  { p: "vistaLattice", at: [25, -44], y: 0 }, { p: "vistaWheel", at: [10, -74], r: 24 }, { p: "vistaNeedle", v: { h: 30 }, at: [20, -104] },
];
const SKY = { base: "strip", wallHeight: 0.02, wall: "hedge", fog: { near: 60, far: 230 } };
const POOLS = [
  { tile: "WATER", x: 6, y: 7, w: 12, h: 8 }, { tile: "WATER", x: 20, y: 4, w: 6, h: 6 }, { tile: "WATER", x: 4, y: 18, w: 7, h: 5 }, { tile: "WATER", x: 14, y: 18, w: 11, h: 6 },
];
const VISTAS = {
  strip: (day) => ({ floor: [], theme: SKY, camera: { eye: [22, 22, 38], at: [12, 6.6, -40], fov: 40 }, props: city(day) }),
  pools: (day) => ({
    floor: [{ tile: "PATH", x: 0, y: 0, w: 30, h: 29 }, { tile: "SAND", x: 5, y: 15, w: 14, h: 2 }, ...POOLS],
    theme: { ...SKY, floors: { PATH: "deckStone" }, water: { shallow: 0x3fe0d4, deep: 0x0a6a9a, glow: 0.7, coping: 0xf0e2c4 } },
    camera: { eye: [16, 21, 42], at: [15, 4.6, -30], fov: 44 },
    props: [
      ...city(day, -82).map((item) => ({ ...item, at: [item.at[0] + 6, item.at[1] - 22] })),
      ...Array.from({ length: 34 }, (_, i) => ({ p: "palm", v: { h: 3.4 + noise(i) * 1.6 }, at: [1 + noise(i, 7) * 28, [1.5, 3, 16.6, 25.5, 27.5, 5][i % 6] + noise(i, 8)], r: i * 47 })),
      ...Array.from({ length: 12 }, (_, i) => ({ p: "stripParasol", v: { c: [0x2fb6b4, 0xf2664a, 0xffc83a][i % 3] }, at: [6 + i * 1.7, 16.1] })),
    ],
  }),
};

/* ── Furniture the walk does not need ────────────────────────────────── */

/** What the last vista looked like; the window glass shows it. */
export const outside = { canvas: null };

/** Glazed doors onto a balcony, `w` × `h` from the floor, with a glass balustrade beyond. */
defineProp("suiteWindow", (p, { w = 4.4, h = 2.75, n = 3, view = "", frame = 0x2a2028 }) => {
  p.grounding = 0; p.shadow = false;
  p.picture(w, h, { key: `outside-${view}-${w}`, at: [0, h / 2, 0.03], res: 1400, boost: 1.02, draw: (ctx, cw, ch) => {
    const img = outside.canvas; const k = Math.max(cw / img.width, ch / img.height);
    ctx.drawImage(img, (cw - img.width * k) / 2, (ch - img.height * k) * 0.5, img.width * k, img.height * k);
  } });
  p.box(w, 0.82, 0.01, { at: [0, 0.5, 0.05], color: 0xa8dcf0, mat: "glass", bevel: 0 });
  p.cyl(0.032, 0.032, w, { at: [0, 0.94, 0.07], rot: [0, 0, HALF], color: PAL.gold, mat: "metal", seg: 10 });
  for (let i = 0; i <= n * 2; i += 1) p.box(0.02, 0.86, 0.02, { at: [(i / (n * 2) - 0.5) * w, 0.5, 0.06], color: PAL.goldDeep, mat: "metal", bevel: 0 });
  const dark = { color: frame, mat: "gloss" };
  for (let i = 0; i <= n; i += 1) p.block(0.085, h, 0.16, { at: [(i / n - 0.5) * w, 0, 0.12], ...dark, bevel: 0.015 });
  for (const y of [0.05, h]) p.box(w + 0.1, 0.11, 0.18, { at: [0, y, 0.12], ...dark, bevel: 0.015 });
  p.mirror((s) => p.capsule(0.018, 0.4, { at: [s * 0.1, 1.1, 0.24], color: PAL.goldLight, mat: "metal", seg: 8 }));
}, {});

/** A long pleated curtain, drawn back, with a tie. `side` is where it gathers. */
defineProp("suiteCurtain", (p, { w = 0.95, h = 2.95, c = 0x1f6b6c, side = 1 }) => {
  p.grounding = 0.2;
  const folds = 7;
  for (let i = 0; i < folds; i += 1) {
    const u = (i + 0.5) / folds - 0.5;
    const pts = [[h, 1], [h * 0.72, 0.86], [h * 0.42, 0.52], [h * 0.34, 0.5], [h * 0.12, 0.66], [0.02, 0.72]].map(([y, k]) => [u * w * k + side * w * 0.5 * (1 - k), y, 0.04 * Math.sin(i * 2.1) + 0.1]);
    p.tube(pts, w / folds * 0.62, { color: c, mat: "fabric", steps: 18, seg: 9 });
  }
  p.torus(w * 0.27, 0.035, { at: [side * w * 0.24, h * 0.38, 0.1], rot: [HALF, 0, 0], scale: [1, 0.62, 1.6], color: PAL.gold, mat: "satin", seg: 26 });
}, {});
defineProp("suitePelmet", (p, { w = 6, c = 0x1f6b6c }) => {
  p.grounding = 0; p.box(w, 0.3, 0.3, { at: [0, 0, 0.14], color: c, mat: "fabric", bevel: 0.05 });
  p.mirror((s) => p.box(w + 0.04, 0.03, 0.36, { at: [0, s * 0.16, 0.15], color: PAL.gold, mat: "metal", bevel: 0.01 }));
}, {});

/** Coffered ceiling with a warm cove, so the picture has a lid. */
defineProp("suiteCeiling", (p, { w = 12, d = 11, y = 3.3, c = 0xe6d8c4, glow = 0xffd9a4, boost = 1 }) => {
  p.grounding = 0; p.shadow = false;
  p.box(w, 0.1, d, { at: [0, y + 0.37, 0], color: c, mat: "glow", boost: 0.12 + boost * 0.16, bevel: 0 });
  p.mirror((s) => { p.box(1.3, 0.32, d, { at: [s * (w / 2 - 0.65), y + 0.16, 0], color: c, mat: "matte", bevel: 0 }); p.box(0.05, 0.04, d - 2.2, { at: [s * (w / 2 - 1.33), y + 0.3, 0], color: glow, mat: "glow", boost, bevel: 0 }); });
  p.box(w, 0.32, 1.1, { at: [0, y + 0.16, -d / 2 + 0.55], color: c, mat: "matte", bevel: 0 });
  p.box(w - 2.6, 0.04, 0.05, { at: [0, y + 0.3, -d / 2 + 1.13], color: glow, mat: "glow", boost, bevel: 0 });
  p.box(w, 0.12, 0.12, { at: [0, y - 0.04, -d / 2 + 0.06], color: 0xf4ead8, mat: "satin", bevel: 0.04 });
  for (let i = 0; i < 5; i += 1) p.cyl(0.07, 0.07, 0.02, { at: [(i - 2) * (w - 1.4) / 5, y - 0.005, -d / 2 + 0.55], color: 0xfff0d4, mat: "glow", boost: boost * 1.3, seg: 14 });
}, {});

/** Wall shelves for what the guest has bought. The things themselves are laid over the picture. */
defineProp("suiteShelves", (p, { w = 1.5, wood = 0x4e2c1c }) => {
  p.grounding = 0.1;
  p.box(w + 0.16, 2.5, 0.08, { at: [0, 1.32, 0.04], color: wood, mat: "satin", bevel: 0.02 });
  p.block(w + 0.2, 0.62, 0.4, { at: [0, 0, 0.2], color: wood, mat: "gloss", bevel: 0.03 });
  p.mirror((s) => p.box(w / 2, 0.46, 0.03, { at: [s * w / 4, 0.33, 0.41], color: 0x6a4028, mat: "gloss", bevel: 0.015 }));
  p.mirror((s) => p.sphere(0.025, { at: [s * 0.06, 0.36, 0.44], color: PAL.goldLight, mat: "metal", seg: 8 }));
  for (const y of [0.66, 1.34, 2.0, 2.56]) { p.box(w + 0.18, 0.05, 0.38, { at: [0, y, 0.2], color: 0x6a4028, mat: "gloss", bevel: 0.012 }); p.box(w + 0.2, 0.018, 0.02, { at: [0, y - 0.02, 0.395], color: PAL.gold, mat: "metal", bevel: 0 }); if (y > 1) p.box(w - 0.1, 0.015, 0.03, { at: [0, y - 0.035, 0.12], color: 0xffd8a0, mat: "glow", boost: 1.5, bevel: 0 }); }
  p.light({ at: [0, 1.8, 0.9], color: 0xffd0a0, intensity: 2.2, distance: 2.6, halo: 0 });
}, {});

/** Daylight lying across the carpet in the shape of the window. */
defineProp("sunPatch", (p, { w = 4.4, len = 3.4, slant = 1.2, c = "255,214,160", a = 0.5, n = 3 }) => {
  p.grounding = 0; p.shadow = false;
  p.picture(w + 3, len, { key: `sun-${c}-${a}-${slant}`, at: [slant / 2, 0.035, len / 2], rot: [-HALF, 0, 0], res: 512, boost: 1, transparent: true, draw: (ctx, cw, ch) => {
    ctx.filter = `blur(${cw * 0.006}px)`; const s = cw / (w + 3);
    const g = ctx.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},${a * 0.25})`); ctx.fillStyle = g;
    for (let i = 0; i < n; i += 1) { const x0 = (1.5 - slant / 2 + i * w / n + 0.08) * s; const ww = (w / n - 0.16) * s; ctx.beginPath(); ctx.moveTo(x0, ch * 0.02); ctx.lineTo(x0 + ww, ch * 0.02); ctx.lineTo(x0 + ww + slant * s, ch * 0.94); ctx.lineTo(x0 + slant * s, ch * 0.94); ctx.fill(); }
  } });
}, {});

/* ── Rooms by the hour ───────────────────────────────────────────────── */

const HOURS = [
  { key: { color: 0xffc09a, intensity: 1.25, dir: [-0.3, 0.9, 0.75] }, ambient: { sky: 0xf0c4bc, ground: 0x6a4450, intensity: 0.95 }, sun: { c: "255,176,130", a: 0.5, slant: -1.6 }, cove: 0.8 },
  { key: { color: 0xfff2dc, intensity: 1.7, dir: [-0.3, 0.9, 0.75] }, ambient: { sky: 0xe4efff, ground: 0x8a7464, intensity: 1.35 }, sun: { c: "255,244,214", a: 0.72, slant: 1.1 }, cove: 0.45 },
  { key: { color: 0xffac90, intensity: 0.95, dir: [-0.3, 0.9, 0.75] }, ambient: { sky: 0xc89ac8, ground: 0x54304a, intensity: 0.72 }, sun: { c: "255,130,110", a: 0.34, slant: 1.9 }, cove: 1.1 },
  { key: { color: 0xa8b0ff, intensity: 0.5, dir: [-0.3, 0.9, 0.75] }, ambient: { sky: 0x7c78c4, ground: 0x3a2038, intensity: 0.52 }, sun: null, cove: 1.3 },
];
const FLOOR = { x: 10, y: 4, w: 11, h: 12 };
const NORTH = FLOOR.y;

/** The phone by the bed. */
defineProp("bedsidePhone", (p) => {
  const shell = { color: 0xf0e4c8, mat: "gloss" };
  p.box(0.26, 0.07, 0.2, { at: [0, 0.035, 0], ...shell, bevel: 0.025 });
  p.cyl(0.06, 0.06, 0.015, { at: [0, 0.078, 0.03], color: PAL.gold, mat: "metal", seg: 18 });
  p.capsule(0.026, 0.2, { at: [0, 0.13, -0.04], rot: [0, 0, HALF], ...shell, seg: 10 });
  p.mirror((s) => p.sphere(0.042, { at: [s * 0.12, 0.115, -0.04], ...shell, seg: 10 }));
}, {});

/** The television, switched off. The page lays the channel over it. */
defineProp("darkScreen", (p) => {
  p.grounding = 0;
  p.picture(2.12, 1.06, { key: "tv-off", at: [0, 1.35, 0.004], res: 256, boost: 1, draw: (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#2a2436"); g.addColorStop(0.4, "#100c18"); g.addColorStop(1, "#1a1426"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(255,255,255,0.05)"; ctx.beginPath(); ctx.moveTo(w * 0.1, 0); ctx.lineTo(w * 0.42, 0); ctx.lineTo(w * 0.2, h); ctx.lineTo(0, h); ctx.lineTo(0, h * 0.4); ctx.fill();
  } });
}, {});

const EYE = { eye: [15.4, 1.72, 13.9], at: [15.4, 1.72, 4], fov: 47, shift: 0.075 };

function room({ view, wall, floor, camera = EYE, window: win, cloth, bed, ceiling = {}, tv, shelves, props }) {
  const [tvX, tvW] = tv; const tvZ = NORTH + 0.42;
  return HOURS.map(({ sun, cove, key, ambient }, phase) => ({
    vista: `${view}-${phase}`, size: [1200, 760], bloom: 0.2, people: [],
    floor: [{ tile: "CARPET", ...FLOOR }], camera,
    theme: { base: "hotel", wall, wallHeight: 3.7, cove: null, sconce: null, floors: { CARPET: floor }, key, ambient, fog: { near: 60, far: 120 } },
    props: [
      { p: "suiteCeiling", v: { ...ceiling, boost: cove }, at: [15.5, NORTH + 5.5] },
      { p: "suiteWindow", v: { ...win, view: `${view}-${phase}` }, at: [win.x, NORTH] },
      { p: "suiteCurtain", v: { c: cloth, side: -1 }, at: [win.x - win.w / 2 - 0.34, NORTH + 0.12] }, { p: "suiteCurtain", v: { c: cloth, side: 1 }, at: [win.x + win.w / 2 + 0.34, NORTH + 0.12] },
      { p: "suitePelmet", v: { w: win.w + 1.7, c: cloth }, at: [win.x, NORTH], y: win.h + 0.2 },
      ...(sun ? [{ p: "sunPatch", v: { w: win.w, n: win.n, ...sun }, at: [win.x, NORTH + 0.5] }] : []),
      { p: "hotelKingBed", v: bed, at: [12.05, 6.75], r: 90 }, { p: "bedsidePhone", at: [10.98, 8.24], y: 0.53, r: 50 },
      { p: "suiteShelves", v: { w: shelves[1] }, at: [shelves[0], NORTH] },
      { p: "hotelMediaWall", v: { w: tvW }, at: [tvX, tvZ] }, { p: "darkScreen", at: [tvX, tvZ] }, { p: "hotelMinibar", at: [20.3, 6.5], r: -52 }, ...props,
    ],
    marks: {
      tvTopLeft: [tvX - 1.05, 1.87, tvZ], tvBottomRight: [tvX + 1.05, 0.83, tvZ], phone: [10.98, 0.65, 8.24], minibar: [20.3, 0.6, 6.5], bed: [12.4, 0.7, 7], tray: [17, 0.62, 8.8], table: [17, 0, 8.8], windowMid: [win.x, 2, NORTH],
      ...Object.fromEntries([1.365, 2.025].map((y, i) => [`shelf${i}`, [shelves[0] - shelves[1] / 2, y, NORTH + 0.25]])), shelfEnd: [shelves[0] + shelves[1] / 2, 1.365, NORTH + 0.25],
    },
  }));
}

const ROOMS = {
  standard: room({
    view: "pools", wall: "hotel", floor: "hotelCarpet", cloth: 0x1f6b6c, window: { x: 14.9, w: 3.7, h: 2.7, n: 3 }, tv: [18.95, 2.7], shelves: [11.3, 1.4],
    props: [
      { p: "hotelRug", v: { w: 4.4, d: 3.2, c: 0xb8a684, c2: 0x2f7f84 }, at: [16.6, 9] }, { p: "hotelCoffeeTable", at: [17, 8.8] },
      { p: "hotelLoungeChair", v: { accent: 0xc8843a }, at: [18.9, 9], r: -70 }, { p: "planter", v: { kind: "palm" }, at: [17.4, 5.2], s: 0.75 },
    ],
  }),
  suite: room({
    view: "strip", wall: "marble", floor: "blackMarble", cloth: 0x8a2f4c, bed: { c: 0x8a2f4c, throwC: 0xd9a441 }, window: { x: 14.95, w: 4.3, h: 2.85, n: 4 }, tv: [19.2, 2.5], shelves: [10.95, 1.2],
    props: [
      { p: "hotelRug", v: { w: 5, d: 3.6, c: 0x5a1c34, c2: 0xb06a5a }, at: [16.7, 9.2] }, { p: "hotelCoffeeTable", v: { top: 0x1c1420 }, at: [17, 8.8] },
      { p: "sofa", v: { w: 2.2, c: 0xa8405f }, at: [19.2, 9.2], r: -78 }, { p: "hotelOrchids", at: [17.6, 5] }, { p: "hotelGiantLamp", v: { h: 1.9, c: 0xffd8a8 }, at: [20.5, 8], s: 0.8 },
    ],
  }),
  penthouse: room({
    view: "strip", wall: "wood", floor: "onyxRunner", cloth: 0xa87a34, bed: { c: 0x3a2a4a, throwC: 0xd9a441 }, ceiling: { c: 0x4a3442, glow: 0xffcf8a }, window: { x: 15, w: 5.1, h: 3, n: 5, frame: 0x8a6428 }, tv: [19.65, 2.3], shelves: [10.75, 1.1],
    props: [
      { p: "hotelRug", v: { w: 5, d: 3.6, c: 0x2a1c40, c2: 0x8a6a34 }, at: [16.7, 9.2] }, { p: "hotelCoffeeTable", v: { top: 0x1c1420 }, at: [17, 8.8] }, { p: "hotelTelescope", at: [16.6, 5.7], s: 1.1 },
      { p: "hotelThrone", v: { h: 1.6, c: 0xe8dcc4, cushion: 0xd9a441 }, at: [19.1, 9.1], r: -66 }, { p: "chandelier", v: { r: 0.95, tiers: 3, drop: 0.4 }, at: [15.4, 7.6], y: 2.95 },
    ],
  }),
};

export const HOTEL_SETS = {
  ...Object.fromEntries(Object.entries(VISTAS).flatMap(([name, set]) => [0, 1, 2, 3].map((phase) => [`vista-${name}-${phase}`, { ...set(phase < 2), phase }]))),
  ...Object.fromEntries(Object.entries(ROOMS).flatMap(([type, hours]) => hours.map((set, phase) => [`room-${type}-${phase}`, set]))),
};
