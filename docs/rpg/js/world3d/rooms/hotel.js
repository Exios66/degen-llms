/** Hotel wing: arrival lobby, lift lobby, guest floor, the suite, the Delano and the spa. */
const prop = (p, at, extra = {}) => ({ p, at, ...extra });
const palm = (x, z, s = 1) => prop("planter", [x, z], { v: { kind: "palm" }, s, solid: [0.8, 0.8] });
const blooms = (x, z, c) => prop("planter", [x, z], { v: { kind: "flowers", ...(c && { c }) }, solid: [0.8, 0.8] });
const sofa = (x, z, r, c, w = 2) => prop("sofa", [x, z], { v: { w, c }, r, solid: [w, 0.8] });
const rug = (x, z, w, d, v = {}) => prop("hotelRug", [x, z], { v: { w, d, ...v } });
const chair = (x, z, r, accent) => prop("hotelLoungeChair", [x, z], { r, solid: [0.8, 0.8], ...(accent && { v: { accent } }) });
const coffee = (x, z) => prop("hotelCoffeeTable", [x, z], { solid: [0.9, 0.9] });
const look = (speaker, ...say) => ({ prompt: `Look at ${speaker.toLowerCase()}`, speaker, say });
const CLERK = { outfit: "concierge" };

/** Light in the air and on the floor, without a lamp to show for it. */
const pool = (x, z, c = 0xffd09a, r = 1.2, a = 0.1, h = 3.6) => prop("downlight", [x, z], { v: { c, r, a, h, can: false } });
const parlour = (x, z, s = 1, wide = 0.8) => prop("arrivalPalm", [x, z], { s, solid: [wide, wide] });
const garden = (x, z, r = 0, w = 4, y = 5.5) => prop("hotelHangingGarden", [x, z], { r, y, v: { w } });
const BRIDE = { outfit: "bride", color: 0xf6f0e8, accent: 0xf0907c, hairstyle: "updo", hair: 0x5a3520, skin: 0xc98d62 };
const MAID = { outfit: "bridesmaid", color: 0xe8907c, hairstyle: "wavy" };

