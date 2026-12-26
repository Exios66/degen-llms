import { canEnterFoundationRoom, canEnterHighLimitSalon, highLimitSalonChipMin } from "../../../js/venues.js";
import { canEnterGentlemansClub } from "../../../js/gentlemans-club.js";
import { RhythmOverlay } from "./overlays/RhythmOverlay.js";
import { VegasStripDriveOverlay } from "./overlays/VegasStripDriveOverlay.js";
import { HOSTED_ENCOUNTERS, prepareHostedState } from "./HostedEncounters.js";

/** Mini-games that only exist in the resort walk, by encounter id. */
const BESPOKE_ALIASES = {
  house_of_blues: "rhythm",
  rhythm: "rhythm",
  vegas_strip_drive: "vegas_strip_drive",
  strip_drive: "vegas_strip_drive",
};

/**
 * Route encounter ids either to a walk-only mini-game or to the casino's own
 * screens, mounted by TerminalHostOverlay.
 */
export class EncounterBridge {
  /**
   * @param {{
   *   session: import("../../../js/core.js").PlayerSession,
   *   overlays: Record<string, { isActive: () => boolean, open: Function }>,
   *   terminalHost: import("./TerminalHostOverlay.js").TerminalHostOverlay,
   *   onPersist: () => void,
   *   questManager?: import("./QuestManager.js").QuestManager,
   *   onEncounterEnd?: (encounterId: string, result: { net: number }) => void,
   * }} deps
   */
  constructor(deps) {
    this.session = deps.session;
    this.overlays = deps.overlays;
    this.terminalHost = deps.terminalHost ?? null;
    this.diningOverlay = deps.diningOverlay ?? null;
    this.barOverlay = deps.barOverlay ?? null;
    this.poolOverlay = deps.poolOverlay ?? null;
    this.onPersist = deps.onPersist;
    this.questManager = deps.questManager ?? null;
    this.onEncounterEnd = deps.onEncounterEnd ?? null;
  }

  isAnyActive() {
    if (this.terminalHost?.isActive()) return true;
    if (this.diningOverlay?.active) return true;
    if (this.barOverlay?.active) return true;
    if (this.poolOverlay?.active) return true;
    return Object.values(this.overlays).some((o) => o?.isActive?.());
  }

  /** Every encounter id this bridge knows how to open. */
  knownEncounters() {
    return [...Object.keys(BESPOKE_ALIASES), ...Object.keys(HOSTED_ENCOUNTERS)];
  }

  canStart(encounterId) {
    return Boolean(BESPOKE_ALIASES[encounterId] || HOSTED_ENCOUNTERS[encounterId]);
  }

  /**
   * Velvet-rope check for overworld doors, using the same rules the terminal
   * venue screens enforce. The salon also needs a qualifying stake tier, so a
   * player who clears the chip bar is offered the shared tier picker at the
   * rope rather than being bounced.
   * @param {"high_limit_salon" | "foundation_room" | "gentlemans_club"} gateId
   * @returns {Promise<{ ok: boolean, reason?: string }>}
   */
  async checkVenue(gateId) {
    if (gateId === "foundation_room") {
      return canEnterFoundationRoom(this.session);
    }
    if (gateId === "gentlemans_club") {
      return canEnterGentlemansClub(this.session);
    }
    if (gateId !== "high_limit_salon") return { ok: true };

    const tier = () => this.terminalHost?.runtime?.stakeTier ?? null;
    let gate = canEnterHighLimitSalon(this.session, tier());
    if (gate.ok || this.session.wallet.balance < highLimitSalonChipMin(this.session)) return gate;

    if (await this.terminalHost?.pickStakeTier("blackjack", "High Limit Salon")) {
      gate = canEnterHighLimitSalon(this.session, tier());
    }
    return gate;
  }

