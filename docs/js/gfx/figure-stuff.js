/**
 * What people are made of, and what the things they wear and carry are made of. Both go through figureMaterial (traced/light.js), so a traced room lights
 * them, and an old room's lamps do too.
 *
 *   folkStuff({ color, relief, mask }, { plain })     somebody's skin, hair and clothes, one material and one draw a person
 *   thingStuff({ plain })                             hats, luggage, glasses' frames: colour and kind of stuff are in the corners of the mesh
 *
 * Pictures of a person: `color` with the holes between strands in its alpha; `relief`: the normal in red and green (y up), roughness in blue; `mask`: where the
 * dyes go (red: the first garment, on the head and on cards the hair; green: the second garment), skin in blue. The byte `part` of a point says what it belongs to: 0 body, 1 head, 2 a card of hair or lashes,
 * 3 an eyeball; the other three are how thin the skin is, how open to the light the point lies, and what kind of card or how much hair it is (folk.js). The dyes themselves are one person's own and come with the bones (Frame.dye).
 */
import { BackSide, CustomBlending, DataArrayTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter, MeshPhysicalMaterial, MeshStandardMaterial, OneFactor, OneMinusSrcAlphaFactor, RGBAFormat, RepeatWrapping, ShaderChunk, Vector2, ZeroFactor } from "../../vendor/three.bundle.js";
import { figureMaterial } from "./traced/light.js";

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

/** What is measured at the middle of a dot lies beside the body at its outline, and shone there as a string of white pearls: measured where the body is instead. */
const inside = (shader) => { for (const half of ["vertexShader", "fragmentShader"]) for (const chunk of ["uv_pars", "normal_pars"]) { const name = `${chunk}_${half === "vertexShader" ? "vertex" : "fragment"}`; shader[half] = shader[half].replace(`#include <${name}>`, ShaderChunk[name].replace(/^(\s*)varying /gm, "$1centroid varying ")); } };
const FOLK_VERT = `#include <common>
  attribute vec4 part; flat varying vec4 vDyeA, vDyeB, vDyeC; centroid varying vec4 vPart; varying vec2 vFree;`;
const FOLK_BEGIN = `#include <begin_vertex>
  { mat4 d = getBoneMatrix(80.0); vDyeA = d[0]; vDyeB = d[1]; vDyeC = d[2]; vPart = vec4(part.x, part.yzw / 255.0); vFree = vMapUv;
    // Hair gives way under a hat.
    if (d[3].x > 0.0 && part.x > 0.5 && part.x < 2.5) { vec2 out_ = vec2(transformed.x, transformed.z - d[3].w); float far = length(out_ / d[3].yz); if (far > 1.0) transformed.xz = mix(transformed.xz, vec2(0.0, d[3].w) + out_ / far, smoothstep(d[3].x - 0.03, d[3].x + 0.004, transformed.y)); if (transformed.y > d[3].x) transformed.y = d[3].x + (transformed.y - d[3].x) * 0.8; } }`;
const FOLK_FRAG = `#include <common>
  precision highp sampler2DArray;
  uniform sampler2D tMask; uniform vec2 uGrain; uniform sampler2DArray tWeave; flat varying vec4 vDyeA, vDyeB, vDyeC; centroid varying vec4 vPart; varying vec2 vFree;
  float fgSkin = 0.0, fgCloth = 0.0, fgHair = 0.0, fgEye = 0.0, fgThin = 0.0, fgCard = 0.0; vec3 fgFibre = vec3(0.0, 1.0, 0.0); vec3 fgRelief;`;
