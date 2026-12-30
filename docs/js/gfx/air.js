/**
 * What hangs in the air of a room: dust in the lamplight, petals, embers, snow,
 * bubbles, fireflies. One draw call of points in a box that follows the player
 * and wraps, so a handful of motes fills a whole room.
 */
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, NormalBlending, Points, ShaderMaterial, Vector3,
} from "../../vendor/three.bundle.js";
import { prefersReducedMotion } from "./stage.js";
import { HALO_SCALE, SHARED, seeded } from "./kit.js";

/**
 * `n` motes, `size` in tiles, `fall` tiles a second (negative rises), `drift`
 * sideways wander, `spin` flutter of flat things, `twinkle` 0..1, `top` height
 * of the box, `solid` draws paint rather than light.
 */
const KINDS = {
  dust: { n: 150, size: 0.05, fall: 0.03, drift: 0.35, twinkle: 0.7, alpha: 0.5, colors: [0xffe6b8, 0xffd08a], top: 4 },
  glitter: { n: 170, size: 0.055, fall: 0.25, drift: 0.3, twinkle: 1, alpha: 0.9, colors: [0xffd98a, 0xff8ad0, 0x9ae8ff], top: 5 },
  confetti: { n: 130, size: 0.09, fall: 0.6, drift: 0.5, spin: 1, alpha: 1, colors: [0xffd98a, 0xff5a7a, 0x4ad8d0, 0x9a6aff, 0xffffff], top: 6, solid: true },
  petals: { n: 60, size: 0.1, fall: 0.32, drift: 0.9, spin: 1, alpha: 1, colors: [0xffb0c8, 0xffd4e0, 0xff8aa8], top: 5, solid: true },
  leaves: { n: 34, size: 0.12, fall: 0.35, drift: 1.1, spin: 1, alpha: 1, colors: [0x8ab050, 0xc8a04a, 0x6a9040], top: 5, solid: true },
  embers: { n: 70, size: 0.055, fall: -0.7, drift: 0.7, twinkle: 0.8, alpha: 1, colors: [0xffb050, 0xff7a30, 0xffd080], top: 5 },
  snow: { n: 220, size: 0.07, fall: 0.5, drift: 0.5, alpha: 0.9, colors: [0xffffff, 0xd8f0ff], top: 6 },
  bubbles: { n: 90, size: 0.09, fall: -0.45, drift: 0.3, twinkle: 0.3, ring: 1, alpha: 0.8, colors: [0xaef4ff, 0xe0ffff], top: 5 },
  fireflies: { n: 40, size: 0.1, fall: 0, drift: 1.4, twinkle: 1, alpha: 1, colors: [0xe8ff8a, 0xc8f060], top: 2.6 },
  mist: { n: 26, size: 3.4, fall: 0, drift: 0.8, alpha: 0.05, colors: [0xffffff], top: 1.4 },
  steam: { n: 34, size: 1.8, fall: -0.3, drift: 0.4, alpha: 0.06, colors: [0xffffff, 0xe8fff4], top: 3 },
};
export const AIR_KINDS = Object.keys(KINDS);

const BOX = 22;

