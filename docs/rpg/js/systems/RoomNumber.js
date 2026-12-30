/**
 * Your room has one number: the one the hotel gave you.
 *
 * The walk's rooms and lines are written for room 24-118, its neighbours and
 * the 24th floor. Every stay draws its own room, so on the way to the screen
 * those are swapped for yours, the doors on either side of it, and your floor.
 */
import { ensureHotel } from "../../../js/hotel.js";

const WRITTEN = /\b24-1(\d\d)\b/g;
const WRITTEN_FLOOR = /\b(24th|twenty-fourth)(?= floor)|\btwenty-four\b/gi;
/** The hotel's own signs, in plain data, give the floor as a bare "24". */
const SIGNED_FLOOR = /"24"/g;
/** The floors the hotel's three kinds of room are on (ROOM_TYPES in hotel.js), in figures and in words. */
const FLOORS = { 23: ["23rd", "twenty-third", "twenty-three"], 31: ["31st", "thirty-first", "thirty-one"], 62: ["62nd", "sixty-second", "sixty-two"] };
const YOURS = 18;
const DOORS_ON_A_FLOOR = 40;

/** @param {string} text @param {import("../../../js/core.js").PlayerSession} session */
export function withRoomNumber(text, session) {
  if (!text || !/24-1|24th|twenty-four/i.test(text)) return text;
  const number = (session.hotel ?? ensureHotel(session)).roomNumber;
  if (!Number.isInteger(number)) return text;
  const floor = Math.floor(number / 1000) * 1000;
  const [figures, ordinal, cardinal] = FLOORS[floor / 1000] ?? [];
  return text.replace(WRITTEN_FLOOR, (was) => {
    if (!figures) return was;
    if (was === "24th") return figures;
    const spelled = was.endsWith("th") ? ordinal : cardinal;
    return was[0] === "T" ? spelled[0].toUpperCase() + spelled.slice(1) : spelled;
  }).replace(WRITTEN, (_, door) => {
    const away = Number(door) - YOURS;
    if (!away) return String(number);
    const at = (number - floor + away + DOORS_ON_A_FLOOR * 3 - 1) % DOORS_ON_A_FLOOR;
    return String(floor + at + 1);
  });
}

/** The same for plain data such as a door plate or a directory. Things with no number come back untouched. */
export function renumbered(items, session) {
  return items.map((item) => {
    const written = JSON.stringify(item);
    const yours = withRoomNumber(written, session).replace(SIGNED_FLOOR, () => `"${Math.floor((session.hotel ?? ensureHotel(session)).roomNumber / 1000)}"`);
    return yours === written ? item : JSON.parse(yours);
  });
}
