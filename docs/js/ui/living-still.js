/**
 * Brings a still to life: its own water bends and glitters, steam climbs and tears,
 * flames lick, curtains lift and lamps breathe, all by redrawing the picture itself
 * a little differently each frame. Every rhythm comes from wandering noise, so there
 * is no loop to spot. Needs real graphics hardware; without it the CSS air in
 * venue-sets.js does the work.
 */
import { reducedMotion } from "../settings.js";
import { graphicsQuality, wantsSolid } from "./wheel-dice-kit.js";
import { TILE, waterTile } from "./water-tile.js";

/**
 * What lives in each still, in pixels of the 1200 by 800 picture.
 * `water`: [left, top, right, bottom, horizon] and `blue`, how far its blue stands clear of the red and the green.
 * `steam`: [x, y, half width, height] · `flames`, `lamps`: [x, y, radius] · `cloth`: [left, top, right, bottom].
 * `deep`: the whole picture is under water.
 */
const SCENES = {
  "pool-ring": { water: [0, 436, 1200, 800, 380], blue: [0.24, 1.14] },
  "pool-hot_tubs": { water: [80, 400, 1120, 800, 300], blue: [0.1, 0.93], steam: [600, 600, 420, 520], flames: [[294, 150, 34], [240, 380, 14], [982, 382, 14]], lamps: [[470, 142, 60], [608, 160, 60], [736, 142, 60]], cloth: [[80, 60, 260, 380], [310, 60, 440, 380]] },
  "pool-cabanas": { flames: [[1122, 318, 48], [826, 482, 20]], lamps: [[382, 308, 80], [612, 340, 80], [818, 308, 80]], cloth: [[104, 130, 196, 760], [930, 130, 1080, 760]] },
  "pool-beach_rave": { lamps: [[600, 320, 210], [730, 470, 90], [470, 470, 90], [600, 585, 170]], flames: [[56, 476, 60], [1144, 476, 60]] },
  "pool-reef": { deep: 1 },
  "pool-beach_club": { lamps: [[728, 270, 170], [588, 288, 40], [856, 286, 40], [290, 288, 40]], flames: [] },
};

