/** The show ring on a flat canvas, for machines without WebGL. Same calls as the 3D stage. */
import { COURSE } from "../arena-plan.js";
import { ARENA_DRESS, drawHorse } from "../horse-sprites.js";
import { seeded } from "./hash.js";
import { FlatStage, paintEvening, paintPalm, UI } from "./horse-race-2d.js";
import { GAITS } from "./horse-rig.js";

const COLORS = ["#b3263e", "#2458a8", "#1f7a6c", "#e2ac4a", "#6b3a8f", "#e8722c"];

export class ArenaCanvas extends FlatStage {
  constructor(parent, kind) {
    super(parent);
    this.kind = kind;
    this.riders = [];
    this.mode = "idle";
    this.focused = -1;
  }

  setCard(card) { this.riders = card.entries.map((entry, i) => ({ entry, phase: i * 0.3 })); this.idle(); }
  idle() { this.mode = "idle"; this.focused = -1; }
  focus(index) { this.focused = index; }
  play(clip, u) { this.mode = "clip"; this.clip = clip; this.u = u; }
  showWinner(index) { this.mode = "winner"; this.winner = index; }

  paint(g, dt) {
    const { w, h } = this;
    const ground = h * 0.5;
    paintEvening(g, w, ground, 0);
    g.fillStyle = "#4f6f39"; g.fillRect(0, ground, w, h);
    paintPalm(g, w * 0.06, ground + 8, h * 0.36);
    paintPalm(g, w * 0.95, ground + 8, h * 0.32);
    this.stand(g, w * 0.14, ground, w * 0.72, h * 0.2);
    const sand = g.createLinearGradient(0, h * 0.58, 0, h);
    sand.addColorStop(0, "#bfa580"); sand.addColorStop(1, "#d8c19b");
    g.fillStyle = sand; g.fillRect(0, h * 0.58, w, h);
    g.fillStyle = "#f4eee6"; g.fillRect(0, h * 0.555, w, 4);
    for (let x = 0; x < w; x += 70) g.fillRect(x, h * 0.555, 4, h * 0.045);
    const seat = this.kind === "dressage" ? "dressage" : "jump";
    const horse = (r, spec) => drawHorse(g, r.entry.spriteId, { seat, silks: ARENA_DRESS[seat], number: r.entry.number, ...spec });
    const floor = h * 0.9;
    const size = h * 0.2;
    if (this.mode === "clip") this.paintClip(g, dt, horse, floor, size);
    else if (this.mode === "winner") {
      const r = this.riders[this.winner];
      r.phase += dt / 4;
      horse(r, { x: w / 2, y: floor, size: size * 1.25, gait: "stand", phase: r.phase });
    } else {
      const span = w + size * 3;
      this.riders.forEach((r, i) => {
        r.phase += dt / 1.1;
        const chosen = i === this.focused;
        const x = ((this.time * size * 1.5 + (i / this.riders.length) * span) % span) - size * 1.5;
        horse(r, { x: chosen ? w / 2 : x, y: chosen ? floor : h * 0.76, size: chosen ? size * 1.15 : size * 0.66, gait: "walk", phase: r.phase });
      });
    }
  }

