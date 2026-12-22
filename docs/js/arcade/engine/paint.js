/** Canvas drawing shared by the cabinets, the stage and the drive. */

export const INK = {
  night: "#0c0812", plum: "#1b1026", plum2: "#2d1b3d", plum3: "#40284f", mauve: "#5b3c69",
  brassDark: "#5d3a12", brassLow: "#a06e23", brass: "#e2ac4a", gold: "#ffd98a", cream: "#fff0cd",
  coral: "#ff7a5c", rose: "#f7669a", lagoon: "#34c3bf", aqua: "#8ee9df", win: "#6fe39a", loss: "#ff8a7d",
};
export const FONT_UI = '"Figtree Variable", "Figtree", system-ui, sans-serif';
export const FONT_SIGN = '"Yellowtail", "Brush Script MT", cursive';
export const FONT_NAME = '"Marcellus", "Palatino Linotype", serif';

export const TAU = Math.PI * 2;
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const wrap = (v, size) => ((v % size) + size) % size;

export function rgba(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** Mix two #rrggbb colours. */
export function mix(a, b, t) {
  const x = parseInt(a.slice(1), 16);
  const y = parseInt(b.slice(1), 16);
  const part = (shift) => Math.round(lerp((x >> shift) & 255, (y >> shift) & 255, t));
  return `#${((1 << 24) | (part(16) << 16) | (part(8) << 8) | part(0)).toString(16).slice(1)}`;
}

export function vertical(g, y0, y1, ...stops) {
  const fill = g.createLinearGradient(0, y0, 0, y1);
  stops.forEach((stop, i) => fill.addColorStop(Array.isArray(stop) ? stop[0] : i / (stops.length - 1), Array.isArray(stop) ? stop[1] : stop));
  return fill;
}

export function box(g, x, y, w, h, r, fill) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
}

export function disc(g, x, y, r, fill) {
  g.beginPath();
  g.arc(x, y, Math.max(0, r), 0, TAU);
  if (fill) { g.fillStyle = fill; g.fill(); }
}

export function poly(g, points, fill) {
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
}

/** A soft pool of light. */
export function pool(g, x, y, r, color, alpha = 0.5) {
  const light = g.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, rgba(color, alpha));
  light.addColorStop(0.45, rgba(color, alpha * 0.32));
  light.addColorStop(1, rgba(color, 0));
  g.fillStyle = light;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

export function write(g, str, x, y, { size = 16, color = INK.cream, align = "center", weight = 700, font = FONT_UI, glow = null, base = "middle" } = {}) {
  g.save();
  g.font = `${weight} ${size}px ${font}`;
  g.textAlign = align;
  g.textBaseline = base;
  if (glow) { g.shadowColor = glow; g.shadowBlur = size * 0.7; }
  g.fillStyle = color;
  g.fillText(str, x, y);
  g.restore();
}

/** Neon tube: a wide soft stroke, a coloured tube and a hot core over the current path. */
export function tube(g, color, width = 3, lit = 1) {
  g.save();
  g.lineCap = "round";
  g.lineJoin = "round";
  if (lit > 0) {
    g.shadowColor = color;
    g.shadowBlur = width * 5 * lit;
  }
  g.strokeStyle = lit > 0 ? color : mix(color, "#201527", 0.72);
  g.lineWidth = width;
  g.stroke();
  g.shadowBlur = 0;
  if (lit > 0) {
    g.strokeStyle = rgba("#fff6e2", 0.85 * lit);
    g.lineWidth = width * 0.38;
    g.stroke();
  }
  g.restore();
}

export function neon(g, str, x, y, { size = 30, color = INK.rose, font = FONT_SIGN, align = "center", weight = 400, lit = 1 } = {}) {
  g.save();
  g.font = `${weight} ${size}px ${font}`;
  g.textAlign = align;
  g.textBaseline = "middle";
  g.lineJoin = "round";
  if (lit > 0) { g.shadowColor = color; g.shadowBlur = size * 0.55 * lit; }
  g.fillStyle = lit > 0 ? mix(color, "#fff6e2", 0.62) : mix(color, "#201527", 0.7);
  g.strokeStyle = lit > 0 ? color : mix(color, "#201527", 0.8);
  g.lineWidth = size * 0.07;
  g.strokeText(str, x, y);
  g.shadowBlur = 0;
  g.fillText(str, x, y);
  g.restore();
}

/** A casino chip seen from above. */
export function chip(g, x, y, r, color, turn = 0) {
  g.save();
  g.translate(x, y);
  disc(g, r * 0.08, r * 0.16, r, "rgba(0, 0, 0, 0.35)");
  disc(g, 0, 0, r, mix(color, "#000000", 0.25));
  g.rotate(turn);
  g.fillStyle = "#fff4dc";
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, r, (i * TAU) / 6 - 0.2, (i * TAU) / 6 + 0.2);
    g.fill();
  }
  disc(g, 0, 0, r * 0.72, color);
  g.strokeStyle = "rgba(255, 244, 220, 0.65)";
  g.lineWidth = r * 0.07;
  disc(g, 0, 0, r * 0.62);
  g.stroke();
  g.restore();
}

