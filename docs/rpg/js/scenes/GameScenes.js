/**
 * The walkable resort: movement, doors, guests, encounters and the day clock.
 *
 * Game state lives here in logical pixels (32 per tile) and knows nothing about
 * rendering. A view (View3D, or FlatView without WebGL) draws it.
 */
import { normalizeAppearance, resolvePalette } from "../systems/CharacterAppearance.js";
import {
  TILE_SIZE, MAP_WIDTH, MAP_HEIGHT, buildMapLayersForId, getNpcsForMap, doorsForMap,
  doorAt, getMapDefinition, mapIds, TILE, resolveNpcPosition, worldTimeForDayProgress,
} from "../systems/MapData.js";
import { dealersForGame, getSessionDealer, resolveDealerFromManifest } from "../../../js/dealers.js";
import { resolveNpc } from "../../../js/staff-manifest.js";
import { track } from "../../../js/achievements.js";
import { crowdActors, turnCrowd, walkCrowd } from "../world3d/crowd.js";
import { audioManager } from "../systems/AudioManager.js";
import {
  canAccessHotelRoom, dayClock, getWorldCycleState, reservationStatusMessage, syncWorldCycle,
} from "../../../js/world-cycle.js";
import { useRoomKeyToDoor } from "../../../js/hotel.js";
import { tierForWagered } from "../../../js/rewards.js";
import { tierIndex } from "../../../js/rewards-perks.js";
import { recordDex } from "../systems/Dex.js";
import { linesAt } from "../systems/HourWords.js";
import { COUNTER_REACH, TALK_REACH, counterBetween, findPath, nearestReachable } from "../systems/Pathfinder.js";
import { EGG_REGISTRY, discoverEgg, eggForFlag } from "../systems/EasterEggs.js";
import { renumbered, withRoomNumber } from "../systems/RoomNumber.js";
import { dressingFor, interactables, standOff, usableAt } from "../world3d/dressing.js";
import { castForNpc } from "../../../js/gfx/cast.js";
import { lookSetting, setLook } from "../../../js/gfx/look.js";
import { WorldLabels } from "../world3d/WorldLabels.js";
import { Chatter } from "../systems/Chatter.js";
import { PhotoMode } from "../systems/PhotoMode.js";
import { FIRST_CARD_MS } from "../systems/RoomCard.js";
import { lookFromPalette, randomGuest } from "../../../js/gfx/looks.js";

/** Extra walk speed per MGM Rewards tier, plus the comped cart bonus. */
const SPEED_PER_TIER = 12;
const GOLF_CART_BONUS = 68;
const GOLF_CART_TIER_IDX = 3;

/** Half extents of the player's feet, in logical pixels. */
const FEET = { w: 8.5, h: 6.5 };
const USE_REACH = 0.95;
/** How near one walks up to somebody, in pixels of the plan: 0.9 of a tile, which is 0.9 m. */
const ARMS_LENGTH = 29;
/** Pixels by which a tap may miss something small and still mean it. */
const NEAR_MISS = 22;
const CENTER = TILE_SIZE / 2;

const TABLE_GAMES = new Set(["blackjack", "holdem", "roulette", "craps"]);
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

const tileToPx = (x, y) => ({ x: x * TILE_SIZE + CENTER, y: y * TILE_SIZE + CENTER });

/** Where the player stands: the feet, in logical pixels. */
class PlayerBody {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    const self = this;
    this.texture = { key: "player" };
    this.body = {
      velocity: { x: 0, y: 0 },
      get center() { return { x: self.x, y: self.y }; },
      setVelocity(vx, vy) { this.velocity.x = vx; this.velocity.y = vy; },
    };
  }

  setPosition(x, y) { this.x = x; this.y = y; return this; }
}

export class OverworldScene {
  /**
   * @param {HTMLElement} root
   * @param {typeof import("../world3d/View3D.js").View3D} View
   */
  static async create(root, View, data) {
    const view = await View.create(root, { tileSize: TILE_SIZE });
    return new OverworldScene(root, view, data);
  }

  constructor(root, view, data) {
    /** Logical pixels per tile, read by anything converting between the two. */
    this.tileSize = TILE_SIZE;
    this.root = root;
    this.view = view;
    this.canvas = view.canvas;
    // Arrow keys belong to the walk, not to a screen reader's own cursor.
    this.canvas.setAttribute("role", "application");
    Object.assign(this, {
      session: data.session, saveAdapter: data.saveAdapter, dialogue: data.dialogue, encounters: data.encounters,
      onHudUpdate: data.onHudUpdate, dialogues: data.dialogues ?? {}, triggers: data.triggers ?? [],
      questManager: data.questManager ?? null, audio: data.audio ?? audioManager, onOpenMenu: data.onOpenMenu ?? null,
      isMenuOpen: data.isMenuOpen ?? (() => false), onMapBanner: data.onMapBanner ?? null, onEgg: data.onEgg ?? null,
      touchPad: data.touchPad ?? null,
    });
    const scene = this;
    this.cameras = {
      main: {
        get zoom() { return view.zoom; },
        setZoom(value) { view.zoomBy(view.zoom / value); return this; },
        shake() { view.shake(1); return scene; },
      },
    };
    this.labels = new WorldLabels(root);
    this.chatter = new Chatter(root);
    this.photo = new PhotoMode(this, root.parentElement ?? root);
    this.actors = new Map();
    this.timers = new Set();
    this.moveKeys = { left: false, right: false, up: false, down: false, run: false };
    this.facing = "down";
    this.canMove = true;
    this.movePath = [];
    this.moveTarget = null;
    this._konami = [];
    this._saveTimer = 0;
    this._time = 0;

    this.dialogue?.load(this.dialogues);
    this.dialogue?.setFlags(this.saveAdapter.rpg.flags ?? {});
    if (this.questManager) this.dialogue?.setQuestManager?.(this.questManager);

    this._bindInput();
    this._enterMap();
    this.view.onTier = () => this._addCrowd();
    this.view.onFrame((dt, t) => this._frame(dt, t));
    this.view.start();
    this._later(1400, () => this._announceDay());
    this._greet();
    this.canvas.focus({ preventScroll: true });
    Promise.resolve(this.view.shown).then(() => { window.__rpgReady = true; });
  }

  // ─── Room lifecycle ────────────────────────────────────────────────────

