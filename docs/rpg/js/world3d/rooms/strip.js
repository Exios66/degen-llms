/** The boulevard and its neighbours: the Strip, Luxor, Excalibur and the valet garage. */

/** Lower, wider camera for the street: the resorts stand whole, with sky over them. */
const STREET_CAM = { pitch: 24, dist: 16.6, fov: 48, top: -2.6, south: 6, look: 3.2 };
const BOULEVARD = {
  base: "strip",
  wallHeight: 0.02,
  cap: 0x6a5648,
  floors: { LOBBY: "deckStone", SAND: "deckStone", PATH: "blackMarble" },
  key: { intensity: 1.75 },
  ambient: { intensity: 1 },
  cam: STREET_CAM,
  city: true,
};
/** The crossing and the lanes are all road; only the median keeps its paving. */
const ROAD_PATCHES = [
  { floor: "asphalt", x: 13, y: 12, w: 4, h: 6 }, { floor: "deckStone", x: 2, y: 14, w: 11, h: 2 }, { floor: "deckStone", x: 17, y: 14, w: 11, h: 2 },
];

/** Both carriageways: paint, kerbs, traffic and the lanes nobody may walk along. A vehicle is [kind, colour, advert]. */
function boulevard(west, east, kerb = undefined) {
  const lane = [11, 1.9]; const edge = kerb ? { v: { kerb } } : {};
  return [
    { p: "stripGround", at: [15, 15], ...edge },
    { p: "roadPaint", at: [15, 15], y: 0.01, ...edge },
    { p: "stripTraffic", v: { dir: -1, cars: west }, at: [15, 13] },
    { p: "stripTraffic", v: { dir: 1, cars: east, speed: 4.8 }, at: [15, 17] },
    ...[[7.5, 13], [22.5, 13], [7.5, 17], [22.5, 17]].map((at) => ({ p: "stripLane", at, solid: lane })),
  ];
}
const lamps = (z, xs) => xs.map((x) => ({ p: "stripLamp", at: [x, z], solid: [0.7, 0.7] }));
const palms = (list, h = 3.8, more = {}) => list.map(([x, z]) => ({ p: "stripPalm", v: { h, ...more }, at: [x, z] }));
const FAN = { kind: "fan" };
/** Hedges along the plan's west and east edges, as [z, length] runs. */
const edges = (runs, xs = [1.6, 28.4]) => xs.flatMap((x) => runs.map(([z, w]) => ({ p: "stripHedge", v: { w }, at: [x, z], r: x < 15 ? 90 : -90 })));

const SOUTH_HEDGE = [7.4, 23.4].map((x) => ({ p: "stripHedge", v: { w: 11 }, at: [x, 28.5] }));
const guest = (seed, rest) => ({ seed, theme: "strip", ...rest });
/** Lights on the road, steam from the drains and a jet on approach. */
const night = (seed, steam) => [
  ...[[13, 2], [17, 2]].map(([z, d], i) => ({ p: "stripWet", v: { w: 28, d, seed: seed + i }, at: [15, z] })),
  ...steam.map(([x, z]) => ({ p: "stripSteam", at: [x, z] })),
  { p: "jetliner", v: { span: 130, every: 34, tail: 0xffc24a, offset: seed * 9 }, at: [15, -46], y: 25 }, { p: "birdFlock", v: { n: 4, r: 11, h: 9, speed: 0.35 }, at: [15, -4] },
];

const strip_sidewalk = {
  // Under the canopy, so that the hotel's name on it can be read.
  labelAt: { registration_lobby: 1.9 },
  theme: { ...BOULEVARD, patches: [...ROAD_PATCHES, { floor: "drivePavers", x: 2, y: 7, w: 26, h: 5 }], city: { omit: ["mandalay_porte_cochere"] } },
  tiles: [{ tile: "WATER", x: 6, y: 4, w: 5, h: 3 }, { tile: "WATER", x: 19, y: 4, w: 5, h: 3 }],
  props: [
    ...boulevard([["taxi", 0xf2b51d], ["sport", 0x2f5ea8], ["bus", 0x1f4f9a, "THE BUFFET CLOSES WHEN YOU DO"], ["suv", 0x20222c], ["cabrio", 0xf25c8a], ["sedan", 0xd8d4d0]], [["sport", 0xc8281e], ["taxi", 0xf2b51d], ["poster", null, "slots"], ["sedan", 0x2f8a7a], ["limo", 0x15131c], ["coupe", 0xf4efe4]]),
    ...night(1, [[11.2, 15.4], [24.6, 18.4], [6.4, 11.3]]),
    // Resort front.
    { p: "stripPylon", at: [0.4, 7.4], r: 24, use: { prompt: "Watch the big screen", area: [2, 7, 4, 9], say: ["Shark Reef. Feathers. Buffet. Shark Reef. You have now seen all of culture.", "The advert for quitting while you are ahead runs at 4 a.m., for one second."] } },
    // On the hotel's side: on the other one it would hide the pyramid and the Strip behind it.
    { p: "stripBoard", at: [-7.6, 8.4], r: 34, s: 0.9 },
    ...[[11, 1.2], [19, 1.2], [3.2, 9.4], [26.8, 7.6]].map(([x, z], i) => ({ p: "stripFlag", v: i % 2 ? { c: 0x123a4a } : {}, at: [x, z] })),
    { p: "stripRelic", v: { kind: "arrow" }, at: [3.2, 19.4], r: 14, solid: [1.7, 0.9], use: { prompt: "Admire the arrow", say: ["Neon from a motel with forty rooms and one working ice machine.", "It still points at the valet. The valet still denies everything."] } },
    { p: "stripRelic", v: { kind: "shoe" }, at: [25.9, 14.7], solid: [1.7, 0.8], use: { prompt: "Admire the shoe", say: ["Eight feet of pink neon heel. Somewhere there is a very tall woman with one bare foot.", "A plaque: “Left at the coat check, 1974. Please claim.”"] } },
    { p: "porteCochere", at: [15, 2] },
    { p: "stripCarpet", v: { w: 2.4, l: 8 }, at: [15, 7] },
    { p: "stripFountain", at: [8.5, 5.5] }, { p: "stripFountain", at: [21.5, 5.5] },
    { p: "stoneElephant", at: [12.2, 5.75], r: 12, solid: [1.3, 2.2], use: { prompt: "Pat the elephant", say: ["The trunk is polished smooth. Everybody has the same idea.", "Trunk up means good luck. The house has two of them."] } },
    { p: "stoneElephant", at: [17.8, 5.75], r: -12, solid: [1.3, 2.2] },
    { p: "stripBed", v: { w: 7, d: 1 }, at: [8.5, 2.6], solid: [7, 1] }, { p: "stripBed", v: { w: 7, d: 1 }, at: [21.5, 2.6], solid: [7, 1] },
    { p: "planter", v: { kind: "flowers", w: 1 }, at: [12.5, 3.5], solid: [0.8, 0.8] }, { p: "planter", v: { kind: "flowers", w: 1 }, at: [17.5, 3.5], solid: [0.8, 0.8] },
    { p: "gardenWall", v: { w: 8.4 }, at: [5.4, 1.3] }, { p: "gardenWall", v: { w: 8.4 }, at: [24.6, 1.3] },
    // Lamps in the ground light the palms from below; one by the drive is wound with rope light.
    ...palms([[5, 2.5], [25, 2.4], [2.8, 11]], 4.2), ...palms([[4.6, 7]], 4.4, { rope: true }), ...palms([[8.5, 2.4], [20.6, 2.4], [27.2, 11]], 4.8, FAN),
    ...[2.2, 3.4, 26.6, 27.8].map((x) => ({ p: "cypress", v: { h: 3.6 }, at: [x, 2] })),
    // Drive: the stretch one side, a cab the other.
    { p: "car", v: { kind: "limo", c: 0xf4efe4 }, at: [8, 9.5], r: 90, solid: [2, 8.5], use: { prompt: "Take the limo", encounter: "vegas_strip_drive" } },
    { p: "car", v: { kind: "taxi", c: 0xf2b51d }, at: [23.8, 9.5], r: -90, solid: [2.2, 4.9], use: { prompt: "Hail a cab", say: ["The driver points at the line across the road. The line points at its watch.", "“Where to?” Everywhere good is walking distance. Nothing here is walking distance."] } },
    ...lamps(11.5, [4.5, 8.5, 12.4, 17.6, 21.5, 25.5]), ...lamps(18.5, [3.4, 12.4, 17.6, 26.4]),
    // Median.
    { p: "welcomeSign", at: [21.6, 14.6], solid: [4.4, 0.8], use: { prompt: "Take a photo", say: ["Nine tries. In eight of them somebody blinked. In the ninth, a bus.", "Welcome to the South Strip. The sign is the only thing here that never closes."] } },
    { p: "stripBed", v: { w: 5, d: 0.9, kind: "flowers" }, at: [9.9, 14.6], solid: [5.4, 0.8] }, { p: "stripBed", v: { w: 4, d: 0.9, kind: "flowers" }, at: [4.4, 14.6], solid: [4.4, 0.8] },
    ...palms([[4.4, 14.6]], 3.2),
    // South pavement.
    { p: "plazaRose", at: [15, 22] },
    { p: "stripPortal", v: { text: "VALET" }, at: [1.9, 22.5], r: 90 },
    { p: "stripSignpost", v: { lines: ["← VALET P1"] }, at: [3.4, 20.7], solid: [0.7, 0.7] },
    { p: "busShelter", at: [7.6, 19.4], solid: [3.5, 1], use: { prompt: "Check the bus", say: ["The Deuce: every fifteen minutes, or whenever it feels lucky.", "Next bus: 4 min. It has said 4 min for a while."] } },
    { p: "car", v: { kind: "taxi", c: 0xf2b51d }, at: [6, 26.6], r: 90, solid: [1.8, 4.1] },
    { p: "rope", v: { n: 4 }, at: [9.5, 22.9], solid: [3.4, 0.4] },
    { p: "stripSignpost", v: { lines: ["TAXI LINE"], c: "#7a4a08" }, at: [7.2, 24.4], solid: [0.7, 0.7] },
    { p: "stripStars", at: [7.4, 21.9] }, { p: "stripStars", v: { names: ["THE CAMEL", "FLOOR 13", "YOU?"] }, at: [22.4, 20.4], use: { prompt: "Read the stars", say: ["Lucky Lou. The Buffet. Row F. Everybody who is anybody, underfoot.", "“The Camel.” No dates, no explanation. Try the Luxor."] } },
    { p: "stripBusker", at: [20, 24.4], solid: [2.2, 1.6], use: { prompt: "Tip the band", say: ["You drop in a dollar. They play the second half of the song.", "“This next one is about a man who hit on seventeen.” It is very short."] } },
    { p: "stripStatueBox", at: [4.9, 24.5], solid: [1, 1], use: { prompt: "Stare at the statue", say: ["It does not blink. You blink. That is how it wins.", "“Four hours,” says the statue, not moving its lips. “Then I get a sandwich.”"] } },
    { p: "stripMascot", v: { kind: "slot" }, at: [10.7, 18.9], solid: [1.2, 0.9], use: { prompt: "High-five the slot machine", say: ["It pays out one high-five. The hold on that is about ninety percent.", "A voice from inside: “It is a hundred and four degrees in here.”"] } },
    { p: "newsRacks", at: [22.6, 18.7], solid: [2.3, 0.6], use: { prompt: "Grab a flyer", say: ["Half off a buffet that closed in 2020.", "A map. You are here. Everything else is over there.", "Free show tickets, after a ninety minute presentation."] } },
    { p: "stripCart", at: [24.75, 21.75], solid: [2.4, 1.3], use: { prompt: "Buy a hot dog", say: ["Mustard, onions, no questions.", "Eleven dollars. The view is included."] } },
    { p: "cocktailTable", v: { drink: false }, at: [23.6, 23.6], solid: [0.7, 0.7] }, { p: "stool", at: [22.9, 23.6], r: 90, solid: [0.4, 0.4] }, { p: "stool", at: [24.3, 23.6], r: -90, solid: [0.4, 0.4] },
    { p: "cocktailTable", v: { drink: false }, at: [25.6, 24.6], solid: [0.7, 0.7] }, { p: "stool", at: [24.9, 24.6], r: 90, solid: [0.4, 0.4] }, { p: "stool", at: [26.3, 24.6], r: -90, solid: [0.4, 0.4] },
    { p: "stripBench", at: [11.6, 20.6], r: 90, solid: [1.7, 0.6], use: { prompt: "Rest your feet", say: ["Four miles of boulevard. You have done about a hundred feet.", "Best free seat on the Strip."] } },
    { p: "stripBench", at: [18.4, 20.6], r: -90, solid: [1.7, 0.6] },
    { p: "stripBed", v: { w: 4, d: 1, kind: "flowers" }, at: [11, 27], solid: [4, 1] }, { p: "stripBed", v: { w: 6, d: 1, kind: "flowers" }, at: [20.4, 27], solid: [6, 1] },
    { p: "stripGate", at: [15.5, 27.5] },
    { p: "stripSignpost", v: { lines: ["LUXOR ↓"] }, at: [18.2, 25.6], solid: [0.7, 0.7] },
    ...palms([[2.9, 25.4], [27.2, 20], [27.2, 26.8]], 3.4),
    // Beyond the plan.
    ...edges([[9.8, 3.4], [23, 9.6]], [28.5]), ...edges([[9.8, 3.4], [19.5, 2.8], [26, 3.6]], [1.5]),
    ...edges([[5, 5.6]], [3.5, 26.5]), ...SOUTH_HEDGE,
    ...[1, 29].map((x) => ({ p: "stripBed", v: { w: 5.6, d: 3 }, at: [x, 5], r: 90 })), ...palms([[0.8, 3.4], [1.4, 6.6]], 4.6), ...palms([[29.2, 3.4], [28.6, 6.6]], 3),
    ...palms([[-1.5, 11], [31.5, 11], [-5, 19.4], [35, 19.4]], 4.4), ...palms([[-5, 11], [35, 11], [-1.5, 19.4], [31.5, 19.4]], 5, FAN),
  ],
  crowd: [
    guest("Marguerite", { path: [[4, 7.8], [11.6, 7.8]] }), guest("Leopold", { path: [[25.4, 7.3], [19, 7.3]] }),
    guest("Clementine", { at: [10.8, 23.7], r: -90, pose: "phone" }), guest("Hiroshi", { at: [11.7, 23.8], r: -90, look: { carry: "suitcase" } }), guest("Lucinda", { at: [12.6, 24], r: -80, pose: "drink" }),
    guest("Farouk", { at: [7.3, 19.3], pose: "sit" }), guest("Theodora", { at: [21.7, 15.9], r: 180, pose: "photo" }),
    guest("Imogen", { at: [22.9, 23.6], r: 90, pose: "sit" }), guest("Konstantin", { at: [26.3, 24.6], r: -90, pose: "sit" }), guest("Zelda", { at: [24.6, 20.8], pose: "serve" }),
    guest("Rosalind", { path: [[4.4, 21.9], [13.5, 21.9], [13.5, 25.4]] }),
    // The band, the crowd it nearly has, and a very still man on a box.
    guest("Otis", { at: [20.1, 24.2], pose: "play", look: { outfit: "suit", hat: "fedora", hatColor: 0x1a1622, glasses: true } }), guest("Marlowe", { at: [19.1, 24.8], r: 20, pose: "dance", look: { outfit: "aloha" } }),
    guest("Pippa", { at: [19.8, 26.1], r: 176, pose: "clap" }), guest("Anselm", { at: [21, 26], r: 200, pose: "cheer", look: { carry: "drink" } }), guest("Beatrix", { at: [18.2, 25.4], r: 130, pose: "photo" }),
    guest("Statue", { at: [4.9, 24.5], y: 0.39, r: 10, pose: "wave", look: { outfit: "tux", color: 0xd8a23a, skin: 0xe0ac44, hair: 0xb8862e, hat: "fedora", hatColor: 0xc9953c, accent: 0xf0cc70 } }), guest("Gideon", { at: [5.9, 23.4], r: 215, pose: "point" }),
    // Showgirls on a break from standing still for photographs.
    guest("Dolores", { at: [18.4, 9.9], r: 10, pose: "wave", look: { outfit: "showgirl", hat: "plume", color: 0xd21a5a } }), guest("Fontaine", { at: [19.5, 9.8], r: -10, pose: "wave", look: { outfit: "showgirl", hat: "plume", color: 0x2fb6b4 } }), guest("Walter", { at: [19, 11.2], r: 180, pose: "photo", look: { outfit: "aloha", hat: "cap" } }),
    // A question by the fountain.
    guest("Romeo", { at: [21, 7.7], r: 90, pose: "play", look: { outfit: "tux" } }), guest("Juliet", { at: [21.9, 7.7], r: -90, pose: "cheer", look: { outfit: "gown", color: 0xf4efe4 } }),
    guest("Bruno", { at: [12.6, 9.2], r: 120, pose: "guard", look: { outfit: "concierge", hat: "pillbox", carry: "suitcase" } }), guest("Ferdinand", { at: [25.9, 21.4], r: 200, look: { carry: "balloon" } }), guest("Henrietta", { path: [[16.4, 24.8], [16.4, 19.2]], look: { carry: "bag" } }), guest("Cosmo", { path: [[19.4, 20], [26, 20]], look: { carry: "camera" } }),
  ],
};

