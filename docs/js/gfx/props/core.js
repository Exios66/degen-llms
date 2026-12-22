/** Architecture and planting every room uses. Also the style reference for new props. */
import { FONT_DISPLAY, PAL, css, defineProp } from "../kit.js";

/** Framed opening set into a wall; the room beyond glows. */
/** The lit corridor seen through a doorway: arches receding to a warm glow. */
function drawHallway(ctx, w, h, tint) {
  ctx.fillStyle = "#3a1d16"; ctx.fillRect(0, 0, w, h);
  const cx = w / 2;
  const cy = h * 0.52;
  for (let i = 0; i < 6; i += 1) {
    const k = 0.94 * 0.74 ** i;
    ctx.globalAlpha = 0.2 + i * 0.1;
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.moveTo(cx - (w / 2) * k, cy + (h / 2) * k);
    ctx.lineTo(cx - (w / 2) * k, cy - (h / 2) * k * 0.7);
    ctx.quadraticCurveTo(cx, cy - (h / 2) * k * 1.25, cx + (w / 2) * k, cy - (h / 2) * k * 0.7);
    ctx.lineTo(cx + (w / 2) * k, cy + (h / 2) * k);
    ctx.fill();
  }
  ctx.globalAlpha = 0.8;
  ctx.fillStyle = "#6d1626";
  ctx.beginPath(); ctx.moveTo(w * 0.2, h); ctx.lineTo(w * 0.8, h); ctx.lineTo(cx + w * 0.06, h * 0.6); ctx.lineTo(cx - w * 0.06, h * 0.6); ctx.fill();
  ctx.globalAlpha = 1;
}

defineProp("doorway", (p, { c = PAL.goldLight, gate = false }) => {
  p.grounding = 0.15;
  p.picture(1.5, 2.3, {
    key: `doorhall-${c}`, at: [0, 1.17, 0.03], boost: 0.85, res: 128, draw: (ctx, w, h) => drawHallway(ctx, w, h, css(c)),
  });
  p.mirror((s) => {
    p.block(0.2, 2.5, 0.24, { at: [s * 0.86, 0, 0.1], color: PAL.goldDeep, grad: PAL.gold, mat: "metal", bevel: 0.03 });
    p.block(0.3, 0.16, 0.34, { at: [s * 0.86, 0, 0.12], color: PAL.gold, mat: "metal" });
    p.box(0.05, 2.1, 0.04, { at: [s * 0.72, 1.12, 0.1], color: c, mat: "glow", boost: 1.35, bevel: 0 });
  });
  p.box(2.1, 0.3, 0.34, { at: [0, 2.54, 0.12], color: PAL.gold, mat: "metal", bevel: 0.05 });
  p.box(1.4, 0.05, 0.05, { at: [0, 2.32, 0.12], color: c, mat: "glow", boost: 1.35, bevel: 0 });
  p.extrude([[-0.42, 0], [0.42, 0], [0, 0.26]], 0.16, { at: [0, 2.69, 0.12], color: PAL.goldLight, mat: "metal", bevel: 0.02 });
  if (gate) {
    p.mirror((s) => {
      p.post(0.13, 0.05, { at: [s * 1.02, 0, 0.75], color: PAL.goldDeep, mat: "metal" });
      p.post(0.032, 0.9, { at: [s * 1.02, 0.04, 0.75], color: PAL.gold, mat: "metal" });
      p.sphere(0.06, { at: [s * 1.02, 0.97, 0.75], color: PAL.goldLight, mat: "metal" });
      p.tube([[s * 1.02, 0.86, 0.75], [s * 0.95, 0.66, 0.5], [s * 0.88, 0.82, 0.2]], 0.034, { color: PAL.crimson, mat: "fabric" });
    });
  }
  p.light({ at: [0, 1.5, 0.9], color: c, intensity: 2.8, distance: 5, halo: 2.4, haloAlpha: 0.13 });
});

