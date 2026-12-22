/** Casino floor amenities: The Shoppes at Mandalay Place and full-service bars. */

import { applyIntoxicationEffects, ensureIntoxication, recordConsumption } from "./intoxication-effects.js";

export const MALL_NAME = "The Shoppes at Mandalay Place";
export const MALL_TAGLINE =
  "Sky-bridge retail between Mandalay Bay and Luxor. Designer flagships, sport, souvenirs, and beach gear on the casino carpet.";

export const FLAGSHIP_DESIGNER_STORES = [
  {
    id: "gucci_flagship",
    name: "Gucci Flagship",
    tagline: "Las Vegas flagship. Ready-to-wear, handbags, and signature GG.",
    zone: "Flagship Designer Row (Casino Floor)",
    items: [
      { id: "gucci_dionysus", name: "Dionysus Mini Bag", description: "Iconic chain strap. Take a piece of the Strip home.", price: 2850 },
      { id: "gucci_loafers", name: "Horsebit Loafers", description: "Polished leather for the high-limit tables.", price: 890 },
      { id: "gucci_sunglasses", name: "Oversized Sunglasses", description: "Gold-frame aviators for pool-side recovery.", price: 425 },
      { id: "gucci_belt", name: "GG Marmont Belt", description: "Double-G buckle. Cinched for the night.", price: 520 },
      { id: "gucci_slides", name: "Rubber GG Slides", description: "Pool-to-lobby footwear with logo energy.", price: 310 },
      { id: "gucci_scarf", name: "Silk GG Scarf", description: "Pocket square ambitions, scarf reality.", price: 395 },
    ],
  },
  {
    id: "louis_vuitton_flagship",
    name: "Louis Vuitton Flagship",
    tagline: "One of the largest LV boutiques on the Strip.",
    zone: "Flagship Designer Row (Casino Floor)",
    items: [
      { id: "lv_keepall", name: "Keepall Bandoulière 45", description: "Monogram canvas weekender for a lucky streak.", price: 3200 },
      { id: "lv_wallet", name: "Multiple Wallet", description: "Damier Graphite. Chips slide in easy.", price: 650 },
      { id: "lv_key_pouch", name: "Key Pouch", description: "Compact essentials for the casino floor.", price: 395 },
      { id: "lv_cap", name: "Monogram Cap", description: "Logo brim for the valet line.", price: 520 },
      { id: "lv_trainers", name: "Trainer Sneaker", description: "Damier accents. Walk of fame adjacent.", price: 1180 },
      { id: "lv_trunk_charm", name: "Mini Trunk Charm", description: "Bag charm that costs more than a buffet.", price: 740 },
    ],
  },
  {
    id: "prada_flagship",
    name: "Prada Flagship",
    tagline: "Minimalist luxury on the casino carpet.",
    zone: "Flagship Designer Row (Casino Floor)",
    items: [
      { id: "prada_re_nylon", name: "Re-Nylon Backpack", description: "Lightweight carry for a day at the tables.", price: 1950 },
      { id: "prada_saffiano", name: "Saffiano Card Case", description: "Crosshatch leather card holder.", price: 375 },
      { id: "prada_sunglasses", name: "Symbole Sunglasses", description: "Angular frames. Paparazzi optional.", price: 520 },
      { id: "prada_loafer", name: "Brushed Leather Loafer", description: "Quiet wealth for the salon rope.", price: 890 },
      { id: "prada_bucket", name: "Re-Edition Bucket Bag", description: "Nylon classic revived for the sky bridge.", price: 1450 },
      { id: "prada_tee", name: "Logo Triangle Tee", description: "Understated flex under a blazer.", price: 620 },
    ],
  },
  {
    id: "tom_ford_flagship",
    name: "Tom Ford Flagship",
    tagline: "Tailored glamour steps from the slot bank.",
    zone: "Flagship Designer Row (Casino Floor)",
    items: [
      { id: "tf_suit", name: "O'Connor Suit", description: "Peak lapel. Boardroom to baccarat.", price: 4200 },
      { id: "tf_oud", name: "Oud Wood Eau de Parfum", description: "Signature scent for a night on the floor.", price: 295 },
      { id: "tf_sunglasses", name: "Whitman Sunglasses", description: "Bold acetate frames.", price: 485 },
      { id: "tf_loafer", name: "Shannon Loafer", description: "Patent shine that survives carpet static.", price: 990 },
      { id: "tf_tie", name: "Silk Evening Tie", description: "Narrow cut for high-limit lighting.", price: 225 },
      { id: "tf_clutch", name: "Leather Evening Clutch", description: "Just enough room for ID and a marker.", price: 1850 },
    ],
  },
  {
    id: "rolex_boutique",
    name: "Rolex Boutique",
    tagline: "Swiss precision under Mandalay gold. Green seal, quiet flex.",
    zone: "Flagship Designer Row (Casino Floor)",
    items: [
      { id: "rolex_submariner", name: "Oyster Perpetual Submariner", description: "Dive watch energy for dry land whales.", price: 12500 },
      { id: "rolex_datejust", name: "Datejust 36", description: "Fluted bezel. The classic comps conversation starter.", price: 9800 },
      { id: "rolex_oyster_bracelet", name: "Oyster Bracelet Polish", description: "Service kit souvenir. Still expensive.", price: 450 },
      { id: "rolex_travel_pouch", name: "Green Leather Watch Pouch", description: "Protect the flex between properties.", price: 320 },
      { id: "rolex_cap", name: "Boutique Cap", description: "Green crown. Understated until it isn't.", price: 85 },
    ],
  },
  {
    id: "tiffany_co",
    name: "Tiffany & Co.",
    tagline: "Robin's-egg blue on the casino carpet.",
    zone: "Flagship Designer Row (Casino Floor)",
    items: [
      { id: "tiffany_bracelets", name: "T Wire Bracelet", description: "Gold wire. Subtle marker for a good night.", price: 1450 },
      { id: "tiffany_key", name: "Keys Pendant", description: "Little key, big implication.", price: 875 },
      { id: "tiffany_sunglasses", name: "TF Soft Square Sunglasses", description: "Blue-case energy without the proposal.", price: 420 },
      { id: "tiffany_bone_china", name: "Tiffany Blue Espresso Cup", description: "For suite coffee that judges you.", price: 195 },
      { id: "tiffany_scarf", name: "Silk Color Block Scarf", description: "Pocket of sky on your neck.", price: 350 },
    ],
  },
];

