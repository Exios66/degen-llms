/** The race on a flat canvas, for machines without WebGL. Same calls as the 3D stage. */
import { drawHorse, getJockeySilks } from "../horse-sprites.js";
import { RACE_LENGTH, STRETCH_AT } from "../race-plan.js";
import { seeded } from "./hash.js";

export const UI = '"Figtree Variable", Figtree, system-ui, sans-serif';

/** A canvas that fills its parent and redraws while it is on the page. */
export class FlatStage {
  constructor(parent) {
    this.canvas = document.createElement("canvas");
    this.canvas.setAttribute("aria-hidden", "true");
    this.canvas.style.cssText = "display:block;width:100%;height:100%";
    parent.appendChild(this.canvas);
    this.parent = parent;
    this.time = 0;
    let last = performance.now();
    const loop = (now) => {
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      this.time += dt;
      const g = this.begin();
      if (g) this.paint(g, dt);
    };
    this.raf = requestAnimationFrame(loop);
  }

  /** Size the canvas to its box and hand back a context in CSS pixels. */
  begin() {
    const w = this.parent.clientWidth; const h = this.parent.clientHeight;
    if (!w || !h) return null;
    const k = Math.min(2, devicePixelRatio || 1);
    if (this.canvas.width !== Math.round(w * k) || this.canvas.height !== Math.round(h * k)) {
      this.canvas.width = Math.round(w * k);
      this.canvas.height = Math.round(h * k);
    }
    this.w = w;
    this.h = h;
    const g = this.canvas.getContext("2d");
    g.setTransform(k, 0, 0, k, 0, 0);
    return g;
  }

  dispose() { cancelAnimationFrame(this.raf); this.canvas.remove(); }
}

/** Evening sky, hills and the Strip, scrolled by `x` pixels. `ground` is where they meet the land. */
export function paintEvening(g, w, ground, x) {
  const sky = g.createLinearGradient(0, 0, 0, ground);
  sky.addColorStop(0, "#1c1738"); sky.addColorStop(0.55, "#6b3a5f"); sky.addColorStop(1, "#e8925f");
  g.fillStyle = sky;
  g.fillRect(0, 0, w, ground);
  const rand = seeded("skyline-2d");
  g.fillStyle = "#3b2442";
  g.beginPath();
  g.moveTo(0, ground);
  for (let i = 0; i <= w; i += 24) g.lineTo(i, ground - 26 - 16 * Math.sin((i + x * 0.04) / 90) - 8 * Math.sin((i + x * 0.04) / 31));
  g.lineTo(w + 24, ground);
  g.fill();
  const span = 1500;
  for (let i = 0; i < 16; i++) {
    const bx = ((i * 97 + rand() * 40 - x * 0.12) % span + span) % span - 120;
    const gold = i % 8 === 3;
    const bw = gold ? 130 : 26 + rand() * 26; const bh = gold ? ground * 0.5 : ground * (0.16 + rand() * 0.34);
    g.fillStyle = gold ? "#a8752c" : "#2b2140";
    g.fillRect(bx, ground - bh, bw, bh);
    g.fillStyle = gold ? "rgba(255,226,160,0.75)" : "rgba(255,217,160,0.5)";
    const lit = seeded(i + 5);
    for (let y = 5; y < bh - 5; y += 7) for (let c = 4; c < bw - 4; c += 7) if (lit() < 0.32) g.fillRect(bx + c, ground - bh + y, 3.4, 3.4);
  }
}

export function paintPalm(g, x, y, size) {
  g.strokeStyle = "#7a5a3c"; g.lineWidth = size * 0.05; g.lineCap = "round";
  g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + size * 0.04, y - size * 0.5, x + size * 0.1, y - size); g.stroke();
  g.strokeStyle = "#2f6a48"; g.lineWidth = size * 0.055;
  for (let i = 0; i < 8; i++) {
    const a = Math.PI * (0.98 + (i / 7) * 1.04);
    g.beginPath(); g.moveTo(x + size * 0.1, y - size);
    g.quadraticCurveTo(x + size * (0.1 + Math.cos(a) * 0.26), y - size * (1 - Math.sin(a) * 0.3), x + size * (0.1 + Math.cos(a) * 0.46), y - size * (0.94 - Math.abs(Math.cos(a)) * 0.22 + Math.sin(a) * 0.16));
    g.stroke();
  }
}

