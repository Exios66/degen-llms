import { fmtChips } from "./core.js";
import { recordConsumption } from "./intoxication-effects.js";
import { defaultStay, ensureHotel, isNetPositive } from "./hotel.js";
import { ensureAmenities, perkPrice, soberUp } from "./casino-amenities.js";
import { TIERS } from "./rewards.js";
import { resortRequirementsMet, hintForEvent, getSessionTierIndex } from "./resort-bridge.js";
import { getWorldPhase } from "./world-cycle.js";

/**
 * What came of using something in the room. `unlocked` lists the stories it completed.
 * @typedef {{ ok: boolean, title?: string, message: string, unlock?: string, unlocked?: { id: string, label: string, narrative: string }[] }} AmenityResult
 */

export const TV_CHANNELS = {
  news: {
    id: "news",
    label: "Channel 4: Financial News Loop",
    description: "A pundit explains why your vacation is inflationary. You change the channel.",
    flavor: "Markets are jittery. So are you.",
  },
  aquarium: {
    id: "aquarium",
    label: "Channel 47: Shark Reef Live",
    description: "Sand tiger sharks circle the acrylic tunnel. A school group presses their faces to the glass.",
    flavor: "The shark makes eye contact. It has seen worse nights than yours.",
  },
  wave_pool: {
    id: "wave_pool",
    label: "Channel 12: Wave Pool Cam",
    description: "Artificial surf rolls across eleven acres of chlorinated ambition.",
    flavor: "Someone loses a hat every thirty seconds. Vegas efficiency.",
  },
  vegas_loop: {
    id: "vegas_loop",
    label: "Channel 99: Sin City Highlights",
    description: "Montage of neon, fountains, and questionable life choices on a ten-minute loop.",
    flavor: "The montage knows what you did last night. It doesn't judge. Much.",
  },
  steve_harvey: {
    id: "steve_harvey",
    label: "Channel 88: Steve Harvey Race Replay",
    description: "Steve Harvey calls a photo finish with theatrical certainty. Family Feud energy on a racetrack.",
    flavor: "\"And the winner is...\" You already bet the trifecta. Results pending. Survey says… bet the long shot!",
    requiresNetPositive: true,
  },
  foreign_films: {
    id: "foreign_films",
    label: "Channel 203: Untranslated Cinema",
    description: "A French noir at 2 AM. No subtitles. You understand perfectly anyway.",
    flavor: "The protagonist also made bad decisions in a hotel room.",
  },
  arena_boxing: {
    id: "arena_boxing",
    label: "Channel 22: ULTRA Arena Fight Replay",
    description: "Last night's championship bout loops in slow motion. The crowd roars on a ten-second delay.",
    flavor: "Michelob ULTRA Arena, where punches echo louder than slot machines.",
  },
  house_of_blues: {
    id: "house_of_blues",
    label: "Channel 55: House of Blues Live",
    description: "Blues riffs drift from the venue next door. The bass travels through concrete and minibar sensors.",
    flavor: "Gold tier gets priority line. You get priority guilt for not going down.",
    minTierIndex: 2,
  },
};

export const MINIBAR_ITEMS = {
  mini_vodka: {
    id: "mini_vodka",
    label: "Mini vodka",
    price: 12,
    flavor: "Tastes like regret and complimentary ice.",
  },
  salted_almonds: {
    id: "salted_almonds",
    label: "Salted almonds",
    price: 18,
    flavor: "Sustainably sourced from your wallet.",
  },
  champagne_split: {
    id: "champagne_split",
    label: "Champagne split",
    price: 45,
    flavor: "Pop the cork. The minibar sensor applauds silently.",
  },
  energy_drink: {
    id: "energy_drink",
    label: "Energy drink",
    price: 9,
    flavor: "For when the casino floor is still winning.",
  },
  bottled_water: {
    id: "bottled_water",
    label: "Bottled water",
    price: 8,
    flavor: "Somehow costs almost as much as the vodka. Capitalism.",
  },
  noir_herb_preroll: {
    id: "noir_herb_preroll",
    label: "Noir pre-roll",
    price: 55,
    flavor: "State-sanctioned recreational herb. Farm-to-lounge, no photos.",
    minTierIndex: 4,
  },
  foundation_edible: {
    id: "foundation_edible",
    label: "Foundation Room edible",
    price: 75,
    flavor: "Velvet-rope gummy. The lounge sommelier nods approvingly.",
    minTierIndex: 4,
    roomTypes: ["penthouse"],
    requiresCall: "foundation_room",
  },
  stare_at_minibar: {
    id: "stare_at_minibar",
    label: "Open the door, take nothing",
    price: 50,
    flavor: "The sensor charges you for proximity. Classic Vegas hospitality.",
  },
};

