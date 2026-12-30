#!/usr/bin/env node
/**
 * Referential-integrity check for the resort walk's world data.
 *
 * Loads every map, NPC, dialogue node, quest, trigger, and easter egg and
 * asserts they point at things that exist: dialogue ids resolve, encounters
 * route, warp targets land on walkable tiles, NPCs stand on walkable tiles,
 * and every spawn point is reachable. Run with: node scripts/smoke-test-rpg.mjs
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const rpgRoot = join(here, "..", "docs", "rpg");

const {
  COLLISION, MAP_HEIGHT, MAP_WIDTH, DEFAULT_MAP_ID,
  buildMapLayersForId, doorsForMap, getMapDefinition, getNpcsForMap,
  installWorld, resolveNpcPosition,
} = await import(join(rpgRoot, "js/systems/MapData.js"));
const { HOSTED_ENCOUNTERS } = await import(join(rpgRoot, "js/systems/HostedEncounters.js"));
const { interactables } = await import(join(rpgRoot, "js/world3d/dressing.js"));
const { TILE } = await import(join(rpgRoot, "js/systems/MapTiles.js"));
const { RPG_ITEMS } = await import(join(rpgRoot, "js/systems/Inventory.js"));
const { DEX_REGISTRY, recordDex } = await import(join(rpgRoot, "js/systems/Dex.js"));
const { QuestManager } = await import(join(rpgRoot, "js/systems/QuestManager.js"));
const { DialogueManager } = await import(join(rpgRoot, "js/systems/DialogueManager.js"));
const { PLAN, connections, routeBetween } = await import(join(rpgRoot, "js/systems/RoomGraph.js"));
const { COUNTER_REACH, TALK_REACH, counterBetween, findPath, nearestReachable } = await import(join(rpgRoot, "js/systems/Pathfinder.js"));
const {
  HAIR_COLORS, OUTFIT_COLORS, SKIN_TONES, defaultAppearance, resolvePalette,
} = await import(join(rpgRoot, "js/systems/CharacterAppearance.js"));
const { DEALER_ROSTER } = await import(join(here, "..", "docs", "js", "dealers.js"));
const jsRoot = join(here, "..", "docs", "js");
const { CAST, castDealer, castForNpc, castForSpeaker } = await import(join(jsRoot, "gfx/cast.js"));
const { HAIRSTYLES, OUTFITS } = await import(join(jsRoot, "gfx/people.js"));
const { lookFromPalette, randomGuest } = await import(join(jsRoot, "gfx/looks.js"));
const { crowdActors, turnCrowd, walkCrowd } = await import(join(rpgRoot, "js/world3d/crowd.js"));
const { Chatter } = await import(join(rpgRoot, "js/systems/Chatter.js"));
const { atThisHour, linesAt } = await import(join(rpgRoot, "js/systems/HourWords.js"));
const { ARCHETYPES } = await import(join(rpgRoot, "js/systems/CharacterAppearance.js"));
const {
  ARCHETYPE_PERKS, HIGH_ROLLER_SALON_CHIP_MIN, applyBuyInBonus, applyFirstSpinBonus, chosenArchetype,
} = await import(join(jsRoot, "archetype-perks.js"));
const { HIGH_LIMIT_SALON_CHIP_MIN, canEnterHighLimitSalon, highLimitSalonChipMin } = await import(
  join(jsRoot, "venues.js"));
const { createBarRound, orderBarVenueDrink } = await import(join(jsRoot, "bar.js"));
const { ensureAmenities } = await import(join(jsRoot, "casino-amenities.js"));
const { WORLD_PHASES } = await import(join(jsRoot, "world-cycle.js"));
const { phaseIdForWorldTime, worldTimeForDayProgress } = await import(
  join(rpgRoot, "js/systems/MapData.js"));
const { PlayerSession, RPG_START_MAP, SAVE_VERSION, defaultRpgState,
  bootstrapSessionForRpg, hasCasinoProfileProgress, hasRpgProgress, isCasinoOnlyProfile } = await import(
  join(here, "..", "docs", "js", "core.js"));
const { buyInForSession, cashOutToBank, ensureBank } = await import(join(jsRoot, "bank-account.js"));
const { TIER_EXPERIENCE } = await import(join(jsRoot, "rewards-perks.js"));
const { settleArchetypeChoice } = await import(join(rpgRoot, "js/systems/SaveAdapter.js"));
const { settleSitting } = await import(join(rpgRoot, "js/systems/OverlayBase.js"));
const { RHYTHM_PAID_SETS_PER_DAY, RHYTHM_SET_PAYOUT, RhythmOverlay, STAGE_KEYS } = await import(join(rpgRoot, "js/systems/overlays/RhythmOverlay.js"));
const { VegasStripDriveOverlay } = await import(join(rpgRoot, "js/systems/overlays/VegasStripDriveOverlay.js"));
const { DENTS, FARE, createStripDriveGame } = await import(join(rpgRoot, "js/systems/vegas-strip-drive.js"));
const { namedKey } = await import(join(rpgRoot, "../js/arcade/engine/runner.js"));

const readJson = (rel) => JSON.parse(readFileSync(join(rpgRoot, rel), "utf8"));
const dialogues = readJson("js/data/dialogues.json");
const triggers = readJson("js/data/triggers.json");
const quests = readJson("js/data/quests.json");
const eggs = readJson("js/data/easter_eggs.json");

// MapLoader.loadWorld() fetches over HTTP for the browser; off the wire we read
// the same records straight off disk and install them the same way main.js does.
const mapIndex = readJson("js/data/maps/index.json");
const world = {
  maps: Object.fromEntries(
    mapIndex.maps.map((id) => [id, readJson(`js/data/maps/${id}.json`)]),
  ),
  npcs: readJson("js/data/npcs.json"),
};
const MAP_IDS = installWorld(world);
const doors = MAP_IDS.flatMap((mapId) =>
  doorsForMap(mapId).map((d) => ({ ...d, mapId })));

/** Encounters with a screen of their own, mirrored from EncounterBridge's alias table. */
const BESPOKE = ["house_of_blues", "rhythm", "vegas_strip_drive"];
const ENCOUNTER_IDS = new Set([
  ...BESPOKE, ...Object.keys(HOSTED_ENCOUNTERS),
]);

const failures = [];
const fail = (msg) => failures.push(msg);
let checks = 0;
const check = (ok, msg) => { checks += 1; if (!ok) fail(msg); };

// Effects on an opening challenge line must survive follow-up dialogue and
// choices, and effects on a chosen encounter must be delivered exactly once.
{
  const manager = new DialogueManager({ hidden: true }, {});
  manager.load({
    challenge: { text: "Hello", reputation: { staff: 1 }, next: "choices" },
    choices: { text: "Choose", choices: [{ label: "Play", reputation: { staff: 2 }, encounter: "craps" }] },
  });
  manager._renderNode = (node) => { manager._currentNode = node; };
  manager.close = (result) => { manager._active = false; manager._resolve(result); };
  const result = manager.start("challenge");
  manager._advance(manager.dialogues.challenge);
  manager._pickChoice(manager.dialogues.choices.choices[0]);
  const outcome = await result;
  check(outcome.encounter === "craps" && outcome.reputation?.staff === 3,
    "dialogue lost or duplicated reputation across a challenge and encounter choice");
}

// Layers are expensive to build; do it once per map.
const layers = new Map();
for (const mapId of MAP_IDS) {
  layers.set(mapId, buildMapLayersForId(mapId));
}
const knownMap = (mapId) => MAP_IDS.includes(mapId);

const inBounds = (x, y) => x >= 0 && y >= 0 && x < MAP_WIDTH && y < MAP_HEIGHT;
const walkable = (mapId, x, y) => {
  const layer = layers.get(mapId);
  if (!layer || !inBounds(x, y)) return false;
  return layer.collision[y][x] === 0;
};