defineProp("sconce", (p, { c = 0xffc27a }) => {
  p.grounding = 0;
  p.box(0.12, 0.34, 0.05, { at: [0, 0, 0.03], color: PAL.gold, mat: "metal", bevel: 0.03 });
  p.lathe([[0.05, -0.1], [0.13, 0.14], [0.14, 0.16]], { at: [0, 0.02, 0.14], color: c, mat: "glow", boost: 1.5, seg: 16 });
  p.halo({ at: [0, 0.16, 0.2], color: c, size: 1.9, alpha: 0.3 });
});

/** Tiered crystal chandelier. `y` is its hanging height, so place it with `y`. */
defineProp("chandelier", (p, { r = 1.2, tiers = 3, c = 0xffdca0, drop = 1.4 }) => {
  p.grounding = 0;
  p.shadow = false;
  p.post(0.025, drop, { at: [0, 0.35, 0], color: PAL.gold, mat: "metal" });
  for (let t = 0; t < tiers; t += 1) {
    const rr = r * (1 - t / (tiers + 0.35));
    const y = -t * 0.3;
    p.torus(rr, 0.035, { at: [0, y, 0], rot: [Math.PI / 2, 0, 0], color: PAL.gold, mat: "metal", seg: 40 });
    const n = Math.round(rr * 16);
    p.radial(n, rr, (i) => {
      const len = 0.16 + (i % 3) * 0.06;
      p.cone(0.026, len, { at: [0, y - len / 2 - 0.03, 0], rot: [Math.PI, 0, 0], color: 0xfff4dc, mat: "glow", boost: i % 2 ? 1.5 : 0.9, seg: 6 });
    });
    p.radial(Math.max(5, Math.round(rr * 7)), rr * 0.98, () => {
      p.post(0.022, 0.13, { at: [0, y + 0.02, 0], color: 0xfff6e6 });
      p.sphere(0.042, { at: [0, y + 0.19, 0], scale: [0.8, 1.4, 0.8], color: c, mat: "glow", boost: 2.4, seg: 8 });
    });
  }
  p.sphere(0.15, { at: [0, -tiers * 0.3 + 0.02, 0], color: 0xfff4dc, mat: "glow", boost: 1.3, seg: 14 });
  p.light({ at: [0, -0.5, 0], color: c, intensity: 16, distance: 9, halo: r * 4.4, haloAlpha: 0.34 });
});

function fronds(p, { n, len, y, droop = 0.75, width = 0.17, seed = 0 }) {
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2 + p.rand() * 0.35 + seed;
    const lift = 0.35 + p.rand() * 0.55;
    p.group({ at: [0, y, 0], rot: [0, a, 0] }, () => {
      const steps = 6;
      let py = 0; let pz = 0; let pitch = lift;
      for (let s = 0; s < steps; s += 1) {
        const seg = len / steps;
        const w = width * Math.sin(((s + 0.9) / (steps + 0.7)) * Math.PI) + 0.02;
        const cz = pz + (Math.cos(pitch) * seg) / 2; const cy = py + (Math.sin(pitch) * seg) / 2;
        p.mirror((side) => p.box(w, 0.012, seg * 1.12, {
          at: [side * w * 0.42, cy, cz], rot: [-pitch, 0, side * -0.42], bevel: 0,
          color: s % 2 ? PAL.leaf : PAL.leafLight, grad: PAL.leafDark, mat: "leaf",
        }));
        pz += Math.cos(pitch) * seg; py += Math.sin(pitch) * seg; pitch -= droop / steps * 2.2;
      }
    });
  }
}

