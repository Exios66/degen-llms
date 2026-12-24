/**
 * The wave pool in WebGL: living water, a breaking swell, the guest in the ring and
 * the spray, drawn on a clear canvas over the still so the beach behind stays the
 * beach. The motion itself is in wave-motion.js; `CHOP` and `hump` are repeated here
 * in GLSL and have to be changed there and here together.
 */
import {
  ACESFilmicToneMapping, BufferAttribute, BufferGeometry, Color, DataTexture, DirectionalLight, DoubleSide, DynamicDrawUsage, Group, HemisphereLight,
  InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, Mesh, PerspectiveCamera, PlaneGeometry, RepeatWrapping,
  SRGBColorSpace, Scene, ShaderMaterial, Texture, Vector2, Vector3, Vector4, WebGLRenderer,
} from "../../vendor/three.bundle.js";
import { SHARED, getProp, instanceProp } from "../gfx/kit.js";
import { Person } from "../gfx/people.js";
import { randomGuest } from "../gfx/looks.js";
import "../gfx/props/pool.js";
import { TILE, waterTile } from "./water-tile.js";
import { CAMERA, CHOP, DROPS, HOURS, breeze, lerp } from "./wave-motion.js";

/** Pixels per point, water mesh fineness and share of the spray. */
const TIERS = {
  low: { ratio: 0.75, across: 80, deep: 110, drops: 0.5 },
  medium: { ratio: 1, across: 110, deep: 170, drops: 0.8 },
  high: { ratio: 1.5, across: 150, deep: 240, drops: 1 },
  ultra: { ratio: 2, across: 190, deep: 320, drops: 1 },
};

/** The flat-coloured hue as the page shows it; the water is mixed in screen colours to match the still. */
const plain = (hex) => new Color().setHex(hex, "srgb-linear");

let tile = null;
function tileTexture() {
  if (tile) return tile;
  tile = new DataTexture(new Uint8Array(waterTile()), TILE, TILE);
  tile.wrapS = tile.wrapT = RepeatWrapping;
  tile.magFilter = LinearFilter;
  tile.minFilter = LinearMipmapLinearFilter;
  tile.generateMipmaps = true;
  tile.anisotropy = 4;
  tile.needsUpdate = true;
  return tile;
}

const f = (n) => n.toFixed(4);
const WATER_GLSL = `
  uniform float uChop, uTime; uniform vec4 uA[2], uB[2]; uniform vec2 uSide[2]; // way it breaks, metres past the ring
  uniform vec4 uRing[6]; uniform sampler2D tTile;
  float shoreAt(float x) { return 6.05 - 0.9 * smoothstep(2.0, 2.45, x); }
  // up, throw, crown, place on the hump (in half widths, + is ahead of the crest)
  vec4 hump(int i, vec2 p) {
    vec4 a = uA[i], b = uB[i]; float side = uSide[i].x;
    float crest = a.x - 0.022 * p.x * p.x + 0.16 * (1.0 - cos(p.x * 0.85)) * side - 0.05 * sin(p.x * 2.3) * sin(p.x * 0.7);
    float q = (p.y - crest) / a.z;
    float tall = 1.0 - 0.15 * (1.0 - cos(p.x * 0.72 + 0.35 * side * abs(p.x) * 0.5)) - 0.05 * pow(sin(p.x * 1.9), 2.0);
    float c = 2.0 / (exp(q > 0.0 ? q * 1.45 : q * 0.8) + exp(q > 0.0 ? -q * 1.45 : -q * 0.8)); float s = c * c;
    float back = q < 0.0 ? b.w * sin(-q * 2.35) * exp(q * 0.42) * (1.0 - s) : 0.0;
    float h = a.y * tall * smoothstep(0.0, 0.9, p.y - shoreAt(p.x));
    return vec4(h * (s - b.z * exp(-(q - 2.0) * (q - 2.0) * 1.1) + back), a.w * tall * s * s, s, q);
  }`;

