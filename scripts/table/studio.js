/**
 * The still-life studio: photographs small 3D models on a clear ground, with a
 * soft window from the upper left, a warm rim from the right and the contact
 * shadow they would leave on a table.
 *
 * Every picture is the average of many renders. Each has the lamp somewhere else
 * in the softbox or the dome and the lens a fraction of a pixel over, so shadows,
 * the dark in the creases and the edges all come out smooth.
 */
import {
  AdditiveBlending, BackSide, BufferGeometry, CanvasTexture, Color, DirectionalLight, DoubleSide, Float32BufferAttribute, FrontSide, LatheGeometry, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, MeshPhysicalMaterial, NoToneMapping, OrthographicCamera, PCFShadowMap, PMREMGenerator, PlaneGeometry, SRGBColorSpace, Scene, ShaderMaterial, SphereGeometry,
  Vector2, Vector3, WebGLRenderTarget, WebGLRenderer,
} from "/vendor/three.bundle.js";
import { seeded } from "/js/gfx/hash.js";

const FLOAT = 1015;

/** What there is to reflect: a window, a warm rim light, a ceiling panel, a dim plum room and a pale table. */
const ROOM = `
  float boxLight(vec3 d, vec3 c, vec2 size, float soft) {
    vec3 n = normalize(c); vec3 u = normalize(cross(vec3(0.0, 1.0, 0.001), n)); vec3 v = cross(n, u);
    float z = dot(d, n); if (z <= 0.02) return 0.0;
    vec2 p = abs(vec2(dot(d, u), dot(d, v)) / z);
    vec2 e = 1.0 - smoothstep(size - soft, size + soft, p);
    return e.x * e.y;
  }
  vec3 room(vec3 d, float soft) {
    vec3 c = mix(vec3(0.42, 0.32, 0.28), vec3(0.26, 0.17, 0.19), smoothstep(-0.32, 0.02, d.y));
    c = mix(c, vec3(0.50, 0.40, 0.34), smoothstep(0.3, 1.0, d.y));
    c += vec3(1.0, 0.93, 0.80) * 5.2 * boxLight(d, vec3(-0.80, 0.42, 0.62), vec2(0.26, 0.52), 0.02 + soft);
    c += vec3(1.0, 0.62, 0.42) * 2.6 * boxLight(d, vec3(0.95, 0.22, 0.10), vec2(0.09, 0.70), 0.02 + soft);
    c += vec3(1.0, 0.88, 0.72) * 2.4 * boxLight(d, vec3(0.1, 1.0, -0.25), vec2(0.6, 0.28), 0.05 + soft);
    c += vec3(1.0, 0.76, 0.52) * 0.8 * boxLight(d, vec3(0.05, 0.12, -1.0), vec2(0.9, 0.42), 0.35);
    return c;
  }`;

const NOISE = `
  float h31(vec3 p) { p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float vnoise(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm3(vec3 p) { return vnoise(p) * 0.55 + vnoise(p * 2.1) * 0.28 + vnoise(p * 4.3) * 0.17; }`;

/* ── Materials ───────────────────────────────────────────────────────── */

/**
 * A solid surface.
 * @param {{ color: number, tone?: number, toneFreq?: number, toneEdge?: [number, number], rough?: number, metal?: number, wet?: number, bump?: number,
 *   bumpFreq?: number, glowThrough?: number, map?: object, side?: number, stretch?: number[], shine?: number }} o
 *   `tone` is a second colour mottled over the first; `wet` a clear glaze; `bump` surface roughness in depth;
 *   `glowThrough` how much light soaks through, for fruit, fat and leaves.
 */
