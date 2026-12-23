/** Attractions wing: Mandalay Place, the sky bridge, the convention center and the arena. */
/** Stable, well-mixed strangers: the varying part of the seed goes first. */
const guests = (tag, list) => list.map((g, i) => ({ seed: `${(i + 3) * 7919}${tag}`, ...g }));

const mandalay_place = {
  theme: { base: "marble", floors: { CARPET: "blackMarble" }, trim: 0xd0a050, lamps: 0.75, water: { shallow: 0x1f9aa8, deep: 0x0a3a58, glint: 0xe0b890, glow: 0.5, coping: 0xc89a5c } },
  tiles: [{ tile: "WATER", x: 13, y: 11, w: 5, h: 5 }],
  noSconce: [[2, 27]],
  npcs: { lottery_lena: { x: 4, y: 16, direction: "down" }, bag_check_bev: { x: 25, y: 16, direction: "down" }, boutique_bianca: { x: 7, y: 10, direction: "right" } },
  props: [
    { p: "storefront", v: { w: 3.9, name: "Comp & Circumstance", kind: "gowns", c: 0x5a1838, accent: 0xffb0c8 }, at: [4.05, 2.65], solid: [3.9, 1.2], use: { prompt: "Try the gowns", encounter: "shops" } },
    { p: "storefront", v: { w: 3.9, name: "Sunk Cost Jewelers", kind: "jewels", c: 0x1c2a5a, accent: 0x9fd0ff }, at: [8.05, 2.65], solid: [3.9, 1.2], use: { prompt: "Look at rings", encounter: "shops" } },
    { p: "storefront", v: { w: 3.9, name: "Bottega Vendetta", kind: "bags", c: 0x3a2416, accent: 0xffd08a }, at: [21.95, 2.65], solid: [3.9, 1.2], use: { prompt: "Price a handbag", encounter: "shops" } },
    { p: "storefront", v: { w: 3.9, name: "Tilt Athletic", kind: "shoes", c: 0x7a2a14, accent: 0xffa07a }, at: [25.95, 2.65], solid: [3.9, 1.2], use: { prompt: "Try the sneakers", encounter: "shops" } },
    { p: "shopCorner", v: { name: "Undertow Surf Co.", kind: "surf", c: 0x0f5a66, accent: 0x7de8e0, side: 1 }, at: [4.25, 9], solid: [4.4, 4], use: { prompt: "Browse boards", encounter: "shops" } },
    { p: "shopCorner", v: { name: "Souvenir Regret", kind: "gifts", c: 0x5a2468, accent: 0xffa0e0, side: -1 }, at: [25.75, 9], solid: [4.4, 4], use: { prompt: "Browse souvenirs", encounter: "shops" } },
    { p: "escalator", v: { dir: 1, label: "LEVEL 2" }, at: [12.3, 4.85], solid: [1.7, 5.6], use: { prompt: "Ride up", say: ["Level 2 is closed while it becomes a different Level 2.", "The escalator goes up. The shops up there went out."], area: [11.5, 6.6, 13.1, 7.8] } },
    { p: "escalator", v: { dir: -1, label: "LEVEL 2 " }, at: [18.7, 4.85], solid: [1.7, 5.6] },
    { p: "lotusFountain", at: [15.5, 13.5], use: { prompt: "Make a wish", say: ["You toss in a quarter. The house keeps it.", "The koi are comped for life.", "Wishes settle in three to five business days."], area: [13, 11, 18, 16] } },
    ...[[12.4, 10.4], [18.6, 10.4], [12.4, 16.6], [18.6, 16.6]].map((at) => ({ p: "planter", v: { kind: "palm", w: 1, c: 0x7a1c34 }, at, solid: [0.9, 0.9] })),
    ...[[12.4, 13.5, 90], [18.6, 13.5, -90]].map(([x, z, r]) => ({ p: "teakBench", v: { w: 2.2, back: false }, at: [x - Math.sign(r) * 0.1, z], r, solid: [2.2, 0.6] })),
    { p: "floorMedallion", at: [15, 21.4] },
    { p: "gelatoCart", at: [12.2, 24.1], solid: [2, 1], use: { prompt: "Buy a gelato", say: ["Two scoops of Bad Beat Pistachio. Eleven dollars.", "The Cold Streak: it always ends in a puddle."] } },
    { p: "lotteryCounter", v: { w: 5 }, at: [4.7, 16.6], solid: [5, 2.8], use: { npc: "lottery_lena", prompt: "Buy a ticket" } },
    { p: "lottoGlobe", at: [8.3, 16.9], solid: [1, 1], use: { prompt: "Watch the draw", encounter: "lottery" } },
    { p: "bagCheck", v: { w: 5 }, at: [25.3, 16.6], solid: [5, 2.8], use: { npc: "bag_check_bev", prompt: "Check a bag" } },
    { p: "cafeBar", v: { w: 4 }, at: [2.6, 23], r: 90, solid: [4, 1], use: { prompt: "Order an espresso", encounter: "hotel_dining" } },
    { p: "bistroSet", v: { chairs: 2 }, at: [5.4, 21.8], solid: [0.9, 0.9] },
    { p: "bistroSet", v: { chairs: 3, c: 0xb0522c }, at: [7.4, 23.6], solid: [0.9, 0.9] },
    { p: "bistroSet", v: { chairs: 2 }, at: [5, 25.4], solid: [0.9, 0.9] },
    { p: "planterTrough", v: { w: 3, d: 0.7 }, at: [9.6, 21.5], r: 90, solid: [3, 0.7] },
    { p: "planterTrough", v: { w: 3, d: 0.7 }, at: [20.4, 21.5], r: 90, solid: [3, 0.7] },
    { p: "giantBag", at: [22.9, 23.2], solid: [2, 1.6], use: { prompt: "Take a photo", say: ["You pose with the bag. It holds more than your bankroll.", "Eleven people have fallen off this. Twelve, counting the photographer."] } },
    ...[20.1, 21.5, 22.9].map((z) => ({ p: "massageChair", at: [27.2, z], r: -90, solid: [0.9, 1.2], use: { prompt: "Sit down", say: ["One dollar a minute. It finds the knot, then your wallet.", "The chair says to relax. The chair has a tip screen."] } })),
    ...["cross", "invaders", "beat"].map((game, i) => ({ p: "arcadeUpright", v: { game }, at: [27.15, 24.85 + i * 1.05], r: -90, solid: [1, 0.9], use: { prompt: "Play the arcade", encounter: "arcade" } })),
    { p: "kiosk", v: { title: "DIRECTORY", c: 0xc9607e, line: "You are here" }, at: [18.4, 24.4], solid: [0.8, 0.7], use: { prompt: "Read directory", say: ["You are here. The exit is past the shops. All of them.", "Sky Bridge: north door. Lottery: west. Bag check: east."] } },
    { p: "planterTrough", v: { w: 2.4, d: 0.7 }, at: [10.8, 27.3], solid: [2.4, 0.7] },
    { p: "planterTrough", v: { w: 2.4, d: 0.7 }, at: [20.2, 27.3], solid: [2.4, 0.7] },
  ],
  signs: [
    { text: "The Shoppes at Mandalay Place", at: [15.5, 3.35, 2.2], h: 0.42, max: 3.8 },
  ],
  crowd: guests("place", [
    { path: [[10.2, 25], [10.2, 8.2], [15.5, 8.8], [20.9, 8.2], [20.9, 25]] }, { path: [[21.8, 12.5], [21.8, 5], [9.6, 5], [9.6, 12.5]], theme: "formal" },
    { at: [12.4, 13], r: -90, pose: "sit", y: 0.02 }, { at: [18.6, 14.1], r: 90, pose: "sit", y: 0.02 },
    { at: [15.6, 16.8], r: 180 }, { at: [6.18, 21.8], r: -90, pose: "sit" }, { at: [7.4, 24.4], r: 180, pose: "drink" },
    { at: [3, 8.3], r: 0, theme: "pool" }, { at: [24.9, 19.3], r: 180, theme: "strip" }, { at: [5.4, 19.4], r: 180, theme: "strip" },
    { at: [27, 21.5], r: -90, pose: "sit" }, { at: [22.4, 25], r: 180, pose: "wave", theme: "strip" },
  ]),
};

