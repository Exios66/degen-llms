/**
 * The resort's shared 3D art kit: palette, materials, a small geometry builder
 * and instancing. Everything visible in the 3D rooms, the casino title and the
 * key-art renders is modelled in code on top of this file.
 *
 * Conventions
 *   - One world unit is one map tile (about a metre). Y is up, +Z is toward the
 *     camera (south on the maps), +X is east.
 *   - A prop is modelled around the origin, standing on y = 0 and facing +Z.
 *   - `defineProp(name, build)` registers a prop; `getProp(name)` builds it once.
 */
import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CapsuleGeometry,
  CircleGeometry, Color, ConeGeometry, CylinderGeometry, DoubleSide, DynamicDrawUsage, ExtrudeGeometry, Group,
  InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, Points, Quaternion, RepeatWrapping, RoundedBoxGeometry, SRGBColorSpace,
  ShaderMaterial, Shape, Sphere, SphereGeometry, TorusGeometry, TubeGeometry, CatmullRomCurve3, Euler,
  Vector2, Vector3, Vector4, mergeGeometries, IcosahedronGeometry,
} from "../../vendor/three.bundle.js";
import { hash2, hashString, seeded } from "./hash.js";

export { hash2, hashString, seeded };

/** South Strip at blue hour: gold glass, plum dusk, lagoon and ember neon. */
export const PAL = {
  gold: 0xe2ac4a, goldLight: 0xffd98a, goldDeep: 0x9a6420, brass: 0xc8934a,
  ink: 0x0d0a16, plum: 0x2a1636, plumMid: 0x47234f, wine: 0x6b1d34, crimson: 0xb3263e,
  ember: 0xff7a3c, coral: 0xff9a76, rose: 0xf25c8a, magenta: 0xe0409a, violet: 0x7a4ce0,
  lagoon: 0x15808c, teal: 0x2fb6b4, aqua: 0x7de8e0, sky: 0x86b7e8, midnight: 0x101a3c,
  cream: 0xf3e6cd, sand: 0xdcbf8c, stone: 0xb7a68c, marble: 0xe9dfd0, charcoal: 0x26222c,
  walnut: 0x4a2c1a, mahogany: 0x5e2718, oak: 0xa06f3e, bamboo: 0xc79a54,
  felt: 0x0f6a48, feltBlue: 0x1a4a86, feltRed: 0x8c1f33,
  leaf: 0x2f7d44, leafLight: 0x62b050, leafDark: 0x184d2e,
  white: 0xffffff, black: 0x08070b, chrome: 0xcfd6de, steel: 0x7f8792,
};

// ─── Deterministic noise ───────────────────────────────────────────────────

const smooth = (t) => t * t * (3 - 2 * t);
export function valueNoise(x, y, period = 0, seed = 0) {
  const wrap = (v) => (period ? ((v % period) + period) % period : v);
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = smooth(x - xi);
  const fy = smooth(y - yi);
  const a = hash2(wrap(xi), wrap(yi), seed);
  const b = hash2(wrap(xi + 1), wrap(yi), seed);
  const c = hash2(wrap(xi), wrap(yi + 1), seed);
  const d = hash2(wrap(xi + 1), wrap(yi + 1), seed);
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}

export function fbm(x, y, { octaves = 4, period = 0, seed = 0 } = {}) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i += 1) {
    sum += amp * valueNoise(x * freq, y * freq, period * freq, seed + i * 17);
    amp *= 0.5;
    freq *= 2;
  }
  return sum / (1 - 0.5 ** octaves);
}

// ─── Shared uniforms and materials ─────────────────────────────────────────

/** Updated once per frame by the stage; every animated material reads these. */
export const SHARED = {
  uTime: { value: 0 },
  /** 1 for a guest who asked for reduced motion: lights hold still and nothing flickers. */
  uCalm: { value: 0 },
  uFocus: { value: new Vector3(0, 0, 0) },
  /** 0 disables the see-through cut around the player (title scene, renders). */
  uCut: { value: 0 },
  /** What is lower than this many metres never gives way: it hides nobody. */
  uCutFrom: { value: 0.55 },
  uWind: { value: 1 },
  /** How brightly lamps, neon and lit windows read: 1 after dark, less in full sun. */
  uGlow: { value: 1 },
  /** Share of window light that is on: 0 at noon, 1 after dark. */
  uWindows: { value: 1 },
  /** What window glass reflects: the sky low in front of it. */
  uSheen: { value: new Color(0x5a3450) },
  /** Light that catches the edges of people and furniture, from the room's cove or sky. */
  uRim: { value: new Color(0x2a1c14) },
  /** The room seen from under the floor; polished floors read it. See post.js. */
  tMirror: { value: null },
  uMirror: { value: 0 },
  uMirrorMatrix: { value: new Matrix4() },
  /** Pools of ceiling light on the floor: strength, tiles between lamps, and an offset. */
  uPools: { value: new Vector4(0, 5, 0, 0) },
  /** Daylight on what stands beyond a window, and 1 in a room with a view: no lamp in here reaches it. */
  uOutside: { value: new Vector4(0, 0, 0, 0) },
  /** What comes in through a window and lies on the floor: its colour, and how much of it there is. */
  uShaft: { value: new Vector4(1, 1, 1, 1) },
};

/** The sky of the hour, for the dome out of doors and for every window with a view. */
export const SKY = {
  uTime: SHARED.uTime, uCalm: SHARED.uCalm,
  uTop: { value: new Color(0x1a2a66) }, uMid: { value: new Color(0xc7688a) }, uLow: { value: new Color(0xffa56a) },
  uStars: { value: 0 }, uMoon: { value: 0 }, uClouds: { value: 0 }, uCloud: { value: new Color(0) },
  /** The disc's colour, where it stands, and the way its glow lies along the horizon. */
  uSun: { value: new Color(0) }, uSunAt: { value: new Vector3(0, 0.12, -1).normalize() }, uSunDir: { value: new Vector3(0, 1, 0) },
  /** Where the moon stands; vegas/hours.js puts it where it really is. */
  uMoonAt: { value: new Vector3(0.42, 0.3, -0.86).normalize() },
};
/** `skyAt(d)`: the colour of the sky in direction `d`. */
export const SKY_GLSL = `uniform vec3 uTop, uMid, uLow, uCloud, uSun, uSunAt, uSunDir, uMoonAt; uniform float uTime, uCalm, uStars, uClouds, uMoon;
  float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
  float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  float puff(vec2 p) { return n(p) * 0.5 + n(p * 2.1 + 7.3) * 0.25 + n(p * 4.3 + 1.7) * 0.13 + n(p * 8.9) * 0.08 + n(p * 18.0) * 0.04; }
  vec3 skyAt(vec3 d) {
    float now = uTime * (1.0 - uCalm); float y = d.y; vec3 c = mix(uLow, uMid, smoothstep(0.0, 0.17, y)); c = mix(c, uTop, smoothstep(0.22, 0.92, y));
    vec2 g = vec2(atan(d.x, d.z) * 60.0, y * 90.0); float s = h(floor(g)); vec2 f = fract(g) - 0.5;
    float star = step(0.985, s) * smoothstep(0.22, 0.0, length(f)) * (0.6 + 0.4 * sin(now * 2.0 + s * 90.0));
    // A band of finer stars across the dark, bright where it is dusty.
    vec3 across = normalize(vec3(0.45, 0.52, 0.72)); float band = exp(-pow(dot(d, across) * 3.2, 2.0));
    vec2 g2 = g * 2.3 + 31.0; float s2 = h(floor(g2)); vec2 f2 = fract(g2) - 0.5;
    star += step(0.955 - band * 0.05, s2) * smoothstep(0.3, 0.0, length(f2)) * 0.35;
    c += (star * vec3(1.0, 0.95, 0.88) + band * puff(d.xz * 7.0 + 3.0) * vec3(0.16, 0.12, 0.3) * 0.55) * uStars * smoothstep(0.08, 0.3, y);
    // What rises comes up over the rim of the world, hills or none.
    float rim = smoothstep(-0.006, 0.002, y);
    if (uMoon > 0.0) {
      vec3 at = uMoonAt; float m = dot(d, at); float disc = smoothstep(0.99885, 0.99905, m) * rim;
      float mare = puff((d.xy - at.xy) * 70.0 + 5.0);
      c += uMoon * (disc * mix(vec3(0.62, 0.66, 0.8), vec3(1.5, 1.45, 1.3), smoothstep(0.35, 0.62, mare)) + vec3(0.3, 0.34, 0.55) * (pow(max(m, 0.0), 260.0) * 0.6 + pow(max(m, 0.0), 40.0) * 0.12));
    }
    float ray = max(dot(d, uSunAt), 0.0), over = max(y, 0.0);
    // The rose and blue opposite a low sun are in uMid and uLow already, which are taken from the sky of the city's pictures (vegas/hours.js).
    float side = dot(normalize(d.xz + 1e-4), normalize(uSunDir.xz + 1e-5));
    // Low down the sun itself is orange, and the horizon under it glows on long after it has gone. How far up and round is fitted to the same sky.
    float facing = side * 0.5 + 0.5; float deep = 1.0 - smoothstep(0.02, 0.2, uSunAt.y);
    c = mix(c, uSun * vec3(0.83, 1.0, 0.0) + c * 0.3, pow(facing, 2.75) * exp(-over * 18.5) * deep * min(1.0, uSun.r * 1.4));
    c += uSun * (pow(ray, 180.0) * 0.9 + pow(facing, 10.4) * exp(-over * 11.3) * 1.48);
    c = mix(c, uSun / max(uSun.r, 0.001) * vec3(3.6, 3.7, 3.0) + c * (1.0 - 0.8 * deep), smoothstep(0.9987, 0.9991, ray) * rim * min(1.0, uSun.r * 4.0));
    if (uClouds > 0.0 && y > 0.0) {
      vec2 p = d.xz / (y + 0.2) * vec2(1.7, 2.6) + vec2(now * 0.008, 0.0);
      float k = puff(p); float above = puff(p + d.xz * 0.22);
      float body = smoothstep(0.66 - 0.16 * uClouds, 0.8 - 0.16 * uClouds, k) * smoothstep(0.03, 0.12, y) * (1.0 - smoothstep(0.55, 0.9, y));
      vec3 lit = mix(mix(uMid, uCloud, 0.35), uCloud, clamp(0.55 + (k - above) * 3.6, 0.0, 1.0));
      c = mix(c, lit, body * min(1.0, 0.35 + uClouds));
    }
    return c;
  }`;

