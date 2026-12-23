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

const main_resort = {
  theme: { base: "casino" },
  noSconce: [[2, 10, 2, 2], [18, 27, 2, 2]],
  npcs: {
    cashier_carmen: { x: 5, y: 2, direction: "down" },
    high_limit_host: { x: 12, y: 4, direction: "down" },
    security_sam: { x: 18, y: 4, direction: "down", schedule: { dawn: { x: 11, y: 6 }, midday: { x: 20, y: 19 }, dusk: { x: 18, y: 4 }, late: { x: 8, y: 20 } } },
    shop_clerk: { x: 10, y: 21, direction: "down" },
    spinster_sal: { x: 25, y: 12, direction: "left", schedule: null },
  },
  props: [
    // North wall: cage, high-limit gate, machines.
    { p: "cashierCage", v: { w: 7 }, at: [5.6, 3], solid: [7.2, 2], use: { npc: "cashier_carmen", prompt: "Cash out" } },
    { p: "velvetDrape", v: { w: 1.1, tie: -1 }, at: [10.2, 2.05] }, { p: "velvetDrape", v: { w: 1.1, tie: 1 }, at: [13.4, 2.05] },
    { p: "casinoPainting", v: { art: "sunset", w: 1.5, h: 1 }, at: [11.8, 2] },
    { p: "velvetDrape", v: { w: 0.55 }, at: [14.22, 1.95] }, { p: "velvetDrape", v: { w: 0.55 }, at: [16.78, 1.95] },
    { p: "guardianLion", at: [13.1, 3], solid: [0.9, 0.9] }, { p: "guardianLion", at: [17.9, 3], solid: [0.9, 0.9] },
    rug(15.5, 4.6, 2, 4.4, 0x6b1430, 0xd9a24c, "runner"),
    { p: "rope", v: { n: 3 }, at: [13.6, 5], r: 90, solid: [2, 0.5] }, { p: "rope", v: { n: 3 }, at: [17.4, 5], r: 90, solid: [2, 0.5] },
    ...slotRow(19.5, 2.5, 7, 0, { offset: 1 }),
    { p: "slotCrown", v: { w: 7, text: "Fortune Row", c: 0xffb04a, bg: ["#6a1424", "#2a0612"] }, at: [23, 2.16] },
    // West: jackpot carousel and wall machines either side of the sports book door.
    ...slotCarousel(4.6, 9.4, { c: 0xffc24a }),
    { p: "casinoPainting", v: { art: "ace", w: 2, h: 1.1 }, at: [2, 8.6], r: 90 },
    ...slotRow(2.5, 16.6, 4, 90, { offset: 3 }), palm(2.7, 13),
    // East.
    ...slotRow(27.5, 5.4, 7, -90, { offset: 1 }), ...slotRow(27.5, 17, 4, -90, { offset: 4 }),
    ...slotIsland(23.2, 9.6, 2, "Tiki Gold", { offset: 5, c: 0x8af070, bg: ["#1f6a34", "#062a14"] }),
    // Table pit: dealers stand north of their tables.
    divider(10.6, 7.5), divider(20.4, 7.5), divider(10.6, 17.5), divider(20.4, 17.5),
    { p: "slotCrown", v: { w: 3, text: "Table Games", c: 0xff6a4a }, at: [10.6, 7.42] },
    { p: "slotCrown", v: { w: 3, text: "Table Games", c: 0xff6a4a }, at: [20.4, 7.42] },
    { p: "pitPodium", at: [15.5, 9.3], solid: [1.2, 0.7], use: { prompt: "Pit rules", speaker: "Pit rules", say: ["Blackjack pays 3 to 2. Advice pays nothing.", "Tonight's limits: $25 to whatever you told yourself in the car.", "Phones off the rail. Elbows optional."] } },
    { p: "blackjackTable", v: { felt: "teal" }, at: [15.5, 12.75], solid: [2.6, 1.4], use: { npc: "pit_blackjack", prompt: "Play blackjack" } },
    { p: "pokerTable", at: [11.5, 16.05], solid: [3, 1.6], use: { npc: "pit_holdem", prompt: "Sit in" } },
    { p: "rouletteTable", at: [19.4, 16.05], solid: [3.4, 1.6], use: { npc: "pit_roulette", prompt: "Play roulette" } },
    { p: "crapsTable", at: [11.4, 11.95], solid: [3.6, 1.6], use: { npc: "stickman_stan", prompt: "Shoot craps" } },
    { p: "blackjackTable", v: { felt: "wine" }, at: [19.5, 11.95], solid: [2.6, 1.4], use: { prompt: "Play blackjack", encounter: "blackjack" } },
    { p: "goldenDice", at: [15.4, 16.2], solid: [1.8, 1.8], use: { prompt: "Rub the dice", say: ["Cold. Heavy. Eleven, if you count the way tourists count.", "A plaque reads: DO NOT RUB THE DICE.", "Worn smooth by ten thousand people who then lost."] } },
    // Lobby side: Betty's, guest services, the car.
    { p: "bettyDiner", at: [3.02, 23.5], solid: [1.9, 5] },
    { p: "casinoDesk", v: { w: 2.6, title: "GUEST SERVICES" }, at: [10.5, 22.6], solid: [3.2, 0.8], use: { npc: "shop_clerk", prompt: "Guest services" } },
    rug(9.2, 25.4, 5, 2.6, 0x17404a, 0xd9a24c), sofa(9.2, 24.6, 0, 2.6, 0x1f6a70), sofa(7.1, 25.7, 90, 1, 0x1f6a70), sofa(11.3, 25.7, -90, 1, 0x1f6a70), cocktail(9.2, 25.8),
    { p: "prizeCar", at: [21.6, 23], solid: [4.2, 4.2], use: { prompt: "Enter the draw", say: ["You fill in a slip. The box is already full of slips.", "Winner must be present, solvent and over 21.", "It has been turning since 1999. Nobody has the keys."] } },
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
    { at: [19.5, 10.85], pose: "deal", look: { ...DEALER, color: 0x6b1d34 } },
    { at: [14.3, 14.2], r: 170, pose: "sit" }, { at: [21, 12.9], r: -120, pose: "sit" }, { at: [22, 3.3], r: 180, pose: "sit" },
    { at: [26.75, 8.9], r: 90, pose: "sit" }, { at: [5.6, 11.1], r: 210, pose: "sit" }, { at: [10.2, 13.6], r: 180, pose: "cheer" }, { at: [12.2, 13.6], r: 180, pose: "drink" },
    { at: [8.7, 24.75], pose: "sit", y: 0.1 }, { at: [19, 26.1], r: 160, pose: "wave" },
    { path: [[7.4, 18.6], [23.2, 18.6], [23.2, 6.4], [7.4, 6.4]] }, { path: [[14.6, 26], [14.6, 19.4]] }, { path: [[24.7, 19.4], [24.7, 25.5], [17, 25.4], [17, 19.4]] },
  ],
};

