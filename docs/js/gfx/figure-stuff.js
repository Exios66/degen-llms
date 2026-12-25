/**
 * What people and the things they carry are made of: one material for all of them, so that a person is one draw. Skin, cloth, hair, eyes, leather and metal
 * differ by the corners of the mesh (`tint`, `stuff`, see figures.js) and by pictures that lie in texture arrays, one slot a picture, on the card only
 * while somebody wears them.
 *
 *   figureStuff({ skinned })      the material; it goes through figureMaterial (traced/light.js), so a traced room lights it, and an old room's lamps do too
 *   sheets.need(layers)           a promise: these pictures are there   sheets.keep(layers) / sheets.drop(layers)   while somebody wears them
 *   sheets.sync(renderer)         before a draw: whatever has arrived goes to this renderer's card
 *
 * Two pictures a layer, both plain RGB: `c` colour, `n` relief (normal in red and green, y up; 0,0 is the top left dot). All sums are linear:
 *   skin           c * 2 * mix to tint2 where n.b says so (brows, shadow of a beard)      eyes, plain things   c * 2 * tint
 *   hair, lace     c.r * 2 * mix(tint, tint2, c.g * tint2.a), solid where n.b is over a half
 *   the rest       c.r * 2 * mix(tint, tint2, c.g * tint2.a), roughness stuff.z * n.b * 2
 */
import {
  DataArrayTexture, DataTexture, DoubleSide, FloatType, LinearFilter, LinearMipmapLinearFilter, MeshPhysicalMaterial, MeshStandardMaterial, NearestFilter, NoColorSpace, RGBAFormat,
  RepeatWrapping, SRGBColorSpace, Texture, Vector3,
} from "../../vendor/three.bundle.js";
import { figureMaterial } from "./traced/light.js";

export const KIND = { cloth: 0, skin: 1, hair: 2, eye: 3, leather: 4, metal: 5, satin: 6, sequins: 7, lace: 8, wool: 9, denim: 10, knit: 11, terry: 12, plain: 13, gloss: 14, straw: 15 };
/** Numbers of pictures the list may hold. */
const MOST = 256;
const at = new Vector3();

// ─── The weave, closer than a picture reaches ──────────────────────────────

const WEAVES = 8; const TILE = 128;
/** Which weave a kind of stuff has, how many metres a tile of it is, how deep. */
const WEAVE_OF = `
  vec3 weaveOf(int k) {
    if (k == 9) return vec3(1.0, 0.020, 0.55); if (k == 10) return vec3(1.0, 0.012, 0.9); if (k == 11) return vec3(2.0, 0.034, 0.9); if (k == 12) return vec3(3.0, 0.030, 1.0);
    if (k == 6) return vec3(4.0, 0.030, 0.22); if (k == 7) return vec3(5.0, 0.036, 1.5); if (k == 4) return vec3(6.0, 0.028, 0.5); if (k == 1) return vec3(7.0, 0.012, 0.10);
    if (k == 15) return vec3(0.0, 0.050, 1.2); if (k == 0 || k == 8) return vec3(0.0, 0.016, 0.5); return vec3(0.0, 1.0, 0.0);
  }`;

