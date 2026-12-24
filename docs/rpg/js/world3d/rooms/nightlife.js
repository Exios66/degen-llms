/** Nightlife wing: two bars, a cabaret that takes markets seriously, and a blues hall with its green room. */

/** `n` copies of an item spaced `step` tiles apart along X or Z. */
const row = (item, n, step, axis = 0) => Array.from({ length: n }, (_, i) => ({ ...item, at: item.at.map((v, k) => (k === axis ? v + i * step : v)) }));

const HIGH_TOP = (x, z, c) => [{ p: "cocktailTable", at: [x, z], solid: [0.7, 0.7] }, { p: "stool", v: { c }, at: [x - 0.85, z], r: -90 }, { p: "stool", v: { c }, at: [x + 0.85, z], r: 90 }];

/** Woven mat, a flaming bowl and tub chairs drawn up to it. */
const SCORPION = (x, z, c) => [
  { p: "decoRug", v: { w: 3.7, kind: "mat", round: true, c: 0xc08a42, c2: 0x7a2a2a, c3: 0x8a5a28, y: 0.026 }, at: [x, z] },
  { p: "scorpionTable", at: [x, z], solid: [1, 1] },
  ...[[-1.15, 0.2, 80], [1.15, 0.2, -80], [0, 1.15, 180]].map(([dx, dz, r]) => ({ p: "tubChair", v: { c }, at: [x + dx, z + dz], r, solid: [0.7, 0.7] })),
];

const betty_bar = {
  theme: {
    base: "wood", wallHeight: 3.7, cove: 0xff4f9a, sconce: null, door: 0xff8ac0, trim: 0xc87a9a, wash: 0.3,
    floors: { CARPET: "parquet" }, cam: { pitch: 43, dist: 15.5, fov: 37, look: 1.3 },
    key: { color: 0xffd8c0, intensity: 0.85 }, ambient: { sky: 0x9ab8ff, ground: 0x6a2440, intensity: 0.72 },
    haze: { amount: 0.03, near: 26, far: 56, color: 0x5a1f4a }, grade: { sat: 1.18, contrast: 1.1, shadow: 0x14061c, light: 0xfff0dc, bloom: 0.44 },
  },
  npcs: { barkeep_betty: { x: 15, y: 5, direction: "down", schedule: { dawn: { x: 12, y: 18 } } } },
  props: [
    { p: "decoRug", v: { w: 20, d: 11.4, kind: "googie", c: 0x0f6f78, c2: 0x5ad8cc, c3: 0x0a3a4a, gloss: true }, at: [14.5, 21.75] },
    { p: "decoRug", v: { w: 12, d: 8, kind: "check", c: 0x1f8f94, c2: 0xff6a8a, c3: 0xf2e2c8, gloss: true }, at: [14.5, 11.9] },
    { p: "nicheBackbar", at: [15, 4.02], solid: [11, 1.2] }, { p: "tikiMarquee", at: [15, 4.02] },
    { p: "rollBar", v: { cake: true, c: 0x0f8f94, c2: 0xf0d8b8, trim: 0xe2ac4a, glow: 0xff8a3a }, at: [15, 6.5], solid: [11, 0.9], use: { prompt: "Order a drink", encounter: "bar_betty" } },
    ...row({ p: "stool", v: { c: 0xff5a6a, back: false }, at: [10.4, 7.4] }, 8, 1.3), ...[10.2, 13.4, 16.6, 19.8].map((x, i) => ({ p: "pufferLamp", v: { y: 3.3 + (i % 2) * 0.25, r: 0.3, c: i % 2 ? 0xff9a6a : 0xffc46a }, at: [x, 6.5], r: 12 - i * 8 })),
    { p: "jukebox", at: [7.6, 4.62], s: 1.35, solid: [1.7, 1], use: { prompt: "Pick a song", speaker: "Jukebox", say: ["B-17: Bust at 22. It skips at the good part.", "It takes quarters, chips and one very specific Cypriot coin.", "Somebody queued Late Checkout eleven times. Respect."] } },
    { p: "tikiHead", at: [6, 4.6], solid: [0.7, 0.6], use: { prompt: "Consult the idol", speaker: "Tiki", say: ["He grants one wish per visit. So far everyone has wished for parking.", "Carved in 1956 by a man named Lou. He has been judging you since."] } }, { p: "tikiHead", v: { v: 1 }, at: [21.2, 4.6], solid: [0.7, 0.6] },
    { p: "dartCabinet", at: [23.1, 4.02], use: { prompt: "Throw darts", speaker: "Dartboard", area: [22.3, 4, 23.9, 5.4], say: ["Triple 20, then the wall, then the wall.", "Bullseye. Nobody was looking.", "House rule: the dart in the ceiling stays in the ceiling."] } },
    // The Bust Outs, live from inside a clam
    { p: "clamStage", at: [19.2, 12.4], r: -28, solid: [3.2, 3.2], use: { prompt: "Heckle the band", speaker: "The Bust Outs", say: ["Surf rock, four hundred miles from the surf. We call it commitment.", "This next one's called Double Down on Eleven. It's about regret.", "The clam was cheaper than a drum riser. We don't discuss the smell."] } },
    { p: "drumKit", v: { c: 0x1fb0a8, riser: false, logo: "BO" }, at: [19.27, 12.25], r: -28, y: 0.285, s: 0.62 }, { p: "heldGuitar", at: [18.08, 12.4], r: -28, y: 0.27 }, { p: "heldGuitar", at: [19.95, 13.35], r: -28, y: 0.27 }, { p: "micStand", at: [18.68, 13.4], r: -28, y: 0.27, s: 0.8 },
    // Booths, wall side out, each under its own fish
    ...row({ p: "dinerBooth", v: { c: 0xff6a5a, c2: 0xf6e4cc }, at: [6, 9.2], solid: [1.9, 2.6], use: { prompt: "Slide in", speaker: "Betty", say: ["Menus are under the ketchup. So is the specials board.", "The cherry pie is real. The calorie count is a market estimate."] } }, 3, 2.75, 1),
    ...row({ p: "dinerBooth", v: { c: 0x1f8a90, c2: 0xd8e4dc }, at: [24, 9.2], r: 180, solid: [1.9, 2.6] }, 3, 2.75, 1),
    ...[6.1, 23.9].flatMap((x, k) => [9.2, 11.95, 14.7].map((z, i) => ({ p: "pufferLamp", v: { y: 2.25, r: 0.24, c: [0xffc46a, 0xff8a9a, 0x7af0d8][(i + k) % 3] }, at: [x, z], r: k ? -50 : 50 }))),
    ...[[9.2, "board", 0x2ab0a6], [11.95, "net"], [14.7, "paddles", 0xffc24a]].flatMap(([z, hang, c], i) => [{ p: "bambooWall", v: { hang, c }, at: [5.03, z], r: 90 }, { p: "bambooWall", v: { hang: ["paddles", "board", "net"][i], c: [0x2ab0a6, 0xff6a5a, 0][i] }, at: [24.97, z], r: -90 }]),
    { p: "bambooWall", v: { w: 3.4 }, at: [5.03, 20.9], r: 90 }, { p: "bannedWall", at: [5.12, 20.9], r: 90, use: { prompt: "Read the wall", speaker: "Betty", area: [5, 19.6, 6.4, 22.2], say: ["Eight frames. Three of them are the same man in progressively worse disguises.", "Kevin's Mum was pardoned. She brought a casserole.", "The last frame is reserved. Your name is already pencilled in."] } },
    { p: "pinball", v: { kind: "neon" }, at: [24.2, 18], r: -90, solid: [0.8, 1.4], use: { prompt: "Play pinball", speaker: "Degen Ball", say: ["TILT. You barely touched it. Allegedly.", "High score: 1,337,420, by BTY. Every line of it is BTY."] } },
    { p: "pinball", v: { kind: "reef" }, at: [24.2, 19.2], r: -90, solid: [0.8, 1.4] }, { p: "pinball", v: { kind: "ranch" }, at: [24.2, 20.4], r: -90, solid: [0.8, 1.4] },
    // The volcano
    { p: "tikiVolcano", at: [15, 20], solid: [3.2, 3.2], use: { prompt: "Feed the volcano", speaker: "Betty", say: ["It erupts on the hour, on the half hour, and whenever someone says 'one more hand'.", "She was a birthday cake for the grand opening. Then the plumber got ideas.", "The duck in the hat is the floor manager. Answer him politely."] } },
    ...[[12.6, 17.5], [17.4, 17.5], [12.6, 22.5], [17.4, 22.5]].map((at) => ({ p: "bettyTorch", at, solid: [0.5, 0.5] })),
    // Tail-fin lounge
    { p: "decoRug", v: { w: 5.2, d: 4, kind: "mat", c: 0xc08a42, c2: 0x7a2a2a, c3: 0x8a5a28, y: 0.026 }, at: [9.1, 21] },
    { p: "tailfinSofa", at: [9.1, 19.7], solid: [2.9, 1.2], use: { prompt: "Sit in the Caddy", speaker: "Betty", say: ["She came off Route 66 in two pieces. This is the fun one.", "No, it doesn't start. It has never needed to."] } },
    { p: "scorpionTable", at: [9.1, 21.6], solid: [1, 1], use: { prompt: "Try the special", speaker: "The Scorpion", say: ["Eight straws, one flame, and a waiver in a very small font.", "Rum, more rum, and a pineapple that has seen things."] } }, { p: "tubChair", v: { c: 0x1f8a90 }, at: [7.6, 21.8], r: 80, solid: [0.8, 0.8] }, { p: "tubChair", v: { c: 0x1f8a90 }, at: [10.6, 21.8], r: -80, solid: [0.8, 0.8] },
    { p: "photoBooth", at: [5.55, 24.6], r: 90, solid: [2, 1], use: { prompt: "Take photos", speaker: "Photo Booth", say: ["Four poses, four chips, no refunds. You blinked in three.", "The machine keeps a copy. The machine keeps every copy."] } },
    { p: "popcornCart", at: [5.8, 17.8], r: 60, solid: [0.9, 0.8], use: { prompt: "Grab popcorn", speaker: "Popcorn Cart", say: ["Free, salted, and engineered to sell drinks.", "You take a modest handful. Then the bag."] } },
    // Games
    { p: "shuffleboard", at: [20.8, 18.2], solid: [4.2, 0.9], use: { prompt: "Slide a puck", speaker: "Shuffleboard", say: ["Three points, if you ignore the floor. The floor counts too.", "Betty's record is 21-0. Betty was asked to stop."] } },
    { p: "poolTable", at: [20.8, 21.6], solid: [2.8, 1.6], use: { prompt: "Rack them up", speaker: "Betty", say: ["Loser buys. Winner also buys. It's that kind of bar.", "You called the corner pocket. You did not specify the table.", "The 8 ball went in early. Classic leverage."] } },
    ...SCORPION(9.6, 24.8, 0xd8405a), ...SCORPION(20.6, 24.9, 0x1f8a90), ...HIGH_TOP(9.6, 16.9, 0xff5a6a),
    ...[[5.7, 27.2, "palm"], [24.3, 27.2, "palm"], [12.9, 27.2, "fern"], [17.1, 27.2, "fern"], [24.4, 16.7, "palm"], [5.6, 16.4, "fern"]].map(([x, z, kind]) => ({ p: "planter", v: { kind }, at: [x, z], solid: [0.8, 0.8] })),
    // Neon above the matting
    ...[["flamingo", 8.4], ["cherries", 11.95], ["palm", 15.5], ["rocket", 19.1], ["martini", 22.7]].map(([shape, z], i) => ({ p: "neonSign", v: { shape, s: 1.15 }, at: [5.2, z], r: 90, y: 4.7 + (i % 2) * 0.5 })),
    ...[["pineapple", 8.4], ["star", 11.95], ["martini", 15.5], ["eightball", 19.1], ["palm", 22.7]].map(([shape, z], i) => ({ p: "neonSign", v: { shape, s: 1.15 }, at: [24.8, z], r: -90, y: 4.7 + (i % 2) * 0.5 })),
    { p: "neonSign", v: { shape: "pineapple", s: 0.8 }, at: [6.2, 4.1], y: 2.7 }, { p: "neonSign", v: { shape: "cherries", s: 0.8 }, at: [21.2, 4.1], y: 2.7 },
  ],
  signs: [
    { text: "Betty's", at: [15, 4.16, 4.92], h: 1.15, style: "neon", color: 0xff2a72, boost: 1.05, light: false },
    { text: "Tilt Alley", at: [24.9, 2.9, 19.2], h: 0.56, style: "neon", color: 0x2ad8d0, back: 0x140a18, boost: 1.05, light: false, r: -90 },
  ],
  crowd: [
    { at: [11.7, 7.35], r: 180, pose: "sit", y: 0.24 }, { at: [13, 7.35], r: 180, pose: "sit", y: 0.24, theme: "strip" }, { at: [18.2, 7.35], r: 180, pose: "sit", y: 0.24, theme: "club" },
    { at: [6.1, 8.35], pose: "sit", y: 0.12 }, { at: [6.1, 12.8], r: 180, pose: "sit", y: 0.12 }, { at: [6.1, 11.1], pose: "sit", y: 0.12 }, { at: [23.8, 13.85], pose: "sit", y: 0.12 }, { at: [23.8, 10.05], r: 180, pose: "sit", y: 0.12 },
    // Band and dance floor
    { at: [18.08, 12.4], r: -28, pose: "play", y: 0.27, look: { outfit: "aloha", color: 0xff6a5a } }, { at: [19.95, 13.35], r: -28, pose: "play", y: 0.27, look: { outfit: "aloha", color: 0x1fb0a8 } }, { at: [19.5, 11.82], r: -28, pose: "play", y: 0.3, look: { outfit: "aloha", color: 0xffc24a } },
    { at: [11.6, 12.2], r: 80, pose: "dance", look: { outfit: "aloha" } }, { at: [13, 12.7], r: -70, pose: "dance", look: { outfit: "cocktail", color: 0xff5a8a } }, { at: [14.8, 11.6], r: 120, pose: "dance", theme: "club" }, { at: [12.6, 14.4], r: 150, pose: "dance", theme: "strip" }, { at: [15.4, 13.9], r: 60, pose: "dance", look: { outfit: "gown", color: 0xffc24a } }, { at: [10, 13.8], r: 70, pose: "clap" }, { at: [16.4, 15], r: 160, pose: "drink", theme: "strip" },
    { at: [23, 19.2], r: 90, pose: "play", theme: "strip" }, { at: [23, 20.4], r: 90, pose: "play" }, { at: [8.5, 19.85], pose: "sit", y: 0.24 }, { at: [9.7, 19.85], pose: "sit", y: 0.24, theme: "strip" }, { at: [18.9, 22.3], r: 120, pose: "drink", theme: "strip" }, { at: [21.4, 23], r: 180, theme: "strip" }, { at: [20.2, 17.3], theme: "strip", pose: "point" },
    { at: [13.4, 22.6], r: 150, pose: "photo", theme: "strip" }, { at: [8.45, 25], r: 80, pose: "sit", y: 0.14 }, { at: [10.75, 25], r: -80, pose: "sit", y: 0.14, theme: "strip" }, { at: [21.75, 25.1], r: -80, pose: "sit", y: 0.14 },
    { path: [[12, 25], [12, 16.4], [8, 15.2], [12, 16.4]] }, { path: [[17.8, 25.6], [17.8, 16.3], [22, 16.2], [17.8, 16.3]], theme: "strip", look: { outfit: "aloha", carry: "tray" } },
  ],
};

