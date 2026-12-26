/**
 * Who is in the water and how the sea carries them: guests treading water, paddlers at the edge of the wash, the
 * surfers who live off the wave machine and the riders of the water slide. The sea itself is in surf.js.
 */
import { Euler, Quaternion, Vector3 } from "../../vendor/three.bundle.js";
import { hash2 } from "./hash.js";
import { OLD_ROOMS, Person } from "./people.js";
import { LEVEL, seaMaths as M, waveOf } from "./surf.js";

const { PI, abs, atan2, cos, exp, hypot, max, min, sin } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const mix = (a, b, k) => a + (b - a) * k;
const ease = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const bump = (x) => exp(-x * x);
const turnTo = (from, to) => atan2(sin(to - from), cos(to - from));

const next = {}; const edge = {}; const v = new Vector3();
const q = new Quaternion(); const q2 = new Quaternion(); const e = new Euler(0, 0, 0, "YXZ");
const X = new Vector3(1, 0, 0); const Y = new Vector3(0, 1, 0);

/** Guests who ride on something rather than swim. */
const ABOARD = new Set(["sit", "recline", "sleep", "drink"]);

/**
 * Let the sea have `person`, a guest standing in the water at tile `a.x`, `a.z`. Call it before the figure's own
 * `update` with `done` false, to say what is coming, and after it with `done` true, to put them there.
 */
export function afloat(person, a, sea, dt, done) {
  if (!done) {
    if (person.sea !== sea) { person.sea = sea; person.buoy = null; person.known = -1; person.afloat = { tread: 1, thrill: 1, chin: 0, jump: 0, duck: 0, step: 0 }; }
    // Somebody sitting on a lilo goes where the lilo goes.
    if (person.known !== sea.buoys.length && !person.buoy?.deck) {
      const deck = sea.buoys.find((b) => b.deck && hypot(b.home.x - a.x, b.home.z - a.z) < 0.65);
      if (deck) person.buoy = deck; else person.buoy ??= sea.buoy(a.x, a.z, { stiff: 46, damp: 8, grip: 0.55, tilt: 0.45, drift: 0.12, spin: 0.25 });
      person.known = sea.buoys.length;
    }
    const cue = person.afloat; const { buoy, seed } = person;
    cue.tread = ABOARD.has(a.pose) ? 0 : 1;
    cue.jump = cue.duck = cue.chin = 0; person.hop = 0;
    // In a pool with no waves it comes and goes by itself.
    cue.thrill = sea.surf ? 0 : 0.15 + 0.85 * ease(-0.2, 0.5, sin(sea.t * 0.31 + seed) + 0.5 * sin(sea.t * 0.83 + seed * 2.1));
    if (buoy.deck || !sea.surf) return;
    const { in: wait, h, broken } = sea.crest(a.x, a.z, next); const big = ease(0.1, 0.3, h); const kind = seed % 3;
    // They start to stir when they see it coming and calm down once it has gone.
    cue.thrill = clamp(big * ease(2.4, 1.1, wait) * ease(-1.2, -0.7, wait) + 0.12);
    cue.chin = big * bump((wait - 0.1) / 0.5);
    if (kind === 0 || broken < -0.2) {
      // Down, then up with it: off the bottom just before the crest arrives.
      const up = clamp((0.38 - wait) / 0.95); const air = 4 * up * (1 - up);
      person.hop = big * (air * 0.24 - 0.09 * bump((wait - 0.62) / 0.2)); cue.jump = big * min(1, air * 1.7);
    } else if (kind === 1) { cue.duck = big * bump((wait + 0.05) / 0.38); person.hop = -0.5 * cue.duck; cue.chin *= 1 - cue.duck; }
    return;
  }
  const { buoy: b, root, body } = person; let x = 0; let y = person.hop; let z = 0;
  if (b.deck) {
    // Where they sit on it, turned and tipped with it.
    v.set(a.x - b.home.x, a.y + 0.06, a.z - b.home.z).applyQuaternion(q.setFromEuler(e.set(b.pitch, b.turn, b.roll)));
    x = v.x - (a.x - b.home.x); y = v.y - (a.y + 0.06); z = v.z - (a.z - b.home.z);
  }
  root.position.set(a.x + b.x + x, a.y + b.y + y, a.z + b.z + z);
  root.rotation.y = person.angle + b.turn;
  // The lean is the sea's, not the guest's, so it is turned back into the way they face.
  const c = cos(root.rotation.y); const s = sin(root.rotation.y);
  body.rotation.set(b.pitch * c - b.roll * s, 0, b.roll * c + b.pitch * s);
}