export const MANDALAY_PLACE_STORES = [
  {
    id: "lik_fine_art",
    name: "LIK Fine Art",
    tagline: "Award-winning photography. Vegas skylines and desert light.",
    zone: "Mandalay Place Sky Bridge",
    items: [
      { id: "lik_vegas_skyline", name: "Vegas Skyline Print", description: "Limited edition. Mandalay gold hour.", price: 450 },
      { id: "lik_desert_moon", name: "Desert Moon", description: "Mojave nightscape on archival paper.", price: 680 },
      { id: "lik_neon_noir", name: "Neon Noir Series", description: "Three-print set. Pink, cyan, gold.", price: 920 },
      { id: "lik_wave_pool", name: "Wave Pool Study", description: "Turquoise chaos framed for the suite.", price: 540 },
    ],
  },
  {
    id: "lush",
    name: "LUSH Fresh Handmade Cosmetics",
    tagline: "Self-appointed purveyor of bath bombs and spa recovery.",
    zone: "Mandalay Place Sky Bridge",
    items: [
      { id: "lush_bath_bomb", name: "Intergalactic Bath Bomb", description: "Post-floor soak essential.", price: 12 },
      { id: "lush_mist", name: "Sleepy Body Spray", description: "Lavender wind-down after a long session.", price: 28 },
      { id: "lush_scrub", name: "Ocean Salt Scrub", description: "Exfoliate the cigarette patio shame.", price: 22 },
      { id: "lush_mask", name: "Catastrophe Cosmetic Mask", description: "Blue clay for red-eye recovery.", price: 18 },
      { id: "lush_soap", name: "Honey I Washed the Kids", description: "Solid soap. Novelty, still works.", price: 14 },
    ],
  },
  {
    id: "ron_jon",
    name: "Ron Jon Surf Shop",
    tagline: "Beach gear for the 11-acre pool complex.",
    zone: "Mandalay Place Sky Bridge",
    items: [
      { id: "ron_jon_rashguard", name: "Mandalay Rash Guard", description: "Sun-safe for the wave pool.", price: 55 },
      { id: "ron_jon_towel", name: "Strip Logo Beach Towel", description: "Claim your cabana in style.", price: 38 },
      { id: "ron_jon_boardshorts", name: "Palm Boardshorts", description: "Quick-dry for lazy river circuits.", price: 64 },
      { id: "ron_jon_hat", name: "Snapback Surf Cap", description: "Shade for the daybeds.", price: 32 },
      { id: "ron_jon_cooler", name: "Soft-Sided Cooler", description: "Smuggle waters. Not contraband.", price: 48 },
    ],
  },
  {
    id: "flip_flop_shops",
    name: "Flip Flop Shops",
    tagline: "Sandals for the pool deck. Steps from Big Chill.",
    zone: "Mandalay Place Sky Bridge",
    items: [
      { id: "ff_reefs", name: "Reef Fanning Sandals", description: "Bottle opener sole. Pool bar approved.", price: 65 },
      { id: "ff_havaianas", name: "Havaianas Slim", description: "Brazilian classic in Mandalay teal.", price: 32 },
      { id: "ff_olukai", name: "OluKai Ohana", description: "Beach-to-lobby comfort.", price: 85 },
      { id: "ff_socks", name: "No-Show Resort Socks", description: "Because blisters ruin hot streaks.", price: 16 },
    ],
  },
  {
    id: "beauty_avenue",
    name: "Beauty Avenue",
    tagline: "Resort glam. Fragrance, skincare, and Vegas exclusives.",
    zone: "Mandalay Place Sky Bridge",
    items: [
      { id: "ba_vegas_gloss", name: "Vegas Lights Lip Gloss", description: "Shimmer finish for the casino glow.", price: 24 },
      { id: "ba_spa_kit", name: "Pool Recovery Kit", description: "Sunscreen, aloe, and cooling mist.", price: 48 },
      { id: "ba_bronzer", name: "Desert Bronze Compact", description: "Contour like you mean it.", price: 36 },
      { id: "ba_perfume", name: "Mandalay Gold Eau Fraiche", description: "Citrus, amber, faint cigarette nostalgia.", price: 72 },
      { id: "ba_lash", name: "Showgirl Lash Kit", description: "Dramatic without the feathers.", price: 42 },
    ],
  },
  {
    id: "guinness_store",
    name: "GUINNESS Store",
    tagline: "Everything for celebrating Ireland's signature stout.",
    zone: "Mandalay Place Sky Bridge",
    items: [
      { id: "guinness_pint_glass", name: "Official Pint Glass Set", description: "Pair for Ri Ra nightcap.", price: 35 },
      { id: "guinness_hat", name: "Embroidered Cap", description: "Souvenir from the sky bridge.", price: 28 },
      { id: "guinness_tee", name: "Harp Logo Tee", description: "Black tee, white harp, zero regrets.", price: 32 },
      { id: "guinness_coaster", name: "Slate Coaster Set", description: "Four coasters. Protect the suite glass.", price: 22 },
    ],
  },
  {
    id: "nike_mandalay",
    name: "Nike Store",
    tagline: "Sport style for casino athletes and pool sprinters.",
    zone: "Mandalay Place Sky Bridge",
    items: [
      { id: "nike_pegasus", name: "Air Zoom Pegasus", description: "Walk of shame, but cushioned.", price: 140 },
      { id: "nike_dri_fit", name: "Dri-FIT Resort Tee", description: "Wicks regret and chlorine.", price: 45 },
      { id: "nike_shorts", name: "Flex Stride Shorts", description: "Gym-to-buffet ready.", price: 55 },
      { id: "nike_duffel", name: "Brasilia Duffel", description: "Stuff the shopping bag into a bag.", price: 40 },
      { id: "nike_socks", name: "Everyday Cushion Socks (3-pack)", description: "Support for marathon sessions.", price: 22 },
    ],
  },
  {
    id: "house_of_blues_store",
    name: "House of Blues Store",
    tagline: "Merch from the joint next door. Blues, tees, and tour posters.",
    zone: "Mandalay Place Sky Bridge",
    items: [
      { id: "hob_tee", name: "Guitar Skeleton Tee", description: "Classic HOB art on soft cotton.", price: 38 },
      { id: "hob_poster", name: "Mandalay Live Poster", description: "Tonight's energy, framed later.", price: 45 },
      { id: "hob_hat", name: "Trucker Cap", description: "Mesh back for the pit.", price: 28 },
      { id: "hob_pint", name: "HOB Pint Glass", description: "For Rhythm & Riffs encore drinks.", price: 18 },
      { id: "hob_hoodie", name: "Tour Hoodie", description: "AC is aggressive in the casino.", price: 72 },
    ],
  },
  {
    id: "surf_city",
    name: "Surf City Squeeze / Beach Essentials",
    tagline: "Smoothies upstairs, SPF and floaties downstairs.",
    zone: "Mandalay Place Sky Bridge",
    items: [
      { id: "surf_float", name: "Inflatable Cabana Lounger", description: "Claim water real estate.", price: 45 },
      { id: "surf_spf", name: "SPF 50 Resort Stick", description: "Nose and ears. Don't fry.", price: 18 },
      { id: "surf_goggles", name: "Wave Pool Goggles", description: "See the foam coming.", price: 24 },
      { id: "surf_bottle", name: "Insulated Squeeze Bottle", description: "Hydrate between bets.", price: 28 },
    ],
  },
  {
    id: "mandalay_souvenirs",
    name: "Mandalay Bay Essentials",
    tagline: "Official resort souvenirs. Gold, waves, and shark-adjacent merch.",
    zone: "Mandalay Place Sky Bridge",
    items: [
      { id: "mb_mug", name: "Gold Wave Mug", description: "Coffee that remembers the night before.", price: 22 },
      { id: "mb_keychain", name: "Shark Reef Keychain", description: "Cute. Slightly menacing.", price: 14 },
      { id: "mb_hoodie", name: "Resort Crest Hoodie", description: "Warmth for the 2 a.m. walk.", price: 68 },
      { id: "mb_deck", name: "Mandalay Playing Cards", description: "House-branded deck for the room.", price: 16 },
      { id: "mb_tote", name: "Canvas Resort Tote", description: "Carry The Shoppes home.", price: 32 },
      { id: "mb_magnet", name: "Skyline Magnet Set", description: "Fridge trophies.", price: 12 },
    ],
  },
];

