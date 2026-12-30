/**
 * Neon Invaders. A formation of old casino signs marches down on the Strip and
 * a searchlight truck shoots them out. Waves change shape, march faster as they
 * thin out, and from wave 3 send single signs diving at you.
 */
import { secureRandom, secureRandomInt } from "../../secure-random.js";
import { createRunner, HEIGHT, WIDTH } from "../engine/runner.js";
import { INK, TAU, box, chip, clamp, disc, mix, palm, poly, pool, rgba, suitPath, tube, vertical } from "../engine/paint.js";

const GAP_X = 46;
const GAP_Y = 40;
const EDGE = 26;
const GROUND = 584;
const PLAYER_Y = 566;
const SHIELD_Y = 500;
const SHIELDS = [84, 188, 292, 396];
const CELL = 7;
const SHAPE = ["..#####..", ".#######.", "#########", "#########", "###...###", "##.....##"];

export const SIGN_TYPES = [
  { id: "cocktail", points: 40, color: INK.rose },
  { id: "star", points: 30, color: INK.gold },
  { id: "suit", points: 30, color: INK.coral },
  { id: "shoe", points: 20, color: INK.lagoon },
  { id: "dice", points: 10, color: INK.aqua },
];

/** One character per seat, rows from the top. Digits are sign types; dots are gaps. */
const FORMATIONS = [
  ["00000000", "11111111", "22222222", "33333333", "44444444"],
  ["0.0..0.0", "11111111", "22.22.22", "33333333", "4.4444.4"],
  ["...00...", "..1111..", ".222222.", "33333333", "44444444"],
  ["0000....", "1111.111", ".222222.", "333.3333", "....4444"],
  ["00.00.00", "11.11.11", "22222222", "33.33.33", "44.44.44"],
];

/** Seconds between march steps: quicker with each wave and each sign gone. */
export function marchBeat(alive, total, wave) {
  const thin = alive / total;
  return Math.max(0.05, (0.08 + 0.62 * thin) * 0.9 ** (wave - 1));
}

/** Shots the formation fires per second. */
export const fireRate = (wave) => Math.min(2.6, 0.45 + wave * 0.2);

class InvadersGame {
  constructor({ fx, sound }) {
    this.fx = fx;
    this.sound = sound;
    this.touch = "drag";
    this.score = 0;
    this.lives = 3;
    this.level = 0;
    this.streak = 0;
    this.x = WIDTH / 2;
    this.over = false;
    this.bolts = [];
    this.shots = [];
    this.cooldown = 0;
    this.double = 0;
    this.shieldTime = 0;
    this.bonusLife = false;
    this.nextWave();
  }

  nextWave() {
    this.level += 1;
    this.signs = [];
    const rows = FORMATIONS[(this.level - 1) % FORMATIONS.length];
    const top = 92 + Math.min(4, this.level - 1) * 14;
    rows.forEach((row, r) => [...row].forEach((ch, c) => {
      if (ch !== ".") this.signs.push({ type: Number(ch), x: 79 + c * GAP_X, y: top + r * GAP_Y, home: null, dive: null, phase: c + r });
    }));
    this.total = this.signs.length;
    this.dir = 1;
    this.beat = 1.1;
    this.step2 = 0;
    this.shots = [];
    this.gift = null;
    this.saucer = null;
    this.saucerIn = 9 + secureRandom() * 8;
    this.diveIn = 6;
    this.lull = 0;
    this.shields = SHIELDS.map(() => SHAPE.map((line) => [...line].map((ch) => ch === "#")));
  }

  status() {
    return { score: this.score, level: this.level, lives: this.lives, note: this.double > 0 ? "Double beam" : `${this.signs.length} signs left` };
  }

  result() { return { score: this.score, level: this.level, cleared: this.level > 1 }; }

  press() {}

