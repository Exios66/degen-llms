/**
 * The south half of the skyline: the airport and the 215 up to Waldorf Astoria, Aria, Vdara, Veer and the Cosmopolitan.
 *
 *   LANDMARKS_SOUTH[building.key](p, building, detail)   one building, in metres about its own x, y and ground (see ./kit.js)
 *   ordinary(p, building, detail)                        any other building, from its footprint, height and skin
 *   EXTRAS_SOUTH[name] = { x, y, ground, height, near, build(p, detail) }   what is not a building in data.js: Liberty and the roller coaster,
 *       the lion, SkyVue's two columns, the tram, the Welcome sign, the runways and the aircraft. `near` lists the buildings it
 *       stands with, for a view that leaves things out. Those with `mapped` are drawn in map metres: place them at 0, 0.
 *
 * The town is as it was in December 2026: the Tropicana is gone and the Athletics' ballpark is going up on its corner.
 */
import {
  addSkin, growOutline, hash2, hashString, insideOutline, outlineOf, rectOutline, roundOutline, scaleOutline, smoothOutline, wallsOf,
} from "./kit.js";
import { CRANES, ROADS } from "./data.js";

/** Daylight colours by the skin words of data.js. */
export const TINTS = {
  gold: 0xc98f2e, sand: 0xd6c09c, concrete: 0xb7ada0, black: 0x1f1d1c, bronze: 0x5d4a38, white: 0xe6e1d8, steel: 0x8f6a52, brick: 0x9a5a44, stone: 0xb4ada2,
  green: 0x1f8a63, blue: 0x6a93ac, silver: 0x8aa6b6, yellow: 0xd9c24a, iron: 0x6e5a44, cream: 0xe4d5b6, pink: 0xd8a49a, led: 0x2a2c34, coral: 0xc9805e, violet: 0x8f86a8, red: 0xa04a3c,
};
const PLAIN = [0xd8c6a6, 0xcbb898, 0xe2dccf, 0xb9b0a4, 0xc9a888, 0xa8b0b4, 0xd9cdb8, 0xb49a80];
const TRIM = 0xe4d5b2;
const WARM = 0xffc98a;

const box = (outline) => { const xs = outline.map((q) => q[0]); const ys = outline.map((q) => q[1]); return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; };
const long = (outline, min) => wallsOf(outline).filter((w) => w.length > min);

/** Runs `fn` with the builder set to a level of detail. */
function atDetail(p, detail, fn) { const before = p.detail; p.detail = detail; fn(); p.detail = before; }

// ─── Ordinary buildings ────────────────────────────────────────────────────

/** A hotel, a block of flats, a hall or a garage: what it is follows from its size, and its looks from its skin word and its own number. */
export function ordinary(p, b, detail = 1) {
  const o = outlineOf(b); const n = (k) => hash2(hashString(b.key) % 9973, k, 5); const { x0, x1, y0, y1 } = box(o); const wide = Math.max(x1 - x0, y1 - y0);
  const base = b.base ?? 0; const h = b.height; const storey = b.floors > 1 ? h / b.floors : 3.3;
  const color = TINTS[b.skin] ?? PLAIN[Math.floor(n(1) * PLAIN.length)];
  if (/garage/i.test(b.name)) return garage(p, b, detail);
  const glassy = ["blue", "silver", "green", "gold", "bronze", "black"].includes(b.skin);
  if (h < 34 && wide > 60) {
    // A casino floor, a mall or a hall: shops and doors along the street, a blank wall above, plant on the roof.
    p.stack(o, base, [[base + Math.min(6, h * 0.4), { color, skin: "lit", bay: 6, storey: 6, lamp: 0xffd9a0, amount: 0.7 }], [h, { color, flood: [0xffd8a8, 0.25] }]], { roof: 0xb0a698 });
    if (detail) p.plant(o, h, detail * 6, { size: 14 });
    return p;
  }
  const skin = glassy ? (b.skin === "black" || b.skin === "bronze" ? "mirror" : "glass") : ["punched", "punched", "ribbon", "fins"][Math.floor(n(2) * 4)];
  const lit = 0.26 + n(3) * 0.18; const cap = Math.min(5, h * 0.05); const wall = { color, skin, bay: 3.6 + n(4) * 1.2, storey, lit, at_: glassy ? 0.25 : 0 };
  if (!detail) return p.extrude(o, base, h, wall);
  p.stack(o, base, [[Math.min(8, h * 0.12) + base, { color, skin: "lit", bay: 5, storey: 5, amount: 0.6 }], [h - cap, wall], [h, { color: glassy ? 0xb8bcc0 : color }]]);
  p.plant(o, h, 2 + Math.round(n(6) * 2), { size: Math.min(16, (Math.min(x1 - x0, y1 - y0)) * 0.6), h: 6 });
  if (h > 60) { p.beacon([(x0 + x1) / 2, h + 6, -(y0 + y1) / 2]); if (n(7) > 0.6) p.crown(o, h - cap * 0.7, { h: 0.9, lamp: n(8) > 0.5 ? 0xe8f0ff : 0xffd8a0, amount: 0.8, at_: 0.15 + n(9) * 0.3 }); }
  return p;
}

/** Open decks: dark slots between pale parapets, with the cool lamps of a car park. */
function garage(p, b, detail) {
  const o = outlineOf(b);
  p.extrude(o, 0, b.height, { color: TINTS.concrete, skin: "ribbon", bay: 7, storey: b.height / Math.max(3, b.floors), lit: 0.85, lamp: 0x9a8a68, roof: 0x9a948c });
  if (detail) for (let i = 0; i < 6 * detail; i += 1) { const { x0, x1, y0, y1 } = box(o); const x = x0 + p.rand() * (x1 - x0); const y = y0 + p.rand() * (y1 - y0); if (insideOutline(o, x, y)) p.light([x, b.height + 6, -y], { size: 5, color: 0xe8f0ff, alpha: 0.5 }); }
  return p;
}

// ─── Mandalay Bay and its neighbours on the lot ────────────────────────────

/** The gold slab of Mandalay Bay and the W: cream foot, gold bands of glass, a deep cream cornice, and light lines doubled in the glass. */
function goldSlab(p, b, detail, h = b.height) {
  const o = outlineOf(b); const storey = 3.1;
  const gold = { color: TINTS.gold, skin: "glass", bay: 4, storey, lit: 0.3, at_: 0.42, param: 0.55, lamp: 0xffc27a };
  if (!detail) { p.stack(o, 0, [[h - 9, gold], [h, { color: TRIM, flood: [0xffc070, 0.5] }]]); return o; }
  p.stack(o, 0, [
    [11, { color: TRIM, skin: "punched", bay: 4, storey: 3.7, lit: 0.6 }], [h * 0.335, gold], [h * 0.335 + 1.6, { color: TRIM }], [h * 0.625, gold], [h * 0.625 + 1.6, { color: TRIM }],
    [h - 10.5, gold], [h - 9, { color: TRIM }], [h - 5.8, { color: TINTS.gold, skin: "ribbon", bay: 4, storey: 3.2, lit: 0.4 }], [h - 1.6, { color: TRIM, flood: [0xffc070, 0.55] }],
  ], { roof: 0xb9ac94 });
  p.extrude(growOutline(o, 1.4), h - 1.8, h, { color: 0xf0e4c6, roof: 0xb9ac94 });
  p.strips(o, 13, h - 11, { every: detail > 1 ? 13 : 20, w: detail > 1 ? 0.45 : 0.8, amount: 0.95, at_: 0.12 });
  return o;
}

/** The outside of an old Egypt: dark mirror glass between sand-coloured edges. */
const NILE = { color: 0x3c3128, skin: "mirror", bay: 4, storey: 3.5, lit: 0.26, at_: 0.12 };

