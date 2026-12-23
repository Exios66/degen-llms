/**
 * VIP venue gates — High Limit salon, Foundation Room / Noir lounge,
 * and the Gentleman's Club (Velvet Ledger).
 * Keep chip thresholds aligned with docs/rpg/GDD.md where noted.
 */

import { tierForWagered } from "./rewards.js";
import { tierIndex } from "./rewards-perks.js";
import { getEffectiveLifetimeWagered } from "./resort-bridge.js";
import { getRapport } from "./phone-rapport.js";
import { getIntoxicationSummary, isHeightenedIntoxication } from "./intoxication-effects.js";
import { salonChipMinForSession } from "./archetype-perks.js";

export {
  GENTLEMANS_CLUB_MIN_REWARDS_TIER_IDX,
  canEnterGentlemansClub,
} from "./gentlemans-club.js";

/** @readonly */
export const HIGH_LIMIT_SALON_CHIP_MIN = 10_000;

/** Stake tier ids that qualify for the salon velvet rope. */
export const SALON_STAKE_TIER_IDS = ["high_limit", "401k_contribution", "no_limit"];

/** MGM Rewards tier index for Noir (Foundation Room). */
export const FOUNDATION_MIN_REWARDS_TIER_IDX = 4;

/** Minimum host rapport OR intox path for Foundation Room entry. */
export const FOUNDATION_MIN_HOST_RAPPORT = 15;

/**
 * Salon chip floor for this session: 10,000, or 5,000 for a High Roller
 * chosen in the resort walk (see archetype-perks.js).
 * @param {import("./core.js").PlayerSession} session
 */
export function highLimitSalonChipMin(session) {
  return salonChipMinForSession(session, HIGH_LIMIT_SALON_CHIP_MIN);
}

/**
 * @param {import("./core.js").PlayerSession} session
 * @param {{ id: string } | null} stakeTier
 */
export function canEnterHighLimitSalon(session, stakeTier) {
  const balance = session.wallet?.balance ?? 0;
  const hasMarker = Boolean(session.bank?.resortPerks?.high_limit_marker);
  const chipMin = highLimitSalonChipMin(session);
  if (balance < chipMin && !hasMarker) {
    return {
      ok: false,
      reason: `High Limit salon requires at least ${chipMin.toLocaleString()} chips on the floor (or an offshore High Limit marker).`,
    };
  }
  const tierId = stakeTier?.id;
  return {
    ok: true,
    needsStakeAssign: !tierId || !SALON_STAKE_TIER_IDS.includes(tierId),
    hasMarker,
  };
}

/**
 * @param {import("./core.js").PlayerSession} session
 */
export function canEnterFoundationRoom(session) {
  const rewardsTier = tierForWagered(getEffectiveLifetimeWagered(session));
  const rewardsIdx = tierIndex(rewardsTier.id);
  if (rewardsIdx < FOUNDATION_MIN_REWARDS_TIER_IDX) {
    return {
      ok: false,
      reason: `The Foundation Room opens to Noir members and above. You are ${rewardsTier.label} for now.`,
    };
  }

  const intox = getIntoxicationSummary(session);
  const buzzed = isHeightenedIntoxication(session) || intox.level >= 2;
  const hostRapport = getRapport(session, "host_representative");
  const calls = session.hotel?.roomAmenities?.phoneCalls ?? [];
  const calledFoundation = calls.includes("foundation_room");
  const roomType = session.hotel?.roomType;
  const suiteOrBetter = roomType === "suite" || roomType === "penthouse";

  const vipRetainer = Boolean(session.bank?.resortPerks?.vip_host_retainer);

  // Any one social/atmosphere path opens the rope for Noir+ members.
  if (
    hostRapport >= FOUNDATION_MIN_HOST_RAPPORT
    || buzzed
    || calledFoundation
    || suiteOrBetter
    || vipRetainer
  ) {
    return {
      ok: true,
      rewardsTier,
      hostRapport,
      buzzed,
      calledFoundation,
      suiteOrBetter,
      vipRetainer,
    };
  }

  return {
    ok: false,
    reason: "The rope stays closed tonight. Get to know your host, call the Foundation Room from your suite phone, upgrade to a suite, loosen up at the bar, or buy a VIP host retainer offshore.",
  };
}
