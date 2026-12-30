/** Real-time day and night: two hours on the clock is one resort day. */

import { fmtChips } from "./core.js";
import { formatVegasClockLabel } from "./vegas-time.js";
import { addRoomNightToFolio, closeStay, defaultHotelState, ensureHotel, isNetPositive, ringWakeUpCall } from "./hotel.js";
import { nightlyFeeCredit } from "./casino-amenities.js";
import { getSessionTierIndex } from "./resort-bridge.js";

/** 2 hours of real time = one in-game day. */
export const MS_PER_GAME_DAY = 2 * 60 * 60 * 1000;

export const WORLD_PHASES = [
  { id: 0, label: "Dawn", start: 0, end: 0.25 },
  { id: 1, label: "Midday", start: 0.25, end: 0.5 },
  { id: 2, label: "Neon dusk", start: 0.5, end: 0.75 },
  { id: 3, label: "Late night", start: 0.75, end: 1.0 },
];

/** Reservation requirement rotates each in-game day. */
export const RESERVATION_REQUIREMENTS = [
  {
    id: "phone",
    label: "Check in with Carmen at the front desk, or find your booking on your phone under Room",
    needsPhone: true,
    needsDesk: false,
    needsNetPositive: false,
  },
  {
    id: "desk",
    label: "Front desk check-in with Carmen",
    todo: "check in with Carmen at the front desk",
    needsPhone: false,
    needsDesk: true,
    needsNetPositive: false,
  },
  {
    id: "both",
    label: "Find your booking on the phone, then confirm it at the front desk",
    needsPhone: true,
    needsDesk: true,
    needsNetPositive: false,
  },
  {
    id: "whale",
    label: "Be ahead on the casino floor, then check in at the front desk",
    needsPhone: false,
    needsDesk: true,
    needsNetPositive: true,
  },
];

export const DAILY_RATES = {
  standard: { room: 89, resort: 45, parking: 25, label: "Deluxe King daily" },
  suite: { room: 250, resort: 45, parking: 15, label: "Panorama Suite daily" },
  penthouse: { room: 890, resort: 45, parking: 0, label: "Chairman Penthouse daily" },
};

export function defaultWorldCycle(overrides = {}) {
  return {
    clockAnchorMs: overrides.clockAnchorMs ?? Date.now(),
    processedDay: overrides.processedDay ?? 0,
    reservationConfirmedDesk: overrides.reservationConfirmedDesk ?? false,
    roomEvicted: overrides.roomEvicted ?? false,
    overdueBalance: overrides.overdueBalance ?? 0,
    /** A night's bill held back by a late checkout; it posts at the next dawn or at checkout. */
    deferredCharge: overrides.deferredCharge ?? 0,
    /** What the last dawn did, until the guest has read it. */
    away: overrides.away ?? null,
    lastRolloverMessages: overrides.lastRolloverMessages ?? [],
    ...overrides,
  };
}

/** @param {import("./core.js").PlayerSession} session */
export function ensureWorldCycle(session) {
  if (!session.worldCycle) {
    session.worldCycle = defaultWorldCycle();
  }
  const defaults = defaultWorldCycle();
  for (const key of Object.keys(defaults)) {
    if (session.worldCycle[key] === undefined) session.worldCycle[key] = defaults[key];
  }
  return session.worldCycle;
}

export function attachWorldCycleToSession(session, data = {}) {
  if (data.worldCycle) {
    session.worldCycle = { ...defaultWorldCycle(), ...data.worldCycle };
  } else {
    ensureWorldCycle(session);
  }
}

/** The clock of the guest who is playing, for scenes that only ask how light it is outside. */
let anchor = null;

/** How far the resort day has come, 0 to 1. The middle of neon dusk while nobody is playing. */
export const resortClock = () => (anchor === null ? 0.62 : (Math.max(0, Date.now() - anchor) / MS_PER_GAME_DAY) % 1);

/** @param {import("./core.js").PlayerSession} session */
export function getWorldCycleState(session) {
  const wc = ensureWorldCycle(session);
  anchor = wc.clockAnchorMs;
  const elapsed = Math.max(0, Date.now() - wc.clockAnchorMs);
  const dayFloat = elapsed / MS_PER_GAME_DAY;
  const dayIndex = Math.floor(dayFloat);
  const dayProgress = dayFloat - dayIndex;
  const phase = WORLD_PHASES.find((p) => dayProgress >= p.start && dayProgress < p.end)
    ?? WORLD_PHASES[WORLD_PHASES.length - 1];
  const msIntoDay = elapsed % MS_PER_GAME_DAY;
  const msUntilNextDay = MS_PER_GAME_DAY - msIntoDay;
  const requirement = RESERVATION_REQUIREMENTS[dayIndex % RESERVATION_REQUIREMENTS.length];
  return {
    dayIndex,
    displayDay: dayIndex + 1,
    phase,
    dayProgress,
    msUntilNextDay,
    requirement,
    roomEvicted: wc.roomEvicted,
    overdueBalance: wc.overdueBalance,
  };
}

