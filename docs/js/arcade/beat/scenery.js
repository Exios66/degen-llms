/** The two rooms the rhythm engine plays in: a feather revue and a blues hall. */
import { WIDTH } from "../engine/runner.js";
import { INK, TAU, box, disc, mix, neon, pool, poly, rgba, tube, vertical } from "../engine/paint.js";

const FLOOR = 222;

function beam(g, x, y, angle, color, alpha) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.fillStyle = vertical(g, 0, 300, rgba(color, alpha), rgba(color, 0));
  g.beginPath();
  g.moveTo(-5, 0); g.lineTo(5, 0); g.lineTo(62, 300); g.lineTo(-62, 300);
  g.closePath();
  g.fill();
  g.restore();
}

function crowdLine(g, sprites, beat, seed, y, color) {
  for (let i = 0; i < 13; i++) {
    const hop = Math.abs(Math.sin(beat * Math.PI + i * 1.7 + seed)) * 4;
    const x = i * 40 + ((seed * 17) % 20);
    disc(g, x, y - 20 - hop, 11, color);
    box(g, x - 16, y - 12 - hop, 32, 40, 13, color);
  }
}

/** Limb: a rounded line through joints. */
function limb(g, points, width, color) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
}

const POSES = [
  { hip: -3, legs: [[[-5, 20], [-8, 40], [-6, 62]], [[5, 20], [24, 26], [40, 10]]], arms: [[[-9, -16], [-24, -26], [-36, -44]], [[9, -16], [26, -14], [38, -26]]] },
  { hip: 0, legs: [[[-5, 20], [-9, 41], [-8, 62]], [[5, 20], [9, 41], [8, 62]]], arms: [[[-9, -16], [-24, -4], [-10, 6]], [[9, -16], [24, -4], [10, 6]]] },
  { hip: 3, legs: [[[-5, 20], [-24, 26], [-40, 10]], [[5, 20], [8, 40], [6, 62]]], arms: [[[-9, -16], [-26, -14], [-38, -26]], [[9, -16], [24, -26], [36, -44]]] },
];

/** A revue dancer, about 160 px tall: plume fan, crown, sequined costume, gloves and heels. */
function paintDancer(g, pose, feather, skin) {
  const { hip, legs, arms } = POSES[pose];
  g.translate(0, 18);
  for (let i = 0; i < 11; i++) {
    const a = -Math.PI / 2 + (i - 5) * 0.27;
    const long = 62 - Math.abs(i - 5) * 3.6;
    g.save();
    g.translate(0, -20);
    g.rotate(a);
    g.fillStyle = vertical(g, -9, 9, mix(feather, "#ffffff", 0.45), feather);
    g.beginPath();
    g.moveTo(8, 0);
    g.bezierCurveTo(long * 0.4, -10, long * 0.8, -13, long, -3);
    g.bezierCurveTo(long + 5, 3, long * 0.8, 12, 8, 3);
    g.fill();
    g.strokeStyle = rgba("#ffffff", 0.4);
    g.lineWidth = 0.8;
    g.beginPath(); g.moveTo(10, 0); g.lineTo(long - 5, 0); g.stroke();
    g.restore();
  }
  for (const leg of legs) {
    limb(g, leg.map(([x, y], i) => [x + (i ? 0 : hip), y]), 7.5, skin);
    const [fx, fy] = leg[2];
    limb(g, [[fx, fy], [fx + (fx < leg[1][0] ? -6 : 6), fy + 2]], 5, INK.gold);
  }
  g.fillStyle = vertical(g, -20, 26, "#fff0cd", INK.brass, mix(feather, "#3a1030", 0.35));
  g.beginPath();
  g.moveTo(-10, -19);
  g.quadraticCurveTo(-12, -6, -6 + hip * 0.5, 3);
  g.quadraticCurveTo(-12 + hip, 12, -11 + hip, 20);
  g.quadraticCurveTo(hip, 32, 11 + hip, 20);
  g.quadraticCurveTo(12 + hip, 12, 6 + hip * 0.5, 3);
  g.quadraticCurveTo(12, -6, 10, -19);
  g.quadraticCurveTo(0, -12, -10, -19);
  g.fill();
  for (let i = 0; i < 9; i++) disc(g, -6 + (i % 3) * 6 + hip * 0.4, -10 + Math.floor(i / 3) * 12, 1.1, "rgba(255, 255, 255, 0.85)");
  for (const arm of arms) {
    limb(g, arm.slice(0, 2), 5.6, skin);
    limb(g, arm.slice(1), 5.4, mix(feather, "#2a0f24", 0.25));
  }
  disc(g, 0, -36, 9.6, "#2a1420");
  box(g, -3, -28, 6, 11, 3, skin);
  g.beginPath(); g.ellipse(0, -34, 7.2, 8.6, 0, 0, TAU); g.fillStyle = skin; g.fill();
  for (const x of [-2.8, 2.8]) disc(g, x, -34.6, 1, "#2a1420");
  g.strokeStyle = "#c8203a"; g.lineWidth = 1.5; g.beginPath(); g.arc(0, -31, 2.6, 0.3, Math.PI - 0.3); g.stroke();
  poly(g, [[-8, -41], [-7, -51], [-3, -45], [0, -55], [3, -45], [7, -51], [8, -41]], INK.gold);
  disc(g, 0, -46, 1.8, feather);
}