const SOUTH = {
  mandalay_tower(p, b, d) {
    const h = b.height; const o = goldSlab(p, b, d); const wings = long(o, 45);
    // The name stands near the end of every wing, on both sides of it.
    for (const w of wings) { const tip = Math.hypot(...w.a) > Math.hypot(...w.b); p.nameOn(o, "MANDALAY BAY", { walls: [w], y: h - 5.4 + (d ? 0 : 0.6), h: d ? 5.6 : 7, along: tip ? 0.32 : 0.68, out: 1, param: 0.35, amount: 1.7, lamp: 0xffdf98, color: 0x6a3a22, at_: 0.1 }); }
    if (d) { p.extrude(scaleOutline(o, 0.2, 0.24), h, h + 5, { color: 0xc9b68e }); p.extrude(roundOutline(6, 8), h + 5, h + 8, { color: 0xb9a47c }); }
    for (const [x, y] of [[-88, -52], [88, -50], [-1, 100]]) p.beacon([x, h + 1.5, -y]);
    p.beacon([0, h + 9, 0]);
  },
  w_tower(p, b, d) {
    const h = b.height; const o = goldSlab(p, b, d);
    const big = { y: h - 7, h: 11, weight: 0.2, color: 0xffffff, lamp: 0xffffff, amount: 1.6, at_: 0.14, out: 1.6 };
    p.nameOn(o, "W", { toward: 0, ...big }); p.nameOn(o, "W", { toward: 270, along: 0.84, ...big }); p.nameOn(o, "W", { toward: 90, ...big }); p.nameOn(o, "W", { toward: 180, along: 0.9, ...big });
    // Skyfall: the bar on top, violet behind the glass.
    p.crown(o, h - 8.6, { h: 1, out: 0.8, lamp: 0xa060ff, color: 0x7a6a78, amount: 0.8, at_: 0.16 });
    if (d) p.extrude(rectOutline(15, 15, -19, -17), h, h + 5, { color: 0xc9b68e });
    p.beacon([-20, h + 2, -49]); p.beacon([53, h + 2, 18]);
  },
  mandalay_podium(p, b, d) {
    const o = outlineOf(b); const h = b.height;
    p.stack(o, 0, [[6, { color: 0xe0cda6, skin: "lit", bay: 5, storey: 6, amount: 0.8 }], [h - 1.4, { color: 0xd9c49a, flood: [0xffca88, 0.45] }], [h, { color: 0xeadcb8 }]], { roof: 0xb8ab94 });
    if (d) { p.plant(o, h, 10 * d, { size: 15, h: 4 }); p.crown(o, h - 1.6, { h: 0.4, lamp: 0xffb860, amount: 0.7 }); }
  },
  mandalay_porte_cochere(p, b, d) {
    // The pagoda front: lit doors, red posts and two tiers of dark copper roof with lifted eaves.
    const o = outlineOf(b); p.extrude(o, 0, 9, { color: 0xe0c890, skin: "lit", bay: 4, storey: 9, lamp: 0xffc878, amount: 1.1, roof: false });
    const eave = growOutline(o, 3); p.extrude(eave, 9, 10, { color: 0xc89a50 }); p.pyramid(eave, 10, 15, { color: 0x7a3a2c, flood: [0xffa860, 0.4] });
    if (d) { p.extrude(scaleOutline(o, 0.45), 11, 15.5, { color: 0xe0c890, skin: "lit", bay: 3, storey: 4 }); p.pyramid(growOutline(scaleOutline(o, 0.45), 2), 15.5, 21, { color: 0x7a3a2c, flood: [0xffa860, 0.5] }); p.crown(eave, 9, { h: 0.5, lamp: 0xffc060, amount: 1.4 }); }
  },
  mandalay_convention(p, b, d) {
    const o = outlineOf(b); const h = b.height;
    p.stack(o, 0, [[9, { color: 0xd8cbb0, skin: "lit", bay: 8, storey: 9, amount: 0.55 }], [h - 2, { color: 0xdccfb4, flood: [0xffd8a8, 0.3] }], [h, { color: 0xeee2c8 }]], { roof: 0xd2ccc0 });
    if (d) p.plant(o, h, 14 * d, { size: 18, h: 4, color: 0xb8b2aa });
  },
  mandalay_west_wing(p, b, d) { ordinary(p, b, d); },
  mandalay_beach_stage(p, b, d) {
    const o = outlineOf(b); p.extrude(o, 0, 5, { color: 0xcbb68e, roof: 0xb8a98c });
    // The stage: a truss roof on four legs, open to the water.
    const legs = [[-52, -4], [-20, -4], [-20, 28], [-52, 28]];
    for (const [x, y] of legs) p.block(1.6, 14, 1.6, { at: [x, 0, -y], color: 0x3a3a40 });
    p.extrude([[-55, -7], [-17, -7], [-17, 31], [-55, 31]], 14, 17, { color: 0x2c2c32, roof: 0x3a3a42 });
    if (d) p.string([[-19, 13.5, 6], [-19, 13.5, -30]], 6, { size: 3, color: 0x9ad8ff, twinkle: 2 });
  },
  michelob_arena(p, b, d) {
    const o = outlineOf(b); const h = b.height;
    p.stack(o, 0, [[h * 0.3, { color: 0xc8b48c, skin: "lit", bay: 6, storey: 9, amount: 0.7 }], [h - 6, { color: 0xd4c09a, flood: [0xffc890, 0.5] }]], { roof: false });
    p.extrude(o, h - 6, h, { top: scaleOutline(o, 0.86), color: 0xb09a72, roof: 0xcfc7b6 }); if (d) p.crown(o, h - 6.6, { h: 0.7, lamp: 0xffa94a, amount: 1 });
  },
  four_seasons(p, b, d) { tiled(p, b, d); },
  moorea(p, b, d) { tiled(p, b, d); },
};

/** Cream walls under a low hipped roof of clay tiles. */
function tiled(p, b, d) {
  const o = outlineOf(b); const h = b.height;
  p.extrude(o, 0, h * 0.7, { color: 0xe3cfa8, skin: "punched", bay: 4, storey: 3.6, lit: 0.45, flood: [0xffd59a, 0.4], roof: false });
  p.extrude(growOutline(o, 1), h * 0.7, h, { top: growOutline(o, -4), color: 0xa9674a, roof: 0xa06045 }); if (d) p.crown(o, h * 0.66, { h: 0.3, lamp: 0xffc070, amount: 0.7 });
}

// ─── Luxor ─────────────────────────────────────────────────────────────────

Object.assign(SOUTH, {
  luxor_pyramid(p, b, d) {
    const o = outlineOf(b); const h = b.height; const lid = 0.955;
    const at = (k) => scaleOutline(o, 1 - k);
    p.extrude(o, 0, h * lid, { top: at(lid), color: 0x2b2622, skin: "mirror", bay: 3.8, storey: 3.5, lit: 0.07, at_: 0.08, smooth: 2, roof: false, lamp: 0xffcf8a });
    // The clear cap over the lamp room.
    p.pyramid(at(lid), h * lid, h, { color: 0xd8dde0, skin: "lit", lamp: 0xeaf2ff, amount: 2.2, at_: 0.5 });
    const line = { skin: "line", color: 0x8a8076, lamp: 0xf4f6ff, amount: 1.25, param: 1.3, at_: 0.12 };
    for (const [x, y] of o) p.bar([x, 1, -y], [x * (1 - lid), h * lid, -y * (1 - lid)], d ? 1.1 : 1.5, line);
    // The strongest searchlight on earth: straight up, and faint until the sky is dark.
    p.beam([0, h, 0], [0, h + 900, 0], { w0: 3, w1: 13, color: 0xcfe0ff, alpha: 1.1, at_: 0.55 }); p.light([0, h + 1, 0], { size: 26, color: 0xdfeaff, alpha: 0.9, at_: 0.55 });
    if (d > 1) for (let i = 0; i < 14; i += 1) p.light([(p.rand() - 0.5) * 5, h + 8 + p.rand() ** 1.6 * 150, (p.rand() - 0.5) * 5], { size: 0.8, px: 1, color: 0xffffff, alpha: 0.7, twinkle: 5, at_: 0.6 });
    p.beacon([1, h + 1, 0]);
  },
  luxor_podium(p, b, d) { ordinary(p, b, d); },
  luxor_obelisk(p, b, d) {
    const h = b.height; const foot = 2.9; const neck = 2; const sandy = { color: 0xc9a873, flood: [0xffd9a0, 0.75] };
    p.block(11, 3, 11, sandy); p.extrude(rectOutline(foot * 2, foot * 2), 3, h - 4, { top: rectOutline(neck * 2, neck * 2), ...sandy, roof: false }); p.pyramid(rectOutline(neck * 2, neck * 2), h - 4, h, { color: 0xe0b84a, flood: [0xffe0a0, 1] });
    if (d) for (const face of [90, 270, 0, 180]) [..."LUXOR"].forEach((c, i) => { const a = (face * Math.PI) / 180; const y = h * 0.74 - i * 3.7; p.word(c, { at: [Math.sin(a) * 2.7, y, -Math.cos(a) * 2.7], face, h: 2.8, color: 0x9a6a20, lamp: 0xffd35c, amount: 1.3 }); });
    // The picture board beside it.
    p.block(2.6, 26, 9, { at: [2, 0, -15], color: 0xb89a68, flood: [0xffd9a0, 0.3] }); for (const face of [90, 270]) p.group({ at: [2, 15, -15], turn: face }, () => p.block(8, 9, 0.4, { at: [0, -1, 1.5], color: 0x20222c, skin: "screen", amount: 1.1, param: 1, roof: false }));
  },
  luxor_sphinx(p, b, d) {
    const stone = { color: 0xd8b57a, flood: [0xffcf8a, 0.95] }; const seg = d > 1 ? 12 : d ? 8 : 5;
    // Lying towards the Strip: haunches, back, chest, and two long paws with the doors between them.
    const ball = (x, y, z, rx, ry, rz) => p.sphere(1, { at: [x, y, z], scale: [rx, ry, rz], seg, ...stone });
    p.extrude(rectOutline(58, 19, -10, 1), 0, 9, stone); ball(-11, 9.5, -1, 30, 7.5, 9.8); ball(-31, 9, -1, 9, 8.4, 10); p.mirror((s) => ball(-26, 6.5, -1 + s * 8.4, 11, 7.6, 3.6));
    p.mirror((s) => { p.block(44, 5.6, 6, { at: [24, 0, -1 + s * 8.2], ...stone }); ball(46, 3, -1 + s * 8.2, 3.5, 3, 3); ball(14, 9, -1 + s * 8, 9, 8, 4); });
    p.extrude(rectOutline(14, 15, 16, 1), 0, 21, { top: rectOutline(7, 11, 18, 1), ...stone });
    p.block(0.6, 8, 8, { at: [26, 0, -1], color: 0x3a2a18, skin: "lit", lamp: 0xffc060, amount: 1.4 });
    // The striped headcloth, wide at the shoulders, and the face in front of it.
    const bands = d > 1 ? 12 : d ? 8 : 4; const half = (k) => (k < 0.62 ? 10.5 - k * 3 : 8.6 * Math.sqrt(Math.max(0.02, 1 - ((k - 0.62) / 0.42) ** 2)));
    for (let i = 0; i < bands; i += 1) { const k0 = i / bands; const k1 = (i + 1) / bands; const r = (k) => rectOutline(9 - k * 1.5, half(k) * 2, 17 + k, 1); p.extrude(r(k0), 15 + k0 * 18.5, 15 + k1 * 18.5, { top: r(k1), color: i % 2 ? 0x2f5fa8 : 0xe0b13f, flood: stone.flood, roof: i === bands - 1 ? 0xe0b13f : false }); }
    p.sphere(1, { at: [21.5, 26, -1], scale: [4.4, 6, 5], seg, ...stone, color: 0xe2c08a }); p.block(1.6, 4.5, 1.8, { at: [24, 15.5, -1], color: 0x2f5fa8 });
    if (d) { p.mirror((s) => p.block(0.7, 0.9, 1.9, { at: [25.6, 26.8, -1 + s * 2], color: 0x2a2018 })); p.block(1.4, 2.4, 1.1, { at: [25.6, 23.8, -1], ...stone }); p.block(0.6, 0.6, 2.8, { at: [25.4, 22.4, -1], color: 0x8a4a34 }); }
  },
});
for (const side of ["west", "east"]) SOUTH[`luxor_${side}_tower`] = (p, b, d) => {
  const o = outlineOf(b); const h = b.height; p.stack(o, 0, [[h - 4, NILE], [h, { color: 0xc8a66b, flood: [0xffc877, 0.6] }]]);
  if (d) { p.strips(o, 2, h - 4, { every: 95, w: 1, over: 40, skin: "wall", color: 0xc8a66b }); p.plant(o, h, 2, { size: 12, h: 5 }); p.crown(o, h - 4, { h: 0.5, lamp: 0xffc877, amount: 0.8 }); }
  p.beacon([0, h + 2, 45]); p.beacon([0, h + 2, -45]);
};
for (let i = 1; i <= 8; i += 1) SOUTH[`luxor_steps_${i}`] = (p, b, d) => {
  // Five even steps down each arm; the map keeps them as a high part and a low part.
  const { x0, x1, y0, y1 } = box(outlineOf(b)); const out = Math.sign(b.x - (b.x < -118 ? -187 : -49)); const heights = b.height > 50 ? [70, 60] : [50, 40, 30]; const w = (x1 - x0) / heights.length;
  heights.forEach((h, k) => {
    const x = out > 0 ? x0 + (k + 0.5) * w : x1 - (k + 0.5) * w; const o = rectOutline(w, y1 - y0, x, (y0 + y1) / 2);
    p.stack(o, 0, [[h - 3, NILE], [h, { color: 0xc8a66b, flood: [0xffc877, 0.6] }]]); if (d > 1) p.crown(o, h - 3, { h: 0.4, lamp: 0xffc877, amount: 0.7 });
  });
};

