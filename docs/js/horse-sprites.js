/**
 * Horses and riders drawn on a 2D canvas, side-on, from the same skeleton the 3D
 * models use (gfx/horse-rig.js). Used wherever WebGL is not: saddlecloths and
 * portraits, and the race and arena views on machines without it.
 */
import { COATS, poseHorse, REST, SEATS } from "./gfx/horse-rig.js";

export const HORSE_GALLOP_FRAME_COUNT = 6;
export const HORSE_GALLOP_W = 48;
export const HORSE_GALLOP_H = 32;

export const HORSE_SPRITE_ROSTER = [
  { id: "black", label: "Black" },
  { id: "tan", label: "Buckskin" },
  { id: "grey", label: "Grey" },
  { id: "chestnut", label: "Chestnut" },
  { id: "light_brown", label: "Light bay" },
  { id: "dark_brown", label: "Dark bay" },
  { id: "bay", label: "Bay" },
  { id: "dapple", label: "Dapple grey" },
];
export const HORSE_SPRITE_COUNT = HORSE_SPRITE_ROSTER.length;

/** Saddlecloth colours follow the North American standard, one to eight. */
export const JOCKEY_SILKS = [
  { name: "Red", cloth: "#c4283a", ink: "#ffffff", cap: "#c4283a", shirt: "#c4283a", sleeves: "#fff4e0", pants: "#f7f1e6", trim: "#fff4e0" },
  { name: "White", cloth: "#f5f1e8", ink: "#1c1420", cap: "#2c4f9e", shirt: "#f5f1e8", sleeves: "#2c4f9e", pants: "#f7f1e6", trim: "#2c4f9e" },
  { name: "Blue", cloth: "#2458a8", ink: "#ffffff", cap: "#f0c04a", shirt: "#2458a8", sleeves: "#f0c04a", pants: "#f7f1e6", trim: "#f0c04a" },
  { name: "Yellow", cloth: "#f0c338", ink: "#1c1420", cap: "#1c1420", shirt: "#f0c338", sleeves: "#1c1420", pants: "#f7f1e6", trim: "#1c1420" },
  { name: "Green", cloth: "#1f7a4c", ink: "#ffffff", cap: "#f3e6cd", shirt: "#1f7a4c", sleeves: "#1f7a4c", pants: "#f7f1e6", trim: "#f3e6cd" },
  { name: "Black", cloth: "#1c1820", ink: "#f0c338", cap: "#f7669a", shirt: "#1c1820", sleeves: "#f7669a", pants: "#f7f1e6", trim: "#f7669a" },
  { name: "Orange", cloth: "#e8722c", ink: "#1c1420", cap: "#e8722c", shirt: "#e8722c", sleeves: "#3a2360", pants: "#f7f1e6", trim: "#3a2360" },
  { name: "Pink", cloth: "#ee8fae", ink: "#1c1420", cap: "#34c3bf", shirt: "#ee8fae", sleeves: "#34c3bf", pants: "#f7f1e6", trim: "#34c3bf" },
];
/** Dark coats for the arena; the number cloth stays white. */
export const ARENA_DRESS = {
  dressage: { name: "Tailcoat", cloth: "#f5f1e8", ink: "#1c1420", cap: "#17131c", shirt: "#1d2238", sleeves: "#1d2238", pants: "#f7f1e6", trim: "#f5f1e8" },
  jump: { name: "Hunt coat", cloth: "#f5f1e8", ink: "#1c1420", cap: "#1b1720", shirt: "#8c2036", sleeves: "#8c2036", pants: "#f7f1e6", trim: "#e2ac4a" },
};

export const getJockeySilks = (horseNumber) => JOCKEY_SILKS[(horseNumber - 1) % JOCKEY_SILKS.length];
const SPRITE_BY_ID = Object.fromEntries(HORSE_SPRITE_ROSTER.map((s) => [s.id, s]));
export const getHorseSprite = (spriteId) => SPRITE_BY_ID[spriteId] ?? HORSE_SPRITE_ROSTER[0];
export const getHorseAnimationFrameCount = (animation = "walk") => (animation === "gallop" ? HORSE_GALLOP_FRAME_COUNT : 8);

export function assignHorseSprites(count, startOffset = 0) {
  return Array.from({ length: count }, (_, i) => HORSE_SPRITE_ROSTER[(startOffset + i) % HORSE_SPRITE_COUNT].id);
}

// ── Drawing ───────────────────────────────────────────────────────────────────

