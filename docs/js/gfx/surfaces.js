/**
 * Procedural floors, walls and water. Each surface is painted once onto a canvas
 * the first time a room uses it. Floor textures cover `period` tiles so patterns
 * run across the room instead of repeating on every tile.
 */
import {
  AdditiveBlending, Color, DoubleSide, MeshStandardMaterial, ShaderMaterial, Vector3,
} from "../../vendor/three.bundle.js";
import { PAL, SHARED, canvasTexture, css, fbm, hash2, litMaterial, seeded } from "./kit.js";
import { stillWater } from "./surf.js";

const TAU = Math.PI * 2;

// ─── Painters ──────────────────────────────────────────────────────────────

/** Per-pixel painter. `fn(u, v)` with u,v in 0..1 returns [r,g,b] 0..255. */
function paintPixels(ctx, w, h, fn) {
  const img = ctx.createImageData(w, h);
  const d = img.data;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const c = fn(x / w, y / h, x, y);
      const i = (y * w + x) * 4;
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

const rgb = (hex) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Tileable fractal noise for a whole canvas at once, 0..1. */
function field(w, h, { octaves = 4, period = 4, seed = 0 } = {}) {
  const out = new Float32Array(w * h);
  let amp = 0.5; let total = 0;
  for (let o = 0; o < octaves; o += 1) {
    const n = period * 2 ** o; const s = seed + o * 17;
    const lattice = Float32Array.from({ length: n * n }, (_, i) => hash2(i % n, (i / n) | 0, s));
    const axis = (size) => Array.from({ length: size }, (_, i) => {
      const t = (i / size) * n; const k = Math.floor(t); const f = t - k;
      return [k % n, (k + 1) % n, f * f * (3 - 2 * f)];
    });
    const ax = axis(w); const ay = axis(h);
    for (let y = 0; y < h; y += 1) {
      const [y0, y1, fy] = ay[y];
      for (let x = 0; x < w; x += 1) {
        const [x0, x1, fx] = ax[x];
        const a = lattice[y0 * n + x0]; const b = lattice[y0 * n + x1];
        const c = lattice[y1 * n + x0]; const d = lattice[y1 * n + x1];
        const top = a + (b - a) * fx;
        out[y * w + x] += amp * (top + (c + (d - c) * fx - top) * fy);
      }
    }
    total += amp; amp *= 0.5;
  }
  for (let i = 0; i < out.length; i += 1) out[i] /= total;
  return out;
}

/**
 * Tileable veined stone. Veins run on a slant, wander, branch and fade out.
 * `cuts` is the number of slabs across: each is sawn from another part of the
 * block, so no two match and the joints read as joints.
 */
function marble(ctx, w, h, { base, vein, accent = null, scale = 3, sharp = 14, seed = 1, cloud = 0.35, cuts = 0 }) {
  const b = rgb(base); const v = rgb(vein); const a = accent == null ? v : rgb(accent);
  const wander = field(w, h, { octaves: 5, period: scale, seed });
  const fineWander = field(w, h, { octaves: 4, period: scale * 2, seed: seed + 50 });
  const fade = field(w, h, { octaves: 2, period: scale, seed: seed + 90 });
  const crisp = 3 + sharp * 0.5;
  const ridge = (t, k) => { const f = t - Math.floor(t); return Math.max(0, 1 - Math.abs(f - 0.5) * 2 * k); };
  const slab = cuts ? w / cuts : 0;
  paintPixels(ctx, w, h, (_u, _t, x, y) => {
    let sx = x; let sy = y;
    if (cuts) {
      const cx = Math.floor(x / slab); const cy = Math.floor(y / slab);
      const k = hash2(cx, cy, seed + 7);
      sx = (x + Math.floor(k * 977)) % w; sy = (y + Math.floor(k * 613)) % h;
      if (k > 0.5) sx = w - 1 - sx;
    }
    const i = sy * w + sx; const u = sx / w; const t = sy / h;
    const n = wander[i]; const m = fineWander[i]; const f = fade[i];
    const thick = ridge(u * 1 + t * 2 + n * 2.1, crisp) ** 1.6 * smoothClamp((f - 0.34) * 4);
    const thin = ridge(u * 3 - t * 2 + m * 1.7 + n * 1.2, crisp * 1.9) ** 1.4 * smoothClamp((0.62 - f) * 4);
    let c = mix3(b, v, Math.max(0, (m - 0.5) * cloud * 1.5 + (n - 0.42) * cloud));
    c = mix3(c, v, thick * 0.78);
    return mix3(c, a, thin * 0.6);
  });
}
const smoothClamp = (t) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };

function grain(ctx, w, h, amount, seed = 3) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const p = i / 4;
    const n = (hash2(p % w, (p / w) | 0, seed) - 0.5) * amount;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
}

/** Draw `fn(x, y)` nine times so shapes crossing an edge still tile. */
function wrapDraw(w, h, x, y, reach, ctx, fn) {
  for (const dx of [-w, 0, w]) {
    for (const dy of [-h, 0, h]) {
      const cx = x + dx; const cy = y + dy;
      if (cx < -reach || cy < -reach || cx > w + reach || cy > h + reach) continue;
      ctx.save(); ctx.translate(cx, cy); fn(ctx); ctx.restore();
    }
  }
}

/** Layered bloom used by the casino carpets. */
function rosette(ctx, r, colors, petals = 8, turn = 0) {
  const layers = colors.length;
  colors.forEach((color, i) => {
    const rr = r * (1 - i / layers);
    const n = petals + (i % 2 ? 0 : petals);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let k = 0; k <= n * 8; k += 1) {
      const a = (k / (n * 8)) * TAU + turn + i * 0.2;
      const rad = rr * (0.78 + 0.22 * Math.abs(Math.cos((a * n) / 2)));
      ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.fill();
  });
}

function scroll(ctx, r, color, lw, dir = 1) {
  ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = 0; i <= 40; i += 1) {
    const t = i / 40;
    const a = t * TAU * 1.35 * dir;
    const rad = r * (1 - t * 0.86);
    ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.stroke();
}

function carpet({ ground, deep, bloom, scrolls, dots, seed = 5 }) {
  return (ctx, w, h) => {
    const k = w / 1024;
    ctx.fillStyle = css(ground); ctx.fillRect(0, 0, w, h);
    const rand = seeded(seed);
    // Broad tonal ribbons under the pattern.
    for (let i = 0; i < 7; i += 1) {
      wrapDraw(w, h, rand() * w, rand() * h, 420 * k, ctx, (c) => {
        const g = c.createRadialGradient(0, 0, 0, 0, 0, 400 * k);
        g.addColorStop(0, css(deep, 0.75)); g.addColorStop(1, css(deep, 0));
        c.fillStyle = g; c.fillRect(-420 * k, -420 * k, 840 * k, 840 * k);
      });
    }
    const centers = [[0.25, 0.25], [0.75, 0.75]];
    const minor = [[0.75, 0.25], [0.25, 0.75]];
    for (const [cx, cy] of centers) {
      for (let q = 0; q < 8; q += 1) {
        const a = (q / 8) * TAU + 0.2;
        wrapDraw(w, h, cx * w + Math.cos(a) * 205 * k, cy * h + Math.sin(a) * 205 * k, 90 * k, ctx,
          (c) => { c.rotate(a); scroll(c, 74 * k, css(scrolls[q % scrolls.length]), 10 * k, q % 2 ? 1 : -1); });
      }
      wrapDraw(w, h, cx * w, cy * h, 200 * k, ctx, (c) => rosette(c, 150 * k, bloom.map((x) => css(x)), 7));
    }
    for (const [cx, cy] of minor) {
      for (let q = 0; q < 4; q += 1) {
        const a = (q / 4) * TAU + Math.PI / 4;
        wrapDraw(w, h, cx * w + Math.cos(a) * 128 * k, cy * h + Math.sin(a) * 128 * k, 80 * k, ctx, (c) => {
          c.rotate(a);
          c.fillStyle = css(scrolls[0], 0.9);
          c.beginPath(); c.ellipse(0, 0, 56 * k, 17 * k, 0, 0, TAU); c.fill();
          c.fillStyle = css(ground); c.beginPath(); c.ellipse(4 * k, 0, 38 * k, 8 * k, 0, 0, TAU); c.fill();
        });
      }
      wrapDraw(w, h, cx * w, cy * h, 120 * k, ctx,
        (c) => rosette(c, 84 * k, [...bloom].reverse().map((x) => css(x)), 5, 0.4));
    }
    ctx.fillStyle = css(dots);
    for (let i = 0; i < 90; i += 1) {
      wrapDraw(w, h, rand() * w, rand() * h, 8 * k, ctx,
        (c) => { c.beginPath(); c.arc(0, 0, (2.5 + rand() * 3) * k, 0, TAU); c.fill(); });
    }
    grain(ctx, w, h, 20, seed);
  };
}