const casino_floor_south = {
  theme: { base: "casino", cove: 0x4ad8d0, ambient: { intensity: 1.0 } },
  noSconce: [[5, 12, 2, 2], [18, 25, 2, 2]],
  npcs: {
    pavilion_paula: { x: 21, y: 4, direction: "down" },
    arena_alex: { x: 9, y: 3, direction: "down" },
    slot_tech_tessa: { x: 7, y: 12, direction: "right" },
    cocktail_cora: { x: 15, y: 23, direction: "down", schedule: null },
  },
  props: [
    // North-east: the derby under its tote board.
    { p: "casinoLed", v: { w: 5.4, h: 1.7, y: 1.75, art: "tote", c: 0x7af0a0 }, at: [21.5, 2] },
    rug(21.3, 6.6, 7.6, 5, 0x14402a, 0xd9a24c),
    { p: "derbyMachine", at: [21.3, 6.4], solid: [5, 2.8], use: { npc: "pavilion_paula", prompt: "Bet the derby" } },
    // North-west: the dressage simulcast.
    { p: "casinoLed", v: { w: 4.4, h: 1.75, y: 1.75, art: "dressage" }, at: [9, 2] },
    { p: "dressageRing", at: [9, 5.4], solid: [3.2, 1.8], use: { npc: "arena_alex", prompt: "Judge the test" } },
    sofa(8, 7.7, 180, 1.6, 0x24406e), sofa(10.4, 7.7, 180, 1.6, 0x24406e),
    { p: "velvetDrape", v: { w: 1, c: 0x17606a, tie: -1 }, at: [13.2, 2.05] }, { p: "velvetDrape", v: { w: 1, c: 0x17606a, tie: 1 }, at: [17.8, 2.05] },
    palm(12.8, 3.6), palm(18.1, 3.6),
    // West machines.
    ...slotRow(2.5, 3, 6, 90, { offset: 2 }), ...slotIsland(4.8, 6, 2, "Lucky 7s", { offset: 4, c: 0xff5a4a, bg: ["#8a1424", "#2a0612"] }),
    ...slotCarousel(4.5, 13.5, { c: 0x4ae4e8, text: "REEF RICHES", amount: "$88,240" }, 1),
    { p: "casinoPainting", v: { art: "reef", w: 2.4, h: 1.2 }, at: [2, 13.4], r: 90 },
    ...slotRow(2.5, 17.4, 3, 90, { offset: 0 }),
    // Second pit.
    { p: "blackjackTable", v: { felt: "navy" }, at: [11.6, 11.9], solid: [2.6, 1.4], use: { prompt: "Play blackjack", encounter: "blackjack" } },
    { p: "rouletteTable", v: { felt: "teal" }, at: [19.4, 12.3], solid: [3.4, 1.6], use: { prompt: "Play roulette", encounter: "roulette" } },
    { p: "pokerTable", v: { felt: "green" }, at: [11.6, 16], solid: [3, 1.6], use: { prompt: "Sit in", encounter: "holdem" } },
    { p: "blackjackTable", v: { felt: "green" }, at: [19.4, 15.9], solid: [2.6, 1.4], use: { prompt: "Play blackjack", encounter: "blackjack" } },
    { p: "jackpotTower", v: { c: 0xff6ad0, text: "SOUTH SEAS", amount: "$512,900" }, at: [15.5, 13.6], solid: [1.4, 1.4], use: { prompt: "Read the meter", say: ["It goes up while you watch. That is all it does.", "Last hit: a Tuesday. Nobody remembers which."] } },
    divider(11, 18.6), divider(20, 18.6),
    // East: the wheel and a wall of reels.
    { p: "bigSixWheel", at: [24.4, 11.3], solid: [1.8, 0.8], use: { prompt: "Spin the wheel", say: ["It lands on 1. It always lands on 1.", "You feel the star slot slow down, consider you, and move on.", "House edge: yes."] } },
    ...slotRow(27.5, 9.6, 8, -90, { offset: 3 }),
    ...slotIsland(23.4, 15.4, 2, "Neon Nights", { offset: 3, c: 0xff6ad0, bg: ["#7a1f6a", "#240630"] }),
    // Cora's ring, with a lounge either side.
    rug(15.5, 23.5, 6, 5.4, 0x4a1226, 0xd9a24c),
    { p: "cocktailRing", at: [15.5, 23.5], solid: [3.4, 3.4], use: { npc: "cocktail_cora", prompt: "Order a drink" } },
    rug(7.4, 22.6, 5.4, 3.4, 0x17404a, 0xe0b060), sofa(7.4, 21.3, 0, 2.6, 0x1f6a70), sofa(5.4, 22.9, 90, 1, 0x1f6a70), sofa(9.4, 22.9, -90, 1, 0x1f6a70), cocktail(7.4, 22.8),
    rug(23.4, 22.6, 5.4, 3.4, 0x3a1444, 0xe08ab0), sofa(23.4, 21.3, 0, 2.6, 0x7a2a5a), sofa(21.4, 22.9, 90, 1, 0x7a2a5a), sofa(25.4, 22.9, -90, 1, 0x7a2a5a), cocktail(23.4, 22.8),
    { p: "kiosk", v: { title: "REWARDS" }, at: [4.2, 26.1], r: 0, solid: [0.8, 0.7], use: { prompt: "Check rewards", encounter: "stats" } },
    divider(8.6, 26.2), divider(22.4, 26.2), blooms(12.3, 26.3), blooms(18.7, 26.3), palm(2.8, 26.3), palm(26.9, 26.3), palm(2.8, 21.4), palm(26.9, 21.2),
    { p: "casinoConsole", v: { item: "orchid" }, at: [27.6, 25], r: -90, solid: [0.9, 0.5] },
  ],
  signs: [
    { text: "Dressage", at: [9, 2.88, 2.12], h: 0.4, style: "caps", color: 0xbfe6ff },
    { text: "Pavilion Derby", at: [21.5, 2.86, 2.12], h: 0.4, style: "caps" },
    { text: "The Shoppes", at: [2.1, 2.3, 21.2], r: 90, h: 0.46, style: "caps" },
    { text: "House of Blues", at: [27.9, 2.3, 20.8], r: -90, h: 0.4, style: "caps", color: 0x9ac8ff },
    { text: "Arena", at: [27.9, 2.3, 5.6], r: -90, h: 0.4, style: "caps", color: 0xffb08a },
  ],
  crowd: [
    { at: [11.6, 10.8], pose: "deal", look: { ...DEALER, color: 0x24406e } }, { at: [20, 11], pose: "deal", look: { ...DEALER, color: 0x155a36 } },
    { at: [11.6, 14.9], pose: "deal", look: { ...DEALER, color: 0x1c1a24 } }, { at: [19.4, 14.8], pose: "deal", look: { ...DEALER, color: 0x6b1d34 } },
    { at: [19.9, 8.4], r: 180, pose: "cheer" }, { at: [22.4, 8.3], r: 180, pose: "sit" }, { at: [10.1, 13], r: 150, pose: "sit" }, { at: [24, 12.6], r: 180, pose: "cheer" },
    { at: [6.9, 21.45], pose: "sit", y: 0.1 }, { at: [23.9, 21.45], pose: "sit", y: 0.1 }, { at: [17.5, 22.7], r: -110, pose: "drink" }, { at: [13.4, 24.4], r: 110, pose: "drink" },
    { path: [[7.6, 19.5], [22.6, 19.5], [22.6, 9.4], [15.4, 9.4]] }, { path: [[14.5, 4], [14.5, 11], [16.7, 11], [16.7, 4]] },
  ],
};