const FRAGMENT = `precision highp float;
  uniform sampler2D still, tile; uniform float t; uniform vec4 water, steam, flames[4], lamps[4], cloth[2]; uniform vec3 clear; uniform float deep; varying vec2 uv;
  float wet(vec3 c, vec2 p) {
    vec2 in0 = smoothstep(water.xy, water.xy + 6.0, p), in1 = 1.0 - smoothstep(water.zw - 6.0, water.zw, p);
    return smoothstep(clear.y, clear.y + 0.12, c.b - c.r) * smoothstep(0.0, 0.05, c.b - c.g * clear.z) * in0.x * in0.y * in1.x;
  }
  vec4 T(vec2 p) { return texture2D(tile, p); }
  vec3 S(vec2 p) { return texture2D(still, clamp(p / vec2(1200.0, 800.0), 0.001, 0.999)).rgb; }
  float wander(float seed) { return T(vec2(t * 0.071 + seed * 0.37, seed * 0.61)).a; }
  void main() {
    vec2 p = vec2(uv.x, 1.0 - uv.y) * vec2(1200.0, 800.0), from = p;
    for (int i = 0; i < 2; i++) if (cloth[i].z > 0.0) {
      // Hung from the top: the hem moves most, and a breath of air runs across the folds.
      vec2 k = (p - cloth[i].xy) / (cloth[i].zw - cloth[i].xy);
      float held = smoothstep(-0.25, 0.2, k.x) * (1.0 - smoothstep(0.8, 1.25, k.x)) * smoothstep(0.0, 1.0, k.y) * (1.0 - smoothstep(0.98, 1.06, k.y));
      from.x += held * ((wander(2.0 + float(i)) - 0.45) * 26.0 + 3.0 * sin(k.y * 5.0 - t * 0.9 + float(i)) * wander(5.0 + float(i)));
    }
    if (deep > 0.0) { vec2 q = p / 620.0; from += (T(q * 0.31 + t * vec2(0.011, 0.017)).rg - 0.5) * vec2(17.0, 11.0) + (T(q * 0.8 - t * vec2(0.019, 0.012)).rg - 0.5) * 5.0; }
    float heat = 0.0;
    for (int i = 0; i < 4; i++) if (flames[i].z > 0.0) {
      vec2 k = (p - flames[i].xy) / flames[i].z; float up = 0.6 - k.y;
      float held = (1.0 - smoothstep(0.5, 1.15, abs(k.x))) * smoothstep(0.0, 0.5, up) * (1.0 - smoothstep(1.7, 2.3, up));
      vec2 lick = T(vec2(k.x * 0.09 + float(i) * 0.3, k.y * 0.09 + t * 0.46)).rg - 0.5;
      from += held * flames[i].z * vec2(lick.x * 1.1 * up, lick.y * 0.8 * up);
      heat += exp(-dot(k, k) * 0.12) * (T(vec2(t * 0.31 + float(i) * 0.21, 0.3)).a - 0.45) * 0.34;
    }
    vec3 col = S(from);
    float own = clear.x > 0.5 ? wet(col, p) : 0.0;
    if (own > 0.0) {
      float away = max(p.y - clear.x, 8.0); vec2 q = vec2((p.x - 600.0) / away, 260.0 / away) * 1.35;
      vec4 a = T(q * 0.19 + t * vec2(0.013, 0.021)), b = T(q * 0.43 + t * vec2(-0.017, 0.012) + 0.4);
      vec2 bend = (a.rg + b.rg * 0.7 - 0.85) * vec2(30.0, 13.0) * smoothstep(20.0, 300.0, away);
      vec3 seen = S(p + bend); float there = wet(seen, p + bend);
      col = mix(col, seen, own * there);
      float net = smoothstep(0.7, 1.0, T(q * 0.21 + bend * 0.002 + t * vec2(0.008, -0.011)).b) * smoothstep(0.3, 0.8, T(q * 0.13 - t * 0.012).a);
      float glint = smoothstep(0.62, 0.84, T(q * vec2(1.3, 2.9) + t * vec2(0.05, -0.034)).a) * smoothstep(0.5, 0.75, b.a) * smoothstep(0.55, 0.8, T(q * vec2(0.23, 0.6) - t * vec2(0.011, 0.02)).a);
      col += own * (net * vec3(0.12, 0.3, 0.3) + glint * vec3(0.5, 0.55, 0.5));
    }
    for (int i = 0; i < 4; i++) if (lamps[i].z > 0.0) {
      vec2 k = (p - lamps[i].xy) / lamps[i].z; heat += exp(-dot(k, k) * 1.6) * (wander(9.0 + float(i)) - 0.45) * 0.42;
    }
    col *= 1.0 + heat * vec3(1.0, 0.86, 0.6);
    if (deep > 0.0) {
      // Shafts lean out from the surface and pass through each other; the floor gets their net.
      float lean = (p.x - 520.0) / (p.y + 520.0), down = 1.0 - smoothstep(0.0, 760.0, p.y);
      float shaft = smoothstep(0.42, 0.9, T(vec2(lean * 0.95 + t * 0.006, 0.13 + t * 0.009)).a) * 0.7 + smoothstep(0.5, 0.95, T(vec2(lean * 2.1 - t * 0.008, 0.61 - t * 0.007)).a) * 0.5;
      col += vec3(0.32, 0.62, 0.66) * shaft * down * 0.42;
      float away = max(p.y - 380.0, 10.0); vec2 f = vec2((p.x - 600.0) / away, 260.0 / away);
      float net = smoothstep(0.6, 1.0, T(f * 0.24 + t * vec2(0.012, 0.007)).b) * smoothstep(0.55, 1.0, T(f * 0.31 - t * vec2(0.009, 0.012)).b + 0.25);
      col += vec3(0.4, 0.72, 0.7) * net * smoothstep(440.0, 640.0, p.y) * 0.34;
    }
    if (steam.z > 0.0) {
      // Climbs quicker the higher it gets, and is torn apart on the way.
      vec2 k = vec2((p.x - steam.x) / steam.z, (steam.y - p.y) / steam.w);
      float rise = pow(max(k.y, 0.0), 0.8);
      vec2 s = vec2(k.x * 0.42 + (T(vec2(rise * 0.3 - t * 0.02, 0.2)).a - 0.5) * rise * 0.5, rise * 0.55 - t * 0.055);
      float puff = T(s).a * 0.62 + T(s * 2.3 + vec2(t * 0.011, -t * 0.03)).a * 0.38;
      float body = smoothstep(0.46, 0.86, puff) * smoothstep(-0.12, 0.12, k.y) * (1.0 - smoothstep(0.25, 1.0, k.y)) * (1.0 - smoothstep(0.35, 1.0, abs(k.x) + rise * 0.1));
      col = mix(col, vec3(1.0, 0.95, 0.92), body * 0.42);
    }
    gl_FragColor = vec4(col, 1.0);
  }`;