/**
 * Buildings seen from outside. Windows are drawn from world position, so any
 * shape gets a crisp grid at any size, the sun lights one side of it, and the
 * rooms and the floodlights at the foot come on as `uWindows` rises. `surf` carries bay width, storey
 * height, and style + share of rooms lit.
 */
const FACADES = { plain: 0, punched: 1, ribbon: 2, glass: 3, mirror: 4 };
const FACADE_HEAD = `varying vec3 vFace;
  float roomHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }`;
const FACADE_COLOR = `
  float style = floor(vSurf.z + 0.001);
  float share = vSurf.z - style;
  vec3 paneLight = vec3(0.0);
  float pane = 0.0;
  if (style > 0.5 && abs(vFace.y) < 0.9) {
    vec2 grid = vec2(dot(vCutWorld.xz, normalize(vec2(vFace.z, -vFace.x))) / vSurf.x, vCutWorld.y / vSurf.y);
    vec2 room = floor(grid);
    vec2 f = grid - room;
    vec2 soft = fwidth(grid) * 0.75 + 0.001;
    vec4 rect = style < 1.5 ? vec4(0.22, 0.2, 0.78, 0.78) : (style < 2.5 ? vec4(-0.5, 0.26, 1.5, 0.84) : vec4(0.07, 0.1, 0.93, 0.9));
    vec2 inside = smoothstep(rect.xy - soft, rect.xy + soft, f) * (1.0 - smoothstep(rect.zw - soft, rect.zw + soft, f));
    float blur = smoothstep(0.3, 0.9, max(soft.x, soft.y));
    pane = mix(inside.x * inside.y, (min(rect.z, 1.0) - max(rect.x, 0.0)) * (rect.w - rect.y), blur);
    vec2 id = room + floor(vFace.xz * 4.0 + 0.5) * 57.0;
    float a = roomHash(id); float b = roomHash(id + 19.7);
    vec3 wall = diffuseColor.rgb;
    vec3 tint = style < 2.5 ? vec3(0.07, 0.11, 0.16) : wall * (0.62 + 0.38 * b);
    if (style < 1.5) tint = mix(tint, wall * 0.6, 0.55 * step(0.72, b));
    diffuseColor.rgb = mix(wall, tint, pane);
    float cloud = 0.5 + 0.5 * sin(grid.y * 0.21 + grid.x * 0.13 + sin(grid.x * 0.17) * 1.7);
    float day = 1.0 - min(uWindows, 1.0);
    vec3 mirror = uSheen * (0.2 + (0.25 + 0.35 * day) * smoothstep(0.35, 0.95, cloud));
    if (style > 3.5) mirror *= 0.36;
    else if (style > 2.5) mirror = mix(vec3(dot(mirror, vec3(0.34))), mirror, 0.3 + 0.7 * day) * mix(vec3(0.42, 0.4, 0.34), wall * 1.5, 0.6);
    float on = mix(smoothstep(a, a + 0.06, uWindows * share * 1.06), uWindows * share, blur);
    vec3 lamp = b < 0.6 ? vec3(1.0, 0.7, 0.32) : (b < 0.88 || style > 2.5 ? vec3(1.0, 0.52, 0.2) : vec3(0.66, 0.8, 1.0));
    paneLight = pane * (mirror * (1.0 - on * 0.8) + lamp * on * (0.34 + 0.5 * roomHash(id + 7.3)) * (0.7 + 0.5 * f.y));
    if (style > 2.5 && style < 3.5) paneLight += pane * wall * vec3(1.0, 0.86, 0.5) * uWindows * (0.2 + 0.16 * b);
    paneLight += wall * vec3(1.0, 0.72, 0.42) * uWindows * 0.32 * exp(-vCutWorld.y * 0.42);
  }
  // A model city beyond a window has the hour's daylight, not the lamps of the room.
  paneLight += diffuseColor.rgb * uOutside.rgb * (0.45 + 0.25 * max(vFace.y, 0.0) + 0.45 * max(dot(vFace, vec3(-0.5, 0.3, 0.81)), 0.0));
  diffuseColor.rgb *= 1.0 - uOutside.w;`;

// Low graphics blend after tone mapping, where the same alpha adds far less light: give it back.
const SHINE = "\n#ifdef TONE_MAPPING\n  diffuseColor.a = pow(diffuseColor.a, 0.65);\n#endif";

/**
 * "day" and "night" fade a picture out at the other end of the day. "outside" is a view under the hour's
 * own light. "sun" is light through a window at any hour; "window" is that by day and its own colour after dark.
 */
const HOURLY = {
  day: "diffuseColor.a *= 1.0 - uWindows;",
  night: "diffuseColor.a *= uWindows;",
  outside: "diffuseColor.rgb *= uOutside.rgb;",
  sun: `diffuseColor.rgb = uShaft.rgb; diffuseColor.a *= uShaft.a;${SHINE}`,
  window: `diffuseColor.rgb = mix(uShaft.rgb, diffuseColor.rgb, min(uWindows, 1.0)); diffuseColor.a *= mix(uShaft.a, 1.0, min(uWindows, 1.0));${SHINE}`,
};

/**
 * Lets the camera see the player through anything standing in front of them:
 * fragments nearer the camera than the player, close to the line of sight, are
 * dithered away. Applied to every prop, picture, sign and wall material. `cut`
 * "close" opens no wider than the player: behind a wall there is only the dark. `hours`
 * is how a picture follows the day (see HOURLY).
 */
