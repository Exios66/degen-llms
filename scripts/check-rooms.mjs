#!/usr/bin/env node
/**
 * Every furnished room must still be playable: doors, guests, zones and
 * everything usable can be reached on foot, and every prop, floor and encounter
 * a room names exists. Each needs its title card line and small talk too.
 * `node scripts/check-rooms.mjs [mapId…]` limits the rooms.
 */
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "docs");
const from = (path) => import(join(root, path));
const { installWorld, buildMapLayersForId, doorsForMap, getMapDefinition, getNpcsForMap, resolveNpcPosition } = await from("rpg/js/systems/MapData.js");
const { dressingFor, footprint, interactables } = await from("rpg/js/world3d/dressing.js");
const { ROOMS } = await from("rpg/js/world3d/rooms/index.js");
const { ROOM_VOICES } = await from("rpg/js/data/room-voices.js");
const { BASES } = await from("rpg/js/world3d/themes.js");
const { hasProp } = await from("js/gfx/kit.js");
const { FLOORS, WALLS } = await from("js/gfx/surfaces.js");
const { AIR_KINDS } = await from("js/gfx/air.js");
const { HOSTED_ENCOUNTERS } = await from("rpg/js/systems/HostedEncounters.js");
await from("js/gfx/props/index.js");

const data = join(root, "rpg/js/data");
const json = (path) => JSON.parse(readFileSync(join(data, path), "utf8"));
const maps = {};
for (const file of readdirSync(join(data, "maps"))) {
  if (file !== "index.json") { const map = json(`maps/${file}`); maps[map.id] = map; }
}
installWorld({ maps, npcs: json("npcs.json") });
const triggers = json("triggers.json");
const dialogues = json("dialogues.json");
const BESPOKE = new Set(["blackjack", "holdem", "roulette", "house_of_blues", "rhythm", "vegas_strip_drive", "strip_drive"]);

const only = process.argv.slice(2);
const ids = Object.keys(maps).filter((id) => !only.length || only.includes(id));
const problems = [];
let uses = 0;

for (const id of ids) {
  const bad = (text) => problems.push(`${id}: ${text}`);
  const room = dressingFor(id);
  if (!room) { bad("has no dressing"); continue; }
  const voices = ROOM_VOICES[id];
  if (!voices?.flavour) bad("has no line for its title card");
  if (!(voices?.lines.length >= 8)) bad("has fewer than eight overheard lines");
  const def = getMapDefinition(id);
  const { collision } = buildMapLayersForId(id);
  const open = (x, y) => collision[y]?.[x] === 0;
  const seen = new Set();
  const queue = [[def.spawn.x, def.spawn.y]];
  if (!open(def.spawn.x, def.spawn.y)) bad(`spawn ${def.spawn.x},${def.spawn.y} is blocked`);
  while (queue.length) {
    const [x, y] = queue.pop();
    if (seen.has(`${x},${y}`) || !open(x, y)) continue;
    seen.add(`${x},${y}`);
    queue.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  const reach = (x, y) => seen.has(`${x},${y}`);
  const near = (x, y, r) => { for (let dy = -r; dy <= r; dy += 1) for (let dx = -r; dx <= r; dx += 1) if (Math.hypot(dx, dy) <= r + 0.1 && reach(x + dx, y + dy)) return true; return false; };

  for (const d of doorsForMap(id)) {
    if (d.requiresFlag) continue;
    if (!reach(d.x, d.y)) bad(`door ${d.x},${d.y} → ${d.targetMap} is unreachable`);
    const landing = buildMapLayersForId(d.targetMap).collision[d.targetY]?.[d.targetX];
    if (landing !== 0) bad(`door to ${d.targetMap} lands on a blocked tile ${d.targetX},${d.targetY}`);
  }
  for (const npc of getNpcsForMap(id)) {
    for (const phase of [0, 1, 2, 3]) {
      const at = resolveNpcPosition(npc, 720, phase);
      if (!near(at.x, at.y, 2)) { bad(`${npc.id} at ${at.x},${at.y} cannot be reached`); break; }
    }
  }
  for (const t of triggers.filter((entry) => entry.mapId === id)) {
    let ok = false;
    for (let y = t.y; y < t.y + (t.height ?? 1); y += 1) for (let x = t.x; x < t.x + (t.width ?? 1); x += 1) ok ||= reach(x, y);
    if (!ok) bad(`zone "${t.id}" is unreachable`);
  }
  if (room.theme?.base && !BASES[room.theme.base]) bad(`unknown theme base "${room.theme.base}"`);
  if (room.theme?.wall && !WALLS[room.theme.wall]) bad(`unknown wall "${room.theme.wall}"`);
  for (const air of [room.theme?.air ?? []].flat()) if (!AIR_KINDS.includes(air.kind ?? air)) bad(`unknown air "${air.kind ?? air}"`);
  for (const name of [...Object.values(room.theme?.floors ?? {}), ...(room.theme?.patches ?? []).map((p) => p.floor)]) {
    if (!FLOORS[name]) bad(`unknown floor "${name}"`);
  }
  for (const item of room.props ?? []) if (!hasProp(item.p)) bad(`unknown prop "${item.p}"`);
  for (const use of interactables(id)) {
    uses += 1;
    const [x0, z0, x1, z1] = use.rect;
    let ok = false;
    for (const key of seen) {
      const [x, y] = key.split(",").map(Number);
      const dx = Math.max(x0 - (x + 0.5), 0, x + 0.5 - x1); const dz = Math.max(z0 - (y + 0.5), 0, y + 0.5 - z1);
      if (Math.hypot(dx, dz) < 0.9) { ok = true; break; }
    }
    if (!ok) bad(`"${use.prompt ?? use.id}" at ${use.x.toFixed(1)},${use.z.toFixed(1)} cannot be reached`);
    if (use.encounter && !HOSTED_ENCOUNTERS[use.encounter] && !BESPOKE.has(use.encounter)) bad(`unknown encounter "${use.encounter}"`);
    if (use.npc && !getNpcsForMap(id).some((n) => n.id === use.npc)) bad(`use names absent guest "${use.npc}"`);
    if (use.dialogue && !dialogues[use.dialogue]) bad(`unknown dialogue "${use.dialogue}"`);
    if (!use.encounter && !use.dialogue && !use.say && !use.npc) bad(`"${use.prompt ?? use.id}" does nothing`);
  }
  // Furniture that overlaps other furniture by more than a sliver.
  const solids = (room.props ?? []).filter((i) => i.solid).map((i) => ({ i, r: footprint(i) }));
  for (let a = 0; a < solids.length; a += 1) for (let b = a + 1; b < solids.length; b += 1) {
    const [A, B] = [solids[a].r, solids[b].r];
    const w = Math.min(A[2], B[2]) - Math.max(A[0], B[0]); const h = Math.min(A[3], B[3]) - Math.max(A[1], B[1]);
    if (w > 0.3 && h > 0.3) bad(`${solids[a].i.p} at ${solids[a].i.at} overlaps ${solids[b].i.p} at ${solids[b].i.at}`);
  }
}

if (problems.length) {
  console.error(problems.map((p) => `✗ ${p}`).join("\n"));
  console.error(`\n${problems.length} problem(s) in ${ids.length} room(s)`);
  process.exit(1);
}
console.log(`✓ ${ids.length} rooms reachable, ${uses} things to use, ${Object.keys(ROOMS).length} dressed`);
