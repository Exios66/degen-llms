/**
 * The resort's dining rooms: menus, how full and how composed you are, who
 * stops by the table, and the bill.
 */

import { recordConsumption, getIntoxicationLevel, isHeightenedIntoxication } from "./intoxication-effects.js";
import { secureRandom } from "./secure-random.js";

export const FULLNESS_MAX = 100;
export const COMPOSURE_MAX = 100;
export const DINING_CUTOFF_INTOX = 85;

/**
 * How much of what you have ordered the house will ever take off one bill.
 * It keeps every gift at the table smaller than the food that earned it.
 */
export const GIFT_SHARE = 0.2;

/** @typedef {"food" | "drink" | "extra"} MenuKind */

/**
 * @typedef {{
 *   id: string, name: string, description: string, price: number, course: "start" | "main" | "finish" | "pour",
 *   kind: MenuKind, satiation: number, prestige: number, potencyId?: string
 * }} MenuItem
 */

export const COURSES = { start: "To start", main: "Mains", finish: "To finish", pour: "To drink" };

export const DINING_VENUES = [
  {
    id: "aureole", name: "Aureole", chef: "Charlie Palmer", type: "American fine dining", priceRange: "$$$$$", hours: "Dinner nightly", location: "East lobby",
    description: "A four-story wine tower with wine angels on wires, and a kitchen that takes its time.",
    menu: [
      { id: "aur_amuse", name: "Amuse-Bouche Flight", description: "Three tiny bites that cost more than your first apartment.", price: 28, course: "start", kind: "food", satiation: 6, prestige: 2 },
      { id: "aur_tasting", name: "Seasonal Tasting Menu", description: "Seven courses. The last three are a blur.", price: 185, course: "main", kind: "food", satiation: 28, prestige: 5 },
      { id: "aur_steak", name: "Dry-Aged Ribeye", description: "Forty-five days of patience. Ten minutes of glory.", price: 96, course: "main", kind: "food", satiation: 22, prestige: 4 },
      { id: "aur_dessert", name: "Chocolate Sphere", description: "Hot sauce poured at the table. Applause optional.", price: 32, course: "finish", kind: "extra", satiation: 10, prestige: 3 },
      { id: "aur_tower_pour", name: "Wine Tower Cabernet", description: "Somebody climbs four stories for your glass.", price: 65, course: "pour", kind: "drink", satiation: 2, prestige: 5, potencyId: "dining_aureole_cab" },
      { id: "aur_champagne", name: "Krug Grande Cuvée Glass", description: "Bubbles that make strangers introduce themselves.", price: 48, course: "pour", kind: "drink", satiation: 1, prestige: 4, potencyId: "dining_aureole_krug" },
    ],
  },
  {
    id: "border_grill", name: "Border Grill", chef: "Mary Sue Milliken and Susan Feniger", type: "Modern Mexican", priceRange: "$$$$", hours: "Brunch and dinner daily", location: "Poolside",
    description: "Bold Mexican cooking beside the lazy river, and a brunch people plan trips around.",
    menu: [
      { id: "bg_guacamole", name: "Tableside Guacamole", description: "Mashed with confidence and too much lime.", price: 18, course: "start", kind: "food", satiation: 8, prestige: 1 },
      { id: "bg_ceviche", name: "Ceviche Trio", description: "Bright, sharp, and slightly judging your pace.", price: 24, course: "start", kind: "food", satiation: 10, prestige: 2 },
      { id: "bg_brunch", name: "Border Brunch Feast", description: "Endless energy. Finite stomach.", price: 55, course: "main", kind: "food", satiation: 26, prestige: 3 },
      { id: "bg_enchiladas", name: "Chicken Enchiladas Suizas", description: "Comfort food in a clean shirt.", price: 32, course: "main", kind: "food", satiation: 20, prestige: 2 },
      { id: "bg_margarita", name: "House Margarita", description: "The pool is right there. Be careful.", price: 16, course: "pour", kind: "drink", satiation: 2, prestige: 1, potencyId: "dining_border_marg" },
      { id: "bg_mezcal", name: "Mezcal Flight", description: "Smoke, citrus and three small decisions.", price: 28, course: "pour", kind: "drink", satiation: 1, prestige: 3, potencyId: "dining_border_mezcal" },
      { id: "bg_bottomless", name: "Brunch Mimosa", description: "The carafe has its own chair.", price: 22, course: "pour", kind: "extra", satiation: 3, prestige: 2, potencyId: "dining_border_bottomless" },
    ],
  },
  {
    id: "stripsteak", name: "Stripsteak", chef: "Michael Mina", type: "Contemporary steakhouse", priceRange: "$$$$$", hours: "Dinner nightly", location: "Casino level",
    description: "Prime and wagyu over a wood fire, fries cooked in duck fat, and a serious bar.",
    menu: [
      { id: "ss_oysters", name: "Oysters on Ice", description: "A dozen reasons to order something cold.", price: 42, course: "start", kind: "food", satiation: 8, prestige: 3 },
      { id: "ss_fries", name: "Duck-Fat Fries", description: "A small tower. It will not stay a tower.", price: 18, course: "start", kind: "extra", satiation: 14, prestige: 2 },
      { id: "ss_wagyu", name: "A5 Wagyu Strip", description: "Marbled like the high-limit floor.", price: 145, course: "main", kind: "food", satiation: 24, prestige: 5 },
      { id: "ss_prime", name: "Prime Bone-In Ribeye", description: "The classic. The reason this place exists.", price: 89, course: "main", kind: "food", satiation: 22, prestige: 4 },
      { id: "ss_cheesecake", name: "Basque Cheesecake", description: "Burnt top, soft middle.", price: 16, course: "finish", kind: "food", satiation: 12, prestige: 2 },
      { id: "ss_old_fashioned", name: "Barrel-Aged Old Fashioned", description: "Smoke, oak and a little swagger.", price: 26, course: "pour", kind: "drink", satiation: 1, prestige: 3, potencyId: "dining_strip_of" },
      { id: "ss_martini", name: "Dirty Martini", description: "Olives that have seen things.", price: 22, course: "pour", kind: "drink", satiation: 1, prestige: 2, potencyId: "dining_strip_martini" },
    ],
  },
];

