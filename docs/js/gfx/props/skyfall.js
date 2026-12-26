/** The lounge at the top of the W: blue-black lacquer, one sweep of lit wood, a wall of bottles, and the glass in front of the city. */
import { FONT_SCRIPT, canvasTexture, css, defineProp, litMaterial, seeded } from "../kit.js";
import { WALLS, UPPERS } from "../surfaces.js";
import { bottle } from "./nightlife.js";

const TAU = Math.PI * 2; const FLAT = [Math.PI / 2, 0, 0];
const LACQUER = { color: 0x122448, mat: "lacquer" }; const BRONZE = { color: 0x4a3323, mat: "brushed" }; const BRASS = { color: 0xb98a42, mat: "brushed" };
const AMBER = 0xffa548; const NAVY = 0x15233f; const OCHRE = 0xb98a34;

/** An arc round [x, z] from angle `a0` to `a1`, west to east: 0 is due north. Faces its middle, so a guest south of it. */
const arc = (x, z, r, a0, a1, n = 36) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [x + Math.sin(a) * r, z - Math.cos(a) * r]; });

/** Thin wood with the light behind it. */
function lampwood() {
  const map = canvasTexture("lampwood", 1024, 256, (ctx, w, h) => {
    const rand = seeded("lampwood"); const g = ctx.createLinearGradient(0, 0, 0, h); for (const [at, c] of [[0, "#6b3108"], [0.1, "#c06a1e"], [0.4, "#f2a94e"], [0.74, "#ffcf83"], [0.93, "#d9862c"], [1, "#7a3a0c"]]) g.addColorStop(at, c); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 520; i += 1) {
      const x = rand() * w; const y = rand() * h; const l = 60 + rand() * 340; const dark = rand() > 0.42; ctx.strokeStyle = dark ? `rgba(96,40,6,${0.06 + rand() * 0.26})` : `rgba(255,232,170,${0.05 + rand() * 0.22})`; ctx.lineWidth = 0.6 + rand() * 2.2;
      for (const dx of [0, -w]) { ctx.beginPath(); ctx.moveTo(x + dx, y); ctx.bezierCurveTo(x + dx + l * 0.3, y + rand() * 3, x + dx + l * 0.7, y - rand() * 3, x + dx + l, y + 1); ctx.stroke(); }
    }
    for (const y of [0.3, 0.62, 0.86]) { ctx.fillStyle = "rgba(80,34,8,0.42)"; ctx.fillRect(0, h * y, w, h * 0.012); }
  }, { repeat: true });
  map.repeat.set(1 / 3.2, 1);
  lampwood.mat ??= Object.assign(litMaterial({ color: 0x5a4030, map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 1.1, roughness: 0.5 }), { name: "lampwood" });
  return lampwood.mat;
}
/** The band: lit wood flaring outward from `y`, `h` high, ribbed every tile, with a dark lip above and below. Its ends taper off. */
function band(p, plan, y, h, { flare = 0.42 } = {}) {
  const profile = [[0, y], [flare * 0.12, y + h * 0.18], [flare * 0.34, y + h * 0.45], [flare * 0.66, y + h * 0.75], [flare, y + h]];
  p.sweep(plan, profile, { smooth: true, material: lampwood() });
  p.sweep(plan, [[-0.12, y - 0.1], [0.06, y - 0.08], [0.08, y - 0.02], [0.02, y + 0.01]], { ...BRONZE }); p.sweep(plan, [[flare - 0.03, y + h - 0.01], [flare + 0.05, y + h], [flare + 0.05, y + h + 0.07], [-0.1, y + h + 0.1]], { ...BRONZE });
  let run = 0; for (let i = 0; i < plan.length - 1; i += 1) {
    const [a, b] = [plan[i], plan[i + 1]]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); run += l; if (i && run < 1.15 && i < plan.length - 2) continue; run = 0;
    const nx = -(b[1] - a[1]) / l; const nz = (b[0] - a[0]) / l; p.tube(profile.map(([o, yy]) => [a[0] + nx * (o + 0.015), yy, a[1] + nz * (o + 0.015)]), 0.018, { color: 0x4a2a12, mat: "satin", seg: 5, steps: 8 });
  }
}
/** Rolled lacquer beam, `h` deep, its foot at `y`. */
const bulkhead = (p, plan, y, h, out = 0.5) => { p.sweep(plan, Array.from({ length: 11 }, (_, i) => { const a = -Math.PI / 2 + (i / 10) * Math.PI; return [Math.cos(a) * out, y + h / 2 + (Math.sin(a) * h) / 2]; }), { smooth: true, ...LACQUER }); p.sweep(plan, [[0.06, y - 0.012], [0.1, y + 0.02]], { color: AMBER, mat: "glow", boost: 0.7 }); };

