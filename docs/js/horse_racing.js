/**
 * The race card: who runs, how good they are, what the tote pays on them, and the
 * run itself. Mirrored in mandalay_bay/activities/horse_racing.py.
 */
import { secureRandom, secureRandomInt } from "./secure-random.js";
import { assignHorseSprites, HORSE_SPRITE_COUNT } from "./horse-sprites.js";
import { betChance, capFavourite, crowdStrengths, drawOrder, harville, payoffPer2, settleSlip, shuffle, trackOdds } from "./racing-tote.js";
import { getResident, RESIDENTS } from "./stables.js";

/** Built-in roster — overridden by custom CSV list when configured. */
export const DEFAULT_HORSE_NAMES = [
  "Midnight Runner", "Desert Wind", "Golden Mane", "Silver Streak",
  "Lucky Charm", "Thunder Bolt", "Royal Flush", "Neon Star",
  "Sugar Cube", "Starlight Trot", "Cotton Candy", "Moonbeam Dash",
  "Bubblegum Blaze", "Peppermint Pace", "Marshmallow Mane", "Cherry Blossom",
  "Sakura Sprint", "Mochi Mover", "Dango Dash", "Kawaii King",
  "Princess Pony", "Sparkle Hoof", "Glitter Gallop", "Rainbow Rider",
  "Cloud Chaser", "Sunbeam Stride", "Velvet Victory", "Honey Hopper",
  "Biscuit Bolt", "Cinnamon Canter", "Maple Majesty", "Strawberry Sprint",
  "Blueberry Bolt", "Lavender Lope", "Rose Petal Run", "Daisy Dancer",
  "Panda Pace", "Bunny Bolt", "Corgi Champion", "Shiba Speed",
  "Snowflake Storm", "Aurora Ace", "Comet Cruiser", "Galaxy Gallop",
  "Pixel Pony", "Retro Runner", "Vegas Velocity", "Mandalay Magic",
  "Bay Breeze", "Sunset Streak", "Turf Titan", "Pavilion Prince",
  "Derby Dreamer", "Homestretch Hero",
];

const TRACKS = ["Mandalay Turf", "Bay Downs", "Sunset Mile", "Neon Park"];
const GOINGS = ["fast", "good", "wet fast"];
export const RACE_BETS = ["win", "place", "show", "exacta", "quinella", "trifecta"];
export const MIN_FIELD = 6;
export const MAX_FIELD = 8;

/** Riders and how many races in a hundred they win. */
export const JOCKEYS = [
  ["R. Castellano", 22], ["M. Delacroix", 20], ["J. Ortega", 18], ["T. Whitfield", 16], ["A. Romero", 15],
  ["K. Nakashima", 14], ["L. Fontaine", 12], ["D. Mbeki", 11], ["S. Kowalczyk", 9], ["C. Baptiste", 8],
];

export const STYLES = { front: "Front-runner", stalker: "Stalker", closer: "Closer" };

const CSV_PATH = new URL("../data/horse_names.csv", import.meta.url).href;

let cachedDefaultCsvNames = null;

/**
 * Parse a CSV or plain-text horse name list.
 * Accepts one name per line, or comma-separated rows (uses first column).
 */
export function parseHorseNamesCSV(text) {
  const names = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const lower = line.toLowerCase();
    if (lower === "name" || lower.startsWith("name,")) continue;
    const cell = line.includes(",") ? line.split(",")[0].trim() : line;
    if (cell.length >= 2 && cell.length <= 48) names.push(cell);
  }
  return [...new Set(names)];
}

export function getHorseNamePool(session) {
  if (session?.horseRacingCustomNames?.length) {
    return session.horseRacingCustomNames;
  }
  if (cachedDefaultCsvNames?.length) {
    return cachedDefaultCsvNames;
  }
  return DEFAULT_HORSE_NAMES;
}

/** Load bundled horse_names.csv into memory (best-effort). */
export async function loadBundledHorseNames() {
  try {
    const res = await fetch(CSV_PATH);
    if (!res.ok) return DEFAULT_HORSE_NAMES;
    const text = await res.text();
    const parsed = parseHorseNamesCSV(text);
    if (parsed.length >= 6) {
      cachedDefaultCsvNames = parsed;
      return parsed;
    }
  } catch {
    /* offline or missing file — fall back to inline list */
  }
  return DEFAULT_HORSE_NAMES;
}

/**
 * Cycle through the name pool sequentially, wrapping when exhausted.
 * Returns names for the field and the next cycle offset.
 */
export function pickHorseNames(pool, count, startOffset = 0) {
  if (!pool.length) pool = DEFAULT_HORSE_NAMES;
  const names = [];
  let offset = startOffset;
  for (let i = 0; i < count; i++) {
    names.push(pool[offset % pool.length]);
    offset += 1;
  }
  return {
    names: shuffle(names),
    nextOffset: offset % pool.length,
  };
}

