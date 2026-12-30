/**
 * Pixel-RPG guest-type (archetype) perks, applied by the shared casino engine.
 *
 * A perk only applies when the player explicitly picked a guest type in the
 * resort walk's character creator (`rpg.archetypeChosen === true`). The
 * `archetype: "weekend_warrior"` that defaultRpgState() fills in for every
 * session is a sprite default, not a choice, so terminal-only sessions get no
 * perk. Once a guest type is chosen, the mid-game wardrobe changes appearance
 * only, so perks cannot be swapped around (a save that never chose one may
 * pick it there, once).
 *
 * Dependency-free on purpose: bank-account.js, venues.js and the slots
 * settle paths import it, and core.js imports those.
 */

/** Matches TransactionKind.COMP in core.js: promotional chips, not a win or buy-in. */
const COMP_KIND = "comp";

/** Salon floor for an explicitly chosen High Roller (everyone else: 10,000). */
export const HIGH_ROLLER_SALON_CHIP_MIN = 5_000;

/** Weekend Warrior: +10% on the first winning slot spin. */
export const FIRST_SPIN_BONUS_RATE = 0.1;

/**
 * Convention Goer: +10% bonus chips on cashier buy-ins of new money. Chips
 * cashed out from the floor to the offshore account and bought back are not
 * new money (see noteBankCashOut), so the round trip can't mint chips.
 */
export const BUY_IN_BONUS_RATE = 0.1;

/**
 * Perk copy shown in the RPG character creator. Every archetype id the
 * creator offers must have an entry here (scripts/smoke-test-rpg.mjs checks).
 */
export const ARCHETYPE_PERKS = {
  weekend_warrior: { perk: "+10% first slot spin payout" },
  high_roller: { perk: "High Limit access at 5,000 chips" },
  convention_goer: { perk: "10% buy-in bonus on new money" },
  local: { perk: "Back-hall shortcut unlocked" },
};

/**
 * The guest type the player chose in the RPG, or null when none was chosen
 * (terminal-only sessions, or RPG saves that never ran the creator).
 * @param {{ rpg?: { archetype?: string, archetypeChosen?: boolean } | null } | null | undefined} session
 * @returns {string | null}
 */
export function chosenArchetype(session) {
  const rpg = session?.rpg;
  if (!rpg || rpg.archetypeChosen !== true) return null;
  return Object.hasOwn(ARCHETYPE_PERKS, rpg.archetype) ? rpg.archetype : null;
}

/** @returns {boolean} */
export function hasArchetypePerk(session, archetypeId) {
  return chosenArchetype(session) === archetypeId;
}

/**
 * High Limit salon chip floor for this session.
 * @param {number} defaultMin the salon's normal floor
 */
export function salonChipMinForSession(session, defaultMin) {
  return hasArchetypePerk(session, "high_roller")
    ? Math.min(defaultMin, HIGH_ROLLER_SALON_CHIP_MIN)
    : defaultMin;
}

function perkState(session) {
  const rpg = session.rpg;
  if (!rpg.perkState || typeof rpg.perkState !== "object") rpg.perkState = {};
  return rpg.perkState;
}

/**
 * Weekend Warrior: pay +10% (rounded, at least 1 chip) on the first winning
 * slot spin, once per save. Call after the spin's own win is credited.
 * @param {number} win chips the spin paid
 * @returns {number} bonus chips credited (0 when the perk does not apply)
 */
export function applyFirstSpinBonus(session, win) {
  if (!(win > 0) || !hasArchetypePerk(session, "weekend_warrior")) return 0;
  const state = perkState(session);
  if (state.firstSpinBonusPaid) return 0;
  const bonus = Math.max(1, Math.round(win * FIRST_SPIN_BONUS_RATE));
  state.firstSpinBonusPaid = true;
  session.wallet.credit(bonus, "slots", `Weekend Warrior first-win bonus (+${Math.round(FIRST_SPIN_BONUS_RATE * 100)}%)`, COMP_KIND);
  return bonus;
}

/**
 * Remember chips cashed out from the floor to the offshore account. A later
 * bank buy-in spends this down first and earns no Convention Goer bonus on it.
 * Bookkeeping lives with the other perk state, so it needs an RPG blob.
 * @param {number} amount chips cashed out
 */
export function noteBankCashOut(session, amount) {
  if (!(amount > 0) || !session?.rpg) return;
  const state = perkState(session);
  state.bankCashedOut = (state.bankCashedOut ?? 0) + Math.floor(amount);
}

/**
 * Convention Goer: +10% bonus chips (rounded down) on a successful cashier
 * buy-in of new money. Outside funds always count; a bank buy-in counts only
 * for the part beyond chips previously cashed out to the bank.
 * @param {number} amount chips bought
 * @param {"outside_funds" | "from_bank"} [source] buyInForSession's outcome
 * @returns {number} bonus chips credited (0 when the perk does not apply)
 */
export function applyBuyInBonus(session, amount, source = "outside_funds") {
  if (!(amount > 0) || !hasArchetypePerk(session, "convention_goer")) return 0;
  let eligible = amount;
  if (source === "from_bank") {
    const state = perkState(session);
    const recycled = Math.min(amount, state.bankCashedOut ?? 0);
    state.bankCashedOut = (state.bankCashedOut ?? 0) - recycled;
    eligible = amount - recycled;
  }
  const bonus = Math.floor(eligible * BUY_IN_BONUS_RATE);
  if (bonus <= 0) return 0;
  session.wallet.credit(bonus, "cashier", `Convention Goer buy-in bonus (+${Math.round(BUY_IN_BONUS_RATE * 100)}%)`, COMP_KIND);
  return bonus;
}
