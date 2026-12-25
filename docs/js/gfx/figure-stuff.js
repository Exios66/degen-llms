/**
 * What people are made of, and what the things they wear and carry are made of. Both go through figureMaterial (traced/light.js), so a traced room lights
 * them, and an old room's lamps do too.
 *
 *   cubeStuff({ map, size }, { plain })      somebody's skin, hair and clothes: cubes, one material and one draw a person, the colours in a small picture of their own
 *   thingStuff({ plain })                    hats, luggage, glasses' frames: colour and kind of stuff are in the corners of the mesh
 */
import { DataArrayTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter, MeshPhysicalMaterial, MeshStandardMaterial, RGBAFormat, RepeatWrapping } from "../../vendor/three.bundle.js";
import { figureMaterial } from "./traced/light.js";
import { cubed } from "./voxel/cubes.js";

export const KIND = { cloth: 0, skin: 1, hair: 2, eye: 3, leather: 4, metal: 5, satin: 6, sequins: 7, lace: 8, wool: 9, denim: 10, knit: 11, terry: 12, plain: 13, gloss: 14, straw: 15 };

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

let woven = null;
const weave = () => (woven ??= weaves());

// ─── People ────────────────────────────────────────────────────────────────

/** Skin and hair are told by how rough they are (STUFFS in scripts/realism/voxel/people.py). */
const CUBE_HEAD = `#include <common>
  float fgSkin = 0.0, fgCloth = 0.0, fgHair = 0.0, fgEye = 0.0; vec3 fgFibre = vec3(0.0, 1.0, 0.0);`;
const CUBE_STUFF = `
  fgSkin = step(abs(vLook.x - 0.62), 0.003); fgHair = step(abs(vLook.x - 0.5), 0.003); fgCloth = 1.0 - max(fgSkin, fgHair); fgFibre = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
  // The light a traced room keeps for its people comes from all round; faces want a side it comes from. The coves are above and in front.
  if (uTraced > 0.5) { vec3 key = normalize((viewMatrix * vec4(-0.45, 0.6, 0.66, 0.0)).xyz); float up = dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)); diffuseColor.rgb *= mix(0.62, 1.08, smoothstep(-0.95, 0.5, up)) * mix(0.8, 1.1, smoothstep(-0.6, 0.8, dot(normal, key))); }
  #include <lights_physical_fragment>
  if (fgSkin > 0.0) material.specularColor *= 0.75; if (fgHair > 0.0) { material.specularColor *= 0.45; material.specularF90 *= 0.4; }`;

/** Skin, hair and clothes of somebody made of cubes; `map` and `size` are the picture of their colours (figure-vox.js). @param {{ map: { value: object }, size: { value: Vector2 } }} colours @param {{ plain?: boolean }} [options] */
export function cubeStuff({ map, size }, { plain = false } = {}) {
  const material = new MeshStandardMaterial(); Object.assign(material, { name: "folk", roughness: 1, metalness: 1, envMapIntensity: 1 });
  material.onBeforeCompile = (shader) => { shader.fragmentShader = shader.fragmentShader.replace("#include <common>", CUBE_HEAD).replace("#include <lights_physical_fragment>", CUBE_STUFF); };
  material.customProgramCacheKey = () => `folk:${plain}`; return cubed(figureMaterial(material, { kind: "mixed" }), { atlas: { map, size }, fine: !plain, hollow: true });
}

// ─── Things ────────────────────────────────────────────────────────────────

const VERT_HEAD = `#include <common>
  attribute vec4 tint, stuff;
  varying vec3 vTint; varying vec4 vStuff; varying vec2 vAt;`;
const VERT = `#include <begin_vertex>
  vAt = uv; vTint = pow(tint.rgb, vec3(2.2)); vStuff = vec4(stuff.x, stuff.y * 255.0, stuff.z, stuff.w);`;
