/** Nightlife wing: Betty's Bar, Skyfall Lounge, the Velvet Ledger and House of Blues. */
import { RepeatWrapping } from "../../../vendor/three.bundle.js";
import { FONT_DISPLAY, FONT_SCRIPT, FONT_UI, PAL, css, defineProp, hash2 } from "../kit.js";

const HALF = Math.PI / 2;
const FLAT = [HALF, 0, 0];
const FLOOR = [-HALF, 0, 0];
const SPIRITS = [0xd8792a, 0x3f8a58, 0xe0cfa8, 0x8a2a3a, 0x3a6fb0, 0xe8b84a, 0x6a3a1a, 0x9a4aa0];

// ─── Shared pieces ─────────────────────────────────────────────────────────

/** A colour scaled darker or lighter by `k`. */
const shade = (hex, k) => [16, 8, 0].reduce((sum, bit) => sum + (Math.min(255, Math.round(((hex >> bit) & 255) * k)) << bit), 0);

/** Round-shouldered outline standing on y = 0. */
function arch(w, h, r = w / 2, n = 8) {
  const pts = [[-w / 2, 0], [w / 2, 0]];
  for (const [cx, a0] of [[w / 2 - r, 0], [r - w / 2, HALF]]) {
    for (let i = 0; i <= n; i += 1) { const a = a0 + (i / n) * HALF; pts.push([cx + Math.cos(a) * r, h - r + Math.sin(a) * r]); }
  }
  return pts;
}

/** The same outline as an open tube path, for neon. */
function archLine(w, h, r, z = 0) {
  const pts = arch(w, h, r).slice(2).map(([x, y]) => [x, y, z]);
  const k = Math.max(0.01, h - r - 0.12);
  return [[w / 2, 0, z], [w / 2, k * 0.5, z], [w / 2, k, z], ...pts, [-w / 2, k, z], [-w / 2, k * 0.5, z], [-w / 2, 0, z]];
}

/** Ring sector lying in the XZ plane, centred on -Z and open toward +Z. */
function sector(r0, r1, a, n = 22) {
  const at = (r, t) => [Math.sin(t) * r, -Math.cos(t) * r];
  const steps = Array.from({ length: n + 1 }, (_, i) => -a + (i / n) * a * 2);
  return [...steps.map((t) => at(r1, t)), ...steps.reverse().map((t) => at(r0, t))];
}

/** Extrude a floor-plan outline upward from `y`. */
const slab = (p, outline, y, h, opts) => p.extrude(outline, h, { at: [0, y + h / 2, 0], rot: FLAT, bevel: 0.02, ...opts });

/** Glass outlines on a unit-high body: [radius, share of the body], then the neck's height and the label's reach. */
const BOTTLES = [
  { side: [[0.036, 0.02], [0.04, 0.06], [0.04, 0.72], [0.034, 0.88], [0.02, 1]], neck: 0.07, tag: [0.2, 0.58] },
  { side: [[0.042, 0.02], [0.047, 0.07], [0.047, 0.66], [0.042, 0.84], [0.018, 1]], neck: 0.05, tag: [0.16, 0.56] },
  { side: [[0.034, 0.02], [0.037, 0.05], [0.037, 0.56], [0.03, 0.76], [0.017, 1]], neck: 0.085, tag: [0.12, 0.44] },
  { side: [[0.03, 0.02], [0.042, 0.08], [0.05, 0.4], [0.046, 0.62], [0.018, 1]], neck: 0.055, tag: null },
];

/** A back-bar bottle with shoulders, a neck, a capsule and a label. `h` also picks its shape. */
export function bottle(p, x, y, z, h, color, seg = 8) {
  const { side, neck, tag } = BOTTLES[Math.floor(h * 397) % BOTTLES.length];
  const top = h + neck;
  p.lathe([[0.001, 0], ...side.map(([r, k]) => [r, k * h]), [0.0135, h + 0.016], [0.0135, top]], { at: [x, y, z], color: shade(color, 0.62), grad: shade(color, 1.15), mat: "gloss", seg });
  p.cyl(0.0165, 0.0175, 0.032, { at: [x, y + top + 0.006, z], color: color === 0xe0cfa8 ? 0x1c1420 : PAL.gold, mat: "metal", seg: Math.min(seg, 10) });
  if (tag) p.cyl(side[1][0] + 0.0012, side[1][0] + 0.0012, (tag[1] - tag[0]) * h, { at: [x, y + ((tag[0] + tag[1]) / 2) * h, z], color: 0xf1e6cf, mat: "matte", seg });
}

function bottleRow(p, x0, x1, y, z, seg, gap = 0.135) {
  for (let x = x0; x <= x1; x += gap) bottle(p, x + (p.rand() - 0.5) * 0.02, y, z + (p.rand() - 0.5) * 0.04, 0.17 + p.rand() * 0.13, SPIRITS[Math.floor(p.rand() * SPIRITS.length)], seg);
}

function tumbler(p, x, y, z, color = 0xffb65a) {
  p.cyl(0.034, 0.03, 0.058, { at: [x, y + 0.041, z], color, grad: shade(color, 1.3), mat: "gloss", seg: 14 });
  p.box(0.026, 0.026, 0.026, { at: [x + 0.008, y + 0.072, z + 0.004], rot: [0.3, 0.6, 0.2], color: 0xf4fbff, mat: "gloss", bevel: 0.004 });
  p.lathe([[0.001, 0.002], [0.032, 0], [0.034, 0.012], [0.041, 0.108], [0.037, 0.108]], { at: [x, y, z], color: 0xe4f2ff, mat: "glass", seg: 16 });
}

function candle(p, x, y, z, h = 0.1) {
  p.cyl(0.036, 0.038, h, { at: [x, y + h / 2, z], color: 0xffcf8a, grad: 0xffe6b4, mat: "glow", boost: 1.1, seg: 9 });
  p.sphere(0.018, { at: [x, y + h + 0.025, z], scale: [0.8, 1.7, 0.8], color: 0xffc46a, mat: "glow", boost: 2.4, seg: 6 });
  p.halo({ at: [x, y + h + 0.05, z], color: 0xffa050, size: 0.8, alpha: 0.32, flicker: 0.12 });
}

/** Pleated curtain hanging from y = h, `w` wide. */
function drape(p, w, h, { at = [0, 0, 0], c = PAL.crimson, trim = PAL.gold, tie = 0 }) {
  p.group({ at }, () => {
    const n = Math.round(w / 0.17);
    for (let i = 0; i < n; i += 1) {
      const u = (i + 0.5) / n - 0.5; const lean = tie * (1 - (i + 0.5) / n) * 0.16;
      p.cyl(0.085, 0.115, h, { at: [u * w, h / 2, i % 2 ? 0.05 : 0], rot: [0, 0, lean], scale: [1, 1, 0.9], color: c, mat: "fabric", seg: 9 });
    }
    p.box(w, 0.07, 0.24, { at: [0, 0.06, 0.03], color: trim, mat: "metal", bevel: 0.02 });
  });
}

/** Scalloped pelmet with brass piping, hanging from y. */
function valance(p, w, y, z, c = PAL.crimson, n = Math.round(w / 1.1)) {
  const s = w / n;
  for (let i = 0; i < n; i += 1) {
    const pts = [[-s / 2, 0.16], [-s / 2, 0]];
    for (let k = 1; k < 10; k += 1) { const a = Math.PI + (k / 10) * Math.PI; pts.push([Math.cos(a) * s * 0.5, Math.sin(a) * 0.32]); }
    pts.push([s / 2, 0], [s / 2, 0.16]);
    const x = -w / 2 + s * (i + 0.5);
    p.extrude(pts, 0.1, { at: [x, y, z], color: c, mat: "fabric", bevel: 0.02 });
    p.tube(pts.slice(1, -1).map(([px, py]) => [x + px, y + py - 0.01, z + 0.07]), 0.02, { color: PAL.goldLight, mat: "metal", seg: 5 });
    p.sphere(0.05, { at: [x - s / 2, y - 0.04, z + 0.06], scale: [0.7, 1.5, 0.7], color: PAL.gold, mat: "metal", seg: 8 });
  }
  p.box(w + 0.1, 0.12, 0.24, { at: [0, y + 0.2, z], color: PAL.gold, mat: "metal", bevel: 0.03 });
}

/** Tuck-and-roll upholstery: upright padded ribs across `w`. */
function ribs(p, w, h, { at, c, c2 = c, n = Math.round(w / 0.17), r = 0.09, rot = null }) {
  p.group({ at, rot }, () => {
    for (let i = 0; i < n; i += 1) p.capsule(r, h - r * 2, { at: [-w / 2 + (i + 0.5) * (w / n), 0, 0], scale: [w / n / (r * 1.85), 1, 0.7], color: i % 2 ? c2 : c, mat: "satin", seg: 8 });
  });
}

function label(ctx, text, x, y, size, { font = FONT_DISPLAY, color = "#ffd98a", max, align = "center", weight = "" } = {}) {
  ctx.font = `${weight} ${size}px ${font}`; ctx.textAlign = align; ctx.textBaseline = "middle"; ctx.fillStyle = color; ctx.fillText(text, x, y, max);
}

/** Endless scrolling band: `span` units of artwork repeated along `w`. */
function scroller(p, w, h, { at, rot, key, draw, span = 5, speed = 0.05, boost = 1.4, res = 768 }) {
  p.move({ at, rot }, (m) => m.picture(span, h, { key: `${key}-${w}`, draw, res, boost, scale: [w / span, 1, 1] }), (o, t) => {
    const { map } = o.children[0].children[0].material;
    if (map.wrapS !== RepeatWrapping) { map.wrapS = RepeatWrapping; map.repeat.x = w / span; map.needsUpdate = true; }
    map.offset.x = (t * speed) % 1;
  });
}

const TICKS = [["VLVT", "+6.9%"], ["DEGN", "+420%"], ["MARG", "-12.4%"], ["CHIP", "+3.1%"], ["HODL", "0.0%"], ["YOLO", "-31%"], ["BUFF", "+1.9%"]];
function tickerArt(ctx, w, h) {
  ctx.fillStyle = "#0c0410"; ctx.fillRect(0, 0, w, h);
  TICKS.forEach(([sym, move], i) => {
    const x = (i + 0.5) * (w / TICKS.length); const up = !move.startsWith("-");
    label(ctx, sym, x - 4, h * 0.54, h * 0.6, { font: FONT_UI, weight: "800", color: "#ffe2a4", align: "right" });
    label(ctx, `${up ? "▲" : "▼"}${move.replace("-", "")}`, x + 2, h * 0.54, h * 0.5, { font: FONT_UI, weight: "700", color: up ? "#6af0b0" : "#ff6a8a", align: "left" });
  });
}

const GUITAR = [[0.02, 0], [0.1, 0.01], [0.17, 0.08], [0.185, 0.17], [0.15, 0.26], [0.115, 0.31], [0.125, 0.37], [0.13, 0.42], [0.09, 0.47], [0.02, 0.48]];
/** Guitar standing on its strap button, 1.15 tall. */
function guitar(p, c = PAL.crimson, { hollow = false } = {}) {
  const outline = [...GUITAR, ...[...GUITAR].reverse().map(([x, y]) => [-x, y])];
  p.extrude(outline, hollow ? 0.09 : 0.05, { color: c, mat: "lacquer", bevel: 0.012, curveSeg: 6 });
  const z = hollow ? 0.062 : 0.042;
  if (hollow) { p.cyl(0.05, 0.05, 0.008, { at: [0, 0.28, z - 0.002], rot: FLAT, color: 0x120a08, seg: 14 }); p.torus(0.054, 0.008, { at: [0, 0.28, z], color: PAL.cream, seg: 16, tubeSeg: 5 }); } else {
    p.box(0.16, 0.2, 0.01, { at: [0.045, 0.2, z - 0.006], rot: [0, 0, -0.35], color: PAL.cream, mat: "gloss", bevel: 0 });
    for (const y of [0.2, 0.31]) p.box(0.09, 0.028, 0.018, { at: [0, y, z], color: 0x15151c, mat: "gloss", bevel: 0 });
  }
  p.box(0.11, 0.022, 0.02, { at: [0, 0.12, z], color: PAL.chrome, mat: "metal", bevel: 0 });
  p.box(0.046, 0.56, 0.03, { at: [0, 0.72, z - 0.012], color: 0x3a1c10, mat: "gloss", bevel: 0.008 });
  p.box(0.03, 0.72, 0.004, { at: [0, 0.62, z + 0.006], color: 0xd8dce4, mat: "metal", bevel: 0 });
  p.box(0.085, 0.16, 0.026, { at: [0, 1.06, z - 0.02], rot: [-0.18, 0, 0], color: c, mat: "lacquer", bevel: 0.01 });
}

/** Stage microphone on a round base. */
function mic(p, h = 1.35) {
  p.cyl(0.15, 0.17, 0.03, { at: [0, 0.015, 0], color: 0x15151c, mat: "gloss", seg: 18 });
  p.post(0.012, h, { color: PAL.chrome, mat: "metal", seg: 8 });
  p.group({ at: [0, h, 0.01], rot: [0.5, 0, 0] }, () => { p.cyl(0.03, 0.02, 0.16, { color: 0x1c1c24, mat: "satin", seg: 10 }); p.sphere(0.048, { at: [0, 0.11, 0], color: PAL.chrome, mat: "brushed", seg: 12 }); });
}

// ─── Floors and rugs ───────────────────────────────────────────────────────

/** Glossy checkerboard laid over the floor, `n` squares per tile. */
defineProp("checkerFloor", (p, { w = 12, d = 8, a = 0x17121c, b = 0xe8d8c4, n = 1.5 }) => {
  p.grounding = 0; p.shadow = false;
  p.picture(w, d, { key: `checker-${w}-${d}-${a}-${b}-${n}`, at: [0, 0.018, 0], rot: FLOOR, res: 960, lit: true, finish: { roughness: 0.26, envMapIntensity: 0.9 }, draw: (ctx, cw, ch) => {
    const s = cw / (w * n);
    for (let y = 0; y < d * n; y += 1) for (let x = 0; x < w * n; x += 1) {
      ctx.fillStyle = css((x + y) % 2 ? a : b); ctx.fillRect(x * s, y * s, s + 1, s + 1);
      ctx.fillStyle = `rgba(20,8,20,${hash2(x, y, 3) * 0.14})`; ctx.fillRect(x * s, y * s, s + 1, s + 1);
    }
    ctx.strokeStyle = "rgba(20,10,20,0.35)"; ctx.lineWidth = 1.5;
    for (let i = 0; i <= w * n; i += 1) { ctx.beginPath(); ctx.moveTo(i * s, 0); ctx.lineTo(i * s, ch); ctx.moveTo(0, i * s); ctx.lineTo(cw, i * s); ctx.stroke(); }
  } });
  p.mirror((s) => { p.box(w + 0.1, 0.03, 0.06, { at: [0, 0.012, s * (d / 2)], color: 0x8a2a50, bevel: 0 }); p.box(0.06, 0.03, d + 0.1, { at: [s * (w / 2), 0.012, 0], color: 0x8a2a50, bevel: 0 }); });
});

/** Woven rug: lobed medallion on a latticed field. `round` drops the corners. */
defineProp("loungeRug", (p, { w = 4, d = 3, c = 0x7a1c30, c2 = 0xd9a24a, c3 = 0x15323c, round = false }) => {
  p.grounding = 0; p.shadow = false;
  p.picture(w, round ? w : d, { key: `rug-${w}-${d}-${c}-${c2}-${c3}-${round}`, at: [0, 0.022, 0], rot: FLOOR, res: 640, lit: true, transparent: round, finish: { roughness: 1 }, draw: (ctx, cw, ch) => {
    const cx = cw / 2; const cy = ch / 2; const u = cw / w;
    const fill = (color, path) => { ctx.fillStyle = color; ctx.beginPath(); path(); ctx.fill(); };
    const lobes = (x, y, rx, ry, n, color) => fill(color, () => { for (let i = 0; i <= 120; i += 1) { const a = (i / 120) * Math.PI * 2; const k = 0.88 + 0.12 * Math.abs(Math.cos(a * n / 2)); ctx.lineTo(x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k); } });
    const petal = (x, y, a, r, color) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); fill(color, () => ctx.ellipse(0, -r * 0.6, r * 0.2, r * 0.4, 0, 0, 7)); ctx.restore(); };
    const sprig = (x, y, r) => { for (let i = 0; i < 6; i += 1) petal(x, y, (i / 6) * Math.PI * 2, r, css(i % 2 ? c2 : 0xe8d8b8, 0.8)); fill(css(c3), () => ctx.arc(x, y, r * 0.22, 0, 7)); };
    if (round) fill(css(c3), () => ctx.arc(cx, cy, cx, 0, 7)); else { ctx.fillStyle = css(c3); ctx.fillRect(0, 0, cw, ch); }
    ctx.save(); ctx.beginPath();
    if (round) ctx.arc(cx, cy, cx - u * 0.42, 0, 7); else ctx.rect(u * 0.42, u * 0.42, cw - u * 0.84, ch - u * 0.84);
    ctx.fillStyle = css(c); ctx.fill(); ctx.strokeStyle = css(c2); ctx.lineWidth = u * 0.045; ctx.stroke(); ctx.clip();
    ctx.lineWidth = u * 0.012; ctx.strokeStyle = css(c2, 0.35); const g = u * 0.52;
    for (let i = -20; i < 40; i += 1) { ctx.beginPath(); ctx.moveTo(i * g, 0); ctx.lineTo(i * g + ch, ch); ctx.moveTo(i * g, 0); ctx.lineTo(i * g - ch, ch); ctx.stroke(); }
    for (let r = 0; r * g < ch * 2; r += 1) for (let k = 0; k * g < cw + g; k += 1) sprig((k + (r % 2) / 2) * g, r * g * 0.5, u * 0.07);
    if (!round) for (const [x, y] of [[0, 0], [cw, 0], [0, ch], [cw, ch]]) { lobes(x, y, u * 1.35, u * 1.2, 12, css(c2)); lobes(x, y, u * 1.28, u * 1.13, 12, css(c3)); lobes(x, y, u * 0.86, u * 0.78, 12, css(c)); }
    ctx.restore();
    const rx = round ? cx * 0.6 : Math.min(cw * 0.3, ch * 0.44); const ry = round ? rx : ch * 0.29;
    [[1, c2], [0.95, c3], [0.74, c2], [0.71, c], [0.36, c2], [0.32, c3]].forEach(([k, col]) => lobes(cx, cy, rx * k, ry * k, 16, css(col)));
    for (let i = 0; i < 16; i += 1) { const a = (i / 16) * Math.PI * 2; sprig(cx + Math.cos(a) * rx * 0.78, cy + Math.sin(a) * ry * 0.78, u * 0.09); }
    for (let i = 0; i < 12; i += 1) { const a = (i / 12) * Math.PI * 2; ctx.save(); ctx.translate(cx, cy); ctx.scale(1, ry / rx); petal(0, 0, a, rx * 0.64, css(i % 2 ? c2 : 0xe8d8b8, 0.85)); ctx.restore(); }
    sprig(cx, cy, rx * 0.24);
    const along = (n, at) => { for (let i = 0; i < n; i += 1) { const [x, y] = at((i + 0.5) / n); sprig(x, y, u * 0.12); } };
    if (round) along(Math.round(w * 6), (t) => [cx + Math.cos(t * 6.2832) * (cx - u * 0.21), cy + Math.sin(t * 6.2832) * (cx - u * 0.21)]);
    else for (const m of [u * 0.21, ch - u * 0.21]) { along(Math.round(w * 2.6), (t) => [t * cw, m]); along(Math.round(d * 2.6), (t) => [m === u * 0.21 ? m : cw - u * 0.21, t * ch]); }
  } });
  if (!round) p.mirror((s) => { for (let i = 0; i < d * 9; i += 1) p.box(0.1, 0.006, 0.018, { at: [s * (w / 2 + 0.05), 0.012, -d / 2 + (i + 0.5) / 9], color: 0xe0cfa8, bevel: 0 }); });
});

// ─── Neon ──────────────────────────────────────────────────────────────────

const ring = (cx, cy, r, z = 0, n = 14) => Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * Math.PI * 2) * r, cy + Math.sin((i / n) * Math.PI * 2) * r, z]);
const NEON = {
  martini: [[0x5af0e0, [[-0.42, 0.5, 0], [-0.2, 0.24, 0], [0, 0, 0], [0.2, 0.24, 0], [0.42, 0.5, 0]]], [0x5af0e0, [[-0.42, 0.5, 0], [0, 0.5, 0], [0.42, 0.5, 0]]], [0x5af0e0, [[0, 0, 0], [0, -0.28, 0], [0, -0.55, 0]]], [0x5af0e0, [[-0.24, -0.56, 0], [0, -0.52, 0], [0.24, -0.56, 0]]], [0x9aff6a, ring(0.08, 0.34, 0.08), true], [0xff5a8a, [[0.0, 0.28, 0], [0.16, 0.44, 0], [0.34, 0.66, 0]]]],
  heart: [[0xff4a80, [[0, -0.45, 0], [-0.3, -0.12, 0], [-0.46, 0.14, 0], [-0.36, 0.38, 0], [-0.14, 0.38, 0], [0, 0.2, 0], [0.14, 0.38, 0], [0.36, 0.38, 0], [0.46, 0.14, 0], [0.3, -0.12, 0]], true]],
  eightball: [[0xf6f0ff, ring(0, 0, 0.46), true], [0x5af0e0, ring(0, 0.1, 0.1), true], [0x5af0e0, ring(0, -0.12, 0.13), true]],
  star: [[0xffc24a, Array.from({ length: 11 }, (_, i) => { const a = HALF + (i / 10) * Math.PI * 2; const r = i % 2 ? 0.2 : 0.5; return [Math.cos(a) * r, Math.sin(a) * r, 0]; }), false, 0.02]],
  flamingo: [[0xff6ab0, [[0.14, 0.5, 0], [0.02, 0.62, 0], [-0.12, 0.52, 0], [-0.1, 0.36, 0], [0.06, 0.22, 0], [0.04, 0.06, 0], [-0.14, 0.0, 0]]], [0xff6ab0, [[-0.14, 0, 0], [0.1, -0.1, 0], [0.38, 0.06, 0], [0.24, 0.16, 0], [0.02, 0.1, 0]]], [0xff9a5a, [[0.12, -0.08, 0], [0.1, -0.36, 0], [0.12, -0.64, 0], [0.22, -0.64, 0]]], [0xff9a5a, [[0.18, -0.06, 0], [0.32, -0.28, 0], [0.12, -0.36, 0]]], [0x5af0e0, [[-0.4, -0.66, 0], [-0.1, -0.7, 0], [0.2, -0.68, 0], [0.5, -0.7, 0]]]],
  guitar: [[0xffa24a, GUITAR.map(([x, y]) => [x * 1.7, y * 1.4 - 0.62, 0])], [0xffa24a, GUITAR.map(([x, y]) => [-x * 1.7, y * 1.4 - 0.62, 0])], [0x5ad0ff, [[0, -0.3, 0], [0, 0.1, 0], [0, 0.55, 0]]], [0xff4a80, [[-0.08, 0.56, 0], [0, 0.72, 0], [0.08, 0.56, 0]]]],
};