/** A guest on dry sand at the water's edge minds their feet when the wash comes in: up on their toes, a pace or two back, and down again once it has gone. */
export function atEdge(person, a, sea, dt) {
  const { edge: up, speed } = sea.wash(a.x, edge);
  const wet = ease(-0.12, 0.25, up - a.z) * (a.speed ? 0 : 1) * (sea.calm ? 0 : 1);
  if (!person.afloat && !wet) return;
  const cue = person.afloat ??= { tread: 0, step: 0, going: 0, back: 0 };
  // Quick to jump, slow to settle.
  cue.step += (wet * clamp(0.45 + abs(speed) * 0.5) - cue.step) * (1 - exp(-dt * (wet > cue.step ? 9 : 1.8)));
  if (cue.step < 0.004) cue.step = 0;
  // Guests who are only standing there give way; the player stays where they were put.
  if (cue.back === undefined || a.id === "player") return;
  const was = cue.back; const want = wet * (0.2 + 0.05 * (person.seed % 4));
  cue.back += (want - was) * (1 - exp(-dt * (want > was ? 3.2 : 0.8))); if (cue.back < 0.002 && !want) cue.back = 0;
  cue.going = clamp((cue.back - was) / max(dt, 0.004) * 2.2, -1, 1);
  // Some paddle on the spot as long as it lasts; the step back shows either way.
  if (cue.back > 0.002) cue.step = max(cue.step, min(0.5, abs(cue.going) * 1.5));
  person.root.position.z += cue.back;
}

/**
 * One movement into the next without a jump: when `key` changes, whatever step there was between the two is worked off
 * over the next moment instead of taken at once.
 */
class Join {
  constructor(rate = 7) { this.rate = rate; this.key = undefined; this.last = new Vector3(); this.owed = new Vector3(); }

  /** Move `at` to where it should be shown. */
  pass(at, key, dt) {
    if (this.key !== undefined && key !== this.key) this.owed.copy(this.last).sub(at);
    else this.owed.multiplyScalar(exp(-dt * this.rate));
    this.key = key; at.add(this.owed); this.last.copy(at);
  }
}

/** Put a figure that belongs to a prop in the room beside its first part. */
function cast(o, look) {
  const who = new Person(look, { fine: false, size: OLD_ROOMS });
  o.parent.add(who.root); who.face(0, true);
  return who;
}

// ─── Surfers ───────────────────────────────────────────────────────────────

const SURFERS = [
  { x: 0.9, s: -5.75, rides: [1, 4], side: 1, look: { outfit: "lifeguard", color: 0x1f8f8c, skin: 0x8d5a3a, hair: 0x1c1518, hairstyle: "locs" } },
  { x: 4.1, s: -5.95, rides: [0, 3], side: -1, look: { outfit: "swim", color: 0xff6a3a, skin: 0xf2cfae, hair: 0xd8b06a, hairstyle: "ponytail" } },
  { x: 2.5, s: -6.2, rides: [2], side: 1, look: { outfit: "swim", color: 0xf6c83a, skin: 0xc98d62, hair: 0x3a2418, hairstyle: "wavy" } },
];
export const SURFER_COUNT = SURFERS.length;
/** Room to ride in, clear of the slide on one side and the rocks on the other. */
const LANE = [0.4, 5.6];
/** Seconds before the crest that a surfer turns for the beach. */
const READY = 2.1;
const wave = {}; const ends = [0, 0]; const here = [0, 0]; const back = [0, 0];

