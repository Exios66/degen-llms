import { secureRandom, secureRandomInt, fmtChips } from "./core.js";
import { isNetPositive } from "./hotel.js";
import { recordConsumption, POOL_CONSUMABLE_IDS } from "./intoxication-effects.js";
import { getSessionTierIndex } from "./resort-bridge.js";
import { getWorldCycleState } from "./world-cycle.js";

/** @typedef {{ ok: boolean, message: string, unlock?: string, won?: boolean, payout?: number }} PoolResult */

/** What the pool deck charges. Everything not listed is free. */
export const POOL_PRICES = { wave: 20, rave: 40, ringMin: 10, ringMax: 500, cabana: 200, bottle: 85, cover: 75, frozen: 18, vip: 50 };

/** Pearl members and up pay this share of the cabana's list price. */
export const CABANA_MEMBER_RATE = 0.8;

/**
 * Wave sizes. `chance` is how often each rolls in; `good` and `perfect` are what
 * the judges pay for the jump. Even a perfect jump every time returns less than the ticket.
 */
export const SWELLS = [
  { id: "ripple", label: "Ripple", chance: 0.55, good: 8, perfect: 10 },
  { id: "roller", label: "Roller", chance: 0.35, good: 20, perfect: 25 },
  { id: "giant", label: "Giant", chance: 0.1, good: 40, perfect: 48 },
];

/** Beats a wave takes to break; the jump belongs on the ride's own `beat`. */
export const WAVE_BEATS = 5;

/** Ring toss pegs. `pays` is the whole return on the stake; `chance` is with a true aim. */
export const RING_TARGETS = [
  { id: "tube", label: "Inner tube", chance: 0.45, pays: 2 },
  { id: "tower", label: "Lifeguard tower", chance: 0.3, pays: 3 },
  { id: "post", label: "Cabana post", chance: 0.17, pays: 5 },
];

/** How much of a target's full chance each quality of throw keeps. */
export const RING_AIM = { true: 1, near: 0.7, wide: 0.3 };

export const RAVE_MOVES = ["Fist pump", "Shuffle", "Glow spin", "Hands up"];

/** Moves to repeat in each round of the rave. */
export const RAVE_ROUNDS = [3, 4, 5];

/** Paid for leaving with one or two rounds done. */
export const RAVE_PART_PAY = [0, 10, 20];

/** The crowd's tip for all three rounds. */
export const RAVE_TIPS = [{ chance: 0.6, pays: 25 }, { chance: 0.3, pays: 40 }, { chance: 0.1, pays: 90 }];

export const POOL_ZONES = {
  wave_pool: {
    id: "wave_pool",
    label: "Wave Pool",
    description: "Eleven acres of artificial surf. Ride a wave, or toss a ring for chips.",
  },
  hot_tubs: {
    id: "hot_tubs",
    label: "Hot Tubs",
    description: "Warm water, soft light and very loose lips.",
  },
  cabanas: {
    id: "cabanas",
    label: "Cabanas",
    description: "Shade, a day bed and a number to call for champagne.",
  },
  shark_reef: {
    id: "shark_reef",
    label: "Shark Reef",
    description: "Bring a camera. Five species, one tank and no flash, please.",
  },
  beach_club: {
    id: "beach_club",
    label: "Beach Club",
    description: "A quiet sun deck for guests over 21, with its own bar.",
    requiresAge: 21,
  },
  beach_rave: {
    id: "beach_rave",
    label: "Beach Rave",
    description: "Glow sticks, a DJ and one dance to remember.",
  },
};

export const SHARK_SPECIES = {
  sand_tiger: { id: "sand_tiger", label: "Sand tiger shark", points: 1 },
  green_sea_turtle: { id: "green_sea_turtle", label: "Green sea turtle", points: 1 },
  sawfish: { id: "sawfish", label: "Largetooth sawfish", points: 2 },
  golden_ray: { id: "golden_ray", label: "Golden cownose ray", points: 1 },
  jellyfish: { id: "jellyfish", label: "Pacific sea nettle", points: 1 },
};