// ─── Excalibur ─────────────────────────────────────────────────────────────

const ROOFS = { red: [0xb8322b, 0xff6048], blue: [0x2e4f9a, 0x6a90ff], gold: [0xd6a23a, 0xffc860] };
const FLOOD = [0xffeed0, 0.42];
/** Teeth along the top of a wall. */
function battlements(p, o, y, color, size = 6) {
  const every = p.detail > 1 ? size : 10;
  for (const w of wallsOf(o)) for (let k = 0, n = Math.floor(w.length / every); k < n; k += 1) {
    const t = (k + 0.5) / n; const x = w.a[0] + (w.b[0] - w.a[0]) * t; const z = w.a[1] + (w.b[1] - w.a[1]) * t; 
    if (p.detail > 1) { p.extrude(rectOutline(every * 0.5, 1.4, x, z, w.face + 90), y, y + 2.4, { color, flood: FLOOD, roof: color }); continue; }
    const [ux, uy] = [((w.b[0] - w.a[0]) / w.length) * every * 0.25, ((w.b[1] - w.a[1]) / w.length) * every * 0.25]; p.quad([[x - ux, y, uy - z], [x + ux, y, -uy - z], [x + ux, y + 2.4, -uy - z], [x - ux, y + 2.4, uy - z]], { color, flood: FLOOD });
  }
}
function turret(p, x, y, r, h, roof, d, foot = 0) {
  const white = { color: 0xece6da, flood: FLOOD }; const neck = foot + (h - foot) * 0.66; const seg = d > 1 ? 14 : d ? 8 : 5; const [paint, glow] = ROOFS[roof];
  p.lathe(d > 1 ? [[r, foot], [r, neck - r * 0.7], [r * 1.22, neck], [r * 1.22, neck + 2.6]] : [[r, foot], [r * 1.15, neck + 2.6]], { at: [x, 0, -y], seg, ...white, uvCells: null });
  if (d > 1) p.lathe([[r * 1.01, neck - r * 2.2], [r * 1.01, neck - r * 0.9]], { at: [x, 0, -y], seg, color: 0xece6da, skin: "punched", uvCells: [6, 1], lit: 0.6, flood: FLOOD });
  p.lathe(d > 1 ? [[r * 1.3, neck + 2.4], [r * 0.62, neck + (h - neck) * 0.5], [0.05, h]] : [[r * 1.3, neck + 2.4], [0.05, h]], { at: [x, 0, -y], seg, color: paint, flood: [glow, 1], uvCells: null });
  if (d > 1) { p.bar([x, h, -y], [x, h + 4, -y], 0.35, { color: 0xe6c25a }); p.tri([x, h + 4, -y], [x, h + 2.4, -y], [x + 3.4, h + 3.2, -y], { color: paint }); }
}
for (const side of ["north", "south"]) SOUTH[`excalibur_${side}_tower`] = (p, b, d) => {
  const o = outlineOf(b); const h = b.height; const white = { color: 0xece6da, skin: "punched", bay: 3.8, storey: h / 28, lit: 0.34, flood: [0xfff0d8, 0.09] };
  p.stack(o, 0, [[h - 5, white], [h, { color: 0xf0eadf, flood: [0xfff0d8, 0.16] }]]);
  if (!d) return;
  battlements(p, o, h, 0xf0eadf, d > 1 ? 5 : 9);
  for (const toward of side === "north" ? [0, 270] : [180, 90]) p.nameOn(o, "EXCALIBUR", { toward, y: h - 6, h: 6.5, color: 0xc33a2e, lamp: 0xff5a3c, amount: 1.4, weight: 0.2, along: 0.5 });
  p.beacon([0, h + 3, side === "north" ? -30 : 20]);
};
SOUTH.excalibur_podium = (p, b, d) => {
  const o = outlineOf(b); const h = b.height; p.stack(o, 0, [[5, { color: 0xcfc2ad, skin: "lit", bay: 5, storey: 5, amount: 0.6 }], [h, { color: 0xd8ccb8, flood: [0xffe0b8, 0.55] }]], { roof: 0xb8aea0 });
  if (d > 1) battlements(p, o, h, 0xd8ccb8, 9);
};
for (const k of ["ne", "sw"]) SOUTH[`excalibur_keep_${k}`] = (p, b, d) => {
  const o = outlineOf(b); const h = b.height; p.extrude(o, 0, h, { color: 0xe4dccd, skin: "punched", bay: 6, storey: 7, lit: 0.4, flood: FLOOD }); if (d) battlements(p, o, h, 0xece6da, 6);
  p.extrude(scaleOutline(o, 0.55), h, h + 9, { color: 0xece6da, skin: "punched", bay: 5, storey: 4.5, lit: 0.4, flood: FLOOD }); if (d) battlements(p, scaleOutline(o, 0.55), h + 9, 0xece6da, 6);
  // The smaller towers between the ones on the map.
  if (d) [["red", 0.72, 0.1, 43], ["blue", -0.7, -0.2, 41], ["gold", 0.05, 0.62, 46], ["blue", 0.1, -0.7, 40]].forEach(([roof, u, v, top], i) => { const q = o[Math.floor((i / 4) * o.length)]; turret(p, q[0] * (0.55 + u * 0.05), q[1] * (0.55 + v * 0.05), 3, top, roof, d, 12); });
};
for (let i = 1; i <= 12; i += 1) SOUTH[`excalibur_turret_${i}`] = (p, b, d) => { const { x0, x1 } = box(outlineOf(b)); turret(p, 0, 0, Math.min(5.4, (x1 - x0) * 0.42), b.height, b.roof, d); };

// ─── New York-New York ─────────────────────────────────────────────────────

const masonry = (color, extra = {}) => ({ color, skin: "fins", bay: 3.2, storey: 3.1, lit: 0.3, flood: [0xfff1d6, 0.12], ...extra });
const TOPLIT = [0xfff1d6, 0.8];
/** A slab with a stone foot, a cornice and, on top, a smaller storey or two that the floodlights catch. */
function manhattan(p, b, d, color, { skin = "punched", cap = 0.08, trim = 0xd8cdb8, step = 0.72 } = {}) {
  const o = outlineOf(b); const h = b.height; const shaft = h * (1 - cap);
  p.stack(o, 0, [[h * 0.14, masonry(trim, { skin: "punched" })], [shaft - 2.5, masonry(color, { skin })], [shaft, { color: trim, flood: TOPLIT }]]);
  p.extrude(scaleOutline(o, step), shaft, h, masonry(color, { skin, flood: TOPLIT })); if (d) p.extrude(scaleOutline(o, step * 0.5), h, h + 4, { color: trim, flood: TOPLIT });
  p.beacon([0, h + 5, 0]);
}
Object.assign(SOUTH, {
  nyny_1: (p, b, d) => manhattan(p, b, d, 0x8d5a3c),
  nyny_2: (p, b, d) => manhattan(p, b, d, 0xc7a77a),
  nyny_3(p, b, d) {
    // The Century: brick, with a pair of lanterns.
    const o = outlineOf(b); const h = b.height; p.stack(o, 0, [[h * 0.84, masonry(0x8a4a3a)], [h * 0.87, { color: 0xd8cdb8, flood: TOPLIT }]]);
    p.mirror((s) => { p.extrude(rectOutline(9, 9, s * 6, s * -6, 45), h * 0.87, h * 0.96, masonry(0x9a5a44, { flood: TOPLIT })); p.extrude(rectOutline(6, 6, s * 6, s * -6, 45), h * 0.96, h, { color: 0xd8cdb8, flood: TOPLIT }); }); p.beacon([6, h + 1, 6]);
  },
  nyny_4: (p, b, d) => manhattan(p, b, d, 0xa9a39a, { skin: "fins", cap: 0.12 }),
  nyny_5(p, b, d) { const o = outlineOf(b); const h = b.height; p.stack(o, 0, [[h - 5, { color: 0x3c3630, skin: "mirror", bay: 2.4, storey: 3.3, lit: 0.3 }], [h, { color: 0x4a4038 }]]); if (d) p.plant(o, h, 1, { size: 9, h: 4 }); p.beacon([0, h + 2, 0]); },
  nyny_6: (p, b, d) => manhattan(p, b, d, 0xd8cdb8, { cap: 0.1 }),
  nyny_7: (p, b, d) => manhattan(p, b, d, 0x7a4638),
  nyny_8: (p, b, d) => manhattan(p, b, d, 0x6d7f86, { step: 0.6 }),
  nyny_empire(p, b, d) {
    const o = outlineOf(b); const h = b.height; const grey = masonry(0xb4aea4); const top = masonry(0xbdb7ac, { flood: TOPLIT });
    [[0, 0.44, 1, grey], [0.44, 0.7, 0.84, grey], [0.7, 0.86, 0.68, grey], [0.86, 0.95, 0.52, top], [0.95, 1, 0.36, top]].forEach(([a, z, s, skin]) => p.extrude(scaleOutline(o, s), h * a, h * z, { ...skin, roof: 0xa9a39a }));
    p.lathe([[5, h], [4.4, h + 7], [2.6, h + 9], [2.2, h + 12], [0.5, h + 13], [0.25, b.mast]], { seg: 8, color: 0xc4c6c8, skin: "sign", lamp: 0xffffff, amount: 0.9, at_: 0.14, uvCells: null });
    if (d) p.crown(scaleOutline(o, 0.52), h * 0.95 - 0.8, { h: 0.8, lamp: 0xffffff, amount: 1.2 }); p.beacon([0, b.mast, 0]);
  },
  nyny_chrysler(p, b, d) {
    const h = b.height; const w = 17; const pale = masonry(0xd9d4c8); const steel = { color: 0xc6ccd0, skin: "mirror", at_: 0.7, lit: 0, flood: [0xfff6de, 0.7] };
    p.extrude(outlineOf(b), 0, h * 0.42, pale); p.extrude(rectOutline(w, w - 2), h * 0.42, h * 0.8, pale); p.extrude(rectOutline(w * 0.8, w * 0.8 - 1), h * 0.8, h * 0.88, masonry(0xe2ddd0, { flood: TOPLIT }));
    // The crown: arches of steel, one inside the other, with lit triangles in them, and the needle.
    const arch = (r, y) => Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return [Math.cos(a) * r, y + Math.sin(a) * r * 1.35]; });
    const rows = d > 1 ? 5 : d ? 3 : 2;
    for (let i = 0; i < rows; i += 1) {
      const k = i / rows; const r = w * 0.4 * (1 - k * 0.82); const y = h * 0.88 + k * (h * 0.17); const line = arch(r, y);
      for (const turn of [0, 90, 180, 270]) p.group({ turn }, () => {
        const z = r; const coat = p._coat(steel); for (let j = 0; j + 1 < line.length; j += 1) p.tri([0, y, z], [line[j][0], line[j][1], z], [line[j + 1][0], line[j + 1][1], z], steel, null, coat);
        for (let j = 0; j + 1 < line.length; j += 1) p.quad([[line[j][0], line[j][1], z], [line[j][0] * 0.4, line[j][1] + r * 0.5, 0], [line[j + 1][0] * 0.4, line[j + 1][1] + r * 0.5, 0], [line[j + 1][0], line[j + 1][1], z]], steel, null, coat);
        if (d) for (let j = 1; j < 8; j += 2) { const [x, yy] = line[j]; const a = (j / 8) * Math.PI; const s = r * 0.2; p.tri([x * 0.62 - Math.sin(a) * s, y + (yy - y) * 0.62 + Math.cos(a) * s, z + 0.3], [x * 0.62 + Math.sin(a) * s, y + (yy - y) * 0.62 - Math.cos(a) * s, z + 0.3], [x * 0.9, y + (yy - y) * 0.9, z + 0.3], { skin: "sign", color: 0x6a7278, lamp: 0xfff2d0, amount: 1.8 }); }
      });
    }
    p.lathe([[2.2, h * 1.02], [0.9, h * 1.12], [0.2, b.mast]], { seg: 6, color: 0xd6dadc, flood: [0xfff6de, 1], uvCells: null }); p.beacon([0, b.mast, 0]);
  },
  nyny_podium(p, b, d) {
    const o = outlineOf(b); const h = b.height; p.stack(o, 0, [[6, { color: 0xb59a80, skin: "lit", bay: 5, storey: 6, amount: 1 }], [h, masonry(0x9a6a50, { skin: "punched", bay: 5, lit: 0.5 })]], { roof: 0xa89c8e });
    if (d) { p.plant(o, h, 6 * d, { size: 12, h: 7 }); p.nameOn(o, "NEW YORK NEW YORK", { toward: 146, y: h - 5, h: 6, lamp: 0xffcc4d, color: 0xe7c65a, amount: 1.7 }); p.nameOn(o, "NEW YORK NEW YORK", { toward: 78, y: h - 5, h: 6, lamp: 0xffcc4d, color: 0xe7c65a, amount: 1.7 }); }
  },
});