export function solid(o) {
  const { color = 0xffffff, tone = null, toneFreq = 5, toneEdge = [0.35, 0.65], rough = 0.6, metal = 0, wet = 0, bump = 0, bumpFreq = 12, glowThrough = 0, map = null, side = FrontSide, stretch = [1, 1, 1], shine = 1 } = o;
  const mat = new MeshPhysicalMaterial({ color, roughness: rough, metalness: metal, clearcoat: wet, clearcoatRoughness: 0.14, map, side, envMapIntensity: shine });
  mat.shadowSide = DoubleSide;
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uTone: { value: new Color(tone ?? color) }, uMottle: { value: tone === null ? 0 : 1 }, uToneFreq: { value: toneFreq }, uToneEdge: { value: new Vector2(...toneEdge) }, uBump: { value: bump }, uBumpFreq: { value: bumpFreq },
      uThrough: { value: glowThrough }, uStretch: { value: new Vector3(...stretch) },
    });
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vOwn;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvOwn = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vOwn; uniform vec3 uTone, uStretch; uniform vec2 uToneEdge; uniform float uMottle, uToneFreq, uBump, uBumpFreq, uThrough;${NOISE}`)
      .replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, uTone, uMottle * smoothstep(uToneEdge.x, uToneEdge.y, fbm3(vOwn * uStretch * uToneFreq + 3.7)));")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        if (uBump > 0.0) {
          vec3 q = vOwn * uStretch * uBumpFreq; float e = 0.12; float h0 = fbm3(q);
          vec3 g = vec3(fbm3(q + vec3(e,0,0)) - h0, fbm3(q + vec3(0,e,0)) - h0, fbm3(q + vec3(0,0,e)) - h0) / e;
          vec3 gv = (viewMatrix * vec4(g, 0.0)).xyz;
          normal = normalize(normal - uBump * (gv - dot(gv, normal) * normal));
        }`)
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
        float reached = min(1.0, dot(reflectedLight.directDiffuse, vec3(1.0)) * 40.0);
        reflectedLight.directSpecular = vec3(0.0);
        clearcoatSpecularDirect = vec3(0.0);
        reflectedLight.indirectDiffuse = diffuseColor.rgb * (0.05 + uThrough * 0.5);
        reflectedLight.indirectSpecular *= mix(0.35, 1.25, reached);
        clearcoatSpecularIndirect *= mix(0.3, 1.25, reached);`);
  };
  mat.customProgramCacheKey = () => "table-solid";
  return mat;
}

const SEE_THROUGH = `varying vec3 vN; varying vec3 vP; varying vec3 vV;
  void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = -normalize((vec4(0.0, 0.0, -1.0, 0.0) * viewMatrix).xyz); gl_Position = projectionMatrix * viewMatrix * w; }`;

const clear = (uniforms, fragmentShader, extra = {}) => new ShaderMaterial({ uniforms, vertexShader: SEE_THROUGH, fragmentShader: `varying vec3 vN; varying vec3 vP; varying vec3 vV; ${ROOM}${NOISE}\n${fragmentShader}`, transparent: true, premultipliedAlpha: true, depthWrite: false, ...extra });

/** Thin glass: almost nothing face on, bright and solid at the edge, with the window in it. */
export const glass = ({ tint = 0xdff0f4, back = false, body = 0.05 } = {}) => clear({ uTint: { value: new Color(tint) }, uBody: { value: body } }, `uniform vec3 uTint; uniform float uBody;
  void main() {
    vec3 n = normalize(vN); if (dot(n, vV) < 0.0) n = -n;
    float ndv = max(0.0, dot(n, vV)); float edge = pow(1.0 - ndv, 3.4);
    float f = 0.15 + 0.85 * edge;
    vec3 lit = room(reflect(-vV, n), 0.0) * f${back ? " * 0.45" : ""};
    float a = uBody + 0.42 * edge;
    lit *= smoothstep(0.02, 0.3, dot(lit, vec3(0.33))) * 0.85 + 0.15;
    gl_FragColor = vec4(uTint * a * (0.3 + 0.75 * edge) + lit, a);
  }`, { side: back ? BackSide : FrontSide });

/** Polished steel, streaked down its length the way a pail or a bucket is. */
export const steel = () => clear({}, `
  float streak(float x, float a, float b, float soft) { return smoothstep(a - soft, a + soft, x) * (1.0 - smoothstep(b - soft, b + soft, x)); }
  void main() {
    vec3 n = normalize(vN); if (dot(n, vV) < 0.0) n = -n;
    float x = n.x + (vnoise(vP * vec3(2.0, 0.6, 2.0)) - 0.5) * 0.05;
    vec3 c = vec3(0.30, 0.29, 0.32);
    c = mix(c, vec3(0.12, 0.10, 0.13), streak(x, -0.95, -0.72, 0.08) + streak(x, 0.02, 0.4, 0.14) * 0.8);
    c += vec3(1.0, 0.97, 0.92) * (streak(x, -0.62, -0.36, 0.035) * 0.95 + streak(x, -0.3, -0.24, 0.02) * 0.3);
    c += vec3(1.0, 0.80, 0.62) * streak(x, 0.66, 0.84, 0.05) * 0.6;
    c = mix(c, vec3(0.62, 0.52, 0.45), smoothstep(-0.02, -0.5, n.y) * 0.45);
    c = mix(c, vec3(0.86, 0.85, 0.86), smoothstep(0.35, 0.9, n.y) * 0.7);
    gl_FragColor = vec4(c, 1.0);
  }`, { transparent: false, depthWrite: true });

/** Thick clear stuff that bends the room behind it: the foot of a tumbler, cut crystal and ice. */
export const crystal = ({ tint = 0xf2fbff, body = 0.42, frost = 0, bend = 0.7, freq = 3, writes = true } = {}) => clear({ uTint: { value: new Color(tint) }, uBody: { value: body }, uFrost: { value: frost }, uBend: { value: bend }, uFreq: { value: freq } }, `uniform vec3 uTint; uniform float uBody, uFrost, uBend, uFreq;
  void main() {
    vec3 n = normalize(vN); if (dot(n, vV) < 0.0) n = -n;
    vec3 w = vec3(fbm3(vP * uFreq), fbm3(vP * uFreq + 9.1), fbm3(vP * uFreq + 21.7)) - 0.5;
    n = normalize(n + w * (0.25 + uFrost));
    float ndv = max(0.0, dot(n, vV)); float edge = pow(1.0 - ndv, 2.6);
    vec3 through = room(refract(-vV, n, uBend), 0.12 + uFrost * 0.3) * 1.25 + 0.1;
    vec3 lit = room(reflect(-vV, n), 0.01) * (0.10 + 0.9 * edge);
    float cloud = smoothstep(0.52, 0.85, fbm3(vP * uFreq * 1.7 + 4.0)) * uFrost;
    float a = clamp(uBody + 0.4 * edge + cloud * 0.4, 0.0, 1.0);
    gl_FragColor = vec4(uTint * a * (through + 0.2 + uFrost * 0.5 + cloud * 0.5) + lit, a);
  }`, { depthWrite: writes, side: FrontSide });

/** What is in the glass. Light from the room behind comes through it, deeper where there is more of it. */
export function liquid(look, { from, to, clarity = 0.35, body = 0.7, glow = 1 }) {
  const stops = Array.from({ length: 4 }, (_, i) => new Color(look[Math.min(look.length - 1, Math.round((i * (look.length - 1)) / 3))]));
  if (look.length === 2) stops.splice(1, 2, stops[0].clone().lerp(stops[3], 0.34), stops[0].clone().lerp(stops[3], 0.7));
  return clear({ uLook: { value: stops }, uFrom: { value: from }, uTo: { value: to }, uClarity: { value: clarity }, uBody: { value: body }, uGlow: { value: glow } }, `uniform vec3 uLook[4]; uniform float uFrom, uTo, uClarity, uBody, uGlow;
  void main() {
    vec3 n = normalize(vN); if (dot(n, vV) < 0.0) n = -n;
    float t = clamp((vP.y - uFrom) / max(0.01, uTo - uFrom), 0.0, 1.0) * 3.0;
    vec3 c = t < 1.0 ? mix(uLook[0], uLook[1], t) : t < 2.0 ? mix(uLook[1], uLook[2], t - 1.0) : mix(uLook[2], uLook[3], t - 2.0);
    c = pow(c, vec3(1.18));
    float ndv = max(0.0, dot(n, vV));
    vec3 through = room(refract(-vV, n, 0.72), 0.3);
    float light = dot(through, vec3(0.45, 0.4, 0.15));
    vec3 deep = c * c * 0.55;
    float side = dot(n, normalize(cross(vec3(0.0, 1.0, 0.0), vV)));
    float core = exp(-pow((side - 0.34) / 0.34, 2.0)) + 0.45 * exp(-pow((side + 0.62) / 0.16, 2.0));
    float low = 1.0 - clamp((vP.y - uFrom) / max(0.3, (uTo - uFrom) * 0.55), 0.0, 1.0);
    vec3 col = mix(deep, c, smoothstep(0.0, 0.62, ndv)) * (0.62 + light * 0.5) * uGlow;
    col += (c * 0.62 + c * c * 0.2 + 0.05 * uClarity) * core * (0.35 + 0.85 * low * uClarity + 0.2) * uGlow * 0.62;
    vec3 lit = room(reflect(-vV, n), 0.02) * (0.02 + 0.3 * pow(1.0 - ndv, 4.0));
    float a = mix(uBody, 1.0, pow(1.0 - ndv, 1.2));
    gl_FragColor = vec4(col * a + lit, a);
  }`);
}

/** The top of the drink, catching the light from above. */
export const surface = (color, { shine = 1, body = 0.9 } = {}) => clear({ uTint: { value: new Color(color) }, uShine: { value: shine }, uBody: { value: body } }, `uniform vec3 uTint; uniform float uShine, uBody;
  void main() {
    vec3 n = normalize(vN + 0.05 * (vec3(vnoise(vP * 3.0), 0.0, vnoise(vP * 3.0 + 7.0)) - 0.5));
    vec3 lit = room(reflect(-vV, n), 0.1) * 0.16 * uShine;
    gl_FragColor = vec4(mix(uTint, vec3(1.0, 0.97, 0.9), 0.05) * 0.84 * uBody + lit, uBody);
  }`, { side: DoubleSide });

/** A picture painted on a canvas, for labels, citrus faces and paper. */
export function painted(w, h, draw) {
  const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
  draw(canvas.getContext("2d"), w, h);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

export const lathe = (profile, seg = 96) => new LatheGeometry(profile.map(([r, y]) => new Vector2(Math.max(r, 1e-4), y)), seg);

/* ── The camera and the lamps ────────────────────────────────────────── */

let kit = null;
function studio() {
  if (kit) return kit;
  const renderer = new WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true });
  Object.assign(renderer, { outputColorSpace: SRGBColorSpace, toneMapping: NoToneMapping });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.setClearColor(0, 0);
  const scene = new Scene();
  const sky = new Mesh(new SphereGeometry(20, 48, 32), new ShaderMaterial({
    side: BackSide, vertexShader: "varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec3 vD; ${ROOM} void main() { gl_FragColor = vec4(room(normalize(vD), 0.02), 1.0); }`,
  }));
  scene.add(sky);
  const pmrem = new PMREMGenerator(renderer);
  const environment = pmrem.fromScene(scene, 0).texture;
  const add = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    uniforms: { map: { value: null }, share: { value: 1 } }, transparent: true, blending: AdditiveBlending, premultipliedAlpha: true, depthTest: false, depthWrite: false,
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: "uniform sampler2D map; uniform float share; varying vec2 vUv; void main() { gl_FragColor = texture2D(map, vUv) * share; }",
  }));
  add.material.blendSrc = 201; add.material.blending = 5; add.material.blendDst = 201; add.material.blendEquation = 100;
  const sum = new Scene();
  sum.add(add);
  kit = { renderer, environment, add, sum, blank: new MeshBasicMaterial({ colorWrite: false, depthWrite: false }) };
  return kit;
}

