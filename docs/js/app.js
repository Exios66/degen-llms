import { teardownHostedView } from "./activity-teardown.js";
import {
  CASINO_NAME, FLOOR_ORDER, saveSlot, loadSlot, createGuestSession, keepGuestVisit, loadGuestVisit, PlayerSession,
} from "./core.js";
import { startCasinoClock, stopCasinoClock } from "./casino-time.js";
import { parseLaunchChips } from "./chip-limits.js";
import { onActivityVisit, syncContactIntros, onSessionSwing } from "./phone-contacts.js";
import { applyIntoxicationEffects } from "./intoxication-effects.js";
import { maybePitBossTopUp } from "./rewards-perks.js";
import { SportsbookState } from "./sportsbook.js";
import { TradingDeskState } from "./tradingDesk.js";
import { Action } from "./blackjack/game.js";
import { loadBundledHorseNames } from "./horse_racing.js";
import { RewardsPhone } from "./RewardsPhone.js";
import { buildHotelRenderers } from "./hotel-ui.js";
import { buildStripLimoRenderers } from "./strip-limo-ui.js";
import { applyDestinationTheme, ensureStripTravel } from "./strip-destinations.js";
import { buildPoolRenderers } from "./pool-complex-ui.js";
import { buildAmenitiesRenderers } from "./casino-amenities-ui.js";
import { ensureHotel, applyPromotedTierRoomUpgrade } from "./hotel.js";
import { createShell, createRuntime, createViewStack } from "./ui/shell.js";
import { buildStakesRenderers } from "./ui/stakes-ui.js";
import { buildSlotsRenderers } from "./ui/slots-renderers.js";
import { buildTableRenderers } from "./ui/table-renderers.js";
import { buildCrapsRenderers } from "./ui/craps-renderers.js";
import { buildLotteryRenderers } from "./ui/lottery-renderers.js";
import { buildSportsbookRenderers } from "./ui/sportsbook-renderers.js";
import { buildTradingDeskRenderers } from "./ui/trading-desk-renderers.js";
import { buildArcadeRenderers } from "./ui/arcade-renderers.js";
import { ArcadeCabinetOverlay } from "./arcade/ArcadeCabinetOverlay.js";
import { DiningOverlay } from "./DiningOverlay.js";
import { BarOverlay } from "./BarOverlay.js";
import { PoolComplexOverlay } from "./PoolComplexOverlay.js";
import { BalconySmokeOverlay } from "./BalconySmokeOverlay.js";
import { buildRacingRenderers } from "./ui/racing-renderers.js";
import { buildVenueRenderers } from "./ui/venue-renderers.js";
import { buildGentlemansClubRenderers } from "./ui/gentlemans-club-renderers.js";
import { buildCashierRenderers } from "./ui/cashier-renderers.js";
import { buildMetaRenderers } from "./ui/meta-renderers.js";
import { buildGuideRenderers } from "./ui/guide-renderers.js";
import { buildHomeRenderers } from "./ui/home-renderers.js";
import { buildOddsRenderers } from "./ui/odds-room.js";
import { startGamepad } from "./gamepad.js";
import { menuButtonForKey } from "./ui/menu-keys.js";
import { createHud } from "./ui/hud.js";
import { openSystemMenu } from "./ui/system-menu.js";
import { announceAward, modalOpen, toast } from "./ui/dialogs.js";
import { setPlace } from "./ui/venue-art.js";
import { onAchievement, track } from "./achievements.js";
import { applySettings } from "./settings.js";
import { armSound, sfx } from "./sound.js";
import { takeWords } from "./while-away.js";
import { getWorldCycleState } from "./world-cycle.js";

const META_VIEWS = new Set(["title-intro", "save-picker", "save-create", "save-delete", "casino-guide"]);

/** A bare `?view=` link (no guest/slot) waits here until a visit starts. */
let pendingDeepView = null;

const app = document.getElementById("app");