const css = (hex, k = 1) => {
  const part = (shift) => Math.max(0, Math.min(255, Math.round(((hex >> shift) & 255) * k)));
  return `rgb(${part(16)},${part(8)},${part(0)})`;
};

/** Outline of the body and neck: x, y and how much each point follows trunk, neck1, neck2. */
const OUTLINE = [
  [-0.83, 1.22, 1], [-0.81, 1.36, 1], [-0.73, 1.47, 1], [-0.58, 1.555, 1], [-0.4, 1.575, 1], [-0.18, 1.53, 1], [0.02, 1.505, 1],
  [0.2, 1.53, 1], [0.35, 1.6, 1], [0.48, 1.625, 0.6, 0.4], [0.62, 1.71, 0.1, 0.9], [0.78, 1.83, 0, 0.5, 0.5], [0.93, 1.935, 0, 0, 1],
  [1.05, 2.0, 0, 0, 1], [1.14, 1.9, 0, 0, 1], [1.07, 1.74, 0, 0, 1], [0.95, 1.6, 0, 0.3, 0.7], [0.86, 1.47, 0, 0.9, 0.1], [0.81, 1.34, 0.4, 0.6],
  [0.79, 1.2, 0.9, 0.1], [0.74, 1.06, 1], [0.6, 0.95, 1], [0.35, 0.915, 1], [0.05, 0.94, 1], [-0.2, 0.99, 1], [-0.38, 1.05, 1], [-0.6, 1.0, 1], [-0.77, 1.08, 1],
];
/** Outline of the head, along the face from the poll and out from it. */
const HEAD = [[-0.03, 0.06], [0.03, 0.1], [0.14, 0.1], [0.28, 0.072], [0.42, 0.06], [0.52, 0.055], [0.575, 0.02], [0.57, -0.035], [0.52, -0.06], [0.45, -0.06], [0.36, -0.062], [0.27, -0.095], [0.17, -0.14], [0.07, -0.13], [-0.02, -0.06]];

function frameOf(pose) {
  const turn = (angle, [px, py], [ox, oy]) => ([x, y]) => {
    const c = Math.cos(angle); const s = Math.sin(angle);
    return [ox + (x - px) * c - (y - py) * s, oy + (x - px) * s + (y - py) * c];
  };
  const p = pose.points;
  return {
    trunk: turn(pose.trunk, REST.trunk, [0, REST.trunk[1] + pose.height]),
    neck1: turn(pose.neck1, REST.neck1, p.neck1),
    neck2: turn(pose.neck2, REST.neck2, p.neck2),
    head: turn(pose.head, REST.head, p.head),
  };
}

/** Closed smooth curve through points. */
function blob(g, points) {
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  g.beginPath();
  g.moveTo(...mid(points.at(-1), points[0]));
  points.forEach((p, i) => g.quadraticCurveTo(...p, ...mid(p, points[(i + 1) % points.length])));
  g.closePath();
}

/** A limb: discs of changing size joined by their tangents. */
function limb(g, stops) {
  stops.forEach(([x, y, r], i) => {
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
    if (!i) return;
    const [ax, ay, ar] = stops[i - 1];
    const a = Math.atan2(y - ay, x - ax) + Math.PI / 2;
    const c = Math.cos(a); const s = Math.sin(a);
    g.beginPath();
    g.moveTo(ax + c * ar, ay + s * ar);
    g.lineTo(x + c * r, y + s * r);
    g.lineTo(x - c * r, y - s * r);
    g.lineTo(ax - c * ar, ay - s * ar);
    g.fill();
  });
}

function drawLeg(g, coat, joints, top, hind, far) {
  const k = far ? 0.62 : 1;
  const [a, b, c, d] = joints;
  const half = ([x1, y1], [x2, y2], t) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t];
  const fill = g.createLinearGradient(0, top[1], 0, 0);
  fill.addColorStop(0, css(coat.body, k));
  fill.addColorStop(0.42, css(coat.body, k * 0.94));
  fill.addColorStop(0.68, css(coat.points, k));
  if (coat.socks) { fill.addColorStop(0.8, css(coat.points, k)); fill.addColorStop(0.83, css(0xf1ebe0, k)); }
  g.fillStyle = fill;
  if (hind) limb(g, [[...top, 0.2], [...half(top, a, 0.7), 0.165], [...a, 0.12], [...half(a, b, 0.5), 0.078], [...b, 0.054], [...half(b, c, 0.4), 0.037], [...c, 0.041], [...d, 0.034]]);
  else limb(g, [[...top, 0.15], [...a, 0.105], [...half(a, b, 0.5), 0.07], [...b, 0.05], [...half(b, c, 0.5), 0.034], [...c, 0.04], [...d, 0.034]]);
  // Hoof: a wedge under the pastern, square to it.
  const angle = Math.atan2(d[1] - c[1], d[0] - c[0]) + 0.92;
  g.save();
  g.translate(...d);
  g.rotate(angle);
  g.fillStyle = css(coat.hoof, k);
  g.beginPath();
  g.moveTo(-0.035, 0.03); g.lineTo(0.03, 0.03); g.lineTo(0.075, -0.05); g.lineTo(-0.05, -0.05);
  g.closePath();
  g.fill();
  g.restore();
}

