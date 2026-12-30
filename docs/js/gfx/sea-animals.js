/**
 * Animals of the sea, built from their outlines: sand tiger and hammerhead, whale shark, rays and mantas, turtles, reef fish, jellyfish.
 * Each is one body with a painted skin that bends as it swims; the skin takes the light of the room and goes blue with the water between it and the glass.
 *
 *   animal(kind, size, { c, n, seed }) -> { geometry, skin }          its nose to +z
 *   skinOf(skin, bend, length, sea) -> material          sea: { c: colour of the depth, murk: how fast it takes over per metre, front: z of the glass }
 *   jellyfish(size, seed), jellyMaterial(colour, colour of the arms)
 */
import { BufferAttribute, BufferGeometry, Color, DoubleSide, MeshStandardMaterial, ShaderMaterial, AdditiveBlending, NormalBlending } from "../../vendor/three.bundle.js";
import { SHARED, canvasTexture } from "./kit.js";
import { fbm, hash2, seeded } from "./hash.js";
import { worldMaterial } from "./traced/light.js";

const TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
/** A smooth way through [place, value, value…] rows. */
function along(rows, t) {
  let i = 1; while (i < rows.length - 1 && rows[i][0] < t) i += 1;
  const a = rows[i - 1]; const b = rows[i]; const before = rows[i - 2] ?? a; const after = rows[i + 1] ?? b; const u = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])));
  return a.slice(1).map((_, k) => {
    const [y0, y1] = [a[k + 1], b[k + 1]]; const h = b[0] - a[0]; const m0 = i > 1 ? (y1 - before[k + 1]) / (b[0] - before[0]) : (y1 - y0) / h; const m1 = i < rows.length - 1 ? (after[k + 1] - y0) / (after[0] - a[0]) : (y1 - y0) / h;
    const u2 = u * u; const u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * y0 + (u3 - 2 * u2 + u) * h * m0 + (-2 * u3 + 3 * u2) * y1 + (u3 - u2) * h * m1;
  });
}

/** Points, picture places and triangles of one animal, gathered. */
class Flesh {
  constructor() { this.pos = []; this.uv = []; this.nor = []; this.index = []; }

  /** A sheet of nu by nv cells; `at(u, v)` gives the point, `paint(u, v)` its place in the picture. `round`: the two ends in u meet. */
  sheet(nu, nv, at, paint, { round = false, flip = false } = {}) {
    const start = this.pos.length / 3; const P = [];
    for (let j = 0; j <= nv; j += 1) for (let i = 0; i <= nu; i += 1) { const p = at(i / nu, j / nv); P.push(p); this.pos.push(...p); this.uv.push(...paint(i / nu, j / nv, p)); }
    const N = P.map(() => [0, 0, 0]); const w = nu + 1; const tri = (a, b, c) => {
      const [p, q, r] = [P[a], P[b], P[c]]; const x = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]; const y = [r[0] - p[0], r[1] - p[1], r[2] - p[2]]; const n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
      if (Math.hypot(...n) < 1e-12) return; for (const k of [a, b, c]) for (let d = 0; d < 3; d += 1) N[k][d] += n[d]; this.index.push(start + a, start + b, start + c);
    };
    for (let j = 0; j < nv; j += 1) for (let i = 0; i < nu; i += 1) { const a = j * w + i; if (flip) { tri(a, a + w, a + 1); tri(a + 1, a + w, a + w + 1); } else { tri(a, a + 1, a + w); tri(a + 1, a + w + 1, a + w); } }
    if (round) for (let j = 0; j <= nv; j += 1) { const a = N[j * w]; const b = N[j * w + nu]; for (let d = 0; d < 3; d += 1) a[d] = b[d] += a[d]; }
    for (const n of N) { const l = Math.hypot(...n) || 1; this.nor.push(n[0] / l, n[1] / l, n[2] / l); }
    return this;
  }

  /** A body: rows of [place from the nose 0 to the tail 1, half width, height above, depth below, middle]. */
  body(L, rows, nu = 26, nv = 46, full = 1) {
    return this.sheet(nu, nv, (u, v) => {
      const [w, t, b, y] = along(rows, v); const a = u * TAU - Math.PI / 2; const c = Math.cos(a); const s = Math.sin(a); const r = Math.sign(c) * Math.abs(c) ** full;
      return [r * w * L, (y + (s > 0 ? s * t : s * b)) * L, (0.5 - v) * L];
    }, (u, v) => [v, 1 - Math.abs(u * 2 - 1)], { round: true });
  }

  /** A fin: from its root (front, back) to its tip (front, back), leading edge swept back, thickest a third of the way in. */
  fin([rf, rb], [tf, tb], { thick = 0.012, bow = 0.12, at = [0.3, 0.9], tip = 0.75, nu = 9, nv = 8 } = {}) {
    const side = [rb[1] - rf[1], rb[2] - rf[2]]; const span = [tf[0] - rf[0], tf[1] - rf[1], tf[2] - rf[2]]; const chord = [rb[0] - rf[0], rb[1] - rf[1], rb[2] - rf[2]]; void side;
    let n = [span[1] * chord[2] - span[2] * chord[1], span[2] * chord[0] - span[0] * chord[2], span[0] * chord[1] - span[1] * chord[0]]; const l = Math.hypot(...n) || 1; n = n.map((q) => q / l);
    for (const s of [1, -1]) this.sheet(nu, nv, (u, v) => {
      const k = v; const e = 1 - tip * Math.max(0, v - 0.82) / 0.18; const uu = 0.5 + (u - 0.5) * e; const h = thick * (1 - 0.75 * v) * Math.sin(Math.PI * uu ** 0.62) * s; const back = Math.sin(Math.PI * k) * bow;
      return [0, 1, 2].map((d) => mix(mix(rf[d], rb[d], uu), mix(tf[d], tb[d], uu), k) + chord[d] * back * (0.6 - uu * 1.6) + n[d] * h);
    }, (u, v) => [mix(at[0], at[0] + 0.12, u), mix(at[1], at[1] - 0.08, v)], { flip: s < 0 });
    return this;
  }

  ball(at, r, uv) { return this.sheet(12, 8, (u, v) => { const a = u * TAU; const b = v * Math.PI; return [at[0] + r[0] * Math.sin(b) * Math.cos(a), at[1] + r[1] * Math.cos(b), at[2] + r[2] * Math.sin(b) * Math.sin(a)]; }, () => uv, { round: true }); }

  /** Put another animal into this one, turned about y and moved. */
  take(o, [x, y, z], turn = 0, s = 1) {
    const start = this.pos.length / 3; const c = Math.cos(turn); const d = Math.sin(turn);
    for (let i = 0; i < o.pos.length; i += 3) { const [a, b, e] = [o.pos[i] * s, o.pos[i + 1] * s, o.pos[i + 2] * s]; this.pos.push(a * c + e * d + x, b + y, -a * d + e * c + z); const [f, g, h] = [o.nor[i], o.nor[i + 1], o.nor[i + 2]]; this.nor.push(f * c + h * d, g, -f * d + h * c); }
    for (const q of o.uv) this.uv.push(q); for (const q of o.index) this.index.push(q + start); return this;
  }

  geometry() {
    const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(this.pos), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(this.nor), 3)); g.setAttribute("uv", new BufferAttribute(new Float32Array(this.uv), 2)); g.setIndex(this.index); return g;
  }
}

