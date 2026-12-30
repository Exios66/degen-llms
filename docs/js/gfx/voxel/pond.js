/**
 * A round basin of water with koi of cubes in it, seen from above: `pond` { at: [x, y, z] of the water's middle, r, floor: height of its bed } in room.json.
 *   const pond = new Pond(spec, { quality, probe }); scene.add(pond.group); pond.tick(seconds, calm);
 */
import { AdditiveBlending, BufferAttribute, BufferGeometry, CircleGeometry, Color, DataTexture, Group, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, MeshStandardMaterial, Quaternion, RepeatWrapping, ShaderMaterial, Vector3 } from "../../../vendor/three.bundle.js";
import { NO_MIRROR } from "../post.js";
import { worldMaterial } from "../traced/light.js";
import { solid } from "./reef.js";

/** Koi from above, looking right: letters as in reef.js. The first is the one with a name. */
const BODY = ["....pp.......", "..WWOOWWWW...", ".WOOOOWWOOWW.", "WWOOOOWWOOWKW", "WWOOOOWWOOWKW", ".WOOOOWWOOWW.", "..WWOOWWWW...", "....pp......."]; const TAIL = ["o...", "oo..", ".oo.", ".ooo", ".ooo", ".oo.", "oo..", "o..."];
const COATS = [{ O: 0xf0701c, W: 0xf58a2c, K: 0x1c1512, p: 0xf9b070, o: 0xf79a4a }, { O: 0xd8361e, W: 0xf7f1e6, K: 0x1c1512, p: 0xf4e4d6, o: 0xf6e0d2 }, { O: 0xf2b430, W: 0xf8cf62, K: 0x1c1512, p: 0xfbe0a0, o: 0xf9d478 }, { O: 0x25262b, W: 0xf4efe6, K: 0xd8361e, p: 0xe4ded4, o: 0xd9d2c8 }, { O: 0xe8542a, W: 0xf6efe2, K: 0x1c1512, p: 0xf5dccb, o: 0xf3c9ae }];
const CUBE = 0.02; const TAU = Math.PI * 2; const UP = new Vector3(0, 1, 0); const at = new Vector3(); const turn = new Quaternion(); const beat = new Quaternion(); const size = new Vector3(); const whole = new Matrix4(); const tail = new Matrix4();

/** Ripples as slopes: waves that cross each other, the same on all four sides. */
export function ripples(n = 128) {
  const data = new Uint8Array(n * n * 4); const waves = [[1, 2, 0.3], [-2, 1, 1.7], [3, -1, 4.1], [-1, -3, 2.6], [4, 3, 5.2]];
  for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) { let [u, v] = [0, 0]; for (const [a, b, o] of waves) { const c = Math.cos(((a * x + b * y) / n) * TAU + o) / Math.hypot(a, b); u += a * c; v += b * c; } data.set([128 + u * 24, 128 + v * 24, 235, 255], (y * n + x) * 4); }
  const map = new DataTexture(data, n, n); map.wrapS = map.wrapT = RepeatWrapping; map.magFilter = LinearFilter; map.minFilter = LinearMipmapLinearFilter; map.generateMipmaps = true; map.repeat.set(1.6, 1.6); map.needsUpdate = true; return map;
}

