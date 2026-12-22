import { secureRandomInt, fmtChips, TransactionKind } from "./core.js";
import { defaultRewardsState } from "./rewards.js";
import { getSessionTierIndex } from "./resort-bridge.js";
import { consumeFoodComaFlag } from "./dining.js";
import { getIntoxicationLevel } from "./intoxication-effects.js";
import { hasMood, perkTotal } from "./casino-amenities.js";
import {
  syncWorldCycle,
  locateReservationViaPhone,
  confirmReservationAtDesk,
  reservationAccessMet,
  reservationStatusMessage,
  settleHotelOverdue,
  getWorldCycleSummary,
  canAccessHotelRoom,
  grantRoomKeyIfReservationReady,
  hasBooking,
  ensureWorldCycle,
  getDailyChargeTotal,
} from "./world-cycle.js";

function resolveRewards(session, rewardsTracker) {
  if (rewardsTracker?.ensureRewards) return rewardsTracker.ensureRewards();
  if (!session.rewards) {
    session.rewards = defaultRewardsState();
    return session.rewards;
  }
  const defaults = defaultRewardsState();
  const rewards = session.rewards;
  if (!Array.isArray(rewards.unlockedComps)) rewards.unlockedComps = [...defaults.unlockedComps];
  if (!Array.isArray(rewards.redeemedComps)) rewards.redeemedComps = [];
  if (!Array.isArray(rewards.notifications)) rewards.notifications = [...defaults.notifications];
  return rewards;
}

function redeemRoomComp(session, rewardsTracker, compId) {
  if (rewardsTracker?.redeemComp) {
    rewardsTracker.redeemComp(compId);
    return;
  }
  const rewards = resolveRewards(session, rewardsTracker);
  if (!rewards.unlockedComps.includes(compId) || rewards.redeemedComps.includes(compId)) return;
  rewards.redeemedComps.push(compId);
}

/** @typedef {"mandalay_bay"} PropertyId */
/** @typedef {"standard" | "suite" | "penthouse"} RoomTypeId */

export const PROPERTIES = {
  mandalay_bay: {
    id: "mandalay_bay",
    name: "Mandalay Bay",
    tagline: "Eleven acres of pool, a shark reef and championship boxing",
    wings: ["south", "east", "sky"],
  },
};

export const ROOM_TYPES = {
  standard: {
    id: "standard",
    label: "Deluxe King",
    wing: "south",
    floor: 23,
    description: "One king bed, a balcony door and a view across the pools.",
    compId: "room_night",
    upgradeFee: 0,
    features: ["King bed", "Balcony over the pools", "Minibar and television"],
  },
  suite: {
    id: "suite",
    label: "Panorama Suite",
    wing: "east",
    floor: 31,
    description: "Floor-to-ceiling windows and a living room of its own.",
    compId: "suite_upgrade",
    upgradeFee: 500,
    features: ["Separate living room", "Strip view on two sides", "The Foundation Room line on your phone", "Opens the Gentleman's Club"],
  },
  penthouse: {
    id: "penthouse",
    label: "Chairman Penthouse",
    wing: "sky",
    floor: 62,
    description: "The whole top corner of the tower. The elevator needs its own elevator.",
    compId: "penthouse_fantasy",
    upgradeFee: 2000,
    features: ["Butler turn-down service", "Telescope on the balcony", "Parking on the house", "Everything in the suite"],
  },
};

