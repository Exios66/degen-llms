/**
 * Key art and mood for each place: a still from its own 3D room, and the sound
 * bed that plays there. Stills are made by scripts/capture-venue-art.cjs.
 */
import { setScene } from "../sound.js";

const ROOT = new URL("../../assets/venues/", import.meta.url);

export const venueArt = (id) => new URL(`${id}.webp`, ROOT).href;

/** First match wins: [view-name pattern, still, sound bed]. */
const PLACES = [
  [/^(title|save|leave|not-found)/, "strip", "strip"],
  [/^(blackjack|holdem|roulette|craps)/, "tables", "casino"],
  [/^slots/, "slots", "casino"],
  [/^fight/, "arena", "casino"],
  [/^sportsbook/, "sportsbook", "casino"],
  [/^trading/, "trading", "calm"],
  [/^lottery/, "lottery", "casino"],
  [/^arcade/, "arcade", "club"],
  [/^horse-stables/, "stables", "calm"],
  [/^horse/, "racing", "casino"],
  [/^dressage/, "stables", "hotel"],
  [/^jumper/, "jumper", "hotel"],
  [/^(high-limit|foundation)/, "salon", "lounge"],
  [/^gentlemans/, "club", "club"],
  [/^spa/, "spa", "water"],
  [/^pool/, "pool", "pool"],
  [/^hotel-room/, "suite", "hotel"],
  [/^hotel-dining/, "dining", "lounge"],
  [/^hotel/, "lobby", "hotel"],
  [/^(casino-floor|mall)/, "shops", "hotel"],
  [/^bar/, "bar", "lounge"],
  [/^(cashier|bank)/, "cage", "casino"],
  [/^strip/, "strip", "strip"],
];

export function placeFor(view, data = {}) {
  if (view === "floor") {
    return { art: FLOOR_ART[data.floor] ?? "casino", sound: "casino" };
  }
  const hit = PLACES.find(([pattern]) => pattern.test(view));
  return { art: hit?.[1] ?? "casino", sound: hit?.[2] ?? "casino" };
}

/** Stills for the casino's floors, by the floor's name in core.js. */
export const FLOOR_ART = {
  "Table Games": "tables", "Slot Machines": "slots", "Lottery Counter": "lottery", "Sports Book": "sportsbook",
  "Trading Floor": "trading", "Arcade Alley": "arcade", "Racing Pavilion": "racing", "Equestrian Arena": "jumper",
};

let shown = null;

/** Cross-fade the page backdrop and sound bed to the place a view belongs to. */
export function setPlace(view, data) {
  const { art, sound } = placeFor(view, data);
  setScene(sound);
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