function withCutaway(material, { wind = false, surf = false, cut = true, facade = false, rim = 0, hours = "" } = {}) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = SHARED.uTime;
    shader.uniforms.uFocus = SHARED.uFocus;
    shader.uniforms.uCut = SHARED.uCut; shader.uniforms.uCutFrom = SHARED.uCutFrom;
    shader.uniforms.uWind = SHARED.uWind;
    shader.uniforms.uGlow = SHARED.uGlow;
    shader.uniforms.uWindows = SHARED.uWindows;
    shader.uniforms.uSheen = SHARED.uSheen;
    shader.uniforms.uRim = SHARED.uRim;
    if (facade || hours) { shader.uniforms.uOutside = SHARED.uOutside; shader.uniforms.uShaft = SHARED.uShaft; }
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
        varying vec3 vCutWorld; uniform float uTime; uniform float uWind;
        ${surf ? "attribute vec3 surf; varying vec3 vSurf;" : ""} ${facade ? "varying vec3 vFace;" : ""}`)
      .replace("#include <begin_vertex>", wind
        ? `#include <begin_vertex>
          #ifdef USE_INSTANCING
            float swayPhase = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.9;
          #else
            float swayPhase = 0.0;
          #endif
          float sway = max(transformed.y - 0.5, 0.0) * 0.018 * uWind;
          transformed.x += sin(uTime * 1.1 + swayPhase + position.y) * sway;
          transformed.z += cos(uTime * 0.9 + swayPhase * 1.3 + position.x) * sway * 0.7;`
        : "#include <begin_vertex>")
      .replace("#include <fog_vertex>", `#include <fog_vertex>
        ${surf ? "vSurf = surf;" : ""}
        vec4 cutPos = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          cutPos = instanceMatrix * cutPos;
        #endif
        vCutWorld = (modelMatrix * cutPos).xyz;
        ${facade ? `vec4 faceDir = vec4(normal, 0.0);
        #ifdef USE_INSTANCING
          faceDir = instanceMatrix * faceDir;
        #endif
        vFace = normalize((modelMatrix * faceDir).xyz);` : ""}`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vCutWorld; uniform vec3 uFocus; uniform float uCut, uCutFrom; uniform float uGlow; uniform float uWindows; uniform vec3 uSheen; uniform vec3 uRim;
        ${facade || hours ? "uniform vec4 uOutside, uShaft;" : ""}
        ${surf ? "varying vec3 vSurf;" : ""}
        float cutBayer(vec2 p) {
          vec2 a = floor(mod(p, 4.0));
          return fract((a.x * 2.0 + a.y * 3.0 + mod(a.x * a.y, 2.0) * 5.0) / 16.0 + 0.03125);
        }`)
      .replace("#include <clipping_planes_fragment>", !cut ? "#include <clipping_planes_fragment>" : `#include <clipping_planes_fragment>
        if (uCut > 0.5 && vCutWorld.y > uCutFrom) {
          vec3 eye = uFocus + vec3(0.0, 0.85, 0.0);
          vec3 ray = eye - cameraPosition;
          float reach = length(ray);
          vec3 dir = ray / reach;
          vec3 rel = vCutWorld - cameraPosition;
          float along = dot(rel, dir);
          float off = length(rel - dir * along);
          float inFront = smoothstep(0.35, 1.1, reach - along);
          ${cut === "close" ? `// How far this wall stands from the player's whole figure, as seen past it.
          vec3 past = rel * (reach / max(along, 0.01)) - ray;
          vec3 up = vec3(0.0, 1.0, 0.0) - dir * dir.y;
          past -= up * clamp(dot(past, up) / dot(up, up), -0.85, 0.85);
          float hole = (1.0 - smoothstep(0.3, 0.55, length(past))) * inFront;` : "float hole = (1.0 - smoothstep(0.75, 1.45, off)) * inFront;"}
          if (hole > cutBayer(gl_FragCoord.xy) + 0.02) discard;
        }`);
    if (hours) shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>\n${HOURLY[hours]}`);
    if (facade) {
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>\n${FACADE_HEAD}`)
        .replace("#include <color_fragment>", `#include <color_fragment>\n${FACADE_COLOR}`)
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(0.82, 0.24, pane);")
        .replace("#include <metalnessmap_fragment>", "float metalnessFactor = 0.0;")
        .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += paneLight;")
        .replace("#include <fog_fragment>", `#include <fog_fragment>
          #ifdef USE_FOG
            gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, 0.66 * smoothstep(fogNear * 0.7, fogFar * 0.62, vFogDepth));
          #endif`);
    } else if (surf) {
      // Roughness, metalness and glow travel per vertex, so a whole prop (or a
      // whole person) is one draw call whatever it is made of.
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = vSurf.x;")
        .replace("#include <metalnessmap_fragment>", "float metalnessFactor = vSurf.y;")
        .replace("#include <emissivemap_fragment>", `
          if (vSurf.z > 1.5) {
            totalEmissiveRadiance += diffuseColor.rgb * uWindows + uSheen * 0.16 * (1.0 - min(uWindows, 1.0));
            diffuseColor.rgb = mix(vec3(0.055, 0.07, 0.1), diffuseColor.rgb * 0.1, min(uWindows, 1.0));
          } else if (vSurf.z < 0.0) {
            // Floodlit after dark (see PropBuilder.flood): warmer where the lamps only just reach.
            totalEmissiveRadiance += diffuseColor.rgb * mix(vec3(1.0, 0.76, 0.5), vec3(1.0, 0.95, 0.86), min(-vSurf.z * 1.4, 1.0)) * -vSurf.z * uWindows;
          } else {
            totalEmissiveRadiance += diffuseColor.rgb * vSurf.z * uGlow;
            diffuseColor.rgb *= 1.0 - vSurf.z * min(uGlow, 1.0);
          }
          ${rim ? `float edge = 1.0 - max(dot(normal, normalize(vViewPosition)), 0.0);
          totalEmissiveRadiance += uRim * edge * edge * edge * ${rim.toFixed(2)} * (0.45 + 0.55 * normal.y) * (1.0 - clamp(vSurf.z, 0.0, 1.0));` : ""}`);
    }
  };
  // Three caches programs by onBeforeCompile source, which is the same text for
  // every variant, so the flags have to be part of the key.
  material.customProgramCacheKey = () => `cutaway:${wind}:${surf}:${cut}:${facade}:${rim}:${hours}`;
  return material;
}

const materialCache = new Map();

/** Surface finishes as [roughness, metalness, glow]. All of them share one material. */
const FINISHES = {
  matte: [0.92, 0, 0],
  fabric: [1, 0, 0],
  satin: [0.52, 0, 0],
  gloss: [0.16, 0.02, 0],
  lacquer: [0.08, 0.1, 0],
  metal: [0.24, 1, 0],
  brushed: [0.46, 1, 0],
  glow: [1, 0, 1],
  /** A lit room behind glass: `color` after dark, plain dark glass by day. */
  window: [0.2, 0, 2],
  /** Two-sided and moved by the wind, so it keeps a material of its own. */
  leaf: [0.75, 0, 0],
};
export function finishMaterial(name) {
  let mat = materialCache.get(name);
  if (mat) return mat;
  if (name === "solid" || name === "wall" || name === "figure") {
    // Figures skip the cutaway: guests in front of the player stay whole.
    mat = withCutaway(new MeshStandardMaterial({ vertexColors: true, envMapIntensity: 1.2, shadowSide: DoubleSide }), { surf: true, cut: { solid: true, wall: "close", figure: false }[name], rim: name === "figure" ? 1.7 : 0.7 });
  } else if (name === "facade") {
    mat = withCutaway(new MeshStandardMaterial({ vertexColors: true, envMapIntensity: 0.6 }), { surf: true, facade: true });
  } else if (name === "glass") {
    mat = withCutaway(new MeshStandardMaterial({
      vertexColors: true, roughness: 0.05, metalness: 0.1, envMapIntensity: 1.6,
      transparent: true, opacity: 0.3, depthWrite: false, side: DoubleSide,
    }));
  } else if (name === "leaf") {
    mat = withCutaway(new MeshStandardMaterial({
      vertexColors: true, side: DoubleSide,
    }), { wind: true, surf: true });
  } else {
    throw new Error(`kit: unknown finish "${name}"`);
  }
  mat.name = `kit-${name}`;
  materialCache.set(name, mat);
  return mat;
}

/**
 * Light you can see in the air: spotlights, moving heads, sun through a window.
 * A soft cone that fades down its length, toward its edges and where you look
 * along it, with slow dust in it. Vertex `beam` is [fade, width share, source]: 0 a lamp, 1 one lit after dark, 2 the sky.
 */
