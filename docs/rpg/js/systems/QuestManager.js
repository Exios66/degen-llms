import { TransactionKind, fmtChips } from "../../../js/core.js";
import { ensurePoolComplex } from "../../../js/pool-complex.js";
import { ensureHotel } from "../../../js/hotel.js";
import { ensureRoomAmenities } from "../../../js/room-amenities.js";
import { barForDrink, ensureAmenities } from "../../../js/casino-amenities.js";
import { ensureBar, getBarVenueById } from "../../../js/bar.js";
import { getResortCompletion } from "../../../js/resort-completion.js";
import { DEALER_ROSTER } from "../../../js/dealers.js";
import { RPG_ITEMS } from "./Inventory.js";
import { dexProgress, hasDexEntry, syncDexFromSession } from "./Dex.js";

/** Fallback registry used when js/data/quests.json cannot be fetched. */
export const QUEST_DEFS = {
  shark_photos: { label: "Shark Reef Photographer", target: 5, autoStart: true },
  dana_lucky_hand: { label: "First Hand at the Pit", target: 1, autoStart: true },
};

/**
 * Distinct bars the guest has ordered at, for the Bar Crawl quest. Every bar
 * venue (Betty's, Skyfall, the beach club, the casino lounges, ...) logs to
 * the per-venue ledger in bar.js; older saves only have casino-lounge drink
 * ids in amenities.barOrders, so those are folded in to keep their progress.
 */
export function barsVisitedCount(session, amenities = ensureAmenities(session)) {
  const visited = new Set(
    Object.entries(ensureBar(session).venueVisits ?? {})
      .filter(([venueId, count]) => count > 0 && getBarVenueById(venueId))
      .map(([venueId]) => venueId),
  );
  for (const drinkId of amenities.barOrders ?? []) {
    const id = barForDrink(drinkId)?.id;
    if (id) visited.add(id);
  }
  return visited.size;
}

/** What finishing a quest pays, in words. */
export function rewardText(def) {
  const item = RPG_ITEMS[def?.rewardItem];
  return [def?.rewardChips ? fmtChips(def.rewardChips) : null, item?.gift ?? item?.label].filter(Boolean).join(" and ");
}

/**
 * Quest tracker over `rpg.quests`, backed by the js/data/quests.json registry.
 *
 * Most quests are derived rather than manually incremented: `syncDerived()`
 * reads the shared session state (reef photos, bars visited, dex counts,
 * resort completion) so quest progress can never disagree with the systems
 * that actually produced it.
 */
export class QuestManager {
  /**
   * @param {import("../../../js/core.js").PlayerSession} session
   * @param {{ onUpdate?: () => void, onStart?: (id: string, def: object) => void, onComplete?: (id: string, def: object) => void }} [hooks]
   */
  constructor(session, hooks = {}) {
    this.session = session;
    this.hooks = hooks;
    this.defs = { ...QUEST_DEFS };
    /**
     * Progress the world has already produced, whether or not the matching
     * quest has been accepted. Accepting a quest late still credits the work.
     * @type {Record<string, number>}
     */
    this.derived = {};
  }

  /** @param {Record<string, object>} registry */
  loadRegistry(registry) {
    if (registry && typeof registry === "object") {
      this.defs = registry;
    }
    for (const [id, def] of Object.entries(this.defs)) {
      if (def.autoStart) this.start(id, def.target ?? 1);
    }
    this.syncDerived();
  }

  def(id) {
    return this.defs[id] ?? null;
  }

  label(id) {
    return this.defs[id]?.label ?? id;
  }

  get quests() {
    return this.session.ensureRpgState().quests;
  }

  start(id, target = null) {
    if (this.quests[id]) return;
    this.quests[id] = { stage: 0, target: target ?? this.defs[id]?.target ?? 1 };
    if (!this.defs[id]?.autoStart) this.hooks.onStart?.(id, this.defs[id] ?? null);
    if (this.defs[id]?.steps) this._syncSteps(id);
    else if (this.derived[id] != null) this._setProgress(id, this.derived[id]);
    this.hooks.onUpdate?.();
  }

  /**
   * @param {string} id
   * @param {number} [by]
   */
  advance(id, by = 1) {
    this.start(id);
    const q = this.quests[id];
    if (!q || q.stage === "complete") return q;
    if (typeof q.stage === "number") {
      this._setProgress(id, q.stage + by);
    }
    this.hooks.onUpdate?.();
    return q;
  }

  /**
   * Set absolute progress on an accepted quest, completing it at its target.
   * Unaccepted quests only bank the value in `derived`.
   */
  setProgress(id, value) {
    this.derived[id] = value;
    if (!this.quests[id]) return false;
    const changed = this._setProgress(id, value);
    if (changed) this.hooks.onUpdate?.();
    return changed;
  }

  _setProgress(id, value) {
    const q = this.quests[id];
    if (!q || q.stage === "complete") return false;
    const target = q.target ?? this.defs[id]?.target ?? 1;
    const next = Math.max(0, Math.min(value, target));
    if (next === q.stage) return false;
    q.stage = next;
    if (next >= target) {
      q.stage = "complete";
      this.session.ensureRpgState().flags[`quest_${id}_complete`] = true;
      const def = this.defs[id];
      if (def?.rewardChips) this.session.wallet.credit(def.rewardChips, "quest", `Quest: ${def.label}`, TransactionKind.COMP);
      this.hooks.onComplete?.(id, this.defs[id] ?? null);
    }
    return true;
  }

  setStage(id, stage, target = 1) {
    this.quests[id] = { stage, target };
    this.hooks.onUpdate?.();
  }

  isComplete(id) {
    return this.quests[id]?.stage === "complete";
  }