// ─── Skins. Along the picture: nose to tail; up: belly to back, both flanks alike ───

const rgb = (hex) => [hex >> 16 & 255, hex >> 8 & 255, hex & 255];
/** Countershading: pale below, dark above, with a broken edge and a grain. */
function shade(ctx, w, h, back, flank, belly, { edge = 0.42, soft = 0.16, grain = 0.10, seed = 1 } = {}) {
  const image = ctx.createImageData(w, h); const [A, B, C] = [rgb(back), rgb(flank), rgb(belly)];
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const up = 1 - y / h; const n = fbm(x / w * 14, up * 7, { octaves: 4, seed }) - 0.5; const e = ease(Math.min(1, Math.max(0, (up + n * 0.16 - edge + soft) / (soft * 2)))); const d = ease(Math.min(1, Math.max(0, (up - 0.55) / 0.45))); const k = 1 + (n * 2 + (hash2(x, y, seed) - 0.5) * 0.7) * grain; const i = (y * w + x) * 4;
    for (let c = 0; c < 3; c += 1) image.data[i + c] = mix(C[c], mix(B[c], A[c], d), e) * k; image.data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
}
const dot = (ctx, x, y, rx, ry, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); };
function eye(ctx, w, h, u, v, r, iris = "#c8c49a") { const [x, y] = [u * w, (1 - v) * h]; dot(ctx, x, y, r * 1.35, r * 1.5, "rgba(20,22,24,0.55)"); dot(ctx, x, y, r, r * 1.15, iris); dot(ctx, x, y, r * 0.55, r * 0.7, "#050606"); dot(ctx, x - r * 0.3, y - r * 0.4, r * 0.2, r * 0.22, "#ffffff"); }
function gills(ctx, w, h, from, step, n, v0, v1) { ctx.lineCap = "round"; for (let i = 0; i < n; i += 1) { const x = (from + i * step) * w; for (const [lw, c, o] of [[5, "rgba(20,24,28,0.75)", 0], [2, "rgba(235,235,225,0.30)", 3]]) { ctx.strokeStyle = c; ctx.lineWidth = lw * w / 1024; ctx.beginPath(); ctx.moveTo(x + o, (1 - v1) * h); ctx.quadraticCurveTo(x + w * 0.006 + o, (1 - (v0 + v1) / 2) * h, x + o, (1 - v0) * h); ctx.stroke(); } } }

