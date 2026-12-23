/** The boulevard: resort facades, vehicles, street furniture, Luxor, Excalibur and the valet garage. */
import { FONT_DISPLAY, FONT_SCRIPT, FONT_UI, PAL, SHARED, css, defineProp as register, fbm, hash2 } from "../kit.js";
import { PlaneGeometry } from "../../../vendor/three.bundle.js";

const HALF = Math.PI / 2;
const ASPHALT = 0x2b2931;
const STONE = 0xc4ae8a;

/** These rooms are wide and seen from afar, so one bevel segment per edge is plenty. */
function defineProp(name, build, meta) {
  register(name, (p, v) => {
    const { box } = p;
    p.box = (w, h, d, opts) => box.call(p, w, h, d, { seg: 1, ...opts });
    build(p, v);
  }, meta);
}

// ─── Shared helpers ────────────────────────────────────────────────────────

/** Centred lettering on a coloured ground. */
function lettering(lines, { bg = "#2a0a16", fg = "#ffe2a0", font = FONT_DISPLAY, frame = null } = {}) {
  return (ctx, w, h) => {
    if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h); }
    if (frame) { ctx.strokeStyle = frame; ctx.lineWidth = h * 0.05; ctx.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h * 0.88); }
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = fg;
    lines.forEach((line, i) => {
      ctx.font = `${font === FONT_UI ? "800 " : ""}${(h / lines.length) * 0.62}px ${font}`;
      ctx.fillText(line, w / 2, (h * (i + 0.54)) / lines.length, w * 0.86);
    });
  };
}

/** Fan of arching leaves. */
function leaves(p, { at = [0, 0, 0], n = 9, len = 0.7, w = 0.12, lift = 1.1, c = PAL.leaf, tip = PAL.leafLight }) {
  for (let i = 0; i < n; i += 1) {
    p.group({ at, rot: [0, (i / n) * Math.PI * 2 + p.rand() * 0.6, 0] }, () => {
      let y = 0; let z = 0; let pitch = lift * (0.75 + p.rand() * 0.5);
      for (let s = 0; s < 3; s += 1) {
        const seg = len / 3;
        p.box(w * [0.8, 1, 0.5][s], 0.012, seg * 1.15, { at: [0, y + Math.sin(pitch) * seg / 2, z + Math.cos(pitch) * seg / 2], rot: [-pitch, 0, 0], bevel: 0, color: s === 2 ? tip : c, mat: "leaf" });
        y += Math.sin(pitch) * seg; z += Math.cos(pitch) * seg; pitch -= 0.6;
      }
    });
  }
}

const BLOOMS = [0xff8a4a, 0xf25c8a, 0xffd27a, 0xe0409a];
function blossoms(p, n, spanX, spanZ, y, tones = BLOOMS) {
  for (let i = 0; i < n; i += 1) p.sphere(0.05, { at: [(p.rand() - 0.5) * spanX, y + p.rand() * 0.12, (p.rand() - 0.5) * spanZ], scale: [1, 0.75, 1], color: tones[i % tones.length], seg: 6 });
}

/** A ring of evenly spaced glowing bulbs along a closed outline. */
function bulbs(p, points, r, color, boost = 1.8) {
  for (const [x, y, z] of points) p.sphere(r, { at: [x, y, z], color, mat: "glow", boost, seg: 6 });
}

// ─── Vehicles ──────────────────────────────────────────────────────────────

/** l half length, cab/roof as [rear, front] x, heights above the road. */
const CARS = {
  sedan: { l: 2, w: 1.74, belt: 0.92, hood: 0.8, cab: [-1.4, 0.85], roof: [-0.95, 0.15], top: 1.42 },
  taxi: { l: 2, w: 1.74, belt: 0.92, hood: 0.8, cab: [-1.4, 0.85], roof: [-0.95, 0.15], top: 1.42 },
  sport: { l: 2.05, w: 1.86, belt: 0.74, hood: 0.6, cab: [-1.3, 0.85], roof: [-0.72, -0.02], top: 1.1 },
  suv: { l: 2.12, w: 1.86, belt: 1.08, hood: 1.02, cab: [-2, 1], roof: [-1.85, 0.42], top: 1.78 },
  coupe: { l: 1.95, w: 1.76, belt: 0.86, hood: 0.76, cab: [-1.25, 0.75], roof: [-0.65, 0.1], top: 1.28 },
  limo: { l: 3.6, w: 1.8, belt: 0.92, hood: 0.82, cab: [-2.95, 2.3], roof: [-2.5, 1.65], top: 1.44 },
};

function car(p, { kind = "sedan", c = 0x8c1f33, mat = "lacquer", lamps = true }) {
  const k = CARS[kind]; const { l, w } = k; const side = w / 2;
  const axles = [-l + 0.74, l - 0.8];
  p.group({ rot: [0, -HALF, 0] }, () => {
    const under = [];
    for (const x of axles) for (let i = 0; i <= 8; i += 1) { const a = Math.PI - (i / 8) * Math.PI; under.push([x + Math.cos(a) * 0.42, 0.28 + Math.sin(a) * 0.42]); }
    p.extrude([
      [-l + 0.05, 0.28], ...under, [l - 0.06, 0.28], [l, 0.42], [l - 0.02, k.hood - 0.16], [l - 0.2, k.hood - 0.03],
      [k.cab[1] + 0.1, k.belt - 0.02], [k.cab[0] - 0.02, k.belt], [-l + 0.12, k.belt - 0.05], [-l, k.belt - 0.26],
    ], w - 0.16, { color: c, mat, bevel: 0.07 });
    p.box(l * 2 - 0.3, 0.2, w - 0.3, { at: [0, 0.34, 0], color: 0x0c0b10, mat: "matte", bevel: 0 });
    // Glasshouse, roof skin and pillars.
    p.extrude([[k.cab[0], k.belt - 0.03], [k.cab[1], k.belt - 0.03], [k.roof[1], k.top - 0.05], [k.roof[0], k.top - 0.05]], w - 0.42, { color: 0x141a26, mat: "lacquer", bevel: 0.05 });
    const mid = (k.roof[0] + k.roof[1]) / 2;
    p.box(k.roof[1] - k.roof[0] + 0.16, 0.07, w - 0.36, { at: [mid, k.top - 0.02, 0], color: c, mat, bevel: 0.033 });
    p.mirror((s) => {
      const z0 = s * (side - 0.14); const z1 = s * (side - 0.19);
      for (const e of [0, 1]) p.tube([[k.cab[e], k.belt, z0], [k.roof[e], k.top - 0.03, z1]], 0.035, { color: c, mat, steps: 1, seg: 6 });
      const posts = kind === "limo" ? [-1.5, -0.3, 0.9] : [mid + 0.12];
      for (const x of posts) p.box(0.07, k.top - k.belt, 0.03, { at: [x, (k.top + k.belt) / 2 - 0.02, s * (side - 0.155)], color: c, mat, bevel: 0 });
      for (const x of [...posts, axles[1] - 0.52]) p.box(0.012, k.belt - 0.46, 0.012, { at: [x, k.belt * 0.5 + 0.24, s * (side - 0.004)], color: 0x0c0a10, bevel: 0 });
      for (const x of posts) p.box(0.17, 0.03, 0.03, { at: [x - 0.18, k.belt - 0.13, s * (side + 0.004)], color: 0xd8d4d0, mat: "metal", bevel: 0.01 });
      p.box(l * 2 - 0.5, 0.035, 0.025, { at: [0, 0.44, s * (side - 0.004)], color: 0xcfc8c0, mat: "metal", bevel: 0.01 });
      p.box(0.16, 0.12, 0.16, { at: [k.cab[1] - 0.12, k.belt + 0.08, s * (side + 0.07)], color: c, mat, bevel: 0.04 });
      for (const x of axles) p.group({ at: [x, 0.33, s * (side - 0.12)], rot: [s * HALF, 0, 0] }, () => {
        p.cyl(0.34, 0.34, 0.24, { color: 0x121116, mat: "satin", seg: 20 });
        p.cyl(0.22, 0.24, 0.02, { at: [0, 0.125, 0], color: 0xc8c4c4, mat: "metal", seg: 18 });
        p.radial(5, 0.11, () => p.box(0.045, 0.03, 0.2, { at: [0, 0.14, 0], color: 0x3a3840, mat: "metal", bevel: 0 }));
        p.cyl(0.05, 0.05, 0.04, { at: [0, 0.14, 0], color: PAL.gold, mat: "metal", seg: 10 });
      });
      p.box(0.05, 0.13, 0.32, { at: [l + 0.045, k.hood - 0.24, s * (side - 0.32)], color: 0xfff0cc, mat: lamps ? "glow" : "gloss", boost: 1.9, bevel: 0.02 });
      p.box(0.04, 0.12, 0.4, { at: [-l - 0.05, k.belt - 0.3, s * (side - 0.34)], color: 0xff2a24, mat: lamps ? "glow" : "gloss", boost: 1.5, bevel: 0.015 });
    });
    p.box(0.05, 0.14, w - 1.06, { at: [l + 0.045, k.hood - 0.25, 0], color: 0x17141c, mat: "gloss", bevel: 0.01 });
    for (let i = 0; i < 3; i += 1) p.box(0.02, 0.018, w - 1.1, { at: [l + 0.075, k.hood - 0.295 + i * 0.045, 0], color: 0xd8d4d0, mat: "metal", bevel: 0 });
    p.box(0.1, 0.12, w - 0.1, { at: [l + 0.03, 0.36, 0], color: 0xb8b2b0, mat: "metal", bevel: 0.04 });
    p.box(0.1, 0.12, w - 0.1, { at: [-l - 0.03, 0.36, 0], color: 0xb8b2b0, mat: "metal", bevel: 0.04 });
    for (const e of [-1, 1]) p.box(0.02, 0.1, 0.36, { at: [e * (l + 0.09), 0.38, 0], color: 0xf0e2b8, bevel: 0 });
    if (kind === "taxi") {
      p.box(0.24, 0.17, 0.66, { at: [mid, k.top + 0.1, 0], color: 0xffe08a, mat: "glow", boost: 1.35, bevel: 0.05 });
      p.mirror((s) => { for (let i = 0; i < 18; i += 1) p.box(0.1, 0.05, 0.012, { at: [-0.86 + i * 0.1, 0.66 + (i % 2) * 0.05, s * (side + 0.002)], color: i % 2 ? 0x14121a : 0xf4ead4, bevel: 0 }); });
    }
    if (kind === "suv") p.mirror((s) => p.tube([[-1.7, k.top + 0.02, s * 0.62], [-1.6, k.top + 0.09, s * 0.62], [0.15, k.top + 0.09, s * 0.62], [0.25, k.top + 0.02, s * 0.62]], 0.022, { color: 0xb8b2b0, mat: "metal", tension: 0.1 }));
    if (kind === "sport") {
      p.box(0.3, 0.035, w - 0.2, { at: [-l + 0.12, k.belt + 0.22, 0], rot: [0, 0, 0.12], color: c, mat, bevel: 0.015 });
      p.mirror((s) => { p.box(0.12, 0.22, 0.04, { at: [-l + 0.16, k.belt + 0.1, s * 0.6], color: 0x17141c, bevel: 0 }); p.box(1.5, 0.014, 0.16, { at: [1.35, k.hood + 0.14, s * 0.22], rot: [0, 0, -0.13], color: 0xf4ead4, bevel: 0 }); });
    }
    if (kind === "limo") {
      p.box(3.9, 0.02, 0.05, { at: [-0.3, k.top + 0.03, 0], color: PAL.gold, mat: "metal", bevel: 0 });
      p.mirror((s) => p.box(5.6, 0.02, 0.02, { at: [-0.2, k.belt - 0.02, s * (side - 0.02)], color: 0xffd28a, mat: "glow", boost: 1.6, bevel: 0 }));
      p.box(0.02, 0.14, 0.02, { at: [l - 0.25, k.hood + 0.08, 0], color: PAL.gold, mat: "metal", bevel: 0 });
    }
  });
}

defineProp("car", (p, v) => car(p, v), { solid: [1.9, 4.2] });

/**
 * One lane of moving traffic, centred on x = 15 of the map. `dir` 1 drives east.
 * Cars keep their distance and stop short of the player.
 */
defineProp("stripTraffic", (p, { dir = 1, cars = [["sedan", 0x8c1f33]], speed = 4.2, reach = 34 }) => {
  const gap = (reach * 2) / cars.length;
  const lane = cars.map((_, i) => ({ s: -reach + i * gap + 4, v: speed }));
  cars.forEach(([kind, c], i) => p.move({ rot: [0, dir * HALF, 0] }, (m) => car(m, { kind, c }), (o, t, _, dt = 0) => {
    const me = lane[i];
    const you = SHARED.uFocus.value;
    let room = 99;
    for (const other of lane) if (other !== me) { let d = other.s - me.s; if (d < 0) d += reach * 2; room = Math.min(room, d - 5.2); }
    if (Math.abs(you.z - o.parent.matrixWorld.elements[14]) < 1.7) { const d = (you.x - 15) * dir - me.s; if (d > 1) room = Math.min(room, d - 3.4); }
    const want = room > 3 ? speed : Math.max(0, room) * (speed / 3);
    me.v += (want - me.v) * Math.min(1, dt * 4);
    me.s += me.v * Math.min(dt, 0.1);
    if (me.s > reach) me.s -= reach * 2;
    o.position.z = me.s;
  }));
});

// ─── Street ────────────────────────────────────────────────────────────────

/** Everything under foot beyond the plan: paving, and the boulevard running on to both sides. */
defineProp("stripGround", (p, { pave = 0x9c8a7c, road = true }) => {
  p.grounding = 0; p.shadow = false;
  // Four slabs around the plan, so pools inside it keep their depth.
  for (const [x, z, w, d] of [[0, -46, 150, 62], [0, 46, 150, 62], [-45, 0, 60, 30], [45, 0, 60, 30]]) p.box(w, 0.02, d, { at: [x, -0.06, z], color: pave, mat: "matte", bevel: 0 });
  if (!road) return;
  p.mirror((s) => {
    p.box(58, 0.02, 6, { at: [s * 42, 0.02, 0], color: ASPHALT, mat: "satin", bevel: 0 });
    for (const z of [-3.12, 3.12]) p.box(58, 0.14, 0.24, { at: [s * 42, 0.06, z], color: STONE, mat: "matte", bevel: 0.03 });
    p.box(58, 0.12, 1.5, { at: [s * 42, 0.05, 0], color: 0x2f6a3c, mat: "matte", bevel: 0.04 });
    for (const z of [-2, 2]) for (let i = 0; i < 18; i += 1) p.box(1.2, 0.006, 0.1, { at: [s * (15 + i * 3), 0.035, z], color: 0xe8dcc0, bevel: 0 });
  });
});

/** Paint on the plan's own stretch of road (26 × 6): lanes, stop lines and the crossing. */
defineProp("roadPaint", (p, { cross = 4 }) => {
  p.grounding = 0; p.shadow = false;
  p.picture(26, 6, { key: `road-${cross}`, at: [0, 0.02, 0], rot: [-HALF, 0, 0], res: 1664, lit: true, transparent: true, finish: { roughness: 0.7 }, draw: (ctx, w, h) => {
    const u = w / 26; const mid = w / 2; const half = (cross / 2) * u;
    ctx.fillStyle = "rgba(246,236,214,0.92)";
    for (let i = 0; i < 6; i += 1) for (const y of [0, 4]) ctx.fillRect(mid - half + 0.12 * u + i * (cross / 6) * u, (y + 0.08) * u, (cross / 6) * u * 0.56, 1.84 * u);
    for (const s of [-1, 1]) {
      ctx.fillRect(mid + s * (half + 0.45 * u) - 0.13 * u, s < 0 ? 4.1 * u : 0.1 * u, 0.26 * u, 1.8 * u);
      for (let i = 0; i < 5; i += 1) for (const y of [1, 5]) ctx.fillRect(mid + s * (half + (1.6 + i * 2.1) * u) - 0.5 * u, (y - 0.04) * u, 1 * u, 0.08 * u);
      ctx.fillStyle = "rgba(255,196,74,0.95)";
      for (const y of [1.9, 4.04]) ctx.fillRect(s < 0 ? 0 : mid + half, y * u, mid - half, 0.06 * u);
      ctx.fillStyle = "rgba(246,236,214,0.92)";
    }
    // Worn tyre tracks keep the surface from reading as flat colour.
    ctx.fillStyle = "rgba(0,0,0,0.16)";
    for (const y of [0.45, 1.35, 4.45, 5.35]) ctx.fillRect(0, y * u, w, 0.22 * u);
  } });
  for (const z of [-3.06, -1.05, 1.05, 3.06]) p.mirror((s) => p.box(11, 0.1, 0.16, { at: [s * 7.5, 0.03, z], color: STONE, mat: "matte", bevel: 0.03 }));
});

/** Cat's-eyes down the middle of a closed lane; its footprint keeps guests out of the traffic. */
defineProp("stripLane", (p) => {
  for (let i = 0; i < 8; i += 1) p.box(0.09, 0.03, 0.09, { at: [-4.9 + i * 1.4, 0.02, 0], color: 0xffd98a, mat: "glow", boost: 0.9, bevel: 0 });
});

/** Twin-globe boulevard lamp. */
defineProp("stripLamp", (p, { h = 3.7, c = 0xffd49a, banner = null }) => {
  p.lathe([[0.001, 0], [0.2, 0], [0.2, 0.08], [0.12, 0.16], [0.09, 0.5], [0.05, 0.62], [0.045, h - 0.2], [0.001, h - 0.2]], { color: 0x2a2430, mat: "metal", seg: 14 });
  p.torus(0.1, 0.022, { at: [0, 0.52, 0], rot: [HALF, 0, 0], color: PAL.gold, mat: "metal", seg: 16 });
  p.mirror((s) => {
    p.tube([[0, h - 0.7, 0], [s * 0.2, h - 0.35, 0], [s * 0.42, h - 0.3, 0], [s * 0.46, h - 0.12, 0]], 0.024, { color: PAL.goldDeep, mat: "metal" });
    p.cyl(0.1, 0.06, 0.06, { at: [s * 0.46, h - 0.12, 0], color: PAL.gold, mat: "metal", seg: 12 });
    p.sphere(0.17, { at: [s * 0.46, h + 0.06, 0], color: c, mat: "glow", boost: 1.5, seg: 10 });
  });
  p.sphere(0.07, { at: [0, h - 0.12, 0], color: PAL.gold, mat: "metal", seg: 10 });
  if (banner) p.picture(0.56, 1.3, { key: `banner-${banner}`, at: [0, h - 1.75, 0.07], res: 96, lit: true, draw: lettering(banner.split("|"), { bg: "#5a1230" }) });
  p.light({ at: [0, h + 0.05, 0.2], color: c, intensity: 9, distance: 7.5, halo: 2.4, haloAlpha: 0.26 });
});

/** Boulevard palm: a lighter build than the indoor one, wound with fairy lights. */
defineProp("stripPalm", (p, { h = 4, lit = true }) => {
  const bend = (y) => 0.05 * h * (y / h) ** 2;
  for (let i = 0; i < 9; i += 1) { const y = (i + 0.5) * (h / 9); const r = 0.15 - i * 0.008 + (i ? 0 : 0.05); p.cyl(r * 0.86, r * 1.08, h / 9 + 0.02, { at: [bend(y), y, 0], color: i % 2 ? 0x8d6a48 : 0x785839, mat: "matte", seg: 8 }); }
  if (lit) p.tube(Array.from({ length: 44 }, (_, i) => { const y = 0.5 + (i / 43) * (h - 0.7); const r = 0.165 - y * 0.012; return [bend(y) + Math.cos(i * 1.5) * r, y, Math.sin(i * 1.5) * r]; }), 0.013, { color: 0xffcf86, mat: "glow", boost: 1.7, steps: 130, seg: 3 });
  const x = bend(h);
  p.sphere(0.17, { at: [x, h, 0], color: 0x8a7a44, mat: "matte", seg: 8 });
  for (const [n, len, lift, y] of [[10, 1.75, 0.62, 0.02], [7, 1.35, 1.05, 0.1]]) for (let i = 0; i < n; i += 1) {
    p.group({ at: [x, h + y, 0], rot: [0, (i / n) * Math.PI * 2 + p.rand() * 0.35 + lift, 0] }, () => {
      let py = 0; let pz = 0; let pitch = lift + p.rand() * 0.25;
      for (let k = 0; k < 5; k += 1) {
        const seg = len / 5; const w = [0.16, 0.25, 0.27, 0.21, 0.1][k];
        p.mirror((s) => p.box(w, 0.012, seg * 1.16, { at: [s * w * 0.42, py + Math.sin(pitch) * seg / 2, pz + Math.cos(pitch) * seg / 2], rot: [-pitch, 0, s * -0.42], bevel: 0, color: k % 2 ? PAL.leaf : PAL.leafLight, grad: PAL.leafDark, mat: "leaf" }));
        pz += Math.cos(pitch) * seg; py += Math.sin(pitch) * seg; pitch -= 0.36;
      }
    });
  }
  if (lit) p.halo({ at: [0, h * 0.5, 0], color: 0xffb868, size: 2.2, alpha: 0.14 });
});

/** Raised planting bed. `kind`: "tropic" | "flowers" | "desert" | "hedge". */
defineProp("stripBed", (p, { w = 4, d = 1, kind = "tropic", curb = STONE, glow = true }) => {
  p.block(w, 0.34, d, { color: curb, mat: "satin", bevel: 0.07 });
  p.box(w + 0.06, 0.07, d + 0.06, { at: [0, 0.34, 0], color: 0xdccaa8, mat: "satin", bevel: 0.03 });
  p.box(w - 0.24, 0.06, d - 0.24, { at: [0, 0.36, 0], color: kind === "desert" ? 0xc9a468 : 0x2c1c14, mat: "matte", bevel: 0 });
  const n = Math.max(2, Math.round(w * 1.25)); const iw = w - 0.4; const id = d - 0.36;
  for (let i = 0; i < n; i += 1) {
    const x = -iw / 2 + ((i + 0.5) / n) * iw; const z = (p.rand() - 0.5) * id;
    if (kind === "desert") {
      if (i % 3 === 0) { p.capsule(0.12, 0.7, { at: [x, 0.8, z], color: 0x4a8a58, mat: "matte", seg: 10 }); p.tube([[x, 0.75, z], [x + 0.26, 0.76, z], [x + 0.28, 1.05, z]], 0.07, { color: 0x4a8a58, mat: "matte" }); p.sphere(0.06, { at: [x, 1.28, z], color: 0xf25c8a, seg: 7 }); }
      else if (i % 3 === 1) p.blobby(0.26, { at: [x, 0.42, z], scale: [1.3, 0.8, 1], color: 0xb0835a, mat: "matte" });
      else leaves(p, { at: [x, 0.38, z], n: 11, len: 0.55, w: 0.08, lift: 1, c: 0x6a9a7a, tip: 0xa8c8a0 });
    } else if (kind === "hedge") p.blobby(0.36, { at: [x, 0.62, z * 0.3], scale: [1.1, 0.9, 0.85], color: PAL.leafDark, grad: PAL.leaf, mat: "leaf", rough: 0.16 });
    else {
      p.blobby(0.24, { at: [x, 0.5, z], color: PAL.leafDark, grad: PAL.leaf, mat: "leaf", rough: 0.4 });
      if (kind === "tropic") leaves(p, { at: [x + 0.12, 0.4, -z * 0.7], n: 8, len: 0.85 + p.rand() * 0.35, w: 0.17, lift: 1.25 });
      if (kind === "tropic" && i % 2) for (let k = 0; k < 3; k += 1) p.cone(0.045, 0.26, { at: [x + 0.12 + (k - 1) * 0.1, 1.02 + k * 0.05, -z * 0.7 + 0.1], rot: [0.5, 0, (1 - k) * 0.5], color: [0xff8a3a, 0xffc04a, 0xf2503a][k], seg: 6 });
    }
  }
  if (kind !== "desert") blossoms(p, Math.round(w * (kind === "flowers" ? 14 : 5)), iw, id, kind === "hedge" ? 0.9 : 0.62);
  if (glow) p.mirror((s) => p.halo({ at: [s * w * 0.28, 0.6, d / 2], color: 0xffb45a, size: 1.5, alpha: 0.16 }));
});

/** Round planter with a seat rim, about 2 across; stand a palm in the middle. */
defineProp("stripRing", (p, { r = 1 }) => {
  p.lathe([[r - 0.16, 0], [r - 0.06, 0], [r - 0.06, 0.32], [r, 0.36], [r, 0.44], [r - 0.3, 0.44], [r - 0.32, 0.36], [0.001, 0.36]], { color: STONE, mat: "satin", seg: 28 });
  p.cyl(r - 0.31, r - 0.31, 0.04, { at: [0, 0.38, 0], color: 0x2c1c14, mat: "matte", seg: 24 });
  p.torus(r - 0.02, 0.018, { at: [0, 0.27, 0], rot: [HALF, 0, 0], color: 0xffc878, mat: "glow", boost: 1.4, seg: 32, tubeSeg: 4 });
  p.radial(7, r * 0.42, () => p.blobby(0.2, { at: [0, 0.5, 0], color: PAL.leafDark, grad: PAL.leaf, mat: "leaf", rough: 0.3 }));
  blossoms(p, 26, r * 1.05, r * 1.05, 0.6);
});

/** Low clipped hedge that closes the plan's edge, `w` long. */
defineProp("stripHedge", (p, { w = 4 }) => {
  p.block(w, 0.2, 0.6, { color: STONE, mat: "satin", bevel: 0.05 });
  const n = Math.round(w * 1.7);
  for (let i = 0; i < n; i += 1) p.blobby(0.36, { at: [-w / 2 + ((i + 0.5) / n) * w, 0.46, 0], scale: [1.1, 0.95, 0.8], color: PAL.leafDark, grad: PAL.leaf, mat: "leaf", rough: 0.18 });
  blossoms(p, Math.round(w * 3), w - 0.3, 0.3, 0.76);
});

/** Slatted bench facing +Z. Seat height 0.42. */
defineProp("stripBench", (p, { w = 1.7 }) => {
  p.mirror((s) => { p.block(0.08, 0.4, 0.5, { at: [s * (w / 2 - 0.18), 0, 0], color: 0x2a2430, mat: "metal", bevel: 0.02 }); p.box(0.07, 0.5, 0.06, { at: [s * (w / 2 - 0.18), 0.62, -0.25], rot: [-0.16, 0, 0], color: 0x2a2430, mat: "metal", bevel: 0.02 }); });
  for (let i = 0; i < 4; i += 1) p.box(w, 0.045, 0.11, { at: [0, 0.42, -0.18 + i * 0.13], color: PAL.oak, mat: "satin", bevel: 0.015 });
  for (let i = 0; i < 3; i += 1) p.box(w, 0.1, 0.04, { at: [0, 0.56 + i * 0.13, -0.235 - i * 0.022], rot: [-0.16, 0, 0], color: PAL.oak, mat: "satin", bevel: 0.015 });
});