const waterMaterial = (uniforms) => new ShaderMaterial({
  uniforms, transparent: true, depthWrite: true,
  vertexShader: `${WATER_GLSL}
    varying vec2 vRest; varying vec3 vAt, vN; varying vec4 vScreen;
    vec3 place(vec2 p) {
      vec3 at = vec3(p.x, 0.0, p.y);
      ${CHOP.map(([a, b, s, h]) => `at.y += uChop * ${f(h)} * sin(${f(a)} * p.x + ${f(b)} * p.y - ${f(s)} * uTime);`).join("\n      ")}
      for (int i = 0; i < 2; i++) if (uA[i].y > 0.001) {
        vec4 w = hump(i, p); at.y += w.x; at.z += w.y;
        // White water is lumpy: it stands off the wave in rolls that tumble down the front.
        float froth = uB[i].x * smoothstep(0.25, 0.9, w.z) * smoothstep(-1.1, -0.2, w.w);
        float lump = texture2D(tTile, vec2(p.x * 0.21, w.w * 0.16 - uTime * 0.13)).a - 0.45;
        at.y += froth * lump * 0.42 * min(uA[i].y, 0.8); at.z += froth * lump * 0.3 * min(uA[i].y, 0.8);
      }
      for (int i = 0; i < 6; i++) if (uRing[i].w > 0.002) {
        float r = distance(p, uRing[i].xy), age = uRing[i].z, front = age * 1.35, band = (r - front) / (0.22 + age * 0.12);
        at.y += uRing[i].w * 0.075 * exp(-age * 1.05) * cos((r - front) * 8.0) * exp(-band * band);
      }
      at.y *= smoothstep(0.0, 0.35, p.y - shoreAt(p.x));
      return at;
    }
    void main() {
      vRest = position.xz; vec3 at = place(vRest);
      vec3 e = place(vRest + vec2(0.05, 0.0)) - at, n = place(vRest + vec2(0.0, 0.05)) - at;
      vN = cross(n, e); vAt = at; vScreen = projectionMatrix * viewMatrix * vec4(at, 1.0); gl_Position = vScreen;
    }`,
  fragmentShader: `${WATER_GLSL}
    uniform sampler2D tStill; uniform vec3 uDeep, uShallow, uNet, uSun, uFoam, uShade, uSunDir; uniform vec4 uGuest;
    varying vec2 vRest; varying vec3 vAt, vN; varying vec4 vScreen;
    vec2 h2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
    float cell(vec2 p) {
      vec2 i = floor(p), f = fract(p); float a = 1.0, b = 1.0;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec2 g = vec2(float(x), float(y)); vec2 o = 0.5 + 0.42 * sin(uTime * (0.55 + 0.4 * h2(i + g + 3.0)) + 6.283 * h2(i + g));
        float d = length(g + o - f); if (d < a) { b = a; a = d; } else if (d < b) b = d;
      }
      return b - a;
    }
    void main() {
      vec2 p = vRest, uv = vScreen.xy / vScreen.w * 0.5 + 0.5;
      float edge = p.y - shoreAt(p.x);
      float calm = min(uChop, 1.0);
      vec4 a = texture2D(tTile, p * 0.27 + uTime * vec2(0.021, 0.013)), b = texture2D(tTile, p * 0.71 + uTime * vec2(-0.027, 0.019) + 0.4);
      vec2 fine = (a.rg + b.rg - 1.0);
      vec3 swell = normalize(vN), n = normalize(swell + vec3(fine.x, 0.0, fine.y) * (0.07 + 0.09 * calm));
      vec3 v = normalize(cameraPosition - vAt);
      float facing = max(dot(n, v), 0.0), fres = 0.03 + 0.97 * pow(1.0 - facing, 4.0);

      // The net of light on the floor, bent by the slope of the water above it.
      vec2 q = p + n.xz * 0.75;
      vec2 warp = vec2(sin(q.y * 1.1 + uTime * 0.41), cos(q.x * 1.2 + uTime * 0.37)) * 0.18;
      float c1 = 1.0 - smoothstep(0.0, 0.15, cell(q * 0.95 + warp)), c2 = 1.0 - smoothstep(0.0, 0.2, cell(q * 1.9 - warp + 7.0));
      vec3 col = mix(uDeep, uShallow, clamp(0.16 + 0.75 * exp(-edge * 1.5) + (a.a - 0.5) * 0.24, 0.0, 1.0));
      float lit = c1 * 0.62 + c2 * 0.2;

      float froth = 0.0, wash = 0.0, thick = 0.0, crest = 0.0, face = 0.0;
      for (int i = 0; i < 2; i++) if (uA[i].y > 0.001) {
        vec4 w = hump(i, p); float tall = uA[i].y;
        float up = clamp(w.z, 0.0, 1.0) * smoothstep(-0.8, 0.1, w.w);
        // Sun comes through where the wave is thin, and the hollow under it is dark.
        crest = max(crest, up * smoothstep(0.12, 0.95, tall)); face = max(face, smoothstep(0.1, 0.8, tall) * w.z * smoothstep(-0.3, 0.7, w.w));
        thick = max(thick, smoothstep(0.2, 1.0, tall) * (1.0 - smoothstep(1.0, 1.9, w.w)) * smoothstep(0.25, 0.9, w.w));
        // The break starts at one shoulder and runs along.
        float run = smoothstep(-1.4, 1.2, uB[i].x * 3.0 - abs(p.x + uSide[i].x * 1.6) * 0.42);
        float fall = 0.12 + uB[i].x * run * (0.5 + 1.3 * smoothstep(-0.3, 1.2, uSide[i].y));
        froth = max(froth, uB[i].x * run * smoothstep(-1.1, -0.2, w.w) * (1.0 - smoothstep(fall * 0.3, fall * 1.15, w.w)) * smoothstep(0.0, 0.25, tall));
        float trail = -w.w * uA[i].z;
        wash = max(wash, uB[i].y * run * step(0.0, trail) * exp(-trail * 0.24) + uB[i].x * run * (1.0 - smoothstep(0.6, 1.9, w.w)) * step(0.0, w.w) * 0.4);
      }
      col = mix(col, uDeep * vec3(0.55, 0.78, 0.86), thick * 0.6);
      col = mix(col, mix(uShallow, uNet, 0.6), crest * 0.8);
      // Water is drawn up the face, and the bubbles in it with it.
      float drawn = texture2D(tTile, vec2(p.x * 0.55, face * 0.22 + uTime * 0.05)).b * texture2D(tTile, vec2(p.x * 1.3 + 0.3, face * 0.31 + uTime * 0.08)).a;
      col += uFoam * smoothstep(0.3, 0.75, drawn) * face * 0.5;
      col += uNet * lit * 0.46 * (1.0 - 0.7 * thick) * (1.0 - 0.5 * face);
      // The beach upside down, broken by the chop: nearly all of it far off, little underfoot.
      float line = 1.0 - (0.672 - 0.036 * smoothstep(1.9, 2.5, p.x));
      vec2 mirror = vec2(uv.x + n.x * 0.1, line + (line - uv.y) * 1.05 + 0.02 + n.z * 0.42 + fine.y * 0.03);
      vec3 beach = texture2D(tStill, clamp(mirror, vec2(0.01, line + 0.02), vec2(0.99)), 2.5).rgb;
      col = mix(col, beach * vec3(0.92, 1.0, 1.02), fres * 0.7);
      float glint = pow(max(dot(reflect(-uSunDir, n), v), 0.0), 60.0) * smoothstep(0.45, 0.75, b.a);
      col += uSun * glint * 0.9;

      // Foam: lace that tears open as it ages, thick curds where the lip comes down.
      vec2 drift = p + fine * 0.12 + vec2(0.0, uTime * 0.03);
      vec4 lace = texture2D(tTile, drift * 0.23), curd = texture2D(tTile, drift * 0.62 + 0.3);
      float web = lace.b * 0.62 + curd.b * 0.3 + (curd.a - 0.5) * 0.5;
      float lap = (1.0 - smoothstep(0.05, 0.42 + 0.16 * sin(p.x * 1.7 + uTime * 0.83) + 0.1 * sin(p.x * 3.9 - uTime * 0.57), edge)) * 0.62;
      float around = distance(vec2(p.x, p.y), uGuest.xy);
      float collar = (1.0 - uGuest.w) * (1.0 - smoothstep(0.0, 0.2, abs(around - 0.7 - 0.03 * sin(uTime * 2.1 + p.x * 9.0)))) * 0.55;
      // Where something went in, the water stays white for a second or two.
      for (int i = 0; i < 6; i++) if (uRing[i].w > 0.1) { float age = uRing[i].z, r = distance(p, uRing[i].xy); wash = max(wash, min(1.0, uRing[i].w * 1.5) * exp(-age * 1.1) * (1.0 - smoothstep(0.3 + age * 0.5, 0.75 + age * 0.9, r))); }
      float cover = clamp(max(max(wash, lap), collar), 0.0, 1.0);
      float white = smoothstep(1.02 - cover * 0.86, 1.22 - cover * 0.86, web + 0.12);
      float rolls = texture2D(tTile, vec2(p.x * 0.21, p.y * 0.3 - uTime * 0.13)).a * 0.6 + curd.a * 0.55;
      float solid = smoothstep(0.62 - froth * 0.62, 0.8 - froth * 0.5, rolls * smoothstep(0.0, 0.3, froth));
      white = max(white, solid);
      // Curds are round: lit on the sun's side, blue in the folds.
      vec4 bubble = texture2D(tTile, vec2(p.x * 0.45, p.y * 0.62 - uTime * 0.19));
      float light = clamp(0.34 + 0.55 * max(dot(normalize(swell + vec3(bubble.r - 0.5, 0.0, bubble.g - 0.5) * 3.4), uSunDir), 0.0) + (bubble.a - 0.45) * 0.9, 0.0, 1.0);
      col = mix(col, mix(uShade, uFoam, light), white * mix(0.82, 0.97, solid));

      // The ring's own shade on the water, and smaller and softer the higher it is.
      float shade = (1.0 - smoothstep(0.25, 0.75 + uGuest.z * 0.35, distance(p, uGuest.xy + vec2(0.06, 0.12)))) * 0.42 / (1.0 + uGuest.z * 1.6);
      col *= mix(vec3(1.0), vec3(0.4, 0.72, 0.84), shade * 1.6 * (1.0 - uGuest.w));
      vec2 mid = uv - 0.5; col *= 1.0 - 0.2 * smoothstep(0.18, 0.72, dot(mid, mid) * 1.9);
      gl_FragColor = vec4(col, smoothstep(0.02, 0.26 + 0.05 * sin(p.x * 5.0 + uTime), edge));
    }`,
});