export const POOL_EVENTS = {
  first_splash: {
    id: "first_splash",
    label: "First splash",
    narrative: "The wave catches you perfectly. Chlorinated triumph.",
    requires: { zones: ["wave_pool"] },
  },
  steam_and_chips: {
    id: "steam_and_chips",
    label: "Steam and chips",
    narrative: "The hot tub has heard about your winning run. The bubbles applaud.",
    requires: { zones: ["hot_tubs"], netPositive: true },
  },
  cabana_king: {
    id: "cabana_king",
    label: "Cabana king",
    narrative: "Your cabana, your rules. The ice bucket respects you.",
    requires: { flags: ["cabana_booked"] },
  },
  reef_photographer: {
    id: "reef_photographer",
    label: "Reef photographer",
    narrative: "Five species captured. The gift shop sells your enthusiasm back to you.",
    requires: { sharkPhotos: 5 },
  },
  beach_club_initiate: {
    id: "beach_club_initiate",
    label: "Beach club regular",
    narrative: "You survived the rope line. The sun deck nods approvingly.",
    requires: { zones: ["beach_club"] },
  },
  rave_til_dawn: {
    id: "rave_til_dawn",
    label: "Rave till dawn",
    narrative: "Glow sticks, bass drops and a wave pool still going at 2 AM.",
    requires: { zones: ["beach_rave"], flags: ["rave_danced"] },
  },
  eleven_acres: {
    id: "eleven_acres",
    label: "Eleven acres conquered",
    narrative: "Every zone in the complex. The lifeguard salutes. You need a nap.",
    requires: { zones: ["wave_pool", "hot_tubs", "cabanas", "shark_reef", "beach_club", "beach_rave"] },
  },
  steve_at_the_reef: {
    id: "steve_at_the_reef",
    label: "The voice of the reef",
    narrative: "A game show host is narrating the shark tunnel. Survey says: apex predator.",
    requires: { zones: ["shark_reef"], flags: ["steve_reef_rumor"] },
  },
};

export function defaultPoolComplexState(overrides = {}) {
  return {
    visitedZones: overrides.visitedZones ?? [],
    actionLog: overrides.actionLog ?? [],
    unlockedEvents: overrides.unlockedEvents ?? [],
    flags: overrides.flags ?? {},
    waveWins: overrides.waveWins ?? 0,
    ringTossWins: overrides.ringTossWins ?? 0,
    sharkPhotos: overrides.sharkPhotos ?? [],
    hotTubSoaks: overrides.hotTubSoaks ?? 0,
    waveRide: overrides.waveRide ?? null,
    raveMoves: overrides.raveMoves ?? [],
    raveRound: overrides.raveRound ?? 0,
    raveStep: overrides.raveStep ?? 0,
    cabanaDay: overrides.cabanaDay ?? null,
    bestPhotos: overrides.bestPhotos ?? {},
    ...overrides,
  };
}

export function ensurePoolComplex(session) {
  if (!session.poolComplex) {
    session.poolComplex = defaultPoolComplexState();
  }
  const defaults = defaultPoolComplexState();
  const pc = session.poolComplex;
  for (const key of Object.keys(defaults)) {
    if (pc[key] === undefined) pc[key] = defaults[key];
  }
  if (!pc.flags) pc.flags = {};
  if (pc.raveMoves.length !== RAVE_ROUNDS.at(-1)) pc.raveMoves = [];
  delete pc.waveTarget;
  return pc;
}

export function attachPoolComplexToSession(session, data) {
  if (data.poolComplex) {
    session.poolComplex = { ...defaultPoolComplexState(), ...data.poolComplex };
  } else {
    ensurePoolComplex(session);
  }
}

function hasAll(haystack, needles) {
  return needles.every((n) => haystack.includes(n));
}

function eventRequirementsMet(session, pc, event) {
  const req = event.requires;
  if (req.zones && !hasAll(pc.visitedZones, req.zones)) return false;
  if (req.sharkPhotos && pc.sharkPhotos.length < req.sharkPhotos) return false;
  if (req.flags && !req.flags.every((f) => pc.flags[f])) return false;
  if (req.netPositive && !isNetPositive(session)) return false;
  return true;
}