/** Two sofas facing each other over candles. */
const FIRESIDE = (x) => [
  { p: "decoRug", v: { w: 5, d: 4.6, kind: "weave", c: 0x182236, c2: 0x5a4428, c3: 0x111828 }, at: [x, 22] },
  { p: "skyfallSofa", v: { side: x < 15 ? 1 : -1 }, at: [x, 20.3], solid: [3.6, 0.8] },
  ...[-0.95, 0.95].map((dx) => ({ p: "skyfallTable", at: [x + dx, 22], solid: [0.9, 0.9] })),
  { p: "skyfallSofa", v: { side: x < 15 ? -1 : 1 }, at: [x, 23.7], r: 180, solid: [3.6, 0.8] },
];

const skyfall_lounge = {
  // Behind the glass there is no floor: the valley lies on a table just below it.
  tiles: [{ tile: "WATER", x: 4, y: 1, w: 22, h: 7 }],
  theme: {
    base: "casino", view: 1, glass: { place: "skyfall_lounge", range: [-1.05, 1.05, -0.42, 0.2], nearest: 10 }, wall: "skyfall", upper: "skyfall", wallHeight: 3.7, cove: null, sconce: null, trim: 0x6a4a2a, door: 0xffb866, water: null, ceiling: 6.2,
    cam: { pitch: 40, dist: 16, fov: 40, south: 1.8, look: 1.9 },
    key: { color: 0xffe2c0, intensity: 1.05 }, ambient: { sky: 0x6474a0, ground: 0x34221a, intensity: 0.74 },
    sky: { top: 0x05060f, mid: 0x05060f, low: 0x05060f }, ground: 0x04040a, fog: { color: 0x0c0c14, near: 34, far: 90 }, rim: 0xffb878,
    haze: { amount: 0.05, near: 26, far: 60, color: 0x1a1a2a }, grade: { sat: 1.12, contrast: 1.14, shadow: 0x03050c, light: 0xfff0dc, bloom: 0.5 }, lens: 0.25, pools: { strength: 0.3, every: 6 },
    air: { kind: "dust", color: 0xffcf9a, n: 50 },
  },
  npcs: { sommelier_sy: { x: 15, y: 15, direction: "down" } },
  props: [
    { p: "stripPanorama", at: [15, 8] },
    { p: "skyfallGlass", at: [15, 8.05], solid: [22, 1.3], use: { prompt: "Look out", speaker: "Skyfall", area: [12.5, 8, 17.5, 9.2], say: ["Sixty-four floors down, somebody just hit a hand pay. You can feel it.", "From here the whole Strip is one long slot machine.", "The beam off the pyramid is visible from space. So is the resort fee."] } },
    { p: "starFloor", v: { w: 5 }, at: [15.5, 21.6], use: { prompt: "Read the floor", speaker: "Star Chart", area: [13.4, 19.6, 17.6, 23.6], say: ["Orion's Belt (pawned). The ticket is behind the bar.", "Ursa Minor Loss is only visible the morning after.", "The last constellation is just called Kevin. Nobody up here will discuss it."] } },
    { p: "skyfallBar", at: [15.5, 15.2], solid: [10, 3.4], use: { prompt: "Order a drink", encounter: "bar_skyfall" } }, { p: "skyfallName", at: [15.5, 13.96], y: 2.86 },
    // One long beam and the lit wood under it: along the walls, and overhead for anyone low enough to look up.
    { p: "skyfallBand", at: [4, 17.6], r: 90 }, { p: "skyfallBand", at: [26, 17.6], r: -90 }, { p: "skyfallCeiling", at: [15, 18] },
    { p: "hotelFloorLight", v: { w: 21, d: 7, n: 6, a: 0.95, skew: 0.12, bars: 1 }, at: [15, 12] },
    ...[10.2, 20.8].map((x) => ({ p: "skyfallColumn", at: [x, 11.6], solid: [0.9, 0.9] })),
    { p: "brassTelescope", at: [10.6, 9.7], r: 180, solid: [0.7, 0.7], use: { prompt: "Use telescope", speaker: "Telescope", say: ["Focus. Focus. That is a man arguing with a parking meter.", "You can read the odds board from here. You already missed the line.", "Room 2417 left the curtains open. You look at the pyramid instead."] } },
    { p: "brassTelescope", at: [20.4, 9.7], r: 180, solid: [0.7, 0.7], use: { prompt: "Use the other one", speaker: "Telescope", say: ["This one is pointed at Betty's roof. The volcano is on schedule.", "Somebody has scratched into the brass: LOOK UP. You look up. It says LOOK DOWN."] } },
    // Front row at the glass
    ...[5.4, 7.5, 22.5, 24.6].map((x, i) => ({ p: "tubChair", v: { c: i % 3 ? 0x1f3354 : 0xa87a2c, trim: 0x6a4a2a }, at: [x, 10.6], r: 180 + (i % 2 ? -18 : 18), solid: [0.8, 0.8] })),
    ...[6.45, 23.55].map((x) => ({ p: "cocktailTable", at: [x, 9.9], solid: [0.7, 0.7] })),
    // Piano corner and the champagne incident
    { p: "decoRug", v: { w: 5, kind: "orbit", round: true, c: 0x121a2c, c2: 0x9a6c34, c3: 0x0a0c14 }, at: [7.6, 14.6] },
    { p: "babyGrand", at: [7.9, 14.6], solid: [2.2, 1.6], use: { prompt: "Request a song", speaker: "Pianist", say: ["He nods, and plays something eight times more expensive.", "Moon River again. The moon tipped him.", "He only takes requests in C and in cash."] } },
    { p: "downlight", v: { c: 0xffd2a0, h: 5.5, r: 1.3, a: 0.1, can: false }, at: [7.6, 14.6] },
    { p: "decoRug", v: { w: 5, kind: "orbit", round: true, c: 0x121a2c, c2: 0x9a6c34, c3: 0x0a0c14 }, at: [23, 14.6] },
    { p: "champagneTower", at: [23, 14.4], solid: [1.1, 1.1], use: { prompt: "Admire the tower", speaker: "Sy", say: ["The gentleman hid a ring in one of the coupes. He did not note which one.", "Fifty-one glasses. We are drinking our way to the engagement.", "The bottom row holds it all up. There's a lesson there, and it's margin."] } },
    { p: "downlight", v: { c: 0xffd2a0, h: 5.5, r: 1.3, a: 0.1, can: false }, at: [23, 14.4] },
    { p: "cocktailTable", at: [22.4, 17.5], solid: [0.7, 0.7] }, { p: "barCart", at: [25, 12.7], r: -30, solid: [0.9, 0.6], use: { prompt: "Inspect the trolley", speaker: "Bar Cart", say: ["Ice from a glacier, tonic from a tap, garnish from a man called Lou.", "The empty coupes have been checked for rings. Twice."] } },
    ...FIRESIDE(10.2), ...FIRESIDE(20.8),
    { p: "tubChair", v: { c: 0xa87a2c, trim: 0x6a4a2a }, at: [7.75, 22], r: 90, solid: [0.8, 0.8] }, { p: "tubChair", v: { c: 0xa87a2c, trim: 0x6a4a2a }, at: [23.25, 22], r: -90, solid: [0.8, 0.8] },
    ...[[5.3, 90], [25, -90]].flatMap(([x, r]) => row({ p: "velvetBooth", v: { c: 0x1a2c4c, h: 0.92, trim: 0x8a6232 }, at: [x, 19.2], r, solid: [2.7, 1.8] }, 2, 3.7, 1)),
    // Arrivals
    { p: "hostPodium", v: { c: 0x1c120d, glow: 0xffb45a }, at: [18, 25.6], solid: [0.9, 0.6], use: { prompt: "Read the list", speaker: "Skyfall", say: ["Your name is on the list. Someone spelled it like a stock ticker.", "Dress code: smart, or winning.", "Kevin, plus seven. Crossed out, in three different inks."] } },
    { p: "rope", v: { n: 3, c: 0x1c2c4c }, at: [12.2, 25.6] },
    ...[[12.3, 19.9], [18.7, 19.9]].map((at) => ({ p: "candleLanterns", at, solid: [0.6, 0.6] })),
    { p: "planter", v: { kind: "palm", c: 0x15110f }, at: [4.8, 16.9], solid: [0.8, 0.8] }, { p: "planter", v: { kind: "palm", c: 0x15110f }, at: [25.2, 16.9], solid: [0.8, 0.8] }, { p: "planter", v: { kind: "palm", c: 0x15110f }, at: [5, 26.8], solid: [0.8, 0.8] }, { p: "planter", v: { kind: "palm", c: 0x15110f }, at: [25, 26.8], solid: [0.8, 0.8] },
    ...[[6.9, 50], [9.1, -50], [21.9, 50], [24.1, -50]].map(([x, r]) => ({ p: "tubChair", v: { c: 0xa87a2c, trim: 0x6a4a2a }, at: [x, 26.2], r, solid: [0.8, 0.8] })), ...[8, 23].map((x) => ({ p: "cocktailTable", at: [x, 26.9], solid: [0.7, 0.7] })),
  ],
  crowd: [
    { at: [5.4, 10.65], r: 198, pose: "sit", y: 0.14, theme: "formal" }, { at: [7.5, 10.65], r: 162, pose: "sit", y: 0.14, theme: "formal" }, { at: [10.6, 10.6], r: 180, theme: "formal", pose: "lean" }, { at: [16.6, 9.6], r: 180, theme: "formal", pose: "photo" }, { at: [13.2, 9.7], r: 170, theme: "formal", pose: "point" }, { at: [12.4, 9.8], r: 165, theme: "formal" },
    { at: [6.45, 14.6], r: 90, pose: "sit", y: 0.18, theme: "formal", look: { outfit: "tux" } }, { at: [12.2, 17.6], r: 180, pose: "drink", theme: "formal" }, { at: [18.9, 17.65], r: 170, pose: "talk", theme: "formal" }, { at: [9.8, 16.1], r: 235, pose: "clap", theme: "formal" }, { at: [8.9, 16.6], r: 215, pose: "drink", theme: "formal" },
    // Four people looking for one ring
    { at: [21.9, 14], r: 90, pose: "drink", theme: "formal" }, { at: [24.2, 14.3], r: -90, pose: "drink", theme: "formal" }, { at: [22.4, 15.8], r: 160, pose: "phone", theme: "formal", look: { outfit: "tux", hairstyle: "side" } }, { at: [23.7, 13.2], r: -20, pose: "point", theme: "formal", look: { outfit: "gown", color: 0xf0ece4 } },
    { at: [9.2, 20.4], pose: "sit", y: 0.12, theme: "formal" }, { at: [10.4, 20.4], pose: "sit", y: 0.12, theme: "formal" }, { at: [21.4, 20.4], pose: "sit", y: 0.12, theme: "formal" }, { at: [20.2, 23.6], r: 180, pose: "sit", y: 0.12, theme: "formal" }, { at: [23.25, 22], r: -90, pose: "sit", y: 0.14, theme: "formal" },
    { at: [5, 19.2], r: 90, pose: "sit", y: 0.1, theme: "formal" }, { at: [25.3, 22.9], r: -90, pose: "sit", y: 0.1, theme: "formal" }, { at: [18.9, 24.9], r: -60, pose: "serve", theme: "formal", look: { outfit: "concierge" } }, { at: [6.9, 26.2], r: 50, pose: "sit", y: 0.14, theme: "formal" }, { at: [24.1, 26.2], r: -50, pose: "sit", y: 0.14, theme: "formal" },
    { path: [[14.6, 26], [14.6, 18.8], [11, 18.8], [14.6, 18.8]], theme: "formal" }, { path: [[16.6, 18.6], [21.2, 18.4], [21.4, 12.8], [21.2, 18.4]], theme: "formal", look: { outfit: "dealer", carry: "tray" } },
  ],
};