/** What runs along a side wall, `d` long and centred: the beam and the lit band under it. */
defineProp("skyfallBand", (p, { d = 16.5 }) => {
  p.grounding = 0; p.shadow = false; const n = 20; const bow = (t) => 0.1 + 0.5 * (2 * t - 1) ** 2;
  const plan = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [-d / 2 + t * d, 0.62 - bow(t)]; });
  band(p, plan, 4.02, 0.78); bulkhead(p, [[-d / 2 - 0.7, 0], ...plan, [d / 2 + 0.7, 0]], 4.92, 0.95, 0.46);
  for (const x of [-0.36, 0, 0.36]) p.light({ at: [x * d, 3.3, 1.4], color: 0xffb062, intensity: 5, distance: 6.5, halo: 0 });
  for (const x of [-0.4, -0.2, 0, 0.2, 0.4]) p.halo({ at: [x * d, 4.3, 0.9], color: 0xff9a3c, size: 3.4, alpha: 0.1 });
});

/** Everything under the roof that hangs over the guests: `z` is how far south of the prop the bar stands. */
defineProp("skyfallCeiling", (p, { w = 22, d = 20 }) => {
  p.overhead = true; p.shadow = false; p.grounding = 0; p.bounce = 0.12;
  p.box(w, 0.1, d, { at: [0, 6.35, 0], color: 0x15130f, mat: "matte", bevel: 0 });
  // Clouds of plaster, one behind the other, with light along the edge of the nearer.
  for (const [x, z, r, a0, a1, y] of [[0, 9, 15.5, -0.79, 0.79, 5.9], [2.5, 6, 8.5, -1.57, 1.57, 5.6]]) p.sweep(arc(x, z, r, a0, a1), [[-1.8, y + 0.55], [0, y], [0.35, y + 0.04], [0.42, y + 0.6]], { smooth: true, color: 0x3a2f28, mat: "satin" });
  p.bounce = 0.1; bulkhead(p, arc(0.5, 13.2, 14.6, -0.86, 0.86), 4.6, 0.82, 0.6); p.bounce = 0;
  band(p, arc(3.6, 6.4, 8.6, -0.3, 1.25), 3.95, 0.62, { flare: 0.5 }); band(p, arc(-3, 6.4, 8.8, -1.25, -0.78), 3.95, 0.62, { flare: 0.5 });
  for (let i = 0; i < 46; i += 1) { const x = (((i * 0.618) % 1) - 0.5) * (w - 1.5); const z = (((i * 0.382 + 0.11) % 1) - 0.5) * (d - 1.5); p.cyl(0.075, 0.075, 0.03, { at: [x, 6.29, z], color: 0x0a0806, mat: "satin", seg: 10 }); p.sphere(0.042, { at: [x, 6.275, z], scale: [1, 0.5, 1], color: 0xffe2b4, mat: "glow", boost: 2.6, seg: 7 }); if (i % 3 === 0) p.halo({ at: [x, 6.24, z], color: 0xffcf94, size: 0.7, alpha: 0.4 }); }
});

/** Round column of dark bronze up to the roof. */
defineProp("skyfallColumn", (p, { h = 6.3, r = 0.42 }) => {
  p.cyl(r, r, h, { at: [0, h / 2, 0], color: 0x33231a, grad: 0x241a16, mat: "brushed", seg: 36 }); for (const y of [0.05, 0.62]) p.torus(r + 0.004, 0.012, { at: [0, y, 0], rot: FLAT, ...BRASS, seg: 36, tubeSeg: 5 });
  p.cyl(r + 0.03, r + 0.03, 0.1, { at: [0, 0.05, 0], color: 0x0c0a0a, mat: "gloss", seg: 36 });
}, { solid: [0.9, 0.9] });

