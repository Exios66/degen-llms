/** The stables on a flat canvas, for machines without WebGL. Same calls as the 3D yard. */
import { drawHorse } from "../horse-sprites.js";
import { seeded } from "./hash.js";
import { FlatStage, paintEvening, paintPalm } from "./horse-race-2d.js";

export class YardCanvas extends FlatStage {
  constructor(parent) {
    super(parent);
    this.horses = [];
    this.motes = [];
    this.mode = "yard";
    this.close = false;
  }

  setHorses(list) {
    const rand = seeded("pasture");
    this.horses = list.map(({ id, coat, groomed }, i) => ({ id, coat, groomed, i, at: (i % 4 + 0.5) / 4 + (rand() - 0.5) * 0.08, row: Math.floor(i / 4), facing: rand() < 0.5 ? -1 : 1, phase: rand() * 4, nod: 0 }));
    this.chosen = this.horses[0];
  }

  groomed(id, value) { const horse = this.horses.find((h) => h.id === id); if (horse) horse.groomed = value; }
  show(mode, id) { this.mode = mode; this.chosen = this.horses.find((h) => h.id === id) ?? this.horses[0]; this.close = false; }
  lookCloser(on) { this.close = on; }
  nod() { this.chosen.nod = 1; }

  brush(x, y) {
    const size = this.h * 0.36;
    const on = Math.abs(x - this.w / 2) < size * 1.2 && y > this.h * 0.86 - size * 2.1 && y < this.h * 0.86 - size * 0.8;
    if (on) this.motes.push({ x, y, t: 0 });
    return on;
  }

  brushAnywhere() { this.motes.push({ x: this.w / 2 + Math.sin(this.time * 7) * this.h * 0.25, y: this.h * 0.42, t: 0 }); }

  tags() { return this.horses.map((h) => ({ id: h.id, x: h.px ?? 0, y: h.py ?? 0, seen: h.px > 0 && h.px < this.w })); }

  paint(g, dt) {
    const { w, h } = this;
    const ground = h * (this.mode === "pasture" ? 0.4 : 0.66);
    paintEvening(g, w, ground, 0);
    for (const horse of this.horses) { horse.phase += dt / 5; horse.nod = Math.max(0, horse.nod - dt / 1.5); }
    if (this.mode === "pasture") this.pasture(g, ground);
    else this.barn(g, ground);
    if (this.mode === "yard" && this.chosen) {
      const horse = this.chosen;
      const size = h * 0.36;
      drawHorse(g, horse.coat, { x: w / 2 - size * 0.2, y: h * 0.9, size, gait: "stand", phase: horse.phase, look: Math.sin(this.time * 0.5) * 5 - 24 * Math.sin(horse.nod * Math.PI) });
      if (horse.groomed) this.sparkle(g, w / 2, h * 0.9 - size * 1.35, size);
    }
    this.motes = this.motes.filter((m) => (m.t += dt) < 0.9);
    for (const m of this.motes) { g.fillStyle = `rgba(236,214,180,${0.5 * (1 - m.t / 0.9)})`; g.beginPath(); g.arc(m.x, m.y - m.t * 26, 6 + m.t * 22, 0, 7); g.fill(); }
  }

  sparkle(g, x, y, size) {
    for (let i = 0; i < 5; i++) {
      const k = Math.max(0, Math.sin(this.time * 1.4 + i * 1.9)) ** 6;
      const [sx, sy, r] = [x + Math.cos(i * 2.3) * size * 0.8, y + Math.sin(i * 1.7) * size * 0.3, k * size * 0.07];
      g.fillStyle = "rgba(255,246,222,0.9)";
      g.beginPath(); g.moveTo(sx, sy - r); g.lineTo(sx + r * 0.25, sy); g.lineTo(sx, sy + r); g.lineTo(sx - r * 0.25, sy); g.fill();
      g.beginPath(); g.moveTo(sx - r, sy); g.lineTo(sx, sy + r * 0.25); g.lineTo(sx + r, sy); g.lineTo(sx, sy - r * 0.25); g.fill();
    }
  }