/** Three choices on the way up. The right one follows the wing and floor on the key. */
const HALLWAY_BEATS = [
  {
    id: "elevator",
    text: "The elevator dings and a couple in matching robes steps out with slot cups. Three ways on from here.",
    choices: (hotel) => [
      { label: "Left, past the convention center", wing: "west", quip: "You pass a ballroom where a keynote on synergy is under way. Your room is not here." },
      { label: `Right, toward the ${hotel.wing} tower sign`, wing: hotel.wing, quip: null },
      { label: "Straight on, along the shark mural", wing: "reef", quip: "The mural winks. Sharks do not give directions." },
    ],
  },
  {
    id: "ice_machine",
    text: "An ice machine hums like a slot reel. The gold elevator waits with its doors open.",
    choices: (hotel) => [
      { label: `Take the gold elevator to floor ${hotel.floor}`, wing: hotel.wing, quip: null },
      { label: "Ask the ice machine", wing: "ice", quip: "It dispenses ice and disappointment. No clues." },
      { label: "Follow the housekeeping cart", wing: "service", quip: "The cart turns through a staff door. A badge beeps. You retreat." },
    ],
  },
  {
    id: "carpet",
    text: "The carpet pattern repeats. You are either close or having a moment of deja vu.",
    choices: (hotel) => [
      { label: `Look for room ${hotel.roomNumber}`, wing: hotel.wing, quip: null },
      { label: "Ask a passing tourist", wing: "tourist", quip: "\"I came for the wave pool,\" they say, and wander off." },
      { label: "Sit down and reconsider life", wing: "existential", quip: "The carpet is supportive emotionally, not geographically." },
    ],
  },
];

export const HALLWAY_LENGTH = HALLWAY_BEATS.length;

/** What this stay has included so far; it decides the stars at checkout. */
export function defaultStay(overrides = {}) {
  return { nights: 0, service: 0, spa: 0, tips: 0, wake: 0, evicted: false, ...overrides };
}

export function defaultHotelState(overrides = {}) {
  const wing = overrides.wing ?? "south";
  const floor = overrides.floor ?? ROOM_TYPES.standard.floor;
  const roomNumber = overrides.roomNumber ?? generateRoomNumber(floor);
  return {
    propertyId: "mandalay_bay",
    reservationCode: overrides.reservationCode ?? `MB-${secureRandomInt(1000, 9999)}`,
    roomType: overrides.roomType ?? "standard",
    wing,
    floor,
    roomNumber,
    nightsRemaining: overrides.nightsRemaining ?? 2,
    foundReservation: overrides.foundReservation ?? false,
    /** Key is active once today's check-in requirement is met (phone/desk). */
    roomKeyActive: overrides.roomKeyActive ?? false,
    /** True only after the hallway mini-game (or an explicit skip) reaches the door. */
    reachedRoom: overrides.reachedRoom ?? false,
    hallwayProgress: overrides.hallwayProgress ?? 0,
    hallwayLog: overrides.hallwayLog ?? [],
    /** The last thing the hallway said: { ok, text }. */
    hallwayNote: overrides.hallwayNote ?? null,
    /** What has been said at the front desk today: { who, ok, text }[]. */
    carmenDeskLog: overrides.carmenDeskLog ?? [],
    frontDeskVisits: overrides.frontDeskVisits ?? 0,
    resortTime: overrides.resortTime ?? 0,
    folioReviewed: overrides.folioReviewed ?? false,
    /** Late checkout is offered once a stay; pending until the next dawn. */
    lateCheckoutUsed: overrides.lateCheckoutUsed ?? false,
    lateCheckoutPending: overrides.lateCheckoutPending ?? false,
    /** Resort day on which a held key works without a new check-in. */
    keyHeldForDay: overrides.keyHeldForDay ?? null,
    stay: defaultStay(overrides.stay),
    lastStay: overrides.lastStay ?? null,
    staysCompleted: overrides.staysCompleted ?? 0,
    reservationConfirmedDesk: overrides.reservationConfirmedDesk ?? false,
    roomEvicted: overrides.roomEvicted ?? false,
    roomAmenities: overrides.roomAmenities ?? {
      tvChannel: null,
      channelsWatched: [],
      minibarPurchases: [],
      minibarTab: 0,
      phoneCalls: [],
      decisions: [],
      unlockedEvents: [],
      eventLog: [],
      folioCharges: [],
      amenityActions: 0,
      wakeUpScheduled: false,
      checkedOut: false,
    },
    ...overrides,
  };
}

function generateRoomNumber(floor) {
  return floor * 1000 + secureRandomInt(10, 38);
}

export function getRoomType(hotel) {
  return ROOM_TYPES[hotel.roomType] ?? ROOM_TYPES.standard;
}

export function getProperty(hotel) {
  return PROPERTIES[hotel.propertyId] ?? PROPERTIES.mandalay_bay;
}

export function reservationHint(hotel) {
  const room = getRoomType(hotel);
  return `${room.label}, ${hotel.wing} tower, floor ${hotel.floor}, room ${hotel.roomNumber}. Confirmation ${hotel.reservationCode}.`;
}

