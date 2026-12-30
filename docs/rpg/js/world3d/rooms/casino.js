/** Casino wing: the gaming floors, the sports book, the high-limit rooms and back of house. */
const KINDS = ["sevens", "reef", "fortune", "neon", "diamond", "tiki"];
const TITLES = { sevens: "Lucky 7s", reef: "Shark Reef", fortune: "Fortune", neon: "Neon Nights", diamond: "Diamonds", tiki: "Tiki Gold" };

const slot = (kind, at, r, encounter = "slots") => (
  { p: "slot", v: { kind }, at, r, solid: [1, 0.9], use: { prompt: `Play ${TITLES[kind]}`, encounter } }
);

/** A run of machines along X (`r` 0/180) or Z (`r` ±90), one per tile. */
export function slotRow(x, z, n, r, { offset = 0, encounter = "slots" } = {}) {
  const alongX = Math.round(r / 90) % 2 === 0;
  return Array.from({ length: n }, (_, i) => (
    slot(KINDS[(i + offset) % KINDS.length], alongX ? [x + i + 0.5, z] : [x, z + i + 0.5], r, encounter)
  ));
}

/** Two rows back to back under a lit crown. */
const slotIsland = (x, z, n, text, { offset = 0, c = 0xffb04a, bg = ["#6a1424", "#2a0612"] } = {}) => [
  ...slotRow(x, z - 0.43, n, 180, { offset }), ...slotRow(x, z + 0.43, n, 0, { offset: offset + 2 }),
  { p: "slotCrown", v: { w: n, text, c, bg }, at: [x + n / 2, z] },
];

/** Six machines in a ring round a jackpot tower. The tower carries the footprint. */
const slotCarousel = (x, z, tower, offset = 0) => [
  { p: "jackpotTower", v: tower, at: [x, z], solid: [3, 3] },
  ...Array.from({ length: 6 }, (_, i) => {
    const r = i * 60; const a = (r * Math.PI) / 180;
    const { solid, ...machine } = slot(KINDS[(i + offset) % KINDS.length], [x + Math.sin(a) * 1.22, z + Math.cos(a) * 1.22], r);
    return machine;
  }),
];

const palm = (x, z, s = 1) => ({ p: "planter", v: { kind: "palm" }, at: [x, z], s, solid: [0.8, 0.8] });
const blooms = (x, z) => ({ p: "planter", v: { kind: "flowers" }, at: [x, z], solid: [0.8, 0.8] });
const divider = (x, z, w = 3, r = 0) => ({ p: "casinoDivider", v: { w }, at: [x, z], r, solid: [w, 0.6] });
const rug = (x, z, w, d, c, c2, art = "medallion") => ({ p: "casinoRug", v: { w, d, c, c2, art }, at: [x, z] });
/** Dark duckboard behind a counter; its footprint keeps guests on their own side. */
const staffOnly = (x, z, w, d) => ({ ...rug(x, z, w, d, 0x1c1a20, 0, "mat"), solid: [w, d] });
const cocktail = (x, z) => ({ p: "cocktailTable", at: [x, z], solid: [0.7, 0.7] });
const sofa = (x, z, r, w = 2, c = 0x6b1d34) => ({ p: "sofa", v: { w, c }, at: [x, z], r, solid: [w, 0.8] });
const DEALER = { outfit: "dealer", accent: 0xe2ac4a };
/** Something worth walking up to: a prompt, who speaks, and a line per visit. */
const look = (prompt, speaker, ...say) => ({ prompt, speaker, say });
const beam = (x, z, r = 1.5, c = 0xffd9a0, a = 0.09) => ({ p: "downlight", v: { c, h: 3.75, r, a, can: false }, at: [x, z] });
const eye = (x, z, r = 0) => ({ p: "csEye", at: [x, z], r });
const litter = (x, z, w, d, kind, n = 40) => ({ p: "csLitter", v: { w, d, n, kind }, at: [x, z] });
const chaser = (x, z, len, r, c) => ({ p: "csChaser", v: { len, c }, at: [x, z], r });
/** Server on a round, tray up. */
const server = (color, path) => ({ path, pose: "tray", look: { outfit: "cocktail", color, carry: "tray" } });