  step(dt, input) {
    this.move(dt, input);
    this.fire(dt, input);
    if (this.lull > 0) {
      this.lull -= dt;
      if (this.lull <= 0) this.nextWave();
    } else {
      this.march(dt);
      this.dive(dt);
      this.enemyFire(dt);
    }
    this.flySaucer(dt);
    this.flyBolts(dt);
    this.flyShots(dt);
    if (this.gift) {
      this.gift.y += 110 * dt;
      if (Math.abs(this.gift.x - this.x) < 26 && this.gift.y > PLAYER_Y - 16) {
        this.double = 9;
        this.fx.word("Double beam", this.x, PLAYER_Y - 40, { color: INK.aqua });
        this.sound("gift");
        this.gift = null;
      } else if (this.gift.y > GROUND) this.gift = null;
    }
    this.double = Math.max(0, this.double - dt);
    this.shieldTime = Math.max(0, this.shieldTime - dt);
  }

  move(dt, input) {
    const steer = input.axis || (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (steer) { input.pointer = null; this.x += steer * 250 * dt; }
    else if (input.pointer != null) this.x += clamp(input.pointer - this.x, -420 * dt, 420 * dt);
    this.x = clamp(this.x, 24, WIDTH - 24);
  }

  fire(dt, input) {
    this.cooldown -= dt;
    if (!input.fire || this.cooldown > 0 || this.bolts.length >= (this.double > 0 ? 6 : 3)) return;
    this.cooldown = 0.3;
    for (const dx of this.double > 0 ? [-10, 10] : [0]) this.bolts.push({ x: this.x + dx, y: PLAYER_Y - 26 });
    this.sound("shoot");
  }

  march(dt) {
    this.beat -= dt;
    if (this.beat > 0) return;
    const ranks = this.signs.filter((s) => !s.dive);
    if (!ranks.length) { this.beat = 0.2; return; }
    this.beat = marchBeat(this.signs.length, this.total, this.level);
    this.step2 ^= 1;
    this.sound("march");
    const lo = Math.min(...ranks.map((s) => s.x));
    const hi = Math.max(...ranks.map((s) => s.x));
    const turning = this.dir > 0 ? hi + 8 > WIDTH - EDGE : lo - 8 < EDGE;
    if (turning) {
      this.dir *= -1;
      for (const s of this.signs) { if (s.dive) s.home.y += 16; else s.y += 16; }
    } else for (const s of this.signs) { if (s.dive) s.home.x += 8 * this.dir; else s.x += 8 * this.dir; }
    for (const s of ranks) {
      if (s.y > SHIELD_Y - 30) this.crush(s.x, s.y, 18);
      if (s.y > PLAYER_Y - 26) { this.lives = 0; this.fx.word("The Strip goes dark", WIDTH / 2, 320, { size: 28, color: INK.loss }); this.hurt(); return; }
    }
  }

  dive(dt) {
    if (this.level < 3) return;
    this.diveIn -= dt;
    if (this.diveIn <= 0) {
      const ready = this.signs.filter((s) => !s.dive && s.type <= 2);
      this.diveIn = Math.max(1.6, 5 - this.level * 0.35);
      if (ready.length) {
        const s = ready[secureRandomInt(0, ready.length - 1)];
        s.home = { x: s.x, y: s.y };
        s.dive = { t: 0, side: s.x < WIDTH / 2 ? 1 : -1, aim: this.x };
        this.sound("siren");
      }
    }
    for (const s of this.signs) {
      if (!s.dive) continue;
      const d = s.dive;
      d.t += dt;
      s.y += (150 + this.level * 9) * dt;
      s.x += clamp((d.aim - s.x) * 1.6 + Math.sin(d.t * 5) * 130 * d.side, -230, 230) * dt;
      if (s.y > HEIGHT + 20) { s.y = -20; d.back = true; }
      if (d.back && s.y >= s.home.y) { s.x = s.home.x; s.y = s.home.y; s.dive = null; s.home = null; }
      else if (d.back) s.x += (s.home.x - s.x) * Math.min(1, dt * 5);
      else if (Math.abs(s.x - this.x) < 26 && Math.abs(s.y - PLAYER_Y) < 22) { this.kill(s); this.hurt(); return; }
    }
  }

  enemyFire(dt) {
    if (secureRandom() >= fireRate(this.level) * dt || this.shots.length >= 4 + this.level) return;
    const front = new Map();
    for (const s of this.signs) {
      if (s.dive) continue;
      const key = Math.round(s.x / 10);
      if (!front.has(key) || front.get(key).y < s.y) front.set(key, s);
    }
    const line = [...front.values()];
    if (!line.length) return;
    const near = line.reduce((a, b) => (Math.abs(a.x - this.x) < Math.abs(b.x - this.x) ? a : b));
    const from = secureRandom() < 0.45 ? near : line[secureRandomInt(0, line.length - 1)];
    this.shots.push({ x: from.x, y: from.y + 14, vy: 170 + this.level * 9, color: SIGN_TYPES[from.type].color, age: 0 });
  }

  flySaucer(dt) {
    if (!this.saucer) {
      this.saucerIn -= dt;
      if (this.saucerIn > 0 || this.lull > 0) return;
      const dir = secureRandomInt(0, 1) ? 1 : -1;
      this.saucer = { x: dir > 0 ? -40 : WIDTH + 40, dir, points: [100, 150, 200, 300][secureRandomInt(0, 3)], hum: 0 };
    }
    const s = this.saucer;
    s.x += s.dir * 92 * dt;
    s.hum -= dt;
    if (s.hum <= 0) { s.hum = 0.3; this.sound("siren"); }
    if (s.x < -50 || s.x > WIDTH + 50) { this.saucer = null; this.saucerIn = 14 + secureRandom() * 10; }
  }

  flyBolts(dt) {
    for (const b of this.bolts) {
      b.y -= 520 * dt;
      if (this.saucer && Math.abs(b.y - 62) < 14 && Math.abs(b.x - this.saucer.x) < 30) {
        this.score += this.saucer.points;
        this.fx.word(`+${this.saucer.points}`, this.saucer.x, 62, { size: 24 });
        this.fx.burst(this.saucer.x, 62, [INK.gold, INK.rose, INK.cream], { count: 34, speed: 230 });
        this.fx.shake(6);
        this.sound("crash");
        this.gift = { x: this.saucer.x, y: 62 };
        this.saucer = null;
        this.saucerIn = 14 + secureRandom() * 10;
        b.y = -99;
        continue;
      }
      const hit = this.signs.find((s) => Math.abs(s.x - b.x) < 17 && Math.abs(s.y - b.y) < 16);
      if (hit) { b.y = -99; this.streak += 1; this.kill(hit); continue; }
      if (this.chipShield(b.x, b.y)) { b.y = -99; this.streak = 0; }
      else if (b.y < 30) this.streak = 0;
    }
    this.bolts = this.bolts.filter((b) => b.y > 28);
  }

  kill(sign) {
    const type = SIGN_TYPES[sign.type];
    const points = type.points * (sign.dive ? 2 : 1) * this.level + Math.min(20, this.streak >= 5 ? this.streak * 2 : 0);
    this.score += points;
    this.signs = this.signs.filter((s) => s !== sign);
    this.fx.burst(sign.x, sign.y, [type.color, INK.cream], { count: 18, speed: 190, size: 2.6 });
    this.fx.ring(sign.x, sign.y, type.color, { size: 34 });
    this.fx.word(`+${points}`, sign.x, sign.y - 6, { size: 14, color: mix(type.color, "#ffffff", 0.4) });
    this.sound("pop");
    if (!this.bonusLife && this.score >= 6000) {
      this.bonusLife = true;
      this.lives += 1;
      this.fx.word("Extra truck", WIDTH / 2, 360, { size: 26, color: INK.win });
    }
    if (this.signs.length) return;
    this.score += 200 * this.level;
    this.shots = [];
    this.lull = 1.5;
    this.fx.word(`Wave ${this.level} cleared`, WIDTH / 2, 300, { size: 32, color: INK.cream });
    this.fx.confetti(WIDTH, HEIGHT);
    this.sound("level");
  }

  flyShots(dt) {
    for (const s of this.shots) {
      s.y += s.vy * dt;
      s.age += dt;
      if (this.chipShield(s.x, s.y)) { s.y = 999; continue; }
      if (Math.abs(s.x - this.x) < 18 && Math.abs(s.y - PLAYER_Y) < 14 && !this.shieldTime) { this.lives -= 1; this.hurt(); return; }
      if (s.y > GROUND && s.y < 900) { this.fx.burst(s.x, GROUND, s.color, { count: 5, speed: 70 }); s.y = 999; }
    }
    this.shots = this.shots.filter((s) => s.y < 900);
  }

  hurt() {
    this.fx.burst(this.x, PLAYER_Y, [INK.gold, INK.coral, INK.cream], { count: 40, speed: 260 });
    this.fx.shake(12);
    this.fx.freeze(0.14);
    this.fx.flash(INK.coral, 0.4);
    this.sound("crash");
    this.shots = [];
    this.streak = 0;
    this.double = 0;
    this.shieldTime = 2.2;
    this.over = this.lives <= 0;
  }

  shieldCell(x, y) {
    const i = SHIELDS.findIndex((sx) => Math.abs(x - sx) < (SHAPE[0].length * CELL) / 2);
    if (i < 0) return null;
    const c = Math.floor((x - SHIELDS[i]) / CELL + SHAPE[0].length / 2);
    const r = Math.floor((y - SHIELD_Y) / CELL);
    return this.shields[i][r]?.[c] ? { i, r, c } : null;
  }

  chipShield(x, y) {
    const at = this.shieldCell(x, y);
    if (!at) return false;
    for (const [dr, dc] of [[0, 0], [0, 1], [1, 0], [-1, 0]]) if (this.shields[at.i][at.r + dr]?.[at.c + dc]) this.shields[at.i][at.r + dr][at.c + dc] = false;
    this.fx.burst(x, y, INK.brass, { count: 6, speed: 80, size: 2 });
    this.sound("clink");
    return true;
  }

  crush(x, y, reach) {
    this.shields.forEach((shield, i) => shield.forEach((row, r) => row.forEach((on, c) => {
      if (on && Math.abs(SHIELDS[i] + (c - SHAPE[0].length / 2) * CELL - x) < reach && Math.abs(SHIELD_Y + r * CELL - y) < reach) row[c] = false;
    })));
  }

  /** Attract mode: line up with the lowest signs, but only along a path no shot will cross. */
  pilot(input) {
    let goal = this.gift?.x ?? this.saucer?.x;
    if (goal == null) {
      const front = [...this.signs].sort((a, b) => b.y - a.y || Math.abs(a.x - this.x) - Math.abs(b.x - this.x))[0];
      goal = front ? front.x + this.dir * 14 : WIDTH / 2;
    }
    const falling = [
      ...this.shots.map((s) => ({ x: s.x, t: (PLAYER_Y - 10 - s.y) / s.vy, reach: 27 })),
      ...this.signs.filter((s) => s.dive && !s.dive.back).map((s) => ({ x: s.x, t: (PLAYER_Y - s.y) / 180, reach: 46 })),
    ].filter((s) => s.t > -0.15 && s.t < 1.1);
    const safe = (x) => falling.every((s) => Math.abs(this.x + clamp(x - this.x, -250 * Math.max(0, s.t), 250 * Math.max(0, s.t)) - s.x) > s.reach);
    const spots = [goal, this.x];
    for (let x = 28; x < WIDTH - 24; x += 16) spots.push(x);
    const open = spots.filter(safe).sort((a, b) => Math.abs(a - goal) - Math.abs(b - goal));
    const target = open[0] ?? this.x;
    input.left = target < this.x - 5;
    input.right = target > this.x + 5;
    input.fire = true;
  }

  draw(g, sprites, now) {
    sprites.layer(g, "strip", WIDTH, HEIGHT, paintSky);
    for (const [x, way, speed] of [[70, 1, 0.24], [250, -1, 0.19], [430, 1, 0.28]]) searchlight(g, x, GROUND, way * Math.sin(now * speed + x) * 0.5);
    this.shields.forEach((shield, i) => drawShield(g, shield, SHIELDS[i]));
    for (const s of this.signs) this.drawSign(g, sprites, s, now);
    if (this.saucer) sprites.put(g, "saucer", this.saucer.x, 62 + Math.sin(now * 6) * 2, 92, 56, paintSaucer);
    for (const b of this.bolts) sprites.put(g, "bolt", b.x, b.y, 22, 44, paintBolt);
    for (const s of this.shots) {
      pool(g, s.x, s.y, 13, s.color, 0.5);
      g.strokeStyle = mix(s.color, "#ffffff", 0.5);
      g.lineWidth = 3;
      g.lineCap = "round";
      g.beginPath();
      for (let k = 0; k <= 4; k++) { const y = s.y - 9 + k * 4.5; const x = s.x + (((k + Math.floor(s.age * 14)) % 2) * 2 - 1) * 3.4; if (k) g.lineTo(x, y); else g.moveTo(x, y); }
      g.stroke();
    }
    if (this.gift) { pool(g, this.gift.x, this.gift.y, 24, INK.aqua, 0.5); chip(g, this.gift.x, this.gift.y, 11, INK.lagoon, now * 4); }
    if (this.lives > 0 || !this.over) this.drawTruck(g, sprites, now);
  }

  drawSign(g, sprites, s, now) {
    const type = SIGN_TYPES[s.type];
    const tilt = s.dive ? Math.sin(s.dive.t * 8) * 0.35 : (this.step2 ? 0.07 : -0.07) * (s.phase % 2 ? 1 : -1);
    const flicker = Math.sin(now * 23 + s.phase * 7) > 0.985 ? 0.45 : 1;
    sprites.put(g, `${type.id}${type.id === "suit" ? s.phase % 2 : ""}`, s.x, s.y, 54, 54, (b) => paintSign(b, type, s.phase % 2), { turn: tilt, alpha: flicker });
  }

  drawTruck(g, sprites, now) {
    if (this.shieldTime > 0 && Math.floor(now * 12) % 2) return;
    pool(g, this.x, PLAYER_Y - 18, 44, this.double > 0 ? INK.aqua : INK.gold, 0.4);
    sprites.put(g, this.double > 0 ? "truck2" : "truck", this.x, PLAYER_Y, 60, 60, (b) => paintTruck(b, this.double > 0));
  }
}

function paintSky(g) {
  g.fillStyle = vertical(g, 0, HEIGHT, [0, "#0e0a1f"], [0.5, "#2b1743"], [0.78, "#7a3450"], [0.9, "#c96a54"]);
  g.fillRect(0, 0, WIDTH, HEIGHT);
  for (let i = 0; i < 90; i++) disc(g, (i * 137.5) % WIDTH, (i * 61.8) % 360, i % 7 ? 0.7 : 1.3, rgba("#fff0cd", 0.25 + (i % 5) * 0.11));
  const skyline = (base, color, light, list) => list.forEach(([x, w, h, top]) => {
    g.fillStyle = color;
    if (top === "pyramid") poly(g, [[x, base], [x + w / 2, base - h], [x + w, base]], color);
    else if (top === "spire") { poly(g, [[x + w * 0.14, base], [x + w * 0.46, base - h * 0.74], [x + w * 0.485, base - h], [x + w * 0.515, base - h], [x + w * 0.54, base - h * 0.74], [x + w * 0.86, base]], color); poly(g, [[x + w * 0.3, base - h * 0.84], [x + w * 0.7, base - h * 0.84], [x + w * 0.6, base - h * 0.74], [x + w * 0.4, base - h * 0.74]], color); for (let i = 0; i < 5; i++) disc(g, x + w * (0.34 + i * 0.08), base - h * 0.815, 1.3, INK.gold); disc(g, x + w / 2, base - h, 2, INK.coral); }
    else if (top === "wheel") { g.strokeStyle = color; g.lineWidth = 5; disc(g, x + w / 2, base - h * 0.55, w / 2); g.stroke(); poly(g, [[x + w * 0.25, base], [x + w / 2, base - h * 0.55], [x + w * 0.75, base]], color); for (let i = 0; i < 16; i++) disc(g, x + w / 2 + Math.cos((i / 16) * TAU) * w / 2, base - h * 0.55 + Math.sin((i / 16) * TAU) * w / 2, 1.8, i % 2 ? INK.rose : INK.gold); }
    else {
      box(g, x, base - h, w, h, [top ?? 0, top ?? 0, 0, 0], color);
      g.fillStyle = light;
      for (let wy = base - h + 8; wy < base - 8; wy += 8) for (let wx = x + 5; wx < x + w - 5; wx += 7) if ((wx * 7 + wy * 3) % 5 < 2.4) g.fillRect(wx, wy, 3, 3.4);
    }
  });
  skyline(GROUND, "#3a1c46", rgba("#ffcf90", 0.28), [[-10, 60, 150, 6], [40, 70, 100], [104, 84, 190, "spire"], [178, 60, 128, 18], [236, 70, 90], [300, 96, 132, "wheel"], [388, 52, 170, 10], [432, 60, 110]]);
  skyline(GROUND, "#1c0f27", rgba("#ffd98a", 0.34), [[-20, 78, 70, 4], [62, 54, 92, 14], [110, 90, 62], [196, 104, 84, "pyramid"], [292, 60, 76, 8], [346, 66, 52], [404, 90, 88, 12]]);
  poly(g, [[246, GROUND - 82], [250, GROUND - 82], [330, 40], [170, 40]], vertical(g, 40, GROUND, "rgba(255, 240, 205, 0)", "rgba(255, 240, 205, 0.09)"));
  g.fillStyle = vertical(g, GROUND, HEIGHT, "#3a2636", "#150c1c");
  g.fillRect(0, GROUND, WIDTH, HEIGHT - GROUND);
  g.fillStyle = INK.brass;
  g.fillRect(0, GROUND, WIDTH, 2);
  for (let i = 0; i < 14; i++) { disc(g, 18 + i * 34.5, GROUND + 12, 2.4, i % 2 ? INK.coral : INK.gold); pool(g, 18 + i * 34.5, GROUND + 12, 13, i % 2 ? INK.coral : INK.gold, 0.4); }
  palm(g, 14, GROUND + 4, 0.9, { trunk: "#150b1c", leaf: "#150b1c" });
  palm(g, WIDTH - 16, GROUND + 4, 1.05, { trunk: "#150b1c", leaf: "#150b1c", sway: -0.6 });
}

function searchlight(g, x, y, angle) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  const light = g.createLinearGradient(0, 0, 0, -520);
  light.addColorStop(0, "rgba(255, 226, 170, 0.16)");
  light.addColorStop(1, "rgba(255, 226, 170, 0)");
  poly(g, [[-3, 0], [3, 0], [44, -520], [-44, -520]], light);
  g.restore();
}

