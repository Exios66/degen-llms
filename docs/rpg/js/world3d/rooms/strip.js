/** The boulevard and its neighbours: the Strip, Luxor, Excalibur and the valet garage. */

/** Lower, wider camera for the street: the resorts stand whole, with sky over them. */
const STREET_CAM = { pitch: 24, dist: 16.6, fov: 48, top: -2.6, look: 2.8 };
const BOULEVARD = {
  base: "strip",
  wallHeight: 0.02,
  cap: 0x6a5648,
  floors: { LOBBY: "deckStone", SAND: "deckStone", PATH: "blackMarble" },
  key: { intensity: 1.75 },
  ambient: { intensity: 1 },
  cam: STREET_CAM,
};
/** The crossing and the lanes are all road; only the median keeps its paving. */
const ROAD_PATCHES = [
  { floor: "asphalt", x: 13, y: 12, w: 4, h: 6 }, { floor: "deckStone", x: 2, y: 14, w: 11, h: 2 }, { floor: "deckStone", x: 17, y: 14, w: 11, h: 2 },
];

/** Both carriageways: paint, kerbs, traffic and the lanes nobody may walk along. */
function boulevard(west, east) {
  const lane = [11, 1.9];
  return [
    { p: "stripGround", at: [15, 15] },
    { p: "stripMidtown", at: [15, -15] },
    { p: "roadPaint", at: [15, 15], y: 0.01 },
    { p: "stripTraffic", v: { dir: -1, cars: west }, at: [15, 13] },
    { p: "stripTraffic", v: { dir: 1, cars: east, speed: 4.8 }, at: [15, 17] },
    ...[[7.5, 13], [22.5, 13], [7.5, 17], [22.5, 17]].map((at) => ({ p: "stripLane", at, solid: lane })),
  ];
}
const lamps = (z, xs) => xs.map((x) => ({ p: "stripLamp", at: [x, z], solid: [0.7, 0.7] }));
const palms = (list, h = 3.8) => list.map(([x, z]) => ({ p: "stripPalm", v: { h }, at: [x, z] }));
/** Hedges along the plan's west and east edges, as [z, length] runs. */
const edges = (runs, xs = [1.6, 28.4]) => xs.flatMap((x) => runs.map(([z, w]) => ({ p: "stripHedge", v: { w }, at: [x, z], r: x < 15 ? 90 : -90 })));

const SOUTH_HEDGE = [7.4, 23.4].map((x) => ({ p: "stripHedge", v: { w: 11 }, at: [x, 28.5] }));
const guest = (seed, rest) => ({ seed, theme: "strip", ...rest });