export const REVUE = {
  draw(g, sprites, { beat, pulse, crowd, now }) {
    sprites.layer(g, "revue", WIDTH, 640, paintRevue);
    const heat = 0.3 + crowd * 0.7;
    [[60, INK.rose], [180, INK.gold], [300, INK.lagoon], [420, INK.coral]].forEach(([x, color], i) => beam(g, x, 26, Math.sin(now * 0.7 + i * 1.4) * 0.45, color, (0.16 + pulse * 0.2) * heat));
    pool(g, WIDTH / 2, 130, 170, INK.gold, 0.12 + pulse * 0.2 * heat);
    const step = Math.floor(beat);
    [[98, INK.rose, "#e8b48f"], [382, INK.lagoon, "#a8704c"], [240, INK.coral, "#c98d63"]].forEach(([x, feather, skin], i) => {
      const pose = [0, 1, 2, 1][(step + i) % 4];
      const big = i === 2 ? 1.08 : 0.92;
      const bounce = Math.abs(Math.sin(beat * Math.PI)) * 5 * heat;
      g.fillStyle = "rgba(6, 2, 10, 0.5)";
      g.beginPath(); g.ellipse(x, FLOOR - 6, 34 * big, 6, 0, 0, TAU); g.fill();
      sprites.put(g, `dancer${i}-${pose}`, x, FLOOR - 84 * big - bounce, 180, 190, (b) => paintDancer(b, pose, feather, skin), { sx: big, sy: big });
    });
    crowdLine(g, sprites, beat, 1, 646, "rgba(10, 4, 16, 0.85)");
  },
};

function paintRevue(g) {
  g.fillStyle = vertical(g, 0, 640, [0, "#2a0f33"], [0.33, "#5e1f48"], [0.36, "#321231"], [1, "#0f0714"]);
  g.fillRect(0, 0, WIDTH, 640);
  g.save();
  g.translate(WIDTH / 2, FLOOR);
  for (let i = 0; i < 22; i++) {
    g.rotate(Math.PI / 21);
    if (i % 2) continue;
    g.fillStyle = "rgba(255, 190, 110, 0.13)";
    g.beginPath(); g.moveTo(0, 0); g.lineTo(-420, -30); g.lineTo(-420, 30); g.closePath(); g.fill();
  }
  g.restore();
  for (let ring = 0; ring < 3; ring++) {
    g.strokeStyle = rgba(INK.brass, 0.7 - ring * 0.18);
    g.lineWidth = 5 - ring;
    g.beginPath(); g.arc(WIDTH / 2, FLOOR, 128 + ring * 30, Math.PI, TAU); g.stroke();
    for (let i = 0; i <= 22; i++) { const a = Math.PI + (i / 22) * Math.PI; const r = 128 + ring * 30; disc(g, WIDTH / 2 + Math.cos(a) * r, FLOOR + Math.sin(a) * r, 2.2, (i + ring) % 2 ? "#fff6df" : INK.gold); }
  }
  poly(g, [[60, FLOOR - 10], [420, FLOOR - 10], [480, FLOOR + 40], [480, FLOOR + 130], [0, FLOOR + 130], [0, FLOOR + 40]], vertical(g, FLOOR - 10, FLOOR + 130, "rgba(143, 77, 46, 1)", "rgba(43, 19, 34, 0)"));
  for (const side of [0, 1]) {
    g.save();
    if (side) { g.translate(WIDTH, 0); g.scale(-1, 1); }
    for (let i = 0; i < 5; i++) {
      const x = i * 15 - 8;
      g.fillStyle = vertical(g, 0, 300, i % 2 ? "#a81f3c" : "#7c142c", i % 2 ? "#6a1027" : "#470a1a");
      g.beginPath();
      g.moveTo(x, 0); g.lineTo(x + 19, 0);
      g.bezierCurveTo(x + 21, 120, x * 0.35 + 14, 180, x * 0.55 + 18, 330);
      g.lineTo(x * 0.55, 330);
      g.bezierCurveTo(x * 0.35 - 4, 180, x, 120, x, 0);
      g.fill();
      box(g, x * 0.55, 322, 18, 8, 2, i % 2 ? INK.brass : INK.brassLow);
    }
    g.restore();
  }
  for (let i = 0; i < 7; i++) {
    const x = i * 80;
    g.fillStyle = vertical(g, 0, 44, "#b8243f", "#5b0d21");
    g.beginPath(); g.moveTo(x - 8, 0); g.quadraticCurveTo(x + 32, 74, x + 72, 0); g.fill();
    g.strokeStyle = INK.gold; g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(x - 4, 5); g.quadraticCurveTo(x + 32, 70, x + 68, 5); g.stroke();
  }
}

