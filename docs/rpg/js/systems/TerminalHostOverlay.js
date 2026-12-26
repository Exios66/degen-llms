import { SportsbookState } from "../../../js/sportsbook.js";
import { onActivityVisit, onSessionSwing, syncContactIntros } from "../../../js/phone-contacts.js";
import { createRuntime, createShell, createViewStack, el } from "../../../js/ui/shell.js";
import { fmtChips } from "../../../js/core.js";
import { track } from "../../../js/achievements.js";
import { menuButtonForKey } from "../../../js/ui/menu-keys.js";
import { modalOpen } from "../../../js/ui/dialogs.js";
import { coverScene } from "../../../js/sound.js";
import { soundFor } from "../../../js/ui/venue-art.js";
import { buildOddsRenderers } from "../../../js/ui/odds-room.js";
import { buildStakesRenderers } from "../../../js/ui/stakes-ui.js";
import { buildSlotsRenderers } from "../../../js/ui/slots-renderers.js";
import { buildTableRenderers } from "../../../js/ui/table-renderers.js";
import { buildSportsbookRenderers } from "../../../js/ui/sportsbook-renderers.js";
import { buildCrapsRenderers } from "../../../js/ui/craps-renderers.js";
import { buildLotteryRenderers } from "../../../js/ui/lottery-renderers.js";
import { buildRacingRenderers } from "../../../js/ui/racing-renderers.js";
import { buildTradingDeskRenderers } from "../../../js/ui/trading-desk-renderers.js";
import { buildArcadeRenderers } from "../../../js/ui/arcade-renderers.js";
import { buildCashierRenderers } from "../../../js/ui/cashier-renderers.js";
import { buildMetaRenderers } from "../../../js/ui/meta-renderers.js";
import { buildVenueRenderers } from "../../../js/ui/venue-renderers.js";
import { buildGentlemansClubRenderers } from "../../../js/ui/gentlemans-club-renderers.js";
import { buildHotelRenderers } from "../../../js/hotel-ui.js";
import { buildPoolRenderers } from "../../../js/pool-complex-ui.js";
import { buildAmenitiesRenderers } from "../../../js/casino-amenities-ui.js";
import { ensureHotel } from "../../../js/hotel.js";
import { teardownHostedView } from "../../../js/activity-teardown.js";
import { maybePitBossTopUp } from "../../../js/rewards-perks.js";
import { recordDex } from "./Dex.js";

/** View the host stack falls back to when the player backs out of the entry screen. */
const EXIT_VIEW = "__host_exit__";
/** Sentinel the stake-tier picker pushes once a tier is chosen. */
const STAKE_DONE_VIEW = "__stake_chosen__";

/**
 * Mounts the casino's shared renderers inside a panel in the resort walk.
 *
 * The RPG and the terminal build screens from the same `buildXRenderers(ctx)`
 * factories; this class supplies the RPG flavor of `ctx` (its own view stack,
 * its own persist/render callbacks) so every terminal feature is playable in
 * the overworld without a second implementation.
 */
