/**
 * A person of cubes: their pieces out of docs/assets/people/vox, one skinned mesh in which every piece hangs on one slot, and their colours, one dot a face of a cube.
 * The cubes are laid on smooth designed forms. Each face of a cube is lit as the form under it, not as the step it makes: the normal of the form and how deep the place lies are worked out
 * here from the cubes themselves (`forms`) and kept in a second picture beside the colours, which is read softly: the shade goes on over every step. So a sleeve is smooth and still made of cubes.
 * An arm, a leg, a skirt is one piece each (`mix`: heights and slots from the top): a corner goes with the two slots it lies between, so nothing gapes and no joint shows.
 * The front of a head has two dots a cube each way, for the drawing of the face (figure-face.js).
 *
 *   const shape = new Shape(); shape.add(bytes)      once for the small file, again for the fine one
 *   shape.with(["drink", "badge"])                   the same body with things of assets/people/things.vox on it or in its hands (figure-things.js): still one mesh and one draw
 *   const skin = new Skin(shape, { look, dyes, who }, { plain });   skin.material; skin.face(state)
 */
import { BufferAttribute, BufferGeometry, DataTexture, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace, Sphere, Vector2, Vector3 } from "../../vendor/three.bundle.js";
import { faceDyed, faceState, faceTone } from "./figure-face.js";
import { cubeStuff } from "./figure-stuff.js";
import { BITS, parseVox } from "./voxel/vox-file.js";

/** Dots a row of the pictures. */
const WIDE = 256; const PAD = 4; const AXES = [[0, 2, 1], [1, 0, 2], [2, 0, 1]];
/** How far a face is lit as the form (the rest as the cube). */
const SMOOTH = 0.88;
const light = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4); const coded = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const byte = (c) => Math.max(0, Math.min(255, Math.round(coded(Math.max(0, Math.min(1, c))) * 255)));

/** Mean of `r` cells to both sides along one axis, in place. */
function blur(a, [nx, ny, nz], r) {
  const line = new Float32Array(Math.max(nx, ny, nz)); const k = 1 / (2 * r + 1);
  for (const [n, step, m, sm, l, sl] of [[nx, 1, ny, nx, nz, nx * ny], [ny, nx, nx, 1, nz, nx * ny], [nz, nx * ny, nx, 1, ny, nx]]) for (let i = 0; i < m; i += 1) for (let j = 0; j < l; j += 1) {
    const o = i * sm + j * sl; let any = 0; for (let q = 0; q < n; q += 1) any += line[q] = a[o + q * step]; if (!any) continue; let sum = 0; for (let q = 0; q < r; q += 1) sum += line[q];
    for (let q = 0; q < n; q += 1) { if (q + r < n) sum += line[q + r]; a[o + q * step] = sum * k; if (q - r >= 0) sum -= line[q - r]; }
  }
}
/** The form under the cubes of a piece: which cells are full, blurred a little (its slope is the normal) and more (how deep a place lies). */
function forms(f, from, n) {
  const lo = [Infinity, Infinity, Infinity]; const hi = [-Infinity, -Infinity, -Infinity]; let i = from;
  for (let side = 0; side < 6; side += 1) for (let k = 0; k < n[side]; k += 1, i += 1) { const [a, b, c] = AXES[side >> 1]; lo[a] = Math.min(lo[a], f.plane[i]); hi[a] = Math.max(hi[a], f.plane[i]); lo[b] = Math.min(lo[b], f.u[i]); hi[b] = Math.max(hi[b], f.u[i] + f.w[i] - 1); lo[c] = Math.min(lo[c], f.v[i]); hi[c] = Math.max(hi[c], f.v[i] + f.h[i] - 1); }
  const size = hi.map((v, a) => v - lo[a] + 1 + 2 * PAD); const base = lo.map((v) => v - PAD); const [nx, ny] = size; const full = new Float32Array(nx * ny * size[2]); const ends = new Uint8Array(full.length); const at = (x, y, z) => x - base[0] + nx * (y - base[1] + ny * (z - base[2]));
  for (let r = from; r < from + n[0] + n[1]; r += 1) for (let a = 0; a < f.h[r]; a += 1) for (let b = 0; b < f.w[r]; b += 1) ends[at(f.plane[r], f.v[r] + a, f.u[r] + b)] |= r < from + n[0] ? 2 : 1;
  for (let o = 0; o < full.length; o += nx) { let on = false; for (let x = 0; x < nx; x += 1) { if (ends[o + x] & 1) on = true; if (on) full[o + x] = 1; if (ends[o + x] & 2) on = false; } }
  for (let k = 0; k < 3; k += 1) blur(full, size, 1); const deep = full.slice(); for (let k = 0; k < 3; k += 1) blur(deep, size, 2); return { at, near: full, deep, steps: [1, nx, nx * ny] };
}

