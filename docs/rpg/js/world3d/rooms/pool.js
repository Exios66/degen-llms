/** Pool wing: the wave pool beach, cabanas, beach club, rave stage and Shark Reef. */

const bed = (x, z, w, d, n = 0, r = 0) => ({ p: "tropicBed", v: { w, d, n }, at: [x, z], r, solid: [w, d] });
const torch = (x, z, light = true) => ({ p: "tikiTorch", v: { light }, at: [x, z], solid: [0.6, 0.6] });

/** The beach's own furniture: slender fan palms, long rows of white loungers, red seats and red parasols. `up` lists how each back stands. */
const fan = (x, z, h = 7, { r = 0, lean = 0.3, lit = true, lamp = false, k = 0, y = 0 } = {}) => ({ p: "fanPalm", v: { h, lean, lit, lamp, k }, at: [x, z], r, y, ...(y < 0 ? {} : { solid: [0.6, 0.6] }) });
const rows = (x, z, r, n, { gap = 1.1, up = [0], towels = {}, use } = {}) => ({ p: "beachLoungers", v: { n, gap, up, towels }, at: [x, z], r, solid: [(n - 1) * gap + 0.7, 2], ...(use ? { use } : {}) });
const seats = (x, z, r, n, { use, towels = [1, 1, 0] } = {}) => ({ p: "redChairs", v: { n, towels }, at: [x, z], r, solid: [(n - 1) * 1.05 + 0.8, 1.4], ...(use ? { use } : {}) });
const brolly = (x, z, open = false, white = false) => ({ p: "redParasol", v: { open, white }, at: [x, z] });
/** What the whole resort garden is made of. */
const GARDEN = { wall: "poolStone", inlay: false, ground: 0x5a5c3a, floors: { PATH: "beachConcrete", AQUA: "beachConcrete", SAND: "beachSand" } };

/** Low and wide, so the resort stands whole over the garden wall with sky above it. */
const POOL_CAM = { pitch: 25, dist: 17.4, fov: 47, top: -2.4, south: 6, look: 2.4 };

/** Garden wall with its gables, rocks with terracotta pots, and fan palms of every height, low enough for the real buildings to stand clear of it (theme.city). */
const horizon = ({ rocks = [[5.6, 9, 2.7, 0, 3], [24.4, 8, 2.3, 4, 2]], gables = [11.6, 19.2, 21.6, 24] } = {}) => [
  { p: "poolGrove", v: { w: 64, rows: 2 }, at: [15, -7], y: -1.5 }, { p: "poolGrove", v: { w: 34, k: 5, rows: 2 }, at: [-7, 12], r: 90, y: -1.5 }, { p: "poolGrove", v: { w: 34, k: 5, rows: 2 }, at: [37, 12], r: -90, y: -1.5 },
  ...rocks.map(([x, w, h, k, pots]) => ({ p: "beachRocks", v: { w, h, k, pots }, at: [x, -0.7] })),
  ...gables.map((x) => ({ p: "wallGable", at: [x, 0.7], y: 1.12 })), ...[[0.7, 9], [0.7, 19], [29.3, 9], [29.3, 19]].map(([x, z]) => ({ p: "wallGable", at: [x, z], r: 90, y: 1.12 })),
  ...[[0.9, 5, 9], [0.9, 14, 7], [0.9, 24, 7], [29.1, 5, 9], [29.1, 14, 7], [29.1, 24, 7]].map(([x, z, n], k) => ({ p: "shrubRow", v: { n: n - 1.4, k: k % 3 }, at: [x, z], r: x < 9 ? 90 : -90, y: 1 })),
  ...[7.4, 23.4].map((sx, k) => ({ p: "shrubRow", v: { n: 12, k: 3 + k, low: true }, at: [sx, 28.6], y: 0.36 })),
  fan(2.4, -2.6, 8.4, { y: -0.5 }), fan(3.7, -3.4, 7.2, { r: 120, y: -0.5 }), fan(8.6, -2.6, 9, { r: 200, y: -0.5 }), fan(9.5, -3.2, 7.8, { r: 20, y: -0.5 }), fan(12.4, -4.6, 6, { r: 80, y: -0.5 }), fan(18, -4.2, 6.4, { r: 290, y: -0.5 }), fan(21.4, -3, 7.6, { r: 140, y: -0.5 }), fan(27.4, -2.4, 8.8, { r: 30, y: -0.5 }),
  fan(-1.6, 6, 8, { r: 40, y: -0.5 }), fan(-2.4, 15.5, 9, { r: 200, y: -0.5 }), fan(31.6, 8, 8.6, { r: 160, y: -0.5 }), fan(32.2, 17, 7.4, { r: 300, y: -0.5 }),
];
/** Gary the gull turns up in every room of this wing with something that is not his. */
const gary = (kit, x, z, say, { y = 0, r = 0, area } = {}) => ({ p: "poolGary", v: { kit }, at: [x, z], y, r, use: { prompt: "Look at the gull", say, height: y + 1, ...(area ? { area } : {}) } });
const swimmer = (x, z, r, pose, y = -0.78, look) => ({ at: [x, z], r, pose, theme: "pool", y, look: { outfit: "swim", ...look } });