/** A player in the house band, in rim light. */
function paintPlayer(g, who) {
  const cloth = { guitar: "#3b2a5c", singer: "#8a2444", bass: "#21484c" }[who];
  const skin = { guitar: "#7c4a30", singer: "#9a5f3d", bass: "#c48a60" }[who];
  limb(g, [[-7, 26], [-11, 48], [-10, 72]], 10, "#1b1220");
  limb(g, [[7, 26], [12, 48], [13, 72]], 10, "#1b1220");
  limb(g, [[-13, 74], [-6, 74]], 6, "#0c0710");
  limb(g, [[12, 74], [19, 74]], 6, "#0c0710");
  g.fillStyle = vertical(g, -26, 34, mix(cloth, "#ffffff", 0.24), cloth, mix(cloth, "#000000", 0.4));
  g.beginPath(); g.moveTo(-17, -22); g.quadraticCurveTo(0, -30, 17, -22); g.lineTo(14, 34); g.lineTo(-14, 34); g.closePath(); g.fill();
  poly(g, [[-5, -26], [5, -26], [0, -8]], "#f4e6cc");
  box(g, -4, -35, 8, 12, 3, skin);
  g.beginPath(); g.ellipse(0, -42, 9, 11, 0, 0, TAU); g.fillStyle = skin; g.fill();
  if (who === "singer") {
    g.fillStyle = "#1a0c12"; g.beginPath(); g.arc(0, -45, 13, Math.PI * 0.86, Math.PI * 2.14); g.fill();
    g.beginPath(); g.ellipse(0, -40, 7.6, 8.6, 0, 0, TAU); g.fillStyle = skin; g.fill();
    limb(g, [[-15, -17], [-22, -4], [-8, -14], [-5, -29]], 6.5, cloth);
    limb(g, [[15, -17], [27, -28], [33, -46]], 6.5, cloth);
    limb(g, [[-4, 72], [-4, -26]], 2, "#b8aca0");
    limb(g, [[-4, -28], [-1, -33]], 6, "#d8d0c4");
  } else {
    g.fillStyle = "#17101c";
    g.beginPath(); g.ellipse(0, -48, 16, 3.6, 0, 0, TAU); g.fill();
    box(g, -9, -59, 18, 12, [5, 5, 0, 0], "#17101c");
    g.fillStyle = INK.brass; g.fillRect(-9, -51, 18, 2);
  }
  if (who === "guitar") {
    g.save(); g.rotate(-0.42);
    box(g, 6, 2, 50, 5, 2, "#c79a5b");
    g.fillStyle = vertical(g, -8, 22, "#ff9a6a", "#b0302c");
    g.beginPath(); g.ellipse(-7, 6, 15, 12, 0, 0, TAU); g.ellipse(6, 5, 10, 9, 0, 0, TAU); g.fill();
    disc(g, 0, 5, 3.6, "#2a1220");
    g.restore();
    limb(g, [[-15, -16], [-24, 2], [-9, 9]], 6.5, cloth);
    limb(g, [[15, -16], [28, -10], [36, -14]], 6.5, cloth);
  }
  if (who === "bass") {
    g.save(); g.translate(20, 14); g.rotate(0.1);
    box(g, -3, -78, 6, 62, 2, "#3a1c10");
    g.fillStyle = vertical(g, -26, 58, "#c2703a", "#6d3216");
    g.beginPath(); g.moveTo(0, -26); g.bezierCurveTo(20, -26, 17, -2, 13, 4); g.bezierCurveTo(28, 14, 28, 58, 0, 58); g.bezierCurveTo(-28, 58, -28, 14, -13, 4); g.bezierCurveTo(-17, -2, -20, -26, 0, -26); g.fill();
    g.strokeStyle = "rgba(255, 240, 205, 0.6)"; g.lineWidth = 0.8;
    for (const x of [-2, 0, 2]) { g.beginPath(); g.moveTo(x, -76); g.lineTo(x, 44); g.stroke(); }
    g.restore();
    limb(g, [[-14, -17], [-4, 2], [18, 16]], 6.5, cloth);
    limb(g, [[15, -17], [30, -30], [21, -46]], 6.5, cloth);
  }
}

