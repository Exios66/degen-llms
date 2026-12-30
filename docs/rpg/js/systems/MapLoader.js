import { COLLISION, MAP_HEIGHT, MAP_WIDTH, TILE } from "./MapTiles.js";
import { dressingFor, solidCells } from "../world3d/dressing.js";

/**
 * Compiles the map records in `js/data/maps/*.json` into floor and collision grids.
 *
 * A map is a base fill and floor rectangles applied in order; the furniture that
 * stands on it comes from the room's dressing (js/world3d/rooms/).
 */

/** @typedef {{ ground: number[][], collision: number[][] }} MapLayers */

function tileId(name, fallback = TILE.VOID) {
  if (typeof name === "number") return name;
  const id = TILE[String(name).toUpperCase()];
  return id === undefined ? fallback : id;
}

function forEachCell({ x, y, w = 1, h = 1 }, fn) {
  for (let dy = 0; dy < h; dy += 1) {
    for (let dx = 0; dx < w; dx += 1) fn(x + dx, y + dy);
  }
}

const inBounds = (x, y) => x >= 0 && y >= 0 && x < MAP_WIDTH && y < MAP_HEIGHT;

/**
 * @param {object} def a record from js/data/maps/
 * @returns {MapLayers}
 */
export function compileMap(def) {
  const base = tileId(def.base ?? "VOID");
  const ground = Array.from({ length: MAP_HEIGHT }, () => Array(MAP_WIDTH).fill(base));
  const dressing = dressingFor(def.id);
  for (const rect of [...(def.rects ?? []), ...(dressing?.tiles ?? [])]) {
    const tile = tileId(rect.tile);
    forEachCell(rect, (x, y) => { if (inBounds(x, y)) ground[y][x] = tile; });
  }
  // The outer ring is always wall.
  forEachCell({ x: 0, y: 0, w: MAP_WIDTH, h: MAP_HEIGHT }, (x, y) => {
    if (x === 0 || y === 0 || x === MAP_WIDTH - 1 || y === MAP_HEIGHT - 1) ground[y][x] = TILE.WALL;
  });
  const collision = ground.map((row) => row.map((tile) => (COLLISION.has(tile) ? 1 : 0)));
  for (const item of dressing?.props ?? []) {
    for (const [x, y] of solidCells(item)) if (inBounds(x, y)) collision[y][x] = 1;
  }
  for (const [x, y] of dressing?.shut ?? []) if (inBounds(x, y)) collision[y][x] = 1;
  // Doorways stay open whatever stands near them.
  for (const { x, y } of def.doors ?? []) {
    if (x > 0 && y > 0 && x < MAP_WIDTH - 1 && y < MAP_HEIGHT - 1) collision[y][x] = 0;
  }
  return { ground, collision };
}

/**
 * Fetch every room and who is in it. Rejects when any of it cannot be loaded.
 * @param {string} [root] path prefix, relative to the page
 * @returns {Promise<{ maps: Record<string, object>, npcs: Record<string, object[]> }>}
 */
export async function loadWorld(root = "js/data") {
  const { maps: ids } = await fetchJson(`${root}/maps/index.json`);
  const [npcs, ...records] = await Promise.all([
    fetchJson(`${root}/npcs.json`), ...ids.map((id) => fetchJson(`${root}/maps/${id}.json`)),
  ]);
  return { maps: Object.fromEntries(records.map((record) => [record.id, record])), npcs };
}

async function fetchJson(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
}