let box = null;
/** What people carry: things.vox (scripts/realism/voxel/figures/things.py), unpacked. */
export function openThings(bytes) { box = parseVox(bytes); box.names = new Set(box.header.parts.map((p) => p.name)); }
export const isThing = (name) => Boolean(box?.names.has(name));
/** The slots of a thing, and what hangs on each. A wheelchair rolls on two wheels. */
const HANGS = { chair: [["chair", "+chair"], ["wheel", "+wheelL"], ["wheel", "+wheelR"]] }; const hangs = (name) => HANGS[name] ?? [[name, `+${name}`]];
/** Bodies with other things that are kept though nobody has them any more. */
const SPARE = 2;

/** The cubes of a body, from one or two files. */
export class Shape {
  constructor() { this.low = 0; this.high = 64; this.data = new Uint8Array(WIDE * 64 * 4); this.ways = new Uint8Array(WIDE * 64 * 4); this.shelves = []; this.parts = new Map(); this.slots = []; this.paint = null; this.figure = null; this.measures = null; this.geometry = null; this.version = 0; this.normals = { value: null }; this.joined = new Map(); this.users = 0; }

  _place(w, h) {
    let shelf = null; for (const s of this.shelves) if (s.h >= h && s.h <= h * 1.35 + 1 && s.x + w <= WIDE && (!shelf || s.h < shelf.h)) shelf = s;
    if (!shelf) { shelf = { x: 0, y: this.low, h }; this.low += h; this.shelves.push(shelf); if (this.low > this.high) { this.high = Math.ceil(this.low * 1.4 / 32) * 32; for (const key of ["data", "ways"]) { const next = new Uint8Array(WIDE * this.high * 4); next.set(this[key]); this[key] = next; } } }
    const { x } = shelf; shelf.x += w; return [x, shelf.y];
  }

  /** @param {ArrayBuffer | Uint8Array} bytes a file without its gzip */
  add(bytes) {
    const f = parseVox(bytes); const { header } = f; if (header.paint.length > (this.paint?.length ?? 0)) this.paint = header.paint; this.figure ??= header.figure ?? null; this.measures ??= header.measures ?? null; this.drawn ??= header.face ?? null;
    this._put(f); for (const s of header.slots ?? []) { const old = this.slots.find((x) => x.name === s.name); if (old) Object.assign(old, s); else this.slots.push({ ...s }); }
    this._join(); this.version += 1; return this;
  }

  /** The same body with things: kept, so that whoever drinks again needs nothing new. @param {string[]} things in the order of their dyes, see Skin.tone */
  with(things) {
    if (!things.length) return this; const key = things.join("+"); let own = this.joined.get(key); if (!own) { own = new Shape(); own.body = this; own.things = things; }
    this.joined.delete(key); this.joined.set(key, own); if (own.since !== this.version) own._follow();
    let idle = -SPARE; for (const s of this.joined.values()) if (!s.users) idle += 1; for (const [k, s] of this.joined) if (idle > 0 && !s.users && s !== own) { s.dispose(); this.joined.delete(k); idle -= 1; } return own;
  }

  _follow() {
    const { body } = this; this.since = body.version; for (const key of ["low", "high", "figure", "measures", "drawn"]) this[key] = body[key]; this.data = body.data.slice(); this.ways = body.ways.slice(); this.shelves = body.shelves.map((s) => ({ ...s })); this.parts = new Map([...body.parts].map(([level, list]) => [level, [...list]])); this.slots = [...body.slots]; this.paint = [...body.paint];
    this.things.forEach((name, i) => { const first = this.paint.length; for (const p of box.header.paint) this.paint.push(p.dye === undefined ? p : { ...p, dye: p.dye + i }); for (const [part, slot] of hangs(name)) this._put(box, { part, slot, first }); }); this._join(); this.version += 1;
  }

