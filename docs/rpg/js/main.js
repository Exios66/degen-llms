import { OverworldScene } from "./scenes/GameScenes.js";
import { TitleScreen } from "./scenes/TitleScreen.js";
import { renderHud } from "./systems/WalkHud.js";
import { DialogueManager } from "./systems/DialogueManager.js";
import { SaveAdapter, settleArchetypeChoice } from "./systems/SaveAdapter.js";
import { defaultAppearance } from "./systems/CharacterAppearance.js";
import {
  EncounterBridge,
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
import { RoomCard } from "./systems/RoomCard.js";
import { loadEggRegistry, syncEggsFromFlags, discoverEgg, eggForFlag } from "./systems/EasterEggs.js";
import { RPG_ITEMS, giveItem } from "./systems/Inventory.js";
import { startGamepad } from "../../js/gamepad.js";
import { applySettings } from "../../js/settings.js";
import { onAchievement, track } from "../../js/achievements.js";
import { announceAward, modalOpen, toast } from "../../js/ui/dialogs.js";
import { rewardText } from "./systems/QuestManager.js";
import { audioManager } from "./systems/AudioManager.js";
import {
  installWorld, DEFAULT_MAP_ID,
} from "./systems/MapData.js";
import { loadWorld } from "./systems/MapLoader.js";
import { webglAvailable } from "../../js/gfx/webgl.js";
import { TouchControls, prefersTouchControls } from "./systems/TouchControls.js";
import { oneTapOnce } from "./systems/OneTap.js";
import { atThisHour } from "./systems/HourWords.js";
import { withRoomNumber } from "./systems/RoomNumber.js";
import { watchOverlayFocus } from "./systems/OverlayFocus.js";
import { RewardsPhone } from "../../js/RewardsPhone.js";
import { syncRewardsFlags } from "../../js/rewards.js";
import { applyPromotedTierRoomUpgrade } from "../../js/hotel.js";
import { enterZone, ensurePoolComplex } from "../../js/pool-complex.js";
import { startCasinoClock } from "../../js/casino-time.js";
import { syncContactIntros } from "../../js/phone-contacts.js";
import { recordConsumption, applyIntoxicationEffects } from "../../js/intoxication-effects.js";
import { parseLaunchChips } from "../../js/chip-limits.js";
import { takeWords } from "../../js/while-away.js";

/** @type {OverworldScene | null} */
let overworld = null;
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
const roomCard = new RoomCard(document.getElementById("map-banner"), (text) => (session ? withRoomNumber(text, session) : text));

const POOL_FLAG_ZONES = {
  pool_wave_pool: "wave_pool",
  pool_shark_reef: "shark_reef",
  pool_beach_rave: "beach_rave",
};

const dialogue = new DialogueManager(dialogueRoot, {
  words: (text) => (session ? withRoomNumber(atThisHour(text, overworld?.dayPhase?.id), session) : text),
  onItem: (itemId) => {
    if (!session || !giveItem(session, itemId)) return;
    audioManager.sfx("secret");
    dialogue.showSystemMessage(`Got ${RPG_ITEMS[itemId]?.label ?? itemId}. It is in your bag.`);
    persistAll();
  },
  onFlag: (flag) => {
    saveAdapter?.setFlag(flag);
    if (session) {
      const egg = eggForFlag(flag);
      const found = egg ? discoverEgg(session, egg.id) : null;
      if (found) {
        audioManager.sfx("secret");
        dialogue.showSystemMessage(`You found a secret: ${found.label}`);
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

/** Redraw the status bar and point the door labels at the current goal. */
function drawHud() {
  if (!saveAdapter) return;
  const next = renderHud(hudRoot, saveAdapter, questManager, {
    onMap: () => openWalkMenu("map"),
    onMenu: () => openWalkMenu(),
    onPhoto: () => overworld?.openPhoto(),
  });
  if (overworld) overworld.guideRoom = next;
  menu?.refreshClock();
}

function openWalkMenu(page) {
  if (menu && overworld && !overworld._blocked()) menu.open(page);
}

function closeHooks() {
  return {
    onClose: () => {
      persistAll();
      drawHud();
      rewardsPhone?.sync();
    },
    // Leaving a pit game down can earn the same comp the casino pays.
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
    worldPromise.catch(() => { worldPromise = null; });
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
      drawHud();
    },
    onComplete: (id, def) => {
      if (def?.rewardItem) giveItem(session, def.rewardItem);
      const reward = rewardText(def);
      toast({ title: `Quest finished: ${def?.label ?? id}`, text: reward ? `You earned ${reward}.` : "", icon: "star", sound: "bigWin", ms: 6000 });
      track("quest", { id });
    },
    onStart: (id, def) => {
      toast({ title: `New quest: ${def?.label ?? id}`, text: def?.steps?.[0]?.text ?? def?.hint ?? "", icon: "star", sound: "phone", ms: 6000 });
    },
  });
  questManager.loadRegistry(questDefs);
  dialogue.setQuestManager?.(questManager);

  rewardsPhone = new RewardsPhone(rewardsRoot, session, {
    onPersist: () => persistAll(),
    onTierPromoted: (tierId) => {
      track("tier", { tier: tierId });
      const result = applyPromotedTierRoomUpgrade(session, tierId, rewardsPhone?.tracker);
      if (!result?.ok) return;
      rewardsPhone?.tracker.pushNotification("Room Upgraded", result.message);
      persistAll();
    },
  });
  rewardsPhone.sync();
  applyIntoxicationEffects(session);

  /** A venue that will not open has to say why; anything else shows inside the venue. */
  const refused = (message, kind) => { if (kind === "error" && message) dialogue.showSystemMessage(message, { durationMs: 4200 }); };
  const hooks = closeHooks();
  const shake = () => {
    overworld?.cameras.main.shake();
    audioManager.sfx("win");
  };

  const overlays = {
    rhythm: new RhythmOverlay(document.getElementById("rhythm-overlay"), session, hooks),
    vegas_strip_drive: new VegasStripDriveOverlay(
      document.getElementById("vegas-strip-drive-overlay"), session, hooks,
    ),
  };

  const diningOverlay = new DiningOverlay(document.getElementById("dining-overlay"), {
    onPersist: () => persistAll(),
    onStatus: refused,
  });
  diningOverlay.setSession(session);

  const barOverlay = new BarOverlay(document.getElementById("bar-overlay"), {
    onPersist: () => persistAll(),
    onStatus: refused,
  });
  barOverlay.setSession(session);

  const poolOverlay = new PoolComplexOverlay(document.getElementById("pool-overlay"), {
    onPersist: () => persistAll(),
    barOverlay,
  });
  poolOverlay.setSession(session);

  const balconySmokeOverlay = new BalconySmokeOverlay(document.getElementById("balcony-smoke-overlay"), {
    onPersist: () => persistAll(),
    onStatus: refused,
    onIntoxChange: () => applyIntoxicationEffects(session),
  });
  balconySmokeOverlay.setSession(session);

  watchOverlayFocus();
  terminalHost = new TerminalHostOverlay(document.getElementById("terminal-overlay"), session, {
    ...hooks,
    onPersist: () => persistAll(),
    rewardsPhone,
    diningOverlay,
    barOverlay,
    poolOverlay,
    balconySmokeOverlay,
    isCovered: () => [diningOverlay, barOverlay, poolOverlay, balconySmokeOverlay].some((o) => o.active) || rewardsPhone.isOpen(),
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
      drawHud();
      overworld?.resumeFromMenu?.();
    },
    onTravel: (mapId) => overworld?.travelTo(mapId),
    onPhoto: () => overworld?.openPhoto(),
    npcName: (npc) => overworld?.npcName(npc) ?? npc.name,
    onTextSpeed: (speed) => dialogue.setTextSpeed?.(speed),
    onAppearanceChange: () => {
      overworld?.refreshPlayerAppearance?.();
    },
    onExit: () => {
      const url = session.slotId != null ? `../index.html?slot=${session.slotId}` : "../index.html?guest=1&carry=1";
      window.location.href = url;
    },
  });
  dialogue.setTextSpeed?.(saveAdapter.rpg.options?.textSpeed ?? "normal");

  drawHud();
  dialogue.load(dialogues);

  overworld?.destroy();
  overworld = null;
  // Debug/test hook for movement and encounter verification
  window.__rpg = {
    get scene() { return overworld; },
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

  const root = document.getElementById("phaser-root");
  root.replaceChildren();
  // Machines without WebGL get a drawn floor plan; everything else still works.
  const View = webglAvailable()
    ? (await import("./world3d/View3D.js")).View3D
    : (await import("./world3d/FlatView.js")).FlatView;
  overworld = await OverworldScene.create(root, View, {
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
    isMenuOpen: () => Boolean(menu?.isActive() || rewardsPhone?.isOpen() || modalOpen()),
    onMapBanner: (room) => roomCard.show(room),
    // The scene has already recorded the egg (and played its sfx) before
    // calling this; here we only save, redraw and re-derive the egg quest.
    onEgg: (id) => {
      track("egg", { id });
      persistAll();
      drawHud();
      questManager?.syncDerived?.();
    },
    onHudUpdate: () => {
      drawHud();
      rewardsPhone?.sync();
    },
  });
  tellWhileAway();
}

/** Bets that were settled after the page closed: say so once the player can read it. */
function tellWhileAway() {
  const lines = takeWords(session);
  if (!lines.length) return;
  for (const line of lines) toast({ title: "While you were away", text: line, icon: "chip", ms: 12000 });
  persistAll();
  drawHud();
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
    onInteract: () => overworld?.touchInteract?.(),
    onMenu: () => openWalkMenu(),
  });
}

oneTapOnce();
applySettings();
audioManager.arm();
audioManager.playTitle();
onAchievement(announceAward);
startGamepad({
  isWalking: () => Boolean(overworld) && titleRoot.hidden && !overworld._blocked(),
  onWalk: (vector) => { if (overworld) overworld.padVector = vector; },
  onButton: (name) => {
    if (overworld?.photo.active) {
      // A, B and the d-pad work the controls; the right stick and triggers move the camera.
      if (name === "x") overworld.photo.take();
      else if (name === "y") overworld.photo.toggleControls();
      else return false;
      return true;
    }
    if (!overworld || overworld._blocked()) return false;
    if (name === "a") overworld.touchInteract();
    else if (name === "start" || name === "b") menu?.open();
    else if (name === "y") menu?.open("map");
    else if (name === "x") rewardsPhone?.toggle();
    else return false;
    return true;
  },
});

let title = null;
try {
  if (!titleRoot) throw new Error("Missing #title-overlay: RPG shell failed to render");
  title = new TitleScreen(titleRoot, (s) => {
    startOverworld(s).catch((err) => {
      console.error(err);
      title?.showMenu("The resort could not be loaded. Check your connection and try again.");
    });
  }, parseRpgLaunchParams());
  title.show();
  loadDialogues().catch(() => {});
  loadWorldOnce().catch(() => {});
} catch (err) {
  console.error(err);
  const bootErr = document.getElementById("title-boot-error");
  if (bootErr) {
    bootErr.hidden = false;
    bootErr.textContent = err?.message || "Could not load the resort.";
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
    carryGuest: params.get("carry") === "1",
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

// The pool, a bar, a table for two, the balcony and every cabinet fill the page, so the room behind them is not drawn.
// Its clock goes on: night still falls, and what the front desk has to say waits until it can be read.
let restClock = 0;
document.addEventListener("page-cover", ({ detail: covered }) => {
  if (!overworld) return;
  clearInterval(restClock);
  dialogue.hold(covered);
  if (!covered) { overworld.view.start(); return; }
  touchPad?.setActive(false);
  overworld.view.flash(0);
  overworld.view.stop();
  restClock = setInterval(() => overworld?._tickWorldCycle(), 4000);
});

document.addEventListener("keydown", (e) => {
  // Keep arrow keys / space from scrolling the page while playing
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
    if (titleRoot.hidden !== false) e.preventDefault();
  }
  if ((e.key === "p" || e.key === "P") && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName ?? "")) return;
    // P always puts the phone away. It comes out only when nothing else has the player: a passing notice does not.
    if (rewardsPhone?.isOpen()) rewardsPhone.close();
    else if (overworld && !overworld._blocked()) rewardsPhone?.open();
    else return;
    e.preventDefault();
  }
});