const strip_luxor = {
  shut: [[25, 4], [26, 5], [4, 6], [24, 6], [25, 6], [26, 6], [3, 7], [20, 7], [26, 7], [6, 9], [3, 10], [3, 11], [4, 11], [26, 11], [3, 14], [24, 18], [10, 19], [4, 20], [11, 21], [11, 23], [24, 23], [10, 25]],
  signed: ["strip_sidewalk"],
  theme: { ...BOULEVARD, floors: { ...BOULEVARD.floors, SAND: "sand", PATH: "onyxRunner", VIP: "onyxRunner" }, patches: ROAD_PATCHES, key: { color: 0xffc08a, intensity: 1.5 }, ambient: { sky: 0x98b2c8, intensity: 1 } },
  tiles: [{ tile: "WATER", x: 6, y: 4, w: 5, h: 3 }, { tile: "WATER", x: 5, y: 21, w: 5, h: 4 }],
  npcs: { strip_vendor_viv: { x: 18, y: 19, direction: "down" }, photographer_pam: { x: 22, y: 10, direction: "up" } },
  props: [
    ...boulevard([["cabrio", 0x2fb6b4], ["taxi", 0xf2b51d], ["sport", 0xe07a28], ["poster", null, "camel"], ["sedan", 0x2f7d44], ["limo", 0xf4efe4]], [["suv", 0xd8d4d0], ["bus", 0xb3263e, "TOMB IT MAY CONCERN"], ["sport", 0x6b3a8c], ["taxi", 0xf2b51d], ["sedan", 0x6b1d34], ["coupe", 0x4ab0d8]]),
    ...night(5, [[11, 15.4], [24.2, 18.4], [19.2, 11.2]]),
    // Obelisk to the left, sphinx and the pyramid's door to the right, as they lie from here.
    { p: "luxorSphinx", at: [22.2, 4.6], r: -8, solid: [3.4, 5.8], use: { prompt: "Ask the sphinx", say: ["What walks on four legs at check-in, two at noon and three by last call?", "The sphinx has heard every answer. It is still waiting for a funny one."] } },
    { p: "pylonGate", at: [28, 9.5], r: -90 },
    { p: "stripLawn", v: { w: 17, d: 5 }, at: [23.4, -2.6] },
    { p: "obelisk", at: [8.5, 5.5], s: 1.05, use: { prompt: "Read the glyphs", area: [6, 4, 11, 7], say: ["Eye, water, bird, bird, ankh. Roughly: no refunds."] } },
    { p: "streetArch", at: [15, 1.9] },
    ...[3.6, 6.4, 9.2].flatMap((z) => [{ p: "ramSphinx", at: [11.9, z], r: 90, solid: [0.8, 1.5] }, { p: "ramSphinx", at: [18.1, z], r: -90, solid: [0.8, 1.5] }]),
    { p: "stripBed", v: { w: 6.6, d: 1, kind: "desert" }, at: [8, 2.6], solid: [6.6, 1] },
    ...[[25.8, 7.3], [25.8, 11.4]].map(([x, z]) => ({ p: "stripAnubis", at: [x, z], r: -62, s: 0.94, solid: [1, 1] })),
    { p: "stripCamel", at: [5.2, 9], r: 58, solid: [2, 1.6], use: { prompt: "Greet the camel", say: ["It wears a valet ticket. Number one. It has been waiting eleven minutes.", "The camel chews, considers your offer, and declines.", "“Do not lend it money,” says the handler."] } },
    ...[[4.6, 2.9, 4, 1.4], [25.6, 3.2, 2.4, 2], [12.4, 10.9, 1.8, 0.8], [18, 10.9, 1.6, 0.7], [25.9, 24, 2.4, 1.6], [4, 19, 2, 1]].map(([x, z, w, d]) => ({ p: "stripDrift", v: { w, d, h: 0.26 }, at: [x, z] })),
    { p: "stripFlag", v: { c: 0x1f4f9a }, at: [19.6, 1.3] }, { p: "stripFlag", v: { c: 0xd8a23a, c2: 0x1f4f9a }, at: [3.2, 6.6] },
    { p: "stripPylon", v: { text: "LUXOR", art: ["pyramid", "show", "jackpot"], c: 0xd2aa68 }, at: [-0.4, 7.6], r: 30 },
    { p: "stripBridge", v: { l: 9.6, text: "TO EXCALIBUR · MIND THE GAP" }, at: [31.2, 15] },
    { p: "stripRelic", v: { kind: "lamp" }, at: [5.6, 18.9], r: 10, solid: [1.7, 0.9], use: { prompt: "Rub the lamp", say: ["The genie is on a union break. The neon hums in his place.", "Three wishes, terms apply, excluding blackjack."] } },
    { p: "stripMascot", v: { kind: "mummy" }, at: [10.5, 19], use: { prompt: "Take the mummy's flyer", say: ["“Two for one unwrapping.” You take it gently. Some of the arm comes too.", "He has handed out flyers for four thousand years. Turnout is still poor."] } },
    { p: "stripStars", v: { names: ["KING TUT", "HIS MUMMY", "THE CAMEL"] }, at: [22.6, 22.2] },
    { p: "pharaohCutout", at: [20.8, 8.3], solid: [1.5, 0.7], use: { prompt: "Strike a pose", say: ["You put your face through the hole. Immortality takes about a second.", "Pam counts to three in ancient Egyptian. It sounds like English."] } },
    { p: "tripodCamera", at: [20.6, 10.7], r: 180, solid: [0.7, 0.7] },
    { p: "stripBench", at: [8, 9.9], r: 180, solid: [1.7, 0.6] }, { p: "telescope", at: [4.6, 11], r: 180, solid: [0.7, 0.7], use: { prompt: "Look up the beam", say: ["Moths, bats, and the brightest light on the boulevard. Nature adapts.", "It takes quarters. It also takes your whole evening."] } },
    ...palms([[5, 2.6], [26.4, 2.6]], 4.2), ...palms([[10.9, 2.6], [3.4, 11]], 5, FAN),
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
    { p: "newsRacks", at: [8.4, 19.6], solid: [2.3, 0.6], use: { prompt: "Take a map", say: ["The map says two miles. Viv says otherwise.", "Coupon: one free mummy with the purchase of a mummy."] } },
    { p: "stripBench", at: [11.7, 20.7], r: 90, solid: [1.7, 0.6] }, { p: "stripBench", at: [11.7, 24.3], r: 90, solid: [1.7, 0.6] },
    ...palms([[4.4, 20.4], [10.6, 25.8], [4.2, 25.8]], 3.4), ...palms([[27, 21.6]], 3.6),
    { p: "stripBed", v: { w: 6, d: 1, kind: "desert" }, at: [7.6, 27], solid: [6, 1] }, { p: "stripBed", v: { w: 5, d: 1, kind: "desert" }, at: [20.4, 27], solid: [5, 1] },
    { p: "stripGate", at: [15.5, 27.5], v: { c: 0xd2aa68 } },
    { p: "stripSignpost", v: { lines: ["EXCALIBUR ↓"], c: "#5a1226" }, at: [18.2, 25.8], solid: [0.7, 0.7] }, { p: "stripSignpost", v: { lines: ["LUXOR →"], c: "#3a2a10" }, at: [23.4, 11.5], solid: [0.7, 0.7] },
    ...edges([[23, 9.6]]), ...edges([[7, 9.4]], [2.5]), ...SOUTH_HEDGE,
    ...palms([[-1.5, 11], [35, 11], [-1.5, 19.4]], 4.4), ...palms([[-5, 11], [35, 19.4], [30.6, 4.4]], 5.4, FAN), ...palms([[19.6, -0.4], [29, 1.6]], 3.4),
  ],
  crowd: [
    guest("Khalid", { at: [6.8, 10.2], r: -30, pose: "wave", look: { outfit: "robe", color: 0xf2ead8, hat: "sunhat" } }), guest("Marigold", { at: [8, 11], r: -120, pose: "photo", look: { outfit: "cocktail" } }),
    guest("Cleo", { at: [17, 21.2], r: -20, pose: "wave", look: { outfit: "showgirl", hat: "plume", color: 0xd8a23a } }), guest("Nefer", { at: [18.2, 20.9], r: 10, pose: "wave", look: { outfit: "showgirl", hat: "plume", color: 0x1f4f9a } }), guest("Clifford", { at: [17.7, 22.9], r: 180, pose: "photo", look: { outfit: "polo", hat: "cap", carry: "camera" } }),
    guest("Ingrid", { at: [23.2, 8], r: 170, pose: "look_up" }), guest("Matteo", { at: [24.2, 7.9], r: 190, pose: "point" }), guest("Poppy", { at: [9.8, 20.6], r: 10, pose: "talk", look: { carry: "balloon" } }), guest("Rufus", { path: [[16.6, 19], [16.6, 25.6]], look: { carry: "suitcase", outfit: "hoodie" } }), guest("Agnes", { path: [[16.4, 8.6], [16.4, 3.4]], look: { carry: "bag" } }),
    guest("Desmond", { at: [10.7, 22.6], r: -90, pose: "lean" }), guest("Luz", { at: [4.2, 22.4], r: 90, pose: "phone" }), guest("Tobias", { path: [[25.8, 20.4], [18.4, 20]] }), guest("Greta", { at: [5.4, 4.6], r: 80, pose: "look_up" }),
    guest("Seraphina", { at: [20.9, 7.8], r: 0, pose: "cheer" }), guest("Yevgeny", { at: [22.4, 21.2], r: 180 }), guest("Winifred", { at: [20.6, 21.3], r: 170, pose: "cheer" }),
    guest("Tallulah", { at: [22.6, 23.6], r: 90, pose: "sit" }), guest("Bartholomew", { at: [24.2, 23.6], r: -90, pose: "sit" }), guest("Nnamdi", { at: [8.1, 9.8], r: 180, pose: "sit" }),
    guest("Ottoline", { path: [[19.4, 7.8], [19.4, 10.6]] }), guest("Dmitri", { path: [[13.6, 20], [13.6, 26]] }), guest("Evangeline", { path: [[10.8, 19.9], [4, 19.9]] }),
    guest("Valentina", { at: [11.6, 24.2], r: 90, pose: "sit" }), guest("Quentin", { path: [[17, 25.4], [20.8, 25.2], [20.8, 22]] }),
  ],
};