const main_resort = {
  theme: {
    base: "casino", floors: { LOBBY: "blackMarble" }, patches: [{ x: 3, y: 20, w: 10, h: 7, floor: "parquet" }],
    key: { intensity: 1.45 }, ambient: { sky: 0xf0cfd8, ground: 0x5a2430, intensity: 0.72 }, pools: { strength: 0.7, every: 5 },
    air: ["dust", { kind: "glitter", n: 60 }], haze: { amount: 0.2, near: 16, far: 34, color: 0x3a1410 },
  },
  noSconce: [[2, 10, 2, 2], [18, 27, 2, 2]],
  npcs: {
    cashier_carmen: { x: 5, y: 2, direction: "down" },
    high_limit_host: { x: 12, y: 4, direction: "down" },
    security_sam: { x: 18, y: 4, direction: "down", schedule: { dawn: { x: 13, y: 7 }, midday: { x: 20, y: 19 }, dusk: { x: 18, y: 4 }, late: { x: 9, y: 19 } } },
    shop_clerk: { x: 10, y: 21, direction: "down" },
    spinster_sal: { x: 25, y: 12, direction: "left", schedule: null },
  },
  props: [
    // The pit: a lily pond underfoot, a gilded lotus overhead and a lantern dragon doing laps outside it.
    rug(15.5, 12.5, 12.8, 8.8, 0x0c3f48, 0xe2ac4a, "lotus"),
    { p: "csLotusCanopy", at: [15.5, 12.3] }, { p: "csLanternDragon", at: [15.5, 13.4] },
    ...[[9.4, 8.6], [21.6, 8.6], [9.4, 16.4], [21.6, 16.4]].map(([x, z]) => ({ p: "casinoColumn", v: { h: 3.3, c: 0x5a1426 }, at: [x, z], solid: [0.7, 0.7] })),
    beam(15.5, 12.9), beam(11.5, 16.1, 1.7), beam(19.4, 16.1, 1.8), beam(11.4, 12, 1.9), beam(19.5, 12.1),
    // North wall: cage, high-limit gate, machines, and the meters above them.
    { p: "cashierCage", v: { w: 7 }, at: [5.6, 3], solid: [7.2, 2], use: { npc: "cashier_carmen", prompt: "Cash out" } },
    { p: "csMarquee", v: { w: 5, h: 1, y: 3.95, text: "MEGA JACKPOT", sub: "$1,284,650" }, at: [5.6, 2.02] },
    { p: "csMarquee", v: { w: 5, h: 1, y: 3.95, text: "FORTUNE FAVOURS", sub: "THE HOUSE, HISTORICALLY", c: 0xff7a5a }, at: [23, 2.02] },
    { p: "csBanner", v: { h: 1.7, y: 4.9 }, at: [10.2, 2] }, { p: "csBanner", v: { h: 1.7, y: 4.9 }, at: [13.4, 2] }, { p: "csBanner", v: { h: 1.7, y: 4.9 }, at: [18.2, 2] },
    { p: "velvetDrape", v: { w: 1.1, tie: -1 }, at: [10.2, 2.05] }, { p: "velvetDrape", v: { w: 1.1, tie: 1 }, at: [13.4, 2.05] },
    { p: "casinoPainting", v: { art: "sunset", w: 1.5, h: 1 }, at: [11.8, 2], use: look("Admire the view", "The painting", "A sunset over a beach. The beach is through the south floor and costs less.", "The palm tree has a brass tag: FIXTURE.") },
    { p: "velvetDrape", v: { w: 0.55 }, at: [14.22, 1.95] }, { p: "velvetDrape", v: { w: 0.55 }, at: [16.78, 1.95] },
    { p: "guardianLion", at: [13.1, 3], solid: [0.9, 0.9] }, { p: "guardianLion", at: [17.9, 3], solid: [0.9, 0.9] },
    rug(15.5, 4.6, 2, 4.4, 0x6b1430, 0xd9a24c, "runner"), rug(15.5, 22.8, 2.3, 7.6, 0x0c3f48, 0xe2ac4a, "runner"),
    { p: "rope", v: { n: 3 }, at: [13.6, 5], r: 90, solid: [2, 0.5] }, { p: "rope", v: { n: 3 }, at: [17.4, 5], r: 90, solid: [2, 0.5] },
    eye(9.55, 2), eye(18.95, 2), eye(2, 12, 90), eye(28, 15.4, -90),
    rug(5.6, 5.1, 7, 1.7, 0x3a0f22, 0xc8923e, "deco"), rug(23, 4.5, 6.4, 2.2, 0x3a0f22, 0xc8923e, "deco"),
    ...slotRow(19.5, 2.5, 7, 0, { offset: 1 }),
    { p: "slotCrown", v: { w: 7, text: "Fortune Row", c: 0xffb04a, bg: ["#6a1424", "#2a0612"] }, at: [23, 2.16] },
    { p: "csChangeCart", at: [3, 6.4], r: 38, solid: [1.3, 1], use: look("Break a twenty", "The change cart", "Twenty in, nineteen and a shrug out.", "The cups are free. That is how they get you.", "A note taped inside: 'JOE - still short $4.25.'") },
    // West: jackpot carousel and wall machines either side of the sports book door.
    rug(4.6, 9.5, 5.4, 5.2, 0x14303a, 0xd9a24c, "deco"),
    ...slotCarousel(4.6, 9.4, { c: 0xffc24a }),
    { p: "casinoPainting", v: { art: "ace", w: 2, h: 1.1 }, at: [2, 8.6], r: 90 },
    ...slotRow(2.5, 17.05, 4, 90, { offset: 3 }), palm(2.7, 13),
    // Two stools that are taken: nobody walks through whoever plays there.
    staffOnly(6.5, 10.5, 1, 1), staffOnly(3.5, 18.5, 1, 1),
    // East.
    ...slotRow(27.5, 5.4, 7, -90, { offset: 1 }), ...slotRow(27.5, 17, 4, -90, { offset: 4 }),
    rug(23.9, 9.9, 3, 5.6, 0x14402a, 0xd9a24c, "deco"),
    ...slotIsland(23.2, 9.6, 2, "Tiki Gold", { offset: 5, c: 0x8af070, bg: ["#1f6a34", "#062a14"] }),
    // Table pit: dealers stand north of their tables.
    divider(10.6, 7.5), divider(20.4, 7.5), divider(10.6, 17.5), divider(20.4, 17.5),
    { p: "slotCrown", v: { w: 3, text: "Table Games", c: 0xff6a4a }, at: [10.6, 7.42] },
    { p: "slotCrown", v: { w: 3, text: "Table Games", c: 0xff6a4a }, at: [20.4, 7.42] },
    { p: "pitPodium", at: [15.5, 9.3], solid: [1.2, 0.7], use: look("Pit rules", "Pit rules", "Blackjack pays 3 to 2. Advice pays nothing.", "Tonight's limits: $25 to whatever you told yourself in the car.", "Phones off the rail. Elbows optional.", "Do not feed the dragon. It is on a wire and it is unionised.") },
    { p: "blackjackTable", v: { felt: "teal" }, at: [15.5, 12.75], solid: [2.6, 1.4], use: { npc: "pit_blackjack", prompt: "Play blackjack" } },
    { p: "pokerTable", at: [11.5, 16.05], solid: [3, 1.6], use: { npc: "pit_holdem", prompt: "Sit in" } },
    { p: "rouletteTable", at: [19.4, 16.05], solid: [3.4, 1.6], use: { npc: "pit_roulette", prompt: "Play roulette" } },
    { p: "crapsTable", at: [11.4, 11.95], solid: [3.6, 1.6], use: { npc: "stickman_stan", prompt: "Shoot craps" } },
    { p: "blackjackTable", v: { felt: "wine" }, at: [19.5, 11.95], solid: [2.6, 1.4], use: { prompt: "Play blackjack", encounter: "blackjack" } },
    { p: "goldenDice", at: [15.4, 16.2], solid: [1.8, 1.8], use: { prompt: "Rub the dice", say: ["Cold. Heavy. Eleven, if you count the way tourists count.", "A plaque reads: DO NOT RUB THE DICE.", "Worn smooth by ten thousand people who then lost."] } },
    // Lobby side: Betty's, the winner nobody can find, guest services, the car.
    { p: "bettyDiner", at: [3.02, 23.5], solid: [1.9, 5] },
    { p: "csWinner", at: [7.2, 20.6], solid: [3, 1.6], use: look("Read the cheque", "The big cheque", "Pay JOE, $4.25. The machine downstairs finally settled.", "The winner must be present. The winner is mopping.", "Rehearsal photos are being taken with a cardboard Joe. He looks well.") },
    litter(7.2, 22.2, 3.4, 1.4, "confetti", 70),
    { p: "casinoDesk", v: { w: 2.6, title: "GUEST SERVICES" }, at: [10.5, 22.6], solid: [3.2, 0.8], use: { npc: "shop_clerk", prompt: "Guest services" } },
    rug(9.2, 25.4, 5, 2.6, 0x17404a, 0xd9a24c), sofa(9.2, 24.6, 0, 2.6, 0x1f6a70), sofa(7.1, 25.7, 90, 1, 0x1f6a70), sofa(11.3, 25.7, -90, 1, 0x1f6a70), cocktail(9.2, 25.8),
    { p: "prizeCar", at: [21.6, 23], solid: [4.2, 4.2], use: { prompt: "Enter the draw", say: ["You fill in a slip. The box is already full of slips.", "Winner must be present, solvent and over 21.", "It has been turning since 1999. Nobody has the keys."] } },
    ...[-1.7, 1.7].map((d) => beam(21.6 + d, 23.4, 1.2, 0xfff0d8, 0.1)),
    { p: "kiosk", at: [27.4, 22.4], r: -90, solid: [0.8, 0.7], use: { prompt: "Check rewards", encounter: "stats" } },
    { p: "kiosk", v: { title: "CASH", line: "Fee: yes", c: 0x3f9a5a }, at: [27.4, 23.8], r: -90, solid: [0.8, 0.7], use: { prompt: "Use the ATM", say: ["Fee: $9.99. The machine calls it a convenience.", "It asks whether you would like a receipt or plausible deniability."] } },
    palm(12.9, 20.7), palm(18.1, 20.7), blooms(12.9, 26.3), blooms(18.1, 26.3), palm(26.9, 26.3),
    { p: "rope", v: { n: 4 }, at: [21.6, 20.5] }, divider(21.6, 26.4, 4),
  ],
  signs: [
    { text: "High Limit", at: [15.5, 3.2, 2.45], h: 0.56, tilt: -12, style: "caps", back: 0x5a1228 },
    { text: "Sports Book", at: [2.1, 2.3, 12.6], r: 90, h: 0.5, style: "caps" },
    { text: "Casino South", at: [27.9, 2.4, 13.4], r: -90, h: 0.46, style: "caps" },
  ],
  crowd: [
    { at: [19.5, 10.85], pose: "deal", look: { ...DEALER, color: 0x6b1d34 } }, { at: [9.95, 11], pose: "deal", look: { ...DEALER, color: 0x17606a } },
    // Craps is having a night.
    { at: [10.2, 13.2], r: 180, pose: "cheer" }, { at: [11.1, 13.25], r: 180, pose: "cheer" }, { at: [12, 13.2], r: 175, pose: "clap" }, { at: [12.9, 13.3], r: 195, pose: "drink" }, { at: [9.1, 12.4], r: 100, pose: "cheer" },
    { at: [14.3, 14], r: 160, pose: "sit" }, { at: [16.7, 14], r: 200, pose: "sit" }, { at: [20.03, 13.1], r: -170, pose: "sit" }, { at: [18.97, 13.1], r: 170, pose: "sit" },
    { at: [19.2, 17.12], r: 180, pose: "sit" }, { at: [20.6, 17.05], r: 190, pose: "lean" }, { at: [10.7, 17.12], r: 170, pose: "sit" }, { at: [12.4, 17.12], r: 190, pose: "sit" },
    { at: [22, 3.3], r: 180, pose: "sit" }, { at: [25, 3.3], r: 180, pose: "sit" }, { at: [26.75, 8.9], r: 90, pose: "sit" }, { at: [6.35, 10.41], r: 240, pose: "sit" }, { at: [3.3, 18.55], r: -90, pose: "sit" },
    // Winner's corner: a host, a photographer, and well-wishers.
    { at: [8.9, 21.2], r: -20, pose: "wave", look: { outfit: "showgirl", color: 0xe2ac4a } }, { at: [6.1, 20.8], r: 10, pose: "clap", look: { outfit: "tux" } }, { at: [6.6, 23.2], r: 170, pose: "photo", look: { outfit: "polo", color: 0x2c2434, carry: "camera" } }, { at: [8, 23], r: 190, pose: "clap" }, { at: [5.5, 22.8], r: 150, pose: "cheer" },
    { at: [8.7, 24.75], pose: "sit", y: 0.1 }, { at: [9.8, 24.75], pose: "sit", y: 0.1, look: { carry: "phone" } }, { at: [19, 26.1], r: 160, pose: "photo" }, { at: [24.4, 25.3], r: 215, pose: "point" }, { at: [25.2, 24.7], r: 235, pose: "talk" },
    { at: [9.2, 4.8], r: 180, pose: "talk" }, { at: [4, 4.9], r: 180, pose: "idle" },
    { path: [[7.4, 18.6], [22.6, 18.6], [22.4, 6.6], [13, 6.4], [11.6, 5.6], [7.6, 6.4]] }, { path: [[14.6, 26], [14.6, 19.4]] }, { path: [[25.9, 19.4], [26, 25], [24.4, 27.3], [17.8, 27.3], [17, 25.8], [17, 19.4], [20.8, 18.6]] },
    server(0xb3263e, [[8, 18.4], [8, 7.2], [11.7, 5.6], [13, 6.4], [22.4, 6.6], [22.6, 18.2]]), server(0x17606a, [[16.6, 25.6], [16.6, 19], [25.4, 18.5], [24.8, 13.6], [25.4, 18.4], [18.8, 18.8], [17.4, 20]]),
  ],
};

/** Neon arch over an aisle: the hoop floats, the posts take up floor. */
const neonArch = (x, z, w, text) => [
  { p: "csNeonArch", v: { w, text }, at: [x, z] },
  { p: "csNeonPost", at: [x - w / 2, z], solid: [0.6, 0.6] }, { p: "csNeonPost", at: [x + w / 2, z], solid: [0.6, 0.6] },
];
const neon = (kind, x, z, y = 3, s = 1, r = 0) => ({ p: "csNeon", v: { kind, y, s }, at: [x, z], r });
const CORAL = 0xff7a62; const AQUA = 0x2fe0d8;