  _enterMap() {
    const rpg = this.saveAdapter.rpg;
    const mapId = getMapDefinition(rpg.mapId ?? "main_resort").id;
    const def = getMapDefinition(mapId);
    this.currentMapId = mapId;
    const layers = buildMapLayersForId(mapId);
    this.collisionGrid = layers.collision;
    this.groundGrid = layers.ground;
    // Locals, and anyone who heard about it, find the gap in the north wall.
    if (mapId === "main_resort" && (rpg.flags?.hint_north_wall || rpg.archetype === "local")) {
      for (let x = 14; x <= 16; x += 1) {
        this.collisionGrid[1][x] = 0;
        this.groundGrid[1][x] = TILE.CARPET;
      }
    }
    const dressed = dressingFor(mapId);
    // The plate on your door, and the ones beside it, carry the number of this stay.
    const dressing = dressed ? {
      ...dressed, props: renumbered(dressed.props ?? [], this.session), signs: renumbered(dressed.signs ?? [], this.session),
    } : dressed;
    this.usables = renumbered(interactables(mapId), this.session);
    this.canvas.setAttribute("aria-label", `${def.label ?? mapId}. Arrow keys or W A S D to walk, Shift to run, E to talk or use, M for the map, Escape for the menu.`);

    const cycle = syncWorldCycle(this.session);
    this.dayPhase = cycle.phase;
    this._lastPhaseId = cycle.phase.id;
    this._wasEvicted = Boolean(cycle.roomEvicted);
    const worldTime = this._mirrorWorldTime(cycle);

    let x = rpg.x ?? def.spawn.x;
    let y = rpg.y ?? def.spawn.y;
    // Furniture can arrive where an old save was standing.
    if (this._isBlocked(x, y)) {
      const open = nearestReachable(this.collisionGrid, def.spawn, { x, y }, 4) ?? def.spawn;
      x = open.x;
      y = open.y;
    }
    const at = tileToPx(x, y);
    if (this.player) this.player.setPosition(at.x, at.y);
    else this.player = new PlayerBody(at.x, at.y);
    this.player.body.setVelocity(0, 0);

    this.actors.clear();
    this._dressPlayer();
    this.currentNpcs = getNpcsForMap(mapId).map((npc) => {
      const pos = resolveNpcPosition(npc, worldTime, this.dayPhase?.id);
      return { ...npc, x: pos.x, y: pos.y };
    });
    for (const npc of this.currentNpcs) this._addNpc(npc);
    this._addCrowd();
    this._refreshNpcGrid();

    this.view.load({
      mapId, layers, def, dressing, doors: doorsForMap(mapId), phase: cycle.phase.id, clock: cycle.dayProgress,
      doorLabel: (id) => getMapDefinition(id).label,
    });

    this.nearbyNpc = null;
    this.nearbyUse = null;
    const spawnTile = this.playerTile();
    this._lastDoorTile = `${spawnTile.x},${spawnTile.y}`;
    this._lastTriggerId = null;
    this._footTimer = 0;
    this._moving = false;
    this._stalledFor = 0;
    this._challengeRunning = false;
    this._clearMovePath();
    this._applyWalkSpeed();
    const first = this._recordMapVisit(mapId);
    this.audio?.playRoom?.(mapId, def.bgm, this.dayPhase?.id);
    this.view.arrive?.();
    this.chatter.enter(mapId);
    this._introduceRoom(first);
    this.onHudUpdate?.();
  }

  /** The room's title card: in full the first time you walk in. */
  _introduceRoom(first = false) {
    const id = this.currentMapId;
    const def = getMapDefinition(id);
    const visited = Object.keys(this.saveAdapter.rpg.mapVisits ?? {}).filter((map) => mapIds().includes(map));
    if (first) this.labels.hush(FIRST_CARD_MS);
    this.onMapBanner?.({ id, name: def.label ?? id, wing: def.wing, hour: this.dayPhase?.label, first, found: visited.length, total: mapIds().length });
  }

  /** Chip Chandler's welcome, once, for guests who have not finished it. */
  _greet() {
    if (this.saveAdapter.hasFlag("tutorial_complete")) return;
    if (!this.currentNpcs.some((n) => n.id === "chip_chandler")) return;
    clearTimeout(this._greetTimer);
    this._greetTimer = this._later(600, () => {
      // The guest may have walked straight out again.
      if (!this.currentNpcs.some((n) => n.id === "chip_chandler")) return;
      // Behind an open menu or phone he waits his turn.
      if (this._blocked()) { this._greet(); return; }
      this.canMove = false;
      this.dialogue.start("chip_chandler_intro").then(() => {
        this.canMove = true;
        this.questManager?.syncDerived?.();
        this.onHudUpdate?.();
      });
    });
  }

  _later(ms, fn) {
    const id = setTimeout(() => { this.timers.delete(id); if (!this.destroyed) fn(); }, ms);
    this.timers.add(id);
    return id;
  }

  destroy() {
    this.destroyed = true;
    for (const id of this.timers) clearTimeout(id);
    this._unbind?.();
    this.photo.close();
    this.chatter.destroy();
    this.labels.destroy();
    this.view.destroy();
  }

  // ─── Cast ──────────────────────────────────────────────────────────────

  _dressPlayer() {
    const rpg = this.saveAdapter.rpg;
    this.playerArchetype = rpg.archetype || rpg.playerSprite || this.playerArchetype || "weekend_warrior";
    this.playerAppearance = normalizeAppearance(rpg);
    const { skin, hair, outfit } = this.playerAppearance;
    this.player.texture.key = `player_${skin}_${hair}_${outfit}`;
    const look = lookFromPalette(resolvePalette(this.playerAppearance), this.playerArchetype, rpg.equipped);
    this.actors.set("player", { id: "player", look, x: 0, z: 0, facing: this.facing, speed: 0 });
  }

  refreshPlayerAppearance() { this._dressPlayer(); }

  _addNpc(npc) {
    const dealer = npc.zone ? this._dealerForZone(npc.zone) : null;
    const cast = castForNpc(npc, dealer) ?? randomGuest(npc.id, "casino");
    const { pose = "idle", object = false, ...look } = cast;
    this.actors.set(npc.id, {
      id: npc.id, npc, look: object ? null : look, object, pose, home: npc.direction ?? "down",
      x: npc.x + 0.5, z: npc.y + 0.5, facing: npc.direction ?? "down", speed: 0,
      name: this.npcName(npc),
    });
  }

  /** Everyone who is here at this hour, as many as the graphics level has room for. */
  _crowdNow() { return crowdActors(this.currentMapId, dressingFor(this.currentMapId)?.crowd, this.view.crowd, this.dayPhase?.id); }

  /** Called again when the graphics level changes. */
  _addCrowd() {
    for (const [id, actor] of this.actors) if (actor.guest) this.actors.delete(id);
    for (const actor of this._crowdNow()) this.actors.set(actor.id, actor);
  }

  /** The next part of the day has its own guests; the others go home. */
  _turnCrowd() {
    const doors = doorsForMap(this.currentMapId); if (!doors.length) return;
    turnCrowd(this.actors, this._crowdNow(), doors.map(({ x, y }) => ({ x, y })), (from, to) => findPath(this.collisionGrid, from, to));
  }

  _tickGuests(dt) {
    for (const id of walkCrowd(this.actors.values(), dt, { x: this.player.x / TILE_SIZE, z: this.player.y / TILE_SIZE })) this.actors.delete(id);
  }