const mandalay_beach = {
  theme: {
    base: "pool", ...GARDEN, cam: POOL_CAM, city: true,
    water: { shallow: 0x3fe8d8, deep: 0x0a6a9a, glow: 0.6, basin: 0x3fb8c0, coping: null, glint: 0xa08868 },
    grade: { sat: 1.2, contrast: 1.2, shadow: 0x081428, light: 0xfffdfa },
  },
  // One lagoon with a south-facing shore instead of four basins, and broad concrete walks around the sand.
  tiles: [
    { tile: "SAND", x: 2, y: 2, w: 26, h: 26 },
    { tile: "WATER", x: 8, y: 6, w: 14, h: 8 }, { tile: "WATER", x: 17, y: 4, w: 8, h: 2 },
    { tile: "PATH", x: 12, y: 2, w: 5, h: 4 }, { tile: "PATH", x: 4, y: 4, w: 8, h: 2 }, { tile: "PATH", x: 4, y: 6, w: 2, h: 16 },
    { tile: "PATH", x: 2, y: 14, w: 2, h: 3 }, { tile: "PATH", x: 6, y: 20, w: 20, h: 2 }, { tile: "PATH", x: 24, y: 14, w: 2, h: 6 },
    { tile: "PATH", x: 26, y: 14, w: 2, h: 3 }, { tile: "PATH", x: 14, y: 22, w: 3, h: 6 },
  ],
  // The edge of the grotto, the rails of the wave wall, the stones of both shores with the foot of the slide, the back of the towel stand, both ends of the buggy, a ball, the posts of the net, the gate to the reef.
  shut: [[25, 4], [10, 5], [12, 5], [7, 6], [6, 7], [7, 7], [22, 7], [22, 8], [22, 9], [27, 7], [27, 8], [27, 9], [26, 13], [17, 16], [11, 25], [4, 26], [2, 13]],
  npcs: { lifeguard_lou: { x: 18, y: 17 }, shark_reef_guide: { x: 6, y: 13 } },
  props: [
    ...horizon(),
    { p: "birdFlock", v: { n: 7, r: 7, h: 6.4 }, at: [15, 4] }, { p: "birdFlock", v: { n: 4, r: 4, h: 5, seed: 2, speed: 0.28 }, at: [21, 14] },
    { p: "surf", v: { w: 14, d: 6.4 }, at: [15, 14] }, { p: "poolFin", at: [15, 12.1], y: -0.12 },
    { p: "poolSlide", at: [3.1, 7.3], solid: [2, 2], use: { prompt: "Read the slide rules", say: ["No running. No diving. No asking the attendant if it is \"load-bearing\".", "Minimum height: this sign. Maximum dignity: also this sign.", "The scream at the first bend is recorded. The one at the second is not."] } },
    { p: "grottoFalls", v: { w: 8.6 }, at: [21, 3.6], solid: [8, 2.4], use: { prompt: "Look behind the falls", area: [17, 2.4, 25, 6], say: ["Behind the falls: a pump, a mop, and a man on his break. The magic is mostly the pump."] } },
    { p: "stoneGate", at: [15.5, 2.5] },
    // The wave wall with the stage on it; the riders of the slide climb out through the gap with the rails.
    { p: "waveWall", v: { w: 2.6 }, at: [9.3, 5.92] }, { p: "waveWall", v: { w: 4.6, k: 5 }, at: [14.7, 5.92] }, { p: "poolRails", at: [11.5, 5.95] },
    { p: "lagoonEdge", v: { n: 7, k: 3 }, at: [7.9, 9.5], r: 90, solid: [2.5, 3.4] }, { p: "lagoonEdge", v: { n: 7, k: 3 }, at: [22.1, 9.5], r: -90 }, { p: "lagoonEdge", v: { n: 3 }, at: [23.6, 6.05] },
    { p: "beachStage", v: { w: 5.8, d: 2.2 }, at: [8.8, 3.1], solid: [5.9, 2.3], use: { prompt: "Pool events", encounter: "pool_events" } },
    { p: "beachLights", v: { h: 5.4 }, at: [5.4, 2.5], solid: [0.6, 0.6] }, { p: "beachLights", v: { h: 5.4 }, at: [12.2, 2.5], solid: [0.6, 0.6] },
    ...[[6.5, 17.9], [23.7, 14.4]].map(([x, z]) => ({ p: "beachLights", v: { kind: "pole", h: 4.6, n: 5 }, at: [x, z], solid: [0.5, 0.5] })),
    { p: "surfRack", v: { n: 5 }, at: [2.8, 4.4], r: 90, solid: [3, 0.9], use: { prompt: "Rent a board", encounter: "pool_wave" } },
    { p: "guardChair", at: [20.3, 16.9], r: 180, solid: [1.7, 1.7], use: { prompt: "Ask Lou", npc: "lifeguard_lou" } }, { p: "poolBuggy", at: [26.7, 12.1], r: 4, solid: [1.6, 2], use: { prompt: "Admire the buggy", say: ["Top speed: a brisk jog. It has chased one gull this season and lost.", "The rescue log reads: 1 hat, 1 phone, 3 marriages."] } },
    { p: "beachKiosk", at: [26.5, 8.4], r: -90, solid: [3, 1.6], use: { prompt: "Ask for a towel", say: ["One towel per guest per day. The clerk has seen you before. The clerk has seen everyone before.", "\"Is it for you, or for the gull?\""] } },
    // Front row on the surf, and behind the rope the long white rows.
    seats(11.2, 16.8, 180, 5, { use: { prompt: "Lie down", say: ["The towel is warm. So is the drink.", "A wave set every hour. You have seen three and moved for none.", "Red seats are extra. Nobody has come to say how much."] } }),
    { p: "wickerPod", at: [22.9, 16.6], r: 180, solid: [1.8, 1.8] },
    { p: "beachRope", v: { n: 4, gap: 1.8 }, at: [11, 17.78] }, { p: "beachRope", v: { n: 2, gap: 1.8 }, at: [23.4, 17.9] },
    { p: "sandResort", at: [15.4, 16.6], solid: [1.8, 1.4], use: { prompt: "Inspect sandcastle", say: ["Forty-three storeys, three wings, one bucket. Better occupancy than the real one."] } },
    rows(10.2, 18.95, 180, 7, { up: [0.8, 0, 0.8, 0.8, 0, 0, 0.8], towels: { 1: "spread", 3: "roll" } }), rows(20.7, 18.95, 180, 6, { up: [0, 0.8, 0.8, 0, 0.8, 0.8], towels: { 2: "spread" } }),
    rows(8.7, 23, 180, 8, { up: [0, 0, 0, 0.8, 0, 0, 0, 0] }), rows(22.3, 23.3, 180, 5),
    // Lagoon sides.
    rows(6.75, 11.7, 90, 2, { up: [0.8], towels: { 0: "spread" } }), rows(23.7, 8.7, -90, 5, { up: [0.8, 0.8, 0, 0.8, 0.8], towels: { 0: "roll", 2: "spread" } }),
    ...[[8.2, 17.6], [10.7, 17.6], [13.4, 17.4], [19, 17.75], [21.8, 17.8], [24.15, 17.4], [22.5, 6.3], [22.6, 11.2], [22.9, 27.4], [4.3, 24.3], [11, 24.3]].map(([x, z]) => ({ ...brolly(x, z), ...(x === 13.4 ? {} : { solid: [0.4, 0.4] }) })),
    brolly(6.9, 16.6, true), brolly(24.9, 6.2, true), brolly(24.8, 11.4, true, true), brolly(26, 24.7, true), brolly(3.4, 13.1, true),
    // Changing cabins down the east side, volleyball and the castle contest.
    { p: "beachCabins", at: [26.9, 22.4], r: -90, solid: [6, 1.6], use: { prompt: "Knock on a hut", say: ["\"Occupied.\" It was occupied yesterday as well.", "Someone has been changing in there since the last wave set. Into what, nobody asks."] } },
    { p: "volleyNet", at: [8.2, 25.8], solid: [5.6, 0.4], use: { prompt: "Join the rally", say: ["Point to them. The sand was in your eyes, and also under your feet, and also winning."] } },
    { p: "beachBall", v: { r: 0.26 }, at: [9.6, 25] }, { p: "beachBall", v: { r: 0.3 }, at: [17.2, 16.3] },
    { p: "poolCastle", at: [20.4, 26.5], solid: [2.4, 1.8], use: { prompt: "Judge the castle", say: ["Second place. First went to the one shaped like the resort, on the grounds that the resort was judging.", "There is a moat. There is a gift shop. The child has thought about foot traffic."] } },
    { p: "poolBuried", at: [24.9, 26.3], r: 24, solid: [1, 2.2], use: { prompt: "Are you all right?", say: ["\"They said five minutes. What day is it?\"", "\"If a gull asks, you have not seen me. He has my wallet.\""] } },
    { p: "iceCart", at: [23.6, 13], solid: [1.7, 0.9], use: { prompt: "Buy a cone", encounter: "bar_beach_club" } },
    { p: "poolSignpost", at: [18.95, 23.1], r: -10, solid: [1.2, 0.5], use: { prompt: "What's on", encounter: "pool_events" } },
    { p: "poolNotice", v: { lines: ["No running", "No diving", "No standing on the wall", "Sound the horn once", "The sea decides"] }, at: [7.4, 15.1], r: 14, solid: [1, 0.5], use: { prompt: "Read the rules", say: ["Rule six has been scratched out. It was about a gull."] } },
    { p: "poolNotice", v: { title: "SHARK REEF", lines: ["Tunnel this way", "Five species", "One camera", "Do not tap"] }, at: [3, 12.7], solid: [1, 0.5], use: { prompt: "Read board", npc: "shark_reef_guide" } },
    { p: "poolNotice", v: { title: "SIGHTINGS", lines: ["9:10  shark", "9:11  a hat", "9:40  shark", "9:41  Kevin, 11"] }, at: [22.2, 14.9], r: -10, solid: [1, 0.5], use: { prompt: "Read sightings", say: ["The fin off the shore has been reported nine times. It is strapped to an eleven-year-old called Kevin.", "Somebody has added \"9:52, gull, took my chips\". Not that kind of chips."] } },
    gary("chip", 14.7, 19.2, ["This is Gary. He is holding a hundred-dollar chip and he will not be discussing it.", "The pit has his picture up. It is the only good photo anyone has of him."], { r: 20 }),
    // Towels and what people left on them.
    { p: "poolTowel", v: { art: "plain", k: 0 }, at: [6.9, 18.6], r: 80 }, { p: "poolTowel", v: { art: "ace", k: 1 }, at: [23.6, 27], r: 200 }, { p: "poolTowel", v: { art: "plain", k: 2 }, at: [12.6, 25.6], r: 172 },
    // On the water.
    { p: "poolFloat", v: { kind: "flamingo" }, at: [20.4, 7.2] }, { p: "poolFloat", v: { kind: "ring", c: 0x2fb6b4 }, at: [18.8, 5.5] },
    { p: "poolFloat", v: { kind: "lounge", c: 0xff7a3c, drift: 0.05 }, at: [21, 9.4], r: 20 }, { p: "poolFloat", v: { kind: "duck", c: 0xffd23a }, at: [9.6, 12.4] },
    // Palms straight out of the sand and the walk, a little planting along the walls.
    fan(6.5, 15.2, 7.6, { r: 200, lamp: true, k: 1 }), fan(25.6, 13.4, 8.2, { r: 30, lamp: true, k: 2 }), fan(18.05, 22.3, 9.4, { r: 150, k: 1, lamp: true }), fan(3.4, 23, 8.2, { r: 60 }), fan(27.2, 17.9, 6.6, { r: 260 }), fan(2.8, 18.4, 7.4, { r: 100, k: 2 }), fan(2.7, 10.4, 6.2, { r: 20 }), fan(27.2, 5.2, 7.2, { r: 180, lamp: true }),
    bed(2.9, 19.6, 1.3, 2.4, 2), bed(27, 4.4, 1.6, 1.6, 3), bed(3.2, 26.8, 2.2, 1.4, 4), bed(12.6, 27.2, 2, 1, 2), { p: "loungerStack", at: [25.9, 27], r: 90, solid: [2, 0.8] },
    // Sand on the walks.
    { p: "sandDrift", v: { l: 9, d: 1.3 }, at: [10.5, 20.05] }, { p: "sandDrift", v: { l: 8, d: 1.2, k: 1 }, at: [20.4, 20.05] }, { p: "sandDrift", v: { l: 8, d: 1.2, k: 1 }, at: [9.6, 21.95], r: 180 }, { p: "sandDrift", v: { l: 7, d: 1, k: 2 }, at: [21.8, 21.95], r: 180 },
    { p: "sandDrift", v: { l: 9, d: 1.3 }, at: [6, 16], r: -90 }, { p: "sandDrift", v: { l: 7, d: 1, k: 2 }, at: [4, 11.5], r: 90 }, { p: "sandDrift", v: { l: 7, d: 1, k: 2 }, at: [24, 16.6], r: 90 }, { p: "sandDrift", v: { l: 5, d: 1, k: 3 }, at: [14, 25], r: 90 }, { p: "sandDrift", v: { l: 5, d: 1, k: 3 }, at: [17, 25], r: -90 },
  ],
  crowd: [
    { at: [11.3, 18.9], r: 180, pose: "recline", theme: "pool", y: 0.12, look: { outfit: "swim" } }, { at: [23.7, 8.7], r: -90, pose: "recline", theme: "pool", y: 0.12, look: { outfit: "swim" } }, { at: [6.8, 12.3], r: 90, pose: "sit", theme: "pool", y: 0.02 }, { at: [10.15, 16.75], r: 180, pose: "phone", theme: "pool" }, { at: [13.3, 16.8], r: 180, pose: "sit", theme: "pool", y: 0.02 },
    swimmer(11.6, 11.8, 160, "cheer"), swimmer(10.7, 10.5, 60, "wave"), swimmer(22.6, 5.7, 200, "look_up", -0.8), swimmer(13.2, 10.9, 200, "swim", -0.72), swimmer(20.6, 11.6, 190, "point", -0.74), swimmer(12.6, 7.2, 60, "swim", -0.7),
    { at: [21, 9.3], r: 20, pose: "sit", theme: "pool", y: -0.25 },
    // The fin has been noticed.
    { at: [15.6, 14.3], r: 190, pose: "point", theme: "pool" }, { at: [16.6, 14.55], r: 170, pose: "photo", theme: "pool" }, { at: [13.7, 14.2], r: 160, pose: "cheer", theme: "pool" },
    { at: [7, 24.8], r: 0, pose: "cheer", theme: "pool" }, { at: [9.8, 26.9], r: 180, pose: "wave", theme: "pool" }, { at: [6.4, 27], r: 170, pose: "cheer", theme: "pool" }, { at: [27.1, 8.4], r: -90, theme: "pool", pose: "serve" },
    { at: [22, 26.4], r: -90, pose: "kneel", theme: "pool", look: { outfit: "swim" } }, { at: [20.4, 24.9], r: -10, pose: "point", theme: "pool" }, { at: [24.9, 25], r: -100, pose: "photo", theme: "strip" }, { at: [12.7, 25.8], r: 10, pose: "sit", theme: "pool", y: -0.3 },
    { path: [[4.9, 5], [4.9, 20.8], [24.8, 20.8], [24.8, 15]], theme: "pool" }, { path: [[8.3, 15.4], [21.3, 15.4]], theme: "pool" }, { path: [[15.5, 26], [15.5, 21], [6, 21]], theme: "pool", look: { carry: "towel" } }, { path: [[24.6, 20.4], [5, 20.4], [5, 5.2]], theme: "pool", look: { carry: "balloon" } },
    { at: [22.5, 13.6], r: 60, theme: "pool", pose: "drink" },
  ],
};

