/** Nightlife wing: two bars, a cabaret that takes markets seriously, and a blues hall with its green room. */

/** `n` copies of an item spaced `step` tiles apart along X or Z. */
const row = (item, n, step, axis = 0) => Array.from({ length: n }, (_, i) => ({ ...item, at: item.at.map((v, k) => (k === axis ? v + i * step : v)) }));

const betty_bar = {
  theme: {
    base: "wood", wallHeight: 3.7, cove: 0xff4f9a, sconce: null, door: 0xff8ac0, trim: 0xc87a9a,
    floors: { CARPET: "parquet" },
    patches: [{ floor: "blackMarble", x: 14, y: 16, w: 3, h: 12 }],
    key: { color: 0xffe0d8, intensity: 1.1 }, ambient: { sky: 0xffc8dc, ground: 0x4a2030, intensity: 0.9 },
  },
  npcs: { barkeep_betty: { x: 15, y: 5, direction: "down", schedule: { dawn: { x: 12, y: 18 } } } },
  props: [
    { p: "checkerFloor", v: { w: 12, d: 8 }, at: [15, 12] },
    { p: "nicheBackbar", v: { plate: true }, at: [15, 4.02], solid: [11, 1.2] },
    { p: "rollBar", v: { cake: true }, at: [15, 6.5], solid: [11, 0.9], use: { prompt: "Order a drink", encounter: "bar_betty" } },
    ...row({ p: "stool", v: { c: 0xc8325e, back: false }, at: [10.4, 7.4] }, 8, 1.3),
    { p: "jukebox", at: [7.6, 4.62], s: 1.35, solid: [1.7, 1], use: { prompt: "Pick a song", speaker: "Jukebox", say: ["B-17: Bust at 22. It skips at the good part.", "It takes quarters, chips and one very specific Cypriot coin.", "Somebody queued Late Checkout eleven times. Respect."] } },
    { p: "dartCabinet", at: [22.7, 4.02], use: { prompt: "Throw darts", speaker: "Dartboard", area: [21.9, 4, 23.5, 5.4], say: ["Triple 20, then the wall, then the wall.", "Bullseye. Nobody was looking.", "House rule: the dart in the ceiling stays in the ceiling."] } },
    // Dance floor and the pool table
    { p: "poolTable", at: [18.4, 12.6], solid: [2.8, 1.6], use: { prompt: "Rack them up", speaker: "Betty", say: ["Loser buys. Winner also buys. It's that kind of bar.", "You called the corner pocket. You did not specify the table.", "The 8 ball went in early. Classic leverage."] } },
    { p: "cocktailTable", at: [12.7, 10.7], solid: [0.7, 0.7] },
    { p: "stool", v: { c: 0x1f8a90 }, at: [13.6, 10.7], r: 90 },
    { p: "cocktailTable", at: [11.4, 14], solid: [0.7, 0.7] },
    { p: "stool", v: { c: 0x1f8a90 }, at: [10.5, 14], r: -90 }, { p: "stool", v: { c: 0x1f8a90 }, at: [12.3, 14], r: 90 },
    // Booths, wall side out
    ...row({ p: "dinerBooth", at: [6, 9.2], solid: [1.9, 2.6], use: { prompt: "Slide in", speaker: "Betty", say: ["Menus are under the ketchup. So is the specials board.", "The cherry pie is real. The calorie count is a market estimate."] } }, 3, 2.75, 1),
    ...row({ p: "dinerBooth", v: { c: 0x1f8a90, c2: 0xd8e4dc }, at: [24, 9.2], r: 180, solid: [1.9, 2.6] }, 3, 2.75, 1),
    { p: "pinball", v: { kind: "neon" }, at: [24.2, 18], r: -90, solid: [0.8, 1.4], use: { prompt: "Play pinball", speaker: "Degen Ball", say: ["TILT. You barely touched it. Allegedly.", "High score: 1,337,420, by BTY. Every line of it is BTY."] } },
    { p: "pinball", v: { kind: "reef" }, at: [24.2, 19.2], r: -90, solid: [0.8, 1.4] },
    { p: "pinball", v: { kind: "ranch" }, at: [24.2, 20.4], r: -90, solid: [0.8, 1.4] },
    // Tail-fin lounge
    { p: "loungeRug", v: { w: 6, d: 4.4, c: 0x1f6a70, c2: 0xf0c878, c3: 0x3a1028 }, at: [9.6, 21.8] },
    { p: "tailfinSofa", at: [9.6, 20.6], solid: [2.9, 1.2], use: { prompt: "Sit in the Caddy", speaker: "Betty", say: ["She came off Route 66 in two pieces. This is the fun one.", "No, it doesn't start. It has never needed to."] } },
    { p: "cocktailTable", at: [9.6, 22.6], solid: [0.7, 0.7] },
    { p: "sofa", v: { w: 1, c: 0x1f8a90 }, at: [7.3, 22.4], r: 80, solid: [1, 0.8] }, { p: "sofa", v: { w: 1, c: 0x1f8a90 }, at: [11.9, 22.4], r: -80, solid: [1, 0.8] },
    { p: "photoBooth", at: [5.55, 24.2], r: 90, solid: [2, 1], use: { prompt: "Take photos", speaker: "Photo Booth", say: ["Four poses, four chips, no refunds. You blinked in three.", "The machine keeps a copy. The machine keeps every copy."] } },
    { p: "popcornCart", at: [5.8, 18.6], r: 60, solid: [0.9, 0.8], use: { prompt: "Grab popcorn", speaker: "Popcorn Cart", say: ["Free, salted, and engineered to sell drinks.", "You take a modest handful. Then the bag."] } },
    // Shuffleboard and high-tops by the pinball
    { p: "shuffleboard", at: [19.9, 21.7], solid: [4.6, 0.9], use: { prompt: "Slide a puck", speaker: "Shuffleboard", say: ["Three points, if you ignore the floor. The floor counts too.", "Betty's record is 21-0. Betty was asked to stop."] } },
    ...[[19.6, 18.6], [18.9, 24.6], [22.4, 24.6]].flatMap(([x, z]) => [
      { p: "cocktailTable", at: [x, z], solid: [0.7, 0.7] },
      { p: "stool", v: { c: 0xc8325e }, at: [x - 0.85, z], r: -90 }, { p: "stool", v: { c: 0xc8325e }, at: [x + 0.85, z], r: 90 },
    ]),
    { p: "cocktailTable", at: [10, 25.6], solid: [0.7, 0.7] }, { p: "stool", v: { c: 0x1f8a90 }, at: [9.15, 25.6], r: -90 }, { p: "stool", v: { c: 0x1f8a90 }, at: [10.85, 25.6], r: 90 },
    { p: "planter", v: { kind: "palm" }, at: [5.7, 27.2], solid: [0.8, 0.8] }, { p: "planter", v: { kind: "palm" }, at: [24.3, 27.2], solid: [0.8, 0.8] }, { p: "planter", v: { kind: "fern" }, at: [12.9, 27.2], solid: [0.8, 0.8] }, { p: "planter", v: { kind: "fern" }, at: [18.1, 27.2], solid: [0.8, 0.8] },
    { p: "neonSign", v: { shape: "flamingo" }, at: [5.6, 9.2], r: 38, y: 2.35 }, { p: "neonSign", v: { shape: "martini" }, at: [5.6, 11.95], r: 38, y: 2.35 }, { p: "neonSign", v: { shape: "star" }, at: [5.6, 14.7], r: 38, y: 2.35 },
    { p: "neonSign", v: { shape: "heart" }, at: [24.4, 9.2], r: -38, y: 2.35 }, { p: "neonSign", v: { shape: "eightball" }, at: [24.4, 11.95], r: -38, y: 2.35 }, { p: "neonSign", v: { shape: "martini" }, at: [24.4, 14.7], r: -38, y: 2.35 },
    { p: "neonSign", v: { shape: "flamingo", s: 0.8 }, at: [5.9, 4.1], y: 2 },
  ],
  signs: [
    { text: "Betty's", at: [15, 2.4, 4.42], h: 1.2, style: "neon", color: 0xff3a86, boost: 1.05 },
    { text: "Tilt Alley", at: [23.95, 2.45, 17.1], h: 0.62, style: "neon", color: 0x2ad8d0, back: 0x140a18, boost: 1.05, light: false },
  ],
  crowd: [
    { at: [11.7, 7.35], r: 180, pose: "sit", y: 0.24 }, { at: [18.2, 7.35], r: 180, pose: "sit", y: 0.24, theme: "club" },
    { at: [6.1, 8.35], pose: "sit", y: 0.12 }, { at: [6.1, 12.8], r: 180, pose: "sit", y: 0.12 }, { at: [23.8, 13.85], pose: "sit", y: 0.12 },
    { at: [16.4, 13.2], r: 90, pose: "drink", theme: "strip" }, { at: [18.9, 14.2], r: 180, theme: "strip" },
    { at: [10.4, 11.9], r: 60, pose: "dance" }, { at: [23, 18], r: 90, pose: "play", theme: "strip" }, { at: [9, 20.75], pose: "sit", y: 0.24 }, { at: [21.3, 22.7], r: 180, theme: "strip" },
    { path: [[14.6, 25], [14.6, 17.4], [21.8, 17.2], [14.6, 17.4]] },
  ],
};