const FOLK_MAP = `
  { // Where on the picture is asked inside the body, how small it is seen from a point that moves evenly: at an edge the first one jumps, and would fetch the average of the whole picture as a pale dot.
    vec2 dx = dFdx(vFree), dy = dFdy(vFree);
    vec4 paint = textureGrad(map, vMapUv, dx, dy); fgRelief = textureGrad(normalMap, vMapUv, dx, dy).rgb; vec3 mask = textureGrad(tMask, vMapUv, dx, dy).rgb; int part = int(vPart.x + 0.5); fgThin = clamp(vPart.y, 0.0, 1.0);
    float scalp = max(0.0, vPart.w * 2.0 - 1.0), lids = part == 1 && vPart.w < 0.5 ? smoothstep(0.05, 0.3, vPart.w) : 0.0;
    fgEye = part == 3 ? 1.0 : 0.0; fgCard = part == 2 ? 1.0 : 0.0; fgHair = part == 2 ? 1.0 : part == 1 ? max(smoothstep(0.25, 0.75, mask.r), scalp) : 0.0; fgSkin = part < 2 ? smoothstep(0.35, 0.75, mask.b) * (part == 1 ? 1.0 - scalp : 1.0) : 0.0; fgCloth = part == 0 ? 1.0 - fgSkin : 0.0;
    // What can be dyed is painted grey: the dye brings the colour, the paint the folds, seams and strands.
    vec4 dye = part == 0 ? vDyeA : vDyeC; vec2 share = vec2(mask.r, part == 0 ? mask.g : 0.0); float both = share.x + share.y, dyed = smoothstep(0.25, 0.75, both); share *= dyed / max(both, 1e-3);
    // Where jacket and trousers meet in one dot, nothing of the grey may be left between them.
    float bright = dot(paint.rgb, vec3(0.2126, 0.7152, 0.0722));
    // A lock is no brighter than its hair can be, whatever lies beside it in the picture; and it is hair to its very edge.
    if (part == 2 && vPart.w > 0.01 && vPart.w < 0.5) { float most = vPart.w * 255.0 / 240.0; if (bright > most) { paint.rgb *= most / bright; bright = most; } share = vec2(1.0, 0.0); dyed = 1.0; }
    paint.rgb = paint.rgb * (1.0 - dyed) + mix(paint.rgb, dye.rgb * bright, dye.a) * share.x + mix(paint.rgb, vDyeB.rgb * bright, vDyeB.a) * share.y;
    // The people were painted from photographs in warm light: their skin a little paler, so that a warm room does not turn it orange.
    float lum = dot(paint.rgb, vec3(0.2126, 0.7152, 0.0722)); paint.rgb = mix(paint.rgb, mix(paint.rgb, lum * vec3(1.12, 0.985, 0.91), 0.26) * mix(1.0, 1.12, smoothstep(0.04, 0.22, lum)), fgSkin);
    // The rims of the lids were painted as red as after a night without sleep.
    paint.r = min(paint.r, mix(paint.r, paint.g * 1.75, lids * 0.8));
    // Where little light gets to, it has been thrown to and fro by skin or cloth and is warmer for it.
    paint.rgb *= part < 2 ? pow(vec3(clamp(vPart.z, 0.05, 1.0)), mix(vec3(0.9), vec3(0.62, 0.86, 0.95), fgSkin)) : vec3(1.0);
    // Eyes lie in the shade of the brow and are wet: what they send back is more than their colour says.
    if (part == 3) paint.rgb *= mix(0.6, 1.25, smoothstep(0.1, 0.42, lum));
    diffuseColor.rgb = paint.rgb; diffuseColor.a = 1.0;
    if (part == 2) {
      // The smaller copies of a picture thin hair out; it is thickened again by as much.
      vec2 dots = vec2(textureSize(map, 0)); dx *= dots; dy *= dots; float shrunk = max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy)))); diffuseColor.a = clamp((paint.a - 0.5) * (1.0 + shrunk * 0.4) + 0.5 + shrunk * 0.08, 0.0, 1.0);
      // Lashes grow thin from a few metres on, or they would lie over the eyes like a dark smear; the line of the lid stays.
      if (vPart.w > 0.5) diffuseColor.a = paint.a * mix(1.0, 0.72, smoothstep(0.6, 1.8, shrunk));
    } }`;
