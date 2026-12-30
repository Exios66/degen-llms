/**
 * The Velvet Ledger, the resort's late-night members' lounge: a stage, a long
 * bar, people worth talking to, and three games with money on them.
 */

import { TransactionKind } from "./core.js";
import { recordConsumption } from "./intoxication-effects.js";
import { adjustRapport } from "./phone-rapport.js";
import { TIERS, tierForWagered } from "./rewards.js";
import { getEffectiveLifetimeWagered, getSessionTierIndex } from "./resort-bridge.js";
import { secureRandom, secureRandomInt } from "./secure-random.js";

/** @readonly */
export const CLUB_NAME = "The Velvet Ledger";
export const CLUB_TAGLINE = "Live music, low lamps, and nobody taking photographs.";

/** Gold status opens the rope. So does a suite key, or a call from your room. */
export const GENTLEMANS_CLUB_MIN_REWARDS_TIER_IDX = 2;

export function canEnterGentlemansClub(session) {
  const rewardsTier = tierForWagered(getEffectiveLifetimeWagered(session));
  const rewardsIdx = getSessionTierIndex(session);
  const roomType = session.hotel?.roomType;
  const suiteOrBetter = roomType === "suite" || roomType === "penthouse";
  const calls = session.hotel?.roomAmenities?.phoneCalls ?? [];
  const calledClub = calls.includes("gentlemans_club");
  const clubState = session.gentlemansClub;
  const priorMember = (clubState?.visits ?? 0) > 0 || (clubState?.rainCount ?? 0) > 0;

  if (rewardsIdx >= GENTLEMANS_CLUB_MIN_REWARDS_TIER_IDX || suiteOrBetter || calledClub || priorMember) {
    return { ok: true, rewardsTier, suiteOrBetter, calledClub, priorMember };
  }

  return {
    ok: false,
    wagered: getEffectiveLifetimeWagered(session),
    needed: TIERS[GENTLEMANS_CLUB_MIN_REWARDS_TIER_IDX].minWagered,
    reason: `You are ${rewardsTier.label} for now. Gold status, a suite key, or a call to the club from your room phone opens the rope.`,
  };
}

export const RAIN_TIERS = [
  { id: "drizzle", label: "Drizzle", amount: 100, tipChance: 0.15, tipBack: [20, 60], rapport: 1 },
  { id: "shower", label: "Shower", amount: 500, tipChance: 0.28, tipBack: [80, 200], rapport: 2 },
  { id: "storm", label: "Storm", amount: 2000, tipChance: 0.4, tipBack: [300, 900], rapport: 4 },
  { id: "monsoon", label: "Monsoon", amount: 10000, tipChance: 0.55, tipBack: [1500, 5000], rapport: 8 },
];

export const CLUB_BAR = [
  { id: "gc_club_soda", name: "Club Soda with a Look", description: "Ice, lime, quiet judgment.", price: 12 },
  { id: "gc_old_fashioned", name: "Ledger Old Fashioned", description: "Bourbon, demerara and an orange peel.", price: 28 },
  { id: "gc_martini", name: "Membership Martini", description: "Gin so dry it files a complaint.", price: 32 },
  { id: "gc_negroni", name: "Noir Negroni", description: "Campari, sweet vermouth, secrets.", price: 30 },
  { id: "gc_champagne_coupe", name: "Coupe of Ruinart", description: "By the glass, and still a statement.", price: 45 },
  { id: "gc_japanese_whisky", name: "Yamazaki 12", description: "A quiet pour over one clear sphere.", price: 65 },
  { id: "gc_tequila_anejo", name: "Clase Azul Añejo", description: "From the tall painted bottle.", price: 85 },
  { id: "gc_cognac", name: "Hennessy Paradis", description: "One ounce of very old weather.", price: 120 },
  { id: "gc_bottle_dom", name: "Dom Pérignon, the bottle", description: "Ice bucket. Sparklers on request.", price: 450 },
  { id: "gc_bottle_cristal", name: "Cristal, the bottle", description: "The room notices. Everyone notices.", price: 650 },
  { id: "gc_bottle_ace_of_spades", name: "Armand de Brignac, the bottle", description: "Gold bottle, gold bucket, no subtlety.", price: 900 },
  { id: "gc_bottle_louis_xiii", name: "Louis XIII, the bottle", description: "The ledger remembers this one for ever.", price: 3500 },
  { id: "gc_bottle_rare_scotch", name: "Macallan 25, the bottle", description: "Highland royalty in crystal.", price: 2800 },
  { id: "gc_velvet_flight", name: "Velvet Flight", description: "Five small pours, and Blair picks them.", price: 180 },
];

