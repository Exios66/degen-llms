/**
 * The hotel's own stage sets: the front desk, the way up to your door and the
 * three rooms, each room at four hours of the resort day with the city outside
 * its window. venue-sets.js photographs them; capture-venue-sets.cjs runs it.
 */
import { CAST } from "/js/gfx/cast.js";
import { PAL, defineProp } from "/js/gfx/kit.js";

const HALF = Math.PI / 2;

/* ── The city outside the window ─────────────────────────────────────── */

/** What each window looks at: a sight of docs/js/ui/city-scene.js or a place of gfx/vegas/data.js, and how far to either side it shows, in tangents. A room sees what its balcony sees. */
export const VISTAS = { standard: { sight: "balcony", wide: 0.36 }, suite: { sight: "balcony", wide: 0.42 }, penthouse: { sight: "balcony-top", wide: 0.42 }, tower: { place: "skyfall_lounge", wide: 0.62 } };

/** The real city at the hour of the set; the window glass shows it. */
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

const FROM = [-0.3, 0.9, 0.75];
const HOURS = [
  { key: { color: 0xffbc98, intensity: 1.2, dir: FROM }, ambient: { sky: 0xf0c8c4, ground: 0x6a4450, intensity: 0.95 }, lamps: 0.7, sun: { c: "255,176,130", a: 0.5, slant: -1.6 }, cove: 0.8 },
  { key: { color: 0xfff4e2, intensity: 1.7, dir: FROM }, ambient: { sky: 0xe4efff, ground: 0x8a7464, intensity: 1.45 }, lamps: 0.3, sun: { c: "255,244,214", a: 0.72, slant: 1.1 }, cove: 0.5 },
  { key: { color: 0xffa890, intensity: 0.95, dir: FROM }, ambient: { sky: 0xb4a8b4, ground: 0x54382e, intensity: 0.7 }, lamps: 1, sun: null, cove: 1 },
  { key: { color: 0xa8b8e0, intensity: 0.42, dir: FROM }, ambient: { sky: 0x7682a8, ground: 0x36281f, intensity: 0.46 }, lamps: 1, sun: null, cove: 0.9 },
];
const FLOOR = { x: 10, y: 4, w: 11, h: 12 };
const NORTH = FLOOR.y;

/** A side table with the room phone, a lamp and a notepad. */
defineProp("phoneTable", (p, { c = 0x4e2c1c, shade = 0xffe2b4 }) => {
  p.lathe([[0.001, 0], [0.26, 0], [0.27, 0.03], [0.08, 0.09], [0.05, 0.3], [0.07, 0.48], [0.2, 0.56], [0.001, 0.57]], { color: PAL.goldDeep, mat: "metal", seg: 30 });
  p.cyl(0.46, 0.46, 0.05, { at: [0, 0.6, 0], color: c, mat: "gloss", seg: 44 }); p.torus(0.46, 0.018, { at: [0, 0.6, 0], rot: [HALF, 0, 0], color: PAL.gold, mat: "metal", seg: 48 });
  p.group({ at: [0.14, 0.625, 0.17], rot: [0, 0.35, 0] }, () => {
    const shell = { color: 0xf4e8ce, mat: "gloss" };
    p.box(0.29, 0.08, 0.23, { at: [0, 0.04, 0], ...shell, bevel: 0.03 });
    p.cyl(0.07, 0.07, 0.015, { at: [0, 0.085, 0.04], rot: [0.2, 0, 0], color: PAL.gold, mat: "metal", seg: 20 }); p.cyl(0.035, 0.035, 0.02, { at: [0, 0.09, 0.04], rot: [0.2, 0, 0], ...shell, seg: 16 });
    p.capsule(0.03, 0.22, { at: [0, 0.155, -0.045], rot: [0, 0, HALF], ...shell, seg: 12 });
    p.mirror((s) => { p.sphere(0.048, { at: [s * 0.135, 0.135, -0.045], ...shell, seg: 12 }); p.box(0.04, 0.06, 0.05, { at: [s * 0.09, 0.1, -0.045], ...shell, bevel: 0.012 }); });
  });
  p.box(0.13, 0.012, 0.18, { at: [-0.22, 0.632, 0.2], rot: [0, 0.3, 0], color: 0xfffaf0, bevel: 0.003 }); p.capsule(0.006, 0.13, { at: [-0.19, 0.645, 0.2], rot: [HALF, 0, 0.5], color: PAL.gold, mat: "metal", seg: 6 });
  p.lathe([[0.001, 0], [0.1, 0], [0.11, 0.02], [0.03, 0.06], [0.06, 0.16], [0.075, 0.24], [0.025, 0.34], [0.015, 0.44]], { at: [-0.12, 0.625, -0.13], color: 0x17606a, mat: "lacquer", seg: 24 });
  p.lathe([[0.21, 0], [0.13, 0.27]], { at: [-0.12, 0.98, -0.13], color: shade, mat: "glow", boost: 0.95, seg: 30 });
  p.halo({ at: [-0.12, 1.1, 0], color: 0xffc27a, size: 1.5, alpha: 0.2 }); p.light({ at: [-0.05, 1.25, 0.35], color: 0xffc484, intensity: 2.6, distance: 3.4, halo: 0 });
}, {});

