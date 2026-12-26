/**
 * The hotel's views: the front desk, the way up and your room. Each is a still
 * of a 3D set (scripts/hotel-sets.js) with whatever changes laid over it, placed
 * in percent of the still so it holds at any size.
 */
import { VEGAS_TIMEZONE } from "../vegas-time.js";
import { hourPicture } from "./resort-hour.js";
import { el } from "./shell.js";
import { venueArt } from "./venue-art.js";

const still = (id) => venueArt(`sets/${id}`);
const place = ([x, y, w, h]) => `left:${x}%;top:${y}%${w ? `;width:${w}%` : ""}${h ? `;height:${h}%` : ""}`;

/** Lettering for a sign that is blank in the still. `w` and `h` are the sign's own. */
const sign = (text, box, className = "") => el("span", { className: `scene__sign ${className}`.trim(), style: `${place(box)};--letters:${text.length}`, textContent: text });

/**
 * A still with things in it you can press.
 * @param {string} id the still, under assets/venues/sets
 * @param {{ label: string, className?: string, over?: Node[], spots?: { label: string, x: number, y: number, num?: number, run: () => void }[] }} look
 *   `over` moves and fades with the still; spots sit above it. `picture` stands in for the still when it changes by itself
 */
const stillImage = (src) => el("img", { src, alt: "", decoding: "async" });

function scene(id, { label, className = "", over = [], spots = [], picture = stillImage(still(id)) }) {
  return el("div", { className: `scene is-still ${className}`.trim(), role: "group", "aria-label": label }, [
    el("div", { className: "scene__stage" }, [
      el("div", { className: "scene__art" }, [picture, ...over.filter(Boolean)]),
      ...spots.map((spot) => el("button", { type: "button", className: "scene__spot", style: `left:${spot.x}%;top:${spot.y}%`, onclick: spot.run }, [
        spot.num ? el("b", { "aria-hidden": "true", textContent: String(spot.num) }) : null, el("span", { textContent: spot.label }),
      ])),
    ]),
  ]);
}

/* ── Front desk ───────────────────────────────────────────────────────── */

const CLOCKS = [
  ["Las Vegas", VEGAS_TIMEZONE, 7.49, 23.36], ["Macau", "Asia/Macau", 19.08, 23.36],
  ["London", "Europe/London", 7.49, 43.76], ["Paris", "Europe/Paris", 19.08, 43.76],
];

/** Hour and minute on the wall in another city. */
function cityTime(timeZone) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "numeric", minute: "numeric" }).formatToParts(new Date());
  return ["hour", "minute"].map((type) => Number(parts.find((part) => part.type === type).value));
}

function clock([city, zone, x, y]) {
  const [hour, minute] = cityTime(zone);
  return el("span", { className: "desk__clock", style: `${place([x, y])};--h:${(hour % 12) * 30 + minute / 2}deg;--m:${minute * 6}deg` }, [el("i"), el("i"), el("small", { textContent: city })]);
}

export const deskScene = () => scene("front-desk", { label: "The front desk", className: "desk", over: CLOCKS.map(clock) });

/* ── The way up ───────────────────────────────────────────────────────── */

const WAYS = [
  { id: "way-lobby", spots: [[15.5, 45.5], [85.5, 45.5], [50, 45.5]], signs: ({ wing }) => [sign("Convention center", [16.84, 35.2, 17.4, 4]), sign(`${wing[0].toUpperCase()}${wing.slice(1)} tower`, [83.16, 35.2, 17.4, 4])] },
  { id: "way-lift", spots: [[50, 62], [14, 58], [86, 66]], signs: ({ floor }) => [sign(`Floor ${floor}`, [50, 24.1, 15.4, 5])] },
  { id: "way-hall", spots: [[50, 57], [24.6, 72], [83.5, 74]], signs: ({ floor, roomNumber }) => [sign(`Rooms ${floor}001 to ${floor}040`, [50, 23.8, 29, 6]), sign(roomNumber, [50, 43.4, 6.4, 3.6], "is-plate is-far")] },
];

/** Where each choice of a hallway step sits in its picture, in percent. */
export const waySpot = (step, i) => { const [x, y] = WAYS[step].spots[i]; return { x, y }; };