/** Square stone slabs with fine joints; `inlay` drops a small diamond on corners. */
function slabs(ctx, w, h, { n, joint, jointWidth = 3, inlay = null, shade = 10, seed = 2, diagonal = false }) {
  const s = w / n;
  for (let y = 0; y < n; y += 1) {
    for (let x = 0; x < n; x += 1) {
      const v = (hash2(x, y, seed) - 0.5) * shade;
      ctx.fillStyle = v > 0 ? `rgba(255,245,225,${v / 100})` : `rgba(30,15,20,${-v / 100})`;
      ctx.fillRect(x * s, y * s, s, s);
    }
  }
  ctx.strokeStyle = css(joint, 0.8); ctx.lineWidth = jointWidth;
  if (!diagonal) {
    for (let i = 0; i <= n; i += 1) {
      ctx.beginPath(); ctx.moveTo(i * s, 0); ctx.lineTo(i * s, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * s); ctx.lineTo(w, i * s); ctx.stroke();
    }
  }
  if (inlay) {
    for (let y = 0; y <= n; y += 1) {
      for (let x = 0; x <= n; x += 1) {
        ctx.save(); ctx.translate(x * s, y * s); ctx.rotate(Math.PI / 4);
        const q = s * 0.13;
        ctx.fillStyle = css(inlay[0]); ctx.fillRect(-q, -q, q * 2, q * 2);
        ctx.strokeStyle = css(inlay[1]); ctx.lineWidth = 3; ctx.strokeRect(-q, -q, q * 2, q * 2);
        ctx.restore();
      }
    }
  }
}

function planks(ctx, w, h, { tones, rows = 8, gap = 0x140a08, seed = 9 }) {
  const rh = h / rows;
  const rand = seeded(seed);
  for (let r = 0; r < rows; r += 1) {
    let x = -rand() * w * 0.27;
    const cuts = [];
    while (x < w) { const len = w * (0.28 + rand() * 0.24); cuts.push([x, len]); x += len; }
    for (const [px, len] of cuts) {
      const tone = tones[Math.floor(rand() * tones.length)];
      ctx.fillStyle = css(tone); ctx.fillRect(px, r * rh, len, rh);
      for (let g = 0; g < 9; g += 1) {
        ctx.strokeStyle = `rgba(20,8,4,${0.05 + rand() * 0.12})`; ctx.lineWidth = 1 + rand();
        const gy = r * rh + rand() * rh;
        ctx.beginPath(); ctx.moveTo(px, gy); ctx.bezierCurveTo(px + len * 0.3, gy + 4, px + len * 0.6, gy - 4, px + len, gy + 1); ctx.stroke();
      }
      ctx.fillStyle = css(gap); ctx.fillRect(px + len - 1.5, r * rh, 3, rh);
    }
    ctx.fillStyle = css(gap); ctx.fillRect(0, r * rh - 1, w, 2.5);
  }
}

// ─── Floors ────────────────────────────────────────────────────────────────

/**
 * name → { period (tiles), res, draw, material options }.
 * Names are what a room theme refers to; TILE_FLOORS maps tile types to them.
 */