  /** Walking NPCs (schedules, challengers) follow a list of tile centres. */
  _tickNpcWalks(dt) {
    for (const a of this.actors.values()) {
      if (!a.route) continue;
      const next = a.route[0];
      if (!next) {
        a.route = null;
        a.speed = 0;
        a.npc.x = Math.floor(a.x);
        a.npc.y = Math.floor(a.z);
        this._refreshNpcGrid();
        a.arrived?.();
        a.arrived = null;
        continue;
      }
      const dx = next.x + 0.5 - a.x;
      const dz = next.y + 0.5 - a.z;
      const dist = Math.hypot(dx, dz);
      const step = a.routeSpeed * dt;
      if (dist <= step) { a.x = next.x + 0.5; a.z = next.y + 0.5; a.route.shift(); continue; }
      a.x += (dx / dist) * step;
      a.z += (dz / dist) * step;
      a.facing = Math.atan2(dx, dz);
      a.speed = a.routeSpeed;
    }
  }

  _walkNpc(npc, goal, speed = 3) {
    const actor = this.actors.get(npc.id);
    if (!actor) return Promise.resolve();
    const from = { x: Math.floor(actor.x), y: Math.floor(actor.z) };
    const route = findPath(this.collisionGrid, from, goal);
    if (!route.length) {
      return Promise.resolve();
    }
    actor.arrived?.();
    return new Promise((resolve) => {
      Object.assign(actor, { route, routeSpeed: speed, arrived: resolve });
    });
  }

  /** Copy of the collision grid with every guest's tile taken. */
  _refreshNpcGrid() {
    this.npcGrid = this.collisionGrid.map((row) => row.slice());
    for (const npc of this.currentNpcs) {
      if (this.npcGrid[npc.y]?.[npc.x] != null) this.npcGrid[npc.y][npc.x] = 1;
    }
  }

  // ─── Clock ─────────────────────────────────────────────────────────────

  /** Keep the legacy clock in step so old saves and the HUD read a real time. */
  _mirrorWorldTime(cycle) {
    const minutes = worldTimeForDayProgress(cycle.dayProgress ?? 0);
    this.saveAdapter.rpg.worldTime = minutes;
    return minutes;
  }

  /**
   * One clock drives the light, NPC schedules and the resort's daily pressure
   * (charges, the rotating reservation requirement, eviction), so the RPG
   * player feels what the casino player feels.
   */
  _tickWorldCycle() {
    const cycle = syncWorldCycle(this.session);
    this._mirrorWorldTime(cycle);
    if (cycle.advanced) {
      for (const message of cycle.messages) {
        this.dialogue?.showSystemMessage?.(message, { speaker: "Front Desk", durationMs: 4200 });
      }
      this.audio?.sfx?.("denied");
      this.saveAdapter.persist();
      this._announceDay(cycle);
    }
    if (cycle.roomEvicted && !this._wasEvicted) {
      this.dialogue?.showSystemMessage?.(
        "Your key stops working. Settle the folio at the front desk or win it back on the floor.",
        { speaker: "Front Desk", durationMs: 4200 },
      );
    }
    this._wasEvicted = Boolean(cycle.roomEvicted);
    if (cycle.phase.id !== this._lastPhaseId) {
      this._lastPhaseId = cycle.phase.id;
      this.dayPhase = cycle.phase;
      this._repositionNpcsForPhase();
      this._turnCrowd();
      this.view.setPhase?.(cycle.phase.id);
      this.audio?.playRoom?.(this.currentMapId, getMapDefinition(this.currentMapId).bgm, cycle.phase.id);
      this._introduceRoom();
    }
    this.onHudUpdate?.();
  }

  /** Tell the player what today asks of them, once per in-game day. */
  _announceDay(cycle) {
    const state = cycle ?? getWorldCycleState(this.session);
    this.dialogue?.showSystemMessage?.(
      `Day ${state.displayDay}. ${reservationStatusMessage(this.session)}`,
      { speaker: "Resort", durationMs: 3600 },
    );
  }

  /** Send NPCs to their places for the new part of the day. */
  _repositionNpcsForPhase() {
    const worldTime = this.saveAdapter.rpg.worldTime ?? 720;
    for (const npc of this.currentNpcs) {
      const pos = resolveNpcPosition(npc, worldTime, this.dayPhase?.id);
      if (pos.x !== npc.x || pos.y !== npc.y) this._walkNpc(npc, pos, 2);
    }
  }

  // ─── Progress ──────────────────────────────────────────────────────────

  /** First visit to a room counts toward exploration and the trainer card. @returns {boolean} whether this is it */
  _recordMapVisit(mapId) {
    const rpg = this.saveAdapter.rpg;
    if (!rpg.mapVisits || typeof rpg.mapVisits !== "object") rpg.mapVisits = {};
    const first = !rpg.mapVisits[mapId];
    rpg.mapVisits[mapId] = (rpg.mapVisits[mapId] ?? 0) + 1;
    if (first) {
      track("room", { map: mapId });
      this.questManager?.syncDerived?.();
      this.saveAdapter.persist();
    }
    return first;
  }

  /** Rooms of real size are walked through at a real walk, 2.4 metres a second, and a real run, 5; the others are smaller than life and keep their pace. */
  _pace(run = false) { return this.view?.room?.traced ? (run ? 5 / 8.125 : 2.4 / 5.5) : 1; }

  /** Walk speed scales with MGM Rewards tier; Platinum and up get the comped cart. */
  _applyWalkSpeed() {
    const rpg = this.saveAdapter.rpg;
    const idx = tierIndex(tierForWagered(this.session.rewards?.lifetimeWagered ?? 0).id);
    if (idx >= GOLF_CART_TIER_IDX && !rpg.flags.comped_golf_cart) {
      rpg.flags.comped_golf_cart = true;
      this.dialogue?.showSystemMessage?.("A host tosses you the keys to a comped golf cart. Hold Shift.");
    }
    const cart = rpg.flags.comped_golf_cart ? GOLF_CART_BONUS : 0;
    this.walkSpeed = TILE_SIZE * 5.5 + idx * SPEED_PER_TIER;
    this.runSpeed = TILE_SIZE * 8.125 + idx * SPEED_PER_TIER * 2 + cart;
  }

  // ─── Input ─────────────────────────────────────────────────────────────