export const ALL_SHOP_STORES = [...FLAGSHIP_DESIGNER_STORES, ...MANDALAY_PLACE_STORES];

export const CASINO_BARS = [
  {
    id: "eyecandy",
    name: "Eyecandy Sound Lounge",
    location: "Heart of the Mandalay Bay casino floor",
    vibe: "Casual social scene with live music and a dance floor surrounded by casino energy.",
    drinks: [
      { id: "eyecandy_mandalay_mule", name: "Mandalay Mule", description: "House ginger beer, vodka, lime. Floor favorite.", price: 18 },
      { id: "eyecandy_sound_check", name: "Sound Check", description: "Passion fruit, rum, sparkling wine.", price: 22 },
      { id: "eyecandy_neon_fizz", name: "Neon Fizz", description: "Blue curaçao, lemon, prosecco. Dance-floor fuel.", price: 16 },
      { id: "eyecandy_top_shelf", name: "Top Shelf Old Fashioned", description: "Bourbon, bitters, orange peel.", price: 24 },
    ],
  },
  {
    id: "big_chill",
    name: "Big Chill",
    location: "Casino floor near The Shoppes at Mandalay Place entrance",
    vibe: "Frozen drinks in souvenir cups. Refills at special pricing after shopping.",
    drinks: [
      { id: "big_chill_frozen_marg", name: "Frozen Margarita (Souvenir Cup)", description: "Classic lime. Keepsake cup included.", price: 16 },
      { id: "big_chill_daquiri", name: "Strawberry Daiquiri (Souvenir Cup)", description: "Blended berries. Pool-bound.", price: 16 },
      { id: "big_chill_refill", name: "Souvenir Cup Refill", description: "Bring your Big Chill cup back for less.", price: 10 },
      { id: "big_chill_mojito", name: "Frozen Mojito", description: "Mint, rum, crushed ice. Sky-bridge cooldown.", price: 18 },
    ],
  },
  {
    id: "rhythm_riiffs",
    name: "Rhythm & Riffs Lounge",
    location: "Center of the action-packed casino floor",
    vibe: "Lounge seating, live music, and game-day energy. Signature cocktails and spirits.",
    drinks: [
      { id: "rr_southern_lemonade", name: "Southern Lemonade", description: "Bourbon, lemonade, mint. House of Blues spirit.", price: 20 },
      { id: "rr_kentucky_cooler", name: "Kentucky Cooler", description: "Whiskey, ginger ale, cherry.", price: 19 },
      { id: "rr_dove_margarita", name: "Dove Margarita", description: "Reposado, agave, lime. B Side classic.", price: 21 },
      { id: "rr_craft_beer", name: "Craft Beer Flight", description: "Three rotating taps. Game on.", price: 15 },
    ],
  },
];