/**
 * One surfer and their board, `o`. Where they are comes from the clock and the wave they chose, like everything else in
 * the sea; how they get their weight there is springs. A ride: turn and paddle, up as the face takes the board, drop,
 * turn off the bottom, trim, then kick out, come in with the white water or fall, and paddle back out.
 */
export class Surfer {
  constructor(o, i, sea) {
    Object.assign(this, SURFERS[i], { o, i, n: NaN });
    this.who = cast(o, this.look); sea.surfers.push(this);
    this.who.pose = "astride"; this.who.cue = { crouch: 0.4, lean: 0, side: this.side, pull: 0, rate: 1 };
    /** Pitch, turn, forward, up and yaw of the figure on the board; each with its speed. */
    this.v = new Float32Array(10); this.v[4] = 0;
    this.join = new Join(6); this.step = new Join(8);
    this.yaw = PI; this.aside = 0; this.up = false; this.way = 1; this.under = 0; this.bank = 0; this.nose = 0; this.board = new Quaternion(); this.fresh = true;
  }

  /** The wave being ridden, or last ridden, at time `t`. */
  _pick(sea, t) {
    for (let n = sea.waves[0].n + 1, k = 0; k < 14; n -= 1, k += 1) {
      if (!this.rides.includes(((n % 6) + 6) % 6)) continue;
      waveOf(n, wave);
      const met = wave.start + M.passAt(this.s) - M.waveAge(this.x, 0, wave.tilt, wave.seed);
      if (wave.h < 0.38 || met - READY > t) continue;
      if (n === this.n) return;
      const r = hash2(n, this.i, 31); this.n = n; this.met = met; this.wave = { ...wave }; this.wet = false;
      this.way = wave.from < -4 ? 1 : wave.from > 4 ? -1 : r < 0.5 ? -1 : 1;
      if (this.x + this.way * 2 < LANE[0] || this.x + this.way * 2 > LANE[1]) this.way = -this.way;
      this.end = r < 0.34 ? "fall" : r < 0.62 ? "kick" : "in";
      this.over = met + (this.end === "fall" ? 1.25 + r * 2 : this.end === "kick" ? 0.95 + (r - 0.34) * 1.4 : 2.05);
      this.rest = { fall: 3, kick: 1.5, in: 1.3 }[this.end];
      this._ride(this.over, ends);
      return;
    }
  }

  /** Where the board is on the wave at time `t`. */
  _ride(t, out) {
    const w = this.wave; const k = t - this.met; const go = max(0, k);
    // Across the face, slower into each turn and quicker out of it.
    const x = clamp(this.x + this.way * (1.15 * (go - 0.5 * (1 - exp(-go * 2))) + 0.2 * sin(max(0, go - 0.5) * 3.1)), LANE[0], LANE[1]);
    const crest = M.crestAt(M.waveAge(x, t - w.start, w.tilt, w.seed));
    const face = 0.62 * ease(0.05, 0.75, k) - 0.24 * ease(0.8, 1.25, k) + 0.3 * ease(1.45, 2.1, k);
    out[0] = x; out[1] = mix(this.s, crest + face, ease(-0.35, 0.15, k));
    return out;
  }

  _where(t, out) {
    if (!(t < this.over + this.rest)) {
      // Home: seaward first, then along, at the speed of somebody lying down.
      const far = hypot(ends[0] - this.x, this.home - this.s); const k = clamp((t - this.over - this.rest) / max(1.5, far / 0.78)); const u = k * k * (3 - 2 * k) * 0.35 + k * 0.65;
      out[0] = mix(ends[0], this.x, u * u * 0.6 + u * 0.4); out[1] = mix(this.home, this.s, u); this.out = k; return out;
    }
    this.out = 0;
    if (t < this.over) return this._ride(t, out);
    // The wave goes on without them: over the back of it, or left behind in the foam.
    const k = t - this.over; const slip = this.end === "kick" ? -0.15 : this.end === "fall" ? 0.55 : 0.35;
    this._ride(t, out);
    const stop = ends[1] + slip * (1 - exp(-k * 2.2)) + (this.end === "kick" ? -0.5 : 0) * ease(0.1, 0.9, k);
    out[1] = mix(out[1], stop, ease(0, 0.45, k)); out[0] = ends[0] + (out[0] - ends[0]) * (1 - ease(0, 0.6, k));
    return out;
  }

