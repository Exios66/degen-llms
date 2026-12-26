/**
 * The materials of traced rooms, by the name they carry in the model: docs/assets/world/materials.json, the room's own `materials` on top.
 *   map, normal, orm   pictures in docs/assets/world/tex, in small for low graphics in tex/low (scripts/realism/small.py) (orm: hollows, roughness, metal); `size` metres that one of them covers
 *   color, rough, metal, specular, clearcoat, sheen    factors, on top of the pictures
 *   detail             "stone" | "plaster" | "cloth" | "leather" | "metal": fine structure for a close look, drawn here
 *   mirror 0..1        a polished floor: how much of the true reflection is to be seen in it
 *   emit [r, g, b]     light it sends out, in the units of the lightmaps, times its picture and the colours of its corners
 *   reels              the picture is a slot machine's screens, whose reels turn with the symbols of this other picture (reels.js)
 * A picture whose name has a "/" in it belongs to a single room and lies beside tex: "pictures/casino_carpet_c.webp", in small "pictures/casino_carpet_c.small.webp".
 *   glass, alpha       a pane; "mask" for leaves, "blend" for veils; `double`: seen from behind as well (leaves always are)
 */
import {
  CustomBlending, DataTexture, DoubleSide, FrontSide, LinearFilter, LinearMipmapLinearFilter, MeshPhysicalMaterial, MeshStandardMaterial, NoColorSpace, OneFactor,
  OneMinusSrcAlphaFactor, RepeatWrapping, SRGBColorSpace, Texture,
} from "../../../vendor/three.bundle.js";
import { loadPicture } from "./room-files.js";
import { worldMaterial } from "./light.js";
import { turning } from "./reels.js";

// ─── Fine structure ──────────────────────────────────────────────────────

const N = 256;
/** Dice that close at the edges of a tile. */
function dice(seed) { let s = seed; const roll = new Float32Array(4096); for (let i = 0; i < 4096; i += 1) { s = (s * 16807) % 2147483647; roll[i] = s / 2147483647; } return (x, y, cells) => roll[((((y % cells) + cells) % cells) * 61 + (((x % cells) + cells) % cells) * 17 + cells * 7) & 4095]; }
const ease = (t) => t * t * (3 - 2 * t);
function bumps(rnd, u, v, cells) {
  const x = u * cells; const y = v * cells; const [i, j] = [Math.floor(x), Math.floor(y)]; const [f, g] = [ease(x - i), ease(y - j)];
  const a = rnd(i, j, cells) * (1 - f) + rnd(i + 1, j, cells) * f; const b = rnd(i, j + 1, cells) * (1 - f) + rnd(i + 1, j + 1, cells) * f; return a * (1 - g) + b * g;
}
/** Distance to the nearest and the second nearest of points strewn one to a cell. */
function pebbles(rnd, u, v, cells) {
  const x = u * cells; const y = v * cells; const [i, j] = [Math.floor(x), Math.floor(y)]; let one = 9; let two = 9;
  for (let b = -1; b < 2; b += 1) for (let a = -1; a < 2; a += 1) { const d = Math.hypot(i + a + 0.15 + 0.7 * rnd(i + a, j + b, cells) - x, j + b + 0.15 + 0.7 * rnd(i + a + 31, j + b + 7, cells) - y); if (d < one) { two = one; one = d; } else if (d < two) two = d; }
  return [one, two];
}
const TAU = 2 * Math.PI;
/** Height 0..1 over the tile, tiles to the metre, depth of the bumps, and how much the hollows add to the roughness. */
const KINDS = {
  stone: { every: 3.1, bump: 0.10, rough: 0.05, height: (r, u, v) => 0.5 * bumps(r, u, v, 16) + 0.3 * bumps(r, u, v, 48) + 0.2 * bumps(r, u, v, 128) },
  plaster: { every: 2.2, bump: 0.16, rough: 0.04, height: (r, u, v) => 0.6 * bumps(r, u, v, 22) + 0.25 * bumps(r, u, v, 60) + 0.15 * bumps(r, u, v, 128) },
  cloth: { every: 9, bump: 0.75, rough: 0.05, height: (r, u, v) => { const [x, y] = [u * 32, v * 32]; const over = (Math.floor(x) + Math.floor(y)) % 2; const a = Math.sin((x % 1) * Math.PI); const b = Math.sin((y % 1) * Math.PI); return (over ? a * (0.62 + 0.38 * b) : b * (0.62 + 0.38 * a)) * 0.85 + 0.15 * bumps(r, u, v, 128); } },
  leather: { every: 7, bump: 0.4, rough: 0.08, height: (r, u, v) => { const [a, b] = pebbles(r, u, v, 26); return Math.min(1, (b - a) * 2.1) * 0.8 + 0.2 * bumps(r, u, v, 90); } },
  metal: { every: 5, bump: 0.05, rough: 0.16, height: (r, u, v) => 0.55 * bumps(r, u, v * 0.06, 128) + 0.25 * bumps(r, u, v, 24) + 0.2 * (0.5 + 0.5 * Math.sin(TAU * (u * 3 + bumps(r, u, v, 5)))) },
};
const sheets = new Map();
function detailOf(kind) {
  const spec = KINDS[kind]; if (!spec) return null;
  if (!sheets.has(kind)) {
    const rnd = dice(kind.length * 977 + 5); const h = new Float32Array(N * N); for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) h[y * N + x] = spec.height(rnd, x / N, y / N);
    const data = new Uint8Array(N * N * 4); const at = (x, y) => h[((y + N) % N) * N + ((x + N) % N)]; const byte = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
    for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) { const i = (y * N + x) * 4; data[i] = byte(0.5 + (at(x + 1, y) - at(x - 1, y)) * 0.9); data[i + 1] = byte(0.5 + (at(x, y + 1) - at(x, y - 1)) * 0.9); data[i + 2] = byte(at(x, y)); data[i + 3] = 255; }
    const map = new DataTexture(data, N, N); map.name = `detail-${kind}`; map.wrapS = map.wrapT = RepeatWrapping; map.minFilter = LinearMipmapLinearFilter; map.magFilter = LinearFilter; map.generateMipmaps = true; map.anisotropy = 4; map.needsUpdate = true; sheets.set(kind, map);
  }
  return { map: sheets.get(kind), scale: spec.every, bump: spec.bump, rough: spec.rough };
}

