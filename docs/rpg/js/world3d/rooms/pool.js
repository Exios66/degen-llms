/** Pool wing: the wave pool beach, cabanas, beach club, rave stage and Shark Reef. */

const palm = (x, z, h = 3.4, r = 0, lit = false) => ({ p: "palm", v: { h, lit }, at: [x, z], r, solid: [0.7, 0.7] });
/** A palm growing out of a `bed`, which already blocks the ground. */
const bedPalm = (...args) => ({ ...palm(...args), solid: undefined });
const bed = (x, z, w, d, n = 0, r = 0) => ({ p: "tropicBed", v: { w, d, n }, at: [x, z], r, solid: [w, d] });
const torch = (x, z, light = true) => ({ p: "tikiTorch", v: { light }, at: [x, z], solid: [0.6, 0.6] });
const TOWELS = [0x2fb6b4, 0xff9a76, 0xf25c8a, 0xf6c83a];
/** Loungers side by side, left to right as seen from their feet; `c` adds an umbrella. */
const loungers = (x, z, r, towels, { gap = 1.7, c, use } = {}) => ({ p: "loungerRow", v: { towels: towels.map((t) => TOWELS[t]), gap, c }, at: [x, z], r, solid: [(towels.length - 1) * gap + 0.8, 1.8], ...(use ? { use } : {}) });

/** Clipped shrubs along the wall tops and the resort's lower floors beyond the north wall. */
const horizon = (night = false) => [
  { p: "resortFacade", v: { night }, at: [15, -5], y: -0.5 },
  ...[6.8, 23.2].map((x, k) => ({ p: "shrubRow", v: { n: 12.5, k }, at: [x, 0.7], y: 1.05 })),
  ...[[0.9, 90], [29.1, -90]].map(([x, r]) => ({ p: "shrubRow", v: { n: 28 }, at: [x, 14.5], r, y: 1.05 })),
  ...[[-0.5, 6, 0], [30.6, 9, 90], [-0.8, 15.5, 200], [30.8, 18, 40], [6, -1.6, 0], [23.6, -1.4, 160], [11.4, -2, 90], [19.2, -2, 250]].map(([x, z, r]) => ({ p: "palm", v: { h: 4.6, lit: night }, at: [x, z], r, y: -0.5 })),
];

