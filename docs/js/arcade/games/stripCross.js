/**
 * Strip Cross. Hop across the Boulevard, ride the floats over the lagoon and
 * fill the five hotel doors before the crossing signal runs out.
 *
 * Every lane's position is a pure function of the level clock, which keeps the
 * traffic evenly spaced and lets the attract-mode pilot look ahead honestly.
 */
import { secureRandomInt } from "../../secure-random.js";
import { createRunner, HEIGHT, WIDTH } from "../engine/runner.js";
import { INK, TAU, box, clamp, disc, lerp, mix, neon, poly, pool, rgba, vertical, wrap, write } from "../engine/paint.js";

const CELL = 40;
const TOP = 100;
const START = 12;
const MEDIAN = 6;
const HOP = 0.13;
const DOORS = [48, 144, 240, 336, 432];
const DOOR_REACH = 22;
const SIGNS = [["Aurora", INK.lagoon], ["Mirador", INK.coral], ["Royale", INK.gold], ["Saffron", INK.rose], ["Vela", INK.aqua]];

export const CROSS_POINTS = { row: 10, door: 50, second: 5, tip: 100, level: 400 };

const rowY = (row) => TOP + row * CELL + CELL / 2;

/** row, dir, speed (px/s at level 1), how many, width, kind */
const LANES = [
  { row: 11, dir: -1, speed: 52, n: 4, w: 50, kind: "taxi" },
  { row: 10, dir: 1, speed: 74, n: 3, w: 48, kind: "coupe" },
  { row: 9, dir: -1, speed: 60, n: 3, w: 104, kind: "bus" },
  { row: 8, dir: 1, speed: 118, n: 2, w: 50, kind: "sport" },
  { row: 7, dir: -1, speed: 66, n: 2, w: 122, kind: "limo" },
  { row: 5, dir: 1, speed: 44, n: 4, w: 92, kind: "flamingo" },
  { row: 4, dir: -1, speed: 38, n: 3, w: 140, kind: "gondola" },
  { row: 3, dir: 1, speed: 66, n: 2, w: 176, kind: "barge" },
  { row: 2, dir: -1, speed: 50, n: 4, w: 88, kind: "flamingo" },
  { row: 1, dir: 1, speed: 56, n: 3, w: 132, kind: "gondola" },
];

export function lanesFor(level) {
  const pace = 1 + Math.min(1.1, (level - 1) * 0.13);
  return LANES.map((lane) => {
    const water = lane.row < MEDIAN;
    const extra = !water && level >= 3 && lane.kind !== "sport" ? 1 : 0;
    const fewer = water && level >= 4 && lane.n > 2 ? 1 : 0;
    const n = lane.n + extra - fewer;
    return { ...lane, n, water, speed: lane.speed * pace * (water ? 0.94 : 1), span: Math.max(WIDTH + lane.w * 2, n * (lane.w + CELL * 1.5)), sinks: lane.kind === "flamingo" && level >= 2 };
  });
}

/** Middle of vehicle i in a lane at time t. It enters and leaves fully off screen. */
export function laneX(lane, i, t) {
  return wrap(i * (lane.span / lane.n) + lane.row * 57 + lane.dir * lane.speed * t, lane.span) - lane.w;
}

/** How far under the water a float is, 0 to 1. Every other pair dives. */
function depth(lane, i, t) {
  if (!lane.sinks || i % 2) return 0;
  const phase = (t + lane.row) % 7;
  return phase < 4.6 ? 0 : phase < 5.2 ? (phase - 4.6) / 0.6 : phase < 6.4 ? 1 : 1 - (phase - 6.4) / 0.6;
}

class StripCrossGame {
  constructor({ fx, sound }) {
    this.fx = fx;
    this.sound = sound;
    this.touch = "swipe";
    this.score = 0;
    this.lives = 3;
    this.level = 1;
    this.over = false;
    this.bonusLife = false;
    this.openLevel();
    this.respawn();
  }

