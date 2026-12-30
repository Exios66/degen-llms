/**
 * The screens of the slot machines and the lines of the betting board. Their pictures lie together on one sheet (scripts/realism/props/art2.py draws it); here the reels
 * in them turn, stop one after the other, now and then nearly win, and turn again. It all happens in the shader: a hall full of machines costs nothing more.
 * Each machine keeps its own time by the place it stands on. A guest who asked for less motion sees them at rest.
 */
import { SHARED } from "../kit.js";

/** On the sheet, in parts of its width and height from the upper left corner. */
const SHEET = [4096, 3072];
const SCREEN = [640, 800];
const REELS = [24, 128, 616, 592];
const LEFT = [0.2531, 0.4113, 0.5695, 0.7277];
const TOP = 0.0015;
const TOPS = [[0.0011, 0.8133], [0.1593, 0.8133], [0.3175, 0.8133], [0.4757, 0.8133]];
const ODDS = [0.6339, 0.8133];

/** Which symbols (of reels_c.webp, four across and three down) each of the four games has. */
const SYMBOLS = [[0, 1, 3, 2, 8], [10, 8, 11, 5, 7], [4, 7, 0, 2, 6], [6, 9, 1, 5, 11]];
const f = (n) => n.toFixed(5);

const HEAD = `
  uniform sampler2D tReels; uniform float uReelTime, uReelCalm; varying float vMachine;
  float reelDice(vec3 p) { p = fract(p * vec3(0.1031, 0.1130, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
  /** How far a reel has turned after a share x of its spin: quick from the start, soft into its stop, a hair too far and back. */
  float reelTurn(float x) { float e = 1.0 - pow(1.0 - x, 1.7); return e + 0.012 * sin(x * 3.14159) * step(0.8, x); }
  vec4 reelSymbol(vec2 at, int game, float seed, vec2 dx, vec2 dy) {
    float row = floor(at.y); vec2 cell = vec2(at.x, at.y - row); float pick = reelDice(vec3(row, seed, float(game) * 7.0 + 1.0)); int n = int(pick * 4.999);
    ${SYMBOLS.map((list, g) => `${g ? "else " : ""}if (game == ${g}) n = ${list.map((s, i) => (i < 4 ? `n == ${i} ? ${s} : ` : s)).join("")};`).join("\n    ")}
    vec2 q = (cell - vec2(0.5)) / vec2(0.98, 0.75) + 0.5; if (q.x < 0.02 || q.x > 0.98 || q.y < 0.02 || q.y > 0.98) return vec4(0.0);
    vec2 to = (vec2(float(n % 4), float(n / 4)) + q) / vec2(4.0, 3.0); return textureGrad(tReels, to, dx, dy);
  }
  vec3 reelScreens(vec2 uv, vec3 seen) {
    vec2 p = fract(uv); float now = uReelTime * (1.0 - uReelCalm); int game = -1;
    if (p.y < 0.27) { ${LEFT.map((x, i) => `if (p.x > ${f(x)} && p.x < ${f(x + SCREEN[0] / SHEET[0])}) game = ${i};`).join(" ")} }
    if (game >= 0) {
      float left = game == 0 ? ${f(LEFT[0])} : game == 1 ? ${f(LEFT[1])} : game == 2 ? ${f(LEFT[2])} : ${f(LEFT[3])};
      vec2 px = (p - vec2(left, ${f(TOP)})) * vec2(${f(SHEET[0])}, ${f(SHEET[1])}); vec2 size = vec2(${f((REELS[2] - REELS[0]) / 5)}, ${f((REELS[3] - REELS[1]) / 3)}); vec2 at = (px - vec2(${f(REELS[0])}, ${f(REELS[1])})) / size;
      vec2 gx = dFdx(uv) * vec2(${f(SHEET[0])}, ${f(SHEET[1])}) / size / vec2(3.92, 2.25), gy = dFdy(uv) * vec2(${f(SHEET[0])}, ${f(SHEET[1])}) / size / vec2(3.92, 2.25);
      float seed = floor(vMachine * 97.0) + float(game) * 13.0, period = 7.5 + 4.0 * fract(vMachine * 7.3 + float(game) * 0.37), clock = now / period + vMachine * 5.0 + 0.8, round_ = floor(clock), t = mix((clock - round_) * period, 5.0, uReelCalm);
      bool lucky = reelDice(vec3(seed, round_, 3.0)) > 0.72; float after = t - 3.1;
      if (at.x > 0.02 && at.x < 4.98 && at.y > 0.02 && at.y < 2.98) {
        float reel = floor(at.x), ends = 1.25 + 0.42 * reel, x = clamp(t / ends, 0.0, 1.0), steps = 14.0 + 7.0 * reel, go = steps * reelTurn(x), speed = x < 1.0 ? steps * 1.7 * pow(1.0 - x, 0.7) / ends : 0.0;
        float s = seed * 5.0 + reel; vec2 in_ = vec2(fract(at.x), at.y - round_ * steps - go); float blur = min(speed * 0.028, 0.9); vec4 a = vec4(0.0); for (int i = 0; i < 4; i += 1) a += reelSymbol(in_ + vec2(0.0, (float(i) - 1.5) * blur * 0.33), game, s, gx, gy) * 0.25;
        float mid = abs(at.y - 1.5) / 1.5; vec3 paper = mix(vec3(0.93, 0.89, 0.79), vec3(0.72, 0.62, 0.47), smoothstep(0.2, 1.0, mid)); float shade = 1.0 - 0.72 * mid * mid * mid;
        if (lucky && after > 0.0 && abs(at.y - 1.5) < 0.5) paper = mix(paper, vec3(1.0, 0.72, 0.18), 0.35 + 0.35 * sin(now * 9.0));
        vec3 c = mix(paper, a.rgb / max(a.a, 1e-3), a.a) * shade; float seam = smoothstep(0.0, 0.035, min(in_.x, 1.0 - in_.x)); c *= mix(0.12, 1.0, seam);
        float line = smoothstep(0.022, 0.008, abs(at.y - 1.5)); c = mix(c, lucky && after > 0.0 ? vec3(1.0, 0.9, 0.35) * (1.0 + 0.6 * sin(now * 9.0)) : vec3(0.95, 0.07, 0.04), line * 0.85); return c;
      }
      // The frame round the reels breathes, the name above them glows a little more when something is won.
      return seen * (1.0 + 0.10 * sin(now * 2.1 + vMachine * 40.0) * smoothstep(120.0, 60.0, px.y) + (lucky && after > 0.0 ? 0.35 * (0.5 + 0.5 * sin(now * 9.0)) * smoothstep(130.0, 90.0, px.y) : 0.0));
    }
    // A band of light walks over the lit heads.
    if (p.y > ${f(TOPS[0][1])} && p.x < 0.6317) { float x = fract((p.x - 0.0011) / 0.1582), band = fract(now * 0.16 + vMachine * 3.0) * 2.6 - 0.8; return seen * (1.0 + 0.55 * exp(-pow((x - band) * 5.0, 2.0))); }
    // The board turns its lines like a clock its leaves.
    if (p.x > ${f(ODDS[0])} && p.x < 0.7899 && p.y > ${f(ODDS[1])} && p.y < 0.9302) {
      float y = (p.y - ${f(ODDS[1])}) * 3072.0, lines = (y - 20.0) / 56.0; if (lines > 0.0 && lines < 6.0) { float k = floor(now / 3.5), u = smoothstep(0.0, 0.16, fract(now / 3.5) - floor(lines) * 0.09); float in_ = fract(lines), leaf = u < 0.5 ? 1.0 - 2.0 * u : 2.0 * u - 1.0; float back = (in_ - 0.5) / max(leaf, 0.04) + 0.5; if (back < 0.0 || back > 1.0) return vec3(0.004, 0.005, 0.008); float from = mod(floor(lines) + k + step(0.5, u), 6.0); vec2 to = vec2(p.x, ${f(ODDS[1])} + (20.0 + 56.0 * (from + back)) / 3072.0); return textureGrad(emissiveMap, to, dFdx(uv), dFdy(uv)).rgb; }
    }
    return seen;
  }`;