const BOOK = { prompt: "Book a cabana", encounter: "pool_cabanas" };
const cabana = (x, z, c, r = 0, use = null) => ({ p: "cabana", v: { c }, at: [x, z], r, solid: [3.6, 2.6], ...(use ? { use } : {}) });
const daybed = (x, z, c = 0xa8101e, r = 0) => ({ p: "daybed", v: { c }, at: [x, z], r, solid: [2.1, 2.1] });
const tub = (x, z) => ({ p: "hotTub", at: [x, z], use: { prompt: "Get in", encounter: "pool_hot_tubs", area: [x - 2.6, z - 2.6, x + 2.6, z + 2.6] } });

const cabana_row = {
  theme: {
    base: "pool", ...GARDEN, cam: POOL_CAM, city: true,
    water: { shallow: 0x5af0e0, deep: 0x1a8ab0, glow: 1, basin: 0x3fb8c0, coping: null, glint: 0xb08890 }, lamps: 1.25,
    air: [{ kind: "petals", n: 34 }, { kind: "fireflies", n: 46 }, { kind: "mist", n: 18, alpha: 0.045, color: 0xfff0dc }],
    grade: { sat: 1.16, contrast: 1.12, shadow: 0x0a1020, light: 0xfff6ea, bloom: 0.46 },
  },
  // Lotus canals run down the middle, a banyan growing out of the north one.
  tiles: [
    { tile: "SAND", x: 2, y: 2, w: 26, h: 26 }, { tile: "PATH", x: 2, y: 2, w: 26, h: 3 },
    { tile: "PATH", x: 12, y: 5, w: 6, h: 22 }, { tile: "PATH", x: 2, y: 13, w: 26, h: 5 },
    ...[[5, 5], [18, 5], [5, 18], [18, 18]].map(([x, y]) => ({ tile: "AQUA", x, y, w: 7, h: 7 })),
    ...[[6, 6], [19, 6], [6, 19], [19, 19]].map(([x, y]) => ({ tile: "WATER", x, y, w: 5, h: 5 })),
    { tile: "WATER", x: 14, y: 8, w: 2, h: 4 }, { tile: "WATER", x: 14, y: 19, w: 2, h: 5 },
  ],
  npcs: { hot_tub_hal: { x: 12, y: 9, direction: "left" }, cabana_curtis: { x: 15, y: 17 } },
  props: [
    ...horizon(),
    cabana(4.2, 3.6, 0x142c96), cabana(8.4, 3.6, 0xa8101e, 0, { ...BOOK, area: [2.4, 2.3, 10.2, 4.9] }),
    cabana(21.6, 3.6, 0xa8101e, 0, { ...BOOK, area: [19.8, 2.3, 27.6, 4.9] }), cabana(25.8, 3.6, 0x142c96),
    { p: "tikiBar", v: { w: 4, sign: "Shade Tax" }, at: [15, 3.7], solid: [4.4, 2.4], use: { prompt: "Order a drink", encounter: "bar_beach_club" } },
    ...[13, 14, 15, 16, 17].map((x) => ({ p: "stool", v: { c: 0x2fb6b4, back: false }, at: [x, 5.35] })),
    { p: "cabCanal", v: { l: 4 }, at: [15, 10] }, { p: "cabCanal", v: { l: 5, k: 2 }, at: [15, 21.5] }, { p: "cabRunner", v: { w: 26, d: 2 }, at: [15, 16.7] },
    { p: "cabBanyan", at: [15, 9.9], y: -0.1, use: { prompt: "Make a wish", area: [13.8, 7.8, 16.2, 12.2], say: ["One lantern per wish. Most of them say \"late checkout\".", "The banyan is two hundred years old. It arrived in 1999 on a truck, already two hundred years old.", "A new one near the bottom reads: \"my chips back\". It is signed with a footprint. Webbed."] } },
    tub(8.5, 8.5), tub(21.5, 8.5), tub(8.5, 21.5), tub(21.5, 21.5),
    { p: "fireFountain", v: { w: 4.4, d: 1.6 }, at: [15, 14.4], solid: [4.4, 1.6], use: { prompt: "Warm your hands", say: ["Three fires on a pond. Someone signed off on this.", "The lotus are real. The flames are metered."] } },
    cabana(3.9, 21.5, 0xa8101e, 90, BOOK), cabana(26.1, 21.5, 0x142c96, -90), cabana(26.1, 15.5, 0xa8101e, -90, { ...BOOK, area: [24.8, 13.7, 27.4, 23.3] }),
    daybed(3.6, 9.4, 0xa8101e, 45), daybed(26.4, 9.4, 0xa8101e, -45),
    rows(7.5, 26, 0, 4, { up: [0.8, 0.8, 0], towels: { 1: "spread" }, use: { prompt: "Lie down", say: ["You close your eyes for one minute. It is now a different kind of evening."] } }), rows(21.5, 26, 0, 4, { up: [0, 0.8, 0.8, 0.8], towels: { 2: "roll" } }), brolly(5.3, 25.4), brolly(9.7, 25.4, true), brolly(19.3, 25.4, true), brolly(23.7, 25.4),
    { p: "poolBoard", v: { title: "Hot tubs", lines: ["99 degrees", "All day", "Every day", "Ask Hal why"] }, at: [12.7, 12.1], r: 12, solid: [1, 0.6], use: { prompt: "Read board", say: ["Under \"Every day\" someone has added \"even the ones with rain\". It does not rain. That is Hal's point."] } },
    { p: "poolBoard", v: { title: "7:40 pm", lines: ["Happy hour, held over", "by popular demand", "Do not adjust", "your watch"], c: "#ffb0c8" }, at: [6.6, 13.1], r: 10, solid: [1, 0.6], use: { prompt: "Check the time", say: ["It is always twenty to eight at the Cabana Row bar. Happy hour ends at eight.", "Your phone disagrees. Your phone is not a paying guest."] } },
    { ...daybed(15, 25.8, 0xa8101e), use: { prompt: "Grab a towel", say: ["One towel per guest. You take two. Nobody has ever stopped anybody."] } },
    { p: "cabMassage", at: [25.6, 12.5], r: 90, solid: [2.1, 1.6], use: { prompt: "Whisper", say: ["Hot stones, cold cucumber, no phone. He has been here since the 7:40 last Thursday."] } },
    gary("towel", 10.6, 18.9, ["Gary has a towel on his head and two more under his wing. One towel per guest, Gary.", "He was asked to leave. He was asked in a robe-only area, by a man in a robe, and it went nowhere."], { r: 20 }),
    ...[[4.4, 12.6], [18.9, 13.2], [18.6, 17.7], [11.2, 17.9]].map(([x, z]) => ({ p: "cabMister", at: [x, z], solid: [0.6, 0.6] })),
    { p: "cabLanterns", v: { w: 7.4, h: 4.6, n: 5 }, at: [8.5, 12.3] }, { p: "cabLanterns", v: { w: 7.4, h: 4.6, n: 5, k: 2 }, at: [21.5, 12.3] }, { p: "cabLanterns", v: { w: 7.4, h: 4.6, n: 5, k: 2 }, at: [8.5, 18.1] }, { p: "cabLanterns", v: { w: 7.4, h: 4.6, n: 5 }, at: [21.5, 18.1] },
    bed(3.4, 12.1, 1.4, 1, 1), fan(2.6, 12.3, 6.8, { r: 40, lamp: true }), bed(3.4, 18.3, 2, 0.8, 2), bed(26.5, 18.4, 2, 0.9, 0),
    fan(12.4, 6.5, 6.4, { r: 90, lamp: true }), fan(17.6, 6.5, 7, { r: 270, lamp: true, k: 1 }), bed(3.3, 26.3, 2, 1.6, 4), fan(3, 26, 7, { r: 20, y: -0.01 }), bed(26.7, 26.3, 2, 1.6, 1), fan(27, 26, 7.6, { r: 120, k: 2, y: -0.01 }),
    bed(11.6, 26.6, 1.4, 1.1, 2), bed(18.4, 26.6, 1.4, 1.1, 3),
    torch(6.3, 5, false), torch(23.7, 5, false),
  ],
  crowd: [
    swimmer(8, 7.4, 20, "sit", -0.42), swimmer(9.6, 8.2, -70, "drink", -0.62), swimmer(7.2, 9.2, 80, "talk", -0.62), swimmer(21.4, 7.3, 0, "sit", -0.42), swimmer(22.7, 8.6, -90, "phone", -0.62),
    swimmer(20.2, 21, 70, "wave", -0.62), swimmer(22.6, 21.6, -80, "talk", -0.62), swimmer(8.6, 20.6, 10, "drink", -0.6), swimmer(7.3, 21.8, 60, "talk", -0.62), swimmer(9.8, 22, -70, "clap", -0.62),
    { at: [15, 3.4], r: 0, theme: "pool", pose: "serve" }, { at: [14, 5.35], r: 180, theme: "pool", pose: "sit", y: 0.2 }, { at: [16, 5.35], r: 180, theme: "club", pose: "sit", y: 0.2 },
    { at: [21.6, 3], r: 0, theme: "pool", pose: "sit", y: 0.14 }, { at: [7.9, 3], r: 0, theme: "club", pose: "sit", y: 0.14 }, { at: [8.9, 3], r: 0, theme: "club", pose: "sit", y: 0.14 }, { at: [3.7, 9.5], r: 45, theme: "pool", pose: "sit", y: 0.14 }, { at: [26.4, 9.4], r: -45, theme: "pool", pose: "sit", y: 0.14 },
    { at: [16.6, 12.6], r: 190, theme: "club", pose: "look_up" }, { at: [17.3, 12.4], r: 200, theme: "club", pose: "photo" }, { at: [25.2, 13.4], r: 0, theme: "casino", pose: "talk", look: { outfit: "robe", color: 0xf4ece0, accent: 0xe2ac4a } }, { at: [12.6, 22.4], r: 90, theme: "pool", pose: "look_up" },
    { path: [[4, 16], [24, 16], [24, 13.2], [19.6, 13.2], [19.6, 16]], theme: "pool" }, { path: [[13, 11.6], [13, 7], [16.9, 7], [16.9, 11.6]], theme: "club" }, { path: [[13, 24.4], [13, 18.6]], theme: "pool" }, { path: [[17, 18.6], [17, 24.6]], theme: "pool", look: { carry: "towel" } }, { path: [[18, 5.4], [18, 16], [11.8, 16], [11.8, 5.4]], theme: "pool", pose: "tray", look: { carry: "tray", outfit: "polo", color: 0xe2a03a } },
  ],
};