// The wing shares one story: the wedding downstairs has mislaid its best man.
const registration_lobby = {
  theme: {
    base: "marble", wall: "arrival", upper: "arrival", ceiling: 6.5, sconce: null, doorFrames: "arrivalDoorway",
    floors: { LOBBY: "arrivalMarble", PATH: "arrivalWalk", CARPET: "arrivalMarble" }, cove: 0xf6f0e6, wash: 0.24, trim: 0xb08a4c,
    key: { color: 0xfff0dc, intensity: 1.35, dir: [-0.55, 1, 0.45], shadow: 0.8 }, ambient: { sky: 0xf2eee8, ground: 0x9a8662, intensity: 0.7 },
    pools: { strength: 0.5, every: 5 }, air: ["dust"], haze: { amount: 0.03, near: 22, far: 44 }, grade: { sat: 1.12, contrast: 1.24, shadow: 0x060402, bloom: 0.34 },
  },
  tiles: [{ tile: "WALL", x: 2, y: 2, w: 26, h: 1 }],
  npcs: { bell_desk_bruno: { x: 5, y: 7, direction: "down" } },
  props: [
    // Overhead and all round: tray ceiling, lanterns, the balcony on its lit columns.
    prop("arrivalCeiling", [15.5, 15.5], { v: { w: 27, d: 25.4, tw: 11.6, td: 17, r: 0.85, lamps: [-4.7, 0, 4.7].flatMap((z) => [[-2.1, z], [2.1, z]]) } }),
    prop("arrivalBalcony", [15, 15.5]),
    ...[8.5, 22.5].flatMap((x) => [10.5, 19.5].flatMap((z) => [prop("arrivalColumn", [x, z], { solid: [0.9, 0.9] }), prop("arrivalColumnStub", [x, z])])),
    ...[7.1, 10.05, 13.7, 17.3, 19.95, 23.1].map((x) => prop("arrivalPilaster", [x, 3])), ...[12.7, 17.0, 21.2, 25.2].flatMap((z) => [prop("arrivalPilaster", [2, z], { r: 90 }), prop("arrivalPilaster", [28, z], { r: -90 })]),
    // North: two storeys of reef behind the front desk, brass doors in each corner.
    prop("hotelAquarium", [15.5, 5.55], { v: { top: 3.15 }, solid: [10.2, 0.8], use: look("The reef", "Eleven hundred fish and one turtle.", "The turtle checked in years ago. It has late checkout.") }),
    prop("hotelDesk", [15.5, 7.25], { v: { w: 10 }, solid: [10.4, 1.8], use: { prompt: "Check in", encounter: "hotel_front_desk" } }),
    prop("arrivalDoors", [4.6, 3], { v: { text: "Group check-in" }, use: look("The brass doors", "Four doors. All four say pull.", "Three of them are push. The doorman has stopped helping.") }),
    prop("arrivalDoors", [25.5, 3], { v: { text: "Wedding party this way" } }), prop("rope", [4.6, 4.7], { v: { n: 4 }, solid: [3, 0.4] }), prop("rope", [25.5, 4.7], { v: { n: 4 }, solid: [3, 0.4] }),
    // West: bell desk, and the pile the bell desk is meant to be moving.
    prop("hotelDesk", [5.6, 8.4], { v: { w: 2.8, style: "teak", kit: "bell", title: "Bell desk" }, solid: [2.8, 1.8], use: { npc: "bell_desk_bruno", prompt: "Bell desk" } }),
    prop("hotelLuggageCart", [2.9, 11.4], { r: 70, solid: [1.5, 1.3] }), prop("hotelLuggageCart", [5.4, 11.9], { v: { load: 1 }, r: 12, solid: [1.2, 1.3] }),
    prop("hotelLuggage", [2.85, 9.2], { r: 90, solid: [1.8, 0.9] }), prop("hotelLuggage", [12.9, 9.3], { solid: [0.8, 0.6] }), prop("hotelLuggage", [3.6, 20.6], { solid: [0.8, 0.6] }), prop("hotelLuggage", [7.2, 23.2], { r: 40, solid: [0.9, 0.8] }), parlour(2.7, 6.3), parlour(2.8, 14.4, 1, 1.8),
    prop("hotelStaffBoard", [3.1, 18.7], { r: 62, solid: [1, 1], use: { prompt: "Read the staff board", encounter: "staff_manifest" } }),
    prop("hotelLuggage", [5.5, 21.5], { solid: [0.9, 0.9] }), prop("hotelLuggageHill", [5, 22.4], { solid: [2, 1], use: look("The luggage", "Everyone's bags. The bell desk calls it geology.", "The flag went up at noon. There is a base camp and a waiting list.") }),
    prop("hotelLuggageCart", [4.6, 16.6], { v: { load: 2 }, r: -30, solid: [1.6, 1.5] }), pool(5.4, 22.2, 0xffd090, 1.9, 0.12, 5),
    // East: concierge and a welcome bar.
    prop("hotelDesk", [24.6, 8.4], { v: { w: 3.4, kit: "concierge", title: "Concierge" }, solid: [3.6, 1.8], use: { prompt: "Resort directory", encounter: "guest_directory" } }),
    parlour(27.3, 6.3), prop("hotelLuggageCart", [26.8, 11.7], { v: { load: 2 }, r: -75, solid: [1.7, 1.1] }), chair(24.6, 12.2, -30, 0xd98a4a), prop("hotelConsole", [27.72, 13], { r: -90, solid: [1.6, 0.6] }),
    prop("hotelTeaBar", [27.4, 18.7], { r: -90, solid: [2.6, 0.8], use: look("The welcome bar", "Cucumber water, orange water, and a third one nobody will explain.") }),
    prop("arrivalScreen", [24.6, 18.6], { v: { rows: [["n", "Casino"], ["e", "Elevators"], ["w", "Self parking"], ["s", "Las Vegas Strip"]] }, solid: [1.05, 0.4], use: { prompt: "Read the directory", encounter: "guest_directory" } }),
    prop("arrivalScreen", [11.9, 3.55], { y: 3.1, v: { post: false, w: 2.2, rows: [["w", "Bell desk"], ["n", "Casino"]] } }), prop("arrivalScreen", [19.1, 3.55], { y: 3.1, v: { post: false, w: 2.2, rows: [["n", "Guest rooms"], ["e", "Concierge"]] } }),
    // Centre: the lion on its compass, laid in the marble.
    prop("hotelCompass", [15.5, 15.5], { use: { prompt: "Read the floor", speaker: "The compass", say: ["North, the casino. South, the Strip. West, your car.", "Whoever laid it wanted you to have every chance."], area: [11.8, 15, 12.6, 16] } }),
    prop("hotelLion", [15.5, 15.5], { solid: [2.4, 2.4] }),
    ...[11, 20].flatMap((x) => [
      rug(x, 12.1, 4.2, 3, { c: 0x6d5a42, c2: 0xa88a5c }), sofa(x, 11, 0, 0x9c5a3c, 2.4), coffee(x, 12.35), chair(x - 1.6, 12.4, 90, 0x17808a), chair(x + 1.6, 12.4, -90, 0x17808a), prop("hotelBorne", [x, 18], { v: { c: 0x9c5a3c }, solid: [2, 2] }), pool(x, 12, 0xffd8a0, 1.7),
    ]),
    prop("rope", [13.5, 10.9], { v: { n: 3 }, r: 90, solid: [3.2, 0.55] }), prop("rope", [17.5, 10.9], { v: { n: 3 }, r: 90, solid: [3.2, 0.55] }), blooms(9.75, 5.6), blooms(21.25, 5.6),
    // South: lanterns and palms from the front door to the lion.
    ...[11.6, 19.4].flatMap((x) => [prop("arrivalLamp", [x, 21.5], { solid: [0.7, 0.7] }), parlour(x, 23.6, 1.15, 2), prop("arrivalLamp", [x, 26.4], { solid: [0.7, 0.7] })]),
    // The piano plays for the wedding, which is waiting.
    rug(8.4, 24.6, 4.8, 4, { c: 0x4a1626, c2: 0x9c4a3a }),
    prop("hotelPiano", [8.6, 24.6], { solid: [2.6, 1.9], use: look("The piano", "It plays itself from six until midnight.", "It has been doing the wedding march since four. It is starting to improvise.") }), chair(4, 26.8, 130, 0xb3263e), parlour(2.7, 27.3), blooms(7.4, 27.3),
    prop("hotelWeddingArch", [21.9, 21.2], { use: { ...look("The wedding", "Flowers, a photographer, two bridesmaids, a piano that takes requests.", "No best man. He has the rings. Nobody has him."), area: [20.6, 20.9, 23.2, 21.5] } }),
    prop("hotelBalloons", [20.3, 21.4], { solid: [0.6, 0.6] }), prop("hotelBalloons", [23.6, 21.4], { solid: [0.6, 0.6] }),
    prop("hotelBalloons", [9.2, 20.4], { v: { tones: [0xf2b83a, 0x2fa09c, 0xe07a5c] }, solid: [0.6, 0.6], use: look("The balloons", "Three balloons, and a fourth string with nothing on it.", "The small person would like you to look up. Further up. It is on twenty-four by now.") }),
    prop("hotelKoiPond", [25.6, 24.6], { solid: [2.4, 2.4], use: look("The koi", "The orange one is called Marker. Nobody has ever collected on him.") }), chair(27.2, 26.8, -140), parlour(27.3, 21.3), blooms(24.4, 27.2), pool(25.6, 24.6, 0x8ff0e8, 1.6),
    prop("hotelOrchids", [13.2, 27.2], { v: { c: 0xf29ac0 }, solid: [1.6, 1.6] }), prop("hotelOrchids", [17.8, 27.2], { v: { c: 0xf29ac0 }, solid: [1.6, 1.6] }),
  ],
  crowd: [
    { at: [12.3, 6.42], look: CLERK, pose: "serve" }, { at: [15.4, 6.42], look: CLERK, pose: "phone" }, { at: [18.6, 6.42], look: CLERK, pose: "talk" },
    { at: [24.7, 7.45], look: CLERK, pose: "point" }, { at: [12.4, 9.1], r: 180, look: { carry: "suitcase" } }, { at: [18.5, 9.15], r: 180, pose: "talk" }, { at: [19.4, 9.2], r: 200, look: { carry: "bag" } },
    { at: [5.4, 13.1], r: 170, look: { outfit: "valet" } }, { at: [6.9, 20.4], r: -130, look: { outfit: "valet" }, pose: "look_up" }, { at: [10.5, 11.1], pose: "sit", y: 0.1 }, { at: [21.6, 12.4], r: -90, pose: "sit", y: 0.06 },
    { at: [19.2, 18], r: -90, pose: "sit", y: 0.06, look: { outfit: "suit" } }, { at: [11.75, 18.2], r: 80, pose: "sit", y: 0.06, look: { outfit: "polo" } },
    // The wedding, one short.
    { at: [21.5, 22.2], r: 12, look: BRIDE }, { at: [22.25, 22.2], r: -10, look: { outfit: "tux", color: 0x1c1a26, hairstyle: "swept", hair: 0x2a1c18, skin: 0xe0ac84 }, pose: "phone" }, { at: [20.2, 23.6], r: 40, look: MAID, pose: "talk" }, { at: [23.2, 22.9], r: -40, look: { ...MAID, hairstyle: "curly" }, pose: "look_up" },
    { at: [21.7, 25.6], r: 180, look: { outfit: "tourist", carry: "camera" }, pose: "photo" },
    { at: [10, 21.1], r: 30, look: { outfit: "tee", color: 0xf2b83a, height: 0.62, hat: "cap" }, pose: "look_up" }, { at: [8.6, 21.6], r: 60, look: { outfit: "polo" }, pose: "point" },
    { path: [[13, 21.8], [13, 13.6]], speed: 0.7, look: { carry: "suitcase" } }, { path: [[24.5, 16.6], [18.4, 16.7], [24.5, 16.8]], speed: 0.6 },
  ].map((g) => ({ theme: "formal", ...g })),
  signs: [
    { text: "Registration", at: [15.5, 3.62, 5.95], h: 0.66, back: 0x2c2013, glow: 3, boost: 1.2 },
  ],
};

const lift = (x, v) => prop("hotelLift", [x, 3], { v: { grand: true, ...v } });
const table = (x, z, r, c) => prop("hotelDiningTable", [x, z], { v: { c }, r, solid: [2, 1] });
const stand = (x, z, name, line, c, encounter) => prop("hotelHostStand", [x, z], { v: { name, line, c }, solid: [1, 0.7], use: { prompt: `Dine at ${name}`, encounter } });
const orchids = (x, z, v) => prop("hotelOrchids", [x, z], { ...(v && { v }), solid: [0.8, 0.8] });
const doorway = (x, r) => prop("doorway", [x, 15.5], { r });
const NAVY = 0x173a34; const EMBER = 0x5a2418; const WINE = 0x6b1d34;