  openLevel() {
    this.lanes = lanesFor(this.level);
    this.filled = DOORS.map(() => false);
    this.time = secureRandomInt(0, 600) / 10;
    this.limit = Math.max(24, 42 - this.level * 2);
    this.signal = this.limit;
    this.furthest = START;
    this.placeTip();
  }

  placeTip() {
    this.tip = { row: secureRandomInt(0, 1) ? MEDIAN : secureRandomInt(7, 11), x: secureRandomInt(1, 10) * CELL + CELL / 2, wait: 3 };
  }

  respawn() {
    this.row = START;
    this.x = WIDTH / 2;
    this.from = { x: this.x, row: START };
    this.hop = 1;
    this.face = 0;
    this.dying = 0;
    this.queued = null;
  }

  status() {
    return { score: this.score, level: this.level, lives: this.lives, note: `Signal ${Math.ceil(this.signal)}s`, gauge: this.signal / this.limit };
  }

  result() { return { score: this.score, level: this.level, cleared: this.level > 1 }; }

  press(name) {
    if (this.dying || !["up", "down", "left", "right"].includes(name)) return;
    if (this.hop < 1) { if (this.hop > 0.45) this.queued = name; return; }
    this.move(name);
  }

  move(name) {
    const dx = name === "left" ? -CELL : name === "right" ? CELL : 0;
    const dy = name === "up" ? -1 : name === "down" ? 1 : 0;
    this.face = name === "left" ? -Math.PI / 2 : name === "right" ? Math.PI / 2 : name === "down" ? Math.PI : 0;
    const row = this.row + dy;
    const x = this.x + dx;
    if (row > START || x < 12 || x > WIDTH - 12) { this.sound("bump"); return; }
    if (row === 0) {
      const door = DOORS.findIndex((d) => Math.abs(d - x) <= DOOR_REACH);
      if (door < 0 || this.filled[door]) { this.sound("bump"); this.fx.word(door < 0 ? "Find a door" : "Taken", x, rowY(1) - 26, { color: INK.cream, size: 14 }); return; }
      this.enter(door);
      return;
    }
    this.from = { x: this.x, row: this.row };
    this.row = row;
    this.x = x;
    this.hop = 0;
    this.sound("hop");
    if (row < this.furthest) {
      this.score += CROSS_POINTS.row * (this.furthest - row);
      this.furthest = row;
    }
  }

  enter(door) {
    const left = Math.floor(this.signal);
    const points = CROSS_POINTS.row + CROSS_POINTS.door + left * CROSS_POINTS.second;
    this.score += points;
    this.filled[door] = true;
    this.fx.word(`+${points}`, DOORS[door], TOP - 6, { size: 22 });
    this.fx.burst(DOORS[door], TOP + 14, [INK.gold, SIGNS[door][1]], { count: 26, speed: 190 });
    this.fx.freeze(0.05);
    this.sound("gift");
    this.furthest = START;
    this.signal = this.limit;
    if (this.filled.every(Boolean)) {
      this.score += CROSS_POINTS.level * this.level;
      this.level += 1;
      this.fx.confetti(WIDTH, HEIGHT);
      this.fx.word(`Block ${this.level}`, WIDTH / 2, 330, { size: 40, color: INK.cream });
      this.sound("level");
      this.openLevel();
    }
    if (!this.bonusLife && this.score >= 5000) {
      this.bonusLife = true;
      this.lives += 1;
      this.fx.word("Extra guest", WIDTH / 2, 380, { size: 24, color: INK.win });
    }
    this.respawn();
  }

  lose(kind) {
    this.dying = 0.9;
    this.lives -= 1;
    const y = rowY(this.row);
    if (kind === "splash") {
      this.fx.burst(this.x, y, [INK.aqua, INK.lagoon, "#ffffff"], { count: 28, speed: 170, angle: -Math.PI / 2, spread: 2 });
      this.fx.ring(this.x, y, INK.aqua, { size: 46, life: 0.7 });
    } else {
      this.fx.burst(this.x, y, [INK.gold, INK.coral, INK.cream], { count: 30, speed: 230 });
      this.fx.shake(9);
      this.fx.freeze(0.09);
    }
    this.fx.word({ splash: "Splash", hit: "Honk", time: "Too slow", edge: "Swept off" }[kind], this.x, y - 24, { color: INK.loss, size: 20 });
    this.sound(kind === "splash" || kind === "edge" ? "splash" : kind === "hit" ? "crash" : "over");
  }

