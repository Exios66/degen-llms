/**
 * What runs on the screens and lit boards of the traced rooms. A room's model has surfaces that say `live: "screen:NAME"`; PAINTERS.NAME paints them while the guest is in the room.
 * Pictures are drawn again a few times a second, never two in the same frame, and stand still for a guest who asked for less motion.
 *   { size: [w, h], fps, draw(ctx, w, h, t) }     t in seconds
 */
import { FONT_DISPLAY, FONT_SCRIPT, FONT_UI, SHARED } from "../kit.js";

const TAU = Math.PI * 2;
const dice = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const mix = (a, b, t) => a + (b - a) * t;
const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function text(ctx, words, x, y, size, { font = FONT_UI, weight = 700, color = "#fff", align = "center", glow = null, max } = {}) {
  ctx.font = `${weight} ${size}px ${font}`; ctx.textAlign = align; ctx.textBaseline = "middle"; ctx.fillStyle = color;
  if (glow) { ctx.save(); ctx.shadowColor = glow; ctx.shadowBlur = size * 0.45; ctx.fillText(words, x, y, max); ctx.restore(); }
  ctx.fillText(words, x, y, max);
}
function wash(ctx, x, y, w, h, stops, across = false) {
  const g = ctx.createLinearGradient(x, y, across ? x + w : x, across ? y : y + h); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
}
/** Lamps that run round an edge. */
function bulbs(ctx, w, h, t, { inset = 9, gap = 18, r = 3.6, on = "#ffe9b0", off = "#5a2c12", speed = 7 } = {}) {
  const [W, H] = [w - 2 * inset, h - 2 * inset]; const round = 2 * (W + H); const n = Math.round(round / gap / 4) * 4; const k = Math.floor(t * speed);
  for (let i = 0; i < n; i += 1) {
    let d = (i / n) * round; let x = inset; let y = inset; if (d < W) x += d; else if ((d -= W) < H) { x += W; y += d; } else if ((d -= H) < W) { x += W - d; y += H; } else y += H - (d - W);
    const lit = (i + n - (k % n)) % 4 < 2; ctx.fillStyle = lit ? on : off; ctx.beginPath(); ctx.arc(x, y, lit ? r : r * 0.8, 0, TAU); ctx.fill();
  }
}
const money = (cents) => `$${Math.floor(cents / 100).toLocaleString("en-US")}.${String(Math.floor(cents) % 100).padStart(2, "0")}`;

/** A jackpot that only ever climbs. */
function meter(title, from, { rate = 137, back = ["#5a0d1c", "#22040a"], ink = "#ffd98a", glow = "#ff9a3a", size = [768, 160], sub = null } = {}) {
  return { size, fps: 10, draw(ctx, w, h, t) {
    wash(ctx, 0, 0, w, h, back); const rays = 26; ctx.globalAlpha = 0.10; ctx.fillStyle = glow; for (let i = 0; i < rays; i += 2) { const a = (i / rays) * TAU + t * 0.12; ctx.beginPath(); ctx.moveTo(w / 2, h / 2); ctx.arc(w / 2, h / 2, w, a, a + TAU / rays); ctx.fill(); } ctx.globalAlpha = 1;
    bulbs(ctx, w, h, t); text(ctx, title, w / 2, h * 0.30, h * 0.27, { font: FONT_DISPLAY, weight: 400, color: ink, glow, max: w * 0.86 });
    if (sub) text(ctx, sub, w / 2, h * 0.67, h * 0.2, { weight: 700, color: "#fff3d6", max: w * 0.86 }); else text(ctx, money(from + t * rate), w / 2, h * 0.67, h * 0.40, { weight: 800, color: "#fff6dc", glow, max: w * 0.86 });
  } };
}

/** Rows of a betting board; now and then a price changes and is lit for a while. */
function board(title, tint, rows, { size = [768, 288], columns = 2 } = {}) {
  return { size, fps: 3, draw(ctx, w, h, t) {
    wash(ctx, 0, 0, w, h, ["#080d18", "#04060c"]); wash(ctx, 0, 0, w, h * 0.17, [tint, "#141c2a"], true); text(ctx, title, w * 0.02, h * 0.09, h * 0.115, { weight: 800, color: "#05080e", align: "left" }); text(ctx, "ALL PRICES FINAL, AS ARE LOSSES", w * 0.98, h * 0.09, h * 0.062, { weight: 600, color: "#b8c6d8", align: "right" });
    const each = Math.ceil(rows.length / columns); const cw = w / columns; const rh = (h * 0.80) / each;
    rows.forEach(([name, a, b], i) => {
      const x = Math.floor(i / each) * cw; const y = h * 0.19 + (i % each) * rh; ctx.fillStyle = i % 2 ? "#0c1422" : "#101a2b"; ctx.fillRect(x + 4, y + 2, cw - 8, rh - 4); const beat = t / 11 + i * 0.37; const moved = beat % 1 < 0.13; const nudge = Math.floor(beat) % 3 - 1;
      text(ctx, name, x + 14, y + rh / 2, rh * 0.50, { weight: 600, color: "#eef3fa", align: "left", max: cw * 0.52 - 14 }); text(ctx, a, x + cw * 0.74, y + rh / 2, rh * 0.50, { weight: 700, color: tint, align: "right", max: cw * 0.17 });
      const price = /^[+-]\d+$/.test(b) ? `${b[0]}${Number(b.slice(1)) + nudge * 5}` : b; if (moved) { ctx.fillStyle = nudge < 0 ? "#8c1f24" : "#176a3c"; ctx.fillRect(x + cw * 0.79, y + 4, cw * 0.19, rh - 8); } text(ctx, price, x + cw * 0.965, y + rh / 2, rh * 0.52, { weight: 800, color: moved ? "#fff" : "#ffd36a", align: "right", max: cw * 0.18 });
    });
  } };
}

