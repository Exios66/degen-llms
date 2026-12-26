/**
 * Out of doors at the Mandalay stables and tracks: the evening sky, the towers and
 * hills behind it, grass, sand, white rails, stands full of people. The racetrack,
 * the show arena and the yard are all built from these.
 */
import {
  AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, CatmullRomCurve3, Color, CylinderGeometry, DirectionalLight, Fog,
  Group, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, Points, Quaternion, Scene,
  ShaderMaterial, SphereGeometry, TubeGeometry, Vector3, mergeGeometries,
} from "../../vendor/three.bundle.js";
import { seeded } from "./hash.js";
import { canvasTexture, fbm, getProp, haloCloud, HALO_SCALE, instanceProp, PropBuilder, SHARED, signMesh } from "./kit.js";
import "./props/core.js";

/** An outdoor scene with sky, sun and floodlight, ready for grounds and horses. */
export function eveningScene({ skyline = "north" } = {}) {
  const scene = new Scene();
  scene.fog = new Fog(0x7d5a68, 110, 640);
  scene.add(skyDome());
  const fill = new HemisphereLight(0xb4bce8, 0x80604a, 1.35);
  const sun = new DirectionalLight(0xffc98c, 2.9);
  sun.position.set(-40, 34, 48);
  const rim = new DirectionalLight(0xffa6a0, 0.7);
  rim.position.set(30, 16, -50);
  scene.add(fill, sun, sun.target, rim);
  if (skyline === "north") scene.add(buildBackdrop());
  return { scene, sun };
}

/** Keep the sun's shadow box around whatever is being watched. */
export function shadeAround(sun, x, z, reach, size) {
  sun.position.set(x - 40, 34, z + 48);
  sun.target.position.set(x, 0, z);
  sun.castShadow = size > 0;
  const { camera } = sun.shadow;
  if (camera.right !== reach) {
    Object.assign(camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 5, far: 160 });
    camera.updateProjectionMatrix();
    sun.shadow.mapSize.set(size || 512, size || 512);
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
  }
}