let session = new PlayerSession();
const hud = createHud(document.getElementById("hud"), {
  onHome: () => goHome(),
  onBank: () => { if (viewStack.at(-1)?.name !== "bank-account") pushView("bank-account"); },
  onTier: () => rewardsPhone?.toggle(),
  onMenu: (tab) => openMenu(tab),
});
let rewardsPhone = null;
let arcadeOverlay = null;
let diningOverlay = null;
let barOverlay = null;
let poolOverlay = null;
let balconySmokeOverlay = null;
let casinoTimeTicker = null;
let lastSaveOk = true;

const runtime = createRuntime({
  sportsbook: new SportsbookState(),
  tradingDesk: new TradingDeskState(),
});

/** Context handed to every shared renderer factory. */
const ctx = {
  get session() { return session; },
  set session(next) { session = next; },
  get rewardsPhone() { return rewardsPhone; },
  get arcadeOverlay() { return arcadeOverlay; },
  get diningOverlay() { return diningOverlay; },
  get barOverlay() { return barOverlay; },
  get poolOverlay() { return poolOverlay; },
  get balconySmokeOverlay() { return balconySmokeOverlay; },
  runtime,
  persist,
  render,
  recordActivityVisit,
  recordActivityVisitOnce,
  clearActivityVisit,
  recordActivityResult,
  hasHud: true,
  enterCasino,
  returnToSavePicker,
  goHome,
  openMenu,
  openLibrary: () => { views.reset([{ name: "title-intro", data: {} }]); pushView("save-picker"); },
  forgetSession: () => { session = new PlayerSession(); },
  pendingView: () => pendingDeepView,
  /** Save right now. False when the browser refused. */
  saveNow: () => { persist(); return lastSaveOk; },
  /** Give a guest visit a slot of its own. */
  adoptSlot: (slotId) => {
    session.slotId = slotId;
    session.slotLabel = `Slot ${slotId}`;
    startCasinoClock();
    persist();
  },
};

const shell = createShell(ctx);
const { showStatus, addStatusNote, clearStatus, retireStatus } = shell;
Object.assign(ctx, shell);

const params = new URLSearchParams(window.location.search);
const skipTitle = ["skipIntro", "skipTitle"].some((key) => params.get(key) === "1");
const views = createViewStack({
  persist: () => persist(),
  render: () => render(),
  initial: [{ name: "title-intro", data: {} }, ...(skipTitle ? [{ name: "save-picker", data: {} }] : [])],
});
const viewStack = views.stack;
const { pushView, popView, goBack, navigateTo, popToView } = views;
Object.assign(ctx, { pushView, popView, goBack, navigateTo, popToView, viewStack });

function isInCasinoView() {
  return viewStack.some((v) => !META_VIEWS.has(v.name));
}

function startCasinoTimeTicker() {
  stopCasinoTimeTicker();
  casinoTimeTicker = window.setInterval(() => {
    if (!isInCasinoView()) return;
    hud.tick();
    if (isNight() !== shownNight) hearPlace();
  }, 15000);
}

function stopCasinoTimeTicker() {
  if (casinoTimeTicker != null) {
    window.clearInterval(casinoTimeTicker);
    casinoTimeTicker = null;
  }
}

function syncSportsbookToSession() {
  session.sportsbookData = runtime.sportsbook.toJSON();
  session.tradingDeskData = runtime.tradingDesk.toJSON();
}

function resetSportsbookFromSession() {
  runtime.sportsbook = SportsbookState.fromJSON(session.sportsbookData);
  runtime.tradingDesk = TradingDeskState.fromJSON(session.tradingDeskData);
}

function persist() {
  syncSportsbookToSession();
  rewardsPhone?.tracker.syncFromWallet();
  syncContactIntros(session);
  if (session.slotId != null) {
    const ok = saveSlot(session);
    if (!ok && lastSaveOk) toast({ title: "Not saved", text: "This browser's storage is full or blocked.", icon: "save", sound: "error", ms: 8000 });
    lastSaveOk = ok;
  } else {
    keepGuestVisit(session);
  }
  hud.sync(session);
}

function recordActivityVisit(activity) {
  session.recordVisit(activity);
  onActivityVisit(session, activity);
}

function recordActivityVisitOnce(activity) {
  runtime._visitRecorded ??= new Set();
  if (runtime._visitRecorded.has(activity)) return;
  runtime._visitRecorded.add(activity);
  recordActivityVisit(activity);
}