export const PHONE_CALLS = {
  home: {
    id: "home",
    label: "Call home",
    destination: "Mom in Ohio",
    flavor: "\"Are you winning, honey?\" You lie beautifully. She knows.",
  },
  tokyo: {
    id: "tokyo",
    label: "Call Tokyo at 3 AM",
    destination: "Tokyo: wrong timezone, right energy",
    flavor: "A salaryman answers. You discuss fish markets and existential dread.",
  },
  ex: {
    id: "ex",
    label: "Call your ex",
    destination: "Voicemail (full)",
    flavor: "The mailbox is full. So is your minibar, soon.",
  },
  concierge: {
    id: "concierge",
    label: "Call concierge",
    destination: "Front desk, actually helpful",
    flavor: "\"Pool party on the 11th floor tonight. Dress code: confident.\"",
  },
  bookie: {
    id: "bookie",
    label: "Call Pete the bookie",
    destination: "Off-strip, picks up first ring",
    flavor: "\"The three horse is live. You still good for two hundred?\"",
  },
  paris: {
    id: "paris",
    label: "Call Paris: romantic wrong number",
    destination: "A café near the Seine",
    flavor: "Someone answers in French. You order a croissant anyway. They hang up.",
  },
  random_foreign: {
    id: "random_foreign",
    label: "Dial a random foreign number",
    destination: "Unknown international prefix",
    flavor: "A butler answers. \"Buckingham Palace, good evening.\" You apologize and order room service instead.",
  },
  house_of_blues: {
    id: "house_of_blues",
    label: "Call House of Blues box office",
    destination: "Mandalay Bay music venue",
    flavor: "\"Tonight's show is sold out. Gold members get the priority line. You're in. Sort of.\"",
    minTierIndex: 2,
  },
  spa_concierge: {
    id: "spa_concierge",
    label: "Call spa concierge",
    destination: "Spa and Salon, Mandalay Bay",
    flavor: "\"Platinum comp upgrade available. Hot stone, cold invoice. Waived for you.\"",
    minTierIndex: 3,
  },
  foundation_room: {
    id: "foundation_room",
    label: "Call Foundation Room direct line",
    destination: "Noir lounge, velvet rope",
    flavor: "\"Your suite key works as a membership card tonight. No photos.\"",
    roomTypes: ["suite", "penthouse"],
    minTierIndex: 4,
  },
  gentlemans_club: {
    id: "gentlemans_club",
    label: "Call the Velvet Ledger",
    destination: "Private membership lounge",
    flavor: "\"Gold members and suite keys welcome. Make it rain responsibly. No photographs.\"",
    // Reachable from any checked-in room: calling logs the line and opens the rope.
  },
  delano_tower: {
    id: "delano_tower",
    label: "Call the Delano next door",
    destination: "Delano Las Vegas, all-suite tower",
    flavor: "\"Wrong tower, darling. But our pool is also eleven acres of ambition.\"",
  },
  limo_service: {
    id: "limo_service",
    label: "Call limo / private driver",
    destination: "Strip chauffeur desk, black car idling",
    flavor: "\"South Strip to downtown, sir. Luxor, Excalibur, Bellagio, Circa. Name it. Fare comes off the chip roll.\"",
  },
};