export const CLUB_ENCOUNTERS = [
  {
    id: "hostess_viva", cast: "club_hostess_viva", name: "Viva", role: "Runs the floor", blurb: "A clipboard, a smile, and every table in her head.",
    choices: [
      { label: "Ask for a better table", cost: 200, rapport: 2, message: "Viva moves you two rows closer to the stage. You can see the pianist's left hand now." },
      { label: "Ask who is on the list", cost: 500, rapport: 4, setFlag: "egg_velvet_guest_list", message: "She turns the clipboard round for one second. \"The man in row F still owes us a coupe. Do not be him.\"" },
      { label: "Just talk", cost: 0, rapport: 1, message: "You talk about the weather, the band, and how to spot a whale by the shoes." },
    ],
  },
  {
    id: "dealer_dante", cast: "doorman_dante", name: "Dante", role: "One table, behind smoked glass", blurb: "One table, one shoe, and a very steady hand.",
    choices: [
      { label: "Sit down for Felt Flip", cost: 0, minigame: "felt_flip", message: "Dante squares the shoe. \"High or low.\"" },
      { label: "Ask about the side bet", cost: 100, credit: 80, rapport: 1, message: "\"The side bet pays in stories,\" says Dante. \"Tonight it also pays $80.\"" },
      { label: "Watch a few hands", cost: 0, message: "You watch, you nod, you leave with everything you came with. Rare." },
    ],
  },
  {
    id: "bottle_blair", cast: "club_bottle_blair", name: "Blair", role: "Runs the bar", blurb: "She can name every bottle on that wall with her back to it.",
    choices: [
      { label: "Order the sparkler parade", cost: 300, rapport: 3, message: "Six sparklers and a brass band cross the room to your table. It is nobody's birthday." },
      { label: "Take her memory challenge", cost: 0, minigame: "bottle_memory", message: "Blair lines up five bottles. \"Watch closely.\"" },
      { label: "Ask for something off the menu", cost: 400, setFlag: "egg_off_menu_pour", message: "She pours from a bottle with no label. It tastes like the last page of a good book." },
    ],
  },
  {
    id: "security_sasha", cast: "club_security_sasha", name: "Sasha", role: "Keeps the rope", blurb: "An earpiece, a good coat, and no patience for cameras.",
    choices: [
      { label: "Ask about the back hallway", cost: 0, requiresRain: 1, setFlag: "egg_velvet_back_hall", message: "Sasha nods once and a service door clicks. Behind it are forty unclaimed coats and one gold umbrella." },
      { label: "Ask for the quiet booth", cost: 350, rapport: 2, message: "You are led to a booth where the bass is polite and the lamp is on your side." },
      { label: "Put your phone away", cost: 0, message: "Sasha has seen a lot of guests. Very few of them do this. You get a nod." },
    ],
  },
];