const casino_floor_south = {
  theme: {
    base: "club", wall: "nightclub", cove: 0x2fe0d8, sconce: null, door: 0x7af0e8, trim: 0x2f9c98,
    floors: { CARPET: "reefStone", FELT: "blackMarble", TRIM: "blackMarble", PATH: "blackMarble", LOBBY: "reefStone" },
    key: { color: 0xffd0c0, intensity: 1.05 }, ambient: { sky: 0x8ad8f0, ground: 0x5a2434, intensity: 0.8 }, pools: { strength: 0.5, every: 5 },
    air: ["dust", { kind: "glitter", n: 50, color: 0x9af4ec }], haze: { amount: 0.24, near: 15, far: 34, color: 0x0c2c38 }, grade: { sat: 1.18, shadow: 0x04101a, light: 0xfff4ee },
  },
  npcs: {
    pavilion_paula: { x: 21, y: 4, direction: "down" },
    arena_alex: { x: 9, y: 3, direction: "down" },
    slot_tech_tessa: { x: 7, y: 12, direction: "right" },
    cocktail_cora: { x: 15, y: 23, direction: "down", schedule: null },
  },
  props: [
    // The middle of it: the progressive wheel, under two neon arches and inside a ring of running lights.
    rug(15.5, 14, 11.8, 8.8, AQUA, CORAL, "arcade"),
    { p: "csMegaWheel", at: [15.5, 13.6], solid: [2.8, 1.2], use: look("Watch the wheel", "The progressive wheel", "It goes up while you watch. That is all it does.", "It slows, considers JACKPOT, and settles one wedge along. Every time.", "Last hit: a Tuesday. Nobody remembers which.") },
    ...neonArch(15.5, 8.9, 5, "South Seas"), ...neonArch(15.5, 19.4, 5, "To the beach"),
    chaser(13.8, 6.6, 4, 90, CORAL), chaser(17.2, 6.6, 4, 90, CORAL), chaser(15.5, 9.45, 11.6, 0, AQUA), chaser(15.5, 18.55, 11.6, 180, AQUA), chaser(9.45, 14, 9, 90, AQUA), chaser(21.55, 14, 9, -90, AQUA),
    // North-east: the derby under its tote board.
    { p: "casinoLed", v: { w: 5.4, h: 1.7, y: 1.75, art: "tote", c: 0x7af0a0 }, at: [21.5, 2] },
    rug(21.3, 6.6, 7.6, 5, 0x0f4038, CORAL, "deco"),
    { p: "derbyMachine", at: [21.3, 6.4], solid: [5, 2.8], use: { npc: "pavilion_paula", prompt: "Bet the derby" } },
    // North-west: the dressage simulcast.
    { p: "casinoLed", v: { w: 4.4, h: 1.75, y: 1.75, art: "dressage" }, at: [9, 2] },
    { p: "dressageRing", at: [9, 5.4], solid: [3.2, 1.8], use: { npc: "arena_alex", prompt: "Judge the test" } },
    sofa(8, 7.7, 180, 1.6, 0x24406e), sofa(10.4, 7.7, 180, 1.6, 0x24406e),
    { p: "velvetDrape", v: { w: 1, c: 0x17606a, tie: -1 }, at: [13.2, 2.05] }, { p: "velvetDrape", v: { w: 1, c: 0x17606a, tie: 1 }, at: [17.8, 2.05] },
    palm(12.8, 3.6), palm(18.1, 3.6),
    neon("wave", 15.5, 2, 3.2, 1.1), neon("flamingo", 12.4, 2, 3.1, 1.1), neon("palm", 18.6, 2, 3.05, 1.1), neon("shell", 6, 2, 3.2), neon("cocktail", 25.4, 2, 3.05, 1.05),
    // West machines.
    ...slotRow(2.5, 2.65, 6, 90, { offset: 2 }), rug(5, 6.1, 4, 4.4, AQUA, CORAL, "arcade"), ...slotIsland(4.8, 6, 2, "Lucky 7s", { offset: 4, c: 0xff5a4a, bg: ["#8a1424", "#2a0612"] }),
    { p: "csClaw", at: [2.75, 10], r: 90, solid: [1.2, 1.1], use: look("Work the claw", "The claw", "The claw descends on a bag of B4. The bag moves. Bags do not move.", "You win the feeling of having nearly won.", "Tessa says the grip is set to 'handshake'.") },
    neon("bolt", 2, 10, 2.9, 1, 90), neon("dice", 2, 16.4, 2.9, 1, 90), neon("palm", 28, 19, 2.8, 1.1, -90),
    ...slotCarousel(4.5, 13.5, { c: 0x4ae4e8, text: "REEF RICHES", amount: "$88,240", body: 0x0f4a5a }, 1),
    { p: "casinoPainting", v: { art: "reef", w: 2.4, h: 1.2 }, at: [2, 13.4], r: 90 },
    ...slotRow(2.5, 17.1, 3, 90, { offset: 0 }),
    // Second pit, spread wide round the wheel.
    { p: "blackjackTable", v: { felt: "navy" }, at: [11, 11.9], solid: [2.6, 1.4], use: { prompt: "Play blackjack", encounter: "blackjack" } },
    { p: "rouletteTable", v: { felt: "teal" }, at: [20, 12.3], solid: [3.4, 1.6], use: { prompt: "Play roulette", encounter: "roulette" } },
    { p: "pokerTable", v: { felt: "green" }, at: [11.2, 16], solid: [3, 1.6], use: { prompt: "Sit in", encounter: "holdem" } },
    { p: "blackjackTable", v: { felt: "green" }, at: [19.8, 15.9], solid: [2.6, 1.4], use: { prompt: "Play blackjack", encounter: "blackjack" } },
    ...[[11, 12], [20, 12.4], [11.2, 16.1], [19.8, 16]].map(([x, z], i) => beam(x, z, 1.7, i % 3 ? 0xffc0a8 : 0xa8f0ec, 0.1)),
    // East: the old wheel and a wall of reels.
    { p: "bigSixWheel", at: [24.4, 11.3], solid: [1.8, 0.8], use: { prompt: "Spin the wheel", say: ["It lands on 1. It always lands on 1.", "You feel the star slot slow down, consider you, and move on.", "House edge: yes."] } },
    ...slotRow(27.5, 9.6, 8, -90, { offset: 3 }), rug(24.4, 15.6, 3.6, 4, AQUA, CORAL, "arcade"),
    ...slotIsland(23.4, 15.4, 2, "Neon Nights", { offset: 3, c: 0xff6ad0, bg: ["#7a1f6a", "#240630"] }),
    // Cora's ring, with a lounge either side.
    rug(15.5, 23.5, 6, 5.4, 0x12303c, CORAL, "deco"),
    { p: "cocktailRing", v: { c: 0x0f6a6a }, at: [15.5, 23.5], solid: [3.4, 3.4], use: { npc: "cocktail_cora", prompt: "Order a drink" } },
    rug(7.4, 22.6, 5.4, 3.4, 0x0f3c46, AQUA, "deco"), sofa(7.4, 21.3, 0, 2.6, 0x1f7a80), sofa(5.4, 22.9, 90, 1, 0x1f7a80), sofa(9.4, 22.9, -90, 1, 0x1f7a80), cocktail(7.4, 22.8),
    rug(23.4, 22.6, 5.4, 3.4, 0x4a1a22, CORAL, "deco"), sofa(23.4, 21.3, 0, 2.6, 0xb84a40), sofa(21.4, 22.9, 90, 1, 0xb84a40), sofa(25.4, 22.9, -90, 1, 0xb84a40), cocktail(23.4, 22.8),
    { p: "kiosk", v: { title: "REWARDS" }, at: [4.2, 26.1], r: 0, solid: [0.8, 0.7], use: { prompt: "Check rewards", encounter: "stats" } },
    { p: "goldenDice", s: 0.6, at: [18.9, 21.2], solid: [1, 1], use: look("Rub these dice", "Smaller dice", "A travel-size copy of the ones next door. Same luck, less commitment.") },
    { p: "csChangeCart", at: [12, 20.6], r: -20, solid: [1.3, 0.8], use: look("Ask for change", "The other change cart", "This one only gives advice.", "The rolls are chocolate. You find out the usual way.") },
    divider(8.6, 26.2), divider(22.4, 26.2), blooms(12.3, 26.3), blooms(18.7, 26.3), palm(2.8, 26.3), palm(26.9, 26.3), palm(2.8, 21.4), palm(26.9, 21.2),
    { p: "casinoConsole", v: { item: "orchid" }, at: [27.6, 25], r: -90, solid: [0.9, 0.5] },
    eye(7.4, 2), eye(24.6, 2), litter(15.5, 16.4, 4, 1.6, "chips", 26),
  ],
  signs: [
    { text: "Dressage", at: [9, 2.88, 2.12], h: 0.4, style: "caps", color: 0xbfe6ff },
    { text: "Pavilion Derby", at: [21.5, 2.86, 2.12], h: 0.4, style: "caps" },
    { text: "The Shoppes", at: [2.1, 2.3, 21.2], r: 90, h: 0.46, style: "caps" },
    { text: "House of Blues", at: [27.9, 2.3, 20.8], r: -90, h: 0.4, style: "caps", color: 0x9ac8ff },
    { text: "Arena", at: [27.9, 2.3, 5.6], r: -90, h: 0.4, style: "caps", color: 0xffb08a },
  ],
  crowd: [
    { at: [11, 10.8], pose: "deal", look: { ...DEALER, color: 0x24406e } }, { at: [20.6, 11], pose: "deal", look: { ...DEALER, color: 0x155a36 } },
    { at: [11.2, 14.9], pose: "deal", look: { ...DEALER, color: 0x1c1a24 } }, { at: [19.8, 14.8], pose: "deal", look: { ...DEALER, color: 0x6b1d34 } },
    // Watching the wheel stop short.
    { at: [14.3, 15.6], r: 170, pose: "cheer" }, { at: [15.2, 16], r: 180, pose: "point" }, { at: [16.1, 15.7], r: 190, pose: "clap" }, { at: [17, 15.9], r: 200, pose: "photo" },
    { at: [19.9, 8.4], r: 180, pose: "cheer" }, { at: [22, 8.15], r: 180, pose: "sit" }, { at: [23.2, 8.2], r: 190, pose: "clap" }, { at: [9.93, 12.93], r: 150, pose: "sit" }, { at: [12.1, 13.1], r: 200, pose: "sit" }, { at: [24, 12.6], r: 180, pose: "cheer" }, { at: [25, 12.7], r: 190, pose: "drink" },
    { at: [7.7, 7.6], r: 180, pose: "sit", y: 0.1 }, { at: [10.7, 7.6], r: 180, pose: "sit", y: 0.1 }, { at: [9.4, 8.7], r: 180, pose: "talk" },
    { at: [3.95, 10.2], r: -100, pose: "play" }, { at: [4.4, 11], r: -120, pose: "point" }, { at: [19.4, 17.1], r: 180, pose: "sit" }, { at: [20.8, 17], r: 195, pose: "sit" }, { at: [10.4, 17.1], r: 170, pose: "sit" }, { at: [26.75, 12.1], r: 90, pose: "sit" }, { at: [26.75, 15.1], r: 90, pose: "sit" }, { at: [3.3, 6.15], r: -90, pose: "sit" },
    { at: [6.9, 21.45], pose: "sit", y: 0.1 }, { at: [8, 21.45], pose: "sit", y: 0.1 }, { at: [23.9, 21.45], pose: "sit", y: 0.1 }, { at: [17.5, 22.7], r: -110, pose: "drink" }, { at: [13.4, 24.4], r: 110, pose: "drink" }, { at: [15.94, 25.42], r: 193, pose: "sit" },
    { path: [[7.6, 18.6], [22.6, 18.6], [22.6, 9.4], [15.4, 9.6], [8.2, 9.8], [8.4, 17.8]] }, { path: [[14.5, 4], [14.5, 11], [16.7, 11], [16.7, 4]] }, { path: [[6, 24.8], [12.6, 25], [12.6, 24], [13.2, 21.4], [10, 21.4], [9.2, 20.6], [6, 19.4], [4.4, 20.4], [4.4, 24.8]] },
    server(0xff7a62, [[8.6, 9.8], [8.6, 18.6], [22.6, 18.4], [22.6, 9.6]]),
  ],
};

