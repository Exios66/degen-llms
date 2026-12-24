/** Nightlife wing: Betty's Bar, Skyfall Lounge, the Velvet Ledger and House of Blues. */
import { FONT_DISPLAY, FONT_SCRIPT, FONT_UI, PAL, SHARED, css, defineProp, hash2 } from "../kit.js";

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

/**
 * Art-deco rug or inlay. Kinds: "fan" (scales), "sun" (rays from the foot), "orbit" (rings and stars),
 * "check" (small tiles round a starburst),
 * "googie" (boomerangs and atoms), "mat" (woven palm). `round` drops the corners.
 */
defineProp("decoRug", (p, { w = 5, d = 4, kind = "fan", c = 0x123c34, c2 = 0xd9a24a, c3 = 0x0a1c1c, round = false, gloss = false, y = 0.02 }) => {
  p.grounding = 0; p.shadow = false; const dd = round ? w : d;
  p.picture(w, dd, { key: `deco-${kind}-${w}-${dd}-${c}-${c2}-${c3}-${round}`, at: [0, y, 0], rot: FLOOR, res: Math.min(1536, 128 * Math.max(w, 5)), lit: true, transparent: round, finish: gloss ? { roughness: kind === "googie" ? 0.5 : 0.22, envMapIntensity: 1.1 } : { roughness: 1 }, draw: (ctx, cw, ch) => {
    const u = cw / w; const cx = cw / 2; const cy = ch / 2; const TAU = Math.PI * 2;
    const line = (color, lw, path) => { ctx.strokeStyle = color; ctx.lineWidth = lw * u; ctx.beginPath(); path(); ctx.stroke(); };
    ctx.beginPath(); if (round) ctx.arc(cx, cy, cx, 0, 7); else ctx.rect(0, 0, cw, ch); ctx.clip(); ctx.fillStyle = css(c); ctx.fillRect(0, 0, cw, ch);
    if (kind === "fan") {
      const s = u * 0.5; let r = Math.ceil(ch / (s * 0.5)) + 2;
      for (; r >= 0; r -= 1) for (let k = -1; k < cw / s + 1; k += 1) { const x = (k + (r % 2) / 2) * s; const y = ch - r * s * 0.5 + s * 0.5; [[0.5, c3], [0.46, c2], [0.43, c], [0.32, c2], [0.3, c3], [0.16, c2], [0.13, c]].forEach(([q, col]) => { ctx.fillStyle = css(col); ctx.beginPath(); ctx.arc(x, y, s * q, 0, 7); ctx.fill(); }); }
    } else if (kind === "sun") {
      for (let i = 0; i < 36; i += 1) { const a = Math.PI + (i / 36) * Math.PI; ctx.fillStyle = css([c, c3, shade(c, 0.66), c3][i % 4]); ctx.beginPath(); ctx.moveTo(cx, ch); ctx.arc(cx, ch, cw + ch, a, a + Math.PI / 36 + 0.004); ctx.fill(); line(css(c2, 0.75), i % 4 ? 0.018 : 0.04, () => { ctx.moveTo(cx, ch); ctx.lineTo(cx + Math.cos(a) * cw * 1.5, ch + Math.sin(a) * cw * 1.5); }); }
      [[0.62, c2], [0.6, c3], [0.46, c2], [0.44, c], [0.28, c2], [0.26, c3]].forEach(([q, col]) => { ctx.fillStyle = css(col); ctx.beginPath(); ctx.arc(cx, ch, Math.min(cx, ch) * q, 0, 7); ctx.fill(); });
    } else if (kind === "orbit") {
      for (let i = 0; i < 260; i += 1) { ctx.fillStyle = css(0xdfe8ff, 0.15 + hash2(i, 1) * 0.6); ctx.beginPath(); ctx.arc(hash2(i, 2) * cw, hash2(i, 3) * ch, 0.6 + hash2(i, 4) * 1.8, 0, 7); ctx.fill(); }
      const m = Math.min(cx, cy); [0.28, 0.46, 0.66, 0.86].forEach((q, i) => { line(css(c2, 0.9), 0.018, () => ctx.arc(cx, cy, m * q, 0, 7)); const a = i * 2.1 + 0.6; const x = cx + Math.cos(a) * m * q; const y = cy + Math.sin(a) * m * q; ctx.fillStyle = css(i % 2 ? c2 : 0xe8f0ff); ctx.beginPath(); ctx.arc(x, y, u * (0.1 + (i % 3) * 0.04), 0, 7); ctx.fill(); line(css(c), 0.03, () => ctx.arc(x, y, u * 0.07, 0, 7)); });
      for (let i = 0; i < 16; i += 1) { const a = (i / 16) * TAU; ctx.fillStyle = css(i % 2 ? c2 : 0xe8d8b8); ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * m * (i % 2 ? 0.17 : 0.24), cy + Math.sin(a) * m * (i % 2 ? 0.17 : 0.24)); ctx.lineTo(cx + Math.cos(a + 0.35) * m * 0.07, cy + Math.sin(a + 0.35) * m * 0.07); ctx.lineTo(cx + Math.cos(a - 0.35) * m * 0.07, cy + Math.sin(a - 0.35) * m * 0.07); ctx.fill(); }
    } else if (kind === "check") {
      const s = u / 2; for (let y = 0; y < ch / s; y += 1) for (let x = 0; x < cw / s; x += 1) { ctx.fillStyle = css(shade((x + y) % 2 ? c : c3, 0.94 + hash2(x, y, 3) * 0.12)); ctx.fillRect(x * s, y * s, s + 1, s + 1); }
      const R = Math.min(cx, cy) * 0.74; [[1.06, c2], [1, c], [0.94, shade(c2, 0.8)], [0.9, c3]].forEach(([q, col]) => { ctx.fillStyle = css(col); ctx.beginPath(); ctx.arc(cx, cy, R * q, 0, 7); ctx.fill(); });
      for (let i = 0; i < 16; i += 1) { const a = (i / 16) * TAU; const r = R * (i % 4 === 0 ? 0.86 : i % 2 ? 0.46 : 0.66); ctx.fillStyle = css([c2, 0xf4ead4, c][i % 3]); ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.lineTo(cx + Math.cos(a + 0.8) * R * 0.09, cy + Math.sin(a + 0.8) * R * 0.09); ctx.lineTo(cx + Math.cos(a - 0.8) * R * 0.09, cy + Math.sin(a - 0.8) * R * 0.09); ctx.fill(); ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, u * 0.055, 0, 7); ctx.fill(); }
    } else if (kind === "googie") {
      for (let i = 0; i < w * d * 9; i += 1) { ctx.fillStyle = css([c2, 0xf4ead4, c3, 0xff7a6a][i % 4], 0.55); ctx.beginPath(); ctx.arc(hash2(i, 1) * cw, hash2(i, 2) * ch, u * (0.02 + hash2(i, 3) * 0.035), 0, 7); ctx.fill(); }
      const cell = 1.9; for (let gy = 0; gy < d / cell; gy += 1) for (let gx = 0; gx < w / cell; gx += 1) {
        const k = gx * 7 + gy * 3; ctx.save(); ctx.translate((gx + 0.5 + (hash2(k, 5) - 0.5) * 0.4 + (gy % 2) * 0.3) * cell * u, (gy + 0.5 + (hash2(k, 6) - 0.5) * 0.4) * cell * u); ctx.rotate(hash2(k, 7) * TAU); ctx.scale(u, u);
        const col = [c2, 0xf4ead4, 0xff7a6a, 0xffc24a][k % 4]; if (k % 3) { ctx.fillStyle = css(c3, 0.7); ctx.translate(0.05, 0.06); for (const pass of [0, 1]) { ctx.beginPath(); ctx.moveTo(-0.62, 0.3); ctx.quadraticCurveTo(-0.2, -0.38, 0, -0.38); ctx.quadraticCurveTo(0.2, -0.38, 0.62, 0.3); ctx.quadraticCurveTo(0.52, 0.42, 0.42, 0.33); ctx.quadraticCurveTo(0.12, 0, 0, 0); ctx.quadraticCurveTo(-0.12, 0, -0.42, 0.33); ctx.quadraticCurveTo(-0.52, 0.42, -0.62, 0.3); ctx.fill(); if (!pass) { ctx.fillStyle = css(col); ctx.translate(-0.05, -0.06); } } } else { ctx.strokeStyle = css(col); ctx.fillStyle = css(col); ctx.lineWidth = 0.03; for (let i = 0; i < 8; i += 1) { const a = (i / 8) * TAU; const l = i % 2 ? 0.3 : 0.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * l, Math.sin(a) * l); ctx.stroke(); ctx.beginPath(); ctx.arc(Math.cos(a) * l, Math.sin(a) * l, 0.05, 0, 7); ctx.fill(); } }
        ctx.restore();
      }
    } else {
      const s = u * 0.2; for (let y = 0; y < ch / s; y += 1) for (let x = 0; x < cw / s; x += 1) { const over = (x + y) % 2; ctx.fillStyle = css(shade(over ? c : c3, 0.85 + hash2(x, y, 5) * 0.3)); ctx.fillRect(x * s, y * s, s + 1, s + 1); ctx.fillStyle = "rgba(40,20,8,0.28)"; if (over) ctx.fillRect(x * s, y * s + s * 0.86, s, s * 0.14); else ctx.fillRect(x * s + s * 0.86, y * s, s * 0.14, s); }
    }
    for (const [m, lw, col] of kind === "check" ? [[0.1, 0.2, c2]] : [[0.09, 0.2, c3], [0.24, 0.05, c2], [0.36, 0.03, c2]]) line(css(col), lw, () => (round ? ctx.arc(cx, cy, cx - m * u, 0, 7) : ctx.rect(m * u, m * u, cw - m * u * 2, ch - m * u * 2)));
  } });
  if (!round && !gloss) p.mirror((s) => { for (let i = 0; i < d * 9; i += 1) p.box(0.1, 0.006, 0.018, { at: [s * (w / 2 + 0.05), 0.012, -d / 2 + (i + 0.5) / 9], color: c2, bevel: 0 }); });
});

/** Curved swivel chair: a channelled velvet shell on a brass foot. Seat height 0.42. */
defineProp("tubChair", (p, { c = 0x1f3a5c, trim = PAL.gold }) => {
  p.lathe([[0.001, 0], [0.26, 0], [0.27, 0.025], [0.08, 0.06], [0.06, 0.2], [0.001, 0.2]], { color: trim, mat: "metal", seg: 20 });
  p.cyl(0.4, 0.34, 0.14, { at: [0, 0.27, 0], color: shade(c, 0.75), mat: "satin", seg: 26 }); p.cyl(0.36, 0.38, 0.12, { at: [0, 0.38, 0.02], color: c, mat: "satin", seg: 26 });
  const n = 13; for (let i = 0; i < n; i += 1) { const t = -2 + (i / (n - 1)) * 4; const h = 0.5 - Math.abs(t) * 0.09; p.capsule(0.078, h - 0.1, { at: [Math.sin(t) * 0.42, 0.24 + h / 2, -Math.cos(t) * 0.42], rot: [0, -t, 0], scale: [1.08, 1, 0.8], color: c, mat: "satin", seg: 9 }); }
  slab(p, sector(0.46, 0.5, 2, 18), 0.24, 0.05, { color: trim, mat: "metal", bevel: 0 });
}, { solid: [0.9, 0.9] });

/** Brass and glass drinks trolley. */
defineProp("barCart", (p) => {
  p.mirror((s) => p.mirror((t) => { p.post(0.016, 0.86, { at: [s * 0.42, 0.06, t * 0.22], color: PAL.gold, mat: "metal", seg: 7 }); p.torus(0.055, 0.016, { at: [s * 0.42, 0.055, t * 0.22], color: 0x15121a, mat: "gloss", seg: 12, tubeSeg: 5 }); }));
  for (const y of [0.28, 0.76]) { p.box(0.86, 0.02, 0.46, { at: [0, y, 0], color: 0x14101a, mat: "lacquer", bevel: 0.005 }); p.mirror((s) => { p.box(0.88, 0.02, 0.016, { at: [0, y + 0.07, s * 0.23], color: PAL.gold, mat: "metal", bevel: 0 }); p.box(0.016, 0.02, 0.46, { at: [s * 0.43, y + 0.07, 0], color: PAL.gold, mat: "metal", bevel: 0 }); }); }
  for (let i = 0; i < 5; i += 1) bottle(p, -0.3 + i * 0.12, 0.29, -0.06, 0.17 + (i % 3) * 0.03, SPIRITS[i * 2 % 8]); for (let i = 0; i < 3; i += 1) bottle(p, -0.32 + i * 0.12, 0.77, -0.1, 0.18 + (i % 2) * 0.04, SPIRITS[(i * 3 + 1) % 8]);
  p.cyl(0.11, 0.09, 0.17, { at: [0.22, 0.855, -0.04], color: PAL.chrome, mat: "metal", seg: 18 }); for (let i = 0; i < 6; i += 1) p.box(0.05, 0.05, 0.05, { at: [0.22 + Math.cos(i) * 0.05, 0.94, -0.04 + Math.sin(i) * 0.05], rot: [i, i, 0], color: 0xe8f6ff, mat: "gloss", bevel: 0.01 }); for (let i = 0; i < 3; i += 1) tumbler(p, -0.2 + i * 0.13, 0.77, 0.12, [0xffb65a, 0xff7a9a, 0x9ad8c8][i]);
  p.halo({ at: [0, 0.95, 0.1], color: 0xffc27a, size: 1, alpha: 0.22 });
}, { solid: [0.9, 0.5] });

// ─── Tiki ──────────────────────────────────────────────────────────────────

/** Bamboo pole between two heights at one spot, with its rings. */
function bamboo(p, x, z, h, r = 0.06, y = 0) {
  p.cyl(r, r * 1.06, h, { at: [x, y + h / 2, z], color: 0xc89a4a, grad: 0x9a6a2c, mat: "gloss", seg: 9 });
  for (let k = 0.3; k < h; k += 0.42) p.torus(r * 1.03, 0.012, { at: [x, y + k, z], rot: FLAT, color: 0x7a4e1e, seg: 9, tubeSeg: 4 });
}

/** Small palm for models: a leaning trunk and drooping blades. */
function toyPalm(p, x, y, z, h, lean = 0.2) {
  p.tube([[x, y, z], [x + lean * 0.4, y + h * 0.5, z], [x + lean, y + h, z]], 0.035, { color: 0x8a5a30, seg: 6, steps: 8 });
  for (let i = 0; i < 7; i += 1) { const a = i * 0.9; p.tube([[x + lean, y + h, z], [x + lean + Math.cos(a) * 0.2, y + h + 0.08, z + Math.sin(a) * 0.2], [x + lean + Math.cos(a) * 0.42, y + h - 0.12, z + Math.sin(a) * 0.42]], 0.035, { color: i % 2 ? 0x2f9a5a : 0x1f7a4c, mat: "leaf", seg: 4, steps: 5 }); }
}

/**
 * Betty's volcano: a basalt cone in a lagoon, lava running down four sides,
 * ducks on patrol round the moat. It erupts whenever somebody orders the special.
 */
defineProp("tikiVolcano", (p) => {
  p.lathe([[1.42, 0], [1.72, 0], [1.76, 0.16], [1.7, 0.34], [1.5, 0.36], [1.42, 0.3]], { color: 0x3a3440, mat: "satin", seg: 40 });
  for (let i = 0; i < 26; i += 1) { const a = (i / 26) * Math.PI * 2; p.blobby(0.17 + (i % 3) * 0.03, { at: [Math.cos(a) * 1.62, 0.3, Math.sin(a) * 1.62], color: [0x5a5060, 0x4a4250, 0x6a5e6a][i % 3], detail: 0 }); }
  p.cyl(1.52, 1.52, 0.02, { at: [0, 0.27, 0], color: 0x18b8c0, grad: 0x0f7f9a, mat: "glow", boost: 0.7, seg: 40 }); p.torus(1.05, 0.03, { at: [0, 0.285, 0], rot: FLAT, color: 0xbff8f0, mat: "glow", boost: 0.9, seg: 40, tubeSeg: 4 });
  // The cone, stacked from boulders
  const R = (y) => 0.28 + 0.78 * (1 - y / 2.3) ** 1.35; const rock = [0x4a3038, 0x3a2630, 0x5a3a3a, 0x33222c];
  p.lathe([[1.06, 0.1], [R(0.5), 0.6], [R(1.1), 1.2], [R(1.7), 1.8], [0.3, 2.42], [0.2, 2.3], [0.001, 2.2]], { color: 0x33222c, seg: 18 });
  for (let r = 0; r < 9; r += 1) { const y = 0.24 + r * 0.25; const n = Math.round(15 - r * 1.05); for (let i = 0; i < n; i += 1) { const a = ((i + (r % 2) / 2) / n) * Math.PI * 2; const q = R(y); const s = 0.25 - r * 0.012; p.blobby(s, { at: [Math.cos(a) * q, y, Math.sin(a) * q], scale: [1, 0.78, 1], rot: [i, r, 0], color: rock[(i * 7 + r) % 4], detail: 1, rough: 0.5 }); } }
  // Lava: four winding rivers, brighter toward the top
  [0.5, 1.75, 3.3, 4.75].forEach((a0, k) => {
    const pts = Array.from({ length: 9 }, (_, i) => { const y = 2.42 - i * 0.265; const a = a0 + Math.sin(i * 1.3 + k) * 0.17; const q = R(Math.max(0, Math.min(2.3, y))) + 0.17; return [Math.cos(a) * q, y, Math.sin(a) * q]; });
    p.tube(pts, 0.085, { color: 0xff6a1a, grad: 0xffc24a, mat: "glow", boost: 1.6, seg: 7, steps: 30 }); p.tube(pts.map(([x, y, z]) => [x * 1.05, y + 0.02, z * 1.05]), 0.035, { color: 0xffe07a, mat: "glow", boost: 1.9, seg: 5, steps: 24 });
    p.halo({ at: pts[8], color: 0xff7a2a, size: 1.3, alpha: 0.5, flicker: 0.1 });
  });
  p.cyl(0.24, 0.2, 0.06, { at: [0, 2.4, 0], color: 0xffd05a, mat: "glow", boost: 2, seg: 18 });
  for (let i = 0; i < 9; i += 1) { const a = i * 0.7; p.blobby(0.13, { at: [Math.cos(a) * 0.3, 2.44, Math.sin(a) * 0.3], color: rock[i % 4], detail: 1 }); }
  // Molten blobs thrown up in turn, and steam that never quite clears
  for (let k = 0; k < 5; k += 1) p.move({ at: [0, 2.4, 0] }, (m) => { m.sphere(0.06 + (k % 2) * 0.025, { color: 0xffa83a, mat: "glow", boost: 2.4, seg: 8 }); m.halo({ at: [0, 0, 0], color: 0xff7a2a, size: 0.7, alpha: 0.6 }); }, (o, t) => { const u = (t * 0.55 + k * 0.2) % 1; const a = k * 2.4 + Math.floor(t * 0.55 + k * 0.2) * 1.7; o.position.set(Math.cos(a) * u * 0.75, u * 2.3 - u * u * 3, Math.sin(a) * u * 0.75); o.scale.setScalar(Math.max(0.01, 1 - u * 0.7)); });
  for (let k = 0; k < 4; k += 1) p.move({ at: [0, 2.6, 0] }, (m) => m.halo({ at: [0, 0, 0], color: 0xffb89a, size: 1.7, alpha: 0.2 }), (o, t) => { const u = (t * 0.11 + k * 0.25) % 1; o.position.set(Math.sin(t * 0.4 + k) * 0.2, u * 1.9, 0); o.scale.setScalar(Math.max(0.01, (0.4 + u) * Math.min(1, u * 5, (1 - u) * 5))); });
  p.halo({ at: [0, 2.6, 0], color: 0xff6a1a, size: 4.6, alpha: 0.42, flicker: 0.12 }); p.light({ at: [0, 1.9, 1.7], color: 0xff7a34, intensity: 15, distance: 8, halo: 0 });
  // Island life
  toyPalm(p, 1.12, 0.35, 0.62, 0.95, 0.28); toyPalm(p, -1.2, 0.35, 0.35, 0.8, -0.24); toyPalm(p, 0.42, 0.35, -1.2, 0.9, 0.2);
  p.group({ at: [-0.55, 0.4, 1.08], rot: [0, -0.45, 0] }, () => { p.block(0.34, 0.2, 0.26, { color: 0x9a6a34, bevel: 0.01 }); p.cone(0.27, 0.24, { at: [0, 0.31, 0], color: 0x7a5a2a, mat: "fabric", seg: 10 }); p.box(0.1, 0.13, 0.02, { at: [0, 0.08, 0.135], color: 0xffc46a, mat: "glow", boost: 1.5, bevel: 0 }); });
  p.move({ at: [0, 0.3, 0] }, (m) => [0, 0.36, 0.72, 2.6, 4.2].forEach((a, i) => m.group({ at: [Math.cos(a) * 1.3, 0, Math.sin(a) * 1.3], rot: [0, -a + Math.PI, 0], scale: i ? 1 : 1.35 }, () => { m.sphere(0.085, { at: [0, 0.05, 0], scale: [0.85, 0.75, 1.2], color: 0xffd23a, mat: "gloss", seg: 12 }); m.sphere(0.055, { at: [0, 0.14, 0.06], color: 0xffd23a, mat: "gloss", seg: 10 }); m.cone(0.024, 0.06, { at: [0, 0.135, 0.13], rot: [HALF, 0, 0], color: 0xff7a1a, seg: 7 }); if (!i) m.cyl(0.035, 0.045, 0.05, { at: [0, 0.21, 0.05], color: 0x15121a, seg: 10 }); })), (o, t) => { o.rotation.y = -t * 0.16; o.position.y = 0.3 + Math.sin(t * 2) * 0.012; });
}, { solid: [3.3, 3.3] });

/** Carved post or wall mask with coals for eyes. Three characters. `post` stands it on a stump. */
defineProp("tikiHead", (p, { v = 0, h = 1.5, post = true }) => {
  const [wood, a, b, eye] = [[0x8a5226, 0xe8b23a, 0x1f9a92, 0xff7a2a], [0x6a3a20, 0x2ab0a6, 0xd8403a, 0x6affc8], [0x9a6a34, 0xd8403a, 0xf0d8a0, 0xffc23a]][v % 3];
  if (!post) p.grounding = 0;
  p.group({ at: [0, post ? 0 : -h / 2, 0], scale: h / 1.5 }, () => {
    p.cyl(0.34, 0.3, 1.36, { at: [0, 0.7, 0], scale: [1, 1, post ? 0.82 : 0.5], color: wood, grad: shade(wood, 1.25), mat: "satin", seg: 16 });
    p.cyl(0.37, 0.37, 0.07, { at: [0, 0.05, 0], scale: [1, 1, post ? 0.86 : 0.5], color: shade(wood, 0.6), seg: 16 });
    const z = post ? 0.27 : 0.15;
    p.box(0.66, 0.11, 0.16, { at: [0, 1.06, z], color: a, mat: "satin", bevel: 0.03 });
    p.mirror((s) => { p.sphere(0.115, { at: [s * 0.15, 0.91, z], scale: [1, 0.72, 0.5], color: 0x1a0e0a, seg: 14 }); p.sphere(0.06, { at: [s * 0.15, 0.91, z + 0.05], color: eye, mat: "glow", boost: 2.1, seg: 10 }); p.halo({ at: [s * 0.15, 0.91, z + 0.12], color: eye, size: 0.5, alpha: 0.55, flicker: 0.15 }); p.box(0.07, 0.34, 0.12, { at: [s * 0.35, 0.8, z - 0.14], rot: [0, 0, s * 0.12], color: b, mat: "satin", bevel: 0.03 }); });
    p.extrude([[-0.06, 0.24], [0.06, 0.24], [0.13, 0], [-0.13, 0]], 0.15, { at: [0, 0.66, z + 0.03], color: a, bevel: 0.025 });
    p.box(0.46, 0.25, 0.1, { at: [0, 0.45, z], color: b, mat: "satin", bevel: 0.07, seg: 3 }); p.box(0.36, 0.15, 0.03, { at: [0, 0.45, z + 0.05], color: 0x1a0e0a, bevel: 0.01 });
    for (let i = 0; i < 6; i += 1) for (const s of [-1, 1]) p.cone(0.03, 0.075, { at: [-0.14 + i * 0.056, 0.45 + s * 0.04, z + 0.07], rot: s > 0 ? [Math.PI, 0, 0] : null, color: 0xf4ecd8, seg: 4 });
    for (let i = 0; i < 9; i += 1) { const k = (i - 4) / 4; p.extrude([[-0.06, 0], [0.06, 0], [0.035, 0.32], [0, 0.42], [-0.035, 0.32]], 0.04, { at: [k * 0.3, 1.34 - Math.abs(k) * 0.08, 0], rot: [0, 0, -k * 0.6], color: [b, a, 0x2f8a4a][i % 3], bevel: 0.012 }); }
    for (let i = 0; i < 5; i += 1) p.box(0.07, 0.05, 0.03, { at: [-0.2 + i * 0.1, 0.2, z - 0.02], rot: [0, 0, 0.785], color: a, bevel: 0.008 });
  });
}, { solid: [0.7, 0.6] });