  /** The cubes of a file; or of one part of it, under another name and with paints that begin at `first`. */
  _put(f, only = null) {
    const { header } = f; const { tones, stuffs } = header; const first0 = only?.first ?? 0; const wanted = (part) => !only || (part.name === only.part && (part.level > 0 || this.body?.fine));
    const looks = stuffs.map((s) => [s.rough, s.metal, s.glow / 16, s.coat].map((x) => Math.max(0, Math.min(255, Math.round(x * 255))))); const bits = stuffs.map((s) => Math.min(15, Math.round(s.vary * 50)) * BITS.vary + Math.min(15, Math.round(s.tilt * 15)) * BITS.tilt);
    // Where each rectangle's colours begin, then room for them, tall ones first.
    const total = f.plane.length; const first = new Uint32Array(total); let m = 0; for (let i = 0; i < total; i += 1) { first[i] = m; if (!f.tone[i]) m += f.w[i] * f.h[i]; }
    const dots = new Uint8Array(total).fill(1); const there = new Uint8Array(total); { let k = 0; for (const part of header.parts) { const c = part.n.reduce((a, b) => a + b, 0); if (wanted(part)) there.fill(1, k, k + c); k += c; } } { let k = 0; for (const { n, face } of header.parts) n.forEach((c, side) => { for (const end = k + c; k < end; k += 1) if (face && side === 4 && !f.tone[k]) dots[k] = 2; }); }
    const place = new Uint16Array(total * 2); for (const i of Array.from({ length: total }, (_, k) => k).filter((k) => there[k]).sort((a, b) => f.h[b] * dots[b] - f.h[a] * dots[a] || f.w[b] * dots[b] - f.w[a] * dots[a])) place.set(this._place(f.w[i] * dots[i] + 2, f.h[i] * dots[i] + 2), i * 2);
    let i = 0;
    for (const part of header.parts) {
      const count = part.n.reduce((a, b) => a + b, 0); if (!count || !wanted(part)) { i += count; continue; } const slot = only?.slot ?? part.name; const form = forms(f, i, part.n); const { near, deep, steps, at } = form;
      const position = new Float32Array(count * 12); const normal = new Int8Array(count * 16); const cell = new Int16Array(count * 16); const look = new Uint8Array(count * 16); const texel = new Uint16Array(count * 8); const index = new Uint32Array(count * 6); const p = [0, 0, 0]; let r = 0; let back = 0; const { flat, tube } = part; const fall = flat?.length > 4; const even = fall || tube || part.calm;
      for (let side = 0; side < 6; side += 1) for (let k = part.n[side]; k > 0; k -= 1, i += 1, r += 1) {
        const [across, along, up] = AXES[side >> 1]; const plus = 1 - (side & 1); const w = f.w[i]; const h = f.h[i]; const t = f.tone[i]; const stuff = tones[(t || f.mosaic[first[i]] + 1) - 1][3]; const [x, y] = [place[i * 2] + 1, place[i * 2 + 1] + 1]; const out = steps[across] * (plus ? 1 : -1); const q = dots[i];
        /** Form and hollow at a face beside or on this rectangle. */
        const n = [0, 0, 0, 0]; const form = (u, v) => {
          p[across] = f.plane[i]; p[along] = f.u[i] + u; p[up] = f.v[i] + v; const g = at(...p); let long = 0; for (let d = 0; d < 3; d += 1) { const s = steps[d]; n[d] = near[g - s] - near[g + s] + near[g + out - s] - near[g + out + s]; long += n[d] * n[d]; } long = Math.sqrt(long) || 1; for (let d = 0; d < 3; d += 1) n[d] /= long;
          const high = (p[1] + 0.5) * part.cell + part.at[1]; const seam = flat && !fall && (high < flat[0] || high > flat[1]);
          // A limb is lit as one round bar; where two pieces meet, neither shows its end; a skirt is lit as one fall.
          if (tube && (across === 1 ? high <= -0.03 : high < 0)) { const e = across === 1 ? 1 : Math.min(1, -high / 0.03); const tx = ((p[0] + 0.5) * part.cell + part.at[0]) / tube[0] ** 2; const tz = ((p[2] + 0.5) * part.cell + part.at[2] - tube[2]) / tube[1] ** 2; const l = Math.hypot(tx, tz) || 1; n[0] += (tx / l - n[0]) * e; n[1] *= 1 - e; n[2] += (tz / l - n[2]) * e; }
          if (fall) n[1] = Math.hypot(n[0], n[2]) * (flat[2] + (flat[3] - flat[2]) * Math.max(0, Math.min(1, (high - flat[4]) / (flat[5] - flat[4])))); else if (seam && across !== 1) n[1] = Math.hypot(n[0], n[2]) * ((high < flat[0] ? flat[2] : flat[3]) ?? 0);
          long = Math.hypot(n[0], n[1], n[2]) || 1; for (let d = 0; d < 3; d += 1) n[d] = (n[d] / long) * SMOOTH + (d === across ? (plus ? 1 : -1) * (1 - SMOOTH) : 0); long = Math.hypot(n[0], n[1], n[2]); for (let d = 0; d < 3; d += 1) n[d] /= long;
          n[3] = even ? 1 : Math.max(seam ? 0.94 : 0.35, Math.min(1, 1 - 1.9 * ((deep[g] + deep[g + out]) / 2 - 0.565))); return n;
        };
        for (let b = 0; b < h * q; b += 1) for (let a = 0; a < w * q; a += 1) { const c = tones[t ? t - 1 : f.mosaic[first[i] + Math.floor(b / q) * w + Math.floor(a / q)]]; const o = ((y + b) * WIDE + x + a) * 4; const paint = c[0] * 256 + c[1] + first0; this.data[o] = paint >> 8; this.data[o + 1] = paint & 255; this.data[o + 2] = q > 1 ? 1 + (a & 1) + (b & 1) * 2 : 0; this.data[o + 3] = 255; }
        // One dot more all round: of the colours the edge again, or the neighbours' would come in; of the form what is really there, so that it goes on over the step.
        for (let b = -1; b <= h * q; b += 1) for (let a = -1; a <= w * q; a += 1) {
          const o = ((y + b) * WIDE + x + a) * 4; let m;
          if (q === 1) m = form(a, b); else { const u = (a + 0.5) / q - 0.5; const v = (b + 0.5) / q - 0.5; const u0 = Math.floor(u); const v0 = Math.floor(v); m = [0, 0, 0, 0]; for (let e = 0; e < 4; e += 1) { const g = form(u0 + (e & 1), v0 + (e >> 1)); const k = (e & 1 ? u - u0 : 1 - u + u0) * (e >> 1 ? v - v0 : 1 - v + v0); for (let d = 0; d < 4; d += 1) m[d] += g[d] * k; } }
          for (let d = 0; d < 3; d += 1) this.ways[o + d] = Math.round(m[d] * 127 + 128); this.ways[o + 3] = Math.round(m[3] * 255);
        }
        { const all = this.data; const row = WIDE * 4; const W = w * q; const H = h * q; const from = (y * WIDE + x) * 4; for (let b = 0; b < H; b += 1) { const o = from + b * row; all.copyWithin(o - 4, o, o + 4); all.copyWithin(o + W * 4, o + W * 4 - 4, o + W * 4); } all.copyWithin(from - row - 4, from - 4, from + W * 4 + 4); all.copyWithin(from + H * row - 4, from + (H - 1) * row - 4, from + (H - 1) * row + W * 4 + 4); }
        const turn = Boolean(plus) !== (side >> 1 === 2);
        for (let c = 0; c < 4; c += 1) {
          const cu = turn ? (c >> 1) : (c === 1 || c === 2 ? 1 : 0); const cv = turn ? (c === 1 || c === 2 ? 1 : 0) : (c >> 1); const o = r * 4 + c; p[across] = f.plane[i] + plus; p[along] = f.u[i] + cu * w; p[up] = f.v[i] + cv * h;
          for (let a = 0; a < 3; a += 1) position[o * 3 + a] = part.at[a] + p[a] * part.cell; back = Math.min(back, position[o * 3 + 2]); normal[o * 4 + across] = plus ? 127 : -127;
          cell[o * 4] = p[along]; cell[o * 4 + 1] = p[up]; cell[o * 4 + 2] = f.plane[i]; cell[o * 4 + 3] = bits[stuff] + side * BITS.side + cu * BITS.u + cv * BITS.v; for (let a = 0; a < 4; a += 1) look[o * 4 + a] = looks[stuff][a]; texel[o * 2] = (x + cu * w * q) * 2; texel[o * 2 + 1] = (y + cv * h * q) * 2;
        }
        const o = r * 4; const e = r * 6; index[e] = index[e + 3] = o; index[e + 1] = o + 1; index[e + 2] = index[e + 4] = o + 2; index[e + 5] = o + 3;
      }
      if (!this.parts.has(part.level)) this.parts.set(part.level, []); this.parts.get(part.level).push({ name: slot, mix: part.mix, count, data: { position, normal, _cell: cell, _look: look, _texel: texel }, index });
      if (!this.slots.some((s) => s.name === slot)) { const { n: _, ...own } = part; this.slots.push({ ...own, name: slot, back: /^foot[LR]$/.test(part.name) ? back : undefined, mix: undefined, flat: undefined }); }
    }
  }