const SKINS = {
  tiger: (ctx, w, h) => {
    shade(ctx, w, h, 0x6e6a58, 0x8f8a74, 0xdedac8, { edge: 0.40, seed: 11 });
    for (let i = 0; i < 90; i += 1) { const u = 0.22 + hash2(i, 1, 5) * 0.72; const v = 0.44 + hash2(i, 2, 5) * 0.5; const r = 3 + hash2(i, 3, 5) * 9; dot(ctx, u * w, (1 - v) * h, r * 1.5, r, `rgba(92,58,38,${0.16 + hash2(i, 4, 5) * 0.24})`); }
    gills(ctx, w, h, 0.222, 0.013, 5, 0.36, 0.60); eye(ctx, w, h, 0.082, 0.56, 7, "#b8b288");
    ctx.strokeStyle = "rgba(40,26,26,0.85)"; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0.062 * w, h * 0.995); ctx.quadraticCurveTo(0.075 * w, h * 0.80, 0.122 * w, h * 0.66); ctx.stroke(); ctx.fillStyle = "#f4f0e2"; for (let i = 0; i < 9; i += 1) { const t = i / 9; const x = mix(0.066, 0.116, t) * w; const y = h * (0.96 - 0.29 * t ** 0.8); ctx.beginPath(); ctx.moveTo(x - 3, y); ctx.lineTo(x + 4, y - 1); ctx.lineTo(x + 2, y + 10); ctx.fill(); }
  },
  hammer: (ctx, w, h) => { shade(ctx, w, h, 0x59616a, 0x7d868c, 0xe2e4de, { edge: 0.46, seed: 13 }); gills(ctx, w, h, 0.205, 0.012, 5, 0.40, 0.58); },
  whale: (ctx, w, h) => {
    shade(ctx, w, h, 0x24323e, 0x3c4f5c, 0xd8dcd8, { edge: 0.30, soft: 0.10, seed: 17 });
    for (let i = 0; i < 46; i += 1) { const x = (0.03 + i * 0.0205) * w; ctx.fillStyle = "rgba(205,222,226,0.20)"; if (i % 2) ctx.fillRect(x, 0, w * 0.004, h * 0.62); for (let k = 0; k < 11; k += 1) { const v = 0.40 + k * 0.056 + (i % 2) * 0.028; const r = (i < 10 ? 2.6 : 5.4) * (0.75 + hash2(i, k, 3) * 0.5); dot(ctx, x + (hash2(i, k, 4) - 0.5) * 9, (1 - v) * h, r * 1.05, r, `rgba(226,236,234,${0.50 + hash2(i, k, 6) * 0.35})`); } }
    gills(ctx, w, h, 0.215, 0.014, 5, 0.32, 0.60); eye(ctx, w, h, 0.045, 0.42, 6, "#30363a"); ctx.strokeStyle = "rgba(16,20,24,0.8)"; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(0.012 * w, h); ctx.lineTo(0.012 * w, h * 0.60); ctx.stroke();
  },
  /** Rays are painted from above: across the wings, and front to back. */
  eagle: (ctx, w, h) => { shade(ctx, w, h, 0x2c3440, 0x343e4a, 0x3a4450, { edge: 0, seed: 21, grain: 0.14 }); for (let i = 0; i < 240; i += 1) { const x = hash2(i, 1, 9); const y = hash2(i, 2, 9); const r = 2.5 + hash2(i, 3, 9) * 5.5; dot(ctx, x * w, y * h, r, r, "rgba(226,232,226,0.78)"); if (r > 6) dot(ctx, x * w, y * h, r * 0.45, r * 0.45, "rgba(44,52,62,0.9)"); } },
  sting: (ctx, w, h) => { shade(ctx, w, h, 0x7d6c50, 0x8d7c5e, 0x9a8a6a, { edge: 0, seed: 23, grain: 0.2 }); for (let i = 0; i < 130; i += 1) { const r = 4 + hash2(i, 3, 19) * 12; dot(ctx, hash2(i, 1, 19) * w, hash2(i, 2, 19) * h, r, r * 0.8, `rgba(${hash2(i, 5, 19) > 0.4 ? "68,54,38" : "188,170,132"},${0.12 + hash2(i, 4, 19) * 0.2})`); } },
  manta: (ctx, w, h) => { shade(ctx, w, h, 0x181d26, 0x1d242e, 0x202833, { edge: 0, seed: 27, grain: 0.16 }); for (const s of [-1, 1]) { ctx.fillStyle = "rgba(206,214,216,0.55)"; ctx.beginPath(); ctx.moveTo((0.5 + s * 0.05) * w, h * 0.30); ctx.quadraticCurveTo((0.5 + s * 0.16) * w, h * 0.24, (0.5 + s * 0.24) * w, h * 0.36); ctx.quadraticCurveTo((0.5 + s * 0.13) * w, h * 0.38, (0.5 + s * 0.05) * w, h * 0.30); ctx.fill(); } },
  under: (ctx, w, h) => { shade(ctx, w, h, 0xe4e2d8, 0xe8e6dc, 0xeeece4, { edge: 0, seed: 29, grain: 0.05 }); for (const s of [-1, 1]) for (let i = 0; i < 5; i += 1) { ctx.strokeStyle = "rgba(90,84,84,0.6)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo((0.5 + s * (0.045 + i * 0.002)) * w, h * (0.30 + i * 0.035)); ctx.lineTo((0.5 + s * (0.078 + i * 0.002)) * w, h * (0.305 + i * 0.035)); ctx.stroke(); } ctx.strokeStyle = "rgba(80,66,66,0.8)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0.465 * w, h * 0.235); ctx.quadraticCurveTo(0.5 * w, h * 0.255, 0.535 * w, h * 0.235); ctx.stroke(); },
  /** Left half: the shell from above; right half: scaled skin over the plates of the belly. */
  turtle: (ctx, w, h) => {
    const W = w / 2; const image = ctx.createImageData(w, h); const cells = []; for (let k = 0; k < 5; k += 1) cells.push([0.5, 0.13 + k * 0.185, 0]); for (let k = 0; k < 4; k += 1) for (const s of [-1, 1]) cells.push([0.5 + s * 0.24, 0.20 + k * 0.19, 1]); for (let k = 0; k < 24; k += 1) { const a = k / 24 * TAU; cells.push([0.5 + 0.455 * Math.cos(a), 0.5 + 0.455 * Math.sin(a), 2]); }
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4; let c;
      if (x < W) {
        const [u, v] = [x / W, y / h]; let [a, b, near] = [9, 9, 0]; cells.forEach(([p, q, kind], k) => { const d = Math.hypot((u - p) * (kind === 1 ? 0.85 : 1), v - q) + (kind === 2 ? 0.02 : 0); if (d < a) { b = a; a = d; near = k; } else if (d < b) b = d; }); const line = ease(Math.min(1, (b - a) / 0.022)); const [p, q] = cells[near]; const rays = 0.5 + 0.5 * Math.sin(Math.atan2(v - q, u - p) * 9 + near * 2 + fbm(u * 20, v * 20, { octaves: 2, seed: 3 }) * 6); const n = fbm(u * 26, v * 26, { octaves: 3, seed: 8 });
        const k = 0.45 + 0.7 * rays * Math.min(1, a / 0.08) + (n - 0.5) * 0.7; c = [mix(46, mix(66, 150, k), line), mix(36, mix(48, 104, k), line), mix(24, mix(28, 52, k), line)];
      } else { const s = 13; const gx = x / s; const gy = y / s; let [a, b] = [9, 9]; for (let oy = -1; oy <= 1; oy += 1) for (let ox = -1; ox <= 1; ox += 1) { const px = Math.floor(gx) + ox; const py = Math.floor(gy) + oy; const d = Math.hypot(px + 0.2 + hash2(px, py, 1) * 0.6 - gx, py + 0.2 + hash2(px, py, 2) * 0.6 - gy); if (d < a) { b = a; a = d; } else if (d < b) b = d; } const e = Math.min(1, (b - a) * 4); c = y < h * 0.66 ? [mix(206, 84, e), mix(192, 72, e), mix(146, 44, e)] : [222, 208, 160]; }
      image.data[i] = c[0]; image.data[i + 1] = c[1]; image.data[i + 2] = c[2]; image.data[i + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
  },
  /** Eight kinds of reef fish, one above the other: each a strip from nose to tail. */
  fish: (ctx, w, h) => {
    const H = h / 8; const strip = (k, back, flank, belly, more) => { const c = document.createElement("canvas"); c.width = w; c.height = H; const q = c.getContext("2d"); shade(q, w, H, back, flank, belly, { edge: 0.25, soft: 0.2, seed: 31 + k, grain: 0.08 }); more?.(q); eye(q, w, H, 0.085, 0.60, H * 0.085, "#d8d4b8"); q.strokeStyle = "rgba(0,0,0,0.25)"; q.lineWidth = 2; q.beginPath(); q.arc(0.13 * w, H * 0.45, H * 0.30, -0.9, 0.9); q.stroke(); for (let i = 0; i < 260; i += 1) { q.strokeStyle = `rgba(255,255,255,${0.03 + hash2(i, 2, k) * 0.06})`; q.lineWidth = 1; q.beginPath(); q.arc((0.2 + hash2(i, 0, k) * 0.7) * w, hash2(i, 1, k) * H, 3.5, -1, 1); q.stroke(); } ctx.drawImage(c, 0, k * H); };
    const bar = (q, u, l, c) => { q.fillStyle = c; q.beginPath(); q.moveTo((u - l / 2) * w, 0); q.quadraticCurveTo((u - l / 2 + 0.03) * w, H / 2, (u - l / 2) * w, H); q.lineTo((u + l / 2) * w, H); q.quadraticCurveTo((u + l / 2 + 0.03) * w, H / 2, (u + l / 2) * w, 0); q.fill(); };
    strip(0, 0xd8741c, 0xec8a24, 0xf0a048, (q) => { for (const [u, l] of [[0.19, 0.075], [0.47, 0.10], [0.76, 0.06]]) { bar(q, u, l + 0.024, "#141414"); bar(q, u, l, "#f6f2e8"); } });
    strip(1, 0xe0b018, 0xf4cf2c, 0xf8e070); strip(2, 0x123a9a, 0x1c55c4, 0x2a62c8, (q) => { q.fillStyle = "rgba(8,12,40,0.9)"; q.beginPath(); q.ellipse(0.42 * w, H * 0.42, 0.26 * w, H * 0.26, 0, 0, 7); q.fill(); q.fillStyle = "rgba(40,96,214,1)"; q.beginPath(); q.ellipse(0.44 * w, H * 0.48, 0.12 * w, H * 0.12, 0, 0, 7); q.fill(); q.fillStyle = "#f4c81c"; q.fillRect(0.86 * w, 0, w, H); });
    strip(3, 0x4a7a86, 0x9cbcc4, 0xe4ecec, (q) => { q.fillStyle = "rgba(240,200,60,0.55)"; q.fillRect(0, H * 0.46, w, H * 0.09); }); strip(4, 0xe8e2d2, 0xf2eee0, 0xf6f2e8, (q) => { for (const [u, l] of [[0.09, 0.05], [0.36, 0.16], [0.80, 0.07]]) bar(q, u, l, "#17161a"); q.fillStyle = "rgba(240,190,40,0.6)"; q.fillRect(0.5 * w, 0, 0.2 * w, H); });
    strip(5, 0x2a6a4a, 0x3f9a7a, 0x7ab8a0, (q) => { for (let i = 0; i < 40; i += 1) { q.fillStyle = `rgba(${i % 2 ? "240,120,150" : "70,190,210"},0.35)`; q.fillRect((0.15 + hash2(i, 1, 2) * 0.7) * w, hash2(i, 2, 2) * H, 0.05 * w, 5); } });
    strip(6, 0x6a3a86, 0x8a4aa4, 0xe8b838, (q) => { q.fillStyle = "#eebb30"; q.fillRect(0.45 * w, 0, w, H); const g = q.createLinearGradient(0.36 * w, 0, 0.52 * w, 0); g.addColorStop(0, "rgba(138,74,164,1)"); g.addColorStop(1, "rgba(138,74,164,0)"); q.fillStyle = g; q.fillRect(0.36 * w, 0, 0.16 * w, H); }); strip(7, 0x7a2a22, 0xb04a34, 0xe0b8a0, (q) => { for (let i = 0; i < 60; i += 1) dot(q, (0.12 + hash2(i, 1, 4) * 0.8) * w, hash2(i, 2, 4) * H, 4, 4, "rgba(120,180,230,0.6)"); });
  },
};
const SIZES = { tiger: [1024, 256], hammer: [1024, 256], whale: [1024, 512], eagle: [512, 512], sting: [512, 512], manta: [512, 512], under: [512, 512], turtle: [1024, 512], fish: [512, 768] };

