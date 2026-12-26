/**
 * Looks for the character rig as plain data: the player's saved palette and the
 * crowd. No drawing code, so the flat view and the Node checks can use it.
 */
import { hash2, hashString } from "./hash.js";

// ─── What there is ───────────────────────────────────────────────────────

export const OUTFITS = [
  "tux", "suit", "dealer", "gown", "cocktail", "polo", "aloha", "swim", "security", "valet",
  "chef", "hoodie", "showgirl", "concierge", "biker", "robe",
  "tourist", "tee", "jersey", "bachelor", "bride", "bridesmaid", "sundress", "cowboy", "jumpsuit", "business", "server", "housekeeper", "lifeguard", "knight", "boxer",
];
export const HATS = ["cap", "pillbox", "fedora", "chef", "plume", "sunhat", "headset", "cowboy", "bucket", "beanie", "tophat", "visor", "tiara", "veil", "flower", "helm", "nemes", "jester"];
export const HAIRSTYLES = [
  "short", "side", "long", "bun", "curly", "ponytail", "buzz", "bald", "swept", "afro",
  "bob", "wavy", "pixie", "locs", "braid", "updo", "pomp", "balding",
];
export const CARRIES = ["suitcase", "bag", "shopping", "drink", "tray", "phone", "camera", "balloon", "towel", "cane", "broom"];
export const POSES = [
  "idle", "deal", "play", "sit", "cheer", "dance", "drink", "wave", "serve", "guard",
  "phone", "photo", "lean", "clap", "talk", "point", "look_up", "sleep", "tray", "sweep", "kneel", "recline", "swim",
  "paddle", "surf", "astride", "tumble",
];

// ─── Casting ───────────────────────────────────────────────────────────────

const SKINS = [0xf2cfae, 0xe0ac84, 0xc98d62, 0xa56c46, 0x7a4a30, 0xf0c6a0, 0x8d5a3a, 0x5e3823];
const DARK_HAIR = [0x1c1518, 0x2e1d16, 0x3a2a2c];
const HAIRS = [...DARK_HAIR, 0x5a3520, 0x8a5a30, 0xd8b06a, 0x8c3422, 0x6a4a3a];
const GREY_HAIR = [0xb9b4b8, 0xe4dfe0, 0x8a868c];
const COLORS = [0x2f6f86, 0xb5404e, 0x3b4f86, 0xd58a3a, 0x5d8a52, 0x7c4a8a, 0xd9c9a8, 0x2c2c38, 0xc9607e, 0x2f8a7a, 0xe0b84a, 0x8ab4d0];
/** Swimwear has to read against skin, sand and water, so nothing beige. */
const SWIMS = [0x0fa8a0, 0xff5f4a, 0x23388f, 0xffc21a, 0xe0308a, 0x1f9a4e, 0x7a3ad0, 0xff8a1a];
const SUITS = [0x24222e, 0x2a3450, 0x3e4048, 0x4a3a34, 0x2c4240, 0x5a2436, 0x8a8478, 0x1f2a3a];
const GOWNS = [0x9c1f3a, 0x1f5a6e, 0x4a2468, 0x0f6a4a, 0xc79a3a, 0x24222e, 0xc9607e, 0xd8d0e0];
const ACCENTS = [0xe2ac4a, 0x2fb6b4, 0xf25c8a, 0xff7a3c, 0x7de8e0, 0xb3263e];