  /** All levels in one mesh, the finest first; whoever is drawn shows one of them. */
  _join() {
    const all = [...this.parts.keys()].sort((a, b) => a - b).map((level) => [level, this.parts.get(level)]); let quads = 0; for (const [, list] of all) for (const p of list) quads += p.count;
    const data = { position: new Float32Array(quads * 12), normal: new Int8Array(quads * 16), _cell: new Int16Array(quads * 16), _look: new Uint8Array(quads * 16), _texel: new Uint16Array(quads * 8) }; const slot = new Uint8Array(quads * 16); const pull = new Uint8Array(quads * 16); const index = new Uint32Array(quads * 6); const at = {}; let base = 0;
    for (const [level, list] of all) {
      const from = base; for (const { data: own, index: tri, count, name, mix } of list) { const find = (n) => this.slots.findIndex((x) => x.name === n); const s = find(name); for (const [key, out] of Object.entries(data)) out.set(own[key], base * (out.length / quads)); for (let i = base * 4; i < (base + count) * 4; i += 1) { slot[i * 4] = s; pull[i * 4] = 255; }
        if (mix) { const stops = mix.map(([h, n]) => [h, find(n)]); for (let i = 0; i < count * 4; i += 1) { const o = (base * 4 + i) * 4; const y = own.position[i * 3 + 1]; let k = 0; while (k < stops.length - 1 && y < stops[k + 1][0]) k += 1; slot[o] = stops[k][1]; if (k === stops.length - 1 || y >= stops[k][0]) continue; const part = Math.round(255 * (stops[k][0] - y) / (stops[k][0] - stops[k + 1][0])); slot[o + 1] = stops[k + 1][1]; pull[o] = 255 - part; pull[o + 1] = part; } }
        for (let i = 0; i < tri.length; i += 1) index[base * 6 + i] = tri[i] + base * 4; base += count; }
      at[level] = [from * 6, (base - from) * 6];
    }
    const g = new BufferGeometry(); for (const [key, out] of Object.entries(data)) g.setAttribute(key, new BufferAttribute(out, out.length / quads / 4, out instanceof Int8Array || key === "_look")); g.setAttribute("skinIndex", new BufferAttribute(slot, 4)); g.setAttribute("skinWeight", new BufferAttribute(pull, 4, true)); g.setIndex(new BufferAttribute(index, 1)); g.boundingSphere = new Sphere(new Vector3(0, 0.95, 0), 1.6);
    this.geometry?.dispose(); this.geometry = g; this.fine = Boolean(at[0]); this.ranges = [at[0] ?? at[1], at[1] ?? at[0], at[2] ?? at[1] ?? at[0]];
    const live = new Set(this.paint.map((p, i) => (p.zone === "face" ? i + 1 : 0)).filter(Boolean)); this.faceDots = []; for (let i = 0; i < this.low * WIDE; i += 1) { const t = this.data[i * 4] * 256 + this.data[i * 4 + 1]; if (live.has(t) && this.data[i * 4 + 3]) this.faceDots.push(i, t * 5 + this.data[i * 4 + 2]); }
    this.normals.value?.dispose(); const map = this.normals.value = new DataTexture(this.ways.slice(0, this.low * WIDE * 4), WIDE, this.low); map.magFilter = LinearFilter; map.minFilter = LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 4; map.needsUpdate = true;
  }

