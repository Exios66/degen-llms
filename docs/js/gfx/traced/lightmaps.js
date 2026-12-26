/**
 * The light of a traced room for the moment on show: every layer that burns is added up into one picture, on the graphics card and only when
 * something has changed, so that a wall reads one texture however many lamps there are.
 */
import {
  FullScreenQuad, HalfFloatType, LinearFilter, LinearSRGBColorSpace, RGBFormat, ShaderMaterial, Texture, UnsignedInt101111Type, Vector2, WebGLRenderTarget,
} from "../../../vendor/three.bundle.js";
import { loadPicture } from "./room-files.js";

const SLOTS = 8;
const SUM = `precision highp float; varying vec2 vUv; uniform sampler2D tLayer[${SLOTS}]; uniform vec2 uCode[${SLOTS}]; uniform float uShare[${SLOTS}]; uniform float uGrain;
  float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  void main() {
    vec3 sum = vec3(0.0);
    ${Array.from({ length: SLOTS }, (_, i) => `if (uShare[${i}] > 0.0) sum += (exp2(texture2D(tLayer[${i}], vUv).rgb * uCode[${i}].y) - 1.0) / uCode[${i}].x * uShare[${i}];`).join("\n    ")}
    // A small float has steps one can see on an even wall; a grain breaks them up.
    gl_FragColor = vec4(sum * (1.0 + (h2(gl_FragCoord.xy) - 0.5) * uGrain), 1.0);
  }`;

let quad = null; let nothing = null;
function kit() {
  if (quad) return quad;
  nothing = new Texture(); quad = new FullScreenQuad(new ShaderMaterial({
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: SUM, depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: { tLayer: { value: Array(SLOTS).fill(nothing) }, uCode: { value: Array.from({ length: SLOTS }, () => new Vector2(1, 1)) }, uShare: { value: new Float32Array(SLOTS) }, uGrain: { value: 0 } },
  }));
  return quad;
}

/** log2(1 + S*k) beside k, as the shaders want the coding. */
export const codeOf = ({ k, S }, out = new Vector2()) => out.set(k, Math.log2(1 + S * k));

/** A picture of coded light. Rows run from the top, as glTF counts them. */
export function lightPicture(bitmap) {
  const map = new Texture(bitmap); map.flipY = false; map.generateMipmaps = false; map.minFilter = map.magFilter = LinearFilter; map.needsUpdate = true; return map;
}

export class Lightmaps {
  /** @param {string} id of the room @param {object[]} atlases of room.json @param {{ small?: boolean, fine?: boolean }} [options] */
  constructor(id, atlases, { small = false, fine = false } = {}) {
    this.id = id; this.tag = small ? ".small" : ""; this.fine = fine; this.dead = false; this.arrived = 0;
    this.atlases = atlases.map(({ w, h = w, small: own = [w / 2, h / 2], layers, live }, n) => {
      const target = new WebGLRenderTarget(...(small ? own : [w, h]), { depthBuffer: false, ...(fine ? { type: HalfFloatType } : { type: UnsignedInt101111Type, format: RGBFormat }) });
      target.texture.name = `light-${id}-${n}`; target.texture.colorSpace = LinearSRGBColorSpace; target.texture.minFilter = target.texture.magFilter = LinearFilter; target.texture.generateMipmaps = false; target.texture.channel = 1; target.texture.flipY = false;
      return { n, target, layers, live, maps: new Map(), asked: new Map(), lost: new Set(), shown: null, lit: false };
    });
  }

  /** What a material puts in its lightMap. */
  texture(n) { return this.atlases[n]?.target.texture ?? null; }

  /** Fetch what burns at these shares. Resolves once all of it is there; a layer that cannot be had is left out. @param {Record<string, number>} shares */
  need(shares) {
    return Promise.all(this.atlases.flatMap((atlas) => Object.keys(atlas.layers).filter((name) => shares[name] > 0).map((name) => this._ask(atlas, name))));
  }

  _ask(atlas, name) {
    if (!atlas.asked.has(name)) atlas.asked.set(name, loadPicture(`${this.id}/lm${atlas.n}.${name}${this.tag}.webp`).then((bitmap) => {
      if (this.dead) { bitmap.close?.(); return; }
      atlas.maps.set(name, lightPicture(bitmap)); this.arrived += 1; atlas.shown = null;
    }, (error) => { atlas.lost.add(name); console.warn(error); }));
    return atlas.asked.get(name);
  }

  /** The three groups of lights that blink: a coded picture and its coding, or null. */
  async loadLive() {
    return Promise.all(this.atlases.map(async (atlas) => {
      if (!atlas.live) return null;
      const map = lightPicture(await loadPicture(`${this.id}/lm${atlas.n}.live${this.tag}.webp`)); map.channel = 1; atlas.maps.set("live", map); return { map, code: codeOf(atlas.live) };
    }));
  }

  /** Let go of layers that have gone out, so that a day in one room does not pile up. */
  forget(shares) {
    for (const atlas of this.atlases) for (const [name, map] of atlas.maps) if (name.startsWith("day_") && !(shares[name] > 0)) { map.dispose(); map.image?.close?.(); atlas.maps.delete(name); atlas.asked.delete(name); }
  }

  /** Add up the light, one atlas after the other if `one` is set. @returns {boolean} whether something was drawn */
  draw(renderer, shares, one = false) {
    let drawn = false; const key = JSON.stringify(shares);
    for (const atlas of this.atlases) {
      if (atlas.shown === key) continue;
      // The clock may jump by hours: the light of before stays until that of the new hour is here, or the room would lie in the dark for a moment.
      if (atlas.lit && Object.keys(atlas.layers).some((name) => shares[name] > 0 && !atlas.maps.has(name) && !atlas.lost.has(name))) continue;
      const due = Object.keys(atlas.layers).filter((name) => shares[name] > 0 && atlas.maps.has(name)).sort((a, b) => shares[b] - shares[a]).slice(0, SLOTS); const sum = kit(); const u = sum.material.uniforms;
      for (let i = 0; i < SLOTS; i += 1) { const name = due[i]; u.uShare.value[i] = name ? shares[name] : 0; u.tLayer.value[i] = name ? atlas.maps.get(name) : nothing; if (name) codeOf(atlas.layers[name], u.uCode.value[i]); }
      u.uGrain.value = this.fine ? 0 : 0.018;
      const before = renderer.getRenderTarget(); renderer.setRenderTarget(atlas.target); sum.render(renderer); renderer.setRenderTarget(before); atlas.shown = key; atlas.lit = drawn = true;
      if (one) break;
    }
    return drawn;
  }

  /** Bytes on the graphics card. */
  get bytes() { return this.atlases.reduce((n, a) => n + a.target.width * a.target.height * ((this.fine ? 8 : 4) + a.maps.size * 4), 0); }

  dispose() {
    this.dead = true;
    for (const atlas of this.atlases) { atlas.target.dispose(); for (const map of atlas.maps.values()) { map.dispose(); map.image?.close?.(); } atlas.maps.clear(); }
  }
}
