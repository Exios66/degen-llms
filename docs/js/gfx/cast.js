/**
 * Who everybody is on screen. Pure data: NPC id (or dealer id) → look and idle
 * pose for the shared character rig. `object: true` marks things that talk but
 * are not people; the room dressing provides their model. `who` names the person
 * of docs/assets/people/cast.json who plays the part (else casting.js finds one).
 */
const S = { fair: 0xf2cfae, light: 0xe8bc94, medium: 0xd8a47c, tan: 0xc08a5e, brown: 0x9a6440, deep: 0x74452c };
const H = { black: 0x1c1518, brown: 0x4a2c1c, chestnut: 0x7a4626, blonde: 0xdcb870, red: 0x9c3a22, silver: 0xc2bec4, white: 0xeeeaf0, pink: 0xe07ab0, teal: 0x1f7a80 };
const GOLD = 0xe2ac4a;
const TEAL = 0x2fb6b4;
const WINE = 0x6b1d34;

const p = (outfit, color, skin, hair, hairstyle, extra = {}) => ({
  outfit, color, skin: S[skin], hair: H[hair], hairstyle, dyed: true, ...extra,
});

export const CAST = {
  // Strip and arrivals
  doorman_dante: p("valet", WINE, "brown", "black", "short", { who: "Bellman_02", hat: "pillbox", hatColor: WINE, pose: "wave", height: 1.06, beard: "short" }),
  cab_line_carl: p("tee", 0xd9a13a, "light", "silver", "balding", { who: "Male_Adult_14", hat: "cap", hatColor: 0x2a2a30, beard: "stubble", old: true, belly: true, build: 1.12, pose: "point" }),
  strip_hawker_hal: p("aloha", 0xe0602a, "tan", "brown", "curly", { who: "Aloha_Male_01", glasses: "shades", hat: "visor", hatColor: 0xb3263e, beard: "goatee", pose: "talk" }),
  photographer_pam: p("polo", 0xc9607e, "fair", "red", "ponytail", { who: "Female_Adult_12", carry: "camera", hat: "beanie", hatColor: 0x3a3440 }),
  pyramid_pete: p("concierge", 0x2c2434, "tan", "black", "short", { who: "Business_Male_05", accent: GOLD, beard: "goatee" }),
  strip_vendor_viv: p("aloha", TEAL, "medium", "black", "bun", { who: "Female_Adult_09", hat: "visor", hatColor: 0xf25c8a, pose: "talk" }),
  knight_nate: p("knight", 0xb3263e, "fair", "brown", "swept", { who: "Male_Adult_02", height: 1.05, hat: "helm", hatColor: 0xd2342c, accent: 0xf0e2c0, beard: "handlebar", pose: "guard" }),
  jester_jess: p("jumpsuit", 0xd2452f, "fair", "blonde", "braid", { who: "Female_Adult_04", femme: true, accent: GOLD, hat: "jester", hatColor: 0x3a57b0, pose: "dance" }),
  sphinx_sally: p("gown", 0xe8d9b0, "tan", "black", "bob", { who: "Gown_04", accent: GOLD, hat: "nemes", hatColor: 0x2f6f86 }),
  obelisk_owen: p("server", 0x2c2a34, "brown", "black", "bald", { who: "Dealer_Male_01", accent: GOLD, beard: "full", pose: "serve" }),
  herald_henry: p("valet", 0x2f5ea8, "fair", "blonde", "swept", { who: "Bellman_03", hat: "fedora", hatColor: 0x2f5ea8, accent: GOLD, beard: "moustache", pose: "talk" }),
  mead_maya: p("sundress", 0x7c4a2a, "medium", "red", "braid", { who: "Female_Adult_17", accent: 0xf2e2b8, pose: "serve" }),
  valet_vic: p("valet", 0xb3263e, "tan", "black", "side", { who: "Pilot_Male_01", hat: "cap", hatColor: 0xb3263e, height: 1.02 }),
  keys_desk_arcade: { object: true },
  row_f_coupe: { object: true },
  // Lobby and casino
  chip_chandler: p("tux", 0xf0e6d2, "medium", "chestnut", "curly", { who: "Tuxedo_Male_03", accent: 0xb3263e, beard: "moustache", height: 1.05, pose: "wave" }),
  lobby_statue: { object: true },
  tourist_tina: p("tourist", 0xf25c8a, "fair", "blonde", "bun", { who: "Female_Adult_01", femme: true, glasses: "shades", hat: "sunhat", carry: "camera" }),
  bell_desk_bruno: p("valet", WINE, "tan", "black", "buzz", { who: "Bellman_01", hat: "pillbox", hatColor: WINE, build: 1.12, beard: "moustache" }),
  spinster_sal: p("cocktail", 0x8a4aa0, "fair", "white", "curly", { who: "Business_Female_03", glasses: "clear", accent: 0xf4d8e8, height: 0.92, old: true, glam: true }),
  cashier_carmen: p("dealer", 0x1f5a4a, "medium", "black", "bun", { who: "Dealer_Female_03", accent: GOLD }),
  security_sam: p("security", 0x20222c, "brown", "black", "buzz", { who: "Security_Male_03", height: 1.1, build: 1.16, pose: "guard" }),
  high_limit_host: p("tux", 0x14121c, "light", "silver", "swept", { who: "Tuxedo_Male_04", accent: GOLD, height: 1.05, old: true }),
  shop_clerk: p("concierge", 0x9c3a62, "fair", "chestnut", "wavy", { who: "Female_Adult_14", accent: 0xf4c0d0, femme: true }),
  stickman_stan: p("dealer", WINE, "light", "silver", "side", { who: "Dealer_Male_05", accent: GOLD, pose: "deal", beard: "handlebar", old: true }),
  pavilion_paula: p("polo", 0x2f7d44, "medium", "brown", "ponytail", { who: "Female_Adult_07", hat: "visor", hatColor: 0x2f7d44 }),
  arena_alex: p("concierge", 0x1b2436, "fair", "black", "side", { who: "Business_Male_03", accent: 0xf6f1e8 }),
  slot_tech_tessa: p("polo", 0xd07428, "tan", "black", "ponytail", { who: "Sports_Female_02", hat: "headset", pose: "look_up" }),
  cocktail_cora: p("cocktail", 0xb3263e, "light", "red", "wavy", { who: "Cocktail_02", pose: "serve" }),
  bookie_blake: p("suit", 0x3a3f4e, "fair", "brown", "side", { who: "Business_Male_01", glasses: "clear", accent: 0x4fb06a, pose: "talk" }),
  stable_hand_stu: p("cowboy", 0x5d7a3a, "tan", "chestnut", "curly", { who: "Wood_Male_01", hat: "cowboy", hatColor: 0x7a4a28, beard: "stubble" }),
  salon_pit_boss: p("suit", 0x241a2e, "brown", "silver", "short", { who: "Business_Male_05", accent: GOLD, height: 1.06, pose: "guard" }),
  salon_dealer: p("dealer", 0x1a1626, "fair", "black", "updo", { who: "Dealer_Female_01", accent: GOLD, pose: "deal" }),
  salon_cage: p("dealer", 0x2c3a52, "medium", "silver", "bun", { who: "Dealer_Female_08", glasses: "clear", old: true }),
  whale_whitney: p("gown", 0xc79a3a, "light", "blonde", "updo", { who: "Gown_03", accent: 0xffffff, pose: "drink", glam: true }),
  whale_warren: p("suit", 0xe8dcc4, "fair", "white", "balding", { who: "Male_Adult_05", accent: 0xb3263e, build: 1.2, belly: true, old: true, beard: "full", hat: "cowboy", hatColor: 0xe8dcc4 }),
  host_alexandra: p("gown", 0x4a1860, "medium", "black", "wavy", { who: "Gown_01", accent: GOLD, glam: true }),
  boutique_bianca: p("cocktail", 0x1c1a24, "fair", "black", "bob", { who: "Female_Adult_05", accent: GOLD, glasses: "clear", glam: true }),
  bag_check_bev: p("concierge", 0x3a4a5e, "brown", "black", "afro", { who: "Business_Female_01", femme: true }),
  lottery_lena: p("polo", 0x3f9a58, "medium", "red", "curly", { who: "Female_Adult_02", femme: true }),
  busker_bo: p("biker", 0x7a4a28, "deep", "black", "locs", { who: "Male_Adult_12", hat: "fedora", hatColor: 0x2a2030, pose: "play", beard: "goatee" }),
  badge_barry: p("business", 0x3b6fb0, "fair", "brown", "balding", { who: "Male_Adult_13", glasses: "clear", build: 1.1, belly: true, pose: "talk" }),
  vendor_val: p("suit", 0xd0662e, "tan", "black", "pixie", { who: "Female_Adult_13", femme: true, hat: "headset", accent: 0xffffff }),
  barkeep_betty: p("dealer", 0x7a2a4a, "fair", "red", "bun", { who: "Dealer_Female_09", accent: 0xf25c8a, pose: "serve" }),
  regular_reggie: p("hoodie", 0x4a5a4a, "brown", "silver", "short", { who: "Male_Adult_18", hat: "cap", hatColor: 0x3a4a6a, pose: "drink", beard: "full", old: true }),
  sommelier_sy: p("tux", 0x14121c, "tan", "black", "swept", { who: "Tuxedo_Male_01", accent: WINE, glasses: "clear", pose: "serve", beard: "moustache" }),
  // Hotel
  clerk_carmen: p("concierge", 0x23324a, "medium", "black", "wavy", { who: "Business_Female_04", accent: GOLD, femme: true }),
  concierge_cleo: p("concierge", 0x15606a, "brown", "black", "bun", { who: "Business_Female_01", accent: GOLD }),
  club_hostess_viva: p("gown", 0xe0409a, "light", "black", "long", { who: "Female_Adult_03", accent: 0xffffff, glam: true }),
  club_bottle_blair: p("cocktail", 0x14121c, "medium", "blonde", "long", { who: "Cocktail_01", accent: 0xe0409a, pose: "serve", glam: true }),
  club_security_sasha: p("security", 0x14121c, "deep", "black", "buzz", { who: "Security_Male_03", glasses: "shades", height: 1.12, build: 1.18, pose: "guard" }),
  housekeeper_hana: p("housekeeper", 0x3f6f72, "light", "black", "bun", { who: "Housekeeper_01", carry: "towel" }),
  hotel_room_door: { object: true },
  neighbor_ned: p("robe", 0x8a94a4, "fair", "brown", "balding", { who: "Business_Male_07", glasses: "clear", beard: "stubble" }),
  neighbor_nora: p("sundress", 0xc9607e, "fair", "blonde", "curly", { who: "Sundress_01" }),
  room_console: { object: true },
  minibar: { object: true },
  delano_dana: p("gown", 0xf2ede4, "deep", "black", "braid", { who: "Gown_02", accent: 0xc8c0b4 }),
  spa_attendant_ash: p("chef", 0xe8f0e6, "light", "chestnut", "bun", { who: "Female_Adult_09", accent: 0x8fb89a }),
  // Pool and attractions
  lifeguard_lou: p("lifeguard", 0xd2342c, "tan", "blonde", "swept", { who: "Lifeguard_Male_01", glasses: "shades", hat: "visor", hatColor: 0xd2342c, height: 1.05, pose: "look_up" }),
  shark_reef_guide: p("polo", 0x1b7f8c, "medium", "black", "short", { who: "Male_Adult_09", hat: "bucket", hatColor: 0x1b5a6c, pose: "point" }),
  cabana_curtis: p("aloha", 0xe8a13a, "brown", "black", "locs", { who: "Aloha_Male_03", pose: "serve" }),
  hot_tub_hal: p("swim", 0x2f6fb0, "fair", "silver", "balding", { who: "Male_Adult_14", beard: "full", build: 1.18, old: true, belly: true }),
  beach_dj: p("aloha", 0x7a4ce0, "deep", "black", "swept", { who: "Male_Adult_12", hat: "headset", glasses: "shades", pose: "dance" }),
  rave_dj: p("hoodie", 0xe0409a, "light", "teal", "side", { who: "Male_Adult_10", hat: "headset", glasses: "shades", pose: "dance" }),
  photo_kiosk: { object: true },
  reef_docent: p("polo", 0x1f8a6a, "tan", "brown", "ponytail", { who: "Female_Adult_07" }),
  reef_dj: p("hoodie", 0x2a3a6a, "medium", "pink", "swept", { who: "Male_Adult_20", hat: "headset", pose: "dance" }),
  hob_stage: p("biker", 0x1b1a20, "deep", "black", "bald", { who: "Male_Adult_12", hat: "fedora", hatColor: 0x14121a, glasses: "shades", pose: "play" }),
  hob_bouncer: p("security", 0x1b1a20, "brown", "black", "bald", { who: "Business_Male_05", height: 1.14, build: 1.22, pose: "guard", beard: "full" }),
  hob_headliner: p("biker", 0x3a1028, "light", "pink", "pomp", { who: "Male_Adult_07", glasses: "shades", pose: "drink" }),
  arena_usher: p("valet", 0x2a3a5e, "medium", "silver", "short", { who: "Male_Adult_03", old: true, pose: "point" }),
  merch_marge: p("jersey", 0xb3263e, "fair", "red", "bun", { who: "Female_Adult_09", femme: true, glasses: "clear" }),
  janitor_joe: p("polo", 0x5a6a7a, "brown", "silver", "short", { who: "Gardener_Male_01", hat: "cap", hatColor: 0x4a5a6a, beard: "moustache", old: true, pose: "sweep" }),
  count_room_cal: p("dealer", 0x2a2a34, "fair", "brown", "balding", { who: "Dealer_Male_06", glasses: "clear", accent: 0x4fb06a, hat: "visor", hatColor: 0x2f7d44 }),
  // Met only on the members' phone
  pete_bookie: p("suit", 0x5a4630, "light", "silver", "side", { who: "Male_Adult_05", hat: "fedora", hatColor: 0x3c3226, glasses: "clear", accent: 0xc8483a, build: 1.12, old: true, beard: "moustache", pose: "phone" }),
  attorney_brief: p("suit", 0x24304a, "fair", "white", "swept", { who: "Male_Adult_03", glasses: "clear", accent: 0xb3263e, beard: "short", old: true }),
  rideshare_driver: p("valet", 0x23262e, "brown", "black", "curly", { who: "Male_Adult_04", hat: "cap", hatColor: 0x23262e, accent: 0xe05a9a }),
  // Dealers (zone NPCs resolve to these)
  steve_harvey: p("dealer", 0x8a5a14, "deep", "black", "bald", { who: "Dealer_Male_03", accent: GOLD, beard: true, height: 1.05, pose: "deal" }),
  meryl_screech: p("dealer", 0x1f6a48, "fair", "blonde", "bun", { who: "Dealer_Female_04", accent: GOLD, glasses: "clear", pose: "deal" }),
  judi_bench: p("dealer", 0x1b5a7a, "fair", "white", "pixie", { who: "Business_Female_02", femme: true, old: true, accent: GOLD, pose: "deal" }),
  jennifer_lawless: p("dealer", 0x7a2a6a, "fair", "blonde", "wavy", { who: "Dealer_Female_05", femme: true, accent: 0xffd98a, pose: "deal" }),
  dice_delgado: p("dealer", 0x7a1c2c, "tan", "black", "swept", { who: "Dealer_Male_04", accent: GOLD, beard: true, pose: "deal" }),
  sofia_volume: p("dealer", 0xa02a3a, "tan", "brown", "long", { who: "Dealer_Female_06", accent: GOLD, pose: "deal" }),
  octavia_spectacular: p("dealer", 0xb0602a, "deep", "black", "curly", { who: "Dealer_Female_11", femme: true, accent: GOLD, glasses: "clear", pose: "deal" }),
  nicole_widechart: p("dealer", 0x3a4456, "fair", "red", "updo", { who: "Dealer_Female_07", femme: true, accent: 0xdfe6ee, pose: "deal" }),
};