/** A real pufferfish, startled, wired and lit from inside. `y` is its centre; the cord runs to 6.3. */
defineProp("pufferLamp", (p, { y = 2.3, r = 0.27, c = 0xffc46a, top = 6.3 }) => {
  p.grounding = 0; p.shadow = false;
  p.move({ at: [0, y, 0] }, (m) => {
    m.cyl(0.01, 0.01, top - y - r, { at: [0, (top - y + r) / 2, 0], color: 0x2a1a14, seg: 5 });
    m.sphere(r, { scale: [1, 0.86, 1.08], color: shade(c, 0.8), grad: c, mat: "glow", boost: 1.05, seg: 20 });
    for (let i = 0; i < 46; i += 1) { const e = Math.acos(1 - (2 * (i + 0.5)) / 46); const a = i * 2.4; const d = [Math.sin(e) * Math.cos(a), Math.cos(e) * 0.86, Math.sin(e) * Math.sin(a) * 1.08]; if (d[2] > 0.86) continue; m.cone(0.016, 0.09, { at: [d[0] * (r + 0.035), d[1] * (r + 0.035), d[2] * (r + 0.035)], rot: [Math.atan2(Math.hypot(d[0], d[2]), d[1]), Math.atan2(d[0], d[2]), 0, "YXZ"], color: 0xffe8c0, mat: "glow", boost: 0.9, seg: 4 }); }
    m.mirror((s) => { m.sphere(0.07, { at: [s * 0.13, 0.08, r * 0.95], color: 0xfff6e8, mat: "gloss", seg: 12 }); m.sphere(0.036, { at: [s * 0.135, 0.085, r * 0.95 + 0.05], color: 0x15100e, mat: "gloss", seg: 10 }); m.extrude([[0, -0.08], [0.17, -0.13], [0.2, 0], [0.17, 0.13], [0, 0.08]], 0.015, { at: [s * r * 0.92, 0, 0], rot: [0, s > 0 ? 0.4 : Math.PI - 0.4, 0], color: 0xff8a4a, mat: "glow", boost: 0.8, bevel: 0 }); });
    m.torus(0.045, 0.02, { at: [0, -0.06, r * 1.06], color: 0xff7a5a, mat: "gloss", seg: 14 }); m.extrude([[0, 0.02], [0.13, 0.13], [0.09, 0], [0.13, -0.13], [0, -0.02]], 0.015, { at: [0, 0, -r * 1.05], rot: [0, HALF, 0], color: 0xff8a4a, mat: "glow", boost: 0.8, bevel: 0 });
    m.halo({ at: [0, 0, 0], color: c, size: 2.4, alpha: 0.36 });
  }, (o, t, i) => { o.rotation.y = Math.sin(t * 0.5 + i * 1.7) * 0.5; });
});

/** Woven matting in a bamboo frame for a side wall, `w` wide, with something hung on it: board | paddles | net | canoe | null. */
defineProp("bambooWall", (p, { w = 2.7, h = 3.1, hang = null, c = 0x2ab0a6 }) => {
  p.grounding = 0; p.shadow = false;
  p.picture(w, h, { key: `lauhala-${w}-${h}`, at: [0, h / 2 + 0.1, 0.03], res: 384, lit: true, draw: (ctx, cw, ch) => { const s = cw / (w * 7); for (let y = 0; y < ch / s; y += 1) for (let x = 0; x < cw / s; x += 1) { const k = (x + (y >> 1)) % 2; ctx.fillStyle = css(shade(k ? 0xb8843e : 0x8a5a28, 0.82 + hash2(x, y, 5) * 0.32)); ctx.fillRect(x * s, y * s, s + 1, s + 1); ctx.fillStyle = "rgba(40,18,6,0.4)"; if (k) ctx.fillRect(x * s, y * s + s * 0.84, s, s * 0.16); else ctx.fillRect(x * s + s * 0.84, y * s, s * 0.16, s); } } });
  p.mirror((s) => bamboo(p, s * w / 2, 0.08, h + 0.2, 0.07)); for (const y of [0.14, h + 0.12]) p.cyl(0.06, 0.06, w + 0.2, { at: [0, y, 0.09], rot: [0, 0, HALF], color: 0xc89a4a, mat: "gloss", seg: 9 });
  p.mirror((s) => { for (const y of [0.14, h + 0.12]) for (const a of [0.7, -0.7]) p.box(0.2, 0.03, 0.03, { at: [s * w / 2, y, 0.17], rot: [0, 0, a], color: 0xe8d0a0, bevel: 0 }); });
  p.group({ at: [0, h / 2 + 0.2, 0.16] }, () => {
    if (hang === "board" || hang === "canoe") {
      const L = hang === "canoe" ? 1.24 : 1.12; const half = Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [0.3 * Math.sin(Math.PI * (0.06 + t * 0.94)) ** 0.62, -L + t * 2 * L]; });
      p.group({ rot: [0, 0, 0.16] }, () => { const outline = [...half, ...[...half].reverse().map(([x, y]) => [-x, y])]; p.extrude(outline, 0.06, { color: c, mat: "lacquer", bevel: 0.025 }); p.box(0.05, L * 1.9, 0.02, { at: [0, 0, 0.055], color: 0xf6e8cc, bevel: 0 }); for (const [y, col] of [[0.5, 0xffc24a], [0.36, 0xff5a5a], [0.22, 0xf6e8cc]]) p.box(0.53, 0.09, 0.012, { at: [0, y, 0.057], color: col, mat: "lacquer", bevel: 0 }); p.cyl(0.13, 0.13, 0.014, { at: [0, -0.3, 0.058], rot: FLAT, color: 0xff6ab0, mat: "lacquer", seg: 20 }); });
    } else if (hang === "paddles") p.mirror((s) => p.group({ rot: [0, 0, s * 0.62] }, () => { p.post(0.028, 1.5, { at: [0, -0.7, 0], color: 0x9a5a28, mat: "satin", seg: 8 }); p.sphere(0.2, { at: [0, 0.86, 0], scale: [0.8, 1.6, 0.16], color: s > 0 ? c : 0xff6a4a, mat: "lacquer", seg: 16 }); }));
    else if (hang === "net") {
      for (let i = 0; i <= 8; i += 1) { p.tube([[-1.1, 0.9 - i * 0.05, 0], [0, 0.55 - i * 0.18, 0.05], [1.1, 0.9 - i * 0.05, 0]], 0.008, { color: 0xd8c498, seg: 4, steps: 12 }); p.tube([[-1.1 + i * 0.275, 0.9, 0], [(-1.1 + i * 0.275) * 0.7, -0.3 + Math.abs(i - 4) * 0.2, 0.05]], 0.008, { color: 0xd8c498, seg: 4, steps: 4 }); }
      [[-0.45, 0.3, 0x2ad0c0, 0.17], [0.1, 0.02, 0xff7ab0, 0.2], [0.52, 0.42, 0xffc24a, 0.15], [-0.05, 0.62, 0x7ab8ff, 0.13]].forEach(([x, y, col, r]) => { p.sphere(r, { at: [x, y, 0.12], color: col, mat: "glow", boost: 0.8, seg: 16 }); p.torus(r * 1.02, 0.012, { at: [x, y, 0.12], color: 0xd8c498, seg: 16, tubeSeg: 4 }); p.halo({ at: [x, y, 0.3], color: col, size: 1.1, alpha: 0.35 }); });
    }
  });
});

/** The wall of shame. Nobody has ever been taken down from it. */
defineProp("bannedWall", (p) => {
  p.grounding = 0; p.shadow = false;
  p.picture(3, 0.5, { key: "banned-title", at: [0, 2.62, 0.05], res: 512, boost: 1, draw: (ctx, w, h) => { ctx.fillStyle = "#7a1626"; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = "#ffd98a"; ctx.lineWidth = 5; ctx.strokeRect(8, 8, w - 16, h - 16); label(ctx, "BANNED FOR LIFE", w / 2, h * 0.54, h * 0.52, { color: "#fff0d0" }); } });
  const faces = [["Kevin", "you know why", 0], ["Kevin", "with moustache", 1], ["Also Kevin", "with hat", 2], ["The Parrot", "language", 3], ["Dart Dave", "ceiling", 4], ["Table 9", "all of it", 5], ["Kevin's Mum", "forgiven", 6], ["(reserved)", "you?", 7]];
  faces.forEach(([name, why, k], i) => p.group({ at: [-1.14 + (i % 4) * 0.76, i < 4 ? 1.98 : 1.16, 0.05], rot: [0, 0, (hash2(i, 4) - 0.5) * 0.16] }, () => {
    p.box(0.66, 0.76, 0.03, { color: i % 3 ? 0x2a1814 : PAL.gold, mat: "satin", bevel: 0.012 });
    p.picture(0.58, 0.68, { key: `banned-${i}`, at: [0, 0, 0.02], res: 192, lit: true, draw: (ctx, w, h) => {
      ctx.fillStyle = "#f2e6cc"; ctx.fillRect(0, 0, w, h); ctx.fillStyle = ["#7ab0b8", "#d8a070", "#a8b878", "#e0b050"][k % 4]; ctx.fillRect(w * 0.08, h * 0.07, w * 0.84, h * 0.6);
      const cx = w / 2; const cy = h * 0.38;
      if (k === 7) label(ctx, "?", cx, cy, h * 0.42, { color: "#7a1626" }); else if (k === 5) { ctx.fillStyle = "#6a3a1a"; ctx.fillRect(w * 0.2, cy, w * 0.6, h * 0.06); ctx.fillRect(w * 0.26, cy, w * 0.06, h * 0.26); ctx.fillRect(w * 0.68, cy, w * 0.06, h * 0.26); } else {
        const bird = k === 3; ctx.fillStyle = bird ? "#2f9a4a" : ["#3a4a8a", "#3a4a8a", "#3a4a8a", "", "#8a3a3a", "", "#8a4a8a"][k]; ctx.beginPath(); ctx.ellipse(cx, h * 0.68, w * 0.27, h * 0.16, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = bird ? "#e04a3a" : "#e8b890"; ctx.beginPath(); ctx.arc(cx, cy, w * 0.17, 0, 7); ctx.fill();
        ctx.fillStyle = "#1c1418"; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s * w * 0.065, cy - h * 0.01, w * 0.02, 0, 7); ctx.fill(); }
        if (bird) { ctx.fillStyle = "#ffc23a"; ctx.beginPath(); ctx.moveTo(cx - w * 0.05, cy + h * 0.03); ctx.lineTo(cx + w * 0.05, cy + h * 0.03); ctx.lineTo(cx, cy + h * 0.12); ctx.fill(); } else { ctx.fillStyle = ["#5a3418", "#5a3418", "#5a3418", "", "#c89a3a", "", "#d8d0d0"][k]; ctx.beginPath(); ctx.arc(cx, cy - h * 0.03, w * 0.18, Math.PI, 0); ctx.fill(); if (k === 1) ctx.fillRect(cx - w * 0.1, cy + h * 0.035, w * 0.2, h * 0.035); if (k === 2) { ctx.fillStyle = "#1c1418"; ctx.fillRect(cx - w * 0.26, cy - h * 0.1, w * 0.52, h * 0.035); ctx.fillRect(cx - w * 0.15, cy - h * 0.23, w * 0.3, h * 0.14); } }
      }
      if (k !== 7) { ctx.strokeStyle = "rgba(200,30,40,0.85)"; ctx.lineWidth = w * 0.035; ctx.strokeRect(w * 0.13, h * 0.53, w * 0.74, h * 0.12); label(ctx, k === 6 ? "PARDONED" : "BANNED", cx, h * 0.595, h * 0.095, { font: FONT_UI, weight: "800", color: "#c81e28" }); }
      label(ctx, name, cx, h * 0.77, h * 0.11, { color: "#2a1814", max: w * 0.9 }); label(ctx, why, cx, h * 0.89, h * 0.08, { font: FONT_UI, color: "#7a5a4a", max: w * 0.9 });
    } });
  }));
  p.halo({ at: [0, 2.9, 0.5], color: 0xffc27a, size: 2.4, alpha: 0.22 });
});

/** Boomerang outline used by everything built in 1956. */
const boomerang = (w, h) => [[-w / 2, 0], [-w * 0.42, h * 0.3], [0, h * 0.62], [w * 0.42, h * 0.3], [w / 2, 0], [w * 0.36, -h * 0.02], [0, h * 0.16], [-w * 0.36, -h * 0.02]];

/** Eleven tiles of googie signage for the upper wall: a swooping thatched roofline, bulbs, atoms. Put the word on it with a sign. */
defineProp("tikiMarquee", (p, { w = 11 }) => {
  p.grounding = 0; p.shadow = false;
  // A slope of palm thatch over the bottles
  bamboo(p, -w / 2 - 0.1, 0.4, 3.4, 0.09); bamboo(p, w / 2 + 0.1, 0.4, 3.4, 0.09); p.cyl(0.075, 0.075, w + 0.5, { at: [0, 3.24, 0.52], rot: [0, 0, HALF], color: 0xc89a4a, mat: "gloss", seg: 9 });
  for (let r = 0; r < 3; r += 1) for (let i = 0; i < w * 4; i += 1) p.cone(0.15, 0.62, { at: [-w / 2 + (i + (r % 2) / 2) * 0.25, 3.34 + r * 0.24, 0.5 - r * 0.15], rot: [-0.32, 0, (p.rand() - 0.5) * 0.22], scale: [1, 1, 0.55], color: [0xd8a850, 0xc08a38, 0xe8c070][(i * 5 + r) % 3], mat: "fabric", seg: 5 });
  p.group({ at: [0, -0.86, 0.42] }, () => {
    // The sign's body
    p.extrude(boomerang(9.4, 2.5), 0.18, { at: [0, 4.14, 0.2], color: 0x0f7f86, mat: "lacquer", bevel: 0.05, curveSeg: 12 }); p.extrude(boomerang(8.5, 2.15), 0.06, { at: [0, 4.28, 0.36], color: 0x1c0618, mat: "lacquer", bevel: 0.02 });
    p.tube([...boomerang(9.4, 2.5)].map(([x, y]) => [x, y + 4.14, 0.34]), 0.03, { color: 0xffb03a, mat: "glow", boost: 1.7, closed: true, tension: 0.02, steps: 60 });
    // Chase bulbs
    const rim = boomerang(8.95, 2.33); const bulbs = []; rim.forEach((q, i) => { const n = rim[(i + 1) % rim.length]; const len = Math.hypot(n[0] - q[0], n[1] - q[1]); const c = Math.max(1, Math.round(len / 0.26)); for (let k = 0; k < c; k += 1) bulbs.push([q[0] + ((n[0] - q[0]) * k) / c, q[1] + ((n[1] - q[1]) * k) / c + 4.21]); });
    for (let k = 0; k < 3; k += 1) p.move({ at: [0, 0, 0.36] }, (m) => bulbs.forEach(([x, y], i) => { if (i % 3 === k) { m.sphere(0.048, { at: [x, y, 0], color: 0xffe8a8, mat: "glow", boost: 1.8, seg: 7 }); if (i % 6 === k) m.halo({ at: [x, y, 0.05], color: 0xffc46a, size: 0.5, alpha: 0.4 }); } }), (o, t) => { o.scale.z = (t * 3 + k) % 3 < 1.2 ? 1.5 : 0.4; o.position.z = (t * 3 + k) % 3 < 1.2 ? 0.37 : 0.31; }, 0);
    // Sputniks
    [[-5.3, 5.5, 0.62, 0xff5a8a], [5.3, 5.5, 0.62, 0x4ae4e0], [-3.4, 6.05, 0.34, 0xffc24a], [3.4, 6.05, 0.34, 0xffc24a]].forEach(([x, y, s, c], k) => p.move({ at: [x, y, 0.42] }, (m) => { for (let i = 0; i < 12; i += 1) { const a = (i / 12) * Math.PI * 2; const l = s * (i % 2 ? 0.72 : 1); m.box(0.022, l, 0.022, { at: [-Math.sin(a) * l / 2, Math.cos(a) * l / 2, 0], rot: [0, 0, a], color: PAL.gold, mat: "metal", bevel: 0 }); m.sphere(0.055, { at: [-Math.sin(a) * l, Math.cos(a) * l, 0], color: i % 2 ? 0xfff0d0 : c, mat: "glow", boost: 1.7, seg: 9 }); } m.sphere(0.12, { color: c, mat: "glow", boost: 1.2, seg: 14 }); m.halo({ at: [0, 0, 0.1], color: c, size: s * 3.4, alpha: 0.3 }); }, (o, t) => { o.rotation.z = t * (k % 2 ? 0.16 : -0.16); }));
  });
  p.light({ at: [0, 3.6, 2], color: 0xff7ab0, intensity: 5, distance: 7, halo: 0 });
});

/** Round bandstand in front of a glowing scallop shell. */
defineProp("clamStage", (p) => {
  p.cyl(1.72, 1.78, 0.26, { at: [0, 0.13, 0], color: 0x0f6a72, mat: "lacquer", seg: 40 }); p.torus(1.74, 0.035, { at: [0, 0.25, 0], rot: FLAT, color: PAL.gold, mat: "metal", seg: 44, tubeSeg: 6 }); p.cyl(1.66, 1.66, 0.02, { at: [0, 0.27, 0], color: 0xb87a3c, mat: "gloss", seg: 40 });
  for (let i = 0; i < 26; i += 1) { const a = (i / 26) * Math.PI * 2; p.sphere(0.045, { at: [Math.cos(a) * 1.78, 0.13, Math.sin(a) * 1.78], color: 0xffe0a0, mat: "glow", boost: 1.7, seg: 7 }); }
  const n = 11; for (let i = 0; i < n; i += 1) {
    const a = -1.25 + (i / (n - 1)) * 2.5; const l = 2.35 - Math.abs(a) * 0.32; const tip = [Math.sin(a) * l * 0.92, 0.34 + Math.cos(a) * l * 0.92, -0.72]; const mid = [tip[0] * 0.55, 0.32 + (tip[1] - 0.32) * 0.55, -1.22];
    p.tube([[0, 0.34, -1], mid, tip], 0.17, { color: 0xffb8a0, grad: 0xff6a8a, mat: "glow", boost: i % 2 ? 0.46 : 0.66, seg: 9, steps: 14 }); p.sphere(0.2, { at: tip, color: 0xffd0b8, mat: "glow", boost: 0.72, seg: 12 }); p.sphere(0.05, { at: [tip[0] * 1.03, tip[1] + 0.05, -0.55], color: 0xfff0d0, mat: "glow", boost: 2, seg: 8 });
  }
  p.halo({ at: [0, 1.4, -0.7], color: 0xff8a9a, size: 4.4, alpha: 0.26 }); p.light({ at: [0, 1.9, 1], color: 0xffa88a, intensity: 8, distance: 5, halo: 0 });
}, { solid: [3.3, 3.3] });

/** Flaming torch on a bamboo pole. */
defineProp("bettyTorch", (p, { h = 1.55 }) => {
  p.cyl(0.2, 0.24, 0.12, { at: [0, 0.06, 0], color: 0x3a3440, mat: "satin", seg: 14 }); bamboo(p, 0, 0, h, 0.045); p.cone(0.13, 0.32, { at: [0, h + 0.06, 0], rot: [Math.PI, 0, 0], color: 0x9a6a2c, mat: "fabric", seg: 10 }); p.torus(0.125, 0.018, { at: [0, h + 0.2, 0], rot: FLAT, color: 0x7a4e1e, seg: 14, tubeSeg: 5 });
  p.move({ at: [0, h + 0.2, 0] }, (m) => { m.cone(0.1, 0.36, { at: [0, 0.18, 0], color: 0xffd05a, grad: 0xff5a1a, mat: "glow", boost: 1.9, seg: 9 }); m.cone(0.055, 0.22, { at: [0.05, 0.12, 0.03], color: 0xfff0b0, mat: "glow", boost: 1.9, seg: 7 }); }, (o, t, i) => { o.scale.set(1, 0.95 + Math.sin(t * 7 + i * 2) * 0.16, 1); o.rotation.z = Math.sin(t * 5 + i) * 0.07; });
  p.halo({ at: [0, h + 0.4, 0], color: 0xff9a3a, size: 1.9, alpha: 0.5, flicker: 0.14 });
}, { solid: [0.4, 0.4] });

/** Low table with the house special: one bowl, eight straws, open flame, no refunds. */
defineProp("scorpionTable", (p, { c = 0x0f7f86 }) => {
  p.lathe([[0.001, 0], [0.34, 0], [0.36, 0.04], [0.1, 0.1], [0.08, 0.4], [0.001, 0.4]], { color: PAL.gold, mat: "metal", seg: 20 }); slab(p, sector(0, 0.62, Math.PI, 28), 0.42, 0.06, { color: c, mat: "lacquer" }); p.torus(0.62, 0.022, { at: [0, 0.45, 0], rot: FLAT, color: PAL.gold, mat: "metal", seg: 32, tubeSeg: 5 });
  p.lathe([[0.001, 0], [0.1, 0], [0.1, 0.05], [0.2, 0.09], [0.28, 0.2], [0.26, 0.2], [0.19, 0.12], [0.001, 0.12]], { at: [0, 0.48, 0], color: 0x8a5226, mat: "gloss", seg: 22 }); p.cyl(0.24, 0.24, 0.01, { at: [0, 0.65, 0], color: 0xff7a4a, mat: "glow", boost: 0.8, seg: 20 });
  for (let i = 0; i < 8; i += 1) { const a = i * 0.785; p.cyl(0.008, 0.008, 0.36, { at: [Math.cos(a) * 0.22, 0.76, Math.sin(a) * 0.22], rot: [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5], color: [0xff5a8a, 0x4ae4e0, 0xffd23a][i % 3], seg: 5 }); }
  p.move({ at: [0, 0.65, 0] }, (m) => { for (let i = 0; i < 4; i += 1) m.cone(0.05, 0.2 + i * 0.03, { at: [Math.cos(i * 1.6) * 0.06, 0.1, Math.sin(i * 1.6) * 0.06], color: 0xffd05a, grad: 0xff5a1a, mat: "glow", boost: 1.9, seg: 7 }); }, (o, t, i) => { o.scale.y = 0.9 + Math.sin(t * 8 + i) * 0.2; });
  p.halo({ at: [0, 0.8, 0], color: 0xff9a4a, size: 1.7, alpha: 0.42, flicker: 0.12 });
  for (const [x, z, col] of [[0.42, 0.2, 0x2ad0c0], [-0.4, 0.24, 0xff6ab0], [0.1, -0.44, 0xffb03a]]) { p.cyl(0.05, 0.035, 0.13, { at: [x, 0.545, z], color: col, mat: "gloss", seg: 10 }); p.cone(0.09, 0.05, { at: [x + 0.03, 0.68, z], rot: [0, 0, -0.3], color: 0xf6e8cc, mat: "fabric", seg: 8 }); }
}, { solid: [1, 1] });

// ─── Neon ──────────────────────────────────────────────────────────────────

