/**
 * A person of cubes: their pieces out of docs/assets/people/vox (scripts/realism/voxel/people.py), one skinned mesh in which every piece hangs on one slot, and
 * their colours, one dot a face of a cube, painted for each person on their own: skin, hair and the dyes of the clothes, and the face, which changes (figure-face.js).
 *
 *   const shape = new Shape(); shape.add(bytes)      once for the small file (cubes of 2.5 and 5 cm), again for the fine one (1.25 cm, head and hands 1 cm)
 *   shape.geometry, shape.ranges, shape.slots         one of each for everybody who has this body
 *   const skin = new Skin(shape, { look, dyes, who }, { plain });   skin.material; skin.face(state)
 */
import { BufferAttribute, BufferGeometry, DataTexture, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace, Sphere, Vector2, Vector3 } from "../../vendor/three.bundle.js";
import { beardTone, faceTone, faceState } from "./figure-face.js";
import { cubeStuff } from "./figure-stuff.js";
import { Atlas, readVox } from "./voxel/vox-file.js";

/** Dots a row of the picture of somebody's colours. */
const WIDE = 512;

const light = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4); const coded = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const byte = (c) => Math.max(0, Math.min(255, Math.round(coded(Math.max(0, Math.min(1, c))) * 255)));

/** An atlas for people: many small fields, seldom seen so small that a wide margin is of use. */
class Numbers extends Atlas {
  field(w, h, paint) {
    const [x, y] = this.place(w + 2, h + 2); const { data, width } = this; const row = (w + 2) * 4; const top = (x + y * width) * 4; const line = width * 4;
    for (let v = 0; v < h; v += 1) { const o = top + (v + 1) * line; for (let u = 0; u < w; u += 1) paint(v * w + u, data, o + (u + 1) * 4); data.copyWithin(o, o + 4, o + 8); data.copyWithin(o + (w + 1) * 4, o + w * 4, o + (w + 1) * 4); }
    data.copyWithin(top, top + line, top + line + row); data.copyWithin(top + (h + 1) * line, top + h * line, top + h * line + row); return [x + 1, y + 1];
  }
}

/** How far the small steps along a piece turn their face outwards: wholly where limbs taper, in part on the trunk and on skirts. */
const ROUND = [[/^(arm|fore|thigh|shin)[LR]$/, 0.94], [/^(hips|mid|top|skirt\d)$/, 0.55]];
/** A cheek is a stair of cubes, whose steps look forwards and sideways by turns: under a lamp that is a cheek full of stripes. Half of each face's light is that of the round head it belongs to. */
function rounded(geometry, much = 0.55) {
  const p = geometry.attributes.position.array; const n = geometry.attributes.normal.array; const { min, max } = geometry.boundingBox; const mid = [(min.x + max.x) / 2, min.y * 0.45 + max.y * 0.55, (min.z + max.z) / 2]; const half = [(max.x - min.x) / 2, (max.y - min.y) / 2, (max.z - min.z) / 2];
  for (let i = 0; i < p.length / 3; i += 1) {
    const out = mid.map((m, c) => (p[i * 3 + c] - m) / half[c] ** 1.5); const long = Math.hypot(...out) || 1; const own = [0, 1, 2].map((c) => n[i * 4 + c] / 127); const into = Math.min(0, own.reduce((sum, v, c) => sum + (v * out[c]) / long, 0)); // under the chin and brow only what does not look into the head
    const now = own.map((v, c) => v * (1 - much - into * much) + (out[c] / long) * much); const size = Math.hypot(...now) || 1; for (let c = 0; c < 3; c += 1) n[i * 4 + c] = Math.round((now[c] / size) * 127);
  }
}
/**
 * A sleeve that tapers ends in steps one cube deep. They look along the arm, so the light finds them dark while all round them is bright: a sleeve full of dots.
 * They are given the light of the cloth round them. @param {{ name: string, cell: number, geometry: BufferGeometry }} part
 */