function clearActivityVisit(activity) {
  runtime._visitRecorded?.delete(activity);
}

function recordActivityResult(activity, net, bets = 1) {
  session.recordResult(activity, net, bets);
  onSessionSwing(session, activity, net);
  clearActivityVisit(activity);
  track("result", { activity, net, bets });
  track("balance", { chips: session.wallet.balance });
  // Leaving a pit game down is the loss-settlement moment the rewards-tier
  // pit-boss line promises a comp for.
  const comp = net < 0 ? maybePitBossTopUp(session, activity, -net) : null;
  if (comp) {
    addStatusNote(comp.line);
    rewardsPhone?.tracker.pushNotification("Pit Boss", comp.line);
  }
}

function mountRewardsPhone() {
  const root = document.getElementById("rewards-phone");
  if (!root) return;
  ensureHotel(session);
  rewardsPhone = new RewardsPhone(root, session, {
    onPersist: () => {
      persist();
      render();
    },
    onTierPromoted: (tierId) => {
      track("tier", { tier: tierId });
      const result = applyPromotedTierRoomUpgrade(session, tierId, rewardsPhone?.tracker);
      if (result?.ok) {
        rewardsPhone?.tracker.pushNotification("Room Upgraded", result.message);
        persist();
        render();
      }
    },
    onOpenStripTravel: () => {
      pushView("strip-limo");
      render();
    },
  });
  rewardsPhone.sync();
}

function mountArcadeOverlay() {
  const root = document.getElementById("arcade-overlay");
  if (!root) return;
  arcadeOverlay = new ArcadeCabinetOverlay(root, {
    onPersist: () => persist(),
    onStatus: (msg, kind) => showStatus(msg, kind),
    onPlayResult: ({ net }) => {
      runtime.arcade.sessionNet += net;
      runtime.arcade.plays += 1;
    },
    onClosed: () => render(),
  });
  arcadeOverlay.setSession(session);
}

function mountDiningOverlay() {
  const root = document.getElementById("dining-overlay");
  if (!root) return;
  diningOverlay = new DiningOverlay(root, {
    onPersist: () => persist(),
    onStatus: (msg, kind) => showStatus(msg, kind),
    onClosed: () => render(),
    onChipDelta: () => hud.sync(session),
  });
  diningOverlay.setSession(session);
}

function mountBarOverlay() {
  const root = document.getElementById("bar-overlay");
  if (!root) return;
  barOverlay = new BarOverlay(root, {
    onPersist: () => persist(),
    onStatus: (msg, kind) => showStatus(msg, kind),
    onClosed: () => render(),
    onChipDelta: () => hud.sync(session),
  });
  barOverlay.setSession(session);
}

const POOL_LAUNCH_ZONES = {
  "pool-complex": "hub",
  "pool-wave": "wave_pool",
  "pool-hot-tubs": "hot_tubs",
  "pool-cabanas": "cabanas",
  "pool-reef": "shark_reef",
  "pool-beach-club": "beach_club",
  "pool-rave": "beach_rave",
  "pool-events": "events",
};

function poolOverlayReturnView() {
  const name = viewStack.at(-1)?.name ?? "hub";
  if (name.startsWith("pool") || name.startsWith("hotel")) return "hotel-lobby";
  return null;
}

function handlePoolOverlayClosed() {
  const ret = poolOverlay?.returnView ?? poolOverlayReturnView();
  if (poolOverlay) poolOverlay.returnView = null;
  if (ret === "hotel-lobby") {
    ensureHotel(session);
    navigateTo("hotel-lobby");
    return;
  }
  render();
}

function mountPoolOverlay() {
  const root = document.getElementById("pool-overlay");
  if (!root) return null;
  poolOverlay = new PoolComplexOverlay(root, {
    onPersist: () => persist(),
    onStatus: (msg, kind) => showStatus(msg, kind),
    onClosed: () => handlePoolOverlayClosed(),
    get barOverlay() { return barOverlay; },
    onChipDelta: () => hud.sync(session),
  });
  poolOverlay.setSession(session);
  return poolOverlay;
}

