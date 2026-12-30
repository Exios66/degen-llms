/**
 * Files of cubes (.vox, written by scripts/realism/voxel/voxfile.py, which says what is in them) into what the graphics card draws.
 *   const atlas = new Atlas();                                      one picture for as many files as are to be drawn together
 *   const { header, parts } = readVox(bytes, { atlas });             parts: [{ name, …what its maker added, geometry }]
 *   const material = cubed(someMaterial, { atlas });                 cubes.js
 * Four corners a rectangle, two triangles. All files give the same attributes, so that they go into one BatchedMesh:
 *   position     metres           _cell   place in cubes: along the face, up the face, plane; the fourth holds small numbers, see BITS
 *   normal                        _look   roughness, metal, glow / 16, lacquer
 *   _texel       place in the atlas in half dots (one dot a face of a cube)           uv1    place on the light's sheet, if the part has light
 */
import { Box3, BufferAttribute, BufferGeometry, DataTexture, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace, Sphere, Vector2, Vector3 } from "../../../vendor/three.bundle.js";

/** The fourth number of _cell: cells a cube - 1, side 0..5, end along u, end along v, takes the dye, difference between cubes in fiftieths, lean in fifteenths. */
export const BITS = { grain: 1, side: 2, u: 16, v: 32, dye: 64, vary: 128, tilt: 2048 };
const NORMALS = [[127, 0, 0], [-127, 0, 0], [0, 127, 0], [0, -127, 0], [0, 0, 127], [0, 0, -127]];
/** Which axis lies across a side, along it and up it. */
const AXES = [[0, 2, 1], [1, 0, 2], [2, 0, 1]];

/** Colours of all faces that differ from cube to cube, one dot a face; how open a face is stands in the alpha. */
export class Atlas {
  constructor(width = 1024, height = 64) {
    this.width = width; this.height = height; this.data = new Uint8Array(width * height * 4); this.low = 0; this.shelves = []; this.spots = new Map(); this.size = { value: new Vector2(width, height) };
    const map = new DataTexture(this.data, width, height); map.colorSpace = SRGBColorSpace; map.magFilter = LinearFilter; map.minFilter = LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 8; map.name = "cubes"; this.map = { value: map };
  }

  get texture() { return this.map.value; }

  /** Room for w x h dots, among others of about the same height. @returns {[number, number]} its corner */
  place(w, h) {
    if (w > this.width) throw new Error(`atlas: ${w} dots are wider than ${this.width}`); let shelf = null; const most = h <= 1 ? 1 : h * 1.3 + 3;
    for (const s of this.shelves) if (s.h >= h && s.h <= most && s.x + w <= s.end && (!shelf || s.h < shelf.h)) { shelf = s; if (s.h === h) break; }
    // None of about this height: a shelf of its own in what is left of a higher one, or a new one below.
    if (!shelf) { let rest = null; for (const s of this.shelves) if (s.h > h && s.x + w <= s.end && (!rest || (s.end - s.x) * s.h > (rest.end - rest.x) * rest.h)) rest = s; if (rest) { shelf = { x: rest.x, end: rest.end, y: rest.y, h }; rest.y += h; rest.h -= h; this.shelves.push(shelf); } }
    if (!shelf) { shelf = { x: 0, end: this.width, y: this.low, h }; this.low += h; this.shelves.push(shelf); if (this.low > this.height) this._grow(); }
    const at = [shelf.x, shelf.y]; shelf.x += w; if (shelf.x >= shelf.end) this.shelves.splice(this.shelves.indexOf(shelf), 1); return at;
  }

  _grow() {
    this.height = Math.ceil(Math.max(this.low, Math.min(this.height * 1.5, this.height + 1024)) / 256) * 256; const data = new Uint8Array(this.width * this.height * 4); data.set(this.data); this.data = data; const { map } = this;
    map.value.dispose(); map.value.image = { data, width: this.width, height: this.height }; map.value.needsUpdate = true; this.size.value.set(this.width, this.height);
  }

  /** A dot for faces of one tone. */
  spot(r, g, b, a) {
    const key = ((r << 24) | (g << 16) | (b << 8) | a) >>> 0; let at = this.spots.get(key);
    if (!at) { at = this.place(1, 1); this.spots.set(key, at); const i = (at[1] * this.width + at[0]) * 4; this.data[i] = r; this.data[i + 1] = g; this.data[i + 2] = b; this.data[i + 3] = a; this.map.value.needsUpdate = true; }
    return at;
  }

