/**
 * Room furniture as plain data, shared by the collision compiler, the 3D room
 * builder and the Node checks. No drawing code here.
 *
 * A room record:
 *   theme    see themes.js (`base` plus overrides, floor `patches`)
 *   props    [{ p: "propName", v: variant, at: [x, z], r: degrees, s: scale, y: height,
 *              solid: [w, d], use: {...} }]
 *   crowd    [{ at: [x, z], r, pose, theme, y }] or [{ path: [[x, z], …], theme, speed }]
 *   signs    [{ text, at: [x, y, z], h, style, color, r, tilt, back }]
 *   tiles    [{ tile: "CARPET", x, y, w, h }]  floor changes made after the map's own
 *
 * Coordinates are in tiles: tile (4, 7) spans x 4–5, z 7–8 and its centre is
 * [4.5, 7.5]. `r: 0` faces the camera (south), 90 faces east, 180 north, -90 west.
 *
 * `use` makes a prop interactive: { prompt, encounter | dialogue | say | npc | sit, speaker, data }.
 */
import { ROOMS } from "./rooms/index.js";

export function dressingFor(mapId) { return ROOMS[mapId] ?? null; }

/** Axis-aligned footprint of a prop in tiles: [x0, z0, x1, z1], or null. */
export function footprint(item) {
  if (!item.solid) return null;
  const [w, d] = item.solid;
  const turned = Math.abs(Math.round((item.r ?? 0) / 90)) % 2 === 1;
  const hw = (turned ? d : w) / 2;
  const hd = (turned ? w : d) / 2;
  const [x, z] = item.at;
  return [x - hw, z - hd, x + hw, z + hd];
}

/** Tiles a prop blocks: any tile it covers by more than a third. */
export function solidCells(item) {
  const rect = footprint(item);
  if (!rect) return [];
  const [x0, z0, x1, z1] = rect;
  const cells = [];
  for (let y = Math.floor(z0); y < Math.ceil(z1); y += 1) {
    for (let x = Math.floor(x0); x < Math.ceil(x1); x += 1) {
      const w = Math.min(x + 1, x1) - Math.max(x, x0);
      const h = Math.min(y + 1, z1) - Math.max(y, z0);
      if (w * h > 0.34) cells.push([x, y]);
    }
  }
  return cells;
}

/** Everything in a room the player can use, with its reach rectangle. */
export function interactables(mapId) {
  const room = dressingFor(mapId);
  if (!room) return [];
  return (room.props ?? []).filter((item) => item.use).map((item, index) => {
    const [x, z] = item.at;
    const rect = item.use.area ?? footprint(item) ?? [x - 0.35, z - 0.35, x + 0.35, z + 0.35];
    return {
      id: item.use.id ?? `${mapId}:${item.p}:${index}`, ...item.use, rect,
      x: (rect[0] + rect[2]) / 2, z: (rect[1] + rect[3]) / 2, height: item.use.height ?? 1.7,
    };
  });
}
