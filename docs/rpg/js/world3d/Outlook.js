/**
 * The real Las Vegas round an outdoor room, seen from where the room stands on the map (js/gfx/skyline.js).
 *
 * A theme asks for it with `city`: `true`, or a record: `place` names another viewpoint than the room's own, `lens`, `dip` and `bearing` are for
 * Skyline, and `ground: false` is for a room that stands high over the city's ground instead of on it.
 */
import { PLACES } from "../../../js/gfx/vegas/data.js";
import { Skyline } from "../../../js/gfx/skyline.js";

/** Half the plan of a room, in tiles. */
const HALF = 15;
/** Height of the picture's ground: over kerbs and median, under everything that stands on them. */
const LEVEL = 0.15;
/** Seconds in which the sky of the pictures comes in over the painted one; the town follows out of the haze as soon as it is there (skyline.js). */
const DAWNING = 0.9;

/** @param {import("./RoomBuilder.js").Room} room built but for its city @param {string} quality name of the graphics level */
export function outlook(room, quality) {
  const { city, outdoor } = room.theme;
  const { place = room.mapId, ground = true, ...options } = city === true ? {} : city ?? {};
  if (!outdoor || !city || !PLACES[place]) return null;
  const view = new Skyline(place, { quality, stage: true, grade: room.theme.grade, ...options });
  room.scene.add(view.group);
  const rim = ground ? view.meet([HALF, HALF], [HALF, HALF], LEVEL) : null;
  // The painted sky and the set's own ground stand in until then, with the same horizon, and stay for good if nothing ever comes.
  const { dome } = room; const parts = [view.mesh, rim].filter(Boolean); for (const part of parts) part.visible = false;
  if (dome) { dome.rotation.x = (-view.frame.dip * Math.PI) / 180; dome.renderOrder = -11; }
  view.sky.then(() => {
    if (view.over) return;
    for (const part of parts) part.visible = true;
    view.appear(DAWNING, () => { if (dome) dome.visible = false; });
  });
  if (!ground) view.ready.then(() => { if (!view.over && view.look) room.ground.visible = false; }, () => {});
  return view;
}