const hotel_tower = {
  theme: {
    base: "hotel", wall: "hotelNoir", upper: "wood", wallHeight: 3.6, doorFrames: false, floors: { LOBBY: "hotelDeco", PATH: "hotelChevron", CARPET: "hotelDeco" },
    cove: 0xffb45a, trim: 0xd0983e, rim: 0xffb860, key: { color: 0xffe0b4, intensity: 1.2, dir: [-0.5, 1, 0.5], shadow: 0.85 }, ambient: { sky: 0xc8d4e8, ground: 0x2a3a30, intensity: 0.6 },
    pools: { strength: 0.6, every: 5 }, grade: { sat: 1.12, contrast: 1.14, shadow: 0x06100e, bloom: 0.5 },
  },
  noSconce: [[3, 26, 2, 3]],
  tiles: [7, 9, 14, 16, 20, 22].map((x) => ({ tile: "WALL", x, y: 2, w: 1, h: 1 })),
  npcs: { clerk_carmen: { x: 7, y: 6, direction: "down" }, concierge_cleo: { x: 23, y: 6, direction: "down" } },
  props: [
    // North wall: seven gilded lifts, three of them waiting.
    lift(5.2), lift(8.5, { open: true, c: 0xff8ab0 }), lift(12), lift(15.5, { open: true }), { ...lift(18.5), use: { ...look("The lift needle", "It has said \"nearly\" for eleven minutes.", "There is no number after 24 on this one. There is a small engraved shrug."), area: [17.8, 3, 19.2, 4] } }, lift(21.5, { open: true, c: 0xffe0a0 }), lift(24.8),
    doorway(3, 90), doorway(27, -90), prop("hotelDecoFrieze", [15, 3], { y: 3.75 }),
    prop("hotelLostShoe", [12.9, 3.9], { r: 30, solid: [0.7, 0.7], use: { prompt: "Pick up the shoe", speaker: "One dress shoe, left", say: ["Size eleven. Inside, in gold: BEST MAN.", "It rode the third lift alone from two until four. The card says NOT YET CLAIMED."] } }),
    // Front desk with its key rack, and the concierge.
    prop("hotelKeyRack", [7.4, 5.3], { solid: [3.8, 0.6], use: look("The key rack", "Thirty-six keys for thirty-six doors that all take cards now.", "Carmen dusts them. She says they get lonely.") }),
    prop("hotelDesk", [7.4, 7.7], { v: { w: 5, style: "navy", title: "Front desk" }, solid: [5, 1.8], use: { npc: "clerk_carmen", prompt: "Front desk" } }),
    prop("hotelDesk", [23.6, 7.7], { v: { w: 4.2, style: "navy", kit: "concierge", title: "Concierge" }, solid: [4.2, 1.8], use: { npc: "concierge_cleo", prompt: "Ask the concierge" } }),
    prop("hotelDirectory", [19.6, 7.3], { v: { title: "TOWER", rows: [["Lobby", "1"], ["Delano", "2"], ["Guest rooms", "24"], ["Your suite", "24-118"], ["Skyfall", "64"], ["Your luck", "B2"]] }, solid: [0.8, 0.5], use: { prompt: "Read the directory", encounter: "guest_directory" } }),
    // Centre: the great clock, laid in the floor, and the works that drive it.
    prop("hotelFloorClock", [15.5, 13]),
    prop("hotelClockworks", [15.5, 13], { solid: [1.8, 1.8], use: look("The great clock", "Every hour on the dial is five.", "The cocktail bar paid for the marble.") }),
    ...[[10.9, 8.4], [20.6, 9.2], [10.7, 17.6], [20.6, 17.2]].map(([x, z]) => prop("hotelTorchere", [x, z], { solid: [0.7, 0.7] })),
    ...[6.8, 24.2].flatMap((x) => [
      rug(x, 12.4, 5.2, 3.6, { style: "waves", c: 0x12332c, c2: 0x2f6a56 }), sofa(x, 11.3, 0, 0x1f6a54, 2.4), coffee(x, 12.7), chair(x - 1.6, 12.8, 90, 0xc8984a), chair(x + 1.6, 12.8, -90, 0xc8984a),
      prop("hotelDecoLight", [x, 14.3]), prop("hotelGiantLamp", [x < 15 ? 3.8 : 27 - 0.8, 11.2], { solid: [0.8, 0.8] }),
    ]),
    // South-west: Aureole and its wine tower.
    rug(7, 23.4, 7.4, 8.4, { c: 0x3c1020, c2: 0x8a3a4a }),
    prop("hotelWineTower", [5, 19.4], { v: { h: 3.4 }, solid: [2, 2], use: look("The wine tower", "Four storeys of bottles, trimmed to one for the ceiling.", "She does not drop them. She has been asked.") }),
    stand(8.2, 18.6, "AUREOLE", "Wine angels on duty", WINE, "restaurant_aureole"),
    table(8.6, 21.6, 0, WINE), table(5, 23.4, 0, WINE), table(8.6, 25.2, 0, WINE), prop("rope", [10.2, 18.7], { v: { n: 2 }, solid: [1, 0.3] }),
    blooms(3.7, 26.9, 0x3a1420), blooms(11, 21.4, 0x3a1420), blooms(11, 24, 0x3a1420), blooms(11, 26.9, 0x3a1420), palm(3.6, 17.7),
    // South-east: Stripsteak and the ageing cabinet.
    rug(24, 23.4, 6, 8.4, { c: 0x2a1614, c2: 0x9a4a24 }),
    prop("hotelAgeingCabinet", [24.9, 18.9], { v: { w: 3.4 }, solid: [3.4, 0.8], use: look("The ageing cabinet", "Twenty-eight days, pink salt, no visitors.", "It is the calmest thing in the building.") }),
    stand(21.9, 18.6, "STRIPSTEAK", "Butter first", EMBER, "restaurant_stripsteak"),
    table(22.4, 21.8, 0, EMBER), table(25.4, 23.2, 0, EMBER), table(22.4, 25.4, 0, EMBER), prop("rope", [20.4, 18.7], { v: { n: 2 }, solid: [1, 0.3] }),
    blooms(20, 21.4, 0x2a1614), blooms(20, 24, 0x2a1614), blooms(20, 26.9, 0x2a1614), blooms(26.3, 26.9, 0x2a1614),
    stand(12.8, 17.6, "RESORT DINING", "Everything, somewhere", NAVY, "hotel_dining"),
    prop("hotelTorchere", [12.6, 20], { solid: [0.7, 0.7] }), prop("hotelTorchere", [18.4, 20], { solid: [0.7, 0.7] }), orchids(13, 26.9, { c: 0xe8a0d0 }), orchids(18, 26.9, { c: 0xe8a0d0 }), prop("hotelLuggageCart", [18.4, 23.2], { r: 78, solid: [1.2, 0.8] }),
  ],
  crowd: [
    { at: [8.6, 9.3], r: 180 }, { at: [6, 9.3], r: 180, pose: "wave" }, { at: [22.6, 9.4], r: 180 }, { at: [18.9, 4.8], r: 170, pose: "look_up", look: { carry: "suitcase" } }, { at: [17.9, 5], r: 160, pose: "phone" }, { at: [13.2, 16.2], r: 20, pose: "point" }, { at: [12.4, 16.4], r: 60, pose: "talk" },
    { at: [6.2, 11.4], pose: "sit", y: 0.1 }, { at: [25.8, 12.8], r: -90, pose: "sit", y: 0.06 }, { at: [8.2, 17.4], look: CLERK, pose: "idle" }, { at: [21.9, 17.4], look: CLERK, pose: "serve" },
    { at: [7.78, 21.6], r: 90, pose: "sit" }, { at: [9.42, 21.6], r: -90, pose: "sit" }, { at: [21.58, 25.4], r: 90, pose: "sit" }, { at: [26.22, 23.2], r: -90, pose: "sit" },
    { at: [19.3, 23.6], r: -90, look: { outfit: "valet" } }, { path: [[14.2, 25.4], [14.2, 15.6], [13.4, 13], [14, 10.6], [17.2, 10.6], [17.6, 13], [16.6, 25.4]], speed: 0.7 },
  ].map((g) => ({ theme: "formal", ...g })),
  signs: [
    { text: "Tower Lifts", at: [14, 2.72, 3.25], h: 0.3 }, { text: "Aureole", at: [5, 3.42, 20.5], h: 0.62, style: "neon", color: 0xff7a5a, boost: 1 }, { text: "Stripsteak", at: [24.9, 2.62, 19.3], h: 0.62, style: "neon", color: 0xff6a2a, boost: 1 },
  ],
};