/** A caption as broadcasters lay it over a game. */
function caption(ctx, w, h, left, right, clock) {
  const y = h * 0.855; const H = h * 0.095; ctx.fillStyle = "rgba(6,10,20,0.88)"; ctx.fillRect(w * 0.05, y, w * 0.60, H); ctx.fillStyle = left[2]; ctx.fillRect(w * 0.05, y, w * 0.012, H); ctx.fillStyle = right[2]; ctx.fillRect(w * 0.27, y, w * 0.012, H);
  text(ctx, left[0], w * 0.075, y + H / 2, H * 0.52, { align: "left", weight: 700 }); text(ctx, String(left[1]), w * 0.25, y + H / 2, H * 0.66, { align: "right", weight: 800, color: "#ffd36a" }); text(ctx, right[0], w * 0.295, y + H / 2, H * 0.52, { align: "left", weight: 700 }); text(ctx, String(right[1]), w * 0.47, y + H / 2, H * 0.66, { align: "right", weight: 800, color: "#ffd36a" }); text(ctx, clock, w * 0.56, y + H / 2, H * 0.52, { weight: 600, color: "#cfe0f4" });
}
/** Faces in a stand: dots of cloth and skin under its lamps, cheering in waves. */
function stand(ctx, x, y, w, h, t, seed, dark = "#0b1220") {
  wash(ctx, x, y, w, h, ["#05080f", dark]); const cols = Math.round(w / 6.5); const rows = Math.round(h / 7);
  for (let j = 0; j < rows; j += 1) for (let i = 0; i < cols; i += 1) { const q = dice(i * 3.1 + j * 71.7 + seed); if (q < 0.12) continue; const up = Math.max(0, Math.sin(i * 0.16 - t * 2.2 + j * 0.2)) * 2.4; const k = 0.30 + 0.55 * (j / rows); const c = [[196, 60, 58], [222, 214, 200], [52, 84, 150], [214, 160, 60], [70, 74, 86]][Math.floor(q * 4.99)]; ctx.fillStyle = `rgb(${c.map((n) => Math.round(n * k)).join()})`; ctx.fillRect(x + i * 6.5 + (j % 2) * 3, y + j * 7 - up, 5, 6); ctx.fillStyle = `rgb(${[214, 164, 130].map((n) => Math.round(n * k)).join()})`; ctx.fillRect(x + i * 6.5 + (j % 2) * 3 + 1, y + j * 7 - 3 - up, 3, 3); }
}
/** Someone who plays, small and in motion: `gait` 0..1 of a stride. */
function player(ctx, x, y, s, shirt, trousers, gait, { lean = 0, arm = 0.5, helmet = null } = {}) {
  const a = Math.sin(gait * TAU); ctx.save(); ctx.translate(x, y); ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.30, s * 0.07, 0, 0, TAU); ctx.fill(); ctx.rotate(lean); ctx.lineCap = "round"; ctx.lineJoin = "round";
  const limb = (points, width, color) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); points.forEach(([p, q], i) => (i ? ctx.lineTo(p * s, q * s) : ctx.moveTo(p * s, q * s))); ctx.stroke(); };
  for (const k of [-1, 1]) { limb([[0, -0.50], [0.13 * a * k + 0.05, -0.27], [0.22 * a * k - (a * k < 0 ? 0.05 : 0), -0.03 - 0.06 * Math.max(0, -a * k)]], s * 0.105, trousers); }
  limb([[0, -0.52], [0.02, -0.80]], s * 0.22, shirt); for (const k of [-1, 1]) limb([[0.03, -0.82], [-0.14 * a * k + 0.08 * arm, -0.66], [-0.10 * a * k + 0.22 * arm, -0.62 - 0.22 * arm]], s * 0.075, k < 0 ? shirt : "#c99271");
  ctx.fillStyle = helmet ?? "#b98263"; ctx.beginPath(); ctx.arc(0.03 * s, -0.98 * s, s * 0.095, 0, TAU); ctx.fill(); ctx.restore();
}
/** A horse at the gallop with its rider, seen from the side. */
function runner(ctx, x, y, s, coat, silk, gait) {
  const swing = (k) => Math.sin((gait + k) * TAU); ctx.save(); ctx.translate(x, y - Math.abs(swing(0.1)) * s * 0.05); ctx.fillStyle = ctx.strokeStyle = coat; ctx.lineCap = ctx.lineJoin = "round";
  const line = (points, width) => { ctx.lineWidth = width * s; ctx.beginPath(); points.forEach(([p, q], i) => (i ? ctx.lineTo(p * s, q * s) : ctx.moveTo(p * s, q * s))); ctx.stroke(); };
  for (const [at, k] of [[-0.32, 0], [-0.27, 0.12], [0.30, 0.5], [0.35, 0.62]]) { const u = swing(k); line([[at, 0.02], [at + 0.18 * u, 0.24], [at + 0.34 * u - 0.05, 0.42 - 0.12 * Math.max(0, swing(k + 0.25))]], 0.066); }
  ctx.beginPath(); ctx.ellipse(0, -0.04 * s, 0.46 * s, 0.17 * s, -0.03, 0, TAU); ctx.fill(); line([[0.34, -0.10], [0.62, -0.32 + 0.03 * swing(0.2)]], 0.17); line([[0.62, -0.34 + 0.03 * swing(0.2)], [0.82, -0.24 + 0.03 * swing(0.2)]], 0.105); line([[-0.42, -0.12], [-0.62, -0.10], [-0.80, 0.02 + 0.03 * swing(0.4)]], 0.05);
  ctx.strokeStyle = "#f3efe6"; line([[0.02, -0.18], [0.12, -0.02]], 0.07); ctx.strokeStyle = silk; line([[-0.06, -0.34], [0.18, -0.44]], 0.15); line([[0.16, -0.42], [0.32, -0.30]], 0.055); ctx.fillStyle = silk; ctx.beginPath(); ctx.arc(0.27 * s, -0.55 * s, 0.075 * s, 0, TAU); ctx.fill(); ctx.restore();
}

