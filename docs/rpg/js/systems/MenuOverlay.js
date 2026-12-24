import { fmtChips } from "../../../js/core.js";
import { achievementList } from "../../../js/achievements.js";
import { chosenArchetype } from "../../../js/archetype-perks.js";
import { lookFromPalette } from "../../../js/gfx/looks.js";
import { paintPortrait } from "../../../js/gfx/portrait.js";
import { getResortCompletion } from "../../../js/resort-completion.js";
import { TIERS } from "../../../js/rewards.js";
import { touchOnly } from "../../../js/settings.js";
import { iconSvg } from "../../../js/ui/icons.js";
import { el } from "../../../js/ui/shell.js";
import { openSystemMenu } from "../../../js/ui/system-menu.js";
import { getWorldCycleState } from "../../../js/world-cycle.js";
import { archetypeLabel, archetypePerk, normalizeAppearance, resolvePalette } from "./CharacterAppearance.js";
import { renderCharacterCreator } from "./CharacterCreator.js";
import { DEX_COLLECTIONS, dexEntries, dexProgress } from "./Dex.js";
import { EGG_REGISTRY, foundEggs } from "./EasterEggs.js";
import { bagContents, equipItem } from "./Inventory.js";
import { getNpcsForMap, mapIds } from "./MapData.js";
import { renderWorldMap } from "./WorldMap.js";

const DEX_LABELS = { reef: "Shark Reef species", slots: "Slot machines played", staff: "Dealers and staff met" };

const TITLES = {
  root: "Your visit", trainer: "Guest card", quests: "Quests", map: "Resort map", dex: "Collections", bag: "Bag",
  eggs: "Secrets", completion: "Resort completion", options: "Options", exit: "Leave the walk",
};

const meter = (value, max) => el("div", { className: "meter", style: `--v:${max ? Math.min(100, (value / max) * 100) : 0}%` }, [el("i")]);

/**
 * The walk's pause menu. Screens the casino already has (bank, staff, guest
 * book, stats, odds) open in TerminalHostOverlay; the rest are drawn here.
 */
export class MenuOverlay {
  /**
   * @param {HTMLElement} root
   * @param {import("../../../js/core.js").PlayerSession} session
   * @param {{
   *   saveAdapter: import("./SaveAdapter.js").SaveAdapter,
   *   questManager: import("./QuestManager.js").QuestManager,
   *   terminalHost: import("./TerminalHostOverlay.js").TerminalHostOverlay,
   *   rewardsPhone?: { toggle: () => void },
   *   audio?: { sfx?: (k: string) => void },
   *   onPersist?: () => void,
   *   onClose?: () => void,
   *   onExit?: () => void,
   *   onTravel?: (mapId: string) => void,
   *   npcName?: (npc: object) => string,
   *   onTextSpeed?: (speed: string) => void,
   *   onAppearanceChange?: () => void,
   * }} deps
   */
  constructor(root, session, deps) {
    this.root = root;
    this.session = session;
    this.deps = deps;
    this._active = false;
    this._page = "root";
    this._status = "";
    this._cursor = 0;
    this._onKeyDown = (ev) => this._handleKey(ev);
  }