/** Glazed bays down one side of the bridge, skipping the door tile. */
const bays = (x, r, from, to) => Array.from({ length: (to - from) / 2 }, (_, i) => ({ p: "bridgeBay", v: { w: 2, rib: i % 2 === 0 }, at: [x, from + 1 + i * 2], r }));
const view = (kind, x, z, extra = {}) => ({ p: "skyline", v: { kind }, at: [x, z], y: -0.4, ...extra });

const sky_bridge = {
  theme: {
    base: "night", hours: false, wallHeight: -0.45, cap: 0x120a20, doorFrames: false, door: 0xffc27a, trim: 0xc8923e, reflections: 0.8, lamps: 0.75,
    patches: [{ floor: "blackMarble", x: 13, y: 2, w: 4, h: 26 }, { floor: "border", x: 11, y: 2, w: 1, h: 26 }, { floor: "border", x: 18, y: 2, w: 1, h: 26 }],
    key: { color: 0xffd2a4, intensity: 1.5, dir: [-0.5, 1, 0.5] }, ambient: { sky: 0xb8a8f0, ground: 0x6a4450, intensity: 0.95 },
    cam: { pitch: 48, dist: 16, fov: 36 },
  },
  props: [
    ...bays(11, 90, 2, 14), ...bays(11, 90, 15, 27), ...bays(19, -90, 2, 28),
    { p: "bridgeBay", v: { w: 1, rib: false }, at: [11, 27.5], r: 90 },
    { p: "bridgePortal", at: [15, 2] },
    { p: "doorway", at: [15.5, 2.02] }, { p: "doorway", at: [11, 14.5], r: 90 }, { p: "bridgeSpur", v: { len: 4 }, at: [10.8, 14.5], r: 90 },
    { p: "cityGround", v: { w: 11, road: 1.6, side: -1 }, at: [5.4, 11], y: -0.4 }, { p: "cityGround", v: { w: 11, road: 3, side: 1 }, at: [24.6, 11], y: -0.4 }, { p: "cityGround", v: { w: 11, road: 5.5, side: 1 }, at: [15, 11], y: -0.42 },
    { p: "cityTraffic", at: [9.3, 11], y: -0.4 }, { p: "cityTraffic", at: [22.1, 11], y: -0.4 },
    view("pyramid", 4.2, 14.5), view("goldTower", 4.4, 23.6, { s: 0.95 }), view("castle", 4.6, 6.4, { r: 15 }), view("needle", 1.2, 9.6, { s: 0.8 }), view("block", 2.4, 19.4),
    view("emeraldTower", 26, 20.4, { r: -15 }), view("roseTower", 25.4, 9.4), view("wheel", 26, 14.6, { r: -20 }), view("needle", 28.4, 6.4), view("block", 25.4, 25, { r: -10 }), view("block", 25.2, 4.6, { r: 8 }), view("block", 28.4, 17.4, { r: -90 }), view("emeraldTower", 5, -2.6, { r: 20 }), view("roseTower", 1.6, -1), view("goldTower", 25.4, -3, { s: 0.8 }), view("block", 11.6, -3.6), view("block", 18.6, -4),
    ...[[7.4, 19.6], [7.3, 9.4], [24.3, 12], [24.2, 17.4], [24.2, 22.8]].map(([x, z]) => view("palms", x, z)),
    { p: "movingWalkway", v: { len: 7.5 }, at: [15, 8.6], solid: [2.2, 8], use: { prompt: "Ride walkway", say: ["It moves at the exact speed of someone reconsidering.", "Please hold the handrail. Everyone before you did."] } },
    { p: "movingWalkway", v: { len: 7.5 }, at: [15, 21.4], solid: [2.2, 8], use: { prompt: "Ride walkway", say: ["Walking on it is legal. Passing people on it is personal.", "End of the walkway in one hundred feet. Then more hallway."] } },
    { p: "buskerPitch", at: [15.5, 14.7] }, { p: "buskerAmp", at: [14.4, 14.4], solid: [0.8, 1] }, { p: "heldGuitar", at: [15.5, 14.5] },
    ...[[11.6, 6], [11.6, 18.5], [11.6, 23.5]].map((at) => ({ p: "planterTrough", v: { w: 2.4, d: 0.6 }, at, r: 90, solid: [2.4, 0.7] })),
    ...[[18.4, 8.5], [18.4, 13.5], [18.4, 21]].map((at) => ({ p: "planterTrough", v: { w: 2.4, d: 0.6 }, at, r: 90, solid: [2.4, 0.7] })),
    ...[[11.7, 9.5, 90], [11.7, 21, 90], [18.3, 11, -90], [18.3, 18, -90], [18.3, 24, -90]].map(([x, z, r]) => ({ p: "teakBench", v: { w: 1.8 }, at: [x, z], r, solid: [1.8, 0.6], ...(z === 11 ? { use: { prompt: "Sit down", say: "You sit. The Strip keeps going without you. Rude." } } : {}) })),
    { p: "viewfinder", at: [11.6, 11.8], r: 90, solid: [0.7, 0.7], use: { prompt: "View Luxor", say: ["Fifty cents. You can see the beam, and one man asleep near it.", "Built in thirty months. The original took longer and has fewer buffets."] } },
    { p: "viewfinder", at: [18.4, 15.8], r: -90, solid: [0.7, 0.7], use: { prompt: "View the Strip", say: ["The wheel turns once every thirty minutes, like your luck.", "You find your hotel window. You left the light on."] } },
    { p: "viewfinder", at: [18.4, 5.8], r: -90, solid: [0.7, 0.7], use: { prompt: "View the Strip", say: "Traffic is stopped both ways. The billboards are not." } },
    { p: "wayfinder", v: { ways: [["Luxor Atrium", "left"], ["Convention", "up"], ["Shoppes", "down"]] }, at: [12.5, 12.7], solid: [0.7, 0.7], use: { prompt: "Read the signs", say: "Luxor left, convention ahead, Shoppes behind. No clocks in any direction." } },
    { p: "wayfinder", v: { ways: [["Convention", "up"], ["Shoppes", "down"]] }, at: [17.6, 26.3], solid: [0.7, 0.7], use: { prompt: "Read the signs", say: "Convention Center: straight on. Comfortable shoes: sold behind you." } },
    { p: "kiosk", v: { title: "TRAM", c: 0xff9a5a, line: "Next: 4 min" }, at: [12.3, 26.4], solid: [0.8, 0.7], use: { prompt: "Check the tram", say: ["Next tram: 4 minutes. It has been 4 minutes for an hour.", "Tram to Excalibur. Bring a sword or a stroller."] } },
    { p: "planter", v: { kind: "palm" }, at: [11.7, 3.1], solid: [0.8, 0.8] }, { p: "planter", v: { kind: "palm" }, at: [18.3, 3.1], solid: [0.8, 0.8] },
  ],
  signs: [{ text: "Luxor Atrium", at: [11.35, 2.95, 14.5], h: 0.36, r: 62, color: 0xffd9a0 }],
  crowd: guests("bridge", [
    { path: [[14.38, 25], [14.38, 4.8]], speed: 2.1 }, { path: [[15.62, 4.9], [15.62, 12.4]], speed: 1.4 }, { path: [[12.8, 26], [12.8, 13.8], [17.2, 13.8], [17.2, 4.6], [17.2, 25.4]] },
    { path: [[17.4, 25.4], [17.4, 5]], theme: "strip" }, { at: [18.2, 11.3], r: -90, pose: "sit", y: 0.02 }, { at: [18.2, 24.3], r: -90, pose: "sit", y: 0.02 }, { at: [11.8, 9.2], r: 90, pose: "sit", y: 0.02 },
    { at: [14.5, 16.9], r: 170, theme: "strip" }, { at: [16.7, 16.7], r: 200, pose: "dance", theme: "strip" }, { at: [17.8, 5.8], r: 90 }, { at: [12.2, 11.8], r: -90, theme: "strip" },
  ]),
};