function skyDome() {
  const mesh = new Mesh(new SphereGeometry(10, 32, 20), new ShaderMaterial({
    side: BackSide, depthWrite: false, fog: false,
    vertexShader: "varying vec3 vP; void main() { vP = normalize(position); gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0)).xyww; }",
    fragmentShader: `varying vec3 vP;
      float n(vec3 p) { return fract(sin(dot(floor(p), vec3(12.9, 78.2, 37.7))) * 43758.5); }
      void main() {
        float h = max(vP.y, 0.0);
        float sun = pow(max(dot(normalize(vec3(-0.75, 0.05, -0.55)), vP), 0.0), 7.0);
        vec3 low = mix(vec3(0.6, 0.28, 0.24), vec3(1.0, 0.52, 0.2), sun);
        vec3 c = mix(low, vec3(0.27, 0.15, 0.27), smoothstep(0.0, 0.17, h));
        c = mix(c, vec3(0.08, 0.085, 0.2), smoothstep(0.1, 0.42, h));
        c = mix(c, vec3(0.022, 0.026, 0.08), smoothstep(0.4, 1.0, h));
        float band = sin(vP.x * 6.0 + vP.y * 42.0 + sin(vP.z * 7.0) * 1.8) * sin(vP.z * 4.0 - vP.y * 25.0);
        c += low * smoothstep(0.45, 1.0, band) * smoothstep(0.02, 0.08, h) * smoothstep(0.42, 0.12, h) * 0.3;
        c += vec3(0.9, 0.85, 1.0) * step(0.9985, n(vP * 190.0)) * smoothstep(0.3, 0.6, h) * 0.7;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return mesh;
}

/** Colour of the evening air, which the city sinks into with distance. */
const HAZE = new Color(0.2, 0.105, 0.17);

/** Prisms and lamps gathered into one mesh per window pattern, so a whole skyline is a handful of draws. */
class CityBuilder {
  constructor() { this.parts = new Map(); this.rand = seeded("skyline"); }

  part(name) {
    if (!this.parts.has(name)) this.parts.set(name, { pos: [], uv: [], color: [], haze: [] });
    return this.parts.get(name);
  }

  /** Upright walls round a plan of [x, z] points, windows kept to their real size, with a dark flat roof. */
  prism(name, plan, y0, h, { color = 0xffffff, far = 0, roof = true } = {}) {
    const part = this.part(name); const c = new Color(color);
    const lift = Math.floor(this.rand() * 12) / 12;
    const put = (x, y, z, u, v, k = 1) => {
      part.pos.push(x, y, z); part.uv.push(u, v); part.color.push(c.r * k, c.g * k, c.b * k);
      part.haze.push(Math.min(0.9, far + 0.4 * Math.exp(-Math.max(0, y) / 22)));
    };
    let run = 0;
    plan.forEach(([ax, az], i) => {
      const [bx, bz] = plan[(i + 1) % plan.length];
      const len = Math.hypot(bx - ax, bz - az);
      // The sun has just gone down in the west, so walls that face it keep some of its light.
      const west = len ? (az - bz) / len : 0;
      const k = 0.62 + 0.75 * Math.max(0, west);
      const [u0, u1] = [run / WINDOW_TILE[0], (run + len) / WINDOW_TILE[0]].map((u) => u + lift);
      const [v0, v1] = [y0 / WINDOW_TILE[1] + lift, (y0 + h) / WINDOW_TILE[1] + lift];
      for (const [x, y, z, u, v] of [[ax, y0, az, u0, v0], [bx, y0, bz, u1, v0], [ax, y0 + h, az, u0, v1], [ax, y0 + h, az, u0, v1], [bx, y0, bz, u1, v0], [bx, y0 + h, bz, u1, v1]]) put(x, y, z, u, v, k);
      run += len;
    });
    if (roof) for (let i = 1; i < plan.length - 1; i++) for (const [x, z] of [plan[0], plan[i], plan[i + 1]]) put(x, y0 + h, z, 0, 0, 0.3);
  }

  /** Sloping walls from a plan up to one point. */
  spire(name, plan, [tx, tz], h, { color, far }) {
    const part = this.part(name); const c = new Color(color);
    plan.forEach(([ax, az], i) => {
      const [bx, bz] = plan[(i + 1) % plan.length]; const half = Math.hypot(bx - ax, bz - az) / 2 / WINDOW_TILE[0];
      const k = 0.7 + 0.7 * Math.max(0, (az - bz) / (half * 2 * WINDOW_TILE[0]));
      for (const [x, y, z, u, v] of [[ax, -1, az, -half, 0], [bx, -1, bz, half, 0], [tx, h, tz, 0, h * 1.2 / WINDOW_TILE[1]]]) {
        part.pos.push(x, y, z); part.uv.push(u, v); part.color.push(c.r * k, c.g * k, c.b * k); part.haze.push(far + (y < 0 ? 0.35 : 0));
      }
    });
  }

  box(name, x, z, w, d, y0, h, turn = 0, look = {}) {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    this.prism(name, [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => [x + (a * w / 2) * c + (b * d / 2) * s, z - (a * w / 2) * s + (b * d / 2) * c]), y0, h, look);
  }

  lamp(x, z, w, d, y0, h, turn, color, far) { this.box("lamps", x, z, w, d, y0, h, turn, { color, far: far * 0.6 }); }

  /** A tower with setbacks, a lit crown and sometimes a mast or a neon edge. */
  tower(x, z, w, h, far) {
    const { rand } = this;
    const turn = Math.atan2(-x, -z); const name = `glass${Math.floor(rand() * 4)}`;
    const tint = [0xffe8d8, 0xd8e4ff, 0xffd8ea, 0xe8ffee][Math.floor(rand() * 4)];
    const glow = [0xffcf8a, 0xff7ab0, 0x7ae8f0, 0xb89aff][Math.floor(rand() * 4)];
    const look = { color: tint, far };
    const d = w * (0.5 + rand() * 0.4);
    if (rand() < 0.24) {
      const plan = Array.from({ length: 18 }, (_, i) => [x + Math.cos((-i / 18) * Math.PI * 2) * w / 2, z + Math.sin((-i / 18) * Math.PI * 2) * w / 2]);
      this.prism(name, plan, -2, h, look);
      this.prism("lamps", plan, h - 2, 1.4, { color: glow, far: far * 0.6 });
      this.prism(name, plan.map(([a, b]) => [x + (a - x) * 0.6, z + (b - z) * 0.6]), h - 2, h * 0.1, look);
      return;
    }
    const steps = 1 + Math.floor(rand() * 3);
    let base = -2; let wide = w; let deep = d;
    for (let i = 0; i < steps; i++) {
      const tall = i === steps - 1 ? h - base : (h - base) * (0.52 + rand() * 0.2);
      this.box(name, x, z, wide, deep, base, tall, turn, look);
      base += tall;
      this.lamp(x, z, wide + 0.5, deep + 0.5, base - 0.5, 0.8, turn, i === steps - 1 ? glow : 0xd8a878, far);
      wide *= 0.72; deep *= 0.78;
    }
    if (rand() < 0.45) { this.lamp(x, z, 0.8, 0.8, base, h * 0.16, turn, 0x8a7a88, far); this.lamp(x, z, 1.6, 1.6, base + h * 0.16, 1.6, turn, 0xff4a3a, 0); }
    if (rand() < 0.4) for (const side of [-1, 1]) this.lamp(x + Math.cos(turn) * side * w * 0.5 + Math.sin(turn) * d * 0.5, z - Math.sin(turn) * side * w * 0.5 + Math.cos(turn) * d * 0.5, 0.9, 0.9, 2, h * 0.5, turn, glow, far);
  }

  finish() {
    const group = new Group();
    for (const [name, part] of this.parts) {
      const geo = new BufferGeometry();
      for (const [key, size] of [["pos", 3], ["uv", 2], ["color", 3], ["haze", 1]]) geo.setAttribute(key === "pos" ? "position" : key, new BufferAttribute(new Float32Array(part[key]), size));
      const glass = name !== "lamps";
      const mat = new MeshBasicMaterial({ vertexColors: true, map: glass ? windows(name) : null, fog: false, side: 2 });
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uHaze = { value: HAZE };
        shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nattribute float haze; varying float vHaze;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvHaze = haze;");
        shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uHaze; varying float vHaze;")
          .replace("#include <color_fragment>", `#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb * ${glass ? "1.0" : "1.7"}, uHaze, vHaze);`);
      };
      mat.customProgramCacheKey = () => `horse-city-${glass}`;
      group.add(new Mesh(geo, mat));
    }
    return group;
  }
}