function drawTail(g, coat, pose, phase) {
  const [x, y] = pose.points.dock;
  const lift = pose.tail;
  const reach = 0.86;
  g.fillStyle = css(coat.hair);
  for (const [offset, width, k] of [[0.1, 0.07, 0.75], [0, 0.1, 1], [-0.12, 0.06, 1.25]]) {
    const angle = -Math.PI / 2 - lift + offset + Math.sin(phase * 6.28 + offset * 9) * 0.05;
    const tip = [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach];
    const bow = [x - 0.16 - lift * 0.14, y + 0.04 + lift * 0.1];
    g.fillStyle = css(coat.hair, k);
    g.beginPath();
    g.moveTo(x + 0.02, y + 0.05);
    g.bezierCurveTo(bow[0], bow[1] + 0.05, tip[0] - width, tip[1] + 0.34, ...tip);
    g.bezierCurveTo(tip[0] + width * 1.6, tip[1] + 0.36, x + width * 0.6, y - 0.28, x + 0.03, y - 0.06);
    g.fill();
  }
}

function drawHead(g, coat, frame, pose) {
  const angle = Math.atan2(REST.muzzle[1] - REST.head[1], REST.muzzle[0] - REST.head[0]) + pose.head;
  const [px, py] = pose.points.head;
  const c = Math.cos(angle); const s = Math.sin(angle);
  const at = ([a, out]) => [px + a * c - out * s, py + a * s + out * c];
  g.fillStyle = css(coat.body, 0.8);
  g.beginPath(); g.moveTo(...at([0.01, 0.07])); g.quadraticCurveTo(...at([-0.12, 0.13]), ...at([-0.15, 0.2])); g.quadraticCurveTo(...at([-0.02, 0.2]), ...at([0.05, 0.09])); g.fill();
  const face = g.createLinearGradient(...at([0, 0]), ...at([0.57, 0]));
  face.addColorStop(0, css(coat.body)); face.addColorStop(0.55, css(coat.body)); face.addColorStop(0.95, css(coat.muzzle));
  g.fillStyle = face;
  blob(g, HEAD.map(at));
  g.fill();
  if (coat.blaze !== "none") {
    g.fillStyle = "#f4eee4";
    const w = coat.blaze === "blaze" ? 0.03 : 0.014;
    const [from, to] = coat.blaze === "star" ? [0.12, 0.2] : [0.1, 0.46];
    blob(g, [at([from, 0.1]), at([to, 0.062]), at([to, 0.062 - w * 0.6]), at([from + 0.02, 0.1 - w])]);
    g.fill();
  }
  g.fillStyle = css(coat.body, 1.08);
  g.beginPath(); g.moveTo(...at([0.05, 0.08])); g.quadraticCurveTo(...at([-0.09, 0.14]), ...at([-0.11, 0.23])); g.quadraticCurveTo(...at([0.03, 0.21]), ...at([0.09, 0.09])); g.fill();
  g.fillStyle = "#120c0c";
  const eye = at([0.17, 0.045]);
  g.beginPath(); g.ellipse(...eye, 0.024, 0.018, angle, 0, 7); g.fill();
  g.beginPath(); g.ellipse(...at([0.525, 0.012]), 0.02, 0.012, angle + 0.6, 0, 7); g.fill();
  g.fillStyle = "rgba(255,255,255,0.85)";
  g.beginPath(); g.arc(eye[0] + 0.006, eye[1] + 0.008, 0.005, 0, 7); g.fill();
  return at;
}