// ─── MGM Grand, the Signature, OYO, the ballpark ───────────────────────────

const EMERALD = { color: TINTS.green, skin: "glass", bay: 4, storey: 3, lit: 0.18, at_: 0.06, param: 0.6, lamp: 0xe8ffb8, flood: [0x40ffa8, 0.8] };
const MGM_TOP = { color: 0x176b4f, flood: [0x40ffa8, 1] };
Object.assign(SOUTH, {
  mgm_grand(p, b, d) {
    const o = outlineOf(b); const h = b.height; p.stack(o, 0, [[h - 6, EMERALD], [h, MGM_TOP]], { roof: 0x7e8a84 });
    if (d) p.extrude(rectOutline(22, 22, -13, 0), h, h + 6, { color: 0x3f6a5a });
    for (const [toward, along] of [[0, 0.5], [180, 0.5], [90, 0.5]]) p.nameOn(o, "MGM GRAND", { toward, along, y: h - 4, h: d ? 6 : 8, out: 1, color: 0xf0e6c0, lamp: 0xffe9a8, amount: 1.9, weight: 0.2, at_: 0.1, fit: 1.25 });
    const west = wallsOf(o).filter((w) => w.length > 70 && Math.cos(((w.face - 270) * Math.PI) / 180) > 0.9); if (d && west.length) p.nameOn(o, "MGM GRAND", { walls: west.slice(0, 1), y: h - 4, h: 7, color: 0xf0e6c0, lamp: 0xffe9a8, amount: 1.9, weight: 0.2 });
    p.beacon([-13, h + 7, 115]); p.beacon([-13, h + 7, -115]); p.beacon([100, h + 2, 0]);
  },
  mgm_grand_steps: (p, b, d) => terrace(p, b, d, [24, 26, 28]),
  mgm_grand_west: (p, b, d) => terrace(p, b, d, [18, 18, 18, 20, 22]),
  mgm_podium(p, b, d) {
    const o = outlineOf(b); const h = b.height; p.stack(o, 0, [[7, { color: 0x2f7a62, skin: "lit", bay: 6, storey: 7, amount: 0.9, lamp: 0xffe0a0 }], [h, { color: 0x2f7a62, flood: [0x40ffa8, 0.6] }]], { roof: 0x9aa09a });
    if (d) p.plant(o, h, 10 * d, { size: 16, h: 5 });
  },
  mgm_arena(p, b, d) { const o = outlineOf(b); const h = b.height; p.stack(o, 0, [[h - 5, { color: 0x3c8a70, flood: [0x40ffa8, 0.6] }]], { roof: false }); p.extrude(o, h - 5, h, { top: scaleOutline(o, 0.8), color: 0xa8aca4, roof: 0xc4c6be }); if (d) p.plant(o, h, 4); },
  oyo_tower(p, b, d) { const o = outlineOf(b); const h = b.height; p.stack(o, 0, [[h - 3, { color: 0xd9cdb8, skin: "punched", bay: 3.6, storey: h / 20, lit: 0.3 }], [h, { color: 0xe8dfce }]]); p.nameOn(o, "OYO", { toward: 180, y: h - 8, h: 9, color: 0xe23b3b, lamp: 0xff4a4a, amount: 1.4, weight: 0.22 }); p.nameOn(o, "OYO", { toward: 270, along: 0.8, y: h - 8, h: 9, color: 0xe23b3b, lamp: 0xff4a4a, amount: 1.4, weight: 0.22 }); if (d) p.plant(o, h, 2, { size: 8 }); p.beacon([0, h + 3, 0]); },
  showcase(p, b, d) {
    ordinary(p, b, d);
    // The ten-storey bottle on the front of the mall.
    p.lathe([[4.6, 0], [5, 2], [4.2, 9], [5.2, 15], [4.6, 20], [2, 26], [1.7, 30], [2.1, 30.5], [2.1, 32]], { at: [-19, 0, -30], seg: d ? 12 : 8, color: 0x2f8a5a, skin: "sign", lamp: 0x4affa0, amount: 0.5, param: 0.2, uvCells: null });
    p.group({ at: [-20, 11, 10], turn: 270 }, () => p.block(40, 11, 0.6, { color: 0x22242c, skin: "screen", amount: 1.1, param: 1 }));
  },
});
for (let i = 1; i <= 3; i += 1) SOUTH[`signature_${i}`] = (p, b, d) => {
  const o = outlineOf(b); const h = b.height; p.stack(o, 0, [[h * 0.06, { color: 0xcfd3d2, skin: "lit", amount: 0.6, storey: 8 }], [h - 5, { color: 0xd4d8d7, skin: "ribbon", bay: 4, storey: h / 39, lit: 0.34 }], [h, { color: 0xe4e6e4 }]]);
  if (d) { p.uprights([[(o[0][0] + o[o.length - 1][0]) / 2, (o[0][1] + o[o.length - 1][1]) / 2]], 8, h, { skin: "mirror", color: 0x6f8fa3, t: 5 }); p.plant(o, h, 2, { size: 14, h: 7, color: 0xd0d3d2 }); }
  p.crown(o, h - 1.2, { h: 0.9, lamp: 0xe9f2ff, amount: 0.9, at_: 0.2 }); if (i === 1) p.nameOn(o, "SIGNATURE", { toward: 190, y: h - 6, h: 4.5, lamp: 0xffffff, color: 0xffffff, amount: 1.3 }); p.beacon([0, h + 8, 0]);
};

/** The west arm of MGM Grand comes down like stairs; the floors of each step from the outer end to the hub. */
function terrace(p, b, d, floors) {
  const { x0, x1, y0, y1 } = box(outlineOf(b)); const w = (x1 - x0) / floors.length;
  for (let i = 0; i < floors.length; i += 1) {
    let j = i; while (floors[j + 1] === floors[i]) j += 1;
    const h = floors[i] * 2.98; const o = rectOutline(w * (j - i + 1), y1 - y0, x0 + (w * (i + j + 1)) / 2, (y0 + y1) / 2); p.stack(o, 0, [[h - 4, EMERALD], [h, MGM_TOP]], { roof: 0x7e8a84 });
    if (d && !i && floors[0] === 18) p.nameOn(o, "MGM GRAND", { toward: 180, along: 0.2, y: h - 5.5, h: 6, color: 0xf0e6c0, lamp: 0xffe9a8, amount: 1.7, weight: 0.2 }); i = j;
  }
}