/** Tiles the player can actually walk to from the map's spawn point. */
const reachedFrom = new Map();
for (const mapId of MAP_IDS) {
  const spawn = getMapDefinition(mapId).spawn;
  const seen = new Set();
  const queue = [[spawn.x, spawn.y]];
  while (queue.length) {
    const [x, y] = queue.pop();
    const key = `${x},${y}`;
    if (seen.has(key) || !walkable(mapId, x, y)) continue;
    seen.add(key);
    queue.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  reachedFrom.set(mapId, seen);
}
/** Whether the player can walk somewhere close enough to talk, by the game's own rule. */
const canTalkTo = (mapId, npc) => {
  const { collision, ground } = layers.get(mapId);
  for (const key of reachedFrom.get(mapId)) {
    const [x, y] = key.split(",").map(Number);
    const dist = Math.hypot(x - npc.x, y - npc.y);
    if (dist < TALK_REACH) return true;
    if (dist < COUNTER_REACH && counterBetween(collision, (cx, cy) => ground[cy]?.[cx] === TILE.WALL, { x, y }, npc)) return true;
  }
  return false;
};
const connected = (mapId, x, y) => reachedFrom.get(mapId)?.has(`${x},${y}`) ?? false;
/** Standing next to a tile is enough to press E at it. */
const adjacentToWalk = (mapId, x, y, test) =>
  test(mapId, x, y) ||
  [[0, -1], [0, 1], [-1, 0], [1, 0]].some(([dx, dy]) => test(mapId, x + dx, y + dy));

/**
 * People are allowed to occupy props — bar counters, kiosks, the cage window —
 * so what matters is that the player can stand next to them and press E.
 */
const reachable = (mapId, x, y) => adjacentToWalk(mapId, x, y, connected);

// ── Maps ──────────────────────────────────────────────────────────────────
check(knownMap(DEFAULT_MAP_ID), `default map "${DEFAULT_MAP_ID}" is not in the index`);
for (const mapId of MAP_IDS) {
  const def = getMapDefinition(mapId);
  check(typeof def.label === "string" && def.label.length > 0, `${mapId}: missing label`);
  check(typeof def.wing === "string" && def.wing !== "Unsorted",
    `${mapId}: missing wing — add it to WINGS in scripts/_author_maps.py`);
  const { ground, collision } = layers.get(mapId);
  check(ground.length === MAP_HEIGHT && ground[0].length === MAP_WIDTH,
    `${mapId}: layer is not ${MAP_WIDTH}x${MAP_HEIGHT}`);
  check(collision.flat().some((c) => c === 0), `${mapId}: has no walkable tiles`);
  check(walkable(mapId, def.spawn.x, def.spawn.y),
    `${mapId}: spawn (${def.spawn.x},${def.spawn.y}) is not walkable`);
  for (const row of ground) {
    for (const tile of row) {
      if (tile === undefined) fail(`${mapId}: undefined tile in ground layer`);
    }
  }
  check(COLLISION instanceof Set, "COLLISION should be a Set");
}

// ── Doors ─────────────────────────────────────────────────────────────────
for (const door of doors) {
  const at = `door ${door.mapId}(${door.x},${door.y})`;
  check(knownMap(door.mapId), `${at}: unknown source map`);
  check(knownMap(door.targetMap), `${at}: unknown target map "${door.targetMap}"`);
  if (!knownMap(door.targetMap)) continue;
  check(connected(door.mapId, door.x, door.y),
    `${at}: door tile can't be walked to from the spawn point`);
  check(connected(door.targetMap, door.targetX, door.targetY),
    `${at}: lands somewhere unwalkable in ${door.targetMap} (${door.targetX},${door.targetY})`);
  // Landing on another door tile causes an enter/exit ping-pong on scene restart.
  const landDoor = doors.find((d) =>
    d.mapId === door.targetMap && d.x === door.targetX && d.y === door.targetY);
  check(!landDoor,
    `${at}: lands on a door tile in ${door.targetMap} (${door.targetX},${door.targetY}) — bounce-back loop`);
  if (door.venueGate) {
    check(["high_limit_salon", "foundation_room", "gentlemans_club"].includes(door.venueGate),
      `${at}: unknown venue gate "${door.venueGate}"`);
  }
}

// Every map needs a way out, and the door graph must reach it from the hub.
for (const mapId of MAP_IDS) {
  const exits = doors.filter((d) => d.mapId === mapId);
  const entries = doors.filter((d) => d.targetMap === mapId);
  check(exits.length > 0, `${mapId}: has no exit door`);
  check(entries.length > 0, `${mapId}: is unreachable — no door targets it`);
}
{
  const reachable = new Set([DEFAULT_MAP_ID]);
  const queue = [DEFAULT_MAP_ID];
  while (queue.length) {
    for (const door of doorsForMap(queue.pop())) {
      if (reachable.has(door.targetMap)) continue;
      reachable.add(door.targetMap);
      queue.push(door.targetMap);
    }
  }
  for (const mapId of MAP_IDS) {
    check(reachable.has(mapId),
      `${mapId}: no door path from ${DEFAULT_MAP_ID} — disconnected content`);
  }
}

// ── Triggers ──────────────────────────────────────────────────────────────
const triggerIds = new Set();
for (const t of triggers) {
  check(!triggerIds.has(t.id), `trigger ${t.id}: duplicate id`);
  triggerIds.add(t.id);
  check(!t.mapId || knownMap(t.mapId), `trigger ${t.id}: unknown map "${t.mapId}"`);
  if (t.type === "warp") {
    check(knownMap(t.targetMap), `trigger ${t.id}: unknown warp target "${t.targetMap}"`);
    if (knownMap(t.targetMap)) {
      check(walkable(t.targetMap, t.targetX ?? 15, t.targetY ?? 26),
        `trigger ${t.id}: warp lands on a blocked tile`);
    }
  } else {
    check(t.type === "zone_message", `trigger ${t.id}: unknown type "${t.type}"`);
    check(Boolean(t.message), `trigger ${t.id}: zone_message with no message`);
  }
  // A trigger the player can never stand on never fires.
  if (t.mapId && knownMap(t.mapId)) {
    let standable = false;
    for (let dy = 0; dy < (t.height ?? 1); dy += 1) {
      for (let dx = 0; dx < (t.width ?? 1); dx += 1) {
        if (connected(t.mapId, t.x + dx, t.y + dy)) standable = true;
      }
    }
    check(standable, `trigger ${t.id}: every tile in its box is blocked`);
  }
}

// Eggs are only findable if something sets their flag: a dialogue node, a zone
// trigger, or one of the scene's hardcoded discoveries.
const SCENE_EGGS = ["found_back_room", "konami_mode", "easter_statue_pat"];
const flagSetters = new Set(SCENE_EGGS);
for (const t of triggers) if (t.setFlag) flagSetters.add(t.setFlag);
for (const node of Object.values(dialogues)) {
  if (node.setFlag) flagSetters.add(node.setFlag);
  for (const choice of node.choices ?? []) {
    if (choice.setFlag) flagSetters.add(choice.setFlag);
  }
}

// A flag-gated door is only a door if the world can ever set the flag.
for (const door of doors) {
  if (!door.requiresFlag) continue;
  check(flagSetters.has(door.requiresFlag),
    `door ${door.mapId}(${door.x},${door.y}): requiresFlag "${door.requiresFlag}" ` +
    "is never set — the room behind it is unreachable");
}

// ── NPCs ──────────────────────────────────────────────────────────────────
const dealerIds = new Set(DEALER_ROSTER.map((d) => d.id));
const npcIds = new Set();
for (const mapId of MAP_IDS) {
  const npcs = getNpcsForMap(mapId);
  check(npcs.length > 0, `${mapId}: has no NPCs`);
  for (const npc of npcs) {
    const at = `npc ${npc.id} (${mapId})`;
    check(!npcIds.has(npc.id), `${at}: duplicate npc id`);
    npcIds.add(npc.id);
    check(Boolean(npc.name), `${at}: missing name`);
    check(canTalkTo(mapId, npc), `${at}: the player can never get close enough to (${npc.x},${npc.y}) to talk`);

    // Zone NPCs borrow the rotating dealer's dialogue, so they are exempt.
    if (!npc.zone) {
      check(dialogues[npc.dialogueId] != null, `${at}: unknown dialogueId "${npc.dialogueId}"`);
    }
    if (npc.challengeDialogueId && !npc.zone) {
      check(dialogues[npc.challengeDialogueId] != null,
        `${at}: unknown challengeDialogueId "${npc.challengeDialogueId}"`);
    }
    if (npc.encounter) {
      check(ENCOUNTER_IDS.has(npc.encounter), `${at}: unroutable encounter "${npc.encounter}"`);
    }
    if (npc.zone) {
      check(["blackjack", "holdem", "roulette"].includes(npc.zone), `${at}: unknown pit zone`);
    }
    if (npc.sight) {
      check(["up", "down", "left", "right"].includes(npc.sight.dir ?? npc.direction ?? "down"),
        `${at}: bad sight direction`);
      check((npc.sight.range ?? 4) > 0, `${at}: sight range must be positive`);
    }
    for (let phase = 0; phase < 4; phase += 1) {
      const pos = resolveNpcPosition(npc, 720, phase);
      check(canTalkTo(mapId, pos),
        `${at}: phase ${phase} position (${pos.x},${pos.y}) is unreachable`);
    }
  }
}
check(dealerIds.size > 0, "dealers.js exported no dealers");

// ── Dialogue graph ────────────────────────────────────────────────────────
for (const [id, node] of Object.entries(dialogues)) {
  const at = `dialogue ${id}`;
  check(typeof node.text === "string" && node.text.length > 0, `${at}: empty text`);
  for (const key of ["next", "elseNext"]) {
    if (node[key]) {
      check(dialogues[node[key]] != null, `${at}: ${key} points at missing node "${node[key]}"`);
    }
  }
  if (node.encounter) {
    check(ENCOUNTER_IDS.has(node.encounter), `${at}: unroutable encounter "${node.encounter}"`);
  }
  if (node.giveItem) {
    check(RPG_ITEMS[node.giveItem] != null, `${at}: unknown item "${node.giveItem}"`);
  }
  if (node.requiresQuestStage) {
    check(quests[node.requiresQuestStage.id] != null,
      `${at}: gate references unknown quest "${node.requiresQuestStage.id}"`);
  }
  for (const choice of node.choices ?? []) {
    const cat = `${at} choice "${choice.label}"`;
    check(Boolean(choice.label), `${at}: choice with no label`);
    if (choice.next) {
      check(dialogues[choice.next] != null, `${cat}: next points at missing node "${choice.next}"`);
    }
    if (choice.encounter) {
      check(ENCOUNTER_IDS.has(choice.encounter), `${cat}: unroutable encounter "${choice.encounter}"`);
    }
    if (choice.giveItem) {
      check(RPG_ITEMS[choice.giveItem] != null, `${cat}: unknown item "${choice.giveItem}"`);
    }
    if (choice.requiresQuestStage) {
      check(quests[choice.requiresQuestStage.id] != null,
        `${cat}: gate references unknown quest "${choice.requiresQuestStage.id}"`);
    }
  }
}

// ── Encounter reachability ────────────────────────────────────────────────
// A routable encounter that no NPC or dialogue branch leads to is dead content:
// the terminal grows a screen, the RPG hosts it, and nobody in the world ever
// offers it. These two are deliberate — they are pages of the START menu.
const MENU_ONLY_ENCOUNTERS = new Set(["stats", "staff_manifest"]);
{
  const offered = new Set();
  const walkDialogue = (nodeId, seen) => {
    const node = dialogues[nodeId];
    if (!node || seen.has(nodeId)) return;
    seen.add(nodeId);
    if (node.encounter) offered.add(node.encounter);
    for (const key of ["next", "elseNext"]) if (node[key]) walkDialogue(node[key], seen);
    for (const choice of node.choices ?? []) {
      if (choice.encounter) offered.add(choice.encounter);
      if (choice.next) walkDialogue(choice.next, seen);
    }
  };
  for (const mapId of MAP_IDS) {
    for (const use of interactables(mapId)) {
      if (use.encounter) offered.add(use.encounter);
      if (use.dialogue) walkDialogue(use.dialogue, new Set());
    }
    for (const npc of getNpcsForMap(mapId)) {
      if (npc.encounter) offered.add(npc.encounter);
      walkDialogue(npc.dialogueId, new Set());
      if (npc.challengeDialogueId) walkDialogue(npc.challengeDialogueId, new Set());
    }
  }
  for (const id of ENCOUNTER_IDS) {
    const spec = HOSTED_ENCOUNTERS[id];
    const viaVenuePicker = spec?.venueId && (
      (spec.activityId === "dining" && offered.has("hotel_dining")) ||
      (spec.activityId === "bar" && offered.has("bar"))
    );
    check(offered.has(id) || viaVenuePicker || MENU_ONLY_ENCOUNTERS.has(id),
      `encounter "${id}": routable but nobody and nothing in the resort opens it`);
  }
}

// ── Quests ────────────────────────────────────────────────────────────────
for (const [id, def] of Object.entries(quests)) {
  const at = `quest ${id}`;
  check(Boolean(def.label), `${at}: missing label`);
  check(Number.isInteger(def.target) && def.target > 0, `${at}: target must be a positive integer`);
  check(Boolean(def.hint), `${at}: missing hint`);
  if (def.rewardItem) {
    check(RPG_ITEMS[def.rewardItem] != null, `${at}: unknown rewardItem "${def.rewardItem}"`);
  }
  if (def.giver) {
    check(npcIds.has(def.giver), `${at}: giver "${def.giver}" is not an NPC anywhere`);
  }
}

// Every quest a dialogue can start must exist, and vice versa: quests that are
// neither autoStart nor offered by dialogue are unreachable.
const startedByDialogue = new Set();
for (const node of Object.values(dialogues)) {
  if (node.startQuest) startedByDialogue.add(node.startQuest);
  for (const choice of node.choices ?? []) {
    if (choice.startQuest) startedByDialogue.add(choice.startQuest);
  }
}
for (const id of startedByDialogue) {
  check(quests[id] != null, `dialogue starts unknown quest "${id}"`);
}
for (const [id, def] of Object.entries(quests)) {
  check(def.autoStart === true || startedByDialogue.has(id),
    `quest ${id}: no dialogue offers it and it does not autoStart`);
}

// The quest log's "ask X" line must point at an NPC who can actually hand the
// quest out, otherwise the only way to find it is to talk to everyone.
const questStarters = new Map();
const startsReachedFrom = (rootId) => {
  const found = new Set();
  const seen = new Set();
  const queue = [rootId];
  while (queue.length) {
    const nodeId = queue.pop();
    const node = dialogues[nodeId];
    if (!node || seen.has(nodeId)) continue;
    seen.add(nodeId);
    if (node.startQuest) found.add(node.startQuest);
    for (const key of ["next", "elseNext"]) if (node[key]) queue.push(node[key]);
    for (const choice of node.choices ?? []) {
      if (choice.startQuest) found.add(choice.startQuest);
      if (choice.next) queue.push(choice.next);
    }
  }
  return found;
};
for (const mapId of MAP_IDS) {
  for (const npc of getNpcsForMap(mapId)) {
    const ids = new Set(startsReachedFrom(npc.dialogueId));
    if (npc.challengeDialogueId) {
      for (const id of startsReachedFrom(npc.challengeDialogueId)) ids.add(id);
    }
    for (const id of ids) {
      if (!questStarters.has(id)) questStarters.set(id, new Set());
      questStarters.get(id).add(npc.id);
    }
  }
}
for (const [id, def] of Object.entries(quests)) {
  if (def.autoStart || !def.giver) continue;
  check(questStarters.get(id)?.has(def.giver),
    `quest ${id}: giver "${def.giver}" does not offer it — the quest log sends ` +
    "players to the wrong NPC");
}

// The pit quest counts the rotating dealers, not every resort staff
// entry in the staff dex.
{
  const session = new PlayerSession({ chips: 1000 });
  const qm = new QuestManager(session);
  qm.loadRegistry(quests);
  qm.start("dealer_meet_and_greet");
  for (const id of [
    "chip_chandler", "barkeep_betty", "cashier_carmen", "clerk_carmen",
    "security_sam", "lifeguard_lou", "reef_docent",
  ]) recordDex(session, "staff", id);
  qm.syncDerived();
  check(qm.stage("dealer_meet_and_greet") === 0 && !qm.isComplete("dealer_meet_and_greet"),
    "dealer quest advanced from non-dealer staff");
  for (const dealer of DEALER_ROSTER) recordDex(session, "staff", dealer.id);
  qm.syncDerived();
  check(qm.isComplete("dealer_meet_and_greet"),
    "dealer quest did not complete after meeting every dealer");
}

// The bar crawl counts the bars the NPCs actually send you to (Betty's, the
// Skyfall Lounge, the beach club), not just the three casino lounges.
{
  const session = new PlayerSession({ chips: 5000 });
  const qm = new QuestManager(session);
  qm.loadRegistry(quests);
  qm.start("bar_crawl");
  const named = [
    ["betty_bar", "betty_rail_whiskey"],
    ["skyfall_lounge", "skyfall_sunset"],
    ["pool_beach_club", "pool_mango_freeze"],
  ];
  named.forEach(([venueId, drinkId], i) => {
    const res = orderBarVenueDrink(session, venueId, drinkId, createBarRound(venueId));
    check(res.ok, `bar crawl: could not order ${drinkId} at ${venueId}: ${res.message}`);
    qm.syncDerived();
    const want = i + 1;
    const got = qm.isComplete("bar_crawl") ? quests.bar_crawl.target : qm.stage("bar_crawl");
    check(got === want, `bar crawl: after ${venueId} progress is ${got}, expected ${want}`);
  });
  check(qm.isComplete("bar_crawl"),
    "bar crawl did not complete after drinks at Betty's, Skyfall and the beach club");

  // Older saves only logged casino-lounge drink ids; their progress must survive.
  const legacy = new PlayerSession({ chips: 1000 });
  const lqm = new QuestManager(legacy);
  lqm.loadRegistry(quests);
  lqm.start("bar_crawl");
  ensureAmenities(legacy).barOrders.push("eyecandy_neon_fizz", "big_chill_frozen_marg");
  lqm.syncDerived();
  check(lqm.stage("bar_crawl") === 2, "bar crawl: legacy casino-lounge orders no longer count");
}

// The pit quest auto-starts and completes from the blackjack flag; easter eggs
// feed The Bay Remembers.
{
  const session = new PlayerSession({ chips: 1000 });
  const qm = new QuestManager(session);
  qm.loadRegistry(quests);
  check(qm.stage("dana_lucky_hand") === 0, "pit quest should start at 0");
  session.ensureRpgState().flags.played_blackjack = true;
  qm.syncDerived();
  check(qm.isComplete("dana_lucky_hand"), "pit quest did not complete after a blackjack sitting");
  check(!/dana/i.test(quests.dana_lucky_hand.label),
    "pit quest is still named after a dealer who does not exist");
  qm.start("egg_hunt");
  const rpg = session.ensureRpgState();
  for (const id of Object.keys(eggs).slice(0, quests.egg_hunt.target)) rpg.eggs[id] = { at: 0 };
  qm.syncDerived();
  check(qm.isComplete("egg_hunt"), "egg hunt did not complete after finding its target eggs");
}

// ── NPC speakers ──────────────────────────────────────────────────────────
// The dialogue box shows the node's speaker, not the NPC's name, so a reused
// node makes one NPC talk as another. Zone dealers resolve their own greeting
// at runtime; the room door is an object labelled by its room number.
{
  const SPEAKER_ALLOWLIST = new Set(["hotel_room_door"]);
  for (const mapId of MAP_IDS) {
    for (const npc of getNpcsForMap(mapId)) {
      if (npc.zone || SPEAKER_ALLOWLIST.has(npc.id)) continue;
      const speaker = dialogues[npc.dialogueId]?.speaker;
      check(speaker === npc.name,
        `${mapId}/${npc.id}: "${npc.name}" opens dialogue "${npc.dialogueId}" spoken by "${speaker}"`);
    }
  }
}

// ── Guest types (archetype perks) ─────────────────────────────────────────
{
  for (const a of ARCHETYPES) {
    check(Boolean(ARCHETYPE_PERKS[a.id]), `archetype ${a.id}: no perk rule in archetype-perks.js`);
    check(a.perk === ARCHETYPE_PERKS[a.id]?.perk, `archetype ${a.id}: creator perk text drifted`);
  }
  check(Object.keys(ARCHETYPE_PERKS).length === ARCHETYPES.length,
    "archetype-perks.js defines a perk for a guest type the creator does not offer");

  const chosen = (archetype, chips = 1000) => {
    const s = new PlayerSession({ chips });
    const rpg = s.ensureRpgState();
    rpg.archetype = archetype;
    rpg.archetypeChosen = true;
    return s;
  };

  // A terminal-only session carries defaultRpgState()'s weekend_warrior but chose nothing.
  const terminal = new PlayerSession({ chips: 6000 });
  terminal.ensureRpgState();
  check(terminal.rpg.archetype === "weekend_warrior" && chosenArchetype(terminal) === null,
    "a terminal-only session's default archetype counts as a chosen perk");
  check(applyFirstSpinBonus(terminal, 100) === 0 && terminal.wallet.balance === 6000,
    "terminal-only session got the Weekend Warrior bonus");
  check(applyBuyInBonus(terminal, 1000) === 0, "terminal-only session got the Convention Goer bonus");
  check(!canEnterHighLimitSalon(terminal, null).ok,
    "terminal-only session got High Roller salon access at 6,000 chips");
  check(highLimitSalonChipMin(terminal) === HIGH_LIMIT_SALON_CHIP_MIN, "salon floor changed without a perk");

  // High Roller: salon at 5,000, not below.
  const roller = chosen("high_roller", 6000);
  check(canEnterHighLimitSalon(roller, null).ok, "High Roller with 6,000 chips was refused the salon");
  check(highLimitSalonChipMin(roller) === HIGH_ROLLER_SALON_CHIP_MIN, "High Roller salon floor is not 5,000");
  const poorRoller = chosen("high_roller", HIGH_ROLLER_SALON_CHIP_MIN - 1);
  const refusal = canEnterHighLimitSalon(poorRoller, null);
  check(!refusal.ok && refusal.reason.includes("5,000"),
    "High Roller under 5,000 chips: salon should refuse and name the 5,000 floor");
  check(!canEnterHighLimitSalon(chosen("local", 6000), null).ok, "Local got the High Roller salon perk");

  // Weekend Warrior: +10% on the first winning spin, once per save.
  const warrior = chosen("weekend_warrior", 0);
  check(applyFirstSpinBonus(warrior, 0) === 0, "Weekend Warrior bonus paid on a losing spin");
  check(applyFirstSpinBonus(warrior, 250) === 25 && warrior.wallet.balance === 25,
    "Weekend Warrior first win did not pay +10%");
  check(applyFirstSpinBonus(warrior, 250) === 0, "Weekend Warrior bonus paid twice");
  check(warrior.wallet.transactions.at(-1)?.kind === "comp", "perk chips should be booked as a comp");
  check(applyFirstSpinBonus(chosen("high_roller"), 250) === 0, "High Roller got the Weekend Warrior bonus");

  // Convention Goer: +10% on buy-ins of new money.
  const goer = chosen("convention_goer", 0);
  check(applyBuyInBonus(goer, 500) === 50 && goer.wallet.balance === 50, "Convention Goer buy-in bonus is not 10%");
  check(applyBuyInBonus(goer, 1000) === 100, "Convention Goer bonus should apply on every new-money buy-in");
  check(applyBuyInBonus(chosen("weekend_warrior"), 500) === 0, "Weekend Warrior got the buy-in bonus");

  // Cashing out to the bank and buying the same chips back is not new money:
  // ten round trips must not mint chips (it used to pay +10% each time).
  const looper = chosen("convention_goer", 10_000);
  ensureBank(looper).balance = 0;
  const worth = () => looper.wallet.balance + ensureBank(looper).balance;
  const startWorth = worth();
  for (let i = 0; i < 10; i += 1) {
    check(cashOutToBank(looper, 9000), "cash-out to bank failed in the round-trip check");
    const outcome = buyInForSession(looper, 9000);
    check(outcome === "from_bank", `bank buy-in returned ${outcome}`);
    check(applyBuyInBonus(looper, 9000, outcome) === 0, "a cash-out / buy-back round trip paid the Convention Goer bonus");
  }
  check(worth() === startWorth, `bank round trips changed chips + bank from ${startWorth} to ${worth()}`);
  // Bank money that never came off the floor still counts, beyond what was recycled.
  ensureBank(looper).balance += 2000;
  const fresh = buyInForSession(looper, 1000);
  check(applyBuyInBonus(looper, 1000, fresh) === 100, "fresh bank money should earn the buy-in bonus");
  check(cashOutToBank(looper, 500), "cash-out to bank failed");
  const mixed = buyInForSession(looper, 1500);
  check(applyBuyInBonus(looper, 1500, mixed) === 100,
    "a bank buy-in should earn the bonus only on the part beyond chips cashed out");

  // The shared engine actually calls the perks (the creator promises them).
  const src = (rel) => readFileSync(join(jsRoot, rel), "utf8");
  const { MACHINES } = await import(join(jsRoot, "slots.js"));
  const { playSpin, sitDown } = await import(join(jsRoot, "ui/slot-play.js"));
  const { STAKE_TIERS } = await import(join(jsRoot, "stakes.js"));
  const spinner = chosen("weekend_warrior", 50_000);
  const seat = { stakeTier: STAKE_TIERS.standard, slots: {} };
  sitDown(seat, MACHINES[0]);
  const spins = Array.from({ length: 400 }, () => playSpin(spinner, seat.slots, STAKE_TIERS.standard, 5));
  const bonused = spins.filter((s) => s.bonus > 0);
  check(bonused.length === 1 && bonused[0] === spins.find((s) => s.win > 0), "slots do not pay the first-spin perk once, on the first win");
  check(src("activity-teardown.js").includes("standUp("), "slots teardown path does not file the settled session");
  check(src("ui/cashier-renderers.js").includes("applyBuyInBonus("), "cashier does not apply the buy-in perk");
  check(src("venues.js").includes("salonChipMinForSession("), "salon gate does not apply the High Roller perk");
  const creator = readFileSync(join(rpgRoot, "js/systems/CharacterCreator.js"), "utf8");
  check(/archetypeChosen = true/.test(creator) && /lockArchetype/.test(creator),
    "character creator must record the choice and support a locked wardrobe");
  const menuSrc = readFileSync(join(rpgRoot, "js/systems/MenuOverlay.js"), "utf8");
  check(/Change outfit/.test(menuSrc) && /lockArchetype: chosen\b/.test(menuSrc)
    && /chosenArchetype\(this\.session\) != null/.test(menuSrc),
    "START menu wardrobe must lock the guest type once one is chosen");
}

// ── Your room has one number ──────────────────────────────────────────────
{
  const { renumbered, withRoomNumber } = await import(join(rpgRoot, "js/systems/RoomNumber.js"));
  for (const roomNumber of [23010, 23016, 31038, 62023]) {
    const session = { hotel: { roomNumber } };
    const doors = ["100", "102", "104", "112", "116", "118", "120", "124", "130", "132", "134"].map((n) => withRoomNumber(`24-${n}`, session));
    check(doors[5] === String(roomNumber), `room 24-118 reads as ${doors[5]}, but the hotel gave out ${roomNumber}`);
    check(new Set(doors).size === doors.length, `two doors share a number: ${doors}`);
    check(doors.every((n) => Math.floor(n / 1000) === Math.floor(roomNumber / 1000) && n % 1000 >= 1 && n % 1000 <= 40), `a door is off your floor: ${doors}`);
  }
  check(withRoomNumber("24th Floor. Twenty-fourth floor is mine.", { hotel: { roomNumber: 31020 } }) === "31st Floor. Thirty-first floor is mine.", "your floor is misnamed");
  check(withRoomNumber("Your room is on twenty-four. Twenty-four floors up.", { hotel: { roomNumber: 62023 } }) === "Your room is on sixty-two. Sixty-two floors up.", "your floor is misnamed in words");
  const plain = [{ p: "sofa", at: [1, 2] }, { p: "door", v: { n: "24-118" } }];
  const signed = renumbered(plain, { hotel: { roomNumber: 23016 } });
  check(signed[0] === plain[0] && signed[1].v.n === "23016" && plain[1].v.n === "24-118", "door plates are not renumbered cleanly");
  const board = renumbered([{ rows: [["Guest rooms", "24"], ["Your suite", "24-118"]] }], { hotel: { roomNumber: 31020 } })[0].rows.map((row) => row[1]);
  check(board.join() === "31,31020", `the lift directory sends you to ${board}`);
}

// ── HUD clock vs. world phase ─────────────────────────────────────────────
{
  WORLD_PHASES.forEach((phase, idx) => {
    for (const p of [phase.start, (phase.start + phase.end) / 2, phase.end - 1e-6]) {
      const minutes = worldTimeForDayProgress(p);
      check(phaseIdForWorldTime(minutes) === idx,
        `clock ${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")} reads as phase ` +
        `${phaseIdForWorldTime(minutes)}, but the world is in "${phase.label}"`);
    }
  });
  check(worldTimeForDayProgress(0) === 5 * 60, "a resort day should dawn at 05:00");
}

// ── Easter eggs ───────────────────────────────────────────────────────────
const eggFlags = new Set();
for (const [id, egg] of Object.entries(eggs)) {
  const at = `egg ${id}`;
  check(Boolean(egg.label), `${at}: missing label`);
  check(Boolean(egg.hint), `${at}: missing hint`);
  check(Boolean(egg.reveal), `${at}: missing reveal`);
  const flag = egg.flag ?? id;
  check(!eggFlags.has(flag), `${at}: flag "${flag}" is claimed by another egg`);
  eggFlags.add(flag);
  check(flagSetters.has(flag), `${at}: nothing in the world sets flag "${flag}"`);
}
check(eggFlags.size >= quests.egg_hunt.target,
  `egg_hunt wants ${quests.egg_hunt.target} eggs but only ${eggFlags.size} exist`);

// ── Dex ───────────────────────────────────────────────────────────────────
for (const [collection, entries] of Object.entries(DEX_REGISTRY)) {
  check(entries.length > 0, `dex ${collection}: empty collection`);
  const ids = new Set();
  for (const entry of entries) {
    check(Boolean(entry.id && entry.label), `dex ${collection}: entry missing id/label`);
    check(!ids.has(entry.id), `dex ${collection}: duplicate entry "${entry.id}"`);
    ids.add(entry.id);
  }
}

// ── Save migration ────────────────────────────────────────────────────────
// A v7 save predates the collection buckets and the 28-map world. It must load
// with its progress intact, keep its old map, and gain empty buckets.
{
  const v7 = {
    version: 7,
    playerName: "Legacy",
    wallet: { balance: 3300, transactions: [] },
    rpg: {
      mapId: "main_resort",
      x: 9,
      y: 12,
      archetype: "high_roller",
      flags: { tutorial_complete: true, easter_cherry: true },
      quests: { shark_photos: { progress: 3 } },
    },
    rpgData: { location: "main_lobby", flags: { hint_plants: true } },
  };
  const restored = PlayerSession.fromJSON(v7);
  check(restored.rpg.mapId === "main_resort", "v7 save moved off its saved map");
  check(restored.rpg.x === 9 && restored.rpg.y === 12, "v7 save lost its position");
  check(restored.rpg.flags.tutorial_complete === true, "v7 save lost its flags");
  check(restored.rpg.flags.hint_plants === true, "legacy rpgData flags were not folded in");
  check(restored.rpg.quests.shark_photos?.progress === 3, "v7 save lost quest progress");
  check(Array.isArray(restored.rpg.inventory), "v8 inventory bucket missing");
  for (const key of ["dex", "eggs", "mapVisits", "options"]) {
    check(restored.rpg[key] != null && typeof restored.rpg[key] === "object",
      `v8 ${key} bucket missing`);
  }
  check(restored.rpg.options.textSpeed === "normal", "v8 options defaults missing");

  const round = PlayerSession.fromJSON(restored.toJSON());
  check(round.toJSON().version === SAVE_VERSION, "round trip did not stamp the new version");
  check(round.toJSON().rpgData === undefined, "retired rpgData blob is still written");
  check(round.rpg.flags.easter_cherry === true, "round trip dropped a flag");

  const fresh = defaultRpgState();
  check(fresh.mapId === RPG_START_MAP, "new games should start at the arrival map");
  check(MAP_IDS.includes(fresh.mapId), `start map "${fresh.mapId}" is not in the world`);
  check(connected(fresh.mapId, fresh.x, fresh.y), "new-game spawn is not walkable");
}

// Guest-type choice is decided once. A blob that reaches the overworld with
// `archetypeChosen` unset and no rooms explored (a terminal slot that skipped
// the creator) records false, and its first room visit must not promote the
// default archetype to a chosen perk on the next load. Pre-flag saves that had
// already explored still migrate to true.
{
  const skipped = new PlayerSession({ chips: 500 });
  const rpg = skipped.ensureRpgState();
  rpg.flags.club_visited = true;
  check(rpg.archetypeChosen === undefined && Object.keys(rpg.mapVisits).length === 0, "fixture should be unchosen");
  check(settleArchetypeChoice(rpg) === false, "an unexplored unchosen blob should settle to false");
  rpg.mapVisits[RPG_START_MAP] = 1; // the first room visit after entering
  const reloaded = PlayerSession.fromJSON(skipped.toJSON());
  check(settleArchetypeChoice(reloaded.ensureRpgState()) === false && chosenArchetype(reloaded) === null,
    "a guest type that was never chosen was promoted to a chosen perk on reload");

  const legacy = new PlayerSession({ chips: 500 });
  const old = legacy.ensureRpgState();
  old.mapVisits = { main_resort: 3 };
  check(settleArchetypeChoice(old) === true && chosenArchetype(legacy) === "weekend_warrior",
    "a pre-flag save that had explored should keep its guest type");
  old.archetypeChosen = false;
  check(settleArchetypeChoice(old) === false, "a recorded choice must not be re-decided");
  // Only the creator sets a non-default guest type, so a pre-flag one is a pick
  // (and is RPG progress, so the slot loads straight into the overworld).
  const picked = { ...defaultRpgState(), archetype: "high_roller" };
  check(hasRpgProgress(picked), "a pre-flag non-default guest type should count as RPG progress");
  check(settleArchetypeChoice(picked) === true, "a pre-flag non-default guest type should settle as chosen");

  // Terminal screens set rpg.flags without entering the overworld; that alone
  // isn't RPG progress, so the slot still gets the character creator.
  const terminal = new PlayerSession({ chips: 500 });
  terminal.ensureRpgState().flags.club_visited = true;
  check(!hasRpgProgress(terminal.rpg), "terminal-only flags counted as RPG progress");
  check(bootstrapSessionForRpg(terminal).needsCharacterSetup,
    "a terminal slot with only flags skipped the character creator");
  check(terminal.rpg.flags.club_visited === true, "bootstrap dropped the terminal's flags");
  check(hasRpgProgress({ ...defaultRpgState(), archetypeChosen: true }), "a chosen guest type is RPG progress");
  check(hasRpgProgress({ ...defaultRpgState(), mapVisits: { strip_sidewalk: 1 } }), "explored rooms are RPG progress");
}

// Blackjack, hold'em and roulette are dealt by the casino's own screens, whose
// host pays the pit-boss comp. The stage and the drive settle here: a losing
// table sitting comps (roll 0 always does on a tier with the perk), a winning
// one never does, and neither does the stage.
{
  const fakeRoot = () => ({ hidden: false, innerHTML: "", classList: { add() {}, remove() {} } });
  const chairman = () => {
    const s = new PlayerSession({ chips: 1000 });
    s.rewards = { ...(s.rewards ?? {}), lifetimeWagered: 1_000_000 };
    return s;
  };
  const minComp = TIER_EXPERIENCE.chairman.pitTopupMin;
  check(TIER_EXPERIENCE.chairman.pitTopupChance > 0 && minComp > 0, "fixture tier should have pit-boss comps");
  for (const id of ["blackjack", "holdem", "roulette"]) {
    check(HOSTED_ENCOUNTERS[id]?.stakeFor === id, `${id}: the table must open on the shared screen with its own stakes`);
    const shown = [];
    const s = chairman();
    settleSitting(s, id, -5000, 3, { onPitBossComp: (comp) => shown.push(comp.line) }, 0);
    check(s.wallet.balance === 1000 + minComp, `${id}: a losing sitting paid no pit-boss comp`);
    check(s.wallet.transactions.at(-1)?.kind === "comp", `${id}: the pit-boss comp should be booked as a comp`);
    check(shown.length === 1 && /Pit boss comp/.test(shown[0]), `${id}: the comp was not shown`);
    check((s.statFor(id).netWinnings ?? 0) === -5000, `${id}: the sitting's result was not recorded`);
  }
  const winner = chairman();
  check(settleSitting(winner, "roulette", 400, 2, {}, 0) === null && winner.wallet.balance === 1000,
    "a winning sitting paid a pit-boss comp");
  const stage = new RhythmOverlay(fakeRoot(), chairman(), {});
  check(settleSitting(stage.session, stage.activityId, -100, 1, {}, 0) === null,
    "the House of Blues stage is not a pit game and should never comp");
}

// The stage's number keys: a held key's auto-repeat and modifier combos
// (Ctrl/Cmd/Alt+1) are not beats.
{
  const pressed = [];
  const key = (k, extra = {}) => pressed.push(namedKey({ key: k, repeat: false, ctrlKey: false, metaKey: false, altKey: false, ...extra }, STAGE_KEYS));
  key("1");
  key("1", { repeat: true });
  key("2", { ctrlKey: true });
  key("2", { metaKey: true });
  key("3", { altKey: true });
  key("3");
  key("4");
  check(JSON.stringify(pressed.filter(Boolean)) === '["lane0","lane2"]', `rhythm keys should ignore repeat and modifiers, got ${JSON.stringify(pressed)}`);
}

// The stage and the drive cost nothing, so each pays only a few times a resort
// day, only for a finished run, and once per run.
{
  const root = { hidden: true, classList: { add() {}, remove() {} } };
  const finish = (overlay, result) => { overlay.running = true; const out = overlay._finish(result); overlay._finish(result); return out; };

  const stage = new RhythmOverlay(root, new PlayerSession({ chips: 100 }), {});
  const song = (cleared) => ({ score: 4000, cleared, detail: { grade: "B" } });
  finish(stage, song(false));
  check(stage.session.wallet.balance === 100 && stage.paidSetsToday() === 0, "a song that falls apart should not tip");
  for (let i = 0; i < RHYTHM_PAID_SETS_PER_DAY + 2; i++) finish(stage, song(true));
  check(stage.session.wallet.balance === 100 + RHYTHM_SET_PAYOUT * RHYTHM_PAID_SETS_PER_DAY, `the band tipped ${stage.session.wallet.balance - 100}`);
  check(stage.sessionNet === RHYTHM_SET_PAYOUT * RHYTHM_PAID_SETS_PER_DAY, "the stage's net should be what it paid");
  stage.session.rpg.hobEncores.day -= 1;
  check(stage.paidSetsToday() === 0, "a new resort day should refill the tip jar");

  const cab = new VegasStripDriveOverlay(root, new PlayerSession({ chips: 100 }), {});
  const ride = (fare, score = 900) => ({ score, fare, cleared: fare === FARE.cap, detail: { stages: fare ? 5 : 0 } });
  finish(cab, ride(0));
  check(cab.faresToday() === 0, "an unpaid drive should not use up a paid fare");
  for (let i = 0; i < FARE.perDay + 2; i++) finish(cab, ride(FARE.cap, 5000 + i));
  check(cab.session.wallet.balance === 100 + FARE.cap * FARE.perDay, `the drive paid ${cab.session.wallet.balance - 100}`);
  check(cab.session.rpg.stripDriveBest === 5000 + FARE.perDay + 1, "the best drive should be kept after the paid fares run out");

  // Drive the whole boulevard with no traffic: the throttle has to matter, and
  // the fare can never pass its cap.
  const real = { raf: globalThis.requestAnimationFrame, caf: globalThis.cancelAnimationFrame };
  globalThis.requestAnimationFrame = () => 1;
  globalThis.cancelAnimationFrame = () => {};
  const pen = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => pen), set: () => true });
  const drive = (setup, input) => {
    const run = createStripDriveGame({ getContext: () => pen }, {}, { auto: true, countdown: 0, listen: false });
    run.start();
    const { game } = run;
    setup(game);
    for (let i = 0; i < 120 * 300 && !game.over; i++) game.step(1 / 120, input(game));
    run.stop();
    return game;
  };
  const steer = (g, up) => { const want = 0.26 + g.slice(g.z + 40).curve * 5; return { up, down: false, left: g.x > want + 0.04, right: g.x < want - 0.04, axis: 0 }; };
  const empty = (g) => { g.cars = []; };
  const flatOut = drive(empty, (g) => steer(g, true));
  check(flatOut.arrived && flatOut.fare <= FARE.cap && flatOut.dents === 0, `an open road driven flat out should arrive (reached ${flatOut.stage}, fare ${flatOut.fare})`);
  const dawdle = drive(empty, (g) => steer(g, g.speed < 38));
  check(!dawdle.arrived, "cruising at half speed should run out of time");
  const parked = drive(empty, () => ({ axis: 0 }));
  check(parked.stage === 0 && parked.fare === 0, "sitting at the kerb should earn nothing");

  // A car is hit when the two overlap, and passed when they do not.
  const meets = (x) => drive((g) => { g.cars = [{ x, z: 60, speed: 0, lane: 0, kind: "sedan", passed: false }]; g.finish = 0; }, (g) => { if (g.z > 90) g.over = true; return { up: true, axis: 0 }; });
  check(meets(0.26).dents === 1, "driving into a car should dent once");
  check(meets(-0.76).dents === 0 && meets(-0.26).dents === 0, "a car in another lane should not touch");

  // The last dent ends the drive and costs the tips, never the landmarks already reached.
  const wrecked = drive((g) => { Object.assign(g, { stage: 2, dents: DENTS - 1, chips: 40, close: 9 }); g.cars = [{ x: 0.26, z: 60, speed: 0, lane: 0, kind: "sedan", passed: false }]; }, () => ({ up: true, axis: 0 }));
  check(wrecked.over && !wrecked.arrived && wrecked.fare === 2 * FARE.stage, `a wreck after two landmarks should pay for two landmarks (paid ${wrecked.fare})`);
  globalThis.requestAnimationFrame = real.raf;
  globalThis.cancelAnimationFrame = real.caf;
}

