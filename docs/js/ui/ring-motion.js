/**
 * How a thrown hoop moves, for the ring toss. Metres and seconds in the still's own
 * space (`pool-ring` in scripts/venue-sets.js), x measured from the middle of the
 * picture. Whether it lands is already decided; this only makes it look thrown.
 */
import { clamp, lerp, smooth } from "./wave-motion.js";

export const RING_CAMERA = { eye: [0, 1.75, 13.6], at: [0, 0.95, 6], fov: 38 };
export const HOOP = { r: 0.42, tube: 0.075 };
/** Tip of each peg, where a hoop comes to rest on it, how wide it is there and how far a miss may bounce away: one off the tower must not drift behind the tube. */
export const PEGS = [{ tip: [-1.4, 0.72, 8.6], rest: 0.2, girth: 0.46, kick: 0.8 }, { tip: [0, 2.02, 6.2], rest: 1.7, girth: 0.34, kick: 0.28 }, { tip: [1.5, 1.78, 7.9], rest: 1.5, girth: 0.05, kick: 0.9 }];
export const WATER = -0.1;
/** Seconds from hand to peg. */
export const FLIGHT = 0.95;
const G = 9.8;
const HAND = [0, 0.74, 11.3];
/** How far the hoop's middle can wander before its rim meets the peg. */
const PLAY = HOOP.r - HOOP.tube - 0.05;
const { cos, hypot, max, min, sin, sqrt } = Math;
const TAU = Math.PI * 2;

export const DROPS = 90;

export class Toss {
  constructor(seed = 1) {
    this.t = 0;
    this._seed = (seed * 7919) >>> 0;
    this.drops = new Float32Array(DROPS * 8);
    this._drop = 0;
    this.rings = Array.from({ length: 4 }, () => ({ x: 0, z: 0, t: -9, power: 0 }));
    this._ring = 0;
    /** Middle of the hoop, how far round it has spun, how far it leans and which way. */
    this.hoop = { x: 0, y: HAND[1], z: HAND[2], vx: 0, vy: 0, vz: 0, spin: 0, spinning: 0, lean: 0.5, leaning: 0, way: 0.12, mode: "hand", since: 0, sunk: 0, seen: 1 };
    this.aim = 0.5;
    this._sway = [0, 0];
  }

  chance() {
    this._seed = (this._seed * 1664525 + 1013904223) >>> 0;
    return this._seed / 4294967296;
  }

  /**
   * Let go. @param {number} target @param {{ won: boolean, wide: boolean, side: number, wind: number }} how
   * `side` is the side it misses on, `wind` pushes it across on the way.
   */
  throwAt(target, { won, wide, side, wind = 0 }) {
    const { hoop } = this;
    const peg = PEGS[target];
    Object.assign(this, { peg, won, wide, side, wind: wind * 3 });
    const off = won ? (this.chance() - 0.5) * 0.3 : side * (wide ? peg.girth + HOOP.r : HOOP.r);
    const to = [peg.tip[0] + off, peg.tip[1] + (won ? 0.09 : wide ? peg.rest - peg.tip[1] - 0.06 : 0.03), peg.tip[2] + (won ? (this.chance() - 0.5) * 0.2 : 0.06)];
    hoop.vx = (to[0] - hoop.x) / FLIGHT - (this.wind * FLIGHT) / 2;
    hoop.vy = (to[1] - hoop.y) / FLIGHT + (G * FLIGHT) / 2;
    hoop.vz = (to[2] - hoop.z) / FLIGHT;
    Object.assign(hoop, { mode: "air", since: 0, spinning: -11 - this.chance() * 3, sunk: 0, seen: 1 });
  }

  /** Pick up the next one, at once if there is a throw waiting for it. */
  reload(quick = false) {
    Object.assign(this.hoop, { x: 0, y: HAND[1] - (quick ? 0 : 0.7), z: HAND[2], vx: 0, vy: 0, vz: 0, spinning: 0, lean: 0.5, leaning: 0, way: 0.12, leaving: false, mode: "hand", since: quick ? 1 : 0, sunk: 0, seen: 1 });
  }