export function sessionNetChips(session) {
  return session.wallet?.netSession ?? 0;
}

export function isNetPositive(session) {
  return sessionNetChips(session) > 0;
}

/**
 * @param {import("./core.js").PlayerSession} session
 */
export function ensureHotel(session) {
  if (!session.hotel) {
    session.hotel = defaultHotelState();
  }
  syncWorldCycle(session);
  return session.hotel;
}

export function attachHotelToSession(session, data) {
  if (data.hotel) {
    session.hotel = { ...defaultHotelState(), ...data.hotel, stay: defaultStay(data.hotel.stay) };
    return;
  }
  ensureHotel(session);
}

/** Reveal reservation via phone (MGM Rewards): requirement varies by in-game day. */
export function findReservation(session) {
  return locateReservationViaPhone(session);
}

/** Front desk reservation confirmation: requirement varies by in-game day. */
export function findReservationAtDesk(session) {
  return confirmReservationAtDesk(session);
}

export {
  getWorldCycleSummary,
  settleHotelOverdue,
  reservationStatusMessage,
  canAccessHotelRoom,
  grantRoomKeyIfReservationReady,
};

/**
 * Take one of the three ways on. The answer stays in `hotel.hallwayNote`.
 * @returns {{ success: boolean, quip?: string, done?: boolean }}
 */
export function hallwayChoice(session, choiceIndex) {
  const result = walkHallway(session, choiceIndex);
  session.hotel.hallwayNote = { ok: result.success, text: result.quip };
  return result;
}

function walkHallway(session, choiceIndex) {
  const hotel = ensureHotel(session);
  if (hotel.roomEvicted || session.worldCycle?.roomEvicted) {
    return { success: false, quip: "Your key is off until you settle the overdue charges at the front desk." };
  }
  if (!reservationAccessMet(session)) {
    return { success: false, quip: reservationStatusMessage(session) };
  }
  const beat = HALLWAY_BEATS[hotel.hallwayProgress];
  if (!beat) {
    hotel.reachedRoom = true;
    return { success: true, done: true, quip: `You found room ${hotel.roomNumber}. The key card works on the third try.` };
  }
  const pick = beat.choices(hotel)[choiceIndex];
  if (!pick) return { success: false, quip: "Pick a direction." };
  hotel.hallwayLog.push(pick.label);
  // Food coma from resort dining: zig when you should've zagged, once.
  if (consumeFoodComaFlag(session)) {
    return { success: false, quip: pick.quip ?? "Food coma. You drift toward the ice machines instead. Try again." };
  }
  if (pick.wing !== hotel.wing || pick.quip) return { success: false, quip: pick.quip ?? "Dead end." };
  hotel.hallwayProgress += 1;
  if (hotel.hallwayProgress < HALLWAY_BEATS.length) return { success: true, quip: "That felt right. Onward." };
  hotel.reachedRoom = true;
  return { success: true, done: true, quip: `Room ${hotel.roomNumber}. Home, for now.` };
}

export function currentHallwayBeat(session) {
  const hotel = ensureHotel(session);
  if (hotel.reachedRoom) return null;
  const beat = HALLWAY_BEATS[hotel.hallwayProgress];
  return beat ? { ...beat, step: hotel.hallwayProgress } : null;
}

export const ROOM_RANK = { standard: 0, suite: 1, penthouse: 2 };

function hasComp(session, rewardsTracker, compId) {
  const rewards = resolveRewards(session, rewardsTracker);
  return rewards.unlockedComps.includes(compId) && !rewards.redeemedComps.includes(compId);
}

/**
 * What moving into a better room would take right now.
 * @returns {{ ok: boolean, cost: number, comp: boolean, reason: string }}
 */
export function roomTierTerms(session, targetType, rewardsTracker) {
  const target = ROOM_TYPES[targetType];
  if (!target.upgradeFee) return { ok: true, cost: 0, comp: false, reason: "" };
  if (hasComp(session, rewardsTracker, target.compId)) return { ok: true, cost: 0, comp: true, reason: "Your comp covers it." };
  if (!isNetPositive(session)) return { ok: false, cost: target.upgradeFee, comp: false, reason: "Get ahead on the casino floor or earn the comp first." };
  if (session.wallet.balance < target.upgradeFee) return { ok: false, cost: target.upgradeFee, comp: false, reason: `You need ${fmtChips(target.upgradeFee)} in chips.` };
  return { ok: true, cost: target.upgradeFee, comp: false, reason: "" };
}