/** The Athletics' ballpark in the winter of 2026: a raw bowl, four steel arches over it, the fifth on its props, and cranes. */
SOUTH.ballpark = (p, b, d) => {
  const n = d > 1 ? 40 : d ? 24 : 16; const o = smoothOutline(outlineOf(b), n); const rim = b.bowl + 6; const steel = { color: 0x8a5238 }; const grey = 0xb7ada0;
  // Low towards the north-west, where the glass wall will look at the Strip.
  const lip = (y) => (i) => y * (1 - 0.42 * Math.max(0, Math.cos(Math.atan2(o[i][0], o[i][1]) - (b.face * Math.PI) / 180)) ** 2);
  p.loft([[0, scaleOutline(o, 0.95)], [8, scaleOutline(o, 0.96)], [8.1, o], [lip(rim * 0.55), o]], { color: grey, skin: "ribbon", bay: 9, storey: 7, lit: 0.25, lamp: 0xe8f0ff });
  p.loft([[lip(rim * 0.55), scaleOutline(o, 0.98)], [lip(rim), scaleOutline(o, 1.02)]], { color: 0x7b4a36, skin: "fins", bay: 9, storey: 9, lit: 0.12, lamp: 0xe8f0ff });
  p.loft([[lip(rim), scaleOutline(o, 1.02)], [lip(rim - 2), scaleOutline(o, 0.94)], [15, scaleOutline(o, 0.74)], [14, scaleOutline(o, 0.7)], [2, scaleOutline(o, 0.48)]], { color: 0xa79c8e, skin: "ribbon", bay: 6, storey: 1.6, lit: 0 });
  p.slab(scaleOutline(o, 0.5), 2.1, { color: 0x8a6a48 });
  // Box trusses that spring from the ground north-west and south-east.
  const count = 5; const steps = d > 1 ? 18 : d ? 12 : 8; const a = (118 * Math.PI) / 180; const u = [Math.sin(a), Math.cos(a)]; const v = [u[1], -u[0]];
  for (let i = 0; i < count; i += 1) {
    const off = (i - 2) * 36; const half = [78, 98, 106, 98, 78][i]; const top = [66, 80, b.height, 78, 60][i]; const part = i === 4;
    const at = (t, s = 0, lift = 0) => { const x = u[0] * half * t + v[0] * (off + s); const y = u[1] * half * t + v[1] * (off + s); return [x, top * (1 - Math.abs(t) ** 2.3) * 0.94 + 4 + lift, -y]; };
    for (let k = 0; k < steps; k += 1) {
      const t0 = (k / steps) * 2 - 1; const t1 = ((k + 1) / steps) * 2 - 1; if (part && t0 > -0.35 && t1 < 0.3) continue;
      if (!d) { p.bar(at(t0), at(t1), 1.5, steel); p.bar(at(t0, 0, 5), at(t1, 0, 5), 1.5, steel); continue; }
      p.bar(at(t0, -2.5), at(t1, -2.5), 1.1, steel); p.bar(at(t0, 2.5), at(t1, 2.5), 1.1, steel); p.bar(at(t0, 0, 5), at(t1, 0, 5), 1.3, steel);
      p.bar(at(t0, k % 2 ? -2.5 : 2.5), at(t1, 0, 5), 0.7, steel); if (d > 1) p.bar(at(t0, 0, 5), at(t1, k % 2 ? 2.5 : -2.5), 0.7, steel);
    }
    if (part) for (const t of [-0.35, 0.3]) { const q = at(t); p.block(4, q[1], 4, { at: [q[0], 0, q[2]], color: 0xd77a2c, skin: "fins", bay: 2, lit: 0 }); p.string([q, [q[0] + 8, q[1], q[2]]], 3, { size: 7, px: 2.5, color: 0xeef4ff, alpha: 1 }); }
    if (i === 2) p.beacon(at(0, 0, 8));
  }
  CRANES.forEach(([x, y, h], i) => crane(p, x - b.x, y - b.y, h, i, d));
  // Work goes on under lights.
  scaleOutline(o, 0.98).forEach(([x, y], i) => { if (i % (n / 8) === 1) p.light([x, lip(rim)(i) + 7, -y], { size: 7, px: 2.2, color: 0xeef4ff, alpha: 0.75, at_: 0.08 }); });
};

/** A tower crane: lattice mast, long jib, short counter-jib with its weight, cab and tie bars. */
function crane(p, x, y, h, i, d) {
  const color = i % 2 ? 0xe8e2d2 : 0xc8352b; const paint = { color, skin: d > 1 ? "fins" : "wall", lit: 0, bay: 1.6 }; const a = 0.7 + i * 1.9; const [s, c] = [Math.sin(a), Math.cos(a)]; const at = (r, up) => [x + s * r, up, -(y + c * r)];
  p.bar(at(0, 0), at(0, h), 2.2, paint); p.bar(at(0, h), at(0, h + 9), 1.4, { color }, 0.5); p.bar(at(-18, h), at(58, h), 1.6, { color }); p.block(4, 5, 4, { at: at(-16, h - 5), color: 0x8a8680 });
  if (d) { p.bar(at(0, h + 9), at(40, h + 1), 0.35, { color }); p.bar(at(0, h + 9), at(-15, h + 1), 0.35, { color }); p.block(2.4, 2.6, 2.4, { at: at(2.4, h - 3), color: 0xf0f0ea, skin: "lit" }); p.bar(at(38, h), at(38, h * 0.55), 0.3, { color: 0x333333 }); }
  p.beacon(at(58, h + 1)); p.beacon(at(0, h + 10));
}

// ─── Allegiant Stadium, T-Mobile Arena ─────────────────────────────────────

/** A light that runs round a smooth ring of points at a height that follows `y(t)`, t from 0 to 1 round it. */
function ribbon(p, rings, y, from, to, t, o) {
  const n = rings[0][1].length; const spot = (k) => {
    const i = ((k % n) + n) % n; const up = y(k / n); let r = 0; while (r < rings.length - 2 && rings[r + 1][0] < up) r += 1;
    const [y0, a] = rings[r]; const [y1, z] = rings[r + 1]; const f = (up - y0) / (y1 - y0); return [(a[i][0] + (z[i][0] - a[i][0]) * f) * 1.006, up, -(a[i][1] + (z[i][1] - a[i][1]) * f) * 1.006];
  };
  for (let k = from; k < to; k += 1) p.bar(spot(k), spot(k + 1), t, o);
}
SOUTH.allegiant = (p, b, d) => {
  const n = d > 1 ? 48 : d ? 28 : 16; const o = smoothOutline(outlineOf(b), n); const h = b.height; const s = (k) => scaleOutline(o, k);
  const wall = d ? [[0, s(0.9)], [12, s(0.94)], [30, s(0.99)], [42, s(1)], [51, s(0.985)], [57, s(0.95)]] : [[0, s(0.9)], [42, s(1)], [57, s(0.95)]];
  p.loft(wall, { color: 0x1b1d21, skin: "mirror", bay: 6, storey: 6, lit: 0, at_: 0.02, param: 1 });
  // A low roof of pale pillows.
  p.loft([[57, s(0.95)], [61, s(0.84)], [65.5, s(0.6)], [h - 0.6, s(0.3)], [h, s(0.02)]], { color: 0xc9ced3, skin: "ribbon", bay: 12, storey: 11, lit: 0, flood: [0xeef3ff, 0.12] });
  const line = { skin: "line", color: 0xc9ccd0, lamp: 0xf4f8ff, amount: 1.35, at_: 0.1 }; const t = d ? 0.9 : 1.5; const T = Math.PI * 2;
  ribbon(p, wall, (k) => 47 + 4 * Math.sin(k * T + 0.6), 0, n, t, line); ribbon(p, wall, (k) => 34 + 9 * Math.sin(k * T * 2 + 1.4), 0, n, t, line); if (d) ribbon(p, wall, (k) => 20 + 11 * Math.sin(k * T * 2 + 2.6), 0, n, t, line);
  const near = (deg) => { let best = 0; let top = -2; o.forEach(([x, y], i) => { const a = (deg * Math.PI) / 180; const v = (x * Math.sin(a) + y * Math.cos(a)) / Math.hypot(x, y); if (v > top) { top = v; best = i; } }); return best; };
  // The picture screen on the wall towards the freeway and Mandalay Bay, and the great doors at the north end.
  const e = near(98); const w = Math.round((84 / 860) * n / 2) || 1;
  p.loft([[14, s(0.962)], [30, s(1.004)], [41, s(1.012)]], { span: [e - w, e + w], color: 0x14161c, skin: "screen", bay: 4, storey: 4, amount: 1.35, param: 1, at_: 0 });
  const g = near(16); p.loft([[3, s(0.918)], [30, s(1.002)], [40, s(1.008)]], { span: [g - 2 * w, g + 2 * w], color: 0x2c3036, skin: "lit", bay: 8, storey: 26, lamp: 0xffe2b0, amount: 0.5 });
  for (const deg of d ? [70, 128, 190, 300] : [128]) {
    const i = near(deg); const q = o[i]; const [u, v] = [o[(i + n - 1) % n], o[(i + 1) % n]]; const l = Math.hypot(v[0] - u[0], v[1] - u[1]); const out = [(v[1] - u[1]) / l, -(v[0] - u[0]) / l];
    p.word("ALLEGIANT STADIUM", { bend: 175, at: [q[0] + out[0] * 3, 52, -(q[1] + out[1] * 3)], face: (Math.atan2(out[0], out[1]) * 180) / Math.PI, h: d ? 5 : 7, color: 0xe9ecef, lamp: 0xffffff, amount: 1.7 });
  }
  p.light([o[near(16)][0] * 0.8, 66, -o[near(16)][1] * 0.8], { size: 12, color: 0xffd08a, alpha: 0.7, twinkle: 3 });
};
SOUTH.tmobile_arena = (p, b, d) => {
  const n = d > 1 ? 36 : d ? 24 : 16; const o = smoothOutline(outlineOf(b), n); const h = b.height; const s = (k) => scaleOutline(o, k); const tilt = (y, k) => (i) => y + k * (o[i][0] / 95);
  // Broad bands of rust and gold metal that lift towards the Strip.
  [[0, 9, 0.93, 0.95, 0x6b4226], [9, 19, 0.98, 1, 0xa77f45], [19, 28, 0.96, 0.99, 0xc79d58], [28, h - 3, 0.93, 0.96, 0x8a5a34]].forEach(([a, z, r0, r1, color], i) => p.loft([[tilt(a, i ? 2.5 : 0), s(r0)], [tilt(z, 2.5), s(r1)]], { color, skin: "fins", bay: 5, storey: 10, lit: 0.05, flood: [0xffb566, 0.55] }));
  p.loft([[tilt(h - 3, 2.5), s(0.96)], [tilt(h - 1, 2), s(0.88)], [h, s(0.5)], [h + 0.5, s(0.02)]], { color: 0xb8b2a8 });
  const east = o.reduce((m, q, i) => (q[0] - Math.abs(q[1]) * 0.6 > o[m][0] - Math.abs(o[m][1]) * 0.6 ? i : m), 0); const w = Math.round(n / 9);
  p.loft([[1, s(1.0)], [28, s(1.012)]], { span: [east - w, east + w], color: 0x40505a, skin: "lit", bay: 5, storey: 9, lamp: 0xffd9a0, amount: 0.9 }); p.loft([[11, s(1.012)], [26, s(1.022)]], { span: [east - w + 1, east + w - 1], color: 0x20222c, skin: "screen", bay: 4, storey: 4, param: 1, amount: 1.3 });
  p.word("T-MOBILE ARENA", { bend: 80, at: [o[east][0] * 0.99, h + 3, -o[east][1] * 1.02], face: 80, h: 6, color: 0xe20074, lamp: 0xff1a8c, amount: 1.9, weight: 0.2 }); p.word("T-MOBILE ARENA", { bend: 90, at: [10, h + 1.5, 80], face: 180, h: 5.5, color: 0xe20074, lamp: 0xff1a8c, amount: 1.7, weight: 0.2 });
};

