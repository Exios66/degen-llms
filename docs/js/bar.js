/**
 * The resort's bars: what each one pours, who may come in, what a round costs
 * and what can happen between drinks.
 */

import { CASINO_BARS, orderBarDrink } from "./casino-amenities.js";
import { fmtChips } from "./core.js";
import { CLUB_BAR, orderClubDrink, canEnterGentlemansClub, GENTLEMANS_CLUB_MIN_REWARDS_TIER_IDX } from "./gentlemans-club.js";
import { canEnterFoundationRoom, FOUNDATION_MIN_REWARDS_TIER_IDX } from "./venues.js";
import { recordConsumption, getIntoxicationLevel } from "./intoxication-effects.js";
import { adjustRapport } from "./phone-rapport.js";
import { ensurePoolComplex } from "./pool-complex.js";
import { getEffectiveLifetimeWagered } from "./resort-bridge.js";
import { TIERS } from "./rewards.js";
import { secureRandom } from "./secure-random.js";

export const BAR_CUTOFF_INTOX = 90;

/** What a well-made drink takes off its own price: `[score needed, share returned]`, best first. */
export const MIX_REWARDS = [[90, 0.25], [70, 0.1]];

/** @typedef {{ id: string, name: string, description: string, price: number }} BarDrink */
/** @typedef {{ id: string, name: string, location: string, vibe: string, source: string, drinks: BarDrink[] }} BarVenue */

const BETTY_BAR_DRINKS = [
  { id: "betty_comp_marg", name: "Betty's Comp Margarita", description: "Salted rim, house tequila. Members get the wink.", price: 14 },
  { id: "betty_rail_whiskey", name: "Rail Whiskey Neat", description: "Two fingers. Betty pours heavy when you are losing.", price: 12 },
  { id: "betty_long_island", name: "Lobby Long Island", description: "Five spirits pretending to be one drink.", price: 16 },
  { id: "betty_shot_special", name: "Betty's Shot Special", description: "Whatever is open. No questions.", price: 8 },
];

const SKYFALL_DRINKS = [
  { id: "skyfall_sunset", name: "Skyfall Sunset", description: "Aperol, prosecco and mandarin, the Strip at golden hour.", price: 24 },
  { id: "skyfall_highball", name: "Penthouse Highball", description: "Japanese whisky, soda and yuzu over one long ice spear.", price: 28 },
  { id: "skyfall_zero_gravity", name: "Zero Gravity", description: "Vodka, elderflower and butterfly pea. Turns purple at the rim.", price: 22 },
  { id: "skyfall_champagne", name: "Moët by the Glass", description: "Bubbles above the bay.", price: 32 },
];

const POOL_BAR_DRINKS = [
  { id: "pool_beach_club_bar", name: "Frozen Mandalay Colada", description: "Pineapple, rum and coconut, with an umbrella.", price: 18 },
  { id: "pool_mango_freeze", name: "Mango Wave Freeze", description: "Blended mango and coconut cream.", price: 16 },
  { id: "pool_cabana_spritz", name: "Cabana Aperol Spritz", description: "Bitter orange fizz for the sun deck.", price: 20 },
  { id: "pool_shark_bite", name: "Shark Bite Shot", description: "Blue curaçao over grenadine. Mind the fin.", price: 12 },
];

const FOUNDATION_BAR_DRINKS = [
  { id: "foundation_old_fashioned", name: "Noir Old Fashioned", description: "Smoked bourbon and black walnut over a clear sphere.", price: 34 },
  { id: "foundation_champagne", name: "Krug by the Glass", description: "Quiet bubbles in a wide coupe.", price: 55 },
  { id: "foundation_edible", name: "Foundation Room Edible", description: "The chef's chocolate square on a black napkin. Strong.", price: 45 },
  { id: "foundation_zero_proof", name: "Velvet Zero-Proof", description: "Garden herbs, elderflower and soda. No alcohol at all.", price: 18 },
];

