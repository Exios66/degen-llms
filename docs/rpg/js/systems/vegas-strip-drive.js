/**
 * Strip Drive: one fare, five landmarks, the whole boulevard at blue hour.
 * The road is a list of four-metre slices seen in true perspective, so what a
 * car looks as wide as is exactly as wide as it is when you meet it.
 *
 * The clock is what makes the throttle matter: flat out beats it easily, but
 * the bends push a fast car wide and the traffic does not move over.
 */
import { secureRandom, secureRandomInt } from "../../../js/secure-random.js";
import { engineHum } from "../../../js/arcade/engine/audio.js";
import { INK, box, clamp, disc, lerp, poly, rgba, vertical, write } from "../../../js/arcade/engine/paint.js";
import { createRunner } from "../../../js/arcade/engine/runner.js";
import { PLAYER_CAR, SPRITES, STAGES, TRAFFIC, paintConvertible, paintSky, paintTraffic } from "./drive-art.js";

/** What a fare is worth, in chips. Nothing pays more than the cap. */
export const FARE = { stage: 4, chip: 1, close: 1, cap: 30, perDay: 3 };
/** The dent that ends the drive. She still pays for the landmarks you reached, but keeps the tips. */
export const DENTS = 5;

const SLICE = 4;
const STAGE_SLICES = 236;
const VIEW = 104;
const HALF_ROAD = 10;
const TOP_SPEED = 84;
const START_TIME = 22;
/** Lane centres as a share of half the road, with the speed traffic keeps in each. */
const LANES = [[-0.76, 25], [-0.26, 34], [0.26, 38], [0.76, 28]];
const LANDMARK_AT = 34;

export const stageSeconds = (stage) => 16.5 - stage * 0.7;

/** Curve, hill, slices. The same boulevard every night. */
const PLAN = [
  [0, 0, 40], [0.022, 0, 44], [0, 9, 40], [-0.034, -4, 56], [0, -5, 56],
  [0.045, 5, 60], [0, 0, 34], [-0.045, 8, 62], [0.03, -8, 48], [0, -5, 32],
  [0.05, 0, 60], [-0.05, 10, 64], [0, -10, 44], [0.038, 4, 68],
  [-0.058, 0, 66], [0, 12, 40], [0.058, -8, 70], [-0.035, -4, 60],
  [0.062, 6, 60], [-0.062, 0, 64], [0.04, -6, 60], [0, 0, 52],
];

const ease = (t) => t * t * (3 - 2 * t);

function layRoad() {
  const slices = [];
  let y = 0;
  for (const [curve, hill, n] of PLAN) {
    const from = y;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      y = from + hill * ease(t);
      slices.push({ curve: curve * ease(Math.min(1, Math.min(t, 1 - t) * 3.4)), y, sprites: [] });
    }
    y = from + hill;
  }
  while (slices.length < STAGES.length * STAGE_SLICES + VIEW + 40) slices.push({ curve: 0, y, sprites: [] });
  dress(slices);
  return slices;
}

/** Roadside: lamps and palms in step, hotels behind them, signs between, one landmark a stage. */
function dress(slices) {
  const add = (i, name, x) => slices[i]?.sprites.push({ name, x });
  const end = slices.length;
  add(26, "welcome", 14.5);
  for (let i = 8; i < end; i += 12) { add(i, "lamp", -13); add(i, "lamp", 13); }
  for (let i = 4; i < end; i += 8) { add(i, "palm", i % 16 === 4 ? 15 : -15); if (i % 24 === 4) add(i + 3, "palm", i % 16 === 4 ? -16 : 16); }
  for (let i = 18, n = 0; i < end; i += 27, n++) add(i, `sign${n % 4}`, n % 2 ? 18 : -18);
  for (let i = 10, n = 0; i < end; i += 9, n++) {
    const stage = Math.floor(i / STAGE_SLICES);
    const from = STAGE_SLICES * (stage + 1) - LANDMARK_AT;
    const side = n % 2 ? 1 : -1;
    if (side === (stage % 2 ? 1 : -1) && i > from - 34) continue;
    add(i, `hotel${(n * 7 + stage) % 3}`, side * (31 + ((n * 5) % 3) * 4));
  }
  STAGES.forEach((stage, s) => add(STAGE_SLICES * (s + 1) - LANDMARK_AT + 8, stage.art, (s % 2 ? 1 : -1) * (SPRITES[stage.art].m[0] / 2 + 17)));
  add(STAGE_SLICES * 2 + 90, "volcano", 40);
}

