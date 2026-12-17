import { escapeHtml } from "../../../js/html.js";
import { fmtChips } from "../../../js/core.js";
import { getResortCompletion } from "../../../js/resort-completion.js";
import { getWorldCycleSummary } from "../../../js/world-cycle.js";
import { DEX_COLLECTIONS, dexEntries, dexProgress } from "./Dex.js";
import { bagContents, equipItem } from "./Inventory.js";
import { EGG_REGISTRY, foundEggs } from "./EasterEggs.js";
import { archetypeLabel, archetypePerk, normalizeAppearance, resolvePalette } from "./CharacterAppearance.js";
import { renderCharacterCreator } from "./CharacterCreator.js";
import { drawCharacterToCanvas } from "./TextureFactory.js";
import { chosenArchetype } from "../../../js/archetype-perks.js";

const DEX_LABELS = {
  reef: "Shark Reef species",
  slots: "Slot machines played",
  staff: "Dealers & staff met",
};

/**
 * Pokémon-style START menu. Panels the terminal already renders (bank, staff
 * manifest, guest book, stats, shops) are delegated to TerminalHostOverlay;
 * the RPG-native panels (trainer card, quests, dex, bag, eggs, options) are
 * drawn here in the pixel skin.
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
   *   audio?: { setMuted?: (m: boolean) => void, isMuted?: () => boolean, sfx?: (k: string) => void },
   *   onPersist?: () => void,
   *   onClose?: () => void,
   *   onExit?: () => void,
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
    if (!this._active) return;
    const buttons = [...this.root.querySelectorAll(".menu-panel-list button")];
    const key = ev.key;
    if (["Escape", "Backspace", "x", "X", "ArrowDown", "s", "S", "ArrowUp", "w", "W", "Enter", " ", "e", "E"].includes(key) || /^[1-9]$/.test(key)) {
      ev.stopImmediatePropagation();
    }
    if (key === "Escape" || key === "Backspace" || key === "x" || key === "X") {
      ev.preventDefault();
      this.back();
      return;
    }
    if (!buttons.length) return;
    if (key === "ArrowDown" || key === "s" || key === "S") {
      ev.preventDefault();
      this._moveCursor(buttons, 1);
    } else if (key === "ArrowUp" || key === "w" || key === "W") {
      ev.preventDefault();
      this._moveCursor(buttons, -1);
    } else if (key === "Enter" || key === " " || key === "e" || key === "E") {
      ev.preventDefault();
      buttons[Math.min(this._cursor, buttons.length - 1)]?.click();
    } else if (/^[1-9]$/.test(key)) {
      ev.preventDefault();
      buttons[Number(key) - 1]?.click();
    }
  }

  _moveCursor(buttons, step) {
    this._cursor = (this._cursor + step + buttons.length) % buttons.length;
    buttons.forEach((b, i) => b.classList.toggle("selected", i === this._cursor));
    buttons[this._cursor]?.scrollIntoView({ block: "nearest" });
    this.deps.audio?.sfx?.("click");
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
    this._page = typeof page === "string" ? page : "root";
    this._status = "";
    this._cursor = 0;
    this.deps.questManager?.syncDerived?.();
    this.root.hidden = false;
    this.root.classList.add("encounter-overlay--active");
    window.addEventListener("keydown", this._onKeyDown, true);
    this._render();
  }

  close() {
    if (!this._active) return;
    this._active = false;
    window.removeEventListener("keydown", this._onKeyDown, true);
    this.root.hidden = true;
    this.root.innerHTML = "";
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
    if (this._page === "root") {
      this.close();
      return;
    }
    // The wardrobe returns to the Trainer Card it was opened from.
    this._page = this._page === "wardrobe" ? "trainer" : "root";
    this._cursor = 0;
    this._render();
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

  _render() {
    if (this._page === "wardrobe") {
      this._renderWardrobe();
      return;
    }
    this.root.innerHTML = "";
    const panel = document.createElement("div");
    panel.className = "encounter-panel menu-panel";

    const header = document.createElement("div");
    header.className = "menu-panel-header";
    header.innerHTML = `<span>MENU</span><span class="menu-chips">${fmtChips(this.session.wallet.balance)}</span>`;
    panel.appendChild(header);

    const body = document.createElement("div");
    body.className = "menu-panel-body";
    panel.appendChild(body);

    const renderers = {
      root: () => this._renderRoot(body),
      trainer: () => this._renderTrainer(body),
      quests: () => this._renderQuests(body),
      dex: () => this._renderDex(body),
      bag: () => this._renderBag(body),
      eggs: () => this._renderEggs(body),
      completion: () => this._renderCompletion(body),
      options: () => this._renderOptions(body),
      exit: () => this._renderExitConfirm(body),
    };
    (renderers[this._page] ?? renderers.root)();

    if (this._status) {
      const status = document.createElement("p");
      status.className = "menu-status";
      status.textContent = this._status;
      body.appendChild(status);
    }

    const footer = document.createElement("div");
    footer.className = "menu-panel-footer";
    const back = document.createElement("button");
    back.type = "button";
    back.textContent = this._page === "root" ? "Close (Esc)" : "Back";
    back.onclick = () => this.back();
    footer.appendChild(back);
    panel.appendChild(footer);

    this.root.appendChild(panel);
  }

  _list(parent, items) {
    const ul = document.createElement("ul");
    ul.className = "menu-panel-list";
    items.forEach((item, i) => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.innerHTML = `<span class="num">${i + 1}</span> ${item.label}` +
        (item.detail ? `<span class="menu-detail">${item.detail}</span>` : "");
      btn.onclick = () => {
        this._status = "";
        item.onSelect();
      };
      li.appendChild(btn);
      ul.appendChild(li);
    });
    parent.appendChild(ul);
    const buttons = [...ul.querySelectorAll("button")];
    this._cursor = Math.min(this._cursor, Math.max(0, buttons.length - 1));
    buttons[this._cursor]?.classList.add("selected");
    return ul;
  }

  _go(page) {
    this._page = page;
    this._cursor = 0;
    this._render();
  }

  _renderRoot(body) {
    const quests = this.deps.questManager?.entries?.() ?? [];
    const openQuests = quests.filter((q) => !q.complete).length;
    const completion = getResortCompletion(this.session);
    const dex = DEX_COLLECTIONS.reduce((sum, id) => sum + dexProgress(this.session, id).found, 0);

    this._list(body, [
      { label: "Trainer Card", detail: `${quests.filter((q) => q.complete).length} badges`, onSelect: () => this._go("trainer") },
      { label: "Quests", detail: `${openQuests} open`, onSelect: () => this._go("quests") },
      { label: "Dex", detail: `${dex} found`, onSelect: () => this._go("dex") },
      { label: "Bag", detail: `${bagContents(this.session).length} items`, onSelect: () => this._go("bag") },
      { label: "Secrets", detail: `${foundEggs(this.session).length}/${Object.keys(EGG_REGISTRY).length}`, onSelect: () => this._go("eggs") },
      { label: "Rewards Phone", detail: "P", onSelect: () => { this.close(); this.deps.rewardsPhone?.toggle?.(); } },
      { label: "Off-Strip Bank", onSelect: () => this._host("bank-account", "OFF-STRIP BANK") },
      { label: "Player Stats", onSelect: () => this._host("stats", "PLAYER STATS") },
      { label: "Staff Manifest", onSelect: () => this._host("staff-manifest", "STAFF MANIFEST") },
      { label: "Guest Book", onSelect: () => this._host("hotel-guest-directory", "GUEST DIRECTORY") },
      { label: "Resort Completion", detail: `${completion.percent}%`, onSelect: () => this._go("completion") },
      { label: "Options", onSelect: () => this._go("options") },
      { label: "Save Game", onSelect: () => this._save() },
      { label: "Exit to Terminal", onSelect: () => this._go("exit") },
    ]);
  }

  _renderTrainer(body) {
    const rpg = this.rpg;
    const rep = rpg.reputation ?? {};
    const cycle = getWorldCycleSummary(this.session);
    const completion = getResortCompletion(this.session);
    const archetype = rpg.archetype ?? "weekend_warrior";
    const perk = chosenArchetype(this.session) ? archetypePerk(archetype) : "";
    body.innerHTML = `
      <div class="menu-trainer-head">
        <canvas class="menu-trainer-portrait" width="64" height="88" aria-hidden="true"></canvas>
        <div>
          <h3>${escapeHtml(this.session.playerName)}</h3>
          <p class="dim menu-trainer-archetype">${escapeHtml(archetypeLabel(archetype))} · ${escapeHtml(this.session.slotLabel || (this.session.slotId ? `Slot ${this.session.slotId}` : "Guest visit"))}</p>
          ${perk ? `<p class="dim menu-trainer-perk">Perk: ${escapeHtml(perk)}</p>` : ""}
        </div>
      </div>
      <p>Chips: ${fmtChips(this.session.wallet.balance)}</p>
      <p>Reputation — whales ${rep.whales ?? 0} · staff ${rep.staff ?? 0} · tourists ${rep.tourists ?? 0}</p>
      <p>Rooms explored: ${Object.keys(rpg.mapVisits ?? {}).length}</p>
      <p>Resort completion: ${completion.percent}% — ${completion.tagline}</p>
      <p class="dim">${cycle?.phaseLabel ?? ""} ${cycle?.dayLabel ?? ""}</p>
    `;
    const portrait = body.querySelector(".menu-trainer-portrait");
    if (portrait) drawCharacterToCanvas(portrait, resolvePalette(normalizeAppearance(rpg)), "down", 0, 2);
    this._list(body, [
      {
        label: "Change outfit",
        detail: perk ? "wardrobe" : "wardrobe · pick a guest type",
        onSelect: () => this._go("wardrobe"),
      },
    ]);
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

  /** "Exit to Terminal" asks first: it is one ArrowUp away from the top item. */
  _renderExitConfirm(body) {
    const p = document.createElement("p");
    p.textContent = this.session.slotId != null
      ? "Leave the pixel resort for the web terminal? Your progress is saved first."
      : "Leave the pixel resort for the web terminal? Guest visits are not saved.";
    body.appendChild(p);
    this._list(body, [
      { label: "Stay in the resort", onSelect: () => this._go("root") },
      { label: "Leave for the terminal", onSelect: () => this._exit() },
    ]);
  }

  _renderQuests(body) {
    const entries = this.deps.questManager?.entries?.() ?? [];
    const available = this.deps.questManager?.available?.() ?? [];
    if (!entries.length && !available.length) {
      body.innerHTML = "<p class=\"dim\">No quests yet. Talk to the staff.</p>";
      return;
    }
    if (entries.length) {
      const ul = document.createElement("ul");
      ul.className = "menu-quest-list";
      for (const q of entries.sort((a, b) => Number(a.complete) - Number(b.complete))) {
        const li = document.createElement("li");
        li.className = q.complete ? "quest-complete" : "";
        li.innerHTML = `<strong>${q.label}</strong>` +
          `<span class="menu-detail">${q.complete ? "COMPLETE" : `${q.stage}/${q.target}`}</span>` +
          (q.hint ? `<span class="dim">${q.hint}</span>` : "") +
          (q.complete && q.reward ? `<span class="dim">Reward: ${q.reward}</span>` : "");
        ul.appendChild(li);
      }
      body.appendChild(ul);
    }
    if (!available.length) return;
    const h = document.createElement("h3");
    h.textContent = "Not accepted yet";
    body.appendChild(h);
    const ul = document.createElement("ul");
    ul.className = "menu-quest-list";
    for (const q of available) {
      const li = document.createElement("li");
      li.className = "quest-locked";
      li.innerHTML = `<strong>${q.label}</strong>` +
        (q.giver ? `<span class="menu-detail">ask ${q.giver}</span>` : "") +
        (q.hint ? `<span class="dim">${q.hint}</span>` : "");
      ul.appendChild(li);
    }
    body.appendChild(ul);
  }

  _renderDex(body) {
    for (const collection of DEX_COLLECTIONS) {
      const progress = dexProgress(this.session, collection);
      const h = document.createElement("h3");
      h.textContent = `${DEX_LABELS[collection]} — ${progress.found}/${progress.total}`;
      body.appendChild(h);
      const grid = document.createElement("div");
      grid.className = "menu-dex-grid";
      for (const entry of dexEntries(this.session, collection)) {
        const cell = document.createElement("div");
        cell.className = `menu-dex-entry${entry.found ? " found" : ""}`;
        cell.innerHTML = entry.found
          ? `<strong>${entry.label}</strong><span class="dim">${entry.sublabel}</span>`
          : "<strong>— — —</strong><span class=\"dim\">not yet seen</span>";
        grid.appendChild(cell);
      }
      body.appendChild(grid);
    }
  }

  _renderBag(body) {
    const items = bagContents(this.session);
    if (!items.length) {
      body.innerHTML = "<p class=\"dim\">Your bag is empty. Buy something you will regret.</p>";
      return;
    }
    this._list(body, items.map((item) => ({
      label: `${item.label}${item.equipped ? " ★" : ""}`,
      detail: item.source,
      onSelect: () => {
        if (item.wearable) {
          const equipped = equipItem(this.session, item.id);
          this._status = equipped === item.id ? `Wearing ${item.label}.` : `Stowed ${item.label}.`;
          this.deps.onPersist?.();
        } else {
          this._status = item.note;
        }
        this._render();
      },
    })));
  }

  _renderEggs(body) {
    const found = new Set(foundEggs(this.session));
    const ul = document.createElement("ul");
    ul.className = "menu-quest-list";
    for (const [id, egg] of Object.entries(EGG_REGISTRY)) {
      const li = document.createElement("li");
      const isFound = found.has(id);
      li.className = isFound ? "quest-complete" : "";
      li.innerHTML = isFound
        ? `<strong>${egg.label}</strong><span class="dim">${egg.reveal}</span>`
        : `<strong>???</strong><span class="dim">${egg.hint}</span>`;
      ul.appendChild(li);
    }
    body.appendChild(ul);
  }

  _renderCompletion(body) {
    const completion = getResortCompletion(this.session);
    const heading = document.createElement("h3");
    heading.textContent = `Resort completion — ${completion.percent}%`;
    const tagline = document.createElement("p");
    tagline.className = "dim";
    tagline.textContent = completion.tagline;
    body.append(heading, tagline);

    const ul = document.createElement("ul");
    ul.className = "menu-quest-list";
    for (const item of completion.items) {
      const li = document.createElement("li");
      li.className = item.current >= item.total ? "quest-complete" : "";
      li.innerHTML = `<strong>${item.label}</strong><span class="menu-detail">${item.current}/${item.total}</span>`;
      ul.appendChild(li);
    }
    body.appendChild(ul);
  }

  _renderOptions(body) {
    const rpg = this.rpg;
    if (!rpg.options) rpg.options = {};
    const options = rpg.options;
    const speeds = ["slow", "normal", "fast"];
    this._list(body, [
      {
        label: `Sound: ${options.muted ? "OFF" : "ON"}`,
        onSelect: () => {
          options.muted = !options.muted;
          this.deps.audio?.setMuted?.(options.muted);
          this.deps.onPersist?.();
          this._render();
        },
      },
      {
        label: `Text speed: ${options.textSpeed ?? "normal"}`,
        onSelect: () => {
          const idx = speeds.indexOf(options.textSpeed ?? "normal");
          options.textSpeed = speeds[(idx + 1) % speeds.length];
          this.deps.onTextSpeed?.(options.textSpeed);
          this.deps.onPersist?.();
          this._render();
        },
      },
      {
        label: `Footstep SFX: ${options.footsteps === false ? "OFF" : "ON"}`,
        onSelect: () => {
          options.footsteps = options.footsteps === false;
          this.deps.onPersist?.();
          this._render();
        },
      },
    ]);
  }

  _save() {
    if (this.session.slotId == null) {
      this._status = "Guest visit — start from a save slot to keep progress.";
      this._render();
      return;
    }
    this.deps.saveAdapter?.persist();
    this._status = `Saved to ${this.session.slotLabel || `Slot ${this.session.slotId}`}.`;
    this._render();
  }

  _exit() {
    this.deps.saveAdapter?.persist();
    this.deps.onExit?.();
  }
}
