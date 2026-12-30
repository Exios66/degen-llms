/**
 * One sea for everything that is in it. The wave pool's machine sends sets of
 * waves in from the back wall: a low swell that slows and stands up over the
 * beach, throws its lip along the crest, rolls in as white water and runs up the
 * sand. The surface, its foam, the wash and whoever is swimming, floating or
 * surfing all read the same functions, so they always agree.
 *
 * Those functions (SEA) are written once, in the part of GLSL that is also
 * arithmetic in JavaScript: `float` in, `float` out, no vectors. The shaders
 * take the text as it stands and `seaMaths` is the same text compiled for the
 * page.
 *
 * Coordinates: `x` runs along the shore from the middle of the pool, `s` toward
 * it, 0 where the sand begins and negative in the water. A wave is its `age` in
 * seconds, height, where it starts to break (`from`, `sb`), how far inshore the
 * break has moved a tile further along (`spread`), its slant and a seed. Nothing
 * is remembered between frames: a wave is known from the clock alone.
 */
import {
  BufferAttribute, BufferGeometry, Color, DataTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter, Mesh, PlaneGeometry, Points,
  RGBAFormat, RepeatWrapping, ShaderMaterial, Vector2, Vector3, Vector4,
} from "../../vendor/three.bundle.js";
import { HALO_SCALE, SHARED, SKY } from "./kit.js";
import { hash2, seeded } from "./hash.js";

/** How high still water stands against a floor at 0. */
export const LEVEL = -0.1;
/** Half the width of the wave pool, along the shore. */
const HALF = 7;
/** Waves that still move water, that still have foam, and whose wash may still be drying. */
const LIVE = 4; const FOAMY = 5; const WASHED = 8;
/** Ripples spreading from things that fell in. */
const RINGS = 6;
/** Falls that may pour into it. */
const FALLS = 3;
/** Things that leave a wake: the fin and the surfers. */
const WAKES = 4;

export const SEA = `
float hump(float u) { float q = exp(-2.0 * abs(u)); return 4.0 * q / ((1.0 + q) * (1.0 + q)); }
float bump(float u) { return exp(-u * u); }

float bedAt(float s) { float d = min(s, 0.0) / 2.4; return exp(-d * d) - 1.0; }
float sideAt(float x) { return 0.08 + 0.92 * smoothstep(0.0, 1.5, 7.0 - abs(x)); }

float crestAt(float a) { return 7.27 - 16.67 * exp(-0.15 * a); }
float crestSpeed(float a) { return 2.5 * exp(-0.15 * a); }
float passAt(float s) { return -log(max(0.02, 1.0 - (s + 9.4) * 0.06)) / 0.15; }

float waveAge(float x, float age, float tilt, float seed) {
  // Slower toward the sides, where the pool is shallow, so a crest bows as well as slants.
  return age - tilt * x * 0.075 - 0.0055 * x * x - 0.12 * sin(x * 0.7 + seed) - 0.05 * sin(x * 1.9 + seed * 2.3);
}
float breakAt(float x, float from, float sb, float spread, float seed) {
  return min(-1.3, sb + spread * abs(x - from) + 0.3 * sin(x * 1.1 + seed * 3.1));
}
float waveSteep(float b) { return smoothstep(-1.5, 0.05, b); }
float waveBore(float b) { return smoothstep(0.25, 1.1, b); }
float waveAmp(float x, float a, float b, float h) {
  float grown = smoothstep(0.0, 1.5, a) * mix(0.4, 1.0, smoothstep(-2.4, -0.1, b));
  return h * sideAt(x) * grown * (1.0 - 0.5 * smoothstep(0.2, 1.7, b)) * (1.0 - smoothstep(-2.3, -0.2, crestAt(a)));
}
float wavePeak(float s, float a, float b) {
  float d = s - crestAt(a);
  float back = mix(1.55, 1.05, waveSteep(b)) + 0.5 * waveBore(b);
  float face = mix(1.4, 0.4, waveSteep(b)) - 0.08 * waveBore(b);
  return hump(d / (d < 0.0 ? back : face));
}
float waveLift(float x, float s, float a, float b, float h) {
  float d = s - crestAt(a);
  float trough = 0.2 * (1.0 - 0.9 * waveBore(b)) * bump((d - 1.35) / 0.8) + 0.12 * bump((d + 2.7) / 1.1) - 0.1 * bump((d + 4.4) / 1.0);
  // Held down under the lip of the deck it comes from.
  return waveAmp(x, a, b, h) * (wavePeak(s, a, b) - trough) * mix(0.12, 1.0, smoothstep(-9.5, -7.7, s));
}
float waveLean(float x, float s, float a, float b, float h) {
  float p = wavePeak(s, a, b);
  return waveAmp(x, a, b, h) * p * p * (0.12 + 0.5 * waveSteep(b) * (1.0 - waveBore(b)));
}
float waveChurn(float x, float s, float a, float b, float h, float seed, float t) {
  float d = s - crestAt(a);
  float at = bump((d + 0.22) / 0.42) * waveBore(b) * waveAmp(x, a, b, h);
  return at * (0.16 * sin(x * 4.7 + seed * 5.0 + t * 2.3) * sin(d * 8.0 + t * 7.0 + x * 1.7) + 0.1 * sin(x * 9.1 - t * 4.1 + seed) * sin(d * 13.0 + t * 9.0));
}
float wavePush(float q, float h) { return h * (0.5 + 0.5 * tanh(q * 2.6)) * exp(-max(q, 0.0) / 2.4); }

float chopAt(float x, float s, float t) {
  float gust = 0.75 + 0.25 * sin(x * 0.31 - t * 0.23) * sin(s * 0.27 + t * 0.17);
  return gust * (0.015 * sin(1.31 * x + 0.92 * s - 1.71 * t) + 0.012 * sin(-1.93 * x + 1.57 * s - 2.23 * t + 1.3)
    + 0.01 * sin(0.71 * x - 2.63 * s - 2.09 * t + 4.1) + 0.006 * sin(3.67 * x + 2.17 * s - 3.13 * t) + 0.005 * sin(-2.89 * x - 4.31 * s - 3.71 * t + 2.0));
}
float ringAt(float r, float age, float power) {
  float d = r - 0.12 - age * 0.95;
  return power * cos(d * 9.0) * bump(d * (3.4 - min(age, 2.0))) * exp(-age * 1.15) * min(1.0, age * 8.0);
}

float runUp(float x, float h, float seed) {
  return (0.3 + 1.75 * h) * smoothstep(0.0, 3.6, 7.0 - abs(x)) * (1.0 + 0.2 * sin(x * 0.9 + seed * 1.3) + 0.12 * sin(x * 2.3 + seed * 2.9) + 0.05 * sin(x * 5.1 + seed));
}
float restEdge(float x, float t) { return -0.78 + 0.07 * sin(x * 1.3 + 0.4) + 0.045 * sin(x * 3.1 - t * 0.4) + 0.04 * sin(t * 0.7 + x * 0.6); }
float washSince(float a) { return a - passAt(-0.95); }
float washRise(float reach) { return 0.35 + reach * 1.25; }
float washEdge(float q, float reach) {
  float rise = washRise(reach);
  float u = clamp(q / rise, 0.0, 1.0);
  float w = max(q - rise, 0.0) / (0.8 + 0.6 * reach);
  return -0.95 + reach * u * (2.0 - u) * exp(-pow(w, 1.45));
}
float washLeft(float s, float q, float reach) {
  float share = clamp((s + 0.95) / max(reach, 0.01), 0.02, 1.0);
  return q - washRise(reach) - pow(-log(share), 0.69) * (0.8 + 0.6 * reach);
}
`;

const smoothstep = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/** SEA for the page. */
export const seaMaths = (() => {
  const names = [...SEA.matchAll(/^float (\w+)\(/gm)].map((m) => m[1]);
  const body = SEA.replace(/^float (\w+)\(([^)]*)\)/gm, (_, name, args) => `function ${name}(${args.replaceAll("float ", "")})`).replace(/\bfloat /g, "const ");
  const { abs, min, max, exp, log, pow, sin, cos, tanh } = Math;
  const mix = (a, b, k) => a + (b - a) * k; const clamp = (x, a, b) => min(b, max(a, x));
  return new Function("abs", "min", "max", "exp", "log", "pow", "sin", "cos", "tanh", "mix", "clamp", "smoothstep", `"use strict";${body} return { ${names.join(", ")} };`)(abs, min, max, exp, log, pow, sin, cos, tanh, mix, clamp, smoothstep);
})();
const M = seaMaths;

// ─── The wave machine ──────────────────────────────────────────────────────

/** Seconds a set takes, lull and all; when each wave of it leaves the wall and how big it means to be. */
const SET = 32;
const TIMES = [0, 4.4, 8.6, 12.9, 17.5, 24];
const SIZES = [0.44, 0.62, 0.78, 0.68, 0.5, 0.17];
/** So that a guest who walks in finds the pool working. */
const HEAD_START = 21;