// ─── Park MGM and CityCenter ───────────────────────────────────────────────

/** Veer: clear glass with a scatter of yellow panels between thin blades. */
addSkin("chequer", `vec2 id = floor(cell.xy), f = fract(cell.xy), wide = fwidth(cell.xy); float a = h2(id + 11.0), thin = smoothstep(0.5, 1.2, max(wide.x, wide.y));
  float yellow = mix(step(0.55, a), 0.45, thin), blade = 1.0 - mix(smoothstep(0.08, 0.16, f.y), 0.88, thin); vec3 sky = skyAhead(R);
  vec3 glass = vec3(0.16, 0.24, 0.25) * day * 0.5 + sky * 0.42 + uSunLight * pow(glint, 50.0) * 1.2;
  surface = mix(mix(glass, paint * day * 0.95 + sky * 0.05, yellow), vec3(0.62) * day, blade);
  vec2 r = roomAt(cell.xy, amount); light += lamp * r.x * (1.0 - blade) * mix(vec3(1.0), vec3(1.0, 0.82, 0.3), yellow) * (0.35 + 0.6 * r.y);`);

const CITY_GLASS = { color: 0x7ea6bd, skin: "glass", bay: 4.2, storey: 3.2, lit: 0.33, at_: 0.75, param: 0.6, lamp: 0xffdcae, flood: [0xfff3de, 0.13] };
/** A slab with one clean cut at the top, a pale cap line and a name on its end. */
function cleanSlab(p, b, d, skin, { name = null, toward = [180], cap = 3, line = null, size = 7, along = 0.5, fit = 0.95 } = {}) {
  const o = outlineOf(b); const h = b.height; p.stack(o, 0, [[Math.min(9, h * 0.08), { ...skin, skin: "lit", amount: 0.6, storey: 8, bay: 6 }], [h - cap, skin], [h, { color: skin.color, skin: "ribbon", storey: cap, bay: 4, lit: 0.1 }]], { roof: 0xa8aeb0 });
  if (d) p.plant(o, h, 2, { size: 12, h: 4 }); if (line) p.crown(o, h - 1, { h: 0.8, lamp: line, amount: 0.9, at_: 0.18 });
  if (name) for (const t of toward) p.nameOn(o, name, { toward: t, along, y: h - (d ? size * 0.9 : size), h: size, color: 0xffffff, lamp: 0xfff6e4, amount: 1.6, at_: 0.12, fit });
  if (h > 60) p.beacon([0, h + 5, 0]); return o;
}
Object.assign(SOUTH, {
  park_mgm(p, b, d) {
    const o = outlineOf(b); const h = b.height; const pale = { color: 0xe6e1d3, skin: "punched", bay: 3.8, storey: h / 33, lit: 0.33 };
    p.stack(o, 0, [[h * 0.8, pale], [h * 0.8 + 1.4, { color: 0xf2eee2 }], [h - 9, pale], [h - 7.6, { color: 0xf2eee2 }], [h - 1.5, { color: 0xeae5d8, flood: [0xcfeacb, 0.6] }]]); p.extrude(growOutline(o, 1.3), h - 1.5, h, { color: 0xf4f0e6, flood: [0xcfeacb, 0.6] });
    for (const w of long(o, 60)) p.nameOn(o, "PARK MGM", { walls: [w], y: h - 4.4, h: 5.6, out: 1.4, color: 0x3f6a4c, lamp: 0xeaffea, amount: 1.6 }); if (d) p.plant(o, h, 4, { size: 12, h: 6 }); p.beacon([0, h + 6, 0]);
  },
  waldorf(p, b, d) { cleanSlab(p, b, d, { color: 0x52626c, skin: "mirror", bay: 2.8, storey: 3.5, lit: 0.32, at_: 0.3, lamp: 0xffe0b0 }, { name: "WALDORF ASTORIA", toward: [150, 50, 230], line: 0xffffff, size: 6 }); },
  aria_main: (p, b, d) => { cleanSlab(p, b, d, CITY_GLASS, { name: "ARIA", toward: [175, 0], size: 9, fit: 1.6 }); },
  aria_north: (p, b, d) => { cleanSlab(p, b, d, CITY_GLASS, { name: "ARIA", toward: [60], size: 9, along: 0.9 }); },
  aria_podium(p, b, d) { const o = outlineOf(b); p.stack(o, 0, [[8, { color: 0xb8c4c8, skin: "lit", bay: 6, storey: 8, amount: 0.8 }], [b.height, { color: 0xc4c8c6, flood: [0xfff3de, 0.4] }]], { roof: 0x9aa39a }); if (d) p.plant(o, b.height, 8 * d, { size: 14 }); },
  crystals(p, b, d) {
    // A heap of steel shards.
    const o = outlineOf(b); const steel = { color: 0xb4bcc2, skin: "mirror", bay: 9, storey: 7, lit: 0.12, at_: 0.8, flood: [0xe8e4ff, 0.14] };
    p.extrude(o, 0, 14, { ...steel, roof: 0xa8b0b4 }); const { x0, x1, y0, y1 } = box(o); const n = d ? 11 : 6;
    for (let i = 0; i < n; i += 1) { const x = x0 + 30 + (i / (n - 1)) * (x1 - x0 - 60); const y = y0 + (0.3 + 0.4 * hash2(i, 3)) * (y1 - y0); const w = 26 + 20 * hash2(i, 5); const base = rectOutline(w, w * 0.8, x, y, 40 + 90 * hash2(i, 9)); p.extrude(base, 10, 24 + 14 * hash2(i, 11), { ...steel, top: base.map(([a, c], k) => [a * 0.75 + x * 0.25 + (k % 2 ? 9 : -7), c * 0.75 + y * 0.25 + 8 * hash2(i, k)]), smooth: 2, roof: 0xc8d0d4 }); }
  },
  cosmo_chelsea(p, b, d) { cosmo(p, b, d); },
  cosmo_boulevard(p, b, d) { const o = cosmo(p, b, d); for (const toward of [95, 180, 5]) p.nameOn(o, "COSMOPOLITAN", { toward, y: b.height - 7, h: 7, color: 0xffffff, lamp: 0xffffff, amount: 1.7, fit: 0.98 }); },
  cosmo_podium(p, b, d) { const o = outlineOf(b); p.stack(o, 0, [[12, { color: 0x50606c, skin: "lit", bay: 5, storey: 6, amount: 1 }], [b.height, { color: 0x5f7686, skin: "glass", bay: 5, storey: 4, lit: 0.4 }]]); const e = Math.max(...o.map((q) => q[0])); p.group({ at: [e + 1, 5, 0], turn: 90 }, () => p.block(24, 34, 1, { color: 0x20222c, skin: "screen", param: 1, amount: 1.3, lamp: 0xc06bff })); if (d) p.plant(o, b.height, 4); },
});
for (const i of [1, 2, 3]) SOUTH[`aria_wing_${i}`] = (p, b, d) => { cleanSlab(p, b, d, CITY_GLASS, {}); };
for (const i of [1, 2, 3]) SOUTH[`vdara_${i}`] = (p, b, d) => {
  cleanSlab(p, b, d, { color: 0x8f999d, skin: "glass", bay: 5, storey: 6.4, lit: 0.33, at_: 0.95, param: 1, lamp: 0xffe2b8, flood: [0xffe0b0, 0.35] }, i === 1 ? { name: "VDARA", toward: [180, 0], size: 7 } : {});
};
/** Blue glass broken up by stacked balconies, with small blue lights drifting over it like stars. */
function cosmo(p, b, d) {
  const o = cleanSlab(p, b, d, { color: 0x7f97a6, skin: "ribbon", bay: 4, storey: 3.5, lit: 0.42, lamp: 0xffd9a8 }); const h = b.height;
  if (d) {
    for (const w of long(o, 30)) for (let k = 0, n = Math.round(w.length / 14); k < n; k += 1) { const t = (k + 0.5) / n; const lo = h * (0.1 + 0.4 * p.rand()); p.extrude(rectOutline(5, 2.4, w.a[0] + (w.b[0] - w.a[0]) * t + w.out[0], w.a[1] + (w.b[1] - w.a[1]) * t + w.out[1], w.face + 90), lo, Math.min(h - 4, lo + h * (0.25 + 0.3 * p.rand())), { color: 0xc9d3d6, skin: "ribbon", storey: 3.5, bay: 5, lit: 0.45 }); }
    for (let i = 0; i < 26 * d; i += 1) { const walls = wallsOf(o); const w = walls[Math.floor(p.rand() * walls.length)]; const t = p.rand(); p.light([w.a[0] + (w.b[0] - w.a[0]) * t + w.out[0] * 2.6, 12 + p.rand() * (h - 16), -(w.a[1] + (w.b[1] - w.a[1]) * t + w.out[1] * 2.6)], { size: 1.4, px: 1.3, color: 0x4d7dff, alpha: 0.9, twinkle: 1.2, at_: 0.2 }); }
  }
  return o;
}
for (const side of ["west", "east"]) SOUTH[`veer_${side}`] = (p, b, d) => {
  // One tower leans east and the other west, by five degrees.
  const o = outlineOf(b); const h = b.height; const shift = Math.tan((b.lean * Math.PI) / 180) * h; const top = o.map(([x, y]) => [x + shift, y]); const mid = (k) => o.map(([x, y]) => [x + shift * k, y]);
  p.extrude(mid(0), 0, 7, { top: mid(7 / h), color: 0x8fa6a6, skin: "lit", amount: 0.7, roof: false }); p.extrude(mid(7 / h), 7, h - 2, { top: mid((h - 2) / h), color: 0xe6c832, skin: "chequer", bay: 3, storey: 3.5, lit: 0.42, lamp: 0xffe6b0, roof: false }); p.extrude(mid((h - 2) / h), h - 2, h, { top, color: 0xd8dcd8 });
  if (d) o.forEach(([x, y]) => p.string([[x, 8, -y], [x + shift, h, -y]], 12 * d, { size: 1.2, px: 1.2, color: 0xfff4d0, alpha: 0.75, at_: 0.16 })); p.beacon([shift, h + 3, 0]);
};