// ─── Bodies ───

function sharkBody(L, hammer) {
  const f = new Flesh(); const q = (k) => k * L;
  f.body(L, hammer ? [[0, 0.012, 0.010, 0.010, 0.0], [0.03, 0.036, 0.022, 0.020, 0.0], [0.12, 0.050, 0.048, 0.040, 0.0], [0.24, 0.062, 0.076, 0.056, 0], [0.38, 0.062, 0.084, 0.060, 0], [0.55, 0.048, 0.062, 0.046, 0.002], [0.72, 0.028, 0.036, 0.028, 0.006], [0.84, 0.015, 0.020, 0.017, 0.010], [0.90, 0.010, 0.016, 0.014, 0.016], [1, 0.002, 0.004, 0.004, 0.060]]
    : [[0, 0.003, 0.003, 0.003, 0.004], [0.025, 0.020, 0.014, 0.013, 0.004], [0.07, 0.036, 0.030, 0.028, 0.002], [0.13, 0.047, 0.046, 0.046, 0], [0.24, 0.062, 0.070, 0.060, 0], [0.38, 0.068, 0.082, 0.070, 0], [0.55, 0.055, 0.066, 0.056, 0.002], [0.70, 0.034, 0.042, 0.036, 0.006], [0.82, 0.018, 0.024, 0.021, 0.010], [0.89, 0.012, 0.018, 0.016, 0.015], [1, 0.002, 0.004, 0.004, 0.062]], 28, 54);
  const z = (u) => q(0.5 - u); const T = q(0.018);
  for (const s of [-1, 1]) { f.fin([[s * q(0.052), q(-0.020), z(0.275)], [s * q(0.052), q(-0.030), z(0.365)]], [[s * q(0.215), q(-0.075), z(0.40)], [s * q(0.205), q(-0.076), z(0.425)]], { thick: T }); f.fin([[s * q(0.030), q(-0.040), z(0.60)], [s * q(0.026), q(-0.036), z(0.665)]], [[s * q(0.082), q(-0.082), z(0.66)], [s * q(0.076), q(-0.080), z(0.685)]], { thick: T * 0.6 }); }
  const dorsal = hammer ? 0.20 : 0.115; f.fin([[0, q(0.074), z(hammer ? 0.30 : 0.47)], [0, q(0.060), z(hammer ? 0.40 : 0.57)]], [[0, q(0.075 + dorsal), z(hammer ? 0.405 : 0.565)], [0, q(0.072 + dorsal), z(hammer ? 0.425 : 0.595)]], { thick: T * 0.8 }); f.fin([[0, q(0.038), z(0.69)], [0, q(0.030), z(0.76)]], [[0, q(hammer ? 0.072 : 0.112), z(0.752)], [0, q(hammer ? 0.068 : 0.108), z(0.782)]], { thick: T * 0.6 }); f.fin([[0, q(-0.026), z(0.72)], [0, q(-0.018), z(0.78)]], [[0, q(-0.090), z(0.775)], [0, q(-0.086), z(0.80)]], { thick: T * 0.5, at: [0.3, 0.5] });
  // tail: a long upper lobe with a notch, a short lower one
  f.fin([[0, q(0.020), z(0.885)], [0, q(0.012), z(0.955)]], [[0, q(0.185), z(1.045)], [0, q(0.170), z(1.075)]], { thick: T * 0.7, bow: 0.25 }); f.fin([[0, q(0.0), z(0.885)], [0, q(0.010), z(0.945)]], [[0, q(-0.075), z(0.955)], [0, q(-0.068), z(0.975)]], { thick: T * 0.6 });
  if (hammer) { f.sheet(26, 12, (u, v) => { const x = (u - 0.5) * 2; const a = v * TAU; const end = 1 - 0.55 * Math.max(0, Math.abs(x) - 0.86) / 0.14; const c = Math.cos(a); return [x * q(0.150), q(0.004) + Math.sin(a) * q(0.018) * end, q(0.487) - q(0.030) * x * x + c * q(0.034) * end - q(0.012) * Math.cos(x * 6) * (c > 0 ? 1 : 0)]; }, (u, v) => [0.10 + 0.03 * u, Math.sin(v * TAU) > -0.2 ? 0.85 : 0.1], { flip: true }); for (const s of [-1, 1]) f.ball([s * q(0.152), q(0.004), q(0.462)], [q(0.007), q(0.012), q(0.012)], [0.082, 0.02]); }
  return f;
}

