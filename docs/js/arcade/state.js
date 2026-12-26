/** Saved Arcade Alley progress: tickets, scores, song grades and prizes. */
import { REDEEM_OFFERS, getArcadeGame } from "./catalog.js";

/** How many of the player's own runs each cabinet remembers. */
export const BOARD_SIZE = 10;
const GRADES = "DCBAS";

export class ArcadeState {
  constructor(data = null) {
    this.tickets = 0;
    this.lifetimePlays = 0;
    this.highScores = {};
    /** Best runs per cabinet: `{ name, score, level, at }`, highest first. */
    this.scoreboards = {};
    /** Best grade per song and difficulty, such as `{ "feathers:1": "A" }`. */
    this.grades = {};
    this.flags = {};
    if (data) {
      this.tickets = Math.max(0, data.tickets ?? 0);
      this.lifetimePlays = Math.max(0, data.lifetimePlays ?? 0);
      this.highScores = { ...(data.highScores ?? {}) };
      for (const [id, rows] of Object.entries(data.scoreboards ?? {})) {
        if (Array.isArray(rows)) this.scoreboards[id] = rows.filter((row) => Number.isFinite(row?.score)).slice(0, BOARD_SIZE);
      }
      this.grades = { ...(data.grades ?? {}) };
      this.flags = { ...(data.flags ?? {}) };
    }
  }

  /** @returns {boolean} whether this is the player's best run on the cabinet */
  recordPlay(gameId, score, ticketsEarned, { name = "You", level = 1, at = Date.now() } = {}) {
    this.lifetimePlays += 1;
    this.tickets += Math.max(0, ticketsEarned);
    const prev = this.highScores[gameId] ?? 0;
    if (score > prev) this.highScores[gameId] = score;
    if (score > 0) {
      const rows = [...(this.scoreboards[gameId] ?? []), { name: String(name).slice(0, 14), score, level, at }];
      this.scoreboards[gameId] = rows.sort((a, b) => b.score - a.score || a.at - b.at).slice(0, BOARD_SIZE);
    }
    return score > prev;
  }

  recordGrade(song, grade) {
    if (GRADES.indexOf(grade) > GRADES.indexOf(this.grades[song] ?? "")) this.grades[song] = grade;
  }

  /** The cabinet's high-score table: the house regulars and the player's own runs. */
  board(gameId, size = BOARD_SIZE) {
    const house = getArcadeGame(gameId)?.house ?? [];
    const mine = (this.scoreboards[gameId] ?? []).map((row) => ({ ...row, mine: true }));
    if (!mine.length && this.highScores[gameId]) mine.push({ name: "You", score: this.highScores[gameId], level: 1, mine: true });
    return [...house.map(([name, score, level]) => ({ name, score, level })), ...mine]
      .sort((a, b) => b.score - a.score)
      .slice(0, size);
  }

  canRedeem(offerId) {
    const offer = REDEEM_OFFERS.find((o) => o.id === offerId);
    if (!offer) return false;
    if (this.tickets < offer.costTickets) return false;
    if (offer.kind === "flag" && this.flags[offer.flag]) return false;
    return true;
  }

  /**
   * Apply redeem. Returns { ok, message, chips? }.
   * When `session` is provided, flag offers also update rpg flags and
   * welcome-drink / slot free-spin infrastructure.
   * Caller credits chips when chips>0.
   */
  redeem(offerId, session = null) {
    const offer = REDEEM_OFFERS.find((o) => o.id === offerId);
    if (!offer) return { ok: false, message: "That prize is not on the shelf." };
    if (!this.canRedeem(offerId)) {
      if (offer.kind === "flag" && this.flags[offer.flag]) {
        return { ok: false, message: "You already have that one." };
      }
      return { ok: false, message: "Not enough tickets yet." };
    }
    this.tickets -= offer.costTickets;
    if (offer.kind === "chips") {
      return { ok: true, message: `${offer.costTickets} tickets for ${offer.amount} chips.`, chips: offer.amount };
    }
    this.flags[offer.flag] = true;
    if (session) {
      applyArcadeRedeemFlag(session, offer.flag);
    }
    return { ok: true, message: `${offer.label} is yours.`, chips: 0 };
  }

  toJSON() {
    return {
      tickets: this.tickets,
      lifetimePlays: this.lifetimePlays,
      highScores: { ...this.highScores },
      scoreboards: Object.fromEntries(Object.entries(this.scoreboards).map(([id, rows]) => [id, rows.map((row) => ({ ...row }))])),
      grades: { ...this.grades },
      flags: { ...this.flags },
    };
  }

  static fromJSON(data) {
    return new ArcadeState(data);
  }
}

export function ensureArcade(session) {
  if (!session.arcadeData || typeof session.arcadeData !== "object") {
    session.arcadeData = new ArcadeState().toJSON();
  }
  return ArcadeState.fromJSON(session.arcadeData);
}

export function persistArcade(session, state) {
  session.arcadeData = state.toJSON();
}

/**
 * Mirror arcade ticket-shop flags onto session infrastructure.
 * - arcade_slot_voucher → one free slot spin (consumed on pull)
 * - arcade_drink_refill → re-unlock welcome cocktail on Rewards
 */
export function applyArcadeRedeemFlag(session, flag) {
  if (!session || !flag) return;
  session.rpg = session.rpg ?? {};
  session.rpg.flags = session.rpg.flags ?? {};
  session.rpg.flags[flag] = true;

  if (flag === "arcade_drink_refill") {
    session.rewards = session.rewards ?? {};
    session.rewards.unlockedComps = session.rewards.unlockedComps ?? [];
    session.rewards.redeemedComps = session.rewards.redeemedComps ?? [];
    if (!session.rewards.unlockedComps.includes("welcome_drink")) {
      session.rewards.unlockedComps.push("welcome_drink");
    }
    session.rewards.redeemedComps = session.rewards.redeemedComps.filter((id) => id !== "welcome_drink");
    session.rpg.flags.has_welcome_drink_comp = true;
    delete session.rpg.flags.redeemed_welcome_drink;
  }
}

/** True when an unused arcade free-spin voucher is waiting on the floor. */
export function hasArcadeSlotVoucher(session) {
  return Boolean(session?.rpg?.flags?.arcade_slot_voucher);
}

/**
 * Consume one arcade free-spin voucher. Returns true if a voucher was used.
 * Keeps arcade shop "owned" state so tickets cannot buy it again.
 */
export function consumeArcadeSlotVoucher(session) {
  if (!hasArcadeSlotVoucher(session)) return false;
  delete session.rpg.flags.arcade_slot_voucher;
  return true;
}