/** Wayfinding post with stacked finger boards; `lines` read from the south. */
defineProp("stripSignpost", (p, { lines = ["LUXOR"], c = "#123a4a" }) => {
  p.cyl(0.2, 0.24, 0.1, { at: [0, 0.05, 0], color: 0x2a2430, mat: "metal", seg: 16 });
  p.post(0.045, 1.6 + lines.length * 0.22, { color: PAL.goldDeep, mat: "metal", seg: 10 });
  lines.forEach((line, i) => {
    const y = 1.42 + (lines.length - 1 - i) * 0.4;
    p.box(1.34, 0.34, 0.08, { at: [0, y, 0.05], color: PAL.gold, mat: "metal", bevel: 0.03 });
    p.picture(1.26, 0.27, { key: `post-${line}-${c}`, at: [0, y, 0.095], res: 256, boost: 1.05, draw: lettering([line], { bg: c, fg: "#fff0cc", font: FONT_UI }) });
  });
  p.sphere(0.08, { at: [0, 1.66 + lines.length * 0.22 + 0.3 * (lines.length > 2 ? 1 : 0), 0], color: 0xffd98a, mat: "glow", boost: 1.5, seg: 10 });
});

/** Bus shelter with a bench and a lit poster. */
defineProp("busShelter", (p) => {
  const frame = { color: 0x2a2430, mat: "metal" };
  for (const x of [-1.6, 1.6]) for (const z of [-0.45, 0.45]) p.post(0.045, 2.2, { at: [x, 0, z], ...frame, seg: 10 });
  p.box(3.6, 0.1, 1.3, { at: [0, 2.25, 0], color: PAL.lagoon, mat: "lacquer", bevel: 0.045 });
  p.box(3.62, 0.05, 1.32, { at: [0, 2.19, 0], color: PAL.gold, mat: "metal", bevel: 0.02 });
  p.box(2.9, 1.5, 0.03, { at: [0, 1.35, -0.45], color: 0x9fd8e8, mat: "glass", bevel: 0 });
  p.box(3.2, 0.04, 0.05, { at: [0, 2.13, 0.45], color: 0xfff0d0, mat: "glow", boost: 1.6, bevel: 0 });
  p.box(0.12, 1.5, 0.94, { at: [1.6, 1.15, 0], color: 0x1a1420, mat: "gloss", bevel: 0.03 });
  p.picture(1.6, 0.3, { key: "bus-stop", at: [-0.5, 2.44, 0.66], res: 256, boost: 1.3, draw: lettering(["THE DEUCE · STRIP BUS"], { bg: "#0f3f58", fg: "#fff4d0", font: FONT_UI }) });
  p.box(1.66, 0.34, 0.05, { at: [-0.5, 2.44, 0.62], color: PAL.gold, mat: "metal", bevel: 0.02 });
  p.group({ at: [-0.3, 0, -0.1] }, () => {
    p.mirror((s) => p.block(0.08, 0.38, 0.36, { at: [s * 0.85, 0, 0], ...frame }));
    for (let i = 0; i < 3; i += 1) p.box(2.1, 0.05, 0.12, { at: [0, 0.4, -0.14 + i * 0.14], color: PAL.oak, mat: "satin", bevel: 0.015 });
  });
  p.picture(1.2, 1.2, { key: "bus-ad", at: [0.4, 1.4, -0.42], res: 192, boost: 1.1, draw: (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#3a1a6a"); g.addColorStop(0.6, "#e0608a"); g.addColorStop(1, "#ffb45a"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#ffe9a8"; ctx.beginPath(); ctx.arc(w / 2, h * 0.62, w * 0.2, 0, 7); ctx.fill();
    ctx.fillStyle = "#123a5a"; ctx.fillRect(0, h * 0.66, w, h * 0.34); ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.font = `${h * 0.2}px ${FONT_SCRIPT}`; ctx.fillText("Real sand.", w / 2, h * 0.24); ctx.font = `700 ${h * 0.09}px ${FONT_UI}`; ctx.fillText("MANDALAY BEACH", w / 2, h * 0.88);
  } });
  p.light({ at: [0, 2.9, 0.7], color: 0xffe6c0, intensity: 4, distance: 5, halo: 2, haloAlpha: 0.14 });
});

/** Food cart under a striped umbrella. Vendor side is -Z. */
defineProp("stripCart", (p, { c = 0xd2452f, c2 = 0xf6ead0, text = "HOT DOGS", goods = "dogs" }) => {
  p.block(1.7, 0.62, 0.84, { at: [0, 0.24, 0], color: c, mat: "lacquer", bevel: 0.06 });
  p.box(1.84, 0.07, 1, { at: [0, 0.89, 0], color: 0xd8d4d0, mat: "metal", bevel: 0.03 });
  p.picture(1.5, 0.4, { key: `cart-${text}`, at: [0, 0.55, 0.425], res: 256, boost: 1.05, draw: lettering([text], { bg: "#f6e6c0", fg: css(c), frame: css(c) }) });
  p.mirror((s) => p.group({ at: [s * 0.55, 0.24, 0.46], rot: [HALF, 0, 0] }, () => { p.torus(0.21, 0.035, { rot: [HALF, 0, 0], color: 0x17141c, seg: 18, tubeSeg: 6 }); p.radial(6, 0.1, () => p.box(0.02, 0.02, 0.2, { color: PAL.gold, mat: "metal", bevel: 0 })); }));
  for (let i = 0; i < 5; i += 1) {
    if (goods === "dogs") p.group({ at: [-0.55 + i * 0.2, 0.97, 0.18], rot: [0, 0.2, 0] }, () => { p.capsule(0.055, 0.2, { rot: [HALF, 0, 0], color: 0xd89a54, seg: 8 }); p.capsule(0.032, 0.25, { at: [0, 0.035, 0], rot: [HALF, 0, 0], color: 0xa83a24, mat: "gloss", seg: 8 }); });
    else p.group({ at: [-0.6 + i * 0.27, 0.92, 0.22] }, () => { p.block(0.2, 0.26 + (i % 2) * 0.1, 0.14, { color: [0xe2ac4a, 0x2fb6b4, 0xb3263e, 0x7a4ce0, 0xe2ac4a][i], mat: "gloss", bevel: 0.03 }); p.cone(0.12, 0.2, { at: [0, 0.46 + (i % 2) * 0.1, 0], color: 0xffd98a, mat: "metal", seg: 4 }); });
  }
  if (goods === "dogs") { p.mirror((s) => p.cyl(0.05, 0.06, 0.2, { at: [0.55 + s * 0.08, 1.02, 0.22], color: s > 0 ? 0xf2c23a : 0xc8281e, mat: "gloss", seg: 10 })); p.block(0.5, 0.18, 0.34, { at: [0.5, 0.92, -0.22], color: 0xc8c4c4, mat: "metal" }); }
  p.post(0.03, 1.5, { at: [-0.1, 0.9, -0.2], color: PAL.gold, mat: "metal", seg: 8 });
  p.group({ at: [-0.1, 2.25, -0.2] }, () => {
    p.radial(8, 0, (i) => p.extrude([[0, 0.42], [-0.45, 0.02], [0, -0.03], [0.45, 0.02]], 0.02, { at: [0, 0, 0.56], rot: [-0.95, 0, 0], color: i % 2 ? c2 : c, mat: "fabric" }));
    p.cone(1.12, 0.46, { at: [0, 0.2, 0], color: c, mat: "fabric", seg: 8 });
    p.radial(8, 0.62, (i) => { if (i % 2) p.box(0.5, 0.012, 0.95, { at: [0, 0.225, -0.06], rot: [0.39, 0, 0], color: c2, mat: "fabric", bevel: 0 }); }, { start: Math.PI / 8 });
    p.sphere(0.06, { at: [0, 0.48, 0], color: PAL.gold, mat: "metal", seg: 8 });
  });
  p.halo({ at: [0, 1.7, 0.4], color: 0xffd09a, size: 2, alpha: 0.12 });
});

/** Row of flyer and news boxes. */
defineProp("newsRacks", (p) => {
  const racks = [[0xb3263e, "SHOWS"], [0x2f5ea8, "MAPS"], [0xe2ac4a, "DEALS"], [0x2f7d44, "2 FOR 1"]];
  racks.forEach(([c], i) => p.group({ at: [-0.84 + i * 0.56, 0, 0] }, () => {
    p.block(0.1, 0.24, 0.1, { color: 0x2a2430, mat: "metal" });
    p.block(0.48, 0.78, 0.4, { at: [0, 0.2, 0], color: c, mat: "gloss", bevel: 0.04 });
    p.box(0.3, 0.04, 0.04, { at: [0, 0.44, 0.21], color: 0xd8d4d0, mat: "metal", bevel: 0 });
  }));
  p.picture(2.24, 0.42, { key: "news-racks", at: [0, 0.72, 0.205], res: 384, lit: true, transparent: true, draw: (ctx, w, h) => racks.forEach(([c, text], i) => {
    ctx.save(); ctx.translate((i / 4) * w + w * 0.03, 0); lettering([text, "FREE"], { bg: "#fdf2d4", fg: css(c), font: FONT_UI })(ctx, w * 0.19, h); ctx.restore();
  }) });
});

/** Three brass coin telescopes' worth of view; one per prop, looking +Z. */
defineProp("telescope", (p) => {
  p.lathe([[0.001, 0], [0.26, 0], [0.26, 0.06], [0.1, 0.12], [0.07, 0.95], [0.12, 1], [0.001, 1]], { color: 0x2f5a6a, mat: "gloss", seg: 16 });
  p.group({ at: [0, 1.15, 0], rot: [0.12, 0, 0] }, () => {
    p.sphere(0.2, { scale: [1.15, 0.9, 1.3], color: PAL.gold, mat: "metal", seg: 14 });
    p.mirror((s) => { p.cyl(0.07, 0.09, 0.34, { at: [s * 0.1, 0.02, 0.28], rot: [HALF, 0, 0], color: PAL.gold, mat: "metal", seg: 12 }); p.cyl(0.06, 0.06, 0.02, { at: [s * 0.1, 0.02, 0.455], rot: [HALF, 0, 0], color: 0x8ad0ff, mat: "glow", boost: 0.8, seg: 12 }); });
  });
});

// ─── Skyline ───────────────────────────────────────────────────────────────

const PARODY = {
  oasis: { name: "THE OASIS", w: 9, h: 9, c: 0x8fc4c0, glass: 0x5fb0ac, sign: 0x7de8e0 },
  dune: { name: "LUCKY DUNE", w: 7, h: 11, c: 0xd99a70, glass: 0xc0683e, sign: 0xffc24a },
  neon: { name: "NEON PALMS", w: 6, h: 8, c: 0xb48ac8, glass: 0x8a52a8, sign: 0xff6ad0 },
  royal: { name: "ROYALE", w: 8, h: 7, c: 0xe4dcd0, glass: 0x8c9cc0, sign: 0xffe0a0 },
};
/** Neighbouring hotel tower, front on +Z. Parody names only. */
defineProp("stripHotel", (p, { kind = "oasis" }) => {
  const k = PARODY[kind]; const frame = { color: k.c, mat: "facade", style: "plain", bevel: 0 };
  p.block(k.w, k.h, 4, { at: [0, 0, -2.02], color: k.glass, mat: "facade", style: "glass", bay: 0.33, storey: 0.38, bevel: 0 });
  p.mirror((s) => { for (const z of [-0.02, -4.02]) p.block(0.5, k.h + 0.1, 0.24, { at: [s * (k.w / 2 - 0.2), 0, z], ...frame }); });
  for (let i = 1; i < 4; i += 1) p.block(0.16, k.h, 0.16, { at: [(i / 4 - 0.5) * k.w, 0, 0.02], ...frame });
  for (const y of [k.h * 0.36, k.h * 0.7]) p.box(k.w + 0.1, 0.16, 4.16, { at: [0, y, -2.02], ...frame });
  p.block(k.w + 1.2, 1.3, 1.4, { at: [0, 0, 0.6], color: k.c, mat: "facade", style: "ribbon", storey: 0.62, bevel: 0 });
  p.box(k.w + 1.3, 0.1, 1.5, { at: [0, 1.32, 0.6], color: k.sign, mat: "glow", boost: 1.4, bevel: 0 });
  p.box(k.w + 0.3, 0.26, 4.3, { at: [0, k.h, -2], color: PAL.gold, mat: "metal", bevel: 0.05 });
  p.picture(k.w * 0.8, k.w * 0.17, { key: `hotelname-${kind}`, at: [0, k.h + 0.8, 0], res: 512, boost: 1.6, transparent: true, draw: lettering([k.name], { bg: null, fg: css(k.sign) }) });
  p.halo({ at: [0, k.h + 0.7, 0.4], color: k.sign, size: 5, alpha: 0.24 });
});

/** Stucco, sandstone, brick and tinted glass: [wall, window style]. */
const TOWERS = [
  [0xe2cfae, "punched"], [0x7fa9bc, "glass"], [0xc98f6c, "punched"], [0xeae2d4, "ribbon"], [0xb98a4a, "glass"], [0xd8b08a, "ribbon"],
  [0x6f9a94, "glass"], [0xb87a68, "punched"], [0xcfc6bc, "ribbon"], [0x8f86a8, "glass"], [0xdcc4a4, "punched"],
];
const CROWNS = [0xff6ad0, 0xffc24a, 0x5ae0e8, 0xff5a4a];

/** One tower of the far Strip on its podium. `n(k)` gives it its own numbers. */
function farTower(p, n, x, z, h) {
  const [c, style] = TOWERS[Math.floor(n(1) * TOWERS.length)];
  const w = 2.4 + n(2) * 3.4; const d = 2.2 + n(3) * 1.4;
  const wall = { color: c, mat: "facade", style, bay: 0.34 + n(4) * 0.14, storey: 0.34 + n(5) * 0.1, lit: 0.3 + n(6) * 0.25, bevel: 0 };
  const plain = { ...wall, style: "plain" };
  const neon = { color: CROWNS[Math.floor(n(7) * 4)], mat: "glow", boost: 1.2, bevel: 0 };
  const kind = n(8);
  p.group({ at: [x, 0, z], rot: [0, (n(9) - 0.5) * 0.7, 0] }, () => {
    p.block(w + 1.6, 0.9 + n(10) * 0.6, d + 1.2, { ...wall, style: "ribbon", storey: 0.5 });
    if (kind < 0.3) {
      p.block(w, h, d, wall); p.block(w + 0.14, 0.22, d + 0.14, { at: [0, h, 0], ...plain }); p.block(w * 0.4, 0.7, d * 0.5, { at: [w * 0.12, h + 0.2, 0], ...plain });
    } else if (kind < 0.5) {
      p.block(w, h * 0.62, d, wall); p.block(w * 0.72, h * 0.86, d * 0.84, wall); p.block(w * 0.44, h, d * 0.64, wall);
      p.post(0.05, h * 0.16, { at: [0, h, 0], ...plain, seg: 5 });
    } else if (kind < 0.68) {
      p.mirror((s) => p.group({ at: [s * w * 0.42, 0, 0], rot: [0, -s * 0.42, 0] }, () => p.block(w * 0.86, h, d * 0.7, wall)));
      p.block(w * 0.3, h + 0.6, d, { ...plain });
    } else if (kind < 0.84) {
      p.cyl(w * 0.42, w * 0.42, h, { at: [0, h / 2, 0], ...wall, style: "ribbon", seg: 14 }); p.cyl(w * 0.47, w * 0.47, 0.26, { at: [0, h, 0], ...plain, seg: 14 });
      p.cyl(w * 0.16, w * 0.3, 0.6, { at: [0, h + 0.4, 0], ...plain, seg: 10 });
    } else {
      p.block(w * 0.8, h * 0.86, w * 0.8, wall); p.cyl(0.02, w * 0.62, h * 0.2, { at: [0, h * 0.96, 0], rot: [0, Math.PI / 4, 0], ...plain, color: 0x6f8f8a, seg: 4 });
    }
    if (n(11) > 0.55 && kind < 0.3) p.box(w + 0.1, 0.1, d + 0.1, { at: [0, h - 0.24, 0], ...neon });
  });
}

/** The big wheel and the needle: two shapes nobody mistakes for an office block. */
function landmarks(p) {
  const steel = { color: 0xe8e2da, mat: "facade", style: "plain" };
  p.group({ at: [-15, 6.4, -9] }, () => {
    p.torus(5.4, 0.13, { ...steel, seg: 44, tubeSeg: 5 }); p.torus(4.9, 0.05, { ...steel, seg: 36, tubeSeg: 4 });
    for (let i = 0; i < 20; i += 1) {
      const a = (i / 20) * Math.PI * 2; const x = Math.cos(a); const y = Math.sin(a);
      p.tube([[0, 0, 0], [x * 5.3, y * 5.3, 0]], 0.025, { ...steel, steps: 1, seg: 3 });
      p.sphere(0.27, { at: [x * 5.75, y * 5.75, 0], color: 0xbfe6ff, mat: "window", seg: 8 });
    }
    p.mirror((s) => p.tube([[0, 0, 0.3], [s * 3, -6.4, 0.9]], 0.16, { ...steel, steps: 1, seg: 6 }));
  });
  p.group({ at: [29, 0, -20], scale: 0.6 }, () => {
    p.lathe([[1.5, 0], [0.62, 4], [0.42, 12], [0.55, 17], [0.001, 17]], { ...steel, seg: 12 });
    p.cyl(2.1, 0.7, 1.5, { at: [0, 17.6, 0], ...steel, seg: 18 }); p.cyl(1.9, 2.1, 0.7, { at: [0, 18.6, 0], color: 0xffe0a8, mat: "window", seg: 18 }); p.cyl(0.5, 1.9, 0.8, { at: [0, 19.3, 0], ...steel, seg: 18 });
    p.post(0.12, 5, { at: [0, 19.6, 0], ...steel, rTop: 0.02, seg: 6 }); p.sphere(0.2, { at: [0, 24.6, 0], color: 0xff5a4a, mat: "glow", boost: 2, seg: 6 });
  });
}

/** Bare desert ranges behind the city, faceted so the sun picks out their gullies. */
function mountains(p, w, d, z, height, seed, color) {
  const geo = new PlaneGeometry(w, d, 110, 12); const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i); const v = pos.getY(i) / d + 0.5;
    const ridge = 0.35 + 0.65 * fbm(x * 0.028 + 9, seed, { octaves: 3, seed });
    const y = Math.sin(Math.min(1, v * 1.35) * HALF) * ridge + (fbm(x * 0.16, v * 5, { octaves: 3, seed: seed + 5 }) - 0.5) * 0.34 * Math.min(1, v * 4);
    pos.setXYZ(i, x + (hash2(i, seed) - 0.5) * 1.6, Math.max(0, y) * height - 0.4, z - v * d);
  }
  p.add(geo, { color, grad: 0xa8857c, mat: "facade", style: "plain" });
}

/** The rest of the Strip, far to the north, with the desert ranges behind it. */
defineProp("stripSkyline", (p) => {
  p.grounding = 0; p.shadow = false;
  for (const [row, count, z, span, low, high] of [[0, 18, 0, 104, 4, 7.5], [1, 20, -15, 132, 5.5, 11.5], [2, 23, -38, 190, 8, 16]]) {
    for (let i = 0; i < count; i += 1) {
      const n = (k) => hash2(i * 3 + row, k, 31 + row);
      farTower(p, n, ((i + 0.5) / count - 0.5) * span + (n(12) - 0.5) * 2.4, z - n(13) * 6, low + n(14) ** 1.5 * (high - low));
    }
  }
  landmarks(p);
  mountains(p, 330, 34, -66, 16, 3, 0xa07a5e);
  mountains(p, 380, 30, -96, 26, 8, 0x8a6a62);
});

/** Low-rise blocks with neon rooflines and street trees that fill the ground before the skyline. */
defineProp("stripMidtown", (p, { w = 64, n = 20 }) => {
  p.grounding = 0; p.shadow = false;
  for (let i = 0; i < n; i += 1) {
    const x = ((i + 0.5) / n - 0.5) * w + (p.rand() - 0.5) * 1.4; const z = (p.rand() - 0.5) * 7; const h = 0.9 + p.rand() * 1.9; const bw = 2 + p.rand() * 1.8;
    const neon = CROWNS[i % 4]; const c = [0xd8b48c, 0xb98068, 0xe4d6bc, 0x9fb0a4, 0xc89a86][i % 5];
    p.block(bw, h, 2.2, { at: [x, 0, z], color: c, mat: "facade", style: "punched", bay: 0.5, storey: 0.55, lit: 0.6, bevel: 0 });
    p.box(bw + 0.08, 0.07, 2.28, { at: [x, h - 0.12, z], color: neon, mat: "glow", boost: 1.3, bevel: 0 });
    p.box(bw + 0.2, 0.16, 2.4, { at: [x, h, z], color: 0xcabfae, mat: "matte", bevel: 0 }); p.block(0.7, 0.3, 0.7, { at: [x + bw * 0.2, h, z - 0.4], color: 0xa8a29a, mat: "matte", bevel: 0 });
    if (i % 3 === 0) { p.block(0.1, 0.9, 0.1, { at: [x, h, z + 0.6], color: 0x2a2430, bevel: 0 }); p.box(1.1, 0.5, 0.1, { at: [x, h + 1.1, z + 0.6], color: neon, mat: "glow", boost: 1.15, bevel: 0 }); }
  }
  // The back street: asphalt, a verge of trees and whatever is parked there.
  p.box(w * 1.8, 0.02, 2.4, { at: [0, -0.03, 6.2], color: ASPHALT, mat: "satin", bevel: 0 }); p.box(w * 1.8, 0.02, 0.07, { at: [0, -0.015, 6.2], color: 0xffd27a, mat: "matte", bevel: 0 });
  p.box(w * 1.8, 0.06, 1.1, { at: [0, -0.02, 8.1], color: 0x5f8a48, mat: "matte", bevel: 0 });
  for (let i = 0; i < 30; i += 1) {
    const x = (i / 29 - 0.5) * w * 1.5 + (p.rand() - 0.5) * 0.9; const s = 0.8 + p.rand() * 0.45;
    p.post(0.07, 0.8 * s, { at: [x, 0, 8.1], color: 0x785839, mat: "matte", seg: 5 }); p.blobby(0.52 * s, { at: [x, 1.05 * s, 8.1], scale: [1, 0.9, 1], color: PAL.leafDark, grad: PAL.leafLight, mat: "leaf" });
    if (i % 2) { const c = [0xd8d4d0, 0xb3263e, 0x2f5ea8, 0x3a3a44, 0xe2ac4a][i % 5]; p.block(1.7, 0.4, 0.78, { at: [x, 0.12, 5.4], color: c, mat: "gloss", bevel: 0.1 }); p.block(0.95, 0.32, 0.68, { at: [x - 0.08, 0.5, 5.4], color: 0x1a2230, mat: "gloss", bevel: 0.1 }); }
  }
});

/** Resort lawn beyond the plan: mown turf in a stone kerb, with a path, shrubs and flowers. */
defineProp("stripLawn", (p, { w = 14, d = 5 }) => {
  p.grounding = 0; p.shadow = false;
  p.box(w + 0.3, 0.1, d + 0.3, { at: [0, -0.03, 0], color: STONE, mat: "matte", bevel: 0 });
  for (let i = 0; i < Math.round(w); i += 1) p.box(w / Math.round(w), 0.06, d, { at: [((i + 0.5) / Math.round(w) - 0.5) * w, 0.02, 0], color: i % 2 ? 0x5f8f48 : 0x568442, mat: "matte", bevel: 0 });
  p.box(w, 0.02, 0.9, { at: [0, 0.06, d * 0.12], color: 0xd8c4a0, mat: "matte", bevel: 0 });
  for (let i = 0; i < Math.round(w * 0.9); i += 1) p.blobby(0.24 + p.rand() * 0.24, { at: [(p.rand() - 0.5) * (w - 1), 0.16, (p.rand() < 0.5 ? -1 : 1) * d * (0.3 + p.rand() * 0.14)], color: PAL.leafDark, grad: PAL.leaf, mat: "leaf", rough: 0.3 });
  blossoms(p, Math.round(w * 5), w - 1, 0.5, 0.1);
});

/** Elevated tram: piers, beam and a train that glides across. Runs along X. */
defineProp("monorail", (p, { span = 74, y = 2.7, speed = 3.2 }) => {
  for (let x = -span / 2 + 4; x < span / 2; x += 6.5) {
    p.block(0.5, y - 0.1, 0.5, { at: [x, 0, 0], color: 0xb7a68c, mat: "satin", bevel: 0.1 });
    p.block(1.3, 0.24, 0.8, { at: [x, y - 0.34, 0], color: 0xc8b89c, mat: "satin", bevel: 0.08 });
  }
  p.box(span, 0.3, 0.56, { at: [0, y, 0], color: 0xb7a68c, mat: "satin", bevel: 0.05 });
  p.box(span, 0.04, 0.03, { at: [0, y + 0.06, 0.3], color: 0x5ae0e8, mat: "glow", boost: 1.6, bevel: 0 });
  p.move({ at: [0, y + 0.18, 0] }, (m) => {
    for (let i = 0; i < 3; i += 1) m.group({ at: [(i - 1) * 3.1, 0, 0] }, () => {
      const nose = i !== 1; const s = i ? 1 : -1;
      m.box(2.9, 0.95, 0.95, { at: [0, 0.5, 0], color: 0xf2ead8, mat: "gloss", bevel: 0.22, seg: 4 });
      if (nose) m.sphere(0.46, { at: [s * 1.35, 0.44, 0], scale: [1, 0.95, 1], color: 0xf2ead8, mat: "gloss", seg: 16 });
      m.box(2.5, 0.34, 0.97, { at: [0, 0.62, 0], color: 0xffe2a4, mat: "glow", boost: 1.15, bevel: 0.03 });
      for (let k = 0; k < 6; k += 1) m.box(0.06, 0.36, 0.99, { at: [-1.25 + k * 0.5, 0.62, 0], color: 0x5a2a4a, bevel: 0 });
      m.box(2.86, 0.1, 0.98, { at: [0, 0.24, 0], color: PAL.gold, mat: "metal", bevel: 0.02 });
      if (nose) m.sphere(0.07, { at: [s * 1.76, 0.36, 0.2], color: 0xfff4d8, mat: "glow", boost: 2, seg: 8 });
    });
  }, (o, t) => { const u = (t * speed + 46) % (span + 40); o.position.x = u - (span + 40) / 2; });
});

