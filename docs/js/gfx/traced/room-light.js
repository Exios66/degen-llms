/**
 * The light of one traced room at the hour on show: which layers burn, the light in the air, the sun, and what the room mirrors.
 *   const light = new TracedLight(files, look, { quality });      files from room-files.js, look from skyline-sums.js
 *   await light.arrive(hour, bearing);                             everything this hour needs is there
 *   light.show(hour, bearing);                                     whenever the clock has moved
 *   light.tick(renderer, at);                                      once a frame: adds up lightmaps when due, one at a time
 *   light.capture(renderer, scene);                                takes the pictures the room mirrors; tick() renews them as the hours pass
 */
import {
  Color, CubeCamera, CustomBlending, Data3DTexture, DataUtils, FullScreenQuad, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, NoToneMapping, PMREMGenerator, RGBAFormat, ShaderMaterial, Vector3, WebGLCubeRenderTarget,
} from "../../../vendor/three.bundle.js";
import { SHARED } from "../kit.js";
import { burning, daylights } from "../skyline-sums.js";
import { compass } from "../vegas/hours.js";
import { Lightmaps } from "./lightmaps.js";
import { NO_VOLUME, ROOM } from "./light.js";

/** Lamps the city knows; any other group burns by its own `share` or like the one named in `as`. */
const TOWN = new Set(["windows", "streets", "floods", "signs"]);
/** How far the clock moves before the room is worth another set of reflections, and how large those are. */
const RENEW = 0.012; const FACE = { low: 256, medium: 256, high: 256, ultra: 512 };
/** A white wall in the sun of noon sends about 3: what is brighter in a mirrored picture is a glint, and too strong for the soft ones made from it. */
const CALM = 4;
/** Drawn over a finished side of such a picture: every dot becomes the lesser of itself and CALM, whatever drew it (glitter on water and the sun itself come from shaders of their own). 103 is three.js' MinEquation. */
let lid = null;
const calm = (renderer) => {
  lid ??= new FullScreenQuad(new ShaderMaterial({ name: "calm", vertexShader: "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: `void main() { gl_FragColor = vec4(vec3(${CALM.toFixed(1)}), 1.0); }`, blending: CustomBlending, blendEquation: 103, depthTest: false, depthWrite: false, transparent: true, toneMapped: false }));
  const { autoClear } = renderer; renderer.autoClear = false; lid.render(renderer); renderer.autoClear = autoClear;
};
const lum = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const v = new Vector3();

/** A line of [height of the sun, value]. */
const along = (points, at) => { if (at <= points[0][0]) return points[0][1]; for (let i = 1; i < points.length; i += 1) { const [b, w] = points[i]; if (at <= b) { const [a, u] = points[i - 1]; return u + ((w - u) * (at - a)) / (b - a); } } return points[points.length - 1][1]; };

/** Which layers burn, and how strongly: { name: share }. `solar` hour and height of the sun as hourAt gives them. */
export function sharesAt(spec, look, hour, out = {}) {
  for (const name of Object.keys(out)) out[name] = 0;
  const { height } = hour.sunAt; const days = Object.keys(spec.layers).filter((n) => n.startsWith("day_"));
  if (days.length) {
    const { from, to, mix } = daylights(look, height, hour.solar); const heights = look.hours ?? {};
    // A room that was not traced at one of the hours takes the one nearest to it by the height of the sun.
    const near = (h) => { if (days.includes(`day_${h}`)) return `day_${h}`; const at = heights[h]?.[0] ?? heights[h]?.height ?? 0; let best = days[0]; let least = Infinity; for (const d of days) { const o = heights[d.slice(4)]; const far = Math.abs((o?.[0] ?? o?.height ?? 0) - at); if (far < least) { least = far; best = d; } } return best; };
    const [a, b] = [near(from), near(to)]; out[a] = (out[a] ?? 0) + 1 - mix; out[b] = (out[b] ?? 0) + mix;
  }
  for (const [name, layer] of Object.entries(spec.layers)) {
    if (name === "always") out[name] = layer.share ? along(layer.share, height) : 1;
    else if (name.startsWith("lamp_")) { const own = name.slice(5); out[name] = layer.share ? along(layer.share, height) : TOWN.has(layer.as ?? own) ? burning(look, layer.as ?? own, height, hour.solar) : 1; }
  }
  for (const name of Object.keys(out)) out[name] = Math.round(out[name] * 500) / 500;
  return out;
}

/** The light in the air, in the order the shader reads it. */
class Volume {
  constructor(spec, data, layers) {
    const { min, step, count: [nx, ny, nz], ys } = spec; this.spec = spec; this.n = nx * ny * nz * 16; const { n } = this;
    this.parts = new Map(spec.layers.map((name, i) => { const out = new Float32Array(n); const points = n / 16;
      // The file goes point by point; the card wants all points of red, then green, blue and the sun.
      for (let p = 0; p < points; p += 1) for (let k = 0; k < 16; k += 1) out[((k >> 2) * points + p) * 4 + (k & 3)] = DataUtils.fromHalfFloat(data[i * n + p * 16 + k]);
      return [name, out];
    }));
    this.now = new Float32Array(n); this.bits = new Uint16Array(n); this.layers = layers; this.block = nx * nz * ny * 4;
    this.map = new Data3DTexture(this.bits, nx, nz, ny * 4); this.map.format = RGBAFormat; this.map.type = HalfFloatType; this.map.minFilter = this.map.magFilter = LinearFilter; this.map.unpackAlignment = 1; this.map.needsUpdate = true;
    this.heights = Array.from({ length: 4 }, (_, i) => ys?.[Math.min(i, ys.length - 1)] ?? min[1] + step[1] * i); for (let i = 1; i < 4; i += 1) if (this.heights[i] <= this.heights[i - 1]) this.heights[i] = this.heights[i - 1] + 1;
    this.min = min; this.step = step; this.size = [nx, ny, nz];
  }

  mix(shares) {
    const { now, n, block } = this; now.fill(0); let suns = 0;
    for (const [name, part] of this.parts) {
      const k = shares[name]; if (!(k > 0)) continue; const lit = this.layers[name]?.sun; if (lit) suns += k;
      for (let i = 0; i < block * 3; i += 1) now[i] += part[i] * k;
      if (lit) for (let i = block * 3; i < n; i += 4) now[i] += part[i] * k;
    }
    for (let i = block * 3; i < n; i += 4) now[i] = suns > 0 ? now[i] / suns : 0;
    for (let i = 0; i < n; i += 1) this.bits[i] = DataUtils.toHalfFloat(now[i]);
    this.map.needsUpdate = true;
  }

  /** Nearest point: how bright it is there, and where most of the light comes from (`out`, not a unit vector). */
  at(x, y, z, out) {
    const [nx, ny, nz] = this.size; const near = (p, a, s, m) => Math.min(m - 1, Math.max(0, Math.round((p - a) / s)));
    let j = 0; while (j < ny - 1 && y > (this.heights[j] + this.heights[j + 1]) / 2) j += 1;
    const i = (j * nz * nx + near(z, this.min[2], this.step[2], nz) * nx + near(x, this.min[0], this.step[0], nx)) * 4; const { now, block } = this; const [r, g, b] = [i, i + block, i + block * 2];
    out?.set(lum(now[r + 1], now[g + 1], now[b + 1]), lum(now[r + 2], now[g + 2], now[b + 2]), lum(now[r + 3], now[g + 3], now[b + 3]));
    return lum(now[r], now[g], now[b]);
  }

  /** Colour of the light all over the room. */
  mean(out) { const { now, block } = this; const m = [0, 0, 0]; for (let c = 0; c < 3; c += 1) { for (let i = c * block; i < (c + 1) * block; i += 4) m[c] += now[i]; m[c] /= block / 4; } return out.setRGB(...m); }
}

/** One picture of the room as it is mirrored, with the walls it is thrown on. */
class Probe {
  constructor({ at, box }, size) {
    this.at = new Vector3(...at); this.size = size; this.out = null; this.seen = null; this.texture = null; this.face = -1;
    this.uniforms = { uBoxMin: { value: new Vector3(...box[0]) }, uBoxMax: { value: new Vector3(...box[1]) }, uEye: { value: this.at }, uMean: { value: 0.3 } };
  }
}

export class TracedLight {
  constructor({ id, spec, volume }, look, { quality = "medium" } = {}) {
    this.id = id; this.spec = spec; this.look = look; this.shares = {}; this.glow = {}; this.calm = true;
    this.maps = new Lightmaps(id, spec.atlases ?? [], { small: quality === "low", fine: quality === "high" || quality === "ultra" });
    this.volume = volume && spec.volume ? new Volume(spec.volume, volume, spec.layers) : null;
    const size = FACE[quality] ?? 256; this.probes = (spec.probes?.length ? spec.probes : [{ at: [15, 2, 15], box: [[0, 0, 0], [30, 8, 30]] }]).map((p) => new Probe(p, size));
    /** The sun as it stands now, towards it, and what it sends to a white wall that faces it. */
    this.sun = { dir: new Vector3(0, 1, 0), color: new Color(0), share: 0 }; this.mean = new Color(0.2, 0.2, 0.2); this.taken = -1; this._turn = null;
    for (const [name, layer] of Object.entries(spec.layers)) if (name !== "always") this.glow[name] = { value: 0, blink: layer.blink };
  }

  /** The uniform with the share of a lamp group, for what glows with it. */
  share(name) { return (this.glow[name] ??= { value: 1 }); }

  /** Everything this hour needs. */
  async arrive(hour, bearing) { const due = sharesAt(this.spec, this.look, hour); this.live = await this.maps.loadLive().catch(() => []); await this.maps.need(due); this.show(hour, bearing); }

  /** The light once more on the small sheets, for the simpler room that a floor mirrors. */
  async plainly() { if (!this.plain) this.plain = new Lightmaps(this.id, this.spec.atlases, { small: true }); await this.plain.need(this.shares); return this.plain; }

  show(hour, bearing) {
    const { spec, shares, sun } = this; sharesAt(spec, this.look, hour, shares); this.clock = hour.clock;
    for (const [name, uniform] of Object.entries(this.glow)) if (name in shares) uniform.value = shares[name];
    this.maps.need(shares); this.plain?.need(shares); this.volume?.mix(shares); this.volume?.mean(this.mean);
    // The two suns that were traced, and the true one between them, which moves on without a jump.
    const suns = Object.entries(spec.layers).filter(([name, l]) => l.sun && shares[name] > 0).sort(([a], [b]) => shares[b] - shares[a]).slice(0, 2); sun.color.setRGB(0, 0, 0);
    for (const [i, dir, light] of [[0, ROOM.uSunA, ROOM.uSunALight], [1, ROOM.uSunB, ROOM.uSunBLight]]) {
      const [name, layer] = suns[i] ?? []; if (!name) { light.value.setRGB(0, 0, 0); continue; }
      dir.value.set(...layer.sun.dir).normalize(); light.value.setRGB(...layer.sun.color).multiplyScalar(shares[name]); sun.color.add(light.value);
    }
    sun.share = lum(sun.color.r, sun.color.g, sun.color.b); compass(hour.sunAt.azimuth, Math.max(3, hour.sunAt.height), bearing, sun.dir);
    for (const probe of this.probes) probe.uniforms.uMean.value = Math.max(1e-3, this.volume ? this.volume.at(probe.at.x, probe.at.y, probe.at.z) : lum(this.mean.r, this.mean.g, this.mean.b));
  }

  /** Write what all shaders share. Called every frame, since another room may have been on show. */
  bind(at) {
    const { volume } = this; ROOM.uTraced.value = 1; { const [from, to, shade = 0] = this.spec.sunFrom ?? [0.35, 0.85]; ROOM.uSunFrom.value.set(from, to, shade); } /* a gull beside the guest stays whole */ SHARED.uCutFrom.value = 0.85; const { deep: [power, level] = [0, 1], deepSun = power } = this.spec; ROOM.uDeep.value.set(power + (deepSun - power) * Math.min(1, this.sun.share / 3), level); /* the sun itself spreads the light: `deepSun` is the power under it */ ROOM.tVolume.value = volume?.map ?? NO_VOLUME;
    if (volume) { ROOM.uVolMin.value.set(...volume.min); ROOM.uVolCell.value.set(1 / volume.step[0], 1, 1 / volume.step[2]); ROOM.uVolSize.value.set(...volume.size); ROOM.uVolHeights.value.set(...volume.heights); }
    let near = this.probes[0]; let least = Infinity; for (const p of this.probes) { const d = p.at.distanceToSquared(at); if (d < least) { least = d; near = p; } }
    this.near = near; for (const k of ["uBoxMin", "uBoxMax", "uEye", "uMean"]) { const { value } = near.uniforms[k]; if (value.isVector3) ROOM[k].value.copy(value); else ROOM[k].value = value; }
    const { walls = this.spec.camera?.roof && this.spec.probes[0]?.box } = this.spec.camera ?? {}; if (!walls) ROOM.uWalls.value.set(0, 0, 0, 0); else if (walls.length === 2) ROOM.uWalls.value.set(walls[0][0], walls[1][0], walls[1][2], 0.45); else ROOM.uWalls.value.set(...walls, 0.45);
    return near;
  }

  /** Blinking groups: `rhythm` { kind: "run" | "blink" | "beat", every: seconds, low: 0..1 } in room.json's `live`. */
  _blink(t) {
    const live = this.spec.live ?? []; for (let i = 0; i < 3; i += 1) {
      const { color = [1, 1, 1], every = 1.6, low = 0.25, kind = "beat", phase = i / 3 } = live[i] ?? {}; const k = SHARED.uCalm.value ? 0.65 : kind === "blink" ? (((t / every + phase) % 1) < 0.5 ? 1 : low) : low + (1 - low) * (0.5 + 0.5 * Math.sin((t / every + phase) * 2 * Math.PI));
      ROOM.uLive.value[i].setRGB(...color).multiplyScalar(live[i] ? k * (live[i].as ? this.shares[live[i].as] ?? 1 : 1) : 0);
    }
  }

  tick(renderer, t, scene, hide) {
    this._blink(t); if (!this.maps.draw(renderer, this.shares, this.taken >= 0)) this.plain?.draw(renderer, this.shares, this.taken >= 0);
    if (this.taken < 0 || !scene) return;
    if (!this._turn && Math.abs(((this.clock - this.taken + 1.5) % 1) - 0.5) > RENEW) { this._turn = { probe: 0, face: 0 }; this.taken = this.clock; }
    if (!this._turn) return;
    // One side of one picture a frame: nobody notices the work, nor the reflection being half a minute old.
    const turn = this._turn; const probe = this.probes[turn.probe]; this._side(renderer, scene, probe, turn.face, hide); turn.face += 1;
    if (turn.face === 6) { this._finish(renderer, probe); turn.face = 0; turn.probe += 1; if (turn.probe === this.probes.length) { this._turn = null; this.maps.forget(this.shares); this.plain?.forget(this.shares); } }
  }

  /** Take all pictures now. Twice, so that polished things show polished things. @param {{ hide: object[], show: object[] }} hide what is left out, and what stands in for it */
  capture(renderer, scene, hide, times = 2) {
    this.maps.draw(renderer, this.shares);
    for (let i = 0; i < times; i += 1) for (const probe of this.probes) { for (let face = 0; face < 6; face += 1) this._side(renderer, scene, probe, face, hide); this._finish(renderer, probe); }
    this.taken = this.clock;
  }

  _side(renderer, scene, probe, face, hide) {
    probe.seen ??= new WebGLCubeRenderTarget(probe.size, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter });
    if (!probe.eye) { probe.eye = new CubeCamera(0.05, 900, probe.seen); probe.eye.position.copy(probe.at); probe.eye.layers.enable(1); for (const c of probe.eye.children) c.layers.mask = probe.eye.layers.mask; probe.eye.coordinateSystem = renderer.coordinateSystem; probe.eye.updateCoordinateSystem(); probe.eye.updateMatrixWorld(true); }
    const target = renderer.getRenderTarget(); const tone = renderer.toneMapping; const cut = SHARED.uCut.value; const mirror = SHARED.uMirror.value; const { autoUpdate, needsUpdate } = renderer.shadowMap;
    const { value: most } = ROOM.uMost; ROOM.uMost.value = CALM; renderer.toneMapping = NoToneMapping; SHARED.uCut.value = 0; SHARED.uMirror.value = 0; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false; const all = [...hide.hide, ...hide.show]; const shown = all.map((o) => o.visible); for (const o of hide.hide) o.visible = false; for (const o of hide.show) o.visible = true;
    // Mipmaps once, after the sixth side.
    const small = probe.seen.texture; small.generateMipmaps = false; renderer.setRenderTarget(probe.seen, face); renderer.clear(); renderer.render(scene, probe.eye.children[face]); small.generateMipmaps = face === 5; calm(renderer);
    all.forEach((o, i) => { o.visible = shown[i]; }); renderer.setRenderTarget(target); renderer.toneMapping = tone; ROOM.uMost.value = most; SHARED.uCut.value = cut; SHARED.uMirror.value = mirror; renderer.shadowMap.autoUpdate = autoUpdate; renderer.shadowMap.needsUpdate = needsUpdate;
  }

  _finish(renderer, probe) {
    this._sieve ??= new PMREMGenerator(renderer); const target = renderer.getRenderTarget(); probe.out = this._sieve.fromCubemap(probe.seen.texture, probe.out); renderer.setRenderTarget(target);
    if (probe.texture !== probe.out.texture) { probe.texture = probe.out.texture; this.onProbe?.(probe); }
  }

  get bytes() { return this.maps.bytes + (this.plain?.bytes ?? 0) + this.probes.reduce((n, p) => n + p.size * p.size * 6 * 8 * (p.seen ? 2.67 : 1.33), 0); }

  dispose() {
    this.maps.dispose(); this.plain?.dispose(); this.volume?.map.dispose(); this._sieve?.dispose(); for (const p of this.probes) { p.seen?.dispose(); p.out?.dispose(); }
    if (ROOM.tVolume.value === this.volume?.map) { ROOM.tVolume.value = NO_VOLUME; ROOM.uTraced.value = 0; SHARED.uCutFrom.value = 0.55; }
  }
}