  /** The last one fades from its peg and the next is picked up. */
  clear() { this.hoop.leaving = true; }

  step(dt) {
    let left = min(dt, 0.5);
    this.t += dt - left;
    while (left > 1e-6) { const bit = min(left, 1 / 120); this._step(bit); left -= bit; }
  }

  _step(dt) {
    this.t += dt;
    const { hoop, t } = this;
    hoop.since += dt;
    hoop.spin += hoop.spinning * dt;
    if (hoop.leaving) { hoop.seen = max(0, hoop.seen - dt * 3.2); if (!hoop.seen) this.reload(); }
    if (hoop.mode === "hand") {
      // The hand follows the needle a little late, and breathes.
      this._sway[1] += ((this.aim - 0.5 - this._sway[0]) * 60 - this._sway[1] * 9) * dt;
      this._sway[0] += this._sway[1] * dt;
      hoop.x = this._sway[0] * 0.34;
      hoop.y = lerp(HAND[1] - 0.7, HAND[1], smooth(0, 0.45, hoop.since)) + 0.012 * sin(t * 1.7) + 0.006 * sin(t * 2.9);
      hoop.way = 0.12 - this._sway[1] * 0.16; hoop.lean = 0.24 + 0.03 * sin(t * 1.3);
    } else if (hoop.mode === "air") {
      hoop.vx += this.wind * dt; hoop.vy -= G * dt;
      this._go(dt);
      // Flicked off the fingers with a wobble that the spin takes out of it.
      hoop.lean = 0.12 + 0.34 * Math.exp(-hoop.since * 2.4) + 0.05 * sin(hoop.since * 21);
      hoop.way += 7.5 * dt;
      if (hoop.since >= FLIGHT - 1e-6) this._arrived();
    } else if (hoop.mode === "peg") this._rattle(dt);
    else if (hoop.mode === "loose") {
      hoop.vy -= G * dt;
      this._go(dt);
      hoop.lean += hoop.leaning * dt;
      if (hoop.y < WATER + 0.02) this._splash();
    } else if (hoop.mode === "sinking") {
      hoop.sunk = clamp(hoop.since / 0.9);
      hoop.y = WATER - 0.03 - 0.13 * hoop.sunk + 0.04 * Math.exp(-hoop.since * 4) * cos(hoop.since * 11);
      // The water slaps it flat, then it goes down rocking.
      hoop.lean += (0.1 + 0.1 * sin(hoop.since * 7) - hoop.lean) * dt * 9;
      hoop.x += hoop.vx * dt * 0.12 * (1 - hoop.sunk); hoop.seen = 1 - smooth(0.15, 1, hoop.sunk);
    }
    const { drops } = this;
    for (let i = 0; i < DROPS; i += 1) {
      const o = i * 8;
      if (drops[o + 7] <= 0) continue;
      drops[o + 7] -= dt; drops[o + 4] -= G * dt;
      drops[o] += drops[o + 3] * dt; drops[o + 1] += drops[o + 4] * dt; drops[o + 2] += drops[o + 5] * dt;
      if (drops[o + 1] < WATER && drops[o + 4] < 0) { drops[o + 7] = 0; if (i % 9 === 0) this.ripple(drops[o], drops[o + 2], 0.12); }
    }
  }

  _go(dt) { const { hoop } = this; hoop.x += hoop.vx * dt; hoop.y += hoop.vy * dt; hoop.z += hoop.vz * dt; }