  dispose() { this.geometry?.dispose(); this.normals.value?.dispose(); for (const s of this.joined.values()) s.dispose(); this.joined.clear(); }
}

/** The colours of one person on a shape, as a picture and a material of their own (the program is the same for all). */
export class Skin {
  /** @param {Shape} shape @param {{ look: object, dyes: (number[] | null)[], who: object, seed: number }} person @param {{ plain?: boolean }} [options] */
  constructor(shape, person, { plain = false } = {}) { this.shape = shape; this.normals = { value: null }; this.person = person; this.map = { value: null }; this.size = { value: new Vector2() }; this.version = -1; this.key = ""; this.state = faceState(); this.material = cubeStuff(this, { plain }); this.fit(); }

  /** The same person with other things. */
  wear(shape, dyes) { if (shape === this.shape && shape.version === this.version) return; this.shape = shape; this.person.dyes = dyes; this.version = -1; this.fit(); }

  /** Colour of a paint as light: what takes a dye has it, lighter or darker. Black cloth is a dark grey in any light, or nobody would see its lapels. */
  tone(p) { const { dyes } = this.person; const c = p.dye !== undefined && dyes[p.dye] ? dyes[p.dye] : p.rgb.map((v) => light(v / 255)); const k = p.light ?? 1; const dark = p.stuff === "cloth" ? 0.012 * Math.exp(-(0.3 * c[0] + 0.6 * c[1] + 0.1 * c[2]) / 0.014) : 0; return c.map((v) => v * k + dark); }