function payRoomTier(session, targetType, terms, rewardsTracker) {
  if (terms.comp) redeemRoomComp(session, rewardsTracker, ROOM_TYPES[targetType].compId);
  else if (terms.cost > 0) session.wallet.debit(terms.cost, "hotel", `${ROOM_TYPES[targetType].label} upgrade`);
}

/** @returns {{ ok: boolean, message: string }} */
export function upgradeRoom(session, targetType, rewardsTracker) {
  const hotel = ensureHotel(session);
  const target = ROOM_TYPES[targetType];
  if (!target) return { ok: false, message: "Unknown room type." };
  if (!hasBooking(hotel)) return { ok: false, message: "You have checked out. Book a room first." };
  if (ROOM_RANK[targetType] <= (ROOM_RANK[hotel.roomType] ?? 0)) {
    return {
      ok: false,
      message: hotel.roomType === targetType
        ? `You are already in the ${target.label}.`
        : `The ${target.label} is a step down from your room. Upgrades only go up.`,
    };
  }
  const terms = roomTierTerms(session, targetType, rewardsTracker);
  if (!terms.ok) return { ok: false, message: terms.reason };
  payRoomTier(session, targetType, terms, rewardsTracker);
  applyRoomUpgrade(hotel, targetType, target);
  return {
    ok: true,
    message: `${terms.comp ? "Your comp covered it" : `You paid ${fmtChips(terms.cost)}`}. Welcome to the ${target.label}, room ${hotel.roomNumber} on floor ${target.floor}.`,
  };
}

function applyRoomUpgrade(hotel, targetType, target) {
  const hadRoomAccess = hotel.reachedRoom || hotel.roomKeyActive;
  hotel.roomType = targetType;
  hotel.wing = target.wing;
  hotel.floor = target.floor;
  hotel.roomNumber = generateRoomNumber(target.floor);
  hotel.hallwayProgress = 0;
  hotel.hallwayLog = [];
  hotel.hallwayNote = null;
  if (hadRoomAccess) {
    hotel.foundReservation = true;
    hotel.reservationConfirmedDesk = true;
    hotel.roomKeyActive = true;
    hotel.reachedRoom = false;
  } else {
    hotel.foundReservation = false;
    hotel.reservationConfirmedDesk = false;
    hotel.roomKeyActive = false;
    hotel.reachedRoom = false;
  }
}

/** Auto-apply suite/penthouse when Noir or Chairman tier is reached. */
export function applyPromotedTierRoomUpgrade(session, tierId, rewardsTracker) {
  const hotel = ensureHotel(session);
  if (tierId === "noir" && hotel.roomType === "standard") {
    return upgradeRoom(session, "suite", rewardsTracker);
  }
  if (tierId === "chairman" && hotel.roomType !== "penthouse") {
    return upgradeRoom(session, "penthouse", rewardsTracker);
  }
  return null;
}

/** Skip hallway once the key is active (Carmen or lobby courtesy). */
export function useRoomKeyToDoor(session) {
  if (!canAccessHotelRoom(session)) {
    return { ok: false, message: reservationStatusMessage(session) };
  }
  const hotel = ensureHotel(session);
  if (!hotel.roomKeyActive && !grantRoomKeyIfReservationReady(session)) {
    return { ok: false, message: "Your key is not active yet. Finish today's check-in first." };
  }
  hotel.roomKeyActive = true;
  hotel.reachedRoom = true;
  return {
    ok: true,
    message: `The key works on the first try. Room ${hotel.roomNumber}. Carmen pretends not to be impressed.`,
  };
}

/** Adding a night costs this much on top of the nightly rate. */
export const EXTRA_NIGHT_FEE = 150;

/**
 * Add nights. After checkout this also gives the room back.
 * @returns {{ ok: boolean, message: string }}
 */