const tier = (x, z, n, t) => ({
  p: "reclinerTier", v: { n, tier: t }, at: [x, z], solid: [n * 1.3 + 0.2, 1.8],
  use: { prompt: "Take a recliner", say: ["It reclines further than your bankroll.", "The previous guest left a parlay slip. Eleven legs. One survived.", "From here you can watch nine games and regret eight."] },
});

const race_sports_book = {
  theme: {
    base: "wood", wallHeight: 4.1, cove: 0x4ab8ff, sconce: null,
    floors: { CARPET: "hotelCarpet", LOBBY: "blackMarble" },
    ambient: { sky: 0xcfe0ff, ground: 0x2a2438, intensity: 1.0 },
  },
  npcs: {
    bookie_blake: { x: 14, y: 4, direction: "down", schedule: null },
    stable_hand_stu: { x: 25, y: 20, direction: "down" },
  },
  props: [
    // The wall.
    { p: "casinoLed", v: { w: 5.6, h: 2.4, y: 2.2, art: "odds" }, at: [6.9, 2] },
    { p: "casinoLed", v: { w: 9.4, h: 2.6, y: 2.3, art: "gridiron" }, at: [15, 2] },
    { p: "casinoLed", v: { w: 5.6, h: 2.4, y: 2.2, art: "futures" }, at: [23.1, 2] },
    { p: "casinoColumn", v: { h: 4, c: 0x1a2432, glow: 0x4ab8ff }, at: [2.9, 2.6], solid: [0.7, 0.7] }, { p: "casinoColumn", v: { h: 4, c: 0x1a2432, glow: 0x4ab8ff }, at: [27.1, 2.6], solid: [0.7, 0.7] },
    { p: "bettingCounter", v: { w: 4, title: "PREDICTIONS", c: 0x7ae0f0 }, at: [10.9, 5.5], solid: [4, 0.8], use: { prompt: "Predict the future", encounter: "predictions" } },
    { p: "bettingCounter", v: { w: 4, title: "SPORTS BETS", c: 0xffc24a }, at: [15, 5.5], solid: [4, 0.8], use: { npc: "bookie_blake", prompt: "Place a bet" } },
    { p: "bettingCounter", v: { w: 4, title: "RACING", c: 0x7af0a0 }, at: [19.1, 5.5], solid: [4, 0.8], use: { prompt: "Bet the ponies", encounter: "horse_racing" } },
    staffOnly(15, 3.9, 12.2, 2.2),
    { p: "trophyCase", at: [5.6, 4.6], solid: [2.4, 0.7], use: { prompt: "Admire trophies", say: ["Third place, 1994 employee softball. Insured for more than you are.", "One cup is engraved: 'PARTICIPATED'."] } }, { p: "trophyCase", at: [24.4, 4.6], solid: [2.4, 0.7] },
    // Stadium seating, each row a step higher.
    ...[6.3, 15, 23.7].flatMap((x) => [tier(x, 9.4, 4, 0), tier(x, 12.4, 4, 1)]),
    tier(6.3, 15.4, 4, 2),
    ...[[12.9, 15.7], [15, 16.3], [17.1, 15.7]].flatMap(([x, z]) => [cocktail(x, z), { p: "stool", v: { c: 0x24406e }, at: [x - 0.62, z + 0.3], r: 115 }, { p: "stool", v: { c: 0x24406e }, at: [x + 0.62, z + 0.3], r: -115 }]),
    { p: "kiosk", v: { title: "WAGERS", c: 0x4ab8ff, line: "Bet anyway" }, at: [8.3, 7.1], solid: [0.8, 0.7], use: { prompt: "Quick bet", encounter: "sportsbook" } },
    { p: "kiosk", v: { title: "WAGERS", c: 0x4ab8ff, line: "Bet anyway" }, at: [21.7, 7.1], solid: [0.8, 0.7], use: { prompt: "Quick bet", encounter: "sportsbook" } },
    // South-west: show jumping.
    rug(6.6, 21.4, 7, 6.2, 0x1c3a5a, 0xd9a24c),
    { p: "casinoLed", v: { w: 5.2, h: 1.9, y: 1.95, art: "jumper", stand: true }, at: [6.6, 18.9], solid: [4.8, 0.6] },
    { p: "jumpingHorse", at: [6.6, 21.3], solid: [3.4, 1.9], use: { prompt: "Ride the round", encounter: "jumper" } },
    // South-east: the paddock.
    rug(23.6, 20.4, 7, 4.8, 0x5a3a20, 0xd8b070),
    { p: "stableRow", at: [23.6, 18.7], solid: [6, 1.6], use: { npc: "stable_hand_stu", prompt: "Visit the stables" } },
    { p: "tackCorner", at: [21.2, 21.4], solid: [1.7, 0.8], use: { prompt: "Check the tack", say: ["Saddle, bucket, two apples. One apple is now evidence.", "The hay costs more per pound than the buffet."] } },
    // Settling-up lounge.
    rug(15, 22.4, 6.4, 4.4, 0x24304e, 0xd9a24c), sofa(15, 20.6, 0, 2.8, 0x7a2a24), sofa(12.6, 22.4, 90, 2, 0x7a2a24), sofa(17.4, 22.4, -90, 2, 0x7a2a24), cocktail(14.4, 22.5), cocktail(15.7, 22.5),
    divider(8, 26.2, 4), divider(22, 26.2, 4), divider(15, 26.4, 3), blooms(3.4, 24.6), blooms(26.6, 24.6), palm(2.8, 26.3), palm(27, 26.3), palm(2.9, 7), palm(27, 7), blooms(11.6, 19), blooms(18.4, 19),
  ],
  signs: [
    { text: "Show Jumping", at: [6.6, 3.3, 19.1], h: 0.5, tilt: -18, style: "caps", back: 0x1c3a5a },
    { text: "Mandalay Stables", at: [23.6, 3.2, 18.1], h: 0.62, tilt: -18, style: "caps", back: 0x1f3a30 },
    { text: "Casino Floor", at: [27.9, 2.5, 12.8], r: -90, h: 0.4, style: "caps" },
  ],
  crowd: [
    { at: [10.9, 4.6], look: { ...DEALER, color: 0x2a3a5e } }, { at: [19.1, 4.6], look: { ...DEALER, color: 0x155a36 } },
    { at: [4.4, 9.4], r: 180, pose: "sit", y: 0.24 }, { at: [14.4, 12.4], r: 180, pose: "sit", y: 0.4 }, { at: [21.8, 9.4], r: 180, pose: "sit", y: 0.24 }, { at: [24.4, 12.4], r: 180, pose: "sit", y: 0.4 }, { at: [6.9, 15.4], r: 180, pose: "sit", y: 0.56 },
    { at: [16.2, 7.2], r: 180, pose: "drink" }, { at: [12, 7.3], r: 180, pose: "cheer" }, { at: [15.4, 20.75], pose: "sit", y: 0.1 }, { at: [9.4, 23.4], r: 210, pose: "cheer" }, { at: [22.4, 22.6], r: 160 },
    { path: [[19, 17.6], [11, 17.6], [11, 24.6], [19, 24.6]] }, { path: [[26.8, 16.8], [18.9, 17], [18.9, 8.2], [26.8, 8]] },
  ],
};