export class TerminalHostOverlay {
  /**
   * @param {HTMLElement} root
   * @param {import("../../../js/core.js").PlayerSession} session
   * @param {{ onClose?: (r: { net: number }) => void, onPersist?: () => void,
   *           onView?: (view: string) => void, rewardsPhone?: object,
   *           diningOverlay?: import("../../../js/DiningOverlay.js").DiningOverlay,
   *           barOverlay?: import("../../../js/BarOverlay.js").BarOverlay,
   *           poolOverlay?: import("../../../js/PoolComplexOverlay.js").PoolComplexOverlay,
   *           balconySmokeOverlay?: import("../../../js/BalconySmokeOverlay.js").BalconySmokeOverlay }} hooks
   */
  constructor(root, session, hooks = {}) {
    this.root = root;
    this.session = session;
    this.hooks = hooks;
    this._active = false;
    this._resolve = null;
    this._chipsAtOpen = 0;
    /** The sound of the screen shown, over the sound of the room. */
    this._cover = null;
    this.activityId = null;

    this.runtime = createRuntime({
      sportsbook: SportsbookState.fromJSON(session.sportsbookData),
    });

    const ctx = {
      get session() { return session; },
      get rewardsPhone() { return hooks.rewardsPhone ?? null; },
      get diningOverlay() { return hooks.diningOverlay ?? null; },
      get barOverlay() { return hooks.barOverlay ?? null; },
      get poolOverlay() { return hooks.poolOverlay ?? null; },
      get balconySmokeOverlay() { return hooks.balconySmokeOverlay ?? null; },
      hasView: (name) => this.hasView(name),
      ensurePoolOverlay: () => hooks.poolOverlay ?? null,
      openPoolComplexVisual: (zoneId = "hub", opts = {}) => {
        const overlay = hooks.poolOverlay;
        if (!overlay) return false;
        overlay.setSession(session);
        if (opts.returnView) overlay.returnView = opts.returnView;
        overlay.open(zoneId || "hub");
        return true;
      },
      runtime: this.runtime,
      barShowsChips: true,
      persist: () => this.persist(),
      render: () => this.render(),
      recordActivityVisit: (activity) => {
        session.recordVisit(activity);
        onActivityVisit(session, activity);
      },
      recordActivityVisitOnce: (activity) => {
        this.runtime._visitRecorded ??= new Set();
        if (this.runtime._visitRecorded.has(activity)) return;
        this.runtime._visitRecorded.add(activity);
        session.recordVisit(activity);
        onActivityVisit(session, activity);
      },
      clearActivityVisit: (activity) => {
        this.runtime._visitRecorded?.delete(activity);
      },
      recordActivityResult: (activity, net, bets = 1) => {
        session.recordResult(activity, net, bets);
        onSessionSwing(session, activity, net);
        track("result", { activity, net, bets });
        track("balance", { chips: session.wallet.balance });
        this.runtime._visitRecorded?.delete(activity);
        // Same pit-boss comp the casino pays when a sitting ends down.
        const comp = net < 0 ? maybePitBossTopUp(session, activity, -net) : null;
        if (comp) {
          ctx.addStatusNote?.(comp.line);
          hooks.rewardsPhone?.tracker?.pushNotification?.("Pit Boss", comp.line);
        }
      },
      // Terminal screens that "return to the casino floor" reset to the hub view;
      // in the overworld the floor is the map behind the panel, so close instead.
      onExitToFloor: () => this.close(),
    };
    this.ctx = ctx;
    this._onKeyDown = (e) => this._handleKey(e);

    Object.assign(ctx, createShell(ctx));
    this.views = createViewStack({
      persist: () => this.persist(),
      render: () => this.render(),
      initial: [{ name: EXIT_VIEW, data: {} }],
    });
    Object.assign(ctx, {
      pushView: this.views.pushView,
      popView: this.views.popView,
      goBack: this.views.goBack,
      navigateTo: this.views.navigateTo,
      popToView: this.views.popToView,
      viewStack: this.views.stack,
    });

    const { clearSlotsSpinTimers, ...slotsRenderers } = buildSlotsRenderers(ctx);
    const tableRenderers = buildTableRenderers(ctx);
    // The factory also returns the table settle helpers; only its view
    // renderers belong in the host's view map.
    for (const helper of ["startBlackjack", "finishBlackjack", "finishHoldem"]) {
      delete tableRenderers[helper];
    }
    this.clearSlotsSpinTimers = clearSlotsSpinTimers;

    this.renderers = {
      ...buildStakesRenderers(ctx),
      ...slotsRenderers,
      ...tableRenderers,
      ...buildSportsbookRenderers(ctx),
      ...buildCrapsRenderers(ctx),
      ...buildLotteryRenderers(ctx),
      ...buildTradingDeskRenderers(ctx),
      ...buildArcadeRenderers(ctx),
      ...buildRacingRenderers(ctx),
      ...buildCashierRenderers(ctx),
      ...buildMetaRenderers(ctx),
      ...buildOddsRenderers(ctx),
      ...buildVenueRenderers(ctx),
      ...buildGentlemansClubRenderers(ctx),
      ...buildHotelRenderers(ctx),
      ...buildPoolRenderers(ctx),
      ...buildAmenitiesRenderers(ctx),
      [STAKE_DONE_VIEW]: () => {
        this._stakeChosen = true;
        queueMicrotask(() => this.close());
        return null;
      },
    };
  }

  /**
   * Run the shared stake-tier picker on its own, so every table
   * starts from the same tier rules.
   * @returns {Promise<import("../../../js/stakes.js").StakeTier | null>}
   */
  async pickStakeTier(activityId, title) {
    this._stakeChosen = false;
    await this.open({
      view: "stake-tier",
      data: { activityId, nextView: STAKE_DONE_VIEW },
      title,
    });
    return this._stakeChosen ? this.runtime.stakeTier : null;
  }

  isActive() {
    return this._active;
  }

  /** Number keys pick, Esc steps back and finally closes, as in the casino. */
  _handleKey(e) {
    if (e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey || e.metaKey || modalOpen()) return;
    if (e.target instanceof Element && e.target.closest("input, textarea, select")) return;
    if (!/^[0-9]$/.test(e.key) && e.key !== "Escape") return;
    if (this.hooks.isCovered?.()) return;
    const button = menuButtonForKey(this.root.querySelector(".terminal-host-mount") ?? this.root, e.key);
    if (button) button.click();
    else if (e.key === "Escape") this.close();
    else return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }

