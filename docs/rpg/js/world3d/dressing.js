/**
 * Room furniture as plain data, shared by the collision compiler, the 3D room
 * builder and the Node checks. No drawing code here.
 *
 * A room record:
 *   theme    see themes.js (`base` plus overrides, floor `patches`). Out of doors and behind
 *            windows the resort's clock lights every room (RoomLight)
 *   props    [{ p: "propName", v: variant, at: [x, z], r: degrees, s: scale, y: height,
 *              solid: [w, d], use: {...}, when: [phases] }]   `when` for what is only there at some hours, without lamps of its own
 *   crowd    [{ at: [x, z], r, pose, theme, y, look, keep }] or [{ path: [[x, z], …], loop, theme, speed }]
 *            A path is walked to its end and back; `loop: true` closes it. `keep: true` stays
 *            when a slow computer thins the crowd. `when: [phases]` names the parts of the day
 *            (0 dawn, 1 midday, 2 dusk, 3 late night) somebody is there for; they come and go by the doors.
 *   signs    [{ text, at: [x, y, z], h, style, color, r, tilt, back }]
 *   signed   [mapId, …] rooms whose door already has its name built over it, so no label floats there
 *   labelAt  { mapId: height } where a door's name hangs, if the usual height would cover something built there
 *   tiles    [{ tile: "CARPET", x, y, w, h }]  floor changes made after the map's own
 *   shut     [[x, y], …] tiles nobody walks on, though no `solid` covers them: something beside them reaches in, a post, a wheel, an edge of stone
 *
 * Coordinates are in tiles: tile (4, 7) spans x 4–5, z 7–8 and its centre is
 * [4.5, 7.5]. `r: 0` faces the camera (south), 90 faces east, 180 north, -90 west.
 *
 * `use` makes a prop interactive: { prompt, encounter | dialogue | say | npc | sit, speaker, data }.
 * A line of `say` that only suits some hours is { say: line, when: [phases] }.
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

/** The whole tiles a span of floor belongs to: the one it is most on, and any other it covers a good third of. */
function tilesAcross(from, to) {
  const tiles = [];
  for (let i = Math.floor(from); i < Math.ceil(to); i += 1) tiles.push([i, Math.min(i + 1, to) - Math.max(i, from)]);
  const most = tiles.reduce((a, b) => (b[1] > a[1] + 1e-6 ? b : a));
  return tiles.filter((tile) => tile === most || (to - from > 1 && tile[1] > 0.34)).map(([i]) => i);
}

/** Tiles a prop blocks: any it covers by more than a third, or for something too small for that, where it stands. */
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
  return cells.length ? cells : tilesAcross(z0, z1).flatMap((y) => tilesAcross(x0, x1).map((x) => [x, y]));
}

/** The thing to use at a point, within `slack` tiles of it: the nearest, and of several there the one centred closest. */
export function usableAt(usables, x, z, slack = 0) {
  let found = null;
  let best = Infinity;
  for (const item of usables) {
    const [x0, z0, x1, z1] = item.rect;
    const away = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
    if (away > slack) continue;
    const score = away * 100 + Math.hypot(item.x - x, item.z - z);
    if (score < best) { best = score; found = item; }
  }
  return found;
}

/** How many tiles from the middle of a thing to look for a place to stand: its own half, and a little. */
export const standOff = ({ rect }) => Math.ceil(Math.max(rect[2] - rect[0], rect[3] - rect[1]) / 2) + 2;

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
