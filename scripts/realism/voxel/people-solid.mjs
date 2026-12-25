/**
 * People of cubes as solids, for checks without a browser: which cells of each piece are full, and where they are in a pose.
 *   const solid = solids(bytes, 1)            pieces of a level: { name, bone, cell, frame, origin, low, size, full, count }
 *   placed(piece, rig matrix)                 -> { inside(x, y, z, deep), points }
 */
import { parseVox } from "../../../docs/js/gfx/voxel/vox-file.js";

/** @param {ArrayBuffer} bytes unpacked @param {number} level */
export function solids(bytes, level) {
  const { header, plane, u, v, w, h } = parseVox(bytes); const out = []; let i = 0;
  for (const part of header.parts) {
    const count = part.n.reduce((a, b) => a + b, 0); const from = i; i += count; if (part.level !== level) continue;
    // Faces toward -x open a row of full cells, faces toward +x close it.
    const [nx, mx] = [from + part.n[0], from + part.n[0] + part.n[1]]; let low = [Infinity, Infinity, Infinity]; let high = [-Infinity, -Infinity, -Infinity]; const see = (x, y, z) => { low = [Math.min(low[0], x), Math.min(low[1], y), Math.min(low[2], z)]; high = [Math.max(high[0], x), Math.max(high[1], y), Math.max(high[2], z)]; };
    for (let r = from; r < mx; r += 1) { see(plane[r], v[r], u[r]); see(plane[r], v[r] + h[r] - 1, u[r] + w[r] - 1); } const size = high.map((a, k) => a - low[k] + 1); const full = new Uint8Array(size[0] * size[1] * size[2]); const spot = (x, y, z) => x - low[0] + size[0] * (y - low[1] + size[1] * (z - low[2])); const ends = new Uint8Array(full.length);
    for (let r = from; r < mx; r += 1) for (let a = 0; a < h[r]; a += 1) for (let b = 0; b < w[r]; b += 1) ends[spot(plane[r], v[r] + a, u[r] + b)] |= r < nx ? 2 : 1;
    let many = 0; for (let z = 0; z < size[2]; z += 1) for (let y = 0; y < size[1]; y += 1) { let on = false; for (let x = 0; x < size[0]; x += 1) { const k = x + size[0] * (y + size[1] * z); if (ends[k] & 1) on = true; if (on) { full[k] = 1; many += 1; } if (ends[k] & 2) on = false; } }
    const at = low.map((a, k) => a * part.cell + part.at[k]); const deep = depths(full, size); out.push({ ...part, low: at, size, full, deep, count: many });
  }
  return out;
}

/** How many cells deep each full cell lies: 1 at the surface. */
function depths(full, [a, b, c]) {
  const out = Uint8Array.from(full); let left = true; for (let d = 1; left && d < 12; d += 1) { left = false; for (let z = 0; z < c; z += 1) for (let y = 0; y < b; y += 1) for (let x = 0; x < a; x += 1) { const i = x + a * (y + b * z); if (out[i] !== d) continue; const at = (p, q, r) => (p < 0 || q < 0 || r < 0 || p >= a || q >= b || r >= c ? 0 : out[p + a * (q + b * r)]); if (at(x - 1, y, z) >= d && at(x + 1, y, z) >= d && at(x, y - 1, z) >= d && at(x, y + 1, z) >= d && at(x, y, z - 1) >= d && at(x, y, z + 1) >= d) { out[i] = d + 1; left = true; } } }
  return out;
}

/** The middles of its outer cells in the space of the piece: x y z x y z … */
export function shell(piece) {
  if (piece.shell) return piece.shell; const list = []; const [a, b, c] = piece.size; for (let z = 0; z < c; z += 1) for (let y = 0; y < b; y += 1) for (let x = 0; x < a; x += 1) if (piece.deep[x + a * (y + b * z)] === 1) list.push(piece.low[0] + (x + 0.5) * piece.cell, piece.low[1] + (y + 0.5) * piece.cell, piece.low[2] + (z + 0.5) * piece.cell); return (piece.shell = Float32Array.from(list));
}

/** A place of the piece's own space in the body's. @param {ArrayLike<number>} m sixteen numbers, by columns */
export const put = (m, x, y, z, out) => { out[0] = m[0] * x + m[4] * y + m[8] * z + m[12]; out[1] = m[1] * x + m[5] * y + m[9] * z + m[13]; out[2] = m[2] * x + m[6] * y + m[10] * z + m[14]; return out; };

/** Backwards. */
export function undo(m) {
  const [a, b, c, , d, e, f, , g, h, i] = m; const A = e * i - f * h; const B = c * h - b * i; const C = b * f - c * e; const D = a * A + d * B + g * C; if (!D) return null; const k = 1 / D; const o = [A * k, B * k, C * k, 0, (f * g - d * i) * k, (a * i - c * g) * k, (c * d - a * f) * k, 0, (d * h - e * g) * k, (b * g - a * h) * k, (a * e - b * d) * k, 0, 0, 0, 0, 1];
  for (let r = 0; r < 3; r += 1) o[12 + r] = -(o[r] * m[12] + o[4 + r] * m[13] + o[8 + r] * m[14]); return o;
}

/** How deep a place of the piece's own space lies in it, in cells; 0 outside. */
export function depth(piece, x, y, z) { const { low, cell, size: [a, b, c], deep } = piece; const i = Math.floor((x - low[0]) / cell); const j = Math.floor((y - low[1]) / cell); const k = Math.floor((z - low[2]) / cell); return i < 0 || j < 0 || k < 0 || i >= a || j >= b || k >= c ? 0 : deep[i + a * (j + b * k)]; }
