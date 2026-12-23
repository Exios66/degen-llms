import {
  fmtChips,
  saveSlot,
  keepGuestVisit,
  defaultRpgState,
  bootstrapSessionForRpg,
  hasLegacyArchetypePick,
} from "../../../js/core.js";
import { defaultAppearance, normalizeAppearance } from "./CharacterAppearance.js";

/**
 * Decide once whether a save's guest type was an explicit choice.
 *
 * Saves from before `archetypeChosen` existed that have already walked the
 * overworld, or that carry a non-default guest type, went through the
 * character creator, so their guest type counts. Anything else entering the
 * overworld with the flag unset (a terminal-only blob whose default archetype
 * skipped the creator) is recorded as `false`, so the first room visit can't
 * promote it to a chosen perk on the next load.
 * @param {{ archetype?: string | null, archetypeChosen?: boolean | null, mapVisits?: Record<string, number> }} rpg
 */
export function settleArchetypeChoice(rpg) {
  if (rpg.archetypeChosen == null) {
    rpg.archetypeChosen = Object.keys(rpg.mapVisits ?? {}).length > 0 || hasLegacyArchetypePick(rpg);
  }
  return rpg.archetypeChosen;
}

/**
 * Persist RPG position/state alongside the shared casino save library.
 */
export class SaveAdapter {
  /**
   * @param {import("../../../js/core.js").PlayerSession} session
   */
  constructor(session) {
    this.session = session;
  }

  get rpg() {
    return this.session.ensureRpgState();
  }

  updatePosition(x, y, mapId = "main_resort") {
    const rpg = this.rpg;
    rpg.x = x;
    rpg.y = y;
    rpg.mapId = mapId;
  }

  setFlag(flag, value = true) {
    this.rpg.flags[flag] = value;
  }

  hasFlag(flag) {
    return Boolean(this.rpg.flags[flag]);
  }

  persist() {
    if (this.session.slotId == null) {
      keepGuestVisit(this.session);
    } else {
      saveSlot(this.session);
      const rpg = this.rpg;
      this._persistedPosition = `${rpg.mapId}:${rpg.x},${rpg.y}`;
    }
  }

  /**
   * Autosave the player's tile, but only when it actually changed.
   *
   * The overworld autosaves every couple of seconds; a guest standing still has
   * nothing new to write, and each save serialises the whole session.
   * @returns {boolean} whether a write happened
   */
  persistPosition(x, y, mapId = "main_resort") {
    const rpg = this.rpg;
    const key = `${mapId}:${x},${y}`;
    if (this._persistedPosition === key && rpg.x === x && rpg.y === y && rpg.mapId === mapId) {
      return false;
    }
    this.updatePosition(x, y, mapId);
    this.persist();
    return true;
  }

  hudLines() {
    return {
      name: this.session.playerName,
      chips: fmtChips(this.session.wallet.balance),
      slot: this.session.slotLabel || (this.session.slotId ? `Slot ${this.session.slotId}` : "Guest"),
    };
  }
}

export function initSessionRpg(session, spawn = null, { allowDefaultArchetype = true } = {}) {
  bootstrapSessionForRpg(session);
  const rpg = session.rpg;
  if (spawn) {
    rpg.x = spawn.x;
    rpg.y = spawn.y;
  }
  if (!rpg.playerSprite) {
    rpg.playerSprite = "weekend_warrior";
  }
  if (!rpg.archetype && allowDefaultArchetype) {
    rpg.archetype = rpg.playerSprite || "weekend_warrior";
  }
  if (!rpg.appearance && (rpg.archetype || allowDefaultArchetype)) {
    rpg.appearance = defaultAppearance(rpg.archetype || rpg.playerSprite || "weekend_warrior");
  } else if (rpg.appearance) {
    rpg.appearance = normalizeAppearance(rpg);
  }
  return session;
}

export { defaultRpgState };