  /** Arrow/Enter/Esc navigation so the menu works without a mouse. */
  _handleKey(ev) {
    if (!this._active || document.querySelector("dialog[open]")) return;
    const key = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
    const buttons = [...this.root.querySelectorAll(".menu-panel-list button")];
    const handled = () => { ev.preventDefault(); ev.stopImmediatePropagation(); };
    if (["Escape", "Backspace", "x"].includes(key)) { handled(); this.back(); return; }
    if (this._page === "map") { if (key === "m") { handled(); this.close(); } return; }
    if (!buttons.length) return;
    const focused = this.root.contains(document.activeElement) ? document.activeElement.closest("button") : null;
    if (buttons.includes(focused)) this._cursor = buttons.indexOf(focused);
    // Back, close and anything else reached with Tab answers its own Enter.
    else if (focused && ["Enter", " "].includes(key)) return;
    if (key === "ArrowDown" || key === "s") { handled(); this._moveCursor(buttons, 1); }
    else if (key === "ArrowUp" || key === "w") { handled(); this._moveCursor(buttons, -1); }
    else if (["Enter", " ", "e"].includes(key)) { handled(); buttons[Math.min(this._cursor, buttons.length - 1)]?.click(); }
    else if (/^[1-9]$/.test(key)) { handled(); buttons[Number(key) - 1]?.click(); }
    else {
      // The first page prints a letter beside some rows; it does what it says.
      const row = buttons.find((b) => b.querySelector("kbd")?.textContent.toLowerCase() === key);
      if (row) { handled(); row.click(); }
    }
  }

  _moveCursor(buttons, step) {
    this._cursor = (this._cursor + step + buttons.length) % buttons.length;
    buttons.forEach((b, i) => b.classList.toggle("selected", i === this._cursor));
    buttons[this._cursor]?.focus({ preventScroll: true });
    buttons[this._cursor]?.scrollIntoView({ block: "nearest" });
    this.deps.audio?.sfx?.("hover");
  }

  isActive() {
    return this._active;
  }

  get rpg() {
    return this.session.ensureRpgState();
  }

  open(page = "root") {
    if (this._active) return;
    this._active = true;
    this._page = TITLES[page] || page === "wardrobe" ? page : "root";
    this._status = "";
    this._cursor = 0;
    this.deps.questManager?.syncDerived?.();
    this.root.hidden = false;
    this.root.classList.add("encounter-overlay--active");
    window.addEventListener("keydown", this._onKeyDown, true);
    this.deps.audio?.sfx?.("click");
    this._render();
    // Only opening the menu slides it in. Redrawing it after a choice must not blink.
    this.root.firstElementChild?.classList.add("is-arriving");
  }

  close() {
    if (!this._active) return;
    this._active = false;
    window.removeEventListener("keydown", this._onKeyDown, true);
    this.root.hidden = true;
    this.root.replaceChildren();
    this.root.classList.remove("encounter-overlay--active");
    this.deps.onPersist?.();
    this.deps.onClose?.();
  }

  toggle() {
    if (this._active) this.close();
    else this.open();
  }

  /** Escape/Backspace steps back one page before closing the menu. */
  back() {
    this.deps.audio?.sfx?.("back");
    if (this._page === "root") { this.close(); return; }
    // The wardrobe returns to the guest card it was opened from.
    this._go(this._page === "wardrobe" ? "trainer" : "root");
  }

  _host(view, title) {
    const host = this.deps.terminalHost;
    if (!host?.hasView(view)) {
      this._status = "That desk is closed right now.";
      this._render();
      return;
    }
    this.close();
    host.open({ view, title });
  }

  /** The hour goes on turning while the menu is open. */
  refreshClock() {
    const when = this._active ? this.root.querySelector(".menu-summary__when") : null;
    if (when) when.textContent = this._when();
  }

  _when() {
    const cycle = getWorldCycleState(this.session);
    const tier = TIERS.find((t) => t.id === this.session.rewards?.tier) ?? TIERS[0];
    return `${tier.label} member. Day ${cycle.displayDay}, ${cycle.phase.label}`;
  }

