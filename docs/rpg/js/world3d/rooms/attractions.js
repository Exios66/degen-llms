/** Attractions wing: Mandalay Place, the sky bridge, the convention center and the arena. */
/** Stable, well-mixed strangers: the varying part of the seed goes first. */
const guests = (tag, list) => list.map((g, i) => ({ seed: `${(i + 3) * 7919}${tag}`, ...g }));

const mandalay_place = {
  theme: {
    base: "marble", view: 0.5, floors: { CARPET: "blackMarble" },
    // The shops bridge the road between two hotels: the pyramid ahead, the freeway to the west, the Boulevard to the east.
    glass: [
      { place: "mandalay_place", range: [-0.7, 0.7, -0.1, 0.8], share: 0.5 },
      { side: "west", place: "mandalay_place", bearing: 270, range: [-0.5, 2.4, -0.3, 0.9], share: 0.6 }, { side: "east", place: "mandalay_place", bearing: 90, range: [-2.4, 0.5, -0.3, 0.9], share: 0.6 },
    ], trim: 0xd0a050, cove: 0xffb48a, wash: 0.42, rim: 0xffc8a0, upper: "spa",
    key: { color: 0xffe0cc, intensity: 1.35 }, ambient: { sky: 0xc8b8f0, ground: 0x7a4a50, intensity: 0.72 }, pools: { strength: 0.62, every: 5 },
    haze: { amount: 0.2, near: 17, far: 36, color: 0x3a2038 }, grade: { sat: 1.18, contrast: 1.1, shadow: 0x100618, light: 0xfff2e4, bloom: 0.46 }, air: ["dust", { kind: "glitter", n: 70, alpha: 0.6 }],
    water: { shallow: 0x1f9aa8, deep: 0x0a3a58, glint: 0x3f93a4, glow: 0.62, coping: 0xc89a5c }, cam: { pitch: 47, dist: 16.5, fov: 35, look: 1 },
  },
  tiles: [{ tile: "WATER", x: 13, y: 10, w: 5, h: 5 }, { tile: "WATER", x: 13, y: 17, w: 5, h: 8 }],
  shut: [[8, 17], [4, 22], [6, 22], [6, 23], [8, 23], [7, 24], [5, 25]],
  noSconce: [[2, 27]],
  npcs: { lottery_lena: { x: 4, y: 16, direction: "down" }, bag_check_bev: { x: 25, y: 16, direction: "down" }, boutique_bianca: { x: 7, y: 11, direction: "right" } },
  props: [
    ...[3.5, 6.5, 9.5, 20.5, 23.5, 26.5].flatMap((x) => Array.from({ length: x < 11 ? 3 : 4 }, (_, i) => ({ p: "shopPaving", at: [x, 3.5 + i * 3] }))),
    { p: "storefront", v: { name: "Comp & Circumstance", kind: "gowns", c: 0x5a1838, accent: 0xffb0c8 }, at: [4.05, 2.65], solid: [3.9, 1.2], use: { prompt: "Try the gowns", encounter: "shops" } },
    { p: "storefront", v: { name: "Sunk Cost Jewelers", kind: "jewels", accent: 0x9fd0ff }, at: [8.05, 2.65], solid: [3.9, 1.2], use: { prompt: "Look at rings", encounter: "shops" } },
    { p: "storefront", v: { name: "Bottega Vendetta", kind: "bags", accent: 0xffe0b0 }, at: [21.95, 2.65], solid: [3.9, 1.2], use: { prompt: "Price a handbag", encounter: "shops" } },
    { p: "storefront", v: { name: "Tilt Athletic", kind: "shoes", accent: 0xffa07a }, at: [25.95, 2.65], solid: [3.9, 1.2], use: { prompt: "Try the sneakers", encounter: "shops" } },
    { p: "rope", v: { n: 3, c: 0x3a2a1c }, at: [21.95, 4.5], solid: [2.2, 0.3], use: { prompt: "Join the queue", say: ["The line is for looking. There is another line for touching.", "\"Do you have an appointment?\" With a bag? \"With anyone.\"", "The bag was priced once. The appraiser is resting."] } },
    { p: "shopCorner", v: { name: "Undertow Surf Co.", kind: "surf", c: 0x0f5a66, accent: 0x7de8e0, side: 1 }, at: [4.25, 9], solid: [4.4, 4], use: { prompt: "Browse boards", encounter: "shops" } },
    { p: "shopCorner", v: { name: "Souvenir Regret", kind: "gifts", c: 0x5a2468, accent: 0xffa0e0, side: -1 }, at: [25.75, 9], solid: [4.4, 4], use: { prompt: "Browse souvenirs", encounter: "shops" } },
    { p: "escalator", v: { dir: 1, label: "LEVEL 2" }, at: [12.3, 4.85], solid: [1.7, 5.6], use: { prompt: "Ride up", say: ["Level 2 is closed while it becomes a different Level 2.", "The escalator goes up. The shops up there went out."], area: [11.5, 6.6, 13.1, 7.8] } },
    { p: "escalator", v: { dir: -1, label: "LEVEL 2 " }, at: [18.7, 4.85], solid: [1.7, 5.6] },
    { p: "arcadeLunette", v: { r: 2.3 }, at: [15.5, 2.03], y: 3.3 },
    // The canal: lotus basin, a bridge, then the long reach where the gondola works.
    { p: "lotusFountain", at: [15.5, 12.5], use: { prompt: "Make a wish", say: ["You toss in a quarter. The house keeps it.", "The koi are comped for life.", "Wishes settle in three to five business days."], area: [13, 10, 18, 15] } },
    { p: "payoutGondola", at: [15.5, 21], use: { prompt: "Hail gondola", say: ["\"The Slow Payout. Forty dollars, twenty-six feet, one song.\"", "He sings about a man who left the tables early. It is a fantasy piece.", "The couple aboard got on to skip the walk. That was Tuesday."], speaker: "Gondolier", area: [13, 17, 18, 25] } },
    ...[15.1, 16.9].map((z) => ({ p: "canalBalustrade", at: [15.5, z] })),
    ...[[13.35, 17.7], [17.65, 17.7], [13.35, 20.9], [17.65, 20.9], [13.35, 24.5], [17.65, 24.5], [13.35, 10.4], [17.65, 10.4]].map((at, i) => ({ p: "mooringPole", v: { c: [0xb3263e, 0x1f6a70][(i >> 1) % 2] }, at })),
    { p: "impulseFlight", v: { n: 120 }, at: [22.9, 23.2] },
    { p: "giantBag", at: [22.9, 23.2], solid: [2, 1.6], use: { prompt: "Read the plaque", say: ["\"Release of the Impulse.\" Glass, wire, and one handbag nobody returned.", "The artist says each butterfly is a thing you did not need. There are 156.", "Eleven people have fallen off this. Twelve, counting the photographer."] } },
    { p: "arcadeWindow", at: [2.04, 13], r: 90 }, { p: "arcadeWindow", v: { side: "east" }, at: [27.96, 13], r: -90 },
    ...[6.4, 11.3, 18.6].flatMap((z) => [{ p: "arcadeRib", at: [2, z], r: 90 }, { p: "arcadeRib", at: [28, z], r: -90 }]),
    // West: lottery, medallion, terrace.
    { p: "floorMedallion", v: { r: 1.6 }, at: [7.6, 13.1], y: 0.012 },
    { p: "lotteryCounter", v: { w: 5 }, at: [4.7, 16.6], solid: [5, 2.8], use: { npc: "lottery_lena", prompt: "Buy a ticket" } },
    { p: "lottoGlobe", at: [8.3, 16.9], solid: [1, 1], use: { prompt: "Watch the draw", encounter: "lottery" } },
    { p: "cafeTerrace", at: [6, 23.6] }, { p: "steamPlume", v: { size: 0.8 }, at: [2.75, 24.1], y: 1.5 },
    { p: "cafeBar", v: { w: 4 }, at: [2.6, 23], r: 90, solid: [4, 1], use: { prompt: "Order an espresso", encounter: "hotel_dining" } },
    { p: "bistroSet", v: { chairs: 2 }, at: [5.4, 22.2], solid: [0.9, 0.9] },
    { p: "bistroSet", v: { chairs: 3, c: 0xb0522c }, at: [7.6, 23.4], solid: [0.9, 0.9] },
    { p: "bistroSet", v: { chairs: 2 }, at: [5, 25.2], solid: [0.9, 0.9] },
    { p: "planterTrough", v: { w: 2.4, d: 0.6 }, at: [9.6, 19.6], r: 90, solid: [2.4, 0.6] },
    { p: "gelatoCart", at: [10.2, 26.9], solid: [2, 1], use: { prompt: "Buy a gelato", say: ["Two scoops of Bad Beat Pistachio. Eleven dollars.", "The Cold Streak: it always ends in a puddle."] } },
    // East: the sale, the statue, the chairs and the cabinets.
    { p: "saleBin", at: [23.4, 12.7], solid: [2, 1.2], use: { prompt: "Dig in the bin", say: ["You find a left sleeve. The right one is with a woman from Tulsa.", "A shirt: \"I SAVED 90%.\" It is $140.", "Somebody in here says they have been a size medium since 2009 and will not come out."] } },
    { p: "saleBin", v: { c: 0x2a6a8a, text: "BUY ONE|GET ONE", sub: "(at a time)" }, at: [26.3, 13.5], solid: [2, 1.2], use: { prompt: "Dig in the bin", say: ["Buy one, get one. The offer describes shopping.", "Final sale. So was the last one, and the one before."] } },
    { p: "contestedSweater", at: [21.4, 11.3] },
    { p: "statuePlinth", at: [20.4, 18.4], solid: [0.9, 0.9], use: { prompt: "Tip the statue", say: ["You drop a dollar. The statue blinks. The crowd gasps. You feel robbed.", "It was a real statue until the budget meeting.", "\"Four hours still,\" it whispers. \"Best shift in the building.\""], speaker: "Living Statue" } },
    { p: "bagCheck", v: { w: 5 }, at: [25.3, 16.6], solid: [5, 2.8], use: { npc: "bag_check_bev", prompt: "Check a bag" } },
    ...[20.1, 21.5, 22.9].map((z) => ({ p: "massageChair", at: [27.2, z], r: -90, solid: [0.9, 1.2], use: { prompt: "Sit down", say: ["One dollar a minute. It finds the knot, then your wallet.", "The chair says to relax. The chair has a tip screen."] } })),
    ...["cross", "invaders", "beat"].map((game, i) => ({ p: "arcadeUpright", v: { game }, at: [27.15, 24.85 + i * 1.05], r: -90, solid: [1, 0.9], use: { prompt: "Play the arcade", encounter: "arcade" } })),
    { p: "kiosk", v: { title: "DIRECTORY", c: 0xc9607e, line: "You are here" }, at: [19.4, 26.2], solid: [0.8, 0.7], use: { prompt: "Read directory", say: ["You are here. The exit is past the shops. All of them.", "Sky Bridge: north door. Lottery: west. Bag check: east."] } },
    ...[[12.4, 9.4], [18.6, 9.4]].map((at) => ({ p: "planter", v: { kind: "palm", w: 1, c: 0x7a1c34 }, at, solid: [0.9, 0.9] })),
    ...[[12.55, 12.5, 90], [18.45, 12.5, -90]].map(([x, z, r]) => ({ p: "teakBench", v: { w: 2, back: false }, at: [x, z], r, solid: [2, 0.6] })),
    { p: "planterTrough", v: { w: 2.4, d: 0.7 }, at: [22.6, 27.3], solid: [2.4, 0.7] },
  ],
  signs: [
    { text: "The Shoppes at Mandalay Place", at: [15.5, 3.05, 2.24], h: 0.62, max: 3.9, back: 0x3a1626 },
  ],
  crowd: guests("place", [
    { path: [[10.6, 25.4], [10.6, 8.6], [11.6, 8.4], [11.6, 25.4]], look: { carry: "bag" } }, { path: [[21.4, 10.4], [20.4, 8.2], [9.4, 8.2], [9.4, 14.4], [9.4, 8.4], [20.4, 8.4]], theme: "formal", look: { carry: "bag" } }, { path: [[19.4, 25.4], [19.4, 15.9], [11.6, 15.9], [11.6, 25.4]], look: { carry: "camera" } },
    { at: [12.55, 12], r: -90, pose: "sit", y: 0.02, look: { carry: "phone" } }, { at: [18.45, 13], r: 90, pose: "sit", y: 0.02 },
    { at: [14.7, 16.4], r: 0, pose: "photo", theme: "strip" }, { at: [16.1, 16.4], r: 0, pose: "point" },
    { at: [6.18, 22.2], r: -90, pose: "sit" }, { at: [4.62, 22.2], r: 90, pose: "sit" }, { at: [7.6, 24.2], r: 180, pose: "drink" }, { at: [5.78, 25.2], r: -90, pose: "sit", look: { carry: "phone" } },
    { at: [20.72, 11.3], r: 90, pose: "lean", theme: "strip", look: { outfit: "hoodie", color: 0x2f8f8c } }, { at: [22.08, 11.3], r: -90, pose: "lean", look: { outfit: "cocktail", color: 0xf25c8a } },
    { at: [23, 13.8], r: 180, pose: "play", theme: "strip" }, { at: [24, 13.8], r: 160, pose: "cheer" }, { at: [22, 12.9], r: 90, pose: "play" }, { at: [26, 14.6], r: 180, pose: "play", theme: "strip" }, { at: [24.9, 13.4], r: 100, pose: "cheer", theme: "strip" }, { at: [22.4, 14.4], r: 150, pose: "phone", look: { carry: "bag" } },
    { at: [20.4, 18.4], r: 0, y: 0.54, pose: "serve", look: { height: 1.18, outfit: "tux", color: 0xe0b03c, accent: 0xffe08a, skin: 0xe8bc50, hair: 0xb8842c, hat: "fedora", hatColor: 0xd8a83a, glasses: false, beard: false } },
    { at: [20.1, 20], r: 170, pose: "photo", theme: "strip" }, { at: [21.1, 19.9], r: 195, pose: "idle" },
    { at: [21, 5.2], r: 160, theme: "formal", pose: "phone" }, { at: [22.7, 5.3], r: 190, theme: "formal" }, { at: [23.7, 4.6], r: -30, pose: "guard", look: { outfit: "security", color: 0x2a241c, glasses: "shades" } },
    { at: [8, 4.5], r: 180, pose: "point", theme: "formal" }, { at: [8.7, 4.6], r: 190, pose: "clap", theme: "formal" },
    { at: [24.9, 19.3], r: 180, theme: "strip", look: { carry: "suitcase" } }, { at: [5.4, 19.4], r: 180, theme: "strip" }, { at: [27, 21.5], r: -90, pose: "sleep" },
    { at: [21.9, 25.2], r: 160, pose: "photo", theme: "strip" }, { at: [23.6, 25.1], r: 0, pose: "wave", theme: "strip" },
  ]),
};