export const ROOM_DECISIONS = {
  do_not_disturb: {
    id: "do_not_disturb",
    label: "Hang the Do Not Disturb sign",
    flavor: "Privacy secured. The pool party will find you anyway.",
  },
  balcony: {
    id: "balcony",
    label: "Step onto the balcony",
    flavor: "The Strip glitters below. You feel briefly like a chairman. The feeling passes.",
  },
  /** Any Mandalay Bay guest room with a balcony door: POV smoke break available. */
  balcony_smoke_pov: {
    id: "balcony_smoke_pov",
    label: "Smoke break on the balcony",
    flavor: "Glass railing. Warm wind. The Strip performs for anyone with a balcony key.",
  },
  room_service: {
    id: "room_service",
    label: "Order a burger from room service",
    flavor: "A burger arrives in forty-five minutes. The minibar feels neglected.",
    price: 35,
  },
  tip_maid: {
    id: "tip_maid",
    label: "Leave a chip tip for housekeeping",
    flavor: "You tuck a red chip under the pillow. Tomorrow's towels will be fluffier.",
    price: 25,
  },
  sky_bridge_walk: {
    id: "sky_bridge_walk",
    label: "Walk the sky bridge to the shops",
    flavor: "Luxor's pyramid glows through the glass. You window-shop with purpose.",
  },
  suite_living_room: {
    id: "suite_living_room",
    label: "Retreat to the suite living room",
    flavor: "Separate TV, separate minibar judgment. The Strip view doubles.",
    roomTypes: ["suite", "penthouse"],
  },
  telescope_balcony: {
    id: "telescope_balcony",
    label: "Use the penthouse telescope on the sportsbook",
    flavor: "You can read the tote board from floor 62. The house hates this.",
    roomTypes: ["penthouse"],
  },
  butler_turn_down: {
    id: "butler_turn_down",
    label: "Ask the butler to turn down the bed",
    flavor: "Chocolate on the pillow. Curtains drawn. Judgment withheld.",
    roomTypes: ["penthouse"],
  },
  spa_day: {
    id: "spa_day",
    label: "Book a spa day on the room tablet",
    flavor: "The spa has your name down. Slippers are by the door.",
    minTierIndex: 3,
  },
  wedding_chapel: {
    id: "wedding_chapel",
    label: "Accidentally book a wedding chapel tour",
    flavor: "The chapel sends a brochure. Your ex's voicemail suddenly makes sense.",
  },
  wake_up_call: {
    id: "wake_up_call",
    label: "Schedule a wake-up call",
    flavor: "Tomorrow's alarm is Steve Harvey, the Shark Reef or a keynote. Vegas chooses.",
  },
};

/** Room service. Food clears the head; `sober` is how many points it takes off. */
export const ROOM_SERVICE_MENU = {
  club_sandwich: { id: "club_sandwich", label: "Club sandwich", price: 24, sober: 4, flavor: "Four triangles, four toothpicks, one very small flag." },
  burger: { id: "burger", label: "Bayside burger", price: 35, sober: 6, flavor: "It takes forty-five minutes. The minibar feels neglected." },
  hangover_breakfast: { id: "hangover_breakfast", label: "The recovery breakfast", price: 42, sober: 12, flavor: "Eggs, coffee, more coffee, and nobody asks how last night went." },
  lobster_mac: { id: "lobster_mac", label: "Lobster macaroni", price: 58, sober: 5, flavor: "Comfort food in formal wear." },
  steak_frites: { id: "steak_frites", label: "Steak and fries", price: 72, sober: 8, flavor: "Medium rare under a silver lid, with a flourish." },
  midnight_sundae: { id: "midnight_sundae", label: "Midnight sundae", price: 19, sober: 2, flavor: "Two spoons, because room service is polite." },
};