// ─── The rest, as far as the airport ───────────────────────────────────────

Object.assign(SOUTH, {
  elara: (p, b, d) => { cleanSlab(p, b, d, { color: 0x4f86a8, skin: "glass", bay: 4.5, storey: 3.5, lit: 0.36, at_: 0.6, param: 0.7, lamp: 0xffe0b0 }, { name: "HILTON GRAND VACATIONS", toward: [180, 0], line: 0x5aa0ff, size: 6.5, along: 0.25 }); },
  planet_hollywood(p, b, d) { hotel(p, b, d, 0xc9b9a0, { name: "PLANET HOLLYWOOD", toward: [300, 240], lamp: 0xff3b6b, letters: 0xe9e9f2, size: 8 }); },
  planet_hollywood_s: (p, b, d) => hotel(p, b, d, 0xc9b9a0), planet_hollywood_n: (p, b, d) => hotel(p, b, d, 0xc9b9a0),
  miracle_mile(p, b, d) { ordinary(p, b, d); const { x0 } = box(outlineOf(b)); p.group({ at: [x0 + 8, 4, 40], turn: 270 }, () => p.block(70, 20, 1, { color: 0x20222c, skin: "screen", param: 1, amount: 1.3 })); },
  grand_chateau(p, b, d) {
    const o = outlineOf(b); const h = b.height; p.stack(o, 0, [[h - 14, { color: 0xd6c3a3, skin: "punched", bay: 3.6, storey: h / 39, lit: 0.34 }], [h - 6, { color: 0xe2d2b4, skin: "fins", bay: 5, lit: 0.6, flood: [0xffdca0, 0.6] }]], { roof: false }); p.extrude(growOutline(o, 1), h - 6, h, { top: growOutline(o, -4), color: 0x6c8f86, roof: 0x6c8f86 }); p.beacon([0, h + 2, 0]);
  },
  panorama_1: (p, b, d) => flats(p, b, d), panorama_2: (p, b, d) => flats(p, b, d), martin: (p, b, d) => flats(p, b, d),
  orleans: (p, b, d) => hotel(p, b, d, 0xe0cfae, { name: "THE ORLEANS", toward: [90, 180], lamp: 0x6fff9f, letters: 0x3f7f5f, size: 8, cap: 0x4f7f74 }),
  south_point: (p, b, d) => hotel(p, b, d, 0xdcb98a, { name: "SOUTH POINT", toward: [0, 180], lamp: 0xffb04a, letters: 0xb04a2a, size: 9, cap: 0xb4603c }),
  durango: (p, b, d) => hotel(p, b, d, 0x8a7258, { name: "DURANGO", toward: [90, 270], lamp: 0xffd0a0, letters: 0xfff0d8, size: 8 }),
  airport_tower(p, b, d) {
    const h = b.height; const seg = d ? 12 : 8; p.lathe([[7.5, 0], [5.2, 14], [4.8, h * 0.72], [8.5, h * 0.8], [8.5, h * 0.84]], { seg, color: 0xd8d5cc, uvCells: null, flood: [0xe8f0ff, 0.12] });
    p.lathe([[8, h * 0.84], [9.6, h * 0.93]], { seg, color: 0x2f4650, skin: "lit", lamp: 0x7fb7b0, amount: 0.35, uvCells: [12, 1] }); p.cyl(10, 2, { at: [0, h * 0.93, 0], seg, color: 0xe4e1d8 }); p.bar([0, h * 0.95, 0], [0, h, 0], 0.8, { color: 0xd8d5cc }, 0.3); p.beacon([0, h, 0], { alpha: 1.4 });
  },
});
for (const k of ["terminal_1", "terminal_3", "concourse_d", "a_gates", "c_gates"]) SOUTH[k] = (p, b, d) => {
  const o = outlineOf(b); const h = b.height; p.stack(o, 0, [[h * 0.55, { color: 0xb8bcbc, skin: "lit", bay: 8, storey: h * 0.55, lamp: 0xeaf2ff, amount: 0.8 }], [h, { color: k.startsWith("terminal_3") ? 0xe6e8e6 : 0xd2cabc }]], { roof: 0xd8d6d0 }); if (d) p.plant(o, h, 6);
};

/** A plain hotel slab with a name on the roof line. */
function hotel(p, b, d, color, { name = null, toward = [180], lamp = 0xfff0d0, letters = 0xffffff, size = 7, cap = null } = {}) {
  const o = outlineOf(b); const h = b.height; const top = 8; p.stack(o, 0, [[h - top, { color, skin: "punched", bay: 3.8, storey: h / Math.max(10, b.floors), lit: 0.33 }], [h, { color: cap ?? color, flood: [lamp, 0.3] }]]);
  if (d) p.plant(o, h, 2, { size: 12, h: 5 }); if (name) for (const t of toward) p.nameOn(o, name, { toward: t, y: h - top / 2 + 1, h: size, lamp, color: letters, amount: 1.7, at_: 0.14 }); p.beacon([0, h + 5, 0]); return o;
}
/** Curved towers of flats: blue-green glass behind white balconies. */
function flats(p, b, d) { return cleanSlab(p, b, d, { color: 0xdfe6e6, skin: "ribbon", bay: 5, storey: 3.6, lit: 0.45 }, { line: 0xdff0ff }); }

/** Every landmark of the south half, by the key it has in data.js: (p, building, detail) => void. */
export const LANDMARKS_SOUTH = Object.fromEntries(Object.entries(SOUTH).map(([key, build]) => [key, (p, b, detail = 1) => atDetail(p, detail, () => build(p, b, detail))]));

// ─── What is not a building ────────────────────────────────────────────────

const along = (line, step) => {
  const out = []; for (let i = 2; i < line.length; i += 2) { const [ax, ay, bx, by] = line.slice(i - 2, i + 2); const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / step)); for (let k = 0; k < n; k += 1) out.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]); }
  out.push(line.slice(-2)); return out;
};
const road = (name) => ROADS.find((r) => r.name === name);