const ring = (cx, cy, r, z = 0, n = 14) => Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * Math.PI * 2) * r, cy + Math.sin((i / n) * Math.PI * 2) * r, z]);
const NEON = {
  martini: [[0x5af0e0, [[-0.42, 0.5, 0], [-0.2, 0.24, 0], [0, 0, 0], [0.2, 0.24, 0], [0.42, 0.5, 0]]], [0x5af0e0, [[-0.42, 0.5, 0], [0, 0.5, 0], [0.42, 0.5, 0]]], [0x5af0e0, [[0, 0, 0], [0, -0.28, 0], [0, -0.55, 0]]], [0x5af0e0, [[-0.24, -0.56, 0], [0, -0.52, 0], [0.24, -0.56, 0]]], [0x9aff6a, ring(0.08, 0.34, 0.08), true], [0xff5a8a, [[0.0, 0.28, 0], [0.16, 0.44, 0], [0.34, 0.66, 0]]]],
  heart: [[0xff4a80, [[0, -0.45, 0], [-0.3, -0.12, 0], [-0.46, 0.14, 0], [-0.36, 0.38, 0], [-0.14, 0.38, 0], [0, 0.2, 0], [0.14, 0.38, 0], [0.36, 0.38, 0], [0.46, 0.14, 0], [0.3, -0.12, 0]], true]],
  eightball: [[0xf6f0ff, ring(0, 0, 0.46), true], [0x5af0e0, ring(0, 0.1, 0.1), true], [0x5af0e0, ring(0, -0.12, 0.13), true]],
  star: [[0xffc24a, Array.from({ length: 11 }, (_, i) => { const a = HALF + (i / 10) * Math.PI * 2; const r = i % 2 ? 0.2 : 0.5; return [Math.cos(a) * r, Math.sin(a) * r, 0]; }), false, 0.02]],
  flamingo: [[0xff6ab0, [[0.14, 0.5, 0], [0.02, 0.62, 0], [-0.12, 0.52, 0], [-0.1, 0.36, 0], [0.06, 0.22, 0], [0.04, 0.06, 0], [-0.14, 0.0, 0]]], [0xff6ab0, [[-0.14, 0, 0], [0.1, -0.1, 0], [0.38, 0.06, 0], [0.24, 0.16, 0], [0.02, 0.1, 0]]], [0xff9a5a, [[0.12, -0.08, 0], [0.1, -0.36, 0], [0.12, -0.64, 0], [0.22, -0.64, 0]]], [0xff9a5a, [[0.18, -0.06, 0], [0.32, -0.28, 0], [0.12, -0.36, 0]]], [0x5af0e0, [[-0.4, -0.66, 0], [-0.1, -0.7, 0], [0.2, -0.68, 0], [0.5, -0.7, 0]]]],
  guitar: [[0xffa24a, GUITAR.map(([x, y]) => [x * 1.7, y * 1.4 - 0.62, 0])], [0xffa24a, GUITAR.map(([x, y]) => [-x * 1.7, y * 1.4 - 0.62, 0])], [0x5ad0ff, [[0, -0.3, 0], [0, 0.1, 0], [0, 0.55, 0]]], [0xff4a80, [[-0.08, 0.56, 0], [0, 0.72, 0], [0.08, 0.56, 0]]]],
  palm: [[0xffa24a, [[-0.12, -0.62, 0], [-0.02, -0.2, 0], [0.06, 0.2, 0]]], ...[[-0.5, 0.05], [-0.42, 0.42], [0.02, 0.6], [0.48, 0.42], [0.54, 0.05]].map(([x, y]) => [0x5aff9a, [[0.06, 0.2, 0], [0.06 + (x - 0.06) * 0.5, 0.24 + y * 0.55, 0], [x, y, 0]]]), [0x5af0e0, [[-0.36, -0.6, 0], [-0.1, -0.65, 0], [0.16, -0.6, 0], [0.36, -0.64, 0]]]],
  pineapple: [[0xffc23a, ring(0, -0.2, 0.36).map(([x, y]) => [x * 0.86, -0.2 + (y + 0.2) * 1.2, 0]), true], [0xff9a2a, [[-0.26, -0.42, 0], [0.26, 0, 0]]], [0xff9a2a, [[-0.28, -0.14, 0], [0.1, 0.16, 0]]], [0xff9a2a, [[0.26, -0.42, 0], [-0.26, 0, 0]]], ...[-0.3, -0.1, 0.12, 0.3].map((x) => [0x5aff9a, [[0, 0.22, 0], [x * 0.5, 0.46, 0], [x, 0.62 - Math.abs(x) * 0.4, 0]]])],
  cherries: [[0xff3a5a, ring(-0.22, -0.28, 0.22), true], [0xff3a5a, ring(0.24, -0.2, 0.22), true], [0x5aff9a, [[-0.2, -0.06, 0], [-0.08, 0.26, 0], [0.16, 0.5, 0]]], [0x5aff9a, [[0.22, 0.02, 0], [0.2, 0.28, 0], [0.16, 0.5, 0]]], [0x5aff9a, [[0.16, 0.5, 0], [0.4, 0.56, 0], [0.5, 0.36, 0], [0.16, 0.5, 0]]]],
  rocket: [[0x5af0e0, [[0, 0.62, 0], [0.18, 0.3, 0], [0.18, -0.2, 0], [-0.18, -0.2, 0], [-0.18, 0.3, 0]], true], [0xff5a8a, [[0.18, 0, 0], [0.4, -0.3, 0], [0.18, -0.2, 0]]], [0xff5a8a, [[-0.18, 0, 0], [-0.4, -0.3, 0], [-0.18, -0.2, 0]]], [0xffc23a, ring(0, 0.18, 0.08), true], [0xff9a2a, [[-0.12, -0.26, 0], [-0.04, -0.5, 0], [0, -0.32, 0], [0.05, -0.62, 0], [0.12, -0.26, 0]]]],
};

/** Wall neon on a dark acrylic plate. Shapes: martini, heart, eightball, star, flamingo, guitar, palm, pineapple, cherries, rocket. */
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

/** Everything west of the airport, as a model: the icons the skyline is known by, each around its own origin. By day their lamps are dark. */
const ICONS = {
  pyramid(p) {
    p.cone(0.98, 1.25, { at: [0, 0.625, 0], rot: [0, Math.PI / 4, 0], color: 0x14121e, mat: "lacquer", seg: 4 });
    for (const [x, z] of [[-0.69, 0.69], [0.69, 0.69], [0.69, -0.69], [-0.69, -0.69]]) p.tube([[x, 0.02, z], [x / 2, 0.635, z / 2], [0, 1.25, 0]], 0.012, { color: 0xffd98a, mat: "window", boost: 1.7, seg: 4 });
    p.halo({ at: [0, 1.3, 0], color: 0xe8f0ff, size: 1.3, alpha: 0.5, night: true });
  },
  castle(p) { for (const [x, z, h2, c] of [[-0.42, 0, 0.8, 0xd83a4a], [-0.14, -0.15, 1.05, 0x3a6ad8], [0.16, 0, 0.9, 0xe8b83a], [0.42, -0.1, 0.72, 0x3a6ad8]]) { p.post(0.12, h2, { at: [x, 0, z], color: 0xf0dcc4, mat: "glow", boost: 0.55, seg: 10 }); p.cone(0.16, 0.34, { at: [x, h2 + 0.17, z], color: c, mat: "glow", boost: 1, seg: 10 }); } },
  lattice(p) {
    for (const [x, z] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) p.tube([[x * 0.4, 0, z * 0.4], [x * 0.2, 0.5, z * 0.2], [x * 0.09, 1.2, z * 0.09], [0, 2.1, 0]], 0.028, { color: 0xffc46a, mat: "window", boost: 1.3, seg: 5 });
    for (const [y, s] of [[0.42, 0.52], [0.95, 0.3], [1.9, 0.12]]) p.box(s, 0.06, s, { at: [0, y, 0], color: 0xffe0a0, mat: "window", boost: 1.4, bevel: 0 });
    p.halo({ at: [0, 1.1, 0.1], color: 0xffb45a, size: 2, alpha: 0.3, night: true });
  },
  /** The observation wheel turns. Its hub is the origin. */
  wheel(p) {
    p.move({}, (m) => { m.torus(0.88, 0.03, { color: 0xff5ab8, mat: "glow", boost: 1.7, seg: 44, tubeSeg: 5 }); for (let i = 0; i < 14; i += 1) { const a = (i / 14) * Math.PI * 2; m.sphere(0.055, { at: [Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0], color: 0xfff0ff, mat: "glow", boost: 1.5, seg: 7 }); m.box(0.012, 0.86, 0.012, { at: [-Math.sin(a) * 0.43, Math.cos(a) * 0.43, 0], rot: [0, 0, a], color: 0x9a6ae8, mat: "glow", boost: 1, bevel: 0 }); } }, (o, t) => { o.rotation.z = t * 0.12; });
    p.mirror((s) => p.tube([[0, 0, 0.06], [s * 0.3, -0.5, 0.12], [s * 0.52, -1, 0.16]], 0.03, { color: 0xb8a8e8, mat: "metal", seg: 6 }));
    p.halo({ color: 0xff5ab8, size: 3, alpha: 0.24, night: true, at: [0, 0, 0.1] });
  },
  orb(p) { p.sphere(0.72, { at: [0, 0.5, 0], color: 0x7a2ad0, grad: 0xff9a4a, mat: "glow", boost: 1.05, seg: 28 }); p.halo({ at: [0, 0.8, 0.7], color: 0xff7a9a, size: 2.6, alpha: 0.3, night: true }); },
  fountains(p) { for (let i = 0; i < 9; i += 1) p.tube([[i * 0.16, 0.02, 0], [0.05 + i * 0.16, 0.3 + (i % 3) * 0.12, 0.02], [0.13 + i * 0.16, 0.02, 0.05]], 0.012, { color: 0xc8f0ff, mat: "glow", boost: 1.5, seg: 4 }); },
};

/** The boulevard's line across the model: X at a given depth. */
const boulevard = (z) => 1.2 + z * 0.52;
const AVENUES = [-2.05, -4.35];

/** The city from straight above, 22 × 6.9, near edge at the bottom of the canvas: streets by day, or (`lit`) only their lamps. */
const cityMap = (lit) => (ctx, w, h) => {
  const X = (x) => ((x + 11) / 22) * w; const Z = (z) => ((z + 6.9) / 6.9) * h; const u = w / 22;
  const line = (color, lw, path) => { ctx.strokeStyle = color; ctx.lineWidth = lw * u; ctx.beginPath(); path(); ctx.stroke(); };
  const main = () => { ctx.moveTo(X(boulevard(0)), Z(0)); ctx.lineTo(X(boulevard(-6.9)), Z(-6.9)); };
  const across = (z) => () => { ctx.moveTo(0, Z(z)); ctx.lineTo(w, Z(z)); };
  const streets = (color, wide) => {
    for (let i = 0; i < 34; i += 1) line(color, wide, () => { ctx.moveTo(X(-14 + i * 0.86 + 3.4), 0); ctx.lineTo(X(-14 + i * 0.86), h); });
    for (let i = 0; i < 9; i += 1) line(color, wide, across(-i * 0.82 - 0.4));
  };
  const lake = () => { ctx.beginPath(); ctx.ellipse(X(2.7), Z(-3.3), u * 1.1, u * 0.5, 0, 0, 7); ctx.fill(); };
  if (!lit) {
    ctx.fillStyle = "#a8967e"; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i += 1) { ctx.fillStyle = ["#6f8a58", "#c4b49a", "#8c7c6c", "#d6c8b0", "#5e7a52"][i % 5]; ctx.globalAlpha = 0.3 + hash2(i, 8) * 0.4; ctx.fillRect(hash2(i, 9) * w, hash2(i, 10) * h, (0.06 + hash2(i, 5) * 0.16) * u, (0.05 + hash2(i, 3) * 0.12) * u); }
    ctx.globalAlpha = 1; streets("#6e6a6c", 0.13);
    line("#8a9a70", 1.1, main); for (const z of AVENUES) line("#5e5a60", 0.34, across(z)); line("#56525a", 0.76, main); line("rgba(255,240,210,0.7)", 0.025, main);
    ctx.fillStyle = "#4a9ab4"; lake(); return;
  }
  streets("rgba(255,170,90,0.14)", 0.09);
  for (let i = 0; i < 3600; i += 1) { ctx.fillStyle = ["#ffd98a", "#ffb45a", "#8ac8ff", "#ff8ac8", "#fff0d0", "#ffc46a"][i % 6]; ctx.globalAlpha = 0.15 + hash2(i, 8) * 0.65; const s = 1 + hash2(i, 3) * 1.6; ctx.fillRect(Math.round((hash2(i, 9) * w) / 13) * 13 + hash2(i, 5) * 3, hash2(i, 10) * h, s, s); }
  ctx.globalAlpha = 1;
  const dark = (wide, path) => { ctx.globalCompositeOperation = "destination-out"; line("#000", wide, path); ctx.globalCompositeOperation = "source-over"; };
  for (const z of AVENUES) { line("rgba(255,176,96,0.22)", 0.6, across(z)); dark(0.32, across(z)); }
  line("rgba(255,130,190,0.16)", 1.9, main); line("rgba(255,176,96,0.3)", 1.2, main); dark(0.74, main);
  line("rgba(255,214,150,0.8)", 0.025, () => { for (const s of [-0.41, 0.41]) { ctx.moveTo(X(boulevard(0) + s), Z(0)); ctx.lineTo(X(boulevard(-6.9) + s), Z(-6.9)); } });
  const pool = ctx.createRadialGradient(X(2.7), Z(-3.3), 0, X(2.7), Z(-3.3), u * 1.3); pool.addColorStop(0, "#2f8ab0"); pool.addColorStop(1, "#0c2a4a"); ctx.fillStyle = pool; lake();
};

/** Three desert ranges on clear canvas, the far ones letting some sky through. Measured in model units, so narrow panels match the wide one. */
function ranges(ctx, w, h) {
  const u = h / 7.2;
  for (const [base, amp, col, seed] of [[0.84, 0.16, "rgba(164,142,166,0.62)", 5], [0.89, 0.12, "rgba(150,120,122,0.82)", 9], [0.94, 0.08, "rgb(132,104,92)", 13]]) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, h); for (let x = 0; x <= w; x += 5) ctx.lineTo(x, h * (base - amp * (0.5 + 0.5 * Math.sin((x / u) * 0.84 + seed) * Math.cos((x / u) * 0.29 * seed)) - 0.018 * hash2(Math.floor((x / u) * 5.8), seed))); ctx.lineTo(w, h); ctx.fill(); }
}

/**
 * The whole valley on a table below the floor: the Strip running away between its
 * towers, traffic, and after dark searchlights and fireworks. The near edge is z = 0;
 * it needs a hole in the floor 7 deep and 22 wide behind the glass.
 */
defineProp("stripPanorama", (p) => {
  p.grounding = 0; p.shadow = false; const G = -0.46;
  // Back and sides are one sky, seen from the middle of the room.
  const sky = { horizon: G + 1.1, far: 5 }; const land = { hours: "outside", transparent: true, draw: ranges };
  p.sky(22, 7.2, { ...sky, at: [0, G + 3.6, -6.84] }); p.picture(22, 7.2, { ...land, key: "panorama-ranges", at: [0, G + 3.6, -6.83], res: 1536 });
  p.mirror((s) => { p.sky(6.9, 7.2, { ...sky, at: [s * 10.96, G + 3.6, -3.45], rot: [0, -s * HALF, 0] }); p.picture(6.9, 7.2, { ...land, key: "panorama-side", at: [s * 10.95, G + 3.6, -3.45], rot: [0, -s * HALF, 0], res: 768 }); });
  p.view(22, 6.9, { key: "panorama-map", at: [0, G + 0.01, -3.45], rot: FLOOR, res: 2048, boost: 1.15, draw: cityMap });
  p.group({ at: [0, G, 0] }, () => {
    const taken = [[-4.8, -3.2, 1.5], [-3.7, -5.4, 0.85], [-6.6, -5.6, 0.7], [6.4, -4.9, 1.45], [9.2, -3.1, 1.05], [2.7, -3.3, 1.2], [5.6, -2.9, 1.1], [2.5, -5.5, 1], [-8.8, -4.6, 1.2]];
    const bodies = [0xa89a90, 0xb8a084, 0x9c8a86, 0x7f98a8, 0xc4a880, 0x9a94a4];
    for (let r = 0; r < 8; r += 1) for (let k = 0; k < 32; k += 1) {
      const z = -0.8 - r * 0.79 + (p.rand() - 0.5) * 0.2; const x = -10.5 + k * 0.68 + (p.rand() - 0.5) * 0.2; const a = p.rand(); const b = p.rand();
      if (Math.abs(x - boulevard(z)) < 0.72 || AVENUES.some((q) => Math.abs(z - q) < 0.34) || taken.some(([tx, tz, q]) => Math.hypot(x - tx, z - tz) < q)) continue;
      // The nearest roofs stay well under the glass; the Strip itself stands tallest.
      const h = (0.18 + a * a * 0.95) * Math.min(1, 0.34 + r * 0.15) * (1 + 1.1 * Math.exp(-(((x - boulevard(z)) / 2.4) ** 2))); const w = 0.3 + b * 0.24; const d = 0.28 + a * 0.18;
      p.block(w, h, d, { at: [x, 0, z], color: bodies[(k * 5 + r * 3) % 6], mat: "facade", style: ["punched", "ribbon", "glass", "punched"][(k + r) % 4], bay: 0.075, storey: 0.08, lit: 0.42 + b * 0.35, bevel: 0 });
      p.box(w * 0.5, 0.04, 0.14, { at: [x, h + 0.015, z], color: 0x7c746e, mat: "facade", style: "plain", bevel: 0 });
      if (h > 0.7) { p.box(w + 0.02, 0.02, d + 0.02, { at: [x, h, z], color: [0xffc46a, 0x7ad8ff, 0xff7ab8][(k + r) % 3], mat: "window", boost: 1.1, bevel: 0 }); p.sphere(0.02, { at: [x, h + 0.11, z], color: 0xff3a3a, mat: "window", boost: 2.4, seg: 5 }); }
    }
    const tower = (x, z, w, h, d, color, style, crown, ry = 0) => p.group({ at: [x, 0, z], rot: [0, ry, 0] }, () => { p.block(w, h, d, { color, mat: "facade", style, bay: 0.09, storey: 0.08, lit: 0.7, bevel: 0 }); p.box(w + 0.03, 0.045, d + 0.03, { at: [0, h, 0], color: crown, mat: "window", boost: 1.5, bevel: 0 }); p.halo({ at: [0, h, 0.2], color: crown, size: 1, alpha: 0.3, night: true }); });
    // The gold twins, the green giant, the lakeside hotel and the red one.
    tower(-9.3, -4.8, 1.1, 1.75, 0.3, 0xb88a34, "glass", 0xffe29a, 0.35); tower(-8.4, -4.7, 0.9, 1.5, 0.3, 0xb88a34, "glass", 0xffe29a, -0.5);
    tower(5.6, -2.9, 1.5, 0.95, 0.36, 0x4aa07c, "glass", 0x8affc8); tower(2.5, -5.5, 1.4, 1.8, 0.34, 0xa89a7a, "ribbon", 0xc8e8ff); tower(-1.75, -3.1, 0.5, 1.8, 0.4, 0x7898b4, "ribbon", 0x8ae0ff); tower(-0.6, -6.2, 0.6, 2.4, 0.5, 0xa494b0, "punched", 0xc8a8ff); tower(9.6, -5.4, 1.1, 1.7, 0.34, 0xb04a52, "glass", 0xffa0b8);
    p.group({ at: [-4.8, 0, -3.2], scale: 1.2 }, () => ICONS.pyramid(p)); p.beam({ at: [-4.8, 1.5, -3.2], rot: [Math.PI, 0, 0], r0: 0.05, r1: 0.36, h: 8, color: 0xdfe8ff, alpha: 0.62, night: true });
    p.group({ at: [-3.7, 0, -5.4], scale: 1.1 }, () => ICONS.castle(p)); p.group({ at: [-6.6, 0, -5.6] }, () => ICONS.lattice(p));
    p.group({ at: [6.4, 1.22, -4.9], scale: 1.2 }, () => ICONS.wheel(p)); p.group({ at: [9.2, -0.08, -3.1], scale: 1.1 }, () => ICONS.orb(p));
    for (const [x, z] of [[2.05, -3.2], [2.2, -3.42]]) p.group({ at: [x, 0, z] }, () => ICONS.fountains(p)); p.halo({ at: [2.7, 0.2, -3.2], color: 0x8ad8ff, size: 2, alpha: 0.4, night: true });
    // Traffic: white lamps toward us, red ones away, and the cross-town crawl.
    for (const [off, c, dir] of [[-0.27, 0xfff0d0, 1], [-0.12, 0xffe0b0, 1], [0.12, 0xff3a3a, -1], [0.27, 0xff5a3a, -1]]) p.move({ at: [boulevard(0) + off, 0.04, 0], rot: [0, Math.atan(0.52), 0] }, (m) => { for (let i = 0; i < 20; i += 1) if (hash2(i, off * 10) > 0.16) m.mirror((s) => m.box(0.03, 0.026, 0.04, { at: [s * 0.024, 0, -i * 0.38 - 0.1], color: c, mat: "window", boost: 2.6, bevel: 0 })); }, (o, t) => { o.position.z = dir * ((t * (0.3 + Math.abs(off) * 0.3)) % 0.38); });
    AVENUES.forEach((z, k) => { for (const dir of [1, -1]) p.move({ at: [0, 0.04, z + dir * 0.07] }, (m) => { for (let i = 0; i < 47; i += 1) if (hash2(i, k, dir + 2) > 0.35) m.box(0.04, 0.03, 0.03, { at: [-10.6 + i * 0.45, 0, 0], color: dir > 0 ? 0xffe8c0 : 0xff4a3a, mat: "window", boost: 2.4, bevel: 0 }); }, (o, t) => { o.position.x = dir * ((t * (0.2 + k * 0.05)) % 0.45); }); });
    // Two premieres are fighting over the same sky.
    for (const [x, z, c, k] of [[1.3, -6.2, 0x9ac8ff, 0], [7.9, -6, 0xffc8a0, 2], [-8.2, -5.8, 0xffe0a0, 4]]) p.move({ at: [x, 1, z] }, (m) => m.beam({ rot: [Math.PI, 0, 0], r0: 0.04, r1: 0.45, h: 6, color: c, alpha: 0.32, night: true }), (o, t) => { o.rotation.z = Math.sin(t * 0.31 + k) * 0.42; }, 0);
    [[-2.2, 3.9, 0xffc46a, 0], [4.6, 4.5, 0xff6ab8, 0.37], [-7.4, 4.2, 0x7ae0ff, 0.71]].forEach(([x, y, c, off]) => p.move({ at: [x, y, -6.2] }, (m) => { for (let i = 0; i < 38; i += 1) { const e = Math.acos(1 - (2 * (i + 0.5)) / 38); const q = i * 2.4; m.box(0.026, 0.12, 0.02, { at: [Math.sin(e) * Math.cos(q), Math.cos(e), Math.sin(e) * Math.sin(q) * 0.5], rot: [0, 0, Math.atan2(-Math.sin(e) * Math.cos(q), Math.cos(e))], color: i % 3 ? c : 0xfff6e0, mat: "glow", boost: 2, bevel: 0 }); } m.halo({ at: [0, 0, 0], color: c, size: 3, alpha: 0.4, night: true }); }, (o, t) => { const k = (t * 0.16 + off) % 1; o.visible = k < 0.2 && SHARED.uWindows.value > 0.6; const g = Math.min(1, k * 5); o.scale.setScalar(Math.max(0.001, 1 - (1 - g) ** 3)); o.position.y = -g * g * 0.3; }, 1));
    p.move({ at: [0, 3.4, -5.4] }, (m) => { m.capsule(0.05, 0.22, { rot: [0, 0, HALF], color: 0xd8e0ea, seg: 8 }); m.box(0.07, 0.01, 0.34, { color: 0xd8e0ea, bevel: 0 }); m.halo({ at: [0.2, 0, 0], color: 0xfff4d8, size: 0.7, alpha: 0.8, night: true }); m.halo({ at: [0, 0, 0.18], color: 0xff3a3a, size: 0.5, alpha: 0.8, flicker: 0.8, night: true }); }, (o, t) => { const k = (t % 32) / 24; o.visible = k < 1; o.position.set(-10.5 + k * 21, 1.2 - k * 1.8, 0); });
  });
});

/** The glass itself, 6.2 high, with a line of fire along the sill. Back edge on z = 0. */
defineProp("fireSillWindow", (p, { w = 22, h = 6.2, bays = 5 }) => {
  p.block(w, 0.4, 0.62, { at: [0, 0, 0.1], color: 0x10111c, mat: "lacquer", bevel: 0.03 }); p.block(w, 0.5, 0.2, { at: [0, -0.5, 0], color: 0x0a0a14, bevel: 0 }); p.box(w, 0.02, 0.03, { at: [0, 0.05, 0.43], color: 0x5a9cff, mat: "glow", boost: 1.5, bevel: 0 });
  for (let i = 0; i <= bays; i += 1) { const x = (i / bays - 0.5) * (w - 0.16); p.block(0.09, h, 0.2, { at: [x, 0.36, -0.06], color: 0x2a2c3a, mat: "brushed", bevel: 0.02 }); p.box(0.02, h - 0.3, 0.02, { at: [x, h / 2 + 0.3, 0.05], color: 0x4a8cff, mat: "glow", boost: 0.9, bevel: 0 }); }
  p.box(w, 0.05, 0.12, { at: [0, 3.5, -0.06], color: 0x2a2c3a, mat: "brushed", bevel: 0.01 }); p.box(w, 0.3, 0.34, { at: [0, h + 0.3, 0], color: 0x14151f, mat: "lacquer", bevel: 0.04 }); p.box(w, 0.03, 0.04, { at: [0, h + 0.14, 0.14], color: 0x6aa8ff, mat: "glow", boost: 1.7, bevel: 0 });
  p.picture(w, h, { key: "glass-sheen", at: [0, h / 2 + 0.36, 0.02], res: 512, transparent: true, boost: 0.5, draw: (ctx, cw, ch) => { for (const [x, s, a] of [[0.12, 0.05, 0.12], [0.19, 0.015, 0.16], [0.53, 0.07, 0.09], [0.86, 0.03, 0.14]]) { ctx.fillStyle = `rgba(190,215,255,${a})`; ctx.beginPath(); ctx.moveTo(cw * x, 0); ctx.lineTo(cw * (x + s), 0); ctx.lineTo(cw * (x + s) - ch * 0.5, ch); ctx.lineTo(cw * x - ch * 0.5, ch); ctx.fill(); } } });
  // The fire line: embers, a brass lip and two sheets of flame out of step.
  p.box(w - 0.6, 0.03, 0.2, { at: [0, 0.4, 0.2], color: 0xff6a1a, grad: 0xffb04a, mat: "glow", boost: 0.9, bevel: 0 }); p.mirror((s) => p.box(w - 0.5, 0.05, 0.02, { at: [0, 0.42, 0.2 + s * 0.12], color: PAL.gold, mat: "metal", bevel: 0 }));
  for (let k = 0; k < 3; k += 1) p.move({ at: [0, 0.41, 0.2] }, (m) => { for (let i = k; i < w * 5.4; i += 3) { const x = -w / 2 + 0.4 + (i / (w * 5.4)) * (w - 0.8); const fh = 0.1 + m.rand() * 0.13; m.cone(0.045, fh, { at: [x, fh / 2, (m.rand() - 0.5) * 0.07], color: 0xffd05a, grad: 0xff5a1a, mat: "glow", boost: 1.7, seg: 6 }); } }, (o, t) => { o.scale.y = 0.95 + Math.sin(t * (5 + k * 1.7) + k * 2) * 0.24 + Math.sin(t * 11 + k) * 0.08; });
  for (let i = 0; i < 11; i += 1) p.halo({ at: [-w / 2 + 1 + i * 2, 0.55, 0.3], color: 0xff8a3a, size: 1.9, alpha: 0.26, flicker: 0.12 });
  for (const x of [-7.4, 0, 7.4]) p.light({ at: [x, 1.2, 1.4], color: x ? 0xff9a4a : 0x8ab4ff, intensity: 8, distance: 7, halo: 0, from: x ? null : "window" });
}, { solid: [22, 1] });