const strip_sidewalk = {
  theme: { ...BOULEVARD, patches: [...ROAD_PATCHES, { floor: "spaStone", x: 2, y: 8, w: 26, h: 3 }] },
  tiles: [{ tile: "WATER", x: 6, y: 4, w: 5, h: 3 }, { tile: "WATER", x: 19, y: 4, w: 5, h: 3 }],
  props: [
    ...boulevard([["taxi", 0xf2b51d], ["sedan", 0x2f5ea8], ["suv", 0x20222c]], [["sport", 0xb3263e], ["taxi", 0xf2b51d], ["sedan", 0xd8d4d0]]),
    // Resort front.
    { p: "stripSkyline", at: [15, -20] },
    { p: "mandalayTowers", at: [15, -7.5] },
    { p: "monorail", at: [15, -1.6] },
    { p: "porteCochere", at: [15, 2] },
    { p: "stripCarpet", v: { w: 2.4, l: 8 }, at: [15, 7] },
    { p: "stripFountain", at: [8.5, 5.5] }, { p: "stripFountain", at: [21.5, 5.5] },
    { p: "stoneElephant", at: [12.2, 5.6], r: 12, solid: [1.2, 1.9], use: { prompt: "Pat the elephant", say: ["The trunk is polished smooth. Everybody has the same idea.", "Trunk up means good luck. The house has two of them."] } },
    { p: "stoneElephant", at: [17.8, 5.6], r: -12, solid: [1.2, 1.9] },
    { p: "stripBed", v: { w: 7, d: 1 }, at: [8.5, 2.6], solid: [7, 1] }, { p: "stripBed", v: { w: 7, d: 1 }, at: [21.5, 2.6], solid: [7, 1] },
    { p: "planter", v: { kind: "flowers", w: 1 }, at: [12.5, 3.5], solid: [0.8, 0.8] }, { p: "planter", v: { kind: "flowers", w: 1 }, at: [17.5, 3.5], solid: [0.8, 0.8] },
    ...palms([[5, 2.5], [8.5, 2.4], [21.5, 2.4], [25, 2.5], [4.6, 7], [25.4, 7], [2.8, 11], [27.2, 11]], 4.2),
    // Drive: the stretch one side, a cab the other.
    { p: "car", v: { kind: "limo", c: 0xf4efe4 }, at: [8.2, 9.5], r: 90, solid: [1.8, 7.2], use: { prompt: "Take the limo", encounter: "vegas_strip_drive" } },
    { p: "car", v: { kind: "taxi", c: 0xf2b51d }, at: [23.8, 9.5], r: -90, solid: [1.8, 4.1], use: { prompt: "Hail a cab", say: ["The driver points at the line across the road. The line points at its watch.", "“Where to?” Everywhere good is walking distance. Nothing here is walking distance."] } },
    ...lamps(11.5, [4.5, 8.5, 12.4, 17.6, 21.5, 25.5]), ...lamps(18.5, [3.4, 12.4, 17.6, 26.4]),
    // Median.
    { p: "welcomeSign", at: [21.6, 14.6], solid: [4, 0.8], use: { prompt: "Take a photo", say: ["Nine tries. In eight of them somebody blinked. In the ninth, a bus.", "Welcome to the South Strip. The sign is the only thing here that never closes."] } },
    { p: "stripBed", v: { w: 5, d: 0.9, kind: "flowers" }, at: [9.9, 14.6], solid: [5, 0.8] }, { p: "stripBed", v: { w: 4, d: 0.9, kind: "flowers" }, at: [4.4, 14.6], solid: [4, 0.8] },
    { p: "stripBed", v: { w: 2.4, d: 0.9, kind: "flowers" }, at: [26.4, 14.6], solid: [2.4, 0.8] },
    ...palms([[4.4, 14.6], [26.4, 14.6]], 3.2),
    // South pavement.
    { p: "plazaRose", at: [15, 22] },
    { p: "stripPortal", v: { text: "VALET" }, at: [1.9, 22.5], r: 90 },
    { p: "stripSignpost", v: { lines: ["← VALET P1"] }, at: [3.4, 20.7], solid: [0.7, 0.7] },
    { p: "busShelter", at: [7.6, 19.4], solid: [3.5, 1], use: { prompt: "Check the bus", say: ["The Deuce: every fifteen minutes, or whenever it feels lucky.", "Next bus: 4 min. It has said 4 min for a while."] } },
    { p: "car", v: { kind: "taxi", c: 0xf2b51d }, at: [6, 26.6], r: 90, solid: [1.8, 4.1] },
    { p: "rope", v: { n: 4 }, at: [9.5, 22.9], solid: [3.4, 0.4] },
    { p: "stripSignpost", v: { lines: ["TAXI LINE"], c: "#7a4a08" }, at: [7.2, 24.4], solid: [0.7, 0.7] },
    { p: "newsRacks", at: [22.4, 18.7], solid: [2.3, 0.6], use: { prompt: "Grab a flyer", say: ["Half off a buffet that closed in 2020.", "A map. You are here. Everything else is over there.", "Free show tickets, after a ninety minute presentation."] } },
    { p: "stripCart", at: [24.6, 21.8], solid: [1.9, 1.1], use: { prompt: "Buy a hot dog", say: ["Mustard, onions, no questions.", "Eleven dollars. The view is included."] } },
    { p: "cocktailTable", v: { drink: false }, at: [22.2, 23.6], solid: [0.7, 0.7] }, { p: "stool", at: [21.5, 23.6], r: 90 }, { p: "stool", at: [22.9, 23.6], r: -90 },
    { p: "cocktailTable", v: { drink: false }, at: [25.6, 24.6], solid: [0.7, 0.7] }, { p: "stool", at: [24.9, 24.6], r: 90 }, { p: "stool", at: [26.3, 24.6], r: -90 },
    { p: "stripRing", at: [19.4, 23.4], solid: [1.8, 1.8] },
    { p: "stripBench", at: [11.6, 20.6], r: 90, solid: [1.7, 0.6], use: { prompt: "Rest your feet", say: ["Four miles of boulevard. You have done about a hundred feet.", "Best free seat on the Strip."] } },
    { p: "stripBench", at: [18.4, 20.6], r: -90, solid: [1.7, 0.6] },
    { p: "stripBed", v: { w: 4, d: 1, kind: "flowers" }, at: [11, 27], solid: [4, 1] }, { p: "stripBed", v: { w: 6, d: 1, kind: "flowers" }, at: [20.4, 27], solid: [6, 1] },
    { p: "stripGate", at: [15.5, 27.5] },
    { p: "stripSignpost", v: { lines: ["LUXOR ↓"] }, at: [18.2, 25.6], solid: [0.7, 0.7] },
    ...palms([[2.9, 25.4], [27.2, 20], [27.2, 26.8]], 3.4),
    // Beyond the plan.
    ...edges([[9.8, 3.4], [23, 9.6]], [28.5]), ...edges([[9.8, 3.4], [19.5, 2.8], [26, 3.6]], [1.5]),
    ...edges([[5, 5.6]], [3.5, 26.5]), ...SOUTH_HEDGE,
    ...[1, 29].map((x) => ({ p: "stripBed", v: { w: 5.6, d: 3 }, at: [x, 5], r: 90 })), ...palms([[0.8, 3.4], [1.4, 6.6], [29.2, 3.4], [28.6, 6.6]], 4.6),
    { p: "stripHotel", v: { kind: "dune" }, at: [-6.5, 7], r: 40 }, { p: "stripHotel", v: { kind: "oasis" }, at: [37, 7], r: -40 },
    ...palms([[-1.5, 11], [-5, 11], [31.5, 11], [35, 11], [-1.5, 19.4], [31.5, 19.4], [35, 19.4], [-5, 19.4]], 4),
  ],
  crowd: [
    guest("Marguerite", { path: [[4, 7.8], [11.6, 7.8]] }), guest("Leopold", { path: [[26, 7.8], [18.6, 7.8]] }),
    guest("Clementine", { at: [10.8, 23.7], r: -90 }), guest("Hiroshi", { at: [11.7, 23.8], r: -90 }), guest("Lucinda", { at: [12.6, 24], r: -80, pose: "drink" }),
    guest("Farouk", { at: [7.3, 19.3], pose: "sit" }), guest("Theodora", { at: [21.7, 15.9], r: 180, pose: "cheer" }),
    guest("Imogen", { at: [21.5, 23.6], r: 90, pose: "sit" }), guest("Konstantin", { at: [26.3, 24.6], r: -90, pose: "sit" }), guest("Zelda", { at: [24.6, 20.8], pose: "serve" }),
    guest("Rosalind", { path: [[4.4, 21.4], [13.5, 21.4], [13.5, 25.4]] }),
  ],
};

