/** The Boulevard outside the resort, live behind the title. */
import { mountRoom } from "../../rpg/js/world3d/showcase.js";
import { prefersReducedMotion } from "../gfx/stage.js";
import { webglAvailable } from "../gfx/webgl.js";

/** A slow drift along the far kerb, with the hotel to the right of the title. */
export function boulevardShot(t, aspect) {
  const sway = Math.sin(t * 0.06);
  if (aspect < 1) return { eye: [15 + sway * 2, 8, 34], at: [15.4, 0.6, 8], fov: 44 };
  return { eye: [9.5 + sway * 3, 6.2, 28], at: [9.6 + sway, 2.6, 8], fov: 38 };
}

/** @returns {() => void} stops the scene and frees its memory */
export function mountTitleScene(parent) {
  if (!webglAvailable()) return null;
  let view = null;
  let stopped = false;
  const onVisibility = () => { if (view && !prefersReducedMotion()) (document.hidden ? view.stop() : view.start()); };
  mountRoom(parent, "strip_sidewalk", boulevardShot).then((mounted) => {
    view = mounted;
    if (stopped) { view.destroy(); return; }
    // One still frame is the whole show for people who asked for less motion.
    if (prefersReducedMotion()) view.stage.frame(performance.now());
    else view.start();
    document.addEventListener("visibilitychange", onVisibility);
  }).catch((err) => console.warn("The title scene could not start:", err));
  return () => {
    stopped = true;
    document.removeEventListener("visibilitychange", onVisibility);
    view?.destroy();
  };
}