const startOf = (n) => { const set = Math.floor(n / TIMES.length); const k = n - set * TIMES.length; return set * SET + TIMES[k] + (hash2(n, 1, 77) - 0.5) * 1.1 - HEAD_START; };

/** Wave number `n`: no two alike, and always the same for the same number. */
export function waveOf(n, out = {}) {
  const k = n - Math.floor(n / TIMES.length) * TIMES.length;
  const r = (i) => hash2(n, i, 77);
  // Now and then the machine skips the last big one.
  const size = k === 4 && r(9) < 0.35 ? 0.2 : SIZES[k];
  out.n = n; out.start = startOf(n); out.h = size * (0.88 + r(2) * 0.24);
  const way = r(3);
  out.from = way < 0.42 ? -HALF - r(4) : way < 0.84 ? HALF + r(4) : (r(4) - 0.5) * 5;
  out.spread = way < 0.84 ? 0.15 + r(5) * 0.13 : 0.3 + r(5) * 0.2;
  // The bigger the wave, the deeper the water it breaks in.
  out.sb = size < 0.3 ? -1.4 : -3.2 - size * 3 - r(6) * 0.8;
  out.tilt = (r(7) - 0.5) * 2; out.seed = r(8) * 40;
  return out;
}

export class Sea {
  /**
   * @param {{ x?: number, shore?: number, surf?: boolean }} [options] middle of the pool and the
   * line where its sand begins, in tiles. Without `surf` it is an ordinary pool: chop, and rings where things fall in.
   */
  constructor({ x = 0, shore = 0, surf = false } = {}) {
    this.x = x; this.shore = shore; this.surf = surf;
    this.t = 0; this.time = { value: 0 };
    /** The waves in the pool, newest first. */
    this.waves = Array.from({ length: surf ? WASHED : 0 }, () => ({ age: -1, h: 0, from: 0, sb: 0, spread: 0, tilt: 0, seed: 0, n: 0, start: 0 }));
    this.rings = Array.from({ length: RINGS }, () => ({ x: 0, s: 0, born: -99, power: 0 }));
    this._ring = 0;
    /** Whatever floats: see `buoy`. */
    this.buoys = []; this.surfers = []; this.riders = [];
    /** Where water pours into the pool: `x`, `s` and half its size each way. */
    this.falls = Array.from({ length: FALLS }, () => new Vector4()); this._falls = 0;
    /** What is cutting through it: `x`, `s`, heading and how fast, from 0 to 1. */
    this.wakes = Array.from({ length: WAKES }, () => new Vector4());
    this.uA = { value: Array.from({ length: WASHED }, () => new Vector4()) };
    this.uB = { value: Array.from({ length: WASHED }, () => new Vector4()) };
    this.uRings = { value: Array.from({ length: RINGS }, () => new Vector4(0, 0, 99, 0)) };
    this._p = { y: 0, s: 0 }; this._q = { y: 0, s: 0 };
  }

  /** Move on to clock time `t`. `calm` is for a guest who asked for reduced motion: the machine is off and the water only breathes. */
  update(t, calm = false) {
    const past = this.t;
    this.calm = calm;
    this.t = calm ? t * 0.3 : t; this.time.value = this.t;
    if (this.surf) {
      let n = Math.floor((this.t + HEAD_START) / SET) * TIMES.length + TIMES.length;
      while (startOf(n) > this.t) n -= 1;
      this.waves.forEach((w, i) => {
        if (w.n !== n - i || !w.start) waveOf(n - i, w);
        w.age = this.t - w.start; w.size = calm ? 0 : w.h;
        this.uA.value[i].set(w.age, w.size, w.from, w.sb); this.uB.value[i].set(w.spread, w.tilt, w.seed, 0);
      });
    }
    // The clock steps back when the guest asks for reduced motion. Rings from later than now would grow without end.
    for (const r of this.rings) if (r.born > this.t) r.born = -99;
    this.rings.forEach((r, i) => this.uRings.value[i].set(r.x, r.s, this.t - r.born, r.power));
    for (const b of this.buoys) b.step(this, this.t - past);
  }

  /** Something that floats about tile `x`, `z`. It moves with the sea from now on. */
  buoy(x, z, options) { const b = new Buoy(x, z, options); this.buoys.push(b); b.step(this, 99); return b; }

  /** Water comes down over tile `x`, `z`, over `w` by `d` tiles. */
  pour(x, z, w, d = 0) { this.falls[this._falls++ % FALLS].set(x - this.x, z - this.shore, w / 2, Math.max(0.05, d / 2)); }

  /** Something fell in at tile `x`, `z`. */
  splash(x, z, power = 0.05) {
    const r = this.rings[this._ring];
    this._ring = (this._ring + 1) % RINGS;
    r.x = x - this.x; r.s = z - this.shore; r.born = this.t; r.power = this.calm ? power * 0.3 : power;
  }

  /** Where the water that rests at `x`, `s` is now. */
  _point(x, s, out) {
    let y = M.chopAt(x, s, this.t); let lean = 0;
    if (this.surf) {
      y *= Math.min(1, -M.bedAt(s) * 1.6);
      for (let i = 0; i < LIVE; i += 1) {
        const w = this.waves[i]; if (!w.size) continue;
        const a = M.waveAge(x, w.age, w.tilt, w.seed); if (a <= 0) continue;
        const d = s - M.crestAt(a); if (d < -7 || d > 4.5) continue;
        const b = a - M.passAt(M.breakAt(x, w.from, w.sb, w.spread, w.seed));
        y += M.waveLift(x, s, a, b, w.size); lean += M.waveLean(x, s, a, b, w.size);
      }
    }
    for (const r of this.rings) if (this.t - r.born < 5) y += M.ringAt(Math.hypot(x - r.x, s - r.s), this.t - r.born, r.power);
    out.y = y; out.s = s + lean;
    return out;
  }

  /** Height of the surface over tile `x`, `z`, against a floor at 0. */
  height(x, z) {
    const lx = x - this.x; const want = z - this.shore; let s = want;
    // The crests lean, so the water over a spot is not quite the water that rests there.
    if (this.surf) for (let i = 0; i < 2; i += 1) s += want - this._point(lx, s, this._p).s;
    return LEVEL + this._point(lx, s, this._p).y;
  }

  /**
   * The water at tile `x`, `z`: its height `y`, slopes `sx` and `sz`, how far it stands over the bed and how it is
   * `carry`ing things toward the shore, in tiles away from where they would float in still water.
   */
  at(x, z, out = {}) {
    const e = 0.22;
    out.y = this.height(x, z);
    out.sx = (this.height(x + e, z) - this.height(x - e, z)) / (2 * e); out.sz = (this.height(x, z + e) - this.height(x, z - e)) / (2 * e);
    out.bed = this.surf ? M.bedAt(z - this.shore) : -1;
    out.carry = 0;
    if (this.surf) for (let i = 0; i < LIVE; i += 1) {
      const w = this.waves[i]; if (!w.size) continue;
      const lx = x - this.x; const a = M.waveAge(lx, w.age, w.tilt, w.seed);
      out.carry += M.wavePush(a - M.passAt(z - this.shore), M.waveAmp(lx, a, a - M.passAt(M.breakAt(lx, w.from, w.sb, w.spread, w.seed)), w.size));
    }
    return out;
  }

  /** The next crest to reach tile `x`, `z`, or the one just past: seconds until it does (negative after) and its height there. */
  crest(x, z, out = {}) {
    out.in = 99; out.h = 0; out.broken = 0;
    const lx = x - this.x; const due = M.passAt(z - this.shore);
    for (let i = 0; i < Math.min(LIVE, this.waves.length); i += 1) {
      const w = this.waves[i]; if (!w.size) continue;
      const wait = due - M.waveAge(lx, w.age, w.tilt, w.seed);
      if (wait < -1.2 || wait > out.in) continue;
      const over = due - M.passAt(M.breakAt(lx, w.from, w.sb, w.spread, w.seed));
      out.in = wait; out.h = M.waveAmp(lx, due, over, w.size); out.broken = over;
    }
    return out;
  }

  /** How far up the sand the wash has come at tile `x`, as a tile line, and how fast it is going (positive is up the beach). */
  wash(x, out = {}) {
    const lx = x - this.x; let edge = M.restEdge(lx, this.t); let speed = 0;
    for (const w of this.waves) {
      if (!w.size) continue;
      const q = M.washSince(M.waveAge(lx, w.age, w.tilt, w.seed)); if (q < 0) continue;
      const reach = M.runUp(lx, w.size, w.seed); const e = M.washEdge(q, reach);
      if (e > edge) { edge = e; speed = (e - M.washEdge(Math.max(0, q - 0.05), reach)) / 0.05; }
    }
    out.edge = this.shore + edge; out.speed = speed;
    return out;
  }
}

const TURN = Math.PI * 2;
const near = {}; const to = new Float32Array(6);
/** One spring step: `[at, speed]` in `v`, pulled to `to`. */
const spring = (v, i, to, stiff, damp, dt) => { v[i + 1] += ((to - v[i]) * stiff - v[i + 1] * damp) * dt; v[i] += v[i + 1] * dt; };