const strip_excalibur = {
  shut: [[24, 4], [3, 5], [6, 5], [6, 6], [19, 6], [20, 6], [3, 11], [24, 18], [10, 19], [11, 21], [18, 22], [4, 23], [11, 24], [11, 25], [10, 26], [25, 26]],
  signed: ["strip_luxor"],
  theme: { ...BOULEVARD, floors: { ...BOULEVARD.floors, LOBBY: "castleFlags", SAND: "castleFlags", STAGE: "castleFlags", PATH: "gravel" }, patches: [...ROAD_PATCHES, { floor: "castleFlags", x: 13, y: 18, w: 4, h: 10 }], key: { color: 0xffccaa, intensity: 1.9 } },
  npcs: { jester_jess: { x: 18, y: 20, direction: "left" } },
  props: [
    ...boulevard([["sport", 0xf2d23a], ["sedan", 0x7a7f8a], ["taxi", 0xf2b51d], ["bus", 0x6b3a8c, "JOUST ASKING  ·  TWICE NIGHTLY"], ["coupe", 0xc8281e], ["suv", 0x24443a]], [["taxi", 0xf2b51d], ["suv", 0x2f5ea8], ["cabrio", 0xf2d23a], ["sedan", 0xb3263e], ["poster", null, "knights"], ["sport", 0xf4efe4]], 0xb3221c),
    ...night(9, [[19, 15.4], [9.6, 18.4], [24.4, 11.3]]),
    { p: "stripFireworks", v: { h: 9 }, at: [12, -26] },
    // The castle stands to the right, as it does from this corner: the moat, dry and planted these days, the gate, and white towers over the garden wall. The two hotel blocks behind it stand in the picture of the city.
    { p: "castleGate", at: [28, 9.5], r: -90 }, { p: "castleRange", v: { w: 8, h: 2.9 }, at: [29.6, 0.4], r: -72 },
    { p: "castleRange", v: { w: 10, h: 0.9, kind: "low" }, at: [22.2, 1.4] }, { p: "castleGarden", v: { w: 10, d: 2.4, trees: 5, lamps: 4 }, at: [22.2, -0.2] }, { p: "castleGarden", v: { w: 12, d: 2.6, trees: 3, lamps: 4, plants: 1.4 }, at: [5.4, -0.4] },
    { p: "castleGarden", v: { w: 9, d: 2, plants: 0.7 }, at: [22.5, 3], solid: [9, 2] }, { p: "castleGarden", v: { w: 2, d: 3, plants: 0.8 }, at: [26, 5.5], solid: [2, 3] }, { p: "castleGarden", v: { w: 1, d: 1 }, at: [27.3, 11.5], solid: [1, 1] },
    { p: "stripSignpost", v: { lines: ["DRAGON", "RETIRED 2003"], c: "#7a1a14" }, at: [25.2, 3.6], use: { prompt: "Read the sign", area: [18, 2, 27, 4], say: ["“The dragon has retired. He thanks you for your applause and your eyebrows.”", "The moat was drained the same year. The gravel has never missed a show."] } },
    { p: "streetArch", v: { text: "LUXOR", c: 0xffd48a, post: 0xf4eedf }, at: [15, 1.9] },
    { p: "ticketBooth", at: [19.7, 7.7], solid: [2.1, 2], use: { prompt: "Enter the joust", encounter: "jumper" } },
    { p: "rope", v: { n: 3, c: 0x2f5ea8 }, at: [21.7, 9.9], r: -90, solid: [2.4, 0.4] },
    { p: "jouster", v: { statue: true }, at: [7.6, 6], r: 20, solid: [1.6, 2.7], use: { prompt: "Read the plaque", say: ["“Sir Comps-a-Lot. Undefeated until the lunch buffet.”"] } },
    { p: "castleGarden", v: { w: 8, d: 1.1, plants: 1.3 }, at: [8, 2.7], solid: [8, 1] },
    { p: "castleGarden", v: { w: 3, d: 1 }, at: [10.4, 9.6], solid: [3, 1] },
    { p: "stripCatapult", at: [5.4, 9.2], r: -172, solid: [3.4, 1.8], use: { prompt: "Inspect the catapult", say: ["Loaded with one watermelon. The range is “Luxor”.", "A sign: “Please do not launch the staff. Again.”"] } },
    ...[[24.4, 7.4], [24.4, 11.4], [13, 2.9], [17, 2.9]].map((at) => ({ p: "fireBowl", v: { h: 1.5, base: 0x4a4048 }, at, solid: [0.6, 0.6] })),
    { p: "stripFlag", v: { c: 0x2f5ea8 }, at: [9.4, 1.3] }, { p: "stripFlag", at: [5.4, 1.3] }, { p: "stripFlag", v: { c: 0x6b3a8c }, at: [3, 5.6] },
    { p: "stripPylon", v: { text: "EXCALIBUR", art: ["joust", "buffet", "jackpot"], c: 0xcfc4ae }, at: [-0.4, 8], r: 30 },
    { p: "stripBridge", v: { l: 9.6, text: "TROLL TOLL: ONE CHIP", castle: true }, at: [31.2, 15] },
    { p: "stripRelic", v: { kind: "martini" }, at: [25.6, 19.4], r: -10, solid: [1.7, 0.9], use: { prompt: "Admire the martini", say: ["Rescued from the Merlin Lounge, where the drinks also vanished.", "The olive is original. Nobody has checked its age."] } },
    { p: "stripMascot", v: { kind: "wizard" }, at: [10.6, 19.4], use: { prompt: "Ask for a spell", say: ["“I can make your money disappear.” He nods toward the casino.", "He pulls a coin from behind your ear and keeps it."] } },
    { p: "stripMascot", v: { kind: "dino" }, at: [18.9, 22.4], r: -20, use: { prompt: "Hug the dinosaur", say: ["Wrong millennium, right attitude.", "“I answered the advert for a dragon,” says the zip."] } },
    { p: "stripBusker", v: { sign: "LUTE LESSONS|OR LOOT" }, at: [9, 25.2], solid: [2.2, 1.4], use: { prompt: "Request a ballad", say: ["Fourteen verses about a parking dispute. The chorus is “eleven minutes”.", "They know one modern song. It is about a camel."] } },
    ...[[12.4, 4.6, 0], [12.4, 8.6, 1], [17.6, 4.6, 1], [17.6, 8.6, 0]].map(([x, z, d]) => ({ p: "heraldBanner", v: { device: d, ...(d ? { c: 0x2f5ea8 } : {}) }, at: [x, z], solid: [0.7, 0.7] })),
    ...palms([[4.2, 3.9]], 4.2), ...palms([[11, 3.9], [3.8, 7.4]], 5, FAN),
    ...lamps(11.5, [8.4, 12.4, 17.6, 22.2, 26]), ...lamps(18.5, [3.4, 12.4, 17.6, 26.4]),
    { p: "stripBed", v: { w: 6, d: 0.9, kind: "flowers" }, at: [9.4, 14.6], solid: [6, 0.8] }, { p: "stripBed", v: { w: 6, d: 0.9, kind: "flowers" }, at: [20.6, 14.6], solid: [6, 0.8] },
    ...[[5, 14.6, 2], [25, 14.6, 2]].map(([x, z, d]) => ({ p: "heraldBanner", v: { device: d, c: 0x6b3a8c }, at: [x, z], solid: [0.7, 0.7] })),
    ...palms([[3.2, 14.6], [27, 14.6]], 3.2),
    // South pavement: a pocket fairground, then the lookout.
    { p: "plazaRose", v: { title: "EXCALIBUR", ground: "#1c1636", field: "#3a2a7a" }, at: [15, 22] },
    { p: "stripCart", v: { text: "TURKEY LEGS", c: 0x2f5ea8 }, at: [7, 20.4], solid: [1.9, 1.1], use: { prompt: "Buy a turkey leg", say: ["One leg, no fork. Authentic.", "It is larger than your head. That is the selling point."] } },
    { p: "oakBarrels", v: { n: 4 }, at: [4, 21], solid: [1.5, 1.4] }, { p: "hayBales", at: [11.4, 22.6], r: 90, solid: [2, 0.7] }, { p: "hayBales", at: [4.2, 24.4], r: 90, solid: [2, 0.7] },
    { p: "pillory", at: [21, 23.4], solid: [1.7, 0.9], use: { prompt: "Try the stocks", say: ["Your neck fits. Somebody takes a photo. It is already online.", "Penalty for late checkout: twenty minutes, or one yard drink."] } },
    { p: "newsRacks", at: [22, 19], solid: [2.3, 0.6], use: { prompt: "Grab a flyer", say: ["“Dinner and a joust. Cheer loudly, eat with your hands.”"] } },
    { p: "stripParasol", v: { c: 0xb3263e }, at: [24.8, 21.6], solid: [2, 0.9] }, { p: "stripParasol", v: { c: 0x2f5ea8 }, at: [6.8, 23.4], solid: [2, 0.9] },
    { p: "stripBench", at: [11.7, 20.7], r: 90, solid: [1.7, 0.6] }, { p: "stripRing", at: [25, 24.8], solid: [1.8, 1.8] },
    ...[12.4, 15, 17.6].map((x) => ({ p: "telescope", at: [x, 26.7], r: (x - 15) * 16, solid: [0.7, 0.7], ...(x === 15 ? { use: { prompt: "Look south", say: ["Airport lights, then desert, then nothing. The Strip simply stops.", "Coin accepted. The view was free without it."] } } : {}) })),
    { p: "stripBed", v: { w: 7, d: 1, kind: "flowers" }, at: [7, 27], solid: [7, 1] }, { p: "stripBed", v: { w: 6, d: 1, kind: "flowers" }, at: [22.4, 27], solid: [6, 1] },
    { p: "stripSignpost", v: { lines: ["STRIP VIEW ↓"], c: "#2a1640" }, at: [18.4, 25], solid: [0.7, 0.7] },
    ...palms([[3, 26.4], [27.2, 20.4]], 3.6),
    ...edges([[23, 9.6]]), ...edges([[7, 9.4]], [2.5]), { p: "castleRange", v: { w: 26, h: 0.62, kind: "low" }, at: [15, 28.5] },
    ...palms([[-4, 11], [35, 11], [-1.5, 19.4], [0.5, 5]], 4.4), ...palms([[35, 19.4], [8, -2], [-3, 1]], 5.4, FAN),
  ],
  crowd: [
    guest("Wat", { at: [9.1, 25.1], pose: "play", look: { outfit: "robe", color: 0x2f7d44, hat: "fedora", hatColor: 0x6b1d34 } }), guest("Isolde", { at: [8.2, 25.6], r: 20, pose: "dance", look: { outfit: "gown", color: 0x6b3a8c } }), guest("Hob", { at: [10.4, 24.6], r: -60, pose: "clap" }),
    guest("Sir Percy", { at: [13.1, 9.6], r: -90, pose: "guard", look: { outfit: "knight", color: 0x2f5ea8, hat: "helm", hatColor: 0x2f5ea8, accent: 0xf0e2c0 } }), guest("Tamsin", { at: [20.4, 21.4], r: 200, pose: "photo", look: { carry: "camera" } }), guest("Edmund", { at: [23.8, 5], r: -160, pose: "point", look: { hat: "cap" } }), guest("Freya", { at: [22.8, 5.4], r: 180, pose: "look_up" }), guest("Alaric", { at: [21.7, 5.2], r: 170, pose: "photo" }),
    guest("Nettie", { path: [[16.8, 18.8], [16.8, 24]], look: { carry: "balloon" } }), guest("Osric", { path: [[11, 7.8], [5, 7.8]], look: { carry: "bag" } }), guest("Mabel", { at: [16.4, 25.7], r: 0, pose: "look_up" }), guest("Rowan", { at: [23, 21], r: 60, pose: "talk", look: { carry: "drink" } }), guest("Bertram", { at: [23.8, 23.2], r: -130, pose: "talk" }),
    guest("Reginald", { at: [19.7, 9.8], r: 180, pose: "phone" }), guest("Desdemona", { at: [20.6, 10.3], r: 190 }), guest("Jamal", { at: [6.4, 21.8], r: 180, pose: "cheer" }), guest("Gwendolyn", { at: [7, 19.4], pose: "serve" }),
    guest("Xiomara", { at: [6, 23.5], r: 90, pose: "sit" }), guest("Celeste", { at: [21, 22.9], pose: "cheer" }), guest("Anita", { at: [21.4, 24.8], r: 180 }), guest("Priscilla", { at: [24, 21.7], r: 90, pose: "sit" }),
    guest("Penelope", { path: [[11.2, 5], [11.2, 8], [9, 8.4]] }), guest("Ulysses", { path: [[13.5, 20], [13.5, 25], [15.7, 25]] }), guest("Ignatius", { path: [[9, 22.2], [3.4, 22.6]] }), guest("Esperanza", { at: [12.4, 25.8], r: 0 }),
  ],
};