const BURGUNDY = 0x7a1428; const EMERALD = 0x17604a;

/** Card table, four chairs and the green pool of its lamp. */
const CARD_TABLE = (x, z, c, use) => [
  { p: "decoRug", v: { w: 4, kind: "fan", round: true, c: c === EMERALD ? 0x1a0c10 : 0x0c1a16, c2: 0xc8923e, c3: c === EMERALD ? 0x4a1020 : 0x124434, y: 0.024 }, at: [x, z] },
  { p: "ledgerCards", at: [x, z], solid: [1.7, 1.7], use },
  ...[45, 135, 225, 315].map((a) => { const t = (a * Math.PI) / 180; return { p: "tubChair", v: { c }, at: [x + Math.sin(t) * 1.4, z + Math.cos(t) * 1.4], r: a + 180, solid: [0.7, 0.7] }; }),
];

const gentlemans_club = {
  // The stage backs onto a false wall, close enough to the camera to be seen.
  tiles: [{ tile: "WALL", x: 7, y: 2, w: 16, h: 2 }],
  theme: {
    base: "club", wall: "hotel", wallHeight: 4.1, floors: { FELT: "blackMarble", CARPET: "blackMarble", VIP: "blackMarble", PATH: "blackMarble" }, trim: 0xc89048, cove: 0xffb45a, door: 0xffc27a, sconce: null, wash: 0.3,
    cam: { pitch: 44, dist: 15.5, fov: 37, look: 1.2 },
    ambient: { sky: 0xffd8a8, ground: 0x4a1a1c, intensity: 0.7 }, key: { color: 0xffd0a0, intensity: 0.85 },
    haze: { amount: 0.04, near: 26, far: 56, color: 0x4a2414 }, grade: { sat: 1.12, contrast: 1.12, shadow: 0x100808, light: 0xffeed0, bloom: 0.44 }, air: { kind: "dust", color: 0xffd8a0, n: 90 },
  },
  npcs: {
    club_hostess_viva: { x: 15, y: 14, direction: "down" }, club_bottle_blair: { x: 3, y: 10, direction: "right" },
    club_security_sasha: { x: 19, y: 23, direction: "left" },
  },
  props: [
    { p: "decoRug", v: { w: 13.4, d: 8.6, kind: "sun", c: BURGUNDY, c2: 0xd9a24a, c3: 0x22060e }, at: [15, 12.2], r: 180, use: { npc: "club_hostess_viva", prompt: "Take a table", area: [13.6, 13.1, 16.4, 15.2] } },
    { p: "decoRug", v: { w: 5, d: 8.4, kind: "fan", c: 0x0f4a38, c2: 0xd9a24a, c3: 0x0a1c18 }, at: [15, 22.6] },
    // The Overdrafts, billed as an eight-piece
    { p: "ledgerBandstand", at: [15, 5.85], solid: [14, 3.6], use: { prompt: "Request a number", speaker: "The Overdrafts", area: [11, 7.7, 19, 9.2], say: ["We do 'Take Five', 'Take Ten', and by closing, 'Take Everything'.", "Ten players, seven stools. The trumpets stand for something.", "The band is paid in exposure. The exposure is to interest rates."] } },
    { p: "babyGrand", at: [18.2, 6.1], y: 0.5, s: 0.92, r: 10 }, { p: "drumKit", v: { c: 0x7a1428, riser: false, logo: "VL" }, at: [15.4, 5.2], y: 0.505, s: 0.8 }, { p: "uprightBass", at: [20.95, 6.35], y: 0.5, r: -12 }, { p: "micStand", at: [16.1, 7.1], y: 0.5, s: 0.85 },
    ...[[9.9, 5.02], [11.4, 5.02], [12.9, 5.02]].map(([x, z]) => ({ p: "heldHorn", v: { kind: "trumpet" }, at: [x, z], y: 0.74 })), ...[[10.3, 6.1], [11.8, 6.1], [13.3, 6.1]].map(([x, z]) => ({ p: "heldHorn", at: [x, z], y: 0.62 })),
    // The book
    { p: "giantLedger", at: [15, 11.3], solid: [3.3, 2.3], use: { prompt: "Read the ledger", speaker: "The Ledger", area: [12.4, 9.8, 17.6, 12.9], say: ["Left page: what is owed to the house. It continues onto the floor below.", "Right page: what the house owes. Someone has drawn a small flower.", "Kevin owes one bull, plus interest. The interest is also a bull."] } },
    { p: "ledgerChandelier", at: [4.4, 5.4] }, { p: "ledgerChandelier", at: [25.4, 5.4] },
    // Ringside booths
    ...row({ p: "velvetBooth", v: { c: BURGUNDY }, at: [9.9, 9.6], r: 90, solid: [2.6, 2.4], use: { prompt: "Sit ringside", speaker: "Viva", say: ["Minimum spend is a mindset. Also four hundred dollars.", "Front row gets splashed with volatility."] } }, 2, 3.05, 1).map((b, i) => (i ? { ...b, use: { npc: "club_hostess_viva", prompt: "Take a booth" } } : b)),
    ...row({ p: "velvetBooth", v: { c: EMERALD }, at: [20.1, 9.6], r: -90, solid: [2.6, 2.4] }, 2, 3.05, 1),
    // Liquidity bar on the west wall
    { p: "nicheBackbar", v: { w: 7.4, n: 3, c: 0x1c100c, glow: 0xffc25a, glow2: 0x8a4a1a, neon: 0xffc24a, neon2: 0x4ae0a8 }, at: [2.02, 10], r: 90, solid: [7.4, 1.4] },
    { p: "rollBar", v: { w: 7, c: EMERALD, c2: 0x1f7a5c, trim: 0xe2ac4a, glow: 0xffb45a }, at: [4.6, 10], r: 90, solid: [7, 0.9], use: { prompt: "Order bottles", encounter: "bar_velvet" } },
    ...row({ p: "stool", v: { c: BURGUNDY }, at: [5.6, 7.3], r: 90 }, 5, 1.35, 1),
    // Money on the east side: vault, deposit boxes, the private felt, safes
    { p: "vaultDoor", at: [27.98, 6], r: -90, solid: [2.9, 0.8], use: { prompt: "Try the vault", speaker: "The Vault", say: ["Reserves: 40% cash, 60% champagne. Fully audited by the champagne.", "The wheel turns. The door does not. Very on brand.", "Combination hint: buy high, sell low."] } },
    { p: "depositWall", at: [27.98, 10.9], r: -90, solid: [4.6, 0.6], use: { prompt: "Check box 24", speaker: "Safe Deposit", say: ["Somebody left box 24 open. It contains one rubber duck, fully insured.", "Seventy boxes, one key. The key is in one of the boxes."] } },
    { p: "decoRug", v: { w: 4.4, d: 3.8, kind: "fan", c: 0x0f4a38, c2: 0xd9a24a, c3: 0x0a1c18, y: 0.024 }, at: [24.4, 11] },
    { p: "blackjackTable", v: { felt: "wine", stools: 4 }, at: [24.4, 10.6], solid: [2.6, 1.4], use: { prompt: "Private felt", encounter: "blackjack" } },
    { p: "rope", v: { n: 4, c: 0x1f7a5c }, at: [24.4, 13.6] },
    { p: "ledgerSafe", v: { open: "lunch" }, at: [27.2, 14.6], r: -90, solid: [1, 0.9], use: { prompt: "Look inside", speaker: "The Safe", say: ["One club sandwich. It has its own security detail.", "The note says: 'Collateral. Do not eat.' There is a bite missing."] } }, { p: "ledgerSafe", v: { c: 0x3a1420, open: "bars" }, at: [27.2, 16], r: -90, solid: [1, 0.9] }, { p: "ledgerSafe", v: { c: 0x1c1c26, s: 0.8 }, at: [27.3, 17.3], r: -90, solid: [0.9, 0.8] },
    { p: "quoteBoard", at: [27.95, 20.9], r: -90, use: { prompt: "Check the board", speaker: "Quotations", area: [25.6, 19.2, 27.6, 22.6], say: ["Hope is up an eighth. Regret has never closed lower.", "Kevin was delisted in the spring. Trading had been halted for days.", "Llama is by appointment. Ask at the blues hall."] } },
    { p: "marginPhone", at: [22.9, 14.6], solid: [0.6, 0.6], use: { prompt: "Answer it", speaker: "Margin Desk", say: ["It's for you. It's always for you.", "They'd like a word about your collateral. The word is 'more'.", "You let it ring. The number goes down anyway."] } },
    { p: "ledgerTicker", at: [7, 14.8], solid: [0.8, 0.8], use: { prompt: "Read the tape", speaker: "The Tape", say: ["It has been printing the same word since 1929. The word is 'oops'.", "The basket filled up in March. The floor is now the basket."] } },
    // Foyer
    { p: "gildedBull", at: [15, 18.7], solid: [2, 1.1], use: { prompt: "Rub the bull", speaker: "The Bull", say: ["For luck, rub the left horn. For a bailout, the right.", "Solid gold plate over solid conviction.", "The bear statue was stolen. By a bear."] } },
    { p: "coatCheck", at: [3, 17.6], r: 90, solid: [3, 1.6], use: { prompt: "Check your coat", speaker: "Coat Check", say: ["Your coat has been rehypothecated. You'll get a similar coat.", "Ticket 0420. Don't lose it; there's a secondary market."] } },
    { p: "ledgerShelves", at: [2.02, 23.2], r: 90, solid: [5, 1.1], use: { prompt: "Browse the archive", speaker: "The Archive", say: ["Volume 88: 'Things We Were Told Would Never Go Down.'", "The romance section is just mergers.", "Shelf six is all Kevin."] } },
    { p: "champagneTower", at: [25.3, 24.9], solid: [1.1, 1.1], use: { prompt: "Admire the tower", speaker: "Blair", say: ["It's a pyramid. Legally we call it a tower."] } }, { p: "decoRug", v: { w: 3.6, kind: "fan", round: true, c: 0x0c1a16, c2: 0xc8923e, c3: 0x124434, y: 0.024 }, at: [25.3, 24.9] },
    ...CARD_TABLE(8.9, 18.6, BURGUNDY, { prompt: "Watch a hand", speaker: "The Regulars", say: ["They've been on this hand since Tuesday. Nobody will admit whose turn it is.", "The pot is eleven dollars, a cufflink and a small boat."] }), ...CARD_TABLE(21.6, 18.6, EMERALD),
    ...CARD_TABLE(8.2, 23.9, EMERALD), ...CARD_TABLE(21.6, 24.2, BURGUNDY),
    { p: "hostPodium", v: { c: BURGUNDY, text: "The Ledger", glow: 0xffc27a }, at: [18.2, 25.8], solid: [0.9, 0.6], use: { prompt: "Check the book", speaker: "The Ledger", say: ["Assets, liabilities, and a third column just labelled 'vibes'.", "Tonight's dress code: business, casual, or business casualty."] } },
    { p: "rope", v: { n: 3, c: BURGUNDY }, at: [11.6, 25.6] },
    ...[[6.9, 6.6], [23.1, 6.6]].map((at) => ({ p: "planter", v: { kind: "palm", c: 0x101418 }, at, solid: [0.8, 0.8] })), ...[[2.6, 27], [27, 27], [11.4, 27], [27, 18.5]].map((at, i) => ({ p: "planter", v: { kind: i % 2 ? "palm" : "fern", c: 0x101418 }, at, solid: [0.8, 0.8] })),
    ...[[13, 17.3], [17, 17.3], [13, 21.4], [17, 21.4]].map((at) => ({ p: "candleLanterns", at, solid: [0.6, 0.6] })),
    ...[[2.2, 5.6, 90], [2.2, 14.6, 90], [2.2, 20, 90], [27.8, 8.1, -90], [27.8, 13.7, -90], [27.8, 23.5, -90]].map(([x, z, r]) => ({ p: "ledgerPier", at: [x, z], r, solid: [0.8, 0.5] })),
  ],
  signs: [
    { text: "Liquidity", at: [3.05, 2.95, 10], h: 0.72, style: "neon", color: 0xffa03a, back: 0x140c08, boost: 1.05, light: false, r: 60 },
    { text: "Private Felt", at: [27.2, 3.3, 10.9], h: 0.6, style: "neon", color: 0x4ae0a8, back: 0x0a1410, boost: 1.05, light: false, r: -60 },
  ],
  crowd: [
    // Trumpets, saxes, piano, drums, bass and the voice
    ...[9.9, 11.4, 12.9].map((x) => ({ at: [x, 5.02], pose: "play", y: 0.74, look: { outfit: "tux", color: 0x1c1a24 } })), ...[10.3, 11.8, 13.3].map((x) => ({ at: [x, 6.1], pose: "sit", y: 0.62, look: { outfit: "tux", color: 0x1c1a24 } })),
    { at: [17, 6.3], r: 100, pose: "sit", y: 0.66, look: { outfit: "tux", color: 0x1c1a24 } }, { at: [15.4, 4.7], pose: "play", y: 0.5, look: { outfit: "tux", color: 0x1c1a24 } }, { at: [20.6, 6.0], r: -12, pose: "play", y: 0.5, look: { outfit: "tux", color: 0x1c1a24, hat: "fedora", hatColor: 0x1c1a24 } }, { at: [16.1, 6.75], pose: "talk", y: 0.5, look: { outfit: "gown", color: 0x1fa06a } },
    { at: [12.9, 9.1], r: 70, pose: "dance", theme: "formal", look: { outfit: "gown", color: 0xd8a24a } }, { at: [13.9, 9.3], r: -110, pose: "dance", look: { outfit: "tux", color: 0x1c1a24 } }, { at: [17.6, 9.2], r: -70, pose: "dance", look: { outfit: "gown", color: 0xb02a40 } }, { at: [16.6, 9], r: 110, pose: "dance", look: { outfit: "suit" } },
    { at: [9, 9.6], r: 90, pose: "sit", y: 0.1, theme: "formal" }, { at: [9.1, 12.95], r: 90, pose: "sit", y: 0.1, theme: "formal" }, { at: [9.4, 11.95], r: 40, pose: "sit", y: 0.1, theme: "formal" }, { at: [21, 9.4], r: -90, pose: "sit", y: 0.1, theme: "formal" }, { at: [20.9, 12.65], r: -90, pose: "sit", y: 0.1, theme: "formal" },
    { at: [5.6, 8.65], r: -90, pose: "sit", y: 0.24, theme: "formal" }, { at: [5.6, 11.35], r: -90, pose: "sit", y: 0.24, theme: "formal" }, { at: [24.4, 9.4], pose: "deal", look: { outfit: "dealer" } },
    ...[[8.9, 18.6, [45, 135, 225]], [21.6, 18.6, [45, 225, 315]], [8.2, 23.9, [135, 225]], [21.6, 24.2, [135, 315]]].flatMap(([x, z, seats]) => seats.map((a) => ({ at: [x + Math.sin((a * Math.PI) / 180) * 1.38, z + Math.cos((a * Math.PI) / 180) * 1.38], r: a + 180, pose: "sit", y: 0.14, theme: "formal" }))),
    { at: [24.2, 24.4], r: 90, pose: "drink", theme: "formal" }, { at: [26.6, 20.4], r: 90, pose: "point", look: { outfit: "dealer" } }, { at: [26.4, 21.8], r: 80, pose: "phone", theme: "formal" }, { at: [3.9, 22.4], r: -90, theme: "formal", pose: "phone" }, { at: [16.6, 13.4], r: 200, pose: "point", theme: "formal" },
    { path: [[14.4, 26], [12, 22.6], [12, 16.3], [12, 22.6]], theme: "formal" }, { path: [[18, 16.2], [18.4, 21.4], [24.6, 21.5], [18.4, 21.4]], look: { outfit: "dealer", carry: "tray" } },
  ],
};