  _bindInput() {
    const MOVE = {
      ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "up", KeyW: "up",
      ArrowDown: "down", KeyS: "down", ShiftLeft: "run", ShiftRight: "run",
    };
    const BY_KEY = { a: "left", d: "right", w: "up", s: "down", shift: "run" };
    const slot = (e) => MOVE[e.code] ?? MOVE[e.key] ?? BY_KEY[e.key?.toLowerCase?.()];
    const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName ?? "");
    let panelKey = false;
    const claim = () => { panelKey = this._blocked(); };
    const down = (e) => {
      this._trackKonami(e);
      if (typing(e)) return;
      const move = slot(e);
      if (move) {
        this.moveKeys[move] = true;
        if (!this._blocked() && e.key.startsWith("Arrow")) e.preventDefault();
        return;
      }
      // A key that just closed a panel must not also act on the room.
      if (e.repeat || panelKey || this._blocked()) return;
      const key = e.key;
      if (key === "Escape" || key === "x" || key === "X") this.onOpenMenu?.();
      else if (key === "t" || key === "T") this.onOpenMenu?.("trainer");
      else if (key === "m" || key === "M") this.onOpenMenu?.("map");
      else if ((key === "c" || key === "C") && !e.ctrlKey && !e.metaKey) this.openPhoto();
      else if (["e", "E", "Enter", " "].includes(key)) {
        if (e.target?.closest?.("button, a")) return;
        e.preventDefault();
        this._tryInteract();
      }
    };
    const up = (e) => { const move = slot(e); if (move) this.moveKeys[move] = false; };
    const clear = () => {
      for (const key of Object.keys(this.moveKeys)) this.moveKeys[key] = false;
      this.touchPad?._releaseAll();
    };
    const pointer = (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (this._blocked()) return;
      const box = this.canvas.getBoundingClientRect();
      this._tap(e.clientX - box.left, e.clientY - box.top);
    };
    const wheel = (e) => {
      if (this._blocked()) return;
      e.preventDefault();
      this.view.zoomBy(e.deltaY > 0 ? 1.08 : 1 / 1.08);
    };
    window.addEventListener("keydown", claim, true);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    this.canvas.addEventListener("pointerdown", pointer);
    this.canvas.addEventListener("wheel", wheel, { passive: false });
    this.labels.onPrompt = () => this.touchInteract();
    this._clearKeys = clear;
    this._unbind = () => {
      window.removeEventListener("keydown", claim, true);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }

  /** The pad's A button and the on-screen prompt. */
  touchInteract() {
    if (this._blocked()) return;
    this._clearMovePath();
    this._tryInteract();
  }

  /** Hand the camera to the player. Escape gives it back. */
  openPhoto() {
    if (this._blocked()) return;
    if (!this.view.beginPhoto) {
      this.dialogue.showSystemMessage("Photo mode needs the 3D picture. This browser is showing the floor plan.", { passing: true });
      return;
    }
    this._clearMovePath();
    this._clearKeys();
    this.chatter.clear();
    this.photo.open();
  }

  /** True while anything else owns the player. */
  _blocked() {
    return !this.canMove || this.photo.active || this.isMenuOpen?.() || (this.dialogue?.isBlocking?.() ?? this.dialogue?.isActive?.())
      || Boolean(this.encounters?.isAnyActive?.());
  }

  _tap(px, py) {
    const hit = this.view.pick(px, py);
    if (!hit) return;
    // People are tall: a tap on someone's head lands on the floor behind them.
    let best = null;
    let bestDist = 34;
    for (const npc of this.currentNpcs) {
      const actor = this.actors.get(npc.id);
      if (!actor) continue;
      for (const y of [0.3, 0.9, 1.5]) {
        const at = this.view.project(actor.x, y, actor.z);
        const d = at ? Math.hypot(at.x - px, at.y - py) : Infinity;
        if (d < bestDist) { bestDist = d; best = npc; }
      }
    }
    if (best) { this.walkTo(best.x, best.y); return; }
    // Furniture is tall too, so go by what the finger is on; then by anything small just beside it.
    const on = this.view.touch?.(px, py) ?? hit;
    let use = usableAt(this.usables, on.x, on.z, 0.2);
    if (!use) {
      bestDist = NEAR_MISS;
      for (const item of this.usables) {
        for (const y of [0.15, 0.5, 0.85]) {
          const at = this.view.project(item.x, item.height * y, item.z);
          const d = at ? Math.hypot(at.x - px, at.y - py) : Infinity;
          if (d < bestDist) { bestDist = d; use = item; }
        }
      }
    }
    if (use) this.walkTo(Math.floor(use.x), Math.floor(use.z), use);
    else this.walkTo(Math.floor(on.x), Math.floor(on.z), null);
  }

  _readMoveVector() {
    const k = this.moveKeys;
    const x = (k.right ? 1 : 0) - (k.left ? 1 : 0);
    const y = (k.down ? 1 : 0) - (k.up ? 1 : 0);
    if (x || y) return { x, y };
    if (this.padVector && (this.padVector.x || this.padVector.y)) return this.padVector;
    const pad = this.touchPad?.vector();
    return pad ? { x: pad.x, y: pad.y } : { x: 0, y: 0 };
  }

  // ─── Walking ───────────────────────────────────────────────────────────

  playerFoot() { return { x: this.player.x, y: this.player.y }; }

  /** Tile the player currently stands on, measured at the feet. */
  playerTile() {
    return { x: Math.floor(this.player.x / TILE_SIZE), y: Math.floor(this.player.y / TILE_SIZE) };
  }

  /**
   * Walk to a tapped tile, routing around anything solid. Tapping a guest, a
   * table or a slot machine walks up to it and uses it. `on` names the thing
   * when the caller knows it; null means the floor and nothing else.
   * @returns {boolean} whether a route was found
   */
  walkTo(tileX, tileY, on = undefined) {
    const start = this.playerTile();
    const npc = on ? null : this._npcAtTile(tileX, tileY);
    const use = npc ? null : on === undefined ? usableAt(this.usables, tileX + 0.5, tileY + 0.5, 0.35) : on;
    const target = npc ? { x: npc.x, y: npc.y } : { x: tileX, y: tileY };
    const within = npc ? 2 : use ? standOff(use) : 3;
    let grid = this.npcGrid;
    let goal = nearestReachable(grid, start, target, within);
    if (!goal) {
      grid = this.collisionGrid;
      goal = nearestReachable(grid, start, target, within);
    }
    if (!goal) {
      this.labels.tap(tileX + 0.5, tileY + 0.5, false);
      return false;
    }
    this.pendingTalk = npc?.id ?? null;
    this.pendingUse = use ?? null;
    this.labels.tap(goal.x + 0.5, goal.y + 0.5, true);
    if (goal.x === start.x && goal.y === start.y) {
      this.movePath = [];
      const door = npc || use ? null : doorAt(this.currentMapId, start.x, start.y);
      if (door) this._useDoor(door);
      else this._finishWalk();
      return true;
    }
    const clear = grid.map((row) => row.slice());
    for (const door of doorsForMap(this.currentMapId)) if (door.x !== goal.x || door.y !== goal.y) clear[door.y][door.x] = 1;
    // Go around other doors: a step on one would leave the room.
    const around = findPath(clear, start, goal);
    this.movePath = (around.length ? around : findPath(grid, start, goal)).map((t) => tileToPx(t.x, t.y));
    if (!this.movePath.length) {
      this.pendingTalk = null;
      this.pendingUse = null;
      return false;
    }
    this.moveTarget = this.movePath[0];
    return true;
  }

  _npcAtTile(tileX, tileY) {
    return this.currentNpcs.find((npc) => npc.x === tileX && npc.y === tileY) ?? null;
  }

  _clearMovePath() {
    this.movePath = [];
    this.moveTarget = null;
    this.pendingTalk = null;
    this.pendingUse = null;
  }