  stand(g, x, ground, width, height) {
    g.fillStyle = "#4f3543"; g.fillRect(x, ground - height * 0.6, width, height * 0.7);
    const rand = seeded("arena-2d");
    const colors = ["#c98a5a", "#dccfb8", "#9c3a48", "#4a7288", "#c99c58"];
    for (let i = 0; i < 260; i++) {
      const cx = x + rand() * width; const cy = ground - height * 0.54 + rand() * height * 0.56;
      g.fillStyle = colors[Math.floor(rand() * colors.length)];
      g.beginPath(); g.arc(cx, cy, 2.6, 0, 7); g.fill();
    }
    for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "#f3e8d6" : "#9c3a48"; g.fillRect(x + (i * width) / 16, ground - height, width / 16 + 1, height * 0.2); }
  }

  paintClip(g, dt, horse, floor, size) {
    const { clip, u, w } = this;
    const r = this.riders.find((e) => e.entry === clip.entry);
    if (this.kind === "dressage") {
      let gait = clip.gait;
      if (gait === "halt") gait = u < 0.42 ? "trot" : "stand";
      r.phase += dt / (GAITS[gait].period || 1);
      const drift = { extended: 0.6, canter: 0.5, trot: 0.4, passage: 0.22, walk: 0.24, halfpass: 0.34 }[clip.gait] ?? (clip.gait === "halt" ? 0.3 : 0);
      const run = clip.gait === "halt" ? Math.min(u, 0.42) / 0.42 : u;
      const facing = clip.gait === "pirouette" && Math.floor(u * 3) % 2 ? -1 : 1;
      horse(r, { x: w * (0.5 + (run - 0.5) * drift), y: floor - (clip.gait === "halfpass" ? (1 - u) * size * 0.4 : 0), size, gait, phase: r.phase, facing });
      return;
    }
    const metre = size * 0.86;
    const fx = w * 0.52;
    const pace = 6.4;
    const t = u * clip.seconds;
    let s = -7.4 + t * pace;
    let jump = null; let y = 0; let gait = "canter"; let look = 0;
    if (clip.outcome === "refusal") {
      s = t < 1.25 ? -7.6 + (t - (t * t) / 2.5) * 8.6 : -2.3;
      if (t > 1) { gait = "stand"; look = 14; }
    } else if (Math.abs(s) < 2.7) { jump = (s + 2.7) / 5.4; y = Math.sin(jump * Math.PI) ** 1.25 * 1.02; }
    r.phase += dt / 0.56;
    this.fence(g, fx, floor, metre, clip, clip.outcome === "down" ? Math.max(0, (s - 0.4) / pace) : 0, false);
    horse(r, { x: fx + s * metre, y: floor - y * metre, size: metre, gait, phase: r.phase, jump, look, shadow: 0 });
    this.fence(g, fx, floor, metre, clip, 0, true);
    g.fillStyle = "#fbf1de"; g.beginPath(); g.arc(fx - metre * 1.4, floor + 4, 15, 0, 7); g.fill();
    g.fillStyle = "#2d1b3d"; g.font = `700 17px ${UI}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(clip.fence + 1), fx - metre * 1.4, floor + 5);
  }

  /** The fence end on: far standard and rails behind the horse, near standard in front. */
  fence(g, x, y, m, clip, fallen, near) {
    const kind = COURSE[clip.fence][3];
    const color = COLORS[clip.fence % COLORS.length];
    const off = near ? 0.2 : -0.2;
    g.fillStyle = "#f6efe4";
    g.fillRect(x + off * m - 3, y - 1.75 * m - (near ? 0 : 6), 6, 1.75 * m + (near ? 6 : 0));
    if (near) { g.fillStyle = "#2f6a48"; g.beginPath(); g.ellipse(x + off * m, y, m * 0.36, m * 0.26, 0, 0, 7); g.fill(); return; }
    if (kind === "wall") { g.fillStyle = "#a55a44"; g.fillRect(x - 0.18 * m, y - 1.05 * m, 0.36 * m, 1.05 * m); }
    for (const depth of kind === "oxer" ? [-0.5, 0.5] : [0]) for (let k = 0; k < 2; k++) { g.fillStyle = k % 2 ? "#f6efe4" : color; g.beginPath(); g.arc(x + depth * m, y - (0.4 + k * 0.42) * m, 5, 0, 7); g.fill(); }
    const t = Math.min(1, fallen / 0.5);
    g.fillStyle = color;
    g.beginPath(); g.arc(x + (t * 0.5 + Math.min(1, fallen) * 0.4) * m, y - (1.3 - 1.24 * t * t) * m, 6, 0, 7); g.fill();
  }
}
