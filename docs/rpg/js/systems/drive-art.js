/** Everything seen from the driver's seat in Strip Drive: cars, hotels, landmarks and the sky. */
import { INK, TAU, box, chip, disc, mix, neon, palm, poly, pool, rgba, tube, vertical, write } from "../../../js/arcade/engine/paint.js";
import { seeded } from "../../../js/gfx/hash.js";

/** The five landmarks a fare is measured by, south to north. */
export const STAGES = [
  { name: "The Glass Pyramid", art: "pyramid", glow: "#ffd98a" },
  { name: "Castle Row", art: "castle", glow: "#f7669a" },
  { name: "The Lake Fountains", art: "fountains", glow: "#34c3bf" },
  { name: "The Big Wheel", art: "wheel", glow: "#ff7a5c" },
  { name: "Needle Tower", art: "needle", glow: "#8ee9df" },
];

/** Road sprites: size in metres, then a painter working in a box of the given pixels. */
export const SPRITES = {
  welcome: { m: [11, 15], px: [330, 450], paint: paintWelcome },
  pyramid: { m: [74, 60], px: [592, 480], paint: paintPyramid },
  castle: { m: [66, 56], px: [580, 490], paint: paintCastle },
  fountains: { m: [70, 44], px: [600, 378], paint: paintFountains },
  wheel: { m: [54, 62], px: [470, 540], paint: paintWheel },
  needle: { m: [26, 104], px: [170, 680], paint: paintNeedle },
  volcano: { m: [44, 26], px: [440, 260], paint: paintVolcano },
  palm: { m: [8, 13], px: [200, 325], paint: paintPalm },
  lamp: { m: [5.4, 10], px: [140, 260], paint: paintLamp },
  hotel0: { m: [24, 46], px: [240, 460], paint: (g) => paintHotel(g, "#3a2450", "#ffd98a", 3) },
  hotel1: { m: [30, 34], px: [300, 340], paint: (g) => paintHotel(g, "#4a2236", "#ffb27a", 8) },
  hotel2: { m: [20, 58], px: [200, 580], paint: (g) => paintHotel(g, "#1e3550", "#a8e8ff", 13) },
  sign0: { m: [8, 13], px: [200, 325], paint: (g) => paintSign(g, "Blue Moon", "Motel", INK.lagoon) },
  sign1: { m: [8, 13], px: [200, 325], paint: (g) => paintSign(g, "Lucky's", "Buffet open", INK.coral) },
  sign2: { m: [8, 13], px: [200, 325], paint: (g) => paintSign(g, "Chapel", "Walk right in", INK.rose) },
  sign3: { m: [8, 13], px: [200, 325], paint: (g) => paintSign(g, "Jackpot", "Loose slots", INK.gold) },
  chip: { m: [1.9, 1.9], px: [76, 76], paint: (g) => { pool(g, 0, 0, 37, INK.gold, 0.55); chip(g, 0, 0, 22, "#b3263e"); } },
};

export const TRAFFIC = {
  taxi: { m: [3.3, 2.9], px: [240, 211], body: "#f0b030", roof: "taxi" },
  sedan: { m: [3.3, 2.6], px: [240, 189], body: "#4a6ca8" },
  coupe: { m: [3.3, 2.4], px: [240, 175], body: "#8c3a78", low: true },
  suv: { m: [3.5, 3.4], px: [240, 233], body: "#3f6b5c", tall: true },
  limo: { m: [3.4, 2.7], px: [240, 190], body: "#e9e2d6" },
  bus: { m: [4, 5.4], px: [240, 324], body: "#b23a3a", bus: true },
};
export const PLAYER_CAR = { m: [3.4, 2.5], px: [272, 200] };