const booth = (kind, x, z, use) => ({ p: "expoBooth", v: { kind }, at: [x, z], solid: [4.6, 3], use });
const banner = (title, line, x, z, c, c2, r = 0) => ({ p: "rollBanner", v: { title, line, c, c2 }, at: [x, z], r, solid: [0.9, 0.5] });

const convention_center = {
  theme: {
    base: "hotel", wallHeight: 3.6, cove: 0xa8d8ff, sconce: null, trim: 0xc8a050,
    patches: [{ floor: "blackMarble", x: 14, y: 6, w: 3, h: 22 }], lamps: 0.8,
  },
  npcs: { badge_barry: { x: 20, y: 21, direction: "down" }, vendor_val: { x: 5, y: 20, direction: "down" } },
  props: [
    { p: "keynoteStage", at: [15, 3.75], solid: [12, 3.5], use: { prompt: "Heckle keynote", say: ["\"Next slide, please.\" It is the same slide.", "The robot thanks you for your feedback and forgets it.", "The chart goes up. The label says it is a drawing."] } },
    ...[7.5, 8.7, 9.9, 11.1].flatMap((z) => [11.2, 19.8].map((x) => ({ p: "chairRow", v: { n: 4 }, at: [x, z], solid: [4, 0.8] }))),
    booth("dental", 4.7, 8, { prompt: "Meet the molar", say: ["The molar turns to face you. It knows about the coffee.", "Free floss with every confession.", "Four thousand hygienists, one hotel bar. Every glass was rinsed twice."] }),
    booth("robotics", 25.3, 8, { prompt: "Watch the demo", say: ["The arm lifts the cube. The arm puts back the cube. Applause.", "\"It learned that in only nine thousand hours.\""] }),
    booth("trading", 9.6, 15.3, { prompt: "Trade the markets", encounter: "trading_desk" }),
    booth("predictions", 21.4, 15.3, { prompt: "Trade the odds", encounter: "predictions" }),
    booth("swag", 4.9, 20.4, { npc: "vendor_val", prompt: "Take a pen" }),
    booth("finance", 26, 20.4, { prompt: "Pet the piggy", say: ["The pig is audited annually.", "\"We do not hide losses. We amortize them.\""] }),
    { p: "demoPod", at: [9.3, 19.3], solid: [1.6, 1.6], use: { prompt: "Ask what it is", say: ["\"It's a platform.\" For what? \"For platforms.\"", "It hovers. That is the whole pitch, and it raised nine million."] } },
    { p: "demoPod", v: { c: 0xff8ae0, text: "PRE-ORDER" }, at: [12.4, 19.3], solid: [1.6, 1.6] },
    { p: "prizeWheel", at: [18.7, 19], solid: [1.6, 1], use: { prompt: "Spin the wheel", say: ["You win a call. The call is about scheduling a call.", "A pen. There are four thousand more where that came from.", "Tote bag. It contains a smaller tote bag."] } },
    { p: "planterTrough", v: { w: 3, d: 0.7 }, at: [5.6, 2.6], solid: [3, 0.7] }, { p: "planterTrough", v: { w: 3, d: 0.7 }, at: [24.4, 2.6], solid: [3, 0.7] },
    { p: "badgeDesk", at: [20.2, 22.6], solid: [5, 1], use: { npc: "badge_barry", prompt: "Get a badge" } },
    { p: "rope", v: { n: 4, c: 0x2c5a8a }, at: [20.2, 24.6], solid: [3.2, 0.3] },
    { p: "coffeeCart", at: [10.6, 22.4], solid: [2.2, 1], use: { prompt: "Buy a coffee", encounter: "hotel_dining" } },
    { p: "bistroSet", v: { chairs: 2, c: 0x2c5a8a }, at: [8.7, 24.6], solid: [0.9, 0.9] }, { p: "bistroSet", v: { chairs: 3, c: 0x2c5a8a }, at: [11.8, 25.2], solid: [0.9, 0.9] },
    { p: "sofa", v: { w: 2.6, c: 0x24406e }, at: [3.9, 24.2], solid: [2.6, 0.8] }, { p: "sofa", v: { w: 2, c: 0x24406e }, at: [2.8, 26], r: 90, solid: [2, 0.8] }, { p: "cocktailTable", at: [4.6, 25.8], solid: [0.8, 0.8] },
    { p: "sofa", v: { w: 2.6, c: 0x5a2a6a }, at: [26, 24.6], solid: [2.6, 0.8] }, { p: "cocktailTable", at: [25.6, 26], solid: [0.8, 0.8] },
    { p: "kiosk", v: { title: "AGENDA", c: 0x4a8ae0, line: "All times TBD" }, at: [17.9, 26], solid: [0.8, 0.7], use: { prompt: "Read the agenda", say: ["9:00 Keynote. 10:00 Keynote, cont. 11:00 Apology.", "2:00 Panel: \"Should This Have Been an Email?\" (4 hrs)"] } },
    banner("SHOE|LEATHER|SUMMIT", "Hall C|bring your own|mallet", 2.7, 11.4, 0x8a4a24, 0x3a1a14), banner("FLOSS|LIKE NO ONE|IS WATCHING", "someone is|watching", 7.7, 10.4, 0x2fa8b0, 0x0f4a5c),
    banner("DISRUPT|LUNCH", "wraps served|until noon", 22.3, 10.6, 0xc83a7a, 0x4a1a5a), banner("BLOCKCHAIN|OF CUSTODY", "a talk for|lawyers", 27.3, 11.4, 0x2a4ab0, 0x14204a),
    banner("WELCOME|ATTENDEES", "and whoever|you are", 13.2, 26.2, 0x5a1e78, 0x17606a), banner("ULTRA|ARENA", "← fights that|end on time", 2.8, 17.6, 0x8a1c34, 0x2a0a18),
    ...[[2.8, 3], [27.2, 3], [2.8, 13.3], [27.2, 13.4], [27.2, 17.8], [13.2, 12.9], [17.8, 12.9], [22.8, 27.2], [7, 27.2]].map((at) => ({ p: "planter", v: { kind: "palm", c: 0x24406e }, at, solid: [0.8, 0.8] })),
    { p: "chandelier", v: { r: 0.9, tiers: 3, c: 0xe8f0ff }, at: [5.6, 3.2], y: 3.2 }, { p: "chandelier", v: { r: 0.9, tiers: 3, c: 0xe8f0ff }, at: [24.4, 3.2], y: 3.2 },
  ],
  signs: [{ text: "Exhibits A to M", at: [5.4, 2.5, 2.08], h: 0.5 }, { text: "Exhibits N to Z", at: [24.6, 2.5, 2.08], h: 0.5 }],
  crowd: guests("expo", [
    ...[[9.7, 7.5], [12.7, 8.7], [10.7, 9.9], [18.3, 7.5], [21.3, 8.7], [19.3, 9.9], [20.3, 11.1]].map((at) => ({ at, r: 180, pose: "sit", y: 0.06, theme: "formal" })),
    { at: [11.8, 3.9], r: 0, y: 0.5, pose: "deal", theme: "formal" }, { at: [18.2, 3.9], r: 0, y: 0.5, pose: "serve", theme: "formal" },
    { at: [10.8, 15.2], r: 0, y: 0.06, theme: "formal" }, { at: [22.6, 15.2], r: 0, y: 0.06, pose: "deal", theme: "formal" },
    { path: [[15.5, 26], [15.5, 13.4], [7.2, 13], [7.2, 17.6], [15.5, 18.4]] }, { path: [[23.8, 18], [6.8, 18], [6.8, 12.6], [23.8, 12.6]], theme: "formal" }, { at: [18.9, 25.2], r: 90 }, { at: [8.7, 25.3], r: 180, pose: "drink" },
  ]),
};