const mandalay_beach = {
  theme: {
    base: "pool", trim: 0x8a6440, ground: 0x4a5a38, floors: { PATH: "deckWood", AQUA: "deckWood" },
    water: { shallow: 0x3fe0d4, deep: 0x0a6a9a, glow: 0.6, basin: 0x3fb8c0, coping: null, glint: 0xa08868 },
  },
  // One lagoon with a south-facing shore instead of four basins, and a boardwalk around the sand.
  tiles: [
    { tile: "SAND", x: 2, y: 2, w: 26, h: 26 },
    { tile: "WATER", x: 8, y: 6, w: 14, h: 8 }, { tile: "WATER", x: 17, y: 4, w: 8, h: 2 },
    { tile: "PATH", x: 12, y: 2, w: 5, h: 4 }, { tile: "PATH", x: 4, y: 4, w: 8, h: 2 }, { tile: "PATH", x: 4, y: 6, w: 2, h: 16 },
    { tile: "PATH", x: 2, y: 14, w: 2, h: 3 }, { tile: "PATH", x: 6, y: 20, w: 20, h: 2 }, { tile: "PATH", x: 24, y: 14, w: 2, h: 6 },
    { tile: "PATH", x: 26, y: 14, w: 2, h: 3 }, { tile: "PATH", x: 14, y: 22, w: 3, h: 6 },
  ],
  npcs: { lifeguard_lou: { x: 18, y: 17 }, shark_reef_guide: { x: 6, y: 13 } },
  props: [
    ...horizon(),
    { p: "surf", v: { w: 14, d: 7.3 }, at: [15, 14] },
    { p: "grottoFalls", v: { w: 8.6 }, at: [21, 3.6], solid: [8, 2.4] },
    { p: "beachArch", v: { text: "Mandalay Beach" }, at: [15.5, 2.5] },
    { p: "lagoonEdge", v: { n: 7 }, at: [11, 5.95] }, { p: "lagoonEdge", v: { n: 7, k: 3 }, at: [7.9, 9.5], r: 90 }, { p: "lagoonEdge", v: { n: 7, k: 3 }, at: [22.1, 9.5], r: -90 }, { p: "lagoonEdge", v: { n: 3 }, at: [23.6, 6.05] },
    { p: "towelHut", at: [9.5, 2.9], solid: [3, 1.6], use: { prompt: "Pool events", encounter: "pool_events" } },
    { p: "surfRack", v: { n: 5 }, at: [5.6, 2.8], solid: [3, 0.9], use: { prompt: "Rent a board", encounter: "pool_wave" } },
    { p: "lifeguardTower", at: [20.3, 17], solid: [1.9, 1.9], use: { prompt: "Ask Lou", npc: "lifeguard_lou" } },
    // Front row on the surf.
    loungers(8.4, 17.6, 180, [1, 0], { c: 0xe85a44 }),
    loungers(12.2, 17.6, 180, [3, 2], { c: 0x15808c, use: { prompt: "Lie down", say: ["The towel is warm. So is the drink.", "A wave set every hour. You have seen three and moved for none."] } }),
    { p: "sandResort", at: [15.9, 16.6], solid: [1.8, 1.4], use: { prompt: "Inspect sandcastle", say: ["Forty-three storeys, three wings, one bucket. Better occupancy than the real one."] } },
    loungers(22.8, 17.4, 180, [1], { c: 0xe0962a }),
    // Lagoon sides.
    loungers(6.8, 9.2, 90, [3, 0, 2], { gap: 1.8 }), loungers(23.6, 9.4, -90, [1, 2, 0], { gap: 1.8 }),
    { p: "palapa", at: [25.9, 8.5], solid: [0.9, 0.9] }, { p: "palapa", at: [25.9, 11.6], solid: [0.9, 0.9] },
    // Volleyball court and the snack end.
    { p: "volleyNet", at: [8.2, 24.7], solid: [5.6, 0.4], use: { prompt: "Join the rally", say: ["Point to them. The sand was in your eyes, and also under your feet, and also winning."] } },
    { p: "beachBall", v: { r: 0.26 }, at: [9.6, 23.4] }, { p: "beachBall", v: { r: 0.3 }, at: [17.3, 19] },
    { p: "iceCart", at: [20.6, 23.4], solid: [1.7, 0.9], use: { prompt: "Buy a cone", encounter: "bar_beach_club" } },
    { p: "poolBoard", v: { title: "Today", lines: ["10  Sunrise yoga", "1  Wave set", "4  Belly flop final", "9  Moonlight rave"] }, at: [17.9, 23], r: -12, solid: [1, 0.6], use: { prompt: "What's on", encounter: "pool_events" } },
    { p: "poolBoard", v: { title: "Shark Reef", lines: ["Tunnel this way", "Five species", "One camera", "Do not tap"], c: "#ff9a76" }, at: [3, 12.9], solid: [1, 0.6], use: { prompt: "Read board", npc: "shark_reef_guide" } },
    loungers(21.2, 26, 0, [2, 0], { c: 0xf25c8a }), { p: "palapa", at: [24.6, 24.4], solid: [0.9, 0.9] },
    // On the water.
    { p: "poolFloat", v: { kind: "flamingo" }, at: [10.4, 9] }, { p: "poolFloat", v: { kind: "ring", c: 0x2fb6b4 }, at: [13.4, 7.6] },
    { p: "poolFloat", v: { kind: "lounge", c: 0xff7a3c }, at: [18.6, 9.6] }, { p: "poolFloat", v: { kind: "duck", c: 0xffd23a }, at: [15.2, 10.6] },
    // Planting.
    bed(3, 7.4, 1.6, 4, 1), bedPalm(3, 6.4, 4), bedPalm(3.1, 9.4, 3.2, 80), bed(2.9, 19.2, 1.5, 3.6, 2), bedPalm(2.8, 18.4, 3.8, 200),
    bed(27, 6.8, 1.6, 2, 3), bedPalm(27.1, 6.8, 4, 120), bed(27.1, 19.6, 1.5, 4, 1), bedPalm(27, 18.8, 3.6, 10),
    bed(3.2, 26.8, 2.2, 1.4, 4), palm(2.9, 25.4, 2.8, 160), bed(26.6, 26.8, 2.2, 1.4, 0), palm(3, 3.2, 4.2, 30),
    bed(12.6, 26.8, 2, 1.2, 2), bed(18.4, 26.9, 1.6, 1.2, 3),
    torch(6.5, 19.3), torch(23.4, 19.5),
  ],
  crowd: [
    { at: [11.4, 17.5], r: 180, pose: "sit", theme: "pool", y: 0.02 }, { at: [23.5, 9.4], r: -90, pose: "sit", theme: "pool", y: 0.02 }, { at: [6.9, 9.2], r: 90, pose: "sit", theme: "pool", y: 0.02 },
    { at: [12, 11.4], r: 160, pose: "cheer", theme: "pool", y: -0.75 }, { at: [17.2, 11.6], r: -30, pose: "wave", theme: "pool", y: -0.8 }, { at: [19.8, 7.6], r: 200, pose: "idle", theme: "pool", y: -0.85 },
    { at: [18.6, 9.5], r: 20, pose: "sit", theme: "pool", y: -0.25 },
    { at: [7, 23.6], r: 0, pose: "cheer", theme: "pool" }, { at: [9.8, 26.2], r: 180, pose: "wave", theme: "pool" }, { at: [9.6, 2.7], r: 0, theme: "pool", pose: "serve" },
    { path: [[4.9, 5], [4.9, 20.8], [24.8, 20.8], [24.8, 15]], theme: "pool" }, { path: [[7, 15.3], [22, 15.3]], theme: "pool" }, { path: [[15.5, 26], [15.5, 21], [6, 21]], theme: "pool" },
    { at: [21.7, 23.9], r: -60, theme: "pool", pose: "drink" },
  ],
};

const BOOK = { prompt: "Book a cabana", encounter: "pool_cabanas" };
const cabana = (x, z, c, r = 0, use = null) => ({ p: "cabana", v: { c }, at: [x, z], r, solid: [3.6, 2.6], ...(use ? { use } : {}) });
const daybed = (x, z, c = 0xf25c8a, r = 0) => ({ p: "daybed", v: { c }, at: [x, z], r, solid: [1.9, 1.9] });
const tub = (x, z) => ({ p: "hotTub", at: [x, z], use: { prompt: "Get in", encounter: "pool_hot_tubs", area: [x - 2.6, z - 2.6, x + 2.6, z + 2.6] } });