const FIRESIDE = (x) => [
  { p: "loungeRug", v: { w: 4.4, d: 4.6, c: 0x1c2c4a, c2: 0xd09a4a, c3: 0x0e1428 }, at: [x, 19.1] },
  { p: "sofa", v: { w: 3, c: 0x2a4a78 }, at: [x, 17.4], solid: [3, 0.8] },
  { p: "fireTable", at: [x, 19.1], solid: [2, 0.9] },
  { p: "sofa", v: { w: 3, c: 0x2a4a78 }, at: [x, 20.8], r: 180, solid: [3, 0.8] },
];

const skyfall_lounge = {
  // The window wall opens onto a model of the Strip, so the solid rows behind it become night sky.
  tiles: [{ tile: "GLASS", x: 4, y: 1, w: 22, h: 3 }],
  noSconce: [[4, 25, 1, 1]],
  theme: {
    base: "casino", wall: "hotel", wallHeight: 4.2, cove: 0xffa860, trim: 0xb08a50,
    patches: [{ floor: "onyxRunner", x: 14, y: 15, w: 3, h: 13 }],
    key: { color: 0xcdd4ff, intensity: 1.15 }, ambient: { sky: 0xaab8ff, ground: 0x4a2c30, intensity: 0.95 },
    sky: { top: 0x070714, mid: 0x070714, low: 0x070714 }, fog: { color: 0x070714, near: 26, far: 60 },
  },
  npcs: { sommelier_sy: { x: 15, y: 12, direction: "down" } },
  props: [
    { p: "skylineWindow", at: [15, 4.1], use: { prompt: "Look out", speaker: "Skyfall", area: [12.5, 4, 17.5, 5.2], say: ["Sixty-four floors down, somebody just hit a hand pay. You can feel it.", "From here the whole Strip is one long slot machine.", "The beam off the pyramid is visible from space. So is the resort fee."] } },
    { p: "islandBar", at: [15.5, 11.4], solid: [4.6, 4.6], use: { prompt: "Order a drink", encounter: "bar_skyfall" } },
    { p: "brassTelescope", at: [10.6, 5.8], r: 180, solid: [0.7, 0.7], use: { prompt: "Use telescope", speaker: "Telescope", say: ["Focus. Focus. That is a man arguing with a parking meter.", "You can read the odds board from here. You already missed the line.", "Room 2417 left the curtains open. You look at the pyramid instead."] } },
    { p: "brassTelescope", at: [20.4, 5.8], r: 180, solid: [0.7, 0.7] },
    // Window seats
    ...[7, 23].flatMap((x) => [{ p: "sofa", v: { w: 3, c: 0x2a4a78 }, at: [x, 7.4], r: 180, solid: [3, 0.8] }, { p: "cocktailTable", at: [x, 6.1], solid: [0.7, 0.7] }]),
    ...[12.7, 18.3].flatMap((x) => [{ p: "cocktailTable", at: [x, 6.4], solid: [0.7, 0.7] }, { p: "stool", v: { c: 0x2a4a78 }, at: [x, 7.3] }]),
    // Piano corner and champagne
    { p: "loungeRug", v: { w: 4.6, round: true, c: 0x6a1c34, c2: 0xd8a24a, c3: 0x101a30 }, at: [7.5, 12] },
    { p: "babyGrand", at: [7.9, 12], solid: [2.2, 1.6], use: { prompt: "Request a song", speaker: "Pianist", say: ["He nods, and plays something eight times more expensive.", "Moon River again. The moon tipped him.", "He only takes requests in C and in cash."] } },
    { p: "champagneTower", at: [23, 11.6], solid: [1.1, 1.1], use: { prompt: "Admire the tower", speaker: "Sy", say: ["Thirty-five coupes. One loose elbow. Please.", "The bottom row holds it all up. There's a lesson there, and it's margin."] } },
    { p: "loungeRug", v: { w: 4.6, round: true, c: 0x6a1c34, c2: 0xd8a24a, c3: 0x101a30 }, at: [23, 11.6] },
    { p: "cocktailTable", at: [21.2, 13.4], solid: [0.7, 0.7] }, { p: "cocktailTable", at: [24.8, 13.6], solid: [0.7, 0.7] }, { p: "cocktailTable", at: [24.8, 9.6], solid: [0.7, 0.7] },
    ...FIRESIDE(11.1), ...FIRESIDE(19.9),
    ...[[6.2, 90], [24.8, -90]].flatMap(([x, r]) => row({ p: "velvetBooth", v: { c: 0x7a2444, h: 0.92 }, at: [x, 17.3], r, solid: [2.7, 2.4] }, 3, 3.7, 1)),
    { p: "hostPodium", at: [18, 25.4], solid: [0.9, 0.6], use: { prompt: "Read the list", speaker: "Skyfall", say: ["Your name is on the list. Someone spelled it like a stock ticker.", "Dress code: smart, or winning."] } },
    { p: "rope", v: { n: 3 }, at: [12.9, 25.4] },
    ...[[13.4, 15.2], [17.6, 15.2], [13.4, 23.4], [17.6, 23.4], [4.8, 5.8], [25.2, 5.8], [4.7, 15.4], [25.3, 15.4]].map((at) => ({ p: "candleLanterns", at, solid: [0.6, 0.6] })),
    { p: "planter", v: { kind: "palm" }, at: [4.8, 9.6], solid: [0.8, 0.8] }, { p: "planter", v: { kind: "palm" }, at: [10.2, 27.1], solid: [0.8, 0.8] }, { p: "planter", v: { kind: "palm" }, at: [20.8, 27.1], solid: [0.8, 0.8] },
    { p: "planter", v: { kind: "flowers" }, at: [11.1, 22.6], solid: [0.8, 0.8] }, { p: "planter", v: { kind: "flowers" }, at: [19.9, 22.6], solid: [0.8, 0.8] },
  ],
  signs: [{ text: "Skyfall", at: [15, 3.95, 4.5], h: 0.95, style: "neon", color: 0xff9a2a, boost: 0.95, light: false }],
  crowd: [
    { at: [6.4, 7.25], r: 180, pose: "sit", y: 0.12, theme: "formal" }, { at: [7.6, 7.25], r: 180, pose: "sit", y: 0.12, theme: "formal" }, { at: [10.6, 6.7], r: 180, theme: "formal" },
    { at: [6.45, 12], r: 90, pose: "sit", y: 0.18, theme: "formal", look: { outfit: "tux" } }, { at: [12.95, 12.4], r: 90, pose: "drink", theme: "formal" }, { at: [18.2, 10.6], r: -90, pose: "drink", theme: "formal" },
    { at: [11.8, 17.5], pose: "sit", y: 0.12, theme: "formal" }, { at: [19.2, 17.5], pose: "sit", y: 0.12, theme: "formal" }, { at: [22, 11.3], r: 90, pose: "drink", theme: "formal" },
    { at: [25.65, 21], r: -90, pose: "sit", y: 0.1, theme: "formal" }, { at: [18.3, 7.05], r: 180, pose: "sit", y: 0.24, theme: "formal" },
    { path: [[14.6, 26], [14.6, 15.4], [9, 15.2], [14.6, 15.4]], theme: "formal" }, { path: [[16.6, 16], [22, 15.2], [22.2, 8.6], [22, 15.2]], theme: "formal" },
  ],
};