function whaleBody(L) {
  const f = new Flesh(); const q = (k) => k * L; const z = (u) => q(0.5 - u); const T = q(0.02);
  f.body(L, [[0, 0.070, 0.016, 0.018, 0], [0.012, 0.092, 0.030, 0.030, 0], [0.06, 0.104, 0.050, 0.052, 0], [0.16, 0.108, 0.078, 0.074, 0], [0.30, 0.104, 0.098, 0.084, 0], [0.45, 0.086, 0.088, 0.076, 0], [0.62, 0.056, 0.060, 0.052, 0.004], [0.78, 0.028, 0.032, 0.028, 0.010], [0.88, 0.015, 0.020, 0.018, 0.018], [1, 0.002, 0.004, 0.004, 0.070]], 32, 56, 0.86);
  f.sheet(24, 4, (u, v) => { const a = u * TAU; return [Math.cos(a) * q(0.070) * (1 - v), Math.sin(a) * q(0.017) * (1 - v), q(0.5) - v * q(0.012)]; }, () => [0.012, 0.2], { flip: true });
  for (const s of [-1, 1]) { f.fin([[s * q(0.085), q(-0.030), z(0.25)], [s * q(0.085), q(-0.040), z(0.34)]], [[s * q(0.29), q(-0.085), z(0.42)], [s * q(0.275), q(-0.085), z(0.445)]], { thick: T }); f.fin([[s * q(0.040), q(-0.046), z(0.60)], [s * q(0.036), q(-0.044), z(0.655)]], [[s * q(0.085), q(-0.085), z(0.66)], [s * q(0.080), q(-0.084), z(0.68)]], { thick: T * 0.6 }); }
  f.fin([[0, q(0.078), z(0.47)], [0, q(0.060), z(0.57)]], [[0, q(0.175), z(0.565)], [0, q(0.170), z(0.59)]], { thick: T * 0.8 }); f.fin([[0, q(0.044), z(0.68)], [0, q(0.036), z(0.735)]], [[0, q(0.082), z(0.735)], [0, q(0.079), z(0.75)]], { thick: T * 0.5 });
  f.fin([[0, q(0.026), z(0.88)], [0, q(0.018), z(0.955)]], [[0, q(0.225), z(1.045)], [0, q(0.212), z(1.075)]], { thick: T * 0.8, bow: 0.2 }); f.fin([[0, q(0.004), z(0.88)], [0, q(0.014), z(0.945)]], [[0, q(-0.105), z(0.985)], [0, q(-0.098), z(1.005)]], { thick: T * 0.7, bow: 0.2 });
  return f;
}

/** Wings of a ray, `S` from tip to tip: a fore edge and a rear edge over the span, thick in the middle. Two skins: above and below. */
function rayBody(S, kind) {
  const f = new Flesh(); const under = new Flesh(); const wide = kind === "sting" ? 0.5 : 0.5; const fore = kind === "sting" ? (x) => 0.34 * Math.sqrt(Math.max(0, 1 - x ** 2.2)) - 0.02 + 0.06 * Math.exp(-((x / 0.12) ** 2)) : kind === "manta" ? (x) => 0.20 - 0.30 * x ** 1.6 : (x) => 0.17 - 0.24 * x ** 1.35 + 0.05 * Math.exp(-((x / 0.14) ** 2)); const rear = kind === "sting" ? (x) => -0.36 * Math.sqrt(Math.max(0, 1 - x ** 1.9)) - 0.02 : kind === "manta" ? (x) => -0.23 + 0.10 * Math.sin(Math.PI * x) - 0.14 * x ** 3 : (x) => -0.20 + 0.11 * Math.sin(Math.PI * x ** 0.9) - 0.13 * x ** 3;
  const place = (up) => (u, v) => { const x = (u - 0.5) * 2; const a = Math.min(1, Math.abs(x)); const [zf, zr] = [fore(a), rear(a)]; const t = v; const z = mix(zf, zr, t); const foil = Math.sin(Math.PI * t ** 0.65) ** 0.8; const mid = Math.exp(-((a / 0.24) ** 2)); const h = foil * (0.012 * (1 - a) + mid * (up ? 0.058 : 0.022)); return [x * wide * S, (up ? h : -h) * S + 0.03 * S * a * a, z * S]; };
  const uv = (u, v, p) => [p[0] / S + 0.5, 0.5 + p[2] / S]; f.sheet(40, 18, place(true), uv, {}); under.sheet(40, 18, place(false), uv, { flip: true });
  const tail = kind === "manta" ? 0.55 : 0.95; f.sheet(8, 16, (u, v) => { const r = S * mix(kind === "sting" ? 0.018 : 0.010, 0.0012, v ** 0.7); const a = u * TAU; return [Math.cos(a) * r, Math.sin(a) * r + 0.012 * S + Math.sin(v * 3) * 0.012 * S, (rear(0) + 0.05 - v * tail) * S]; }, (u, v) => [0.5, 0.35 - 0.1 * v], { round: true, flip: false });
  if (kind === "manta") for (const s of [-1, 1]) f.fin([[s * 0.055 * S, 0, 0.20 * S], [s * 0.095 * S, 0, 0.18 * S]], [[s * 0.050 * S, -0.018 * S, 0.33 * S], [s * 0.070 * S, -0.028 * S, 0.32 * S]], { thick: 0.012 * S, at: [0.5, 0.6] });
  for (const s of [-1, 1]) f.ball([s * (kind === "manta" ? 0.10 : 0.055) * S, 0.035 * S, (kind === "manta" ? 0.17 : 0.17) * S], [0.013 * S, 0.012 * S, 0.018 * S], [0.02, 0.02]);
  return [f, under];
}