const strip_luxor = {
  theme: { ...BOULEVARD, floors: { ...BOULEVARD.floors, SAND: "sand", PATH: "onyxRunner", VIP: "onyxRunner" }, patches: ROAD_PATCHES, key: { color: 0xffc08a, intensity: 1.5 }, ambient: { sky: 0x8094f0, intensity: 1 }, sky: { top: 0x101a4c, mid: 0x8a4a80, low: 0xe07a5a } },
  tiles: [{ tile: "WATER", x: 20, y: 4, w: 5, h: 3 }, { tile: "WATER", x: 5, y: 21, w: 5, h: 4 }],
  npcs: { strip_vendor_viv: { x: 21, y: 19, direction: "down" }, photographer_pam: { x: 22, y: 10, direction: "up" } },
  props: [
    ...boulevard([["sedan", 0x2f7d44], ["taxi", 0xf2b51d], ["sport", 0xe07a28]], [["suv", 0xd8d4d0], ["sedan", 0x6b1d34], ["taxi", 0xf2b51d]]),
    { p: "stripSkyline", at: [15, -24] },
    { p: "luxorPyramid", v: { h: 7.6 }, at: [3.4, -9.6], r: 24 },
    { p: "mandalayTowers", at: [31, -15], s: 0.62, r: -14 },
    { p: "luxorSphinx", at: [8, 4.9], solid: [3.4, 5.8], use: { prompt: "Ask the sphinx", say: ["What walks on four legs at check-in, two at noon and three by last call?", "The sphinx has heard every answer. It is still waiting for a funny one."] } },
    { p: "pylonGate", at: [2, 9.5], r: 90 },
    { p: "stripLawn", v: { w: 17, d: 5 }, at: [23.4, -2.6] },
    { p: "obelisk", at: [22.5, 5.5], s: 1.05, use: { prompt: "Read the glyphs", area: [20, 4, 25, 7], say: ["Eye, water, bird, bird, ankh. Roughly: no refunds."] } },
    { p: "streetArch", at: [15, 1.9] },
    ...[3.6, 6.4, 9.2].flatMap((z) => [{ p: "ramSphinx", at: [11.9, z], r: 90, solid: [0.8, 1.5] }, { p: "ramSphinx", at: [18.1, z], r: -90, solid: [0.8, 1.5] }]),
    { p: "stripBed", v: { w: 7, d: 1, kind: "desert" }, at: [22.6, 2.6], solid: [7, 1] },
    { p: "stripBed", v: { w: 3, d: 1, kind: "desert" }, at: [24.8, 8.4], solid: [3, 1] },
    { p: "pharaohCutout", at: [21.6, 8.3], solid: [1.5, 0.7], use: { prompt: "Strike a pose", say: ["You put your face through the hole. Immortality takes about a second.", "Pam counts to three in ancient Egyptian. It sounds like English."] } },
    { p: "tripodCamera", at: [21.2, 10.7], r: 180, solid: [0.7, 0.7] },
    { p: "stripBench", at: [8, 9.9], r: 180, solid: [1.7, 0.6] }, { p: "telescope", at: [24.6, 10.4], r: 180, solid: [0.7, 0.7], use: { prompt: "Look up the beam", say: ["Moths, bats, and the brightest light on the boulevard. Nature adapts.", "It takes quarters. It also takes your whole evening."] } },
    ...palms([[3.7, 6.4], [19.4, 2.6], [26.2, 2.7], [26.2, 7], [5.2, 10.9], [26.2, 10.8]], 4),
    ...lamps(11.5, [8.4, 12.4, 17.6, 22]), ...lamps(18.5, [3.4, 12.4, 17.6, 26.4]),
    { p: "stripBed", v: { w: 5, d: 0.9, kind: "desert" }, at: [9.9, 14.6], solid: [5, 0.8] }, { p: "stripBed", v: { w: 5, d: 0.9, kind: "desert" }, at: [20.3, 14.6], solid: [5, 0.8] },
    { p: "obelisk", v: { h: 2.9 }, at: [5.6, 14.6], solid: [0.9, 0.8] }, { p: "obelisk", v: { h: 2.9 }, at: [24.4, 14.6], solid: [0.9, 0.8] },
    ...palms([[3.4, 14.6], [26.8, 14.6]], 3.2),
    // South pavement.
    { p: "plazaRose", v: { title: "LUXOR · LAS VEGAS", ground: "#0f1430", field: "#1f4f8a" }, at: [15, 22] },
    { p: "souvenirStand", at: [21.5, 19.7], solid: [4.1, 0.8], use: { npc: "strip_vendor_viv", prompt: "Browse gifts", area: [19.5, 20, 23.5, 21] } },
    { p: "poolPyramid", at: [7.5, 23], use: { prompt: "Toss a coin", area: [5, 21, 10, 25], say: ["Plink. The house keeps that one too.", "You wish for a two-mile Strip. No luck."] } },
    { p: "stripParasol", at: [23.4, 23.6], solid: [2, 0.9], use: { prompt: "Sit in the shade", say: ["The umbrellas stay up all night. The shade is very effective then.", "Somebody left half an iced tea and a room key."] } }, { p: "stripParasol", v: { c: 0xe07a28 }, at: [25.4, 25.8], solid: [2, 0.9] },
    { p: "stripRing", at: [19, 23.6], solid: [1.8, 1.8] },
    { p: "newsRacks", at: [7.6, 19], solid: [2.3, 0.6], use: { prompt: "Take a map", say: ["The map says two miles. Viv says otherwise.", "Coupon: one free mummy with the purchase of a mummy."] } },
    { p: "stripBench", at: [11.7, 20.7], r: 90, solid: [1.7, 0.6] }, { p: "stripBench", at: [11.7, 24.3], r: 90, solid: [1.7, 0.6] },
    ...palms([[4.4, 20.4], [10.6, 25.8], [4.2, 25.8]], 3.4), ...palms([[27, 21.6]], 3.6),
    { p: "stripBed", v: { w: 6, d: 1, kind: "desert" }, at: [7.6, 27], solid: [6, 1] }, { p: "stripBed", v: { w: 5, d: 1, kind: "desert" }, at: [20.4, 27], solid: [5, 1] },
    { p: "stripGate", at: [15.5, 27.5], v: { c: 0xd2aa68 } },
    { p: "stripSignpost", v: { lines: ["EXCALIBUR ↓"], c: "#5a1226" }, at: [18.2, 25.8], solid: [0.7, 0.7] }, { p: "stripSignpost", v: { lines: ["← LUXOR"], c: "#3a2a10" }, at: [3.4, 11.4], solid: [0.7, 0.7] },
    ...edges([[23, 9.6]]), ...edges([[7, 9.4]], [27.5]), ...SOUTH_HEDGE,
    { p: "stripHotel", v: { kind: "oasis" }, at: [37, 4], r: -40 },
    ...palms([[-1.5, 11], [-5, 11], [31.5, 11], [35, 11], [-1.5, 19.4], [31.5, 19.4], [30, 6], [20.5, 0], [24.5, -0.6], [29, 1.6]], 4.2),
  ],
  crowd: [
    guest("Seraphina", { at: [21.7, 7.8], r: 0, pose: "cheer" }), guest("Yevgeny", { at: [22.4, 21.2], r: 180 }), guest("Winifred", { at: [20.6, 21.3], r: 170, pose: "cheer" }),
    guest("Tallulah", { at: [22.6, 23.7], r: 90, pose: "sit" }), guest("Bartholomew", { at: [24.2, 23.7], r: -90, pose: "drink" }), guest("Nnamdi", { at: [8.1, 9.8], r: 180, pose: "sit" }),
    guest("Ottoline", { path: [[19.4, 7.8], [19.4, 10.6]] }), guest("Dmitri", { path: [[13.6, 20], [13.6, 26]] }), guest("Evangeline", { path: [[10.8, 19.9], [4, 19.9]] }),
    guest("Valentina", { at: [11.6, 24.2], r: 90, pose: "sit" }), guest("Quentin", { path: [[17, 25.4], [20.8, 25.2], [20.8, 22]] }),
  ],
};