export const SHOP_ITEMS_BY_ID = Object.fromEntries(
  ALL_SHOP_STORES.flatMap((s) => s.items.map((i) => [i.id, i])),
);

const BAR_DRINKS_BY_ID = Object.fromEntries(
  CASINO_BARS.flatMap((b) => b.drinks.map((d) => [d.id, d])),
);

/**
 * What each item is and does once it is yours:
 * [drawing, main colour, trim colour, place, perk or use].
 * A place is a slot you wear it in, "room" to put it on show upstairs, or
 * "use" for something that is gone once you use it.
 */
export const ITEM_DETAILS = {
  gucci_dionysus: ["handbag", "#7a2e2a", "#e2ac4a", "bag", ["shops", 5]],
  gucci_loafers: ["loafer", "#4a2a1c", "#e2ac4a", "shoes", ["rebate", 1]],
  gucci_sunglasses: ["shades", "#3b2a1a", "#e2ac4a", "eyes", ["spa", 5]],
  gucci_belt: ["belt", "#2a2024", "#e2ac4a", "pocket", ["service", 5]],
  gucci_slides: ["slides", "#1f6b4a", "#b3263e", "shoes", ["spa", 5]],
  gucci_scarf: ["scarf", "#b3263e", "#1f6b4a", "neck", ["limo", 5]],
  lv_keepall: ["duffel", "#7a5230", "#e2ac4a", "bag", ["fee", 10]],
  lv_wallet: ["wallet", "#4a4340", "#8a8078", "pocket", ["minibar", 10]],
  lv_key_pouch: ["pouch", "#7a5230", "#e2ac4a", "pocket", ["limo", 5]],
  lv_cap: ["cap", "#5a3a24", "#e2ac4a", "head", ["service", 5]],
  lv_trainers: ["trainer", "#e8e0d2", "#7a5230", "shoes", ["limo", 10]],
  lv_trunk_charm: ["charm", "#7a5230", "#e2ac4a", "pocket", ["shops", 2]],
  prada_re_nylon: ["backpack", "#23202c", "#c9c2b8", "bag", ["service", 10]],
  prada_saffiano: ["wallet", "#23202c", "#c9c2b8", "pocket", ["rebate", 1]],
  prada_sunglasses: ["shades", "#1c1822", "#c9c2b8", "eyes", ["limo", 5]],
  prada_loafer: ["loafer", "#1c1822", "#c9c2b8", "shoes", ["rebate", 1]],
  prada_bucket: ["handbag", "#2c3a4a", "#c9c2b8", "bag", ["shops", 5]],
  prada_tee: ["tee", "#f1ebe0", "#23202c", "outfit", ["service", 5], "navy"],
  tf_suit: ["suit", "#23263a", "#f1ebe0", "outfit", ["rebate", 3], "tuxedo"],
  tf_oud: ["scent", "#4a2f1c", "#e2ac4a", "use", ["glowing"]],
  tf_sunglasses: ["shades", "#2a1a12", "#a06e23", "eyes", ["rebate", 1]],
  tf_loafer: ["loafer", "#16121c", "#e2ac4a", "shoes", ["rebate", 2]],
  tf_tie: ["tie", "#5a1a2a", "#e2ac4a", "neck", ["rebate", 1]],
  tf_clutch: ["clutch", "#2a1a24", "#e2ac4a", "bag", ["rebate", 2]],
  rolex_submariner: ["watch", "#8b929c", "#1f6f4a", "wrist", ["fee", 25]],
  rolex_datejust: ["watch", "#c9a45a", "#1f3a66", "wrist", ["rebate", 3]],
  rolex_oyster_bracelet: ["polish", "#1f6f4a", "#e2ac4a", "room", ["minibar", 5]],
  rolex_travel_pouch: ["pouch", "#1f6f4a", "#e2ac4a", "pocket", ["limo", 5]],
  rolex_cap: ["cap", "#1f6f4a", "#e2ac4a", "head", ["spa", 5]],
  tiffany_bracelets: ["bracelet", "#e2ac4a", "#81d8d0", "wrist", ["spa", 10]],
  tiffany_key: ["pendant", "#c9d4da", "#81d8d0", "neck", ["shops", 3]],
  tiffany_sunglasses: ["shades", "#2c6f74", "#81d8d0", "eyes", ["service", 5]],
  tiffany_bone_china: ["cup", "#81d8d0", "#ffffff", "room", ["service", 10]],
  tiffany_scarf: ["scarf", "#81d8d0", "#f1ebe0", "neck", ["spa", 5]],
  lik_vegas_skyline: ["print", "#e2864a", "#2d1b3d", "room", ["fee", 5]],
  lik_desert_moon: ["print", "#2a3a66", "#f1e2b8", "room", ["fee", 5]],
  lik_neon_noir: ["print", "#f7669a", "#16121c", "room", ["fee", 10]],
  lik_wave_pool: ["print", "#34c3bf", "#f1ebe0", "room", ["fee", 5]],
  lush_bath_bomb: ["bathbomb", "#5a4ac8", "#f7669a", "use", ["sober", 10]],
  lush_mist: ["spray", "#8a6ac8", "#e8e0f2", "use", ["rested"]],
  lush_scrub: ["jar", "#4ab0c8", "#f1ebe0", "use", ["glowing"]],
  lush_mask: ["jar", "#3a5ac8", "#23202c", "use", ["sober", 6]],
  lush_soap: ["soap", "#e2ac4a", "#fff0cd", "use", ["sober", 3]],
  ron_jon_rashguard: ["rashguard", "#1f8a8a", "#ffd98a", "outfit", ["spa", 5], "teal"],
  ron_jon_towel: ["towel", "#ff7a5c", "#fff0cd", "room", ["spa", 5]],
  ron_jon_boardshorts: ["shorts", "#ff7a5c", "#1f8a8a", "outfit", ["spa", 5], "coral"],
  ron_jon_hat: ["cap", "#1f8a8a", "#ff7a5c", "head", ["limo", 5]],
  ron_jon_cooler: ["cooler", "#3a7ac8", "#f1ebe0", "bag", ["minibar", 15]],
  ff_reefs: ["sandal", "#5a4030", "#1f8a8a", "shoes", ["minibar", 5]],
  ff_havaianas: ["sandal", "#1f8a8a", "#ffd98a", "shoes", ["spa", 5]],
  ff_olukai: ["sandal", "#7a5230", "#f1ebe0", "shoes", ["service", 5]],
  ff_socks: ["socks", "#f1ebe0", "#34c3bf", "pocket", ["spa", 2]],
  ba_vegas_gloss: ["lipstick", "#f7669a", "#e2ac4a", "use", ["glowing"]],
  ba_spa_kit: ["kit", "#34c3bf", "#fff0cd", "use", ["sober", 8]],
  ba_bronzer: ["compact", "#c98d62", "#e2ac4a", "use", ["glowing"]],
  ba_perfume: ["scent", "#e2ac4a", "#fff0cd", "use", ["glowing"]],
  ba_lash: ["compact", "#23202c", "#f7669a", "use", ["glowing"]],
  guinness_pint_glass: ["pint", "#2a1a12", "#f1e2b8", "room", ["minibar", 5]],
  guinness_hat: ["cap", "#23202c", "#e2ac4a", "head", ["minibar", 5]],
  guinness_tee: ["tee", "#23202c", "#f1e2b8", "outfit", ["minibar", 10], "green"],
  guinness_coaster: ["coaster", "#4a4a54", "#e2ac4a", "room", ["minibar", 5]],
  nike_pegasus: ["trainer", "#e2574a", "#ffffff", "shoes", ["limo", 5]],
  nike_dri_fit: ["tee", "#2c5aa0", "#ffffff", "outfit", ["spa", 5], "navy"],
  nike_shorts: ["shorts", "#2a2a34", "#e2574a", "outfit", ["limo", 5], "crimson"],
  nike_duffel: ["duffel", "#2a2a34", "#e2574a", "bag", ["service", 5]],
  nike_socks: ["socks", "#ffffff", "#e2574a", "pocket", ["limo", 2]],
  hob_tee: ["tee", "#3a2a5a", "#ffd98a", "outfit", ["service", 5], "purple"],
  hob_poster: ["print", "#3a4ac8", "#ffd98a", "room", ["service", 5]],
  hob_hat: ["cap", "#3a4ac8", "#f1ebe0", "head", ["limo", 5]],
  hob_pint: ["pint", "#c98a2a", "#fff0cd", "room", ["minibar", 5]],
  hob_hoodie: ["hoodie", "#7a2236", "#ffd98a", "outfit", ["service", 5], "crimson"],
  surf_float: ["float", "#f7669a", "#ffd98a", "room", ["spa", 5]],
  surf_spf: ["spray", "#ffb84a", "#ffffff", "use", ["sober", 2]],
  surf_goggles: ["goggles", "#3a7ac8", "#ffd98a", "eyes", ["spa", 5]],
  surf_bottle: ["bottle", "#34c3bf", "#ffffff", "pocket", ["minibar", 5]],
  mb_mug: ["mug", "#e2ac4a", "#2d1b3d", "room", ["service", 5]],
  mb_keychain: ["keychain", "#5a7a8a", "#e2ac4a", "pocket", ["limo", 3]],
  mb_hoodie: ["hoodie", "#a06e23", "#fff0cd", "outfit", ["fee", 5], "gold"],
  mb_deck: ["cards", "#7a2236", "#ffd98a", "room", ["fee", 2]],
  mb_tote: ["tote", "#f1e2b8", "#a06e23", "bag", ["shops", 3]],
  mb_magnet: ["magnet", "#f7669a", "#34c3bf", "room", ["fee", 2]],
};

