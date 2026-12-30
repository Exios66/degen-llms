/** Your balcony, high over the Strip: something to smoke, and a city to pick out piece by piece. */

import { ensureHotel, getRoomType } from "./hotel.js";
import { recordConsumption } from "./intoxication-effects.js";
import { canAccessHotelRoom, getWorldPhase } from "./world-cycle.js";

export const BALCONY_JOINT_ID = "balcony_suite_joint";

/** How many puffs before it burns down. */
export const BALCONY_HIT_MAX = 5;

export const BALCONY_VIBE_LINES = [
  "The beam from the pyramid goes straight up and does not come back.",
  "Down there the traffic moves like chips across a felt.",
  "Somebody on the boulevard is singing. They are nearly in tune.",
  "A warm wind lifts the ember. Somewhere below, somebody loses a bet and laughs.",
  "The fountains start again. You can just about hear the music.",
  "Your own reflection in the glass looks very relaxed about all this.",
  "The lights run together into one long gold smear. Perfect.",
];

/** The same, line for line, while the sun is up and the lights are off. */
export const BALCONY_DAY_LINES = [
  "The pyramid has switched its beam off for the day. It looks smaller without it.",
  ...BALCONY_VIBE_LINES.slice(1, 6),
  "In this light you can see the car parks. Look higher up. Perfect.",
];

/** True at dawn and midday, when the beam is off and it is not tonight yet. */
export const isDaytime = (session) => getWorldPhase(session).id < 2;

/**
 * What there is to pick out from the rail. `at` is where it stands in the picture, as shares of its size, and `top` the same from the penthouse
 * twenty floors higher up: true bearings and heights, checked against gfx/vegas/data.js by smoke-test-balcony-smoke.mjs.
 * `day` is what is different about it by day.
 */
export const BALCONY_SIGHTS = [
  { id: "pyramid", key: "luxor_pyramid", name: "The pyramid", at: [0.14, 0.4], top: [0.143, 0.665], text: "Forty thousand moths live in that beam, and every one of them thinks it is the headliner.", day: { text: "The beam is off by day. Forty thousand moths are asleep in there, and every one of them thinks it was the headliner." } },
  { id: "wheel", key: "high_roller", name: "The big wheel", at: [0.731, 0.425], top: [0.731, 0.415], text: "One turn takes half an hour. Somebody up there is being proposed to. Somebody always is." },
  { id: "tower", key: "eiffel", name: "The little Paris", at: [0.601, 0.425], top: [0.601, 0.42], text: "Half the size of the real one, and twice as many places to buy a hot dog." },
  { id: "green", key: "mgm_grand_west", name: "The big green hotel", at: [0.805, 0.53], top: [0.805, 0.57], text: "Five thousand rooms. Somebody in one of them is leaning on a rail and looking back at you." },
  { id: "sphere", key: "sphere", name: "The great round thing", at: [0.893, 0.45], top: [0.893, 0.437], text: "An eye, then the moon, then a smiling face the size of a hotel. You wave, to be polite." },
  { id: "plane", name: "The last flight out", at: [0.3, 0.19], top: [0.3, 0.19], text: "Two hundred people going home with a story, and one of them with a stuffed shark.", day: { name: "A flight home" } },
];

export function defaultBalconySmokeState(overrides = {}) {
  return {
    visits: overrides.visits ?? 0,
    lifetimeHits: overrides.lifetimeHits ?? 0,
    lastVisitAt: overrides.lastVisitAt ?? null,
    eggs: [...(overrides.eggs ?? [])],
    sights: [...(overrides.sights ?? [])],
  };
}

export function ensureBalconySmoke(session) {
  if (!session.balconySmoke) {
    session.balconySmoke = defaultBalconySmokeState();
  }
  const defaults = defaultBalconySmokeState();
  for (const key of Object.keys(defaults)) {
    if (session.balconySmoke[key] === undefined) {
      session.balconySmoke[key] = defaults[key];
    }
  }
  return session.balconySmoke;
}

