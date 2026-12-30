/**
 * The players and the ball of a game being watched, as positions and moves with
 * no picture of them. The 3D stadium (sports-stadium.js) and the flat drawing
 * (sports-stage.js) both draw this; sports-plays.js tells it what happens.
 *
 * The world is 100 long and 45 deep, the shape of the drawings in
 * sports-art.js. x runs left to right, y from the far side to the near one, and
 * z is height.
 */
import { seeded } from "../gfx/hash.js";
import { reducedMotion } from "../settings.js";
import { lookOf, teamColors } from "./sports-art.js";

export const LENGTH = 100;
export const DEPTH = 45;
export const SKINS = ["#f2cfae", "#d9a57a", "#a86f47", "#6b4028"];
const HAIR = ["#2a1c18", "#1c1518", "#4a2c1c", "#8a5a38"];
const KIND_OF = { NFL: "gridiron", NCAAF: "gridiron", NBA: "court", NCAAB: "court", NHL: "rink", Soccer: "pitch", Tennis: "tennis", MLB: "diamond" };

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** What a side wears: its colours at home, white with its colours away. */
function kitFor(sport, name, side) {
  const [main, second] = teamColors(name);
  if (sport === "Tennis") {
    const { skin, hair, style, kit } = lookOf(name);
    return { shirt: kit, trim: "#f3eee3", shorts: "#f3eee3", shade: "#cfc6ba", sock: "#f3eee3", boot: "#f3eee3", hat: hair, skin, hair, hairstyle: style, gear: "racket" };
  }
  const [shirt, trim] = side ? ["#f3eee3", main] : [main, second];
  const base = { shirt, trim, shorts: side ? main : second, shade: "#2a2030", sock: shirt, boot: "#1b1420", hat: "#2a1c18", gear: sport === "NHL" ? "stick" : null };
  if (["NFL", "NCAAF", "NHL"].includes(sport)) return { ...base, helmet: true, hat: main };
  if (sport === "MLB") return { ...base, brim: true, hat: main, shorts: "#e9e4d8", shade: "#bdb6aa" };
  return base;
}

export class PlayWorld {
  /** @param {object} event @param {Record<string, number>} tall how tall a player stands in each kind of place */
  constructor(event, tall) {
    this.sport = event.sport;
    this.kind = KIND_OF[event.sport];
    this.tall = tall[this.kind];
    this.colors = [teamColors(event.home), teamColors(event.away)];
    this.kits = [kitFor(event.sport, event.home, 0), kitFor(event.sport, event.away, 1)];
    this.players = [];
    this.ball = { x: 50, y: 22.5, z: 0, holder: null, flight: null, hidden: false };
    this.queue = [];
    this.follow = { x: null, zoom: 1 };
    /** How loud the stands are, and for whom: a side, or null for everybody. */
    this.cheer = 0;
    this.cheerFor = null;
    this.lamp = 0;
    /** Where the football is spotted, for the line across the field. */
    this.marker = null;
    this.clock = 0;
    this.brisk = 1;
    this.rng = seeded(event.label.length * 977 + 13);
    this.still = reducedMotion();
    this.onStep = null;
  }

  /* ── Cast ── */

  add(side, x, y, extra = {}) {
    const index = this.players.length;
    const kit = this.kits[side];
    const look = { skin: SKINS[(index * 7 + side) % 4], hair: HAIR[(index * 5) % 4], ...kit, ...(kit.helmet || kit.brim || kit.hairstyle ? {} : { hat: HAIR[(index * 5) % 4] }) };
    const player = { side, index, x, y, tx: x, ty: y, z: 0, speed: 0, stride: index * 1.7, pace: 16, face: side ? 1 : -1, pose: null, swing: 0, gear: kit.gear, look, ...extra };
    this.players.push(player);
    return player;
  }

  of(side) { return this.players.filter((p) => p.side === side); }

  /** Run `fn` after some seconds of play. */
  after(seconds, fn) { this.queue.push({ at: this.clock + seconds, fn }); }

  /** Send the ball somewhere, in an arc. `to` may be a player, who is met where they are. */
  send(to, seconds, height = 0, then = null) {
    const { ball } = this;
    ball.holder = null;
    ball.flight = { from: { x: ball.x, y: ball.y, z: ball.z }, to, seconds: Math.max(0.05, seconds), t: 0, height, then };
  }

  give(player) { Object.assign(this.ball, { holder: player, flight: null, hidden: false }); }

  /** Everything planned is dropped: a new play is about to start. */
  clear() { this.queue = []; this.ball.flight = null; for (const p of this.players) { p.pose = null; p.swing = 0; } }

  /** The stands rise for a side. */
  burst(side) { this.cheer = 1; this.cheerFor = side; }

  /* ── Time ── */

  step(dtReal) {
    const dt = dtReal * this.brisk;
    this.clock += dt;
    const due = this.queue.filter((job) => job.at <= this.clock);
    this.queue = this.queue.filter((job) => job.at > this.clock);
    for (const job of due) job.fn();
    this.onStep?.(dt);
    const { ball } = this;
    for (const p of this.players) {
      const [dx, dy] = [p.tx - p.x, p.ty - p.y];
      const gap = Math.hypot(dx, dy);
      const move = this.still ? gap : Math.min(gap, dt * Math.max(p.pace, gap * 1.6) * Math.min(1, gap / 1.5 + 0.25));
      if (gap > 0.01) { p.x += (dx / gap) * move; p.y += (dy / gap) * move; }
      const speed = dt ? move / dt : 0;
      p.speed += (speed - p.speed) * Math.min(1, dt * 12);
      p.stride += dt * (p.pose === "cheer" ? 9 : 5 + p.speed * 0.42);
      if (Math.abs(dx) > 0.4) p.face = Math.sign(dx);
      else if (p.pose !== "cheer") p.face = Math.sign(ball.x - p.x) || p.face;
      p.z = p.pose === "cheer" && !this.still ? Math.abs(Math.sin(p.stride * 0.8)) * 1.1 : 0;
      p.swing = Math.max(0, p.swing - dt * 3.4);
    }
    if (ball.flight) {
      const f = ball.flight;
      f.t = this.still ? 1 : Math.min(1, f.t + dt / f.seconds);
      const to = { x: f.to.x, y: f.to.y, z: f.to.look ? this.tall * 0.5 : f.to.z ?? 0 };
      ball.x = f.from.x + (to.x - f.from.x) * f.t;
      ball.y = f.from.y + (to.y - f.from.y) * f.t;
      ball.z = f.from.z + (to.z - f.from.z) * f.t + f.height * 4 * f.t * (1 - f.t);
      if (f.t >= 1) {
        ball.flight = null;
        if (f.to.look) ball.holder = f.to;
        f.then?.();
      }
    } else if (ball.holder) {
      const { holder } = ball;
      ball.x = holder.x + holder.face * this.tall * 0.24;
      ball.y = holder.y + 0.3;
      ball.z = this.carry(holder);
    }
    this.cheer = Math.max(0, this.cheer - dtReal * 0.45);
    this.lamp = Math.max(0, this.lamp - dtReal * 0.6);
  }

  /** Height the ball is held at: dribbled, on the ice, at the feet or in the hands. */
  carry(holder) {
    if (this.kind === "court") return this.still ? 3 : 0.6 + Math.abs(Math.sin(this.clock * 8)) * 3.4;
    if (this.kind === "rink") return 0.2;
    if (this.kind === "pitch") return 0.7;
    return this.tall * (holder.pose === "reach" ? 0.85 : 0.5);
  }

  dispose() { this.queue = []; }
}