export function extendStay(session, nights = 1, rewardsTracker) {
  if (!Number.isSafeInteger(nights) || nights <= 0) return { ok: false, message: "Nights must be a positive whole number." };
  const hotel = ensureHotel(session);
  const comp = nights === 1 && hasComp(session, rewardsTracker, "room_night");
  const cost = EXTRA_NIGHT_FEE * nights;
  if (comp) redeemRoomComp(session, rewardsTracker, "room_night");
  else if (!session.wallet.debit(cost, "hotel", `Extra ${nights === 1 ? "night" : `${nights} nights`}`)) {
    return { ok: false, message: `You need ${fmtChips(cost)} to add ${nights === 1 ? "a night" : `${nights} nights`}.` };
  }
  hotel.nightsRemaining += nights;
  if (!hasBooking(hotel)) openStay(hotel);
  if (!comp) recordCharge(hotel, "Extra night", cost, "room");
  return { ok: true, message: `${comp ? "Your room comp covered it" : `You paid ${fmtChips(cost)}`}. ${nightsText(hotel.nightsRemaining)} left on your stay.` };
}

export const nightsText = (n) => `${n} night${n === 1 ? "" : "s"}`;

function recordCharge(hotel, label, amount, kind = "service", day = null) {
  hotel.roomAmenities ??= {};
  (hotel.roomAmenities.folioCharges ??= []).push({ label, amount, kind, day });
}

/** Called by the resort clock when a night posts. */
export function addRoomNightToFolio(hotel, day, amount) {
  hotel.stay ??= defaultStay();
  hotel.stay.nights += 1;
  recordCharge(hotel, `${getRoomType(hotel).label}, night of day ${day - 1}`, amount, "room", day);
}

/** Start a fresh folio on the room already in the guest's name. */
function openStay(hotel) {
  const ra = (hotel.roomAmenities ??= {});
  Object.assign(ra, { checkedOut: false, folioCharges: [], minibarTab: 0, wakeUpScheduled: false });
  hotel.stay = defaultStay();
  hotel.lateCheckoutUsed = false;
  hotel.lateCheckoutPending = false;
  hotel.folioReviewed = false;
}

/**
 * What a new booking would cost. Unused nights from the last stay come first.
 * @returns {{ ok: boolean, reason: string, held: number, fee: number, extra: number, total: number, nightly: number, comp: boolean, roomNight: boolean }}
 */
export function quoteStay(session, roomType, nights, rewardsTracker) {
  const hotel = ensureHotel(session);
  const held = Math.min(hotel.nightsRemaining, nights);
  const keepsTier = ROOM_RANK[roomType] <= ROOM_RANK[hotel.roomType];
  const terms = keepsTier ? { ok: true, cost: 0, comp: false, reason: "" } : roomTierTerms(session, roomType, rewardsTracker);
  const roomNight = nights > held && hasComp(session, rewardsTracker, "room_night");
  const extra = EXTRA_NIGHT_FEE * Math.max(0, nights - held - (roomNight ? 1 : 0));
  const total = terms.cost + extra;
  const nightly = getDailyChargeTotal({ ...hotel, roomType }, getSessionTierIndex(session), session).total;
  const short = terms.ok && total > session.wallet.balance;
  return {
    ok: terms.ok && !short,
    reason: terms.ok ? (short ? `You need ${fmtChips(total)} in chips.` : "") : terms.reason,
    held, fee: terms.cost, extra, total, nightly, comp: terms.comp, roomNight,
  };
}