  stage(id) {
    return this.quests[id]?.stage ?? 0;
  }

  /**
   * @param {{ id: string, min?: number, complete?: boolean }} req
   */
  meets(req) {
    if (!req?.id) return true;
    const q = this.quests[req.id];
    if (req.complete) return q?.stage === "complete";
    const min = req.min ?? 1;
    if (q?.stage === "complete") return true;
    return typeof q?.stage === "number" && q.stage >= min;
  }

  badges() {
    return Object.entries(this.quests)
      .filter(([, q]) => q.stage === "complete")
      .map(([id]) => id);
  }

  /** Whether the world already shows a step as done. */
  _stepDone({ flag, visited, played, bars, reservation, chips }) {
    const { session } = this;
    const rpg = session.ensureRpgState();
    if (flag) return Boolean(rpg.flags?.[flag]);
    if (visited) return Boolean(rpg.mapVisits?.[visited]);
    if (played) return played.some((id) => rpg.flags?.[`played_${id}`] || (session.activityStats[id]?.handsOrBets ?? 0) > 0);
    if (bars) return barsVisitedCount(session) >= bars;
    if (reservation) return Boolean(ensureHotel(session).foundReservation);
    if (chips) return session.wallet.balance >= chips;
    return false;
  }

  /** Story quests move one step at a time and never slip back. */
  _syncSteps(id) {
    const quest = this.quests[id];
    const { steps } = this.defs[id];
    if (!quest || quest.stage === "complete") return;
    let at = Number(quest.stage) || 0;
    while (at < steps.length && this._stepDone(steps[at].when)) at += 1;
    if (this._setProgress(id, at)) this.hooks.onUpdate?.();
  }

  /** The quest shown on screen: the player's pick, else the next story quest, else any open one. */
  tracked() {
    const open = Object.keys(this.quests).filter((id) => this.defs[id] && !this.isComplete(id));
    const picked = this.session.ensureRpgState().trackedQuest;
    if (open.includes(picked)) return picked;
    return open.find((id) => this.defs[id].steps) ?? open.find((id) => id !== "resort_completion") ?? open[0] ?? null;
  }

  track(id) {
    this.session.ensureRpgState().trackedQuest = id;
    this.hooks.onUpdate?.();
  }

  /**
   * What to do next, and where.
   * @returns {{ id: string, label: string, text: string, map?: string, npc?: string, stage: number, target: number } | null}
   */
  objective() {
    const id = this.tracked();
    if (!id) return null;
    const def = this.defs[id];
    const stage = Number(this.quests[id].stage) || 0;
    const step = def.steps?.[stage];
    return {
      id, label: def.label, stage, target: def.target ?? 1,
      text: step?.text ?? def.hint ?? "", map: step ? step.map : def.map, npc: step?.npc,
    };
  }

  /** "?" over the person the current step is about, "!" over anyone with a new quest. */
  markerFor(npcId) {
    const goal = this.objective();
    if (goal?.npc === npcId) return "?";
    return Object.entries(this.defs).some(([id, def]) => def.giver === npcId && !this.quests[id]) ? "!" : null;
  }

  /** Recompute every quest whose progress lives in shared session state. */
  syncDerived() {
    const session = this.session;
    syncDexFromSession(session);
    const rpg = session.ensureRpgState();

    const pc = ensurePoolComplex(session);
    this.setProgress("shark_photos", pc.sharkPhotos?.length ?? 0);
    this.setProgress("pool_vignettes", pc.unlockedEvents?.length ?? 0);

    const hotel = ensureHotel(session);
    const ra = ensureRoomAmenities(hotel);
    this.setProgress("room_vignettes", ra.unlockedEvents?.length ?? 0);

    const amenities = ensureAmenities(session);
    this.setProgress("sky_bridge_haul", amenities.purchasedItems?.length ?? 0);
    this.setProgress("bar_crawl", barsVisitedCount(session, amenities));

    this.setProgress("jackpot_hunt", dexProgress(session, "slots").found);
    // "Meet the Pit" counts the rotating dealers, not the wider staff
    // dex (which also contains hosts, clerks, and lifeguards).
    this.setProgress("dealer_meet_and_greet", DEALER_ROSTER
      .filter((dealer) => hasDexEntry(session, "staff", dealer.id)).length);
    this.setProgress("egg_hunt", Object.keys(rpg.eggs ?? {}).length);
    this.setProgress("resort_completion", getResortCompletion(session).percent);
    if (rpg.flags?.played_blackjack) this.setProgress("dana_lucky_hand", 1);
    for (const [id, def] of Object.entries(this.defs)) if (def.steps) this._syncSteps(id);
  }

  /** @returns {{ id: string, label: string, hint: string, stage: number|string, target: number, complete: boolean }[]} */
  entries() {
    return Object.entries(this.quests).map(([id, q]) => {
      const def = this.defs[id] ?? {};
      return {
        id,
        label: def.label ?? id,
        hint: def.hint ?? "",
        reward: rewardText(def),
        steps: def.steps?.map((step) => step.text) ?? null,
        stage: q.stage,
        target: q.target ?? def.target ?? 1,
        complete: q.stage === "complete",
      };
    });
  }

  /**
   * Quests in the registry the player has not accepted yet, with the NPC who
   * hands them out: the quest log doubles as a to-do list of people to meet.
   * @returns {{ id: string, label: string, hint: string, giver: string, giverId: string }[]}
   */
  available() {
    return Object.entries(this.defs)
      .filter(([id]) => !this.quests[id])
      .map(([id, def]) => ({
        id,
        label: def.label ?? id,
        hint: def.hint ?? "",
        giver: def.giverName ?? def.giver ?? "",
        giverId: def.giver ?? "",
      }));
  }
}