/** Where the lamp stands for each render, and what colour it is there. */
function lamps(count) {
  const next = seeded("still-life");
  return Array.from({ length: count }, (_, i) => {
    const k = (i + 0.5) / count;
    const [a, b] = [(i * 0.618034 + next() * 0.02) % 1, (i * 0.754878 + next() * 0.02) % 1];
    if (k < 0.46) return { at: [-0.78 + (a - 0.5) * 0.62, 0.95 + (b - 0.5) * 0.4, 0.62 + (b - 0.5) * 0.5], color: [1.0, 0.92, 0.80], power: 3.1 / 0.46 };
    if (k < 0.58) return { at: [0.95, 0.5 + (a - 0.5) * 0.5, -0.35 + (b - 0.5) * 0.6], color: [1.0, 0.66, 0.46], power: 1.0 / 0.12 };
    const [phi, r] = [a * Math.PI * 2, Math.sqrt(b) * 0.96];
    const up = Math.sqrt(1 - r * r);
    return { at: [Math.cos(phi) * r, up + 0.04, Math.sin(phi) * r], color: Math.cos(phi) > 0 ? [0.86, 0.80, 0.92] : [1.0, 0.92, 0.88], power: 1.9 / 0.42 };
  });
}

/** Straight up to the bright tones so colours stay clean, then rolling off to white. */
const film = (x) => (x < 0.6 ? Math.max(0, x) : 0.6 + 0.4 * (1 - Math.exp((0.6 - x) / 0.4)));
const encode = (x) => (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055);