/** The wall of the basin under water, of small dull tiles: polished cubes seen from the side would shine through the water. */
function tiles(r, low, high, size = 0.05) {
  const round = Math.round((TAU * r) / size); const rows = Math.max(1, Math.round((high - low) / size)); const place = []; const normal = []; const color = []; const index = []; const paint = new Color();
  for (let i = 0; i < round; i += 1) for (let k = 0; k < rows; k += 1) {
    const [a, b] = [(i / round) * TAU, ((i + 1) / round) * TAU]; const [y0, y1] = [k, k + 1].map((n) => low + ((high - low) * n) / rows); const n = place.length / 3; const m = (a + b) / 2;
    paint.setHex(0x1f5a55).multiplyScalar(0.62 + 0.5 * (Math.abs(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1));
    for (const [c, y] of [[a, y0], [b, y0], [b, y1], [a, y1]]) { place.push(Math.cos(c) * r, y, Math.sin(c) * r); normal.push(-Math.cos(m), 0, -Math.sin(m)); color.push(paint.r, paint.g, paint.b); } index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  const geometry = new BufferGeometry(); for (const [name, list] of Object.entries({ position: place, normal, color })) geometry.setAttribute(name, new BufferAttribute(new Float32Array(list), 3)); geometry.setIndex(index); return geometry;
}

/** The net of light that waves throw on the bed. */
const NET = `uniform float uTime; varying vec2 vAt;
  void main() { vec2 p = floor(vAt / 0.025 + 0.5) * 0.025 * 5.0; float v = 0.0; for (int i = 0; i < 3; i++) { float k = float(i); p += 0.5 * sin(p.yx * 1.6 + uTime * vec2(0.5, 0.37) + k * 2.1); v += 1.0 / (0.25 + 5.0 * abs(sin(p.x * 1.4 + k) + cos(p.y * 1.5 - k))); }
    gl_FragColor = vec4(vec3(0.16, 0.42, 0.40) * pow(v / 3.0, 2.0) * 0.5 * (1.0 - smoothstep(0.75, 1.0, length(vAt) / RADIUS)), 1.0); }`;

export class Pond {
  constructor({ at: [x, y, z], r, floor = 0.02 }, { quality = "high", probe = null } = {}) {
    this.group = new Group(); this.group.name = "pond"; this.group.position.set(x, 0, z); this.owned = []; this.r = r; this.low = floor; this.high = y; const flat = (geometry) => geometry.rotateX(-Math.PI / 2); const box = probe?.uniforms;
    const skin = worldMaterial(new MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0, emissive: 0x2a1a10, emissiveIntensity: 0.4 }), { box }); skin.envMap = probe?.texture ?? null; this.owned.push(skin);
    this.koi = (quality === "low" ? COATS.slice(0, 3) : COATS).map((coat, i) => {
      const long = BODY[0].length; const body = new InstancedMesh(flat(solid(BODY, coat, CUBE, -long / 2, true)), skin, 1); const fin = new InstancedMesh(flat(solid(TAIL, coat, CUBE, -TAIL[0].length, false)), skin, 1); for (const mesh of [body, fin]) { mesh.frustumCulled = false; mesh.layers.set(NO_MIRROR); mesh.name = `koi-${i}`; this.group.add(mesh); this.owned.push(mesh.geometry, mesh); }
      return { body, fin, half: (long / 2) * CUBE, way: 0.42 + 0.42 * ((i * 0.618) % 1), pace: (0.17 + 0.05 * (i % 3)) * (i % 2 ? -1 : 1), at: i * 1.7, deep: 0.35 + 0.4 * ((i * 0.38) % 1), big: 0.86 + 0.1 * (i % 3) };
    });
    const net = new ShaderMaterial({ uniforms: { uTime: { value: 0 } }, defines: { RADIUS: r.toFixed(3) }, vertexShader: "varying vec2 vAt; void main() { vAt = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: NET, blending: AdditiveBlending, transparent: true, depthWrite: false }); const bed = new Mesh(flat(new CircleGeometry(r, 40)), net); bed.position.y = floor + 0.01; bed.layers.set(NO_MIRROR); bed.name = "pond-light"; this.net = net; this.group.add(bed); this.owned.push(net, bed.geometry);
    const clay = worldMaterial(new MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }), { box }); clay.envMap = probe?.texture ?? null; const wall = new Mesh(tiles(r - 0.045, floor, y - 0.02), clay); wall.layers.set(NO_MIRROR); wall.name = "pond-wall"; this.group.add(wall); this.owned.push(clay, wall.geometry);
    this.wave = ripples();
    const water = worldMaterial(new MeshStandardMaterial({ color: new Color(0x0d3a40), roughness: 0.05, metalness: 0, transparent: true, opacity: 0.42, normalMap: this.wave, depthWrite: false }), { box }); water.envMap = probe?.texture ?? null; water.normalScale.set(0.32, 0.32); const top = new Mesh(flat(new CircleGeometry(r, 48)), water); top.position.y = y; top.renderOrder = 2; top.layers.set(NO_MIRROR); top.name = "pond-water"; this.water = water; this.group.add(top); this.owned.push(water, top.geometry, this.wave);
    this.materials = [skin, clay, water]; this.tick(0, false);
  }

  /** The room has a new picture of itself. */
  reflect(texture) { for (const material of this.materials) if (material.envMap !== texture) { material.envMap = texture; material.needsUpdate = true; } }

  tick(seconds, calm) {
    const t = calm ? 12 : seconds; this.net.uniforms.uTime.value = t; this.wave.offset.set(0.09 * Math.sin(t * 0.21) + t * 0.012, 0.09 * Math.cos(t * 0.17));
    for (const { body, fin, half, way, pace, at: start, deep, big } of this.koi) {
      // Round the basin, wandering in and out, always along the way they look.
      const place = (s) => { const a = start + s * pace; const r = (this.r - half * 1.15) * (way + 0.16 * Math.sin(s * 0.13 + start * 3)); return [Math.cos(a) * r, Math.sin(a) * r]; }; const [x, z] = place(t); const [x1, z1] = place(t + 0.05); const yaw = Math.atan2(-(z1 - z), x1 - x);
      turn.setFromAxisAngle(UP, yaw + Math.sin(t * 3.1 + start) * 0.09); whole.compose(at.set(x, this.low + 0.05 + (this.high - this.low - 0.12) * deep, z), turn, size.setScalar(big)); body.setMatrixAt(0, whole);
      beat.setFromAxisAngle(UP, Math.sin(t * 3.1 + start + 0.9) * 0.42); tail.compose(at.set(-half, 0, 0), beat, size.setScalar(1)).premultiply(whole); fin.setMatrixAt(0, tail); body.instanceMatrix.needsUpdate = fin.instanceMatrix.needsUpdate = true;
    }
  }

  dispose() { for (const o of this.owned) o.dispose?.(); this.group.clear(); }
}