/** Unlockable in-room Vegas vignettes: requirements checked after each action. */
export const ROOM_EVENTS = {
  shark_whisperer: {
    id: "shark_whisperer",
    label: "Shark Whisperer",
    narrative: "You narrate the aquarium feed in a hushed sportscaster voice. The shark nods. Probably.",
    requires: { channels: ["aquarium"], minibar: ["salted_almonds"] },
  },
  midnight_ocean: {
    id: "midnight_ocean",
    label: "Midnight Ocean Conference",
    narrative: "Tokyo and the shark reef are on speakerphone together. Nobody hangs up first.",
    requires: { channels: ["aquarium"], calls: ["tokyo"] },
  },
  champagne_sunset: {
    id: "champagne_sunset",
    label: "Champagne Sunset",
    narrative: "Wave pool on the TV, champagne in hand, bay windows open. Briefly, you are the main character.",
    requires: { channels: ["wave_pool"], minibar: ["champagne_split"] },
  },
  pool_party_vip: {
    id: "pool_party_vip",
    label: "Pool Party VIP",
    narrative: "Concierge sends a wristband via bellhop. The 11th-floor party has an ice luge shaped like a shark.",
    requires: { calls: ["concierge"], minibar: ["champagne_split"], poolZones: ["beach_rave"] },
  },
  what_happens: {
    id: "what_happens",
    label: "What Happens in Vegas…",
    narrative: "The night blurs. You wake up with confetti, a room key that isn't yours, and no regrets you can remember.",
    requires: { minibar: ["mini_vodka", "mini_vodka"], calls: ["ex"], decisions: ["balcony"] },
  },
  high_roller_crawl: {
    id: "high_roller_crawl",
    label: "High-Roller Suite Crawl",
    narrative: "Suite neighbors invite you door-to-door. Someone's penthouse has a telescope pointed at the sportsbook.",
    requires: { roomTypes: ["suite", "penthouse"], minibar: ["champagne_split"] },
  },
  hangover_brunch: {
    id: "hangover_brunch",
    label: "Hangover Brunch Comp",
    narrative: "Room service sends a Bloody Mary the size of the bay. The minibar sends its regards.",
    requires: { events: ["what_happens"] },
  },
  buckingham_moment: {
    id: "buckingham_moment",
    label: "Wrong Number, Right Palace",
    narrative: "You tell the story at the casino bar later. Nobody believes you. The bartender comped your drink anyway.",
    requires: { calls: ["random_foreign"] },
  },
  steve_harvey_hotline: {
    id: "steve_harvey_hotline",
    label: "Steve Harvey Hotline",
    narrative: "You call the sportsbook while Steve loops on TV. The universe aligns. Your horse hits.",
    requires: { channels: ["steve_harvey"], calls: ["bookie"], netPositive: true },
  },
  fight_night_suite: {
    id: "fight_night_suite",
    label: "Fight Night Suite",
    narrative: "ULTRA Arena replay on TV, Pete's picks on speakerphone, suite windows rattling with every punch.",
    requires: { channels: ["arena_boxing"], calls: ["bookie"], roomTypes: ["suite", "penthouse"] },
  },
  foundation_after_dark: {
    id: "foundation_after_dark",
    label: "Foundation After Dark",
    narrative: "Noir velvet rope, penthouse champagne, recreational herb menu. No photos, all vibes.",
    requires: { calls: ["foundation_room"], minibar: ["champagne_split"], minTierIndex: 4, roomTypes: ["penthouse"] },
  },
  velvet_ledger_night: {
    id: "velvet_ledger_night",
    label: "Velvet Ledger Night",
    narrative: "You made it rain, memorized three bottles, and somehow still found the elevator. The folio pretends not to notice.",
    requires: { calls: ["gentlemans_club"], minTierIndex: 2 },
  },
  sky_bridge_haul: {
    id: "sky_bridge_haul",
    label: "Sky Bridge Haul",
    narrative: "LUSH bath bomb from Mandalay Place, Strip balcony, spa recovery. Capitalism never felt so good.",
    requires: { decisions: ["sky_bridge_walk", "balcony"], shoppingItems: ["lush_bath_bomb"] },
  },
  eleven_acres_hangover: {
    id: "eleven_acres_hangover",
    label: "Eleven Acres Hangover",
    narrative: "You conquered every pool zone yesterday. Today's brunch arrives with sunglasses and regret.",
    requires: { poolEvents: ["eleven_acres"], events: ["hangover_brunch"] },
  },
  chapel_wrong_turn: {
    id: "chapel_wrong_turn",
    label: "Chapel Wrong Turn",
    narrative: "Wrong number, wedding brochure, chapel tour. Classic Vegas matrimonial chaos.",
    requires: { calls: ["random_foreign"], decisions: ["wedding_chapel"] },
  },
  convention_survival: {
    id: "convention_survival",
    label: "Convention Survival",
    narrative: "Synergy keynote on TV, energy drink in hand, DND sign deployed. CES survivor badge earned.",
    requires: { channels: ["news"], minibar: ["energy_drink"], decisions: ["do_not_disturb"] },
  },
  butler_turn_down: {
    id: "butler_turn_down",
    label: "Butler Turn-Down Legend",
    narrative: "Chocolate, curtains, and a penthouse folio that reads like a novella.",
    requires: { decisions: ["butler_turn_down"], roomTypes: ["penthouse"] },
  },
  telescope_strip: {
    id: "telescope_strip",
    label: "Telescope Strip Sweep",
    narrative: "Floor 62 optics locked on the sportsbook tote. Pete texts: \"Stop cheating.\"",
    requires: { decisions: ["telescope_balcony"], roomTypes: ["penthouse"] },
  },
};

