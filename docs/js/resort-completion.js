/** How much of the resort a guest has seen, and what the resort pays for it. */

import { TransactionKind } from "./core.js";
import { TV_CHANNELS, ROOM_EVENTS, ROOM_SERVICE_MENU, ensureRoomAmenities } from "./room-amenities.js";
import { POOL_EVENTS, ensurePoolComplex } from "./pool-complex.js";
import { ensureHotel } from "./hotel.js";
import { hasSigned } from "./guest-directory.js";
import { DINING_EGGS, ensureDining } from "./dining.js";
import { ALL_SHOP_STORES, ensureAmenities, storeForItem } from "./casino-amenities.js";
import { BAR_VENUES, ensureBar } from "./bar.js";
import { SPA_TREATMENTS } from "./spa.js";
import { STRIP_DESTINATIONS, ensureStripTravel } from "./strip-destinations.js";

const size = (table) => Object.keys(table).length;

/** Comp chips for reaching each share of the list, once each. */
export const COMPLETION_REWARDS = [
  { at: 25, chips: 100 },
  { at: 50, chips: 250 },
  { at: 75, chips: 750 },
  { at: 100, chips: 2500 },
];

function countItems(session) {
  const ra = ensureRoomAmenities(ensureHotel(session));
  const amenities = ensureAmenities(session);
  const bars = Object.values(ensureBar(session).venueVisits).filter((n) => n > 0).length;
  const stores = new Set(amenities.purchasedItems.map((id) => storeForItem(id)?.id).filter(Boolean)).size;
  return [
    { id: "room_events", label: "Room stories", current: ra.unlockedEvents.length, total: size(ROOM_EVENTS), view: "hotel-room-events" },
    { id: "tv_channels", label: "TV channels", current: ra.channelsWatched.length, total: size(TV_CHANNELS), view: "hotel-room-tv" },
    { id: "room_service", label: "Room service dishes", current: ra.dishes.length, total: size(ROOM_SERVICE_MENU), view: "hotel-room-decisions" },
    { id: "balcony", label: "Balcony at night", current: (session.balconySmoke?.visits ?? 0) > 0 ? 1 : 0, total: 1, view: "hotel-room" },
    { id: "pool_events", label: "Pool stories", current: ensurePoolComplex(session).unlockedEvents.length, total: size(POOL_EVENTS), view: "pool-complex" },
    { id: "spa", label: "Spa treatments", current: amenities.spa.tried.length, total: SPA_TREATMENTS.length, view: "spa-menu" },
    { id: "bars", label: "Bars", current: bars, total: BAR_VENUES.length, view: "bar-select" },
    { id: "dining_eggs", label: "Dining stories", current: ensureDining(session).unlockedEggs.length, total: size(DINING_EGGS), view: "hotel-dining" },
    { id: "club", label: "The Velvet Ledger", current: (session.gentlemansClub?.visits ?? 0) > 0 ? 1 : 0, total: 1, view: "gentlemans-club" },
    { id: "shops", label: "Shops bought from", current: stores, total: ALL_SHOP_STORES.length, view: "mall-lobby" },
    { id: "strip", label: "Strip resorts", current: ensureStripTravel(session).visits.length, total: size(STRIP_DESTINATIONS) - 1, view: "strip-limo" },
    { id: "guest_book", label: "Guest book", current: hasSigned(session.playerName?.trim() || "Guest") ? 1 : 0, total: 1, view: "hotel-guest-directory" },
  ].map((item) => ({ ...item, current: Math.min(item.current, item.total) }));
}

const TAGLINES = [
  [100, "Every corner of the resort. The sharks nod."],
  [75, "Nearly a legend. One more bad decision."],
  [40, "Halfway through a very good story."],
  [0, "The resort awaits your questionable choices."],
];

/** @param {import("./core.js").PlayerSession} session */
export function getResortCompletion(session) {
  const items = countItems(session);
  const earned = items.reduce((sum, item) => sum + item.current, 0);
  const possible = items.reduce((sum, item) => sum + item.total, 0);
  const percent = Math.floor((earned / possible) * 100);
  const claimed = ensureAmenities(session).completionClaims;
  return {
    items,
    earned,
    possible,
    percent,
    isComplete: earned >= possible,
    tagline: TAGLINES.find(([at]) => percent >= at)[1],
    rewards: COMPLETION_REWARDS.map((reward) => ({ ...reward, claimed: claimed.includes(reward.at), ready: percent >= reward.at && !claimed.includes(reward.at) })),
  };
}

/** Pay every reward that is ready. @returns {number} chips paid */
export function claimCompletionRewards(session) {
  const ready = getResortCompletion(session).rewards.filter((reward) => reward.ready);
  const chips = ready.reduce((sum, reward) => sum + reward.chips, 0);
  if (!chips) return 0;
  session.amenities.completionClaims.push(...ready.map((reward) => reward.at));
  session.wallet.credit(chips, "hotel", "Resort explorer reward", TransactionKind.COMP);
  return chips;
}

/** Finding every room story signs the lobby guest book for you. */
export function maybeAutoSignGuestBook(session, playerName) {
  const ra = ensureRoomAmenities(ensureHotel(session));
  if (ra.unlockedEvents.length < size(ROOM_EVENTS) || hasSigned(playerName)) return null;
  return { name: playerName, note: "Found every story the room had to tell. The bay remembers." };
}