export const FLOORS = {
  lobbyMarble: {
    period: 6, res: 768, mirror: 0.3, mat: { roughness: 0.38, metalness: 0.03, envMapIntensity: 0.9 },
    draw(ctx, w, h) {
      marble(ctx, w, h, { cuts: 4, base: 0xe9dcc6, vein: 0xb89a74, accent: 0x9a7048, seed: 11, scale: 3 });
      slabs(ctx, w, h, { n: 4, joint: 0x9a7a54, inlay: [0x4e2a22, 0xd6a24c], seed: 4 });
    },
  },
  casinoCarpet: {
    period: 5, res: 1024, mat: { roughness: 0.96 },
    draw: carpet({
      ground: 0x46122a, deep: 0x260a20, bloom: [0xd9973c, 0x8c1f3c, 0xf0c368, 0x2a7f86, 0x3a0f28],
      scrolls: [0xc98a3a, 0x2a8a8c, 0xb83a56], dots: 0xe7b65a, seed: 5,
    }),
  },
  pitCarpet: {
    period: 5, res: 1024, mat: { roughness: 0.96 },
    draw: carpet({
      ground: 0x0f3b3c, deep: 0x07222a, bloom: [0xcf9440, 0x155c58, 0xeec26c, 0x8a2440, 0x0a2c30],
      scrolls: [0xb98238, 0x2f9c90, 0x1f6f6a], dots: 0xe0b45e, seed: 8,
    }),
  },
  hotelCarpet: {
    period: 4, res: 768, mat: { roughness: 0.97 },
    draw: carpet({
      ground: 0x23324a, deep: 0x141c32, bloom: [0xb98a4c, 0x32486a, 0xd8b478, 0x1a263e],
      scrolls: [0x54708e, 0xa8804a, 0x3c5674], dots: 0xc8a468, seed: 12,
    }),
  },
  clubCarpet: {
    period: 5, res: 768, mat: { roughness: 0.96 },
    draw: carpet({
      ground: 0x2a0d38, deep: 0x12061e, bloom: [0xe0409a, 0x4a1860, 0xffa25e, 0x1a0828],
      scrolls: [0x8a3ab0, 0xe05a9a, 0x5a2a90], dots: 0xff9ad0, seed: 15,
    }),
  },
  blackMarble: {
    period: 6, res: 768, mirror: 0.42, mat: { roughness: 0.38, metalness: 0.05, envMapIntensity: 1.1 },
    draw(ctx, w, h) {
      marble(ctx, w, h, { cuts: 3, base: 0x14111b, vein: 0x8a7a72, accent: 0xb98438, seed: 21, scale: 3, sharp: 24, cloud: 0.16 });
      slabs(ctx, w, h, { n: 3, joint: 0xa9762f, jointWidth: 2.5, seed: 6, shade: 6 });
    },
  },
  onyxRunner: {
    period: 4, res: 768, mirror: 0.3, mat: { roughness: 0.38, metalness: 0.08, envMapIntensity: 1.05 },
    draw(ctx, w, h) {
      marble(ctx, w, h, { base: 0xc48a44, vein: 0x8a4c1e, accent: 0xf4d08c, seed: 31, scale: 4, sharp: 9, cloud: 0.7 });
      const s = w / 4;
      for (let y = 0; y < 4; y += 1) {
        for (let x = 0; x < 4; x += 1) {
          const cx = (x + 0.5) * s; const cy = (y + 0.5) * s;
          ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI / 4);
          ctx.strokeStyle = css(0x4e2414, 0.85); ctx.lineWidth = 5; ctx.strokeRect(-s * 0.3, -s * 0.3, s * 0.6, s * 0.6);
          ctx.fillStyle = css(0x5a2a18, 0.9); ctx.fillRect(-s * 0.1, -s * 0.1, s * 0.2, s * 0.2);
          ctx.strokeStyle = css(0xffe2a0, 0.9); ctx.lineWidth = 2; ctx.strokeRect(-s * 0.1, -s * 0.1, s * 0.2, s * 0.2);
          ctx.restore();
        }
      }
      ctx.strokeStyle = css(0x5a2c16, 0.55); ctx.lineWidth = 2;
      for (let i = 0; i <= 4; i += 1) {
        ctx.beginPath(); ctx.moveTo(i * s, 0); ctx.lineTo(i * s, h); ctx.moveTo(0, i * s); ctx.lineTo(w, i * s); ctx.stroke();
      }
    },
  },
  border: {
    period: 2, res: 256, mirror: 0.3, mat: { roughness: 0.38, envMapIntensity: 0.9 },
    draw(ctx, w, h) {
      marble(ctx, w, h, { base: 0x3a1c18, vein: 0x1e0d10, accent: 0x8a5a34, seed: 41, scale: 3 });
      ctx.strokeStyle = css(0xc88f42, 0.55); ctx.lineWidth = 2; ctx.strokeRect(0, 0, w / 2, h / 2); ctx.strokeRect(w / 2, h / 2, w / 2, h / 2);
    },
  },
  deckStone: {
    period: 5, res: 768, mat: { roughness: 0.7 },
    draw(ctx, w, h) {
      marble(ctx, w, h, { cuts: 5, base: 0xd8c6a6, vein: 0xb59b76, seed: 51, scale: 5, cloud: 0.5 });
      slabs(ctx, w, h, { n: 5, joint: 0x8d7657, seed: 7, shade: 22 });
      const q = w / 40;
      for (let i = 0; i < 40; i += 1) {
        ctx.fillStyle = css([0x1b8a94, 0x35b9b6, 0x0f5f74, 0xe2b45a][Math.floor(hash2(i, 1, 9) * 4)], 0.85);
        ctx.fillRect(i * q + 1, 1, q - 2, q - 2);
      }
    },
  },
  reefStone: {
    period: 5, res: 768, mirror: 0.36, mat: { roughness: 0.38, envMapIntensity: 1.1 },
    draw(ctx, w, h) {
      marble(ctx, w, h, { cuts: 5, base: 0x173a4a, vein: 0x0b1f30, accent: 0x3a8f9a, seed: 61, scale: 4, cloud: 0.7 });
      slabs(ctx, w, h, { n: 5, joint: 0x081622, seed: 3, shade: 18 });
    },
  },
  asphalt: {
    period: 5, res: 768, mirror: 0.3, mat: { roughness: 0.62, envMapIntensity: 0.8 },
    draw(ctx, w, h) {
      const a = rgb(0x24222a); const b = rgb(0x3a363c);
      paintPixels(ctx, w, h, (u, v, x, y) => {
        const n = fbm(u * 5, v * 5, { octaves: 4, period: 5, seed: 71 });
        const g = hash2(x, y, 5) * 0.4;
        return mix3(a, b, n * 0.7 + g);
      });
    },
  },
  sand: {
    period: 5, res: 768, mat: { roughness: 1 },
    draw(ctx, w, h) {
      const a = rgb(0xc9a468); const b = rgb(0xefd6a2);
      paintPixels(ctx, w, h, (u, v, x, y) => {
        const n = fbm(u * 4, v * 4, { octaves: 4, period: 4, seed: 81 });
        const ripple = 0.5 + 0.5 * Math.sin((v * 10 + n * 2.4) * TAU);
        return mix3(a, b, 0.35 + n * 0.35 + ripple * 0.2 + hash2(x, y, 6) * 0.18);
      });
    },
  },
  /** The resort's beach: pale, dry, and trodden all day. Every dent is a soft heel mark with a lit rim on its far side. */
  beachSand: {
    period: 6, res: 1024, mat: { roughness: 1 },
    draw(ctx, w, h) {
      const a = rgb(0x97866a); const b = rgb(0xd8caae); const N = 256; const high = new Float32Array(N * N);
      for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) high[y * N + x] = fbm((x / N) * 9, (y / N) * 9, { octaves: 4, period: 9, seed: 83 }) * 0.9 + fbm((x / N) * 3, (y / N) * 3, { octaves: 2, period: 3, seed: 84 }) * 0.5;
      for (let i = 0; i < 620; i += 1) {
        const cx = hash2(i, 1, 85) * N; const cy = hash2(i, 2, 85) * N; const turn = hash2(i, 3, 85) * Math.PI; const l = 4.6 + hash2(i, 4, 85) * 2.6; const k = 0.4 + hash2(i, 5, 85) * 0.45; const c = Math.cos(turn); const s = Math.sin(turn);
        for (let dy = -10; dy <= 10; dy += 1) for (let dx = -10; dx <= 10; dx += 1) {
          const q = Math.hypot((dx * c + dy * s) / l, (dy * c - dx * s) / (l * 0.52)); if (q > 1.7) continue;
          high[((Math.floor(cy) + dy + N) % N) * N + ((Math.floor(cx) + dx + N) % N)] += k * (q < 1 ? -0.5 * (1 - q * q) : 0.13 * Math.sin((q - 1) / 0.7 * Math.PI));
        }
      }
      const at = (x, y) => { const fx = Math.floor(x); const fy = Math.floor(y); const u = x - fx; const v = y - fy; const g = (i, j) => high[((fy + j + N) % N) * N + ((fx + i + N) % N)]; return (g(0, 0) * (1 - u) + g(1, 0) * u) * (1 - v) + (g(0, 1) * (1 - u) + g(1, 1) * u) * v; };
      paintPixels(ctx, w, h, (u, v, x, y) => {
        const n = at(u * N, v * N); const lit = (n - at(u * N + 1.4, v * N - 1.2)) * 2.1;
        return mix3(a, b, 0.6 + Math.max(-0.55, Math.min(0.32, lit)) + (n - 0.7) * 0.18 + (hash2(x, y, 6) - 0.5) * 0.1);
      });
    },
  },
  /** Broad pale walks round the pools: brushed concrete, sawn joints, damp stains and sand that never quite gets swept. */
  beachConcrete: {
    period: 6, res: 1024, mirror: 0.12, mat: { roughness: 0.86 },
    draw(ctx, w, h) {
      const a = rgb(0x77746e); const b = rgb(0xa9a59b); const sand = rgb(0xcdbd98);
      paintPixels(ctx, w, h, (u, v, x, y) => {
        const n = fbm(u * 4, v * 4, { octaves: 5, period: 4, seed: 87 }); const stain = fbm(u * 3, v * 3, { octaves: 3, period: 3, seed: 88 }); const grit = fbm(u * 6, v * 6, { octaves: 4, period: 6, seed: 89 });
        const base = mix3(a, b, 0.2 + n * 0.75 - Math.max(0, stain - 0.52) * 1.5 + (hash2(x, y, 7) - 0.5) * 0.09);
        return mix3(base, sand, Math.min(0.75, Math.max(0, (grit - 0.52) * 3.4)) * (0.6 + hash2(x, y, 8) * 0.4));
      });
      ctx.strokeStyle = "rgba(62,56,50,0.75)"; ctx.lineWidth = w * 0.0042;
      for (const [x0, y0, x1, y1] of [[0, 0.5, 1, 0.5], [0, 0, 1, 0], [0, 1, 1, 1], [0.31, 0, 0.31, 0.5], [0.82, 0.5, 0.82, 1]]) { ctx.beginPath(); ctx.moveTo(x0 * w, y0 * h); ctx.lineTo(x1 * w, y1 * h); ctx.stroke(); }
      ctx.strokeStyle = "rgba(240,232,212,0.3)"; ctx.lineWidth = w * 0.002; for (const y of [0.5, 0.0]) { ctx.beginPath(); ctx.moveTo(0, y * h + w * 0.004); ctx.lineTo(w, y * h + w * 0.004); ctx.stroke(); }
    },
  },
  /** The castle's yard: loose dry gravel, reddish brown, every stone its own shade. */
  gravel: {
    period: 4, res: 1024, mat: { roughness: 1 },
    draw(ctx, w, h) {
      const a = rgb(0x5e3c2e); const b = rgb(0x8c604a);
      paintPixels(ctx, w, h, (u, v) => mix3(a, b, fbm(u * 5, v * 5, { octaves: 4, period: 5, seed: 131 })));
      const q = w / 1024;
      for (let i = 0; i < 9000; i += 1) { const c = [0xb48a72, 0x7a4c3a, 0xd0ac92, 0x4a2c24, 0x946650][Math.floor(hash2(i, 1, 132) * 5)]; const r = (2.4 + hash2(i, 2, 132) * 4.4) * q; wrapDraw(w, h, hash2(i, 3, 132) * w, hash2(i, 4, 132) * h, r * 2, ctx, (k) => { k.rotate(hash2(i, 5, 132) * TAU); k.fillStyle = "rgba(34,18,14,0.55)"; k.beginPath(); k.ellipse(r * 0.2, r * 0.34, r, r * 0.72, 0, 0, TAU); k.fill(); k.fillStyle = css(c); k.beginPath(); k.ellipse(0, 0, r, r * 0.7, 0, 0, TAU); k.fill(); }); }
    },
  },
  /** Castle flags: big sawn blocks of grey-beige stone. */
  castleFlags: {
    period: 6, res: 768, mat: { roughness: 0.86 },
    draw(ctx, w, h) { const a = rgb(0x7d705c); const b = rgb(0xa39680); paintPixels(ctx, w, h, (u, v, x, y) => mix3(a, b, fbm(u * 6, v * 6, { octaves: 5, period: 6, seed: 133 }) * 0.9 + (hash2(x, y, 9) - 0.5) * 0.16)); slabs(ctx, w, h, { n: 5, joint: 0x4e4436, jointWidth: 4, seed: 8, shade: 26 }); },
  },
  /** The drives round the towers: dark brown pavers, sealed so that every lamp lies in them. */
  drivePavers: {
    period: 5, res: 768, mirror: 0.4, mat: { roughness: 0.34, metalness: 0.04, envMapIntensity: 1.05 },
    draw(ctx, w, h) { marble(ctx, w, h, { cuts: 5, base: 0x2e211b, vein: 0x4a352a, seed: 135, scale: 5, cloud: 0.6, sharp: 7 }); slabs(ctx, w, h, { n: 5, joint: 0x140d0a, jointWidth: 3, seed: 9, shade: 14 }); },
  },
  stageBoards: {
    period: 4, res: 768, mirror: 0.34, mat: { roughness: 0.38, envMapIntensity: 1.1 },
    draw(ctx, w, h) { planks(ctx, w, h, { tones: [0x1c1418, 0x261a1c, 0x201820, 0x2c1e20], rows: 12, seed: 91 }); },
  },
  parquet: {
    period: 4, res: 768, mirror: 0.2, mat: { roughness: 0.38, envMapIntensity: 0.9 },
    draw(ctx, w, h) { planks(ctx, w, h, { tones: [0x7a4a28, 0x8a5a32, 0x6a3e20, 0x946438], rows: 10, seed: 95 }); },
  },
  deckWood: {
    period: 4, res: 768, mat: { roughness: 0.75 },
    draw(ctx, w, h) { planks(ctx, w, h, { tones: [0x9a7450, 0xa98058, 0x8a6644, 0xb48c62], rows: 9, seed: 97 }); },
  },
  spaStone: {
    period: 4, res: 768, mirror: 0.3, mat: { roughness: 0.38, envMapIntensity: 0.9 },
    draw(ctx, w, h) {
      marble(ctx, w, h, { cuts: 4, base: 0x8e9a8e, vein: 0x5e6c64, accent: 0xb8c4b2, seed: 101, scale: 3, cloud: 0.6 });
      slabs(ctx, w, h, { n: 4, joint: 0x47544e, seed: 5, shade: 16 });
    },
  },
  ice: {
    period: 5, res: 768, mirror: 0.5, mat: { roughness: 0.38, envMapIntensity: 1.5 },
    draw(ctx, w, h) { marble(ctx, w, h, { base: 0xa9d8ec, vein: 0xe8fbff, accent: 0x5ea4c8, seed: 111, scale: 4, sharp: 20, cloud: 0.6 }); },
  },
  concrete: {
    period: 5, res: 512, mat: { roughness: 0.8 },
    draw(ctx, w, h) {
      marble(ctx, w, h, { base: 0x77747a, vein: 0x5a565e, seed: 121, scale: 4, cloud: 0.7, sharp: 6 });
      slabs(ctx, w, h, { n: 2, joint: 0x3e3b42, jointWidth: 4, seed: 5, shade: 10 });
    },
  },
};