/**
 * Something afloat. The water lifts and tips it, a passing wave carries it in and lets it drift back, and its own
 * weight makes it late for all of that. `x`, `y`, `z` are how far it is from its place in still water; `turn`, `pitch`
 * and `roll` are about south, east and south.
 */
export class Buoy {
  /** `stiff` is how closely it follows the water, `grip` how much a wave moves it along, `tilt` how much it leans, `drift` how far it wanders, `deck` that others may sit on it. */
  constructor(x, z, { stiff = 70, damp = 9, grip = 0.9, tilt = 0.8, drift = 0.1, spin = 0, deck = false } = {}) {
    Object.assign(this, { home: { x, z }, stiff, damp, grip, tilt, drift, spin, deck });
    this.seed = hash2(Math.round(x * 10), Math.round(z * 10), 5) * TURN;
    this.v = new Float32Array(12);
  }

  get x() { return this.v[0]; } get y() { return this.v[2]; } get z() { return this.v[4]; }
  get turn() { return this.v[6]; } get pitch() { return this.v[8]; } get roll() { return this.v[10]; }

  step(sea, dt) {
    const { v, seed, home } = this; const { t } = sea;
    const at = sea.at(home.x + v[0], home.z + v[4], near);
    const x = this.drift * (Math.sin(t * 0.117 + seed) + 0.7 * Math.sin(t * 0.193 + seed * 2.3)) * 0.6;
    const z = this.drift * (Math.sin(t * 0.139 + seed * 1.7) + 0.7 * Math.sin(t * 0.083 + seed * 3.1)) * 0.4 + at.carry * this.grip;
    const turn = this.spin * (Math.sin(t * 0.071 + seed) + 0.6 * Math.sin(t * 0.127 + seed * 1.9)) + (v[1] * 0.5 + at.sx) * this.spin;
    to[0] = x; to[1] = at.y - LEVEL; to[2] = z; to[3] = turn; to[4] = Math.atan(at.sz) * -this.tilt; to[5] = Math.atan(at.sx) * this.tilt;
    // After a gap (a new room, a tab that slept) it is simply where it belongs.
    if (dt > 0.6 || dt < 0) { for (let i = 0; i < 6; i += 1) { v[i * 2] = to[i]; v[i * 2 + 1] = 0; } return; }
    const n = Math.max(1, Math.ceil(dt / 0.02));
    for (let k = 0; k < n; k += 1) {
      spring(v, 0, to[0], 7, 4, dt / n); spring(v, 2, to[1], this.stiff, this.damp, dt / n); spring(v, 4, to[2], 16, 5, dt / n);
      spring(v, 6, to[3], 3, 2.4, dt / n); spring(v, 8, to[4], 46, 7, dt / n); spring(v, 10, to[5], 46, 7, dt / n);
    }
  }
}

/** The sea of the room an object is in. A part finds it on its first frame there. */
export function seaOf(o) {
  let top = o;
  while (top.parent) top = top.parent;
  return top.userData.sea ?? null;
}

// ─── Sheets the shaders read ───────────────────────────────────────────────

const SHEET = 256;
let sheet = null;
/**
 * One tile that repeats without a seam. Red and green: slopes of small ripples. Blue: lace, the threads left when foam
 * drains from a web of cells. Alpha: soft clouds.
 */
export function seaSheet() {
  if (sheet) return sheet;
  const n = SHEET; const rand = seeded("sea-sheet");
  const wave = Float32Array.from({ length: n }, (_, i) => Math.sin((i / n) * Math.PI * 2));
  const sum = (count, lo, hi, fall) => Array.from({ length: count }, () => {
    const a = rand() * Math.PI * 2; const k = lo + (hi - lo) * rand() ** 1.6;
    const kx = Math.round(Math.cos(a) * k); const ky = Math.round(Math.sin(a) * k); const size = Math.max(1, Math.hypot(kx, ky));
    return { kx, ky, size, at: Math.floor(rand() * n), amp: size ** -fall };
  });
  const ripples = sum(34, 3, 26, 0.55); const clouds = sum(30, 2, 12, 0.9);
  const cells = 11; const seat = Array.from({ length: cells * cells }, () => [rand(), rand()]);
  const rows = [new Float32Array(n * n), new Float32Array(n * n), new Float32Array(n * n), new Float32Array(n * n)];
  const tall = [0, 0, 0, 0];
  for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) {
    const i = y * n + x; let sx = 0; let sy = 0; let cloud = 0;
    for (const w of ripples) { const c = wave[(w.kx * x + w.ky * y + w.at + n * 64) & (n - 1)] * w.amp; sx += (c * w.kx) / w.size; sy += (c * w.ky) / w.size; }
    for (const w of clouds) cloud += wave[(w.kx * x + w.ky * y + w.at + n * 64) & (n - 1)] * w.amp;
    const fx = (x / n) * cells; const fy = (y / n) * cells; const cx = Math.floor(fx); const cy = Math.floor(fy);
    let near = 9; let next = 9;
    for (let oy = -1; oy <= 1; oy += 1) for (let ox = -1; ox <= 1; ox += 1) {
      const [px, py] = seat[((cy + oy + cells) % cells) * cells + ((cx + ox + cells) % cells)];
      const d = Math.sqrt((cx + ox + px - fx) ** 2 + (cy + oy + py - fy) ** 2);
      if (d < near) { next = near; near = d; } else if (d < next) next = d;
    }
    rows[0][i] = sx; rows[1][i] = sy; rows[2][i] = next - near; rows[3][i] = cloud;
    tall[0] = Math.max(tall[0], Math.abs(sx)); tall[1] = Math.max(tall[1], Math.abs(sy)); tall[3] = Math.max(tall[3], Math.abs(cloud));
  }
  const data = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i += 1) {
    data[i * 4] = 127.5 + (rows[0][i] / tall[0]) * 127; data[i * 4 + 1] = 127.5 + (rows[1][i] / tall[1]) * 127;
    // Threads thick here and worn through there, never an even net.
    const cloud = rows[3][i] / tall[3];
    data[i * 4 + 2] = 255 * (1 - smoothstep(0, 0.62 + cloud * 0.75, rows[2][i])) * (0.82 + 0.18 * smoothstep(-0.5, 0.2, cloud)); data[i * 4 + 3] = 127.5 + cloud * 127;
  }
  sheet = new DataTexture(data, n, n, RGBAFormat);
  sheet.wrapS = sheet.wrapT = RepeatWrapping; sheet.magFilter = LinearFilter; sheet.minFilter = LinearMipmapLinearFilter;
  sheet.generateMipmaps = true; sheet.anisotropy = 4; sheet.needsUpdate = true;
  return sheet;
}

// ─── The surface ───────────────────────────────────────────────────────────

const POURED = `uniform vec4 uFalls[${FALLS}];
  // How far a point is from the foot of a fall, and the uneven rings that go out from it.
  float fallAt(int i, vec2 p) { return length(max(vec2(0.0), abs(p - uFalls[i].xy) - uFalls[i].zw)); }
  float pourAt(vec2 p, float t) {
    float y = 0.0;
    for (int i = 0; i < ${FALLS}; i++) if (uFalls[i].w > 0.0) { float r = fallAt(i, p); y += 0.05 * exp(-r * 0.95) * (sin(r * 6.3 - t * 5.1 + sin(p.x * 2.1 + t) * 0.7) + 0.6 * sin(r * 4.1 - t * 3.7 + 1.0)); }
    return y;
  }`;
const WAVES = `uniform vec4 uA[${WASHED}], uB[${WASHED}], uRings[${RINGS}]; uniform float uSea; ${SEA} ${POURED}
  float ageOf(int i, float x) { return waveAge(x, uA[i].x, uB[i].y, uB[i].z); }
  float brokeOf(int i, float x, float a) { return a - passAt(breakAt(x, uA[i].z, uA[i].w, uB[i].x, uB[i].z)); }`;

/** Shared by everything the water is drawn with: the light of the hour, on the scale the lit materials use. */
const LIGHT = `uniform vec3 uKey, uKeyDir, uSkyLight, uGroundLight; uniform float uWindows;
  vec3 lightOn(vec3 n) { return (mix(uGroundLight, uSkyLight, n.y * 0.5 + 0.5) + uKey * max(dot(n, uKeyDir), 0.0)) / 3.1416; }`;