/** @param {object} material one made by worldMaterial, its emissive picture the sheet @param {object} reels texture of the symbols */
export function turning(material, reels) {
  const { onBeforeCompile, customProgramCacheKey } = material;
  material.onBeforeCompile = (shader, renderer) => {
    onBeforeCompile.call(material, shader, renderer); Object.assign(shader.uniforms, { tReels: { value: reels }, uReelTime: SHARED.uTime, uReelCalm: SHARED.uCalm });
    shader.vertexShader = shader.vertexShader.replace("void main() {", `varying float vMachine;
      void main() {
        #if defined(USE_BATCHING)
          vMachine = fract(dot(getBatchingMatrix(getIndirectIndex(gl_DrawID))[3].xz, vec2(0.3719, 0.6173)));
        #elif defined(USE_INSTANCING)
          vMachine = fract(dot(instanceMatrix[3].xz, vec2(0.3719, 0.6173)));
        #else
          vMachine = fract(dot(floor(position.xz), vec2(0.3719, 0.6173)) * 0.0);
        #endif`);
    shader.fragmentShader = shader.fragmentShader.replace("void main() {", `${HEAD}\nvoid main() {`).replace("#include <emissivemap_fragment>", `
      #ifdef USE_EMISSIVEMAP
        totalEmissiveRadiance *= reelScreens(vEmissiveMapUv, texture2D(emissiveMap, vEmissiveMapUv).rgb);
      #endif`);
  };
  material.customProgramCacheKey = () => `${customProgramCacheKey.call(material)}:reels`; return material;
}