/** Falling water and mist over the falls in the still, wherever the still itself is that colour. */
const fallsMaterial = (uniforms) => new ShaderMaterial({
  uniforms, transparent: true, depthTest: false, depthWrite: false,
  vertexShader: "varying vec2 vUv; void main() { vUv = vec2(position.x, 1.0 - position.y); gl_Position = vec4(position.xy * 2.0 - 1.0, 0.0, 1.0); }",
  fragmentShader: `uniform sampler2D tStill, tTile; uniform float uTime; uniform vec3 uFoam; varying vec2 vUv;
    float fall(vec2 p, vec4 box, float seed) {
      vec2 k = (p - box.xy) / box.zw; if (k.x < 0.0 || k.x > 1.0 || k.y < 0.0 || k.y > 1.0) return 0.0;
      // Water speeds up as it drops, so the streaks stretch.
      float down = sqrt(k.y + 0.04) * 1.6 - uTime * 0.62;
      float s = texture2D(tTile, vec2(k.x * 1.15 + seed, down * 0.42)).a + texture2D(tTile, vec2(k.x * 2.7 - seed, down * 0.71)).a;
      return (s - 1.0) * 1.5 * smoothstep(0.0, 0.04, k.x) * (1.0 - smoothstep(0.96, 1.0, k.x));
    }
    void main() {
      vec2 p = vUv * vec2(1200.0, 800.0); vec3 still = texture2D(tStill, vec2(vUv.x, 1.0 - vUv.y)).rgb;
      float wet = smoothstep(0.02, 0.1, still.b - still.r) * smoothstep(0.3, 0.5, still.g);
      float s = (fall(p, vec4(896.0, 300.0, 78.0, 140.0), 0.2) + fall(p, vec4(1071.0, 232.0, 118.0, 170.0), 0.7)) * wet;
      vec2 m = vec2(p.x / 240.0, p.y / 200.0); float puff = texture2D(tTile, m * 0.5 + vec2(uTime * 0.006, uTime * 0.021)).a * texture2D(tTile, m * 0.9 + vec2(-uTime * 0.009, uTime * 0.032)).a;
      float mist = puff * (exp(-pow(distance(p * vec2(1.0, 1.5), vec2(935.0, 650.0)) / 80.0, 2.0)) + exp(-pow(distance(p * vec2(1.0, 1.4), vec2(1130.0, 590.0)) / 110.0, 2.0)));
      gl_FragColor = vec4(mix(uFoam * 0.62, uFoam, step(0.0, s)), clamp(abs(s) * 0.4 + mist * 1.1, 0.0, 0.7));
    }`,
});