let beamMat = null;
function beamMaterial() {
  if (beamMat) return beamMat;
  beamMat = new ShaderMaterial({
    uniforms: { uTime: SHARED.uTime, uCalm: SHARED.uCalm, uGlow: SHARED.uGlow, uWindows: SHARED.uWindows, uShaft: SHARED.uShaft, uFocus: SHARED.uFocus, uCut: SHARED.uCut },
    vertexShader: `attribute vec3 color; attribute vec3 beam; varying vec3 vC, vB, vN, vV, vP;
      void main() {
        vC = color; vB = beam; vec4 p = vec4(position, 1.0); vec3 n = normal;
        #ifdef USE_INSTANCING
          p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
        #endif
        p = modelMatrix * p; vP = p.xyz; vN = normalize(mat3(modelMatrix) * n); vV = cameraPosition - p.xyz;
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: `uniform float uTime, uCalm, uGlow, uWindows, uCut; uniform vec3 uFocus; uniform vec4 uShaft; varying vec3 vC, vB, vN, vV, vP;
      float h(vec3 p) { return fract(sin(dot(p, vec3(41.3, 289.1, 97.7))) * 43758.5); }
      float noise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h(i), h(i + vec3(1, 0, 0)), f.x), mix(h(i + vec3(0, 1, 0)), h(i + vec3(1, 1, 0)), f.x), f.y),
                   mix(mix(h(i + vec3(0, 0, 1)), h(i + vec3(1, 0, 1)), f.x), mix(h(i + vec3(0, 1, 1)), h(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
      void main() {
        float face = abs(dot(normalize(vN), normalize(vV)));
        float now = uTime * (1.0 - uCalm);
        float dust = 0.62 + 0.38 * noise(vP * 1.6 + vec3(now * 0.12, -now * 0.09, now * 0.07)) + 0.25 * (noise(vP * 5.0 - now * 0.15) - 0.5);
        float a = pow(face, 1.7) * vB.x * vB.x * dust * (vB.z > 1.5 ? uShaft.a : mix(uGlow, uWindows, vB.z));
        // Never a veil over the player.
        if (uCut > 0.5) a *= 1.0 - 0.6 * smoothstep(2.4, 0.6, length(vP.xz - uFocus.xz));
        gl_FragColor = vec4(vC * (vB.z > 1.5 ? uShaft.rgb : vec3(1.0)) * a, 1.0);
      }`,
    blending: AdditiveBlending, depthWrite: false, transparent: true, side: DoubleSide,
  });
  beamMat.name = "kit-beam";
  return beamMat;
}

/** A lit material with its own maps (floors, walls) that still honours the cutaway. */
export function litMaterial(options, { cut = true } = {}) {
  const mat = new MeshStandardMaterial(options);
  return cut ? withCutaway(mat, { cut }) : mat;
}

// ─── Canvas textures ───────────────────────────────────────────────────────

const textureCache = new Map();
/** Procedural maps are painted at this fraction of full size on weak hardware. */
let textureScale = 1;
/** Everything already on the graphics card is painted again at the new size. */
export function setTextureScale(scale) {
  if (scale === textureScale) return;
  textureScale = scale;
  for (const tex of textureCache.values()) tex.dispose();
}

/**
 * A texture that paints its canvas when the graphics card asks for it and lets
 * the canvas go once it is sent. Whatever the card has dropped since (see
 * `keepTextures`) is painted again the next time it is drawn.
 */
function paintedTexture(paint) {
  const tex = new CanvasTexture(null);
  let canvas = null;
  Object.defineProperty(tex.source, "data", { configurable: true, get: () => (canvas ??= paint()), set: (value) => { canvas = value; } });
  tex.onUpdate = () => {
    if (canvas) { canvas.width = 0; canvas.height = 0; }
    canvas = null;
  };
  return tex;
}

/** The pictures of the last few rooms stay on the graphics card; older ones make way. */
const ROOMS_KEPT = 3;
const roomTextures = [];
/** Call with a new room once it is built. Returns the textures it shows. */
export function keepTextures(scene) {
  const maps = new Set();
  scene.traverse((o) => { for (const m of [o.material].flat()) if (m?.map) maps.add(m.map); });
  roomTextures.push(maps);
  if (roomTextures.length > ROOMS_KEPT) for (const tex of roomTextures.shift()) if (!roomTextures.some((kept) => kept.has(tex))) tex.dispose();
  return maps;
}
export const css = (hex, a = 1) => {
  const r = (hex >> 16) & 255;
  const g = (hex >> 8) & 255;
  const b = hex & 255;
  return a >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${a})`;
};

export function makeCanvas(w, h = w) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

/**
 * Cached canvas texture. `draw(ctx, w, h)` runs when the texture is first shown,
 * and again if it comes back after a long absence, so it must not keep state.
 * @param {string} key
 */
export function canvasTexture(key, w, h, draw, { srgb = true, repeat = false, aniso = 8 } = {}) {
  const hit = textureCache.get(key);
  if (hit) return hit;
  const tex = paintedTexture(() => {
    const canvas = makeCanvas(Math.max(8, Math.round(w * textureScale)), Math.max(8, Math.round(h * textureScale)));
    const ctx = canvas.getContext("2d", { willReadFrequently: repeat });
    if (!repeat) ctx.scale(canvas.width / w, canvas.height / h);
    // Tiling surfaces work per pixel, so they get the real canvas size; pictures
    // draw in their nominal units.
    draw(ctx, repeat ? canvas.width : w, repeat ? canvas.height : h);
    return canvas;
  });
  if (srgb) tex.colorSpace = SRGBColorSpace;
  if (repeat) {
    tex.wrapS = RepeatWrapping;
    tex.wrapT = RepeatWrapping;
  }
  tex.anisotropy = aniso;
  textureCache.set(key, tex);
  return tex;
}

export const FONT_DISPLAY = '"Marcellus", "Palatino Linotype", serif';
export const FONT_SCRIPT = '"Yellowtail", "Brush Script MT", cursive';
export const FONT_UI = '"Figtree Variable", "Figtree", system-ui, sans-serif';

/** Canvas text needs the faces loaded before the first sign is drawn. */
export async function loadKitFonts() {
  if (!document.fonts?.load) return;
  await Promise.race([
    Promise.all([
      document.fonts.load(`64px ${FONT_DISPLAY}`),
      document.fonts.load(`64px ${FONT_SCRIPT}`),
      document.fonts.load(`700 64px ${FONT_UI}`),
    ]).catch(() => {}),
    new Promise((r) => setTimeout(r, 2500)),
  ]);
}

// ─── Prop builder ──────────────────────────────────────────────────────────

/**
 * Things on this layer hang over the guests' heads: the polished floor reflects them, and a camera low enough to
 * look up at them sees them. The walk's own camera is above the ceiling and looks down through it (see Stage.render).
 */
export const OVERHEAD = 2;

/**
 * A moulding: the `profile` [[out, y], …], listed from the foot up, carried along a `plan` [[x, z], …]. Walking east it
 * faces south, so a plan that goes round a room clockwise from its south-west corner faces into the room. UVs run in tiles along the
 * plan and 0 to 1 up the profile. Corners are mitred; `smooth` rounds them and the profile, `closed` joins the ends.
 */
export function moulding(plan, profile, { closed = false, smooth = false } = {}) {
  const n = plan.length; const last = closed ? n : n - 1;
  const step = (i) => { const a = plan[(i + n) % n]; const b = plan[(i + 1) % n]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l, l]; };
  const position = []; const uv = []; const index = []; let along = 0;
  const up = [0]; for (let j = 1; j < profile.length; j += 1) up.push(up[j - 1] + Math.hypot(profile[j][0] - profile[j - 1][0], profile[j][1] - profile[j - 1][1]));
  for (let i = 0; i <= last; i += 1) {
    const before = step(closed ? i - 1 : Math.max(0, i - 1)); const after = step(closed ? i : Math.min(n - 2, i));
    let x = before[0] + after[0]; let z = before[1] + after[1]; const l = Math.hypot(x, z) || 1; x /= l; z /= l;
    const mitre = 1 / Math.max(0.35, x * after[0] + z * after[1]); const [px, pz] = plan[i % n];
    profile.forEach(([out, y], j) => { position.push(px + x * out * mitre, y, pz + z * out * mitre); uv.push(along, up[j] / up[up.length - 1]); });
    along += after[2];
  }
  const m = profile.length;
  for (let i = 0; i < last; i += 1) for (let j = 0; j < m - 1; j += 1) { const a = i * m + j; index.push(a, a + m, a + m + 1, a, a + m + 1, a + 1); }
  let geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(position), 3)); geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2)); geometry.setIndex(index);
  if (!smooth) geometry = geometry.toNonIndexed();
  geometry.computeVertexNormals();
  return geometry;
}

