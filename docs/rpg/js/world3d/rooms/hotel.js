/** Hotel wing: arrival lobby, lift lobby, guest floor, the suite, the Delano and the spa. */
const prop = (p, at, extra = {}) => ({ p, at, ...extra });
const palm = (x, z, s = 1) => prop("planter", [x, z], { v: { kind: "palm" }, s, solid: [0.8, 0.8] });
const blooms = (x, z, c) => prop("planter", [x, z], { v: { kind: "flowers", ...(c && { c }) }, solid: [0.8, 0.8] });
const sofa = (x, z, r, c, w = 2) => prop("sofa", [x, z], { v: { w, c }, r, solid: [w, 0.8] });
const chandelier = (x, z, y, v) => prop("chandelier", [x, z], { v, y });
const rug = (x, z, w, d, v = {}) => prop("hotelRug", [x, z], { v: { w, d, ...v } });
const chair = (x, z, r, accent) => prop("hotelLoungeChair", [x, z], { r, solid: [0.8, 0.8], ...(accent && { v: { accent } }) });
const coffee = (x, z) => prop("hotelCoffeeTable", [x, z], { solid: [0.9, 0.9] });
const look = (speaker, ...say) => ({ prompt: `Look at ${speaker.toLowerCase()}`, speaker, say });
const CLERK = { outfit: "concierge" };
const TEAL = 0x17606a;