const room = (x, z, r, v) => prop("hotelRoomDoor", [x, z], { r, v });
const art = (x, z, name, r = 0, v = {}) => prop("hotelArt", [x, z], { r, v: { art: name, ...v } });
const tray = (x, z, r = 0, lid = false) => prop("hotelTray", [x, z], { r, v: { lid } });
const sideboard = (x, z, r = 0) => prop("hotelConsole", [x, z], { r, solid: [1.5, 0.8] });

const door = (x, z, r, v, ...say) => prop("hotelRoomDoor", [x, z], { r, v, ...(say.length && { use: { prompt: `Listen at ${v.n}`, speaker: v.n, say } }) });
const beast = (x, z, kind, r) => prop("hotelTowelBeast", [x, z], { v: { kind }, r });

const guest_corridor = {
  theme: {
    base: "hotel", view: 0.35, glass: { place: "guest_corridor", range: [-1.2, 1.2, -0.5, 0.3], nearest: 7, lens: 1.2 }, wall: "hotelVelvet", upper: "wood", floors: { PATH: "hotelHush", LOBBY: "hotelHush", CARPET: "hotelHush" }, doorFrames: false, cove: 0xffa860, wash: 0.2, rim: 0xffb070,
    key: { color: 0xc8b8ff, intensity: 0.7, dir: [-0.5, 1, 0.45], shadow: 0.8 }, ambient: { sky: 0x9a94d8, ground: 0x3a2034, intensity: 0.62 },
    pools: { strength: 0.7, every: 4 }, grade: { sat: 1.12, contrast: 1.1, shadow: 0x0a0418, bloom: 0.5 }, haze: { amount: 0.2, near: 15, far: 32, color: 0x1a0e26 },
  },
  tiles: [{ tile: "WALL", x: 5, y: 1, w: 20, h: 1 }, { tile: "WALL", x: 5, y: 1, w: 4, h: 3 }, { tile: "WALL", x: 21, y: 1, w: 4, h: 3 }],
  npcs: { hotel_room_door: { x: 15, y: 1 } },
  noSconce: [[3, 26, 1, 11]],
  props: [
    // North end: your suite, with neighbours who have opinions, and the Strip over the top of it.
    room(15.5, 2, 0, { n: "24-118", hero: true, c: 0x3a1a4a }),
    door(11, 2, 0, { n: "24-116", tag: "dnd" }, "A phone rings out. Then a voicemail: \"Where ARE you.\"", "A wedding buttonhole is caught on the handle. The petals leave at a run, toward the Delano."),
    door(19.4, 2, 0, { n: "24-120", tag: "clean" }, "A hairdryer, a tambourine, and someone saying \"again, from the top\"."),
    sideboard(13.1, 2.02), sideboard(17.6, 2.02), ...[11.4, 19.6].map((x) => prop("hotelNightWindow", [x, 2], { v: { w: 4, h: 2.4, y: 0, seat: false }, y: 3.55 })),
    rug(15.5, 14.9, 2.8, 25, { style: "runner", c: 0x541a30, c2: 0x9a4a3c }), ...[4.6, 9.2, 18, 22.4, 26.4].map((z) => pool(15.5, z, 0xffcf96, 1.5, 0.08)),
    ...[[11, 3], [19.4, 3], [6.3, 5], [23.1, 5], [10, 20.2], [10, 26.2], [20, 20.2], [20, 26.2]].map(([x, z]) => pool(x, z, 0xffb870, 1.1, 0.09, 3)),
    sofa(11.2, 6.3, 0, 0x4a2a6a), coffee(11.2, 7.6), prop("pendants", [11.2, 7.4], { v: { kind: "lantern", n: 3, y: 3.3, c: 0xffc070 } }), prop("hotelGiantLamp", [9.7, 8.9], { v: { h: 1.9, c: 0xffd8a8 }, s: 0.8, solid: [0.6, 0.6] }),
    chair(19.6, 7.2, 40, 0xc8984a), coffee(20.3, 8.6), prop("hotelTorchere", [12.4, 10.2], { solid: [0.7, 0.7] }), prop("hotelTorchere", [18.6, 10.2], { solid: [0.7, 0.7] }),
    door(6.3, 4, 0, { n: "24-112", tag: "dnd" }, "Two people playing cards. One of them is crying.", "It is the winner."), door(23.1, 4, 0, { n: "24-124" }, "A television is explaining blackjack to an empty room.", "The room is doing better than you did."),
    art(8.4, 4, "koi"), art(21.5, 4, "wave", 0, { w: 0.9 }), palm(5.6, 6.9, 0.8), palm(24.4, 6.9, 0.8), tray(5.4, 4.6, 12), tray(24.4, 4.7, -20, true),
    // A lion balloon that belongs to a small person in the lobby.
    prop("hotelLostBalloon", [12.4, 8.9], { use: { prompt: "Reach for the balloon", speaker: "A lion, in helium", say: ["The string hangs exactly one hand too high.", "Somebody small let go of it in the lobby. It took the stairs."], area: [12, 8.5, 13, 9.4] } }),
    // West arm: a window seat with the whole Strip in it, and its light on the carpet.
    doorway(3, 90), prop("hotelNightWindow", [6, 11], { v: { w: 4.6 }, solid: [5.4, 0.9], use: look("The window seat", "Twenty-four floors of quiet with the volume turned down.", "Someone has breathed on the glass and drawn a seven.") }),
    prop("hotelFloorLight", [6.4, 14.1], { v: { w: 6, d: 4.6, n: 4, c: 0xa8b4ff, a: 0.44, skew: 0.16 } }), chair(4.2, 17.4, 90, 0xc8984a), coffee(5.8, 17.5), chair(7.4, 17.4, -90, 0xc8984a), palm(3.6, 13, 0.8),
    // East arm: the ice machine and its friends.
    doorway(27, -90), prop("hotelIceMachine", [22, 11.45], { solid: [1.1, 0.9], use: look("The ice machine", "It hums in B flat. It has never been empty and never been full.") }),
    prop("hotelVending", [23.2, 11.45], { solid: [1.1, 0.9], use: look("The snack machine", "Everything costs $7. The button for pretzels gives you gum.") }), prop("hotelVending", [24.4, 11.45], { v: { c: 0x17606a, title: "DRINKS" }, solid: [1.1, 0.9] }), art(25.9, 11, "wave", 0, { w: 0.9 }),
    prop("hotelIceSpill", [22.6, 13.4], { solid: [1, 0.7] }), chair(22.6, 17.4, 90, 0xb3263e), coffee(24.2, 17.5), chair(25.8, 17.4, -90, 0xb3263e),
    prop("hotelPetalTrail", [11.9, 6.6], { v: { l: 8 } }), prop("hotelPetalTrail", [21.6, 15.2], { v: { l: 8 }, r: 90 }),
    // Crossing: an orchid settee. Hana's cart is parked by the turn and her towels have formed up behind it.
    prop("hotelBorne", [15.5, 13.5], { v: { c: 0x4a2a6a }, solid: [2, 2] }), prop("hotelHousekeeping", [19, 12.4], { solid: [1.9, 0.7], use: look("The housekeeping cart", "Towels, tiny bottles, one feather duster at parade rest.", "The mints are counted.") }),
    beast(18, 11.2, "crab", 160), beast(17.5, 10, "swan", 175), beast(17.3, 8.8, "rabbit", 180), beast(17.3, 7.6, "cobra", 176),
    { ...beast(17.4, 6.4, "elephant", 184), use: { prompt: "Inspect the parade", speaker: "The towels", say: ["Elephant, swan, elephant, cobra, rabbit, swan, crab, in that order, marching on your suite.", "Hana says she only folds them. She has never said who drills them."], area: [17, 6, 17.8, 8.2] } }, beast(17.4, 5.2, "swan", 180), beast(17.1, 4, "elephant", 192),
    // South leg: doors down both sides.
    door(9, 20.2, 90, { n: "24-104" }, "Someone is practising a speech. It is an apology.", "It is quite good. They stop at the part with the number in it."), room(9, 23.2, 90, { n: "24-102", tag: "clean" }), room(9, 26.2, 90, { n: "24-100" }),
    door(21, 20.2, -90, { n: "24-130" }, "Bouncing. Two sets of springs, then a lamp, then silence, then a very small \"again\"."), room(21, 23.2, -90, { n: "24-132", tag: "dnd" }), room(21, 26.2, -90, { n: "24-134" }),
    art(9, 21.75, "temple", 90, { w: 0.9, h: 0.7 }), art(21, 21.75, "palms", -90, { w: 0.9, h: 0.7 }),
    tray(9.7, 19.4, 80), tray(20.2, 24.4, -80, true), palm(9.7, 27.3, 0.9), palm(20.3, 27.3, 0.9), blooms(9.7, 24.9), blooms(20.3, 21.7),
    prop("hotelLuggageCart", [12, 21.2], { v: { load: 1 }, r: 80, solid: [1.2, 0.8] }), prop("hotelTrolley", [18.7, 25], { r: 84, solid: [1.1, 0.7], use: { prompt: "Lift the lid", speaker: "Room service", say: ["Eggs, toast, a rose, and a bill for someone in 24-134."] } }),
    blooms(12.5, 27.2), blooms(18.5, 27.2), orchids(18.4, 19.7), orchids(12.6, 19.4),
  ],
  crowd: [
    { at: [4.9, 11.42], r: 20, pose: "sit", y: 0.02, look: { outfit: "robe", color: 0xe8e0d0 } }, { at: [7.4, 17.4], r: -90, pose: "sit", y: 0.06 }, { at: [22.1, 12.7], r: 180, look: { outfit: "robe", color: 0x9cc0d0 } }, { at: [15.5, 14.35], pose: "sit", y: 0.06 },
    { at: [12, 22.4], r: 170, look: { outfit: "valet" } }, { at: [18.8, 23.9], r: 40, look: { outfit: "concierge" }, pose: "tray" }, { path: [[17.4, 26], [17.4, 16.6]], speed: 0.7 }, { path: [[13.4, 6], [13.4, 11]], speed: 0.6 },
  ].map((g) => ({ theme: "strip", ...g })),
  signs: [{ text: "Ice", at: [22, 2.45, 11.2], h: 0.42, style: "neon", color: 0x2fb4ff, boost: 0.8 }, { text: "24th Floor", at: [13.2, 2.75, 2.2], h: 0.3 }],
};