/** Regulars on the moving walkways: long luggage, no destination. */
const RIDERS = [
  { outfit: "polo", color: 0x3a7ac8, skin: 0xe0ac84, hair: 0x5a3520, hairstyle: "short", carry: "suitcase" }, { outfit: "aloha", color: 0xe0702a, skin: 0xf2cfae, hair: 0xb9b4b8, hairstyle: "bald", beard: true, carry: "drink" },
  { outfit: "cocktail", color: 0xffc83a, skin: 0x7a4a30, hair: 0x1c1518, hairstyle: "afro", carry: "bag" }, { outfit: "suit", color: 0x2a3a4a, skin: 0xd8a47c, hair: 0x1c1518, hairstyle: "swept", glasses: "clear", carry: "phone" },
  { outfit: "hoodie", color: 0x8a5ad8, skin: 0xa56c46, hair: 0x2e1d16, hairstyle: "curly", carry: "phone" }, { outfit: "gown", color: 0xc8283c, skin: 0xf0c6a0, hair: 0xd8b06a, hairstyle: "long", carry: "bag" },
  { outfit: "aloha", color: 0x2f8f6a, skin: 0xf2cfae, hair: 0x9c3a22, hairstyle: "ponytail", hat: "sunhat", carry: "camera" }, { outfit: "robe", color: 0xf4ead8, skin: 0xc98d62, hair: 0x5a3520, hairstyle: "side", carry: "towel" },
];
/** Glazed bays down one side of the bridge, skipping the door tile. Their light line drifts from pink to blue. */
/** Parts of the resort day, as `when` takes them. */
const [DAYLIGHT, AFTER_DARK] = [[0, 1], [2, 3]];
const LEDS = [0xff5ab8, 0xc06aff, 0x7a8aff, 0x4ad0ff];
const ledAt = (z) => LEDS[Math.min(3, Math.floor((z / 28) * 4))];
const bays = (x, r, from, to) => Array.from({ length: (to - from) / 2 }, (_, i) => ({ p: "bridgeBay", v: { w: 2, led: ledAt(from + 1 + i * 2) }, at: [x, from + 1 + i * 2], r }));