const highSlots = (x, z, n, r, step = 1.15) => Array.from({ length: n }, (_, i) => {
  const kind = ["roller", "noir", "emerald"][i % 3];
  return { p: "highSlot", v: { kind }, at: [x, z + i * step], r, solid: [1.1, 0.9], use: { prompt: "Play high limit", encounter: "slots_high_roller" } };
});

const high_limit_salon = {
  theme: {
    base: "casino", wallHeight: 3.7, floors: { FELT: "casinoCarpet" },
    key: { intensity: 1.25 }, ambient: { sky: 0xffdcc0, ground: 0x4a1c28, intensity: 0.85 },
  },
  noSconce: [[6, 24, 3, 3]],
  npcs: {
    salon_cage: { x: 9, y: 3, direction: "down" },
    salon_pit_boss: { x: 13, y: 20, direction: "down" },
  },
  props: [
    { p: "cashierCage", v: { w: 4, text: "PRIVATE CAGE", c: 0x1f5a4a }, at: [9.2, 4], solid: [4.2, 2], use: { npc: "salon_cage", prompt: "Private cage" } },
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
    { p: "casinoPainting", v: { art: "derby", w: 2.4, h: 1.3 }, at: [6, 20.2], r: 90 }, { p: "casinoPainting", v: { art: "lilies", w: 2.4, h: 1.3 }, at: [24, 20.2], r: -90 },
    { p: "casinoConsole", v: { item: "orchid" }, at: [6.4, 20.2], r: 90, solid: [0.9, 0.5] }, { p: "casinoConsole", at: [23.6, 20.2], r: -90, solid: [0.9, 0.5] },
    { p: "casinoConsole", at: [23.6, 26.2], r: -90, solid: [0.9, 0.5] }, blooms(13.2, 26.3), blooms(17.8, 26.3), palm(6.7, 26.3), palm(6.8, 7.4), palm(23.2, 8.2),
  ],
  signs: [
    { text: "Foundation Room", at: [15.5, 3.35, 3.2], h: 0.5, style: "caps", color: 0xffb0c8 },
  ],
  crowd: [
    { at: [11.2, 7.55], pose: "deal", look: { ...DEALER, color: 0x1c1a24 } }, { at: [19.8, 7.55], pose: "deal", look: { ...DEALER, color: 0x1c1a24 } }, { at: [11.6, 14.7], pose: "deal", look: { ...DEALER, color: 0x1c1a24 } }, { at: [20, 14.7], pose: "deal", look: { ...DEALER, color: 0x1c1a24 } },
    { at: [21.4, 3.85], pose: "serve", look: { ...DEALER, color: 0x5a1426 } }, { at: [10.05, 22.35], r: -20, pose: "sit", y: 0.05, theme: "formal", look: { outfit: "tux" } },
    { at: [11.2, 10.3], r: 180, pose: "sit", theme: "formal", look: { outfit: "tux" } }, { at: [20.7, 10.1], r: 200, pose: "sit", theme: "formal", look: { outfit: "suit" } }, { at: [15.5, 14.9], r: 180, pose: "sit", theme: "formal", look: { outfit: "gown" } }, { at: [21.3, 21.95], pose: "sit", y: 0.1, theme: "formal", look: { outfit: "tux" } }, { at: [22.1, 5.6], r: 180, pose: "drink", theme: "formal", look: { outfit: "suit" } },
    { path: [[15, 26], [15, 19.2], [16.6, 19.2], [16.6, 26]], theme: "formal" }, { path: [[8.7, 6.4], [21, 6.4], [21, 6.9], [8.7, 6.9]], theme: "formal" },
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
    base: "wood", wallHeight: 3.9, cove: 0xff8a4a, sconce: 0xff9a50, door: 0xffa860,
    floors: { VIP: "blackMarble", FELT: "parquet", GLASS: "blackMarble" },
    key: { color: 0xffb890, intensity: 1.2 }, ambient: { sky: 0xe0b0d0, ground: 0x5a2424, intensity: 1.0 },
  },
  noSconce: [[3, 27, 3, 4]],
  npcs: {
    host_alexandra: { x: 18, y: 22, direction: "down" },
    whale_whitney: { x: 11, y: 15, direction: "right" },
    whale_warren: { x: 24, y: 12, direction: "left" },
  },
  props: [
    // The view, sixty-three floors of it.
    ...[0, 1, 2, 3].map((i) => ({ p: "skylineBay", v: { i, n: 4, w: 3.6, h: 3.6 }, at: [10.1 + i * 3.6, 3.02] })),
    { p: "gothicHearth", v: { h: 3.6 }, at: [5, 3.35], solid: [3.7, 1.7], use: { prompt: "Warm your hands", say: ["Real fire, real stone, sixty-three floors up. Someone signed a form.", "Members have been known to burn losing tickets here. Quietly."] } },
    { p: "velvetDrape", v: { w: 1.3, h: 3.6, c: 0x4a1030, tie: -1 }, at: [7.6, 3.1] }, { p: "velvetDrape", v: { w: 0.9, h: 3.6, c: 0x4a1030, tie: 1 }, at: [22.9, 3.1] },
    { p: "carvedBuddha", at: [15.5, 5.2], solid: [2.4, 1.6], use: { prompt: "Make a wish", say: ["The candle leans toward you, then thinks better of it.", "He has heard every bet in this building. He is still smiling.", "You ask for nothing. It feels expensive."] } },
    { p: "candelabrum", at: [13.4, 5.4], solid: [0.5, 0.5] }, { p: "candelabrum", at: [17.6, 5.4], solid: [0.5, 0.5] },
    ...[[9.4, 0xff8a3a], [11.8, 0xf25c8a], [19.2, 0xf25c8a], [21.6, 0xff8a3a]].map(([x, c]) => ({ p: "moorLantern", v: { c }, at: [x, 4.4], y: 2.7 })),
    { p: "bar", v: { w: 3.6, shelf: true, c: 0x3a1a14, glow: 0xff8a4a }, at: [25.1, 4.55], solid: [3.6, 0.8], use: { prompt: "Order a drink", encounter: "bar_foundation" } }, staffOnly(25.1, 3.6, 3.6, 0.9),
    ...[23.8, 24.7, 25.6, 26.4].map((x) => ({ p: "stool", v: { c: 0x4a1030 }, at: [x, 5.5], r: 180 })),
    // Lounges.
    ...lounge(6, 8.6, 0x5a1428),
    rug(15.5, 11.6, 7.6, 4.6, 0x3a1028, 0xe0a850),
    { p: "tuftedSofa", v: { w: 3.2, c: 0x173a44 }, at: [15.5, 9.8], solid: [3.2, 1], use: { prompt: "Sink in", say: ["The sofa accepts you as a member, provisionally.", "Horsehair, brass tacks, and the shape of a senator."] } },
    { p: "tuftedSofa", v: { w: 2.2, c: 0x173a44 }, at: [12.5, 11.8], r: 90, solid: [2.2, 1] }, { p: "tuftedSofa", v: { w: 2.2, c: 0x173a44 }, at: [18.5, 11.8], r: -90, solid: [2.2, 1] },
    { p: "carvedLowTable", v: { w: 2, d: 1 }, at: [15.5, 11.7], solid: [2, 1] },
    ...lounge(7.4, 17.4, 0x6a3a14, { rugC: 0x173a34 }), ...lounge(22.6, 17.8, 0x4a1a4a, { rugC: 0x2a1434, c2: 0xe08ab0 }),
    { p: "pokerTable", v: { felt: "wine" }, at: [15.4, 17.2], solid: [3, 1.6], use: { prompt: "Sit in", encounter: "holdem" } },
    // Warren's machines.
    ...highSlots(26.4, 11.4, 2, -90, 1.25), { p: "casinoColumn", v: { h: 3, c: 0x7a3a24 }, at: [26.5, 9.6], solid: [0.7, 0.7] }, { p: "casinoColumn", v: { h: 3, c: 0x7a3a24 }, at: [26.5, 14.6], solid: [0.7, 0.7] },
    { p: "casinoPainting", v: { art: "lilies", w: 2, h: 1.2 }, at: [3, 13.4], r: 90 }, { p: "casinoConsole", at: [3.4, 13.4], r: 90, solid: [0.9, 0.5] },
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
    { path: [[14.8, 26], [14.8, 20.2], [10.4, 19.6], [10.4, 14.2], [20.4, 14.4], [20.4, 20]], theme: "formal" },
  ],
};