/** What you can find out here. `hint` shows until you have. */
export const CLUB_SECRETS = {
  egg_velvet_ledger: { title: "Your name in the ledger", hint: "Tip the room $5,000 in all.", text: "Somebody underlined it. Twice." },
  egg_monsoon_receipt: { title: "The receipt for the weather", hint: "Call a monsoon after an earlier shower.", text: "It lists one item: rain." },
  egg_velvet_guest_list: { title: "Row F, seat nine", hint: "Ask Viva who is on the list.", text: "He still owes them a coupe." },
  egg_off_menu_pour: { title: "The bottle with no label", hint: "Ask Blair for something off the menu.", text: "Blair will not say. You have stopped asking." },
  egg_velvet_back_hall: { title: "Forty coats and an umbrella", hint: "Tip the room once, then ask Sasha about the hallway.", text: "The umbrella is gold. Nobody has come back for it." },
  egg_louis_toast: { title: "The hundred-year toast", hint: "Buy the bottle of Louis XIII.", text: "The bar stood up. You stood up. Somebody sang." },
  egg_velvet_bar_tab: { title: "A stool with your shape in it", hint: "Order five drinks at the Ledger Bar.", text: "Blair starts pouring when she sees your shoes." },
  egg_perfect_cascade: { title: "Right on the line", hint: "Stop the champagne exactly on the gold line.", text: "The band stopped to look." },
  egg_triple_ace: { title: "Three of a kind", hint: "Remember a round of three gold bottles.", text: "Blair very nearly smiled." },
  egg_felt_ace: { title: "The low card", hint: "Call low and turn an ace.", text: "Dante tipped his hat to you." },
};

/** Tonight's act changes with the casino day. */
export const CLUB_ACTS = [
  { id: "trio", name: "The Late Edition", kind: "Jazz trio", lines: ["They open with something slow. The bass player has his eyes shut and has not missed a note since 1998.", "The pianist plays the tune from the elevator, and somehow it is heartbreaking.", "Last number. The drummer uses only brushes and one raised eyebrow."] },
  { id: "comic", name: "Dolores Finch", kind: "Comedy", lines: ["\"I asked the front desk for a room with a view. They gave me a mirror and said good luck.\"", "\"My husband has a system for roulette. The system is, he goes, and I hide the car keys.\"", "\"The buffet closes at ten. I close at ten fifteen. We have an understanding.\""] },
  { id: "magician", name: "The Adequate Arturo", kind: "Magic", lines: ["He finds your card. It is not your card. He is very gracious about it.", "He makes the coat check ticket vanish. Then he asks if anybody has seen it.", "The dove was a napkin all along. The dove is also in his hat. You are no longer sure about anything."] },
  { id: "singer", name: "Marguerite Vale", kind: "Torch songs", lines: ["She sings one about a man who left on the 6:15. Everybody checks the time.", "The spotlight finds her a second late, and she waits for it. The room laughs with her.", "She ends on a note so quiet that the ice machine apologises."] },
];

/** The hand-played games. Chances are cumulative shares of one. */
export const CASCADE_MOODS = [
  { id: "quiet", label: "A quiet room", chance: 0.5, perfect: 60, good: 40 },
  { id: "lively", label: "A lively room", chance: 0.35, perfect: 110, good: 80 },
  { id: "roaring", label: "A roaring room", chance: 0.15, perfect: 180, good: 140 },
];
export const CASCADE_BAND = { from: 0.62, to: 0.78, centre: 0.7, perfect: 0.025 };

export const BOTTLE_LABELS = ["Dom", "Cristal", "Ace", "Paradis", "Macallan"];
export const BOTTLE_ROUNDS = [3, 4, 5, 6];
/** What you keep if you miss, by how many rounds you had finished. */
export const BOTTLE_PART_PAY = [0, 25, 50, 75];
/** What is under the last cork when you remember every round. */
export const BOTTLE_CORKS = [
  { chance: 0.45, pays: 75 }, { chance: 0.35, pays: 150 }, { chance: 0.15, pays: 225 }, { chance: 0.05, pays: 400 },
];

export const CLUB_MINIGAMES = [
  { id: "tip_cascade", name: "Tip Cascade", blurb: "Champagne climbs a tower of glasses. Stop it on the gold line.", ante: 100 },
  { id: "bottle_memory", name: "Bottle Memory", blurb: "Blair lights up bottles, one more each round. Repeat the order.", ante: 150 },
  { id: "felt_flip", name: "Felt Flip", blurb: "Call high or low on one card. A seven belongs to Dante.", ante: 250 },
];

const anteFor = (id) => CLUB_MINIGAMES.find((game) => game.id === id).ante;
const short = (session, amount) => `That takes $${amount.toLocaleString()}. You have $${session.wallet.balance.toLocaleString()}.`;

/** Pick from a list whose `chance` shares add up to one. */
function draw(entries) {
  let roll = secureRandom();
  return entries.find((entry) => (roll -= entry.chance) < 0) ?? entries.at(-1);
}