const gentlemans_club = {
  // The stage backs onto a false wall, close enough to the camera to be seen.
  tiles: [{ tile: "WALL", x: 7, y: 2, w: 16, h: 2 }],
  theme: {
    base: "club", wallHeight: 4.1, floors: { FELT: "blackMarble" }, patches: [{ floor: "blackMarble", x: 10, y: 8, w: 10, h: 8 }], trim: 0xc89048,
    ambient: { sky: 0xe0a0ff, ground: 0x5a1c40, intensity: 0.95 }, key: { color: 0xffc0dc, intensity: 1.15 },
  },
  npcs: {
    club_hostess_viva: { x: 15, y: 14, direction: "down" }, club_bottle_blair: { x: 3, y: 10, direction: "right" },
    club_security_sasha: { x: 19, y: 23, direction: "left" },
  },
  props: [
    { p: "ledgerStage", at: [15, 5.85], solid: [14, 3.6] },
    { p: "ledgerRunway", at: [15, 10.35], solid: [2.8, 5.4], use: { npc: "club_hostess_viva", prompt: "Take a table", area: [13.6, 11, 16.4, 13] } },
    { p: "micStand", at: [15, 11.7], y: 0.5 },
    { p: "chandelier", v: { r: 0.9, tiers: 3, c: 0xffc0dc }, at: [4.6, 4], y: 2.9 }, { p: "chandelier", v: { r: 0.9, tiers: 3, c: 0xffc0dc }, at: [25.4, 4], y: 2.9 },
    // Ringside booths
    ...row({ p: "velvetBooth", at: [10.4, 9.4], r: 90, solid: [2.6, 2.4], use: { npc: "club_hostess_viva", prompt: "Take a booth" } }, 3, 3.05, 1).map((b, i) => (i ? { ...b, use: undefined } : { ...b, use: { prompt: "Sit ringside", speaker: "Viva", say: ["Minimum spend is a mindset. Also four hundred dollars.", "Front row gets splashed with volatility."] } })),
    ...row({ p: "velvetBooth", v: { c: 0x5a2a8a }, at: [19.6, 9.4], r: -90, solid: [2.6, 2.4] }, 3, 3.05, 1),
    // Liquidity bar on the west wall
    { p: "nicheBackbar", v: { w: 7.4, n: 3, c: 0x3a1030, glow: 0xffb45a, glow2: 0x8a2050, neon: 0xffc24a, neon2: 0xff5aa8 }, at: [2.02, 10], r: 90, solid: [7.4, 1.4] },
    { p: "rollBar", v: { w: 7, c: 0x8a1c48, c2: 0xb02a5a, trim: 0xe2ac4a, glow: 0xffb45a }, at: [4.6, 10], r: 90, solid: [7, 0.9], use: { prompt: "Order bottles", encounter: "bar_velvet" } },
    ...row({ p: "stool", v: { c: 0x5a2a8a }, at: [5.6, 7.3], r: 90 }, 5, 1.35, 1),
    // Vault and private felt on the east side
    { p: "loungeRug", v: { w: 3.4, round: true, c: 0x4a1238, c2: 0xe0a24a, c3: 0x16081c }, at: [25.7, 17.6] },
    { p: "sofa", v: { w: 2, c: 0x5a2a8a }, at: [27.45, 20.2], r: -90, solid: [2, 0.8] }, { p: "cocktailTable", at: [26.2, 20.2], solid: [0.7, 0.7] },
    { p: "vaultDoor", at: [27.98, 6], r: -90, solid: [2.9, 0.8], use: { prompt: "Try the vault", speaker: "The Vault", say: ["Reserves: 40% cash, 60% champagne. Fully audited by the champagne.", "The wheel turns. The door does not. Very on brand.", "Combination hint: buy high, sell low."] } },
    { p: "loungeRug", v: { w: 4.4, d: 3.6, c: 0x3a1450, c2: 0xe0a24a, c3: 0x14081c }, at: [24.6, 11] },
    { p: "blackjackTable", v: { felt: "wine", stools: 4 }, at: [24.6, 10.6], solid: [2.6, 1.4], use: { prompt: "Private felt", encounter: "blackjack" } },
    { p: "rope", v: { n: 4 }, at: [24.6, 13.4] },
    { p: "marginPhone", at: [22.6, 15.8], solid: [0.6, 0.6], use: { prompt: "Answer it", speaker: "Margin Desk", say: ["It's for you. It's always for you.", "They'd like a word about your collateral. The word is 'more'.", "You let it ring. The number goes down anyway."] } },
    // Foyer
    { p: "gildedBull", at: [15, 18.7], solid: [2, 1.1], use: { prompt: "Rub the bull", speaker: "The Bull", say: ["For luck, rub the left horn. For a bailout, the right.", "Solid gold plate over solid conviction.", "The bear statue was stolen. By a bear."] } },
    { p: "coatCheck", at: [3, 18.6], r: 90, solid: [3, 1.6], use: { prompt: "Check your coat", speaker: "Coat Check", say: ["Your coat has been rehypothecated. You'll get a similar coat.", "Ticket 0420. Don't lose it; there's a secondary market."] } },
    { p: "champagneTower", at: [25.4, 17.8], solid: [1.1, 1.1], use: { prompt: "Admire the tower", speaker: "Blair", say: ["It's a pyramid. Legally we call it a tower."] } },
    ...[[7.6, 0xb02a5a], [23, 0x5a2a8a]].flatMap(([x, c]) => [
      { p: "loungeRug", v: { w: 5.4, d: 3.8, c: 0x4a1238, c2: 0xe0a24a, c3: 0x16081c }, at: [x, 24.3] },
      { p: "sofa", v: { w: 3, c }, at: [x, 23], solid: [3, 0.8] }, { p: "cocktailTable", at: [x, 24.5], solid: [0.7, 0.7] },
      { p: "sofa", v: { w: 1, c }, at: [x - 2.1, 24.5], r: 80, solid: [1, 0.8] }, { p: "sofa", v: { w: 1, c }, at: [x + 2.1, 24.5], r: -80, solid: [1, 0.8] },
    ]),
    ...[[8.4, 18.2], [10.6, 19.8], [7.4, 20.4], [20, 18.4], [22.6, 20.2]].map((at) => ({ p: "cocktailTable", at, solid: [0.7, 0.7] })),
    ...[[7.55, 18.2, -90], [9.25, 18.2, 90], [10.6, 20.65, 0], [20, 19.25, 0], [23.45, 20.2, 90], [21.75, 20.2, -90]].map(([x, z, r]) => ({ p: "stool", v: { c: 0x5a2a8a }, at: [x, z], r })),
    { p: "hostPodium", v: { c: 0x4a1030, text: "The Ledger", glow: 0xff9ad0 }, at: [18, 25], solid: [0.9, 0.6], use: { prompt: "Check the book", speaker: "The Ledger", say: ["Assets, liabilities, and a third column just labelled 'vibes'.", "Tonight's dress code: business, casual, or business casualty."] } },
    { p: "rope", v: { n: 3, c: 0xe0409a }, at: [12.6, 24.6] }, { p: "rope", v: { n: 3, c: 0xe0409a }, at: [12.6, 26.4] },
    ...[[6.9, 6.8], [23.1, 6.8], [3, 15], [27, 15.6], [3, 26.8], [27, 26.8], [11.4, 27], [20, 27]].map((at, i) => ({ p: "planter", v: { kind: i % 4 < 2 ? "palm" : "fern" }, at, solid: [0.8, 0.8] })),
    ...[[13, 17.3], [17, 17.3], [13, 21.4], [17, 21.4]].map((at) => ({ p: "candleLanterns", at, solid: [0.6, 0.6] })),
  ],
  signs: [

    { text: "Liquidity", at: [3.25, 2.7, 6], h: 0.72, style: "neon", color: 0xff9a2a, back: 0x1a0a1c, boost: 1.05, light: false },
    { text: "Private Felt", at: [26.4, 2.4, 8.3], h: 0.6, style: "neon", color: 0xff4aa8, back: 0x1a0a1c, boost: 1.05, light: false },
  ],
  crowd: [
    { at: [15, 11.15], pose: "play", y: 0.5, theme: "club", look: { outfit: "gown" } }, { at: [11.6, 6.4], pose: "dance", y: 0.5, theme: "formal", look: { outfit: "tux", hat: "fedora" } }, { at: [18.4, 6.4], pose: "dance", y: 0.5, theme: "formal", look: { outfit: "tux", hat: "fedora" } },
    { at: [9.5, 9.4], r: 90, pose: "sit", y: 0.1, theme: "club" }, { at: [9.6, 12.8], r: 90, pose: "sit", y: 0.1, theme: "club" }, { at: [20.5, 12.45], r: -90, pose: "sit", y: 0.1, theme: "club" }, { at: [20.4, 15.1], r: -90, pose: "sit", y: 0.1, theme: "club" },
    { at: [5.6, 8.65], r: -90, pose: "sit", y: 0.24, theme: "club" }, { at: [24.6, 9.4], pose: "deal", theme: "formal", look: { outfit: "dealer" } }, { at: [8.3, 23.15], pose: "sit", y: 0.12, theme: "formal" },
    { at: [24.2, 17.6], r: 90, pose: "drink", theme: "formal" }, { path: [[14.4, 26], [12, 21.6], [12.2, 18], [12, 21.6]], theme: "club" }, { path: [[18, 17.4], [18.4, 21.6], [25.6, 21.6], [18.4, 21.6]], theme: "formal" },
  ],
};

