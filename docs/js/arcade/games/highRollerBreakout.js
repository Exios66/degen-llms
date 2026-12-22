/**
 * High-Roller Breakout. A clay chip, a leather rail and a wall of playing-card
 * bricks. Eight walls, then round again faster; silver bricks take three hits,
 * brass ones never break, and some bricks drop something useful.
 */
import { secureRandom, secureRandomInt } from "../../secure-random.js";
import { createRunner, HEIGHT, WIDTH } from "../engine/runner.js";
import { INK, SUITS, TAU, box, chip, clamp, disc, mix, pool, suitPath, vertical, write } from "../engine/paint.js";

const WALL = 16;
const CEILING = 46;
const PADDLE_Y = 588;
const RADIUS = 8;
const COLS = 10;
const BRICK_W = (WIDTH - WALL * 2) / COLS;
const BRICK_H = 24;
const BRICK_TOP = 82;
const START_SPEED = 330;

/** h s d c = suits, S = silver, B = brass, o = spare chip inside, . = gap */
export const WALLS = [
  { name: "The Salon Wall", rows: ["hhhhhhhhhh", "ssssssssss", "dddddddddd", "cccccccccc", "hshshshshs"] },
  { name: "Diamond Cut", rows: ["....dd....", "...dddd...", "..dhhhhd..", ".dhhoohhd.", "..dhhhhd..", "...dddd...", "....dd...."] },
  { name: "Two Pair", rows: ["ss..hh..ss", "ss..hh..ss", "SS..SS..SS", "cc..dd..cc", "cc..dd..cc", "SS..SS..SS", "hh..ss..hh"] },
  { name: "The Pyramid", rows: ["....SS....", "...dddd...", "..dssssd..", ".dscoocsd.", "hhhhhhhhhh", "BB......BB"] },
  { name: "House Edge", rows: ["B.hhhhhh.B", "B.ssssss.B", "..dddddd..", "S.ccoocc.S", "..hhhhhh..", "SSSS..SSSS"] },
  { name: "Heart of the House", rows: [".hhh..hhh.", "hhhhhhhhhh", "hhhSooShhh", ".hhhSShhh.", "..hhhhhh..", "...hhhh...", "....hh...."] },
  { name: "Split Aces", rows: ["Ssss..hhhS", "SssS..ShhS", "Ssss..hhhS", "BB......BB", "cccc..dddd", "cooc..dood", "cccc..dddd"] },
  { name: "Chairman's Vault", rows: ["SSSSSSSSSS", "ShhhhssssS", "ShBooooBsS", "SdBddccBcS", "SdddddcccS", "SSSSSSSSSS"] },
];

const COLORS = { h: INK.coral, s: "#8a6bd8", d: INK.rose, c: INK.lagoon, S: "#c9ced8", B: INK.brass, o: INK.gold };
const SUIT = { h: "heart", s: "spade", d: "diamond", c: "club" };
const POINTS = { h: 40, s: 30, d: 30, c: 20, S: 60, o: 50 };

const GIFTS = {
  wide: { color: INK.lagoon, word: "Wide rail" },
  split: { color: INK.rose, word: "Three chips" },
  slow: { color: INK.aqua, word: "Slow play" },
  laser: { color: INK.coral, word: "Laser rail" },
  life: { color: INK.win, word: "Spare chip" },
};

/** Sideways speed leaving the rail. `hit` runs -0.5 to 0.5 across it. The middle never sends the chip straight up. */
export function paddleBounceVx(hit, incomingVx) {
  const vx = hit * 360;
  if (Math.abs(vx) >= 120) return vx;
  const side = Math.abs(hit) > 0.04 ? Math.sign(hit) : Math.sign(incomingVx) || 1;
  return side * 120;
}

export const wallSpeed = (level) => Math.min(560, START_SPEED + (level - 1) * 22);

class BreakoutGame {
  constructor({ fx, sound }) {
    this.fx = fx;
    this.sound = sound;
    this.touch = "drag";
    this.score = 0;
    this.lives = 3;
    this.level = 1;
    this.over = false;
    this.x = WIDTH / 2;
    this.tilt = 0;
    this.width = 88;
    this.wide = 0;
    this.laser = 0;
    this.slow = 0;
    this.reload = 0;
    this.gifts = [];
    this.bolts = [];
    this.build();
    this.serve();
  }