export class RaceCanvas extends FlatStage {
  constructor(parent) {
    super(parent);
    this.runners = [];
    this.focused = -1;
    this.camera = 0;
    this.shot = "parade";
  }

  setField(entries) { this.runners = entries.map((horse, i) => ({ horse, phase: i * 0.37, s: 0 })); this.parade(); }
  parade() { this.shot = "parade"; this.focused = -1; this.runners.forEach((r, i) => { r.s = STRETCH_AT + 60 - i * 3.6; }); this.camera = STRETCH_AT + 48; }
  focus(index) { this.focused = index; }
  loadGate(plan) { this.plan = plan; this.shot = "race"; this.clock = -9; this.camera = 6; this.runners.forEach((r) => { r.s = 0; }); }
  setClock(t) { this.clock = t; }
  showWinner(index) { this.shot = "winner"; this.winner = index; }
  setBoard() {}

  get metre() { return Math.max(20, Math.min(46, this.w / 25)); }
  /** Where a lane meets the ground. */
  laneY(lane) { return this.h * 0.62 + (lane / 11) * this.h * 0.27; }

  paint(g, dt) {
    const m = this.metre;
    let field;
    if (this.shot === "race") {
      const state = this.plan.at(Math.max(0, this.clock));
      this.runners.forEach((r, i) => { r.phase += Math.max(0, state[i].s - r.s) / 6.4; r.s = state[i].s; });
      field = state.map((s, i) => ({ ...s, i, gait: this.clock <= 0 ? "stand" : "gallop" }));
      const lead = state.map((s) => s.s).sort((a, b) => b - a).slice(0, 4);
      const want = lead.reduce((a, b) => a + b, 0) / lead.length + 2;
      this.camera += (want - this.camera) * (1 - Math.exp(-dt * 6));
    } else if (this.shot === "winner") {
      field = [{ s: RACE_LENGTH + 6, lane: 6, i: this.winner, gait: "stand" }];
      this.runners[this.winner].phase += dt / 4;
      this.camera = RACE_LENGTH + 5;
    } else {
      this.runners.forEach((r) => { r.s += dt * 1.4; r.phase += dt * 0.8; if (r.s > STRETCH_AT + 90) r.s -= this.runners.length * 3.6 + 22; });
      field = this.runners.map((r, i) => ({ s: r.s, lane: 5 + (i % 2), i, gait: "walk" }));
      const want = this.focused >= 0 ? this.runners[this.focused].s : STRETCH_AT + 50;
      this.camera += (want - this.camera) * (1 - Math.exp(-dt * 4));
    }
    this.scenery(g, m);
    for (const r of field.sort((a, b) => a.lane - b.lane)) {
      const { horse, phase } = this.runners[r.i];
      const k = 0.88 + r.lane * 0.02;
      drawHorse(g, horse.spriteId, { x: this.w / 2 + (r.s - this.camera) * m - m, y: this.laneY(r.lane), size: m * 1.02 * k * (this.shot === "winner" ? 1.7 : 1), gait: r.gait, phase, seat: "race", silks: getJockeySilks(horse.number), number: horse.number });
    }
    this.rail(g, m, this.h * 0.955, 1.2, 1);
  }

