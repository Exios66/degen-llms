#!/usr/bin/env node
/**
 * Every furnished room must still be playable: doors, guests, zones and
 * everything usable can be reached on foot, and every prop, floor and encounter
 * a room names exists. A tap on each usable thing must find it, and guests
 * who walk about must not walk through furniture or each other. Each room needs
 * its title card line and small talk too.
 * `node scripts/check-rooms.mjs [mapId…]` limits the rooms.
 */
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "docs");
const from = (path) => import(join(root, path));
const { installWorld, buildMapLayersForId, doorsForMap, getMapDefinition, getNpcsForMap, resolveNpcPosition, TILE } = await from("rpg/js/systems/MapData.js");
const { nearestReachable } = await from("rpg/js/systems/Pathfinder.js");
const { closes } = await from("rpg/js/world3d/crowd.js");
const { dressingFor, footprint, interactables, standOff, usableAt } = await from("rpg/js/world3d/dressing.js");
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
  const { collision, ground } = buildMapLayersForId(id);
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
  const usables = interactables(id);
  for (const use of usables) {
    uses += 1;
    if (usableAt(usables, use.x, use.z) !== use) bad(`a tap on "${use.prompt ?? use.id}" at ${use.x.toFixed(1)},${use.z.toFixed(1)} finds something else`);
    if (!nearestReachable(collision, def.spawn, { x: Math.floor(use.x), y: Math.floor(use.z) }, standOff(use))) bad(`nobody who taps "${use.prompt ?? use.id}" at ${use.x.toFixed(1)},${use.z.toFixed(1)} can walk up to it`);
    const [x0, z0, x1, z1] = use.rect;
    let ok = false;
    for (const key of seen) {
      const [x, y] = key.split(",").map(Number);
      // Feet can stand anywhere in an open tile but its rim.
      const dx = Math.max(x0 - (x + 0.72), 0, x + 0.28 - x1); const dz = Math.max(z0 - (y + 0.78), 0, y + 0.22 - z1);
      if (Math.hypot(dx, dz) < 0.9) { ok = true; break; }
    }
    if (!ok) bad(`"${use.prompt ?? use.id}" at ${use.x.toFixed(1)},${use.z.toFixed(1)} cannot be reached`);
    if (use.encounter && !HOSTED_ENCOUNTERS[use.encounter] && !BESPOKE.has(use.encounter)) bad(`unknown encounter "${use.encounter}"`);
    if (use.npc && !getNpcsForMap(id).some((n) => n.id === use.npc)) bad(`use names absent guest "${use.npc}"`);
    if (use.dialogue && !dialogues[use.dialogue]) bad(`unknown dialogue "${use.dialogue}"`);
    if (!use.encounter && !use.dialogue && !use.say && !use.npc) bad(`"${use.prompt ?? use.id}" does nothing`);
  }
  // Whoever walks about goes round the furniture, the walls and the people standing there.
  const crowd = room.crowd ?? [];
  const inside = (x, z) => ground[Math.floor(z)]?.[Math.floor(x)] === TILE.WALL ? "a wall" : (room.props ?? []).find((item) => {
    const r = footprint(item);
    return r && x > r[0] + 0.05 && x < r[2] - 0.05 && z > r[1] + 0.05 && z < r[3] - 0.05;
  })?.p;
  const standing = crowd.filter((g) => !g.path);
  const staff = getNpcsForMap(id).flatMap((n) => [0, 1, 2, 3].map((phase) => { const at = resolveNpcPosition(n, 720, phase); return [at.x + 0.5, at.y + 0.5]; }));
  crowd.forEach((g, i) => {
    if (!g.path) return;
    const hits = new Set();
    for (let k = 0; k < g.path.length - (closes(g) ? 0 : 1); k += 1) {
      const [ax, az] = g.path[k]; const [bx, bz] = g.path[(k + 1) % g.path.length];
      const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.1);
      for (let j = 0; j <= n; j += 1) {
        const x = ax + ((bx - ax) * j) / n; const z = az + ((bz - az) * j) / n;
        const through = inside(x, z) ?? (standing.some(({ at }) => Math.hypot(at[0] - x, at[1] - z) < 0.35) ? "a guest" : staff.some(([sx, sz]) => Math.hypot(sx - x, sz - z) < 0.35) ? "staff" : null);
        if (through) hits.add(`${through} near ${x.toFixed(1)},${z.toFixed(1)}`.replace(/(\d+)\.\d/g, "$1"));
      }
    }
    if (hits.size) bad(`walking guest ${i} goes through ${[...hits].join("; ")}`);
  });
  // Staff keep to clear floor at every hour of the day.
  for (const npc of getNpcsForMap(id)) for (const phase of [0, 1, 2, 3]) {
    const at = resolveNpcPosition(npc, 720, phase); const x = at.x + 0.5; const z = at.y + 0.5;
    if (at.x === npc.x && at.y === npc.y) continue;
    const thing = inside(x, z);
    if (thing) bad(`${npc.id} stands in ${thing} at ${at.x},${at.y} in phase ${phase}`);
    const guest = standing.find((g) => Math.hypot(g.at[0] - x, g.at[1] - z) < 0.7);
    if (guest) bad(`${npc.id} stands on the guest at ${guest.at} in phase ${phase}`);
  }
  // Furniture that overlaps other furniture by more than a sliver.
  const solids = (room.props ?? []).filter((i) => i.solid).map((i) => ({ i, r: footprint(i) }));
  for (let a = 0; a < solids.length; a += 1) for (let b = a + 1; b < solids.length; b += 1) {
    const [A, B] = [solids[a].r, solids[b].r];
    const w = Math.min(A[2], B[2]) - Math.max(A[0], B[0]); const h = Math.min(A[3], B[3]) - Math.max(A[1], B[1]);
    if (w > 0.3 && h > 0.3) bad(`${solids[a].i.p} at ${solids[a].i.at} overlaps ${solids[b].i.p} at ${solids[b].i.at}`);
  }
}