  build() {
    this.wall = WALLS[(this.level - 1) % WALLS.length];
    this.bricks = [];
    this.wall.rows.forEach((row, r) => [...row].forEach((kind, c) => {
      if (kind !== ".") this.bricks.push({ kind, x: WALL + c * BRICK_W, y: BRICK_TOP + r * BRICK_H, hits: kind === "S" ? 3 : 1, shine: 0, born: r * 0.05 + c * 0.02 });
    }));
    this.age = 0;
    this.speed = wallSpeed(this.level);
    this.combo = 0;
    this.dry = 0;
  }

  serve() {
    this.balls = [{ x: this.x, y: PADDLE_Y - RADIUS - 9, vx: 0, vy: 0, held: true, turn: 0, trail: [] }];
    this.lull = 0;
  }

  get standing() { return this.bricks.filter((b) => b.kind !== "B").length; }

  status() {
    return { score: this.score, level: this.level, lives: this.lives, note: this.balls.some((b) => b.held) ? "Press fire to launch" : this.wall.name };
  }

  result() { return { score: this.score, level: this.level, cleared: this.level > 1 }; }

  press(name) {
    if (name !== "fire" && name !== "up") return;
    for (const b of this.balls) {
      if (!b.held) continue;
      b.held = false;
      const lean = clamp(this.tilt * 0.4, -0.5, 0.5) || (secureRandom() - 0.5) * 0.7;
      this.aim(b, lean * this.speed);
      this.sound("paddle");
    }
  }

  /** Send a ball upward at full speed with the given sideways part. */
  aim(ball, vx) {
    const speed = this.pace;
    ball.vx = clamp(vx, -speed * 0.86, speed * 0.86);
    ball.vy = -Math.sqrt(speed * speed - ball.vx * ball.vx);
  }

  get pace() { return this.speed * (this.slow > 0 ? 0.68 : 1); }

  step(dt, input) {
    this.age += dt;
    if (!this.balls.some((b) => b.held)) this.dry += dt;
    if (this.lull > 0) {
      this.lull -= dt;
      if (this.lull <= 0) { this.level += 1; this.build(); this.serve(); }
    }
    this.movePaddle(dt, input);
    for (const key of ["wide", "laser", "slow"]) this[key] = Math.max(0, this[key] - dt);
    const goal = this.wide > 0 ? 132 : Math.max(66, 90 - this.level * 1.6);
    this.width += (goal - this.width) * Math.min(1, dt * 9);
    this.fireLaser(dt, input);
    for (const b of this.balls) this.moveBall(b, dt);
    this.balls = this.balls.filter((b) => b.y < HEIGHT + 20);
    for (const b of this.bricks) b.shine = Math.max(0, b.shine - dt * 4);
    this.dropGifts(dt);
    if (this.lull > 0) return;
    if (!this.standing) this.clearWall();
    else if (!this.balls.length) this.loseBall();
  }