/** Wall neon on a dark acrylic plate. Shapes: martini, heart, eightball, star, flamingo, guitar. */
defineProp("neonSign", (p, { shape = "martini", s = 1 }) => {
  p.grounding = 0; p.shadow = false;
  p.group({ scale: s }, () => {
    p.cyl(0.78, 0.78, 0.03, { at: [0, 0, 0.03], rot: FLAT, color: 0x120a18, mat: "lacquer", seg: 40 });
    p.torus(0.78, 0.016, { at: [0, 0, 0.045], color: PAL.chrome, mat: "metal", seg: 40, tubeSeg: 5 });
    for (const [c, pts, closed = false, tension] of NEON[shape]) p.tube(pts.map(([x, y]) => [x, y, 0.1]), 0.022, { color: c, mat: "glow", boost: 2, closed, tension: tension ?? 0.5, steps: pts.length * 5 });
    p.box(0.05, 0.05, 0.5, { at: [0, 0, -0.24], color: PAL.steel, mat: "brushed", bevel: 0 });
    p.halo({ at: [0, 0, 0.3], color: NEON[shape][0][0], size: 2.4 * s, alpha: 0.26 });
  });
});

// ─── Bars ──────────────────────────────────────────────────────────────────

/**
 * Wall of lit, arched bottle niches. Back edge on z = 0, 0.55 deep; the middle
 * niche of an odd number is the tallest; `plate` keeps its top half clear for a sign;
 * `seg` rounds the bottles.
 */
defineProp("nicheBackbar", (p, { w = 11, n = 3, c = 0x2a1220, glow = 0xff8a5a, glow2 = 0x7a1c50, neon = 0xff4a90, neon2 = 0x4ae4e0, light = 6, plate = false, seg = 8 }) => {
  p.block(w, 0.92, 0.5, { at: [0, 0, 0.27], color: c, mat: "gloss", bevel: 0.03 });
  p.box(w + 0.06, 0.06, 0.58, { at: [0, 0.94, 0.29], color: 0x15101a, mat: "lacquer", bevel: 0.02 });
  p.block(w, 1.75, 0.14, { at: [0, 0.92, 0.08], color: c, mat: "satin", bevel: 0.02 });
  const mid = (n - 1) / 2; const unit = w / (n + (n % 2 ? 0.35 : 0));
  let x = -w / 2;
  for (let i = 0; i < n; i += 1) {
    const hero = n % 2 && i === mid; const nw = unit * (hero ? 1.35 : 1); const nh = hero ? 2.1 : 1.65; const cx = x + nw / 2;
    x += nw;
    p.group({ at: [cx, 0.96, 0] }, () => {
      p.extrude(arch(nw - 0.1, nh, 0.5), 0.2, { at: [0, 0, 0.14], color: c, mat: "gloss", bevel: 0.02 });
      p.extrude(arch(nw - 0.36, nh - 0.14, 0.42), 0.02, { at: [0, 0, 0.26], color: glow2, grad: glow, mat: "glow", boost: 0.62 });
      p.tube(archLine(nw - 0.24, nh - 0.08, 0.46, 0.3), 0.024, { color: hero ? neon : neon2, mat: "glow", boost: 1.9, steps: 70 });
      if (hero && plate) p.extrude(arch(nw - 0.44, 1.12, 0.38), 0.05, { at: [0, 0.86, 0.28], color: 0x1c0a18, mat: "lacquer", bevel: 0.01 });
      for (let s = 0; s < (hero && !plate ? 4 : hero ? 2 : 3); s += 1) {
        const y = s * 0.45; const half = nw / 2 - 0.3 - (y > nh - 0.75 ? 0.14 : 0);
        if (s) p.box(half * 2 + 0.16, 0.025, 0.2, { at: [0, y - 0.013, 0.34], color: PAL.gold, mat: "metal", bevel: 0 });
        bottleRow(p, -half, half, y, 0.35, seg);
      }
    });
    const doors = Math.max(2, Math.round(nw / 0.7));
    for (let k = 0; k < doors; k += 1) { const dx = cx - nw / 2 + (k + 0.5) * (nw / doors); p.box(nw / doors - 0.08, 0.66, 0.03, { at: [dx, 0.47, 0.53], color: c, grad: 0x5a2434, mat: "gloss", bevel: 0.012 }); p.sphere(0.022, { at: [dx + nw / doors / 2 - 0.12, 0.6, 0.56], color: PAL.gold, mat: "metal", seg: 8 }); }
  }
  for (let i = 0; i < Math.max(1, Math.round(w / 5)); i += 1) p.light({ at: [((i + 0.5) / Math.max(1, Math.round(w / 5)) - 0.5) * w, 2, 1], color: glow, intensity: light, distance: 6, halo: 3.4, haloAlpha: 0.12 });
}, { solid: [11, 0.6] });

/**
 * Diner-style counter with a tuck-and-roll front, `w` long, guests on +Z.
 * Taps, a cake dome and glasses sit on top.
 */
defineProp("rollBar", (p, { w = 11, c = 0xc8325e, c2 = 0xe8b8b0, top = 0x1c1420, glow = 0xff4a90, trim = PAL.chrome, taps = true, cake = false }) => {
  p.block(w, 0.96, 0.5, { color: 0x1c1018, mat: "satin", bevel: 0.1, seg: 3 });
  ribs(p, w - 0.12, 0.72, { at: [0, 0.52, 0.26], c, c2, r: 0.08 });
  p.box(w - 0.06, 0.12, 0.08, { at: [0, 0.09, 0.29], color: trim, mat: "metal", bevel: 0.02 });
  p.box(w + 0.16, 0.08, 0.82, { at: [0, 1, 0.05], color: top, mat: "lacquer", bevel: 0.035, seg: 3 });
  for (const y of [0.985, 1.015]) p.box(w + 0.2, 0.016, 0.86, { at: [0, y, 0.05], color: trim, mat: "metal", bevel: 0.006 });
  p.box(w - 0.1, 0.022, 0.022, { at: [0, 0.93, 0.4], color: glow, mat: "glow", boost: 2, bevel: 0 });
  p.cyl(0.028, 0.028, w - 0.2, { at: [0, 0.2, 0.45], rot: [0, 0, HALF], color: trim, mat: "metal", seg: 10 });
  const Y = 1.045;
  if (taps) for (const x of w > 7 ? [-w * 0.24, w * 0.24] : [0]) {
    p.block(0.1, 0.24, 0.1, { at: [x, Y, -0.1], color: trim, mat: "metal", bevel: 0.03 });
    p.box(0.72, 0.11, 0.13, { at: [x, Y + 0.28, -0.1], color: trim, mat: "metal", bevel: 0.05, seg: 3 });
    [0xe04a5a, 0xf0c24a, 0x3fb0a8, 0xf0e4cc].forEach((tone, i) => { p.cyl(0.026, 0.016, 0.18, { at: [x - 0.26 + i * 0.173, Y + 0.42, -0.06], rot: [0.15, 0, 0], color: tone, mat: "lacquer", seg: 9 }); p.cyl(0.012, 0.012, 0.08, { at: [x - 0.26 + i * 0.173, Y + 0.2, 0], color: trim, mat: "metal", seg: 6 }); });
  }
  if (cake) p.group({ at: [w * 0.4, Y, 0.05] }, () => {
    p.lathe([[0.001, 0], [0.1, 0], [0.03, 0.03], [0.03, 0.1], [0.2, 0.12], [0.2, 0.135], [0.001, 0.135]], { color: trim, mat: "metal", seg: 20 });
    p.cyl(0.15, 0.16, 0.08, { at: [0, 0.175, 0], color: 0xc8803a, seg: 18 }); p.cyl(0.13, 0.13, 0.03, { at: [0, 0.22, 0], color: 0xb02038, mat: "gloss", seg: 18 });
    p.sphere(0.19, { at: [0, 0.14, 0], to: HALF, color: 0xd8f0ff, mat: "glass" });
  });
  for (let i = 0; i < w * 1.3; i += 1) {
    const x = -w / 2 + 0.3 + p.rand() * (w - 0.6); const z = 0.12 + p.rand() * 0.18;
    if (i % 4 === 3) candle(p, x, Y, z, 0.07); else tumbler(p, x, Y, z, [0xffb65a, 0xff6f8a, 0x7ad8c8][i % 3]);
  }
}, { solid: [11, 0.9] });

// ─── Betty's Bar ───────────────────────────────────────────────────────────

function recordArt(ctx, w, h) {
  ctx.fillStyle = "#1a0a14"; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 10; i += 1) {
    const x = (i % 2) * w * 0.5 + w * 0.03; const y = Math.floor(i / 2) * h * 0.2 + h * 0.02;
    ctx.fillStyle = "#fff2d4"; ctx.fillRect(x, y, w * 0.44, h * 0.16); ctx.fillStyle = "#d83a5a"; ctx.fillRect(x, y + h * 0.065, w * 0.44, h * 0.03);
    label(ctx, ["Neon Heart", "Double Down", "Vegas Rain", "Lucky Reno", "Bust at 22", "Chip Shuffle", "Late Checkout", "Marquee Moon", "House Edge", "Last Call"][i], x + w * 0.22, y + h * 0.035, h * 0.05, { font: FONT_UI, weight: "700", color: "#3a1020", max: w * 0.4 });
  }
}

/** Bubbling arched jukebox, 1.2 wide, 1.8 high. */
defineProp("jukebox", (p) => {
  p.block(1.24, 0.14, 0.74, { color: PAL.chrome, mat: "metal", bevel: 0.04 });
  p.extrude(arch(1.16, 1.66, 0.58), 0.56, { at: [0, 0.12, 0], color: 0x7a1428, mat: "lacquer", bevel: 0.04, curveSeg: 20 });
  const line = (w, h, r, c, tube, boost) => p.tube(archLine(w, h, r, 0.33).map(([x, y, z]) => [x, y + 0.16, z]), tube, { color: c, mat: "glow", boost, steps: 80, seg: 8 });
  line(1.06, 1.56, 0.53, 0xff8a2a, 0.05, 1.3); line(0.9, 1.46, 0.45, 0xff3a78, 0.035, 1.6); line(0.79, 1.39, 0.395, 0x5af0d8, 0.022, 1.7);
  p.extrude(arch(0.72, 1.32, 0.36), 0.04, { at: [0, 0.2, 0.3], color: 0x1c0a14, mat: "lacquer" });
  p.picture(0.62, 0.36, { key: "juke-titles", at: [0, 0.98, 0.335], rot: [-0.12, 0, 0], res: 320, boost: 1.05, draw: recordArt });
  p.move({ at: [0, 1.28, 0.34] }, (m) => {
    m.cyl(0.16, 0.16, 0.012, { rot: FLAT, color: 0x0c0a10, mat: "lacquer", seg: 28 }); m.cyl(0.06, 0.06, 0.016, { rot: FLAT, color: 0xffc24a, mat: "glow", boost: 1, seg: 18 });
    m.box(0.03, 0.05, 0.018, { at: [0.03, 0, 0.002], color: 0x7a1428, bevel: 0 });
  }, (o, t) => { o.rotation.z = -t * 3; });
  // Speaker grille: a chrome sunrise over warm light.
  p.box(0.66, 0.44, 0.02, { at: [0, 0.46, 0.33], color: 0xff7a3a, grad: 0xffc45a, mat: "glow", boost: 0.8, bevel: 0 });
  for (let i = 0; i < 7; i += 1) { const a = (i / 6) * Math.PI; p.group({ at: [0, 0.27, 0.35], rot: [0, 0, a - HALF] }, () => p.box(0.026, 0.42, 0.02, { at: [0, 0.23, 0], color: PAL.chrome, mat: "metal", bevel: 0.006 })); }
  p.torus(0.08, 0.03, { at: [0, 0.27, 0.36], arc: Math.PI, color: PAL.chrome, mat: "metal", seg: 14 });
  p.box(0.7, 0.05, 0.12, { at: [0, 0.74, 0.37], rot: [0.3, 0, 0], color: PAL.chrome, mat: "metal", bevel: 0.015 });
  for (let i = 0; i < 8; i += 1) p.box(0.055, 0.025, 0.05, { at: [-0.27 + i * 0.077, 0.77, 0.385], rot: [0.3, 0, 0], color: i % 2 ? 0xfff0d0 : 0xff5a6a, mat: "glow", boost: 0.9, bevel: 0.005 });
  p.mirror((s) => p.move({ at: [s * 0.53, 0.3, 0.385] }, (m) => { for (let i = 0; i < 6; i += 1) m.sphere(0.022, { at: [i % 2 ? 0.012 : -0.012, i * 0.15, 0], color: 0xfff6c0, mat: "glow", boost: 2.2, seg: 6 }); }, (o, t) => { o.position.y = (t * 0.16) % 0.15; }));
  p.sphere(0.1, { at: [0, 1.82, 0.1], scale: [1.4, 0.6, 1], color: PAL.chrome, mat: "metal" });
  p.light({ at: [0, 1.2, 1.1], color: 0xff7a5a, intensity: 6, distance: 5, halo: 2.8, haloAlpha: 0.2 });
}, { solid: [1.3, 0.8] });

function dartArt(ctx, w) {
  const c = w / 2; const wedge = (r, i, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(c, c); ctx.arc(c, c, r * c, (i - 0.5) * Math.PI / 10 - HALF, (i + 0.5) * Math.PI / 10 - HALF); ctx.fill(); };
  ctx.fillStyle = "#17121a"; ctx.beginPath(); ctx.arc(c, c, c, 0, 7); ctx.fill();
  const nums = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
  for (let i = 0; i < 20; i += 1) {
    const ringTone = i % 2 ? "#1f9a5a" : "#d8303e"; const plain = i % 2 ? "#f0dfba" : "#1c161e";
    wedge(0.76, i, ringTone); wedge(0.7, i, plain); wedge(0.46, i, ringTone); wedge(0.4, i, plain);
    const a = i * Math.PI / 10 - HALF; label(ctx, String(nums[i]), c + Math.cos(a) * c * 0.87, c + Math.sin(a) * c * 0.87, w * 0.09, { font: FONT_UI, weight: "700", color: "#f6ead0" });
  }
  for (const [r, col] of [[0.1, "#1f9a5a"], [0.05, "#d8303e"]]) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(c, c, r * c, 0, 7); ctx.fill(); }
}

/** Dart cabinet for a wall, with a chalk score door either side and a throw mat. */
defineProp("dartCabinet", (p) => {
  p.grounding = 0;
  p.box(1.1, 1.16, 0.12, { at: [0, 1.75, 0.07], color: PAL.walnut, mat: "gloss", bevel: 0.03 });
  p.mirror((s) => {
    p.box(0.56, 1.16, 0.05, { at: [s * 0.84, 1.75, 0.16], rot: [0, s * -0.35, 0], color: PAL.walnut, mat: "gloss", bevel: 0.02 });
    p.picture(0.46, 1.04, { key: `darts-chalk-${s}`, at: [s * 0.832, 1.75, 0.19], rot: [0, s * -0.35, 0], res: 128, lit: true, draw: (ctx, w, h) => {
      ctx.fillStyle = "#1c2a28"; ctx.fillRect(0, 0, w, h); label(ctx, s < 0 ? "HOME" : "AWAY", w / 2, h * 0.08, h * 0.08, { color: "#f4f0dc" });
      (s < 0 ? ["501", "441", "380", "299", "180"] : ["501", "498", "495", "490", "help"]).forEach((v, i) => label(ctx, v, w / 2, h * (0.22 + i * 0.15), h * 0.1, { font: FONT_SCRIPT, color: "#f4f0dc" }));
    } });
  });
  p.picture(0.98, 0.98, { key: "dartboard", at: [0, 1.75, 0.14], res: 320, lit: true, transparent: true, draw: dartArt });
  for (const [x, y] of [[0.02, 1.78], [0.09, 1.7], [-0.2, 1.92]]) { p.cyl(0.008, 0.008, 0.18, { at: [x, y, 0.23], rot: FLAT, color: PAL.gold, mat: "metal", seg: 6 }); p.cone(0.035, 0.08, { at: [x, y, 0.33], rot: [-HALF, 0, 0], color: 0xff4a80, seg: 4 }); }
  p.box(0.7, 0.05, 0.12, { at: [0, 2.44, 0.3], color: PAL.gold, mat: "metal", bevel: 0.02 }); p.box(0.62, 0.02, 0.08, { at: [0, 2.41, 0.3], color: 0xffe2a8, mat: "glow", boost: 1.6, bevel: 0 });
  p.box(0.9, 0.02, 2.3, { at: [0, 0.012, 1.3], color: 0x1c161e, mat: "fabric", bevel: 0 });
  p.box(0.9, 0.025, 0.07, { at: [0, 0.018, 2.2], color: 0xffc24a, mat: "glow", boost: 1.1, bevel: 0 });
  p.halo({ at: [0, 2.2, 0.5], color: 0xffd9a0, size: 1.8, alpha: 0.24 });
});

/** Pool table, 2.8 × 1.6, long side along X, balls just broken. */
defineProp("poolTable", (p, { felt = 0x127a72 }) => {
  p.mirror((s) => p.mirror((t) => p.lathe([[0.001, 0], [0.1, 0], [0.12, 0.05], [0.07, 0.16], [0.13, 0.46], [0.15, 0.62], [0.001, 0.62]], { at: [s * 1.1, 0, t * 0.52], color: PAL.mahogany, mat: "gloss", seg: 14 })));
  p.box(2.7, 0.22, 1.5, { at: [0, 0.68, 0], color: PAL.mahogany, mat: "gloss", bevel: 0.05 });
  p.box(2.44, 0.04, 1.24, { at: [0, 0.8, 0], color: felt, mat: "fabric", bevel: 0 });
  p.mirror((s) => {
    p.box(2.8, 0.1, 0.18, { at: [0, 0.83, s * 0.71], color: PAL.mahogany, mat: "lacquer", bevel: 0.04 }); p.box(0.18, 0.1, 1.6, { at: [s * 1.31, 0.83, 0], color: PAL.mahogany, mat: "lacquer", bevel: 0.04 });
    p.box(2.3, 0.06, 0.06, { at: [0, 0.84, s * 0.6], color: felt, mat: "fabric", bevel: 0.015 }); p.box(0.06, 0.06, 1.08, { at: [s * 1.2, 0.84, 0], color: felt, mat: "fabric", bevel: 0.015 });
    for (const x of [-1.21, 0, 1.21]) { p.cyl(0.085, 0.085, 0.02, { at: [x, 0.878, s * (x ? 0.61 : 0.65)], color: 0x08060a, seg: 16 }); p.torus(0.088, 0.016, { at: [x, 0.882, s * (x ? 0.61 : 0.65)], rot: FLAT, color: PAL.gold, mat: "metal", seg: 18, tubeSeg: 6 }); }
    for (const x of [-0.9, -0.6, -0.3, 0.3, 0.6, 0.9]) p.cyl(0.013, 0.013, 0.006, { at: [x, 0.883, s * 0.72], color: PAL.cream, mat: "gloss", seg: 8 });
  });
  const tones = [0xf0c22a, 0x2a5ac0, 0xd83a3a, 0x6a3a9a, 0xe8752a, 0x1f8a4a, 0x7a2030, 0x15121a];
  for (let i = 0; i < 13; i += 1) {
    const x = 0.45 + (p.rand() - 0.5) * 1.2; const z = (p.rand() - 0.5) * 0.98;
    p.sphere(0.042, { at: [x, 0.862, z], color: tones[i % 8], mat: "lacquer", seg: 10 });
  }
  p.sphere(0.042, { at: [-0.62, 0.862, 0.08], color: 0xfffaf0, mat: "lacquer", seg: 10 });
  p.cyl(0.009, 0.018, 1.45, { at: [-1.1, 0.95, 0.28], rot: [0, 0.38, HALF - 0.05], color: 0xd8a868, mat: "gloss", seg: 8 });
  p.box(0.05, 0.04, 0.05, { at: [0.9, 0.9, 0.72], color: 0x3a8ad8, mat: "matte", bevel: 0.008 });
  p.light({ at: [0, 3, 0.4], color: 0xffe0b0, intensity: 9, distance: 6, halo: 0 });
}, { solid: [2.8, 1.6] });

/** Diner booth against a wall on -X: two benches face each other across a table. */
defineProp("dinerBooth", (p, { c = 0xc8325e, c2 = 0xe8c8b8 }) => {
  p.mirror((s) => p.group({ at: [0, 0, s * 1.02], rot: [0, s > 0 ? Math.PI : 0, 0] }, () => {
    p.block(1.9, 0.34, 0.56, { at: [0, 0, 0.02], color: 0x1c1018, mat: "gloss", bevel: 0.03 });
    p.box(1.9, 0.04, 0.58, { at: [0, 0.06, 0.03], color: PAL.chrome, mat: "metal", bevel: 0.012 });
    p.box(1.88, 0.15, 0.56, { at: [0, 0.4, 0.04], color: c, mat: "satin", bevel: 0.06, seg: 3 });
    p.block(1.92, 1.02, 0.12, { at: [0, 0, -0.28], color: c, mat: "satin", bevel: 0.05 });
    ribs(p, 1.84, 0.56, { at: [0, 0.76, -0.2], c, c2, r: 0.075, n: 9 });
    p.box(1.94, 0.05, 0.16, { at: [0, 1.03, -0.27], color: PAL.chrome, mat: "metal", bevel: 0.02 });
  }));
  p.post(0.05, 0.7, { at: [-0.1, 0, 0], color: PAL.chrome, mat: "metal" }); p.cyl(0.24, 0.27, 0.04, { at: [-0.1, 0.02, 0], color: PAL.chrome, mat: "metal" });
  p.box(1.7, 0.05, 0.78, { at: [-0.08, 0.74, 0], color: 0xe8dccb, mat: "gloss", bevel: 0.02 }); p.box(1.74, 0.03, 0.82, { at: [-0.08, 0.735, 0], color: PAL.chrome, mat: "metal", bevel: 0.01 });
  p.group({ at: [-0.72, 0.765, 0] }, () => {
    p.box(0.12, 0.2, 0.3, { at: [0, 0.1, 0], color: PAL.chrome, mat: "metal", bevel: 0.03 }); p.box(0.02, 0.14, 0.24, { at: [0.065, 0.1, 0], color: 0xffa24a, mat: "glow", boost: 1.1, bevel: 0 });
    p.cyl(0.03, 0.03, 0.14, { at: [0.12, 0.07, 0.24], color: 0xd8303e, mat: "gloss", seg: 9 }); p.cyl(0.03, 0.03, 0.14, { at: [0.12, 0.07, -0.24], color: 0xf0c22a, mat: "gloss", seg: 9 });
  });
  for (const [x, z, tone] of [[0.3, 0.2, 0xffa8c0], [0.05, -0.2, 0x7a4a2a]]) { p.cyl(0.055, 0.035, 0.18, { at: [x, 0.86, z], color: tone, mat: "gloss", seg: 12 }); p.sphere(0.055, { at: [x, 0.96, z], scale: [1, 0.7, 1], color: 0xfff4e8, seg: 10 }); p.sphere(0.018, { at: [x, 1.01, z], color: 0xd8202e, mat: "gloss", seg: 7 }); }
}, { solid: [1.9, 2.6] });