const SURFACE_VERT = `${WAVES}
  uniform vec2 uAt; varying vec2 vRest; varying vec3 vW, vN; varying float vHigh, vTurn;
  vec2 lift(float x, float s) {
    float y = chopAt(x, s, uSea) * min(1.0, -bedAt(s) * 1.6), lean = 0.0;
    for (int i = 0; i < ${LIVE}; i++) {
      if (uA[i].y == 0.0) continue;
      float a = ageOf(i, x); if (a <= 0.0) continue;
      float b = brokeOf(i, x, a);
      y += waveLift(x, s, a, b, uA[i].y) + waveChurn(x, s, a, b, uA[i].y, uB[i].z, uSea); lean += waveLean(x, s, a, b, uA[i].y);
    }
    for (int i = 0; i < ${RINGS}; i++) if (uRings[i].z < 5.0) y += ringAt(distance(vec2(x, s), uRings[i].xy), uRings[i].z, uRings[i].w);
    y += pourAt(vec2(x, s), uSea);
    return vec2(y, s + lean);
  }
  vec3 point(float x, float s) {
    vec2 p = lift(x, s);
    float bed = bedAt(p.y), high = ${LEVEL.toFixed(1)} + p.x;
    // Near the sand the sea hands over to the wash, a sheet that lies on the beach and never goes through it.
    if (s > -2.4) {
      float edge = restEdge(x, uSea);
      for (int i = 0; i < ${FOAMY}; i++) if (uA[i].y > 0.0) { float q = washSince(ageOf(i, x)); if (q > 0.0) edge = max(edge, washEdge(q, runUp(x, uA[i].y, uB[i].z))); }
      float film = 0.045 * sqrt(clamp((edge - s) / 0.9, 0.0, 1.0));
      high = bed + max(max(high - bed, 0.0) * smoothstep(0.0, 0.8, edge - s), max(film, 0.007));
    }
    return vec3(x, high, p.y);
  }
  void main() {
    float x = position.x - uAt.x, s = position.z - uAt.y;
    vec3 p = point(x, s), px = point(x + 0.07, s), ps = point(x, s + 0.07);
    vRest = vec2(x, s); vN = normalize(cross(ps - p, px - p)); vHigh = p.y - ${LEVEL.toFixed(1)};
    vW = vec3(p.x + uAt.x, p.y, p.z + uAt.y);
    gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
  }`;

