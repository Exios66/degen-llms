/**
 * The wave pool on the page: the still of the empty pool at this hour, and the living
 * water, guest and spray over it. Flat at once, in WebGL as soon as that has loaded.
 */
import { reducedMotion } from "../settings.js";
import { getWorldPhase } from "../world-cycle.js";
import { followHour, hourPicture } from "./resort-hour.js";
import { el } from "./shell.js";
import { setArt } from "./venue-sets.js";
import { WavePool } from "./wave-motion.js";
import { graphicsQuality, wantsSolid } from "./wheel-dice-kit.js";

const plateAt = (hour) => setArt(`pool-wave-${hour}`);

/**
 * Fill `stage` with the pool and keep it moving for as long as the screen is up.
 * @param {HTMLElement} stage
 * @param {{ session: import("../core.js").PlayerSession, _loop: Function, _onStop: Function }} host
 */
export function mountWavePool(stage, host) {
  const pool = new WavePool({ calm: reducedMotion(), seed: 1 + (Date.now() % 97) });
  const hourNow = () => getWorldPhase(host.session).id;
  stage.append?.(hourPicture(host.session, plateAt, (src) => el("img", { className: "set-photo", src, alt: "", draggable: "false" })));
  let painter = null;
  let last = null;
  let gone = false;
  let paint = 0;

  /** Bring the pool up to this very moment, so a wave sent or a jump made now starts now. */
  const catchUp = () => {
    const now = performance.now();
    const dt = last === null ? 0 : (now - last) / 1000;
    last = now;
    paint += dt;
    pool.step(dt);
  };
  const use = (next) => { painter?.dispose(); painter = next; };
  const look = () => ({ still: plateAt(hourNow()), hour: hourNow(), tier: graphicsQuality() });
  const goFlat = () => import("./wave-pool-2d.js").then(({ createFlatPool }) => { if (!gone) use(createFlatPool(stage, look())); });
  async function goSolid() {
    const { createSolidPool } = await import("./wave-pool-3d.js");
    if (gone) return;
    const solid = createSolidPool(stage, look());
    solid.canvas.hidden = true;
    solid.canvas.addEventListener("webglcontextlost", () => { if (!gone && painter === solid) goFlat(); });
    const wait = () => {
      if (gone) { solid.dispose(); return; }
      if (!solid.ready) { setTimeout(wait, 60); return; }
      solid.canvas.hidden = false;
      use(solid);
    };
    wait();
  }

  let begun = false;
  host._loop(() => {
    if (!begun) {
      begun = true;
      goFlat().then(() => (wantsSolid() ? goSolid() : null)).catch((error) => console.warn("The wave pool could not be drawn", error));
      followHour(stage, host.session, (hour) => painter?.dress(plateAt(hour), hour));
    }
    const began = performance.now();
    const since = last === null ? 0 : began - last;
    catchUp();
    if (painter?.ready) { painter.draw(pool, paint, since); paint = 0; }
    return true;
  });
  host._onStop(() => { gone = true; painter?.dispose(); painter = null; });

  return {
    send(swell, seconds) { catchUp(); pool.send(swell, seconds); },
    leap(grade, early) { catchUp(); pool.leap(grade, early); },
  };
}