const VENUES_BY_ID = Object.fromEntries(DINING_VENUES.map((v) => [v.id, v]));
const ITEMS_BY_ID = Object.fromEntries(
  DINING_VENUES.flatMap((v) => v.menu.map((item) => [item.id, { item, venueId: v.id }])),
);

/** Who may stop by, and what each answer does. Positive `chips` come off the bill, within GIFT_SHARE. */
export const DINING_ENCOUNTERS = [
  {
    id: "stranger_crypto", weight: 3, minDrinks: 0, title: "The dinner coin",
    body: "A man in a very new jacket slides into the empty chair. \"Hear me out. Dinner, but as a coin.\"",
    choices: [
      { id: "listen", label: "Hear him out", reply: "He covers a side dish for your time and leaves to pitch the wine list.", effect: { chips: 40, composure: 5 } },
      { id: "block", label: "Look at the waiter", reply: "The waiter needs one look. The chair is empty again.", effect: { composure: 10 } },
    ],
  },
  {
    id: "stranger_wedding", weight: 2, minDrinks: 1, title: "The rehearsal dinner",
    body: "A bridal party has decided you are Uncle Gary. Somebody pins a flower to your jacket.",
    choices: [
      { id: "toast", label: "Give the toast", reply: "You buy a round and say something about love and parking. There is applause.", effect: { chips: -25, score: 15, composure: -5 } },
      { id: "photo", label: "Get in the photo", reply: "You are now in somebody's wedding album for ever.", effect: { egg: "dining_wedding_photo", score: 20 } },
    ],
  },
  {
    id: "stranger_tourist", weight: 3, minDrinks: 0, title: "Lost, with a map",
    body: "A couple with an upside-down map ask if this is the place with the sharks.",
    choices: [
      { id: "help", label: "Turn the map round", reply: "They insist on paying for your bread. The bread was free, so the host takes it off something else.", effect: { chips: 15, composure: 5 } },
      { id: "sharks", label: "Walk them to the reef", reply: "You are back in ten minutes. Your napkin has been refolded.", effect: { score: 10 } },
    ],
  },
  {
    id: "stranger_rival", weight: 2, minDrinks: 2, title: "A rival from the salon",
    body: "Somebody from the high-limit room raises a glass across the floor. It is not entirely friendly.",
    choices: [
      { id: "accept", label: "Accept a drink", reply: "It arrives with their compliments and a very small umbrella.", effect: { drinkBoost: 1, score: 10 } },
      { id: "raise", label: "Send them dessert", reply: "It has a sparkler in it. The whole room knows who won.", effect: { chips: -40, score: 25 } },
    ],
  },
  {
    id: "champagne_surprise", weight: 2, minDrinks: 2, title: "Somebody ordered champagne",
    body: "The sommelier arrives with a $400 bottle that you, apparently, insisted on.",
    choices: [
      { id: "decline", label: "Send it back", reply: "It goes back to the tower without a fuss.", effect: { composure: 15, score: 5 } },
      { id: "split", label: "Take one glass", reply: "One glass, one polite price, and the next table gets the rest.", effect: { chips: -60, drinkBoost: 1, score: 15 } },
      { id: "comp", label: "Text Betty", reply: "Betty texts the sommelier back. You never learn what she said.", effect: { egg: "dining_betty_bailout", composure: 10 } },
    ],
  },
  {
    id: "pit_boss_dinner", weight: 1, minDrinks: 3, title: "The quiet table next to you",
    body: "The diner at the next table lifts a napkin to show a pit boss badge. \"Best manners I have seen all week. Allow me.\"",
    choices: [
      { id: "marker", label: "Accept with thanks", reply: "Something comes off your bill, and nobody mentions it.", effect: { chips: 120, egg: "dining_pit_marker" } },
      { id: "laugh", label: "Insist on paying", reply: "That gets a nod. A nod from the pit is worth having.", effect: { score: 20, composure: 5 } },
    ],
  },
  {
    id: "timeshare_pitch", weight: 2, minDrinks: 3, title: "A free gift, no strings",
    body: "A cheerful pair with a clipboard would like ten minutes of your dinner to discuss a timeshare.",
    choices: [
      { id: "negotiate", label: "Negotiate", reply: "Twenty minutes later they have bought one from you.", effect: { score: 25, composure: 10 } },
      { id: "exit", label: "Not tonight", reply: "They leave a pen. It is a good pen.", effect: { composure: 20 } },
    ],
  },
  {
    id: "celeb_fries", weight: 2, minDrinks: 1, title: "Somebody famous stole a fry",
    body: "A face you know from the billboards leans over and takes a fry off your plate. Cameras flash.",
    choices: [
      { id: "share", label: "Offer the rest", reply: "You share a plate and a story you will tell for years.", effect: { score: 30, egg: "dining_celeb_fries" } },
      { id: "autograph", label: "Name your price", reply: "They sign the menu and pay for the fries.", effect: { chips: 50, score: 15 } },
    ],
  },
  {
    id: "celeb_cameo", weight: 2, minDrinks: 2, title: "Quiet on set",
    body: "A reality show is filming a casual dinner at the next table. They need somebody in the background who can chew.",
    choices: [
      { id: "cameo", label: "Chew for the camera", reply: "Eleven takes. The production covers a course.", effect: { chips: 75, egg: "dining_reality_cameo", composure: -10 } },
      { id: "pass", label: "Turn your chair away", reply: "Your back is very mysterious. They use it anyway.", effect: { score: 10, composure: 10 } },
    ],
  },
  {
    id: "celeb_autograph", weight: 1, minDrinks: 0, title: "A joke for a sparkling water",
    body: "A touring comedian has left their wallet upstairs. They will trade a signed napkin for a sparkling water.",
    choices: [
      { id: "deal", label: "Buy the water", reply: "The napkin says \"You had to be there.\" You were.", effect: { chips: -20, score: 20, egg: "dining_napkin_autograph" } },
      { id: "pass", label: "Point at the tap", reply: "\"That is my closing bit,\" they say, and write it down.", effect: { composure: 5 } },
    ],
  },
  {
    id: "staff_wine_angel", weight: 1, minDrinks: 1, title: "Something from the top shelf",
    body: "A wine angel comes down on a wire until you are eye to eye. \"You have been pacing well. This one is not on the list.\"",
    choices: [
      { id: "accept", label: "Hold out your glass", reply: "It tastes like a library that has been kept warm.", effect: { drinkBoost: 1, score: 35, egg: "dining_wine_angel" } },
      { id: "tip", label: "Tip, and stay with water", reply: "They salute, and rise.", effect: { chips: -80, score: 40, composure: 15 } },
    ],
  },
  {
    id: "staff_whale_host", weight: 1, minDrinks: 2, title: "Your host stops by",
    body: "A casino host appears with a plate you did not order and a look that says they know your average bet.",
    choices: [
      { id: "comp", label: "Take the plate", reply: "It is on the house, and so is part of the last one.", effect: { chips: 60, score: 15 } },
      { id: "intel", label: "Ask about the kitchen", reply: "You now know which night the fish comes in. Guard this.", effect: { egg: "dining_kitchen_gossip", score: 25 } },
    ],
  },
];