export const WEAR_SLOTS = [
  ["outfit", "Outfit"], ["head", "Hat"], ["eyes", "Eyewear"], ["neck", "Neck"],
  ["wrist", "Wrist"], ["bag", "Bag"], ["pocket", "Pocket"], ["shoes", "Shoes"],
];

/** How many pieces can be on show in the room at once. */
export const ROOM_DISPLAY_MAX = 3;
/** Percentage perks from everything worn and on show stop adding up here. */
export const PERK_CAP = 25;
export const RESALE_RATE = 0.5;
export const SET_BONUS_RATE = 0.1;
export const GLOWING_SHOP_DISCOUNT = 10;

const PERK_TEXT = {
  shops: (n) => `${n}% off in the shops`,
  spa: (n) => `${n}% off at the spa`,
  service: (n) => `${n}% off room service`,
  minibar: (n) => `${n}% off the minibar`,
  limo: (n) => `${n}% off Strip rides`,
  fee: (n) => `$${n} off the nightly resort fee`,
  rebate: (n) => `+${n}% stay bonus at checkout`,
};

const USE_TEXT = {
  sober: (n) => `Clears your head by ${n} points`,
  rested: () => "Leaves you rested until dawn",
  glowing: () => "Leaves you glowing until dawn",
};

export const MOODS = {
  rested: { id: "rested", label: "Rested", text: "Tonight's resort fee is waived, and you will not sleep through a wake-up call." },
  glowing: { id: "glowing", label: "Glowing", text: `${GLOWING_SHOP_DISCOUNT}% off in the shops until dawn.` },
};