// A web-terminal save with no RPG blob must keep casino progress and be
// adoptable into pixel mode without resetting the wallet.
{
  const terminalOnly = {
    version: SAVE_VERSION,
    playerName: "Floor Regular",
    slotId: 3,
    slotLabel: "Terminal Run",
    wallet: { balance: 8800, transactions: [] },
    activityStats: { blackjack: { visits: 2, handsOrBets: 14, netWinnings: 400 } },
    casinoTimeMs: 45 * 60 * 1000,
    rewards: { tier: "pearl", lifetimeWagered: 2500, notifications: [] },
    hotel: { foundReservation: true, reservationCode: "MB-9001" },
  };
  const loaded = PlayerSession.fromJSON(terminalOnly);
  check(loaded.rpg == null, "terminal save should not fabricate RPG state on load");
  check(isCasinoOnlyProfile(loaded), "terminal-only profile was not detected");
  check(hasCasinoProfileProgress(loaded), "casino profile progress missing");
  const { importedFromCasino, needsCharacterSetup } = bootstrapSessionForRpg(loaded);
  check(importedFromCasino, "terminal profile was not marked for RPG import");
  check(needsCharacterSetup, "terminal profile should still need character setup");
  check(loaded.wallet.balance === 8800, "wallet balance was reset during RPG bootstrap");
  check(loaded.hotel?.foundReservation === true, "hotel state was lost during RPG bootstrap");
  loaded.rpg.archetype = "high_roller";
  const saved = PlayerSession.fromJSON(loaded.toJSON());
  check(saved.rpg.archetype === "high_roller", "RPG progress did not round-trip into the shared slot");
  check(saved.wallet.balance === 8800, "wallet balance changed after RPG round-trip");
}

