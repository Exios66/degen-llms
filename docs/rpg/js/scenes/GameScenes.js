import Phaser from "phaser";
import {
  CHAR_METRICS, FOOT_DROP, createGameTextures, ensurePlayerTextures,
  fringeTextureKey, groundTileKey, playerAnimKey, playerTextureKey, WATER_FRAMES,
} from "../systems/TextureFactory.js";
import { normalizeAppearance } from "../systems/CharacterAppearance.js";
import {
  TILE_SIZE, MAP_WIDTH, MAP_HEIGHT, buildMapLayersForId, getNpcsForMap,
  doorAt, getMapDefinition, SPAWN_DEFAULT, TILE, resolveNpcPosition,
  MAP_ZONE_SIGNS, phaseIdForWorldTime, worldTimeForDayProgress,
} from "../systems/MapData.js";
import { getSessionDealer } from "../../../js/dealers.js";
import { resolveNpc } from "../../../js/staff-manifest.js";
import { audioManager } from "../systems/AudioManager.js";
import {
  canAccessHotelRoom, getWorldCycleState, reservationStatusMessage, syncWorldCycle,
} from "../../../js/world-cycle.js";
import { tierForWagered } from "../../../js/rewards.js";
import { tierIndex } from "../../../js/rewards-perks.js";
import { recordDex } from "../systems/Dex.js";
import { findPath, nearestReachable } from "../systems/Pathfinder.js";
import { EGG_REGISTRY, discoverEgg, eggForFlag } from "../systems/EasterEggs.js";

/** Fewest tiles the camera will ever show on an axis — a handheld-sized window. */
const MIN_VIEW_TILES_X = 11;
const MIN_VIEW_TILES_Y = 13;

/** Extra walk speed per MGM Rewards tier, plus the comped cart bonus. */
const SPEED_PER_TIER = 12;
const GOLF_CART_BONUS = 68;
const GOLF_CART_TIER_IDX = 3;

/**
 * Sprite position with feet on the tile centre. Tuxedo sprites use origin
 * (0.5, 1), so FOOT_DROP is zero and the position is the shoe line.
 */
const tileToSprite = (tileX, tileY) => ({
  x: tileX * TILE_SIZE + TILE_SIZE / 2,
  y: tileY * TILE_SIZE + TILE_SIZE / 2 - FOOT_DROP,
});

/** Y for a name plate floating just clear of a character's head. */
const tileHeadY = (tileY) =>
  tileToSprite(0, tileY).y - CHAR_METRICS.height * CHAR_METRICS.scale - 6;

/** Per-surface footstep sound. */
const FOOTSTEP_SFX = {
  [TILE.LOBBY]: "foot_lobby",
  [TILE.CARPET]: "foot_carpet",
  [TILE.FELT]: "foot_felt",
  [TILE.VIP]: "foot_vip",
  [TILE.AQUA]: "foot_water",
  [TILE.WATER]: "foot_water",
  [TILE.SAND]: "foot_lobby",
  [TILE.ROAD]: "foot_lobby",
  [TILE.STAGE]: "foot_vip",
  [TILE.SPA]: "foot_water",
};

/** Screen wash per world-cycle day phase, indexed by WORLD_PHASES id.
 *  Soft resort light: warm dawn, gentle midday gold, peach dusk, indigo night. */
const PHASE_WASH = [
  { bg: "#18120e", tint: 0xffc078, alpha: 0.12 },
  { bg: "#100c0a", tint: 0xffe8b0, alpha: 0.04 },
  { bg: "#140e10", tint: 0xe87850, alpha: 0.16 },
  { bg: "#0a0c14", tint: 0x284868, alpha: 0.22 },
];

/** Decor props are drawn from the same tile vocabulary as the ground. */
const DECOR_KEYS = {
  [TILE.BAR]: "decor_bar",
  [TILE.PLANT]: "decor_plant",
  [TILE.SLOT]: "decor_slot",
  [TILE.SCREEN]: "decor_screen",
  [TILE.GLASS]: "decor_glass",
  [TILE.ROPE]: "decor_rope",
  [TILE.FLOWER]: "decor_flower",
  [TILE.ROCK]: "decor_rock",
  [TILE.LANTERN]: "decor_lantern",
};

/** Props that cast a soft ground shadow (reference lived-in density). */
const SHADOW_DECOR = new Set([
  TILE.PLANT, TILE.BAR, TILE.SLOT, TILE.SCREEN, TILE.ROPE,
  TILE.ROCK, TILE.LANTERN, TILE.GLASS, TILE.FLOWER,
]);

/** Neon / lamp props that gently pulse for atmospheric life. */
const GLOW_DECOR = new Set([TILE.SLOT, TILE.SCREEN, TILE.LANTERN]);

/**
 * When `tile` meets `neighbor`, stamp this fringe kind on the shared edge.
 * Ordered pairs keep sand↔water foam on the water side and wet sand on shore.
 */
const FRINGE_RULES = [
  { tile: TILE.WATER, neighbor: TILE.SAND, kind: "foam" },
  { tile: TILE.WATER, neighbor: TILE.AQUA, kind: "foam" },
  { tile: TILE.WATER, neighbor: TILE.SPA, kind: "foam" },
  { tile: TILE.SAND, neighbor: TILE.WATER, kind: "wet" },
  { tile: TILE.SPA, neighbor: TILE.WATER, kind: "wet" },
  { tile: TILE.AQUA, neighbor: TILE.WATER, kind: "pool" },
  { tile: TILE.CARPET, neighbor: TILE.PATH, kind: "path" },
  { tile: TILE.LOBBY, neighbor: TILE.PATH, kind: "path" },
  { tile: TILE.SAND, neighbor: TILE.PATH, kind: "path" },
  { tile: TILE.ROAD, neighbor: TILE.PATH, kind: "path" },
  { tile: TILE.ROAD, neighbor: TILE.LOBBY, kind: "path" },
  { tile: TILE.PATH, neighbor: TILE.CARPET, kind: "path" },
  { tile: TILE.PATH, neighbor: TILE.LOBBY, kind: "path" },
  { tile: TILE.PATH, neighbor: TILE.SAND, kind: "path" },
  { tile: TILE.PATH, neighbor: TILE.ROAD, kind: "path" },
  { tile: TILE.CARPET, neighbor: TILE.LOBBY, kind: "path" },
  { tile: TILE.LOBBY, neighbor: TILE.CARPET, kind: "path" },
  { tile: TILE.LOBBY, neighbor: TILE.ROAD, kind: "path" },
];

const FRINGE_DIRS = [
  { dx: 0, dy: -1, dir: "n" },
  { dx: 0, dy: 1, dir: "s" },
  { dx: -1, dy: 0, dir: "w" },
  { dx: 1, dy: 0, dir: "e" },
];

/** Sub-line under the room placard: which wing you are in, and when. */
const placardSub = (mapDef, phaseLabel) =>
  [mapDef?.wing, phaseLabel].filter(Boolean).join(" · ");

export class OverworldScene extends Phaser.Scene {
  constructor() {
    super({ key: "OverworldScene" });
    /** World pixels per tile — read by anything converting between the two. */
    this.tileSize = TILE_SIZE;
  }