  async start(encounterId, context = {}) {
    const activity = BESPOKE_ALIASES[encounterId] ?? HOSTED_ENCOUNTERS[encounterId]?.activityId;
    const bets = () => this.session.activityStats[activity]?.handsOrBets ?? 0;
    const before = bets();
    const result = HOSTED_ENCOUNTERS[encounterId]
      ? await this._startHosted(encounterId, context)
      : await this._startBespoke(encounterId, context);

    // Sitting down and leaving is not playing: only a finished bet counts.
    if (bets() > before) this.session.ensureRpgState().flags[`played_${activity}`] = true;

    this.questManager?.syncDerived?.();
    this.onEncounterEnd?.(encounterId, result);
    this.onPersist();
    return result;
  }

  async _startHosted(encounterId, context) {
    const spec = HOSTED_ENCOUNTERS[encounterId];
    if (spec.activityId === "dining" && this.diningOverlay) {
      return this._startDining(spec);
    }
    if (spec.activityId === "bar" && this.barOverlay) {
      return this._startBar(spec);
    }
    if (spec.activityId === "pool_complex" && this.poolOverlay) {
      return this._startPool(spec);
    }
    if (!this.terminalHost) {
      console.warn(`No terminal host available for "${encounterId}"`);
      return { net: 0 };
    }
    if (spec.stakeFor) {
      const tier = await this.terminalHost.pickStakeTier(spec.stakeFor, spec.title);
      if (!tier) return { net: 0, cancelled: true };
    }
    // The dealer standing at the table is the dealer you play.
    this.terminalHost.runtime.dealerOverride = context.dealerProfile ?? null;
    prepareHostedState(this.terminalHost.runtime, spec);
    return this.terminalHost.open({
      view: spec.view,
      data: { ...(spec.data ?? {}), ...(context.data ?? {}) },
      activityId: spec.activityId ?? null,
      tab: spec.tab ?? null,
      title: spec.title,
    });
  }

  _startDining(spec) {
    const chipsAtOpen = this.session.wallet.balance;
    return new Promise((resolve) => {
      this.diningOverlay.setSession(this.session);
      this.diningOverlay.onceClosed(() => {
        const net = this.session.wallet.balance - chipsAtOpen;
        this.onPersist();
        resolve({ net });
      });
      this.diningOverlay.open(spec.venueId ?? null);
      if (!this.diningOverlay.active) {
        this.diningOverlay.onceClosed(null);
        resolve({ net: 0 });
      }
    });
  }

  _startBar(spec) {
    const chipsAtOpen = this.session.wallet.balance;
    return new Promise((resolve) => {
      this.barOverlay.setSession(this.session);
      this.barOverlay.onceClosed(() => {
        const net = this.session.wallet.balance - chipsAtOpen;
        this.onPersist();
        resolve({ net });
      });
      this.barOverlay.open(spec.venueId ?? null);
      if (!this.barOverlay.active) {
        this.barOverlay.onceClosed(null);
        // The beach club bar sits behind the cover charge, so go to the rope and offer it.
        if (spec.view === "pool-beach-club" && this.poolOverlay) resolve(this._startPool({ zoneId: "beach_club" }));
        else resolve({ net: 0 });
      }
    });
  }

  _startPool(spec) {
    const chipsAtOpen = this.session.wallet.balance;
    return new Promise((resolve) => {
      this.poolOverlay.setSession(this.session);
      this.poolOverlay.onceClosed(() => {
        const net = this.session.wallet.balance - chipsAtOpen;
        this.onPersist();
        resolve({ net });
      });
      this.poolOverlay.open(spec.zoneId ?? "hub");
      if (!this.poolOverlay.active) {
        this.poolOverlay.onceClosed(null);
        resolve({ net: 0 });
      }
    });
  }

  async _startBespoke(encounterId, context) {
    const key = BESPOKE_ALIASES[encounterId] ?? encounterId;
    const overlay = this.overlays[key];
    if (!overlay) {
      console.warn(`Unknown encounter: ${encounterId}`);
      return { net: 0 };
    }

    return overlay.open({ ...context });
  }
}

export { RhythmOverlay, VegasStripDriveOverlay };