const cabana_row = {
  theme: {
    base: "pool", trim: 0x8a6440, ground: 0x4a4a34, floors: { PATH: "deckWood", AQUA: "deckStone" },
    water: { shallow: 0x5af0e0, deep: 0x1a9ab0, glow: 0.9, basin: 0x4fd0d0, coping: null, glint: 0xa08868 },
    sky: { top: 0x3a4a9a, mid: 0xff9a7a, low: 0xffb07a, stars: 0.2 }, fog: { color: 0xd8806a },
    key: { color: 0xffb884, intensity: 2.2, dir: [0.7, 0.8, 0.45] }, ambient: { sky: 0xb0b4f4, ground: 0xa06858, intensity: 1.2 },
  },
  tiles: [
    { tile: "SAND", x: 2, y: 2, w: 26, h: 26 }, { tile: "PATH", x: 2, y: 2, w: 26, h: 3 },
    { tile: "PATH", x: 12, y: 5, w: 6, h: 22 }, { tile: "PATH", x: 2, y: 13, w: 26, h: 5 },
    ...[[5, 5], [18, 5], [5, 18], [18, 18]].map(([x, y]) => ({ tile: "AQUA", x, y, w: 7, h: 7 })),
    ...[[6, 6], [19, 6], [6, 19], [19, 19]].map(([x, y]) => ({ tile: "WATER", x, y, w: 5, h: 5 })),
  ],
  npcs: { hot_tub_hal: { x: 12, y: 9, direction: "left" }, cabana_curtis: { x: 15, y: 17 } },
  props: [
    ...horizon(),
    cabana(4.2, 3.6, 0x15808c), cabana(8.4, 3.6, 0xe0705a, 0, { ...BOOK, area: [2.4, 2.3, 10.2, 4.9] }),
    cabana(21.6, 3.6, 0xe0705a, 0, { ...BOOK, area: [19.8, 2.3, 27.6, 4.9] }), cabana(25.8, 3.6, 0x15808c),
    { p: "tikiBar", v: { w: 4, sign: "Shade Tax" }, at: [15, 3.7], solid: [4.4, 2.4], use: { prompt: "Order a drink", encounter: "bar_beach_club" } },
    ...[13.4, 14.5, 15.5, 16.6].map((x) => ({ p: "stool", v: { c: 0x2fb6b4, back: false }, at: [x, 5.35] })),
    tub(8.5, 8.5), tub(21.5, 8.5), tub(8.5, 21.5), tub(21.5, 21.5),
    { p: "fireFountain", v: { w: 4.4, d: 2 }, at: [15, 14.6], solid: [4.4, 2], use: { prompt: "Warm your hands", say: ["Three fires on a pond. Someone signed off on this.", "The lotus are real. The flames are metered."] } },
    cabana(3.9, 21.5, 0xe2a03a, 90, BOOK), cabana(26.1, 21.5, 0xe2a03a, -90), cabana(26.1, 15.5, 0xf25c8a, -90, { ...BOOK, area: [24.8, 13.7, 27.4, 23.3] }),
    daybed(3.6, 9.4, 0x2fb6b4, 45), daybed(26.4, 9.4, 0x2fb6b4, -45), daybed(13.2, 20.4, 0xf25c8a, 30), daybed(16.8, 20.4, 0xf25c8a, -30),
    loungers(7.5, 26, 0, [0, 2], { gap: 1.8, c: 0xe2a03a, use: { prompt: "Lie down", say: ["You close your eyes for one minute. It is now a different kind of evening."] } }), loungers(21.5, 26, 0, [3, 1], { gap: 1.8, c: 0x15808c }),
    { p: "poolBoard", v: { title: "Hot tubs", lines: ["99 degrees", "All day", "Every day", "Ask Hal why"] }, at: [12.4, 11.9], r: 12, solid: [1, 0.6] },
    { ...daybed(15, 25.6, 0xe2a03a), use: { prompt: "Grab a towel", say: ["One towel per guest. You take two. Nobody has ever stopped anybody."] } },
    bed(3.4, 12, 2, 1.2, 1), palm(2.9, 12.9, 3.6, 40), bed(3.4, 18.1, 2, 1, 2), bed(26.5, 12, 2, 1.2, 3), palm(27.2, 12.8, 3.6, 200), bed(26.5, 18.4, 2, 0.9, 0),
    palm(12.6, 6.6, 3.2, 90), palm(17.4, 6.6, 3.2, 270), bed(3.3, 26.3, 2, 1.6, 4), bedPalm(3, 26, 3, 20), bed(26.7, 26.3, 2, 1.6, 1), bedPalm(27, 26, 3, 120),
    bed(11.8, 26.6, 1.6, 1.1, 2), bed(18.2, 26.6, 1.6, 1.1, 3),
    torch(12.4, 12.7), torch(17.6, 12.7), torch(12.4, 17.6, false), torch(17.6, 17.6, false), torch(12.4, 23.2), torch(17.6, 23.2), torch(6.3, 4.9, false), torch(23.7, 4.9, false),
  ],
  crowd: [
    { at: [8, 7.4], r: 20, pose: "sit", theme: "pool", y: -0.42 }, { at: [9.6, 8.2], r: -70, pose: "drink", theme: "pool", y: -0.62 }, { at: [21.4, 7.3], r: 0, pose: "sit", theme: "pool", y: -0.42 },
    { at: [20.2, 21], r: 70, pose: "wave", theme: "pool", y: -0.62 }, { at: [22.6, 21.6], r: -80, pose: "idle", theme: "pool", y: -0.62 }, { at: [8.6, 20.6], r: 10, pose: "drink", theme: "pool", y: -0.6 },
    { at: [15, 3.4], r: 0, theme: "pool", pose: "serve" }, { at: [14.5, 5.35], r: 180, theme: "pool", pose: "sit", y: 0.2 },
    { at: [21.6, 3], r: 0, theme: "pool", pose: "sit", y: 0.14 }, { at: [3.7, 9.5], r: 45, theme: "pool", pose: "sit", y: 0.14 },
    { path: [[4, 16], [24, 16], [24, 13.2], [11.8, 13.2]], theme: "pool" }, { path: [[15, 11], [15, 7], [12.8, 7.8]], theme: "pool" }, { path: [[15, 24], [15, 18.6]], theme: "pool" },
  ],
};