function ensureRpgFlags(session) {
  return session.ensureRpgState?.().flags ?? (session.rpg = session.rpg || { flags: {} }).flags;
}

export function defaultClubState() {
  return {
    visits: 0,
    rainCount: 0,
    totalRained: 0,
    drinks: [],
    encounters: [],
    minigamesPlayed: 0,
    eggs: [],
    cascade: null,
    bottles: null,
  };
}

export function ensureClub(session) {
  if (!session.gentlemansClub) session.gentlemansClub = defaultClubState();
  const c = session.gentlemansClub;
  c.visits ??= 0;
  c.rainCount ??= 0;
  c.totalRained ??= 0;
  c.drinks ??= [];
  c.encounters ??= [];
  c.minigamesPlayed ??= 0;
  c.eggs ??= [];
  c.cascade ??= null;
  c.bottles ??= null;
  return c;
}

export function attachClubToSession(session, data = {}) {
  const raw = data.gentlemansClub ?? data.gentlemans_club ?? {};
  session.gentlemansClub = {
    ...defaultClubState(),
    ...raw,
    drinks: [...(raw.drinks ?? [])],
    encounters: [...(raw.encounters ?? [])],
    eggs: [...(raw.eggs ?? [])],
  };
  return session.gentlemansClub;
}

function discoverEgg(session, flag) {
  if (!flag) return false;
  const club = ensureClub(session);
  const flags = ensureRpgFlags(session);
  if (flags[flag]) return false;
  flags[flag] = true;
  if (!club.eggs.includes(flag)) club.eggs.push(flag);
  return true;
}

/**
 * Tip the room.
 * @param {import("./core.js").PlayerSession} session
 * @param {string} tierId
 */
export function makeItRain(session, tierId) {
  const tier = RAIN_TIERS.find((t) => t.id === tierId);
  if (!tier) return { ok: false, message: "Pick how hard it should rain." };
  if (!session.wallet.debit(tier.amount, "gentlemans_club", `Made it rain: ${tier.label}`)) {
    return { ok: false, message: short(session, tier.amount) };
  }
  const club = ensureClub(session);
  club.rainCount += 1;
  club.totalRained += tier.amount;
  adjustRapport(session, "host_representative", tier.rapport);

  let tipBack = 0;
  if (secureRandom() < tier.tipChance) {
    tipBack = secureRandomInt(tier.tipBack[0], tier.tipBack[1]);
    session.wallet.credit(tipBack, "gentlemans_club", "The room sent some back");
  }
  const eggs = [];
  if (tier.id === "monsoon" && club.rainCount >= 2 && discoverEgg(session, "egg_monsoon_receipt")) eggs.push("egg_monsoon_receipt");
  if (club.totalRained >= 5000 && discoverEgg(session, "egg_velvet_ledger")) eggs.push("egg_velvet_ledger");
  session.recordVisit("gentlemans_club");
  return {
    ok: true, tipBack, eggs, egg: eggs[0] ?? null,
    message: `$${tier.amount.toLocaleString()} for the band, the bar and the coat check. ${tipBack ? `The room sends $${tipBack.toLocaleString()} back to you.` : "They play you a fanfare."}`,
  };
}

export function orderClubDrink(session, drinkId) {
  const drink = CLUB_BAR.find((d) => d.id === drinkId);
  if (!drink) return { ok: false, message: "That is not on the shelf." };
  if (!session.wallet.debit(drink.price, "gentlemans_club", `${drink.name} @ ${CLUB_NAME}`)) {
    return { ok: false, message: short(session, drink.price) };
  }
  const club = ensureClub(session);
  club.drinks.push(drinkId);
  recordConsumption(session, drinkId, { source: "gentlemans_club" });
  let egg = null;
  if (drinkId === "gc_bottle_louis_xiii" && discoverEgg(session, "egg_louis_toast")) {
    egg = "egg_louis_toast";
  }
  if (club.drinks.length >= 5 && discoverEgg(session, "egg_velvet_bar_tab")) {
    egg = egg ?? "egg_velvet_bar_tab";
  }
  session.recordVisit("gentlemans_club");
  return {
    ok: true,
    egg,
    message: `${drink.name}, $${drink.price.toLocaleString()}. Cheers.`,
  };
}