export function attachBalconySmokeToSession(session, data) {
  if (data?.balconySmoke) {
    session.balconySmoke = defaultBalconySmokeState(data.balconySmoke);
    // The fountains are behind other hotels from up here. Guests who had picked them out keep their count.
    session.balconySmoke.sights = session.balconySmoke.sights.map((id) => (id === "fountains" ? "green" : id));
  }
}

/**
 * @param {import("./core.js").PlayerSession} session
 * @returns {{ ok: boolean, message?: string, roomLabel?: string }}
 */
export function canEnterBalconySmoke(session) {
  const hotel = ensureHotel(session);
  if (!canAccessHotelRoom(session) || !hotel.reachedRoom) {
    return { ok: false, message: "Go up to your room first. The balcony is on the other side of the curtains." };
  }
  return { ok: true, roomLabel: getRoomType(hotel).label };
}

export function startBalconyVisit(session) {
  const gate = canEnterBalconySmoke(session);
  if (!gate.ok) return gate;
  const ledger = ensureBalconySmoke(session);
  ledger.visits += 1;
  ledger.lastVisitAt = Date.now();
  return { ok: true, roomLabel: gate.roomLabel, visits: ledger.visits };
}

export function createBalconySitting(session) {
  const { roomType, roomNumber, floor } = ensureHotel(session);
  return { roomType, roomNumber, floor, hits: 0, closed: false };
}

/** Unlock something once. Returns its id the first time, and null after that. */
function find(ledger, id) {
  if (ledger.eggs.includes(id)) return null;
  ledger.eggs.push(id);
  return id;
}

/**
 * Take a puff.
 * @returns {{ ok: boolean, message: string, hits: number, done: boolean, egg?: string | null }}
 */
export function takeBalconyHit(session, sitting) {
  if (!sitting || sitting.closed) return { ok: false, message: "Step out onto the balcony first.", hits: 0, done: true };
  if (sitting.hits >= BALCONY_HIT_MAX) return { ok: false, message: "It has burned right down. Stay for the view.", hits: sitting.hits, done: true };
  recordConsumption(session, BALCONY_JOINT_ID, { source: "balcony_smoke" });
  sitting.hits += 1;
  const ledger = ensureBalconySmoke(session);
  ledger.lifetimeHits += 1;
  const egg = sitting.hits >= 3 ? find(ledger, "high_roller_haze") : null;
  const vibe = (isDaytime(session) ? BALCONY_DAY_LINES : BALCONY_VIBE_LINES)[(sitting.hits + sitting.roomNumber) % BALCONY_VIBE_LINES.length];
  return { ok: true, message: vibe, hits: sitting.hits, done: sitting.hits >= BALCONY_HIT_MAX, egg };
}

/** A sight as it is now. */
export const sightNow = (session, sight) => (isDaytime(session) ? { ...sight, ...sight.day } : sight);

/** Look at one of the sights. The first time you have seen all of them is remembered. */
export function lookAtSight(session, sightId) {
  const sight = BALCONY_SIGHTS.find((entry) => entry.id === sightId);
  if (!sight) return { ok: false, message: "Only dark out there." };
  const ledger = ensureBalconySmoke(session);
  if (!ledger.sights.includes(sightId)) ledger.sights.push(sightId);
  return { ok: true, message: sightNow(session, sight).text, sight, seen: ledger.sights.length, egg: ledger.sights.length === BALCONY_SIGHTS.length ? find(ledger, "whole_strip") : null };
}

export function closeBalconySitting(session, sitting) {
  if (sitting) sitting.closed = true;
  if (!sitting?.hits) return { ok: true, message: "Back inside. The carpet is exactly as you left it." };
  return { ok: true, message: `Back inside after ${sitting.hits} ${sitting.hits === 1 ? "puff" : "puffs"}. The Strip carries on without you.` };
}