const clubRow = (x, z, r, towels, opts = {}) => rows(x, z, r, towels, { up: [0.8, 0.8, 0], towels: { 1: "spread", 3: "roll" }, ...opts });
const shell = (x, z, r, c) => ({ p: "clubShell", ...(c ? { v: { c } } : {}), at: [x, z], r, solid: [2, 2] });

const beach_club = {
  theme: {
    base: "pool", ...GARDEN, floors: { ...GARDEN.floors, STAGE: "deckWood" }, wallHeight: 1.1, cam: POOL_CAM, city: true,
    water: { shallow: 0x6afae8, deep: 0x1a8ae0, glow: 0.9, basin: 0x5ad0f0, coping: 0xfff0f4, glint: 0xb08898 },
    air: ["confetti", { kind: "bubbles", n: 60 }], grade: { sat: 1.24, contrast: 1.1, shadow: 0x200a24, light: 0xfff6f4 },
  },
  tiles: [
    { tile: "SAND", x: 2, y: 2, w: 26, h: 26 }, { tile: "PATH", x: 13, y: 2, w: 5, h: 5 }, { tile: "PATH", x: 9, y: 6, w: 13, h: 18 }, { tile: "STAGE", x: 18, y: 5, w: 9, h: 2 }, { tile: "STAGE", x: 22, y: 14, w: 6, h: 3 },
    { tile: "WATER", x: 10, y: 8, w: 11, h: 8 },
  ],
  npcs: { beach_dj: { x: 15, y: 17, direction: "down" } },
  props: [
    ...horizon(),
    { p: "poolBanner", v: { text: "HAPPY HOUR 2 TO 5  ALSO 5 TO 2", c: 0xc4182a, every: 52 }, at: [15, -14], y: 10 }, { p: "clubDeck", at: [15.5, 15] },
    { p: "stoneGate", v: { text: "MOOREA BEACH CLUB", w: 3.8 }, at: [15.5, 2.5] },
    { p: "stoneGate", v: { text: "MOONLIGHT RAVE" }, at: [26.6, 15.5], r: -90 }, { p: "cabRunner", v: { w: 5.4, d: 1.6 }, at: [24.4, 15.5] },
    { p: "clubFlamingo", at: [13.9, 11.6], r: 14, use: { prompt: "Salute the flamingo", area: [10, 7.4, 21, 16.4], say: ["Her name is Moorea. The club is named after her, and she knows.", "Four and a half metres of vinyl. She has been a headliner here longer than anyone who can sing.", "She lists slightly to port after two in the afternoon. So does everybody."] } },
    { p: "clubJets", v: { n: 6, gap: 1.7 }, at: [15.5, 7.86] }, { p: "clubJets", v: { n: 4, gap: 1.7, reach: 2.2, h: 1.3 }, at: [9.9, 12], r: 90 }, { p: "clubJets", v: { n: 4, gap: 1.7, reach: 2.2, h: 1.3 }, at: [21.1, 12], r: -90 },
    { p: "beachDecks", at: [15.5, 18.4], solid: [2.8, 0.8], use: { npc: "beach_dj", prompt: "Request a song" } },
    { p: "poolSpeakers", v: { c: 0xffd35a }, at: [12.9, 18.3], solid: [1.7, 0.8] }, { p: "poolSpeakers", v: { c: 0xffd35a }, at: [18.1, 18.3], solid: [1.7, 0.8] },
    { p: "clubCannon", at: [11.3, 18.4], r: 38, solid: [0.8, 0.8], use: { prompt: "Pull the cord", say: ["Paper, foam, applause. The paper is recycled. The applause is not.", "It goes off by itself every five seconds. You were never in charge of it."] } }, { p: "clubCannon", v: { delay: 2.5 }, at: [19.7, 18.4], r: -38, solid: [0.8, 0.8] },
    { p: "clubPineapple", v: { y: 4.4 }, at: [18.9, 21], s: 0.8 },
    { p: "beachFloor", v: { w: 4, d: 3, tones: [0xff5f98, 0xffd35a, 0x4ad8d0] }, at: [15.5, 21], use: { prompt: "Dance", encounter: "pool_beach_club", area: [12, 20, 19, 23] } },
    { p: "tikiBar", v: { w: 6, sign: "Tiki Tide" }, at: [23, 3.7], solid: [6.4, 2.4], use: { prompt: "Order a drink", encounter: "bar_beach_club" } },
    ...[21, 22, 23, 24, 25].map((x, i) => ({ p: "stool", v: { c: i % 2 ? 0xa8101e : 0xf3e6cd, back: false }, at: [x, 5.4] })),
    shell(4, 4.1, 30, 0xc4182a), shell(7.1, 3.6, 0, 0xe6d3ae), shell(10.2, 3.9, -20, 0xc4182a),
    { ...clubRow(7.5, 11.5, 90, 6, { use: { prompt: "Lie down", say: ["Bass travels well through a lounger."] } }), solid: [6.6, 2.1] }, clubRow(23.5, 10.7, -90, 6), ...[[6.3, 8.5, true], [6.3, 11.5], [6.3, 14.5, true], [24.9, 8], [24.9, 10.7, true], [24.9, 13.4]].map(([x, z, open]) => brolly(x, z, open)),
    daybed(4, 9.2, 0xa8101e, 80), daybed(4, 13, 0xa8101e, 90), daybed(26.5, 9, 0xa8101e, -80), daybed(26.5, 12, 0xa8101e, -90),
    { p: "firePitLounge", v: { c: 0xfff0e8, accent: 0xc4182a }, at: [6, 20.4], solid: [4.8, 4], use: { prompt: "Sit by the fire", say: ["The fire is gas. The feeling is not.", "Somebody is explaining crypto. The fire does its best."] } },
    { p: "clubIceSwan", at: [24.2, 20], solid: [2, 2], use: { prompt: "Help yourself", say: ["The swan was carved at noon. By nine it is a duck. By ten, a rumour.", "Shrimp count: forty. Guest count: also forty. You take four."] } },
    { p: "clubTower", at: [23.6, 23.6], solid: [1.3, 1.3], use: { prompt: "Pull a block", say: ["It holds. A stranger exhales on your behalf.", "House rules: whoever drops it buys the round. The house has never dropped it."] } },
    { p: "festoon", v: { w: 13, h: 3.3, sag: 0.6, tones: [0xffd08a, 0xff6a5a] }, at: [15.5, 7.2] }, { p: "festoon", v: { w: 13, h: 3.4, sag: 0.6, tones: [0xffd08a] }, at: [15.5, 24] },
    { p: "poolFloat", v: { kind: "pizza" }, at: [17.4, 12.4] }, { p: "poolFloat", v: { kind: "lounge", c: 0x9a5aff, drift: 0.05 }, at: [18.9, 9.9], r: 20 }, { p: "poolFloat", v: { kind: "donut", c: 0xe0a860 }, at: [12.6, 14] }, { p: "poolFloat", v: { kind: "banana", drift: 0.05 }, at: [18.6, 14.1], r: 60 },
    { p: "beachBall", v: { r: 0.26 }, at: [10.5, 26.2], solid: [0.7, 0.7] }, { p: "beachBall", v: { r: 0.3 }, at: [20.8, 17.3], solid: [0.7, 0.7] },
    { p: "poolBoard", v: { title: "Tonight", lines: ["Sunset set  6", "Fire pit  8", "Neon on  9", "Rave next door"], c: "#ff9ad0" }, at: [12.2, 3.1], solid: [1, 0.6], use: { prompt: "What's on", encounter: "pool_events" } },
    gary("shades", 18.9, 26.1, ["Gary has a wristband, a chain and a table. You have a queue.", "He tips in chips. Everyone knows whose. Nobody is saying."], { y: 0.74, area: [18.4, 25.4, 19.6, 26.6] }),
    { p: "surfRack", v: { n: 4 }, at: [22, 26.7], solid: [3.6, 0.9] }, { p: "poolTowel", v: { art: "ace", k: 1 }, at: [8.6, 25.6], r: 20 }, { p: "poolTowel", v: { art: "sun", k: 0 }, at: [25.6, 23.7], r: -20 },
    { p: "cocktailTable", at: [12, 26], solid: [0.7, 0.7] }, { p: "cocktailTable", at: [18.9, 26.1], solid: [0.7, 0.7] }, { ...shell(15.5, 26.4, 0), use: { prompt: "Sit in the shell", say: ["It is a throne for people who say \"we\" about a DJ. You fit perfectly."] } },
    bed(3, 6.6, 1.6, 1.4, 1), fan(3, 6.6, 6.8, { r: 30, lamp: true, y: -0.01 }), { ...bed(2.9, 16.4, 1.5, 2, 2), solid: [1.5, 2.4] }, fan(2.9, 16.4, 7.6, { r: 120, k: 1, y: -0.01 }), { ...bed(27.1, 6.9, 1.5, 1.2, 3), solid: [1.7, 1.2] }, bed(27.1, 17.9, 1.5, 1.4, 4), fan(27.2, 17.9, 7.2, { r: 240, y: -0.01, lamp: true }),
    bed(4.4, 26.2, 3.4, 1.6, 0), fan(3, 26, 7.8, { r: 80, k: 2, y: -0.01 }), bed(26.6, 26.4, 2, 1.4, 2), fan(27, 26, 6.6, { r: 200, y: -0.01, lamp: true }),
    torch(9.3, 23.8), torch(21.7, 23.8),
  ],
  crowd: [
    ...[[12.6, 20.4, "dance"], [13.7, 21.3, "cheer"], [14.7, 20.6, "dance"], [16.4, 20.5, "cheer"], [17.6, 21, "dance"], [18.7, 20.6, "cheer"], [12.3, 22.1, "dance"], [13.6, 22.7, "dance"], [15.1, 22.2, "photo"], [16.6, 22.5, "dance"], [18, 22.4, "cheer"], [19.2, 22.2, "dance"], [11.3, 20.9, "clap"], [20.3, 20.9, "clap"]]
      .map(([x, z, pose], i) => ({ at: [x, z], r: 180 + ((i * 53) % 70) - 35, pose, theme: i % 4 === 3 ? "club" : "pool", ...(pose === "clap" ? { look: { carry: "drink" } } : {}) })),
    swimmer(12.2, 14.9, -20, "cheer", -0.75), swimmer(16.6, 10.6, 30, "cheer", -0.75), swimmer(10.9, 14, 90, "wave", -0.8), swimmer(14.6, 14.6, 10, "swim", -0.68), swimmer(16.6, 14.4, -10, "clap", -0.8), swimmer(19.8, 12.3, -80, "photo", -0.8), swimmer(16.4, 8.9, 10, "look_up", -0.8), swimmer(17.6, 13.8, 20, "swim", -0.68),
    { at: [18.9, 9.8], r: 20, pose: "sit", theme: "pool", y: -0.25 }, { at: [18.6, 14.1], r: 60, pose: "sit", theme: "pool", y: -0.1 },
    { at: [23, 3.4], r: 0, theme: "pool", pose: "serve" }, { at: [22, 5.4], r: 180, theme: "club", pose: "sit", y: 0.2 }, { at: [24, 5.4], r: 180, theme: "pool", pose: "sit", y: 0.2 },
    { at: [4, 20.4], r: 90, pose: "sit", theme: "club", y: 0.02 }, { at: [7.9, 21], r: -90, pose: "sit", theme: "pool", y: 0.02 }, { at: [7.1, 3.8], r: 0, pose: "sit", theme: "club", y: 0.14 }, { at: [26.2, 9], r: -80, pose: "sleep", theme: "pool", y: 0.14 },
    { at: [22.7, 21.4], r: 60, pose: "talk", theme: "pool" }, { at: [24.6, 24.6], r: 210, pose: "point", theme: "pool" }, { at: [22.5, 24.2], r: 120, pose: "clap", theme: "pool" },
    { path: [[21.6, 7], [21.6, 16.6], [9.5, 16.6], [9.5, 7]], theme: "pool" }, { path: [[15.5, 4], [15.5, 7], [22, 7]], theme: "club" }, { path: [[9.5, 24.8], [21, 24.8], [21.6, 17], [9.6, 17]], theme: "pool", pose: "tray", look: { carry: "tray", outfit: "polo", color: 0xc4182a } },
  ],
};