/** How far the resort day has got, 0 to 1, for pictures that follow the clock from frame to frame. */
export function dayClock(session) {
  return (Math.max(0, Date.now() - (session.worldCycle?.clockAnchorMs ?? Infinity)) / MS_PER_GAME_DAY) % 1;
}

/** The resort day dawns at 05:00. */
export const WORLD_DAY_START_MINUTES = 300;

/** Minutes past midnight for a day progress in [0, 1). */
export function worldTimeForDayProgress(dayProgress = 0) {
  return Math.floor((dayProgress * 1440 + WORLD_DAY_START_MINUTES) % 1440);
}

/** "19:53", for a day progress in [0, 1). */
export function timeText(dayProgress) {
  const minutes = worldTimeForDayProgress(dayProgress);
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
}

/** "Day 1 · 19:53", the time at the resort. */
export function resortClockText(session) {
  const { displayDay, dayProgress } = getWorldCycleState(session);
  return `Day ${displayDay} · ${timeText(dayProgress)}`;
}

export function formatTimeRemaining(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  if (h > 0) return `${h}h ${m}m until next day`;
  return `${m}m until next day`;
}

/** One night's bill. Tier status and things you own or feel come off the resort fee. */
export function getDailyChargeTotal(hotel, tierIndex = 0, session = null) {
  const rates = DAILY_RATES[hotel.roomType] ?? DAILY_RATES.standard;
  let resort = rates.resort;
  if (tierIndex >= 3) resort = Math.max(0, resort - 20);
  if (tierIndex >= 5) resort = 0;
  if (session) resort = Math.max(0, resort - nightlyFeeCredit(session));
  return {
    ...rates,
    resort,
    total: rates.room + resort + rates.parking,
  };
}

function resetDailyReservation(hotel) {
  hotel.foundReservation = false;
  hotel.reservationConfirmedDesk = false;
  hotel.roomKeyActive = false;
  hotel.reachedRoom = false;
  hotel.hallwayProgress = 0;
  hotel.hallwayLog = [];
  hotel.carmenDeskLog = [];
  hotel.roomEvicted = false;
}

/** True while a room is booked in the guest's name. */
export function hasBooking(hotel) {
  return !hotel.roomAmenities?.checkedOut;
}

/** Post one night to the wallet, or lock the room for what could not be paid. */
function billNight(session, hotel, wc, day, charge) {
  const due = charge + wc.overdueBalance + wc.deferredCharge;
  const extras = wc.overdueBalance + wc.deferredCharge;
  wc.deferredCharge = 0;
  if (due <= 0) return " Nothing to pay.";
  if (session.wallet.debit(due, "hotel", `Day ${day} resort charges`)) {
    wc.overdueBalance = 0;
    wc.roomEvicted = false;
    hotel.roomEvicted = false;
    return ` ${fmtChips(due)} posted${extras > 0 ? `, ${fmtChips(extras)} of it carried over` : ""}.`;
  }
  const paid = session.wallet.balance;
  session.wallet.debit(paid, "hotel", `Partial day ${day} charges`);
  wc.overdueBalance = due - paid;
  wc.roomEvicted = true;
  hotel.roomEvicted = true;
  if (hotel.stay) hotel.stay.evicted = true;
  hotel.roomKeyActive = false;
  hotel.reachedRoom = false;
  return ` You were short: ${fmtChips(wc.overdueBalance)} of ${fmtChips(due)} is overdue. Your room is locked until you settle it at the front desk.`;
}

/**
 * Dawn. However long the guest was gone, one night is billed: the resort
 * keeps the rest of the booking until they come back.
 */