/** The television, switched off. The page lays the channel over it. */
defineProp("darkScreen", (p) => {
  p.grounding = 0;
  p.picture(2.12, 1.06, { key: "tv-off", at: [0, 1.35, 0.004], res: 256, boost: 1, draw: (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#2a2436"); g.addColorStop(0.4, "#100c18"); g.addColorStop(1, "#1a1426"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(255,255,255,0.05)"; ctx.beginPath(); ctx.moveTo(w * 0.1, 0); ctx.lineTo(w * 0.42, 0); ctx.lineTo(w * 0.2, h); ctx.lineTo(0, h); ctx.lineTo(0, h * 0.4); ctx.fill();
  } });
}, {});

const PHONE = [12.95, 9.1];
const MINIBAR = [20.45, 5.3];
const EYE = { eye: [15.4, 1.72, 13.9], at: [15.4, 1.72, 4], fov: 47, shift: 0.075 };

function room({ view, wall, floor, camera = EYE, window: win, cloth, bed, ceiling = {}, tv, shelves, props }) {
  const [tvX, tvW] = tv; const tvZ = NORTH + 0.42;
  return HOURS.map(({ sun, cove, key, ambient, lamps }, phase) => ({
    vista: [view, phase], size: [1200, 760], bloom: 0.2, people: [],
    floor: [{ tile: "CARPET", ...FLOOR }], camera,
    theme: { base: "hotel", wall, wallHeight: 3.7, cove: null, sconce: null, floors: { CARPET: floor }, key, ambient, lamps, fog: { near: 60, far: 120 } },
    props: [
      { p: "suiteCeiling", v: { ...ceiling, boost: cove }, at: [15.5, NORTH + 5.5] },
      { p: "suiteWindow", v: { ...win, view: `${view}-${phase}` }, at: [win.x, NORTH] },
      { p: "suiteCurtain", v: { c: cloth, h: win.h + 0.05, side: -1 }, at: [win.x - win.w / 2 - 0.34, NORTH + 0.12] }, { p: "suiteCurtain", v: { c: cloth, h: win.h + 0.05, side: 1 }, at: [win.x + win.w / 2 + 0.34, NORTH + 0.12] },
      { p: "suitePelmet", v: { w: win.w + 1.7, c: cloth }, at: [win.x, NORTH], y: win.h + 0.2 },
      ...(sun ? [{ p: "sunPatch", v: { w: win.w, n: win.n, ...sun }, at: [win.x, NORTH + 0.5] }] : []),
      { p: "hotelKingBed", v: bed, at: [12.05, 6.75], r: 90 }, { p: "phoneTable", at: PHONE },
      { p: "suiteShelves", v: { w: shelves[1] }, at: [shelves[0], NORTH] },
      { p: "hotelMediaWall", v: { w: tvW }, at: [tvX, tvZ] }, { p: "darkScreen", at: [tvX, tvZ] }, { p: "hotelMinibar", at: MINIBAR, r: -34 }, ...props,
    ],
    marks: {
      tvTopLeft: [tvX - 1.05, 1.87, tvZ], tvBottomRight: [tvX + 1.05, 0.83, tvZ], phone: [PHONE[0], 0.72, PHONE[1]], minibar: [MINIBAR[0], 0.6, MINIBAR[1]], bed: [12.4, 0.7, 7], tray: [16.6, 0.5, 8.5], windowMid: [win.x, 2, NORTH],
      ...Object.fromEntries([1.365, 2.025].map((y, i) => [`shelf${i}`, [shelves[0] - shelves[1] / 2, y, NORTH + 0.25]])), shelfEnd: [shelves[0] + shelves[1] / 2, 1.365, NORTH + 0.25],
    },
  }));
}