function tryUnlockEvents(session) {
  const pc = ensurePoolComplex(session);
  const unlocked = [];
  for (const event of Object.values(POOL_EVENTS)) {
    if (pc.unlockedEvents.includes(event.id)) continue;
    if (!eventRequirementsMet(session, pc, event)) continue;
    pc.unlockedEvents.push(event.id);
    pc.actionLog.push(event.narrative);
    unlocked.push(event);
  }
  return unlocked;
}

function visitZone(session, zoneId) {
  const pc = ensurePoolComplex(session);
  if (!pc.visitedZones.includes(zoneId)) {
    pc.visitedZones.push(zoneId);
  }
  return tryUnlockEvents(session);
}

function finishResult(session, message, unlocked = [], extra = {}) {
  const found = unlocked.length ? `\nStory found: ${unlocked.map((e) => e.label).join(", ")}.` : "";
  return { ok: true, message: message + found, unlock: unlocked[0]?.id, unlocked, ...extra };
}

/** Pick from entries that each carry a `chance`. */
function draw(entries) {
  let roll = secureRandom();
  return entries.find((entry) => (roll -= entry.chance) < 0) ?? entries.at(-1);
}

/** @returns {PoolResult} */
export function enterZone(session, zoneId) {
  const zone = POOL_ZONES[zoneId];
  if (!zone) return { ok: false, message: "That door is a maintenance closet." };
  if (zoneId === "beach_club") return enterBeachClub(session);
  return finishResult(session, zone.description, visitZone(session, zoneId));
}

/* Wave pool */

/**
 * Buy a ride. The wave's size and its breaking beat are settled here, before
 * anything moves. A ride already paid for is handed back, never charged twice.
 * @returns {PoolResult & { ride?: { swell: string, beat: number } }}
 */
export function startWave(session) {
  const pc = ensurePoolComplex(session);
  if (pc.waveRide) return { ok: true, message: "Your wave is waiting.", ride: pc.waveRide };
  if (!session.wallet.debit(POOL_PRICES.wave, "pool", "Wave pool ride")) {
    return { ok: false, message: `A ride is ${fmtChips(POOL_PRICES.wave)}. You have ${fmtChips(session.wallet.balance)}.` };
  }
  const unlocked = visitZone(session, "wave_pool");
  pc.waveRide = { swell: draw(SWELLS).id, beat: secureRandomInt(2, WAVE_BEATS) };
  return finishResult(session, "Paddle out and watch the crest.", unlocked, { ride: pc.waveRide });
}

/** @param {"perfect" | "good" | "miss"} grade @returns {PoolResult} */
export function finishWave(session, grade) {
  const pc = ensurePoolComplex(session);
  if (!pc.waveRide) return { ok: false, message: "Buy a ride first." };
  const swell = SWELLS.find((entry) => entry.id === pc.waveRide.swell) ?? SWELLS[0];
  pc.waveRide = null;
  const payout = grade === "perfect" ? swell.perfect : grade === "good" ? swell.good : 0;
  if (!payout) return { ok: true, won: false, payout: 0, message: "The wave goes over your head. Dry off and try the next one." };
  pc.waveWins += 1;
  session.wallet.credit(payout, "pool", "Wave pool judges");
  const praise = grade === "perfect" ? "Perfect timing" : "Good timing";
  return finishResult(session, `${praise} on a ${swell.label.toLowerCase()}. The judges pay ${fmtChips(payout)}.`, tryUnlockEvents(session), { won: true, payout });
}

/** One whole ride, jumping on `beat`. On the beat is perfect, one beat out is good. */
export function playCatchWave(session, beat = 3) {
  const start = startWave(session);
  if (!start.ok) return start;
  const miss = Math.abs(beat - start.ride.beat);
  return finishWave(session, miss === 0 ? "perfect" : miss === 1 ? "good" : "miss");
}

/* Ring toss */

export const ringChance = (ringIndex, aim = "true") => (RING_TARGETS[ringIndex]?.chance ?? 0) * (RING_AIM[aim] ?? RING_AIM.wide);