  /** The lane object under x, if it would carry or hit the player there. */
  touching(row, x, t, slack) {
    const lane = this.lanes.find((l) => l.row === row);
    if (!lane) return null;
    for (let i = 0; i < lane.n; i++) {
      if (Math.abs(laneX(lane, i, t) - x) < lane.w / 2 + slack && depth(lane, i, t) < 0.75) return lane;
    }
    return null;
  }

  step(dt) {
    this.time += dt;
    if (this.tip.wait > 0) this.tip.wait -= dt;
    if (this.dying) {
      this.dying -= dt;
      if (this.dying <= 0) {
        this.dying = 0;
        if (this.lives <= 0) this.over = true;
        else { this.signal = this.limit; this.respawn(); }
      }
      return;
    }
    const before = this.signal;
    this.signal -= dt;
    if (this.signal <= 6 && Math.ceil(before) !== Math.ceil(this.signal)) this.sound("tick");
    if (this.signal <= 0) { this.signal = 0; this.lose("time"); return; }

    const lane = this.lanes.find((l) => l.row === this.row);
    if (this.hop < 1) {
      this.hop = Math.min(1, this.hop + dt / HOP);
      if (this.hop === 1 && this.queued) { const next = this.queued; this.queued = null; this.land(lane); if (!this.dying) this.move(next); return; }
      if (this.hop < 1) return;
    }
    this.land(lane);
    if (lane?.water && !this.dying) {
      this.x += lane.dir * lane.speed * dt;
      if (this.x < 6 || this.x > WIDTH - 6) this.lose("edge");
    }
    if (!this.dying && this.tip.wait <= 0 && this.tip.row === this.row && Math.abs(this.tip.x - this.x) < 24) {
      this.score += CROSS_POINTS.tip;
      this.fx.word(`+${CROSS_POINTS.tip}`, this.tip.x, rowY(this.tip.row) - 18);
      this.fx.burst(this.tip.x, rowY(this.tip.row), INK.gold, { count: 14, speed: 130 });
      this.sound("chips");
      this.placeTip();
      this.tip.wait = 9;
    }
  }

  land(lane) {
    if (!lane) return;
    if (lane.water) { if (!this.touching(this.row, this.x, this.time, 4)) this.lose("splash"); }
    else if (this.touching(this.row, this.x, this.time, 9)) this.lose("hit");
  }

  /** Whether standing at x in a row stays safe from `from` to `to` seconds ahead. */
  clear(row, x, from, to) {
    if (row === START || row === MEDIAN) return true;
    const lane = this.lanes.find((l) => l.row === row);
    if (!lane) return false;
    for (let ahead = from; ahead <= to; ahead += 0.04) {
      const at = x + (lane.water ? lane.dir * lane.speed * (ahead - from) : 0);
      if (at < 14 || at > WIDTH - 14) return false;
      const met = this.touching(row, at, this.time + ahead, lane.water ? -6 : 16);
      if (lane.water ? !met : met) return false;
    }
    return true;
  }