  update(sea, dt) {
    const { o, who, v: j } = this; const { cue } = who; const { t } = sea;
    const waiting = sea.calm;
    if (!waiting) this._pick(sea, t);
    const riding = !waiting && Number.isFinite(this.n);
    let k = 99;
    if (riding) {
      k = t - this.met; this._ride(this.over, ends);
      const slip = this.end === "kick" ? -0.65 : this.end === "fall" ? 0.55 : 0.35; this.home = ends[1] + slip;
      this._where(t, here);
    } else { here[0] = this.x; here[1] = this.s; this.out = 1; }
    const left = riding ? t - this.over : 99;
    const onFace = riding && k > -0.1 && left < 0;
    // Whoever is not riding goes up and over whatever comes.
    const water = sea.at(sea.x + here[0], sea.shore + here[1], next);
    const loose = onFace ? 0 : ease(0, 0.8, left) * ease(-0.4, -1.1, min(k, 0));
    // Whoever has the wave has the right of way. The others make room.
    let room = 0;
    if (!onFace) for (const other of sea.surfers) if (other !== this) {
      // Whoever is up is watched for where they will be in a moment.
      const { x: ox, z: oz } = other.o.position; const far = other.up ? 1 : 0; const dx = here[0] + this.aside - ox - other.way * 0.55 * far; const dz = here[1] - oz;
      const d = min(hypot(here[0] + this.aside - ox, dz), hypot(dx - other.way * 0.55 * far, dz - 1.3 * far));
      room += (dx < 0 || (dx === 0 && this.i < other.i) ? -1 : 1) * ease(2, 0.7, d) * 1.7;
    }
    this.up = onFace;
    if (!onFace) for (const { swims } of sea.riders) if (swims.on) { const dx = here[0] + this.aside - swims.x; room += (dx < 0 ? -1 : 1) * ease(1.5, 0.7, hypot(dx, here[1] - swims.s)) * 1.5; }
    this.aside += (clamp(room, -1.7, 1.7) - this.aside) * (1 - exp(-dt * (onFace ? 1.2 : 1.9)));
    const x = here[0] + this.aside + 0.12 * sin(t * 0.31 + this.i * 2) * (this.out >= 1 ? 1 : 0); const s = here[1] + water.carry * 0.35 * (riding && k < 1 && k > -1.1 ? 0 : loose || (k < 0 ? 0 : 1) * ease(0, 0.8, left));

    // Which way the nose points: along the ride, back out to sea, or at the next set.
    let want = PI + 0.35 * sin(t * 0.21 + this.i * 1.3); let quick = 1.8;
    if (riding) {
      if (k < -0.05) { if (k > -READY) { want = 0; quick = 3; } }
      else if (left < 0) { this._ride(t + 0.09, back); want = atan2(back[0] - here[0], back[1] - here[1]) * 1.25; quick = 8; }
      else if (this.end === "kick" && left < 0.9) { want = this.way * 2.4; quick = 5; }
      else if (left < this.rest) { want = this.end === "in" ? 0.5 * this.way : this.way * 1.3; quick = 1.5; }
      else if (this.out < 0.97) { want = atan2(this.x - ends[0], this.s - this.home); }
    }
    if (this.fresh) this.yaw = want;
    const turned = turnTo(this.yaw, want) * (1 - exp(-dt * quick)); this.yaw += turned;
    // It leans into its turns, harder when it is going faster.
    const lean = clamp((turned / max(dt, 0.004)) * (onFace ? 0.3 : 0.06), -0.6, 0.6);
    this.bank += (lean - this.bank) * (1 - exp(-dt * 7));

    // The board lies on the water between its nose and its tail.
    const fx = sin(this.yaw); const fz = cos(this.yaw); const reach = 0.62;
    const yn = sea.height(sea.x + x + fx * reach, sea.shore + s + fz * reach); const yt = sea.height(sea.x + x - fx * reach, sea.shore + s - fz * reach);
    const nose = clamp(atan2(yt - yn, 2 * reach), -0.6, 0.62); this.nose = this.fresh ? nose : mix(this.nose, nose, 1 - exp(-dt * 14));
    const steep = sea.crest(sea.x + x, sea.shore + s, next);
    // Duck under what is already white; the board comes up behind it.
    const duck = !onFace && riding && left > this.rest ? ease(0, 0.3, steep.broken) * ease(0.13, 0.26, steep.h) * bump((steep.in + 0.02) / 0.34) : 0;
    this.under += (duck - this.under) * (1 - exp(-dt * 14)); const { under } = this;
    const flip = riding && this.end === "fall" ? clamp(left / 0.9) : 0; const tumbling = flip > 0 && flip < 1;
    // A board is lifted by what goes under it, not thrown.
    const top = max(yn * 0.5 + yt * 0.5, water.y); this.top = this.fresh ? top : mix(this.top, top, 1 - exp(-dt * (onFace ? 24 : 9)));
    o.position.set(x, this.top + 0.045 - under * 0.26 + (tumbling ? sin(flip * PI) * 0.45 : 0), s);
    this.join.pass(o.position, !riding ? 0 : this.n * 4 + (left < 0 ? 0 : left < this.rest ? 1 : this.out < 1 ? 2 : 3), dt);
    q.setFromEuler(e.set(this.nose + under * 0.25 - (onFace ? 0.12 * ease(1.6, 0.9, k) : 0), this.yaw, -this.bank));
    if (tumbling) q.multiply(q2.setFromAxisAngle(Y.set(0.25, 0.2, 0.95).normalize(), flip * flip * (3 - 2 * flip) * PI * 2));
    o.quaternion.copy(q); this.board.copy(q); Y.set(0, 1, 0);

    sea.wakes[1 + this.i].set(x, s, this.yaw, onFace ? ease(0, 0.4, k) * 1.15 : riding && this.out > 0 && this.out < 0.95 ? 0.35 : 0);

    // How they are on it: lying, sitting or standing, and swimming after a fall.
    const fallen = riding && this.end === "fall" && left > 0 && left < 2.75;
    const standing = riding && k > 0.02 && left < (this.end === "kick" ? 0.95 : this.end === "in" ? 0.35 : 0);
    const lying = !standing && !fallen && riding && ((k > -READY + 0.35 && k < 0.02) || (left > this.rest - 0.35 && this.out < 0.93));
    who.pose = fallen ? (left < 0.75 ? "tumble" : "swim") : standing ? "surf" : lying ? "paddle" : "astride";
    cue.pull = lying ? (k < 0 ? ease(-READY + 0.5, -READY + 0.9, k) : 1) * (1 - under) : 0; cue.rate = k < 0 && k > -READY ? 1.35 : 1;
    // Low for the drop, up to trim, low again when the white water hits.
    cue.crouch = 0.3 + 0.55 * bump((k - 0.42) / 0.3) + 0.35 * bump((k - 1.25) / 0.25) + 0.3 * ease(1.6, 2, k) + 0.04 * sin(t * 5);
    cue.lean = clamp(this.bank * 2.2 * this.side, -1, 1);
    const pose = standing ? [0, this.side * 1.4, 0, 0.05] : lying ? [PI / 2, 0, -0.72, 0.14] : [0, 0, -0.12, -0.4];
    for (let i = 0; i < 4; i += 1) {
      if (this.fresh) { j[i * 2] = pose[i]; j[i * 2 + 1] = 0; continue; }
      const n = max(1, Math.ceil(dt / 0.02));
      for (let m = 0; m < n; m += 1) { j[i * 2 + 1] += ((pose[i] - j[i * 2]) * 95 - j[i * 2 + 1] * 16) * (dt / n); j[i * 2] += j[i * 2 + 1] * (dt / n); }
    }
    who.update(min(dt, 0.1), t);
    const { root } = who;
    if (fallen) this._swimIn(sea, left, x, s, t);
    else {
      const climb = riding && this.end === "fall" && left >= 2.75 ? ease(2.75, 3.4, left) : 1;
      v.set(0, j[6], j[4]).applyQuaternion(this.board).add(o.position);
      root.position.copy(v);
      // A rider stays more upright than the board under them.
      q.copy(this.board); if (standing) { q2.setFromEuler(e.set(this.nose * 0.35, this.yaw, -this.bank * 0.9)); q.slerp(q2, 0.7); }
      q.multiply(q2.setFromAxisAngle(Y, j[2])).multiply(q2.setFromAxisAngle(X, j[0]));
      if (climb < 1) root.quaternion.slerp(q, 1 - exp(-dt * 7)); else root.quaternion.copy(q);
      this.off = false;
    }
    this.step.pass(root.position, fallen ? 1 : 0, dt);
    this.fresh = false;
  }

