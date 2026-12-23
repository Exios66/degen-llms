/**
 * The broadcast camera for team games and tennis: a tilted pitch, a stand full
 * of people and little players drawn on one canvas. It knows how to draw and
 * move things; what the players do is written in sports-plays.js.
 *
 * The world is 100 long and 45 deep, the shape of the drawings in
 * sports-art.js. x runs left to right, y from the far side to the near one, and
 * z is height. The camera only pans and zooms, so every row of the ground keeps
 * one scale and can be drawn as a strip.
 */
import { seeded } from "../gfx/hash.js";
import { reducedMotion } from "../settings.js";
import { surfaceSvg, teamColors } from "./sports-art.js";

export const LENGTH = 100;
export const DEPTH = 45;

const EYE = { y: 68, z: 27 };
const AIM_Y = 24;
const TILT = Math.atan2(EYE.z, EYE.y - AIM_Y);
const COS = Math.cos(TILT);
const SIN = Math.sin(TILT);
const FOCUS = Math.hypot(EYE.y - AIM_Y, EYE.z);
/** Where the aim point sits, from the top of the picture. */
const AIM_ROW = 0.47;
const TEXTURE = 1600;
const SKINS = ["#f2cfae", "#d9a57a", "#a86f47", "#6b4028"];
const BOARDS = ["Mandalay Bay", "Events Center", "Blue Hour Boxing", "Shark Reef", "Foundation Room"];

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

const surfaces = new Map();

/** The playing surface as a picture, drawn once for each pairing. */
function surfaceImage(event) {
  const key = `${event.sport}|${event.home}|${event.away}`;
  if (!surfaces.has(key)) {
    const canvas = document.createElement("canvas");
    canvas.width = TEXTURE;
    canvas.height = (TEXTURE * DEPTH) / LENGTH;
    const image = new Image();
    image.onload = () => {
      canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
      canvas.ready = true;
    };
    const svg = surfaceSvg(event).replace("<svg ", `<svg xmlns="http://www.w3.org/2000/svg" width="${canvas.width}" height="${canvas.height}" `);
    image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    if (surfaces.size > 6) surfaces.clear();
    surfaces.set(key, canvas);
  }
  return surfaces.get(key);
}

/** Two pictures of the same stand, each with every other seat, so a cheer can lift them in turn. */
function drawStand(colors) {
  const rng = seeded(311);
  const [w, h] = [1500, 260];
  const layers = [0, 1].map(() => Object.assign(document.createElement("canvas"), { width: w, height: h }));
  const pens = layers.map((canvas) => canvas.getContext("2d"));
  const cloth = [...colors, ...colors, "#5a4570", "#7c4358", "#38597a", "#8a6a44", "#4a4560"];
  for (let row = 0; row < 11; row += 1) {
    const y = 26 + row * 22;
    for (let x = (row % 2) * 9; x < w; x += 18) {
      if (rng() < 0.07) continue;
      const g = pens[Math.floor(rng() * 2)];
      g.globalAlpha = 0.34 + row * 0.045;
      g.fillStyle = cloth[Math.floor(rng() * cloth.length)];
      g.beginPath();
      g.roundRect(x + 1, y, 15, 24, 7);
      g.fill();
      g.fillStyle = SKINS[Math.floor(rng() * SKINS.length)];
      g.beginPath();
      g.arc(x + 8.5, y - 4, 5.4, 0, 7);
      g.fill();
    }
  }
  return layers;
}

