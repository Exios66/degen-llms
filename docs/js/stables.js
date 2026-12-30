/**
 * The eight horses that live behind the pavilion: who they are, what the guest
 * has called them, and how they have been running. Their diary travels with the
 * save in rpg.flags, beside the club and arcade keepsakes.
 */
export const RESIDENTS = [
  { id: "midnight", coat: "black", name: "Midnight", stall: 1, style: "closer", foaled: 2021, sire: "Dark of the Moon", dam: "Vesper Bell", height: "16.2 hands", likes: "Peppermints, and being left alone until nine.", note: "Calm at dawn, electric at the gate. Drops to the back and arrives like bad news." },
  { id: "biscuit", coat: "tan", name: "Biscuit", stall: 2, style: "stalker", foaled: 2022, sire: "Gold Standard", dam: "Teatime", height: "15.3 hands", likes: "Apples. Yours, usually.", note: "Will follow anyone with a pocket. Sits just off the pace and hates to be rushed." },
  { id: "sterling", coat: "grey", name: "Sterling", stall: 3, style: "stalker", foaled: 2017, sire: "Mint Condition", dam: "Silver Service", height: "16.3 hands", likes: "An audience.", note: "The elder statesman. Three distance titles, and he still walks out as if there were a fourth." },
  { id: "ember", coat: "chestnut", name: "Ember", stall: 4, style: "front", foaled: 2021, sire: "Ignition", dam: "Hearthstone", height: "16.0 hands", likes: "Being first. At anything.", note: "Holds the quickest opening quarter on this dirt. Breaks fast and dares the rest to come." },
  { id: "hazel", coat: "light_brown", name: "Hazel", stall: 5, style: "closer", foaled: 2020, sire: "Old Growth", dam: "Nutmeg", height: "16.1 hands", likes: "Early mornings and long scratches.", note: "A gentle giant who runs her last furlong faster than her first." },
  { id: "cacao", coat: "dark_brown", name: "Cacao", stall: 6, style: "stalker", foaled: 2021, sire: "Midnight Snack", dam: "Bittersweet", height: "15.3 hands", likes: "Carrots. Dislikes hats.", note: "Suspicious of everything until the gate opens, then all business." },
  { id: "sovereign", coat: "bay", name: "Sovereign", stall: 7, style: "front", foaled: 2020, sire: "Crown Lands", dam: "Privy Seal", height: "16.2 hands", likes: "Winning, then a cold hose.", note: "Racing royalty, and he knows it. Will not let another horse past him to the water trough." },
  { id: "cloudberry", coat: "dapple", name: "Cloudberry", stall: 8, style: "closer", foaled: 2023, sire: "Northern Lights", dam: "Jam Tomorrow", height: "15.2 hands", likes: "Chasing birds.", note: "The newest arrival. Still learning which way the track goes." },
];

const DAY = 24 * 60 * 60 * 1000;
export const GROOM_STROKES = 12;
export const NAME_LIMIT = 24;

const diary = (session) => (session.ensureRpgState().flags.stables ??= {});
const blank = () => ({ name: null, starts: 0, wins: 0, seconds: 0, thirds: 0, last: [], groomedAt: 0, grooms: 0, treats: 0 });
const entryFor = (session, id) => (diary(session)[id] ??= blank());

/** A resident with everything the guest's visits have added. */
export function getResident(session, id) {
  const base = RESIDENTS.find((r) => r.id === id);
  if (!base) return null;
  const saved = { ...blank(), ...(session?.rpg?.flags?.stables?.[id] ?? {}) };
  return { ...base, ...saved, name: saved.name ?? base.name, stableName: base.name };
}

export const residents = (session) => RESIDENTS.map((r) => getResident(session, r.id));

/** Tidy a typed name. Returns null when there is nothing usable in it. */
export function cleanHorseName(text) {
  const name = String(text ?? "").replace(/[^\p{L}\p{N} '’.&-]/gu, "").replace(/\s+/g, " ").trim().slice(0, NAME_LIMIT).trim();
  return name.length >= 2 ? name : null;
}

/** Rename a resident; an unusable or original name restores the original. */
export function renameResident(session, id, text) {
  const base = RESIDENTS.find((r) => r.id === id);
  const name = cleanHorseName(text);
  entryFor(session, id).name = name && name !== base.name ? name : null;
  return getResident(session, id).name;
}

export function recordGroom(session, id, now = Date.now()) {
  const entry = entryFor(session, id);
  entry.groomedAt = now;
  entry.grooms += 1;
}

export function giveTreat(session, id) {
  entryFor(session, id).treats += 1;
}

export const isGroomed = (resident, now = Date.now()) => now - resident.groomedAt < DAY;

/** Write a race into a resident's record. */
export function recordStart(session, id, place) {
  const entry = entryFor(session, id);
  entry.starts += 1;
  if (place === 1) entry.wins += 1;
  if (place === 2) entry.seconds += 1;
  if (place === 3) entry.thirds += 1;
  entry.last = [place, ...entry.last].slice(0, 6);
}