const dropMaterial = (uniforms) => new ShaderMaterial({
  uniforms, transparent: true, depthWrite: false, side: DoubleSide,
  vertexShader: `attribute vec3 iAt; attribute vec3 iGo; attribute vec2 iSize; varying vec2 vP, vWhere; varying float vA, vMist;
    void main() {
      vec4 mid = viewMatrix * vec4(iAt, 1.0); vec3 go = mat3(viewMatrix) * iGo; float pace = length(go.xy);
      vec2 along = pace > 0.05 ? go.xy / pace : vec2(0.0, 1.0);
      // Fast drops draw out into streaks.
      mid.xy += (along * position.y * (1.0 + (iSize.x > 0.1 ? 0.0 : min(pace * 0.3, 1.9))) + vec2(-along.y, along.x) * position.x * (1.0 - min(pace * 0.04, 0.3))) * iSize.x * (iSize.x > 0.1 ? 1.9 - iSize.y : 1.0);
      vP = position.xy; vA = iSize.y; vMist = step(0.1, iSize.x); vWhere = iAt.xy * 1.7; gl_Position = projectionMatrix * mid;
    }`,
  fragmentShader: `uniform vec3 uFoam, uNet, uShallow; uniform sampler2D tTile; varying vec2 vP, vWhere; varying float vA, vMist;
    void main() { float r = length(vP); if (r > 1.0) discard; if (vMist > 0.5) { float torn = texture2D(tTile, vP * 0.13 + vWhere).a; gl_FragColor = vec4(uFoam, vA * 0.26 * (1.0 - smoothstep(0.0, 1.0, r)) * smoothstep(0.15, 0.75, torn)); return; }
      float hi = (1.0 - smoothstep(0.0, 0.7, distance(vP, vec2(-0.25, 0.35))));
      gl_FragColor = vec4(mix(mix(uShallow, uNet, 0.6), uFoam, clamp(hi + 0.62, 0.0, 1.0)), (1.0 - smoothstep(0.6, 1.0, r)) * vA * 0.92); }`,
});

