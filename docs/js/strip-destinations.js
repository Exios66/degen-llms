/**
 * Rides along the Strip. Each property has its own colours, table names, five
 * slots found nowhere else and one free show a day.
 */

import { ensureHotel } from "./hotel.js";
import { ensureRoomAmenities } from "./room-amenities.js";
import { fmtChips, TransactionKind } from "./core.js";
import { MOODS, perkPrice, setMood, soberUp } from "./casino-amenities.js";
import { secureRandomInt } from "./secure-random.js";

export const HOME_DESTINATION_ID = "mandalay_bay";

/**
 * @typedef {{ name: string, blurb: string }} ActivityBrand
 * @typedef {{
 *   id: string,
 *   name: string,
 *   shortName: string,
 *   tagline: string,
 *   limoLabel: string,
 *   fare: number,
 *   cssClass: string,
 *   tokens: Record<string, string>,
 *   exclusiveSlotIds: string[],
 *   tableClass: string,
 *   floorBlurb: string,
 *   activityBranding: Record<string, ActivityBrand>,
 *   signature: null | { id: string, name: string, text: string, result?: string, picks?: string[], prize?: number },
 * }} StripDestination
 */

/**
 * A property's own version of the design tokens in css/casino.css. The older
 * names are set too, for screens and overlays that still read them.
 */
function palette({ ground, accent, second, felt, line, cream = "#fbf1de" }) {
  const [p950, p900, p850, p800, p700, p600] = ground;
  const [a100, a300, a500, a700, a900] = accent;
  return {
    "--night": p950, "--plum-950": p950, "--plum-900": p900, "--plum-850": p850, "--plum-800": p800, "--plum-700": p700, "--plum-600": p600,
    "--brass-100": a100, "--brass-300": a300, "--brass": a500, "--brass-700": a700, "--brass-900": a900,
    "--brass-fill": `linear-gradient(180deg, ${a100}, ${a300} 45%, ${a500})`,
    "--cream": cream,
    "--rose": second,
    "--felt": felt[0], "--felt-dark": felt[1], "--felt-light": felt[2],
    "--panel": `linear-gradient(180deg, ${p800}d9, ${p900}ed)`,
    "--line": `rgba(${line}, 0.2)`, "--line-strong": `rgba(${line}, 0.46)`,
    "--machine-glow": `rgba(${line}, 0.4)`,
    "--bg": p950, "--bg-panel": p850, "--bg-input": p950, "--border": `rgba(${line}, 0.24)`,
    "--cyan": a300, "--cyan-dim": a700, "--magenta": second, "--gold": a300,
  };
}

