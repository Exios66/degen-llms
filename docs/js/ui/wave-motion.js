/**
 * How the wave pool moves: the water, the swell that crosses it, the guest in the
 * rubber ring and the spray. No drawing and no page, so the 3D painter, the flat
 * one and the Node checks all share one pool.
 *
 * Metres and seconds, seen by the camera that took the still (`pool-wave` in
 * scripts/venue-sets.js): x across the picture, y up from the resting water, z
 * towards the player. The one promise to the game is in `crestZ`: the top of the
 * swell stands in the ring at exactly `due`.
 */

/** The still's camera, with x measured from the middle of the picture. */
export const CAMERA = { eye: [0, 2.6, 15.6], at: [0, 1.15, 5], fov: 42 };
/** Where the guest floats. */
export const RING = { x: 0, z: 9.75 };
const GRAVITY = 9.8;
const TAU = Math.PI * 2;

const { abs, cos, exp, hypot, max, min, sin, sqrt } = Math;
export const clamp = (v, a = 0, b = 1) => max(a, min(b, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };

/** The near edge of the deck and the rocks; east of the deck the pool runs back to the falls. */
export const shoreZ = (x) => 6.05 - 0.9 * smooth(2, 2.45, x);

/**
 * The small water, always there: [across, towards, speed, height] for each train
 * of ripples. No two speeds share a beat, so it never comes round again.
 */
export const CHOP = [[0.93, 1.71, 1.37, 0.02], [-1.83, 1.13, 1.71, 0.012], [2.47, 2.89, 2.13, 0.0075], [-3.31, 3.67, 2.89, 0.0045], [0.41, -0.83, 0.61, 0.025]];
/** How lively the small water is just now: gusts lift and drop it by turns. */
export const breeze = ({ chop, t }) => chop * (1 + 0.32 * sin(t * 0.23) + 0.22 * sin(t * 0.147 + 2));

/**
 * What tells the three swells apart. `width` is the half length of the hump, `speed`
 * how fast it runs through the ring, `lean` how far the top is thrown forward, `breaks`
 * how early it goes white (metres before the ring; less than nothing is after it), `white`
 * how much of it does, `trough` how much water it pulls back first, `tail` the chop behind,
 * `lip` how far the sheet at the top is flung out over the face before it comes down.
 */
export const SWELL_SHAPE = {
  ripple: { height: 0.42, width: 0.5, speed: 1.9, lean: 0.1, breaks: -0.5, white: 0.25, trough: 0.3, tail: 0.42, lip: 0, jump: 0.85 },
  roller: { height: 0.95, width: 0.66, speed: 2.5, lean: 0.22, breaks: 0.9, white: 0.75, trough: 0.26, tail: 0.2, lip: 0.34, jump: 1.05 },
  giant: { height: 1.65, width: 0.95, speed: 3.1, lean: 0.26, breaks: 1.7, white: 1, trough: 0.2, tail: 0.14, lip: 0.72, jump: 1.0 },
};
const RUN = RING.z - 5.9;

/** Metres from the crest to the ring `left` seconds before it arrives. Slow off the wall, quick through the ring, and no corner anywhere. */
export const crestAway = (shape, left) => (left > 0 ? RUN * (1 - exp((-shape.speed * left) / RUN)) : shape.speed * left);
export const crestZ = (shape, left) => RING.z - crestAway(shape, left);

/** The line of the crest across the pool, and how tall it stands along it. Highest at the shoulder that breaks first, never a tidy hill in the middle. */
export const bow = (x, side) => side * (0.1 * sin(x * 0.55) + 0.16 * (1 - cos(x * 0.85))) - 0.022 * x * x - 0.05 * sin(x * 2.3) * sin(x * 0.7);
export const tallness = (x, side) => 0.9 + 0.1 * cos(x * 0.62 + side) - 0.055 * sin(x * 1.33 + side * 0.4) * side + 0.03 * sin(x * 2.9 + side * 2);
/** Which part of the hump goes over with the lip: just ahead of the crest, so the crest itself is never moved. */
export const lipAt = (q) => smooth(0, 0.32, q) * (1 - smooth(0.34, 0.95, q));

const sech2 = (q) => { const c = 2 / (exp(q) + exp(-q)); return c * c; };

/** One swell on its way. `due` is on the pool's own clock. */
class Swell {
  constructor(id, born, due, calm) {
    this.shape = SWELL_SHAPE[id];
    this.id = id;
    this.born = born;
    this.due = due;
    this.calm = calm;
    this.side = born % 2 > 1 ? 1 : -1;
    this.spent = 0;
    this.now = { z: 0, height: 0, width: 1, lean: 0, white: 0, wash: 0, trough: 0, tail: 0, lip: 0, fall: 0, side: this.side, passed: 0 };
  }

  /** Where it is and what shape it is in. */
  at(t) {
    const { shape, now } = this;
    const away = crestAway(shape, this.due - t);
    const near = clamp(1 - away / RUN);
    const grown = smooth(0, 0.75, t - this.born);
    const past = max(0, -away);
    // It feels the floor come up and stands taller, then falls in on itself once it has broken.
    const stand = lerp(0.3, 1, near ** 1.4) * exp(-past * lerp(0.16, 0.34, shape.white));
    const left = 1 - this.spent;
    const white = smooth(shape.breaks + 0.5, shape.breaks - 0.75, away) * shape.white;
    const lift = this.calm ? 0.26 : 1;
    now.height = shape.height * grown * stand * left * lift;
    now.width = shape.width * lerp(1.45, 1, near) * (1 + past * 0.2) * (this.calm ? 1.5 : 1);
    const curl = smooth(shape.breaks + 1.1, shape.breaks - 0.9, away) * (1 - smooth(0.4, 1.9, past));
    now.lean = this.calm ? 0 : shape.lean * curl * now.height;
    now.white = this.calm ? 0 : white * left;
    now.wash = this.calm ? 0 : shape.white * smooth(shape.breaks + 0.2, shape.breaks - 0.9, away) * exp(-max(0, past - 1.4) / (1.6 + shape.white * 4.4)) * (1 - smooth(7.5, 11, past));
    // The lip is flung out, hangs, then drops on the face and is lost in the white water before it gets to the ring.
    now.lip = this.calm ? 0 : shape.lip * left * smooth(shape.breaks + 1.3, shape.breaks + 0.2, away) * (1 - smooth(1.05, 0.4, away));
    now.fall = smooth(shape.breaks + 0.25, 0.75, away);
    now.trough = shape.trough * smooth(0.1, 0.7, near);
    now.tail = shape.tail * smooth(0, 1.6, past + near * 0.8);
    now.passed = past;
    // The thrown top is what reaches the ring, so the foot runs that much behind it.
    now.z = RING.z - away - now.lean;
    return now;
  }

  gone(t) { return crestZ(this.shape, this.due - t) > 21 || this.spent >= 1; }
}

/** Height of one swell `z` metres down the pool, before its top is thrown forward. */
export function hump(now, x, z) {
  const side = now.side;
  const crest = now.z + bow(x, side);
  const q = (z - crest) / now.width;
  const tall = tallness(x, side);
  const s = sech2(q > 0 ? q * 1.45 : q * 0.8);
  const back = q < 0 ? now.tail * sin(-q * 2.35) * exp(q * 0.42) * (1 - s) : 0;
  const height = now.height * tall * smooth(0, 0.9, z - shoreZ(x));
  return { up: height * (s - now.trough * exp(-((q - 2) * (q - 2)) * 1.1) + back), throw: now.lean * tall * s * s, crown: s, q };
}

/** Rings spreading from where something hit the water: `age` in seconds, `r` metres off. */
export const ringRipple = (power, age, r) => {
  const front = age * 1.35;
  const band = (r - front) / (0.22 + age * 0.12);
  return power * 0.075 * exp(-age * 1.05) * cos((r - front) * 8) * exp(-band * band);
};

/** Water height at a place, whatever is crossing it. */
export function surface(pool, x, z) {
  const { t, swells, rings } = pool;
  let up = 0;
  const lively = breeze(pool);
  for (const [a, b, speed, h] of CHOP) up += lively * h * sin(a * x + b * z - speed * pool.chopTime);
  for (const swell of swells) {
    // The throw moves water sideways, so look for the bit that has landed here.
    let from = z;
    for (let i = 0; i < 4; i += 1) from = z - hump(swell.now, x, from).throw;
    up += hump(swell.now, x, from).up;
  }
  for (const ring of rings) if (ring.power > 0) up += ringRipple(ring.power, t - ring.t, hypot(x - ring.x, z - ring.z));
  return up * smooth(0, 0.35, z - shoreZ(x));
}

/** Drops in the air at once. The painters may show fewer. */
export const DROPS = 760;
/** Anything bigger than this hangs in the air as mist. */
export const MIST = 0.1;
/** And from here up it is a torn scrap of sheet, not a drop. */
export const SCRAP = 0.055;
export const RINGS = 6;

/** A spring pulled to `to`: `k` stiffness, `c` damping. Writes back into [value, speed]. */
function spring(state, to, k, c, dt) {
  state[1] += (k * (to - state[0]) - c * state[1]) * dt;
  state[0] += state[1] * dt;
}

/** What the guest's body is doing, each 0 to 1; the painters blend their poses by these. */
const ACTS = ["look", "coil", "reach", "tuck", "star", "flail", "wipe", "cheer", "bask", "paddle"];
const QUICK = { reach: 16, tuck: 15, star: 15, flail: 13, coil: 10, look: 5, wipe: 7, cheer: 8, bask: 2.6, paddle: 5 };

export class WavePool {
  /** @param {{ calm?: boolean, seed?: number }} [options] `calm` for a guest who asked for less motion */
  constructor({ calm = false, seed = 1 } = {}) {
    this.calm = calm;
    this.chop = calm ? 0.35 : 1;
    this.t = 0;
    this.chopTime = 40 + seed * 17;
    this.swells = [];
    this.rings = Array.from({ length: RINGS }, () => ({ x: 0, z: 0, t: -99, power: 0 }));
    this._ring = 0;
    this._seed = (seed * 7919) >>> 0;
    /** Spray: x y z, speed x y z, size, life left and life given for each drop. */
    this.drops = new Float32Array(DROPS * 9);
    this._drop = 0;
    this._foamed = 0;
    this.guest = {
      x: RING.x, y: 0, z: RING.z, vy: 0, water: 0, rising: 0, mode: "float", since: 0, grade: null, wet: 0, shine: 0,
      drift: [0, 0], ahead: [0, 0], bob: [0, 0], pitch: [0, 0], roll: [0, 0], yaw: [0, 0], squash: [0, 0],
      spin: { pitch: 0, roll: 0, yaw: 0 }, turned: { pitch: 0, roll: 0, yaw: 0 }, sunk: 0,
      heading: 0, gaze: [0, 0], idle: { name: null, until: 1.6 + this.chance() * 1.5, side: 1, stroke: 0 },
      act: Object.fromEntries(ACTS.map((name) => [name, 0])),
    };
    this._want = Object.fromEntries(ACTS.map((name) => [name, 0]));
    this._acts = Object.fromEntries(ACTS.map((name) => [name, [0, 0]]));
    /** The other things afloat; the painter gives them their shapes. */
    this.floats = [{ x: -3.05, z: 7.3, yaw: 0.3 }, { x: 3.45, z: 7.35, yaw: -0.5 }].map((at) => ({ ...at, home: { ...at }, y: 0, pitch: [0, 0], roll: [0, 0], bob: [0, 0], ahead: [0, 0] }));
  }

  /** Cosmetic chance, its own stream so a recording comes out the same twice. */
  chance() {
    this._seed = (this._seed * 1664525 + 1013904223) >>> 0;
    return this._seed / 4294967296;
  }

  /** Send a swell that reaches the ring in `seconds`. */
  send(id, seconds) {
    // One still on its way would be a false guide to this jump, so it dies down.
    for (const old of this.swells) if (old.due > this.t) old.dying = true;
    if (this.swells.length > 1) this.swells.shift();
    const swell = new Swell(id, this.t, this.t + seconds, this.calm);
    this.swells.push(swell);
    this.coming = swell;
    const { guest } = this;
    if (guest.mode === "under") this._surfaced();
    guest.grade = null;
    return swell;
  }

  /** The jump, as judged. `early` is seconds before the crest, less than nothing after it. */
  leap(grade, early = 0) {
    const { guest } = this;
    if (this.calm) { guest.grade = grade; guest.cheerUntil = grade === "miss" ? 0 : this.t + 1.1; return; }
    const shape = this.coming?.shape ?? SWELL_SHAPE.ripple;
    guest.grade = grade;
    guest.early = early;
    guest.kind = this.coming?.id ?? "ripple";
    if (grade === "miss" && early <= 0) { this._swamped(shape.height); return; }
    guest.mode = "press";
    guest.since = 0;
    const height = shape.jump * { perfect: 1, good: 0.52, miss: 0.2 }[grade];
    guest.launch = sqrt(2 * GRAVITY * height);
  }

  /** Move the whole pool on. Long gaps are taken in short steps, and a very long one is skipped. */
  step(dt) {
    let left = min(dt, 0.6);
    this.t += dt - left;
    while (left > 1e-6) {
      const bit = min(left, 1 / 60);
      this._step(bit);
      left -= bit;
    }
  }

  _step(dt) {
    this.t += dt;
    this.chopTime += dt * (this.calm ? 0.3 : 1);
    const { t, swells } = this;
    for (let i = swells.length - 1; i >= 0; i -= 1) {
      const swell = swells[i];
      if (swell.dying) swell.spent = min(1, swell.spent + dt * 3.2);
      swell.at(t);
      if (swell.gone(t)) swells.splice(i, 1);
    }
    this._guest(dt);
    this._afloat(dt);
    this._spray(dt);
  }

  // ─── The guest ───────────────────────────────────────────────────────────

  _guest(dt) {
    const { guest, coming, t } = this;
    const want = this._want;
    for (const name of ACTS) want[name] = 0;
    guest.since += dt;
    const here = surface(this, guest.x, guest.z);
    const slope = (surface(this, guest.x, guest.z + 0.32) - surface(this, guest.x, guest.z - 0.32)) / 0.64;
    const across = (surface(this, guest.x + 0.4, guest.z) - surface(this, guest.x - 0.4, guest.z)) / 0.8;
    const left = coming ? coming.due - t : -9;

    if (guest.mode === "press") {
      // Three frames of pushing the ring down before anything goes up.
      want.coil = 1;
      spring(guest.squash, -0.34, 900, 34, dt);
      guest.y = max(guest.y - dt * 1.4, here - 0.1);
      if (guest.since > 0.05) this._airborne();
    } else if (guest.mode === "air") {
      guest.vy -= GRAVITY * dt;
      guest.y += guest.vy * dt;
      const { spin, turned, flight } = guest;
      const k = clamp(guest.since / (flight * 0.88));
      // A turn gathers, whips round while tucked and is held open for the landing.
      const round = k + sin(k * TAU) * -0.105;
      turned.pitch = spin.pitch * round; turned.yaw = spin.yaw * round; turned.roll = spin.roll * sin(k * Math.PI);
      spring(guest.squash, clamp(abs(guest.vy) * 0.035, 0, 0.16), 260, 18, dt);
      spring(guest.ahead, guest.grade === "miss" ? 0.3 : 0.12, 8, 5, dt);
      if (guest.grade === "perfect") {
        if (guest.spin.pitch || guest.spin.yaw) { want.tuck = smooth(0.1, 0.2, k) * (1 - smooth(0.52, 0.62, k)); want.star = smooth(0.55, 0.68, k); want.reach = 1 - smooth(0.12, 0.2, k); } else want.star = 1;
        want.cheer = smooth(0.6, 0.8, k);
      } else if (guest.grade === "good") { want.reach = 1 - smooth(0.35, 0.6, k); want.flail = smooth(0.3, 0.6, k) * 0.7; } else { want.flail = 1; }
      if (k > 0.05) this._drip(dt, 26);
      if (guest.vy < 0 && guest.y <= here) this._landed(here);
    } else if (guest.mode === "under") {
      this._tumble(dt, here, want);
    } else {
      // Afloat: the ring is carried by the water and springs on it, so it overshoots a crest and settles.
      const rising = clamp((here - guest.water) / dt, -7, 7);
      guest.bob[1] -= clamp(rising - guest.rising, -1.2, 1.2) * 0.32;
      guest.rising = rising;
      spring(guest.bob, 0, 120, 8, dt);
      guest.y = here + guest.bob[0];
      guest.vy = rising + guest.bob[1];
      const lively = this.calm ? 0.5 : 1;
      spring(guest.pitch, clamp(Math.atan(slope) * -0.85, -0.3, 0.42) * lively, 60, 6.5, dt);
      spring(guest.roll, Math.atan(across) * 0.9 * lively + sin(t * 0.71) * 0.018 * lively - guest.act.paddle * guest.idle.side * 0.1, 42, 4.6, dt);
      // Water goes back towards a swell before it comes on with it.
      spring(guest.ahead, clamp(guest.vy, -1.4, 1.4) * -0.05 + clamp(here, -0.4, 1.2) * 0.16, 16, 5, dt);
      spring(guest.squash, clamp(guest.vy * -0.045, -0.09, 0.08), 170, 13, dt);
      const facing = left > 0.62 ? 0.2 + 0.1 * sin(t * 0.9) : 0;
      const free = !(coming && left > 0) && guest.since > 2.4;
      this._idle(dt, free, want);
      spring(guest.yaw, free ? guest.heading + 0.1 * sin(t * 0.31) + 0.07 * sin(t * 0.197 + 1) : facing, 14, 6, dt);
      if (coming && left > 0 && guest.grade !== "miss") {
        want.look = smooth(0.5, 0.72, left);
        want.coil = (1 - smooth(0.1, 0.55, left)) * 0.75;
      }
      if (guest.grade === "miss" && guest.since < 2.2) want.wipe = smooth(0.05, 0.3, guest.since) * (1 - smooth(1.4, 2, guest.since));
      else if (guest.grade && guest.grade !== "miss" && guest.since < 1.6) want.cheer = 1 - smooth(1, 1.6, guest.since);
      // Jumped too soon and still in the way when it comes.
      if (guest.grade === "miss" && coming && !coming.spent && left < 0.02 && left > -0.2 && !guest.swept && coming.shape.height > 0.4) { guest.swept = true; this._swamped(coming.shape.height); }
      if (guest.wet > 0.2 && guest.since < 2.5) this._drip(dt, 9 * (1 - guest.since / 2.5));
    }
    if (this.calm && guest.cheerUntil > t) want.cheer = 1;
    guest.wet = max(0, guest.wet - dt * 0.05);
    guest.shine = max(0, guest.shine - dt * 1.1);
    guest.x = RING.x + guest.drift[0];
    guest.z = RING.z + guest.ahead[0];
    if (guest.mode !== "under") spring(guest.drift, coming && left > 0 ? 0 : 0.09 * sin(t * 0.37) + 0.06 * sin(t * 0.23 + 1) - guest.heading * 0.14, 9, 5, dt);
    guest.water = here;
    // Sprung, so a limb gathers speed before it gets anywhere.
    for (const name of ACTS) {
      const state = this._acts[name]; const w = QUICK[name] * 2;
      spring(state, want[name], w * w, w * 2, dt);
      guest.act[name] = clamp(state[0]);
    }
  }

  /**
   * Nothing on the way: she paddles with one hand, which turns the ring and leaves rings of its own,
   * lies back, or looks about, with a rest of no fixed length between.
   */
  _idle(dt, free, want) {
    const { guest, t } = this;
    const { idle } = guest;
    if (!free) { idle.name = null; idle.until = t + 0.6; guest.heading *= 1 - min(1, dt * 1.5); } else if (t > idle.until) {
      const draw = this.chance();
      if (idle.name) { idle.name = null; idle.until = t + 0.6 + this.chance() * 2.2; } else {
        idle.name = draw < (this.calm ? 0 : 0.5) ? "paddle" : draw < 0.76 ? "bask" : "gaze";
        idle.until = t + (idle.name === "bask" ? 4 + this.chance() * 4 : idle.name === "gaze" ? 1.4 + this.chance() * 1.6 : 2.2 + this.chance() * 2);
        // The hand that brings her round to face front again, most of the time.
        idle.side = abs(guest.heading) > 0.14 ? Math.sign(-guest.heading) : this.chance() < 0.5 ? 1 : -1;
        idle.stroke = 0;
      }
    }
    if (idle.name === "paddle") {
      // Quick through the water, slow coming back over it. She starts with the hand going in.
      const before = idle.stroke;
      const pull = max(0, sin(before));
      idle.stroke += dt * (3.4 + 3.2 * pull);
      guest.heading = clamp(guest.heading + idle.side * pull * dt * 0.42, -0.5, 0.5);
      if (Math.floor(idle.stroke / TAU) > Math.floor(before / TAU)) {
        this.rippleAt(guest.x + idle.side * 0.7, guest.z + 0.2, 0.3);
        for (let i = 0; i < 5; i += 1) this.drop(guest.x + idle.side * 0.72, guest.y + 0.06, guest.z + 0.2, idle.side * this.chance() * 0.6, 0.6 + this.chance() * 0.9, (this.chance() - 0.3) * 0.7, 0.006 + this.chance() * 0.012, 0.8);
      }
      want.paddle = 1;
    } else if (idle.name === "bask") want.bask = 1;
    spring(guest.gaze, idle.name === "gaze" ? idle.side : 0, 26, 9, dt);
  }

  _airborne() {
    const { guest } = this;
    const { kind, grade, launch, early } = guest;
    guest.mode = "air";
    guest.since = 0;
    guest.vy = launch;
    guest.squash[1] += 4.5;
    // Up from the crest and down to where the water will be by then.
    guest.flight = (launch + sqrt(launch * launch + 2 * GRAVITY * max(0, guest.y - 0.05))) / GRAVITY;
    guest.turned = { pitch: 0, roll: 0, yaw: 0 };
    const way = this.chance() < 0.5 ? 1 : -1;
    guest.spin = grade === "perfect"
      ? { pitch: kind === "ripple" ? 0 : -TAU, roll: 0, yaw: kind === "roller" ? 0 : TAU * way }
      // Off the face it throws you back, off the shoulder it tips you on your nose.
      : grade === "good" ? { pitch: early > 0 ? -0.55 : 0.5, roll: 0.3 * way, yaw: 0.25 * way } : { pitch: 1.15, roll: 0.25 * way, yaw: 0 };
    if (grade === "perfect") guest.shine = 1;
    this.splash(guest.x, guest.z, grade === "miss" ? 0.35 : 0.6, { up: 0.75 });
  }

  _landed(here) {
    const { guest } = this;
    const hit = clamp(-guest.vy / 5.5, 0.3, 1.25);
    guest.mode = "float";
    guest.since = 0;
    guest.y = here;
    guest.bob[0] = 0;
    guest.bob[1] = guest.vy * 0.46;
    guest.rising = 0;
    // Whole turns are done; whatever is left over rocks itself level.
    guest.pitch[0] += guest.turned.pitch - Math.round(guest.turned.pitch / TAU) * TAU;
    guest.roll[0] += guest.turned.roll;
    guest.turned = { pitch: 0, roll: 0, yaw: 0 };
    guest.squash[0] = -0.2; guest.squash[1] = -2.4;
    guest.wet = 1;
    guest.soaked = true;
    this.splash(guest.x, guest.z, hit * (guest.grade === "miss" ? 0.85 : 1.2), { flat: guest.grade === "miss" });
    if (guest.grade === "miss") { guest.pitch[1] += 3; }
  }

  /** The wave goes over their head: tipped, rolled and stood on end, up again coughing. */
  _swamped(height) {
    const { guest } = this;
    guest.mode = "under";
    guest.since = 0;
    guest.deep = clamp(0.12 + height * 0.1, 0.14, 0.26);
    guest.way = this.chance() < 0.5 ? 1 : -1;
    guest.from = { y: guest.y, pitch: guest.pitch[0], roll: guest.roll[0] };
    guest.plunged = false;
    this.splash(guest.x, guest.z, 0.55 + height * 0.5, { flat: true });
  }

  _tumble(dt, here, want) {
    const { guest } = this;
    const s = guest.since;
    const { from, way, deep } = guest;
    const down = smooth(0, 0.26, s) * (1 - smooth(0.92, 1.24, s));
    const over = smooth(0, 0.34, s);
    guest.sunk = down;
    guest.y = lerp(from.y, here, smooth(0, 0.25, s)) - deep * down + 0.05 * sin(s * 17) * down;
    // Over on their head, legs kicking out of the middle of the ring, then the rest of the way round and up.
    guest.pitch[0] = from.pitch * (1 - over) + TAU * (0.46 * over + 0.54 * smooth(0.82, 1.22, s)) + 0.13 * sin(s * 11) * down;
    guest.roll[0] = from.roll * (1 - over) + way * (0.3 * sin(clamp(s / 1.2) * Math.PI) + 0.12 * sin(s * 8.3) * down);
    spring(guest.ahead, 0.5 * down, 30, 8, dt);
    spring(guest.drift, 0.28 * way * down, 20, 6, dt);
    want.flail = down; want.reach = down;
    guest.wet = 1;
    // Her hair changes while her head is under, where nobody can see it.
    if (s > 0.3) guest.soaked = true;
    if (s > 0.12 && s < 1 && this.chance() < dt * 26) this.rippleAt(guest.x + (this.chance() - 0.5) * 0.7, guest.z + (this.chance() - 0.5) * 0.5, 0.12 + this.chance() * 0.14);
    if (s > 1.08 && !guest.plunged) { guest.plunged = true; this.splash(guest.x, guest.z, 0.5, { up: 0.9 }); }
    if (s > 1.26) this._surfaced();
  }

  _surfaced() {
    const { guest } = this;
    guest.mode = "float";
    guest.since = 0;
    guest.sunk = 0;
    guest.pitch[0] -= Math.round(guest.pitch[0] / TAU) * TAU;
    guest.pitch[1] = 0; guest.roll[1] = 0;
    guest.bob[0] = guest.y - guest.water; guest.bob[1] = 1.3; guest.rising = 0;
    guest.squash[0] = 0.12;
  }

  _afloat(dt) {
    const { t } = this;
    this.floats.forEach((item, i) => {
      const { home } = item;
      item.x = home.x + 0.12 * sin(t * 0.21 + i * 2) + 0.07 * sin(t * 0.13 + i);
      const here = surface(this, item.x, item.z);
      spring(item.bob, here, 60, 5.4, dt);
      spring(item.ahead, clamp(here, -0.3, 1) * 0.3, 10, 3.4, dt);
      item.y = item.bob[0];
      item.z = home.z + item.ahead[0];
      spring(item.pitch, clamp(Math.atan((surface(this, item.x, item.z + 0.3) - surface(this, item.x, item.z - 0.3)) / 0.6) * -0.9, -0.42, 0.42), 40, 4.4, dt);
      spring(item.roll, Math.atan((surface(this, item.x + 0.3, item.z) - surface(this, item.x - 0.3, item.z)) / 0.6) * 0.9, 36, 4, dt);
      item.yaw = home.yaw + 0.35 * sin(t * 0.11 + i * 3) + 0.12 * sin(t * 0.29 + i) + item.ahead[0] * 0.6;
    });
  }

  // ─── Splashes and spray ──────────────────────────────────────────────────

  rippleAt(x, z, power) {
    Object.assign(this.rings[this._ring], { x, z, t: this.t, power });
    this._ring = (this._ring + 1) % RINGS;
  }

  drop(x, y, z, vx, vy, vz, size, life) {
    if (this.calm) return;
    this.drops.set([x, y, z, vx, vy, vz, size, life, life], this._drop * 9);
    this._drop = (this._drop + 1) % DROPS;
  }

  /** Something hits the water: a crown of drops, a jet in the middle and rings running out. */
  splash(x, z, power, { up = 1, flat = false } = {}) {
    this.rippleAt(x, z, power * 1.15);
    if (this.calm) return;
    const y = surface(this, x, z);
    const crown = Math.round(120 * power + 20);
    for (let i = 0; i < crown; i += 1) {
      const a = (i / crown) * TAU + this.chance() * 0.5;
      // Drops leave in fingers, not in an even ring.
      const finger = 0.55 + 0.45 * sin(a * 5 + power * 9) ** 2;
      const out = (flat ? 2.5 : 1.35) * power * (0.45 + this.chance() * 0.9) * finger;
      const lift = (flat ? 2 : 4.3) * sqrt(power) * up * (0.35 + this.chance() * 0.85) * finger;
      const r = 0.42 + this.chance() * 0.14;
      this.drop(x + cos(a) * r, y + 0.03, z + sin(a) * r, cos(a) * out, lift, sin(a) * out, 0.006 + this.chance() ** 4 * 0.036, 1.6);
    }
    // The first of it is still in one piece: tongues of water standing round the hole for a moment.
    const tongues = Math.round(6 + 24 * power);
    for (let i = 0; i < tongues; i += 1) {
      const a = (i / tongues) * TAU + (this.chance() - 0.5) * 0.4;
      const tall = 0.45 + this.chance() ** 1.5 * 0.75;
      const out = (flat ? 2.1 : 1.1) * power * tall;
      this.drop(x + cos(a) * 0.5, y - 0.02, z + sin(a) * 0.5, cos(a) * out, (flat ? 1.5 : 3) * sqrt(power) * up * tall, sin(a) * out, SCRAP + this.chance() * 0.034, 0.3 + this.chance() * 0.35);
    }
    for (let i = 0; i < 12 * power; i += 1) { const a = this.chance() * TAU; this.drop(x + cos(a) * 0.4, y + 0.12, z + sin(a) * 0.4, cos(a) * 0.9 * power, (0.5 + this.chance() * 1.3) * power, sin(a) * 0.6, 0.12 + this.chance() * 0.1 * power, 0.5); }
    if (!flat) for (let i = 0; i < 64 * power; i += 1) this.drop(x + (this.chance() - 0.5) * 0.3, y + 0.05, z + (this.chance() - 0.5) * 0.3, (this.chance() - 0.5) * 0.9, (1.5 + this.chance() ** 0.7 * 4.4) * sqrt(power) * up, (this.chance() - 0.5) * 0.9, 0.006 + this.chance() ** 4 * 0.034, 1.7);
  }

  _drip(dt, rate) {
    if (this.chance() > dt * rate) return;
    const { guest } = this;
    const a = this.chance() * TAU;
    this.drop(guest.x + cos(a) * 0.5, guest.y + 0.05 + this.chance() * 0.6, guest.z + sin(a) * 0.45, cos(a) * 0.35, guest.vy * 0.5 - 0.1, sin(a) * 0.35, 0.008 + this.chance() * 0.01, 1.1);
  }

  _spray(dt) {
    const { drops } = this;
    // Wherever the lip is going over, it throws water off its top and ahead of itself.
    for (const swell of this.swells) {
      const { now, shape } = swell;
      if (now.white * now.height < 0.05 || now.passed > 5) continue;
      this._foamed += dt * 620 * now.white * now.height * (1 - smooth(1, 4, now.passed));
      while (this._foamed > 1) {
        this._foamed -= 1;
        const x = (this.chance() - 0.5) * 9.5;
        // The break starts at one shoulder and runs along the crest.
        if (this.chance() > smooth(-1.4, 1.2, now.white * 3 - abs(x + now.side * 1.6) * 0.42)) continue;
        const crest = now.z + bow(x, now.side);
        const { up, throw: ahead } = hump(now, x, crest);
        const v = shape.speed * (0.65 + this.chance() * 0.65);
        this.drop(x, up * 0.98, crest + ahead, (this.chance() - 0.5) * 0.9, (0.5 + this.chance() * 2.3) * sqrt(now.height), v, 0.007 + this.chance() ** 5 * 0.04, 1.3);
        if (this.chance() < 0.09) this.drop(x, up + 0.05, crest + ahead, (this.chance() - 0.5) * 0.5, 0.5 + this.chance() * 0.8, v * 0.6, 0.13 + this.chance() * 0.2, 0.85);
      }
    }
    for (let i = 0; i < DROPS; i += 1) {
      const o = i * 9;
      if (drops[o + 7] <= 0) continue;
      drops[o + 7] -= dt;
      // Fine spray is stopped by the air sooner than a fat drop, and mist hardly falls at all.
      const mist = drops[o + 6] > MIST;
      const drag = mist ? 1 - dt * 2.2 : 1 - dt * min(1.6, 0.012 / drops[o + 6]);
      drops[o + 3] *= drag; drops[o + 5] *= drag;
      drops[o + 4] = (drops[o + 4] - (mist ? 0.9 : GRAVITY) * dt) * drag;
      drops[o] += drops[o + 3] * dt; drops[o + 1] += drops[o + 4] * dt; drops[o + 2] += drops[o + 5] * dt;
      if (!mist && drops[o + 4] < 0 && drops[o + 1] < 0.6 && drops[o + 1] < surface(this, drops[o], drops[o + 2]) - 0.02) drops[o + 7] = 0;
    }
  }
}

/** The light at each hour: key colour, strength and side, sky, bounce, and what it does to the water. */
export const HOURS = [
  { key: 0xffc890, power: 2.7, from: [3.4, 3.2, -1.2], fill: 1.5, sky: 0xffe0d0, ground: 0x9a9c90, deep: 0x0f86b4, shallow: 0x33bfc0, net: 0x7df0dc, sun: 0xffe2b0, foam: 0xfff3e6, shade: 0x86b6c8 },
  { key: 0xffe6c4, power: 3.0, from: [-2.6, 4.6, 2.6], fill: 1.9, sky: 0xfff0e4, ground: 0xa4b0a0, deep: 0x1290be, shallow: 0x38c8c6, net: 0x86f4e2, sun: 0xfffbea, foam: 0xffffff, shade: 0x8cc4d8 },
  { key: 0xff9a6a, power: 2.6, from: [-3.6, 2.4, -0.6], fill: 1.4, sky: 0xffc0b4, ground: 0x7a7480, deep: 0x0f7aae, shallow: 0x2fb2b6, net: 0x74e8d6, sun: 0xffb88a, foam: 0xffe4d8, shade: 0x7a92bc },
  { key: 0xffdcb8, power: 1.7, from: [2.2, 3.6, 3.2], fill: 0.95, sky: 0xb4b4f0, ground: 0x7c94a0, deep: 0x0a6ea6, shallow: 0x24a4b0, net: 0x66e6da, sun: 0xcfe0ff, foam: 0xd4e6f6, shade: 0x4a78a8 },
];

/** The still's camera as arithmetic, for the flat painter and the checks: [x, y] as shares of the picture, and how far off. */
export function project(x, y, z) {
  const [ex, ey, ez] = CAMERA.eye;
  const [, ay, az] = CAMERA.at;
  const span = hypot(ay - ey, az - ez);
  const c = (ez - az) / span;
  const s = (ey - ay) / span;
  const dy = y - ey;
  const dz = z - ez;
  const deep = -dy * s - dz * c;
  const zoom = 0.5 / Math.tan((CAMERA.fov * Math.PI) / 360);
  return [0.5 + ((x - ex) / deep) * zoom / 1.5, 0.5 - ((dy * c - dz * s) / deep) * zoom, deep];
}