/** Stories you can collect at the table. */
export const DINING_EGGS = {
  dining_wedding_photo: "You are in a stranger's wedding album.",
  dining_betty_bailout: "Betty got you out of a $400 bottle by text.",
  dining_pit_marker: "A pit boss admired your table manners.",
  dining_celeb_fries: "You shared fries with somebody who has a publicist.",
  dining_reality_cameo: "You were hungry guest number three on television.",
  dining_napkin_autograph: "You own a signed napkin.",
  dining_wine_angel: "A wine angel poured you something off the list.",
  dining_kitchen_gossip: "You know which night the fish comes in.",
  dining_food_coma: "You ate until the room tilted.",
  dining_clean_sweep: "Five courses in one sitting. Carmen is concerned.",
};

export function defaultDiningState(overrides = {}) {
  return {
    visits: overrides.visits ?? 0,
    lifetimeCourses: overrides.lifetimeCourses ?? 0,
    lifetimeDrinks: overrides.lifetimeDrinks ?? 0,
    encountersSeen: [...(overrides.encountersSeen ?? [])],
    venueHighScores: { ...(overrides.venueHighScores ?? {}) },
    unlockedEggs: [...(overrides.unlockedEggs ?? [])],
    foodComaHallway: Boolean(overrides.foodComaHallway),
    buffetCompCredits: overrides.buffetCompCredits ?? 0,
    // The casino day each daily offer was last used.
    offerDays: { ...(overrides.offerDays ?? {}) },
  };
}