/** Book a new stay after checking out. @returns {{ ok: boolean, message: string }} */
export function bookStay(session, roomType, nights, rewardsTracker) {
  const target = ROOM_TYPES[roomType];
  if (!target) return { ok: false, message: "Unknown room type." };
  if (!Number.isSafeInteger(nights) || nights < 1 || nights > 7) return { ok: false, message: "Book between one and seven nights." };
  const hotel = ensureHotel(session);
  if (hasBooking(hotel)) return { ok: false, message: "You already have a room. Check out first." };
  const wc = ensureWorldCycle(session);
  if (wc.overdueBalance > 0) return { ok: false, message: `Settle the ${fmtChips(wc.overdueBalance)} you owe from last time first.` };
  const quote = quoteStay(session, roomType, nights, rewardsTracker);
  if (!quote.ok) return { ok: false, message: quote.reason };
  if (quote.total > 0) session.wallet.debit(quote.total, "hotel", `Booking: ${target.label}, ${nightsText(nights)}`);
  if (quote.comp) redeemRoomComp(session, rewardsTracker, target.compId);
  if (quote.roomNight) redeemRoomComp(session, rewardsTracker, "room_night");
  openStay(hotel);
  if (quote.total > 0) recordCharge(hotel, `Booking, ${nightsText(nights)}`, quote.total, "room");
  hotel.nightsRemaining = Math.max(nights, hotel.nightsRemaining);
  hotel.reservationCode = `MB-${secureRandomInt(1000, 9999)}`;
  hotel.roomType = roomType;
  hotel.wing = target.wing;
  hotel.floor = target.floor;
  hotel.roomNumber = generateRoomNumber(target.floor);
  clearKey(hotel);
  return { ok: true, message: `Booked: ${target.label}, ${nightsText(hotel.nightsRemaining)}, confirmation ${hotel.reservationCode}. ${reservationStatusMessage(session)}` };
}

function clearKey(hotel) {
  Object.assign(hotel, {
    foundReservation: false, reservationConfirmedDesk: false, roomKeyActive: false, reachedRoom: false,
    hallwayProgress: 0, hallwayLog: [], hallwayNote: null, keyHeldForDay: null,
  });
}

export function recordFrontDeskVisit(session) {
  const hotel = ensureHotel(session);
  hotel.frontDeskVisits = (hotel.frontDeskVisits ?? 0) + 1;
}

export function resetHallway(session) {
  const hotel = ensureHotel(session);
  hotel.hallwayProgress = 0;
  hotel.hallwayLog = [];
  hotel.hallwayNote = null;
  hotel.reachedRoom = false;
  // Key stays active: the guest can retry the hallway or skip to the door.
}

/**
 * The bill as rows. `paid` has already left the wallet, `due` has not.
 * @returns {{ rows: { label: string, amount: number, kind: string, day: number|null }[], paid: number, overdue: number, deferred: number, due: number, tonight: number, parcels: number }}
 */
export function getFolio(session) {
  const hotel = ensureHotel(session);
  const ra = hotel.roomAmenities ?? {};
  const rows = (ra.folioCharges ?? []).map((row) => ({ kind: "service", day: null, ...row }));
  if (!rows.length && ra.minibarTab > 0) rows.push({ label: "Minibar tab", amount: ra.minibarTab, kind: "minibar", day: null });
  const wc = getWorldCycleSummary(session);
  return {
    rows,
    paid: Math.max(0, rows.reduce((sum, row) => sum + row.amount, 0) - wc.overdueBalance - wc.deferredCharge),
    overdue: wc.overdueBalance,
    deferred: wc.deferredCharge,
    due: wc.overdueBalance + wc.deferredCharge,
    tonight: hotel.nightsRemaining > 0 ? wc.dailyTotal : 0,
    parcels: session.amenities?.purchasedItems?.length ?? 0,
  };
}

/** The folio as plain lines. */
export function buildFolioLines(session) {
  const hotel = ensureHotel(session);
  const folio = getFolio(session);
  const lines = [`Folio for room ${hotel.roomNumber}, confirmation ${hotel.reservationCode}`];
  for (const row of folio.rows) lines.push(`${row.label}: ${fmtChips(row.amount)}`);
  if (folio.parcels) lines.push(`Shop deliveries to your room: ${folio.parcels}`);
  if (folio.overdue > 0) lines.push(`Overdue: ${fmtChips(folio.overdue)}`);
  if (folio.deferred > 0) lines.push(`Held back by late checkout: ${fmtChips(folio.deferred)}`);
  if (folio.tonight > 0) lines.push(`Tonight: ${fmtChips(folio.tonight)} (posts at dawn)`);
  if (lines.length === 1) lines.push("No charges. Suspiciously responsible for Vegas.");
  const total = folio.rows.reduce((sum, row) => sum + row.amount, 0);
  if (total > 0) lines.push(`Running folio total: ${fmtChips(total)}`);
  return lines;
}