  /** Off the board, under, and up again beside it. */
  _swimIn(sea, k, x, s, t) {
    const { root } = this.who;
    if (!this.off) { this.off = true; this.from = root.position.clone(); this.spun = root.quaternion.clone(); }
    const { from } = this; const water = sea.height(sea.x + x, sea.shore + s);
    const down = 0.62; const sx = x - this.way * 0.55; const ss = s + 0.15;
    if (k < down) {
      const u = k / down; root.position.set(mix(from.x, sx, u), from.y + 1.5 * k - 6.4 * k * k, mix(from.z, ss, u));
      root.quaternion.copy(this.spun).multiply(q2.setFromAxisAngle(X, u * 2.1)); return;
    }
    if (!this.wet) { this.wet = true; sea.splash(sea.x + sx, sea.shore + ss, 0.075); }
    const up = ease(1.0, 1.55, k); const sink = from.y + 1.5 * down - 6.4 * down * down;
    root.position.set(sx, mix(min(sink, water - 1.35) - 0.2 * ease(down, 0.9, k), water - 0.72 + 0.09 * bump((k - 1.6) / 0.2), up), ss);
    root.quaternion.setFromEuler(e.set(mix(1.2, 0, up), mix(this.way * 0.6, this.way * PI / 2, up), 0.06 * sin(t * 2)));
  }
}