const LOOK = { ...randomGuest("rider7", "pool"), outfit: "swim", color: 0xff6f5a, skin: 0xe0ac84, hair: 0x4a2a1a, hairstyle: "curly", beard: null, hat: null, glasses: "shades" };
/** The same guest after going in: curls flat, two shades darker. */
const SOAKED = { ...LOOK, hair: 0x2e1a10, hairstyle: "wavy" };

/**
 * Joint angles for each thing the guest does, as [x, y, z] turns: x negative lifts a
 * limb forward, z positive swings the left arm out. The right side mirrors the left.
 */
const POSES = {
  rest: { arm: [0.12, 0.2, 0.92], fore: [-0.5, 0, 0], leg: [-0.5, 0, 0.16], shin: [0.75, 0, 0], torso: [0.02, 0, 0], head: [0.02, 0, 0] },
  coil: { arm: [0.3, 0.1, 0.72], fore: [-0.95, 0, 0], leg: [-1.25, 0, 0.22], shin: [1.6, 0, 0], torso: [0.3, 0, 0], head: [-0.26, 0, 0] },
  reach: { arm: [-2.75, 0, 0.28], fore: [-0.12, 0, 0], leg: [0.12, 0, 0.06], shin: [0.1, 0, 0], torso: [-0.12, 0, 0], head: [-0.2, 0, 0] },
  tuck: { arm: [-0.95, 0.5, 0.3], fore: [-1.25, 0, 0], leg: [-1.95, 0, 0.16], shin: [2.1, 0, 0], torso: [0.4, 0, 0], head: [0.4, 0, 0] },
  star: { arm: [-0.3, 0, 2.35], fore: [-0.1, 0, 0], leg: [-0.15, 0, 0.75], shin: [0.08, 0, 0], torso: [-0.14, 0, 0], head: [-0.16, 0, 0] },
  wipe: { arm: [-1.55, 0.9, 0.25], fore: [-2.15, 0, 0], leg: [-0.5, 0, 0.16], shin: [0.7, 0, 0], torso: [0.24, 0, 0], head: [0.3, 0, 0] },
  cheer: { arm: [-0.5, 0, 2.55], fore: [-0.55, 0, 0], leg: [-0.5, 0, 0.16], shin: [0.7, 0, 0], torso: [-0.1, 0, 0], head: [-0.14, 0, 0] },
};
const SIDED = [["arm", "armL", "armR"], ["fore", "foreL", "foreR"], ["leg", "legL", "legR"], ["shin", "shinL", "shinR"]];