const house_of_blues = {
  // A shallower hall brings the painted backdrop into view from the pit.
  tiles: [{ tile: "WALL", x: 4, y: 4, w: 22, h: 2 }],
  theme: {
    base: "wood", wallHeight: 4.6, cove: 0xffa040, sconce: null, wash: 0.26, floors: { STAGE: "parquet", CARPET: "parquet" }, patches: [{ floor: "stageBoards", x: 7, y: 10, w: 16, h: 7 }],
    cam: { pitch: 37, dist: 15.5, fov: 40, south: 2.4, look: 2 },
    key: { color: 0xffc890, intensity: 0.7 }, ambient: { sky: 0xb09aff, ground: 0x5a1c28, intensity: 0.66 },
    haze: { amount: 0.05, near: 24, far: 54, color: 0x3a1a4a }, grade: { sat: 1.18, contrast: 1.12, shadow: 0x0e0618, light: 0xfff0d8, bloom: 0.46 }, air: { kind: "dust", color: 0xffc8a0, n: 110 },
  },
  npcs: { hob_stage: { x: 9, y: 12, direction: "right" } },
  props: [
    { p: "bluesStage", at: [15, 8.5], solid: [14, 4.8], use: { prompt: "Play a set", encounter: "house_of_blues", area: [8, 10, 22, 10.9], height: 1.4 } },
    { p: "bluesRig", at: [15, 7.6] }, { p: "soulHeart", v: { s: 0.98 }, at: [15, 6.5], y: 4.75 },
    { p: "drumKit", at: [15, 7.55], y: 0.55 },
    { p: "ampStack", at: [12.7, 7], y: 0.55 }, { p: "ampStack", at: [17.3, 7], y: 0.55 },
    { p: "guitarRack", at: [20, 7.6], r: -14, y: 0.55 },
    { p: "uprightPiano", at: [10, 7.9], r: 50, y: 0.55 },
    { p: "micStand", at: [15, 10], y: 0.55 }, { p: "micStand", v: { h: 1.25 }, at: [12.4, 9.8], y: 0.55 }, { p: "micStand", v: { h: 1.25 }, at: [17.8, 9.8], y: 0.55 }, { p: "heldGuitar", at: [17.8, 9.3], y: 0.55 }, { p: "heldHorn", at: [12.4, 9.3], y: 0.55 }, { p: "heldHorn", v: { kind: "trumpet" }, at: [11.4, 9.2], y: 0.55 }, { p: "uprightBass", at: [19.2, 8.75], y: 0.55, r: -10 },
    { p: "paTower", at: [7.2, 10], r: 8, solid: [1, 0.9] }, { p: "paTower", at: [22.8, 10], r: -8, solid: [1, 0.9] },
    // Galleries: along both sides, and hung on the tall wall either side of the heart
    { p: "bluesBalcony", at: [4.88, 10.1], r: 90, solid: [7, 1.7] }, { p: "bluesBalcony", at: [25.12, 10.1], r: -90, solid: [7, 1.7] },
    { p: "bluesGallery", v: { w: 5.4 }, at: [9.6, 6.02], y: 4.25 }, { p: "bluesGallery", v: { w: 5.4 }, at: [20.4, 6.02], y: 4.25 },
    { p: "folkFloor", v: { w: 7, d: 4, kind: "sun", tone: 1 }, at: [15, 13.4] },
    // Rhythm & Riffs bar, east wall, fronted in nine hundred bottle caps
    { p: "nicheBackbar", v: { w: 7.4, n: 3, c: 0x3a1a10, glow: 0xffb04a, glow2: 0x8a2a1a, neon: 0xffa24a, neon2: 0x5ad0ff }, at: [25.98, 20], r: -90, solid: [7.4, 1.4] },
    { p: "rollBar", v: { w: 7, c: 0x7a3a1a, c2: 0x9a5024, trim: 0xe2ac4a, glow: 0xffa24a }, at: [23.5, 20], r: -90, solid: [7, 0.9], use: { prompt: "Order a drink", encounter: "bar_rhythm" } }, { p: "capMosaic", v: { h: 0.6 }, at: [23.12, 20], r: -90, y: 0.52 },
    ...row({ p: "stool", v: { c: 0x8a1c28 }, at: [22.5, 17.3], r: -90 }, 5, 1.35, 1),
    { p: "bluesMerch", at: [4.82, 21.1], r: 90, solid: [3.4, 1.6], use: { prompt: "Browse merch", speaker: "Merch Table", say: ["Tour shirt, 40 dollars. The tour was this room and the parking lot.", "The 'I'm With Kevin' shirts are half price. They were full price until the incident.", "One size fits all, if all are named Reggie."] } },
    // The bottle tree, where the aisle opens
    { p: "bottleTree", v: { h: 3 }, at: [15.5, 20], solid: [1.3, 1.3], use: { prompt: "Listen to the tree", speaker: "Bottle Tree", say: ["The bottles catch bad spirits. Betty's bottles do the opposite.", "It hums in E. The band tunes to it. This explains a lot.", "One bottle has a note in it: 'IOU one bull.'"] } },
    { p: "decoRug", v: { w: 4.4, kind: "fan", round: true, c: 0x1c2a5a, c2: 0xe8a84a, c3: 0x5a1424 }, at: [15.5, 20] },
    // Crossroads supper corner and the wall of heat
    { p: "crossroadsPost", at: [5.4, 23.4], solid: [0.8, 0.8], use: { prompt: "Read the signs", speaker: "The Crossroads", say: ["Deals struck after midnight are final. See host for gumbo.", "Left for Highway 49, right for dessert.", "The devil validates parking."] } },
    { p: "hotSauceShelf", at: [4.02, 25.2], r: 90, solid: [3.4, 0.9], use: { prompt: "Pick a sauce", speaker: "Hot Sauce", say: ["Heat runs left to right: Polite, Chatty, Rude, Legal, Kevin.", "The last bottle is in a locked box. The box is warm.", "House rule: whoever cries first buys the cornbread."] } },
    ...[[7.6, 23.3], [10.7, 23.6], [7.2, 26], [10.2, 26.3]].map((at, i) => ({ p: "supperTable", at, solid: [1.3, 1.2], ...(i === 1 ? { use: { prompt: "Order supper", speaker: "Crossroads", say: ["The jambalaya has a two-drink minimum and a one-napkin maximum.", "Cornbread first. Regrets later. That's the prix fixe."] } } : {}) })),
    { p: "loungeRug", v: { w: 7.4, d: 5.4, c: 0x1f5a58, c2: 0xe8a84a, c3: 0x5a1424 }, at: [8.9, 24.8] },
    { p: "hostPodium", v: { c: 0x5a3018, text: "Crossroads" }, at: [12.4, 21.2], solid: [0.9, 0.6] },
    // Standing tables behind the pit, on whatever rugs were left over
    { p: "loungeRug", v: { w: 5.4, d: 3.4, c: 0x8a2a1c, c2: 0xe8a84a, c3: 0x123c48 }, at: [10.4, 18] }, { p: "loungeRug", v: { w: 4.4, d: 3.2, c: 0x2a3a7a, c2: 0xf0b850, c3: 0x4a1420 }, at: [19.6, 18.2] },
    ...[[9.2, 17.6], [11.8, 18.6], [18.6, 17.6], [20.4, 19.2], [19, 21.8]].flatMap(([x, z], i) => [{ p: "cocktailTable", v: { c: 0x3a1a10 }, at: [x, z], solid: [0.7, 0.7] }, ...[-1, 1].map((k) => ({ p: "stool", v: { c: i % 2 ? 0x1f5a68 : 0xb02430 }, at: [x + k * 0.82, z + k * 0.2], r: k * 80 }))]),
    { p: "roadCase", at: [25.4, 15.1], r: -90, solid: [1.1, 0.7] }, { p: "roadCase", at: [25.4, 15.1], r: -84, y: 0.78 },
    // The way backstage, in the gap between the gallery and the merch
    { p: "loungeRug", v: { w: 4.8, d: 1.7, c: 0x1f5a58, c2: 0xe8a84a, c3: 0x5a1424 }, at: [4.7, 15.5] }, { p: "rope", v: { n: 3 }, at: [5.4, 14.05] },
    { p: "loungeRug", v: { w: 5.6, d: 3.4, c: 0x8a2a1c, c2: 0xe8a84a, c3: 0x123c48 }, at: [21.2, 25.6] },
    { p: "sofa", v: { w: 3, c: 0x8a1c28 }, at: [21.2, 24.5], solid: [3, 0.8] }, { p: "cocktailTable", v: { c: 0x3a1a10 }, at: [21.2, 25.9], solid: [0.7, 0.7] }, { p: "tubChair", v: { c: 0x1f5a68 }, at: [23.4, 25.9], r: -80, solid: [0.8, 0.8] }, { p: "tubChair", v: { c: 0x1f5a68 }, at: [19, 25.9], r: 80, solid: [0.8, 0.8] },
    { p: "planter", v: { kind: "palm" }, at: [25.2, 27.2], solid: [0.8, 0.8] }, { p: "planter", v: { kind: "fern" }, at: [12.6, 27.1], solid: [0.8, 0.8] }, { p: "planter", v: { kind: "fern" }, at: [17.8, 27.1], solid: [0.8, 0.8] },
    ...[17.6, 24.4].map((z, i) => ({ p: "bluesFestoon", v: { y: 5.7, n: 3 + i }, at: [15, z] })),
    // Every wall painted, most of them twice
    { p: "bluesMural", v: { w: 7, h: 2, scene: "band" }, at: [4.05, 10.1], r: 90, y: 5.1 }, { p: "bluesMural", v: { w: 7, h: 2, scene: "garden" }, at: [25.95, 10.1], r: -90, y: 5.1 },
    { p: "bluesMural", v: { w: 7.6, h: 2.4, scene: "river" }, at: [4.05, 23], r: 90, y: 4.6 }, { p: "bluesMural", v: { w: 10.6, h: 2.6, scene: "train" }, at: [25.95, 20.4], r: -90, y: 4.7 },
    { p: "folkPainting", v: { kind: "hand", tone: 1, w: 1.1, h: 1.3 }, at: [4.05, 18.2], r: 90, y: 1.9 }, { p: "folkPainting", v: { kind: "heart", tone: 2 }, at: [25.95, 26.2], r: -90, y: 2.3 }, { p: "folkPainting", v: { kind: "sun", tone: 3, w: 1.2, h: 1.4 }, at: [25.97, 15.1], r: -90, y: 2.5 },
    { p: "folkPainting", v: { kind: "sun", tone: 2, w: 1.1, h: 1.3 }, at: [7, 6.03], y: 2.5 }, { p: "folkPainting", v: { kind: "guitar", tone: 0, w: 1.1, h: 1.3 }, at: [23, 6.03], y: 2.5 },
  ],
  signs: [
    { text: "Crossroads", at: [4.4, 3.05, 24.2], h: 0.56, style: "neon", color: 0xff8a1a, back: 0x1c0e0a, boost: 1.05, light: false, r: 60 },
    { text: "Rhythm & Riffs", at: [25.1, 3.2, 20], h: 0.62, style: "neon", color: 0x2a9aff, back: 0x1c0e0a, boost: 1.05, light: false, r: -60 },
    { text: "Merch", at: [4.6, 3.15, 21.1], h: 0.56, style: "neon", color: 0xff3a3a, back: 0x1c0e0a, boost: 1.05, light: false, r: 60 },
    { text: "← Stage Door", at: [4.5, 3.05, 17.9], h: 0.46, style: "neon", color: 0x2ae078, back: 0x0a1410, boost: 1.05, light: false, r: 60 },
  ],
  crowd: [
    { at: [15, 9.55], pose: "talk", y: 0.55, look: { outfit: "gown", color: 0xc8302a } }, { at: [15, 6.9], pose: "play", y: 0.8, theme: "strip" }, { at: [17.8, 9.3], pose: "play", y: 0.55, look: { outfit: "suit", hat: "fedora" } }, { at: [12.4, 9.3], pose: "play", y: 0.55, look: { outfit: "suit", hat: "fedora" } }, { at: [11.4, 9.2], pose: "play", y: 0.55, look: { outfit: "suit", hat: "fedora" } }, { at: [18.85, 8.4], r: -10, pose: "play", y: 0.55, look: { outfit: "suit" } }, { at: [10.7, 8.5], r: 230, pose: "sit", y: 0.67, look: { outfit: "suit", hat: "fedora" } },
    // The pit
    ...[[11.4, 11.8, "cheer"], [12.8, 11.7, "photo"], [14, 12.1, "cheer"], [16.6, 11.8, "cheer"], [17.8, 12.2, "dance"], [19, 11.7, "clap"], [20.2, 12.2, "cheer"], [10.6, 13.1, "dance"], [12.2, 13.2, "clap"], [13.4, 13.6, "dance"], [17, 13.4, "cheer"], [18.5, 13.5, "dance"], [19.8, 13.8, "photo"], [11.4, 14.7, "cheer"], [13, 15, "dance"], [17.4, 14.9, "clap"], [18.8, 15.1, "cheer"]].map(([x, z, pose], i) => ({ at: [x, z], r: 180 + ((i * 37) % 30) - 15, pose, theme: ["club", "strip", "casino"][i % 3] })),
    // Upstairs
    ...[[7.6, "cheer"], [8.9, "clap"], [10.2, "drink"], [11.5, "cheer"], [18.6, "cheer"], [19.9, "photo"], [21.2, "cheer"], [22.4, "clap"]].map(([x, pose], i) => ({ at: [x, 6.65], y: 4.25, pose, theme: ["strip", "club", "formal"][i % 3] })),
    ...[[5, 8.4, 90, "cheer"], [5, 11, 90, "clap"], [25, 9.2, -90, "cheer"], [25, 10.9, -90, "drink"]].map(([x, z, r, pose]) => ({ at: [x, z], r, y: 2.12, pose, theme: "formal" })),
    { at: [8.52, 23.3], r: -90, pose: "sit", y: 0.1 }, { at: [6.68, 23.3], r: 90, pose: "sit", y: 0.1, theme: "strip" }, { at: [11.12, 26.3], r: -90, pose: "sit", y: 0.1, theme: "formal" }, { at: [9.28, 26.3], r: 90, pose: "sit", y: 0.1, theme: "strip" }, { at: [5.6, 24.6], r: -90, pose: "point", theme: "strip" },
    { at: [24.7, 20.4], r: -90, pose: "serve", look: { outfit: "dealer" } }, { at: [22.5, 18.65], r: 90, pose: "sit", y: 0.24, theme: "strip" }, { at: [22.5, 20], r: 90, pose: "sit", y: 0.24, theme: "club" }, { at: [20.6, 24.6], pose: "sit", y: 0.12, theme: "club" }, { at: [23.4, 25.9], r: -80, pose: "sit", y: 0.14, theme: "club", look: { carry: "phone" } }, { at: [18.4, 18.5], r: 170, pose: "drink", theme: "strip" },
    { path: [[13.4, 25.6], [13.4, 16.4], [8, 15.8], [13.4, 16.4]] }, { path: [[17, 24.4], [17.2, 21.8], [17.2, 16.4], [17.2, 21.8]], theme: "strip", look: { outfit: "dealer", carry: "tray" } },
  ],
};

