/**
 * Everything that makes a hit feel like a hit: sparks, rising words, screen
 * shake, a white blink and a beat of stillness. All of it is decoration, so
 * reduced motion turns most of it off without touching the simulation.
 */
import { seeded } from "../../gfx/hash.js";
import { reducedMotion } from "../../settings.js";
import { FONT_UI, INK, TAU } from "./paint.js";

export class Fx {
  constructor(seed = 7) {
    this.rng = seeded(seed);
    this.calm = reducedMotion();
    this.bits = [];
    this.words = [];
    this.rings = [];
    this.power = 0;
    this.blink = 0;
    this.blinkColor = INK.cream;
    /** Seconds the simulation should stand still. */
    this.hold = 0;
  }

  between(a, b) { return a + this.rng() * (b - a); }

  burst(x, y, color, { count = 16, speed = 160, life = 0.6, size = 3, gravity = 260, spread = TAU, angle = 0, shape = "dot" } = {}) {
    const n = this.calm ? Math.ceil(count / 4) : count;
    const colors = Array.isArray(color) ? color : [color];
    for (let i = 0; i < n && this.bits.length < 420; i++) {
      const a = angle + (this.rng() - 0.5) * spread;
      const v = speed * this.between(0.35, 1);
      const span = life * this.between(0.6, 1.2);
      this.bits.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, gravity, life: span, span,
        size: size * this.between(0.6, 1.3), color: colors[i % colors.length], shape, turn: this.rng() * TAU, spin: this.between(-9, 9),
      });
    }
  }

  confetti(w, h) {
    this.burst(w * 0.5, h * 0.62, [INK.gold, INK.coral, INK.lagoon, INK.rose, INK.cream], { count: 90, speed: 620, life: 1.9, size: 6, gravity: 620, spread: 1.9, angle: -Math.PI / 2, shape: "paper" });
  }

  ring(x, y, color, { size = 40, life = 0.4 } = {}) {
    this.rings.push({ x, y, color, size, life, span: life });
  }

  word(text, x, y, { color = INK.gold, size = 18 } = {}) {
    this.words.push({ text, x, y, color, size, life: 0.9, span: 0.9 });
  }

  shake(power) { if (!this.calm) this.power = Math.max(this.power, power); }
  freeze(seconds) { if (!this.calm) this.hold = Math.max(this.hold, seconds); }
  flash(color = INK.cream, power = 0.5) { this.blinkColor = color; this.blink = this.calm ? power * 0.3 : power; }

  update(dt) {
    this.power = Math.max(0, this.power - this.power * 7 * dt - dt);
    this.blink = Math.max(0, this.blink - dt * 2.4);
    for (const b of this.bits) {
      b.life -= dt;
      b.vy += b.gravity * dt;
      b.vx *= 1 - dt * 1.2;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.turn += b.spin * dt;
    }
    for (const w of this.words) { w.life -= dt; w.y -= 34 * dt; }
    for (const r of this.rings) r.life -= dt;
    this.bits = this.bits.filter((b) => b.life > 0);
    this.words = this.words.filter((w) => w.life > 0);
    this.rings = this.rings.filter((r) => r.life > 0);
  }

  /** Shift the camera for this frame. */
  jolt(g) {
    if (this.power > 0.1) g.translate((this.rng() - 0.5) * this.power * 2, (this.rng() - 0.5) * this.power * 2);
  }

  clear() {
    for (const key of Object.keys(this)) if (Array.isArray(this[key])) this[key].length = 0;
  }

  draw(g) {
    for (const r of this.rings) {
      const t = 1 - r.life / r.span;
      g.globalAlpha = 1 - t;
      g.strokeStyle = r.color;
      g.lineWidth = 5 * (1 - t) + 0.5;
      g.beginPath();
      g.arc(r.x, r.y, r.size * (0.25 + 0.75 * Math.sqrt(t)), 0, TAU);
      g.stroke();
    }
    for (const b of this.bits) {
      g.globalAlpha = Math.min(1, (b.life / b.span) * 1.8);
      g.fillStyle = b.color;
      if (b.shape === "paper") {
        g.save();
        g.translate(b.x, b.y);
        g.rotate(b.turn);
        g.fillRect(-b.size, (-b.size / 2) * Math.cos(b.turn * 2), b.size * 2, b.size * Math.cos(b.turn * 2));
        g.restore();
      } else {
        g.beginPath();
        g.arc(b.x, b.y, b.size * (0.4 + 0.6 * (b.life / b.span)), 0, TAU);
        g.fill();
      }
    }
    for (const w of this.words) {
      g.globalAlpha = Math.min(1, (w.life / w.span) * 2.2);
      g.font = `800 ${w.size}px ${FONT_UI}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.lineWidth = w.size * 0.22;
      g.lineJoin = "round";
      g.strokeStyle = "rgba(12, 6, 18, 0.75)";
      g.strokeText(w.text, w.x, w.y);
      g.fillStyle = w.color;
      g.fillText(w.text, w.x, w.y);
    }
    g.globalAlpha = 1;
  }

  veil(g, w, h) {
    if (this.blink <= 0) return;
    g.globalAlpha = Math.min(0.8, this.blink);
    g.fillStyle = this.blinkColor;
    g.fillRect(0, 0, w, h);
    g.globalAlpha = 1;
  }
}