  _render() {
    if (this._page === "wardrobe") { this._drawn = this._page; this._renderWardrobe(); return; }
    // Redrawing the page you are on leaves you where you were on it.
    const same = this._drawn === this._page ? this.root.querySelector(".menu-panel-body") : null;
    const scrolled = same?.scrollTop ?? 0;
    const onRow = Boolean(same?.querySelector(".menu-panel-list")?.contains(document.activeElement));
    this._drawn = this._page;
    const pages = {
      root: () => this._rootPage(), trainer: () => this._guestCard(), quests: () => this._quests(), map: () => this._map(),
      dex: () => this._collections(), bag: () => this._bag(), eggs: () => this._secrets(),
      completion: () => this._completion(), options: () => this._options(), exit: () => this._exitConfirm(),
    };
    const body = el("div", { className: "menu-panel-body" }, [
      this._status ? el("p", { className: "menu-status", role: "status", textContent: this._status }) : null,
      ...[pages[this._page]()].flat(),
    ]);
    this.root.replaceChildren(el("div", {
      className: `encounter-panel menu-panel menu-panel--${this._page}`, role: "dialog", "aria-modal": "true", "aria-label": TITLES[this._page],
    }, [
      el("div", { className: "menu-panel-header" }, [
        this._page === "root" ? null : el("button", { type: "button", className: "icon-btn", "aria-label": "Back", innerHTML: iconSvg("back"), onclick: () => this.back() }),
        el("h2", { textContent: TITLES[this._page] }),
        el("span", { className: "menu-chips", textContent: fmtChips(this.session.wallet.balance) }),
        el("button", { type: "button", className: "icon-btn", "aria-label": "Close menu", innerHTML: iconSvg("close"), onclick: () => this.close() }),
      ]),
      body,
    ]));
    const buttons = [...body.querySelectorAll(".menu-panel-list button")];
    this._cursor = Math.min(this._cursor, Math.max(0, buttons.length - 1));
    buttons[this._cursor]?.classList.add("selected");
    body.scrollTop = scrolled;
    if (onRow) buttons[this._cursor]?.focus({ preventScroll: true });
  }

  _list(items, className = "") {
    return el("ul", { className: `menu-panel-list ${className}`.trim() }, items.map((item) => el("li", {}, [
      el("button", { type: "button", onclick: () => { this._status = ""; this.deps.audio?.sfx?.("click"); item.onSelect(); } }, [
        item.icon ? el("span", { className: "menu-icon", innerHTML: iconSvg(item.icon) }) : null,
        el("span", { className: "menu-label" }, [item.label, item.note ? el("small", { textContent: item.note }) : null]),
        item.detail ? el("span", { className: "menu-detail", textContent: item.detail }) : null,
        item.key ? el("kbd", { className: "menu-detail", textContent: item.key }) : null,
        item.extra ?? null,
      ]),
    ])));
  }

  _phone() {
    this.close();
    // Closing hands the focus back to the room a moment later. The phone notes where it was, so it opens after that.
    Promise.resolve().then(() => this.deps.rewardsPhone?.toggle?.());
  }

  _go(page) {
    this._page = page;
    this._cursor = 0;
    this._render();
  }

  _rootPage() {
    const quests = this.deps.questManager?.entries?.() ?? [];
    const completion = getResortCompletion(this.session);
    const collected = DEX_COLLECTIONS.reduce((sum, id) => sum + dexProgress(this.session, id).found, 0);
    const key = (letter) => (touchOnly() ? undefined : letter);
    const list = this._list([
      { icon: "map", label: "Resort map", key: key("M"), onSelect: () => this._go("map") },
      { icon: "camera", label: "Photo mode", key: key("C"), onSelect: () => { this.close(); this.deps.onPhoto?.(); } },
      { icon: "star", label: "Quests", detail: `${quests.filter((q) => !q.complete).length} open`, onSelect: () => this._go("quests") },
      { icon: "cards", label: "Guest card", key: key("T"), onSelect: () => this._go("trainer") },
      { icon: "trophy", label: "Collections", detail: `${collected} found`, onSelect: () => this._go("dex") },
      { icon: "chip", label: "Bag", detail: String(bagContents(this.session).length), onSelect: () => this._go("bag") },
      { icon: "lock", label: "Secrets", detail: `${foundEggs(this.session).length} of ${Object.keys(EGG_REGISTRY).length}`, onSelect: () => this._go("eggs") },
      { icon: "help", label: "Resort completion", detail: `${completion.percent}%`, onSelect: () => this._go("completion") },
      { icon: "phone", label: "Players' club phone", key: key("P"), onSelect: () => this._phone() },
      { icon: "bank", label: "Offshore account", onSelect: () => this._host("bank-account", "Offshore account") },
      { icon: "chart", label: "Player stats", onSelect: () => this._host("stats", "Player stats") },
      { icon: "dice", label: "Odds room", onSelect: () => this._host("odds-room", "Odds room") },
      { icon: "door", label: "Staff directory", onSelect: () => this._host("staff-manifest", "Staff directory") },
      { icon: "door", label: "Guest book", onSelect: () => this._host("hotel-guest-directory", "Guest book") },
      { icon: "gear", label: "Options", onSelect: () => this._go("options") },
      { icon: "save", label: "Save", onSelect: () => this._save() },
      { icon: "back", label: "Leave for the casino lobby", onSelect: () => this._go("exit") },
    ]);
    return el("div", { className: "menu-root" }, [list, this._summary()]);
  }