/** @type {Record<string, StripDestination>} */
export const STRIP_DESTINATIONS = {
  mandalay_bay: {
    id: "mandalay_bay",
    name: "The Mandalay Bay",
    shortName: "Mandalay Bay",
    tagline: "Your own resort: the lagoon, the reef and a bed with your name on it.",
    limoLabel: "Back to Mandalay Bay",
    fare: 0,
    cssClass: "dest-mandalay",
    // Home wears the design system as it is.
    tokens: {},
    exclusiveSlotIds: [],
    tableClass: "table-theme-mandalay",
    floorBlurb: "The home floor, with every table and the full slot row.",
    activityBranding: {
      blackjack: { name: "Mandalay Blackjack", blurb: "Soft 17 under gold canopies." },
      holdem: { name: "Mandalay Hold'em", blurb: "A friendly room with an unfriendly river." },
      roulette: { name: "Mandalay Roulette", blurb: "One wheel, thirty-eight opinions." },
      craps: { name: "Mandalay Craps", blurb: "The loudest table on the south Strip." },
      slots: { name: "Mandalay Bay Slots", blurb: "Penny reels to the progressives." },
      sportsbook: { name: "Mandalay Sportsbook", blurb: "The big wall, and long shots to go with it." },
      lottery: { name: "Mandalay Lottery", blurb: "Draws, scratchers and a hopeful queue." },
      trading_desk: { name: "Trading Desk", blurb: "Futures and options, no complimentary drinks." },
      arcade: { name: "Arcade", blurb: "Four cabinets by the beach door." },
      horse_racing: { name: "Horse Racing", blurb: "Steve calls the photo finishes." },
    },
    signature: null,
  },
  luxor: {
    id: "luxor",
    name: "Luxor Las Vegas",
    shortName: "Luxor",
    tagline: "A black glass pyramid with the brightest light in the city on top.",
    limoLabel: "Luxor, the pyramid",
    fare: 85,
    cssClass: "dest-luxor",
    tokens: palette({
      ground: ["#0d0906", "#1a1209", "#251a0d", "#322312", "#4b3519", "#6b4d24"],
      accent: ["#fff3c4", "#e6b422", "#c98f12", "#8f6410", "#4d350a"],
      second: "#f08a4b", felt: ["#3a2a10", "#1e1508", "#5c431a"], line: "230, 180, 34",
    }),
    exclusiveSlotIds: ["luxor_obelisk", "sphinx_spin", "scarab_stampede", "nile_nights", "beam_of_ra"],
    tableClass: "table-theme-luxor",
    floorBlurb: "Black and gold tables, five slots found nowhere else and the Beam of Ra progressive.",
    activityBranding: {
      blackjack: { name: "Sphinx Blackjack", blurb: "Soft 17 under the Sky Beam." },
      holdem: { name: "Obelisk Hold'em", blurb: "The Sphinx has never folded a face." },
      roulette: { name: "Pyramid Roulette", blurb: "Gold on black, and one green zero too many." },
      craps: { name: "Scarab Craps", blurb: "Bones tumbling over black felt." },
      slots: { name: "Pyramid Slots", blurb: "Five of their own, with the Beam of Ra progressive." },
      sportsbook: { name: "Desert Book", blurb: "Odds carved in stone until kick-off." },
      lottery: { name: "Nile Scratch", blurb: "Instant tickets by the inner river." },
      trading_desk: { name: "Gold Futures Desk", blurb: "The pharaohs were long as well." },
      arcade: { name: "Tomb Arcade", blurb: "Cabinets in a black glass alcove." },
      horse_racing: { name: "Chariot Sim", blurb: "A desert stretch and a dramatic caller." },
    },
    signature: { id: "beam", name: "Stand under the Sky Beam", text: "Forty-two billion candlepower. It clears the head.", result: "White light to the edge of space. Your head clears." },
  },
  excalibur: {
    id: "excalibur",
    name: "Excalibur Hotel & Casino",
    shortName: "Excalibur",
    tagline: "Red banners, white turrets and a jousting ring under the casino.",
    limoLabel: "Excalibur, the castle",
    fare: 70,
    cssClass: "dest-excalibur",
    tokens: palette({
      ground: ["#12070b", "#210c13", "#30121c", "#431a27", "#62283a", "#863a50"],
      accent: ["#ffe9c9", "#f2a07b", "#d9603f", "#a53425", "#561711"],
      second: "#ffcf5c", felt: ["#6b1626", "#3c0a14", "#942438"], line: "240, 130, 100",
    }),
    exclusiveSlotIds: ["castle_jackpot", "joust_reels", "dragon_keep", "round_table_reels", "holy_grail_spin"],
    tableClass: "table-theme-excalibur",
    floorBlurb: "Crimson felt, five slots of their own and the Holy Grail progressive.",
    activityBranding: {
      blackjack: { name: "Knight Blackjack", blurb: "Hit with honour. Split like a squire." },
      holdem: { name: "Round Table Hold'em", blurb: "No head of the table, plenty of kings." },
      roulette: { name: "Shield Roulette", blurb: "Scarlet and gold on a tournament wheel." },
      craps: { name: "Joust Craps", blurb: "Dice off the battlements." },
      slots: { name: "Castle Slots", blurb: "Five of their own, with the Holy Grail progressive." },
      sportsbook: { name: "Tournament Book", blurb: "Banners over the odds board." },
      lottery: { name: "Quest Tickets", blurb: "Scratch for something grail-shaped." },
      trading_desk: { name: "Royal Ledger", blurb: "Taxes are for the villagers." },
      arcade: { name: "Keep Arcade", blurb: "Cabinets in the dragon wing." },
      horse_racing: { name: "Joust Track", blurb: "Stretch runs with a trumpet fanfare." },
    },
    signature: {
      id: "joust", name: "Back a knight in the joust", text: "Four riders, one winner. Yours wins and the house pays $150.",
      picks: ["Red", "Blue", "Green", "Gold"], prize: 150,
    },
  },
  bellagio: {
    id: "bellagio",
    name: "Bellagio",
    shortName: "Bellagio",
    tagline: "Marble, glass flowers and a lake that dances every fifteen minutes.",
    limoLabel: "Bellagio, on the lake",
    fare: 120,
    cssClass: "dest-bellagio",
    tokens: palette({
      ground: ["#080f16", "#0e1a25", "#142634", "#1b3445", "#2a4d62", "#3d6a83"],
      accent: ["#f1fbff", "#a9dbe8", "#7eb8c8", "#4a8496", "#1f4552"],
      second: "#e9c98b", felt: ["#17506a", "#0b2c3d", "#24708f"], line: "142, 200, 218",
    }),
    exclusiveSlotIds: ["fountain_fortune", "conservatory_spin", "lake_lights", "glass_garden", "prima_fontana"],
    tableClass: "table-theme-bellagio",
    floorBlurb: "Lake-blue felt, five slots of their own and the Prima Fontana progressive.",
    activityBranding: {
      blackjack: { name: "Lakeview Blackjack", blurb: "Soft jazz. Softer 17." },
      holdem: { name: "Marble Hold'em", blurb: "Bluff with European restraint." },
      roulette: { name: "Fontana Roulette", blurb: "The ball drops like a fountain jet." },
      craps: { name: "Conservatory Craps", blurb: "Even the stickman whispers." },
      slots: { name: "Fountain Slots", blurb: "Five of their own, with the Prima Fontana progressive." },
      sportsbook: { name: "Salon Book", blurb: "Quiet boards, silk volume." },
      lottery: { name: "Garden Scratch", blurb: "Instant florals." },
      trading_desk: { name: "Lake Desk", blurb: "Liquid assets, naturally." },
      arcade: { name: "Glass Arcade", blurb: "Soft-lit cabinets." },
      horse_racing: { name: "Parade Sim", blurb: "A polished stretch and hushed calls." },
    },
    signature: { id: "fountains", name: "Watch the fountains", text: "Twelve hundred jets and one song. You leave glowing.", result: "The last jet hangs a moment, then falls. You feel glowing: 10% off in the shops until dawn." },
  },
  circa: {
    id: "circa",
    name: "Circa Resort & Casino",
    shortName: "Circa",
    tagline: "Downtown neon and a sportsbook three storeys tall.",
    limoLabel: "Circa, downtown",
    fare: 95,
    cssClass: "dest-circa",
    tokens: palette({
      ground: ["#080817", "#0e0e28", "#15163a", "#1e1f50", "#30327a", "#474aa3"],
      accent: ["#dcfbff", "#00e5ff", "#00b9d4", "#007c93", "#003a47"],
      second: "#ff6be0", felt: ["#1b2a72", "#0d1542", "#2c40a0"], line: "0, 229, 255",
    }),
    exclusiveSlotIds: ["neon_stadium", "fremont_flash", "vegas_vamp", "stadium_swipe", "downtown_drop"],
    tableClass: "table-theme-circa",
    floorBlurb: "Neon-edged tables, five slots of their own and the Downtown Drop progressive.",
    activityBranding: {
      blackjack: { name: "Neon Blackjack", blurb: "Cyan light along the shoe." },
      holdem: { name: "Stadium Hold'em", blurb: "Play to the crowd on the wall." },
      roulette: { name: "Fremont Roulette", blurb: "The wheel glows. The odds do not." },
      craps: { name: "Mic Craps", blurb: "The stickman has a stadium microphone." },
      slots: { name: "Downtown Slots", blurb: "Five of their own, with the Downtown Drop progressive." },
      sportsbook: { name: "Stadium Sportsbook", blurb: "The board is the show." },
      lottery: { name: "Vamp Scratch", blurb: "Tickets that only come out at night." },
      trading_desk: { name: "Voltage Desk", blurb: "Live wires, live prices." },
      arcade: { name: "Canopy Arcade", blurb: "Cabinets under the light canopy." },
      horse_racing: { name: "Neon Stretch", blurb: "Fast calls, louder screens." },
    },
    signature: {
      id: "board", name: "Call the next play", text: "Third and four on the big wall. Get it right and the house pays $60.",
      picks: ["Run", "Pass"], prize: 60,
    },
  },
};