export class StripDrive {
  constructor({ fx, sound, width, height }) {
    this.fx = fx;
    this.sound = sound;
    this.w = width;
    this.h = height;
    this.focal = width > height ? width * 0.55 : width * 0.84;
    this.horizon = height * (width > height ? 0.4 : 0.36);
    const roadAtCar = width > height ? width * 0.6 : width * 0.76;
    this.carZ = (HALF_ROAD * this.focal) / roadAtCar;
    this.eye = (height * (width > height ? 0.47 : 0.45) * this.carZ) / this.focal;
    this.pads = { a: "up", rt: "up", y: "up", x: "down", lt: "down", left: "left", right: "right", up: "up", down: "down" };
    this.road = layRoad();
    this.finish = STAGES.length * STAGE_SLICES * SLICE;
    this.z = 0;
    this.x = 0.26;
    this.speed = 0;
    this.lean = 0;
    this.time = START_TIME;
    this.stage = 0;
    this.dents = 0;
    this.safe = 0;
    this.chips = 0;
    this.close = 0;
    this.streak = 0;
    this.points = 0;
    this.skyX = 0;
    this.over = false;
    this.arrived = false;
    this.roll = 0;
    this.curb = 0;
    this.layTraffic();
  }

  layTraffic() {
    this.cars = [];
    this.pickups = [];
    const kinds = ["taxi", "taxi", "sedan", "sedan", "coupe", "suv", "limo", "bus"];
    LANES.forEach(([x, speed], lane) => {
      let z = 190 + secureRandom() * 140;
      while (z < this.finish * 1.05) {
        const deep = clamp(z / this.finish, 0, 1);
        this.cars.push({ x, z, speed, lane, kind: kinds[secureRandomInt(0, kinds.length - 1)], passed: false });
        z += lerp(270, 118, deep) * (0.75 + secureRandom() * 0.7);
      }
    });
    for (let z = 260; z < this.finish - 60; z += 74 + secureRandom() * 60) {
      const x = -0.76 + secureRandom() * 1.52;
      for (let i = 0; i < 3; i++) this.pickups.push({ x, z: z + i * 13 });
    }
  }

  get fare() {
    if (!this.stage) return 0;
    const tips = this.dents >= DENTS ? 0 : Math.floor(this.chips / 4) * FARE.chip + Math.floor(this.close / 3) * FARE.close;
    return Math.min(FARE.cap, this.stage * FARE.stage + tips);
  }

  get score() { return Math.floor(this.z / 2) + this.points; }

  status() {
    return {
      score: this.score, level: this.stage + 1, lives: DENTS - this.dents, note: STAGES[Math.min(this.stage, STAGES.length - 1)].name,
      time: Math.ceil(this.time), fare: this.fare, speed: Math.round((this.speed * 1.35) / 5) * 5, gauge: clamp(this.time / START_TIME, 0, 1),
    };
  }

  result() {
    return { score: this.score, level: Math.min(STAGES.length, this.stage + 1), cleared: this.arrived, fare: this.fare, detail: { stages: this.stage, chips: this.chips, close: this.close, dents: this.dents, wrecked: this.dents >= DENTS } };
  }

  begin() { this.quiet(); this.hum = engineHum(); }

  /** Switch the engine off: it would hold its last note for as long as nobody did. */
  quiet() { this.hum?.stop(); this.hum = null; }

  /** The drive is done, and the car with it. */
  end() { this.over = true; this.quiet(); }

  suspend(paused) { if (paused) this.quiet(); else this.begin(); }

  dispose() { this.quiet(); }

  slice(z) { return this.road[clamp(Math.floor(z / SLICE), 0, this.road.length - 1)]; }

  heightAt(z) {
    const i = clamp(Math.floor(z / SLICE), 0, this.road.length - 2);
    return lerp(this.road[i].y, this.road[i + 1].y, clamp(z / SLICE - i, 0, 1));
  }

