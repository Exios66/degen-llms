/** Cross-resort requirement checks — room, pool, shopping, rewards tier. */

import { ensureAmenities } from "./casino-amenities.js";
import { ensurePoolComplex } from "./pool-complex.js";
import { ensureHotel } from "./hotel.js";
import { tierForWagered, totalWageredFromWallet } from "./rewards.js";
import { tierIndex } from "./rewards-perks.js";

function hasAll(haystack, needles) {
  return needles.every((n) => haystack.includes(n));
}

/** Lifetime wager used for tier gates — wallet is source of truth when rewards lag. */
export function getEffectiveLifetimeWagered(session) {
  const rewardsWagered = session.rewards?.lifetimeWagered ?? 0;
  const walletWagered = totalWageredFromWallet(session.wallet) ?? 0;
  return Math.max(rewardsWagered, walletWagered);
}

/** @param {import("./core.js").PlayerSession} session */
export function getSessionTierIndex(session) {
  return tierIndex(tierForWagered(getEffectiveLifetimeWagered(session)).id);
}

/**
 * Evaluate shared resort requirements used by room and pool events.
 * @param {import("./core.js").PlayerSession} session
 * @param {object} req
 * @param {object} [ctx]
 * @param {object} [ctx.hotel]
 * @param {object} [ctx.roomAmenities]
 */
export function resortRequirementsMet(session, req, ctx = {}) {
  if (!req) return true;
  const hotel = ctx.hotel ?? ensureHotel(session);
  const ra = ctx.roomAmenities ?? hotel.roomAmenities ?? {};
  const pc = ensurePoolComplex(session);
  const amenities = ensureAmenities(session);

  if (req.poolZones && !hasAll(pc.visitedZones ?? [], req.poolZones)) return false;
  if (req.poolEvents && !hasAll(pc.unlockedEvents ?? [], req.poolEvents)) return false;
  if (req.roomEvents && !hasAll(ra.unlockedEvents ?? [], req.roomEvents)) return false;
  if (req.shoppingItems && !hasAll(amenities.purchasedItems ?? [], req.shoppingItems)) return false;
  if (req.minTierIndex != null && getSessionTierIndex(session) < req.minTierIndex) return false;
  if (req.roomTypes && !req.roomTypes.includes(hotel.roomType)) return false;
  return true;
}

/** What to try for each room story that has not happened yet. */
const EVENT_HINTS = {
  shark_whisperer: "Watch the shark channel with a snack from the minibar.",
  midnight_ocean: "Call Tokyo while the shark channel is on.",
  champagne_sunset: "Put the wave pool on TV and open something bubbly.",
  pool_party_vip: "Ask the concierge, pour champagne, then find the beach rave.",
  what_happens: "Two little vodkas, one call to your ex and some balcony air.",
  high_roller_crawl: "Take champagne to the neighbors, once you have a suite.",
  hangover_brunch: "This one follows a night you cannot quite remember.",
  buckingham_moment: "Dial a number you have never seen before.",
  steve_harvey_hotline: "Steve on TV and Pete on the phone, while you are ahead.",
  fight_night_suite: "The fight replay, Pete on the phone and a suite to shout in.",
  foundation_after_dark: "For Noir members in the penthouse. Ring the Foundation Room.",
  velvet_ledger_night: "Gold members can ring the Velvet Ledger from the room.",
  sky_bridge_haul: "Walk the sky bridge, buy a bath bomb and air out on the balcony.",
  eleven_acres_hangover: "See every corner of the pool complex, then order brunch.",
  chapel_wrong_turn: "A wrong number, and then a wedding chapel.",
  convention_survival: "The news, an energy drink and the sign on your door.",
  butler_turn_down: "Let the penthouse butler turn down the bed.",
  telescope_strip: "Point the penthouse telescope at the sportsbook.",
};

export const hintForEvent = (eventId) => EVENT_HINTS[eventId] ?? "Keep looking around the resort.";