/** WebGL 1 repeats only powers of two, so the tile is stretched to one. Wraps at the edges as the tile does. */
const SIDE = 256;
function squareTile() {
  const from = waterTile(); const out = new Uint8Array(SIDE * SIDE * 4);
  for (let y = 0; y < SIDE; y += 1) for (let x = 0; x < SIDE; x += 1) {
    const u = (x * TILE) / SIDE; const v = (y * TILE) / SIDE; const x0 = u | 0; const y0 = v | 0; const x1 = (x0 + 1) % TILE; const y1 = (y0 + 1) % TILE; const fx = u - x0; const fy = v - y0;
    for (let c = 0; c < 4; c += 1) out[(y * SIDE + x) * 4 + c] = (from[(y0 * TILE + x0) * 4 + c] * (1 - fx) + from[(y0 * TILE + x1) * 4 + c] * fx) * (1 - fy) + (from[(y1 * TILE + x0) * 4 + c] * (1 - fx) + from[(y1 * TILE + x1) * 4 + c] * fx) * fy;
  }
  return out;
}

const SHARPNESS = { low: 600, medium: 800, high: 1200, ultra: 1200 };

/**
 * Lay the living picture over its still. Nothing happens if this still has no scene
 * or the machine is better off without it.
 * @param {HTMLElement} stage holds the still @param {string} id the still's name @param {string} url
 * @param {{ _loop: Function, _onStop: Function }} host
 */
export function enliven(stage, id, url, host) {
  const scene = SCENES[id];
  if (!scene || reducedMotion()) return;
  let begun = false;
  host._loop(() => {
    if (begun) return false;
    begun = true;
    if (wantsSolid()) begin(stage, scene, url, host);
    return false;
  });
}

function begin(stage, scene, url, host) {
  const canvas = Object.assign(document.createElement("canvas"), { className: "living-still" });
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!gl) return;
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, "attribute vec2 at; varying vec2 uv; void main() { uv = at * 0.5 + 0.5; gl_Position = vec4(at, 0.0, 1.0); }"], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { if (!gl.isContextLost()) console.warn("Living still:", gl.getProgramInfoLog(program), gl.getAttachedShaders(program).map((s) => gl.getShaderInfoLog(s)).join("\n")); return; }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const place = gl.getAttribLocation(program, "at");
  gl.enableVertexAttribArray(place); gl.vertexAttribPointer(place, 2, gl.FLOAT, false, 0, 0);
  const u = (name) => gl.getUniformLocation(program, name);
  const four = (list = [], n) => new Float32Array(n * 4).map((_, i) => list[i >> 2]?.[i & 3] ?? 0);
  const [l = 0, t = 0, r = 0, b = 0, horizon = 0] = scene.water ?? [];
  gl.uniform4f(u("water"), l, t, r, b); gl.uniform3f(u("clear"), horizon, ...(scene.blue ?? [0, 0]));
  gl.uniform1f(u("deep"), scene.deep ?? 0);
  gl.uniform4f(u("steam"), ...(scene.steam ?? [0, 0, 0, 0]));
  gl.uniform4fv(u("flames"), four(scene.flames, 4)); gl.uniform4fv(u("lamps"), four(scene.lamps, 4)); gl.uniform4fv(u("cloth"), four(scene.cloth, 2));
  const texture = (unit, name, wrap, fill) => {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [key, value] of [[gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    fill(); gl.uniform1i(u(name), unit);
  };
  const time = u("t");
  let gone = false;
  canvas.addEventListener("webglcontextlost", () => { gone = true; canvas.remove(); stage.classList.remove("is-living"); });
  host._onStop(() => { gone = true; gl.getExtension("WEBGL_lose_context")?.loseContext(); canvas.remove(); });

  const image = new Image();
  image.onload = () => {
    if (gone) return;
    texture(0, "still", gl.CLAMP_TO_EDGE, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image));
    texture(1, "tile", gl.REPEAT, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SIDE, SIDE, 0, gl.RGBA, gl.UNSIGNED_BYTE, squareTile()));
    stage.querySelector("img, svg")?.after(canvas);
    stage.classList.add("is-living");
    let width = 0;
    host._loop(() => {
      if (gone) return false;
      const want = Math.min(SHARPNESS[graphicsQuality() ?? "high"] ?? 1200, Math.round(stage.clientWidth * Math.min(2, window.devicePixelRatio || 1)));
      if (want && want !== width) { width = want; canvas.width = want; canvas.height = Math.round(want / 1.5); gl.viewport(0, 0, canvas.width, canvas.height); }
      gl.uniform1f(time, (performance.now() / 1000) % 7200);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return true;
    });
  };
  image.src = url;
}