  hasView(name) {
    return Boolean(this.renderers[name]);
  }

  persist() {
    this.session.sportsbookData = this.runtime.sportsbook.toJSON();
    syncContactIntros(this.session);
    this.hooks.onPersist?.();
  }

  /**
   * @param {{ view?: string, data?: object, activityId?: string, tab?: string, title?: string }} options
   * @returns {Promise<{ net: number }>}
   */
  open(options = {}) {
    if (this._active) return Promise.resolve({ net: 0 });
    const view = options.view;
    if (!view || !this.renderers[view]) {
      console.warn(`TerminalHostOverlay: unknown view "${view}"`);
      return Promise.resolve({ net: 0 });
    }
    this._active = true;
    this.title = options.title ?? null;
    this.activityId = options.activityId ?? null;
    this._chipsAtOpen = this.session.wallet.balance;
    ensureHotel(this.session);
    this.runtime.sportsbook = SportsbookState.fromJSON(this.session.sportsbookData);
    if (options.tab) this.runtime.sportsbook.activeTab = options.tab;
    this.views.reset([{ name: EXIT_VIEW, data: {} }, { name: view, data: options.data ?? {} }]);
    this.root.hidden = false;
    this.root.classList.add("encounter-overlay--active", "terminal-host");
    return new Promise((resolve) => {
      this._resolve = resolve;
      window.addEventListener("keydown", this._onKeyDown);
      this.render();
    });
  }

  close() {
    if (!this._active) return;
    window.removeEventListener("keydown", this._onKeyDown);
    // A game can sit under another screen with chips on its felt, so settle the whole stack.
    for (const { name } of [...this.views.stack].reverse()) {
      teardownHostedView(this.ctx, name, { clearSlotsSpinTimers: this.clearSlotsSpinTimers });
    }
    this.clearSlotsSpinTimers?.();
    this._cover?.lift();
    this._cover = null;
    const net = this.session.wallet.balance - this._chipsAtOpen;
    this.persist();
    this.root.hidden = true;
    this.root.querySelector(".terminal-host-mount")?.firstElementChild?.dispose?.();
    this.root.replaceChildren();
    this._shown = null;
    this.root.classList.remove("encounter-overlay--active", "terminal-host");
    this._active = false;
    const resolve = this._resolve;
    this._resolve = null;
    if (resolve) resolve({ net });
    this.hooks.onClose?.({ net });
  }

  render() {
    if (!this._active) return;
    const current = this.views.current();
    if (!current || current.name === EXIT_VIEW) {
      this.close();
      return;
    }
    const fn = this.renderers[current.name];
    if (!fn) {
      console.warn(`TerminalHostOverlay: missing renderer "${current.name}"`);
      this.close();
      return;
    }
    // Sitting down at a machine or table is what fills the dex, and hosted
    // screens are the only place that happens.
    if (current.name === "slots-play" && this.runtime.slots?.machine) {
      recordDex(this.session, "slots", this.runtime.slots.machine.id);
    }
    this.hooks.onView?.(current.name);
    const sound = soundFor(current.name, current.data);
    if (sound) { if (this._cover) this._cover.change(...sound); else this._cover = coverScene(...sound); }
    if (current !== this._shown) this.ctx.retireStatus();
    let content;
    try {
      content = fn(current.data ?? {}) ?? document.createElement("p");
    } catch (err) {
      console.error(`TerminalHostOverlay: "${current.name}" failed`, err);
      content = document.createElement("p");
      content.className = "error";
      content.textContent = "This desk is closed right now. Press Leave to go back to the floor.";
    }
    const mount = this._frame();
    this._chips.textContent = fmtChips(this.session.wallet.balance);
    // A screen may hand back the root it already has on the page; leave it alone.
    if (mount.firstElementChild === content) return;
    const old = mount.firstElementChild;
    mount.replaceChildren(content);
    old?.dispose?.();
    if (current !== this._shown) mount.scrollTop = 0;
    this._shown = current;
  }

  /** The panel around a hosted screen, built once per visit. */
  _frame() {
    const kept = this.root.querySelector(".terminal-host-mount");
    if (kept) return kept;
    const mount = el("div", { className: "terminal-host-mount" });
    this._chips = el("span", { className: "terminal-host-chips" });
    this.root.replaceChildren(el("div", { className: "encounter-panel encounter-panel--terminal", role: "dialog", "aria-label": this.title ?? "Casino" }, [
      el("div", { className: "terminal-host-bar" }, [
        el("span", { className: "terminal-host-title", textContent: this.title ?? "" }),
        this._chips,
        el("button", { type: "button", className: "btn small terminal-host-exit", textContent: "Leave", onclick: () => this.close() }),
      ]),
      mount,
    ]));
    return mount;
  }
}
