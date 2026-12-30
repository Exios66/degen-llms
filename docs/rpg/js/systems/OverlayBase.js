import { CabinetShell } from "../../../js/arcade/CabinetShell.js";
import { keepGuestVisit, saveSlot } from "../../../js/core.js";
import { coverScene } from "../../../js/sound.js";
import { maybePitBossTopUp } from "../../../js/rewards-perks.js";
import { getWorldCycleState } from "../../../js/world-cycle.js";

/**
 * Book a finished sitting, then roll the pit-boss comp the casino pays when a
 * pit game (blackjack, hold'em, roulette, craps, slots) ends down.
 * `hooks.onPitBossComp(comp)` shows it; `roll` is for tests (default: CSPRNG).
 * @param {import("../../../js/core.js").PlayerSession} session
 * @param {string} activityId
 * @param {number} net
 * @param {number} [bets]
 * @param {{ onPitBossComp?: (comp: { amount: number, line: string }) => void }} [hooks]
 * @param {number} [roll]
 * @returns {{ amount: number, line: string } | null}
 */
export function settleSitting(session, activityId, net, bets = 1, hooks = {}, roll = undefined) {
  session.recordResult(activityId, net, bets);
  const comp = net < 0 ? maybePitBossTopUp(session, activityId, -net, roll) : null;
  if (comp) hooks?.onPitBossComp?.(comp);
  return comp;
}

/**
 * A mini-game that only exists in the resort walk, played in the cabinet frame.
 * Subclasses name their place in `sound`, describe the frame in `_spec()`, show their first card in
 * `_attract()` and pay a finished run in `_settle(result)`.
 */
export class OverlayBase {
  /**
   * @param {HTMLElement} root
   * @param {import("../../../js/core.js").PlayerSession} session
   * @param {{ onClose?: (result: { net: number }) => void, onPitBossComp?: (comp: { amount: number, line: string }) => void }} hooks
   * @param {string} activityId
   */
  constructor(root, session, hooks, activityId) {
    this.root = root;
    this.session = session;
    this.hooks = hooks;
    this.activityId = activityId;
    this.sessionNet = 0;
    /** Runs finished this visit. */
    this.runs = 0;
    this.shell = null;
    /** True while a run is being played and has not been paid. */
    this.running = false;
    this._active = false;
    this._resolve = null;
  }

  isActive() {
    return this._active;
  }

  /** @returns {Promise<{ net: number }>} settles when the player leaves */
  open() {
    if (this._active) return Promise.resolve({ net: 0 });
    this._active = true;
    this.running = false;
    this.sessionNet = 0;
    this.runs = 0;
    this.session.recordVisit(this.activityId);
    this._cover = coverScene(...this.sound);
    this.root.hidden = false;
    this.root.setAttribute("aria-live", "off");
    this.shell = new CabinetShell(this.root, { onLeave: () => this.close(), ...this._spec() });
    this.shell.mount();
    return new Promise((resolve) => {
      this._resolve = resolve;
      this._attract();
    });
  }

  close() {
    if (!this._active) return;
    if (this.running) this._finish({ ...this.shell.runner.game.result(), cleared: false, quit: true });
    if (this.runs) settleSitting(this.session, this.activityId, this.sessionNet, this.runs, this.hooks);
    this.shell.close();
    this.shell = null;
    this._cover.lift();
    this.root.hidden = true;
    this._active = false;
    const net = this.sessionNet;
    this.sessionNet = 0;
    const resolve = this._resolve;
    this._resolve = null;
    resolve?.({ net });
    this.hooks.onClose?.({ net });
  }

  /** Pay a run once, then save, before anything is shown. */
  _finish(result) {
    if (!this.running) return null;
    this.running = false;
    this.runs += 1;
    const outcome = this._settle(result);
    if (this.session.slotId != null) saveSlot(this.session);
    else keepGuestVisit(this.session);
    return outcome;
  }

  _pay(amount, note) {
    if (amount <= 0) return;
    this.session.wallet.credit(amount, this.activityId, note);
    this.sessionNet += amount;
  }

  /** Paid runs so far on the current resort day, kept in `session.rpg[ledger]`. */
  _paidToday(ledger) {
    const kept = this.session.ensureRpgState()[ledger];
    return kept?.day === getWorldCycleState(this.session).dayIndex ? kept.count : 0;
  }

  _countPaid(ledger) {
    const count = this._paidToday(ledger) + 1;
    this.session.ensureRpgState()[ledger] = { day: getWorldCycleState(this.session).dayIndex, count };
  }
}