function turtleBody(L) {
  const f = new Flesh(); const R = [0.40 * L, 0.20 * L, 0.48 * L]; const out = (a) => 1 + 0.03 * Math.cos(a * 2) - 0.10 * Math.max(0, -Math.sin(a)) ** 6;
  f.sheet(30, 10, (u, v) => { const a = u * TAU; const r = Math.sin(v * Math.PI / 2) * out(a); return [Math.cos(a) * r * R[0], Math.cos(v * Math.PI / 2) ** 0.8 * R[1], Math.sin(a) * r * R[2]]; }, (u, v, p) => [(0.5 + p[0] / R[0] * 0.49) * 0.5, 0.5 + p[2] / R[2] * 0.49], { round: true, flip: true });
  f.sheet(30, 6, (u, v) => { const a = u * TAU; const r = Math.sin(v * Math.PI / 2) * out(a) * 0.99; return [Math.cos(a) * r * R[0], -(Math.cos(v * Math.PI / 2) ** 0.6) * R[1] * 0.42, Math.sin(a) * r * R[2]]; }, () => [0.75, 0.1], { round: true });
  const g = new Flesh(); g.body(0.34 * L, [[0, 0.02, 0.02, 0.05, 0], [0.06, 0.12, 0.11, 0.13, 0], [0.25, 0.21, 0.21, 0.19, 0], [0.5, 0.20, 0.20, 0.18, -0.02], [1, 0.17, 0.15, 0.15, -0.10]], 16, 14); g.uv = g.uv.map((q, i) => (i % 2 ? 0.45 + q * 0.5 : 0.52 + q * 0.4)); f.take(g, [0, 0.015 * L, 0.58 * L]); for (const s of [-1, 1]) f.ball([s * 0.060 * L, 0.045 * L, 0.665 * L], [0.012 * L, 0.018 * L, 0.018 * L], [0.01, 0.99]);
  for (const s of [-1, 1]) { f.fin([[s * 0.26 * L, 0, 0.36 * L], [s * 0.34 * L, -0.02 * L, 0.18 * L]], [[s * 0.86 * L, -0.06 * L, 0.06 * L], [s * 0.82 * L, -0.06 * L, -0.04 * L]], { thick: 0.035 * L, bow: 0.35, at: [0.6, 0.9], tip: 0.6 }); f.fin([[s * 0.22 * L, -0.01 * L, -0.34 * L], [s * 0.12 * L, -0.02 * L, -0.42 * L]], [[s * 0.42 * L, -0.05 * L, -0.56 * L], [s * 0.30 * L, -0.05 * L, -0.62 * L]], { thick: 0.028 * L, at: [0.6, 0.9] }); }
  return f;
}

/** One reef fish, kind 0 to 7. */
function fishBody(L, kind) {
  const f = new Flesh(); const tall = [0.40, 0.46, 0.50, 0.24, 0.78, 0.40, 0.42, 0.44][kind] / 2; const wide = [0.11, 0.09, 0.08, 0.08, 0.07, 0.10, 0.09, 0.11][kind]; const q = (k) => k * L;
  f.body(L * 0.82, [[0, 0.01, 0.02, 0.02, -0.02], [0.08, wide * 0.62, tall * 0.55, tall * 0.42, 0], [0.24, wide, tall * 0.98, tall * 0.88, 0], [0.42, wide * 0.98, tall * 1.08, tall, 0], [0.66, wide * 0.6, tall * 0.66, tall * 0.66, 0], [0.88, wide * 0.20, tall * 0.24, tall * 0.24, 0], [1, 0.012, tall * 0.26, tall * 0.26, 0]], 10, 14);
  const z = (u) => q(0.41 - u * 0.82); const fork = kind === 3 ? 0.20 : 0.15; const t = 0.010 * L; for (const s of [-1, 1]) f.fin([[0, s * q(tall * 0.02), z(0.97)], [0, s * q(tall * 0.20), z(1.0)]], [[0, s * q(fork), z(1.22)], [0, s * q(fork * 0.85), z(1.28)]], { thick: t, at: [0.90, 0.6], nu: 4, nv: 4 });
  f.fin([[0, q(tall * 0.70), z(0.22)], [0, q(tall * 0.42), z(0.80)]], [[0, q(tall * (kind === 4 ? 2.6 : 1.28)), z(kind === 4 ? 0.86 : 0.42)], [0, q(tall * (kind === 4 ? 2.2 : 0.95)), z(kind === 4 ? 1.1 : 0.88)]], { thick: t, at: [0.4, 0.9], nu: 5, nv: 4 }); f.fin([[0, -q(tall * 0.60), z(0.52)], [0, -q(tall * 0.36), z(0.82)]], [[0, -q(tall * 1.18), z(0.66)], [0, -q(tall * 0.90), z(0.88)]], { thick: t, at: [0.5, 0.5], nu: 4, nv: 3 });
  for (const s of [-1, 1]) f.fin([[s * q(wide * 0.75), 0, z(0.28)], [s * q(wide * 0.75), -q(0.05), z(0.30)]], [[s * q(wide * 1.6), q(0.02), z(0.46)], [s * q(wide * 1.5), -q(0.06), z(0.46)]], { thick: t * 0.5, at: [0.35, 0.7], nu: 3, nv: 3 });
  f.uv = f.uv.map((v, i) => (i % 2 ? 1 - (kind + 1 - Math.min(0.985, Math.max(0.015, v))) / 8 : Math.min(0.995, v))); return f;
}
function shoal(n, size, kinds, spread, seed) { const r = seeded(seed); const f = new Flesh(); const made = {}; for (let i = 0; i < n; i += 1) { const k = kinds[i % kinds.length]; const one = made[k] ??= fishBody(1, k); const a = i * 2.4; const q = Math.sqrt((i + 0.5) / n); f.take(one, [Math.cos(a) * q * spread[0], Math.sin(a) * q * spread[1], (r() - 0.5) * 2 * spread[2]], (r() - 0.5) * 0.35, size * (0.8 + r() * 0.4)); } return f; }