const SILKS = ["#d8344a", "#f0c040", "#3aa0e0", "#e070c0", "#5ad08a", "#f4f0e8"]; const COATS = ["#4a2616", "#2a1712", "#6e3b1e", "#38241c", "#7d6a5c", "#1c1412"];
/** The field runs down the straight before the camera of a car. */
function race(ctx, w, h, t) {
  const roll = t * w * 0.42; wash(ctx, 0, 0, w, h * 0.30, ["#7fb4d8", "#d5e6ea"]); for (let i = 0; i < 9; i += 1) { const x = (((i * w * 0.17 - roll * 0.12) % (w * 1.5)) + w * 1.5) % (w * 1.5) - w * 0.25; ctx.fillStyle = i % 2 ? "#2e5a35" : "#3b6c3c"; ctx.beginPath(); ctx.ellipse(x, h * 0.31, w * 0.10, h * (0.07 + 0.03 * dice(i)), 0, Math.PI, TAU); ctx.fill(); }
  stand(ctx, 0, h * 0.24, w, h * 0.13, t, 4, "#23303c"); wash(ctx, 0, h * 0.37, w, h * 0.16, ["#5c9448", "#4a7f3c"]); wash(ctx, 0, h * 0.53, w, h * 0.47, ["#a77b4e", "#7c5636"]);
  for (let i = 0; i < 90; i += 1) { const y = h * (0.55 + 0.42 * dice(i)); const x = (((dice(i + 9) * w * 1.2 - roll * (0.6 + y / h)) % (w * 1.2)) + w * 1.2) % (w * 1.2); ctx.fillStyle = "rgba(60,38,22,0.35)"; ctx.fillRect(x, y, w * 0.035, 1.6); }
  for (let i = 0; i < 6; i += 1) { const go = 0.5 + 0.30 * Math.sin(t * 0.21 + i * 1.7) + 0.07 * Math.sin(t * 0.63 + i * 4.1); const y = h * (0.545 + i * 0.054); const s = h * (0.21 + i * 0.016); const x = w * (0.10 + 0.68 * go); ctx.fillStyle = "rgba(40,24,14,0.35)"; ctx.beginPath(); ctx.ellipse(x, y + s * 0.42, s * 0.55, s * 0.05, 0, 0, TAU); ctx.fill(); runner(ctx, x, y, s, COATS[i], SILKS[i], t * 2.3 + i * 0.29); }
  ctx.fillStyle = "#f4f4f0"; ctx.fillRect(0, h * 0.505, w, h * 0.010); for (let i = 0; i < 14; i += 1) { const x = (((i * w * 0.1 - roll) % (w * 1.4)) + w * 1.4) % (w * 1.4) - w * 0.1; ctx.fillRect(x, h * 0.505, w * 0.006, h * 0.055); }
}
/** Eleven against eleven from high on the stand: a play begins, somebody breaks free, and everything is set up again. */
function gridiron(ctx, w, h, t) {
  const play = t / 9; const n = Math.floor(play); const u = play - n; const pan = w * 0.30 * step(0.15, 0.9, u) * (n % 2 ? -1 : 1); stand(ctx, 0, 0, w, h * 0.25, t * (u > 0.6 ? 1.6 : 0.5), 11, "#1c2634"); wash(ctx, 0, h * 0.25, w, h * 0.75, ["#2c6a33", "#3d8740", "#2f7236"]); const lineAt = (yard) => w / 2 + (yard * w * 0.105 - pan);
  for (let i = -8; i < 9; i += 1) { if (i % 2) { ctx.fillStyle = "rgba(255,255,255,0.045)"; ctx.beginPath(); ctx.moveTo(lineAt(i) * 0.86 + w * 0.07, h * 0.25); ctx.lineTo(lineAt(i + 1) * 0.86 + w * 0.07, h * 0.25); ctx.lineTo(lineAt(i + 1) * 1.14 - w * 0.07, h); ctx.lineTo(lineAt(i) * 1.14 - w * 0.07, h); ctx.fill(); } ctx.strokeStyle = "rgba(255,255,255,0.72)"; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(lineAt(i) * 0.86 + w * 0.07, h * 0.26); ctx.lineTo(lineAt(i) * 1.14 - w * 0.07, h); ctx.stroke(); }
  ctx.fillStyle = "rgba(255,255,255,0.8)"; ctx.fillRect(0, h * 0.258, w, 3); const side = n % 2 ? -1 : 1; const men = [];
  for (let i = 0; i < 22; i += 1) { const ours = i < 11; const k = i % 11; const lane = 0.36 + 0.055 * k; const line = (ours ? -0.03 : 0.03) * side; const go = step(0.14, 0.95, u) * (0.12 + 0.28 * dice(i + n * 31)) * (k === 5 && ours ? 1.45 : 1) * side; const weave = 0.05 * Math.sin(u * 9 + i * 2.1) * step(0.1, 0.4, u); men.push([w * (0.5 + line * (k > 7 ? 2.2 : 1) + go) - pan, h * (lane + weave), ours, i, k === 5 && ours]); }
  men.sort((a, b) => a[1] - b[1]); for (const [x, y, ours, i, carries] of men) { const s = h * (0.10 + 0.11 * (y / h)); player(ctx, x, y, s, ours ? "#c8303a" : "#f2f2f4", ours ? "#e8dcc0" : "#1f3568", u < 0.14 ? 0 : t * 2.2 + i * 0.31, { lean: u < 0.14 ? 0.5 * side * (ours ? 1 : -1) : 0.14 * side, arm: carries ? 0.9 : 0.4, helmet: ours ? "#a01c26" : "#e8ecf4" }); if (carries) { ctx.fillStyle = "#6a3a1c"; ctx.beginPath(); ctx.ellipse(x + s * 0.18 * side, y - s * 0.66, s * 0.09, s * 0.055, 0.4, 0, TAU); ctx.fill(); } }
  caption(ctx, w, h, ["SHARKS", 21 + (Math.floor(n / 3) % 2) * 7, "#c8303a"], ["DEALERS", 17, "#1f3568"], `4TH  ${8 - (Math.floor(t / 60) % 8)}:${String(59 - (Math.floor(t) % 60)).padStart(2, "0")}`);
}
function hoops(ctx, w, h, t) {
  const n = Math.floor(t / 5); const u = t / 5 - n; const side = n % 2 ? -1 : 1; stand(ctx, 0, 0, w, h * 0.40, t, 23, "#241a20"); wash(ctx, 0, h * 0.40, w, h * 0.60, ["#b97a42", "#d59a5c", "#b57a44"]); ctx.strokeStyle = "rgba(255,248,236,0.85)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, h * 0.44); ctx.lineTo(w, h * 0.44); ctx.stroke(); ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.72, w * 0.10, h * 0.10, 0, 0, TAU); ctx.stroke(); wash(ctx, side > 0 ? w * 0.78 : 0, h * 0.50, w * 0.22, h * 0.34, ["#7c1f30", "#8f2a3a"]);
  const hx = side > 0 ? w * 0.90 : w * 0.10; ctx.fillStyle = "#e6edf2"; ctx.fillRect(hx - w * 0.022, h * 0.10, w * 0.044, h * 0.17); ctx.strokeStyle = "#e2581c"; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(hx - side * w * 0.032, h * 0.255, w * 0.026, h * 0.014, 0, 0, TAU); ctx.stroke();
  for (let i = 0; i < 10; i += 1) { const ours = i % 2; const x = w * (0.5 + side * (-0.30 + 0.60 * step(0, 0.6, u) + 0.26 * (dice(i + 3) - 0.5))) + Math.sin(t * 1.3 + i) * w * 0.02; const y = h * (0.56 + 0.038 * i); player(ctx, x, y - (i === 5 && u > 0.6 && u < 0.8 ? h * 0.10 * Math.sin(((u - 0.6) / 0.2) * Math.PI) : 0), h * (0.24 + 0.012 * i), ours ? "#f0b83a" : "#4b2c8c", ours ? "#e2a51e" : "#3a2070", t * 1.9 + i * 0.27, { arm: i === 5 ? 1.2 : 0.6 }); }
  const s = step(0.62, 0.86, u); const bx = mix(w * (0.5 + side * 0.24), hx - side * w * 0.032, s); const by = mix(h * 0.50, h * 0.25, s) - Math.sin(s * Math.PI) * h * 0.16 + (u > 0.86 ? h * 0.3 * step(0.86, 1, u) : 0); ctx.fillStyle = "#d5681f"; ctx.beginPath(); ctx.arc(bx, u < 0.62 ? h * 0.62 - Math.abs(Math.sin(t * 7)) * h * 0.09 : by, h * 0.020, 0, TAU); ctx.fill();
  caption(ctx, w, h, ["ACES", 96 + (n % 30) * 2, "#f0b83a"], ["COMPS", 94 + ((n + 1) % 30) * 2, "#4b2c8c"], `4TH  ${String(11 - (Math.floor(t / 60) % 12))}:${String(59 - (Math.floor(t) % 60)).padStart(2, "0")}`);
}
function bout(ctx, w, h, t) {
  stand(ctx, 0, 0, w, h * 0.42, t, 41, "#1a1016"); wash(ctx, 0, h * 0.42, w, h * 0.58, ["#c8c4ba", "#e6e2d8", "#b9b4a8"]); for (const [y, c] of [[0.36, "#c02a30"], [0.46, "#e8e8ea"], [0.56, "#2a4aa0"]]) { ctx.strokeStyle = c; ctx.lineWidth = h * 0.012; ctx.beginPath(); ctx.moveTo(0, h * (y + 0.02)); ctx.quadraticCurveTo(w / 2, h * (y - 0.01), w, h * (y + 0.02)); ctx.stroke(); }
  const dance = Math.sin(t * 0.7) * w * 0.05; const hit = t % 1.7; const jab = hit < 0.22 ? Math.sin((hit / 0.22) * Math.PI) : 0; const back = Math.floor(t / 1.7) % 2;
  for (const [side, shorts, glove] of [[-1, "#b81e2a", "#d8262e"], [1, "#1d3f96", "#2a58c8"]]) {
    const mine = (side < 0) === Boolean(back); const reach = mine ? jab : 0; const hurt = mine ? 0 : jab; const x = w / 2 + side * w * 0.095 + dance + side * hurt * w * 0.02; const y = h * (0.94 + 0.008 * Math.sin(t * 5 + side)); const s = h * 0.66; const L = (P, width, c) => { ctx.strokeStyle = c; ctx.lineWidth = width * s; ctx.lineCap = ctx.lineJoin = "round"; ctx.beginPath(); P.forEach(([p, q], i) => (i ? ctx.lineTo(x - side * p * s, y + q * s) : ctx.moveTo(x - side * p * s, y + q * s))); ctx.stroke(); };
    ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.beginPath(); ctx.ellipse(x, y, s * 0.2, s * 0.03, 0, 0, TAU); ctx.fill(); const skin = side < 0 ? "#a4704c" : "#c79270"; L([[0.0, -0.46], [0.12, -0.24], [0.10, -0.02]], 0.085, skin); L([[0.0, -0.46], [-0.09, -0.24], [-0.15, -0.02]], 0.085, skin); L([[-0.01, -0.50], [0.01, -0.40]], 0.21, shorts); L([[0, -0.55], [0.02 - hurt * 0.05, -0.76]], 0.19, side < 0 ? "#f1ede4" : "#e9edf4"); L([[0.02, -0.78], [0.12, -0.66], [0.16 + reach * 0.17, -0.80]], 0.062, skin); L([[0.02, -0.78], [0.09, -0.64], [0.14, -0.74]], 0.062, skin);
    for (const [gx, gy] of [[0.18 + reach * 0.2, -0.82], [0.16, -0.76]]) { ctx.fillStyle = glove; ctx.beginPath(); ctx.arc(x - side * gx * s, y + gy * s, s * 0.052, 0, TAU); ctx.fill(); } ctx.fillStyle = glove; ctx.beginPath(); ctx.arc(x - side * (0.05 - hurt * 0.07) * s, y - 0.915 * s, s * 0.078, 0, TAU); ctx.fill(); ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(x - side * (0.075 - hurt * 0.07) * s, y - 0.905 * s, s * 0.055, 0, TAU); ctx.fill();
  }
  caption(ctx, w, h, ["RED", 47, "#b81e2a"], ["BLUE", 47, "#1d3f96"], `RD ${9 + (Math.floor(t / 180) % 4)}  ${2 - (Math.floor(t / 60) % 3)}:${String(59 - (Math.floor(t) % 60)).padStart(2, "0")}`);
}
/** The ring from above: the way round the fences and who leads. The horse itself stands before the screen. */
const COURSE = [[0.06, 0.86], [0.14, 0.44], [0.24, 0.24], [0.40, 0.30], [0.46, 0.56], [0.34, 0.76], [0.24, 0.62], [0.33, 0.44], [0.50, 0.80], [0.56, 0.38], [0.52, 0.16]]; const ROUND = [["Loose Change", 0, 61.4], ["House Money", 0, 63.9], ["Late Checkout", 4, 60.2], ["Tilt Control", 8, 66.0]];
function jumping(ctx, w, h, t) {
  wash(ctx, 0, 0, w, h, ["#2f7a45", "#256a3a"]); ctx.fillStyle = "rgba(255,255,255,0.05)"; for (let i = 0; i < 8; i += 2) ctx.fillRect(w * 0.6 * (i / 8), 0, w * 0.075, h); ctx.fillStyle = "#0b1a14"; ctx.fillRect(w * 0.60, 0, w * 0.40, h);
  const way = (u) => { const k = Math.min(COURSE.length - 1.001, u * (COURSE.length - 1)); const i = Math.floor(k); const f = k - i; const p = (n) => COURSE[Math.min(COURSE.length - 1, Math.max(0, n))]; return [0, 1].map((c) => 0.5 * (2 * p(i)[c] + (p(i + 1)[c] - p(i - 1)[c]) * f + (2 * p(i - 1)[c] - 5 * p(i)[c] + 4 * p(i + 1)[c] - p(i + 2)[c]) * f * f + (3 * p(i)[c] - p(i - 1)[c] - 3 * p(i + 1)[c] + p(i + 2)[c]) * f ** 3)); };
  const trace = (to, c, width) => { ctx.strokeStyle = c; ctx.lineWidth = width; ctx.lineCap = ctx.lineJoin = "round"; ctx.beginPath(); for (let i = 0; i <= 90; i += 1) { const [x, y] = way((i / 90) * to); if (i) ctx.lineTo(x * w, y * h); else ctx.moveTo(x * w, y * h); } ctx.stroke(); }; const u = (t / 30) % 1; trace(0.999, "rgba(255,255,255,0.42)", h * 0.014); trace(Math.max(0.002, u), "#ffd36a", h * 0.024);
  for (let i = 1; i < COURSE.length - 1; i += 1) { const at = i / (COURSE.length - 1); const [x, y] = way(at); const [a, b] = way(at + 0.004); ctx.save(); ctx.translate(x * w, y * h); ctx.rotate(Math.atan2((b - y) * h, (a - x) * w)); for (let k = 0; k < 5; k += 1) { ctx.fillStyle = k % 2 ? "#ffffff" : "#d8322c"; ctx.fillRect(-h * 0.02, h * (-0.10 + k * 0.04), h * 0.04, h * 0.04); } ctx.restore(); ctx.fillStyle = "#0b1a14"; ctx.beginPath(); ctx.arc(x * w + h * 0.075, y * h - h * 0.075, h * 0.052, 0, TAU); ctx.fill(); text(ctx, String(i), x * w + h * 0.075, y * h - h * 0.072, h * 0.066, { color: "#ffffff", weight: 800 }); }
  const [x, y] = way(u); ctx.fillStyle = "#fff6d8"; ctx.beginPath(); ctx.arc(x * w, y * h, h * 0.036, 0, TAU); ctx.fill(); text(ctx, "CLEAR", w * 0.63, h * 0.13, h * 0.13, { align: "left", color: "#7affa8", weight: 800 }); text(ctx, (u * 64).toFixed(1), w * 0.97, h * 0.13, h * 0.14, { align: "right", color: "#ffd36a", weight: 800 });
  ROUND.forEach(([name, faults, time], i) => { const q = h * (0.335 + i * 0.165); ctx.fillStyle = i % 2 ? "#12281e" : "#183427"; ctx.fillRect(w * 0.615, q - h * 0.072, w * 0.37, h * 0.144); text(ctx, name, w * 0.63, q, h * 0.082, { align: "left", weight: 600, color: "#eefbea", max: w * 0.19 }); text(ctx, String(faults), w * 0.862, q, h * 0.082, { align: "right", weight: 800, color: faults ? "#ff8a6a" : "#7affa8" }); text(ctx, time.toFixed(1), w * 0.972, q, h * 0.082, { align: "right", weight: 700, color: "#ffd36a" }); });
}
function dressage(ctx, w, h, t) {
  wash(ctx, 0, 0, w, h * 0.36, ["#8fbcd8", "#dfeaea"]); for (let i = 0; i < 8; i += 1) { ctx.fillStyle = "#3f6c40"; ctx.beginPath(); ctx.ellipse(w * (0.06 + i * 0.13), h * 0.37, w * 0.085, h * 0.12, 0, Math.PI, TAU); ctx.fill(); } wash(ctx, 0, h * 0.36, w, h * 0.64, ["#d8bf94", "#c2a273", "#a8875a"]); ctx.fillStyle = "#fbfaf6"; for (let i = 0; i < 18; i += 1) ctx.fillRect(w * 0.056 * i, h * 0.43, w * 0.045, h * 0.045);
  const x = w * (0.5 + 0.20 * Math.sin(t * 0.17)); ctx.fillStyle = "rgba(60,40,20,0.35)"; ctx.beginPath(); ctx.ellipse(x, h * 0.83, h * 0.32, h * 0.03, 0, 0, TAU); ctx.fill(); runner(ctx, x, h * 0.60 - Math.abs(Math.sin(t * 4)) * h * 0.02, h * 0.55, "#2a1a14", "#15171f", t * 0.8);
  ctx.fillStyle = "rgba(6,10,20,0.88)"; ctx.fillRect(w * 0.04, h * 0.86, w * 0.40, h * 0.10); text(ctx, `${["PIAFFE", "PASSAGE", "HALT", "HALF-PASS"][Math.floor(t / 6) % 4]}   ${(7.5 + dice(Math.floor(t / 6)) * 2).toFixed(1)}`, w * 0.06, h * 0.912, h * 0.062, { align: "left" }); text(ctx, "78.214 %", w * 0.95, h * 0.912, h * 0.07, { align: "right", color: "#ffd36a", weight: 800 });
}