/** Pleated drum shade on a brass stem; `h` to the top of the shade. */
function drum(p, x, y, z, { r = 0.17, h = 0.5, tall = 0.24 } = {}) {
  p.cyl(r * 0.55, r * 0.62, 0.025, { at: [x, y + 0.013, z], ...BRASS, seg: 18 }); p.post(0.012, h - tall, { at: [x, y, z], ...BRASS, seg: 8 });
  p.cyl(r, r, tall, { at: [x, y + h - tall / 2, z], color: 0xffb765, grad: 0xffdfa6, mat: "glow", boost: 1.15, seg: 30, open: true }); p.disc(r - 0.01, { at: [x, y + h - 0.02, z], color: 0xffe9c2, mat: "glow", boost: 1.3, seg: 24 });
  p.group({ at: [x, y + h - tall / 2, z] }, () => p.radial(18, r + 0.003, () => p.box(0.007, tall, 0.007, { color: 0x8a5a28, mat: "satin", bevel: 0 })));
  for (const k of [0, 1]) p.torus(r + 0.004, 0.008, { at: [x, y + h - k * tall, z], rot: FLAT, ...BRASS, seg: 30, tubeSeg: 5 });
  p.halo({ at: [x, y + h - tall / 2, z], color: 0xffb060, size: 1.5, alpha: 0.26 });
}

