import Phaser from "phaser";
import { OverworldScene } from "./scenes/GameScenes.js";
import { TitleScreen, renderHud } from "./scenes/TitleScreen.js";
import { DialogueManager } from "./systems/DialogueManager.js";
import { SaveAdapter, settleArchetypeChoice } from "./systems/SaveAdapter.js";
import { defaultAppearance } from "./systems/CharacterAppearance.js";
import {
  BlackjackOverlay,
  EncounterBridge,
  RouletteOverlay,
  HoldemOverlay,
  RhythmOverlay,
  VegasStripDriveOverlay,
} from "./systems/EncounterBridge.js";
import { TerminalHostOverlay } from "./systems/TerminalHostOverlay.js";
import { DiningOverlay } from "../../js/DiningOverlay.js";
import { BarOverlay } from "../../js/BarOverlay.js";
import { PoolComplexOverlay } from "../../js/PoolComplexOverlay.js";
import { BalconySmokeOverlay } from "../../js/BalconySmokeOverlay.js";
import { QuestManager } from "./systems/QuestManager.js";
import { MenuOverlay } from "./systems/MenuOverlay.js";
import { loadEggRegistry, syncEggsFromFlags, discoverEgg, eggForFlag } from "./systems/EasterEggs.js";
import { RPG_ITEMS, giveItem } from "./systems/Inventory.js";
import { audioManager } from "./systems/AudioManager.js";
import {
  installWorld, DEFAULT_MAP_ID,
} from "./systems/MapData.js";
import { loadWorld } from "./systems/MapLoader.js";
import { TouchControls, prefersTouchControls } from "./systems/TouchControls.js";
import { RewardsPhone } from "../../js/RewardsPhone.js";
import { syncRewardsFlags } from "../../js/rewards.js";
import { enterZone, ensurePoolComplex } from "../../js/pool-complex.js";
import { startCasinoClock } from "../../js/casino-time.js";
import { syncContactIntros } from "../../js/phone-contacts.js";
import { recordConsumption, applyIntoxicationEffects } from "../../js/intoxication-effects.js";
import { parseLaunchChips } from "../../js/chip-limits.js";

let game = null;
let session = null;
let saveAdapter = null;
let rewardsPhone = null;
let questManager = null;
let encounters = null;
let terminalHost = null;
let menu = null;
let touchPad = null;

const hudRoot = document.getElementById("hud");
const rewardsRoot = document.getElementById("rewards-phone");
const dialogueRoot = document.getElementById("dialogue-overlay");
const titleRoot = document.getElementById("title-overlay");

const POOL_FLAG_ZONES = {
  pool_wave_pool: "wave_pool",
  pool_shark_reef: "shark_reef",
  pool_beach_rave: "beach_rave",
};

const dialogue = new DialogueManager(dialogueRoot, {
  onItem: (itemId) => {
    if (!session || !giveItem(session, itemId)) return;
    audioManager.sfx("secret");
    dialogue.showSystemMessage(`Got ${RPG_ITEMS[itemId]?.label ?? itemId}. Check your Bag (Esc).`);
    persistAll();
  },
  onFlag: (flag) => {
    saveAdapter?.setFlag(flag);
    if (session) {
      const egg = eggForFlag(flag);
      const found = egg ? discoverEgg(session, egg.id) : null;
      if (found) {
        audioManager.sfx("secret");
        dialogue.showSystemMessage(`Secret found — ${found.label}`);
        questManager?.syncDerived?.();
      }
    }
    if (POOL_FLAG_ZONES[flag] && session) {
      ensurePoolComplex(session);
      enterZone(session, POOL_FLAG_ZONES[flag]);
      saveAdapter?.persist();
    }
    if (flag === "redeemed_welcome_drink" && rewardsPhone) {
      const r = rewardsPhone.tracker.ensureRewards();
      if (!r.redeemedComps.includes("welcome_drink")) {
        r.redeemedComps.push("welcome_drink");
        if (saveAdapter?.rpg?.flags) delete saveAdapter.rpg.flags.has_welcome_drink_comp;
      }
      if (session) recordConsumption(session, "welcome_cocktail", { source: "rpg_bar" });
    }
    saveAdapter?.persist();
    rewardsPhone?.sync();
    if (session) applyIntoxicationEffects(session);
  },
});

function persistAll() {
  if (!session) return;
  rewardsPhone?.tracker.syncFromWallet();
  syncRewardsFlags(session);
  saveAdapter?.persist();
}