function pinballArt(kind) {
  const [a, b, c] = kind === "reef" ? ["#063a5a", "#2ac0c8", "#ffb45a"] : kind === "ranch" ? ["#5a1a10", "#e8822a", "#ffe08a"] : ["#2a0a50", "#d040b0", "#6af0e0"];
  return {
    back: (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 16; i += 1) { ctx.save(); ctx.translate(w / 2, h * 0.95); ctx.rotate(-HALF + ((i - 7.5) / 8) * HALF); ctx.fillStyle = i % 2 ? c : "transparent"; ctx.globalAlpha = 0.4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w, -w * 0.06); ctx.lineTo(w, w * 0.06); ctx.fill(); ctx.restore(); }
      label(ctx, kind === "reef" ? "Shark Tilt" : kind === "ranch" ? "High Noon" : "Degen Ball", w / 2, h * 0.42, h * 0.32, { font: FONT_SCRIPT, color: "#fff6d8", max: w * 0.9 }); label(ctx, "1,337,420", w / 2, h * 0.84, h * 0.17, { font: FONT_UI, weight: "800", color: "#ffd24a" });
    },
    field: (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, b); g.addColorStop(1, a); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = c; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(w / 2, h * 0.3, w * 0.4, Math.PI, 0); ctx.lineTo(w * 0.9, h * 0.8); ctx.stroke();
      [[0.32, 0.25], [0.66, 0.25], [0.5, 0.4]].forEach(([x, y], i) => { ctx.fillStyle = ["#ff5a7a", "#ffd24a", "#6af0e0"][i]; ctx.beginPath(); ctx.arc(w * x, h * y, w * 0.11, 0, 7); ctx.fill(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(w * x, h * y, w * 0.05, 0, 7); ctx.fill(); });
      ctx.fillStyle = "#fff6d8"; for (let i = 0; i < 9; i += 1) { ctx.beginPath(); ctx.arc(w * (0.15 + (i % 3) * 0.35), h * (0.55 + Math.floor(i / 3) * 0.09), w * 0.03, 0, 7); ctx.fill(); }
      ctx.strokeStyle = "#ff3a4a"; ctx.lineWidth = 12; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(w * 0.24, h * 0.87); ctx.lineTo(w * 0.42, h * 0.93); ctx.moveTo(w * 0.76, h * 0.87); ctx.lineTo(w * 0.58, h * 0.93); ctx.stroke();
    },
  };
}

/** Pinball table facing +Z. Kinds: neon, reef, ranch. */
defineProp("pinball", (p, { kind = "neon" }) => {
  const art = pinballArt(kind); const c = { neon: 0x7a2ab0, reef: 0x147a94, ranch: 0xb0481c }[kind];
  p.mirror((s) => { p.post(0.028, 0.6, { at: [s * 0.3, 0, 0.6], color: PAL.chrome, mat: "metal", seg: 8 }); p.post(0.028, 0.75, { at: [s * 0.3, 0, -0.5], color: PAL.chrome, mat: "metal", seg: 8 }); });
  p.group({ at: [0, 0.82, 0.04], rot: [0.1, 0, 0] }, () => {
    p.box(0.72, 0.36, 1.36, { color: c, mat: "lacquer", bevel: 0.03 });
    p.picture(0.62, 1.22, { key: `pin-field-${kind}`, at: [0, 0.186, 0], rot: FLOOR, res: 192, boost: 0.85, draw: art.field });
    p.mirror((s) => p.box(0.05, 0.05, 1.38, { at: [s * 0.345, 0.2, 0], color: PAL.chrome, mat: "metal", bevel: 0.015 }));
    p.box(0.74, 0.07, 0.07, { at: [0, 0.19, 0.67], color: PAL.chrome, mat: "metal", bevel: 0.02 });
    for (const [x, z] of [[-0.11, -0.3], [0.1, -0.3], [0, -0.12]]) { p.cyl(0.05, 0.045, 0.05, { at: [x, 0.215, z], color: 0xfff0d0, mat: "glow", boost: 1.2, seg: 12 }); }
    p.cyl(0.03, 0.03, 0.08, { at: [0.25, 0, 0.72], rot: FLAT, color: PAL.chrome, mat: "metal", seg: 10 });
  });
  p.box(0.8, 0.74, 0.24, { at: [0, 1.46, -0.56], color: c, mat: "lacquer", bevel: 0.04 });
  p.picture(0.68, 0.6, { key: `pin-back-${kind}`, at: [0, 1.47, -0.435], res: 224, boost: 1.25, draw: art.back });
  p.halo({ at: [0, 1.5, -0.1], color: c, size: 1.7, alpha: 0.24 });
}, { solid: [0.8, 1.4] });

/** The back half of a pink tail-fin convertible, reborn as a sofa. */
defineProp("tailfinSofa", (p, { c = 0xe86a9a }) => {
  p.box(2.9, 0.46, 1.16, { at: [0, 0.42, 0], color: c, mat: "lacquer", bevel: 0.14, seg: 4 });
  p.box(2.94, 0.05, 1.18, { at: [0, 0.4, 0], color: PAL.chrome, mat: "metal", bevel: 0.02 });
  p.box(1.76, 0.18, 0.86, { at: [0, 0.62, 0.12], color: 0xf0ddd0, mat: "satin", bevel: 0.07, seg: 3 });
  p.box(2, 0.6, 0.2, { at: [0, 0.86, -0.46], rot: [-0.14, 0, 0], color: 0xf0ddd0, mat: "satin", bevel: 0.08, seg: 3 });
  ribs(p, 1.8, 0.46, { at: [0, 0.9, -0.36], rot: [-0.14, 0, 0], c, c2: 0xf0ddd0, r: 0.07, n: 10 });
  p.mirror((s) => {
    p.group({ at: [s * 1.26, 0.42, 0], rot: [0, 0, s * -0.14] }, () => p.extrude([[-0.58, 0.05], [0.56, 0.05], [0.8, 0.92], [0.34, 0.56], [-0.58, 0.22]], 0.15, { rot: [0, -HALF, 0], color: c, mat: "lacquer", bevel: 0.05 }));
    p.tube([[s * 1.29, 0.7, -0.56], [s * 1.33, 1.02, 0.3], [s * 1.4, 1.39, 0.8]], 0.024, { color: PAL.chrome, mat: "metal" });
    for (const y of [0.62, 0.82]) { p.cone(0.085, 0.14, { at: [s * 1.3, y, 0.73], rot: FLAT, color: 0xff2a3a, mat: "glow", boost: 1.6, seg: 14 }); p.torus(0.09, 0.02, { at: [s * 1.3, y, 0.66], color: PAL.chrome, mat: "metal", seg: 14, tubeSeg: 6 }); }
    p.halo({ at: [s * 1.22, 0.7, 0.8], color: 0xff3a4a, size: 1, alpha: 0.35 });
    p.cyl(0.26, 0.26, 0.16, { at: [s * 1.32, 0.26, -0.12], rot: [0, 0, HALF], color: 0x14121a, mat: "satin", seg: 24 }); p.cyl(0.18, 0.18, 0.18, { at: [s * 1.33, 0.26, -0.12], rot: [0, 0, HALF], color: 0xf6ecdc, mat: "gloss", seg: 20 }); p.cyl(0.1, 0.12, 0.2, { at: [s * 1.33, 0.26, -0.12], rot: [0, 0, HALF], color: PAL.chrome, mat: "metal", seg: 16 });
    p.sphere(0.14, { at: [s * 1, 0.24, 0.62], scale: [1.5, 0.8, 0.8], color: PAL.chrome, mat: "metal" });
  });
  p.box(2.3, 0.13, 0.14, { at: [0, 0.24, 0.6], color: PAL.chrome, mat: "metal", bevel: 0.05, seg: 3 });
  p.picture(0.5, 0.17, { key: "plate-betty", at: [0, 0.4, 0.6], res: 128, boost: 0.8, draw: (ctx, w, h) => { ctx.fillStyle = "#f6e8c8"; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = "#1f7a80"; ctx.lineWidth = 5; ctx.strokeRect(3, 3, w - 6, h - 6); label(ctx, "BETTY 64", w / 2, h * 0.55, h * 0.6, { font: FONT_UI, weight: "800", color: "#1f5a80" }); } });
}, { solid: [2.9, 1.2] });

/** Long shuffleboard table, 4.6 × 0.9, pucks mid-game. */
defineProp("shuffleboard", (p, { w = 4.6 }) => {
  for (const x of [-1.6, 0, 1.6]) p.lathe([[0.001, 0], [0.24, 0], [0.24, 0.05], [0.09, 0.14], [0.08, 0.48], [0.2, 0.6], [0.001, 0.6]], { at: [x, 0, 0], color: PAL.mahogany, mat: "gloss", seg: 16 });
  p.box(w, 0.24, 0.9, { at: [0, 0.7, 0], color: PAL.mahogany, mat: "gloss", bevel: 0.05 }); p.mirror((s) => { p.box(w + 0.04, 0.1, 0.09, { at: [0, 0.85, s * 0.42], color: 0x7a2036, mat: "satin", bevel: 0.035 }); p.box(0.09, 0.1, 0.92, { at: [s * w / 2, 0.85, 0], color: 0x7a2036, mat: "satin", bevel: 0.035 }); });
  p.picture(w - 0.3, 0.6, { key: "shuffle-lane", at: [0, 0.836, 0], rot: FLOOR, res: 768, lit: true, finish: { roughness: 0.12 }, draw: (ctx, cw, h) => {
    for (let i = 0; i < 9; i += 1) { ctx.fillStyle = ["#d8a868", "#e2b678", "#cf9c5a"][i % 3]; ctx.fillRect(0, (i / 9) * h, cw, h / 9 + 1); }
    ctx.strokeStyle = "#5a1c24"; ctx.lineWidth = 3; for (const s of [0, 1]) [0.07, 0.15, 0.25].forEach((x, i) => { const px = s ? cw * (1 - x) : cw * x; ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, h); ctx.stroke(); ctx.save(); ctx.translate(s ? px + cw * 0.034 : px - cw * 0.034, h / 2); ctx.rotate(s ? -HALF : HALF); label(ctx, String(3 - i), 0, 0, h * 0.42, { color: "#7a1c2c" }); ctx.restore(); });
    label(ctx, "Betty's", cw / 2, h * 0.52, h * 0.62, { font: FONT_SCRIPT, color: "#b02a4a" });
  } });
  [[-1.75, 0.1], [-1.4, -0.14], [-1.2, 0.05], [1.5, -0.08], [1.86, 0.12], [1.1, 0.16]].forEach(([x, z], i) => { p.cyl(0.055, 0.06, 0.03, { at: [x, 0.852, z], color: PAL.chrome, mat: "metal", seg: 16 }); p.cyl(0.04, 0.04, 0.02, { at: [x, 0.872, z], color: i % 2 ? 0xd8303e : 0x2a6ac0, mat: "lacquer", seg: 14 }); });
}, { solid: [4.6, 0.9] });

/** Curtained photo booth with a sample strip on its flank. */
defineProp("photoBooth", (p) => {
  p.block(2, 2.1, 1, { color: 0x1f7a80, mat: "lacquer", bevel: 0.06 }); p.mirror((s) => p.box(0.05, 2, 0.05, { at: [s * 0.97, 1.05, 0.5], color: PAL.chrome, mat: "metal", bevel: 0.02 })); p.box(2.04, 0.07, 1.04, { at: [0, 0.06, 0], color: PAL.chrome, mat: "metal", bevel: 0.02 });
  p.box(0.92, 1.78, 0.03, { at: [-0.44, 1.02, 0.5], color: 0x1a0c14, bevel: 0 }); drape(p, 0.6, 1.1, { at: [-0.62, 0.78, 0.52], c: 0xd83a5a }); p.cyl(0.2, 0.2, 0.05, { at: [-0.22, 0.5, 0.42], color: 0xc8325e, mat: "satin", seg: 18 });
  p.picture(0.72, 1.4, { key: "booth-strips", at: [0.5, 1.12, 0.508], res: 192, boost: 0.95, draw: (ctx, w, h) => { ctx.fillStyle = "#f6e8d0"; ctx.fillRect(0, 0, w, h); for (let k = 0; k < 2; k += 1) for (let i = 0; i < 4; i += 1) { const x = w * (0.08 + k * 0.47); const y = h * (0.03 + i * 0.24); ctx.fillStyle = ["#e87a9a", "#4ab0b8", "#f0b84a", "#8a6ac8"][(i + k) % 4]; ctx.fillRect(x, y, w * 0.38, h * 0.21); const cx = x + w * 0.19; const cy = y + h * 0.12; ctx.fillStyle = ["#f0c8a0", "#8a5a38", "#d8a47c"][(i * 2 + k) % 3]; ctx.beginPath(); ctx.arc(cx, cy, w * 0.09, 0, 7); ctx.fill(); ctx.fillStyle = "#1c1018"; ctx.fillRect(cx - w * 0.05, cy - h * 0.012, w * 0.03, h * 0.012); ctx.fillRect(cx + w * 0.02, cy - h * 0.012, w * 0.03, h * 0.012); ctx.beginPath(); ctx.arc(cx, cy + h * 0.012, w * 0.035, 0, Math.PI); ctx.fill(); } } });
  p.box(1.9, 0.4, 0.14, { at: [0, 2.3, 0.4], color: 0x1c0a18, mat: "lacquer", bevel: 0.04 }); p.picture(1.76, 0.32, { key: "booth-sign", at: [0, 2.3, 0.476], res: 320, boost: 1.4, transparent: true, draw: (ctx, w, h) => label(ctx, "PHOTOS 4 CHIPS", w / 2, h * 0.55, h * 0.62, { font: FONT_UI, weight: "800", color: "#ffe08a", max: w * 0.94 }) }); for (let i = 0; i < 12; i += 1) p.mirror((s) => p.sphere(0.025, { at: [-0.86 + i * 0.156, 2.3 + s * 0.17, 0.48], color: 0xfff0c0, mat: "glow", boost: 1.7, seg: 6 }));
  p.halo({ at: [0, 2.2, 0.8], color: 0xffd08a, size: 2.2, alpha: 0.2 });
}, { solid: [2, 1] });

/** Red popcorn cart under a striped canopy. */
defineProp("popcornCart", (p) => {
  p.mirror((s) => { p.torus(0.26, 0.025, { at: [s * 0.46, 0.29, 0.1], rot: [0, HALF, 0], color: PAL.gold, mat: "metal", seg: 24 }); p.group({ at: [s * 0.46, 0.29, 0.1], rot: [0, HALF, 0] }, () => { for (let i = 0; i < 4; i += 1) p.box(0.02, 0.5, 0.02, { rot: [0, 0, i * 0.785], color: PAL.gold, mat: "metal", bevel: 0 }); }); });
  p.block(0.84, 0.5, 0.6, { at: [0, 0.3, 0], color: 0xc02434, mat: "lacquer", bevel: 0.04 }); p.box(0.9, 0.05, 0.66, { at: [0, 0.82, 0], color: PAL.gold, mat: "metal", bevel: 0.015 });
  p.box(0.74, 0.6, 0.5, { at: [0, 1.15, 0], color: 0xfff0d0, mat: "glass", bevel: 0 }); for (let i = 0; i < 60; i += 1) p.blobby(0.05, { at: [(p.rand() - 0.5) * 0.62, 0.88 + p.rand() * 0.2, (p.rand() - 0.5) * 0.4], color: i % 3 ? 0xffe8a8 : 0xfff6e0, detail: 0 }); p.cyl(0.13, 0.1, 0.14, { at: [0, 1.32, 0], color: PAL.chrome, mat: "metal", seg: 16 });
  p.mirror((s) => p.mirror((t) => p.box(0.04, 0.66, 0.04, { at: [s * 0.38, 1.15, t * 0.26], color: PAL.gold, mat: "metal", bevel: 0.01 }))); for (let i = 0; i < 6; i += 1) p.box(0.155, 0.05, 0.74, { at: [-0.39 + i * 0.156, 1.52, 0], color: i % 2 ? 0xf6ead4 : 0xc02434, mat: "satin", bevel: 0.015 });
  p.halo({ at: [0, 1.15, 0.3], color: 0xffd890, size: 1.6, alpha: 0.4 });
}, { solid: [0.95, 0.7] });

// ─── Skyfall Lounge ────────────────────────────────────────────────────────

/** Desert dusk, mountains and the far city, seen from the 64th floor. */
function nightSky(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  [[0, "#050820"], [0.4, "#141a4c"], [0.62, "#4a2a66"], [0.76, "#a04a6a"], [0.84, "#e88a5a"], [1, "#2a1428"]].forEach(([k, c]) => g.addColorStop(k, c));
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i += 1) { ctx.fillStyle = `rgba(255,250,235,${0.25 + hash2(i, 1) * 0.7})`; const s = 0.7 + hash2(i, 2) * 1.5; ctx.fillRect(hash2(i, 3) * w, hash2(i, 4) ** 1.6 * h * 0.62, s, s); }
  ctx.fillStyle = "#fff4d8"; ctx.shadowColor = "#ffe8b0"; ctx.shadowBlur = 24; ctx.beginPath(); ctx.arc(w * 0.82, h * 0.24, h * 0.055, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  for (const [base, amp, col, seed] of [[0.78, 0.1, "#3a2450", 5], [0.86, 0.07, "#1c1230", 9]]) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 6) ctx.lineTo(x, h * (base - amp * (0.5 + 0.5 * Math.sin(x * 0.011 + seed) * Math.cos(x * 0.0043 * seed)) - 0.012 * hash2(Math.floor(x / 14), seed)));
    ctx.lineTo(w, h); ctx.fill();
  }
  for (let i = 0; i < 900; i += 1) { const y = h * (0.87 + hash2(i, 5) * 0.13); ctx.fillStyle = ["#ffd98a", "#ff9a6a", "#9ad8ff", "#ff7ac0"][i % 4]; ctx.globalAlpha = 0.35 + hash2(i, 6) * 0.6; ctx.fillRect(hash2(i, 7) * w, y, 1.6, 1.4); }
  ctx.globalAlpha = 1;
}

function cityGround(ctx, w, h) {
  ctx.fillStyle = "#0a0818"; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 1500; i += 1) { ctx.fillStyle = ["#ffd98a", "#ffb45a", "#8ac8ff", "#ff8ac8", "#fff0d0"][i % 5]; ctx.globalAlpha = 0.15 + hash2(i, 8) * 0.55; ctx.fillRect(Math.round(hash2(i, 9) * w / 9) * 9, hash2(i, 10) * h, 1.6, 1.6); }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#1c1428"; ctx.fillRect(0, h * 0.64, w, h * 0.2);
  ctx.fillStyle = "rgba(255,190,110,0.75)"; for (const y of [0.63, 0.84]) ctx.fillRect(0, h * y, w, 2);
  ctx.fillStyle = "rgba(255,240,210,0.6)"; for (let x = 0; x < w; x += 22) ctx.fillRect(x, h * 0.738, 11, 2);
}

/** A model hotel: dark slab, lit window rows on the faces the lounge can see. */
function hotel(p, x, z, w, h, d, { body = 0x1a1630, win = 0xffcf8a, crown = win, rows = Math.round(h / 0.11), cols = 0 }) {
  p.block(w, h, d, { at: [x, 0, z], color: body, mat: "gloss", bevel: 0 });
  for (let r = 1; r < rows; r += 1) {
    const y = (r / rows) * h;
    if (cols) for (let k = 0; k < cols; k += 1) { if (hash2(r, k, Math.round(x * 9)) > 0.34) p.box((w / cols) * 0.62, 0.045, 0.006, { at: [x - w / 2 + (k + 0.5) * (w / cols), y, z + d / 2 + 0.004], color: win, mat: "glow", boost: 0.8 + hash2(k, r) * 0.7, bevel: 0 }); }
    else p.box(w * 0.92, 0.035, 0.006, { at: [x, y, z + d / 2 + 0.004], color: win, mat: "glow", boost: 1, bevel: 0 });
  }
  p.box(w + 0.03, 0.05, d + 0.03, { at: [x, h, z], color: crown, mat: "glow", boost: 1.2, bevel: 0 }); p.box(w - 0.05, 0.07, d - 0.05, { at: [x, h, z], color: 0x0e0c1c, bevel: 0 });
}