/** Royal palm. Trunk height `h`; `lit` wraps it in fairy lights. */
defineProp("palm", (p, { h = 3.6, lit = false }) => {
  const segs = Math.round(h * 4);
  const lean = 0.05;
  for (let i = 0; i < segs; i += 1) {
    const t = i / segs;
    const r = 0.13 - t * 0.045 + (i === 0 ? 0.05 : 0);
    p.cyl(r * 0.9, r * 1.1, h / segs + 0.012, { at: [Math.sin(t * 1.8) * lean * h, (i + 0.5) * (h / segs), 0], color: i % 2 ? 0x8d6a48 : 0x7a5a3c, mat: "matte", seg: 10 });
    if (lit && i > 1) p.torus(r + 0.012, 0.011, { at: [Math.sin(t * 1.8) * lean * h, (i + 0.5) * (h / segs), 0], rot: [Math.PI / 2 + 0.2, 0, 0], color: 0xffd48a, mat: "glow", boost: 1.7, seg: 14, tubeSeg: 4 });
  }
  const x = Math.sin(1.8) * lean * h;
  p.group({ at: [x, 0, 0] }, () => {
    p.sphere(0.14, { at: [0, h, 0], color: 0x8a7a44, mat: "matte" });
    fronds(p, { n: 11, len: 1.65, y: h + 0.05 });
    fronds(p, { n: 7, len: 1.25, y: h + 0.12, droop: 0.5, seed: 0.3 });
  });
  if (lit) p.halo({ at: [0, h * 0.55, 0], color: 0xffc070, size: 2.6, alpha: 0.2 });
});

/** Indoor planter with broad tropical leaves. `kind`: "palm" | "fern" | "flowers". */
defineProp("planter", (p, { kind = "palm", c = 0x1a1420, w = 0.8 }) => {
  p.lathe([[0.001, 0], [w * 0.36, 0], [w * 0.42, 0.06], [w * 0.5, 0.46], [w * 0.52, 0.5], [w * 0.45, 0.5], [w * 0.43, 0.44], [0.001, 0.44]], { color: c, mat: "lacquer", seg: 26 });
  p.torus(w * 0.505, 0.02, { at: [0, 0.5, 0], rot: [Math.PI / 2, 0, 0], color: PAL.gold, mat: "metal" });
  p.cyl(w * 0.44, w * 0.44, 0.02, { at: [0, 0.45, 0], color: 0x2c1c14, mat: "matte" });
  if (kind === "palm") { p.post(0.035, 0.5, { at: [0, 0.4, 0], color: 0x7a5a3c, mat: "matte" }); fronds(p, { n: 9, len: 0.95, y: 0.85, width: 0.13 }); fronds(p, { n: 6, len: 0.7, y: 0.95, width: 0.11, droop: 0.4, seed: 0.4 }); }
  if (kind === "fern") { fronds(p, { n: 13, len: 0.62, y: 0.46, width: 0.1, droop: 0.9 }); fronds(p, { n: 8, len: 0.5, y: 0.5, width: 0.09, droop: 0.5, seed: 0.3 }); }
  if (kind === "flowers") {
    for (let i = 0; i < 9; i += 1) p.blobby(0.13, { at: [(p.rand() - 0.5) * w * 0.8, 0.52 + p.rand() * 0.1, (p.rand() - 0.5) * w * 0.8], color: PAL.leaf, grad: PAL.leafLight, mat: "leaf" });
    const tones = [0xff8fb0, 0xffd27a, 0xf4f0ff, 0xf25c8a];
    for (let i = 0; i < 26; i += 1) {
      const a = p.rand() * 6.28; const r = Math.sqrt(p.rand()) * w * 0.48;
      p.sphere(0.045, { at: [Math.cos(a) * r, 0.62 + p.rand() * 0.16 - r * 0.2, Math.sin(a) * r], scale: [1, 0.7, 1], color: tones[i % 4], seg: 8 });
    }
  }
});

/** Velvet rope between two brass posts; `n` posts one tile apart along X. */
defineProp("rope", (p, { n = 2, c = PAL.crimson }) => {
  for (let i = 0; i < n; i += 1) {
    const x = i - (n - 1) / 2;
    p.lathe([[0.001, 0], [0.17, 0], [0.17, 0.03], [0.05, 0.07], [0.028, 0.1], [0.028, 0.88], [0.05, 0.9], [0.05, 0.94], [0.001, 0.99]], { at: [x, 0, 0], color: PAL.gold, mat: "metal", seg: 18 });
    if (i < n - 1) p.tube([[x, 0.84, 0], [x + 0.25, 0.63, 0], [x + 0.5, 0.56, 0], [x + 0.75, 0.63, 0], [x + 1, 0.84, 0]], 0.036, { color: c, mat: "fabric", steps: 16, seg: 8 });
  }
});