  _portrait() {
    const { rpg } = this;
    const canvas = el("canvas", { className: "menu-trainer-portrait", width: 440, height: 520, "aria-hidden": "true" });
    paintPortrait(canvas, lookFromPalette(resolvePalette(normalizeAppearance(rpg)), rpg.archetype ?? "weekend_warrior", rpg.equipped));
    return canvas;
  }

  _summary() {
    const completion = getResortCompletion(this.session);
    const goal = this.deps.questManager?.objective?.();
    const trophies = achievementList();
    return el("aside", { className: "menu-summary" }, [
      this._portrait(),
      el("div", {}, [
        el("h3", { textContent: this.session.playerName }),
        el("p", { className: "dim menu-summary__when", textContent: this._when() }),
      ]),
      goal ? el("div", { className: "menu-summary__goal" }, [
        el("strong", { textContent: goal.label }), el("p", { textContent: goal.text }), meter(goal.stage, goal.target),
      ]) : null,
      el("p", { className: "dim", textContent: `Resort ${completion.percent}% complete. ${trophies.filter((a) => a.earnedAt).length} of ${trophies.length} achievements.` }),
    ]);
  }

  _guestCard() {
    const { rpg } = this;
    const rep = rpg.reputation ?? {};
    const archetype = rpg.archetype ?? "weekend_warrior";
    const perk = chosenArchetype(this.session) ? archetypePerk(archetype) : "";
    const fact = (label, value) => [el("dt", { textContent: label }), el("dd", { textContent: value })];
    return [
      el("div", { className: "menu-trainer-head" }, [
        this._portrait(),
        el("div", {}, [
          el("h3", { textContent: this.session.playerName }),
          el("p", { className: "menu-trainer-archetype", textContent: archetypeLabel(archetype) }),
          perk ? el("p", { className: "dim menu-trainer-perk", textContent: `Perk: ${perk}` }) : null,
          el("dl", { className: "menu-facts" }, [
            ...fact("Chips", fmtChips(this.session.wallet.balance)),
            ...fact("Rooms found", String(Object.keys(rpg.mapVisits ?? {}).length)),
            ...fact("Quests finished", String(this.deps.questManager?.badges?.().length ?? 0)),
            ...fact("Known to high rollers", String(rep.whales ?? 0)),
            ...fact("Known to staff", String(rep.staff ?? 0)),
            ...fact("Known to tourists", String(rep.tourists ?? 0)),
          ]),
        ]),
      ]),
      this._list([{ icon: "cards", label: "Change outfit", note: perk ? "" : "Pick a guest type here to unlock its perk.", onSelect: () => this._go("wardrobe") }]),
    ];
  }