const registration_lobby = {
  theme: { base: "marble", floors: { CARPET: "pitCarpet" }, cove: 0xffcf8a },
  tiles: [{ tile: "WALL", x: 2, y: 2, w: 26, h: 1 }],
  npcs: { bell_desk_bruno: { x: 5, y: 7, direction: "down" } },
  props: [
    // North: reef tank behind the front desk, grottos in the corners.
    prop("hotelAquarium", [15.5, 5.55], { solid: [10.2, 0.8] }),
    prop("hotelDesk", [15.5, 7.25], { v: { w: 10 }, solid: [10, 1.8], use: { prompt: "Check in", encounter: "hotel_front_desk" } }),
    prop("hotelWaterfall", [4.5, 4], { solid: [4.4, 1.9], use: look("The grotto", "Somebody imported every rock.", "There is $41.16 in coins in the basin and a sign about it.") }),
    prop("hotelWaterfall", [25.4, 4], { solid: [4.4, 1.9] }),
    chandelier(11.6, 4.5, 3.5, { r: 1.2, tiers: 3 }), chandelier(19.4, 4.5, 3.5, { r: 1.2, tiers: 3 }),
    // West: bell desk and everybody's bags.
    prop("hotelDesk", [5.6, 8.4], { v: { w: 2.8, style: "teak", kit: "bell", title: "Bell desk" }, solid: [2.8, 1.8], use: { npc: "bell_desk_bruno", prompt: "Bell desk" } }),
    prop("hotelLuggageCart", [2.9, 11.4], { r: 70, solid: [1.2, 0.8] }), prop("hotelLuggageCart", [5.4, 11.9], { v: { load: 1 }, r: 12, solid: [1.2, 0.8] }),
    prop("hotelLuggage", [2.8, 9.1], { r: 90, solid: [1, 0.7] }), palm(2.7, 6.5, 1.1),
    prop("hotelStaffBoard", [3.1, 18.7], { r: 62, solid: [1, 1], use: { prompt: "Read the staff board", encounter: "staff_manifest" } }),
    // East: concierge.
    prop("hotelDesk", [24.6, 8.4], { v: { w: 3.4, kit: "concierge", title: "Concierge" }, solid: [3.4, 1.8], use: { prompt: "Resort directory", encounter: "guest_directory" } }),
    palm(27.3, 6.5, 1.1), prop("hotelLuggageCart", [26.8, 11.7], { v: { load: 2 }, r: -75, solid: [1.2, 0.8] }),
    chair(24, 12.3, 60), chair(24, 11, 100),
    // Centre: the lion, columns and four seating groups.
    prop("hotelLion", [15.5, 15.5], { solid: [2, 2] }),
    prop("hotelColumn", [8.4, 10.7], { solid: [0.9, 0.9] }), prop("hotelColumn", [22.6, 10.7], { solid: [0.9, 0.9] }),
    ...[[11, 1], [20, -1]].flatMap(([x]) => [
      sofa(x, 11, 0, TEAL, 2.4), coffee(x, 12.35), chair(x - 1.6, 12.4, 90, 0xd98a4a), chair(x + 1.6, 12.4, -90, 0xd98a4a),
      prop("hotelBorne", [x, 18], { solid: [2, 2] }),
    ]),
    prop("rope", [13.5, 11.6], { v: { n: 3 }, r: 90, solid: [2, 0.4] }), prop("rope", [17.5, 11.6], { v: { n: 3 }, r: 90, solid: [2, 0.4] }),
    // Side walls: mirrors to the west, a welcome bar to the east.
    prop("hotelConsole", [2.05, 21.8], { r: 90, solid: [1.5, 0.6] }), prop("hotelConsole", [27.95, 13], { r: -90, solid: [1.5, 0.6] }),
    prop("hotelTeaBar", [27.4, 18.7], { r: -90, solid: [2.6, 0.8], use: look("The welcome bar", "Cucumber water, orange water, and a third one nobody will explain.") }),
    prop("hotelDirectory", [24.6, 18.6], { v: { title: "WELCOME", rows: [["Casino", "1"], ["Pool & beach", "1"], ["Tower lifts", "E"], ["Guest rooms", "24"], ["Spa", "2"], ["The Strip", "S"]] }, solid: [0.8, 0.5], use: { prompt: "Read the directory", encounter: "guest_directory" } }),
    blooms(5.4, 17.8), chair(5.6, 19.4, 90), coffee(6.9, 19.4), chair(8.1, 21.2, -160), blooms(2.7, 13.4),
    // South-west: the piano. South-east: the koi.
    rug(6, 24.4, 6.4, 4.6, { c: 0x4a1626, c2: 0x9c4a3a }),
    prop("hotelPiano", [6.4, 24.4], { solid: [2.6, 1.6], use: look("The piano", "It plays itself from six until midnight.", "It has better taste than the person who used to play it.") }),
    chair(8.8, 25.6, -150, 0xb3263e), chair(3.2, 26.4, 150, 0xb3263e), palm(2.7, 27.3, 0.9), blooms(9.9, 27.2),
    rug(24.6, 24, 6, 5.4, { style: "waves" }),
    prop("hotelKoiPond", [24.6, 24], { solid: [2.4, 2.4], use: look("The koi", "The orange one is called Marker. Nobody has ever collected on him.") }),
    chair(22.3, 25.8, 140), chair(27, 25.8, -140), chair(22.2, 22.4, 45), palm(27.3, 21.3), palm(27.3, 27.3, 0.9), blooms(21, 27.2),
    prop("hotelOrchids", [12.7, 24.6], { solid: [0.8, 0.8] }), prop("hotelOrchids", [18.3, 24.6], { solid: [0.8, 0.8] }),
    prop("hotelOrchids", [13.2, 27.2], { v: { c: 0xf29ac0 }, solid: [0.8, 0.8] }), prop("hotelOrchids", [17.8, 27.2], { v: { c: 0xf29ac0 }, solid: [0.8, 0.8] }),
    prop("rope", [12.7, 26], { v: { n: 2 }, r: 90, solid: [1, 0.3] }), prop("rope", [18.3, 26], { v: { n: 2 }, r: 90, solid: [1, 0.3] }),
  ],
  crowd: [
    { at: [12.3, 6.95], look: CLERK, pose: "serve" }, { at: [15.4, 6.95], look: CLERK, pose: "idle" }, { at: [18.6, 6.95], look: CLERK, pose: "serve" },
    { at: [24.7, 7.7], look: CLERK, pose: "wave" }, { at: [12.4, 9.1], r: 180 }, { at: [18.5, 9.15], r: 180, pose: "wave" }, { at: [19.4, 9.2], r: 200 },
    { at: [5.4, 13.1], r: 170, look: { outfit: "valet" } }, { at: [10.5, 11.1], pose: "sit", y: 0.1 }, { at: [21.6, 12.4], r: -90, pose: "sit", y: 0.06 },
    { at: [19.2, 18], r: -90, pose: "sit", y: 0.06, look: { outfit: "suit" } }, { at: [11.75, 18.2], r: 80, pose: "sit", y: 0.06, look: { outfit: "polo" } }, { at: [8.7, 23.2], r: -120, pose: "drink" },
    { path: [[13, 21.8], [13, 13.6]], speed: 0.7 }, { path: [[24, 19.4], [18.4, 21.6], [24, 21]], speed: 0.6 },
  ].map((g) => ({ theme: "formal", ...g })),
  signs: [
    { text: "Registration", at: [15.5, 2.72, 5.9], h: 0.62, back: 0x241420, glow: 3, boost: 1.2 },
  ],
};

const lift = (x, v) => prop("hotelLift", [x, 3], v && { v });
const table = (x, z, r, c) => prop("hotelDiningTable", [x, z], { v: { c }, r, solid: [2, 1] });
const stand = (x, z, name, line, c, encounter) => prop("hotelHostStand", [x, z], { v: { name, line, c }, solid: [1, 0.7], use: { prompt: `Dine at ${name}`, encounter } });
const orchids = (x, z, v) => prop("hotelOrchids", [x, z], { ...(v && { v }), solid: [0.8, 0.8] });
const doorway = (x, r) => prop("doorway", [x, 15.5], { r });
const NAVY = 0x1c2a48; const EMBER = 0x5a2418; const WINE = 0x6b1d34;