function soften({ name, cell, geometry }) {
  if (name === "head" && geometry) { rounded(geometry); return; }
  const much = ROUND.find(([kind]) => kind.test(name))?.[1]; if (!much || !geometry) return; const p = geometry.attributes.position.array; const n = geometry.attributes.normal.array; const { min, max } = geometry.boundingBox; const mx = (min.x + max.x) / 2; const mz = (min.z + max.z) / 2;
  for (let i = 0; i < p.length / 3; i += 4) {
    if (!n[i * 4 + 1]) continue; let [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity]; for (let k = i; k < i + 4; k += 1) { x0 = Math.min(x0, p[k * 3]); x1 = Math.max(x1, p[k * 3]); z0 = Math.min(z0, p[k * 3 + 2]); z1 = Math.max(z1, p[k * 3 + 2]); }
    if (Math.min(x1 - x0, z1 - z0) > cell * 1.5) continue; const x = (x0 + x1) / 2 - mx; const z = (z0 + z1) / 2 - mz; const far = Math.hypot(x, z) || 1; const up = Math.sign(n[i * 4 + 1]) * (1 - much); const long = Math.hypot(much, up);
    for (let k = i; k < i + 4; k += 1) { n[k * 4] = Math.round((x / far) * much / long * 127); n[k * 4 + 1] = Math.round(up / long * 127); n[k * 4 + 2] = Math.round((z / far) * much / long * 127); }
  }
}

/** The cubes of a body, from one or two files. */
export class Shape {
  constructor() { this.atlas = new Numbers(WIDE, 32); this.parts = new Map(); this.slots = []; this.paint = null; this.figure = null; this.measures = null; this.geometry = null; this.version = 0; }

  /** @param {ArrayBuffer | Uint8Array} bytes a file without its gzip */
  add(bytes) {
    // Both files count the same paints, the small one a few more at the end.
    // The tones of the files are numbers in the list of paints: the atlas keeps numbers, the colours come later, for each person.
    const { header, parts } = readVox(bytes, { atlas: this.atlas }); if (header.paint.length > (this.paint?.length ?? 0)) this.paint = header.paint; this.figure ??= header.figure ?? null; this.measures ??= header.measures ?? null;
    for (const part of parts) {
      soften(part); if (!this.parts.has(part.level)) this.parts.set(part.level, []); this.parts.get(part.level).push(part);
      if (!this.slots.some((s) => s.name === part.name)) { const { name, bone, frame, origin, pivot, high, under, walls, legs } = part; let back; if (/^foot[LR]$/.test(name)) { back = 0; const { array, count } = part.geometry.attributes.position; for (let i = 0; i < count; i += 1) back = Math.min(back, array[i * 3 + 2]); } this.slots.push({ name, bone, frame, origin, pivot, high, under, walls, legs, back }); }
    }
    this._join(); this.version += 1; this.atlas.map.value.dispose(); return this;
  }

  /** All levels in one mesh, the finest first; whoever is drawn shows one of them. */
  _join() {
    const all = [...this.parts.keys()].sort((a, b) => a - b).map((level) => [level, this.parts.get(level).filter((p) => p.geometry)]); let points = 0; let corners = 0; for (const [, list] of all) for (const { geometry: g } of list) { points += g.attributes.position.count; corners += g.index.count; }
    const data = { position: new Float32Array(points * 3), normal: new Int8Array(points * 4), _cell: new Int16Array(points * 4), _look: new Uint8Array(points * 4), _texel: new Uint16Array(points * 2) }; const slot = new Uint8Array(points * 4); const pull = new Uint8Array(points * 4); const index = new Uint32Array(corners); const at = {}; let base = 0; let to = 0;
    for (const [level, list] of all) {
      const from = to;
      for (const { geometry: g, name } of list) {
        const n = g.attributes.position.count; const s = this.slots.findIndex((x) => x.name === name); for (const [key, out] of Object.entries(data)) out.set(g.attributes[key].array, base * (out.length / points)); for (let i = base; i < base + n; i += 1) { slot[i * 4] = s; pull[i * 4] = 255; }
        const own = g.index.array; for (let i = 0; i < own.length; i += 1) index[to + i] = own[i] + base; base += n; to += own.length;
      }
      at[level] = [from, to - from];
    }
    const g = new BufferGeometry(); for (const [key, out] of Object.entries(data)) g.setAttribute(key, new BufferAttribute(out, out.length / points, out instanceof Int8Array || key === "_look")); g.setAttribute("skinIndex", new BufferAttribute(slot, 4)); g.setAttribute("skinWeight", new BufferAttribute(pull, 4, true)); g.setIndex(new BufferAttribute(index, 1)); g.boundingSphere = new Sphere(new Vector3(0, 0.95, 0), 1.6);
    this.geometry?.dispose(); this.geometry = g; this.fine = Boolean(at[0]); this.ranges = [at[0] ?? at[1], at[1], at[2]];
    // Which dots of the picture belong to the face and move.
    const live = this.paint.map((p, i) => (p.zone && /^(eyes|mouth)/.test(p.zone) ? i + 1 : 0)).filter(Boolean); const wanted = new Set(live); const { data: dots } = this.atlas; this.faceDots = []; for (let i = 0; i < this.atlas.low * WIDE; i += 1) { const t = dots[i * 4] * 256 + dots[i * 4 + 1]; if (wanted.has(t) && dots[i * 4 + 3]) this.faceDots.push(i, t); }
  }