/** One little player, feet at the origin, one unit tall, looking right. */
function drawFigure(g, p) {
  const { look } = p;
  const run = Math.min(1, p.speed / 14);
  const swing = Math.sin(p.stride) * run;
  const crouch = p.pose === "ready" ? 0.07 : 0;
  const hip = 0.45 - crouch;
  const shoulder = hip + 0.33 - crouch * 0.4;
  const lean = run * 0.07 + crouch * 0.9;
  g.lineCap = "round";
  g.lineJoin = "round";
  const limb = (color, width, points) => {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, -y) : g.moveTo(x, -y)));
    g.stroke();
  };
  const leg = (s, shade) => {
    const foot = [s * 0.24 + (run ? 0 : Math.sign(s || 1) * 0.05), Math.max(0.03, -s * 0.1 * Math.cos(p.stride))];
    const knee = [foot[0] * 0.55 + 0.05 * run, hip * 0.5 + 0.02];
    limb(shade, 0.115, [[0, hip], knee]);
    limb(look.sock, 0.09, [knee, foot]);
    limb(look.boot, 0.09, [foot, [foot[0] + 0.05, foot[1]]]);
  };
  const arm = (s, side) => {
    const from = [lean + side * 0.05, shoulder - 0.03];
    let hand = [from[0] + s * 0.22 + 0.06, shoulder - 0.27 + Math.abs(s) * 0.06];
    if (p.pose === "cheer") hand = [from[0] + side * 0.17, shoulder + 0.27 + Math.sin(p.stride * 1.7 + side) * 0.03];
    else if (p.pose === "reach") hand = [from[0] + 0.21, shoulder + 0.17];
    else if (p.pose === "ready" || p.pose === "hold") hand = [from[0] + 0.21, shoulder - 0.15];
    const elbow = [(from[0] + hand[0]) / 2 - (p.pose === "cheer" ? 0 : 0.05), (from[1] + hand[1]) / 2 - 0.03];
    limb(look.shirt, 0.09, [from, elbow]);
    limb(look.skin, 0.075, [elbow, hand]);
    return hand;
  };
  leg(-swing, look.shade);
  const back = arm(swing, -1);
  leg(swing, look.shorts);
  g.fillStyle = look.shirt;
  g.beginPath();
  g.moveTo(-0.1, -hip + 0.02);
  g.lineTo(0.1, -hip + 0.02);
  g.quadraticCurveTo(lean + 0.17, -(hip + 0.2), lean + 0.135, -shoulder);
  g.quadraticCurveTo(lean, -shoulder - 0.06, lean - 0.135, -shoulder);
  g.quadraticCurveTo(lean - 0.16, -(hip + 0.2), -0.1, -hip + 0.02);
  g.fill();
  limb(look.trim, 0.045, [[lean - 0.1, hip + 0.17], [lean + 0.11, hip + 0.17]]);
  const hand = arm(-swing, 1);
  if (look.gear) look.gear(g, { hand, back, limb, pose: p.pose, swing: p.swing });
  const [hx, hy] = [lean * 1.35 + 0.01, -shoulder - 0.13];
  g.fillStyle = look.skin;
  g.beginPath();
  g.arc(hx, hy, 0.105, 0, 7);
  g.fill();
  g.fillStyle = look.hat;
  g.beginPath();
  if (look.helmet) {
    g.arc(hx - 0.01, hy - 0.012, 0.125, 0.55, 5.6);
    g.fill();
    limb(look.trim, 0.03, [[hx + 0.05, -hy - 0.05], [hx + 0.13, -hy - 0.05]]);
  } else {
    g.arc(hx - 0.012, hy - 0.022, 0.112, 2.9, 6.1);
    g.fill();
    if (look.brim) limb(look.hat, 0.04, [[hx + 0.04, -hy + 0.04], [hx + 0.17, -hy + 0.03]]);
  }
}

const GEAR = {
  NHL: (g, { hand, limb }) => limb("#2b2230", 0.035, [[hand[0] - 0.06, hand[1] + 0.12], [hand[0] + 0.27, 0.03], [hand[0] + 0.38, 0.03]]),
  Tennis: (g, { hand, limb, swing }) => {
    const [x, y] = [hand[0] + 0.05 + swing * 0.12, hand[1] + 0.07 + swing * 0.14];
    limb("#2b2230", 0.035, [hand, [x, y]]);
    g.strokeStyle = "#f3ead2";
    g.lineWidth = 0.03;
    g.beginPath();
    g.ellipse(x + 0.07, -y - 0.09, 0.075, 0.105, 0.6, 0, 7);
    g.stroke();
  },
  bat: (g, { hand, limb, swing }) => limb("#c99a5b", 0.05, [hand, [hand[0] + (swing ? 0.36 : -0.08), hand[1] + (swing ? 0.02 : 0.36)]]),
};