// ── Hosted encounters ─────────────────────────────────────────────────────
for (const [id, spec] of Object.entries(HOSTED_ENCOUNTERS)) {
  check(Boolean(spec.view), `hosted ${id}: missing view`);
  check(Boolean(spec.title), `hosted ${id}: missing title`);
}

// ── Tap-to-walk routing ───────────────────────────────────────────────────
// Touch players never press a direction, so every tap has to produce a route
// that only steps on walkable tiles — or an honest refusal.
for (const mapId of MAP_IDS) {
  const grid = layers.get(mapId).collision;
  const spawn = getMapDefinition(mapId).spawn;
  const reachedTiles = [...reachedFrom.get(mapId)].map((k) => {
    const [x, y] = k.split(",").map(Number);
    return { x, y };
  });
  // Farthest walkable tile from the spawn is the hardest route on the map.
  const far = reachedTiles.reduce((best, t) => {
    const d = Math.abs(t.x - spawn.x) + Math.abs(t.y - spawn.y);
    return d > best.d ? { t, d } : best;
  }, { t: spawn, d: -1 }).t;

  const path = findPath(grid, spawn, far);
  const at = `route ${mapId} (${spawn.x},${spawn.y})->(${far.x},${far.y})`;
  check(far === spawn || path.length > 0, `${at}: no route to the farthest walkable tile`);
  let prev = spawn;
  for (const step of path) {
    check(Math.abs(step.x - prev.x) + Math.abs(step.y - prev.y) === 1,
      `${at}: step (${step.x},${step.y}) is not adjacent to the one before it`);
    check(walkable(mapId, step.x, step.y),
      `${at}: routes over solid tile (${step.x},${step.y})`);
    prev = step;
  }
  if (path.length) {
    check(prev.x === far.x && prev.y === far.y, `${at}: route stops short of the target`);
  }

  // Tapping a wall should land you beside it rather than doing nothing.
  const wall = [];
  for (let y = 0; y < MAP_HEIGHT && wall.length < 1; y += 1) {
    for (let x = 0; x < MAP_WIDTH; x += 1) {
      if (walkable(mapId, x, y) || !adjacentToWalk(mapId, x, y, connected)) continue;
      wall.push({ x, y });
      break;
    }
  }
  for (const target of wall) {
    const spot = nearestReachable(grid, spawn, target);
    check(spot != null && walkable(mapId, spot.x, spot.y),
      `${mapId}: tapping solid tile (${target.x},${target.y}) found nowhere to stand`);
  }
}