const luxor_atrium = {
  shut: [[25, 4], [26, 4], [9, 5], [26, 5], [25, 7], [13, 8], [16, 8], [21, 8], [9, 9], [21, 9], [9, 12], [20, 12], [24, 16], [24, 17], [22, 19], [25, 19], [5, 23], [12, 23]],
  theme: {
    base: "casino", view: 0.85, wall: "stucco", wallHeight: 2.6, cap: 0xc89a5c, cove: null, sconce: null, trim: 0xc8933e, door: 0xffc866, windows: 0,
    floors: { VIP: "sand", LOBBY: "deckStone", SAND: "deckStone", PATH: "onyxRunner" },
    patches: [{ floor: "border", x: 3, y: 3, w: 9, h: 7 }, { floor: "border", x: 18, y: 3, w: 9, h: 3 }, { floor: "deckStone", x: 12, y: 3, w: 6, h: 2 }],
    water: { shallow: 0x2fc0c8, deep: 0x0a4a7a, basin: 0x1f7f9a, coping: 0xd8b26a, glow: 0.6 },
    ambient: { sky: 0xd8c4f0, ground: 0x7a4430, intensity: 1 }, key: { color: 0xffce92, intensity: 1.75 }, air: [{ kind: "dust", n: 90 }],
    fog: { color: 0x3a1e1c, near: 32, far: 100 }, haze: 0x5a2e2a, cam: { pitch: 38, dist: 14, fov: 48, top: -2.4, look: 0.6 },
  },
  tiles: [
    ...[[10, 11], [16, 11], [16, 16]].map(([x, y]) => ({ tile: "WATER", x, y, w: 4, h: 3 })), { tile: "WATER", x: 4, y: 17, w: 9, h: 4 }, { tile: "SAND", x: 10, y: 16, w: 4, h: 1 }, { tile: "SAND", x: 13, y: 16, w: 1, h: 4 },
  ],
  npcs: { obelisk_owen: { x: 7, y: 8, direction: "down" } },
  props: [
    // Pyramid walls: hotel floors leaning in toward the tip, and the lift that climbs them.
    { p: "pyramidTiers", v: { w: 25, floors: 9, gap: 3.4 }, at: [15.5, 2.95] },
    { p: "pyramidTiers", v: { w: 25, floors: 8, taper: false, seed: 5 }, at: [2.95, 14.6], r: 90 }, { p: "pyramidTiers", v: { w: 11, floors: 10, taper: false, seed: 8 }, at: [27.05, 8.4], r: -90 }, { p: "pyramidTiers", v: { w: 10, floors: 10, taper: false, seed: 11 }, at: [27.05, 22.4], r: -90 }, { p: "pyramidTiers", v: { w: 5.4, floors: 8, taper: false, seed: 14 }, at: [27.5, 15.6], y: 3.2, r: -90 },
    { p: "inclinator", at: [20.6, 3.3], v: { run: 5, rise: 9 } },
    { p: "stripWingedSun", at: [15.5, 5.2], y: 4.75, s: 0.95 },
    { p: "pharaohStatue", at: [11.7, 4.7], s: 1.5, solid: [2.5, 2.8] }, { p: "pharaohStatue", at: [19.3, 4.7], s: 1.5, solid: [2.5, 2.8], use: { prompt: "Bow politely", say: ["The pharaoh does not nod back. He is sandstone-effect fibreglass.", "A brass plate: “Please do not climb the king.”"] } },
    { p: "obeliskBar", at: [7.3, 7.4], solid: [4.2, 4.2], use: { npc: "obelisk_owen", prompt: "Order a drink" } },
    ...[[9.7, 10.4], [20.3, 10.4]].map((at, i) => ({ p: "glyphColumn", v: { h: 5.2 }, at, s: 1.12, solid: [1.1, 1.1], ...(i ? { use: { prompt: "Read the column", say: ["Bird, eye, zigzag. A guide says it means “pool closes at eight.”"] } } : {}) })),
    { p: "glyphColumn", v: { h: 5.2 }, at: [4.2, 10.8], s: 1.05, solid: [1.1, 1.1] }, { p: "glyphColumn", v: { h: 5.2 }, at: [25.8, 11.6], s: 1.05, solid: [1.1, 1.1] },
    // The sun comes down on the crossing.
    { p: "stripSunShaft", at: [15, 15], use: { prompt: "Stand in the sun", area: [14, 14, 16, 16], say: ["Warm, golden, exactly on you. For a moment you are the most important person in Nevada.", "The beam runs to space at night. By day it comes back for its change."] } },
    // Lagoon.
    { p: "stripBarge", at: [8.4, 18.9], use: { prompt: "Board the royal barge", area: [4, 17, 13, 21], say: ["The river ride closed years ago. The crew has not been told.", "The cat on the throne looks at you. You find somewhere else to sit.", "You drift four inches. Magnificent."] } },
    { p: "poolPyramid", v: { s: 0.8 }, at: [18, 12.5] }, { p: "lotusReeds", at: [10.9, 11.6] }, { p: "lotusReeds", at: [13.2, 13.2], r: 160 }, { p: "lotusReeds", at: [16.9, 11.5], r: -10 }, { p: "lotusReeds", at: [4.7, 17.6] }, { p: "lotusReeds", at: [12.3, 17.5], r: 20 },
    { p: "stripCroc", at: [12, 12.5], r: 20, use: { prompt: "Wish it happy birthday", area: [10, 11, 14, 14], say: ["The crocodile turns forty today. It would like everyone to come closer for the cake.", "It is wearing sunglasses indoors. You have never respected anyone more."] } },
    { p: "obelisk", v: { h: 2.6, dark: true }, at: [17.2, 17] }, { p: "lotusReeds", at: [19, 17.4], r: 20 }, { p: "stripCroc", at: [18.6, 18.2], r: -50, s: 0.8 },
    ...[[9.4, 13.4], [20.7, 13.2], [13.4, 21.6], [20.6, 19.6]].map(([x, z]) => ({ p: "fireBowl", at: [x, z], solid: [0.8, 0.8] })),
    ...[[13.2, 10], [16.8, 10]].map(([x, z]) => ({ p: "ramSphinx", at: [x, z], r: 0, solid: [0.8, 1.4] })),
    // West: shade, tea and gossip.
    { p: "stripMajlis", at: [5.7, 13.1], s: 0.86, solid: [3.8, 1.9], use: { prompt: "Take mint tea", say: ["Poured from a great height, and only slightly on you.", "Somebody is telling the camel story again. It ends at the valet desk."] } },
    // North-east: the tomb.
    { p: "sarcophagus", at: [22.6, 4.8], solid: [1.2, 0.9], use: { prompt: "Knock twice", say: ["Hollow. Probably.", "Something inside knocks back once. A speaker, surely."] } }, { p: "sarcophagus", at: [24.2, 4.8], solid: [1.2, 0.9] }, { p: "stripAnubis", at: [25.8, 5.2], r: -30, solid: [1, 1] }, { p: "stripMascot", v: { kind: "mummy" }, at: [25.6, 7.8], r: -50, use: { prompt: "Ask the mummy", say: ["“Second sarcophagus on the left. Mind the previous guest.”", "He is on his break. He has been on it since the Middle Kingdom."] } },
    { p: "sofa", v: { w: 3, c: 0xb3463a }, at: [22.8, 9], solid: [3, 0.8], use: { prompt: "Look up", say: ["Thirty floors of doors, all leaning over you. The acoustics are excellent for regret."] } }, { p: "cocktailTable", at: [22.8, 10.4], solid: [0.7, 0.7] },
    { p: "kiosk", v: { c: 0xe2ac4a, title: "INCLINATOR", line: "39 degrees" }, at: [22.6, 13], solid: [0.8, 0.7], use: { prompt: "Ride the inclinator", say: ["It goes up sideways. Your stomach files a complaint at floor nine.", "Room key required. The doors close, politely, in your face."] } },
    // South: gifts on one side, a fallen king on the other. The stall stays well below the door, or its awning hides whoever comes in.
    { p: "souvenirStand", v: { text: "MUMMY'S BOY GIFTS", c: 0x1f4f9a, c2: 0xe8c070 }, at: [23.8, 22.2], solid: [4.1, 2.4], use: { prompt: "Browse the tomb", say: ["Replica ankhs, real prices.", "A snow globe with a pyramid in it. The snow is gold. Of course it is."] } },
    { p: "pharaohCutout", at: [19.2, 22.2], r: -14, solid: [1.5, 0.7], use: { prompt: "Strike a pose", say: ["You look like a king with a parking ticket."] } },
    { p: "stripRuin", at: [7.4, 24.2], r: 6, solid: [3.6, 1.8], use: { prompt: "Read the plaque", say: ["“Look on my works, ye mighty, and tip your dealer.”", "The face is forty feet of history, minus thirty-six."] } },
    { p: "stripSignpost", v: { lines: ["NO CAMELS PAST", "THIS POINT", "(YOU KNOW WHO)"], c: "#7a2a14" }, at: [12, 23.4], solid: [0.7, 0.7] }, { p: "stripHoofprints", v: { l: 7 }, at: [9.6, 22.3], r: 6 }, { p: "stripHoofprints", v: { l: 5 }, at: [22.8, 25.4], r: 12 },
    { p: "sofa", v: { w: 2, c: 0xb3463a }, at: [22.4, 18.3], r: 90, solid: [2, 0.8] }, { p: "cocktailTable", at: [23.8, 18.3], solid: [0.7, 0.7] }, { p: "sofa", v: { w: 2, c: 0xb3463a }, at: [25.2, 18.3], r: -90, solid: [2, 0.8] },
    { p: "plazaRose", v: { title: "HOUSE OF THE SUN", ground: "#0f1430", field: "#1f4f8a", d: 3.6 }, at: [15, 23.6] },
    ...[[25.6, 13.35, 3.4], [4.2, 22.4, 2.4], [25.8, 25.8, 2.2], [4.4, 25.8, 2.2]].flatMap(([x, z, h]) => [{ p: "stripRing", v: { r: 0.8 }, at: [x, z], solid: [1.4, 1.4] }, { p: "stripPalm", v: { h }, at: [x, z] }]),
    ...[[4.2, 15.9, 2.6, 1, 0], [21.8, 6.9, 2.4, 1, 0], [25.9, 9.6, 1.8, 2.4, 9], [4, 23.8, 2, 2.4, 9], [20.6, 24.6, 3, 1.2, 0], [9.6, 21.8, 2.6, 0.8, 0]].map(([x, z, w, d, fall]) => ({ p: "stripDrift", v: { w, d, fall, h: 0.3 }, at: [x, z] })),
    { p: "stripBed", v: { w: 5, d: 1, kind: "desert", glow: false }, at: [9, 26.4], solid: [5, 1] }, { p: "stripBed", v: { w: 5, d: 1, kind: "desert", glow: false }, at: [20, 26.4], solid: [5, 1] },
    { p: "stripLuggage", at: [24.2, 16.2], r: -70, use: { prompt: "Check the luggage", say: ["The tag says “Tomb 62, sea view.” Housekeeping has questions."] } },
  ],
  crowd: [
    guest("Seraphina", { at: [5.9, 9.9], r: 150, theme: "formal", pose: "drink" }), guest("Reginald", { at: [8.7, 9.7], r: 200, theme: "formal", pose: "talk" }), guest("Imelda", { at: [9.9, 8], r: -100, theme: "formal", pose: "drink" }),
    guest("Penelope", { at: [22.3, 9.1], pose: "sit", theme: "formal" }), guest("Quentin", { at: [23.4, 9.1], pose: "sit" }), guest("Tallulah", { at: [22.5, 18.3], r: 90, pose: "sit" }), guest("Ignatius", { at: [25.1, 18.1], r: -90, pose: "sit" }),
    guest("Gwendolyn", { at: [19, 21.5], r: -10, pose: "cheer" }), guest("Monty", { at: [18.3, 23.9], r: 160, pose: "photo", look: { carry: "camera", outfit: "aloha", hat: "sunhat" } }), guest("Clementine", { path: [[4.6, 15.4], [15.4, 15.2], [16.2, 14.2], [21.6, 14.4]], look: { carry: "bag" } }), guest("Farouk", { path: [[15.8, 25], [15.8, 17.4]] }), guest("Celeste", { path: [[14.2, 8.6], [14.2, 13]], look: { carry: "suitcase" } }),
    guest("Theodora", { at: [23.2, 24.1], r: 180 }), guest("Anita", { at: [24.4, 24.2], r: 180, look: { carry: "bag" } }), guest("Ulysses", { at: [4.9, 12.9], r: 40, pose: "sit" }), guest("Yasmin", { at: [6.5, 12.7], pose: "sit", look: { outfit: "robe", color: 0xf2ead8 } }),
    // The guard detail, tourists agape, and a proposal at the end of the gangplank.
    guest("Ramses", { at: [13.6, 5.6], pose: "guard", look: { outfit: "swim", color: 0xd8a23a, skin: 0x9a6440, hat: "pillbox", hatColor: 0xd8a23a } }), guest("Seti", { at: [17.3, 5.6], pose: "guard", look: { outfit: "swim", color: 0xd8a23a, skin: 0x9a6440, hat: "pillbox", hatColor: 0xd8a23a } }),
    guest("Dudley", { at: [17, 14.8], r: -90, pose: "look_up", look: { carry: "camera" } }), guest("Prudence", { at: [17.1, 15.7], r: -100, pose: "look_up" }), guest("Orson", { at: [13.4, 16.1], r: 120, pose: "point" }),
    guest("Percival", { at: [8.2, 21.9], r: 90, pose: "play", look: { outfit: "tux" } }), guest("Marisol", { at: [9.1, 21.9], r: -90, pose: "cheer", look: { outfit: "gown", color: 0xf4efe4 } }), guest("Bram", { path: [[21.3, 20.7], [16.8, 20.7]], look: { outfit: "valet", carry: "tray" } }), guest("Cass", { at: [22.4, 16.4], r: 90, pose: "phone", look: { carry: "suitcase" } }),
    guest("Nile", { at: [18.4, 7.4], r: 160, pose: "photo" }), guest("Bea", { at: [12.2, 7.3], r: 190, pose: "photo", look: { hat: "cap" } }),
  ],
};