const tmpColor = new Color();
const tmpMatrix = new Matrix4();
const tmpQuat = new Quaternion();
const tmpEuler = new Euler();
const ONE = new Vector3(1, 1, 1);

function matrixFrom({ at = [0, 0, 0], rot = null, scale = null } = {}) {
  const q = rot ? tmpQuat.setFromEuler(tmpEuler.set(rot[0], rot[1], rot[2])) : tmpQuat.identity();
  const s = scale == null ? ONE : (Array.isArray(scale) ? new Vector3(...scale) : new Vector3(scale, scale, scale));
  return new Matrix4().compose(new Vector3(...at), q, s);
}

/**
 * Accumulates coloured primitives and merges them into one geometry per finish.
 *
 * Shared options on every primitive: `at [x,y,z]` (centre), `rot [x,y,z]`
 * radians, `scale`, `color` hex, `mat` finish name, `boost` brightness for
 * `mat: "glow"` (above 1 blooms), `grad` second hex to fade to at the top.
 * `mat: "facade"` also takes `style` (a FACADES name), `bay`, `storey` and `lit`.
 */
export class PropBuilder {
  constructor(name = "prop") {
    this.name = name;
    this.rand = seeded(name);
    this._parts = new Map();
    this._pictures = [];
    this._skies = [];
    this._own = [];
    this._stack = [new Matrix4()];
    this.lights = [];
    this.halos = [];
    this.moving = [];
    /** Darken toward the floor so props sit in the room. 0 turns it off. */
    this.grounding = 0.32;
    /** Garden lamps after dark on whatever is added while it is set: `(x, y, z, nx, ny, nz)` gives how strongly, 0 to 1. */
    this.flood = null;
    this.shadow = true;
    /** Hangs under the ceiling: see OVERHEAD. */
    this.overhead = false;
    /** How far what is added shines by the light the floor throws back, 0 to 1: for a ceiling, which no lamp here reaches. */
    this.bounce = 0;
    this.blob = null;
  }

  get _top() { return this._stack[this._stack.length - 1]; }

  /** Run `fn` inside a transform: `p.group({ at, rot, scale }, () => {...})`. */
  group(transform, fn) {
    this._stack.push(this._top.clone().multiply(matrixFrom(transform)));
    fn(this);
    this._stack.pop();
    return this;
  }

  /** Repeat `fn(i)` n times around the Y axis at a radius. */
  radial(n, radius, fn, { y = 0, start = 0, face = true } = {}) {
    for (let i = 0; i < n; i += 1) {
      const a = start + (i / n) * Math.PI * 2;
      this.group({
        at: [Math.sin(a) * radius, y, Math.cos(a) * radius],
        rot: face ? [0, a, 0] : null,
      }, () => fn(i, a));
    }
    return this;
  }

  /** Mirror across X: runs `fn(1)` and `fn(-1)`. */
  mirror(fn) { fn(1); fn(-1); return this; }

  add(geometry, opts = {}) {
    const { color = 0xffffff, grad = null, mat = "satin", boost = 1 } = opts;
    let geo = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    for (const key of Object.keys(geo.attributes)) {
      if (key !== "position" && key !== "normal") geo.deleteAttribute(key);
    }
    geo.morphAttributes = {};
    const count = geo.attributes.position.count;
    const colors = new Float32Array(count * 3);
    tmpColor.set(color).multiplyScalar(boost);
    // Whites stop short of paper white, or lamps blow them out.
    const peak = Math.max(tmpColor.r, tmpColor.g, tmpColor.b);
    if (mat !== "glow" && mat !== "window" && peak > 0.72) tmpColor.multiplyScalar(0.72 / peak);
    const { r, g, b } = tmpColor;
    let r2 = r; let g2 = g; let b2 = b; let minY = 0; let spanY = 1;
    if (grad != null) {
      const c2 = new Color(grad).multiplyScalar(boost);
      r2 = c2.r; g2 = c2.g; b2 = c2.b;
      geo.computeBoundingBox();
      minY = geo.boundingBox.min.y;
      spanY = Math.max(1e-4, geo.boundingBox.max.y - minY);
    }
    const pos = geo.attributes.position;
    for (let i = 0; i < count; i += 1) {
      const t = grad != null ? (pos.getY(i) - minY) / spanY : 0;
      colors[i * 3] = r + (r2 - r) * t;
      colors[i * 3 + 1] = g + (g2 - g) * t;
      colors[i * 3 + 2] = b + (b2 - b) * t;
    }
    geo.setAttribute("color", new BufferAttribute(colors, 3));
    const facade = mat === "facade";
    if (facade) geo.computeVertexNormals();
    const finish = facade ? [opts.bay ?? 0.4, opts.storey ?? 0.36, FACADES[opts.style ?? "punched"] + (opts.lit ?? 0.45)] : FINISHES[mat];
    if (!finish && mat !== "glass") throw new Error(`kit: ${this.name} uses unknown finish "${mat}"`);
    if (finish) {
      const surf = new Float32Array(count * 3);
      for (let i = 0; i < count; i += 1) surf.set(finish, i * 3);
      geo.setAttribute("surf", new BufferAttribute(surf, 3));
    }
    const local = matrixFrom(opts);
    tmpMatrix.multiplyMatrices(this._top, local);
    const flip = tmpMatrix.determinant() < 0;
    geo.applyMatrix4(tmpMatrix);
    if (flip) geo = flipWinding(geo);
    if (this.grounding && finish && mat !== "glow" && mat !== "leaf") ground(geo, this.grounding);
    if (this.flood && finish && !facade && finish[2] === 0) flood(geo, this.flood);
    if (this.bounce && finish && !facade && finish[2] === 0) for (let i = 0; i < count; i += 1) geo.attributes.surf.setZ(i, this.bounce);
    const batch = finish && !facade && mat !== "leaf" ? "solid" : mat;
    if (!this._parts.has(batch)) this._parts.set(batch, []);
    this._parts.get(batch).push(geo);
    geometry.dispose?.();
    return this;
  }

  /** Box centred on `at`. `bevel` rounds the edges and catches highlights. */
  box(w, h, d, opts = {}) {
    const { bevel = Math.min(w, h, d) * 0.12, seg = 2 } = opts;
    const geo = bevel > 0.004
      ? new RoundedBoxGeometry(w, h, d, seg, Math.min(bevel, Math.min(w, h, d) / 2 - 1e-4))
      : new BoxGeometry(w, h, d);
    return this.add(geo, opts);
  }

  /** Box standing on `at`'s y rather than centred on it. */
  block(w, h, d, opts = {}) {
    const [x = 0, y = 0, z = 0] = opts.at ?? [];
    return this.box(w, h, d, { ...opts, at: [x, y + h / 2, z] });
  }

  cyl(rTop, rBottom, h, opts = {}) {
    return this.add(new CylinderGeometry(rTop, rBottom, h, opts.seg ?? 20, 1, opts.open ?? false), opts);
  }

  /** Cylinder standing on `at`'s y. */
  post(r, h, opts = {}) {
    const [x = 0, y = 0, z = 0] = opts.at ?? [];
    return this.cyl(opts.rTop ?? r, r, h, { ...opts, at: [x, y + h / 2, z] });
  }

  sphere(r, opts = {}) {
    return this.add(new SphereGeometry(r, opts.seg ?? 18, Math.ceil((opts.seg ?? 18) * 0.66),
      0, Math.PI * 2, opts.from ?? 0, opts.to ?? Math.PI), opts);
  }

  capsule(r, length, opts = {}) {
    return this.add(new CapsuleGeometry(r, length, 6, opts.seg ?? 14), opts);
  }

  cone(r, h, opts = {}) { return this.add(new ConeGeometry(r, h, opts.seg ?? 20), opts); }

  torus(r, tube, opts = {}) {
    return this.add(new TorusGeometry(r, tube, opts.tubeSeg ?? 8, opts.seg ?? 28, opts.arc ?? Math.PI * 2), opts);
  }

  disc(r, opts = {}) {
    return this.add(new CircleGeometry(r, opts.seg ?? 28), { rot: [-Math.PI / 2, 0, 0], ...opts });
  }