  barn(g, ground) {
    const { w, h } = this;
    const stalls = this.mode === "stalls";
    g.fillStyle = "#a48f85"; g.fillRect(0, ground, w, h - ground);
    const shown = stalls ? (w > 640 ? 8 : 4) : 5;
    const from = stalls && shown === 4 && this.chosen.i > 3 ? 4 : 0;
    const wide = w / shown;
    const top = ground - h * 0.5;
    g.fillStyle = "#a8553a"; g.beginPath(); g.moveTo(0, top); g.lineTo(w, top); g.lineTo(w, top - h * 0.12); g.lineTo(0, top - h * 0.12); g.fill();
    g.fillStyle = "#f0e2cb"; g.fillRect(0, top, w, ground - top);
    g.fillStyle = "#6b4027"; g.fillRect(0, top + h * 0.09, w, 5);
    for (const horse of this.horses) { horse.px = -1; }
    for (let i = 0; i < shown; i++) {
      const x = i * wide; const door = Math.min(wide * 0.72, h * 0.42); const left = x + (wide - door) / 2;
      g.fillStyle = "#3a2820"; g.fillRect(left, top + h * 0.1, door, ground - top - h * 0.1);
      const horse = stalls ? this.horses[from + i] : null;
      if (horse) {
        g.save();
        g.beginPath(); g.rect(left - door * 0.05, top, door * 1.1, ground - top - h * 0.17); g.clip();
        const size = Math.min(h * 0.3, door * 0.85);
        drawHorse(g, horse.coat, { x: x + wide / 2 - size * 0.95, y: ground + size * 0.1, size, gait: "stand", phase: horse.phase, look: -8 + Math.sin(this.time * 0.45 + i * 1.7) * 5, shadow: 0 });
        g.restore();
        horse.px = x + wide / 2; horse.py = top + h * 0.08;
      }
      const y = ground - h * 0.18;
      g.fillStyle = "#1f5c50"; g.fillRect(left, y, door, h * 0.18);
      g.strokeStyle = "#f0e2cb"; g.lineWidth = 4; g.strokeRect(left + 2, y + 2, door - 4, h * 0.18 - 4);
      g.beginPath(); g.moveTo(left, y); g.lineTo(left + door, ground); g.moveTo(left + door, y); g.lineTo(left, ground); g.stroke();
      const glow = g.createRadialGradient(x, top + h * 0.17, 0, x, top + h * 0.17, 34);
      glow.addColorStop(0, "rgba(255,226,170,0.95)"); glow.addColorStop(0.2, "rgba(255,200,120,0.5)"); glow.addColorStop(1, "rgba(255,180,90,0)");
      g.fillStyle = glow; g.fillRect(x - 34, top + h * 0.17 - 34, 68, 68);
    }
  }

  pasture(g, ground) {
    const { w, h } = this;
    const grass = g.createLinearGradient(0, ground, 0, h);
    grass.addColorStop(0, "#4b6a38"); grass.addColorStop(1, "#6d8b48");
    g.fillStyle = grass; g.fillRect(0, ground, w, h);
    paintPalm(g, w * 0.08, ground + 6, h * 0.34);
    paintPalm(g, w * 0.9, ground + 6, h * 0.3);
    g.fillStyle = "#f4eee6";
    g.fillRect(0, ground - 18, w, 4); g.fillRect(0, ground - 8, w, 3);
    for (let x = 10; x < w; x += 74) g.fillRect(x, ground - 20, 4, 26);
    const narrow = w < 640;
    for (const horse of [...this.horses].sort((a, b) => a.row - b.row)) {
      const chosen = this.close && horse === this.chosen;
      const size = h * (horse.row ? 0.16 : 0.115) * (narrow ? 0.7 : 1) * (chosen ? 1.3 : 1);
      const x = horse.at * w + Math.sin(this.time * 0.1 + horse.i) * 8;
      const y = h * (horse.row ? 0.86 : 0.6) + (horse.i % 2) * h * 0.05;
      const up = Math.sin(this.time * 0.2 + horse.i * 1.3) > 0.4;
      drawHorse(g, horse.coat, { x, y, size, gait: up ? "stand" : "graze", phase: horse.phase, facing: horse.facing });
      horse.px = x; horse.py = y - size * (up ? 2.5 : 1.95);
    }
  }
}