/** Who turns up where: his and her wardrobes, and what they carry (chances out of 100). */
const PLACES = {
  casino: { him: ["polo", "aloha", "hoodie", "suit", "biker", "tee", "polo", "jersey", "cowboy", "tourist"], her: ["cocktail", "sundress", "polo", "hoodie", "tee", "gown", "biker", "cocktail"], carry: { drink: 28, phone: 10, bag: 12, camera: 3 } },
  lobby: { him: ["polo", "suit", "tourist", "hoodie", "business", "tee", "aloha", "polo"], her: ["sundress", "polo", "suit", "tee", "hoodie", "business", "cocktail"], carry: { suitcase: 34, bag: 14, phone: 14, drink: 6, camera: 7 } },
  pool: { him: ["swim", "swim", "aloha", "swim", "robe"], her: ["swim", "swim", "sundress", "swim", "robe"], carry: { drink: 24, towel: 24, bag: 8, phone: 6, camera: 4 } },
  club: { him: ["suit", "biker", "tee", "suit", "bachelor"], her: ["cocktail", "cocktail", "gown", "bridesmaid"], carry: { drink: 46, phone: 12, bag: 10 } },
  strip: { him: ["polo", "hoodie", "tourist", "tee", "biker", "aloha", "jersey", "cowboy", "bachelor"], her: ["sundress", "hoodie", "tee", "cocktail", "polo", "tourist"], carry: { camera: 14, phone: 15, drink: 14, shopping: 10, bag: 12, balloon: 5 } },
  formal: { him: ["suit", "tux", "suit", "tux"], her: ["gown", "cocktail", "gown"], carry: { drink: 34, bag: 14, phone: 4 } },
  mall: { him: ["polo", "tee", "suit", "hoodie", "tourist"], her: ["sundress", "cocktail", "polo", "tee", "suit"], carry: { shopping: 42, bag: 14, phone: 14, drink: 10 } },
  convention: { him: ["business", "business", "suit", "polo"], her: ["business", "business", "suit"], carry: { bag: 24, phone: 22, drink: 16 } },
  arena: { him: ["jersey", "tee", "hoodie", "jersey", "polo"], her: ["jersey", "tee", "hoodie"], carry: { drink: 32, phone: 10 } },
  spa: { him: ["robe", "robe", "swim"], her: ["robe", "robe", "swim"], carry: { towel: 36, drink: 14 } },
  western: { him: ["cowboy", "cowboy", "biker"], her: ["cowboy", "sundress"], carry: { drink: 30 } },
  bridal: { him: ["suit"], her: ["bridesmaid"], carry: { drink: 40, phone: 14, balloon: 14 } },
  bachelor: { him: ["bachelor"], her: ["bridesmaid"], carry: { drink: 55, phone: 12 } },
};
const HIS_HAIR = ["short", "side", "buzz", "swept", "short", "curly", "pomp", "bald", "side", "short"];
const HER_HAIR = ["long", "bun", "ponytail", "wavy", "bob", "curly", "updo", "braid", "pixie", "long"];
const HIS_HATS = { cowboy: ["cowboy", 80], tourist: ["bucket", 55], pool: ["cap", 18], strip: ["cap", 24], arena: ["cap", 45], casino: ["cap", 12], western: ["cowboy", 90] };
const DRESSY = new Set(["gown", "cocktail", "bridesmaid", "suit", "tux", "business"]);
const SKIRTS = new Set(["gown", "cocktail", "bridesmaid", "sundress", "robe"]);
const TAILORED = new Set(["suit", "tux"]);

/** What each wearable in the Bag adds to the player (see RPG_ITEMS). */
const WORN = {
  pool_wristband: { worn: "wristband", wornColor: 0x2fb6e0 }, wave_wristband: { worn: "wristband", wornColor: 0xff7a3c },
  staff_lanyard: { worn: "lanyard", wornColor: 0x2f7d44 }, golden_chip: { worn: "badge", wornColor: 0xe2ac4a }, reef_badge: { worn: "badge", wornColor: 0x1b8f9c },
  mandalay_tote: { carry: "bag", bagColor: 0x1f7a80 },
};

/** The player's saved appearance (palette ids resolved by the caller). */
export function lookFromPalette(palette, archetype = "weekend_warrior", equipped = null) {
  const base = {
    skin: palette.skinMid, hair: palette.hair, color: palette.body, accent: 0xb3263e, hairstyle: "side", outfit: "tux", dyed: true, tinted: true, who: "player",
    ...WORN[equipped],
  };
  if (archetype === "high_roller") return { ...base, who: "player_roller", hairstyle: "swept", accent: 0xe2ac4a };
  if (archetype === "convention_goer") return { ...base, who: "player_planner", hairstyle: "short", glasses: "clear", outfit: "suit", accent: 0x2fb6b4 };
  if (archetype === "local") return { ...base, who: "player_local", hairstyle: "short", outfit: "suit", accent: 0xff7a3c, beard: true };
  return base;
}