  scenery(g, m) {
    const { w, h } = this;
    const ground = h * 0.46;
    const x = this.camera * m;
    paintEvening(g, w, ground, x);
    g.fillStyle = "#4f6f39"; g.fillRect(0, ground, w, h);
    for (let i = Math.floor((x * 0.5 - 60) / 210); i * 210 - x * 0.5 < w + 60; i++) paintPalm(g, i * 210 - x * 0.5, ground + 10, h * 0.24);
    const stand = w / 2 + (RACE_LENGTH - 70 - this.camera) * m * 0.72;
    if (this.camera > STRETCH_AT - 60) this.stand(g, stand, ground, 105 * m * 0.72, h * 0.24);
    const dirt = g.createLinearGradient(0, h * 0.58, 0, h);
    dirt.addColorStop(0, "#a5835f"); dirt.addColorStop(1, "#c39d74");
    g.fillStyle = dirt; g.fillRect(0, h * 0.575, w, h);
    g.fillStyle = "rgba(90,58,36,0.14)";
    for (let i = Math.floor(x / 34) - 1; i * 34 - x < w; i++) for (let y = 0; y < 5; y++) g.fillRect(i * 34 - x + y * 9, h * (0.62 + y * 0.075), 18, 2);
    const at = (s) => w / 2 + (s - this.camera) * m;
    g.fillStyle = "#f4eee6"; g.beginPath();
    g.moveTo(at(RACE_LENGTH) - 3, h * 0.575); g.lineTo(at(RACE_LENGTH) + 3, h * 0.575); g.lineTo(at(RACE_LENGTH) + 5, h); g.lineTo(at(RACE_LENGTH) - 5, h); g.fill();
    for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? "#b3263e" : "#f6efe4"; g.fillRect(at(RACE_LENGTH) - 3, h * 0.575 - (i + 1) * h * 0.045, 6, h * 0.045); }
    g.fillStyle = "#ffd98a"; g.beginPath(); g.arc(at(RACE_LENGTH), h * 0.575 - h * 0.34, h * 0.028, 0, 7); g.fill();
    for (let s = 100; s < RACE_LENGTH; s += 100) { g.fillStyle = "#f0e6d4"; g.fillRect(at(RACE_LENGTH - s) - 2, h * 0.44, 4, h * 0.135); }
    this.rail(g, m, h * 0.59, 0.62, 0.8);
  }

  stand(g, x, ground, width, height) {
    g.fillStyle = "#4f3543"; g.fillRect(x, ground - height * 0.62, width, height * 0.72);
    const rand = seeded("stand-2d");
    const colors = ["#c98a5a", "#dccfb8", "#9c3a48", "#4a7288", "#c99c58"];
    for (let i = 0; i < 620; i++) {
      const px = x + rand() * width; const py = ground - height * 0.56 + rand() * height * 0.6;
      const c = colors[Math.floor(rand() * colors.length)];
      if (px < -5 || px > this.w + 5) continue;
      g.fillStyle = c; g.beginPath(); g.arc(px, py - Math.abs(Math.sin(this.time * 5 + i)) * 2, 2.6, 0, 7); g.fill();
    }
    g.fillStyle = "#e8dccb"; g.beginPath(); g.moveTo(x - 20, ground - height); g.lineTo(x + width + 20, ground - height); g.lineTo(x + width + 8, ground - height * 0.86); g.lineTo(x - 8, ground - height * 0.86); g.fill();
    g.fillStyle = "#ffcf8a"; g.fillRect(x - 10, ground - height * 0.87, width + 20, 3);
  }

  rail(g, m, y, scale, alpha) {
    const x = this.camera * m;
    g.globalAlpha = alpha;
    g.fillStyle = "#f4eee6";
    g.fillRect(0, y - 22 * scale, this.w, 5 * scale);
    const gap = 96 * scale;
    for (let i = Math.floor(x / gap); i * gap - x < this.w; i++) g.fillRect(i * gap - x, y - 20 * scale, 4 * scale, 26 * scale);
    g.globalAlpha = 1;
  }

  photo(plan) {
    const canvas = document.createElement("canvas");
    canvas.width = 880; canvas.height = 400;
    const g = canvas.getContext("2d");
    g.fillStyle = "#b28c66"; g.fillRect(0, 0, 880, 400);
    g.fillStyle = "#4f6f39"; g.fillRect(0, 0, 880, 120);
    const state = plan.at(plan.winTime).map((s, i) => ({ ...s, i })).sort((a, b) => a.lane - b.lane);
    // The nose is 1.45 m ahead of the middle of a horse at full stretch.
    for (const r of state) {
      const { horse } = this.runners[r.i];
      drawHorse(g, horse.spriteId, { x: 640 + (r.s - RACE_LENGTH) * 108 - 150, y: 250 + r.lane * 16, size: 104, gait: "gallop", phase: 0.55 + r.i * 0.2, seat: "race", silks: getJockeySilks(horse.number), number: horse.number });
    }
    g.fillStyle = "rgba(255,240,205,0.95)"; g.fillRect(639, 0, 2, 400);
    return canvas;
  }
}