window.addEventListener("mandalay:intoxication-settled", () => {
  persistAll();
});

function closeHooks() {
  return {
    onClose: () => {
      persistAll();
      renderHud(hudRoot, saveAdapter, questManager);
      rewardsPhone?.sync();
    },
    // Leaving a pit game down can earn the same comp the web terminal pays.
    onPitBossComp: (comp) => {
      dialogue.showSystemMessage?.(comp.line, { speaker: "Pit Boss", durationMs: 3200 });
      rewardsPhone?.tracker.pushNotification("Pit Boss", comp.line);
    },
  };
}

/*
 * index.html preloads maps/index.json and dialogues.json at parse time. Kick
 * off the real fetches at boot (memoized) so the preloads are consumed while
 * the title plays instead of warning "preloaded but not used", and the
 * overworld starts without waiting on the network. A failed load resets the
 * memo so the next "Start" retries.
 */
let dialoguesPromise = null;
function loadDialogues() {
  if (!dialoguesPromise) {
    dialoguesPromise = fetch("js/data/dialogues.json").then((res) => {
      if (!res.ok) throw new Error("Failed to load dialogues");
      return res.json();
    });
    dialoguesPromise.catch(() => { dialoguesPromise = null; });
  }
  return dialoguesPromise;
}

let worldPromise = null;
function loadWorldOnce() {
  if (!worldPromise) {
    worldPromise = loadWorld();
    worldPromise.then((world) => { if (!world) worldPromise = null; });
  }
  return worldPromise;
}

async function loadJson(path, fallback) {
  try {
    const res = await fetch(path);
    if (!res.ok) return fallback;
    return await res.json();
  } catch {
    return fallback;
  }
}