  /** A field of dots with a margin of its own edge round it. `paint(i, out, o)` writes dot i, row by row. */
  field(w, h, paint) {
    const rim = Math.min(8, Math.max(1, Math.min(w, h) >> 2)); const [x, y] = this.place(w + 2 * rim, h + 2 * rim); const { data, width } = this; const from = (x + rim + (y + rim) * width) * 4;
    for (let v = 0; v < h; v += 1) for (let u = 0; u < w; u += 1) paint(v * w + u, data, from + (v * width + u) * 4);
    for (let v = 0; v < h; v += 1) { const row = from + v * width * 4; for (let k = 1; k <= rim; k += 1) for (let c = 0; c < 4; c += 1) { data[row - k * 4 + c] = data[row + c]; data[row + (w - 1 + k) * 4 + c] = data[row + (w - 1) * 4 + c]; } }
    const wide = (w + 2 * rim) * 4; const top = (x + (y + rim) * width) * 4; const end = top + (h - 1) * width * 4;
    for (let k = 1; k <= rim; k += 1) { data.copyWithin(top - k * width * 4, top, top + wide); data.copyWithin(end + k * width * 4, end, end + wide); }
    this.map.value.needsUpdate = true; return [x + rim, y + rim];
  }

  dispose() { this.map.value.dispose(); }
}

/** @param {Uint8Array} bytes from `at` @returns {[Uint32Array, number]} n numbers of 7 bits a byte */
export function numbers(bytes, at = 0, end = bytes.length) {
  let n = 0; for (let i = at; i < end; i += 1) if (bytes[i] < 128) n += 1; const out = new Uint32Array(n); let o = 0;
  for (let i = at; i < end;) { let value = 0; let shift = 0; let b; do { b = bytes[i]; i += 1; value |= (b & 127) << shift; shift += 7; } while (b & 128); out[o] = value >>> 0; o += 1; } return out;
}
export const way = (n) => (n & 1 ? -((n + 1) >>> 1) : n >>> 1);

/** Where rectangles of dots lie on the light's sheet: the same rule as `sheet` in voxfile.py. */
export function lightSheet(ws, hs, width) {
  const n = ws.length; const x = new Uint16Array(n); const y = new Uint16Array(n); const tall = hs.reduce((a, b) => Math.max(a, b), 0); const by = Array.from({ length: tall + 1 }, () => []); for (let i = 0; i < n; i += 1) by[hs[i]].push(i);
  let [px, py, row] = [0, 0, 0]; for (let h = tall; h > 0; h -= 1) for (const i of by[h]) { if (px + ws[i] > width) { px = 0; py += row; row = 0; } row = Math.max(row, h); x[i] = px; y[i] = py; px += ws[i]; } return { x, y, height: py + row };
}

/** Whether a face that looks up belongs to the ground whose light lies on the sheet in one piece (`common` in voxfile.py). */
const onGround = ({ common: [low, high], cell, at }, plane) => { const y = (plane + 1) * cell + at[1]; return y > low && y < high; };

/** Header and columns, unpacked (gzip is off already). Columns after the hollows belong to sharp parts (`keen`) and go along as they are: header.more. */
export function parseVox(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer); const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); if (String.fromCharCode(...bytes.subarray(0, 4)) !== "VOX1") throw new Error("not a file of cubes");
  const size = view.getUint32(4, true); const header = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + size))); let at = 8 + size;
  const [plane, v, u, w, h, tone, mosaic, dark, ...more] = header.columns.map((n, i) => { const from = at; at += n; return i >= 7 ? bytes.subarray(from, at) : numbers(bytes, from, at); }); header.more = more;
  // Differences to places.
  let i = 0; for (const { n } of header.parts) for (let side = 0; side < 6; side += 1) { let [a, b, c] = [0, 0, 0]; for (let k = 0; k < n[side]; k += 1, i += 1) { const fresh = !k || plane[i]; a += plane[i]; b = way(v[i]) + (fresh ? 0 : b); c = way(u[i]) + (fresh ? 0 : c); plane[i] = a; v[i] = b; u[i] = c; } }
  for (let k = 0; k < w.length; k += 1) { w[k] += 1; h[k] += 1; } return { header, plane, u, v, w, h, tone, mosaic, dark };
}