const made = new Map();
/** The body and the name of its skin: a ray has two, above and below. */
export function animal(kind, s = 1, { n = 22, seed = 1, kinds = [1] } = {}) {
  const key = JSON.stringify([kind, s, n, seed, kinds]); if (made.has(key)) return made.get(key).map((o) => ({ ...o, geometry: o.geometry.clone() }));
  let out;
  if (kind === "shark") out = [[sharkBody(2.4 * s, false), "tiger", "tail", 2.4 * s]]; else if (kind === "hammer") out = [[sharkBody(2.5 * s, true), "hammer", "tail", 2.5 * s]]; else if (kind === "whale") out = [[whaleBody(6 * s), "whale", "cruise", 6 * s]];
  else if (kind === "ray" || kind === "sting" || kind === "manta") { const look = kind === "ray" ? "eagle" : kind; const span = kind === "manta" ? 2.8 * s : 1.5 * s; const [f, u] = rayBody(span, look); out = [[f, look, "wing", span], [u, "under", "wing", span]]; } else if (kind === "turtle") out = [[turtleBody(0.95 * s), "turtle", "flipper", 0.95 * s]];
  else out = [[shoal(n, 0.21 * s, kinds, [0.55 * s, 0.42 * s, 0.95 * s], seed), "fish", "shoal", s]];
  const list = out.map(([f, skin, bend, l]) => ({ geometry: f.geometry(), skin, bend, length: l })); made.set(key, list); return list.map((o) => ({ ...o, geometry: o.geometry.clone() }));
}

/** How each kind of body moves itself: `l` is its length, and a wave runs back along it. */
const BENDS = {
  tail: (l) => { const k = (7.5 / Math.sqrt(l)).toFixed(3); return `float back = clamp(0.34 - position.z / ${l.toFixed(2)}, 0.0, 1.0); transformed.x += ${(l * 0.15).toFixed(3)} * back * back * sin(position.z * ${(5.2 / l).toFixed(3)} + beat * ${k}) - ${(l * 0.006).toFixed(4)} * sin(beat * ${k} + 1.2);`; },
  cruise: (l) => `float back = clamp(0.3 - position.z / ${l.toFixed(2)}, 0.0, 1.0); transformed.x += ${(l * 0.11).toFixed(3)} * back * back * sin(position.z * ${(3.6 / l).toFixed(3)} + beat * 1.7);`,
  wing: (l) => `float out_ = abs(position.x) / ${l.toFixed(2)}; transformed.y += ${(l * 0.62).toFixed(3)} * out_ * out_ * sin(beat * 2.0 - out_ * 2.4 + position.z * ${(1.6 / l).toFixed(3)}) + ${(l * 0.02).toFixed(3)} * sin(beat * 2.0 + 2.4);`,
  flipper: (l) => `float out_ = max(0.0, abs(position.x) / ${l.toFixed(2)} - 0.32); transformed.y += ${(l * 0.75).toFixed(3)} * out_ * sin(beat * 1.9 + position.z * 2.0); transformed.z += ${(l * 0.35).toFixed(3)} * out_ * cos(beat * 1.9 + position.z * 2.0);`,
  shoal: (l) => `transformed.x += ${(l * 0.014).toFixed(4)} * sin(position.z * ${(15 / l).toFixed(2)} + beat * 9.0 + position.y * 17.0); transformed.y += ${(l * 0.02).toFixed(4)} * sin(beat * 1.3 + position.x * 6.0 + position.z * 3.0);`,
};

/** The net of light that waves throw on what is under them, 0 to about 1.5. */
export const CAUSTIC = `float seaNet(vec2 p, float t) {
    vec2 q = mod(p * 6.2831853, 6.2831853) - 250.0; vec2 i = q; float c = 1.0;
    for (int n = 0; n < 4; n++) { float s = t * (1.0 - 3.5 / float(n + 1)); i = q + vec2(cos(s - i.x) + sin(s + i.y), sin(s - i.y) + cos(s + i.x)); c += 1.0 / length(vec2(q.x / (sin(i.x + s) / 0.005), q.y / (cos(i.y + s) / 0.005))); }
    return clamp(pow(abs(1.17 - pow(c / 4.0, 1.4)), 8.0), 0.0, 1.5); }`;