const sky_bridge = {
  theme: {
    base: "strip", wallHeight: -0.45, cap: 0x3a3a44, doorFrames: false, door: 0x9ad8ff, trim: 0x9aa4b8, reflections: 0.8, lamps: 0.8,
    patches: [{ floor: "blackMarble", x: 11, y: 2, w: 8, h: 26 }],
    key: { intensity: 1.75 }, ambient: { intensity: 1 }, grade: { sat: 1.16, contrast: 1.1, bloom: 0.46 },
    cam: { pitch: 28, dist: 17, fov: 44, look: 3 }, city: { ground: false },
  },
  props: [
    // The deck is glass: the tram and the road run on beneath your feet.
    { p: "glassDeck", at: [0, 0] }, ...[12, 14, 16, 18].flatMap((x) => Array.from({ length: 13 }, (_, i) => ({ p: "deckPane", at: [x, 3 + i * 2] }))),
    { p: "cityChopper", at: [24.8, 19.4] }, { p: "droneShow", at: [23.4, 9.6], y: 2.3 },
    ...bays(11, 90, 2, 14), ...bays(11, 90, 15, 27), ...bays(19, -90, 2, 28), { p: "bridgeBay", v: { w: 1, led: LEDS[3] }, at: [11, 27.5], r: 90 },
    ...[3.2, 8.3, 12.4, 21.2, 26.6].map((z) => ({ p: "skyArch", v: { led: ledAt(z) }, at: [15, z] })),
    { p: "bridgePortal", at: [15, 2] },
    { p: "doorway", at: [15.5, 2.02] }, { p: "doorway", at: [11, 14.5], r: 90 }, { p: "bridgeSpur", v: { len: 4 }, at: [10.8, 14.5], r: 90 },
    { p: "movingWalkway", v: { len: 7.5, riders: RIDERS.slice(0, 4) }, at: [15, 8.6], solid: [2.2, 8], use: { prompt: "Ride walkway", say: ["It moves at the exact speed of someone reconsidering.", "Please hold the handrail. Everyone before you did.", "The man in the blue shirt has been riding since check-in. His room is ready."] } },
    { p: "movingWalkway", v: { len: 7.5, riders: RIDERS.slice(4) }, at: [15, 21.4], solid: [2.2, 8], use: { prompt: "Ride walkway", say: ["Walking on it is legal. Passing people on it is personal.", "End of the walkway in one hundred feet. Then more hallway."] } },
    { p: "buskerPitch", at: [15.5, 14.7], y: 0.042 }, { p: "buskerAmp", at: [14.4, 14.4], solid: [0.8, 1] }, { p: "heldGuitar", at: [15.5, 14.5] },
    { p: "proposal", at: [12.95, 16.35], solid: [1.5, 0.8], use: { prompt: "Witness this", say: [{ say: "He has been on one knee since the first drone. She is reading the terms.", when: AFTER_DARK }, { say: "The drones are booked for dark. He is early. She is reading the terms.", when: DAYLIGHT }, "The ring is from Sunk Cost Jewelers. The box has a payment plan.", { say: "\"Say yes,\" says the sky, for $4,200 plus drone tax.", when: AFTER_DARK }], speaker: "Bystander" } },
    { p: "washerCradle", at: [9.95, 18.2], r: 90, y: 0.35 },
    { p: "planterTrough", v: { w: 2.4, d: 0.6 }, at: [11.6, 18.5], r: 90, solid: [2.4, 0.7], use: { prompt: "Watch the cleaners", say: ["One cleans. The other films the proposal through the clean bit.", "They finish the bridge every nine days. It takes eight for the pigeons."] } },
    ...[[11.6, 6], [11.6, 23.5]].map((at) => ({ p: "planterTrough", v: { w: 2.4, d: 0.6 }, at, r: 90, solid: [2.4, 0.7] })),
    ...[[18.4, 8.5], [18.4, 13.5], [18.4, 21]].map((at) => ({ p: "planterTrough", v: { w: 2.4, d: 0.6 }, at, r: 90, solid: [2.4, 0.7] })),
    ...[[11.7, 9.5, 90], [11.7, 21, 90], [18.3, 11, -90], [18.3, 18, -90], [18.3, 24, -90]].map(([x, z, r]) => ({ p: "teakBench", v: { w: 1.8 }, at: [x, z], r, solid: [1.8, 0.6], ...(z === 11 ? { use: { prompt: "Sit down", say: "You sit. The Strip keeps going without you. Rude." } } : {}) })),
    { p: "viewfinder", at: [11.6, 11.8], r: 90, solid: [0.7, 0.7], use: { prompt: "View Luxor", say: [{ say: "Fifty cents. You can see the beam, and one man asleep near it.", when: AFTER_DARK }, { say: "Fifty cents. You can see the pyramid, and yourself in it, waving.", when: DAYLIGHT }, "Built in thirty months. The original took longer and has fewer buffets."] } },
    { p: "viewfinder", at: [18.4, 15.8], r: -90, solid: [0.7, 0.7], use: { prompt: "View the Strip", say: ["The wheel turns once every thirty minutes, like your luck.", "You find your hotel window. You left the light on."] } },
    { p: "viewfinder", at: [18.4, 5.8], r: -90, solid: [0.7, 0.7], use: { prompt: "Look for drones", say: [{ say: "A heart. Then SAY YES. Then three dollar signs, which is the sponsor.", when: AFTER_DARK }, { say: "One drone is off by itself over the car park. You relate to it.", when: AFTER_DARK }, { say: "Nothing up there but sky. The drones charge until dark, like everyone here.", when: DAYLIGHT }] } },
    { p: "wayfinder", v: { ways: [["Luxor Atrium", "left"], ["Convention", "up"], ["Shoppes", "down"]] }, at: [12.5, 12.7], solid: [0.7, 0.7], use: { prompt: "Read the signs", say: ["Luxor left, convention ahead, Shoppes behind. No clocks in any direction.", "The glass is tinted for your comfort. The view is free, which makes people nervous."] } },
    { p: "wayfinder", v: { ways: [["Convention", "up"], ["Shoppes", "down"]] }, at: [17.6, 26.3], solid: [0.7, 0.7], use: { prompt: "Read the signs", say: ["Convention Center: straight on. Comfortable shoes: sold behind you.", "Someone has added \"FREE PENS\" and an arrow, in pen."] } },
    { p: "kiosk", v: { title: "TRAM", c: 0xff9a5a, line: "Next: 4 min" }, at: [12.3, 26.4], solid: [0.8, 0.7], use: { prompt: "Check the tram", say: ["Next tram: 4 minutes. It has been 4 minutes for an hour.", "It passes every fifteen seconds. It has never been seen to stop."] } },
    { p: "planter", v: { kind: "palm" }, at: [11.7, 3.1], solid: [0.8, 0.8] }, { p: "planter", v: { kind: "palm" }, at: [18.3, 3.1], solid: [0.8, 0.8] },
  ],
  signed: ["convention_center"],
  crowd: guests("bridge", [
    { path: [[12.9, 18.2], [13.2, 26.1], [16.6, 26.1], [17.1, 17.4], [16.6, 26.1], [13.2, 26.1]], look: { carry: "suitcase" } }, { path: [[17.2, 12.6], [17.2, 4.2], [12.9, 4.2], [12.9, 11.6], [12.9, 4.2], [17.2, 4.2]], theme: "strip", look: { carry: "bag" } },
    { at: [18.2, 11.3], r: -90, pose: "sit", y: 0.02, look: { carry: "phone" } }, { at: [18.2, 24.3], r: -90, pose: "sleep", y: 0.02 }, { at: [11.8, 9.2], r: 90, pose: "sit", y: 0.02 },
    { at: [12.5, 15.1], r: 5, pose: "clap" }, { at: [13.5, 15.0], r: -15, pose: "phone", theme: "strip" }, { at: [14.3, 17.0], r: 245, pose: "photo", theme: "strip" }, { at: [12.2, 17.7], r: 170, pose: "cheer" },
    { at: [16.4, 16.4], r: 200, pose: "dance", theme: "strip" }, { at: [17.2, 15.2], r: 250, pose: "clap" }, { at: [17.8, 5.8], r: 90, pose: "lean" }, { at: [12.3, 11.8], r: -90, theme: "strip", pose: "point" }, { at: [18.1, 18.5], r: -90, pose: "sit", y: 0.02 }, { at: [17.9, 19.8], r: 90, pose: "photo", theme: "strip" },
  ]),
};

