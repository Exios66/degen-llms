/**
 * The real Las Vegas round an outdoor room, seen from where the room stands on the map (js/gfx/vegas/view.js).
 *
 * A theme asks for it with `city`: `true`, or a record of what cityView takes, mostly `omit` for what the set itself builds;
 * `place` names another viewpoint than the room's own, and `apron` is how far the set's own ground reaches from the middle of the plan.
 */
import { Quaternion, Vector3 } from "../../../vendor/three.bundle.js";
import { PLACES } from "../../../js/gfx/vegas/data.js";
import { cityView, settle } from "../../../js/gfx/vegas/view.js";

const DEG = Math.PI / 180;
/** Photo mode looks 69 degrees to either side, and a wide screen shows 40 more at each edge of that. */
const FIELD = 236;
const AHEAD = new Vector3(1, 0, 0);
const side = new Vector3();
const down = new Quaternion();
const level = new Quaternion();

/** @param {import("./RoomBuilder.js").Room} room built but for its city @param {string} quality name of the graphics level */
export function outlook(room, quality) {
  const { city, cam, outdoor } = room.theme;
  const { place = room.mapId, apron = 22, ...options } = city === true ? {} : city ?? {};
  if (!outdoor || !city || !PLACES[place]) return null;
  // The town is looked at from where the walk's camera rests, half way down the room.
  const pitch = cam.pitch * DEG; const height = Math.sin(pitch) * cam.dist;
  const view = cityView(place, { fov: FIELD, quality, camera: height, ...options });
  view.group.position.set(15, height, 15 + Math.cos(pitch) * cam.dist);
  room.scene.add(view.group);
  settle(view, { dome: room.dome, ground: room.ground });
  if (room.ground && view.frame.dip < 12) room.ground.scale.setScalar(apron / room.ground.geometry.parameters.radius);
  let faced = 0;
  /** Lowers the horizon in the direction the camera looks, `yaw` radians to the left of ahead, so that it lies level in every photograph. */
  view.face = (yaw) => {
    if (yaw === faced) return;
    faced = yaw;
    const dip = view.frame.dip * DEG;
    // The view is built lowered straight ahead: right it, then lower it anew.
    down.setFromAxisAngle(side.set(Math.cos(yaw), 0, -Math.sin(yaw)), -dip);
    view.group.quaternion.copy(down).multiply(level.setFromAxisAngle(AHEAD, dip));
    room.dome?.quaternion.copy(down);
  };
  return view;
}