/** Round cocktail table with a candle. */
defineProp("cocktailTable", (p, { c = 0x1a1420, drink = true }) => {
  p.lathe([[0.001, 0], [0.25, 0], [0.26, 0.025], [0.05, 0.07], [0.035, 0.12], [0.035, 0.66], [0.1, 0.7], [0.001, 0.7]], { color: PAL.gold, mat: "metal" });
  p.cyl(0.4, 0.4, 0.045, { at: [0, 0.72, 0], color: c, mat: "lacquer", seg: 32 });
  p.torus(0.4, 0.015, { at: [0, 0.72, 0], rot: [Math.PI / 2, 0, 0], color: PAL.gold, mat: "metal" });
  p.cyl(0.05, 0.045, 0.1, { at: [0, 0.79, 0], color: 0xffb45a, mat: "glow", boost: 1.5, seg: 12 });
  p.halo({ at: [0, 0.86, 0], color: 0xffa050, size: 0.95, alpha: 0.4, flicker: 0.12 });
  if (drink) p.group({ at: [0.2, 0.745, 0.08] }, () => {
    p.cyl(0.05, 0.006, 0.07, { at: [0, 0.13, 0], color: 0xff7a9a, mat: "gloss", seg: 14 });
    p.post(0.006, 0.09, { color: 0xffffff, mat: "gloss" }); p.cyl(0.035, 0.035, 0.006, { at: [0, 0.003, 0], color: 0xffffff, mat: "gloss" });
  });
});

/** Padded bar stool. Seat height 0.62. */
defineProp("stool", (p, { c = PAL.wine, back = true }) => {
  p.lathe([[0.001, 0], [0.21, 0], [0.21, 0.02], [0.05, 0.05], [0.03, 0.1], [0.03, 0.52], [0.001, 0.52]], { color: PAL.gold, mat: "metal", seg: 18 });
  p.torus(0.15, 0.014, { at: [0, 0.2, 0], rot: [Math.PI / 2, 0, 0], color: PAL.gold, mat: "metal", seg: 20 });
  p.cyl(0.21, 0.19, 0.09, { at: [0, 0.57, 0], color: c, mat: "satin", seg: 22 });
  p.torus(0.2, 0.03, { at: [0, 0.6, 0], rot: [Math.PI / 2, 0, 0], color: c, mat: "satin", seg: 22 });
  if (back) p.group({ at: [0, 0.6, 0] }, () => p.torus(0.2, 0.045, { at: [0, 0.18, 0], rot: [Math.PI / 2, 0, Math.PI + 0.35], arc: Math.PI - 0.7, scale: [1, 1, 3], color: c, mat: "satin" }));
});

/** Buttoned lounge chair; `w` 1 for a chair, 2 or more for a sofa. */
defineProp("sofa", (p, { w = 2, c = PAL.wine, trim = PAL.gold }) => {
  const d = 0.8;
  p.mirror((s) => { for (const z of [-0.28, 0.28]) p.post(0.03, 0.12, { at: [s * (w / 2 - 0.12), 0, z], color: trim, mat: "metal" }); });
  p.box(w - 0.06, 0.2, d, { at: [0, 0.22, 0], color: c, mat: "satin", bevel: 0.05 });
  const seats = Math.max(1, Math.round(w / 0.9));
  for (let i = 0; i < seats; i += 1) {
    const sw = (w - 0.34) / seats;
    p.box(sw - 0.02, 0.16, d - 0.24, { at: [-(w - 0.34) / 2 + sw * (i + 0.5), 0.39, 0.06], color: c, mat: "satin", bevel: 0.06, seg: 3 });
  }
  p.box(w - 0.1, 0.56, 0.2, { at: [0, 0.55, -d / 2 + 0.12], rot: [-0.1, 0, 0], color: c, mat: "satin", bevel: 0.08, seg: 3 });
  p.mirror((s) => p.capsule(0.09, d - 0.2, { at: [s * (w / 2 - 0.09), 0.5, 0], rot: [Math.PI / 2, 0, 0], color: c, mat: "satin" }));
  const cols = Math.round(w * 4);
  for (let i = 0; i < cols; i += 1) for (let r = 0; r < 2; r += 1) {
    p.sphere(0.016, { at: [-(w - 0.4) / 2 + ((i + (r ? 0.5 : 0)) / cols) * (w - 0.3), 0.58 + r * 0.14, -d / 2 + 0.235 - r * 0.012], color: trim, mat: "metal", seg: 6 });
  }
});

