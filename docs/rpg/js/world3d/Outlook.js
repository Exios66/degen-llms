/**
 * The real Las Vegas round an outdoor room, seen from where the room stands on the map (js/gfx/skyline.js).
 *
 * A theme asks for it with `city`: `true`, or a record: `place` names another viewpoint than the room's own, `lens`, `dip` and `bearing` are for
 * Skyline, and `apron` is how far the set's own ground reaches from the middle of the plan.
 */
import { Float32BufferAttribute, MathUtils, RingGeometry } from "../../../vendor/three.bundle.js";
import { PLACES } from "../../../js/gfx/vegas/data.js";
import { Skyline } from "../../../js/gfx/skyline.js";

/** @param {import("./RoomBuilder.js").Room} room built but for its city @param {string} quality name of the graphics level */
export function outlook(room, quality) {
  const { city, outdoor } = room.theme;
  const { place = room.mapId, apron = 22, ...options } = city === true ? {} : city ?? {};
  if (!outdoor || !city || !PLACES[place]) return null;
  const view = new Skyline(place, { quality, stage: true, grade: room.theme.grade, ...options });
  room.scene.add(view.group);
  // The painted sky stands in until the pictures are there, with the same horizon.
  view.mesh.visible = false; if (room.dome) { room.dome.rotation.x = (-view.frame.dip * Math.PI) / 180; room.dome.renderOrder = -11; }
  view.ready.then(() => { if (view.over || !view.look) return; view.mesh.visible = true; if (room.dome) room.dome.visible = false; }, () => {});
  // The set's own ground thins out towards its rim and lets the city's through: no line where the two meet.
  const { ground } = room;
  if (ground) {
    ground.geometry.dispose(); ground.geometry = new RingGeometry(0.01, apron, 64, 6); const { position } = ground.geometry.attributes; const tint = new Float32Array(position.count * 4).fill(1);
    for (let i = 0; i < position.count; i += 1) tint[i * 4 + 3] = 1 - MathUtils.smoothstep(Math.hypot(position.getX(i), position.getY(i)) / apron, 0.8, 1);
    ground.geometry.setAttribute("color", new Float32BufferAttribute(tint, 4)); ground.material.vertexColors = true; ground.material.transparent = true; ground.material.depthWrite = false; ground.renderOrder = -10;
  }
  return view;
}