const ROOMS = {
  standard: room({
    view: "standard", wall: "hotel", floor: "hotelCarpet", cloth: 0x1f6b6c, window: { x: 14.9, w: 3.7, h: 2.7, n: 3 }, tv: [18.7, 2.4], shelves: [11.3, 1.4],
    props: [
      { p: "hotelRug", v: { w: 4.4, d: 3.2, c: 0xb8a684, c2: 0x2f7f84 }, at: [16.6, 9] }, { p: "hotelCoffeeTable", at: [16.6, 8.5] },
      { p: "hotelLoungeChair", v: { accent: 0xc8843a }, at: [18.35, 9.2], r: -62 }, { p: "planter", v: { kind: "palm" }, at: [17.1, 5.1], s: 0.6 },
    ],
  }),
  suite: room({
    view: "suite", wall: "marble", floor: "lobbyMarble", cloth: 0x8a2f4c, bed: { c: 0x8a2f4c, sheen: 0xc05a78, throwC: 0xd9a441 }, window: { x: 14.75, w: 4.3, h: 2.85, n: 4 }, tv: [18.85, 2.3], shelves: [10.95, 1.2],
    props: [
      { p: "hotelRug", v: { w: 5, d: 3.6, c: 0x5a1c34, c2: 0xb06a5a }, at: [16.7, 9.2] }, { p: "hotelCoffeeTable", v: { top: 0x1c1420 }, at: [16.6, 8.5] },
      { p: "sofa", v: { w: 2.2, c: 0xa8405f }, at: [18.75, 9], r: -72 }, { p: "hotelOrchids", at: [17.12, 5], s: 0.7 }, { p: "hotelGiantLamp", v: { h: 1.9, c: 0xffd8a8 }, at: [19.95, 7.2], s: 0.8 },
    ],
  }),
  penthouse: room({
    view: "penthouse", wall: "wood", floor: "blackMarble", cloth: 0xa87a34, bed: { c: 0x3a2a4a, sheen: 0x6a5480, throwC: 0xd9a441 }, ceiling: { c: 0x8a6a70, glow: 0xffcf8a }, window: { x: 14.75, w: 4.7, h: 3, n: 5, frame: 0x8a6428 }, tv: [18.75, 2.3], shelves: [10.75, 1.1],
    props: [
      { p: "hotelRug", v: { w: 5, d: 3.6, c: 0x2a1c40, c2: 0x8a6a34 }, at: [16.7, 9.2] }, { p: "hotelCoffeeTable", v: { top: 0x1c1420 }, at: [16.6, 8.5] }, { p: "hotelTelescope", at: [16.6, 5.7], s: 1.1 },
      { p: "hotelThrone", v: { h: 1.6, c: 0xe8dcc4, cushion: 0xd9a441 }, at: [18.75, 9.6], r: -64, s: 0.9 },
    ],
  }),
};

/* ── The front desk and the way up ───────────────────────────────────── */

const cast = (id, extra = {}) => ({ look: { ...CAST[id], ...(extra.look ?? {}) }, facing: 0, pose: "idle", ...extra, ...(extra.look ? { look: { ...CAST[id], ...extra.look } } : {}) });

/** Dark lacquer board on brass chains. The page letters it, because every guest's wing, floor and room differ. */
defineProp("wayBoard", (p, { w = 1.8, h = 0.4, drop = 0.5 }) => {
  p.grounding = 0;
  p.box(w, h, 0.08, { color: PAL.gold, mat: "metal", bevel: 0.03 }); p.box(w - 0.08, h - 0.08, 0.09, { color: 0x1d1026, mat: "matte", bevel: 0.02 });
  if (drop) p.mirror((s) => p.cyl(0.012, 0.012, drop, { at: [s * (w / 2 - 0.16), h / 2 + drop / 2, 0], color: PAL.goldDeep, mat: "metal", seg: 8 }));
}, {});