  blobby(r, opts = {}) {
    const geo = new IcosahedronGeometry(r, opts.detail ?? 1);
    const pos = geo.attributes.position;
    const seed = Math.floor(this.rand() * 9999);
    for (let i = 0; i < pos.count; i += 1) {
      const k = 1 + (hash2(Math.round(pos.getX(i) * 97), Math.round(pos.getY(i) * 89 + pos.getZ(i) * 83), seed) - 0.5)
        * (opts.rough ?? 0.3);
      pos.setXYZ(i, pos.getX(i) * k, pos.getY(i) * k, pos.getZ(i) * k);
    }
    geo.computeVertexNormals();
    return this.add(geo, opts);
  }

  /** Revolve a profile of [radius, y] pairs. */
  lathe(profile, opts = {}) {
    return this.add(new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), opts.seg ?? 28), opts);
  }

  /** Extrude a closed outline of [x, y] pairs (or a Shape) along Z, centred. */
  extrude(outline, depth, opts = {}) {
    const shape = outline instanceof Shape ? outline : new Shape(outline.map(([x, y]) => new Vector2(x, y)));
    const bevel = opts.bevel ?? 0;
    const geo = new ExtrudeGeometry(shape, {
      depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2,
      curveSegments: opts.curveSeg ?? 14,
    });
    geo.translate(0, 0, -depth / 2);
    return this.add(geo, opts);
  }

  /** A moulding along a plan (see `moulding`); give it a `material` to use its UVs. */
  sweep(plan, profile, { closed, smooth, material = null, ...opts } = {}) {
    const geometry = moulding(plan, profile, { closed, smooth });
    return material ? this.own(geometry, material, opts) : this.add(geometry, opts);
  }

  /** Tube through a list of [x, y, z] points: cables, neon, rails. */
  tube(points, r = 0.03, opts = {}) {
    const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)), opts.closed ?? false,
      "catmullrom", opts.tension ?? 0.5);
    return this.add(new TubeGeometry(curve, opts.steps ?? points.length * 6, r, opts.seg ?? 6, opts.closed ?? false), opts);
  }

  /**
   * A flat picture: screens, menus, playing surfaces, posters.
   * `draw(ctx, w, h)` paints it once per `key`. `lit: true` shades it with the
   * room; otherwise it emits (`boost` above 1 blooms). `night: true` is for
   * beams of light, which the sun washes out, and `day: true` for what needs the sun.
   * `hours` names the other ways to follow the day (see HOURLY), `tint` colours a
   * picture painted in white, and `add: true` lays it on as light.
   */
  picture(w, h, { key, draw, res = 256, lit = false, night = false, day = false, hours = day ? "day" : night ? "night" : "", tint = null, add = false, boost = 1, finish = {}, ...opts }) {
    this._pictures.push({
      key, w, h, lit, hours, tint, add, boost, finish, draw,
      res: [Math.round(res), Math.round((res * h) / w)],
      matrix: this._top.clone().multiply(matrixFrom(opts)),
      transparent: opts.transparent ?? false,
      double: opts.double ?? false, join: opts.join ?? false,
    });
    return this;
  }

  /**
   * The hour's sky through a window, `w` × `h`, or half a disc of radius `round`. `horizon` is the height
   * at which the sky meets the ground and `far` how far back the eye stands: more of it, less sky. `eye` moves
   * it sideways, so that several panes share one sky.
   */
  sky(w, h, { horizon = 0, far = 8, eye = 0, round = 0, ...opts } = {}) {
    const geometry = round ? new CircleGeometry(round, 36, 0, Math.PI) : new PlaneGeometry(w, h);
    geometry.applyMatrix4(tmpMatrix.multiplyMatrices(this._top, matrixFrom(opts)));
    const from = new Vector3(eye, horizon, far).applyMatrix4(this._top);
    const look = geometry.attributes.position.clone();
    for (let i = 0; i < look.count; i += 1) look.setXYZ(i, look.getX(i) - from.x, look.getY(i) - from.y, look.getZ(i) - from.z);
    geometry.setAttribute("look", look);
    this._skies.push(geometry);
    return this;
  }

  /** Geometry with a material of its own that nobody disposes of, such as window glass on the city (vegas/pane.js). */
  own(geometry, material, opts = {}) {
    geometry.applyMatrix4(tmpMatrix.multiplyMatrices(this._top, matrixFrom(opts)));
    this._own.push({ geometry, material, cast: false, receive: false });
    return this;
  }

  /**
   * A view of things out there, painted twice: `draw(false)` in plain daylight, which the hour tints, and
   * `draw(true)` as nothing but its lamps, which come on over it after dark. Clear canvas is sky.
   */
  view(w, h, { key, draw, at = [0, 0, 0], boost = 1, ...opts }) {
    this.picture(w, h, { key, draw: draw(false), hours: "outside", transparent: true, at, ...opts });
    return this.picture(w, h, { key: `${key}-lit`, draw: draw(true), night: true, add: true, transparent: true, boost, at, ...opts });
  }

  /**
   * Real light request. The room lights the nearest few to the player. `from: "window"` is light through
   * glass, its own colour after dark and daylight by day; `from: "sun"` is the sky's at every hour.
   */
  light(opts) {
    const at = new Vector3(...(opts.at ?? [0, 1, 0])).applyMatrix4(this._top);
    this.lights.push({ at, color: opts.color ?? PAL.goldLight, intensity: opts.intensity ?? 6, distance: opts.distance ?? 6, from: opts.from ?? null });
    return this.halo({ at: opts.at, color: opts.color, size: opts.halo ?? 1.2, alpha: opts.haloAlpha ?? 0.35, _abs: at });
  }

  /**
   * A visible shaft of light from `at` down (local -Y) for `h`, `r0` wide at the
   * lamp and `r1` at the far end. `rot` aims it. `alpha` 0.05–0.25 reads as haze.
   * `night: true` fades it out in daylight; `sun: true` is the sky's own light, in the hour's colour. Works inside `move`.
   */
  beam({ r0 = 0.12, r1 = 0.9, h = 3, color = PAL.goldLight, alpha = 0.14, night = false, sun = false, seg = 20, ...opts } = {}) {
    const geo = new CylinderGeometry(r0, r1, h, seg, 6, true).toNonIndexed();
    geo.translate(0, -h / 2, 0);
    const n = geo.attributes.position.count;
    const colors = new Float32Array(n * 3); const data = new Float32Array(n * 3);
    tmpColor.set(sun ? 0xffffff : color).multiplyScalar(alpha * 2);
    for (let i = 0; i < n; i += 1) {
      const t = -geo.attributes.position.getY(i) / h;
      tmpColor.toArray(colors, i * 3);
      data.set([Math.min(1, t * 14) * Math.max(0, 1 - t) ** 0.8, t, sun ? 2 : night ? 1 : 0], i * 3);
    }
    geo.deleteAttribute("uv");
    geo.setAttribute("color", new BufferAttribute(colors, 3));
    geo.setAttribute("beam", new BufferAttribute(data, 3));
    geo.applyMatrix4(tmpMatrix.multiplyMatrices(this._top, matrixFrom(opts)));
    if (!this._parts.has("beam")) this._parts.set("beam", []);
    this._parts.get("beam").push(geo);
    return this;
  }

  /** Soft additive glow sprite. Cheap; use freely on lamps and neon. `night` and `sun` as for a beam. */
  halo(opts) {
    const at = opts._abs ?? new Vector3(...(opts.at ?? [0, 1, 0])).applyMatrix4(this._top);
    if (opts.size === 0) return this;
    this.halos.push({ at: at.clone(), color: opts.color ?? PAL.goldLight, size: opts.size ?? 1, alpha: opts.alpha ?? 0.4, flicker: opts.flicker ?? 0, source: opts.sun ? 2 : opts.night ? 1 : 0 });
    return this;
  }

  /**
   * A part that moves. `build(sub)` models it around its own origin; `tick(obj,
   * t, i)` runs every frame with the object, the time and the instance index.
   * `still` is for lights that sweep, flash or change: the time they hold at
   * for a guest who asked for reduced motion.
   */
  move(transform, build, tick, still = null) {
    const sub = new PropBuilder(`${this.name}:m${this.moving.length}`);
    sub.grounding = 0;
    build(sub);
    this.moving.push({ matrix: this._top.clone().multiply(matrixFrom(transform)), prop: sub.finish(), tick, still });
    return this;
  }

  /** Corners added so far. */
  get corners() { let n = this._pictures.length * 4; for (const list of this._parts.values()) for (const g of list) n += g.attributes.position.count; return n; }

  /**
   * Small parts that each go their own way, in one draw: birds, puffs of mist. `builds` model them one after the other around the origin, all of one
   * finish or all with the same picture; `pose(matrices, t, obj)` says every frame where each is. `reach`: [x, y, z, radius] of the space they stay in.
   */
  swarm(builds, reach, pose) {
    const ends = []; const places = builds.map(() => new Matrix4()); let rest = null; const point = new Vector3();
    return this.move({}, (sub) => { sub.shadow = this.shadow; for (const build of builds) { build(sub); ends.push(sub.corners); } }, (o, t) => {
      const { geometry } = o.children[0].children[0]; const { position, normal } = geometry.attributes;
      if (!rest) { rest = [position.array.slice(), normal.array.slice()]; position.setUsage(DynamicDrawUsage); normal.setUsage(DynamicDrawUsage); geometry.boundingSphere = new Sphere(new Vector3(...reach), reach[3]); }
      pose(places, t, o); let i = 0;
      ends.forEach((end, k) => { for (; i < end; i += 1) { point.fromArray(rest[0], i * 3).applyMatrix4(places[k]).toArray(position.array, i * 3); point.fromArray(rest[1], i * 3).transformDirection(places[k]).toArray(normal.array, i * 3); } });
      position.needsUpdate = normal.needsUpdate = true;
    });
  }

  finish() {
    const buckets = [];
    for (const [mat, list] of this._parts) {
      const geometry = list.length === 1 ? list[0] : mergeGeometries(list, false);
      geometry.computeBoundingSphere();
      buckets.push({
        geometry, material: mat === "beam" ? beamMaterial() : finishMaterial(mat),
        cast: this.shadow && mat !== "glass" && mat !== "beam",
        receive: mat !== "beam",
      });
    }
    if (this._skies.length) buckets.push({ geometry: this._skies.length === 1 ? this._skies[0] : mergeGeometries(this._skies, false), material: skyMaterial(), cast: false, receive: false });
    buckets.push(...this._own);
    // Pictures that say `join` and are of one material lie in one draw.
    const joined = new Map();
    for (const pic of this._pictures) {
      const geometry = new PlaneGeometry(pic.w, pic.h);
      geometry.applyMatrix4(pic.matrix); const material = pictureMaterial(pic);
      if (pic.join && joined.has(material)) { joined.get(material).push(geometry); continue; }
      const bucket = { geometry, material, cast: false, receive: pic.lit }; buckets.push(bucket); if (pic.join) joined.set(material, [geometry]);
    }
    for (const [material, list] of joined) if (list.length > 1) buckets.find((b) => b.material === material).geometry = mergeGeometries(list, false);
    return {
      name: this.name, buckets, lights: this.lights, halos: this.halos, moving: this.moving, blob: this.blob, overhead: this.overhead,
    };
  }
}

