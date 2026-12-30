import {
  CASINO_NAME, listSlots, loadSlot, createSlot, createGuestSession, loadGuestVisit, formatSaveTime, fmtChips, formatSaveSlotPlayTimes,
  hasCasinoProfileProgress, bootstrapSessionForRpg,
} from "../../../js/core.js";
import { getActiveProfileSummary, getActiveSlotId } from "../../../js/profileCache.js";
import { TIERS } from "../../../js/rewards.js";
import { el } from "../../../js/ui/shell.js";
import { venueArt } from "../../../js/ui/venue-art.js";
import { PARODY_DISCLAIMER, REPO_URL } from "../../../js/ui/site-credits.js";
import { SaveAdapter, initSessionRpg } from "../systems/SaveAdapter.js";
import { renderCharacterCreator } from "../systems/CharacterCreator.js";
import { ARCHETYPES } from "../systems/CharacterAppearance.js";
import { prefersTouchControls } from "../systems/TouchControls.js";

const button = (textContent, onclick, className = "btn") => el("button", { type: "button", className, textContent, onclick });
const disclaimer = () => el("p", { className: "title-disclaimer", textContent: PARODY_DISCLAIMER });

/**
 * Title and save library, shown before the walk. Players who arrive from the
 * casino with a save or as a guest go straight past the title.
 */
export class TitleScreen {
  /**
   * @param {HTMLElement} root
   * @param {(session: import("../../../js/core.js").PlayerSession) => void} onStart
   * @param {{ launchSlotId?: number | null, launchGuest?: boolean, carryGuest?: boolean, launchArchetype?: string | null, launchChips?: number | null, skipIntro?: boolean }} [options]
   */
  constructor(root, onStart, options = {}) {
    if (!root) throw new Error("TitleScreen requires #title-overlay");
    this.root = root;
    this.onStart = onStart;
    this.launchSlotId = options.launchSlotId ?? null;
    this.launchGuest = options.launchGuest ?? false;
    this.carryGuest = options.carryGuest ?? false;
    this.launchArchetype = options.launchArchetype ?? null;
    this.launchChips = options.launchChips ?? null;
    this.skipIntro = Boolean(options.skipIntro || this.launchGuest || this.launchSlotId != null);
    this._introDone = false;
    this._skipHandler = null;
  }

  show() {
    this.root.hidden = false;
    this.root.style.setProperty("--art", `url("${venueArt("lobby")}")`);
    if (this.skipIntro) this._finishIntro();
    else this._renderIntro();
  }

  /** Re-open the save library after a failed start. */
  showMenu(message = null) {
    this._clearIntroListeners();
    this._introDone = true;
    this.root.hidden = false;
    this._renderMain();
    if (message) this._showBootMessage(message);
  }

  hide() {
    this._clearIntroListeners();
    this.root.hidden = true;
    this.root.replaceChildren();
  }

  _showBootMessage(message) {
    this.root.querySelector(".title-panel h1")?.after(el("p", { className: "title-boot-note", role: "alert", textContent: message }));
  }

  _clearIntroListeners() {
    if (this._skipHandler) document.removeEventListener("keydown", this._skipHandler);
    this._skipHandler = null;
  }