  /** Attract mode: go up when that is safe, otherwise only move to stay alive or line up with a door. */
  pilot() {
    if (this.dying || this.hop < 1) return;
    const { row, x } = this;
    const side = (name) => this.clear(row, x + (name === "left" ? -CELL : CELL), HOP, HOP + 0.5);
    if (row === 1) {
      const open = DOORS.filter((_, i) => !this.filled[i]).sort((a, b) => Math.abs(a - x) - Math.abs(b - x));
      if (Math.abs(open[0] - x) < DOOR_REACH - 3) { this.press("up"); return; }
      const lane = this.lanes.find((l) => l.row === 1);
      const goal = open.find((d) => Math.sign(d - x) === lane.dir) ?? open[0];
      const way = goal > x ? "right" : "left";
      if ((Math.sign(goal - x) !== lane.dir || Math.abs(goal - x) > 70) && side(way)) { this.press(way); return; }
    } else if (this.clear(row - 1, x, HOP, HOP + (row <= MEDIAN + 1 ? 0.7 : 0.5))) { this.press("up"); return; }
    if (this.clear(row, x, 0, 0.45)) return;
    const back = Math.abs(x - WIDTH / 2) < 100 && this.clear(row + 1, x, HOP, HOP + 0.4) ? "down" : null;
    const way = back ?? (side("left") ? "left" : side("right") ? "right" : this.clear(row + 1, x, HOP, HOP + 0.3) ? "down" : null);
    if (way) this.press(way);
  }

  draw(g, sprites, now) {
    sprites.layer(g, "cross", WIDTH, HEIGHT, paintStreet);
    drawWater(g, now);
    this.filled.forEach((done, i) => drawDoor(g, sprites, i, done, now));
    for (const lane of this.lanes) {
      for (let i = 0; i < lane.n; i++) drawRider(g, sprites, lane, i, this.time, now);
    }
    if (this.tip.wait <= 0) {
      const y = rowY(this.tip.row) + Math.sin(now * 4) * 2;
      pool(g, this.tip.x, y, 26, INK.gold, 0.45);
      sprites.put(g, "tip", this.tip.x, y, 28, 28, paintTip, { sx: Math.cos(now * 3) * 0.35 + 0.65 });
    }
    this.drawGuest(g, sprites, now);
    drawSignal(g, this.signal / this.limit);
  }

  drawGuest(g, sprites, now) {
    if (this.dying > 0) return;
    const t = this.hop;
    const x = lerp(this.from.x, this.x, t);
    const y = lerp(rowY(this.from.row), rowY(this.row), t);
    const lift = Math.sin(t * Math.PI);
    g.fillStyle = "rgba(5, 2, 9, 0.45)";
    g.beginPath();
    g.ellipse(x, y + 10, 12 - lift * 3, 5 - lift, 0, 0, TAU);
    g.fill();
    pool(g, x, y, 34, INK.cream, 0.16);
    const sway = t < 1 ? 0 : Math.sin(now * 5) * 0.03;
    sprites.put(g, "guest", x, y - 3 - lift * 13, 40, 44, paintGuest, { turn: this.face + sway, sx: 1 - lift * 0.08, sy: 1 + lift * 0.14 });
  }
}