/** @type {BarVenue[]} */
export const BAR_VENUES = [
  ...CASINO_BARS.map((bar) => ({ ...bar, source: "casino" })),
  { id: "betty_bar", name: "Betty's Bar", location: "Main casino lobby, steps from the slots", vibe: "Betty knows your drink before you sit down.", source: "betty", drinks: BETTY_BAR_DRINKS },
  { id: "skyfall_lounge", name: "Skyfall Lounge", location: "Upper mezzanine, with the Strip in every window", vibe: "Cocktails above the neon.", source: "skyfall", drinks: SKYFALL_DRINKS },
  { id: "velvet_ledger", name: "The Ledger Bar", location: "Inside The Velvet Ledger", vibe: "The deepest shelf in the building, and nobody taking pictures.", source: "club", get drinks() { return CLUB_BAR; } },
  { id: "pool_beach_club", name: "Mandalay Beach Club Bar", location: "On the Beach Club sun deck, for guests over 21", vibe: "Frozen everything.", source: "pool", drinks: POOL_BAR_DRINKS },
  { id: "foundation_room", name: "Foundation Room Bar", location: "The Noir members' lounge", vibe: "Low lamps, quiet voices and a very good ice machine.", source: "foundation", drinks: FOUNDATION_BAR_DRINKS },
];

const VENUES_BY_ID = Object.fromEntries(BAR_VENUES.map((v) => [v.id, v]));

export const BAR_ENCOUNTERS = [
  {
    id: "betty_roast",
    weight: 3,
    minDrinks: 1,
    title: "A word from the bar",
    body: "A coaster slides your way. \"You drink like someone who just found out about comps. Slow down, or don't. I get paid either way.\"",
    choices: [
      { id: "laugh", label: "Laugh it off", effect: { rapport: 2 }, reply: "That gets a grin and a bowl of the good nuts." },
      { id: "tip", label: "Leave a tip", effect: { chips: -20, rapport: 4 }, reply: "The tip goes in the jar and your water glass is never empty again." },
    ],
  },
  {
    id: "stranger_buy_round",
    weight: 3,
    minDrinks: 2,
    title: "A mystery round",
    body: "Somebody at the end of the bar has sent you a coaster with \"nice hat\" written on it. You are not wearing a hat.",
    choices: [
      { id: "accept", label: "Raise your glass", effect: { score: 10 }, reply: "Somebody waves back. It was meant for the person behind you." },
      { id: "toast", label: "Keep the coaster", effect: { score: 5 }, reply: "It goes in your pocket. Your best souvenir so far." },
    ],
  },
  {
    id: "live_band",
    weight: 2,
    minDrinks: 1,
    title: "The band starts up",
    body: "The house band finds the chorus, the lights drop half a notch, and everybody pretends they planned to be here.",
    choices: [
      { id: "vibe", label: "Stay for the set", effect: { score: 15 }, reply: "Three songs later you know the drummer's name." },
      { id: "dance", label: "Dance badly", effect: { score: 8, rapport: 1 }, reply: "The bartender gives you a seven. It is a generous seven." },
    ],
  },
  {
    id: "high_roller_spot",
    weight: 2,
    minDrinks: 3,
    title: "A face from the salon",
    body: "Somebody from the high-limit room knows you. \"Buy the bar a bowl of olives,\" they say. \"It is what we do.\"",
    choices: [
      { id: "flex", label: "Buy the olives", effect: { chips: -40, score: 20 }, reply: "They are extraordinary olives. The whole bar agrees." },
      { id: "nod", label: "Order a water", effect: { score: 5 }, reply: "They respect that. They order one too." },
    ],
  },
];

export function defaultBarState() {
  return {
    visits: 0,
    lifetimeDrinks: 0,
    venueVisits: {},
    orders: [],
    unlockedEggs: [],
  };
}

export function ensureBar(session) {
  if (!session.bar) session.bar = defaultBarState();
  return session.bar;
}

