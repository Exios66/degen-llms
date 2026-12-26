/**
 * Life behind the glass of an aquarium: sharks, rays, turtles and shoals made of cubes that bend as they swim, jellyfish, and the light that comes down through the water.
 * `sea` in room.json, all in metres of the walk:
 *   depths  [r, g, b, how fast the water takes over a metre], pane: z of the glass behind which it begins       net  [how strong, how fine] the light of the waves plays over floor, stone and people
 *   cast    [{ is: "sea_shark", at: [x, y, z], r: [along x, along z], v: metres a second (less than 0: the other way round), lift, bob, s: size, from: 0..1 }]
 *   shoals  [{ is: "fish_tang", n, spread: [aside, up, along], …as above }]        jellies  [{ box: [x0, y0, z0, x1, y1, z1], n, s, cube, tones: [[bell, arms], …] }]
 *   basins  [{ box: [x0, z0, x1, z1] or at: [x, z], r, y, floor, tint: [r, g, b], alpha, calm: 0…1 less ripple and mirror }] water that lies open: its skin, and with a floor what one sees of its body through panes
 *   top     { y, box: [x0, z0, x1, z1] } the surface seen from below               shafts   [[x, z, wide, lean], …]          bubbles  [[x, y, z, how high], …]
 *   steam   [[x, y, z, wide, high, how thick], …] soft clouds that rise from warm water      falls    [[x0, z0, x1, z1, foot, head], …] a film of water that runs down a wall
 * The models are things (scripts/realism/voxel/things/models/reef.py), each in three levels. How a body bends is worked out at its corners (`BENDS`), so its rectangles are first cut into short pieces.
 *   const sea = new Sea(spec, { quality, probes }); scene.add(sea.group); await sea.ready; sea.tick(seconds, dt, calm); sea.look(eye, dots);
 */
import { AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CircleGeometry, Color, DoubleSide, DynamicDrawUsage, Euler, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, ShaderMaterial, Vector3 } from "../../../vendor/three.bundle.js";
import { seeded } from "../hash.js";
import { NO_MIRROR } from "../post.js";
import { looseWater } from "../surf.js";
import { ROOM, worldMaterial } from "../traced/light.js";
import { ripples } from "./pond.js";
import { probeFor } from "./room-cubes.js";
import { thingFile, thingMaterial } from "./things.js";
import { Atlas, readVox } from "./vox-file.js";

/** `aSwim`: beat of the fins, how far the body leans into its turn, how strong the stroke is. `l`: length or span of the model as it was drawn. */
const BENDS = {
  tail: (l, k = 0.15) => `float back = clamp(0.34 - position.z / ${l.toFixed(3)}, 0.0, 1.0); transformed.x += ${(l * k).toFixed(4)} * aSwim.z * back * back * sin(position.z * ${(5.2 / l).toFixed(3)} + aSwim.x) - ${(l * 0.006).toFixed(4)} * sin(aSwim.x + 1.2) + aSwim.y * position.z * position.z;`,
  cruise: (l) => `float back = clamp(0.3 - position.z / ${l.toFixed(3)}, 0.0, 1.0); transformed.x += ${(l * 0.11).toFixed(4)} * aSwim.z * back * back * sin(position.z * ${(3.6 / l).toFixed(3)} + aSwim.x) + aSwim.y * position.z * position.z;`,
  wing: (l) => `float far = abs(position.x) / ${l.toFixed(3)}; transformed.y += ${(l * 0.62).toFixed(4)} * aSwim.z * far * far * sin(aSwim.x - far * 2.4 + position.z * ${(1.6 / l).toFixed(3)}) + ${(l * 0.02).toFixed(4)} * sin(aSwim.x + 2.4);`,
  flipper: (l) => `float far = max(0.0, abs(position.x) / ${l.toFixed(3)} - 0.32); transformed.y += ${(l * 0.75).toFixed(4)} * aSwim.z * far * sin(aSwim.x + position.z * 2.0); transformed.z += ${(l * 0.35).toFixed(4)} * aSwim.z * far * cos(aSwim.x + position.z * 2.0);`,
};
/** Of each model: how it bends, its length, beats a second at rest and for each metre a second, and along which axes its rectangles are cut into pieces of how many metres. */
const KINDS = {
  sea_shark: ["tail", 2.4, 2.4, 2.2, { z: 0.06 }], sea_hammer: ["tail", 2.5, 2.4, 2.2, { z: 0.06 }], sea_whale: ["cruise", 6, 1.1, 0.8, { z: 0.15 }], sea_manta: ["wing", 2.9, 1.5, 0.5, { x: 0.08, z: 0.4 }], sea_ray: ["wing", 1.5, 2.0, 1.2, { x: 0.05, z: 0.25 }],
  sea_sting: ["wing", 0.62, 2.6, 2.0, { x: 0.04, z: 0.15 }], sea_turtle: ["flipper", 0.95, 1.7, 0.6, { x: 0.05, z: 0.1 }], sea_grouper: ["tail", 0.95, 2.0, 5, { z: 0.05 }],
};
const FISH = [0.3, 6, 9, { z: 0.03 }];
/** Dots of the screen a cube must be large for the finer of two levels. */
const FINE = { low: [99, 3.4], medium: [4, 1.6], high: [2.4, 1.1], ultra: [1.6, 0.8] };
const AXIS = { x: 0, z: 2 };