/** Parts of the resort day, as `when` takes them. */
const [DAYLIGHT, AFTER_DARK] = [[0, 1], [2, 3]];
const CROWD = [[8.6, 11.6, "cheer"], [10, 11.3, "dance"], [11.6, 11.7, "cheer"], [13, 11.3, "dance"], [14.3, 11.9, "cheer"], [16.8, 11.5, "cheer"], [18.2, 11.9, "dance"], [19.6, 11.4, "cheer"], [21, 11.8, "dance"], [22.4, 11.5, "cheer"], [9.2, 13.4, "dance"], [10.9, 13.2, "cheer"], [12.5, 13.6, "dance"], [18.4, 13.4, "cheer"], [20, 13.5, "dance"], [21.7, 13.3, "cheer"], [9.6, 15.4, "cheer"], [11.4, 15.2, "photo"], [13.1, 15.6, "cheer"], [18, 15.5, "dance"], [19.7, 15.2, "cheer"], [21.4, 15.6, "dance"], [10.6, 17.3, "dance"], [12.4, 17.2, "cheer"], [18.8, 17.4, "cheer"], [20.4, 17.2, "dance"], [12.8, 19.3, "dance"], [18.2, 19.4, "cheer"], [11.4, 20.9, "cheer"], [19.7, 21, "dance"], [12.6, 22.6, "clap"], [18.4, 22.9, "photo"], [14.1, 13.8, "dance"], [13.9, 17.7, "cheer"], [14, 21, "cheer"], [17, 14.4, "cheer"], [17.1, 18.6, "dance"], [17, 21.2, "cheer"], [16.9, 16.6, "cheer"], [10.4, 19.3, "clap"], [21.9, 17.5, "cheer"], [8.7, 17, "photo"], [11, 12.4, "clap"], [20.4, 12.6, "cheer"]];

