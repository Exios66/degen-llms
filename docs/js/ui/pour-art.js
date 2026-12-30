/**
 * The glass you fill yourself: a still of the empty glass over a painted drink
 * that rises, blends and catches the light, under a bottle that tips to pour.
 */
import { DRINKS, POURERS, recipeOf } from "./drink-art.js";
import { DRINK_VIEW, GLASSES, POUR_VIEW, filledProfile, radiusAt, smoothProfile } from "./glass-shapes.js";
import { preloadStill } from "./table-stills.js";
import { el } from "./shell.js";

/** The painting is larger than the glass's own frame, to leave room for the bottle above it. */
const SHEET = { left: -70, top: -190, width: 660, height: 690 };
const SCALE = 1.6;
const TAU = Math.PI * 2;

const { unit, floor, tilt } = DRINK_VIEW;
const middle = DRINK_VIEW.width / 2;
const FLAT = Math.sin(tilt);
const RISE = Math.cos(tilt) * unit;
const heightOf = (y) => floor - y * RISE;

const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const WHITE = [255, 250, 238];

/** The pictures a drink needs, fetched ahead of the first pour. */
export function readyPour(id) {
  for (const { key } of recipeOf(id)) preloadStill(`pour-${key}`);
  preloadStill(`glass-${DRINKS[id].glass}`);
}

/**
 * @param {string} id
 * @returns {{ node: HTMLElement, paint: (state: { layers: { color: string, amount: number }[], mark: number | null, pour: string | null, tip: number, time: number }) => void }}
 *   `pour` is the ingredient whose bottle is over the glass, `tip` how far it is tipped, 0 to 1
 */