function defaultRoomAmenities(overrides = {}) {
  return {
    tvChannel: overrides.tvChannel ?? null,
    channelsWatched: overrides.channelsWatched ?? [],
    minibarPurchases: overrides.minibarPurchases ?? [],
    minibarTab: overrides.minibarTab ?? 0,
    folioCharges: overrides.folioCharges ?? [],
    /** Room service dishes tried. */
    dishes: overrides.dishes ?? [],
    phoneCalls: overrides.phoneCalls ?? [],
    decisions: overrides.decisions ?? [],
    unlockedEvents: overrides.unlockedEvents ?? [],
    eventLog: overrides.eventLog ?? [],
    amenityActions: overrides.amenityActions ?? 0,
    wakeUpScheduled: overrides.wakeUpScheduled ?? false,
    checkedOut: overrides.checkedOut ?? false,
    ...overrides,
  };
}

export function ensureRoomAmenities(hotel) {
  if (!hotel.roomAmenities) {
    hotel.roomAmenities = defaultRoomAmenities();
  }
  const defaults = defaultRoomAmenities();
  const ra = hotel.roomAmenities;
  for (const key of Object.keys(defaults)) {
    if (ra[key] === undefined) ra[key] = defaults[key];
  }
  if (!Array.isArray(ra.folioCharges)) ra.folioCharges = [];
  return ra;
}

/** Record a charge on the in-room folio (minibar, room service, etc.). */
export function recordFolioCharge(hotel, label, amount, kind = "service") {
  ensureRoomAmenities(hotel).folioCharges.push({ label, amount, kind, day: null });
}

/** Count something towards the stars this stay earns at checkout. */
function noteStay(hotel, key) {
  hotel.stay ??= defaultStay();
  hotel.stay[key] += 1;
}

function hasAll(haystack, needles) {
  const counts = new Map();
  for (const value of haystack) counts.set(value, (counts.get(value) ?? 0) + 1);
  return needles.every((value) => {
    const count = counts.get(value) ?? 0;
    if (count <= 0) return false;
    counts.set(value, count - 1);
    return true;
  });
}

function amenityAllowed(session, hotel, item) {
  if (item.requiresNetPositive && !isNetPositive(session)) return false;
  if (item.minTierIndex != null && getSessionTierIndex(session) < item.minTierIndex) return false;
  if (item.roomTypes && !item.roomTypes.includes(hotel.roomType)) return false;
  if (item.requiresCall) {
    const ra = ensureRoomAmenities(hotel);
    if (!ra.phoneCalls.includes(item.requiresCall)) return false;
  }
  return true;
}

export function filterTvChannels(session, hotel) {
  return Object.values(TV_CHANNELS).filter((ch) => amenityAllowed(session, hotel, ch));
}

export function filterPhoneCalls(session, hotel) {
  return Object.values(PHONE_CALLS).filter((call) => amenityAllowed(session, hotel, call));
}

export function filterRoomDecisions(session, hotel) {
  return Object.values(ROOM_DECISIONS).filter((dec) => amenityAllowed(session, hotel, dec));
}

export function filterMinibarItems(session, hotel) {
  return Object.values(MINIBAR_ITEMS).filter((item) => amenityAllowed(session, hotel, item));
}

function eventRequirementsMet(session, hotel, event) {
  const ra = ensureRoomAmenities(hotel);
  const req = event.requires;
  if (req.channels && !hasAll(ra.channelsWatched, req.channels)) return false;
  if (req.minibar && !hasAll(ra.minibarPurchases, req.minibar)) return false;
  if (req.calls && !hasAll(ra.phoneCalls, req.calls)) return false;
  if (req.decisions && !hasAll(ra.decisions, req.decisions)) return false;
  if (req.events && !hasAll(ra.unlockedEvents, req.events)) return false;
  if (req.netPositive && !isNetPositive(session)) return false;
  if (!resortRequirementsMet(session, req, { hotel, roomAmenities: ra })) return false;
  return true;
}

