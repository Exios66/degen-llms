/**
 * Stands for the televised games: a raked bowl around a playing surface and the
 * people in it. The people are the resort's own guests, photographed once onto a
 * small sheet and then shown thousands of times as cards that turn to the
 * camera, so a full house is one draw call and its cheering costs nothing.
 */
import {
  BufferAttribute, BufferGeometry, Color, DirectionalLight, DoubleSide, HalfFloatType, HemisphereLight, InstancedBufferAttribute, InstancedBufferGeometry,
  LinearFilter, LinearMipmapLinearFilter, Mesh, MeshStandardMaterial, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector3, WebGLRenderTarget,
} from "../../vendor/three.bundle.js";
import { seeded } from "./hash.js";
import { SHARED } from "./kit.js";
import { ROOM } from "./traced/light.js";
import { Person } from "./people.js";

/** Shirts photographed in this green are dyed to any colour in the shader. */
const DYE = 0x00ff00;
const FANS = [
  { outfit: "hoodie", hairstyle: "short", skin: 0xe0ac84, hair: 0x2e1d16 },
  { outfit: "polo", hairstyle: "ponytail", skin: 0xf2cfae, hair: 0x8a5a30 },
  { outfit: "hoodie", hairstyle: "afro", skin: 0x7a4a30, hair: 0x1c1518 },
  { outfit: "polo", hairstyle: "short", hat: "cap", hatColor: DYE, skin: 0xf0c6a0, hair: 0x5a3520 },
  { outfit: "polo", hairstyle: "long", skin: 0xc98d62, hair: 0x2e1d16 },
  { outfit: "hoodie", hairstyle: "bald", beard: true, skin: 0xa56c46, hair: 0x3a2a2c },
  { outfit: "polo", hairstyle: "curly", glasses: "clear", skin: 0x8d5a3a, hair: 0x1c1518 },
  { outfit: "hoodie", hairstyle: "side", hat: "cap", hatColor: DYE, skin: 0xf2cfae, hair: 0xd8b06a },
];
const CELL = [96, 128];
/** What part of a figure a card shows, in metres: from the lap up, with room for raised arms. */
const FRAME = { left: -0.68, right: 0.68, bottom: 0.5, top: 2.31 };
/** Height of a figure on whose measure the seats go: a card is this much of it. */
const TALL = 1.8;

/** An empty sheet, and the photographs on it as soon as everyone is there: each once with their hands down and once with them up. */
function photograph(renderer) {
  const target = new WebGLRenderTarget(CELL[0] * FANS.length, CELL[1] * 2, { type: HalfFloatType, samples: 4, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter });
  const fans = FANS.map((fan) => new Person({ color: DYE, accent: 0xffd98a, dyed: true, ...fan })); target.gone = false;
  Promise.all(fans.map((fan) => fan.ready)).then(() => { if (!target.gone) develop(renderer, target, fans); }).finally(() => fans.forEach((fan) => fan.dispose()));
  return target;
}

function develop(renderer, target, fans) {
  const scene = new Scene();
  const key = new DirectionalLight(0xfff2dc, 2.2);
  key.position.set(-1.6, 3.4, 3);
  const rim = new DirectionalLight(0xbfd0ff, 1.1);
  rim.position.set(2.4, 2.4, -2);
  scene.add(key, rim, new HemisphereLight(0xdfe4ff, 0x5a4858, 1.35));
  const camera = new OrthographicCamera(FRAME.left, FRAME.right, FRAME.top, FRAME.bottom, 0.1, 10);
  camera.position.set(0, 0.5, 5);
  camera.rotation.x = -0.1;
  const before = { target: renderer.getRenderTarget(), auto: renderer.autoClear, color: renderer.getClearColor(new Color()), alpha: renderer.getClearAlpha() };
  const shadows = renderer.shadowMap.enabled; const traced = ROOM.uTraced.value; ROOM.uTraced.value = 0;
  renderer.shadowMap.enabled = false;
  renderer.setRenderTarget(target);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  renderer.autoClear = false;
  fans.forEach((person, i) => {
    person.face((i % 3 - 1) * 0.22, true);
    scene.add(person.root);
    for (const row of [0, 1]) {
      person.pose = row ? "cheer" : "idle";
      // A moment, so that their arms are where they go.
      for (let k = 0; k < 24; k += 1) person.update(0.05, i * 0.4 + k * 0.05, 0);
      if (row) { person.body.position.y = 0; }
      target.viewport.set(i * CELL[0], row * CELL[1], CELL[0], CELL[1]);
      target.scissor.set(i * CELL[0], row * CELL[1], CELL[0], CELL[1]);
      target.scissorTest = true;
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
    }
    person.root.removeFromParent();
  });
  target.viewport.set(0, 0, target.width, target.height);
  target.scissorTest = false;
  renderer.setRenderTarget(before.target);
  renderer.setClearColor(before.color, before.alpha);
  renderer.autoClear = before.auto;
  renderer.shadowMap.enabled = shadows; ROOM.uTraced.value = traced;
}

