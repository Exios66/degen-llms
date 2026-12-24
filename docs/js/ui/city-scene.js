/**
 * Las Vegas out of doors on the casino's pages: which way each picture looks, its still for each of the resort's hours, and the live view that
 * takes the still's place where the browser can draw it. The town itself is gfx/skyline.js; the stills are taken by scripts/capture-city-stills.cjs.
 */
import { webglAvailable } from "../gfx/webgl.js";
import { graphicsSetting } from "../gfx/look.js";
import { hourPicture } from "./resort-hour.js";
import { resortClock } from "../world-cycle.js";
import { el } from "./shell.js";
import { setArt } from "./venue-sets.js";

/**
 * Pictures by name: where the eye stands (a key of PLACES in gfx/vegas/data.js, or metres on its map), degrees from top to bottom (`fov`), degrees the
 * camera looks above the level (`up`), and the size of the still. A live view uses the same frame, so the one lies exactly over the other.
 */
export const SIGHTS = {
  balcony: { place: "guest_room", eye: 92, fov: 34, up: -2, bearing: 1, size: [1200, 840], quality: 0.74 },
  // The penthouse is on 62, but the tower has 43 storeys: like most of the Strip it skips the forties and fifties.
  "balcony-top": { place: "foundation_room", eye: 143, fov: 34, up: -3.5, bearing: 1, size: [1200, 840], quality: 0.74 },
  // From the kerb where the car stops.
  "stop-mandalay_bay": { place: { x: 262, y: -40, ground: -2, eye: 2, bearing: 291 }, fov: 46, up: 15, size: [880, 440] },
  "stop-luxor": { place: "dest_luxor", fov: 44, up: 13, size: [880, 440] },
  "stop-excalibur": { place: { x: 150, y: 930, ground: 0, eye: 2, bearing: 247 }, fov: 40, up: 11, size: [880, 440] },
  "stop-bellagio": { place: { x: 112, y: 2330, ground: -5, eye: 2, bearing: 284 }, fov: 44, up: 12, size: [880, 440] },
  "stop-circa": { place: { x: 2655, y: 8792, ground: -36, eye: 2, bearing: 338 }, fov: 58, up: 22, size: [880, 440] },
  // And with your back to the doors. No stills: these are drawn when somebody turns round.
  "out-mandalay_bay": { place: "dest_mandalay_bay_out", bearing: 72, fov: 38, up: 9, size: [880, 440] },
  "out-luxor": { place: "dest_luxor_out", bearing: 17, fov: 36, up: 9, size: [880, 440] },
  "out-excalibur": { place: { x: 178, y: 1020, ground: 0, eye: 2, bearing: 12 }, fov: 44, up: 13, size: [880, 440] },
  "out-bellagio": { place: "dest_bellagio_out", fov: 44, up: 15, size: [880, 440] },
  "out-circa": { place: "dest_circa_out", bearing: 197, fov: 34, up: 8, size: [880, 440] },
};

/** The options cityPicture and the live view share. */
export function framing(id) {
  const { place, fov, up, bearing, eye, size: [width, height] } = SIGHTS[id];
  return [place, { name: id, width, height, fov, up, ...(bearing == null ? {} : { bearing }), ...(eye == null ? {} : { eye }) }];
}

const stillImage = (src) => el("img", { className: "city-still", src, alt: "", decoding: "async", draggable: "false" });

/** The still of a sight at one hour, 0 (dawn) to 3 (late night). */
export const cityStill = (id, hour) => stillImage(setArt(`${id}-${hour}`));
/** The same, turning with the resort's hour. */
export const cityPhoto = (id, session) => hourPicture(session, (hour) => setArt(`${id}-${hour}`), stillImage);

/** A machine that draws 3D in software keeps the stills, unless its owner has asked for a quality by name. */
let slow = null;
function tooSlow() {
  if (graphicsSetting() !== "auto") return false;
  if (slow === null) {
    const gl = document.createElement("canvas").getContext("webgl2"); const info = gl?.getExtension("WEBGL_debug_renderer_info");
    slow = !gl || /swiftshader|llvmpipe|software|basic render/i.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return slow;
}

/**
 * Lay a live view of the town over whatever `node` holds, once it is ready to be seen. It follows the resort's clock by itself, rests while nobody
 * looks, and lets go of everything when `node` leaves the page for good. Where there is no 3D nothing happens and the still stays.
 * @param {HTMLElement} node positioned, and as large as the picture @param {string} id a key of SIGHTS
 */
export function liveCity(node, id) {
  let live = null; let wanted = id; let over = false;
  if (webglAvailable() && !tooSlow()) {
    // After the page itself has been drawn: the first town takes a moment to arrive.
    setTimeout(async () => {
      try {
        const { CityLive } = await import("../gfx/vegas/live.js");
        if (!over && node.isConnected) live = new CityLive(node, ...framing(wanted));
      } catch (error) { console.warn("The view stays a still.", error); }
    }, 120);
  }
  return {
    /** Whether the view is moving by itself, so that no still has to be drawn for it. */
    get on() { return Boolean(live && !live.over); },
    /** Look somewhere else from now on. */
    turn(next) { wanted = next; live?.turn(...framing(next)); },
    dispose() { over = true; live?.dispose(); live = null; },
  };
}

/**
 * The view at one of the car's stops, to look at from the kerb and to turn round in.
 * @param {string} id a destination of strip-destinations.js
 */
export function stopView(id, session) {
  const still = el("div", { className: "strip-kerb__still" }, [cityPhoto(`stop-${id}`, session)]);
  const node = el("div", { className: `strip-art strip-kerb strip-art--${id}` }, [still]);
  const live = liveCity(node, `stop-${id}`);
  let back = null; let away = false;
  return {
    node, live,
    get away() { return away; },
    /** Turn to the doors, or away from them. */
    async turn() {
      away = !away;
      if (live.on) { live.turn(`${away ? "out" : "stop"}-${id}`); return; }
      if (!away) { back?.remove(); back = null; return; }
      live.turn(`out-${id}`);
      back = await cityDrawing(`out-${id}`, resortClock());
      if (away) still.after(back);
    },
  };
}

/** A sight without a still, drawn once: live views replace it where they can. Without 3D the processor adds the same pictures up. */
export async function cityDrawing(id, clock) {
  const { cityPicture } = await import("../gfx/skyline-frames.js");
  const [place, options] = framing(id);
  const canvas = await cityPicture(place, { ...options, clock });
  canvas.className = "city-still";
  return canvas;
}