export function paintTraffic(g, kind) {
  const { px: [w, h], body, tall, low, bus, roof } = TRAFFIC[kind];
  const base = h / 2 - 6;
  const half = w / 2 - 14;
  g.fillStyle = "rgba(4, 1, 8, 0.6)";
  g.beginPath(); g.ellipse(0, base, half + 10, 9, 0, 0, TAU); g.fill();
  for (const side of [-1, 1]) box(g, side * (half - 20) - 17, base - 30, 34, 30, 8, "#0d0912");
  if (bus) {
    box(g, -half, -h / 2 + 8, half * 2, h - 34, 18, vertical(g, -h / 2, base, mix(body, "#ffffff", 0.3), body, mix(body, "#000000", 0.45)));
    box(g, -half + 16, -h / 2 + 34, half * 2 - 32, 92, 12, vertical(g, -h / 2 + 34, -h / 2 + 126, "#1a2436", "#4a3658"));
    box(g, -half + 40, -h / 2 + 14, half * 2 - 80, 18, 5, "#140a1a");
    write(g, "Up and down the Strip", 0, -h / 2 + 23.5, { size: 13, color: INK.gold, weight: 700 });
    box(g, -half + 34, 26, half * 2 - 68, 66, 8, mix(body, "#000000", 0.25));
  } else {
    const cabin = tall ? 104 : low ? 62 : 74;
    const waist = base - (tall ? 92 : 78);
    poly(g, [[-half + 16, waist + 6], [-half + (low ? 48 : 34), waist - cabin + 34], [half - (low ? 48 : 34), waist - cabin + 34], [half - 16, waist + 6]], mix(body, "#000000", 0.18));
    poly(g, [[-half + 28, waist + 2], [-half + (low ? 54 : 41), waist - cabin + 41], [half - (low ? 54 : 41), waist - cabin + 41], [half - 28, waist + 2]], vertical(g, waist - cabin + 40, waist, "#141c2e", "#59406a"));
    box(g, -half, waist, half * 2, base - waist - 14, [20, 20, 12, 12], vertical(g, waist, base, mix(body, "#ffffff", 0.36), body, mix(body, "#000000", 0.5)));
    box(g, -half + 6, waist + 5, half * 2 - 12, 3, 2, rgba("#ffffff", 0.4));
    if (roof) { box(g, -27, waist - cabin + 16, 54, 18, 5, "#fff4d4"); write(g, "TAXI", 0, waist - cabin + 25.5, { size: 13, color: "#2a1408", weight: 800 }); pool(g, 0, waist - cabin + 24, 40, INK.gold, 0.35); }
  }
  const lampY = base - (bus ? 40 : 56);
  for (const side of [-1, 1]) {
    pool(g, side * (half - 24), lampY + 6, 34, "#ff3a34", 0.5);
    box(g, side * (half - 24) - 17, lampY - 3, 34, 16, 5, vertical(g, lampY - 3, lampY + 13, "#ff9a88", "#d8182a"));
  }
  box(g, -24, base - 40, 48, 17, 3, "#efe6d2");
  for (let i = 0; i < 5; i++) box(g, -18 + i * 8, base - 36, 4.5, 9, 1, "#33405e");
  box(g, -half + 2, base - 24, half * 2 - 4, 12, 6, vertical(g, base - 24, base - 12, "#a8adba", "#3c3f4c"));
}