const guest_room = {
  theme: {
    base: "hotel", view: 0.75, glass: { place: "guest_room", range: [-1.3, 1.3, -0.5, 0.36], nearest: 9, lens: 0.75 }, cam: { pitch: 45, dist: 16, fov: 36, look: 1.3 }, wall: "hotelSuite", upper: "hotelSuite", floors: { PATH: "hotelWalnut", CARPET: "hotelWalnut", LOBBY: "hotelWalnut", VIP: "arrivalMarble" }, patches: [{ floor: "arrivalMarble", x: 16, y: 18, w: 7, h: 9 }], cove: 0xffc98a, wash: 0.2, rim: 0xffd2a0,
    key: { color: 0xffe0b8, intensity: 1.0, dir: [1.0, 1, -0.45], shadow: 0.85 }, ambient: { sky: 0xb0aab4, ground: 0x5a3c28, intensity: 0.56 },
    pools: { strength: 0.5, every: 6 }, grade: { sat: 1.12, contrast: 1.12, shadow: 0x0c0804, bloom: 0.5 }, haze: { amount: 0.06, near: 18, far: 34, color: 0x2a2018 },
  },
  npcs: { minibar: { x: 12, y: 9 }, room_console: { x: 15, y: 12 } },
  props: [
    // The Strip, two storeys of it, and the light it throws across the floor.
    prop("hotelSkyWindow", [15, 7.05], { use: { ...look("The Strip", "All of it, from up here, looks like it is doing fine.", "Somewhere down there is your car."), area: [16.4, 6, 18, 7.2] } }),
    prop("hotelFloorLight", [15.6, 11], { v: { w: 13, d: 7, n: 7, c: 0xffc48a, a: 0.24, skew: 0.1, bars: 2 } }), prop("hotelFloorLight", [14, 9.8], { v: { w: 11, d: 4.6, n: 6, c: 0x9ab4f0, a: 0.14, skew: -0.12, bars: 2 } }),
    ...[7.6, 22.4].map((x) => prop("hotelDrapes", [x, 7.12], { v: { w: 1.2, h: 6, c: 0xb39a72, tie: true } })),
    prop("hotelTelescope", [16.9, 8.4], { solid: [0.7, 0.7], use: look("The telescope", "It is pointed at a car park on level three. Somebody is really checking.") }),
    // Lounge around the television, the morning after.
    rug(10, 12, 5.4, 4.8, { c: 0x1e2c40, c2: 0x7c6242 }), prop("hotelMediaWall", [9.8, 9.7], { v: { w: 3.7 }, solid: [3.7, 0.8], use: { prompt: "Resort channel", encounter: "hotel_room" } }),
    prop("hotelMinibar", [12.5, 9.6], { v: { rings: true }, solid: [1, 0.8], use: { npc: "minibar", prompt: "Open the minibar" } }),
    sofa(10, 14.2, 180, 0x33507e, 2.6), prop("hotelAfterParty", [10, 12.3], { solid: [1.3, 1.3], use: look("The coffee table", "One slice left, a hand of cards face up, and eleven dollars in chips.", "Whoever held the queens went out for ice and did not come back.") }), chair(7.9, 12, 75, 0xc8843a), chair(12.3, 12.4, -75, 0xc8843a),
    // The desk, and the bill on it.
    prop("hotelWritingDesk", [15.5, 12.45], { solid: [1.9, 0.8], use: { prompt: "Read the minibar bill", speaker: "The minibar bill", say: ["Water, $26. Nuts, $19. Wedding rings, two, chilled: $900.", "Someone put them there for safety. Removing them counts as consumption.", "There is a restocking fee."], area: [14.6, 12, 16.4, 12.9] } }),
    chair(16.6, 13.9, 200, 0x17606a), rug(15.4, 13, 3.6, 3, { c: 0x4a3524, c2: 0x9a7044 }),
    prop("hotelKingBed", [21, 11.9], { v: { slept: true }, r: -90, solid: [3.8, 3.7], use: { prompt: "The king bed", encounter: "hotel_room" } }), rug(19.6, 12, 3.4, 5, { style: "waves", c: 0x1a3440, c2: 0x3a7a84 }), pool(20.6, 12, 0xffc890, 1.9, 0.07, 5),
    prop("hotelOpenCase", [19.9, 15.1], { r: -18, solid: [1.2, 0.8], use: look("The suitcase", "Eleven shirts and no trousers.", "You packed this. You remember being proud of it.") }),
    art(7, 14.6, "palms", 90), art(23, 15.6, "koi", -90),
    // South-west: wardrobe, breakfast and unopened luggage.
    prop("hotelWardrobe", [7.4, 18.2], { r: 90, solid: [2, 0.8], use: look("The wardrobe", "Two robes, one suit, and a safe set to somebody's birthday.") }),
    rug(10.8, 22.8, 5, 4.6, { c: 0x4e2a1c, c2: 0xa2623a }), table(10.8, 22.8, 0, 0x33507e), prop("hotelTrolley", [11.8, 18.4], { solid: [1.1, 0.7], use: { prompt: "Room service", encounter: "hotel_dining" } }),
    prop("pendants", [10.8, 22.8], { v: { kind: "drum", n: 3, y: 3.4, c: 0xffc070 } }), prop("hotelBalloons", [13, 20.9], { v: { tones: [0xf0907c, 0xfff0e4, 0xe2ac4a] }, solid: [0.6, 0.6] }),
    prop("hotelLuggage", [7.7, 20.6], { r: 90, solid: [1.1, 0.7] }), prop("hotelGiantLamp", [7.7, 25.6], { v: { h: 1.9, c: 0xffd8a8 }, s: 0.8, solid: [0.6, 0.6] }), palm(8.4, 27.2, 0.8), chair(12.6, 26.6, -150, 0xc8843a), palm(13.1, 16, 0.8),
    // South-east: the bathroom, open plan as the brochure insisted.
    prop("hotelVanity", [19.5, 18.6], { v: { w: 4 }, solid: [4.3, 0.8], use: look("The mirror", "You look like somebody who came for one night.") }), prop("pendants", [19.4, 21.6], { v: { kind: "globe", n: 3, y: 3.5, c: 0xffd8b0, spread: 1.1, light: 2 } }),
    prop("hotelBathtub", [18.7, 22.6], { solid: [2, 1.2], use: look("The bath", "The duck has seen the balance too. The duck is not judging.") }), prop("hotelShower", [22.2, 21.6], { solid: [1.4, 1.4] }),
    prop("hotelRobeRack", [22.95, 24.6], { v: { w: 1.6 }, r: -90, solid: [1.6, 0.6] }), rug(18.7, 24.3, 2, 1.1, { style: "waves", c: 0x6a8a88, c2: 0xc8d8d0 }), prop("hotelCandles", [21.1, 24], { v: { n: 5, spread: 0.3, tall: 0.8 }, solid: [0.6, 0.6] }),
    ...[20.6, 22.9, 25.2].map((z) => prop("hotelBamboo", [16.5, z], { r: 90, v: { w: 1.6, h: 1.5 }, solid: [1.6, 0.6] })), prop("hotelLanterns", [20.6, 26.4], { solid: [0.8, 0.8] }), prop("hotelLanterns", [16.6, 18.9], { solid: [0.8, 0.8] }), orchids(21.9, 27.1), orchids(17.6, 27.1),
  ],
  crowd: [],
  signs: [],
};