const booth = (kind, x, z, use) => ({ p: "expoBooth", v: { kind }, at: [x, z], solid: [4.6, 3], use });
const banner = (title, line, x, z, c, c2, r = 0) => ({ p: "rollBanner", v: { title, line, c, c2 }, at: [x, z], r, solid: [0.9, 0.5] });

const convention_center = {
  theme: {
    base: "hotel", wall: "service", upper: "service", wallHeight: 3.6, cove: 0x7de8f8, sconce: null, trim: 0x6a7490, floors: { CARPET: "concrete", LOBBY: "concrete" }, wash: 0.2, rim: 0xa8d8ff, lamps: 0.8,
    key: { color: 0xe4ecff, intensity: 1.0 }, ambient: { sky: 0x9ab0ff, ground: 0x6a4a78, intensity: 0.72 },
    haze: { amount: 0.34, near: 17, far: 38, color: 0x1c1a4a }, grade: { sat: 1.2, contrast: 1.12, shadow: 0x080a20, light: 0xf4f6ff, bloom: 0.46 }, air: ["dust"],
    cam: { pitch: 47, dist: 16.8, fov: 36, look: 1.1 },
  },
  npcs: { badge_barry: { x: 20, y: 21, direction: "down" }, vendor_val: { x: 5, y: 20, direction: "down" } },
  props: [
    { p: "expoFloorMap", at: [0, 0] },
    { p: "keynoteStage", at: [15, 3.75], solid: [12, 3.5], use: { prompt: "Heckle keynote", say: ["\"Next slide, please.\" It is slide nine of two hundred and fourteen.", "The robot thanks you for your feedback and forgets it.", "The chart goes up. The label says it is a drawing."], speaker: "Visionary" } },
    ...[7.5, 8.7, 9.9].flatMap((z) => [11.2, 19.8].map((x) => ({ p: "chairRow", v: { n: 4, c: 0x3a2a8a }, at: [x, z], solid: [4, 0.8] }))),
    { p: "expoUnicorn", at: [15.4, 16.1], s: 0.92, solid: [2.8, 2.6], use: { prompt: "Pat the unicorn", say: ["Worth one billion dollars. Mostly air. Entirely air.", "There is a slow leak. The man on the pump is the whole engineering team.", "It was going to list in the spring. It lists to the left."], speaker: "Pump Guy" } },
    { p: "roboDog", at: [15.4, 16.1] },
    booth("dental", 4.7, 8, { prompt: "Meet the molar", say: ["The molar turns to face you. It knows about the coffee.", "Free floss with every confession.", "Four thousand hygienists, one hotel bar. Every glass was rinsed twice."] }),
    booth("robotics", 25.3, 8, { prompt: "Watch the demo", say: ["The arm lifts the cube. The arm puts back the cube. Applause.", "\"It learned that in only nine thousand hours.\""] }),
    booth("trading", 9.4, 15.3, { prompt: "Trade the markets", encounter: "trading_desk" }),
    booth("predictions", 21.6, 15.3, { prompt: "Trade the odds", encounter: "predictions" }),
    booth("swag", 4.9, 20.4, { npc: "vendor_val", prompt: "Take a pen" }),
    booth("finance", 26, 20.4, { prompt: "Pet the piggy", say: ["The pig is audited annually.", "\"We do not hide losses. We amortize them.\""] }),
    ...[["FLOSS", 0x2fb0b8, 4.7, 7.4], ["ROBOTS", 0xff5ab8, 25.3, 7.4], ["YOLO", 0x2fb060, 9.4, 14.7], ["MAYBE", 0x8a5aff, 21.6, 14.7], ["PENS", 0xff7a24, 4.9, 19.8], ["TAXES", 0xc89a2c, 26, 19.8]].map(([text, c, x, z]) => ({ p: "expoHalo", v: { text, c }, at: [x, z - 0.4], y: 5.2 })),
    ...[[2.6, 10.3, 0x2fc8c0, 0xffffff], [22.4, 9.4, 0xff4a8a, 0xffd02a], [8.0, 21.6, 0xff5a24, 0xffd02a]].map(([x, z, c, c2], i) => ({ p: "tubeDancer", v: { c, c2, seed: i * 2.1 }, at: [x, z], solid: [0.8, 0.8], ...(i === 2 ? { use: { prompt: "Dance along", say: ["You match him for eleven seconds. He has been at it since Tuesday.", "Employee of the month. Nine months running. Mostly bending."] } } : {}) })),
    { p: "robotTroupe", at: [10.6, 19.3], solid: [4.2, 1.7], use: { prompt: "Watch the routine", say: ["They were built to do taxes. They found this instead.", "The one on the left was let go in March. It keeps coming in."] } },
    { p: "stuckRobot", at: [2.62, 12.7], r: -90, solid: [1.2, 1.2], use: { prompt: "Help the robot", say: ["It has been trying to reach the arena since the last expo.", "\"RECALCULATING,\" it says, to the wall. The wall has not moved either."], speaker: "Unit 7" } },
    { p: "demoPod", at: [18.6, 19.2], solid: [1.6, 1.6], use: { prompt: "Ask what it is", say: ["\"It's a platform.\" For what? \"For platforms.\"", "It hovers. That is the whole pitch, and it raised nine million."] } },
    { p: "prizeWheel", at: [22.4, 19.0], solid: [1.6, 1], use: { prompt: "Spin the wheel", say: ["You win a call. The call is about scheduling a call.", "A pen. There are four thousand more where that came from.", "Tote bag. It contains a smaller tote bag."] } },
    // The queue for free pens: two turns, no complaints.
    { p: "giantPen", at: [2.75, 22.9], solid: [0.9, 0.9], use: { prompt: "Admire the pen", say: ["Display model. It would write a cheque eleven feet long.", "It ran dry during the ribbon cutting."] } },
    { p: "rope", v: { n: 4, c: 0xff7a24 }, at: [5.8, 23.75], solid: [3.2, 0.3], use: { prompt: "Join the pen line", say: ["\"Three hours,\" says the man ahead. He is holding a pen.", "Nobody knows what the pens do. One person heard: write.", "Someone sold their spot for forty dollars. You could buy eighty pens."], speaker: "Man in Line" } }, { p: "rope", v: { n: 4, c: 0xff7a24 }, at: [4.6, 25.35], solid: [3.2, 0.3] },
    { p: "badgeDesk", at: [20.2, 22.6], solid: [5, 1], use: { npc: "badge_barry", prompt: "Get a badge" } },
    { p: "rope", v: { n: 4, c: 0x2c5a8a }, at: [20.2, 24.6], solid: [3.2, 0.3] },
    { p: "coffeeCart", at: [10.6, 22.4], solid: [2.2, 1], use: { prompt: "Buy a coffee", encounter: "hotel_dining" } }, { p: "steamPlume", v: { size: 0.6, rise: 0.9 }, at: [10.1, 22.3], y: 1.5 },
    { p: "bistroSet", v: { chairs: 2, c: 0xff5ab8 }, at: [9.6, 25.6], solid: [0.9, 0.9] }, { p: "bistroSet", v: { chairs: 3, c: 0x2fb0b8 }, at: [11.9, 25.4], solid: [0.9, 0.9] },
    { p: "visionaryCutout", at: [25.4, 24.0], solid: [1.9, 0.6], use: { prompt: "Be the visionary", say: ["You put your face through. You immediately want a turtleneck.", "The photographer says you look fundable.", "Previous visionary: \"I got stuck. It was my best quarter.\""] } },
    { p: "lanyardHeap", at: [22.8, 25.4], solid: [1.6, 1.6], use: { prompt: "Find your badge", say: ["Forty lanyards. Forty Steves. None of them is here.", "You take one. For the rest of the day people ask you about quarterly retention.", "A real Steve came by at noon. He could not prove it."] } },
    { p: "sofa", v: { w: 2.2, c: 0x5a2a8a }, at: [26.6, 26.6], r: 180, solid: [2.2, 0.8] },
    { p: "kiosk", v: { title: "AGENDA", c: 0x4a8ae0, line: "All times TBD" }, at: [17.9, 26], solid: [0.8, 0.7], use: { prompt: "Read the agenda", say: ["9:00 Keynote. 10:00 Keynote, cont. 11:00 Apology.", "2:00 Panel: \"Should This Have Been an Email?\" (4 hrs)"] } },
    banner("SHOE|LEATHER|SUMMIT", "Hall C|bring your own|mallet", 7.7, 10.7, 0x8a4a24, 0x3a1a14),
    banner("DISRUPT|LUNCH", "wraps served|until noon", 27.3, 11.4, 0xc83a7a, 0x4a1a5a), banner("BLOCKCHAIN|OF CUSTODY", "a talk for|lawyers", 27.3, 13.2, 0x2a4ab0, 0x14204a),
    banner("WELCOME|ATTENDEES", "and whoever|you are", 13.2, 26.6, 0x5a1e78, 0x17606a), banner("ULTRA|ARENA", "← fights that|end on time", 2.8, 17.6, 0x8a1c34, 0x2a0a18),
    { p: "planterTrough", v: { w: 3, d: 0.7 }, at: [5.6, 2.6], solid: [3, 0.7] }, { p: "planterTrough", v: { w: 3, d: 0.7 }, at: [24.4, 2.6], solid: [3, 0.7] },
    ...[[2.8, 3], [27.2, 3], [27.2, 17.8], [7, 27.2]].map((at) => ({ p: "planter", v: { kind: "palm", c: 0x2a2a5a }, at, solid: [0.8, 0.8] })),
  ],
  signs: [{ text: "Exhibits A to M", at: [5.4, 2.5, 2.08], h: 0.5 }, { text: "Exhibits N to Z", at: [24.6, 2.5, 2.08], h: 0.5 }],
  crowd: guests("expo", [
    ...[[9.7, 7.5, "sleep"], [12.7, 8.7, "sit"], [10.7, 9.9, "sleep"], [18.3, 7.5, "sit"], [21.3, 8.7, "sit"], [19.3, 9.9, "sleep"], [10.7, 7.5, "sit"], [20.3, 7.5, "sit"], [11.7, 9.9, "sit"]].map(([x, z, pose]) => ({ at: [x, z], r: 180, pose, theme: "formal" })),
    { at: [18.2, 3.9], r: 0, y: 0.5, pose: "clap", theme: "formal" }, { at: [14.2, 6.3], r: 180, pose: "photo", theme: "strip" }, { at: [16.6, 6.4], r: 180, pose: "phone", theme: "formal" },
    { at: [10.6, 15.2], r: 0, y: 0.06, theme: "formal", pose: "talk" }, { at: [22.8, 15.2], r: 0, y: 0.06, pose: "talk", theme: "formal" }, { at: [8.6, 17.4], r: 180, pose: "phone", theme: "formal" }, { at: [22.2, 17.5], r: 180, pose: "point", theme: "strip" },
    // The line, with a gap at the counter for whoever has just walked in.
    ...[[6.4, 180, "talk"], [7.3, -90, "phone"], [3.7, 90, "idle"]].map(([x, r, pose]) => ({ at: [x, 22.75], r, pose })), ...[3.5, 4.3, 5.2, 6.1, 7.0].map((x, i) => ({ at: [x, 24.55], r: -90, pose: ["idle", "look_up", "phone", "sleep", "drink"][i], theme: i % 2 ? "strip" : "formal", ...(i === 3 ? { pose: "lean" } : {}) })), ...[7.1, 6.2, 5.2].map((x, i) => ({ at: [x, 26.1], r: i ? 90 : 0, pose: ["wave", "phone", "idle"][i], look: i === 2 ? { carry: "suitcase" } : {} })),
    { at: [14.0, 18.6], r: 160, pose: "photo" }, { at: [16.6, 18.5], r: 200, pose: "point", theme: "strip" }, { at: [17.2, 13.4], r: 250, pose: "look_up" }, { at: [12.6, 12.6], r: 130, pose: "photo", theme: "strip" },
    { at: [9.6, 21], r: 175, pose: "clap" }, { at: [12.2, 20.9], r: 190, pose: "dance", theme: "strip" }, { at: [22.4, 20.4], r: 180, pose: "cheer" },
    { at: [25.4, 23.55], r: 0, pose: "guard", theme: "formal", look: { height: 1, hat: null } }, { at: [25.2, 25.7], r: 178, pose: "photo", theme: "strip", look: { carry: "camera" } },
    { at: [24.4, 10], r: 175, pose: "talk", theme: "formal" }, { at: [25.6, 10.1], r: 185, pose: "clap" }, { at: [4.2, 10], r: 180, pose: "look_up" }, { at: [5.2, 10.1], r: 190, pose: "talk", theme: "formal" },
    { path: [[15.5, 26], [13.9, 24], [13.6, 18.2], [7, 18.0], [13.6, 17.8]], look: { carry: "bag" } }, { path: [[20.8, 17.5], [18.3, 17.3], [18.2, 12.4], [24.4, 11.9], [24.35, 17.6]], theme: "formal", look: { carry: "phone" } }, { at: [18.9, 25.2], r: 180, pose: "talk" }, { at: [20.2, 25.4], r: 180, pose: "idle", theme: "formal" }, { at: [9.6, 26.3], r: 180, pose: "drink" },
  ]),
};