export function ensureDining(session) {
  if (!session.dining) session.dining = defaultDiningState();
  const d = session.dining;
  if (!Array.isArray(d.encountersSeen)) d.encountersSeen = [];
  if (!Array.isArray(d.unlockedEggs)) d.unlockedEggs = [];
  if (!d.venueHighScores || typeof d.venueHighScores !== "object") d.venueHighScores = {};
  d.visits = d.visits ?? 0;
  d.lifetimeCourses = d.lifetimeCourses ?? 0;
  d.lifetimeDrinks = d.lifetimeDrinks ?? 0;
  d.foodComaHallway = Boolean(d.foodComaHallway);
  d.buffetCompCredits = d.buffetCompCredits ?? 0;
  d.offerDays ??= {};
  return d;
}

export function attachDiningToSession(session, data = {}) {
  const raw = data.dining ?? {};
  session.dining = defaultDiningState({
    visits: raw.visits ?? 0,
    lifetimeCourses: raw.lifetimeCourses ?? raw.lifetime_courses ?? 0,
    lifetimeDrinks: raw.lifetimeDrinks ?? raw.lifetime_drinks ?? 0,
    encountersSeen: raw.encountersSeen ?? raw.encounters_seen ?? [],
    venueHighScores: raw.venueHighScores ?? raw.venue_high_scores ?? {},
    unlockedEggs: raw.unlockedEggs ?? raw.unlocked_eggs ?? [],
    foodComaHallway: raw.foodComaHallway ?? raw.food_coma_hallway ?? false,
    buffetCompCredits: raw.buffetCompCredits ?? raw.buffet_comp_credits ?? 0,
    offerDays: raw.offerDays ?? raw.offer_days ?? {},
  });
  return session.dining;
}