/** Metres of wall one window picture covers: sixteen bays by sixteen floors. */
const WINDOW_TILE = [50, 56];

const windows = (name) => canvasTexture(`city:${name}`, 512, 512, (g, w, h) => {
  const r = seeded(name);
  const [body, pane, lit, second] = {
    glass0: ["#2c2b48", "#14162a", "#ffd9a0", "#ffb878"], glass1: ["#40303c", "#1a1524", "#ffe6b8", "#ffc890"], glass2: ["#24384e", "#0c1c30", "#bfeef2", "#ffe0b0"],
    glass3: ["#4a3e3e", "#1e1824", "#ffcfa0", "#ffd9ec"], bronze: ["#c98a34", "#8a5220", "#ffe9b4", "#ffcf7a"], podium: ["#6a5058", "#43323e", "#ffdca0", "#ff9ac0"],
  }[name];
  g.fillStyle = body; g.fillRect(0, 0, w, h);
  const [bw, bh] = [w / 16, h / 16];
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const on = r();
    g.fillStyle = pane; g.fillRect((x + 0.12) * bw, (y + 0.2) * bh, bw * 0.76, bh * 0.62);
    g.globalAlpha = on < 0.36 ? 0.75 + r() * 0.25 : on < 0.6 ? 0.2 : 0;
    g.fillStyle = r() < 0.72 ? lit : second;
    g.fillRect((x + 0.12) * bw, (y + 0.2) * bh, bw * 0.76, bh * 0.62);
    // Curtains half drawn, and a mullion.
    g.globalAlpha = 0.45; g.fillStyle = body; g.fillRect((x + 0.12) * bw, (y + 0.2) * bh, bw * 0.76 * r() * 0.5, bh * 0.62); g.fillRect((x + 0.48) * bw, (y + 0.2) * bh, bw * 0.05, bh * 0.62);
    g.globalAlpha = 1;
  }
  g.fillStyle = "rgba(255,226,200,0.2)"; for (let x = 0; x <= 16; x += 4) g.fillRect(x * bw - 1.5, 0, 3, h);
  g.fillStyle = "rgba(20,10,26,0.3)"; for (let y = 0; y < 16; y += 1) g.fillRect(0, (y + 0.92) * bh, w, bh * 0.1);
}, { repeat: true });