function paintStreet(g) {
  g.fillStyle = vertical(g, 0, 70, "#1a1030", "#4a2350", "#b2525c");
  g.fillRect(0, 0, WIDTH, 90);
  for (let i = 0; i < 34; i++) disc(g, (i * 97) % WIDTH, (i * 41) % 36, i % 5 ? 0.7 : 1.2, rgba("#fff0cd", 0.6));

  const top = rowY(0) - CELL / 2;
  SIGNS.forEach(([name, color], i) => {
    const x = DOORS[i];
    const h = [74, 88, 96, 82, 70][i];
    const wall = mix("#3a2247", color, 0.12);
    box(g, x - 47, top - h + 26, 94, h + 14, [10, 10, 0, 0], vertical(g, top - h, top + 40, mix(wall, "#ffffff", 0.08), mix(wall, "#000000", 0.35)));
    for (let wy = 0; wy < 4; wy++) {
      for (let wx = 0; wx < 7; wx++) {
        if (top - h + 36 + wy * 9 > top - 20) continue;
        g.fillStyle = (wx * 3 + wy * 5 + i) % 4 ? rgba("#ffd98a", 0.75) : rgba("#1a0f22", 0.7);
        g.fillRect(x - 38 + wx * 11.6, top - h + 34 + wy * 9, 6, 5);
      }
    }
    box(g, x - 40, top - 14, 80, 20, 6, "#160c1e");
    g.strokeStyle = rgba(color, 0.7);
    g.lineWidth = 1.2;
    g.stroke();
    neon(g, name, x, top - 3, { size: 17, color });
    box(g, x - 47, top + 6, 94, 34, 0, vertical(g, top + 6, top + 40, "#2a1733", "#160c1e"));
  });

  g.fillStyle = vertical(g, rowY(1) - 20, rowY(5) + 20, "#0d4a57", "#12707a", "#0c4350");
  g.fillRect(0, rowY(1) - 20, WIDTH, CELL * 5);

  const walk = (y, h) => {
    g.fillStyle = vertical(g, y, y + h, "#5b4359", "#453147");
    g.fillRect(0, y, WIDTH, h);
    g.strokeStyle = "rgba(20, 10, 26, 0.45)";
    g.lineWidth = 1;
    for (let x = 0; x <= WIDTH; x += 40) { g.beginPath(); g.moveTo(x, y + 3); g.lineTo(x, y + h - 3); g.stroke(); }
    g.fillStyle = "#c9a878";
    g.fillRect(0, y, WIDTH, 2.5);
    g.fillStyle = "#2a1a30";
    g.fillRect(0, y + h - 3, WIDTH, 3);
  };
  walk(rowY(MEDIAN) - 20, CELL);
  walk(rowY(START) - 20, 60);
  for (const x of [20, 140, 260, 380, 460]) {
    box(g, x - 16, rowY(MEDIAN) - 10, 32, 20, 9, "#1c3a30");
    for (let i = 0; i < 9; i++) disc(g, x - 12 + (i % 5) * 6, rowY(MEDIAN) - 5 + (i % 3) * 5, 3.6, i % 4 === 1 ? "#f7669a" : i % 3 ? "#2f7a5c" : "#3b9470");
  }

  g.fillStyle = vertical(g, rowY(7) - 20, rowY(11) + 20, "#221a2b", "#2b2234", "#221a2b");
  g.fillRect(0, rowY(7) - 20, WIDTH, CELL * 5);
  for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.12)"; g.fillRect((i * 73) % WIDTH, rowY(7) - 20 + ((i * 131) % 200), 3, 1.4); }
  g.fillStyle = "rgba(255, 240, 205, 0.4)";
  for (let r = 7; r < 11; r++) for (let x = 8; x < WIDTH; x += 40) if (r !== 9) g.fillRect(x, rowY(r) + 19, 20, 2);
  g.fillStyle = "#d79a35";
  g.fillRect(0, rowY(9) + 17, WIDTH, 2);
  g.fillRect(0, rowY(9) + 21, WIDTH, 2);
  for (const x of [80, 240, 400]) pool(g, x, rowY(9), 120, INK.brass, 0.14);
}

function drawWater(g, now) {
  g.lineWidth = 1.6;
  for (let r = 1; r <= 5; r++) {
    for (let i = 0; i < 9; i++) {
      const x = wrap(i * 61 + r * 37 + now * (r % 2 ? 9 : -7), WIDTH + 40) - 20;
      const y = rowY(r) - 13 + ((i * 17) % 28);
      g.strokeStyle = i % 3 ? "rgba(142, 233, 223, 0.2)" : "rgba(255, 190, 140, 0.24)";
      g.beginPath();
      g.moveTo(x - 9, y);
      g.quadraticCurveTo(x, y + Math.sin(now * 2 + i) * 3, x + 9, y);
      g.stroke();
    }
  }
}