/** Heights of eight stuffs, each a tile that repeats: plain weave, twill, knit, terry, satin, sequins, leather, skin. */
function heights(kind, x, y, noise) {
  const { sin, abs, max, PI, hypot, floor } = Math; const T = 2 * PI;
  switch (kind) {
    case 0: { const over = (floor(x * 16) + floor(y * 16)) % 2; const a = abs(sin(x * 16 * PI)); const b = abs(sin(y * 16 * PI)); return (over ? a * 0.6 + b * 0.4 : b * 0.6 + a * 0.4) + noise(x, y, 24) * 0.35; }
    case 1: { const w = ((x * 20 + y * 20) % 1 + 1) % 1; return sin(w * PI) * 0.7 + abs(sin(y * 40 * PI)) * 0.2 + noise(x, y, 32) * 0.45; }
    case 2: { const u = (x * 10) % 1; const v = ((y * 12 + abs(u - 0.5) * 1.5) % 1 + 1) % 1; return sin(v * PI) * (0.4 + 0.6 * sin(((u * 2) % 1) * PI)) + noise(x, y, 40) * 0.2; }
    case 3: return noise(x, y, 26) * 0.8 + noise(x + 0.37, y + 0.11, 52) * 0.5;
    case 4: return noise(x * 0.25, y, 40) * 0.5 + sin(y * 60 * PI) * 0.12;
    case 5: { let best = 0; for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) { const r = floor(y * 8) + j; const cx = floor(x * 7 + (r & 1 ? 0.5 : 0)) + i - (r & 1 ? 0.5 : 0) + 0.5; const dx = x * 7 - cx; const dy = y * 8 - r - 0.5; const d = hypot(dx, dy * 0.95); if (d < 0.62) best = max(best, 0.4 + dy * 0.35 + 0.3 * (1 - d)); } return best; }
    case 6: return -abs(noise(x, y, 12)) * 0.9 - abs(noise(x + 0.5, y + 0.3, 24)) * 0.5 + 0.8;
    default: { const p = noise(x, y, 30); return -max(0, p - 0.18) * 1.6 + noise(x + 0.2, y + 0.7, 14) * 0.25; }
  }
}

function weaves() {
  const n = TILE; const data = new Uint8Array(n * n * 4 * WEAVES); const h = new Float32Array(n * n);
  const hash = (x, y, s) => { const k = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return (k - Math.floor(k)) * 2 - 1; };
  /** Smooth noise that repeats after `f` cells. */
  const noise = (x, y, f) => { const px = (((x * f) % f) + f) % f; const py = (((y * f) % f) + f) % f; const i = Math.floor(px); const j = Math.floor(py); const u = px - i; const v = py - j; const a = u * u * (3 - 2 * u); const b = v * v * (3 - 2 * v); const g = (p, q) => hash(p % f, q % f, f); return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; };
  for (let k = 0; k < WEAVES; k += 1) {
    for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) h[y * n + x] = heights(k, (x + 0.5) / n, (y + 0.5) / n, noise);
    for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) {
      const i = (k * n * n + y * n + x) * 4; const dx = h[y * n + ((x + 1) % n)] - h[y * n + ((x + n - 1) % n)]; const dy = h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x];
      data[i] = 127.5 - Math.max(-1, Math.min(1, dx)) * 127; data[i + 1] = 127.5 - Math.max(-1, Math.min(1, dy)) * 127; data[i + 2] = Math.max(0, Math.min(255, 128 + h[y * n + x] * 90)); data[i + 3] = 255;
    }
  }
  const map = new DataArrayTexture(data, n, n, WEAVES); map.format = RGBAFormat; map.wrapS = map.wrapT = RepeatWrapping; map.magFilter = LinearFilter; map.minFilter = LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 4; map.needsUpdate = true;
  return map;
}

// ─── Pictures ──────────────────────────────────────────────────────────────

/** An array whose slots are filled one at a time, straight from unpacked pictures. */
function rack(size, slots, color) {
  const map = new DataArrayTexture(null, size, size, slots); map.format = RGBAFormat; map.colorSpace = color ? SRGBColorSpace : NoColorSpace; map.wrapS = map.wrapT = RepeatWrapping;
  map.magFilter = LinearFilter; map.minFilter = LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 4; map.source.dataReady = false; map.needsUpdate = true;
  return map;
}

/** One size of pictures: its two arrays and who lies in which slot. */
class Shelf {
  constructor(size, slots, big) { this.big = big; this.size = size; this.slots = []; this.uniforms = big ? [{ value: null }, { value: null }] : [{ value: null }, { value: null }]; this._make(slots); }

  _make(slots) {
    this.count = slots; const [color, relief] = this.uniforms; color.value?.dispose(); relief.value?.dispose();
    color.value = rack(this.size, slots, true); relief.value = rack(this.size, slots, false); this.edition = (this.edition ?? 0) + 1;
  }