/** Default floor per tile name; a room theme can override any of them. */
export const TILE_FLOORS = {
  LOBBY: "lobbyMarble", CARPET: "casinoCarpet", FELT: "pitCarpet", PLANT: "deckStone", BAR: "parquet",
  SLOT: "casinoCarpet", SCREEN: "casinoCarpet", VIP: "blackMarble", AQUA: "deckStone", ROAD: "asphalt",
  SAND: "sand", STAGE: "stageBoards", SPA: "spaStone", GLASS: "blackMarble", ROPE: "casinoCarpet",
  PATH: "onyxRunner", TRIM: "border", ICE: "ice", FLOWER: "deckStone", ROCK: "sand", LANTERN: "lobbyMarble",
  WALL: "border",
};

/**
 * Floors take the pools of light under the ceiling lamps, and polished ones
 * reflect the room (see FloorMirror in post.js). Dark joints reflect less than
 * the stone; `wet` streets only shine in their puddles.
 */
function finishFloor(mat, strength = 0, wet = false) {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { tMirror: SHARED.tMirror, uMirror: SHARED.uMirror, uMirrorMatrix: SHARED.uMirrorMatrix, uWindows: SHARED.uWindows, uPools: SHARED.uPools });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec4 vMirror; varying vec3 vFloor; uniform mat4 uMirrorMatrix;")
      .replace("#include <fog_vertex>", "#include <fog_vertex>\nvFloor = (modelMatrix * vec4(transformed, 1.0)).xyz; vMirror = uMirrorMatrix * vec4(vFloor.x, 0.0, vFloor.z, 1.0);");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec4 vMirror; varying vec3 vFloor; uniform sampler2D tMirror; uniform float uMirror; uniform float uWindows; uniform vec4 uPools;
        float wetHash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
        float wetNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(wetHash(i), wetHash(i + vec2(1, 0)), f.x), mix(wetHash(i + vec2(0, 1)), wetHash(i + vec2(1, 1)), f.x), f.y); }
        // Lamps in a staggered grid: bright under each, falling off between.
        float lampPool(vec2 p) {
          vec2 g = (p - uPools.zw) / uPools.y; float row = floor(g.y); g.x += mod(row, 2.0) * 0.5;
          float best = 0.0;
          for (int i = -1; i <= 1; i++) { vec2 q = vec2((p.x - uPools.z) / uPools.y + mod(row + float(i), 2.0) * 0.5, g.y);
            vec2 d = vec2(fract(q.x) - 0.5, q.y - row - float(i) - 0.5); best += exp(-dot(d, d) * 9.0); }
          return best;
        }`)
      .replace("#include <emissivemap_fragment>", `
        if (uPools.x > 0.0) diffuseColor.rgb *= 1.0 - uPools.x * 0.5 + uPools.x * 1.15 * lampPool(vFloor.xz);
        ${strength ? `if (uMirror > 0.5) {
          float stone = dot(diffuseColor.rgb, vec3(0.3333));
          vec2 at = vMirror.xy / vMirror.w + (stone - 0.3) * 0.004;
          float graze = 1.0 - max(dot(normal, normalize(vViewPosition)), 0.0);
          // Sun and sky outdoors drown a reflection that lamplight shows.
          float amount = ${strength.toFixed(2)} * (0.72 + 1.6 * graze * graze) * mix(0.3, 1.0, min(uWindows, 1.0));
          float soft = 1.4;
          ${wet ? `float pool = smoothstep(0.46, 0.68, wetNoise(vFloor.xz * 0.42) * 0.7 + wetNoise(vFloor.xz * 1.3) * 0.3);
          amount *= pool * uWindows * 2.2; soft = 0.8;
          roughnessFactor = mix(roughnessFactor, 0.2, pool * uWindows);` : "amount *= 0.75 + 0.25 * smoothstep(0.02, 0.2, stone);"}
          vec3 seen = textureLod(tMirror, at, soft).rgb * 0.6 + textureLod(tMirror, at, soft + 2.0).rgb * 0.4;
          totalEmissiveRadiance += min(seen, vec3(3.0)) * amount;
          diffuseColor.rgb *= 1.0 - min(amount * 1.5, 0.7);
        }` : ""}`);
  };
  mat.customProgramCacheKey = () => `floor:${strength}:${wet}`;
}

const floorMaterials = new Map();
export function floorMaterial(name) {
  const hit = floorMaterials.get(name);
  if (hit) return hit;
  const def = FLOORS[name] ?? FLOORS.lobbyMarble;
  const map = canvasTexture(`floor:${name}`, def.res, def.res, def.draw, { repeat: true });
  const mat = new MeshStandardMaterial({ map, vertexColors: true, metalness: 0, ...def.mat });
  finishFloor(mat, def.mirror, name === "asphalt");
  mat.name = `floor-${name}`;
  floorMaterials.set(name, mat);
  return mat;
}
/** True when the floor shows a reflection. */
export const floorShines = (name) => Boolean(FLOORS[name]?.mirror);
export const floorPeriod = (name) => (FLOORS[name] ?? FLOORS.lobbyMarble).period;

// ─── Walls ─────────────────────────────────────────────────────────────────

/** Panelled wall face: `body` above a wainscot, brass rails between. */
function panelled({ body, pattern, wains, wainsDark, rail = PAL.gold, split = 0.38 }) {
  return (ctx, w, h) => {
    ctx.fillStyle = css(body); ctx.fillRect(0, 0, w, h);
    pattern?.(ctx, w, h * (1 - split));
    const y0 = h * (1 - split);
    ctx.fillStyle = css(wains); ctx.fillRect(0, y0, w, h - y0);
    for (let i = 0; i < 2; i += 1) {
      const px = (i + 0.09) * (w / 2); const pw = (w / 2) * 0.82;
      const py = y0 + (h - y0) * 0.18; const ph = (h - y0) * 0.58;
      ctx.fillStyle = css(wainsDark); ctx.fillRect(px, py, pw, ph);
      ctx.strokeStyle = css(rail, 0.6); ctx.lineWidth = 3; ctx.strokeRect(px + 8, py + 8, pw - 16, ph - 16);
      ctx.fillStyle = "rgba(255,230,190,0.08)"; ctx.fillRect(px, py, pw, 5);
    }
    const band = (y, t) => {
      const g = ctx.createLinearGradient(0, y, 0, y + t);
      g.addColorStop(0, css(PAL.goldDeep)); g.addColorStop(0.35, css(PAL.goldLight)); g.addColorStop(1, css(PAL.goldDeep));
      ctx.fillStyle = g; ctx.fillRect(0, y, w, t);
    };
    band(y0 - 6, 12); band(0, 16); band(h - 12, 12);
    ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(0, 16, w, 8);
  };
}

function damask(color, alpha = 0.5) {
  return (ctx, w, h) => {
    const step = w / 4;
    for (let r = -1; r < h / step + 1; r += 1) {
      for (let c = -1; c < 5; c += 1) {
        ctx.save(); ctx.translate((c + (r % 2 ? 0.5 : 0)) * step, r * step * 0.8 + step * 0.4);
        ctx.fillStyle = css(color, alpha);
        for (let k = 0; k < 6; k += 1) {
          ctx.rotate(TAU / 6); ctx.beginPath(); ctx.ellipse(0, -step * 0.17, step * 0.06, step * 0.15, 0, 0, TAU); ctx.fill();
        }
        ctx.beginPath(); ctx.arc(0, 0, step * 0.05, 0, TAU); ctx.fill();
        ctx.restore();
      }
    }
  };
}

const vgrad = (top, bottom) => (ctx, w, h) => {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, css(top)); g.addColorStop(1, css(bottom));
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
};

export const WALLS = {
  casino: { cap: 0x1a0e18, mat: { roughness: 0.55 }, draw: panelled({ body: 0x3c1530, pattern: damask(0x6a2a4a, 0.55), wains: 0x4e2a1c, wainsDark: 0x371a12 }) },
  marble: {
    cap: 0x5a4632, mat: { roughness: 0.3, envMapIntensity: 0.7 },
    draw: panelled({
      body: 0xd9c6a4, wains: 0xb08e62, wainsDark: 0x9a7850,
      pattern: (ctx, w, h) => {
        marble(ctx, w, Math.ceil(h), { base: 0xdccbad, vein: 0xb99c74, seed: 131, scale: 3 });
        ctx.strokeStyle = css(0xa07c4c, 0.7); ctx.lineWidth = 4;
        ctx.strokeRect(24, 40, w / 2 - 48, h - 74); ctx.strokeRect(w / 2 + 24, 40, w / 2 - 48, h - 74);
      },
    }),
  },
  wood: { cap: 0x1c0f0a, mat: { roughness: 0.4, envMapIntensity: 0.8 }, draw: panelled({
    body: 0x4a2a1a, wains: 0x3a1e12, wainsDark: 0x28140c,
    pattern: (ctx, w, h) => { ctx.save(); ctx.translate(w, 0); ctx.rotate(Math.PI / 2); planks(ctx, h, w, { tones: [0x5a3420, 0x4e2c1a, 0x633a24], rows: 8, seed: 133 }); ctx.restore(); },
  }) },
  hotel: { cap: 0x141a28, mat: { roughness: 0.7 }, draw: panelled({ body: 0x405672, pattern: damask(0x5c7694, 0.5), wains: 0xcdbb9c, wainsDark: 0xb7a27f }) },
  club: {
    cap: 0x12061c, mat: { roughness: 0.6 },
    draw(ctx, w, h) {
      vgrad(0x3a1050, 0x1a0628)(ctx, w, h);
      const s = w / 6;
      for (let r = 0; r < h / s + 1; r += 1) {
        for (let c = 0; c < 7; c += 1) {
          const x = (c + (r % 2 ? 0.5 : 0)) * s; const y = r * s * 0.86;
          const g = ctx.createRadialGradient(x, y - s * 0.2, 0, x, y, s * 0.62);
          g.addColorStop(0, "rgba(210,90,190,0.5)"); g.addColorStop(1, "rgba(20,0,30,0.35)");
          ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y - s * 0.6); ctx.lineTo(x + s * 0.5, y); ctx.lineTo(x, y + s * 0.6); ctx.lineTo(x - s * 0.5, y); ctx.fill();
          ctx.fillStyle = css(PAL.goldLight); ctx.beginPath(); ctx.arc(x + s * 0.5, y, 4, 0, TAU); ctx.fill();
        }
      }
    },
  },
  stucco: {
    cap: 0x8a6a44, mat: { roughness: 0.9 },
    draw(ctx, w, h) {
      const a = rgb(0xcaa06a); const b = rgb(0xe2bd86);
      paintPixels(ctx, w, h, (u, v) => mix3(a, b, fbm(u * 6, v * 6, { octaves: 4, period: 6, seed: 141 })));
      ctx.fillStyle = "rgba(120,74,36,0.55)"; ctx.fillRect(0, h * 0.86, w, h * 0.14);
      for (let i = 0; i < 2; i += 1) {
        const cx = (i + 0.5) * (w / 2);
        ctx.fillStyle = "rgba(92,52,30,0.5)"; ctx.beginPath(); ctx.moveTo(cx - 74, h * 0.82); ctx.lineTo(cx - 74, h * 0.4);
        ctx.quadraticCurveTo(cx, h * 0.16, cx + 74, h * 0.4); ctx.lineTo(cx + 74, h * 0.82); ctx.fill();
        ctx.strokeStyle = css(0xf2d8a8, 0.8); ctx.lineWidth = 6; ctx.stroke();
      }
    },
  },
  /** Garden wall round the pools: carved panels in pale grey stone under a plain coping. */
  poolStone: {
    cap: 0xc9bfa6, mat: { roughness: 0.92 },
    draw(ctx, w, h) {
      const a = rgb(0x9d937e); const b = rgb(0xcfc5ac);
      paintPixels(ctx, w, h, (u, v) => mix3(a, b, 0.15 + fbm(u * 6, v * 6, { octaves: 4, period: 6, seed: 143 }) * 0.8 - v * 0.16));
      ctx.fillStyle = "rgba(84,74,58,0.35)"; ctx.fillRect(0, h * 0.88, w, h * 0.12); ctx.fillStyle = "rgba(70,62,48,0.5)"; ctx.fillRect(0, h * 0.875, w, 3);
      for (let i = 0; i < 4; i += 1) {
        const x = (i + 0.14) * (w / 4); const s = w * 0.18; const y = h * 0.24; const t = h * 0.5;
        ctx.fillStyle = "rgba(78,70,56,0.42)"; ctx.fillRect(x, y, s, t); ctx.fillStyle = "rgba(244,236,214,0.5)"; ctx.fillRect(x, y + t, s, 4); ctx.fillRect(x + s, y, 3, t);
        ctx.fillStyle = css(0xc2b89f); ctx.fillRect(x + s * 0.14, y + t * 0.16, s * 0.72, t * 0.68); ctx.strokeStyle = "rgba(78,70,56,0.55)"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(x + s * 0.14, y + t * 0.84); ctx.lineTo(x + s * 0.5, y + t * 0.24); ctx.lineTo(x + s * 0.86, y + t * 0.84); ctx.stroke(); ctx.beginPath(); ctx.arc(x + s * 0.5, y + t * 0.6, s * 0.11, 0, TAU); ctx.stroke();
        ctx.fillStyle = "rgba(78,70,56,0.4)"; ctx.fillRect(x + s * 1.17, y - 6, 4, t + 12);
      }
    },
  },
  hedge: {
    cap: 0x1c4a2c, mat: { roughness: 0.95 },
    draw(ctx, w, h) {
      ctx.fillStyle = css(0x163c24); ctx.fillRect(0, 0, w, h);
      const rand = seeded(151);
      for (let i = 0; i < 1500; i += 1) {
        const c = [0x1f5530, 0x2b6e3c, 0x3f8a4a, 0x18432a, 0x57a056][Math.floor(rand() * 5)];
        wrapDraw(w, h, rand() * w, rand() * h, 16, ctx, (k) => { k.rotate(rand() * TAU); k.fillStyle = css(c, 0.9); k.beginPath(); k.ellipse(0, 0, 13, 6, 0, 0, TAU); k.fill(); });
      }
    },
  },
  reef: {
    cap: 0x081826, mat: { roughness: 0.55 },
    draw(ctx, w, h) {
      const a = rgb(0x0a2236); const b = rgb(0x2a6a7a);
      paintPixels(ctx, w, h, (u, v) => {
        const n = fbm(u * 5, v * 5, { octaves: 5, period: 5, seed: 161 });
        return mix3(a, b, Math.max(0, n * 1.5 - 0.35) * (0.6 + v * 0.5));
      });
    },
  },
  spa: {
    cap: 0x3c4a42, mat: { roughness: 0.6 },
    draw(ctx, w, h) {
      ctx.save(); ctx.translate(w, 0); ctx.rotate(Math.PI / 2);
      planks(ctx, h, w, { tones: [0xb08c58, 0xbf9a64, 0xa27e4c], rows: 16, gap: 0x4a3620, seed: 171 }); ctx.restore();
      ctx.fillStyle = css(0x55635a); ctx.fillRect(0, h * 0.78, w, h * 0.22);
    },
  },
  service: {
    cap: 0x2a282e, mat: { roughness: 0.75 },
    draw(ctx, w, h) {
      ctx.fillStyle = css(0x8f9296); ctx.fillRect(0, 0, w, h);
      const n = 8; const s = w / n;
      for (let r = 0; r < h / (s * 0.5); r += 1) {
        for (let c = -1; c < n; c += 1) {
          const v = 140 + hash2(c, r, 3) * 20;
          ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`; ctx.fillRect((c + (r % 2 ? 0.5 : 0)) * s + 1.5, r * s * 0.5 + 1.5, s - 3, s * 0.5 - 3);
        }
      }
      ctx.fillStyle = css(0xd9a13a); ctx.fillRect(0, h * 0.62, w, 14); ctx.fillStyle = css(0x3c4a5a); ctx.fillRect(0, h * 0.65, w, h * 0.35);
    },
  },
  nightclub: { cap: 0x0a0812, mat: { roughness: 0.35 }, draw(ctx, w, h) {
    vgrad(0x1c1430, 0x0a0614)(ctx, w, h);
    for (let i = 0; i < 16; i += 1) { ctx.fillStyle = css([0xe0409a, 0x4c8ce0, 0xffa25e][i % 3], 0.16); ctx.fillRect((i / 16) * w, 0, 3, h); }
    ctx.fillStyle = css(0xe0409a, 0.7); ctx.fillRect(0, h * 0.93, w, 5);
  } },
  ice: { cap: 0xbfe8f6, mat: { roughness: 0.12, envMapIntensity: 1.5 }, draw(ctx, w, h) {
    marble(ctx, w, h, { base: 0x9fd2ea, vein: 0xeafcff, accent: 0x4f93bd, seed: 181, scale: 4, sharp: 14, cloud: 0.8 });
    ctx.strokeStyle = "rgba(240,255,255,0.6)"; ctx.lineWidth = 4;
    for (let r = 0; r < 5; r += 1) { ctx.beginPath(); ctx.moveTo(0, (r * h) / 5); ctx.lineTo(w, (r * h) / 5); ctx.stroke(); }
  } },
};