const TOTE = [["Loose Change", "5-2"], ["Comped Suite", "8-1"], ["Tilt Control", "3-1"], ["Late Checkout", "12-1"], ["House Money", "7-2"], ["One More Hand", "15-1"]];
function tote(ctx, w, h, t) {
  wash(ctx, 0, 0, w, h, ["#07180f", "#030906"]); text(ctx, "PAVILION DERBY", w * 0.03, h * 0.10, h * 0.12, { font: FONT_DISPLAY, weight: 400, color: "#ffdf9a", align: "left" }); const wait = 119 - (Math.floor(t) % 120); text(ctx, `POST TIME  ${Math.floor(wait / 60)}:${String(wait % 60).padStart(2, "0")}`, w * 0.97, h * 0.10, h * 0.085, { color: wait < 15 && Math.floor(t * 2) % 2 ? "#ff6a4a" : "#9affc0", align: "right", weight: 800 });
  TOTE.forEach(([name, odds], i) => { const y = h * (0.255 + i * 0.128); ctx.fillStyle = i % 2 ? "#0a2016" : "#0d291b"; ctx.fillRect(w * 0.02, y - h * 0.055, w * 0.96, h * 0.115); ctx.fillStyle = SILKS[i]; ctx.fillRect(w * 0.03, y - h * 0.045, h * 0.095, h * 0.095); text(ctx, String(i + 1), w * 0.03 + h * 0.047, y + h * 0.005, h * 0.075, { color: "#10080c", weight: 800 }); text(ctx, name, w * 0.12, y, h * 0.078, { align: "left", weight: 600, color: "#eefbea" }); const pool = 1200 + dice(i) * 9000 + Math.floor(t / 2) * (3 + i * 2); text(ctx, `$${Math.floor(pool).toLocaleString("en-US")}`, w * 0.76, y, h * 0.07, { align: "right", weight: 600, color: "#8fc8a4" }); text(ctx, odds, w * 0.955, y, h * 0.088, { align: "right", weight: 800, color: "#ffd36a" }); });
}

/** A film of the house between the games: waves of colour with a line of words. */
function promo(lines, colours, size = [512, 256]) {
  return { size, fps: 8, draw(ctx, w, h, t) {
    const n = Math.floor(t / 6) % lines.length; const u = (t / 6) % 1; wash(ctx, 0, 0, w, h, colours); for (let k = 0; k < 4; k += 1) { ctx.globalAlpha = 0.13; ctx.fillStyle = ["#fff2c8", "#ffb45a", "#7ae0d8", "#ff7a6a"][k]; ctx.beginPath(); ctx.moveTo(0, h); for (let i = 0; i <= 24; i += 1) ctx.lineTo((i / 24) * w, h * (0.62 + k * 0.08) + Math.sin(i * 0.42 + t * (0.6 + k * 0.2) + k) * h * 0.07); ctx.lineTo(w, h); ctx.fill(); } ctx.globalAlpha = step(0, 0.08, u) * (1 - step(0.92, 1, u)); const [a, b] = lines[n]; text(ctx, a, w / 2, h * 0.40, h * 0.27, { font: FONT_SCRIPT, weight: 400, color: "#fff6e2", glow: "#ff9a4a", max: w * 0.9 }); text(ctx, b, w / 2, h * 0.70, h * 0.10, { weight: 700, color: "#ffe2b0", max: w * 0.9 }); ctx.globalAlpha = 1;
  } };
}