/** What a side wears: its colours at home, white with its colours away. */
function kitFor(sport, name, side) {
  const [main, second] = teamColors(name);
  const [shirt, trim] = side ? ["#f3eee3", main] : [main, second];
  const base = { shirt, trim, shorts: side ? main : second, shade: "#2a2030", sock: shirt, boot: "#1b1420", hat: "#2a1c18", gear: GEAR[sport] ?? null };
  if (["NFL", "NCAAF", "NHL"].includes(sport)) return { ...base, helmet: true, hat: main };
  if (sport === "MLB") return { ...base, brim: true, hat: main, shorts: "#e9e4d8", shade: "#bdb6aa" };
  return base;
}

const HAIR = ["#2a1c18", "#1c1518", "#4a2c1c", "#8a5a38"];

/** What stands up from the ground at each end, drawn where it belongs among the players. */
const FIXTURES = {
  gridiron: (stage) => [[2, 22.5], [98, 22.5]].forEach(([x, y]) => stage.prop(y, (g) => {
    const post = (y1, z1, y2, z2, w) => stage.line([x, y1, z1], [x, y2, z2], "#f0c63c", w);
    post(y, 0, y, 4.2, 0.55);
    post(y - 5, 4.2, y + 5, 4.2, 0.45);
    post(y - 5, 4.2, y - 5, 12, 0.35);
    post(y + 5, 4.2, y + 5, 12, 0.35);
  })),
  court: (stage) => [[3.5, -1], [96.5, 1]].forEach(([x, out]) => stage.prop(22.5, (g) => {
    stage.line([x + out * 4.5, 22.5, 0], [x + out * 4.5, 22.5, 11.5], "#3a2f44", 0.9);
    stage.line([x + out * 4.5, 22.5, 11.5], [x, 22.5, 13], "#3a2f44", 0.6);
    stage.quad([[x, 19, 11.5], [x, 26, 11.5], [x, 26, 16.5], [x, 19, 16.5]], "rgba(240,246,252,.5)", "#f6f1e6");
    stage.ring([x - out * 2.1, 22.5, 11.6], 1.7, "#f07a30");
  })),
  rink: (stage) => [[8.5, -1], [91.5, 1]].forEach(([x, out]) => stage.net(x, out, 19.5, 25.5, 3.2, "#c8313f")),
  pitch: (stage) => [[2.5, -1], [97.5, 1]].forEach(([x, out]) => stage.net(x, out, 17, 28, 4.6, "#f6f1e6")),
  tennis: (stage) => stage.prop(23, () => {
    for (let y = 4; y < 42; y += 1.4) stage.line([50, y, 0], [50, y, 2.6], "rgba(255,255,255,.3)", 0.12);
    stage.line([50, 3, 2.7], [50, 42, 2.7], "#f6f1e6", 0.28);
  }),
  diamond: () => {},
};

const APRON = { gridiron: "#1f5a35", court: "#4b2f22", rink: "#1b1628", pitch: "#256b39", tennis: "#234f43", diamond: "#256b39" };
const BALLS = {
  gridiron: { r: 0.85, color: "#8a4a22", long: true }, court: { r: 1.05, color: "#e8782a" }, rink: { r: 0.6, color: "#14101a", flat: true },
  pitch: { r: 0.8, color: "#fffdf6" }, tennis: { r: 0.62, color: "#e4f55e" }, diamond: { r: 0.62, color: "#fffdf6" },
};
const KIND_OF = { NFL: "gridiron", NCAAF: "gridiron", NBA: "court", NCAAB: "court", NHL: "rink", Soccer: "pitch", Tennis: "tennis", MLB: "diamond" };
/** How tall a player is drawn and how much of the ground the camera takes in. */
const SCALE = { gridiron: [5.6, 74], court: [8.6, 78], rink: [6, 78], pitch: [5.2, 80], tennis: [10.5, 96], diamond: [6.4, 82] };