function paintSign(g, type, odd) {
  const c = type.color;
  box(g, -16, -16, 32, 32, 9, "rgba(18, 9, 26, 0.72)");
  g.strokeStyle = rgba(c, 0.35);
  g.lineWidth = 1;
  g.stroke();
  g.beginPath();
  if (type.id === "cocktail") {
    g.moveTo(-10, -9); g.lineTo(10, -9); g.lineTo(0, 2); g.closePath(); g.moveTo(0, 2); g.lineTo(0, 11); g.moveTo(-6, 11); g.lineTo(6, 11);
    tube(g, c, 2.4);
    disc(g, 4, -6, 2.6, INK.win);
    return;
  }
  if (type.id === "star") {
    for (let i = 0; i <= 10; i++) { const r = i % 2 ? 5 : 12; const a = (i / 10) * TAU - Math.PI / 2; if (i) g.lineTo(Math.cos(a) * r, Math.sin(a) * r); else g.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    g.closePath();
  } else if (type.id === "suit") {
    suitPath(g, odd ? "diamond" : "heart", 23);
  } else if (type.id === "shoe") {
    g.arc(0, -1, 9.5, Math.PI * 0.72, Math.PI * 2.28);
    g.moveTo(-10, 10); g.lineTo(-5, 10); g.moveTo(10, 10); g.lineTo(5, 10);
  } else {
    g.roundRect(-10, -10, 20, 20, 4.5);
    tube(g, c, 2.4);
    for (const [x, y] of odd ? [[-5, -5], [5, 5], [0, 0]] : [[-5, -5], [5, 5], [-5, 5], [5, -5]]) disc(g, x, y, 2, "#fff6e2");
    return;
  }
  tube(g, c, 2.4);
}

function paintSaucer(g) {
  pool(g, 0, 6, 42, INK.rose, 0.4);
  g.fillStyle = vertical(g, -16, 0, "#ffe9f2", "#8a4a74");
  g.beginPath(); g.ellipse(0, -5, 15, 12, 0, Math.PI, TAU); g.fill();
  g.fillStyle = vertical(g, -8, 10, "#ffb0cf", "#a8285f");
  g.beginPath(); g.ellipse(0, 0, 32, 10, 0, 0, TAU); g.fill();
  g.strokeStyle = INK.gold;
  g.lineWidth = 1.6;
  g.stroke();
  for (let i = -3; i <= 3; i++) disc(g, i * 8.5, 2.5 - Math.abs(i) * 0.7, 2.2, i % 2 ? INK.gold : "#fff");
}

function paintBolt(g) {
  pool(g, 0, 0, 11, INK.gold, 0.9);
  box(g, -2, -16, 4, 30, 2, vertical(g, -16, 14, "#fffaf0", INK.gold));
}

function paintTruck(g, twin) {
  box(g, -22, 5, 44, 11, 4, vertical(g, 5, 16, "#e2ac4a", "#8a5a1c"));
  box(g, 8, -3, 14, 12, 4, vertical(g, -3, 9, "#ffe0a0", "#c08a34"));
  box(g, 12, 0, 8, 5, 2, "#bfe6ee");
  for (const x of [-14, 0, 14]) { disc(g, x, 17, 5, "#120a18"); disc(g, x, 17, 2, "#a07a4a"); }
  for (const x of twin ? [-10, 10] : [0]) {
    box(g, x - 7, -20, 14, 15, 6, vertical(g, -20, -5, "#5b4468", "#281736"));
    g.strokeStyle = twin ? INK.aqua : INK.gold;
    g.lineWidth = 1.6;
    g.stroke();
    g.fillStyle = "#fffaf0";
    g.beginPath(); g.ellipse(x, -20, 6, 2.6, 0, 0, TAU); g.fill();
    g.fillStyle = "#3a2448";
    g.fillRect(x - 2.5, -6, 5, 12);
  }
}

function drawShield(g, shield, x) {
  const left = x - (SHAPE[0].length * CELL) / 2;
  shield.forEach((row, r) => row.forEach((on, c) => {
    if (!on) return;
    g.fillStyle = r === 0 ? INK.gold : (r + c) % 2 ? "#c98f3a" : "#a86e26";
    g.fillRect(left + c * CELL, SHIELD_Y + r * CELL, CELL - 0.6, CELL - 0.6);
    if (r === 1 && c % 2) disc(g, left + c * CELL + 3.2, SHIELD_Y + r * CELL + 3.2, 1.8, "#fff6df");
  }));
}

export function createNeonInvaders(canvas, api, options) {
  return createRunner(canvas, api, (kit) => new InvadersGame(kit), options);
}