export const SUITS = ["heart", "spade", "diamond", "club"];

/** Path of a card suit centred on 0,0 inside a box of side s. */
export function suitPath(g, suit, s) {
  const h = s / 2;
  g.beginPath();
  if (suit === "diamond") {
    g.moveTo(0, -h); g.quadraticCurveTo(h * 0.28, -h * 0.3, h * 0.78, 0); g.quadraticCurveTo(h * 0.28, h * 0.3, 0, h);
    g.quadraticCurveTo(-h * 0.28, h * 0.3, -h * 0.78, 0); g.quadraticCurveTo(-h * 0.28, -h * 0.3, 0, -h);
  } else if (suit === "club") {
    g.arc(0, -h * 0.42, h * 0.45, 0, TAU);
    g.moveTo(-h * 0.02, h * 0.2); g.arc(-h * 0.48, h * 0.2, h * 0.45, 0, TAU);
    g.moveTo(h * 0.93, h * 0.2); g.arc(h * 0.48, h * 0.2, h * 0.45, 0, TAU);
    g.moveTo(-h * 0.1, -h * 0.1); g.lineTo(-h * 0.3, h); g.lineTo(h * 0.3, h); g.lineTo(h * 0.1, -h * 0.1);
  } else {
    const up = suit === "spade" ? -1 : 1;
    g.moveTo(0, h * 0.92 * up);
    g.bezierCurveTo(-h * 0.5, h * 0.45 * up, -h, h * 0.1 * up, -h, -h * 0.36 * up);
    g.bezierCurveTo(-h, -h * 1.02 * up, -h * 0.16, -h * 1.02 * up, 0, -h * 0.42 * up);
    g.bezierCurveTo(h * 0.16, -h * 1.02 * up, h, -h * 1.02 * up, h, -h * 0.36 * up);
    g.bezierCurveTo(h, h * 0.1 * up, h * 0.5, h * 0.45 * up, 0, h * 0.92 * up);
    if (suit === "spade") { g.moveTo(0, h * 0.2); g.lineTo(-h * 0.32, h); g.lineTo(h * 0.32, h); }
  }
  g.closePath();
}

export function palm(g, x, y, s, { trunk = "#2a1a30", leaf = "#1d4a48", sway = 0 } = {}) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.strokeStyle = trunk;
  g.lineWidth = 5;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(5, -40, sway * 10, -84);
  g.stroke();
  g.translate(sway * 10, -84);
  g.fillStyle = leaf;
  for (const a of [-2.7, -2.15, -1.57, -1, -0.45, 0.12, 3.02]) {
    g.save();
    g.rotate(a + sway * 0.12);
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(22, -9, 42, 7);
    g.quadraticCurveTo(22, 3, 0, 5);
    g.fill();
    g.restore();
  }
  g.restore();
}

/**
 * Bitmaps drawn once at the screen's own resolution and reused every frame, so
 * glow and gradients cost nothing. `sprites.at(scale)` forgets them on resize.
 */
export class Sprites {
  constructor() {
    this.scale = 1;
    this.kept = new Map();
  }

  at(scale) {
    if (Math.abs(scale - this.scale) < 0.01) return;
    this.scale = scale;
    this.forget();
  }

  forget() { this.kept.clear(); }

  /** Blit `key` with its middle at x,y; `paint(g)` draws it around 0,0 the first time. */
  put(g, key, x, y, w, h, paint, { turn = 0, sx = 1, sy = 1, alpha = 1 } = {}) {
    let art = this.kept.get(key);
    if (!art) {
      art = bitmap(w * this.scale, h * this.scale);
      if (!art) return;
      const b = art.getContext("2d");
      b.scale(this.scale, this.scale);
      b.translate(w / 2, h / 2);
      paint(b);
      this.kept.set(key, art);
    }
    if (!turn && sx === 1 && sy === 1 && alpha === 1) { g.drawImage(art, x - w / 2, y - h / 2, w, h); return; }
    g.save();
    g.globalAlpha *= alpha;
    g.translate(x, y);
    if (turn) g.rotate(turn);
    g.scale(sx, sy);
    g.drawImage(art, -w / 2, -h / 2, w, h);
    g.restore();
  }

  /** A full-screen layer drawn from the top-left corner. */
  layer(g, key, w, h, paint) {
    this.put(g, key, w / 2, h / 2, w, h, (b) => { b.translate(-w / 2, -h / 2); paint(b); });
  }
}

export function bitmap(w, h) {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  if (!canvas.getContext) return null;
  canvas.width = Math.max(1, Math.ceil(w));
  canvas.height = Math.max(1, Math.ceil(h));
  return canvas;
}