/** The tall screen before the hotel. Reef, feathers, buffet, jackpot, and for one second what the house would rather not say. */
function boulevard(ctx, w, h, t) {
  const at = t % 21; const n = at < 5 ? 0 : at < 10 ? 1 : at < 15 ? 2 : at < 20 ? 3 : 4; const u = n < 4 ? at - n * 5 : at - 20; const big = (words, y, size, color = "#fff6dc", glow = "#ff9a3a") => text(ctx, words, w / 2, h * y, h * size, { font: FONT_DISPLAY, weight: 400, color, glow, max: w * 0.88 });
  if (n === 0) {
    wash(ctx, 0, 0, w, h, ["#29d3e8", "#0b84b8", "#06386e", "#041a3c"]); ctx.fillStyle = "rgba(220,255,255,0.10)"; for (let i = 0; i < 6; i += 1) { const x = w * (0.05 + i * 0.19) + Math.sin(t * 0.5 + i) * w * 0.05; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + w * 0.10, 0); ctx.lineTo(x - w * 0.05, h * 0.8); ctx.lineTo(x - w * 0.26, h * 0.8); ctx.fill(); }
    for (let i = 0; i < 26; i += 1) { const way = i % 3 ? 1 : -1; const s = w * (0.018 + 0.022 * dice(i)); const x = (((dice(i + 40) * w * 1.3 + way * t * w * (0.08 + 0.09 * dice(i + 9))) % (w * 1.3)) + w * 1.3) % (w * 1.3) - w * 0.15; const y = h * (0.16 + 0.5 * dice(i + 77)) + Math.sin(t * 1.4 + i) * 5; ctx.fillStyle = ["#ffc23a", "#ff6a3a", "#f4f0e6", "#ff8ac0"][i % 4]; ctx.beginPath(); ctx.ellipse(x, y, s, s * 0.5, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(x - way * s * 0.8, y); ctx.lineTo(x - way * s * 1.7, y - s * 0.6); ctx.lineTo(x - way * s * 1.7, y + s * 0.6); ctx.fill(); }
    const x = w * (-0.35 + 0.34 * u); const y = h * 0.42 + Math.sin(t * 1.1) * h * 0.012; const s = w * 0.30; const tail = Math.sin(t * 5) * 0.06; ctx.fillStyle = "#0a2238"; ctx.beginPath(); ctx.moveTo(x + s, y); ctx.quadraticCurveTo(x + s * 0.3, y - s * 0.34, x - s * 0.9, y - s * 0.03); ctx.lineTo(x - s * 1.25, y - s * (0.36 + tail)); ctx.lineTo(x - s * 1.08, y + s * 0.02); ctx.lineTo(x - s * 1.2, y + s * (0.24 - tail)); ctx.lineTo(x - s * 0.85, y + s * 0.06); ctx.quadraticCurveTo(x + s * 0.4, y + s * 0.26, x + s, y); ctx.fill(); ctx.beginPath(); ctx.moveTo(x + s * 0.18, y - s * 0.2); ctx.lineTo(x - s * 0.12, y - s * 0.52); ctx.lineTo(x - s * 0.16, y - s * 0.17); ctx.fill(); ctx.beginPath(); ctx.moveTo(x + s * 0.3, y + s * 0.1); ctx.lineTo(x - s * 0.06, y + s * 0.46); ctx.lineTo(x + s * 0.02, y + s * 0.1); ctx.fill();
    big("Shark Reef", 0.80, 0.12, "#e8ffff", "#20d0f0"); text(ctx, "THEY ARE THE HONEST ONES", w / 2, h * 0.90, h * 0.036, { color: "#bff4ff", max: w * 0.86 });
  } else if (n === 1) {
    wash(ctx, 0, 0, w, h, ["#2a0638", "#7a0f5a", "#d8245e"]); const cx = w / 2; const cy = h * 0.66; for (let r = 3; r > 0; r -= 1) for (let i = 0; i < 13; i += 1) { const a = -Math.PI * (0.04 + 0.92 * (i / 12)) + Math.sin(t * 1.2 + r) * 0.05; const long = h * (0.20 + r * 0.125); const px = cx + Math.cos(a) * long; const py = cy + Math.sin(a) * long; ctx.strokeStyle = ["#ffd24a", "#ff5ab0", "#2ad8d0"][r - 1]; ctx.lineWidth = w * 0.065; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.quadraticCurveTo((cx + px) / 2 + Math.sin(a) * 20, (cy + py) / 2, px, py); ctx.stroke(); ctx.fillStyle = "#fff4d8"; ctx.beginPath(); ctx.arc(px, py, w * 0.022, 0, TAU); ctx.fill(); }
    big("Feathers", 0.80, 0.13, "#fff0c8", "#ff3a9a"); text(ctx, "NIGHTLY, UNTIL THE BIRDS COMPLAIN", w / 2, h * 0.90, h * 0.034, { color: "#ffd8ec", max: w * 0.86 });
  } else if (n === 2) {
    wash(ctx, 0, 0, w, h, ["#f7b23a", "#e8662a", "#8c1f1c"]); ctx.save(); ctx.translate(w / 2, h * 0.42); const c = w * 0.22; ctx.fillStyle = "#c4201c"; ctx.strokeStyle = "#c4201c"; ctx.lineWidth = c * 0.17; ctx.lineCap = "round"; for (const s of [-1, 1]) { for (let i = 0; i < 4; i += 1) { const bend = Math.sin(t * 6 + i * 1.4 + s) * 0.08; ctx.beginPath(); ctx.moveTo(s * c * 0.7, c * 0.15 * i); ctx.lineTo(s * c * (1.35 + bend), c * (0.12 + i * 0.2)); ctx.lineTo(s * c * (1.55 + bend), c * (0.55 + i * 0.2)); ctx.stroke(); } const up = Math.sin(t * 3 + s) * 0.12; ctx.beginPath(); ctx.moveTo(s * c * 0.8, -c * 0.2); ctx.lineTo(s * c * 1.4, -c * (0.75 + up)); ctx.stroke(); ctx.beginPath(); ctx.arc(s * c * 1.36, -c * (1.12 + up), c * 0.36, s > 0 ? -1.1 : -2.6, s > 0 ? 3.7 : 2.2); ctx.fill(); } ctx.beginPath(); ctx.ellipse(0, 0, c, c * 0.7, 0, 0, TAU); ctx.fill(); ctx.fillStyle = "#e8483a"; ctx.beginPath(); ctx.ellipse(0, -c * 0.16, c * 0.76, c * 0.42, 0, 0, TAU); ctx.fill(); for (const s of [-1, 1]) { ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(s * c * 0.28, -c * 0.78, c * 0.17, 0, TAU); ctx.fill(); ctx.fillStyle = "#14100e"; ctx.beginPath(); ctx.arc(s * c * 0.28 + Math.sin(t) * c * 0.06, -c * 0.78, c * 0.08, 0, TAU); ctx.fill(); } ctx.restore();
    big("The Buffet", 0.80, 0.12, "#fff4d4", "#7a1008"); text(ctx, "OPEN UNTIL THE CRAB IS GONE", w / 2, h * 0.90, h * 0.036, { color: "#ffe9b8", max: w * 0.86 });
  } else if (n === 3) {
    wash(ctx, 0, 0, w, h, ["#1a0a4a", "#4a1a9a", "#1a0a3a"]); ctx.fillStyle = "#ffd24a"; ctx.globalAlpha = 0.16; for (let i = 0; i < 24; i += 2) { const a = (i / 24) * TAU + t * 0.2; ctx.beginPath(); ctx.moveTo(w / 2, h * 0.42); ctx.arc(w / 2, h * 0.42, h, a, a + TAU / 24); ctx.fill(); } ctx.globalAlpha = 1;
    for (let i = 0; i < 40; i += 1) { const y = ((dice(i) * h + t * h * (0.25 + 0.25 * dice(i + 5))) % (h * 1.1)) - h * 0.05; const x = w * dice(i + 60); const r = w * 0.026; ctx.fillStyle = "#f0b02a"; ctx.beginPath(); ctx.ellipse(x, y, r * Math.max(0.15, Math.abs(Math.cos(t * 4 + i))), r, 0, 0, TAU); ctx.fill(); }
    big("Jackpot", 0.30, 0.15, "#ffe08a", "#ff7a1a"); text(ctx, money(128465017 + t * 137), w / 2, h * 0.48, h * 0.085, { weight: 800, color: "#fff6dc", glow: "#ff4ac0", max: w * 0.86 }); text(ctx, "NOT YOURS YET", w / 2, h * 0.88, h * 0.042, { color: "#e8d0ff", max: w * 0.8 });
  } else { wash(ctx, 0, 0, w, h, ["#f6f2e6", "#e8e0cc"]); text(ctx, "QUIT WHILE", w / 2, h * 0.44, h * 0.07, { color: "#1c1a18" }); text(ctx, "YOU ARE AHEAD", w / 2, h * 0.54, h * 0.07, { color: "#1c1a18", max: w * 0.9 }); }
  if (n < 4 && u < 0.35) { ctx.fillStyle = `rgba(255,246,220,${0.4 * (1 - u / 0.35)})`; ctx.fillRect(0, 0, w, h); } bulbs(ctx, w, h, t, { inset: 10, gap: 20, r: 4 });
}

