/**
 * One tile of water, painted once and repeated everywhere: how the surface leans
 * across and along, the lace that bubbles make, and soft cloud. Plain numbers, so
 * WebGL and the flat painters use the same water.
 */
import { hash2 } from "../gfx/hash.js";

export const TILE = 192;
const CELLS = 9;

const ease = (k) => k * k * (3 - 2 * k);
const wrap = (v, n) => ((v % n) + n) % n;

function cloudAt(x, y) {
  let sum = 0; let amp = 0.5; let freq = 5;
  for (let i = 0; i < 5; i += 1) {
    const u = x * freq; const v = y * freq; const a = Math.floor(u); const b = Math.floor(v); const fx = ease(u - a); const fy = ease(v - b);
    const at = (i2, j2) => hash2(wrap(a + i2, freq), wrap(b + j2, freq), 3 + i * 17);
    sum += amp * ((at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy);
    amp *= 0.5; freq *= 2;
  }
  return sum / (1 - 0.5 ** 5);
}

let bytes = null;
/** RGBA bytes, TILE by TILE: slope across, slope along (128 is level), lace, cloud. */
export function waterTile() {
  if (bytes) return bytes;
  const n = TILE;
  const cloud = new Float32Array(n * n);
  for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) cloud[y * n + x] = cloudAt(x / n, y / n);
  const dots = Array.from({ length: CELLS * CELLS }, (_, i) => [0.15 + 0.7 * hash2(i % CELLS, Math.floor(i / CELLS), 5), 0.15 + 0.7 * hash2(i % CELLS, Math.floor(i / CELLS), 9)]);
  const out = new Uint8ClampedArray(n * n * 4);
  for (let y = 0; y < n; y += 1) {
    for (let x = 0; x < n; x += 1) {
      const u = (x / n) * CELLS; const v = (y / n) * CELLS;
      let a = 9; let b = 9;
      for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) {
        const cx = Math.floor(u) + i; const cy = Math.floor(v) + j;
        const dot = dots[wrap(cy, CELLS) * CELLS + wrap(cx, CELLS)];
        const d = Math.hypot(cx + dot[0] - u, cy + dot[1] - v);
        if (d < a) { b = a; a = d; } else if (d < b) b = d;
      }
      const o = (y * n + x) * 4;
      const at = (dx, dy) => cloud[wrap(y + dy, n) * n + wrap(x + dx, n)];
      out[o] = 128 + (at(1, 0) - at(-1, 0)) * 1150;
      out[o + 1] = 128 + (at(0, 1) - at(0, -1)) * 1150;
      out[o + 2] = 255 * (1 - Math.min(1, (b - a) * 1.6));
      out[o + 3] = (at(0, 0) - 0.2) * 425;
    }
  }
  bytes = out;
  return out;
}