function drawDoor(g, sprites, i, done, now) {
  const x = DOORS[i];
  const y = rowY(0);
  const [, color] = SIGNS[i];
  if (!done) {
    const pulse = 0.5 + Math.sin(now * 3 + i) * 0.18;
    pool(g, x, y + 4, 34, INK.gold, pulse);
  }
  sprites.put(g, done ? "doorShut" : "doorOpen", x, y, 52, 40, (b) => {
    box(b, -21, -14, 42, 34, [21, 21, 0, 0], done ? "#1a0f22" : vertical(b, -14, 20, "#ffe9b8", "#e08a48"));
    b.strokeStyle = INK.brass;
    b.lineWidth = 2.4;
    b.stroke();
    if (!done) { b.strokeStyle = "rgba(93, 58, 18, 0.8)"; b.lineWidth = 1.5; b.beginPath(); b.moveTo(0, -14); b.lineTo(0, 20); b.moveTo(-21, 4); b.lineTo(21, 4); b.stroke(); }
  });
  if (done) {
    pool(g, x, y, 26, color, 0.5);
    sprites.put(g, "guest", x, y + 2, 40, 44, paintGuest, { turn: Math.PI, sx: 0.78, sy: 0.78 });
  }
}

function drawRider(g, sprites, lane, i, t, now) {
  const x = laneX(lane, i, t);
  if (x < -lane.w || x > WIDTH + lane.w) return;
  const y = rowY(lane.row);
  if (lane.water) {
    const deep = depth(lane, i, t);
    const bob = Math.sin(now * 2 + i * 2 + lane.row) * 1.4;
    g.strokeStyle = `rgba(200, 245, 240, ${0.3 * (1 - deep * 0.6)})`;
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(x - lane.dir * 6, y + 4, lane.w / 2 + 5, 17, 0, 0, TAU);
    g.stroke();
    if (lane.kind === "flamingo") {
      const each = lane.w / 2;
      for (let k = 0; k < 2; k++) {
        sprites.put(g, "flamingo", x + (k - 0.5) * each, y + bob * (k ? 1 : -1), 50, 42, paintFlamingo, { sx: lane.dir * (1 - deep * 0.25), sy: 1 - deep * 0.25, alpha: 1 - deep * 0.85 });
      }
    } else {
      sprites.put(g, `${lane.kind}${lane.w}`, x, y + bob, lane.w + 8, 40, (b) => paintBoat(b, lane.w, lane.kind), { sx: lane.dir });
    }
    return;
  }
  const cone = x + (lane.dir * lane.w) / 2;
  sprites.put(g, "beam", cone + lane.dir * 34, y, 72, 44, paintBeam, { sx: lane.dir });
  const shade = lane.kind === "coupe" ? i % 3 : lane.kind === "bus" ? i % 2 : 0;
  sprites.put(g, `${lane.kind}${shade}`, x, y, lane.w + 10, 40, (b) => paintCar(b, lane.kind, lane.w, shade), { sx: lane.dir });
}

function paintBeam(g) {
  const light = g.createLinearGradient(-36, 0, 36, 0);
  light.addColorStop(0, "rgba(255, 240, 205, 0.42)");
  light.addColorStop(1, "rgba(255, 240, 205, 0)");
  poly(g, [[-36, -9], [36, -21], [36, 21], [-36, 9]], light);
}

