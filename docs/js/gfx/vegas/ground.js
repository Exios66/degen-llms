/**
 * What lies between the landmarks: the valley floor with its roads, blocks, car parks and desert, the street lamps and the traffic on it, the ordinary
 * low city, and the mountains all round. ./view.js puts these together with the buildings; nothing here is meant to be used on its own.
 *
 * Everything is drawn into a CityBuilder in true metres around the eye: +X east, +Y up, -Z north.
 */
import { Color, DataTexture, LinearFilter, ShaderMaterial } from "../../../vendor/three.bundle.js";
import { hash2 } from "../kit.js";
import { BUILDINGS, FILL, ROADS, fillAt, ridgeAt } from "./data.js";
import { AIR_GLSL, CITY, DEPTH_FRAGMENT, DEPTH_VERTEX, addSkin, rectOutline } from "./kit.js";

const RAD = Math.PI / 180;

// ─── The map, as two small pictures ────────────────────────────────────────

/** Distance to the edge of the nearest road, 20 m to the dot over 18 by 24.5 km: red avenues, green the Boulevard and the freeways, blue runways. */
const MAP = { w: 900, h: 1225, m: 20, x0: FILL.x0, y0: FILL.y0, low: -40, span: 160 };
let roadMap = null;
/** The road map as bytes, made on first use (about 20 ms). */
export function roadBytes() {
  if (roadMap) return roadMap;
  const { w, h, m, x0, y0, low, span } = MAP; const out = roadMap = new Uint8Array(w * h * 4).fill(255);
  for (const { kind, width, line } of ROADS) {
    const c = { avenue: 0, strip: 1, freeway: 1, runway: 2 }[kind]; if (c == null) continue;
    const reach = low + span + width / 2;
    for (let i = 2; i < line.length; i += 2) {
      const [ax, ay, bx, by] = line.slice(i - 2, i + 2); const dx = bx - ax; const dy = by - ay; const l2 = dx * dx + dy * dy || 1;
      const c0 = Math.max(0, Math.floor((Math.min(ax, bx) - reach - x0) / m)); const c1 = Math.min(w - 1, Math.ceil((Math.max(ax, bx) + reach - x0) / m));
      const r0 = Math.max(0, Math.floor((Math.min(ay, by) - reach - y0) / m)); const r1 = Math.min(h - 1, Math.ceil((Math.max(ay, by) + reach - y0) / m));
      for (let r = r0; r <= r1; r += 1) for (let q = c0; q <= c1; q += 1) {
        const x = x0 + (q + 0.5) * m; const y = y0 + (r + 0.5) * m; const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / l2));
        const d = (Math.hypot(x - ax - dx * t, y - ay - dy * t) - width / 2 - low) / span; const k = (r * w + q) * 4 + c;
        if (d < 1) out[k] = Math.min(out[k], Math.max(0, Math.round(d * 255)));
      }
    }
  }
  return out;
}
/** Metres from (x, y) to the edge of the nearest road of any kind, negative on it; 120 or more is far from all. */
export function offRoad(x, y) {
  const q = Math.floor((x - MAP.x0) / MAP.m); const r = Math.floor((y - MAP.y0) / MAP.m);
  if (q < 0 || r < 0 || q >= MAP.w || r >= MAP.h) return 120;
  const k = (r * MAP.w + q) * 4; const bytes = roadBytes();
  return (Math.min(bytes[k], bytes[k + 1], bytes[k + 2]) / 255) * MAP.span + MAP.low;
}

const picture = (bytes, w, h) => { const t = new DataTexture(bytes, w, h); t.magFilter = t.minFilter = LinearFilter; t.needsUpdate = true; return t; };
/** Ordinary cover, its height, and how much of the ground belongs to the big hotels: drives, terraces and gardens instead of sand. */
function fillPicture() {
  const { nx, ny, cell, x0, y0 } = FILL; const out = new Uint8Array(nx * ny * 4).fill(255);
  for (let r = 0; r < ny; r += 1) for (let c = 0; c < nx; c += 1) { const { cover, height } = fillAt(c, ny - 1 - r); out.set([Math.round((cover / 0.4) * 255), Math.round((height / 30) * 255), 0], (r * nx + c) * 4); }
  for (const b of BUILDINGS) {
    if (b.key.startsWith("o_") || b.height < 12) continue;
    for (let i = -2; i < b.outline.length; i += 2) {
      const x = b.x + (i < 0 ? 0 : b.outline[i]); const y = b.y + (i < 0 ? 0 : b.outline[i + 1]); const c0 = Math.floor((x - x0) / cell - 0.5); const r0 = Math.floor((y - y0) / cell - 0.5);
      for (let r = Math.max(0, r0 - 1); r <= Math.min(ny - 1, r0 + 2); r += 1) for (let c = Math.max(0, c0 - 1); c <= Math.min(nx - 1, c0 + 2); c += 1) {
        const k = (r * nx + c) * 4 + 2; out[k] = Math.max(out[k], 255 * Math.max(0, 1 - Math.hypot(x0 + (c + 0.5) * cell - x, y0 + (r + 0.5) * cell - y) / 260));
      }
    }
  }
  return picture(out, nx, ny);
}