// ── Resort map ────────────────────────────────────────────────────────────
{
  for (const id of MAP_IDS) check(PLAN[id] != null, `resort map: ${id} has no place on the plan`);
  for (const id of Object.keys(PLAN)) check(knownMap(id), `resort map: "${id}" is not a room`);
  check(connections().length >= MAP_IDS.length - 1, "resort map: some rooms have no lines to them");
  for (const id of MAP_IDS) {
    const route = routeBetween(RPG_START_MAP, id);
    check(route[0] === RPG_START_MAP && route.at(-1) === id, `resort map: no route from the start to ${id}`);
    route.slice(1).forEach((room, i) => check(doorsForMap(route[i]).some((d) => d.targetMap === room),
      `resort map: the route to ${id} walks through a wall between ${route[i]} and ${room}`));
  }
}

// ── Story quests ──────────────────────────────────────────────────────────
{
  for (const [id, def] of Object.entries(quests)) {
    if (def.map) check(knownMap(def.map), `quest ${id}: unknown map "${def.map}"`);
    if (!def.steps) continue;
    check(def.target === def.steps.length, `quest ${id}: target must equal its number of steps`);
    def.steps.forEach((step, i) => {
      check(knownMap(step.map), `quest ${id} step ${i + 1}: unknown map "${step.map}"`);
      if (step.npc) check(getNpcsForMap(step.map).some((n) => n.id === step.npc), `quest ${id} step ${i + 1}: ${step.npc} is not in ${step.map}`);
      check(Object.keys(step.when ?? {}).length === 1, `quest ${id} step ${i + 1}: needs exactly one condition`);
    });
  }
  const session = new PlayerSession({ chips: 1000 });
  const done = [];
  const qm = new QuestManager(session, { onComplete: (id) => done.push(id) });
  qm.loadRegistry(quests);
  const rpg = session.ensureRpgState();
  check(qm.objective()?.id === "first_night" && qm.objective().npc === "chip_chandler", "a new guest should be sent to Chip first");
  check(qm.markerFor("chip_chandler") === "?" && qm.markerFor("doorman_dante") === "!", "quest markers are missing");
  // Doing a later step early must not skip the ones before it.
  rpg.mapVisits.mandalay_beach = 1;
  qm.syncDerived();
  check(qm.stage("first_night") === 0, "a story quest skipped a step");
  rpg.flags.tutorial_complete = true;
  session.hotel.foundReservation = true;
  qm.syncDerived();
  check(qm.objective().map === "main_resort", "the story did not move on to the pit");
  session.statFor("blackjack").handsOrBets = 1;
  orderBarVenueDrink(session, "betty_bar", "betty_rail_whiskey", createBarRound("betty_bar"));
  qm.syncDerived();
  check(qm.objective().map === "guest_room", "the beach visited early should count when its turn comes");
  const before = session.wallet.balance;
  rpg.mapVisits.guest_room = 1;
  qm.syncDerived();
  check(done.includes("first_night") && session.wallet.balance === before + quests.first_night.rewardChips, "finishing the story paid no reward");
  check(session.wallet.transactions.at(-1).kind === "comp", "a quest reward should be booked as a comp, not a win");
  qm.syncDerived();
  check(session.wallet.balance === before + quests.first_night.rewardChips, "a quest paid twice");
}

