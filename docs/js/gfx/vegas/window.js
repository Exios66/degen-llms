/**
 * The town behind the windows of an indoor room (room side of pane.js). A room's theme asks for it with
 *   glass: { place: "skyfall_lounge", range: [-1, 1, -0.4, 0.3] }      or a list, one record for each side of the building
 *   place    a key of PLACES, or a spot of its own { x, y, ground, eye, bearing }: where it is and what compass bearing the glass looks along
 *   range    the part of the view that can come into sight, as tangents left, right, bottom, top of the glass's own axis; `side` "north" unless told
 *   lens     how large the town is drawn: 1 as the eye would see it. `nearest` tiles from the glass the view stops widening
 *   share    width of the picture against that of a window wall, for smaller windows
 * The town is drawn into one picture a few times a second (on low graphics when the light has changed), and every pane of that side shares it.
 */
import { LinearMipmapLinearFilter } from "../../../vendor/three.bundle.js";
import { SHARED } from "../kit.js";
import { glassOn, nobodyHome } from "./pane.js";
import { cityWindow } from "../skyline-frames.js";

/** Width of the picture and seconds between two pictures while cars drive. */
const FINE = {
  low: { width: 1280, pause: Infinity }, medium: { width: 2560, pause: 0.2 },
  high: { width: 3584, pause: 0.1 }, ultra: { width: 4096, pause: 0.06 },
};
/** Frames that go by between two pictures at least, so that a slow machine is not asked for one every time. */
const REST = 3;
/** How far the clock moves before the light is worth another picture: four seconds of a two-hour day. */
const TICK = 0.0006;

/** @param {object | object[]} spec see the head of this file @param {string} quality name of the graphics level @param {object} [grade] the room's own finish, for the city to go through unharmed */
export function cityGlass(spec, quality = "medium", grade = null) {
  const fine = FINE[quality] ?? FINE.medium;
  const panes = [spec].flat().map(({ side = "north", place, range = [-1, 1, -0.4, 0.3], lens = 1, nearest = 6, share = 1, ...options }) => {
    const [left, right, bottom, top] = range; const width = Math.round(fine.width * share);
    const out = cityWindow(place, { pane: range, width, height: Math.round((width * (top - bottom)) / (right - left)), quality, grade, ...options });
    // A pane far off is smaller than its picture: without smaller copies the lamps in it would crawl.
    out.texture.generateMipmaps = true; out.texture.minFilter = LinearMipmapLinearFilter; out.texture.anisotropy = 4;
    const { uniforms } = glassOn(side);
    uniforms.tCity.value = out.texture; uniforms.uRange.value.set(left, right, bottom, top); uniforms.uLens.value = lens; uniforms.uNearest.value = nearest;
    return { out, uniforms };
  });
  let shown = -1; let age = 0; let frames = 0; let next = 0; let seen = 0;
  const paint = (renderer, { out, uniforms }) => { out.draw(renderer, shown, SHARED.uTime.value, true); uniforms.uTint.value = 1; uniforms.uKnee.value = 1.6 + 4 * out.hour.lamps; };
  return {
    panes,
    /** Call once a frame, before the room is drawn, with the time of its day (0 to 1). */
    draw(renderer, clock, dt) {
      age += dt; frames += 1;
      // Pictures that have arrived since are shown at once.
      const come = panes.reduce((n, { out }) => n + out.city.arrived, 0); if (come !== seen) { seen = come; shown = -1; }
      if (shown < 0 || Math.abs(clock - shown) > TICK) { shown = clock; age = 0; frames = 0; for (const pane of panes) paint(renderer, pane); return; }
      if (SHARED.uCalm.value || frames <= REST || age < fine.pause / panes.length) return;
      // One side after the other.
      age = 0; frames = 0; paint(renderer, panes[next]); next = (next + 1) % panes.length;
    },
    dispose() {
      // The next room has moved in already, and may look out of the same glass.
      for (const { out, uniforms } of panes) { if (uniforms.tCity.value === out.texture) uniforms.tCity.value = nobodyHome(); out.dispose(); }
    },
  };
}