const rave_stage = {
  theme: {
    base: "pool", ...GARDEN, floors: { ...GARDEN.floors, PATH: "stageBoards" }, wallHeight: 1.1, cam: POOL_CAM, city: true, lamps: 1.2,
    air: [{ kind: "embers", n: 40, night: true }, { kind: "glitter", n: 40 }, { kind: "mist", n: 18, alpha: 0.025, color: 0xa890d8 }],
    grade: { sat: 1.2, contrast: 1.12, shadow: 0x0a0a1c, light: 0xfff6f2, bloom: 0.5 },
  },
  tiles: [{ tile: "SAND", x: 3, y: 10, w: 24, h: 18 }, { tile: "STAGE", x: 3, y: 3, w: 24, h: 7 }],
  npcs: { rave_dj: { x: 15, y: 6 } },
  props: [
    ...horizon(),
    { p: "raveStage", at: [15.5, 3.9], solid: [22.4, 2] }, { p: "rope", v: { n: 8 }, at: [8.95, 10.6], solid: [7.5, 0.7] }, { p: "rope", v: { n: 7 }, at: [21.55, 10.6], solid: [6.5, 0.7] }, ...[[9.4, 0], [12, 0.25], [19, 0.25], [21.6, 0]].map(([x, delay]) => ({ p: "raveJet", v: { delay }, at: [x, 5.2], solid: [0.5, 0.5] })),
    { p: "beachFloor", v: { w: 9, d: 4 }, at: [15.5, 7] },
    { p: "beachDecks", v: { w: 3.4, text: "MOONLIGHT", c: 0x9a4aff, c2: 0x35e0ff }, at: [15.5, 7.5], solid: [3.4, 0.8], use: { npc: "rave_dj", prompt: "Hail the DJ" } },
    { p: "poolSpeakers", v: { tall: true }, at: [4.6, 6.2], solid: [1.1, 0.9] }, { p: "poolSpeakers", v: { tall: true }, at: [26.4, 6.2], solid: [1.1, 0.9] },
    { p: "poolSpeakers", at: [9.2, 8.6], solid: [1.7, 0.9] }, { p: "poolSpeakers", at: [21.8, 8.6], solid: [1.7, 0.9] },
    { p: "laserFan", at: [7.3, 5], y: 4.6 }, { p: "laserFan", v: { c: 0xff5ad0 }, at: [23.7, 5], y: 4.6 }, { p: "laserFan", v: { c: 0x5ab4ff, n: 6 }, at: [15.5, 4.6], y: 6.9 },
    { p: "neonBar", at: [4, 15], r: 90, solid: [4, 2], use: { prompt: "Order a drink", encounter: "bar_beach_club" } }, { p: "neonBar", v: { c: 0x35e0ff, c2: 0xff4fb8 }, at: [26, 15], r: -90, solid: [4, 2], use: { prompt: "Order a drink", encounter: "bar_beach_club" } },
    ...[14, 15, 16].flatMap((z) => [{ p: "stool", v: { c: 0x7a4ce0, back: false }, at: [5.5, z] }, { p: "stool", v: { c: 0x7a4ce0, back: false }, at: [24.5, z] }]),
    { p: "glowSticks", at: [8.6, 19.4], solid: [0.7, 0.7], use: { prompt: "Take a glow stick", say: [{ say: "It is already glowing. It was glowing before you got here.", when: AFTER_DARK }, { say: "It is glowing. The sun is glowing harder. Try again at dusk.", when: DAYLIGHT }, "You now have eleven glow sticks and no pockets."] } },
    { p: "lightPools", at: [15.5, 15.5] }, { p: "lightPools", v: { w: 12, d: 6, tones: [0x35e0ff, 0xff4fb8, 0x9a5aff] }, at: [15.5, 23.4] },
    { p: "raveWands", v: { spots: CROWD.filter(([, , pose]) => pose === "cheer").map(([x, z]) => [x - 15.5, z - 15]) }, at: [15.5, 15], when: AFTER_DARK },
    { p: "ravePuppet", at: [8.4, 14.6], solid: [0.3, 0.3], use: { prompt: "Look up", say: ["A jellyfish on a stick. Its bearer has a pilot's licence, and this is what he does instead.", "It is a loan from the reef next door. The reef does not know."] } }, { p: "ravePuppet", v: { kind: "squid", c: 0x5ae8ff, c2: 0xb46aff, h: 3 }, at: [22.6, 14.4], solid: [0.3, 0.3] }, { p: "ravePuppet", v: { kind: "fish", c: 0xffa04a, c2: 0xff5ac0, h: 2.9 }, at: [21.3, 19] }, { p: "raveTotem", at: [10.2, 18.2] }, { p: "raveTotem", v: { kind: "ray" }, at: [11.6, 24.6], solid: [0.6, 0.6] },
    { p: "raveOrb", at: [12.6, 14.4] }, { p: "raveOrb", v: { c: 0x4ae0ff, r: 0.7, phase: 0.45 }, at: [19, 16] },
    { p: "ravePodium", at: [8, 9.4], solid: [1.3, 1.3], use: { prompt: "Ask for a turn", say: ["There is a list. You are on it, under \"maybe\"."] } }, { p: "ravePodium", v: { c: 0xff5ac8, k: 3 }, at: [23, 9.4], solid: [1.3, 1.3] },
    { p: "glowSticks", at: [21.2, 20.4], solid: [0.7, 0.7] }, { p: "glowSticks", at: [12.6, 24.8], solid: [0.7, 0.7] }, { p: "glowSticks", at: [18.4, 26.4], solid: [0.7, 0.7] },
    { p: "beachBall", v: { r: 0.3, glow: true }, at: [10.4, 14.3], solid: [0.6, 0.6] }, { p: "beachBall", v: { r: 0.28, glow: true }, at: [13.8, 21.6], solid: [0.7, 0.7] },
    { p: "firePitLounge", v: { c: 0x6a4a9a, accent: 0xff4fb8 }, at: [6.6, 22.6], solid: [4.8, 4], use: { prompt: "Take five", say: ["Your ears ring in B flat."] } },
    { p: "firePitLounge", v: { c: 0x6a4a9a, accent: 0xff4fb8 }, at: [24, 22.6], solid: [4.8, 4] },
    { p: "festoon", v: { w: 7, h: 2.6, sag: 0.45, tones: [0xff4fb8, 0x35e0ff, 0xffe04a] }, at: [6.8, 19.6] }, { p: "festoon", v: { w: 7, h: 2.6, sag: 0.45, tones: [0xff4fb8, 0x35e0ff, 0xffe04a] }, at: [23.4, 19.6] },
    { p: "poolBoard", v: { title: "Set times", lines: ["9   Moonrise", "11  Moonrise (dub)", "1   Same moon", "3   Ask it nicely"], c: "#8af0ff" }, at: [19.2, 24.2], r: -10, solid: [1, 0.6], use: { prompt: "Read set times", say: ["Every act is the moon. It is under contract until sunrise.", "Rider: one ladder, no wolves."] } },
    gary("glow", 20.7, 25.4, ["Gary is wearing two glow sticks and has lost his voice, which nobody requested back.", "He keeps shouting one word. It might be the name of the DJ. It might be \"chips\"."], { r: 10 }),
    bed(4.2, 11, 1.8, 1.4, 1), fan(4, 11, 7, { r: 60, lamp: true, y: -0.01 }), bed(26, 11, 1.8, 1.4, 2), fan(26.2, 11, 7.6, { r: 240, k: 1, lamp: true, y: -0.01 }),
    bed(4, 26.8, 1.8, 1.4, 3), fan(3.8, 26.8, 7, { r: 10, y: -0.01 }), bed(26.2, 26.8, 1.8, 1.4, 4), fan(26.4, 26.8, 6.6, { r: 130, k: 2, y: -0.01 }), { ...bed(10.6, 27, 1.8, 1, 0), solid: [2.4, 1] }, { ...bed(20.4, 27, 1.8, 1, 1), solid: [2.4, 1] },
    torch(13.6, 26.9), torch(17.4, 26.9),
  ],
  crowd: [
    // The pit fills at dusk and goes home at dawn. By day a few early ones keep their places, and the crew sweeps up.
    ...CROWD.map(([x, z, pose], i) => ({ at: [x, z], r: 180 + (15.5 - x) * -2 + ((i * 47) % 30) - 15, pose, theme: i % 3 ? "club" : "pool", ...(i % 9 === 4 ? {} : { when: AFTER_DARK }) })),
    { at: [11.4, 9.9], r: 150, pose: "sweep", when: DAYLIGHT, look: { outfit: "polo", color: 0x26242c } }, { at: [18.9, 10.1], r: 200, pose: "phone", when: DAYLIGHT, look: { outfit: "polo", color: 0x26242c } },
    { at: [12.4, 15.4], r: 160, pose: "sit", when: DAYLIGHT, theme: "pool", y: -0.3 }, { at: [13.5, 15.7], r: 190, pose: "sit", when: DAYLIGHT, theme: "pool", y: -0.3 }, { at: [18.6, 18.4], r: 170, pose: "kneel", when: DAYLIGHT, theme: "pool", look: { outfit: "swim" } }, { at: [19.8, 13.6], r: 200, pose: "photo", when: DAYLIGHT, theme: "strip" },
    { at: [9.6, 24.6], r: 60, pose: "talk", theme: "club" }, { at: [10.6, 25.3], r: -120, pose: "clap", theme: "pool" }, { at: [13.1, 24.6], r: 150, pose: "photo", theme: "club" }, { at: [21, 21.8], r: 200, pose: "dance", theme: "pool" }, { at: [25.6, 21.4], r: -60, pose: "sleep", theme: "club", y: 0.02 },
    { at: [8, 9.4], r: 15, pose: "dance", theme: "club", y: 0.63 }, { at: [23, 9.4], r: -15, pose: "dance", theme: "club", y: 0.63 },
    { at: [4.6, 22.6], r: 90, pose: "sit", theme: "club", y: 0.02 }, { at: [25.9, 23.2], r: -90, pose: "phone", theme: "club", y: 0.02 }, { path: [[15.4, 25.5], [15.4, 11]], theme: "club" }, { path: [[15.9, 13], [15.9, 23.5], [21, 23.5]], theme: "club", look: { carry: "drink" } },
  ],
};