export function pourPainter(id) {
  const { glass: kind } = DRINKS[id];
  const shape = GLASSES[kind];
  const inside = smoothProfile(kind);
  const [rimR, rimY] = inside.at(-1);
  const depth = shape.brim - shape.base;
  const mouth = [middle + 10, heightOf(rimY) - rimR * unit * FLAT - 34];
  const canvas = el("canvas", { className: "pour-sheet", width: SHEET.width * SCALE, height: SHEET.height * SCALE, "aria-hidden": "true" });
  const place = (n, of) => `${((n / of) * 100).toFixed(2)}%`;
  Object.assign(canvas.style, { left: place(SHEET.left, DRINK_VIEW.width), top: place(SHEET.top, DRINK_VIEW.height), width: place(SHEET.width, DRINK_VIEW.width) });
  const ctx = canvas.getContext("2d");
  let last = null;

  const picture = (name) => {
    const image = preloadStill(name);
    if (image.complete && image.naturalWidth) return image;
    image.addEventListener("load", () => { if (last && canvas.isConnected) paint(last); }, { once: true });
    return null;
  };
  const ring = (y, r, from = 0, to = TAU) => { ctx.beginPath(); ctx.ellipse(middle, heightOf(y), r * unit, r * unit * FLAT, 0, from, to); };

  /** The drink's outline: its two sides, closed underneath by the near half of its rings. */
  function body(top) {
    const side = filledProfile(inside, top);
    const outline = new Path2D();
    side.forEach(([r, y], i) => outline[i ? "lineTo" : "moveTo"](middle - r * unit, heightOf(y)));
    [...side].reverse().forEach(([r, y]) => outline.lineTo(middle + r * unit, heightOf(y)));
    for (const [r, y] of side) if (r > 0.02) { const one = new Path2D(); one.ellipse(middle, heightOf(y), r * unit, r * unit * FLAT, 0, 0, Math.PI); outline.addPath(one); }
    return outline;
  }

  function drinkIn(layers, time) {
    const total = layers.reduce((sum, layer) => sum + layer.amount, 0);
    if (total <= 0) return shape.base;
    const top = shape.base + depth * total;
    const [y0, y1] = [heightOf(shape.base) + 8, heightOf(top)];
    const outline = body(top);
    const r = radiusAt(inside, top);
    ctx.save();
    ctx.clip(outline);
    const blend = ctx.createLinearGradient(0, y0, 0, y1);
    let at = 0;
    layers.forEach(({ color, amount }, i) => {
      const soft = Math.min(0.05, amount / 3) / total;
      const c = channels(color);
      blend.addColorStop(Math.min(1, i ? at + soft : 0), rgb(mix(c, [0, 0, 0], 0.1), 0.86));
      at += amount / total;
      blend.addColorStop(Math.max(0, Math.min(1, i === layers.length - 1 ? 1 : at - soft)), rgb(c, 0.86));
    });
    ctx.fillStyle = blend;
    ctx.fillRect(middle - 200, y1 - 60, 400, y0 - y1 + 120);
    const wide = Math.max(...filledProfile(inside, top).map(([x]) => x)) * unit;
    const round = ctx.createLinearGradient(middle - wide, 0, middle + wide, 0);
    for (const [stop, color] of [[0, "rgba(30,6,16,0.62)"], [0.12, "rgba(30,6,16,0.2)"], [0.3, "rgba(30,6,16,0)"], [0.58, "rgba(255,244,220,0)"], [0.68, "rgba(255,244,220,0.3)"], [0.78, "rgba(255,244,220,0.05)"], [0.9, "rgba(30,6,16,0.16)"], [1, "rgba(30,6,16,0.55)"]]) round.addColorStop(stop, color);
    ctx.fillStyle = round;
    ctx.fillRect(middle - wide, y1, wide * 2, y0 - y1 + 60);
    const glow = ctx.createRadialGradient(middle + wide * 0.25, y0 - 8, 4, middle + wide * 0.25, y0 - 8, wide * 1.1);
    glow.addColorStop(0, "rgba(255,240,205,0.5)");
    glow.addColorStop(1, "rgba(255,240,205,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(middle - wide, y1, wide * 2, y0 - y1 + 60);
    if (DRINKS[id].fizz || kind === "flute") {
      ctx.fillStyle = "rgba(255,252,240,0.8)";
      for (let i = 0; i < 26; i += 1) {
        const up = (time * (0.16 + (i % 5) * 0.03) + i * 0.381) % 1;
        const y = shape.base + (top - shape.base) * up;
        const x = middle + Math.sin(i * 2.4) * radiusAt(inside, y) * unit * 0.8 + Math.sin(time * 3 + i) * 1.6;
        ctx.beginPath(); ctx.arc(x, heightOf(y), 1.3 + (i % 3) * 0.6, 0, TAU); ctx.fill();
      }
    }
    ctx.restore();
    const lid = mix(channels(layers.at(-1).color), WHITE, 0.28);
    ring(top, r);
    ctx.fillStyle = rgb(lid, 0.92);
    ctx.fill();
    const sheen = ctx.createLinearGradient(middle - r * unit, 0, middle + r * unit, 0);
    sheen.addColorStop(0, "rgba(255,255,255,0.5)"); sheen.addColorStop(0.45, "rgba(255,255,255,0.05)"); sheen.addColorStop(1, "rgba(120,40,40,0.2)");
    ctx.fillStyle = sheen;
    ctx.fill();
    ctx.strokeStyle = "rgba(255,250,235,0.75)";
    ctx.lineWidth = 2;
    ctx.stroke();
    return top;
  }

  function stream(color, from, top, time) {
    const land = heightOf(top);
    const room = radiusAt(inside, top) * unit;
    const [x, y] = from;
    const c = channels(color);
    const wobble = Math.sin(time * 22) * 0.8;
    const fall = new Path2D();
    fall.moveTo(x - 5, y);
    fall.bezierCurveTo(x - 9, y + 16, x - 9, y + 34, x - 11 + wobble, land);
    fall.lineTo(x - 4 + wobble, land);
    fall.bezierCurveTo(x - 1, y + 34, x, y + 18, x + 4, y + 2);
    fall.closePath();
    const across = ctx.createLinearGradient(x - 12, 0, x + 3, 0);
    across.addColorStop(0, rgb(mix(c, [40, 10, 20], 0.3), 0.95)); across.addColorStop(0.45, rgb(mix(c, WHITE, 0.55), 0.95)); across.addColorStop(1, rgb(c, 0.95));
    ctx.fillStyle = across;
    ctx.fill(fall);
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 3; i += 1) {
      const spread = (time * 1.6 + i / 3) % 1;
      const r = Math.min(8 + spread * room * 0.72, Math.max(0, room - 18));
      ctx.beginPath(); ctx.ellipse(x - 7, land, r, r * FLAT, 0, 0, TAU);
      ctx.strokeStyle = `rgba(255,252,240,${(0.7 * (1 - spread)).toFixed(3)})`;
      ctx.stroke();
    }
    ctx.fillStyle = rgb(mix(c, WHITE, 0.4), 0.95);
    for (let i = 0; i < 5; i += 1) {
      const t = (time * 2.2 + i * 0.23) % 1;
      const way = Math.sin(i * 12.7 + Math.floor(time * 2.2 + i * 0.23) * 3.1);
      ctx.beginPath(); ctx.arc(x - 7 + way * Math.min(26, room) * t, land - 46 * t * (1 - t), 2.6 * (1 - t * 0.6), 0, TAU); ctx.fill();
    }
  }

  /** The line to pour to, drawn round the glass so it can be judged against the drink's own edge. */
  function line(share, front) {
    const y = shape.base + depth * share;
    const r = radiusAt(inside, y) + 0.1;
    ctx.setLineDash(front ? [11, 7] : [5, 8]);
    ctx.lineCap = "round";
    ring(y, r, front ? 0 : Math.PI, front ? Math.PI : TAU);
    ctx.strokeStyle = front ? "rgba(60,20,20,0.5)" : "rgba(255,217,138,0.45)";
    ctx.lineWidth = front ? 7 : 2.5;
    ctx.stroke();
    if (front) { ctx.strokeStyle = "#ffdf9a"; ctx.lineWidth = 3.6; ctx.stroke(); }
    ctx.setLineDash([]);
    if (!front) return;
    const x = middle + r * unit + 9;
    ctx.beginPath(); ctx.moveTo(x, heightOf(y)); ctx.lineTo(x + 22, heightOf(y) - 13); ctx.lineTo(x + 22, heightOf(y) + 13); ctx.closePath();
    ctx.fillStyle = "#ffdf9a"; ctx.strokeStyle = "rgba(60,20,20,0.5)"; ctx.lineWidth = 2; ctx.stroke(); ctx.fill();
  }

  function paint(state) {
    last = state;
    const { layers, mark, pour, tip, time } = state;
    ctx.setTransform(SCALE, 0, 0, SCALE, -SHEET.left * SCALE, -SHEET.top * SCALE);
    ctx.clearRect(SHEET.left, SHEET.top, SHEET.width, SHEET.height);
    if (mark !== null) line(mark, false);
    const top = drinkIn(layers, time);
    if (pour && tip > 0.85) stream(POURERS[pour].color, mouth, top, time);
    const glass = picture(`glass-${kind}`);
    if (glass) ctx.drawImage(glass, 0, 0, DRINK_VIEW.width, DRINK_VIEW.height);
    if (mark !== null) line(mark, true);
    const vessel = pour && picture(`pour-${pour}`);
    if (!vessel) return;
    const [mx, my] = POUR_VIEW.mouths[POURERS[pour].kind];
    ctx.save();
    ctx.translate(mouth[0] + (1 - tip) * 26, mouth[1] - (1 - tip) * 22);
    ctx.rotate(-(1 - tip) * 0.42);
    ctx.drawImage(vessel, -mx, -my, POUR_VIEW.width, POUR_VIEW.height);
    ctx.restore();
  }

  return { node: el("div", { className: "pour-glass" }, [canvas]), paint };
}
