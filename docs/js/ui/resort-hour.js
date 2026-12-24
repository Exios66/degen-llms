/** Pictures that keep up with the resort's clock while the guest stands in front of them. */
import { getWorldPhase } from "../world-cycle.js";

const LOOK_EVERY_MS = 2000;
const FADE_MS = 2400;

/**
 * Run `turn(hour)` each time the resort's hour changes, for as long as `node` is on the page.
 * `node` should already be drawn for the hour it is now.
 * @param {HTMLElement} node @param {import("../core.js").PlayerSession} session
 * @param {(hour: number) => void} turn takes 0 (dawn) to 3 (late night)
 */
export function followHour(node, session, turn) {
  let shown = getWorldPhase(session).id;
  const watch = setInterval(() => {
    if (!node.isConnected) { clearInterval(watch); return; }
    const hour = getWorldPhase(session).id;
    if (hour === shown) return;
    shown = hour;
    turn(hour);
  }, LOOK_EVERY_MS);
  return node;
}

/** Put `next` where `old` is and let it fade in over it. CSS keeps the two in the same place. */
export function fadeTo(old, next) {
  next.classList.add("is-turning");
  old.after(next);
  setTimeout(() => { old.remove(); next.classList.remove("is-turning"); }, FADE_MS);
  return next;
}

/**
 * A still that is a different picture at each hour.
 * @param {(hour: number) => string} at the name or address of the picture for an hour
 * @param {(name: string) => HTMLImageElement} make
 */
export function hourPicture(session, at, make) {
  let img = make(at(getWorldPhase(session).id));
  // The frame may be redrawn around the picture, so it is the newest one that is watched.
  const follow = (node) => followHour(node, session, async (hour) => {
    const next = make(at(hour));
    // A lazy picture would wait to be on the page, and this one waits to be loaded first.
    next.loading = "eager";
    await next.decode?.().catch(() => {});
    if (img.isConnected) img = follow(fadeTo(img, next));
  });
  return follow(img);
}