const reef_tunnel = {
  theme: {
    base: "reef", water: null, cove: null, wall: "reef", floors: { AQUA: "reefStone" }, patches: [{ floor: "blackMarble", x: 3, y: 14, w: 24, h: 2 }],
    cam: { pitch: 35, dist: 15, fov: 42, top: -1.4, look: 1.7 }, fog: { color: 0x0d5a86, near: 24, far: 60 }, haze: { amount: 0.05 }, air: [{ kind: "bubbles", n: 70 }, { kind: "dust", n: 60, color: 0xc8f8ff }],
    grade: { sat: 1.2, contrast: 1.12, shadow: 0x02142c, light: 0xf0fbff },
    key: { color: 0xe4f0ff, intensity: 1.25, dir: [-0.3, 1, 0.5] }, ambient: { sky: 0x8ac0ff, ground: 0x1a4070, intensity: 1.2 },
  },
  // The sea takes over the solid rock either side of the walkway.
  tiles: [{ tile: "WATER", x: 2, y: 4, w: 26, h: 9 }, { tile: "WATER", x: 2, y: 17, w: 26, h: 6 }],
  npcs: { photo_kiosk: { x: 10, y: 13 } },
  props: [
    { p: "reefOcean", v: { w: 26, d: 9, h: 7.4 }, at: [15, 8.52] }, { p: "reefOcean", v: { w: 26, d: 5.8 }, at: [15, 20.1] },
    { p: "templeHead", at: [15, 6.2], s: 1.9, y: -0.1 }, ...[[11, 6.4], [19, 6.4, true], [8, 5.6, true], [22, 5.6]].map(([x, z, broken = false]) => ({ p: "ruinColumn", v: { broken }, at: [x, z], s: 1.6, y: -0.1 })), { p: "reefTunnelShell", at: [15, 15] },
    { p: "deepRays", v: { w: 25, n: 10, h: 8.4 }, at: [15, 9.4], y: -0.2 }, { p: "deepDiver", at: [12.1, 12.7], y: 3.25, use: { prompt: "Wave at the diver", area: [11, 13, 13.4, 15], say: ["He waves back with the squeegee. Two hundred panes. He starts again on Mondays.", "He has pressed a note to the glass: \"THERE IS A GULL IN HERE\". Then a second: \"HOW\"."] } },
    { p: "deepCasino", at: [15, 20], y: -0.12, use: { prompt: "Look at the sea bed", area: [3, 16, 27, 17], say: ["The old high-limit room. It went under in 1999 and kept its licence.", "The octopus has been on that machine since Thursday. Eight arms, one lever, no regrets.", "Somebody valeted the car. Nobody has the ticket. The fish says it is his."] } },
    gary("snorkel", 18.4, 16.6, ["Gary, in the tunnel, in a snorkel. The tunnel has air in it, Gary.", "Staff have agreed on a statement: \"What gull?\""], { r: 170 }),
    { p: "reefSwimmers", at: [15, 9], v: { cast: [
      { kind: "whale", at: [0, 4.7, 1.6], rx: 8.5, rz: 1.5, speed: 0.12, phase: 2.2, bob: 0.2, sway: 0.05 }, { kind: "manta", at: [1, 3.7, 2.2], rx: 9, rz: 1.6, speed: -0.16, phase: 1.2, bob: 0.3 }, { kind: "manta", at: [-4, 5.2, -1.2], rx: 6, rz: 1.2, speed: 0.15, phase: 4, s: 0.7, bob: 0.2 },
      { kind: "shark", at: [0, 1.9, 0.8], rx: 10, rz: 2.2, speed: 0.17, s: 1.2 }, { kind: "hammer", at: [2, 3.0, 1.0], rx: 8, rz: 2.6, speed: -0.14, s: 1.2 }, { kind: "shark", at: [-3, 0.9, -1], rx: 6, rz: 1.8, speed: -0.2, s: 0.75, c: 0x7a8a70 },
      { kind: "ray", at: [-4, 1.4, 1.6], rx: 5, rz: 1.4, speed: 0.24, s: 1.1 }, { kind: "turtle", at: [6.5, 2.7, 0.4], rx: 3.6, rz: 0.8, speed: -0.2, phase: 4 },
      { kind: "shoal", at: [-5, 2.8, 0], rx: 4, rz: 1.6, speed: 0.3, n: 30 }, { kind: "shoal", at: [6, 1.4, 0.6], rx: 3.6, rz: 1.8, speed: -0.34, c: 0x4a8aff, n: 28 }, { kind: "shoal", at: [0, 1.1, 2], rx: 6, rz: 0.8, speed: 0.26, c: 0xff6a5a, n: 18 }, { kind: "shoal", at: [2, 4.6, -2], rx: 7, rz: 0.8, speed: -0.2, c: 0xbfe8f0, n: 34, s: 1.4 },
      { kind: "ray", at: [-3, 0.95, 11.6], rx: 7.5, rz: 0.6, speed: 0.2, s: 0.7, c: 0x5a4a8a }, { kind: "shoal", at: [6, 1.0, 11], rx: 5, rz: 0.8, speed: -0.3, n: 16 },
    ] } },
    { p: "causticFloor", v: { w: 22, d: 5 }, at: [15, 20], y: 0.02 }, { p: "reefWay", v: { w: 24, d: 1.8 }, at: [15, 15.1] }, { p: "causticFloor", v: { w: 13, d: 4 }, at: [8.5, 15] }, { p: "causticFloor", v: { w: 13, d: 4 }, at: [21.5, 15] },
    { p: "photoKiosk", at: [10.5, 13.6], solid: [0.9, 0.8] },
    { p: "sharkJaws", at: [19.5, 13.6], solid: [2.4, 0.9], use: { prompt: "Pose in the jaws", say: ["You stick your head in. The shark this came from was the size of a limo.", "The flash goes off. The hammerhead looks more flattered than you do."] } },
    { p: "reefPanel", v: { name: "Sand Tiger" }, at: [6.2, 13.4], solid: [1, 0.4], use: { prompt: "Read panel", say: ["Sand tiger shark. Hovers by gulping air. Those teeth are mostly for show."] } },
    { p: "reefPanel", v: { name: "Hammerhead" }, at: [13.6, 13.4], solid: [1, 0.4], use: { prompt: "Read panel", say: ["Scalloped hammerhead. Runs the far loop. Has seen every shirt in this tunnel."] } },
    { p: "reefPanel", v: { name: "Eagle Ray" }, at: [16.4, 13.4], solid: [1, 0.4], use: { prompt: "Take photos", encounter: "pool_reef" } },
    { p: "reefPanel", v: { name: "Green Turtle" }, at: [23.6, 13.4], solid: [1, 0.4], use: { prompt: "Read panel", say: ["Green turtle. Rescued, retired, unbothered."] } },
    { p: "reefBench", at: [7.6, 16.4], solid: [2, 0.6] }, { p: "reefBench", at: [15.5, 16.4], solid: [2, 0.6] }, { p: "reefBench", at: [22.6, 16.4], solid: [2, 0.6] },
  ],
  crowd: [
    { at: [8, 14.1], r: 180, pose: "look_up" }, { at: [12.2, 14.2], r: 190, pose: "wave" }, { at: [15, 14.1], r: 170, pose: "photo", theme: "strip" }, { at: [24.8, 14.2], r: 200, pose: "point", theme: "strip" }, { at: [25.7, 14.3], r: 180, pose: "look_up" }, { at: [19.5, 14.7], r: 0, pose: "cheer", theme: "strip" }, { at: [21.7, 14], r: 200 },
    { at: [15.2, 16.4], r: 180, pose: "sit", y: 0.04 }, { at: [22.9, 16.4], r: 180, pose: "sit", y: 0.04 }, { path: [[4.5, 15.2], [25.5, 15.2]], theme: "strip" }, { path: [[24, 15.3], [6, 15.3]] },
  ],
};

const jellies = (x, z, v = 0) => ({ p: "jellyTank", v: [{ h: 4.2 }, { h: 4.2, c: 0x8affe8, c2: 0xc08aff, back: 0x2a1a7a }, { h: 4.2, c: 0xffb06a, c2: 0x6ad8ff, back: 0x0a4a7a }][v], at: [x, z], solid: [1.8, 1.7] });
const column = (x, z, broken = false) => ({ p: "ruinColumn", v: { broken }, at: [x, z], solid: [0.9, 0.9] });