/** A pane of the hour's sky, exactly as the dome paints it out of doors. */
let skyMat = null;
function skyMaterial() {
  if (skyMat) return skyMat;
  skyMat = new ShaderMaterial({
    uniforms: SKY, fog: false,
    vertexShader: `attribute vec3 look; varying vec3 vLook;
      void main() {
        vec4 p = vec4(position, 1.0); vLook = look;
        #ifdef USE_INSTANCING
          p = instanceMatrix * p; vLook = mat3(instanceMatrix) * vLook;
        #endif
        vLook = mat3(modelMatrix) * vLook; gl_Position = projectionMatrix * modelViewMatrix * p;
      }`,
    fragmentShader: `${SKY_GLSL}
      varying vec3 vLook;
      void main() {
        gl_FragColor = vec4(skyAt(normalize(vLook)), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  skyMat.name = "kit-sky";
  return skyMat;
}

function pictureMaterial(pic) {
  // The size is part of the name, so one key can serve boards of several shapes.
  const size = pic.res.join("x");
  const id = `pic:${pic.key}:${size}:${pic.lit}:${pic.hours}:${pic.tint}:${pic.add}:${pic.boost}:${pic.double}`;
  const hit = materialCache.get(id);
  if (hit) return hit;
  // A prop may have put a sheet of its own under the plain key first.
  const map = textureCache.get(`pic:${pic.key}`) ?? canvasTexture(`pic:${pic.key}:${size}`, pic.res[0], pic.res[1], pic.draw);
  const side = pic.double ? DoubleSide : undefined;
  let mat;
  if (pic.lit && pic.hours !== "day") {
    mat = litMaterial({ map, roughness: 0.6, transparent: pic.transparent, ...pic.finish, ...(side ? { side } : {}) });
  } else {
    mat = withCutaway(new MeshBasicMaterial({ map, transparent: pic.transparent, ...(side ? { side } : {}) }), { hours: pic.hours });
    mat.color.set(pic.tint ?? 0xffffff).multiplyScalar(pic.boost);
    if (pic.add) mat.blending = AdditiveBlending;
  }
  if (pic.transparent) mat.depthWrite = false;
  materialCache.set(id, mat);
  return mat;
}

function flipWinding(geo) {
  for (const name of Object.keys(geo.attributes)) {
    const attr = geo.attributes[name];
    const n = attr.itemSize;
    const arr = attr.array;
    for (let i = 0; i < attr.count; i += 3) {
      for (let k = 0; k < n; k += 1) {
        const a = arr[(i + 1) * n + k];
        arr[(i + 1) * n + k] = arr[(i + 2) * n + k];
        arr[(i + 2) * n + k] = a;
      }
    }
  }
  return geo;
}

/** Garden lamps after dark: how strongly each point is lit, kept where the glow of a lamp would be, below nought. */
function flood(geometry, strength) {
  const pos = geometry.attributes.position; const nor = geometry.attributes.normal; const { surf } = geometry.attributes;
  for (let i = 0; i < pos.count; i += 1) surf.setZ(i, -Math.min(1.5, Math.max(0, strength(pos.getX(i), pos.getY(i), pos.getZ(i), nor.getX(i), nor.getY(i), nor.getZ(i)))));
}

/** Bake a soft darkening near the floor into the vertex colours. */
function ground(geometry, amount) {
  const pos = geometry.attributes.position;
  const col = geometry.attributes.color;
  for (let i = 0; i < pos.count; i += 1) {
    const y = pos.getY(i);
    if (y > 0.7) continue;
    const k = 1 - amount * (1 - Math.max(0, y) / 0.7) ** 2;
    col.setXYZ(i, col.getX(i) * k, col.getY(i) * k, col.getZ(i) * k);
  }
}

// ─── Registry and instancing ───────────────────────────────────────────────

const registry = new Map();
const built = new Map();

/** Register a prop. `build(p, variant)` receives a PropBuilder. */
export function defineProp(name, build, meta = {}) {
  if (registry.has(name)) throw new Error(`Two props are called "${name}"`);
  registry.set(name, { build, meta });
}

export function hasProp(name) { return registry.has(name); }
/** Build (once) and return a prop. `variant` is any JSON-able value passed to the builder. */
export function getProp(name, variant = undefined) {
  const key = variant === undefined ? name : `${name}?${JSON.stringify(variant)}`;
  const hit = built.get(key);
  if (hit) return hit;
  const def = registry.get(name);
  if (!def) throw new Error(`kit: unknown prop "${name}"`);
  const p = new PropBuilder(key);
  def.build(p, variant ?? {});
  const prop = p.finish();
  built.set(key, prop);
  return prop;
}

/**
 * Instance one prop at many places.
 * @param {{x:number,y?:number,z:number,ry?:number,scale?:number,tint?:number}[]} places
 * @returns {{ group: Group, lights: object[], halos: object[], tickers: Function[] }}
 */
export function instanceProp(prop, places) {
  const group = new Group();
  group.name = prop.name;
  const matrices = places.map((p) => matrixFrom({
    at: [p.x, p.y ?? 0, p.z], rot: [0, p.ry ?? 0, 0], scale: p.scale ?? null,
  }));
  const tinted = places.some((p) => p.tint != null);
  for (const bucket of prop.buckets) {
    let mesh;
    if (places.length === 1 && !tinted) {
      mesh = new Mesh(bucket.geometry, bucket.material);
      mesh.applyMatrix4(matrices[0]);
    } else {
      mesh = new InstancedMesh(bucket.geometry, bucket.material, places.length);
      matrices.forEach((m, i) => {
        mesh.setMatrixAt(i, m);
        if (tinted) mesh.setColorAt(i, tmpColor.set(places[i].tint ?? 0xffffff));
      });
      mesh.computeBoundingSphere();
    }
    if (prop.overhead) mesh.layers.set(OVERHEAD);
    mesh.castShadow = bucket.cast && !prop.overhead;
    mesh.receiveShadow = bucket.receive;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    group.add(mesh);
  }
  const lights = [];
  const halos = [];
  const tickers = [];
  matrices.forEach((m, i) => {
    for (const l of prop.lights) lights.push({ ...l, at: l.at.clone().applyMatrix4(m) });
    for (const h of prop.halos) halos.push({ ...h, size: h.size * (places[i].scale ?? 1), at: h.at.clone().applyMatrix4(m) });
    for (const part of prop.moving) {
      const holder = new Group();
      holder.applyMatrix4(m.clone().multiply(part.matrix));
      const inner = instanceProp(part.prop, [{ x: 0, z: 0 }]);
      const pivot = new Group();
      pivot.add(inner.group);
      holder.add(pivot);
      group.add(holder);
      holder.updateMatrixWorld(true);
      for (const l of inner.lights) lights.push({ ...l, at: l.at.applyMatrix4(holder.matrixWorld) });
      if (part.tick && inner.halos.length) {
        // Glows that travel with the part they belong to.
        const cloud = haloCloud(inner.halos);
        cloud.userData.owned = true;
        pivot.add(cloud);
      } else for (const h of inner.halos) halos.push({ ...h, at: h.at.applyMatrix4(holder.matrixWorld) });
      tickers.push(...inner.tickers);
      if (part.tick) tickers.push((t, dt) => part.tick(pivot, part.still != null && SHARED.uCalm.value ? part.still : t, i, dt));
    }
  });
  return { group, lights, halos, tickers };
}

// ─── Halos ─────────────────────────────────────────────────────────────────

/** One draw call for every soft glow in a scene. */
export function haloCloud(halos) {
  if (!halos.length) return null;
  const n = halos.length;
  const geo = new BufferGeometry();
  const position = new Float32Array(n * 3);
  const color = new Float32Array(n * 3);
  const data = new Float32Array(n * 4);
  halos.forEach((h, i) => {
    h.at.toArray(position, i * 3);
    tmpColor.set(h.color).toArray(color, i * 3);
    data.set([h.size, h.alpha, h.flicker ?? 0, h.source ?? 0], i * 4);
  });
  geo.setAttribute("position", new BufferAttribute(position, 3));
  geo.setAttribute("color", new BufferAttribute(color, 3));
  geo.setAttribute("data", new BufferAttribute(data, 4));
  const mat = new ShaderMaterial({
    uniforms: { uTime: SHARED.uTime, uCalm: SHARED.uCalm, uScale: HALO_SCALE, uGlow: SHARED.uGlow, uWindows: SHARED.uWindows, uShaft: SHARED.uShaft },
    vertexShader: `attribute vec3 color; attribute vec4 data; varying vec3 vC; varying float vA;
      uniform float uTime, uCalm, uScale, uGlow, uWindows; uniform vec4 uShaft;
      void main() {
        vC = data.w > 1.5 ? uShaft.rgb : color;
        float f = data.z * (1.0 - uCalm) > 0.0 ? 1.0 - data.z * step(0.82, fract(sin(floor(uTime * 9.0) + position.x * 7.0 + position.z) * 43758.5)) : 1.0;
        vA = data.y * f * (data.w > 1.5 ? uShaft.a : data.w > 0.5 ? uWindows : uGlow);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        // A glow on a moving part grows and shrinks with the part.
        gl_PointSize = min(data.x * length(modelMatrix[0].xyz) * uScale * projectionMatrix[1][1] / max(0.1, -mv.z), 512.0);
      }`,
    fragmentShader: `varying vec3 vC; varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float g = pow(max(0.0, 1.0 - d), 2.6);
        gl_FragColor = vec4(vC * g * vA, 1.0);
      }`,
    blending: AdditiveBlending, depthWrite: false, transparent: true,
  });
  const points = new Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 5;
  return points;
}
/** Half the drawing-buffer height; the stage keeps it current. */
export const HALO_SCALE = { value: 450 };

// ─── Signs ─────────────────────────────────────────────────────────────────

/**
 * Lettering as a glowing panel.
 * style: "neon" (script tube), "caps" (engraved serif), "marquee" (bulb frame).
 */
function signCanvas(text, { style = "caps", color = PAL.goldLight, back = null, width = 1024 } = {}) {
  const font = style === "neon" ? FONT_SCRIPT : (style === "ui" ? `700 1px ${FONT_UI}`.replace("700 1px ", "") : FONT_DISPLAY);
  const measure = makeCanvas(8).getContext("2d");
  const size = 150;
  const weight = style === "ui" ? "700 " : "";
  measure.font = `${weight}${size}px ${font}`;
  const spacing = style === "caps" ? size * 0.09 : 0;
  const label = style === "caps" || style === "marquee" ? text.toUpperCase() : text;
  const textW = measure.measureText(label).width + spacing * label.length;
  const pad = style === "marquee" ? 90 : 70;
  const w = Math.ceil(textW + pad * 2);
  const h = Math.ceil(size * 1.25 + pad);
  const paint = () => {
    const k = Math.min(1, width / w) * textureScale;
    const canvas = makeCanvas(Math.ceil(w * k), Math.ceil(h * k));
    const ctx = canvas.getContext("2d");
    ctx.scale(k, k);
    if (back != null) {
      ctx.fillStyle = css(back);
      ctx.beginPath();
      ctx.roundRect(6, 6, w - 12, h - 12, style === "marquee" ? 40 : 18);
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = css(PAL.gold);
      ctx.stroke();
    }
    if (style === "marquee") {
      ctx.fillStyle = "#fff3cf";
      const bulbs = Math.round((w + h) / 26);
      for (let i = 0; i < bulbs * 2; i += 1) {
        const per = 2 * (w - 60 + h - 60);
        let d = (i / (bulbs * 2)) * per;
        let x = 30; let y = 30;
        if (d < w - 60) { x += d; } else if ((d -= w - 60) < h - 60) { x = w - 30; y += d; }
        else if ((d -= h - 60) < w - 60) { x = w - 30 - d; y = h - 30; } else { d -= w - 60; y = h - 30 - d; }
        ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill();
      }
    }
    ctx.font = `${weight}${size}px ${font}`;
    ctx.textBaseline = "middle";
    if ("letterSpacing" in ctx) ctx.letterSpacing = `${spacing}px`;
    const x = (w - textW) / 2 + spacing / 2;
    const y = h / 2 + size * 0.04;
    if (style === "neon") {
      ctx.lineJoin = "round";
      for (const [lw, a] of [[34, 0.12], [22, 0.18], [13, 0.4]]) {
        ctx.lineWidth = lw; ctx.strokeStyle = css(color, a); ctx.strokeText(label, x, y);
      }
      ctx.lineWidth = 6; ctx.strokeStyle = css(color); ctx.strokeText(label, x, y);
      ctx.fillStyle = "#fffaf0"; ctx.fillText(label, x, y);
    } else {
      ctx.shadowColor = css(color, 0.8); ctx.shadowBlur = 18 * k;
      ctx.fillStyle = css(color); ctx.fillText(label, x, y);
      ctx.shadowBlur = 0;
    }
    return canvas;
  };
  return { paint, aspect: w / h };
}

/** Sign mesh `height` units tall, centred, facing +Z. */
export function signMesh(text, { height = 0.8, boost = 1.5, double = false, ...opts } = {}) {
  const key = `sign:${text}:${JSON.stringify(opts)}`;
  let tex = textureCache.get(key);
  if (!tex) {
    const { paint, aspect } = signCanvas(text, opts);
    tex = paintedTexture(paint);
    tex.colorSpace = SRGBColorSpace;
    tex.anisotropy = 8;
    tex.userData.aspect = aspect;
    textureCache.set(key, tex);
  }
  const { aspect } = tex.userData;
  const mat = withCutaway(new MeshBasicMaterial({
    map: tex, transparent: true, depthWrite: opts.back != null, ...(double ? { side: DoubleSide } : {}),
  }));
  mat.color.setScalar(boost);
  const mesh = new Mesh(new PlaneGeometry(height * aspect, height), mat);
  mesh.name = `sign:${text}`;
  mesh.userData.width = height * aspect;
  return mesh;
}