const strip_excalibur = {
  theme: { ...BOULEVARD, floors: { ...BOULEVARD.floors, LOBBY: "concrete", SAND: "concrete", STAGE: "concrete", PATH: "border" }, patches: ROAD_PATCHES, key: { color: 0xffccaa, intensity: 1.9 }, sky: { top: 0x1a2260, mid: 0xb0608a, low: 0xffa070 }, water: { shallow: 0x2f9ac0, deep: 0x123a6a, basin: 0x2a5a78, coping: 0xcfc4ae } },
  tiles: [
    { tile: "WATER", x: 3, y: 2, w: 9, h: 2 }, { tile: "WATER", x: 3, y: 4, w: 2, h: 4 }, { tile: "WATER", x: 2, y: 6, w: 1, h: 2 }, { tile: "WATER", x: 2, y: 11, w: 3, h: 1 },
  ],
  npcs: { jester_jess: { x: 18, y: 20, direction: "left" } },
  props: [
    ...boulevard([["sport", 0xf2d23a], ["sedan", 0x7a7f8a], ["taxi", 0xf2b51d]], [["taxi", 0xf2b51d], ["suv", 0x2f5ea8], ["sedan", 0xb3263e]]),
    { p: "stripSkyline", at: [15, -26] },
    { p: "excaliburCastle", at: [6.5, -0.6], r: 6 },
    { p: "luxorPyramid", v: { b: 6, h: 6.6 }, at: [29, -13], r: 30 },
    { p: "monorail", v: { y: 2.4 }, at: [15, -7.4] },
    { p: "stripLawn", v: { w: 15, d: 4 }, at: [26.4, -2.2] },
    { p: "castleGate", at: [2, 9.5], r: 90 },
    { p: "moatDragon", at: [7, 3.1], use: { prompt: "Greet the dragon", area: [3, 2, 12, 4], say: ["It retired in 2003. It still takes requests.", "The dragon blinks. Animatronics have good days too."] } },
    { p: "streetArch", v: { text: "LUXOR", c: 0xffd48a, post: 0xcfc4ae }, at: [15, 1.9] },
    { p: "ticketBooth", at: [10.3, 7.7], solid: [2.1, 2], use: { prompt: "Enter the joust", encounter: "jumper" } },
    { p: "rope", v: { n: 3, c: 0x2f5ea8 }, at: [8.3, 9.7], r: 90, solid: [2.4, 0.4] },
    { p: "jouster", v: { statue: true }, at: [22.4, 6], r: -20, solid: [1.6, 2.7], use: { prompt: "Read the plaque", say: ["“Sir Comps-a-Lot. Undefeated until the lunch buffet.”"] } },
    { p: "stripBed", v: { w: 8, d: 1, kind: "flowers" }, at: [22, 2.7], solid: [8, 1] },
    { p: "stripBed", v: { w: 3, d: 1, kind: "hedge" }, at: [19.6, 9.6], solid: [3, 1] }, { p: "stripBed", v: { w: 3, d: 1, kind: "hedge" }, at: [24.8, 9.6], solid: [3, 1] },
    ...[[12.4, 4.6, 0], [12.4, 8.6, 1], [17.6, 4.6, 1], [17.6, 8.6, 0]].map(([x, z, d]) => ({ p: "heraldBanner", v: { device: d, ...(d ? { c: 0x2f5ea8 } : {}) }, at: [x, z], solid: [0.7, 0.7] })),
    ...palms([[25.8, 3.8], [19, 3.8], [26.2, 7.4]], 4),
    ...lamps(11.5, [8.4, 12.4, 17.6, 22.2, 26]), ...lamps(18.5, [3.4, 12.4, 17.6, 26.4]),
    { p: "stripBed", v: { w: 6, d: 0.9, kind: "flowers" }, at: [9.4, 14.6], solid: [6, 0.8] }, { p: "stripBed", v: { w: 6, d: 0.9, kind: "flowers" }, at: [20.6, 14.6], solid: [6, 0.8] },
    ...[[5, 14.6, 2], [25, 14.6, 2]].map(([x, z, d]) => ({ p: "heraldBanner", v: { device: d, c: 0x6b3a8c }, at: [x, z], solid: [0.7, 0.7] })),
    ...palms([[3.2, 14.6], [27, 14.6]], 3.2),
    // South pavement: a pocket fairground, then the lookout.
    { p: "plazaRose", v: { title: "EXCALIBUR", ground: "#1c1636", field: "#3a2a7a" }, at: [15, 22] },
    { p: "stripCart", v: { text: "TURKEY LEGS", c: 0x2f5ea8 }, at: [7, 20.4], solid: [1.9, 1.1], use: { prompt: "Buy a turkey leg", say: ["One leg, no fork. Authentic.", "It is larger than your head. That is the selling point."] } },
    { p: "oakBarrels", v: { n: 4 }, at: [4, 21], solid: [1.5, 1.4] }, { p: "hayBales", at: [10, 24], solid: [2, 0.7] }, { p: "hayBales", at: [4.2, 24.4], r: 90, solid: [2, 0.7] },
    { p: "pillory", at: [21, 23.4], solid: [1.7, 0.9], use: { prompt: "Try the stocks", say: ["Your neck fits. Somebody takes a photo. It is already online.", "Penalty for late checkout: twenty minutes, or one yard drink."] } },
    { p: "newsRacks", at: [22, 19], solid: [2.3, 0.6], use: { prompt: "Grab a flyer", say: ["“Dinner and a joust. Cheer loudly, eat with your hands.”"] } },
    { p: "stripParasol", v: { c: 0xb3263e }, at: [24.8, 21.6], solid: [2, 0.9] }, { p: "stripParasol", v: { c: 0x2f5ea8 }, at: [6.8, 23.4], solid: [2, 0.9] },
    { p: "stripBench", at: [11.7, 20.7], r: 90, solid: [1.7, 0.6] }, { p: "stripRing", at: [25, 24.8], solid: [1.8, 1.8] },
    ...[12.4, 15, 17.6].map((x) => ({ p: "telescope", at: [x, 26.7], r: (x - 15) * 16, solid: [0.7, 0.7], ...(x === 15 ? { use: { prompt: "Look south", say: ["Airport lights, then desert, then nothing. The Strip simply stops.", "Coin accepted. The view was free without it."] } } : {}) })),
    { p: "stripBed", v: { w: 7, d: 1, kind: "flowers" }, at: [7, 27], solid: [7, 1] }, { p: "stripBed", v: { w: 6, d: 1, kind: "flowers" }, at: [22.4, 27], solid: [6, 1] },
    { p: "stripSignpost", v: { lines: ["STRIP VIEW ↓"], c: "#2a1640" }, at: [18.4, 25], solid: [0.7, 0.7] },
    ...palms([[3, 26.4], [27.2, 20.4]], 3.6),
    ...edges([[23, 9.6]]), ...edges([[7, 9.4]], [27.5]), { p: "stripHedge", v: { w: 26 }, at: [15, 28.4] },
    { p: "stripHotel", v: { kind: "royal" }, at: [37, 3], r: -40 },
    ...palms([[-4, 11], [31.5, 11], [35, 11], [-1.5, 19.4], [31.5, 19.4], [29.5, 5], [22, 0], [27, 0.4]], 4.2),
  ],
  crowd: [
    guest("Reginald", { at: [10.3, 9.8], r: 180 }), guest("Desdemona", { at: [9.4, 10.3], r: 170 }), guest("Jamal", { at: [6.4, 21.8], r: 180, pose: "cheer" }), guest("Gwendolyn", { at: [7, 19.4], pose: "serve" }),
    guest("Xiomara", { at: [6, 23.5], r: 90, pose: "sit" }), guest("Celeste", { at: [21, 22.9], pose: "cheer" }), guest("Anita", { at: [21.4, 24.8], r: 180 }), guest("Priscilla", { at: [24, 21.7], r: 90, pose: "sit" }),
    guest("Penelope", { path: [[18.8, 5], [18.8, 8], [21, 8.4]] }), guest("Ulysses", { path: [[13.5, 20], [13.5, 25.4], [16.8, 25.4]] }), guest("Ignatius", { path: [[9, 22.2], [3.4, 22.6]] }), guest("Esperanza", { at: [12.4, 25.8], r: 0 }),
  ],
};