export class PitchStage {
  constructor(host, event) {
    this.kind = KIND_OF[event.sport];
    this.canvas = Object.assign(document.createElement("canvas"), { className: "pitch__canvas" });
    this.canvas.setAttribute("aria-hidden", "true");
    host.append(this.canvas);
    this.g = this.canvas.getContext("2d");
    this.surface = surfaceImage(event);
    this.colors = [teamColors(event.home), teamColors(event.away)];
    this.stand = drawStand([this.colors[0][0], this.colors[1][0], this.colors[0][1]]);
    [this.tall, this.wide] = SCALE[this.kind];
    this.batGear = GEAR.bat;
    this.kits = [kitFor(event.sport, event.home, 0), kitFor(event.sport, event.away, 1)];
    this.players = [];
    this.ball = { x: 50, y: 22.5, z: 0, holder: null, flight: null, hidden: false };
    this.queue = [];
    this.confetti = [];
    this.span = this.wide;
    this.cam = { x: 50, zoom: 1 };
    this.follow = { x: null, zoom: 1 };
    this.cheer = 0;
    this.lamp = 0;
    this.clock = 0;
    this.brisk = 1;
    this.rng = seeded(event.label.length * 977 + 13);
    this.still = reducedMotion();
    this.onStep = null;
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(host);
    this.resize();
    let last = performance.now();
    const loop = (now) => {
      this.frameId = requestAnimationFrame(loop);
      // Long gaps are walked through in short steps, so a slow machine sees the same play.
      let left = Math.min(0.4, (now - last) / 1000);
      last = now;
      for (; left > 0; left -= 0.04) this.step(Math.min(left, 0.04));
      this.draw();
    };
    this.frameId = requestAnimationFrame(loop);
  }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas.parentElement;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    if (!w || !h) return;
    [this.w, this.h] = [w, h];
    this.canvas.width = Math.round(w * ratio);
    this.canvas.height = Math.round(h * ratio);
    this.g.setTransform(ratio, 0, 0, ratio, 0, 0);
    // A phone shows less of the ground, so the players stay readable. Tennis needs both ends.
    this.span = this.wide * (this.kind === "tennis" ? 1 : clamp(w / 560, 0.74, 1));
  }

  /* ── Cast ── */

  add(side, x, y, extra = {}) {
    const index = this.players.length;
    const look = { ...this.kits[side], skin: SKINS[(index * 7 + side) % 4], ...(this.kits[side].helmet || this.kits[side].brim ? {} : { hat: HAIR[(index * 5) % 4] }) };
    const player = { side, x, y, tx: x, ty: y, z: 0, speed: 0, stride: index * 1.7, pace: 16, face: side ? 1 : -1, pose: null, swing: 0, look, ...extra };
    this.players.push(player);
    return player;
  }

  of(side) { return this.players.filter((p) => p.side === side); }

  /** Run `fn` after some seconds of play. */
  after(seconds, fn) { this.queue.push({ at: this.clock + seconds, fn }); }

  /** Send the ball somewhere, in an arc. `to` may be a player, who is met where they are. */
  send(to, seconds, height = 0, then = null) {
    const { ball } = this;
    ball.holder = null;
    ball.flight = { from: { x: ball.x, y: ball.y, z: ball.z }, to, seconds: Math.max(0.05, seconds), t: 0, height, then };
  }

  give(player) { Object.assign(this.ball, { holder: player, flight: null, hidden: false }); }

  /** Everything planned is dropped: a new play is about to start. */
  clear() { this.queue = []; this.ball.flight = null; for (const p of this.players) { p.pose = null; p.swing = 0; } }

  burst(side) {
    this.cheer = 1;
    if (this.still) return;
    for (let i = 0; i < 90; i += 1) {
      this.confetti.push({ x: this.rng(), y: -this.rng() * 0.5, vx: (this.rng() - 0.5) * 0.12, vy: 0.3 + this.rng() * 0.35, spin: this.rng() * 6, color: [...this.colors[side], "#ffd98a"][i % 3] });
    }
  }

  /* ── Time ── */

  step(dtReal) {
    const dt = dtReal * this.brisk;
    this.clock += dt;
    const due = this.queue.filter((job) => job.at <= this.clock);
    this.queue = this.queue.filter((job) => job.at > this.clock);
    for (const job of due) job.fn();
    this.onStep?.(dt);
    const { ball } = this;
    for (const p of this.players) {
      const [dx, dy] = [p.tx - p.x, p.ty - p.y];
      const gap = Math.hypot(dx, dy);
      const move = this.still ? gap : Math.min(gap, dt * Math.max(p.pace, gap * 1.6) * Math.min(1, gap / 1.5 + 0.25));
      if (gap > 0.01) { p.x += (dx / gap) * move; p.y += (dy / gap) * move; }
      const speed = dt ? move / dt : 0;
      p.speed += (speed - p.speed) * Math.min(1, dt * 12);
      p.stride += dt * (p.pose === "cheer" ? 9 : 5 + p.speed * 0.42);
      if (Math.abs(dx) > 0.4) p.face = Math.sign(dx);
      else if (p.pose !== "cheer") p.face = Math.sign(ball.x - p.x) || p.face;
      p.z = p.pose === "cheer" && !this.still ? Math.abs(Math.sin(p.stride * 0.8)) * 1.1 : 0;
      p.swing = Math.max(0, p.swing - dt * 3.4);
    }
    if (ball.flight) {
      const f = ball.flight;
      f.t = this.still ? 1 : Math.min(1, f.t + dt / f.seconds);
      const to = { x: f.to.x, y: f.to.y, z: f.to.look ? this.tall * 0.5 : f.to.z ?? 0 };
      ball.x = f.from.x + (to.x - f.from.x) * f.t;
      ball.y = f.from.y + (to.y - f.from.y) * f.t;
      ball.z = f.from.z + (to.z - f.from.z) * f.t + f.height * 4 * f.t * (1 - f.t);
      if (f.t >= 1) {
        ball.flight = null;
        if (f.to.look) ball.holder = f.to;
        f.then?.();
      }
    } else if (ball.holder) {
      const { holder } = ball;
      ball.x = holder.x + holder.face * this.tall * 0.24;
      ball.y = holder.y + 0.3;
      ball.z = this.carry(holder);
    }
    const goal = this.follow.x ?? ball.x;
    const k = this.still ? 1 : Math.min(1, dtReal * 2.2);
    this.cam.zoom += (this.follow.zoom - this.cam.zoom) * k * 0.7;
    const room = Math.max(0, (LENGTH + 10 - this.span / this.cam.zoom) / 2);
    this.cam.x += (clamp(goal, 50 - room, 50 + room) - this.cam.x) * k;
    this.cheer = Math.max(0, this.cheer - dtReal * 0.45);
    this.lamp = Math.max(0, this.lamp - dtReal * 0.6);
    for (const c of this.confetti) { c.x += c.vx * dtReal; c.y += c.vy * dtReal; c.spin += dtReal * 6; }
    this.confetti = this.confetti.filter((c) => c.y < 1.05);
  }

  /** Height the ball is held at: dribbled, on the ice, at the feet or in the hands. */
  carry(holder) {
    if (this.kind === "court") return this.still ? 3 : 0.6 + Math.abs(Math.sin(this.clock * 8)) * 3.4;
    if (this.kind === "rink") return 0.2;
    if (this.kind === "pitch") return 0.7;
    return this.tall * (holder.pose === "reach" ? 0.85 : 0.5);
  }

  /* ── Camera ── */

  /** @returns {[number, number, number]} screen x, screen y and pixels per unit there */
  at(x, y, z = 0) {
    const f = (this.w * FOCUS * this.cam.zoom) / this.span;
    const away = EYE.y - y;
    const ahead = away * COS - (z - EYE.z) * SIN;
    const up = away * SIN + (z - EYE.z) * COS;
    return [this.w / 2 + (f * (x - this.cam.x)) / ahead, this.h * AIM_ROW - (f * up) / ahead, f / ahead];
  }

  line(a, b, color, width) {
    const [x1, y1, s] = this.at(...a);
    const [x2, y2] = this.at(...b);
    this.g.strokeStyle = color;
    this.g.lineWidth = Math.max(1, width * s);
    this.g.lineCap = "round";
    this.g.beginPath();
    this.g.moveTo(x1, y1);
    this.g.lineTo(x2, y2);
    this.g.stroke();
  }

  quad(points, fill, stroke = null) {
    this.g.beginPath();
    points.forEach((p, i) => { const [x, y] = this.at(...p); if (i) this.g.lineTo(x, y); else this.g.moveTo(x, y); });
    this.g.closePath();
    if (fill) { this.g.fillStyle = fill; this.g.fill(); }
    if (stroke) { this.g.strokeStyle = stroke; this.g.lineWidth = 1.5; this.g.stroke(); }
  }

  ring([x, y, z], radius, color) {
    const [sx, sy, s] = this.at(x, y, z);
    this.g.strokeStyle = color;
    this.g.lineWidth = Math.max(1.5, 0.35 * s);
    this.g.beginPath();
    this.g.ellipse(sx, sy, radius * s, radius * s * 0.42, 0, 0, 7);
    this.g.stroke();
    this.g.strokeStyle = "rgba(255,255,255,.55)";
    this.g.lineWidth = 1;
    this.g.beginPath();
    for (let i = -2; i <= 2; i += 1) { this.g.moveTo(sx + i * radius * s * 0.45, sy); this.g.lineTo(sx + i * radius * s * 0.24, sy + 2.6 * s); }
    this.g.stroke();
  }

  net(x, out, y1, y2, z, frame) {
    this.prop(y1, () => {
      const back = x + out * 3.2;
      this.quad([[x, y1, 0], [x, y1, z], [back, y1, 0]], "rgba(255,255,255,.12)");
      this.quad([[x, y1, z], [x, y2, z], [back, y2, 0], [back, y1, 0]], "rgba(255,255,255,.16)");
      for (let i = 1; i < 6; i += 1) {
        const y = y1 + ((y2 - y1) * i) / 6;
        this.line([x, y, z], [back, y, 0], "rgba(255,255,255,.3)", 0.08);
      }
      this.line([x, y1, 0], [x, y1, z], frame, 0.4);
      this.line([x, y1, z], [x, y2, z], frame, 0.4);
    });
    this.prop(y2, () => this.line([x, y2, 0], [x, y2, z], frame, 0.4));
  }

  prop(y, draw) { this.scenery.push({ y, draw }); }

  /* ── Picture ── */

  drawStand() {
    const { g, w } = this;
    const [, edge, scale] = this.at(this.cam.x, -3);
    g.fillStyle = "#0b0712";
    g.fillRect(0, 0, w, edge + 1);
    const width = 150 * scale;
    const height = width * (260 / 1500);
    const left = this.at(-25, -3)[0];
    this.stand.forEach((layer, i) => {
      const lift = this.still ? 0 : Math.abs(Math.sin(this.clock * 7 + i * 1.5)) * 5 * this.cheer;
      g.drawImage(layer, left, edge - height + 4 - lift, width, height);
    });
    const shade = g.createLinearGradient(0, 0, 0, edge);
    shade.addColorStop(0, "rgba(11,7,18,.88)");
    shade.addColorStop(1, "rgba(11,7,18,.15)");
    g.fillStyle = shade;
    g.fillRect(0, 0, w, edge + 1);
    // The boards along the far side.
    const high = 3.2;
    BOARDS.concat(BOARDS).forEach((text, i) => {
      const [x1, y1] = this.at(-25 + i * 15, -3, high);
      const [x2, y2, s] = this.at(-10 + i * 15, -3, 0);
      g.fillStyle = this.kind === "rink" ? "#e8edf2" : i % 2 ? "#2b1a3a" : "#3b2350";
      g.fillRect(x1, y1, x2 - x1 + 0.6, y2 - y1);
      g.fillStyle = this.kind === "rink" ? "#3b2350" : "#ffd98a";
      g.font = `600 ${(s * 1.75).toFixed(1)}px "Figtree Variable", sans-serif`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(text, (x1 + x2) / 2, (y1 + y2) / 2 + 0.5);
    });
    return edge;
  }

  drawGround(top) {
    const { g, w, h, surface } = this;
    g.fillStyle = APRON[this.kind];
    g.fillRect(0, top, w, h - top);
    if (!surface.ready) return;
    const f = (w * FOCUS * this.cam.zoom) / this.span;
    const strip = this.canvas.width / w > 1.4 ? 0.5 : 1;
    for (let row = Math.floor(top); row < h; row += strip) {
      const v = (h * AIM_ROW - row - strip / 2) / f;
      const y = EYE.y - (EYE.z * (COS + v * SIN)) / (SIN - v * COS);
      if (y < 0 || y > DEPTH) continue;
      const [x1] = this.at(0, y);
      const [x2] = this.at(LENGTH, y);
      g.drawImage(surface, 0, Math.min(surface.height - 1, (y / DEPTH) * surface.height), surface.width, 1, x1, row, x2 - x1, strip + 0.4);
    }
    const glow = g.createRadialGradient(w / 2, h * 0.5, h * 0.2, w / 2, h * 0.55, w * 0.62);
    glow.addColorStop(0, "rgba(255,244,214,.1)");
    glow.addColorStop(1, "rgba(10,4,18,.42)");
    g.fillStyle = glow;
    g.fillRect(0, top, w, h - top);
  }

  drawPlayer(p) {
    const { g } = this;
    const [x, y, s] = this.at(p.x, p.y, 0);
    const size = this.tall * s;
    g.fillStyle = "rgba(8,3,14,.34)";
    g.beginPath();
    g.ellipse(x, y, size * 0.24, size * 0.085, 0, 0, 7);
    g.fill();
    g.save();
    g.translate(x, y - p.z * s);
    g.scale(size * p.face, size);
    drawFigure(g, p);
    g.restore();
  }

  drawBall() {
    const { g, ball } = this;
    if (ball.hidden) return;
    const style = BALLS[this.kind];
    const [gx, gy, gs] = this.at(ball.x, ball.y, 0);
    g.fillStyle = "rgba(8,3,14,.4)";
    g.beginPath();
    g.ellipse(gx, gy, style.r * gs * 1.1, style.r * gs * 0.4, 0, 0, 7);
    g.fill();
    const [x, y, s] = this.at(ball.x, ball.y, ball.z + style.r);
    const r = Math.max(2.4, style.r * s);
    if (ball.flight?.height > 2) {
      const f = ball.flight;
      g.strokeStyle = "rgba(255,244,214,.45)";
      g.lineWidth = Math.max(1.5, r * 0.5);
      g.beginPath();
      for (let i = 0; i <= 6; i += 1) {
        const t = Math.max(0, f.t - i * 0.03);
        const to = f.to.look ? this.tall * 0.5 : f.to.z ?? 0;
        const [px, py] = this.at(f.from.x + (f.to.x - f.from.x) * t, f.from.y + (f.to.y - f.from.y) * t, f.from.z + (to - f.from.z) * t + f.height * 4 * t * (1 - t) + style.r);
        if (i) g.lineTo(px, py); else g.moveTo(px, py);
      }
      g.stroke();
    }
    g.fillStyle = style.color;
    g.strokeStyle = "rgba(20,10,24,.75)";
    g.lineWidth = 1;
    g.beginPath();
    g.ellipse(x, y, style.long ? r * 1.45 : r, style.flat ? r * 0.55 : r * (style.long ? 0.85 : 1), style.long && ball.flight ? this.clock * 9 : 0, 0, 7);
    g.fill();
    g.stroke();
  }

  draw() {
    if (!this.w) return;
    const { g, w, h } = this;
    const top = this.drawStand();
    this.drawGround(top);
    this.onGround?.();
    this.scenery = [];
    FIXTURES[this.kind](this);
    const { ball } = this;
    const cast = [
      ...this.scenery,
      ...this.players.map((p) => ({ y: p.y, draw: () => this.drawPlayer(p) })),
      { y: ball.y + 0.2, draw: () => this.drawBall() },
    ].sort((a, b) => a.y - b.y);
    for (const { draw } of cast) draw(g);
    if (this.lamp > 0) {
      g.fillStyle = `rgba(255,60,60,${0.22 * this.lamp * (0.6 + 0.4 * Math.sin(this.clock * 18))})`;
      g.fillRect(0, 0, w, h);
    }
    for (const c of this.confetti) {
      g.save();
      g.translate(c.x * w, c.y * h);
      g.rotate(c.spin);
      g.fillStyle = c.color;
      g.fillRect(-3, -1.5, 6, 3 * Math.abs(Math.cos(c.spin)) + 1);
      g.restore();
    }
  }

  dispose() {
    cancelAnimationFrame(this.frameId);
    this.observer.disconnect();
    this.queue = [];
  }
}