/** @returns {{ ok: boolean, message: string }} */
export function reviewFolio(session) {
  const hotel = ensureHotel(session);
  hotel.folioReviewed = true;
  return { ok: true, message: buildFolioLines(session).join("\n") };
}

/**
 * Keep the key through the next dawn without a new check-in. The night's bill
 * waits a day. Offered once a stay.
 * @returns {{ ok: boolean, message: string }}
 */
export function lateCheckout(session) {
  const hotel = ensureHotel(session);
  if (!hasBooking(hotel)) return { ok: false, message: "You have already checked out." };
  if (hotel.roomEvicted) return { ok: false, message: "Settle the overdue charges first." };
  if (hotel.lateCheckoutUsed) return { ok: false, message: "You have already had late checkout on this stay." };
  const terms = lateCheckoutTerms(session);
  if (terms.credit) session.bank.consumePerk("late_checkout_credit");
  else if (terms.cost > 0 && !session.wallet.debit(terms.cost, "hotel", "Late checkout")) {
    return { ok: false, message: `You need ${fmtChips(terms.cost)}, a winning night on the floor, or a late-checkout credit from your offshore account.` };
  }
  hotel.lateCheckoutUsed = true;
  hotel.lateCheckoutPending = true;
  if (terms.cost > 0) recordCharge(hotel, "Late checkout", terms.cost, "room");
  const how = terms.credit ? "Your offshore credit covered it." : terms.cost ? `You paid ${fmtChips(terms.cost)}.` : "Carmen comps it, since you are ahead on the floor.";
  return { ok: true, message: `${how} Two extra hours: your key works through the next dawn, and that night's bill waits a day.` };
}

/** What late checkout would cost right now. */
export function lateCheckoutTerms(session) {
  if (session.bank?.hasPerk?.("late_checkout_credit")) return { cost: 0, credit: true };
  return { cost: isNetPositive(session) ? 0 : 75, credit: false };
}

const WAKE_UP_ALARMS = [
  "Steve Harvey: \"Rise and shine! Survey says... you're late for brunch!\"",
  "Shark Reef feed narration: \"The sand tiger approaches... your alarm clock.\"",
  "Convention keynote: \"Synergy waits for no one. Especially not you.\"",
];

export const WAKE_BONUS = 15;
export const WAKE_FEE = 10;
/** At or above this level the guest sleeps through the phone. */
export const SLEEP_THROUGH_LEVEL = 16;

const pickAlarm = () => WAKE_UP_ALARMS[secureRandomInt(0, WAKE_UP_ALARMS.length - 1)];

/** Ring the phone now instead of at dawn. @returns {{ ok: boolean, message: string }} */
export function triggerWakeUpCall(session) {
  const hotel = ensureHotel(session);
  (hotel.roomAmenities ??= {}).wakeUpScheduled = false;
  return { ok: true, message: pickAlarm() };
}

/**
 * The scheduled call at dawn. Answer it and breakfast is on the house; sleep
 * through it and housekeeping charges for the second knock.
 * @returns {null | { alarm: string, answered: boolean, chips: number, text: string }}
 */
export function ringWakeUpCall(session, daysAway = 1) {
  const hotel = session.hotel;
  const ra = hotel.roomAmenities;
  if (!ra?.wakeUpScheduled) return null;
  ra.wakeUpScheduled = false;
  const alarm = pickAlarm();
  if (daysAway > 1) return { alarm, answered: false, chips: 0, text: "Your wake-up call rang in an empty room." };
  if (getIntoxicationLevel(session) >= SLEEP_THROUGH_LEVEL && !hasMood(session, "rested")) {
    const fee = session.wallet.debit(WAKE_FEE, "hotel", "Missed wake-up call") ? WAKE_FEE : 0;
    return { alarm, answered: false, chips: -fee, text: `You slept through your wake-up call.${fee ? ` The second knock cost ${fmtChips(fee)}.` : ""}` };
  }
  hotel.stay ??= defaultStay();
  hotel.stay.wake += 1;
  session.wallet.credit(WAKE_BONUS, "hotel", "Early riser breakfast credit", TransactionKind.COMP);
  return { alarm, answered: true, chips: WAKE_BONUS, text: `You answered the wake-up call and got ${fmtChips(WAKE_BONUS)} toward breakfast.` };
}