  /** A slot for a picture: a free one, else that of the picture nobody has worn for longest, else more slots. */
  take(sheet) {
    let slot = -1; let oldest = Infinity;
    for (let i = 0; i < this.count; i += 1) { const who = this.slots[i]; if (!who) { slot = i; break; } if (!who.worn && !who.due && who.left < oldest) { oldest = who.left; slot = i; } }
    if (slot < 0) { slot = this.count; this._make(this.count + Math.max(4, this.count >> 1)); }
    const old = this.slots[slot]; if (old) old.slot = -1;
    this.slots[slot] = sheet; sheet.slot = slot;
  }
}

/** Kept by every renderer apart: which pictures are already on its card. */
const cards = new WeakMap();

class Sheets {
  constructor() {
    this.list = []; this.sheets = []; this.url = null; this.small = false; this.stamp = 0; this.clock = 0;
    this.where = new DataTexture(new Float32Array(MOST * 4), MOST, 1, RGBAFormat, FloatType); this.where.minFilter = this.where.magFilter = NearestFilter; this.where.generateMipmaps = false;
    for (let i = 0; i < MOST; i += 1) this.where.image.data.set([-1, 0.5, 0, 0], i * 4);
    this.where.needsUpdate = true;
    this.uniforms = { tWhere: { value: this.where }, tPaint: { value: null }, tRelief: { value: null }, tPaintBig: { value: null }, tReliefBig: { value: null }, tWeave: { value: null } };
  }

  /** @param {{ name: string, big?: boolean }[]} list the pictures there are, in the order of their numbers @param {(name: string, kind: "c" | "n") => string} url */
  open(list, url, { small = this.small } = {}) {
    this.list = list; this.url = url; this.small = small; this._shelves();
  }

  _shelves() {
    if (this.shelf) return;
    this.uniforms.tWeave.value = weaves(); const half = this.small ? 2 : 1; this.shelf = new Shelf(512 / half, 14, false); this.large = new Shelf(1024 / half, 3, true);
    [this.uniforms.tPaint, this.uniforms.tRelief] = this.shelf.uniforms; [this.uniforms.tPaintBig, this.uniforms.tReliefBig] = this.large.uniforms;
  }

  _sheet(i) { return (this.sheets[i] ??= { i, slot: -1, worn: 0, left: 0, due: null, files: null, pictures: null, turn: 0, ...this.list[i] }); }

  /** How long a unit of a picture is on the body, for the weave. */
  measure(i, metres) { const { data } = this.where.image; if (Math.abs(data[i * 4 + 1] - metres) > 0.02) { data[i * 4 + 1] = metres; this.where.needsUpdate = true; } }

  keep(layers) { for (const i of layers) this._sheet(i).worn += 1; }

  drop(layers) { for (const i of layers) { const s = this._sheet(i); s.worn = Math.max(0, s.worn - 1); s.left = this.clock += 1; } }

  need(layers) { return Promise.all([...layers].map((i) => this._fetch(this._sheet(i)))); }

  async _fetch(sheet) {
    if (sheet.slot >= 0) { sheet.left = this.clock += 1; return sheet.due ?? undefined; }
    if (!sheet.due) {
      sheet.due = (async () => {
        sheet.files ??= await Promise.all(["c", "n"].map(async (k) => { const r = await fetch(this.url(sheet.name, k)); if (!r.ok) throw new Error(`${sheet.name}_${k}.webp: ${r.status}`); return r.blob(); }));
        const shelf = sheet.big ? this.large : this.shelf; await this._unpack(sheet, shelf.size);
        shelf.take(sheet); sheet.turn = this.stamp += 1; const { data } = this.where.image; data[sheet.i * 4] = sheet.slot; data[sheet.i * 4 + 2] = sheet.big ? 1 : 0;
        for (const other of this.sheets) if (other && other.slot < 0) data[other.i * 4] = -1;
        this.where.needsUpdate = true;
      })().finally(() => { sheet.due = null; });
      // A picture that cannot be had is tried again by the next who wants it.
      sheet.due.catch(() => { sheet.files = null; });
    }
    return sheet.due;
  }