const excalibur_courtyard = {
  shut: [[7, 12], [8, 12], [9, 12], [10, 12], [11, 12], [12, 12], [13, 12], [14, 12], [15, 12], [16, 12], [17, 12], [18, 12], [19, 12], [20, 12], [21, 12], [22, 12], [9, 21]],
  theme: {
    base: "strip", wall: "stucco", wallHeight: 2.4, cap: 0xd8cdb6, sconce: null, door: 0xffb860,
    floors: { STAGE: "gravel", LOBBY: "gravel", CARPET: "gravel", SAND: "gravel", PATH: "castleFlags" },
    patches: [{ floor: "sand", x: 6, y: 8, w: 18, h: 5 }, { floor: "castleFlags", x: 10, y: 3, w: 10, h: 5 }, { floor: "castleFlags", x: 8, y: 13, w: 14, h: 10 }],
    key: { color: 0xffc49a, intensity: 1.85 }, ambient: { sky: 0x9ab2c8, ground: 0x7a5242, intensity: 1 }, water: { shallow: 0x2f9ac0, deep: 0x123a6a, basin: 0x2a5a78, coping: 0xcfc4ae },
    cam: { pitch: 28, dist: 16.6, fov: 45, top: -2.4, south: 4, look: 2.4 }, city: true,
  },
  tiles: [{ tile: "WATER", x: 3, y: 3, w: 7, h: 3 }, { tile: "WATER", x: 20, y: 3, w: 7, h: 3 }],
  npcs: { herald_henry: { x: 15, y: 13, direction: "down" } },
  props: [
    { p: "stripGround", v: { road: false, pave: 0x6e4a3a }, at: [15, 15] },
    { p: "stripFireworks", v: { spread: 30 }, at: [15, -22] }, { p: "birdFlock", v: { n: 4, r: 8, h: 8, speed: 0.4 }, at: [15, 1] },
    // Castle: the gate and its crowd of towers, then the curtain wall, white and lit from the ground.
    { p: "castleKeep", at: [15, 2.9] }, { p: "castleGarden", v: { w: 8, d: 3, trees: 4, kerb: false }, at: [1.4, 0.4] }, { p: "castleGarden", v: { w: 8, d: 3, trees: 4, kerb: false }, at: [28.6, 0.4] },
    ...[[5.4, 2.9], [24.6, 2.9]].map((at) => ({ p: "battlement", v: { w: 5 }, at, y: 2.4 })), ...[[5.4, 3.04, 1], [24.6, 3.04, 2]].map(([x, z, seed]) => ({ p: "stripCurtain", v: { w: 4.8, seed }, at: [x, z] })),
    ...[9, 21].flatMap((z) => [{ p: "battlement", v: { w: 11 }, at: [2.9, z], r: 90, y: 2.4 }]), { p: "battlement", v: { w: 10 }, at: [27.1, 8.6], r: -90, y: 2.4 }, { p: "battlement", v: { w: 9 }, at: [27.1, 22], r: -90, y: 2.4 },
    { p: "stripCurtain", v: { w: 12, seed: 3, torches: 3 }, at: [3.04, 9], r: 90 }, { p: "stripCurtain", v: { w: 12, seed: 4, torches: 3 }, at: [3.04, 21], r: 90 }, { p: "stripCurtain", v: { w: 10.6, seed: 5, torches: 3 }, at: [26.96, 8.4], r: -90 }, { p: "stripCurtain", v: { w: 10, seed: 6, torches: 3 }, at: [26.96, 22], r: -90 },
    { p: "castleTurret", v: { r: 1.05, h: 4.2, open: true, stone: true, fins: 9 }, at: [1.6, 2.6] }, { p: "castleTurret", v: { r: 0.95, h: 4.4, roof: 0x1a5cc4 }, at: [28.4, 2.4] },
    { p: "castleTurret", v: { r: 0.8, h: 3.7, roof: 0x1a5cc4 }, at: [1.7, 15] }, { p: "castleTurret", v: { r: 0.62, h: 5, roof: 0xd9a02a, tall: 4 }, at: [0.2, 7.4] }, { p: "castleTurret", v: { r: 0.8, h: 4.2 }, at: [-0.4, 11] },
    { p: "castleTurret", v: { r: 0.62, h: 3.6, roof: 0xd9a02a, tall: 4 }, at: [28.4, 12.6] }, { p: "castleTurret", v: { r: 0.72, h: 3.5 }, at: [28.4, 18.4] }, { p: "castleTurret", v: { r: 0.7, h: 5, roof: 0xc4201c }, at: [29.8, 7.6] },
    // Moats either side of the throne: a dragon in one, an arm in the other.
    { p: "moatDragon", at: [8.4, 4.5], s: 0.98, use: { prompt: "Mind the dragon", area: [3, 3, 10, 6], say: ["It breathes fire on the hour, and also whenever it likes.", "“No refunds for eyebrows,” says the sign.", "He is a vegetarian. The barbecue is for you."] } },
    { p: "stripLake", at: [23.2, 4.5], use: { prompt: "Take the sword", area: [20, 3, 27, 6], say: ["The hand holds on. You are apparently not the king.", "A voice from under the water: “Do you have a claim ticket?”"] } }, { p: "lotusReeds", at: [21, 4.2] }, { p: "lotusReeds", at: [25.7, 4], r: 40 },
    { p: "throneDais", at: [15, 5.1], solid: [5, 3], use: { prompt: "Claim the throne", say: ["You sit. Nobody objects. A small crown is available for eleven dollars.", "“Long may you reign, or until your parking expires.”"] } },
    { p: "armourSuit", at: [11.4, 4], solid: [0.8, 0.7], use: { prompt: "Shake hands", say: ["The gauntlet comes off in yours. You put it back. Nobody saw.", "Size: medieval medium."] } }, { p: "armourSuit", v: { plume: 0x2f5ea8 }, at: [18.6, 4], solid: [0.8, 0.7] },
    { p: "fireBowl", v: { base: 0x4a4048 }, at: [12, 6.6], solid: [0.7, 0.7] }, { p: "fireBowl", v: { base: 0x4a4048 }, at: [18, 6.6], solid: [0.7, 0.7] },
    { p: "joustingLists", at: [15, 10.2], solid: [16, 3.6], use: { prompt: "Watch the joust", say: ["Red rides, Blue rides, both miss. The crowd goes wild anyway.", "House edge on the joust: undisclosed. Horses: excellent."] } },
    ...[[10.4, 7.4, 0], [19.6, 7.4, 1], [6.4, 13.6, 2], [24, 13.2, 2]].map(([x, z, d]) => ({ p: "heraldBanner", v: { h: 4, device: d, c: [0xb3263e, 0x2f5ea8, 0x6b3a8c][d] }, at: [x, z], solid: [0.7, 0.7] })),
    { p: "stripBunting", v: { w: 17 }, at: [15, 7.9], y: 0.5 }, { p: "stripBunting", v: { w: 17, sag: 0.9 }, at: [15, 12.7], y: 0.2 }, { p: "stripFairy", v: { w: 19, y: 4.3, sag: 0.6 }, at: [15, 16.4] },
    // West: the stables, low enough to see over. East: the butts.
    { p: "stripStable", at: [4.1, 10.4], r: 90, solid: [4.6, 1.8], use: { prompt: "Pet the horses", say: ["The brown one is Red’s. The grey one is Blue’s. They get along better than the knights.", "Third stall: “Visiting camel, back in eleven minutes.” The hay is untouched."] } },
    { p: "archeryButt", at: [25.4, 8.4], r: -60, solid: [1, 0.8], use: { prompt: "Loose an arrow", say: ["Thunk. Hay. Technically a hit.", "Bullseye. Nobody was watching. It still counts."] } }, { p: "archeryButt", at: [25.4, 10.6], r: -80, solid: [1, 0.8] }, { p: "hayBales", at: [25.8, 12.4], solid: [1.6, 0.7] },
    { p: "stripedTent", at: [5.8, 18.6], solid: [3.2, 3.2], use: { prompt: "Browse the armoury", say: ["Shields in four colors. None of them stop a parking ticket.", "Foam swords, steel prices."] } }, { p: "stripedTent", v: { c: 0x2f5ea8, goods: "orbs" }, at: [24.4, 18.7], solid: [3.2, 3.2], use: { prompt: "Have your fortune told", say: ["“You will lose something small and find something shiny.” It is a slot token.", "The orb is cloudy. So, she says, is your bankroll."] } },
    { p: "meadBar", at: [12, 20.6], solid: [4.3, 2.6], use: { npc: "mead_maya", prompt: "Order mead" } },
    { p: "ticketBooth", at: [18.6, 18.4], solid: [2.1, 2], use: { prompt: "Enter the joust", encounter: "jumper" } }, { p: "rope", v: { n: 3, c: 0x2f5ea8 }, at: [17.2, 20.4], r: 90, solid: [2.2, 0.4] },
    { p: "stripNotices", at: [21.5, 16.8], solid: [2.1, 0.5], use: { prompt: "Read the notices", say: ["Tonight: Red v Blue. The bookmaker likes the horse.", "“Lost: one camel. Answers to nothing. Last seen in a parking garage.”"] } },
    { p: "feastTable", at: [21.6, 23.4], solid: [3.6, 1.9], use: { prompt: "Inspect the feast", say: ["Six turkey legs, no forks, one very small salad.", "Somebody has left a glass slipper on the bench. It is a size eleven."] } }, { p: "feastTable", at: [6, 23.8], solid: [3.6, 1.9] },
    { p: "oakBarrels", v: { n: 4 }, at: [8.9, 20.8], solid: [1.5, 1.4] }, { p: "wishingWell", at: [4.4, 6.95], solid: [1.7, 1.7], use: { prompt: "Drop a coin", say: ["A long pause, then a slot machine jingle. Nice touch.", "The well thanks you for your contribution to the crown."] } },
    { p: "stripMinstrels", at: [10.6, 24.5], s: 0.92, solid: [3, 2.6], use: { prompt: "Request a song", say: ["“Any requests?” “Yes,” says the drummer, “stop asking.”", "A ballad about a knight, a camel and an unpaid parking ticket. Not a dry eye."] } },
    { p: "pillory", at: [25, 24.6], r: -20, solid: [1.7, 0.9] }, { p: "stripMascot", v: { kind: "wizard" }, at: [20.6, 21], r: -20, use: { prompt: "Ask the wizard", say: ["“Pick a card.” You pick one. “That,” he says, “is a room key. Whose is it?”", "He predicts rain. It is a desert. He has predicted it for eleven years."] } },
    { p: "plazaRose", v: { title: "EXCALIBUR", ground: "#1c1636", field: "#3a2a7a", d: 3 }, at: [15, 24.4] },
    ...[[4.2, 26.2], [25.8, 26.2]].map((at) => ({ p: "fireBowl", v: { h: 0.6, base: 0x4a4048 }, at, solid: [0.7, 0.7] })), { p: "castleGarden", v: { w: 6, d: 0.8, plants: 1.4 }, at: [9.4, 26.5], solid: [6, 0.8] }, { p: "castleGarden", v: { w: 6, d: 1, plants: 1.4 }, at: [20.6, 26.4], solid: [6, 1] },
  ],
  crowd: [
    guest("Yevgeny", { at: [10.6, 12.9], r: 180, pose: "cheer" }), guest("Lucinda", { at: [11.7, 13], r: 170, pose: "photo" }), guest("Dmitri", { at: [18.4, 12.9], r: 180, pose: "cheer" }), guest("Winifred", { at: [19.6, 12.9], r: 190, pose: "clap" }), guest("Hugo", { at: [8.6, 13], r: 175, pose: "cheer", look: { carry: "balloon" } }), guest("Maud", { at: [21.6, 13], r: 190, pose: "point" }), guest("Cedric", { at: [22.6, 13.1], r: 185, look: { carry: "drink" } }), guest("Petra", { at: [9.5, 13.2], r: 180, pose: "look_up" }),
    guest("Nnamdi", { at: [21, 22.6], pose: "sit" }), guest("Rosalind", { at: [22.4, 24.2], r: 180, pose: "sit" }), guest("Bess", { at: [22.5, 22.6], pose: "sit" }), guest("Valentina", { at: [5.6, 23], pose: "sit" }), guest("Hiroshi", { at: [6.6, 24.6], r: 180, pose: "sit" }), guest("Ned", { at: [5.1, 24.6], r: 180, pose: "sit" }),
    guest("Evangeline", { at: [12.6, 22.8], r: 180, pose: "drink" }), guest("Leopold", { path: [[8.6, 15.4], [23, 15.4]], look: { carry: "camera" } }), guest("Imogen", { path: [[14.4, 21.4], [14.4, 25.6]] }), guest("Bartholomew", { at: [18.4, 20.4], r: 180 }), guest("Alma", { at: [18.3, 21.4], r: 180, pose: "phone" }),
    // Guards who may not smile, a band, and a court that turned up overdressed.
    guest("Sir Gawain", { at: [12.9, 7.2], pose: "guard", look: { outfit: "knight", color: 0x2f5ea8, hat: "helm", hatColor: 0x2f5ea8, accent: 0xf0e2c0 } }), guest("Sir Bors", { at: [17.1, 7.2], pose: "guard", look: { outfit: "knight", color: 0x2f5ea8, hat: "helm", hatColor: 0x2f5ea8, accent: 0xf0e2c0 } }),
    guest("Fiddler", { at: [10, 24.4], y: 0.26, pose: "play", look: { outfit: "robe", color: 0x2f7d44, hat: "fedora", hatColor: 0x6b1d34 } }), guest("Piper", { at: [10.8, 24.1], y: 0.26, pose: "play", look: { outfit: "robe", color: 0xb3263e, hat: "fedora", hatColor: 0x1f4f8a } }), guest("Drummer", { at: [11.5, 24.6], y: 0.26, pose: "dance", look: { outfit: "robe", color: 0x6b3a8c, hat: "fedora", hatColor: 0xc9953c } }),
    guest("Guinevere", { at: [16.6, 13.6], r: -130, pose: "wave", look: { outfit: "gown", color: 0x6b3a8c, hair: 0xd8b06a, hairstyle: "long" } }), guest("Mordred", { at: [21.4, 17.8], r: 180, pose: "lean" }), guest("Tibbs", { at: [22.4, 17.8], r: 190, pose: "point" }), guest("Morgana", { at: [23.2, 7.2], r: 180, pose: "photo" }), guest("Kay", { at: [7.2, 7], r: 180, pose: "cheer" }), guest("Elaine", { at: [8.4, 7.1], r: 190, pose: "look_up" }),
    guest("Groom", { at: [6.4, 9], r: -90, look: { outfit: "biker", carry: "towel" } }),
  ],
};