  /**
   * Mid-game wardrobe: the character creator with the guest type locked, so
   * it changes the look only and perks can't be swapped. A save that never
   * chose a guest type (it skipped the creator) may pick one here, once.
   */
  _renderWardrobe() {
    const chosen = chosenArchetype(this.session) != null;
    renderCharacterCreator(this.root, {
      session: this.session,
      title: "Wardrobe",
      lockArchetype: chosen,
      archetypeOptional: !chosen,
      confirmLabel: "Save outfit",
      onComplete: () => {
        this.deps.onPersist?.();
        this.deps.onAppearanceChange?.();
        this._status = "Outfit saved.";
        this._go("trainer");
      },
      onBack: () => this.back(),
    });
  }

  /** Leaving asks first: it is one ArrowUp away from the top item. */
  _exitConfirm() {
    return [
      el("p", {
        textContent: this.session.slotId != null
          ? "Leave the walk for the casino lobby? Your progress is saved first."
          : "Leave the walk for the casino lobby? Your chips come along. A guest visit ends when you close this tab.",
      }),
      this._list([
        { icon: "map", label: "Stay in the resort", onSelect: () => this._go("root") },
        { icon: "back", label: "Go to the casino lobby", onSelect: () => this._exit() },
      ]),
    ];
  }

  _map() {
    return renderWorldMap({
      here: this.rpg.mapId,
      visits: this.rpg.mapVisits ?? {},
      goal: this.deps.questManager?.objective?.() ?? null,
      onTravel: (mapId) => { this.close(); this.deps.onTravel?.(mapId); },
      npcName: (npc) => this._nameOf(npc),
    });
  }

  /** The name on the person's tag in the room. */
  _nameOf(npc) {
    return this.deps.npcName?.(npc) ?? npc.name;
  }

  _giver(quest) {
    const npc = mapIds().flatMap((id) => getNpcsForMap(id)).find((n) => n.id === quest.giverId);
    return npc ? this._nameOf(npc) : quest.giver;
  }

  _quests() {
    const manager = this.deps.questManager;
    const entries = manager?.entries?.() ?? [];
    const available = manager?.available?.() ?? [];
    const open = entries.filter((q) => !q.complete);
    const done = entries.filter((q) => q.complete);
    const tracked = manager?.tracked?.();
    const steps = (q) => (q.steps ? el("ol", { className: "quest-steps" }, q.steps.map((text, i) => el("li", {
      className: i < q.stage ? "is-done" : (i === q.stage ? "is-now" : ""), textContent: text,
    }))) : meter(q.stage, q.target));
    return [
      open.length ? this._list(open.map((q) => ({
        icon: "star",
        label: q.label,
        note: [q.hint, q.reward ? `Pays ${q.reward}.` : ""].filter(Boolean).join(" "),
        detail: q.id === tracked ? "Following" : `${q.stage} of ${q.target}`,
        extra: steps(q),
        onSelect: () => { manager.track(q.id); this._status = `Following ${q.label}. It shows at the top of the screen.`; this._render(); },
      })), "menu-panel-list--quests") : el("p", { textContent: "Nothing open. Look for a gold mark over someone's head." }),
      available.length ? el("h3", { textContent: "People to meet" }) : null,
      available.length ? el("ul", { className: "menu-quest-list" }, available.map((q) => el("li", { className: "quest-locked" }, [
        el("strong", { textContent: q.giver ? `Talk to ${this._giver(q)}` : q.label }), el("span", { className: "dim", textContent: q.hint }),
      ]))) : null,
      done.length ? el("h3", { textContent: "Finished" }) : null,
      done.length ? el("ul", { className: "menu-quest-list" }, done.map((q) => el("li", { className: "quest-complete" }, [
        el("strong", { textContent: q.label }), el("span", { className: "dim", textContent: q.reward ? `Paid ${q.reward}.` : "Done." }),
      ]))) : null,
    ].filter(Boolean);
  }