/** Star chart let into the floor, `w` across, drawn by somebody who lost. */
defineProp("starFloor", (p, { w = 11 }) => {
  p.grounding = 0; p.shadow = false;
  p.picture(w, w, { key: "star-floor", at: [0, 0.024, 0], rot: FLOOR, res: 1280, transparent: true, boost: 0.95, draw: (ctx, cw) => {
    const c = cw / 2; const TAU = Math.PI * 2; ctx.translate(c, c);
    const arc = (r, a, lw) => { ctx.strokeStyle = `rgba(120,176,255,${a})`; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(0, 0, r * c, 0, 7); ctx.stroke(); };
    arc(0.985, 0.7, 4); arc(0.95, 0.35, 2); arc(0.78, 0.22, 1.5); arc(0.62, 0.35, 2);
    for (let i = 0; i < 120; i += 1) { const a = (i / 120) * TAU; const long = i % 10 === 0; ctx.strokeStyle = `rgba(150,196,255,${long ? 0.75 : 0.35})`; ctx.lineWidth = long ? 3 : 1.5; ctx.beginPath(); ctx.moveTo(Math.cos(a) * c * 0.95, Math.sin(a) * c * 0.95); ctx.lineTo(Math.cos(a) * c * (long ? 0.915 : 0.935), Math.sin(a) * c * (long ? 0.915 : 0.935)); ctx.stroke(); }
    for (let i = 0; i < 420; i += 1) { const a = hash2(i, 1) * TAU; const r = Math.sqrt(0.2 + hash2(i, 2) * 0.68) * c; ctx.fillStyle = `rgba(220,234,255,${0.2 + hash2(i, 3) * 0.6})`; ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 0.8 + hash2(i, 4) ** 3 * 3, 0, 7); ctx.fill(); }
    // The house constellations.
    const figures = [["The Long Shot", [[0, 0], [0.09, -0.04], [0.17, 0], [0.24, -0.09], [0.31, -0.06]]], ["Orion's Belt|(pawned)", [[0, 0], [0.08, 0.03], [0.16, 0.06], [0.1, -0.09], [0.02, -0.11], [0, 0]]], ["Ursa Minor Loss", [[0, 0], [0.09, 0], [0.12, 0.08], [0.03, 0.09], [0, 0], [-0.07, -0.06], [-0.15, -0.05]]], ["The River Card", [[0, 0], [0.12, 0], [0.12, 0.17], [0, 0.17], [0, 0]]], ["The Dealer", [[0, 0], [0.06, -0.1], [0.12, 0], [0.06, 0.05], [0.06, 0.16]]], ["Kevin", [[0, 0], [0, 0.14], [0, 0.07], [0.09, 0], [0, 0.07], [0.09, 0.14]]]];
    figures.forEach(([name, pts], i) => {
      const a = -HALF + 0.5 + (i / figures.length) * TAU; const xs = pts.map((q) => q[0]); const ys = pts.map((q) => q[1]); const mid = (list) => (Math.min(...list) + Math.max(...list)) / 2; const tall = (Math.max(...ys) - Math.min(...ys)) / 2;
      const cx = Math.cos(a) * c * 0.74; const cy = Math.sin(a) * c * 0.74; const ox = cx - mid(xs) * c; const oy = cy - mid(ys) * c;
      ctx.strokeStyle = "rgba(170,206,255,0.7)"; ctx.lineWidth = 2; ctx.beginPath(); pts.forEach(([x, y]) => ctx.lineTo(ox + x * c, oy + y * c)); ctx.stroke(); for (const [x, y] of pts) { ctx.fillStyle = "#fff4d8"; ctx.shadowColor = "#9ac8ff"; ctx.shadowBlur = 12; ctx.beginPath(); ctx.arc(ox + x * c, oy + y * c, 5, 0, 7); ctx.fill(); ctx.shadowBlur = 0; }
      // Captions go on the side away from the bar.
      name.split("|").forEach((line, k) => label(ctx, line, cx, cy + (Math.sin(a) < -0.1 ? -1 : 1) * (tall + 0.055) * c + k * c * 0.05, c * 0.045, { color: "rgba(255,226,170,0.9)" }));
    });
  } });
});

/** Rows of blue studs either side of a path, `d` long, `w` apart. */
defineProp("floorStuds", (p, { d = 12, w = 3 }) => {
  p.grounding = 0; p.shadow = false;
  for (let i = 0; i <= d; i += 1) p.mirror((s) => { p.cyl(0.075, 0.085, 0.02, { at: [s * w / 2, 0.012, -d / 2 + i], color: PAL.steel, mat: "metal", seg: 14 }); p.cyl(0.045, 0.045, 0.012, { at: [s * w / 2, 0.022, -d / 2 + i], color: 0x7ab4ff, mat: "glow", boost: 2.2, seg: 10 }); p.halo({ at: [s * w / 2, 0.08, -d / 2 + i], color: 0x4a8cff, size: 0.8, alpha: 0.4 }); });
});

/** A meteor shower caught on wires, falling into the bar. Hang it over a centrepiece. */
defineProp("meteorShower", (p, { r = 2.1, n = 30, y = 3.4 }) => {
  p.grounding = 0; p.shadow = false;
  for (let k = 0; k < 3; k += 1) p.move({}, (m) => {
    for (let i = k; i < n; i += 3) {
      const a = i * 2.4; const q = r * Math.sqrt((i + 0.5) / n); const h = y + (q / r) * 1.5 + m.rand() * 0.5; const at = [Math.cos(a) * q, h, Math.sin(a) * q];
      m.cyl(0.005, 0.005, 7.4 - h, { at: [at[0], h + 0.5 + (7.4 - h) / 2, at[2]], color: 0x9ab0d0, mat: "metal", seg: 4 }); m.cone(0.036, 0.62, { at: [at[0], h + 0.32, at[2]], color: 0xffe0a8, grad: 0x3a7aff, mat: "glow", boost: 1.5, seg: 8 }); m.sphere(0.055, { at, color: 0xfff4d8, mat: "glow", boost: 2.3, seg: 9 });
      if (i % 2) m.halo({ at, color: 0xffd49a, size: 0.8, alpha: 0.4 });
    }
  }, (o, t) => { o.position.y = Math.sin(t * 0.5 + k * 2.1) * 0.07; });
});

/** Tall fin of light for a side wall, 5.8 high. */
defineProp("lightFin", (p, { h = 5.8, c = 0x4a8cff }) => {
  p.grounding = 0; p.block(0.34, h, 0.2, { at: [0, 0.1, 0.1], color: 0x12141f, mat: "lacquer", bevel: 0.03 });
  p.mirror((s) => p.box(0.035, h - 0.2, 0.05, { at: [s * 0.19, h / 2 + 0.1, 0.12], color: c, grad: 0x8a4aff, mat: "glow", boost: 1.5, bevel: 0 })); for (const y of [0.9, 2.6, 4.3]) p.halo({ at: [0, y, 0.3], color: c, size: 2.4, alpha: 0.16 });
});