function drawMane(g, coat, frame, flow, phase) {
  const crest = OUTLINE.slice(9, 14).map((p) => bend(frame, p));
  g.fillStyle = css(coat.hair);
  g.beginPath();
  g.moveTo(...crest[0]);
  crest.forEach(([x, y]) => g.lineTo(x, y + 0.02));
  for (let i = crest.length - 1; i >= 0; i--) {
    const [x, y] = crest[i];
    const wave = Math.sin(phase * 6.28 + i * 1.3) * 0.03;
    g.lineTo(x - 0.05 - flow * 0.14, y - 0.15 + flow * (0.12 + wave));
    if (i) g.lineTo(x - 0.07 - flow * 0.03, y - 0.09 + flow * 0.05);
  }
  g.closePath();
  g.fill();
}

function bend(frame, [x, y, t = 0, a = 0, b = 0]) {
  let out = [0, 0];
  for (const [w, move] of [[t, frame.trunk], [a, frame.neck1], [b, frame.neck2]]) {
    if (!w) continue;
    const p = move([x, y]);
    out = [out[0] + p[0] * w, out[1] + p[1] * w];
  }
  return out;
}

function drawRider(g, seat, silks, frame, headAt) {
  const j = Object.fromEntries(Object.entries(SEATS[seat]).map(([k, p]) => [k, frame.trunk(p)]));
  const line = (stops) => limb(g, stops);
  g.strokeStyle = "#1a1210";
  g.lineWidth = 0.016;
  g.beginPath(); g.moveTo(...j.hand); g.lineTo(...headAt([0.5, -0.04])); g.stroke();
  g.fillStyle = "#17120f"; line([[...j.knee, 0.06], [...j.foot, 0.045], [j.foot[0] + 0.14, j.foot[1] - 0.02, 0.034]]);
  g.fillStyle = silks.pants; line([[...j.hip, 0.13], [...j.knee, 0.072]]);
  g.fillStyle = silks.shirt; line([[...j.hip, 0.115], [...j.shoulder, 0.125]]);
  g.fillStyle = silks.sleeves; line([[...j.shoulder, 0.085], [...j.elbow, 0.055], [...j.hand, 0.036]]);
  g.fillStyle = "#e2b48e"; line([[...j.head, 0.085]]); line([[...j.hand, 0.034]]);
  g.fillStyle = silks.cap;
  g.beginPath(); g.arc(j.head[0] - 0.005, j.head[1] + 0.025, 0.108, -0.15, Math.PI + 0.25); g.lineTo(j.head[0] + 0.17, j.head[1] + 0.01); g.fill();
}

/**
 * Draw one horse.
 * @param {CanvasRenderingContext2D} g
 * @param {string} coatId
 * @param {{ x: number, y: number, size: number, gait?: string, phase?: number, facing?: 1|-1, seat?: string|null,
 *   silks?: object, number?: number|null, shadow?: number, pose?: object }} spec
 *   `x, y` is the ground under the horse and `size` pixels to the metre (a horse is about 2.4 long).
 */