function applyDayRollover(session, dayIndex, daysAway) {
  if (!session.hotel) session.hotel = defaultHotelState();
  const hotel = session.hotel;
  const wc = ensureWorldCycle(session);
  const day = dayIndex + 1;
  const before = session.wallet.balance;
  const away = { day, daysAway, billed: 0, daysFree: 0, overdue: 0, wake: null, ended: false, late: false, noRoom: false };
  wc.away = away;

  if (!hasBooking(hotel)) {
    resetDailyReservation(hotel);
    away.noRoom = true;
    return `Day ${day}: you have no room booked, so nothing was billed.`;
  }

  away.wake = ringWakeUpCall(session, daysAway);
  const keepsKey = Boolean(hotel.lateCheckoutPending);
  hotel.lateCheckoutPending = false;

  if (hotel.nightsRemaining <= 0 && !keepsKey) {
    resetDailyReservation(hotel);
    closeStay(session, { day });
    away.ended = true;
    away.overdue = wc.overdueBalance;
    return `Day ${day}: your booking ran out, so Carmen checked you out. Nothing was billed for today.`;
  }

  const lastNight = hotel.nightsRemaining <= 0;
  const charge = lastNight ? 0 : getDailyChargeTotal(hotel, getSessionTierIndex(session), session).total;
  if (!lastNight) {
    hotel.nightsRemaining -= 1;
    addRoomNightToFolio(hotel, day, charge);
  }
  away.daysFree = Math.max(0, daysAway - 1);

  if (keepsKey) {
    away.late = true;
    wc.deferredCharge += charge;
    hotel.foundReservation = true;
    hotel.reservationConfirmedDesk = true;
    hotel.keyHeldForDay = dayIndex;
    return `Day ${day}: late checkout held your room. Your key still works${charge ? ` and ${fmtChips(charge)} waits until tomorrow` : ""}.`;
  }

  resetDailyReservation(hotel);
  const req = RESERVATION_REQUIREMENTS[dayIndex % RESERVATION_REQUIREMENTS.length];
  const billed = billNight(session, hotel, wc, day, charge);
  away.billed = Math.max(0, before - session.wallet.balance + (away.wake?.chips ?? 0));
  away.overdue = wc.overdueBalance;
  return `Day ${day}: ${req.label}.${billed}`;
}

/** The guest has read the dawn summary. */
export function dismissAwaySummary(session) {
  ensureWorldCycle(session).away = null;
}

/**
 * Advance the resort clock, and settle the night when a new day has begun.
 * @param {import("./core.js").PlayerSession} session
 */
export function syncWorldCycle(session) {
  if (session._worldCycleSyncing) {
    return { ...getWorldCycleState(session), advanced: false, messages: [] };
  }
  session._worldCycleSyncing = true;
  try {
    const wc = ensureWorldCycle(session);
    const state = getWorldCycleState(session);
    const messages = [];

    if (state.dayIndex > wc.processedDay) {
      messages.push(applyDayRollover(session, state.dayIndex, state.dayIndex - wc.processedDay));
      wc.processedDay = state.dayIndex;
      wc.lastRolloverMessages = messages;
    }

    return { ...getWorldCycleState(session), advanced: messages.length > 0, messages };
  } finally {
    session._worldCycleSyncing = false;
  }
}

/** Current phase of the resort day. */
export function getWorldPhase(session) {
  return getWorldCycleState(session).phase;
}

export function getReservationRequirement(session) {
  return getWorldCycleState(session).requirement;
}

export function reservationAccessMet(session) {
  if (!session.hotel) return false;
  const hotel = session.hotel;
  if (!hasBooking(hotel)) return false;
  const { dayIndex, requirement: req } = getWorldCycleState(session);
  if (hotel.keyHeldForDay === dayIndex) return true;
  if (req.needsNetPositive && !isNetPositive(session)) return false;
  if (req.needsPhone && !hotel.foundReservation) return false;
  if (req.needsDesk && !hotel.reservationConfirmedDesk) return false;
  return true;
}

export function reservationStatusMessage(session) {
  if (!session.hotel) return "Check in at the hotel lobby.";
  const hotel = session.hotel;
  if (!hasBooking(hotel)) return "You have checked out. Book a room at the front desk to get a new key.";
  const { dayIndex, requirement: req, roomEvicted, overdueBalance } = getWorldCycleState(session);
  if (hotel.roomEvicted || roomEvicted) return `Your room is locked until the ${fmtChips(overdueBalance)} you owe is paid at the front desk.`;
  if (hotel.keyHeldForDay === dayIndex) return "Late checkout: your key works all day.";
  const done = (!req.needsPhone || hotel.foundReservation)
    && (!req.needsDesk || hotel.reservationConfirmedDesk)
    && (!req.needsNetPositive || isNetPositive(session));
  return done ? "Your key works today." : `To use your key today, ${req.todo ?? req.label[0].toLowerCase() + req.label.slice(1)}.`;
}

/** Phone / MGM Rewards reservation step. */
export function locateReservationViaPhone(session) {
  syncWorldCycle(session);
  if (!session.hotel) session.hotel = defaultHotelState();
  const hotel = session.hotel;
  if (!hasBooking(hotel) || hotel.roomEvicted) return { ok: false, message: reservationStatusMessage(session) };
  const req = getReservationRequirement(session);
  if (!req.needsPhone && req.needsDesk) {
    if (req.needsNetPositive) {
      return {
        ok: false,
        message: "Whale check-in day. Get ahead on the casino floor first, then see Carmen at the front desk.",
      };
    }
    return {
      ok: false,
      message: "Today's check-in is at the front desk only. See Carmen.",
    };
  }
  if (hotel.foundReservation) {
    return { ok: true, already: true, message: reservationStatusMessage(session) };
  }
  hotel.foundReservation = true;
  grantRoomKeyIfReservationReady(session);
  return {
    ok: true,
    message: `${reservationStatusMessage(session)}\nHead to the ${hotel.wing} tower, floor ${hotel.floor}.`,
  };
}