  movePaddle(dt, input) {
    const steer = input.axis || (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const before = this.x;
    if (steer) { input.pointer = null; this.x += steer * 460 * dt; }
    else if (input.pointer != null) this.x += clamp(input.pointer - this.x, -1100 * dt, 1100 * dt);
    const half = this.width / 2;
    this.x = clamp(this.x, WALL + half, WIDTH - WALL - half);
    this.tilt += (clamp((this.x - before) / dt / 460, -1, 1) - this.tilt) * Math.min(1, dt * 14);
    for (const b of this.balls) if (b.held) { b.x = this.x; b.y = PADDLE_Y - RADIUS - 9; }
  }

  moveBall(b, dt) {
    if (b.held) return;
    const speed = Math.hypot(b.vx, b.vy) || 1;
    const scale = this.pace / speed;
    b.vx *= scale;
    b.vy *= scale;
    if (Math.abs(b.vy) < this.pace * 0.22) b.vy = Math.sign(b.vy || 1) * this.pace * 0.22;
    b.turn += b.vx * dt * 0.04;
    b.trail.push([b.x, b.y]);
    if (b.trail.length > 14) b.trail.shift();
    const parts = Math.ceil((this.pace * dt) / 4);
    for (let i = 0; i < parts; i++) {
      b.x += (b.vx * dt) / parts;
      if (b.x < WALL + RADIUS || b.x > WIDTH - WALL - RADIUS) {
        b.x = clamp(b.x, WALL + RADIUS, WIDTH - WALL - RADIUS);
        b.vx *= -1;
        this.unstick(b);
        this.sound("chip");
      } else if (this.strike(b)) { b.x -= (b.vx * dt) / parts; b.vx *= -1; }
      b.y += (b.vy * dt) / parts;
      if (b.y < CEILING + RADIUS) { b.y = CEILING + RADIUS; b.vy = Math.abs(b.vy); this.unstick(b); this.sound("chip"); }
      else if (this.strike(b)) { b.y -= (b.vy * dt) / parts; b.vy *= -1; }
      this.meetPaddle(b);
    }
  }

  /** A chip can settle into a loop between brass and rail; lean on it once nothing has broken for a while. */
  unstick(b) {
    if (this.dry > 8) b.vx += (secureRandom() - 0.5) * this.pace * 0.5;
  }

  meetPaddle(b) {
    if (b.vy <= 0 || b.y + RADIUS < PADDLE_Y - 7 || b.y > PADDLE_Y + 8) return;
    const hit = (b.x - this.x) / (this.width + RADIUS);
    if (Math.abs(hit) > 0.5) return;
    b.y = PADDLE_Y - 7 - RADIUS;
    this.aim(b, (paddleBounceVx(hit, b.vx) / 180) * this.pace * 0.72);
    this.speed = Math.min(620, this.speed + 1.6);
    this.combo = 0;
    this.fx.burst(b.x, PADDLE_Y - 8, INK.gold, { count: 5, speed: 90, life: 0.3, angle: -Math.PI / 2, spread: 1.6, size: 2 });
    this.sound("paddle");
  }

  /** Hit the brick the ball is touching, if any. */
  strike(b) {
    const brick = this.bricks.find((k) => b.x + RADIUS > k.x && b.x - RADIUS < k.x + BRICK_W && b.y + RADIUS > k.y && b.y - RADIUS < k.y + BRICK_H);
    if (!brick) return false;
    this.damage(brick);
    return true;
  }

  damage(k) {
    k.shine = 1;
    const x = k.x + BRICK_W / 2;
    const y = k.y + BRICK_H / 2;
    if (k.kind === "B") { this.sound("clink"); return; }
    k.hits -= 1;
    this.dry = 0;
    if (k.hits > 0) { this.sound("clink"); this.fx.burst(x, y, COLORS.S, { count: 5, speed: 90, size: 2 }); return; }
    this.combo += 1;
    const points = POINTS[k.kind] + Math.min(20, this.combo) * 5;
    this.score += points;
    this.bricks = this.bricks.filter((other) => other !== k);
    this.fx.burst(x, y, [COLORS[k.kind], INK.cream], { count: 14, speed: 170, size: 3 });
    if (this.combo > 3) this.fx.word(`x${this.combo}`, x, y, { size: 13 + Math.min(12, this.combo) });
    if (this.combo % 8 === 0) { this.fx.shake(4); this.fx.freeze(0.03); }
    this.sound("brick");
    if (k.kind === "o") this.splitFrom(x, y);
    else if (secureRandom() < 0.13 && this.gifts.length < 2) {
      const bag = ["wide", "wide", "split", "split", "slow", "laser", "laser"];
      this.gifts.push({ kind: secureRandom() < 0.05 ? "life" : bag[secureRandomInt(0, bag.length - 1)], x, y });
    }
  }

  splitFrom(x, y) {
    if (this.balls.length >= 6) return;
    const ball = { x, y: y + BRICK_H, vx: 0, vy: 0, held: false, turn: 0, trail: [] };
    this.aim(ball, (secureRandom() - 0.5) * this.pace);
    ball.vy = Math.abs(ball.vy);
    this.balls.push(ball);
    this.fx.word("Extra chip", x, y, { size: 15 });
  }

  fireLaser(dt, input) {
    this.reload -= dt;
    if (this.laser > 0 && input.fire && this.reload <= 0) {
      this.reload = 0.26;
      for (const side of [-1, 1]) this.bolts.push({ x: this.x + side * (this.width / 2 - 8), y: PADDLE_Y - 14 });
      this.sound("shoot");
    }
    for (const b of this.bolts) {
      b.y -= 640 * dt;
      const k = this.bricks.find((r) => b.x > r.x && b.x < r.x + BRICK_W && b.y > r.y && b.y < r.y + BRICK_H);
      if (k) { this.damage(k); b.y = -99; }
    }
    this.bolts = this.bolts.filter((b) => b.y > CEILING);
  }

  dropGifts(dt) {
    for (const gift of this.gifts) {
      gift.y += 120 * dt;
      if (Math.abs(gift.x - this.x) > this.width / 2 + 12 || Math.abs(gift.y - PADDLE_Y) > 14) continue;
      const { word, color } = GIFTS[gift.kind];
      gift.y = 9999;
      this.score += 25;
      this.fx.word(word, this.x, PADDLE_Y - 34, { color });
      this.fx.ring(this.x, PADDLE_Y, color, { size: 70 });
      this.sound("gift");
      if (gift.kind === "wide") this.wide = 14;
      if (gift.kind === "slow") this.slow = 9;
      if (gift.kind === "laser") this.laser = 9;
      if (gift.kind === "life") this.lives += 1;
      if (gift.kind === "split") {
        for (const from of [...this.balls].filter((b) => !b.held).slice(0, 2)) {
          for (const lean of [-0.45, 0.45]) {
            const twin = { ...from, trail: [] };
            this.aim(twin, from.vx + lean * this.pace);
            if (from.vy > 0) twin.vy *= -1;
            this.balls.push(twin);
          }
        }
      }
    }
    this.gifts = this.gifts.filter((gift) => gift.y < HEIGHT + 20);
  }

  clearWall() {
    this.score += 300 + this.level * 100;
    this.lull = 1.6;
    this.gifts = [];
    this.balls = [];
    this.fx.word(`${this.wall.name} cleared`, WIDTH / 2, 300, { size: 26, color: INK.cream });
    this.fx.confetti(WIDTH, HEIGHT);
    this.sound("level");
  }

  loseBall() {
    this.lives -= 1;
    this.wide = this.laser = this.slow = 0;
    this.gifts = [];
    this.fx.shake(8);
    this.fx.flash(INK.coral, 0.25);
    this.sound("crash");
    if (this.lives <= 0) { this.over = true; return; }
    this.speed = Math.max(wallSpeed(this.level), this.speed * 0.9);
    this.serve();
  }

  /** Attract mode: follow the ball that lands first and vary where it meets the rail. */
  pilot(input) {
    if (this.balls.some((b) => b.held)) this.press("fire");
    const next = this.balls.filter((b) => b.vy > 0).sort((a, b) => b.y - a.y)[0];
    let goal = this.gifts[0]?.x ?? this.x;
    if (next && (next.y > 260 || !this.gifts.length)) {
      const time = (PADDLE_Y - next.y) / next.vy;
      const lane = WIDTH - 2 * (WALL + RADIUS);
      const raw = next.x + next.vx * time - WALL - RADIUS;
      const folded = Math.abs((((raw % (2 * lane)) + 2 * lane) % (2 * lane)) - lane);
      goal = WALL + RADIUS + lane - folded + Math.sin(Math.floor(this.age / 2.3) * 2.1 + this.level) * this.width * 0.34;
    }
    input.pointer = goal;
    input.fire = this.laser > 0;
  }

  draw(g, sprites, now) {
    sprites.layer(g, "salon", WIDTH, HEIGHT, paintSalon);
    write(g, this.wall.name, WIDTH / 2, 26, { size: 15, color: INK.brass, weight: 600 });
    for (const k of this.bricks) this.drawBrick(g, sprites, k);
    for (const b of this.bolts) { pool(g, b.x, b.y, 10, INK.coral, 0.7); box(g, b.x - 1.6, b.y - 9, 3.2, 18, 1.6, "#fff0e4"); }
    for (const gift of this.gifts) sprites.put(g, `gift-${gift.kind}`, gift.x, gift.y, 48, 48, (b) => paintGift(b, gift.kind), { turn: Math.sin(now * 4 + gift.x) * 0.2 });
    for (const b of this.balls) this.drawBall(g, sprites, b);
    if (!this.over) this.drawPaddle(g, now);
  }

  drawBrick(g, sprites, k) {
    const t = clamp((this.age - k.born) / 0.28, 0, 1);
    if (t <= 0) return;
    const cracked = k.kind === "S" ? 3 - k.hits : 0;
    sprites.put(g, `${k.kind}${cracked}`, k.x + BRICK_W / 2, k.y + BRICK_H / 2 - (1 - t) * 30, BRICK_W + 4, BRICK_H + 6, (b) => paintBrick(b, k.kind, cracked), { alpha: t });
    if (k.shine > 0) { g.globalAlpha = k.shine * 0.6; box(g, k.x + 1.5, k.y + 1.5, BRICK_W - 3, BRICK_H - 3, 4, "#ffffff"); g.globalAlpha = 1; }
  }

  drawBall(g, sprites, b) {
    b.trail.forEach(([x, y], i) => disc(g, x, y, RADIUS * (i / b.trail.length) * 0.85, `rgba(255, 190, 110, ${(i / b.trail.length) * 0.2})`));
    pool(g, b.x, b.y, 24, INK.gold, 0.35);
    sprites.put(g, "ball", b.x, b.y, 24, 24, (s) => chip(s, 0, 0, RADIUS + 0.6, "#b3263e"), { turn: b.turn });
  }

  drawPaddle(g, now) {
    const w = this.width;
    g.save();
    g.translate(this.x, PADDLE_Y);
    g.rotate(this.tilt * 0.05);
    pool(g, 0, 4, w * 0.6, this.laser > 0 ? INK.coral : INK.brass, 0.28);
    box(g, -w / 2, -7, w, 15, 7.5, vertical(g, -7, 8, "#ffe5ac", "#d29a3c", "#7a4a18"));
    box(g, -w / 2 + 5, -4.5, w - 10, 9, 4.5, vertical(g, -5, 5, "#8d2540", "#4f1022"));
    g.fillStyle = "rgba(255, 217, 138, 0.75)";
    for (let x = -w / 2 + 14; x < w / 2 - 10; x += 12) g.fillRect(x, -0.6, 5, 1.2);
    if (this.laser > 0) for (const side of [-1, 1]) disc(g, side * (w / 2 - 8), -6, 4 + Math.sin(now * 20) * 0.7, INK.coral);
    g.restore();
  }
}

function paintSalon(g) {
  g.fillStyle = "#1a0d1c";
  g.fillRect(0, 0, WIDTH, HEIGHT);
  g.fillStyle = vertical(g, CEILING, HEIGHT, "#0a3a39", "#0c4a45", "#07302f");
  g.fillRect(WALL, CEILING, WIDTH - WALL * 2, HEIGHT - CEILING);
  g.save();
  g.beginPath(); g.rect(WALL, CEILING, WIDTH - WALL * 2, HEIGHT - CEILING); g.clip();
  for (let y = 0; y < 12; y++) {
    for (let x = 0; x < 9; x++) {
      g.save();
      g.translate(x * 60 + (y % 2) * 30, CEILING + 24 + y * 52);
      suitPath(g, SUITS[(x + y) % 4], 17);
      g.fillStyle = "rgba(255, 233, 196, 0.035)";
      g.fill();
      g.restore();
    }
  }
  pool(g, WIDTH / 2, 180, 330, "#2f9c86", 0.32);
  g.strokeStyle = "rgba(255, 217, 138, 0.22)";
  g.lineWidth = 2;
  g.beginPath(); g.arc(WIDTH / 2, HEIGHT + 210, 340, Math.PI, TAU); g.stroke();
  g.beginPath(); g.arc(WIDTH / 2, HEIGHT + 210, 350, Math.PI, TAU); g.lineWidth = 0.8; g.stroke();
  write(g, "Dealer must stand on 17 and duck", WIDTH / 2, 470, { size: 13, color: "rgba(255, 217, 138, 0.28)", weight: 500 });
  g.restore();
  for (const x of [0, WIDTH - WALL]) {
    const wood = g.createLinearGradient(x, 0, x + WALL, 0);
    wood.addColorStop(0, "#6b3a1c"); wood.addColorStop(0.5, "#9c5c2c"); wood.addColorStop(1, "#4a240f");
    g.fillStyle = wood;
    g.fillRect(x, CEILING - 10, WALL, HEIGHT);
  }
  box(g, 0, CEILING - 12, WIDTH, 13, 3, vertical(g, CEILING - 12, CEILING, "#ffdf9c", "#c08a34", "#6e4416"));
  for (let i = 0; i < 25; i++) { const x = 10 + i * 19.2; disc(g, x, CEILING - 5.5, 2.4, i % 2 ? "#fff6df" : "#ffb45c"); }
}

function paintBrick(g, kind, cracked) {
  const w = BRICK_W - 3;
  const h = BRICK_H - 3;
  const color = COLORS[kind];
  box(g, -w / 2, -h / 2 + 2, w, h, 4, "rgba(0, 0, 0, 0.4)");
  if (SUIT[kind]) {
    box(g, -w / 2, -h / 2, w, h, 4, vertical(g, -h / 2, h / 2, mix(color, "#ffffff", 0.38), color, mix(color, "#000000", 0.32)));
    box(g, -w / 2 + 3, -h / 2 + 3, w - 6, h - 6, 2.5, vertical(g, -h / 2, h / 2, "#fffaf0", "#f3e4c8"));
    suitPath(g, SUIT[kind], 12);
    g.fillStyle = kind === "s" || kind === "c" ? "#2a1a36" : "#c8203a";
    g.fill();
    for (const side of [-1, 1]) { g.save(); g.translate(side * (w / 2 - 8), 0); suitPath(g, SUIT[kind], 5.5); g.fill(); g.restore(); }
    return;
  }
  box(g, -w / 2, -h / 2, w, h, 4, vertical(g, -h / 2, h / 2, "#ffffff", color, mix(color, "#000000", 0.45)));
  if (kind === "o") { chip(g, 0, 0, 8, "#1f7a4c"); return; }
  g.strokeStyle = mix(color, "#000000", 0.35);
  g.lineWidth = 1.2;
  box(g, -w / 2 + 3.5, -h / 2 + 3.5, w - 7, h - 7, 2.5);
  g.stroke();
  if (kind === "B") { for (const x of [-w / 2 + 7, w / 2 - 7]) disc(g, x, 0, 1.8, "#6e4416"); return; }
  if (cracked) {
    g.strokeStyle = "rgba(40, 30, 60, 0.75)";
    g.lineWidth = 1.3;
    g.beginPath(); g.moveTo(-9, -h / 2); g.lineTo(-3, -2); g.lineTo(-8, 4); g.lineTo(-2, h / 2);
    if (cracked > 1) { g.moveTo(-3, -2); g.lineTo(7, 1); g.lineTo(12, -h / 2); g.moveTo(7, 1); g.lineTo(11, h / 2); }
    g.stroke();
  }
}

function paintGift(g, kind) {
  const { color } = GIFTS[kind];
  pool(g, 0, 0, 23, color, 0.55);
  box(g, -15, -10, 30, 20, 10, vertical(g, -10, 10, mix(color, "#ffffff", 0.45), mix(color, "#000000", 0.25)));
  g.strokeStyle = "#fff6df";
  g.lineWidth = 1.4;
  g.stroke();
  g.strokeStyle = "#1a0d1c";
  g.fillStyle = "#1a0d1c";
  g.lineWidth = 2.2;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.beginPath();
  if (kind === "wide") { g.moveTo(-8, 0); g.lineTo(8, 0); g.moveTo(-5, -3); g.lineTo(-8, 0); g.lineTo(-5, 3); g.moveTo(5, -3); g.lineTo(8, 0); g.lineTo(5, 3); g.stroke(); }
  else if (kind === "split") for (const [x, y] of [[-6, 2], [0, -3], [6, 2]]) disc(g, x, y, 2.8, "#1a0d1c");
  else if (kind === "slow") { g.arc(0, 0, 6, 0, TAU); g.moveTo(0, -3); g.lineTo(0, 0); g.lineTo(3, 1.5); g.stroke(); }
  else if (kind === "laser") { g.moveTo(-5, 6); g.lineTo(-5, -5); g.moveTo(5, 6); g.lineTo(5, -5); g.stroke(); }
  else { suitPath(g, "heart", 12); g.fill(); }
}

export function createHighRollerBreakout(canvas, api, options) {
  return createRunner(canvas, api, (kit) => new BreakoutGame(kit), options);
}