/** The hero's convertible from behind. `lean` is -1, 0 or 1 while steering. */
export function paintConvertible(g, lean, braking) {
  const [w, h] = PLAYER_CAR.px;
  const base = h / 2 - 8;
  g.fillStyle = "rgba(4, 1, 8, 0.7)";
  g.beginPath(); g.ellipse(0, base, 126, 10, 0, 0, TAU); g.fill();
  for (const side of [-1, 1]) box(g, side * 94 - 19, base - 34, 38, 34, 9, "#0c0811");
  g.save();
  g.transform(1, lean * 0.035, -lean * 0.09, 1, 0, 0);
  poly(g, [[-74, -20], [-62, -70], [62, -70], [74, -20]], "rgba(150, 214, 232, 0.24)");
  g.strokeStyle = "#e8ecf2"; g.lineWidth = 4; g.beginPath(); g.moveTo(-74, -18); g.lineTo(-62, -70); g.lineTo(62, -70); g.lineTo(74, -18); g.stroke();
  // Driver on the left, the fare on the right with a scarf in the wind.
  box(g, -58, -46, 44, 42, 15, "#2a1a36"); disc(g, -36, -56, 14, "#a8704c"); g.fillStyle = "#1a0f16"; g.beginPath(); g.ellipse(-36, -64, 18, 6, 0, 0, TAU); g.fill(); box(g, -47, -76, 22, 13, 5, "#1a0f16");
  box(g, 14, -44, 44, 40, 15, INK.rose); disc(g, 36, -56, 13, "#e8b48f"); disc(g, 36, -60, 15, "#f2c14e"); disc(g, 45, -48, 8, "#f2c14e");
  g.strokeStyle = INK.aqua; g.lineWidth = 9; g.lineCap = "round"; g.beginPath(); g.moveTo(36, -38); g.quadraticCurveTo(64 + lean * 8, -46, 82 + lean * 12, -34); g.stroke();
  box(g, -82, -24, 164, 24, 11, "#f3e6cd");
  box(g, -78, -20, 72, 16, 7, "#d8c4a0"); box(g, 6, -20, 72, 16, 7, "#d8c4a0");
  g.fillStyle = vertical(g, -14, base - 12, "#ff9c84", "#e2402e", "#8c1420");
  g.beginPath(); g.moveTo(-116, 4); g.quadraticCurveTo(-112, -16, -88, -14); g.quadraticCurveTo(0, -2, 88, -14); g.quadraticCurveTo(112, -16, 116, 4); g.lineTo(119, 56); g.quadraticCurveTo(116, 70, 100, 70); g.lineTo(-100, 70); g.quadraticCurveTo(-116, 70, -119, 56); g.closePath(); g.fill();
  g.fillStyle = "rgba(255, 240, 225, 0.55)";
  g.beginPath(); g.moveTo(-88, -9); g.quadraticCurveTo(0, 4, 88, -9); g.quadraticCurveTo(0, 10, -88, -9); g.fill();
  box(g, -74, 20, 148, 26, 6, "rgba(90, 10, 20, 0.45)");
  for (const side of [-1, 1]) {
    const hot = braking ? "#ff4a3a" : "#c81e2c";
    pool(g, side * 95, 26, braking ? 60 : 32, "#ff3a34", braking ? 0.75 : 0.4);
    poly(g, [[side * 82, 12], [side * 112, 6], [side * 114, 42], [side * 84, 42]], "#d8dce6");
    disc(g, side * 98, 20, 7.5, hot); disc(g, side * 98, 35, 7.500, hot); disc(g, side * 96, 18, 2.4, "#ffd2c6");
  }
  box(g, -32, 24, 64, 19, 4, "#f3e6cd"); write(g, "HIGH 5", 0, 34, { size: 14, color: "#33284e", weight: 800 });
  box(g, -121, 52, 242, 14, 7, vertical(g, 52, 66, "#ffffff", "#aeb4c2", "#4c5060"));
  for (const side of [-1, 1]) box(g, side * 60 - 13, 66, 26, 9, 4, "#2a2430");
  g.restore();
}

function paintHotel(g, wall, light, seed) {
  const key = { 3: [240, 460], 8: [300, 340], 13: [200, 580] }[seed];
  const [w, h] = key;
  const rng = seeded(seed);
  g.fillStyle = vertical(g, -h / 2, h / 2, mix(wall, "#0c0812", 0.35), wall);
  g.fillRect(-w / 2 + 8, -h / 2 + 34, w - 16, h - 34);
  g.fillStyle = "rgba(6, 2, 12, 0.35)";
  g.fillRect(w / 2 - 46, -h / 2 + 34, 38, h - 34);
  for (let y = -h / 2 + 52; y < h / 2 - 66; y += 17) {
    for (let x = -w / 2 + 20; x < w / 2 - 24; x += 15) {
      const lit = rng();
      if (lit < 0.34) continue;
      g.fillStyle = rgba(lit > 0.9 ? "#fff4dc" : light, 0.28 + lit * 0.5);
      g.fillRect(x, y, 9, 8);
    }
  }
  box(g, -w / 2 + 2, -h / 2 + 26, w - 4, 11, 3, mix(light, "#ffffff", 0.2));
  pool(g, 0, -h / 2 + 30, 80, light, 0.45);
  g.fillStyle = vertical(g, h / 2 - 60, h / 2, rgba(light, 0.05), rgba(light, 0.55));
  g.fillRect(-w / 2 + 8, h / 2 - 60, w - 16, 60);
  box(g, -w / 2, h / 2 - 48, w, 14, 4, INK.brass);
  for (let x = -w / 2 + 8; x < w / 2; x += 11) disc(g, x, h / 2 - 41, 2.6, "#fff6df");
}

function paintPalm(g) {
  g.translate(0, 162);
  pool(g, 0, -8, 80, INK.gold, 0.45);
  palm(g, 0, 0, 2.55, { trunk: "#6a4436", leaf: "#2c7a68", sway: 0.4 });
  g.globalCompositeOperation = "source-atop";
  g.fillStyle = vertical(g, -320, 0, "rgba(255, 190, 120, 0)", "rgba(255, 190, 120, 0.5)");
  g.fillRect(-100, -325, 200, 325);
}