async function startOverworld(activeSession) {
  session = activeSession;
  saveAdapter = new SaveAdapter(session);
  const rpg = saveAdapter.rpg;
  if (!rpg.archetype) rpg.archetype = rpg.playerSprite || "weekend_warrior";
  settleArchetypeChoice(rpg);
  if (!rpg.appearance) rpg.appearance = defaultAppearance(rpg.archetype);
  if (rpg.worldTime == null) rpg.worldTime = 720;
  if (!rpg.reputation) rpg.reputation = { whales: 0, staff: 0, tourists: 0 };

  if (session.slotId != null) startCasinoClock();
  syncContactIntros(session);
  dialogue.setFlags(rpg.flags ?? {});

  const [dialogues, triggers, questDefs, eggDefs, world] = await Promise.all([
    loadDialogues(),
    loadJson("js/data/triggers.json", []),
    loadJson("js/data/quests.json", null),
    loadJson("js/data/easter_eggs.json", null),
    loadWorldOnce(),
  ]);
  const knownMaps = new Set(installWorld(world));
  // A save can point at a map id that a later world revision dropped.
  if (!knownMaps.has(rpg.mapId)) {
    rpg.mapId = DEFAULT_MAP_ID;
    rpg.x = null;
    rpg.y = null;
  }
  loadEggRegistry(eggDefs);
  syncEggsFromFlags(session);

  questManager = new QuestManager(session, {
    onUpdate: () => {
      persistAll();
      renderHud(hudRoot, saveAdapter, questManager);
    },
    onComplete: (id, def) => {
      audioManager.sfx("win");
      if (def?.rewardItem) giveItem(session, def.rewardItem);
      dialogue.showSystemMessage?.(
        `Quest complete — ${def?.label ?? id}${def?.reward ? ` · ${def.reward}` : ""}`,
        { speaker: "Trainer Card", durationMs: 3200 },
      );
    },
  });
  questManager.loadRegistry(questDefs);
  dialogue.setQuestManager?.(questManager);

  rewardsPhone = new RewardsPhone(rewardsRoot, session, {
    onPersist: () => persistAll(),
  });
  rewardsPhone.sync();
  applyIntoxicationEffects(session);

  const hooks = closeHooks();
  const shake = () => {
    game?.scene?.getScene("OverworldScene")?.cameras?.main?.shake(200, 0.01);
    audioManager.sfx("win");
  };

  const overlays = {
    blackjack: new BlackjackOverlay(document.getElementById("blackjack-overlay"), session, {
      ...hooks,
      onNatural21: shake,
    }),
    roulette: new RouletteOverlay(document.getElementById("roulette-overlay"), session, hooks),
    holdem: new HoldemOverlay(document.getElementById("holdem-overlay"), session, hooks),
    rhythm: new RhythmOverlay(document.getElementById("rhythm-overlay"), session, hooks),
    vegas_strip_drive: new VegasStripDriveOverlay(
      document.getElementById("vegas-strip-drive-overlay"), session, hooks,
    ),
  };

  const diningOverlay = new DiningOverlay(document.getElementById("dining-overlay"), {
    onPersist: () => persistAll(),
    onStatus: (msg) => console.info("[dining]", msg),
  });
  diningOverlay.setSession(session);

  const barOverlay = new BarOverlay(document.getElementById("bar-overlay"), {
    onPersist: () => persistAll(),
    onStatus: (msg) => console.info("[bar]", msg),
  });
  barOverlay.setSession(session);

  const poolOverlay = new PoolComplexOverlay(document.getElementById("pool-overlay"), {
    onPersist: () => persistAll(),
    onStatus: (msg) => console.info("[pool]", msg),
    barOverlay,
  });
  poolOverlay.setSession(session);

  const balconySmokeOverlay = new BalconySmokeOverlay(document.getElementById("balcony-smoke-overlay"), {
    onPersist: () => persistAll(),
    onStatus: (msg) => console.info("[balcony]", msg),
    onIntoxChange: () => applyIntoxicationEffects(session),
  });
  balconySmokeOverlay.setSession(session);

  terminalHost = new TerminalHostOverlay(document.getElementById("terminal-overlay"), session, {
    ...hooks,
    onPersist: () => persistAll(),
    rewardsPhone,
    diningOverlay,
    barOverlay,
    poolOverlay,
    balconySmokeOverlay,
  });

  encounters = new EncounterBridge({
    session,
    overlays,
    terminalHost,
    diningOverlay,
    barOverlay,
    poolOverlay,
    onPersist: () => persistAll(),
    questManager,
    onEncounterEnd: (encounterId, result) => {
      if (result?.net >= 500) shake();
    },
  });

  menu = new MenuOverlay(document.getElementById("menu-overlay"), session, {
    saveAdapter,
    questManager,
    terminalHost,
    rewardsPhone,
    audio: audioManager,
    onPersist: () => persistAll(),
    onClose: () => {
      renderHud(hudRoot, saveAdapter, questManager);
      game?.scene?.getScene("OverworldScene")?.resumeFromMenu?.();
    },
    onTextSpeed: (speed) => dialogue.setTextSpeed?.(speed),
    onAppearanceChange: () => {
      game?.scene?.getScene("OverworldScene")?.refreshPlayerAppearance?.();
    },
    onExit: () => {
      const url = session.slotId != null ? `../index.html?slot=${session.slotId}` : "../index.html?guest=1";
      window.location.href = url;
    },
  });
  audioManager.setMuted?.(Boolean(saveAdapter.rpg.options?.muted));
  dialogue.setTextSpeed?.(saveAdapter.rpg.options?.textSpeed ?? "normal");

  renderHud(hudRoot, saveAdapter, questManager);
  dialogue.load(dialogues);

  if (game) {
    game.destroy(true);
    game = null;
  }

  game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: "phaser-root",
    backgroundColor: "#0a0812",
    pixelArt: true,
    input: {
      activePointers: 2,
      touch: { capture: true },
      keyboard: {
        capture: [
          "W", "A", "S", "D",
          "UP", "DOWN", "LEFT", "RIGHT",
          "SHIFT", "SPACE", "ENTER", "E",
        ],
      },
    },
    physics: {
      default: "arcade",
      arcade: { gravity: { y: 0 }, debug: false },
    },
    // Our AudioManager owns BGM/SFX; skip Phaser's own WebAudio manager so boot
    // does not build (or block on) a second AudioContext before any gesture.
    audio: { noAudio: true },
    // RESIZE, not FIT: the world is square and phones are not, so FIT letterboxed
    // the game into a band. The canvas takes the whole shell and the camera
    // decides how much of the property fits (see OverworldScene._fitCamera).
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
      width: "100%",
      height: "100%",
    },
    scene: [OverworldScene],
  });
  // Debug/test hook for movement and encounter verification
  window.__rpgGame = game;
  window.__rpg = {
    get scene() { return game?.scene?.getScene("OverworldScene") ?? null; },
    session,
    saveAdapter,
    encounters,
    terminalHost,
    questManager,
    dialogue,
    get menu() { return menu; },
    get rewardsPhone() { return rewardsPhone; },
  };

  touchPad = mountTouchControls();

  game.scene.start("OverworldScene", {
    session,
    saveAdapter,
    dialogue,
    encounters,
    dialogues,
    triggers,
    questManager,
    audio: audioManager,
    touchPad,
    onOpenMenu: (page) => menu?.open(page),
    isMenuOpen: () => Boolean(menu?.isActive() || rewardsPhone?.isOpen()),
    onMapBanner: (label, phaseLabel) => showMapBanner(label, phaseLabel),
    // The scene has already recorded the egg (and played its sfx) before
    // calling this; here we only save, redraw and re-derive the egg quest.
    onEgg: () => {
      persistAll();
      renderHud(hudRoot, saveAdapter, questManager);
      questManager?.syncDerived?.();
    },
    onHudUpdate: () => {
      renderHud(hudRoot, saveAdapter, questManager);
      rewardsPhone?.sync();
    },
  });
}