  async _unpack(sheet, size) {
    const how = { premultiplyAlpha: "none", colorSpaceConversion: "none" };
    sheet.pictures = await Promise.all(sheet.files.map(async (blob) => { const full = await createImageBitmap(blob, how); if (full.width === size) return full; const fit = await createImageBitmap(full, { ...how, resizeWidth: size, resizeHeight: size, resizeQuality: "high" }); full.close(); return fit; }));
    clearTimeout(sheet.wait); sheet.wait = setTimeout(() => { sheet.pictures?.forEach((p) => p.close()); sheet.pictures = null; }, 20000);
  }

  /** Whether everything in use is on this renderer's card; what has been let go of meanwhile is unpacked again. */
  async settle(renderer, layers) { const card = this._card(renderer); await Promise.all([...layers].map(async (i) => { const s = this._sheet(i); if (s.slot >= 0 && card.has.get(s) !== this._mark(s) && !s.pictures) await this._unpack(s, (s.big ? this.large : this.shelf).size); })); this.sync(renderer); }

  _mark(sheet) { return sheet.turn * 64 + (sheet.big ? this.large : this.shelf).edition; }

  _card(renderer) {
    let card = cards.get(renderer); const { gl } = card ?? {};
    // After a lost context everything is sent again.
    const there = renderer.properties?.get(this.where)?.__webglTexture; if (!card || (gl && there && gl !== there)) cards.set(renderer, card = { has: new Map(), stamp: -1 }); if (there) card.gl = there;
    return card;
  }

  sync(renderer) {
    const card = this._card(renderer); const { shelf, large } = this; if (!shelf) return;
    if (card.stamp === this.stamp && card.a === shelf.edition && card.b === large.edition && !card.owed) return;
    let owed = false;
    for (const own of [shelf, large]) {
      const fresh = own.slots.filter((s) => s && card.has.get(s) !== this._mark(s)); const ready = fresh.filter((s) => s.pictures); if (fresh.length > ready.length) { owed = true; for (const s of fresh) if (!s.pictures && !s.again) { s.again = true; this._unpack(s, own.size).finally(() => { s.again = false; }); } }
      own.uniforms.forEach(({ value: map }, k) => ready.forEach((s, i) => {
        // The smaller copies are made once, after the last picture.
        map.generateMipmaps = i === ready.length - 1; const from = new Texture(s.pictures[k]); renderer.copyTextureToTexture(from, map, null, at.set(0, 0, s.slot)); map.generateMipmaps = true;
      }));
      for (const s of ready) card.has.set(s, this._mark(s));
    }
    card.stamp = this.stamp; card.a = shelf.edition; card.b = large.edition; card.owed = owed;
  }

  /** What the arrays take on the card. */
  get bytes() { const of = (s) => (s ? s.size * s.size * 4 * 1.334 * s.count * 2 : 0); return of(this.shelf) + of(this.large); }
}

export const sheets = new Sheets();

// ─── The material ──────────────────────────────────────────────────────────

const VERT_HEAD = `#include <common>
  attribute vec4 tint, tint2, stuff;
  #ifdef FIGURE_FACE
    attribute vec4 fxBlink, fxOpen, fxSmile, fxBrow;
  #endif
  uniform highp sampler2D tWhere;
  varying vec3 vTint; varying vec4 vTint2, vStuff, vPlace;`;