const tier = (x, z, n, t) => ({
  p: "reclinerTier", v: { n, tier: t }, at: [x, z], solid: [n * 1.3 + 0.2, 1.8],
  use: { prompt: "Take a recliner", say: ["It reclines further than your bankroll.", "The previous guest left a parlay slip. Eleven legs. One survived.", "From here you can watch nine games and regret eight."] },
});

const race_sports_book = {
  theme: {
    base: "wood", wall: "nightclub", wallHeight: 5, cove: 0x4ab8ff, sconce: null, door: 0x9ad8ff,
    floors: { CARPET: "parquet", LOBBY: "blackMarble" },
    key: { color: 0xffe4c4, intensity: 1.1 }, ambient: { sky: 0xbcd6ff, ground: 0x2c2430, intensity: 0.82 }, pools: { strength: 0.6, every: 5 },
    air: ["dust", { kind: "confetti", n: 40 }], haze: { amount: 0.24, near: 15, far: 32, color: 0x0c1c30 }, grade: { shadow: 0x060a16, light: 0xfff8ee },
  },
  npcs: {
    bookie_blake: { x: 14, y: 4, direction: "down", schedule: null },
    stable_hand_stu: { x: 25, y: 20, direction: "down" },
  },
  props: [
    // The wall: one game two storeys high, everything else stacked round it.
    { p: "csGame", v: { w: 10, h: 3, y: 2.5, art: "play" }, at: [15, 2], use: { area: [13.2, 7.4, 16.8, 8], ...look("Watch the big game", "The big screen", "Touchdown. Again. The replay has been running since Sunday.", "Nobody here has noticed. Two men have bet on it.") } },
    { p: "casinoLed", v: { w: 5.6, h: 2.1, y: 2.05, art: "odds" }, at: [6.9, 2] }, { p: "casinoLed", v: { w: 5.6, h: 2.1, y: 2.05, art: "futures" }, at: [23.1, 2], use: look("Read the futures", "The futures board", "Carl gets a cab, 4 to 1. It was 3 to 1 this morning.", "Someone has pencilled in: B4 DROPS, 9000 to 1. Someone else has taken it.") },
    { p: "csGame", v: { w: 2.7, h: 1.15, y: 3.9, art: "race" }, at: [5.5, 2] }, { p: "csGame", v: { w: 2.7, h: 1.15, y: 3.9, art: "hoops" }, at: [8.35, 2] }, { p: "csGame", v: { w: 2.7, h: 1.15, y: 3.9, art: "bout" }, at: [21.65, 2] }, { p: "csGame", v: { w: 2.7, h: 1.15, y: 3.9, art: "race" }, at: [24.5, 2] },
    { p: "csGame", v: { w: 4.4, h: 2, y: 2.7, art: "hoops" }, at: [2, 11.4], r: 90 }, { p: "csGame", v: { w: 4.4, h: 2, y: 2.7, art: "bout" }, at: [28, 9.6], r: -90 },
    { p: "casinoColumn", v: { h: 4.6, c: 0x1a2432, glow: 0x4ab8ff }, at: [2.9, 2.6], solid: [0.7, 0.7] }, { p: "casinoColumn", v: { h: 4.6, c: 0x1a2432, glow: 0x4ab8ff }, at: [27.1, 2.6], solid: [0.7, 0.7] },
    // A field woven under the recliners, and a scoreboard hung so that it reads against the seats and not the aisle.
    rug(15, 12.6, 23.4, 9.2, 0x1f5a36, 0xf0b83a, "gridiron"),
    { p: "csScoreboard", at: [15, 15.3] }, { p: "csPennants", v: { len: 9 }, at: [8, 17.6] }, { p: "csPennants", v: { len: 9 }, at: [22, 17.6] },
    { p: "csSnackCart", at: [20.8, 16.1], solid: [1.8, 0.8], use: look("Order the nachos", "The snack cart", "The cheese has a jersey number.", "Hot dogs, 2 for $11. One of them has gone round 400 times. It leads the league.") },
    litter(8.5, 7.9, 6, 2, "tickets", 50), litter(21, 11, 5, 2, "tickets", 44), litter(11.2, 14.4, 4, 3, "tickets", 46), litter(17.6, 7.6, 5, 1.6, "tickets", 34),
    { p: "carvedLowTable", v: { w: 1.2, d: 0.7 }, at: [23.9, 15], solid: [1.3, 0.8], use: look("Read the slips", "A drift of tickets", "Eleven legs, ten of them right. It has been framed in ketchup.", "One slip says only 'JOE, mop, over 4.25 hours'. It paid.") }, litter(23.9, 15, 2.4, 1.6, "tickets", 40),
    { p: "bettingCounter", v: { w: 4, title: "PREDICTIONS", c: 0x7ae0f0 }, at: [10.9, 5.5], solid: [4, 0.8], use: { prompt: "Predict the future", encounter: "predictions" } },
    { p: "bettingCounter", v: { w: 4, title: "SPORTS BETS", c: 0xffc24a }, at: [15, 5.5], solid: [4, 0.8], use: { npc: "bookie_blake", prompt: "Place a bet" } },
    { p: "bettingCounter", v: { w: 4, title: "RACING", c: 0x7af0a0 }, at: [19.1, 5.5], solid: [4, 0.8], use: { prompt: "Bet the ponies", encounter: "horse_racing" } },
    staffOnly(15, 3.4, 12.2, 3.2),
    { p: "trophyCase", at: [5.6, 4.6], solid: [2.4, 0.7], use: { prompt: "Admire trophies", say: ["Third place, 1994 employee softball. Insured for more than you are.", "One cup is engraved: 'PARTICIPATED'."] } }, { p: "trophyCase", at: [24.4, 4.6], solid: [2.4, 0.7] },
    // Stadium seating, each row a step higher.
    ...[6.3, 15, 23.7].flatMap((x) => [tier(x, 9.4, 4, 0), tier(x, 12.4, 4, 1)]),
    tier(6.3, 15.4, 4, 2),
    ...[[12.9, 15.7], [15, 16.3], [17.1, 15.7]].flatMap(([x, z]) => [cocktail(x, z), { p: "stool", v: { c: 0x24406e }, at: [x - 0.62, z + 0.3], r: 115 }, { p: "stool", v: { c: 0x24406e }, at: [x + 0.62, z + 0.3], r: -115 }]),
    { p: "kiosk", v: { title: "WAGERS", c: 0x4ab8ff, line: "Bet anyway" }, at: [8.3, 7.1], solid: [0.8, 0.7], use: { prompt: "Quick bet", encounter: "sportsbook" } },
    { p: "kiosk", v: { title: "WAGERS", c: 0x4ab8ff, line: "Bet anyway" }, at: [21.7, 7.1], solid: [0.8, 0.7], use: { prompt: "Quick bet", encounter: "sportsbook" } },
    // South-west: show jumping.
    rug(6.6, 21.4, 7, 6.2, 0x1c3a5a, 0xd9a24c, "deco"),
    { p: "casinoLed", v: { w: 5.2, h: 1.9, y: 1.95, art: "jumper", stand: true }, at: [6.6, 18.9], solid: [4.8, 0.6] },
    { p: "jumpingHorse", at: [6.6, 21.3], solid: [3.4, 1.9], use: { prompt: "Ride the round", encounter: "jumper" } },
    // South-east: the paddock.
    rug(23.6, 20.4, 7, 4.8, 0x5a3a20, 0xd8b070),
    { p: "stableRow", at: [23.6, 18.7], solid: [6, 1.6], use: { npc: "stable_hand_stu", prompt: "Visit the stables" } },
    { p: "tackCorner", at: [21.2, 21.4], solid: [1.7, 0.8], use: { prompt: "Check the tack", say: ["Saddle, bucket, two apples. One apple is now evidence.", "The hay costs more per pound than the buffet."] } },
    // Settling-up lounge.
    rug(15, 22.4, 6.4, 4.4, 0x4a1a22, 0xd9a24c, "deco"), sofa(15, 20.6, 0, 2.8, 0x7a2a24), sofa(12.6, 22.4, 90, 2, 0x7a2a24), sofa(17.4, 22.4, -90, 2, 0x7a2a24), cocktail(14.4, 22.5), cocktail(15.7, 22.5),
    divider(8, 26.2, 4), divider(22, 26.2, 4), divider(15, 26.4, 3), blooms(3.4, 24.6), blooms(26.6, 24.6), palm(2.8, 26.3), palm(27, 26.3), palm(2.9, 7), palm(27, 7), blooms(11.6, 19), blooms(18.4, 19),
    chaser(15, 25, 7, 0, 0x4ab8ff), chaser(11.3, 22.4, 4.8, 90, 0x4ab8ff), chaser(18.7, 22.4, 4.8, 90, 0x4ab8ff), litter(11, 25.4, 7, 1.6, "tickets", 40), litter(19.6, 24.6, 5, 2.4, "tickets", 34), litter(15, 22.6, 4, 2, "tickets", 22), beam(15, 22.4, 2, 0xffdcb0, 0.07),
  ],
  signs: [
    { text: "Show Jumping", at: [6.6, 3.3, 19.1], h: 0.5, tilt: -18, style: "caps", back: 0x1c3a5a },
    { text: "Mandalay Stables", at: [23.4, 2.72, 19.25], h: 0.46, tilt: -18, style: "caps", back: 0x1f3a30 },
    { text: "Casino Floor", at: [27.9, 2.5, 12.8], r: -90, h: 0.4, style: "caps" },
  ],
  crowd: [
    { at: [10.9, 4.6], look: { ...DEALER, color: 0x2a3a5e }, pose: "serve" }, { at: [19.1, 4.6], look: { ...DEALER, color: 0x155a36 } }, { at: [20.8, 15.45], look: { outfit: "chef", hat: "cap" }, pose: "serve" },
    // The rows, mid-roar: some still in their seats.
    ...[[4.35, 9.4, 0], [6.95, 9.4, 0], [8.25, 9.4, 0], [13.05, 9.4, 0], [14.35, 9.4, 0], [15.65, 9.4, 0], [21.75, 9.4, 0], [24.35, 9.4, 0], [5.65, 12.4, 0.15], [8.25, 12.4, 0.15], [14.35, 12.4, 0.15], [16.95, 12.4, 0.15], [23.05, 12.4, 0.15], [25.65, 12.4, 0.15], [4.35, 15.4, 0.3], [6.95, 15.4, 0.3]].map(([x, z, y]) => ({ at: [x, z], r: 180, pose: "sit", y, seat: 0.45 })),
    ...[[11.8, 10.5], [18.2, 10.4], [18.3, 11.8], [11.7, 11.6], [12.6, 14.5], [13.5, 14.3], [16.4, 14.4], [17.3, 14.6], [11.7, 14.2], [22.6, 14]].map(([x, z], i) => ({ at: [x, z], r: 180 + (i % 3 - 1) * 14, pose: ["cheer", "cheer", "clap", "point"][i % 4] })),
    { at: [16.2, 7.2], r: 180, pose: "drink" }, { at: [12, 7.3], r: 180, pose: "cheer" }, { at: [10.4, 6.9], r: 180, pose: "talk" }, { at: [19.7, 6.9], r: 175, pose: "lean" }, { at: [21.2, 17.4], r: 180, look: { carry: "phone" }, pose: "phone" },
    { at: [15.4, 20.75], pose: "sit", y: 0.1 }, { at: [14.4, 20.75], pose: "sit", y: 0.1 }, { at: [12.75, 22.7], r: 90, pose: "sleep", y: 0.1 }, { at: [17.25, 22], r: -90, pose: "sit", y: 0.1 }, { at: [13, 25.3], r: 60, pose: "sweep", look: { outfit: "polo", color: 0x5a6a7a, hat: "cap" } }, { at: [9.4, 23.4], r: 210, pose: "cheer" }, { at: [22.4, 22.6], r: 160 },
    { path: [[19.6, 18.6], [19.2, 19.4], [10.8, 19.4], [10, 18.6], [11, 24.6], [18.8, 24.4]] }, { path: [[26.6, 16.8], [23, 15.6], [20.8, 14.6], [19.6, 14], [19.6, 8.2], [19.6, 14], [20.8, 14.6], [23, 15.6]] }, server(0x2f6ad0, [[10.2, 7.8], [10.2, 17.6], [19.4, 17.6], [19.4, 7.8], [16.4, 6.4], [11.8, 6.4], [11, 7.4]]),
  ],
};