/** The hills, and in front of them the Strip: three gold wings, the pyramid, the wheel, the needle and everybody else. */
function buildBackdrop() {
  const group = new Group();
  const hills = [];
  for (const [r, low, high, foot, peak] of [[560, 40, 84, 0x9a5a5c, 0x5a3a58], [500, 14, 44, 0x8a4f56, 0x3a2844]]) {
    const pos = []; const col = []; const n = 180;
    const [f, t] = [new Color(foot), new Color(peak)];
    const height = (i) => low + (high - low) * fbm((i % n) / 9 + r, 3, { octaves: 5 });
    for (let i = 0; i < n; i++) {
      const [a, b] = [i, i + 1].map((k) => (k / n) * Math.PI * 2);
      const p = (q, y) => [Math.cos(q) * r, y, Math.sin(q) * r];
      const ridge = 0.82 + 0.36 * fbm(i / 3, r, { octaves: 2 });
      for (const [q, up] of [[p(a, -4), 0], [p(b, -4), 0], [p(a, height(i)), 1], [p(a, height(i)), 1], [p(b, -4), 0], [p(b, height(i + 1)), 1]]) { const c = up ? t : f; pos.push(...q); col.push(c.r * ridge, c.g * ridge, c.b * ridge); }
    }
    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
    geo.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
    hills.push(geo);
  }
  group.add(new Mesh(mergeGeometries(hills), new MeshBasicMaterial({ vertexColors: true, fog: false, side: 2 })));

  const city = new CityBuilder(); const { rand } = city;
  const at = (turn, r) => [Math.cos(turn) * r, Math.sin(turn) * r];
  const north = (k) => -Math.PI * (0.02 + 0.96 * k);
  for (let i = 0; i < 26; i++) city.tower(...at(north((i + rand() * 0.8) / 26), 430 + rand() * 50), 14 + rand() * 14, 34 + rand() ** 1.6 * 92, 0.5);
  const open = (x) => Math.abs(x + 34) > 92 && Math.abs(x - 118) > 44 && Math.abs(x + 172) > 34;
  for (let i = 0; i < 17; i++) { const [x, z] = at(north((i + rand() * 0.8) / 17), 345 + rand() * 40); if (open(x)) city.tower(x, z, 17 + rand() * 16, 34 + rand() ** 1.4 * 74, 0.16); }
  for (let i = 0; i < 40; i++) {
    const [x, z] = at(north((i + rand() * 0.5) / 40), 262 + rand() * 40); const turn = Math.atan2(-x, -z); const [w, h] = [20 + rand() * 26, 6 + rand() * 13];
    city.box("podium", x, z, w, 16, -1, h, turn, { far: 0.12 });
    city.lamp(x, z, w + 0.6, 16.6, h - 1.6, 0.7, turn, [0xffcf8a, 0xff6aa0, 0x6ae0ea][i % 3], 0.1);
    city.lamp(x + Math.sin(turn) * 8.3, z + Math.cos(turn) * 8.3, w * 0.8, 0.4, 0.6, 2.4, turn, 0xffb868, 0.1);
  }
  // Three curved wings meeting at a lift core, close enough to fill a corner of the frame.
  const [bx, bz] = [-34, -322];
  for (const swing of [-0.95, 0.95, Math.PI]) {
    const wing = (side) => Array.from({ length: 11 }, (_, i) => { const k = i / 10; const a = swing + (k - 0.5) * 0.5 * (swing > 3 ? 0 : -Math.sign(swing)); const reach = 5 + k * 66; return [bx + Math.sin(a) * reach + Math.cos(a) * side * 9, bz + Math.cos(a) * reach * 0.75 - Math.sin(a) * side * 9]; });
    const plan = [...wing(-1), ...wing(1).reverse()];
    city.prism("bronze", plan, -2, 78, { far: 0.06 }); city.prism("bronze", plan, 76, 5, { color: 0xfff0c8, far: 0.02 }); city.prism("lamps", plan, 75.2, 0.9, { color: 0xffd890, far: 0 });
  }
  city.box("bronze", bx, bz + 6, 26, 24, -2, 90, 0, { color: 0xfff0d0, far: 0.04 }); city.lamp(bx, bz + 6, 27, 25, 87, 1.2, 0, 0xffe0a0, 0);
  // The pyramid, its edges lit and its beam up.
  const [px, pz] = [-172, -270]; const foot = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => [px + a * 34, pz + b * 34]);
  city.spire("glass2", foot, [px, pz], 48, { color: 0xb4a8d8, far: 0.08 });
  for (const [x, z] of foot) for (let i = 0; i < 24; i++) { const k = 1 - i / 24; city.lamp(px + (x - px) * k, pz + (z - pz) * k, 0.7, 0.7, i * 2, 1.2, 0, 0xffe6b0, 0); }
  // The needle, far down the Strip.
  const [nx, nz] = at(north(0.36), 430);
  city.prism("glass0", Array.from({ length: 12 }, (_, i) => [nx + Math.cos(-i * Math.PI / 6) * 4, nz + Math.sin(-i * Math.PI / 6) * 4]), 0, 128, { color: 0xffe0d0, far: 0.3 });
  for (const [r, y, h] of [[13, 118, 3], [16, 121, 5], [11, 126, 4]]) city.prism(h === 5 ? "podium" : "lamps", Array.from({ length: 20 }, (_, i) => [nx + Math.cos(-i * Math.PI / 10) * r, nz + Math.sin(-i * Math.PI / 10) * r]), y, h, { color: 0xffc890, far: 0.2 });
  city.lamp(nx, nz, 1.4, 1.4, 130, 34, 0, 0xff8a7a, 0.2);
  // The wheel, turned to face the track.
  const [wx, wz, wr] = [118, -300, 37];
  for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2; city.lamp(wx + Math.cos(a) * wr, wz, 3.4, 1, wr + 5 + Math.sin(a) * wr, 1.1, 0, i % 6 ? 0xff7ac0 : 0xffe6f4, 0.05); }
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; for (let k = 2; k < 12; k++) city.lamp(wx + Math.cos(a) * wr * k / 12, wz, 0.5, 0.4, wr + 5 + Math.sin(a) * wr * k / 12, 0.5, 0, 0xa86ad0, 0.1); }
  for (const side of [-1, 1]) for (let i = 0; i < 20; i++) city.lamp(wx + side * (1 - i / 20) * 17, wz + 1, 1.2, 1, (i / 20) * (wr + 5), 2.3, 0, 0x9a8aa8, 0.12);
  group.add(city.finish());

  const sign = signMesh("Mandalay Bay", { height: 13, color: 0xffe2a4, boost: 1.7 });
  sign.material.fog = false;
  sign.position.set(bx, 94, bz + 19);
  group.add(sign);
  const beam = new Mesh(new CylinderGeometry(3.4, 0.9, 260, 14, 1, true), new MeshBasicMaterial({ color: 0xa8b4e8, transparent: true, opacity: 0.13, depthWrite: false, fog: false, blending: AdditiveBlending, side: 2 }));
  beam.position.set(px, 176, pz);
  group.add(beam);

  // Oaks along the far fence settle the buildings into the ground: dark under, warm on top.
  const crown = new SphereGeometry(1, 11, 8); const tone = []; const leaf = crown.attributes.position;
  for (let i = 0; i < leaf.count; i++) {
    const [x, y, z] = [leaf.getX(i), leaf.getY(i), leaf.getZ(i)]; const push = 0.78 + 0.5 * fbm(x * 2.6 + 9, y * 2.6 + z * 3.1 + 9, { octaves: 2 });
    leaf.setXYZ(i, x * push, y * push, z * push);
  }
  for (let i = 0; i < leaf.count; i++) { const k = 0.35 + 0.65 * Math.max(0, crown.attributes.normal.getY(i)); tone.push(0.13 * k, 0.15 * k, 0.085 * k); }
  crown.setAttribute("color", new BufferAttribute(new Float32Array(tone), 3));
  const oaks = new InstancedMesh(crown, new MeshBasicMaterial({ vertexColors: true, fog: false }), 420);
  const m = new Matrix4();
  for (let i = 0; i < 420; i++) { const [x, z] = at(north((i + rand()) / 420), 232 + rand() * 22); const r = 1.4 + rand() * 2.3; oaks.setMatrixAt(i, m.makeScale(r * 1.25, r, r).setPosition(x, r * (0.6 + rand() * 0.7), z)); }
  oaks.computeBoundingSphere();
  group.add(oaks);
  return group;
}