  /** After the shape has got its fine cubes the picture is larger: painted anew. */
  fit() {
    if (this.version === this.shape.version) return; this.version = this.shape.version; this.normals.value = this.shape.normals.value; const { low, data } = this.shape; const n = WIDE * low * 4; const out = this.data = new Uint8Array(n);
    const colours = new Uint8Array((this.shape.paint.length + 1) * 3); this.shape.paint.forEach((p, i) => colours.set(this.tone(p).map(byte), (i + 1) * 3));
    for (let i = 0; i < n; i += 4) { const t = (data[i] * 256 + data[i + 1]) * 3; out[i] = colours[t]; out[i + 1] = colours[t + 1]; out[i + 2] = colours[t + 2]; out[i + 3] = data[i + 3]; }
    this.map.value?.dispose(); const map = this.map.value = new DataTexture(out, WIDE, low); map.colorSpace = SRGBColorSpace; map.magFilter = LinearFilter; map.minFilter = LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 4; map.name = "person"; this.size.value.set(WIDE, low); this.key = ""; this.face(this.state, true); map.needsUpdate = true;
  }

  /** Eyes, lids, brows and mouth as they are at this moment; repainted only when something changes. @param {ReturnType<typeof faceState>} state */
  face(state, first = false) {
    const key = `${state.lids}${state.open}${state.smile}${state.brow}${state.round}`; if (key === this.key) return false; this.key = key; this.state = state; const { paint, faceDots } = this.shape; const drawn = this.drawn ??= faceDyed(this.shape.drawn, this.person.dyes); const made = new Map(); const { data } = this;
    for (let i = 0; i < faceDots.length; i += 2) { const t = faceDots[i + 1]; let c = made.get(t); if (!c) { const sub = t % 5; const p = paint[(t - sub) / 5 - 1]; c = faceTone(drawn, this.person.dyes[p.dye] ? { ...p, rgb: this.tone(p).map(byte) } : p, sub, state); made.set(t, c); } const o = faceDots[i] * 4; data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2]; }
    if (!first) this.map.value.needsUpdate = true; return true;
  }

  dispose() { this.map.value?.dispose(); this.material.dispose(); }
}