/** Cars seen from above, nose to the right. */
function paintCar(g, kind, w, shade) {
  const h = { bus: 34, limo: 26 }[kind] ?? 26;
  const paint = { taxi: ["#f2b134"], coupe: ["#c8405c", "#2f8f94", "#8a5cc0"], sport: ["#ff7a5c"], limo: ["#f4ead8"], bus: ["#e0578c", "#2a9d99"] }[kind][shade];
  box(g, -w / 2 + 2, -h / 2 + 4, w, h, 9, "rgba(4, 2, 8, 0.5)");
  g.fillStyle = "#120b17";
  for (const x of [-w / 2 + 8, w / 2 - 17]) { g.fillRect(x, -h / 2 - 1.5, 10, h + 3); }
  box(g, -w / 2, -h / 2, w, h, kind === "sport" ? [10, 14, 14, 10] : 8, vertical(g, -h / 2, h / 2, mix(paint, "#ffffff", 0.35), paint, mix(paint, "#000000", 0.35)));
  if (kind === "bus") {
    box(g, -w / 2 + 6, -h / 2 + 4, w - 20, h - 8, 5, mix(paint, "#000000", 0.18));
    g.fillStyle = "rgba(20, 12, 30, 0.55)";
    for (let x = -w / 2 + 12; x < w / 2 - 24; x += 13) { g.fillRect(x, -h / 2 + 7, 8, 7); g.fillRect(x, h / 2 - 14, 8, 7); }
    for (let x = -w / 2 + 10; x < w / 2 - 14; x += 9) disc(g, x, 0, 1.6, x % 2 ? INK.gold : INK.cream);
    box(g, w / 2 - 11, -h / 2 + 4, 6, h - 8, 3, "#bfe6ee");
  } else {
    const cab = w * (kind === "limo" ? 0.66 : 0.5);
    const mid = kind === "sport" ? -5 : -3;
    box(g, mid - cab / 2 - 4, -h / 2 + 3, cab + 12, h - 6, 6, "#1d2536");
    box(g, mid - cab / 2 + 2, -h / 2 + 4, cab - 2, h - 8, 5, vertical(g, -h / 2, h / 2, mix(paint, "#ffffff", 0.22), mix(paint, "#000000", 0.12)));
    g.fillStyle = "rgba(190, 230, 240, 0.6)";
    g.fillRect(mid + cab / 2 + 2, -h / 2 + 6, 4, h - 12);
    if (kind === "taxi") {
      box(g, -9, -5, 12, 10, 2, "#fff6df");
      g.fillStyle = "#1c1420";
      for (let x = -w / 2 + 6; x < w / 2 - 6; x += 8) g.fillRect(x, h / 2 - 5, 4, 2.6);
    }
    if (kind === "sport") { g.fillStyle = "rgba(255,255,255,0.5)"; g.fillRect(-w / 2 + 3, -2.6, w - 8, 1.8); g.fillRect(-w / 2 + 3, 1, w - 8, 1.8); }
    if (kind === "limo") { g.fillStyle = "rgba(29, 37, 54, 0.85)"; for (let x = mid - cab / 2 + 8; x < mid + cab / 2 - 8; x += 18) { g.fillRect(x, -h / 2 + 4, 11, 2.4); g.fillRect(x, h / 2 - 6.4, 11, 2.4); } }
  }
  for (const y of [-h / 2 + 5, h / 2 - 5]) { disc(g, w / 2 - 2, y, 2.6, "#fff6df"); disc(g, -w / 2 + 2, y, 2.4, "#ff4a3f"); }
}

function paintFlamingo(g) {
  disc(g, -2, 3, 17, "rgba(4, 20, 26, 0.35)");
  g.fillStyle = vertical(g, -16, 18, "#ff9cc0", "#e54f86");
  g.beginPath(); g.ellipse(-2, 1, 18, 15, 0, 0, TAU); g.fill();
  g.fillStyle = "#12707a";
  g.beginPath(); g.ellipse(-3, 1, 8, 6, 0, 0, TAU); g.fill();
  g.fillStyle = "#ffc2d8";
  g.beginPath(); g.ellipse(-15, 0, 6, 9, 0.3, 0, TAU); g.fill();
  g.strokeStyle = "#ff8ab4";
  g.lineWidth = 6;
  g.lineCap = "round";
  g.beginPath(); g.moveTo(11, 0); g.quadraticCurveTo(20, -4, 17, -11); g.stroke();
  disc(g, 16, -12, 4.6, "#ff9cc0");
  poly(g, [[19, -14], [25, -10], [18, -9]], "#2a1a22");
  disc(g, 17, -13, 1, "#2a1a22");
}