/** Height of the ground at (x, y) against the street at Mandalay Bay: what the nearest buildings stand on. */
export function groundAt(x, y) {
  let sum = 0; let weight = 0;
  for (const b of BUILDINGS) { const d2 = (b.x - x) ** 2 + (b.y - y) ** 2 + 400; const w = 1 / (d2 * d2); sum += b.ground * w; weight += w; }
  return sum / weight;
}

// ─── The valley floor ──────────────────────────────────────────────────────

const rgb = (hex) => { const { r, g, b } = new Color(hex); return `vec3(${[r, g, b].map((v) => v.toFixed(4)).join(", ")})`; };
/** The bends of a road between two northings, for the shader: near by the picture above is too coarse for lanes. */
const bends = (name, from, to) => {
  const { line } = ROADS.find((r) => r.name === name); const out = [];
  for (let i = 0; i < line.length; i += 2) if (line[i + 1] >= from && line[i + 1] <= to) out.push(`vec2(${line[i].toFixed(1)}, ${line[i + 1].toFixed(1)})`);
  return out;
};
const BOULEVARD = bends("Las Vegas Boulevard", -6100, 3900); const I15 = bends("I-15", -5600, 4100);

const GROUND_VERTEX = `attribute vec2 place; attribute float haze; varying vec2 vPlace; varying vec3 vEye; varying float vHaze;
  ${DEPTH_VERTEX}
  void main() {
    vec4 p = vec4(position, 1.0);
    #ifdef USE_INSTANCING
      p = instanceMatrix * p;
    #endif
    p = modelMatrix * p; vPlace = place; vHaze = haze; vEye = cameraPosition - p.xyz; gl_Position = deep(viewMatrix * p);
  }`;