/** @param {{ kind: string, n?: number, color?: number, alpha?: number, night?: boolean }} spec @param {number} share */
export function airCloud(spec, share = 1) {
  const kind = { ...KINDS[spec.kind], ...spec };
  const n = Math.round(kind.n * share);
  if (!n) return null;
  const rand = seeded(`air:${spec.kind}`);
  const geo = new BufferGeometry();
  const position = new Float32Array(n * 3); const seed = new Float32Array(n * 3); const color = new Float32Array(n * 3);
  const palette = (spec.color != null ? [spec.color] : kind.colors).map((c) => new Color(c));
  for (let i = 0; i < n; i += 1) {
    position.set([rand() * BOX, rand() * kind.top, rand() * BOX], i * 3);
    seed.set([rand(), rand(), 0.6 + rand() * 0.8], i * 3);
    palette[i % palette.length].toArray(color, i * 3);
  }
  geo.setAttribute("position", new BufferAttribute(position, 3));
  geo.setAttribute("seed", new BufferAttribute(seed, 3));
  geo.setAttribute("color", new BufferAttribute(color, 3));
  const mat = new ShaderMaterial({
    uniforms: {
      // With reduced motion the motes hang where they are.
      uTime: prefersReducedMotion() ? { value: 20 } : SHARED.uTime, uScale: HALO_SCALE, uWindows: SHARED.uWindows, uAt: { value: new Vector3() },
      uMove: { value: new Vector3(kind.fall, kind.drift, kind.top) }, uSize: { value: kind.size },
      uLook: { value: new Vector3(kind.twinkle ?? 0, kind.spin ?? 0, kind.ring ?? 0) }, uAlpha: { value: kind.alpha }, uNight: { value: kind.night ? 1 : 0 },
    },
    vertexShader: `attribute vec3 color; attribute vec3 seed; varying vec3 vC; varying float vA; varying float vTurn;
      uniform float uTime, uScale, uSize, uAlpha, uNight, uWindows; uniform vec3 uAt, uMove, uLook;
      void main() {
        float t = uTime * (0.6 + seed.x * 0.8) + seed.y * 40.0;
        vec3 p = position;
        p.y = mod(p.y - uTime * uMove.x * seed.z, uMove.z);
        p.x += sin(t * 0.7) * uMove.y + sin(t * 0.23 + 2.0) * uMove.y; p.z += cos(t * 0.6 + seed.x * 6.0) * uMove.y;
        p.y += uMove.x == 0.0 ? sin(t * 0.8) * 0.3 : 0.0;
        vec2 origin = uAt.xz - ${(BOX / 2).toFixed(1)};
        p.xz = origin + mod(p.xz - origin, ${BOX.toFixed(1)});
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float edge = smoothstep(0.0, 0.18, p.y / uMove.z) * smoothstep(1.0, 0.8, p.y / uMove.z);
        vA = uAlpha * edge * mix(1.0, pow(0.5 + 0.5 * sin(t * 2.6), 3.0), uLook.x) * mix(1.0, uWindows, uNight);
        vC = color; vTurn = uLook.y > 0.5 ? t * 3.0 : -1.0;
        gl_PointSize = max(1.5, uSize * seed.z * uScale * projectionMatrix[1][1] / max(0.1, -mv.z));
      }`,
    fragmentShader: `varying vec3 vC; varying float vA; varying float vTurn; uniform vec3 uLook;
      void main() {
        vec2 q = gl_PointCoord * 2.0 - 1.0; float a;
        if (vTurn >= 0.0) {
          float c = cos(vTurn), s = sin(vTurn); q = mat2(c, -s, s, c) * q; q.y /= 0.25 + 0.75 * abs(cos(vTurn * 1.7));
          a = 1.0 - smoothstep(0.7, 0.9, max(abs(q.x) * 1.2, abs(q.y) * 1.6 + abs(q.x) * 0.3));
        } else {
          float d = length(q); a = pow(max(0.0, 1.0 - d), 1.8);
          if (uLook.z > 0.5) a = smoothstep(0.6, 0.8, d) * (1.0 - smoothstep(0.85, 1.0, d)) * 0.7 + 0.8 * (1.0 - smoothstep(0.0, 0.25, length(q - vec2(-0.35, -0.35))));
        }
        a *= vA;
        ${kind.solid ? "if (a < 0.02) discard; gl_FragColor = vec4(vC * 0.75, a);" : "gl_FragColor = vec4(vC * a, 1.0);"}
        ${kind.solid ? "" : "if (a < 0.002) discard;"}
      }`,
    transparent: true, depthWrite: false, blending: kind.solid ? NormalBlending : AdditiveBlending,
  });
  const points = new Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 6;
  points.name = `air:${spec.kind}`;
  points.userData.owned = true;
  points.userData.follow = mat.uniforms.uAt.value;
  return points;
}