const FOLK_NORMAL = `
  { float side = faceDirection;
    // A lock of hair shines like the head it lies on, whichever side of it is seen.
    if (fgCard > 0.0) { normal *= faceDirection; side = 1.0; vec3 v = normalize(vViewPosition); float d = dot(normal, v); if (d < 0.12) normal = normalize(normal + v * (0.12 - d)); }
    // The frame of the picture on the body, from how both run over the screen; no tangents are stored.
    vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec2 dx = dFdx(vFree), dy = dFdy(vFree); vec3 across = cross(py, normal), up = cross(normal, px);
    vec3 T = across * dx.x + up * dy.x, B = across * dx.y + up * dy.y; float big = max(dot(T, T), dot(B, B)); float inv = big > 0.0 ? inversesqrt(big) * side : 0.0; fgFibre = B * inv;
    vec2 s = (fgRelief.xy - 0.50196) * 2.0 * (fgEye > 0.0 ? 0.0 : fgHair > 0.0 ? 0.5 : 1.0);
    if (fgCloth > 0.5) {
      // Threads, closer than the picture reaches.
      vec2 at = vMapUv * uGrain; vec2 ax = dx * uGrain, ay = dy * uGrain; float far = max(length(ax), length(ay)) * ${TILE.toFixed(1)}; vec3 t = textureGrad(tWeave, vec3(at, 0.0), ax, ay).rgb; float k = 0.4 * (1.0 - smoothstep(1.5, 7.0, far)); s += (t.xy - 0.5) * k; diffuseColor.rgb *= 1.0 + (t.z - 0.5) * k * 0.4;
    }
    normal = normalize(normal + (T * s.x + B * s.y) * inv); }`;
const FOLK_STUFF = `
  // The light a traced room keeps for its people comes from all round; faces want a side it comes from. The coves are above and in front.
  if (uTraced > 0.5) { vec3 key = normalize((viewMatrix * vec4(-0.45, 0.6, 0.66, 0.0)).xyz); float up = dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)); diffuseColor.rgb *= mix(0.64, 1.08, smoothstep(-0.95, 0.5, up)) * mix(0.8, 1.1, smoothstep(-0.6, 0.8, dot(normal, key))); }
  #include <lights_physical_fragment>
  #ifdef USE_CLEARCOAT
    // The wet coat mirrors only what lies between brow and cheek, never the whole bright hall; the lamp in it is painted.
    material.clearcoat = fgEye * 0.22; material.clearcoatRoughness = 0.08;
  #endif
  #ifdef USE_SHEEN
    material.sheenColor = fgCloth * mix(vec3(0.05), diffuseColor.rgb, 0.5) * 0.45; material.sheenRoughness = 0.6;
  #endif
  if (fgEye > 0.0) { material.specularColor *= 0.2; material.specularF90 *= 0.2; } if (fgSkin > 0.0) material.specularColor *= 0.75; if (fgHair > 0.0) { material.specularColor *= 0.3; material.specularF90 *= 0.25; }`;

/** @param {{ color: object, relief: object, mask: object }} pictures @param {{ plain?: boolean, grain?: Vector2 }} [options] `plain`: without lacquer and sheen, for weak hardware; `grain`: how often the weave goes into the whole picture */
export function folkStuff({ color, relief, mask }, { plain = false, grain = new Vector2(80, 80) } = {}) {
  const material = plain ? new MeshStandardMaterial() : new MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.04, sheen: 1, sheenRoughness: 0.6, sheenColor: 0x808080 });
  // The far side throws the shadow: the near one would throw it on itself, as a pattern of dots over jacket and neck.
  Object.assign(material, { name: "folk", map: color, normalMap: relief, side: DoubleSide, shadowSide: BackSide, alphaTest: 0.5, alphaToCoverage: true, roughness: 1, metalness: 0, envMapIntensity: 1 });
  // The edge of a lock says by its alpha how much of a dot it covers. Written into the picture as well, it lets the page behind shine through as white dots: the picture keeps its own.
  Object.assign(material, { blending: CustomBlending, blendSrc: OneFactor, blendDst: ZeroFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor });
  const own = { tMask: { value: mask }, tWeave: { value: weave() }, uGrain: { value: grain } };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, own); inside(shader);
    shader.vertexShader = shader.vertexShader.replace("#include <common>", FOLK_VERT).replace("#include <begin_vertex>", FOLK_BEGIN);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", FOLK_FRAG)
      .replace("#include <map_fragment>", FOLK_MAP)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = fgEye > 0.0 ? 0.16 : fgHair > 0.0 ? max(fgRelief.b, 0.6) : clamp(fgRelief.b, 0.2, 1.0);")
      .replace("#include <normal_fragment_maps>", FOLK_NORMAL)
      .replace("#include <lights_physical_fragment>", FOLK_STUFF);
  };
  material.customProgramCacheKey = () => `folk:${plain}`;
  return figureMaterial(material, { kind: "mixed" });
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