  _collections() {
    return DEX_COLLECTIONS.flatMap((collection) => {
      const { found, total } = dexProgress(this.session, collection);
      return [
        el("h3", { textContent: DEX_LABELS[collection] }),
        el("p", { className: "dim", textContent: `${found} of ${total}` }),
        meter(found, total),
        el("div", { className: "menu-dex-grid" }, dexEntries(this.session, collection).map((entry) => el("div", { className: `menu-dex-entry${entry.found ? " found" : ""}` }, [
          el("strong", { textContent: entry.found ? entry.label : "Not found yet" }),
          entry.found ? el("span", { className: "dim", textContent: entry.sublabel }) : null,
        ]))),
      ];
    });
  }

  _bag() {
    const items = bagContents(this.session);
    if (!items.length) return el("p", { textContent: "Your bag is empty. The Shoppes at Mandalay Place can help with that." });
    return this._list(items.map((item) => ({
      icon: item.wearable ? "star" : "chip",
      label: item.label,
      note: item.note ?? "",
      detail: item.equipped ? "Wearing" : (item.wearable ? "Wear" : item.source),
      onSelect: () => {
        if (item.wearable) {
          const equipped = equipItem(this.session, item.id);
          this._status = equipped === item.id ? `You put on the ${item.label}.` : `You put away the ${item.label}.`;
          this.deps.onPersist?.();
          this.deps.onAppearanceChange?.();
        } else this._status = item.note;
        this._render();
      },
    })));
  }

  _secrets() {
    const found = new Set(foundEggs(this.session));
    return el("ul", { className: "menu-quest-list" }, Object.entries(EGG_REGISTRY).map(([id, egg]) => el("li", { className: found.has(id) ? "quest-complete" : "quest-locked" }, [
      el("strong", { textContent: found.has(id) ? egg.label : "Still hidden" }),
      el("span", { className: "dim", textContent: found.has(id) ? egg.reveal : egg.hint }),
    ])));
  }

  _completion() {
    const completion = getResortCompletion(this.session);
    return [
      el("p", { textContent: `${completion.percent}% of the resort seen. ${completion.tagline}` }),
      meter(completion.percent, 100),
      el("ul", { className: "menu-quest-list" }, completion.items.map((item) => el("li", { className: item.current >= item.total ? "quest-complete" : "" }, [
        el("strong", { textContent: item.label }), el("span", { className: "menu-detail", textContent: `${item.current} of ${item.total}` }), meter(item.current, item.total),
      ]))),
    ];
  }

  _options() {
    const options = (this.rpg.options ??= {});
    const speeds = ["slow", "normal", "fast"];
    const change = (apply) => () => { apply(); this.deps.onPersist?.(); this._render(); };
    return this._list([
      { icon: "gear", label: "Sound, picture and table options", onSelect: () => openSystemMenu({ tab: "options" }) },
      { icon: "trophy", label: "Achievements", onSelect: () => openSystemMenu({ tab: "achievements" }) },
      { icon: "help", label: "Controls", onSelect: () => openSystemMenu({ tab: "controls" }) },
      {
        icon: "play", label: "Conversation speed", detail: options.textSpeed ?? "normal",
        onSelect: change(() => {
          options.textSpeed = speeds[(speeds.indexOf(options.textSpeed ?? "normal") + 1) % speeds.length];
          this.deps.onTextSpeed?.(options.textSpeed);
        }),
      },
      { icon: "sound", label: "Footsteps", detail: options.footsteps === false ? "off" : "on", onSelect: change(() => { options.footsteps = options.footsteps === false; }) },
    ]);
  }

  _save() {
    if (this.session.slotId == null) this._status = "This is a guest visit. Start from a save slot to keep your progress.";
    else {
      this.deps.saveAdapter?.persist();
      this._status = `Saved to ${this.session.slotLabel || `Slot ${this.session.slotId}`}.`;
    }
    this._render();
  }

  _exit() {
    this.deps.saveAdapter?.persist();
    this.deps.onExit?.();
  }
}