const GROUND_FRAGMENT = `uniform sampler2D tRoads, tTown; uniform float uTime, uCalm, uWindows; uniform vec3 uSunLight, uSkyLight, uGroundLight;
  varying vec2 vPlace; varying vec3 vEye; varying float vHaze;
  ${DEPTH_FRAGMENT}
  ${AIR_GLSL}
  float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float soft2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  // Across a road from its middle, and along it, in metres.
  vec2 along(vec2 p, vec2 a, vec2 b, vec2 best) { vec2 u = b - a; float l = length(u); u /= l; float t = clamp(dot(p - a, u), 0.0, l); vec2 q = p - a - u * t; float d = length(q); return d < abs(best.x) ? vec2(d * sign(u.y * q.x - u.x * q.y + 1e-4), t + a.y) : best; }
  float edge(float d, float px) { return 1.0 - smoothstep(-px, px, d); }
  void main() {
    vec2 P = vPlace; vec2 dx = dFdx(P), dy = dFdy(P); float px = max(max(length(dx), length(dy)) * 0.5, 0.05);
    vec2 uv = (P - vec2(${FILL.x0}.0, ${FILL.y0}.0)) / vec2(18000.0, 24500.0); float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
    vec3 town = texture2D(tTown, uv).rgb * inside; float cover = town.r; float built = smoothstep(0.06, 0.4, cover);
    vec3 off = mix(vec3(120.0), texture2D(tRoads, uv).rgb * ${MAP.span}.0 - ${-MAP.low}.0, inside);
    vec2 strip = vec2(1e4, 0.0), free = vec2(1e4, 0.0);
    vec2 S[${BOULEVARD.length}] = vec2[](${BOULEVARD.join(", ")}); for (int i = 1; i < ${BOULEVARD.length}; i++) strip = along(P, S[i - 1], S[i], strip);
    vec2 F[${I15.length}] = vec2[](${I15.join(", ")}); for (int i = 1; i < ${I15.length}; i++) free = along(P, F[i - 1], F[i], free);
    float wide = min(abs(strip.x) - 18.0, abs(free.x) - 30.0); if (P.y > 3800.0 || abs(P.x) > 5000.0) wide = min(wide, off.g); else wide = min(wide, max(off.g, 12.0));
    // Sand and scrub, then what people have put on it: roofs, car parks and yards in lots, with side streets between.
    float grit = soft2(P * 0.02) * 0.6 + soft2(P * 0.11) * 0.4;
    vec3 c = mix(${rgb(0xa88e6c)}, ${rgb(0xc8b08a)}, grit); c = mix(c, ${rgb(0x7f7a58)}, 0.4 * smoothstep(0.62, 0.8, soft2(P * 0.05 + 9.0)) * (1.0 - smoothstep(4.0, 16.0, px)));
    vec2 lot = P / vec2(64.0, 52.0); vec2 id = floor(lot), f = fract(lot); float what = h2(id), tone = h2(id + 31.7), near = 1.0 - smoothstep(16.0, 48.0, px);
    float inset = edge(max(abs(f.x - 0.5) * 64.0 - 24.0, abs(f.y - 0.5) * 52.0 - 19.0), px); float house = step(what, 0.55);
    vec3 roof = mix(mix(${rgb(0xb8aa98)}, ${rgb(0xe6e0d4)}, tone), ${rgb(0xa06a4c)}, step(0.72, tone) * 0.8);
    vec2 yard = fract(P / vec2(18.0, 24.0)) - 0.5; float homes = edge(max(abs(yard.x) * 18.0 - 6.0, abs(yard.y) * 24.0 - 7.0), px);
    vec3 homesC = mix(mix(${rgb(0x6f7a4c)}, ${rgb(0xb49c78)}, tone), mix(${rgb(0xa8785a)}, ${rgb(0xc9b49a)}, h2(floor(P / vec2(18.0, 24.0)))), mix(homes, 0.42, smoothstep(4.0, 12.0, px)));
    float cars = step(0.35, fract(P.x / 5.6)) * step(0.3, fract(P.y / 11.0)) * step(0.4, h2(floor(P / vec2(2.8, 5.5)))) * (1.0 - smoothstep(0.8, 2.6, px)) * smoothstep(12.0, 40.0, vEye.y);
    vec3 park = mix(${rgb(0x67625f)}, mix(${rgb(0xe8e8ea)}, ${rgb(0x8c2a28)}, step(0.8, h2(floor(P / vec2(2.8, 5.5)) + 5.0))), cars * 0.6);
    vec3 lots = what < 0.55 ? mix(${rgb(0x8f8272)}, town.g > 0.24 ? roof : homesC, inset) : park; vec3 mean = mix(${rgb(0x9a8a76)}, ${rgb(0x8c8478)}, town.g);
    c = mix(c, mix(mean * (0.8 + 0.4 * soft2(P / 210.0)), lots, near), built * mix(0.85, step(h2(id + 7.7), 0.35 + cover * 1.3), near));
    vec2 block = abs(fract(P / vec2(201.0, 268.0)) - 0.5) * vec2(201.0, 268.0); float side = min(100.5 - block.x, 134.0 - block.y) - 5.0;
    c = mix(c, ${rgb(0x77716c)}, edge(side, px) * built * (1.0 - 0.6 * smoothstep(6.0, 30.0, px)));
    float own = smoothstep(0.12, 0.42, town.b + 0.12 * (soft2(P * 0.013) - 0.5)); float green = smoothstep(0.58, 0.66, soft2(P * 0.028 + 17.0));
    vec3 paved = mix(${rgb(0x9d958a)}, ${rgb(0x77726e)}, smoothstep(0.4, 0.6, soft2(P * 0.017 + 11.0))) * (1.0 + 0.09 * (h2(floor(P / 3.2)) - 0.5) * (1.0 - smoothstep(0.8, 3.2, px)) + 0.16 * (soft2(P * 0.12) - 0.5));
    c = mix(c, mix(paved, mix(${rgb(0x4f7038)}, ${rgb(0x7c8c50)}, soft2(P * 0.21)), green * mix(0.55, 0.9, near)), own);
    // The gardens and the wave pool behind Mandalay Bay, and Bellagio's lake.
    float pool = min(min(length((P - vec2(-120.0, -196.0)) * vec2(1.0, 1.7)) - 42.0, length((P - vec2(-62.0, -206.0)) * vec2(1.0, 1.5)) - 20.0), length((P - vec2(-176.0, -190.0)) * vec2(1.0, 1.3)) - 17.0);
    float garden = length((P - vec2(-112.0, -196.0)) * vec2(0.72, 1.25)) - 78.0; c = mix(c, mix(${rgb(0x3f6b34)}, ${rgb(0x6f9448)}, soft2(P * 0.3)), edge(garden, max(px, 4.0)) * 0.9);
    c = mix(c, ${rgb(0xe2cf9e)}, edge(pool - 9.0, max(px, 1.5))); float lake = length((P - vec2(28.0, 2350.0)) * vec2(1.75, 1.0)) - 128.0; float water = max(edge(pool, px), edge(lake, px));
    // Roads: asphalt, kerbs, lane lines and the planted middle of the Boulevard.
    float air = max(off.b, -40.0); vec3 tar = ${rgb(0x5d5a5a)} * (0.9 + 0.2 * soft2(P * 0.4)); float ave = edge(off.r, px); float big = edge(wide, px);
    c = mix(c, ${rgb(0xb9b0a2)}, max(edge(wide - 6.0, px), edge(off.r - 4.0, px)) * 0.75); c = mix(c, tar, max(ave, big));
    float fine = 1.0 - smoothstep(0.35, 1.4, px); vec2 road = abs(strip.x) < 18.0 ? strip : free; float dash = step(0.62, fract(road.y / 12.0)); float x = abs(road.x);
    if (big > 0.0 && fine > 0.0) c = mix(c, ${rgb(0xe8e4d8)}, big * fine * max(dash * edge(abs(mod(x - 3.0, 3.6) - 1.8) - 0.09, px), edge(abs(x - (abs(strip.x) < 18.0 ? 17.4 : 28.6)) - 0.12, px)) * 0.8);
    c = mix(c, mix(${rgb(0x557040)}, ${rgb(0xa89878)}, step(0.5, fract(strip.y / 34.0))), edge(abs(strip.x) - 2.4, px)); c = mix(c, ${rgb(0x9a948a)}, edge(abs(free.x) - 1.0, px));
    vec3 V = normalize(vEye); vec3 day = uSkyLight + uSunLight * max(uSunAt.y, 0.0);
    vec3 surface = c * day; float lap = soft2(vec2(log(length(vEye.xz) + 1.0) * 22.0 + uTime * uCalm * 0.3, atan(vEye.x, vEye.z) * 9.0)); float glass = soft2(vec2(atan(vEye.x, vEye.z) * 14.0, 8.0)); vec3 mirror = mix(uSkyLight * 0.9, uSunLight, 0.06) * (0.5 + 0.35 * lap + 0.3 * glass); surface = mix(surface, mix(${rgb(0x1d8ea0)} * day, mirror, 0.35 + 0.5 * pow(1.0 - max(V.y, 0.0), 3.0)), water);
    // After dark: pools of lamplight along the streets and in the car parks, the shimmer of ten thousand porches, and the glow of the Strip.
    float night = min(uWindows, 1.0); vec3 light = vec3(0.0);
    if (night > 0.0) {
      c = mix(c, vec3(0.02, 0.05, 0.07), water);
      float on = smoothstep(0.0, 0.5, night - 0.4 * h2(floor(P / 420.0))); vec3 lamp = mix(${rgb(0xffe6c4)}, ${rgb(0xffa850)}, smoothstep(0.55, 0.8, soft2(P / 520.0 + 3.0)));
      float every = 0.55 + 0.9 * pow(0.5 + 0.5 * sin((P.x + P.y) * 0.14), 4.0); every = mix(every, 0.85, smoothstep(8.0, 24.0, px));
      light += lamp * on * (0.3 * exp(-max(off.r, 0.0) / 9.0) * every + 0.1 * exp(-max(side, 0.0) / 9.0) * built);
      light += ${rgb(0xfff0dc)} * on * exp(-max(wide, 0.0) / 14.0) * mix(0.3, 0.75, smoothstep(60.0, 0.0, abs(strip.x)));
      light += mix(${rgb(0xff8ac0)}, ${rgb(0x7ab8ff)}, soft2(P / 170.0)) * 0.12 * exp(-abs(strip.x) / 130.0) * on * step(700.0, P.y);
      float spark = pow(h2(floor(P / 23.0)), 9.0) * 5.0; spark = mix(spark, mix(pow(h2(floor(P / 92.0)), 4.0) * 1.6, 0.5, smoothstep(40.0, 130.0, px)), smoothstep(9.0, 28.0, px)) * smoothstep(0.6, 4.0, px);
      light += lamp * spark * built * 0.3 * on * (0.5 + 0.8 * cover); if (what >= 0.55) light += ${rgb(0xe4ecff)} * near * built * (1.0 - own) * 0.07 * on;
      light += ${rgb(0xffdcb0)} * own * on * (0.07 + 0.3 * pow(soft2(P * 0.05 + 2.0), 4.0));
      light += ${rgb(0xffd8a0)} * edge(garden, 4.0) * 0.28 * pow(soft2(P * 0.09), 2.0) * on; light *= 1.0 - water; light += water * (${rgb(0x1fb6c0)} * edge(pool, px) * (2.0 + 3.0 * soft2(P * 0.45 + uTime * uCalm * 0.3)) + ${rgb(0xffc880)} * on * 5.0 * edge(lake, px) * pow(soft2(vec2(atan(vEye.x, vEye.z) * 34.0, 3.0)), 3.0) * (0.55 + 0.45 * soft2(vec2(P.x + P.y, P.y - P.x) * 0.7 + uTime * uCalm * 0.4)));
      light *= mix(1.0, 0.1, edge(air - 60.0, 30.0));
      surface = surface + (c * 0.9 + 0.06) * light;
    }
    gl_FragColor = vec4(airOver(surface, vHaze), 1.0); gl_FragDepth = deepAt(1.004);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

let groundMat = null;
/** The one material of the valley floor. It faces up only, so a floor mirror looks through it. */
export function groundMaterial() {
  if (groundMat) return groundMat;
  groundMat = new ShaderMaterial({ uniforms: { ...CITY, tRoads: { value: picture(roadBytes(), MAP.w, MAP.h) }, tTown: { value: fillPicture() } }, vertexShader: GROUND_VERTEX, fragmentShader: GROUND_FRAGMENT });
  groundMat.name = "vegas-ground";
  return groundMat;
}

const RINGS = [0, 30, 70, 130, 220, 360, 560, 860, 1300, 2000, 3000, 4500, 6800, 10000, 15000, 24000];
/**
 * The floor of the valley as a fan around the eye. `field` is [bearing of the middle, half width] in degrees, `eye` the point looked from ([x, y, height]),
 * `from` how near it begins. Returns plain arrays: position (compass axes, metres from the eye), place (the map's x, y) and index.
 */
export function valley(place, eye, [middle, half], { from = 12, step = 7 } = {}) {
  const position = []; const spot = []; const away = []; const index = []; const rings = [from, ...RINGS.filter((r) => r > from * 1.2)]; const n = Math.max(3, Math.ceil((half * 2) / step));
  for (const r of rings) for (let k = 0; k <= n; k += 1) {
    const a = (middle - half + (k / n) * half * 2) * RAD; const x = eye[0] + Math.sin(a) * r; const y = eye[1] + Math.cos(a) * r;
    const near = Math.min(1, Math.max(0, (r - 60) / 240)); const h = place.ground * (1 - near) + (near ? groundAt(x, y) * near : 0);
    position.push(Math.sin(a) * r, h - 0.4 - eye[2], -Math.cos(a) * r); spot.push(x, y); away.push(r);
  }
  for (let r = 0; r + 1 < rings.length; r += 1) for (let k = 0; k < n; k += 1) { const i = r * (n + 1) + k; index.push(i, i + 1, i + n + 2, i, i + n + 2, i + n + 1); }
  return { position, place: spot, away, index };
}

// ─── Mountains ─────────────────────────────────────────────────────────────

/** Bare rock. Cells are the bearing in degrees and the height above the plain (0 to 1); amount is the layer, `at` how much snow lies at the top, `param` how red the rock is. */
addSkin("ridge", `
      // Spurs and gullies that lean and fork on their way down, finer toward the foot.
      float lean = cell.x + (soft2(vec2(cell.x * 0.7, cell.y * 1.3 + amount * 5.0)) - 0.5) * 2.4 + cell.y * (soft2(vec2(cell.x * 0.35, amount)) - 0.5) * 3.0;
      float fold = 0.55 * soft2(vec2(lean * 0.9 + amount * 31.0, cell.y * 2.2)) + 0.3 * soft2(vec2(lean * 2.3, cell.y * 3.6 + amount * 7.0)) + 0.15 * soft2(vec2(lean * 5.0 + cell.y * 4.0, cell.y * 7.0));
      vec3 out3 = normalize(vec3(V.x, 0.0, V.z)), across = vec3(-out3.z, 0.0, out3.x);
      vec3 M = normalize(out3 * 0.8 + across * (fold - 0.5) * 2.6 + vec3(0.0, 0.5, 0.0));
      float lay = smoothstep(0.35, 0.65, fract(cell.y * 4.0 + fold * 0.6));
      vec3 rock = mix(paint, mix(vec3(0.42, 0.13, 0.07), vec3(0.62, 0.42, 0.28), lay), param * smoothstep(0.25, 0.5, cell.y) * (1.0 - smoothstep(0.72, 0.86, cell.y)));
      rock = mix(rock, vec3(0.82, 0.86, 0.92), at * smoothstep(0.35, 0.9, cell.y + (fold - 0.5) * 0.9)) * (0.68 + 0.6 * fold);
      surface = rock * (uSkyLight * 0.9 + uGroundLight * 0.3 + uSunLight * max(dot(M, uSunAt), 0.0)) * mix(0.75, 1.0, cell.y);`);

const bump = (v, middle, half) => { const d = Math.abs(((v - middle + 540) % 360) - 180) / half; return d < 1 ? (1 - d * d) ** 2 : 0; };
/** Where the layers stand, far enough apart to keep their order, and how much air lies before each. */
const LAYERS = [[25000, 0.36], [30000, 0.5], [36000, 0.64]];
/** The three ranges round the valley, from the standpoint `stand` of data.js, over `field` [middle, half width]. `step` is degrees between corners. */
export function mountains(p, stand, eye, [middle, half], step = 1) {
  const n = Math.ceil((half * 2) / step);
  LAYERS.forEach(([far, haze], layer) => {
    p.place({ haze, key: `ridge_${layer}` }, () => {
      const s = p.solid;
      for (let k = 0; k <= n; k += 1) {
        const b = middle - half + (k / n) * half * 2; const top = Math.tan(ridgeAt(stand, layer, b, eye) * RAD) * far; const a = b * RAD;
        const snow = layer === 2 ? Math.max(bump(b, 295, 16), bump(b, 354, 26) * 0.7) : layer === 1 ? bump(b, 296, 9) * 0.25 : 0; const red = layer === 1 ? bump(b, 277, 15) * 0.9 : 0;
        const dark = bump(b, 155, 42); const paint = layer === 0 ? (dark > 0.2 ? 0x5e5048 : 0x8d7259) : layer === 1 ? (dark > 0.2 ? 0x645a54 : 0x988a7c) : 0x8c8a8c;
        const coat = p._coat({ color: paint }); coat.skin = [ridgeKind(p), layer, snow, red];
        for (const share of [0, 1]) p._vertex(coat, Math.sin(a) * far, share ? top : -far * 0.02, -Math.cos(a) * far, -Math.sin(a), 0, Math.cos(a), b, share);
        if (k) { const i = s.position.length / 3 - 4; s.index.push(i, i + 2, i + 3, i, i + 3, i + 1); }
      }
    });
  });
}
const ridgeKind = (p) => p._coat({ skin: "ridge" }).skin[0];

// ─── The ordinary city ─────────────────────────────────────────────────────

const PLAIN = [0xcbb898, 0xd9cdb8, 0xbfae94, 0xc9a888, 0xb4aca2, 0xdcd2c0];
/** The cells of FILL inside `inField(x, y, d)`, as low blocks: each {x, y, w, d, h, distance, turn}. The tallest from here come first. */
export function lowBlocks(eye, inField, reach) {
  const out = []; const { cell, x0, y0, nx, ny } = FILL;
  for (let row = 0; row < ny; row += 1) for (let col = 0; col < nx; col += 1) {
    const cx = x0 + (col + 0.5) * cell; const cy = y0 + (ny - row - 0.5) * cell; const far = Math.hypot(cx - eye[0], cy - eye[1]);
    if (far > reach || !inField(cx, cy, 150)) continue;
    const { cover, height } = fillAt(col, row); if (cover < 0.05) continue;
    const n = height > 6 ? 2 : 3; const size = Math.sqrt((cover * cell * cell) / n);
    for (let i = 0; i < n; i += 1) {
      const r = (k) => hash2(col * 7 + i, row * 5 + k, 19); const w = Math.min(120, size * (0.7 + r(1) * 0.7)); const d = Math.min(110, size * (0.6 + r(2) * 0.6)); const x = cx + (r(3) - 0.5) * (cell - w); const y = cy + (r(4) - 0.5) * (cell - d);
      const distance = Math.hypot(x - eye[0], y - eye[1]); const half = Math.max(w, d) / 2;
      if (distance < half * 1.5 + 90 || offRoad(x, y) < half + 6 || taken(x, y, half)) continue;
      out.push({ x, y, w, d, h: height * (0.75 + r(5) * 0.7), distance, seed: r(6), color: PLAIN[Math.floor(r(7) * PLAIN.length)] });
    }
  }
  return out.sort((a, b) => b.h / b.distance - a.h / a.distance);
}
const REACH = BUILDINGS.map((b) => { let r = 0; for (let i = 0; i < b.outline.length; i += 2) r = Math.max(r, Math.hypot(b.outline[i], b.outline[i + 1])); return r; });
const taken = (x, y, half) => BUILDINGS.some((b, i) => Math.hypot(b.x - x, b.y - y) < REACH[i] * 0.85 + half);
export function drawBlock(p, { w, d, h, seed, color }) { p.extrude(rectOutline(w, d), 0, h, { color, skin: h > 7 ? "punched" : "wall", bay: 6, storey: 3.6, lit: 0.3, flood: seed > 0.6 ? [0xffd8a8, 0.3] : null, roof: seed > 0.5 ? 0xd8d2c6 : 0xa89c8c }); }

/** The palms down the middle and along both sides of the Boulevard, from `near` to `reach` metres away. */
export function palms(p, eye, inField, near, reach) {
  const { line, width } = ROADS[0]; let run = 0;
  for (let i = 2; i < line.length; i += 2) {
    const [ax, ay, bx, by] = line.slice(i - 2, i + 2); const l = Math.hypot(bx - ax, by - ay); const [ux, uy] = [(bx - ax) / l, (by - ay) / l];
    for (let s = 12; s < l; s += 24) for (const side of [0, -1, 1]) {
      const r = hash2(Math.round(ax + s), side + 1, 23); const o = side * (width / 2 + 3); const x = ax + ux * (s + r * 8) + uy * o; const y = ay + uy * (s + r * 8) - ux * o; const far = Math.hypot(x - eye[0], y - eye[1]); run += 1;
      // The middle is planted from Russell Road north; the sides stand thinner.
      if (far < near || far > reach || y < -900 || (side && run % 2) || !inField(x, y, 4)) continue;
      const h = 9 + r * 4; const lean = (r - 0.5) * 1.2;
      p.place({ haze: hazeAt(far), at: [x - eye[0], groundAt(x, y) - eye[2] - 0.4, eye[1] - y] }, () => {
        p.bar([0, 0, 0], [lean, h, 0], 0.55, { color: 0x8c7860 }, 0.38);
        for (let k = 0; k < 7; k += 1) { const a = ((k + r) / 7) * Math.PI * 2; const c = Math.cos(a); const d = Math.sin(a); const n = 2.9 + 0.7 * hash2(run, k, 3); p.quad([[lean, h, 0], [lean + c * n * 0.6 - d * 0.7, h + 0.7, d * n * 0.6 + c * 0.7], [lean + c * n, h - 1.5, d * n], [lean + c * n * 0.6 + d * 0.7, h + 0.5, d * n * 0.6 - c * 0.7]], { color: k % 2 ? 0x5d7c3a : 0x6f8c48 }); }
      });
    }
  }
}

// ─── Lamps and traffic ─────────────────────────────────────────────────────

/** Street lamps and lit porches over the plain, `count` of them, most where the city is densest. A lamp keeps its own place, whoever looks. */
export function carpet(p, eye, inField, count, reach) {
  const spots = []; const { cell, x0, y0, nx, ny } = FILL;
  for (let row = 0; row < ny; row += 1) for (let col = 0; col < nx; col += 1) {
    const cx = x0 + (col + 0.5) * cell; const cy = y0 + (ny - row - 0.5) * cell; const far = Math.hypot(cx - eye[0], cy - eye[1]);
    if (far > reach || !inField(cx, cy, 100)) continue;
    const { cover } = fillAt(col, row); if (cover) spots.push([cx, cy, cover * Math.min(1, 1500 / far + 0.25)]);
  }
  const whole = spots.reduce((s, q) => s + q[2], 0) || 1; let owed = 0;
  spots.forEach(([cx, cy, share], i) => {
    for (owed += (share / whole) * count; owed >= 1; owed -= 1) {
      const r = (k) => hash2(Math.round(cx) + k * 3, Math.round(cy) + i % 5 + Math.floor(owed * 17), 7 + k); const x = cx + (r(1) - 0.5) * cell; const y = cy + (r(2) - 0.5) * cell; const far = Math.hypot(x - eye[0], y - eye[1]);
      if (far < 80) continue;
      p.place({ haze: hazeAt(far), seed: 0.5 }, () => p.light([x - eye[0], groundAt(x, y) + 8 - eye[2], eye[1] - y], { size: 4, px: 1.15, color: r(3) < 0.2 ? 0xffb35c : r(3) < 0.6 ? 0xffe0b4 : 0xeaf1ff, alpha: 0.28 + 0.5 * r(4) ** 2, at_: 0.08 + r(5) * 0.45, phase: r(6) }));
    }
  });
}

/** How much air lies between, 0 to 1: a clear winter's day, on which the Strat is a little blue from Mandalay Bay and Mount Charleston still sharp. */
export const hazeAt = (metres) => 1 - Math.exp(-metres / 13000);

/** Lamps along the big roads and cars on them: white coming, red going. `share` 1 is a medium picture's worth. */
export function traffic(p, eye, inField, share) {
  const rows = [["Las Vegas Boulevard", 4200, [9.5, 13.5], 9, 4], ["I-15", 7000, [9, 17, 24], 27, 3], ["I-215", 6000, [10], 27, 2], ["Tropicana Avenue", 4000, [7], 14, 2], ["Flamingo Road", 3500, [7], 14, 2], ["Russell Road", 3500, [7], 14, 1.5], ["Koval Lane", 2500, [5], 14, 1.5], ["Paradise Road", 4000, [6], 14, 1.5], ["Dean Martin Drive", 3000, [5], 13, 1.5], ["Frank Sinatra Drive", 2500, [5], 13, 1.5], ["Fremont Street", 2500, [5], 12, 2], ["US 95 / I-11", 4000, [9, 17], 24, 3]];
  for (const [name, reach, lanes, speed, many] of rows) {
    const { line, width } = ROADS.find((r) => r.name === name); let run = 0;
    for (let i = 2; i < line.length; i += 2) {
      const [ax, ay, bx, by] = line.slice(i - 2, i + 2); const l = Math.hypot(bx - ax, by - ay); const [ux, uy] = [(bx - ax) / l, (by - ay) / l]; const parts = Math.max(1, Math.round(l / 320));
      for (let k = 0; k < parts; k += 1) {
        const at = (s, o) => { const x = ax + ux * s + uy * o; const y = ay + uy * s - ux * o; return [x - eye[0], groundAt(x, y) + 1 - eye[2], eye[1] - y]; };
        const [s0, s1] = [(k / parts) * l, ((k + 1) / parts) * l]; const mx = ax + (ux * (s0 + s1)) / 2; const my = ay + (uy * (s0 + s1)) / 2; const far = Math.hypot(mx - eye[0], my - eye[1]); run += 1;
        if (far > reach || !inField(mx, my, l / parts / 2)) continue;
        const thin = Math.min(1, 1.4 - far / reach) * share; const t = Math.min(s1, Math.max(s0, (eye[0] - ax) * ux + (eye[1] - ay) * uy)); const close = Math.min(1, Math.hypot(ax + ux * t - eye[0], ay + uy * t - eye[1]) / 160);
        p.place({ haze: hazeAt(far), seed: 0.5 }, () => {
          // Right-hand traffic: +1 runs the way the road is drawn, on its right side.
          for (const way of [1, -1]) {
            const toward = (ux * (eye[0] - mx) + uy * (eye[1] - my)) * way > 0; const n = Math.max(1, Math.round(many * thin)); const speedy = speed * (0.9 + 0.2 * hash2(run, way + 2, 3)); const period = (s1 - s0) / speedy;
            for (let c = 0; c < n; c += 1) {
              const lane = lanes[(c + run) % lanes.length] * way; const phase = (c + 0.7 * hash2(run, c * 2 + way, 5)) / n; const [a, b] = way > 0 ? [at(s0, lane), at(s1, lane)] : [at(s1, lane), at(s0, lane)];
              p.mover(a, b, toward ? { size: 1.9 * close, px: 1.35, color: 0xfff6e6, alpha: 0.95, at_: 0.12, period, phase } : { size: 1.4 * close, px: 1.2, color: 0xff2f22, alpha: 0.8, at_: 0.12, period, phase });
            }
          }
          if (far < reach * 0.8) for (const s of name === "I-15" ? [0] : [-1, 1]) for (let q = s0; q < s1; q += Math.max(45, far * 0.05) / Math.max(0.5, share)) { const a = at(q, s * (width / 2 + 1)); a[1] += 9; if (Math.hypot(a[0], a[2]) > 70) p.light(a, { size: 3.4, px: 1.25, color: 0xfff0dc, alpha: 0.6, at_: 0.06 + 0.1 * hash2(run, s, 9) }); }
        });
      }
    }
  }
}