const SNOW = 0xd2d5e2;
const throne = (x, z, r, v, s = 1) => prop("hotelThrone", [x, z], { r, s, v: { c: 0xdcdee8, cushion: 0x9aa0b8, ...v }, solid: [s, s] });
const sheer = (x, z, r = 0, w = 2.6) => prop("hotelSheer", [x, z], { r, v: { w } });
const man = (k, x, z, dark) => prop("hotelChessman", [x + 0.5, z + 0.5], { v: { k, dark }, solid: [0.8, 0.8] });
const paleCoffee = (x, z) => prop("hotelCoffeeTable", [x, z], { v: { top: 0xc8ccda, w: 1.1 }, solid: [1, 1] });
const DREAM = { outfit: "suit", color: 0xd8dae4 };
const BARMAN = { outfit: "tux", color: 0x3a4058 };

const delano_wing = {
  theme: {
    base: "marble", view: 0.9, glass: { place: "delano_wing", range: [-1.2, 1.2, -0.45, 0.3], nearest: 8 }, wall: "hotelWhite", upper: "stucco", floors: { PATH: "hotelMilk", TRIM: "hotelMilk", VIP: "hotelMilk", CARPET: "hotelMilk", LOBBY: "hotelMilk" }, cove: 0xffeed8, wash: 0.16, sconce: null, door: 0xfff2dc, trim: 0xb8b2a6, rim: 0xf2f0ec,
    key: { color: 0xfff6ea, intensity: 1.8, dir: [-0.95, 0.85, 0.25], shadow: 0.95 }, ambient: { sky: 0xd4dae6, ground: 0x8c8378, intensity: 0.74 },
    pools: { strength: 0 }, air: [{ kind: "petals", n: 34, color: 0xf0f2ff }], grade: { sat: 1.08, contrast: 1.14, shadow: 0x10121a, light: 0xfffaf2, bloom: 0.42 }, haze: { amount: 0.12, near: 18, far: 34, color: 0xc0c2c6 },
  },
  tiles: [{ tile: "WALL", x: 14, y: 1, w: 3, h: 1 }],
  props: [
    // Light through arches you cannot see, lying across the floor from the west.
    ...[7, 14.5, 22].map((z) => prop("hotelFloorLight", [6.4, z], { r: 90, v: { w: 5.4, d: 8.6, n: 2, a: 0.5, skew: 0.12, arch: true, bars: 2 } })), prop("hotelFloorLight", [22, 18.6], { r: 90, v: { w: 5, d: 7, n: 2, a: 0.3, skew: 0.12, arch: true, bars: 2 } }),
    ...[5.1, 24.6].map((x) => prop("hotelArcade", [x + 0.2, 2], { y: 0.1, v: { w: 6.4, bay: 2.13 } })), prop("hotelArcade", [15, 2], { y: 0.1, v: { w: 12, bay: 2 } }),
    // Curtains hung in the middle of the room, because walls felt obvious.
    ...[11.9, 18.4].flatMap((z) => [sheer(9.7, z, 90, 2.9), sheer(20.4, z, 90, 2.9)]), ...[3.2, 10.6, 12.9, 18.1, 20.4, 27].map((x) => sheer(x, 2.3, 0, 2.2)), ...[4.6, 9.4, 21.6, 26.2].map((z) => sheer(2.3, z, 90, 2.4)), ...[9.2, 12, 18.6, 24.4].map((z) => sheer(27.7, z, 90, 2.2)),
    // The bar.
    prop("hotelOnyxBar", [15.5, 7.6], { v: { w: 8 }, solid: [8, 2.4], use: { prompt: "Sit at the bar", encounter: "bar_skyfall" } }),
    ...[12.2, 13.5, 14.8, 16.2, 17.5, 18.8].map((x) => prop("stool", [x, 9.55], { v: { c: SNOW }, r: 180, solid: [0.6, 0.6] })),
    // A game of chess nobody admits to. Dana is standing where the queen goes.
    prop("hotelChessFloor", [15, 15]),
    { ...man("K", 17, 11, true), use: look("The slate king", "The other side is slate. The decorator calls it a very late white.", "White to move. White has been to move since Tuesday.") },
    man("R", 11, 11, true), man("N", 12, 12, true), man("B", 18, 12, true), man("P", 13, 13, true), man("P", 17, 13, true), man("P", 11, 13, true),
    man("K", 12, 18), man("R", 18, 18), man("P", 13, 17), man("P", 11, 16), man("N", 17, 17), man("P", 18, 16), man("B", 13, 18),
    // West: the big furniture, and the only colour on the property.
    prop("hotelGiantApple", [6, 14.7], { solid: [1.7, 1.7], use: look("The apple", "Green. The decorator allowed one colour and this is where it went.", "There is a bite out of the far side. Nobody has asked.") }),
    throne(4.2, 11, 62, {}, 1.9), throne(4.2, 18.4, 118, {}, 1.9), prop("hotelGiantLamp", [7.6, 11.3], { s: 1.7, v: { c: 0xf0f0ff }, solid: [1, 1], use: look("The lamp", "Floor lamp, three and a half metres. It makes everyone under it eight years old.") }),
    // North-west: a hearth full of candles.
    prop("hotelCandleHearth", [6.4, 3], { solid: [2.8, 0.9], use: look("The hearth", "Nineteen candles. Someone replaces each one before you notice.") }),
    prop("hotelCandles", [3.9, 3.6], { solid: [0.9, 0.9] }), prop("hotelCandles", [9, 3.6], { solid: [0.9, 0.9] }), prop("hotelEndlessCarpet", [6.4, 5.6], { v: { w: 6.4, d: 4.4 } }),
    sofa(6.4, 7.3, 180, SNOW, 2.8), throne(3.8, 6, 80, { h: 1.7 }), throne(9, 6, -80, { h: 1.7 }), paleCoffee(6.4, 5.6),
    // North-east: the curio cabinet.
    prop("hotelCurio", [24.4, 3], { v: { w: 3.2 }, solid: [3.2, 0.9], use: look("The curio cabinet", "A skull, a snow globe of a hotel you do not recognise, a very small lion.", "The card says NOT FOR SALE in nine languages, one of them invented.") }),
    prop("hotelGiantLamp", [21.6, 3.6], { v: { c: 0xf0f0ff }, solid: [0.8, 0.8] }), throne(22.8, 7.2, 130, { h: 1.7 }), throne(26, 7.2, -130, { h: 1.7 }), orchids(24.4, 7.4), paleCoffee(24.4, 6),
    // East: the best man, found.
    prop("hotelDaybed", [24.4, 11.4], { v: { low: true, c: SNOW }, solid: [2.2, 1.6], use: { prompt: "Look at the sleeper", speaker: "The best man", say: ["Dinner jacket, buttonhole, and on the left foot somebody else's shoe. He is smiling.", "He murmurs, \"They're in the minibar. They're safe in the minibar.\"", "The lobby has been told. The lobby is on its way up. The lobby is furious."] } }), orchids(26.4, 13), orchids(22.4, 10.2),
    // South: long table, daybeds, candlelight on the way out.
    prop("hotelEndlessCarpet", [23.4, 22.6], { v: { w: 6.6, d: 4.4 } }), prop("hotelLongTable", [23.4, 22.6], { v: { w: 5 }, solid: [5, 2.2], use: { prompt: "Take a seat", encounter: "hotel_dining" } }), prop("hotelGiantLamp", [27.1, 26.2], { v: { c: 0xf0f0ff }, solid: [0.8, 0.8] }), orchids(21.6, 26.9),
    prop("hotelDaybed", [5, 24], { v: { low: true, c: SNOW }, solid: [2.2, 1.6], use: look("The daybed", "Somebody is asleep in here. It is you, in the photograph on the pillow.") }), prop("hotelCandles", [7.5, 23.3], { solid: [0.9, 0.9] }),
    // South-west: a recital, on a piano with nothing but white keys.
    prop("hotelEndlessCarpet", [10.9, 23.7], { v: { w: 5.4, d: 4.2 } }), prop("hotelPiano", [11.4, 23.2], { r: -14, v: { c: 0xe2e3ea, seat: 0x9aa0b8 }, solid: [2.6, 1.6], use: look("The white piano", "All eighty-eight keys are white. She has been playing the same chord since six.", "It is a very good chord.") }), sofa(10.9, 25.6, 180, SNOW, 2.2),
    orchids(8.6, 26.9), prop("hotelCandles", [13, 21.4], { solid: [0.9, 0.9] }), prop("hotelCandles", [18, 22.4], { solid: [0.9, 0.9] }), orchids(13.2, 26.2), orchids(17.8, 26.2),
  ],
  crowd: [
    // The bar staff stand on a step and wear slate; the guests were not told about the white.
    { at: [13.8, 7.65], y: 0.34, look: BARMAN, pose: "serve" }, { at: [17.4, 7.65], y: 0.34, look: BARMAN, pose: "tray" }, { at: [13.5, 9.6], r: 180, pose: "sit", look: { outfit: "suit", color: 0x1f6a70 } }, { at: [17.5, 9.6], r: 180, pose: "sit", look: { outfit: "cocktail", color: 0xc8435a } },
    { at: [4.5, 11.2], r: 62, pose: "sit", y: 0.56, look: { outfit: "gown", color: 0xe4e6f0 } }, { at: [24.4, 11.5], y: 0.45, pose: "recline", look: { outfit: "tux", color: 0x1c1a26, hairstyle: "swept", hair: 0x5a3a20 } }, { at: [24.6, 4.9], r: 180, look: DREAM }, { at: [7.7, 16.4], r: -130, pose: "photo", look: { outfit: "sundress", color: 0xe4e6f0, carry: "camera" } },
    { at: [21.7, 23.4], r: 180, pose: "sit", look: DREAM }, { at: [25.1, 21.8], pose: "sit", look: { outfit: "gown", color: 0x6a4aa8 } }, { at: [10.14, 22.89], r: 104, pose: "sit", look: { outfit: "gown", color: 0xe0902c, hairstyle: "updo" } }, { at: [11.4, 25.5], r: 180, pose: "sit", y: 0.1, look: { outfit: "suit", color: 0x2f7a52 } }, { path: [[19.6, 25], [19.6, 21]], speed: 0.5, look: { outfit: "gown", color: 0xe4e6f0 } },
  ].map((g) => ({ theme: "formal", ...g })),
  signs: [{ text: "Delano", at: [15.5, 2.98, 6.8], h: 0.6, color: 0xf0f2ff, back: 0x2a2e44 }],
};