/** The tape of the fight: who meets whom and at what price, by turns with the house's advice. */
function fight(ctx, w, h, t) {
  const n = Math.floor(t / 7) % 3; wash(ctx, 0, 0, w, h, ["#0c0612", "#1a0a1c"]); if (n < 2) {
    for (const [x, back, nick, name, price, c] of [[0, ["#d02a44", "#4a0a1a"], "THE SPREAD", "SULLIVAN", "-140", "#ffd8ce"], [w / 2, ["#2a56d8", "#0c1a52"], "PARLAY", "PETE", "+120", "#d2deff"]]) { wash(ctx, x, 0, w / 2, h * 0.8, back); const at = x + w * 0.25 + (x ? 1 : -1) * w * 0.03; text(ctx, nick, at, h * 0.17, h * 0.10, { font: FONT_SCRIPT, weight: 400, color: c, max: w * 0.36 }); text(ctx, name, at, h * 0.38, h * 0.22, { font: FONT_DISPLAY, weight: 400, color: "#fff", max: w * 0.36 }); text(ctx, n ? (x ? "BLUE CORNER" : "RED CORNER") : price, at, h * 0.63, h * (n ? 0.11 : 0.2), { weight: 800, color: "#ffe07a", max: w * 0.36 }); }
    ctx.fillStyle = "#120a18"; ctx.beginPath(); ctx.arc(w / 2, h * 0.4, h * 0.17, 0, TAU); ctx.fill(); ctx.strokeStyle = "#ffd98a"; ctx.lineWidth = h * 0.014; ctx.stroke(); text(ctx, "VS", w / 2, h * 0.41, h * 0.17, { font: FONT_DISPLAY, weight: 400, color: "#ffd98a" });
  } else { wash(ctx, 0, 0, w, h * 0.8, ["#ff8a3a", "#c0245a", "#3a1a6a"]); text(ctx, "MAKE SOME NOISE", w / 2, h * 0.32, h * 0.24, { font: FONT_DISPLAY, weight: 400, color: "#fff6dc", max: w * 0.9 }); text(ctx, "THE JUDGES ARE ASLEEP", w / 2, h * 0.60, h * 0.12, { weight: 800, color: "#ffe07a", max: w * 0.9 }); }
  ctx.fillStyle = "#0a0610"; ctx.fillRect(0, h * 0.8, w, h * 0.2); const left = 179 - (Math.floor(t) % 180); text(ctx, `ROUND 7 OF 12  ·  ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}  ·  PLEASE REMAIN SEATED OR DON'T`, w / 2, h * 0.905, h * 0.085, { weight: 700, color: "#ffe8b0", max: w * 0.94 });
}

