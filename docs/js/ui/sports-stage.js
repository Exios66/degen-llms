/**
 * The broadcast camera for browsers that cannot do 3D: a tilted pitch, a stand
 * full of people and little players drawn on one canvas. What moves and where is
 * kept in sports-world.js.
 *
 * The camera only pans and zooms, so every row of the ground keeps one scale and
 * can be drawn as a strip.
 */
import { seeded } from "../gfx/hash.js";
import { surfaceSvg } from "./sports-art.js";
import { clamp, DEPTH, LENGTH, PlayWorld, SKINS } from "./sports-world.js";

const EYE = { y: 68, z: 27 };
const AIM_Y = 24;
const TILT = Math.atan2(EYE.z, EYE.y - AIM_Y);
const COS = Math.cos(TILT);
const SIN = Math.sin(TILT);
const FOCUS = Math.hypot(EYE.y - AIM_Y, EYE.z);
/** Where the aim point sits, from the top of the picture. */
const AIM_ROW = 0.47;
const TEXTURE = 1600;
const BOARDS = ["Mandalay Bay", "Events Center", "Blue Hour Boxing", "Shark Reef", "Foundation Room"];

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
    else if (["reach", "throw"].includes(p.pose)) hand = [from[0] + 0.21, shoulder + 0.17];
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
  if (p.gear) GEAR[p.gear](g, { hand, back, limb, pose: p.pose, swing: p.swing });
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
  stick: (g, { hand, limb }) => limb("#2b2230", 0.035, [[hand[0] - 0.06, hand[1] + 0.12], [hand[0] + 0.27, 0.03], [hand[0] + 0.38, 0.03]]),
  racket: (g, { hand, limb, swing }) => {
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
/** How tall a player is drawn and how much of the ground the camera takes in. */
const TALL = { gridiron: 5.6, court: 8.6, rink: 6, pitch: 5.2, tennis: 10.5, diamond: 6.4 };
const WIDE = { gridiron: 74, court: 78, rink: 78, pitch: 80, tennis: 96, diamond: 82 };

export class PitchStage extends PlayWorld {
  constructor(host, event) {
    super(event, TALL);
    this.canvas = Object.assign(document.createElement("canvas"), { className: "pitch__canvas" });
    this.canvas.setAttribute("aria-hidden", "true");
    host.append(this.canvas);
    this.g = this.canvas.getContext("2d");
    this.surface = surfaceImage(event);
    this.stand = drawStand([this.colors[0][0], this.colors[1][0], this.colors[0][1]]);
    this.wide = WIDE[this.kind];
    this.confetti = [];
    this.span = this.wide;
    this.cam = { x: 50, zoom: 1 };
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

  burst(side) {
    super.burst(side);
    if (this.still) return;
    for (let i = 0; i < 90; i += 1) {
      this.confetti.push({ x: this.rng(), y: -this.rng() * 0.5, vx: (this.rng() - 0.5) * 0.12, vy: 0.3 + this.rng() * 0.35, spin: this.rng() * 6, color: [...this.colors[side], "#ffd98a"][i % 3] });
    }
  }

  step(dtReal) {
    super.step(dtReal);
    const goal = this.follow.x ?? this.ball.x;
    const k = this.still ? 1 : Math.min(1, dtReal * 2.2);
    this.cam.zoom += (this.follow.zoom - this.cam.zoom) * k * 0.7;
    const room = Math.max(0, (LENGTH + 10 - this.span / this.cam.zoom) / 2);
    this.cam.x += (clamp(goal, 50 - room, 50 + room) - this.cam.x) * k;
    for (const c of this.confetti) { c.x += c.vx * dtReal; c.y += c.vy * dtReal; c.spin += dtReal * 6; }
    this.confetti = this.confetti.filter((c) => c.y < 1.05);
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
    if (this.marker != null) this.line([this.marker, 0, 0.02], [this.marker, DEPTH, 0.02], "rgba(120,200,255,.75)", 0.35);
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
    super.dispose();
  }
}