const skins = new Map();
export function skinOf(skin, bend, length, { c = 0x0a3a56, murk = 0.05, front = 99, net = 0.5 } = {}) {
  const key = [skin, bend, length.toFixed(2), c, murk, front, net].join(); if (skins.has(key)) return skins.get(key);
  const map = canvasTexture(`sea-${skin}`, ...SIZES[skin], SKINS[skin]); const wet = { fish: 0.34, whale: 0.5, turtle: 0.5 }[skin] ?? 0.42;
  const m = worldMaterial(new MeshStandardMaterial({ map, roughness: wet, metalness: 0 })); m.name = `sea-${skin}`; const patch = m.onBeforeCompile; const code = m.customProgramCacheKey; const own = { uSea: { value: new Color(c) }, uMurk: { value: murk }, uFront: { value: front }, uNet: { value: net }, uTime: SHARED.uTime };
  m.onBeforeCompile = (shader, r) => {
    patch(shader, r); Object.assign(shader.uniforms, own); const time = /uniform float uTime;/.test(shader.vertexShader) ? "" : "uniform float uTime;\n";
    shader.vertexShader = time + shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\n{ float beat = uTime + (modelMatrix[3].x + modelMatrix[3].z) * 0.35; ${BENDS[bend](length)} }`);
    const timed = /uniform float uTime;/.test(shader.fragmentShader) ? "" : "uniform float uTime;\n";
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\n${timed}uniform vec3 uSea; uniform float uMurk, uFront, uNet;\n${CAUSTIC}`).replace("#include <opaque_fragment>", `outgoingLight *= 1.0 + uNet * max(facingWorld.y, 0.0) * (seaNet(vRoomAt.xz * 0.42 + vRoomAt.y * 0.1, uTime * 0.6) * 1.5 - 0.35);
      outgoingLight = mix(uSea, outgoingLight * vec3(0.80, 0.97, 1.0), exp(-uMurk * max(0.0, uFront - vRoomAt.z)));
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `${code()}:sea:${bend}:${length.toFixed(2)}`; skins.set(key, m); return m;
}

// ─── Jellyfish: clear bodies that carry light at their edges ───

/** `wave` says how far a point follows the beat of the bell (x) and trails behind it (y), and whether it is bell, frill or thread (z). */
export function jellyfish(s = 1, seed = 1, { threads = 26, arms = 4, tail = 1.0 } = {}) {
  const r = seeded(seed); const f = new Flesh(); const wave = []; const mark = (n, fn) => { while (wave.length < n * 3) wave.push(...fn(wave.length / 3)); };
  const bell = (inner) => f.sheet(40, 12, (u, v) => { const a = u * TAU; const b = v * 1.72; const lob = 1 + 0.045 * Math.cos(a * 16) * v ** 6; const q = Math.sin(b) * 0.30 * lob * (inner ? 0.93 : 1); return [Math.cos(a) * q * s, (Math.cos(b) * 0.19 * (inner ? 0.80 : 1)) * s, Math.sin(a) * q * s]; }, (u, v) => [u, v], { round: true, flip: true });
  bell(false); mark(f.pos.length / 3, (i) => [f.uv[i * 2 + 1], 0, 0]); bell(true); mark(f.pos.length / 3, (i) => [f.uv[i * 2 + 1], 0, 0.2]);
  for (let k = 0; k < 4; k += 1) { const a = k * TAU / 4 + 0.4; f.sheet(14, 4, (u, v) => { const t = u * TAU * 0.8 + a; const c = [Math.cos(a) * 0.105, 0.115, Math.sin(a) * 0.105]; const q = 0.055 + (v - 0.5) * 0.026; return [(c[0] + Math.cos(t) * q) * s, (c[1] + 0.02 * Math.sin(v * 3)) * s, (c[2] + Math.sin(t) * q) * s]; }, (u, v) => [u, v]); mark(f.pos.length / 3, () => [0.2, 0, 0.5]); }
  for (let k = 0; k < arms; k += 1) { const a = k / arms * TAU + 0.3; const L = (0.55 + r() * 0.35) * tail; const ph = r() * 6; f.sheet(5, 26, (u, v) => { const w = (0.055 * (1 - v) ** 0.6 + 0.006) * (u - 0.5) * 2; const ruff = Math.sin(v * 34 + ph + u * 2) * 0.030 * Math.abs(u - 0.5) * 2; const q = 0.05 + 0.03 * v; return [(Math.cos(a) * q - Math.sin(a) * w + Math.cos(a) * ruff) * s, (0.06 - v * L) * s, (Math.sin(a) * q + Math.cos(a) * w + Math.sin(a) * ruff) * s]; }, (u, v) => [u, v]); mark(f.pos.length / 3, (i) => [0.3, f.uv[i * 2 + 1] * L, 0.6]); }
  for (let k = 0; k < threads; k += 1) { const a = k / threads * TAU + r() * 0.1; const L = (0.35 + r() * 0.75) * tail; const ph = r() * 6; f.sheet(1, 14, (u, v) => { const w = 0.0034 * (1 - v * 0.7) * (u - 0.5) * 2; const q = 0.295 + 0.02 * Math.sin(v * 7 + ph); return [(Math.cos(a) * q - Math.sin(a) * w) * s, (-0.03 - v * L) * s, (Math.sin(a) * q + Math.cos(a) * w) * s]; }, (u, v) => [u, v]); mark(f.pos.length / 3, (i) => [1, f.uv[i * 2 + 1] * L, 1]); }
  const g = f.geometry(); g.setAttribute("wave", new BufferAttribute(new Float32Array(wave), 3)); return g;
}

const jellies = new Map();
export function jellyMaterial(c = 0xff8ab8, c2 = 0xffd0b0, power = 1) {
  const key = `${c}:${c2}:${power}`; if (jellies.has(key)) return jellies.get(key);
  const m = new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, blending: NormalBlending, uniforms: { uTime: SHARED.uTime, uA: { value: new Color(c) }, uB: { value: new Color(c2) }, uPower: { value: power } },
    vertexShader: `attribute vec3 wave; uniform float uTime; varying vec3 vN, vE, vW; varying vec2 vU;
      void main() {
        vec3 p = position; float ph = (modelMatrix[3].x * 1.7 + modelMatrix[3].z * 2.3); float s = length(modelMatrix[1].xyz); float t = uTime * 2.1 + ph; float b = sin(t); float beat = pow(max(0.0, b), 1.6) - 0.35 * max(0.0, -b);
        float lag = pow(max(0.0, sin(t - wave.y * 3.2)), 1.6); p.xz *= 1.0 - 0.17 * beat * wave.x * wave.x * (1.0 - step(0.01, wave.y)) - 0.17 * lag * step(0.01, wave.y) * wave.x; p.y += 0.05 * beat * (1.0 - wave.x);
        p.x += wave.y * 0.12 * sin(uTime * 0.8 + ph + wave.y * 4.0 + position.z * 3.0); p.z += wave.y * 0.12 * cos(uTime * 0.66 + ph + wave.y * 3.4 + position.x * 3.0);
        vec4 e = modelViewMatrix * vec4(p, 1.0); vE = e.xyz; vN = normalize(normalMatrix * normal); vW = wave; vU = uv; gl_Position = projectionMatrix * e;
      }`,
    fragmentShader: `uniform vec3 uA, uB; uniform float uPower; varying vec3 vN, vE, vW; varying vec2 vU;
      void main() {
        float face = abs(dot(normalize(vN), normalize(-vE))); float rim = pow(1.0 - face, 2.0); vec3 c; float a;
        if (vW.z < 0.1) { float ribs = 0.5 + 0.5 * cos(vU.x * 6.2831853 * 16.0); float edge = smoothstep(0.80, 0.98, vU.y); c = mix(uA, vec3(1.0, 0.97, 0.94), 0.35 + 0.4 * rim) * (0.45 + 1.1 * rim + 0.6 * edge * ribs); a = 0.10 + 0.55 * rim + 0.22 * edge + 0.06 * ribs * vU.y; }
        else if (vW.z < 0.4) { c = uA * (0.35 + 0.5 * rim); a = 0.10 + 0.25 * rim; }
        else if (vW.z < 0.55) { c = mix(uB, vec3(1.0), 0.35) * 0.95; a = 0.60 * smoothstep(0.0, 0.3, vU.y) * smoothstep(1.0, 0.7, vU.y) + 0.12; }
        else if (vW.z < 0.8) { c = mix(uB, vec3(1.0, 0.98, 0.95), 0.3) * (0.55 + 0.6 * abs(vU.x - 0.5) * 2.0); a = (0.30 + 0.35 * abs(vU.x - 0.5) * 2.0) * (1.0 - vU.y * 0.75); }
        else { c = mix(uA, vec3(1.0), 0.45) * 0.8; a = 0.42 * (1.0 - vU.y * 0.85); }
        gl_FragColor = vec4(c * uPower, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  m.name = "sea-jelly"; jellies.set(key, m); return m;
}
export { AdditiveBlending };