/** Boats seen from above, bow to the right. */
function paintBoat(g, w, kind) {
  const h = kind === "barge" ? 32 : 26;
  const hull = kind === "barge" ? "#7a4726" : "#241630";
  g.beginPath();
  g.moveTo(w / 2, 0);
  g.quadraticCurveTo(w / 2 - 14, -h / 2, w / 2 - 34, -h / 2);
  g.lineTo(-w / 2 + (kind === "barge" ? 6 : 26), -h / 2);
  g.quadraticCurveTo(-w / 2, -h / 4, -w / 2, 0);
  g.quadraticCurveTo(-w / 2, h / 4, -w / 2 + (kind === "barge" ? 6 : 26), h / 2);
  g.lineTo(w / 2 - 34, h / 2);
  g.quadraticCurveTo(w / 2 - 14, h / 2, w / 2, 0);
  g.fillStyle = hull;
  g.fill();
  g.strokeStyle = INK.brass;
  g.lineWidth = 2;
  g.stroke();
  const deck = w - 56;
  box(g, -deck / 2 - 4, -h / 2 + 5, deck, h - 10, 6, vertical(g, -h / 2, h / 2, "#b27a45", "#7c4a26"));
  g.strokeStyle = "rgba(60, 30, 14, 0.5)";
  g.lineWidth = 1;
  for (let x = -deck / 2 + 6; x < deck / 2 - 6; x += 10) { g.beginPath(); g.moveTo(x, -h / 2 + 6); g.lineTo(x, h / 2 - 6); g.stroke(); }
  if (kind === "gondola") {
    for (const x of [-deck / 4 - 4, deck / 4 - 8]) box(g, x - 8, -h / 2 + 7, 16, h - 14, 4, "#b8203a");
    disc(g, w / 2 - 8, 0, 3, INK.gold);
  } else {
    for (let x = -deck / 2 + 4; x < deck / 2; x += 26) { disc(g, x, -h / 2 + 3, 2.4, INK.gold); disc(g, x, h / 2 - 3, 2.4, INK.gold); }
  }
}

function paintTip(g) {
  disc(g, 1, 2, 11, "rgba(0, 0, 0, 0.4)");
  disc(g, 0, 0, 11, "#a86a16");
  disc(g, 0, 0, 9.4, INK.gold);
  write(g, "$", 0, 1, { size: 13, color: "#7a4a10", weight: 800 });
}

/** The guest from above: straw hat, coral shirt, a bag on one shoulder. Faces up. */
function paintGuest(g) {
  g.fillStyle = "#2b3b66";
  g.beginPath(); g.ellipse(-5, 11, 4, 6, 0, 0, TAU); g.ellipse(5, 11, 4, 6, 0, 0, TAU); g.fill();
  g.fillStyle = "#e9b48c";
  g.beginPath(); g.ellipse(-13, 0, 3.4, 6, 0.4, 0, TAU); g.ellipse(13, -1, 3.4, 6, -0.4, 0, TAU); g.fill();
  g.fillStyle = vertical(g, -8, 12, "#ff9278", "#d9493c");
  g.beginPath(); g.ellipse(0, 3, 13, 9.5, 0, 0, TAU); g.fill();
  for (const [x, y] of [[-8, 4], [8, 5], [-3, 9], [4, 10]]) disc(g, x, y, 1.6, "#ffe2a8");
  box(g, 7, 4, 9, 9, 3, "#7a4726");
  disc(g, 0, -2, 11, "rgba(60, 20, 20, 0.35)");
  disc(g, 0, -3.5, 11, vertical(g, -14, 8, "#ffeec2", "#e2b768"));
  g.strokeStyle = "rgba(160, 110, 35, 0.6)";
  g.lineWidth = 1;
  disc(g, 0, -3.5, 8.6); g.stroke();
  disc(g, 0, -3.5, 6, "#f3cf86");
  disc(g, 0, -3.5, 6); g.strokeStyle = INK.coral; g.lineWidth = 2; g.stroke();
}

function drawSignal(g, left) {
  const y = HEIGHT - 13;
  box(g, 14, y, WIDTH - 28, 6, 3, "rgba(12, 6, 18, 0.7)");
  box(g, 14, y, (WIDTH - 28) * clamp(left, 0.004, 1), 6, 3, left < 0.2 ? INK.loss : left < 0.45 ? INK.brass : INK.win);
}

export function createStripCross(canvas, api, options) {
  return createRunner(canvas, api, (kit) => new StripCrossGame(kit), options);
}