/** The four numbers of the face lie in the last bone but one, where no bone is. */
const FACE = `#include <begin_vertex>
  #ifdef FIGURE_FACE
    { mat4 f = getBoneMatrix(62.0); vec4 w = f[0]; if (w.x + abs(w.y) + abs(w.z) + abs(w.w) > 0.001) transformed += (fxBlink.xyz * w.x + fxOpen.xyz * w.y + fxSmile.xyz * w.z + fxBrow.xyz * w.w) * f[1].x; }
  #endif
  { vec4 where = texelFetch(tWhere, ivec2(int(stuff.x * 255.0 + 0.5), 0), 0); vPlace = vec4(uv, where.x + where.z * 1000.0, where.y); vTint = pow(tint.rgb, vec3(2.2)); vTint2 = vec4(pow(tint2.rgb, vec3(2.2)), tint2.a); vStuff = vec4(stuff.x, stuff.y * 255.0, stuff.z, stuff.w); }`;

const FRAG_HEAD = `#include <common>
  precision highp sampler2DArray;
  uniform sampler2DArray tPaint, tRelief, tPaintBig, tReliefBig, tWeave; varying vec3 vTint; varying vec4 vTint2, vStuff, vPlace;
  float fgSkin = 0.0, fgCloth = 0.0, fgHair = 0.0, fgEye = 0.0; vec3 fgFibre = vec3(0.0, 1.0, 0.0); int fgKind; vec3 fgRelief; float fgFine = 0.0;
  ${WEAVE_OF}`;
const MAP = `
  { fgKind = int(vStuff.y + 0.5); vec2 q = vPlace.xy, dx = dFdx(q), dy = dFdy(q); vec3 paint = vec3(0.5, 0.0, 0.5); fgRelief = vec3(0.5, 0.5, fgKind == 1 ? 0.0 : 0.5); float slot = vPlace.z; float dots = 512.0;
    if (slot > 900.0) { vec3 a = vec3(q, slot - 1000.0); if (a.z > -0.5) { paint = textureGrad(tPaintBig, a, dx, dy).rgb; fgRelief = textureGrad(tReliefBig, a, dx, dy).rgb; } dots = 1024.0; }
    else if (slot > -0.5) { vec3 a = vec3(q, slot); paint = textureGrad(tPaint, a, dx, dy).rgb; fgRelief = textureGrad(tRelief, a, dx, dy).rgb; }
    if (slot < -0.5) { paint = vec3(0.5, 0.0, 0.5); if (fgKind == 1) paint = vec3(0.5); if (fgKind == 2 || fgKind == 8) fgRelief.b = 1.0; }
    if (fgKind == 3 || fgKind >= 13 && fgKind < 15) { if (slot < -0.5) paint = vec3(0.5); }
    if (fgKind == 1) diffuseColor.rgb = mix(paint * 2.0 * vTint, vTint2.rgb, fgRelief.b * vTint2.a); else if (fgKind == 3 || fgKind == 13 || fgKind == 14) diffuseColor.rgb = paint * 2.0 * vTint; else diffuseColor.rgb = paint.r * 2.0 * mix(vTint, vTint2.rgb, paint.g * vTint2.a);
    fgSkin = fgKind == 1 ? 1.0 : 0.0; fgHair = fgKind == 2 ? 1.0 : 0.0; fgEye = fgKind == 3 ? 1.0 : 0.0; fgCloth = (fgKind == 0 || fgKind >= 8 && fgKind <= 12) ? 1.0 : 0.0;
    if (fgKind == 2 || fgKind == 8) {
      // The smaller copies of a picture thin hair out; it is thickened again by as much.
      float shrunk = max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy)) * dots * dots)); diffuseColor.a = clamp((fgRelief.b - 0.5) * (1.0 + shrunk * 0.35) + 0.5 + shrunk * 0.05, 0.0, 1.0); }
    diffuseColor.rgb *= mix(1.0, vStuff.w, 0.85); }`;