/**
 * @param {import("./core.js").PlayerSession} session
 * @param {string} encounterId
 * @param {number} choiceIndex
 */
export function runClubEncounter(session, encounterId, choiceIndex) {
  const enc = CLUB_ENCOUNTERS.find((e) => e.id === encounterId);
  if (!enc) return { ok: false, message: "They have gone home for the night." };
  const choice = enc.choices[choiceIndex];
  if (!choice) return { ok: false, message: "Pick something to say." };

  const club = ensureClub(session);
  if (choice.requiresRain && club.rainCount < choice.requiresRain) {
    return { ok: false, message: "Sasha talks to guests who have tipped the room. Make it rain once first." };
  }
  if (choice.cost > 0 && !session.wallet.debit(choice.cost, "gentlemans_club", `${enc.name}: ${choice.label}`)) {
    return { ok: false, message: short(session, choice.cost) };
  }
  if (choice.credit) {
    session.wallet.credit(choice.credit, "gentlemans_club", `${enc.name} pays the side bet`);
  }
  if (choice.rapport) adjustRapport(session, "host_representative", choice.rapport);
  let egg = null;
  if (choice.setFlag && discoverEgg(session, choice.setFlag)) egg = choice.setFlag;
  if (!club.encounters.includes(encounterId)) club.encounters.push(encounterId);
  session.recordVisit("gentlemans_club");

  return {
    ok: true,
    minigame: choice.minigame ?? null,
    egg,
    message: choice.message,
  };
}

/* Tip Cascade: pay, see what kind of room it is, and stop the champagne on the line. */

export function startTipCascade(session) {
  const club = ensureClub(session);
  if (club.cascade) return { ok: true, mood: CASCADE_MOODS.find((mood) => mood.id === club.cascade) };
  const ante = anteFor("tip_cascade");
  if (!session.wallet.debit(ante, "gentlemans_club", "Tip Cascade", TransactionKind.WAGER)) return { ok: false, message: short(session, ante) };
  const mood = draw(CASCADE_MOODS);
  club.cascade = mood.id;
  club.minigamesPlayed += 1;
  session.recordVisit("gentlemans_club");
  return { ok: true, mood };
}

/** @param {number} stopAt how full the tower was, 0 to 1 */
export function finishTipCascade(session, stopAt) {
  const club = ensureClub(session);
  const mood = CASCADE_MOODS.find((entry) => entry.id === club.cascade);
  if (!mood) return { ok: false, message: "Start the champagne first." };
  club.cascade = null;
  const hit = stopAt >= CASCADE_BAND.from && stopAt <= CASCADE_BAND.to;
  const perfect = Math.abs(stopAt - CASCADE_BAND.centre) <= CASCADE_BAND.perfect;
  const payout = perfect ? mood.perfect : hit ? mood.good : 0;
  if (payout) session.wallet.credit(payout, "gentlemans_club", "Tip Cascade", TransactionKind.WIN);
  session.recordResult("gentlemans_club", payout - anteFor("tip_cascade"));
  const egg = perfect && discoverEgg(session, "egg_perfect_cascade") ? "egg_perfect_cascade" : null;
  return {
    ok: true, hit, perfect, payout, egg,
    message: perfect ? `Right on the line. The room sends you $${payout}.` : hit ? `Close to the line. The room sends you $${payout}.` : stopAt < CASCADE_BAND.from ? "Too soon. The top glasses are dry." : "Too late. It is all over the table.",
  };
}

export function playTipCascade(session, stopAt) {
  const started = startTipCascade(session);
  return started.ok ? finishTipCascade(session, stopAt) : started;
}

/* Bottle Memory: pay once, then repeat a longer order each round. */

/** The round in play as `{ round, sequence }`, or null. */
export function bottleRound(session) {
  const { bottles } = ensureClub(session);
  return bottles ? { round: bottles.round, sequence: bottles.order.slice(0, BOTTLE_ROUNDS[bottles.round]) } : null;
}