/** @param {"true" | "near" | "wide"} [aim] @returns {PoolResult} */
export function playRingToss(session, bet, ringIndex, aim = "true") {
  const target = Number.isInteger(ringIndex) ? RING_TARGETS[ringIndex] : null;
  if (!target) return { ok: false, message: "Pick a target." };
  if (!Number.isInteger(bet) || bet < POOL_PRICES.ringMin || bet > POOL_PRICES.ringMax) {
    return { ok: false, message: `Rings are ${fmtChips(POOL_PRICES.ringMin)} to ${fmtChips(POOL_PRICES.ringMax)} a throw.` };
  }
  const pc = ensurePoolComplex(session);
  if (!session.wallet.debit(bet, "pool", "Ring toss")) {
    return { ok: false, message: `That throw is ${fmtChips(bet)}. You have ${fmtChips(session.wallet.balance)}.` };
  }
  const visited = visitZone(session, "wave_pool");
  if (secureRandom() >= ringChance(ringIndex, aim)) {
    return finishResult(session, `The ring kisses the ${target.label.toLowerCase()} and sinks. You lose ${fmtChips(bet)}.`, visited, { won: false, payout: 0 });
  }
  const payout = bet * target.pays;
  session.wallet.credit(payout, "pool", "Ring toss winner");
  pc.ringTossWins += 1;
  return finishResult(session, `Ringer on the ${target.label.toLowerCase()}. You win ${fmtChips(payout - bet)}.`, [...visited, ...tryUnlockEvents(session)], { won: true, payout });
}

/* Shark Reef */

/**
 * Keep a photo. `score` (0 to 100) is how well the animal was framed.
 * @returns {PoolResult & { fresh?: boolean, best?: number }}
 */
export function photographShark(session, speciesId, score = 50) {
  const pc = ensurePoolComplex(session);
  const visited = visitZone(session, "shark_reef");
  const species = SHARK_SPECIES[speciesId];
  if (!species) return { ok: false, message: "Only water in that one." };
  const last = pc.bestPhotos[speciesId] ?? 0;
  const best = Math.max(last, Math.round(score));
  pc.bestPhotos[speciesId] = best;
  if (pc.sharkPhotos.includes(speciesId)) {
    const line = best > last ? `A better ${species.label.toLowerCase()}: ${best} out of 100.` : `Another ${species.label.toLowerCase()}. Your best is still ${best}.`;
    return finishResult(session, line, visited, { fresh: false, best });
  }
  pc.sharkPhotos.push(speciesId);
  return finishResult(session, `${species.label}, ${best} out of 100. That is ${pc.sharkPhotos.length} of 5 for the album.`, [...visited, ...tryUnlockEvents(session)], { fresh: true, best });
}

/* Hot tubs */

export const SOAKS = {
  gossip: { label: "Listen to the gossip", message: "Word in the bubbles is that a game show host was at the reef yesterday, narrating the sharks.", flag: "steve_reef_rumor" },
  relax: { label: "Just soak", message: "You soak until your chips feel lighter. They are not. You are." },
  challenge: { label: "Ten minutes without checking the odds", message: "A stranger bets you cannot do it. You last four, which is the tub record." },
};

/** @returns {PoolResult} */
export function soakHotTub(session, choiceId) {
  const soak = Object.hasOwn(SOAKS, choiceId) ? SOAKS[choiceId] : null;
  if (!soak) return { ok: false, message: "Pick a way to soak." };
  const pc = ensurePoolComplex(session);
  pc.hotTubSoaks += 1;
  if (soak.flag) pc.flags[soak.flag] = true;
  return finishResult(session, soak.message, visitZone(session, "hot_tubs"));
}

/* Cabanas */

export function cabanaPrice(session) {
  return getSessionTierIndex(session) >= 1 ? Math.round(POOL_PRICES.cabana * CABANA_MEMBER_RATE) : POOL_PRICES.cabana;
}

/** A rental runs until the resort's day turns over. */
export function cabanaToday(session) {
  const day = ensurePoolComplex(session).cabanaDay;
  return day !== null && day === getWorldCycleState(session).dayIndex;
}