export function getVenueById(venueId) {
  return VENUES_BY_ID[venueId] ?? null;
}

/** Fullness you still carry into the next meal after eating too much at the last one. */
export const STILL_FULL = 35;

/** Sit down. Pass the guest to carry over how full the last meal left them. */
export function createSitting(venueId, session = null) {
  const stillFull = Boolean(session && consumeFoodComaFlag(session));
  return {
    venueId,
    tab: 0,
    encounterChips: 0,
    coursesCleared: 0,
    drinksThisSitting: 0,
    fullness: stillFull ? STILL_FULL : 0,
    composure: 80,
    orderedIds: [],
    score: 0,
    busted: false,
    closed: false,
    pendingEncounter: null,
    encounterLog: [],
    lastMessage: stillFull ? "You are still full from last time. Go gently." : "Your table is ready. Take your time with the menu.",
  };
}

export function canEnterDining(session) {
  const level = getIntoxicationLevel(session);
  if (level >= DINING_CUTOFF_INTOX) {
    return {
      ok: false,
      message: "The maître d' suggests some air first. Come back when the floor stops moving.",
    };
  }
  return { ok: true, message: "" };
}

/**
 * Encounter chance rises with drinks this sitting and global intox.
 * @param {{ drinksThisSitting: number }} sitting
 * @param {import("./core.js").PlayerSession} session
 */
export function encounterChance(sitting, session) {
  const intox = getIntoxicationLevel(session);
  const base = 0.06;
  const drinkFactor = sitting.drinksThisSitting * 0.12;
  const intoxFactor = intox * 0.003;
  const heightened = isHeightenedIntoxication(session) ? 0.08 : 0;
  return Math.min(0.78, base + drinkFactor + intoxFactor + heightened);
}

function unlockEgg(session, eggId) {
  if (!eggId || !DINING_EGGS[eggId]) return null;
  const dining = ensureDining(session);
  if (!dining.unlockedEggs.includes(eggId)) {
    dining.unlockedEggs.push(eggId);
    return eggId;
  }
  return null;
}

/** What the house would still take off this bill. */
export const giftRoom = (sitting) => Math.max(0, Math.floor(sitting.tab * GIFT_SHARE) - sitting.encounterChips);

function applyEffect(session, sitting, effect = {}) {
  const notes = [];
  if (effect.chips > 0) {
    const gift = Math.min(effect.chips, giftRoom(sitting));
    if (gift > 0) {
      session.wallet.credit(gift, "dining", "Taken off the bill");
      sitting.encounterChips += gift;
      notes.push(`$${gift} comes off the bill.`);
    }
  } else if (effect.chips < 0) {
    const cost = -effect.chips;
    session.wallet.debit(cost, "dining", "Something extra at the table");
    sitting.tab += cost;
    notes.push(`$${cost} goes on the bill.`);
  }
  if (effect.composure) {
    sitting.composure = Math.max(0, Math.min(COMPOSURE_MAX, sitting.composure + effect.composure));
  }
  if (effect.score) sitting.score += effect.score;
  if (effect.drinkBoost) {
    sitting.drinksThisSitting += effect.drinkBoost;
    recordConsumption(session, "dining_encounter_pour", { source: "dining" });
  }
  if (effect.egg) {
    const unlocked = unlockEgg(session, effect.egg);
    if (unlocked) notes.push(`Story found: ${DINING_EGGS[unlocked]}`);
  }
  return notes;
}