/** @param {{ wing: string, floor: number, roomNumber: string }} hotel */
export function wayScene(step, hotel, { label, spots }) {
  const next = WAYS[step + 1];
  if (next) new Image().src = still(next.id);
  return scene(WAYS[step].id, { label, over: WAYS[step].signs(hotel), spots });
}

/** The elevators, waiting for a key that works. */
export const shutLift = () => scene("way-shut", { label: "The elevators", className: "is-wide" });

export const doorScene = (number, open) => scene("way-door", {
  label: "Your door", className: "is-door", over: [sign(number, [50, 34.8, 12.4, 4.6], "is-plate")], spots: [{ label: "Open the door", x: 50, y: 62, run: open }],
});

/* ── Your room ────────────────────────────────────────────────────────── */

/** What each room keeps in a different place: the screen, the shelves and the window. */
const ROOMS = {
  standard: { screen: [67.29, 40.68, 16.13, 12.62], shelf: [13.9, 46.7, 10.4], window: 46.3 },
  suite: { screen: [68.44, 40.68, 16.13, 12.62], shelf: [12, 46.7, 8.9], window: 45.2 },
  penthouse: { screen: [67.67, 40.68, 16.13, 12.62], shelf: [10.9, 46.7, 8.1], window: 45.2 },
};
const roomOf = (type) => (ROOMS[type] ? type : "standard");
const roomStill = (type, phase) => still(`room-${roomOf(type)}-${phase}`);

/** The same room as a small picture, for the cards that sell it. Like the room itself it turns with the resort's hour. */
export const roomPhoto = (type, session) => hourPicture(session, (hour) => roomStill(type, hour), stillImage);

/** The view from the penthouse at one of the four hours, for the story album. */
export const viewPhoto = (index) => el("img", { src: roomStill("penthouse", index % 4), alt: "", loading: "lazy", decoding: "async" });

/**
 * The guest's room.
 * @param {{ type: string, session: import("../core.js").PlayerSession, channel: string | null, tray: boolean, wake: boolean, shelf: Node | null }} look
 * @param {{ label: string, spots: Record<string, () => void> }} use what pressing each thing does
 */
export function roomScene({ type, session, channel, tray, wake, shelf }, { label, spots }) {
  const room = ROOMS[roomOf(type)];
  const [sx, sy, sw, sh] = room.screen;
  if (shelf) shelf.style.cssText = `left:${room.shelf[0]}%;top:${room.shelf[1]}%;width:${room.shelf[2]}%`;
  return scene(`room-${roomOf(type)}`, {
    picture: roomPhoto(type, session), label, className: "scene--room",
    over: [
      channel ? el("span", { className: "room-tv__glow", style: place([sx + sw / 2, sy + sh / 2]) }) : null,
      channel ? el("span", { className: "room-tv", style: place(room.screen) }, [tvPicture(channel)]) : null,
      tray ? el("img", { className: "room-tray", src: still("room-tray"), alt: "" }) : null,
      wake ? el("span", { className: "room-wake" }) : null,
      shelf,
    ],
    spots: [
      { num: 6, label: "Balcony", x: room.window, y: 52.5, run: spots.balcony },
      { num: 1, label: "Television", x: sx + sw / 2, y: 58.5, run: spots.television },
      { num: 2, label: "Minibar", x: 92, y: 67.5, run: spots.minibar },
      { num: 3, label: "Room service", x: 66.2, y: 78, run: spots.service },
      { num: 4, label: "Phone", x: 12.8, y: 73.5, run: spots.phone },
      { num: 5, label: "Around the room", x: 30.5, y: 66, run: spots.around },
      { num: 7, label: "Your things", x: room.shelf[0] + room.shelf[2] / 2, y: 30, run: spots.things },
    ],
  });
}

/** Every channel is a camera somewhere in the resort, except the film. */
const CHANNELS = {
  news: "trading", aquarium: "sets/pool-reef", wave_pool: "sets/pool-wave", vegas_loop: "strip",
  steve_harvey: "racing", foreign_films: "sets/bar-velvet_ledger", arena_boxing: "arena", house_of_blues: "sets/club-singer",
};
export const tvPicture = (channel) => (CHANNELS[channel] ? el("img", { className: `is-${channel}`, src: venueArt(CHANNELS[channel]), alt: "", decoding: "async" }) : null);