const hotel_tower = {
  theme: { base: "hotel", wallHeight: 3.6, doorFrames: false },
  noSconce: [[3, 26, 2, 3]],
  tiles: [7, 9, 14, 16, 20, 22].map((x) => ({ tile: "WALL", x, y: 2, w: 1, h: 1 })),
  npcs: { clerk_carmen: { x: 7, y: 6, direction: "down" }, concierge_cleo: { x: 23, y: 6, direction: "down" } },
  props: [
    // North wall: seven gilded lifts, three of them waiting.
    lift(5.2), lift(8.5, { open: true, c: 0xff8ab0 }), lift(12), lift(15.5, { open: true }), lift(18.5), lift(21.5, { open: true, c: 0xffe0a0 }), lift(24.8),
    doorway(3, 90), doorway(27, -90), chandelier(15.5, 5.6, 3.6, { r: 1.5, tiers: 4 }),
    // Front desk with its key rack, and the concierge.
    prop("hotelKeyRack", [7.4, 5.3], { solid: [3.8, 0.6] }),
    prop("hotelDesk", [7.4, 7.7], { v: { w: 5, style: "navy", title: "Front desk" }, solid: [5, 1.8], use: { npc: "clerk_carmen", prompt: "Front desk" } }),
    prop("hotelDesk", [23.6, 7.7], { v: { w: 4.2, style: "navy", kit: "concierge", title: "Concierge" }, solid: [4.2, 1.8], use: { npc: "concierge_cleo", prompt: "Ask the concierge" } }),
    prop("hotelDirectory", [19.6, 7.3], { v: { title: "TOWER", rows: [["Lobby", "1"], ["Delano", "2"], ["Guest rooms", "24"], ["Your suite", "24-118"], ["Skyfall", "64"], ["Your luck", "B2"]] }, solid: [0.8, 0.5], use: { prompt: "Read the directory", encounter: "guest_directory" } }),
    // Centre: flowers on a navy medallion, a parlour either side.
    rug(15.5, 11.6, 6.6, 5.2, { c: 0x141f3c, c2: 0x7a5aa0 }),
    prop("hotelCentrepiece", [15.5, 11.4], { solid: [1.7, 1.7], use: look("The flowers", "Real. You checked, and now there is pollen on your sleeve.") }),
    ...[6.8, 24.2].flatMap((x) => [
      rug(x, 12.4, 5.2, 3.6, { style: "waves", c: 0x1c2a48, c2: 0x4a6a9a }), sofa(x, 11.3, 0, 0x33507e, 2.4), coffee(x, 12.7), chair(x - 1.6, 12.8, 90, 0xc8984a), chair(x + 1.6, 12.8, -90, 0xc8984a),
      prop("hotelGiantLamp", [x < 15 ? 3.8 : 27 - 0.8, 11.2], { solid: [0.8, 0.8] }),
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
    orchids(12.8, 20), orchids(18.2, 20), orchids(13, 26.9, { c: 0xe8a0d0 }), orchids(18, 26.9, { c: 0xe8a0d0 }), prop("hotelLuggageCart", [18.4, 23.2], { r: 78, solid: [1.2, 0.8] }),
  ],
  crowd: [
    { at: [8.6, 9.3], r: 180 }, { at: [6, 9.3], r: 180, pose: "wave" }, { at: [22.6, 9.4], r: 180 }, { at: [12.2, 4.7], r: 180 }, { at: [18.9, 4.8], r: 170 },
    { at: [6.2, 11.4], pose: "sit", y: 0.1 }, { at: [25.8, 12.8], r: -90, pose: "sit", y: 0.06 }, { at: [8.2, 17.4], look: CLERK, pose: "idle" }, { at: [21.9, 17.4], look: CLERK, pose: "serve" },
    { at: [7.78, 21.6], r: 90, pose: "sit" }, { at: [9.42, 21.6], r: -90, pose: "sit" }, { at: [21.58, 25.4], r: 90, pose: "sit" }, { at: [26.22, 23.2], r: -90, pose: "sit" },
    { at: [19.3, 23.6], r: -90, look: { outfit: "valet" } }, { path: [[13.4, 25], [13.6, 14.8], [18, 9.6]], speed: 0.7 },
  ].map((g) => ({ theme: "formal", ...g })),
  signs: [
    { text: "Tower Lifts", at: [15.5, 3.3, 3.3], h: 0.4 }, { text: "Aureole", at: [5, 3.42, 20.5], h: 0.62, style: "neon", color: 0xff7a5a, boost: 1 }, { text: "Stripsteak", at: [24.9, 2.62, 19.3], h: 0.62, style: "neon", color: 0xff6a2a, boost: 1 },
  ],
};

const room = (x, z, r, v) => prop("hotelRoomDoor", [x, z], { r, v });
const art = (x, z, name, r = 0, v = {}) => prop("hotelArt", [x, z], { r, v: { art: name, ...v } });
const tray = (x, z, r = 0, lid = false) => prop("hotelTray", [x, z], { r, v: { lid } });
const sideboard = (x, z, r = 0) => prop("hotelConsole", [x, z], { r, solid: [1.5, 0.8] });

const guest_corridor = {
  theme: { base: "hotel", floors: { PATH: "hotelCarpet", LOBBY: "hotelCarpet", CARPET: "hotelCarpet" }, doorFrames: false },
  tiles: [{ tile: "WALL", x: 5, y: 1, w: 20, h: 1 }, { tile: "WALL", x: 5, y: 1, w: 4, h: 3 }, { tile: "WALL", x: 21, y: 1, w: 4, h: 3 }],
  npcs: { hotel_room_door: { x: 15, y: 1 } },
  noSconce: [[3, 26, 1, 11]],
  props: [
    // North end: your suite, with neighbours who have opinions.
    room(15.5, 2, 0, { n: "24-118", hero: true, c: 0x3a1a4a }), room(11, 2, 0, { n: "24-116", tag: "dnd" }), room(19.4, 2, 0, { n: "24-120", tag: "clean" }),
    sideboard(13.1, 2.02), sideboard(17.6, 2.02),
    rug(15.5, 14.9, 2.8, 25, { style: "runner", c: 0x4a1424, c2: 0x7a2a3a }),
    sofa(11.2, 6.3, 0, 0x4a2a6a), coffee(11.2, 7.6), prop("hotelGiantLamp", [9.7, 8.9], { v: { h: 1.9, c: 0xffd8a8 }, s: 0.8, solid: [0.6, 0.6] }),
    chair(18.6, 7, 60, 0xc8984a), coffee(19.8, 7.9), chair(20.3, 6.4, -20, 0xc8984a), prop("hotelColumn", [12.4, 10.2], { solid: [0.9, 0.9] }), prop("hotelColumn", [18.6, 10.2], { solid: [0.9, 0.9] }),
    room(6.3, 4, 0, { n: "24-112", tag: "dnd" }), room(23.1, 4, 0, { n: "24-124" }), art(8.4, 4, "koi"), art(21.5, 4, "wave", 0, { w: 0.9 }), palm(5.6, 6.9, 0.8), palm(24.4, 6.9, 0.8), tray(5.4, 4.6, 12), tray(24.4, 4.7, -20, true),
    // West arm.
    doorway(3, 90), room(6, 11, 0, { n: "24-108" }), art(4, 11, "palms", 0, { w: 1 }), art(8, 11, "temple", 0, { w: 1 }), tray(7.1, 11.6, 8, true),
    chair(4.2, 17.4, 90, 0xc8984a), coffee(5.8, 17.5), chair(7.4, 17.4, -90, 0xc8984a), palm(3.6, 12.3, 0.8), prop("hotelLuggage", [8.3, 12], { solid: [1, 0.7] }),
    // East arm: the ice machine and its friends.
    doorway(27, -90), prop("hotelIceMachine", [22, 11.45], { solid: [1.1, 0.9], use: look("The ice machine", "It hums in B flat. It has never been empty and never been full.") }),
    prop("hotelVending", [23.2, 11.45], { solid: [1.1, 0.9], use: look("The snack machine", "Everything costs $7. The button for pretzels gives you gum.") }), prop("hotelVending", [24.4, 11.45], { v: { c: 0x17606a, title: "DRINKS" }, solid: [1.1, 0.9] }), art(25.9, 11, "wave", 0, { w: 0.9 }),
    chair(22.6, 17.4, 90, 0xb3263e), coffee(24.2, 17.5), chair(25.8, 17.4, -90, 0xb3263e),
    // Crossing: an orchid settee; Hana's cart is parked by the turn.
    prop("hotelBorne", [15.5, 13.5], { v: { c: 0x4a2a6a }, solid: [2, 2] }), prop("hotelHousekeeping", [19, 12.4], { solid: [1.9, 0.7], use: look("The housekeeping cart", "Towels, tiny bottles, one feather duster at parade rest.", "The mints are counted.") }),
    // South leg: doors down both sides.
    ...[[9, 90, ["24-104", "24-102", "24-100"]], [21, -90, ["24-130", "24-132", "24-134"]]].flatMap(([x, r, names]) => [
      ...names.map((n, i) => room(x, 20.2 + i * 3, r, { n, ...(i === 1 && { tag: x < 15 ? "clean" : "dnd" }) })), art(x, 21.75, x < 15 ? "temple" : "palms", r, { w: 0.9, h: 0.7 }),
    ]),
    tray(9.7, 19.4, 80), tray(20.2, 24.4, -80, true), palm(9.7, 27.3, 0.9), palm(20.3, 27.3, 0.9), blooms(9.7, 24.9), blooms(20.3, 21.7),
    prop("hotelLuggageCart", [12, 21.2], { v: { load: 1 }, r: 80, solid: [1.2, 0.8] }), prop("hotelTrolley", [18.7, 25], { r: 84, solid: [1.1, 0.7], use: { prompt: "Lift the lid", speaker: "Room service", say: ["Eggs, toast, a rose, and a bill for someone in 24-134."] } }),
    prop("rope", [12.6, 25.9], { v: { n: 2 }, r: 90, solid: [1, 0.3] }), blooms(12.5, 27.2), blooms(18.5, 27.2), orchids(18.4, 19.7), orchids(12.6, 19.4),
  ],
  crowd: [
    { at: [5.4, 13.2], r: 190, look: { outfit: "hoodie" } }, { at: [7.4, 17.4], r: -90, pose: "sit", y: 0.06 }, { at: [22.1, 12.7], r: 180 }, { at: [15.5, 14.35], pose: "sit", y: 0.06 },
    { at: [12, 22.4], r: 170, look: { outfit: "valet" } }, { at: [18.8, 23.9], r: 40, look: { outfit: "concierge" } }, { path: [[17.4, 26], [17.4, 16.6]], speed: 0.7 }, { path: [[13.4, 6], [13.4, 11]], speed: 0.6 },
  ].map((g) => ({ theme: "strip", ...g })),
  signs: [{ text: "Ice", at: [22, 2.45, 11.2], h: 0.42, style: "neon", color: 0x2fb4ff, boost: 0.8 }, { text: "24th Floor", at: [15.5, 3.0, 2.2], h: 0.3 }],
};

const guest_room = {
  theme: { base: "hotel", floors: { PATH: "hotelCarpet", VIP: "blackMarble" }, patches: [{ floor: "blackMarble", x: 16, y: 18, w: 7, h: 9 }], ambient: { sky: 0xd8c8f0, ground: 0x4a3048, intensity: 0.85 } },
  npcs: { minibar: { x: 12, y: 9 }, room_console: { x: 15, y: 12 } },
  props: [
    prop("hotelSkyWindow", [15, 7.05], { use: { ...look("The Strip", "All of it, from up here, looks like it is doing fine.", "Somewhere down there is your car."), area: [16.4, 6, 18, 7.2] } }),
    ...[7.7, 22.3].map((x) => prop("hotelDrapes", [x, 7.12], { v: { w: 1.3, h: 3, c: 0x5a2a4a, tie: true } })),
    // Lounge around the television.
    rug(10, 12, 5.4, 4.8, { c: 0x2a1c40, c2: 0x8a4a7a }), prop("hotelMediaWall", [9.8, 9.7], { v: { w: 3.7 }, solid: [3.7, 0.8], use: { prompt: "Resort channel", encounter: "hotel_room" } }),
    prop("hotelMinibar", [12.5, 9.6], { solid: [1, 0.8], use: { npc: "minibar", prompt: "Open the minibar" } }),
    sofa(10, 14.2, 180, 0x33507e, 2.6), coffee(10, 12.4), chair(7.9, 12, 75, 0xc8843a), chair(12.3, 12.2, -75, 0xc8843a),
    prop("hotelWritingDesk", [15.5, 12.45], { solid: [1.9, 0.8] }), chair(16.7, 13.9, 200, 0x17606a), rug(15.4, 13, 3.6, 3, { c: 0x3a1420, c2: 0x8a3a4a }), prop("hotelTelescope", [14.6, 8.3], { solid: [0.7, 0.7], use: look("The telescope", "It is pointed at a car park on level three. Somebody is really checking.") }),
    prop("hotelKingBed", [20.2, 11.9], { solid: [3.8, 3.7], use: { prompt: "The king bed", encounter: "hotel_room" } }), rug(20.2, 13.4, 4.8, 3.4, { style: "waves", c: 0x1a3440, c2: 0x3a7a84 }),
    prop("hotelGiantLamp", [17.4, 8.6], { v: { h: 1.9, c: 0xffd8a8 }, s: 0.8, solid: [0.6, 0.6] }), art(7, 14.6, "palms", 90), art(23, 15.6, "koi", -90),
    // South-west: wardrobe, breakfast and unopened luggage.
    prop("hotelWardrobe", [7.4, 18.2], { r: 90, solid: [2, 0.8], use: look("The wardrobe", "Two robes, one suit, and a safe set to somebody's birthday.") }),
    rug(10.8, 22.8, 5, 4.6, { c: 0x4a1626, c2: 0x9c4a3a }), table(10.8, 22.8, 0, 0x33507e), prop("hotelTrolley", [11.8, 18.4], { solid: [1.1, 0.7], use: { prompt: "Room service", encounter: "hotel_dining" } }),
    prop("hotelLuggage", [7.7, 20.6], { r: 90, solid: [1.1, 0.7] }), prop("hotelGiantLamp", [7.7, 25.6], { v: { h: 1.9, c: 0xffd8a8 }, s: 0.8, solid: [0.6, 0.6] }), palm(8.4, 27.2, 0.8), chair(12.6, 26.6, -150, 0xc8843a), palm(13.1, 16, 0.8),
    // South-east: the bathroom, open plan as the brochure insisted.
    prop("hotelVanity", [19.5, 18.6], { v: { w: 4 }, solid: [4.3, 0.8], use: look("The mirror", "You look like somebody who came for one night.") }),
    prop("hotelBathtub", [18.7, 22.6], { solid: [2, 1.2], use: look("The bath", "The duck has seen the balance too. The duck is not judging.") }), prop("hotelShower", [22.2, 21.6], { solid: [1.4, 1.4] }),
    prop("hotelRobeRack", [22.95, 24.6], { v: { w: 1.6 }, r: -90, solid: [1.6, 0.6] }), rug(18.7, 24.3, 2, 1.1, { style: "waves", c: 0x6a8a88, c2: 0xc8d8d0 }), prop("hotelCandles", [21.1, 24], { v: { n: 5, spread: 0.3, tall: 0.8 }, solid: [0.6, 0.6] }),
    ...[20.6, 22.9, 25.2].map((z) => prop("hotelBamboo", [16.5, z], { r: 90, v: { w: 1.6, h: 1.5 }, solid: [1.6, 0.6] })), prop("hotelLanterns", [20.6, 26.4], { solid: [0.8, 0.8] }), prop("hotelLanterns", [16.6, 18.9], { solid: [0.8, 0.8] }), orchids(21.9, 27.1), orchids(17.6, 27.1),
  ],
  crowd: [],
  signs: [],
};

const WHITE = 0xe2dace;
const throne = (x, z, r, v) => prop("hotelThrone", [x, z], { r, ...(v && { v }), solid: [1, 1] });
const drapes = (x, z, r = 0) => prop("hotelDrapes", [x, z], { r, v: { w: 2.2, h: 3.3, glow: 0xffe6c0 } });

const delano_wing = {
  theme: {
    base: "marble", floors: { PATH: "lobbyMarble", TRIM: "lobbyMarble", VIP: "lobbyMarble", CARPET: "lobbyMarble" }, cove: 0xfff0dc, sconce: null, door: 0xffe8c8, trim: 0xc8b48a,
    key: { color: 0xeef0ff, intensity: 1.15, dir: [-0.45, 1, 0.55], shadow: 0.75 }, ambient: { sky: 0xe4e8ff, ground: 0x6a6068, intensity: 0.8 },
  },
  tiles: [{ tile: "WALL", x: 14, y: 1, w: 3, h: 1 }],
  props: [
    ...[3.2, 5.6, 8, 10.4, 12.8, 18.2, 20.6, 23, 25.4, 27].map((x) => drapes(x, 2.02)),
    ...[4.4, 6.9, 9.4, 11.9, 14.4, 16.9, 19.4, 21.9, 24.4, 26.8].map((z) => drapes(2.02, z, 90)), ...[4.4, 6.9, 9.4, 11.9, 18.9, 21.4, 23.9, 26.6].map((z) => drapes(27.98, z, -90)),
    ...[8.5, 21.5].flatMap((x) => [8.5, 21.5].map((z) => prop("hotelPaleMarble", [x, z]))),
    ...[[6.4, 5.6, 6.4, 4.8], [24.4, 5.9, 5.2, 4.8], [23.4, 22.6, 6.6, 4.4], [5.6, 13.4, 5.2, 3]].map(([x, z, w, d]) => prop("hotelEndlessCarpet", [x, z], { v: { w, d } })),
    // The bar.
    prop("hotelOnyxBar", [15.5, 7.9], { v: { w: 8 }, solid: [8, 2.4], use: { prompt: "Sit at the bar", encounter: "bar_skyfall" } }),
    ...[12.2, 13.5, 14.8, 16.2, 17.5, 18.8].map((x) => prop("stool", [x, 9.85], { v: { c: WHITE }, r: 180, solid: [0.6, 0.6] })),
    prop("hotelEndlessCarpet", [15.5, 16.2], { v: { w: 13, d: 10 } }),
    // Oversized chairs in conversation around Dana.
    throne(11, 13.4, 50), throne(20, 13.4, -50), throne(10.8, 18.4, 125), throne(20.2, 18.4, -125),
    prop("hotelCoffeeTable", [11.8, 16], { v: { top: 0xd8d0c4, w: 1.1 }, solid: [1, 1] }), prop("hotelCoffeeTable", [19.2, 17.4], { v: { top: 0xd8d0c4, w: 1.1 }, solid: [1, 1] }),
    // North-west: a hearth full of candles.
    prop("hotelCandleHearth", [6.4, 3], { solid: [2.8, 0.9], use: look("The hearth", "Nineteen candles. Someone replaces each one before you notice.") }),
    prop("hotelCandles", [3.9, 3.6], { solid: [0.9, 0.9] }), prop("hotelCandles", [9, 3.6], { solid: [0.9, 0.9] }),
    sofa(6.4, 7.3, 180, WHITE, 2.8), throne(3.8, 6, 80, { h: 1.7, cushion: 0x7a8890 }), throne(9, 6, -80, { h: 1.7, cushion: 0x7a8890 }), prop("hotelCoffeeTable", [6.4, 5.6], { v: { top: 0xd8d0c4, w: 1.1 }, solid: [1, 1] }),
    // North-east: the curio cabinet.
    prop("hotelCurio", [24.4, 3], { v: { w: 3.2 }, solid: [3.2, 0.9], use: look("The curio cabinet", "A skull, a snow globe of a hotel you do not recognise, a very small lion.", "The card says NOT FOR SALE in nine languages, one of them invented.") }),
    prop("hotelGiantLamp", [21.6, 3.6], { solid: [0.8, 0.8] }), prop("hotelGiantLamp", [27.2, 5.6], { solid: [0.8, 0.8] }), throne(22.8, 7.2, 130, { h: 1.7, cushion: 0x7a8890 }), throne(26, 7.2, -130, { h: 1.7, cushion: 0x7a8890 }), orchids(24.4, 7.4),
    // West: chess, mid-argument.
    prop("hotelChess", [5.6, 13.4], { solid: [1.4, 1.4], use: look("The chess table", "White to move. White has been to move since Tuesday.") }), throne(3.9, 13.4, 90), throne(7.4, 13.4, -90),
    orchids(3.2, 10.6), orchids(3.2, 16.4), orchids(8, 10.4),
    prop("hotelDaybed", [25.4, 11.4], { r: -90, solid: [2.2, 1.6] }), orchids(27, 13.3), orchids(23.4, 10.6),
    // South: long table, daybeds, candlelight on the way out.
    prop("hotelLongTable", [23.4, 22.6], { v: { w: 5 }, solid: [5, 2.2], use: { prompt: "Take a seat", encounter: "hotel_dining" } }), prop("hotelGiantLamp", [27.1, 20], { solid: [0.8, 0.8] }), prop("hotelGiantLamp", [27.1, 26.2], { solid: [0.8, 0.8] }), orchids(21.6, 26.9),
    prop("hotelDaybed", [5, 20.2], { v: { low: true }, solid: [2.2, 1.6], use: look("The daybed", "Somebody is asleep in here. It is you, in the photograph on the pillow.") }), prop("hotelDaybed", [5, 24.4], { v: { low: true }, solid: [2.2, 1.6] }), prop("hotelCandles", [7.5, 22.3], { solid: [0.9, 0.9] }),
    prop("hotelGiantLamp", [2.9, 22.3], { solid: [0.8, 0.8] }), orchids(8.6, 26.9), prop("hotelCandles", [13, 22.4], { solid: [0.9, 0.9] }), prop("hotelCandles", [18, 22.4], { solid: [0.9, 0.9] }), orchids(13.2, 26.2), orchids(17.8, 26.2), palm(3, 27.2, 0.9),
  ],
  crowd: [
    { at: [13.8, 7.95], look: { outfit: "tux" }, pose: "serve" }, { at: [17.4, 7.95], look: { outfit: "tux" }, pose: "idle" }, { at: [13.5, 9.9], r: 180, pose: "sit" }, { at: [17.5, 9.9], r: 180, pose: "sit" },
    { at: [3.95, 13.4], r: 90, pose: "sit", y: 0.1 }, { at: [20.1, 18.35], r: -125, pose: "sit", y: 0.1 }, { at: [24.6, 4.9], r: 180 }, { at: [21.7, 23.4], r: 180, pose: "sit" }, { at: [25.1, 21.8], pose: "sit" }, { path: [[17, 25], [17, 19.4]], speed: 0.6 },
  ].map((g) => ({ theme: "formal", ...g })),
  signs: [{ text: "Delano", at: [15.5, 2.98, 7.1], h: 0.6, color: 0xffe2a8, back: 0x3a322c }],
};

const massage = (x, z, use) => prop("hotelMassageTable", [x, z], { r: 90, solid: [1, 2], use });
const lounger = (x, z) => prop("hotelLounger", [x, z], { r: -90, solid: [0.9, 1.9] });
const bamboo = (x, z, r = 0, h = 2.5) => prop("hotelBamboo", [x, z], { r, v: { w: 1.6, h }, solid: [1.6, 0.6] });
const TREATMENT = { prompt: "Book a treatment", encounter: "spa_treatments" };

const spa = {
  theme: {
    base: "spa", floors: { PATH: "deckWood" }, patches: [{ floor: "deckWood", x: 14, y: 10, w: 2, h: 9 }, { floor: "deckWood", x: 20, y: 21, w: 7, h: 7 }, { floor: "deckWood", x: 3, y: 7, w: 5, h: 11 }],
    key: { color: 0xffdcae, intensity: 1.35, dir: [-0.45, 1, 0.55], shadow: 0.75 }, ambient: { sky: 0xcfe4e0, ground: 0x5a4630, intensity: 0.7 },
    water: { shallow: 0x5ad0c8, deep: 0x0e5a6a, glow: 0.55, basin: 0x4a9a98, coping: 0xb8b4a0, glint: 0x3a4a44 },
  },
  tiles: [{ tile: "WALL", x: 14, y: 1, w: 3, h: 1 }, { tile: "SPA", x: 14, y: 10, w: 2, h: 9 }],
  npcs: { spa_attendant_ash: { x: 21, y: 4, direction: "down" } },
  props: [
    // North: steam room, water wall and reception.
    prop("hotelSteamRoom", [6.8, 3.8], { v: { w: 6 }, solid: [6, 3], use: look("The steam room", "Forty-four degrees. You can hear a man in there negotiating with himself.") }),
    prop("hotelWaterWall", [22, 2.5], { v: { w: 8 }, solid: [8, 1.1] }), prop("hotelDesk", [21.5, 6], { v: { w: 4, style: "spa", kit: "spa", title: "The spa" }, solid: [4, 1.8], use: { npc: "spa_attendant_ash", prompt: "Reception" } }),
    bamboo(12.6, 2.6), orchids(17.4, 5.4), prop("hotelCandles", [10.6, 4], { solid: [0.9, 0.9] }), prop("hotelRobeRack", [25.9, 5.4], { v: { w: 2 }, solid: [2, 0.6] }),
    // Hot and cold plunge pools either side of a stone causeway.
    prop("hotelPoolSpout", [11.5, 10.35], { v: { w: 3.4 }, solid: [3.4, 0.6], use: { ...look("The hot plunge", "Forty degrees, and the only hot streak on the property."), area: [9, 10, 14, 11] } }),
    prop("hotelPoolSpout", [18.5, 10.35], { v: { w: 3.4, hot: false }, solid: [3.4, 0.6], use: { ...look("The cold plunge", "Eight degrees. It fixes everything for eleven seconds."), area: [16, 10, 21, 11] } }),
    ...[[8.6, 9.5, 0], [21.4, 9.5, 1], [8.6, 19.5, 0], [21.4, 19.5, 1]].map(([x, z, cold]) => prop("hotelPoolRocks", [x, z], { v: { glow: cold ? 0x9fe4ff : 0xffb868 }, solid: [0.8, 0.8] })),
    ...[11.5, 18.5].map((x) => prop("hotelPoolLiner", [x, 14.5])),
    ...[[14.4, 9.3], [22.4, 14.6], [7.9, 7.3], [10.2, 21.8], [20.4, 21.6], [12.3, 5.2]].map(([x, z]) => prop("hotelLanterns", [x, z], { solid: [0.8, 0.8] })),
    // West: treatment tables between bamboo screens.
    massage(5.6, 8.9, TREATMENT), bamboo(4.4, 10.6), massage(5.6, 12.4, TREATMENT), bamboo(4.4, 14.1), massage(5.6, 15.9, TREATMENT), prop("hotelRobeRack", [3.05, 18.9], { r: 90, solid: [2.4, 0.6] }),
    // East: loungers facing the cold pool.
    lounger(24.8, 9), lounger(24.8, 11), lounger(24.8, 13), lounger(24.8, 15), lounger(24.8, 17), ...[10, 14].map((z) => prop("cocktailTable", [26.3, z], { s: 0.7, solid: [0.6, 0.6] })), bamboo(26.5, 19, 90),
    // South: gravel garden, tea bar and daybeds.
    prop("hotelZenGarden", [6.4, 23.6], { v: { w: 5.4, d: 3 }, solid: [5.4, 3], use: look("The gravel garden", "Someone has raked $40 into the pattern. You are almost sure.") }), palm(3.8, 26.9, 0.9), orchids(6.4, 26.9), prop("hotelCandles", [9.9, 26.8], { solid: [0.9, 0.9] }),
    prop("hotelTeaBar", [15.5, 24.6], { v: { w: 3.4 }, solid: [3.4, 0.8], use: look("The tea bar", "Ginger, mint, or the one that tastes like an apology.") }), orchids(12.6, 24.6), orchids(18.4, 24.6), bamboo(13.4, 27.4, 0, 1.3), bamboo(17.6, 27.4, 0, 1.3),
    prop("hotelDaybed", [22, 23.2], { v: { low: true, c: 0xd8e0cc }, solid: [2.2, 1.6] }), prop("hotelDaybed", [25.4, 23.2], { v: { low: true, c: 0xd8e0cc }, solid: [2.2, 1.6] }), prop("hotelCandles", [23.7, 25.8], { solid: [0.9, 0.9] }), orchids(21, 26.9), palm(26.3, 26.9, 0.9),
  ],
  crowd: [
    { at: [11, 14.4], y: -0.5, pose: "idle", look: { outfit: "swim" } }, { at: [12.6, 16.6], y: -0.5, r: 210, pose: "idle" }, { at: [18.6, 15.4], y: -0.5, pose: "wave" }, { at: [5, 2.95], pose: "sit", y: 0.2 }, { at: [8, 2.95], pose: "sit", y: 0.2 },
    { at: [25, 11], r: -90, pose: "sit", y: 0.12 }, { at: [25, 15], r: -90, pose: "sit", y: 0.12 }, { at: [14.4, 26], r: 180, look: { outfit: "concierge" }, pose: "serve" }, { at: [16.4, 23.3], pose: "drink" }, { path: [[7.6, 20.8], [22, 20.8]], speed: 0.5 },
  ].map((g) => ({ theme: "pool", ...g })),
  signs: [],
};

export const HOTEL_ROOMS = { registration_lobby, hotel_tower, guest_corridor, guest_room, delano_wing, spa };