/** Cuts the rectangles of a model into pieces no longer than `step` metres along an axis, always between two cubes. */
function slit(geometry, axis, step, cell) {
  const { position, normal, _cell, _look, _texel } = geometry.attributes; const list = [position, normal, _cell, _look, _texel]; const out = list.map(() => []); const n = position.count / 4; const a = AXIS[axis]; const put = (c, from, to, t) => list.forEach(({ array, itemSize: k }, i) => { for (let d = 0; d < k; d += 1) { const p = array[from * k + d]; const q = array[to * k + d]; const v = p + (q - p) * t; out[i].push(i === 0 ? v : i === 2 && d === 3 ? array[c * k + d] : Math.round(v)); } });
  for (let r = 0; r < n; r += 1) {
    const o = r * 4; const at = (i) => position.array[(o + i) * 3 + a]; const [first, second] = [Math.abs(at(1) - at(0)), Math.abs(at(2) - at(1))]; const long = Math.max(first, second); const cells = Math.round(long / cell); const parts = Math.max(1, Math.min(cells, Math.ceil(long / step - 1e-3)));
    for (let p = 0; p < parts; p += 1) { const [s, e] = [Math.round((p / parts) * cells) / Math.max(cells, 1), parts === 1 ? 1 : Math.round(((p + 1) / parts) * cells) / cells]; const ends = first >= second ? [[0, 1, s], [0, 1, e], [3, 2, e], [3, 2, s]] : [[0, 3, s], [1, 2, s], [1, 2, e], [0, 3, e]]; ends.forEach(([f, t, k], c) => put(o + c, o + f, o + t, k)); }
  }
  const made = new BufferGeometry(); ["position", "normal", "_cell", "_look", "_texel"].forEach((name, i) => { const { array, itemSize, normalized } = list[i]; made.setAttribute(name, new BufferAttribute(new array.constructor(out[i]), itemSize, normalized)); });
  const count = out[0].length / 12; const index = new Uint32Array(count * 6); for (let r = 0; r < count; r += 1) index.set([r * 4, r * 4 + 1, r * 4 + 2, r * 4, r * 4 + 2, r * 4 + 3], r * 6); made.setIndex(new BufferAttribute(index, 1)); made.boundingBox = geometry.boundingBox; made.boundingSphere = geometry.boundingSphere; return made;
}