const FRAG_HEAD = `#include <common>
  precision highp sampler2DArray;
  uniform sampler2DArray tWeave; varying vec3 vTint; varying vec4 vStuff; varying vec2 vAt;
  float fgSkin = 0.0, fgCloth = 0.0, fgHair = 0.0, fgEye = 0.0; vec3 fgFibre = vec3(0.0, 1.0, 0.0); int fgKind; float fgFine = 0.0;
  ${WEAVE_OF}`;
const MAP = `
  { fgKind = int(vStuff.y + 0.5); diffuseColor = vec4(vTint * mix(1.0, vStuff.w, 0.85), 1.0); fgCloth = (fgKind == 0 || fgKind >= 8 && fgKind <= 12) ? 1.0 : 0.0; }`;
const NORMAL = `
  { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec2 dx = dFdx(vAt), dy = dFdy(vAt); vec3 across = cross(py, normal), up = cross(normal, px);
    vec3 T = across * dx.x + up * dy.x, B = across * dx.y + up * dy.y; float big = max(dot(T, T), dot(B, B)); float inv = big > 0.0 ? inversesqrt(big) * faceDirection : 0.0; vec3 w = weaveOf(fgKind);
    if (w.z > 0.0) {
      vec2 at = vAt / w.y; float far = max(length(dFdx(at)), length(dFdy(at))) * ${TILE.toFixed(1)}; vec3 t = texture(tWeave, vec3(at, w.x)).rgb; float k = w.z * (1.0 - smoothstep(1.5, 7.0, far));
      fgFine = (t.z - 0.5) * k; roughnessFactor = clamp(roughnessFactor + fgFine * 0.25, 0.04, 1.0); if (fgCloth > 0.0) diffuseColor.rgb *= 1.0 + fgFine * 0.35; normal = normalize(normal + (T * (t.x - 0.5) + B * (t.y - 0.5)) * k * inv);
    } }`;
/** What each kind of stuff does with light that is not its colour. */
const STUFF = `#include <lights_physical_fragment>
  #ifdef USE_CLEARCOAT
    material.clearcoat = fgKind == 14 ? 0.9 : fgKind == 4 ? 0.35 : fgKind == 7 ? 0.5 : 0.0; material.clearcoatRoughness = fgKind == 4 ? 0.28 : 0.12;
  #endif
  #ifdef USE_SHEEN
    material.sheenColor = fgCloth > 0.0 || fgKind == 6 ? mix(vec3(0.06), diffuseColor.rgb, 0.5) * (fgKind == 12 || fgKind == 11 ? 0.9 : fgKind == 6 ? 0.35 : 0.5) : vec3(0.0); material.sheenRoughness = fgKind == 6 ? 0.35 : 0.55;
  #endif`;

const things = new Map();
/** @param {{ plain?: boolean }} [options] */
export function thingStuff({ plain = false } = {}) {
  if (things.has(plain)) return things.get(plain);
  const material = plain ? new MeshStandardMaterial() : new MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.05, sheen: 1, sheenRoughness: 0.5, sheenColor: 0x808080 });
  Object.assign(material, { name: "figure-things", side: DoubleSide, shadowSide: DoubleSide, roughness: 1, metalness: 1, envMapIntensity: 1 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.tWeave = { value: weave() };
    shader.vertexShader = shader.vertexShader.replace("#include <common>", VERT_HEAD).replace("#include <begin_vertex>", VERT);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", FRAG_HEAD)
      .replace("#include <map_fragment>", MAP)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp(vStuff.z, 0.03, 1.0);")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = fgKind == 5 ? 1.0 : fgKind == 7 ? 0.75 : 0.0;")
      .replace("#include <normal_fragment_maps>", NORMAL)
      .replace("#include <lights_physical_fragment>", STUFF);
  };
  material.customProgramCacheKey = () => `things:${plain}`;
  figureMaterial(material, { kind: "mixed" }); things.set(plain, material); return material;
}