const bay = (kind, c, x, z, r, more = {}, v = {}) => ({ p: "car", v: { kind, c, lamps: false, ...v }, at: [x, z], r, solid: [1.9, 4.2], ...more });
const valet_garage = {
  shut: [[26, 9], [26, 11], [3, 17], [3, 18], [5, 19], [11, 20], [8, 21], [10, 21], [18, 21], [19, 21], [10, 22], [11, 22], [3, 23], [4, 23], [10, 24], [11, 24], [5, 25]],
  theme: {
    base: "service", wallHeight: 3, floors: { ROAD: "drivePavers", SAND: "drivePavers", PATH: "drivePavers", LOBBY: "lobbyMarble" }, patches: [{ floor: "onyxRunner", x: 12, y: 22, w: 6, h: 6 }], trim: 0xff3aa0, sconce: null, door: 0xffc24a,
    ambient: { sky: 0xa4b4d4, ground: 0x4a3838, intensity: 0.8 }, key: { color: 0xc8d4ff, intensity: 0.95 }, air: [{ kind: "mist", n: 14, color: 0x8a9aff, alpha: 0.05 }], cam: { pitch: 28, dist: 15.5, fov: 45, top: -2, look: 2.8 }, outdoor: true, tall: 0, city: true,
  },
  props: [
    // North row: the collection, either side of the valet desk, before a parapet with the open valley over it.
    { p: "parkingBays", v: { n: 3, from: 1, row: "A", c: "58,20,96" }, at: [6.2, 4.6] }, { p: "parkingBays", v: { n: 3, from: 4, row: "A", c: "14,64,110" }, at: [23.8, 4.6] },
    bay("sport", 0xf2c21c, 3.6, 4.6, 0, { use: { prompt: "Admire the wedge", say: ["Bright yellow, forty inches tall, and parked across two feelings.", "The odometer says 212 miles. All of them valet."] } }, { glow: 0xffb43a }), bay("sport", 0x2f6ae0, 6.2, 4.6, 0, {}, { glow: 0x3ad8ff, lamps: true, beams: true }), bay("cabrio", 0xf25c8a, 8.8, 4.6, 0, {}, { empty: true }),
    bay("suv", 0x1a1c26, 21.2, 4.5, 0), bay("sport", 0xd21a2e, 23.8, 4.6, 0, { use: { prompt: "Listen to the red one", say: ["It is ticking as it cools. It was “just moved”. From Arizona.", "The passenger seat holds one hoof-shaped dent."] } }, { glow: 0xff3aa0, lamps: true, beams: true }), bay("sport", 0x2fa87a, 26.4, 4.6, 0, {}, { glow: 0x5affb0 }),
    { p: "stripExhaust", at: [24.2, 2.6] }, { p: "stripExhaust", at: [7.6, 7.3] },
    { p: "stripNeon", at: [15.5, 1.7], y: 3.7 }, { p: "stripLevel", at: [6.2, 2.2], y: 1.2, s: 0.95 }, { p: "stripLevel", v: { text: "ROW A", c: "#3ad8ff", c2: "#ff3aa0" }, at: [23.8, 2.2], y: 1.2, s: 0.95 },
    ...[[6.2, 2.2, 0, 7.6, 0xff3aa0], [23.8, 2.2, 0, 7.6, 0x3ad8ff], [2.2, 14, 90, 22, 0x8a6aff], [27.8, 8, -90, 10, 0x3ad8ff], [27.8, 22.5, -90, 9, 0xff3aa0]].map(([x, z, r, w, c]) => ({ p: "stripLed", v: { w, c }, at: [x, z], r })),
    { p: "valetDesk", at: [15.6, 5.4], solid: [4.4, 2.6], use: { npc: "valet_vic", prompt: "Ask the valet" } },
    { p: "stripDriveCabinet", at: [12.5, 6.9], solid: [1.1, 1.6], use: { prompt: "Play Strip Drive", encounter: "vegas_strip_drive" } },
    { p: "stripCarpet", v: { w: 4, l: 2.4 }, at: [15.6, 8.4] },
    { p: "rope", v: { n: 2 }, at: [13.8, 9.2], r: 90 }, { p: "rope", v: { n: 2 }, at: [18.2, 9.2], r: 90 },
    // Centre stage.
    { p: "stripTurntable", at: [15, 14.4], solid: [4.2, 4.4], use: { prompt: "Win this car", say: ["You spin the wheel on the form. It lands on “photograph”.", "Gold paint, gold keys, no engine. Nobody has ever read that far down.", "It has gone round eleven thousand times and still arrived nowhere."] } },
    // West: the car wash, then Row F.
    { p: "stripCarWash", at: [6, 11.2], solid: [7, 2.9], use: { prompt: "Watch the wash", say: ["The limo goes in dirty and comes out with secrets.", "Deluxe wash: foam, wax, and somebody hums at it."] } },
    { p: "car", v: { kind: "limo", c: 0x15131c }, at: [6, 11.2], r: 90, use: { prompt: "Peek in the limo", area: [3, 12, 9, 13], say: ["Crushed velvet, a disco ball, half a wedding.", "Tinted. You see yourself, slightly richer."] } },
    { p: "parkingBays", v: { n: 3, from: 1, row: "F", c: "96,52,14" }, at: [4.6, 18], r: 90 }, { p: "parkingBays", v: { n: 2, from: 1, row: "B", c: "110,18,66" }, at: [25.4, 21.4], r: -90 },
    { p: "rowFCoupe", at: [4.8, 20.6], r: 90, solid: [1.8, 4.2], use: { npc: "row_f_coupe", prompt: "Inspect the coupe" } },
    { p: "stripCamelBay", at: [4.8, 18], r: 90, use: { prompt: "Read the bay", area: [3, 17, 6, 19], say: ["“Reserved: Camel.” Fresh hay, a full bucket, no camel. The valet went pale when you asked.", "Hoofprints lead to the ramp. The barrier arm has been chewed."] } }, { p: "stripHoofprints", v: { l: 8 }, at: [11, 18.2], r: 4 },
    bay("coupe", 0x2f8a7a, 4.7, 15.4, 90),
    bay("suv", 0x6b1d34, 25.4, 20.2, -90), { p: "car", v: { kind: "taxi", c: 0xf2b51d }, at: [25.4, 22.7], r: -90, solid: [1.9, 4.2], use: { prompt: "Ask about the meter", say: ["The driver is asleep. The meter is not.", "It has reached four figures. He is dreaming about a boat."] } },
    { p: "golfCart", at: [4.6, 24.6], r: 60, solid: [1.4, 2], use: { prompt: "Try the golf cart", say: ["Click. Click. It dreams of the eighteenth hole.", "Top speed: eventually."] } },
    // Over the parapet: the garden between the garage and the dark glass tower, its walls and palms lit from the ground.
    { p: "stripGround", v: { road: false, pave: 0x3a2a22 }, at: [15, 15] }, ...[[4.4, 0], [15, 0], [25.6, 0]].map(([x]) => ({ p: "gardenWall", v: { w: 10, h: 3.4, plants: false }, at: [x, -2.4] })), ...[5, 15.4, 25.8].map((z) => ({ p: "gardenWall", v: { w: 9.8, h: 3.4, plants: false, amber: true }, at: [32.6, z], r: -90 })),
    ...palms([[3, -0.6], [11, -0.8], [27, -0.6], [30.2, 3.4], [30, 12]], 5.6), ...palms([[19.4, -0.8]], 5.8, { rope: true }), ...palms([[7, -1], [23.4, -1], [30.6, 7.6], [30.2, 18]], 6.8, FAN),
    ...[[1, -1], [5.2, -1.2], [13.2, -1.2], [17.4, -1.2], [25.2, -1.2], [29.2, 0.4], [31.2, 5.6], [31.2, 9.8], [31.2, 14.4], [31, 16.2]].map((at) => ({ p: "cypress", v: { h: 4.6 }, at })),
    // Structure and light.
    ...[["A", 10.4, 4.2], ["B", 19.6, 4.2], ["C", 10.4, 14.4], ["D", 19.6, 14.4], ["E", 8.8, 18.9], ["F", 21.2, 18.9]].map(([text, x, z]) => ({ p: "garagePillar", v: { text }, at: [x, z], solid: [0.8, 0.8] })),
    ...[[2.6, 18, 0xffb43a], [27.4, 10, 0x9fe0ff], [27.4, 21.4, 0xff9ad8]].map(([x, z, c]) => ({ p: "tubeLight", v: { w: 3, c }, at: [x, z], r: 90, y: 2.1 })),
    { p: "garagePipes", v: { w: 22 }, at: [2.5, 15], r: 90, y: 2.2 },
    { p: "laneArrow", v: { text: "EXIT" }, at: [17.9, 17.4], r: 90 }, { p: "laneArrow", v: { text: "ROW F" }, at: [11.4, 16.2], r: -90 }, { p: "laneArrow", v: { text: "SLOW" }, at: [21.1, 22.2] },
    { p: "stripSkids", v: { kind: "ess", w: 9, d: 4 }, at: [20, 10.8], r: 8 }, { p: "stripSkids", v: { kind: "donut", w: 4.6, d: 4.6 }, at: [12.4, 18.1], s: 0.84 },
    // Ramp to the Strip.
    { p: "rampGate", at: [23.4, 13], r: -90, solid: [0.6, 0.6], use: { prompt: "Take a ticket", say: ["Lost ticket pays the daily maximum. So does the found one.", "The arm lifts. The arm always lifts, eventually."] } },
    { p: "stripSignpost", v: { lines: ["STRIP →"] }, at: [22, 12.6], solid: [0.7, 0.7] }, { p: "garageClutter", at: [24.6, 17.8], solid: [0.9, 0.8] },
    { p: "garageClutter", v: { kind: "charger" }, at: [26.9, 8.8], r: -90, solid: [0.6, 0.6] }, bay("coupe", 0x4ab0d8, 24.4, 10.4, -90),
    // Elevator lobby.
    { p: "planter", v: { kind: "palm" }, at: [11, 21], solid: [0.8, 0.8] }, { p: "planter", v: { kind: "palm" }, at: [19, 21], solid: [0.8, 0.8] },
    { p: "sofa", v: { w: 2, c: 0xb3264e }, at: [11, 23.6], r: 90, solid: [2, 0.8], use: { prompt: "Wait for the car", say: ["Eleven minutes. It is always eleven minutes.", "Somewhere above, your car is being driven better than you drive it."] } }, { p: "cocktailTable", at: [12.4, 23.6], solid: [0.7, 0.7] },
    { p: "stripLuggage", at: [18.6, 23.4], r: 70, solid: [1.6, 0.9], use: { prompt: "Check the tags", say: ["One case, three airlines, no owner."] } }, { p: "kiosk", v: { c: 0xf2b51d, title: "PAY HERE", line: "Validate" }, at: [18.9, 25.2], r: -30, solid: [0.8, 0.7], use: { prompt: "Pay for parking", say: ["Self-parking: the only sure loss in the building.", "Validated. For once, the house feels generous."] } },
    { p: "stripGate", v: { w: 3.4, c: 0x9a8a80 }, at: [15.5, 26.6] }, { p: "stripSignpost", v: { lines: ["ELEVATORS ↓"], c: "#7a4a08" }, at: [12.6, 25.6], solid: [0.7, 0.7] }, { p: "stripRelic", v: { kind: "arrow" }, at: [21.8, 25.6], s: 0.55, r: -12, solid: [1, 0.6] },
    { p: "garageClutter", v: { kind: "tyres" }, at: [9.4, 24.8], solid: [1.2, 0.7] }, { p: "garageClutter", v: { kind: "tools" }, at: [8.8, 21], r: 90, solid: [1, 0.5], use: { prompt: "Borrow a wrench", say: ["Put that back. It is load-bearing."] } },
  ],
  crowd: [
    // Three in the pink convertible, which has not moved since they got in.
    guest("Peaches", { at: [8.44, 4.3], y: 0.55, pose: "sit", look: { outfit: "cocktail" } }), guest("Duke", { at: [9.16, 4.3], y: 0.55, pose: "sit", look: { outfit: "aloha", hat: "cap" } }), guest("Trixie", { at: [8.8, 3.4], y: 0.5, pose: "cheer", look: { outfit: "aloha" } }),
    guest("Xiomara", { at: [11.1, 23.4], r: 90, pose: "sit" }), guest("Konstantin", { at: [16.6, 10.4], r: 180, pose: "phone" }), guest("Marguerite", { path: [[18.6, 19.4], [18.6, 11], [21, 10.4], [18.6, 11]] }), guest("Octavius", { path: [[20.2, 18.2], [9.9, 18.2]], look: { carry: "suitcase" } }),
    guest("Zelda", { at: [17.4, 23], r: 70 }), guest("Jamal", { at: [6.6, 24.6], r: -100, pose: "cheer" }), guest("Esperanza", { path: [[22, 17.4], [22, 23.4]] }),
    guest("Dash", { path: [[11.8, 9.6], [11.8, 19.6]], look: { outfit: "valet", hat: "cap", hatColor: 0xb3263e } }), guest("Flash", { path: [[18.4, 9.8], [26, 7.8]], look: { outfit: "valet", hat: "cap", hatColor: 0xb3263e } }), guest("Milo", { at: [10.1, 12.6], r: -110, pose: "sweep", look: { outfit: "hoodie", carry: "towel" } }), guest("Suds", { at: [9.9, 9.6], r: -100, pose: "wave", look: { outfit: "polo", color: 0xf25c8a, carry: "towel" } }),
    guest("Vivienne", { at: [13.2, 17.5], r: 150, pose: "wave", look: { outfit: "gown", color: 0xd8a23a } }), guest("Bobby", { at: [16.4, 17.5], r: 190, pose: "photo" }), guest("Carla", { at: [17.3, 17.2], r: 200, pose: "point" }), guest("Tycoon", { at: [5, 7.7], r: 170, pose: "point", look: { outfit: "suit", hat: "fedora", carry: "drink" } }), guest("Ruby", { at: [23, 7.8], r: 170, pose: "photo", look: { outfit: "cocktail" } }), guest("Clive", { at: [7.5, 17.8], r: -90, pose: "talk", look: { outfit: "suit" } }), guest("Mona", { at: [7.5, 18.8], r: -80, pose: "phone" }),
  ],
};

export const STRIP_ROOMS = { strip_sidewalk, strip_luxor, strip_excalibur, luxor_atrium, excalibur_courtyard, valet_garage };