/** An item with everything a shelf needs to know about it. */
export function itemDetails(itemId) {
  const item = SHOP_ITEMS_BY_ID[itemId];
  const [art, color, trim, slot, effect, look = null] = ITEM_DETAILS[itemId];
  const words = slot === "use" ? USE_TEXT : PERK_TEXT;
  return { ...item, art, color, trim, slot, effect, look, perkText: words[effect[0]](effect[1]) };
}

export function defaultAmenitiesState() {
  return {
    purchasedItems: [],
    barOrders: [],
    /** Item worn in each slot. */
    worn: {},
    /** Items on show in the hotel room. */
    display: [],
    /** Items used up; they can be bought again. */
    used: [],
    /** Stores whose full set has paid its bonus. */
    sets: [],
    /** Mood id to the last resort day it covers. */
    moods: {},
    /** What the guest wore before the shops dressed them. */
    ownOutfit: null,
    spa: { visits: 0, stamps: 0, vouchers: 0, teaDay: null, tried: [], last: null },
    /** Completion percentages whose reward has been collected. */
    completionClaims: [],
  };
}

export function ensureAmenities(session) {
  const defaults = defaultAmenitiesState();
  session.amenities ??= defaults;
  for (const key of Object.keys(defaults)) session.amenities[key] ??= defaults[key];
  return session.amenities;
}