/**
 * A varied but stable stranger. `theme` is one of PLACES: it steers the wardrobe
 * and what they are carrying.
 */
export function randomGuest(seedText, theme = "casino") {
  const seed = hashString(String(seedText));
  let draw = 0;
  const roll = () => hash2(seed, draw += 1, 71);
  const pick = (list) => list[Math.min(list.length - 1, Math.floor(roll() * list.length))];
  const chance = (percent) => roll() * 100 < percent;
  const place = PLACES[theme] ?? PLACES.casino;

  const femme = theme === "bridal" ? chance(92) : theme === "bachelor" ? chance(8) : chance(50);
  const outfit = chance(1.2) && (theme === "strip" || theme === "casino") ? "jumpsuit" : pick(femme ? place.her : place.him);
  const old = chance(17) && outfit !== "bachelor" && outfit !== "bridesmaid";
  const skin = pick(SKINS); const deep = ((skin >> 8) & 255) < 0x60;
  const hair = old ? pick(GREY_HAIR) : pick(deep ? DARK_HAIR : HAIRS);
  let hairstyle = pick(femme ? HER_HAIR : HIS_HAIR);
  if (deep && chance(45)) hairstyle = pick(femme ? ["afro", "locs", "braid", "curly"] : ["afro", "buzz", "locs", "buzz"]);
  if (old && !femme && chance(55)) hairstyle = "balding";
  if (old && femme && chance(60)) hairstyle = pick(["bob", "curly", "updo", "pixie"]);
  if (outfit === "jumpsuit") hairstyle = "pomp";
  const color = outfit === "jumpsuit" ? 0xf2ece0 : theme === "bridal" ? 0xe58aa6 : TAILORED.has(outfit) ? pick(SUITS) : outfit === "gown" ? pick(GOWNS) : outfit === "robe" ? pick([0xf2ede4, 0xe8dcc8, 0xcfe0dc]) : pick(outfit === "swim" ? SWIMS : COLORS);

  const size = roll(); const build = size < 0.16 ? 0.85 + roll() * 0.06 : size > 0.8 ? 1.1 + roll() * 0.17 : 0.94 + roll() * 0.14;
  const height = (femme ? 0.9 : 0.94) + roll() * 0.15 - (old ? 0.03 : 0);
  const [hatName, hatChance] = (HIS_HATS[outfit] ?? (femme ? (theme === "pool" ? ["sunhat", 34] : theme === "strip" ? ["sunhat", 10] : null) : HIS_HATS[theme])) ?? [null, 0];
  const hat = chance(DRESSY.has(outfit) || outfit === "robe" ? 0 : hatChance) ? hatName : femme && outfit === "sundress" && chance(24) ? "flower" : null;

  let carry; let share = roll() * 100;
  for (const [what, percent] of Object.entries(place.carry)) { share -= percent; if (share < 0) { carry = what; break; } }
  if (outfit === "tourist" && chance(55)) carry = "camera";
  if (old && !carry && chance(40)) carry = "cane";
  const wheelchair = chance(2.5) && !SKIRTS.has(outfit);

  return {
    skin, hair, color, accent: pick(ACCENTS), outfit, hairstyle, femme,
    height: Math.round(height * 100) / 100, build: Math.round(build * 100) / 100, old,
    glasses: chance(theme === "pool" || theme === "strip" ? 26 : 5) ? "shades" : chance(old ? 45 : 13) ? "clear" : false,
    beard: !femme && chance(34) ? pick(["full", "short", "goatee", "moustache", "stubble", "short", "handlebar"]) : false,
    hat, ...(hat ? { hatColor: hat === "cowboy" ? pick([0x7a4a28, 0xe8dcc4, 0x2a2026]) : pick(COLORS) } : {}),
    ...(wheelchair ? { wheelchair: true } : carry ? { carry } : {}),
  };
}