/** The material of a kind: that of all things, its corners moved by the stroke. */
function swimming(atlas, options, bend) {
  const material = thingMaterial(atlas, options); const { onBeforeCompile } = material; const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => { onBeforeCompile.call(material, shader, renderer); shader.vertexShader = `attribute vec3 aSwim;\n${shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\n{ ${bend} }`)}`; }; material.customProgramCacheKey = () => `${key}:swim:${bend}`; return material;
}

/** The way an animal goes: round and round, never twice quite the same. */
class Way {
  constructor({ at, r, v = 0.6, lift = 0, bob = 0.15, from = null }, k) { Object.assign(this, { at, r, v, lift, bob, k, a: (from ?? (k * 0.381966) % 1) * Math.PI * 2, way: Math.sign(v) || 1 }); }

  /** Metres a turn of one radian is long here. */
  pace(a) { return Math.max(0.2, Math.hypot(this.r[0] * Math.sin(a), this.r[1] * Math.cos(a))); }

  put(a, t, out) { const { at, r, k } = this; const near = 0.94 + 0.06 * Math.sin(t * 0.13 + k * 3); return out.set(at[0] + Math.cos(a) * r[0] * near, at[1] + this.lift * Math.sin(a) + this.bob * (0.65 * Math.sin(t * 0.33 + k) + 0.35 * Math.sin(t * 0.57 + k * 2.7)), at[2] + Math.sin(a) * r[1] * near); }

  go(t, dt) { const { k } = this; this.now = Math.abs(this.v) * (1 + 0.24 * Math.sin(t * 0.31 + k) + 0.14 * Math.sin(t * 0.73 + k * 2)); this.a += (this.way * this.now * dt) / this.pace(this.a); }

  /** How sharply it turns, in radians a metre; to the left of its nose is more than nothing. */
  turn(a) { const [x, z] = this.r; const p = this.pace(a); return (-this.way * x * z) / p ** 3; }
}

const m = new Matrix4(); const q = new Quaternion(); const e = new Euler(0, 0, 0, "YXZ"); const p = new Vector3(); const next = new Vector3(); const size = new Vector3(); const side = new Vector3();

/** All animals of one kind: what each of them does, and one mesh for each level. */
class School {
  constructor(name, levels, material) {
    this.name = name; this.all = []; this.levels = levels; this.material = material;
  }

  open() {
    const n = this.all.length; this.meshes = this.levels.map(({ geometry, cell }, i) => { const own = new BufferGeometry(); for (const [name, attribute] of Object.entries(geometry.attributes)) own.setAttribute(name, attribute); own.setIndex(geometry.index); const swim = new InstancedBufferAttribute(new Float32Array(n * 3), 3); swim.setUsage(DynamicDrawUsage); own.setAttribute("aSwim", swim); const mesh = new InstancedMesh(own, this.material, n); mesh.instanceMatrix.setUsage(DynamicDrawUsage); mesh.count = 0; mesh.frustumCulled = false; mesh.layers.set(NO_MIRROR); mesh.name = `${this.name}-${i}`; mesh.userData.cell = cell; return mesh; });
  }

  /** Puts everybody into the mesh of the level that is wanted for how large its cubes are seen. */
  show(eye, dots, [near, far]) {
    for (const mesh of this.meshes) mesh.count = 0; const last = this.meshes.length - 1;
    for (const one of this.all) { const seen = (dots * one.s) / Math.max(0.5, one.p.distanceTo(eye)); let level = 0; while (level < last && this.meshes[level].userData.cell * seen < (level === 0 ? near : far)) level += 1; const mesh = this.meshes[level]; mesh.setMatrixAt(mesh.count, one.m); mesh.geometry.attributes.aSwim.setXYZ(mesh.count, one.beat, one.lean, one.force); mesh.count += 1; }
    for (const mesh of this.meshes) { mesh.visible = mesh.count > 0; if (mesh.visible) { mesh.instanceMatrix.needsUpdate = true; mesh.geometry.attributes.aSwim.needsUpdate = true; } }
  }
}

/** A jellyfish of cubes: the shell of its bell, a frill, arms and threads; `wave`: how far a cube follows the beat, how far it trails, what it is. */
function jelly(seed, cube = 0.025) {
  const cells = new Map(); const rand = seeded(`jelly-${seed}`); const put = (x, y, z, wave, n) => { const at = [x, y, z].map((c) => Math.floor(c / cube)); const key = at.join(); if (!cells.has(key)) cells.set(key, { at, wave, n }); };
  for (let i = 0; i < 26; i += 1) { const b = (i / 25) * 1.72; const r = Math.sin(b) * 0.30; const round = Math.max(1, Math.ceil((r * Math.PI * 2) / cube * 1.6)); for (let j = 0; j < round; j += 1) { const a = (j / round) * Math.PI * 2; const lob = 1 + 0.05 * Math.cos(a * 12) * (i / 25) ** 6; put(Math.cos(a) * r * lob, Math.cos(b) * 0.19, Math.sin(a) * r * lob, [i / 25, 0, 0], [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]); } }
  for (let k = 0; k < 4; k += 1) { const c = (k * Math.PI) / 2 + 0.4; for (let j = 0; j < 18; j += 1) { const t = (j / 18) * Math.PI * 2; put(Math.cos(c) * 0.11 + Math.cos(t) * 0.055, 0.10, Math.sin(c) * 0.11 + Math.sin(t) * 0.055, [0.2, 0, 0.5], [0, 1, 0]); } }
  for (let k = 0; k < 5; k += 1) { const c = (k / 5) * Math.PI * 2 + 0.3; const long = 0.55 + rand() * 0.4; const o = rand() * 6; for (let y = 0; y < long; y += cube) { const v = y / long; const w = 0.055 * (1 - v) ** 0.6 + 0.012; const ruff = Math.sin(v * 26 + o) * 0.03; for (let u = -w; u <= w; u += cube) put(Math.cos(c) * (0.055 + ruff) - Math.sin(c) * u, 0.05 - y, Math.sin(c) * (0.055 + ruff) + Math.cos(c) * u, [0.3, y, 0.6], [Math.cos(c), 0, Math.sin(c)]); } }
  for (let k = 0; k < 16; k += 1) { const c = (k / 16) * Math.PI * 2 + rand() * 0.1; const long = 0.35 + rand() * 0.8; const o = rand() * 6; for (let y = 0; y < long; y += cube) { const r = 0.292 + 0.02 * Math.sin(y * 9 + o); put(Math.cos(c) * r, -0.03 - y, Math.sin(c) * r, [1, y, 1], [Math.cos(c), 0, Math.sin(c)]); } }
  const place = []; const normal = []; const wave = []; const shade = []; const index = []; const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  for (const { at: [x, y, z], wave: w, n } of cells.values()) for (const [i, d] of SIDES.entries()) {
    if (cells.has([x + d[0], y + d[1], z + d[2]].join())) continue; const o = place.length / 3; const u = [d[1], d[2], d[0]]; const v = [d[2], d[0], d[1]]; const thin = w[2] === 1 ? 0.28 : 0.5;
    for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { for (let c = 0; c < 3; c += 1) place.push(([x, y, z][c] + 0.5 + (d[c] + s * u[c] + t * v[c]) * (c === 1 ? 0.5 : thin)) * cube); normal.push(...n); wave.push(...w); shade.push([0.88, 0.88, 1.12, 0.74, 1, 0.94][i]); } index.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const geometry = new BufferGeometry(); for (const [name, list, k] of [["position", place, 3], ["normal", normal, 3], ["wave", wave, 3], ["shade", shade, 1]]) geometry.setAttribute(name, new BufferAttribute(new Float32Array(list), k)); geometry.setIndex(index); return geometry;
}

/** The net of light that waves gather, 0 to about 1.6; p in tiles. */
const CAUSTIC = `float seaNet(vec2 p, float t) {
    vec2 q = mod(p * 6.2831853, 6.2831853) - 250.0; vec2 i = q; float c = 1.0;
    for (int n = 0; n < 4; n++) { float s = t * (1.0 - 3.5 / float(n + 1)); i = q + vec2(cos(s - i.x) + sin(s + i.y), sin(s - i.y) + cos(s + i.x)); c += 1.0 / length(vec2(q.x / (sin(i.x + s) / 0.005), q.y / (cos(i.y + s) / 0.005))); }
    return clamp(pow(abs(1.17 - pow(c / 4.0, 1.4)), 8.0), 0.0, 1.5); }`;
const DEPTH = "uniform vec4 uDepths; uniform float uPaneAt; vec3 sunk(vec3 c, float z) { return mix(uDepths.rgb, c, exp(-uDepths.w * max(0.0, uPaneAt - z))); }";
const JELLY = {
  vertexShader: `attribute vec3 wave; attribute float shade; attribute vec4 aGo; attribute vec3 aBell, aArms; uniform float uTide; varying vec3 vN, vE, vW, vBell, vArms; varying float vShade, vZ;
    void main() {
      vec3 p = position; float t = aGo.x, b = sin(t), beat = pow(max(0.0, b), 1.6) - 0.35 * max(0.0, -b), lag = pow(max(0.0, sin(t - wave.y * 3.2)), 1.6), tail = step(0.01, wave.y);
      p.xz *= 1.0 - 0.20 * beat * wave.x * wave.x * (1.0 - tail) - 0.20 * lag * tail * wave.x; p.y += 0.05 * beat * (1.0 - wave.x);
      p.x += wave.y * 0.16 * sin(uTide * 0.8 + aGo.y + wave.y * 4.0 + position.z * 3.0); p.z += wave.y * 0.16 * cos(uTide * 0.66 + aGo.y + wave.y * 3.4 + position.x * 3.0);
      vec4 at = instanceMatrix * vec4(p, 1.0), e = modelViewMatrix * at; vZ = at.z; vE = e.xyz; vN = normalize(normalMatrix * mat3(instanceMatrix) * normal); vW = wave; vShade = shade; vBell = aBell; vArms = aArms; gl_Position = projectionMatrix * e;
    }`,
  fragmentShader: `${DEPTH} varying vec3 vN, vE, vW, vBell, vArms; varying float vShade, vZ;
    void main() {
      float rim = pow(1.0 - abs(dot(normalize(vN), normalize(-vE))), 1.6); vec3 c; float a;
      if (vW.z < 0.4) { float edge = smoothstep(0.80, 0.98, vW.x); c = mix(vBell, vec3(1.0, 0.97, 0.94), 0.18 + 0.4 * rim) * (0.50 + 0.9 * rim + 0.5 * edge); a = 0.26 + 0.50 * rim + 0.20 * edge; }
      else if (vW.z < 0.55) { c = mix(vArms, vec3(1.0), 0.3) * 1.1; a = 0.75; }
      else if (vW.z < 0.8) { c = mix(vArms, vec3(1.0, 0.98, 0.95), 0.2) * 0.85; a = 0.62 * (1.0 - vW.y * 0.75); }
      else { c = mix(vBell, vec3(1.0), 0.4) * 0.8; a = 0.50 * (1.0 - vW.y * 0.75); }
      gl_FragColor = vec4(sunk(c * vShade, vZ), a);
    }`,
};
/** The surface from below: a bright window straight above, silver nets farther off. */
const TOP = { vertexShader: "varying vec3 vAt; void main() { vAt = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0); }", fragmentShader: `${DEPTH} varying vec3 vAt; uniform float uTide; uniform vec3 uSky; ${CAUSTIC}
    void main() { float a = seaNet(vAt.xz * 0.16, uTide * 0.7), b = seaNet(vAt.zx * 0.37 + 0.3, uTide * 0.5); gl_FragColor = vec4(sunk(uSky * (0.22 + 0.75 * a + 0.30 * b), vAt.z), 1.0); }` };
const SHAFT = { vertexShader: `attribute vec4 aShaft; attribute vec2 aHigh; varying vec2 vU; varying float vK, vZ; uniform float uTide;
    void main() { float y = mix(aHigh.x, aHigh.y, uv.y), down = 1.0 - uv.y, wide = aShaft.z * (0.55 + 0.75 * down); vec3 at = vec3(aShaft.x + aShaft.w * down * (aHigh.y - aHigh.x) + 0.25 * sin(uTide * 0.17 + aShaft.x), y, aShaft.y + 0.12 * down * (aHigh.y - aHigh.x)); vec3 to = cameraPosition - at; at.xz += normalize(vec2(to.z, -to.x)) * position.x * wide; vU = uv; vZ = at.z; vK = 0.55 + 0.45 * sin(uTide * 0.31 + aShaft.x * 1.7) * sin(uTide * 0.19 + aShaft.y * 2.3); gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0); }`,
  fragmentShader: `uniform vec3 uSky; uniform float uTide, uPaneAt; uniform vec4 uDepths; varying vec2 vU; varying float vK, vZ; void main() { float x = vU.x * 2.0 - 1.0, streak = 0.7 + 0.3 * sin(vU.x * 17.0 + uTide * 0.23) * sin(vU.x * 31.0 - uTide * 0.31); gl_FragColor = vec4(uSky * pow(max(0.0, 1.0 - x * x), 2.0) * streak * smoothstep(0.0, 0.55, vU.y) * vK * 0.20 * exp(-uDepths.w * 0.6 * max(0.0, uPaneAt - vZ)), 1.0); }` };
/** Steam: a few soft clouds that always face the eye, rise a little, thin out and begin anew. */
const STEAM = { vertexShader: `attribute vec4 aAt; attribute vec3 aSize; varying vec2 vU; varying float vK, vO; uniform float uTide;
    void main() { float o = aAt.w * 6.28, life = fract(uTide * 0.045 + aAt.w); vec3 at = aAt.xyz + vec3(0.35 * sin(uTide * 0.11 + o), life * aSize.y * 0.6, 0.2 * cos(uTide * 0.09 + o)); vec4 e = viewMatrix * vec4(at, 1.0); float grow = 0.75 + 0.5 * life; e.xy += position.xy * aSize.xy * grow; vU = uv; vO = o; vK = aSize.z * smoothstep(0.0, 0.25, life) * (1.0 - smoothstep(0.45, 1.0, life)) * smoothstep(1.2, 4.0, -e.z); gl_Position = projectionMatrix * e; }`,
  fragmentShader: `uniform float uTide; varying vec2 vU; varying float vK, vO; float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main() { vec2 q = vU * 2.0 - 1.0; float away = max(0.0, 1.0 - dot(q, q)); vec2 p = vU * vec2(2.6, 2.0) + vec2(vO * 3.0, vO - uTide * 0.10); float c = n(p) * 0.6 + n(p * 2.3 + 7.0) * 0.28 + n(p * 5.1) * 0.12; gl_FragColor = vec4(vec3(0.62, 0.66, 0.64), vK * away * away * smoothstep(0.25, 0.85, c)); }` };
const FALL = { vertexShader: "varying vec2 vU; varying vec3 vAt; void main() { vU = uv; vAt = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0); }",
  fragmentShader: `uniform float uTide; uniform vec3 uSky; varying vec2 vU; varying vec3 vAt; float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main() { float a = vAt.x + vAt.z, y = vAt.y; a += 0.05 * sin(y * 3.0 + n(vec2(a * 2.0, y)) * 4.0); float fine = n(vec2(a * 26.0, y * 1.6 + uTide * 3.4)), broad = n(vec2(a * 7.0, y * 0.7 + uTide * 1.9)), lace = smoothstep(0.62, 0.95, fine * 0.65 + broad * 0.5); float foot = exp(-vU.y * 14.0); gl_FragColor = vec4(uSky * (0.05 + 0.42 * lace + 0.35 * foot * fine), 1.0); }` };

export class Sea {
  constructor(spec, { quality = "high", probes = [] } = {}) {
    Object.assign(this, { spec, quality, probes, group: new Group(), owned: [], schools: new Map(), drifters: [], tide: { value: 0 }, sky: { value: new Color(...(spec.sky ?? [0.62, 1.0, 1.05])) } }); this.group.name = "sea"; const own = { uTide: this.tide, uSky: this.sky, uDepths: ROOM.uDepths, uPaneAt: ROOM.uPaneAt }; const low = quality === "low";
    const shader = (code, more) => { const made = new ShaderMaterial({ ...code, uniforms: own, ...more }); this.owned.push(made); return made; }; const add = (mesh, name) => { mesh.name = name; mesh.layers.set(NO_MIRROR); mesh.frustumCulled = false; this.owned.push(mesh.geometry); this.group.add(mesh); return mesh; };
    if (spec.top) { const [x0, z0, x1, z1] = spec.top.box; const flat = new PlaneGeometry(x1 - x0, z1 - z0); flat.rotateX(Math.PI / 2); add(new Mesh(flat, shader(TOP)), "sea-top").position.set((x0 + x1) / 2, spec.top.y, (z0 + z1) / 2); }
    if (spec.shafts?.length) { const flat = new PlaneGeometry(2, 1); const n = spec.shafts.length; flat.setAttribute("aShaft", new InstancedBufferAttribute(new Float32Array(spec.shafts.flat()), 4)); flat.setAttribute("aHigh", new InstancedBufferAttribute(new Float32Array(spec.shafts.flatMap(() => [spec.floor ?? 0, spec.top?.y ?? 6])), 2)); const mesh = add(new InstancedMesh(flat, shader(SHAFT, { blending: AdditiveBlending, transparent: true, depthWrite: false, side: DoubleSide }), n), "sea-shafts"); mesh.renderOrder = 4; }
    if (spec.bubbles?.length) { const water = looseWater("rise", spec.bubbles.map(([x, y, z, high]) => ({ at: [x, y, z], give: [high, 0, 0] })), low ? 6 : 14, 0xc4f4fc); water.layers.set(NO_MIRROR); this.group.add(water); this.owned.push(water.geometry, water.material); }
    for (const basin of spec.basins ?? []) this._basin(basin, add);
    if (spec.steam?.length) { const each = low ? 2 : 4; const n = spec.steam.length * each; const flat = new PlaneGeometry(1, 1); const at = []; const wide = []; spec.steam.forEach(([x, y, z, w, high, thick], i) => { for (let k = 0; k < each; k += 1) { at.push(x + w * 0.22 * Math.sin(k * 2.4 + i), y + high * 0.25, z + 0.3 * Math.cos(k * 2.4), (k + i * 0.37) / each % 1); wide.push(w, high, thick * (low ? 1.5 : 1)); } }); flat.setAttribute("aAt", new InstancedBufferAttribute(new Float32Array(at), 4)); flat.setAttribute("aSize", new InstancedBufferAttribute(new Float32Array(wide), 3)); const mesh = add(new InstancedMesh(flat, shader(STEAM, { transparent: true, depthWrite: false }), n), "sea-steam"); mesh.renderOrder = 6; }
    for (const [x0, z0, x1, z1, foot, head] of spec.falls ?? []) { const flat = new PlaneGeometry(Math.hypot(x1 - x0, z1 - z0), head - foot); this.film ??= shader(FALL, { transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide }); const mesh = add(new Mesh(flat, this.film), "sea-fall"); mesh.position.set((x0 + x1) / 2, (foot + head) / 2, (z0 + z1) / 2); mesh.rotation.y = -Math.atan2(z1 - z0, x1 - x0); mesh.renderOrder = 3; }
    for (const [i, { box, n, s = 1, tones, cube }] of (spec.jellies ?? []).entries()) this._jellies(i, box, low ? Math.ceil(n * 0.7) : n, s, tones, shader(JELLY, { transparent: true, depthWrite: false, side: DoubleSide }), cube);
    this.ready = this._arrive(low);
  }

  /** Water that lies open: a skin that mirrors the room and moves, and its body, a breath of colour in front of what stands in it. */
  _basin({ box, at, r, y, floor = null, tint = [0.02, 0.16, 0.2], alpha = 0.34, calm = 1 }, add) {
    const [x0, z0, x1, z1] = box ?? [at[0] - r, at[1] - r, at[0] + r, at[1] + r]; const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2]; this.skins ??= []; this.wave ??= ripples(); const near = this.probes.length ? probeFor(this.probes, p.set(x, y, z)) : 0; const probe = this.probes[near]; const wave = this.wave; const flat = r ? new CircleGeometry(r, 48) : new PlaneGeometry(x1 - x0, z1 - z0); flat.rotateX(-Math.PI / 2);
    const uv = flat.attributes.uv; const place = flat.attributes.position; for (let i = 0; i < uv.count; i += 1) uv.setXY(i, place.getX(i) / 2.4, place.getZ(i) / 2.4);
    const water = worldMaterial(new MeshStandardMaterial({ color: new Color(...tint), roughness: 0.05, metalness: 0, transparent: true, opacity: alpha, normalMap: wave, depthWrite: false }), { box: probe?.uniforms }); water.envMap = probe?.texture ?? null; water.normalScale.set(0.4 * calm, 0.4 * calm); water.envMapIntensity = 0.4 + 0.6 * calm; const top = add(new Mesh(flat, water), "sea-basin"); top.position.set(x, y, z); top.renderOrder = 3; this.skins.push({ material: water, near }); this.owned.push(water, wave);
    if (floor !== null) { const body = new MeshBasicMaterial({ color: new Color(...tint).multiplyScalar(1.6), transparent: true, opacity: 0.24, depthWrite: false }); this.owned.push(body); const walls = add(new Mesh(new BoxGeometry(x1 - x0 - 0.02, y - floor, z1 - z0 - 0.02), body), "sea-body"); walls.position.set(x, (y + floor) / 2, z); walls.renderOrder = 2; }
  }

  _jellies(i, [x0, y0, z0, x1, y1, z1], n, s, tones, material, cube = 0.025) {
    const geometry = jelly(i, this.quality === "low" ? Math.max(0.05, cube) : cube); const rand = seeded(`drift-${i}`); const colour = new Color(); const mesh = new InstancedMesh(geometry, material, n); const all = Array.from({ length: n }, (_, k) => ({ x: rand(), y: (k + 0.5) / n, z: rand(), o: rand() * 6.28, s: s * (0.7 + 0.6 * rand()), up: 0.05 + 0.05 * rand() }));
    const go = new InstancedBufferAttribute(new Float32Array(n * 4), 4); geometry.setAttribute("aGo", go); for (const [name, at] of [["aBell", 0], ["aArms", 1]]) geometry.setAttribute(name, new InstancedBufferAttribute(new Float32Array(all.flatMap((_, k) => colour.setHex(tones[k % tones.length][at]).toArray())), 3));
    mesh.name = `jellies-${i}`; mesh.layers.set(NO_MIRROR); mesh.frustumCulled = false; mesh.renderOrder = 2; this.group.add(mesh); this.owned.push(geometry, mesh); this.drifters.push({ mesh, go, all, box: [x0, y0, z0, x1, y1, z1] });
  }

  async _arrive(low) {
    const { spec } = this; const list = [...(spec.cast ?? []).filter((one) => !(low && one.fine)), ...(spec.shoals ?? []).filter((one) => !(low && one.fine)).map((one) => ({ ...one, shoal: true }))]; const names = [...new Set(list.map((one) => one.is))]; this.atlas = new Atlas(1024, 128); const files = new Map();
    await Promise.all(names.map(async (name) => { try { files.set(name, await Promise.all([low ? null : thingFile(name), thingFile(`${name}_lo`)])); } catch (error) { console.warn(`sea: ${name}`, error); } })); if (this.over) return this;
    for (const name of names) {
      if (!files.has(name)) continue; const [near, far] = files.get(name); const [bend, long, rest, quick, cuts] = KINDS[name] ?? ["tail", ...FISH]; const probe = this.probes[this.probes.length ? probeFor(this.probes, p.set(...list.find((one) => one.is === name).at)) : 0]; const material = swimming(this.atlas, { quality: this.quality, box: probe?.uniforms }, BENDS[bend](long, KINDS[name] ? 0.15 : 0.22)); material.envMap = probe?.texture ?? null; this.owned.push(material);
      const parts = [...(near ? readVox(near, { atlas: this.atlas }).parts.slice(0, 1) : []), ...readVox(far, { atlas: this.atlas }).parts]; const levels = parts.map((part) => { let { geometry } = part; for (const [axis, step] of Object.entries(cuts)) geometry = slit(geometry, axis, Math.max(step, part.cell * 2), part.cell); this.owned.push(geometry); return { geometry, cell: part.cell }; }); this.schools.set(name, Object.assign(new School(name, levels, material), { rest, quick, long, near: this.probes.indexOf(probe) }));
    }
    list.forEach((one, k) => {
      const school = this.schools.get(one.is); if (!school) return; const way = new Way(one, k * 1.9); (this.ways ??= []).push(way); const n = one.shoal ? Math.max(4, Math.round(one.n * (low ? 0.45 : 1))) : 1; const rand = seeded(`shoal-${k}`); const [wide, high, deep] = one.spread ?? [0.5, 0.4, 0.9];
      for (let i = 0; i < n; i += 1) { const a = i * 2.4; const out = Math.sqrt((i + 0.4) / n); school.all.push({ way, shoal: Boolean(one.shoal), x: Math.cos(a) * out * wide, y: Math.sin(a) * out * high, lag: one.shoal ? rand() * 2 * deep : 0, o: rand() * 6.28, s: (one.s ?? 1) * (one.shoal ? 0.8 + 0.4 * rand() : 1), beat: rand() * 6.28, lean: 0, force: 1, p: new Vector3(), m: new Matrix4() }); }
    });
    for (const school of this.schools.values()) { school.open(); for (const mesh of school.meshes) { this.group.add(mesh); this.owned.push(mesh.geometry, mesh); } } this.tick(0, 0, true); return this;
  }

  /** The room has a new picture of itself. */
  reflect(texture, at) { for (const { material, near } of [...this.schools.values(), ...(this.skins ?? [])]) if (near === at && material.envMap !== texture) { material.envMap = texture; material.needsUpdate = true; } }

  tick(t, dt, calm) {
    const { spec } = this; const pass = calm ? 0 : Math.min(dt, 0.1); this.now = (this.now ?? 40) + pass; const { now } = this; this.tide.value = now;
    ROOM.uNet.value.set(spec.net?.[0] ?? 0, spec.net?.[1] ?? 0.4, now * 0.6, 0); ROOM.uDepths.value.set(...(spec.depths ?? [0, 0, 0, 0])); ROOM.uPaneAt.value = spec.pane ?? 0;
    if (this.wave) this.wave.offset.set(0.09 * Math.sin(now * 0.21) + now * 0.012, 0.09 * Math.cos(now * 0.17));
    for (const way of this.ways ?? []) way.go(now, pass);
    for (const school of this.schools.values()) for (const one of school.all) {
      const { way, shoal } = one; const a = way.a - (way.way * one.lag) / way.pace(way.a); way.put(a, now - one.lag * 1.5, p); way.put(a + (way.way * 0.12) / way.pace(a), now - one.lag * 1.5 + 0.1, next); const yaw = Math.atan2(next.x - p.x, next.z - p.z); const climb = Math.atan2(next.y - p.y, Math.hypot(next.x - p.x, next.z - p.z)); let extra = 0;
      if (shoal) { // Each keeps its place in the crowd only roughly; now and then all of them shrink together or burst apart.
        const wide = 1 + 0.22 * Math.sin(now * 0.23 + way.k) + 0.5 * Math.max(0, Math.sin(now * 0.37 + way.k * 2)) ** 12; const aside = one.x * wide + 0.10 * Math.sin(now * 0.8 + one.o); extra = 0.16 * Math.cos(now * 0.8 + one.o); side.set(Math.cos(yaw), 0, -Math.sin(yaw)); p.addScaledVector(side, aside); p.y += one.y * wide + 0.06 * Math.sin(now * 0.6 + one.o * 2); }
      const turn = way.turn(a); e.set(-climb * 0.8, yaw + extra, Math.max(-0.55, Math.min(0.55, -turn * (school.long > 2 ? 0.5 : 0.25)))); one.p.copy(p); one.m.compose(p, q.setFromEuler(e), size.setScalar(one.s)); one.lean = (Math.max(-0.5 / school.long, Math.min(0.5 / school.long, turn)) / 2) * one.s;
      // Strokes and gliding by turns.
      one.force = 0.62 + 0.38 * Math.sin(now * 0.41 + one.o + way.k); one.beat += pass * (school.rest + school.quick * way.now) * (0.8 + 0.3 * one.force) / Math.sqrt(one.s);
    }
    for (const { mesh, go, all, box: [x0, y0, z0, x1, y1, z1] } of this.drifters) {
      all.forEach((one, i) => { one.beat = (one.beat ?? one.o) + pass * 2.1; const rise = (one.y + (now * one.up) / (y1 - y0)) % 1; const y = y0 + (y1 - y0) * (0.5 - 0.5 * Math.cos(rise * Math.PI * 2)); m.compose(p.set(x0 + (x1 - x0) * (0.5 + 0.46 * Math.sin(one.x * 6.28 + now * 0.05 * (i % 2 ? 1 : -1))), y, z0 + (z1 - z0) * (0.5 + 0.46 * Math.sin(one.z * 6.28 + now * 0.043))), q.setFromEuler(e.set(0.16 * Math.sin(now * 0.23 + one.o), one.o + now * 0.05, 0.16 * Math.cos(now * 0.19 + one.o))), size.setScalar(one.s)); mesh.setMatrixAt(i, m); go.setXYZW(i, one.beat, one.o, 0, 0); }); mesh.instanceMatrix.needsUpdate = true; go.needsUpdate = true;
    }
    if (this.eye) this.look(this.eye, this.dots);
  }

  /** @param {Vector3} eye @param {number} dots how many dots of the screen a metre is large, seen from one metre away */
  look(eye, dots) { this.eye = (this.eye ?? new Vector3()).copy(eye); this.dots = dots; for (const school of this.schools.values()) school.meshes && school.show(eye, dots, FINE[this.quality] ?? FINE.high); }

  dispose() { this.over = true; ROOM.uNet.value.x = 0; ROOM.uDepths.value.w = 0; for (const o of this.owned) o.dispose?.(); this.atlas?.dispose(); this.group.clear(); }
}