// ─── Pictures ────────────────────────────────────────────────────────────

/** Pictures on the card, shared by all rooms; those no room has used lately are let go. */
const shelf = new Map();
const SPARE = 24;
function shrink(bitmap, most) {
  const large = Math.max(bitmap.width, bitmap.height); if (large <= most) return bitmap;
  return createImageBitmap(bitmap, { resizeWidth: Math.round((bitmap.width * most) / large), resizeHeight: Math.round((bitmap.height * most) / large), resizeQuality: "high", colorSpaceConversion: "none", premultiplyAlpha: "none" }).then((small) => { bitmap.close(); return small; });
}
function picture(file, { colour, most, small }) {
  const key = `${file}@${most}`; let entry = shelf.get(key); const own = file.includes("/"); const large = own ? file : `tex/${file}`;
  if (!entry) {
    const map = new Texture(); map.name = file; map.flipY = false; map.wrapS = map.wrapT = RepeatWrapping; map.anisotropy = 8; map.colorSpace = colour ? SRGBColorSpace : NoColorSpace;
    entry = { map, users: 0, ready: (small ? loadPicture(own ? file.replace(/(\.\w+)$/, ".small$1") : `tex/low/${file}`).catch(() => loadPicture(large)) : loadPicture(large)).then((b) => shrink(b, most)).then((bitmap) => { map.image = bitmap; map.needsUpdate = true; }) };
    entry.ready.catch((error) => { console.warn(error); shelf.delete(key); }); shelf.set(key, entry);
  }
  shelf.delete(key); shelf.set(key, entry); entry.users += 1; return entry;
}
function tidy() {
  const free = [...shelf].filter(([, e]) => !e.users);
  for (const [key, entry] of free.slice(0, Math.max(0, free.length - SPARE))) { shelf.delete(key); entry.map.image?.close?.(); entry.map.dispose(); }
}

/** What differs between the graphics levels: longest side of a picture, fine structure, second gloss layer, true mirror. */
const FINE = { low: { most: 512, small: true, detail: false, coat: false }, medium: { most: 1024, detail: true, coat: true }, high: { most: 2048, detail: true, coat: true }, ultra: { most: 2048, detail: true, coat: true } };

// ─── The library ─────────────────────────────────────────────────────────

export class Materials {
  /** @param {Record<string, object>} library @param {string} quality */
  constructor(library, quality) { this.library = library; this.fine = FINE[quality] ?? FINE.medium; this.made = new Map(); this.held = []; this.waiting = []; }

  /**
   * @param {string} name @param {MeshStandardMaterial | null} own what the model itself says, for names the library does not know
   * @param {{ lightMap?: object, atlas?: number, cut?: boolean, color?: boolean, spread?: boolean, hollow?: boolean, probe?: object, probeAt?: number, live?: object, glow?: object, lamp?: string, screen?: object, floor?: boolean }} [use]
   */
  get(name, own, use = {}) {
    const key = [name, use.atlas ?? "", use.cut ? 1 : 0, use.color ? 1 : 0, use.spread ? 1 : 0, use.hollow ? 1 : 0, use.probeAt ?? 0, use.lamp ?? "", use.floor ? 1 : 0, use.whole ? 1 : 0, use.screen?.map.uuid ?? ""].join("|");
    if (!this.made.has(key)) this.made.set(key, this._make(name, this.library[name], own, use));
    return this.made.get(key);
  }

