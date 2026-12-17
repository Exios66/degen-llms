import { OverlayBase } from "../OverlayBase.js";
import { audioManager } from "../AudioManager.js";
import { secureRandomInt } from "../../../../js/secure-random.js";
import { getWorldCycleState } from "../../../../js/world-cycle.js";

export const RHYTHM_PADS = ["Kick", "Snare", "Hat"];
const PAD_SFX = ["kick", "snare", "hat"];

/** A set is four call-and-response rounds: the band plays 3, 4, 5, then 6 beats. */
export const RHYTHM_FIRST_ROUND_LENGTH = 3;
export const RHYTHM_ROUNDS_PER_SET = 4;
/** Chips for clearing a whole set, and how many paid sets a resort day allows. */
export const RHYTHM_SET_PAYOUT = 30;
export const RHYTHM_PAID_SETS_PER_DAY = 3;

/**
 * House of Blues rhythm mini-game: call and response.
 *
 * The house band plays a beat pattern (each pad lights up and sounds in turn,
 * and the pattern is spelled out underneath), then the player taps it back.
 * Each cleared round adds one beat to the same pattern, Simon-style; a miss
 * ends the set. Clearing all four rounds pays a small encore tip, a few times
 * per resort day. Beats are drawn with the browser CSPRNG.
 */
export class RhythmOverlay extends OverlayBase {
  constructor(root, session, hooks) {
    super(root, session, hooks, "house_of_blues");
    /** Milliseconds per cue beat (tests shorten it). */
    this.beatMs = 520;
    this._timers = [];
    this._onKey = (ev) => this._handleKey(ev);
    this._resetSet();
  }

  _resetSet() {
    this.sequence = [];
    this.round = 0;
    this.step = 0;
    /** "ready" | "cue" | "input" | "missed" | "cleared" */
    this.phase = "ready";
    this.litPad = -1;
    this.cueIndex = -1;
    this.status = "The band counts you in. Watch the pads, then play the pattern back.";
  }

  open(options = {}) {
    if (this._active) return super.open(options);
    this._resetSet();
    window.addEventListener("keydown", this._onKey);
    return super.open(options);
  }

  close() {
    this._clearTimers();
    window.removeEventListener("keydown", this._onKey);
    super.close();
  }