/**
 * Bar counter section, `w` tiles wide, customers on +Z. `shelf` adds the lit
 * back bar behind it (needs 1 more tile of depth to the north).
 */
defineProp("bar", (p, { w = 3, c = PAL.walnut, top = 0x15101a, glow = 0xffa64a, shelf = false }) => {
  p.block(w, 0.86, 0.56, { at: [0, 0, 0], color: c, mat: "satin", bevel: 0.03 });
  const n = Math.max(1, Math.round(w / 0.75));
  for (let i = 0; i < n; i += 1) {
    const pw = w / n;
    p.box(pw - 0.12, 0.52, 0.03, { at: [-w / 2 + pw * (i + 0.5), 0.46, 0.285], color: c, grad: 0x7a4c2c, mat: "gloss", bevel: 0.012 });
  }
  p.box(w + 0.1, 0.07, 0.78, { at: [0, 0.93, 0.04], color: top, mat: "lacquer", bevel: 0.025 });
  p.box(w, 0.02, 0.02, { at: [0, 0.85, 0.36], color: glow, mat: "glow", boost: 2, bevel: 0 });
  p.cyl(0.026, 0.026, w - 0.1, { at: [0, 0.16, 0.42], rot: [0, 0, Math.PI / 2], color: PAL.gold, mat: "metal", seg: 10 });
  const glasses = Math.round(w * 1.4);
  for (let i = 0; i < glasses; i += 1) {
    const x = -w / 2 + 0.3 + p.rand() * (w - 0.6);
    p.cyl(0.038, 0.032, 0.12, { at: [x, 1.03, 0.1 + p.rand() * 0.2], color: [0xffb65a, 0xff6f8a, 0xf6ecd6, 0x7ad8c8][i % 4], mat: "gloss", seg: 10 });
  }
  if (shelf) p.group({ at: [0, 0, -1.12] }, () => backBar(p, w, glow));
});

export function backBar(p, w, glow) {
  p.block(w, 2.45, 0.2, { at: [0, 0, -0.18], color: 0x1c1018, mat: "satin", bevel: 0.02 });
  p.box(w - 0.2, 1.5, 0.02, { at: [0, 1.55, -0.07], color: glow, grad: 0x6a2a1a, mat: "glow", boost: 0.55, bevel: 0 });
  p.block(w, 0.8, 0.36, { at: [0, 0, 0], color: 0x2c1810, mat: "gloss", bevel: 0.02 });
  const tones = [0xd8792a, 0x3f8a58, 0xf0e2c0, 0x8a2a3a, 0x3a6fb0, 0xe8b84a, 0x6a3a1a];
  for (let s = 0; s < 3; s += 1) {
    const y = 0.84 + s * 0.52;
    if (s) p.box(w - 0.1, 0.035, 0.24, { at: [0, y - 0.02, 0.02], color: PAL.gold, mat: "metal", bevel: 0.008 });
    const n = Math.round(w * 6.5);
    for (let i = 0; i < n; i += 1) {
      const x = -w / 2 + 0.14 + (i / n) * (w - 0.2); const h = 0.2 + p.rand() * 0.12; const color = tones[Math.floor(p.rand() * tones.length)];
      p.cyl(0.04, 0.043, h, { at: [x, y + h / 2, 0.03], color, mat: "gloss", seg: 9 }); p.cyl(0.013, 0.02, 0.1, { at: [x, y + h + 0.04, 0.03], color, mat: "gloss", seg: 7 });
    }
  }
  p.box(w + 0.1, 0.14, 0.34, { at: [0, 2.5, -0.08], color: PAL.gold, mat: "metal", bevel: 0.03 });
  p.light({ at: [0, 1.7, 0.7], color: glow, intensity: 7, distance: 6, halo: w * 1.3, haloAlpha: 0.2 });
}