const beach_club = {
  theme: {
    base: "night", wall: "stucco", wallHeight: 1.1, trim: 0x5a3c50, floors: { PATH: "deckWood", STAGE: "deckWood", AQUA: "deckStone" },
    sky: { top: 0x1a1850, mid: 0xb0487a, low: 0xff8a6a, stars: 0.7 }, fog: { color: 0x6a3050, near: 45, far: 170 }, ground: 0x3a2434,
    key: { color: 0xffa890, intensity: 1.35, dir: [-0.6, 0.8, 0.5] }, ambient: { sky: 0x9a8af0, ground: 0x7a3a50, intensity: 1.1 },
    water: { shallow: 0x4af0ea, deep: 0x2a3ac0, glow: 1.1, basin: 0x3a80e0, coping: 0xf0d8c0, glint: 0x9a7088 },
  },
  tiles: [
    { tile: "SAND", x: 2, y: 2, w: 26, h: 26 }, { tile: "PATH", x: 13, y: 2, w: 5, h: 5 }, { tile: "PATH", x: 9, y: 6, w: 13, h: 18 }, { tile: "PATH", x: 18, y: 5, w: 9, h: 2 }, { tile: "PATH", x: 22, y: 14, w: 6, h: 3 },
    { tile: "WATER", x: 10, y: 8, w: 11, h: 8 },
  ],
  npcs: { beach_dj: { x: 15, y: 17, direction: "down" } },
  props: [
    ...horizon(true),
    { p: "beachArch", v: { text: "Moorea Beach Club", w: 3.8, c: 0xff8ad0 }, at: [15.5, 2.5] },
    { p: "beachDecks", at: [15.5, 18.4], solid: [2.8, 0.8], use: { npc: "beach_dj", prompt: "Request a song" } },
    { p: "poolSpeakers", at: [12.9, 18.3], solid: [1.1, 0.8] }, { p: "poolSpeakers", at: [18.1, 18.3], solid: [1.1, 0.8] },
    { p: "beachFloor", v: { w: 9, d: 4 }, at: [15.5, 21.4], use: { prompt: "Dance", encounter: "pool_beach_club", area: [12, 20, 19, 23] } },
    { p: "tikiBar", v: { w: 6, sign: "Tiki Tide" }, at: [23, 3.7], solid: [6.4, 2.4], use: { prompt: "Order a drink", encounter: "bar_beach_club" } },
    ...[20.8, 22, 23.2, 24.4, 25.4].map((x, i) => ({ p: "stool", v: { c: i % 2 ? 0xf25c8a : 0x2fb6b4, back: false }, at: [x, 5.4] })),
    daybed(4, 4, 0xf25c8a, 20), daybed(7, 3.8, 0x7a4ce0, 0), daybed(10.1, 4, 0xf25c8a, -20),
    loungers(7.8, 11.5, 90, [0, 2, 0, 2], { gap: 1.8, use: { prompt: "Lie down", say: ["Bass travels well through a lounger."] } }), loungers(23.2, 10.4, -90, [2, 0, 2], { gap: 1.8 }),
    daybed(4, 9.2, 0x7a4ce0, 80), daybed(4, 13, 0x2fb6b4, 90), daybed(26.3, 9, 0x7a4ce0, -80), daybed(26.3, 12, 0x2fb6b4, -90),
    { p: "firePitLounge", at: [6, 20.4], solid: [4.8, 4], use: { prompt: "Sit by the fire", say: ["The fire is gas. The feeling is not.", "Somebody is explaining crypto. The fire does its best."] } },
    { p: "firePitLounge", v: { c: 0xd8c8f0, accent: 0xf25c8a }, at: [24.4, 21], solid: [4.8, 4] },
    { p: "festoon", v: { w: 13, h: 3.1, sag: 0.6, tones: [0xffd08a, 0xff8ad0] }, at: [15.5, 7.2] }, { p: "festoon", v: { w: 11, h: 3, sag: 0.5, tones: [0xffd08a, 0x7af0ea] }, at: [15.5, 16.7] },
    { p: "poolFloat", v: { kind: "flamingo" }, at: [12.6, 10.4] }, { p: "poolFloat", v: { kind: "lounge", c: 0x9a5aff }, at: [18.4, 11] }, { p: "poolFloat", v: { kind: "ring", c: 0xff7ab8 }, at: [15.6, 13.8] },
    { p: "beachBall", v: { r: 0.26, glow: true }, at: [11.8, 24.4] }, { p: "beachBall", v: { r: 0.26, glow: true }, at: [20.4, 17.4] },
    { p: "poolBoard", v: { title: "Tonight", lines: ["Sunset set  6", "Fire pit  8", "Neon on  9", "Rave next door"], c: "#ff9ad0" }, at: [12.2, 3.1], solid: [1, 0.6], use: { prompt: "What's on", encounter: "pool_events" } },
    { p: "surfRack", v: { n: 4 }, at: [21.5, 26.7], solid: [2.6, 0.9] },
    { p: "cocktailTable", at: [12, 26], solid: [0.7, 0.7] }, { p: "cocktailTable", at: [19, 26], solid: [0.7, 0.7] }, daybed(15.5, 26.2, 0xf25c8a, 0),
    bed(3, 6.6, 1.6, 1.8, 1), bedPalm(3, 6.6, 3.6, 30, true), bed(2.9, 16.4, 1.5, 2, 2), bedPalm(2.9, 16.4, 3.8, 120, true), bed(27.1, 6.9, 1.5, 1.2, 3), bed(27.1, 17.9, 1.5, 1.4, 4), bedPalm(27.2, 17.9, 3.6, 240, true),
    bed(4.4, 26.2, 3.4, 1.6, 0), bedPalm(3, 26, 3, 80, true), bed(26, 26.2, 3, 1.6, 2), bedPalm(27, 26, 3, 200, true),
    torch(9.3, 23.8), torch(21.7, 23.8),
  ],
  crowd: [
    { at: [13, 20.6], r: 160, pose: "dance", theme: "pool" }, { at: [14.6, 21.6], r: 20, pose: "dance", theme: "club" }, { at: [17.6, 20.8], r: 200, pose: "cheer", theme: "pool" }, { at: [18.6, 22.4], r: -40, pose: "dance", theme: "club" }, { at: [12.4, 22.6], r: 60, pose: "dance", theme: "pool" }, { at: [16.4, 22.8], r: 180, pose: "dance", theme: "pool" },
    { at: [23, 3.4], r: 0, theme: "pool", pose: "serve" }, { at: [22, 5.4], r: 180, theme: "club", pose: "sit", y: 0.2 },
    { at: [4, 20.4], r: 90, pose: "sit", theme: "club", y: 0.02 }, { at: [26.4, 21], r: -90, pose: "sit", theme: "pool", y: 0.02 },
    { at: [18.4, 10.9], r: 20, pose: "sit", theme: "pool", y: -0.25 }, { at: [14.4, 12], r: -20, pose: "cheer", theme: "pool", y: -0.75 },
    { path: [[21.6, 7], [21.6, 16.4], [9.5, 16.4], [9.5, 7]], theme: "pool" }, { path: [[15.5, 4], [15.5, 7], [22, 7]], theme: "club" },
  ],
};