// ── People ────────────────────────────────────────────────────────────────
// Every person must resolve to a complete look the 3D figure and portrait can draw.
{
  const whole = (label, look) => {
    check(look != null, `look ${label}: missing`);
    if (!look) return;
    check(OUTFITS.includes(look.outfit), `look ${label}: unknown outfit "${look.outfit}"`);
    check(HAIRSTYLES.includes(look.hairstyle), `look ${label}: unknown hair style "${look.hairstyle}"`);
    for (const part of ["skin", "hair", "color"]) check(Number.isInteger(look[part]), `look ${label}: ${part} is not a colour`);
  };
  for (const [id, look] of Object.entries(CAST)) if (!look.object) whole(`cast ${id}`, look);
  for (const dealer of DEALER_ROSTER) {
    check(CAST[dealer.id] != null, `dealer ${dealer.id} has no look of their own`);
    whole(`dealer ${dealer.id}`, castDealer(dealer));
  }
  for (const mapId of MAP_IDS) {
    for (const npc of getNpcsForMap(mapId)) check(npc.zone || castForNpc(npc) != null, `${mapId}/${npc.id}: has no look of their own`);
  }
  check(castForSpeaker("Resort") === null, "notices from the resort should not wear a face");

  const base = defaultAppearance("weekend_warrior");
  for (const archetype of ["weekend_warrior", "high_roller", "convention_goer", "local"]) {
    check(defaultAppearance(archetype).outfit === "tuxedo", `${archetype} default outfit is not tuxedo`);
    whole(`player ${archetype}`, lookFromPalette(resolvePalette(defaultAppearance(archetype)), archetype));
  }
  const samples = [
    ...SKIN_TONES.map((s) => ({ ...base, skin: s.id })),
    ...HAIR_COLORS.map((h) => ({ ...base, hair: h.id })),
    ...OUTFIT_COLORS.map((o) => ({ ...base, outfit: o.id })),
  ];
  const drawn = new Set(samples.map((a) => JSON.stringify(lookFromPalette(resolvePalette(a), "local"))));
  check(drawn.size === new Set(samples.map((a) => JSON.stringify(a))).size, "two wardrobe choices look the same on the player");
  const plain = JSON.stringify(lookFromPalette(resolvePalette(base), "local"));
  const worn = Object.keys(RPG_ITEMS).filter((id) => RPG_ITEMS[id].wearable).map((id) => JSON.stringify(lookFromPalette(resolvePalette(base), "local", id)));
  check(new Set([plain, ...worn]).size === worn.length + 1, "a wearable souvenir does not show on the player");
  check(JSON.stringify(randomGuest("a")) === JSON.stringify(randomGuest("a")), "a guest should look the same every visit");
}