// ─── Ground ────────────────────────────────────────────────────────────────

const speckle = (key, size, base, vary, extra = () => {}) => canvasTexture(key, size, size, (g, w, h) => {
  const image = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const n = fbm((x / w) * 10, (y / h) * 10, { octaves: 4, period: 10, seed: 3 }) - 0.5;
    const f = fbm((x / w) * 60, (y / h) * 60, { octaves: 2, period: 60, seed: 8 }) - 0.5;
    const k = 1 + n * vary + f * vary * 1.3 + (extra(x / w, y / h) ?? 0);
    const i = (y * w + x) * 4;
    for (let c = 0; c < 3; c++) image.data[i + c] = Math.max(0, Math.min(255, base[c] * k));
    image.data[i + 3] = 255;
  }
  g.putImageData(image, 0, 0);
}, { repeat: true });

/** Marks drawn once and once more over each edge, so the picture tiles. Mid grey leaves the ground as it is. */
const marks = (key, count, paint) => canvasTexture(key, 512, 512, (g, w, h) => {
  const r = seeded(key);
  g.fillStyle = "#808080"; g.fillRect(0, 0, w, h);
  g.lineCap = "round";
  for (let i = 0; i < count; i++) {
    const [x, y, k, turn] = [r() * w, r() * h, r(), r()];
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) if (x + dx > -40 && x + dx < w + 40 && y + dy > -40 && y + dy < h + 40) paint(g, x + dx, y + dy, k, turn, w / 512, i / count);
  }
}, { repeat: true, srgb: false });

/** Single blades leaning every way, the last ones drawn catching the light. */
const blades = () => marks("horse:blades", 5200, (g, x, y, k, turn, s, late) => {
  const v = 14 + late * 150 + k * 90;
  g.strokeStyle = `rgba(${v},${v},${v * 0.8},0.92)`; g.lineWidth = (1.7 + k * 1.7) * s;
  const a = -1.57 + (turn - 0.5) * 2.2; const len = (12 + k * 18) * s;
  g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * len * 0.6, y + Math.sin(a) * len * 0.5, x + Math.cos(a) * len + (turn - 0.5) * 8 * s, y + Math.sin(a) * len); g.stroke();
});

/** Grooves left by the harrow, running the way the horses do, with clods and hoofprints over them. */
const grooves = () => canvasTexture("horse:grooves", 512, 512, (g, w, h) => {
  const image = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const drift = (fbm((x / w) * 4, (y / h) * 4, { octaves: 2, period: 4, seed: 5 }) - 0.5) * 1.5;
    const tine = Math.sin((y / h) * Math.PI * 2 * 22 + drift);
    const crumb = fbm((x / w) * 70, (y / h) * 90, { octaves: 2, period: 0, seed: 9 }) - 0.5;
    const v = 128 + Math.sign(tine) * Math.abs(tine) ** 0.7 * 26 + crumb * 74;
    image.data.set([v, v, v, 255], (y * w + x) * 4);
  }
  g.putImageData(image, 0, 0);
  const r = seeded("hoof"); const s = w / 512;
  for (let i = 0; i < 260; i++) {
    const [x, y, k] = [(0.02 + r() * 0.96) * w, (0.02 + r() * 0.96) * h, r()];
    g.fillStyle = "rgba(40,30,20,0.5)"; g.beginPath(); g.ellipse(x + 1.6 * s, y + 1.8 * s, (1.5 + k * 3) * s, (1 + k * 2.2) * s, k * 6, 0, 7); g.fill();
    g.fillStyle = "rgba(210,200,190,0.8)"; g.beginPath(); g.ellipse(x, y, (1.4 + k * 2.6) * s, (1 + k * 2) * s, k * 6, 0, 7); g.fill();
  }
  for (let i = 0; i < 13; i++) {
    const [x, y] = [(0.06 + r() * 0.88) * w, (0.06 + r() * 0.88) * h];
    g.lineWidth = 5 * s; g.strokeStyle = "rgba(30,22,16,0.5)"; g.beginPath(); g.ellipse(x, y, 13 * s, 10 * s, 0, 0.7, 5.6); g.stroke();
    g.lineWidth = 2 * s; g.strokeStyle = "rgba(225,215,200,0.55)"; g.beginPath(); g.ellipse(x + 2 * s, y + 3 * s, 16 * s, 13 * s, 0, 0.5, 2.2); g.stroke();
  }
}, { repeat: true, srgb: false });