// ─── The water slide ───────────────────────────────────────────────────────

const RIDERS = [
  { outfit: "swim", color: 0x2fb6b4, skin: 0xc98d62, hair: 0x3a2418, hairstyle: "short" },
  { outfit: "swim", color: 0xf25c8a, skin: 0xf2cfae, hair: 0xd8b06a, hairstyle: "bun" },
  { outfit: "swim", color: 0x5d8a52, skin: 0x7a4a30, hair: 0x1c1518, hairstyle: "afro" },
];
export const RIDER_COUNT = RIDERS.length;
const STEP = 1 / 60;

/** Seconds and speeds down a slide: a rider pushes off slowly, is pulled down it and is dragged at by the bends. */
export function slideRun(path, { push = 0.5, pull = 5.2, drag = 0.55 } = {}) {
  const at = [0]; for (let i = 1; i < path.length; i += 1) at.push(at[i - 1] + hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1], path[i][2] - path[i - 1][2]));
  const run = [0]; let s = 0; let speed = push; let i = 0;
  while (s < at.at(-1)) {
    while (i < at.length - 2 && at[i + 1] < s) i += 1;
    const fall = (path[i][1] - path[i + 1][1]) / max(1e-4, at[i + 1] - at[i]);
    speed = max(0.4, speed + (pull * fall - drag * speed * 0.55) * STEP); s += speed * STEP; run.push(min(s, at.at(-1)));
  }
  const steps = run.map((d) => { let k = 0; while (k < at.length - 2 && at[k + 1] < d) k += 1; return k + clamp((d - at[k]) / max(1e-4, at[k + 1] - at[k])); });
  return { steps, time: (run.length - 1) * STEP, speed };
}