/** Long gas fire in black stone, `w` long, for sitting beside. */
defineProp("fireLine", (p, { w = 3.6 }) => {
  p.block(w, 0.4, 0.62, { color: 0x14141e, mat: "lacquer", bevel: 0.04 }); p.box(w + 0.06, 0.03, 0.68, { at: [0, 0.4, 0], color: 0x2a2c3a, mat: "brushed", bevel: 0.008 }); p.box(w - 0.3, 0.02, 0.2, { at: [0, 0.42, 0], color: 0xff6a1a, grad: 0xffb04a, mat: "glow", boost: 0.9, bevel: 0 }); p.box(w - 0.1, 0.02, 0.02, { at: [0, 0.06, 0.32], color: 0xff9a4a, mat: "glow", boost: 1.4, bevel: 0 });
  for (let i = 0; i < w * 9; i += 1) p.blobby(0.04, { at: [(p.rand() - 0.5) * (w - 0.4), 0.44, (p.rand() - 0.5) * 0.18], color: 0x2c2a34, detail: 0 });
  for (let k = 0; k < 2; k += 1) p.move({ at: [0, 0.43, 0] }, (m) => { for (let i = k; i < w * 6; i += 2) { const h = 0.16 + m.rand() * 0.16; m.cone(0.05, h, { at: [-w / 2 + 0.28 + (i / (w * 6)) * (w - 0.5), h / 2, (m.rand() - 0.5) * 0.09], color: 0xffd05a, grad: 0xff5a1a, mat: "glow", boost: 1.8, seg: 7 }); } }, (o, t, i) => { o.scale.y = 0.9 + Math.sin(t * (5 + k * 2) + i + k) * 0.22 + Math.sin(t * 11 + k * 2) * 0.08; });
  p.light({ at: [0, 1, 0.2], color: 0xff8a3a, intensity: 7, distance: 5, halo: 2.6, haloAlpha: 0.3 });
}, { solid: [3.6, 0.7] });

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
  p.group({ at: [-8.6, 0, -1.6] }, () => {
    ICONS.pyramid(p);
    p.picture(0.5, 3, { key: "pyramid-beam", at: [0, 2.7, 0], res: 64, boost: 1.4, transparent: true, draw: (ctx, cw, ch) => { const g = ctx.createLinearGradient(0, ch, 0, 0); g.addColorStop(0, "rgba(230,240,255,0.95)"); g.addColorStop(1, "rgba(200,220,255,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cw * 0.44, ch); ctx.lineTo(cw * 0.1, 0); ctx.lineTo(cw * 0.9, 0); ctx.lineTo(cw * 0.56, ch); ctx.fill(); } });
  });
  for (const [name, at] of [["castle", [-6.6, 0, -1.7]], ["lattice", [-2.6, 0, -1.6]], ["wheel", [2.75, 1.02, -1.55]], ["orb", [6.7, 0, -1.6]], ["fountains", [-1.75, 0, -1.15]]]) p.group({ at }, () => ICONS[name](p));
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

/** Stepped, fluted deco pier with a lamp in its crown. */
defineProp("ledgerPier", (p, { h = 3.3, c = 0x14281f }) => {
  p.block(0.86, 0.3, 0.5, { color: 0x0c0d10, mat: "lacquer", bevel: 0.03 }); p.box(0.9, 0.03, 0.54, { at: [0, 0.3, 0], color: PAL.gold, mat: "metal", bevel: 0.008 });
  p.block(0.6, h - 0.3, 0.34, { at: [0, 0.3, 0], color: c, mat: "lacquer", bevel: 0.03 }); for (const x of [-0.18, 0, 0.18]) p.box(0.05, h - 0.9, 0.04, { at: [x, h / 2 + 0.05, 0.18], color: PAL.gold, mat: "metal", bevel: 0.012 });
  p.mirror((s) => p.block(0.1, h - 0.7, 0.3, { at: [s * 0.35, 0.3, 0], color: shade(c, 1.4), mat: "lacquer", bevel: 0.02 }));
  for (let i = 0; i < 5; i += 1) { const a = (i - 2) * 0.42; p.box(0.11, 0.62 - Math.abs(i - 2) * 0.09, 0.07, { at: [Math.sin(a) * 0.34, h - 0.28 + Math.cos(a) * 0.34, 0.2], rot: [0, 0, -a], color: 0xffe2a8, grad: 0xffb04a, mat: "glow", boost: 0.95, bevel: 0.02 }); }
  p.sphere(0.12, { at: [0, h - 0.28, 0.2], color: PAL.gold, mat: "metal", seg: 16 }); p.halo({ at: [0, h, 0.5], color: 0xffb45a, size: 2.4, alpha: 0.32 });
}, { solid: [0.9, 0.5] });

/**
 * Bandstand, 14 × 3.6 and 0.5 high, under a sunrise of brass and glass. Back
 * edge on -Z. The desks, the desk lamps and the followspots are part of it.
 */
defineProp("ledgerBandstand", (p, { w = 14, d = 3.6 }) => {
  const zb = -d / 2; const zf = d / 2; const H = 0.5;
  p.block(w, H - 0.04, d, { color: 0x0e0d12, mat: "lacquer", bevel: 0.03 }); p.box(w + 0.1, 0.05, d + 0.1, { at: [0, H - 0.02, 0], color: 0x3a1c12, mat: "gloss", bevel: 0.02 });
  for (let i = 0; i < 48; i += 1) p.box(0.08, 0.32, 0.04, { at: [-w / 2 + 0.15 + i * ((w - 0.3) / 47), 0.25, zf + 0.01], color: i % 4 ? 0x1a4a3a : PAL.gold, mat: i % 4 ? "lacquer" : "metal", bevel: 0 });
  for (const y of [0.06, 0.44]) p.box(w + 0.12, 0.035, 0.05, { at: [0, y, zf + 0.04], color: PAL.gold, mat: "metal", bevel: 0.006 });
  // Footlights in brass scallops
  for (let i = 0; i < 13; i += 1) { const x = (i - 6) * 1.06; p.cyl(0.13, 0.13, 0.05, { at: [x, H + 0.05, zf - 0.02], rot: FLAT, color: PAL.gold, mat: "metal", seg: 16 }); p.sphere(0.06, { at: [x, H + 0.07, zf - 0.08], color: 0xffe2a8, mat: "glow", boost: 1.9, seg: 8 }); p.halo({ at: [x, H + 0.1, zf - 0.12], color: 0xffb45a, size: 0.8, alpha: 0.35 }); }
  // The sunrise: rays of lit glass between brass bars, three stepped arches in front of them
  p.box(12.4, 3.4, 0.1, { at: [0, H + 1.7, zb + 0.06], color: 0x0c1a18, mat: "lacquer", bevel: 0.02 });
  const n = 21; for (let i = 0; i <= n; i += 1) {
    const a = -HALF + (i / n) * Math.PI; const reach = Math.min(5.9 / Math.max(0.001, Math.abs(Math.sin(a))), 3.3 / Math.max(0.001, Math.cos(a)));
    p.box(0.035, reach, 0.05, { at: [Math.sin(a) * reach / 2, H + Math.cos(a) * reach / 2, zb + 0.17], rot: [0, 0, -a], color: PAL.goldLight, mat: "metal", bevel: 0 });
    if (i < n) { const b = a + Math.PI / n; const m = (a + b) / 2; const q = Math.min(5.8 / Math.max(0.001, Math.abs(Math.sin(m))), 3.22 / Math.max(0.001, Math.cos(m))); const t = Math.tan(Math.PI / n / 2) * q * 0.9; p.extrude([[0, 0], [t, q * 0.97], [-t, q * 0.97]], 0.02, { at: [0, H, zb + 0.13], rot: [0, 0, -m], color: [0xffb04a, 0x1f8a6a, 0xd8742a][i % 3], grad: [0xffe0a0, 0x5ae0b0, 0xffb060][i % 3], mat: "glow", boost: 0.62, bevel: 0 }); }
  }
  for (const [r, col, z, boost] of [[1.5, PAL.gold, 0.22, 0], [1.38, 0xffd98a, 0.25, 0.85], [0.86, PAL.gold, 0.28, 0], [0.76, 0x0c1a18, 0.31, 0]]) p.cyl(r, r, 0.04, { at: [0, H, zb + z], rot: FLAT, color: col, mat: boost ? "glow" : z > 0.3 ? "lacquer" : "metal", boost: boost || undefined, seg: 48 });
  p.picture(1.3, 0.62, { key: "vl-crest", at: [0, H + 0.36, zb + 0.35], res: 256, transparent: true, boost: 1.25, draw: (ctx, cw, ch) => label(ctx, "V L", cw / 2, ch / 2, ch * 0.86, { color: "#ffd98a" }) });
  // Stepped pylons and drapes at the wings
  p.mirror((s) => { [[6.62, 3.7, 0.72], [6.12, 3.3, 0.34], [5.86, 2.9, 0.2]].forEach(([x, h, pw], i) => { p.block(pw, h, 0.5 - i * 0.1, { at: [s * x, H, zb + 0.32], color: [0x101418, 0x1a4a3a, 0x101418][i], mat: "lacquer", bevel: 0.03 }); p.box(pw + 0.04, 0.05, 0.54 - i * 0.1, { at: [s * x, H + h, zb + 0.32], color: PAL.gold, mat: "metal", bevel: 0.01 }); }); for (const x of [6.48, 6.76]) p.box(0.05, 3.2, 0.04, { at: [s * x, H + 1.75, zb + 0.6], color: 0xffd98a, mat: "glow", boost: 1.1, bevel: 0 }); drape(p, 1.1, 3, { at: [s * 6.35, H, zb + 0.95], c: 0x7a1428 }); });
  // Two rows of desks, each with its lamp
  p.block(6.6, 0.24, 1.1, { at: [-2.7, H, -0.95], color: 0x1c1418, mat: "lacquer", bevel: 0.02 }); p.box(6.64, 0.03, 0.03, { at: [-2.7, H + 0.22, -0.39], color: PAL.gold, mat: "metal", bevel: 0 });
  for (const [x, y, z] of [[-4.9, H + 0.24, -0.6], [-3.4, H + 0.24, -0.6], [-1.9, H + 0.24, -0.6], [-4.5, H, 0.62], [-3, H, 0.62], [-1.5, H, 0.62]]) {
    p.block(0.92, 0.62, 0.05, { at: [x, y, z], color: 0x17604a, mat: "lacquer", bevel: 0.02 }); p.box(0.98, 0.05, 0.1, { at: [x, y + 0.63, z - 0.01], color: PAL.gold, mat: "metal", bevel: 0.012 }); p.picture(0.7, 0.44, { key: "vl-desk", at: [x, y + 0.32, z + 0.03], res: 192, transparent: true, boost: 1, draw: (ctx, cw, ch) => { label(ctx, "VL", cw / 2, ch * 0.42, ch * 0.66, { color: "#ffd98a" }); ctx.fillStyle = "#ffd98a"; ctx.fillRect(cw * 0.12, ch * 0.84, cw * 0.76, ch * 0.05); } });
    p.box(0.5, 0.02, 0.3, { at: [x, y + 0.68, z - 0.14], rot: [0.5, 0, 0], color: 0xfff4dc, bevel: 0 }); p.sphere(0.045, { at: [x, y + 0.8, z - 0.06], color: 0xffdca0, mat: "glow", boost: 1.7, seg: 8 }); p.halo({ at: [x, y + 0.78, z - 0.2], color: 0xffc27a, size: 0.8, alpha: 0.4 });
  }
  for (const [x, a, c] of [[-5, 0.42, 0xffe2b0], [5, -0.42, 0xffe2b0], [1.6, -0.12, 0xfff0d8]]) p.move({ at: [x, 6.3, zf + 0.6], rot: [0.32, 0, a] }, (m) => m.beam({ r0: 0.08, r1: 0.95, h: 6.1, color: c, alpha: 0.2 }), (o, t) => { o.rotation.z = a + Math.sin(t * 0.4 + x) * 0.05; }, 0);
  p.light({ at: [-2.6, 2.6, 1.1], color: 0xffc27a, intensity: 10, distance: 7, halo: 0 }); p.light({ at: [3.2, 2.6, 1.1], color: 0xffc27a, intensity: 10, distance: 7, halo: 0 });
}, { solid: [14, 3.6] });

/** Horn for whoever stands on the origin: sax | trumpet. */
defineProp("heldHorn", (p, { kind = "sax" }) => {
  p.grounding = 0; const g = { color: PAL.gold, mat: "metal" };
  if (kind === "sax") p.group({ at: [0.05, 0.62, 0.26], rot: [0.15, 0.3, 0.25] }, () => { p.tube([[0, 0.42, -0.02], [0, 0.44, 0.06], [0, 0.2, 0.1], [0, -0.12, 0.1], [0, -0.2, 0.18], [0, -0.1, 0.27], [0, 0.04, 0.3]], 0.03, { ...g, seg: 9, steps: 26 }); p.lathe([[0.03, 0], [0.05, 0.08], [0.1, 0.17], [0.09, 0.17], [0.03, 0.04]], { at: [0, 0.02, 0.3], rot: [0.25, 0, 0], ...g, seg: 18 }); for (let i = 0; i < 6; i += 1) p.cyl(0.02, 0.02, 0.02, { at: [0.035, 0.16 - i * 0.055, 0.12], rot: [0, 0, HALF], color: 0xfff0d0, mat: "gloss", seg: 8 }); });
  else p.group({ at: [0, 0.98, 0.3], rot: [HALF - 0.1, 0, 0] }, () => { p.cyl(0.014, 0.014, 0.42, { at: [0, 0.16, 0], ...g, seg: 8 }); p.lathe([[0.014, 0], [0.025, 0.08], [0.09, 0.17], [0.08, 0.17], [0.014, 0.03]], { at: [0, 0.34, 0], ...g, seg: 18 }); p.torus(0.055, 0.012, { at: [0, 0.14, 0.05], rot: [0, HALF, 0], scale: [1, 1.7, 1], ...g, seg: 18, tubeSeg: 5 }); for (let i = 0; i < 3; i += 1) p.cyl(0.013, 0.013, 0.08, { at: [0, 0.1 + i * 0.035, -0.03], rot: FLAT, color: PAL.chrome, mat: "metal", seg: 7 }); });
});

/** Half the outline of a double bass: wide lower bout, pinched waist, sloping shoulders. */
const BASS = [[0.02, 0], [0.15, 0.01], [0.26, 0.08], [0.295, 0.21], [0.265, 0.33], [0.225, 0.39], [0.165, 0.44], [0.15, 0.52], [0.172, 0.6], [0.212, 0.65], [0.205, 0.74], [0.145, 0.83], [0.075, 0.91], [0.03, 0.98]];
/** Double bass, 1.75 tall on its spike and leaning back. Whoever plays it stands 0.35 behind and 0.3 to its right. */
defineProp("uprightBass", (p) => {
  const body = (k) => [...BASS, ...[...BASS].reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x * k, 0.49 + (y - 0.49) * k]);
  p.post(0.014, 0.2, { color: PAL.chrome, mat: "metal", seg: 6 });
  p.group({ at: [0, 0.17, 0], rot: [-0.2, 0, 0.07] }, () => {
    p.extrude(body(1), 0.17, { color: 0x4a1c0c, mat: "lacquer", bevel: 0.025, curveSeg: 6 }); p.extrude(body(0.93), 0.03, { at: [0, 0, 0.098], color: 0x9a4a1c, grad: 0xc8702c, mat: "lacquer", bevel: 0.012, curveSeg: 6 });
    p.mirror((s) => { p.tube([[s * 0.075, 0.54, 0.128], [s * 0.095, 0.55, 0.128], [s * 0.1, 0.51, 0.128], [s * 0.11, 0.42, 0.128], [s * 0.118, 0.34, 0.128], [s * 0.125, 0.3, 0.128], [s * 0.145, 0.31, 0.128]], 0.009, { color: 0x120806, seg: 5, steps: 14 }); for (const y of [1.45, 1.52]) p.cyl(0.011, 0.008, 0.1, { at: [s * 0.055, y, 0.085], rot: [0, 0, HALF], color: 0x15101a, mat: "gloss", seg: 7 }); });
    p.extrude([[-0.03, 0], [0.03, 0], [0.05, 0.26], [-0.05, 0.26]], 0.018, { at: [0, 0.06, 0.135], color: 0x15101a, mat: "lacquer", bevel: 0.006 }); p.box(0.14, 0.09, 0.018, { at: [0, 0.4, 0.145], color: 0xe8c890, mat: "satin", bevel: 0.006 });
    p.box(0.045, 0.62, 0.045, { at: [0, 1.17, 0.075], color: 0x4a1c0c, mat: "lacquer", bevel: 0.012 }); p.box(0.058, 0.88, 0.022, { at: [0, 1.0, 0.128], color: 0x15101a, mat: "gloss", bevel: 0.008 });
    for (let i = 0; i < 4; i += 1) p.box(0.0045, 1.14, 0.0045, { at: [(i - 1.5) * 0.014, 0.89, 0.155], color: 0xe8ecf4, mat: "metal", bevel: 0 });
    p.box(0.052, 0.17, 0.06, { at: [0, 1.5, 0.08], color: 0x4a1c0c, mat: "lacquer", bevel: 0.014 }); p.cyl(0.045, 0.045, 0.052, { at: [0, 1.6, 0.095], rot: [0, 0, HALF], color: 0x6a2c12, mat: "lacquer", seg: 16 }); p.mirror((s) => p.torus(0.028, 0.009, { at: [s * 0.03, 1.6, 0.095], rot: [0, HALF, 0], color: 0xc8702c, mat: "lacquer", seg: 14, tubeSeg: 5 }));
  });
  p.halo({ at: [0, 1, 0.4], color: 0xffb45a, size: 1.2, alpha: 0.14 });
});

const LEDGER_LEFT = [["Kevin", "1 bull (rental, unreturned)"], ["The Bust Outs", "1 clam, as is"], ["Suite 2417", "curtains"], ["Regular Reggie", "his tab, his tab's tab"], ["Table 9", "dignity, 4 seats"], ["Kevin", "interest on bull"], ["The Bear", "1 statue of itself"]];
const LEDGER_RIGHT = [["You", "it's early"], ["Luck", "pending"], ["The House", "0.00, as ever"], ["Skyfall", "1 ring, size 6"], ["Kevin", "an apology"], ["Llama (HoB)", "2 blankets"], ["Tomorrow", "see tomorrow"]];
const ledgerPage = (title, rows) => (ctx, w, h) => {
  const g = ctx.createLinearGradient(0, 0, w, 0); g.addColorStop(0, "#f6e8c8"); g.addColorStop(1, "#ead6ac"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#a8322e"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(w * 0.42, h * 0.16); ctx.lineTo(w * 0.42, h * 0.96); ctx.stroke(); ctx.strokeStyle = "rgba(60,90,130,0.45)"; ctx.lineWidth = 2; for (let i = 0; i < 9; i += 1) { ctx.beginPath(); ctx.moveTo(w * 0.05, h * (0.2 + i * 0.095)); ctx.lineTo(w * 0.95, h * (0.2 + i * 0.095)); ctx.stroke(); }
  label(ctx, title, w / 2, h * 0.09, h * 0.09, { color: "#3a1c14" }); rows.forEach(([a, b], i) => { const y = h * (0.255 + i * 0.095); label(ctx, a, w * 0.07, y, h * 0.056, { align: "left", color: a === "Kevin" ? "#b0202a" : "#1c2a4a", max: w * 0.33 }); label(ctx, b, w * 0.45, y, h * 0.048, { align: "left", color: "#2a2420", max: w * 0.5 }); });
};

/** The house ledger: an open book the size of a car bonnet whose pages turn themselves while a brass-nibbed quill keeps up. */
defineProp("giantLedger", (p) => {
  p.block(3.3, 0.14, 2.3, { color: 0x0e0d12, mat: "lacquer", bevel: 0.04 }); p.box(3.36, 0.03, 2.36, { at: [0, 0.14, 0], color: PAL.gold, mat: "metal", bevel: 0.01 }); p.block(2.9, 0.42, 1.9, { at: [0, 0.14, 0], color: 0x7a1428, mat: "fabric", bevel: 0.06 }); p.box(2.96, 0.04, 1.96, { at: [0, 0.56, 0], color: PAL.gold, mat: "metal", bevel: 0.012 });
  for (let i = 0; i < 12; i += 1) p.mirror((s) => p.sphere(0.03, { at: [s * (0.06 + i * 0.12), 0.5, 0.96], color: PAL.gold, mat: "metal", seg: 7 }));
  p.group({ at: [0, 0.74, -0.02], rot: [0.3, 0, 0] }, () => {
    p.box(2.9, 0.07, 1.92, { color: 0x17604a, mat: "satin", bevel: 0.025 }); p.mirror((s) => { for (const z of [-0.88, 0.88]) p.box(0.26, 0.09, 0.2, { at: [s * 1.33, 0, z], color: PAL.gold, mat: "metal", bevel: 0.02 }); p.box(1.34, 0.12, 1.78, { at: [s * 0.69, 0.09, 0], rot: [0, 0, s * -0.045], color: 0xead6ac, mat: "matte", bevel: 0.015 }); p.picture(1.32, 1.76, { key: s < 0 ? "ledger-owed" : "ledger-owing", at: [s * 0.69, 0.155, 0], rot: [-HALF, s * -0.045, 0], res: 768, lit: true, boost: 0.86, draw: s < 0 ? ledgerPage("Owed to the House", LEDGER_LEFT) : ledgerPage("Owed by the House", LEDGER_RIGHT) }); });
    p.box(0.05, 0.02, 2.2, { at: [0.08, 0.17, 0.16], color: 0xb0202a, mat: "satin", bevel: 0 });
    for (let k = 0; k < 2; k += 1) p.move({ at: [0, 0.17, 0] }, (m) => m.picture(1.3, 1.72, { key: "ledger-turning", at: [0.65, 0, 0], rot: FLOOR, res: 256, double: true, lit: true, draw: ledgerPage("Pending", [["Everyone", "eventually"], ["Kevin", "again"]]) }), (o, t) => { const u = Math.min(1, (((t + k * 1.1) % 7) / 2.2)); const e = u * u * (3 - 2 * u); o.visible = u > 0 && u < 1; o.rotation.z = e * Math.PI; o.position.y = 0.17 + Math.sin(e * Math.PI) * 0.03; });
    // The quill
    p.move({ at: [0.9, 0.2, 0.2] }, (m) => m.group({ rot: [0.35, 0, -0.5] }, () => { m.cone(0.03, 0.16, { at: [0, 0.08, 0], rot: [Math.PI, 0, 0], color: PAL.gold, mat: "metal", seg: 8 }); m.post(0.014, 1.1, { at: [0, 0.14, 0], color: 0xf6ecd8, seg: 6 }); m.extrude([[0, 0], [0.16, 0.2], [0.19, 0.6], [0.06, 1], [-0.05, 0.6], [-0.08, 0.2]], 0.012, { at: [0, 0.42, 0], color: 0xfaf4ea, grad: 0xd84a5a, mat: "fabric", bevel: 0 }); }), (o, t) => { const line = Math.floor(t * 0.35) % 6; const u = (t * 0.35) % 1; o.position.set(0.32 + u * 0.92, 0.2 + Math.abs(Math.sin(t * 9)) * 0.02, -0.42 + line * 0.17); o.rotation.z = Math.sin(t * 9) * 0.05; });
  });
  p.halo({ at: [0, 0.5, 1.2], color: 0xffc27a, size: 3, alpha: 0.12 }); p.beam({ at: [0, 6.6, -1.2], rot: [-0.18, 0, 0], r0: 0.1, r1: 1.7, h: 6.2, color: 0xffd8a0, alpha: 0.1 });
}, { solid: [3.3, 2.3] });

/** Round card table with a banker's lamp. Draw chairs up to it. */
defineProp("ledgerCards", (p, { felt = 0x14523c }) => {
  p.lathe([[0.001, 0], [0.42, 0], [0.44, 0.05], [0.14, 0.14], [0.1, 0.56], [0.24, 0.68], [0.001, 0.68]], { color: 0x3a1c12, mat: "gloss", seg: 24 }); slab(p, sector(0, 0.92, Math.PI, 40), 0.65, 0.07, { color: 0x4a2214, mat: "gloss", bevel: 0.025 }); p.cyl(0.8, 0.8, 0.012, { at: [0, 0.755, 0], color: felt, mat: "fabric", seg: 40 }); p.torus(0.81, 0.014, { at: [0, 0.757, 0], rot: FLAT, color: PAL.gold, mat: "metal", seg: 40, tubeSeg: 5 });
  p.cyl(0.13, 0.15, 0.04, { at: [0, 0.78, 0], color: PAL.gold, mat: "metal", seg: 18 }); p.post(0.018, 0.4, { at: [0, 0.78, 0], color: PAL.gold, mat: "metal", seg: 8 }); p.cyl(0.15, 0.24, 0.13, { at: [0, 1.22, 0], color: 0x1f9a62, grad: 0x7affc0, mat: "glow", boost: 0.9, seg: 24 }); p.torus(0.24, 0.012, { at: [0, 1.16, 0], rot: FLAT, color: PAL.gold, mat: "metal", seg: 24, tubeSeg: 5 }); p.cyl(0.2, 0.2, 0.01, { at: [0, 1.15, 0], color: 0xfff0c8, mat: "glow", boost: 1.5, seg: 20 });
  for (let k = 0; k < 4; k += 1) { const a = k * HALF + 0.4; for (let i = 0; i < 3; i += 1) p.box(0.1, 0.004, 0.14, { at: [Math.cos(a + i * 0.16) * 0.52, 0.768 + i * 0.003, Math.sin(a + i * 0.16) * 0.52], rot: [0, -a + i * 0.2, 0], color: i === 1 && k % 2 ? 0xa82430 : 0xfffaf0, bevel: 0 }); for (let i = 0; i < 3 + (k * 2) % 5; i += 1) p.cyl(0.042, 0.042, 0.016, { at: [Math.cos(a + 0.6) * 0.62, 0.77 + i * 0.017, Math.sin(a + 0.6) * 0.62], color: [0xd8303e, PAL.gold, 0x2a5ad0, 0x1c1a20][k], mat: "gloss", seg: 14 }); tumbler(p, Math.cos(a - 0.45) * 0.68, 0.76, Math.sin(a - 0.45) * 0.68, 0xffa84a); }
  p.halo({ at: [0, 1.1, 0.1], color: 0x9affc8, size: 1.9, alpha: 0.24 }); p.halo({ at: [0, 0.85, 0.2], color: 0xffd8a0, size: 2, alpha: 0.24 });
}, { solid: [1.7, 1.7] });

/** Wall of numbered deposit boxes, `w` long, one of them open. */
defineProp("depositWall", (p, { w = 4.6, h = 2.7 }) => {
  p.block(w, h, 0.3, { at: [0, 0, 0.15], color: 0x2a2418, mat: "brushed", bevel: 0.03 }); const nx = Math.round(w / 0.46); const ny = 7; const bw = (w - 0.24) / nx; const bh = (h - 0.4) / ny; const gone = nx * 2 + 3;
  for (let y = 0; y < ny; y += 1) for (let x = 0; x < nx; x += 1) { const at = [-w / 2 + 0.12 + (x + 0.5) * bw, 0.2 + (y + 0.5) * bh, 0.31]; if (y * nx + x === gone) { p.box(bw - 0.05, bh - 0.05, 0.02, { at, color: 0x0a0806, bevel: 0 }); p.box(bw - 0.08, bh - 0.1, 0.36, { at: [at[0], at[1] - 0.02, 0.48], color: 0xb8842e, mat: "metal", bevel: 0.01 }); p.sphere(0.07, { at: [at[0], at[1] + 0.08, 0.5], color: 0xffd23a, mat: "gloss", seg: 10 }); p.halo({ at: [at[0], at[1] + 0.1, 0.6], color: 0xffd98a, size: 0.9, alpha: 0.5 }); continue; } p.box(bw - 0.04, bh - 0.04, 0.05, { at, color: (x * 3 + y * 5) % 7 ? 0xc89038 : 0x9a6a24, mat: "metal", bevel: 0.014 }); p.box(bw * 0.4, 0.04, 0.012, { at: [at[0], at[1] + bh * 0.2, 0.34], color: 0x1c1410, bevel: 0 }); p.mirror((s) => p.box(0.03, 0.03, 0.012, { at: [at[0] + s * 0.06, at[1] - bh * 0.18, 0.34], color: 0x1c1410, bevel: 0 })); }
  p.box(w + 0.1, 0.12, 0.42, { at: [0, h + 0.02, 0.17], color: 0x14281f, mat: "lacquer", bevel: 0.03 }); p.box(w, 0.03, 0.03, { at: [0, h - 0.07, 0.37], color: 0xffd08a, mat: "glow", boost: 1.7, bevel: 0 }); for (let i = 0; i < 3; i += 1) p.halo({ at: [(i - 1) * w * 0.33, h - 0.4, 0.6], color: 0xffb45a, size: 2.2, alpha: 0.22 });
}, { solid: [4.6, 0.6] });

/** Iron safe, thigh high. `open` swings the door on its contents: bars | lunch. */
defineProp("ledgerSafe", (p, { c = 0x1a3a30, open = null, s = 1 }) => {
  p.group({ scale: s }, () => {
    p.mirror((k) => p.mirror((t) => p.cyl(0.07, 0.07, 0.08, { at: [k * 0.38, 0.05, t * 0.3], color: PAL.gold, mat: "metal", seg: 10 }))); const door = (z) => { p.box(0.84, 1.04, 0.08, { at: [0, 0, z], color: c, mat: "lacquer", bevel: 0.03 }); p.box(0.72, 0.92, 0.012, { at: [0, 0, z + 0.042], color: PAL.gold, mat: "metal", bevel: 0 }); p.box(0.69, 0.89, 0.016, { at: [0, 0, z + 0.044], color: shade(c, 1.2), mat: "lacquer", bevel: 0 }); p.cyl(0.12, 0.13, 0.05, { at: [0, 0.16, z + 0.07], rot: FLAT, color: PAL.chrome, mat: "metal", seg: 24 }); p.cyl(0.04, 0.05, 0.05, { at: [0, 0.16, z + 0.11], rot: FLAT, color: 0x14141a, mat: "gloss", seg: 14 }); p.torus(0.1, 0.014, { at: [0, -0.16, z + 0.1], color: PAL.gold, mat: "metal", seg: 20, tubeSeg: 6 }); for (let i = 0; i < 3; i += 1) p.box(0.02, 0.24, 0.02, { at: [0, -0.16, z + 0.1], rot: [0, 0, i * 1.047], color: PAL.gold, mat: "metal", bevel: 0 }); };
    if (open) {
      p.block(0.96, 0.08, 0.76, { at: [0, 0.08, 0], color: c, mat: "lacquer", bevel: 0.02 }); p.block(0.96, 0.08, 0.76, { at: [0, 1.12, 0], color: c, mat: "lacquer", bevel: 0.02 }); p.mirror((k) => p.block(0.08, 1, 0.76, { at: [k * 0.44, 0.14, 0], color: c, mat: "lacquer", bevel: 0.02 })); p.block(0.9, 1, 0.06, { at: [0, 0.14, -0.34], color: 0x5a3a1a, bevel: 0 }); p.box(0.82, 0.03, 0.66, { at: [0, 0.64, 0], color: PAL.gold, mat: "metal", bevel: 0 });
      p.group({ at: [-0.44, 0.64, 0.38], rot: [0, -2, 0] }, () => p.group({ at: [0.44, 0, 0] }, () => door(0)));
      if (open === "lunch") { p.cyl(0.2, 0.16, 0.02, { at: [0, 0.67, 0.08], color: 0xf6f0e4, mat: "gloss", seg: 20 }); for (const [y, col] of [[0, 0xe0b070], [0.035, 0x6ab04a], [0.06, 0xf0c23a], [0.085, 0xd86a5a], [0.12, 0xe0b070]]) p.extrude([[-0.15, -0.09], [0.15, -0.09], [0, 0.13]], 0.03, { at: [0, 0.7 + y, 0.08], rot: FLAT, color: col, bevel: 0.006 }); p.cyl(0.05, 0.05, 0.22, { at: [0.26, 0.78, 0], color: 0xd8303e, mat: "gloss", seg: 12 }); p.box(0.3, 0.14, 0.02, { at: [-0.05, 0.4, 0.2], rot: [-0.3, 0, 0.1], color: 0xfff4c8, bevel: 0 }); } else for (let y = 0; y < 3; y += 1) for (let x = 0; x < 4 - y; x += 1) p.box(0.17, 0.08, 0.34, { at: [-0.28 + x * 0.19 + y * 0.09, 0.2 + y * 0.085, 0.04], color: PAL.gold, mat: "metal", bevel: 0.018 });
      p.halo({ at: [0, 0.8, 0.3], color: 0xffd98a, size: 1.4, alpha: 0.4 });
    } else { p.block(0.96, 1.12, 0.72, { at: [0, 0.08, 0], color: c, mat: "lacquer", bevel: 0.05 }); p.group({ at: [0, 0.64, 0] }, () => door(0.37)); }
    p.box(1.02, 0.05, 0.82, { at: [0, 1.22, 0], color: PAL.gold, mat: "metal", bevel: 0.015 });
  });
}, { solid: [1, 0.8] });

/** A century of account books with a rolling ladder. `w` long. */
defineProp("ledgerShelves", (p, { w = 5, h = 3.2 }) => {
  p.block(w, h, 0.12, { at: [0, 0, 0.06], color: 0x1c0f0a, mat: "satin", bevel: 0 }); const n = Math.round(w / 1.25); const u = w / n; for (let i = 0; i <= n; i += 1) p.block(0.09, h, 0.46, { at: [-w / 2 + i * u, 0, 0.23], color: 0x4a2414, mat: "gloss", bevel: 0.015 });
  const cols = [0x7a1428, 0x17604a, 0x1f2f5a, 0x8a5a24, 0x3a1a3a, 0xa8722a]; for (let r = 0; r <= 6; r += 1) { const y = 0.16 + r * ((h - 0.36) / 6); p.box(w, 0.05, 0.46, { at: [0, y, 0.23], color: 0x4a2414, mat: "gloss", bevel: 0.01 }); if (r === 6) break; for (let i = 0; i < n; i += 1) { let x = -w / 2 + i * u + 0.09; const end = x + u - 0.22; while (x < end) { const bw = 0.07 + p.rand() * 0.06; const bh = 0.28 + p.rand() * 0.1; if (p.rand() > 0.06) { const c = cols[Math.floor(p.rand() * 6)]; p.box(bw, bh, 0.28, { at: [x + bw / 2, y + 0.03 + bh / 2, 0.26], rot: [0, 0, p.rand() > 0.93 ? 0.16 : 0], color: c, mat: "satin", bevel: 0 }); p.box(bw + 0.002, 0.025, 0.004, { at: [x + bw / 2, y + 0.03 + bh * 0.76, 0.402], color: PAL.gold, mat: "metal", bevel: 0 }); } x += bw + 0.008; } } }
  p.box(w + 0.12, 0.14, 0.56, { at: [0, h, 0.26], color: 0x5a2c18, mat: "gloss", bevel: 0.03 }); p.cyl(0.02, 0.02, w, { at: [0, h - 0.24, 0.52], rot: [0, 0, HALF], color: PAL.gold, mat: "metal", seg: 8 });
  p.group({ at: [w * 0.2, 0, 0.78], rot: [-0.1, 0, 0] }, () => { p.mirror((s) => p.post(0.025, h - 0.2, { at: [s * 0.2, 0, 0], color: 0xa86a34, mat: "gloss", seg: 8 })); for (let i = 1; i < 9; i += 1) p.box(0.4, 0.03, 0.07, { at: [0, i * 0.33, 0], color: 0xa86a34, mat: "gloss", bevel: 0.006 }); });
  for (let i = 0; i < n; i += 1) p.halo({ at: [-w / 2 + (i + 0.5) * u, h - 0.5, 0.7], color: 0xffb45a, size: 1.6, alpha: 0.2 });
}, { solid: [5, 0.9] });

/** Stock ticker under a glass dome, long past the end of its basket. */
defineProp("ledgerTicker", (p) => {
  p.lathe([[0.001, 0], [0.3, 0], [0.31, 0.06], [0.1, 0.14], [0.09, 0.72], [0.26, 0.82], [0.28, 0.86], [0.001, 0.86]], { color: 0x3a1c12, mat: "gloss", seg: 26 }); p.torus(0.27, 0.014, { at: [0, 0.86, 0], rot: FLAT, color: PAL.gold, mat: "metal", seg: 26, tubeSeg: 5 }); p.block(0.22, 0.12, 0.2, { at: [0, 0.87, 0], color: PAL.gold, mat: "metal", bevel: 0.02 }); p.sphere(0.24, { at: [0, 0.94, 0], scale: [1, 1.15, 1], color: 0xdff4ff, mat: "glass", seg: 22 });
  p.move({ at: [0, 1.05, 0.02] }, (m) => { m.cyl(0.075, 0.075, 0.05, { rot: [0, 0, HALF], color: PAL.goldLight, mat: "metal", seg: 14 }); for (let i = 0; i < 4; i += 1) m.box(0.056, 0.13, 0.015, { rot: [i * 0.785, 0, 0], color: 0x6a4414, mat: "metal", bevel: 0 }); }, (o, t) => { o.rotation.x = Math.floor(t * 6) * 0.52; });
  for (let k = 0; k < 7; k += 1) { const pts = [[0, 0.96, 0.12], [0.02 * k, 0.9, 0.32]]; for (let i = 0; i < 9; i += 1) { const a = k * 1.9 + i * 0.9; pts.push([Math.cos(a) * (0.26 + k * 0.035), Math.max(0.03, 0.62 - i * 0.085), 0.24 + Math.sin(a) * (0.22 + k * 0.03)]); } if (k < 3) p.tube(pts, 0.014, { color: 0xfff6e0, seg: 4, steps: 40 }); else p.torus(0.16 + k * 0.045, 0.02, { at: [(hash2(k, 1) - 0.5) * 0.3, 0.03 + (k % 3) * 0.03, 0.3 + (hash2(k, 2) - 0.5) * 0.2], rot: [HALF + (hash2(k, 3) - 0.5) * 0.4, 0, 0], color: 0xfff6e0, seg: 22, tubeSeg: 4 }); }
  p.halo({ at: [0, 1.1, 0.2], color: 0xffd08a, size: 1.2, alpha: 0.3 });
}, { solid: [0.7, 0.8] });

/** Chalked prices, updated by hand whenever anyone sighs. */
defineProp("quoteBoard", (p, { w = 4.4 }) => {
  p.grounding = 0; p.box(w, 1.9, 0.1, { at: [0, 1.95, 0.08], color: 0x5a2c18, mat: "gloss", bevel: 0.03 });
  p.picture(w - 0.2, 1.7, { key: "quote-board", at: [0, 1.95, 0.14], res: 768, lit: true, boost: 1.35, draw: (ctx, cw, ch) => {
    ctx.fillStyle = "#143028"; ctx.fillRect(0, 0, cw, ch); for (let i = 0; i < 40; i += 1) { ctx.fillStyle = `rgba(220,235,225,${hash2(i, 1) * 0.05})`; ctx.fillRect(hash2(i, 2) * cw, hash2(i, 3) * ch, 160, 14); }
    label(ctx, "Tonight's Quotations", cw / 2, ch * 0.1, ch * 0.12, { color: "#ffe2a8" });
    [["HOPE", "14 1/8", 1], ["REGRET", "99 3/4", 1], ["ICE", "melting", 0], ["KEVIN", "delisted", 0], ["BULL", "at large", 1], ["BEAR", "stolen", 0], ["CLAMS", "2 for 1", 1], ["LUCK", "no bid", 0], ["ADVICE", "free, 0", 0], ["LLAMA", "call desk", 1]].forEach(([n, v, up], i) => { const x = cw * (i < 5 ? 0.05 : 0.54); const y = ch * (0.27 + (i % 5) * 0.15); label(ctx, n, x, y, ch * 0.095, { align: "left", color: "#f2f6ee" }); label(ctx, v, x + cw * 0.41, y, ch * 0.085, { align: "right", color: up ? "#8affc0" : "#ff9a8a" }); }); ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cw * 0.5, ch * 0.2); ctx.lineTo(cw * 0.5, ch * 0.95); ctx.stroke();
  } });
  p.box(w, 0.05, 0.16, { at: [0, 0.98, 0.14], color: 0x5a2c18, mat: "gloss", bevel: 0.01 }); for (let i = 0; i < 4; i += 1) p.cyl(0.014, 0.014, 0.1, { at: [-0.6 + i * 0.3, 1.02, 0.16], rot: [0, i, HALF], color: 0xfaf6ee, seg: 6 }); for (const x of [-w * 0.3, w * 0.3]) { p.tube([[x, 2.95, 0.1], [x, 3.12, 0.3], [x, 3.02, 0.46]], 0.018, { color: PAL.gold, mat: "metal", seg: 7 }); p.cone(0.13, 0.14, { at: [x, 2.98, 0.48], color: 0x1f9a62, mat: "gloss", seg: 16 }); p.halo({ at: [x, 2.7, 0.5], color: 0xffd8a0, size: 1.8, alpha: 0.3 }); }
});

/** Deco chandelier: tiers of glass batons under a brass sunburst, hung from the ceiling. `y` is its lowest point. */
defineProp("ledgerChandelier", (p, { y = 3.9, r = 0.85 }) => {
  p.grounding = 0; p.shadow = false; p.post(0.02, 6.6 - y - 1.1, { at: [0, y + 1.1, 0], color: PAL.gold, mat: "metal", seg: 6 });
  for (let t = 0; t < 4; t += 1) { const q = r * (1 - t * 0.23); const h = y + 0.95 - t * 0.3; p.torus(q, 0.028, { at: [0, h, 0], rot: FLAT, color: PAL.gold, mat: "metal", seg: 32, tubeSeg: 6 }); const n = Math.round(q * 26); for (let i = 0; i < n; i += 1) { const a = (i / n) * Math.PI * 2; p.box(0.05, 0.3, 0.03, { at: [Math.cos(a) * q, h - 0.17, Math.sin(a) * q], rot: [0, -a + HALF, 0], color: 0xfff0cc, grad: 0xffc26a, mat: "glow", boost: i % 3 ? 0.75 : 1.2, bevel: 0 }); } }
  p.sphere(0.09, { at: [0, y - 0.1, 0], color: PAL.gold, mat: "metal", seg: 14 }); p.halo({ at: [0, y + 0.5, 0], color: 0xffc27a, size: 4, alpha: 0.32 });
});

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
/** Juke-joint mural, one long scene per `scene`: river | train | band | garden. Flat colour, white outlines, bottle-cap border. */
function muralArt(scene) {
  return (ctx, w, h) => {
    const TAU = Math.PI * 2; const pale = "#f8e8c4"; const u = h; let pen = u;
    const fill = (color, path, line = pale, lw = 0.012) => { ctx.beginPath(); path(); ctx.fillStyle = color; ctx.fill(); if (line) { ctx.strokeStyle = line; ctx.lineWidth = pen * lw; ctx.lineJoin = "round"; ctx.stroke(); } };
    const [sky, land, far] = { river: ["#1f2f6a", "#1f6a8a", "#e0602a"], train: ["#d8582a", "#6a2430", "#f0b03a"], band: ["#5a1c4a", "#c8302a", "#f0a02a"], garden: ["#12606a", "#2a7a3a", "#f0c03a"] }[scene];
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    const sx = w * { river: 0.72, train: 0.3, band: 0.5, garden: 0.2 }[scene]; const sy = h * 0.42;
    for (let i = 0; i < 36; i += 1) { const a = (i / 36) * TAU; ctx.fillStyle = i % 2 ? far : sky; ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.arc(sx, sy, w, a, a + TAU / 36); ctx.fill(); } ctx.globalAlpha = 1;
    fill(scene === "river" ? "#f8f0d0" : far, () => ctx.arc(sx, sy, u * 0.2, 0, 7)); fill(scene === "river" ? "#e8dcb0" : "#c8302a", () => ctx.arc(sx, sy, u * 0.14, 0, 7)); ctx.fillStyle = "#1a0c14"; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx + s * u * 0.05, sy - u * 0.02, u * 0.016, u * 0.024, 0, 0, 7); ctx.fill(); } ctx.strokeStyle = "#1a0c14"; ctx.lineWidth = u * 0.014; ctx.beginPath(); ctx.arc(sx, sy + u * 0.02, u * 0.06, 0.3, Math.PI - 0.3); ctx.stroke();
    for (let i = 0; i < 90; i += 1) { ctx.fillStyle = [pale, "#f0c03a", "#e06a3a"][i % 3]; ctx.beginPath(); ctx.arc(hash2(i, 1) * w, hash2(i, 2) * h * 0.6, u * (0.004 + hash2(i, 3) * 0.008), 0, 7); ctx.fill(); }
    fill(land, () => { ctx.moveTo(0, h); ctx.lineTo(0, h * 0.72); for (let x = 0; x <= w; x += w / 40) ctx.lineTo(x, h * (0.72 + Math.sin(x / u * 2.2) * 0.035)); ctx.lineTo(w, h); });
    const person = (x, y, s, coat, skin, hat, tool) => {
      ctx.save(); ctx.translate(x, y); ctx.scale(s * u, s * u); pen = 1; // figures are drawn in their own units
      fill(coat, () => { ctx.moveTo(-0.13, 0); ctx.quadraticCurveTo(-0.17, -0.36, 0, -0.38); ctx.quadraticCurveTo(0.17, -0.36, 0.13, 0); }, pale, 0.012 / (s * 1.1)); ctx.strokeStyle = "#1a0c14"; ctx.lineWidth = 0.05; for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(k * 0.06, 0); ctx.lineTo(k * 0.07, 0.2); ctx.stroke(); }
      fill(skin, () => ctx.arc(0, -0.5, 0.11, 0, 7), null); ctx.fillStyle = pale; for (const k of [-1, 1]) { ctx.beginPath(); ctx.arc(k * 0.04, -0.51, 0.018, 0, 7); ctx.fill(); } ctx.strokeStyle = pale; ctx.lineWidth = 0.014; ctx.beginPath(); ctx.arc(0, -0.475, 0.04, 0.3, 2.8); ctx.stroke();
      if (hat) { ctx.fillStyle = hat; ctx.fillRect(-0.17, -0.6, 0.34, 0.035); ctx.fillRect(-0.09, -0.71, 0.18, 0.12); }
      if (tool === "guitar") { ctx.rotate(-0.45); fill("#e08a2a", () => { ctx.ellipse(-0.06, -0.2, 0.13, 0.1, 0, 0, 7); }, pale, 0.01); fill("#5a2a14", () => ctx.rect(0.04, -0.215, 0.34, 0.03), null); ctx.fillStyle = "#1a0c14"; ctx.beginPath(); ctx.arc(-0.04, -0.2, 0.035, 0, 7); ctx.fill(); }
      if (tool === "horn") fill("#f0c03a", () => { ctx.moveTo(0.05, -0.47); ctx.lineTo(0.34, -0.56); ctx.lineTo(0.42, -0.68); ctx.lineTo(0.48, -0.46); ctx.lineTo(0.36, -0.51); ctx.lineTo(0.06, -0.44); }, pale, 0.01);
      if (tool === "bass") { fill("#a8482a", () => { ctx.ellipse(0.22, -0.02, 0.13, 0.2, 0, 0, 7); }, pale, 0.01); fill("#5a2a14", () => ctx.rect(0.2, -0.74, 0.035, 0.6), null); }
      if (tool === "keys") { fill("#2a1a3a", () => ctx.rect(0.08, -0.3, 0.42, 0.42), pale, 0.01); ctx.fillStyle = pale; ctx.fillRect(0.04, -0.16, 0.2, 0.05); }
      ctx.restore(); pen = u;
    };
    if (scene === "river") {
      for (let r = 0; r < 4; r += 1) { ctx.strokeStyle = ["#5ac0d0", pale, "#2a8aa8", "#8ae0e0"][r]; ctx.lineWidth = u * 0.012; ctx.beginPath(); for (let x = 0; x <= w; x += 6) ctx.lineTo(x, h * (0.8 + r * 0.05) + Math.sin(x / u * 9 + r * 2) * u * 0.014); ctx.stroke(); }
      const bx = w * 0.3; fill(pale, () => ctx.rect(bx - u * 0.5, h * 0.62, u, u * 0.14)); fill("#c8302a", () => ctx.rect(bx - u * 0.56, h * 0.74, u * 1.12, u * 0.06)); fill(pale, () => ctx.rect(bx - u * 0.38, h * 0.5, u * 0.72, u * 0.12)); fill("#c8302a", () => ctx.arc(bx + u * 0.6, h * 0.7, u * 0.16, 0, 7)); for (let i = 0; i < 8; i += 1) { ctx.strokeStyle = pale; ctx.beginPath(); ctx.moveTo(bx + u * 0.6, h * 0.7); ctx.lineTo(bx + u * (0.6 + Math.cos(i * 0.785) * 0.16), h * 0.7 + Math.sin(i * 0.785) * u * 0.16); ctx.stroke(); }
      for (const k of [-0.22, -0.06]) { fill("#1a0c14", () => ctx.rect(bx + u * k, h * 0.3, u * 0.07, u * 0.2)); for (let i = 0; i < 5; i += 1) fill("rgba(248,232,196,0.8)", () => ctx.arc(bx + u * (k - i * 0.09), h * (0.26 - i * 0.03), u * (0.03 + i * 0.012), 0, 7), null); } ctx.fillStyle = "#f0b03a"; for (let i = 0; i < 9; i += 1) ctx.fillRect(bx - u * 0.45 + i * u * 0.11, h * 0.66, u * 0.05, u * 0.06);
      person(w * 0.54, h * 0.76, 0.62, "#c8302a", "#5a2f1a", "#1a0c14", "guitar"); fill("#2a7a4a", () => { ctx.ellipse(w * 0.88, h * 0.86, u * 0.34, u * 0.07, 0, 0, 7); }); ctx.fillStyle = pale; for (let i = 0; i < 8; i += 1) { ctx.beginPath(); ctx.moveTo(w * 0.88 - u * 0.33 + i * u * 0.035, h * 0.86); ctx.lineTo(w * 0.88 - u * 0.315 + i * u * 0.035, h * 0.9); ctx.lineTo(w * 0.88 - u * 0.3 + i * u * 0.035, h * 0.86); ctx.fill(); }
    } else if (scene === "train") {
      ctx.strokeStyle = pale; ctx.lineWidth = u * 0.014; for (const y of [0.88, 0.92]) { ctx.beginPath(); ctx.moveTo(0, h * y); ctx.lineTo(w, h * y); ctx.stroke(); } for (let i = 0; i < w / (u * 0.12); i += 1) { ctx.beginPath(); ctx.moveTo(i * u * 0.12, h * 0.86); ctx.lineTo(i * u * 0.12, h * 0.94); ctx.stroke(); }
      for (let c = 0; c < 4; c += 1) { const x = w * 0.42 + c * u * 0.62; fill(["#1f5a78", "#1f7a5a", "#5a2a6a", "#c88a1a"][c], () => ctx.roundRect(x, h * 0.6, u * 0.56, u * 0.24, u * 0.03)); ctx.fillStyle = "#ffe8a0"; for (let i = 0; i < 4; i += 1) ctx.fillRect(x + u * (0.05 + i * 0.13), h * 0.65, u * 0.08, u * 0.08); for (const k of [0.12, 0.44]) fill("#1a0c14", () => ctx.arc(x + u * k, h * 0.86, u * 0.05, 0, 7)); }
      const ex = w * 0.42 - u * 0.66; fill("#1a1420", () => ctx.roundRect(ex, h * 0.62, u * 0.6, u * 0.22, u * 0.04)); fill("#c8302a", () => ctx.rect(ex + u * 0.4, h * 0.5, u * 0.22, u * 0.34)); fill("#1a1420", () => { ctx.moveTo(ex + u * 0.1, h * 0.62); ctx.lineTo(ex + u * 0.06, h * 0.46); ctx.lineTo(ex + u * 0.22, h * 0.46); ctx.lineTo(ex + u * 0.18, h * 0.62); }); for (const k of [0.1, 0.27, 0.48]) fill("#f0c03a", () => ctx.arc(ex + u * k, h * 0.86, u * 0.06, 0, 7)); for (let i = 0; i < 9; i += 1) fill("rgba(248,232,196,0.85)", () => ctx.arc(ex + u * (0.14 + i * 0.13), h * (0.36 - Math.sin(i * 0.5) * 0.08), u * (0.04 + i * 0.008), 0, 7), null);
      person(w * 0.1, h * 0.8, 0.66, "#1f5a78", "#6a3a20", "#1a0c14", "horn"); person(w * 0.93, h * 0.82, 0.62, "#f0b03a", "#5a2f1a", null, "guitar");
    } else if (scene === "band") {
      [["#1f5a78", "#6a3a20", "#1a0c14", "horn"], ["#1f7a5a", "#5a2f1a", null, "guitar"], ["#f0b03a", "#7a4a2a", "#5a1c2a", "bass"], ["#5a2a8a", "#5a2f1a", "#1a0c14", "keys"], ["#c8302a", "#8a5a34", null, "horn"], ["#1f5a78", "#6a3a20", "#c88a1a", "guitar"]].forEach((q, i) => person(w * (0.09 + i * 0.165), h * (0.76 + (i % 2) * 0.04), 0.86, ...q));
      for (let i = 0; i < 16; i += 1) { const x = hash2(i, 5) * w; const y = h * (0.1 + hash2(i, 6) * 0.16); ctx.fillStyle = pale; ctx.beginPath(); ctx.ellipse(x, y, u * 0.022, u * 0.016, -0.4, 0, 7); ctx.fill(); ctx.fillRect(x + u * 0.016, y - u * 0.09, u * 0.008, u * 0.09); }
    } else {
      for (let i = 0; i < 9; i += 1) { const x = w * (0.06 + i * 0.11); const y = h * (0.36 + hash2(i, 4) * 0.2); ctx.strokeStyle = "#1a4a2a"; ctx.lineWidth = u * 0.02; ctx.beginPath(); ctx.moveTo(x, h); ctx.quadraticCurveTo(x + u * 0.06, h * 0.7, x, y); ctx.stroke(); const c = ["#e0402a", "#f0b03a", "#e05a9a", "#f8e8c4"][i % 4]; for (let k = 0; k < 8; k += 1) fill(c, () => ctx.ellipse(x + Math.cos(k * 0.785) * u * 0.08, y + Math.sin(k * 0.785) * u * 0.08, u * 0.06, u * 0.035, k * 0.785, 0, 7), pale, 0.006); fill("#5a2a14", () => ctx.arc(x, y, u * 0.05, 0, 7)); }
      for (const [x, y, c, s] of [[0.34, 0.2, "#c8302a", 1], [0.66, 0.16, "#2a5ac8", -1], [0.86, 0.26, "#f0b03a", -1]]) { ctx.save(); ctx.translate(w * x, h * y); ctx.scale(s, 1); fill(c, () => { ctx.moveTo(-u * 0.2, u * 0.02); ctx.quadraticCurveTo(0, -u * 0.16, u * 0.14, -u * 0.02); ctx.lineTo(u * 0.2, 0); ctx.quadraticCurveTo(u * 0.06, u * 0.12, -u * 0.08, u * 0.06); ctx.lineTo(-u * 0.24, u * 0.12); }); ctx.fillStyle = "#1a0c14"; ctx.beginPath(); ctx.arc(u * 0.11, -u * 0.025, u * 0.012, 0, 7); ctx.fill(); ctx.restore(); }
    }
    // The border: painted planks carrying a run of bottle caps
    const b = u * 0.075; ctx.fillStyle = "#3a1a10"; ctx.fillRect(0, 0, w, b); ctx.fillRect(0, h - b, w, b); ctx.fillRect(0, 0, b, h); ctx.fillRect(w - b, 0, b, h);
    const cap = (x, y, i) => { const c = ["#e04a3a", "#f0c03a", "#3f9ab0", "#f0e6d0", "#3f9a5a"][i % 5]; ctx.fillStyle = "#c8ccd0"; ctx.beginPath(); for (let k = 0; k < 28; k += 1) { const r = b * (k % 2 ? 0.4 : 0.34); ctx.lineTo(x + Math.cos(k * TAU / 28) * r, y + Math.sin(k * TAU / 28) * r); } ctx.fill(); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, b * 0.28, 0, 7); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,0.4)"; ctx.beginPath(); ctx.arc(x - b * 0.09, y - b * 0.09, b * 0.07, 0, 7); ctx.fill(); };
    const n = Math.round(w / b); for (let i = 0; i <= n; i += 1) { cap(b / 2 + (i / n) * (w - b), b / 2, i); cap(b / 2 + (i / n) * (w - b), h - b / 2, i + 2); } const m = Math.round(h / b); for (let i = 1; i < m; i += 1) { cap(b / 2, b / 2 + (i / m) * (h - b), i); cap(w - b / 2, b / 2 + (i / m) * (h - b), i + 3); }
  };
}