// ── Crowd walks and small talk ────────────────────────────────────────────
{
  // A guest walks to the end of a path and back; only a closed path goes from its end to its start.
  const legs = (guest) => {
    const [walker] = crowdActors("test", [{ look: {}, ...guest }]);
    const seen = [];
    let leg = walker.leg;
    for (let i = 0; i < 4000 && seen.length < guest.path.length * 3; i += 1) {
      walkCrowd([walker], 0.1, { x: -50, z: -50 });
      if (walker.leg !== leg) { seen.push([leg, walker.leg]); leg = walker.leg; }
    }
    return seen;
  };
  const open = [[2, 2], [6, 2], [6, 6]];
  check(legs({ path: open }).every(([a, b]) => Math.abs(a - b) === 1), "an open path is cut short from its end to its start");
  check(legs({ path: open, loop: true }).some(([a, b]) => a === 2 && b === 0), "a loop does not close");

  const chatter = Object.assign(Object.create(Chatter.prototype), { mapId: "test", bags: new Map(), order: new Map(), rand: Math.random, voices: { lines: [..."abcdefgh"] } });
  const heard = Array.from({ length: 80 }, () => chatter._draw(false));
  check(heard.every((line, i) => !heard.slice(Math.max(0, i - 3), i).includes(line)), "small talk repeats itself within a few lines");

  // A line that names an hour waits for it, and the others are heard at any.
  const day = Object.assign(Object.create(Chatter.prototype), { mapId: "test", root: null, bubbles: [], wait: 99, bags: new Map(), order: new Map(), rand: Math.random,
    voices: { lines: ["any", { say: "noon", when: [1] }, { say: "night", when: [2, 3] }, ["a", "b"], { say: ["c", "d"], when: [3] }] } });
  const at = (id) => { day.update({ dayPhase: { id }, _blocked: () => false, view: {} }, 0.01); return [false, true].map((pair) => [...new Set(Array.from({ length: 12 }, () => [day._draw(pair)].flat().join("/")))].sort().join()); };
  check(at(0).join() === "any,a/b", "an overheard line names an hour it is not");
  check(at(1).join() === "any,noon,a/b", "the lines for midday are not heard at midday");
  check(at(3).join() === "any,night,a/b,c/d", "the lines for the night are not heard at night");

  check(["Good morning, and in.", "Good afternoon, and in.", "Good evening, and in.", "Good evening, and in."].every((line, id) => atThisHour("Good evening, and in.", id) === line), "a greeting does not follow the clock");
  check(atThisHour("Evening, honey.", 0) === "Morning, honey." && atThisHour("An evening out", 0) === "An evening out", "only a greeting changes with the hour");
  check(linesAt(["any", { say: "noon", when: [1] }], 1).join() === "any,noon" && linesAt(["any", { say: "noon", when: [1] }], 3).join() === "any" && linesAt("one").join() === "one", "a thing says a line of another hour");

  // A new part of the day brings its own guests: they come in and go out by the doors, on foot, and those who stay are left in peace.
  const crowd = [{ at: [3.5, 3.5], look: {} }, { at: [6.5, 3.5], look: {}, when: [2, 3] }, { at: [6.5, 6.5], look: {}, when: [0, 1], y: 0.4, r: 90 }];
  const ids = (phase) => crowdActors("test", crowd, 1, phase).map((a) => a.id).join();
  check(ids(1) === "guest:0,guest:2" && ids(3) === "guest:0,guest:1" && ids(null) === "guest:0,guest:1,guest:2", "a guest is there at the wrong hour");
  const room = new Map(crowdActors("test", crowd, 1, 1).map((a) => [a.id, a])); room.set("player", { id: "player", x: 1, z: 1 }); const doors = [{ x: 0, y: 5 }, { x: 9, y: 9 }]; const stays = { ...room.get("guest:0") };
  const straight = (a, b) => { const out = []; for (let { x, y } = a; x !== b.x || y !== b.y;) { x += Math.sign(b.x - x); if (x === b.x) y += Math.sign(b.y - y); out.push({ x, y }); } return out; };
  const pass = (seconds) => { let far = 0; for (let t = 0; t < seconds; t += 0.05) { const before = new Map([...room.values()].map((a) => [a.id, a.visible === false ? null : [a.x, a.z]])); for (const id of walkCrowd([...room.values()], 0.05)) { const a = room.get(id); check(doors.some((d) => Math.hypot(d.x + 0.5 - a.x, d.y + 0.5 - a.z) < 0.1), "a guest vanishes in the middle of the room"); room.delete(id); } for (const a of room.values()) if (before.get(a.id)) far = Math.max(far, Math.hypot(a.x - before.get(a.id)[0], a.z - before.get(a.id)[1])); } return far; };
  turnCrowd(room, crowdActors("test", crowd, 1, 2), doors, straight);
  check(room.get("guest:1").visible === false && doors.some((d) => d.x + 0.5 === room.get("guest:1").x && d.y + 0.5 === room.get("guest:1").z), "a guest of the new hour appears out of nothing");
  check(pass(90) < 0.12, "a guest jumps on the way to the door"); check([...room.keys()].join() === "guest:0,player,guest:1", "the guests of the last hour are still there");
  check(room.get("guest:1").x === 6.5 && room.get("guest:1").z === 3.5 && !room.get("guest:1").errand && room.get("guest:0").x === stays.x && room.get("guest:0").z === stays.z, "the guests of the new hour do not find their places");
  turnCrowd(room, crowdActors("test", crowd, 1, 0), doors, straight); pass(3); turnCrowd(room, crowdActors("test", crowd, 1, 1), doors, straight); pass(90);
  const sitter = room.get("guest:2"); check([...room.keys()].sort().join() === "guest:0,guest:2,player" && sitter.y === 0.4 && Math.abs(sitter.facing - Math.PI / 2) < 1e-6, "a guest called back at the door does not take the old seat");
}