const luxor_atrium = {
  theme: {
    base: "casino", wall: "nightclub", wallHeight: 3.1, cove: null, sconce: null, trim: 0xc8933e, door: 0xffc866,
    floors: { VIP: "blackMarble", LOBBY: "reefStone", SAND: "sand", PATH: "onyxRunner" },
    water: { shallow: 0x2fc0c8, deep: 0x0a3a6a, basin: 0x1f6f8a, coping: 0xd8b26a, glow: 0.6 },
    ambient: { sky: 0xd8c4f0, ground: 0x5a3424, intensity: 0.95 }, key: { color: 0xffd09a, intensity: 1.7 },
    fog: { color: 0x0b0814, near: 34, far: 80 }, cam: { pitch: 35, dist: 17, fov: 40, top: -2.4 },
  },
  tiles: [
    ...[[10, 11], [16, 11], [10, 16], [16, 16]].map(([x, y]) => ({ tile: "WATER", x, y, w: 4, h: 3 })),
  ],
  npcs: { obelisk_owen: { x: 7, y: 8, direction: "down" } },
  props: [
    // Pyramid walls: three leaning sides of lit balconies and the lift that climbs them.
    { p: "pyramidTiers", v: { gap: 3.4 }, at: [15.5, 2.95] },
    { p: "pyramidTiers", v: { w: 20, taper: false, seed: 5 }, at: [2.95, 13], r: 90 }, { p: "pyramidTiers", v: { w: 11, taper: false, seed: 8 }, at: [27.05, 8.4], r: -90 }, { p: "pyramidTiers", v: { w: 6.6, floors: 3, taper: false, seed: 11 }, at: [27.05, 23.4], r: -90 },
    { p: "inclinator", at: [19.6, 3.3] },
    { p: "pharaohStatue", at: [12, 4.3], solid: [1.7, 2] }, { p: "pharaohStatue", at: [18.4, 4.3], solid: [1.7, 2], use: { prompt: "Bow politely", say: ["The pharaoh does not nod back. He is sandstone-effect fibreglass.", "A brass plate: “Please do not climb the king.”"] } },
    { p: "obeliskBar", at: [7.5, 7.6], solid: [4.2, 4.2], use: { npc: "obelisk_owen", prompt: "Order a drink" } },
    { p: "glyphColumn", at: [11.2, 9.4], solid: [1, 1] }, { p: "glyphColumn", at: [18.8, 9.4], solid: [1, 1], use: { prompt: "Read the column", say: ["Bird, eye, zigzag. A guide says it means “pool closes at eight.”"] } },
    // Lagoon.
    { p: "reedBoat", at: [12.1, 12.7], r: -8, use: { prompt: "Board the boat", area: [10, 11, 14, 14], say: ["The river ride closed years ago. The boat still thinks it is on duty.", "You sit. You drift four inches. Magnificent."] } },
    { p: "poolPyramid", v: { s: 0.8 }, at: [18, 12.5] }, { p: "lotusReeds", at: [10.9, 16.7] }, { p: "lotusReeds", at: [18.6, 17.6], r: 20 }, { p: "lotusReeds", at: [16.9, 11.5], r: -10 }, { p: "lotusReeds", at: [12.6, 18.2], r: 180 },
    { p: "obelisk", v: { h: 2.4, dark: true }, at: [12.2, 17.3] }, { p: "obelisk", v: { h: 2.4, dark: true }, at: [17.8, 17.3] },
    ...[[9.4, 11], [20.6, 11], [9.4, 18.6], [20.6, 18.6]].map(([x, z]) => ({ p: "fireBowl", at: [x, z], solid: [0.8, 0.8] })),
    ...[[13.4, 10.2, 0], [16.6, 10.2, 0]].map(([x, z, r]) => ({ p: "ramSphinx", at: [x, z], r, solid: [0.8, 1.4] })),
    // Lounge, east and south.
    { p: "sarcophagus", at: [22, 5.2], solid: [1.2, 0.9], use: { prompt: "Knock twice", say: ["Hollow. Probably.", "Something inside knocks back once. A speaker, surely."] } }, { p: "sarcophagus", at: [24, 5.2], solid: [1.2, 0.9] },
    { p: "sofa", v: { w: 3, c: 0x1f4f9a }, at: [22.6, 9.2], solid: [3, 0.8], use: { prompt: "Look up", say: ["Thirty floors of doors, all leaning over you. The acoustics are excellent for regret."] } }, { p: "cocktailTable", at: [22.6, 10.6], solid: [0.7, 0.7] }, { p: "sofa", v: { w: 1, c: 0xb8862e }, at: [24.4, 10.9], r: -90, solid: [1, 0.8] },
    { p: "kiosk", v: { c: 0xe2ac4a, title: "INCLINATOR", line: "39 degrees" }, at: [22.6, 12.9], solid: [0.8, 0.7], use: { prompt: "Ride the inclinator", say: ["It goes up sideways. Your stomach files a complaint at floor nine.", "Room key required. The doors close, politely, in your face."] } },
    { p: "souvenirStand", v: { text: "MUMMY'S BOY GIFTS", c: 0x1f4f9a, c2: 0xe8c070 }, at: [6, 18.6], r: 0, solid: [4.1, 2.4], use: { prompt: "Browse the tomb", say: ["Replica ankhs, real prices.", "A snow globe with a pyramid in it. The snow is gold. Of course it is."] } },
    { p: "pharaohCutout", at: [24.4, 18.4], r: -20, solid: [1.5, 0.7], use: { prompt: "Strike a pose", say: ["You look like a king with a parking ticket."] } },
    { p: "sofa", v: { w: 2, c: 0x1f4f9a }, at: [22.4, 21.6], r: 90, solid: [2, 0.8] }, { p: "cocktailTable", at: [23.8, 21.6], solid: [0.7, 0.7] }, { p: "sofa", v: { w: 2, c: 0x1f4f9a }, at: [25.2, 21.6], r: -90, solid: [2, 0.8] },
    { p: "sofa", v: { w: 2, c: 0xb8862e }, at: [9.8, 22.4], solid: [2, 0.8] }, { p: "cocktailTable", at: [9.8, 23.8], solid: [0.7, 0.7] }, { p: "sofa", v: { w: 2, c: 0xb8862e }, at: [19.4, 22.4], solid: [2, 0.8] },
    { p: "plazaRose", v: { title: "HOUSE OF THE SUN", ground: "#0f1430", field: "#1f4f8a", d: 3.6 }, at: [15, 23.6] },
    ...[[5, 11.8], [25.8, 13], [4.4, 22], [25.6, 25.4], [4.6, 25.4], [25.6, 7.4]].flatMap(([x, z]) => [{ p: "stripRing", v: { r: 0.8 }, at: [x, z], solid: [1.4, 1.4] }, { p: "stripPalm", v: { h: z > 19 ? 2.6 : 3.4 }, at: [x, z] }]),
    { p: "ramSphinx", at: [23.2, 13.4], r: 0, solid: [0.8, 1.2] }, { p: "ramSphinx", at: [23.2, 17], r: 180, solid: [0.8, 1.4] },
    { p: "stripBed", v: { w: 5, d: 1, kind: "desert", glow: false }, at: [10, 26.4], solid: [5, 1] }, { p: "stripBed", v: { w: 5, d: 1, kind: "desert", glow: false }, at: [20, 26.4], solid: [5, 1] },
  ],
  signs: [{ text: "Luxor", at: [15.5, 5.05, 5.1], h: 1, style: "caps", color: 0xffd98a, glow: true, light: false }],
  crowd: [
    guest("Seraphina", { at: [6.1, 10.1], r: 150, theme: "formal", pose: "drink" }), guest("Reginald", { at: [9, 10], r: 200, theme: "formal" }),
    guest("Penelope", { at: [22.1, 9.3], pose: "sit", theme: "formal" }), guest("Quentin", { at: [23.2, 9.3], pose: "sit" }), guest("Tallulah", { at: [22.5, 21.6], r: 90, pose: "sit" }), guest("Ignatius", { at: [25.1, 21.4], r: -90, pose: "sit" }),
    guest("Gwendolyn", { at: [24.2, 17.7], r: -20, pose: "cheer" }), guest("Clementine", { path: [[9.2, 14.8], [22, 14.8]] }), guest("Farouk", { path: [[15.8, 25], [15.8, 16]] }), guest("Celeste", { path: [[4.4, 15.4], [4.4, 13.4], [8.4, 13.4]] }),
    guest("Theodora", { at: [6.4, 20.6], r: 180 }), guest("Ulysses", { at: [9.8, 22.5], pose: "sit" }), guest("Anita", { at: [19, 22.5], pose: "sit", theme: "formal" }),
  ],
};