/** A wall-length folk mural, washed from below. */
defineProp("bluesMural", (p, { w = 7, h = 2.7, scene = "river" }) => {
  p.grounding = 0; p.shadow = false; p.box(w + 0.16, h + 0.16, 0.08, { color: 0x4a2414, mat: "satin", bevel: 0.02 });
  const n = Math.round(w / 2.3); const lamps = Array.from({ length: n }, (_, i) => ((i + 0.5) / n - 0.5) * w); const art = muralArt(scene);
  // The lamps' light is painted in: a glow standing in front of a wall is cut off where it meets it.
  p.picture(w, h, { key: `mural-${scene}-${w}-${h}`, at: [0, 0, 0.05], res: 1280, lit: true, boost: 1.1, finish: { roughness: 0.6, emissive: 0x241810 }, draw: (ctx, cw, ch) => {
    art(ctx, cw, ch); ctx.globalCompositeOperation = "screen";
    for (const x of lamps) { ctx.save(); ctx.translate((x / w + 0.5) * cw, 0); ctx.scale(0.8, 1); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, ch * 0.95); g.addColorStop(0, "rgba(255,206,132,0.62)"); g.addColorStop(0.4, "rgba(255,180,96,0.26)"); g.addColorStop(1, "rgba(255,170,90,0)"); ctx.fillStyle = g; ctx.fillRect(-ch, 0, ch * 2, ch); ctx.restore(); }
    ctx.globalCompositeOperation = "source-over";
  } });
  for (const x of lamps) { p.tube([[x, h / 2 + 0.08, 0.02], [x, h / 2 + 0.24, 0.25], [x, h / 2 + 0.12, 0.42]], 0.018, { color: PAL.gold, mat: "metal", seg: 6 }); p.cone(0.11, 0.13, { at: [x, h / 2 + 0.08, 0.44], color: 0x8a5a1a, mat: "metal", seg: 12 }); p.halo({ at: [x, h / 2, 0.46], color: 0xffc27a, size: 0.62, alpha: 0.5 }); }
});

/**
 * Bottle-cap mosaic for a counter front or a wall, every cap a real one.
 * Rows of `n` colours swing through waves and diamonds.
 */
defineProp("capMosaic", (p, { w = 6.8, h = 0.7 }) => {
  p.grounding = 0; p.shadow = false; const s = 0.115; const tones = [0xe04a3a, 0xf0c03a, 0x2a9ab0, 0xf0e6d0, 0x2f9a5a, 0xe8782a];
  p.box(w, h, 0.03, { color: 0x24100a, bevel: 0 }); for (let y = 0; y < h / s - 0.5; y += 1) for (let x = 0; x < w / s - 0.5; x += 1) {
    const u = Math.abs(((x + 60) % 12) - 6); const v = Math.abs(y - h / s / 2); const k = Math.floor((u + v * 1.4) / 1.5);
    p.cyl(0.044, 0.052, 0.022, { at: [-w / 2 + (x + 0.5) * s, -h / 2 + (y + 0.5) * s, 0.024], rot: FLAT, color: tones[k % 6], mat: "gloss", seg: 7 });
  }
});

/** The house heart: a winged, flaming, chase-lit neon as wide as a car, beating a little behind the drummer. */
defineProp("soulHeart", (p, { s = 1 }) => {
  p.grounding = 0; p.shadow = false; p.group({ scale: s }, () => {
    const outline = Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2; return [0.062 * 16 * Math.sin(a) ** 3, 0.062 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]; });
    p.mirror((k) => { for (let i = 0; i < 6; i += 1) { const a = 0.5 - i * 0.2; const l = 1.75 - i * 0.17; p.group({ at: [k * 0.72, 0.18 - i * 0.12, -0.02 - i * 0.012], rot: [0, 0, k * a] }, () => { p.sphere(0.5, { at: [k * l * 0.52, 0, 0], scale: [l, 0.3, 0.12], color: [0x1f5a78, 0x2a7a9a, 0xf0b03a][i % 3], mat: "gloss", seg: 16 }); p.tube([[k * 0.14, 0.02, 0.09], [k * l * 0.6, 0.12, 0.09], [k * l * 0.99, 0, 0.07], [k * l * 0.6, -0.12, 0.09], [k * 0.14, -0.02, 0.09]], 0.018, { color: [0x5ad0ff, 0x7af0e0, 0xffd06a][i % 3], mat: "glow", boost: 1.7, steps: 26, seg: 5 }); }); } });
    for (let i = 0; i < 7; i += 1) { const x = (i - 3) * 0.15; const l = 0.75 - Math.abs(i - 3) * 0.12; p.cone(0.11, l, { at: [x, 0.78 + l / 2 - Math.abs(x) * 0.1, -0.04], rot: [0, 0, -x * 0.7], color: i % 2 ? 0xffd04a : 0xff8a2a, grad: i % 2 ? 0xff7a1a : 0xff3a2a, mat: "glow", boost: 1.05, seg: 8 }); }
    p.move({ at: [0, 0, 0.06] }, (m) => {
      m.extrude(outline, 0.16, { color: 0xb8182a, mat: "lacquer", bevel: 0.05, curveSeg: 4 }); m.tube(outline.map(([x, y]) => [x * 0.93, y * 0.93, 0.15]), 0.032, { color: 0xff4a5a, mat: "glow", boost: 1.9, closed: true, steps: 90, seg: 6 }); m.tube(outline.map(([x, y]) => [x * 0.6, y * 0.6 + 0.02, 0.15]), 0.024, { color: 0xffc24a, mat: "glow", boost: 1.8, closed: true, steps: 70, seg: 6 });
      outline.forEach(([x, y], i) => { if (i % 2) m.sphere(0.04, { at: [x * 1.05, y * 1.05, 0.13], color: 0xffe8b0, mat: "glow", boost: 1.9, seg: 7 }); }); m.picture(1, 0.46, { key: "soul", at: [0, 0.06, 0.16], res: 256, transparent: true, boost: 1.7, draw: (ctx, w, h) => label(ctx, "SOUL", w / 2, h * 0.54, h * 0.78, { color: "#fff0c0" }) });
    }, (o, t) => { const b = (t * 1.35) % 1; o.scale.setScalar(1 + Math.exp(-b * 9) * 0.07 + Math.exp(-Math.abs(b - 0.26) * 16) * 0.035); });
    p.halo({ at: [0, 0.1, 0.4], color: 0xff4a4a, size: 5.4, alpha: 0.3 });
  });
  p.light({ at: [0, 0.2, 1.6], color: 0xff7a6a, intensity: 9, distance: 7, halo: 0 });
});

/** Upper gallery along a back wall: floor at y = 0, one deep, bunting under a brass rail. Stand people on it. */
defineProp("bluesGallery", (p, { w = 5 }) => {
  p.grounding = 0; p.box(w, 0.16, 1.1, { at: [0, -0.08, 0.55], color: 0x4a2414, mat: "gloss", bevel: 0.03 }); p.box(w, 0.6, 0.06, { at: [0, 0.32, 1.06], color: PAL.oak, mat: "satin", bevel: 0.01 }); p.picture(w - 0.1, 0.52, { key: `gallery-${w}`, at: [0, 0.32, 1.1], res: 640, lit: true, boost: 1.1, draw: folkArt("flag", 3) }); p.box(w + 0.06, 0.07, 0.16, { at: [0, 0.68, 1.05], color: PAL.gold, mat: "metal", bevel: 0.025 });
  const n = Math.round(w / 1.2); for (let i = 0; i <= n; i += 1) { const x = -w / 2 + 0.06 + i * ((w - 0.12) / n); p.block(0.1, 0.7, 0.1, { at: [x, 0, 1.05], color: PAL.goldDeep, mat: "metal", bevel: 0.02 }); p.sphere(0.06, { at: [x, 0.78, 1.05], color: 0xffd890, mat: "glow", boost: 1.6, seg: 8 }); p.extrude([[0, 0], [0, -0.6], [0.12, -0.6], [0.9, 0]], 0.08, { at: [x, -0.14, 0.04], rot: [0, -HALF, 0], color: 0x3a1a10, mat: "gloss", bevel: 0.01 }); }
  for (let i = 0; i < n; i += 1) p.group({ at: [(i + 0.5) * (w / n) - w / 2, -2.08, 0.34], scale: [1, 1, 1] }, () => valanceSwag(p, 0, w / n - 0.06));
  p.box(w, 0.03, 0.03, { at: [0, -0.02, 1.12], color: 0xffb45a, mat: "glow", boost: 1.6, bevel: 0 });
});

/** Rig over the stage: box truss with eight moving heads, blinders and a haze that catches them. */
defineProp("bluesRig", (p, { w = 13.4, h = 4.7 }) => {
  p.grounding = 0; p.shadow = false;
  const lattice = (len) => { for (const [y, z] of [[0.14, 0.14], [0.14, -0.14], [-0.14, 0.14], [-0.14, -0.14]]) p.box(len, 0.035, 0.035, { at: [0, y, z], color: PAL.steel, mat: "brushed", bevel: 0 }); const n = Math.round(len / 0.4); for (let i = 0; i < n; i += 1) p.mirror((s) => p.box(0.022, 0.4, 0.022, { at: [-len / 2 + (i + 0.5) * (len / n), 0, s * 0.14], rot: [0, 0, i % 2 ? 0.78 : -0.78], color: PAL.steel, mat: "brushed", bevel: 0 })); };
  p.group({ at: [0, h, 0] }, () => lattice(w)); p.mirror((s) => p.group({ at: [s * w / 2, h / 2, 0], rot: [0, 0, HALF] }, () => lattice(h)));
  const tones = [0xff3a6a, 0x4a7aff, 0xffa83a, 0xa84aff, 0x3ae0ff, 0xffa83a, 0xff3a6a, 0x4a7aff];
  tones.forEach((c, i) => { const x = (i - 3.5) * 1.62; p.block(0.2, 0.12, 0.2, { at: [x, h - 0.28, 0], color: 0x14121a, bevel: 0.02 }); p.move({ at: [x, h - 0.34, 0] }, (m) => { m.cyl(0.11, 0.14, 0.3, { at: [0, -0.16, 0], color: 0x1c1a24, mat: "satin", seg: 14 }); m.cyl(0.12, 0.12, 0.02, { at: [0, -0.32, 0], color: c, mat: "glow", boost: 2.4, seg: 14 }); m.halo({ at: [0, -0.4, 0], color: c, size: 1.4, alpha: 0.5 }); m.beam({ at: [0, -0.32, 0], r0: 0.1, r1: 0.85, h: 6.6, color: c, alpha: 0.34 }); }, (o, t) => { const k = Math.floor(t / 8) % 3; const sweep = k === 0 ? Math.sin(t * 0.9 + i * 0.8) * 0.5 : k === 1 ? -(i - 3.5) * 0.17 + Math.sin(t * 1.8) * 0.12 : Math.sin(t * 1.3 + (i % 2) * Math.PI) * 0.42; o.rotation.z += (sweep - o.rotation.z) * 0.06; o.rotation.x += (-0.5 + Math.sin(t * 0.7 + i * 1.9) * 0.34 - o.rotation.x) * 0.06; }, 0); });
  for (const x of [-4.05, 0, 4.05]) { p.box(0.62, 0.34, 0.1, { at: [x, h + 0.36, 0.16], rot: [0.25, 0, 0], color: 0x14121a, bevel: 0.02 }); for (const k of [-0.15, 0.15]) { p.cyl(0.11, 0.11, 0.02, { at: [x + k, h + 0.35, 0.225], rot: [HALF + 0.25, 0, 0], color: 0xffdca0, mat: "glow", boost: 1.7, seg: 14 }); } p.halo({ at: [x, h + 0.35, 0.4], color: 0xffc27a, size: 1.6, alpha: 0.35 }); }
  for (let k = 0; k < 6; k += 1) p.move({ at: [0, 0.9, 1.4] }, (m) => m.halo({ at: [0, 0, 0], color: [0xa86aff, 0xff7a9a, 0x6a9aff][k % 3], size: 4.4, alpha: 0.13 }), (o, t) => { o.position.set(((t * 0.24 + k * 2.3) % 13.8) - 6.9, 0.8 + Math.sin(t * 0.5 + k) * 0.25, 0.6 + (k % 3) * 0.9); }, 0);
  p.light({ at: [-4, 3.4, 2.4], color: 0x7a6aff, intensity: 13, distance: 8, halo: 0 }); p.light({ at: [0, 3.6, 2.8], color: 0xffc890, intensity: 14, distance: 8, halo: 0 }); p.light({ at: [4, 3.4, 2.4], color: 0xff5a8a, intensity: 13, distance: 8, halo: 0 });
});