/** @returns {PoolResult} */
/** @param {{ free?: boolean }} [opts] free when the club pays */
export function bookCabana(session, { free = false } = {}) {
  const pc = ensurePoolComplex(session);
  const visited = visitZone(session, "cabanas");
  if (cabanaToday(session)) return finishResult(session, "Your cabana is ready, and it is yours all day.", visited);
  const cost = free ? 0 : cabanaPrice(session);
  if (cost && !session.wallet.debit(cost, "pool", "Cabana rental")) {
    return { ok: false, message: `A cabana is ${fmtChips(cost)} for the day. You have ${fmtChips(session.wallet.balance)}.` };
  }
  pc.flags.cabana_booked = true;
  pc.cabanaDay = getWorldCycleState(session).dayIndex;
  return finishResult(session, cost ? `The cabana is yours for the day. ${fmtChips(cost)} paid.` : "The cabana is yours for the day, with our compliments.", [...visited, ...tryUnlockEvents(session)]);
}

export const CABANA_SERVICES = {
  bottle: { label: "Order champagne", price: POOL_PRICES.bottle, message: "Champagne arrives on ice, with two glasses in case you make a friend." },
  nap: { label: "Take a nap", price: 0, message: "You sleep through the hottest hour of the day. Smart money." },
  people_watch: { label: "Watch the pool go by", price: 0, message: "A man in a flamingo ring is losing an argument with a wave. Free entertainment." },
};

/** @returns {PoolResult} */
export function cabanaService(session, serviceId) {
  if (!cabanaToday(session)) return { ok: false, message: "Book a cabana first." };
  const service = Object.hasOwn(CABANA_SERVICES, serviceId) ? CABANA_SERVICES[serviceId] : null;
  if (!service) return { ok: false, message: "Curtis does not know that one." };
  if (service.price && !session.wallet.debit(service.price, "pool", "Cabana service")) {
    return { ok: false, message: `That is ${fmtChips(service.price)}. You have ${fmtChips(session.wallet.balance)}.` };
  }
  if (serviceId === "bottle") recordConsumption(session, POOL_CONSUMABLE_IDS.bottle, { source: "pool_cabana" });
  return { ok: true, message: service.message };
}

/* Beach Club */

/** Pay the cover once; the pass then lasts for the stay. @returns {PoolResult} */
export function enterBeachClub(session) {
  const pc = ensurePoolComplex(session);
  if (pc.flags.beach_club_pass) return finishResult(session, "Welcome back. The rope remembers you.", visitZone(session, "beach_club"));
  if (!session.wallet.debit(POOL_PRICES.cover, "pool", "Beach club cover")) {
    return { ok: false, message: `The cover is ${fmtChips(POOL_PRICES.cover)}. You have ${fmtChips(session.wallet.balance)}.` };
  }
  pc.flags.beach_club_pass = true;
  return finishResult(session, `${fmtChips(POOL_PRICES.cover)} cover paid. Your pass is good for the whole stay.`, visitZone(session, "beach_club"));
}

export const BEACH_CLUB_ACTIONS = {
  bar: { label: "Frozen cocktail", price: POOL_PRICES.frozen, message: "Cold, bright and gone in four sips." },
  sun_deck: { label: "Claim a lounger", price: 0, message: "You find the last lounger in the sun and defend it with a towel." },
  vip_rope: { label: "Sit on the quiet deck", price: POOL_PRICES.vip, message: "Fewer people, better cushions, and somebody brings cold towels." },
};

/** @returns {PoolResult} */
export function beachClubAction(session, actionId) {
  if (!ensurePoolComplex(session).flags.beach_club_pass) return { ok: false, message: "The rope is closed until you pay the cover." };
  const action = Object.hasOwn(BEACH_CLUB_ACTIONS, actionId) ? BEACH_CLUB_ACTIONS[actionId] : null;
  if (!action) return { ok: false, message: "Pick something on the deck." };
  if (action.price && !session.wallet.debit(action.price, "pool", "Beach club")) {
    return { ok: false, message: `That is ${fmtChips(action.price)}. You have ${fmtChips(session.wallet.balance)}.` };
  }
  if (actionId === "bar") recordConsumption(session, POOL_CONSUMABLE_IDS.bar, { source: "pool_beach_club" });
  return { ok: true, message: action.message };
}

