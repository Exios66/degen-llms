import { COLLISION, MAP_HEIGHT, MAP_WIDTH, TILE, TILE_SIZE } from "./MapTiles.js";
import { compileMap } from "./MapLoader.js";
import { dressingFor } from "../world3d/dressing.js";

export { COLLISION, MAP_HEIGHT, MAP_WIDTH, TILE, TILE_SIZE };

/** @typedef {'blackjack' | 'holdem' | 'roulette'} PitZone */

/**
 * @typedef {Object} NpcDef
 * @property {string} id
 * @property {string} name
 * @property {number} x
 * @property {number} y
 * @property {string} sprite
 * @property {string} dialogueId
 * @property {string} [challengeDialogueId] used when the NPC spots you first
 * @property {string} [encounter]
 * @property {string} [direction]
 * @property {PitZone} [zone]
 * @property {{ dir?: string, range?: number }} [sight] line-of-sight challenge cone
 * @property {Record<string, { x: number, y: number }>} [schedule] keyed by world-cycle phase
 */

const SPAWN_DEFAULT = { x: 15, y: 26 };

/** @type {Record<string, object>} */
let maps = {};
/** @type {Record<string, object[]>} */
let npcsByMap = {};
const layerCache = new Map();

/**
 * Installs the records from js/data/maps/ and js/data/npcs.json (see loadWorld).
 * @param {{ maps: Record<string, object>, npcs: Record<string, object[]> }} world
 */
export function installWorld(world) {
  maps = world.maps;
  npcsByMap = world.npcs;
  layerCache.clear();
  return mapIds();
}

export function worldInstalled() {
  return mapIds().length > 0;
}

export function mapIds() {
  return Object.keys(maps);
}

/** The map every save falls back to when its recorded map no longer exists. */
export const DEFAULT_MAP_ID = "main_resort";

/**
 * @returns {{ id: string, label: string, wing: string, spawn: { x: number, y: number }, bgm?: string, doors: object[] }}
 */
export function getMapDefinition(mapId) {
  const map = maps[mapId] ?? maps[DEFAULT_MAP_ID];
  return {
    id: map.id, label: map.label ?? map.id, wing: map.wing ?? "Resort",
    spawn: map.spawn ?? SPAWN_DEFAULT, bgm: map.bgm, doors: map.doors ?? [],
  };
}

export function buildMapLayersForId(mapId) {
  const { id } = getMapDefinition(mapId);
  if (!layerCache.has(id)) layerCache.set(id, compileMap(maps[id]));
  // Hand out a copy: the scene punches holes in the grid for unlocked shortcuts.
  const { ground, collision } = layerCache.get(id);
  return { ground: ground.map((row) => row.slice()), collision: collision.map((row) => row.slice()) };
}

/** Who is in a room. The furniture decides where a guest can stand; the record says who they are. */
export function getNpcsForMap(mapId) {
  const placed = dressingFor(mapId)?.npcs ?? {};
  return (npcsByMap[mapId] ?? []).map((npc) => (placed[npc.id] ? { ...npc, ...placed[npc.id] } : npc));
}

/**
 * Every door leaving a map.
 * @returns {{ x: number, y: number, targetMap: string, targetX: number, targetY: number,
 *             message?: string, venueGate?: string, requiresFlag?: string, requiresChips?: number }[]}
 */
export function doorsForMap(mapId) {
  return getMapDefinition(mapId).doors.map(({ to, toX, toY, ...door }) => ({ ...door, targetMap: to, targetX: toX, targetY: toY }));
}

/** @returns {object | null} the door on `mapId` at this tile, if any */
export function doorAt(mapId, x, y) {
  return doorsForMap(mapId).find((d) => d.x === x && d.y === y) ?? null;
}

/** Day-phase ids from world-cycle.js, in order. */
export const PHASE_KEYS = ["dawn", "midday", "dusk", "late"];

/**
 * Resolve an NPC's position for the current world phase.
 *
 * Schedules may be keyed by world-cycle phase (`dawn`/`midday`/`dusk`/`late`)
 * or by the older `night` key, which still covers dusk and late night.
 *
 * @param {object} npc
 * @param {number} [worldTimeMinutes] legacy footstep clock, used when no phase is given
 * @param {number} [phaseId] world-cycle phase index (0-3)
 */
/**
 * Minutes past midnight at which the world cycle's day starts (Dawn). The
 * mirrored clock runs Dawn 05:00–11:00, Midday 11:00–17:00, Neon dusk
 * 17:00–23:00 and "2 AM clarity" 23:00–05:00, so the HUD time and the phase
 * label agree.
 */
export const WORLD_DAY_START_MINUTES = 300;

/** Minutes past midnight for a world-cycle day progress in [0, 1). */
export function worldTimeForDayProgress(dayProgress = 0) {
  return Math.floor((dayProgress * 1440 + WORLD_DAY_START_MINUTES) % 1440);
}

/** World-cycle phase index (0 dawn … 3 late) for a mirrored clock time. */
export function phaseIdForWorldTime(minutes = 720) {
  return Math.floor((((minutes - WORLD_DAY_START_MINUTES) % 1440) + 1440) % 1440 / 360);
}

export function resolveNpcPosition(npc, worldTimeMinutes = 720, phaseId = null) {
  const schedule = npc.schedule;
  if (!schedule) return { x: npc.x, y: npc.y };

  const idx = phaseId != null ? phaseId : phaseIdForWorldTime(worldTimeMinutes);
  const byPhase = schedule[PHASE_KEYS[idx]];
  if (byPhase) return { x: byPhase.x, y: byPhase.y };
  if (idx >= 2 && schedule.night) return { x: schedule.night.x, y: schedule.night.y };
  if (idx < 2 && schedule.day) return { x: schedule.day.x, y: schedule.day.y };
  return { x: npc.x, y: npc.y };
}