const rave_stage = {
  theme: {
    base: "night", hours: false, wall: "nightclub", wallHeight: 1.1, trim: 0x3a2050, floors: { PATH: "stageBoards" },
    ambient: { sky: 0x6a62e8, ground: 0x3a1a4c, intensity: 0.62 }, key: { color: 0x8a9cff, intensity: 0.6 }, ground: 0x120a1e,
  },
  tiles: [{ tile: "SAND", x: 3, y: 10, w: 24, h: 18 }, { tile: "STAGE", x: 3, y: 3, w: 24, h: 7 }],
  npcs: { rave_dj: { x: 15, y: 6 } },
  props: [
    ...horizon(true).filter((item) => item.p !== "resortFacade"),
    { p: "raveStage", at: [15.5, 4], solid: [16.6, 0.9] },
    { p: "beachFloor", v: { w: 9, d: 4 }, at: [15.5, 7] },
    { p: "beachDecks", v: { w: 3.4, text: "MOONLIGHT", c: 0x9a4aff, c2: 0x35e0ff }, at: [15.5, 7.5], solid: [3.4, 0.8], use: { npc: "rave_dj", prompt: "Hail the DJ" } },
    { p: "poolSpeakers", v: { tall: true }, at: [5.2, 4.6], solid: [1.1, 0.9] }, { p: "poolSpeakers", v: { tall: true }, at: [25.8, 4.6], solid: [1.1, 0.9] },
    { p: "poolSpeakers", at: [9.2, 8.6], solid: [1.1, 0.9] }, { p: "poolSpeakers", at: [21.8, 8.6], solid: [1.1, 0.9] },
    { p: "laserFan", at: [11.2, 9] }, { p: "laserFan", v: { c: 0xff5ad0 }, at: [19.8, 9] },
    { p: "neonBar", at: [4.9, 15], r: 90, solid: [4, 3], use: { prompt: "Order a drink", encounter: "bar_beach_club" } }, { p: "neonBar", v: { c: 0x35e0ff, c2: 0xff4fb8 }, at: [25.1, 15], r: -90, solid: [4, 3], use: { prompt: "Order a drink", encounter: "bar_beach_club" } },
    ...[13.6, 15, 16.4].flatMap((z) => [{ p: "stool", v: { c: 0x7a4ce0, back: false }, at: [6, z] }, { p: "stool", v: { c: 0x7a4ce0, back: false }, at: [24, z] }]),
    { p: "glowSticks", at: [9, 19], solid: [0.7, 0.7], use: { prompt: "Take a glow stick", say: ["It is already glowing. It was glowing before you got here.", "You now have eleven glow sticks and no pockets."] } },
    { p: "lightPools", at: [15.5, 15.5] },
    { p: "raveTotem", at: [10.2, 18.2] }, { p: "raveTotem", v: { kind: "star" }, at: [20.6, 13.4] }, { p: "raveTotem", v: { kind: "ray" }, at: [13, 20] },
    { p: "glowSticks", at: [21.6, 19.4] }, { p: "glowSticks", at: [12.6, 24] }, { p: "glowSticks", at: [18.6, 25] }, { p: "lightPools", v: { w: 12, d: 6, tones: [0x35e0ff, 0xff4fb8, 0x9a5aff] }, at: [15.5, 23.4] },
    { p: "beachBall", v: { r: 0.3, glow: true }, at: [10.4, 14] }, { p: "beachBall", v: { r: 0.36, glow: true }, at: [20, 21.4] }, { p: "beachBall", v: { r: 0.28, glow: true }, at: [13.4, 21.6] },
    { p: "firePitLounge", v: { c: 0x6a4a9a, accent: 0xff4fb8 }, at: [6.6, 22.6], solid: [4.8, 4], use: { prompt: "Take five", say: ["Your ears ring in B flat."] } },
    { p: "firePitLounge", v: { c: 0x6a4a9a, accent: 0xff4fb8 }, at: [24, 22.6], solid: [4.8, 4] },
    { p: "festoon", v: { w: 7, h: 2.6, sag: 0.45, tones: [0xff4fb8, 0x35e0ff, 0xffe04a] }, at: [6.8, 19.6] }, { p: "festoon", v: { w: 7, h: 2.6, sag: 0.45, tones: [0xff4fb8, 0x35e0ff, 0xffe04a] }, at: [23.4, 19.6] },
    bed(4.2, 11, 1.8, 1.4, 1), bedPalm(4, 11, 3.6, 60, true), bed(26, 11, 1.8, 1.4, 2), bedPalm(26.2, 11, 3.6, 240, true),
    bed(4, 26.8, 1.8, 1.4, 3), bedPalm(3.8, 26.8, 3, 10, true), bed(26.2, 26.8, 1.8, 1.4, 4), bedPalm(26.4, 26.8, 3, 130, true), bed(10.6, 27, 1.8, 1, 0), bed(20.4, 27, 1.8, 1, 1),
    torch(13.6, 26.9), torch(17.4, 26.9),
  ],
  crowd: [
    ...[[11.4, 11.8, "cheer"], [14, 11.4, "dance"], [17.2, 11.6, "cheer"], [19.8, 12, "dance"], [12.6, 14, "dance"], [15.4, 13.8, "cheer"], [18.4, 14.4, "dance"], [14, 16.6, "cheer"], [17, 17, "dance"], [18.6, 20.6, "cheer"], [11.4, 21.4, "dance"], [15, 21.8, "dance"]]
      .map(([x, z, pose], i) => ({ at: [x, z], r: 180 + ((i * 47) % 60) - 30, pose, theme: i % 3 ? "club" : "pool" })),
    { at: [4.6, 22.6], r: 90, pose: "sit", theme: "club", y: 0.02 }, { path: [[15.5, 25.5], [15.5, 20], [8, 17.6]], theme: "club" },
  ],
};

