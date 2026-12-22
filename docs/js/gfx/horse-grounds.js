/**
 * Out of doors at the Mandalay stables and tracks: the evening sky, the towers and
 * hills behind it, grass, sand, white rails, stands full of people. The racetrack,
 * the show arena and the yard are all built from these.
 */
import {
  BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, CatmullRomCurve3, Color, CylinderGeometry, DirectionalLight, Fog,
  Group, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, Points, Quaternion, Scene,
  ShaderMaterial, SphereGeometry, TubeGeometry, Vector3, mergeGeometries,
} from "../../vendor/three.bundle.js";
import { seeded } from "./hash.js";
import { canvasTexture, fbm, getProp, haloCloud, HALO_SCALE, instanceProp, PropBuilder, SHARED } from "./kit.js";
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
  const backdrop = buildBackdrop();
  if (skyline === "north") scene.add(backdrop);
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

/** Red hills, the Strip's lights and the gold wings of Mandalay Bay. */
function buildBackdrop() {
  const group = new Group();
  const rand = seeded("backdrop");
  const hills = [];
  for (const [r, low, high, color] of [[480, 26, 58, 0x4a2f46], [430, 10, 32, 0x32223a]]) {
    const pos = []; const col = []; const n = 150;
    const c = new Color(color);
    const height = (i) => low + (high - low) * fbm((i % n) / 9 + r, 3, { octaves: 4 });
    for (let i = 0; i < n; i++) {
      const [a, b] = [i, i + 1].map((k) => (k / n) * Math.PI * 2);
      const p = (t, y) => [Math.cos(t) * r, y, Math.sin(t) * r];
      const quad = [p(a, -4), p(b, -4), p(a, height(i)), p(a, height(i)), p(b, -4), p(b, height(i + 1))];
      for (const q of quad) { pos.push(...q); col.push(c.r, c.g, c.b); }
    }
    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
    geo.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
    hills.push(geo);
  }
  group.add(new Mesh(mergeGeometries(hills), new MeshBasicMaterial({ vertexColors: true, fog: false, side: 2 })));

  const windows = (key, body, lit, cols, rows) => canvasTexture(`tower:${key}`, 256, 512, (g, w, h) => {
    const r = seeded(key);
    g.fillStyle = body; g.fillRect(0, 0, w, h);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const on = r();
      g.fillStyle = lit;
      g.globalAlpha = on < 0.2 ? 0.85 : on < 0.55 ? 0.3 : 0.08;
      g.fillRect((x + 0.2) * (w / cols), (y + 0.28) * (h / rows), (w / cols) * 0.6, (h / rows) * 0.44);
    }
    g.globalAlpha = 1;
  });
  const tower = (key, body, lit, w, h, d, x, z, ry = 0, cols = 14, rows = 34) => {
    const mesh = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ map: windows(key, body, lit, cols, rows), color: 0xcdbfc4, fog: false }));
    mesh.position.set(x, h / 2 - 2, z);
    mesh.rotation.y = ry;
    group.add(mesh);
  };
  // The three wings of the resort, close enough to fill a corner of the frame.
  for (const [i, turn] of [-0.55, 0, 0.55].entries()) tower(`bay${i}`, "#a8752c", "#ffe2a0", 62, 74, 15, -70 + i * 48, -300 - Math.abs(turn) * 30, turn, 26, 40);
  for (let i = 0; i < 17; i++) {
    const body = ["#3a3350", "#4b3448", "#334058", "#453a42"][i % 4];
    const lit = ["#ffd9a0", "#ffb0c4", "#9fe6ea", "#fff0d0"][i % 4];
    const a = -Math.PI * (0.06 + 0.88 * ((i + rand() * 0.5) / 17));
    const r = 350 + rand() * 40;
    if (Math.abs(Math.cos(a) * r + 22) < 90) continue;
    tower(`strip${i % 6}`, body, lit, 16 + rand() * 24, 26 + rand() * 62, 16, Math.cos(a) * r, Math.sin(a) * r, -a - Math.PI / 2, 14, 36);
  }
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

export const turf = () => new MeshLambertMaterial({ map: speckle("horse:turf", 512, [92, 122, 62], 0.5, (u) => (u < 0.5 ? 0.08 : -0.08)) });
export const dirt = () => new MeshLambertMaterial({ map: speckle("horse:dirt", 512, [182, 156, 118], 0.24, (u, v) => Math.sin(v * Math.PI * 2 * 26) * 0.05) });
export const footing = () => new MeshLambertMaterial({ map: speckle("horse:footing", 512, [208, 186, 152], 0.24) });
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
  const mesh = new Mesh(geo, material);
  mesh.receiveShadow = true;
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
