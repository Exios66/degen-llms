/**
 * People of cubes as solids, for checks without a browser: which cells of each piece are full, and where they are in a pose.
 *   const solid = solids(bytes, 1)            pieces of a level, an arm, a leg, a skirt whole: { name, bone, mix, cell, frame, origin, low, size, full, count, open: rows of cubes that do not end }
 *   bend(piece, slots, matrices, y)           the matrix that a height of a piece goes with: `mix` says between which two slots it lies
 *   put(matrix, x, y, z, out), undo(matrix)   from the space of a piece into that of the body and back; matrices are those of the frame, one a slot
 *   depth(piece, x, y, z)                     how many cells deep a place lies in it
 *   contacts(person, pieces)                  what a person does at this moment that no body can, in metres: see there
 */
import { parseVox } from "../../../../docs/js/gfx/voxel/vox-file.js";

/** @param {ArrayBuffer} bytes unpacked @param {number} level */
export function solids(bytes, level) {
  const { header, plane, u, v, w, h } = parseVox(bytes); const out = []; const whole = new Map(); let i = 0;
  // What bends is cut across: its slices are one piece here.
  for (const part of header.parts) { const count = part.n.reduce((a, b) => a + b, 0); const from = i; i += count; if (part.level !== level || !count) continue; if (!whole.has(part.name)) whole.set(part.name, { part, slices: [] }); const { slices, part: { at, cell } } = whole.get(part.name); slices.push({ nx: from + part.n[0], mx: from + part.n[0] + part.n[1], from, d: part.at.map((x, k) => Math.round((x - at[k]) / cell)) }); }
  for (const { part, slices } of whole.values()) {
    // Faces toward -x open a row of full cells, faces toward +x close it.
    let low = [Infinity, Infinity, Infinity]; let high = [-Infinity, -Infinity, -Infinity]; const see = (x, y, z) => { low = [Math.min(low[0], x), Math.min(low[1], y), Math.min(low[2], z)]; high = [Math.max(high[0], x), Math.max(high[1], y), Math.max(high[2], z)]; };
    for (const { from, mx, d } of slices) for (let r = from; r < mx; r += 1) { see(plane[r] + d[0], v[r] + d[1], u[r] + d[2]); see(plane[r] + d[0], v[r] + h[r] - 1 + d[1], u[r] + w[r] - 1 + d[2]); } const size = high.map((a, k) => a - low[k] + 1); const full = new Uint8Array(size[0] * size[1] * size[2]); const spot = (x, y, z) => x - low[0] + size[0] * (y - low[1] + size[1] * (z - low[2])); const ends = new Uint8Array(full.length);
    for (const { from, nx, mx, d } of slices) for (let r = from; r < mx; r += 1) for (let a = 0; a < h[r]; a += 1) for (let b = 0; b < w[r]; b += 1) ends[spot(plane[r] + d[0], v[r] + a + d[1], u[r] + b + d[2])] |= r < nx ? 2 : 1;
    let many = 0; let open = 0; for (let z = 0; z < size[2]; z += 1) for (let y = 0; y < size[1]; y += 1) { let on = false; for (let x = 0; x < size[0]; x += 1) { const k = x + size[0] * (y + size[1] * z); if (ends[k] & 1) { if (on) open += 1; on = true; } if (on) { full[k] = 1; many += 1; } if (ends[k] & 2) { if (!on) open += 1; on = false; } } if (on) open += 1; }
    const at = low.map((a, k) => a * part.cell + part.at[k]); const deep = depths(full, size); out.push({ ...part, low: at, size, full, deep, count: many, open });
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

/** The matrix of a height: of one slot, or of two mixed. */
export function bend(piece, slot, mats, y) {
  const of = (name) => mats.subarray(slot[name] * 16, slot[name] * 16 + 16); const { mix } = piece; if (!mix) return of(piece.name); let k = 0; while (k < mix.length - 1 && y < mix[k + 1][0]) k += 1; const A = of(mix[k][1]); if (k === mix.length - 1 || y >= mix[k][0]) return A;
  const B = of(mix[k + 1][1]); const s = (mix[k][0] - y) / (mix[k][0] - mix[k + 1][0]); return A.map((v, i) => v + (B[i] - v) * s);
}

const TRUNK = ["hips", "mid", "neck", "head"]; const JOINTS = [["arm", "mid", "arm", 0.03], ["fore", "arm", "arm", 0.02], ["hand", "arm", "", 0.016], ["thigh", "hips", "thigh", 0.035], ["shin", "thigh", "thigh", 0.025], ["foot", "thigh", "foot", 0.016]];
const BALL = []; for (let x = -1; x <= 1; x += 0.5) for (let y = -1; y <= 1; y += 0.5) for (let z = -1; z <= 1; z += 0.5) if (Math.hypot(x, y, z) < 1.01) BALL.push([x, y, z]);
/** Heights a bending piece is undone at: slices of 4 cm are straight enough. */
const SLICE = 0.04;

/**
 * @param {object} who a Person after update() @param {ReturnType<typeof solids>} pieces of one level @param {ReturnType<typeof solids>} [fine] those of the finest, for the joints
 * @returns {{ arm: number, where: string, hands: number, gap: number, joint: string, low: number, high: number }} how deep a forearm or a hand lies in the own body or skirt, how deep one hand in the
 *   other, which share of a small ball round a joint no piece fills, and how high the lower of both soles is over the floor (low: the lowest cube, high: the same if both are in the air)
 */
export function contacts(who, pieces, fine = pieces) {
  const { frame } = who; frame.update(); const { rig } = frame; const mats = frame.boneMatrices; const by = Object.fromEntries(pieces.map((p) => [p.name, p])); const small = Object.fromEntries(fine.map((p) => [p.name, p])); const slot = Object.fromEntries(rig.slots.map((s, i) => [s.name, i])); const a = [0, 0, 0]; const b = [0, 0, 0];
  const out = { arm: 0, where: "", hands: 0, gap: 0, joint: "", low: Infinity, high: 0 }; const backs = new Map();
  // A piece as straight slices: [its way back, from, to]
  const back = (p) => { let list = backs.get(p); if (list) return list; const y0 = p.low[1]; const y1 = y0 + p.size[1] * p.cell; const n = p.mix ? Math.ceil((y1 - y0) / SLICE) : 1; list = Array.from({ length: n }, (_, i) => { const from = y0 + ((y1 - y0) * i) / n; const to = y0 + ((y1 - y0) * (i + 1)) / n; return [undo(bend(p, slot, mats, (from + to) / 2)), i ? from : -9, i < n - 1 ? to : 9]; }).filter(([m]) => m); backs.set(p, list); return list; };
  /** How deep a place of the body lies in a piece, in metres. */
  const into = (p, x, y, z) => { let deep = 0; for (const [m, from, to] of back(p)) { put(m, x, y, z, b); if (b[1] >= from - p.cell / 2 && b[1] < to + p.cell / 2) deep = Math.max(deep, depth(p, ...b)); } return deep * p.cell; };
  const deepest = (name, targets, below = Infinity) => { let worst = 0; let where = ""; const piece = by[name]; if (!piece) return [0, ""]; const skin = shell(piece); for (const target of targets) { const p = (target.startsWith("skirt") && small[target]) || by[target]; /* cloth is measured in its small cubes */ if (!p) continue; for (let i = 0; i < skin.length; i += 3) { if (skin[i + 1] > below) continue; put(bend(piece, slot, mats, skin[i + 1]), skin[i], skin[i + 1], skin[i + 2], a); const d = into(p, ...a); if (d > worst) { worst = d; where = `${name} in ${target}`; } } } return [worst, where]; };
  const skirt = by.skirt0 ? ["skirt0"] : []; const hand = ["L", "R"].map((s, i) => (by[rig.shown[i] + s] ? rig.shown[i] : "paw") + s); const palm = ["L", "R"].map((s, i) => (slot[rig.shown[i] + s] === undefined ? hand[i] : rig.shown[i] + s)); for (const n of palm) small[n] ??= by[n];
  ["L", "R"].forEach((s, i) => {
    // Of an arm the part below the elbow counts: above it lies on the ribs.
    for (const [name, targets, below] of [[`arm${s}`, ["mid", "hips", "head", ...skirt], by[`arm${s}`].mix[2][0]], [hand[i], [...TRUNK, ...skirt, "thighL", "thighR"]]]) { const [d, where] = deepest(name, targets, below); if (d > out.arm) { out.arm = d; out.where = where; } }
    const [d] = deepest(hand[i], [hand[1 - i]]); out.hands = Math.max(out.hands, d);
    for (const [bone, one, two, r] of JOINTS) { const j = who.names.indexOf(bone + s) * 3; const high = who.names.indexOf("hips") * 3 + 1; const k = /^(thigh|shin|foot)/.test(bone) ? frame.at[j + 1] / frame.at[high] : 1; const c = [frame.at[j] - rig.shift[0] * k, frame.at[j + 1], frame.at[j + 2] - rig.shift[1] * k]; /* of the legs only the hips are shifted */ const names = [TRUNK.includes(one) ? one : one + s, two ? two + s : palm[i], "collar", ...(bone === "thigh" ? skirt : [])].filter((n) => small[n]); if (names.length < 2 && !small.skirt0) continue; if (small.skirt0 && /^(thigh|shin|foot)/.test(bone)) continue; const none = BALL.filter(([x, y, z]) => !names.some((n) => into(small[n], c[0] + x * r, c[1] + y * r, c[2] + z * r))).length / BALL.length; if (none > out.gap) { out.gap = none; out.joint = bone + s; } }
    let sole = Infinity; for (const n of [`foot${s}`, `toe${s}`]) if (by[n]) { const skin = shell(by[n]); const m = bend(by[n], slot, mats, 0); if (!m[15] || !m[0] && !m[1] && !m[2]) continue; for (let k = 0; k < skin.length; k += 3) sole = Math.min(sole, put(m, skin[k], skin[k + 1], skin[k + 2], a)[1] - by[n].cell / 2); } out.low = Math.min(out.low, sole);
  });
  out.high = out.low; return out;
}