const hob_green_room = {
  // Knocked through: the wall that hid the corridor is gone, and the load-in dock opens off the south side.
  tiles: [{ tile: "CARPET", x: 24, y: 8, w: 4, h: 14 }, { tile: "PATH", x: 6, y: 22, w: 22, h: 5 }],
  theme: {
    base: "wood", wallHeight: 3.7, cove: 0xffb45a, sconce: null, wash: 0.2,
    floors: { CARPET: "parquet", PATH: "concrete" },
    cam: { pitch: 44, dist: 15.5, fov: 37, look: 1.2 },
    ambient: { sky: 0xffd8b8, ground: 0x3a3020, intensity: 0.74 }, key: { color: 0xffe0c0, intensity: 0.95 },
    haze: { amount: 0.03, near: 26, far: 56, color: 0x4a2a18 }, grade: { sat: 1.16, contrast: 1.1, shadow: 0x120a0a, light: 0xfff0dc, bloom: 0.42 },
  },
  props: [
    { p: "loungeRug", v: { w: 6.6, d: 4.8, c: 0x7a1c2c, c2: 0xe0a24a, c3: 0x123c38 }, at: [15, 13.6] },
    { p: "greenRoomSofa", at: [15, 12], solid: [3.4, 1], use: { prompt: "Sink in", speaker: "Green Sofa", say: ["Four decades of legends have napped here. You find three guitar picks and a tooth.", "The velvet remembers. The velvet wishes it didn't."] } },
    { p: "candyTable", at: [15, 13.8], solid: [1.7, 0.8], use: { prompt: "Take an M&M", speaker: "The Bowl", say: ["You find a brown one. Somewhere, a tour manager faints.", "One of each color, minus the one in the contract.", "They're counted. Everything back here is counted."] } },
    { p: "tubChair", v: { c: 0x9a2438 }, at: [12.3, 13.8], r: 70, solid: [0.8, 0.8] }, { p: "tubChair", v: { c: 0x9a2438 }, at: [17.7, 13.8], r: -70, solid: [0.8, 0.8] },
    { p: "fringeLamp", at: [12.7, 11.8], solid: [0.5, 0.5] }, { p: "fringeLamp", at: [17.3, 11.8], solid: [0.5, 0.5] },
    // Paper on every wall
    ...[9.7, 17, 24.3].map((x, v) => ({ p: "posterWall", v: { v }, at: [x, 8.02] })), ...[[11.6, 1], [18.9, 2]].flatMap(([z, v]) => [{ p: "posterWall", v: { v, h: 4.4 }, at: [6.02, z], r: 90 }, { p: "posterWall", v: { v: 2 - v, h: 4.4 }, at: [27.98, z + 0.4], r: -90 }]),
    // North wall: mirrors, fridge, rider, piano, trophies
    { p: "vanityMirrors", v: { n: 3 }, at: [9.2, 8.03], solid: [4.5, 1.4], use: { prompt: "Check your look", speaker: "Mirror", say: ["Forty-eight bulbs and not one of them is on your side.", "You practise the face you'll make when you lose. It's already good."] } },
    { p: "miniFridge", at: [12.4, 8.5], solid: [0.8, 0.8], use: { prompt: "Raid the fridge", speaker: "Mini Fridge", say: ["Six waters, one oat milk, a set list from 1998.", "The label says BAND ONLY. You have been in a band emotionally."] } },
    { p: "riderBoard", at: [14.7, 8.05], y: 1.95, s: 1.3, use: { prompt: "Read the rider", speaker: "The Rider", area: [13.6, 8, 15.8, 8.6], say: ["Item 4: no brown ones. Underlined three times, in three handwritings.", "Item 6: nobody named Kevin. There is a story. Nobody will tell it.", "Item 9, in different ink: one llama. Non-negotiable. It worked."] } },
    { p: "backstageTV", at: [17.8, 8.6], solid: [1, 0.8], use: { prompt: "Watch the feed", speaker: "The Telly", say: ["The stage next door, two seconds late. The drummer is three.", "Channel 4 is Betty's volcano. People have paid for worse."] } },
    { p: "uprightPiano", at: [20.6, 8.5], solid: [1.6, 1.6], use: { prompt: "Play the piano", speaker: "Upright Piano", say: ["Middle C sticks. It has been in the contract since 2003.", "You play four bars of the blues. The room forgives you.", "In tune-ish, as specified."] } },
    { p: "trophyShelf", at: [24.5, 8.04], use: { prompt: "Admire the awards", speaker: "Trophy Shelf", area: [23, 8, 26, 9.2], say: ["'Longest Solo' is still under appeal. The solo is also still going.", "Second Loudest. They asked for a recount and couldn't hear the answer.", "One of these is for bowling. Nobody has admitted which."] } },
    { p: "neonSign", v: { shape: "guitar", s: 0.95 }, at: [20.6, 8.06], y: 3 },
    // Soundcheck corner
    { p: "loungeRug", v: { w: 5.4, d: 4, c: 0x1f4a5a, c2: 0xe8a84a, c3: 0x4a1424 }, at: [9.2, 18.6] },
    { p: "drumKit", v: { c: 0x1f7a6a, riser: false }, at: [8.6, 18], r: 25, solid: [2, 1.8], use: { prompt: "Soundcheck", encounter: "house_of_blues" } },
    { p: "micStand", at: [10.9, 19.6] }, { p: "ampStack", v: { stack: false, c: 0x5a2418, grille: 0xc8a868 }, at: [11, 17.4], r: 20, solid: [0.9, 0.7] }, { p: "ampStack", at: [6.7, 16.6], r: 60, solid: [0.8, 0.9] },
    { p: "guitarRack", v: { set: 1 }, at: [6.6, 20.4], r: 60, solid: [1.2, 0.8] },
    { p: "recordConsole", at: [6.4, 14.4], r: 90, solid: [1.9, 0.7], use: { prompt: "Play a record", speaker: "Record Player", say: ["Side B of Delta Debt. It sounds better the more you owe.", "Someone filed the blues under R, for rent."] } },
    { p: "costumeRail", at: [6.8, 11.6], r: 68, solid: [2.1, 0.8], use: { prompt: "Try the sequins", speaker: "Wardrobe", say: ["The gold one fits. The gold one fits everyone. That's the curse.", "A label reads: DO NOT WASH, DO NOT ASK."] } },
    // The support act has the good corner
    { p: "loungeRug", v: { w: 4.2, round: true, c: 0x5a2a6a, c2: 0xf0b850, c3: 0x1f5a58 }, at: [23.4, 11.6] },
    { p: "supportLlama", at: [23.4, 11.4], r: -18, solid: [1.5, 1.6], use: { prompt: "Greet the llama", speaker: "The Llama", say: ["She opened for the Bust Outs in Reno. They asked to open for her.", "The sunglasses stay on. It is in the rider, and on the llama.", "She looks at you, chews, and reconsiders the industry."] } },
    { p: "greenRoomBuffet", at: [27.3, 11.4], r: -90, solid: [2.4, 0.9], use: { prompt: "Raid catering", speaker: "Catering", say: ["Tiny sandwiches, load-bearing toothpicks.", "The gumbo is unattended, exactly as the rider demands."] } },
    { p: "guitarCases", at: [20.2, 11.8], r: -12, solid: [1.4, 1.1], use: { prompt: "Open the case", speaker: "Guitar Case", say: ["A gold hollow-body, a backstage pass and somebody's parking ticket.", "Stickers from every town that paid. It's a small case."] } },
    { p: "poolTable", v: { felt: 0x1c7048 }, at: [17, 18.8], solid: [2.8, 1.6], use: { prompt: "Kill time", speaker: "Pool Table", say: ["Forty minutes to doors. You lose to yourself, twice."] } },
    { p: "loungeRug", v: { w: 5.4, d: 3.6, c: 0x2a3a7a, c2: 0xf0b850, c3: 0x5a1420 }, at: [22.6, 18.4] },
    { p: "pizzaTower", at: [21, 18.4], solid: [0.8, 0.8], use: { prompt: "Take a slice", speaker: "Pizza Tower", say: ["Fifteen boxes. The top one is tonight. The bottom one is a different lineup.", "Structural engineers have asked us to stop. The drummer has asked for extra olives."] } },
    { p: "pinball", v: { kind: "ranch" }, at: [27.2, 18.4], r: -90, solid: [0.8, 1.4], use: { prompt: "Play pinball", speaker: "High Noon", say: ["The band has a system. The band also has four hundred dollars of tilt debt."] } },
    // A man behind two ferns
    { p: "nothingToSeeHere", at: [25, 20], r: -12, use: { prompt: "Ask his name", speaker: "Nevik", area: [23.6, 19.4, 26.4, 21.2], say: ["'Me? Nevik. Nothing like Kevin. Ask anybody. Actually, don't.'", "'I'm with the plant.' The plant declines to comment.", "'If anyone asks about a bull, I've been here all night. With the plant.'"] } },
    { p: "planter", v: { kind: "fern" }, at: [24.2, 20.5], solid: [0.7, 0.7] }, { p: "planter", v: { kind: "fern" }, at: [25.8, 20.5], solid: [0.7, 0.7] },
    // Flight cases between the room and the dock
    ...[[6.9, 21.6], [8.4, 21.7], [12.6, 21.8], [14, 21.7], [17.8, 21.8], [19.2, 21.7]].map(([x, z], i) => ({ p: "caseTower", v: { set: i, n: 2, low: true }, at: [x, z], r: (i % 3) * 8 - 8, solid: [1.3, 0.8] })), { p: "caseTower", v: { set: 1, n: 4 }, at: [11.2, 10.4], r: 8, solid: [1.1, 0.8], use: { prompt: "Read the labels", speaker: "Flight Cases", say: ["NOT DRUMS. It is drums.", "The one marked KEVIN is empty. It has air holes."] } }, { p: "caseTower", v: { set: 2, n: 4 }, at: [27.1, 16.9], r: -86, solid: [0.8, 1.1] }, { p: "caseTower", v: { set: 3, n: 3 }, at: [22.6, 8.6], r: 5, solid: [1.2, 0.8] },
    { p: "loadDoor", at: [27.98, 24.2], r: -90, solid: [3.6, 0.6], use: { prompt: "Peek outside", speaker: "Load-In", say: ["The van is idling. It has been idling since the second tour.", "The shutter is stuck half way. So is the tour."] } },
    ...[[7.2, 24.6, 70, 3], [9.3, 25.6, 0, 0], [22.6, 25.8, -10, 2]].map(([x, z, r, set]) => ({ p: "caseTower", v: { set, n: 1 }, at: [x, z], r, solid: r > 45 ? [0.8, 1.2] : [1.3, 0.8] })), ...[[25.6, 22.6], [26.4, 25.9], [12.4, 22.9]].map((at) => ({ p: "backstageCone", at })),
    { p: "ampStack", v: { stack: false }, at: [13.4, 25.7], r: 14, solid: [1, 0.7] }, { p: "ampStack", v: { stack: false, c: 0x5a2418, grille: 0xc8a868 }, at: [14.6, 25.9], r: -8, solid: [1, 0.7] },
    { p: "dockPaint", at: [17, 24.45] },
    { p: "cableDrumTable", at: [18.6, 24.8], solid: [1.4, 1.4], use: { prompt: "Watch the card game", speaker: "Road Crew", say: ["They're playing for who carries the drums. It has never not been Dave.", "The deck has five aces. Everyone knows. It's more of a ritual."] } }, ...[[17.4, 25.1, 80], [19.8, 24.4, -80], [18.8, 26, 180]].map(([x, z, r]) => ({ p: "roadCase", v: { w: 0.7, h: 0.32, d: 0.6, text: "SIT" }, at: [x, z], r, solid: [0.7, 0.7] })),
    { p: "merchPallet", at: [24.6, 25.9], r: 6, solid: [1.2, 1], use: { prompt: "Check the cartons", speaker: "Merch Pallet", say: ["Four hundred 'I'm With Kevin' shirts. They were ordered before the incident.", "Kazoos, gold, two gross. Nobody signed for these."] } },
    { p: "backstageMess", v: { w: 9, d: 5 }, at: [20.4, 14.8] }, { p: "backstageMess", v: { w: 8, d: 4.6, v: 1 }, at: [11, 16.4] }, { p: "backstageMess", v: { w: 13, d: 4.4, v: 2 }, at: [17, 24.2] },
    ...[[9.4, 4.7], [21.8, 5.2]].map(([z, y], i) => ({ p: "bluesFestoon", v: { w: 22, y, n: 3 + (i % 2) }, at: [17, z] })),
    { p: "planter", v: { kind: "palm" }, at: [6.6, 9.7], solid: [0.7, 0.7] },
  ],
  signs: [{ text: "The Green Room", at: [14.7, 3.36, 8.14], h: 0.8, style: "neon", color: 0x2ae078, back: 0x0a1410, boost: 1.05, light: false }],
  crowd: [
    { at: [14, 12.2], pose: "sleep", y: 0.14, theme: "strip" }, { at: [16, 12.2], pose: "sit", y: 0.14, theme: "club", look: { carry: "phone" } }, { at: [12.3, 13.8], r: 70, pose: "sit", y: 0.14, theme: "club" }, { at: [9.9, 9.1], r: 180, pose: "sit", y: 0.12, theme: "club" }, { at: [8.4, 9.1], r: 180, pose: "sit", y: 0.12, theme: "strip" },
    { at: [20.6, 9.45], r: 180, pose: "sit", y: 0.12, theme: "formal" }, { at: [17.4, 20.3], r: 180, theme: "strip", pose: "point" }, { at: [15, 18.6], r: 90, pose: "drink", theme: "strip" }, { at: [21.9, 12.7], r: 135, pose: "photo", theme: "strip" }, { at: [22.4, 13.4], r: 160, pose: "clap", theme: "strip" },
    { at: [25, 20], r: -12, pose: "play", look: { outfit: "suit", color: 0x8a7a52, hat: "fedora", beard: "moustache", glasses: "clear", hairstyle: "short" } }, { at: [8.35, 17.45], r: 25, pose: "play", theme: "strip" }, { at: [10.9, 19.2], pose: "talk", look: { outfit: "biker" } },
    { at: [9.3, 25.5], r: 90, pose: "sit", y: 0.36, look: { outfit: "hoodie", color: 0x2a2a34 } }, { at: [22.6, 25.7], r: -20, pose: "sleep", y: 0.32, look: { outfit: "hoodie", color: 0x3a4a3a } }, { at: [24.6, 23.6], r: 110, pose: "sweep", look: { outfit: "hoodie", color: 0x2a2a34, hat: "cap" } }, { at: [15.2, 24.3], r: 60, pose: "phone", look: { outfit: "security" } }, ...[[17.4, 25.1, 80, 0x4a2a5a], [19.8, 24.4, -80, 0x2a2a34], [18.8, 26, 180, 0x5a2a2a]].map(([x, z, r, color]) => ({ at: [x, z], r, pose: "sit", y: 0.14, look: { outfit: "hoodie", color } })),
    { path: [[25.6, 15], [18.6, 15.6], [18.6, 10.2], [18.6, 15.6]], theme: "strip" }, { path: [[10.4, 23.2], [22.6, 23.2], [22.4, 16.6], [22.6, 23.2]], look: { outfit: "hoodie", color: 0x2a2a34, hat: "cap", carry: "suitcase" } },
  ],
};

export const NIGHTLIFE_ROOMS = { betty_bar, skyfall_lounge, gentlemans_club, house_of_blues, hob_green_room };