/** Nobody visits the same table twice in one sitting. */
function pickEncounter(sitting, rng) {
  const met = new Set(sitting.encounterLog.map((entry) => entry.id));
  const pool = DINING_ENCOUNTERS.filter((e) => sitting.drinksThisSitting >= e.minDrinks && !met.has(e.id));
  if (!pool.length) return null;
  const total = pool.reduce((s, e) => s + e.weight, 0);
  let roll = rng() * total;
  for (const enc of pool) {
    roll -= enc.weight;
    if (roll <= 0) return enc;
  }
  return pool[pool.length - 1];
}

/**
 * Order and consume an item with a pacing choice.
 * @param {"pace" | "clean_plate" | "chase_shots"} pace
 */
export function orderAndConsume(session, sitting, itemId, pace = "pace", rng = secureRandom) {
  if (sitting.busted || sitting.closed) {
    return { ok: false, message: "This meal is over. Settle the bill." };
  }
  if (sitting.pendingEncounter) return { ok: false, message: "Somebody is waiting for an answer first." };
  if (!["pace", "clean_plate", "chase_shots"].includes(pace)) return { ok: false, message: "Choose how you want to eat." };
  const gate = canEnterDining(session);
  if (!gate.ok) return gate;

  const entry = ITEMS_BY_ID[itemId];
  if (!entry || entry.venueId !== sitting.venueId) {
    return { ok: false, message: "That is not on the menu here." };
  }
  const item = entry.item;
  const diningState = ensureDining(session);
  const useBuffetComp = (diningState.buffetCompCredits ?? 0) > 0 && item.kind === "food";
  if (useBuffetComp) {
    diningState.buffetCompCredits -= 1;
  } else if (!session.wallet.debit(item.price, "dining", `${item.name} @ ${getVenueById(sitting.venueId).name}`)) {
    return { ok: false, message: `${item.name} is $${item.price.toLocaleString()}. You have $${session.wallet.balance.toLocaleString()}.` };
  }

  sitting.tab += useBuffetComp ? 0 : item.price;
  sitting.orderedIds.push(itemId);

  let satiation = item.satiation ?? 8;
  let composureDelta = 0;
  let scoreGain = item.prestige ?? 1;

  const covered = useBuffetComp ? " Your dining credit covers it." : "";
  let message = "";
  if (pace === "pace") {
    satiation = Math.round(satiation * 0.7);
    composureDelta = 5;
    message = `You take your time with the ${item.name}.${covered}`;
  } else if (pace === "clean_plate") {
    satiation = Math.round(satiation * 1.05);
    scoreGain += (item.prestige ?? 1) * 2;
    composureDelta = -3;
    message = `You clear every crumb of the ${item.name}.${covered}`;
  } else {
    satiation = Math.round(satiation * 0.55);
    composureDelta = -10;
    scoreGain += 5;
    sitting.drinksThisSitting += 1;
    recordConsumption(session, "dining_chase_shot", { source: "dining" });
    message = `You have the ${item.name} with something strong beside it.${covered}`;
  }

  sitting.fullness = Math.min(FULLNESS_MAX, sitting.fullness + satiation);
  sitting.composure = Math.max(0, Math.min(COMPOSURE_MAX, sitting.composure + composureDelta));
  sitting.score += scoreGain;
  sitting.coursesCleared += 1;

  if (item.kind === "drink" || item.potencyId) {
    sitting.drinksThisSitting += 1;
    if (item.potencyId) recordConsumption(session, item.potencyId, { source: "dining" });
  }

  sitting.lastMessage = message;
  const dining = ensureDining(session);

  if (sitting.fullness >= FULLNESS_MAX || sitting.composure <= 0) {
    sitting.busted = true;
    sitting.lastMessage = sitting.composure <= 0
      ? "The maître d' has your coat ready. It might be time."
      : "You cannot eat another thing. The room tilts, gently.";
    unlockEgg(session, "dining_food_coma");
    dining.foodComaHallway = true;
    return { ok: true, busted: true, encounter: null, message: sitting.lastMessage };
  }

  let encounter = null;
  if (rng() < encounterChance(sitting, session)) {
    encounter = pickEncounter(sitting, rng);
    sitting.pendingEncounter = encounter
      ? { id: encounter.id, title: encounter.title, body: encounter.body, choices: encounter.choices }
      : null;
  }

  if (sitting.coursesCleared >= 5) unlockEgg(session, "dining_clean_sweep");

  return {
    ok: true,
    busted: false,
    encounter: sitting.pendingEncounter,
    message: sitting.lastMessage,
    fullness: sitting.fullness,
    composure: sitting.composure,
    score: sitting.score,
  };
}