/** Speaker names in dialogues.json that are not an NPC's own display name. */
const SPEAKER_ALIASES = {
  "Dealer Meryl Screech": "meryl_screech", "Croupier Judi Bench": "judi_bench", "Clerk Carmen": "clerk_carmen",
  Betty: "barkeep_betty", Paula: "pavilion_paula", Tina: "tourist_tina", Sam: "security_sam", Sal: "spinster_sal",
  Blake: "bookie_blake", Alex: "arena_alex", Lou: "lifeguard_lou", Carmen: "cashier_carmen",
  "Front Desk": "clerk_carmen", "Pit Boss": "salon_pit_boss",
};

const slug = (name) => String(name).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

/** Cast entry for a dialogue speaker; null for signs, doors and strangers. */
export function castForSpeaker(speaker) {
  const id = SPEAKER_ALIASES[speaker] ?? slug(speaker ?? "");
  const entry = CAST[id];
  return entry && !entry.object ? entry : null;
}

export function castForNpc(npc, dealer = null) {
  return CAST[dealer?.id] ?? CAST[npc?.id] ?? castForSpeaker(npc?.name) ?? null;
}

/** The look for a table dealer, with a house uniform for anyone uncast. */
export function castDealer(dealer) {
  return CAST[dealer?.id] ?? p("dealer", WINE, "medium", "black", "swept", { accent: GOLD, pose: "deal" });
}