const excalibur_courtyard = {
  theme: {
    base: "strip", wall: "service", wallHeight: 2.4, cap: 0x8f8474, sconce: 0xffa850, door: 0xffb860,
    floors: { STAGE: "concrete", LOBBY: "concrete", CARPET: "concrete", SAND: "concrete", PATH: "border" },
    patches: [{ floor: "sand", x: 6, y: 8, w: 18, h: 5 }, { floor: "spaStone", x: 3, y: 16, w: 11, h: 11 }, { floor: "spaStone", x: 16, y: 16, w: 11, h: 11 }],
    key: { color: 0xffc49a, intensity: 1.75 }, ambient: { sky: 0xa8a8f0, ground: 0x7a4a40, intensity: 1 },
    sky: { top: 0x141c54, mid: 0x9a4a80, low: 0xff9a62 }, cam: { pitch: 28, dist: 16.6, fov: 45, top: -2.4, look: 2.4 },
  },
  npcs: { herald_henry: { x: 15, y: 13, direction: "down" } },
  props: [
    { p: "stripGround", v: { road: false }, at: [15, 15] }, { p: "stripMidtown", at: [15, -14] }, { p: "stripSkyline", at: [15, -22] },
    // Castle.
    { p: "castleKeep", at: [15, 2.9] },
    ...[[5, 2.9], [25, 2.9]].map((at) => ({ p: "battlement", v: { w: 5 }, at, y: 2.4 })),
    ...[9, 21].flatMap((z) => [{ p: "battlement", v: { w: 11 }, at: [2.9, z], r: 90, y: 2.4 }]), { p: "battlement", v: { w: 10 }, at: [27.1, 8.6], r: -90, y: 2.4 }, { p: "battlement", v: { w: 9 }, at: [27.1, 22], r: -90, y: 2.4 },
    { p: "castleTurret", v: { r: 1.2, h: 4.4 }, at: [2, 2] }, { p: "castleTurret", v: { r: 1.2, h: 4.4, roof: 0x2f5ea8 }, at: [28, 2] },
    { p: "castleTurret", v: { r: 0.9, h: 3.2, roof: 0x2f5ea8 }, at: [1.8, 15] }, { p: "castleTurret", v: { r: 0.8, h: 3.2, roof: 0xd98a2a }, at: [28.4, 12.8] }, { p: "castleTurret", v: { r: 0.8, h: 3.2 }, at: [28.4, 18.2] },
    { p: "throneDais", at: [15, 5.1], solid: [5, 3], use: { prompt: "Claim the throne", say: ["You sit. Nobody objects. A small crown is available for eleven dollars.", "“Long may you reign, or until your parking expires.”"] } },
    { p: "armourSuit", at: [11.4, 4], solid: [0.8, 0.7], use: { prompt: "Shake hands", say: ["The gauntlet comes off in yours. You put it back. Nobody saw.", "Size: medieval medium."] } }, { p: "armourSuit", v: { plume: 0x2f5ea8 }, at: [18.6, 4], solid: [0.8, 0.7] }, { p: "armourSuit", v: { plume: 0x2f5ea8 }, at: [9.8, 4], solid: [0.8, 0.7] }, { p: "armourSuit", at: [20.2, 4], solid: [0.8, 0.7] },
    { p: "fireBowl", v: { base: 0x4a4048 }, at: [12, 6.6], solid: [0.7, 0.7] }, { p: "fireBowl", v: { base: 0x4a4048 }, at: [18, 6.6], solid: [0.7, 0.7] },
    { p: "joustingLists", at: [15, 10.2], solid: [16, 3.6], use: { prompt: "Watch the joust", say: ["Red rides, Blue rides, both miss. The crowd goes wild anyway.", "House edge on the joust: undisclosed. Horses: excellent."] } },
    ...[[6, 6.2, 0], [24, 6.2, 1], [6, 13.6, 2], [24, 13.2, 2]].map(([x, z, d]) => ({ p: "heraldBanner", v: { device: d, c: [0xb3263e, 0x2f5ea8, 0x6b3a8c][d] }, at: [x, z], solid: [0.7, 0.7] })),
    { p: "stripedTent", at: [6.2, 18.8], solid: [3.2, 3.2], use: { prompt: "Browse the armoury", say: ["Shields in four colors. None of them stop a parking ticket.", "Foam swords, steel prices."] } }, { p: "stripedTent", v: { c: 0x2f5ea8, goods: "orbs" }, at: [23.8, 18.9], solid: [3.2, 3.2], use: { prompt: "Have your fortune told", say: ["“You will lose something small and find something shiny.” It is a slot token.", "The orb is cloudy. So, she says, is your bankroll."] } },
    { p: "meadBar", at: [12, 20.6], solid: [4.3, 2.6], use: { npc: "mead_maya", prompt: "Order mead" } },
    { p: "ticketBooth", at: [18.4, 18.6], solid: [2.1, 2], use: { prompt: "Enter the joust", encounter: "jumper" } },
    { p: "feastTable", at: [20, 23.4], solid: [3.6, 1.9] }, { p: "feastTable", at: [6.6, 23.6], solid: [3.6, 1.9] },
    { p: "oakBarrels", v: { n: 4 }, at: [9, 20.4], solid: [1.5, 1.4] }, { p: "hayBales", at: [4.6, 15.8], solid: [2, 0.7] }, { p: "hayBales", at: [25.4, 8.4], r: 90, solid: [2, 0.7] },
    { p: "archeryButt", at: [4.4, 8.6], r: 60, solid: [1, 0.8], use: { prompt: "Loose an arrow", say: ["Thunk. Hay. Technically a hit.", "Bullseye. Nobody was watching. It still counts."] } }, { p: "archeryButt", at: [4.4, 10.8], r: 80, solid: [1, 0.8] },
    { p: "wishingWell", at: [10.8, 24], solid: [1.7, 1.7], use: { prompt: "Drop a coin", say: ["A long pause, then a slot machine jingle. Nice touch.", "The well thanks you for your contribution to the crown."] } },
    { p: "pillory", at: [24.6, 23.8], r: -20, solid: [1.7, 0.9] },
    { p: "plazaRose", v: { title: "EXCALIBUR", ground: "#1c1636", field: "#3a2a7a", d: 3 }, at: [15, 24.4] },
    ...[[4.2, 26.2], [25.8, 26.2]].map((at) => ({ p: "fireBowl", v: { h: 0.6, base: 0x4a4048 }, at, solid: [0.7, 0.7] })), { p: "stripBed", v: { w: 6, d: 1, kind: "hedge", curb: 0x9a8e7c }, at: [9.4, 26.4], solid: [6, 1] }, { p: "stripBed", v: { w: 6, d: 1, kind: "hedge", curb: 0x9a8e7c }, at: [20.6, 26.4], solid: [6, 1] },
  ],
  crowd: [
    guest("Yevgeny", { at: [11, 12.8], r: 180, pose: "cheer" }), guest("Lucinda", { at: [12.2, 12.9], r: 170 }), guest("Dmitri", { at: [18.4, 12.8], r: 180, pose: "cheer" }), guest("Winifred", { at: [19.6, 12.8], r: 190, pose: "cheer" }),
    guest("Nnamdi", { at: [19.4, 22.6], pose: "sit" }), guest("Rosalind", { at: [20.8, 24.2], r: 180, pose: "sit" }), guest("Valentina", { at: [6.2, 22.8], pose: "sit" }), guest("Hiroshi", { at: [7.2, 24.4], r: 180, pose: "sit" }),
    guest("Evangeline", { at: [12.6, 22.8], r: 180, pose: "drink" }), guest("Leopold", { path: [[8.6, 15.4], [23, 15.4]] }), guest("Imogen", { path: [[17, 21.4], [17, 25.6], [12.8, 25.6]] }), guest("Bartholomew", { at: [18.4, 20.4], r: 180 }),
  ],
};