const STAFF = (color, outfit = "polo") => ({ outfit, color });

const staff_corridor = {
  theme: { base: "service", floors: { CARPET: "concrete" } },
  noSconce: [[4, 26, 0, 20]],
  npcs: {
    count_room_cal: { x: 6, y: 13, direction: "down" },
    janitor_joe: { x: 16, y: 12, direction: "down" },
  },
  props: [
    // Freight end.
    { p: "freightLift", at: [15, 4.02], solid: [3.2, 0.4], use: { prompt: "Call the lift", say: ["It arrives, considers you, and leaves.", "FREIGHT ONLY. You weigh it up."] } },
    { ...rug(15, 5.4, 4.4, 1.9, 0xf0b428, 0x1c1a20, "hazard") },
    { p: "stockPallet", at: [12.9, 6.9], r: 90, solid: [1.3, 1.1], use: { prompt: "Read the labels", say: ["Cards, dice, tiny umbrellas. The whole economy on one pallet."] } }, { p: "stockPallet", v: { v: 1 }, at: [12.9, 8.8], r: 90, solid: [1.3, 1.1] },
    { p: "showgirlRail", at: [17.4, 7.4], r: -70, solid: [2.1, 0.7], use: { prompt: "Try the plumes", say: ["Somebody's name is sewn in. Somebody's glitter is everywhere.", "The tuxedo is a clip-on. All the way down."] } }, { p: "linenCart", at: [17, 10], r: 90, solid: [1.3, 0.8] },
    { p: "linenCart", v: { c: 0xb3463a }, at: [12.8, 10.6], r: 90, solid: [1.3, 0.8] },
    // Count room.
    { p: "countRoom", at: [7.4, 13.5], solid: [6, 3], use: { npc: "count_room_cal", prompt: "Count room" } },
    { ...rug(7.4, 15.8, 6, 1.2, 0xf0b428, 0x1c1a20, "hazard") },
    { p: "noticeBoard", v: { w: 1.3, v: 1 }, at: [11.2, 12] },
    // Staff side.
    { p: "staffLockers", at: [19.4, 12.35], solid: [2.5, 0.6], use: { prompt: "Peek in a locker", say: ["A clip-on tie, a self-help book, a second self-help book.", "Taped inside: a photo of a beach. Not ours."] } },
    { p: "timeClock", at: [21.55, 12.02], solid: [1.4, 0.4], use: { prompt: "Punch in", encounter: "staff_manifest" } },
    { p: "noticeBoard", v: { w: 1.9 }, at: [23.4, 12] },
    { p: "vendingMachine", at: [25.25, 12.45], solid: [1.1, 0.8], use: { prompt: "Try the machine", say: ["It takes your dollar and hums, satisfied.", "B4 turns, holds, and does not let go. Nobody has ever had B4.", "A note: OWES JOE $4.25. The number has been revised upward."] } },
    { p: "breakTable", at: [22.6, 14.9], solid: [1.3, 1.3], use: { prompt: "Read the cards", say: ["Someone is winning at solitaire against the house. The house is Joe."] } },
    { p: "mopBucket", at: [17.6, 13.3], solid: [0.8, 0.6] },
    { p: "linenCart", v: { fold: true }, at: [11.7, 13.9], r: 90, solid: [1.3, 0.8] }, { p: "stockPallet", at: [25.3, 15.4], r: -90, solid: [1.3, 1.1] },
    // Loading corridor.
    { p: "serviceRun", v: { len: 9 }, at: [12, 22.4], r: 90 }, { p: "serviceRun", v: { len: 9 }, at: [18, 22.4], r: -90 },
    { p: "linenCart", v: { fold: true }, at: [12.75, 18.2], r: 90, solid: [1.3, 0.8] }, { p: "linenCart", v: { c: 0x2f8a6a }, at: [12.8, 20], r: 90, solid: [1.3, 0.8], use: { prompt: "Check the linen", say: ["Warm towels. For one second, everything is fine."] } },
    { p: "slot", v: { kind: "tiki", stool: false }, at: [17.3, 18.6], r: -90, solid: [1, 0.9], use: { prompt: "Try a dead machine", say: ["Tagged OUT OF ORDER. It still wins."] } }, { p: "slot", v: { kind: "sevens", stool: false }, at: [17.3, 19.7], r: -115, solid: [1, 0.9] },
    { p: "stockPallet", at: [17.2, 22], r: -90, solid: [1.3, 1.1] }, { p: "stockPallet", v: { v: 1 }, at: [12.9, 23], r: 90, solid: [1.3, 1.1] },
    { p: "linenCart", at: [17.2, 24.4], r: -90, solid: [1.3, 0.8] }, palm(12.7, 25.6, 0.8),
    { ...rug(15, 21.8, 3, 9, 0xe8d890, 0x3e3b42, "hazard") },
  ],
  signs: [
    { text: "Count Room", at: [7.4, 2.62, 12.3], h: 0.42, style: "ui", color: 0xffd24a },
    { text: "Smile, you are on stage", at: [21.6, 2.72, 12.1], h: 0.3, style: "ui", color: 0xbfe6ff },
  ],
  crowd: [
    { at: [21.7, 15.4], r: 60, pose: "sit", y: 0.12, look: STAFF(0x8fb8b0) }, { at: [23.5, 14.4], r: -110, pose: "sit", y: 0.12, look: STAFF(0x6b1d34, "valet") },
    { at: [16.4, 7.2], r: 90, look: STAFF(0xf25c8a, "cocktail") }, { at: [20.2, 13.3], r: 180, look: STAFF(0x2c2434, "concierge") },
    { path: [[15, 26], [15, 17], [15, 9.4], [15.4, 17]], look: STAFF(0x8fb8b0) }, { path: [[10.8, 16.4], [20.8, 16.4]], look: STAFF(0x3a4a5e) },
  ],
};

export const CASINO_ROOMS = { main_resort, casino_floor_south, race_sports_book, high_limit_salon, foundation_room, staff_corridor };