function paintLamp(g) {
  box(g, -58, -118, 6, 248, 3, vertical(g, -118, 130, "#8a6a4a", "#30202c"));
  g.strokeStyle = "#8a6a4a"; g.lineWidth = 5; g.beginPath(); g.moveTo(-55, -112); g.quadraticCurveTo(-46, -124, 6, -120); g.stroke();
  pool(g, 18, -110, 46, "#ffd9a0", 0.85);
  box(g, 2, -124, 34, 8, 4, "#d8c4a0"); box(g, 5, -117, 28, 4, 2, "#fff6df");
}

function paintSign(g, name, line, color) {
  box(g, -5, -20, 10, 182, 2, "#3a2a40");
  for (let y = 0; y < 150; y += 26) box(g, -9, y, 18, 3, 1, "#241a2c");
  box(g, -92, -150, 184, 104, 14, vertical(g, -150, -46, "#2d1036", "#160a20"));
  g.lineWidth = 3; g.beginPath(); g.roundRect(-92, -150, 184, 104, 14); tube(g, color, 4);
  neon(g, name, 0, -108, { size: 45, color });
  write(g, line, 0, -68, { size: 17, color: "#fff0cd", weight: 700 });
  g.beginPath(); g.moveTo(-40, -36); g.lineTo(0, -8); g.lineTo(40, -36); tube(g, INK.gold, 4);
}

function paintWelcome(g) {
  for (const x of [-70, 70]) box(g, x - 6, -170, 12, 392, 2, vertical(g, -170, 222, "#d8dce6", "#4c4458"));
  const star = [];
  for (let i = 0; i < 16; i++) { const r = i % 2 ? 24 : 58; star.push([Math.cos((i * TAU) / 16) * r, -172 + Math.sin((i * TAU) / 16) * r]); }
  pool(g, 0, -172, 95, INK.coral, 0.7);
  poly(g, star, INK.coral); disc(g, 0, -172, 15, "#fff0cd");
  poly(g, [[0, -116], [152, -30], [0, 70], [-152, -30]], "#d8a040");
  poly(g, [[0, -106], [136, -30], [0, 60], [-136, -30]], "#fff6e6");
  neon(g, "Welcome", 0, -56, { size: 42, color: "#e2304a" });
  write(g, "to the south end of", 0, -22, { size: 13, color: "#3a4a8c", weight: 700 });
  write(g, "Paradise Road", 0, 4, { size: 24, color: "#c8203a", weight: 800 });
  for (let i = 0; i < 40; i++) { const t = (i / 40) * 4; const e = Math.floor(t); const f = t - e; const c = [[0, -111], [144, -30], [0, 65], [-144, -30], [0, -111]]; disc(g, c[e][0] + (c[e + 1][0] - c[e][0]) * f, c[e][1] + (c[e + 1][1] - c[e][1]) * f, 3, i % 2 ? "#fff6df" : INK.coral); }
}

function paintPyramid(g) {
  g.fillStyle = vertical(g, -240, -110, "rgba(255, 246, 223, 0)", "rgba(255, 246, 223, 0.7)");
  poly(g, [[-14, -240], [14, -240], [3, -110], [-3, -110]], g.fillStyle);
  poly(g, [[0, -116], [282, 226], [-282, 226]], vertical(g, -116, 226, "#4a3a60", "#1a1226"));
  poly(g, [[0, -116], [282, 226], [70, 226]], "rgba(4, 1, 9, 0.5)");
  g.strokeStyle = "rgba(255, 217, 138, 0.35)"; g.lineWidth = 1.6;
  for (let i = 1; i < 12; i++) { const t = i / 12; g.beginPath(); g.moveTo(-282 * t, -116 + 342 * t); g.lineTo(282 * t, -116 + 342 * t); g.stroke(); }
  g.beginPath(); g.moveTo(-282, 226); g.lineTo(0, -116); g.lineTo(282, 226); tube(g, INK.gold, 4);
  g.beginPath(); g.moveTo(0, -116); g.lineTo(70, 226); g.stroke();
  poly(g, [[-46, 226], [-30, 150], [30, 150], [46, 226]], vertical(g, 150, 226, "#ffe6b0", "#c8863a"));
}