export function attachAmenitiesToSession(session, data = {}) {
  const raw = data.amenities ?? {};
  session.amenities = {
    ...defaultAmenitiesState(),
    ...raw,
    purchasedItems: [...(raw.purchasedItems ?? raw.purchased_items ?? [])],
    barOrders: [...(raw.barOrders ?? raw.bar_orders ?? [])],
  };
  return session.amenities;
}

const resortDay = (session) => session.worldCycle?.processedDay ?? 0;

export function hasMood(session, moodId) {
  const until = session.amenities?.moods?.[moodId];
  return until != null && resortDay(session) <= until;
}

export function setMood(session, moodId) {
  ensureAmenities(session).moods[moodId] = resortDay(session);
}

export function activeMoods(session) {
  return Object.values(MOODS).filter((mood) => hasMood(session, mood.id));
}

/** Take the edge off. @returns {number} points actually removed */
export function soberUp(session, points) {
  const state = ensureIntoxication(session);
  const removed = Math.min(state.level, points);
  if (removed <= 0) return 0;
  state.level -= removed;
  applyIntoxicationEffects(session);
  return removed;
}

/** Sum of one perk over everything worn and on show. */
export function perkTotal(session, kind) {
  const amenities = session.amenities;
  if (!amenities) return 0;
  const total = [...Object.values(amenities.worn ?? {}), ...(amenities.display ?? [])]
    .map((id) => ITEM_DETAILS[id]?.[4])
    .filter((effect) => effect?.[0] === kind)
    .reduce((sum, [, amount]) => sum + amount, 0);
  return kind === "fee" ? total : Math.min(PERK_CAP, total);
}

/** A price after the guest's perks, never below one chip. */
export function perkPrice(session, kind, price) {
  return Math.max(1, Math.round((price * (100 - perkTotal(session, kind))) / 100));
}

/** What comes off tonight's resort fee. */
export function nightlyFeeCredit(session) {
  return hasMood(session, "rested") ? Infinity : perkTotal(session, "fee");
}

export function shopDiscount(session) {
  return perkTotal(session, "shops") + (hasMood(session, "glowing") ? GLOWING_SHOP_DISCOUNT : 0);
}

export function shopPrice(session, itemId) {
  return Math.max(1, Math.round((SHOP_ITEMS_BY_ID[itemId].price * (100 - shopDiscount(session))) / 100));
}

/** Owning everything in a store pays back a tenth of its list price, once. */
export function storeSet(session, storeId) {
  const store = getStoreById(storeId);
  const { purchasedItems, sets } = ensureAmenities(session);
  return {
    owned: store.items.filter((item) => purchasedItems.includes(item.id)).length,
    total: store.items.length,
    bonus: Math.round(store.items.reduce((sum, item) => sum + item.price, 0) * SET_BONUS_RATE),
    paid: sets.includes(storeId),
  };
}

export function purchaseShopItem(session, itemId) {
  const item = SHOP_ITEMS_BY_ID[itemId];
  if (!item) return { ok: false, message: "Unknown item." };
  const amenities = ensureAmenities(session);
  const refill = amenities.used.includes(itemId);
  if (amenities.purchasedItems.includes(itemId) && !refill) {
    return { ok: false, message: `You already own the ${item.name}.` };
  }
  const price = shopPrice(session, itemId);
  if (!session.wallet.debit(price, "shopping", `${item.name}, The Shoppes`)) {
    return { ok: false, message: `The ${item.name} is $${price.toLocaleString("en-US")}. You do not have the chips.` };
  }
  if (refill) amenities.used = amenities.used.filter((id) => id !== itemId);
  else amenities.purchasedItems.push(itemId);
  session.recordVisit("shopping");
  const store = storeForItem(itemId);
  const set = storeSet(session, store.id);
  let setBonus = 0;
  if (set.owned === set.total && !set.paid) {
    amenities.sets.push(store.id);
    setBonus = set.bonus;
    session.wallet.credit(setBonus, "shopping", `Full set at ${store.name}`, "comp");
  }
  return {
    ok: true,
    price,
    setBonus,
    message: `${item.name} is yours for $${price.toLocaleString("en-US")}.${setBonus ? ` That completes the ${store.name} set: $${setBonus.toLocaleString("en-US")} back.` : ""}`,
  };
}

export const resaleValue = (itemId) => Math.floor(SHOP_ITEMS_BY_ID[itemId].price * RESALE_RATE);

const ownsUnused = (amenities, itemId) => amenities.purchasedItems.includes(itemId) && !amenities.used.includes(itemId);