const reef_tunnel = {
  theme: {
    base: "reef", water: null, cove: null, wall: "reef", floors: { AQUA: "reefStone" }, patches: [{ floor: "blackMarble", x: 3, y: 14, w: 24, h: 2 }],
    cam: { pitch: 45, dist: 15 }, fog: { color: 0x0a4a70, near: 18, far: 46 },
    key: { color: 0xe4f0ff, intensity: 1.25, dir: [-0.3, 1, 0.5] }, ambient: { sky: 0x8ac0ff, ground: 0x1a4070, intensity: 1.2 },
  },
  // The sea takes over the solid rock either side of the walkway.
  tiles: [{ tile: "WATER", x: 2, y: 4, w: 26, h: 9 }, { tile: "WATER", x: 2, y: 17, w: 26, h: 6 }],
  npcs: { photo_kiosk: { x: 10, y: 13 } },
  props: [
    { p: "reefOcean", v: { w: 26, d: 9, h: 5 }, at: [15, 8.52] }, { p: "reefOcean", v: { w: 26, d: 5.8 }, at: [15, 20.1] }, { p: "reefRuins", v: { n: 1 }, at: [10.4, 19.2], y: -0.3 }, { p: "reefRuins", v: { n: 2 }, at: [21.4, 20.6], r: 25, y: -0.3 }, { p: "ruinColumn", v: { broken: true }, at: [15.4, 21.4], y: -0.4 },
    { p: "templeHead", at: [15, 6], s: 1.5, y: -0.1 }, ...[[11.6, 6.4], [18.4, 6.4, true], [9.2, 5.6, true], [20.8, 5.6]].map(([x, z, broken = false]) => ({ p: "ruinColumn", v: { broken }, at: [x, z], s: 1.25, y: -0.1 })), { p: "reefTunnelShell", at: [15, 15] },
    { p: "reefSwimmers", at: [15, 9], v: { cast: [
      { kind: "shark", at: [0, 1.7, 0.6], rx: 10, rz: 2.2, speed: 0.17 }, { kind: "hammer", at: [2, 3.1, 1.4], rx: 8, rz: 3.4, speed: -0.14, s: 1.05 }, { kind: "shark", at: [-3, 0.9, -1], rx: 6, rz: 1.8, speed: -0.2, s: 0.75, c: 0x7a8a70 },
      { kind: "ray", at: [-4, 1.4, 1.6], rx: 5, rz: 1.4, speed: 0.24, s: 1.1 }, { kind: "turtle", at: [6.5, 2.3, -2.4], rx: 3.6, rz: 0.6, speed: -0.2, phase: 4 },
      { kind: "shoal", at: [-5, 2.4, -1], rx: 4, rz: 1.6, speed: 0.3 }, { kind: "shoal", at: [6, 1.2, 0], rx: 3.6, rz: 1.8, speed: -0.34, c: 0x4a8aff }, { kind: "shoal", at: [0, 1, 2], rx: 6, rz: 0.8, speed: 0.26, c: 0xff6a5a, n: 14 },
      { kind: "ray", at: [-3, 0.9, 11], rx: 7.5, rz: 1, speed: 0.2, s: 0.95, c: 0x5a4a8a }, { kind: "shoal", at: [6, 0.9, 11], rx: 5, rz: 1, speed: -0.3, n: 16 }, { kind: "shark", at: [0, 0.75, 11.2], rx: 9, rz: 1, speed: -0.16, s: 0.75 },
    ] } },
    { p: "causticFloor", v: { w: 13, d: 4 }, at: [8.5, 15] }, { p: "causticFloor", v: { w: 13, d: 4 }, at: [21.5, 15] },
    { p: "photoKiosk", at: [10.5, 13.6], solid: [0.9, 0.8] },
    { p: "sharkJaws", at: [19.5, 13.6], solid: [2.4, 0.9], use: { prompt: "Pose in the jaws", say: ["You stick your head in. The shark this came from was the size of a limo.", "The flash goes off. The hammerhead looks more flattered than you do."] } },
    { p: "reefPanel", v: { name: "Sand Tiger" }, at: [6.2, 13.4], solid: [1, 0.4], use: { prompt: "Read panel", say: ["Sand tiger shark. Hovers by gulping air. Those teeth are mostly for show."] } },
    { p: "reefPanel", v: { name: "Hammerhead" }, at: [13.6, 13.4], solid: [1, 0.4], use: { prompt: "Read panel", say: ["Scalloped hammerhead. Runs the far loop. Has seen every shirt in this tunnel."] } },
    { p: "reefPanel", v: { name: "Eagle Ray" }, at: [16.4, 13.4], solid: [1, 0.4], use: { prompt: "Take photos", encounter: "pool_reef" } },
    { p: "reefPanel", v: { name: "Green Turtle" }, at: [23.6, 13.4], solid: [1, 0.4], use: { prompt: "Read panel", say: ["Green turtle. Rescued, retired, unbothered."] } },
    { p: "reefBench", at: [7.6, 16.4], solid: [2, 0.6] }, { p: "reefBench", at: [15.5, 16.4], solid: [2, 0.6] }, { p: "reefBench", at: [22.6, 16.4], solid: [2, 0.6] },
  ],
  crowd: [
    { at: [8, 14.1], r: 180, pose: "wave" }, { at: [12.2, 14], r: 190 }, { at: [15, 14.1], r: 170, theme: "strip" }, { at: [19.5, 14.7], r: 0, pose: "cheer", theme: "strip" }, { at: [21.7, 14], r: 200 },
    { at: [15.2, 16.4], r: 180, pose: "sit", y: 0.04 }, { at: [22.9, 16.4], r: 180, pose: "sit", y: 0.04 }, { path: [[4.5, 15.2], [25.5, 15.2]], theme: "strip" }, { path: [[24, 14.7], [6, 14.7]] },
  ],
};