/** Share of the folio returned in comp chips, by stars. */
export const STAR_REBATE = [0, 0, 2, 4, 7, 10];

/** How the stay rates, with the reason for every star. */
export function rateStay(session) {
  const hotel = ensureHotel(session);
  const stay = { ...defaultStay(), ...hotel.stay };
  const checks = [
    { ok: !stay.evicted && !hotel.roomEvicted, label: "Paid your way" },
    { ok: stay.nights > 0, label: "Slept at least one night" },
    { ok: stay.service + stay.spa > 0, label: "Ordered in, or visited the spa" },
    { ok: stay.tips > 0, label: "Tipped housekeeping" },
    { ok: stay.wake > 0 || (hotel.roomAmenities?.unlockedEvents?.length ?? 0) >= 3, label: "Up with the wake-up call, or three room stories found" },
  ];
  return { stars: Math.max(1, checks.filter((check) => check.ok).length), checks };
}

/**
 * End the stay: turn the key off, stop the nightly bill, rate it and pay the
 * loyalty bonus. The receipt stays in `hotel.lastStay`.
 */
export function closeStay(session, { day = null, express = false } = {}) {
  const hotel = session.hotel;
  const ra = (hotel.roomAmenities ??= {});
  const { stars, checks } = rateStay(session);
  const rows = (ra.folioCharges ?? []).map((row) => ({ ...row }));
  const spent = rows.reduce((sum, row) => sum + row.amount, 0);
  const rate = STAR_REBATE[stars] + (express ? 2 : 0) + perkTotal(session, "rebate");
  const bonus = Math.floor((spent * rate) / 100);
  hotel.lastStay = {
    code: hotel.reservationCode, roomType: hotel.roomType, roomNumber: hotel.roomNumber,
    nights: hotel.stay?.nights ?? 0, rows, spent, stars, checks, rate, bonus, day,
  };
  hotel.staysCompleted = (hotel.staysCompleted ?? 0) + 1;
  ra.checkedOut = true;
  ra.wakeUpScheduled = false;
  hotel.lateCheckoutPending = false;
  clearKey(hotel);
  if (bonus > 0) session.wallet.credit(bonus, "hotel", `Stay bonus, ${stars} stars`, TransactionKind.COMP);
  return hotel.lastStay;
}

/** Pay what is owed, then close the stay. */
function checkOut(session, options) {
  const hotel = ensureHotel(session);
  const wc = ensureWorldCycle(session);
  const due = wc.overdueBalance + wc.deferredCharge;
  if (due > 0 && !session.wallet.debit(due, "hotel", "Folio settled at checkout")) {
    return { ok: false, message: `You owe ${fmtChips(due)} and do not have the chips. Settle it before you check out.` };
  }
  wc.overdueBalance = 0;
  wc.deferredCharge = 0;
  wc.roomEvicted = false;
  hotel.roomEvicted = false;
  hotel.nightsRemaining = Math.max(0, hotel.nightsRemaining - 1);
  const receipt = closeStay(session, options);
  const held = hotel.nightsRemaining;
  return {
    ok: true,
    receipt,
    message: [
      `Checked out of room ${receipt.roomNumber}. ${receipt.stars} of 5 stars.`,
      receipt.bonus > 0 ? `Stay bonus: ${fmtChips(receipt.bonus)}.` : "",
      held > 0 ? `${nightsText(held)} you did not use ${held === 1 ? "is" : "are"} held for your next booking.` : "",
    ].filter(Boolean).join(" "),
  };
}

/** @returns {{ ok: boolean, message: string, receipt?: object }} */
export function checkoutStay(session) {
  if (!hasBooking(ensureHotel(session))) return { ok: false, message: "You have already checked out. The carpet misses you." };
  return checkOut(session, {});
}

/** Pearl and up: no line, and two more points on the bonus. */
export function expressCheckout(session) {
  if (!hasBooking(ensureHotel(session))) return { ok: false, message: "You have already checked out." };
  if (getSessionTierIndex(session) < 1) return { ok: false, message: "Express checkout is for Pearl members and up." };
  return checkOut(session, { express: true });
}