const LIQUOR = [0xf2b63a, 0xe8962a, 0xf6d98a, 0xd8c65a, 0xc8641e, 0xf0e2b4, 0x9ab84a, 0xe0a030, 0xb0401e, 0x8fc0b0];
/** The long bar, `w` wide: counter on +Z, room for the staff, and a stepped wall of bottles lit from behind on -Z. */
defineProp("skyfallBar", (p, { w = 10, stools = 9 }) => {
  const zf = 1.42; const zb = -1.3; const rand = p.rand;
  // Counter: ribbed bronze under black glass.
  p.block(w, 1.0, 0.62, { at: [0, 0, zf - 0.04], color: 0x14100e, mat: "gloss", bevel: 0.03 }); const n = Math.round(w * 5.4); for (let i = 0; i < n; i += 1) p.box(0.06, 0.8, 0.05, { at: [-w / 2 + ((i + 0.5) * w) / n, 0.52, zf + 0.28], color: i % 6 ? 0x3d2a1e : 0x6a4a2c, mat: "brushed", bevel: 0 });
  p.box(w + 0.16, 0.055, 0.9, { at: [0, 1.04, zf + 0.04], color: 0x0b0c12, mat: "satin", bevel: 0.02 }); p.box(w + 0.18, 0.018, 0.92, { at: [0, 1.0, zf + 0.04], ...BRASS, bevel: 0 }); p.box(w - 0.1, 0.02, 0.02, { at: [0, 0.965, zf + 0.33], color: AMBER, mat: "glow", boost: 1.7, bevel: 0 }); p.box(w, 0.08, 0.06, { at: [0, 0.05, zf + 0.29], color: 0x0a0807, bevel: 0 });
  p.cyl(0.024, 0.024, w - 0.1, { at: [0, 0.2, zf + 0.42], rot: [0, 0, Math.PI / 2], ...BRASS, seg: 10 });
  for (const s of [-1, 1]) p.block(0.5, 1.0, 1.5, { at: [s * (w / 2 - 0.25), 0, 0.7], color: 0x14100e, mat: "gloss", bevel: 0.03 }), p.box(0.62, 0.055, 1.6, { at: [s * (w / 2 - 0.23), 1.04, 0.72], color: 0x0b0c12, mat: "satin", bevel: 0.02 });
  // Wall of bottles: cabinet, two steps, a frame of brass leaning out, mesh behind.
  const bw = w - 0.5; p.block(bw, 0.92, 0.5, { at: [0, 0, zb], color: 0x120e0d, mat: "gloss", bevel: 0.02 });
  p.picture(bw - 0.2, 1.24, { key: "skyfall-mesh", at: [0, 1.56, zb - 0.2], res: 1536, boost: 1.05, draw: (ctx, cw, ch) => {
    const g = ctx.createLinearGradient(0, 0, 0, ch); for (const [at, c] of [[0, "#1c0f05"], [0.28, "#4a2a0a"], [0.44, "#8a5a10"], [0.5, "#3a2008"], [0.62, "#c88a18"], [0.86, "#ffd84e"], [1, "#fff0a0"]]) g.addColorStop(at, c); ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
    const s = ch / 19; ctx.strokeStyle = "rgba(20,10,2,0.8)"; ctx.lineWidth = s * 0.2; for (let r = 0; r * s * 0.87 < ch + s; r += 1) for (let c = 0; c * s < cw + s; c += 1) { const x = (c + (r % 2) / 2) * s; const y = r * s * 0.87; ctx.beginPath(); for (let q = 0; q <= 6; q += 1) { const a = Math.PI / 6 + (q * TAU) / 6; ctx.lineTo(x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55); } ctx.stroke(); }
  } });
  const step = (y, z, d) => { p.box(bw - 0.1, 0.03, d, { at: [0, y, z], color: 0xffdf7a, mat: "glow", boost: 1.25, bevel: 0 }); p.box(bw - 0.06, 0.05, 0.025, { at: [0, y, z + d / 2 + 0.01], ...BRASS, bevel: 0 }); };
  step(0.95, zb + 0.06, 0.52); step(1.56, zb - 0.06, 0.26);
  const row = (y, z, gap, light, x1 = bw / 2 - 0.2) => { p.bounce = light; for (let x = -x1; x <= x1; x += gap) { const tall = 0.18 + rand() * 0.13; bottle(p, x + (rand() - 0.5) * 0.03, y, z + (rand() - 0.5) * 0.03, tall, LIQUOR[Math.floor(rand() * LIQUOR.length)], 7); } p.bounce = 0; };
  row(0.97, zb + 0.2, 0.128, 0.36); row(0.97, zb + 0.02, 0.15, 0.6); row(1.58, zb - 0.06, 0.12, 0.26);
  const frame = (pts) => p.tube(pts, 0.022, { ...BRASS, seg: 6, steps: pts.length * 6, tension: 0.02 });
  for (const s of [-1, 1]) { frame([[s * (bw / 2), 0.92, zb + 0.26], [s * (bw / 2 - 0.26), 2.1, zb + 0.1]]); frame([[s * (bw / 2 - 0.26), 2.1, zb + 0.1], [s * (bw / 2 - 0.26), 2.2, zb - 0.22]]); }
  p.box(bw - 0.48, 0.04, 0.04, { at: [0, 2.1, zb + 0.1], ...BRASS, bevel: 0 }); p.box(bw - 0.48, 0.03, 0.34, { at: [0, 2.17, zb - 0.06], color: 0x120e0d, mat: "gloss", bevel: 0 }); for (const x of [-0.25, 0, 0.25]) frame([[x * bw, 1.56, zb + 0.08], [x * bw, 2.1, zb + 0.1]]);
  p.box(bw - 0.1, 1.4, 0.05, { at: [0, 1.5, zb - 0.25], color: 0x0d0a09, mat: "satin", bevel: 0 });
  for (const x of [-0.41, -0.17, 0.3]) drum(p, x * w, 2.19, zb - 0.06, { r: 0.19, h: 0.4, tall: 0.27 });
  // On the counter: lamps, glasses, somebody's change.
  for (const s of [-1, 1]) drum(p, s * (w / 2 - 0.28), 1.065, 0.3, { h: 0.58 });
  for (let i = 0; i < stools; i += 1) if (i % 3 !== 1) { const x = -w / 2 + ((i + 0.5) * w) / stools + 0.2; p.cyl(0.04, 0.03, 0.09, { at: [x, 1.115, zf + 0.15], color: [0xffb65a, 0xe8c060, 0xc85a2a][i % 3], grad: 0xffdf9a, mat: "gloss", seg: 12 }); p.cyl(0.045, 0.036, 0.12, { at: [x, 1.128, zf + 0.15], color: 0xe4f2ff, mat: "glass", seg: 14, open: true }); }
  for (let i = 0; i < stools; i += 1) p.group({ at: [-w / 2 + ((i + 0.5) * w) / stools, 0, zf + 0.98] }, () => { p.cyl(0.2, 0.22, 0.025, { at: [0, 0.013, 0], ...BRONZE, seg: 20 }); p.post(0.026, 0.62, { ...BRONZE, seg: 10 }); p.torus(0.15, 0.011, { at: [0, 0.26, 0], rot: FLAT, ...BRASS, seg: 18, tubeSeg: 5 }); p.cyl(0.21, 0.19, 0.1, { at: [0, 0.68, 0], color: OCHRE, mat: "satin", seg: 22 }); p.extrude([[-0.2, 0], [0.2, 0], [0.17, 0.2], [-0.17, 0.2]], 0.05, { at: [0, 0.76, 0.17], rot: [0.14, 0, 0], color: OCHRE, mat: "satin", bevel: 0.015 }); });
  for (const x of [-0.3, 0.3]) p.light({ at: [x * w, 1.9, 0.2], color: 0xffc04e, intensity: 9, distance: 6.5, halo: 5, haloAlpha: 0.1 });
}, { solid: [10, 3.4] });