const SURFACE_FRAG = `precision highp float; const bool LEAN = SURF_LEAN == 1; const int OLD = LEAN ? 3 : ${FOAMY};
  // Lace left by a wave is drawn out the way the wave went, not along its crest.
  const vec2 DRAWN = vec2(0.56, 0.2);
  ${WAVES} ${LIGHT}
  uniform sampler2D uSheet; uniform vec3 uTop, uMid, uLow, uShallow, uDeep, uSpark, uSparkDir; uniform float uPoolGlow;
  uniform vec2 uAt; uniform vec4 uWakes[${WAKES}];
  uniform vec4 uLampAt[4]; uniform vec3 uLampC[4];
  varying vec2 vRest; varying vec3 vW, vN; varying float vHigh;
  void main() {
    float x = vRest.x, s = vRest.y; vec2 p = vRest; float t = uSea;
    vec3 v = normalize(cameraPosition - vW); float far = length(cameraPosition - vW);

    // The wash: where the sheet's edge is, the line of foam it carries, and how long the sand behind it has been drying.
    float edge = restEdge(x, t), line = 0.0, dry = 99.0, carried = s, left = 0.0;
    float ragged = 0.05 * (texture2D(uSheet, vec2(x * 0.31, t * 0.013)).a - 0.5) + 0.02 * (texture2D(uSheet, vec2(x * 1.3, 0.4)).a - 0.5);
    if (s > -1.9) for (int i = 0; i < ${WASHED}; i++) {
      if (uA[i].y == 0.0) continue;
      float q = washSince(ageOf(i, x)); if (q <= 0.0) continue;
      float reach = runUp(x, uA[i].y, uB[i].z), rise = washRise(reach), e = washEdge(q, reach) + ragged;
      float going = 1.0 - smoothstep(rise * 0.75, rise * 1.8, q);
      line = max(line, smoothstep(-0.015, 0.02, e - s) * (1.0 - smoothstep(0.05, 0.12 + 0.35 * going, e - s)) * (0.4 + 0.6 * going) * smoothstep(0.0, 0.3, q) * (1.0 - smoothstep(rise + 1.6, rise + 3.2, q)));
      // The high-water mark: a thread of bubbles left behind at the top.
      left = max(left, bump((s - (-0.95 + reach + ragged)) / 0.035) * smoothstep(rise, rise + 0.3, q) * exp(-(q - rise) * 0.55));
      if (e > edge) { edge = e; carried = -0.95 + (s + 0.95) * reach / max(e + 0.95, 0.12); }
      // Wet from when the sheet left it, not from when it was going to arrive.
      if (s < e) dry = 0.0; else if (q > rise && s < -0.95 + reach + ragged) dry = min(dry, max(0.0, washLeft(s, q, reach)));
    }
    float cover = s < -1.9 ? 1.0 : smoothstep(-0.012, 0.03, edge - s);

    // Ripples of three sizes crossing each other, finer than the mesh can carry.
    vec4 r1 = texture2D(uSheet, p * vec2(0.19, 0.23) + t * vec2(0.012, -0.031));
    vec4 r2 = texture2D(uSheet, p.yx * vec2(0.41, 0.36) + t * vec2(-0.045, 0.021) + 0.37);
    vec4 r3 = texture2D(uSheet, p * vec2(1.13, 0.97) + t * vec2(0.05, -0.083) + 0.71);
    vec2 rip = (r1.xy - 0.5) * 0.42 + (r2.yx - 0.5) * 0.34 + (r3.xy - 0.5) * 0.3 * (1.0 - smoothstep(9.0, 30.0, far));
    // The sand lies in bars, so the colour does not change along a ruled line.
    float bed = bedAt(s + 0.32 * sin(x * 0.7 + 1.0) + 0.17 * sin(x * 1.9 + s * 0.8)), deep = max(vW.y - bed, 0.0);
    rip *= 0.35 + 0.65 * smoothstep(0.0, 0.3, deep);
    vec3 n = normalize(normalize(vN) + vec3(rip.x, 0.0, rip.y));

    // Foam: laid by the lip and the roller where they pass, then left on the water to stretch, drain and break into lace.
    float foam = 0.0, thick = 0.0, thin = 0.0;
    vec2 gx = dFdx(p), gy = dFdy(p); float due = passAt(s);
    vec2 swirl = vec2(sin(s * 1.3 + x * 0.5 + 1.0), cos(x * 1.1 - s * 0.7)) ;
    for (int i = 0; i < OLD; i++) {
      float h = uA[i].y; if (h == 0.0) continue;
      float a = ageOf(i, x), q = a - due; if (q < -0.8 || q > 8.0) continue;
      float met = due - passAt(breakAt(x, uA[i].z, uA[i].w, uB[i].x, uB[i].z));
      float over = smoothstep(0.02, 0.5, met) * smoothstep(0.12, 0.34, h) * smoothstep(0.0, 0.6, 7.05 - abs(x)); if (over < 0.01) continue;
      // How much it left here, less with every second: in the shallows it sinks into the sand as fast as it comes.
      float old = max(q, 0.0); float most = over * (0.55 + 0.75 * h) * mix(1.0, exp(-old * 0.9), smoothstep(-3.0, -1.2, s)) * step(-0.05, q) * exp(-max(q - 0.25, 0.0) / (1.2 + 1.5 * h));
      // The crest itself, tumbling: white from the lip down to where it meets the water ahead.
      float bore = 0.0;
      if (q < 0.75) {
        vec2 roll = vec2(x * 0.55 + uB[i].z, (q * 2.2 + t * 0.55) * 0.5);
        float tumble = textureGrad(uSheet, roll, gx * 0.55, gy * 0.55).a * 0.6 + textureGrad(uSheet, roll * vec2(2.3, 1.7), gx * 1.3, gy * 1.3).a * 0.4;
        // Down to the water in front, further here and less there, so its foot is never a ruled line.
        float lobe = texture2D(uSheet, vec2(x * 0.16 + uB[i].z * 0.7, t * 0.05)).a - 0.5;
        bore = over * smoothstep(-0.44, -0.2, q + (tumble - 0.5) * 0.36 + lobe * 0.42) * (1.0 - smoothstep(0.1, 0.75, q));
        bore *= 0.72 + 0.28 * smoothstep(0.35, 0.6, tumble);
      }
      if (most < 0.04) { foam = max(foam, bore); thick = max(thick, bore); continue; }
      // What it leaves: pushed in with the wave, let go, then turned over slowly by the water.
      float drift = 0.4 * (1.0 - exp(-old * 1.1)) - 0.05 * old;
      vec2 u = vec2(x, s / (1.0 + 0.05 * old) - drift) + swirl * 0.05 * old; u = u * DRAWN + vec2(uB[i].z * 1.37, uB[i].z * 0.73);
      // Water pulls the cells of the lace about, so no two are the same shape.
      u += (texture2D(uSheet, u * 0.37).xy - 0.5) * 0.34; if (!LEAN) u += (texture2D(uSheet, u * 1.1).yx - 0.5) * 0.08;
      float grow = 1.0 / (1.0 + 0.05 * old);
      vec4 big = textureGrad(uSheet, u * grow, gx * DRAWN, gy * DRAWN); vec4 small = LEAN ? big.brag : textureGrad(uSheet, u.yx * 2.6 + 0.3, (gx * DRAWN).yx * 2.6, (gy * DRAWN).yx * 2.6);
      float full = most * (0.6 + 0.8 * big.a);
      float web = big.b * 0.62 + small.b * 0.38;
      float net = smoothstep(1.0 - full, 1.3 - full, web + 0.34 * (small.a - 0.5) + 0.3 * (big.a - 0.5));
      // Under the threads the water stays milky for a moment.
      thin = max(thin, full * 0.34 * smoothstep(0.0, 0.3, q));
      foam = max(foam, max(net * min(1.0, 0.35 + full * 1.4), bore)); thick = max(thick, bore);
    }
    for (int i = 0; i < ${RINGS}; i++) { float g = uRings[i].z; if (g > 4.0) continue; float r = distance(p, uRings[i].xy) / (0.28 + 0.34 * g);
      foam = max(foam, smoothstep(0.0, 0.5, uRings[i].w * 9.0 * exp(-r * r) * exp(-g * 0.9) - (1.0 - r3.b) * 0.55)); }
    // Under the falls it boils, and the foam is carried off from there in rags.
    for (int i = 0; i < ${FALLS}; i++) { if (uFalls[i].w == 0.0) continue; float r = fallAt(i, p); if (r > 2.6) continue;
      vec2 away = vec2(x * 0.7 + float(i) * 0.31, r * 0.62 - t * 0.21); away += (texture2D(uSheet, away * 0.41 + 0.2).xy - 0.5) * 0.3; vec4 rag = textureGrad(uSheet, away, gx * 0.7, gy * 0.7); vec4 boil = texture2D(uSheet, p * 0.9 + vec2(t * 0.37, -t * 0.29));
      float full = exp(-r * 1.25); foam = max(foam, smoothstep(1.02 - full, 1.4 - full, rag.b * 0.45 + boil.a * 0.6 + rag.a * 0.3)); }
    // Two arms of broken water behind whatever is going somewhere, and a smear between them.
    for (int i = 0; i < ${WAKES}; i++) { if (uWakes[i].w < 0.02) continue; vec2 d = vec2(x, vW.z - uAt.y) - uWakes[i].xy; vec2 to = vec2(sin(uWakes[i].z), cos(uWakes[i].z));
      float behind = 0.25 - dot(d, to), across = abs(d.x * to.y - d.y * to.x); if (behind < 0.0 || behind > 2.6) continue;
      float arm = bump((across - 0.05 - behind * 0.24) / (0.05 + 0.05 * behind)) + 0.8 * step(across, 0.05 + behind * 0.24) * exp(-behind * 1.6);
      foam = max(foam, smoothstep(0.4, 0.85, arm * exp(-behind * 0.85) * uWakes[i].w * (0.55 + 0.75 * r3.b + 0.3 * r2.a))); }
    // The sheet on the sand has lace of its own, stretched as the edge runs out and gathered as it drains.
    if (s > -1.9) {
      vec4 lace = textureGrad(uSheet, vec2(x, carried) * 0.62 + 0.17, gx * 0.62, gy * 0.62); vec4 fine = textureGrad(uSheet, vec2(carried, x) * 1.7, gx.yx * 1.7, gy.yx * 1.7);
      float web = lace.b * 0.6 + fine.b * 0.4; float inside = smoothstep(-1.5, -0.7, s) * smoothstep(0.0, 0.25, edge - s);
      foam = max(foam, inside * smoothstep(0.62, 0.95, web + 0.12 * lace.a) * 0.75);
      foam = max(foam, line * smoothstep(0.1, 0.45, fine.a * 0.6 + web * 0.8 * (0.4 + line)));
    }
    foam = clamp(foam, 0.0, 1.0);

    vec3 light = lightOn(n); vec3 flat_ = lightOn(vec3(0.0, 1.0, 0.0));
    float nv = max(dot(n, v), 0.0); float fres = 0.025 + 0.72 * pow(max(1.0 - nv, 0.0), 4.0);
    vec3 r = reflect(-v, n); r.y = abs(r.y);
    vec3 sky = mix(mix(uLow, uMid, smoothstep(0.0, 0.18, r.y)), uTop, smoothstep(0.12, 0.7, r.y));
    // Looking down a steep face you see into the wave, not off it.
    float body = 1.0 - exp(-deep * 2.9);
    vec3 water = mix(uShallow, uDeep, smoothstep(0.05, 1.0, body * (0.62 + 0.38 * r1.a)));
    float web = min(texture2D(uSheet, p * 0.3 + t * vec2(0.017, 0.011) + rip * 0.12).b, texture2D(uSheet, p.yx * 0.34 - t * vec2(0.013, 0.019) + rip * 0.12).b);
    vec3 col = water * light * 0.78;
    col += uShallow * smoothstep(0.42, 0.8, web) * (0.42 * exp(-deep * 1.1)) * flat_;
    // Light through the thin top of a wave.
    float steep = 1.0 - normalize(vN).y; float thinTop = smoothstep(0.12, 0.62, vHigh) * smoothstep(0.02, 0.3, steep);
    col = mix(col, uDeep * light * 0.62, smoothstep(0.1, 0.4, steep) * (1.0 - smoothstep(0.1, 0.5, vHigh)) * 0.55);
    col += vec3(0.16, 0.78, 0.6) * thinTop * (0.3 + 0.5 * pow(max(dot(-v, uSparkDir), 0.0), 2.0)) * (flat_ + 0.12 * uWindows);
    // The pool's own lamps come on under the water after dark.
    col += mix(uDeep, uShallow, 0.6) * uWindows * uPoolGlow * (0.24 + 0.2 * smoothstep(0.4, 0.85, web) * exp(-deep * 0.6));
    col = mix(col, vec3(0.86, 0.97, 0.96) * flat_ * 0.8, thin * 0.6);
    col = mix(col, sky, fres);
    vec3 fine = normalize(n + vec3(r3.x - 0.5, 0.0, r3.y - 0.5) * 0.35); vec3 bounce = reflect(-v, fine);
    float spark = pow(max(dot(bounce, uSparkDir), 0.0), 260.0) + 0.045 * pow(max(dot(bounce, uSparkDir), 0.0), 24.0);
    col += uSpark * spark * (1.0 - foam);
    for (int i = 0; i < 4; i++) { vec3 to = uLampAt[i].xyz - vW; float d = length(to); col += uLampC[i] * pow(max(dot(bounce, to / d), 0.0), 90.0) * uWindows * (1.0 - foam) / (1.0 + d * 0.12); }
    vec3 white = vec3(0.9, 0.97, 0.98) * (lightOn(normalize(mix(vec3(0.0, 1.0, 0.0), n, 0.8))) * 0.8 + 0.05 * uWindows);
    white *= 0.78 + 0.22 * smoothstep(0.2, 0.9, foam); white *= mix(vec3(1.0), mix(vec3(0.66, 0.82, 0.88), vec3(1.04), smoothstep(0.25, 0.7, r3.a * 0.55 + r2.a * 0.45)), thick);
    col = mix(col, white, foam);
    float a = mix(0.3, 0.97, smoothstep(0.0, 0.62, body)); a = max(a, fres); a = max(a, foam); a = max(a, thin);

    // Sand that is wet but bare: darker, with a sheen that goes before the damp does.
    float damp = exp(-dry * 0.16) * step(dry, 60.0), shine = exp(-dry * 0.45) * step(dry, 60.0);
    vec3 sheen = mix(sky, uMid, 0.3) * (0.05 + 0.75 * pow(max(1.0 - max(v.y, 0.0), 0.0), 3.0));
    float wetA = 0.6 * damp; vec3 wetC = vec3(0.17, 0.10, 0.045) * flat_ + sheen * shine;
    float leftOn = clamp(left * smoothstep(0.35, 0.75, r3.b + r2.a * 0.3), 0.0, 1.0) * 0.8;
    wetC = mix(wetC, white, leftOn); wetA = max(wetA, leftOn);
    // The film lies over sand that is already dark with it.
    a *= cover; float under = max(wetA, 0.62 * cover * (1.0 - smoothstep(0.02, 0.42, deep))) * (1.0 - a);
    col = (col * a + wetC * under) / max(a + under, 0.001); a += under;
    col = min(col, vec3(12.0)); // no glint brighter than anything else in a traced room (traced/tone.js, BRIGHTEST)
    if (a < 0.01) discard;
    gl_FragColor = vec4(col, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/**
 * The lip: water thrown off the crest as it breaks. Each row of the sheet left the wave a moment before the one above
 * it and has been falling since, so the curl is the path the water takes, not a shape that slides. `v` 0 is the crest.
 */
const FALL = 8.4;
const LIP = `
  const float FLIGHT = 0.42;
  // Where water thrown off wave i at x has got to, tau seconds after it left.
  vec4 thrown(int i, float x, float tau) {
    float a = ageOf(i, x) - tau, b = brokeOf(i, x, a), h = uA[i].y;
    float amp = waveAmp(x, a, b, h), c = crestAt(a);
    float out_ = c + amp * (0.12 + 0.5 * waveSteep(b) * (1.0 - waveBore(b)));
    float go = crestSpeed(a) + 1.25 * sqrt(max(amp, 0.0));
    float y = ${LEVEL.toFixed(1)} + amp * 0.985 + 0.3 * tau - ${(FALL / 2).toFixed(2)} * tau * tau;
    return vec4(x, y, out_ + go * tau, b);
  }`;
const LIP_VERT = `attribute vec3 cell; ${WAVES} ${LIP}
  uniform vec2 uAt; varying vec3 vW, vN; varying vec4 vLip;
  void main() {
    int i = int(cell.z + 0.5); float x = cell.x, b = brokeOf(i, x, ageOf(i, x)), h = uA[i].y;
    float tau = cell.y * clamp(b, 0.0, FLIGHT);
    vec4 p = thrown(i, x, tau), px = thrown(i, x + 0.08, tau), pt = thrown(i, x, tau + 0.04);
    // Only while the wave is breaking here, and only a wave worth the name.
    float live = step(0.0, b) * step(0.3, h) * (1.0 - smoothstep(0.75, 1.15, b)) * smoothstep(0.0, 0.5, 6.7 - abs(x));
    float floor_ = bedAt(p.z) + 0.02; p.y = max(p.y, floor_);
    vLip = vec4(cell.y, live, b, uB[i].z); vN = normalize(cross(px.xyz - p.xyz, pt.xyz - p.xyz) + vec3(0.0, 1e-5, 0.0));
    vW = vec3(p.x + uAt.x, p.y, p.z + uAt.y);
    gl_Position = live > 0.0 ? projectionMatrix * viewMatrix * vec4(vW, 1.0) : vec4(0.0, 0.0, 2.0, 1.0);
  }`;
const LIP_FRAG = `precision highp float; ${LIGHT} uniform sampler2D uSheet; uniform vec3 uShallow, uDeep, uTop, uMid; uniform float uSea; varying vec3 vW, vN; varying vec4 vLip;
  void main() {
    float v = vLip.x; vec3 n = normalize(vN); if (dot(n, cameraPosition - vW) < 0.0) n = -n;
    vec4 tear = texture2D(uSheet, vec2(vW.x * 0.7 + vLip.w, v * 0.55 - uSea * 0.9)); vec4 fine = texture2D(uSheet, vec2(vW.x * 2.1, v * 1.3 - uSea * 2.1));
    float solid = (1.0 - smoothstep(0.55, 1.05, v + (tear.a - 0.5) * 0.9 + (1.0 - fine.b) * 0.2)) * vLip.y;
    if (solid < 0.04) discard;
    float white = smoothstep(0.12, 0.75, v + (tear.b - 0.45) * 0.7 + vLip.z * 0.35);
    vec3 e = normalize(cameraPosition - vW); float thin = pow(max(1.0 - max(dot(n, e), 0.0), 0.0), 2.0);
    vec3 flat_ = lightOn(vec3(0.0, 1.0, 0.0));
    vec3 col = mix(uShallow, vec3(0.2, 0.85, 0.68), 0.5) * (lightOn(n) * 0.55 + flat_ * 0.4 + 0.08 * uWindows) + uMid * thin * 0.25;
    col = mix(col, vec3(0.92, 0.98, 0.98) * (lightOn(n) * 0.45 + flat_ * 0.42), white);
    gl_FragColor = vec4(col, solid * mix(0.86, 0.97, white));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/** Drops thrown up where the lip lands and off the top of the white water, with a little mist among them. */
const SPRAY_VERT = `attribute vec4 seed; attribute float wave; ${WAVES} ${LIP}
  uniform vec2 uAt; uniform float uScale; varying float vA, vSoft;
  // A drop of the crown thrown up round something that fell in: up, out, and into the water again.
  void fallen(int i) {
    float age = uRings[i].z - 0.02 - seed.y * 0.1, power = uRings[i].w, up = (0.8 + 2.6 * seed.z) * sqrt(max(power, 0.0) * 8.0), y = up * age - ${(FALL / 2).toFixed(2)} * age * age;
    vec2 out_ = vec2(cos(seed.x * 6.283), sin(seed.x * 6.283)) * (0.12 + age * (0.35 + seed.w * 1.1) * sqrt(max(power, 0.0) * 8.0));
    vA = step(0.0, age) * step(0.0, y) * step(seed.w * seed.w, power * 12.0) * step(age, 2.0); vSoft = 0.0;
    vec4 mv = viewMatrix * vec4(uRings[i].x + out_.x + uAt.x, ${LEVEL.toFixed(1)} + y, uRings[i].y + out_.y * 0.8 + uAt.y, 1.0);
    gl_Position = vA > 0.0 ? projectionMatrix * mv : vec4(0.0, 0.0, 2.0, 1.0);
    gl_PointSize = clamp((0.035 + seed.z * 0.07 * (1.0 - seed.w * 0.5)) * uScale * projectionMatrix[1][1] / max(0.1, -mv.z), 1.0, 60.0);
  }
  void main() {
    if (wave < 0.0) { fallen(int(-wave - 0.5)); return; }
    int i = int(wave + 0.5); float x = seed.x, h = uA[i].y; float b = brokeOf(i, x, ageOf(i, x));
    // Each drop goes up again and again while the wave has anything left to throw.
    float life = 0.45 + seed.w * 0.4, turn = b * 1.0 - seed.y * 0.55, k = floor(turn / life), tau = turn - k * life; float went = b - tau;
    float live = step(0.0, turn) * step(0.3, h) * step(went, 2.3) * smoothstep(0.0, 0.6, 6.6 - abs(x));
    vec4 from = thrown(i, x, 0.0); float a = ageOf(i, x) - tau; float amp = waveAmp(x, a, went, h);
    float lead = went < 0.9 ? 0.45 : 0.16; float up = (0.9 + seed.z * 2.1) * sqrt(max(amp, 0.0)) * (went < 0.9 ? 1.25 : 0.8);
    float mist = step(0.86, seed.w);
    vec3 p = vec3(x + (seed.z - 0.5) * 0.7 * tau, ${LEVEL.toFixed(1)} + amp * (went < 0.9 ? 0.25 : 0.7) + up * tau * mix(1.0, 0.45, mist) - ${(FALL / 2).toFixed(2)} * tau * tau * mix(1.0, 0.12, mist), crestAt(a) + lead * (0.6 + seed.y) + crestSpeed(a) * (0.7 + seed.y * 0.9) * tau);
    live *= step(bedAt(p.z), p.y) * step(p.z, 0.6);
    vSoft = mist; vA = live * mix(0.95, 0.16, mist) * (1.0 - smoothstep(0.55, 1.0, tau / life));
    vec4 mv = viewMatrix * vec4(p.x + uAt.x, p.y, p.z + uAt.y, 1.0);
    gl_Position = vA > 0.0 ? projectionMatrix * mv : vec4(0.0, 0.0, 2.0, 1.0);
    gl_PointSize = clamp((mist > 0.5 ? 0.5 + tau * 0.7 : 0.028 + seed.w * 0.045) * uScale * projectionMatrix[1][1] / max(0.1, -mv.z), 1.0, 200.0);
  }`;
const SPRAY_FRAG = `precision highp float; ${LIGHT} varying float vA, vSoft;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0; float a = vA * (vSoft > 0.5 ? pow(max(0.0, 1.0 - d), 1.8) : 1.0 - smoothstep(0.6, 1.0, d));
    if (a < 0.01) discard;
    gl_FragColor = vec4(vec3(0.94, 0.99, 1.0) * lightOn(vec3(0.0, 1.0, 0.0)) * 0.85, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/** Rows of `cells` cut into `across` × `down` squares that share their corners, north to south so near water covers far. */
function mat(cells, across, down) {
  const seen = new Map(); const position = []; const index = [];
  const corner = (i, j) => {
    const key = i * 100000 + j;
    let k = seen.get(key);
    if (k === undefined) { k = position.length / 3; seen.set(key, k); position.push(i / across, 0, j / down); }
    return k;
  };
  const rows = new Map();
  for (const [x, z] of cells) { if (!rows.has(z)) rows.set(z, []); rows.get(z).push(x); }
  for (const z of [...rows.keys()].sort((a, b) => a - b)) for (let j = 0; j < down; j += 1) for (const x of rows.get(z)) for (let i = 0; i < across; i += 1) {
    const [u, w] = [x * across + i, z * down + j];
    const [a, b, c, d] = [corner(u, w), corner(u + 1, w), corner(u + 1, w + 1), corner(u, w + 1)];
    index.push(a, d, c, a, c, b);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
  g.setIndex(index);
  return g;
}

/** Squares to a tile and drops of spray for each graphics level. */
const DETAIL = { low: [4, 6, 120], medium: [6, 9, 260], high: [8, 12, 420], ultra: [9, 14, 520] };
/** The lip follows this many waves at once. */
const LIPS = 3;

const CROWN = 46;
/** Every drop in the air over a pool, in one call: `drops` for each of `waves`, and a crown for each thing that falls in. */
function sprayOf(uniforms, waves, drops) {
  const count = drops * waves + CROWN * RINGS; const rand = seeded("surf-spray"); const seed = new Float32Array(count * 4); const wave = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    const crown = i - drops * waves;
    seed.set([crown < 0 ? (rand() - 0.5) * 2 * HALF : rand(), rand(), rand(), rand()], i * 4); wave[i] = crown < 0 ? i % waves : -1 - (crown % RINGS);
  }
  const dots = new BufferGeometry();
  dots.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3)); dots.setAttribute("seed", new BufferAttribute(seed, 4)); dots.setAttribute("wave", new BufferAttribute(wave, 1));
  const spray = new Points(dots, new ShaderMaterial({ vertexShader: SPRAY_VERT, fragmentShader: SPRAY_FRAG, uniforms, transparent: true, fog: false, depthWrite: false }));
  spray.renderOrder = 4; spray.frustumCulled = false; spray.userData.owned = true;
  return spray;
}

const daylight = () => ({ uKey: { value: new Color() }, uKeyDir: { value: new Vector3(0, 1, 0) }, uSkyLight: { value: new Color() }, uGroundLight: { value: new Color() }, uWindows: SHARED.uWindows });
const shine = (u, { sun, sunDir, hemi }) => {
  u.uKey.value.copy(sun.color).multiplyScalar(sun.intensity); u.uKeyDir.value.copy(sunDir);
  u.uSkyLight.value.copy(hemi.color).multiplyScalar(hemi.intensity); u.uGroundLight.value.copy(hemi.groundColor).multiplyScalar(hemi.intensity);
};
const tides = (sea) => ({ uA: sea.uA, uB: sea.uB, uRings: sea.uRings, uFalls: { value: sea.falls }, uWakes: { value: sea.wakes }, uSea: sea.time, uAt: { value: [sea.x, sea.shore] }, uScale: HALO_SCALE });

/** The splashes of an ordinary pool. */
export class Splashes {
  constructor(sea) { this.uniforms = { ...tides(sea), ...daylight() }; this.meshes = [sprayOf(this.uniforms, 0, 0)]; }

  light(room) { shine(this.uniforms, room); this.meshes[0].visible = this.uniforms.uRings.value.some((r) => r.z < 2); }
}

/**
 * The wave pool as things to draw: its surface over the water `cells` and the wash over the sand in front of them, the
 * lip and the spray. `style` holds the colours of the room's water. Call `light` when the hour changes and each frame.
 */
export class SurfPool {
  constructor(sea, cells, { shallow, deep, glow = 0.5 }, detail = "medium") {
    this.sea = sea;
    const [across, down, drops] = DETAIL[detail] ?? DETAIL.medium;
    const sand = [];
    for (let z = sea.shore; z < sea.shore + 2; z += 1) for (let x = sea.x - HALF; x < sea.x + HALF; x += 1) sand.push([x, z]);
    const common = {
      ...tides(sea), ...daylight(), uSheet: { value: seaSheet() },
      uTop: SKY.uTop, uMid: SKY.uMid, uLow: SKY.uLow, uShallow: { value: new Color(shallow) }, uDeep: { value: new Color(deep) }, uPoolGlow: { value: glow },
      uSpark: { value: new Color() }, uSparkDir: { value: new Vector3(0, 0.3, -1) },
      uLampAt: { value: Array.from({ length: 4 }, () => new Vector4(0, -50, 0, 0)) }, uLampC: { value: Array.from({ length: 4 }, () => new Color(0)) },
    };
    this.uniforms = common;
    const make = (vertexShader, fragmentShader, more) => new ShaderMaterial({ vertexShader, fragmentShader, uniforms: common, transparent: true, fog: false, ...more });
    const surface = new Mesh(mat([...cells, ...sand], across, down), make(SURFACE_VERT, SURFACE_FRAG, { side: DoubleSide, defines: { SURF_LEAN: detail === "low" ? 1 : 0 } }));
    surface.renderOrder = 2;

    const cols = across * 12; const rowsOf = 9; const cell = []; const index = [];
    for (let w = 0; w < LIPS; w += 1) for (let j = 0; j <= rowsOf; j += 1) for (let i = 0; i <= cols; i += 1) {
      cell.push((i / cols - 0.5) * 2 * HALF, j / rowsOf, w);
      if (i < cols && j < rowsOf) { const k = w * (rowsOf + 1) * (cols + 1) + j * (cols + 1) + i; index.push(k, k + cols + 1, k + 1, k + 1, k + cols + 1, k + cols + 2); }
    }
    const curl = new BufferGeometry();
    curl.setAttribute("position", new BufferAttribute(new Float32Array(cell.length), 3)); curl.setAttribute("cell", new BufferAttribute(new Float32Array(cell), 3)); curl.setIndex(index);
    const lip = new Mesh(curl, make(LIP_VERT, LIP_FRAG, { side: DoubleSide }));
    lip.renderOrder = 3;

    const spray = sprayOf(common, LIPS, drops);

    this.meshes = [surface, lip, spray];
    // The shaders put every corner somewhere else, so the boxes three.js would cull by mean nothing.
    for (const m of this.meshes) { m.frustumCulled = false; m.userData.owned = true; m.castShadow = m.receiveShadow = false; }
  }

  /** The hour's light, from the room's own lamps in the sky. */
  light(room) {
    const u = this.uniforms; const { sun } = room;
    shine(u, room);
    // The glitter lies under whatever is in the sky ahead: the sun, or after dark the moon.
    const night = SKY.uMoon.value; const at = SKY.uSunAt.value; const moon = SKY.uMoonAt.value;
    u.uSparkDir.value.set(at.x * (1 - night) + moon.x * night, Math.max(0.24, at.y) * (1 - night) + Math.max(0.24, moon.y) * night, at.z * (1 - night) + moon.z * night).normalize();
    u.uSpark.value.copy(sun.color).multiplyScalar(sun.intensity * 0.9);
  }

  /** The four strongest `lamps` (`{ at, color, intensity }`) glint on the water after dark. */
  lamps(lamps) {
    const u = this.uniforms; const { x, shore } = this.sea;
    lamps.filter(({ at }) => Math.abs(at.x - x) < HALF + 5 && at.z < shore + 1).sort((a, b) => b.intensity - a.intensity).slice(0, 4)
      .forEach(({ at, color, intensity }, i) => { u.uLampAt.value[i].set(at.x, at.y, at.z, 0); u.uLampC.value[i].set(color).multiplyScalar(Math.min(12, intensity) * 0.22); });
  }
}

// ─── Still pools ───────────────────────────────────────────────────────────

const QUIET = Array.from({ length: RINGS }, () => new Vector4(0, 0, 99, 0));
const DRY = Array.from({ length: FALLS }, () => new Vector4());
/** What `waterMaterial` needs to move as an ordinary `Sea` says it does; without one there is only the chop. */
export const stillWater = (sea = null) => ({ uniforms: { uRings: sea?.uRings ?? { value: QUIET }, uFalls: { value: sea?.falls ?? DRY } }, glsl: STILL });
const STILL = `uniform vec4 uRings[${RINGS}]; ${SEA} ${POURED}
  float surfaceAt(vec2 p, float t) {
    float y = chopAt(p.x, p.y, t) + pourAt(p, t);
    for (int i = 0; i < ${RINGS}; i++) if (uRings[i].z < 5.0) y += ringAt(distance(p, uRings[i].xy), uRings[i].z, uRings[i].w);
    return y;
  }
  // Foam where something has fallen in, or is pouring in all the time. The lace is the pool's own pattern, 0 to 1.
  float whiteAt(vec2 p, float lace) {
    float f = 0.0;
    for (int i = 0; i < ${RINGS}; i++) if (uRings[i].z < 4.0) { float r = distance(p, uRings[i].xy) / (0.28 + 0.34 * uRings[i].z); f = max(f, uRings[i].w * 9.0 * exp(-r * r) * exp(-uRings[i].z * 0.9)); }
    for (int i = 0; i < ${FALLS}; i++) if (uFalls[i].w > 0.0) f = max(f, (0.8 + 0.12 * sin(p.x * 1.7 + p.y * 2.3 + float(i))) * exp(-fallAt(i, p) * 3.0));
    return smoothstep(0.0, 0.5, f - (1.0 - lace) * 0.9);
  }`;

/**
 * Loose water that never stops: `jet` throws drops in an arc and the pump behind it surges, `fizz` sends bubbles up
 * through a tub to pop at the top, `rise` lets them wobble up a tank and swell as they go. Every drop is worked out
 * from the clock, so a cloud of them is one draw call and nothing to update.
 */
const LOOSE = {
  jet: `float life = b.z, tau = fract(uTime * uPace / life + seed.x) * life, born = uTime * uPace - tau;
    float surge = 1.0 + 0.07 * sin(born * 1.7 + a.x * 2.1) + 0.05 * sin(born * 4.3 + a.x) + 0.03 * (seed.y - 0.5);
    vec3 v = vec3((seed.z - 0.5) * 0.16, b.x * surge, b.y * surge * (1.0 + (seed.w - 0.5) * 0.05));
    p = a + v * tau + vec3(0.0, -${(FALL / 2).toFixed(2)} * tau * tau, 0.0); size = (0.032 + 0.03 * seed.w) * (0.8 + tau * 0.7); vA = 0.9 * step(-0.02, p.y) * smoothstep(0.0, 0.04, tau);`,
  spout: `float life = (b.x + sqrt(b.x * b.x + ${(FALL * 2).toFixed(2)} * (a.y + 0.1))) / ${FALL.toFixed(2)}, tau = fract(uTime * uPace / life + seed.x) * life, born = uTime * uPace - tau;
    float surge = 1.0 + 0.05 * sin(born * 1.7 + a.x * 2.1) + 0.04 * (seed.y - 0.5), run = b.y * surge * (1.0 + (seed.w - 0.5) * 0.06), side = (seed.z - 0.5) * 0.10;
    p = a + vec3(sin(b.z) * run + cos(b.z) * side, b.x * surge, cos(b.z) * run - sin(b.z) * side) * tau + vec3(0.0, -${(FALL / 2).toFixed(2)} * tau * tau, 0.0); size = (0.026 + 0.026 * seed.w) * (0.8 + tau * 0.6); vA = 0.85 * step(-0.1, p.y) * smoothstep(0.0, 0.04, tau);`,
  fizz: `float life = 0.5 + seed.w * 0.9, k = fract(uTime * uPace / life + seed.x), n = floor(uTime * uPace / life + seed.x);
    vec2 spot = fract(vec2(sin(n * 12.9 + seed.y * 78.0), sin(n * 39.3 + seed.z * 41.0)) * 437.5); float r = sqrt(spot.x) * b.x, w = spot.y * 6.283;
    p = a + vec3(cos(w) * r, 0.01 + 0.015 * k, sin(w) * r); size = (0.03 + 0.07 * seed.y) * smoothstep(0.0, 0.7, k) * (1.0 + 0.5 * smoothstep(0.92, 1.0, k)); vA = 0.85 * (1.0 - smoothstep(0.92, 1.0, k));`,
  rise: `float life = b.x * (1.5 + seed.w * 0.9), k = fract(uTime * uPace / life + seed.x), grow = 0.55 + 0.6 * k;
    float y = b.x * (0.75 * k + 0.25 * k * k); p = a + vec3((seed.y - 0.5) * 0.22 + 0.055 * sin(y * 7.0 + seed.z * 20.0) * grow, y, (seed.z - 0.5) * 0.18 + 0.055 * cos(y * 6.1 + seed.y * 20.0) * grow);
    size = (0.035 + 0.06 * seed.z * seed.y) * grow; vA = smoothstep(0.0, 0.06, k) * (1.0 - smoothstep(0.95, 1.0, k)); vRim = 1.0;`,
};
const LOOSE_FRAG = `precision highp float; varying float vA, vRim; uniform vec3 uTint;
  void main() {
    vec2 q = gl_PointCoord - 0.5; float d = length(q) * 2.0; if (d > 1.0 || vA < 0.01) discard;
    float shell = mix(1.0 - smoothstep(0.7, 1.0, d), 0.2 + 0.8 * smoothstep(0.55, 0.88, d) * (1.0 - smoothstep(0.92, 1.0, d)), vRim);
    float dot_ = 1.0 - smoothstep(0.05, 0.16, length(q - vec2(-0.14, -0.17)));
    gl_FragColor = vec4(uTint * (0.85 + 0.35 * dot_), vA * max(shell, dot_ * vRim));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/** `kind` of LOOSE water, `n` drops from each of `sources`: `{ at, give }`, where `give` is a jet's rise, run and seconds in the air, a spout's rise, run and direction (it falls to the water of a pool, y -0.1), a tub's radius or a column's height. */
export function looseWater(kind, sources, n, tint = 0xf4fdff) {
  const count = sources.length * n; const from = new Float32Array(count * 3); const give = new Float32Array(count * 3); const seed = new Float32Array(count * 4); const rand = seeded(`loose-${kind}-${count}`);
  for (let i = 0; i < count; i += 1) { const s = sources[Math.floor(i / n)]; from.set(s.at, i * 3); give.set([s.give].flat(), i * 3); seed.set([rand(), rand(), rand(), rand()], i * 4); }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(from, 3)); g.setAttribute("give", new BufferAttribute(give, 3)); g.setAttribute("seed", new BufferAttribute(seed, 4));
  const cloud = new Points(g, new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, fragmentShader: LOOSE_FRAG,
    uniforms: { uTime: SHARED.uTime, uCalm: SHARED.uCalm, uScale: HALO_SCALE, uTint: { value: new Color(tint) } },
    vertexShader: `attribute vec3 give; attribute vec4 seed; uniform float uTime, uCalm, uScale; varying float vA, vRim;
      void main() {
        vec3 p = position, a = position, b = give; float size = 0.0, uPace = mix(1.0, 0.35, uCalm); vA = 0.0; vRim = 0.0; { ${LOOSE[kind]} }
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(size * uScale * projectionMatrix[1][1] / max(0.1, -mv.z), 1.0, 90.0);
      }`,
  }));
  cloud.frustumCulled = false; cloud.renderOrder = 4; cloud.userData.owned = true;
  return cloud;
}