/** Remount if the graphic beach deck was never attached (stale host / missing root race). */
function ensurePoolOverlay() {
  if (poolOverlay && typeof poolOverlay.open === "function") {
    poolOverlay.setSession(session);
    return poolOverlay;
  }
  return mountPoolOverlay();
}

/** Open the Mandalay Beach graphic overlay from any casino entry point. */
function openPoolComplexVisual(zoneId = "hub", opts = {}) {
  const overlay = ensurePoolOverlay();
  if (!overlay) {
    showStatus("The pool deck is still opening. Try again in a moment.", "error");
    return false;
  }
  overlay.setSession(session);
  overlay.returnView = opts.returnView ?? poolOverlayReturnView();
  const target = zoneId || "hub";
  // Avoid re-open/reset on every render() while the beach deck is already up.
  if (!overlay.active) overlay.open(target);
  else if (target !== "hub" && overlay.zoneId !== target) overlay.openZone(target);
  return true;
}

Object.assign(ctx, { ensurePoolOverlay, openPoolComplexVisual });

function mountBalconySmokeOverlay() {
  const root = document.getElementById("balcony-smoke-overlay");
  if (!root) return;
  balconySmokeOverlay = new BalconySmokeOverlay(root, {
    onPersist: () => persist(),
    onStatus: (msg, kind) => showStatus(msg, kind),
    onClosed: () => render(),
    onIntoxChange: () => applyIntoxicationEffects(session),
  });
  balconySmokeOverlay.setSession(session);
}

function enterCasino(nextSession) {
  session = nextSession;
  // A new sitting starts every table, machine, and counter from scratch; going
  // through createRuntime keeps this from drifting as buckets are added.
  runtime._visitRecorded?.clear();
  Object.assign(runtime, createRuntime());
  resetSportsbookFromSession();
  views.reset([{ name: "hub", data: {} }]);
  clearStatus();
  if (session.slotId != null) startCasinoClock();
  startCasinoTimeTicker();
  mountRewardsPhone();
  mountArcadeOverlay();
  mountDiningOverlay();
  mountBarOverlay();
  mountPoolOverlay();
  mountBalconySmokeOverlay();
  syncContactIntros(nextSession);
  applyIntoxicationEffects(session);
  render();
  const deepView = pendingDeepView;
  pendingDeepView = null;
  if (deepView) applyDeepView(deepView);
  tellWhileAway();
}

/** Bets that were settled after the page closed: say so on the first screen of the visit. */
function tellWhileAway() {
  const lines = takeWords(session);
  if (!lines.length) return;
  for (const line of lines) addStatusNote(line);
  persist();
  render();
}

/**
 * Settle every table still open in the stack, top first. A game can be sitting
 * under the bank or the leave screen, with the guest's chips on its felt.
 */
function leaveTables() {
  for (const { name } of [...viewStack].reverse()) teardownHostedView(ctx, name, { clearSlotsSpinTimers });
}

/** End the visit and go back to the title, or on to the save library to pick another. */
function returnToSavePicker({ library = true } = {}) {
  leaveTables();
  clearSlotsSpinTimers();
  runtime.marketTicker?.stop?.();
  runtime.marketTicker = null;
  persist();
  stopCasinoClock();
  stopCasinoTimeTicker();
  rewardsPhone?.destroy();
  rewardsPhone = null;
  closePlaces();
  runtime.sportsbook = new SportsbookState();
  runtime.tradingDesk = new TradingDeskState();
  runtime.blackjackGame = null;
  runtime.holdem = null;
  session = new PlayerSession();
  views.reset([{ name: "title-intro", data: {} }, ...(library ? [{ name: "save-picker", data: {} }] : [])]);
  clearStatus();
  render();
}

