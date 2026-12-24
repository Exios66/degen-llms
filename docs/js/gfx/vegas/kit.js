/**
 * The builder and the two materials for the real Las Vegas skyline.
 *
 * Everything is modelled in REAL METRES around a building's own x, y and ground: +X is east, +Y is up and
 * -Z is north, so an outline pair [x, y] of data.js stands at (x, height, -y). The caller scales and places:
 *
 *   const p = new CityBuilder("view");
 *   p.place({ at, scale, haze, seed }, () => drawBuilding(p, b, detail));   // for each building
 *   scene.add(p.group3D());   // or hand p.finish() to instanceProp like any other prop
 *
 * To turn the map into a room whose -Z axis looks along the compass bearing B, turn the group by +B about Y.
 * A whole view of the town, ready for a room, comes from cityView in ./view.js.
 * The whole city is two draw calls: walls (one lit, never fogged material) and lights (one additive material).
 * All that moves or switches does so in the shaders, on SHARED.uTime (held by uCalm) and SHARED.uWindows, the
 * share of the evening's lights that are on (0 at noon, 1 at night). Every room, sign and lamp has its own
 * point on that scale, so dusk lights the town bit by bit and dawn puts it out the same way.
 *
 * `detail` is 2 near (10 degrees of view or more), 1 middle, 0 far (under about 2 degrees).
 */
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, Euler, Group, LatheGeometry, Matrix3, Matrix4, Mesh,
  Quaternion, ShaderMaterial, Shape, ShapeGeometry, SphereGeometry, Vector2, Vector3,
} from "../../../vendor/three.bundle.js";
import { HALO_SCALE, SHARED, SKY, hash2, hashString, seeded } from "../kit.js";

const RAD = Math.PI / 180;

// ─── Light of the hour ─────────────────────────────────────────────────────

/** What lights the town. The renderer sets these per hour (see `lightCity`); sky and haze follow the dome by themselves. */
export const CITY = {
  uTime: SHARED.uTime, uCalm: SHARED.uCalm, uWindows: SHARED.uWindows, uScale: HALO_SCALE,
  uTop: SKY.uTop, uMid: SKY.uMid, uLow: SKY.uLow,
  /** Direction to the sun (or the moon) in the room's axes, and the light that comes from it, the sky and the ground. */
  uSunAt: { value: new Vector3(-0.5, 0.7, 0.5).normalize() },
  uSunLight: { value: new Color(0xfff0d8) }, uSkyLight: { value: new Color(0x9ab8e0) }, uGroundLight: { value: new Color(0x8a7458) },
  /** What far things fade into, the glow in that air on the sun's side, and how much of it there is (0 clear). ./hours.js sets them by the hour. */
  uHaze: { value: new Color(0x9cbcd8) }, uGlowAir: { value: new Color(0x000000) }, uAir: { value: 0.85 },
};

/**
 * Depth of the town. It reaches from a room's edge to mountains 40 km off, far past any room's camera, so depth is written by hand: true up to 60 units,
 * then squeezed so that everything lies between 60 and 230 units, in order. Room furniture within 60 units is always in front, the sky dome always
 * behind. Vertices give `vDeep`; `bias` a little under 1 lifts signs and light lines off their wall.
 */
export const DEPTH_VERTEX = `varying vec2 vDeep;
  // Clips behind the eye only: the camera's far plane is much nearer than the mountains.
  vec4 deep(vec4 view) { vec4 c = projectionMatrix * view; vDeep = vec2(dot(vec3(projectionMatrix[0][2], projectionMatrix[1][2], projectionMatrix[2][2]), view.xyz), projectionMatrix[3][2]); c.z = c.w - 0.1; return c; }`;
export const DEPTH_FRAGMENT = `varying vec2 vDeep;
  float deepAt(float bias) { float w = 1.0 / gl_FragCoord.w, d = w * bias; float r = d < 60.0 ? 1.0 / d : max(0.0166667 - 0.001313 * log2(d / 60.0), 0.0043); return clamp(0.5 + 0.5 * (vDeep.x / w + vDeep.y * r), 0.0, 1.0); }`;
/** `airOver(c, haze)`: a colour seen through that much air. Expects `vEye`, the way from the surface to the eye. */
export const AIR_GLSL = `uniform vec3 uHaze, uGlowAir, uSunAt; uniform float uAir;
  vec3 airOver(vec3 c, float haze) {
    float side = dot(normalize(-vEye.xz + 1e-4), normalize(uSunAt.xz + 1e-4)) * 0.5 + 0.5;
    return mix(c, uHaze + uGlowAir * pow(max(side, 0.0), 6.0), haze * uAir);
  }`;

/**
 * The light on the town at dawn, noon, dusk and night: `from` is [compass bearing, height] of the sun or moon in degrees.
 * Late December: the sun rises at 119 degrees, stands 30 degrees high in the south at noon and sets at 241.
 */
export const CITY_HOURS = [
  { from: [126, 9], sun: 0xffb878, power: 1.7, sky: 0x7f8fc4, fill: 0.62, ground: 0x7a5a50 },
  { from: [196, 34], sun: 0xfff1da, power: 2.0, sky: 0x9cbdea, fill: 0.85, ground: 0x9c8264 },
  { from: [238, 7], sun: 0xff8a4c, power: 1.1, sky: 0x6a6cb4, fill: 0.42, ground: 0x5a3a4a },
  { from: [120, 50], sun: 0x8ea2ff, power: 0.07, sky: 0x2c3268, fill: 0.16, ground: 0x3a2430 },
];

/** A direction in the axes of a room whose -Z looks along `bearing`, from a compass direction and a height, in degrees. */
export function compass(azimuth, height, bearing = 0, out = new Vector3()) {
  const a = (azimuth - bearing) * RAD; const h = height * RAD;
  return out.set(Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h));
}

/** Sets the town's light at once from one of CITY_HOURS (or a record like them), for a room that looks along `bearing`. */
export function lightCity(hour, bearing = 0) {
  compass(hour.from[0], hour.from[1], bearing, CITY.uSunAt.value);
  CITY.uSunLight.value.set(hour.sun).multiplyScalar(hour.power);
  CITY.uSkyLight.value.set(hour.sky).multiplyScalar(hour.fill);
  CITY.uGroundLight.value.set(hour.ground).multiplyScalar(hour.fill * 0.8);
}

// ─── Skins ─────────────────────────────────────────────────────────────────

/**
 * What a wall is made of. `amount`, `at` and `param` mean something else for each:
 *   wall      plain                              punched  separate windows      ribbon  bands of glass
 *   glass     a curtain wall in its own colour   mirror   dark glass            fins    upright strips of windows
 *             for these `amount` (opts.lit) is the share of rooms with a light on at night, `at_` how pale the frames between the panes
 *             are (0 the wall's own colour, 1 white), and `param` hides the upright joints (0 a grid, 1 plain bands)
 *   sign      shines in `lamp` from the moment `at`; `param` 0 steady to 1 bulbs that shimmer
 *   line      a light line along cell x (metres); `param` is the speed of the pulses that run along it, 0 for steady
 *   screen    a moving LED picture; `param` 0 slow colour sweep, 1 video, 2 bands that climb, 3 plain `lamp`
 *   lit       a lit lobby or glazed hall: glass by day, evenly bright after dark
 * More can be added with `addSkin` before the first city is built.
 */