const wallMaterials = new Map();
export function wallMaterial(name) {
  const hit = wallMaterials.get(name);
  if (hit) return hit;
  const def = WALLS[name] ?? WALLS.casino;
  const map = canvasTexture(`wall:${name}`, 512, 640, def.draw, { repeat: true });
  const mat = litMaterial({ map, vertexColors: true, metalness: 0, ...def.mat }, { cut: "close" });
  mat.name = `wall-${name}`;
  wallMaterials.set(name, mat);
  return mat;
}
export const wallCap = (name) => (WALLS[name] ?? WALLS.casino).cap;

// ─── Above the cove ────────────────────────────────────────────────────────

/** Four tiles of wall above the light cove: tall, dim and lit from below. */
const pilasters = (ctx, w, h, { stone, line, n = 2 }) => {
  for (let i = 0; i < n; i += 1) {
    const x = (i / n) * w; const pw = w * 0.055;
    for (const px of [x - pw, x + w]) {
      const g = ctx.createLinearGradient(px, 0, px + pw * 2, 0);
      g.addColorStop(0, css(stone, 1)); g.addColorStop(0.35, css(line, 0.55)); g.addColorStop(1, css(stone, 1));
      ctx.fillStyle = css(stone); ctx.fillRect(px, 0, pw * 2, h);
      ctx.fillStyle = g; ctx.fillRect(px, 0, pw * 2, h);
      ctx.fillStyle = css(line, 0.9); ctx.fillRect(px - 5, h * 0.05, pw * 2 + 10, 9); ctx.fillRect(px - 5, h * 0.95, pw * 2 + 10, 9);
      ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 3;
      for (const k of [0.55, 1, 1.45]) { ctx.beginPath(); ctx.moveTo(px + pw * k, h * 0.09); ctx.lineTo(px + pw * k, h * 0.93); ctx.stroke(); }
    }
  }
};
/** Arched niches with a glowing lattice behind. */
const arches = ({ body, stone, line, glow, glowTo }) => (ctx, w, h) => {
  ctx.fillStyle = css(body); ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 2; i += 1) {
    const cx = (i + 0.5) * (w / 2); const r = w * 0.155; const top = h * 0.3; const foot = h * 0.9;
    const path = (k) => { ctx.beginPath(); ctx.moveTo(cx - r * k, foot); ctx.lineTo(cx - r * k, top); ctx.arc(cx, top, r * k, Math.PI, 0); ctx.lineTo(cx + r * k, foot); ctx.closePath(); };
    path(1.12); ctx.fillStyle = css(line); ctx.fill();
    path(1); ctx.save(); ctx.clip();
    const g = ctx.createLinearGradient(0, foot, 0, top - r); g.addColorStop(0, css(glow)); g.addColorStop(1, css(glowTo));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = css(body, 0.92); ctx.lineWidth = 5;
    for (let k = -8; k < 16; k += 1) {
      ctx.beginPath(); ctx.moveTo(cx - r + k * 26, 0); ctx.lineTo(cx - r + k * 26 + h * 0.6, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + r - k * 26, 0); ctx.lineTo(cx + r - k * 26 - h * 0.6, h); ctx.stroke();
    }
    ctx.restore();
  }
  pilasters(ctx, w, h, { stone, line });
};
/** Raised panels, plain or book-matched. */
const panels = ({ body, inset, line, stone = null, rows = 2, cols = 4 }) => (ctx, w, h) => {
  ctx.fillStyle = css(body); ctx.fillRect(0, 0, w, h);
  const cw = w / cols; const ch = h / rows;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const x = c * cw + cw * 0.12; const y = r * ch + ch * 0.1; const pw = cw * 0.76; const ph = ch * 0.8;
      const g = ctx.createLinearGradient(0, y + ph, 0, y); g.addColorStop(0, css(inset)); g.addColorStop(1, css(body));
      ctx.fillStyle = g; ctx.fillRect(x, y, pw, ph);
      ctx.strokeStyle = css(line, 0.75); ctx.lineWidth = 5; ctx.strokeRect(x, y, pw, ph);
      ctx.strokeStyle = "rgba(0,0,0,0.3)"; ctx.lineWidth = 3; ctx.strokeRect(x + 14, y + 14, pw - 28, ph - 28);
    }
  }
  if (stone != null) pilasters(ctx, w, h, { stone, line });
};
/** Upright slats with shadow between, over a dark back. */
const slats = ({ tones, back, n = 28, line = null }) => (ctx, w, h) => {
  ctx.fillStyle = css(back); ctx.fillRect(0, 0, w, h);
  const s = w / n;
  for (let i = 0; i < n; i += 1) {
    const g = ctx.createLinearGradient(i * s, 0, (i + 0.72) * s, 0); const t = tones[Math.floor(hash2(i, 3, 7) * tones.length)];
    g.addColorStop(0, css(t)); g.addColorStop(0.3, css(t)); g.addColorStop(1, css(back));
    ctx.fillStyle = g; ctx.fillRect(i * s, 0, s * 0.72, h);
  }
  if (line != null) { ctx.fillStyle = css(line); for (const y of [0.33, 0.66]) ctx.fillRect(0, h * y, w, 7); }
};
/** Painted block, ducts and conduit: nobody was meant to look up here. */
const ducts = (ctx, w, h) => {
  WALLS.service.draw(ctx, w, h);
  ctx.fillStyle = "rgba(20,22,28,0.55)"; ctx.fillRect(0, 0, w, h);
  const pipe = (y, t, c) => { const g = ctx.createLinearGradient(0, y, 0, y + t); g.addColorStop(0, css(c)); g.addColorStop(0.3, "#dfe4ea"); g.addColorStop(1, "#1c1e24"); ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(0, y + t, w, 10); ctx.fillStyle = g; ctx.fillRect(0, y, w, t); };
  pipe(h * 0.18, h * 0.24, 0x8a9098); pipe(h * 0.56, 22, 0xb33a34); pipe(h * 0.68, 16, 0x3a6aa0); pipe(h * 0.78, 16, 0xd9a13a);
  ctx.fillStyle = "rgba(20,22,28,0.8)"; for (let i = 0; i < 4; i += 1) ctx.fillRect((i / 4) * w, h * 0.16, 7, h * 0.28);
};