  /** Esc does what this screen's Back button does, until the next screen says otherwise. */
  _escapeTo(back) {
    this._clearIntroListeners();
    this._skipHandler = (e) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      e.preventDefault();
      back();
    };
    document.addEventListener("keydown", this._skipHandler);
  }

  _panel(title, children, className = "") {
    this.root.replaceChildren(el("div", { className: `title-panel ${className}`.trim() }, [el("h1", { textContent: title }), ...children]));
  }

  _renderIntro() {
    this.root.replaceChildren(el("div", { className: "title-intro" }, [
      el("div", { className: "title-intro-content" }, [
        el("p", { className: "title-intro-eyebrow", textContent: "Welcome to" }),
        el("h1", { className: "title-intro-logo", textContent: CASINO_NAME }),
        el("p", { className: "title-intro-tagline", textContent: "Thirty-three rooms from the Boulevard to the beach, and every one of them open tonight." }),
        el("div", { className: "action-bar" }, [
          button(prefersTouchControls() ? "Tap to walk in" : "Walk in", () => this._finishIntro(), "btn primary big"),
          el("a", { className: "btn", href: "../index.html", textContent: "Casino lobby" }),
        ]),
        disclaimer(),
      ]),
    ]));
    this._skipHandler = (e) => {
      if (!["Enter", " ", "Escape"].includes(e.key) || e.target.closest?.("a")) return;
      e.preventDefault();
      this._finishIntro();
    };
    document.addEventListener("keydown", this._skipHandler);
  }

  _finishIntro() {
    if (this._introDone) return;
    this._introDone = true;
    this._clearIntroListeners();
    try {
      const carried = this.launchGuest && this.carryGuest ? loadGuestVisit() : null;
      if (carried) { this._beginSlotSession(carried); return; }
      if (this.launchGuest) {
        const guest = createGuestSession(this.launchChips != null ? { chips: this.launchChips } : {});
        initSessionRpg(guest);
        if (!ARCHETYPES.some((a) => a.id === this.launchArchetype)) { this._promptArchetype(guest); return; }
        this._applyArchetype(guest, this.launchArchetype);
        this._start(guest);
        return;
      }
      const session = this.launchSlotId != null ? loadSlot(this.launchSlotId) : null;
      if (session) this._beginSlotSession(session);
      else this._renderMain();
    } catch (err) {
      console.error(err);
      this._renderMain();
      this._showBootMessage(err?.message || "Could not open the save library.");
    }
  }

  _renderMain() {
    this._clearIntroListeners();
    const active = getActiveProfileSummary(listSlots);
    const slots = listSlots();
    const firstVisit = !slots.some((slot) => slot.occupied);
    const guestVisit = button(firstVisit ? "Look around as a guest" : "Guest visit, no save", () => {
      const guest = createGuestSession();
      initSessionRpg(guest);
      this._promptArchetype(guest);
    }, firstVisit ? "btn primary big title-resume-btn" : "btn");
    this._panel("Who is checking in?", [
      el("p", { className: "subtitle-line", textContent: "The casino and the walk share the same saves: chips, room and club card carry over." }),
      active ? button(`Continue as ${active.playerName}, ${fmtChips(active.balance)}`, () => this._loadAndStart(active.slotId), "btn primary big title-resume-btn") : null,
      firstVisit ? guestVisit : null,
      el("div", { className: "save-grid slot-list" }, slots.map((slot) => (slot.occupied ? this._slotCard(slot) : el("div", { className: "save-card is-empty" }, [
        el("button", { type: "button", className: "menu-btn", onclick: () => this._promptCreate(slot.slotId) }, [
          el("strong", { textContent: `Slot ${slot.slotId}` }), el("span", { className: "dim", textContent: "Empty. Start a new visit here." }),
        ]),
      ])))),
      firstVisit ? null : el("div", { className: "action-bar title-actions" }, [guestVisit]),
      el("p", { className: "title-link" }, [
        el("a", { href: "../index.html", textContent: "Casino lobby" }),
        el("a", { href: REPO_URL, target: "_blank", rel: "noopener", textContent: "Source on GitHub" }),
      ]),
      disclaimer(),
    ]);
  }

  _slotCard(slot) {
    return el("div", { className: `save-card${slot.slotId === getActiveSlotId() ? " active-profile" : ""}` }, [
      el("button", { type: "button", className: "menu-btn", onclick: () => this._loadAndStart(slot.slotId) }, [
        el("strong", { textContent: slot.playerName }),
        el("span", { className: "save-card__chips", textContent: fmtChips(slot.balance) }),
        el("span", { className: "dim", textContent: `${slot.label}. ${formatSaveSlotPlayTimes(slot.casinoTimeMs)}. ${formatSaveTime(slot.updatedAt)}` }),
      ]),
    ]);
  }

  /** @param {{ playerName: string, chips: number }} [typed] what was on the form, when the guest comes back to it */
  _promptCreate(slotId, typed = { playerName: "Guest", chips: 1000 }) {
    const back = () => this._renderMain();
    const name = el("input", { type: "text", id: "title-name", className: "title-input", value: typed.playerName, maxLength: 24 });
    const chips = el("input", { type: "number", id: "title-chips", className: "title-input", min: "100", max: "100000", value: String(typed.chips) });
    this._panel("New visit", [
      el("form", { className: "title-form", onsubmit: (e) => {
        e.preventDefault();
        const visit = { playerName: name.value.trim() || "Guest", chips: Math.min(100000, Math.max(100, parseInt(chips.value, 10) || 1000)) };
        const draft = createGuestSession(visit);
        initSessionRpg(draft);
        // The slot is taken when the look is confirmed, so backing out leaves it empty.
        this._promptArchetype(draft, {
          onBack: () => this._promptCreate(slotId, visit),
          settle: () => Object.assign(createSlot(slotId, visit), { rpg: draft.rpg }),
        });
      } }, [
        el("label", { htmlFor: "title-name", textContent: "Player name" }), name,
        el("label", { htmlFor: "title-chips", textContent: "Starting chips" }), chips,
        el("div", { className: "action-bar" }, [
          el("button", { type: "submit", className: "btn primary", textContent: "Choose a look" }),
          button("Back", back),
        ]),
      ]),
    ], "title-panel--narrow");
    this._escapeTo(back);
    name.select();
  }

  /** @param {{ onBack?: () => void, settle?: (session: object) => object }} [steps] `settle` turns the session with a look into the one to play */
  _promptArchetype(session, { onBack = () => this._renderMain(), settle = (s) => s } = {}) {
    renderCharacterCreator(this.root, {
      session,
      title: "Choose your guest",
      onComplete: (picked) => {
        const s = settle(picked);
        initSessionRpg(s);
        new SaveAdapter(s).persist();
        this._start(s);
      },
      onBack,
    });
    this._escapeTo(onBack);
  }

  /** `?archetype=` launch shortcut: the same explicit choice the creator records. */
  _applyArchetype(session, archetypeId) {
    const rpg = session.ensureRpgState();
    rpg.archetype = archetypeId;
    rpg.playerSprite = archetypeId;
    rpg.archetypeChosen = true;
    if (archetypeId === "local") rpg.flags.hint_north_wall = true;
  }

  _loadAndStart(slotId) {
    const session = loadSlot(slotId);
    if (!session) return;
    this._beginSlotSession(session);
  }

  _beginSlotSession(session) {
    const { importedFromCasino, needsCharacterSetup } = bootstrapSessionForRpg(session);
    initSessionRpg(session, null, { allowDefaultArchetype: false });
    if (needsCharacterSetup) {
      this._promptCarryOver(session, importedFromCasino);
      return;
    }
    initSessionRpg(session);
    this._start(session);
  }

  _promptCarryOver(session, importedFromCasino) {
    const tier = TIERS.find((t) => t.id === session.rewards?.tier);
    const facts = [
      `${session.playerName}, ${fmtChips(session.wallet.balance)}`,
      tier ? `${tier.label} member` : null,
      session.hotel?.foundReservation ? "Room booked" : (hasCasinoProfileProgress(session) ? "Casino visit saved" : null),
    ].filter(Boolean);
    this._panel(importedFromCasino ? "Welcome back" : "Before you walk in", [
      el("p", { textContent: importedFromCasino ? "Your casino visit comes with you. Pick a look for the walk." : "Pick a look for the walk." }),
      el("p", { className: "title-carry-stats", textContent: facts.join(" · ") }),
      el("div", { className: "action-bar" }, [
        button("Choose a look", () => this._promptArchetype(session), "btn primary"),
        button("Back", () => this._renderMain()),
      ]),
    ], "title-panel--narrow");
    this._escapeTo(() => this._renderMain());
  }

  _start(session) {
    this.hide();
    this.onStart(session);
  }
}