const SKINS = { wall: 0, punched: 1, ribbon: 2, glass: 3, mirror: 4, fins: 5, sign: 6, line: 7, screen: 8, lit: 9 };
const EXTRA = [];

/**
 * A skin of your own, in GLSL. It may read: cell (vec3: along, up, both in bays and storeys, or whatever the geometry gave; z the building's
 * seed 0..1), paint (the wall's colour), lamp, amount, at, param, night (0..1), now (seconds), N, V (to the eye), R (mirrored view),
 * and call turnOn(at), h2(vec2), skyAhead(dir). It must set `surface` (reflected daylight; `day` is the light on the wall)
 * and may add to `light` (its own light).
 */
export function addSkin(name, glsl) {
  if (name in SKINS) return;
  if (wallMat) throw new Error(`vegas: skin "${name}" came after the first city was built`);
  SKINS[name] = 10 + EXTRA.length;
  EXTRA.push(glsl);
}

const WALL_VERTEX = `attribute vec4 paint, lampCol, floodCol, skin; attribute vec3 cell;
  varying vec3 vN, vEye, vPaint, vCell; varying vec4 vLamp, vFlood, vSkin; varying float vHaze;
  ${DEPTH_VERTEX}
  void main() {
    vec4 p = vec4(position, 1.0); vec3 n = normal;
    #ifdef USE_INSTANCING
      p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
    #endif
    p = modelMatrix * p; vN = mat3(modelMatrix) * n; vEye = cameraPosition - p.xyz;
    // Colours travel as square roots, so that eight bits are enough in the dark.
    vPaint = paint.rgb * paint.rgb; vHaze = paint.a; vLamp = vec4(lampCol.rgb * lampCol.rgb, lampCol.a); vFlood = vec4(floodCol.rgb * floodCol.rgb, floodCol.a);
    vCell = cell; vSkin = skin;
    gl_Position = deep(viewMatrix * p);
  }`;