export function attachBarToSession(session, data = {}) {
  const raw = data.bar ?? {};
  session.bar = {
    ...defaultBarState(),
    ...raw,
    venueVisits: { ...(raw.venueVisits ?? {}) },
    orders: [...(raw.orders ?? [])],
    unlockedEggs: [...(raw.unlockedEggs ?? [])],
  };
  return session.bar;
}

export function getBarVenueById(id) {
  return VENUES_BY_ID[id] ?? null;
}

const CUT_OFF = "The bartender slides you a water and closes the tab. That is enough for now. A soak at the spa clears your head.";

export function canEnterBar(session) {
  return getIntoxicationLevel(session) >= BAR_CUTOFF_INTOX ? { ok: false, message: CUT_OFF } : { ok: true };
}

/** How far a guest is from the tier that opens a door. */
function tierGate(session, tierIdx) {
  const tier = TIERS[tierIdx];
  const wagered = getEffectiveLifetimeWagered(session);
  if (wagered >= tier.minWagered) return null;
  return { share: wagered / tier.minWagered, text: `${fmtChips(wagered)} of ${fmtChips(tier.minWagered)} played toward ${tier.label}` };
}

/**
 * Whether a guest may sit down here, and if not, why and what would change it.
 * @returns {{ ok: boolean, message?: string, progress?: { share: number, text: string } }}
 */
export function canEnterBarVenue(session, venueId) {
  const venue = getBarVenueById(venueId);
  if (!venue) return { ok: false, message: "There is no bar by that name." };
  const gate = canEnterBar(session);
  if (!gate.ok) return gate;
  if (venue.id === "velvet_ledger") {
    const club = canEnterGentlemansClub(session);
    if (!club.ok) return { ok: false, message: "Opens with Gold status, a suite, or a call to the club from your room phone.", progress: tierGate(session, GENTLEMANS_CLUB_MIN_REWARDS_TIER_IDX) };
  }
  if (venue.id === "foundation_room") {
    const room = canEnterFoundationRoom(session);
    const progress = tierGate(session, FOUNDATION_MIN_REWARDS_TIER_IDX);
    if (!room.ok) return { ok: false, message: progress ? "For Noir members." : room.reason ?? room.message, progress };
  }
  if (venue.id === "pool_beach_club" && !ensurePoolComplex(session).flags.beach_club_pass) {
    return { ok: false, message: "Pay the Beach Club cover at the pool first." };
  }
  return { ok: true };
}

export function createBarRound(venueId) {
  return {
    venueId,
    drinksOrdered: [],
    tab: 0,
    score: 0,
    drinksThisRound: 0,
    closed: false,
    pendingEncounter: null,
    /** Ids of who has already come over; nobody does twice in one sitting. */
    metEncounters: [],
    mix: null,
    lastMessage: "What are you having?",
  };
}

function encounterChance(round) {
  const base = 8 + round.drinksThisRound * 12;
  return Math.min(65, base);
}

function rollEncounter(round) {
  if (round.pendingEncounter) return null;
  const eligible = BAR_ENCOUNTERS.filter((e) => round.drinksThisRound >= e.minDrinks && !round.metEncounters.includes(e.id));
  if (!eligible.length) return null;
  const chance = encounterChance(round);
  if (secureRandom() * 100 > chance) return null;
  const total = eligible.reduce((s, e) => s + e.weight, 0);
  let r = secureRandom() * total;
  for (const enc of eligible) {
    r -= enc.weight;
    if (r <= 0) return enc;
  }
  return eligible[eligible.length - 1];
}

/**
 * Order one drink. With `mix`, the guest gets one go at making it for a refund.
 * @param {import("./core.js").PlayerSession} session
 * @param {{ mix?: boolean }} [options]
 */
