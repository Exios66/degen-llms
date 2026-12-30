/**
 * Key art and mood for each place: a still from its own 3D room, and the sound
 * that plays there. Stills are made by scripts/capture-venue-art.cjs.
 */
import { setScene } from "../sound.js";

const ROOT = new URL("../../assets/venues/", import.meta.url);

export const venueArt = (id) => new URL(`${id}.webp`, ROOT).href;

/**
 * First match wins: [view-name pattern, still, band, what the place sounds like].
 * Every sound is a place in ambience.js; the band alone would play its usual one.
 */
const PLACES = [
  [/^(title|save|leave|not-found)/, "strip", "strip", "street"],
  [/^(blackjack|holdem)/, "tables", "casino", "cards"],
  [/^roulette/, "tables", "casino", "wheel"],
  [/^craps/, "tables", "casino", "dice"],
  [/^slots/, "slots", "casino", "machines"],
  [/^fight/, "arena", "casino", "arena"],
  [/^sportsbook/, "sportsbook", "casino", "sports"],
  [/^trading/, "trading", "calm", "trading"],
  [/^lottery/, "lottery", "casino", "lottery"],
  [/^arcade/, "arcade", "club", "arcade"],
  [/^horse-stables/, "stables", "calm", "stable"],
  [/^horse/, "racing", "casino", "track"],
  [/^dressage/, "stables", "hotel", "ring"],
  [/^jumper/, "jumper", "hotel", "ring"],
  [/^high-limit/, "salon", "lounge", "salon"],
  [/^foundation/, "salon", "lounge", "members"],
  [/^gentlemans/, "club", "club", "velvet"],
  [/^spa/, "spa", "water", "spa"],
  [/^pool-reef/, "pool", "water", "reef"],
  [/^pool/, "pool", "pool", "beach"],
  [/^hotel-room/, "suite", "calm", "hush"],
  [/^hotel-dining/, "dining", "lounge", "dining"],
  [/^hotel-hallway/, "lobby", "calm", "hall"],
  [/^hotel/, "lobby", "hotel", "lobby"],
  [/^(casino-floor|mall)/, "shops", "hotel", "shops"],
  [/^bar/, "bar", "lounge", "bar"],
  [/^(cashier|bank)/, "cage", "casino", "cage"],
  [/^strip-limo/, "strip", "strip", "limo"],
];

/** What each of the casino's floors sounds like, by the floor's name in core.js. */
const FLOOR_AIR = {
  "Table Games": "cards", "Slot Machines": "machines", "Lottery Counter": "lottery", "Sports Book": "sports",
  "Trading Floor": "trading", "Arcade Alley": "arcade", "Racing Pavilion": "track", "Equestrian Arena": "ring",
};

const placeOf = (view) => PLACES.find(([pattern]) => pattern.test(view));

/**
 * The band and the place for a screen, or null for one that belongs to no place,
 * such as the guide or the chip limits.
 * @param {string} view @param {{ floor?: string }} [data]
 * @returns {[string, { air: string }] | null} ready for setScene
 */
export function soundFor(view, data = {}) {
  if (view === "floor") return ["casino", { air: FLOOR_AIR[data.floor] ?? "floor" }];
  const hit = placeOf(view);
  return hit ? [hit[2], { air: hit[3] }] : null;
}

/** Stills for the casino's floors, by the floor's name in core.js. */
export const FLOOR_ART = {
  "Table Games": "tables", "Slot Machines": "slots", "Lottery Counter": "lottery", "Sports Book": "sportsbook",
  "Trading Floor": "trading", "Arcade Alley": "arcade", "Racing Pavilion": "racing", "Equestrian Arena": "jumper",
};

let shown = null;

/** Cross-fade the page backdrop and sound bed to the place a view belongs to. At `night` the gulls and the lifeguard have gone home. */
export function setPlace(view, data, night = false) {
  const art = view === "floor" ? FLOOR_ART[data?.floor] ?? "casino" : placeOf(view)?.[1] ?? "casino";
  const [band, place] = soundFor(view, data) ?? ["casino"];
  setScene(band, { ...place, night });
  const root = document.getElementById("backdrop");
  if (!root || shown === art) return;
  shown = art;
  const url = venueArt(art);
  const img = new Image();
  img.onload = () => {
    if (shown !== art) return;
    const layer = document.createElement("div");
    layer.className = "backdrop__img";
    layer.style.backgroundImage = `url("${url}")`;
    root.appendChild(layer);
    requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add("is-on")));
    const old = [...root.children].slice(0, -1);
    setTimeout(() => old.forEach((node) => node.remove()), 950);
  };
  img.src = url;
}