  _picture(file, colour, size, scale = 1) {
    const entry = picture(file, { colour, most: Math.max(256, this.fine.most * scale), small: this.fine.small }); this.held.push(entry); this.waiting.push(entry.ready.catch(() => {}));
    if (size) entry.map.repeat.setScalar(1 / size); return entry.map;
  }

  _make(name, spec, own, { lightMap = null, cut = false, color = false, spread = false, hollow = false, probe = null, live = null, glow = null, screen = null, floor = false }) {
    const { fine } = this; const from = spec ?? {}; const glass = from.glass ?? /glass/i.test(name); const coat = fine.coat ? from.clearcoat ?? 0 : 0; const rich = coat || (fine.coat && from.sheen) || from.specular != null;
    const material = rich ? new MeshPhysicalMaterial() : new MeshStandardMaterial(); material.name = name; const size = from.size ?? 0;
    if (spec) { if (from.color) material.color.setRGB(...from.color); material.roughness = from.rough ?? 0.6; material.metalness = from.metal ?? 0; } else if (own) { material.color.copy(own.color); material.roughness = own.roughness; material.metalness = own.metalness; material.emissive.copy(own.emissive).multiplyScalar(own.emissiveIntensity ?? 1); }
    if (from.map) material.map = this._picture(from.map, true, size);
    if (from.normal) { material.normalMap = this._picture(from.normal, false, size); material.normalScale.setScalar(from.bump ?? 1); }
    if (from.orm) { material.roughnessMap = material.metalnessMap = material.aoMap = this._picture(from.orm, false, size, 0.5); if (from.metal === 0) material.metalnessMap = null; }
    if (coat) { material.clearcoat = coat; material.clearcoatRoughness = from.coatRough ?? 0.06; }
    if (fine.coat && from.sheen) { material.sheen = from.sheen; material.sheenRoughness = 0.5; material.sheenColor.copy(material.color).lerp(material.color.clone().setRGB(1, 1, 1), 0.45); }
    if (from.specular != null && material.isMeshPhysicalMaterial) material.specularIntensity = from.specular;
    if (from.emit) { material.emissive.setRGB(...from.emit); if (material.map) material.emissiveMap = material.map; }
    if (screen) { material.emissive.setRGB(1, 1, 1).multiplyScalar(screen.power ?? 1); material.emissiveMap = screen.map; material.color.setRGB(0.01, 0.01, 0.01); material.roughness = 0.25; }
    if (from.alpha === "mask") { material.alphaTest = 0.45; material.side = DoubleSide; } else material.side = from.double || (!spec && own?.side === DoubleSide) ? DoubleSide : FrontSide;
    if (from.alpha === "blend") { material.transparent = true; material.depthWrite = false; material.opacity = from.opacity ?? 1; }
    material.vertexColors = color;
    if (lightMap && !glass) material.lightMap = lightMap;
    material.envMap = probe?.texture ?? null;
    const patches = { shines: Boolean(from.emit), cut, spread, hollow, glow, live: live && !glass ? live : null, box: probe?.uniforms, mirror: floor ? from.mirror : 0, detail: fine.detail && !glass ? detailOf(from.detail) : null, relief: Boolean(lightMap && (from.normal || from.detail) && fine.detail) };
    if (glass) {
      // Glass takes little away and adds what it mirrors.
      if (!color) material.color.setRGB(0, 0, 0); material.roughness = from.rough || 0.03; material.metalness = 0; material.transparent = true; material.depthWrite = false; material.blending = CustomBlending; material.blendSrc = OneFactor; material.blendDst = OneMinusSrcAlphaFactor; material.blendSrcAlpha = OneFactor; patches.glass = from.tint ?? 0.07;
    }
    worldMaterial(material, patches); return from.reels ? turning(material, this._picture(from.reels, true, 0)) : material;
  }

  /** Once every picture asked for so far is there. */
  get ready() { return Promise.all(this.waiting); }

  /** Every texture in use, to be sent to the card behind the fade. */
  *textures() { for (const m of this.made.values()) for (const k of ["map", "normalMap", "roughnessMap", "aoMap"]) if (m[k]?.image) yield m[k]; }

  dispose() {
    for (const material of this.made.values()) material.dispose();
    for (const entry of this.held) entry.users -= 1;
    this.made.clear(); this.held.length = 0; tidy();
  }
}