export function orderBarVenueDrink(session, venueId, drinkId, round, { mix = false } = {}) {
  const venue = getBarVenueById(venueId);
  if (!venue) return { ok: false, message: "There is no bar by that name." };
  const drink = venue.drinks.find((d) => d.id === drinkId);
  if (!drink) return { ok: false, message: "That is not on the menu here." };
  const gate = canEnterBar(session);
  if (!gate.ok) return { ...gate, cutOff: true };

  let result;
  if (venue.source === "casino") {
    result = orderBarDrink(session, drinkId);
  } else if (venue.source === "club") {
    result = orderClubDrink(session, drinkId);
  } else if (session.wallet.debit(drink.price, "bar", `${drink.name} @ ${venue.name}`)) {
    session.recordVisit("bar");
    recordConsumption(session, drinkId, { source: venue.source === "foundation" ? "foundation_room" : venue.source });
    result = { ok: true };
  } else {
    result = { ok: false };
  }
  if (!result.ok) return { ok: false, message: `${drink.name} is ${fmtChips(drink.price)}. You have ${fmtChips(session.wallet.balance)}.` };

  const message = `${drink.name}, ${fmtChips(drink.price)}. Cheers.`;
  round.drinksOrdered.push(drinkId);
  round.drinksThisRound += 1;
  round.tab += drink.price;
  round.score += 5 + Math.floor(drink.price / 10);
  round.mix = mix ? { drinkId, price: drink.price } : null;
  round.lastMessage = message;

  const bar = ensureBar(session);
  bar.lifetimeDrinks += 1;
  bar.venueVisits[venueId] = (bar.venueVisits[venueId] ?? 0) + 1;
  bar.orders.push({ venueId, drinkId, ts: Date.now() });

  const enc = rollEncounter(round);
  if (enc) {
    round.pendingEncounter = enc;
    round.metEncounters.push(enc.id);
  }
  return { ok: true, message, drink, egg: result.egg ?? null, encounter: enc ?? null };
}

/** Score a drink the guest mixed. One refund per drink, and never more than a quarter of its price. */
export function finishMix(session, round, score) {
  if (!round.mix) return { ok: false, message: "There is nothing to mix." };
  const { drinkId, price } = round.mix;
  round.mix = null;
  const share = MIX_REWARDS.find(([needed]) => score >= needed)?.[1] ?? 0;
  const refund = Math.floor(price * share);
  round.score += Math.round(score / 10);
  if (refund) {
    round.tab -= refund;
    session.wallet.credit(refund, "bar", `Mixed it well: ${drinkId}`);
  }
  const verdict = score >= 90 ? "Bar quality." : score >= 70 ? "A very decent drink." : score >= 40 ? "It is wet, and it is cold." : "Bold. Nobody has made it like that before.";
  return { ok: true, score: Math.round(score), refund, message: refund ? `${verdict} The bar takes ${fmtChips(refund)} off.` : verdict };
}

export function resolveBarEncounter(session, round, choiceId) {
  const enc = round.pendingEncounter;
  if (!enc) return { ok: false, message: "Nobody is waiting on you." };
  const choice = enc.choices.find((c) => c.id === choiceId);
  if (!choice) return { ok: false, message: "Pick one of the two." };
  const { chips = 0, score = 0, rapport = 0 } = choice.effect;
  if (chips < 0) {
    if (!session.wallet.debit(-chips, "bar", enc.title)) return { ok: false, message: `That takes ${fmtChips(-chips)}. You have ${fmtChips(session.wallet.balance)}.` };
    round.tab -= chips;
  }
  round.pendingEncounter = null;
  round.score += score;
  if (rapport) adjustRapport(session, "barkeep_betty", rapport);
  round.lastMessage = choice.reply;
  return { ok: true, message: choice.reply };
}

export function settleBarRound(session, round) {
  round.closed = true;
  const venue = getBarVenueById(round.venueId);
  ensureBar(session).visits += 1;
  const n = round.drinksThisRound;
  return {
    ok: true,
    message: `Last call at ${venue?.name ?? "the bar"}: ${n} ${n === 1 ? "drink" : "drinks"}, ${fmtChips(round.tab)}.`,
    score: round.score,
    drinks: n,
  };
}