/**
 * One rider of the slide and their ring, `o`: down it, out over the pool, a splash, a paddle to the side, up on to the
 * deck, round to the tower and up its stairs. Points are in the slide's own tiles. `tour` is the walk back, from the
 * water's edge to the top.
 */
export class Rider {
  constructor(o, i, path, run, tour) {
    Object.assign(this, { o, i, path, run, tour });
    this.who = cast(o, RIDERS[i]); this.lap = NaN; this.join = new Join(6); this.at = new Vector3(); this.yaw = 0; this.lean = 0; this.tilt = new Quaternion(); this.fresh = true;
    /** Where they are in the pool, for whoever has to make room. */
    this.swims = { on: false, known: false, x: 0, s: 0 };
    this.legs = [0]; for (let k = 1; k < tour.length; k += 1) this.legs.push(this.legs[k - 1] + hypot(tour[k][0] - tour[k - 1][0], (tour[k][1] - tour[k - 1][1]) * 1.6, tour[k][2] - tour[k - 1][2]));
    const last = path.at(-1); this.exit = last;
    const [ex, , ez] = last; const [tx, , tz] = tour[0]; this.swim = hypot(tx - ex - sin(last[3]) * 1.4, tz - ez - cos(last[3]) * 1.4) / 0.75;
    this.walk = this.legs.at(-1) / 1.35;
    /** Sit at the top, slide, fly and skim, paddle, climb out and walk. */
    this.cues = [1.4, run.time, 1.5, this.swim, 1.1, this.walk]; this.whole = this.cues.reduce((a, b) => a + b, 0);
  }