function bendGuest(person, act, t, calm) {
  const { sin } = Math;
  const flail = act.flail;
  const pull = calm ? 0.4 : 1;
  const mix = (part, axis) => {
    let v = POSES.rest[part][axis];
    for (const name of ["coil", "reach", "tuck", "star", "wipe", "cheer"]) v = lerp(v, POSES[name][part][axis], act[name]);
    return v;
  };
  for (const [part, l, r] of SIDED) {
    const x = mix(part, 0); const y = mix(part, 1); const z = mix(part, 2);
    person[l].rotation.set(x, y, z); person[r].rotation.set(x, -y, -z);
  }
  // Nobody keeps still in a ring: hands trail, feet paddle, each at its own pace.
  const ease = (1 - flail) * pull;
  person.armL.rotation.x += 0.09 * sin(t * 0.83) * ease; person.armR.rotation.x += 0.09 * sin(t * 0.67 + 2) * ease;
  person.armL.rotation.z += 0.07 * sin(t * 0.59 + 1) * ease; person.armR.rotation.z -= 0.07 * sin(t * 0.71) * ease;
  person.legL.rotation.x += 0.3 * sin(t * 1.9) * ease; person.legR.rotation.x += 0.3 * sin(t * 2.13 + 2) * ease;
  if (flail > 0.01) {
    person.armL.rotation.x += flail * (-1.3 + 0.9 * sin(t * 13.1)); person.armR.rotation.x += flail * (-1.1 + 0.9 * sin(t * 11.7 + 2.2));
    person.armL.rotation.z += flail * (0.5 + 0.5 * sin(t * 9.7)); person.armR.rotation.z -= flail * (0.5 + 0.5 * sin(t * 10.9 + 1));
    person.legL.rotation.x += flail * 0.9 * sin(t * 12.3); person.legR.rotation.x += flail * 0.9 * sin(t * 10.7 + 2);
  }
  const shake = act.wipe * sin(t * 21) * 0.16;
  const look = act.look;
  person.torso.rotation.set(mix("torso", 0), look * -0.55 + 0.05 * sin(t * 0.43) * pull, 0.03 * sin(t * 0.51 + 1) * pull);
  person.head.rotation.set(mix("head", 0) - look * 0.1, look * -1.02 + 0.13 * sin(t * 0.37) * (1 - look) * pull + shake, look * 0.1 + 0.04 * sin(t * 0.61) * pull);
  if (act.cheer > 0.05) { const pump = sin(t * 9.3) * 0.16 * act.cheer * pull; person.armL.rotation.z += pump; person.armR.rotation.z -= pump; }
  const open = Math.min(1, act.cheer + act.star + act.reach * 0.7 + flail * 0.9);
  person.mouth.position.y += -0.03 * open;
}

export function floatRing(variant, scale) {
  const node = new Group();
  const { group } = instanceProp(getProp("poolFloat", variant), [{ x: 0, z: 0, scale }]);
  node.add(group);
  return node;
}

/** The guest in the ring, dry and wet. Turned and squashed about the middle of the ring. */
export function createFigure() {
  const group = new Group();
  const tub = floatRing({ kind: "ring", c: 0xffb02e }, 1.24);
  tub.position.y = -0.2;
  const people = [LOOK, SOAKED].map((look) => { const who = new Person(look); who.pose = "sit"; who.face(-0.12, true); who.root.position.y = -0.64; group.add(who.root); return who; });
  group.add(tub);
  return {
    group,
    pose(g, dt, t, calm) {
      group.rotation.set(g.pitch[0] + g.turned.pitch, g.yaw[0] + g.turned.yaw, g.roll[0] + g.turned.roll);
      const s = g.squash[0];
      group.scale.set(1 - s * 0.45, 1 + s, 1 - s * 0.45);
      people.forEach((who, i) => {
        who.root.visible = Boolean(g.soaked) === Boolean(i);
        if (!who.root.visible) return;
        who.update(Math.min(dt, 0.1), t, 0);
        bendGuest(who, g.act, t, calm);
      });
    },
    dispose() { people.forEach((who) => who.dispose()); },
  };
}