const shark_reef = {
  theme: {
    base: "reef", floors: { AQUA: "deckStone" }, cam: { pitch: 34, dist: 16, fov: 42, top: -2, look: 0.8 },
    water: { tank: 1.35, shallow: 0x4af0e8, deep: 0x0f6aa0, glow: 0.4, opacity: 0.3, basin: 0x4f98a4, coping: 0x8a9478, glint: 0x4a7a88 },
    key: { color: 0xffe8cc, intensity: 1.5 }, ambient: { sky: 0x98ccf4, ground: 0x3a6a72, intensity: 1.35 }, fog: { color: 0x0f5468, near: 30, far: 70 },
    air: [{ kind: "fireflies", n: 40, color: 0x9affe0 }, { kind: "dust", n: 60, color: 0xd8fff4 }], grade: { sat: 1.2, contrast: 1.1, shadow: 0x04161e, light: 0xfff8ea },
  },
  tiles: [{ tile: "AQUA", x: 2, y: 2, w: 26, h: 26 }, { tile: "WATER", x: 9, y: 7, w: 13, h: 10 }],
  npcs: { reef_dj: { x: 4, y: 12 } },
  props: [
    // The hall: one colossal head between two tanks the size of shopfronts.
    { p: "templeHead", v: { fall: true }, at: [15.5, 3.3], s: 2, solid: [3.6, 2.4], use: { prompt: "Consult the idol", say: ["It has watched forty thousand birthdays. It remembers none of them.", "Carved in 1999. Ancient by local standards."] } },
    { p: "reefWindow", at: [7.6, 2.95], solid: [9.6, 2.1], use: { prompt: "Press your nose to it", say: ["Forty thousand litres of someone else's Tuesday.", "A shark looks at you the way you look at the buffet."] } }, { p: "reefWindow", v: { kind: "trench" }, at: [23.3, 2.95], solid: [9.4, 2.1], use: { prompt: "Watch the jellies", say: ["Eight jellyfish, no plans. You stand there for eleven minutes and feel understood.", "They glow because they can. It is the whole resort's business model, done properly."] } },
    { p: "reefObelisk", at: [12.4, 5.2], solid: [1.2, 1.2], use: { prompt: "Read the runes", say: ["The runes translate as \"no flash photography\"."] } }, { p: "reefObelisk", v: { c: 0xffb04a }, at: [18.6, 5.2], solid: [1.2, 1.2] },
    jellies(3.2, 7.2, 0), jellies(3.1, 17.6, 1), jellies(26.9, 7.2, 1), jellies(26.9, 11.6, 0), jellies(26.9, 18.6, 2), jellies(3.2, 24.6, 2),
    { p: "vineCurtain", v: { w: 5, n: 4 }, at: [2, 12], r: 90 }, { p: "vineCurtain", v: { w: 5, n: 6 }, at: [2, 21], r: 90 }, { p: "vineCurtain", v: { w: 5, n: 4 }, at: [29, 9], r: -90 }, { p: "vineCurtain", v: { w: 5, n: 6 }, at: [29, 21.5], r: -90 },
    { p: "reefWreck", at: [14.6, 11.2], y: 0.1 },
    { p: "reefFeeding", at: [22.7, 11.5], solid: [2, 1.4], use: { prompt: "Ask about feeding time", say: ["\"Two o'clock. He knows it is two o'clock. He has known since one.\"", "\"We lost a bucket once. We do not talk about the bucket.\""] } },
    { p: "reefSwimmers", at: [15.5, 12], y: 0, v: { cast: [
      { kind: "shark", at: [0, 0.8, 0.3], rx: 5, rz: 3.8, speed: 0.3, s: 1.1, phase: 1.2, bob: 0.08 }, { kind: "hammer", at: [0, 0.8, 0.2], rx: 5.1, rz: 3.9, speed: 0.3, phase: 3.3, s: 1, bob: 0.08 }, { kind: "shark", at: [0, 0.8, 0.2], rx: 5, rz: 3.8, speed: 0.3, phase: 5.4, s: 0.85, c: 0xa8a878, bob: 0.06 },
      { kind: "ray", at: [-2.6, 0.5, 2.9], rx: 2.4, rz: 1, speed: 0.36, s: 0.75, bob: 0.05 }, { kind: "shoal", at: [3.4, 0.7, 2.6], rx: 1.9, rz: 1, speed: -0.45, n: 18, bob: 0.05 }, { kind: "shoal", at: [-3.4, 0.7, -2.9], rx: 2.2, rz: 0.8, speed: 0.45, n: 18, c: 0x4a9aff, bob: 0.05 },
    ] } },
    { p: "coralGarden", v: { w: 3.2, d: 1.6, n: 1, tall: 0.75, floor: false }, at: [11.2, 15.7], y: 0.04 }, { p: "coralGarden", v: { w: 3.4, d: 1.5, n: 2, tall: 0.75, floor: false }, at: [19.6, 15.8], y: 0.04 }, { p: "coralGarden", v: { w: 3, d: 1.4, n: 3, tall: 0.8, floor: false }, at: [19.8, 8], y: 0.04 }, { p: "coralGarden", v: { w: 3, d: 1.4, n: 4, tall: 0.8, floor: false }, at: [11, 8], y: 0.04 },
    { p: "beachDecks", v: { w: 2.4, text: "REEF FM", c: 0x2f8aff, c2: 0x4affd8 }, at: [5.4, 12.5], r: 90, solid: [2.4, 0.8], use: { npc: "reef_dj", prompt: "Request a song" } },
    { p: "poolSpeakers", v: { c: 0x4affd8 }, at: [3.2, 10.4], r: 90, solid: [1.1, 0.8] }, { p: "poolSpeakers", v: { c: 0x4affd8 }, at: [3.2, 14.6], r: 90, solid: [1.1, 0.8] },
    torch(9.4, 18.9), torch(21.7, 18.9), torch(13.6, 26.8, false), torch(17.4, 26.8, false),
    { p: "reefWay", v: { w: 25.4, d: 1.8 }, at: [15.5, 18.7] }, { p: "reefWay", v: { w: 13, d: 1.8 }, at: [15.5, 6.15] }, { p: "reefMedallion", v: { r: 2.7 }, at: [15.5, 22.8] },
    { p: "touchPool", at: [7.4, 22.4], solid: [3.8, 3.8], use: { prompt: "Two fingers, gently", say: ["The ray feels like a wet portobello. It has felt worse things today.", "The starfish does nothing. Professionally."] } },
    { p: "crocPool", at: [23.4, 22.6], solid: [5.4, 3.8], use: { prompt: "Meet the croc", say: ["Golden crocodile, one of very few. She has not moved since Tuesday. Nobody will check.", "She blinks. The room applauds."] } },
    { p: "reefPanel", v: { name: "Golden Croc" }, at: [19.8, 24.6], solid: [1, 0.4], use: { prompt: "Read panel", say: ["Hybrid. Metallic. Tougher to book than the penthouse."] } },
    { p: "reefPanel", v: { name: "Sand Tiger" }, at: [11.4, 17.6], solid: [1, 0.4], use: { prompt: "Take photos", encounter: "pool_reef" } }, { p: "reefPanel", v: { name: "Hammerhead" }, at: [19.6, 17.6], solid: [1, 0.4], use: { prompt: "Take photos", encounter: "pool_reef" } }, { p: "reefPanel", v: { name: "Moon Jelly" }, at: [21.2, 5.2], solid: [1, 0.4], use: { prompt: "Read panel", say: ["No brain, no bones, no notes. Best reviewed act on the property."] } },
    { p: "reefWanted", at: [12, 24.9], r: 14, solid: [1.2, 0.4], use: { prompt: "Read the notice", say: ["WANTED: Gary. One chip, two towels, a pair of shades. Last seen everywhere.", "Reward: the chip, if you can get it off him.", "Underneath, in pencil: \"He is behind you.\""] } },
    gary("chip", 18.2, 24.6, ["Gary is reading his own poster. He looks pleased with the likeness.", "He offers you the chip. You reach for it. He was never going to give you the chip."], { r: -60 }),
    { p: "reefBench", at: [12.4, 26.4], solid: [2, 0.6] }, { p: "reefBench", at: [18.6, 26.4], solid: [2, 0.6] },
    { p: "reefRuins", at: [6.6, 26.6], solid: [2.4, 1.2] }, { p: "reefRuins", v: { n: 2 }, at: [25.6, 26.6], solid: [2.4, 1.2] }, column(10.6, 20.6, true), column(20.2, 20.6, true), column(9.6, 26.6, true), column(22, 26.6, true),
    bed(27.6, 24.6, 1.4, 2.6, 1), bed(3, 21.2, 1.3, 2.6, 2), 
  ],
  signs: [{ text: "Shark Reef", at: [15.5, 0.72, 17.12], h: 0.5, style: "caps", color: 0xffd98a, back: 0x0c3a4a }],
  crowd: [
    { at: [12.8, 18], r: 170, pose: "photo" }, { at: [18.4, 18], r: 190, pose: "point", theme: "strip" }, { at: [10, 18], r: 175, pose: "cheer" }, { at: [20.9, 18], r: 185, pose: "clap", theme: "strip" }, { at: [24.9, 10], r: -90, pose: "look_up" }, { at: [8.3, 14], r: 90, pose: "photo", theme: "strip" }, { at: [22.4, 25.2], r: 170, pose: "cheer", theme: "strip" }, { at: [10, 22.4], r: -90, pose: "talk" }, { at: [7, 24.9], r: 180, theme: "strip" },
    { at: [6, 5.1], r: 180, pose: "look_up" }, { at: [7.1, 5.2], r: 190, pose: "point", theme: "strip" }, { at: [24.6, 5.1], r: 180, pose: "photo" }, { at: [25.6, 5.2], r: 170, pose: "look_up", theme: "strip" }, { at: [8.6, 9.4], r: 90, pose: "point" },
    { at: [12.2, 26.4], r: 180, pose: "sit", y: 0.04 }, { at: [18.9, 26.4], r: 180, pose: "phone", y: 0.04, theme: "strip" }, { at: [6.8, 12.2], r: -90, pose: "dance", theme: "club" }, { at: [6.9, 13.4], r: -100, pose: "dance", theme: "strip" },
    { path: [[25.4, 15.5], [25.4, 19.6], [12, 19.7], [8.6, 19.7], [7.6, 18.6], [7.4, 6.3], [24, 6.3], [25.6, 8]] }, { path: [[14.4, 25], [18.9, 22], [18.9, 19.7], [22.6, 19.7], [24.8, 17], [22.7, 20], [18.6, 20], [18.6, 22.2]], theme: "strip" },
  ],
};

export const POOL_ROOMS = { mandalay_beach, cabana_row, beach_club, rave_stage, reef_tunnel, shark_reef };