export function defaultStripTravelState() {
  return {
    destinationId: HOME_DESTINATION_ID,
    limoUnlocked: false,
    rideshareUnlocked: false,
    visits: [],
    tripCount: 0,
    lastFare: 0,
    lastDestinationId: null,
    lastRideMode: null,
    /** Property id to the resort day its show was last seen. */
    shows: {},
    /** What the last show came to: { destinationId, won, text }. */
    lastShow: null,
  };
}

/** @param {import("./core.js").PlayerSession} session */
export function ensureStripTravel(session) {
  if (!session.stripTravel || typeof session.stripTravel !== "object") {
    session.stripTravel = defaultStripTravelState();
  }
  const st = session.stripTravel;
  if (!st.destinationId) st.destinationId = HOME_DESTINATION_ID;
  if (!Array.isArray(st.visits)) st.visits = [];
  if (typeof st.tripCount !== "number") st.tripCount = 0;
  st.shows ??= {};
  if (st.limoUnlocked == null) st.limoUnlocked = false;
  if (st.rideshareUnlocked == null) st.rideshareUnlocked = false;
  const calls = session.hotel?.roomAmenities?.phoneCalls ?? [];
  if (calls.includes("limo_service") || calls.includes("private_driver")) {
    st.limoUnlocked = true;
  }
  return st;
}