/**
 * Give phones a d-pad, a talk button and a menu button. Desktop players have
 * the keyboard, so the pad never appears for them.
 */
function mountTouchControls() {
  const root = document.getElementById("touch-pad");
  if (!root || !prefersTouchControls()) return null;
  if (touchPad) touchPad.destroy();
  root.hidden = false;
  document.body.classList.add("has-touch-pad");
  return new TouchControls(root, {
    onInteract: () => game?.scene?.getScene("OverworldScene")?.touchInteract?.(),
    onMenu: () => menu?.open(),
  });
}

let mapBannerTimer = null;

/** Pokémon-style room placard on every map transition. */
function showMapBanner(label, phaseLabel) {
  const root = document.getElementById("map-banner");
  if (!root) return;
  root.innerHTML = `<strong>${label}</strong>${phaseLabel ? `<span>${phaseLabel}</span>` : ""}`;
  root.hidden = false;
  root.classList.remove("map-banner--out");
  // Restart the CSS animation on back-to-back transitions.
  void root.offsetWidth;
  root.classList.add("map-banner--in");
  clearTimeout(mapBannerTimer);
  mapBannerTimer = setTimeout(() => {
    root.classList.remove("map-banner--in");
    root.classList.add("map-banner--out");
    mapBannerTimer = setTimeout(() => { root.hidden = true; }, 400);
  }, 2200);
}

let title = null;
try {
  if (!titleRoot) throw new Error("Missing #title-overlay — RPG shell failed to render");
  title = new TitleScreen(titleRoot, (s) => {
    audioManager.unlock();
    audioManager.playBgm("lobby");
    startOverworld(s).catch((err) => {
      console.error(err);
      title?.showMenu(err?.message || "Could not start the overworld.");
      alert(`Could not start game: ${err.message}`);
    });
  }, parseRpgLaunchParams());
  title.show();
  loadDialogues().catch(() => {});
  loadWorldOnce();
} catch (err) {
  console.error(err);
  const bootErr = document.getElementById("title-boot-error");
  if (bootErr) {
    bootErr.hidden = false;
    bootErr.textContent = err?.message || "Could not load Pixel RPG.";
  } else {
    alert(`Could not load Pixel RPG: ${err.message}`);
  }
}

function parseRpgLaunchParams() {
  const params = new URLSearchParams(window.location.search);
  const slotRaw = params.get("slot");
  const slotId = slotRaw ? parseInt(slotRaw, 10) : null;
  const chipsRaw = params.get("chips");
  return {
    launchSlotId: slotId >= 1 && slotId <= 5 ? slotId : null,
    launchGuest: params.get("guest") === "1",
    launchArchetype: params.get("archetype"),
    launchChips: chipsRaw ? parseLaunchChips(chipsRaw, null) : null,
    skipIntro: params.get("skipIntro") === "1" || Boolean(params.get("archetype")),
  };
}

// pagehide fires where beforeunload does not (iOS Safari, bfcache), and a
// backgrounded tab may never come back, so save on both.
window.addEventListener("beforeunload", () => {
  persistAll();
});
window.addEventListener("pagehide", () => {
  persistAll();
});
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") persistAll();
});

document.addEventListener("keydown", (e) => {
  // Keep arrow keys / space from scrolling the page while playing
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
    if (titleRoot.hidden !== false) e.preventDefault();
  }
  if (e.key === "p" || e.key === "P") {
    if (titleRoot.hidden === false) return;
    if (dialogue.isActive?.()) return;
    if (encounters?.isAnyActive?.()) return;
    rewardsPhone?.toggle();
    e.preventDefault();
  }
});