const SHEET_FRAG = `precision highp float; varying vec2 vAt; uniform float uTime, uCalm, uWindows; uniform vec2 uSize; uniform vec3 uKey, uKeyDir, uSkyLight, uGroundLight;
  float die(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float cloud(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(die(i), die(i + vec2(1.0, 0.0)), f.x), mix(die(i + vec2(0.0, 1.0)), die(i + vec2(1.0, 1.0)), f.x), f.y); }
  void main() {
    // What falls gets faster: the pattern is laid along the time a drop has been on its way, so its threads grow longer towards the foot.
    float down = (1.0 - vAt.y) * uSize.y, x = (vAt.x - 0.5) * uSize.x, since = sqrt(down + 0.06), t = uTime * mix(1.0, 0.35, uCalm);
    float wide = cloud(vec2(x * 7.0 + 3.0, since * 2.2 - t * 1.5)), fine = cloud(vec2(x * 26.0, since * 5.0 - t * 3.4)), thread = cloud(vec2(x * 60.0 + 9.0, since * 3.0 - t * 2.3));
    float foot = smoothstep(uSize.y - 0.75, uSize.y - 0.1, down), lip = 1.0 - smoothstep(0.0, 0.22, down);
    float white = smoothstep(0.42, 0.78, 0.42 * wide + 0.34 * fine + 0.24 * thread + 0.30 * foot + 0.10 * lip);
    float side = min(vAt.x, 1.0 - vAt.x) * uSize.x, edge = smoothstep(0.0, 0.13, side - 0.16 * cloud(vec2(sign(x) * 4.0, since * 3.0 - t * 2.0)) * since);
    vec3 n = normalize(vec3((fine - 0.5) * 0.9, 0.35, 1.0)); vec3 light = (mix(uGroundLight, uSkyLight, n.y * 0.5 + 0.5) + uKey * (0.75 * max(dot(n, uKeyDir), 0.0) + 0.25 * max(uKeyDir.y, 0.0))) / 3.1416;
    vec3 col = mix(vec3(0.10, 0.36, 0.38), vec3(0.86, 0.95, 0.96), white) * light;
    // After dark the lamps under the water shine up into it.
    col += mix(vec3(0.0, 0.07, 0.09), vec3(0.10, 0.34, 0.38), white) * uWindows * (0.25 + 0.15 * vAt.y * vAt.y + 0.75 * foot);
    gl_FragColor = vec4(min(col, vec3(12.0)), edge * mix(0.42, 0.95, white) * smoothstep(0.0, 0.05, vAt.y));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/** A sheet of falling water `w` wide and `h` high, its middle at 0, that leans out as it falls. It takes the light of the scene it hangs in. */
export function fallingSheet(w, h) {
  const g = new PlaneGeometry(w, h, 1, 10); const at = g.attributes.position; for (let i = 0; i < at.count; i += 1) at.setZ(i, 0.1 * Math.sqrt(Math.max(0, 0.5 - at.getY(i) / h)));
  const uniforms = { ...daylight(), uTime: SHARED.uTime, uCalm: SHARED.uCalm, uSize: { value: new Vector2(w, h) } };
  const sheet = new Mesh(g, new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, fog: false, uniforms, vertexShader: "varying vec2 vAt; void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: SHEET_FRAG }));
  let lamps = null; const toward = new Vector3();
  sheet.onBeforeRender = (renderer, scene) => {
    if (lamps?.scene !== scene) lamps = { scene, sun: scene.children.find((o) => o.isDirectionalLight), hemi: scene.children.find((o) => o.isHemisphereLight) };
    if (lamps.sun && lamps.hemi) shine(uniforms, { sun: lamps.sun, hemi: lamps.hemi, sunDir: toward.copy(lamps.sun.position).sub(lamps.sun.target.position).normalize() });
  };
  sheet.renderOrder = 3; sheet.userData.owned = true; return sheet;
}