/**
 * Lit ground that holds up under the camera: `near` is a close picture laid over the
 * base every `size` metres, which fades out before it can shimmer, and `bands` are the
 * passes of the mower or the harrow, `wide` metres each, across the run of the texture or down it.
 */
function ground(name, base, { near, size, bright, bands, wide, along, depth }) {
  const mat = new MeshLambertMaterial({ map: base });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uNear = { value: near };
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 metres; varying vec2 vMetres;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvMetres = metres;");
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uNear; varying vec2 vMetres;")
      .replace("#include <map_fragment>", `#include <map_fragment>
        float away = length(vViewPosition);
        vec3 close = texture2D(uNear, vMetres / ${size.toFixed(2)}).rgb;
        vec3 broad = texture2D(uNear, vMetres.${along ? "xy" : "yx"} / ${(size * 3.7).toFixed(2)} + 0.31).rgb;
        diffuseColor.rgb *= mix(vec3(1.0), close * 2.0, ${depth.toFixed(2)} * (1.0 - smoothstep(14.0, 70.0, away)));
        diffuseColor.rgb *= mix(vec3(1.0), broad * 2.0, 0.22 * (1.0 - smoothstep(40.0, 150.0, away)));
        float pass = vMetres.${along ? "y" : "x"} / ${wide.toFixed(2)};
        float soft = max(0.035, fwidth(pass) * 1.2);
        float band = smoothstep(0.25 - soft, 0.25 + soft, abs(fract(pass * 0.5) - 0.5));
        diffuseColor.rgb *= ${bright.toFixed(2)} * mix(1.0 - ${bands.toFixed(3)}, 1.0 + ${bands.toFixed(3)}, band);`);
  };
  mat.customProgramCacheKey = () => `horse-ground-${name}`;
  return mat;
}

export const turf = () => ground("turf", speckle("horse:turf", 512, [88, 124, 58], 0.22), { near: blades(), size: 2.3, bright: 1.06, bands: 0.2, wide: 5, along: false, depth: 0.95 });
export const dirt = () => ground("dirt", speckle("horse:dirt", 512, [172, 138, 102], 0.22), { near: grooves(), size: 2.6, bright: 1, bands: 0.045, wide: 2.5, along: true, depth: 0.7 });
export const footing = () => ground("footing", speckle("horse:footing", 512, [208, 186, 152], 0.2), { near: grooves(), size: 3, bright: 0.98, bands: 0.03, wide: 3, along: true, depth: 0.6 });
export const paving = () => new MeshStandardMaterial({
  map: canvasTexture("horse:paving", 512, 512, (g, w, h) => {
    const r = seeded("paving");
    g.fillStyle = "#5d4a48"; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) {
      const k = 0.85 + r() * 0.3;
      g.fillStyle = `rgb(${142 * k},${112 * k},${98 * k})`;
      g.beginPath(); g.roundRect(((x + (y % 2) / 2) * w) / 8 + 2, (y * h) / 16 + 2, w / 8 - 4, h / 16 - 4, 5); g.fill();
    }
  }, { repeat: true }), roughness: 0.75, envMapIntensity: 0.6,
});