// ─── Mandalay Bay ──────────────────────────────────────────────────────────

function goldWing(p, w, h) {
  p.block(w, h, 2.2, { at: [0, 0, -1.12], color: 0xd8a545, mat: "facade", style: "glass", bay: 0.24, storey: 0.265, lit: 0.42, bevel: 0 });
  const n = Math.round(w / 2);
  for (let i = 0; i <= n; i += 1) p.block(0.1, h + 0.1, 0.16, { at: [-w / 2 + (i / n) * w, 0, 0.05], color: PAL.goldLight, mat: "metal", bevel: 0.03 });
  for (const y of [h * 0.34, h * 0.68]) p.box(w + 0.06, 0.12, 0.2, { at: [0, y, 0.05], color: PAL.gold, mat: "metal", bevel: 0.03 });
  p.box(w + 0.24, 0.42, 2.6, { at: [0, h + 0.12, -1.05], color: PAL.gold, mat: "metal", bevel: 0.08 });
  p.box(w + 0.1, 0.07, 0.06, { at: [0, h - 0.13, 0.12], color: 0xffd48a, mat: "glow", boost: 1.9, bevel: 0 });
}

/** The three gold wings, on their planted podium. About 32 wide and 10 high. */
defineProp("mandalayTowers", (p, { h = 7.4 }) => {
  p.grounding = 0.15;
  p.mirror((s) => p.group({ at: [s * 9.1, 0, 1.35], rot: [0, -s * 0.3, 0] }, () => goldWing(p, 13, h)));
  p.group({ at: [0, 0, -0.4] }, () => goldWing(p, 6.4, h + 0.9));
  p.group({ at: [0, h + 1.2, -1] }, () => {
    p.block(4.6, 0.5, 1.6, { color: 0xa8742a, mat: "metal", bevel: 0.06 });
    p.post(0.05, 2, { at: [0, 0.4, 0], color: PAL.gold, mat: "metal" });
    p.sphere(0.11, { at: [0, 2.45, 0], color: 0xff5a4a, mat: "glow", boost: 2.2, seg: 8 });
  });
  p.box(5.8, 0.95, 0.1, { at: [0, h + 0.1, -0.28], color: 0x5a1a24, mat: "gloss", bevel: 0.03 });
  p.picture(5.6, 0.85, { key: "mandalay-crown", at: [0, h + 0.1, -0.2], res: 768, boost: 1.7, transparent: true, draw: lettering(["MANDALAY BAY"], { bg: null, fg: "#ffe3a0" }) });
  // Podium: an arcade of lit arches under a balustrade.
  p.block(33, 1.7, 2.4, { at: [0, 0, 2.6], color: 0xd0b484, grad: 0xe6cc98, mat: "satin", bevel: 0.08 });
  p.box(33.2, 0.14, 2.6, { at: [0, 1.74, 2.6], color: 0xecd9b0, mat: "satin", bevel: 0.05 });
  for (let i = 0; i < 26; i += 1) {
    const x = -15.6 + i * 1.25;
    p.box(0.7, 0.95, 0.04, { at: [x, 0.7, 3.81], color: 0xffc878, grad: 0xffe8b8, mat: "window", bevel: 0 });
    p.cyl(0.35, 0.35, 0.04, { at: [x, 1.17, 3.81], rot: [HALF, 0, 0], color: 0xffe8b8, mat: "window", seg: 16 });
    p.block(0.2, 1.6, 0.16, { at: [x + 0.625, 0, 3.86], color: 0xecd9b0, mat: "satin", bevel: 0.03 });
  }
  p.mirror((s) => { for (const x of [4, 9, 14]) p.halo({ at: [s * x, 1.2, 4.4], color: 0xffb45a, size: 4.4, alpha: 0.2 }); });
});

/** Pagoda-roofed entrance, 9 wide: gold doors on z = 0, canopy out to z = 1.8. */
defineProp("porteCochere", (p) => {
  p.block(9.4, 3.5, 0.5, { at: [0, 0, -0.3], color: 0xd8bc8a, grad: 0xe8d0a0, mat: "satin", bevel: 0.06 });
  p.picture(4.2, 2.5, { key: "gold-doors", at: [0, 1.27, 0], res: 512, boost: 1.15, draw: (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#ffe6a8"); g.addColorStop(0.6, "#ffc468"); g.addColorStop(1, "#8a4a1c"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(255,250,230,0.9)"; for (const x of [0.2, 0.5, 0.8]) { ctx.beginPath(); ctx.ellipse(w * x, h * 0.3, w * 0.03, h * 0.12, 0, 0, 7); ctx.fill(); }
    ctx.fillStyle = "rgba(70,24,14,0.55)"; for (const x of [0.12, 0.36, 0.62, 0.88]) { ctx.beginPath(); ctx.ellipse(w * x, h * 0.86, w * 0.05, h * 0.12, 0, 0, 7); ctx.fill(); }
    ctx.strokeStyle = "#7a4712"; for (let i = 0; i <= 4; i += 1) { ctx.lineWidth = i % 2 ? w * 0.012 : w * 0.022; ctx.beginPath(); ctx.moveTo((i / 4) * w, 0); ctx.lineTo((i / 4) * w, h); ctx.stroke(); }
    ctx.lineWidth = h * 0.03; ctx.strokeRect(0, 0, w, h); ctx.beginPath(); ctx.moveTo(0, h * 0.2); ctx.lineTo(w, h * 0.2); ctx.stroke();
    ctx.fillStyle = "#7a4712"; for (const x of [0.22, 0.28, 0.72, 0.78]) ctx.fillRect(w * x - 3, h * 0.42, 6, h * 0.24);
  } });
  p.mirror((s) => {
    for (const [x, z] of [[2.3, 0.1], [4.3, 0.1], [2.5, 0.95], [4.3, 0.95]]) {
      p.lathe([[0.001, 0], [0.3, 0], [0.3, 0.3], [0.22, 0.36], [0.19, 0.5], [0.16, 2.75], [0.24, 2.9], [0.32, 3.05], [0.001, 3.05]], { at: [s * x, 0, z], color: PAL.crimson, mat: "lacquer", seg: 20 });
      for (const y of [0.34, 0.52, 1.6, 2.86]) p.torus(y < 0.4 ? 0.26 : y > 2.8 ? 0.23 : 0.19, 0.03, { at: [s * x, y, z], rot: [HALF, 0, 0], color: PAL.gold, mat: "metal", seg: 20 });
    }
    p.picture(1.2, 1.7, { key: "lotus-panel", at: [s * 3.3, 1.45, 0], res: 128, boost: 0.95, draw: (ctx, w, h) => { ctx.fillStyle = "#5a1a2a"; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = "#ffcf7a"; ctx.lineWidth = 3; for (let i = 0; i < 7; i += 1) { ctx.beginPath(); ctx.ellipse(w / 2, h * 0.52, w * (0.08 + i * 0.055), h * 0.24, (i - 3) * 0.42, 0, 7); ctx.stroke(); } ctx.strokeRect(6, 6, w - 12, h - 12); } });
  });
  // Two-tier roof with lifted corners.
  const eave = (w, d, y, h) => {
    const n = 14; const line = Array.from({ length: n + 1 }, (_, i) => { const u = (i / n) * 2 - 1; return [u * w / 2, Math.abs(u) ** 3 * 0.34]; });
    p.extrude([...line, ...line.map(([x, yy]) => [x * 0.86, yy * 0.5 + h]).reverse()], d, { at: [0, y, 0.7], color: 0x7a2036, grad: 0xa83a3a, mat: "lacquer", bevel: 0.03 });
    p.tube(line.map(([x, yy]) => [x, y + yy, 0.7 + d / 2 + 0.05]), 0.055, { color: PAL.gold, mat: "metal", steps: 30 });
    p.tube(line.map(([x, yy]) => [x * 0.98, y + yy - 0.09, 0.7 + d / 2 + 0.02]), 0.028, { color: 0xffd48a, mat: "glow", boost: 2, steps: 30 });
    p.mirror((s) => { for (const e of [-1, 1]) p.cone(0.09, 0.42, { at: [s * (w / 2 + 0.03), y + 0.5, 0.7 + e * d / 2], rot: [0, 0, -s * 0.35], color: PAL.goldLight, mat: "metal", seg: 8 }); });
  };
  eave(10.4, 2.5, 3.1, 0.62);
  p.block(7, 0.75, 1.5, { at: [0, 3.66, 0.5], color: 0xd8bc8a, mat: "satin", bevel: 0.05 });
  eave(8, 2, 4.35, 0.8);
  p.lathe([[0.001, 0], [0.4, 0], [0.3, 0.18], [0.12, 0.3], [0.16, 0.42], [0.06, 0.7], [0.001, 1.1]], { at: [0, 5.12, 0.7], color: PAL.goldLight, mat: "metal", seg: 18 });
  p.picture(5.4, 0.72, { key: "mandalay-canopy", at: [0, 4.02, 1.27], res: 768, boost: 1.6, transparent: true, draw: lettering(["MANDALAY BAY"], { bg: null, fg: "#ffe3a0" }) });
  for (let i = 0; i < 7; i += 1) p.cyl(0.12, 0.12, 0.03, { at: [-3.3 + i * 1.1, 3.06, 1.1], color: 0xffe6b8, mat: "glow", boost: 1.7, seg: 12 });
  p.light({ at: [0, 3, 1.9], color: 0xffc878, intensity: 11, distance: 8, halo: 5, haloAlpha: 0.2 });
});

/** Runner carpet, `l` long along Z. */
defineProp("stripCarpet", (p, { w = 2, l = 8, c = 0x8c1f33 }) => {
  p.grounding = 0; p.shadow = false;
  p.box(w, 0.03, l, { at: [0, 0.016, 0], color: PAL.gold, mat: "brushed", bevel: 0 });
  p.box(w - 0.14, 0.03, l - 0.14, { at: [0, 0.022, 0], color: c, mat: "fabric", bevel: 0 });
  p.mirror((s) => p.box(0.04, 0.031, l - 0.4, { at: [s * (w / 2 - 0.22), 0.023, 0], color: PAL.goldLight, mat: "fabric", bevel: 0 }));
});

/** Carved elephant with a jewelled blanket, on a plinth, facing +Z. */
defineProp("stoneElephant", (p, { c = 0xd6c09a }) => {
  p.block(1.3, 0.42, 1.9, { color: 0xb89c70, mat: "satin", bevel: 0.06 });
  p.box(1.4, 0.09, 2, { at: [0, 0.42, 0], color: PAL.gold, mat: "metal", bevel: 0.03 });
  const s1 = { color: c, mat: "satin" };
  p.group({ at: [0, 0.46, 0] }, () => {
    for (const x of [-0.27, 0.27]) for (const z of [-0.5, 0.36]) { p.cyl(0.17, 0.2, 0.7, { at: [x, 0.35, z], ...s1, seg: 14 }); p.torus(0.185, 0.03, { at: [x, 0.13, z], rot: [HALF, 0, 0], color: PAL.gold, mat: "metal", seg: 16 }); }
    p.sphere(0.6, { at: [0, 1, -0.12], scale: [0.86, 0.84, 1.18], ...s1 });
    p.sphere(0.63, { at: [0, 1.02, -0.14], scale: [0.86, 0.86, 0.72], color: PAL.crimson, mat: "satin", to: 1.45 });
    p.torus(0.52, 0.035, { at: [0, 1.09, -0.14], rot: [HALF, 0, 0], scale: [1.04, 0.87, 1], color: PAL.goldLight, mat: "metal", seg: 26 });
    p.sphere(0.4, { at: [0, 1.36, 0.62], scale: [0.92, 1, 0.92], ...s1 });
    p.sphere(0.13, { at: [0, 1.68, 0.76], color: PAL.goldLight, mat: "metal", seg: 12 });
    p.mirror((s) => {
      p.sphere(0.4, { at: [s * 0.46, 1.36, 0.5], rot: [0, s * 0.55, s * 0.12], scale: [0.95, 1.1, 0.16], ...s1 });
      p.tube([[s * 0.17, 1.14, 0.9], [s * 0.22, 1.02, 1.12], [s * 0.2, 1.1, 1.32]], 0.045, { color: 0xfff4dc, mat: "gloss", seg: 8 });
      p.sphere(0.035, { at: [s * 0.2, 1.46, 0.95], color: 0x1a1218, mat: "gloss", seg: 8 });
    });
    p.tube([[0, 1.3, 0.92], [0, 0.98, 1.14], [0, 0.86, 1.36], [0, 1.08, 1.52], [0, 1.36, 1.5]], 0.105, { ...s1, seg: 10, steps: 22 });
  });
  p.halo({ at: [0, 0.9, 1.3], color: 0xffb45a, size: 2.2, alpha: 0.18 });
});

/** Fountain for a pool of water tiles: tiered bowls, a swaying jet ring and lotus lights. */
defineProp("stripFountain", (p, { w = 5, d = 3 }) => {
  const water = { color: 0xbff4ff, mat: "glow", boost: 0.95 };
  p.grounding = 0;
  p.lathe([[0.001, -0.4], [0.7, -0.4], [0.62, 0.1], [0.3, 0.24], [0.2, 0.7], [0.86, 0.94], [0.9, 1.02], [0.78, 1], [0.18, 0.86], [0.14, 1.35], [0.46, 1.5], [0.48, 1.56], [0.1, 1.5], [0.001, 1.62]], { color: 0xe6d2a6, mat: "satin", seg: 32 });
  p.torus(0.9, 0.03, { at: [0, 1.02, 0], rot: [HALF, 0, 0], color: PAL.gold, mat: "metal", seg: 36 });
  p.cyl(0.8, 0.8, 0.02, { at: [0, 0.98, 0], color: 0x7de8f0, mat: "glow", boost: 0.7, seg: 28 });
  p.radial(12, 0, () => p.tube([[0, 1, 0.86], [0, 0.95, 1], [0, 0.5, 1.1], [0, -0.1, 1.14]], 0.022, { ...water, seg: 5, steps: 8 }));
  p.radial(8, 0, () => p.tube([[0, 1.55, 0.44], [0, 1.5, 0.55], [0, 1, 0.64]], 0.018, { ...water, seg: 5, steps: 6 }));
  p.move({ at: [0, 1.55, 0] }, (m) => { for (const [r, h] of [[0.05, 1.15], [0.09, 0.8]]) m.cone(r, h, { at: [0, h / 2, 0], ...water, seg: 8 }); for (let i = 0; i < 7; i += 1) m.sphere(0.035, { at: [Math.sin(i * 2.4) * 0.09, 0.7 + (i % 4) * 0.13, Math.cos(i * 2.4) * 0.09], ...water, seg: 6 }); }, (o, t, i) => { o.scale.y = 1 + Math.sin(t * 1.7 + i) * 0.22; });
  p.move({}, (m) => m.mirror((s) => {
    for (let k = 0; k < 5; k += 1) { const x = s * (w / 2 - 0.4); const z = -d / 2 + 0.5 + k * ((d - 1) / 4); m.tube([[x, -0.1, z], [x * 0.86, 0.85, z * 0.9], [x * 0.66, 1.02, z * 0.75], [x * 0.48, -0.1, z * 0.6]], 0.03, { ...water, seg: 5, steps: 14 }); }
  }), (o, t, i) => { o.scale.y = 0.82 + Math.sin(t * 1.3 + i * 2) * 0.24; });
  for (let i = 0; i < 7; i += 1) {
    const a = i * 2.4; const x = Math.cos(a) * (w / 2 - 0.45) * (0.8 + (i % 3) * 0.1); const z = Math.sin(a) * (d / 2 - 0.35);
    p.cyl(0.2, 0.2, 0.012, { at: [x, -0.07, z], color: PAL.leaf, seg: 12 });
    p.radial(6, 0.05, () => p.cone(0.035, 0.13, { at: [0, -0.01, 0], rot: [0.55, 0, 0], color: 0xff9ac0, seg: 5 }), { y: 0 });
    p.group({ at: [x, 0, z] }, () => { p.radial(6, 0.05, () => p.cone(0.035, 0.13, { at: [0, 0, 0], rot: [0.55, 0, 0], color: 0xffa8c8, seg: 5 })); p.sphere(0.04, { color: 0xffe28a, mat: "glow", boost: 1.5, seg: 6 }); });
  }
  p.light({ at: [0, 3, 0.8], color: 0x9ff0ff, intensity: 6, distance: 6, halo: 3.4, haloAlpha: 0.12 });
});

const diamond = (a, b, n = 56) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; const c = Math.cos(t); const s = Math.sin(t); return [Math.sign(c) * Math.abs(c) ** 1.25 * a, Math.sign(s) * Math.abs(s) ** 1.25 * b]; });
/** The boulevard's bulb-framed welcome sign, about 5 wide and 5 high. */
defineProp("welcomeSign", (p) => {
  const A = 2.35; const B = 1.32; const Y = 2.35;
  p.mirror((s) => { p.block(0.16, 4.3, 0.16, { at: [s * 1.05, 0, -0.16], color: 0x2f6fb0, mat: "gloss", bevel: 0.04 }); p.block(0.5, 0.16, 0.5, { at: [s * 1.05, 0, -0.16], color: STONE, bevel: 0.04 }); });
  p.extrude(diamond(A + 0.17, B + 0.17), 0.24, { at: [0, Y, 0], color: PAL.gold, mat: "metal", bevel: 0.03 });
  p.extrude(diamond(A + 0.06, B + 0.06), 0.2, { at: [0, Y, 0.06], color: 0xb3263e, mat: "gloss", bevel: 0.02 });
  p.picture(A * 2, B * 2, { key: "welcome-south-strip", at: [0, Y, 0.2], res: 768, boost: 0.82, transparent: true, draw: (ctx, w, h) => {
    ctx.save(); ctx.translate(w / 2, h / 2); ctx.beginPath(); diamond(w / 2 - 4, h / 2 - 4).forEach(([x, y], i) => (i ? ctx.lineTo(x, -y) : ctx.moveTo(x, -y))); ctx.closePath(); ctx.fillStyle = "#efe0c2"; ctx.fill(); ctx.clip();
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillStyle = "#1f62b8"; ctx.font = `${h * 0.17}px ${FONT_SCRIPT}`; ctx.fillText("to the", 0, -h * 0.2);
    ctx.fillStyle = "#d02a34"; ctx.font = `${h * 0.36}px ${FONT_DISPLAY}`; ctx.lineWidth = h * 0.012; ctx.strokeStyle = "#d02a34"; ctx.fillText("South Strip", 0, h * 0.035, w * 0.76); ctx.strokeText("South Strip", 0, h * 0.035, w * 0.76);
    ctx.fillStyle = "#1f62b8"; ctx.font = `800 ${h * 0.085}px ${FONT_UI}`; ctx.fillText("LAS VEGAS  ·  NEVADA", 0, h * 0.25); ctx.restore();
  } });
  const arc = (i) => 1.3 - Math.abs(i - 3) * 0.055;
  for (let i = 0; i < 7; i += 1) p.cyl(0.31, 0.31, 0.14, { at: [(i - 3) * 0.6, Y + arc(i), 0.2], rot: [HALF, 0, 0], color: PAL.gold, mat: "metal", seg: 24 });
  p.picture(4.2, 0.8, { key: "welcome-discs", at: [0, Y + 1.22, 0.28], res: 640, boost: 0.9, transparent: true, draw: (ctx, w, h) => {
    const u = w / 4.2; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `800 ${u * 0.38}px ${FONT_UI}`;
    [..."WELCOME"].forEach((ch, i) => { const x = w / 2 + (i - 3) * 0.6 * u; const y = h / 2 - (arc(i) - 1.22) * u; ctx.fillStyle = "#f3e6cc"; ctx.beginPath(); ctx.arc(x, y, u * 0.265, 0, 7); ctx.fill(); ctx.fillStyle = "#c81e2a"; ctx.fillText(ch, x, y + u * 0.02); });
  } });
  p.group({ at: [0, Y + 2.15, 0.05] }, () => {
    const star = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2 + HALF; const r = i % 2 ? 0.2 : (i % 4 ? 0.44 : 0.62); return [Math.cos(a) * r, Math.sin(a) * r]; });
    p.extrude(star, 0.12, { color: 0xffc23a, mat: "glow", boost: 1.25 });
    p.extrude(star.map(([x, y]) => [x * 0.62, y * 0.62]), 0.18, { color: 0xe02a30, mat: "glow", boost: 1.2 });
  });
  const ring = diamond(A + 0.115, B + 0.115, 52).map(([x, y]) => [x, Y + y, 0.2]);
  for (const k of [0, 1]) p.move({}, (m) => bulbs(m, ring.filter((_, i) => i % 2 === k), 0.055, 0xffe9a0, 2.1), (o, t) => { o.visible = Math.floor(t * 2.6) % 2 === k || t % 9 < 5; });
  p.halo({ at: [0, Y, 0.8], color: 0xffa050, size: 6, alpha: 0.1 });
  p.light({ at: [0, 3.4, 2.4], color: 0xffdca0, intensity: 5, distance: 6.5, halo: 0 });
}, { solid: [3.2, 0.8] });