const hotelRenderers = buildHotelRenderers(ctx);
const stripLimoRenderers = buildStripLimoRenderers(ctx);
const poolRenderers = buildPoolRenderers(ctx);
const amenitiesRenderers = buildAmenitiesRenderers(ctx);
const stakesRenderers = buildStakesRenderers(ctx);
const { clearSlotsSpinTimers, ...slotsRenderers } = buildSlotsRenderers(ctx);
const { finishBlackjack, finishHoldem, startBlackjack, ...tableRenderers } = buildTableRenderers(ctx);
const sportsbookRenderers = buildSportsbookRenderers(ctx);
const tradingDeskRenderers = buildTradingDeskRenderers(ctx);
const arcadeRenderers = buildArcadeRenderers(ctx);
const racingRenderers = buildRacingRenderers(ctx);
const venueRenderers = buildVenueRenderers(ctx);
const gentlemansClubRenderers = buildGentlemansClubRenderers(ctx);
const cashierRenderers = buildCashierRenderers(ctx);
const metaRenderers = buildMetaRenderers(ctx);
const guideRenderers = buildGuideRenderers(ctx);
const crapsRenderers = buildCrapsRenderers(ctx);
const lotteryRenderers = buildLotteryRenderers(ctx);
const homeRenderers = buildHomeRenderers(ctx);

const RENDERERS = {
  ...homeRenderers,
  ...stakesRenderers,
  ...slotsRenderers,
  ...tableRenderers,
  ...crapsRenderers,
  ...lotteryRenderers,
  ...sportsbookRenderers,
  ...tradingDeskRenderers,
  ...arcadeRenderers,
  ...racingRenderers,
  ...venueRenderers,
  ...gentlemansClubRenderers,
  ...cashierRenderers,
  ...metaRenderers,
  ...buildOddsRenderers(ctx),
  ...guideRenderers,
  ...hotelRenderers,
  ...stripLimoRenderers,
  ...poolRenderers,
  ...amenitiesRenderers,
};

let shownView = null;
let shownNight = false;
let shownAt = 0;
let backGuard = false;
const OVERLAY_ROOT_IDS = ["arcade-overlay", "dining-overlay", "bar-overlay", "pool-overlay", "balcony-smoke-overlay"];

const LATE_NIGHT = 3;
const isNight = () => isInCasinoView() && getWorldCycleState(session).phase.id === LATE_NIGHT;

/** Show and sound the place on screen, as it is at this hour. */
function hearPlace() {
  shownNight = isNight();
  setPlace(shownView.name, shownView.data, shownNight);
}

/**
 * Put focus back where the player was after #app is rebuilt: the same button by
 * label, then by position. A new screen takes focus on its first choice.
 * Renders that happen while focus is elsewhere (timers, overlays) leave it alone.
 */
function captureAppFocus() {
  const active = document.activeElement;
  if (!(active instanceof HTMLElement) || !app.contains(active) || active.tagName !== "BUTTON") return null;
  return { view: shownView, index: [...app.querySelectorAll("button")].indexOf(active), label: active.textContent };
}

function restoreAppFocus(prev) {
  if (!prev) return;
  const buttons = [...app.querySelectorAll("button")].filter((b) => !b.disabled);
  const same = prev.view === viewStack.at(-1);
  const target = (same && (buttons.find((b) => b.textContent === prev.label) ?? buttons[prev.index]))
    || [...app.querySelectorAll("[data-first-focus]")].find((node) => !node.disabled && node.offsetParent)
    || app.querySelector(".menu-btn:not([disabled])")
    || buttons[0];
  target?.focus({ preventScroll: true });
}

function render() {
  ensureStripTravel(session);
  applyDestinationTheme(session);
  const current = viewStack.at(-1) ?? { name: "hub", data: {} };
  if (current !== shownView) retireStatus();
  const known = RENDERERS[current.name];
  const node = known ? known(current.data) : RENDERERS["not-found"]({ requestedView: current.name });
  // A screen may hand back the root it already has on the page; leave it alone.
  if (current !== shownView && shownView) shownView.scrollY = window.scrollY;
  if (app.firstElementChild !== node) {
    const focus = captureAppFocus();
    const old = app.firstElementChild;
    app.replaceChildren(node);
    old?.dispose?.();
    restoreAppFocus(focus);
  }
  if (current !== shownView) {
    app.className = `view-${current.name}`;
    void app.offsetWidth;
    app.classList.add("view-enter");
    window.scrollTo(0, current.scrollY ?? 0);
    shownView = current;
    shownAt = performance.now();
    hearPlace();
    nameTheTab(current);
  }
  hud.show(isInCasinoView());
  if (isInCasinoView()) hud.sync(session);
  for (const overlay of [diningOverlay, barOverlay, poolOverlay, arcadeOverlay, balconySmokeOverlay]) overlay?.setSession(session);
  armBackButton();
  window.__casinoReady = true;
}