const highSlots = (x, z, n, r, step = 1.15) => Array.from({ length: n }, (_, i) => {
  const kind = ["roller", "noir", "emerald"][i % 3];
  return { p: "highSlot", v: { kind }, at: [x, z + i * step], r, solid: [1.1, 0.9], use: { prompt: "Play high limit", encounter: "slots_high_roller" } };
});

const high_limit_salon = {
  theme: {
    base: "casino", wallHeight: 3.7, floors: { FELT: "blackMarble" }, cove: 0xffc890,
    key: { color: 0xffd6b0, intensity: 0.85 }, ambient: { sky: 0xe8c8d8, ground: 0x3a1a26, intensity: 0.55 }, pools: { strength: 0.8, every: 5 }, reflections: 1,
    air: [{ kind: "petals", n: 26, color: 0xffb8cc }, { kind: "dust", n: 60 }], haze: { amount: 0.22, near: 15, far: 32, color: 0x24101c }, grade: { sat: 1.06, contrast: 1.12, shadow: 0x0a0610, light: 0xfff2e4 },
  },
  noSconce: [[6, 24, 3, 3]],
  npcs: {
    salon_cage: { x: 9, y: 3, direction: "down" },
    salon_pit_boss: { x: 13, y: 20, direction: "down" },
  },
  props: [
    { p: "cashierCage", v: { w: 4, text: "PRIVATE CAGE", c: 0x1f5a4a }, at: [9.2, 4], solid: [4.2, 2], use: { npc: "salon_cage", prompt: "Private cage" } },
    // The court: old bonsai, black water, and crystal raining over it.
    { p: "csBonsaiCourt", at: [15.5, 18.2], solid: [3.4, 2.6], use: look("Sit with the bonsai", "The bonsai", "Three hundred years old. It has never been up either.", "A petal falls. Somebody at baccarat calls it.", "The gardener trims it with cuticle scissors. He is on the payroll as Security.") },
    { p: "csCrystalRain", v: { r: 1.5 }, at: [15.5, 18.5] },
    { p: "csRelic", at: [11.2, 21.6], solid: [0.9, 0.9], use: look("Study the exhibit", "A bag of B4", "B4, circa 1999, unopened. The only one the machine ever let go.", "The placard says: on loan. Do not tell Joe.", "Insured for more than the piano.") }, beam(11.2, 21.6, 0.8, 0xffecd0, 0.07),
    { p: "csChampagne", at: [19.6, 5.9], solid: [1.2, 1.2], use: look("Take a glass", "The champagne tower", "Taking one from the bottom is how you meet everybody.", "It is refilled from the top. So is the house.") },
    ...[[11.2, 9], [19.8, 9], [15.5, 13.9], [11, 16], [20, 16]].map(([x, z]) => beam(x, z, 1.7, 0xffdcb4, 0.11)), beam(15.5, 18.2, 1.9, 0xffd0dc, 0.09),
    rug(11.2, 9, 5, 3.6, 0x141018, 0xc8923e, "deco"), rug(19.8, 9, 5, 3.6, 0x141018, 0xc8923e, "deco"), rug(15.5, 13.9, 4.2, 3.4, 0x2a0f1a, 0xc8923e, "deco"),
    { p: "casinoColumn", v: { h: 3.5 }, at: [13.3, 3.6], solid: [0.7, 0.7] }, { p: "casinoColumn", v: { h: 3.5 }, at: [17.7, 3.6], solid: [0.7, 0.7] },
    { p: "velvetDrape", v: { w: 1.5, h: 3.4, tie: -1 }, at: [12.2, 3.05] }, { p: "velvetDrape", v: { w: 1.5, h: 3.4, tie: 1 }, at: [18.8, 3.05] },
    { p: "chandelier", v: { r: 1.15, tiers: 4 }, at: [12.7, 5.6], y: 3.5 }, { p: "chandelier", v: { r: 1.15, tiers: 4 }, at: [18.3, 5.6], y: 3.5 },
    { p: "bar", v: { w: 4, shelf: true, c: 0x3a1a14 }, at: [21.6, 4.45], solid: [4, 0.8], use: { prompt: "Order a drink", encounter: "bar_eyecandy" } }, staffOnly(21.6, 3.5, 4, 1),
    ...[20.3, 21.2, 22.1, 23].map((x) => ({ p: "stool", at: [x, 5.4], r: 180 })),
    // Tables: baccarat pair, then the salon dealer's blackjack between roulette and poker.
    { p: "baccaratTable", at: [11.2, 8.8], solid: [3.7, 1.7], use: { prompt: "Join baccarat", encounter: "high_limit_salon" } },
    { p: "baccaratTable", v: { chair: 0x173a34 }, at: [19.8, 8.8], solid: [3.7, 1.7], use: { prompt: "Join baccarat", encounter: "high_limit_salon" } },
    { p: "blackjackTable", v: { felt: "black" }, at: [15.5, 13.75], solid: [2.6, 1.4], use: { npc: "salon_dealer", prompt: "Play blackjack" } },
    { p: "rouletteTable", v: { felt: "black", stools: 3 }, at: [11, 15.9], solid: [3.4, 1.6], use: { prompt: "Play roulette", encounter: "roulette" } },
    { p: "pokerTable", v: { felt: "wine" }, at: [20, 15.9], solid: [3, 1.6], use: { prompt: "Sit in", encounter: "holdem" } },
    ...highSlots(6.5, 10.4, 7, 90), ...highSlots(23.5, 10.4, 7, -90),
    divider(9.6, 19.5, 4), divider(21.2, 19.5, 4),
    // South: runner, piano, club sofas.
    rug(15.5, 23, 2.6, 8.4, 0x5a1228, 0xe0b060, "runner"),
    { p: "rope", v: { n: 3 }, at: [14, 24.2], r: 90, solid: [2, 0.5] }, { p: "rope", v: { n: 3 }, at: [17, 24.2], r: 90, solid: [2, 0.5] },
    { p: "pitPodium", at: [13.4, 21.4], solid: [1.2, 0.7], use: { npc: "salon_pit_boss", prompt: "Ask about limits" } },
    rug(9.4, 23.7, 5, 4.6, 0x1c1420, 0xc8923e), { p: "grandPiano", at: [9.6, 23.6], r: 160, solid: [1.8, 2.8], use: { prompt: "Request a song", say: ["He already plays it. Slower, as though it cost more.", "The tip jar has a minimum.", "'Anything but Luck Be a Lady,' he says, and starts it."] } },
    rug(20.8, 23.4, 5.4, 4.4, 0x173a34, 0xe0b060), { p: "tuftedSofa", v: { w: 2.8, c: 0x1f5a4a }, at: [20.8, 21.8], solid: [2.8, 1] }, { p: "tuftedSofa", v: { w: 1.2, c: 0x1f5a4a }, at: [18.7, 23.6], r: 90, solid: [1.2, 1] }, { p: "tuftedSofa", v: { w: 1.2, c: 0x1f5a4a }, at: [22.9, 23.6], r: -90, solid: [1.2, 1] }, { p: "carvedLowTable", at: [20.8, 23.6], solid: [1.3, 0.8], use: { prompt: "Inspect the bowl", say: ["Mixed nuts. The cashews are gone; this is still a casino."] } },
    { p: "casinoPainting", v: { art: "derby", w: 2.4, h: 1.3 }, at: [6, 20.2], r: 90, use: look("Study the painting", "'The Favourite', oil", "The horse is ahead. The painter had money on another one.") }, { p: "casinoPainting", v: { art: "lilies", w: 2.4, h: 1.3 }, at: [24, 20.2], r: -90, use: look("Study the painting", "'Lilies, Leveraged'", "Bought by a guest at four in the morning. Returned at nine.") },
    { p: "casinoConsole", v: { item: "orchid" }, at: [6.4, 20.2], r: 90, solid: [0.9, 0.5] }, { p: "casinoConsole", at: [23.6, 20.2], r: -90, solid: [0.9, 0.5] },
    { p: "casinoConsole", at: [23.6, 26.2], r: -90, solid: [0.9, 0.5] }, blooms(13.2, 26.3), blooms(17.8, 26.3), palm(6.6, 26.95), palm(6.8, 7.4), palm(23.2, 8.2),
  ],
  signs: [
    { text: "Foundation Room", at: [15.5, 3.35, 3.2], h: 0.5, style: "caps", color: 0xffb0c8 },
  ],
  crowd: [
    { at: [11.2, 7.55], pose: "deal", look: { ...DEALER, color: 0x1c1a24 } }, { at: [19.8, 7.55], pose: "deal", look: { ...DEALER, color: 0x1c1a24 } }, { at: [11.6, 14.7], pose: "deal", look: { ...DEALER, color: 0x1c1a24 } }, { at: [20, 14.7], pose: "deal", look: { ...DEALER, color: 0x1c1a24 } },
    { at: [21.4, 3.85], pose: "serve", look: { ...DEALER, color: 0x5a1426 } }, { at: [10.05, 22.35], r: -20, pose: "sit", y: 0.05, theme: "formal", look: { outfit: "tux" } },
    { at: [11.2, 10.08], r: 180, pose: "sit", theme: "formal", look: { outfit: "tux" } }, { at: [20.7, 10.08], r: 186, pose: "sit", theme: "formal", look: { outfit: "suit" } }, { at: [15.5, 14.93], r: 180, pose: "sit", theme: "formal", look: { outfit: "gown" } }, { at: [21.3, 21.85], pose: "sit", y: 0.1, theme: "formal", look: { outfit: "tux" } }, { at: [22.1, 5.55], r: 180, pose: "drink", theme: "formal", look: { outfit: "suit" } },
    { at: [10.3, 10.08], r: 176, pose: "sit", theme: "formal", look: { outfit: "gown" } }, { at: [18.9, 10.08], r: 176, pose: "sit", theme: "formal", look: { outfit: "tux" } }, { at: [14.4, 15.05], r: 165, pose: "sit", theme: "formal", look: { outfit: "tux" } }, { at: [13.2, 18.6], r: 95, pose: "drink", theme: "formal", look: { outfit: "gown" } }, { at: [18, 18.9], r: -110, pose: "talk", theme: "formal", look: { outfit: "tux" } }, { at: [18.9, 19], r: -80, pose: "drink", theme: "formal", look: { outfit: "gown" } }, { at: [10.1, 21.4], r: 80, pose: "look_up", theme: "formal", look: { outfit: "suit" } },
    // The butler, who has been asked for everything.
    { path: [[13.6, 16.5], [13.1, 11.2], [17.8, 11.2], [17.6, 16.5]], speed: 1.1, pose: "tray", look: { outfit: "tux", hairstyle: "side", hair: 0xd8d4cc, carry: "tray" } },
    { path: [[15, 26], [15, 20.4], [15.9, 20.4], [15.7, 25.8]], theme: "formal" }, { path: [[9, 6.2], [18.3, 6.3], [18.3, 5.6], [9, 5.8]], theme: "formal" },
  ],
};