/**
 * Seats full of people.
 * @param {import("../../vendor/three.bundle.js").WebGLRenderer} renderer
 * @param {{ x: number, y: number, z: number, light: number, side: number, u: number }[]} seats `side` is whose fan sits there (0, 1, or -1 for nobody's); `u` runs 0 to 1 around the bowl
 * @param {{ size: number, colors: string[][], seed?: number }} options
 */
export class Crowd {
  constructor(renderer, seats, { size, colors, seed = 5 }) {
    this.sheet = photograph(renderer);
    const rng = seeded(seed);
    const n = seats.length;
    const at = new Float32Array(n * 3);
    const tint = new Float32Array(n * 3);
    const who = new Float32Array(n * 4);
    const more = new Float32Array(n * 2);
    const color = new Color();
    const plain = ["#5a4570", "#7c4358", "#38597a", "#8a6a44", "#4a4560", "#d8cbb4", "#2f6a66", "#8c8794"];
    seats.forEach((seat, i) => {
      at.set([seat.x + (rng() - 0.5) * size * 0.16, seat.y, seat.z + (rng() - 0.5) * size * 0.12], i * 3);
      const own = seat.side >= 0 && rng() < 0.74;
      color.set(own ? colors[seat.side][rng() < 0.72 ? 0 : 1] : plain[Math.floor(rng() * plain.length)]);
      color.multiplyScalar(0.86 + rng() * 0.3).toArray(tint, i * 3);
      who.set([Math.floor(rng() * FANS.length), rng(), seat.light, size * (0.92 + rng() * 0.16)], i * 4);
      more.set([seat.side, seat.u], i * 2);
    });
    const geometry = new InstancedBufferGeometry();
    const card = new PlaneGeometry(1, 1);
    geometry.setIndex(card.index);
    geometry.setAttribute("position", card.attributes.position);
    geometry.setAttribute("uv", card.attributes.uv);
    geometry.setAttribute("at", new InstancedBufferAttribute(at, 3));
    geometry.setAttribute("tint", new InstancedBufferAttribute(tint, 3));
    geometry.setAttribute("who", new InstancedBufferAttribute(who, 4));
    geometry.setAttribute("more", new InstancedBufferAttribute(more, 2));
    geometry.instanceCount = n;
    this.uniforms = {
      uTime: SHARED.uTime, uSheet: { value: this.sheet.texture }, uCheer: { value: new Vector3() }, uWave: { value: -1 }, uFlash: { value: 0 }, uLight: { value: new Color(1, 1, 1) },
      uShape: { value: new Vector3((FRAME.right - FRAME.left) / TALL, (FRAME.top - FRAME.bottom) / TALL, 1 / FANS.length) },
    };
    this.mesh = new Mesh(geometry, new ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: `attribute vec3 at; attribute vec3 tint; attribute vec4 who; attribute vec2 more;
        uniform float uTime, uWave, uFlash; uniform vec3 uCheer, uShape; varying vec2 vUv; varying vec3 vTint; varying float vLight, vPop;
        void main() {
          float mine = more.x < -0.5 ? uCheer.z : more.x < 0.5 ? uCheer.x : uCheer.y;
          float wave = uWave < 0.0 ? 0.0 : smoothstep(0.05, 0.0, abs(more.y - uWave));
          float up = max(step(0.25 + who.y * 0.7, mine), step(0.4, wave));
          float hop = up * (0.1 + 0.12 * abs(sin(uTime * (6.0 + who.y * 3.0) + who.y * 40.0))) + wave * 0.16;
          vec3 away = normalize(vec3(cameraPosition.x - at.x, 0.0, cameraPosition.z - at.z));
          vec3 side = vec3(away.z, 0.0, -away.x);
          float sway = sin(uTime * (0.7 + who.y) + who.y * 30.0) * 0.025;
          vec3 p = at + side * (position.x * uShape.x + (position.y + 0.5) * sway) * who.w + vec3(0.0, (position.y + 0.5) * uShape.y * who.w + hop * who.w, 0.0);
          vUv = vec2((who.x + uv.x) * uShape.z, (uv.y + up) * 0.5);
          vTint = tint; vLight = who.z; vPop = step(0.996, fract(sin(floor(uTime * 11.0) + who.y * 913.0) * 43758.5)) * uFlash;
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `uniform sampler2D uSheet; uniform vec3 uLight; varying vec2 vUv; varying vec3 vTint; varying float vLight, vPop;
        void main() {
          vec4 c = texture2D(uSheet, vUv);
          if (c.a < 0.5) discard;
          c.rgb /= c.a;
          float dyed = smoothstep(0.02, 0.12, c.g - max(c.r, c.b) * 1.35);
          c.rgb = mix(c.rgb, vTint * (c.g * 1.15 + 0.03), dyed);
          // What the green cloth throws on its neighbours goes with it.
          c.g = mix(min(c.g, max(c.r, c.b) * 1.08), c.g, dyed);
          c.rgb *= vLight * uLight;
          float high = fract(vUv.y * 2.0);
          c.rgb += vec3(2.6, 2.8, 3.2) * step(0.5, vPop) * step(high, 0.62) * step(0.42, high);
          gl_FragColor = vec4(c.rgb, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    this.mesh.frustumCulled = false;
    this.wave = -1;
  }

  /** @param {number} dt @param {number} level 0 to 1 @param {number | null} side whose people are up */
  update(dt, level, side) {
    const { uCheer, uWave, uFlash } = this.uniforms;
    const k = Math.min(1, dt * 7);
    const goals = [side === 1 ? 0 : level, side === 0 ? 0 : level, level * 0.55];
    uCheer.value.x += (goals[0] - uCheer.value.x) * k;
    uCheer.value.y += (goals[1] - uCheer.value.y) * k;
    uCheer.value.z += (goals[2] - uCheer.value.z) * k;
    uFlash.value = level > 0.15 ? 1 : 0;
    if (this.wave >= 0) this.wave = this.wave > 1.1 ? -1 : this.wave + dt * 0.16;
    uWave.value = this.wave;
  }

  /** Send a wave around the ground. */
  startWave() { if (this.wave < 0) this.wave = 0; }

  dispose() { this.sheet.gone = true; this.sheet.dispose(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

/* ── The bowl ───────────────────────────────────────────────────────────── */

/**
 * A point on the line around the ground, `out` from its edge.
 * The line is a rectangle `hx` by `hz` with rounded corners, starting at the
 * middle of the near side and going round by the left.
 */
export function around({ hx, hz, corner }, u, out) {
  const [sx, sz] = [hx - corner, hz - corner];
  const r = corner + out;
  const arc = (Math.PI / 2) * corner;
  const legs = [sx, arc, 2 * sz, arc, 2 * sx, arc, 2 * sz, arc, sx];
  let s = (u - Math.floor(u)) * legs.reduce((a, b) => a + b, 0);
  let leg = 0;
  while (leg < 8 && s > legs[leg]) { s -= legs[leg]; leg += 1; }
  const turn = (cx, cz, from) => {
    const a = from + (s / arc) * (Math.PI / 2);
    return { x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, nx: Math.cos(a), nz: Math.sin(a) };
  };
  const Q = Math.PI / 2;
  switch (leg) {
    case 0: return { x: -s, z: sz + r, nx: 0, nz: 1 };
    case 1: return turn(-sx, sz, Q);
    case 2: return { x: -sx - r, z: sz - s, nx: -1, nz: 0 };
    case 3: return turn(-sx, -sz, Q * 2);
    case 4: return { x: -sx + s, z: -sz - r, nx: 0, nz: -1 };
    case 5: return turn(sx, -sz, Q * 3);
    case 6: return { x: sx + r, z: -sz + s, nx: 1, nz: 0 };
    case 7: return turn(sx, sz, 0);
    default: return { x: sx - s, z: sz + r, nx: 0, nz: 1 };
  }
}

export const lengthAround = ({ hx, hz, corner }) => 4 * (hx - corner + hz - corner) + 2 * Math.PI * corner;

/**
 * Tiers of steps and the seats on them.
 * @param {object} plan
 * @param {{ hx: number, hz: number, corner: number }} plan.edge the line of the front wall
 * @param {{ out: number, y: number, rows: number, deep: number, rise: number, wall?: number }[]} plan.tiers
 * @param {[number, number]} plan.span the part of the way round that is built
 * @param {number} plan.seat how far apart people sit
 * @param {number} plan.full share of the seats taken
 * @param {(x: number, z: number) => number} plan.sideAt whose fans sit there
 * @param {number} [plan.tone] colour of the seats
 */
export function buildBowl({ edge, tiers, span, seat, full, sideAt, tone = 0x3a2c52, rail = 0xe2ac4a, seed = 11, lit = 1 }) {
  const rng = seeded(seed);
  const pos = []; const col = []; const nor = []; const seats = [];
  const length = lengthAround(edge);
  const steps = Math.max(24, Math.round((length * (span[1] - span[0])) / 5));
  const paint = new Color();
  const quad = (a, b, c, d, n, color) => {
    for (const q of [a, b, c, b, d, c]) { pos.push(q[0], q[1], q[2]); nor.push(n[0], n[1], n[2]); col.push(color.r, color.g, color.b); }
  };
  /** A band between two lines round the ground. */
  const band = (outA, yA, outB, yB, color, k, up) => {
    paint.set(color).multiplyScalar(k);
    for (let i = 0; i < steps; i += 1) {
      const [u0, u1] = [i, i + 1].map((s) => span[0] + ((span[1] - span[0]) * s) / steps);
      const p = [[u0, outA, yA], [u1, outA, yA], [u0, outB, yB], [u1, outB, yB]].map(([u, o, y]) => { const q = around(edge, u, o); return [q.x, y, q.z]; });
      const mid = around(edge, (u0 + u1) / 2, 0);
      quad(p[0], p[1], p[2], p[3], up ? [0, 1, 0] : [-mid.nx, 0.15, -mid.nz], paint);
    }
  };
  for (const tier of tiers) {
    const { out, y, rows, deep, rise, wall = y } = tier;
    band(out, y - wall, out, y + rise * 0.35, 0x241a34, 1, false);
    band(out - deep * 0.06, y + rise * 0.35, out + deep * 0.1, y + rise * 0.35, rail, 0.9, true);
    const count = rows + 1;
    for (let r = 0; r < count; r += 1) {
      const k = lit * (1 - (r / count) * 0.45);
      const [o, h] = [out + r * deep, y + r * rise];
      band(o, h, o + deep, h, tone, k, true);
      if (r < rows) band(o + deep, h, o + deep, h + rise, tone, k * 0.62, false);
      if (r === rows) continue;
      const here = length + Math.PI * 2 * o;
      const places = Math.floor(((span[1] - span[0]) * here) / seat);
      const aisle = Math.max(9, Math.round(17 * (seat < 2.4 ? 1.2 : 0.8)));
      for (let i = 0; i < places; i += 1) {
        const u = span[0] + ((i + 0.5) / places) * (span[1] - span[0]);
        const block = Math.floor(u * (length / seat / aisle)) !== Math.floor((u + 1.15 / (length / seat)) * (length / seat / aisle));
        if (block || rng() > full) continue;
        const q = around(edge, u, o + deep * 0.62);
        seats.push({ x: q.x, y: h - 0.02, z: q.z, light: k * (0.82 + rng() * 0.3), side: sideAt(q.x, q.z), u: (u - span[0]) / (span[1] - span[0]) });
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  geometry.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
  const mesh = new Mesh(geometry, new MeshStandardMaterial({ vertexColors: true, roughness: 0.92, envMapIntensity: 0.5, side: DoubleSide }));
  return { mesh, seats };
}

/** A picture stretched along the line round the ground, facing in: boards, ribbons, banners. */
export function ribbon({ edge, out, y, height, span, material, repeat, lean = 0 }) {
  const steps = Math.max(24, Math.round((lengthAround(edge) * (span[1] - span[0])) / 4));
  const pos = []; const uv = []; const nor = []; const index = [];
  for (let i = 0; i <= steps; i += 1) {
    const u = span[0] + ((span[1] - span[0]) * i) / steps;
    const [low, high] = [around(edge, u, out), around(edge, u, out + lean)];
    pos.push(low.x, y, low.z, high.x, y + height, high.z);
    nor.push(-low.nx, 0, -low.nz, -low.nx, 0, -low.nz);
    uv.push((i / steps) * repeat, 0, (i / steps) * repeat, 1);
    if (i < steps) { const k = i * 2; index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  geometry.setIndex(index);
  return new Mesh(geometry, material);
}
