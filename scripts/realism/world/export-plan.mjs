#!/usr/bin/env node
/**
 * The plan of a room as the walk knows it, for Blender: floors, walls, doors, signs, everything placed, and who stands where.
 *
 *   node scripts/realism/world/export-plan.mjs OUT [mapId…]      writes OUT/<mapId>.json, for all rooms unless some are named
 *
 * Coordinates are the walk's: x east, z towards the camera, metres; `r` in degrees, 0 faces the camera, 90 east.
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..", "docs"); const from = (path) => import(join(root, path));
const { buildMapLayersForId, doorsForMap, getMapDefinition, getNpcsForMap, installWorld, TILE } = await from("rpg/js/systems/MapData.js");
const { dressingFor, footprint, interactables } = await from("rpg/js/world3d/dressing.js");
const { resolveTheme } = await from("rpg/js/world3d/themes.js");
const { PLACES } = await from("js/gfx/vegas/data.js");
const { pictureFor } = await from("js/gfx/skyline-sums.js");

const [out, ...only] = process.argv.slice(2);
if (!out) { console.error("usage: export-plan.mjs OUT [mapId…]"); process.exit(1); }
const data = join(root, "rpg/js/data"); const json = (path) => JSON.parse(readFileSync(join(data, path), "utf8")); const maps = {};
for (const file of readdirSync(join(data, "maps"))) if (file !== "index.json") { const map = json(`maps/${file}`); maps[map.id] = map; }
installWorld({ maps, npcs: json("npcs.json") });
const NAMES = Object.fromEntries(Object.entries(TILE).map(([name, id]) => [id, name]));

/** Tiles of one kind as few rectangles: [x, z, w, d]. */
function rects(grid, wanted) {
  const left = grid.map((row) => row.map((t) => wanted(t))); const found = [];
  for (let y = 0; y < left.length; y += 1) for (let x = 0; x < left[y].length; x += 1) {
    if (!left[y][x]) continue;
    let w = 1; while (left[y][x + w]) w += 1;
    let d = 1; while (left[y + d]?.slice(x, x + w).every(Boolean)) d += 1;
    for (let j = 0; j < d; j += 1) left[y + j].fill(false, x, x + w);
    found.push([x, y, w, d]);
  }
  return found;
}

mkdirSync(out, { recursive: true });
for (const id of Object.keys(maps)) {
  if (only.length && !only.includes(id)) continue;
  const def = getMapDefinition(id); const { ground, collision } = buildMapLayersForId(id); const room = dressingFor(id) ?? {}; const theme = resolveTheme(room.theme, def.wing);
  const floors = {}; for (const t of new Set(ground.flat())) floors[NAMES[t]] = rects(ground, (g) => g === t);
  const hold = (theme.city && theme.city !== true ? theme.city.place : null) ?? id; const place = PLACES[hold];
  writeFileSync(join(out, `${id}.json`), JSON.stringify({
    id, label: def.label, wing: def.wing, spawn: def.spawn, outdoor: Boolean(theme.outdoor), floors, blocked: rects(collision, (c) => c === 1),
    doors: doorsForMap(id).map(({ x, y, to, message }) => ({ x, z: y, to, label: maps[to]?.label, message })),
    theme: { wall: theme.wall, wallHeight: theme.wallHeight, ceiling: theme.ceiling ?? null, floors: theme.floors, patches: theme.patches, cam: theme.cam, city: theme.city ?? null },
    place: place ? { key: hold, bearing: place.bearing, eye: place.eye, picture: pictureFor(hold) } : null,
    props: (room.props ?? []).map((p) => ({ name: p.p, at: p.at, r: p.r ?? 0, s: p.s ?? 1, y: p.y ?? 0, v: p.v ?? {}, solid: footprint(p), when: p.when ?? null, use: p.use?.prompt ?? null })),
    signs: room.signs ?? [], uses: interactables(id).map(({ rect, prompt }) => ({ rect, prompt })),
    people: [...getNpcsForMap(id).map(({ id: who, name, x, y }) => ({ id: who, name, at: [x + 0.5, y + 0.5] })), ...(room.crowd ?? []).map(({ at, path, pose }) => ({ at: at ?? path?.[0], path, pose }))],
  }, null, 1));
  console.log(id, `${room.props?.length ?? 0} props`);
}