/**
 * Photograph a model.
 * @param {(scene: Scene) => void} build puts the model in the scene, standing on y = 0
 * @param {{ width: number, height: number, tilt: number, unit: number, floor: number, shadow?: number, reach?: number, span?: number, pool?: { color: number, at: [number, number], r: number, power: number } }} view
 *   `pool` is light thrown through a drink on to the table; `span` how far out the lamp reaches, for anything bigger than a glass
 * @returns {Promise<HTMLCanvasElement>}
 */
export function photograph(build, view, { passes = 72, scale = 1 } = {}) {
  const { renderer, environment, add, sum, blank } = studio();
  const { width: w, height: h, tilt, unit, floor, shadow = 0.9, reach = 1.9, pool = null, span = 4 } = view;
  const [W, H] = [Math.round(w * scale), Math.round(h * scale)];
  const scene = new Scene();
  build(scene);
  scene.updateMatrixWorld(true);
  const ground = new Mesh(new PlaneGeometry(60, 60), new MeshLambertMaterial({ color: 0xffffff }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.002;
  ground.receiveShadow = true;
  const models = [];
  scene.traverse((node) => {
    if (!node.isMesh) return;
    models.push([node, node.material]);
    // A material only answers to its own strength of reflection when the room is its own map.
    if (node.material.isMeshPhysicalMaterial) node.material.envMap = environment;
  });
  const lamp = new DirectionalLight(0xffffff, 1);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(2048, 2048);
  Object.assign(lamp.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 30 });
  lamp.shadow.bias = -0.0006;
  lamp.shadow.normalBias = 0.012;
  lamp.shadow.radius = 1.4;
  lamp.target.position.set(0, span / 4, 0);
  scene.add(lamp, lamp.target);
  const camera = new OrthographicCamera(-w / 2 / unit, w / 2 / unit, floor / unit, (floor - h) / unit, 1, 60);
  camera.position.set(0, Math.sin(tilt) * 25, Math.cos(tilt) * 25);
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();

  const target = () => new WebGLRenderTarget(W, H, { type: FLOAT, depthBuffer: true });
  const [shot, picture, shade] = [target(), target(), target()];
  renderer.setSize(W, H, false);
  for (const rt of [picture, shade]) { renderer.setRenderTarget(rt); renderer.clear(); }
  const list = lamps(passes);
  const jitter = seeded("lens");
  const keep = (rt) => {
    add.material.uniforms.map.value = shot.texture;
    add.material.uniforms.share.value = 1 / passes;
    renderer.setRenderTarget(rt);
    renderer.autoClear = false;
    renderer.render(sum, camera);
    renderer.autoClear = true;
  };
  for (const { at, color, power } of list) {
    lamp.position.set(...at).normalize().multiplyScalar(14).add(lamp.target.position);
    lamp.color.setRGB(...color);
    lamp.intensity = power;
    camera.setViewOffset(W, H, jitter() - 0.5, jitter() - 0.5, W, H);
    renderer.shadowMap.needsUpdate = true;
    renderer.setRenderTarget(shot);
    renderer.render(scene, camera);
    keep(picture);
    scene.add(ground);
    lamp.color.setRGB(1, 1, 1);
    for (const [node] of models) node.material = blank;
    renderer.setRenderTarget(shot);
    renderer.render(scene, camera);
    for (const [node, material] of models) node.material = material;
    ground.removeFromParent();
    keep(shade);
  }
  camera.clearViewOffset();
  const read = (rt) => { const out = new Float32Array(W * H * 4); renderer.readRenderTargetPixels(rt, 0, 0, W, H, out); return out; };
  const [rgb, dark] = [read(picture), read(shade)];
  renderer.setRenderTarget(null);
  for (const rt of [shot, picture, shade]) rt.dispose();

  const canvas = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(W, H);
  const open = Math.max(dark[0], dark[(W - 1) * 4]);
  const tint = pool ? new Color(pool.color) : null;
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const from = ((H - 1 - y) * W + x) * 4;
      const to = (y * W + x) * 4;
      const a = Math.min(1, rgb[from + 3]);
      // The shadow stays near the model and fades out before the picture's edge, or it would show as a box.
      const away = [(x / scale - w / 2) / unit, ((y / scale - floor) / unit) / Math.sin(tilt)];
      const edge = Math.min(1, Math.min(x, W - 1 - x, y, H - 1 - y) / (30 * scale)) * Math.exp(-(((away[0] * away[0] + away[1] * away[1]) / (reach * reach)) ** 1.5));
      let under = Math.min(1, Math.max(0, 1 - dark[from] / open) * 1.05) * shadow * edge;
      let ground3 = [0.012, 0.006, 0.012];
      if (pool) {
        const [px, py] = [away[0] - pool.at[0], away[1] - pool.at[1]];
        const near = Math.exp(-(px * px + py * py) / (pool.r * pool.r)) * pool.power * edge;
        under = Math.max(under, near * 0.62);
        ground3 = [tint.r, tint.g, tint.b].map((c, i) => ground3[i] + c * near * 0.8);
      }
      const rest = under * (1 - a);
      const total = a + rest;
      const mixed = [0, 1, 2].map((i) => rgb[from + i] + ground3[i] * rest);
      // Highlights on clear glass are brighter than the glass is solid.
      const peak = film(Math.max(...mixed));
      const alpha = Math.min(1, Math.max(total, peak));
      if (alpha < 0.004) continue;
      for (let i = 0; i < 3; i += 1) image.data[to + i] = Math.round(encode(Math.min(1, film(mixed[i] / alpha))) * 255);
      image.data[to + 3] = Math.round(alpha * 255);
    }
  }
  ctx.putImageData(image, 0, 0);
  scene.traverse((node) => { node.geometry?.dispose?.(); });
  return canvas;
}