const lounge = (x, z, c, { rugC = 0x4a1226, c2 = 0xd9a24c, w = 2.4 } = {}) => [
  rug(x, z + 0.3, 5, 3.6, rugC, c2),
  { p: "tuftedSofa", v: { w, c }, at: [x, z - 1], solid: [w, 1] },
  { p: "tuftedSofa", v: { w: 1.2, c }, at: [x - 1.95, z + 0.6], r: 90, solid: [1.2, 1] }, { p: "tuftedSofa", v: { w: 1.2, c }, at: [x + 1.95, z + 0.6], r: -90, solid: [1.2, 1] },
  { p: "carvedLowTable", at: [x, z + 0.55], solid: [1.3, 0.8] },
];

const foundation_room = {
  theme: {
    base: "wood", view: 0.45, glass: { place: "foundation_room", range: [-1.3, 1.3, -0.5, 0.3], nearest: 9, lens: 0.75 }, cam: { pitch: 36, dist: 16.5, fov: 42, look: 2.2, top: -2.6, south: 3 }, wallHeight: 3.9, cove: 0xff8a4a, sconce: 0xff9a50, door: 0xffa860,
    floors: { VIP: "blackMarble", FELT: "parquet", GLASS: "blackMarble" },
    key: { color: 0xffc896, intensity: 1.2 }, ambient: { sky: 0xd8b8a8, ground: 0x5a2c1c, intensity: 0.86 }, pools: { strength: 0.75, every: 4 },
    air: ["embers", { kind: "mist", n: 20, color: 0xc8a0b0, alpha: 0.035 }], haze: { amount: 0.34, near: 13, far: 30, color: 0x3a1a20 }, grade: { sat: 1.14, contrast: 1.12, shadow: 0x12060c, light: 0xffeeda },
  },
  noSconce: [[3, 27, 3, 4]],
  npcs: {
    host_alexandra: { x: 18, y: 22, direction: "down" },
    whale_whitney: { x: 11, y: 15, direction: "right" },
    whale_warren: { x: 24, y: 12, direction: "left" },
  },
  props: [
    // The view, sixty-three floors of it.
    ...[0, 1, 2, 3].map((i) => ({ p: "skylineBay", v: { w: 3.6, h: 6.2 }, at: [10.1 + i * 3.6, 3.02] })),
    { p: "gothicHearth", v: { h: 3.6 }, at: [5, 3.35], solid: [3.7, 1.7], use: { prompt: "Warm your hands", say: ["Real fire, real stone, sixty-three floors up. Someone signed a form.", "Members have been known to burn losing tickets here. Quietly."] } },
    { p: "velvetDrape", v: { w: 1.3, h: 6.2, c: 0x4a1030, tie: -1 }, at: [7.6, 3.1] }, { p: "velvetDrape", v: { w: 0.9, h: 6.2, c: 0x4a1030, tie: 1 }, at: [22.9, 3.1] },
    { p: "carvedBuddha", at: [15.5, 5.2], solid: [2.4, 1.6], use: { prompt: "Make a wish", say: ["The candle leans toward you, then thinks better of it.", "He has heard every bet in this building. He is still smiling.", "You ask for nothing. It feels expensive."] } },
    { p: "candelabrum", at: [13.4, 5.4], solid: [0.5, 0.5] }, { p: "candelabrum", at: [17.6, 5.4], solid: [0.5, 0.5] },
    ...[[9.4, 0xff9a4a], [11.8, 0xd8502c], [19.2, 0xd8502c], [21.6, 0xff9a4a]].map(([x, c]) => ({ p: "moorLantern", v: { c }, at: [x, 4.4], y: 2.7 })),
    { p: "bar", v: { w: 3.6, shelf: true, c: 0x3a1a14, glow: 0xff8a4a }, at: [25.1, 4.55], solid: [3.6, 0.8], use: { prompt: "Order a drink", encounter: "bar_foundation" } }, staffOnly(25.1, 3.6, 3.6, 0.9),
    ...[23.8, 24.7, 25.6, 26.4].map((x) => ({ p: "stool", v: { c: 0x4a1030 }, at: [x, 5.5], r: 180 })),
    // Silk, smoke and slow brass: every lounge has its own cloud of lanterns, hung to read against the screens and the walls behind it and never across a face.
    { p: "csLanternCloud", v: { d: 1.2 }, at: [6, 8.1] }, { p: "csLanternCloud", v: { w: 5.4, n: 13, d: 1.3 }, at: [15.5, 10.6] }, { p: "csLanternCloud", v: { tones: [0xffa84a, 0xff7a3a, 0xffd08a] }, at: [7.4, 17.5] }, { p: "csLanternCloud", v: { tones: [0xffc070, 0xe88a3a, 0xa83a2a] }, at: [22.6, 17.8] }, { p: "csLanternCloud", v: { w: 3.4, n: 8 }, at: [5.6, 23.4] }, { p: "csLanternCloud", v: { w: 2.6, d: 0.9, n: 7 }, at: [11.6, 23.5] }, { p: "csLanternCloud", v: { w: 3.4, d: 0.9, n: 9 }, at: [22.6, 23.5] },
    { p: "csSilkScreen", at: [7.4, 14.9], solid: [3, 0.4] }, { p: "csSilkScreen", v: { c: 0x6a2420, c2: 0xc8883c }, at: [22.6, 15.3], solid: [3, 0.4] },
    { p: "csCenser", at: [12.4, 7.6], solid: [0.7, 0.7], use: look("Breathe in", "The incense", "Sandalwood, cedar, and faintly, poker room.", "It covers the smell of ambition. Mostly.") }, { p: "csCenser", at: [18.6, 7.6], solid: [0.7, 0.7] },
    { p: "csPrayerWheels", at: [3.75, 16.2], r: 90, solid: [2.1, 0.7], use: look("Turn the wheels", "The prayer wheels", "One turn for health, one for patience, one for the river card.", "Variance: unaffected. You feel better, though.", "A small sign: CLOCKWISE ONLY. Sir. Sir.") },
    { p: "csWishTree", at: [20.3, 9.4], solid: [1, 1], use: look("Read the wishes", "The wishing tree", "'Red.' 'Red.' 'Black.' 'Red.'", "One in careful capitals: B4. PLEASE. - JOE", "'To be asked to leave less often.' Unsigned. Everyone knows.") },
    // Lounges.
    ...lounge(6, 8.6, 0x5a1428),
    rug(15.5, 13, 10.6, 8, 0x2a0f22, 0xe0a850, "mandala"),
    { p: "tuftedSofa", v: { w: 3.2, c: 0x173a44 }, at: [15.5, 9.8], solid: [3.2, 1], use: { prompt: "Sink in", say: ["The sofa accepts you as a member, provisionally.", "Horsehair, brass tacks, and the shape of a senator."] } },
    { p: "tuftedSofa", v: { w: 2.2, c: 0x173a44 }, at: [12.5, 11.8], r: 90, solid: [2.2, 1] }, { p: "tuftedSofa", v: { w: 2.2, c: 0x173a44 }, at: [18.5, 11.8], r: -90, solid: [2.2, 1] },
    { p: "carvedLowTable", v: { w: 2, d: 1 }, at: [15.5, 11.7], solid: [2, 1] },
    ...lounge(7.4, 17.4, 0x6a3a14, { rugC: 0x173a34 }), ...lounge(22.6, 17.8, 0x3a2430, { rugC: 0x2a1a1e, c2: 0xd09a5a }),
    { p: "pokerTable", v: { felt: "wine" }, at: [15.4, 17.2], solid: [3, 1.6], use: { prompt: "Sit in", encounter: "holdem" } },
    // Warren's machines.
    ...highSlots(26.4, 11.4, 2, -90, 1.25), { p: "casinoColumn", v: { h: 3, c: 0x7a3a24 }, at: [26.5, 9.6], solid: [0.7, 0.7] }, { p: "casinoColumn", v: { h: 3, c: 0x7a3a24 }, at: [26.5, 14.6], solid: [0.7, 0.7] },
    { p: "casinoPainting", v: { art: "lilies", w: 2, h: 1.2 }, at: [3, 13.4], r: 90, use: look("Study the painting", "'Lilies, Leveraged' (copy)", "The original is downstairs. So is the guest who returned it.") }, { p: "casinoConsole", at: [3.4, 13.4], r: 90, solid: [0.9, 0.5] },
    // Entrance: carved screens, member desk.
    { p: "carvedScreen", at: [11.6, 21], solid: [2.5, 0.5] }, { p: "carvedScreen", at: [22.4, 21], solid: [2.5, 0.5] },
    rug(15.5, 24, 2.4, 6.6, 0x5a1228, 0xe0a850, "runner"),
    { p: "memberStand", at: [18.5, 23.6], solid: [1.1, 0.7], use: { prompt: "Member desk", encounter: "foundation_room_lounge" } },
    ...lounge(7, 24.2, 0x5a1428, { rugC: 0x1c1420 }), ...lounge(23.6, 24.2, 0x173a44, { rugC: 0x3a1028 }),
    { p: "candelabrum", at: [12.6, 26.3], solid: [0.5, 0.5] }, { p: "candelabrum", at: [18.4, 26.3], solid: [0.5, 0.5] }, { p: "candelabrum", at: [3.5, 20.6], solid: [0.5, 0.5] }, { p: "candelabrum", at: [26.5, 20.8], solid: [0.5, 0.5] },
    palm(9.4, 13.4), palm(21.4, 13.8), palm(3.6, 26.3), palm(20.4, 7.2),
  ],
  signs: [],
  crowd: [
    { at: [25.2, 3.95], pose: "serve", look: { ...DEALER, color: 0x4a1030 } }, { at: [24, 5.9], r: 180, pose: "drink", theme: "formal", look: { outfit: "gown" } },
    { at: [15, 9.95], pose: "sit", y: 0.12, theme: "formal", look: { outfit: "tux" } }, { at: [16.2, 9.95], pose: "sit", y: 0.12, theme: "formal", look: { outfit: "gown" } }, { at: [12.65, 12.2], r: 90, pose: "sit", y: 0.12, theme: "formal", look: { outfit: "suit" } }, { at: [6.5, 7.75], pose: "sit", y: 0.12, theme: "formal", look: { outfit: "tux" } }, { at: [22, 16.95], pose: "sit", y: 0.12, theme: "formal", look: { outfit: "suit" } }, { at: [24.1, 23.35], pose: "sit", y: 0.12, theme: "formal", look: { outfit: "gown" } },
    { at: [15.4, 16.1], pose: "deal", look: { ...DEALER, color: 0x1c1a24 } }, { at: [10.6, 6], r: 180, pose: "drink", theme: "formal", look: { outfit: "tux" } }, { at: [20.6, 5.6], r: 200, theme: "formal" },
    { at: [5.3, 7.75], pose: "sit", y: 0.12, theme: "formal", look: { outfit: "gown" } }, { at: [23.2, 16.95], pose: "sit", y: 0.12, theme: "formal", look: { outfit: "gown" } }, { at: [7.4, 16.5], pose: "sit", y: 0.12, theme: "formal", look: { outfit: "suit" } }, { at: [6.6, 23.35], pose: "sit", y: 0.12, theme: "formal", look: { outfit: "gown" } }, { at: [23, 23.35], pose: "sit", y: 0.12, theme: "formal", look: { outfit: "tux" } }, { at: [5, 15.7], r: -90, pose: "play", theme: "formal", look: { outfit: "suit" } }, { at: [19.4, 10], r: 125, pose: "look_up", theme: "formal", look: { outfit: "gown" } }, { at: [16.4, 7.4], r: 180, pose: "photo", theme: "formal", look: { outfit: "suit" } }, { at: [14, 18.62], r: 172, pose: "sit", theme: "formal" }, { at: [17, 18.62], r: 188, pose: "sit", theme: "formal" },
    { path: [[10, 21.8], [9.6, 21.2], [9.6, 19.8], [10.4, 19.2], [10.4, 9.2], [15.2, 8.6], [21.4, 8.6], [20.4, 11.6], [20, 14.4], [19.6, 20.6]], pose: "tray", look: { outfit: "cocktail", color: 0x7a1428, carry: "tray" } },
    { path: [[14.8, 26], [14.8, 20.2], [10.4, 19.6], [10.4, 14.4], [20, 14.6], [19.6, 19.8], [16.4, 21]], theme: "formal" },
  ],
};