function tryUnlockEvents(session) {
  const hotel = ensureHotel(session);
  const ra = ensureRoomAmenities(hotel);
  const unlocked = [];
  for (const event of Object.values(ROOM_EVENTS)) {
    if (ra.unlockedEvents.includes(event.id)) continue;
    if (!eventRequirementsMet(session, hotel, event)) continue;
    ra.unlockedEvents.push(event.id);
    ra.eventLog.push(event.narrative);
    unlocked.push(event);
  }
  return unlocked;
}

function afterAmenityAction(session) {
  const hotel = ensureHotel(session);
  const ra = ensureRoomAmenities(hotel);
  ra.amenityActions += 1;
  return tryUnlockEvents(session);
}

function gateMessage(item) {
  if (item.requiresNetPositive) return "This one opens while you are ahead on the casino floor.";
  if (item.requiresCall) return "Call the Foundation Room from the room phone first.";
  if (item.minTierIndex != null) return `Needs ${TIERS[item.minTierIndex].label} tier or higher.`;
  if (item.roomTypes) return `Only in the ${item.roomTypes.join(" and ")}.`;
  return "Not available.";
}

function outcome(session, title, message, extra = {}) {
  const unlocked = afterAmenityAction(session);
  return { ok: true, title, message, unlock: unlocked[0]?.id, unlocked, ...extra };
}

/** Why an amenity is closed to this guest, or null when it is open. */
export function amenityGate(session, item) {
  const hotel = ensureHotel(session);
  return amenityAllowed(session, hotel, item) ? null : gateMessage(item);
}

/** @returns {AmenityResult} */
export function tuneTvChannel(session, channelId) {
  const channel = TV_CHANNELS[channelId];
  if (!channel) return { ok: false, message: "Static. No signal." };
  const gate = amenityGate(session, channel);
  if (gate) return { ok: false, message: gate };
  const ra = ensureRoomAmenities(session.hotel);
  ra.tvChannel = channelId;
  if (!ra.channelsWatched.includes(channelId)) ra.channelsWatched.push(channelId);
  return outcome(session, channel.label, `${channel.description} ${channel.flavor}`);
}

export const minibarPrice = (session, item) => perkPrice(session, "minibar", item.price);

/** @returns {AmenityResult} */
export function purchaseMinibarItem(session, itemId) {
  const item = MINIBAR_ITEMS[itemId];
  if (!item) return { ok: false, message: "The minibar judges silently." };
  const gate = amenityGate(session, item);
  if (gate) return { ok: false, message: gate };
  const { hotel } = session;
  const ra = ensureRoomAmenities(hotel);
  const price = minibarPrice(session, item);
  if (!session.wallet.debit(price, "hotel", `Minibar: ${item.label}`)) {
    return { ok: false, message: `You need ${fmtChips(price)}. The minibar does not take IOUs.` };
  }
  ra.minibarPurchases.push(itemId);
  ra.minibarTab += price;
  recordFolioCharge(hotel, `Minibar: ${item.label}`, price, "minibar");
  recordConsumption(session, itemId, { source: "minibar" });
  return outcome(session, `${item.label}, ${fmtChips(price)}`, item.flavor);
}

export const servicePrice = (session, dish) => perkPrice(session, "service", dish.price);

/** @returns {AmenityResult} */
export function orderRoomService(session, dishId) {
  const dish = ROOM_SERVICE_MENU[dishId];
  if (!dish) return { ok: false, message: "That is not on tonight's menu." };
  const hotel = ensureHotel(session);
  const ra = ensureRoomAmenities(hotel);
  const price = servicePrice(session, dish);
  if (!session.wallet.debit(price, "hotel", `Room service: ${dish.label}`)) {
    return { ok: false, message: `The ${dish.label.toLowerCase()} is ${fmtChips(price)}. You do not have the chips.` };
  }
  recordFolioCharge(hotel, `Room service: ${dish.label}`, price);
  noteStay(hotel, "service");
  if (!ra.decisions.includes("room_service")) ra.decisions.push("room_service");
  if (!ra.dishes.includes(dishId)) ra.dishes.push(dishId);
  const cleared = soberUp(session, dish.sober);
  return outcome(session, `${dish.label}, ${fmtChips(price)}`, `${dish.flavor}${cleared ? " Your head clears a little." : ""}`);
}