/** Compass rose set into the paving. */
defineProp("plazaRose", (p, { d = 4, title = "SOUTH STRIP", ground = "#2a1420", field = "#7a2436" }) => {
  p.shadow = false; p.grounding = 0;
  p.picture(d, d, { key: `rose-${title}`, at: [0, 0.02, 0], rot: [-HALF, 0, 0], res: 512, lit: true, transparent: true, finish: { roughness: 0.3, metalness: 0.2 }, draw: (ctx, w) => {
    const c = w / 2; ctx.translate(c, c);
    const ring = (r, f) => { ctx.fillStyle = f; ctx.beginPath(); ctx.arc(0, 0, r * c, 0, 7); ctx.fill(); };
    ring(0.99, "#c9953c"); ring(0.95, ground); ring(0.72, "#c9953c"); ring(0.69, field);
    for (let i = 0; i < 16; i += 1) { ctx.save(); ctx.rotate((i / 16) * Math.PI * 2); const r = (i % 4 === 0 ? 0.66 : i % 2 === 0 ? 0.5 : 0.32) * c; ctx.fillStyle = i % 2 ? "#a06a24" : "#f0cc80"; ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(c * 0.09, -c * 0.12); ctx.lineTo(0, 0); ctx.fill(); ctx.fillStyle = i % 2 ? "#7a4a18" : "#b8822e"; ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(-c * 0.09, -c * 0.12); ctx.lineTo(0, 0); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = "#f4d898"; ctx.font = `${c * 0.17}px ${FONT_DISPLAY}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const text = `${title} · ${title} · `; [...text].forEach((ch, i) => { ctx.save(); ctx.rotate((i / text.length) * Math.PI * 2); ctx.fillText(ch, 0, -c * 0.835); ctx.restore(); });
  } });
});

/** Small drive-in portal: `text` over a glowing opening, 2.4 wide, facing +Z. */
defineProp("stripPortal", (p, { text = "VALET", c = 0xffc866, wall = 0xc8ac7c }) => {
  p.block(3.4, 3, 1.6, { at: [0, 0, -0.9], color: wall, mat: "satin", bevel: 0.08 });
  p.box(3.7, 0.24, 2, { at: [0, 3.04, -0.8], color: PAL.gold, mat: "metal", bevel: 0.05 });
  p.picture(2, 2.2, { key: `portal-${c}`, at: [0, 1.1, -0.08], res: 128, boost: 1.05, draw: (ctx, w, h) => { const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#3a2414"); g.addColorStop(0.5, css(c)); g.addColorStop(1, "#6a4420"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.fillStyle = "rgba(255,250,230,0.8)"; ctx.fillRect(w * 0.1, h * 0.1, w * 0.8, h * 0.03); ctx.fillRect(w * 0.22, h * 0.24, w * 0.56, h * 0.02); } });
  p.mirror((s) => { p.block(0.24, 2.3, 0.3, { at: [s * 1.12, 0, 0], color: PAL.gold, mat: "metal", bevel: 0.04 }); p.box(0.05, 2, 0.05, { at: [s * 0.95, 1.1, 0.04], color: c, mat: "glow", boost: 1.7, bevel: 0 }); });
  p.box(2.7, 0.5, 0.2, { at: [0, 2.55, 0.03], color: 0x1c1018, mat: "gloss", bevel: 0.05 });
  p.picture(2.4, 0.4, { key: `portal-${text}`, at: [0, 2.55, 0.14], res: 256, boost: 1.4, draw: lettering([text], { bg: "#1c1018" }) });
  p.light({ at: [0, 2.9, 1.2], color: c, intensity: 5, distance: 5, halo: 2.4, haloAlpha: 0.2 });
});

/** Low gate pylons beside a southern exit. */
defineProp("stripGate", (p, { w = 4.4, c = 0xd8bc8a }) => {
  p.mirror((s) => {
    p.block(0.56, 0.9, 0.56, { at: [s * w / 2, 0, 0], color: c, mat: "satin", bevel: 0.07 });
    p.block(0.68, 0.1, 0.68, { at: [s * w / 2, 0.88, 0], color: PAL.gold, mat: "metal", bevel: 0.03 });
    p.sphere(0.2, { at: [s * w / 2, 1.16, 0], color: 0xffd49a, mat: "glow", boost: 1.5, seg: 14 });
    p.halo({ at: [s * w / 2, 1.16, 0], color: 0xffc070, size: 2, alpha: 0.3 });
  });
});

/** Arch over a northern exit, sign facing the street. */
defineProp("streetArch", (p, { text = "MANDALAY BAY", w = 4.6, c = 0xffc866, post = 0xd8bc8a }) => {
  p.mirror((s) => {
    p.block(0.6, 0.5, 0.6, { at: [s * w / 2, 0, 0], color: STONE, mat: "satin", bevel: 0.06 });
    p.block(0.36, 2.9, 0.36, { at: [s * w / 2, 0.4, 0], color: post, mat: "satin", bevel: 0.05 });
    p.block(0.56, 0.16, 0.56, { at: [s * w / 2, 3.26, 0], color: PAL.gold, mat: "metal", bevel: 0.04 });
    p.sphere(0.19, { at: [s * w / 2, 3.58, 0], color: c, mat: "glow", boost: 1.5, seg: 12 });
    p.box(0.05, 2, 0.04, { at: [s * w / 2, 1.8, 0.2], color: c, mat: "glow", boost: 1.5, bevel: 0 });
  });
  p.box(w, 0.72, 0.22, { at: [0, 2.85, 0], color: 0x1c1018, mat: "gloss", bevel: 0.05 });
  for (const y of [2.47, 3.23]) p.box(w, 0.05, 0.3, { at: [0, y, 0], color: PAL.gold, mat: "metal", bevel: 0.015 });
  p.picture(w - 0.5, 0.56, { key: `arch-${text}`, at: [0, 2.85, 0.12], res: 512, boost: 1.5, transparent: true, draw: lettering([text], { bg: null, fg: css(c) }) });
  p.light({ at: [0, 3.2, 1.2], color: c, intensity: 6, distance: 6, halo: 3, haloAlpha: 0.14 });
});

// ─── Luxor ─────────────────────────────────────────────────────────────────

const SANDSTONE = 0xd2aa68;
const LAPIS = 0x1f4f9a;

/** Column of invented glyphs, painted between two rules. */
function glyphs(ctx, x, y, w, h, n, ink, seed = 5) {
  ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = w * 0.07; ctx.lineCap = "round";
  const u = Math.min(w, h / n) * 0.32;
  for (let i = 0; i < n; i += 1) {
    ctx.save(); ctx.translate(x + w / 2, y + ((i + 0.5) * h) / n); ctx.beginPath();
    switch (Math.floor(hash2(i, 3, seed) * 7)) {
      case 0: ctx.ellipse(0, 0, u, u * 0.5, 0, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, u * 0.28, 0, 7); ctx.fill(); break;
      case 1: ctx.moveTo(-u, u * 0.3); for (let k = 0; k < 5; k += 1) ctx.lineTo(-u + (k + 0.5) * u * 0.4, k % 2 ? u * 0.3 : -u * 0.3); ctx.stroke(); break;
      case 2: ctx.arc(0, -u * 0.5, u * 0.42, 0, 7); ctx.moveTo(0, -u * 0.1); ctx.lineTo(0, u); ctx.moveTo(-u * 0.6, u * 0.2); ctx.lineTo(u * 0.6, u * 0.2); ctx.stroke(); break;
      case 3: ctx.moveTo(-u, u * 0.6); ctx.quadraticCurveTo(-u * 0.2, -u, u * 0.5, -u * 0.6); ctx.lineTo(u, -u * 0.4); ctx.lineTo(u * 0.4, -u * 0.2); ctx.quadraticCurveTo(u * 0.4, u * 0.6, -u, u * 0.6); ctx.fill(); break;
      case 4: ctx.moveTo(-u * 0.8, u * 0.7); ctx.lineTo(0, -u * 0.8); ctx.lineTo(u * 0.8, u * 0.7); ctx.closePath(); ctx.stroke(); break;
      case 5: ctx.arc(0, 0, u * 0.65, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, u * 0.16, 0, 7); ctx.fill(); break;
      default: ctx.moveTo(-u * 0.7, -u * 0.6); ctx.lineTo(-u * 0.7, u * 0.7); ctx.lineTo(u * 0.7, u * 0.7); ctx.lineTo(u * 0.7, -u * 0.6); ctx.moveTo(-u * 0.2, -u * 0.6); ctx.lineTo(-u * 0.2, u * 0.7); ctx.stroke();
    }
    ctx.restore();
  }
}

/** Black glass pyramid with lit ridges and a beam from the apex; half base `b`. */
defineProp("luxorPyramid", (p, { b = 8, h = 8.6 }) => {
  p.grounding = 0;
  p.cyl(0.001, b * Math.SQRT2, h, { at: [0, h / 2, 0], rot: [0, Math.PI / 4, 0], color: 0x2c2a3a, mat: "facade", style: "mirror", bay: 0.3, storey: 0.25, lit: 0.17, seg: 4 });
  for (let i = 0; i < 4; i += 1) { const a = Math.PI / 4 + i * HALF; p.tube([[Math.sin(a) * b * Math.SQRT2, 0.05, Math.cos(a) * b * Math.SQRT2], [0, h, 0]], 0.05, { color: 0xdfe8ff, mat: "glow", boost: 1.6, steps: 1, seg: 5 }); }
  p.sphere(0.24, { at: [0, h, 0], color: 0xffffff, mat: "glow", boost: 2.6, seg: 10 });
  p.picture(3.4, 26, { key: "luxor-beam", at: [0, h + 12.9, 0], res: 64, night: true, boost: 1.1, transparent: true, double: true, draw: (ctx, w, ph) => {
    for (let y = 0; y < ph; y += 1) { const a = (y / ph) ** 1.4; const half = w * (0.5 - 0.42 * (y / ph)); const g = ctx.createLinearGradient(w / 2 - half, 0, w / 2 + half, 0); g.addColorStop(0, "rgba(215,228,255,0)"); g.addColorStop(0.5, `rgba(235,242,255,${a * 0.85})`); g.addColorStop(1, "rgba(215,228,255,0)"); ctx.fillStyle = g; ctx.fillRect(0, y, w, 1); }
  } });
  p.halo({ at: [0, h, 0.4], color: 0xcfdcff, size: 7, alpha: 0.5 });
  p.block(b * 2 + 1, 0.4, b * 2 + 1, { at: [0, -0.1, 0], color: 0x9a7a4c, mat: "satin", bevel: 0.08 });
});

const striped = (p, n, fn) => { for (let i = 0; i < n; i += 1) fn(i, i % 2 ? LAPIS : PAL.goldLight); };
/** The sphinx: about 3.4 wide, 5.6 long and 4 high, chest at +Z. */
defineProp("luxorSphinx", (p) => {
  const c = { color: SANDSTONE, mat: "satin" };
  p.block(3.4, 0.3, 5.8, { color: 0x9a7a4c, mat: "satin", bevel: 0.06 });
  p.group({ at: [0, 0.28, 0] }, () => {
    p.capsule(0.86, 2.4, { at: [0, 0.98, -1.2], rot: [HALF, 0, 0], ...c, seg: 18 });
    p.mirror((s) => {
      p.sphere(0.78, { at: [s * 0.62, 0.82, -2.1], scale: [0.7, 1, 1.25], ...c, seg: 14 });
      p.box(0.62, 0.5, 2.7, { at: [s * 0.98, 0.26, 1.2], ...c, bevel: 0.2, seg: 3 });
      p.sphere(0.36, { at: [s * 0.98, 0.32, 2.5], scale: [1, 0.86, 0.9], ...c, seg: 12 });
      for (let i = 0; i < 3; i += 1) p.box(0.03, 0.22, 0.2, { at: [s * 0.98 + (i - 1) * 0.17, 0.3, 2.72], color: 0x8a6434, bevel: 0 });
      p.torus(0.33, 0.05, { at: [s * 0.98, 0.28, 1.75], scale: [1.05, 0.95, 1.6], color: PAL.gold, mat: "metal", seg: 20 });
    });
    p.lathe([[0.001, 0], [0.95, 0], [0.9, 0.9], [0.62, 1.6], [0.001, 1.7]], { at: [0, 0.1, 0.1], ...c, seg: 22 });
    // Broad collar, then head and the striped nemes cloth.
    striped(p, 5, (i, color) => p.torus(0.98 - i * 0.1, 0.055, { at: [0, 1.02 + i * 0.13, 0.12], rot: [HALF + 0.12, 0, 0], color, mat: "satin", seg: 28 }));
    p.sphere(0.6, { at: [0, 2.42, 0.42], scale: [0.88, 1.08, 0.9], color: 0xe2bc7c, mat: "satin", seg: 22 });
    p.box(0.13, 0.24, 0.16, { at: [0, 2.38, 0.96], color: 0xe2bc7c, bevel: 0.05 });
    p.mirror((s) => {
      p.sphere(0.1, { at: [s * 0.2, 2.5, 0.9], scale: [1.25, 0.62, 0.5], color: 0xfff6e0, mat: "gloss", seg: 10 });
      p.sphere(0.055, { at: [s * 0.2, 2.5, 0.945], scale: [1, 1, 0.5], color: 0x14121a, mat: "gloss", seg: 8 });
      p.box(0.3, 0.035, 0.05, { at: [s * 0.22, 2.62, 0.92], rot: [0, s * 0.3, s * -0.08], color: 0x1a2a5a, bevel: 0 });
      striped(p, 9, (i, color) => p.box(0.44 - i * 0.012, 0.145, 0.5 - i * 0.03, { at: [s * (0.62 + Math.sin(i * 0.38) * 0.12), 2.78 - i * 0.14, 0.24 + i * 0.015], rot: [0, s * 0.35, s * -0.1], color, mat: "satin", bevel: 0.03 }));
    });
    p.box(0.3, 0.04, 0.05, { at: [0, 2.16, 0.92], color: 0x9a5a3a, bevel: 0.015 });
    p.cyl(0.07, 0.1, 0.5, { at: [0, 1.76, 0.92], rot: [-0.12, 0, 0], color: PAL.gold, mat: "metal", seg: 10 });
    striped(p, 7, (i, color) => p.torus(0.62 - i * 0.075, 0.075, { at: [0, 2.72 + Math.sin(i * 0.24) * 0.42, 0.28 - i * 0.02], rot: [HALF - 0.18, 0, 0], scale: [1, 1, 1.05], color, mat: "satin", seg: 24 }));
    p.sphere(0.3, { at: [0, 3.02, 0.2], scale: [1.1, 0.5, 1], color: PAL.goldLight, mat: "satin", seg: 14 });
    p.tube([[0, 2.86, 0.88], [0, 3.02, 1.04], [0, 3.22, 0.98], [0, 3.3, 1.08]], 0.045, { color: PAL.gold, mat: "metal" });
  });
  p.mirror((s) => p.halo({ at: [s * 1.7, 0.6, 2.9], color: 0xffa84a, size: 3, alpha: 0.26 }));
  p.light({ at: [0, 3.6, 3.4], color: 0xffc27a, intensity: 8, distance: 7, halo: 0 });
});

/** Carved obelisk, `h` high, gold tip. */
defineProp("obelisk", (p, { h = 5.6, dark = false }) => {
  const c = dark ? 0x201a28 : 0xd8b67c; const w = h * 0.15; const body = h * 0.8;
  p.block(w * 2, 0.24, w * 2, { color: 0x9a7a4c, mat: "satin", bevel: 0.05 });
  p.block(w * 1.55, 0.3, w * 1.55, { at: [0, 0.24, 0], color: c, mat: "satin", bevel: 0.05 });
  p.cyl(w * 0.46, w * 0.7, body, { at: [0, 0.54 + body / 2, 0], rot: [0, Math.PI / 4, 0], color: c, mat: dark ? "lacquer" : "satin", seg: 4 });
  p.cyl(0.001, w * 0.48, h * 0.11, { at: [0, 0.54 + body + h * 0.055, 0], rot: [0, Math.PI / 4, 0], color: PAL.goldLight, mat: "metal", seg: 4 });
  const lean = Math.atan((w * 0.24 * Math.SQRT1_2) / body);
  for (const a of [0, HALF, -HALF]) p.group({ rot: [0, a, 0] }, () => p.picture(w * 0.5, body * 0.9, { key: `obelisk-glyphs-${dark}`, at: [0, 0.54 + body / 2, w * 0.41 + 0.012], rot: [-lean, 0, 0], res: 64, boost: dark ? 1.5 : 0.8, transparent: true, draw: (ctx, cw, ch) => glyphs(ctx, 0, 0, cw, ch, 13, dark ? "#ffcf7a" : "#6a3f16") }));
  p.halo({ at: [0, 0.54 + body + 0.4, 0.2], color: 0xffd98a, size: 2.6, alpha: 0.3 });
  p.mirror((s) => p.halo({ at: [s * w, 0.6, w], color: 0xffa84a, size: 1.8, alpha: 0.22 }));
});

/** Small recumbent ram-headed sphinx on a plinth, for avenues. */
defineProp("ramSphinx", (p) => {
  const c = { color: SANDSTONE, mat: "satin" };
  p.block(0.8, 0.5, 1.5, { color: 0xb08a54, mat: "satin", bevel: 0.05 });
  p.block(0.88, 0.07, 1.58, { at: [0, 0.48, 0], color: PAL.gold, mat: "metal", bevel: 0.02 });
  p.group({ at: [0, 0.55, 0] }, () => {
    p.capsule(0.25, 0.65, { at: [0, 0.27, -0.2], rot: [HALF, 0, 0], ...c, seg: 12 });
    p.mirror((s) => { p.box(0.16, 0.14, 0.75, { at: [s * 0.19, 0.08, 0.35], ...c, bevel: 0.05 }); p.torus(0.13, 0.045, { at: [s * 0.21, 0.72, 0.28], rot: [0, HALF, 0], arc: 4.9, color: 0x8a6434, mat: "satin", seg: 14 }); });
    p.cyl(0.16, 0.24, 0.42, { at: [0, 0.48, 0.18], ...c, seg: 14 });
    p.sphere(0.21, { at: [0, 0.74, 0.28], scale: [0.85, 0.9, 1.1], ...c, seg: 12 });
    p.box(0.17, 0.17, 0.26, { at: [0, 0.68, 0.48], ...c, bevel: 0.06 });
    p.torus(0.21, 0.035, { at: [0, 0.4, 0.18], rot: [HALF, 0, 0], color: LAPIS, mat: "satin", seg: 18 });
  });
});

/** Egyptian pylon gate to walk through, 3 wide opening strip, facing +Z. */
defineProp("pylonGate", (p, { text = "LUXOR" }) => {
  p.mirror((s) => {
    p.extrude([[-0.75, 0], [0.75, 0], [0.55, 3.3], [-0.55, 3.3]], 1.1, { at: [s * 1.85, 0, -0.55], color: SANDSTONE, mat: "satin", bevel: 0.06 });
    p.box(1.4, 0.2, 1.4, { at: [s * 1.85, 3.36, -0.55], color: PAL.gold, mat: "metal", bevel: 0.05 });
    p.picture(0.8, 2.5, { key: "pylon-figure", at: [s * 1.85, 1.6, 0.075], res: 128, boost: 0.85, transparent: true, draw: (ctx, w, h) => { glyphs(ctx, 0, 0, w * 0.45, h, 9, "#6a3416", 9); glyphs(ctx, w * 0.5, 0, w * 0.45, h, 9, "#1f4f7a", 12); } });
    p.cone(0.16, 0.34, { at: [s * 2.75, 1.05, 0.2], color: 0xff9a3a, mat: "glow", boost: 1.8, seg: 8 });
    p.lathe([[0.001, 0], [0.12, 0], [0.07, 0.5], [0.2, 0.86], [0.001, 0.8]], { at: [s * 2.75, 0, 0.2], color: PAL.gold, mat: "metal", seg: 14 });
    p.halo({ at: [s * 2.75, 1.15, 0.3], color: 0xff9a3a, size: 1.8, alpha: 0.35, flicker: 0.2 });
  });
  p.box(2.6, 0.7, 1.1, { at: [0, 2.75, -0.55], color: SANDSTONE, mat: "satin", bevel: 0.05 });
  p.picture(2.3, 0.5, { key: `pylon-${text}`, at: [0, 2.75, 0.02], res: 256, boost: 1.4, draw: lettering([text], { bg: "#1a1230" }) });
  p.box(2.2, 2.3, 0.1, { at: [0, 1.15, -0.9], color: 0xffc468, grad: 0xfff0c8, mat: "glow", boost: 0.9, bevel: 0 });
  p.light({ at: [0, 3, 1.2], color: 0xffb860, intensity: 6, distance: 5.5, halo: 2.4, haloAlpha: 0.18 });
});

/** Painted pharaoh with a hole for the face. */
defineProp("pharaohCutout", (p) => {
  p.box(1.5, 2, 0.06, { at: [0, 1.06, 0], color: PAL.gold, mat: "metal", bevel: 0.02 });
  p.picture(1.4, 1.9, { key: "pharaoh-cutout", at: [0, 1.06, 0.035], res: 256, boost: 0.95, draw: (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#f0a04a"); g.addColorStop(0.6, "#e0607a"); g.addColorStop(1, "#6a2a5a"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#2a1636"; ctx.beginPath(); ctx.moveTo(w * 0.05, h * 0.74); ctx.lineTo(w * 0.3, h * 0.42); ctx.lineTo(w * 0.55, h * 0.74); ctx.fill();
    const cx = w * 0.56; const cy = h * 0.32;
    for (let i = 0; i < 9; i += 1) { ctx.fillStyle = i % 2 ? "#1f4f9a" : "#ffd35a"; ctx.beginPath(); ctx.ellipse(cx, cy + i * h * 0.012, w * (0.32 - i * 0.014), h * (0.23 - i * 0.012), 0, 0, 7); ctx.fill(); }
    ctx.fillStyle = "#c98a4a"; ctx.fillRect(cx - w * 0.22, h * 0.53, w * 0.44, h * 0.3); ctx.fillStyle = "#fff4dc"; ctx.fillRect(cx - w * 0.2, h * 0.78, w * 0.4, h * 0.22);
    for (let i = 0; i < 4; i += 1) { ctx.strokeStyle = ["#ffd35a", "#1f8a8a", "#d23a3a", "#ffd35a"][i]; ctx.lineWidth = h * 0.02; ctx.beginPath(); ctx.arc(cx, h * 0.5, w * (0.17 + i * 0.045), 0.2, 2.94); ctx.stroke(); }
    ctx.fillStyle = "#160c1c"; ctx.beginPath(); ctx.ellipse(cx, cy + h * 0.03, w * 0.13, h * 0.1, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#fff0c8"; ctx.textAlign = "center"; ctx.font = `${h * 0.075}px ${FONT_SCRIPT}`; ctx.fillText("Tomb it may concern", w / 2, h * 0.965);
  } });
  p.mirror((s) => p.box(0.06, 1.1, 0.5, { at: [s * 0.55, 0.5, -0.24], rot: [0.4, 0, 0], color: PAL.walnut, bevel: 0 }));
});

/** Camera on a tripod, lens toward +Z. */
defineProp("tripodCamera", (p) => {
  p.radial(3, 0.2, () => p.cyl(0.018, 0.022, 1.12, { at: [0, 0.54, 0], rot: [-0.34, 0, 0], color: 0x2a2430, mat: "metal", seg: 8 }));
  p.box(0.34, 0.24, 0.18, { at: [0, 1.2, 0], color: 0x17141c, mat: "gloss", bevel: 0.04 });
  p.cyl(0.09, 0.08, 0.2, { at: [0, 1.2, 0.17], rot: [HALF, 0, 0], color: 0x2a2430, mat: "metal", seg: 14 });
  p.cyl(0.07, 0.07, 0.02, { at: [0, 1.2, 0.275], rot: [HALF, 0, 0], color: 0x8ab8ff, mat: "glow", boost: 0.9, seg: 12 });
  p.box(0.14, 0.09, 0.06, { at: [0, 1.38, 0.02], color: 0xfff4d8, mat: "glow", boost: 1.3, bevel: 0.01 });
});

/** Open souvenir stall, 4 wide: goods wall at the back, counter on +Z, room between for the vendor. */
defineProp("souvenirStand", (p, { text = "PYRAMID GIFTS", c = 0x2fb6b4, c2 = 0xf6ead0 }) => {
  p.block(4, 2.5, 0.2, { at: [0, 0, -1.05], color: 0x5a3a24, mat: "satin", bevel: 0.03 });
  for (let r = 0; r < 3; r += 1) {
    p.box(3.7, 0.05, 0.34, { at: [0, 0.72 + r * 0.56, -0.82], color: PAL.oak, mat: "satin", bevel: 0 });
    for (let i = 0; i < 11; i += 1) {
      const x = -1.7 + i * 0.34; const y = 0.75 + r * 0.56; const tone = [0xe2ac4a, 0xb3263e, 0x2f5ea8, 0x7a4ce0, 0x2f7d44, 0xf2ead8][(i + r * 2) % 6];
      if ((i + r) % 3 === 0) p.cone(0.13, 0.24, { at: [x, y + 0.12, -0.8], rot: [0, 0.78, 0], color: PAL.goldLight, mat: "metal", seg: 4 });
      else if ((i + r) % 3 === 1) { p.cyl(0.07, 0.06, 0.16, { at: [x, y + 0.08, -0.8], color: tone, mat: "gloss", seg: 10 }); p.torus(0.04, 0.014, { at: [x + 0.08, y + 0.09, -0.8], color: tone, seg: 8, tubeSeg: 4 }); }
      else { p.sphere(0.1, { at: [x, y + 0.13, -0.8], color: 0xbfe8ff, mat: "gloss", seg: 10 }); p.cyl(0.08, 0.09, 0.06, { at: [x, y + 0.03, -0.8], color: tone, seg: 10 }); }
    }
  }
  p.block(4, 0.86, 0.6, { at: [0, 0, 0.75], color: 0x6a4428, mat: "satin", bevel: 0.04 });
  p.box(4.1, 0.07, 0.74, { at: [0, 0.9, 0.75], color: 0x15101a, mat: "lacquer", bevel: 0.02 });
  for (let i = 0; i < 6; i += 1) p.box(0.52, 0.5, 0.03, { at: [-1.62 + i * 0.65, 0.46, 1.06], color: i % 2 ? c : c2, mat: "satin", bevel: 0.01 });
  for (let i = 0; i < 9; i += 1) p.group({ at: [-1.7 + i * 0.32, 0.94, 0.72 + (i % 2) * 0.12] }, () => { if (i % 3) p.block(0.18, 0.05 + (i % 4) * 0.03, 0.13, { color: [0xb3263e, 0x2f5ea8, 0xe2ac4a][i % 3], bevel: 0.01 }); else p.cone(0.1, 0.18, { at: [0, 0.09, 0], rot: [0, 0.78, 0], color: 0x15101c, mat: "lacquer", seg: 4 }); });
  p.block(0.36, 0.26, 0.3, { at: [1.6, 0.93, 0.72], color: 0x2a2430, mat: "gloss", bevel: 0.04 });
  p.mirror((s) => { p.post(0.05, 2.7, { at: [s * 1.95, 0, 1.05], color: PAL.gold, mat: "metal", seg: 10 }); for (let i = 0; i < 4; i += 1) p.box(0.36, 0.3, 0.02, { at: [s * 1.96, 1.2 + i * 0.32, 0.4 - i * 0.02], rot: [0, HALF, 0], color: [0xb3263e, 0x2fb6b4, 0xe2ac4a, 0xf2ead8][i], mat: "fabric", bevel: 0 }); });
  // Striped awning slopes to the street; scallops along its lip.
  for (let i = 0; i < 9; i += 1) {
    const x = -1.92 + i * 0.48; const color = i % 2 ? c2 : c;
    p.box(0.48, 0.05, 2.35, { at: [x, 2.72, 0.12], rot: [0.17, 0, 0], color, mat: "fabric", bevel: 0 });
    p.cyl(0.24, 0.24, 0.03, { at: [x, 2.46, 1.29], rot: [HALF, 0, 0], color, mat: "fabric", seg: 14 });
  }
  p.box(2.9, 0.5, 0.1, { at: [0, 3.05, 0.35], color: 0x1a1230, mat: "gloss", bevel: 0.04 });
  p.picture(2.7, 0.4, { key: `stand-${text}`, at: [0, 3.05, 0.41], res: 320, boost: 1.4, draw: lettering([text], { bg: "#1a1230" }) });
  p.halo({ at: [0, 2.1, 0.9], color: 0xffc27a, size: 4, alpha: 0.18 });
  p.light({ at: [0, 2.95, 1.7], color: 0xffcf8a, intensity: 5, distance: 5.5, halo: 0 });
});

/** Glowing glass pyramid that sits in a pool, on a lit plinth. */
defineProp("poolPyramid", (p, { s = 1 }) => {
  p.grounding = 0;
  p.block(2.3 * s, 0.5, 2.3 * s, { at: [0, -0.4, 0], color: 0x9a7a4c, mat: "satin", bevel: 0.05 });
  p.box(2.36 * s, 0.05, 2.36 * s, { at: [0, 0.1, 0], color: 0xffc878, mat: "glow", boost: 1.4, bevel: 0 });
  p.cyl(0.001, 1.38 * s, 1.7 * s, { at: [0, 0.12 + 0.85 * s, 0], rot: [0, Math.PI / 4, 0], color: 0xffd79a, mat: "glass", seg: 4 });
  p.cyl(0.001, 0.66 * s, 0.9 * s, { at: [0, 0.12 + 0.45 * s, 0], rot: [0, Math.PI / 4, 0], color: 0xffa83a, grad: 0xfff0c0, mat: "glow", boost: 1.25, seg: 4 });
  for (let i = 0; i < 4; i += 1) { const a = Math.PI / 4 + i * HALF; p.tube([[Math.sin(a) * 1.38 * s, 0.14, Math.cos(a) * 1.38 * s], [0, 0.12 + 1.7 * s, 0]], 0.03, { color: PAL.gold, mat: "metal", steps: 1 }); }
  p.radial(4, 1.55 * s, () => { for (const x of [-0.6, 0, 0.6]) p.tube([[x * s, -0.1, 0.35], [x * s, 0.5, 0.2], [x * s, 0.6, 0], [x * s, 0.16, -0.24]], 0.02, { color: 0xbff4ff, mat: "glow", boost: 0.9, seg: 5, steps: 10 }); });
  p.light({ at: [0, 3, 0.4], color: 0xffb860, intensity: 5, distance: 5.5, halo: 3.6, haloAlpha: 0.16 });
});

/** Café parasol over a small round table with two chairs. */
defineProp("stripParasol", (p, { c = 0x2fb6b4, c2 = 0xf6ead0 }) => {
  p.lathe([[0.001, 0], [0.26, 0], [0.26, 0.04], [0.04, 0.1], [0.035, 2.3], [0.001, 2.34]], { color: PAL.goldDeep, mat: "metal", seg: 12 });
  p.cyl(0.46, 0.46, 0.05, { at: [0, 0.72, 0], color: 0xf2e6cc, mat: "gloss", seg: 24 });
  p.mirror((s) => { p.group({ at: [s * 0.82, 0, 0.05], rot: [0, -s * HALF, 0] }, () => { p.box(0.44, 0.06, 0.42, { at: [0, 0.42, 0], color: c, mat: "satin", bevel: 0.02 }); p.box(0.44, 0.4, 0.05, { at: [0, 0.7, -0.2], rot: [-0.1, 0, 0], color: c, mat: "satin", bevel: 0.02 }); for (const x of [-0.18, 0.18]) for (const z of [-0.17, 0.17]) p.post(0.016, 0.4, { at: [x, 0, z], color: PAL.goldDeep, mat: "metal", seg: 6 }); }); p.cyl(0.045, 0.035, 0.13, { at: [s * 0.2, 0.81, 0.08], color: s > 0 ? 0xffa04a : 0xf25c8a, mat: "gloss", seg: 8 }); });
  p.cone(1.16, 0.44, { at: [0, 2.22, 0], color: c, mat: "fabric", seg: 8 });
  p.radial(8, 0.62, (i) => { if (i % 2) p.box(0.5, 0.012, 1, { at: [0, 2.25, -0.06], rot: [0.37, 0, 0], color: c2, mat: "fabric", bevel: 0 }); }, { start: Math.PI / 8 });
  p.sphere(0.06, { at: [0, 2.48, 0], color: PAL.gold, mat: "metal", seg: 8 });
});

// ─── Excalibur ─────────────────────────────────────────────────────────────

const CASTLE = 0xe4dccb;
const ROOFS = [0xb3263e, 0x2f5ea8, 0xd98a2a, 0x2f5ea8];

/** Round tower with a machicolated top, cone roof, lit slits and a pennant. */
function turret(p, { at = [0, 0, 0], r = 0.8, h = 5, roof = 0xb3263e, flag = true, seg = 18 }) {
  p.group({ at }, () => {
    p.cyl(r * 0.96, r * 1.06, h, { at: [0, h / 2, 0], color: 0xcfc4ae, grad: CASTLE, mat: "satin", seg });
    p.cyl(r * 1.2, r * 0.98, r * 0.4, { at: [0, h, 0], color: CASTLE, mat: "satin", seg });
    p.cyl(r * 1.2, r * 1.2, r * 0.34, { at: [0, h + r * 0.36, 0], color: 0xd6ccb8, mat: "satin", seg });
    p.radial(10, r * 1.16, () => p.box(r * 0.34, r * 0.3, r * 0.14, { at: [0, h + r * 0.66, 0], color: CASTLE, mat: "satin", bevel: 0 }));
    const rh = r * 2.5; const y = h + r * 0.5;
    p.cone(r * 1.08, rh, { at: [0, y + rh / 2, 0], color: roof, grad: roof, mat: "satin", seg });
    p.torus(r * 1.08, r * 0.05, { at: [0, y + 0.03, 0], rot: [HALF, 0, 0], color: PAL.gold, mat: "metal", seg: 20, tubeSeg: 5 });
    p.sphere(r * 0.12, { at: [0, y + rh, 0], color: PAL.goldLight, mat: "metal", seg: 8 });
    if (flag) { p.post(0.025, r * 0.9, { at: [0, y + rh, 0], color: PAL.gold, mat: "metal", seg: 6 }); p.extrude([[0, 0], [r * 0.9, r * 0.17], [0, r * 0.36]], 0.02, { at: [0.02, y + rh + r * 0.5, 0], color: roof === 0xb3263e ? 0xffd35a : 0xd2452f, mat: "fabric" }); }
    for (let k = 0; k < Math.floor(h / 1.25); k += 1) for (const a of k % 2 ? [0.55, -0.55] : [0]) p.group({ rot: [0, a, 0] }, () => { p.box(r * 0.26, 0.42, 0.05, { at: [0, 1.1 + k * 1.2, r * 1.03], color: 0xffd080, mat: "window", boost: 1.3, bevel: 0 }); p.box(r * 0.42, 0.06, 0.08, { at: [0, 0.86 + k * 1.2, r * 1.04], color: 0xb8ab94, bevel: 0 }); });
  });
}
/** Crenellated curtain wall along X. */
function rampart(p, w, h, d, at = [0, 0, 0], c = CASTLE) {
  p.group({ at }, () => {
    p.block(w, h, d, { color: 0xcfc4ae, grad: c, mat: "satin", bevel: 0.03 });
    p.box(w + 0.06, 0.12, d + 0.16, { at: [0, h - 0.1, 0], color: c, mat: "satin", bevel: 0 });
    const n = Math.max(2, Math.round(w / 0.62));
    for (let i = 0; i < n; i += 1) p.block(0.36, 0.34, 0.24, { at: [-w / 2 + ((i + 0.5) / n) * w, h, d / 2 - 0.1], color: c, mat: "satin", bevel: 0.03 });
  });
}

/** The white castle with its thicket of coloured turrets. About 24 wide, 10 high. */
defineProp("excaliburCastle", (p) => {
  p.grounding = 0.2;
  rampart(p, 24, 2.7, 1.6, [0, 0, 0]);
  rampart(p, 15, 4.3, 3, [0, 0, -2.6]);
  rampart(p, 7, 5.6, 3, [0, 0, -4]);
  const row = [
    [-11.8, 0.1, 0.95, 3.9], [-7.8, 0.4, 0.8, 3.3], [-3.2, 0.5, 0.95, 4], [3.2, 0.5, 0.95, 4], [7.8, 0.4, 0.8, 3.3], [11.8, 0.1, 0.95, 3.9],
    [-6.6, -1.9, 0.85, 5.3], [6.6, -1.9, 0.85, 5.3], [-2.3, -2.2, 0.62, 6], [2.3, -2.2, 0.62, 6], [0, -3.6, 1.25, 6.6], [-4.4, -4.4, 0.7, 6.2], [4.4, -4.4, 0.7, 6.2],
  ];
  row.forEach(([x, z, r, h], i) => turret(p, { at: [x, 0, z], r, h, roof: ROOFS[i % 4] }));
  // Gate with portcullis between the two middle towers.
  p.box(3.6, 2.5, 0.2, { at: [0, 1.25, 0.86], color: 0x3a2418, mat: "satin", bevel: 0 });
  p.cyl(1.1, 1.1, 0.24, { at: [0, 1.7, 0.86], rot: [HALF, 0, 0], color: 0xffb85a, mat: "glow", boost: 0.9, seg: 24 });
  p.box(2.2, 1.7, 0.24, { at: [0, 0.85, 0.86], color: 0xff9a3a, grad: 0xffb85a, mat: "glow", boost: 0.9, bevel: 0 });
  for (let i = 0; i < 6; i += 1) p.box(0.07, 2.6, 0.06, { at: [-0.95 + i * 0.38, 1.4, 1.02], color: 0x2a2024, mat: "metal", bevel: 0 });
  for (let i = 0; i < 4; i += 1) p.box(2.2, 0.07, 0.06, { at: [0, 0.6 + i * 0.55, 1.03], color: 0x2a2024, mat: "metal", bevel: 0 });
  p.box(5, 0.86, 0.12, { at: [0, 3.18, 0.92], color: 0x5a1226, mat: "gloss", bevel: 0.03 });
  p.picture(4.8, 0.76, { key: "excalibur-name", at: [0, 3.18, 1], res: 640, boost: 1.6, transparent: true, draw: lettering(["EXCALIBUR"], { bg: null, fg: "#ffe3a0" }) });
  // Tall windows and heraldic drops along the curtain.
  for (const x of [-10, -5.6, 5.6, 10]) {
    p.box(0.5, 1, 0.06, { at: [x - 0.7, 1.35, 0.82], color: 0xffca7a, mat: "window", boost: 1.1, bevel: 0 }); p.box(0.5, 1, 0.06, { at: [x + 0.7, 1.35, 0.82], color: 0xffca7a, mat: "window", boost: 1.1, bevel: 0 });
    const tone = x < 0 === Math.abs(x) > 8 ? 0xb3263e : 0x2f5ea8;
    p.extrude([[-0.36, 0], [0.36, 0], [0.36, -1.5], [0, -1.85], [-0.36, -1.5]], 0.03, { at: [x, 2.45, 0.86], color: tone, mat: "fabric" });
    p.extrude([[-0.12, 0], [0, 0.18], [0.12, 0], [0, -0.3]], 0.03, { at: [x, 1.7, 0.89], color: PAL.goldLight, mat: "satin" });
  }
  for (const x of [-9, -4, 4, 9]) p.halo({ at: [x, 1, 1.8], color: 0xffa85a, size: 4.6, alpha: 0.24 });
  p.light({ at: [0, 3.2, 4.4], color: 0xffcf9a, intensity: 8, distance: 8, halo: 0 });
});

/** Twin-towered gatehouse to walk through, with a chained drawbridge laid over `len` tiles of moat. */
defineProp("castleGate", (p, { text = "EXCALIBUR", len = 3 }) => {
  p.mirror((s) => {
    turret(p, { at: [s * 1.95, 0, -0.7], r: 0.66, h: 3, roof: s > 0 ? 0xb3263e : 0x2f5ea8 });
    p.tube([[s * 1.32, 2.5, 0], [s * 1.32, 1.1, len * 0.45], [s * 1.32, 0.16, len - 0.25]], 0.035, { color: 0x3a343c, mat: "metal", steps: 10 });
    p.box(0.12, 0.12, len, { at: [s * 1.42, 0.09, len / 2], color: 0x3a2418, mat: "satin", bevel: 0.02 });
  });
  rampart(p, 2.8, 2.9, 0.9, [0, 0, -0.7]);
  p.box(2.2, 2.2, 0.06, { at: [0, 1.1, -0.22], color: 0xff9a3a, grad: 0xffd08a, mat: "glow", boost: 0.95, bevel: 0 });
  for (let i = 0; i < 5; i += 1) p.box(0.07, 0.9, 0.06, { at: [-0.88 + i * 0.44, 1.85, -0.16], color: 0x2a2024, mat: "metal", bevel: 0 });
  p.picture(2.5, 0.46, { key: `gate-${text}`, at: [0, 2.52, -0.22], res: 256, boost: 1.4, draw: lettering([text], { bg: "#5a1226" }) });
  for (let i = 0; i < len * 4; i += 1) p.box(2.8, 0.07, 0.225, { at: [0, 0.05, 0.125 + i * 0.25], color: i % 2 ? 0x7a4e2c : 0x8a5a34, mat: "satin", bevel: 0.012 });
  p.light({ at: [0, 3, 1.4], color: 0xffb060, intensity: 6, distance: 5.5, halo: 2.6, haloAlpha: 0.2 });
});


/** Horse in a caparison, facing +Z; `rider` adds a knight with lance and shield. `gilt` casts it all in gold. */
function charger(p, { coat = 0x5a3420, c = 0xb3263e, c2 = 0xffd35a, rider = false, gilt = false }) {
  const m = (color, mat = "satin") => (gilt ? { color: PAL.gold, mat: "metal" } : { color, mat });
  const skin = m(coat);
  p.capsule(0.36, 0.95, { at: [0, 1.16, 0], rot: [HALF, 0, 0], ...skin, seg: 16 });
  for (const [x, z, a] of [[-0.2, -0.52, 0.1], [0.2, -0.52, -0.2], [-0.2, 0.52, 0.25], [0.2, 0.52, -0.1]]) p.group({ at: [x, 1, z], rot: [a, 0, 0] }, () => { p.cyl(0.13, 0.075, 0.85, { at: [0, -0.4, 0], ...skin, seg: 10 }); p.cyl(0.085, 0.11, 0.14, { at: [0, -0.88, 0], ...m(0x1c1518), seg: 10 }); });
  p.tube([[0, 1.3, 0.5], [0, 1.66, 0.78], [0, 2, 0.94]], 0.2, { ...skin, seg: 12 });
  p.sphere(0.2, { at: [0, 2.05, 1], scale: [0.85, 0.95, 1.1], ...skin, seg: 12 });
  p.capsule(0.125, 0.3, { at: [0, 1.92, 1.24], rot: [2.1, 0, 0], ...skin, seg: 12 });
  p.mirror((s) => { p.cone(0.055, 0.18, { at: [s * 0.1, 2.28, 0.94], ...skin, seg: 8 }); p.sphere(0.03, { at: [s * 0.155, 2.08, 1.1], ...m(0x14100f, "gloss"), seg: 6 }); });
  for (let i = 0; i < 6; i += 1) p.sphere(0.1, { at: [0, 1.5 + i * 0.13, 0.42 + i * 0.09], scale: [0.45, 1, 0.8], ...m(0x1c1518), seg: 8 });
  p.tube([[0, 1.36, -0.78], [0, 1.3, -1], [0, 0.8, -1.06]], 0.09, { ...m(0x1c1518), seg: 8 });
  // Cloth: a flared skirt with a scalloped, trimmed hem.
  p.box(0.86, 0.3, 1.6, { at: [0, 1.4, -0.02], ...m(c, "fabric"), bevel: 0.14, seg: 3 });
  p.mirror((s) => {
    p.box(0.05, 0.72, 1.62, { at: [s * 0.455, 0.98, -0.02], rot: [0, 0, s * 0.09], ...m(c, "fabric"), bevel: 0.02 });
    for (let i = 0; i < 6; i += 1) p.cyl(0.135, 0.135, 0.05, { at: [s * 0.492, 0.62, -0.69 + i * 0.27], rot: [0, 0, HALF + s * 0.09], ...m(i % 2 ? c2 : c, "fabric"), seg: 12 });
    p.box(0.055, 0.07, 1.62, { at: [s * 0.487, 0.68, -0.02], rot: [0, 0, s * 0.09], ...m(c2), bevel: 0 });
    for (const z of [-0.4, 0.35]) p.extrude([[-0.16, 0], [0, 0.2], [0.16, 0], [0, -0.2]], 0.02, { at: [s * 0.49, 1.05, z], rot: [0, HALF, 0], ...m(c2) });
  });
  p.box(0.3, 0.26, 0.3, { at: [0, 2.05, 1.14], rot: [0.4, 0, 0], ...m(c2, "metal"), bevel: 0.07 });
  if (!rider) return;
  const steel = m(0xc4ccd8, "metal");
  p.group({ at: [0, 1.5, -0.12] }, () => {
    p.box(0.44, 0.16, 0.6, { at: [0, 0.03, 0], ...m(0x4a2414, "gloss"), bevel: 0.06 });
    p.capsule(0.22, 0.3, { at: [0, 0.48, 0], ...steel, seg: 14 });
    p.extrude([[-0.2, 0.2], [0.2, 0.2], [0.24, -0.3], [-0.24, -0.3]], 0.02, { at: [0, 0.48, 0.23], ...m(c, "fabric") });
    p.sphere(0.22, { at: [0, 1, 0.02], scale: [0.95, 1.1, 1], ...steel, seg: 16 });
    p.box(0.3, 0.05, 0.06, { at: [0, 1.02, 0.21], color: 0x14100f, bevel: 0 });
    p.tube([[0, 1.22, -0.02], [0, 1.44, -0.12], [0, 1.4, -0.34], [0, 1.2, -0.44]], 0.07, { ...m(c, "fabric") });
    p.mirror((s) => { p.sphere(0.13, { at: [s * 0.28, 0.72, 0], ...steel, seg: 10 }); p.capsule(0.075, 0.3, { at: [s * 0.32, 0.48, 0.14], rot: [-0.9, 0, 0], ...steel, seg: 8 }); p.capsule(0.09, 0.5, { at: [s * 0.42, -0.1, 0.1], rot: [-0.25, 0, s * 0.12], ...steel, seg: 8 }); });
    p.cyl(0.035, 0.06, 2.9, { at: [0.36, 0.5, 0.95], rot: [HALF - 0.12, 0, 0], ...m(c2), seg: 10 });
    for (let i = 0; i < 5; i += 1) p.cyl(0.062 - i * 0.004, 0.066 - i * 0.004, 0.16, { at: [0.36, 0.42 + i * 0.045, 0.1 + i * 0.42], rot: [HALF - 0.12, 0, 0], ...m(c), seg: 10 });
    p.cone(0.15, 0.18, { at: [0.36, 0.47, 0.42], rot: [HALF - 0.12, 0, 0], ...steel, seg: 12 });
    p.extrude([[-0.24, 0.3], [0.24, 0.3], [0.24, -0.02], [0, -0.36], [-0.24, -0.02]], 0.05, { at: [-0.44, 0.5, 0.2], rot: [0, -0.5, 0], ...m(c2), bevel: 0.015 });
  });
}
defineProp("jouster", (p, v) => {
  const { statue = false } = v;
  if (statue) { p.block(1.5, 0.9, 2.6, { color: 0xb8ab94, mat: "satin", bevel: 0.08 }); p.block(1.64, 0.1, 2.74, { at: [0, 0.88, 0], color: PAL.gold, mat: "metal", bevel: 0.03 }); p.halo({ at: [0, 1.4, 1.6], color: 0xffc27a, size: 3.4, alpha: 0.26 }); }
  p.group({ at: [0, statue ? 0.98 : 0.02, 0] }, () => charger(p, { rider: true, gilt: statue, ...v }));
}, { solid: [1.2, 2.6] });

/** Green moat dragon: neck, crested head, two humps and a tail tip. */
defineProp("moatDragon", (p) => {
  p.grounding = 0;
  const c = { color: 0x3f8a4a, mat: "gloss" };
  p.move({}, (m) => {
    m.tube([[0, -0.6, -0.2], [0, 0.5, -0.3], [0, 1.2, 0], [0, 1.75, 0.1], [0, 1.95, 0.42]], 0.25, { ...c, seg: 12, steps: 24 });
    m.sphere(0.36, { at: [0, 2, 0.55], scale: [1, 0.86, 1.1], ...c, seg: 14 });
    m.box(0.46, 0.26, 0.6, { at: [0, 1.9, 1], ...c, bevel: 0.12, seg: 3 }); m.box(0.4, 0.1, 0.5, { at: [0, 1.7, 0.96], rot: [0.16, 0, 0], color: 0xc8283a, bevel: 0.04 });
    m.mirror((s) => { m.sphere(0.12, { at: [s * 0.2, 2.24, 0.74], color: 0xffe27a, mat: "glow", boost: 1.3, seg: 10 }); m.sphere(0.055, { at: [s * 0.215, 2.25, 0.84], color: 0x14100f, seg: 6 }); m.cone(0.07, 0.36, { at: [s * 0.19, 2.42, 0.42], rot: [-0.6, 0, s * -0.3], color: PAL.goldLight, mat: "metal", seg: 8 }); m.sphere(0.04, { at: [s * 0.12, 1.98, 1.3], color: 0x1c3a20, seg: 6 }); for (const z of [1.1, 1.22]) m.cone(0.03, 0.1, { at: [s * 0.17, 1.76, z], rot: [Math.PI, 0, 0], color: 0xfff6e0, seg: 5 }); });
    for (let i = 0; i < 6; i += 1) m.cone(0.09, 0.26, { at: [0, 0.4 + i * 0.3, -0.52 + Math.abs(i - 1.5) * 0.09], rot: [-1.1, 0, 0], color: 0xe2ac4a, seg: 5 });
    for (let i = 0; i < 5; i += 1) m.box(0.3, 0.05, 0.05, { at: [0, 0.35 + i * 0.26, 0.02 + i * 0.05], color: 0xe8d890, bevel: 0.02 });
  }, (o, t) => { o.rotation.y = Math.sin(t * 0.6) * 0.45; o.position.y = Math.sin(t * 0.9) * 0.1; });
  for (const [x, r] of [[-1.3, 0.62], [-2.7, 0.46]]) { p.torus(r, 0.24, { at: [x, -0.18, -0.2], arc: Math.PI, ...c, seg: 18 }); for (let i = 0; i < 3; i += 1) p.cone(0.09, 0.24, { at: [x + (i - 1) * r * 0.55, r + 0.12 - Math.abs(i - 1) * r * 0.2, -0.2], color: 0xe2ac4a, seg: 5 }); }
  p.cone(0.16, 0.6, { at: [-3.7, 0.16, -0.2], rot: [0, 0, 0.7], ...c, seg: 8 });
});

/** Hexagonal striped pavilion that sells tickets, window on +Z. */
defineProp("ticketBooth", (p, { text = "TOURNAMENT", c = 0xb3263e, c2 = 0xf6ead0 }) => {
  const R = 1.05;
  p.radial(8, 0, (i) => { if (i === 0) return; p.box(0.86, 2, 0.06, { at: [0, 1, R - 0.08], color: i % 2 ? c2 : c, mat: "fabric", bevel: 0 }); });
  p.box(0.86, 0.9, 0.08, { at: [0, 0.45, R - 0.08], color: PAL.walnut, mat: "gloss", bevel: 0.02 });
  p.box(1.1, 0.07, 0.4, { at: [0, 0.94, R], color: PAL.gold, mat: "metal", bevel: 0.02 });
  p.box(0.8, 1.02, 0.03, { at: [0, 1.48, R - 0.3], color: 0xffc87a, mat: "glow", boost: 0.95, bevel: 0 });
  p.picture(0.7, 0.3, { key: "joust-odds", at: [0, 1.7, R - 0.27], res: 128, boost: 1.1, draw: lettering(["NEXT JOUST", "7:30"], { bg: "#5a1226", font: FONT_UI }) });
  p.radial(8, 0, (i) => p.extrude([[-0.52, -0.62], [0.52, -0.62], [0, 0.72]], 0.04, { at: [0, 2.48, 0.62], rot: [-0.72, 0, 0], color: i % 2 ? c : c2, mat: "fabric" }));
  p.radial(16, R + 0.12, (i) => p.cyl(0.14, 0.14, 0.03, { at: [0, 2, 0], rot: [HALF, 0, 0], color: i % 2 ? c : c2, mat: "fabric", seg: 10 }));
  p.sphere(0.1, { at: [0, 3.02, 0], color: PAL.goldLight, mat: "metal", seg: 10 });
  p.post(0.02, 0.6, { at: [0, 3.05, 0], color: PAL.gold, mat: "metal", seg: 6 });
  p.extrude([[0, 0], [0.55, 0.12], [0, 0.26]], 0.02, { at: [0.02, 3.38, 0], color: PAL.goldLight, mat: "fabric" });
  p.box(2.1, 0.4, 0.08, { at: [0, 2.24, R + 0.22], color: 0x2a1410, mat: "gloss", bevel: 0.03 });
  p.picture(2, 0.34, { key: `booth-${text}`, at: [0, 2.24, R + 0.265], res: 256, boost: 1.4, draw: lettering([text], { bg: "#2a1410" }) });
  p.light({ at: [0, 2.9, 2], color: 0xffc27a, intensity: 5, distance: 5, halo: 2.6, haloAlpha: 0.16 });
});

/** Heraldic banner on a pole. `v` picks the device. */
defineProp("heraldBanner", (p, { c = 0xb3263e, c2 = 0xffd35a, h = 3.2, device = 0 }) => {
  p.lathe([[0.001, 0], [0.24, 0], [0.24, 0.1], [0.06, 0.18], [0.04, 0.3], [0.035, h], [0.001, h]], { color: PAL.walnut, mat: "gloss", seg: 10 });
  p.cone(0.07, 0.24, { at: [0, h + 0.1, 0], color: PAL.goldLight, mat: "metal", seg: 8 });
  p.cyl(0.025, 0.025, 1, { at: [0, h - 0.2, 0.06], rot: [0, 0, HALF], color: PAL.gold, mat: "metal", seg: 8 });
  p.move({ at: [0, h - 0.2, 0.07] }, (m) => {
    m.extrude([[-0.44, 0], [0.44, 0], [0.44, -1.35], [0.22, -1.6], [0, -1.35], [-0.22, -1.6], [-0.44, -1.35]], 0.03, { color: c, mat: "fabric" });
    m.box(0.88, 0.08, 0.04, { at: [0, -0.06, 0], color: c2, mat: "satin", bevel: 0 });
    const gold = { color: c2, mat: "satin" };
    m.group({ at: [0, -0.7, 0.025] }, () => {
      if (device === 0) { m.extrude([[-0.25, 0.28], [0.25, 0.28], [0.25, 0], [0, -0.34], [-0.25, 0]], 0.03, gold); m.box(0.07, 0.42, 0.04, { at: [0, 0.03, 0.01], color: c, bevel: 0 }); m.box(0.3, 0.07, 0.04, { at: [0, 0.1, 0.01], color: c, bevel: 0 }); }
      if (device === 1) { m.box(0.07, 0.66, 0.03, { at: [0, -0.06, 0], ...gold }); m.box(0.34, 0.07, 0.04, { at: [0, 0.14, 0], ...gold }); m.sphere(0.06, { at: [0, 0.32, 0], ...gold, seg: 8 }); m.torus(0.26, 0.03, { at: [0, -0.02, 0], ...gold, seg: 20, tubeSeg: 5 }); }
      if (device === 2) { m.extrude([[-0.28, -0.14], [0.28, -0.14], [0.32, 0.22], [0.13, 0.04], [0, 0.28], [-0.13, 0.04], [-0.32, 0.22]], 0.03, gold); m.box(0.56, 0.06, 0.04, { at: [0, -0.22, 0], ...gold }); }
    });
  }, (o, t, i) => { o.rotation.x = Math.sin(t * 1.4 + i * 1.7) * 0.07 + 0.03; });
});

/** Oak barrel cluster; `n` 1 to 4. */
defineProp("oakBarrels", (p, { n = 3, tap = false }) => {
  const one = (at, rot = null) => p.group({ at, rot }, () => {
    p.lathe([[0.001, 0], [0.27, 0], [0.34, 0.2], [0.36, 0.42], [0.34, 0.64], [0.27, 0.84], [0.001, 0.84]], { color: 0x8a5a30, mat: "satin", seg: 16 });
    for (const [y, r] of [[0.1, 0.31], [0.28, 0.355], [0.56, 0.355], [0.74, 0.31]]) p.cyl(r + 0.004, r + 0.004, 0.05, { at: [0, y, 0], color: 0x3a343c, mat: "metal", seg: 16 });
    p.cyl(0.25, 0.25, 0.02, { at: [0, 0.845, 0], color: 0xa87440, mat: "satin", seg: 16 });
  });
  const spots = [[-0.38, 0, 0], [0.38, 0, 0.04], [0, 0, 0.64]];
  spots.slice(0, Math.min(n, 3)).forEach((at) => one(at));
  if (n > 3) one([0, 0.86, 0.12]);
  if (tap) p.group({ at: [0, 0.62, 1.02] }, () => p.cyl(0.03, 0.03, 0.16, { rot: [HALF, 0, 0], color: PAL.gold, mat: "metal", seg: 8 }));
});

/** Hay bales, stacked. */
defineProp("hayBales", (p) => {
  const bale = (at, ry) => p.group({ at, rot: [0, ry, 0] }, () => { p.block(0.95, 0.44, 0.5, { color: 0xc99a3e, grad: 0xe8c468, mat: "fabric", bevel: 0.06 }); for (const x of [-0.24, 0.24]) p.box(0.04, 0.46, 0.52, { at: [x, 0.22, 0], color: 0x8a5a2a, bevel: 0 }); for (let i = 0; i < 7; i += 1) p.box(0.01, 0.01, 0.26, { at: [(p.rand() - 0.5) * 0.9, 0.44, (p.rand() - 0.5) * 0.4], rot: [0.4, p.rand() * 3, 0], color: 0xf0d080, bevel: 0 }); });
  bale([-0.5, 0, 0], 0.06); bale([0.5, 0, 0.04], -0.05); bale([0.02, 0.44, 0], 0.12);
});

/** Village stocks: head and wrists between two boards. */
defineProp("pillory", (p) => {
  p.block(1.7, 0.16, 1, { color: 0x6a4428, mat: "satin", bevel: 0.03 });
  p.mirror((s) => p.block(0.14, 1.7, 0.14, { at: [s * 0.72, 0.12, 0], color: 0x5a3820, mat: "satin", bevel: 0.03 }));
  p.box(1.5, 0.28, 0.12, { at: [0, 1.12, 0], color: 0x8a5a34, mat: "satin", bevel: 0.03 });
  p.box(1.5, 0.28, 0.12, { at: [0, 1.42, 0], color: 0x9a683c, mat: "satin", bevel: 0.03 });
  for (const [x, r] of [[-0.42, 0.075], [0, 0.14], [0.42, 0.075]]) { p.cyl(r, r, 0.13, { at: [x, 1.27, 0], rot: [HALF, 0, 0], color: 0x1a100c, seg: 16 }); p.torus(r, 0.02, { at: [x, 1.27, 0.065], color: 0x3a343c, mat: "metal", seg: 16, tubeSeg: 5 }); }
  p.picture(1, 0.24, { key: "pillory", at: [0, 1.74, 0.02], res: 192, lit: true, draw: lettering(["LATE CHECKOUT"], { bg: "#e8d6a8", fg: "#5a1226" }) });
  p.box(1.08, 0.3, 0.04, { at: [0, 1.74, -0.005], color: 0x5a3820, bevel: 0.01 });
});

// ─── Luxor atrium ──────────────────────────────────────────────────────────

/**
 * Leaning tiers of lit guest rooms: `w` long, `floors` storeys, tipped into the
 * room like the inside of the pyramid. `gap` leaves a way through at the foot.
 */
defineProp("pyramidTiers", (p, { w = 24, floors = 5, lean = 0.3, gap = 0, taper = true, seed = 1 }) => {
  p.grounding = 0;
  const F = 1.35; const h = floors * F; const slope = Math.tan(lean); const len = h / Math.cos(lean);
  const span = (y) => (taper ? w - 2 * slope * y : w);
  p.picture(w, len, { key: `tiers-${w}-${floors}-${gap}-${seed}`, at: [0, h / 2, (h / 2) * slope], rot: [lean, 0, 0], res: 1536, boost: 0.95, transparent: true, draw: (ctx, cw, ch) => {
    const u = cw / w; const fh = ch / floors;
    for (let f = 0; f < floors; f += 1) {
      const top = ch - (f + 1) * fh; const half = (span((f + 0.5) * F) / 2) * u;
      ctx.fillStyle = "#1a1424"; ctx.fillRect(cw / 2 - half, top, half * 2, fh);
      const bay = 1.9 * u; const n = Math.floor((half * 2) / bay); const rt = top + fh * 0.24; const rh = fh * 0.76;
      for (let i = 0; i < n; i += 1) {
        // One guest room: sandstone piers, a glass door, curtains, a lamp, now and then a guest.
        const x = cw / 2 + (i - n / 2) * bay; const r = hash2(i * 3 + 1, f * 5 + 2, seed); const lit = r < 0.72; const cool = r > 0.6;
        ctx.fillStyle = "#6a4830"; ctx.fillRect(x, rt, u * 0.2, rh); ctx.fillRect(x + bay - u * 0.2, rt, u * 0.2, rh);
        const g = ctx.createLinearGradient(0, rt, 0, rt + rh); g.addColorStop(0, lit ? (cool ? "#a8dce8" : "#ffd48a") : "#2c2440"); g.addColorStop(1, lit ? (cool ? "#3a7a94" : "#c86a2a") : "#18122a");
        const dx = x + u * 0.34; const dw = bay - u * 0.68; ctx.fillStyle = g; ctx.fillRect(dx, rt + fh * 0.04, dw, rh);
        ctx.fillStyle = "#2a1c26"; ctx.fillRect(dx + dw / 2 - u * 0.02, rt, u * 0.04, rh);
        if (!lit) continue;
        ctx.fillStyle = cool ? "rgba(30,70,100,0.8)" : "rgba(120,34,48,0.85)"; ctx.fillRect(dx, rt + fh * 0.04, dw * 0.13, rh); ctx.fillRect(dx + dw * 0.87, rt + fh * 0.04, dw * 0.13, rh);
        ctx.fillStyle = "#fff3cc"; ctx.beginPath(); ctx.arc(dx + dw * 0.32, rt + rh * 0.42, u * 0.075, 0, 7); ctx.fill();
        if (hash2(i, f, seed + 9) < 0.3) { ctx.fillStyle = "#3a1c28"; ctx.beginPath(); ctx.arc(dx + dw * 0.68, rt + rh * 0.34, u * 0.1, 0, 7); ctx.fill(); ctx.fillRect(dx + dw * 0.68 - u * 0.13, rt + rh * 0.44, u * 0.26, rh * 0.6); }
      }
      ctx.fillStyle = "#caa04e"; ctx.fillRect(cw / 2 - half, top, half * 2, fh * 0.03); ctx.fillRect(cw / 2 - half, top + fh * 0.16, half * 2, fh * 0.03);
      for (let x = cw / 2 - half; x < cw / 2 + half; x += u * 0.32) { ctx.save(); ctx.translate(x, top + fh * 0.04); glyphs(ctx, 0, 0, u * 0.3, fh * 0.115, 1, "#e8b85a", 3 + Math.round(x / u / 0.32) * 7 + f); ctx.restore(); }
    }
    if (gap) { ctx.clearRect(cw / 2 - (gap / 2) * u, ch - fh * 2, gap * u, fh * 2); }
  } });
  for (let f = 1; f <= floors; f += 1) {
    const y = f * F; const z = y * slope; const W = span(y);
    const runs = gap && f === 1 ? [[-W / 4 - gap / 4, W / 2 - gap / 2], [W / 4 + gap / 4, W / 2 - gap / 2]] : [[0, W]];
    for (const [x, l] of runs) {
      p.box(l, 0.12, 0.55, { at: [x, y, z + 0.12], color: 0x2a2034, mat: "gloss", bevel: 0.02 });
      p.box(l, 0.07, 0.05, { at: [x, y - 0.03, z + 0.41], color: f % 2 ? 0xffc46a : 0x6ad8e8, mat: "glow", boost: 1.05, bevel: 0 });
      p.box(l, 0.05, 0.05, { at: [x, y + 0.42, z + 0.4], color: PAL.gold, mat: "metal", bevel: 0 });
      const n = Math.round(l / 0.45);
      for (let i = 0; i <= n; i += 1) p.box(0.03, 0.4, 0.03, { at: [x - l / 2 + (i / n) * l, y + 0.22, z + 0.4], color: PAL.goldDeep, mat: "metal", bevel: 0 });
      for (let i = 0; i < Math.round(l / 1.7); i += 1) if ((i + f) % 2) p.blobby(0.22, { at: [x - l / 2 + 0.8 + i * 1.7, y + 0.18, z + 0.3], scale: [1.7, 0.7, 0.8], color: PAL.leafDark, grad: PAL.leaf, mat: "leaf", rough: 0.4 });
    }
  }
  p.box(span(h) + 0.3, 0.4, 0.7, { at: [0, h + 0.2, h * slope], color: PAL.gold, mat: "metal", bevel: 0.05 });
});

/** Lift that climbs the leaning wall: `run` along +X, `rise` high, tipped forward by `lean` like the tiers. */
defineProp("inclinator", (p, { run = 5.4, rise = 6, lean = 0.3 }) => {
  p.grounding = 0;
  const tip = rise * Math.tan(lean); const along = (k, y = 0, z = 0) => [k * run, k * rise + y, k * tip + z];
  p.mirror((s) => p.tube([along(-0.04, 0.1 + s * 0.2, 0.1), along(1.04, 0.1 + s * 0.2, 0.1)], 0.07, { color: PAL.gold, mat: "metal", steps: 1 }));
  p.tube([along(-0.04, 0.1, 0.06), along(1.04, 0.1, 0.06)], 0.05, { color: 0x6ad8e8, mat: "glow", boost: 1.5, steps: 1, seg: 6 });
  for (let i = 0; i <= 12; i += 1) p.box(0.07, 0.5, 0.08, { at: along(i / 12, 0.1, 0.05), color: 0x2a2034, mat: "gloss", bevel: 0 });
  p.move({ at: [0, 0.4, 0.5] }, (m) => {
    for (const y of [0.06, 1.7]) m.box(1.35, 0.16, 1, { at: [0, y, 0], color: PAL.gold, mat: "metal", bevel: 0.04 });
    m.box(1.2, 1.5, 0.05, { at: [0, 0.88, -0.42], color: 0xffc878, grad: 0xffe6b0, mat: "glow", boost: 0.95, bevel: 0 });
    m.box(1.24, 1.5, 0.88, { at: [0, 0.88, 0], color: 0x9fe0f0, mat: "glass", bevel: 0 });
    for (const x of [-0.62, 0, 0.62]) m.box(0.06, 1.56, 0.06, { at: [x, 0.88, 0.44], color: PAL.goldLight, mat: "metal", bevel: 0 });
    m.cyl(0.13, 0.17, 0.62, { at: [0.3, 0.46, -0.1], color: LAPIS, seg: 10 }); m.sphere(0.15, { at: [0.3, 0.92, -0.1], color: 0xc98a5a, seg: 10 });
    m.cone(0.5, 0.5, { at: [0, 2.02, 0], rot: [0, 0.78, 0], color: 0x15101c, mat: "lacquer", seg: 4 });
  }, (o, t) => { const k = 0.5 - 0.5 * Math.cos(t * 0.22 + 0.9); const [x, y, z] = along(k * k * (3 - 2 * k)); o.position.set(x, y, z); });
});

/** Seated colossus, 3.6 high, gold and lapis, facing +Z. */
defineProp("pharaohStatue", (p, { lit = true }) => {
  const c = { color: SANDSTONE, mat: "satin" };
  p.block(1.7, 0.3, 2, { at: [0, 0, 0.1], color: 0x1c1726, mat: "lacquer", bevel: 0.05 });
  p.box(1.74, 0.05, 2.04, { at: [0, 0.3, 0.1], color: PAL.gold, mat: "metal", bevel: 0.015 });
  p.block(1.4, 1.1, 1.1, { at: [0, 0.32, -0.3], ...c, bevel: 0.05 }); p.block(1.4, 2.2, 0.26, { at: [0, 0.32, -0.72], ...c, bevel: 0.05 });
  for (const y of [0.6, 1.2]) p.box(1.42, 0.08, 1.12, { at: [0, y, -0.3], color: LAPIS, bevel: 0 });
  p.mirror((s) => {
    p.box(0.42, 0.95, 0.42, { at: [s * 0.32, 0.85, 0.66], ...c, bevel: 0.12 }); p.box(0.44, 0.34, 1.1, { at: [s * 0.32, 1.42, 0.3], ...c, bevel: 0.12 });
    p.box(0.42, 0.18, 0.62, { at: [s * 0.32, 0.42, 0.82], ...c, bevel: 0.06 });
    p.capsule(0.15, 0.5, { at: [s * 0.62, 1.95, -0.2], rot: [0.12, 0, s * 0.08], ...c, seg: 10 }); p.capsule(0.13, 0.55, { at: [s * 0.52, 1.66, 0.2], rot: [HALF, 0, 0], ...c, seg: 10 });
    p.torus(0.15, 0.04, { at: [s * 0.52, 1.66, 0.36], color: PAL.goldLight, mat: "metal", seg: 14 });
    striped(p, 5, (i, color) => p.box(0.24, 0.15, 0.3, { at: [s * (0.34 + Math.sin(i * 0.6) * 0.07), 2.88 - i * 0.145, 0.02], rot: [0, s * 0.3, s * -0.08], color, bevel: 0.03 }));
    p.sphere(0.055, { at: [s * 0.12, 2.76, 0.26], scale: [1.3, 0.6, 0.6], color: 0x14121a, mat: "gloss", seg: 8 });
  });
  p.lathe([[0.001, 0], [0.4, 0], [0.42, 0.35], [0.52, 0.75], [0.2, 0.95], [0.001, 1]], { at: [0, 1.5, -0.15], scale: [1, 1, 0.75], ...c, seg: 18 });
  for (let i = 0; i < 3; i += 1) p.torus(0.42 - i * 0.08, 0.045, { at: [0, 2.2 + i * 0.08, -0.12], rot: [HALF + 0.2, 0, 0], scale: [1, 0.8, 1], color: i % 2 ? LAPIS : PAL.goldLight, mat: "satin", seg: 20 });
  p.sphere(0.3, { at: [0, 2.7, 0], scale: [0.88, 1.1, 0.92], color: 0xe2bc7c, seg: 16 });
  p.cyl(0.05, 0.07, 0.3, { at: [0, 2.32, 0.22], color: PAL.gold, mat: "metal", seg: 8 });
  striped(p, 4, (i, color) => p.torus(0.31 - i * 0.05, 0.05, { at: [0, 2.86 + i * 0.075, -0.03], rot: [HALF - 0.15, 0, 0], color, seg: 18 }));
  p.lathe([[0.001, 0], [0.2, 0], [0.26, 0.22], [0.16, 0.48], [0.1, 0.62], [0.12, 0.7], [0.001, 0.76]], { at: [0, 3.02, -0.05], color: 0xf2ead8, mat: "satin", seg: 16 });
  if (lit) p.halo({ at: [0, 1.4, 1.2], color: 0xffb45a, size: 3.4, alpha: 0.22 });
});

/** Papyrus column with painted glyph bands. */
defineProp("glyphColumn", (p, { h = 3.4 }) => {
  p.cyl(0.52, 0.58, 0.24, { at: [0, 0.12, 0], color: 0x1c1726, mat: "lacquer", seg: 24 });
  p.cyl(0.36, 0.42, h - 0.9, { at: [0, 0.24 + (h - 0.9) / 2, 0], color: SANDSTONE, mat: "satin", seg: 24 });
  p.radial(3, 0, () => p.picture(0.5, h - 1.5, { key: "column-glyphs", at: [0, h / 2 - 0.1, 0.405], rot: [-0.02, 0, 0], res: 96, boost: 0.8, transparent: true, draw: (ctx, w, ch) => { glyphs(ctx, 0, 0, w * 0.46, ch, 9, "#7a3a16", 21); glyphs(ctx, w * 0.52, 0, w * 0.46, ch, 9, "#1f4f8a", 22); } }), { start: -0.95 });
  striped(p, 5, (i, color) => p.cyl(0.425 - i * 0.004, 0.425 - i * 0.004, 0.07, { at: [0, 0.4 + i * 0.075, 0], color, mat: "satin", seg: 24 }));
  p.lathe([[0.36, 0], [0.4, 0.1], [0.46, 0.35], [0.66, 0.58], [0.6, 0.62], [0.001, 0.62]], { at: [0, h - 0.66, 0], color: 0x2f7d6a, grad: PAL.goldLight, mat: "satin", seg: 24 });
  p.radial(12, 0.47, () => p.box(0.07, 0.42, 0.04, { at: [0, h - 0.32, 0], rot: [0.42, 0, 0], color: LAPIS, bevel: 0 }));
  p.halo({ at: [0, 0.6, 0.6], color: 0xffb45a, size: 1.8, alpha: 0.2 });
});

/** Round bar with an obelisk through the middle, 4.4 across; barkeep inside, on +Z. */
defineProp("obeliskBar", (p) => {
  const R = 1.85;
  p.lathe([[R - 0.12, 0], [R + 0.12, 0], [R + 0.12, 0.88], [R - 0.12, 0.88]], { color: 0x201a2c, mat: "lacquer", seg: 48 });
  p.lathe([[R - 0.3, 0.88], [R + 0.34, 0.88], [R + 0.36, 0.92], [R + 0.34, 0.97], [R - 0.3, 0.97], [R - 0.3, 0.88]], { color: 0x14101c, mat: "lacquer", seg: 48 });
  p.torus(R + 0.35, 0.025, { at: [0, 0.92, 0], rot: [HALF, 0, 0], color: PAL.gold, mat: "metal", seg: 60 });
  p.torus(R + 0.2, 0.025, { at: [0, 0.82, 0], rot: [HALF, 0, 0], color: 0x6ad8e8, mat: "glow", boost: 1.8, seg: 60, tubeSeg: 5 });
  p.torus(R + 0.3, 0.03, { at: [0, 0.2, 0], rot: [HALF, 0, 0], color: PAL.gold, mat: "metal", seg: 48 });
  p.radial(18, R + 0.13, (i) => p.extrude([[-0.2, -0.24], [0.2, -0.24], [0, 0.26]], 0.03, { at: [0, 0.5, 0], color: i % 2 ? LAPIS : PAL.gold, mat: i % 2 ? "gloss" : "metal" }));
  p.radial(12, R + 0.1, (i) => { if (i % 3) p.cyl(0.04, 0.03, 0.12, { at: [0, 1.03, 0], color: [0xffb65a, 0x6ad8e8, 0xff6f8a][i % 3], mat: "gloss", seg: 8 }); });
  p.group({ at: [0, 0, -0.75] }, () => {
    p.block(1.1, 0.8, 1.1, { color: 0x2a2034, mat: "gloss", bevel: 0.04 });
    for (let t = 0; t < 3; t += 1) { const s = 1 - t * 0.24; p.box(1.2 * s, 0.04, 1.2 * s, { at: [0, 0.82 + t * 0.44, 0], color: PAL.gold, mat: "metal", bevel: 0 }); p.box(1.2 * s, 0.02, 0.02, { at: [0, 0.79 + t * 0.44, 0.6 * s], color: 0xffc46a, mat: "glow", boost: 1.8, bevel: 0 }); for (let i = 0; i < 16; i += 1) { const e = -0.5 * s + ((i % 4) / 3) * s; const [x, z] = [[e, 0.5 * s], [e, -0.5 * s], [0.5 * s, e], [-0.5 * s, e]][Math.floor(i / 4)]; p.cyl(0.035, 0.045, 0.28, { at: [x, 0.98 + t * 0.44, z], color: [0xd8792a, 0x3f8a58, 0xf0e2c0, 0x3a6fb0, 0x8a2a3a][(i + t) % 5], mat: "gloss", seg: 7 }); } }
    p.cyl(0.3, 0.46, 4.6, { at: [0, 2.5, 0], rot: [0, Math.PI / 4, 0], color: 0x1a1426, mat: "lacquer", seg: 4 });
    p.cyl(0.001, 0.32, 0.55, { at: [0, 5.07, 0], rot: [0, Math.PI / 4, 0], color: PAL.goldLight, mat: "metal", seg: 4 });
    for (const a of [0, HALF, -HALF]) p.group({ rot: [0, a, 0] }, () => p.picture(0.34, 3, { key: "bar-glyphs", at: [0, 3.2, 0.27], rot: [-0.025, 0, 0], res: 64, boost: 1.7, transparent: true, draw: (ctx, w, h) => glyphs(ctx, 0, 0, w, h, 10, "#ffcf7a", 17) }));
    p.halo({ at: [0, 3.4, 0.6], color: 0xffb45a, size: 3.6, alpha: 0.18 });
  });
  p.radial(7, 2.55, () => {
    p.lathe([[0.001, 0], [0.2, 0], [0.2, 0.03], [0.035, 0.08], [0.03, 0.56], [0.001, 0.56]], { color: PAL.gold, mat: "metal", seg: 12 });
    p.cyl(0.21, 0.18, 0.1, { at: [0, 0.6, 0], color: LAPIS, mat: "satin", seg: 16 });
  }, { start: Math.PI + 0.9 - 0.45 });
  p.light({ at: [0, 3, 1.6], color: 0xffc27a, intensity: 7, distance: 6.5, halo: 0 });
});

/** Papyrus boat that rocks on the lagoon; bow at +X. */
defineProp("reedBoat", (p) => {
  p.grounding = 0;
  p.move({}, (m) => {
    const hull = (r, y, k, color) => m.tube([[-1.5 * k, 0.75, 0], [-1.25 * k, 0.32, 0], [-0.7 * k, y, 0], [0, y - 0.03, 0], [0.7 * k, y, 0], [1.25 * k, 0.32, 0], [1.6 * k, 0.95, 0]], r, { color, mat: "satin", seg: 10, steps: 28 });
    m.group({ scale: [1, 1, 2.1] }, () => hull(0.19, 0.02, 1, 0xd8b05a));
    m.mirror((s) => m.group({ at: [0, 0.15, s * 0.32] }, () => hull(0.055, 0.02, 0.86, 0xa87a34)));
    for (let i = 0; i < 7; i += 1) m.torus(0.2, 0.024, { at: [-0.9 + i * 0.3, 0.05, 0], rot: [0, HALF, 0], scale: [2.1, 1, 1], color: LAPIS, seg: 18, tubeSeg: 5 });
    for (const x of [-0.45, 0.45]) for (const z of [-0.28, 0.28]) m.post(0.02, 0.85, { at: [x, 0.15, z], color: PAL.gold, mat: "metal", seg: 6 });
    m.box(1.15, 0.06, 0.8, { at: [0, 1.02, 0], color: 0xb3263e, mat: "fabric", bevel: 0.02 });
    for (let i = 0; i < 6; i += 1) m.box(0.1, 0.02, 0.82, { at: [-0.48 + i * 0.19, 1.055, 0], color: PAL.goldLight, bevel: 0 });
    m.box(0.6, 0.12, 0.4, { at: [0, 0.24, 0], color: LAPIS, mat: "satin", bevel: 0.04 });
    m.sphere(0.09, { at: [1.6, 1, 0], color: PAL.goldLight, mat: "metal", seg: 8 });
    m.sphere(0.07, { at: [0, 0.86, 0.3], color: 0xffd08a, mat: "glow", boost: 1.6, seg: 8 });
  }, (o, t, i) => { o.position.y = Math.sin(t * 1.1 + i) * 0.035; o.rotation.set(Math.sin(t * 0.8 + i) * 0.035, 0, Math.sin(t * 0.9 + i * 2) * 0.03); });
});

/** Papyrus reeds and lotus for a pool edge. */
defineProp("lotusReeds", (p, { n = 9 }) => {
  p.grounding = 0;
  for (let i = 0; i < n; i += 1) {
    const x = (p.rand() - 0.5) * 1.3; const z = (p.rand() - 0.5) * 0.6; const h = 0.7 + p.rand() * 0.7;
    p.post(0.018, h, { at: [x, -0.1, z], color: PAL.leaf, mat: "leaf", seg: 5 });
    p.radial(7, 0, () => p.box(0.016, 0.012, 0.24, { at: [0, h - 0.06, 0.09], rot: [-0.5, 0, 0], color: PAL.leafLight, mat: "leaf", bevel: 0 }), { y: 0 });
    p.group({ at: [x, h - 0.08, z] }, () => p.radial(7, 0.08, () => p.box(0.02, 0.012, 0.2, { rot: [-0.55, 0, 0], color: PAL.leafLight, mat: "leaf", bevel: 0 })));
  }
  for (const [x, z] of [[-0.8, 0.45], [0.3, 0.55], [0.95, 0.3]]) {
    p.cyl(0.24, 0.24, 0.012, { at: [x, -0.075, z], color: 0x3f8a58, seg: 14 });
    p.group({ at: [x, -0.02, z] }, () => { p.radial(7, 0.06, () => p.cone(0.04, 0.17, { at: [0, 0.05, 0], rot: [0.6, 0, 0], color: 0xff9ac8, seg: 5 })); p.sphere(0.045, { at: [0, 0.07, 0], color: 0xffe28a, mat: "glow", boost: 1.5, seg: 6 }); });
  }
});

/** Upright gilded sarcophagus, facing +Z. */
defineProp("sarcophagus", (p) => {
  p.block(1.2, 0.18, 0.9, { color: 0x1c1726, mat: "lacquer", bevel: 0.04 });
  const outline = [[-0.3, 0], [0.3, 0], [0.42, 0.9], [0.5, 1.45], [0.4, 1.68], [0.32, 1.76], [0.32, 2], [0.18, 2.18], [-0.18, 2.18], [-0.32, 2], [-0.32, 1.76], [-0.4, 1.68], [-0.5, 1.45], [-0.42, 0.9]];
  p.group({ at: [0, 0.18, 0], rot: [-0.06, 0, 0] }, () => {
    p.extrude(outline, 0.42, { color: LAPIS, mat: "gloss", bevel: 0.04 });
    p.extrude(outline.map(([x, y]) => [x * 0.88, y * 0.95 + 0.05]), 0.12, { at: [0, 0, 0.26], color: PAL.gold, mat: "metal", bevel: 0.05 });
    striped(p, 7, (i, color) => p.box(0.66 + Math.min(i, 4) * 0.035, 0.07, 0.05, { at: [0, 0.3 + i * 0.13, 0.38], color, bevel: 0.015 }));
    p.sphere(0.19, { at: [0, 1.86, 0.32], scale: [0.88, 1.1, 0.7], color: 0xf0c884, mat: "satin", seg: 14 });
    p.mirror((s) => { p.sphere(0.035, { at: [s * 0.075, 1.9, 0.45], scale: [1.4, 0.7, 0.6], color: 0x14121a, seg: 6 }); p.capsule(0.06, 0.4, { at: [s * 0.14, 1.36, 0.4], rot: [0, 0, s * 0.95], color: 0xf0c884, seg: 8 }); striped(p, 5, (i, color) => p.box(0.1, 0.075, 0.12, { at: [s * 0.23, 1.98 - i * 0.075, 0.32], color, bevel: 0.015 })); });
  });
  p.halo({ at: [0, 1.3, 0.8], color: 0xffc46a, size: 2.4, alpha: 0.2 });
});

/** Bronze fire bowl on a tapered stand. */
defineProp("fireBowl", (p, { h = 1, c = 0xffa040, base = 0x1c1726 }) => {
  p.lathe([[0.001, 0], [0.26, 0], [0.24, 0.08], [0.1, 0.2], [0.09, h - 0.2], [0.34, h], [0.36, h + 0.08], [0.3, h + 0.05], [0.001, h]], { color: base, mat: "metal", seg: 18 });
  p.torus(0.355, 0.022, { at: [0, h + 0.08, 0], rot: [HALF, 0, 0], color: PAL.gold, mat: "metal", seg: 20 });
  p.move({ at: [0, h + 0.05, 0] }, (m) => { for (const [x, z, r, fh, col] of [[0, 0, 0.2, 0.62, c], [0.12, 0.05, 0.12, 0.4, 0xffc85a], [-0.11, 0.07, 0.11, 0.36, 0xffc85a], [0, 0.1, 0.1, 0.32, 0xfff0b0]]) m.cone(r, fh, { at: [x, fh / 2, z], color: col, mat: "glow", boost: 1.6, seg: 7 }); }, (o, t, i) => { o.scale.set(1, 1 + Math.sin(t * 9 + i * 3) * 0.1 + Math.sin(t * 14.3 + i) * 0.07, 1); o.rotation.y = t * 0.8; });
  p.light({ at: [0, h + 1.9, 0.3], color: c, intensity: 5, distance: 5.5, halo: 0 });
  p.halo({ at: [0, h + 0.4, 0.1], color: c, size: 2.2, alpha: 0.36, flicker: 0.15 });
});

// ─── Excalibur courtyard ───────────────────────────────────────────────────

/** Battlements for the top of a wall run along X, `w` long. */
defineProp("battlement", (p, { w = 6, c = 0xb8ab98 }) => {
  p.grounding = 0;
  p.box(w, 0.16, 0.5, { at: [0, 0.06, -0.12], color: c, mat: "satin", bevel: 0.03 });
  const n = Math.round(w / 0.9);
  for (let i = 0; i < n; i += 1) p.block(0.52, 0.5, 0.34, { at: [-w / 2 + ((i + 0.5) / n) * w, 0.12, -0.08], color: c, mat: "satin", bevel: 0.05 });
});
defineProp("castleTurret", (p, { r = 1, h = 4, roof = 0xb3263e }) => turret(p, { r, h, roof }));

/** The keep behind the throne: arcade, rose window and turrets, 14 wide. */
defineProp("castleKeep", (p) => {
  p.grounding = 0.1;
  rampart(p, 14, 5.2, 2, [0, 0, -1]);
  rampart(p, 6, 6.6, 1.6, [0, 0, -1.4]);
  for (const [x, r, h, i] of [[-7, 0.9, 5.2, 0], [7, 0.9, 5.2, 1], [-3.1, 0.66, 6.6, 3], [3.1, 0.66, 6.6, 2]]) turret(p, { at: [x, 0, -0.5], r, h, roof: ROOFS[i] });
  p.picture(2.7, 2.7, { key: "rose-window", at: [0, 4.4, 0.04], res: 384, boost: 1.25, transparent: true, draw: (ctx, w) => {
    const c = w / 2; ctx.translate(c, c); ctx.fillStyle = "#6a5a48"; ctx.beginPath(); ctx.arc(0, 0, c, 0, 7); ctx.fill();
    for (let k = 0; k < 3; k += 1) { const n = [16, 12, 8][k]; const R = c * [0.93, 0.64, 0.36][k]; for (let i = 0; i < n; i += 1) { ctx.fillStyle = ["#e0405a", "#3a7ae0", "#ffc24a", "#4ac08a", "#a04ad0"][(i + k * 2) % 5]; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, ((i + 0.08) / n) * 6.283, ((i + 0.92) / n) * 6.283); ctx.fill(); } ctx.strokeStyle = "#4a3c30"; ctx.lineWidth = c * 0.05; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.stroke(); }
    ctx.fillStyle = "#ffe9a8"; ctx.beginPath(); ctx.arc(0, 0, c * 0.13, 0, 7); ctx.fill();
  } });
  for (const x of [-5.4, -4.2, 4.2, 5.4]) { p.box(0.56, 1.7, 0.08, { at: [x, 2.1, 0.02], color: 0xffb85a, grad: 0xffe0a0, mat: "window", boost: 1, bevel: 0 }); p.cyl(0.28, 0.28, 0.08, { at: [x, 2.95, 0.02], rot: [HALF, 0, 0], color: 0xffe0a0, mat: "window", boost: 1, seg: 14 }); p.box(0.05, 1.9, 0.06, { at: [x, 2.2, 0.08], color: 0x4a3c30, bevel: 0 }); p.box(0.8, 0.1, 0.24, { at: [x, 1.2, 0.08], color: CASTLE, bevel: 0.02 }); }
  p.box(5, 0.72, 0.1, { at: [0, 2.6, 0.06], color: 0x5a1226, mat: "gloss", bevel: 0.03 });
  p.picture(4.8, 0.62, { key: "keep-name", at: [0, 2.6, 0.12], res: 512, boost: 1.5, transparent: true, draw: lettering(["EXCALIBUR"], { bg: null, fg: "#ffe3a0" }) });
});

/** Gilded throne under a canopy, on a three-step carpeted dais, 5 wide. */
defineProp("throneDais", (p) => {
  for (let i = 0; i < 3; i += 1) { p.block(5 - i * 0.8, 0.2, 3 - i * 0.62, { at: [0, i * 0.2, -i * 0.28], color: 0xb8ab98, mat: "satin", bevel: 0.03 }); p.box(1.5, 0.02, 0.62, { at: [0, 0.21 + i * 0.2, 1.2 - i * 0.6], color: PAL.crimson, mat: "fabric", bevel: 0 }); p.box(1.5, 0.2, 0.02, { at: [0, 0.1 + i * 0.2, 1.51 - i * 0.59], color: PAL.crimson, mat: "fabric", bevel: 0 }); }
  p.group({ at: [0, 0.6, -0.55] }, () => {
    const g = { color: PAL.gold, mat: "metal" };
    p.block(1.1, 0.45, 0.9, { ...g, bevel: 0.05 }); p.box(0.9, 0.14, 0.76, { at: [0, 0.5, 0.05], color: PAL.crimson, mat: "satin", bevel: 0.06 });
    p.extrude([[-0.55, 0], [0.55, 0], [0.6, 1.4], [0.34, 1.62], [0.2, 1.55], [0, 1.95], [-0.2, 1.55], [-0.34, 1.62], [-0.6, 1.4]], 0.14, { at: [0, 0.4, -0.4], ...g, bevel: 0.03 });
    p.box(0.84, 1.1, 0.06, { at: [0, 1.1, -0.3], color: PAL.crimson, mat: "satin", bevel: 0.05 });
    for (let i = 0; i < 9; i += 1) p.sphere(0.022, { at: [-0.26 + (i % 3) * 0.26, 0.86 + Math.floor(i / 3) * 0.26, -0.265], color: PAL.goldLight, mat: "metal", seg: 6 });
    p.sphere(0.1, { at: [0, 2.02, -0.33], color: 0xff3a4a, mat: "glow", boost: 1.1, seg: 10 });
    p.mirror((s) => { p.box(0.16, 0.12, 0.8, { at: [s * 0.52, 0.8, 0], ...g, bevel: 0.05 }); p.sphere(0.11, { at: [s * 0.52, 0.86, 0.42], ...g, seg: 10 }); p.block(0.1, 0.36, 0.1, { at: [s * 0.52, 0.42, 0.36], ...g }); p.sphere(0.09, { at: [s * 0.57, 1.92, -0.4], ...g, seg: 8 }); });
  });
  p.mirror((s) => { p.post(0.07, 3.3, { at: [s * 1.55, 0.4, -1.1], color: PAL.gold, mat: "metal", seg: 10 }); p.box(0.06, 1.9, 0.7, { at: [s * 1.5, 2.6, -1.2], rot: [0, s * 0.3, 0], color: 0x7a1a3a, mat: "fabric", bevel: 0.02 }); });
  p.box(3.3, 2.4, 0.08, { at: [0, 2.4, -1.42], color: 0x5a1230, grad: 0x8c1f43, mat: "fabric", bevel: 0 });
  p.box(3.5, 0.44, 1.2, { at: [0, 3.72, -0.9], color: 0x8c1f43, mat: "fabric", bevel: 0.06 });
  for (let i = 0; i < 9; i += 1) { const x = -1.56 + i * 0.39; p.extrude([[-0.19, 0], [0.19, 0], [0, -0.34]], 0.04, { at: [x, 3.52, -0.28], color: i % 2 ? PAL.goldLight : 0x8c1f43, mat: "fabric" }); }
  p.light({ at: [0, 3.2, 1.6], color: 0xffcf8a, intensity: 7, distance: 7, halo: 3, haloAlpha: 0.12 });
}, { solid: [5, 3] });

/** The lists, 16 × 3.6: tilt rail, striped fence and two knights who ride at each other for ever. */
defineProp("joustingLists", (p, { w = 16, d = 3.6 }) => {
  p.grounding = 0.1;
  p.box(w - 0.5, 0.02, d - 0.4, { at: [0, 0.012, 0], color: 0xb98a52, mat: "matte", bevel: 0 });
  for (let i = 0; i < 26; i += 1) p.disc(0.1, { at: [(p.rand() - 0.5) * (w - 2), 0.026, (i % 2 ? 0.95 : -0.95) + (p.rand() - 0.5) * 0.4], color: 0x8a6234, mat: "matte", seg: 7 });
  const rail = (z, y, n) => { for (let i = 0; i < n; i += 1) p.box(w / n, 0.2, 0.1, { at: [-w / 2 + ((i + 0.5) / n) * w, y, z], color: i % 2 ? 0xf2e6cc : (z ? 0x2f5ea8 : 0xb3263e), mat: "satin", bevel: 0.02 }); };
  rail(0, 0.95, 16); rail(0, 0.55, 16);
  for (let i = 0; i <= 8; i += 1) { p.block(0.14, 1.1, 0.14, { at: [-w / 2 + (i / 8) * w, 0, 0], color: PAL.walnut, mat: "satin", bevel: 0.02 }); p.mirror((s) => { p.block(0.12, 0.62, 0.12, { at: [-w / 2 + (i / 8) * w, 0, s * d / 2], color: PAL.walnut, bevel: 0.02 }); p.sphere(0.09, { at: [-w / 2 + (i / 8) * w, 0.68, s * d / 2], color: PAL.goldLight, mat: "metal", seg: 8 }); }); }
  rail(d / 2, 0.44, 16); rail(-d / 2, 0.44, 16);
  const run = w / 2 - 1.6;
  for (const s of [1, -1]) p.move({ at: [0, 0.03, s * 0.98] }, (m) => charger(m, s > 0 ? { rider: true } : { rider: true, coat: 0xd8cdbc, c: 0x2f5ea8, c2: 0xf2ead8 }), (o, t) => {
    // Wait at the end of the lists, turn, then charge.
    const u = (t * 0.16) % 2; const back = u >= 1; const k = Math.min(1, Math.max(0, ((u % 1) - 0.3) / 0.62)); const e = k * k * (3 - 2 * k);
    const dir = back ? -s : s; const turn = Math.min(1, (u % 1) / 0.22);
    o.position.x = dir * run * (e * 2 - 1);
    o.position.y = k > 0 && k < 1 ? Math.abs(Math.sin(t * 9)) * 0.12 : 0;
    o.rotation.y = dir * HALF + (1 - turn) * Math.PI;
    o.rotation.x = k > 0 && k < 1 ? Math.sin(t * 9) * 0.05 : 0;
  });
}, { solid: [16, 3.6] });

/** Suit of armour on a plinth, resting on a sword. */
defineProp("armourSuit", (p, { plume = 0xb3263e }) => {
  const m = { color: 0xaeb6c4, mat: "metal" }; const g = { color: PAL.gold, mat: "metal" };
  p.block(0.8, 0.3, 0.7, { color: 0x5a3820, mat: "gloss", bevel: 0.05 });
  p.group({ at: [0, 0.3, 0] }, () => {
    p.mirror((s) => { p.box(0.17, 0.1, 0.32, { at: [s * 0.13, 0.05, 0.06], ...m, bevel: 0.04 }); p.cyl(0.085, 0.07, 0.42, { at: [s * 0.13, 0.3, 0], ...m, seg: 12 }); p.sphere(0.095, { at: [s * 0.13, 0.54, 0.03], ...g, seg: 10 }); p.cyl(0.11, 0.09, 0.38, { at: [s * 0.13, 0.74, 0], ...m, seg: 12 }); p.sphere(0.16, { at: [s * 0.33, 1.36, 0], scale: [1, 0.85, 1], ...m, seg: 12 }); p.capsule(0.07, 0.24, { at: [s * 0.36, 1.14, 0.05], rot: [-0.3, 0, 0], ...m, seg: 8 }); p.capsule(0.065, 0.26, { at: [s * 0.22, 0.98, 0.22], rot: [-1.2, 0, s * -0.9], ...m, seg: 8 }); });
    p.lathe([[0.001, 0], [0.24, 0], [0.19, 0.12], [0.27, 0.4], [0.2, 0.56], [0.001, 0.6]], { at: [0, 0.88, 0], scale: [1, 1, 0.8], ...m, seg: 18 }); p.torus(0.2, 0.03, { at: [0, 1, 0], rot: [HALF, 0, 0], scale: [1, 0.8, 1], ...g, seg: 18 });
    p.sphere(0.18, { at: [0, 1.64, 0], scale: [0.95, 1.15, 1.05], ...m, seg: 16 }); p.box(0.24, 0.035, 0.05, { at: [0, 1.66, 0.165], color: 0x0c0a10, bevel: 0 }); p.box(0.03, 0.26, 0.05, { at: [0, 1.62, 0.185], ...g, bevel: 0 });
    p.tube([[0, 1.84, 0], [0, 2.02, -0.08], [0, 1.96, -0.26], [0, 1.74, -0.32]], 0.06, { color: plume, mat: "fabric" });
    p.box(0.07, 0.95, 0.025, { at: [0, 0.48, 0.34], color: 0xe0e6f0, mat: "metal", bevel: 0 }); p.box(0.34, 0.06, 0.06, { at: [0, 0.95, 0.34], ...g, bevel: 0.02 }); p.cyl(0.03, 0.03, 0.2, { at: [0, 1.07, 0.34], color: 0x5a1226, seg: 8 }); p.sphere(0.05, { at: [0, 1.2, 0.34], ...g, seg: 8 });
  });
});

/** Striped pavilion with drawn-back flaps, open on +Z; 3.4 across. */
defineProp("stripedTent", (p, { c = 0xb3263e, c2 = 0xf2e6cc, goods = "arms" }) => {
  const n = 16; const R = 1.65; const H = 1.7;
  for (let i = 0; i < n; i += 1) {
    const a = ((i + 0.5) / n) * Math.PI * 2; const front = Math.cos(a) > 0.8; const color = i % 2 ? c : c2;
    p.group({ rot: [0, a, 0] }, () => {
      if (!front) p.box(0.66, H, 0.05, { at: [0, H / 2, R * 0.985], color, mat: "fabric", bevel: 0 });
      p.extrude([[-0.36, 0], [0.36, 0], [0, 2.06]], 0.03, { at: [0, H, R + 0.06], rot: [-0.95, 0, 0], color, mat: "fabric" });
      p.cyl(0.18, 0.18, 0.04, { at: [0, H, R + 0.08], rot: [HALF, 0, 0], color: i % 2 ? c2 : c, mat: "fabric", seg: 10 });
    });
  }
  p.mirror((s) => { p.tube([[s * 0.98, 0, 1.38], [s * 0.86, 0.8, 1.5], [s * 0.4, H - 0.04, 1.62]], 0.1, { color: c, mat: "fabric", seg: 8 }); p.torus(0.13, 0.03, { at: [s * 0.87, 0.8, 1.5], rot: [HALF, 0, 0], color: PAL.gold, mat: "metal", seg: 12 }); });
  p.sphere(0.12, { at: [0, H + 1.24, 0], color: PAL.goldLight, mat: "metal", seg: 10 }); p.post(0.02, 0.7, { at: [0, H + 1.3, 0], color: PAL.gold, mat: "metal", seg: 6 }); p.extrude([[0, 0], [0.6, 0.14], [0, 0.3]], 0.02, { at: [0.02, H + 1.68, 0], color: c, mat: "fabric" });
  p.cyl(R * 0.94, R * 0.94, 0.02, { at: [0, 0.012, 0], color: 0x7a2a34, mat: "fabric", seg: 24 });
  p.group({ at: [0, 0, 0.15] }, () => {
    p.block(1.3, 0.5, 0.5, { at: [0, 0, 0.1], color: PAL.walnut, mat: "satin", bevel: 0.03 });
    for (let i = 0; i < 4; i += 1) {
      const x = -0.48 + i * 0.32;
      if (goods === "arms") { p.extrude([[-0.13, 0.16], [0.13, 0.16], [0.13, -0.02], [0, -0.2], [-0.13, -0.02]], 0.04, { at: [x, 0.7, 0.1], rot: [-0.3, 0, 0], color: ROOFS[i], mat: "gloss", bevel: 0.01 }); p.extrude([[-0.03, 0.12], [0.03, 0.12], [0.03, -0.12], [-0.03, -0.12]], 0.05, { at: [x, 0.7, 0.115], rot: [-0.3, 0, 0], color: PAL.goldLight }); } else { p.sphere(0.13, { at: [x, 0.62, 0.1], color: [0xe0405a, 0x3a7ae0, 0xffc24a, 0x4ac08a][i], mat: "gloss", seg: 12 }); p.cyl(0.08, 0.1, 0.05, { at: [x, 0.52, 0.1], color: PAL.gold, mat: "metal", seg: 10 }); }
    }
  });
  p.halo({ at: [0, 1.2, 1], color: 0xffb060, size: 3, alpha: 0.22 });
});

/** Mead counter, 4 wide, tapped barrels on the back rack; keeper stands between. */
defineProp("meadBar", (p) => {
  for (let i = 0; i < 4; i += 1) p.box(1, 0.86, 0.5, { at: [-1.5 + i, 0.44, 0.75], color: i % 2 ? 0x7a4e2c : 0x6a4226, mat: "satin", bevel: 0.05 });
  p.box(4.3, 0.12, 0.84, { at: [0, 0.94, 0.75], color: 0x9a683c, mat: "gloss", bevel: 0.04 });
  for (let i = 0; i < 6; i += 1) p.group({ at: [-1.75 + i * 0.68, 1, 0.78 + (i % 2) * 0.12] }, () => { p.cyl(0.075, 0.085, 0.2, { at: [0, 0.1, 0], color: i % 3 ? 0xa8743c : 0xb0b6c0, mat: i % 3 ? "satin" : "metal", seg: 12 }); p.cyl(0.075, 0.075, 0.04, { at: [0, 0.21, 0], color: 0xfff6e0, seg: 12 }); p.torus(0.055, 0.016, { at: [0.1, 0.1, 0], color: 0x6a4226, seg: 10, tubeSeg: 5 }); });
  p.block(4.2, 0.5, 0.7, { at: [0, 0, -1], color: 0x4a2c18, mat: "satin", bevel: 0.03 });
  for (let i = 0; i < 4; i += 1) p.group({ at: [-1.5 + i, 0.9, -1], rot: [HALF, 0, 0] }, () => {
    p.lathe([[0.001, -0.42], [0.32, -0.42], [0.42, 0], [0.32, 0.42], [0.001, 0.42]], { color: 0x8a5a30, mat: "satin", seg: 18 });
    for (const y of [-0.3, 0.3]) p.torus(0.36, 0.025, { at: [0, y, 0], rot: [HALF, 0, 0], color: 0x3a343c, mat: "metal", seg: 20, tubeSeg: 5 });
    p.cyl(0.27, 0.27, 0.02, { at: [0, 0.43, 0], color: 0xb0804a, seg: 16 }); p.cyl(0.03, 0.03, 0.16, { at: [0, 0.5, 0.12], color: PAL.gold, mat: "metal", seg: 8 });
  });
  p.mirror((s) => { p.block(0.14, 2.6, 0.14, { at: [s * 2.05, 0, 0.98], color: PAL.walnut, bevel: 0.02 }); p.block(0.14, 2.9, 0.14, { at: [s * 2.05, 0, -1.3], color: PAL.walnut, bevel: 0.02 }); });
  for (let i = 0; i < 9; i += 1) p.box(0.49, 0.06, 2.7, { at: [-1.96 + i * 0.49, 2.78, -0.12], rot: [0.12, 0, 0], color: i % 2 ? 0x2f5ea8 : 0xf2e6cc, mat: "fabric", bevel: 0 });
  p.box(2.4, 0.5, 0.1, { at: [0, 2.42, 1.16], color: 0x4a2c18, mat: "satin", bevel: 0.04 }); p.picture(2.2, 0.4, { key: "mead-sign", at: [0, 2.42, 1.22], res: 256, boost: 1.3, draw: lettering(["MEAD & MOCKTAILS"], { bg: "#4a2c18" }) });
  p.light({ at: [0, 3, 1.9], color: 0xffb868, intensity: 5.5, distance: 5.5, halo: 2.6, haloAlpha: 0.14 });
});

/** Long feast table with benches and a proper spread. */
defineProp("feastTable", (p, { w = 3.6 }) => {
  p.box(w, 0.1, 0.95, { at: [0, 0.76, 0], color: 0x8a5a34, mat: "satin", bevel: 0.03 }); p.box(w + 0.02, 0.012, 0.34, { at: [0, 0.82, 0], color: PAL.crimson, mat: "fabric", bevel: 0 });
  p.mirror((s) => { p.block(0.14, 0.72, 0.8, { at: [s * (w / 2 - 0.4), 0, 0], color: 0x5a3820, bevel: 0.03 }); p.box(w - 0.2, 0.08, 0.32, { at: [0, 0.42, s * 0.82], color: 0x7a4e2c, mat: "satin", bevel: 0.02 }); for (const x of [-1, 1]) p.block(0.1, 0.4, 0.26, { at: [x * (w / 2 - 0.5), 0, s * 0.82], color: 0x5a3820, bevel: 0.02 }); });
  p.group({ at: [0, 0.82, 0] }, () => {
    p.cyl(0.34, 0.3, 0.04, { at: [0, 0.03, 0], color: 0xc8c4c4, mat: "metal", seg: 18 }); p.sphere(0.24, { at: [0, 0.18, 0], scale: [1.2, 0.8, 0.9], color: 0xb0662c, mat: "gloss", seg: 14 }); p.mirror((s) => p.capsule(0.055, 0.16, { at: [s * 0.27, 0.16, 0.08], rot: [0, 0, s * 0.9], color: 0xc07a38, mat: "gloss", seg: 8 }));
    for (let i = 0; i < 6; i += 1) { const x = -w / 2 + 0.4 + (i % 3) * ((w - 0.8) / 2); const z = i < 3 ? -0.32 : 0.32; if (Math.abs(x) > 0.1) { p.cyl(0.14, 0.12, 0.02, { at: [x, 0.02, z], color: 0xd8b05a, mat: "metal", seg: 14 }); p.sphere(0.06, { at: [x, 0.06, z], color: 0xc07a38, seg: 8 }); } p.cyl(0.05, 0.035, 0.15, { at: [x + 0.24, 0.085, z], color: PAL.gold, mat: "metal", seg: 10 }); }
    p.mirror((s) => { p.lathe([[0.001, 0], [0.1, 0], [0.02, 0.05], [0.02, 0.22], [0.001, 0.22]], { at: [s * 0.75, 0, 0], color: PAL.gold, mat: "metal", seg: 10 }); p.cyl(0.028, 0.03, 0.16, { at: [s * 0.75, 0.3, 0], color: 0xfff4dc, seg: 8 }); p.cone(0.025, 0.09, { at: [s * 0.75, 0.42, 0], color: 0xffc85a, mat: "glow", boost: 2, seg: 6 }); p.halo({ at: [s * 0.75, 0.42, 0], color: 0xffa850, size: 0.9, alpha: 0.4, flicker: 0.15 }); });
  });
});

/** Straw archery butt on an easel. */
defineProp("archeryButt", (p) => {
  p.mirror((s) => p.box(0.08, 1.8, 0.08, { at: [s * 0.4, 0.85, -0.12], rot: [0, 0, s * 0.16], color: 0x5a3820, bevel: 0.01 })); p.box(0.08, 1.7, 0.08, { at: [0, 0.8, -0.5], rot: [0.42, 0, 0], color: 0x5a3820, bevel: 0.01 });
  p.group({ at: [0, 1.02, 0.02], rot: [-0.12, 0, 0] }, () => {
    p.cyl(0.62, 0.62, 0.16, { rot: [HALF, 0, 0], color: 0xd8b05a, mat: "fabric", seg: 28 });
    [[0.54, 0xf4ead4], [0.43, 0x2a2430], [0.32, 0x2f7ac0], [0.21, 0xd2342c], [0.1, 0xffd35a]].forEach(([r, color], i) => p.cyl(r, r, 0.012, { at: [0, 0, 0.082 + i * 0.006], rot: [HALF, 0, 0], color, mat: "satin", seg: 28 }));
    for (const [x, y] of [[0.05, 0.03], [-0.19, 0.16], [0.24, -0.2]]) { p.cyl(0.012, 0.012, 0.55, { at: [x, y, 0.36], rot: [HALF + 0.06, 0, 0], color: 0xc79a54, seg: 6 }); p.box(0.07, 0.07, 0.12, { at: [x, y - 0.015, 0.6], color: 0xb3263e, bevel: 0 }); }
  });
});

/** Stone well with a shingled roof, coins glinting at the bottom. */
defineProp("wishingWell", (p) => {
  for (let r = 0; r < 3; r += 1) p.radial(12, 0.72, (i) => p.box(0.37, 0.25, 0.24, { at: [0, 0.13 + r * 0.25, 0], color: [0xb8ab98, 0xa89a86, 0xc4b8a4][(i + r) % 3], mat: "satin", bevel: 0.04 }), { start: r * 0.26 });
  p.cyl(0.62, 0.62, 0.02, { at: [0, 0.55, 0], color: 0x2f9ac0, mat: "glow", boost: 0.6, seg: 24 });
  p.mirror((s) => { p.block(0.13, 1.9, 0.13, { at: [s * 0.72, 0.4, 0], color: 0x5a3820, bevel: 0.02 }); for (let i = 0; i < 4; i += 1) p.box(1.9, 0.05, 0.3, { at: [0, 2.68 - i * 0.16, s * (0.12 + i * 0.2)], rot: [s * 0.68, 0, 0], color: i % 2 ? 0x8c1f33 : 0xa83a3a, mat: "satin", bevel: 0.01 }); });
  p.cyl(0.07, 0.07, 1.4, { at: [0, 1.75, 0], rot: [0, 0, HALF], color: 0x8a5a34, seg: 10 }); p.cyl(0.012, 0.012, 0.6, { at: [0, 1.42, 0], color: 0xd8c08a, seg: 6 }); p.cyl(0.14, 0.11, 0.22, { at: [0, 1.05, 0], color: 0x8a5a34, mat: "satin", seg: 12 });
});

// ─── Valet garage ──────────────────────────────────────────────────────────

/** Concrete pillar with hazard bands and a bay letter. */
defineProp("garagePillar", (p, { h = 3.1, text = "A" }) => {
  p.block(0.72, h, 0.72, { color: 0x8d8a90, mat: "satin", bevel: 0.05 });
  for (let i = 0; i < 6; i += 1) p.box(0.76, 0.14, 0.76, { at: [0, 0.14 + i * 0.14, 0], color: i % 2 ? 0x17141c : 0xf2b51d, mat: "satin", bevel: 0 });
  p.box(0.75, 0.6, 0.75, { at: [0, 1.7, 0], color: 0x1f6a72, mat: "satin", bevel: 0.02 });
  p.picture(0.6, 0.54, { key: `pillar-${text}`, at: [0, 1.7, 0.385], res: 96, boost: 1, transparent: true, draw: lettering([text], { bg: null, fg: "#fff4dc", font: FONT_UI }) });
  p.mirror((s) => p.box(0.05, 1.1, 0.05, { at: [s * 0.36, 0.56, 0.36], color: 0xffd98a, mat: "satin", bevel: 0.015 }));
}, { solid: [0.8, 0.8] });

/** Ceiling batten with twin tubes, `w` long along X; hang it with `y`. */
defineProp("tubeLight", (p, { w = 2.4, c = 0xdff2ff }) => {
  p.grounding = 0; p.shadow = false;
  p.box(w + 0.16, 0.07, 0.34, { at: [0, 0.06, 0], color: 0xd8d8dc, mat: "gloss", bevel: 0.02 });
  p.mirror((s) => { p.cyl(0.035, 0.035, w, { at: [0, 0, s * 0.09], rot: [0, 0, HALF], color: c, mat: "glow", boost: 1.7, seg: 8 }); p.post(0.012, 0.8, { at: [s * w * 0.4, 0.08, 0], color: 0x3a3840, seg: 5 }); });
  p.light({ at: [0, -0.1, 0.2], color: c, intensity: 8, distance: 7.5, halo: 0 });
  p.halo({ at: [0, -0.05, 0.1], color: c, size: 2.6, alpha: 0.18 });
});

/** Painted bay lines for `n` spaces of 2.6 along X, 4.8 deep, open on +Z. */
defineProp("parkingBays", (p, { n = 3, from = 1, row = "A" }) => {
  p.grounding = 0; p.shadow = false; const w = n * 2.6 + 0.2;
  p.picture(w, 5.4, { key: `bays-${n}-${from}-${row}`, at: [0, 0.02, 0.2], rot: [-HALF, 0, 0], res: 768, lit: true, transparent: true, finish: { roughness: 0.7 }, draw: (ctx, cw, ch) => {
    const u = cw / w; ctx.fillStyle = "rgba(246,214,110,0.92)";
    for (let i = 0; i <= n; i += 1) ctx.fillRect((0.04 + i * 2.6) * u, 0, 0.12 * u, 4.7 * u);
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `800 ${u * 0.5}px ${FONT_UI}`; for (let i = 0; i < n; i += 1) ctx.fillText(`${row}${from + i}`, (0.1 + 1.3 + i * 2.6) * u, 5.05 * u);
    for (let i = 0; i < n; i += 1) { const x = (1.4 + i * 2.6) * u; const g = ctx.createRadialGradient(x, 2.6 * u, 2, x, 2.6 * u, u * 0.6); g.addColorStop(0, "rgba(10,8,14,0.5)"); g.addColorStop(1, "rgba(10,8,14,0)"); ctx.fillStyle = g; ctx.fillRect(x - u, 1.6 * u, 2 * u, 2 * u); ctx.fillStyle = "rgba(246,214,110,0.92)"; }
  } });
  for (let i = 0; i < n; i += 1) p.box(1.7, 0.13, 0.2, { at: [(i - (n - 1) / 2) * 2.6, 0.07, -2.25], color: 0xc8c4c0, mat: "satin", bevel: 0.05 });
});

/** Valet stand: counter, keys on hooks behind, umbrella rack and a brass lamp. 4.4 wide. */
defineProp("valetDesk", (p) => {
  p.block(4.4, 0.96, 0.66, { at: [0, 0, 0.6], color: 0x5a1a2a, mat: "lacquer", bevel: 0.05 });
  for (let i = 0; i < 5; i += 1) p.box(0.72, 0.6, 0.03, { at: [-1.74 + i * 0.87, 0.5, 0.94], color: 0x7a2438, mat: "gloss", bevel: 0.012 });
  p.box(4.54, 0.08, 0.86, { at: [0, 1, 0.62], color: 0x15101a, mat: "lacquer", bevel: 0.03 }); p.box(4.4, 0.025, 0.02, { at: [0, 0.93, 0.965], color: 0xffc46a, mat: "glow", boost: 1.7, bevel: 0 }); p.cyl(0.03, 0.03, 4.2, { at: [0, 0.16, 1.02], rot: [0, 0, HALF], color: PAL.gold, mat: "metal", seg: 10 });
  p.block(4.4, 2.6, 0.16, { at: [0, 0, -0.95], color: 0x3a2418, mat: "satin", bevel: 0.03 }); p.box(4, 1.5, 0.04, { at: [0, 1.4, -0.85], color: 0x7a5434, mat: "satin", bevel: 0.01 });
  for (let r = 0; r < 4; r += 1) for (let i = 0; i < 16; i += 1) {
    const x = -1.86 + i * 0.248; const y = 1.98 - r * 0.36; p.sphere(0.018, { at: [x, y, -0.81], color: PAL.gold, mat: "metal", seg: 5 });
    if ((i * 7 + r * 5) % 9 > 1) { p.box(0.075, 0.1, 0.03, { at: [x, y - 0.17, -0.8], color: [0xb3263e, 0x2f5ea8, 0xf2ead8, 0xe2ac4a, 0x17141c][(i + r * 3) % 5], bevel: 0 }); p.box(0.02, 0.1, 0.015, { at: [x, y - 0.07, -0.8], color: 0xd8d4d0, mat: "metal", bevel: 0 }); }
  }
  p.box(2.5, 0.52, 0.12, { at: [0, 2.72, -0.86], color: 0x1c1018, mat: "gloss", bevel: 0.04 }); p.picture(2.3, 0.42, { key: "valet-sign", at: [0, 2.72, -0.79], res: 256, boost: 1.5, draw: lettering(["VALET PARKING"], { bg: "#1c1018" }) });
  p.group({ at: [1.7, 1.04, 0.6] }, () => { p.cyl(0.11, 0.13, 0.04, { at: [0, 0.02, 0], color: PAL.gold, mat: "metal", seg: 14 }); p.post(0.015, 0.34, { color: PAL.gold, mat: "metal", seg: 6 }); p.cyl(0.1, 0.19, 0.18, { at: [0, 0.4, 0], color: 0xffd08a, mat: "glow", boost: 1.3, seg: 16 }); p.halo({ at: [0, 0.38, 0], color: 0xffb860, size: 1.5, alpha: 0.3 }); });
  p.box(0.5, 0.03, 0.36, { at: [-0.6, 1.06, 0.62], rot: [0, 0.1, 0], color: 0xf4ead4, bevel: 0 }); p.box(0.44, 0.012, 0.3, { at: [-0.6, 1.08, 0.62], rot: [0, 0.1, 0], color: 0x2f5ea8, bevel: 0 });
  p.sphere(0.07, { at: [0.3, 1.09, 0.7], color: PAL.gold, mat: "metal", seg: 12, to: 1.6 }); for (let i = 0; i < 5; i += 1) p.box(0.08, 0.012, 0.16, { at: [0.9 + i * 0.09, 1.05, 0.7], rot: [0, i * 0.3, 0], color: [0xf2ead8, 0xe2ac4a][i % 2], bevel: 0 });
  p.light({ at: [0, 2.95, 1.1], color: 0xffcf8a, intensity: 6, distance: 6, halo: 2.6, haloAlpha: 0.14 });
});

/** Battered sit-down driving cabinet: STRIP DRIVE. Player side is +Z. */
defineProp("stripDriveCabinet", (p) => {
  const body = 0x2a1a5a;
  p.extrude([[-0.62, 0], [0.5, 0], [0.5, 0.72], [0.2, 0.92], [0.02, 1.62], [0.24, 1.74], [0.24, 2.06], [-0.62, 2.06]], 1.06, { rot: [0, -HALF, 0], color: body, mat: "gloss", bevel: 0.03 });
  p.mirror((s) => { p.extrude([[-0.62, 0.05], [0.46, 0.05], [0.46, 0.7], [0.16, 0.9], [-0.02, 1.62], [0.2, 1.76], [0.2, 2.02], [-0.62, 2.02]], 0.02, { at: [s * 0.57, 0, 0], rot: [0, -HALF, 0], color: 0xe0409a, mat: "gloss" }); p.tube([[s * 0.585, 0.7, 0.5], [s * 0.585, 0.92, 0.22], [s * 0.585, 1.62, 0.04], [s * 0.585, 1.74, 0.26], [s * 0.585, 2.06, 0.26]], 0.018, { color: 0x5ae0e8, mat: "glow", boost: 1.7, tension: 0.05 }); });
  p.picture(0.9, 0.68, { key: "strip-drive-screen", at: [0, 1.27, 0.15], rot: [-0.25, 0, 0], res: 384, boost: 1.3, draw: (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h * 0.5); g.addColorStop(0, "#1a1050"); g.addColorStop(1, "#ff7a6a"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h * 0.5); ctx.fillStyle = "#ffd98a"; ctx.beginPath(); ctx.arc(w / 2, h * 0.46, h * 0.17, 0, 7); ctx.fill();
    for (let i = 0; i < 14; i += 1) { const bh = h * (0.1 + hash2(i, 2, 5) * 0.2); ctx.fillStyle = i % 2 ? "#3a1a5a" : "#5a2a6a"; ctx.fillRect(i * w / 14, h * 0.5 - bh, w / 15, bh); }
    ctx.fillStyle = "#c98a4a"; ctx.fillRect(0, h * 0.5, w, h * 0.5); ctx.fillStyle = "#2a2834"; ctx.beginPath(); ctx.moveTo(w * 0.47, h * 0.5); ctx.lineTo(w * 0.53, h * 0.5); ctx.lineTo(w * 0.95, h); ctx.lineTo(w * 0.05, h); ctx.fill();
    ctx.fillStyle = "#fff4c8"; for (let i = 0; i < 5; i += 1) { const y = 0.53 + i * i * 0.028; ctx.fillRect(w * (0.5 - 0.004 * (i + 1)), h * y, w * 0.008 * (i + 1), h * 0.018 * (i + 1)); }
    ctx.fillStyle = "#e02a4a"; ctx.beginPath(); ctx.roundRect(w * 0.39, h * 0.78, w * 0.22, h * 0.12, 8); ctx.fill(); ctx.fillStyle = "#1a2030"; ctx.fillRect(w * 0.43, h * 0.73, w * 0.14, h * 0.07); ctx.fillStyle = "#ffe27a"; ctx.fillRect(w * 0.4, h * 0.82, w * 0.04, h * 0.03); ctx.fillRect(w * 0.56, h * 0.82, w * 0.04, h * 0.03);
    ctx.fillStyle = "#fff"; ctx.font = `800 ${h * 0.075}px ${FONT_UI}`; ctx.fillText("SCORE 04710", w * 0.04, h * 0.1); ctx.textAlign = "right"; ctx.fillText("TIME 32", w * 0.96, h * 0.1);
  } });
  p.picture(1, 0.27, { key: "strip-drive-marquee", at: [0, 1.9, 0.28], res: 256, boost: 1.6, draw: (ctx, w, h) => { const g = ctx.createLinearGradient(0, 0, w, 0); g.addColorStop(0, "#e0409a"); g.addColorStop(1, "#ff8a3a"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.fillStyle = "#fffbe0"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `${h * 0.72}px ${FONT_SCRIPT}`; ctx.fillText("Strip Drive", w / 2, h * 0.52); } });
  p.group({ at: [0, 0.94, 0.42], rot: [-0.55, 0, 0] }, () => { p.torus(0.19, 0.03, { color: 0x17141c, mat: "satin", seg: 22 }); for (const a of [0, 2.1, 4.2]) p.box(0.035, 0.18, 0.02, { at: [Math.sin(a) * 0.09, Math.cos(a) * 0.09, 0], rot: [0, 0, -a], color: 0xc8c4c4, mat: "metal", bevel: 0 }); p.cyl(0.05, 0.05, 0.05, { rot: [HALF, 0, 0], color: 0xe02a4a, mat: "gloss", seg: 12 }); });
  p.group({ at: [0, 0, 1.15] }, () => { p.block(0.72, 0.12, 0.95, { color: body, mat: "gloss", bevel: 0.03 }); p.box(0.56, 0.2, 0.52, { at: [0, 0.4, 0], color: 0xb3263e, mat: "satin", bevel: 0.07 }); p.box(0.56, 0.7, 0.16, { at: [0, 0.76, 0.28], rot: [0.16, 0, 0], color: 0xb3263e, mat: "satin", bevel: 0.07 }); p.block(0.3, 0.24, 0.4, { at: [0, 0.1, 0.02], color: 0x17141c }); });
  p.halo({ at: [0, 1.5, 0.6], color: 0xff7ac0, size: 3, alpha: 0.24, flicker: 0.12 });
}, { solid: [1.2, 2.2] });

/** The Row F coupe: flat tyres, dust, and a cover somebody gave up on. */
defineProp("rowFCoupe", (p) => {
  car(p, { kind: "coupe", c: 0x6d6a62, mat: "matte", lamps: false });
  p.group({ rot: [0, -HALF, 0] }, () => {
    const cloth = { color: 0xb8a684, mat: "fabric" };
    p.extrude([[-2.12, 0.42], [-2.1, 0.9], [-1.3, 0.98], [-0.72, 1.36], [0.02, 1.38], [0.16, 1.3], [0.1, 0.62], [-0.3, 0.52], [-0.9, 0.7], [-1.5, 0.46]], 1.86, { ...cloth, bevel: 0.05 });
    for (let i = 0; i < 6; i += 1) p.mirror((s) => p.tube([[-1.9 + i * 0.36, 0.98 + (i > 2 ? 0.28 : 0.02), s * 0.86], [-1.88 + i * 0.36, 0.76, s * 0.985], [-1.84 + i * 0.37, 0.52 + (i % 2) * 0.1, s * 0.99]], 0.035, { color: i % 2 ? 0xa89472 : 0xc6b592, mat: "fabric", steps: 8 }));
    p.tube([[0.12, 0.6, 0.98], [0.2, 0.95, 0.96], [0.16, 1.4, 0.7], [0.24, 1.42, 0], [0.16, 1.4, -0.7], [0.2, 0.95, -0.96], [0.12, 0.6, -0.98]], 0.06, { color: 0xc6b592, mat: "fabric", steps: 30 });
    p.box(0.02, 0.16, 0.24, { at: [2.09, 0.42, -0.5], rot: [0, 0, 0.1], color: 0x2f5ea8, bevel: 0 });
    p.box(0.26, 0.012, 0.18, { at: [0.66, 1.0, 0.36], rot: [0, 0.3, -0.62], color: 0xfff2b0, bevel: 0 });
    for (let i = 0; i < 3; i += 1) p.box(0.3, 0.008, 0.03, { at: [1.28, 0.86 - i * 0.004, -0.3 + i * 0.09], rot: [0, 0.3 * i, -0.08], color: 0x9a968a, bevel: 0 });
  });
  p.halo({ at: [0.3, 1.5, 0.8], color: 0xffd9a0, size: 2, alpha: 0.12 });
});

/** Ramp barrier: ticket post, striped arm that lifts and drops. Arm runs along +X. */
defineProp("rampGate", (p, { w = 3 }) => {
  p.block(0.5, 0.12, 0.9, { color: 0xc8c4c0, bevel: 0.03 }); p.block(0.36, 1.05, 0.46, { at: [0, 0.1, 0], color: 0xf2b51d, mat: "gloss", bevel: 0.05 });
  p.box(0.24, 0.2, 0.02, { at: [0, 0.86, 0.24], color: 0x5ae0a0, mat: "glow", boost: 1.3, bevel: 0 }); p.box(0.2, 0.04, 0.03, { at: [0, 0.62, 0.24], color: 0x17141c, bevel: 0 }); p.sphere(0.08, { at: [0, 1.2, 0], color: 0xff5a3a, mat: "glow", boost: 1.6, seg: 10 });
  p.move({ at: [0, 0.98, 0.3] }, (m) => { const n = 8; for (let i = 0; i < n; i += 1) m.box(w / n, 0.12, 0.06, { at: [0.1 + ((i + 0.5) / n) * w, 0, 0], color: i % 2 ? 0xd2342c : 0xf4ead4, mat: "gloss", bevel: 0 }); m.cyl(0.14, 0.14, 0.1, { rot: [HALF, 0, 0], color: 0x3a3840, mat: "metal", seg: 12 }); }, (o, t) => { o.rotation.z = 1.2 + Math.max(-0.7, Math.min(0.2, Math.sin(t * 0.5) * 0.9)) * 0.9; });
});

/** One very tired golf cart. */
defineProp("golfCart", (p) => {
  p.group({ rot: [0, -HALF, 0] }, () => {
    p.box(2.3, 0.16, 1.1, { at: [0, 0.36, 0], color: 0x2a2830, bevel: 0.04 }); p.box(0.62, 0.42, 1.12, { at: [0.86, 0.62, 0], color: 0xe8dcc0, mat: "gloss", bevel: 0.14, seg: 3 }); p.box(0.9, 0.36, 1.1, { at: [-0.55, 0.58, 0], color: 0xe8dcc0, mat: "gloss", bevel: 0.08 });
    p.box(0.56, 0.12, 1, { at: [-0.3, 0.82, 0], color: 0x2f7d6a, mat: "satin", bevel: 0.05 }); p.box(0.12, 0.44, 1, { at: [-0.62, 1.06, 0], rot: [0, 0, 0.14], color: 0x2f7d6a, mat: "satin", bevel: 0.05 });
    p.mirror((s) => { for (const x of [-0.82, 0.86]) p.group({ at: [x, 0.24, s * 0.5], rot: [HALF, 0, 0] }, () => { p.cyl(0.24, 0.24, 0.2, { color: 0x17141c, seg: 16 }); p.cyl(0.12, 0.12, 0.22, { color: 0xd8d4d0, mat: "metal", seg: 12 }); }); p.tube([[0.66, 0.8, s * 0.5], [0.42, 1.78, s * 0.5]], 0.022, { color: 0xd8d4d0, mat: "metal", steps: 1 }); p.tube([[-0.8, 0.74, s * 0.5], [-0.74, 1.78, s * 0.5]], 0.022, { color: 0xd8d4d0, mat: "metal", steps: 1 }); p.sphere(0.08, { at: [1.17, 0.68, s * 0.34], color: 0xfff0cc, mat: "glow", boost: 1.2, seg: 8 }); });
    p.box(1.5, 0.07, 1.24, { at: [-0.16, 1.82, 0], rot: [0, 0, 0.025], color: 0xf2ead8, mat: "gloss", bevel: 0.03 }); for (let i = 0; i < 9; i += 1) p.cyl(0.075, 0.075, 0.02, { at: [-0.86 + i * 0.176, 1.77 + i * 0.004, 0.62], rot: [HALF, 0, 0], color: i % 2 ? 0x2f7d6a : 0xf2ead8, mat: "fabric", seg: 8 });
    p.torus(0.15, 0.02, { at: [0.36, 1.02, -0.24], rot: [0, HALF, 0.5], color: 0x17141c, seg: 16 });
  });
});

/** Traffic cones, a tyre stack and a tool trolley: garage clutter picked by `kind`. */
defineProp("garageClutter", (p, { kind = "cones" }) => {
  if (kind === "cones") for (const [x, z] of [[-0.35, 0], [0.3, 0.12], [0, -0.4]]) { p.block(0.36, 0.04, 0.36, { at: [x, 0, z], color: 0xe0602a, bevel: 0.01 }); p.cyl(0.035, 0.14, 0.52, { at: [x, 0.3, z], color: 0xf0682a, mat: "satin", seg: 14 }); for (const y of [0.24, 0.4]) p.cyl(0.118 - y * 0.16, 0.13 - y * 0.16, 0.08, { at: [x, y, z], color: 0xf4ead4, seg: 14 }); }
  if (kind === "tyres") for (const [x, z, n] of [[-0.36, 0, 4], [0.4, 0.06, 2]]) for (let i = 0; i < n; i += 1) p.torus(0.25, 0.115, { at: [x + (i % 2) * 0.04, 0.12 + i * 0.22, z], rot: [HALF, 0, 0], color: 0x1c1a20, mat: "satin", seg: 20 });
  if (kind === "tools") { p.block(1, 0.86, 0.5, { at: [0, 0.1, 0], color: 0xc8281e, mat: "gloss", bevel: 0.03 }); for (let i = 0; i < 4; i += 1) { p.box(0.92, 0.16, 0.02, { at: [0, 0.24 + i * 0.2, 0.255], color: 0xe03a2c, mat: "gloss", bevel: 0 }); p.box(0.6, 0.03, 0.03, { at: [0, 0.29 + i * 0.2, 0.275], color: 0xd8d4d0, mat: "metal", bevel: 0 }); } for (let i = 0; i < 6; i += 1) p.box(0.04, 0.02, 0.26, { at: [-0.36 + i * 0.13, 0.98, 0], rot: [0, i * 0.4, 0], color: 0xd8d4d0, mat: "metal", bevel: 0 }); p.block(0.24, 0.2, 0.16, { at: [0.32, 0.97, 0], color: 0x2f5ea8, mat: "gloss", bevel: 0.02 }); }
  if (kind === "charger") { p.block(0.5, 1.6, 0.34, { color: 0xf2ead8, mat: "gloss", bevel: 0.08 }); p.box(0.34, 0.3, 0.02, { at: [0, 1.24, 0.175], color: 0x4af0a0, mat: "glow", boost: 1.2, bevel: 0 }); p.box(0.4, 0.05, 0.02, { at: [0, 0.98, 0.175], color: 0x2fb6b4, mat: "glow", boost: 1.5, bevel: 0 }); p.tube([[0.2, 0.9, 0.16], [0.42, 0.5, 0.32], [0.32, 0.16, 0.36], [0.05, 0.4, 0.3], [-0.12, 0.8, 0.2]], 0.026, { color: 0x17141c }); p.halo({ at: [0, 1.2, 0.3], color: 0x4af0a0, size: 1.4, alpha: 0.24 }); }
});

/** Bell-cart stacked with cases. */
defineProp("stripLuggage", (p) => {
  p.box(1.5, 0.08, 0.8, { at: [0, 0.26, 0], color: 0x6a1a2c, mat: "fabric", bevel: 0.02 }); p.mirror((s) => { for (const z of [-0.3, 0.3]) p.sphere(0.1, { at: [s * 0.6, 0.1, z], color: 0x17141c, seg: 8 }); p.tube([[s * 0.68, 0.28, -0.34], [s * 0.68, 1.5, -0.34], [s * 0.4, 1.86, 0], [s * 0.68, 1.5, 0.34], [s * 0.68, 0.28, 0.34]], 0.03, { color: PAL.gold, mat: "metal" }); });
  p.cyl(0.03, 0.03, 0.86, { at: [0, 1.84, 0], rot: [0, 0, HALF], color: PAL.gold, mat: "metal", seg: 8 });
  for (const [x, y, w, h, c] of [[-0.28, 0.3, 0.7, 0.36, 0x2f5ea8], [0.38, 0.3, 0.5, 0.6, 0x7a4a28], [-0.26, 0.67, 0.58, 0.3, 0xe2ac4a]]) { p.block(w, h, 0.56, { at: [x, y, 0], color: c, mat: "gloss", bevel: 0.05 }); p.box(w + 0.01, 0.04, 0.57, { at: [x, y + h * 0.5, 0], color: PAL.goldDeep, mat: "metal", bevel: 0 }); p.box(0.18, 0.04, 0.04, { at: [x, y + h + 0.03, 0], color: 0x17141c, bevel: 0.01 }); }
});

/** Painted arrow and lettering for a drive lane, pointing at +Z. */
defineProp("laneArrow", (p, { text = "" }) => {
  p.grounding = 0; p.shadow = false;
  p.picture(1.8, 3.2, { key: `lane-${text}`, at: [0, 0.02, 0], rot: [-HALF, 0, 0], res: 256, lit: true, transparent: true, finish: { roughness: 0.7 }, draw: (ctx, w, h) => {
    ctx.fillStyle = "rgba(244,236,214,0.9)"; ctx.beginPath(); for (const [x, y] of [[0.42, 0.02], [0.58, 0.02], [0.58, 0.4], [0.85, 0.4], [0.5, 0.66], [0.15, 0.4], [0.42, 0.4]]) ctx.lineTo(x * w, y * h); ctx.fill();
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `800 ${w * 0.3}px ${FONT_UI}`; ctx.fillText(text, w / 2, h * 0.86, w * 0.96);
  } });
});

/** Ceiling services along a wall: duct, sprinkler main and hangers, `w` long. Hang it with `y`. */
defineProp("garagePipes", (p, { w = 24 }) => {
  p.grounding = 0;
  p.box(w, 0.34, 0.42, { color: 0xa8aab2, mat: "brushed", bevel: 0.03 });
  for (let i = 0; i <= w / 2; i += 1) p.box(0.06, 0.4, 0.48, { at: [-w / 2 + i * 2, 0, 0], color: 0x7a7c86, mat: "metal", bevel: 0 });
  p.cyl(0.07, 0.07, w, { at: [0, -0.06, 0.4], rot: [0, 0, HALF], color: 0xc8281e, mat: "gloss", seg: 10 });
  for (let i = 0; i < w / 4; i += 1) { p.cyl(0.1, 0.1, 0.16, { at: [-w / 2 + 2 + i * 4, -0.06, 0.4], rot: [0, 0, HALF], color: 0xe8c04a, mat: "metal", seg: 10 }); p.cyl(0.02, 0.05, 0.14, { at: [-w / 2 + 2 + i * 4, -0.2, 0.4], color: PAL.gold, mat: "metal", seg: 8 }); }
});