/** The browser tab, history and screen readers read the screen's own heading. */
function nameTheTab(view) {
  const heading = view.name === "title-intro" ? null : app.querySelector("h1")?.textContent.trim();
  document.title = heading && heading !== CASINO_NAME ? `${heading} | ${CASINO_NAME}` : `${CASINO_NAME} | A Las Vegas resort game`;
}

/** The browser's Back button steps back one screen instead of leaving the site. */
function armBackButton() {
  if (backGuard || (viewStack.length < 2 && !overlayOwnsKeys())) return;
  window.history.pushState({ casino: true }, "");
  backGuard = true;
}

// A place, the phone or a dialog opened from the lobby is a step in, though the page under it stays the first one.
for (const type of ["page-cover", "step-in"]) document.addEventListener(type, armBackButton);

window.addEventListener("popstate", () => {
  backGuard = false;
  const dialog = document.querySelector("dialog.modal[open]");
  if (dialog) dialog.close();
  // A cabinet takes no made-up keys while it is played, so ask it: it pauses a run, and closes from anywhere else.
  else if (arcadeOverlay?.active) arcadeOverlay.shell.leave();
  // The phone and the full-screen venues handle Escape themselves.
  else if (overlayOwnsKeys()) document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  else stepBack();
  armBackButton();
});

/** Same path as the screen's own Back option, so live games settle first. */
function stepBack() {
  const button = menuButtonForKey(app, "Escape");
  if (button) { button.click(); return; }
  teardownHostedView(ctx, viewStack.at(-1)?.name, { clearSlotsSpinTimers });
  goBack();
}

function goHome() {
  if (!isInCasinoView()) { views.reset([{ name: "title-intro", data: {} }]); render(); return; }
  if (viewStack.at(-1)?.name === "hub") return;
  leaveTables();
  popToView("hub");
  if (viewStack.at(-1)?.name !== "hub") views.reset([{ name: "hub", data: {} }]);
  persist();
  render();
}

/** Close whatever fills the page, so that the screen asked for can be seen. */
function closePlaces() {
  for (const overlay of [balconySmokeOverlay, barOverlay, diningOverlay, poolOverlay, arcadeOverlay]) overlay?.close();
}

/** Go to a screen of the page from a menu that can be opened anywhere. */
function leaveFor(view) {
  if (rewardsPhone?.isOpen()) rewardsPhone.close();
  closePlaces();
  pushView(view);
}

function openMenu(tab = "options") {
  const actions = isInCasinoView() ? [
    { label: session.slotId != null ? "Save now" : "Save this visit", run: () => {
      if (session.slotId == null) leaveFor("save-guest");
      else toast(ctx.saveNow() ? { title: "Saved", text: session.slotLabel, icon: "save" } : { title: "Not saved", text: "Storage is full or blocked.", icon: "save" });
    } },
    { label: "Leave to the title", danger: true, run: () => leaveFor("leave") },
  ] : [];
  openSystemMenu({ tab, actions });
}

function applyDeepView(deepView) {
  if (!deepView) return;
  const params = new URLSearchParams(window.location.search);
  const poolZone = POOL_LAUNCH_ZONES[deepView];
  if (poolZone) {
    if (openPoolComplexVisual(poolZone, { returnView: "hotel-lobby" })) return;
    if (RENDERERS[deepView]) pushView(deepView);
    return;
  }
  if (!RENDERERS[deepView]) {
    // A mistyped or retired link gets the themed "wrong floor" screen
    // instead of silently landing on the hub.
    pushView("not-found", { requestedView: deepView });
    return;
  }
  // Data-backed views need their payload. The floor list defaults to the
  // first floor; a bare save-create deep link must not render a form for
  // "Slot undefined": that target slot is the payload, so land on the
  // picker where the flow starts.
  if (deepView === "floor") {
    const floor = params.get("floor") ?? "";
    pushView("floor", { floor: FLOOR_ORDER.includes(floor) ? floor : FLOOR_ORDER[0] });
    return;
  }
  if (deepView === "save-create") {
    pushView("save-picker");
    return;
  }
  pushView(deepView, {});
}