const seats = (x, z, r, n = 4) => ({ p: "chairRow", v: { n, c: 0x8a1c30 }, at: [x, z], r, solid: [n, 0.8] });

const ultra_arena = {
  theme: {
    base: "club", wall: "nightclub", wallHeight: 3.6, cove: 0xff5a5a, door: 0xffb25e, trim: 0xc8923e, sconce: null,
    floors: { LOBBY: "blackMarble", FELT: "parquet" }, patches: [{ floor: "onyxRunner", x: 14, y: 20, w: 3, h: 8 }],
    key: { color: 0xffdcc0, intensity: 1.35 }, ambient: { sky: 0xb8a8f0, ground: 0x6a3040, intensity: 1.2 },
  },
  npcs: { merch_marge: { x: 4, y: 22, direction: "down" }, arena_usher: { x: 17, y: 22, direction: "down" } },
  props: [
    { p: "walkoutJumbotron", at: [15, 3.7], solid: [7, 3.4] },
    { p: "boxingRing", at: [15, 12.1], solid: [7, 7], use: { prompt: "Bet the fight", encounter: "fight_night" } },
    { p: "arenaStand", v: { n: 10, rows: 4, side: "red", seed: 2 }, at: [6.7, 3.9], solid: [9, 3.6] },
    { p: "arenaStand", v: { n: 10, rows: 4, side: "blue", seed: 5 }, at: [23.3, 3.9], solid: [9, 3.6] },
    { p: "arenaStand", v: { n: 13, rows: 4, side: "red", seed: 9 }, at: [3.9, 13.2], r: 90, solid: [11.6, 3.6] },
    { p: "arenaStand", v: { n: 8, rows: 4, side: "blue", seed: 4 }, at: [26.1, 10], r: -90, solid: [7.2, 3.6] },
    { p: "lightTower", v: { aim: 1 }, at: [10.3, 7.4], solid: [0.9, 0.9] }, { p: "lightTower", v: { aim: -1 }, at: [19.7, 7.4], solid: [0.9, 0.9] },
    seats(8.6, 12.1, -90), seats(7.4, 12.1, -90), seats(21.4, 12.1, 90), seats(22.6, 12.1, 90),
    seats(9.6, 18.4, 0), seats(20.4, 18.4, 0),
    { p: "ringsideTable", at: [15, 16.9], solid: [3.4, 0.9], use: { prompt: "Bet the fight", encounter: "fight_night" } },
    ...[10.5, 12.5, 14.5, 16.5, 18.5].map((x, i) => ({ p: "turnstile", v: { arms: i < 4 }, at: [x, 20.5], solid: [0.7, 1] })),
    { p: "rope", v: { n: 4 }, at: [8.5, 20.5], solid: [3.2, 0.4] }, { p: "rope", v: { n: 4 }, at: [20.5, 20.5], solid: [3.2, 0.4] },
    { p: "merchStand", at: [4.7, 22.6], solid: [5, 2.8], use: { npc: "merch_marge", prompt: "Browse merch" } },
    { p: "concessionStand", at: [25.3, 22.6], solid: [5, 2.8], use: { prompt: "Order food", encounter: "hotel_dining" } },
    ...[10.4, 11.6].map((x) => ({ p: "kiosk", v: { title: "FIGHT BETS", c: 0xe0484a, line: "Tap to bet" }, at: [x, 23.4], solid: [0.8, 0.7], use: { prompt: "Bet the fight", encounter: "fight_night" } })),
    { p: "kiosk", v: { title: "TICKETS", c: 0x4a8ae0, line: "Upgrade seat" }, at: [19.6, 23.4], solid: [0.8, 0.7], use: { prompt: "Upgrade seats", say: ["Ringside: $2,400. Includes the sweat.", "Your section is behind a pillar. The pillar is also sold out."] } },
    { p: "rollBanner", v: { title: "TONIGHT|SULLIVAN|VS PETE", line: "twelve rounds|or a nap", c: 0xb3263e, c2: 0x1a2f6a }, at: [27, 17.8], solid: [0.9, 0.5] },
    { p: "rollBanner", v: { title: "NEXT WEEK|HYGIENISTS|ON ICE", line: "one night only|for a reason", c: 0x17808a, c2: 0x1a1450 }, at: [24.9, 17.8], solid: [0.9, 0.5] },
    ...[[13.2, 26.8], [17.8, 26.8], [2.8, 26.8], [27.2, 26.8], [2.8, 20]].map((at) => ({ p: "planter", v: { kind: "palm", c: 0x6a1828 }, at, solid: [0.8, 0.8] })),
    { p: "arenaTunnel", at: [24.6, 15.5], r: -90 },
    { p: "beltCase", at: [9.8, 25.4], solid: [1.4, 1.2], use: { prompt: "View the belt", say: ["Eleven pounds of gold plate. Nine have pawned it.", "The plaque lists every champion and the line they failed to cover."] } },
    { p: "punchMachine", at: [21.6, 23.6], solid: [1, 1], use: { prompt: "Throw a punch", say: ["212. The machine suggests cocktails instead.", "404. Fist not found.", "731! Your hand files a complaint."] } },
    { p: "teakBench", v: { w: 2.4 }, at: [6.4, 26.9], solid: [2.4, 0.6] }, { p: "teakBench", v: { w: 2.4 }, at: [21, 26.9], solid: [2.4, 0.6] },
    { p: "bistroSet", at: [24.7, 26.2], solid: [2, 1] },
  ],
  signs: [{ text: "Section 101", at: [6.7, 3.2, 2.05], h: 0.42, color: 0xff9a9a }, { text: "Section 119", at: [23.3, 3.2, 2.05], h: 0.42, color: 0x9ac0ff }],
  crowd: guests("arena", [
    { at: [15, 11], r: 0, y: 0.96, theme: "formal", look: { outfit: "dealer", color: 0x15101c, accent: 0x15101c, hairstyle: "bald" }, pose: "guard" },
    { at: [8.6, 10.6], r: 90, pose: "sit", y: 0.06, theme: "formal" }, { at: [8.6, 12.6], r: 90, pose: "cheer" }, { at: [7.4, 13.6], r: 90, pose: "sit", y: 0.06 },
    { at: [21.4, 11.6], r: -90, pose: "sit", y: 0.06, theme: "formal" }, { at: [21.4, 13.6], r: -90, pose: "cheer", theme: "formal" }, { at: [22.6, 10.6], r: -90, pose: "sit", y: 0.06 },
    { at: [10.1, 18.2], r: 180, pose: "sit", y: 0.06 }, { at: [18.9, 18.1], r: 180, pose: "cheer" }, { at: [20.9, 18.2], r: 180, pose: "sit", y: 0.06 },
    { at: [7.4, 11.6], r: 90, pose: "sit", y: 0.06, theme: "club" }, { at: [22.6, 12.6], r: -90, pose: "cheer", theme: "club" }, { at: [8.1, 18.1], r: 180, pose: "cheer", theme: "strip" }, { at: [21.9, 18.2], r: 180, pose: "sit", y: 0.06, theme: "strip" },
    { at: [15.4, 16.1], r: 0, pose: "deal", theme: "formal" }, { path: [[15.5, 26], [15.5, 22.2], [8.6, 21.9], [8.4, 25.4], [12.4, 25.8]] }, { path: [[22.4, 25.4], [12.2, 24.8], [20.6, 22]], theme: "strip" }, { at: [26.8, 24.8], r: 180, theme: "strip" },
  ]),
};

export const ATTRACTION_ROOMS = { mandalay_place, sky_bridge, convention_center, ultra_arena };