/** Brass wall clock with no hands: the page sets them to the real hour. */
defineProp("cityClock", (p) => {
  p.grounding = 0;
  p.cyl(0.29, 0.29, 0.09, { at: [0, 0, 0.05], rot: [HALF, 0, 0], color: PAL.goldDeep, mat: "metal", seg: 48 }); p.torus(0.27, 0.025, { at: [0, 0, 0.1], color: PAL.gold, mat: "metal", seg: 48 });
  p.cyl(0.25, 0.25, 0.01, { at: [0, 0, 0.1], rot: [HALF, 0, 0], color: 0xfff4de, mat: "satin", seg: 48 });
  for (let i = 0; i < 12; i += 1) { const a = i * Math.PI / 6; p.box(0.012, i % 3 ? 0.025 : 0.05, 0.006, { at: [Math.sin(a) * 0.21, Math.cos(a) * 0.21, 0.108], rot: [0, 0, -a], color: 0x8a5a1f, mat: "metal", bevel: 0 }); }
}, {});

/** Archway with a carved, gilded surround, open to the corridor behind it. */
defineProp("wayArch", (p, { w = 2.4, h = 2.6 }) => {
  const gilt = { color: PAL.gold, mat: "metal" };
  p.mirror((s) => { p.block(0.26, h, 0.34, { at: [s * (w / 2 + 0.08), 0, 0], color: 0x3a1c14, mat: "gloss", bevel: 0.04 }); p.block(0.05, h, 0.38, { at: [s * (w / 2 - 0.03), 0, 0], ...gilt, bevel: 0.015 }); p.block(0.36, 0.2, 0.44, { at: [s * (w / 2 + 0.08), 0, 0], ...gilt, bevel: 0.03 }); });
  p.box(w + 0.5, 0.34, 0.36, { at: [0, h + 0.12, 0], color: 0x3a1c14, mat: "gloss", bevel: 0.04 }); p.box(w + 0.6, 0.06, 0.44, { at: [0, h + 0.31, 0], ...gilt, bevel: 0.02 }); p.box(w + 0.1, 0.05, 0.4, { at: [0, h - 0.05, 0], ...gilt, bevel: 0.015 });
}, {});

/** Runs of cove light and dark beams that carry the eye down a corridor. */
defineProp("wayCeiling", (p, { w = 5, d = 12, c = 0x5a4048, glow = 0xffc88a, boost = 1.1 }) => {
  p.grounding = 0; p.shadow = false;
  p.box(w, 0.08, d, { at: [0, 3.24, 0], color: c, mat: "matte", bevel: 0 });
  p.mirror((s) => { p.box(0.4, 0.14, d, { at: [s * (w / 2 - 0.2), 3.1, 0], color: 0xd8c4a8, mat: "satin", bevel: 0.02 }); p.box(0.05, 0.05, d, { at: [s * (w / 2 - 0.44), 3.14, 0], color: glow, mat: "glow", boost, bevel: 0 }); });
  for (let z = -d / 2 + 1; z < d / 2; z += 2) { p.box(w - 0.8, 0.1, 0.16, { at: [0, 3.16, z], color: 0x3a1c14, mat: "gloss", bevel: 0.02 }); p.cyl(0.09, 0.09, 0.03, { at: [0, 3.17, z + 1], color: 0xffe4b4, mat: "glow", boost: 1.6, seg: 20 }); }
}, {});

/** A blank brass plate for the room number. */
defineProp("doorPlate", (p) => { p.grounding = 0; p.box(0.78, 0.26, 0.03, { color: PAL.gold, mat: "metal", bevel: 0.012 }); p.box(0.72, 0.2, 0.034, { color: 0x1c1220, mat: "lacquer", bevel: 0.01 }); }, {});