/** Flat ground: a rectangle centred on x, z with its texture repeating every `tile` metres. */
export function plate(material, x, z, w, d, y = 0, tile = 12) {
  const geo = new BufferGeometry();
  const at = [[-1, -1], [-1, 1], [1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => [x + (sx * w) / 2, z + (sz * d) / 2]);
  geo.setAttribute("position", new BufferAttribute(new Float32Array(at.flatMap(([px, pz]) => [px, y, pz])), 3));
  geo.setAttribute("normal", new BufferAttribute(new Float32Array(at.flatMap(() => [0, 1, 0])), 3));
  geo.setAttribute("uv", new BufferAttribute(new Float32Array(at.flatMap(([px, pz]) => [px / tile, -pz / tile])), 2));
  geo.setAttribute("metres", new BufferAttribute(new Float32Array(at.flat()), 2));
  const mesh = new Mesh(geo, material);
  mesh.receiveShadow = true;
  return mesh;
}

/** Ground laid along a path: `point(s, out)` gives { x, z }. */
export function strip(material, point, [from, to], [inner, outer], { y = 0.02, step = 3, tile = 9, across = 1 } = {}) {
  const pos = []; const uv = []; const normal = [];
  const n = Math.ceil((to - from) / step);
  for (let i = 0; i < n; i++) for (let j = 0; j < across; j++) {
    const s = [i, i + 1].map((k) => from + ((to - from) * k) / n);
    const o = [j, j + 1].map((k) => inner + ((outer - inner) * k) / across);
    for (const [a, b] of [[0, 0], [0, 1], [1, 0], [0, 1], [1, 1], [1, 0]]) {
      const p = point(s[a], o[b]);
      pos.push(p.x, y, p.z);
      uv.push(s[a] / tile, o[b] / tile);
      normal.push(0, 1, 0);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
  geo.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  geo.setAttribute("metres", new BufferAttribute(new Float32Array(uv.map((v) => v * tile)), 2));
  const mesh = new Mesh(geo, material);
  mesh.receiveShadow = true;
  return mesh;
}

/** Longer grass the mower cannot reach: tufts at [x, z], thick enough to hide where turf meets dirt. */
export function tufts(spots) {
  const r = seeded("tufts"); const pos = []; const col = [];
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4; const [x, z] = [Math.cos(a) * 0.09 * r(), Math.sin(a) * 0.09 * r()]; const h = 0.13 + r() * 0.15; const lean = 0.03 + r() * 0.09; const [w, b] = [0.017, a * 1.7];
    pos.push(x - Math.cos(b) * w, 0, z - Math.sin(b) * w, x + Math.cos(b) * w, 0, z + Math.sin(b) * w, x + Math.cos(a) * lean, h, z + Math.sin(a) * lean);
    col.push(0.42, 0.46, 0.36, 0.42, 0.46, 0.36, 1.15, 1.15, 1);
  }
  const geo = new BufferGeometry();
  for (const [name, list] of [["position", pos], ["color", col]]) geo.setAttribute(name, new BufferAttribute(new Float32Array(list), 3));
  const mesh = new InstancedMesh(geo, new MeshBasicMaterial({ vertexColors: true, color: 0x6c7c34, side: 2 }), spots.length);
  const m = new Matrix4(); const q = new Quaternion(); const up = new Vector3(0, 1, 0);
  spots.forEach(([x, z], i) => { const k = 0.8 + r() * 0.7; mesh.setMatrixAt(i, m.compose(new Vector3(x, 0, z), q.setFromAxisAngle(up, r() * 6.3), new Vector3(k, k, k))); });
  mesh.computeBoundingSphere();
  return mesh;
}

/** White running rail along a list of [x, z] points. */
export function railing(points, { closed = false, height = 1.08, every = 3.4, bars = [1] } = {}) {
  const group = new Group();
  const white = new MeshStandardMaterial({ color: 0xf4eee6, roughness: 0.4 });
  const curve = new CatmullRomCurve3(points.map(([x, z]) => new Vector3(x, height, z)), closed, "catmullrom", 0.1);
  const length = curve.getLength();
  for (const at of bars) {
    const tube = new Mesh(new TubeGeometry(curve, Math.max(8, Math.round(length / 2.4)), at === 1 ? 0.06 : 0.035, 7, closed), white);
    tube.position.y = height * (at - 1);
    tube.castShadow = true;
    group.add(tube);
  }
  const count = Math.max(2, Math.round(length / every) + (closed ? 0 : 1));
  const posts = new InstancedMesh(new CylinderGeometry(0.035, 0.045, height, 7), white, count);
  const m = new Matrix4();
  for (let i = 0; i < count; i++) {
    const p = curve.getPointAt(Math.min(1, i / (closed ? count : count - 1)));
    posts.setMatrixAt(i, m.makeTranslation(p.x, height / 2, p.z));
  }
  posts.castShadow = true;
  posts.computeBoundingSphere();
  group.add(posts);
  return group;
}

// ─── People, trees and lamps ───────────────────────────────────────────────

const CLOTHES = [0x9c3a48, 0x4a7288, 0xdccfb8, 0x4a3c58, 0xc99c58, 0xe4e0d8, 0x3f7a70, 0xc07486, 0x3a4260, 0xa87858];
const SKIN = [0xf0c8a0, 0xd9a57e, 0xb07a52, 0x7c5236, 0x5a3a28];

/** A crowd: `spots` are { x, y, z, ry }. `cheer.value` from 0 to 1 gets them on their feet. */
export function crowd(spots, cheer) {
  const rand = seeded(`crowd:${spots.length}`);
  const group = new Group();
  const lively = (mat) => {
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { uTime: SHARED.uTime, uCheer: cheer });
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTime; uniform float uCheer;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          float who = instanceMatrix[3].x * 3.1 + instanceMatrix[3].z * 5.7;
          transformed.y += abs(sin(uTime * (5.0 + fract(who) * 2.0) + who)) * 0.2 * uCheer * step(0.3, fract(who * 1.7));
          transformed.x += sin(uTime * 0.8 + who) * 0.02;`);
    };
    mat.customProgramCacheKey = () => "horse-crowd";
    return mat;
  };
  const piece = (geo, shade, x, y, z = 0) => {
    const g = geo.toNonIndexed().translate(x, y, z);
    g.setAttribute("color", new BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(shade), 3));
    return g;
  };
  const torso = mergeGeometries([
    piece(new CapsuleGeometry(0.17, 0.32, 1, 7).scale(1.12, 1, 0.75), 1, 0, 1.05),
    ...[-1, 1].flatMap((side) => [
      piece(new BoxGeometry(0.13, 0.82, 0.15), 0.3, side * 0.085, 0.41),
      piece(new BoxGeometry(0.09, 0.52, 0.1).rotateZ(side * 0.14), 0.9, side * 0.25, 1.02),
    ]),
  ]);
  const head = new SphereGeometry(0.12, 7, 5).toNonIndexed().translate(0, 1.52, 0);
  head.setAttribute("color", new BufferAttribute(new Float32Array(head.attributes.position.count * 3).fill(1), 3));
  const m = new Matrix4(); const q = new Quaternion(); const c = new Color(); const up = new Vector3(0, 1, 0);
  for (const [geo, palette] of [[torso, CLOTHES], [head, SKIN]]) {
    const mesh = new InstancedMesh(geo, lively(new MeshLambertMaterial({ vertexColors: true })), spots.length);
    spots.forEach((s, i) => {
      const k = 0.92 + rand() * 0.16;
      mesh.setMatrixAt(i, m.compose(new Vector3(s.x, s.y ?? 0, s.z), q.setFromAxisAngle(up, s.ry ?? 0), new Vector3(k, k, k)));
      mesh.setColorAt(i, c.set(palette[Math.floor(rand() * palette.length)]));
    });
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  return group;
}

/** Royal palms at [x, z, scale]. */
export function palms(spots) {
  return instanceProp(getProp("palm", { h: 4.4 }), spots.map(([x, z, scale = 2], i) => ({ x, z, scale, ry: i * 2.4 }))).group;
}

/** Floodlight masts at [x, z], each turned to `ry`. Returns their mesh and halos. */
export function floodlights(spots, height = 17) {
  const p = new PropBuilder("horse-floodlight");
  p.post(0.24, height, { rTop: 0.13, color: 0xb9b2b4, mat: "satin", seg: 10 });
  p.box(3.6, 1.7, 0.22, { at: [0, height + 0.6, 0], color: 0x2a2432 });
  for (let i = 0; i < 8; i++) p.sphere(0.3, { at: [-1.3 + (i % 4) * 0.87, height + 0.2 + Math.floor(i / 4) * 0.8, 0.14], scale: [1, 1, 0.4], color: 0xfff1d8, mat: "glow", boost: 3, seg: 10 });
  p.halo({ at: [0, height + 0.6, 0.6], color: 0xffe2b8, size: 7, alpha: 0.5 });
  const { group, halos } = instanceProp(p.finish(), spots.map(([x, z, ry]) => ({ x, z, ry })));
  group.add(haloCloud(halos));
  return group;
}

/** Dust kicked up by hooves: a ring of soft puffs reused as the horses run. */
export class Dust {
  constructor(color = 0xb08a68, count = 260) {
    this.count = count;
    this.next = 0;
    this.time = 0;
    const geo = new BufferGeometry();
    this.spot = new BufferAttribute(new Float32Array(count * 3), 3);
    this.life = new BufferAttribute(new Float32Array(count * 2).fill(-9), 2);
    geo.setAttribute("position", this.spot);
    geo.setAttribute("life", this.life);
    this.material = new ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uNow: { value: 0 }, uScale: HALO_SCALE, uColor: { value: new Color(color) } },
      vertexShader: `attribute vec2 life; uniform float uNow, uScale; varying float vA;
        void main() {
          float t = (uNow - life.x) / 0.95;
          vA = t < 0.0 || t > 1.0 ? 0.0 : (1.0 - t) * smoothstep(0.0, 0.12, t) * 0.42;
          vec3 p = position + vec3(0.0, 0.1 + t * 0.55 * life.y, 0.0);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = vA > 0.0 ? min(300.0, (0.25 + t * 1.15) * life.y * uScale * projectionMatrix[1][1] / max(0.1, -mv.z)) : 0.0;
        }`,
      fragmentShader: `uniform vec3 uColor; varying float vA;
        void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(uColor, vA * smoothstep(1.0, 0.1, d)); 
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new Points(geo, this.material);
    this.mesh.frustumCulled = false;
  }

  puff(x, y, z, size = 1) {
    const i = this.next;
    this.next = (i + 1) % this.count;
    this.spot.setXYZ(i, x, y, z);
    this.life.setXY(i, this.time, size);
    this.spot.needsUpdate = this.life.needsUpdate = true;
  }

  tick(dt) { this.time += dt; this.material.uniforms.uNow.value = this.time; }
}

/** Free everything a scene made for itself; the kit keeps its shared parts. */
export function clearScene(scene) {
  scene.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
  scene.clear();
}