export function resolveEncounter(session, sitting, choiceId) {
  if (sitting.closed) return { ok: false, message: "This meal is over." };
  const pending = sitting.pendingEncounter;
  if (!pending) return { ok: false, message: "Nobody is at your table." };
  const enc = DINING_ENCOUNTERS.find((e) => e.id === pending.id);
  const choice = (enc?.choices ?? pending.choices).find((c) => c.id === choiceId);
  if (!choice) return { ok: false, message: "Choose one of the answers." };
  const cost = -Math.min(0, choice.effect.chips ?? 0);
  if (cost && !session.wallet.canAfford(cost)) return { ok: false, message: `That takes $${cost}. You have $${session.wallet.balance.toLocaleString()}.` };
  const notes = applyEffect(session, sitting, choice.effect);
  const dining = ensureDining(session);
  if (!dining.encountersSeen.includes(pending.id)) dining.encountersSeen.push(pending.id);
  sitting.encounterLog.push({ id: pending.id, choice: choice.id, cost });
  sitting.pendingEncounter = null;
  sitting.lastMessage = [choice.reply, ...notes].filter(Boolean).join(" ");
  return { ok: true, message: sitting.lastMessage, notes };
}

/**
 * Pay the tip, close the bill and keep the best table score.
 * @param {number} [tipPercent] 0–30
 */
export function settleSitting(session, sitting, tipPercent = 18) {
  if (sitting.closed) {
    return { ok: true, message: "This bill is paid.", total: sitting.tab, score: sitting.score };
  }
  const tip = Math.max(0, Math.round(sitting.tab * (Math.min(30, Math.max(0, tipPercent)) / 100)));
  if (tip > 0) {
    if (session.wallet.debit(tip, "dining", "Dining tip")) {
      sitting.tab += tip;
    }
  }
  const dining = ensureDining(session);
  dining.visits += 1;
  dining.lifetimeCourses += sitting.coursesCleared;
  dining.lifetimeDrinks += sitting.drinksThisSitting;
  const prev = dining.venueHighScores[sitting.venueId] ?? 0;
  if (sitting.score > prev) dining.venueHighScores[sitting.venueId] = sitting.score;
  session.recordVisit("dining");
  session.recordResult("dining", sitting.encounterChips - sitting.tab, sitting.coursesCleared || 1);
  sitting.closed = true;
  sitting.pendingEncounter = null;
  const venue = getVenueById(sitting.venueId);
  return {
    ok: true,
    message: `Closed out at ${venue?.name ?? "the restaurant"}: $${(sitting.tab - sitting.encounterChips).toLocaleString()}, table score ${sitting.score}.`,
    total: sitting.tab,
    score: sitting.score,
    tip,
  };
}

export function diningSummary(session) {
  const d = ensureDining(session);
  return {
    visits: d.visits,
    lifetimeCourses: d.lifetimeCourses,
    lifetimeDrinks: d.lifetimeDrinks,
    eggs: d.unlockedEggs.length,
    eggTotal: Object.keys(DINING_EGGS).length,
    encounters: d.encountersSeen.length,
    highScores: { ...d.venueHighScores },
  };
}

export function consumeFoodComaFlag(session) {
  const d = ensureDining(session);
  if (!d.foodComaHallway) return false;
  d.foodComaHallway = false;
  return true;
}