export const BLUES_HALL = {
  draw(g, sprites, { beat, pulse, crowd, now }) {
    sprites.layer(g, "blues", WIDTH, 640, paintHall);
    const heat = 0.35 + crowd * 0.65;
    [[90, "#5a8cff"], [240, INK.brass], [390, INK.rose]].forEach(([x, color], i) => beam(g, x, 20, Math.sin(now * 0.4 + i * 2) * 0.22, color, (0.2 + pulse * 0.14) * heat));
    [["guitar", 104, 1.02], ["bass", 370, 1.02], ["singer", 238, 1.06]].forEach(([who, x, size], i) => {
      const sway = Math.sin(beat * Math.PI + i) * 0.035 * heat;
      const dip = Math.abs(Math.sin(beat * Math.PI)) * 3 * heat;
      g.fillStyle = "rgba(6, 2, 10, 0.55)";
      g.beginPath(); g.ellipse(x, FLOOR - 2, 30, 6, 0, 0, TAU); g.fill();
      pool(g, x, FLOOR - 70, 74, i === 2 ? INK.gold : i ? INK.rose : "#5a8cff", 0.2 + pulse * 0.12);
      sprites.put(g, who, x, FLOOR - 78 * size + dip, 130, 170, (b) => paintPlayer(b, who), { turn: sway, sx: size, sy: size - dip * 0.006 });
    });
    crowdLine(g, sprites, beat, 2, 648, "rgba(10, 5, 14, 0.88)");
  },
};

function paintHall(g) {
  g.fillStyle = "#2a1420";
  g.fillRect(0, 0, WIDTH, 640);
  for (let y = 0; y < 17; y++) {
    for (let x = -1; x < 13; x++) {
      const n = (x * 7 + y * 13 + 40) % 6;
      box(g, x * 40 + (y % 2) * 20, y * 14, 37.5, 11.6, 1.5, mix("#54262a", ["#3c1b26", "#6a3230", "#45202a", "#5c2b30", "#4a2230", "#71382f"][n], 0.8));
    }
  }
  g.fillStyle = vertical(g, 0, 240, "rgba(16, 7, 22, 0.75)", "rgba(16, 7, 22, 0.1)");
  g.fillRect(0, 0, WIDTH, 240);
  neon(g, "House of Blues", WIDTH / 2, 47, { size: 46, color: "#5a9cff" });
  g.beginPath(); g.moveTo(122, 74); g.quadraticCurveTo(240, 90, 358, 74); tube(g, INK.coral, 3);
  for (const x of [36, 444]) {
    box(g, x - 28, FLOOR - 74, 56, 72, 5, "#191019");
    box(g, x - 24, FLOOR - 58, 48, 52, 3, "#2f2430");
    disc(g, x, FLOOR - 32, 19, "#120b14"); disc(g, x, FLOOR - 32, 8, "#3a2c38");
    for (let i = 0; i < 4; i++) disc(g, x - 15 + i * 10, FLOOR - 66, 2, i ? INK.brass : INK.coral);
  }
  g.strokeStyle = "rgba(20, 10, 16, 0.9)";
  g.lineWidth = 1.4;
  g.beginPath(); g.moveTo(0, 8); for (let i = 0; i < 6; i++) g.quadraticCurveTo(i * 80 + 40, 34, i * 80 + 80, 8); g.stroke();
  for (let i = 0; i < 17; i++) { const t = ((i * 30) % 80) / 80; const y = 8 + 26 * 2 * t * (1 - t) + 4; pool(g, i * 30, y, 15, INK.brass, 0.6); disc(g, i * 30, y, 2.8, "#fff0cd"); }
  poly(g, [[20, FLOOR - 10], [460, FLOOR - 10], [480, FLOOR + 8], [480, FLOOR + 420], [0, FLOOR + 420], [0, FLOOR + 8]], vertical(g, FLOOR - 10, FLOOR + 160, "#7a4526", "#1d0e18"));
  g.strokeStyle = "rgba(20, 8, 12, 0.5)";
  g.lineWidth = 1.2;
  for (let i = -8; i <= 8; i++) { g.beginPath(); g.moveTo(240 + i * 28, FLOOR - 10); g.lineTo(240 + i * 74, FLOOR + 240); g.stroke(); }
}