  update(sea, base, t, dt) {
    const { o, who, path, run, tour, exit } = this; const { at } = this;
    // Three of them, never evenly spaced.
    let k = t + this.whole * (this.i / 3 + 0.04 * this.i * this.i); const { swims } = this; const lap = Math.floor(k / this.whole); k -= lap * this.whole;
    let stage = 0; while (stage < 5 && k > this.cues[stage]) { k -= this.cues[stage]; stage += 1; }
    const u = k / this.cues[stage]; const dir = exit[3]; let yaw = this.yaw; let pitch = 0; let roll = 0; let speed = 0; let pose = "sit"; let turn = 9;
    const wx = (x) => base.x + x; const wz = (z) => base.z + z;
    if (stage <= 1) {
      const f = stage ? run.steps[min(run.steps.length - 1, Math.round(k / STEP))] : 0; const n = min(path.length - 2, Math.floor(f)); const m = f - n; const a = path[n]; const b = path[n + 1];
      at.set(mix(a[0], b[0], m), mix(a[1], b[1], m) - 0.02, mix(a[2], b[2], m)); yaw = a[3] + turnTo(a[3], b[3]) * m; pitch = mix(a[4], b[4], m) - 0.28 - 0.1 * ease(0, 0.2, stage ? u : 0);
      // Up the wall in the bends.
      const c = path[min(path.length - 1, n + 4)]; const bend = turnTo(a[3], c[3]); const fast = stage ? run.steps[min(run.steps.length - 1, Math.round(k / STEP) + 1)] - f : 0;
      roll = clamp(-bend * fast * 6, -0.5, 0.5); turn = 14; pose = stage && u > 0.06 ? "cheer" : "sit";
      if (!stage) { at.x -= 0.3 * (1 - ease(0.5, 1, u)); pitch = 0; }
    } else if (stage === 2) {
      // Off the lip, on to the water, and a skim that dies away.
      const go = 1.4 * (1 - exp(-k * 2.6)); at.set(exit[0] + sin(dir) * go, 0, exit[2] + cos(dir) * go); const water = sea ? sea.height(wx(at.x), wz(at.z)) : LEVEL;
      const land = ease(0.05, 0.3, k); at.y = mix(exit[1] - 0.02 - 1.5 * k * k, water + 0.08 - 0.3 * bump((k - 0.42) / 0.16), land); yaw = dir; pitch = mix(exit[4] - 0.4, -0.3 * bump((k - 0.6) / 0.3), land); pose = k < 0.9 ? "cheer" : "sit";
      if (sea && k > 0.18 && this.lap !== lap) { this.lap = lap; sea.splash(wx(at.x), wz(at.z), 0.2); this.hit = t; }
    } else if (stage === 3) {
      const [tx, , tz] = tour[0]; const sx = exit[0] + sin(dir) * 1.4; const sz = exit[2] + cos(dir) * 1.4; const go = u * u * (3 - 2 * u) * 0.5 + u * 0.5 + 0.012 * sin(k * 4.1);
      at.set(mix(sx, tx, go), 0, mix(sz, tz, go)); const water = sea ? sea.height(wx(at.x), wz(at.z)) : LEVEL; at.y = water + 0.08; yaw = atan2(tx - sx, tz - sz); turn = 2.2; pitch = 0.05 * sin(k * 4.1); roll = 0.05 * sin(k * 2.05);
    } else {
      const far = stage === 4 ? 0 : u * this.legs.at(-1); let n = 0; while (n < tour.length - 2 && this.legs[n + 1] < far) n += 1;
      const m = clamp((far - this.legs[n]) / (this.legs[n + 1] - this.legs[n])); const a = tour[n]; const b = tour[n + 1];
      at.set(mix(a[0], b[0], m), mix(a[1], b[1], m), mix(a[2], b[2], m)); yaw = atan2(b[0] - a[0], b[2] - a[2]); turn = 6;
      if (stage === 4) { at.y = mix(-0.35, a[1], ease(0.1, 0.75, u)); at.z += 0.35 * (1 - ease(0.2, 0.9, u)); pose = u < 0.7 ? "lean" : "idle"; yaw = PI; } else { pose = "idle"; speed = 1.35; }
    }
    this.join.pass(at, stage, dt);
    if (sea) { if (!swims.known) { swims.known = true; sea.riders.push(this); } swims.on = stage === 2 || stage === 3; swims.x = wx(at.x) - sea.x; swims.s = wz(at.z) - sea.shore; }
    // Sitting puts the hips at the height of the seat; walking puts the feet on the floor.
    const seated = stage < 4; const drop = seated ? -0.3 : 0;
    const s = this.fresh ? 1 : 1 - exp(-dt * turn); this.yaw += turnTo(this.yaw, yaw) * s;
    q.setFromEuler(e.set(pitch, this.yaw, roll)); if (this.fresh) this.tilt.copy(q); else this.tilt.slerp(q, 1 - exp(-dt * 12));
    this.drop = this.fresh ? drop : mix(this.drop, drop, 1 - exp(-dt * 7));
    who.pose = pose === "cheer" ? "sit" : pose; who.whoop = seated && pose === "cheer"; who.update(min(dt, 0.1), t, speed);
    who.root.quaternion.copy(this.tilt); who.root.position.copy(v.set(0, this.drop, 0).applyQuaternion(this.tilt)).add(at);
    // The ring is worn: round the hips on the slide, held there on the walk.
    this.worn = this.fresh ? 0 : mix(this.worn, seated ? 0 : 1, 1 - exp(-dt * 7));
    v.set(0, 0.02 + this.worn * (0.54 + 0.015 * sin(t * 9)), 0.03).applyQuaternion(this.tilt); o.position.copy(at).add(v); o.quaternion.copy(this.tilt);
    this.fresh = false;
    return this.hit === undefined ? 99 : t - this.hit;
  }
}