export const EXTRAS_SOUTH = {
  /** Liberty in her harbour at the corner, half the size of the real one. */
  liberty: { x: 92, y: 1086, ground: -1, height: 46, near: ["nyny_podium"], build(p, d) {
    const green = { color: 0x7fb09a, flood: [0xc9ffe6, 0.95] }; const seg = d > 1 ? 14 : 8;
    p.block(24, 4, 24, { color: 0xb8ac98, flood: [0xffe8c8, 0.5] }); p.block(12, 7, 12, { at: [0, 4, 0], color: 0xc4b8a2, flood: [0xffe8c8, 0.6] }); p.block(9, 6, 9, { at: [0, 11, 0], color: 0xd0c4ae, flood: [0xffe8c8, 0.7] });
    p.group({ at: [0, 17, 0], turn: 125 }, () => {
      p.lathe([[4, 0], [3.4, 5], [2.7, 11], [2.9, 14], [2.4, 16.4], [1, 17.4]], { seg, ...green, uvCells: null }); p.sphere(1.5, { at: [0, 19, 0.2], seg: 8, ...green });
      if (d) for (let i = 0; i < 7; i += 1) { const a = (i / 6 - 0.5) * 2.6; p.bar([Math.sin(a) * 1.4, 20 + Math.cos(a) * 0.4, 0.4], [Math.sin(a) * 3, 20.8 + Math.cos(a) * 1.9, 0.6], 0.35, green, 0.1); }
      if (!d) return;
      p.bar([-1.8, 15.6, 0], [-3.2, 21.5, 0.4], 1.5, green, 1); p.bar([-3.2, 21.5, 0.4], [-3.4, 25.5, 0.6], 0.9, green, 0.7); p.sphere(1.1, { at: [-3.4, 26.8, 0.6], scale: [1, 1.6, 1], seg: 6, color: 0xffc84a, skin: "sign", lamp: 0xffc040, amount: 2.4 });
      p.bar([1.8, 15, 0.4], [3, 11.6, 2], 1.4, green); p.block(2, 3, 0.7, { at: [3.2, 10.4, 2.2], ...green });
    }); p.light([-1, 44, 2], { size: 9, color: 0xffd070, alpha: 0.5 });
  } },
  /** The red roller coaster round New York-New York. */
  coaster: { x: 5, y: 1190, ground: -1, height: 62, near: ["nyny_podium"], build(p, d) {
    const red = { color: 0xc5342b, flood: [0xff8a70, 0.5] };
    const pts = [[-60, -58, 24], [-46, -72, 40], [-26, -80, 60], [-2, -84, 62], [22, -88, 58], [44, -86, 30], [66, -72, 24], [78, -46, 40], [74, -18, 52], [82, 10, 34], [78, 36, 24], [84, 62, 40], [76, 88, 50], [56, 100, 36], [30, 104, 26], [2, 104, 38], [-24, 100, 30], [-44, 78, 26], [-60, 50, 34], [-84, 24, 30], [-88, -14, 26], [-80, -42, 24]];
    const n = pts.length; const track = []; const per = d > 1 ? 5 : d ? 3 : 1;
    for (let i = 0; i < n; i += 1) for (let k = 0; k < per; k += 1) { const t = k / per; const [a, b, c, e] = [-1, 0, 1, 2].map((j) => pts[(i + j + n) % n]); const f = (q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - e[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + e[q]) * t ** 3); track.push([f(0), f(2), -f(1)]); }
    track.push(track[0]); if (d > 1) for (const s of [-0.9, 0.9]) p.path(track.map(([x, y, z]) => [x * (1 + s / 90), y, z * (1 + s / 90)]), 0.6, red); else p.path(track, 1.4, red);
    for (let i = 0; i < track.length - 1; i += d > 1 ? 4 : d ? 5 : 3) { const [x, y, z] = track[i]; p.bar([x, 0, z], [x, y, z], 0.9, { color: 0xb84a3c }); if (d) p.light([x, y + 1, z], { size: 1.6, px: 1.2, color: 0xff6b4a, alpha: 0.8 }); }
    for (let i = 0; i < 4; i += 1) p.mover(track[per * 2 + 1], track[per * 4], { size: 2.4, color: 0xfff0d0, period: 22, phase: i * 0.02 });
  } },
  /** The bronze lion on the MGM Grand corner, with screens behind him. */
  mgm_lion: { x: 183, y: 1101, ground: -3, height: 21, near: ["mgm_podium"], build(p, d) {
    if (!d) return; const seg = d > 1 ? 10 : 6; const bronze = { color: 0xb8893c, flood: [0xffd98f, 1] }; const ball = (x, y, z, a, b, c, o = {}) => p.sphere(1, { at: [x, y, z], scale: [a, b, c], seg, ...bronze, ...o });
    p.cyl(8, 7.6, { seg: 16, color: 0x8a7a66, flood: [0xffd98f, 0.7] });
    p.group({ at: [0, 7.6, 0], turn: 235 }, () => { ball(0, 3.6, -1.6, 3, 3.6, 3.6); ball(0, 6.4, 0.6, 2.6, 4.4, 2.4); ball(0, 10.8, 1.2, 3.1, 3.3, 2.4, { color: 0x7a4e1e }); ball(0, 10.8, 2.6, 1.9, 2.1, 1.8); ball(0, 10, 4, 1, 0.9, 1.1); ball(0, 10.5, 5, 0.45, 0.35, 0.3, { color: 0x3a2612 }); p.mirror((s) => { ball(s * 0.95, 11.6, 4, 0.35, 0.3, 0.3, { color: 0x2a1a0c }); ball(s * 2, 13.4, 1.6, 0.8, 0.8, 0.5); }); p.mirror((s) => { p.bar([s * 1.6, 6, 2], [s * 1.7, 0.4, 3.2], 1.5, bronze); ball(s * 1.7, 0.6, 3.8, 1, 0.7, 1.4); ball(s * 2.8, 1.8, -0.6, 1.3, 2, 2.6); }); });
    for (const [x, z, turn, w] of [[-1, -29, 245, 30], [23, 24, 245, 24]]) p.group({ at: [x + 2, 8, z], turn }, () => p.block(w, 13, 1, { color: 0x20222c, skin: "screen", param: 1, amount: 1.2 }));
  } },
  /** The legs of an observation wheel that was never built, on the empty lot across from Mandalay Bay. */
  skyvue: { x: 265, y: 134, ground: -2, height: 75, near: ["mandalay_tower"], build(p, d) { p.mirror((s) => { p.extrude(roundOutline(3.6, d ? 12 : 6, 0, s * 15, 4.4), 0, 75, { color: 0xb9b1a4, flood: [0xffd8a8, 0.05] }); p.beacon([0, 76, s * 15]); }); } },
  /** The tram from Mandalay Bay past Luxor to Excalibur: concrete beam, piers and two trains. */
  tram: { mapped: true, x: 0, y: 0, ground: 0, height: 12, near: ["luxor_pyramid", "excalibur_podium", "mandalay_tower"], build(p, d) {
    const { line } = road("Mandalay Bay Tram"); const path = along(line, d > 1 ? 26 : d ? 52 : 400); const y = 7; const pale = { color: 0xc8bfae };
    for (let i = 1; i < path.length; i += 1) p.bar([path[i - 1][0], y, -path[i - 1][1]], [path[i][0], y, -path[i][1]], d > 1 ? 1.7 : 1.5, pale); if (d) for (const [x, z] of path) p.block(1.5, y, 1.5, { at: [x, 0, -z], ...pale });
    const pts = along(line, 13); for (const start of d ? [4, Math.floor(pts.length * 0.62)] : []) for (let i = 0; i < 5; i += 1) { const [ax, az] = pts[start + i]; const [bx, bz] = pts[start + i + 1]; const face = (Math.atan2(bx - ax, bz - az) * 180) / Math.PI; p.extrude(rectOutline(12, 2.8, (ax + bx) / 2, (az + bz) / 2, face), y + 1, y + 4.2, { color: 0xe8e4da, skin: "punched", bay: 2.4, storey: 3.2, lit: 1, roof: 0xf0ece2 }); }
    const [a, b] = [path[Math.floor(path.length * 0.3)], path[Math.floor(path.length * 0.7)]]; p.mover([a[0], y + 2.5, -a[1]], [b[0], y + 2.5, -b[1]], { size: 3, color: 0xfff2d8, period: 60 });
  } },
  /** Welcome to Fabulous Las Vegas, over a kilometre south in the middle of the road. */
  welcome_sign: { x: 162, y: -1040, ground: 4, height: 7.6, near: [], build(p, d) {
    const w = 0.35; p.mirror((s) => p.block(0.3, 7, 0.3, { at: [s * 1.5, 0, 0], color: 0x2f5fae }));
    const shape = [[0, 2.1], [1.7, 2.5], [2.5, 3.7], [1.7, 5], [0, 5.5], [-1.7, 5], [-2.5, 3.7], [-1.7, 2.5]];
    for (const face of [180, 0]) p.group({ turn: face }, () => { for (let i = 1; i < 7; i += 1) p.tri([shape[0][0], shape[0][1], w], [shape[i][0], shape[i][1], w], [shape[i + 1][0], shape[i + 1][1], w], { color: 0xf5f2e8, skin: "sign", lamp: 0xfff3d6, amount: 0.7 }); });
    if (d > 1) { p.word("LAS VEGAS", { at: [0, 3.5, 0.42], h: 0.62, color: 0xc4262e, lamp: 0xff3b3b, depth: 0.05 }); p.word("TO FABULOUS", { at: [0, 4.4, 0.42], h: 0.4, color: 0x2f5fae, lamp: 0x4a7aff, depth: 0.05 }); [..."WELCOME"].forEach((c, i) => { const x = (i - 3) * 0.66; const y = 5.9 - Math.abs(i - 3) * 0.12; p.group({ at: [x, y, 0.2], rot: [Math.PI / 2, 0, 0] }, () => p.cyl(0.32, 0.12, { seg: 12, color: 0xffffff, skin: "sign", lamp: 0xffffff, amount: 0.8, roof: 0xffffff })); p.word(c, { at: [x, y, 0.36], h: 0.36, color: 0xc4262e, lamp: 0xff3b3b, depth: 0.02 }); }); }
    for (let i = 0; i < 5; i += 1) { const a = (i / 5) * Math.PI * 2; p.bar([0, 7.1, 0], [Math.sin(a) * 0.75, 7.1 + Math.cos(a) * 0.75, 0], 0.34, { color: 0xd8322e, skin: "sign", lamp: 0xff5040, amount: 1.4 }, 0.05); }
    const ring = shape.concat([shape[0]]).map(([x, y]) => [x * 1.04, 3.8 + (y - 3.8) * 1.04, 0.4]); p.string(ring, d > 1 ? 40 : 14, { size: 0.24, px: 1.2, color: 0xffd23f, blink: 2 });
  } },
  /** The four runways by night: white edges, red ends, blue taxiways, and the running flash of the approach. */
  runways: { mapped: true, x: 0, y: 0, ground: -8, height: 1, near: ["airport_tower"], build(p, d) {
    for (const { line } of ROADS.filter((r) => r.kind === "runway" && r.line[1] < 3000)) {
      const [ax, ay, bx, by] = line; const l = Math.hypot(bx - ax, by - ay); const [ux, uy] = [(bx - ax) / l, (by - ay) / l]; const g = -(ax + bx) / 260; const at = (s, o) => [ax + ux * s - uy * o, g, -(ay + uy * s + ux * o)];
      p.quad([at(0, 23), at(0, -23), at(l, -23), at(l, 23)], { color: 0xa59b8c }, [[0, 0], [0, 0], [0, 0], [0, 0]]);
      for (const o of [-25, 25]) p.string([at(0, o), at(l, o)], Math.round(l / (d ? 90 : 220)), { size: 1.6, px: 1.1, color: 0xfff2cc, alpha: 0.75 }); p.string([at(20, -110), at(l - 20, -110)], Math.round(l / (d ? 110 : 330)), { size: 1.4, px: 1, color: 0x2f62ff, alpha: 0.8 });
      for (const s of [0, l]) p.string([at(s, -22), at(s, 22)], d ? 6 : 3, { size: 1.6, px: 1.2, color: 0xff3b30 });
      p.mover(at(l + 430, 0), at(l, 0), { size: 5, px: 2, period: 0.5, color: 0xffffff }); p.string([at(l + 60, 0), at(l + 430, 0)], 8, { size: 2, color: 0xffffff });
    }
  } },
  /** Aircraft: a string of landing lights coming in from the east, and departures climbing away to the west past Mandalay Bay. */
  aircraft: { mapped: true, x: 0, y: 0, ground: 0, height: 700, near: [], build(p) {
    const jet = (a, b, period, phase, front) => {
      const v = b.map((q, i) => (q - a[i])); const l = Math.hypot(...v); const u = v.map((q) => q / l); const side = [-u[2], 0, u[0]]; const shift = (q, f, s) => q.map((w, i) => w + u[i] * f + side[i] * s);
      const lamp = (f, s, o) => p.mover(shift(a, f, s), shift(b, f, s), { period, phase, at_: -1, ...o });
      if (front) lamp(12, 0, { size: 16, px: 3, color: 0xfff7e0, alpha: 1.2 }); lamp(0, 17, { size: 3, px: 1.4, color: 0x40ff70 }); lamp(0, -17, { size: 3, px: 1.4, color: 0xff4030 }); lamp(-14, 0, { size: 4, px: 1.7, color: 0xffffff, alpha: 0.8 });
    };
    for (let i = 0; i < 4; i += 1) jet([17800, 700, 1673], [4300, -10, 1673], 210, i / 4 + 0.05, true);
    for (let i = 0; i < 2; i += 1) jet([1900, -10, 1980], [-7600, 1500, 2900], 130, i / 2 + 0.2, false);
    jet([1250, -8, 600], [-900, 1300, 7600], 150, 0.6, false);
  } },
};

/** Draws one building, whichever half it belongs to: `others` is the north's table. */
export function drawBuilding(p, b, detail, others = {}) { (LANDMARKS_SOUTH[b.key] ?? others[b.key] ?? ((q, c, d) => atDetail(q, d, () => ordinary(q, c, d))))(p, b, detail); }

for (const extra of Object.values(EXTRAS_SOUTH)) { const { build } = extra; extra.build = (p, detail = 1) => atDetail(p, detail, () => build(p, detail)); }