/** Low sofa of plain dark wool, one bolster lying across it. */
defineProp("skyfallSofa", (p, { w = 3.6, side = 1, c = NAVY }) => {
  p.block(w - 0.16, 0.12, 0.74, { color: 0x0b0908, mat: "gloss", bevel: 0.02 }); const n = 2; for (let i = 0; i < n; i += 1) { const x = -w / 2 + ((i + 0.5) * w) / n; p.box(w / n - 0.02, 0.28, 0.86, { at: [x, 0.27, 0.02], color: c, mat: "fabric", bevel: 0.1, seg: 3 }); p.box(w / n - 0.02, 0.5, 0.26, { at: [x, 0.56, -0.32], rot: [-0.1, 0, 0], color: c, grad: 0x1d3054, mat: "fabric", bevel: 0.12, seg: 3 }); }
  p.capsule(0.145, 0.44, { at: [side * w * 0.2, 0.53, 0.1], rot: [Math.PI / 2, 0, side * 0.12], color: OCHRE, mat: "fabric", seg: 18 }); p.mirror((s) => p.torus(0.1, 0.012, { at: [side * w * 0.2, 0.53, 0.1 + s * 0.31], color: 0x8a6420, mat: "fabric", seg: 16, tubeSeg: 5 }));
  p.box(0.42, 0.4, 0.14, { at: [-side * (w / 2 - 0.36), 0.62, -0.1], rot: [-0.26, side * 0.25, 0], color: 0xc9b58c, grad: 0x7a6a4e, mat: "fabric", bevel: 0.06, seg: 3 });
}, { solid: [3.6, 0.8] });
/** Round black table, candles standing in a glass bowl. */
defineProp("skyfallTable", (p, { r = 0.46, h = 0.42 }) => {
  p.cyl(r * 0.55, r * 0.6, 0.03, { at: [0, 0.015, 0], ...BRONZE, seg: 26 }); p.cyl(0.05, 0.05, h, { at: [0, h / 2, 0], ...BRONZE, seg: 14 }); p.cyl(r, r - 0.02, 0.05, { at: [0, h, 0], color: 0x07080c, mat: "lacquer", seg: 40 }); p.torus(r, 0.008, { at: [0, h + 0.02, 0], rot: FLAT, ...BRASS, seg: 40, tubeSeg: 5 });
  p.group({ at: [0, h + 0.025, 0] }, () => {
    p.lathe([[0.001, 0.004], [0.08, 0.006], [0.17, 0.05], [0.215, 0.115], [0.205, 0.115], [0.16, 0.058], [0.07, 0.016]], { color: 0xbfd0da, mat: "glass", seg: 26 });
    for (const [x, z, k, c] of [[-0.05, 0.02, 0.1, 0xffe2b0], [0.055, -0.02, 0.15, 0xff9a3a]]) { p.cyl(0.048, 0.05, k, { at: [x, k / 2 + 0.01, z], color: c, grad: 0xffe9b8, mat: "glow", boost: 0.95, seg: 14 }); p.sphere(0.016, { at: [x, k + 0.035, z], scale: [0.8, 1.9, 0.8], color: 0xffd07a, mat: "glow", boost: 2.6, seg: 7 }); }
    p.halo({ at: [0, 0.14, 0], color: 0xff9a40, size: 1.5, alpha: 0.32, flicker: 0.12 });
  });
}, { solid: [0.9, 0.9] });