  step(dt, input) {
    const gas = input.up || input.fire;
    const brake = input.down;
    const off = Math.abs(this.x) > 1;
    const top = off ? TOP_SPEED * 0.42 : TOP_SPEED;
    if (brake) this.speed -= 74 * dt;
    else if (gas && this.speed < top) this.speed += 34 * (1.12 - this.speed / TOP_SPEED) * dt;
    else this.speed -= (gas ? 60 : 11) * dt;
    if (this.speed > top) this.speed -= 60 * dt;
    this.speed = clamp(this.speed, 0, TOP_SPEED);
    this.braking = brake;

    const steer = input.axis || (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const pace = this.speed / TOP_SPEED;
    this.lean += (steer - this.lean) * Math.min(1, dt * 9);
    this.x += this.lean * dt * 1.55 * Math.min(1, pace * 2.2);
    const bend = this.slice(this.z + this.carZ).curve;
    this.x -= bend * pace * pace * dt * 17;
    this.x = clamp(this.x, -1.22, 1.22);
    this.skyX += bend * this.speed * dt * 4.4;
    this.z += this.speed * dt;
    this.roll += this.speed * dt;
    this.safe = Math.max(0, this.safe - dt);
    this.hum?.set(pace);

    this.curb -= dt;
    if (off && this.speed > 12 && this.curb <= 0) { this.curb = 0.16; this.fx.shake(2.4); this.sound("bump"); }

    for (const car of this.cars) {
      car.z += car.speed * dt;
      this.meet(car);
    }
    this.collect();
    this.tickClock(dt);
  }

  tickClock(dt) {
    const before = Math.ceil(this.time);
    this.time = Math.max(0, this.time - dt);
    if (Math.ceil(this.time) !== before && this.time < 5 && this.time > 0) this.sound("tick");
    if (this.z + this.carZ >= (this.stage + 1) * STAGE_SLICES * SLICE) {
      this.points += 500 + Math.round(this.time * 40);
      this.stage += 1;
      this.fx.flash(STAGES[this.stage - 1].glow, 0.3);
      if (this.stage >= STAGES.length) {
        this.arrived = true;
        this.end();
        this.sound("level");
        return;
      }
      const more = stageSeconds(this.stage);
      this.time += more;
      this.fx.word(`${STAGES[this.stage - 1].name}, ${more.toFixed(0)} more seconds`, this.w / 2, this.h * 0.24, { size: 24, color: INK.cream });
      this.sound("gift");
    }
    if (this.time <= 0) { this.end(); this.sound("over"); }
  }

  /** Bumpers meet when the cars overlap side to side and nose to tail. Sides touch where they look like they touch. */
  meet(car) {
    const ahead = car.z - (this.z + this.carZ);
    if (ahead > 3.4 || ahead < -6) return;
    const apart = Math.abs(car.x - this.x) * HALF_ROAD;
    const touch = (TRAFFIC[car.kind].m[0] + PLAYER_CAR.m[0]) / 2 - 0.45;
    if (apart < touch && ahead > -2 && !car.passed) {
      if (this.safe <= 0) this.crash(car);
      return;
    }
    if (ahead < -1 && !car.passed) {
      car.passed = true;
      if (this.safe > 0 || this.speed < car.speed + 18 || apart > touch + 1.5) return;
      this.close += 1;
      this.streak += 1;
      this.points += 100 * this.streak;
      this.fx.word(this.streak > 1 ? `Close shave x${this.streak}` : "Close shave", this.w / 2 + Math.sign(car.x - this.x) * 90, this.h * 0.62, { color: INK.aqua, size: 18 });
      this.sound("whoosh");
    }
  }

  crash(car) {
    this.dents += 1;
    this.streak = 0;
    this.safe = 1.7;
    this.speed = car.speed * 0.45;
    this.x = clamp(this.x + (Math.sign(this.x - car.x) || 1) * 0.16, -1, 1);
    this.fx.shake(15);
    this.fx.freeze(0.09);
    this.fx.flash(INK.coral, 0.4);
    this.fx.burst(this.w / 2, this.h * 0.76, [INK.gold, INK.cream, "#ff9a5c"], { count: 32, speed: 360, life: 0.7 });
    this.sound("crash");
    if (this.dents >= DENTS) { this.end(); return; }
    this.fx.word(this.dents === DENTS - 1 ? "One more and she gets out" : `Dent ${this.dents} of ${DENTS}`, this.w / 2, this.h * 0.3, { size: 22, color: INK.cream });
  }

  collect() {
    const front = this.z + this.carZ;
    this.pickups = this.pickups.filter((p) => {
      if (p.z > front + 2) return true;
      if (p.z > front - 4 && Math.abs(p.x - this.x) * HALF_ROAD < 2.7) {
        this.chips += 1;
        this.points += 50;
        this.fx.burst(this.w / 2, this.h * 0.7, INK.gold, { count: 8, speed: 170, life: 0.4 });
        this.sound("clink");
        return false;
      }
      return p.z > front - 4;
    });
  }

  /** Attract mode: pick the lane with the most room and ease off in the bends. */
  pilot(input) {
    const front = this.z + this.carZ;
    const room = (x) => Math.min(170, ...this.cars.filter((c) => c.z > front - 5 && Math.abs(c.x - x) < 0.42).map((c) => (this.speed <= c.speed ? 170 : ((c.z - front) / (this.speed - c.speed)) * 34)));
    const best = LANES.map(([x]) => ({ x, value: room(x) - Math.abs(x - this.x) * 34 })).sort((a, b) => b.value - a.value)[0];
    const hold = this.slice(front + 14).curve * 5;
    const off = best.x + hold - this.x;
    input.right = off > 0.05;
    input.left = off < -0.05;
    input.up = room(this.x) > 30;
    input.down = room(this.x) < 20 && this.speed > 36;
  }

  draw(g, sprites, now) {
    const { w, h, horizon, focal } = this;
    const from = Math.floor(this.z / SLICE);
    const eyeY = this.heightAt(this.z + this.carZ) + this.eye;
    const eyeX = this.x * HALF_ROAD;
    const slope = (this.heightAt(this.z + 60) - this.heightAt(this.z)) * 1.1;
    const line = horizon + clamp(slope, -14, 14);
    const slide = clamp(this.skyX * 0.6, -w * 0.25, w * 0.25);
    sprites.put(g, "sky", w / 2 - slide, line / 2 + 2, w * 1.5, horizon + 24, (b) => { b.translate(-w * 0.75, -(horizon + 24) / 2); paintSky(b, w, horizon + 20); });
    g.fillStyle = "#1c0f26";
    g.fillRect(0, line + 8, w, h - line);

    const inside = this.z / SLICE - from;
    const seen = [];
    let x = 0;
    let dx = -this.road[from].curve * inside;
    let floor = h;
    const place = (z, y, side) => ({ s: focal / z, x: w / 2 + ((side - eyeX) * focal) / z, y: horizon - ((y - eyeY) * focal) / z });
    for (let n = 0; n < VIEW; n++) {
      const seg = this.road[from + n];
      const next = this.road[from + n + 1];
      if (!next) break;
      const z0 = Math.max(1.6, n * SLICE - inside * SLICE);
      const z1 = (n + 1) * SLICE - inside * SLICE;
      const a = place(z0, n ? seg.y : this.heightAt(this.z + 1.6), x);
      x += dx * SLICE;
      dx += seg.curve;
      const b = place(z1, next.y, x);
      seen.push({ n, seg, a, b, clip: floor, z0, z1 });
      if (b.y >= floor || a.y <= b.y) continue;
      this.drawSlice(g, from + n, a, b, n);
      floor = Math.min(floor, b.y);
    }
    const { glow } = STAGES[Math.min(this.stage, STAGES.length - 1)];
    g.fillStyle = vertical(g, line - 26, line + h * 0.3, [0, rgba(glow, 0)], [0.14, rgba(glow, 0.3)], [1, rgba(glow, 0)]);
    g.fillRect(0, line - 26, w, h * 0.3 + 26);

    const moving = new Map();
    const file = (z, item) => { const i = Math.floor(z / SLICE) - from; if (i >= 0 && i < VIEW) moving.set(i, [...(moving.get(i) ?? []), { ...item, at: z }]); };
    for (const car of this.cars) file(car.z, { car });
    for (const p of this.pickups) file(p.z, { chip: p });
    const mine = Math.floor((this.z + this.carZ) / SLICE) - from;
    for (let i = seen.length - 1; i >= 0; i--) {
      const s = seen[i];
      const fade = clamp((VIEW - i) / 16, 0, 1);
      const gate = (from + i) % STAGE_SLICES === 0 && from + i > 0 && (from + i) / STAGE_SLICES <= STAGES.length;
      if (gate) this.drawGate(g, s, (from + i) / STAGE_SLICES - 1, fade);
      for (const { name, x: side } of s.seg.sprites) this.stand(g, sprites, s, name, side, s.a, fade, side > 0 && name === "lamp");
      for (const item of (moving.get(i) ?? []).sort((p, q) => q.at - p.at)) {
        const t = clamp((item.at / SLICE) % 1, 0, 1);
        const p = { s: focal / Math.max(1.8, item.at - this.z), x: 0, y: 0 };
        p.x = lerp(s.a.x, s.b.x, t);
        p.y = lerp(s.a.y, s.b.y, t);
        if (item.chip) this.stand(g, sprites, s, "chip", item.chip.x * HALF_ROAD, { ...p, y: p.y - p.s * (0.5 + Math.sin(now * 5 + item.at) * 0.16) }, fade);
        else this.drawCar(g, sprites, s, item.car, p, fade);
      }
      if (i === mine) this.drawPlayer(g, sprites, now);
    }
    this.drawSpeed(g, now);
  }

  drawSlice(g, index, a, b, n) {
    const { w } = this;
    const band = Math.floor(index / 3) % 2;
    // Each layer laps a little further over the nearer slice than the one below it, or the pavement shows through the joins.
    const strip = (from, to, color, lap = 2) => poly(g, [[a.x + from * a.s, a.y + lap], [a.x + to * a.s, a.y + lap], [b.x + to * b.s, b.y], [b.x + from * b.s, b.y]], color);
    g.fillStyle = band ? "#24142f" : "#20112a";
    g.fillRect(0, b.y, w, a.y - b.y + 1);
    strip(-16.5, 16.5, band ? "#4a3350" : "#432d49", 0.5);
    strip(-HALF_ROAD - 0.9, HALF_ROAD + 0.9, band ? "#f2dcb4" : "#c8304a", 1.2);
    strip(-HALF_ROAD, HALF_ROAD, band ? "#2b2036" : "#271c32");
    // Wet asphalt: the lamps and tail lights smear down the lanes.
    const lamp = index % 12;
    if (lamp < 7) { const wet = 0.13 * (1 - lamp / 7); strip(-9.4, -4.6, `rgba(255, 205, 140, ${wet})`, 0); strip(4.6, 9.4, `rgba(255, 205, 140, ${wet})`, 0); }
    if (n < 70) {
      if (Math.floor(index / 2) % 3 === 0) for (const x of [-5, 5]) strip(x - 0.13, x + 0.13, "rgba(255, 244, 220, 0.8)");
      strip(-0.34, -0.14, "rgba(255, 200, 90, 0.85)"); strip(0.14, 0.34, "rgba(255, 200, 90, 0.85)");
    }
  }

  /** Draw a roadside sprite with its feet on the ground, cut off by any hill in front. */
  stand(g, sprites, s, name, side, at, fade, flip = false) {
    const { m: [wide], px: [pw, ph], paint } = SPRITES[name];
    const k = (wide * at.s) / pw;
    const x = at.x + side * at.s;
    if (k > 3.4 || x + pw * k < 0 || x - pw * k > this.w) return;
    this.blit(g, s, at.y, () => sprites.put(g, name, x, at.y - (ph * k) / 2, pw, ph, paint, { sx: flip ? -k : k, sy: k, alpha: fade }));
  }

  blit(g, s, y, paint) {
    if (y <= s.clip + 1) { paint(); return; }
    g.save();
    g.beginPath();
    g.rect(0, 0, this.w, s.clip);
    g.clip();
    paint();
    g.restore();
  }

  drawCar(g, sprites, s, car, at, fade) {
    const { m: [wide], px: [pw, ph] } = TRAFFIC[car.kind];
    const k = (wide * at.s) / pw;
    if (k > 3) return;
    this.blit(g, s, at.y, () => {
      const x = at.x + car.x * HALF_ROAD * at.s;
      sprites.put(g, car.kind, x, at.y - (ph * k) / 2 + 6 * k, pw, ph, (b) => paintTraffic(b, car.kind), { sx: k, sy: k, alpha: fade });
      g.globalAlpha = 0.22 * fade;
      for (const side of [-1, 1]) { g.fillStyle = "#ff3a34"; g.fillRect(x + side * wide * 0.36 * at.s - 5 * k * 2, at.y, 20 * k, 70 * k); }
      g.globalAlpha = 1;
    });
  }

  drawGate(g, s, index, fade) {
    const stage = STAGES[index];
    const { a } = s;
    const top = a.y - 13 * a.s;
    const half = 13.4 * a.s;
    g.globalAlpha = fade;
    for (const side of [-1, 1]) box(g, a.x + side * half - 0.35 * a.s, top, 0.7 * a.s, a.y - top, 0, "#5a4668");
    box(g, a.x - half - 0.4 * a.s, top, half * 2 + 0.8 * a.s, 3 * a.s, 0.4 * a.s, "#1d0f2a");
    g.strokeStyle = stage.glow;
    g.lineWidth = Math.max(1, 0.22 * a.s);
    g.stroke();
    if (a.s > 1.6) write(g, stage.name, a.x, top + 1.55 * a.s, { size: 1.9 * a.s, color: "#fff6e6", weight: 800 });
    for (let i = 0; i <= 16; i++) disc(g, a.x - half + (i / 16) * half * 2, top + 3.3 * a.s, 0.2 * a.s, i % 2 ? "#fff6df" : stage.glow);
    g.globalAlpha = 1;
  }

  drawPlayer(g, sprites, now) {
    if (this.safe > 0 && !this.fx.calm && Math.floor(now * 12) % 2) return;
    const [pw, ph] = PLAYER_CAR.px;
    const k = (PLAYER_CAR.m[0] * this.focal) / this.carZ / pw;
    const lean = Math.round(this.lean * 1.4);
    const bump = this.fx.calm ? 0 : Math.sin(this.roll * 0.9) * (this.speed / TOP_SPEED) * 1.4;
    const y = this.horizon + (this.eye * this.focal) / this.carZ;
    if (this.speed > 8) for (const side of [-1, 1]) poly(g, [[this.w / 2 + side * 70 * k, y], [this.w / 2 + side * 104 * k, y], [this.w / 2 + side * 120 * k, this.h], [this.w / 2 + side * 62 * k, this.h]], vertical(g, y, this.h, "rgba(255, 58, 52, 0.26)", "rgba(255, 58, 52, 0)"));
    sprites.put(g, `me${lean}${this.braking ? "b" : ""}`, this.w / 2, y - (ph * k) / 2 + 8 * k + bump, pw, ph, (b) => paintConvertible(b, lean, this.braking), { sx: k, sy: k });
  }

  drawSpeed(g, now) {
    const pace = this.speed / TOP_SPEED;
    if (pace < 0.8 || this.fx.calm) return;
    g.strokeStyle = `rgba(255, 246, 230, ${(pace - 0.8) * 0.9})`;
    g.lineWidth = 1.4;
    for (let i = 0; i < 14; i++) {
      const a = i * 2.399;
      const t = (now * 2.6 + i * 0.37) % 1;
      const r = this.w * (0.36 + t * 0.4);
      const [cx, cy] = [this.w / 2, this.horizon + 10];
      g.beginPath(); g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.7); g.lineTo(cx + Math.cos(a) * r * 1.09, cy + Math.sin(a) * r * 0.763); g.stroke();
    }
  }
}

/** @param {{ width?: number, height?: number }} [options] landscape by default; pass a portrait size for phones */
export function createStripDriveGame(canvas, api, options = {}) {
  return createRunner(canvas, api, (kit) => new StripDrive(kit), { width: 880, height: 550, ...options });
}