/** Hand something back for half its list price. */
export function sellShopItem(session, itemId) {
  const amenities = ensureAmenities(session);
  if (!SHOP_ITEMS_BY_ID[itemId] || !ownsUnused(amenities, itemId)) return { ok: false, message: "That is not in your bag." };
  putAway(session, itemId);
  amenities.purchasedItems = amenities.purchasedItems.filter((id) => id !== itemId);
  const value = resaleValue(itemId);
  session.wallet.credit(value, "shopping", `${SHOP_ITEMS_BY_ID[itemId].name}, returned`, "refund");
  return { ok: true, value, message: `Sold the ${SHOP_ITEMS_BY_ID[itemId].name} back for $${value.toLocaleString("en-US")}.` };
}

/** Wear it, show it in the room, or take it off again. */
export function toggleItem(session, itemId) {
  const amenities = ensureAmenities(session);
  const slot = ITEM_DETAILS[itemId]?.[3];
  if (!slot || slot === "use" || !ownsUnused(amenities, itemId)) return { ok: false, message: "That is not in your bag." };
  const { name } = SHOP_ITEMS_BY_ID[itemId];
  if (isInUse(session, itemId)) {
    putAway(session, itemId);
    return { ok: true, on: false, message: `${name}: put away.` };
  }
  if (slot === "room") {
    if (amenities.display.length >= ROOM_DISPLAY_MAX) return { ok: false, message: `Your room shows ${ROOM_DISPLAY_MAX} pieces at a time. Put one away first.` };
    amenities.display.push(itemId);
    return { ok: true, on: true, message: `${name}: now on show in your room.` };
  }
  amenities.worn[slot] = itemId;
  if (slot === "outfit") dressAvatar(session, ITEM_DETAILS[itemId][5]);
  return { ok: true, on: true, message: `You are wearing the ${name}.` };
}

export function isInUse(session, itemId) {
  const amenities = ensureAmenities(session);
  return amenities.display.includes(itemId) || Object.values(amenities.worn).includes(itemId);
}

function putAway(session, itemId) {
  const amenities = ensureAmenities(session);
  amenities.display = amenities.display.filter((id) => id !== itemId);
  for (const [slot, id] of Object.entries(amenities.worn)) {
    if (id !== itemId) continue;
    delete amenities.worn[slot];
    if (slot === "outfit") dressAvatar(session, null);
  }
}

/** Outfits from the shops change what the guest wears on the resort walk. */
function dressAvatar(session, outfit) {
  const appearance = session.ensureRpgState?.().appearance;
  if (!appearance) return;
  const amenities = ensureAmenities(session);
  amenities.ownOutfit ??= appearance.outfit;
  appearance.outfit = outfit ?? amenities.ownOutfit;
  if (!outfit) amenities.ownOutfit = null;
}

/** Use up a bath bomb, a perfume, a face mask. */
export function useShopItem(session, itemId) {
  const amenities = ensureAmenities(session);
  const [, , , slot, effect] = ITEM_DETAILS[itemId] ?? [];
  if (slot !== "use" || !ownsUnused(amenities, itemId)) return { ok: false, message: "That is not in your bag." };
  amenities.used.push(itemId);
  const { name } = SHOP_ITEMS_BY_ID[itemId];
  if (effect[0] === "sober") {
    const removed = soberUp(session, effect[1]);
    return { ok: true, message: removed ? `${name}: your head clears a little.` : `${name}: pleasant, though you were already clear-headed.` };
  }
  setMood(session, effect[0]);
  return { ok: true, message: `${name}: you feel ${MOODS[effect[0]].label.toLowerCase()}. ${MOODS[effect[0]].text}` };
}

export function orderBarDrink(session, drinkId) {
  const drink = BAR_DRINKS_BY_ID[drinkId];
  if (!drink) return { ok: false, message: "Unknown drink." };
  const bar = CASINO_BARS.find((b) => b.drinks.some((d) => d.id === drinkId));
  if (!session.wallet.debit(drink.price, "bar", `${drink.name} @ ${bar.name}`)) {
    return { ok: false, message: `Insufficient chips: ${drink.name} is $${drink.price.toLocaleString()}.` };
  }
  const amenities = ensureAmenities(session);
  amenities.barOrders.push(drinkId);
  session.recordVisit("bar");
  recordConsumption(session, drinkId, { source: "bar" });
  return {
    ok: true,
    message: `${drink.name} served at ${bar.name}: $${drink.price.toLocaleString()}. Balance: $${session.wallet.balance.toLocaleString()}.`,
  };
}

export function storeForItem(itemId) {
  return ALL_SHOP_STORES.find((s) => s.items.some((i) => i.id === itemId)) ?? null;
}

export function listPurchasedItems(session) {
  const amenities = ensureAmenities(session);
  return amenities.purchasedItems
    .map((id) => {
      const item = SHOP_ITEMS_BY_ID[id];
      const store = storeForItem(id);
      return item && store ? { item, store } : null;
    })
    .filter(Boolean);
}

export function barForDrink(drinkId) {
  return CASINO_BARS.find((b) => b.drinks.some((d) => d.id === drinkId)) ?? null;
}

export function getStoreById(storeId) {
  return ALL_SHOP_STORES.find((s) => s.id === storeId) ?? null;
}