const jellies = (x, z, v = 0) => ({ p: "jellyTank", v: [{}, { c: 0x8affe8, c2: 0xc08aff, back: 0x2a1a7a }, { c: 0xffb06a, c2: 0x6ad8ff, back: 0x0a4a7a }][v], at: [x, z], solid: [1.8, 1.7] });
const column = (x, z, broken = false) => ({ p: "ruinColumn", v: { broken }, at: [x, z], solid: [0.9, 0.9] });

const shark_reef = {
  theme: {
    base: "reef", patches: [{ floor: "blackMarble", x: 12, y: 18, w: 7, h: 7 }],
    water: { tank: 1.35, shallow: 0x3ae0e0, deep: 0x0a5a8a, glow: 0.35, opacity: 0.34, basin: 0x3f7f8c, coping: 0x6a7a68, glint: 0x4a7a88 },
    key: { color: 0xe0ecff, intensity: 1.15 }, ambient: { sky: 0x80b8f0, ground: 0x24485a, intensity: 1.05 },
  },
  tiles: [{ tile: "AQUA", x: 2, y: 2, w: 26, h: 26 }, { tile: "WATER", x: 9, y: 7, w: 13, h: 10 }],
  npcs: { reef_dj: { x: 4, y: 12 } },
  props: [
    { p: "templeHead", v: { fall: true }, at: [15.5, 3.4], s: 1.35, solid: [2.4, 1.9], use: { prompt: "Consult the idol", say: ["It has watched forty thousand birthdays. It remembers none of them.", "Carved in 1999. Ancient by local standards."] } },
    { p: "templeHead", v: { eyes: 0xffb04a }, at: [11.3, 3.1], s: 0.9, solid: [1.6, 1.2] }, { p: "templeHead", v: { eyes: 0xffb04a }, at: [19.7, 3.1], s: 0.9, solid: [1.6, 1.2] },
    jellies(5.8, 3.2, 0), jellies(8.6, 3.2, 1), jellies(22.4, 3.2, 1), jellies(25.2, 3.2, 0), jellies(3.1, 8.2, 2), jellies(3.1, 17, 1),
    column(3.2, 3), column(13.4, 2.9), column(17.6, 2.9), column(27.2, 3), column(27.2, 12.4), column(27.2, 18.4),
    ...[[5, 6, 0], [12, 5, 3], [19, 5, 5], [25.5, 5, 7]].map(([x, w, n]) => ({ p: "vineCurtain", v: { w, n }, at: [x, 2] })),
    { p: "vineCurtain", v: { w: 5, n: 4 }, at: [2, 12], r: 90 }, { p: "vineCurtain", v: { w: 5, n: 6 }, at: [2, 21], r: 90 }, { p: "vineCurtain", v: { w: 5, n: 4 }, at: [28, 9], r: -90 }, { p: "vineCurtain", v: { w: 5, n: 6 }, at: [28, 21.5], r: -90 },
    { p: "reefWreck", at: [15.2, 11.4], y: 0.1 },
    { p: "reefSwimmers", at: [15.5, 12], y: 0, v: { cast: [
      { kind: "shark", at: [0, 0.8, 0.3], rx: 5, rz: 3.8, speed: 0.3, s: 1.1, phase: 1.2, bob: 0.08 }, { kind: "hammer", at: [0, 0.8, 0.2], rx: 5.1, rz: 3.9, speed: 0.3, phase: 3.3, s: 1, bob: 0.08 }, { kind: "shark", at: [0, 0.8, 0.2], rx: 5, rz: 3.8, speed: 0.3, phase: 5.4, s: 0.85, c: 0xa8a878, bob: 0.06 },
      { kind: "ray", at: [-2.6, 0.5, 2.9], rx: 2.4, rz: 1, speed: 0.36, s: 0.75, bob: 0.05 }, { kind: "shoal", at: [3.4, 0.7, 2.6], rx: 1.9, rz: 1, speed: -0.45, n: 18, bob: 0.05 }, { kind: "shoal", at: [-3.4, 0.7, -2.9], rx: 2.2, rz: 0.8, speed: 0.45, n: 18, c: 0x4a9aff, bob: 0.05 },
    ] } },
    { p: "coralGarden", v: { w: 3.2, d: 1.6, n: 1, tall: 0.75, floor: false }, at: [11.2, 15.7], y: 0.04 }, { p: "coralGarden", v: { w: 3.4, d: 1.5, n: 2, tall: 0.75, floor: false }, at: [19.6, 15.8], y: 0.04 }, { p: "coralGarden", v: { w: 3, d: 1.4, n: 3, tall: 0.8, floor: false }, at: [19.8, 8], y: 0.04 }, { p: "coralGarden", v: { w: 3, d: 1.4, n: 4, tall: 0.8, floor: false }, at: [11, 8], y: 0.04 },
    { p: "beachDecks", v: { w: 2.4, text: "REEF FM", c: 0x2f8aff, c2: 0x4affd8 }, at: [5.4, 12.5], r: 90, solid: [2.4, 0.8], use: { npc: "reef_dj", prompt: "Request a song" } },
    { p: "poolSpeakers", v: { c: 0x4affd8 }, at: [3.2, 10.6], r: 90, solid: [1.1, 0.8] }, { p: "poolSpeakers", v: { c: 0x4affd8 }, at: [3.2, 14.4], r: 90, solid: [1.1, 0.8] },
    torch(12.3, 4.4), torch(18.7, 4.4), torch(9.4, 19), torch(21.7, 19), torch(2.8, 19.6), torch(13.6, 26.8, false), torch(17.4, 26.8, false),
    { p: "reefMedallion", v: { r: 2.4 }, at: [15.5, 21.5] },
    { p: "touchPool", at: [7, 22.4], solid: [3.8, 3.8], use: { prompt: "Two fingers, gently", say: ["The ray feels like a wet portobello. It has felt worse things today.", "The starfish does nothing. Professionally."] } },
    { p: "crocPool", at: [23.4, 22.6], solid: [5.4, 3.8], use: { prompt: "Meet the croc", say: ["Golden crocodile, one of very few. She has not moved since Tuesday. Nobody will check.", "She blinks. The room applauds."] } },
    { p: "reefPanel", v: { name: "Golden Croc" }, at: [19.8, 24.2], solid: [1, 0.4], use: { prompt: "Read panel", say: ["Hybrid. Metallic. Tougher to book than the penthouse."] } },
    { p: "reefPanel", v: { name: "Sand Tiger" }, at: [11.4, 17.8], solid: [1, 0.4], use: { prompt: "Take photos", encounter: "pool_reef" } }, { p: "reefPanel", v: { name: "Hammerhead" }, at: [19.6, 17.8], solid: [1, 0.4], use: { prompt: "Take photos", encounter: "pool_reef" } }, { p: "reefPanel", v: { name: "Moon Jelly" }, at: [7.2, 5.2], solid: [1, 0.4], use: { prompt: "Read panel", say: ["No brain, no bones, no notes. Best reviewed act on the property."] } },
    { p: "reefBench", at: [12.4, 26], solid: [2, 0.6] }, { p: "reefBench", at: [18.6, 26], solid: [2, 0.6] }, { p: "reefBench", at: [24.4, 9.6], r: -90, solid: [2, 0.6] },
    { p: "reefRuins", at: [4.2, 26.4], solid: [2.4, 1.2] }, { p: "reefRuins", v: { n: 2 }, at: [26, 26.4], solid: [2.4, 1.2] }, { p: "reefRuins", v: { n: 1 }, at: [15.5, 26.3], solid: [2.2, 1.1] }, column(10.6, 20.4, true), column(20.2, 20.4, true), column(8.6, 26.4, true), column(22, 26.4, true),
    { p: "causticFloor", v: { w: 14, d: 8 }, at: [15.5, 20.6] }, { p: "causticFloor", v: { w: 6, d: 20 }, at: [5, 14] }, { p: "causticFloor", v: { w: 6, d: 20 }, at: [25, 14] },
  ],
  signs: [{ text: "Shark Reef", at: [15.5, 0.72, 17.12], h: 0.5, style: "caps", color: 0xe2ac4a }],
  crowd: [
    { at: [12.8, 18.1], r: 170, pose: "wave" }, { at: [18.3, 18], r: 190, theme: "strip" }, { at: [22.9, 11.6], r: -90 }, { at: [8.3, 14], r: 90, theme: "strip" }, { at: [22.4, 25], r: 170, pose: "cheer", theme: "strip" }, { at: [9.4, 22.6], r: -90 }, { at: [7, 24.8], r: 180, theme: "strip" }, { at: [8.8, 5.2], r: 180 },
    { at: [12.2, 26], r: 180, pose: "sit", y: 0.04 }, { at: [6.8, 12.2], r: -90, pose: "dance", theme: "club" }, { path: [[25, 15.5], [25, 19.4], [12, 19.4], [7.4, 18.6], [7.4, 6], [24, 6], [24.4, 14]] }, { path: [[13.6, 24.6], [21, 19.2], [25.5, 17]], theme: "strip" },
  ],
};

export const POOL_ROOMS = { mandalay_beach, cabana_row, beach_club, rave_stage, reef_tunnel, shark_reef };