const seats = (x, z, r, n = 4) => ({ p: "chairRow", v: { n, c: 0x8a1c30 }, at: [x, z], r, solid: [n, 0.8] });

const ultra_arena = {
  theme: {
    base: "club", wall: "nightclub", wallHeight: 3.6, cove: 0xff4a5a, door: 0xffb25e, trim: 0xc8923e, sconce: null,
    floors: { LOBBY: "blackMarble", FELT: "blackMarble" },
    key: { color: 0xffe0cc, intensity: 1.0 }, ambient: { sky: 0xa89af0, ground: 0x7a3048, intensity: 0.8 }, rim: 0xffb8c0, pools: { strength: 0.6, every: 5 },
    haze: { amount: 0.42, near: 18, far: 36, color: 0x3a1238 }, grade: { sat: 1.2, contrast: 1.16, shadow: 0x0a0416, light: 0xfff0e4, bloom: 0.54 }, air: ["dust", { kind: "glitter", n: 80, alpha: 0.7 }],
    cam: { pitch: 45, dist: 18, fov: 34, look: 1.3 },
  },
  npcs: { merch_marge: { x: 4, y: 22, direction: "down" }, arena_usher: { x: 17, y: 22, direction: "down" } },
  props: [
    { p: "arenaFloorArt", at: [0, 0] },
    { p: "walkoutJumbotron", at: [15, 3.7], solid: [7, 3.4] }, { p: "walkoutParty", at: [15, 3.9], y: 0.55 },
    { p: "boxingRing", at: [15, 12.1], solid: [7, 7], use: { prompt: "Bet the fight", encounter: "fight_night" } },
    { p: "arenaTruss", at: [15, 9.1], y: 4.9 }, { p: "roundCard", at: [15, 15.32], y: 0.95 },
    { p: "arenaBowl", v: { w: 8.9, side: "red", seed: 3 }, at: [6.6, 2.03], y: 2.4 }, { p: "arenaBowl", v: { w: 8.9, side: "blue", seed: 7 }, at: [23.4, 2.03], y: 2.4 },
    { p: "arenaBowl", v: { w: 11.6, side: "red", seed: 5 }, at: [2.03, 13.2], r: 90, y: 2.4 }, { p: "arenaBowl", v: { w: 7.6, side: "blue", seed: 8 }, at: [27.97, 10], r: -90, y: 2.4 },
    { p: "arenaStand", v: { n: 10, rows: 4, side: "red", seed: 2 }, at: [6.7, 3.9], solid: [9, 3.6] },
    { p: "arenaStand", v: { n: 10, rows: 4, side: "blue", seed: 5 }, at: [23.3, 3.9], solid: [9, 3.6] },
    { p: "arenaStand", v: { n: 13, rows: 4, side: "red", seed: 9 }, at: [3.9, 13.2], r: 90, solid: [11.6, 3.6] },
    { p: "arenaStand", v: { n: 8, rows: 4, side: "blue", seed: 4 }, at: [26.1, 10], r: -90, solid: [7.2, 3.6] },
    { p: "lightTower", v: { aim: 1 }, at: [10.3, 7.4], solid: [0.9, 0.9] }, { p: "lightTower", v: { aim: -1 }, at: [19.7, 7.4], solid: [0.9, 0.9] },
    seats(8.6, 12.1, -90), seats(7.4, 12.1, -90), seats(21.4, 12.1, 90), seats(22.6, 12.1, 90),
    seats(9.6, 18.4, 0), seats(20.4, 18.4, 0),
    { p: "ringsideTable", at: [15, 16.9], solid: [3.4, 0.9], use: { prompt: "Bet the fight", encounter: "fight_night" } },
    ...[10.5, 12.5, 14.5, 16.5, 18.5].map((x, i) => ({ p: "turnstile", v: { arms: i < 4 }, at: [x, 20.5], solid: [0.7, 1] })),
    { p: "arenaGlove", v: { side: "red" }, at: [8.4, 20.7], solid: [3, 1.5], use: { prompt: "Touch the glove", say: ["It punches every five seconds. It has better cardio than Pete.", "\"Do not stand in front.\" The sign has a dent in it.", "Eleven hundred pounds of leather. The cow was a franchise."] } },
    { p: "arenaGlove", v: { side: "blue", phase: 2.3 }, at: [20.6, 20.7], solid: [3, 1.5], use: { prompt: "Touch the glove", say: ["Pete's glove. It swings late and apologizes.", "The blue corner is sponsored by the red corner."] } },
    { p: "merchStand", at: [4.7, 22.6], solid: [5, 2.8], use: { npc: "merch_marge", prompt: "Browse merch" } },
    { p: "concessionStand", at: [25.3, 22.6], solid: [5, 2.8], use: { prompt: "Order food", encounter: "hotel_dining" } },
    ...[10.4, 11.6].map((x) => ({ p: "kiosk", v: { title: "FIGHT BETS", c: 0xe0484a, line: "Tap to bet" }, at: [x, 22.4], solid: [0.8, 0.7], use: { prompt: "Bet the fight", encounter: "fight_night" } })),
    { p: "kiosk", v: { title: "TICKETS", c: 0x4a8ae0, line: "Upgrade seat" }, at: [19.2, 22.4], solid: [0.8, 0.7], use: { prompt: "Upgrade seats", say: ["Ringside: $2,400. Includes the sweat.", "Your section is behind a pillar. The pillar is also sold out."] } },
    { p: "rollBanner", v: { title: "TONIGHT|SULLIVAN|VS PETE", line: "twelve rounds|or a nap", c: 0xb3263e, c2: 0x1a2f6a }, at: [27, 17.8], solid: [0.9, 0.5] },
    { p: "rollBanner", v: { title: "NEXT WEEK|HYGIENISTS|ON ICE", line: "one night only|for a reason", c: 0x17808a, c2: 0x1a1450 }, at: [24.9, 17.8], solid: [0.9, 0.5] },
    ...[[2.8, 26.8], [27.2, 26.8], [2.8, 20]].map((at) => ({ p: "planter", v: { kind: "palm", c: 0x6a1828 }, at, solid: [0.8, 0.8] })),
    { p: "arenaTunnel", at: [24.6, 15.5], r: -90 },
    { p: "beltCase", at: [10.4, 27.1], solid: [1.4, 1.2], use: { prompt: "View the belt", say: ["Eleven pounds of gold plate. Nine have pawned it.", "The plaque lists every champion and the line they failed to cover."] } },
    { p: "punchMachine", at: [18.6, 24.6], solid: [1, 1], use: { prompt: "Throw a punch", say: ["212. The machine suggests cocktails instead.", "404. Fist not found.", "731! Your hand files a complaint."] } },
    { p: "popcornGeyser", at: [25.4, 25.9], solid: [1.8, 1.8], use: { prompt: "Take some popcorn", say: ["This is the small. The large is a separate building.", "Someone lost a shoe in here. It is buttered now.", "It has not stopped popping since the undercard. Nobody will say why."] } },
    { p: "fanBanner", v: { text: "WE BET THE|HOUSE ON YOU" }, at: [5.6, 26.8], use: { prompt: "Read the banner", say: ["\"We bet the house on you.\" It is a real house. The kids are holding the left pole.", "They came for the fight. They are staying for the appeal."], speaker: "Red Corner Fan", height: 1 } },
    { p: "teakBench", v: { w: 2.4 }, at: [20.4, 26.9], solid: [2.4, 0.6] },
  ],
  signs: [{ text: "Section 101", at: [6.7, 3.2, 2.05], h: 0.42, color: 0xff9a9a }, { text: "Section 119", at: [23.3, 3.2, 2.05], h: 0.42, color: 0x9ac0ff }],
  crowd: guests("arena", [
    { at: [15, 11], r: 0, y: 0.96, theme: "formal", look: { outfit: "dealer", color: 0x15101c, accent: 0x15101c, hairstyle: "bald" }, pose: "point" },
    { at: [8.6, 10.6], r: 90, pose: "sit", theme: "formal" }, { at: [9.25, 12.6], r: 90, pose: "cheer" }, { at: [7.4, 13.6], r: 90, pose: "sit" },
    { at: [21.4, 11.6], r: -90, pose: "sit", theme: "formal" }, { at: [20.75, 13.6], r: -90, pose: "cheer", theme: "formal" }, { at: [22.6, 10.6], r: -90, pose: "sleep" },
    { at: [10.1, 18.2], r: 180, pose: "sit" }, { at: [18.9, 17.5], r: 180, pose: "cheer" }, { at: [20.9, 18.2], r: 180, pose: "sit" },
    { at: [7.4, 11.6], r: 90, pose: "sit", theme: "club" }, { at: [22.6, 12.6], r: -90, pose: "sit", theme: "club", look: { carry: "phone" } }, { at: [8.1, 17.5], r: 180, pose: "cheer", theme: "strip" }, { at: [21.9, 18.2], r: 180, pose: "sit", theme: "strip" },
    { at: [15.4, 16.1], r: 0, pose: "deal", theme: "formal" },
    { at: [4.2, 26.75], r: 0, pose: "cheer", look: { outfit: "hoodie", color: 0xc8283c } }, { at: [7.0, 26.75], r: 0, pose: "wave", look: { outfit: "polo", color: 0xc8283c } }, { at: [5.6, 27.2], r: 10, pose: "cheer", theme: "strip", look: { color: 0xe8b84a } },
    { at: [8.0, 22.7], r: 175, pose: "photo", theme: "strip" }, { at: [9.2, 22.9], r: 190, pose: "look_up" }, { at: [20.9, 22.7], r: 180, pose: "photo", look: { outfit: "hoodie", color: 0x2a5ae0 } },
    { at: [18.8, 25.8], r: 185, pose: "clap", look: { outfit: "polo", color: 0x2a5ae0 } }, { at: [19.7, 25.2], r: -110, pose: "cheer", theme: "strip" }, { at: [24, 24.7], r: 170, pose: "tray", theme: "strip" }, { at: [25.5, 24.4], r: 180, pose: "idle" }, { at: [26.7, 24.5], r: 180, pose: "phone", theme: "strip" },
    { at: [3.4, 24.5], r: 180, pose: "point", theme: "strip" }, { at: [19.9, 26.8], r: 180, pose: "sit" }, { at: [12.4, 21.9], r: 180, pose: "wave", theme: "strip" }, { at: [18.4, 22], r: 185, pose: "phone" },
    { path: [[13.2, 26.4], [13.2, 23.7], [8.6, 24.3], [8.5, 26.4]] }, { path: [[17.4, 23.6], [22.5, 24.3], [23.6, 25.6], [23.2, 27.1], [23.6, 25.6], [22.5, 24.3]], theme: "strip", look: { carry: "drink" } },
  ]),
};

export const ATTRACTION_ROOMS = { mandalay_place, sky_bridge, convention_center, ultra_arena };