const NORMAL = `
  { // The frame of the picture on the body, from how both run over the screen; no tangents are stored.
    float side = faceDirection;
    // A lock of hair shines like the head it lies on, whichever side of it is seen.
    if (fgKind == 2) { normal *= faceDirection; side = 1.0; vec3 v = normalize(vViewPosition); float d = dot(normal, v); if (d < 0.12) normal = normalize(normal + v * (0.12 - d)); }
    vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec2 dx = dFdx(vPlace.xy), dy = dFdy(vPlace.xy); vec3 across = cross(py, normal), up = cross(normal, px);
    vec3 T = across * dx.x + up * dy.x, B = across * dx.y + up * dy.y; float big = max(dot(T, T), dot(B, B)); float inv = big > 0.0 ? inversesqrt(big) * side : 0.0; fgFibre = -B * inv;
    vec2 s = (fgRelief.xy - 0.50196) * 2.0; s.y = -s.y; vec3 w = weaveOf(fgKind);
    if (w.z > 0.0 && vPlace.w > 0.0) {
      vec2 at = vPlace.xy * vPlace.w / w.y; float far = max(length(dFdx(at)), length(dFdy(at))) * ${TILE.toFixed(1)}; vec3 t = texture(tWeave, vec3(at, w.x)).rgb; float k = w.z * (1.0 - smoothstep(1.5, 7.0, far));
      s += (t.xy - 0.5) * k; fgFine = (t.z - 0.5) * k; roughnessFactor = clamp(roughnessFactor + fgFine * 0.25, 0.04, 1.0);
      if (fgCloth > 0.0) diffuseColor.rgb *= 1.0 + fgFine * 0.35;
    }
    normal = normalize(normal + (T * s.x + B * s.y) * inv); }`;
/** What each kind of stuff does with light that is not its colour. */
const STUFF = `#include <lights_physical_fragment>
  #ifdef USE_CLEARCOAT
    material.clearcoat = fgKind == 3 ? 1.0 : fgKind == 14 ? 0.9 : fgKind == 4 ? 0.35 : fgKind == 7 ? 0.5 : 0.0; material.clearcoatRoughness = fgKind == 3 ? 0.03 : fgKind == 4 ? 0.28 : 0.12;
  #endif
  #ifdef USE_SHEEN
    material.sheenColor = fgCloth > 0.0 || fgKind == 6 ? mix(vec3(0.06), diffuseColor.rgb, 0.5) * (fgKind == 12 || fgKind == 11 ? 0.9 : fgKind == 6 ? 0.35 : 0.5) : vec3(0.0); material.sheenRoughness = fgKind == 6 ? 0.35 : 0.55;
  #endif
  if (fgSkin > 0.0) { material.specularColor *= 0.72; }`;

/** @param {{ skinned?: boolean, plain?: boolean }} [options] `plain`: without lacquer and sheen, for weak hardware */
export function figureStuff({ skinned = true, plain = false } = {}) {
  sheets._shelves();
  const material = plain ? new MeshStandardMaterial() : new MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.05, sheen: 1, sheenRoughness: 0.5, sheenColor: 0x808080 });
  material.name = skinned ? "figures" : "figure-things"; material.side = DoubleSide; material.shadowSide = DoubleSide; material.alphaTest = 0.5; material.alphaToCoverage = true; material.roughness = 1; material.metalness = 1; material.envMapIntensity = 1;
  if (skinned) material.defines = { ...material.defines, FIGURE_FACE: 1 };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, sheets.uniforms);
    shader.vertexShader = shader.vertexShader.replace("#include <common>", VERT_HEAD).replace("#include <begin_vertex>", FACE);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", FRAG_HEAD)
      .replace("#include <map_fragment>", MAP)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp(vStuff.z * (fgKind == 1 || fgKind == 2 || fgKind == 3 || fgKind == 8 || fgKind == 13 ? 1.0 : fgRelief.b * 2.0), 0.03, 1.0);")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = fgKind == 5 ? 1.0 : fgKind == 7 ? 0.75 : 0.0;")
      .replace("#include <normal_fragment_maps>", NORMAL)
      .replace("#include <lights_physical_fragment>", STUFF);
  };
  material.customProgramCacheKey = () => `people:${skinned}:${plain}`;
  return figureMaterial(material, { kind: "mixed" });
}