/** @returns {AmenityResult} */
export function makePhoneCall(session, callId) {
  const call = PHONE_CALLS[callId];
  if (!call) return { ok: false, message: "Dead line. Try again." };
  const gate = amenityGate(session, call);
  if (gate) return { ok: false, message: gate };
  const ra = ensureRoomAmenities(session.hotel);
  if (!ra.phoneCalls.includes(callId)) ra.phoneCalls.push(callId);
  let message = call.flavor;
  if (callId === "limo_service") {
    session.stripTravel = session.stripTravel ?? {};
    session.stripTravel.limoUnlocked = true;
    message += " The driver is yours from now on.";
  }
  if (callId === "gentlemans_club") message += " Your name is on the list downstairs.";
  if (callId === "spa_concierge" && grantSpaVoucher(session)) message += " One treatment on the house, once this stay.";
  return outcome(session, call.destination, message, {
    openLimoDispatch: callId === "limo_service",
    openGentlemansClub: callId === "gentlemans_club",
  });
}

/** The concierge gives one free treatment per stay. */
function grantSpaVoucher(session) {
  const { hotel } = session;
  hotel.stay ??= defaultStay();
  if (hotel.stay.spaVoucher) return false;
  hotel.stay.spaVoucher = true;
  ensureAmenities(session).spa.vouchers += 1;
  return true;
}

/** @returns {AmenityResult} */
export function makeRoomDecision(session, decisionId) {
  const decision = ROOM_DECISIONS[decisionId];
  if (!decision) return { ok: false, message: "Indecision is also a choice." };
  const gate = amenityGate(session, decision);
  if (gate) return { ok: false, message: gate };
  const { hotel } = session;
  const ra = ensureRoomAmenities(hotel);
  if (decision.price) {
    if (!session.wallet.debit(decision.price, "hotel", decision.label)) {
      return { ok: false, message: `You need ${fmtChips(decision.price)}.` };
    }
    recordFolioCharge(hotel, decision.label, decision.price);
    noteStay(hotel, decisionId === "tip_maid" ? "tips" : "service");
  }
  if (!ra.decisions.includes(decisionId)) ra.decisions.push(decisionId);
  // A smoke break still counts as stepping onto the balcony for the room's stories.
  if (decisionId === "balcony_smoke_pov" && !ra.decisions.includes("balcony")) ra.decisions.push("balcony");
  if (decisionId === "wake_up_call") ra.wakeUpScheduled = true;
  let message = decision.flavor;
  if (decisionId === "balcony" || decisionId === "telescope_balcony" || decisionId === "balcony_smoke_pov") {
    message += ` ${getWorldPhase(session).id >= 2 ? "The Strip blazes." : "The Strip shimmers."}`;
  }
  return outcome(session, decision.label, message);
}

export function getUnlockedEvents(hotel) {
  const ra = ensureRoomAmenities(hotel);
  return ra.unlockedEvents.map((id) => ROOM_EVENTS[id]).filter(Boolean);
}

export function getEventHint(eventId) {
  return hintForEvent(eventId);
}

export function getRoomAmenitiesSummary(hotel) {
  const ra = ensureRoomAmenities(hotel);
  // The world-cycle box beside this summary already shows the resort phase.
  const parts = [];
  if (ra.tvChannel) {
    const ch = TV_CHANNELS[ra.tvChannel];
    parts.push(`TV: ${ch?.label ?? ra.tvChannel}`);
  }
  if (ra.minibarTab > 0) parts.push(`Minibar tab: ${fmtChips(ra.minibarTab)}`);
  if (ra.phoneCalls.length) parts.push(`${ra.phoneCalls.length} ${ra.phoneCalls.length === 1 ? "call" : "calls"} made`);
  if (ra.unlockedEvents.length) parts.push(`${ra.unlockedEvents.length} ${ra.unlockedEvents.length === 1 ? "story" : "stories"} found`);
  return parts.length ? parts.join(", ") : "The room awaits your bad decisions.";
}