const house_of_blues = {
  // A shallower hall brings the painted backdrop into view from the pit.
  tiles: [{ tile: "WALL", x: 4, y: 4, w: 22, h: 2 }],
  theme: {
    base: "wood", wallHeight: 4.6, cove: 0xffa040, floors: { STAGE: "parquet" },
    patches: [{ floor: "stageBoards", x: 7, y: 10, w: 16, h: 6 }, { floor: "parquet", x: 4, y: 21, w: 9, h: 7 }, { floor: "onyxRunner", x: 14, y: 16, w: 3, h: 12 }],
    key: { color: 0xffc890, intensity: 1.15 }, ambient: { sky: 0xffc8a0, ground: 0x4a1c28, intensity: 0.9 },
  },
  npcs: { hob_stage: { x: 9, y: 12, direction: "right" } },
  props: [
    { p: "bluesStage", at: [15, 8.5], solid: [14, 4.8], use: { prompt: "Play a set", encounter: "house_of_blues", area: [8, 10, 22, 10.9], height: 1.4 } },
    { p: "lightTruss", v: { w: 13.4, h: 4.1 }, at: [15, 6.75] },
    { p: "drumKit", at: [15, 7.55], y: 0.55 },
    { p: "ampStack", at: [12.7, 7], y: 0.55 }, { p: "ampStack", at: [17.3, 7], y: 0.55 },
    { p: "guitarRack", at: [20, 7.6], r: -14, y: 0.55 },
    { p: "uprightPiano", at: [10, 7.9], r: 50, y: 0.55 },
    { p: "micStand", at: [15, 10], y: 0.55 }, { p: "micStand", v: { h: 1.25 }, at: [12.4, 9.8], y: 0.55 }, { p: "micStand", v: { h: 1.25 }, at: [17.8, 9.8], y: 0.55 },
    { p: "paTower", at: [7.2, 10], r: 8, solid: [1, 0.9] }, { p: "paTower", at: [22.8, 10], r: -8, solid: [1, 0.9] },
    { p: "bluesBalcony", at: [4.88, 10.1], r: 90, solid: [7, 1.7] }, { p: "bluesBalcony", at: [25.12, 10.1], r: -90, solid: [7, 1.7] },
    { p: "folkFloor", v: { w: 7, d: 4, kind: "sun", tone: 1 }, at: [15, 13.4] },
    // Rhythm & Riffs bar, east wall
    { p: "nicheBackbar", v: { w: 7.4, n: 3, c: 0x3a1a10, glow: 0xffb04a, glow2: 0x8a2a1a, neon: 0xffa24a, neon2: 0x5ad0ff }, at: [25.98, 20], r: -90, solid: [7.4, 1.4] },
    { p: "rollBar", v: { w: 7, c: 0x7a3a1a, c2: 0x9a5024, trim: 0xe2ac4a, glow: 0xffa24a }, at: [23.5, 20], r: -90, solid: [7, 0.9], use: { prompt: "Order a drink", encounter: "bar_rhythm" } },
    ...row({ p: "stool", v: { c: 0x8a1c28 }, at: [22.5, 17.3], r: -90 }, 5, 1.35, 1),
    { p: "bluesMerch", at: [4.82, 19.2], r: 90, solid: [3.4, 1.6], use: { prompt: "Browse merch", speaker: "Merch Table", say: ["Tour shirt, 40 dollars. The tour was this room and the parking lot.", "Vinyl pressed on site. The site was very hot.", "One size fits all, if all are named Reggie."] } },
    // Crossroads supper corner
    { p: "crossroadsPost", at: [5.1, 22.4], solid: [0.8, 0.8], use: { prompt: "Read the signs", speaker: "The Crossroads", say: ["Deals struck after midnight are final. See host for gumbo.", "Left for Highway 49, right for dessert.", "The devil validates parking."] } },
    ...[[7.6, 23.3], [10.7, 23.6], [6.6, 26], [9.8, 26.3]].map((at, i) => ({ p: "supperTable", at, solid: [1.3, 1.2], ...(i === 1 ? { use: { prompt: "Order supper", speaker: "Crossroads", say: ["The jambalaya has a two-drink minimum and a one-napkin maximum.", "Cornbread first. Regrets later. That's the prix fixe."] } } : {}) })),
    { p: "hostPodium", v: { c: 0x5a3018, text: "Crossroads" }, at: [12.6, 21.4], solid: [0.9, 0.6] },
    // Standing tables behind the pit
    ...[[9.2, 17.3], [12.2, 18.2], [18, 17.6], [20.2, 19.6], [18.4, 21.6]].map((at) => ({ p: "cocktailTable", v: { c: 0x3a1a10 }, at, solid: [0.7, 0.7] })),
    ...[[9.2, 17.3], [12.2, 18.2], [18, 17.6], [20.2, 19.6], [18.4, 21.6]].flatMap(([x, z], i) => [-1, 1].map((k) => ({ p: "stool", v: { c: i % 2 ? 0x1f5a68 : 0xb02430 }, at: [x + k * 0.82, z + k * 0.2], r: k * 80 }))),
    { p: "roadCase", at: [25.4, 15.1], r: -90, solid: [1.1, 0.7] }, { p: "roadCase", at: [25.4, 15.1], r: -84, y: 0.78 },
    { p: "rope", v: { n: 3 }, at: [5.4, 14.05] },
    { p: "loungeRug", v: { w: 5.6, d: 3.4, c: 0x8a2a1c, c2: 0xe8a84a, c3: 0x123c48 }, at: [21.2, 25.6] },
    { p: "sofa", v: { w: 3, c: 0x8a1c28 }, at: [21.2, 24.5], solid: [3, 0.8] }, { p: "cocktailTable", v: { c: 0x3a1a10 }, at: [21.2, 25.9], solid: [0.7, 0.7] }, { p: "sofa", v: { w: 1, c: 0x1f5a68 }, at: [23.4, 25.9], r: -80, solid: [1, 0.8] }, { p: "sofa", v: { w: 1, c: 0x1f5a68 }, at: [19, 25.9], r: 80, solid: [1, 0.8] },
    { p: "planter", v: { kind: "palm" }, at: [25.2, 27.2], solid: [0.8, 0.8] }, { p: "planter", v: { kind: "palm" }, at: [12.6, 27.1], solid: [0.8, 0.8] }, { p: "planter", v: { kind: "palm" }, at: [17.8, 27.1], solid: [0.8, 0.8] },
    { p: "folkPainting", v: { kind: "hand", tone: 1 }, at: [4.2, 24.4], r: 76, y: 2.3 }, { p: "folkPainting", v: { kind: "guitar", tone: 2 }, at: [4.2, 26.6], r: 76, y: 2.3 },
    { p: "folkPainting", v: { kind: "sun", tone: 3 }, at: [25.97, 14.9], r: -90, y: 2.6 }, { p: "folkPainting", v: { kind: "heart", tone: 2 }, at: [25.8, 26.2], r: -76, y: 2.3 },
    { p: "folkPainting", v: { kind: "sun", tone: 2, w: 1.1, h: 1.3 }, at: [7, 6.03], y: 2.5 }, { p: "folkPainting", v: { kind: "guitar", tone: 0, w: 1.1, h: 1.3 }, at: [23, 6.03], y: 2.5 },
  ],
  signs: [
    { text: "Crossroads", at: [5.75, 3.15, 21.6], h: 0.62, style: "neon", color: 0xff8a1a, back: 0x1c0e0a, boost: 1.05, light: false },
    { text: "Rhythm & Riffs", at: [24.55, 2.75, 16.2], h: 0.62, style: "neon", color: 0x2a9aff, back: 0x1c0e0a, boost: 1.05, light: false },
    { text: "Merch", at: [4.95, 3.1, 17.3], h: 0.62, style: "neon", color: 0xff3a3a, back: 0x1c0e0a, boost: 1.05, light: false },
  ],
  crowd: [
    { at: [15, 9.55], pose: "play", y: 0.55, theme: "club" }, { at: [15, 6.9], pose: "sit", y: 1.02, theme: "strip" }, { at: [17.8, 9.3], pose: "play", y: 0.55, theme: "strip" }, { at: [12.4, 9.3], pose: "dance", y: 0.55, theme: "formal" },
    { at: [13.2, 12], r: 180, pose: "cheer" }, { at: [16.4, 12.4], r: 180, pose: "cheer", theme: "strip" }, { at: [18.6, 11.9], r: 190, pose: "dance", theme: "strip" }, { at: [14.8, 14.4], r: 180, pose: "dance" }, { at: [11.9, 14.6], r: 170, pose: "cheer", theme: "strip" },
    { at: [8.52, 23.3], r: -90, pose: "sit", y: 0.1 }, { at: [6.68, 23.3], r: 90, pose: "sit", y: 0.1, theme: "strip" }, { at: [10.72, 26.3], r: -90, pose: "sit", y: 0.1, theme: "formal" },
    { at: [24.7, 20.4], r: -90, pose: "serve", theme: "formal", look: { outfit: "dealer" } }, { at: [22.5, 18.65], r: 90, pose: "sit", y: 0.24, theme: "strip" },
    { at: [5, 9.3], r: 90, y: 2.12, pose: "cheer", theme: "formal" }, { at: [25, 10.9], r: -90, y: 2.12, pose: "drink", theme: "formal" },
    { path: [[14.6, 25.6], [14.6, 16.4], [8, 15.6], [14.6, 16.4]] }, { path: [[17, 23.4], [21.4, 21.8], [21.4, 16.4], [21.4, 21.8]], theme: "strip" },
  ],
};