/** @param {import("./core.js").PlayerSession} session @param {object|null} [data] */
export function attachStripTravelToSession(session, data = null) {
  if (data?.stripTravel) {
    session.stripTravel = { ...defaultStripTravelState(), ...data.stripTravel };
  }
  ensureStripTravel(session);
  return session.stripTravel;
}

/** @param {import("./core.js").PlayerSession} session */
export function getCurrentDestination(session) {
  const st = ensureStripTravel(session);
  return STRIP_DESTINATIONS[st.destinationId] ?? STRIP_DESTINATIONS[HOME_DESTINATION_ID];
}

/** @param {import("./core.js").PlayerSession} session */
export function casinoDisplayName(session) {
  return getCurrentDestination(session).name;
}

/** @param {import("./core.js").PlayerSession} session */
export function isAwayFromHome(session) {
  return ensureStripTravel(session).destinationId !== HOME_DESTINATION_ID;
}

/** @param {import("./core.js").PlayerSession} session */
export function isLimoUnlocked(session) {
  const st = ensureStripTravel(session);
  return Boolean(st.limoUnlocked || st.rideshareUnlocked);
}

/**
 * Activity display name/blurb for the current destination.
 * @param {import("./core.js").PlayerSession} session
 * @param {string} activityId
 * @param {string} [fallbackName]
 */
export function getActivityBranding(session, activityId, fallbackName = "") {
  const dest = getCurrentDestination(session);
  const brand = dest.activityBranding?.[activityId];
  if (brand) return brand;
  return {
    name: fallbackName || activityId,
    blurb: dest.floorBlurb,
  };
}

/** Unlock limo after room-phone call. */
export function unlockLimoService(session) {
  const st = ensureStripTravel(session);
  st.limoUnlocked = true;
  const hotel = ensureHotel(session);
  const ra = ensureRoomAmenities(hotel);
  if (!ra.phoneCalls.includes("limo_service")) {
    ra.phoneCalls.push("limo_service");
  }
  return st;
}

/** Unlock rideshare (Uber/Lyft) via Rewards Phone Connect. */
export function unlockRideshareService(session) {
  const st = ensureStripTravel(session);
  st.rideshareUnlocked = true;
  return st;
}

/** Destinations offered by the limo (excludes current). */
export function listLimoDestinations(session) {
  const st = ensureStripTravel(session);
  return Object.values(STRIP_DESTINATIONS).filter((d) => d.id !== st.destinationId);
}

const THEMED = new Set(Object.values(STRIP_DESTINATIONS).flatMap((dest) => Object.keys(dest.tokens)));

/** Dress the page in the current property's colours; home takes them off again. */
export function applyDestinationTheme(session) {
  if (typeof document === "undefined") return;
  const dest = getCurrentDestination(session);
  const root = document.documentElement;
  if (root.dataset.destination === dest.id) return;
  root.dataset.destination = dest.id;
  root.classList.remove(...[...root.classList].filter((c) => c.startsWith("dest-")));
  root.classList.add(dest.cssClass);
  for (const key of THEMED) {
    if (dest.tokens[key]) root.style.setProperty(key, dest.tokens[key]);
    else root.style.removeProperty(key);
  }
  document.body?.classList.toggle("strip-away", dest.id !== HOME_DESTINATION_ID);
}

const resortDay = (session) => session.worldCycle?.processedDay ?? 0;

/** Each property puts its show on for you once a day. */
export function showSeenToday(session) {
  const st = ensureStripTravel(session);
  return st.shows[st.destinationId] === resortDay(session);
}

/**
 * The show at the current property. Two of them take a pick; the house pays
 * when it comes in and nothing is at stake when it does not.
 * @returns {{ ok: boolean, message: string, won?: number, outcome?: string }}
 */
