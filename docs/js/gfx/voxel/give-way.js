/**
 * What stands between the eye and the guest, or right before the lens, gives way: always the whole of it, in a quarter of a second, never with a hole in it.
 * Things (things.js) and the piers of a room (room-cubes.js) go by the same rule.
 */
import { SHARED } from "../kit.js";

/** Metres before the lens in which nothing may stand, and a little more until it comes back. */
const NEAR = 1.1; const BACK = 1.4;
/** Heights of the guest that are to be seen: knee, belt, face. */
const SEEN = [0.5, 1, 1.6];

/** Whether a box stands on the way from one point to another, but for the last piece of it. `clear`: metres to its left and right that count as well. */
export function blocks({ min, max }, from, x, y, z, clear = 0) {
  const long = Math.hypot(x - from.x, y - from.y, z - from.z); let near = 0; let far = 1 - 0.45 / Math.max(long, 0.5);
  for (const [a, b, lo, hi] of [[from.x, x, min.x - clear, max.x + clear], [from.y, y, min.y, max.y], [from.z, z, min.z, max.z]]) { const d = b - a || 1e-6; const p = (lo - a) / d; const r = (hi - a) / d; near = Math.max(near, Math.min(p, r)); far = Math.min(far, Math.max(p, r)); }
  return near < far;
}

/** Whether a box is in the way of the guest's own camera. @param {number} stays how much of it is still there, 0 to 1 @param {number} near metres before the lens in which it may not stand */
export function inTheWay(box, eye, guest, stays = 1, clear = 0, near = NEAR) { return box.distanceToPoint(eye) < near + (stays < 1 ? BACK - NEAR : 0) || SEEN.some((y) => blocks(box, eye, guest.x, guest.y + y, guest.z, clear)); }

/** How far something comes or goes from one picture to the next. */
export function pace(now, then) { return SHARED.uCalm.value ? 1 : Math.min(1, Math.max(0.02, (now - (then ?? now)) / 250)); }