const massage = (x, z, use) => prop("hotelMassageTable", [x, z], { r: 90, solid: [1, 2], use });
const lounger = (x, z) => prop("hotelLounger", [x, z], { r: -90, solid: [0.9, 1.9] });
const bamboo = (x, z, r = 0, h = 2.5) => prop("hotelBamboo", [x, z], { r, v: { w: 1.6, h }, solid: [1.6, 0.6] });
const rocks = (x, z, glow) => prop("hotelPoolRocks", [x, z], { v: { glow }, solid: [0.8, 0.8] });
const TREATMENT = { prompt: "Book a treatment", encounter: "spa_treatments" };

const spa = {
  theme: {
    base: "spa", view: 0.5, upper: "wood", floors: { PATH: "hotelTeak", SPA: "hotelSlate" }, patches: [{ floor: "hotelTeak", x: 14, y: 10, w: 2, h: 9 }, { floor: "hotelTeak", x: 20, y: 21, w: 7, h: 7 }, { floor: "hotelTeak", x: 3, y: 7, w: 5, h: 11 }],
    cove: 0xffb868, wash: 0.22, rim: 0xffc890, key: { color: 0xffca88, intensity: 0.95, dir: [-0.6, 0.9, 0.35], shadow: 0.9 }, ambient: { sky: 0x86b4b0, ground: 0x3c2c1c, intensity: 0.5 },
    pools: { strength: 0.35, every: 6 }, air: [{ kind: "steam", n: 30, alpha: 0.05 }, { kind: "fireflies", n: 22, color: 0xffd88a }], grade: { sat: 1.14, contrast: 1.14, shadow: 0x04120e, bloom: 0.55 }, haze: { amount: 0.2, near: 14, far: 32, color: 0x24443c },
    water: { shallow: 0x1f8a88, deep: 0x04303a, glow: 0.5, basin: 0x1f5a5c, coping: 0x6a7468, glint: 0x5a5a40 },
  },
  tiles: [{ tile: "WALL", x: 14, y: 1, w: 3, h: 1 }, { tile: "SPA", x: 14, y: 10, w: 2, h: 9 }],
  npcs: { spa_attendant_ash: { x: 21, y: 4, direction: "down" } },
  props: [
    // North: steam room, water wall and reception under hanging gardens.
    prop("hotelSteamRoom", [6.8, 3.8], { v: { w: 6 }, solid: [6, 3], use: look("The steam room", "Forty-four degrees. The father of the bride is in there.", "He has been negotiating with the steam since noon. The steam is holding firm.") }),
    prop("hotelWaterWall", [22, 2.5], { v: { w: 8 }, solid: [8, 1.1] }), prop("hotelDesk", [21.5, 6], { v: { w: 4, style: "spa", kit: "spa", title: "The spa" }, solid: [4, 1.8], use: { npc: "spa_attendant_ash", prompt: "Reception" } }),
    ...[5.6, 10.4, 19.6, 24.4].map((x) => garden(x, 2, 0, 4.4, 5.9)), ...[6.5, 12.5, 18.5, 24.5].flatMap((z) => [garden(3, z, 90, 4, 3.9), garden(27, z, -90, 4, 3.9)]),
    bamboo(12.6, 2.6), orchids(17.4, 5.4), prop("hotelCandles", [10.6, 4], { solid: [0.9, 0.9] }), prop("hotelRobeRack", [25.9, 5.4], { v: { w: 2 }, solid: [2, 0.6] }),
    // The way in: a ring of river stone at the head of the causeway.
    prop("hotelMoonGate", [15, 9.2], { use: { prompt: "Read the stone", speaker: "The moon gate", say: ["Carved along the foot: LEAVE IT ALL AT THE DOOR.", "Someone has added, in biro, that they already did, at the tables."], area: [13, 8.8, 13.8, 9.6] } }), rocks(13, 9.25, 0xffb868), rocks(17, 9.25, 0x9fe4ff),
    // Hot and cold plunge pools either side of it, with candles adrift.
    prop("hotelPoolSpout", [11.5, 10.35], { v: { w: 3.4 }, solid: [3.4, 0.6], use: { ...look("The hot plunge", "Forty degrees, and the only hot streak on the property."), area: [9, 10, 12.6, 11] } }),
    prop("hotelPoolSpout", [18.5, 10.35], { v: { w: 3.4, hot: false }, solid: [3.4, 0.6], use: { ...look("The cold plunge", "Eight degrees. It fixes everything for eleven seconds."), area: [17.4, 10, 21, 11] } }),
    rocks(8.6, 9.5, 0xffb868), rocks(21.4, 9.5, 0x9fe4ff), rocks(8.6, 19.5, 0xffb868), rocks(21.4, 19.5, 0x9fe4ff),
    ...[11.5, 18.5].map((x) => prop("hotelPoolLiner", [x, 14.5])),
    prop("hotelLotusLights", [11.5, 14.8], { y: -0.09, v: { w: 4, d: 6.4, n: 9 } }), prop("hotelLotusLights", [18.5, 14.8], { y: -0.09, v: { w: 4, d: 6.4, n: 7, c: 0xb8d8ff } }), prop("hotelVapour", [11.5, 14.6], { v: { w: 4, d: 7, n: 12, a: 0.055 } }),
    ...[[22.4, 14.6], [7.9, 7.3], [10.2, 21.8], [20.4, 21.6], [12.3, 5.2]].map(([x, z]) => prop("hotelLanterns", [x, z], { solid: [0.8, 0.8] })),
    // The sky through a slatted screen on the west side.
    ...[8, 16].map((z) => prop("hotelFloorLight", [6.2, z], { r: 90, v: { w: 7.4, d: 6, n: 13, a: 0.42, skew: 0.1, bars: 1 } })), prop("hotelFloorLight", [17, 22.4], { r: 90, v: { w: 6, d: 9, n: 11, a: 0.3, skew: 0.1, bars: 1 } }),
    // West: treatment tables between bamboo screens.
    massage(5.6, 8.9, TREATMENT), bamboo(4.4, 10.6), massage(5.6, 12.4, TREATMENT), bamboo(4.4, 14.1), massage(5.6, 15.9, TREATMENT), prop("hotelRobeRack", [3.05, 18.9], { r: 90, solid: [2.4, 0.6] }),
    // East: loungers facing the cold pool.
    lounger(24.8, 9), lounger(24.8, 11), lounger(24.8, 13), lounger(24.8, 15), lounger(24.8, 17), ...[10, 14].map((z) => prop("cocktailTable", [26.3, z], { s: 0.7, solid: [0.6, 0.6] })), bamboo(26.5, 19, 90),
    // South: gravel garden, tea bar and daybeds.
    prop("hotelZenGarden", [6.4, 23.6], { v: { w: 5.4, d: 3 }, solid: [5.4, 3], use: look("The gravel garden", "Someone has raked $40 into the pattern. You are almost sure.") }), palm(3.8, 26.9, 0.9), orchids(6.4, 26.9), prop("hotelCandles", [9.9, 26.8], { solid: [0.9, 0.9] }), prop("hotelCandles", [9.9, 24.2], { solid: [0.9, 0.9] }),
    prop("hotelTeaBar", [15.5, 24.6], { v: { w: 3.4 }, solid: [3.4, 0.8], use: look("The tea bar", "Ginger, mint, or the one that tastes like an apology.") }), orchids(12.6, 24.6), orchids(18.4, 24.6), bamboo(13.4, 27.4, 0, 1.3), bamboo(17.6, 27.4, 0, 1.3),
    prop("hotelDaybed", [22, 23.2], { v: { low: true, c: 0xc8cfb4 }, solid: [2.2, 1.6] }), prop("hotelDaybed", [25.4, 23.2], { v: { low: true, c: 0xc8cfb4 }, solid: [2.2, 1.6], use: look("The quiet daybed", "Two bridesmaids asked for the relaxation package.", "It has been explained to them that relaxing is the package.") }), prop("hotelCandles", [23.7, 25.8], { solid: [0.9, 0.9] }), orchids(21, 26.9), palm(26.3, 26.9, 0.9),
  ],
  crowd: [
    { at: [11, 14.4], y: -0.5, look: { outfit: "swim" }, pose: "talk" }, { at: [12.4, 16.2], y: -0.5, r: 210, look: { outfit: "swim" } }, { at: [19.4, 16.4], y: -0.5, pose: "wave", look: { outfit: "swim" } }, { at: [5, 2.95], pose: "sit", y: 0.2, look: { outfit: "swim" } }, { at: [8, 2.95], pose: "sleep", y: 0.2, look: { outfit: "swim" } },
    { at: [25, 11], r: -90, pose: "recline", y: 0.12, look: { outfit: "robe", color: 0xe4e0d2 } }, { at: [25, 15], r: -90, pose: "recline", y: 0.12, look: { outfit: "robe", color: 0xe4e0d2 } }, { at: [14.4, 26], r: 180, look: { outfit: "concierge" }, pose: "serve" }, { at: [16.4, 23.3], pose: "drink", look: { outfit: "robe", color: 0xe4e0d2 } }, { path: [[7.6, 20.8], [22, 20.8]], speed: 0.5, look: { outfit: "robe", color: 0xe4e0d2, carry: "towel" } },
    { at: [25, 23.4], pose: "sit", y: 0.12, look: { outfit: "robe", color: 0xe8907c, hairstyle: "wavy" } }, { at: [25.9, 23.4], pose: "sit", y: 0.12, r: -16, look: { outfit: "robe", color: 0xe8907c, hairstyle: "curly" } },
  ].map((g) => ({ theme: "pool", ...g })),
  signs: [],
};

export const HOTEL_ROOMS = { registration_lobby, hotel_tower, guest_corridor, guest_room, delano_wing, spa };