function applyLaunchParams() {
  const params = new URLSearchParams(window.location.search);
  // enterCasino() opens the requested ?view= once the visit exists.
  pendingDeepView = params.get("view") || null;
  if (params.get("guest") === "1") {
    const carried = params.get("carry") === "1" ? loadGuestVisit() : null;
    enterCasino(carried ?? createGuestSession({
      playerName: params.get("name") || "Guest",
      chips: parseLaunchChips(params.get("chips")),
    }));
    return true;
  }
  // A shared link like ?view=hotel-lobby (no guest/slot) has no visit yet:
  // keep the destination pending until the visitor picks a save or plays as
  // a guest. Save-library screens are already where that link starts.
  if (META_VIEWS.has(pendingDeepView)) pendingDeepView = null;
  const slotParam = params.get("slot");
  if (slotParam) {
    const slotId = parseInt(slotParam, 10);
    if (slotId >= 1 && slotId <= 5) {
      if (params.get("new") === "1") {
        pushView("save-create", { slotId });
        return true;
      }
      const loaded = loadSlot(slotId);
      if (loaded) {
        enterCasino(loaded);
        return true;
      }
      pushView("save-create", { slotId });
      return true;
    }
  }
  return false;
}

applySettings();
armSound();
startGamepad({ onButton: (name) => {
  // A run in a cabinet reads the pad itself: there Start pauses.
  if (name !== "start" || modalOpen() || arcadeOverlay?.shell?.runs) return false;
  openMenu();
  return true;
} });
onAchievement(announceAward);
document.addEventListener("click", (e) => {
  // The second half of a double click belongs to the screen that has just gone.
  if (e.detail > 1 && performance.now() - shownAt < 400) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  if (e.target instanceof Element && e.target.closest(".btn, .menu-btn:not(.venue-card)") && !e.target.closest("[data-quiet]")) sfx("click");
}, true);

window.addEventListener("beforeunload", () => {
  if (session.slotId != null) persist();
});

window.addEventListener("mandalay:intoxication-settled", persist);

if (!applyLaunchParams()) render();
loadBundledHorseNames();

function overlayOwnsKeys() {
  if (modalOpen()) return true;
  if (rewardsPhone?.isOpen()) return true;
  return OVERLAY_ROOT_IDS.some((id) => document.getElementById(id)?.getAttribute("aria-hidden") === "false");
}

/** Number keys press the numbered choices: 1 to 9 pick, 0 and Esc go back. */
function handleMenuKey(e) {
  if (!/^[0-9]$/.test(e.key) && e.key !== "Escape") return false;
  if (overlayOwnsKeys()) return false;
  const button = menuButtonForKey(app, e.key);
  if (!button) return false;
  e.preventDefault();
  button.focus({ preventScroll: true });
  button.click();
  return true;
}

document.addEventListener("keydown", (e) => {
  // Text entry and modified shortcuts belong to the focused control, not the casino.
  if (e.target instanceof Element && (e.target.closest("input, textarea, select, [contenteditable]:not([contenteditable='false'])"))) return;
  if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
  if (handleMenuKey(e)) return;
  if ((e.key === "o" || e.key === "O") && !overlayOwnsKeys()) {
    openMenu();
    e.preventDefault();
    return;
  }
  if (e.key === "p" || e.key === "P") {
    const inCasino = isInCasinoView();
    const blackjackNeedsP = viewStack.at(-1)?.name === "blackjack-play" && runtime.blackjackGame?.pendingAction;
    if (inCasino && rewardsPhone && !blackjackNeedsP) {
      rewardsPhone.toggle();
      e.preventDefault();
      return;
    }
  }
  if (viewStack.at(-1)?.name !== "blackjack-play" || rewardsPhone?.isOpen() || !runtime.blackjackGame?.pendingAction) return;
  const map = { h: Action.HIT, s: Action.STAND, d: Action.DOUBLE, p: Action.SPLIT, u: Action.SURRENDER };
  const act = map[e.key.toLowerCase()];
  if (act && runtime.blackjackGame.getCurrentLegalActions().has(act)) {
    runtime.blackjackGame.playerAction(act);
    render();
  }
});