/** The tall signs farther up the boulevard: `scenes` take turns every five seconds under one name. */
function herald(ctx, w, h, t, scenes) {
  const n = Math.floor(t / 5) % scenes.length; const u = t % 5; const { back, draw, name, line, color = "#fff6dc", glow = "#ff9a3a" } = scenes[n]; wash(ctx, 0, 0, w, h, back); draw?.(ctx, w, h, t);
  text(ctx, name, w / 2, h * 0.80, h * 0.12, { font: FONT_DISPLAY, weight: 400, color, glow, max: w * 0.88 }); text(ctx, line, w / 2, h * 0.90, h * 0.036, { color, max: w * 0.86 });
  if (u < 0.35) { ctx.fillStyle = `rgba(255,246,220,${0.4 * (1 - u / 0.35)})`; ctx.fillRect(0, 0, w, h); } bulbs(ctx, w, h, t, { inset: 10, gap: 20, r: 4 });
}
const coins = (ctx, w, h, t) => { for (let i = 0; i < 40; i += 1) { const y = ((dice(i) * h + t * h * (0.25 + 0.25 * dice(i + 5))) % (h * 1.1)) - h * 0.05; const r = w * 0.026; ctx.fillStyle = "#f0b02a"; ctx.beginPath(); ctx.ellipse(w * dice(i + 60), y, r * Math.max(0.15, Math.abs(Math.cos(t * 4 + i))), r, 0, 0, TAU); ctx.fill(); } };
const jackpot = (from, line) => ({ back: ["#1a0a4a", "#4a1a9a", "#1a0a3a"], name: "Jackpot", line, color: "#ffe08a", draw: (ctx, w, h, t) => { coins(ctx, w, h, t); text(ctx, money(from + t * 137), w / 2, h * 0.44, h * 0.085, { weight: 800, color: "#fff6dc", glow: "#ff4ac0", max: w * 0.86 }); } });
const stars = (ctx, w, h, t, n = 60) => { ctx.fillStyle = "#fff"; for (let i = 0; i < n; i += 1) { ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.2 + i * 2.1)); const s = 1 + dice(i + 3) * 2; ctx.fillRect(dice(i) * w, dice(i + 90) * h * 0.6, s, s); } ctx.globalAlpha = 1; };
const PHARAOH = [
  { back: ["#0c1036", "#3c2e6e", "#c2605a", "#f2bc62"], name: "The Pyramid", line: "POINTED AT THE TOP, LIKE THE PRICES", draw(ctx, w, h, t) { // the house, its beam, dunes
    stars(ctx, w, h, t); const [cx, top, foot] = [w / 2, h * 0.30, h * 0.66]; const g = ctx.createLinearGradient(0, 0, 0, top); g.addColorStop(0, "rgba(190,225,255,0.15)"); g.addColorStop(1, "rgba(235,246,255,0.95)"); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - 4, top); ctx.lineTo(cx - w * 0.045, 0); ctx.lineTo(cx + w * 0.045, 0); ctx.lineTo(cx + 4, top); ctx.fill();
    ctx.fillStyle = "#0a0b12"; ctx.beginPath(); ctx.moveTo(cx, top); ctx.lineTo(w * 0.06, foot); ctx.lineTo(w * 0.94, foot); ctx.fill(); ctx.fillStyle = "#1b1e30"; ctx.beginPath(); ctx.moveTo(cx, top); ctx.lineTo(w * 0.62, foot); ctx.lineTo(w * 0.94, foot); ctx.fill(); ctx.strokeStyle = "#ffd98a"; ctx.lineWidth = 3; for (const x of [0.06, 0.62, 0.94]) { ctx.beginPath(); ctx.moveTo(cx, top); ctx.lineTo(w * x, foot); ctx.stroke(); }
    const run = (t * 0.5) % 1; ctx.fillStyle = "#fff"; for (const x of [0.06, 0.94]) { ctx.beginPath(); ctx.arc(cx + (w * x - cx) * (1 - run), top + (foot - top) * (1 - run), 5, 0, TAU); ctx.fill(); } ctx.fillStyle = "#7a4a2a"; ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, foot); for (let x = 0; x <= w; x += w / 24) ctx.lineTo(x, foot + Math.sin(x / w * 9) * h * 0.012); ctx.lineTo(w, h); ctx.fill(); } },
  { back: ["#0a4450", "#0f7a78", "#f2bc62"], name: "The Camel", line: "TWO SHOWS NIGHTLY, ONE IF IT SPITS", draw(ctx, w, h, t) { // a camel before the sun
    ctx.fillStyle = "#ffe08a"; ctx.beginPath(); ctx.arc(w / 2, h * 0.40, w * 0.36, 0, TAU); ctx.fill(); const y = h * 0.46 + Math.sin(t * 4) * h * 0.004; const s = w * 0.24; ctx.fillStyle = "#4a2412"; ctx.beginPath(); ctx.ellipse(w / 2, y, s, s * 0.42, 0, 0, TAU); ctx.fill(); for (const x of [-0.42, 0.36]) { ctx.beginPath(); ctx.ellipse(w / 2 + x * s, y - s * 0.38, s * 0.32, s * 0.36, 0, 0, TAU); ctx.fill(); }
    ctx.lineWidth = s * 0.17; ctx.lineCap = "round"; ctx.strokeStyle = "#4a2412"; for (let i = 0; i < 4; i += 1) { const x = w / 2 + s * [-0.75, -0.5, 0.5, 0.75][i]; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(t * 4 + i * 1.6) * s * 0.18, y + s * 1.05); ctx.stroke(); } ctx.lineWidth = s * 0.24; ctx.beginPath(); ctx.moveTo(w / 2 + s * 0.8, y); ctx.quadraticCurveTo(w / 2 + s * 1.3, y + s * 0.1, w / 2 + s * 1.22, y - s * 0.8); ctx.stroke(); ctx.beginPath(); ctx.ellipse(w / 2 + s * 1.36, y - s * 0.86, s * 0.27, s * 0.15, 0.2, 0, TAU); ctx.fill(); } },
  jackpot(77012344, "BURIED WITH ITS OWNER"),
];
const CAMELOT = [
  { back: ["#0c1644", "#2a4fa8", "#8ab8ec"], name: "The Castle", line: "KNIGHTLY RATES, TOWELS EXTRA", draw(ctx, w, h, t) { // white towers under coloured cones
    stars(ctx, w, h, t); const foot = h * 0.68; for (const [x, wide, top, c] of [[0.16, 0.13, 0.38, "#c8202c"], [0.84, 0.13, 0.38, "#c8202c"], [0.33, 0.12, 0.30, "#2350b8"], [0.67, 0.12, 0.30, "#2350b8"], [0.5, 0.16, 0.22, "#e8b23a"]]) { ctx.fillStyle = "#f4efe2"; ctx.fillRect(w * (x - wide / 2), h * top, w * wide, foot - h * top); ctx.fillStyle = "#d8d0c0"; ctx.fillRect(w * x, h * top, w * wide / 2, foot - h * top); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(w * (x - wide * 0.66), h * top); ctx.lineTo(w * x, h * (top - 0.15)); ctx.lineTo(w * (x + wide * 0.66), h * top); ctx.fill(); ctx.fillStyle = "#1c2444"; ctx.fillRect(w * (x - 0.014), h * (top + 0.06), w * 0.028, h * 0.045); ctx.strokeStyle = "#ffe08a"; ctx.lineWidth = 2; const wave = Math.sin(t * 5 + x * 9) * 3; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(w * x, h * (top - 0.19)); ctx.lineTo(w * x + w * 0.07, h * (top - 0.18) + wave); ctx.lineTo(w * x, h * (top - 0.165)); ctx.fill(); ctx.beginPath(); ctx.moveTo(w * x, h * (top - 0.15)); ctx.lineTo(w * x, h * (top - 0.19)); ctx.stroke(); }
    ctx.fillStyle = "#e8e0d0"; ctx.fillRect(0, h * 0.54, w, foot - h * 0.54); for (let i = 0; i < 12; i += 1) ctx.fillRect(w * (i / 12), h * 0.52, w * 0.045, h * 0.03); ctx.fillStyle = "#4a2a18"; ctx.beginPath(); ctx.arc(w / 2, h * 0.61, w * 0.075, Math.PI, 0); ctx.lineTo(w * 0.575, foot); ctx.lineTo(w * 0.425, foot); ctx.fill(); } },
  { back: ["#5a0d1c", "#a8202c", "#e8b23a"], name: "The Joust", line: "DINNER IS EATEN BY HAND, AS ARE THE LOSSES", draw(ctx, w, h, t) { // two lances meet over a shield
    const k = Math.abs(Math.sin(t * 1.1)); const cx = w / 2; const cy = h * 0.40; const s = w * 0.22; ctx.lineWidth = w * 0.035; ctx.lineCap = "round"; for (const q of [-1, 1]) { ctx.strokeStyle = q < 0 ? "#f4efe2" : "#ffd24a"; ctx.beginPath(); ctx.moveTo(cx + q * w * 0.46, cy + h * 0.17 * k); ctx.lineTo(cx - q * w * 0.36, cy - h * 0.16 * k); ctx.stroke(); }
    ctx.fillStyle = "#2350b8"; ctx.strokeStyle = "#ffe08a"; ctx.lineWidth = w * 0.022; ctx.beginPath(); ctx.moveTo(cx - s, cy - s); ctx.lineTo(cx + s, cy - s); ctx.quadraticCurveTo(cx + s, cy + s * 0.7, cx, cy + s * 1.35); ctx.quadraticCurveTo(cx - s, cy + s * 0.7, cx - s, cy - s); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#ffe08a"; ctx.beginPath(); for (let i = 0; i < 7; i += 1) ctx.lineTo(cx + s * [-0.6, -0.6, -0.25, 0, 0.25, 0.6, 0.6][i], cy + s * [0.4, -0.35, 0.05, -0.5, 0.05, -0.35, 0.4][i]); ctx.fill(); } },
  jackpot(50488210, "PULL IT OUT OF THE STONE YOURSELF"),
];

/** One line of prices that runs along the wall. */
function ribbon(ctx, w, h, t) {
  wash(ctx, 0, 0, w, h, ["#160a04", "#0a0502"]); const items = [["SHARKS 28", "DEALERS 17"], ["PAVILION DERBY", "LOOSE CHANGE 5-2"], ["RAIN BY FRIDAY", "+900"], ["ACES 104", "COMPS 101"], ["THE HOUSE", "UNDEFEATED"], ["YOUR PARLAY", "ONE LEG SHORT"], ["DEALER BUSTS NEXT", "+130"]]; const each = w * 0.32; const long = each * items.length; const run = (t * w * 0.035) % long;
  for (let i = 0; i < items.length * 2; i += 1) { const x = i * each - run; if (x < -each || x > w) continue; const [a, b] = items[i % items.length]; ctx.fillStyle = "#ff7a2a"; ctx.fillRect(x + 4, h * 0.34, h * 0.30, h * 0.30); text(ctx, a, x + h * 0.7, h * 0.54, h * 0.72, { align: "left", weight: 800, color: "#ffc46a", max: each * 0.52 }); text(ctx, b, x + each - h * 0.6, h * 0.54, h * 0.72, { align: "right", weight: 800, color: "#9affc0", max: each * 0.32 }); }
}
/** The board that hangs over the field. */
function score(ctx, w, h, t) {
  wash(ctx, 0, 0, w, h, ["#101a30", "#060a14"]); const n = Math.floor(t / 9); const ours = 21 + (Math.floor(n / 3) % 2) * 7; const clock = `${8 - (Math.floor(t / 60) % 8)}:${String(59 - (Math.floor(t) % 60)).padStart(2, "0")}`;
  for (const [x, name, points, c] of [[0.2, "SHARKS", ours, "#c8303a"], [0.8, "DEALERS", 17, "#2a58c8"]]) { ctx.fillStyle = c; ctx.fillRect(w * (x - 0.17), h * 0.08, w * 0.34, h * 0.22); text(ctx, name, w * x, h * 0.20, h * 0.15, { weight: 800, max: w * 0.31 }); text(ctx, String(points), w * x, h * 0.56, h * 0.42, { weight: 800, color: "#ffd36a", glow: "#ff9a3a" }); }
  text(ctx, "4TH", w * 0.5, h * 0.20, h * 0.15, { weight: 700, color: "#cfe0f4" }); text(ctx, clock, w * 0.5, h * 0.48, h * 0.21, { weight: 800, color: "#9affc0", max: w * 0.25 }); text(ctx, ["MAKE SOME NOISE", "BETS CLOSE EVENTUALLY", "REFUNDS: SEE ROOF"][Math.floor(t / 7) % 3], w * 0.5, h * 0.90, h * 0.115, { weight: 700, color: "#ffb45a", max: w * 0.9 });
}

/** The wall of light over the festival stage: a sea by moonlight, rings on the beat, bars that jump, everything in the colours of an hour before sunrise. `part` is the piece of the whole that this screen shows, from 0 to 1. */
function rave(ctx, w, h, t, a = 0, b = 1) {
  const W = w / (b - a); ctx.translate(-a * W, 0); const beat = (t * 2) % 1; const kick = (1 - beat) ** 3; const scene = Math.floor(t / 12) % 3; const [cx, cy] = [W / 2, h * 0.52];
  wash(ctx, 0, 0, W, h, [["#160a3a", "#7a1f8a", "#ff6aa8"], ["#04103a", "#0a5aa0", "#46e0e8"], ["#1c0636", "#8a1fa0", "#ff9a4a"]][scene]);
  for (let i = 0; i < 70; i += 1) { ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.3 + i * 2.1)); ctx.fillStyle = "#fff"; const s = 1.5 + dice(i + 3) * 2.5; ctx.fillRect(dice(i) * W, dice(i + 90) * h * 0.55, s, s); }
  ctx.globalAlpha = 1;
  if (scene === 1) { // rays from the middle
    for (let i = 0; i < 18; i += 1) { const q = (i / 18) * TAU + t * 0.25; ctx.fillStyle = `rgba(255,255,255,${i % 2 ? 0.05 : 0.16 + kick * 0.12})`; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(q) * W, cy + Math.sin(q) * W); ctx.lineTo(cx + Math.cos(q + 0.17) * W, cy + Math.sin(q + 0.17) * W); ctx.fill(); }
  } else if (scene === 2) { // palms before the sun
    ctx.fillStyle = "#ffd27a"; ctx.beginPath(); ctx.arc(cx, h * 0.6, h * (0.36 + kick * 0.03), 0, TAU); ctx.fill(); ctx.fillStyle = "#8a1fa0"; for (let i = 0; i < 6; i += 1) ctx.fillRect(cx - h * 0.45, h * (0.62 + i * 0.055), h * 0.9, h * (0.008 + i * 0.004));
    for (let i = 0; i < 8; i += 1) { const x = W * (0.05 + i * 0.129); const y = h * (0.40 + dice(i + 7) * 0.16); const lean = Math.sin(t * 0.8 + i) * h * 0.02; ctx.strokeStyle = "#1a0830"; ctx.lineWidth = h * 0.016; ctx.beginPath(); ctx.moveTo(x, h); ctx.quadraticCurveTo(x + h * 0.03, h * 0.7, x + lean, y); ctx.stroke(); ctx.lineWidth = h * 0.012; for (let k = 0; k < 7; k += 1) { const q = Math.PI * (1.02 + k * 0.16); ctx.beginPath(); ctx.moveTo(x + lean, y); ctx.quadraticCurveTo(x + lean + Math.cos(q) * h * 0.12, y + Math.sin(q) * h * 0.12, x + lean + Math.cos(q) * h * 0.22, y + Math.sin(q) * h * 0.06 + h * 0.06); ctx.stroke(); } }
  } else { // the sea, three rows of waves
    for (let k = 0; k < 4; k += 1) { const y = h * (0.62 + k * 0.10); ctx.fillStyle = ["#6a2a9a", "#4a2a90", "#2c2478", "#181650"][k]; ctx.beginPath(); ctx.moveTo(0, h); for (let x = 0; x <= W; x += W / 60) ctx.lineTo(x, y + Math.sin(x / h * (5 - k) + t * (1.4 + k * 0.4) + k * 2) * h * 0.03); ctx.lineTo(W, h); ctx.fill(); }
  }
  for (let i = 0; i < 3; i += 1) { const q = ((t * 0.5 + i / 3) % 1); ctx.strokeStyle = `rgba(255,210,245,${(1 - q) * 0.7})`; ctx.lineWidth = h * 0.014; ctx.beginPath(); ctx.arc(cx, cy, h * (0.3 + q * 1.5), 0, TAU); ctx.stroke(); }
  const n = 56; for (let i = 0; i < n; i += 1) { const m = Math.abs(i - (n - 1) / 2) / (n / 2); const v = (0.05 + 0.22 * Math.abs(Math.sin(t * (3 + (i % 5) * 0.6) + i * 1.7)) * (0.35 + m)) * (0.8 + kick * 0.4) * h; ctx.fillStyle = `hsl(${310 - m * 125}, 95%, ${62 + kick * 8}%)`; ctx.fillRect((i + 0.18) * W / n, h - v, W / n * 0.64, v); }
  ctx.fillStyle = "rgba(0,0,0,0.16)"; for (let y = 0; y < h; y += 8) ctx.fillRect(0, y, W, 1.5); // the rows of the panels
}