// ── Casino door chain (feet tile reachability) ────────────────────────────
{
  const chain = [
    ["strip_sidewalk", 15, 2, "registration_lobby", 15, 26],
    ["strip_sidewalk", 15, 27, "strip_luxor", 15, 3],
    ["strip_luxor", 15, 27, "strip_excalibur", 15, 3],
    ["strip_luxor", 27, 9, "luxor_atrium", 26, 15],
    ["luxor_atrium", 27, 15, "strip_luxor", 26, 9],
    ["strip_excalibur", 27, 9, "excalibur_courtyard", 26, 15],
    ["excalibur_courtyard", 27, 15, "strip_excalibur", 26, 9],
    ["registration_lobby", 15, 3, "main_resort", 15, 26],
    ["main_resort", 15, 27, "registration_lobby", 15, 4],
    ["registration_lobby", 15, 27, "strip_sidewalk", 15, 5],
  ];
  for (const [from, dx, dy, to, lx, ly] of chain) {
    const doors = doorsForMap(from);
    const door = doors.find((d) => d.x === dx && d.y === dy);
    check(Boolean(door), `${from}: missing door at (${dx},${dy})`);
    if (!door) continue;
    check(door.targetMap === to,
      `${from} (${dx},${dy}) targets ${door.targetMap}, expected ${to}`);
    check(door.targetX === lx && door.targetY === ly,
      `${from}→${to} lands at (${door.targetX},${door.targetY}), expected (${lx},${ly})`);
    check(walkable(from, dx, dy), `${from}: door (${dx},${dy}) is not walkable`);
    check(walkable(to, lx, ly), `${to}: landing (${lx},${ly}) is not walkable`);
  }
}

if (failures.length) {
  console.error(`\nsmoke-test-rpg: ${failures.length} problem(s) in ${checks} checks\n`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`smoke-test-rpg: ${checks} checks passed across ` +
  `${MAP_IDS.length} maps, ${npcIds.size} NPCs, ` +
  `${Object.keys(dialogues).length} dialogue nodes, ${Object.keys(quests).length} quests, ` +
  `${Object.keys(eggs).length} easter eggs.`);