/** Flat screen or LED wall. `draw` is chosen by `art` so data stays plain. */
const SCREEN_ART = {
  odds: (ctx, w, h) => {
    ctx.fillStyle = "#06121c"; ctx.fillRect(0, 0, w, h);
    const rows = 8;
    for (let i = 0; i < rows; i += 1) {
      const y = (i + 0.5) * (h / rows);
      ctx.fillStyle = i % 2 ? "rgba(70,150,190,0.12)" : "transparent"; ctx.fillRect(0, i * (h / rows), w, h / rows);
      ctx.font = `600 ${h / rows * 0.5}px "Figtree Variable", sans-serif`; ctx.textBaseline = "middle";
      ctx.fillStyle = "#e8f6ff"; ctx.fillText(["RAIDERS", "CHIEFS", "KNIGHTS", "KINGS", "ACES", "LIBERTY", "UNLV", "RENO"][i], w * 0.05, y);
      ctx.fillStyle = i % 2 ? "#ff8a7a" : "#7af0b0"; ctx.fillText(["+3.5", "-3.5", "-1.5", "+1.5", "-7", "+7", "+110", "-130"][i], w * 0.52, y);
      ctx.fillStyle = "#ffd98a"; ctx.fillText(["-110", "-110", "+165", "-190", "-108", "-112", "O 54", "U 54"][i], w * 0.76, y);
    }
  },
  race: (ctx, w, h) => {
    ctx.fillStyle = "#2f7d44"; ctx.fillRect(0, 0, w, h); ctx.fillStyle = "#b98a56"; ctx.fillRect(0, h * 0.45, w, h * 0.4);
    ctx.fillStyle = "#8ec4ea"; ctx.fillRect(0, 0, w, h * 0.3);
    for (let i = 0; i < 5; i += 1) { const x = w * (0.16 + i * 0.16); const y = h * (0.56 + (i % 2) * 0.12); ctx.fillStyle = ["#4a2c1a", "#1c1518", "#8a5a30", "#d8c8b0", "#5e2718"][i]; ctx.beginPath(); ctx.ellipse(x, y, w * 0.05, h * 0.045, 0, 0, 7); ctx.fill(); ctx.fillRect(x + w * 0.035, y - h * 0.1, w * 0.022, h * 0.09); ctx.fillStyle = ["#ff5a5a", "#ffd24a", "#5ad0ff", "#ff8ad0", "#8aff9a"][i]; ctx.beginPath(); ctx.arc(x, y - h * 0.08, w * 0.02, 0, 7); ctx.fill(); }
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.strokeRect(0, h * 0.44, w, 1); ctx.strokeRect(0, h * 0.86, w, 1);
  },
  gold: (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#3a1028"); g.addColorStop(1, "#7a2a3a"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#ffd98a"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `${h * 0.3}px ${FONT_DISPLAY}`; ctx.fillText("MANDALAY", w / 2, h * 0.42, w * 0.86); ctx.font = `${h * 0.14}px ${FONT_DISPLAY}`; ctx.fillText("BAY", w / 2, h * 0.7);
  },
};
export function defineScreenArt(name, draw) { SCREEN_ART[name] = draw; }

defineProp("screen", (p, { w = 2, h = 1.1, art = "odds", y = 1.7, stand = false }) => {
  p.grounding = 0;
  p.box(w + 0.1, h + 0.1, 0.09, { at: [0, y, 0.06], color: 0x0c0a12, mat: "gloss", bevel: 0.025 });
  p.picture(w, h, { key: `screen-${art}`, at: [0, y, 0.115], res: 384, boost: 1.25, draw: SCREEN_ART[art] ?? SCREEN_ART.gold });
  if (stand) p.post(0.05, y - h / 2, { at: [0, 0, 0.05], color: PAL.charcoal, mat: "metal" });
  p.halo({ at: [0, y, 0.5], color: 0x8ad0ff, size: w * 1.5, alpha: 0.14 });
});