  /**
   * 1 / 2 / 3 play Kick / Snare / Hat while it is the player's turn. A held
   * key's auto-repeat and modifier combos (Ctrl+1 switches browser tabs) are
   * not beats.
   */
  _handleKey(ev) {
    if (!this._active || this.phase !== "input") return;
    if (ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const pad = ["1", "2", "3"].indexOf(ev.key);
    if (pad < 0) return;
    ev.preventDefault();
    this.press(pad);
  }

  _clearTimers() {
    for (const t of this._timers) clearTimeout(t);
    this._timers = [];
  }

  _later(fn, ms) {
    this._timers.push(setTimeout(fn, ms));
  }

  get roundLength() {
    return RHYTHM_FIRST_ROUND_LENGTH + this.round;
  }

  /** Encore tips paid so far on the current resort day. */
  paidSetsToday() {
    const rpg = this.session.ensureRpgState();
    const day = getWorldCycleState(this.session).dayIndex;
    const ledger = rpg.hobEncores;
    return ledger && ledger.day === day ? ledger.count : 0;
  }

  _recordPaidSet() {
    const rpg = this.session.ensureRpgState();
    const day = getWorldCycleState(this.session).dayIndex;
    const count = this.paidSetsToday() + 1;
    rpg.hobEncores = { day, count };
  }

  /** Start a set (or the next round of one): extend the pattern, then play it. */
  startRound() {
    if (!this._active) return;
    this._clearTimers();
    if (this.phase === "ready" || this.phase === "missed" || this.phase === "cleared") {
      this.round = 0;
      this.sequence = [];
    }
    while (this.sequence.length < this.roundLength) {
      this.sequence.push(secureRandomInt(0, RHYTHM_PADS.length - 1));
    }
    this.step = 0;
    this._playCue();
  }

  /** Replay the current pattern without changing it. */
  _playCue() {
    this._clearTimers();
    this.phase = "cue";
    this.step = 0;
    this.cueIndex = -1;
    this.litPad = -1;
    this.status = `Round ${this.round + 1}/${RHYTHM_ROUNDS_PER_SET} — the band plays ${this.sequence.length} beats. Watch.`;
    this._render();
    this.sequence.forEach((pad, i) => {
      this._later(() => {
        this.cueIndex = i;
        this.litPad = pad;
        audioManager.sfx(PAD_SFX[pad]);
        this._render();
      }, this.beatMs * (i + 1));
      this._later(() => {
        this.litPad = -1;
        this._render();
      }, this.beatMs * (i + 1) + Math.floor(this.beatMs * 0.6));
    });
    this._later(() => {
      this.phase = "input";
      this.cueIndex = -1;
      this.litPad = -1;
      this.status = `Your turn — play the ${this.sequence.length}-beat pattern back.`;
      this._render();
    }, this.beatMs * (this.sequence.length + 1));
  }

  /** The player hits a pad. Only counts on the player's turn. */
  press(pad) {
    if (!this._active || this.phase !== "input") return;
    audioManager.sfx(PAD_SFX[pad]);
    if (this.sequence[this.step] !== pad) {
      this.phase = "missed";
      this.status = `Off beat! Beat ${this.step + 1} was ${RHYTHM_PADS[this.sequence[this.step]]}. The band stops — start a new set.`;
      this._render();
      return;
    }
    this.step += 1;
    if (this.step < this.sequence.length) {
      this.status = `On beat! ${this.step}/${this.sequence.length}`;
      this._render();
      return;
    }
    this.round += 1;
    if (this.round < RHYTHM_ROUNDS_PER_SET) {
      this.status = `Clean! Round ${this.round}/${RHYTHM_ROUNDS_PER_SET} cleared — the pattern grows by one beat.`;
      this.phase = "between";
      this._render();
      this._later(() => this.startRound(), this.beatMs * 2);
      return;
    }
    this.phase = "cleared";
    this.session.ensureRpgState().flags.hob_cleared = true;
    if (this.paidSetsToday() < RHYTHM_PAID_SETS_PER_DAY) {
      this._recordPaidSet();
      this.session.wallet.credit(RHYTHM_SET_PAYOUT, "house_of_blues", "Rhythm set cleared — encore tip");
      this.sessionNet += RHYTHM_SET_PAYOUT;
      audioManager.sfx("win");
      this.status = `Encore! Set cleared. The band tips you $${RHYTHM_SET_PAYOUT}.`;
    } else {
      this.status = "Encore! Set cleared — the tip jar is tapped out until tomorrow.";
    }
    this._render();
  }

  _render() {
    if (!this._active) return;
    const panel = this._panel("HOUSE OF BLUES");
    panel.classList.add("rhythm-panel");
    this._msg(panel, this.status, this.phase === "missed" ? "error" : this.phase === "cleared" ? "success" : "");

    // The pattern, spelled out while the band plays it; progress dots on your turn.
    const track = document.createElement("ol");
    track.className = "rhythm-track";
    track.setAttribute("aria-label", "Beat pattern");
    this.sequence.forEach((pad, i) => {
      const li = document.createElement("li");
      const shown = this.phase === "cue" ? i <= this.cueIndex : this.phase === "missed" || this.phase === "cleared";
      const played = this.phase === "input" && i < this.step;
      li.className = `rhythm-beat${shown ? " rhythm-beat--shown" : ""}${played ? " rhythm-beat--hit" : ""}`;
      li.textContent = shown ? RHYTHM_PADS[pad] : played ? "✓" : "•";
      track.appendChild(li);
    });
    panel.appendChild(track);

    const pads = document.createElement("div");
    pads.className = "rhythm-pads";
    RHYTHM_PADS.forEach((label, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `rhythm-pad rhythm-pad--${PAD_SFX[i]}${this.litPad === i ? " rhythm-pad--lit" : ""}`;
      btn.dataset.pad = String(i);
      btn.textContent = `${label} (${i + 1})`;
      btn.disabled = this.phase !== "input";
      btn.onclick = () => this.press(i);
      pads.appendChild(btn);
    });
    panel.appendChild(pads);

    const tips = RHYTHM_PAID_SETS_PER_DAY - this.paidSetsToday();
    const note = document.createElement("p");
    note.className = "dim rhythm-note";
    note.textContent = `${RHYTHM_ROUNDS_PER_SET} rounds per set (${RHYTHM_FIRST_ROUND_LENGTH}–${RHYTHM_FIRST_ROUND_LENGTH + RHYTHM_ROUNDS_PER_SET - 1} beats). `
      + `Encore tip $${RHYTHM_SET_PAYOUT} · ${Math.max(0, tips)} left today.`;
    panel.appendChild(note);

    const actions = document.createElement("div");
    actions.className = "bj-actions";
    if (this.phase === "ready" || this.phase === "missed" || this.phase === "cleared") {
      const start = document.createElement("button");
      start.type = "button";
      start.className = "primary rhythm-start";
      start.textContent = this.phase === "ready" ? "Count it in" : "New set";
      start.onclick = () => this.startRound();
      actions.appendChild(start);
    } else if (this.phase === "input") {
      const replay = document.createElement("button");
      replay.type = "button";
      replay.className = "rhythm-replay";
      replay.textContent = "Hear it again";
      replay.onclick = () => this._playCue();
      actions.appendChild(replay);
    }
    const leave = document.createElement("button");
    leave.type = "button";
    leave.textContent = "Leave stage";
    leave.onclick = () => this.close();
    actions.appendChild(leave);
    panel.appendChild(actions);
  }
}