/** Lay canvases out as one sheet, `across` to a row. */
export function sheetOf(canvases, across) {
  const [{ width, height }] = canvases;
  const sheet = Object.assign(document.createElement("canvas"), { width: width * across, height: height * Math.ceil(canvases.length / across) });
  const ctx = sheet.getContext("2d");
  canvases.forEach((canvas, i) => ctx.drawImage(canvas, (i % across) * width, Math.floor(i / across) * height));
  return sheet;
}

/** A leaf or petal: a curved blade `long` by `wide`, lying along +y with its face to +z. */
export function blade(long, wide, { curl = 0.3, cup = 0.25, tip = 0.62, seg = 10, ruffle = 0 } = {}) {
  const points = []; const index = [];
  for (let i = 0; i <= seg; i += 1) {
    const t = i / seg;
    const half = (wide / 2) * Math.sin(Math.PI * t ** tip) ** 0.85 * (1 + (i % 2) * ruffle);
    for (let j = 0; j <= 6; j += 1) {
      const u = j / 3 - 1;
      points.push(u * half, t * long - curl * t * t * long * 0.3, curl * t * t * long + cup * half * Math.abs(u) ** 1.4);
      if (i < seg && j < 6) { const at = i * 7 + j; index.push(at, at + 1, at + 7, at + 1, at + 8, at + 7); }
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(points, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}