const wallFragment = () => `uniform float uTime, uCalm, uWindows; uniform vec3 uTop, uMid, uLow, uSunLight, uSkyLight, uGroundLight;
  varying vec3 vN, vEye, vPaint, vCell; varying vec4 vLamp, vFlood, vSkin; varying float vHaze;
  ${DEPTH_FRAGMENT}
  ${AIR_GLSL}
  float night, now, seed;
  float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float soft2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  float turnOn(float at) { return smoothstep(at, at + 0.07, night); }
  vec3 hue(float t) { return clamp(abs(fract(t + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }
  vec3 skyAhead(vec3 d) {
    vec3 c = mix(uLow, uMid, smoothstep(-0.04, 0.1, d.y)); c = mix(c, uTop, smoothstep(0.06, 0.55, d.y));
    return mix(uGroundLight * 0.42, c, smoothstep(-0.1, 0.02, d.y));
  }
  // One room: whether its light is on, and which lamp it is. A few come and go through the night.
  vec2 roomAt(vec2 g, float share) {
    vec2 id = floor(g) + floor(seed * vec2(613.0, 379.0)); float a = h2(id), b = h2(id + 19.7);
    a = fract(a + step(0.86, b) * h2(vec2(floor(now / 40.0 + b * 60.0), b * 91.0)));
    float when = 0.04 + 0.7 * mix(h2(id + 7.3), seed, 0.35);
    return vec2(step(a, share) * smoothstep(when, when + 0.07, night), h2(id + 41.1));
  }
  void main() {
    vec3 N = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), V = normalize(vEye), R = reflect(-V, N);
    vec3 cell = vCell, paint = vPaint, lamp = vLamp.rgb; float kind = floor(vSkin.x + 0.5), amount = vSkin.y, at = vSkin.z, param = vSkin.w;
    night = min(uWindows, 1.0); now = uTime * (1.0 - uCalm); seed = cell.z;
    vec3 day = mix(uGroundLight, uSkyLight, 0.5 + 0.5 * N.y) + uSunLight * max(dot(N, uSunAt), 0.0);
    vec3 surface = paint * day, light = vec3(0.0);
    float glint = max(dot(R, uSunAt), 0.0);
    if (kind < 0.5) {
    } else if (kind < 5.5) {
      vec2 g = cell.xy, wide = fwidth(g), edge = wide * 0.75 + 0.001, f = fract(g);
      vec4 r = kind < 1.5 ? vec4(0.2, 0.2, 0.8, 0.78) : kind < 2.5 ? vec4(-1.0, 0.24, 2.0, 0.82) : kind > 4.5 ? vec4(0.26, -1.0, 0.74, 2.0) : vec4(0.05, 0.1, 0.95, 0.94);
      vec2 inside = smoothstep(r.xy - edge, r.xy + edge, f) * (1.0 - smoothstep(r.zw - edge, r.zw + edge, f));
      float cover = (min(r.z, 1.0) - max(r.x, 0.0)) * (min(r.w, 1.0) - max(r.y, 0.0));
      vec2 thin = smoothstep(0.35, 0.8, wide); vec2 mean = min(r.zw, 1.0) - max(r.xy, 0.0);
      float pane = mix(mix(inside.x, mean.x, thin.x), 1.0, param) * mix(inside.y, mean.y, thin.y);
      surface = mix(paint, vec3(max(paint.r, max(paint.g, paint.b)) * 0.3 + 0.55), at) * day;
      if (abs(N.y) > 0.8) pane = 0.0;
      float jitter = h2(floor(g) + 3.1);
      vec3 sky = skyAhead(R); vec3 glass;
      if (kind < 2.5 || kind > 4.5) glass = paint * day * 0.16 + sky * (0.24 + 0.2 * jitter) + uSunLight * pow(glint, 40.0) * 0.6;
      else {
        float level = dot(sky, vec3(0.3, 0.5, 0.2)); vec3 toned = mix(vec3(level), sky, kind < 3.5 ? 0.45 : 0.8);
        glass = kind < 3.5
          ? paint * (toned * (0.85 + 0.3 * jitter) + day * 0.36 + uSunLight * (pow(glint, 60.0) * 5.0 + pow(glint, 7.0) * 0.36))
          : paint * day * 0.35 + toned * (0.2 + 0.1 * jitter) + uSunLight * pow(glint, 60.0) * 1.4;
      }
      surface = mix(surface, glass, pane);
      // Rooms too small to tell apart gather into clusters, so a far tower still sparkles instead of glowing evenly.
      float level = log2(max(max(wide.x, wide.y) * 1.5, 1.0)), whole = floor(level); vec2 g0 = g / exp2(whole);
      vec2 one = roomAt(g0, amount), two = roomAt(g0 * 0.5, amount); float k = level - whole;
      float on = mix(one.x, two.x, k), tone = one.y;
      vec3 warm = tone < 0.55 ? lamp : tone < 0.86 ? lamp * vec3(1.0, 0.72, 0.42) : mix(lamp, vec3(0.7, 0.85, 1.0), 0.75);
      // Close to, somebody has half drawn the curtains.
      float drawn = smoothstep(-0.02, 0.02, f.x - 0.3 - 0.5 * h2(floor(g) + 5.7)); float cloth = mix(1.0, mix(1.3, 0.5, drawn), 1.0 - smoothstep(0.04, 0.16, max(wide.x, wide.y)));
      light += pane * cloth * on * warm * (0.2 + 0.75 * fract(tone * 7.7) * fract(tone * 7.7)) * (0.75 + 0.4 * f.y);
      // Behind the curtains and in the corridors there is always a little.
      light += pane * lamp * night * 0.02;
    } else if (kind < 6.5) {
      float shimmer = param > 0.0 ? 1.0 - param * 0.5 * step(0.6, h2(floor(cell.xy) + floor(now * 7.0))) : 1.0;
      float on = turnOn(at); surface *= 1.0 - 0.85 * on; light += lamp * amount * on * shimmer;
    } else if (kind < 7.5) {
      float on = turnOn(at); float run = param == 0.0 ? 1.0 : 0.45 + 0.75 * pow(0.5 + 0.5 * sin(cell.x * 0.06 - now * param + cell.y), 3.0);
      surface *= 1.0 - 0.85 * on; light += lamp * amount * on * run;
    } else if (kind < 8.5) {
      float on = max(turnOn(at), 0.22); vec3 c;
      if (param < 0.5) c = mix(lamp, 0.25 + 0.75 * hue(cell.x * 0.004 + cell.y * 0.011 + now * 0.03 + seed), 0.65) * (0.7 + 0.3 * sin(cell.y * 0.5 - now * 1.2));
      else if (param < 1.5) {
        float show = floor(now / 8.0 + seed * 5.0), k = fract(now / 8.0 + seed * 5.0); vec2 q = cell.xy * 0.22;
        c = (0.2 + 0.8 * hue(h2(vec2(show, seed)) + 0.35 * soft2(q + show * 7.0 + now * 0.25))) * (0.35 + 0.95 * soft2(q * 1.7 - now * 0.4 + show * 3.0));
        c *= smoothstep(0.0, 0.05, k) * (0.8 + 0.2 * step(0.5, fract(cell.x * 0.25 + soft2(q) * 2.0)));
      } else if (param < 2.5) c = lamp * (0.25 + 0.95 * smoothstep(0.35, 0.65, fract(cell.y * 0.05 - now * 0.14 + 0.08 * sin(cell.x * 0.1))));
      else c = lamp;
      surface = paint * day * 0.4; light += c * amount * on * (1.0 - 0.35 * night);
    } else if (kind < 9.5) {
      vec2 f = fract(cell.xy), wide = fwidth(cell.xy); float pane = smoothstep(0.05, 0.05 + wide.x, f.x) * (1.0 - smoothstep(0.95 - wide.x, 0.95, f.x)) * (1.0 - smoothstep(0.84, 0.84 + wide.y, f.y));
      pane = mix(pane, 0.76, smoothstep(0.3, 0.8, max(wide.x, wide.y))) * (1.0 - step(0.8, abs(N.y)));
      surface = mix(paint * day, paint * day * 0.3 + skyAhead(R) * 0.3, pane); vec2 id = floor(cell.xy);
      light += pane * lamp * amount * turnOn(at + 0.25 * h2(floor(cell.xy * 0.5) + seed * 97.0)) * (0.3 + 0.45 * h2(id)) * (0.5 + 0.75 * f.y);
    }${EXTRA.map((glsl, i) => ` else if (kind < ${10 + i}.5) {\n${glsl}\n}`).join("")}
    // Floodlights at the foot of the wall, and what the street throws up.
    float up = max(cell.y, 0.0);
    // The floodlights stand low and to one side of whoever looks, so that round things stay round.
    vec3 from = normalize(V + 0.9 * vec3(V.z, -0.45, -V.x));
    light += vPaint * vFlood.rgb * vFlood.a * 1.6 * turnOn(0.3 + 0.3 * seed) * (0.35 + 0.65 * exp(-up * 0.07)) * (0.3 + 0.9 * max(dot(N, from), 0.0));
    light += vPaint * vec3(1.0, 0.62, 0.36) * night * (0.05 + 0.32 * exp(-up * 0.4));
    vec3 c = airOver(surface, vHaze) + light * (1.0 - 0.6 * vHaze);
    gl_FragDepth = deepAt(kind > 5.5 && kind < 8.5 ? 0.998 : 1.0);
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/** Lamps, beams and things that move by night: one additive mesh of quads that turn to the eye. */
const LIGHT_VERTEX = `attribute vec3 to, tint; attribute vec4 mode; attribute vec4 span;
  uniform float uTime, uCalm, uWindows, uScale; varying vec3 vC; varying vec3 vQ;
  ${DEPTH_VERTEX}
  void main() {
    // mode: kind (0 lamp, 1 beam, 2 mover), at, blink, phase. span: corner x, y, size, and the smallest size in dots (a beam: the size at its far end).
    float now = uTime * (1.0 - uCalm), night = min(uWindows, 1.0);
    mat4 m = modelMatrix;
    #ifdef USE_INSTANCING
      m = modelMatrix * instanceMatrix;
    #endif
    float s = length(m[0].xyz); vec4 a = m * vec4(position, 1.0); float on = mode.y < 0.0 ? 1.0 : smoothstep(mode.y, mode.y + 0.07, night);
    vec4 view; float size = span.z * s; vQ = vec3(span.xy, 0.0);
    if (mode.x > 0.5 && mode.x < 1.5) {
      vec4 b = viewMatrix * (m * vec4(to, 1.0)); a = viewMatrix * a; vec3 along = b.xyz - a.xyz; vec3 mid = span.y < 0.0 ? a.xyz : b.xyz;
      vec3 across = normalize(cross(along, mid)); size = (span.y < 0.0 ? span.z : span.w) * s;
      view = vec4(mid + across * span.x * size, 1.0); vQ = vec3(span.x, span.y * 0.5 + 0.5, 1.0);
    } else {
      if (mode.x > 1.5) {
        float k = fract(now * abs(mode.z) + mode.w); a = m * vec4(mix(position, to, k), 1.0); on *= smoothstep(0.0, 0.03, k) * smoothstep(1.0, 0.97, k);
      } else if (mode.z > 0.0 && mode.z < 10.0) on *= 0.12 + 0.88 * pow(0.5 + 0.5 * sin(now * 6.2832 * mode.z + mode.w * 6.2832), 3.0) * (1.0 - uCalm) + 0.6 * uCalm;
      else if (mode.z >= 10.0) on *= 0.55 + 0.45 * sin(now * (mode.z - 9.0) + mode.w * 40.0);
      view = viewMatrix * a; float dots = size * uScale * projectionMatrix[1][1] / max(0.1, -view.z);
      size *= max(1.0, span.w / max(dots, 1e-4)); view.xy += span.xy * size;
    }
    vC = tint * on; gl_Position = deep(view);
  }`;
const LIGHT_FRAGMENT = `varying vec3 vC, vQ;
  ${DEPTH_FRAGMENT}
  void main() {
    float g;
    if (vQ.z > 0.5) { float k = 1.0 - vQ.x * vQ.x; g = k * k * pow(1.0 - vQ.y, 1.6) * smoothstep(0.0, 0.01, vQ.y); }
    else { float d = length(vQ.xy); g = pow(max(0.0, 1.0 - d), 2.4) + 0.9 * smoothstep(0.34, 0.12, d); }
    gl_FragColor = vec4(vC * g, 1.0); gl_FragDepth = deepAt(0.99);
  }`;

let wallMat = null;
let lightMat = null;
function materials() {
  if (!wallMat) {
    wallMat = new ShaderMaterial({ uniforms: CITY, vertexShader: WALL_VERTEX, fragmentShader: wallFragment(), side: DoubleSide });
    wallMat.name = "vegas-wall";
    // Same uniform objects in both, so one write moves everything.
    lightMat = new ShaderMaterial({ uniforms: CITY, vertexShader: LIGHT_VERTEX, fragmentShader: LIGHT_FRAGMENT, blending: AdditiveBlending, depthWrite: false, transparent: true, side: DoubleSide });
    lightMat.name = "vegas-light";
  }
  return [wallMat, lightMat];
}

// ─── Outlines ──────────────────────────────────────────────────────────────

/** A building's outline as [x, y] pairs (y north), anticlockwise. */
export function outlineOf({ outline }) {
  const out = [];
  for (let i = 0; i < outline.length; i += 2) out.push([outline[i], outline[i + 1]]);
  return out;
}

/** A rectangle `w` along and `d` across, its long side turned to the compass bearing `along` (90 is east to west). */
export function rectOutline(w, d, cx = 0, cy = 0, along = 90) {
  const a = (90 - along) * RAD; const c = Math.cos(a); const s = Math.sin(a);
  return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]);
}

/** A circle, or an ellipse of half widths `r` and `ry`. */
export function roundOutline(r, n = 16, cx = 0, cy = 0, ry = r) {
  return Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * ry]; });
}

/** The outline moved outwards by `d` metres (inwards if negative), corners kept sharp up to a point. */
export function growOutline(outline, d) {
  const n = outline.length;
  return outline.map(([x, y], i) => {
    const [px, py] = outline[(i + n - 1) % n]; const [qx, qy] = outline[(i + 1) % n];
    const l1 = Math.hypot(x - px, y - py) || 1; const l2 = Math.hypot(qx - x, qy - y) || 1;
    const n1 = [(y - py) / l1, -(x - px) / l1]; const n2 = [(qy - y) / l2, -(qx - x) / l2];
    const k = Math.min(1.8, 1 / Math.max(0.2, (1 + n1[0] * n2[0] + n1[1] * n2[1]) / 2));
    return [x + ((n1[0] + n2[0]) / 2) * d * k, y + ((n1[1] + n2[1]) / 2) * d * k];
  });
}

/** A curve through the corners of an outline, as `n` points at even distances. */
export function smoothOutline(outline, n = 32) {
  const m = outline.length; const dense = []; const steps = Math.max(4, Math.ceil((n * 4) / m));
  for (let i = 0; i < m; i += 1) {
    const [a, b, c, d] = [outline[(i + m - 1) % m], outline[i], outline[(i + 1) % m], outline[(i + 2) % m]];
    for (let k = 0; k < steps; k += 1) { const t = k / steps; dense.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); }
  }
  const len = [0]; for (let i = 1; i <= dense.length; i += 1) { const p = dense[i - 1]; const q = dense[i % dense.length]; len.push(len[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
  return Array.from({ length: n }, (_, i) => {
    const want = (i / n) * len[dense.length]; let k = 1; while (len[k] < want) k += 1;
    const p = dense[k - 1]; const q = dense[k % dense.length]; const t = (want - len[k - 1]) / (len[k] - len[k - 1] || 1); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  });
}

/** Whether a point lies inside an outline. */
export function insideOutline(outline, x, y) {
  let inside = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i, i += 1) {
    const [ax, ay] = outline[i]; const [bx, by] = outline[j];
    if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

/** The walls of an outline: ends, length, middle, and the compass bearing each looks along. */
export function wallsOf(outline) {
  return outline.map(([x, y], i) => {
    const [qx, qy] = outline[(i + 1) % outline.length]; const dx = qx - x; const dy = qy - y; const l = Math.hypot(dx, dy) || 1e-6;
    return { i, a: [x, y], b: [qx, qy], length: l, mid: [(x + qx) / 2, (y + qy) / 2], out: [dy / l, -dx / l], face: (Math.atan2(dy, -dx) / RAD + 360) % 360 };
  });
}

/** The outline shrunk about its centre to a share of its size. */
export function scaleOutline(outline, sx, sy = sx) { return outline.map(([x, y]) => [x * sx, y * sy]); }

// ─── Lettering ─────────────────────────────────────────────────────────────

/** Capitals as strokes on a grid 4 wide and 6 high: each number pair is a point x, y, and each string one stroke of the pen. */
const LETTERS = {
  A: ["002640", "1232"], B: ["00063645443303", "3342413000"], C: ["4536160501103041"], D: ["00062645412000"], E: ["40000646", "0333"], F: ["000646", "0333"],
  G: ["45361605011030414323"], H: ["0006", "4046", "0343"], I: ["2620"], J: ["4641301001"], K: ["0006", "460340"], L: ["060040"], M: ["0006234640"], N: ["00064046"],
  O: ["100105163645413010"], P: ["00063645443303"], Q: ["100105163645413010", "2240"], R: ["00063645443303", "2340"], S: ["453616050413334241301001"], T: ["0646", "2620"],
  U: ["060110304146"], V: ["062046"], W: ["0610233046"], X: ["0046", "0640"], Y: ["062346", "2320"], Z: ["06460040"], "'": ["2624"], "-": ["1333"],
};

/** How wide a word comes out, in units of its letter height. */
export const wordWidth = (text) => [...text.toUpperCase()].reduce((w, c) => w + (c === " " ? 0.45 : c === "I" || c === "'" ? 0.4 : c === "M" || c === "W" ? 1.05 : 0.85), 0);

// ─── The builder ───────────────────────────────────────────────────────────

const tmpColor = new Color();
const tmpV = new Vector3();
const tmpN = new Vector3();
const root8 = (v) => Math.round(Math.sqrt(Math.min(1, Math.max(0, v))) * 255);
/** Windows warm and dim enough to tell apart. */
export const ROOM_LIGHT = 0xffc98a;

function matrixFrom({ at = [0, 0, 0], rot = null, scale = 1 }) {
  const s = Array.isArray(scale) ? scale : [scale, scale, scale];
  return new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...(rot ?? [0, 0, 0]))), new Vector3(...s));
}

/**
 * Shared options of every solid, in metres: `color`, `skin` (see SKINS), `bay` and `storey` for skins with windows, `lit` (share of rooms
 * with a light) or `amount` (strength of a sign), `lamp` the colour of its light, `at_` when that light comes on (0..1, dusk to night), `param`,
 * `flood` [colour, strength] for floodlit walls, `roof` a colour or false.
 */
export class CityBuilder {
  constructor(name = "city") {
    this.name = name;
    this.rand = seeded(name);
    this.haze = 0;
    this.seed = 0.5;
    /** 2 near, 1 middle, 0 far: thin bars, letters and roof plant get simpler by themselves. A landmark's own code sets it from its `detail`. */
    this.detail = 2;
    /** Letters lower than this many metres cannot be read from where the view stands and are drawn as a bar of light. */
    this.readable = 0;
    /** 1 while drawing the outside of something closed, whose far side nobody sees: ./view.js leaves that out. */
    this._closed = 0;
    this._stack = [new Matrix4()];
    this._normals = [new Matrix3()];
    this.solid = { position: [], normal: [], paint: [], lampCol: [], floodCol: [], cell: [], skin: [], closed: [], index: [] };
    this.lamps = { position: [], to: [], tint: [], mode: [], span: [], index: [] };
  }

  get _top() { return this._stack[this._stack.length - 1]; }

  /** Run `fn` inside a transform. `rot` in radians; `turn` is a compass bearing for what was modelled facing south (+Z). */
  group({ turn = null, ...transform }, fn) {
    if (turn != null) transform.rot = [0, (180 - turn) * RAD, 0];
    const m = this._top.clone().multiply(matrixFrom(transform));
    this._stack.push(m); this._normals.push(new Matrix3().getNormalMatrix(m));
    fn(this);
    this._stack.pop(); this._normals.pop();
    return this;
  }

  /** One building of a view: where it stands, how large, how far into the haze (0..1), and the number that sets its hours apart from its neighbours'. */
  place({ haze = 0, seed = null, key = "", ...transform }, fn) {
    const before = [this.haze, this.seed];
    // The parts of one resort ("mgm_grand", "mgm_podium") keep the same hours, but not the same windows.
    const house = /^o_/.test(key) ? key : key.split("_")[0]; const part = (text, n) => (hashString(text) % n) / n;
    this.haze = haze; this.seed = seed ?? part(house, 61) + part(key, 53) / 61;
    this.group(transform, fn);
    [this.haze, this.seed] = before;
    return this;
  }

  mirror(fn) { fn(1); fn(-1); return this; }

  get triangles() { return (this.solid.index.length + this.lamps.index.length) / 3; }

  /** The numbers every corner of a surface shares. */
  _coat(o) {
    const c = tmpColor.set(o.color ?? 0xb8aa96); const paint = [root8(c.r), root8(c.g), root8(c.b), Math.round(this.haze * 255)];
    const l = tmpColor.set(o.lamp ?? ROOM_LIGHT); const lamp = [root8(l.r), root8(l.g), root8(l.b), 255];
    const f = tmpColor.set(o.flood?.[0] ?? 0); const flood = [root8(f.r), root8(f.g), root8(f.b), Math.round(Math.min(1, o.flood?.[1] ?? 0) * 255)];
    const kind = SKINS[o.skin ?? "wall"];
    if (kind == null) throw new Error(`vegas: ${this.name} uses unknown skin "${o.skin}"`);
    return { paint, lamp, flood, skin: [kind, o.lit ?? o.amount ?? (kind >= 6 ? 1.4 : 0.35), o.at_ ?? (kind < 6 ? 0 : 0.12), o.param ?? 0] };
  }

  _vertex(coat, x, y, z, nx, ny, nz, u, v) {
    const s = this.solid;
    tmpV.set(x, y, z).applyMatrix4(this._top); tmpN.set(nx, ny, nz).applyMatrix3(this._normals[this._normals.length - 1]).normalize();
    s.position.push(tmpV.x, tmpV.y, tmpV.z); s.normal.push(Math.round(tmpN.x * 127), Math.round(tmpN.y * 127), Math.round(tmpN.z * 127), 0);
    s.paint.push(...coat.paint); s.lampCol.push(...coat.lamp); s.floodCol.push(...coat.flood); s.cell.push(u, v, this.seed); s.skin.push(...coat.skin); s.closed.push(this._closed);
    return s.position.length / 3 - 1;
  }

  /** Four corners in order round the face, seen from outside; `uv` their cells. */
  quad(corners, o = {}, uv = null, coat = this._coat(o)) {
    const [a, b, , d] = corners;
    const n = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new Vector3(d[0] - a[0], d[1] - a[1], d[2] - a[2])).normalize();
    const w = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const h = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
    const bay = o.bay ?? 4; const storey = o.storey ?? 3.4;
    const cells = uv ?? [[0, a[1] / storey], [w / bay, b[1] / storey], [w / bay, corners[2][1] / storey], [0, d[1] / storey]];
    if (!uv && Math.abs(d[1] - a[1]) < h * 0.05) { cells[2][1] += h / storey; cells[3][1] += h / storey; }
    const i = corners.map((c, k) => this._vertex(coat, c[0], c[1], c[2], n.x, n.y, n.z, cells[k][0], cells[k][1]))[0];
    this.solid.index.push(i, i + 1, i + 2, i, i + 2, i + 3);
    return this;
  }

  tri(a, b, c, o = {}, uv = null, coat = this._coat(o)) {
    const n = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2])).normalize();
    const w = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / (o.bay ?? 4); const st = o.storey ?? 3.4;
    const cells = uv ?? [[0, a[1] / st], [w, b[1] / st], [w / 2, c[1] / st]];
    const i = [a, b, c].map((q, k) => this._vertex(coat, q[0], q[1], q[2], n.x, n.y, n.z, cells[k][0], cells[k][1]))[0];
    this.solid.index.push(i, i + 1, i + 2);
    return this;
  }

  /**
   * Walls over an outline of [x, y] pairs from height `y0` to `y1`, with a flat roof. Each wall gets a whole number of bays; walls that meet
   * at a shallow angle are shaded as one curve. `top` is another outline of as many corners for walls that lean or taper; `skip(i)` leaves a wall out,
   * and `wall(i, length)` may return options of its own for wall i.
   */
  extrude(outline, y0, y1, o = {}) {
    const n = outline.length; const top = o.top ?? outline; const bay = o.bay ?? 4; const storey = o.storey ?? 3.4;
    const faces = outline.map(([x, y], i) => { const [qx, qy] = outline[(i + 1) % n]; const l = Math.hypot(qx - x, qy - y); return { l, n: [(qy - y) / (l || 1), -(qx - x) / (l || 1)] }; });
    const bend = o.smooth ?? 0.86;
    const join = (i, j) => { const a = faces[i].n; const b = faces[j].n; return a[0] * b[0] + a[1] * b[1] > bend ? [a[0] + b[0], a[1] + b[1]] : null; };
    const coat = this._coat(o); let along = 0; const open = this._closed; this._closed = o.skip ? 0 : 1;
    // Storeys end level with the roof, so the top row of windows is never cut.
    const rows = Math.max(1, Math.round((y1 - y0) / storey)); const v0 = Math.round(y0 / storey);
    for (let i = 0; i < n; i += 1) {
      const { l, n: face } = faces[i]; const j = (i + 1) % n;
      if (l < 0.05) continue;
      const before = join((i + n - 1) % n, i); const after = join(i, j);
      const bays = before || after ? l / bay : Math.max(1, Math.round(l / bay));
      if (!before) along = Math.ceil(along) + 7;
      if (!o.skip?.(i, l, face)) {
        const own = o.wall?.(i, l, face); const c = own ? this._coat({ ...o, ...own }) : coat;
        const n0 = before ?? face; const n1 = after ?? face;
        const a = this._vertex(c, outline[i][0], y0, -outline[i][1], n0[0], 0, -n0[1], along, v0);
        this._vertex(c, outline[j][0], y0, -outline[j][1], n1[0], 0, -n1[1], along + bays, v0);
        this._vertex(c, top[j][0], y1, -top[j][1], n1[0], 0, -n1[1], along + bays, v0 + rows);
        this._vertex(c, top[i][0], y1, -top[i][1], n0[0], 0, -n0[1], along, v0 + rows);
        this.solid.index.push(a, a + 1, a + 2, a, a + 2, a + 3);
      }
      along += bays;
    }
    this._closed = open;
    if (o.roof !== false) this.slab(top, y1, { color: o.roof ?? 0x8c857c, flood: null });
    return this;
  }

  /** A flat surface over an outline at height `y`. */
  slab(outline, y, o = {}) {
    const geo = new ShapeGeometry(new Shape(outline.map(([x, z]) => new Vector2(x, z))));
    const pos = geo.attributes.position; const coat = this._coat(o); const first = this.solid.position.length / 3;
    for (let i = 0; i < pos.count; i += 1) this._vertex(coat, pos.getX(i), y, -pos.getY(i), 0, 1, 0, pos.getX(i) / (o.bay ?? 4), y / (o.storey ?? 3.4));
    for (let i = 0; i < geo.index.count; i += 1) this.solid.index.push(first + geo.index.getX(i));
    geo.dispose();
    return this;
  }

  /**
   * A skin stretched over rings of as many corners each, from the ground up: bowls, domes, anything curved. `rings` are [height, outline] and the
   * height may be a function of the corner's number. `span` [first, last] covers part of the way round only.
   */
  loft(rings, o = {}) {
    const n = rings[0][1].length; const [from, to] = o.span ?? [0, n]; const coat = this._coat(o); const bay = o.bay ?? 4; const storey = o.storey ?? 3.4;
    const grid = rings.map(([y, line]) => Array.from({ length: to - from + 1 }, (_, k) => { const i = (from + k + n) % n; return new Vector3(line[i][0], typeof y === "function" ? y(i) : y, -line[i][1]); }));
    const round = to - from >= n; const cols = to - from; const wide = grid[Math.floor(grid.length / 2)]; let run = 0; const u = wide.map((q, k) => { run += k ? q.distanceTo(wide[k - 1]) : 0; return run / bay; });
    let rise = 0; const v = grid.map((line, r) => { rise += r ? line[0].distanceTo(grid[r - 1][0]) : line[0].y; return rise / storey; });
    const first = this.solid.position.length / 3;
    grid.forEach((line, r) => line.forEach((q, k) => {
      const left = line[k ? k - 1 : round ? cols - 1 : 0]; const right = line[k < cols ? k + 1 : round ? 1 : cols]; const low = grid[Math.max(0, r - 1)][k]; const high = grid[Math.min(grid.length - 1, r + 1)][k];
      const m = right.clone().sub(left).cross(high.clone().sub(low)).normalize();
      this._vertex(coat, q.x, q.y, q.z, m.x, m.y, m.z, u[k], v[r]);
    }));
    for (let r = 0; r + 1 < grid.length; r += 1) for (let k = 0; k < cols; k += 1) { const i = first + r * (cols + 1) + k; this.solid.index.push(i, i + 1, i + cols + 2, i, i + cols + 2, i + cols + 1); }
    return this;
  }

  /** One shaft in storeys of different skins: `bands` are [height of its top, options], from `y0` up. Only the last has a roof. */
  stack(outline, y0, bands, shared = {}) {
    let y = y0;
    bands.forEach(([y1, o], i) => { this.extrude(outline, y, y1, { ...shared, ...o, ...(i < bands.length - 1 ? { roof: o.roof ?? false } : {}) }); y = y1; });
    return this;
  }

  /** A box `w` east to west, `h` high and `d` deep, standing on `at` [x, height, z]; `turn` it by the compass bearing its front (+Z) looks along. */
  block(w, h, d, { at = [0, 0, 0], turn = 180, ...o } = {}) {
    if (turn !== 180) return this.group({ at, turn }, () => this.block(w, h, d, o));
    return this.extrude(rectOutline(w, d, at[0], -at[2]), at[1], at[1] + h, o);
  }

  /** A square bar from a to b: steel, spires, light lines. `t` its thickness, `t1` at the far end. `cell` x runs along it in metres. */
  bar(a, b, t = 1, o = {}, t1 = t) {
    const dir = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = dir.length(); dir.normalize();
    const side = new Vector3(0, 1, 0).cross(dir); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize();
    const up = dir.clone().cross(side); const coat = this._coat(o);
    if (this.detail < 2 && t < 1.6) {
      // Seen from afar two crossed blades do for four sides.
      for (const w of [side, up]) { const q = (c, r) => [c[0] + w.x * r, c[1] + w.y * r, c[2] + w.z * r]; this.quad([q(a, -t / 2), q(a, t / 2), q(b, t1 / 2), q(b, -t1 / 2)], o, [[0, 0], [0, 0], [len, 0], [len, 0]], coat); }
      return this;
    }
    const ring = (c, r) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([s, u]) => [c[0] + (side.x * s + up.x * u) * r, c[1] + (side.y * s + up.y * u) * r, c[2] + (side.z * s + up.z * u) * r]);
    const p0 = ring(a, t / 2); const p1 = ring(b, t1 / 2);
    for (let i = 0; i < 4; i += 1) { const j = (i + 1) % 4; this.quad([p0[i], p0[j], p1[j], p1[i]], o, [[0, 0], [0, 0], [len, 0], [len, 0]], coat); }
    return this;
  }

  /** Bars through a list of points. */
  path(points, t = 1, o = {}) { for (let i = 1; i < points.length; i += 1) this.bar(points[i - 1], points[i], t, o); return this; }

  /** Any three geometry with normals. Cells run round and up in bays and storeys, as on other walls. */
  add(geometry, { at = [0, 0, 0], rot = null, scale = 1, uvCells = null, ...o } = {}) {
    const coat = this._coat(o); const { position, normal, uv } = geometry.attributes; const bay = o.bay ?? 4; const storey = o.storey ?? 3.4;
    const open = this._closed; this._closed = 1;
    this.group({ at, rot, scale }, () => {
      const first = this.solid.position.length / 3;
      for (let i = 0; i < position.count; i += 1) {
        const x = position.getX(i); const y = position.getY(i); const z = position.getZ(i); const nx = normal.getX(i); const nz = normal.getZ(i); const l = Math.hypot(nx, nz) || 1;
        const cells = uvCells && uv ? [uv.getX(i) * uvCells[0], uv.getY(i) * uvCells[1]] : [((x * nz - z * nx) / l) / bay, y / storey];
        this._vertex(coat, x, y, z, nx, normal.getY(i), nz, cells[0], cells[1]);
      }
      const { index } = geometry; const count = index ? index.count : position.count;
      for (let i = 0; i < count; i += 1) this.solid.index.push(first + (index ? index.getX(i) : i));
    });
    this._closed = open; geometry.dispose();
    return this;
  }

  /** Revolve [radius, height] pairs. Cells run round it in bays of `bay` metres at the widest. */
  lathe(profile, { seg = 16, ...o } = {}) {
    const wide = Math.max(...profile.map(([r]) => r)); const tall = profile[profile.length - 1][1] - profile[0][1];
    return this.add(new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), seg), { uvCells: [Math.max(3, Math.round((wide * Math.PI * 2) / (o.bay ?? 4))), Math.max(1, Math.round(tall / (o.storey ?? 3.4)))], ...o });
  }

  cyl(r, h, { at = [0, 0, 0], rTop = r, ...o } = {}) {
    this.lathe([[r, 0], [rTop, h]], { at, ...o });
    return o.roof === false ? this : this.slab(roundOutline(rTop, o.seg ?? 16, at[0], -at[2]), at[1] + h, { color: o.roof ?? 0x8c857c });
  }

  cone(r, h, { at = [0, 0, 0], ...o } = {}) { return this.lathe([[r, 0], [0.01, h]], { at, ...o }); }

  sphere(r, { seg = 20, from = 0, to = Math.PI, cells = null, ...o } = {}) {
    return this.add(new SphereGeometry(r, seg, Math.ceil(seg * 0.6), 0, Math.PI * 2, from, to - from), { uvCells: cells ?? [seg, seg / 2], ...o });
  }

  /** Flat faces from an outline to one point above it. */
  pyramid(outline, y0, apex, o = {}) {
    const n = outline.length; const coat = this._coat(o); const cx = outline.reduce((s, q) => s + q[0], 0) / n; const cy = outline.reduce((s, q) => s + q[1], 0) / n;
    const bay = o.bay ?? 4; const storey = o.storey ?? 3.4; const open = this._closed; this._closed = 1;
    for (let i = 0; i < n; i += 1) {
      const a = outline[i]; const b = outline[(i + 1) % n]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) / bay;
      this.tri([a[0], y0, -a[1]], [b[0], y0, -b[1]], [cx, apex, -cy], o, [[i * 97, y0 / storey], [i * 97 + l, y0 / storey], [i * 97 + l / 2, apex / storey]], coat);
    }
    this._closed = open;
    return this;
  }

  /** A line of light round an outline at height `y`, `h` high and `out` metres off the wall. */
  crown(outline, y, { h = 1, out = 0.5, ...o } = {}) {
    return this.extrude(growOutline(outline, out), y, y + h, { skin: "sign", color: 0xb0a490, lamp: 0xffe0b0, roof: false, bay: 3, storey: h, ...o });
  }

  /** Lines of light up the corners (or any points [x, y]) of a tower. */
  uprights(points, y0, y1, o = {}) {
    for (const [x, y] of points) this.bar([x, y0, -y], [x, y1, -y], o.t ?? 0.9, { skin: "line", color: 0xb0a490, lamp: 0xffe0b0, ...o });
    return this;
  }

  /** Upright strips of light on the long walls of an outline, `every` metres apart, `w` wide. */
  strips(outline, y0, y1, { every = 16, w = 0.7, out = 0.5, over = 30, ...o } = {}) {
    const coat = this._coat({ skin: "line", color: 0xe8d9b5, lamp: 0xffb648, ...o });
    for (const { a, length, out: [nx, ny], b, i } of wallsOf(outline)) {
      if (length < over) continue;
      const n = Math.max(1, Math.round(length / every)); const [tx, ty] = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
      for (let k = 0; k <= n; k += 1) {
        const d = Math.min(length - w, Math.max(w, (k / n) * length)); const x = a[0] + tx * d + nx * out; const y = a[1] + ty * d + ny * out;
        this.quad([[x - tx * w, y0, -(y - ty * w)], [x + tx * w, y0, -(y + ty * w)], [x + tx * w, y1, -(y + ty * w)], [x - tx * w, y1, -(y - ty * w)]], {}, [[0, i + k], [0, i + k], [y1 - y0, i + k], [y1 - y0, i + k]], coat);
      }
    }
    return this;
  }

  /** Boxes of plant on a flat roof: what a hotel looks like from a higher floor. */
  plant(outline, y, n, { size = 10, h = 4, color = 0xa8a098 } = {}) {
    if (!this.detail) return this;
    const xs = outline.map((q) => q[0]); const ys = outline.map((q) => q[1]); const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    for (let i = 0, tries = 0; i < n && tries < n * 6; tries += 1) {
      const x = x0 + this.rand() * (x1 - x0); const z = y0 + this.rand() * (y1 - y0); const w = size * (0.5 + this.rand()); const d = size * (0.4 + this.rand() * 0.6);
      if (![[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([a, b]) => insideOutline(outline, x + (a * w) / 2, z + (b * d) / 2))) continue;
      this.extrude(rectOutline(w, d, x, z), y, y + h * (0.5 + this.rand()), { color, roof: 0x918a82 }); i += 1;
    }
    return this;
  }

  /**
   * A name on the wall that looks most nearly along the compass bearing `toward` (or on each of `walls`), `h` high at most and small enough to fit.
   * `along` is where on the wall its middle stands, 0 to 1 from the left as you read it.
   */
  nameOn(outline, text, { toward = 180, walls = null, y = 100, h = 6, along = 0.5, out = 0.5, fit = 0.92, ...o } = {}) {
    const all = wallsOf(outline); const best = (w) => Math.cos((w.face - toward) * RAD) * Math.min(w.length, 40) ** 0.5;
    for (const w of walls ?? [all.reduce((x, q) => (best(q) > best(x) ? q : x))]) {
      const size = Math.min(h, (w.length * fit) / wordWidth(text)); const half = (wordWidth(text) * size) / 2 / w.length; const k = Math.min(1 - half, Math.max(half, along));
      const x = w.a[0] + (w.b[0] - w.a[0]) * k + w.out[0] * out; const z = w.a[1] + (w.b[1] - w.a[1]) * k + w.out[1] * out;
      this.word(text, { at: [x, y, -z], face: w.face, h: size, ...o });
    }
    return this;
  }

  /** Channel letters `h` metres high, centred on `at` and read from the compass direction `face`; `bend` is the radius of a round wall they follow. */
  word(text, { at = [0, 0, 0], face = 180, h = 5, weight = 0.16, depth = 0.4, bend = 0, ...o } = {}) {
    const width = wordWidth(text) * h; const far = !this.detail || h < this.readable;
    const coat = this._coat({ skin: "sign", color: 0xf2e6c8, lamp: 0xffe6b0, ...o, amount: (o.amount ?? 1.8) * (far ? 0.5 : 1) });
    this.group({ at, turn: face }, () => {
      if (far) { this.quad([[-width / 2, -h * 0.35, depth], [width / 2, -h * 0.35, depth], [width / 2, h * 0.35, depth], [-width / 2, h * 0.35, depth]], o, [[0, 0], [width, 0], [width, h], [0, h]], coat); return; }
      let x = -width / 2;
      for (const c of text.toUpperCase()) {
        const w = wordWidth(c) * h; const step = c === "M" || c === "W" ? (h * 0.86) / 4 : (h * 0.66) / 4;
        for (const line of LETTERS[c] ?? []) {
          for (let i = 2; i + 1 < line.length; i += 2) {
            const px = (k) => x + (c === "I" || c === "'" ? w / 2 : Number(line[k]) * step + h * 0.09); const py = (k) => (Number(line[k + 1]) / 6 - 0.5) * h;
            const ax = px(i - 2); const ay = py(i - 2); const bx = px(i); const by = py(i); const l = Math.hypot(bx - ax, by - ay) || 1;
            const t = (weight * h) / 2; const ex = ((bx - ax) / l) * t * 0.7; const ey = ((by - ay) / l) * t * 0.7; const sx = (-(by - ay) / l) * t; const sy = ((bx - ax) / l) * t;
            const uv = [[ax, ay], [bx, by], [bx, by], [ax, ay]];
            const on = (u, v) => (bend ? [Math.sin(u / bend) * bend, v, depth - (1 - Math.cos(u / bend)) * bend] : [u, v, depth]);
            this.quad([on(ax - ex - sx, ay - ey - sy), on(bx + ex - sx, by + ey - sy), on(bx + ex + sx, by + ey + sy), on(ax - ex + sx, ay - ey + sy)], o, uv, coat);
          }
        }
        x += w;
      }
    });
    return this;
  }

  // ── Lights ──

  _lamp(a, b, color, alpha, mode, spans) {
    const s = this.lamps; const c = tmpColor.set(color); const first = s.position.length / 3; const { x, y, z } = tmpV.set(...a).applyMatrix4(this._top); const t = tmpN.set(...(b ?? a)).applyMatrix4(this._top);
    const k = alpha * (1 - 0.55 * this.haze);
    for (const span of spans) { s.position.push(x, y, z); s.to.push(t.x, t.y, t.z); s.tint.push(c.r * k, c.g * k, c.b * k); s.mode.push(...mode); s.span.push(...span); }
    s.index.push(first, first + 1, first + 2, first, first + 2, first + 3);
    return this;
  }

  get _size() { return this._top.getMaxScaleOnAxis(); }

  /**
   * A lamp `size` metres across that never shrinks below `px` dots. `at_` when it comes on (-1: always). `blink` is flashes a second,
   * or `twinkle` how fast it shimmers (1 to 10).
   */
  light(at, { size = 3, px = 1.6, color = 0xffe0b0, alpha = 0.9, at_ = 0.1, blink = 0, twinkle = 0, phase = this.rand() } = {}) {
    const s = size * this._size;
    return this._lamp(at, null, color, alpha, [0, at_, blink || (twinkle ? 9 + twinkle : 0), phase], [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [x, y, s, px]));
  }

  /** The red lamp on anything tall, about thirty pulses a minute, on a little before the rest. */
  beacon(at, o = {}) { return this.light(at, { size: 2.6, px: 2, color: 0xff2a1c, alpha: 1.1, at_: 0.03 + this.rand() * 0.05, blink: 0.45 + this.rand() * 0.12, ...o }); }

  /** Lamps strung along points: `n` of them. */
  string(points, n, o = {}) {
    const len = [0]; for (let i = 1; i < points.length; i += 1) len.push(len[i - 1] + Math.hypot(...points[i].map((v, k) => v - points[i - 1][k])));
    for (let i = 0; i < n; i += 1) {
      const d = (i / Math.max(1, n - 1)) * len[len.length - 1]; let k = 1; while (k < points.length - 1 && len[k] < d) k += 1;
      const f = (d - len[k - 1]) / (len[k] - len[k - 1] || 1); this.light(points[k].map((v, j) => points[k - 1][j] + (v - points[k - 1][j]) * f), o);
    }
    return this;
  }

  /** A lamp that travels from a to b again and again, `period` seconds a trip: trains, aircraft, cars. */
  mover(a, b, { size = 3, px = 1.6, color = 0xffffff, alpha = 1, at_ = 0.1, period = 20, phase = this.rand() } = {}) {
    const s = size * this._size;
    return this._lamp(a, b, color, alpha, [2, at_, 1 / period, phase], [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [x, y, s, px]));
  }

  /** A shaft of light in the air from `a` to `b`, `w0` and `w1` metres in half width, fading along its length. */
  beam(a, b, { w0 = 2, w1 = 12, color = 0xffffff, alpha = 0.5, at_ = 0.5 } = {}) {
    const s = this._size;
    return this._lamp(a, b, color, alpha, [1, at_, 0, 0], [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [x, y, w0 * s, w1 * s]));
  }

  // ── Done ──

  _geometry(parts, spec) {
    const geo = new BufferGeometry();
    for (const [name, size, Type] of spec) geo.setAttribute(name, new BufferAttribute(new Type(parts[name]), size, Type !== Float32Array));
    const count = parts.position.length / 3;
    geo.setIndex(new BufferAttribute(count > 65535 ? new Uint32Array(parts.index) : new Uint16Array(parts.index), 1));
    geo.computeBoundingSphere();
    return geo;
  }

  /** Shaped like any prop of the kit: `instanceProp(p.finish(), places)`. */
  finish() {
    const [wall, lamp] = materials(); const buckets = [];
    if (this.solid.index.length) buckets.push({ material: wall, cast: false, receive: false, geometry: this._geometry(this.solid, [["position", 3, Float32Array], ["normal", 4, Int8Array], ["paint", 4, Uint8Array], ["lampCol", 4, Uint8Array], ["floodCol", 4, Uint8Array], ["cell", 3, Float32Array], ["skin", 4, Float32Array]]) });
    if (this.lamps.index.length) {
      const geometry = this._geometry(this.lamps, [["position", 3, Float32Array], ["to", 3, Float32Array], ["tint", 3, Float32Array], ["mode", 4, Float32Array], ["span", 4, Float32Array]]);
      // Beams and moving lamps reach past the corners the box is measured from.
      geometry.boundingSphere.radius = Math.max(geometry.boundingSphere.radius * 3, 1);
      buckets.push({ material: lamp, cast: false, receive: false, geometry });
    }
    return { name: this.name, buckets, lights: [], halos: [], moving: [], blob: null };
  }

  /** The city as a three group of at most two meshes. No camera culls it: its depth is its own (see DEPTH_VERTEX). The geometry is the caller's to dispose of (`userData.owned`); the materials are shared. */
  group3D() {
    const group = new Group(); group.name = this.name;
    for (const { geometry, material } of this.finish().buckets) { const m = new Mesh(geometry, material); m.name = material.name; m.frustumCulled = false; m.userData.geometryOwned = true; if (material === lightMat) m.renderOrder = 4; group.add(m); }
    return group;
  }
}

export { hash2, hashString, seeded };