const hob_green_room = {
  theme: {
    base: "wood", wallHeight: 3.7, cove: 0xffb45a, sconce: null,
    floors: { CARPET: "parquet" }, patches: [{ floor: "stageBoards", x: 6, y: 16, w: 7, h: 6 }],
    ambient: { sky: 0xffe0b8, ground: 0x3a3a28, intensity: 0.95 }, key: { color: 0xffe6cc, intensity: 1.15 },
  },
  props: [
    { p: "loungeRug", v: { w: 6.6, d: 4.8, c: 0x7a1c2c, c2: 0xe0a24a, c3: 0x123c38 }, at: [15, 13.6] },
    { p: "greenRoomSofa", at: [15, 12], solid: [3.4, 1], use: { prompt: "Sink in", speaker: "Green Sofa", say: ["Four decades of legends have napped here. You find three guitar picks and a tooth.", "The velvet remembers. The velvet wishes it didn't."] } },
    { p: "candyTable", at: [15, 13.8], solid: [1.7, 0.8], use: { prompt: "Take an M&M", speaker: "The Bowl", say: ["You find a brown one. Somewhere, a tour manager faints.", "One of each colour, minus the one in the contract.", "They're counted. Everything back here is counted."] } },
    { p: "sofa", v: { w: 1, c: 0x9a2438 }, at: [12.2, 13.8], r: 70, solid: [1, 0.8] }, { p: "sofa", v: { w: 1, c: 0x9a2438 }, at: [17.8, 13.8], r: -70, solid: [1, 0.8] },
    { p: "fringeLamp", at: [12.7, 11.8], solid: [0.5, 0.5] }, { p: "fringeLamp", at: [17.3, 11.8], solid: [0.5, 0.5] },
    // North wall: mirrors, fridge, rider, posters, piano
    { p: "vanityMirrors", v: { n: 3 }, at: [9.2, 8.03], solid: [4.5, 1.4], use: { prompt: "Check your look", speaker: "Mirror", say: ["Twenty-six bulbs and not one of them is on your side.", "You practise the face you'll make when you lose. It's already good."] } },
    { p: "miniFridge", at: [12.4, 8.5], solid: [0.8, 0.8], use: { prompt: "Raid the fridge", speaker: "Mini Fridge", say: ["Six waters, one oat milk, a set list from 1998.", "The label says BAND ONLY. You have been in a band emotionally."] } },
    { p: "riderBoard", at: [14.5, 8.03], y: 1.95, use: { prompt: "Read the rider", speaker: "The Rider", area: [13.6, 8, 15.4, 8.6], say: ["Item 4: no brown ones. Underlined three times, in three handwritings.", "Item 6: nobody named Kevin. There is a story. Nobody will tell it.", "On stage at 9:00. In parentheses, the truth."] } },
    { p: "gigPosters", v: { w: 3.8 }, at: [18, 8.03], y: 2 },
    { p: "uprightPiano", at: [21.8, 8.5], solid: [1.6, 1.6], use: { prompt: "Play the piano", speaker: "Upright Piano", say: ["Middle C sticks. It has been in the contract since 2003.", "You play four bars of the blues. The room forgives you.", "In tune-ish, as specified."] } },
    { p: "neonSign", v: { shape: "guitar", s: 0.95 }, at: [21.8, 8.03], y: 2.85 },
    // Soundcheck corner
    { p: "loungeRug", v: { w: 5.4, d: 4, c: 0x1f4a5a, c2: 0xe8a84a, c3: 0x4a1424 }, at: [9.2, 18.6] },
    { p: "drumKit", v: { c: 0x1f7a6a, riser: false }, at: [8.6, 18], r: 25, solid: [2, 1.8], use: { prompt: "Soundcheck", encounter: "house_of_blues" } },
    { p: "micStand", at: [10.9, 19.6] }, { p: "ampStack", v: { stack: false, c: 0x5a2418, grille: 0xc8a868 }, at: [11, 17.4], r: 20, solid: [0.9, 0.7] },
    { p: "guitarRack", v: { set: 1 }, at: [6.6, 20.6], r: 60, solid: [1.2, 0.8] },
    { p: "loungeRug", v: { w: 3.2, round: true, c: 0x1f5a58, c2: 0xf0b850, c3: 0x4a1420 }, at: [20.5, 12.6] },
    { p: "recordConsole", at: [6.4, 14.9], r: 90, solid: [1.9, 0.7], use: { prompt: "Play a record", speaker: "Record Player", say: ["Side B of Delta Debt. It sounds better the more you owe.", "Someone filed the blues under R, for rent."] } },
    { p: "costumeRail", at: [6.8, 11.6], r: 68, solid: [2.1, 0.8], use: { prompt: "Try the sequins", speaker: "Wardrobe", say: ["The gold one fits. The gold one fits everyone. That's the curse.", "A label reads: DO NOT WASH, DO NOT ASK."] } },
    // East side: catering, cases, pool
    { p: "greenRoomBuffet", at: [23.4, 11.7], r: -90, solid: [2.4, 0.9], use: { prompt: "Raid catering", speaker: "Catering", say: ["Tiny sandwiches, load-bearing toothpicks.", "The gumbo is unattended, exactly as the rider demands."] } },
    { p: "pinball", v: { kind: "ranch" }, at: [23.2, 20], r: -90, solid: [0.8, 1.4], use: { prompt: "Play pinball", speaker: "High Noon", say: ["The band has a system. The band also has four hundred dollars of tilt debt."] } },
    { p: "guitarCases", at: [20.4, 12.2], r: -12, solid: [1.4, 1.1], use: { prompt: "Open the case", speaker: "Guitar Case", say: ["A gold hollow-body, a backstage pass and somebody's parking ticket.", "Stickers from every town that paid. It's a small case."] } },
    { p: "poolTable", v: { felt: 0x1c7048 }, at: [18.4, 18.8], solid: [2.8, 1.6], use: { prompt: "Kill time", speaker: "Pool Table", say: ["Forty minutes to doors. You lose to yourself, twice."] } },
    { p: "roadCase", at: [11.6, 10.6], r: 8, solid: [1.1, 0.7] }, { p: "roadCase", v: { w: 0.8, h: 0.5, text: "AMPS" }, at: [11.6, 10.6], y: 0.8, r: -6 }, { p: "roadCase", v: { w: 0.8, h: 0.5, text: "AMPS" }, at: [12.7, 17.9], r: 12, solid: [0.8, 0.7] }, { p: "roadCase", at: [20.6, 21.2], solid: [1.1, 0.7] },
    { p: "planter", v: { kind: "palm" }, at: [13.6, 21.2], solid: [0.8, 0.8] }, { p: "planter", v: { kind: "palm" }, at: [23.4, 9.8], solid: [0.8, 0.8] }, { p: "planter", v: { kind: "fern" }, at: [6.6, 13.2], solid: [0.8, 0.8] }, { p: "planter", v: { kind: "fern" }, at: [23.4, 17.6], solid: [0.8, 0.8] },
    { p: "folkPainting", v: { kind: "heart", tone: 1 }, at: [6.2, 19.4], r: 76, y: 2.3 }, { p: "folkPainting", v: { kind: "sun", tone: 0 }, at: [23.97, 20], r: -90, y: 2.6 },
  ],
  signs: [{ text: "The Green Room", at: [14.6, 3.1, 8.1], h: 0.75, style: "neon", color: 0x2ae078, boost: 1, light: false }],
  crowd: [
    { at: [14, 12.2], pose: "sit", y: 0.14, theme: "strip" }, { at: [9.9, 9.1], r: 180, pose: "sit", y: 0.12, theme: "club" },
    { at: [21.8, 9.45], r: 180, pose: "sit", y: 0.12, theme: "formal" }, { at: [18.8, 20.3], r: 180, theme: "strip" }, { at: [16.4, 18.6], r: 90, pose: "drink", theme: "strip" },
    { path: [[25.6, 15.6], [20, 15.8], [20.2, 10.4], [20, 15.8]], theme: "strip" },
  ],
};

export const NIGHTLIFE_ROOMS = { betty_bar, skyfall_lounge, gentlemans_club, house_of_blues, hob_green_room };