export function drawHorse(g, coatId, { x, y, size, gait = "stand", phase = 0, facing = 1, seat = null, silks = JOCKEY_SILKS[0], number = null, shadow = 0.3, ...options }) {
  const coat = COATS[coatId] ?? COATS.bay;
  const pose = poseHorse(gait, phase, options);
  const frame = frameOf(pose);
  g.save();
  g.translate(x, y);
  if (shadow) {
    g.fillStyle = `rgba(10,5,14,${shadow})`;
    g.beginPath(); g.ellipse(0, 0, size * 0.98, size * 0.1, 0, 0, 7); g.fill();
  }
  g.scale(size * facing, -size);
  g.lineJoin = "round";
  const tops = { F: frame.trunk([0.5, 1.26]), H: frame.trunk([-0.52, 1.28]) };
  drawLeg(g, coat, pose.points.RH, tops.H, true, true);
  drawLeg(g, coat, pose.points.RF, tops.F, false, true);
  drawTail(g, coat, pose, phase);
  const body = g.createLinearGradient(0, 1.72, 0, 0.9);
  body.addColorStop(0, css(coat.light, 1.06)); body.addColorStop(0.32, css(coat.body)); body.addColorStop(0.75, css(coat.body, 0.86)); body.addColorStop(1, css(coat.body, 0.6));
  g.fillStyle = body;
  blob(g, OUTLINE.map((p) => bend(frame, p)));
  g.fill();
  if (coat.dapple) {
    g.fillStyle = css(coat.light, 1.1);
    g.globalAlpha = 0.35;
    for (let i = 0; i < 26; i++) {
      const [dx, dy] = frame.trunk([-0.66 + (i * 0.37) % 1.2, 1.08 + (i * 0.23) % 0.38]);
      g.beginPath(); g.ellipse(dx, dy, 0.035, 0.026, 0, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  }
  drawLeg(g, coat, pose.points.LH, tops.H, true, false);
  drawLeg(g, coat, pose.points.LF, tops.F, false, false);
  // Light along the back, haunch and shoulder.
  for (const [cx, cy, w, h, a] of [[-0.5, 1.4, 0.26, 0.14, 0.2], [0.05, 1.38, 0.42, 0.11, -0.05], [0.52, 1.32, 0.13, 0.24, -0.5]]) {
    g.save();
    g.translate(...frame.trunk([cx, cy]));
    g.rotate(a + pose.trunk);
    g.scale(w, h);
    const sheen = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    sheen.addColorStop(0, css(coat.light, 1.4));
    sheen.addColorStop(1, "rgba(0,0,0,0)");
    g.globalAlpha = 0.34;
    g.fillStyle = sheen;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  }
  const flow = Math.min(1, Math.max(0, pose.tail / 1.1));
  const headAt = drawHead(g, coat, frame, pose);
  drawMane(g, coat, frame, flow, phase);
  if (seat) {
    g.fillStyle = silks.cloth;
    const cloth = [[-0.2, 1.56], [0.3, 1.6], [0.36, 1.22], [-0.14, 1.18]].map(frame.trunk);
    g.beginPath(); cloth.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fill();
    if (number != null) {
      g.save();
      g.translate(...frame.trunk([0.03, 1.36]));
      g.scale(facing / 100, -1 / 100);
      g.fillStyle = silks.ink;
      g.font = '800 26px "Figtree Variable", Figtree, system-ui, sans-serif';
      g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(String(number), 0, 0);
      g.restore();
    }
    g.strokeStyle = "#2a1712"; g.lineWidth = 0.018;
    g.beginPath(); g.moveTo(...headAt([0.05, 0.1])); g.lineTo(...headAt([0.12, -0.13])); g.moveTo(...headAt([0.4, 0.062])); g.lineTo(...headAt([0.4, -0.062])); g.moveTo(...headAt([0.07, 0.02])); g.lineTo(...headAt([0.5, -0.045])); g.stroke();
    drawRider(g, seat, silks, frame, headAt);
  }
  g.restore();
}

/**
 * One frame of a stock animation in a 48 by 32 cell, scaled up. Contexts that
 * cannot draw paths get a plain silhouette in the coat's colours.
 */
export function drawHorseSprite(ctx, spriteId, { scale = 2, frame = 0, animation = "walk", offsetX = 0, offsetY = 0, clear = offsetX === 0 && offsetY === 0, jockeySilks = null, number = null } = {}) {
  if (clear && ctx.canvas) ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  if (!ctx.beginPath) {
    const coat = COATS[spriteId] ?? COATS.bay;
    for (const [color, ...box] of [[coat.body, 12, 11, 20, 8], [coat.body, 30, 5, 5, 9], [coat.body, 33, 4, 8, 4], [coat.points, 13, 19, 2, 10], [coat.points, 28, 19, 2, 10], [coat.hair, 8, 11, 4, 9]]) {
      ctx.fillStyle = css(color);
      ctx.fillRect(...box.map((v, i) => (v + (i === 0 ? offsetX : i === 1 ? offsetY : 0)) * scale));
    }
    return;
  }
  drawHorse(ctx, spriteId, {
    x: (offsetX + 22) * scale, y: (offsetY + 30.5) * scale, size: 13.4 * scale,
    gait: animation === "idle" ? "stand" : animation, phase: frame / getHorseAnimationFrameCount(animation),
    seat: jockeySilks ? "race" : null, silks: jockeySilks ?? undefined, number,
  });
}

/** A still portrait of a horse, sharp on high-density screens. */
export function createHorseSpriteCanvas(spriteId, { size = 80, frame = 0, animation = "stand", horseNumber = null, withJockey = false } = {}) {
  const scale = (size / HORSE_GALLOP_W) * Math.min(2, globalThis.devicePixelRatio || 1);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(HORSE_GALLOP_W * scale);
  canvas.height = Math.round(HORSE_GALLOP_H * scale);
  canvas.style.width = `${size}px`;
  canvas.className = "horse-sprite-canvas";
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", `${getHorseSprite(spriteId).label} horse`);
  drawHorseSprite(canvas.getContext("2d"), spriteId, { scale, frame, animation, jockeySilks: withJockey ? getJockeySilks(horseNumber ?? 1) : null, number: horseNumber });
  return canvas;
}