  dispose() { this.geometry?.dispose(); this.atlas.dispose(); }
}

/** The colours of one person on a shape, as a picture and a material of their own (the program is the same for all). */
export class Skin {
  /** @param {Shape} shape @param {{ look: object, dyes: (number[] | null)[], who: object, seed: number }} person @param {{ plain?: boolean }} [options] */
  constructor(shape, person, { plain = false } = {}) { this.shape = shape; this.person = person; this.map = { value: null }; this.size = { value: new Vector2() }; this.version = -1; this.key = ""; this.state = faceState(); this.material = cubeStuff(this, { plain }); this.fit(); }

  /** Colour of a paint as light: what takes a dye has it, and lighter or darker threads of it. */
  tone(p) {
    const { dyes } = this.person; let c = p.dye !== undefined && dyes[p.dye] ? dyes[p.dye] : p.rgb.map((v) => light(v / 255)); if (p.zone === "beard") c = beardTone(this.person, c, this.tuft); if (p.zone === "cheek") c = [c[0] * 1.03, c[1] * 0.9, c[2] * 0.88];
    // Black cloth is a dark grey in any light, with folds: or nobody would see its lapels.
    const k = p.light ?? 1; const dark = p.stuff === "cloth" ? 0.036 * Math.exp(-(0.3 * c[0] + 0.6 * c[1] + 0.1 * c[2]) / 0.014) : 0; const lift = dark + (k - 1) * (0.012 + dark * 1.1); return c.map((v) => v * k + lift);
  }

  get tuft() { return this.person.dyes[2] ?? this.shape.paint.find((p) => p.stuff === "hair")?.rgb.map((v) => light(v / 255)) ?? [0.03, 0.02, 0.015]; }

  /** After the shape has got its fine cubes the picture is larger: painted anew. */
  fit() {
    if (this.version === this.shape.version) return; this.version = this.shape.version; const { atlas } = this.shape; const height = atlas.low; const n = WIDE * height; const out = this.data = new Uint8Array(n * 4); const { data } = atlas;
    this.colours = new Uint8Array((this.shape.paint.length + 1) * 3); this.shape.paint.forEach((p, i) => this.colours.set(this.tone(p).map(byte), (i + 1) * 3)); const { colours } = this;
    for (let i = 0; i < n * 4; i += 4) { const t = (data[i] * 256 + data[i + 1]) * 3; out[i] = colours[t]; out[i + 1] = colours[t + 1]; out[i + 2] = colours[t + 2]; out[i + 3] = data[i + 3]; }
    this.map.value?.dispose(); const map = this.map.value = new DataTexture(out, WIDE, height); map.colorSpace = SRGBColorSpace; map.magFilter = LinearFilter; map.minFilter = LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 4; map.name = "person"; this.size.value.set(WIDE, height); this.key = ""; this.face(this.state, true); map.needsUpdate = true;
  }

  /** Eyes, lids, brows and lips as they are at this moment; repainted only when a cube changes. @param {ReturnType<typeof faceState>} state */
  face(state, first = false) {
    const key = `${state.lids}${state.x},${state.y}${state.open}${state.smile},${state.brow}${state.round}`; if (key === this.key) return false; this.key = key; this.state = state;
    const { paint, faceDots } = this.shape; const made = new Map(); const { data } = this; const skin = this.tone(paint[0]); const hair = this.tuft;
    for (let i = 0; i < faceDots.length; i += 2) { const t = faceDots[i + 1]; let c = made.get(t); if (!c) { const p = paint[t - 1]; c = faceTone(p.zone, p.cell, state, { skin, hair, person: this.person }).map(byte); made.set(t, c); } const o = faceDots[i] * 4; data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2]; }
    if (!first) this.map.value.needsUpdate = true; return true;
  }

  dispose() { this.map.value?.dispose(); this.material.dispose(); }
}