export function seeSignatureShow(session, pick = null) {
  const st = ensureStripTravel(session);
  const { id, signature: show } = getCurrentDestination(session);
  if (!show) return { ok: false, message: "The show here is your own balcony." };
  if (showSeenToday(session)) return { ok: false, message: "One show a day. The next is after dawn." };
  if (show.picks && !show.picks.includes(pick)) return { ok: false, message: "Make a pick first." };
  st.shows[id] = resortDay(session);
  let won = 0;
  let outcome = null;
  let message = show.result;
  if (show.picks) {
    outcome = show.picks[secureRandomInt(0, show.picks.length - 1)];
    won = outcome === pick ? show.prize : 0;
    if (won) session.wallet.credit(won, "strip", show.name, TransactionKind.COMP);
    message = show.id === "joust"
      ? `The ${outcome} knight takes it.${won ? ` You backed him: ${fmtChips(won)}.` : ` Yours lands in the sawdust.`}`
      : `It is a ${outcome.toLowerCase()}. ${won ? `Good call: ${fmtChips(won)}.` : "The wall groans with you."}`;
  } else if (show.id === "beam") {
    soberUp(session, 12);
  } else {
    setMood(session, MOODS.glowing.id);
  }
  st.lastShow = { destinationId: id, pick, outcome, won, text: message };
  return { ok: true, message, won, outcome };
}

/** The ride there, after anything you wear that helps. Home is always free. */
export const rideFare = (session, dest) => (dest.fare > 0 ? perkPrice(session, "limo", dest.fare) : 0);

/**
 * Travel via limo / rideshare to a Strip destination.
 * @param {import("./core.js").PlayerSession} session
 * @param {string} destinationId
 * @param {{ mode?: "limo"|"rideshare" }} [opts]
 */
export function travelByLimo(session, destinationId, opts = {}) {
  const dest = STRIP_DESTINATIONS[destinationId];
  if (!dest) return { ok: false, message: "The driver shrugs. That address is not on the Strip." };

  const st = ensureStripTravel(session);
  if (!st.limoUnlocked && !st.rideshareUnlocked) {
    return { ok: false, message: "Call the limo from your room phone, or a rideshare from the Rewards phone, first." };
  }
  if (st.destinationId === destinationId) {
    return { ok: false, message: `You are already at ${dest.shortName}.` };
  }

  const mode = opts.mode ?? (
    st.rideshareUnlocked && !st.limoUnlocked
      ? "rideshare"
      : st.limoUnlocked && !st.rideshareUnlocked
        ? "limo"
        : (st.lastRideMode === "rideshare" ? "rideshare" : "limo")
  );
  const fare = rideFare(session, dest);
  if (fare > 0) {
    const reason = mode === "rideshare"
      ? `Rideshare to ${dest.shortName}`
      : `Limo to ${dest.shortName}`;
    if (!session.wallet.debit(fare, mode === "rideshare" ? "rideshare" : "limo", reason)) {
      return {
        ok: false,
        message: `The ride to ${dest.shortName} is ${fmtChips(fare)}. You do not have the chips.`,
      };
    }
  }

  const from = getCurrentDestination(session);
  st.lastDestinationId = st.destinationId;
  st.destinationId = destinationId;
  st.lastFare = fare;
  st.lastRideMode = mode;
  st.tripCount += 1;
  if (!st.visits.includes(destinationId) && destinationId !== HOME_DESTINATION_ID) {
    st.visits.push(destinationId);
  }

  applyDestinationTheme(session);

  return {
    ok: true,
    destination: dest,
    fare,
    mode,
    from,
    message: `You are at ${dest.shortName}. ${fare > 0 ? `The ride was ${fmtChips(fare)}.` : "The ride home was on the house."}`,
  };
}

/**
 * Whether a machine belongs on the current destination's floor.
 * @param {import("./core.js").PlayerSession} session
 * @param {object} machine
 */
export function machineAllowedAtDestination(session, machine) {
  const dest = getCurrentDestination(session);
  if (machine.salonOnly) return false;
  if (machine.destinationId) {
    return machine.destinationId === dest.id;
  }
  if (machine.destinationOnly) return false;
  if (dest.id === HOME_DESTINATION_ID) return true;
  if (machine.homeOnly) return false;
  return true;
}

/**
 * @param {import("./core.js").PlayerSession} session
 * @param {object[]} machines
 */
export function filterMachinesForDestination(session, machines) {
  return machines.filter((m) => machineAllowedAtDestination(session, m));
}