export function setCustomHorseNames(session, names) {
  const cleaned = names?.length ? parseHorseNamesCSV(names.join("\n")) : null;
  session.horseRacingCustomNames = cleaned?.length ? cleaned : null;
  session.horseRacingNameOffset = 0;
  return session.horseRacingCustomNames;
}

/**
 * Points a runner is worth today: class, the rider, the weight carried, and how
 * well the way it runs suits the trip. Speed on the front counts for less the
 * further they go.
 */
export function ratingFor({ speed, jockeyWins, weight, style, distance }) {
  const trip = { front: 7 - distance, stalker: 0, closer: distance - 8 }[style] * 1.2;
  return speed + (jockeyWins - 14) * 0.3 - (weight - 120) * 0.35 + trip;
}

export const strengthFor = (runner) => Math.exp((ratingFor(runner) - 88) / 8);

/** Last five finishes, newest first: better horses have better ones, not perfectly. */
function formLine(rating) {
  return Array.from({ length: 5 }, () => {
    const place = Math.round(4.6 - (rating - 88) * 0.24 + (secureRandom() + secureRandom() - 1) * 4.5);
    return Math.max(1, Math.min(9, place));
  });
}

/** One or two of the eight stable residents run in every race on the house roster. */
function residentRunners(session, count) {
  if (session?.horseRacingCustomNames?.length) return [];
  return shuffle([...RESIDENTS]).slice(0, Math.min(count, secureRandomInt(1, 2)));
}

export function generateRace(session = null) {
  const count = secureRandomInt(MIN_FIELD, MAX_FIELD);
  const distance = secureRandomInt(6, 9);
  const home = residentRunners(session, count);
  const { names, nextOffset } = pickHorseNames(getHorseNamePool(session), count - home.length, session?.horseRacingNameOffset ?? 0);
  const spriteOffset = session?.horseRacingSpriteOffset ?? 0;
  const taken = new Set(home.map((r) => r.coat));
  const coats = assignHorseSprites(HORSE_SPRITE_COUNT, spriteOffset).filter((id) => !taken.has(id));
  if (session) {
    session.horseRacingNameOffset = nextOffset;
    session.horseRacingSpriteOffset = (spriteOffset + count) % HORSE_SPRITE_COUNT;
  }

  const riders = shuffle([...JOCKEYS]);
  const visitors = names.map((name, i) => ({ name, spriteId: coats[i], style: ["front", "stalker", "closer"][secureRandomInt(0, 2)] }));
  const locals = home.map((r) => {
    const resident = getResident(session, r.id);
    return { name: resident.name, spriteId: r.coat, style: r.style, residentId: r.id, history: resident.last };
  });
  const horses = shuffle([...visitors, ...locals]).map(({ history = [], ...entry }, i) => {
    const speed = secureRandomInt(78, 98);
    const runner = {
      number: i + 1, ...entry, speed, distance,
      jockey: riders[i][0], jockeyWins: riders[i][1],
      weight: 116 + Math.round((speed - 78) / 4) + secureRandomInt(0, 4),
    };
    runner.form = [...history, ...formLine(ratingFor(runner))].slice(0, 5);
    return runner;
  });
  capFavourite(horses.map(strengthFor)).forEach((strength, i) => { horses[i].strength = strength; });
  const crowd = crowdStrengths(horses.map((h) => h.strength));
  const guess = harville(horses.map((h) => h.strength * (0.88 + 0.24 * secureRandom()))).win;
  horses.forEach((h, i) => {
    h.crowd = crowd[i];
    h.morningLine = trackOdds(payoffPer2("win", guess[i]));
  });
  const track = TRACKS[secureRandomInt(0, TRACKS.length - 1)];
  return {
    track, distance, going: GOINGS[secureRandomInt(0, GOINGS.length - 1)], entries: horses, results: null,
    pool: 90_000 + secureRandomInt(0, 160) * 1000,
    label: `${track}, ${distance} furlongs, ${count} runners`,
  };
}

/** Exact chances and tote prices for a card. Picks are saddlecloth numbers. */
export function raceMarket(card) {
  const truth = harville(card.entries.map((h) => h.strength));
  const pool = harville(card.entries.map((h) => h.crowd));
  const index = (picks) => picks.map((n) => n - 1);
  return {
    chance: (betType, picks) => betChance(truth, betType, index(picks)),
    share: (number) => pool.win[number - 1],
    price: (betType, picks) => payoffPer2(betType, betChance(pool, betType, index(picks)), betChance(truth, betType, index(picks))),
  };
}

/** Run the race. Returns saddlecloth numbers in finishing order. */
export function simulateRace(card) {
  card.results = drawOrder(card.entries.map((h) => h.strength)).map((i) => card.entries[i].number);
  return card.results;
}

export function settleTicket(slip, results) {
  return settleSlip({ ...slip, picks: slip.picks ?? [slip.horse] }, results);
}