/**
 * The glass, `w` wide and `h` high, floor to ceiling: butt joints a finger wide with a clamp on each, and high in it what the room leaves there after dark,
 * the lit band and the row of lamps, floating over the town.
 */
defineProp("skyfallGlass", (p, { w = 22, h = 6.4, n = 6 }) => {
  p.grounding = 0; p.block(w, 0.16, 0.5, { at: [0, 0, 0.02], color: 0x0c0a0a, mat: "gloss", bevel: 0.02 }); p.block(w, 0.5, 0.2, { at: [0, -0.5, 0], color: 0x08070a, bevel: 0 }); p.box(w, 0.012, 0.02, { at: [0, 0.165, 0.2], ...BRASS, bevel: 0 });
  p.box(w, 0.36, 0.5, { at: [0, h + 0.18, 0.05], color: 0x0b1220, mat: "lacquer", bevel: 0.1, seg: 3 });
  for (let i = 0; i <= n; i += 1) { const x = (i / n - 0.5) * (w - 0.1); p.box(i % n ? 0.022 : 0.12, h, 0.03, { at: [x, h / 2, 0], color: i % n ? 0x30363c : 0x120f10, mat: "gloss", bevel: 0 }); if (i % n) for (const y of [1.1, 4.4]) { p.box(0.13, 0.13, 0.05, { at: [x, y, 0.03], color: 0x24262c, mat: "brushed", bevel: 0.012, seg: 1 }); p.cyl(0.012, 0.012, 0.3, { at: [x, y - 0.1, 0.12], rot: [1.0, 0, 0], color: 0x3a3c42, mat: "metal", seg: 6 }); } }
  p.picture(w, 2.4, { key: "skyfall-ghosts", at: [0, h - 1.35, 0.03], res: 1536, night: true, add: true, transparent: true, boost: 0.5, draw: (ctx, cw, ch) => {
    // Seen in the far side of a pane, nothing has a hard edge; a filter counts the canvas's own pixels.
    ctx.filter = `blur(${0.8 * ctx.getTransform().a}px)`;
    const wood = ([x0, x1], y, full, bend) => { const m = 26; for (let i = 0; i < m; i += 1) { const u = i / m; const t = full * Math.min(1, 0.4 + 5 * Math.min(u, 1 - (i + 1) / m)); const x = x0 + (x1 - x0) * u; const dy = bend * (u - 0.5) ** 2 * 4; const g = ctx.createLinearGradient(0, y + dy, 0, y + dy + t); g.addColorStop(0, "#523000"); g.addColorStop(0.5, "#c88200"); g.addColorStop(1, "#6a3e00"); ctx.fillStyle = g; ctx.fillRect(x * cw, y + dy, ((x1 - x0) / m) * cw + 1, t); if (i % 5 === 0) { ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(x * cw, y + dy, cw * 0.0014, t); } } ctx.fillStyle = "rgba(0,0,0,0.5)"; for (let k = 1; k < 5; k += 1) ctx.fillRect(x0 * cw, y + (full * k) / 5, (x1 - x0) * cw, 1.4); };
    wood([0.02, 0.36], ch * 0.12, ch * 0.2, ch * -0.05); wood([0.74, 0.95], ch * 0.2, ch * 0.15, ch * 0.06);
    for (const [x0, x1] of [[0.05, 0.12], [0.24, 0.3], [0.31, 0.36], [0.41, 0.45], [0.55, 0.6], [0.67, 0.71]]) wood([x0, x1], ch * 0.6, ch * 0.09, 0);
    for (const x of [0.14, 0.2, 0.47, 0.62, 0.83, 0.9]) { const g = ctx.createLinearGradient(0, ch * 0.72, 0, ch * 0.88); g.addColorStop(0, "#dc9a10"); g.addColorStop(1, "#885200"); ctx.fillStyle = g; ctx.fillRect(x * cw, ch * 0.7, cw * 0.016, ch * 0.16); ctx.fillStyle = "rgba(0,0,0,0.5)"; for (let k = 1; k < 8; k += 1) ctx.fillRect((x + 0.002 * k) * cw, ch * 0.7, 1.3, ch * 0.16); }
    const rand = seeded("pins"); for (let i = 0; i < 22; i += 1) { const x = rand() * cw; const y = rand() * ch * 0.5; const g = ctx.createRadialGradient(x, y, 0, x, y, 7); g.addColorStop(0, "#ffe6b8"); g.addColorStop(1, "#000"); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = g; ctx.fillRect(x - 7, y - 7, 14, 14); ctx.globalCompositeOperation = "source-over"; }
  } });
  // By day the sky does the lighting.
  for (const x of [-7.4, 0, 7.4]) p.light({ at: [x, 2.6, 2.6], color: 0xffffff, intensity: 16, distance: 12, halo: 0, from: "sun" });
  for (const x of [-7.4, 7.4]) p.light({ at: [x, 1.6, 1.6], color: 0xffb070, intensity: 4, distance: 6, halo: 0, from: "window" });
}, { solid: [22, 1] });
/** The house's name on two brass feet on top of the bottles, in one line of warm light. */
defineProp("skyfallName", (p) => { p.grounding = 0; p.mirror((k) => p.post(0.018, 0.2, { at: [k * 0.7, -0.46, -0.05], ...BRASS, seg: 8 })); p.box(2.1, 0.58, 0.05, { at: [0, 0, -0.05], color: 0x0a0a0e, mat: "gloss", bevel: 0.015 }); p.box(2.1, 0.02, 0.06, { at: [0, -0.29, -0.05], ...BRASS, bevel: 0 }); p.picture(1.9, 0.56, { key: "skyfall-name", res: 512, add: true, transparent: true, boost: 1.5, draw: (ctx, w, h) => { ctx.font = `${h * 0.72}px ${FONT_SCRIPT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.shadowColor = css(0xff8a2a); ctx.shadowBlur = 16; ctx.fillStyle = "#ffcf8a"; ctx.fillText("Skyfall", w / 2, h * 0.54); } }); p.halo({ at: [0, 0, 0.1], color: 0xffa04a, size: 1.8, alpha: 0.1 }); });

/** Upright bronze fins over blue-black, light only at their edges. */
WALLS.skyfall = {
  cap: 0x0c0b10, mat: { roughness: 0.42, envMapIntensity: 0.8 },
  draw(ctx, w, h) {
    ctx.fillStyle = "#111723"; ctx.fillRect(0, 0, w, h); const n = 10; const s = w / n;
    for (let i = 0; i < n; i += 1) { const g = ctx.createLinearGradient(i * s, 0, (i + 0.55) * s, 0); g.addColorStop(0, "#7a573a"); g.addColorStop(0.16, "#4a3322"); g.addColorStop(1, "#1c130e"); ctx.fillStyle = g; ctx.fillRect(i * s, h * 0.02, s * 0.5, h * 0.9); }
    ctx.fillStyle = "#0a0809"; ctx.fillRect(0, h * 0.92, w, h * 0.08); ctx.fillStyle = "#8a6232"; ctx.fillRect(0, h * 0.915, w, h * 0.006);
  },
};
UPPERS.skyfall = (ctx, w, h) => { const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#0b0a0e"); g.addColorStop(1, "#1b1a20"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); };
