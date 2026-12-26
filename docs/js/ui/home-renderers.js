/** Everything around the games: title, save library, lobby, floors and the way out. */
import {
  ACTIVITIES, CASINO_NAME, FLOOR_ORDER, createGuestSession, createSlot, deleteSlot, fmtChips, formatSaveTime,
  formatSaveSlotPlayTimes, listSlots, loadSlot, recentSlots,
} from "../core.js";
import { ensureHotel } from "../hotel.js";
import { nextTier, TIERS, totalWageredFromWallet } from "../rewards.js";
import {
  casinoDisplayName, getActivityBranding, getCurrentDestination, isAwayFromHome, isLimoUnlocked,
} from "../strip-destinations.js";
import { achievementList } from "../achievements.js";
import { waitingAt } from "../waiting-at.js";
import { webglAvailable } from "../gfx/webgl.js";
import { sfx } from "../sound.js";
import { confirmDialog } from "./dialogs.js";
import { PARODY_DISCLAIMER, siteCredits } from "./site-credits.js";
import { cityPhoto } from "./city-scene.js";
import { FLOOR_ART, venueArt } from "./venue-art.js";

const FLOOR_LINES = {
  "Table Games": "Blackjack, Hold'em, roulette and craps under the chandeliers.",
  "Slot Machines": "Penny reels to the high-limit row.",
  "Lottery Counter": "Pick 3, Megaball draws and scratch tickets.",
  "Sports Book": "The big wall, live lines and prediction markets.",
  "Trading Floor": "Futures, options and a tape that never stops.",
  "Arcade Alley": "Four cabinets and a prize counter.",
  "Racing Pavilion": "Read the form, bet the field, watch them run.",
  "Equestrian Arena": "Dressage and show jumping under lights.",
};

/** Activities that sit down behind the stake-tier picker, and where they lead. */
const TABLE_VIEWS = {
  blackjack: "blackjack-menu", holdem: "holdem-menu", roulette: "roulette", craps: "craps", slots: "slots-menu",
  lottery: "lottery", sportsbook: "sportsbook", trading_desk: "trading-desk", horse_racing: "horse-racing",
  dressage: "dressage", jumper: "jumper",
};

const ACTIVITY_ART = { blackjack: "tables", holdem: "salon", roulette: "roulette", craps: "craps", dressage: "stables", jumper: "jumper" };

/**
 * @param {object} ctx shared renderer context, plus the host's own:
 *   enterCasino(session), returnToSavePicker({ library }), openMenu(tab), saveNow(), adoptSlot(slotId, label), pendingView()
 */