/** Bare tree hung with cobalt bottles that hum when it is about to rain. Lit from its roots. */
defineProp("bottleTree", (p, { h = 2.7 }) => {
  p.cyl(0.62, 0.7, 0.3, { at: [0, 0.15, 0], color: 0x6a3a20, mat: "satin", seg: 22 }); p.torus(0.63, 0.03, { at: [0, 0.3, 0], rot: FLAT, color: PAL.gold, mat: "metal", seg: 28, tubeSeg: 5 }); p.cyl(0.58, 0.58, 0.02, { at: [0, 0.3, 0], color: 0x2a1a12, seg: 20 });
  p.tube([[0, 0.2, 0], [0.06, h * 0.35, 0.03], [-0.04, h * 0.66, 0], [0.03, h, 0]], 0.075, { color: 0x5a4030, mat: "satin", seg: 8, steps: 14 });
  const tones = [0x2a5aff, 0x2a5aff, 0x3a8aff, 0x1fc0d0, 0xffa83a]; for (let i = 0; i < 27; i += 1) { const y = h * (0.32 + (i / 27) * 0.66); const a = i * 2.4; const l = 0.98 - (i / 27) * 0.62; const tip = [Math.cos(a) * l, y + 0.26, Math.sin(a) * l]; p.tube([[0, y, 0], [Math.cos(a) * l * 0.6, y + 0.06, Math.sin(a) * l * 0.6], tip], 0.02, { color: 0x5a4030, seg: 5, steps: 8 });
    p.group({ at: [tip[0], tip[1] - 0.04, tip[2]], rot: [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35] }, () => { p.lathe([[0.022, 0], [0.024, 0.09], [0.062, 0.15], [0.064, 0.3], [0.04, 0.33], [0.001, 0.33]], { color: shade(tones[i % 5], 0.75), grad: tones[i % 5], mat: "glow", boost: 1, seg: 12 }); }); p.halo({ at: [tip[0], tip[1] + 0.15, tip[2]], color: tones[i % 5], size: 0.8, alpha: 0.42 }); }
  p.light({ at: [0, 1.6, 0.7], color: 0x4a7aff, intensity: 7, distance: 5, halo: 0 });
}, { solid: [1.2, 1.2] });

/** Hot sauce, ranked. Heat runs left to right and ends in a locked box. */
defineProp("hotSauceShelf", (p, { w = 3.4 }) => {
  p.block(w, 2.7, 0.12, { at: [0, 0, 0.06], color: 0x4a2414, mat: "satin", bevel: 0.02 }); p.mirror((s) => p.block(0.1, 2.7, 0.42, { at: [s * w / 2, 0, 0.2], color: 0x5a2c18, mat: "gloss", bevel: 0.02 }));
  const heat = [0x4aa84a, 0x9ab83a, 0xf0c03a, 0xf08a2a, 0xe04a2a, 0xb01a2a, 0x5a0f2a]; for (let r = 0; r < 5; r += 1) { const y = 0.24 + r * 0.42; p.box(w, 0.04, 0.38, { at: [0, y, 0.24], color: 0x5a2c18, mat: "gloss", bevel: 0.008 }); const n = Math.round(w / 0.17); for (let i = 0; i < n; i += 1) { const u = i / (n - 1); if (r === 2 && u > 0.84) continue; const x = -w / 2 + 0.14 + u * (w - 0.28); const c = heat[Math.min(6, Math.floor(u * 6 + hash2(i, r) * 1.2))]; const h = 0.17 + hash2(i, r, 2) * 0.05; p.lathe([[0.001, 0], [0.045, 0], [0.047, h * 0.7], [0.018, h * 0.9], [0.018, h + 0.03]], { at: [x, y + 0.02, 0.26], color: c, grad: shade(c, 1.3), mat: "gloss", seg: 8 }); p.cyl(0.024, 0.024, 0.045, { at: [x, y + h + 0.065, 0.26], color: [0xc8302a, 0xf6ecd8, 0x2a7a3a][(i + r) % 3], seg: 7 }); p.cyl(0.049, 0.049, h * 0.36, { at: [x, y + 0.02 + h * 0.36, 0.26], color: 0xf6ecd0, seg: 8 }); } }
  p.group({ at: [w / 2 - 0.36, 1.26, 0.3] }, () => { p.box(0.44, 0.34, 0.3, { color: 0xd8dce4, mat: "metal", bevel: 0.02 }); p.box(0.34, 0.24, 0.02, { at: [0, 0, 0.15], color: 0xff2a1a, mat: "glow", boost: 1.3, bevel: 0 }); p.torus(0.045, 0.014, { at: [0, -0.04, 0.18], color: PAL.gold, mat: "metal", seg: 14 }); p.box(0.1, 0.08, 0.04, { at: [0, -0.1, 0.18], color: PAL.gold, mat: "metal", bevel: 0.01 }); p.halo({ at: [0, 0, 0.3], color: 0xff3a1a, size: 1.2, alpha: 0.6, flicker: 0.25 }); });
  p.box(w + 0.2, 0.52, 0.1, { at: [0, 2.72, 0.2], rot: [0.12, 0, 0], color: 0x5a1420, mat: "gloss", bevel: 0.03 }); p.picture(w + 0.06, 0.42, { key: "hot-sauce", at: [0, 2.72, 0.262], rot: [0.12, 0, 0], res: 512, boost: 1.2, draw: (ctx, cw, ch) => { const g = ctx.createLinearGradient(0, 0, cw, 0); g.addColorStop(0, "#2a8a3a"); g.addColorStop(0.45, "#f0b03a"); g.addColorStop(1, "#c81a1a"); ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch); ["Polite", "Chatty", "Rude", "Legal", "KEVIN"].forEach((t, i) => label(ctx, t, cw * (0.1 + i * 0.2), ch * 0.54, ch * 0.5, { color: "#fff6e0" })); } });
  for (const x of [-1, 0, 1]) p.halo({ at: [x * w * 0.32, 2, 0.6], color: 0xffb45a, size: 1.8, alpha: 0.24 });
}, { solid: [3.4, 0.8] });

/** Festoon bulbs strung along X between two walls, sagging `n` times. Anchors at `y`. */
defineProp("bluesFestoon", (p, { w = 22, y = 4.4, n = 3, c = 0xffc87a }) => {
  p.grounding = 0; p.shadow = false; const at = (u) => [-w / 2 + u * w, y - 0.75 * Math.abs(Math.sin(u * Math.PI * n)) ** 0.8, 0];
  p.tube(Array.from({ length: 41 }, (_, i) => at(i / 40)), 0.012, { color: 0x1c1410, seg: 4, steps: 90 }); p.mirror((s) => { p.box(0.05, 0.16, 0.12, { at: [s * (w / 2 - 0.02), y + 0.02, 0], color: PAL.gold, mat: "metal", bevel: 0.01 }); p.torus(0.05, 0.012, { at: [s * (w / 2 - 0.09), y, 0], color: PAL.gold, mat: "metal", seg: 12, tubeSeg: 5 }); });
  for (let i = 1; i < w * 1.5; i += 1) { const [x, h] = at(i / (w * 1.5)); p.cyl(0.03, 0.03, 0.07, { at: [x, h - 0.04, 0], color: 0x1c1410, seg: 6 }); p.sphere(0.06, { at: [x, h - 0.12, 0], color: c, mat: "glow", boost: 1.7, seg: 8 }); if (i % 2) p.halo({ at: [x, h - 0.12, 0], color: c, size: 0.7, alpha: 0.24 }); }
});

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

const GIGS = [["THE BUST OUTS", "surf's down"], ["The Overdrafts", "eight piece, seven paid"], ["DELTA DEBT", "the compound tour"], ["LATE CHECKOUT", "one night, three days"], ["Kevin!", "CANCELLED"], ["Llama Unplugged", "please do not clap"], ["MUDDY RIVERS", "bring a towel"], ["Split Aces", "both of them"], ["The Tilts", "leaning since '98"], ["NIGHT AUDIT", "quiet floor only"], ["Cold Gumbo", "served loud"], ["Two Drink Minimum", "feat. the minimum"]];

/** Every gig, set list and grudge since the hall opened, pasted edge to edge. `v` picks one of three layers. */
defineProp("posterWall", (p, { w = 7.3, h = 5.2, v = 0 }) => {
  p.grounding = 0; p.shadow = false;
  p.picture(w, h, { key: `poster-wall-${v}-${w}-${h}`, at: [0, h / 2 + 0.06, 0.02], res: 1536, lit: true, boost: 1.05, finish: { roughness: 0.85, emissive: 0x1c140e }, draw: (ctx, cw, ch) => {
    const u = ch / h; ctx.fillStyle = "#5a2f22"; ctx.fillRect(0, 0, cw, ch);
    for (let y = 0; y < h * 6; y += 1) for (let x = -1; x < w * 3; x += 1) { ctx.fillStyle = css(shade(0x7a4030, 0.75 + hash2(x, y, v) * 0.4)); ctx.fillRect((x + (y % 2) / 2) * u / 3 + 2, y * u / 6 + 2, u / 3 - 4, u / 6 - 4); }
    const sheet = (x, y, pw, ph, r, bg, draw) => { ctx.save(); ctx.translate(x * u, y * u); ctx.rotate(r); ctx.shadowColor = "rgba(20,6,0,0.55)"; ctx.shadowBlur = 9; ctx.shadowOffsetY = 3; ctx.fillStyle = bg; ctx.fillRect(-pw * u / 2, -ph * u / 2, pw * u, ph * u); ctx.shadowColor = "transparent"; draw(pw * u, ph * u); ctx.restore(); };
    const gig = (i, x, y, pw, r) => { const [name, line] = GIGS[(i * 5 + v * 4) % GIGS.length]; const ph = pw * 1.42; const [bg, a, b, pale] = FOLK[(i + v) % 4]; const style = Math.floor(hash2(i, v, 7) * 6);
      sheet(x, y, pw, ph, r, style === 1 ? pale : bg, (q, k) => { const ink = style === 1 ? "#1c1420" : pale;
        if (style === 0) { ctx.save(); ctx.translate(-q * 0.42, -k * 0.3); folkArt(["guitar", "sun", "heart", "hand"][i % 4], i + v)(ctx, q * 0.84, k * 0.5); ctx.restore(); } else if (style === 1) { for (let n = 0; n < 7; n += 1) { ctx.fillStyle = [b, a, bg][n % 3]; ctx.beginPath(); ctx.arc(0, k * 0.02, q * (0.42 - n * 0.055), 0, 7); ctx.fill(); } } else if (style === 4) { ctx.save(); ctx.beginPath(); ctx.rect(-q * 0.44, -k * 0.29, q * 0.88, k * 0.51); ctx.clip(); ctx.translate(-q * (0.5 + (i % 4) * 0.42), -k * 0.29); muralArt(["band", "garden", "river", "train"][i % 4])(ctx, k * 1.6, k * 0.54); ctx.restore(); } else if (style === 5) { ctx.fillStyle = b; ctx.fillRect(-q * 0.44, -k * 0.29, q * 0.88, k * 0.51); name.split(" ").slice(0, 3).forEach((word, n, all) => { ctx.save(); ctx.translate(0, k * (-0.04 + (n - (all.length - 1) / 2) * 0.16)); ctx.rotate(-0.12); label(ctx, word, 0, 0, k * 0.17, { color: n % 2 ? a : pale, max: q * 0.84 }); ctx.restore(); }); } else if (style === 2) { for (let n = 0; n < 18; n += 1) { ctx.fillStyle = n % 2 ? a : b; ctx.beginPath(); ctx.moveTo(0, k * 0.04); ctx.arc(0, k * 0.04, q * 0.46, (n / 18) * 6.283, ((n + 1) / 18) * 6.283); ctx.fill(); } ctx.fillStyle = "#1c1420"; ctx.beginPath(); ctx.arc(0, k * 0.04, q * 0.14, 0, 7); ctx.fill(); } else { ctx.fillStyle = a; ctx.fillRect(-q * 0.42, -k * 0.26, q * 0.84, k * 0.46); ctx.fillStyle = "#1c1420"; for (let n = 0; n < 5; n += 1) { ctx.beginPath(); ctx.arc(-q * 0.32 + n * q * 0.16, k * 0.02, q * 0.06, 0, 7); ctx.fill(); ctx.fillRect(-q * 0.37 + n * q * 0.16, k * 0.04, q * 0.1, k * 0.16); } }
        label(ctx, name, 0, -k * 0.39, k * 0.12, { color: ink, max: q * 0.9 }); label(ctx, line, 0, k * 0.29, k * 0.075, { font: FONT_SCRIPT, color: style === 1 ? "#a01c2a" : a, max: q * 0.88 }); label(ctx, "TONIGHT · DOORS 8 · ROOM TEMP BEER", 0, k * 0.43, k * 0.036, { font: FONT_UI, weight: "800", color: ink, max: q * 0.86 });
        if (name === "Kevin!") { ctx.rotate(-0.42); ctx.strokeStyle = "#d8182a"; ctx.lineWidth = q * 0.03; ctx.strokeRect(-q * 0.46, -k * 0.09, q * 0.92, k * 0.18); label(ctx, "CANCELLED", 0, 0, k * 0.13, { font: FONT_UI, weight: "800", color: "#d8182a", max: q * 0.86 }); } }); };
    const cols = Math.round(w / 1.02); const rows = Math.round(h / 1.24); let i = 0;
    for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) { i += 1; const j = i + v * 40; gig(i, (c + 0.5 + (hash2(j, 1) - 0.5) * 0.34) * (w / cols), (r + 0.5 + (hash2(j, 2) - 0.5) * 0.3) * (h / rows), 0.8 + hash2(j, 3) * 0.34, (hash2(j, 4) - 0.5) * 0.24); }
    // Set lists, notes and tape over the top, at reading height
    [["SET LIST", ["Bust at 22", "Bust at 23", "(costume)", "Bust at 24", "encore: 21"]], ["SECURITY", ["If you see KEVIN", "do not feed", "do not lend"]], ["WIFI", ["network: HOB", "password:", "ask the llama"]], ["LOAD OUT", ["1. drums", "2. drums", "3. more drums"]], ["LOST", ["1 kazoo (gold)", "sentimental", "very loud"]]].forEach(([t, lines], n) => sheet((0.12 + ((n + v * 0.4) % 5) * 0.2) * w, h - 1.05 - hash2(n, v) * 0.9, 0.56, 0.72, (hash2(n, 9 + v) - 0.5) * 0.3, ["#fbf6e6", "#ffe27a", "#bfe6e0", "#f6b8c8", "#fbf6e6"][n], (q, k) => { label(ctx, t, 0, -k * 0.36, k * 0.15, { font: FONT_UI, weight: "800", color: "#1c1420", max: q * 0.9 }); lines.forEach((l, m) => label(ctx, l, 0, k * (-0.16 + m * 0.14), k * 0.11, { font: FONT_SCRIPT, color: "#7a1c2a", max: q * 0.9 })); for (const s of [-1, 1]) { ctx.fillStyle = "rgba(20,20,26,0.85)"; ctx.fillRect(s * q * 0.4 - q * 0.12, -k * 0.54, q * 0.24, k * 0.1); } }));
  } });
});

/** What a room collects in an afternoon: gaffer crosses, set lists, crusts, coffee rings, cable. `w` × `d`, flat. */
defineProp("backstageMess", (p, { w = 8, d = 5, v = 0 }) => {
  p.grounding = 0; p.shadow = false;
  p.picture(w, d, { key: `mess-${v}-${w}-${d}`, at: [0, 0.027, 0], rot: FLOOR, res: 1024, lit: true, transparent: true, draw: (ctx, cw, ch) => {
    const u = cw / w; const put = (i, draw) => { ctx.save(); ctx.translate((0.06 + hash2(i, v, 1) * 0.88) * cw, (0.06 + hash2(i, v, 2) * 0.88) * ch); ctx.rotate(hash2(i, v, 3) * 6.28); draw(); ctx.restore(); };
    for (let i = 0; i < 9; i += 1) put(i, () => { ctx.strokeStyle = "rgba(90,50,24,0.45)"; ctx.lineWidth = u * 0.02; ctx.beginPath(); ctx.arc(0, 0, u * 0.08, 0.3, 6); ctx.stroke(); });
    for (let i = 10; i < 10 + w * 2.6; i += 1) put(i, () => { ctx.shadowColor = "rgba(0,0,0,0.45)"; ctx.shadowBlur = 5; ctx.fillStyle = ["#f6efdc", "#f6efdc", "#ffe27a", "#cfe6e0", "#f2c0cc"][i % 5]; ctx.fillRect(-u * 0.13, -u * 0.18, u * 0.26, u * 0.36); ctx.shadowBlur = 0; ctx.fillStyle = "rgba(40,30,40,0.7)"; for (let k = 0; k < 6; k += 1) ctx.fillRect(-u * 0.09, -u * 0.12 + k * u * 0.045, u * (0.08 + hash2(i, k) * 0.1), u * 0.012); });
    for (let i = 50; i < 50 + w * 0.8; i += 1) put(i, () => { ctx.fillStyle = ["#f0f0e8", "#ffd23a", "#ff5a8a", "#3ad0c0"][i % 4]; ctx.fillRect(-u * 0.2, -u * 0.03, u * 0.4, u * 0.06); ctx.fillRect(-u * 0.03, -u * 0.2, u * 0.06, u * 0.4); });
    for (let i = 70; i < 70 + w * 0.5; i += 1) put(i, () => { ctx.fillStyle = "#c8843a"; ctx.beginPath(); ctx.moveTo(-u * 0.12, -u * 0.1); ctx.lineTo(u * 0.12, -u * 0.1); ctx.lineTo(0, u * 0.18); ctx.fill(); ctx.fillStyle = "#f0c03a"; ctx.beginPath(); ctx.moveTo(-u * 0.1, -u * 0.06); ctx.lineTo(u * 0.1, -u * 0.06); ctx.lineTo(0, u * 0.16); ctx.fill(); ctx.fillStyle = "#c8302a"; for (const [x, y] of [[-0.03, -0.02], [0.04, 0], [0, 0.07]]) { ctx.beginPath(); ctx.arc(x * u, y * u, u * 0.022, 0, 7); ctx.fill(); } });
    for (let i = 90; i < 90 + w * 3; i += 1) put(i, () => { ctx.fillStyle = ["#e04a3a", "#2ad0c0", "#ffd23a", "#f6efdc"][i % 4]; ctx.beginPath(); ctx.moveTo(-u * 0.03, -u * 0.025); ctx.lineTo(u * 0.03, -u * 0.025); ctx.lineTo(0, u * 0.04); ctx.fill(); });
  } });
  // Three leads from a stage box to a coil: taped down in straight runs, with the slack in one loop
  for (let k = 0; k < 3; k += 1) {
    const h = (n) => hash2(k, v, n) - 0.5; const z0 = (k - 1) * d * 0.27 + h(5) * d * 0.12; const z1 = Math.max(-d * 0.42, Math.min(d * 0.42, z0 + (h(6) < 0 ? -1 : 1) * d * (0.1 + Math.abs(h(6)) * 0.24)));
    const x0 = -w / 2 + 0.4; const x1 = w / 2 - 0.45; const bend = h(7) * w * 0.4; const loop = bend < 0 ? bend + w * 0.24 : bend - w * 0.24; const zl = bend < 0 ? z1 : z0; const r = 0.17; const c = [0x14121a, 0x262a3a, 0x3a1e16][k]; const y = 0.032 + k * 0.004;
    const coil = Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return [loop + Math.sin(a) * r + (i / 8 - 0.5) * 0.1, y + i * 0.003, zl + r - Math.cos(a) * r]; });
    const corner = [[bend - 0.12, y, z0], [bend + 0.12, y, z1]]; const run = bend < 0 ? [...corner, ...coil] : [...coil, ...corner];
    p.tube([[x0, y, z0], [x0 + 0.6, y, z0 + h(8) * 0.08], ...run, [x1 - 0.5, y, z1 + h(9) * 0.08], [x1, y, z1]], 0.017, { color: c, mat: "satin", steps: 96, seg: 5, tension: 0.35 });
    for (const [x, z] of [[(x0 + Math.min(bend, loop)) / 2, bend < 0 || loop > x0 ? z0 : z1], [(x1 + Math.max(bend, loop)) / 2, z1]]) p.box(0.09, 0.006, 0.3, { at: [x, y + 0.018, z], rot: [0, h(3) * 0.4, 0], color: [0xd8d2c4, 0xffd23a, 0x3a3a44][k], mat: "satin", bevel: 0 });
    p.block(0.24, 0.09, 0.18, { at: [x0 - 0.08, 0.01, z0], color: 0x1c1a24, mat: "satin", bevel: 0.015 }); for (let i = 0; i < 3; i += 1) p.cyl(0.018, 0.018, 0.012, { at: [x0 - 0.15 + i * 0.07, 0.105, z0], color: i === k ? 0x6af0b0 : 0x8a8e98, mat: i === k ? "glow" : "metal", boost: i === k ? 1.6 : undefined, seg: 8 });
    for (let i = 0; i < 4; i += 1) p.torus(0.17 - i * 0.012, 0.017, { at: [x1 + 0.13, 0.03 + i * 0.026, z1 + 0.12], rot: FLAT, color: c, mat: "satin", seg: 20, tubeSeg: 5 });
  }
});

/** Tower of flight cases, `n` high, each stencilled with what is allegedly inside. `low` keeps it under 1.2. */
defineProp("caseTower", (p, { n = 3, set = 0, low = false }) => {
  const names = [["AMPS", "NOT DRUMS", "DRUMS"], ["HATS", "KEVIN (EMPTY)", "SOCKS"], ["GUMBO", "FRAGILE-ISH", "CABLES"], ["MOON", "SPARE LLAMA", "FOG"]][set % 4]; const tones = [0x1c1a24, 0x7a1c2a, 0x1f4a6a, 0x1c1a24, 0x2a5a40, 0xc88a2a]; const count = low ? Math.min(2, n) : n; let y = 0;
  for (let i = 0; i < count; i += 1) { const w = 1.3 - i * 0.14 - hash2(set, i) * 0.12; const h = 0.46 + hash2(set, i, 2) * 0.14; const d = 0.72 - i * 0.06; const c = tones[(set * 2 + i) % 6];
    p.group({ at: [(hash2(set, i, 4) - 0.5) * 0.12, y, 0], rot: [0, (hash2(set, i, 5) - 0.5) * 0.3, 0] }, () => { p.block(w, h, d, { color: c, mat: "satin", bevel: 0.015 }); for (const ey of [0.02, h - 0.02, h * 0.66]) { p.box(w + 0.02, 0.035, d + 0.02, { at: [0, ey, 0], color: PAL.chrome, mat: "brushed", bevel: 0 }); } p.mirror((s) => p.mirror((t) => { p.box(0.045, h, 0.045, { at: [s * w / 2, h / 2, t * d / 2], color: PAL.chrome, mat: "brushed", bevel: 0.008 }); for (const ey of [0.02, h - 0.02]) p.sphere(0.045, { at: [s * w / 2, ey, t * d / 2], color: PAL.chrome, mat: "metal", seg: 7 }); })); p.mirror((s) => p.box(0.1, 0.12, 0.02, { at: [s * w * 0.32, h * 0.66, d / 2 + 0.014], color: PAL.steel, mat: "metal", bevel: 0.005 }));
      p.picture(w * 0.62, h * 0.42, { key: `tower-${names[i % 3]}`, at: [0, h * 0.32, d / 2 + 0.006], res: 192, lit: true, transparent: true, draw: (ctx, cw, ch) => { ctx.rotate(-0.02); label(ctx, names[i % 3], cw / 2, ch / 2, ch * 0.62, { font: FONT_UI, weight: "800", color: "#f4ead4", max: cw * 0.94 }); } });
      for (let k = 0; k < 4; k += 1) p.cyl(0.05 + hash2(i, k) * 0.03, 0.05, 0.006, { at: [(hash2(set, k, i) - 0.5) * w * 0.8, h * (0.76 + hash2(k, i) * 0.12), d / 2 + 0.006], rot: FLAT, color: [0xff5a8a, 0xffd23a, 0x3ad0c0, 0xf4ead4][k], seg: 12 }); });
    y += h + 0.02; }
}, { solid: [1.3, 0.8] });