/**
 * Front desk reservation step: Carmen's terminal completes check-in for any
 * day's rule (phone-only, desk-only, or two-step). Whale days still require
 * net-positive. Does not skip the hallway; activates the room key when ready.
 */
export function confirmReservationAtDesk(session) {
  syncWorldCycle(session);
  if (!session.hotel) session.hotel = defaultHotelState();
  const hotel = session.hotel;
  const req = getReservationRequirement(session);

  if (!hasBooking(hotel)) {
    return { ok: false, message: "You have checked out, so there is no booking to find. I can book you a new room right now." };
  }
  if (hotel.roomEvicted || session.worldCycle?.roomEvicted) {
    return {
      ok: false,
      message: "Your room is locked for overdue charges. Settle the bill first, then I will re-key you.",
    };
  }
  if (req.needsNetPositive && !isNetPositive(session)) {
    return {
      ok: false,
      message: "Whale check-in day. Get ahead on the casino floor first, then come back to me.",
    };
  }

  if (reservationAccessMet(session) && hotel.roomKeyActive) {
    return {
      ok: true,
      already: true,
      message: [
        reservationStatusMessage(session),
        `You're already checked in to room ${hotel.roomNumber}.`,
        "Take the elevator up, or let me walk you straight to the door.",
      ].join("\n"),
    };
  }

  // Desk terminal lookup covers phone locate + desk confirm for today's rule.
  hotel.foundReservation = true;
  hotel.reservationConfirmedDesk = true;
  grantRoomKeyIfReservationReady(session);

  return {
    ok: true,
    message: [
      `Got it. Confirmation ${hotel.reservationCode}.`,
      reservationStatusMessage(session),
      `${hotel.wing[0].toUpperCase()}${hotel.wing.slice(1)} tower, floor ${hotel.floor}, room ${hotel.roomNumber}.`,
      hotel.roomKeyActive
        ? "Your key is active. Take the elevator up, or I can walk you straight there."
        : "You are checked in. Ask me again if the key does not chirp.",
    ].join("\n"),
  };
}

export function canAccessHotelRoom(session) {
  syncWorldCycle(session);
  const hotel = ensureHotel(session);
  if (hotel.roomEvicted || session.worldCycle?.roomEvicted) return false;
  return reservationAccessMet(session);
}

/**
 * When check-in requirements are satisfied (phone, desk, or both, per today's rule),
 * activate the room key. Does NOT skip the hallway: guests still walk to the door
 * (or ask Carmen to skip) before in-room amenities unlock.
 */
export function grantRoomKeyIfReservationReady(session) {
  if (!canAccessHotelRoom(session)) return false;
  const hotel = ensureHotel(session);
  hotel.roomKeyActive = true;
  return true;
}

/** Pay overdue balance + today's catch-up at front desk. */
export function settleHotelOverdue(session) {
  syncWorldCycle(session);
  const wc = ensureWorldCycle(session);
  if (wc.overdueBalance <= 0 && !wc.roomEvicted) {
    return { ok: true, message: "You owe nothing. The minibar still judges you." };
  }
  const amount = wc.overdueBalance;
  if (!session.wallet.debit(amount, "hotel", "Overdue resort charges")) {
    return {
      ok: false,
      message: `You need ${fmtChips(amount)} to get your room back. The casino floor awaits your comeback.`,
    };
  }
  wc.overdueBalance = 0;
  wc.roomEvicted = false;
  const hotel = ensureHotel(session);
  hotel.roomEvicted = false;
  if (!hasBooking(hotel)) return { ok: true, message: `${fmtChips(amount)} paid. You owe nothing.` };
  const open = grantRoomKeyIfReservationReady(session);
  return { ok: true, message: `${fmtChips(amount)} paid. ${open ? "Your key works again." : "Check in to get your key back."}` };
}

export function getWorldCycleSummary(session) {
  const state = syncWorldCycle(session);
  const hotel = session.hotel ?? defaultHotelState();
  const wc = ensureWorldCycle(session);
  const booked = hasBooking(hotel);
  const charges = getDailyChargeTotal(hotel, getSessionTierIndex(session), session);
  return {
    ...state,
    booked,
    away: wc.away,
    deferredCharge: wc.deferredCharge,
    timeLabel: formatTimeRemaining(state.msUntilNextDay),
    vegasClock: formatVegasClockLabel(),
    phaseLabel: state.phase.label,
    dailyTotal: booked ? charges.total : 0,
    charges,
    statusMessage: reservationStatusMessage(session),
  };
}