/** @param {HTMLElement} host @param {{ still: string, hour: number, tier?: string | null }} look */
export function createSolidPool(host, { still, hour, tier: asked = null }) {
  let name = asked ?? (window.matchMedia?.("(pointer: coarse)").matches ? "medium" : "high");
  let tier = TIERS[name];
  const renderer = new WebGLRenderer({ alpha: true, antialias: name !== "low", powerPreference: "high-performance" });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.className = "wave-canvas";
  host.append(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(CAMERA.fov, 1.5, 0.5, 40);
  camera.position.set(...CAMERA.eye);
  camera.lookAt(...CAMERA.at);
  const key = new DirectionalLight(0xffffff, 1);
  const rim = new DirectionalLight(0x9ae8ff, 1.3);
  rim.position.set(2.5, 1.2, -3);
  const sky = new HemisphereLight(0xffffff, 0x4a9aa4, 1);
  scene.add(key, rim, sky);

  const picture = new Texture();
  picture.minFilter = LinearMipmapLinearFilter;
  const vectors = (n) => Array.from({ length: n }, () => new Vector4());
  /** The water's colours, by the hour's names for them. */
  const WATERS = { uDeep: "deep", uShallow: "shallow", uNet: "net", uSun: "sun", uFoam: "foam", uShade: "shade" };
  const uniforms = {
    uTime: { value: 0 }, uChop: { value: 1 }, uA: { value: vectors(2) }, uB: { value: vectors(2) }, uSide: { value: [new Vector2(1, 0), new Vector2(1, 0)] }, uRing: { value: vectors(6) },
    uGuest: { value: new Vector4() }, uSunDir: { value: new Vector3(0, 1, 0) }, tTile: { value: tileTexture() }, tStill: { value: picture },
    ...Object.fromEntries(Object.keys(WATERS).map((id) => [id, { value: new Color() }])),
  };

  const falls = new Mesh(new PlaneGeometry(1, 1).translate(0.5, 0.5, 0), fallsMaterial(uniforms));
  falls.frustumCulled = false;
  falls.renderOrder = -1;
  scene.add(falls);

  const water = new Mesh(undefined, waterMaterial(uniforms));
  water.frustumCulled = false;
  water.renderOrder = 1;
  scene.add(water);
  function layWater() {
    const { across, deep } = tier;
    const at = new Float32Array((across + 1) * (deep + 1) * 3);
    const index = new Uint32Array(across * deep * 6);
    // Rows start behind the wall, where the far shore needs them, and end under the camera.
    for (let j = 0, o = 0; j <= deep; j += 1) for (let i = 0; i <= across; i += 1, o += 3) { at[o] = -7.2 + (14.4 * i) / across; at[o + 2] = 5 + 9.4 * (j / deep) ** 0.94; }
    for (let j = 0, o = 0; j < deep; j += 1) for (let i = 0; i < across; i += 1, o += 6) { const a = j * (across + 1) + i; const b = a + across + 1; index.set([a, b, a + 1, a + 1, b, b + 1], o); }
    const sheet = new BufferGeometry();
    sheet.setAttribute("position", new BufferAttribute(at, 3));
    sheet.setIndex(new BufferAttribute(index, 1));
    water.geometry?.dispose();
    water.geometry = sheet;
  }
  layWater();

  const spray = new InstancedBufferGeometry();
  spray.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  spray.setIndex([0, 1, 2, 0, 2, 3]);
  const iAt = new InstancedBufferAttribute(new Float32Array(DROPS * 3), 3).setUsage(DynamicDrawUsage);
  const iGo = new InstancedBufferAttribute(new Float32Array(DROPS * 3), 3).setUsage(DynamicDrawUsage);
  const iSize = new InstancedBufferAttribute(new Float32Array(DROPS * 2), 2).setUsage(DynamicDrawUsage);
  spray.setAttribute("iAt", iAt); spray.setAttribute("iGo", iGo); spray.setAttribute("iSize", iSize);
  const drops = new Mesh(spray, dropMaterial(uniforms));
  drops.frustumCulled = false;
  drops.renderOrder = 3;
  scene.add(drops);

  const guest = createFigure();
  scene.add(guest.group);
  const floats = [floatRing({ kind: "ring", c: 0x2fb6b4 }, 1), floatRing({ kind: "flamingo" }, 1)];
  scene.add(...floats);

  /** Every light and water colour goes where the hour wants it. */
  let want = null;
  let settling = 0;
  /** Ease towards the hour, as the still behind fades; `k` of 1 is there at once. */
  function light(k) {
    const { h } = want;
    key.color.lerp(want.key, k); key.intensity = lerp(key.intensity, h.power, k); key.position.lerp(want.from, k);
    sky.color.lerp(want.sky, k); sky.groundColor.lerp(want.ground, k); sky.intensity = lerp(sky.intensity, h.fill, k);
    for (const id in WATERS) uniforms[id].value.lerp(want[id], k);
    uniforms.uSunDir.value.copy(key.position).normalize();
  }
  let ready = false;
  function dress(url, at) {
    const h = HOURS[at] ?? HOURS[1];
    const first = !want;
    want = { h, key: new Color(h.key), sky: new Color(h.sky), ground: new Color(h.ground), from: key.position.clone().set(...h.from) };
    for (const id in WATERS) want[id] = plain(h[WATERS[id]]);
    if (first) light(1); else settling = 5;
    const image = new Image();
    image.onload = () => { picture.image = image; picture.needsUpdate = true; ready = true; };
    image.src = url;
  }
  dress(still, hour);

  function resize() {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min((window.devicePixelRatio || 1) * Math.min(1, tier.ratio), tier.ratio * 1.35));
    renderer.setSize(w, h, false);
  }
  const sizer = new ResizeObserver(resize);
  sizer.observe(host);
  resize();

  let slow = 0;
  /** A machine that cannot keep up gets fewer pixels before it gets fewer frames. */
  function watch(ms) {
    if (asked || document.hidden || ms > 400) return;
    slow = Math.max(0, slow + (ms > 26 ? 1 : -0.5));
    const lower = Object.keys(TIERS)[Object.keys(TIERS).indexOf(name) - 1];
    if (slow > 70 && lower) { slow = 0; name = lower; tier = TIERS[name]; layWater(); resize(); }
  }

  return {
    canvas,
    get ready() { return ready; },
    dress,
    /** @param {import("./wave-motion.js").WavePool} pool */
    draw(pool, dt, ms = 0) {
      const { guest: g } = pool;
      if (settling > 0) { settling -= dt; light(settling > 0 ? 1 - Math.exp(-dt * 1.5) : 1); }
      uniforms.uTime.value = pool.chopTime;
      uniforms.uChop.value = breeze(pool);
      for (let i = 0; i < 2; i += 1) {
        const now = pool.swells[i]?.now;
        if (!now) { uniforms.uA.value[i].y = 0; continue; }
        uniforms.uA.value[i].set(now.z, now.height, now.width, now.lean);
        uniforms.uB.value[i].set(now.white, now.wash, now.trough, now.tail);
        uniforms.uSide.value[i].set(now.side, now.passed);
      }
      pool.rings.forEach((ring, i) => uniforms.uRing.value[i].set(ring.x, ring.z, pool.t - ring.t, pool.t - ring.t < 6 ? ring.power : 0));
      const over = Math.max(0, g.mode === "air" ? g.y : 0);
      uniforms.uGuest.value.set(g.x, g.z, over, g.mode === "air" ? 0.6 * Math.min(1, over * 2) : g.sunk);

      guest.group.position.set(g.x, g.y + 0.14, g.z);
      guest.pose(g, dt, pool.t, pool.calm);
      pool.floats.forEach((item, i) => {
        floats[i].position.set(item.x, item.y - 0.05, item.z);
        floats[i].rotation.set(item.pitch[0], item.yaw, item.roll[0]);
      });

      let n = 0;
      const most = DROPS * tier.drops;
      for (let i = 0; i < DROPS && n < most; i += 1) {
        const o = i * 9; const d = pool.drops;
        if (d[o + 7] <= 0) continue;
        iAt.setXYZ(n, d[o], d[o + 1], d[o + 2]); iGo.setXYZ(n, d[o + 3], d[o + 4], d[o + 5]); iSize.setXY(n, d[o + 6], Math.min(1, d[o + 7] * 4));
        n += 1;
      }
      spray.instanceCount = n;
      iAt.needsUpdate = iGo.needsUpdate = iSize.needsUpdate = true;
      // The walk behind this overlay shares these; it wants its own values back.
      const { value: glow } = SHARED.uGlow; const { value: cut } = SHARED.uCut;
      SHARED.uGlow.value = 1; SHARED.uCut.value = 0;
      renderer.render(scene, camera);
      SHARED.uGlow.value = glow; SHARED.uCut.value = cut;
      watch(ms);
    },
    dispose() {
      sizer.disconnect();
      water.geometry.dispose(); spray.dispose(); falls.geometry.dispose(); picture.dispose();
      for (const mesh of [water, falls, drops]) mesh.material.dispose();
      guest.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