/** The support act. Shades, towel, opinions. */
defineProp("supportLlama", (p) => {
  const wool = { color: 0xf0e4d0, mat: "fabric" }; for (let i = 0; i < 30; i += 1) p.box(0.02, 0.012, 0.24, { at: [(p.rand() - 0.5) * 1.5, 0.02, (p.rand() - 0.5) * 1.4], rot: [0, p.rand() * 3, 0], color: i % 2 ? 0xe0b84a : 0xc89a34, bevel: 0 });
  for (const [x, z] of [[-0.2, 0.32], [0.2, 0.32], [-0.2, -0.34], [0.2, -0.34]]) { p.cyl(0.1, 0.065, 0.56, { at: [x, 0.32, z], ...wool, seg: 10 }); p.cyl(0.07, 0.085, 0.09, { at: [x, 0.045, z], color: 0x3a2a20, mat: "gloss", seg: 10 }); }
  p.sphere(0.4, { at: [0, 0.82, 0], scale: [0.85, 0.82, 1.3], ...wool, seg: 20 }); for (let i = 0; i < 26; i += 1) { const a = i * 2.4; p.sphere(0.13, { at: [Math.sin(a) * 0.3, 0.82 + Math.cos(a * 1.3) * 0.22, -0.46 + (i / 26) * 0.92], ...wool, seg: 8 }); } p.sphere(0.12, { at: [0, 0.98, -0.54], ...wool, seg: 10 });
  // Tour blanket
  p.extrude(sector(0.37, 0.41, 1.5, 16).map(([x, y]) => [x, -y]), 0.5, { at: [0, 0.83, 0], color: 0xb02450, mat: "fabric", bevel: 0.01 }); for (const z of [-0.2, 0, 0.2]) p.extrude(sector(0.405, 0.42, 1.5, 16).map(([x, y]) => [x, -y]), 0.05, { at: [0, 0.83, z], color: [0xffd23a, 0x3ad0c0, 0xffd23a][Math.round(z * 5 + 1)], mat: "fabric", bevel: 0 });
  p.move({ at: [0, 0.98, 0.42] }, (m) => {
    m.cyl(0.12, 0.17, 0.72, { at: [0, 0.34, 0.06], rot: [0.16, 0, 0], ...wool, seg: 12 }); for (let i = 0; i < 9; i += 1) m.sphere(0.11, { at: [Math.sin(i * 2) * 0.08, 0.05 + i * 0.075, 0.05 + Math.cos(i * 2) * 0.05], ...wool, seg: 7 });
    m.group({ at: [0, 0.78, 0.16] }, () => { m.sphere(0.17, { scale: [0.95, 0.95, 1.1], ...wool, seg: 14 }); m.capsule(0.08, 0.1, { at: [0, -0.05, 0.19], rot: [HALF, 0, 0], color: 0xdcc8a8, mat: "satin", seg: 10 }); m.sphere(0.035, { at: [0, -0.02, 0.31], scale: [1.3, 0.7, 0.7], color: 0x3a2620, mat: "gloss", seg: 8 }); m.mirror((s) => { m.capsule(0.035, 0.16, { at: [s * 0.1, 0.23, -0.04], rot: [0, 0, s * -0.2], ...wool, seg: 7 }); m.box(0.13, 0.085, 0.03, { at: [s * 0.078, 0.035, 0.175], color: 0x100e16, mat: "gloss", bevel: 0.025 }); m.box(0.012, 0.02, 0.2, { at: [s * 0.15, 0.045, 0.08], color: PAL.gold, mat: "metal", bevel: 0 }); }); m.box(0.05, 0.02, 0.02, { at: [0, 0.05, 0.185], color: PAL.gold, mat: "metal", bevel: 0 }); for (let i = 0; i < 6; i += 1) m.sphere(0.07, { at: [Math.sin(i) * 0.06, 0.15 + (i % 2) * 0.05, 0.02 + Math.cos(i) * 0.05], ...wool, seg: 7 }); m.box(0.1, 0.02, 0.09, { at: [0.02, -0.125, 0.2], rot: [0, 0.3, 0], color: 0xdcc8a8, bevel: 0.008 }); m.tube([[0.04, -0.08, 0.28], [0.14, -0.1, 0.34], [0.2, -0.05, 0.36]], 0.008, { color: 0xe0b84a, seg: 4, steps: 5 }); });
    m.torus(0.155, 0.04, { at: [0, 0.16, 0.06], rot: [HALF + 0.2, 0, 0], color: 0xf6f6f0, mat: "fabric", seg: 18, tubeSeg: 7 });
  }, (o, t) => { const look = Math.sin(t * 0.35); o.rotation.y = Math.sign(look) * Math.min(1, Math.abs(look) * 3) * 0.55; o.rotation.x = Math.sin(t * 5) * 0.012 + Math.sin(t * 0.8) * 0.03; });
  p.group({ at: [0.72, 0, 0.62], rot: [0, -0.2, 0] }, () => { p.cyl(0.16, 0.13, 0.16, { at: [0, 0.08, 0], color: 0xc8ccd4, mat: "metal", seg: 16 }); p.cyl(0.14, 0.14, 0.01, { at: [0, 0.14, 0], color: 0xe8f6ff, mat: "gloss", seg: 16 }); p.picture(0.24, 0.1, { key: "llama-bowl", at: [0, 0.08, 0.15], res: 128, lit: true, transparent: true, draw: (ctx, w, h) => label(ctx, "SPARKLING", w / 2, h / 2, h * 0.62, { font: FONT_UI, weight: "800", color: "#7a1c2a" }) }); });
}, { solid: [1.5, 1.6] });

/** A broadsheet with two holes cut in it, held up by whoever stands on the origin. */
defineProp("nothingToSeeHere", (p) => {
  p.grounding = 0; p.group({ at: [0, 0.8, 0.33], rot: [-0.12, 0, 0] }, () => { p.picture(0.66, 0.46, { key: "nevik", res: 384, lit: true, double: true, boost: 1.1, draw: (ctx, w, h) => { ctx.fillStyle = "#efe6d0"; ctx.fillRect(0, 0, w, h); label(ctx, "NOT KEVIN DAILY", w / 2, h * 0.13, h * 0.16, { color: "#1c1420", max: w * 0.92 }); label(ctx, "LOCAL MAN DEFINITELY SOMEONE ELSE", w / 2, h * 0.3, h * 0.07, { font: FONT_UI, weight: "800", color: "#1c1420", max: w * 0.9 }); ctx.fillStyle = "rgba(40,34,44,0.6)"; for (let c = 0; c < 4; c += 1) for (let r = 0; r < 11; r += 1) ctx.fillRect(w * (0.05 + c * 0.235), h * (0.4 + r * 0.05), w * 0.2 * (0.7 + hash2(c, r) * 0.3), h * 0.018); ctx.fillStyle = "#0c0a10"; for (const x of [0.4, 0.6]) { ctx.beginPath(); ctx.ellipse(w * x, h * 0.42, w * 0.05, h * 0.06, 0, 0, 7); ctx.fill(); } } }); });
});

/** Old set on a cart, showing the stage next door with a two second delay and a lot of opinion. */
defineProp("backstageTV", (p) => {
  for (const y of [0.14, 0.5]) p.box(0.98, 0.04, 0.6, { at: [0, y, 0], color: 0x3a3642, mat: "brushed", bevel: 0.01 }); p.mirror((s) => p.mirror((t) => { p.post(0.018, 1, { at: [s * 0.45, 0.05, t * 0.26], color: PAL.chrome, mat: "metal", seg: 7 }); p.sphere(0.045, { at: [s * 0.45, 0.045, t * 0.26], color: 0x14121a, seg: 7 }); }));
  p.box(0.98, 0.04, 0.6, { at: [0, 1.02, 0], color: 0x3a3642, mat: "brushed", bevel: 0.01 }); p.block(0.96, 0.74, 0.56, { at: [0, 1.04, -0.02], color: 0x6a3a20, mat: "gloss", bevel: 0.05 }); p.box(0.7, 0.56, 0.03, { at: [-0.09, 1.42, 0.27], color: 0x14121a, mat: "gloss", bevel: 0.03 }); for (let i = 0; i < 3; i += 1) p.cyl(0.035, 0.035, 0.04, { at: [0.37, 1.58 - i * 0.12, 0.28], rot: FLAT, color: PAL.gold, mat: "metal", seg: 12 }); p.mirror((s) => p.cyl(0.008, 0.008, 0.6, { at: [s * 0.16, 2.03, -0.1], rot: [0, 0, s * -0.5], color: PAL.chrome, mat: "metal", seg: 5 }));
  p.picture(0.62, 0.48, { key: "tv-show", at: [-0.09, 1.42, 0.292], res: 256, boost: 1.5, draw: (ctx, w, h) => { muralArt("band")(ctx, w, h); ctx.fillStyle = "rgba(20,30,60,0.35)"; ctx.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 4) { ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fillRect(0, y, w, 2); } label(ctx, "LIVE-ISH", w * 0.2, h * 0.12, h * 0.11, { font: FONT_UI, weight: "800", color: "#ff4a4a" }); } });
  p.move({ at: [-0.09, 1.42, 0.3] }, (m) => m.box(0.62, 0.05, 0.004, { color: 0xbfd8ff, mat: "glow", boost: 0.7, bevel: 0 }), (o, t) => { o.position.y = 1.64 - ((t * 0.4) % 1) * 0.44; o.visible = Math.sin(t * 3.1) > -0.4; }, 0);
  p.halo({ at: [-0.1, 1.42, 0.6], color: 0x8ab4ff, size: 2.2, alpha: 0.32, flicker: 0.25 }); for (let i = 0; i < 5; i += 1) p.box(0.2, 0.035, 0.13, { at: [-0.2 + (i % 2) * 0.05, 0.54 + i * 0.037, 0.05], rot: [0, i * 0.2, 0], color: [0x14121a, 0x7a1c2a, 0x1f4a6a][i % 3], bevel: 0.005 });
}, { solid: [1, 0.7] });

/** Every pizza since Tuesday. It leans; nobody breathes near it. */
defineProp("pizzaTower", (p, { n = 15 }) => {
  p.move({}, (m) => { let x = 0; let z = 0; for (let i = 0; i < n; i += 1) { x += (hash2(i, 3) - 0.42) * 0.05; z += (hash2(i, 5) - 0.5) * 0.05; const y = 0.05 + i * 0.075; m.group({ at: [x, y, z], rot: [0, (hash2(i, 7) - 0.5) * 0.7, 0] }, () => { m.box(0.62, 0.066, 0.62, { color: [0xd8b078, 0xe8d0a8, 0xc89a5c][i % 3], bevel: 0.006 }); m.box(0.4, 0.03, 0.004, { at: [0, 0, 0.311], color: 0xc8302a, bevel: 0 }); }); if (i === n - 1) { m.box(0.62, 0.02, 0.62, { at: [x, y + 0.32, z - 0.3], rot: [-1.25, 0, 0], color: 0xe8d0a8, bevel: 0.004 }); m.cyl(0.25, 0.25, 0.02, { at: [x, y + 0.045, z], color: 0xf0b83a, seg: 22 }); m.torus(0.25, 0.025, { at: [x, y + 0.045, z], rot: FLAT, color: 0xc8843a, seg: 22, tubeSeg: 6 }); for (let k = 0; k < 6; k += 1) m.cyl(0.035, 0.035, 0.01, { at: [x + Math.cos(k * 2.2) * 0.14, y + 0.058, z + Math.sin(k * 2.2) * 0.14], color: 0xb0301c, seg: 9 }); } } }, (o, t) => { o.rotation.z = Math.sin(t * 0.9) * 0.022; o.rotation.x = Math.sin(t * 0.63) * 0.014; });
}, { solid: [0.8, 0.8] });

/** Gold discs and a shelf of trophies nobody applied for. */
defineProp("trophyShelf", (p, { w = 3.4 }) => {
  p.grounding = 0; p.box(w, 0.07, 0.4, { at: [0, 1.5, 0.2], color: 0x4a2414, mat: "gloss", bevel: 0.015 }); for (const x of [-w * 0.36, w * 0.36]) p.extrude([[0, 0], [0, -0.3], [0.06, -0.3], [0.32, 0]], 0.05, { at: [x, 1.47, 0.02], rot: [0, -HALF, 0], color: 0x3a1a10, bevel: 0.008 });
  for (let i = 0; i < 6; i += 1) { const x = -w / 2 + 0.3 + i * ((w - 0.6) / 5); const s = 0.75 + hash2(i, 3) * 0.6; const g = { color: i === 3 ? PAL.steel : PAL.gold, mat: "metal" }; p.group({ at: [x, 1.535, 0.2], scale: s }, () => { p.block(0.2, 0.12, 0.16, { color: 0x14121a, mat: "lacquer", bevel: 0.012 }); if (i % 3 === 1) { p.post(0.02, 0.2, { at: [0, 0.12, 0], ...g, seg: 8 }); p.sphere(0.06, { at: [0, 0.36, 0], ...g, seg: 10 }); p.mirror((k) => p.capsule(0.018, 0.14, { at: [k * 0.07, 0.36, 0], rot: [0, 0, k * -0.7], ...g, seg: 6 })); } else { p.lathe([[0.001, 0.12], [0.05, 0.12], [0.02, 0.18], [0.03, 0.22], [0.1, 0.3], [0.12, 0.42], [0.1, 0.42], [0.001, 0.3]], { ...g, seg: 16 }); p.mirror((k) => p.torus(0.05, 0.012, { at: [k * 0.13, 0.35, 0], ...g, seg: 14, tubeSeg: 5 })); } }); }
  [["LOUDEST", 0], ["2ND LOUDEST", 1], ["MOST IMPROVED PARKING", 2], ["LONGEST SOLO (DISPUTED)", 3]].forEach(([t], i) => p.group({ at: [-w / 2 + 0.44 + i * ((w - 0.88) / 3), 2.55, 0.04], rot: [0, 0, (hash2(i, 8) - 0.5) * 0.08] }, () => { p.box(0.76, 0.92, 0.05, { color: 0x14121a, mat: "gloss", bevel: 0.015 }); p.cyl(0.29, 0.29, 0.02, { at: [0, 0.1, 0.035], rot: FLAT, color: i === 1 ? 0xb8c0cc : PAL.gold, mat: "metal", seg: 32 }); for (const r of [0.24, 0.18]) p.torus(r, 0.005, { at: [0, 0.1, 0.047], color: PAL.goldDeep, mat: "metal", seg: 28, tubeSeg: 4 }); p.cyl(0.085, 0.085, 0.024, { at: [0, 0.1, 0.037], rot: FLAT, color: 0xb02430, seg: 18 }); p.picture(0.62, 0.13, { key: `disc-${i}`, at: [0, -0.33, 0.032], res: 192, lit: true, boost: 1.2, draw: (ctx, cw, ch) => { ctx.fillStyle = "#c89a3a"; ctx.fillRect(0, 0, cw, ch); label(ctx, t, cw / 2, ch * 0.54, ch * 0.56, { font: FONT_UI, weight: "800", color: "#1c1420", max: cw * 0.92 }); } }); }));
  p.halo({ at: [0, 2.6, 0.6], color: 0xffd08a, size: 3, alpha: 0.24 });
});

/** Roller shutter to the loading dock, stuck half way since the second tour. Night comes in underneath. */
defineProp("loadDoor", (p, { w = 3.6 }) => {
  p.grounding = 0; p.box(w, 1.5, 0.06, { at: [0, 0.75, 0.04], color: 0x16224a, grad: 0x4a5aa8, mat: "glow", boost: 0.75, bevel: 0 }); p.block(1.2, 0.86, 0.04, { at: [-0.5, 0, 0.1], color: 0x14121c, bevel: 0.05 }); p.mirror((s) => { p.sphere(0.08, { at: [-0.5 + s * 0.42, 0.34, 0.14], color: 0xfff4d0, mat: "glow", boost: 2.2, seg: 10 }); p.halo({ at: [-0.5 + s * 0.42, 0.34, 0.3], color: 0xffe0a0, size: 1.4, alpha: 0.6 }); }); p.box(0.9, 0.24, 0.02, { at: [-0.5, 0.66, 0.13], color: 0x5a6aa0, mat: "gloss", bevel: 0.02 });
  for (let i = 0; i < 9; i += 1) p.box(w, 0.17, 0.08, { at: [0, 1.56 + i * 0.18, 0.12], color: i % 2 ? 0x8a8e98 : 0x7a7e88, mat: "brushed", bevel: 0.03 }); p.box(w, 0.07, 0.12, { at: [0, 1.48, 0.13], color: 0xf0c02a, mat: "satin", bevel: 0.01 }); p.mirror((s) => { p.block(0.2, 3.3, 0.24, { at: [s * (w / 2 + 0.08), 0, 0.12], color: 0x3a3642, mat: "brushed", bevel: 0.02 }); for (let i = 0; i < 5; i += 1) p.box(0.21, 0.13, 0.25, { at: [s * (w / 2 + 0.08), 0.12 + i * 0.26, 0.122], color: i % 2 ? 0x14121a : 0xf0c02a, mat: "satin", bevel: 0 }); }); p.box(w + 0.5, 0.4, 0.4, { at: [0, 3.34, 0.18], color: 0x3a3642, mat: "brushed", bevel: 0.03 });
  p.picture(w * 0.72, 0.5, { key: "load-in", at: [0, 2.3, 0.165], res: 384, lit: true, transparent: true, boost: 1.1, draw: (ctx, cw, ch) => label(ctx, "LOAD IN / LOAD OUT / LOUD", cw / 2, ch / 2, ch * 0.62, { font: FONT_UI, weight: "800", color: "#1c1a24", max: cw }) }); p.light({ at: [0, 1.2, 1.2], color: 0x8aa4ff, intensity: 7, distance: 6, halo: 0 });
}, { solid: [3.6, 0.5] });

/** Paint on the dock floor: hazard edge, arrows, one parking bay. 21.6 × 4.8. */
defineProp("dockPaint", (p, { w = 21.6, d = 4.8 }) => {
  p.grounding = 0; p.shadow = false; p.picture(w, d, { key: "dock-paint", at: [0, 0.02, 0], rot: FLOOR, res: 1536, lit: true, transparent: true, draw: (ctx, cw, ch) => {
    const u = cw / w; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, cw, u * 0.26); ctx.clip(); for (let i = -1; i < w * 2.2; i += 1) { ctx.fillStyle = i % 2 ? "#e8b422" : "#1a181e"; ctx.beginPath(); ctx.moveTo(i * u * 0.5, u * 0.26); ctx.lineTo(i * u * 0.5 + u * 0.5, u * 0.26); ctx.lineTo(i * u * 0.5 + u * 0.76, 0); ctx.lineTo(i * u * 0.5 + u * 0.26, 0); ctx.fill(); } ctx.restore();
    ctx.strokeStyle = "rgba(240,236,224,0.8)"; ctx.lineWidth = u * 0.09; ctx.strokeRect(u * 1.6, u * 0.7, u * 3.9, u * 3); label(ctx, "RESERVED", u * 3.55, u * 1.7, u * 0.55, { font: FONT_UI, weight: "800", color: "rgba(240,236,224,0.85)" }); label(ctx, "LLAMA", u * 3.55, u * 2.5, u * 0.9, { font: FONT_UI, weight: "800", color: "rgba(240,236,224,0.85)", max: u * 3.3 });
    ctx.fillStyle = "rgba(232,180,34,0.85)"; for (const x of [16.4, 18.4]) { ctx.beginPath(); for (const [a, b] of [[0, 0], [-0.8, 0.6], [-0.8, 0.22], [-1.5, 0.22], [-1.5, -0.22], [-0.8, -0.22], [-0.8, -0.6]]) ctx.lineTo((x - a - 1) * u, (2.3 + b) * u); ctx.fill(); }
    for (let i = 0; i < 26; i += 1) { ctx.fillStyle = `rgba(16,12,18,${0.08 + hash2(i, 4) * 0.16})`; ctx.beginPath(); ctx.ellipse(hash2(i, 1) * cw, hash2(i, 2) * ch, u * (0.1 + hash2(i, 3) * 0.5), u * (0.06 + hash2(i, 5) * 0.2), hash2(i, 6) * 3, 0, 7); ctx.fill(); }
  } });
});

/** Cable drum on its side, promoted to card table. */
defineProp("cableDrumTable", (p) => {
  for (const y of [0.05, 0.62]) { p.cyl(0.72, 0.72, 0.08, { at: [0, y, 0], color: 0xa8743c, mat: "satin", seg: 28 }); p.torus(0.71, 0.02, { at: [0, y + 0.04, 0], rot: FLAT, color: 0x6a4420, seg: 28, tubeSeg: 5 }); } p.cyl(0.34, 0.34, 0.5, { at: [0, 0.34, 0], color: 0x8a5c2c, seg: 20 }); for (let i = 0; i < 7; i += 1) p.torus(0.4 + (i % 2) * 0.05, 0.045, { at: [0, 0.14 + i * 0.065, 0], rot: FLAT, color: 0xe8682a, mat: "satin", seg: 24, tubeSeg: 6 });
  for (let i = 0; i < 9; i += 1) { const a = i * 0.7; p.box(0.11, 0.004, 0.15, { at: [Math.cos(a) * 0.42, 0.665, Math.sin(a) * 0.42], rot: [0, a * 1.3, 0], color: i % 3 ? 0xfffaf0 : 0xa82430, bevel: 0 }); } for (const [x, z, c] of [[-0.12, 0.1, 0xf4ead4], [0.2, -0.08, 0x2a7ab0], [0.02, -0.3, 0xe04a3a]]) { p.cyl(0.05, 0.045, 0.12, { at: [x, 0.72, z], color: c, mat: "gloss", seg: 12 }); p.torus(0.035, 0.01, { at: [x + 0.06, 0.72, z], color: c, mat: "gloss", seg: 10, tubeSeg: 5 }); }
  p.cyl(0.05, 0.05, 0.16, { at: [0.1, 0.74, 0.2], color: 0xffe0a0, mat: "glow", boost: 1.2, seg: 10 }); p.halo({ at: [0.1, 0.9, 0.2], color: 0xffc27a, size: 2.2, alpha: 0.32 });
}, { solid: [1.4, 1.4] });

/** Pallet of merch cartons under half a roll of cling film. */
defineProp("merchPallet", (p) => {
  for (let i = 0; i < 6; i += 1) p.box(0.16, 0.03, 1, { at: [-0.5 + i * 0.2, 0.13, 0], color: 0xb08044, bevel: 0.004 }); for (const z of [-0.42, 0, 0.42]) p.box(1.16, 0.09, 0.1, { at: [0, 0.07, z], color: 0x9a6c38, bevel: 0.004 });
  const names = ["I'M WITH KEVIN (M)", "KAZOOS, GOLD", "I'M WITH KEVIN (XL)", "HOT SAUCE: LEGAL"]; for (let y = 0; y < 2; y += 1) for (let k = 0; k < 4; k += 1) { if (y && k === 1) continue; const at = [(k % 2 - 0.5) * 0.54, 0.34 + y * 0.38, (Math.floor(k / 2) - 0.5) * 0.46]; p.box(0.52, 0.36, 0.44, { at, rot: [0, (hash2(k, y) - 0.5) * 0.1, 0], color: [0xc89a5c, 0xb8884c][(k + y) % 2], bevel: 0.01 }); p.box(0.53, 0.008, 0.07, { at: [at[0], at[1] + 0.18, at[2]], color: 0xe8d8b0, bevel: 0 }); if (k > 1 || (y && !k)) p.picture(0.4, 0.13, { key: `carton-${(k + y) % 4}`, at: [at[0], at[1], at[2] + 0.232], res: 128, lit: true, transparent: true, draw: (ctx, w, h) => label(ctx, names[(k + y) % 4], w / 2, h / 2, h * 0.6, { font: FONT_UI, weight: "800", color: "#5a1c1c", max: w }) }); }
}, { solid: [1.2, 1] });

/** Traffic cone, borrowed. */
defineProp("backstageCone", (p) => { p.block(0.36, 0.04, 0.36, { color: 0xe8682a, bevel: 0.01 }); p.cyl(0.03, 0.14, 0.5, { at: [0, 0.29, 0], color: 0xf0702a, mat: "satin", seg: 14 }); p.cyl(0.066, 0.092, 0.11, { at: [0, 0.32, 0], color: 0xf6f2ea, mat: "gloss", seg: 14 }); });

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