/* Beach rave */

/** Buy a dance: one sequence, repeated for 3, then 4, then 5 moves. @returns {PoolResult} */
export function startRaveDance(session) {
  const pc = ensurePoolComplex(session);
  if (pc.raveMoves.length) return { ok: true, message: "The DJ is waiting for you." };
  if (!session.wallet.debit(POOL_PRICES.rave, "pool", "Beach rave dance")) {
    return { ok: false, message: `A dance is ${fmtChips(POOL_PRICES.rave)}. You have ${fmtChips(session.wallet.balance)}.` };
  }
  pc.raveMoves = Array.from({ length: RAVE_ROUNDS.at(-1) }, () => secureRandomInt(0, RAVE_MOVES.length - 1));
  pc.raveRound = 0;
  pc.raveStep = 0;
  return finishResult(session, "Watch the pads, then dance it back.", visitZone(session, "beach_rave"));
}

/** The moves the DJ is showing right now. */
export function raveSequence(session) {
  const pc = ensurePoolComplex(session);
  return pc.raveMoves.slice(0, RAVE_ROUNDS[pc.raveRound]);
}

function endRave(session, payout, message) {
  const pc = ensurePoolComplex(session);
  pc.raveMoves = [];
  pc.raveRound = 0;
  pc.raveStep = 0;
  if (payout) session.wallet.credit(payout, "pool", "Beach rave crowd");
  return finishResult(session, message, tryUnlockEvents(session), { won: payout > 0, payout, over: true });
}

/** @returns {PoolResult & { over?: boolean, roundDone?: boolean }} */
export function submitRaveMove(session, moveIndex) {
  const pc = ensurePoolComplex(session);
  if (!pc.raveMoves.length) return { ok: false, message: "Buy a dance first." };
  if (!RAVE_MOVES[moveIndex]) return { ok: false, message: "Pick a move." };
  if (pc.raveMoves[pc.raveStep] !== moveIndex) {
    const pay = RAVE_PART_PAY[pc.raveRound];
    const tail = pay ? `The crowd still throws in ${fmtChips(pay)}.` : "The crowd claps anyway.";
    return endRave(session, pay, `${RAVE_MOVES[moveIndex]} was off the beat. ${tail}`);
  }
  pc.raveStep += 1;
  if (pc.raveStep < RAVE_ROUNDS[pc.raveRound]) return { ok: true, message: RAVE_MOVES[moveIndex] };
  if (pc.raveRound < RAVE_ROUNDS.length - 1) {
    pc.raveRound += 1;
    pc.raveStep = 0;
    return { ok: true, roundDone: true, message: `Round ${pc.raveRound} done. Next comes ${RAVE_ROUNDS[pc.raveRound]} moves.` };
  }
  pc.flags.rave_danced = true;
  const tip = draw(RAVE_TIPS).pays;
  return endRave(session, tip, `All three rounds. The crowd tips you ${fmtChips(tip)}.`);
}

export function getPoolSummary(session) {
  const pc = ensurePoolComplex(session);
  const parts = [];
  if (pc.visitedZones.length) parts.push(`${pc.visitedZones.length} of 6 places visited`);
  if (pc.sharkPhotos.length) parts.push(`${pc.sharkPhotos.length} of 5 reef photos`);
  if (pc.unlockedEvents.length) parts.push(`${pc.unlockedEvents.length} of ${Object.keys(POOL_EVENTS).length} stories`);
  if (cabanaToday(session)) parts.push("cabana booked");
  return parts.length ? `${parts.join(", ")}.` : "Eleven acres of water, and not a towel in sight.";
}

export function getUnlockedPoolEvents(session) {
  const pc = ensurePoolComplex(session);
  return pc.unlockedEvents.map((id) => POOL_EVENTS[id]).filter(Boolean);
}