function paintCastle(g) {
  pool(g, 0, 160, 280, INK.rose, 0.3);
  const tower = (x, w, top, cap) => {
    box(g, x - w / 2, top, w, 232 - top, 2, vertical(g, top, 232, "#f4e4cc", "#a88a9c", "#5a4060"));
    g.fillStyle = "rgba(20, 8, 30, 0.3)"; g.fillRect(x + w * 0.16, top, w * 0.34, 232 - top);
    for (let i = 0; i < 4; i++) box(g, x - w / 2 - 4 + i * ((w + 8) / 4), top - 11, (w + 8) / 7, 13, 1, "#f4e4cc");
    poly(g, [[x - w / 2 - 8, top - 8], [x, top - 96], [x + w / 2 + 8, top - 8]], vertical(g, top - 96, top, mix(cap, "#ffffff", 0.35), mix(cap, "#000000", 0.3)));
    disc(g, x, top - 97, 4, INK.gold);
    for (let y = top + 26; y < 200; y += 36) box(g, x - 6, y, 12, 18, 6, "#ffd98a");
  };
  tower(-196, 62, -40, "#3a6cc8"); tower(196, 62, -40, "#3a6cc8");
  tower(-92, 76, -100, "#c8304a"); tower(92, 76, -100, "#c8304a");
  tower(0, 88, -126, "#3a6cc8");
  box(g, -270, 100, 540, 132, 2, vertical(g, 100, 232, "#e0ccb8", "#6a4c6c"));
  for (let x = -270; x < 270; x += 36) box(g, x, 86, 20, 16, 1, "#e0ccb8");
  for (let x = -240; x < 250; x += 48) if (Math.abs(x) > 50) box(g, x, 146, 14, 28, 7, "#ffcf7e");
  g.beginPath(); g.moveTo(-40, 232); g.lineTo(-40, 168); g.arc(0, 168, 40, Math.PI, 0); g.lineTo(40, 232); g.fillStyle = "#ffcf7e"; g.fill(); tube(g, INK.rose, 4);
}

function paintFountains(g) {
  g.beginPath(); g.moveTo(-250, 90); g.lineTo(-250, -90); g.quadraticCurveTo(0, -180, 250, -90); g.lineTo(250, 90); g.closePath();
  g.fillStyle = vertical(g, -160, 90, "#f0dcc0", "#a08098"); g.fill();
  for (let y = -84; y < 70; y += 16) for (let x = -238; x < 236; x += 15) if ((x * 7 + y * 3) % 5) { g.fillStyle = "rgba(255, 205, 130, 0.85)"; g.fillRect(x, y, 8, 8); }
  box(g, -258, 82, 516, 14, 3, INK.brass);
  g.fillStyle = vertical(g, 96, 189, "#1e8a9c", "#0b3a58"); g.fillRect(-300, 96, 600, 93);
  for (let i = -6; i <= 6; i++) {
    const tall = 210 - Math.abs(i) * 19;
    const x = i * 42;
    pool(g, x, 108, 46, "#bff6f0", 0.45);
    g.fillStyle = vertical(g, 116 - tall, 120, "rgba(230, 255, 252, 0)", "rgba(220, 252, 250, 0.9)");
    g.beginPath(); g.moveTo(x - 4, 120); g.quadraticCurveTo(x - 17, 116 - tall * 0.8, x, 116 - tall); g.quadraticCurveTo(x + 17, 116 - tall * 0.8, x + 4, 120); g.fill();
  }
}

function paintWheel(g) {
  poly(g, [[-18, 0], [18, 0], [120, 262], [88, 262], [0, 40], [-88, 262], [-120, 262]], vertical(g, 0, 262, "#d8dce6", "#5a5068"));
  pool(g, 0, -40, 232, INK.coral, 0.3);
  g.beginPath(); g.arc(0, -40, 200, 0, TAU); tube(g, INK.coral, 8);
  g.beginPath(); g.arc(0, -40, 184, 0, TAU); g.strokeStyle = "rgba(255, 240, 205, 0.6)"; g.lineWidth = 2; g.stroke();
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * TAU;
    g.strokeStyle = "rgba(255, 200, 170, 0.34)"; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(0, -40); g.lineTo(Math.cos(a) * 196, -40 + Math.sin(a) * 196); g.stroke();
    disc(g, Math.cos(a) * 210, -40 + Math.sin(a) * 210, 12, i % 2 ? "#ffe6b0" : INK.aqua); disc(g, Math.cos(a) * 210, -40 + Math.sin(a) * 210, 6, "#2a1a38");
  }
  disc(g, 0, -40, 22, "#fff0cd"); disc(g, 0, -40, 11, INK.coral);
}