export function buildHomeRenderers(ctx) {
  const { el, banner, statusBanner, showStatus, pushView, popView, popToView, goBack, render } = ctx;

  /** Only the first nine choices have a key, so only they show one. */
  const key = (n) => (n > 9 ? null : el("span", { className: "num", textContent: `${n}` }));

  function menuItem(n, label, run, { back = false, detail = null } = {}) {
    return el("li", {}, [el("button", { type: "button", className: `menu-btn${back ? " back" : ""}`, onclick: run }, [
      key(n), label, detail ? el("span", { className: "dim", style: "display:block", textContent: detail }) : null,
    ])]);
  }

  function placeCard(n, { name, text, art, run, tag = null }) {
    return el("button", { type: "button", className: "menu-btn venue-card", onclick: () => { sfx("click"); run(); } }, [
      el("img", { className: "venue-card__art", src: venueArt(art), alt: "", loading: n > 4 ? "lazy" : "eager", decoding: "async" }),
      key(n),
      tag ? el("span", { className: "venue-card__tag", textContent: tag }) : null,
      el("span", { className: "venue-card__name", textContent: name }),
      el("span", { className: "venue-card__text", textContent: text }),
    ]);
  }

  /* ── Title ──────────────────────────────────────────────────────────── */

  function renderTitle() {
    const last = recentSlots()[0];
    const start = el("button", {
      type: "button", className: "btn primary big",
      textContent: last ? "Continue" : "Play now",
      onclick: () => {
        sfx("door");
        const loaded = last && loadSlot(last.slotId);
        ctx.enterCasino(loaded || createGuestSession());
      },
    });
    const link = (label, onclick) => el("button", { type: "button", className: "title__link", textContent: label, onclick: () => { sfx("click"); onclick(); } });
    const root = el("div", { className: "title" }, [
      el("div", { className: "title__scene", "aria-hidden": "true" }, [el("img", { className: "title__still", src: venueArt("title"), alt: "" })]),
      el("div", { className: "title__body" }, [
        el("p", { className: "title__script", textContent: "Welcome to" }),
        el("h1", { className: "title__name", textContent: CASINO_NAME }),
        el("p", { className: "title__line", textContent: "A whole resort to walk through, and a casino floor that plays by the real odds." }),
        el("div", { className: "action-bar title__actions" }, [
          start,
          el("a", { className: "btn big", href: last ? `./rpg/?slot=${last.slotId}&skipIntro=1` : "./rpg/?guest=1", textContent: "Walk the resort in 3D" }),
        ]),
        last ? el("p", { className: "title__save", textContent: `${last.playerName}, ${fmtChips(last.balance)} in chips` }) : null,
        el("nav", { className: "title__links", "aria-label": "Main menu" }, [
          link("Save library", () => ctx.openLibrary()),
          link("Options", () => ctx.openMenu("options")),
          link("Achievements", () => ctx.openMenu("achievements")),
          link("Credits", () => ctx.openMenu("credits")),
        ]),
      ]),
      el("p", { className: "cabinet-title-disclaimer", textContent: PARODY_DISCLAIMER }),
    ]);
    // The live view of the Strip replaces the still once the 3D engine is in.
    const scene = root.querySelector(".title__scene");
    let stop = () => {};
    let gone = false;
    const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 600));
    idle(() => {
      if (gone || !webglAvailable()) return;
      import("./title-scene.js").then(({ mountTitleScene }) => {
        if (!gone) stop = mountTitleScene(scene);
      }).catch(() => { /* the still stays */ });
    });
    root.dispose = () => { gone = true; stop(); };
    return root;
  }

  /* ── Saves ──────────────────────────────────────────────────────────── */

  function renderSavePicker() {
    const slots = listSlots();
    const pending = ctx.pendingView();
    const wait = pending
      ? el("p", { className: "success deep-link-hint", textContent: `Pick a save or play as a guest and you'll go straight to ${pending.replace(/-/g, " ")}.` })
      : null;
    const saves = slots.map((slot, i) => el("div", { className: `save-card${slot.occupied ? "" : " is-empty"}` }, [
      el("button", { type: "button", className: "menu-btn", onclick: () => openSlot(slot) }, [
        key(i + 1),
        el("strong", { textContent: slot.occupied ? slot.playerName : `Empty slot ${slot.slotId}` }),
        slot.occupied ? el("span", { className: "save-card__chips", textContent: fmtChips(slot.balance) }) : null,
        el("span", { className: "dim", textContent: slot.occupied
          ? `${slot.label}. ${formatSaveSlotPlayTimes(slot.casinoTimeMs)}, last saved ${formatSaveTime(slot.updatedAt)}`
          : "Start a new visit here" }),
      ]),
      slot.occupied ? el("div", { className: "save-card__more" }, [
        el("a", { className: "btn small", href: `./rpg/?slot=${slot.slotId}&skipIntro=1`, textContent: slot.hasRpgProgress ? "Resume the walk" : "Walk the resort" }),
        el("button", { type: "button", className: "btn small ghost", textContent: "Delete", onclick: () => removeSlot(slot) }),
      ]) : null,
    ]));
    const n = slots.length;
    const guest = el("div", { className: "save-card" }, [
      el("button", { type: "button", className: "menu-btn", onclick: () => ctx.enterCasino(createGuestSession()) }, [
        key(n + 1),
        el("strong", { textContent: "Play without saving" }),
        el("span", { className: "save-card__chips", textContent: fmtChips(1000) }),
        el("span", { className: "dim", textContent: "A guest visit. You can save it later from the lobby." }),
      ]),
    ]);
    return el("div", {}, [
      statusBanner(),
      banner("Save library"),
      el("p", { className: "dim", textContent: "Your chips, room and club card carry between the casino and the resort walk. Everything is kept in this browser." }),
      wait,
      el("div", { className: "save-grid" }, [...saves, guest]),
      el("ul", { className: "menu-list" }, [
        menuItem(n + 2, "Casino guide", () => pushView("casino-guide"), { detail: "Rules, controls and house customs" }),
        menuItem(0, "Back to the title", () => goBack(), { back: true }),
      ]),
      siteCredits(el),
    ]);

    function openSlot(slot) {
      if (!slot.occupied) { pushView("save-create", { slotId: slot.slotId }); return; }
      const loaded = loadSlot(slot.slotId);
      if (loaded) ctx.enterCasino(loaded);
      else showStatus(`Slot ${slot.slotId} could not be loaded.`, "error");
    }
  }

  async function removeSlot(slot) {
    const ok = await confirmDialog({
      title: `Delete ${slot.playerName}'s visit?`,
      text: `${slot.label}, with ${fmtChips(slot.balance)} in chips, will be gone for good.`,
      confirm: "Delete save", danger: true,
    });
    if (!ok) return;
    deleteSlot(slot.slotId);
    if (ctx.session.slotId === slot.slotId) ctx.forgetSession();
    render();
  }

  function renderSaveCreate({ slotId }) {
    const field = (label, input) => { input.id = `new-${label.toLowerCase().replace(/ /g, "-")}`; return el("div", { className: "form-row" }, [el("label", { for: input.id, textContent: label }), input]); };
    const name = el("input", { type: "text", value: "Guest", maxlength: "24", autocomplete: "off", "data-first-focus": "" });
    const label = el("input", { type: "text", value: `Slot ${slotId}`, maxlength: "32", autocomplete: "off" });
    const chips = el("input", { type: "number", min: "100", max: "1000000", value: "1000" });
    const error = el("p", { className: "error", role: "alert" });
    const taken = listSlots().find((s) => s.slotId === slotId && s.occupied);
    const create = async () => {
      const amount = Number(chips.value);
      if (!Number.isSafeInteger(amount) || amount < 100 || amount > 1_000_000) {
        error.textContent = "Starting chips must be a whole number between 100 and 1,000,000.";
        chips.focus();
        return;
      }
      if (taken && !(await confirmDialog({
        title: "Replace this save?", text: `Slot ${slotId} holds ${taken.playerName}'s visit with ${fmtChips(taken.balance)}. Starting here erases it.`, confirm: "Replace it", danger: true,
      }))) return;
      ctx.enterCasino(createSlot(slotId, { playerName: name.value.trim() || "Guest", label: label.value.trim() || `Slot ${slotId}`, chips: amount }));
    };
    return el("form", { className: "panel panel--narrow", novalidate: "", onsubmit: (e) => { e.preventDefault(); create(); } }, [
      banner(`New save, slot ${slotId}`),
      taken ? el("p", { className: "error", textContent: `This slot already holds ${taken.playerName}'s visit.` }) : null,
      field("Player name", name), field("Save label", label), field("Starting chips", chips),
      error,
      el("div", { className: "action-bar" }, [
        el("button", { type: "submit", className: "btn primary", textContent: "Start your visit" }),
        el("button", { type: "button", className: "btn", textContent: "Back", onclick: () => { popToView("save-picker"); render(); } }),
      ]),
    ]);
  }

  function renderSaveDelete() {
    const occupied = listSlots().filter((s) => s.occupied);
    return el("div", { className: "panel panel--narrow" }, [
      banner("Delete a save"),
      occupied.length ? null : el("p", { textContent: "No saves to delete." }),
      el("ul", { className: "menu-list" }, [
        ...occupied.map((slot, i) => menuItem(i + 1, `Slot ${slot.slotId}: ${slot.playerName}, ${fmtChips(slot.balance)}`, () => removeSlot(slot))),
        menuItem(0, "Back", () => goBack(), { back: true }),
      ]),
    ]);
  }

  /** A guest who wants to keep their visit picks a slot for it here. */
  function renderSaveGuest() {
    return el("div", { className: "panel panel--narrow" }, [
      banner("Keep this visit"),
      el("p", { textContent: `Choose where to save ${ctx.session.playerName}'s visit and ${fmtChips(ctx.session.wallet.balance)} in chips.` }),
      el("ul", { className: "menu-list" }, [
        ...listSlots().map((slot, i) => menuItem(i + 1, slot.occupied ? `Slot ${slot.slotId}: replace ${slot.playerName}, ${fmtChips(slot.balance)}` : `Slot ${slot.slotId} (empty)`, async () => {
          if (slot.occupied && !(await confirmDialog({ title: "Replace this save?", text: `${slot.playerName}'s visit in slot ${slot.slotId} will be erased.`, confirm: "Replace it", danger: true }))) return;
          ctx.adoptSlot(slot.slotId);
          popView();
          showStatus(`Saved to slot ${slot.slotId}. From here on it saves by itself.`);
        })),
        menuItem(0, "Back", () => goBack(), { back: true }),
      ]),
    ]);
  }

  /* ── Lobby ──────────────────────────────────────────────────────────── */

  function saveGame() {
    if (ctx.session.slotId == null) { pushView("save-guest"); return; }
    showStatus(...(ctx.saveNow()
      ? [`Saved to ${ctx.session.slotLabel || `Slot ${ctx.session.slotId}`}.`]
      : ["This browser's storage is full or blocked, so the game could not be saved.", "error"]));
  }

  const rpgHref = () => (ctx.session.slotId != null ? `./rpg/?slot=${ctx.session.slotId}&skipIntro=1` : "./rpg/?guest=1&carry=1");

  function renderHub() {
    const { session } = ctx;
    const dest = getCurrentDestination(session);
    const away = isAwayFromHome(session);
    const wagered = Math.max(session.rewards?.lifetimeWagered ?? 0, totalWageredFromWallet(session.wallet));
    const tier = TIERS.find((t) => t.id === session.rewards?.tier) ?? TIERS[0];
    const next = nextTier(tier.id);
    const progress = next ? Math.min(100, ((wagered - tier.minWagered) / (next.minWagered - tier.minWagered)) * 100) : 100;
    const trophies = achievementList();

    const floors = FLOOR_ORDER.map((floor) => ({
      name: floor, art: FLOOR_ART[floor], text: FLOOR_LINES[floor], run: () => visitFloor(floor),
      tag: away ? dest.shortName : null,
    }));
    // Your room, the beach and the shops are at Mandalay Bay, so from another resort the way there is the car.
    const resort = away ? [
      { name: "Back to Mandalay Bay", art: "lobby", text: "Your room, the beach and the shops are there. The ride home is free.", run: () => pushView("strip-limo") },
      { name: "Ride the Strip", art: "strip", text: "Take the limo to another resort.", run: () => pushView("strip-limo") },
    ] : [
      { name: "The Hotel", art: "lobby", text: "Check in, ride up, find your room.", run: () => { ensureHotel(session); pushView("hotel-lobby"); } },
      { name: "Mandalay Beach", art: "pool", text: "Wave pool, cabanas and the reef.", run: () => { if (!ctx.openPoolComplexVisual("hub")) pushView("pool-complex"); } },
      { name: "Shops and Dining", art: "shops", text: "Mandalay Place, bars and restaurants.", run: () => pushView("casino-floor") },
      ...(isLimoUnlocked(session) ? [{ name: "Ride the Strip", art: "strip", text: "Take the limo to another resort.", run: () => pushView("strip-limo") }] : []),
    ];
    const desk = [
      ["Cashier", "Buy in, cash out, see your ledger", () => pushView("cashier")],
      ["Offshore account", "Move winnings off the Strip", () => pushView("bank-account")],
      ["Odds room", "What every bet here really costs", () => pushView("odds-room")],
      ["Player stats", "Your results against the odds", () => pushView("stats")],
      ["Casino guide", "Rules, controls and house customs", () => pushView("casino-guide")],
      ["Staff", "Who is on shift, and how they talk", () => pushView("staff-manifest")],
      ["Save game", session.slotId != null ? "Saved as you play" : "Keep this guest visit", saveGame],
      ["Leave the casino", "Back to the title", () => pushView("leave")],
    ];
    let n = 0;
    return el("div", { className: "hub" }, [
      statusBanner(),
      el("section", { className: "hub__hero" }, [
        away ? el("div", { className: "hub__art", "aria-hidden": "true" }, [cityPhoto(`stop-${dest.id}`, session)]) : el("img", { className: "hub__art", src: venueArt("casino"), alt: "" }),
        el("div", { className: "hub__hello" }, [
          away ? el("p", { className: "strip-away-badge", textContent: `Visiting ${dest.shortName}` }) : null,
          banner(casinoDisplayName(session)),
          el("p", { textContent: `Welcome, ${session.playerName}. ${dest.tagline}` }),
          el("div", { className: "action-bar" }, [
            el("a", { className: "btn primary big", href: rpgHref(), onclick: () => ctx.persist(), textContent: "Walk the resort in 3D" }),
            session.wallet.balance < 5 ? el("button", { type: "button", className: "btn big", textContent: "Go to the cashier", onclick: () => pushView("cashier") }) : null,
          ]),
        ]),
        el("aside", { className: "hub__club" }, [
          el("strong", { textContent: `${tier.label} member` }),
          el("div", { className: "meter", style: `--v:${progress}%` }, [el("i")]),
          el("p", { textContent: next ? `${fmtChips(Math.max(0, next.minWagered - wagered))} more in play to ${next.label}` : "The top of the card." }),
          el("button", { type: "button", className: "btn small", textContent: `${trophies.filter((a) => a.earnedAt).length} of ${trophies.length} achievements`, onclick: () => ctx.openMenu("achievements") }),
        ]),
      ]),
      el("h2", { textContent: "Choose your adventure" }),
      away ? el("p", { className: "dim", textContent: dest.floorBlurb }) : null,
      el("div", { className: "card-grid" }, floors.map((f) => placeCard(++n, f))),
      el("h2", { className: "hub__heading", textContent: "Around the resort" }),
      el("div", { className: "card-grid card-grid--fill" }, resort.map((f) => placeCard(++n, f))),
      el("h2", { className: "hub__heading", textContent: "The front desk" }),
      el("ul", { className: "menu-list hub__desk" }, [
        ...desk.map(([label, detail, run]) => menuItem(++n, label, run, { detail })),
        menuItem(0, "Change save", () => leaveForLibrary(), { back: true, detail: "Back to the save library" }),
      ]),
      el("p", { className: "dim key-hint", textContent: "Keys: 1 to 9 choose, 0 or Esc goes back, P opens your phone, O opens options" }),
      siteCredits(el, { rpgHref: rpgHref() }),
    ]);
  }

  /** Leaving as a guest throws the visit away, so say so first. */
  async function leaveForLibrary() {
    const { session } = ctx;
    const played = Object.values(session.activityStats).some((s) => s.handsOrBets > 0);
    if (session.slotId == null && played && !(await confirmDialog({
      title: "Leave without saving?", text: `This is a guest visit. ${fmtChips(session.wallet.balance)} in chips will be lost.`, confirm: "Leave", cancel: "Stay", danger: true,
    }))) return;
    ctx.returnToSavePicker();
  }

  const gamesOn = (floor) => Object.values(ACTIVITIES).filter((a) => a.floor === floor);

  /** A floor with one game goes straight to it. */
  function visitFloor(floor) {
    const games = gamesOn(floor);
    if (games.length === 1) sitDown(games[0]);
    else pushView("floor", { floor });
  }

  function sitDown(act) {
    if (ctx.session.wallet.balance < act.minBet && !waitingAt(ctx.session, act.id)) {
      showStatus(`You need at least ${fmtChips(act.minBet)} in chips for ${act.name}. The cashier can help.`, "error");
      return;
    }
    if (act.id === "arcade") pushView("arcade-menu");
    else pushView("stake-tier", { activityId: act.id, nextView: TABLE_VIEWS[act.id] });
  }

  function renderFloor({ floor }) {
    const { session } = ctx;
    const dest = getCurrentDestination(session);
    const away = isAwayFromHome(session);
    return el("div", {}, [
      statusBanner(),
      banner(away ? `${dest.shortName}: ${floor}` : floor),
      ctx.chipLine(),
      el("p", { className: "dim", textContent: away ? dest.floorBlurb : FLOOR_LINES[floor] }),
      el("div", { className: "card-grid" }, gamesOn(floor).map((act, i) => {
        const brand = getActivityBranding(session, act.id, act.name);
        return placeCard(i + 1, {
          name: brand.name, text: (away ? brand.blurb : act.description) || "", tag: `From ${fmtChips(act.minBet)}`,
          art: ACTIVITY_ART[act.id] ?? FLOOR_ART[floor], run: () => sitDown(act),
        });
      })),
      el("ul", { className: "menu-list" }, [menuItem(0, "Back", () => goBack(), { back: true })]),
    ]);
  }

  function renderLeave() {
    const property = casinoDisplayName(ctx.session);
    return el("div", { className: "panel error-screen" }, [
      banner("Leave the casino?"),
      el("p", { textContent: ctx.session.slotId != null
        ? `Your visit to ${property} is saved with ${fmtChips(ctx.session.wallet.balance)} in chips.`
        : `This is a guest visit. Leave ${property} now and ${fmtChips(ctx.session.wallet.balance)} in chips will be lost.` }),
      el("div", { className: "action-bar", style: "justify-content:center" }, [
        ctx.session.slotId == null ? el("button", { type: "button", className: "btn primary", textContent: "Save this visit", onclick: () => pushView("save-guest") }) : null,
        el("button", { type: "button", className: "btn danger", textContent: "Leave", onclick: () => ctx.returnToSavePicker({ library: false }) }),
        el("button", { type: "button", className: "btn", "data-back": "", textContent: "Stay", onclick: () => { popView(); render(); } }),
      ]),
    ]);
  }

  function renderNotFound({ requestedView } = {}) {
    return el("div", { className: "error-screen panel" }, [
      banner("Wrong floor"),
      el("p", { className: "error-message", textContent: `The elevator does not stop at ${requestedView ? `"${requestedView}"` : "this screen"}. The link may be old or mistyped.` }),
      el("div", { className: "error-actions" }, [
        el("button", { type: "button", className: "btn primary", "data-back": "", textContent: "Return to the lobby", onclick: () => ctx.goHome() }),
      ]),
    ]);
  }

  return {
    "title-intro": renderTitle, "save-picker": renderSavePicker, "save-create": renderSaveCreate, "save-delete": renderSaveDelete,
    "save-guest": renderSaveGuest, hub: renderHub, floor: renderFloor, leave: renderLeave, "not-found": renderNotFound,
  };
}