/** Supper under a silver dome, with a folded card and a rose. */
defineProp("supperTray", (p) => {
  const silver = { color: 0xdfe4ea, mat: "metal" };
  p.cyl(0.42, 0.4, 0.03, { at: [0, 0.02, 0], ...silver, seg: 56 }); p.torus(0.42, 0.016, { at: [0, 0.035, 0], rot: [HALF, 0, 0], color: PAL.gold, mat: "metal", seg: 56 });
  p.sphere(0.27, { at: [-0.06, 0.05, 0], to: HALF, ...silver, seg: 40 }); p.torus(0.27, 0.014, { at: [-0.06, 0.05, 0], rot: [HALF, 0, 0], color: PAL.gold, mat: "metal", seg: 48 }); p.cyl(0.012, 0.018, 0.04, { at: [-0.06, 0.33, 0], color: PAL.gold, mat: "metal", seg: 12 }); p.sphere(0.032, { at: [-0.06, 0.37, 0], color: PAL.gold, mat: "metal", seg: 18 });
  p.cyl(0.03, 0.036, 0.16, { at: [0.3, 0.12, -0.06], color: 0xf6eef6, mat: "gloss", seg: 18 }); p.cyl(0.006, 0.006, 0.2, { at: [0.3, 0.28, -0.06], color: PAL.leaf, seg: 6 }); p.sphere(0.045, { at: [0.3, 0.39, -0.06], color: 0xd82a48, mat: "fabric", seg: 14 });
  p.box(0.12, 0.1, 0.008, { at: [0.26, 0.09, 0.16], rot: [-0.3, -0.2, 0], color: 0xfffaf0, bevel: 0.003 });
}, {});

/** Buttoned bench against a corridor wall. */
defineProp("wayBench", (p, { c = 0x8a2f4c }) => {
  p.box(1.7, 0.16, 0.5, { at: [0, 0.44, 0], color: c, mat: "fabric", bevel: 0.07 }); p.box(1.74, 0.05, 0.54, { at: [0, 0.34, 0], color: PAL.gold, mat: "metal", bevel: 0.015 });
  for (let i = 0; i < 5; i += 1) p.sphere(0.02, { at: [-0.64 + i * 0.32, 0.52, 0.05], color: PAL.gold, mat: "metal", seg: 10 });
  p.mirror((s) => { for (const z of [-0.18, 0.18]) p.cyl(0.03, 0.02, 0.34, { at: [s * 0.74, 0.17, z], color: PAL.goldDeep, mat: "metal", seg: 12 }); });
}, {});

const WARM = { base: "hotel", wall: "hotel", wallHeight: 3.2, cove: null, sconce: null, floors: { CARPET: "hotelCarpet" }, key: { color: 0xffdcb4, intensity: 1.15, dir: [-0.35, 1, 0.75] }, ambient: { sky: 0xe4ccd8, ground: 0x5a3a48, intensity: 1.05 }, fog: { near: 60, far: 120 } };
const lamp = (x, z, y = 2.2, intensity = 7, distance = 6) => ({ p: "wayGlow", v: { intensity, distance }, at: [x, z], y });
defineProp("wayGlow", (p, { intensity, distance }) => { p.grounding = 0; p.light({ at: [0, 0, 0], color: 0xffcf98, intensity, distance, halo: 0 }); }, {});
const sconces = (list) => list.map(([x, z, r = 0]) => ({ p: "sconce", at: [x, z], y: 1.95, r }));
const doorsAlong = (x, r, zs) => zs.map((z, i) => ({ p: "hotelRoomDoor", v: { n: " ", tag: [null, "dnd", null, "clean"][i % 4] }, at: [x, z], r }));

const LOBBY_NORTH = 12;
const GUEST_HALL = { eye: [15.5, 1.7, 21.4], at: [15.5, 1.7, 12], fov: 46, shift: 0.05 };
const gallery = (x) => [
  { p: "wayCeiling", v: { w: 3, d: 10 }, at: [x, 7] }, { p: "hotelRug", v: { w: 1.7, d: 9.6, style: "runner", c: 0x4a1424, c2: 0x7a2a3a }, at: [x, 7.2] }, { p: "wayArch", v: { w: 2.5 }, at: [x, LOBBY_NORTH] }, lamp(x, 9), lamp(x, 4.5),
  ...doorsAlong(x - 1.5, 90, [4.4, 7.2, 10]), ...doorsAlong(x + 1.5, -90, [4.4, 7.2, 10]),
];

const CLOCKS = [[12.75, 2.55], [13.5, 2.55], [12.75, 1.78], [13.5, 1.78]];