if (!only.length) {
  const { getProp, PropBuilder } = await from("js/gfx/kit.js");
  // A picture's key names its canvas: two props that share a key would show one drawing on both.
  const { picture } = PropBuilder.prototype; const owners = new Map();
  PropBuilder.prototype.picture = function record(w, h, o) { const by = owners.get(o.key) ?? new Map(); owners.set(o.key, by.set(`${o.draw}`, this.name.split(/[?:]/)[0])); return picture.call(this, w, h, o); };
  const canvas = new Proxy({}, { get: (_, k) => (k === "measureText" ? () => ({ width: 20 }) : k === "getImageData" || k === "createImageData" ? () => ({ data: new Uint8ClampedArray(4) }) : () => ({ addColorStop() {} })), set: () => true });
  globalThis.document ??= { createElement: () => ({ getContext: () => canvas, width: 8, height: 8 }), documentElement: { dataset: {} } };
  for (const room of Object.values(ROOMS)) for (const item of room.props ?? []) getProp(item.p, item.v);
  for (const [key, by] of owners) if (new Set(by.values()).size > 1) problems.push(`picture key "${key}" is drawn by ${[...by.values()].join(" and ")}`);
  // The still-photography scripts add props of their own to these rooms.
  for (const file of readdirSync(join(root, "../scripts")).filter((name) => /-sets\.js$/.test(name))) {
    const code = readFileSync(join(root, "../scripts", file), "utf8"); const own = new Set([...code.matchAll(/defineProp\("(\w+)"/g)].map((m) => m[1]));
    for (const name of own) if (hasProp(name)) problems.push(`scripts/${file}: "${name}" is already a prop of the resort`);
    for (const [, name] of code.matchAll(/\bp: "(\w+)"/g)) if (!own.has(name) && !hasProp(name)) problems.push(`scripts/${file}: unknown prop "${name}"`);
  }
  // Walkers on the footbridge turn back only inside the stair towers, which begin at half its length.
  const { Object3D } = await from("vendor/three.bundle.js");
  for (const part of getProp("stripBridge", { l: 9.6 }).moving) { const o = new Object3D(); let near = Infinity; let last = null; for (let t = 0; t < 60; t += 1 / 30) { part.tick(o, t, 0, 1 / 30); if (last != null && Math.abs(o.position.z - last) > 1) near = Math.min(near, Math.abs(last)); last = o.position.z; } if (near < 9.6 / 2 + 0.4) problems.push(`a footbridge walker vanishes ${near.toFixed(1)} from the middle`); }
  // Whoever sits on a float is fixed to the floor, so the float stays under them.
  for (const [id, room] of Object.entries(ROOMS)) for (const item of (room.props ?? []).filter((i) => i.p === "poolFloat")) for (const g of (room.crowd ?? []).filter((q) => q.at && q.pose === "sit" && Math.hypot(q.at[0] - item.at[0], q.at[1] - item.at[1]) < 0.6)) if (!((item.v?.drift ?? 1) <= 0.06)) problems.push(`${id}: the ${item.v?.kind} at ${item.at} drifts away from the guest at ${g.at}`);
}

if (problems.length) {
  console.error(problems.map((p) => `✗ ${p}`).join("\n"));
  console.error(`\n${problems.length} problem(s) in ${ids.length} room(s)`);
  process.exit(1);
}
console.log(`✓ ${ids.length} rooms reachable, ${uses} things to use, ${Object.keys(ROOMS).length} dressed`);