const bay = (kind, c, x, z, r, more = {}) => ({ p: "car", v: { kind, c, lamps: false }, at: [x, z], r, solid: [1.9, 4.2], ...more });
const valet_garage = {
  theme: {
    base: "service", floors: { ROAD: "concrete", SAND: "concrete", PATH: "concrete", LOBBY: "lobbyMarble" }, trim: 0xf2b51d,
    ambient: { sky: 0xdce8ff, ground: 0x5a4a4c, intensity: 0.95 }, key: { color: 0xe8f0ff, intensity: 1.15 }, cam: { pitch: 44, dist: 16, fov: 37, top: -1.4 },
  },
  props: [
    // North row, with the valet desk between the bays.
    { p: "parkingBays", v: { n: 3, from: 1, row: "A" }, at: [6.2, 4.6] }, { p: "parkingBays", v: { n: 3, from: 4, row: "A" }, at: [23.8, 4.6] },
    bay("sport", 0xe8b01c, 3.6, 4.6, 0, { use: { prompt: "Admire the wedge", say: ["Bright yellow, forty inches tall, and parked across two feelings.", "The odometer says 212 miles. All of them valet."] } }), bay("sedan", 0x2f5ea8, 6.2, 4.6, 0), bay("suv", 0x1f2a26, 8.8, 4.5, 0),
    bay("suv", 0xd8d4d0, 21.2, 4.5, 0), bay("sport", 0xb3263e, 23.8, 4.6, 180), bay("sedan", 0x2f7d6a, 26.4, 4.6, 0),
    { p: "valetDesk", at: [15.6, 5.4], solid: [4.4, 2.6], use: { npc: "valet_vic", prompt: "Ask the valet" } },
    { p: "stripDriveCabinet", at: [12.5, 6.9], solid: [1.1, 1.6], use: { prompt: "Play Strip Drive", encounter: "vegas_strip_drive" } },
    { p: "stripCarpet", v: { w: 4, l: 2.4 }, at: [15.6, 8.4] },
    { p: "rope", v: { n: 2 }, at: [13.8, 9.2], r: 90 }, { p: "rope", v: { n: 2 }, at: [18.2, 9.2], r: 90 },
    // West and east rows.
    { p: "parkingBays", v: { n: 3, from: 1, row: "F" }, at: [4.6, 18], r: 90 }, { p: "parkingBays", v: { n: 2, from: 1, row: "B" }, at: [25.4, 21.4], r: -90 },
    { p: "rowFCoupe", at: [4.8, 20.6], r: 90, solid: [1.8, 4.2], use: { npc: "row_f_coupe", prompt: "Inspect the coupe" } },
    bay("sedan", 0x7a4a28, 4.7, 15.4, 90), bay("limo", 0x15131c, 5.8, 11.4, 90, { solid: [1.8, 7.2], use: { prompt: "Peek in the limo", say: ["Crushed velvet, a disco ball, half a wedding.", "Tinted. You see yourself, slightly richer."] } }),
    bay("suv", 0x6b1d34, 25.4, 20.2, -90), bay("taxi", 0xf2b51d, 25.4, 22.7, -90, { v: { kind: "taxi", c: 0xf2b51d, lamps: false } }),
    { p: "golfCart", at: [4.6, 24.6], r: 60, solid: [1.4, 2], use: { prompt: "Try the golf cart", say: ["Click. Click. It dreams of the eighteenth hole.", "Top speed: eventually."] } },
    // Structure and light.
    ...[["A", 10.4, 4.2], ["B", 19.6, 4.2], ["C", 10.4, 13], ["D", 19.6, 13], ["E", 8.8, 18.9], ["F", 21.2, 18.9]].map(([text, x, z]) => ({ p: "garagePillar", v: { text }, at: [x, z], solid: [0.8, 0.8] })),
    ...[[6.2, 3.4], [15.6, 3.2], [23.8, 3.4]].map(([x, z]) => ({ p: "tubeLight", v: { w: 3 }, at: [x, z], y: 3.4 })), ...[[2.6, 11.4], [2.6, 18], [27.4, 10], [27.4, 21.4]].map(([x, z]) => ({ p: "tubeLight", v: { w: 3 }, at: [x, z], r: 90, y: 2.8 })),
    { p: "garagePipes", at: [15, 2.5], y: 2.95 }, { p: "garagePipes", v: { w: 22 }, at: [2.5, 15], r: 90, y: 2.2 },
    { p: "laneArrow", v: { text: "EXIT" }, at: [18, 15.4], r: 90 }, { p: "laneArrow", v: { text: "ROW F" }, at: [12.6, 17.4], r: -90 }, { p: "laneArrow", v: { text: "SLOW" }, at: [21.1, 22.2] },
    // Ramp to the Strip.
    { p: "rampGate", at: [23.4, 13], r: -90, solid: [0.6, 0.6], use: { prompt: "Take a ticket", say: ["Lost ticket pays the daily maximum. So does the found one.", "The arm lifts. The arm always lifts, eventually."] } },
    { p: "stripSignpost", v: { lines: ["STRIP →"] }, at: [22, 12.6], solid: [0.7, 0.7] }, { p: "garageClutter", at: [24.6, 17.8], solid: [0.9, 0.8] },
    { p: "garageClutter", v: { kind: "charger" }, at: [26.9, 8.8], r: -90, solid: [0.6, 0.6] }, bay("coupe", 0x4ab0d8, 24.4, 10.4, -90),
    // Elevator lobby.
    { p: "planter", v: { kind: "palm" }, at: [11, 21], solid: [0.8, 0.8] }, { p: "planter", v: { kind: "palm" }, at: [19, 21], solid: [0.8, 0.8] },
    { p: "sofa", v: { w: 2 }, at: [11, 23.6], r: 90, solid: [2, 0.8], use: { prompt: "Wait for the car", say: ["Eleven minutes. It is always eleven minutes.", "Somewhere above, your car is being driven better than you drive it."] } }, { p: "cocktailTable", at: [12.4, 23.6], solid: [0.7, 0.7] },
    { p: "stripLuggage", at: [18.6, 23.4], r: 70, solid: [1.6, 0.9], use: { prompt: "Check the tags", say: ["One case, three airlines, no owner."] } }, { p: "kiosk", v: { c: 0xf2b51d, title: "PAY HERE", line: "Validate" }, at: [18.9, 25.2], r: -30, solid: [0.8, 0.7], use: { prompt: "Pay for parking", say: ["Self-parking: the only sure loss in the building.", "Validated. For once, the house feels generous."] } },
    { p: "stripGate", v: { w: 3.4, c: 0x9a8a80 }, at: [15.5, 26.6] }, { p: "stripSignpost", v: { lines: ["ELEVATORS ↓"], c: "#7a4a08" }, at: [12.6, 25.6], solid: [0.7, 0.7] },
    { p: "garageClutter", v: { kind: "tyres" }, at: [9.4, 24.8], solid: [1.2, 0.7] }, { p: "garageClutter", v: { kind: "tools" }, at: [8.8, 21], r: 90, solid: [1, 0.5], use: { prompt: "Borrow a wrench", say: ["Put that back. It is load-bearing."] } }, { p: "garageClutter", at: [21.6, 25.4], solid: [0.9, 0.8] },
  ],
  crowd: [
    guest("Xiomara", { at: [11.1, 23.4], r: 90, pose: "sit" }), guest("Konstantin", { at: [16.6, 10.4], r: 180 }), guest("Marguerite", { path: [[14, 19.4], [14, 12], [20, 11]] }), guest("Octavius", { path: [[21.6, 15.6], [9.6, 15.6]] }),
    guest("Zelda", { at: [17.4, 23], r: 70 }), guest("Jamal", { at: [6.6, 24.6], r: -100, pose: "cheer" }), guest("Esperanza", { path: [[22, 17.4], [22, 23.4]] }),
  ],
};

export const STRIP_ROOMS = { strip_sidewalk, strip_luxor, strip_excalibur, luxor_atrium, excalibur_courtyard, valet_garage };