/**
 * @param {ArrayBuffer | Uint8Array} buffer the file without its gzip @param {{ atlas: Atlas, take?: (part: object) => boolean }} options `take`: which parts are wanted
 * @returns {{ header: object, parts: object[], rects: number }}
 */
export function readVox(buffer, { atlas, take = null }) {
  const { header, plane, u, v, w, h, tone, mosaic, dark } = parseVox(buffer); const { tones, stuffs } = header; const total = plane.length;
  let spots = null; if (header.sheet) {
    const [ws, hs] = [new Uint16Array(total), new Uint16Array(total)]; const ground = new Uint8Array(total); const lo = [Infinity, Infinity]; let i = 0;
    for (const part of header.parts) for (let side = 0; side < 6; side += 1) for (let k = part.n[side]; k > 0; k -= 1, i += 1) if (part.light) {
      if (side === 2 && part.common && onGround(part, plane[i])) { ground[i] = 1; lo[0] = Math.min(lo[0], u[i]); lo[1] = Math.min(lo[1], v[i]); } else { ws[i] = Math.ceil(w[i] / part.light); hs[i] = Math.ceil(h[i] / part.light); }
    }
    // The common ground lies below everything else, as it lies in the plan.
    spots = { ...lightSheet(ws, hs, header.sheet[0]), ws, hs, ground }; for (i = 0; i < total; i += 1) if (ground[i]) { spots.x[i] = u[i] - lo[0]; spots.y[i] = spots.height + v[i] - lo[1]; }
  }
  const looks = stuffs.map((s) => [s.rough, s.metal, s.glow / 16, s.coat].map((x) => Math.max(0, Math.min(255, Math.round(x * 255)))));
  const bits = stuffs.map((s) => (s.grain - 1) * BITS.grain + (s.dye ? BITS.dye : 0) + Math.min(15, Math.round(s.vary * 50)) * BITS.vary + Math.min(15, Math.round(s.tilt * 15)) * BITS.tilt);
  // The colours find their places first, tall fields before low ones, so that little of the atlas stays empty. A cube of two cells has one dot, not four.
  const parts = []; let i = 0; let m = 0; let d = 0; const spotAt = new Map(); const fields = [];
  for (const part of header.parts) {
    const wanted = !take || take(part);
    for (let k = part.n.reduce((a, b) => a + b, 0); k > 0; k -= 1, i += 1) {
      const area = w[i] * h[i]; const { [i]: t } = tone; if (wanted) { const from = m; const dim = d; let one = Boolean(t); if (part.hollow) for (let q = 1; q < area && one; q += 1) one = dark[dim + q] === dark[dim]; if (!one) { const half = !part.hollow && stuffs[tones[(t || mosaic[from] + 1) - 1][3]].grain === 2 && !((u[i] | v[i] | w[i] | h[i]) & 1) ? 2 : 1; fields.push([i, w[i] / half, h[i] / half, half, from, dim, Boolean(part.hollow)]); } }
      if (!t) m += area; if (part.hollow) d += area;
    }
  }
  fields.sort((a, b) => b[2] - a[2] || b[1] - a[1]);
  for (const [n, wide, high, half, from, dim, hollow] of fields) {
    const { [n]: t } = tone; const { [n]: row } = w; const plain = t ? tones[t - 1] : null; const open = hollow ? (q) => dark[dim + q] * 17 : () => 255;
    spotAt.set(n, [...atlas.field(wide, high, (q, out, o) => { const at = half === 1 ? q : Math.floor(q / wide) * 2 * row + (q % wide) * 2; const c = plain ?? tones[mosaic[from + at]]; out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2]; out[o + 3] = open(at); }), half]);
  }
  i = m = d = 0;
  for (const part of header.parts) {
    const count = part.n.reduce((a, b) => a + b, 0); const wanted = !take || take(part);
    if (!wanted || !count) { for (let k = 0; k < count; k += 1, i += 1) { if (!tone[i]) m += w[i] * h[i]; if (part.hollow) d += w[i] * h[i]; } if (wanted) parts.push({ ...part, geometry: null }); continue; }
    const position = new Float32Array(count * 12); const normal = new Int8Array(count * 16); const cell = new Int16Array(count * 16); const look = new Uint8Array(count * 16); const texel = new Uint16Array(count * 8); const light = part.light && spots ? new Uint16Array(count * 8) : null; const index = count * 4 > 65535 ? new Uint32Array(count * 6) : new Uint16Array(count * 6);
    const p = [0, 0, 0]; const lo = [Infinity, Infinity, Infinity]; const hi = [-Infinity, -Infinity, -Infinity]; let r = 0;
    for (let side = 0; side < 6; side += 1) for (let k = part.n[side]; k > 0; k -= 1, i += 1, r += 1) {
      const [across, along, up] = AXES[side >> 1]; const plus = 1 - (side & 1); const area = w[i] * h[i]; const { [i]: t } = tone; const first = tones[(t || mosaic[m] + 1) - 1]; const stuff = first[3];
      // Its colours: one dot if all faces are alike, a field if not.
      const field = spotAt.get(i); const one = !field; const [x, y, half] = field ?? [...atlas.spot(first[0], first[1], first[2], part.hollow ? dark[d] * 17 : 255), 1];
      if (!t) m += area; if (part.hollow) d += area;
      const turn = Boolean(plus) !== (side >> 1 === 2);
      for (let c = 0; c < 4; c += 1) {
        const cu = turn ? (c >> 1) : (c === 1 || c === 2 ? 1 : 0); const cv = turn ? (c === 1 || c === 2 ? 1 : 0) : (c >> 1); const o = (r * 4 + c); p[across] = plane[i] + plus; p[along] = u[i] + cu * w[i]; p[up] = v[i] + cv * h[i];
        for (let a = 0; a < 3; a += 1) { const at = part.at[a] + p[a] * part.cell; position[o * 3 + a] = at; if (at < lo[a]) lo[a] = at; if (at > hi[a]) hi[a] = at; normal[o * 4 + a] = NORMALS[side][a]; }
        cell[o * 4] = u[i] + cu * w[i]; cell[o * 4 + 1] = v[i] + cv * h[i]; cell[o * 4 + 2] = plane[i]; cell[o * 4 + 3] = bits[stuff] + side * BITS.side + cu * BITS.u + cv * BITS.v; const shine = looks[stuff]; for (let a = 0; a < 4; a += 1) look[o * 4 + a] = shine[a];
        texel[o * 2] = one ? x * 2 + 1 : x * 2 + (cu * w[i] * 2) / half; texel[o * 2 + 1] = one ? y * 2 + 1 : y * 2 + (cv * h[i] * 2) / half;
        // From the middle of the first dot to the middle of the last: nothing of a neighbour's light comes in, and no margins are wanted.
        if (light && spots.ground[i]) { light[o * 2] = Math.round(((spots.x[i] + cu * w[i]) / header.sheet[0]) * 65535); light[o * 2 + 1] = Math.round(((spots.y[i] + cv * h[i]) / header.sheet[1]) * 65535); } else if (light) { const [lw, lh] = [spots.ws[i], spots.hs[i]]; light[o * 2] = Math.round(((spots.x[i] + 0.5 + cu * (lw - 1)) / header.sheet[0]) * 65535); light[o * 2 + 1] = Math.round(((spots.y[i] + 0.5 + cv * (lh - 1)) / header.sheet[1]) * 65535); }
      }
      const o = r * 4; const q = r * 6; index[q] = index[q + 3] = o; index[q + 1] = o + 1; index[q + 2] = index[q + 4] = o + 2; index[q + 5] = o + 3;
    }
    const geometry = new BufferGeometry(); geometry.setAttribute("position", new BufferAttribute(position, 3)); geometry.setAttribute("normal", new BufferAttribute(normal, 4, true)); geometry.setAttribute("_cell", new BufferAttribute(cell, 4)); geometry.setAttribute("_look", new BufferAttribute(look, 4, true)); geometry.setAttribute("_texel", new BufferAttribute(texel, 2));
    if (light) geometry.setAttribute("uv1", new BufferAttribute(light, 2, true)); geometry.setIndex(new BufferAttribute(index, 1)); const box = new Box3(new Vector3(...lo), new Vector3(...hi)); geometry.boundingBox = box; geometry.boundingSphere = box.getBoundingSphere(new Sphere()); geometry.name = part.name; parts.push({ ...part, geometry });
  }
  return { header, parts, rects: total };
}

/** Takes the gzip off, which no server does for these files; what has been unpacked already is left as it is. */
export async function unzip(data) {
  const [a, b] = new Uint8Array(data, 0, 2); if (a !== 0x1f || b !== 0x8b) return data;
  return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}