export const UPPERS = {
  casino: arches({ body: 0x2e1126, stone: 0x4a2030, line: 0xc8934a, glow: 0xffb45a, glowTo: 0x8a2c3c }),
  marble: panels({ body: 0xc8b28c, inset: 0xe4d3b2, line: 0xb08444, stone: 0xd8c6a2, rows: 1, cols: 2 }),
  wood: panels({ body: 0x3a2014, inset: 0x5c3622, line: 0xa06f3e, rows: 2, cols: 4 }),
  hotel: panels({ body: 0x33465e, inset: 0x4c6480, line: 0xc8a468, rows: 1, cols: 4 }),
  club: (ctx, w, h) => { WALLS.club.draw(ctx, w, h); ctx.fillStyle = "rgba(10,2,20,0.25)"; ctx.fillRect(0, 0, w, h); },
  nightclub: slats({ tones: [0x2a2040, 0x241a38, 0x342850], back: 0x07050e, n: 32, line: 0x5a3aa0 }),
  spa: slats({ tones: [0xb08c58, 0xbf9a64, 0x9a7846], back: 0x2a2418, n: 30 }),
  service: ducts,
  reef: (ctx, w, h) => WALLS.reef.draw(ctx, w, h),
  ice: (ctx, w, h) => WALLS.ice.draw(ctx, w, h),
  poolStone: (ctx, w, h) => WALLS.poolStone.draw(ctx, w, h),
  stucco: (ctx, w, h) => { const a = rgb(0xcaa06a); const b = rgb(0xe2bd86); paintPixels(ctx, w, h, (u, v) => mix3(a, b, fbm(u * 6, v * 6, { octaves: 4, period: 6, seed: 141 }))); },
};