  init(data) {
    this.session = data.session;
    this.saveAdapter = data.saveAdapter;
    this.dialogue = data.dialogue;
    this.encounters = data.encounters;
    this.onHudUpdate = data.onHudUpdate;
    this.dialogues = data.dialogues ?? {};
    this.triggers = data.triggers ?? [];
    this.questManager = data.questManager ?? null;
    this.audio = data.audio ?? audioManager;
    this.onOpenMenu = data.onOpenMenu ?? null;
    this.isMenuOpen = data.isMenuOpen ?? (() => false);
    this.onMapBanner = data.onMapBanner ?? null;
    this.onEgg = data.onEgg ?? null;
    this.touchPad = data.touchPad ?? null;
  }

  /** The pad's A button: talk to whoever is in front of you, or open the menu. */
  touchInteract() {
    if (!this.canMove || this.isMenuOpen?.() || this.encounters.isAnyActive?.()
        || (this.dialogue?.isBlocking?.() ?? this.dialogue?.isActive?.())) return;
    this._clearMovePath();
    this._tryInteract();
  }

  create() {
    createGameTextures(this);
    if (this.dialogues && this.dialogue) {
      this.dialogue.load(this.dialogues);
      this.dialogue.setFlags(this.saveAdapter.rpg.flags ?? {});
      if (this.questManager) this.dialogue.setQuestManager?.(this.questManager);
    }

    const mapId = this.saveAdapter.rpg.mapId ?? "main_resort";
    this.currentMapId = mapId;
    const { ground, collision, decor } = buildMapLayersForId(mapId);
    this.collisionGrid = collision;
    this.groundGrid = ground;

    // Local archetype shortcut / staff corridor unlock
    const rpg = this.saveAdapter.rpg;
    if (rpg.flags?.hint_north_wall || rpg.archetype === "local") {
      if (mapId === "main_resort") {
        for (let x = 14; x <= 16; x++) {
          this.collisionGrid[1][x] = 0;
          this.groundGrid[1][x] = TILE.CARPET;
        }
      }
    }

    this.groundLayer = this.add.group();
    this._waterSprites = [];
    this._waterFrame = 0;
    this._glowSprites = [];
    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        const tile = ground[y][x];
        if (tile === 0) continue;
        const cx = x * TILE_SIZE + TILE_SIZE / 2;
        const cy = y * TILE_SIZE + TILE_SIZE / 2;
        const groundImg = this.add.image(cx, cy, groundTileKey(tile, x, y, 0));
        groundImg.setDepth(0);
        this.groundLayer.add(groundImg);
        if (tile === TILE.WATER) {
          groundImg.setData("wx", x);
          groundImg.setData("wy", y);
          this._waterSprites.push(groundImg);
        }
        this._placeFringes(ground, x, y, cx, cy);
        if (decor[y][x]) {
          const prop = decor[y][x];
          const decorKey = DECOR_KEYS[prop] ?? "decor_plant";
          if (SHADOW_DECOR.has(prop)) {
            const shadow = this.add.image(cx, cy + TILE_SIZE * 0.22, "shadow_blob");
            shadow.setDepth(1);
            shadow.setAlpha(0.75);
            shadow.setScale(0.95, 0.5);
            this.groundLayer.add(shadow);
          }
          const decorImg = this.add.image(cx, cy, decorKey);
          decorImg.setDepth(2);
          this.groundLayer.add(decorImg);
          if (GLOW_DECOR.has(prop)) this._glowSprites.push(decorImg);
        }
      }
    }
    this._createZoneSigns(mapId);
    this._startAtmosphere();

    const spawn = this.saveAdapter.rpg;
    const mapDef = getMapDefinition(mapId);
    const px = spawn.x ?? mapDef.spawn.x ?? SPAWN_DEFAULT.x;
    const py = spawn.y ?? mapDef.spawn.y ?? SPAWN_DEFAULT.y;

    this.playerArchetype = spawn.archetype || spawn.playerSprite || "weekend_warrior";
    this.playerAppearance = normalizeAppearance(spawn);
    ensurePlayerTextures(this, this.playerAppearance);
    const pKey = playerTextureKey({ appearance: this.playerAppearance }, "down");
    const spawnPos = tileToSprite(px, py);
    this.player = this.physics.add.sprite(spawnPos.x, spawnPos.y, pKey);
    this.player.setOrigin(0.5, 1);
    this.player.setCollideWorldBounds(true);
    this.player.setDepth(10);
    const feet = CHAR_METRICS.feet;
    this.player.body.setSize(feet.w * CHAR_METRICS.scale, feet.h * CHAR_METRICS.scale);
    this.player.body.setOffset(feet.x * CHAR_METRICS.scale, feet.y * CHAR_METRICS.scale);
    this.playerShadow = this.add.image(this.player.x, this.player.y + FOOT_DROP + 2, "shadow_blob");
    this.playerShadow.setDepth(9);
    this.playerShadow.setAlpha(0.7);
    this.playerShadow.setScale(0.8, 0.4);

    this.physics.world.setBounds(0, 0, MAP_WIDTH * TILE_SIZE, MAP_HEIGHT * TILE_SIZE);

    // world-cycle.js is the single clock: the overworld tint and NPC schedules
    // both read its day phase, and rpg.worldTime mirrors it for older saves.
    const cycle = syncWorldCycle(this.session);
    this.dayPhase = cycle.phase;
    this._lastPhaseId = cycle.phase.id;
    this._wasEvicted = Boolean(cycle.roomEvicted);
    const worldTime = this._mirrorWorldTime(cycle);
    this.npcSprites = new Map();
    this.npcLabels = new Map();
    this.currentNpcs = getNpcsForMap(mapId).map((npc) => {
      const pos = resolveNpcPosition(npc, worldTime, this.dayPhase?.id);
      return { ...npc, x: pos.x, y: pos.y };
    });
    for (const npc of this.currentNpcs) {
      const at = tileToSprite(npc.x, npc.y);
      const shadow = this.add.image(at.x, at.y + FOOT_DROP + 2, "shadow_blob");
      shadow.setDepth(9);
      shadow.setAlpha(0.65);
      shadow.setScale(0.75, 0.38);
      this.groundLayer.add(shadow);
      const spriteKey = npc.zone
        ? this._dealerForZone(npc.zone).sprite
        : npc.sprite;
      const sprite = this.add.sprite(at.x, at.y, spriteKey);
      sprite.setOrigin(0.5, 1);
      sprite.setDepth(10);
      sprite.setData("npc", npc);
      this.npcSprites.set(npc.id, sprite);

      const displayName = this._resolveNpcDisplayName(npc);
      const label = this._createNpcLabel(sprite.x, tileHeadY(npc.y), displayName, npc.zone);
      this.npcLabels.set(npc.id, label);
    }

    this.interactIcon = this.add.image(0, 0, "interact_icon").setVisible(false).setDepth(100);

    // Make canvas focusable so keyboard events reach Phaser
    const canvas = this.game.canvas;
    if (canvas) {
      canvas.setAttribute("tabindex", "0");
      canvas.style.outline = "none";
      canvas.focus({ preventScroll: true });
    }

    this.moveKeys = { left: false, right: false, up: false, down: false, run: false };
    const setMove = (e, down) => {
      const k = e.key;
      const c = e.code;
      if (k === "ArrowLeft" || c === "ArrowLeft" || k === "a" || k === "A" || c === "KeyA") this.moveKeys.left = down;
      if (k === "ArrowRight" || c === "ArrowRight" || k === "d" || k === "D" || c === "KeyD") this.moveKeys.right = down;
      if (k === "ArrowUp" || c === "ArrowUp" || k === "w" || k === "W" || c === "KeyW") this.moveKeys.up = down;
      if (k === "ArrowDown" || c === "ArrowDown" || k === "s" || k === "S" || c === "KeyS") this.moveKeys.down = down;
      if (k === "Shift" || c === "ShiftLeft" || c === "ShiftRight") this.moveKeys.run = down;
      if (down && ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(k)) {
        e.preventDefault?.();
      }
    };
    this._onKeyDownMove = (e) => setMove(e, true);
    this._onKeyUpMove = (e) => setMove(e, false);
    const clearHeldKeys = () => {
      for (const key of Object.keys(this.moveKeys)) this.moveKeys[key] = false;
      this.input.keyboard.resetKeys?.();
      this.touchPad?._releaseAll();
    };
    window.addEventListener("blur", clearHeldKeys);
    this.input.keyboard.on("keydown", this._onKeyDownMove);
    this.input.keyboard.on("keyup", this._onKeyUpMove);
    // Also listen on window in case canvas loses focus briefly
    window.addEventListener("keydown", this._onKeyDownMove);
    window.addEventListener("keyup", this._onKeyUpMove);
    this.events.once("shutdown", () => {
      window.removeEventListener("keydown", this._onKeyDownMove);
      window.removeEventListener("keyup", this._onKeyUpMove);
      window.removeEventListener("keydown", this._onKonamiKey);
      window.removeEventListener("blur", clearHeldKeys);
    });

    this.input.keyboard.addCapture([
      Phaser.Input.Keyboard.KeyCodes.W,
      Phaser.Input.Keyboard.KeyCodes.A,
      Phaser.Input.Keyboard.KeyCodes.S,
      Phaser.Input.Keyboard.KeyCodes.D,
      Phaser.Input.Keyboard.KeyCodes.UP,
      Phaser.Input.Keyboard.KeyCodes.DOWN,
      Phaser.Input.Keyboard.KeyCodes.LEFT,
      Phaser.Input.Keyboard.KeyCodes.RIGHT,
      Phaser.Input.Keyboard.KeyCodes.SHIFT,
      Phaser.Input.Keyboard.KeyCodes.SPACE,
    ]);
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys({
      w: Phaser.Input.Keyboard.KeyCodes.W,
      a: Phaser.Input.Keyboard.KeyCodes.A,
      s: Phaser.Input.Keyboard.KeyCodes.S,
      d: Phaser.Input.Keyboard.KeyCodes.D,
      e: Phaser.Input.Keyboard.KeyCodes.E,
      enter: Phaser.Input.Keyboard.KeyCodes.ENTER,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
      shift: Phaser.Input.Keyboard.KeyCodes.SHIFT,
      t: Phaser.Input.Keyboard.KeyCodes.T,
      esc: Phaser.Input.Keyboard.KeyCodes.ESC,
      x: Phaser.Input.Keyboard.KeyCodes.X,
    });

    this.cameras.main.setBounds(0, 0, MAP_WIDTH * TILE_SIZE, MAP_HEIGHT * TILE_SIZE);
    this.cameras.main.startFollow(this.player, true, 0.14, 0.14);
    this.cameras.main.setFollowOffset(0, TILE_SIZE * 0.45);
    this.cameras.main.setZoom(1);
    this.cameras.main.setRoundPixels(true);

    this.facing = "down";
    this.canMove = true;
    this.nearbyNpc = null;
    // Ignore the tile we spawn on so a warp never immediately re-fires an exit
    // door if the landing tile and a doorway happen to overlap.
    {
      const spawnTile = this.playerTile();
      this._lastDoorTile = `${spawnTile.x},${spawnTile.y}`;
    }
    this._lastTriggerId = null;
    this._footTimer = 0;
    this._konami = [];
    this._moving = false;
    this._prevX = this.player.x;
    this._prevY = this.player.y;
    this.moveTarget = null;
    this.movePath = [];
    this.pendingTalk = null;
    this._stalledFor = 0;
    this._touchInteractRadius = TILE_SIZE * 1.75;
    this._setupTouchInput();
    this.events.on("postupdate", this._resolveCollision, this);
    this.events.once("shutdown", () => {
      this.events.off("postupdate", this._resolveCollision, this);
    });
    this._applyPlayerAnim(false);

    this._applyDayNightTint(worldTime);
    this.audio?.playBgm?.(mapDef.bgm ?? this.audio.bgmForMap(mapId));

    this._recordMapVisit(mapId);
    this._applyWalkSpeed();
    this.onMapBanner?.(mapDef.label ?? mapId, placardSub(mapDef, this.dayPhase?.label));

    this.onHudUpdate?.();
    this.scale.on("resize", this._fitCamera, this);
    this.events.once("shutdown", () => this.scale.off("resize", this._fitCamera, this));
    this._fitCamera();

    this.cameras.main.fadeIn(300, 0, 0, 0);

    const hasGreeter = this.currentNpcs.some((n) => n.id === "chip_chandler");
    if (hasGreeter && !this.saveAdapter.hasFlag("tutorial_complete")) {
      this.time.delayedCall(600, () => {
        this.canMove = false;
        this.dialogue.start("chip_chandler_intro").then(() => {
          this.canMove = true;
        });
      });
    }

    // Read the Konami code off the window event instead of Phaser's keyboard
    // plugin: the plugin drops keydowns whose DOM event was default-prevented,
    // which is every arrow key because the cursor keys above are captured.
    this._onKonamiKey = (ev) => this._trackKonami(ev);
    window.addEventListener("keydown", this._onKonamiKey);

    this._worldClock = this.time.addEvent({
      delay: 4000,
      loop: true,
      callback: () => this._tickWorldCycle(),
    });
    this.events.once("shutdown", () => this._worldClock?.remove());
    this.time.delayedCall(1400, () => this._announceDay(cycle));

    window.__rpgReady = true;
  }

  /**
   * Keep the legacy footstep clock in step with the real cycle so old saves and
   * the HUD keep reading a plausible time of day.
   * @returns {number} minutes past midnight
   */
  _mirrorWorldTime(cycle) {
    // Offset so Dawn starts at 05:00 and the HUD clock matches the phase label.
    const minutes = worldTimeForDayProgress(cycle.dayProgress ?? 0);
    this.saveAdapter.rpg.worldTime = minutes;
    return minutes;
  }

  /**
   * The overworld's heartbeat. One clock drives the tint, NPC schedules, and
   * the resort's daily pressure — charges, the rotating reservation
   * requirement, and eviction — so the RPG player feels what the terminal
   * player feels.
   */
  _tickWorldCycle() {
    if (!this.scene.isActive()) return;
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
      this._applyDayNightTint(cycle.dayProgress * 1440);
      this._repositionNpcsForPhase();
      const mapDef = getMapDefinition(this.currentMapId);
      this.onMapBanner?.(mapDef.label ?? this.currentMapId, placardSub(mapDef, cycle.phase.label));
    }
    this.onHudUpdate?.();
  }

  /** Tell the player what today asks of them, once per in-game day. */
  _announceDay(cycle) {
    const state = cycle ?? getWorldCycleState(this.session);
    this.dialogue?.showSystemMessage?.(
      `Day ${state.displayDay} · ${state.phase.label} — ${reservationStatusMessage(this.session)}`,
      { speaker: "Resort", durationMs: 3600 },
    );
  }

  /** Walk NPCs to their positions for the new day phase. */
  _repositionNpcsForPhase() {
    const worldTime = this.saveAdapter.rpg.worldTime ?? 720;
    for (const npc of this.currentNpcs ?? []) {
      const pos = resolveNpcPosition(npc, worldTime, this.dayPhase?.id);
      if (pos.x === npc.x && pos.y === npc.y) continue;
      npc.x = pos.x;
      npc.y = pos.y;
      const sprite = this.npcSprites.get(npc.id);
      const label = this.npcLabels.get(npc.id);
      const { x: tx, y: ty } = tileToSprite(pos.x, pos.y);
      if (sprite) this.tweens.add({ targets: sprite, x: tx, y: ty, duration: 600 });
      if (label) this.tweens.add({ targets: label, x: tx, y: tileHeadY(pos.y), duration: 600 });
    }
  }

  /** First visit to a room counts toward exploration and the trainer card. */
  _recordMapVisit(mapId) {
    const rpg = this.saveAdapter.rpg;
    if (!rpg.mapVisits || typeof rpg.mapVisits !== "object") rpg.mapVisits = {};
    const first = !rpg.mapVisits[mapId];
    rpg.mapVisits[mapId] = (rpg.mapVisits[mapId] ?? 0) + 1;
    if (first) this.saveAdapter.persist();
  }

  /**
   * Walk speed scales with MGM Rewards tier; Platinum+ guests get the comped
   * golf cart, which is the RPG's bicycle.
   */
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

  /**
   * Stamp transparent edge fringes where two floor types meet — sand↔water foam,
   * wet shoreline, gold path into carpet, pool-deck caustic. Keeps the grid from
   * reading as wallpaper seams.
   */
  _placeFringes(ground, x, y, cx, cy) {
    const tile = ground[y][x];
    for (const { dx, dy, dir } of FRINGE_DIRS) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= MAP_WIDTH || ny >= MAP_HEIGHT) continue;
      const neighbor = ground[ny][nx];
      for (const rule of FRINGE_RULES) {
        if (tile !== rule.tile || neighbor !== rule.neighbor) continue;
        const fringe = this.add.image(cx, cy, fringeTextureKey(rule.kind, dir));
        fringe.setDepth(0.5);
        this.groundLayer.add(fringe);
        break;
      }
    }
  }

  /** Water frame cycling + soft neon/lamp pulse — the world stays alive at rest. */
  _startAtmosphere() {
    this._waterFrame = 0;
    for (const sprite of this._glowSprites) {
      this.tweens.add({
        targets: sprite,
        alpha: { from: 1, to: 0.78 },
        duration: 700 + Math.floor(Math.random() * 500),
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }
  }

  _tickWaterAnim(time) {
    if (!this._waterSprites?.length) return;
    const frame = Math.floor(time / 380) % WATER_FRAMES;
    if (frame === this._waterFrame) return;
    this._waterFrame = frame;
    for (const img of this._waterSprites) {
      const wx = img.getData("wx");
      const wy = img.getData("wy");
      img.setTexture(groundTileKey(TILE.WATER, wx, wy, frame));
    }
  }

  _createZoneSigns(mapId) {
    // Authored rooms carry their own signage; MAP_ZONE_SIGNS only covers the
    // procedural fallback floor.
    const signs = getMapDefinition(mapId).signs ?? MAP_ZONE_SIGNS[mapId];
    if (!signs?.length) return;
    this.zoneSigns = [];
    const fontSize = Math.max(7, Math.round(TILE_SIZE * 0.28));
    for (const sign of signs) {
      const x = sign.x * TILE_SIZE + TILE_SIZE / 2;
      const y = sign.y * TILE_SIZE + TILE_SIZE / 2;
      const padW = sign.text.length * fontSize * 0.72 + 14;
      const padH = fontSize + 10;
      // Sign data carries CSS colors for the text style; the shapes need ints.
      const strokeInt = sign.stroke ? Number.parseInt(sign.stroke.replace("#", ""), 16) : 0xe8c547;
      const glow = this.add.rectangle(x, y, padW + 4, padH + 4, 0xe8c547, 0.12);
      glow.setDepth(2);
      const bg = this.add.rectangle(x, y, padW, padH, 0x0a0812, 0.9);
      bg.setStrokeStyle(2, strokeInt);
      bg.setDepth(3);
      const inner = this.add.rectangle(x, y, padW - 4, padH - 4, 0x14101f, 0.55);
      inner.setStrokeStyle(1, 0x684810);
      inner.setDepth(3);
      const text = this.add.text(x, y, sign.text, {
        fontFamily: "Press Start 2P",
        fontSize: `${fontSize}px`,
        color: sign.color ?? "#ffe890",
        stroke: sign.stroke ?? "#684810",
        strokeThickness: 2,
      }).setOrigin(0.5).setDepth(4);
      this.zoneSigns.push(glow, bg, inner, text);
    }
  }

  _createNpcLabel(x, y, displayName, isPit = false) {
    const shortName = isPit ? displayName : displayName.split(" ").slice(-1)[0];
    const fontSize = Math.max(7, Math.round(TILE_SIZE * (isPit ? 0.26 : 0.3)));
    const text = this.add.text(0, 0, shortName, {
      fontFamily: "Press Start 2P",
      fontSize: `${fontSize}px`,
      color: isPit ? "#b8ffd0" : "#ffe890",
      stroke: "#0a0812",
      strokeThickness: 3,
    }).setOrigin(0.5);
    const padX = 8;
    const padY = 4;
    const w = text.width + padX * 2;
    const h = text.height + padY * 2;
    const bg = this.add.rectangle(0, 0, w, h, 0x0a0812, 0.88);
    bg.setStrokeStyle(2, isPit ? 0x30a858 : 0xe8c547);
    const container = this.add.container(x, y, [bg, text]);
    container.setDepth(12);
    return container;
  }

  _applyDayNightTint(worldTime) {
    const phaseId = this.dayPhase?.id ?? phaseIdForWorldTime(worldTime);
    const wash = PHASE_WASH[phaseId] ?? PHASE_WASH[1];
    this.cameras.main.setBackgroundColor(wash.bg);
    if (wash.alpha === 0) {
      this._phaseOverlay?.destroy();
      this._phaseOverlay = null;
      return;
    }
    if (!this._phaseOverlay) {
      this._phaseOverlay = this.add.rectangle(
        MAP_WIDTH * TILE_SIZE / 2,
        MAP_HEIGHT * TILE_SIZE / 2,
        MAP_WIDTH * TILE_SIZE,
        MAP_HEIGHT * TILE_SIZE,
        wash.tint,
        wash.alpha,
      ).setDepth(50).setScrollFactor(1);
      return;
    }
    this._phaseOverlay.setFillStyle(wash.tint, wash.alpha);
  }

  /**
   * Frame a handheld-sized window on the property.
   *
   * Zoom is the most we can magnify and still keep the minimum tile counts in
   * view, so the narrow axis of a portrait phone decides rather than its height
   * — driving off the height would squeeze the view down to a few tiles wide.
   * Steps of a half land one 16px art pixel on a whole number of screen pixels;
   * anything else shimmers as the camera pans.
   */
  _fitCamera() {
    const worldW = MAP_WIDTH * TILE_SIZE;
    const worldH = MAP_HEIGHT * TILE_SIZE;
    const vw = this.scale.width;
    const vh = this.scale.height;
    const framed = Math.min(
      vw / (MIN_VIEW_TILES_X * TILE_SIZE),
      vh / (MIN_VIEW_TILES_Y * TILE_SIZE),
    );
    const cover = Math.max(vw / worldW, vh / worldH);
    this.cameras.main.setZoom(Math.max(1, Math.floor(framed * 2) / 2, cover));
  }

  _setupTouchInput() {
    this.input.addPointer(2);
    this.input.on("pointerdown", (pointer) => {
      if (!pointer.wasTouch && pointer.button !== 0) return;
      if (!this.canMove || this.isMenuOpen?.()
          || (this.dialogue?.isBlocking?.() ?? this.dialogue?.isActive?.())
          || this.encounters.isAnyActive?.()) return;

      const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const tileX = Math.floor(world.x / TILE_SIZE);
      const tileY = Math.floor(world.y / TILE_SIZE);

      // The prompt bobbing over a guest's head is a button as much as they are.
      if (this.nearbyNpc && this.interactIcon.visible
          && tileX === Math.floor(this.interactIcon.x / TILE_SIZE)
          && tileY === Math.floor(this.interactIcon.y / TILE_SIZE)) {
        this._tryInteract();
        return;
      }
      this.walkTo(tileX, tileY);
    });
  }

  /**
   * World position of the player's feet. Tuxedo sprites use origin (0.5, 1),
   * so the sprite position is the shoe line; the body centre is the same tile.
   */
  playerFoot() {
    const at = this.player.body?.center;
    return at ? { x: at.x, y: at.y } : { x: this.player.x, y: this.player.y + FOOT_DROP };
  }

  /** Tile the player currently stands on, measured at the feet. */
  playerTile() {
    const at = this.playerFoot();
    return {
      x: Math.floor(at.x / TILE_SIZE),
      y: Math.floor(at.y / TILE_SIZE),
    };
  }

  /**
   * Where to put the sprite so its feet land in the middle of a tile.
   */
  _footTarget(tileX, tileY) {
    return tileToSprite(tileX, tileY);
  }

  /**
   * Walk to a tapped tile, routing around anything solid.
   *
   * Tapping the guest standing behind a rope, or the door on the far side of a
   * slot bank, should send the player there and then do the obvious thing —
   * talk, or step through — rather than making them steer.
   *
   * @returns {boolean} whether a route was found
   */
  walkTo(tileX, tileY) {
    const start = this.playerTile();
    const npc = this._npcAtTile(tileX, tileY);
    const goal = npc
      ? nearestReachable(this.collisionGrid, start, { x: npc.x, y: npc.y }, 2)
      : nearestReachable(this.collisionGrid, start, { x: tileX, y: tileY });
    if (!goal) {
      this._showTapMarker(tileX, tileY, false);
      return false;
    }

    this.pendingTalk = npc?.id ?? null;
    this._showTapMarker(goal.x, goal.y, true);
    if (goal.x === start.x && goal.y === start.y) {
      this.movePath = [];
      if (npc) this._arriveAtNpc(npc);
      return true;
    }
    this.movePath = findPath(this.collisionGrid, start, goal)
      .map((t) => this._footTarget(t.x, t.y));
    if (!this.movePath.length) {
      this.pendingTalk = null;
      return false;
    }
    this.moveTarget = this.movePath[0];
    return true;
  }

  _npcAtTile(tileX, tileY) {
    return (this.currentNpcs ?? []).find((npc) => npc.x === tileX && npc.y === tileY) ?? null;
  }

  /** Turn to the NPC that was tapped and open with them. */
  _arriveAtNpc(npc) {
    this._faceToward(npc.x * TILE_SIZE + TILE_SIZE / 2, npc.y * TILE_SIZE + TILE_SIZE / 2);
    this.nearbyNpc = npc;
    this._tryInteract();
  }

  _clearMovePath() {
    this.movePath = [];
    this.moveTarget = null;
    this.pendingTalk = null;
  }

  /** End of a tapped route: greet whoever was tapped. */
  _finishWalk() {
    const npc = this.pendingTalk
      ? (this.currentNpcs ?? []).find((n) => n.id === this.pendingTalk)
      : null;
    this.pendingTalk = null;
    if (npc) this._arriveAtNpc(npc);
  }

  /** Brief reticle where the tap landed, so touch input feels answered. */
  _showTapMarker(tileX, tileY, reachable) {
    this._tapMarker?.destroy();
    const color = reachable ? 0xe8c547 : 0xf07178;
    const marker = this.add.rectangle(
      tileX * TILE_SIZE + TILE_SIZE / 2,
      tileY * TILE_SIZE + TILE_SIZE / 2,
      TILE_SIZE * 0.7,
      TILE_SIZE * 0.7,
    );
    marker.setStrokeStyle(2, color, 0.9);
    marker.setDepth(8);
    this._tapMarker = marker;
    this.tweens.add({
      targets: marker,
      scale: reachable ? 0.55 : 1.25,
      alpha: 0,
      duration: reachable ? 360 : 260,
      onComplete: () => {
        marker.destroy();
        if (this._tapMarker === marker) this._tapMarker = null;
      },
    });
  }

  _faceToward(wx, wy) {
    const dx = wx - this.player.x;
    const dy = wy - this.player.y;
    if (Math.abs(dx) > Math.abs(dy)) this.facing = dx < 0 ? "left" : "right";
    else this.facing = dy < 0 ? "up" : "down";
    this._applyPlayerAnim(false);
  }

  _isKeyDown(key) {
    return Boolean(key?.isDown);
  }

  _readMoveVector() {
    const left = this.moveKeys?.left || this._isKeyDown(this.cursors?.left) || this._isKeyDown(this.keys?.a);
    const right = this.moveKeys?.right || this._isKeyDown(this.cursors?.right) || this._isKeyDown(this.keys?.d);
    const up = this.moveKeys?.up || this._isKeyDown(this.cursors?.up) || this._isKeyDown(this.keys?.w);
    const down = this.moveKeys?.down || this._isKeyDown(this.cursors?.down) || this._isKeyDown(this.keys?.s);
    let x = 0;
    let y = 0;
    if (left) x -= 1;
    if (right) x += 1;
    if (up) y -= 1;
    if (down) y += 1;
    if (x === 0 && y === 0) {
      const pad = this.touchPad?.vector();
      if (pad) return { x: pad.x, y: pad.y };
    }
    return { x, y };
  }

  _applyPlayerAnim(moving) {
    const appearance = { appearance: this.playerAppearance };
    const key = playerAnimKey(appearance, this.facing, moving);
    if (this.player.anims?.currentAnim?.key === key) return;
    if (this.anims.exists(key)) {
      this.player.anims.play(key, true);
    } else {
      this.player.setTexture(playerTextureKey(appearance, this.facing));
    }
  }

  refreshPlayerAppearance() {
    const rpg = this.saveAdapter.rpg;
    this.playerArchetype = rpg.archetype || rpg.playerSprite || this.playerArchetype;
    this.playerAppearance = normalizeAppearance(rpg);
    ensurePlayerTextures(this, this.playerAppearance);
    this.player.anims?.stop();
    this.player.setTexture(playerTextureKey({ appearance: this.playerAppearance }, this.facing));
    this._applyPlayerAnim(this._moving);
  }

  update(_time, delta) {
    if (!this.player?.body) return;

    this._tickWaterAnim(_time);
    if (this.playerShadow) {
      this.playerShadow.setPosition(this.player.x, this.player.y + FOOT_DROP + 2);
    }

    // Physics runs after update(), so this is how far the last frame got us.
    this._lastFrameTravel = Math.hypot(
      this.player.x - (this._prevX ?? this.player.x),
      this.player.y - (this._prevY ?? this.player.y),
    );
    this._prevX = this.player.x;
    this._prevY = this.player.y;

    const dialogueBlocking = this.dialogue?.isBlocking?.() ?? this.dialogue?.isActive?.();
    const dialogueVisible = Boolean(this.dialogue?.isActive?.());
    // Toasts must not freeze the guest, but any visible dialogue still owns the
    // thumb pad so A/B don't fire under the text box.
    if (dialogueVisible || this.isMenuOpen?.() || this.encounters.isAnyActive?.()
        || this.encounters.blackjack?.isActive()) {
      this.touchPad?.setActive(false);
    }
    if (!this.canMove || this.isMenuOpen?.() || dialogueBlocking
        || this.encounters.isAnyActive?.() || this.encounters.blackjack?.isActive()) {
      this.player.body.setVelocity(0, 0);
      // Whatever just interrupted us outranks a tapped route.
      if (this.moveTarget) this._clearMovePath();
      if (this._moving) {
        this._moving = false;
        this._applyPlayerAnim(false);
      }
      return;
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.esc) || Phaser.Input.Keyboard.JustDown(this.keys.x)) {
      this.onOpenMenu?.();
      return;
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.t)) {
      this.onOpenMenu?.("trainer");
      return;
    }

    if (!dialogueVisible) this.touchPad?.setActive(true);

    const run = this.moveKeys?.run || this._isKeyDown(this.keys.shift)
      || Boolean(this.touchPad?.vector().run);
    const speed = run ? (this.runSpeed ?? TILE_SIZE * 8.125) : (this.walkSpeed ?? TILE_SIZE * 5.5);
    let { x: mx, y: my } = this._readMoveVector();

    if (mx === 0 && my === 0 && this.moveTarget) {
      const foot = this.playerFoot();
      const dx = this.moveTarget.x - foot.x;
      const dy = this.moveTarget.y - foot.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < TILE_SIZE * 0.2) {
        this.movePath?.shift();
        this.moveTarget = this.movePath?.[0] ?? null;
        if (!this.moveTarget) this._finishWalk();
      } else {
        mx = dx / dist;
        my = dy / dist;
        if (Math.abs(mx) > Math.abs(my)) this.facing = mx < 0 ? "left" : "right";
        else this.facing = my < 0 ? "up" : "down";
      }
    } else if (mx !== 0 || my !== 0) {
      // Taking the keys back cancels the route.
      this._clearMovePath();
    }

    const mag = Math.hypot(mx, my);
    if (mag > 1) {
      mx /= mag;
      my /= mag;
    }
    const assisted = this._cornerAssist(mx, my);
    const vx = assisted.x * speed;
    const vy = assisted.y * speed;
    this.player.body.setVelocity(vx, vy);

    // A guest can wander into a planned route. Give up rather than shove.
    if (this.moveTarget) {
      this._stalledFor = this._lastFrameTravel < 0.4 ? this._stalledFor + delta : 0;
      if (this._stalledFor > 500) {
        this._clearMovePath();
        this._stalledFor = 0;
      }
    } else {
      this._stalledFor = 0;
    }

    const moving = vx !== 0 || vy !== 0;
    if (moving) {
      if (Math.abs(vx) > Math.abs(vy)) this.facing = vx < 0 ? "left" : "right";
      else this.facing = vy < 0 ? "up" : "down";
      this._footTimer += delta;
      if (this._footTimer > 200) {
        this._footTimer = 0;
        if (this.saveAdapter.rpg.options?.footsteps !== false) {
          const { x: tx, y: ty } = this.playerTile();
          this.audio?.sfx?.(FOOTSTEP_SFX[this.groundGrid?.[ty]?.[tx]] ?? "foot_carpet");
        }
      }
    }

    if (moving !== this._moving || moving) {
      this._moving = moving;
      this._applyPlayerAnim(moving);
    }

    this._updateNearbyNpc();
    this._checkChallengers();
    this._checkDoorTriggers();
    this._checkZoneTriggers();

    if (Phaser.Input.Keyboard.JustDown(this.keys.e) ||
        Phaser.Input.Keyboard.JustDown(this.keys.enter) ||
        Phaser.Input.Keyboard.JustDown(this.keys.space)) {
      this._tryInteract();
    }

    this._autosavePosition(delta);
  }

  /** True if the player's physics body overlaps any solid tile. */
  _bodyHitsWall() {
    const body = this.player?.body;
    if (!body) return true;
    const x0 = Math.floor(body.x / TILE_SIZE);
    const y0 = Math.floor(body.y / TILE_SIZE);
    const x1 = Math.floor((body.right - 0.01) / TILE_SIZE);
    const y1 = Math.floor((body.bottom - 0.01) / TILE_SIZE);
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (this._isBlocked(tx, ty)) return true;
      }
    }
    return false;
  }

  /**
   * Post-physics slide collision: keep X or Y from the previous frame so the
   * player can walk past plants/walls instead of freezing when a corner clips.
   */
  _resolveCollision() {
    if (!this.player?.body || !this.canMove) return;
    if (!this._bodyHitsWall()) return;

    const body = this.player.body;
    const prevX = this._prevX ?? this.player.x;
    const prevY = this._prevY ?? this.player.y;
    const newX = this.player.x;
    const newY = this.player.y;

    // Slide on X (new X, old Y)
    this.player.setPosition(newX, prevY);
    if (!this._bodyHitsWall()) {
      body.setVelocity(body.velocity.x, 0);
      return;
    }

    // Slide on Y (old X, new Y)
    this.player.setPosition(prevX, newY);
    if (!this._bodyHitsWall()) {
      body.setVelocity(0, body.velocity.y);
      return;
    }

    // Fully blocked — revert
    this.player.setPosition(prevX, prevY);
    body.setVelocity(0, 0);
  }

  _isBlocked(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= MAP_WIDTH || ty >= MAP_HEIGHT) return true;
    return this.collisionGrid[ty][tx] === 1;
  }

  /**
   * Slip past the edge of a doorway instead of stopping dead on it.
   * @returns {{x: number, y: number}}
   */
  _cornerAssist(mx, my) {
    if (!this.player?.body || this.moveTarget) return { x: mx, y: my };
    if ((mx !== 0) === (my !== 0)) return { x: mx, y: my };

    const { x: cx, y: cy } = this.player.body.center;
    const tx = Math.floor(cx / TILE_SIZE);
    const ty = Math.floor(cy / TILE_SIZE);
    const PUSH = 0.6;
    const DEADZONE = 3;

    if (mx !== 0) {
      const ahead = tx + Math.sign(mx);
      if (!this._isBlocked(ahead, ty)) return { x: mx, y: my };
      const off = cy - (ty * TILE_SIZE + TILE_SIZE / 2);
      for (const dir of [-1, 1]) {
        if (Math.sign(off) !== dir || Math.abs(off) < DEADZONE) continue;
        if (this._isBlocked(tx, ty + dir) || this._isBlocked(ahead, ty + dir)) continue;
        return { x: mx, y: dir * PUSH };
      }
    } else {
      const ahead = ty + Math.sign(my);
      if (!this._isBlocked(tx, ahead)) return { x: mx, y: my };
      const off = cx - (tx * TILE_SIZE + TILE_SIZE / 2);
      for (const dir of [-1, 1]) {
        if (Math.sign(off) !== dir || Math.abs(off) < DEADZONE) continue;
        if (this._isBlocked(tx + dir, ty) || this._isBlocked(tx + dir, ahead)) continue;
        return { x: dir * PUSH, y: my };
      }
    }
    return { x: mx, y: my };
  }

  _updateNearbyNpc() {
    let closest = null;
    let closestDist = 999;
    const foot = this.playerFoot();

    for (const npc of this.currentNpcs ?? []) {
      const dx = foot.x - (npc.x * TILE_SIZE + TILE_SIZE / 2);
      const dy = foot.y - (npc.y * TILE_SIZE + TILE_SIZE / 2);
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < this._touchInteractRadius && this._isFacingNpc(npc)) {
        if (dist < closestDist) {
          closestDist = dist;
          closest = npc;
        }
      }
    }

    this.nearbyNpc = closest;
    if (closest) {
      this.interactIcon.setVisible(true);
      this.interactIcon.setPosition(
        closest.x * TILE_SIZE + TILE_SIZE / 2,
        tileHeadY(closest.y) - 8
      );
    } else {
      this.interactIcon.setVisible(false);
    }
  }

  /**
   * Trainer-battle logic: an NPC with a `sight` cone notices the player
   * walking through it, marches over, and starts its dialogue/encounter.
   * Each challenger fires once per save.
   */
  _checkChallengers() {
    if (this._challengeRunning) return;
    const { x: px, y: py } = this.playerTile();
    for (const npc of this.currentNpcs ?? []) {
      if (!npc.sight) continue;
      if (this.saveAdapter.hasFlag(`challenged_${npc.id}`)) continue;
      if (!this._inSightCone(npc, px, py)) continue;
      this._runChallenge(npc);
      return;
    }
  }

  _inSightCone(npc, px, py) {
    const { dir = npc.direction ?? "down", range = 4 } = npc.sight;
    const dx = px - npc.x;
    const dy = py - npc.y;
    const axis = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir] ?? [0, 1];
    const along = dx * axis[0] + dy * axis[1];
    const across = axis[0] === 0 ? dx : dy;
    if (along < 1 || along > range || across !== 0) return false;
    // Walls break line of sight.
    for (let step = 1; step < along; step += 1) {
      if (this._isBlocked(npc.x + axis[0] * step, npc.y + axis[1] * step)) return false;
    }
    return true;
  }

  async _runChallenge(npc) {
    this._challengeRunning = true;
    this.saveAdapter.setFlag(`challenged_${npc.id}`);
    this.canMove = false;
    this.player.body.setVelocity(0, 0);

    const sprite = this.npcSprites.get(npc.id);
    this.audio?.sfx?.("secret");
    const bang = this.add.text(
      npc.x * TILE_SIZE + TILE_SIZE / 2,
      npc.y * TILE_SIZE - 14,
      "!",
      { fontFamily: "Press Start 2P", fontSize: "10px", color: "#f07178", stroke: "#0a0812", strokeThickness: 3 }
    ).setOrigin(0.5).setDepth(120);

    if (sprite) {
      await new Promise((resolve) => {
        this.tweens.add({
          targets: sprite,
          x: this.player.x,
          y: this.player.y + TILE_SIZE,
          duration: 420,
          ease: "Linear",
          onComplete: resolve,
        });
      });
    }
    bang.destroy();

    const dealer = npc.zone ? this._dealerForZone(npc.zone) : null;
    const dialogueId = [npc.challengeDialogueId, dealer && `${dealer.id}_challenge`,
      dealer && `${dealer.id}_greet`, npc.dialogueId]
      .find((id) => id && this.dialogues[id]) ?? npc.dialogueId;

    const result = await this.dialogue.start(dialogueId);
    this._applyReputation(result);
    const encounterId = result.encounter || npc.encounter;
    if (encounterId) {
      await this._runEncounter(encounterId, npc, dealer);
    }
    this._challengeRunning = false;
    this.canMove = true;
    this.onHudUpdate?.();
  }

  /** Add a dialogue result's reputation to the trainer card totals. */
  _applyReputation(result) {
    if (!result?.reputation) return;
    const rep = this.saveAdapter.rpg.reputation ?? { whales: 0, staff: 0, tourists: 0 };
    for (const [key, value] of Object.entries(result.reputation)) {
      rep[key] = (rep[key] ?? 0) + value;
    }
    this.saveAdapter.rpg.reputation = rep;
  }

  /** Called by main.js when the START menu closes. */
  resumeFromMenu() {
    this.canMove = true;
    this._applyWalkSpeed();
    this.onHudUpdate?.();
  }

  _isFacingNpc(npc) {
    const { x: px, y: py } = this.playerFoot();
    const nx = npc.x * TILE_SIZE + TILE_SIZE / 2;
    const ny = npc.y * TILE_SIZE + TILE_SIZE / 2;
    const dx = nx - px;
    const dy = ny - py;
    switch (this.facing) {
      case "up": return dy < -TILE_SIZE * 0.125 && Math.abs(dx) < TILE_SIZE * 0.625;
      case "down": return dy > TILE_SIZE * 0.125 && Math.abs(dx) < TILE_SIZE * 0.625;
      case "left": return dx < -TILE_SIZE * 0.125 && Math.abs(dy) < TILE_SIZE * 0.625;
      case "right": return dx > TILE_SIZE * 0.125 && Math.abs(dy) < TILE_SIZE * 0.625;
      default: return false;
    }
  }

  _dealerForZone(zone) {
    return getSessionDealer(this.session, zone);
  }

  _resolveNpcDisplayName(npc) {
    if (npc.zone) {
      return this._dealerForZone(npc.zone).name;
    }
    return resolveNpc(this.session, npc.id, { fallbackName: npc.name }).name;
  }

  _resolveDealerDialogueId(dealerId, baseKind) {
    const returnId = `${dealerId}_return`;
    const greetId = `${dealerId}_greet`;
    if (baseKind === "return" && this.dialogues[returnId]) return returnId;
    return greetId;
  }

  async _checkDoorTriggers() {
    if (this._gateBusy) return;
    const { x: tx, y: ty } = this.playerTile();
    const key = `${tx},${ty}`;
    if (this._lastDoorTile === key) return;
    this._lastDoorTile = key;
    const trigger = doorAt(this.currentMapId, tx, ty);
    if (!trigger) return;

    if (trigger.requiresFlag && !this.saveAdapter.hasFlag(trigger.requiresFlag)) {
      this.dialogue.showSystemMessage("A locked STAFF ONLY door.");
      return;
    }
    if (trigger.requiresChips != null) {
      // The High Roller salon perk lives in venues.js (venueGate), not here.
      const need = trigger.requiresChips;
      if (this.session.wallet.balance < need) {
        this.dialogue.showSystemMessage(`Need ${need.toLocaleString()} chips to enter.`);
        return;
      }
    }
    if (trigger.requiresRoomKey && !canAccessHotelRoom(this.session)) {
      const wc = getWorldCycleState(this.session);
      this.dialogue.showSystemMessage(wc.roomEvicted
        ? "The lock blinks red. Settle the folio at the front desk."
        : `Key card declined. ${reservationStatusMessage(this.session)}`,
      { speaker: "Room 24-118", durationMs: 3600 });
      this.audio?.sfx?.("denied");
      return;
    }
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
        return;
      }
    }
    this._transitionMap(trigger.targetMap, trigger.targetX, trigger.targetY, trigger.message);
  }

  _checkZoneTriggers() {
    const { x: tx, y: ty } = this.playerTile();
    for (const t of this.triggers) {
      if (t.mapId && t.mapId !== this.currentMapId) continue;
      const w = t.width ?? 1;
      const h = t.height ?? 1;
      if (tx >= t.x && tx < t.x + w && ty >= t.y && ty < t.y + h) {
        if (this._lastTriggerId === t.id) return;
        this._lastTriggerId = t.id;
        // _findEgg falls back to a plain flag when the id isn't a registered egg.
        if (t.setFlag) this._findEgg(t.setFlag);
        if (t.type === "zone_message" && t.message) {
          this.dialogue.showSystemMessage(t.message);
        }
        if (t.type === "warp" && t.targetMap) {
          if (t.requiresFlag && !this.saveAdapter.hasFlag(t.requiresFlag)) continue;
          this._transitionMap(t.targetMap, t.targetX ?? 15, t.targetY ?? 26, t.message);
        }
        return;
      }
    }
    this._lastTriggerId = null;
  }

  _transitionMap(targetMapId, targetX, targetY, message) {
    this.canMove = false;
    this._clearMovePath();
    this.saveAdapter.updatePosition(targetX, targetY, targetMapId);
    this.saveAdapter.persist();
    if (message) this.dialogue.showSystemMessage(message);
    this.cameras.main.fadeOut(250, 0, 0, 0);
    this.time.delayedCall(260, () => {
      this.scene.restart({
        session: this.session,
        saveAdapter: this.saveAdapter,
        dialogue: this.dialogue,
        encounters: this.encounters,
        dialogues: this.dialogues,
        triggers: this.triggers,
        questManager: this.questManager,
        audio: this.audio,
        onHudUpdate: this.onHudUpdate,
        onOpenMenu: this.onOpenMenu,
        isMenuOpen: this.isMenuOpen,
        onMapBanner: this.onMapBanner,
        onEgg: this.onEgg,
        touchPad: this.touchPad,
      });
    });
  }

  async _tryInteract() {
    if (!this.nearbyNpc) {
      // Nothing to talk to — the confirm key doubles as START, Pokémon-style.
      this.onOpenMenu?.();
      return;
    }
    const npc = this.nearbyNpc;
    let dialogueId = npc.dialogueId;
    let activeDealer = null;

    if (npc.zone) {
      activeDealer = this._dealerForZone(npc.zone);
      const playedFlag = npc.zone === "blackjack" ? "played_blackjack" : `played_${npc.zone}`;
      const kind = this.saveAdapter.hasFlag(playedFlag) ? "return" : "greet";
      dialogueId = this._resolveDealerDialogueId(activeDealer.id, kind);
    }

    this.canMove = false;
    this.player.body.setVelocity(0, 0);

    const result = await this.dialogue.start(dialogueId);
    this._applyReputation(result);

    if (result.encounter || npc.encounter) {
      const encounterId = result.encounter || npc.encounter;
      const encounterNpc = activeDealer
        ? { ...npc, name: activeDealer.name, dealerId: activeDealer.id }
        : npc;
      await this._runEncounter(encounterId, encounterNpc, activeDealer);
    }

    // Security Sam escort comedy
    if (npc.id === "security_sam" && this.saveAdapter.hasFlag("hint_north_wall")) {
      this._findEgg("found_back_room");
    }

    if (npc.id) recordDex(this.session, "staff", npc.id);

    this.canMove = true;
    this.onHudUpdate?.();
  }

  /** Pokémon-style pixel wipe into an encounter, with the BGM ducked. */
  _encounterWipe() {
    const cam = this.cameras.main;
    const cell = 24;
    const cols = Math.ceil((MAP_WIDTH * TILE_SIZE) / cell);
    const rows = Math.ceil((MAP_HEIGHT * TILE_SIZE) / cell);
    const squares = [];
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        const rect = this.add.rectangle(
          col * cell + cell / 2, row * cell + cell / 2, cell, cell, 0x0a0812, 1
        ).setDepth(150).setAlpha(0);
        squares.push({ rect, delay: (col + row) * 6 });
      }
    }
    cam.flash(120, 232, 197, 71);
    for (const { rect, delay } of squares) {
      this.tweens.add({ targets: rect, alpha: 1, duration: 90, delay });
    }
    return () => {
      for (const { rect, delay } of squares) {
        this.tweens.add({
          targets: rect,
          alpha: 0,
          duration: 110,
          delay: delay / 2,
          onComplete: () => rect.destroy(),
        });
      }
    };
  }

  async _runEncounter(encounterId, npc, dealerProfile = null) {
    const clearWipe = this._encounterWipe();
    this.canMove = false;
    this.audio?.sfx?.("click");
    this.audio?.duck?.();
    if (dealerProfile?.id) recordDex(this.session, "staff", dealerProfile.id);
    if (npc?.id) recordDex(this.session, "staff", npc.id);

    // The scene keeps ticking (update() no-ops while an encounter is active)
    // so the wipe tweens can play out behind the overlay.
    await this.encounters.start(encounterId, {
      dealerName: npc?.name,
      dealerProfile: dealerProfile ?? null,
    });

    clearWipe();
    this.audio?.unduck?.();
    this.canMove = true;
    this._tickWorldCycle();
    this.questManager?.syncDerived?.();
    this.saveAdapter.persist();
    this.onHudUpdate?.();
  }

  _trackKonami(ev) {
    const code = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
    this._konami.push(ev.key);
    if (this._konami.length > code.length) this._konami.shift();
    if (this._konami.join(",") === code.join(",")) {
      this._findEgg("konami_mode");
      this.dialogue.showSystemMessage("Retro palette unlocked. The statue winks.");
      document.getElementById("game-shell")?.classList.add("konami-mode");
      this._konami = [];
    }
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

  _saveTimer = 0;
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