/** Boxed skyline behind a glass wall: a model Strip on z -3 to 0, windows on z = 0. */
defineProp("skylineWindow", (p, { w = 22, h = 3.5 }) => {
  p.grounding = 0; p.shadow = false;
  p.picture(w, 4.4, { key: "skyfall-sky", at: [0, 2.2, -2.88], res: 1280, boost: 1.05, draw: nightSky });
  p.picture(w, 3, { key: "skyfall-ground", at: [0, 0.03, -1.5], rot: FLOOR, res: 1280, boost: 0.9, draw: cityGround });
  p.mirror((s) => p.box(0.06, 4.3, 3, { at: [s * (w / 2 - 0.03), 2.15, -1.5], color: 0x0a0818, bevel: 0 }));
  // Back row of anonymous towers, then the ones everyone knows.
  for (let i = 0; i < 26; i += 1) { const r = p.rand(); hotel(p, -w / 2 + 0.6 + i * ((w - 1.2) / 25), -2.5 + p.rand() * 0.2, 0.34 + p.rand() * 0.3, 0.7 + r * 1.3, 0.24, { win: [0xffcf8a, 0x9ad0ff, 0xffa87a, 0xf0e6d0][i % 4], cols: 4, rows: 7 + Math.round(r * 7) }); }
  hotel(p, -4.9, -1.75, 1, 1.75, 0.3, { body: 0x5a3a14, win: 0xffc85a, crown: 0xffe29a });
  hotel(p, 0.3, -1.85, 0.7, 2.15, 0.34, { body: 0x18243c, win: 0x8ae0ff, cols: 6 }); hotel(p, 1.15, -1.75, 0.6, 1.85, 0.34, { body: 0x18243c, win: 0xc8a8ff, cols: 5 });
  hotel(p, 4.2, -1.8, 1.7, 1.2, 0.34, { body: 0x0c3a2c, win: 0x4af0a0, crown: 0x8affc8 }); hotel(p, 9.4, -1.7, 0.9, 1.6, 0.34, { body: 0x5a1a30, win: 0xff8aa8, crown: 0xffb8c8 });
  // Black pyramid with its beam.
  p.group({ at: [-8.6, 0, -1.6] }, () => {
    p.cone(0.98, 1.25, { at: [0, 0.625, 0], rot: [0, Math.PI / 4, 0], color: 0x14121e, mat: "lacquer", seg: 4 });
    for (const [x, z] of [[-0.69, 0.69], [0.69, 0.69], [0.69, -0.69], [-0.69, -0.69]]) p.tube([[x, 0.02, z], [x / 2, 0.635, z / 2], [0, 1.25, 0]], 0.012, { color: 0xffd98a, mat: "glow", boost: 1.7, seg: 4 });
    p.picture(0.5, 3, { key: "pyramid-beam", at: [0, 2.7, 0], res: 64, boost: 1.4, transparent: true, draw: (ctx, cw, ch) => { const g = ctx.createLinearGradient(0, ch, 0, 0); g.addColorStop(0, "rgba(230,240,255,0.95)"); g.addColorStop(1, "rgba(200,220,255,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cw * 0.44, ch); ctx.lineTo(cw * 0.1, 0); ctx.lineTo(cw * 0.9, 0); ctx.lineTo(cw * 0.56, ch); ctx.fill(); } });
    p.halo({ at: [0, 1.3, 0], color: 0xe8f0ff, size: 1.3, alpha: 0.5 });
  });
  // Storybook castle.
  p.group({ at: [-6.6, 0, -1.7] }, () => { for (const [x, z, h2, c] of [[-0.42, 0, 0.8, 0xd83a4a], [-0.14, -0.15, 1.05, 0x3a6ad8], [0.16, 0, 0.9, 0xe8b83a], [0.42, -0.1, 0.72, 0x3a6ad8]]) { p.post(0.12, h2, { at: [x, 0, z], color: 0xf0dcc4, mat: "glow", boost: 0.55, seg: 10 }); p.cone(0.16, 0.34, { at: [x, h2 + 0.17, z], color: c, mat: "glow", boost: 1, seg: 10 }); } });
  // Lattice tower.
  p.group({ at: [-2.6, 0, -1.6] }, () => {
    for (const [x, z] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) p.tube([[x * 0.4, 0, z * 0.4], [x * 0.2, 0.5, z * 0.2], [x * 0.09, 1.2, z * 0.09], [0, 2.1, 0]], 0.028, { color: 0xffc46a, mat: "glow", boost: 1.3, seg: 5 });
    for (const [y, s] of [[0.42, 0.52], [0.95, 0.3], [1.9, 0.12]]) p.box(s, 0.06, s, { at: [0, y, 0], color: 0xffe0a0, mat: "glow", boost: 1.4, bevel: 0 });
    p.halo({ at: [0, 1.1, 0.1], color: 0xffb45a, size: 2, alpha: 0.3 });
  });
  // The observation wheel turns.
  p.group({ at: [2.75, 1.02, -1.55] }, () => {
    p.move({}, (m) => { m.torus(0.88, 0.03, { color: 0xff5ab8, mat: "glow", boost: 1.7, seg: 44, tubeSeg: 5 }); for (let i = 0; i < 14; i += 1) { const a = (i / 14) * Math.PI * 2; m.sphere(0.055, { at: [Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0], color: 0xfff0ff, mat: "glow", boost: 1.5, seg: 7 }); m.box(0.012, 0.86, 0.012, { at: [-Math.sin(a) * 0.43, Math.cos(a) * 0.43, 0], rot: [0, 0, a], color: 0x9a6ae8, mat: "glow", boost: 1, bevel: 0 }); } }, (o, t) => { o.rotation.z = t * 0.12; });
    p.mirror((s) => p.tube([[0, 0, 0.06], [s * 0.3, -0.5, 0.12], [s * 0.52, -1, 0.16]], 0.03, { color: 0xb8a8e8, mat: "metal", seg: 6 }));
    p.halo({ color: 0xff5ab8, size: 3, alpha: 0.24, at: [0, 0, 0.1] });
  });
  // The glowing orb.
  p.sphere(0.72, { at: [6.7, 0.5, -1.6], color: 0x7a2ad0, grad: 0xff9a4a, mat: "glow", boost: 1.05, seg: 28 }); p.halo({ at: [6.7, 0.8, -0.9], color: 0xff7a9a, size: 2.6, alpha: 0.3 });
  // Dancing fountains.
  for (let i = 0; i < 9; i += 1) p.tube([[-1.75 + i * 0.16, 0.02, -1.15], [-1.7 + i * 0.16, 0.3 + (i % 3) * 0.12, -1.13], [-1.62 + i * 0.16, 0.02, -1.1]], 0.012, { color: 0xc8f0ff, mat: "glow", boost: 1.5, seg: 4 });
  // Traffic on the boulevard.
  for (const [z, c, dir] of [[-0.92, 0xfff0d0, 1], [-0.64, 0xff3a3a, -1]]) p.move({ at: [0, 0.06, z] }, (m) => { for (let x = -w / 2 + 0.8; x < w / 2 - 0.4; x += 0.4) m.mirror((s) => m.sphere(0.02, { at: [x + Math.sin(x * 7) * 0.1, 0, s * 0.022], color: c, mat: "glow", boost: 2, seg: 5 })); }, (o, t) => { o.position.x = dir * ((t * 0.32) % 0.4); });
  // Window wall: sill, brass mullions, lit header.
  p.shadow = true;
  p.block(w, 0.34, 0.44, { at: [0, 0, 0.12], color: 0x1a1420, mat: "lacquer", bevel: 0.04 }); p.box(w, 0.03, 0.03, { at: [0, 0.3, 0.35], color: 0xffb45a, mat: "glow", boost: 1.6, bevel: 0 });
  const n = 8;
  for (let i = 0; i <= n; i += 1) p.block(i % n ? 0.07 : 0.2, h, 0.16, { at: [(i / n - 0.5) * (w - 0.1), 0.2, 0.02], color: PAL.goldDeep, grad: PAL.gold, mat: "metal", bevel: 0.02 });
  p.box(w, 0.22, 0.26, { at: [0, h + 0.2, 0.02], color: PAL.goldDeep, mat: "metal", bevel: 0.04 }); p.box(w, 0.03, 0.05, { at: [0, h + 0.07, 0.12], color: 0xffc27a, mat: "glow", boost: 1.7, bevel: 0 });
  p.box(w, h - 0.2, 0.01, { at: [0, h / 2 + 0.2, -0.02], color: 0x2a4a7a, mat: "glass", bevel: 0 });
  for (const x of [-8, 0, 8]) p.light({ at: [x, 3, 2.6], color: x ? 0xffa8c8 : 0xffc890, intensity: 9, distance: 8, halo: 0 });
}, { solid: [22, 1] });

/** Circular island bar, 4.6 across, around a lit spire of bottles. Bartender inside. */
defineProp("islandBar", (p, { stools = 13, c = 0x5e2718, glow = 0xffb45a }) => {
  p.lathe([[1.62, 0], [2, 0], [2, 0.96], [1.62, 0.96], [1.62, 0]], { color: c, mat: "gloss", seg: 56 });
  p.radial(28, 2, () => { p.box(0.32, 0.6, 0.04, { at: [0, 0.52, 0.01], color: c, grad: 0x9a5a34, mat: "lacquer", bevel: 0.015 }); p.box(0.03, 0.8, 0.05, { at: [0.225, 0.5, 0.005], color: PAL.gold, mat: "metal", bevel: 0.01 }); });
  p.lathe([[1.52, 0.96], [2.22, 0.96], [2.26, 0.99], [2.22, 1.04], [1.52, 1.04], [1.5, 1], [1.52, 0.96]], { color: 0x14101a, mat: "lacquer", seg: 56 });
  p.torus(2.25, 0.018, { at: [0, 1, 0], rot: FLAT, color: PAL.gold, mat: "metal", seg: 72 }); p.torus(2.08, 0.016, { at: [0, 0.92, 0], rot: FLAT, color: glow, mat: "glow", boost: 2.1, seg: 72, tubeSeg: 5 }); p.torus(2.2, 0.026, { at: [0, 0.2, 0], rot: FLAT, color: PAL.gold, mat: "metal", seg: 64 });
  p.torus(1.98, 0.02, { at: [0, 0.03, 0], rot: FLAT, color: glow, mat: "glow", boost: 1.2, seg: 64, tubeSeg: 5 });
  // Bottle spire: brass-edged glass discs around a lit column.
  p.cyl(0.8, 0.84, 0.86, { at: [0, 0.43, 0], color: c, grad: 0x8a4a2a, mat: "gloss", seg: 40 }); p.torus(0.82, 0.02, { at: [0, 0.87, 0], rot: FLAT, color: PAL.gold, mat: "metal", seg: 44, tubeSeg: 6 });
  p.cyl(0.13, 0.13, 2.1, { at: [0, 1.85, 0], color: 0xff8a2a, grad: 0xffe0a0, mat: "glow", boost: 1.1, seg: 18 }); p.radial(6, 0.17, () => p.box(0.022, 2.1, 0.022, { at: [0, 1.85, 0], color: PAL.goldLight, mat: "metal", bevel: 0 }));
  [[0.78, 0.86], [0.64, 1.44], [0.48, 2], [0.32, 2.5]].forEach(([r, y], i) => {
    p.cyl(r, r, 0.045, { at: [0, y, 0], color: 0x241016, mat: "lacquer", seg: 40 }); p.torus(r, 0.02, { at: [0, y, 0], rot: FLAT, color: PAL.gold, mat: "metal", seg: 40, tubeSeg: 6 });
    if (i) p.torus(r - 0.06, 0.018, { at: [0, y - 0.04, 0], rot: FLAT, color: glow, mat: "glow", boost: 1.7, seg: 36, tubeSeg: 5 });
    for (const inner of i < 2 ? [r - 0.08, r - 0.24] : [r - 0.08]) p.radial(Math.round(inner * 38), inner, (k) => bottle(p, 0, y + 0.02, 0, 0.2 + ((k * 7) % 5) * 0.024, [0xd8792a, 0xe8b84a, 0x8a3a1a, 0x3f8a58, 0xf0dcae][(k * 3 + i) % 5]), { start: i * 0.3 });
  });
  p.lathe([[0.001, 0], [0.14, 0], [0.05, 0.1], [0.1, 0.24], [0.02, 0.44], [0.001, 0.48]], { at: [0, 2.86, 0], color: PAL.goldLight, mat: "metal", seg: 20 });
  p.radial(11, 1.92, (i) => { if (i % 3) tumbler(p, 0, 1.04, 0, [0xffb65a, 0xff7a9a, 0xe8f0d0][i % 3]); else candle(p, 0, 1.04, 0, 0.08); }, { start: 0.2 });
  p.radial(stools, 2.72, () => {
    p.cyl(0.19, 0.21, 0.025, { at: [0, 0.013, 0], color: PAL.gold, mat: "metal", seg: 16 }); p.post(0.028, 0.64, { color: PAL.gold, mat: "metal", seg: 8 }); p.torus(0.14, 0.012, { at: [0, 0.24, 0], rot: FLAT, color: PAL.gold, mat: "metal", seg: 16, tubeSeg: 5 });
    p.cyl(0.2, 0.18, 0.09, { at: [0, 0.68, 0], color: 0x1f3a5c, mat: "satin", seg: 18 }); p.box(0.34, 0.24, 0.06, { at: [0, 0.86, 0.17], rot: [0.12, 0, 0], color: 0x1f3a5c, mat: "satin", bevel: 0.03 });
  }, { start: 0.24 });
  p.light({ at: [0, 3, 0.9], color: glow, intensity: 12, distance: 8, halo: 3.4, haloAlpha: 0.1 });
}, { solid: [4.6, 4.6] });

/** Brass telescope on a teak tripod, aimed along +Z. */
defineProp("brassTelescope", (p) => {
  p.radial(3, 0.08, () => p.cyl(0.022, 0.03, 1.12, { at: [0, 0.52, 0.2], rot: [-0.36, 0, 0], color: PAL.oak, mat: "gloss", seg: 8 }));
  p.torus(0.2, 0.012, { at: [0, 0.42, 0], rot: FLAT, color: PAL.gold, mat: "metal", seg: 16 }); p.cyl(0.07, 0.08, 0.12, { at: [0, 1.06, 0], color: PAL.goldDeep, mat: "metal", seg: 14 });
  p.group({ at: [0, 1.2, 0], rot: [-0.24, 0, 0] }, () => {
    for (const [r, z, l] of [[0.1, 0.34, 0.62], [0.075, -0.1, 0.4], [0.05, -0.4, 0.3], [0.036, -0.6, 0.14]]) p.cyl(r, r, l, { at: [0, 0, z], rot: FLAT, color: PAL.gold, mat: "metal", seg: 18 });
    for (const [r, z] of [[0.115, 0.64], [0.108, 0.04], [0.085, -0.3]]) p.torus(r, 0.016, { at: [0, 0, z], color: PAL.goldLight, mat: "metal", seg: 18, tubeSeg: 6 });
    p.cyl(0.095, 0.095, 0.01, { at: [0, 0, 0.655], rot: FLAT, color: 0x8ad8ff, mat: "glow", boost: 0.8, seg: 18 });
  });
  p.halo({ at: [0, 1.3, 0.4], color: 0xffc27a, size: 1.2, alpha: 0.2 });
}, { solid: [0.7, 0.8] });

/** Horseshoe banquette open toward +Z, `r` to the outside, round table inside. */
defineProp("velvetBooth", (p, { c = 0x8a1c48, r = 1.35, h = 1.05, a = 1.9, bucket = true, trim = PAL.gold }) => {
  slab(p, sector(r - 0.66, r, a), 0.06, 0.28, { color: 0x1a1018, mat: "gloss" });
  slab(p, sector(r - 0.7, r - 0.02, a), 0.05, 0.05, { color: trim, mat: "metal", bevel: 0.008 });
  slab(p, sector(r - 0.7, r - 0.12, a), 0.36, 0.1, { color: c, mat: "satin", bevel: 0.05 });
  slab(p, sector(r - 0.06, r + 0.04, a), 0.1, h - 0.14, { color: c, mat: "satin", bevel: 0.03 });
  const n = Math.round(a * 2 * r / 0.2);
  for (let i = 0; i < n; i += 1) { const t = -a + ((i + 0.5) / n) * a * 2; p.capsule(0.09, h - 0.62, { at: [Math.sin(t) * (r - 0.1), 0.42 + (h - 0.42) / 2, -Math.cos(t) * (r - 0.1)], rot: [0, -t, 0], scale: [1.08, 1, 0.75], color: c, mat: "satin", seg: 9 }); }
  slab(p, sector(r - 0.1, r + 0.07, a), h - 0.02, 0.05, { color: 0xa8742e, mat: "satin", bevel: 0.022 });
  p.lathe([[0.001, 0], [0.24, 0], [0.24, 0.03], [0.05, 0.08], [0.04, 0.56], [0.001, 0.56]], { at: [0, 0, 0.08], color: trim, mat: "metal", seg: 18 });
  p.cyl(0.42, 0.42, 0.04, { at: [0, 0.58, 0.08], color: 0x14101a, mat: "lacquer", seg: 30 }); p.torus(0.42, 0.015, { at: [0, 0.58, 0.08], rot: FLAT, color: trim, mat: "metal", seg: 32 });
  p.group({ at: [0, 0.6, 0.08] }, () => {
    candle(p, 0.2, 0, 0.18, 0.08); tumbler(p, -0.26, 0, 0.1); tumbler(p, 0.05, 0, 0.28, 0xff8aa0);
    if (bucket) { p.cyl(0.13, 0.1, 0.18, { at: [-0.05, 0.09, -0.1], color: PAL.chrome, mat: "metal", seg: 18 }); p.group({ at: [-0.04, 0.12, -0.1], rot: [0.25, 0, 0.3] }, () => { p.cyl(0.04, 0.045, 0.22, { at: [0, 0.08, 0], color: 0x1f5a34, mat: "gloss", seg: 10 }); p.cyl(0.016, 0.03, 0.12, { at: [0, 0.24, 0], color: PAL.gold, mat: "metal", seg: 8 }); }); }
  });
}, { solid: [2.8, 2.4] });

/** Low lounge fire table: flames in a stone trough under glass. */
defineProp("fireTable", (p, { w = 2 }) => {
  p.block(w, 0.34, 0.8, { color: 0x2a2430, mat: "satin", bevel: 0.06 }); p.box(w + 0.1, 0.06, 0.9, { at: [0, 0.38, 0], color: 0x1a1620, mat: "lacquer", bevel: 0.02 });
  p.box(w - 0.4, 0.03, 0.26, { at: [0, 0.405, 0], color: 0x3a1408, grad: 0xff6a1a, mat: "glow", boost: 0.8, bevel: 0 });
  for (let i = 0; i < w * 9; i += 1) p.blobby(0.045, { at: [(p.rand() - 0.5) * (w - 0.5), 0.43, (p.rand() - 0.5) * 0.2], color: 0x4a3a3a, detail: 0 });
  for (let k = 0; k < 2; k += 1) p.move({ at: [0, 0.42, 0] }, (m) => { for (let i = k; i < w * 6; i += 2) { const h = 0.16 + m.rand() * 0.14; const x = -w / 2 + 0.34 + (i / (w * 6)) * (w - 0.6); m.cone(0.05, h, { at: [x, h / 2, (m.rand() - 0.5) * 0.12], color: 0xffd05a, grad: 0xff5a1a, mat: "glow", boost: 1.7, seg: 7 }); } }, (o, t, i) => { o.scale.y = 0.85 + Math.sin(t * (5 + k * 2) + i + k) * 0.22 + Math.sin(t * 11 + k * 2) * 0.08; });
  p.mirror((s) => p.box(w - 0.3, 0.16, 0.012, { at: [0, 0.48, s * 0.19], color: 0xe0f0ff, mat: "glass", bevel: 0 }));
  p.light({ at: [0, 1.1, 0.2], color: 0xff8a3a, intensity: 5, distance: 4.5, halo: 1.9, haloAlpha: 0.32 });
}, { solid: [2, 0.9] });

/** Baby grand with its lid up. The pianist sits on -X. */
defineProp("babyGrand", (p, { c = 0x0f0c14 }) => {
  const top = [[-0.8, -0.72], [0.1, -0.72], [0.62, -0.66], [0.98, -0.44], [1.02, -0.16], [0.82, 0.06], [0.5, 0.16], [0.26, 0.4], [0.02, 0.68], [-0.2, 0.74], [-0.8, 0.74]];
  slab(p, top, 0.6, 0.26, { color: c, mat: "lacquer", bevel: 0.025 });
  slab(p, top.map(([x, z]) => [x * 0.9 + 0.03, z * 0.9]), 0.86, 0.02, { color: 0xb0803a, mat: "metal", bevel: 0 });
  for (let i = 0; i < 16; i += 1) p.box(1.2 - i * 0.05, 0.006, 0.01, { at: [0.12 - i * 0.026, 0.892, -0.56 + i * 0.075], color: 0xf0d8a0, mat: "metal", bevel: 0 });
  p.group({ at: [0, 0.9, -0.72], rot: [-0.72, 0, 0] }, () => slab(p, top.map(([x, z]) => [x, z + 0.72]), 0, 0.03, { color: c, mat: "lacquer", bevel: 0.01 }));
  p.cyl(0.012, 0.012, 0.72, { at: [0.3, 1.2, 0.02], rot: [0.12, 0, 0], color: PAL.gold, mat: "metal", seg: 6 });
  for (const [x, z] of [[-0.62, -0.55], [-0.62, 0.56], [0.72, -0.34]]) { p.cyl(0.07, 0.045, 0.58, { at: [x, 0.32, z], color: c, mat: "lacquer", seg: 12 }); p.sphere(0.045, { at: [x, 0.04, z], color: PAL.gold, mat: "metal", seg: 10 }); }
  p.box(0.3, 0.05, 1.36, { at: [-0.92, 0.7, 0], color: c, mat: "lacquer", bevel: 0.015 });
  for (let i = 0; i < 28; i += 1) p.box(0.2, 0.02, 0.041, { at: [-0.95, 0.735, -0.6 + i * 0.0445], color: 0xfffaf0, mat: "gloss", bevel: 0 });
  for (let i = 0; i < 27; i += 1) if (![2, 6].includes(i % 7)) p.box(0.12, 0.025, 0.022, { at: [-0.91, 0.752, -0.578 + i * 0.0445], color: 0x0c0a10, mat: "gloss", bevel: 0 });
  p.box(0.42, 0.1, 0.8, { at: [-1.5, 0.5, 0], color: 0x3a1420, mat: "satin", bevel: 0.04 }); p.mirror((s) => p.mirror((t) => p.post(0.025, 0.46, { at: [-1.5 + s * 0.15, 0, t * 0.32], color: c, mat: "lacquer", seg: 8 })));
  candle(p, -0.55, 0.88, -0.5, 0.14);
  p.light({ at: [0.2, 2.9, 0.8], color: 0xffcf90, intensity: 7, distance: 5.5, halo: 0 });
}, { solid: [2.4, 1.6] });

/** Champagne coupes stacked in a pyramid on a gilt table. */
defineProp("champagneTower", (p) => {
  p.lathe([[0.001, 0], [0.4, 0], [0.42, 0.04], [0.1, 0.1], [0.08, 0.6], [0.3, 0.68], [0.001, 0.68]], { color: PAL.gold, mat: "metal", seg: 24 }); p.cyl(0.62, 0.62, 0.05, { at: [0, 0.7, 0], color: 0x14101a, mat: "lacquer", seg: 34 }); p.torus(0.62, 0.02, { at: [0, 0.7, 0], rot: FLAT, color: PAL.gold, mat: "metal", seg: 36 });
  const coupe = (x, y, z) => { p.cyl(0.03, 0.03, 0.006, { at: [x, y + 0.003, z], color: 0xffffff, mat: "gloss", seg: 8 }); p.cyl(0.006, 0.006, 0.08, { at: [x, y + 0.04, z], color: 0xffffff, mat: "gloss", seg: 5 }); p.cyl(0.07, 0.03, 0.05, { at: [x, y + 0.105, z], color: 0xffd070, grad: 0xffe8a8, mat: "glow", boost: 0.85, seg: 12 }); };
  [[0.44, 17], [0.3, 11], [0.15, 6], [0, 1]].forEach(([r, n], i) => { p.radial(n, r, () => coupe(0, 0.725 + i * 0.132, 0), { start: i * 0.2 }); if (i < 2) p.radial(Math.max(1, n - 6), r - 0.145, () => coupe(0, 0.725 + i * 0.132, 0)); });
  p.halo({ at: [0, 1.2, 0.2], color: 0xffd070, size: 1.7, alpha: 0.34 });
}, { solid: [1, 1] });

/** Host podium with an open ledger and a brass lamp. */
defineProp("hostPodium", (p, { c = 0x5e2718, text = "Skyfall", glow = 0xffb45a }) => {
  p.block(0.84, 0.08, 0.56, { color: PAL.gold, mat: "metal", bevel: 0.02 }); p.block(0.74, 0.94, 0.44, { at: [0, 0.06, 0], color: c, mat: "gloss", bevel: 0.05 });
  p.picture(0.62, 0.36, { key: `podium-${text}-${c}`, at: [0, 0.62, 0.225], res: 256, boost: 1.2, transparent: true, draw: (ctx, w, h) => { ctx.shadowColor = css(glow); ctx.shadowBlur = 14; label(ctx, text, w / 2, h / 2, h * 0.52, { font: FONT_SCRIPT, max: w * 0.94 }); } });
  p.group({ at: [0, 1.02, 0], rot: [-0.24, 0, 0] }, () => { p.box(0.9, 0.05, 0.56, { color: c, mat: "lacquer", bevel: 0.02 }); p.mirror((s) => p.box(0.24, 0.02, 0.32, { at: [s * 0.125, 0.036, 0.02], rot: [0, 0, s * 0.06], color: 0xfff4dc, bevel: 0.005 })); p.box(0.46, 0.004, 0.2, { at: [0, 0.05, 0.02], color: 0x5a4a5a, bevel: 0 }); });
  p.post(0.012, 0.3, { at: [0.34, 1.06, -0.12], color: PAL.gold, mat: "metal", seg: 6 }); p.sphere(0.09, { at: [0.34, 1.4, -0.12], to: HALF, scale: [1.2, 0.9, 1], color: glow, mat: "glow", boost: 1.2, seg: 12 }); p.halo({ at: [0.34, 1.36, 0], color: glow, size: 1.3, alpha: 0.35 });
}, { solid: [0.9, 0.6] });

/** Floor lanterns: glass hurricanes with candles, three heights. */
defineProp("candleLanterns", (p) => {
  for (const [x, z, h] of [[-0.18, -0.08, 0.62], [0.2, -0.04, 0.42], [0.02, 0.22, 0.28]]) {
    p.cyl(0.13, 0.14, 0.03, { at: [x, 0.015, z], color: PAL.gold, mat: "metal", seg: 14 }); p.cyl(0.12, 0.12, h, { at: [x, h / 2 + 0.03, z], color: 0xffe8c8, mat: "glass", seg: 14, open: true }); p.torus(0.12, 0.012, { at: [x, h + 0.03, z], rot: FLAT, color: PAL.gold, mat: "metal", seg: 16, tubeSeg: 5 });
    p.cyl(0.06, 0.06, h * 0.5, { at: [x, h * 0.25 + 0.03, z], color: 0xffd9a0, grad: 0xfff0cc, mat: "glow", boost: 0.8, seg: 10 }); p.sphere(0.026, { at: [x, h * 0.5 + 0.08, z], scale: [0.8, 1.8, 0.8], color: 0xffc46a, mat: "glow", boost: 2.4, seg: 6 });
  }
  p.halo({ at: [0, 0.45, 0.1], color: 0xffa050, size: 1.8, alpha: 0.36, flicker: 0.1 });
}, { solid: [0.7, 0.6] });

// ─── The Velvet Ledger ─────────────────────────────────────────────────────

function ledgerWallArt(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#1a0630"); g.addColorStop(0.55, "#4a0c44"); g.addColorStop(1, "#7a1c3a"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(255,150,210,0.16)"; ctx.lineWidth = 1.5;
  for (let i = 1; i < 14; i += 1) { ctx.beginPath(); ctx.moveTo((i / 14) * w, 0); ctx.lineTo((i / 14) * w, h); ctx.stroke(); } for (let i = 1; i < 6; i += 1) { ctx.beginPath(); ctx.moveTo(0, (i / 6) * h); ctx.lineTo(w, (i / 6) * h); ctx.stroke(); }
  let y = h * 0.84; const line = [];
  for (let i = 0; i < 30; i += 1) {
    const x = w * (0.035 + i * 0.032); const move = (hash2(i, 4) - 0.36) * h * 0.1; const next = Math.max(h * 0.16, y - move); const up = next < y; const tone = up ? "#5af0b4" : "#ff5a86";
    ctx.strokeStyle = tone; ctx.fillStyle = tone; ctx.lineWidth = 3; ctx.shadowColor = tone; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.moveTo(x, Math.min(y, next) - h * 0.05 * hash2(i, 5)); ctx.lineTo(x, Math.max(y, next) + h * 0.05 * hash2(i, 6)); ctx.stroke(); ctx.fillRect(x - w * 0.01, Math.min(y, next), w * 0.02, Math.max(6, Math.abs(next - y)));
    line.push([x, (y + next) / 2 - h * 0.09]); y = next;
  }
  ctx.shadowColor = "#ffc24a"; ctx.strokeStyle = "#ffd98a"; ctx.lineWidth = 5; ctx.beginPath(); line.forEach(([x, ly], i) => (i ? ctx.lineTo(x, ly) : ctx.moveTo(x, ly))); ctx.stroke();
  ctx.shadowBlur = 18; label(ctx, "The Velvet Ledger", w * 0.04, h * 0.37, h * 0.27, { align: "left", font: FONT_SCRIPT, color: "#ffe6b0" }); label(ctx, "VLVT  420.69  ▲ 6.9%", w * 0.96, h * 0.38, h * 0.105, { align: "right", font: FONT_UI, weight: "800", color: "#6af0b8" }); ctx.shadowBlur = 0;
}

/** Cabaret stage, 14 × 3.6: LED ticker wall between velvet drapes. Back edge on -Z. */
defineProp("ledgerStage", (p, { w = 14, d = 3.6, c = 0x7a1238 }) => {
  const zb = -d / 2; const zf = d / 2; const H = 0.5;
  p.block(w, H - 0.04, d, { color: 0x1a0c1c, mat: "satin", bevel: 0.03 }); p.box(w + 0.08, 0.05, d + 0.08, { at: [0, H - 0.02, 0], color: 0x1c0e22, mat: "satin", bevel: 0.02 });
  p.box(w + 0.12, 0.03, 0.05, { at: [0, H - 0.05, zf + 0.04], color: 0xff5aa8, mat: "glow", boost: 1.9, bevel: 0 }); p.box(w + 0.12, 0.03, 0.05, { at: [0, 0.05, zf + 0.04], color: 0xffb45a, mat: "glow", boost: 1.6, bevel: 0 });
  scroller(p, w - 0.1, 0.3, { at: [0, 0.27, zf + 0.012], key: "ledger-ticker", draw: tickerArt });
  // Mirrored inlay fanning across the boards.
  for (let i = -5; i <= 5; i += 1) p.box(0.035, 0.01, d - 0.9, { at: [i * 1.05, H + 0.008, 0.2], rot: [0, i * 0.07, 0], color: PAL.gold, mat: "metal", bevel: 0 });
  p.box(9.3, 2.62, 0.14, { at: [0, H + 1.34, zb + 0.12], color: 0x0c0812, mat: "gloss", bevel: 0.03 }); p.picture(9, 2.36, { key: "ledger-wall", at: [0, H + 1.4, zb + 0.2], res: 1152, boost: 1.12, draw: ledgerWallArt });
  scroller(p, 9, 0.24, { at: [0, H + 0.17, zb + 0.21], key: "ledger-ticker", draw: tickerArt, speed: -0.04 });
  p.mirror((s) => {
    drape(p, 2.2, 2.8, { at: [s * 5.75, H, zb + 0.36], c }); drape(p, 0.7, 2.8, { at: [s * 4.5, H, zb + 0.5], c: 0xa01c50 });
    p.block(0.3, 2.9, 0.36, { at: [s * (w / 2 - 0.12), H, zb + 0.5], color: PAL.goldDeep, grad: PAL.gold, mat: "metal", bevel: 0.05 }); p.box(0.05, 2.5, 0.05, { at: [s * (w / 2 - 0.12), H + 1.35, zb + 0.7], color: 0xff7ac0, mat: "glow", boost: 1.8, bevel: 0 });
    p.group({ at: [s * (w / 2 - 0.9), 0, zf + 0.3] }, () => { for (let i = 0; i < 2; i += 1) p.block(1.1, 0.17 * (2 - i), 0.32, { at: [0, 0, i * 0.3 - 0.06], color: 0x2a1424, mat: "lacquer", bevel: 0.02 }); });
  });
  valance(p, w, H + 2.86, zb + 0.72, c, 12);
  for (let i = 0; i < 22; i += 1) { p.sphere(0.05, { at: [-w / 2 + 0.35 + i * ((w - 0.7) / 21), H + 0.03, zf - 0.14], color: 0xffe6b0, mat: "glow", boost: 1.7, seg: 8 }); }
  for (const x of [-4.6, 0, 4.6]) p.light({ at: [x, 3.6, zb + 2.2], color: x ? 0xff6ab8 : 0xffc890, intensity: 11, distance: 8, halo: 0 });
}, { solid: [14, 3.6] });

/** Runway joining a stage on -Z, `d` long, with a rounded tip. */
defineProp("ledgerRunway", (p, { w = 2.8, d = 5.4 }) => {
  const H = 0.5; const r = w / 2;
  const plan = (k) => { const pts = [[-r + k, -d / 2], [r - k, -d / 2]]; for (let i = 0; i <= 14; i += 1) { const a = (i / 14) * Math.PI; pts.push([Math.cos(a) * (r - k), d / 2 - r + Math.sin(a) * (r - k)]); } return pts; };
  slab(p, plan(0.06), 0, H - 0.05, { color: 0x1a0c1c, mat: "satin" }); slab(p, plan(0), H - 0.05, 0.05, { color: 0x1c0e22, mat: "satin", bevel: 0.012 });
  const edge = (k, y) => plan(k).slice(1).concat([plan(k)[0]]).flatMap(([x, z], i, all) => (i === 0 || i === all.length - 2 ? [[x, y, z], [x, y, z + (i ? -1 : 1) * 2]] : [[x, y, z]]));
  p.tube(edge(-0.02, H - 0.08), 0.022, { color: 0xff5aa8, mat: "glow", boost: 1.9, steps: 90 }); p.tube(edge(-0.02, 0.05), 0.02, { color: 0xffb45a, mat: "glow", boost: 1.6, steps: 90 }); p.tube(edge(0.16, H + 0.02), 0.018, { color: 0xffd98a, mat: "glow", boost: 1.3, steps: 90 });
  for (let i = 0; i < 6; i += 1) { const z = -d / 2 + 0.5 + i * 0.76; p.mirror((s) => p.box(0.72, 0.012, 0.08, { at: [s * 0.3, H + 0.016, z], rot: [0, s * 0.5, 0], color: i % 2 ? 0xff7ac0 : 0xffc46a, mat: "glow", boost: 1.1, bevel: 0 })); }
  p.mirror((s) => scroller(p, d - r - 0.1, 0.26, { at: [s * (r - 0.045), 0.26, -r / 2], rot: [0, s * HALF, 0], key: "ledger-ticker", draw: tickerArt }));
  p.light({ at: [0, 3.4, d / 2 - 1.4], color: 0xffb0d8, intensity: 10, distance: 7, halo: 0 });
}, { solid: [2.8, 5.4] });

/** Gilt bull on a velvet-roped plinth. It is always charging. */
defineProp("gildedBull", (p) => {
  p.block(2, 0.12, 1.1, { color: PAL.goldDeep, mat: "metal", bevel: 0.03 }); p.block(1.86, 0.24, 0.98, { at: [0, 0.1, 0], color: 0x1a0c1c, mat: "lacquer", bevel: 0.03 }); p.box(1.9, 0.03, 1.02, { at: [0, 0.35, 0], color: PAL.gold, mat: "metal", bevel: 0.01 });
  p.picture(1.1, 0.16, { key: "bull-plate", at: [0, 0.22, 0.495], res: 256, boost: 1, draw: (ctx, w, h) => { ctx.fillStyle = "#b98430"; ctx.fillRect(0, 0, w, h); label(ctx, "NUMBER GO UP", w / 2, h * 0.55, h * 0.62, { color: "#2a1008", max: w * 0.92 }); } });
  p.group({ at: [0, 0.36, 0], scale: 1.12 }, () => {
    const g = { color: PAL.gold, mat: "metal" };
    p.sphere(0.3, { at: [-0.32, 0.56, 0], scale: [1.25, 1, 0.86], ...g }); p.sphere(0.33, { at: [0.18, 0.62, 0], scale: [1.1, 1.08, 0.9], ...g }); p.sphere(0.24, { at: [0.22, 0.86, 0], scale: [1.2, 0.7, 0.72], ...g }); p.capsule(0.27, 0.4, { at: [-0.08, 0.56, 0], rot: [0, 0, HALF], ...g });
    for (const [x, z, k] of [[0.34, 0.17, 0.3], [0.24, -0.17, -0.05], [-0.42, 0.17, -0.25], [-0.5, -0.17, 0.12]]) p.group({ at: [x, 0.5, z], rot: [0, 0, k] }, () => { p.cyl(0.12, 0.07, 0.3, { at: [0, -0.12, 0], seg: 12, ...g }); p.group({ at: [0, -0.26, 0], rot: [0, 0, -k * 1.1] }, () => { p.cyl(0.062, 0.05, 0.24, { at: [0, -0.1, 0], seg: 10, ...g }); p.cyl(0.062, 0.075, 0.07, { at: [0, -0.22, 0], color: PAL.goldDeep, mat: "metal", seg: 10 }); }); });
    p.group({ at: [0.56, 0.62, 0.06], rot: [0, -0.5, -0.45] }, () => {
      p.capsule(0.17, 0.14, { at: [0, 0.02, 0], rot: [0, 0, HALF], ...g }); p.cyl(0.11, 0.15, 0.24, { at: [0.2, -0.02, 0], rot: [0, 0, -HALF], seg: 14, ...g }); p.sphere(0.115, { at: [0.33, -0.03, 0], scale: [0.7, 0.85, 1.05], ...g });
      p.mirror((s) => { p.tube([[0.02, 0.1, s * 0.12], [0.04, 0.17, s * 0.3], [0.14, 0.3, s * 0.36], [0.24, 0.4, s * 0.3]], 0.032, { color: 0xfff0d0, mat: "gloss", seg: 8 }); p.sphere(0.022, { at: [0.12, 0.08, s * 0.13], color: 0xff3a5a, mat: "glow", boost: 1.8, seg: 7 }); p.cone(0.05, 0.16, { at: [-0.04, 0.05, s * 0.2], rot: [s * 1.7, 0, 0], ...g, seg: 8 }); });
      p.torus(0.05, 0.012, { at: [0.4, -0.09, 0], rot: [0, HALF, 0], color: PAL.goldLight, mat: "metal", seg: 14, tubeSeg: 6 });
    });
    p.tube([[-0.66, 0.68, 0], [-0.84, 0.86, 0.02], [-0.8, 1.06, 0.1], [-0.64, 1.04, 0.16]], 0.026, g); p.sphere(0.06, { at: [-0.6, 1.02, 0.17], scale: [1.3, 0.8, 0.8], ...g, seg: 10 });
  });
  p.light({ at: [0.4, 3, 1], color: 0xffd9a0, intensity: 9, distance: 5, halo: 0 });
}, { solid: [2, 1.1] });

/** Round vault door set in a steel wall panel; the wheel turns idly. */
defineProp("vaultDoor", (p) => {
  p.block(2.9, 2.9, 0.22, { at: [0, 0, 0.1], color: 0x3a3642, mat: "brushed", bevel: 0.05 });
  p.group({ at: [0, 1.45, 0.24] }, () => {
    p.cyl(1.22, 1.22, 0.1, { rot: FLAT, color: PAL.goldDeep, mat: "metal", seg: 48 }); p.torus(1.2, 0.05, { at: [0, 0, 0.05], color: PAL.gold, mat: "metal", seg: 52 }); p.torus(1.09, 0.02, { at: [0, 0, 0.09], color: 0xffb45a, mat: "glow", boost: 1.9, seg: 52, tubeSeg: 5 });
    p.cyl(0.94, 1.04, 0.2, { at: [0, 0, 0.12], rot: FLAT, color: 0x9aa0ac, mat: "brushed", seg: 48 }); p.torus(0.72, 0.035, { at: [0, 0, 0.23], color: PAL.chrome, mat: "metal", seg: 44 });
    for (let i = 0; i < 12; i += 1) { const a = (i / 12) * Math.PI * 2; p.cyl(0.055, 0.055, 0.08, { at: [Math.cos(a) * 0.84, Math.sin(a) * 0.84, 0.24], rot: FLAT, color: PAL.gold, mat: "metal", seg: 12 }); }
    p.cyl(0.26, 0.3, 0.12, { at: [0, 0, 0.27], rot: FLAT, color: PAL.gold, mat: "metal", seg: 28 });
    p.move({ at: [0, 0, 0.4] }, (m) => { m.torus(0.4, 0.035, { color: PAL.goldLight, mat: "metal", seg: 32 }); for (let i = 0; i < 5; i += 1) m.group({ rot: [0, 0, (i / 5) * Math.PI * 2] }, () => { m.cyl(0.024, 0.024, 0.4, { at: [0, 0.2, 0], color: PAL.goldLight, mat: "metal", seg: 8 }); m.sphere(0.055, { at: [0, 0.42, 0], color: PAL.goldLight, mat: "metal", seg: 10 }); }); }, (o, t) => { o.rotation.z = Math.sin(t * 0.35) * 1.6; });
  });
  p.halo({ at: [0, 1.45, 0.8], color: 0xffb45a, size: 3, alpha: 0.18 });
}, { solid: [2.9, 0.4] });

/** Coat check: counter in front of a rail of guests' coats. */
defineProp("coatCheck", (p, { w = 3 }) => {
  p.block(w, 2.5, 0.1, { at: [0, 0, -0.75], color: 0x2a0c22, mat: "satin", bevel: 0.02 }); p.box(w, 0.06, 0.4, { at: [0, 2.1, -0.55], color: PAL.walnut, mat: "gloss", bevel: 0.015 }); p.cyl(0.022, 0.022, w - 0.1, { at: [0, 1.9, -0.45], rot: [0, 0, HALF], color: PAL.gold, mat: "metal", seg: 8 });
  const tones = [0xb3263e, 0x2a3a5e, 0xc79a5a, 0x1c1a24, 0x7a4a8a, 0xe8dcc8, 0x2f6a5a];
  for (let i = 0; i < w * 4.4; i += 1) { const x = -w / 2 + 0.2 + i * 0.225; if (x > w / 2 - 0.15) break; const c = tones[(i * 3) % 7]; const h = 0.75 + p.rand() * 0.25; p.group({ at: [x, 1.86, -0.45], rot: [0, 0.75, 0] }, () => { p.extrude([[-0.05, 0], [0.05, 0], [0.22, -0.1], [0.24, -h], [-0.24, -h], [-0.22, -0.1]], 0.12, { color: c, mat: "fabric", bevel: 0.03 }); p.box(0.02, h - 0.12, 0.02, { at: [0, -h / 2 - 0.04, 0.09], color: PAL.goldLight, mat: "metal", bevel: 0 }); }); }
  for (let i = 0; i < 4; i += 1) { const x = -w / 2 + 0.45 + i * ((w - 0.9) / 3); p.cyl(0.2, 0.2, 0.02, { at: [x, 2.15, -0.5], color: tones[i + 2], mat: "fabric", seg: 18 }); p.cyl(0.1, 0.125, 0.14, { at: [x, 2.22, -0.5], color: tones[i + 2], mat: "fabric", seg: 14 }); }
  p.block(w, 0.92, 0.42, { at: [0, 0, 0.35], color: 0x4a1030, mat: "gloss", bevel: 0.04 }); ribs(p, w - 0.1, 0.66, { at: [0, 0.48, 0.55], c: 0x8a1c48, r: 0.08 }); p.box(w + 0.1, 0.06, 0.62, { at: [0, 0.95, 0.38], color: 0x14101a, mat: "lacquer", bevel: 0.02 }); p.box(w, 0.02, 0.02, { at: [0, 0.89, 0.66], color: 0xff7ac0, mat: "glow", boost: 1.9, bevel: 0 });
  p.sphere(0.07, { at: [0.9, 0.98, 0.4], to: HALF, color: PAL.goldLight, mat: "metal", seg: 14 }); p.box(0.3, 0.02, 0.22, { at: [-0.7, 0.99, 0.4], color: 0xfff0d0, bevel: 0.004 });
  p.box(w + 0.06, 0.46, 0.1, { at: [0, 2.6, -0.66], color: 0x14101a, mat: "lacquer", bevel: 0.03 }); p.picture(w - 0.3, 0.36, { key: "coat-check", at: [0, 2.6, -0.6], res: 512, boost: 1.35, transparent: true, draw: (ctx, cw, h) => { label(ctx, "COAT CHECK", cw / 2, h * 0.36, h * 0.55); label(ctx, "assets held in custody", cw / 2, h * 0.82, h * 0.3, { font: FONT_SCRIPT, color: "#ff9ad0" }); } });
  p.light({ at: [0, 2.9, 0.6], color: 0xffc8a0, intensity: 6, distance: 4.5, halo: 1.6, haloAlpha: 0.14 });
}, { solid: [3, 1.5] });

/** The red telephone nobody wants to hear. */
defineProp("marginPhone", (p) => {
  p.lathe([[0.001, 0], [0.26, 0], [0.27, 0.05], [0.12, 0.12], [0.1, 0.68], [0.26, 0.78], [0.28, 0.82], [0.001, 0.82]], { color: 0x1a0c1c, mat: "lacquer", seg: 24 }); p.torus(0.27, 0.014, { at: [0, 0.81, 0], rot: FLAT, color: PAL.gold, mat: "metal", seg: 28 });
  p.extrude([[-0.17, 0], [0.17, 0], [0.11, 0.13], [-0.11, 0.13]], 0.22, { at: [0, 0.83, 0], color: 0xd81c34, mat: "lacquer", bevel: 0.02 }); p.cyl(0.07, 0.07, 0.02, { at: [0, 0.9, 0.13], rot: [1.1, 0, 0], color: 0xfff0d8, mat: "gloss", seg: 18 }); p.capsule(0.032, 0.24, { at: [0, 1.03, 0], rot: [0, 0, HALF], color: 0xd81c34, mat: "lacquer" }); p.mirror((s) => p.sphere(0.055, { at: [s * 0.15, 1, 0], scale: [1, 0.8, 1], color: 0xd81c34, mat: "lacquer", seg: 12 }));
  p.move({ at: [0, 1.22, 0] }, (m) => { m.box(0.74, 0.22, 0.04, { color: 0x14060c, mat: "lacquer", bevel: 0.015 }); m.picture(0.7, 0.18, { key: "margin-call", at: [0, 0, 0.024], res: 192, boost: 1.6, draw: (ctx, w, h) => { ctx.fillStyle = "#2a0410"; ctx.fillRect(0, 0, w, h); label(ctx, "MARGIN CALL", w / 2, h * 0.55, h * 0.62, { font: FONT_UI, weight: "800", color: "#ff5a6a", max: w * 0.92 }); } }); }, (o, t) => { o.position.y = Math.abs(Math.sin(t * 9)) * 0.03 * (Math.sin(t * 0.9) > 0.2 ? 1 : 0); });
  p.halo({ at: [0, 1.15, 0.2], color: 0xff3a4a, size: 1.3, alpha: 0.32, flicker: 0.4 });
}, { solid: [0.6, 0.6] });

// ─── House of Blues ────────────────────────────────────────────────────────

const FOLK = [["#c8302a", "#f0b03a", "#1f6a8a", "#f6e6c4"], ["#1f5a78", "#f08a2a", "#c82a4a", "#f8e8c8"], ["#e09020", "#7a1c2a", "#1f7a6a", "#fff0cc"], ["#5a2a6a", "#f0c03a", "#d8402a", "#f6e6c4"]];
/** Self-taught juke-joint painting: flat colour, white outlines, hundreds of dots. */
function folkArt(kind, tone = 0) {
  const [bg, a, b, pale] = FOLK[tone % FOLK.length];
  return (ctx, w, h) => {
    const cx = w / 2; const cy = h / 2; const u = Math.min(w, h);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    const dots = (n, r, size, color, x = cx, y = cy, squash = 1) => { ctx.fillStyle = color; for (let i = 0; i < n; i += 1) { const t = (i / n) * Math.PI * 2; ctx.beginPath(); ctx.arc(x + Math.cos(t) * r, y + Math.sin(t) * r * squash, size, 0, 7); ctx.fill(); } };
    const shape = (fill, draw) => { ctx.beginPath(); draw(); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = pale; ctx.lineWidth = u * 0.018; ctx.stroke(); };
    if (kind !== "flag") for (let i = 0; i < 24; i += 1) { ctx.save(); ctx.translate(cx, cy); ctx.rotate((i / 24) * Math.PI * 2); ctx.fillStyle = i % 2 ? a : bg; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w, -w * 0.13); ctx.lineTo(w, w * 0.13); ctx.fill(); ctx.restore(); }
    const heart = (x, y, s, fill) => shape(fill, () => { ctx.moveTo(x, y + s * 0.95); ctx.bezierCurveTo(x - s * 1.5, y, x - s * 0.8, y - s * 1.05, x, y - s * 0.35); ctx.bezierCurveTo(x + s * 0.8, y - s * 1.05, x + s * 1.5, y, x, y + s * 0.95); });
    if (kind === "heart") { heart(cx, cy, u * 0.3, b); heart(cx, cy, u * 0.17, a); dots(14, u * 0.07, u * 0.012, pale); for (const s of [-1, 1]) for (let i = 0; i < 4; i += 1) shape(pale, () => { ctx.ellipse(cx + s * u * (0.33 + i * 0.045), cy - u * (0.02 + i * 0.07), u * 0.11, u * 0.028, s * -0.5, 0, 7); }); }
    if (kind === "sun") { dots(30, u * 0.36, u * 0.018, pale); shape(a, () => ctx.arc(cx, cy, u * 0.3, 0, 7)); shape(b, () => ctx.arc(cx, cy, u * 0.22, 0, 7)); ctx.fillStyle = pale; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + s * u * 0.08, cy - u * 0.04, u * 0.05, u * 0.028, 0, 0, 7); ctx.fill(); } ctx.fillStyle = "#1a0c14"; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s * u * 0.08, cy - u * 0.04, u * 0.02, 0, 7); ctx.fill(); } ctx.strokeStyle = pale; ctx.lineWidth = u * 0.02; ctx.beginPath(); ctx.arc(cx, cy + u * 0.03, u * 0.11, 0.3, Math.PI - 0.3); ctx.stroke(); }
    if (kind === "hand") { shape(pale, () => { ctx.roundRect(cx - u * 0.17, cy - u * 0.05, u * 0.34, u * 0.36, u * 0.1); }); for (let i = 0; i < 4; i += 1) shape(pale, () => ctx.roundRect(cx - u * 0.17 + i * u * 0.088, cy - u * (0.32 + (i === 1 || i === 2 ? 0.05 : 0)), u * 0.072, u * 0.36, u * 0.036)); shape(pale, () => ctx.ellipse(cx + u * 0.22, cy + u * 0.08, u * 0.05, u * 0.14, 0.7, 0, 7)); shape(b, () => ctx.ellipse(cx, cy + u * 0.12, u * 0.12, u * 0.07, 0, 0, 7)); ctx.fillStyle = "#1a0c14"; ctx.beginPath(); ctx.arc(cx, cy + u * 0.12, u * 0.04, 0, 7); ctx.fill(); dots(20, u * 0.42, u * 0.014, pale); }
    if (kind === "guitar") { ctx.save(); ctx.translate(cx, cy); ctx.rotate(0.6); shape(b, () => ctx.ellipse(0, u * 0.2, u * 0.17, u * 0.15, 0, 0, 7)); shape(b, () => ctx.ellipse(0, u * 0.03, u * 0.12, u * 0.1, 0, 0, 7)); ctx.fillStyle = "#1a0c14"; ctx.beginPath(); ctx.arc(0, u * 0.1, u * 0.05, 0, 7); ctx.fill(); shape(pale, () => ctx.rect(-u * 0.02, -u * 0.4, u * 0.04, u * 0.46)); shape(a, () => ctx.rect(-u * 0.045, -u * 0.47, u * 0.09, u * 0.1)); ctx.restore(); dots(26, u * 0.43, u * 0.014, pale); }
    if (kind === "flag") { for (let i = 0; i < 9; i += 1) { ctx.fillStyle = [a, b, bg][i % 3]; ctx.fillRect((i / 9) * w, 0, w / 9 + 1, h); ctx.save(); ctx.translate(((i + 0.5) / 9) * w, cy); shape(pale, () => { for (let k = 0; k < 8; k += 1) { const r = u * (k % 2 ? 0.14 : 0.34); ctx.lineTo(Math.cos(k * Math.PI / 4) * r, Math.sin(k * Math.PI / 4) * r); } }); ctx.restore(); } }
    ctx.strokeStyle = b; ctx.lineWidth = u * 0.06; ctx.strokeRect(0, 0, w, h);
    ctx.fillStyle = pale; const step = u * 0.075; const m = u * 0.055;
    for (let x = m; x < w; x += step) for (const y of [m, h - m]) { ctx.beginPath(); ctx.arc(x, y, u * 0.013, 0, 7); ctx.fill(); }
    for (let y = m; y < h; y += step) for (const x of [m, w - m]) { ctx.beginPath(); ctx.arc(x, y, u * 0.013, 0, 7); ctx.fill(); }
  };
}