export function startBottleMemory(session) {
  const club = ensureClub(session);
  if (club.bottles) return { ok: true, ...bottleRound(session) };
  const ante = anteFor("bottle_memory");
  if (!session.wallet.debit(ante, "gentlemans_club", "Bottle Memory", TransactionKind.WAGER)) return { ok: false, message: short(session, ante) };
  club.bottles = { round: 0, order: Array.from({ length: BOTTLE_ROUNDS.at(-1) }, () => BOTTLE_LABELS[secureRandomInt(0, BOTTLE_LABELS.length - 1)]) };
  club.minigamesPlayed += 1;
  session.recordVisit("gentlemans_club");
  return { ok: true, ...bottleRound(session) };
}

/** Answer the round in play. An answer of the wrong length changes nothing. */
export function answerBottleMemory(session, guess) {
  const club = ensureClub(session);
  const current = bottleRound(session);
  if (!current) return { ok: false, message: "Ask Blair to line up the bottles first." };
  const { round, sequence } = current;
  if (!Array.isArray(guess) || guess.length !== sequence.length || guess.some((label) => !BOTTLE_LABELS.includes(label))) {
    return { ok: false, message: `Name all ${sequence.length} bottles.` };
  }
  const correct = sequence.every((label, i) => label === guess[i]);
  const egg = correct && round === 0 && sequence.every((label) => label === "Ace") && discoverEgg(session, "egg_triple_ace") ? "egg_triple_ace" : null;
  if (correct && round < BOTTLE_ROUNDS.length - 1) {
    club.bottles.round += 1;
    return { ok: true, correct, done: false, payout: 0, egg, message: `Right. Now ${BOTTLE_ROUNDS[round + 1]} bottles.` };
  }
  const payout = correct ? draw(BOTTLE_CORKS).pays : BOTTLE_PART_PAY[round];
  club.bottles = null;
  if (payout) session.wallet.credit(payout, "gentlemans_club", "Bottle Memory", TransactionKind.WIN);
  session.recordResult("gentlemans_club", payout - anteFor("bottle_memory"));
  return {
    ok: true, correct, done: true, payout, egg, sequence,
    message: correct ? `There is $${payout} under the last cork.` : `It was ${sequence.join(", ")}.${payout ? ` You keep $${payout} for the rounds you finished.` : ""}`,
  };
}

const RANKS = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

/** One card: 8 to king is high, ace to 6 is low, and 7 is the house's. */
export function playFeltFlip(session, call) {
  if (call !== "high" && call !== "low") return { ok: false, message: "Call high or low." };
  const ante = anteFor("felt_flip");
  if (!session.wallet.debit(ante, "gentlemans_club", "Felt Flip", TransactionKind.WAGER)) return { ok: false, message: short(session, ante) };
  ensureClub(session).minigamesPlayed += 1;
  const card = secureRandomInt(1, 13);
  const win = call === "high" ? card >= 8 : card <= 6;
  const payout = win ? ante * 2 : 0;
  if (win) session.wallet.credit(payout, "gentlemans_club", "Felt Flip", TransactionKind.WIN);
  const egg = win && card === 1 && discoverEgg(session, "egg_felt_ace") ? "egg_felt_ace" : null;
  session.recordVisit("gentlemans_club");
  session.recordResult("gentlemans_club", payout - ante);
  const rank = RANKS[card];
  return {
    ok: true, win, card: rank, payout, egg,
    message: card === 7 ? `A seven. That one is Dante's.` : win ? `${rank}. You called ${call} and win $${ante}.` : `${rank}. You called ${call}.`,
  };
}

export function clubSummary(session) {
  const club = ensureClub(session);
  return {
    visits: club.visits,
    rainCount: club.rainCount,
    totalRained: club.totalRained,
    drinks: club.drinks.length,
    encounters: club.encounters.length,
    minigamesPlayed: club.minigamesPlayed,
    eggs: club.eggs.length,
  };
}

export function markClubVisit(session) {
  const club = ensureClub(session);
  club.visits += 1;
  session.recordVisit("gentlemans_club");
  return club;
}