const STAFF = (color, outfit = "polo") => ({ outfit, color });

const staff_corridor = {
  theme: {
    base: "service", floors: { CARPET: "concrete" }, cap: 0xa4aab4, trim: 0x74777e, tall: 0,
    key: { color: 0xdcecff, intensity: 0.95 }, ambient: { sky: 0xb8d0e8, ground: 0x3a3a48, intensity: 0.62 }, pools: { strength: 0.85, every: 4 },
    air: [{ kind: "steam", n: 26 }, { kind: "dust", n: 50 }], haze: { amount: 0.3, near: 14, far: 30, color: 0x18242c }, grade: { sat: 1.12, contrast: 1.12, shadow: 0x081018, light: 0xf4fbff },
  },
  noSconce: [[4, 26, 0, 20]],
  npcs: {
    count_room_cal: { x: 6, y: 13, direction: "down" },
    janitor_joe: { x: 16, y: 12, direction: "down" },
  },
  props: [
    // Freight end.
    { p: "freightLift", at: [15, 4.02], solid: [3.2, 0.4], use: { prompt: "Call the lift", say: ["It arrives, considers you, and leaves.", "FREIGHT ONLY. You weigh it up."] } },
    { ...rug(15, 5.4, 4.4, 1.9, 0xf0b428, 0x1c1a20, "hazard") }, { ...rug(15, 9.4, 3, 5.4, 0xf0b428, 0, "worn") }, { ...rug(15.6, 21.6, 2.8, 9.4, 0xe8d890, 0, "worn") }, { ...rug(15, 14.6, 8, 3.4, 0xe8d890, 0, "worn"), r: 90 },
    { p: "csMascots", at: [12.42, 7.7], r: 90, solid: [2.5, 0.7], use: look("Meet the mascots", "The mascot shelf", "A shark, a lucky seven and a hat from an earlier theme.", "The seven was retired after an incident with an eight.", "They are all facing the time clock. Nobody put them that way.") },
    { p: "showgirlRail", at: [17.4, 7.4], r: -70, solid: [2.1, 0.7], use: { prompt: "Try the plumes", say: ["Somebody's name is sewn in. Somebody's glitter is everywhere.", "The tuxedo is a clip-on. All the way down."] } }, { p: "linenCart", at: [17.35, 10], r: 90, solid: [1.3, 0.8] },
    { p: "linenCart", v: { c: 0xb3463a }, at: [12.8, 10.6], r: 90, solid: [1.3, 0.8] },
    { p: "csPipes", v: { len: 7, y: 2.7 }, at: [12, 8], r: 90 }, { p: "csPipes", v: { len: 7, y: 2.7, leak: false }, at: [18, 8], r: -90 },
    // Count room.
    { p: "countRoom", at: [7.4, 13.5], solid: [6, 3], use: { npc: "count_room_cal", prompt: "Count room" } },
    { ...rug(7.4, 15.8, 6, 1.2, 0xf0b428, 0x1c1a20, "hazard") },
    { p: "noticeBoard", v: { w: 1.3, v: 1 }, at: [11.2, 12], use: look("Read the board", "Staff notices", "'LOST: one dragon segment. FOUND: see the loft. It is still warm.'", "'Whoever is feeding Derek the floor robot: he runs on electricity.'", "'Employee of the month: Joe. See also the previous 41.'") },
    { p: "csPipes", v: { len: 7.4, y: 3.15 }, at: [7.7, 12] }, { p: "csPipes", v: { len: 7.4, y: 3.15 }, at: [22, 12] }, eye(11.6, 12), eye(18.3, 12),
    // Staff side.
    { p: "staffLockers", at: [19.4, 12.35], solid: [2.5, 0.6], use: { prompt: "Peek in a locker", say: ["A clip-on tie, a self-help book, a second self-help book.", "Taped inside: a photo of a beach. Not ours."] } },
    { p: "timeClock", at: [21.55, 12.02], solid: [1.4, 0.4], use: { prompt: "Punch in", encounter: "staff_manifest" } },
    { p: "noticeBoard", v: { w: 1.9 }, at: [23.4, 12] },
    { p: "vendingMachine", at: [25.25, 12.45], solid: [1.1, 0.8], use: { prompt: "Try the machine", say: ["It takes your dollar and hums, satisfied.", "B4 turns, holds, and does not let go. Nobody has ever had B4.", "A note: OWES JOE $4.25. The number has been revised upward."] } },
    { p: "csShrine", at: [24.2, 12.5], solid: [0.8, 0.4], use: look("Light a candle", "The B4 shrine", "Days without B4: 9,217. The chalk is running low.", "You leave a quarter. It has company.") },
    { p: "breakTable", at: [22.6, 14.9], solid: [2.6, 2], use: { prompt: "Read the cards", say: ["Someone is winning at solitaire against the house. The house is Joe."] } },
    { p: "mopBucket", at: [17.6, 13.3], solid: [0.8, 0.6] },
    { p: "linenCart", v: { fold: true }, at: [11.7, 13.9], r: 90, solid: [1.3, 0.8] }, { p: "stockPallet", at: [25.3, 15.4], r: -90, solid: [1.3, 1.1] },
    // Loading corridor: every uniform in the building, going round.
    { p: "csConveyor", at: [12.95, 22.2], r: 90, solid: [7.6, 1.1], use: look("Watch it go round", "The uniform conveyor", "Tux, valet, chef, sequins, tux. It is the whole resort without the people.", "Yours is not on it. Yet.", "Joe's jacket has a pocket sewn shut. Something in it crinkles.") },
    { p: "serviceRun", v: { len: 9 }, at: [18, 22.4], r: -90 },
    { p: "linenCart", v: { c: 0x2f8a6a }, at: [17.35, 23.4], r: -90, solid: [1.3, 0.8], use: { prompt: "Check the linen", say: ["Warm towels. For one second, everything is fine."] } },
    { p: "slot", v: { kind: "tiki", stool: false }, at: [17.55, 18.6], r: -90, solid: [1, 0.9], use: { prompt: "Try a dead machine", say: ["Tagged OUT OF ORDER. It still wins."] } }, { p: "slot", v: { kind: "sevens", stool: false }, at: [17.55, 19.7], r: -100, solid: [1, 0.9] },
    { p: "stockPallet", at: [17.2, 21.7], r: -90, solid: [1.3, 1.1], use: { prompt: "Read the labels", say: ["Cards, dice, tiny umbrellas. The whole economy on one pallet."] } }, { p: "linenCart", at: [17.35, 25], r: -90, solid: [1.3, 0.8] },
    { p: "csFloorBot", v: { run: 7 }, at: [15.4, 22.4], r: 90 },
    // The lofts either side of the loading corridor: lost property on one, retired attractions on the other.
    { ...rug(6.5, 19, 4.8, 3.8, 0x3a3f4c, 0x20242e, "deco"), y: 0.37 }, { ...rug(23.4, 19, 4.8, 3.8, 0x4a2a34, 0x2a161e, "deco"), y: 0.37 },
    { p: "csLostSegment", at: [6.4, 18.4], y: 0.37, r: 8 }, { p: "stockPallet", v: { v: 1 }, at: [5, 19.8], y: 0.37, r: 90 }, { p: "goldenDice", s: 0.55, at: [8, 18.2], y: 0.37 }, { p: "linenCart", v: { c: 0xb3463a }, at: [7.6, 20], y: 0.37, r: 12 }, { p: "stockPallet", at: [4.9, 18], y: 0.37 },
    { p: "slot", v: { kind: "neon", stool: false }, at: [22, 19], y: 0.37, r: -14 }, { p: "slot", v: { kind: "reef", stool: false }, at: [23.1, 19.3], y: 0.37, r: 9 }, { p: "guardianLion", v: { h: 0.3 }, at: [24.7, 19], y: 0.37, r: -20 }, { p: "stockPallet", v: { v: 1 }, at: [21.6, 20.4], y: 0.37 },
    beam(6.4, 18.8, 1.8, 0xffd9a8, 0.07), beam(23.4, 19, 1.8, 0xd8e8ff, 0.07),
    // Above it all, on the wall tops: decking, ventilation, and whatever was put down up there.
    ...[[1.9, 17, 3.6, 18], [6.4, 22.9, 5, 3.6], [4.8, 6, 7.2, 9.6]].flatMap(([x, z, w, d]) => [x, 30 - x].map((at) => ({ p: "csRoofDeck", v: { w, d }, at: [at, z], y: 3.1 }))),
    ...[[7.4, 22.6, 0, 8], [22.6, 22.6, 180, 8], [10, 6.2, 90, 9], [20, 6.2, -90, 9], [2.2, 15.6, 90, 9], [27.8, 15.6, -90, 9]].map(([x, z, r, len]) => ({ p: "csRoofDuct", v: { len }, at: [x, z], y: 3.1, r })),
    { p: "stockPallet", v: { v: 1 }, at: [9.8, 24.6], y: 3.1, r: 14 }, { p: "stockPallet", at: [20.4, 24.8], y: 3.1, r: -12 }, { p: "stockPallet", at: [7, 9.4], y: 3.1, r: 8 }, { p: "stockPallet", v: { v: 1 }, at: [22.8, 9.2], y: 3.1, r: -6 },
    // Strip lights. One of them has been reported.
    { p: "csBatten", at: [15, 7] }, { p: "csBatten", at: [9, 14.6] }, { p: "csBatten", v: { bad: true }, at: [15.4, 14.4] }, { p: "csBatten", at: [22, 14.6] }, { p: "csBatten", at: [15.4, 19] }, { p: "csBatten", at: [15.4, 24] },
    { p: "csLitter", v: { w: 2, d: 5, n: 24, kind: "tickets" }, at: [16, 20] },
  ],
  signs: [
    { text: "Count Room", at: [7.4, 2.62, 12.3], h: 0.42, style: "ui", color: 0xffd24a },
    { text: "Smile, you are on stage", at: [21.6, 2.72, 12.1], h: 0.3, style: "ui", color: 0xbfe6ff },
  ],
  crowd: [
    { at: [21.7, 15.4], r: 60, pose: "sit", look: STAFF(0x8fb8b0) }, { at: [23.5, 14.4], r: -110, pose: "sit", look: STAFF(0x6b1d34, "valet") }, { at: [22.9, 13.75], r: -20, pose: "talk", look: STAFF(0xf4f0ea, "chef") },
    { at: [16.4, 7.2], r: 90, pose: "point", look: STAFF(0xf25c8a, "showgirl") }, { at: [20.2, 13.3], r: 180, look: STAFF(0x2c2434, "concierge") }, { at: [24.1, 13.35], r: 180, pose: "look_up", look: STAFF(0x8fb8b0) },
    { at: [14.3, 9.8], r: 140, pose: "phone", look: { ...STAFF(0x6b1d34, "valet"), carry: "phone" } }, { at: [14.25, 21], r: -90, pose: "point", look: STAFF(0x24406e) }, { at: [14.9, 21.7], r: -110, pose: "talk", look: STAFF(0xf4f0ea, "chef") },
    { path: [[15.8, 26], [15.8, 17], [15, 9.4], [15.8, 17]], look: STAFF(0x8fb8b0) }, { path: [[10.8, 16.4], [17.6, 16.4]], look: STAFF(0x3a4a5e) }, { path: [[14.4, 26], [15.8, 21.6], [15.4, 20], [14.4, 17.2], [14.2, 11.2], [14.4, 17.2], [15.4, 20], [15.8, 21.6]], pose: "tray", look: { outfit: "cocktail", color: 0xb3263e, carry: "tray" } },
  ],
};

export const CASINO_ROOMS = { main_resort, casino_floor_south, race_sports_book, high_limit_salon, foundation_room, staff_corridor };
