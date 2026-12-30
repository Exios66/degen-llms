/**
 * The path of a roulette ball to a pocket that has already been decided. Pure
 * numbers, shared by the 3D wheel and the flat one.
 *
 * Lengths are shares of the bowl's radius. Angles are radians clockwise from the
 * top; the rotor turns one way and the ball runs the other.
 */
import { WHEEL_ORDER } from "../roulette.js";
import { seeded } from "../gfx/hash.js";

export const POCKET = (Math.PI * 2) / WHEEL_ORDER.length;
/** Where things sit across the bowl. */
export const BOWL = { rim: 1, track: 0.865, stops: 0.76, rotor: 0.665, numbers: 0.56, pocket: 0.5, cone: 0.44, ball: 0.021 };
/** Heights of the ball's centre at the track and in a pocket. */
const TRACK_Y = 0.075;
const POCKET_Y = -0.085;
export const ROTOR_SPEED = -0.5;

const ease = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;

/** @returns {{ seconds: number, marks: { t: number, sound: string }[], at: (t: number) => { rotor: number, ball: { angle: number, r: number, y: number }, close: number } }} */
export function planSpin(number, seed, start = 0) {
  const rng = seeded(seed);
  const target = WHEEL_ORDER.indexOf(number) * POCKET;
  const leave = 3.5 + rng() * 0.3;
  const land = leave + 0.75;

  // Hops across the frets, in pockets, ending in the decided one.
  const hops = [
    { over: 6 + Math.floor(rng() * 4), lasts: 0.44, high: 0.15 },
    { over: 3 + Math.floor(rng() * 3), lasts: 0.36, high: 0.1 },
    { over: rng() < 0.5 ? -2 : 2, lasts: 0.3, high: 0.075 },
    { over: rng() < 0.6 ? 1 : -1, lasts: 0.24, high: 0.04 },
    { over: 0, lasts: 0.16, high: 0.014 },
  ];
  let angle = target - hops.reduce((sum, hop) => sum + hop.over, 0) * POCKET;
  let t = land;
  for (const hop of hops) {
    Object.assign(hop, { t, from: angle });
    t += hop.lasts;
    angle += hop.over * POCKET;
  }
  const settled = t;
  const seconds = settled + 0.9;

  // Laps on the track, slowing until the speed matches the first hop.
  const first = hops[0].from;
  const drift = ((hops[0].over * POCKET) / hops[0].lasts) * 1.25 * land;
  const laps = Math.PI * 2 * (7 + Math.floor(rng() * 2));
  const curve = Math.max(0, laps / drift - 1);
  const orbit = (time) => { const u = 1 - time / land; return first - drift * (u + curve * u * u); };

  const at = (time) => {
    const rotor = start + ROTOR_SPEED * time;
    const close = ease(Math.min(1, Math.max(0, (time - leave + 0.5) / 1.6)));
    if (time < land) {
      const fall = Math.max(0, (time - leave) / (land - leave));
      const kick = fall > 0.42 && fall < 0.72 ? Math.sin(((fall - 0.42) / 0.3) * Math.PI) * 0.05 : 0;
      return { rotor, close, ball: { angle: rotor + orbit(time), r: mix(BOWL.track, BOWL.pocket, fall ** 1.6), y: mix(TRACK_Y, POCKET_Y, fall ** 1.6) + kick } };
    }
    const hop = hops.findLast((h) => time >= h.t);
    const u = Math.min(1, (time - hop.t) / hop.lasts);
    const arc = 4 * u * (1 - u);
    return {
      rotor, close,
      ball: { angle: rotor + hop.from + hop.over * POCKET * u, r: BOWL.pocket + arc * hop.high * 0.35, y: POCKET_Y + arc * hop.high },
    };
  };
  return {
    seconds, at,
    marks: [{ t: leave + 0.32, sound: "chip" }, { t: land, sound: "ballDrop" }],
    rollsUntil: leave,
  };
}

/** The wheel at rest, with the ball in a pocket once there has been a spin. */
export function restingWheel(number, rotor = 0) {
  if (number == null) return { rotor, close: 0, ball: null };
  return { rotor, close: 0, ball: { angle: rotor + WHEEL_ORDER.indexOf(number) * POCKET, r: BOWL.pocket, y: POCKET_Y } };
}