/** Framed folk painting for a wall. `y` of the placement is its centre height. */
defineProp("folkPainting", (p, { kind = "sun", tone = 0, w = 1.4, h = 1.6 }) => {
  p.grounding = 0;
  p.box(w + 0.2, h + 0.2, 0.08, { at: [0, 0, 0.05], color: PAL.oak, mat: "satin", bevel: 0.03 });
  p.picture(w, h, { key: `folk-${kind}-${tone}-${w}-${h}`, at: [0, 0, 0.095], res: 256, lit: true, finish: { roughness: 0.5, emissive: 0x1a1008 }, draw: folkArt(kind, tone) });
  // Bottle caps nailed around the frame.
  const caps = [0xe04a3a, 0xf0c03a, 0x3f9ab0, 0xf0e6d0]; const nx = Math.round(w / 0.22); const ny = Math.round(h / 0.22);
  for (let i = 0; i <= nx; i += 1) p.mirror((s) => p.cyl(0.04, 0.045, 0.02, { at: [(i / nx - 0.5) * (w + 0.1), s * (h / 2 + 0.05), 0.1], rot: FLAT, color: caps[i % 4], mat: "gloss", seg: 8 }));
  for (let i = 1; i < ny; i += 1) p.mirror((s) => p.cyl(0.04, 0.045, 0.02, { at: [s * (w / 2 + 0.05), (i / ny - 0.5) * (h + 0.1), 0.1], rot: FLAT, color: caps[(i + 1) % 4], mat: "gloss", seg: 8 }));
});