const WAYS = {
  // Three ways on: convention centre, tower, and the shark tank between them.
  "way-lobby": {
    size: [1200, 760], bloom: 0.2, camera: GUEST_HALL, theme: WARM, floor: [{ tile: "CARPET", x: 8, y: LOBBY_NORTH, w: 15, h: 11 }, { tile: "CARPET", x: 10, y: 2, w: 3, h: 10 }, { tile: "CARPET", x: 18, y: 2, w: 3, h: 10 }],
    props: [
      ...gallery(11.5), ...gallery(19.5), { p: "wayCeiling", v: { w: 15, d: 10 }, at: [15.5, 17] }, { p: "hotelArt", v: { art: "wave", w: 1.6, h: 1.2, y: 1.7 }, at: [11.5, 2.02] }, { p: "hotelArt", v: { art: "palms", w: 1.6, h: 1.2, y: 1.7 }, at: [19.5, 2.02] },
      { p: "hotelAquarium", v: { w: 4.3 }, at: [15.5, 12.45], s: 1.1 }, { p: "reefSwimmers", v: { cast: [{ kind: "shark", s: 0.66, c: 0x8aa8b8, at: [0, 0, 0], rx: 1e-4, rz: 1e-4, speed: 1e-3, phase: 1.35, bob: 0 }] }, at: [15.3, 12.62], y: 1.75 },
      { p: "wayBoard", v: { w: 2.3 }, at: [11.5, 12.35], y: 2.45 }, { p: "wayBoard", v: { w: 2.3 }, at: [19.5, 12.35], y: 2.45 },
      { p: "hotelRug", v: { w: 5, d: 3.4, c: 0x4a1424, c2: 0x9c4a3a }, at: [15.5, 16.4] }, ...sconces([[12.98, 12], [18.02, 12]]), lamp(12.5, 14, 2.4), lamp(18.5, 14, 2.4),
      { p: "planter", v: { kind: "palm" }, at: [12.9, 13.1], s: 0.85 }, { p: "planter", v: { kind: "palm" }, at: [18.1, 13.1], s: 0.85 },
    ],
    people: [cast("tourist_tina", { x: 16.5, z: 16.4, facing: 0.35, pose: "wave", look: { outfit: "robe", color: 0xf6ead6, accent: 0x34a8a4, hat: null, glasses: null } }), cast("badge_barry", { x: 17.25, z: 16.7, facing: -0.2, look: { outfit: "robe", color: 0xf6ead6, accent: 0x34a8a4 } })],
    marks: { left: [11.5, 1.3, 12], right: [19.5, 1.3, 12], ahead: [15.5, 2.35, 12.6], signLeft: [11.5, 2.45, 12.4], signRight: [19.5, 2.45, 12.4], signRightEdge: [20.65, 2.65, 12.4] },
  },
  // The gold lift stands open between the ice machine and the housekeeping cart.
  "way-lift": {
    size: [1200, 760], bloom: 0.2, camera: { eye: [15.5, 1.65, 18.6], at: [15.5, 1.65, 12], fov: 46, shift: 0.05 }, theme: WARM, floor: [{ tile: "CARPET", x: 8, y: LOBBY_NORTH, w: 15, h: 9 }, { tile: "CARPET", x: 15, y: 11, w: 1, h: 1 }],
    props: [
      { p: "wayCeiling", v: { w: 13, d: 8 }, at: [15.5, 16] }, { p: "hotelLift", v: { open: true }, at: [15.5, 12.05] }, { p: "wayBoard", v: { w: 1.7, h: 0.4, drop: 0 }, at: [15.5, 12.04], y: 3.08 }, { p: "wayBoard", v: { w: 1.5, h: 0.36, drop: 0 }, at: [15.5, 12.42], y: 2.74 },
      { p: "hotelIceMachine", at: [12.75, 12.75], r: 12, s: 1.1 }, { p: "hotelHousekeeping", at: [18.15, 13.3], r: -16 }, { p: "hotelRug", v: { w: 4, d: 3.2, c: 0x4a1424, c2: 0x9c4a3a }, at: [15.5, 15.2] },
      ...sconces([[13.75, 12], [17.25, 12]]), lamp(13.7, 13.6, 2.3), lamp(17.3, 13.6, 2.3), lamp(15.5, 16.6, 2.8, 6), { p: "hotelArt", v: { art: "koi", w: 1.2, h: 0.9 }, at: [18.5, 12.02] }, { p: "planter", v: { kind: "palm" }, at: [11.6, 13.1], s: 0.8 },
    ],
    people: [], marks: { left: [12.75, 1.25, 13], ahead: [15.5, 1.1, 12.2], right: [18.15, 0.75, 13.6], sign: [15.5, 2.74, 12.47], signEdge: [16.21, 2.88, 12.47] },
  },
  // Your corridor, with your door at the far end.
  "way-hall": {
    size: [1200, 760], bloom: 0.2, camera: { eye: [15.5, 1.65, 21.6], at: [15.5, 1.5, 12], fov: 44, shift: 0.02 }, theme: { ...WARM, lamps: 0.6 }, floor: [{ tile: "CARPET", x: 13, y: 11, w: 5, h: 13 }],
    props: [
      { p: "wayCeiling", v: { w: 5, d: 13 }, at: [15.5, 17.5] }, { p: "hotelRug", v: { w: 2.4, d: 12, style: "runner", c: 0x4a1424, c2: 0x7a2a3a }, at: [15.5, 17.2] }, { p: "hotelRoomDoor", v: { n: " ", hero: true, c: 0x3a1a4a }, at: [15.5, 11] },
      ...doorsAlong(13, 90, [12.8, 15.4, 18.2]), ...doorsAlong(18, -90, [12.8, 15.4, 18.2]), { p: "hotelArt", v: { art: "palms", w: 0.9, h: 0.7 }, at: [13, 16.8], r: 90 }, { p: "hotelArt", v: { art: "temple", w: 0.9, h: 0.7 }, at: [18, 16.8], r: -90 },
      { p: "wayBoard", v: { w: 2.5, h: 0.4, drop: 0.3 }, at: [15.5, 15.6], y: 2.72 }, { p: "wayBench", at: [17.3, 17.6], r: -90 }, { p: "planter", v: { kind: "palm" }, at: [13.55, 11.7], s: 0.7 }, { p: "planter", v: { kind: "palm" }, at: [17.45, 11.7], s: 0.7 }, { p: "hotelTray", v: { lid: true }, at: [17.55, 14.4], r: -80 },
      lamp(15.5, 13, 2.5, 7), lamp(15.5, 16.4, 2.6, 7), lamp(15.5, 19.6, 2.7, 6),
    ],
    people: [cast("pavilion_paula", { x: 14.15, z: 17.4, facing: 0.5, look: { outfit: "aloha", color: 0x2f8f94, hat: "sunhat", hatColor: 0xf0dcae } })],
    marks: { ahead: [15.5, 1.1, 11.2], left: [14.15, 0.75, 17.4], right: [17.2, 0.6, 17.6], sign: [15.5, 2.72, 15.65], signEdge: [16.7, 2.88, 15.65], number: [15.5, 1.93, 11.1], doorEdge: [16.12, 2.25, 11.1] },
  },
  // Three lifts, waiting for a key that works.
  "way-shut": {
    size: [1200, 760], bloom: 0.2, camera: { eye: [15.5, 1.65, 18.6], at: [15.5, 1.65, 12], fov: 46, shift: 0.05 }, theme: WARM, floor: [{ tile: "CARPET", x: 8, y: LOBBY_NORTH, w: 15, h: 9 }],
    props: [
      { p: "wayCeiling", v: { w: 13, d: 8 }, at: [15.5, 16] }, ...[12.3, 15.5, 18.7].flatMap((x) => [{ p: "hotelLift", at: [x, 12.05] }, { p: "wayBoard", v: { w: 1.5, h: 0.36, drop: 0 }, at: [x, 12.42], y: 2.74 }]), ...sconces([[13.75, 12], [17.25, 12]]), lamp(13.7, 13.6, 2.3), lamp(17.3, 13.6, 2.3), lamp(15.5, 16.6, 2.8, 6),
      { p: "hotelRug", v: { w: 7, d: 3, c: 0x4a1424, c2: 0x9c4a3a }, at: [15.5, 15] }, { p: "hotelOrchids", at: [13.9, 12.7], s: 0.8 }, { p: "hotelOrchids", at: [17.1, 12.7], s: 0.8 },
    ],
    signs: [[12.3, "Floors 1 to 20"], [15.5, "Floors 21 to 40"], [18.7, "Floors 41 to 62"]].map(([x, text]) => ({ text, at: [x, 2.74, 12.48], h: 0.17, boost: 1.2 })), people: [],
  },
  // Your own door, at arm's length.
  "way-door": {
    size: [1200, 760], bloom: 0.2, camera: { eye: [15.5, 1.5, 16.6], at: [15.5, 1.5, 12], fov: 40, shift: 0.02 }, theme: { ...WARM, lamps: 0.45 }, floor: [{ tile: "CARPET", x: 8, y: LOBBY_NORTH, w: 15, h: 9 }],
    props: [
      { p: "wayCeiling", v: { w: 13, d: 8 }, at: [15.5, 16] }, { p: "hotelRoomDoor", v: { n: " ", hero: true, c: 0x5a2c18 }, at: [15.5, 12] }, { p: "doorPlate", at: [15.5, 12.11], y: 1.93 }, ...sconces([[14.1, 12]]), lamp(14, 13.4, 2.2, 6), lamp(17, 13.4, 2.2, 6),
      { p: "hotelRug", v: { w: 3.4, d: 2.4, c: 0x4a1424, c2: 0x9c4a3a }, at: [15.5, 14] }, { p: "hotelConsole", at: [12.9, 12.05] }, { p: "hotelArt", v: { art: "koi", w: 1.2, h: 0.9 }, at: [18.1, 12.02] }, { p: "planter", v: { kind: "palm" }, at: [18.1, 12.8], s: 0.8 },
    ],
    people: [], marks: { number: [15.5, 1.93, 12.14], numberEdge: [15.86, 2.04, 12.14], lock: [15.99, 1.02, 12.15] },
  },
  // Carmen's side of the counter, with the hour in four cities on the wall.
  "front-desk": {
    size: [1200, 700], bloom: 0.18, camera: { eye: [15.5, 1.62, 10.5], at: [15.5, 1.62, 4], fov: 33, shift: 0.02 }, theme: { ...WARM, wall: "wood", floors: { CARPET: "lobbyMarble" }, ambient: { sky: 0xf0d8dc, ground: 0x6a4650, intensity: 1.05 } }, floor: [{ tile: "CARPET", x: 7, y: 4, w: 17, h: 12 }],
    props: [
      { p: "wayCeiling", v: { w: 15, d: 8, c: 0x4a3038 }, at: [15.5, 7.5] }, { p: "hotelKeyRack", v: { w: 3 }, at: [15.5, 4.3] }, { p: "hotelDesk", v: { w: 7.4, kit: "concierge" }, at: [15.5, 6.6] },
      ...CLOCKS.map(([x, y]) => ({ p: "cityClock", at: [x, 4.02], y })), { p: "wayBoard", v: { w: 2.1, h: 0.44, drop: 0 }, at: [15.5, 4.52], y: 2.4 },
      { p: "hotelAquarium", v: { w: 2.3 }, at: [18.5, 4.5] }, { p: "hotelOrchids", at: [17.45, 5.1], s: 0.8 }, lamp(13.4, 6, 2.5, 6), lamp(17.6, 6, 2.5, 5), lamp(15.4, 7.6, 2.4, 6),
    ],
    signs: [{ text: "Front desk", at: [15.5, 2.4, 4.6], h: 0.24, boost: 1.1 }], people: [cast("clerk_carmen", { x: 15.42, z: 6.1, y: 0.34, facing: 0.1 })],
    marks: { ...Object.fromEntries(CLOCKS.map(([x, y], i) => [`clock${i}`, [x, y, 4.13]])), clockEdge: [CLOCKS[0][0] + 0.25, CLOCKS[0][1], 4.13], carmen: [15.42, 1.5, 6.1] },
  },
};

export const HOTEL_SETS = {
  ...WAYS,
  ...Object.fromEntries(Object.entries(ROOMS).flatMap(([type, hours]) => hours.map((set, phase) => [`room-${type}-${phase}`, set]))),
};

/** The one thing in a room that comes and goes, cut out to stand on the coffee table. */
export const HOTEL_SPRITES = { "room-tray": { size: [260, 160], eye: [0, 0.75, 2.6], at: [0, 0.17, 0], fov: 13, props: [{ p: "supperTray" }] } };