const upperMaterials = new Map();
/** The wall above the cove. `name` as in WALLS. */
export function upperMaterial(name) {
  const hit = upperMaterials.get(name);
  if (hit) return hit;
  const draw = UPPERS[name] ?? UPPERS.wood;
  const map = canvasTexture(`upper:${name}`, 1024, 768, draw, { repeat: true });
  const mat = litMaterial({ map, vertexColors: true, metalness: 0, roughness: 0.7 }, { cut: "close" });
  mat.name = `upper-${name}`;
  upperMaterials.set(name, mat);
  return mat;
}

/** Light washing over a wall from the cove: `up` 1 at the lamp, 0 where it dies. */
let washMat = null;
export function washMaterial() {
  washMat ??= new ShaderMaterial({
    uniforms: { uGlow: SHARED.uGlow },
    vertexShader: "attribute vec3 color; attribute float reach; varying vec3 vC; varying float vR; varying vec3 vW; void main() { vC = color; vR = reach; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform float uGlow; varying vec3 vC; varying float vR; varying vec3 vW;
      void main() {
        // Lamps sit a tile and a half apart, so the wash falls in scallops.
        float lamp = 0.5 + 0.5 * cos((vW.x + vW.z) * 4.18879);
        float a = pow(vR, 2.2) + pow(vR, 1.2) * lamp * 0.45;
        gl_FragColor = vec4(vC * a * uGlow, 1.0);
      }`,
    transparent: true, depthWrite: false, blending: AdditiveBlending,
  });
  washMat.name = "wall-wash";
  return washMat;
}

// ─── Water ─────────────────────────────────────────────────────────────────

export function waterMaterial({ shallow = 0x3fd0cc, deep = 0x0b4a78, glint = 0xfff0cf, opacity = 0.86, glow = 0.5, foam = 0.55, sea = null, swell = 1 } = {}) {
  const { uniforms, glsl } = stillWater(sea);
  return new ShaderMaterial({
    transparent: true, side: DoubleSide, fog: false,
    uniforms: {
      ...uniforms, uCalm: SHARED.uCalm, uSwell: { value: swell },
      uFoam: { value: foam }, uTime: SHARED.uTime, uShallow: { value: new Color(shallow) }, uDeep: { value: new Color(deep) },
      uGlint: { value: new Color(glint) }, uOpacity: { value: opacity }, uGlow: { value: glow },
      uSun: { value: new Vector3(0.45, 0.6, -0.65).normalize() },
    },
    // The same surface the floats and swimmers ride: see surf.js.
    vertexShader: `attribute float shore; varying vec3 vW; varying float vShore; uniform float uTime, uCalm, uSwell; ${glsl}
      void main() {
        vShore = shore; vec4 w = modelMatrix * vec4(position, 1.0);
        w.y += surfaceAt(w.xz, uTime * mix(1.0, 0.3, uCalm)) * uSwell;
        vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `uniform float uTime, uCalm, uOpacity, uGlow, uFoam; uniform vec3 uShallow, uDeep, uGlint, uSun; ${glsl}
      varying vec3 vW; varying float vShore;
      vec2 h2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
      float cell(vec2 p) {
        vec2 i = floor(p), f = fract(p); float a = 1.0, b = 1.0;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
          vec2 g = vec2(float(x), float(y)); vec2 o = 0.5 + 0.42 * sin(uTime * 0.7 + 6.283 * h2(i + g));
          float d = length(g + o - f); if (d < a) { b = a; a = d; } else if (d < b) b = d;
        }
        return b - a;
      }
      void main() {
        vec2 p = vW.xz;
        vec2 warp = vec2(sin(p.y * 1.1 + uTime * 0.5), cos(p.x * 1.2 + uTime * 0.45)) * 0.18;
        // Light through water gathers and spreads: the net is a hair here and a band there, never one width.
        float gather = 0.5 + 0.25 * sin(p.x * 1.7 + p.y * 0.6 + uTime * 0.31) + 0.25 * sin(p.y * 2.1 - p.x * 0.9 - uTime * 0.23);
        float c1 = (1.0 - smoothstep(0.0, 0.05 + 0.13 * gather, cell(p * 0.95 + warp))) * (0.45 + 0.55 * gather);
        float c2 = 1.0 - smoothstep(0.0, 0.22, cell(p * 1.9 - warp + 7.0));
        float caustic = c1 * 0.6 + c2 * 0.25;
        // Ripples cross at odd angles; the swell and the rings under them come from the surface itself.
        float t = uTime * mix(1.0, 0.3, uCalm), here = surfaceAt(p, t);
        vec2 slope = vec2(surfaceAt(p + vec2(0.05, 0.0), t) - here, surfaceAt(p + vec2(0.0, 0.05), t) - here) * -20.0;
        slope += vec2(0.8, 0.6) * sin(dot(p, vec2(3.1, 2.2)) + t * 1.9) * 0.05 + vec2(-0.5, 0.87) * sin(dot(p, vec2(-2.7, 4.4)) + t * 2.3) * 0.05 + vec2(0.95, -0.3) * sin(dot(p, vec2(6.3, -1.9)) - t * 2.7 + sin(p.y * 1.3) * 1.2) * 0.04;
        vec3 n = normalize(vec3(slope.x, 1.0, slope.y));
        vec3 v = normalize(cameraPosition - vW);
        float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
        float spec = pow(max(dot(reflect(-uSun, n), v), 0.0), 90.0);
        float shore = smoothstep(0.0, 1.0, vShore);
        vec3 col = mix(uDeep, uShallow, shore * 0.8 + 0.12);
        col += uShallow * caustic * (0.28 + uGlow * 0.4);
        col = mix(col, uGlint * vec3(0.95, 0.62, 0.55), fres * 0.45);
        // Steep ripples throw the sun every way at once, so they sparkle less, not more.
        col += uGlint * spec * 1.6 / (1.0 + dot(slope, slope) * 9.0);
        float foam = smoothstep(0.86, 0.99, shore + c2 * 0.09 + sin(uTime * 0.9 + p.x + p.y) * 0.03);
        col = mix(col, vec3(0.95, 1.0, 0.98), max(foam * uFoam, whiteAt(p, clamp(c2 * 0.7 + c1 * 0.6 + 0.2, 0.0, 1.0)) * 0.9));
        gl_FragColor = vec4(col, mix(uOpacity, 0.96, fres));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