/** Folk painting laid into the floor under the dancers. */
defineProp("folkFloor", (p, { w = 5, d = 4, kind = "sun", tone = 0 }) => {
  p.grounding = 0; p.shadow = false;
  p.picture(w, d, { key: `folk-floor-${kind}-${tone}-${w}-${d}`, at: [0, 0.018, 0], rot: FLOOR, res: 768, lit: true, finish: { roughness: 0.4 }, draw: (ctx, cw, ch) => { folkArt(kind, tone)(ctx, cw, ch); ctx.fillStyle = "rgba(40,16,14,0.34)"; ctx.fillRect(0, 0, cw, ch); for (let i = 0; i < 700; i += 1) { ctx.fillStyle = "rgba(30,12,10,0.3)"; ctx.fillRect(hash2(i, 1) * cw, hash2(i, 2) * ch, 2 + hash2(i, 3) * 16, 1.2); } } });
});

/** Concert stage, 14 × 4.8: painted backdrop, red drapes, rugs, wedges and a bulb lip. */
defineProp("bluesStage", (p, { w = 14, d = 4.8 }) => {
  const H = 0.55; const zb = -d / 2; const zf = d / 2; const c = 0x8a1420;
  p.block(w, H - 0.06, d, { color: 0x2a1610, mat: "satin", bevel: 0.03 });
  p.picture(w, d, { key: "blues-boards", at: [0, H, 0], rot: FLOOR, res: 768, lit: true, finish: { roughness: 0.32 }, draw: (ctx, cw, ch) => { for (let i = 0; i < 16; i += 1) for (let k = -1; k < 5; k += 1) { ctx.fillStyle = ["#5a3420", "#643a24", "#4e2c1a", "#6c4028"][Math.floor(hash2(i, k, 7) * 4)]; const x = (k + (i % 2) * 0.5) * (cw / 4); ctx.fillRect(x + 1, (i / 16) * ch + 1, cw / 4 - 2, ch / 16 - 2); } } });
  p.picture(w, 0.44, { key: "blues-lip", at: [0, 0.24, zf + 0.012], res: 1024, lit: true, draw: folkArt("flag", 0) });
  p.box(w + 0.1, 0.07, 0.16, { at: [0, H - 0.02, zf - 0.02], color: 0x9a6a2a, mat: "satin", bevel: 0.02 });
  for (let i = 0; i < 26; i += 1) p.sphere(0.05, { at: [-w / 2 + 0.25 + i * ((w - 0.5) / 25), H + 0.04, zf - 0.02], color: 0xffd890, mat: "glow", boost: 1.7, seg: 8 });
  // Backdrop
  p.box(8.2, 2.86, 0.1, { at: [0, H + 1.44, zb + 0.14], color: PAL.oak, mat: "satin", bevel: 0.03 });
  p.picture(8, 2.7, { key: "blues-backdrop", at: [0, H + 1.44, zb + 0.2], res: 1152, boost: 0.92, draw: (ctx, cw, ch) => {
    folkArt("heart", 0)(ctx, cw, ch);
    for (const [x, s] of [[0.13, 0], [0.87, 1]]) { ctx.save(); ctx.translate(cw * x - ch * 0.26, ch * 0.36); folkArt(s ? "sun" : "hand", 1 + s)(ctx, ch * 0.52, ch * 0.52); ctx.restore(); }
    ctx.lineJoin = "round"; ctx.strokeStyle = "#1a0c14"; ctx.lineWidth = ch * 0.07; ctx.font = `${ch * 0.21}px ${FONT_DISPLAY}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.strokeText("HOUSE OF BLUES", cw / 2, ch * 0.3); ctx.fillStyle = "#ffe6a8"; ctx.fillText("HOUSE OF BLUES", cw / 2, ch * 0.3);
  } });
  p.mirror((s) => { drape(p, 2.7, 2.95, { at: [s * 5.5, H, zb + 0.3], c }); drape(p, 0.9, 2.95, { at: [s * 4.3, H, zb + 0.5], c: 0xb02430 }); });
  valance(p, w, H + 3.02, zb + 0.62, c, 12);
  p.picture(3, 1.7, { key: "blues-rug", at: [0, H + 0.012, 1.05], rot: FLOOR, res: 384, lit: true, finish: { roughness: 1 }, draw: folkArt("sun", 3) });
  for (const x of [-4.4, 0, 4.4]) p.group({ at: [x, H, zf - 0.55], rot: [0, x * -0.06, 0] }, () => { p.extrude([[-0.24, 0], [0.24, 0], [0.18, 0.1], [-0.12, 0.34], [-0.24, 0.34]], 0.72, { rot: [0, HALF, 0], color: 0x17151c, mat: "satin", bevel: 0.02 }); p.box(0.6, 0.24, 0.02, { at: [0, 0.22, -0.06], rot: [-0.9, 0, 0], color: 0x34303c, mat: "fabric", bevel: 0 }); });
  p.tube([[-4.2, H + 0.02, 1.7], [-2.8, H + 0.02, 1.9], [-2, H + 0.02, 0.6], [-2.5, H + 0.02, -0.8]], 0.016, { color: 0x14121a, steps: 40 }); p.tube([[4.2, H + 0.02, 1.7], [3, H + 0.02, 1.8], [2.1, H + 0.02, 0.4], [2.6, H + 0.02, -0.8]], 0.016, { color: 0xc8502a, steps: 40 });
  for (const s of [-1, 1]) p.group({ at: [s * (w / 2 - 1), 0, zf + 0.34] }, () => { p.block(1.2, 0.36, 0.34, { at: [0, 0, -0.16], color: 0x4a2a1a, mat: "gloss", bevel: 0.02 }); p.block(1.2, 0.19, 0.32, { at: [0, 0, 0.16], color: 0x4a2a1a, mat: "gloss", bevel: 0.02 }); });
}, { solid: [14, 4.8] });

/** Box truss on two towers with coloured cans and soft beams; two heads sweep. */
defineProp("lightTruss", (p, { w = 13, h = 4 }) => {
  p.grounding = 0;
  const lattice = (len) => { for (const [y, z] of [[0.14, 0.14], [0.14, -0.14], [-0.14, 0.14], [-0.14, -0.14]]) p.box(len, 0.035, 0.035, { at: [0, y, z], color: PAL.steel, mat: "brushed", bevel: 0 }); const n = Math.round(len / 0.4); for (let i = 0; i < n; i += 1) p.mirror((s) => p.box(0.022, 0.4, 0.022, { at: [-len / 2 + (i + 0.5) * (len / n), 0, s * 0.14], rot: [0, 0, i % 2 ? 0.78 : -0.78], color: PAL.steel, mat: "brushed", bevel: 0 })); };
  p.group({ at: [0, h, 0] }, () => lattice(w)); p.mirror((s) => p.group({ at: [s * w / 2, h / 2, 0], rot: [0, 0, HALF] }, () => lattice(h)));
  const tones = [0xff4a5a, 0xffb03a, 0x4aa8ff, 0xff6ab8, 0xffb03a, 0x4aa8ff, 0xff4a5a];
  const can = (b, c) => { b.cyl(0.13, 0.1, 0.28, { at: [0, -0.16, 0], color: 0x17151c, mat: "satin", seg: 14 }); b.cyl(0.115, 0.115, 0.02, { at: [0, -0.31, 0], color: c, mat: "glow", boost: 2, seg: 14 }); b.halo({ at: [0, -0.4, 0.05], color: c, size: 1.4, alpha: 0.42 });
    b.picture(1.2, 2.9, { key: `beam-${c}`, at: [0, -1.75, 0], res: 96, boost: 1.1, transparent: true, double: true, draw: (ctx, cw, ch) => { const g = ctx.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, css(c, 0.5)); g.addColorStop(1, css(c, 0)); ctx.fillStyle = g; ctx.filter = "blur(3px)"; ctx.beginPath(); ctx.moveTo(cw * 0.42, 0); ctx.lineTo(cw * 0.58, 0); ctx.lineTo(cw * 0.92, ch); ctx.lineTo(cw * 0.08, ch); ctx.fill(); } }); };
  tones.forEach((c, i) => { const x = -w / 2 + 1 + i * ((w - 2) / 6); const at = [x, h - 0.16, 0.05]; const lean = -(x / w) * 0.7;
    if (i === 1 || i === 5) p.move({ at }, (m) => can(m, c), (o, t) => { o.rotation.z = lean + Math.sin(t * 0.7 + i) * 0.35; }); else p.group({ at, rot: [0, 0, lean] }, () => can(p, c)); });
  p.light({ at: [-3.6, 3.6, 2.4], color: 0xff7a6a, intensity: 12, distance: 8, halo: 0 }); p.light({ at: [0, 3.6, 2.8], color: 0xffd0a0, intensity: 13, distance: 8, halo: 0 }); p.light({ at: [3.6, 3.6, 2.4], color: 0x7ab0ff, intensity: 12, distance: 8, halo: 0 });
});

/** Five-piece kit on a carpeted riser, 2.6 × 2.2. The drummer sits on -Z. */
defineProp("drumKit", (p, { c = 0xb3202e, riser = true, logo = "HOB" }) => {
  const y0 = riser ? 0.26 : 0.02;
  if (riser) { p.block(2.6, 0.22, 2.2, { color: 0x1c161e, mat: "satin", bevel: 0.03 }); p.box(2.64, 0.03, 2.24, { at: [0, 0.2, 0], color: PAL.gold, mat: "metal", bevel: 0.01 }); }
  p.box(2.4, 0.03, 2, { at: [0, y0 - 0.02, 0], color: 0x5a1a28, mat: "fabric", bevel: 0 });
  const drum = (r, h, at, rot = null) => p.group({ at, rot }, () => { p.cyl(r, r, h, { color: c, mat: "lacquer", seg: 26 }); for (const s of [-1, 1]) p.torus(r, 0.015, { at: [0, s * h / 2, 0], rot: FLAT, color: PAL.chrome, mat: "metal", seg: 26, tubeSeg: 6 }); p.cyl(r - 0.01, r - 0.01, 0.01, { at: [0, h / 2 + 0.004, 0], color: 0xf6f0e2, mat: "satin", seg: 26 }); p.radial(6, r + 0.012, () => p.box(0.02, h * 0.6, 0.02, { color: PAL.chrome, mat: "metal", bevel: 0 })); });
  const cymbal = (x, z, h, r, tilt) => { p.post(0.012, h, { at: [x, y0, z], color: PAL.chrome, mat: "metal", seg: 6 }); p.lathe([[0.001, 0.03], [r * 0.2, 0.025], [r * 0.25, 0.01], [r, -0.012], [r * 0.25, 0.004], [0.001, 0.01]], { at: [x, y0 + h, z], rot: [tilt, 0, x * -0.12], color: PAL.goldLight, mat: "metal", seg: 26 }); };
  p.group({ at: [0, y0, 0.1] }, () => {
    drum(0.36, 0.44, [0, 0.37, 0.24], FLAT);
    p.picture(0.68, 0.68, { key: `kick-${logo}`, at: [0, 0.37, 0.48], res: 192, lit: true, transparent: true, draw: (ctx, w) => { ctx.beginPath(); ctx.arc(w / 2, w / 2, w / 2, 0, 7); ctx.clip(); folkArt("sun", 2)(ctx, w, w); ctx.fillStyle = "#f6e6c4"; ctx.beginPath(); ctx.arc(w / 2, w / 2, w * 0.26, 0, 7); ctx.fill(); label(ctx, logo, w / 2, w * 0.52, w * 0.22, { color: "#8a1420", max: w * 0.44 }); } });
    drum(0.17, 0.2, [-0.21, 0.88, 0.2], [0.35, 0, 0.1]); drum(0.18, 0.22, [0.22, 0.88, 0.2], [0.35, 0, -0.1]);
    drum(0.2, 0.14, [-0.5, 0.6, -0.22], [0.08, 0, 0]); drum(0.25, 0.4, [0.62, 0.34, -0.2]); p.post(0.02, 0.54, { at: [-0.5, 0, -0.22], color: PAL.chrome, mat: "metal", seg: 8 });
  });
  cymbal(-0.86, -0.02, 0.86, 0.2, 0.05); cymbal(-0.72, 0.5, 1.18, 0.27, 0.22); cymbal(0.82, 0.46, 1.14, 0.3, 0.22);
  p.cyl(0.19, 0.17, 0.09, { at: [0, y0 + 0.48, -0.66], color: 0x17151c, mat: "satin", seg: 18 }); p.post(0.025, 0.46, { at: [0, y0, -0.66], color: PAL.chrome, mat: "metal", seg: 8 });
}, { solid: [2.6, 2.2] });

/** Guitar amplifier; `stack` puts a head on two cabinets. */
defineProp("ampStack", (p, { c = 0x1c1820, grille = 0x8a6a40, stack = true }) => {
  const cab = (y, h) => { p.block(0.92, h, 0.42, { at: [0, y, 0], color: c, mat: "satin", bevel: 0.04 }); p.box(0.8, h - 0.12, 0.02, { at: [0, y + h / 2, 0.212], color: grille, mat: "fabric", bevel: 0 }); for (const [x, k] of [[-0.2, 0.3], [0.2, 0.3], [-0.2, 0.7], [0.2, 0.7]]) p.torus(0.13, 0.012, { at: [x, y + h * k, 0.224], color: 0x3a2c20, seg: 18, tubeSeg: 5 }); p.mirror((s) => p.mirror((t) => p.sphere(0.045, { at: [s * 0.43, y + h / 2 + t * (h / 2 - 0.04), 0.18], color: PAL.gold, mat: "metal", seg: 7 }))); };
  const top = stack ? 1.42 : 0.72; if (stack) { cab(0.02, 0.7); cab(0.72, 0.7); } else cab(0.02, 0.7);
  p.block(0.92, 0.28, 0.36, { at: [0, top, 0], color: c, mat: "satin", bevel: 0.03 }); p.box(0.84, 0.09, 0.02, { at: [0, top + 0.1, 0.185], color: PAL.gold, mat: "metal", bevel: 0 }); for (let i = 0; i < 7; i += 1) p.cyl(0.02, 0.02, 0.03, { at: [-0.32 + i * 0.09, top + 0.1, 0.2], rot: FLAT, color: 0x15121a, mat: "gloss", seg: 9 }); p.sphere(0.018, { at: [0.35, top + 0.1, 0.2], color: 0xff3a3a, mat: "glow", boost: 2.2, seg: 7 });
}, { solid: [0.95, 0.5] });

/** Floor rack holding four guitars, 1.9 wide. */
defineProp("guitarRack", (p, { set = 0 }) => {
  for (const [y, z] of [[0.06, 0.16], [0.7, -0.16]]) p.box(1.9, 0.06, 0.07, { at: [0, y, z], color: 0x1c1820, mat: "satin", bevel: 0.02 }); p.mirror((s) => { p.box(0.05, 0.86, 0.05, { at: [s * 0.93, 0.4, 0], rot: [-0.42, 0, 0], color: 0x1c1820, mat: "satin", bevel: 0.015 }); p.box(0.05, 0.05, 0.5, { at: [s * 0.93, 0.03, 0], color: 0x1c1820, bevel: 0.015 }); });
  const tones = set ? [0x2a7a8a, 0xe8b83a, 0x7a2a6a, 0xd8d0c0] : [0xc8202e, 0xd89a4a, 0x1c1a24, 0xf0dcb0];
  tones.forEach((c, i) => p.group({ at: [-0.68 + i * 0.455, 0.1, 0.1], rot: [-0.22, 0, 0] }, () => guitar(p, c, { hollow: i % 2 === 1 })));
}, { solid: [2, 0.6] });

/** Microphone stand. */
defineProp("micStand", (p, { h = 1.35 }) => { mic(p, h); });

/** Line-array speaker tower. */
defineProp("paTower", (p, { h = 3 }) => {
  p.block(1, 0.7, 0.7, { color: 0x17151c, mat: "satin", bevel: 0.04 }); p.box(0.86, 0.56, 0.02, { at: [0, 0.36, 0.355], color: 0x2c2834, mat: "fabric", bevel: 0 }); p.torus(0.22, 0.02, { at: [0, 0.36, 0.366], color: 0x4a4452, seg: 24, tubeSeg: 6 });
  const n = Math.round((h - 0.75) / 0.42);
  for (let i = 0; i < n; i += 1) p.group({ at: [0, 0.94 + i * 0.42, 0.04], rot: [(i - 1) * -0.05, 0, 0] }, () => { p.box(0.86, 0.37, 0.48, { color: 0x201c26, mat: "satin", bevel: 0.03 }); p.box(0.76, 0.28, 0.02, { at: [0, 0, 0.242], color: 0x3a3442, mat: "fabric", bevel: 0 }); p.box(0.05, 0.28, 0.03, { at: [0, 0, 0.245], color: PAL.gold, mat: "metal", bevel: 0 }); });
}, { solid: [1, 0.7] });

/** Opera-house balcony, `w` long and 1.7 deep, floor at 2.1. Back edge on -Z. */
defineProp("bluesBalcony", (p, { w = 7 }) => {
  p.block(w, 0.18, 1.7, { at: [0, 1.94, 0], color: 0x4a2414, mat: "gloss", bevel: 0.03 });
  p.block(w - 0.1, 1.94, 0.1, { at: [0, 0, 0.3], color: 0x2a0e14, mat: "satin", bevel: 0 }); const n = Math.round(w / 1.7);
  for (let i = 0; i <= n; i += 1) { const x = -w / 2 + 0.12 + i * ((w - 0.24) / n); p.lathe([[0.001, 0], [0.15, 0], [0.15, 0.1], [0.08, 0.18], [0.1, 0.9], [0.075, 1.6], [0.16, 1.84], [0.16, 1.94], [0.001, 1.94]], { at: [x, 0, 0.7], color: 0x8a5a2a, mat: "gloss", seg: 16 }); p.block(0.12, 0.92, 0.12, { at: [x, 2.1, 0.76], color: PAL.goldDeep, grad: PAL.gold, mat: "metal", bevel: 0.02 }); p.sphere(0.08, { at: [x, 3.08, 0.76], color: 0xffd890, mat: "glow", boost: 1.5, seg: 10 }); p.halo({ at: [x, 3.08, 0.8], color: 0xffb45a, size: 0.9, alpha: 0.34 }); }
  p.picture(w - 0.1, 0.62, { key: `balcony-${w}`, at: [0, 2.32, 0.835], res: 768, lit: true, draw: folkArt("flag", 1) }); p.box(w, 0.66, 0.06, { at: [0, 2.32, 0.79], color: PAL.oak, mat: "satin", bevel: 0.01 });
  p.box(w + 0.06, 0.07, 0.16, { at: [0, 2.98, 0.77], color: PAL.gold, mat: "metal", bevel: 0.025 }); p.box(w, 0.03, 0.03, { at: [0, 1.93, 0.86], color: 0xffb45a, mat: "glow", boost: 1.7, bevel: 0 });
  for (let i = 0; i < n; i += 1) { const x = -w / 2 + (i + 0.5) * (w / n); valanceSwag(p, x, w / n - 0.3); p.cyl(0.26, 0.26, 0.04, { at: [x, 2.72, 0.3], color: 0x15101a, mat: "lacquer", seg: 20 }); p.post(0.03, 0.6, { at: [x, 2.12, 0.3], color: PAL.gold, mat: "metal", seg: 8 }); candle(p, x, 2.74, 0.3, 0.08); }
}, { solid: [7, 1.7] });
/** Gathered bunting under the balcony rail. */
function valanceSwag(p, x, w) { for (let k = 0; k < 3; k += 1) p.tube([[x - w / 2, 1.9, 0.72], [x, 1.62 - k * 0.09, 0.78], [x + w / 2, 1.9, 0.72]], 0.05, { color: k % 2 ? 0xd8902a : 0xb02430, mat: "fabric", steps: 14, seg: 7 }); }

function shirtArt(ctx, w, h) {
  const n = 5; const s = w / n;
  ctx.fillStyle = "#3a2014"; ctx.fillRect(0, 0, w, h); ctx.fillStyle = "rgba(0,0,0,0.4)"; for (let x = 8; x < w; x += 14) for (let y = 8; y < h; y += 14) ctx.fillRect(x, y, 3, 3);
  const tones = ["#1c1a22", "#b3202e", "#f0e4cc", "#1f5a78", "#d8902a"];
  for (let r = 0; r < 2; r += 1) for (let i = 0; i < n; i += 1) {
    const x = (i + 0.5) * s; const y = h * (0.06 + r * 0.48); const k = s * 0.4; const t = (i + r * 2) % 5;
    ctx.fillStyle = tones[t]; ctx.beginPath(); ctx.moveTo(x - k * 0.4, y); ctx.quadraticCurveTo(x, y + k * 0.3, x + k * 0.4, y); ctx.lineTo(x + k, y + k * 0.45); ctx.lineTo(x + k * 0.75, y + k * 0.85); ctx.lineTo(x + k * 0.6, y + k * 0.7); ctx.lineTo(x + k * 0.6, y + k * 1.9); ctx.lineTo(x - k * 0.6, y + k * 1.9); ctx.lineTo(x - k * 0.6, y + k * 0.7); ctx.lineTo(x - k * 0.75, y + k * 0.85); ctx.lineTo(x - k, y + k * 0.45); ctx.fill();
    ctx.save(); ctx.translate(x - k * 0.42, y + k * 0.62); folkArt(["sun", "heart", "hand", "guitar"][(i + r) % 4], i)(ctx, k * 0.84, k * 0.84); ctx.restore();
  }
}

/** Merch stand: a wall of shirts behind a counter of records and tees. */
defineProp("bluesMerch", (p, { w = 3.4 }) => {
  p.block(w, 2.7, 0.1, { at: [0, 0, -0.72], color: 0x3a2014, mat: "satin", bevel: 0.02 }); p.picture(w - 0.2, 1.7, { key: "merch-shirts", at: [0, 1.72, -0.66], res: 640, lit: true, finish: { roughness: 0.9, emissive: 0x1c1410 }, draw: shirtArt });
  for (let i = 0; i < 7; i += 1) p.box(w / 7, 0.06, 0.62, { at: [-w / 2 + (i + 0.5) * (w / 7), 2.78, -0.45], rot: [0.35, 0, 0], color: i % 2 ? 0xf0e2c4 : 0xb02430, mat: "fabric", bevel: 0.01 });
  p.block(w, 0.86, 0.5, { at: [0, 0, 0.35], color: 0x5a3018, mat: "gloss", bevel: 0.03 }); p.picture(w - 0.1, 0.62, { key: "merch-front", at: [0, 0.44, 0.612], res: 512, lit: true, draw: folkArt("flag", 2) }); p.box(w + 0.08, 0.06, 0.66, { at: [0, 0.89, 0.36], color: 0x2a1610, mat: "lacquer", bevel: 0.02 });
  for (let i = 0; i < 4; i += 1) for (let k = 0; k < 4; k += 1) p.box(0.3, 0.045, 0.34, { at: [-w / 2 + 0.3 + i * 0.36, 0.945 + k * 0.047, 0.36], rot: [0, (p.rand() - 0.5) * 0.12, 0], color: [0x1c1a22, 0xb3202e, 0xe8dcc4, 0x1f5a78][i], mat: "fabric", bevel: 0.015 });
  p.box(0.86, 0.2, 0.42, { at: [w / 2 - 0.6, 1.02, 0.36], color: PAL.oak, mat: "satin", bevel: 0.02 }); for (let i = 0; i < 12; i += 1) p.box(0.022, 0.32, 0.34, { at: [w / 2 - 0.96 + i * 0.066, 1.12, 0.36], rot: [0, 0, -0.12], color: [0xc8302a, 0x2a7a8a, 0xf0b03a, 0x5a2a6a, 0x1c1a22][i % 5], mat: "gloss", bevel: 0 });
  p.light({ at: [0, 2.9, 0.7], color: 0xffcf98, intensity: 7, distance: 5, halo: 0 });
}, { solid: [3.4, 1.5] });

/** Highway signpost where the deals get made. */
defineProp("crossroadsPost", (p) => {
  p.cyl(0.3, 0.42, 0.14, { at: [0, 0.07, 0], color: 0x6a5a4a, mat: "matte", seg: 12 }); p.post(0.06, 2.7, { color: 0x7a5434, mat: "matte", seg: 10 });
  [["HWY 61", 1, 0xb02430, 2.4, 0.18], ["HWY 49", -1, 0x1f5a78, 2.02, -0.2], ["GUMBO", 1, 0xd8902a, 1.64, -0.1], ["THE DEVIL", -1, 0x2a1a24, 1.28, 0.16]].forEach(([text, s, c, y, ry]) => p.group({ at: [s * 0.34, y, 0.07], rot: [0, ry, s * 0.03] }, () => {
    p.extrude([[-0.52 * s, -0.14], [0.44 * s, -0.14], [0.62 * s, 0], [0.44 * s, 0.14], [-0.52 * s, 0.14]].slice().reverse(), 0.05, { color: c, mat: "satin", bevel: 0.012 });
    p.picture(0.86, 0.22, { key: `cross-${text}`, at: [0, 0, 0.042], res: 192, boost: 0.95, transparent: true, draw: (ctx, w, h) => label(ctx, text, w / 2, h * 0.55, h * 0.72, { color: "#ffe8b8", max: w * 0.9 }) });
  }));
  p.sphere(0.09, { at: [0, 2.78, 0], color: 0xffd08a, mat: "glow", boost: 1.7, seg: 12 }); p.halo({ at: [0, 2.78, 0.1], color: 0xffb45a, size: 1.6, alpha: 0.4 }); p.group({ at: [0.34, 0.1, 0.2], rot: [-0.18, 0, -0.16] }, () => guitar(p, 0xb8702a, { hollow: true }));
}, { solid: [0.8, 0.8] });

/** Supper table with a gingham cloth, two plates and `seats` bentwood chairs. */
defineProp("supperTable", (p, { seats = 2 }) => {
  p.lathe([[0.001, 0], [0.26, 0], [0.26, 0.03], [0.05, 0.08], [0.05, 0.7], [0.001, 0.7]], { color: 0x2a1a14, mat: "gloss", seg: 16 }); p.cyl(0.58, 0.6, 0.16, { at: [0, 0.66, 0], color: 0xa82030, mat: "fabric", seg: 28 });
  p.picture(1.16, 1.16, { key: "gingham", at: [0, 0.745, 0], rot: FLOOR, res: 192, lit: true, transparent: true, finish: { roughness: 1 }, draw: (ctx, w) => { ctx.beginPath(); ctx.arc(w / 2, w / 2, w / 2, 0, 7); ctx.clip(); ctx.fillStyle = "#f4e8d0"; ctx.fillRect(0, 0, w, w); ctx.fillStyle = "rgba(184,28,46,0.6)"; for (let i = 0; i < 6; i += 1) { ctx.fillRect(i * w / 6, 0, w / 12, w); ctx.fillRect(0, i * w / 6, w, w / 12); } } });
  p.radial(seats, 0.34, (i) => { p.cyl(0.15, 0.12, 0.02, { at: [0, 0.76, 0], color: 0xf6efe0, mat: "gloss", seg: 18 }); p.sphere(0.075, { at: [0, 0.78, 0], scale: [1.2, 0.5, 0.9], color: i % 2 ? 0xc8702a : 0x8a3a1a, seg: 9 }); p.sphere(0.03, { at: [0.07, 0.785, 0.03], color: 0x5aa04a, seg: 6 }); }, { start: seats === 2 ? HALF : 0 });
  candle(p, 0, 0.75, 0, 0.1);
  p.radial(seats, 0.92, () => { p.group({ rot: [0, Math.PI, 0] }, () => { p.cyl(0.2, 0.19, 0.05, { at: [0, 0.45, 0], color: 0x7a4420, mat: "gloss", seg: 16 }); for (const [x, z] of [[-0.14, 0.13], [0.14, 0.13], [-0.14, -0.13], [0.14, -0.13]]) p.cyl(0.016, 0.02, 0.44, { at: [x, 0.22, z], color: 0x5a3018, mat: "gloss", seg: 7 }); p.torus(0.17, 0.02, { at: [0, 0.68, -0.18], scale: [1, 1.35, 1], color: 0x5a3018, mat: "gloss", seg: 20, tubeSeg: 6 }); p.torus(0.09, 0.014, { at: [0, 0.64, -0.18], scale: [1, 1.5, 1], color: 0x5a3018, mat: "gloss", seg: 16, tubeSeg: 5 }); }); }, { start: seats === 2 ? HALF : 0 });
}, { solid: [1.3, 1.2] });

/** Flight case with ball corners and butterfly latches. */
defineProp("roadCase", (p, { w = 1.1, h = 0.7, d = 0.65, c = 0x1c1a24, text = "HOB" }) => {
  p.mirror((s) => p.mirror((t) => p.sphere(0.06, { at: [s * (w / 2 - 0.12), 0.06, t * (d / 2 - 0.12)], color: 0x2a2830, mat: "satin", seg: 8 })));
  p.block(w, h, d, { at: [0, 0.1, 0], color: c, mat: "satin", bevel: 0.02 });
  p.mirror((s) => { p.mirror((t) => { p.box(0.05, h, 0.05, { at: [s * w / 2, 0.1 + h / 2, t * d / 2], color: PAL.chrome, mat: "brushed", bevel: 0.01 }); p.box(w, 0.045, 0.045, { at: [0, 0.1 + h / 2 + s * h / 2, t * d / 2], color: PAL.chrome, mat: "brushed", bevel: 0.01 }); p.box(0.045, 0.045, d, { at: [s * w / 2, 0.1 + h / 2 + t * h / 2, 0], color: PAL.chrome, mat: "brushed", bevel: 0.01 }); for (const y of [0.1, 0.1 + h]) p.sphere(0.055, { at: [s * w / 2, y, t * d / 2], color: PAL.chrome, mat: "metal", seg: 8 }); }); p.box(0.11, 0.13, 0.02, { at: [s * w * 0.28, 0.1 + h * 0.66, d / 2 + 0.014], color: PAL.chrome, mat: "metal", bevel: 0.006 }); });
  p.box(w + 0.02, 0.03, d + 0.02, { at: [0, 0.1 + h * 0.66, 0], color: PAL.steel, mat: "brushed", bevel: 0 });
  p.picture(w * 0.5, h * 0.36, { key: `case-${text}`, at: [0, 0.1 + h * 0.34, d / 2 + 0.008], res: 128, lit: true, transparent: true, draw: (ctx, cw, ch) => label(ctx, text, cw / 2, ch / 2, ch * 0.7, { font: FONT_UI, weight: "800", color: "#f0e6d0", max: cw }) });
}, { solid: [1.1, 0.7] });

// ─── Green room ────────────────────────────────────────────────────────────

/** Deep-buttoned green velvet chesterfield, `w` wide. */
defineProp("greenRoomSofa", (p, { w = 3.4, c = 0x1c7048, c2 = 0x175c3c }) => {
  const d = 1.02; const seats = Math.round(w / 1.05); const sw = (w - 0.6) / seats;
  p.mirror((s) => { for (const z of [-0.36, 0.38]) p.lathe([[0.001, 0], [0.03, 0], [0.055, 0.06], [0.04, 0.14], [0.001, 0.14]], { at: [s * (w / 2 - 0.16), 0, z], color: PAL.gold, mat: "metal", seg: 12 }); });
  p.box(w - 0.1, 0.24, d - 0.06, { at: [0, 0.25, 0], color: c2, mat: "satin", bevel: 0.05 }); for (let i = 0; i < w * 8; i += 1) p.sphere(0.014, { at: [-w / 2 + 0.12 + (i / (w * 8)) * (w - 0.2), 0.17, d / 2 - 0.02], color: PAL.goldLight, mat: "metal", seg: 5 });
  for (let i = 0; i < seats; i += 1) p.box(sw - 0.02, 0.18, d - 0.34, { at: [-(w - 0.6) / 2 + sw * (i + 0.5), 0.43, 0.12], color: c, mat: "satin", bevel: 0.075, seg: 4 });
  p.box(w - 0.2, 0.52, 0.2, { at: [0, 0.6, -d / 2 + 0.14], color: c2, mat: "satin", bevel: 0.06 }); p.capsule(0.125, w - 0.36, { at: [0, 0.9, -d / 2 + 0.12], rot: [0, 0, HALF], color: c, mat: "satin", seg: 16 });
  // Diamond tufting: padded lozenges between brass buttons.
  const n = Math.round((w - 0.5) / 0.26);
  for (let r = 0; r < 2; r += 1) for (let i = 0; i < n - r; i += 1) { const x = -(w - 0.5) / 2 + (i + 0.5 + r * 0.5) * ((w - 0.5) / n); p.sphere(0.13, { at: [x, 0.62 + r * 0.14, -d / 2 + 0.22], scale: [1, 0.85, 0.5], color: r ? c : c2, mat: "satin", seg: 10 }); p.sphere(0.017, { at: [x + 0.13, 0.62 + r * 0.14, -d / 2 + 0.285], color: PAL.goldLight, mat: "metal", seg: 6 }); }
  p.mirror((s) => { p.box(0.22, 0.42, d - 0.12, { at: [s * (w / 2 - 0.16), 0.46, 0], color: c2, mat: "satin", bevel: 0.06 }); p.capsule(0.13, d - 0.34, { at: [s * (w / 2 - 0.14), 0.7, 0.02], rot: FLAT, color: c, mat: "satin", seg: 14 }); p.cyl(0.075, 0.075, 0.02, { at: [s * (w / 2 - 0.14), 0.7, d / 2 - 0.05], rot: FLAT, color: PAL.gold, mat: "metal", seg: 14 }); });
  for (const [x, tone, r] of [[-w / 2 + 0.55, 0xd8902a, 0.3], [w / 2 - 0.6, 0xb02450, -0.25]]) p.box(0.38, 0.36, 0.13, { at: [x, 0.7, -0.1], rot: [-0.3, r, r * 0.4], color: tone, mat: "satin", bevel: 0.06, seg: 3 });
}, { solid: [3.4, 1] });

/** Dressing-room counter with `n` bulb-framed mirrors and stools. */
defineProp("vanityMirrors", (p, { n = 3 }) => {
  const w = n * 1.5;
  p.block(w, 0.12, 0.6, { at: [0, 0.72, 0.32], color: 0x3a2018, mat: "lacquer", bevel: 0.03 });
  for (let i = 0; i <= n; i += 1) { const x = -w / 2 + i * 1.5; p.block(0.4, 0.72, 0.52, { at: [x + (i === 0 ? 0.2 : i === n ? -0.2 : 0), 0, 0.3], color: 0x4a2a1c, mat: "gloss", bevel: 0.03 }); for (const y of [0.2, 0.48]) p.box(0.14, 0.025, 0.03, { at: [x + (i === 0 ? 0.2 : i === n ? -0.2 : 0), y, 0.57], color: PAL.gold, mat: "metal", bevel: 0.008 }); }
  for (let i = 0; i < n; i += 1) p.group({ at: [-w / 2 + 0.75 + i * 1.5, 0.84, 0] }, () => {
    p.box(1.24, 1.24, 0.08, { at: [0, 0.68, 0.05], color: 0x2a1610, mat: "lacquer", bevel: 0.03 });
    p.picture(0.92, 0.94, { key: "vanity-glass", at: [0, 0.68, 0.095], res: 192, lit: true, finish: { roughness: 0.08, metalness: 0.5, envMapIntensity: 1.6 }, draw: (ctx, cw, h) => { const g = ctx.createLinearGradient(0, 0, cw, h); g.addColorStop(0, "#8ab0b0"); g.addColorStop(0.45, "#cfe0d8"); g.addColorStop(0.55, "#7a9a98"); g.addColorStop(1, "#3a5450"); ctx.fillStyle = g; ctx.fillRect(0, 0, cw, h); } });
    for (let k = 0; k < 5; k += 1) p.mirror((s) => { p.sphere(0.045, { at: [s * 0.54, 0.2 + k * 0.24, 0.12], color: 0xffe2a8, mat: "glow", boost: 1.5, seg: 9 }); if (k < 3) p.sphere(0.045, { at: [(k - 1) * 0.27, 0.68 + s * 0.545, 0.12], color: 0xffe2a8, mat: "glow", boost: 1.5, seg: 9 }); });
    p.halo({ at: [0, 0.75, 0.35], color: 0xffcf90, size: 2.3, alpha: 0.24 });
    for (const [x, z, h, c] of [[-0.42, 0.34, 0.16, 0xe87aa0], [-0.32, 0.42, 0.1, 0xf0c04a], [0.36, 0.36, 0.2, 0x4a9ab0], [0.46, 0.44, 0.08, 0xc8302a]]) p.cyl(0.032, 0.036, h, { at: [x, h / 2, z], color: c, mat: "gloss", seg: 9 });
    p.box(0.22, 0.03, 0.14, { at: [0.05, 0.015, 0.42], rot: [0, 0.3, 0], color: 0x15121a, mat: "gloss", bevel: 0.008 }); if (i === 1) { p.cyl(0.05, 0.04, 0.16, { at: [-0.12, 0.08, 0.3], color: 0x9adac8, mat: "gloss", seg: 10 }); for (let k = 0; k < 5; k += 1) p.sphere(0.055, { at: [-0.12 + Math.cos(k * 1.3) * 0.06, 0.24 + (k % 2) * 0.05, 0.3 + Math.sin(k * 1.3) * 0.06], color: [0xf25c8a, 0xffd27a][k % 2], seg: 7 }); }
    p.group({ at: [0, -0.84, 0.95] }, () => { p.cyl(0.22, 0.2, 0.1, { at: [0, 0.5, 0], color: 0xb02450, mat: "satin", seg: 20 }); p.torus(0.21, 0.014, { at: [0, 0.46, 0], rot: FLAT, color: PAL.gold, mat: "metal", seg: 22 }); p.post(0.028, 0.46, { color: PAL.gold, mat: "metal", seg: 8 }); p.cyl(0.18, 0.2, 0.025, { at: [0, 0.013, 0], color: PAL.gold, mat: "metal", seg: 16 }); });
  });
  p.light({ at: [0, 2.9, 1.1], color: 0xffd9a8, intensity: 9, distance: 6, halo: 0 });
}, { solid: [4.5, 0.7] });

/** Cork rider board on a wall, 1.8 × 1.2. `y` of the placement is its centre height. */
defineProp("riderBoard", (p) => {
  p.grounding = 0; p.box(1.96, 1.36, 0.07, { at: [0, 0, 0.04], color: PAL.oak, mat: "gloss", bevel: 0.025 });
  p.picture(1.8, 1.2, { key: "rider-board", at: [0, 0, 0.08], res: 512, lit: true, finish: { roughness: 0.95, emissive: 0x1a120c }, draw: (ctx, w, h) => {
    ctx.fillStyle = "#b07a44"; ctx.fillRect(0, 0, w, h); for (let i = 0; i < 900; i += 1) { ctx.fillStyle = i % 2 ? "rgba(80,44,18,0.35)" : "rgba(230,180,120,0.35)"; ctx.fillRect(hash2(i, 1) * w, hash2(i, 2) * h, 3, 2); }
    const note = (x, y, nw, nh, r, col, draw) => { ctx.save(); ctx.translate(x * w, y * h); ctx.rotate(r); ctx.shadowColor = "rgba(30,10,0,0.5)"; ctx.shadowBlur = 6; ctx.fillStyle = col; ctx.fillRect(-nw * w / 2, -nh * h / 2, nw * w, nh * h); ctx.shadowBlur = 0; draw(nw * w, nh * h); ctx.fillStyle = "#d8202e"; ctx.beginPath(); ctx.arc(0, -nh * h * 0.44, 7, 0, 7); ctx.fill(); ctx.restore(); };
    note(0.27, 0.5, 0.42, 0.86, -0.03, "#fbf4e2", (nw, nh) => { label(ctx, "THE RIDER", 0, -nh * 0.33, nh * 0.13, { color: "#8a1420" }); ["1 green sofa (velvet)", "6 towels, black", "1 piano, in tune-ish", "M&Ms. NO BROWN ONES", "Gumbo, unattended", "Nobody named Kevin"].forEach((t, i) => label(ctx, t, -nw * 0.43, nh * (-0.18 + i * 0.11), nh * 0.068, { font: FONT_UI, weight: "600", color: i === 3 ? "#c82a2a" : "#2a2028", align: "left", max: nw * 0.86 })); });
    note(0.66, 0.29, 0.26, 0.44, 0.06, "#ffe27a", (nw, nh) => { label(ctx, "ON STAGE", 0, -nh * 0.12, nh * 0.18, { font: FONT_UI, weight: "800", color: "#3a2010" }); label(ctx, "9:00 (9:40)", 0, nh * 0.16, nh * 0.2, { font: FONT_SCRIPT, color: "#b02030" }); });
    note(0.85, 0.66, 0.24, 0.5, -0.07, "#bfe6e0", (nw, nh) => label(ctx, "set list", 0, 0, nh * 0.24, { font: FONT_SCRIPT, color: "#1f5a78" }));
    note(0.61, 0.76, 0.2, 0.34, 0.09, "#f6b8c8", (nw, nh) => label(ctx, "call mom", 0, 0, nh * 0.26, { font: FONT_SCRIPT, color: "#6a1c3a", max: nw * 0.9 }));
  } });
});

/** Low table with the famous bowl of candy, magazines and a coffee ring or two. */
defineProp("candyTable", (p) => {
  p.box(1.7, 0.07, 0.8, { at: [0, 0.42, 0], color: PAL.walnut, mat: "lacquer", bevel: 0.03 }); p.mirror((s) => p.mirror((t) => p.cyl(0.03, 0.02, 0.4, { at: [s * 0.72, 0.2, t * 0.28], color: PAL.gold, mat: "metal", seg: 8 })));
  p.lathe([[0.001, 0], [0.12, 0], [0.15, 0.03], [0.27, 0.15], [0.28, 0.17], [0.24, 0.16], [0.001, 0.09]], { at: [0, 0.455, 0.04], color: 0xe8f4f4, mat: "gloss", seg: 28 });
  const tones = [0xe0302a, 0xf0c02a, 0x2a8ae0, 0x3ab04a, 0xf0802a];
  for (let i = 0; i < 95; i += 1) { const a = p.rand() * 6.28; const r = Math.sqrt(p.rand()) * 0.235; p.sphere(0.028, { at: [Math.cos(a) * r, 0.585 + (0.235 - r) * 0.34 + p.rand() * 0.014, 0.04 + Math.sin(a) * r], scale: [1, 0.6, 1], rot: [p.rand(), 0, p.rand()], color: tones[i % 5], mat: "gloss", seg: 7 }); }
  [[0.55, -0.12, 0.3, 0xd8902a], [0.57, -0.1, 0.12, 0x1f5a78]].forEach(([x, z, r, c], i) => p.box(0.3, 0.016, 0.4, { at: [x, 0.466 + i * 0.017, z], rot: [0, r, 0], color: c, mat: "gloss", bevel: 0 }));
  p.cyl(0.05, 0.042, 0.1, { at: [-0.5, 0.505, 0.14], color: 0xf4ead4, mat: "gloss", seg: 12 }); p.cyl(0.044, 0.044, 0.004, { at: [-0.5, 0.554, 0.14], color: 0x3a1c0c, seg: 12 }); bottle(p, -0.62, 0.455, -0.16, 0.2, 0x8a4a1a); bottle(p, -0.48, 0.455, -0.2, 0.2, 0x2a7a4a);
  p.light({ at: [0, 2.9, 0.6], color: 0xffcf98, intensity: 8, distance: 5.5, halo: 0 });
}, { solid: [1.7, 0.8] });

/** Glass-door drinks fridge. */
defineProp("miniFridge", (p, { c = 0xb02430 }) => {
  p.block(0.76, 1.12, 0.62, { color: c, mat: "lacquer", bevel: 0.05 }); p.box(0.6, 0.8, 0.02, { at: [0, 0.62, 0.306], color: 0x9ae0ff, grad: 0xf0fbff, mat: "glow", boost: 0.7, bevel: 0 });
  for (let r = 0; r < 3; r += 1) { p.box(0.58, 0.015, 0.05, { at: [0, 0.26 + r * 0.25, 0.32], color: PAL.chrome, mat: "metal", bevel: 0 }); for (let i = 0; i < 6; i += 1) p.cyl(0.036, 0.036, r === 2 ? 0.12 : 0.17, { at: [-0.23 + i * 0.092, 0.27 + r * 0.25 + (r === 2 ? 0.06 : 0.085), 0.33], color: [0xe0402a, 0x2a8a5a, 0xf0b02a, 0x3a6ad0][(i + r) % 4], mat: "gloss", seg: 8 }); }
  p.box(0.66, 0.86, 0.02, { at: [0, 0.62, 0.38], color: 0xd8f0ff, mat: "glass", bevel: 0 }); p.box(0.03, 0.4, 0.04, { at: [0.3, 0.66, 0.41], color: PAL.chrome, mat: "metal", bevel: 0.01 }); p.box(0.5, 0.1, 0.36, { at: [0, 1.17, 0], color: 0xf0c03a, mat: "gloss", bevel: 0.03 }); for (let i = 0; i < 3; i += 1) p.sphere(0.07, { at: [-0.12 + i * 0.13, 1.26, 0.02], color: [0xe07a2a, 0xd8302a, 0xe8b83a][i], mat: "satin", seg: 10 });
  p.halo({ at: [0, 0.65, 0.6], color: 0x9ae0ff, size: 1.4, alpha: 0.26 });
}, { solid: [0.8, 0.7] });

/** Upright piano, 1.6 wide, back to the wall, bench on +Z. */
defineProp("uprightPiano", (p, { c = 0x3a1a10 }) => {
  p.block(1.6, 1.24, 0.4, { at: [0, 0, -0.14], color: c, mat: "gloss", bevel: 0.03 }); p.box(1.68, 0.06, 0.5, { at: [0, 1.27, -0.12], color: c, mat: "lacquer", bevel: 0.02 }); p.box(1.6, 0.12, 0.36, { at: [0, 0.68, 0.2], color: c, mat: "lacquer", bevel: 0.03 });
  p.mirror((s) => { p.block(0.1, 0.72, 0.1, { at: [s * 0.74, 0, 0.32], color: c, mat: "gloss", bevel: 0.03 }); p.box(0.52, 0.34, 0.015, { at: [s * 0.44, 1.0, 0.068], color: 0x5a2c1a, mat: "lacquer", bevel: 0.006 }); p.cyl(0.02, 0.02, 0.05, { at: [s * 0.6, 1.02, 0.12], rot: FLAT, color: PAL.gold, mat: "metal", seg: 8 }); candle(p, s * 0.6, 1.04, 0.17, 0.1); });
  for (let i = 0; i < 32; i += 1) p.box(0.042, 0.02, 0.18, { at: [-0.7 + i * 0.0452, 0.752, 0.26], color: 0xfffaf0, mat: "gloss", bevel: 0 }); for (let i = 0; i < 31; i += 1) if (![2, 6].includes(i % 7)) p.box(0.024, 0.026, 0.1, { at: [-0.677 + i * 0.0452, 0.768, 0.22], color: 0x0c0a10, mat: "gloss", bevel: 0 });
  p.box(0.44, 0.28, 0.012, { at: [0, 0.98, 0.1], rot: [-0.18, 0, 0], color: 0xfff4dc, bevel: 0 }); for (let i = 0; i < 5; i += 1) p.box(0.36, 0.008, 0.004, { at: [0, 0.89 + i * 0.045, 0.122 - i * 0.008], rot: [-0.18, 0, 0], color: 0x3a3038, bevel: 0 });
  p.box(0.84, 0.1, 0.36, { at: [0, 0.47, 0.82], color: 0x1c7048, mat: "satin", bevel: 0.04 }); p.mirror((s) => p.mirror((t) => p.post(0.024, 0.43, { at: [s * 0.34, 0, 0.82 + t * 0.12], color: c, mat: "gloss", seg: 8 })));
  p.cyl(0.08, 0.06, 0.16, { at: [-0.42, 1.38, -0.12], color: 0x2a7a8a, mat: "gloss", seg: 14 }); for (let i = 0; i < 6; i += 1) p.sphere(0.06, { at: [-0.42 + Math.cos(i) * 0.08, 1.52 + (i % 3) * 0.04, -0.12 + Math.sin(i) * 0.07], color: [0xf25c8a, 0xffd27a, 0xf4ead4][i % 3], seg: 8 }); p.box(0.24, 0.3, 0.03, { at: [0.4, 1.45, -0.14], rot: [-0.15, -0.2, 0], color: PAL.gold, mat: "metal", bevel: 0.01 });
}, { solid: [1.6, 1] });

/** Guitar cases: two stacked, one open on red plush with a guitar inside. */
defineProp("guitarCases", (p) => {
  const plan = [[0.62, -0.1], [0.62, 0.1], [0.1, 0.12], [-0.06, 0.17], [-0.2, 0.15], [-0.36, 0.22], [-0.54, 0.2], [-0.64, 0.08], [-0.64, -0.08], [-0.54, -0.2], [-0.36, -0.22], [-0.2, -0.15], [-0.06, -0.17], [0.1, -0.12]].map(([x, z]) => [x, z * 1.15]);
  const shell = (y, h, c) => { slab(p, plan, y, h, { color: c, mat: "satin", bevel: 0.03 }); p.box(1.3, 0.016, 0.02, { at: [0, y + h * 0.6, 0.02], color: PAL.gold, mat: "metal", bevel: 0 }); };
  p.group({ at: [-0.05, 0, -0.42], rot: [0, 0.12, 0] }, () => shell(0.03, 0.14, 0x3a1c12)); p.group({ at: [0.05, 0.2, -0.4], rot: [0, -0.16, 0] }, () => { shell(0.02, 0.14, 0x1c1a24); p.torus(0.07, 0.014, { at: [-0.1, 0.12, 0.24], color: PAL.gold, mat: "metal", arc: Math.PI, seg: 12, tubeSeg: 5 }); [[-0.4, 0xe0402a], [-0.25, 0xf0c03a], [0.2, 0x3aa0a8]].forEach(([x, c]) => p.cyl(0.06, 0.06, 0.006, { at: [x, 0.196, 0.02], color: c, mat: "gloss", seg: 12 })); });
  p.group({ at: [0, 0, 0.28], rot: [0, -0.06, 0] }, () => { shell(0.02, 0.1, 0x5a3018); slab(p, plan.map(([x, z]) => [x * 0.94, z * 0.86]), 0.12, 0.03, { color: 0xb01c34, mat: "fabric", bevel: 0 }); p.group({ at: [-0.56, 0.2, 0], rot: [-HALF, 0, -HALF], scale: 1 }, () => guitar(p, 0xe0a83a)); });
}, { solid: [1.4, 1.1] });

/** Rolling rail of stage costumes, 2 wide. */
defineProp("costumeRail", (p, { w = 2 }) => {
  p.mirror((s) => { p.post(0.022, 1.72, { at: [s * w / 2, 0.06, 0], color: PAL.chrome, mat: "metal", seg: 8 }); p.box(0.05, 0.05, 0.6, { at: [s * w / 2, 0.08, 0], color: PAL.chrome, mat: "metal", bevel: 0.015 }); p.mirror((t) => p.sphere(0.045, { at: [s * w / 2, 0.045, t * 0.27], color: 0x1c1a24, seg: 8 })); }); p.cyl(0.02, 0.02, w, { at: [0, 1.76, 0], rot: [0, 0, HALF], color: PAL.chrome, mat: "metal", seg: 8 });
  const tones = [0xd8a03a, 0xb02450, 0x1c1a24, 0x2a8a9a, 0xe8e0d0, 0x7a3ab0, 0xc8302a, 0x1c7048];
  for (let i = 0; i < 8; i += 1) { const c = tones[i]; const h = 0.8 + (i % 3) * 0.14; p.group({ at: [-w / 2 + 0.2 + i * ((w - 0.4) / 7), 1.72, 0], rot: [0, 0.62, 0] }, () => { p.extrude([[-0.05, 0], [0.05, 0], [0.22, -0.1], [0.2, -0.5], [0.26, -h], [-0.26, -h], [-0.2, -0.5], [-0.22, -0.1]], 0.1, { color: c, mat: i % 3 ? "satin" : "brushed", bevel: 0.03 }); for (let k = 0; k < 7; k += 1) p.sphere(0.016, { at: [(p.rand() - 0.5) * 0.34, -0.14 - p.rand() * (h - 0.25), 0.085], color: PAL.goldLight, mat: "metal", seg: 5 }); }); }
  for (let i = 0; i < 3; i += 1) p.mirror((s) => p.sphere(0.07, { at: [-0.6 + i * 0.6 + s * 0.08, 0.07, 0.1], scale: [0.7, 0.8, 1.9], color: tones[i * 2], mat: "gloss", seg: 9 }));
}, { solid: [2.1, 0.6] });

/** Low record console with a turning platter and leaning sleeves. */
defineProp("recordConsole", (p) => {
  p.mirror((s) => p.mirror((t) => p.cyl(0.03, 0.018, 0.2, { at: [s * 0.8, 0.1, t * 0.16], color: PAL.gold, mat: "metal", seg: 8 }))); p.block(1.9, 0.52, 0.5, { at: [0, 0.18, 0], color: PAL.walnut, mat: "gloss", bevel: 0.03 });
  p.box(0.86, 0.4, 0.02, { at: [-0.44, 0.44, 0.245], color: 0x1c1018, bevel: 0 }); for (let i = 0; i < 24; i += 1) p.box(0.024, 0.34 + p.rand() * 0.03, 0.02, { at: [-0.84 + i * 0.0345, 0.42, 0.26], rot: [0, 0, (p.rand() - 0.5) * 0.06], color: [0xc8302a, 0x2a7a8a, 0xf0b03a, 0x5a2a6a, 0xe8dcc4, 0x1c7048][i % 6], mat: "satin", bevel: 0 }); p.box(0.84, 0.4, 0.02, { at: [0.46, 0.44, 0.25], color: 0xa88a5a, mat: "fabric", bevel: 0 }); for (let i = 0; i < 9; i += 1) p.box(0.02, 0.38, 0.02, { at: [0.1 + i * 0.09, 0.44, 0.265], color: PAL.walnut, mat: "gloss", bevel: 0 });
  p.box(0.6, 0.06, 0.4, { at: [-0.5, 0.73, 0], color: 0xe8dcc4, mat: "gloss", bevel: 0.02 }); p.move({ at: [-0.56, 0.775, 0] }, (m) => { m.cyl(0.17, 0.17, 0.012, { color: 0x100c14, mat: "lacquer", seg: 28 }); m.cyl(0.06, 0.06, 0.016, { color: 0xd8902a, seg: 16 }); m.box(0.03, 0.004, 0.02, { at: [0.035, 0.01, 0], color: 0x7a1428, bevel: 0 }); }, (o, t) => { o.rotation.y = -t * 3.4; });
  p.tube([[-0.28, 0.79, -0.13], [-0.3, 0.8, 0.02], [-0.42, 0.79, 0.09]], 0.01, { color: PAL.chrome, mat: "metal", seg: 5 }); p.box(0.36, 0.36, 0.02, { at: [0.2, 0.9, -0.12], rot: [-0.22, 0, 0], color: 0xc8302a, mat: "satin", bevel: 0.004 }); p.box(0.36, 0.36, 0.02, { at: [0.34, 0.9, -0.09], rot: [-0.24, 0, 0], color: 0x1f6a8a, mat: "satin", bevel: 0.004 }); p.sphere(0.1, { at: [0.34, 0.91, -0.075], scale: [1, 1, 0.1], color: 0xf0c03a, seg: 14 }); p.cyl(0.07, 0.09, 0.2, { at: [0.76, 0.8, 0], color: 0xffb45a, mat: "glow", boost: 1, seg: 12 }); p.halo({ at: [0.76, 0.85, 0.1], color: 0xffa050, size: 1.1, alpha: 0.36 });
}, { solid: [1.9, 0.6] });

/** Tall fringed floor lamp. */
defineProp("fringeLamp", (p, { c = 0xe0903a }) => {
  p.lathe([[0.001, 0], [0.2, 0], [0.21, 0.03], [0.06, 0.08], [0.022, 0.2], [0.022, 1.42], [0.001, 1.42]], { color: PAL.gold, mat: "metal", seg: 16 }); p.lathe([[0.32, 0], [0.3, 0.06], [0.14, 0.3], [0.1, 0.32]], { at: [0, 1.36, 0], color: c, grad: 0xffd890, mat: "glow", boost: 0.95, seg: 22 }); p.radial(26, 0.315, () => p.box(0.012, 0.12, 0.012, { at: [0, 1.3, 0], color: PAL.goldLight, mat: "satin", bevel: 0 }));
  p.halo({ at: [0, 1.45, 0.1], color: 0xffb060, size: 2.2, alpha: 0.34 });
}, { solid: [0.5, 0.5] });

/** Backstage catering: trestle table of fruit, sandwiches and an urn. */
defineProp("greenRoomBuffet", (p, { w = 2.4 }) => {
  p.block(w, 0.78, 0.7, { color: 0x15403a, mat: "fabric", bevel: 0.03 }); for (let i = 0; i < w * 6; i += 1) p.cyl(0.05, 0.065, 0.76, { at: [-w / 2 + 0.1 + i * (w - 0.2) / (w * 6 - 1), 0.38, 0.34], color: 0x1c564e, mat: "fabric", seg: 8 }); p.box(w + 0.06, 0.04, 0.76, { at: [0, 0.8, 0], color: 0xe8dcc8, mat: "fabric", bevel: 0.012 });
  p.cyl(0.3, 0.2, 0.05, { at: [-0.75, 0.86, 0], color: PAL.goldLight, mat: "metal", seg: 24 }); const fruit = [0xd8302a, 0xe8b83a, 0x6a2a7a, 0x5aa04a, 0xe07a2a]; for (let i = 0; i < 22; i += 1) { const a = i * 2.4; const r = 0.2 * Math.sqrt(1 - i / 24); p.sphere(0.06, { at: [-0.75 + Math.cos(a) * r, 0.92 + i * 0.011, Math.sin(a) * r], color: fruit[i % 5], mat: "gloss", seg: 8 }); }
  p.box(0.66, 0.025, 0.42, { at: [0.05, 0.835, 0.02], color: PAL.chrome, mat: "metal", bevel: 0.01 }); for (let i = 0; i < 10; i += 1) p.extrude([[-0.07, 0], [0.07, 0], [0, 0.1]], 0.08, { at: [-0.18 + (i % 5) * 0.115, 0.85, -0.08 + Math.floor(i / 5) * 0.2], color: 0xe8c890, bevel: 0.006 });
  p.lathe([[0.001, 0], [0.15, 0], [0.15, 0.36], [0.1, 0.44], [0.03, 0.46], [0.001, 0.5]], { at: [0.82, 0.82, -0.05], color: PAL.chrome, mat: "metal", seg: 22 }); p.cyl(0.02, 0.02, 0.1, { at: [0.82, 0.9, 0.14], rot: FLAT, color: 0x15121a, seg: 8 }); for (let i = 0; i < 4; i += 1) p.cyl(0.045, 0.035, 0.09, { at: [0.52 + (i % 2) * 0.1, 0.865, 0.12 + Math.floor(i / 2) * 0.1], color: 0xf4ead4, mat: "gloss", seg: 10 });
}, { solid: [2.4, 0.8] });

/** Wall of gig posters, `w` × 1.5. `y` of the placement is its centre height. */
defineProp("gigPosters", (p, { w = 3 }) => {
  p.grounding = 0; const n = Math.round(w / 0.95);
  for (let i = 0; i < n; i += 1) { const x = -w / 2 + (i + 0.5) * (w / n); const dy = (i % 2) * 0.12 - 0.06; p.box(0.82, 1.14, 0.04, { at: [x, dy, 0.03], rot: [0, 0, (i % 3 - 1) * 0.03], color: 0x15121a, mat: "gloss", bevel: 0.01 });
    p.picture(0.76, 1.08, { key: `gig-${i}`, at: [x, dy, 0.056], rot: [0, 0, (i % 3 - 1) * 0.03], res: 192, lit: true, finish: { roughness: 0.6, emissive: 0x181010 }, draw: (ctx, cw, h) => { const [bg, a, , pale] = FOLK[i % 4]; ctx.fillStyle = bg; ctx.fillRect(0, 0, cw, h); ctx.save(); ctx.translate(cw * 0.1, h * 0.2); folkArt(["guitar", "sun", "heart", "hand"][i % 4], i + 1)(ctx, cw * 0.8, h * 0.5); ctx.restore(); label(ctx, ["DELTA DEBT", "The Tilts", "Muddy Rivers", "SPLIT ACES"][i % 4], cw / 2, h * 0.11, h * 0.1, { color: pale, max: cw * 0.88 }); label(ctx, "LIVE TONIGHT", cw / 2, h * 0.79, h * 0.075, { font: FONT_UI, weight: "800", color: a, max: cw * 0.86 }); label(ctx, "sold out-ish", cw / 2, h * 0.9, h * 0.08, { font: FONT_SCRIPT, color: pale }); } }); }
});