const film = (draw, size = [768, 384], fps = 12) => ({ size, fps, draw });
export const PAINTERS = {
  rave_wall: film((ctx, w, h, t) => rave(ctx, w, h, t), [1024, 456], 14), rave_left: film((ctx, w, h, t) => rave(ctx, w, h, t + 4, 0, 0.42), [256, 326], 8), rave_right: film((ctx, w, h, t) => rave(ctx, w, h, t + 4, 0.58, 1), [256, 326], 8),
  mega_jackpot: meter("MEGA JACKPOT", 128465017),
  fortune_favours: meter("FORTUNE FAVOURS", 0, { sub: "THE HOUSE, HISTORICALLY", back: ["#6a1a10", "#240806"], glow: "#ff6a3a" }),
  tower_gold: meter("GRAND", 4418230, { size: [512, 220], rate: 61 }), tower_reef: meter("REEF RICHES", 8824011, { size: [512, 220], rate: 43, back: ["#0a4450", "#031418"], ink: "#b8fff4", glow: "#3ae0d0" }),
  odds: board("TONIGHT · SPREADS", "#ffc24a", [["Sharks", "-3.5", "-110"], ["Dealers", "+3.5", "-110"], ["Aces", "-1.5", "+165"], ["Comps", "+1.5", "-190"], ["Sphinxes", "-7", "-108"], ["Valets", "+7", "-112"], ["Buffets", "-2", "O 54"], ["Bellhops", "+2", "U 54"]]),
  futures: board("FUTURES", "#7ae0f0", [["Rain by Friday", "9-1", "+900"], ["Kona finds shade", "5-12", "-240"], ["Buffet runs out of crab", "3-2", "+150"], ["Dealer busts next", "13-10", "+130"], ["You leave up", "25-1", "+2500"], ["Carl gets a cab", "4-1", "+400"], ["Sal hits the bonus", "13-2", "+650"], ["One more hand", "1-50", "-5000"]]),
  tote: { size: [768, 256], fps: 4, draw: tote }, race: film(race), gridiron: film(gridiron, [1024, 320]), hoops: film(hoops), bout: film(bout), fight_tape: film(fight, [1024, 432], 6), jumping: film(jumping), dressage: film(dressage, [768, 310]),
  boulevard: film(boulevard, [512, 640], 14), pharaoh: film((ctx, w, h, t) => herald(ctx, w, h, t, PHARAOH), [512, 640], 12), camelot: film((ctx, w, h, t) => herald(ctx, w, h, t, CAMELOT), [512, 640], 12), ribbon: film(ribbon, [2048, 56], 15), score: film(score, [448, 200], 4),
  stop_sea: promo([["Shark Reef", "ONE STOP SOUTH"], ["Wave pool", "NO SURFING ON THE GUESTS"]], ["#06303c", "#0f8f98", "#f0c078"], [304, 512]), stop_gold: promo([["Feathers", "TWO SHOWS NIGHTLY"], ["The Buffet", "BRING A SECOND PAIR OF TROUSERS"]], ["#5a1040", "#d8385a", "#f8b85a"], [304, 512]),
  promo_gold: promo([["Feeling lucky?", "STATISTICALLY, NO"], ["The Buffet", "OPEN UNTIL THE CRAB IS GONE"], ["Free parking", "ASK WHAT IT COSTS"]], ["#5a1020", "#b0502a", "#f0b060"]), promo_sea: promo([["South Seas", "THE BEACH IS THROUGH THE SOUTH FLOOR"], ["Shark Reef", "THEY ARE THE HONEST ONES"], ["Tonight", "THE CEILING, LIVE"]], ["#06303c", "#0f7078", "#f0a878"]),
};

/**
 * Plates beside doors and signs on walls whose words belong to the stay, such as the number of the guest's own room: one sheet for all of a room (`live: "screen:plates"`),
 * two plates a row, 2 to 1, for the first twelve words, then two long ones, 4 to 1, a row each. Drawn once.
 */
export const PLATES = [512, 1024];
export function plates(ctx, words) {
  const rows = 8; const h = PLATES[1] / rows; ctx.fillStyle = "#120d10"; ctx.fillRect(0, 0, ...PLATES);
  words.forEach((word, i) => {
    if (!word) return; const long = i >= 12; const w = long ? PLATES[0] : PLATES[0] / 2; const x = long ? 0 : (i % 2) * w; const y = (long ? i - 6 : i >> 1) * h; if (y >= PLATES[1]) return;
    wash(ctx, x, y, w, h, long ? ["#2a1a22", "#1a1016"] : ["#241820", "#150e13"]); ctx.strokeStyle = "#d8a650"; ctx.lineWidth = 5; ctx.strokeRect(x + 9, y + 9, w - 18, h - 18); ctx.lineWidth = 1.5; ctx.strokeRect(x + 17, y + 17, w - 34, h - 34);
    text(ctx, word, x + w / 2, y + h * 0.53, h * (long ? 0.44 : 0.5), { font: FONT_DISPLAY, weight: 400, color: "#ffe0a0", max: w * 0.82 });
  });
}

/** Size of the picture a screen gets. */
export const screenSize = (name) => PAINTERS[name]?.size ?? [512, 256];
/** Painted pictures let go of their canvas once they are on the card (kit.js); one that is painted again and again keeps it. */
function held(map) { const canvas = map.image; Object.defineProperty(map.source, "data", { configurable: true, writable: true, value: canvas }); map.onUpdate = null; return canvas; }
/** @param {Record<string, object>} screens textures on canvases, by name @returns a ticker for the room */
export function playScreens(screens, quality = "high") {
  const slow = quality === "low" ? 0.5 : 1; const all = Object.entries(screens).filter(([name]) => PAINTERS[name]).map(([name, map], i) => ({ map, ...PAINTERS[name], ctx: held(map).getContext("2d"), due: i * 0.02 })); let next = 0;
  const paint = (one, t) => { const { width, height } = one.map.image; one.ctx.save(); one.ctx.setTransform(1, 0, 0, 1, 0, 0); one.draw(one.ctx, width, height, t); one.ctx.restore(); one.map.needsUpdate = true; };
  for (const one of all) paint(one, 40);
  return (t) => {
    if (SHARED.uCalm.value) return;
    for (let k = 0; k < all.length; k += 1) { const one = all[(next + k) % all.length]; if (t < one.due && one.due - t < 5) continue; one.due = t + 1 / (one.fps * slow); next = (next + k + 1) % all.length; paint(one, 40 + t); return; }
  };
}