  /** End of a tapped route: greet whoever, or use whatever, was tapped. */
  _finishWalk() {
    const npc = this.pendingTalk ? this.currentNpcs.find((n) => n.id === this.pendingTalk) : null;
    const use = this.pendingUse;
    this.pendingTalk = null;
    this.pendingUse = null;
    if (npc) {
      this._faceToward(npc.x * TILE_SIZE + CENTER, npc.y * TILE_SIZE + CENTER);
      this.nearbyNpc = npc;
      this.nearbyUse = null;
      this._tryInteract();
    } else if (use) {
      this._faceToward(use.x * TILE_SIZE, use.z * TILE_SIZE);
      this.nearbyNpc = null;
      this.nearbyUse = use;
      this._tryInteract();
    }
  }

  _faceToward(wx, wy) {
    const dx = wx - this.player.x;
    const dy = wy - this.player.y;
    if (Math.abs(dx) > Math.abs(dy)) this.facing = dx < 0 ? "left" : "right";
    else this.facing = dy < 0 ? "up" : "down";
  }

  _isBlocked(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= MAP_WIDTH || ty >= MAP_HEIGHT) return true;
    return this.collisionGrid[ty][tx] === 1;
  }

  _hitsWall(x, y) {
    for (const ox of [-FEET.w, FEET.w]) {
      for (const oy of [-FEET.h, FEET.h]) {
        if (this._isBlocked(Math.floor((x + ox) / TILE_SIZE), Math.floor((y + oy) / TILE_SIZE))) return true;
      }
    }
    return false;
  }

  /** Guests are solid to a player steering by hand, never to a planned route. Returns who is in the way: nobody walks into somebody's arms. */
  _hitsGuest(x, y) {
    if (this.moveTarget) return null;
    for (const npc of this.currentNpcs) {
      const a = this.actors.get(npc.id);
      if (!a || a.route || a.object) continue;
      const dx = x - a.x * TILE_SIZE;
      const dy = y - a.z * TILE_SIZE;
      const now = Math.hypot(this.player.x - a.x * TILE_SIZE, this.player.y - a.z * TILE_SIZE);
      const then = Math.hypot(dx, dy);
      if (then < ARMS_LENGTH && then < now) return a;
    }
    return null;
  }

  /** Slide along whichever axis is free, in steps too short to tunnel. */
  _move(dx, dy) {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 8));
    const free = (x, y) => (!this._hitsWall(x, y) || this._hitsWall(this.player.x, this.player.y)) && !this._hitsGuest(x, y);
    for (let i = 0; i < steps; i += 1) {
      const sx = dx / steps;
      const sy = dy / steps;
      if (sx && free(this.player.x + sx, this.player.y)) this.player.x += sx;
      if (sy && free(this.player.x, this.player.y + sy)) this.player.y += sy;
      // Someone stands in the way: slip round them on the side you are on already.
      const who = this._hitsGuest(this.player.x + sx, this.player.y + sy);
      if (who) {
        const ax = this.player.x - who.x * TILE_SIZE; const ay = this.player.y - who.z * TILE_SIZE;
        const side = Math.sign(sx * ay - sy * ax) || 1; const far = Math.hypot(ax, ay) || 1; const step = Math.hypot(sx, sy) * 0.7;
        const ox = (-ay / far) * side * -step; const oy = (ax / far) * side * -step;
        const px = this.player.x + (ox * sx + oy * sy < 0 ? -ox : ox); const py = this.player.y + (ox * sx + oy * sy < 0 ? -oy : oy);
        if (!this._hitsWall(px, py)) { this.player.x = px; this.player.y = py; }
      }
    }
    this.player.x = Math.min(MAP_WIDTH * TILE_SIZE - FEET.w, Math.max(FEET.w, this.player.x));
    this.player.y = Math.min(MAP_HEIGHT * TILE_SIZE - FEET.h, Math.max(FEET.h, this.player.y));
  }

  /** Slip past the edge of a doorway instead of stopping dead on it. */
  _cornerAssist(mx, my) {
    if (this.moveTarget || (mx !== 0) === (my !== 0)) return { x: mx, y: my };
    const tx = Math.floor(this.player.x / TILE_SIZE);
    const ty = Math.floor(this.player.y / TILE_SIZE);
    const PUSH = 0.6;
    const DEADZONE = 3;
    if (mx !== 0) {
      const ahead = tx + Math.sign(mx);
      const off = this.player.y - (ty * TILE_SIZE + CENTER);
      const side = Math.sign(off);
      if (!this._isBlocked(ahead, ty)) {
        // Lined up with a gap but clipping its edge: drift to the middle.
        return Math.abs(off) > CENTER - FEET.h && this._isBlocked(ahead, ty + side) ? { x: mx, y: -side * PUSH } : { x: mx, y: my };
      }
      if (Math.abs(off) >= DEADZONE && !this._isBlocked(tx, ty + side) && !this._isBlocked(ahead, ty + side)) return { x: mx, y: side * PUSH };
    } else {
      const ahead = ty + Math.sign(my);
      const off = this.player.x - (tx * TILE_SIZE + CENTER);
      const side = Math.sign(off);
      if (!this._isBlocked(tx, ahead)) {
        return Math.abs(off) > CENTER - FEET.w && this._isBlocked(tx + side, ahead) ? { x: -side * PUSH, y: my } : { x: mx, y: my };
      }
      if (Math.abs(off) >= DEADZONE && !this._isBlocked(tx + side, ty) && !this._isBlocked(tx + side, ahead)) return { x: side * PUSH, y: my };
    }
    return { x: mx, y: my };
  }

  // ─── Frame ─────────────────────────────────────────────────────────────

  _frame(dt, t) {
    this._time = t;
    this._clock = (this._clock ?? 0) + dt;
    if (this._clock > 4 && !this.photo.active) { this._clock = 0; this._tickWorldCycle(); }
    this.update(t * 1000, dt * 1000);
    this._tickGuests(dt);
    this._tickNpcWalks(dt);
    const player = this.actors.get("player");
    const x = this.player.x / TILE_SIZE;
    const z = this.player.y / TILE_SIZE;
    const { photo } = this;
    if (photo.active) photo.tick(dt);
    Object.assign(player, {
      x, z, facing: (photo.active ? photo.facing : null) ?? this._moveAngle ?? this.facing, speed: this._moving ? this._speed / TILE_SIZE : 0,
      pose: photo.playerPose, visible: !photo.playerHidden,
    });
    this._faceNearby();
    this.view.setClock?.(dayClock(this.session));
    this.view.sync(this.actors.values(), dt, t);
    this.view.frame({ x, z }, dt, t);
    if (photo.active) return;
    this.labels.update(this);
    this.chatter.update(this, dt);
  }

  /** Whoever you are standing with looks at you. */
  _faceNearby() {
    for (const npc of this.currentNpcs) {
      const a = this.actors.get(npc.id);
      if (!a || a.object || a.route) continue;
      const dx = this.player.x / TILE_SIZE - a.x;
      const dz = this.player.y / TILE_SIZE - a.z;
      a.facing = Math.hypot(dx, dz) < 2.4 ? Math.atan2(dx, dz) : a.home;
    }
  }

  update(_time, delta) {
    const blocked = this._blocked();
    this.touchPad?.setActive(!blocked);
    if (blocked) {
      this.player.body.setVelocity(0, 0);
      // Whatever just interrupted us outranks a tapped route.
      if (this.moveTarget) this._clearMovePath();
      this._moving = false;
      this._moveAngle = null;
      this.nearbyShown = false;
      return;
    }
    this.nearbyShown = true;

    const run = this.moveKeys.run || Boolean(this.touchPad?.vector().run) || Boolean(this.padVector?.run);
    const speed = (run ? this.runSpeed : this.walkSpeed) * this._pace(run);
    let { x: mx, y: my } = this._readMoveVector();
    const steering = mx !== 0 || my !== 0;
    if (!steering && this.moveTarget) {
      const dx = this.moveTarget.x - this.player.x;
      const dy = this.moveTarget.y - this.player.y;
      const dist = Math.hypot(dx, dy);
      if (dist < Math.max(4, (speed * delta) / 1000)) {
        this.player.setPosition(this.moveTarget.x, this.moveTarget.y);
        this.movePath.shift();
        this.moveTarget = this.movePath[0] ?? null;
        if (!this.moveTarget) { this._finishWalk(); if (this._blocked()) return; }
      } else { mx = dx / dist; my = dy / dist; }
    } else if (steering) this._clearMovePath();

    const mag = Math.hypot(mx, my);
    if (mag > 1) { mx /= mag; my /= mag; }
    const assisted = this._cornerAssist(mx, my);
    const vx = assisted.x * speed;
    const vy = assisted.y * speed;
    this.player.body.setVelocity(vx, vy);
    const before = this.playerFoot();
    if (vx || vy) this._move((vx * delta) / 1000, (vy * delta) / 1000);
    const travelled = Math.hypot(this.player.x - before.x, this.player.y - before.y);

    if (this.moveTarget) {
      this._stalledFor = travelled < 0.4 ? this._stalledFor + delta : 0;
      if (this._stalledFor > 500) { this._clearMovePath(); this._stalledFor = 0; }
    } else this._stalledFor = 0;

    const moving = vx !== 0 || vy !== 0;
    this._moving = moving;
    this._speed = Math.hypot(vx, vy);
    if (moving) {
      if (Math.abs(mx) > Math.abs(my)) this.facing = mx < 0 ? "left" : "right";
      else if (my) this.facing = my < 0 ? "up" : "down";
      this._moveAngle = Math.atan2(mx, my);
      this._footTimer += delta;
      if (this._footTimer > (run ? 170 : 250)) {
        this._footTimer = 0;
        if (this.saveAdapter.rpg.options?.footsteps !== false) {
          const { x: tx, y: ty } = this.playerTile();
          this.audio?.footstep?.(this.view.room?.floorName(tx, ty), this.groundGrid?.[ty]?.[tx], run);
        }
      }
    }

    this._updateNearby();
    this._checkChallengers();
    this._checkDoorTriggers();
    this._checkZoneTriggers();
    // A door has already saved where we are going.
    if (this.canMove) this._autosavePosition(delta);
  }

  // ─── Who and what is in reach ──────────────────────────────────────────

  _updateNearby() {
    const foot = this.playerFoot();
    let closest = null;
    let best = Infinity;
    for (const npc of this.currentNpcs) {
      const dx = npc.x * TILE_SIZE + CENTER - foot.x;
      const dy = npc.y * TILE_SIZE + CENTER - foot.y;
      const dist = Math.hypot(dx, dy);
      const reach = TILE_SIZE * (dist > TALK_REACH * TILE_SIZE && this._counterBetween(npc) ? COUNTER_REACH : TALK_REACH);
      if (dist < reach && dist < best && this._facingPoint(dx, dy, dist)) { best = dist; closest = npc; }
    }
    this.nearbyNpc = closest;
    this.nearbyUse = null;
    if (closest) return;
    best = USE_REACH;
    const x = foot.x / TILE_SIZE;
    const z = foot.y / TILE_SIZE;
    for (const item of this.usables) {
      const nx = Math.min(item.rect[2], Math.max(item.rect[0], x));
      const nz = Math.min(item.rect[3], Math.max(item.rect[1], z));
      const dist = Math.hypot(nx - x, nz - z);
      const dirX = dist < 0.05 ? item.x - x : nx - x;
      const dirZ = dist < 0.05 ? item.z - z : nz - z;
      if (dist < best && this._facingPoint(dirX * TILE_SIZE, dirZ * TILE_SIZE, dist * TILE_SIZE)) { best = dist; this.nearbyUse = item; }
    }
  }

  _facingPoint(dx, dy, dist) {
    if (dist < 6) return true;
    const [fx, fy] = DIRS[this.facing];
    return (dx * fx + dy * fy) / dist > 0.62;
  }

  /** A solid tile straight between the player and this NPC. */
  _counterBetween(npc) {
    return counterBetween(this.collisionGrid, (x, y) => this.groundGrid[y]?.[x] === TILE.WALL, this.playerTile(), npc);
  }

  // ─── Challengers ───────────────────────────────────────────────────────

  /** NPCs with a `sight` line walk up and start something, once per save. */
  _checkChallengers() {
    if (this._challengeRunning) return;
    const { x: px, y: py } = this.playerTile();
    for (const npc of this.currentNpcs) {
      if (!npc.sight || this.saveAdapter.hasFlag(`challenged_${npc.id}`)) continue;
      if (!this._inSightCone(npc, px, py)) continue;
      this._runChallenge(npc);
      return;
    }
  }

  _inSightCone(npc, px, py) {
    const { dir = npc.direction ?? "down", range = 4 } = npc.sight;
    const axis = DIRS[dir] ?? DIRS.down;
    const dx = px - npc.x;
    const dy = py - npc.y;
    const along = dx * axis[0] + dy * axis[1];
    const across = axis[0] === 0 ? dx : dy;
    if (along < 1 || along > range || across !== 0) return false;
    for (let step = 1; step < along; step += 1) {
      const x = npc.x + axis[0] * step;
      const y = npc.y + axis[1] * step;
      if (this.groundGrid[y]?.[x] === TILE.WALL) return false;
    }
    return true;
  }

  async _runChallenge(npc) {
    this._challengeRunning = true;
    this.saveAdapter.setFlag(`challenged_${npc.id}`);
    this.canMove = false;
    this.player.body.setVelocity(0, 0);
    this.audio?.sfx?.("secret");

    const actor = this.actors.get(npc.id);
    const home = { x: npc.x, y: npc.y };
    if (actor && !actor.object) {
      actor.alert = this._time + 1.1;
      const grid = this.collisionGrid.map((row) => row.slice());
      const me = this.playerTile();
      grid[me.y][me.x] = 1;
      const beside = nearestReachable(grid, home, me, 1);
      if (beside) await this._walkNpc(npc, beside, 5.5 * this._pace(true));
      if (this.destroyed) return;
      this._faceToward(actor.x * TILE_SIZE, actor.z * TILE_SIZE);
    }

    const dealer = npc.zone ? this._dealerForZone(npc.zone) : null;
    const dialogueId = [npc.challengeDialogueId, dealer && `${dealer.id}_challenge`, dealer && `${dealer.id}_greet`, npc.dialogueId]
      .find((id) => id && this.dialogues[id]) ?? npc.dialogueId;
    const result = await this._talk(npc, dialogueId);
    this._applyReputation(result);
    const encounterId = this._offered(result, npc);
    if (encounterId) await this._runEncounter(encounterId, npc, dealer);
    this._challengeRunning = false;
    this.canMove = true;
    if (actor && (npc.x !== home.x || npc.y !== home.y)) this._walkNpc(npc, home, 2.4 * this._pace(true));
    this.questManager?.syncDerived?.();
    this.onHudUpdate?.();
  }

  /**
   * What the conversation led to. Choosing "no" opens nothing; the NPC's own
   * encounter only follows a conversation that never asked. A pit dealer always
   * deals the game of the pit they are standing at.
   */
  _offered(result, npc) {
    const id = result?.encounter ?? (result?.hadChoices ? null : npc.encounter);
    if (id && npc.zone && TABLE_GAMES.has(id)) return npc.zone;
    return id ?? null;
  }

  /** Add a dialogue result's reputation to the trainer card totals. */
  _applyReputation(result) {
    if (!result?.reputation) return;
    const rep = this.saveAdapter.rpg.reputation ?? { whales: 0, staff: 0, tourists: 0 };
    for (const [key, value] of Object.entries(result.reputation)) rep[key] = (rep[key] ?? 0) + value;
    this.saveAdapter.rpg.reputation = rep;
  }

  /** Called by main.js when the menu closes. */
  resumeFromMenu() {
    this.canMove = true;
    this._applyWalkSpeed();
    this.onHudUpdate?.();
  }

  /** Tonight's dealer for a pit. Nobody works two tables at once. */
  _dealerForZone(zone) {
    const busy = new Set();
    for (const pit of TABLE_GAMES) {
      const due = getSessionDealer(this.session, pit);
      const dealer = busy.has(due.id) ? dealersForGame(pit).find((d) => !busy.has(d.id)) ?? due : due;
      if (pit === zone) return resolveDealerFromManifest(this.session, dealer);
      busy.add(dealer.id);
    }
    return getSessionDealer(this.session, zone);
  }

  /** Whoever answers to this person's name today: tonight's dealer for a pit, a renamed member of staff, or themselves. */
  npcName(npc) {
    if (npc.zone) return this._dealerForZone(npc.zone).name;
    return withRoomNumber(resolveNpc(this.session, npc.id, { fallbackName: npc.name }).name, this.session);
  }

  _resolveDealerDialogueId(dealerId, baseKind) {
    const returnId = `${dealerId}_return`;
    return baseKind === "return" && this.dialogues[returnId] ? returnId : `${dealerId}_greet`;
  }

  // ─── Doors and zones ───────────────────────────────────────────────────

  async _checkDoorTriggers() {
    if (this._gateBusy) return;
    const { x: tx, y: ty } = this.playerTile();
    const key = `${tx},${ty}`;
    if (this._lastDoorTile === key) return;
    this._lastDoorTile = key;
    const trigger = doorAt(this.currentMapId, tx, ty);
    if (trigger) await this._useDoor(trigger);
  }

  /** @returns {Promise<boolean>} whether the door opened */
  async _useDoor(trigger) {
    if (trigger.requiresFlag && !this.saveAdapter.hasFlag(trigger.requiresFlag)) {
      this.dialogue.showSystemMessage("This door is for staff only, and it is locked.");
      return false;
    }
    if (trigger.requiresChips != null && this.session.wallet.balance < trigger.requiresChips) {
      // The High Roller salon perk lives in venues.js (venueGate), not here.
      this.dialogue.showSystemMessage(`You need ${trigger.requiresChips.toLocaleString("en-US")} chips to go in.`);
      return false;
    }
    if (trigger.requiresRoomKey && !canAccessHotelRoom(this.session)) {
      const wc = getWorldCycleState(this.session);
      this.dialogue.showSystemMessage(wc.roomEvicted
        ? "The lock blinks red. Settle the folio at the front desk."
        : `Key card declined. ${reservationStatusMessage(this.session)}`,
      { speaker: "Room 24-118", durationMs: 3600 });
      this.audio?.sfx?.("denied");
      return false;
    }
    // Walking in by the door is finding the room, so everything inside it works.
    if (trigger.requiresRoomKey) useRoomKeyToDoor(this.session);
    if (trigger.venueGate) {
      // The salon gate can open the stake picker, so hold the player at the
      // rope until the check settles.
      this._gateBusy = true;
      this.canMove = false;
      this.player.body.setVelocity(0, 0);
      let gate = { ok: true };
      try {
        gate = (await this.encounters?.checkVenue?.(trigger.venueGate)) ?? { ok: true };
      } finally {
        this._gateBusy = false;
        this.canMove = true;
      }
      if (!gate.ok) {
        this.dialogue.showSystemMessage(gate.reason ?? "The velvet rope stays closed.");
        return false;
      }
    }
    this._transitionMap(trigger.targetMap, trigger.targetX, trigger.targetY, trigger.message);
    return true;
  }

  _checkZoneTriggers() {
    const { x: tx, y: ty } = this.playerTile();
    for (const t of this.triggers) {
      if (t.mapId && t.mapId !== this.currentMapId) continue;
      if (tx < t.x || tx >= t.x + (t.width ?? 1) || ty < t.y || ty >= t.y + (t.height ?? 1)) continue;
      if (this._lastTriggerId === t.id) return;
      this._lastTriggerId = t.id;
      // _findEgg falls back to a plain flag when the id isn't a registered egg.
      if (t.setFlag) this._findEgg(t.setFlag);
      if (t.type === "zone_message" && t.message) this.dialogue.showSystemMessage(t.message, { passing: true });
      if (t.type === "warp" && t.targetMap) {
        if (t.requiresFlag && !this.saveAdapter.hasFlag(t.requiresFlag)) continue;
        this._transitionMap(t.targetMap, t.targetX ?? 15, t.targetY ?? 26, t.message);
      }
      return;
    }
    this._lastTriggerId = null;
  }

  /** Jump to a room from the guest map, through the same checks as its door. */
  async travelTo(mapId) {
    const def = getMapDefinition(mapId);
    const door = mapIds().flatMap((id) => doorsForMap(id)).find((d) => d.targetMap === mapId) ?? {};
    return this._useDoor({ ...door, targetMap: mapId, targetX: def.spawn.x, targetY: def.spawn.y, message: null });
  }

  _transitionMap(targetMapId, targetX, targetY, message) {
    this.canMove = false;
    this._clearMovePath();
    this.saveAdapter.updatePosition(targetX, targetY, targetMapId);
    this.saveAdapter.persist();
    if (message) this.dialogue.showSystemMessage(message, { passing: true });
    this.audio?.sfx?.("door");
    this.view.fade(1, 0.2);
    clearTimeout(this._transitionTimer);
    this._transitionTimer = this._later(210, () => {
      this._enterMap();
      const go = () => {
        if (this.currentMapId !== targetMapId) return;
        this.view.fade(0, 0.35);
        this.canMove = true;
        this._greet();
      };
      // A room may still be on its way behind the curtain; nobody walks about in the dark.
      if (this.view.arriving) this.view.shown.then(go); else go();
    });
  }

  // ─── Interaction ───────────────────────────────────────────────────────

  /** A conversation; meanwhile the two look at each other. */
  async _talk(npc, dialogueId) {
    const { view } = this; if (view) view.talking = npc.id;
    try { return await this.dialogue.start(dialogueId); } finally { if (view) view.talking = null; }
  }

  async _tryInteract() {
    if (this.nearbyUse && !this.nearbyNpc) { await this._useItem(this.nearbyUse); return; }
    const npc = this.nearbyNpc;
    if (!npc) return;
    let dialogueId = npc.dialogueId;
    let dealer = null;
    if (npc.zone) {
      dealer = this._dealerForZone(npc.zone);
      dialogueId = this._resolveDealerDialogueId(dealer.id, this.saveAdapter.hasFlag(`played_${npc.zone}`) ? "return" : "greet");
    }
    this.canMove = false;
    this.player.body.setVelocity(0, 0);
    this.audio?.sfx?.("click");
    const result = await this._talk(npc, dialogueId);
    this._applyReputation(result);
    const encounterId = this._offered(result, npc);
    if (encounterId) {
      await this._runEncounter(encounterId, dealer ? { ...npc, name: dealer.name, dealerId: dealer.id } : npc, dealer);
    }
    // Security Sam escort comedy
    if (npc.id === "security_sam" && this.saveAdapter.hasFlag("hint_north_wall")) this._findEgg("found_back_room");
    if (npc.id) recordDex(this.session, "staff", npc.id);
    if (dealer) recordDex(this.session, "staff", dealer.id);
    this.questManager?.syncDerived?.();
    this.canMove = true;
    this.onHudUpdate?.();
  }

  /** Use a machine, a table, a bed: anything in the dressing with a `use`. */
  async _useItem(item) {
    this.audio?.sfx?.("click");
    if (item.npc) {
      const npc = this.currentNpcs.find((n) => n.id === item.npc);
      if (npc) { this.nearbyNpc = npc; this.nearbyUse = null; await this._tryInteract(); }
      return;
    }
    if (item.flag) this._findEgg(item.flag);
    if (item.say) {
      const lines = linesAt(item.say, this.dayPhase?.id);
      const n = (this._sayIndex ??= {})[item.id] ?? 0;
      this._sayIndex[item.id] = n + 1;
      this.dialogue.showSystemMessage(lines[n % lines.length], { speaker: item.speaker ?? "Resort", durationMs: 3400, passing: true });
      if (!item.encounter && !item.dialogue) return;
    }
    this.canMove = false;
    this.player.body.setVelocity(0, 0);
    let encounter = item.encounter;
    if (item.dialogue) {
      const result = await this.dialogue.start(item.dialogue);
      this._applyReputation(result);
      encounter = result.encounter ?? (result.hadChoices ? null : encounter);
    }
    if (encounter) {
      const dealer = TABLE_GAMES.has(encounter) && encounter !== "craps" ? this._dealerForZone(encounter) : null;
      await this._runEncounter(encounter, dealer ? { name: dealer.name, dealerId: dealer.id } : null, dealer, item.data);
    }
    this.questManager?.syncDerived?.();
    this.canMove = true;
    this.onHudUpdate?.();
  }

  async _runEncounter(encounterId, npc, dealerProfile = null, data = null) {
    this.view.flash(1);
    this.view.fade(0.72, 0.18);
    this.canMove = false;
    this.audio?.sfx?.("click");
    if (dealerProfile?.id) recordDex(this.session, "staff", dealerProfile.id);
    if (npc?.id) recordDex(this.session, "staff", npc.id);
    if (encounterId === "craps") recordDex(this.session, "staff", this._dealerForZone("craps").id);
    await this.encounters.start(encounterId, {
      dealerName: npc?.name, dealerProfile: dealerProfile ?? null, ...(data ? { data } : {}),
    });
    this.view.fade(0, 0.3);
    // A game may have brought its own music.
    this.audio?.playRoom?.(this.currentMapId, getMapDefinition(this.currentMapId).bgm, this.dayPhase?.id);
    this.canMove = true;
    this._tickWorldCycle();
    this.questManager?.syncDerived?.();
    this.saveAdapter.persist();
    this.onHudUpdate?.();
    this.canvas.focus({ preventScroll: true });
  }

  // ─── Secrets and saving ────────────────────────────────────────────────

  _trackKonami(ev) {
    const code = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
    this._konami.push(ev.key);
    if (this._konami.length > code.length) this._konami.shift();
    if (this._konami.join(",") !== code.join(",")) return;
    this._findEgg("konami_mode");
    const before = lookSetting();
    setLook(before === "pixel" ? "modern" : "pixel");
    const now = lookSetting();
    if (now === before || !this.view.stage) this.dialogue.showSystemMessage("The statue winks. Nothing else changes, which is how you know it was the statue.");
    else this.dialogue.showSystemMessage(now === "pixel" ? "Retro palette unlocked. The statue winks, one pixel at a time." : "Modern palette restored. The statue looks relieved.");
    this._konami = [];
  }

  /**
   * Record an easter egg by registry id (or by legacy flag name), so the
   * Secrets page and the overworld agree on what has been found.
   */
  _findEgg(idOrFlag) {
    const egg = EGG_REGISTRY[idOrFlag] ? { id: idOrFlag } : eggForFlag(idOrFlag);
    if (!egg) {
      this.saveAdapter.setFlag(idOrFlag);
      return null;
    }
    const found = discoverEgg(this.session, egg.id);
    this.saveAdapter.setFlag(EGG_REGISTRY[egg.id]?.flag ?? egg.id);
    if (found) {
      this.audio?.sfx?.("secret");
      this.onEgg?.(egg.id);
    }
    return found;
  }

  _autosavePosition(delta) {
    this._saveTimer = (this._saveTimer ?? 0) + delta;
    if (this._saveTimer < 2000) return;
    this._saveTimer = 0;
    const { x: tx, y: ty } = this.playerTile();
    // Standing still writes nothing: SaveAdapter skips a save when the tile is
    // unchanged, which is the common case between waypoints.
    this.saveAdapter.persistPosition(tx, ty, this.currentMapId);
  }
}