function paintNeedle(g) {
  g.beginPath(); g.moveTo(-34, 340); g.quadraticCurveTo(-10, 100, -11, -150); g.lineTo(11, -150); g.quadraticCurveTo(10, 100, 34, 340); g.closePath();
  g.fillStyle = vertical(g, -150, 340, "#fff0dc", "#8a7898"); g.fill();
  g.fillStyle = "rgba(20, 8, 30, 0.3)"; g.fillRect(1, -150, 12, 490);
  pool(g, 0, -180, 84, INK.aqua, 0.6);
  poly(g, [[-14, -150], [14, -150], [60, -192], [-60, -192]], "#b8a8c0");
  box(g, -64, -210, 128, 20, 6, "#2a1a38"); for (let x = -58; x < 58; x += 10) box(g, x, -206, 6, 11, 1, "#ffd98a");
  poly(g, [[-48, -210], [48, -210], [26, -234], [-26, -234]], "#d8c8d8");
  box(g, -3, -330, 6, 98, 2, "#ff7a5c"); disc(g, 0, -330, 5, "#ffd2c6"); pool(g, 0, -330, 26, INK.coral, 0.9);
}

function paintVolcano(g) {
  pool(g, 0, -70, 130, INK.coral, 0.7);
  for (const [x, y, r] of [[-20, -86, 26], [14, -100, 30], [30, -78, 20], [-2, -70, 26]]) disc(g, x, y, r, "rgba(255, 190, 140, 0.35)");
  poly(g, [[-215, 128], [-120, 40], [-60, -30], [-34, -56], [34, -56], [70, -20], [140, 52], [215, 128]], vertical(g, -56, 128, "#5a3440", "#1a0e1a"));
  for (const [a, b, c] of [[-14, -56, -52], [10, -56, 34], [24, -56, 92]]) { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a - 4, 20, c, 126); tube(g, "#ff6a3c", 7); }
  g.beginPath(); g.ellipse(0, -56, 34, 7, 0, 0, TAU); g.fillStyle = "#ffd98a"; g.fill();
}

/** Sky and far city, one and a half screens wide so it can slide as the road bends. */
export function paintSky(g, w, horizon) {
  const wide = w * 1.5;
  g.fillStyle = vertical(g, 0, horizon + 4, "#120a26", "#38184e", "#8a3458", "#f08a5c");
  g.fillRect(0, 0, wide, horizon + 4);
  const rng = seeded(90210);
  for (let i = 0; i < 120; i++) disc(g, rng() * wide, rng() * horizon * 0.62, 0.5 + rng() * 1.1, `rgba(255, 244, 224, ${0.25 + rng() * 0.6})`);
  pool(g, w * 1.1, horizon * 0.26, 64, "#fff0cd", 0.4); disc(g, w * 1.1, horizon * 0.26, 20, "#fff4dc"); disc(g, w * 1.1 + 8, horizon * 0.26 - 5, 18, "#2f1646");
  g.fillStyle = "#4a2250";
  g.beginPath(); g.moveTo(0, horizon + 4);
  for (let x = 0; x <= wide; x += 22) g.lineTo(x, horizon - 26 - Math.sin(x * 0.011) * 15 - Math.sin(x * 0.037) * 8);
  g.lineTo(wide, horizon + 4); g.fill();
  for (let x = 0; x < wide; x += 13 + rng() * 15) {
    const tall = 10 + rng() ** 2 * 62;
    const bw = 10 + rng() * 17;
    g.fillStyle = "#2a1338"; g.fillRect(x, horizon + 4 - tall, bw, tall);
    for (let y = horizon - tall + 9; y < horizon; y += 5) for (let k = 3; k < bw - 2; k += 4) if (rng() > 0.45) { g.fillStyle = rng() > 0.8 ? "#8ee9df" : "#ffd98a"; g.globalAlpha = 0.75; g.fillRect(x + k, y, 1.7, 1.9); g.globalAlpha = 1; }
  }
}