  _arrived() {
    const { hoop, peg } = this;
    hoop.since = 0;
    if (this.won) { Object.assign(hoop, { mode: "peg", vy: hoop.vy * 0.25, vx: hoop.vx * 0.8, vz: hoop.vz * 0.35, lean: 0.34, settled: false }); return; }
    hoop.mode = "loose";
    // Well wide: it only brushes the side on its way down.
    if (this.wide) { Object.assign(hoop, { vx: this.side * peg.kick * 0.3, vy: 0.5, vz: 0.3, leaning: 1.6, spinning: hoop.spinning * 0.4, way: this.side > 0 ? 0 : Math.PI, lean: 0.16 }); return; }
    // The rim catches the knob: it stops dead, tips over it and is thrown off to the side, towards you.
    Object.assign(hoop, { x: peg.tip[0] + this.side * HOOP.r, vx: this.side * peg.kick * (1 + this.chance() * 0.4), vy: 1.5 + this.chance() * 0.5, vz: 0.5, leaning: 5.2, spinning: hoop.spinning * -0.45, way: this.side > 0 ? 0 : Math.PI, lean: 0.2 });
  }

  /** Round the peg: it swings in and out against the post, slides down and settles like a dropped coin. */
  _rattle(dt) {
    const { hoop, peg } = this;
    const [px, , pz] = peg.tip;
    hoop.vy -= G * 0.62 * dt;
    // The post holds it in; every knock costs it speed and tips it.
    hoop.vx -= (hoop.x - px) * 9 * dt; hoop.vz -= (hoop.z - pz) * 9 * dt;
    const rub = 1 - dt * (hoop.settled ? 4.2 : 1.2);
    hoop.vx *= rub; hoop.vz *= rub; hoop.spinning *= 1 - dt * (hoop.settled ? 3.4 : 1.4);
    this._go(dt);
    const dx = hoop.x - px; const dz = hoop.z - pz; const off = hypot(dx, dz);
    if (off > PLAY) {
      const out = (hoop.vx * dx + hoop.vz * dz) / off;
      hoop.x = px + (dx / off) * PLAY; hoop.z = pz + (dz / off) * PLAY;
      if (out > 0) { hoop.vx -= (1.5 * out * dx) / off; hoop.vz -= (1.5 * out * dz) / off; hoop.lean = min(0.5, hoop.lean + out * 0.12); hoop.spinning *= 0.8; }
    }
    if (hoop.y <= peg.rest) {
      hoop.y = peg.rest;
      if (hoop.vy < -0.3) { hoop.vy *= -0.32; hoop.lean = min(0.42, hoop.lean + 0.06); } else hoop.vy = 0;
      hoop.settled = true;
    }
    // The flatter it lies the faster it rolls round, then it is still.
    hoop.lean = hoop.settled ? max(0, hoop.lean - dt * (0.18 + hoop.lean * 1.5)) : hoop.lean * (1 - dt * 0.5);
    hoop.way += dt * min(34, 5.5 / sqrt(max(0.02, hoop.lean)));
  }

  _splash() {
    const { hoop } = this;
    const hit = clamp(-hoop.vy / 5, 0.4, 1.1);
    Object.assign(hoop, { mode: "sinking", since: 0, y: WATER, spinning: hoop.spinning * 0.2, lean: Math.abs(((hoop.lean + Math.PI / 2) % Math.PI) - Math.PI / 2) });
    this.ripple(hoop.x, hoop.z, hit);
    for (let i = 0; i < 52 * hit; i += 1) {
      const a = this.chance() * TAU; const out = (0.3 + this.chance() * 0.9) * hit; const r = HOOP.r * (0.8 + this.chance() * 0.3);
      this.drops.set([hoop.x + cos(a) * r, WATER + 0.02, hoop.z + sin(a) * r, cos(a) * out, (1.1 + this.chance() * 2.3) * hit * (0.6 + 0.4 * sin(a * 5) ** 2), sin(a) * out, 0.007 + this.chance() ** 3 * 0.026, 1.2], this._drop * 8);
      this._drop = (this._drop + 1) % DROPS;
    }
  }

  ripple(x, z, power) { Object.assign(this.rings[this._ring], { x, z, t: this.t, power }); this._ring = (this._ring + 1) % 4; }
}
