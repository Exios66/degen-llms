/**
 * Looks for the character rig as plain data: the player's saved palette and the
 * crowd. No drawing code, so the flat view and the Node checks can use it.
 */
import { hash2, hashString } from "./hash.js";

// ─── Casting ───────────────────────────────────────────────────────────────

const SKINS = [0xf2cfae, 0xe0ac84, 0xc98d62, 0xa56c46, 0x7a4a30, 0xf0c6a0, 0x8d5a3a];
const HAIRS = [0x1c1518, 0x2e1d16, 0x5a3520, 0x8a5a30, 0xd8b06a, 0x8c3422, 0xb9b4b8, 0x3a2a2c];
const GUEST_COLORS = [0x2f6f86, 0xb5404e, 0x3b4f86, 0xd58a3a, 0x5d8a52, 0x7c4a8a, 0xd9c9a8, 0x2c2c38, 0xc9607e, 0x2f8a7a];

/** Bag items that show on the player. */
const WORN = {};

/** The player's saved appearance (palette ids resolved by the caller). */
export function lookFromPalette(palette, archetype = "weekend_warrior", equipped = null) {
  const base = {
    ...(WORN[equipped] ?? {}),
    skin: palette.skinMid, hair: palette.hair, color: palette.body, accent: 0xb3263e, hairstyle: "side", outfit: "tux",
  };
  if (archetype === "high_roller") return { ...base, hairstyle: "swept", accent: 0xe2ac4a };
  if (archetype === "convention_goer") return { ...base, hairstyle: "short", glasses: "clear", outfit: "suit", accent: 0x2fb6b4 };
  if (archetype === "local") return { ...base, hairstyle: "short", outfit: "suit", accent: 0xff7a3c, beard: true };
  return base;
}

/** A varied but stable stranger. `theme` steers the wardrobe. */
export function randomGuest(seedText, theme = "casino") {
  const h = Math.floor(hash2(hashString(seedText), 0) * 4294967296);
  const pick = (list, shift) => list[(h >>> shift) % list.length];
  const wardrobes = {
    casino: ["polo", "cocktail", "suit", "aloha", "hoodie", "gown", "biker", "polo"],
    pool: ["swim", "swim", "aloha", "swim"],
    club: ["cocktail", "suit", "gown", "biker"],
    strip: ["polo", "hoodie", "aloha", "cocktail", "biker"],
    formal: ["suit", "gown", "tux", "cocktail"],
  };
  const outfit = pick(wardrobes[theme] ?? wardrobes.casino, 3);
  const dressy = outfit === "cocktail" || outfit === "gown";
  return {
    skin: pick(SKINS, 7), hair: pick(HAIRS, 11), color: pick(GUEST_COLORS, 15), accent: pick([0xe2ac4a, 0x2fb6b4, 0xf25c8a, 0xff7a3c], 19),
    outfit, hairstyle: dressy ? pick(["long", "bun", "ponytail", "curly"], 21) : pick(["short", "side", "buzz", "curly", "swept", "bald", "afro", "ponytail"], 21),
    height: 0.93 + ((h >>> 5) % 14) / 100, build: 0.95 + ((h >>> 9) % 16) / 100,
    glasses: (h >>> 23) % 6 === 0 ? "clear" : (theme === "pool" && (h >>> 23) % 3 === 0 ? "shades" : false),
    beard: !dressy && (h >>> 25) % 5 === 0,
    hat: theme === "pool" && (h >>> 26) % 4 === 0 ? "sunhat" : ((h >>> 26) % 13 === 0 && !dressy ? "cap" : null),
  };
}
