/** The gaming floor: slot machines, table games, the cage and the kiosks. */
import { FONT_DISPLAY, FONT_SCRIPT, FONT_UI, PAL, canvasTexture, css, defineProp } from "../kit.js";

/**
 * Small parts get fewer segments, which keeps a full floor of machines light.
 * `scale` is how small the whole thing is drawn: a toy horse needs less than a horse.
 */
function thrifty(p, scale = 1) {
  const { box, cyl, sphere, move } = p;
  const cap = (size, seg) => Math.min(seg, size * scale < 0.012 ? 5 : size * scale < 0.02 ? 6 : size * scale < 0.045 ? 8 : size * scale < 0.1 ? 12 : 48);
  p.box = (w, h, d, o = {}) => box.call(p, w, h, d, { seg: (o.bevel ?? Math.min(w, h, d) * 0.12) * scale > 0.03 ? 2 : 1, ...o });
  p.cyl = (a, b, h, o = {}) => cyl.call(p, a, b, h, { ...o, seg: cap(Math.max(a, b), o.seg ?? 18) });
  p.sphere = (radius, o = {}) => sphere.call(p, radius, { ...o, seg: cap(radius, o.seg ?? 16) });
  if (scale < 0.5) p.capsule = (radius, length, o = {}) => p.sphere(radius, { ...o, scale: [1, 1 + length / radius / 2, 1] });
  p.move = (at, build, tick, still) => move.call(p, at, (m) => build(thrifty(m)), tick, still);
  return p;
}
const define = (name, build, meta) => defineProp(name, (p, v) => build(thrifty(p), v), meta);

/** Centred lettering for painted panels. */
function letter(ctx, text, x, y, size, { font = FONT_DISPLAY, color = "#ffdf9a", weight = "", max, align = "center", glow } = {}) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${font}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = "middle";
  if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = size * 0.35; }
  ctx.fillText(text, x, y, max);
  ctx.restore();
}

function wash(ctx, w, h, stops, across = false) {
  const g = ctx.createLinearGradient(0, 0, across ? w : 0, across ? 0 : h);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
}

/**
 * A picture with frames, in one draw call: `draw(ctx, w, h, i, n)` paints each
 * cell of a `cols` × `rows` sheet and `pick(t, n)` says which one shows (default:
 * in turn at `fps`). Every prop using the same key plays in step. `still` is
 * the moment it holds for a guest who asked for reduced motion.
 */
function film(p, w, h, { key, cols = 4, rows = 2, fps = 6, pick, draw, res = 256, still = 0, ...opts }) {
  const n = cols * rows; const W = Math.round(res); const H = Math.round((res * h) / w);
  const tex = canvasTexture(`pic:${key}`, W * cols, H * rows, (ctx) => {
    for (let i = 0; i < n; i += 1) {
      ctx.save(); ctx.translate((i % cols) * W, Math.floor(i / cols) * H);
      ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); draw(ctx, W, H, i, n); ctx.restore();
    }
  });
  tex.repeat.set(1 / cols, 1 / rows);
  p.picture(w, h, { key, res, draw, ...opts });
  p.move({}, () => {}, (o, t, instance) => {
    if (instance) return;
    const f = pick ? pick(t, n) : Math.floor(t * fps) % n;
    tex.offset.set((f % cols) / cols, 1 - (Math.floor(f / cols) + 1) / rows);
  }, still);
}

/** Lights running round the edge of a painted sign; frame `i` moves them on by one. */
function bulbs(ctx, w, h, i, { step = 16, r = 3.4, on = "#fff4c8", off = "#8a4a20", inset = 8 } = {}) {
  const W = w - inset * 2; const H = h - inset * 2; const per = 2 * (W + H); const n = Math.round(per / step / 4) * 4;
  for (let k = 0; k < n; k += 1) {
    let d = (k / n) * per; let x = inset; let y = inset;
    if (d < W) x += d; else if ((d -= W) < H) { x += W; y += d; } else if ((d -= H) < W) { x += W - d; y += H; } else y += H - (d - W);
    ctx.fillStyle = (k + i) % 4 < 2 ? on : off; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  }
}

/** Steps through a spin: all reels, then one, two and three at rest, then the result. */
const spinPick = (phase) => (t) => {
  const u = (t + phase) % 9; const f = Math.floor(t * 14);
  if (u < 1.6) return f % 3;
  if (u < 2.2) return 3 + (f % 2);
  if (u < 2.9) return 5 + (f % 2);
  if (u < 5) return 7;
  if (u < 6.6) return 8 + (Math.floor(t * 5) % 2);
  return 10 + (Math.floor(t * 2.5) % 2);
};

// ─── Slot machines ─────────────────────────────────────────────────────────

const SLOT_THEMES = {
  sevens: { c: 0xd42a3e, glow: 0xff5a4a, name: "Lucky 7s", sym: ["7", "7", "7"], bg: ["#5a0a18", "#e0403a"] },
  fortune: { c: 0xe0962a, glow: 0xffc24a, name: "Fortune", sym: ["★", "福", "★"], bg: ["#5a1608", "#f0a030"] },
  reef: { c: 0x1f9aa8, glow: 0x4ae4e8, name: "Shark Reef", sym: ["◆", "♠", "◆"], bg: ["#04283c", "#24a8b8"] },
  neon: { c: 0xc03a98, glow: 0xff6ad0, name: "Neon Nights", sym: ["♥", "7", "♥"], bg: ["#30083c", "#d04ab0"] },
  tiki: { c: 0x3f9a4a, glow: 0x8af070, name: "Tiki Gold", sym: ["♣", "BAR", "♣"], bg: ["#0c3a1c", "#58b850"] },
  diamond: { c: 0x3a62c8, glow: 0x7ab4ff, name: "Diamonds", sym: ["♦", "♦", "♦"], bg: ["#0a1850", "#4a86e8"] },
};
/** Twelve frames of one spin, a win and the machine asking for more. */
function reelScreen(t) {
  return (ctx, w, h, i) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w * 0.75);
    g.addColorStop(0, t.bg[1]); g.addColorStop(1, t.bg[0]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    if (i > 9) {
      for (let k = 0; k < 20; k += 1) { ctx.fillStyle = css(t.glow, (k + i) % 2 ? 0.5 : 0.12); ctx.beginPath(); ctx.moveTo(w / 2, h * 0.48); ctx.arc(w / 2, h * 0.48, w, (k / 20) * 6.283, ((k + 1) / 20) * 6.283); ctx.fill(); }
      letter(ctx, "BONUS", w / 2, h * 0.36, h * 0.3, { font: FONT_UI, weight: 800, color: i % 2 ? "#ffffff" : "#ffe07a", glow: css(t.c), max: w * 0.9 });
      letter(ctx, i % 2 ? "ONE MORE" : "SO CLOSE", w / 2, h * 0.7, h * 0.17, { font: FONT_UI, weight: 800, color: "#fff6d0", max: w * 0.9 });
      return;
    }
    const still = i < 3 ? 0 : (i < 5 ? 1 : (i < 7 ? 2 : 3)); const win = i > 7;
    for (let k = 0; k < 3; k += 1) {
      const x = w * (0.04 + k * 0.313); const rw = w * 0.295;
      const rg = ctx.createLinearGradient(0, h * 0.06, 0, h * 0.82);
      rg.addColorStop(0, "#b8a890"); rg.addColorStop(0.5, win && i % 2 ? "#ffe27a" : "#fffdf4"); rg.addColorStop(1, "#b8a890");
      ctx.save(); ctx.fillStyle = rg; ctx.beginPath(); ctx.roundRect(x, h * 0.06, rw, h * 0.76, 6); ctx.fill(); ctx.clip();
      ctx.fillStyle = css(t.c);
      if (k < still) {
        ctx.font = `800 ${t.sym[k].length > 1 ? h * 0.24 : h * 0.5}px ${FONT_UI}`; ctx.fillText(t.sym[k], x + rw / 2, h * 0.45, rw * 0.9);
        ctx.font = `800 ${h * 0.2}px ${FONT_UI}`; ctx.globalAlpha = 0.35;
        ctx.fillText(t.sym[(k + 1) % 3], x + rw / 2, h * 0.1); ctx.fillText(t.sym[(k + 2) % 3], x + rw / 2, h * 0.79);
      } else {
        // A reel on the move: the same symbols, smeared.
        for (let q = 0; q < 5; q += 1) for (let b = 0; b < 4; b += 1) { ctx.globalAlpha = 0.2; ctx.font = `800 ${h * 0.3}px ${FONT_UI}`; ctx.fillText(t.sym[(q + k) % 3], x + rw / 2, h * (-0.1 + q * 0.27 + ((i + k) % 3) * 0.09 + b * 0.035), rw * 0.9); }
      }
      ctx.restore();
    }
    ctx.fillStyle = win ? "rgba(255,90,60,0.9)" : "rgba(255,240,180,0.9)"; ctx.fillRect(0, h * 0.44, w, h * (win ? 0.035 : 0.022));
    ctx.fillStyle = win ? "#ffffff" : "#ffe9a8"; ctx.font = `700 ${h * 0.11}px ${FONT_UI}`; ctx.fillText(win ? "WIN 25   (YOU BET 40)" : "CREDIT 1,240   WIN 0", w / 2, h * 0.92, w * 0.94);
  };
}

function marquee(kind) {
  const t = SLOT_THEMES[kind];
  return (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, t.bg[1]); g.addColorStop(1, t.bg[0]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#fff4cc"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = `${h * 0.62}px ${FONT_SCRIPT}`;
    ctx.shadowColor = css(t.glow); ctx.shadowBlur = h * 0.25;
    ctx.fillText(t.name, w / 2, h * 0.52, w * 0.9);
  };
}

/** One upright cabinet, 0.86 wide, facing +Z. `stool` adds a seat in front. */
define("slot", (p, { kind = "sevens", stool = true }) => {
  const t = SLOT_THEMES[kind];
  p.block(0.84, 0.62, 0.62, { at: [0, 0, -0.06], color: 0x17121e, mat: "gloss", bevel: 0.03 });
  p.box(0.7, 0.36, 0.02, { at: [0, 0.34, 0.255], color: t.c, grad: 0x1a1020, mat: "gloss", bevel: 0.008 });
  // Button deck slopes toward the player.
  p.box(0.84, 0.09, 0.36, { at: [0, 0.68, 0.2], rot: [0.32, 0, 0], color: 0x231a2c, mat: "lacquer", bevel: 0.03 });
  for (let i = 0; i < 5; i += 1) p.cyl(0.036, 0.04, 0.03, { at: [-0.27 + i * 0.105, 0.735, 0.24], rot: [0.32, 0, 0], color: i === 4 ? 0xffd05a : 0xffffff, mat: "glow", boost: 1.1, seg: 12 });
  p.cyl(0.062, 0.068, 0.04, { at: [0.3, 0.735, 0.24], rot: [0.32, 0, 0], color: 0xff4a3a, mat: "glow", boost: 1.4, seg: 16 });
  // Screen body leans back a little.
  p.group({ at: [0, 0.74, 0.02], rot: [-0.1, 0, 0] }, () => {
    p.block(0.84, 0.86, 0.3, { at: [0, 0, -0.12], color: 0x17121e, mat: "gloss", bevel: 0.03 });
    film(p, 0.68, 0.5, { key: `reel-${kind}`, at: [0, 0.32, 0.036], res: 256, cols: 4, rows: 3, boost: 1.2, pick: spinPick(Object.keys(SLOT_THEMES).indexOf(kind) * 1.7), still: 22 - Object.keys(SLOT_THEMES).indexOf(kind) * 1.7, draw: reelScreen(t) });
    p.picture(0.68, 0.2, { key: `marq-${kind}`, at: [0, 0.71, 0.036], res: 256, boost: 1.35, draw: marquee(kind) });
    p.mirror((s) => p.box(0.028, 0.8, 0.03, { at: [s * 0.395, 0.43, 0.035], color: t.glow, mat: "glow", boost: 1.9, bevel: 0 }));
    p.box(0.8, 0.02, 0.03, { at: [0, 0.6, 0.04], color: PAL.gold, mat: "metal", bevel: 0.006 });
    // Arched topper.
    p.extrude([[-0.4, 0], [0.4, 0], [0.36, 0.16], [0.22, 0.27], [0, 0.32], [-0.22, 0.27], [-0.36, 0.16]], 0.12, { at: [0, 0.86, -0.1], color: t.c, mat: "gloss", bevel: 0.02 });
    p.tube([[-0.4, 0.88, 0], [-0.36, 1.03, 0], [-0.22, 1.14, 0], [0, 1.19, 0], [0.22, 1.14, 0], [0.36, 1.03, 0], [0.4, 0.88, 0]], 0.016, { color: t.glow, mat: "glow", boost: 2.2, steps: 20, seg: 5 });
    p.sphere(0.062, { at: [0, 1.0, -0.02], scale: [1, 1, 0.5], color: 0xfff2c0, mat: "glow", boost: 1.7, seg: 12 });
    // Service candle: two lit bands on a stalk.
    p.post(0.014, 0.1, { at: [0.3, 1.02, -0.1], color: PAL.chrome, mat: "metal", seg: 6 });
    p.cyl(0.036, 0.036, 0.05, { at: [0.3, 1.14, -0.1], color: t.glow, mat: "glow", boost: 1.5, seg: 10 }); p.cyl(0.036, 0.036, 0.05, { at: [0.3, 1.195, -0.1], color: 0xfff6dc, mat: "glow", boost: 1.2, seg: 10 });
    p.mirror((k) => p.box(0.03, 0.78, 0.26, { at: [k * 0.425, 0.44, -0.12], color: t.c, mat: "gloss", bevel: 0.01 }));
  });
  p.box(0.62, 0.018, 0.02, { at: [0, 0.14, 0.262], color: t.glow, mat: "glow", boost: 1.6, bevel: 0 });
  // The back shows in island rows, so it is finished too.
  p.box(0.66, 1.1, 0.02, { at: [0, 0.86, -0.4], rot: [-0.06, 0, 0], color: t.c, grad: 0x1a1020, mat: "gloss", bevel: 0.008 });
  p.box(0.5, 0.025, 0.03, { at: [0, 1.3, -0.44], color: t.glow, mat: "glow", boost: 1.5, bevel: 0 });
  p.halo({ at: [0, 1.25, 0.35], color: t.glow, size: 1.5, alpha: 0.2, flicker: 0.12 });
  if (stool) p.group({ at: [0, 0, 0.76] }, () => stoolShape(p, Math.PI));
}, { solid: [0.9, 0.9] });

/** Frames of a meter that only ever climbs: the last digits are never still. */
const meter = (amount, i) => amount.replace(/\d{2}$/, String(10 + ((i * 37 + 13) % 90)));

/** A jackpot pylon for the end or middle of a slot aisle, a coin turning on its crown. */
define("jackpotTower", (p, { c = 0xffc24a, text = "MEGA JACKPOT", amount = "$1,284,650", body = 0x6b1d34 }) => {
  p.cyl(0.62, 0.7, 0.2, { at: [0, 0.1, 0], color: 0x17121e, mat: "lacquer", seg: 40 });
  p.torus(0.64, 0.025, { at: [0, 0.2, 0], rot: [Math.PI / 2, 0, 0], color: c, mat: "glow", boost: 1.45, seg: 48 });
  p.cyl(0.34, 0.42, 1.5, { at: [0, 0.95, 0], color: body, mat: "gloss", seg: 32 });
  p.radial(10, 0.4, () => p.box(0.03, 1.4, 0.03, { at: [0, 0.95, 0], rot: [0.05, 0, 0], color: PAL.gold, mat: "metal", bevel: 0.008 }));
  // The drum flares downward so its panels tip up toward the camera.
  p.cyl(0.66, 0.96, 0.74, { at: [0, 2.05, 0], color: body, mat: "gloss", seg: 40 });
  p.lathe([[0.66, 0], [0.64, 0.06], [0.5, 0.1], [0.46, 0.18], [0.3, 0.22], [0.26, 0.3], [0.001, 0.32]], { at: [0, 2.42, 0], color: 0x1c1018, mat: "lacquer", seg: 36 });
  p.radial(12, 0.4, (i) => p.box(0.045, 0.012, 0.3, { at: [0, 2.61, 0.02], rot: [0.42, 0, 0], color: i % 2 ? c : 0xfff0c0, mat: "glow", boost: 1.2, bevel: 0 }));
  p.torus(0.68, 0.032, { at: [0, 2.43, 0], rot: [Math.PI / 2, 0, 0], color: c, mat: "glow", boost: 1.45, seg: 48 });
  p.torus(0.97, 0.035, { at: [0, 1.68, 0], rot: [Math.PI / 2, 0, 0], color: c, mat: "glow", boost: 1.45, seg: 56 });
  p.radial(3, 0.85, (i) => {
    const panel = { at: [0, 2.06, 0.05], rot: [-0.385, 0, 0], boost: 1.35, draw: (ctx, w, h, f) => {
      wash(ctx, w, h, ["#4a0a20", "#1c0410"]); bulbs(ctx, w, h, f, { on: css(c), step: 13, r: 2.6, inset: 6 });
      letter(ctx, text, w / 2, h * 0.3, h * 0.24, { color: "#ffd98a", max: w * 0.84 });
      letter(ctx, meter(amount, f), w / 2, h * 0.65, h * 0.38, { font: FONT_UI, weight: 800, color: "#fff6d8", glow: css(c), max: w * 0.86 });
    } };
    if (i) p.picture(1.2, 0.56, { key: `jackpot-${text}-${amount}`, res: 320, ...panel }); else film(p, 1.2, 0.56, { key: `jackpot-${text}-${amount}`, res: 320, cols: 2, rows: 4, fps: 5, ...panel });
  });
  p.radial(12, 0.58, () => { p.sphere(0.04, { at: [0, 2.5, 0], color: 0xfff0c0, mat: "glow", boost: 1.9, seg: 8 }); });
  p.move({ at: [0, 3.12, 0] }, (m) => {
    m.cyl(0.34, 0.34, 0.07, { rot: [Math.PI / 2, 0, 0], color: PAL.gold, mat: "metal", seg: 40 }); m.torus(0.33, 0.035, { color: PAL.goldLight, mat: "metal", seg: 40 });
    for (const s of [1, -1]) m.group({ rot: [0, s > 0 ? 0 : Math.PI, 0] }, () => { m.torus(0.25, 0.012, { at: [0, 0, 0.04], color: c, mat: "glow", boost: 1.4, seg: 32, tubeSeg: 5 }); m.extrude(starShape(0.18, 0.075), 0.03, { at: [0, 0, 0.045], color: 0xfff0c0, mat: "glow", boost: 1.1 }); });
  }, (o, t) => { o.rotation.y = t * 1.1; });
  p.halo({ at: [0, 3.1, 0], color: c, size: 1.8, alpha: 0.28 });
  p.light({ at: [0, 3.2, 1.2], color: c, intensity: 7, distance: 6.5, halo: 0 });
}, { solid: [1.2, 1.2] });

/** Five-pointed star as an outline to extrude. */
function starShape(r, inner) {
  return Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 + Math.PI / 2; const k = i % 2 ? inner : r; return [Math.cos(a) * k, Math.sin(a) * k]; });
}

// ─── Table games ───────────────────────────────────────────────────────────

const CHIP_TONES = [0xb3263e, 0x1f7a4c, 0x1c1a24, 0x6b3a8c, 0xe2ac4a, 0x2f5ea8];

function chipStack(p, x, y, z, n, color, r = 0.036) {
  for (let i = 0; i < n; i += 1) {
    p.cyl(r, r, 0.012, { at: [x + (p.rand() - 0.5) * 0.005, y + 0.007 + i * 0.013, z], color: i % 2 ? color : 0xf4ead4, mat: "satin", seg: 14 });
  }
}

/** Dealer's chip tray along the straight edge. */
function chipTray(p, y, z, w = 0.8) {
  p.box(w, 0.05, 0.2, { at: [0, y + 0.012, z], color: 0x140f18, mat: "gloss", bevel: 0.012 });
  for (let i = 0; i < 8; i += 1) {
    p.cyl(0.034, 0.034, 0.16, { at: [-w / 2 + 0.06 + i * ((w - 0.12) / 7), y + 0.045, z], rot: [Math.PI / 2, 0, 0], color: CHIP_TONES[i % 6], mat: "satin", seg: 14 });
  }
}

/** Half-oval outline: straight dealer edge at -Z, curve toward the players. */
function kidney(w, d, inset = 0) {
  const pts = [];
  const a = w / 2 - inset; const b = d - inset;
  pts.push([-a, -inset * 0.2]);
  for (let i = 0; i <= 22; i += 1) {
    const t = Math.PI - (i / 22) * Math.PI;
    pts.push([Math.cos(t) * a, 0.18 + Math.sin(t) * (b - 0.18)]);
  }
  pts.push([a, -inset * 0.2]);
  return pts;
}

const FELT_CSS = { teal: ["#0f6a62", "#0a4a48"], wine: ["#7a1c34", "#520f22"], green: ["#1c6b40", "#0f4a2c"], navy: ["#24406e", "#15284a"], black: ["#2a2430", "#17121c"] };
function feltFill(ctx, w, h, felt) {
  const g = ctx.createRadialGradient(w / 2, h * 0.45, 10, w / 2, h / 2, w * 0.62);
  g.addColorStop(0, FELT_CSS[felt][0]); g.addColorStop(1, FELT_CSS[felt][1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
}

function blackjackFelt(felt) {
  return (ctx, w, h) => {
    feltFill(ctx, w, h, felt);
    ctx.strokeStyle = "#f2d48c"; ctx.fillStyle = "#f2d48c"; ctx.lineWidth = w * 0.004; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const cx = w / 2; const cy = h * -0.38;
    const arcText = (text, r, size, font) => {
      ctx.font = `${size}px ${font}`;
      const total = ctx.measureText(text).width / r;
      let a = Math.PI / 2 + total / 2;
      for (const ch of text) {
        const cw = ctx.measureText(ch).width / r;
        a -= cw / 2;
        ctx.save(); ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.rotate(a - Math.PI / 2); ctx.fillText(ch, 0, 0); ctx.restore();
        a -= cw / 2;
      }
    };
    arcText("BLACKJACK PAYS 3 TO 2", h * 0.8, h * 0.085, FONT_DISPLAY);
    arcText("Dealer stands on all 17s", h * 0.92, h * 0.055, FONT_DISPLAY);
    ctx.beginPath(); ctx.arc(cx, cy, h * 0.985, 0.5, Math.PI - 0.5); ctx.stroke();
    for (let i = 0; i < 6; i += 1) {
      const a = Math.PI / 2 + (i - 2.5) * 0.235; const r = h * 1.17;
      ctx.save(); ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.rotate(a - Math.PI / 2);
      ctx.beginPath(); ctx.arc(0, 0, h * 0.058, 0, 7); ctx.stroke(); ctx.restore();
    }
  };
}

function card(p, x, y, z, ry, face) {
  p.box(0.085, 0.004, 0.12, { at: [x, y, z], rot: [0, ry, 0], color: 0xfffaf0, mat: "satin", bevel: 0 });
  if (face != null) p.box(0.032, 0.002, 0.04, { at: [x, y + 0.0035, z], rot: [0, ry, 0], color: face ? 0xc8203a : 0x1a1420, mat: "matte", bevel: 0 });
  else p.box(0.066, 0.002, 0.1, { at: [x, y + 0.0035, z], rot: [0, ry, 0], color: PAL.crimson, mat: "satin", bevel: 0 });
}

/** Blackjack table, 2.5 × 1.5. Dealer stands on -Z, players on +Z. */
define("blackjackTable", (p, { felt = "teal", stools = 5 }) => {
  const Y = 0.86;
  p.group({ at: [0, 0, -0.62] }, () => {
    p.mirror((s) => {
      p.lathe([[0.001, 0], [0.24, 0], [0.26, 0.05], [0.12, 0.13], [0.1, 0.4], [0.16, 0.7], [0.24, 0.78], [0.001, 0.78]], { at: [s * 0.62, 0, 0.48], color: PAL.walnut, mat: "gloss", seg: 22 });
      p.torus(0.25, 0.018, { at: [s * 0.62, 0.05, 0.48], rot: [Math.PI / 2, 0, 0], color: PAL.gold, mat: "metal" });
    });
    p.extrude(kidney(2.44, 1.36, 0.08), 0.12, { at: [0, Y - 0.08, 0], rot: [Math.PI / 2, 0, 0], color: PAL.walnut, mat: "gloss", bevel: 0.02 });
    p.extrude(kidney(2.4, 1.33, 0.1), 0.02, { at: [0, Y + 0.004, 0], rot: [Math.PI / 2, 0, 0], color: { teal: 0x0c5650, wine: 0x641628, green: 0x155a36, navy: 0x1b3156, black: 0x1f1a24 }[felt], mat: "fabric" });
    // Padded leather rail follows the curve.
    const rail = kidney(2.44, 1.36, 0.02).map(([x, z]) => [x, Y + 0.012, z]);
    p.tube(rail, 0.075, { color: 0x24131a, mat: "satin", steps: 60, seg: 10 });
    p.tube(rail.map(([x, y, z]) => [x * 0.952, y + 0.026, z * 0.94]), 0.013, { color: PAL.gold, mat: "metal", steps: 60, seg: 6 });
    p.picture(2.1, 1.08, { key: `bj-${felt}`, at: [0, Y + 0.018, 0.6], rot: [-Math.PI / 2, 0, 0], res: 640, lit: true, transparent: true, finish: { roughness: 0.92 },
      draw: (ctx, w, h) => { ctx.save(); ctx.beginPath(); ctx.ellipse(w / 2, 0, w * 0.5, h, 0, 0, 7); ctx.clip(); blackjackFelt(felt)(ctx, w, h); ctx.restore(); } });
    chipTray(p, Y + 0.02, 0.1);
    p.box(0.2, 0.13, 0.26, { at: [0.78, Y + 0.08, 0.16], rot: [0, -0.35, 0], color: 0x181420, mat: "gloss", bevel: 0.02 });
    p.box(0.12, 0.05, 0.02, { at: [0.735, Y + 0.09, 0.29], rot: [0.4, -0.35, 0], color: 0xfffaf0, mat: "satin", bevel: 0 });
    card(p, -0.06, Y + 0.024, 0.36, 0, 1); card(p, 0.06, Y + 0.027, 0.36, 0, null);
    for (const [i, a] of [-0.86, -0.3, 0.3, 0.86].entries()) {
      const x = Math.sin(a) * 0.84; const z = 0.12 + Math.cos(a) * 0.78;
      card(p, x, Y + 0.024, z, a, i % 2); card(p, x + 0.045, Y + 0.03, z - 0.03, a, (i + 1) % 2);
      chipStack(p, x * 1.13, Y + 0.018, z + 0.1, 3 + (i * 2) % 5, CHIP_TONES[i]);
    }
    p.group({ at: [-0.92, Y + 0.02, 0.2], rot: [0, 0.5, 0] }, () => {
      p.box(0.24, 0.17, 0.02, { at: [0, 0.1, 0], rot: [-0.2, 0, 0], color: 0x15101c, mat: "gloss", bevel: 0.008 });
      p.picture(0.21, 0.14, { key: "bj-limits", at: [0, 0.103, 0.012], rot: [-0.2, 0, 0], res: 128, boost: 1.1, draw: (ctx, w, h) => { ctx.fillStyle = "#7a1028"; ctx.fillRect(0, 0, w, h); ctx.fillStyle = "#fff0c8"; ctx.textAlign = "center"; ctx.font = `700 ${h * 0.24}px ${FONT_UI}`; ctx.fillText("BLACKJACK", w / 2, h * 0.36, w * 0.9); ctx.font = `800 ${h * 0.34}px ${FONT_UI}`; ctx.fillText("$25–$5K", w / 2, h * 0.8, w * 0.9); } });
    });
    for (let i = 0; i < stools; i += 1) {
      const a = ((i - (stools - 1) / 2) / Math.max(1, stools - 1)) * 2.3;
      p.group({ at: [Math.sin(a) * 1.52, 0, 0.1 + Math.cos(a) * 1.56] }, () => stoolShape(p, a + Math.PI));
    }
  });
  p.light({ at: [0, 3.1, 0.5], color: 0xffd9a0, intensity: 7, distance: 6.5, halo: 0 });
}, { solid: [2.6, 1.6] });

function stoolShape(p, ry = 0, c = PAL.wine) {
  p.group({ rot: [0, ry, 0] }, () => {
    p.cyl(0.18, 0.2, 0.025, { at: [0, 0.013, 0], color: PAL.gold, mat: "metal", seg: 16 });
    p.post(0.028, 0.5, { color: PAL.gold, mat: "metal", seg: 10 });
    p.cyl(0.19, 0.17, 0.09, { at: [0, 0.54, 0], color: c, mat: "satin", seg: 18 });
    p.box(0.32, 0.3, 0.06, { at: [0, 0.78, -0.18], rot: [-0.12, 0, 0], color: c, mat: "satin", bevel: 0.03 });
  });
}

const REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
export const EURO_WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];

function rouletteFelt(felt) {
  return (ctx, w, h) => {
    feltFill(ctx, w, h, felt);
    const x0 = w * 0.07; const gw = w * 0.86; const cw = gw / 13; const y0 = h * 0.1; const ch = h * 0.18;
    ctx.strokeStyle = "#f4e6c0"; ctx.lineWidth = 2; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `700 ${ch * 0.5}px ${FONT_UI}`;
    ctx.fillStyle = "#1f8a4c"; ctx.fillRect(x0, y0, cw, ch * 3); ctx.strokeRect(x0, y0, cw, ch * 3); ctx.fillStyle = "#fff"; ctx.fillText("0", x0 + cw / 2, y0 + ch * 1.5);
    for (let n = 1; n <= 36; n += 1) {
      const col = Math.floor((n - 1) / 3); const row = 2 - ((n - 1) % 3);
      const x = x0 + cw * (col + 1); const y = y0 + ch * row;
      ctx.fillStyle = REDS.has(n) ? "#b01c34" : "#17121c"; ctx.fillRect(x, y, cw, ch); ctx.strokeRect(x, y, cw, ch);
      ctx.fillStyle = "#fff"; ctx.fillText(String(n), x + cw / 2, y + ch / 2);
    }
    ctx.font = `600 ${ch * 0.36}px ${FONT_UI}`; ctx.fillStyle = "#f4e6c0";
    ["1st 12", "2nd 12", "3rd 12"].forEach((t, i) => { ctx.strokeRect(x0 + cw * (1 + i * 4), y0 + ch * 3, cw * 4, ch * 0.75); ctx.fillText(t, x0 + cw * (3 + i * 4), y0 + ch * 3.38); });
    ["1–18", "EVEN", "RED", "BLACK", "ODD", "19–36"].forEach((t, i) => {
      const x = x0 + cw * (1 + i * 2); const y = y0 + ch * 3.75;
      if (t === "RED" || t === "BLACK") { ctx.fillStyle = t === "RED" ? "#b01c34" : "#17121c"; ctx.fillRect(x, y, cw * 2, ch * 0.75); }
      ctx.strokeRect(x, y, cw * 2, ch * 0.75); ctx.fillStyle = "#f4e6c0"; ctx.fillText(t, x + cw, y + ch * 0.38);
    });
  };
}

function wheelFace(ctx, w) {
  const c = w / 2; const step = (Math.PI * 2) / 37;
  ctx.fillStyle = "#3a1c10"; ctx.beginPath(); ctx.arc(c, c, c, 0, 7); ctx.fill();
  EURO_WHEEL.forEach((n, i) => {
    const a = i * step - Math.PI / 2 - step / 2;
    ctx.fillStyle = n === 0 ? "#1f8a4c" : (REDS.has(n) ? "#b8203a" : "#17121c");
    ctx.beginPath(); ctx.moveTo(c, c); ctx.arc(c, c, c * 0.97, a, a + step); ctx.fill();
    ctx.strokeStyle = "#d9b060"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.save(); ctx.translate(c, c); ctx.rotate(a + step / 2 + Math.PI / 2); ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = `700 ${w * 0.043}px ${FONT_UI}`; ctx.fillText(String(n), 0, -c * 0.85); ctx.restore();
  });
  ctx.strokeStyle = "#e8c070"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(c, c, c * 0.78, 0, 7); ctx.stroke();
  const g = ctx.createRadialGradient(c, c, 4, c, c, c * 0.56); g.addColorStop(0, "#8a5028"); g.addColorStop(1, "#4a2414"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c, c, c * 0.56, 0, 7); ctx.fill();
}

/** Roulette table, 3.6 × 1.6: wheel at -X, layout along +X. Croupier on -Z. */
define("rouletteTable", (p, { felt = "wine", stools = 4 }) => {
  const Y = 0.86;
  p.mirror((s) => p.block(0.42, 0.74, 0.62, { at: [s * 1.1, 0, 0], color: PAL.walnut, mat: "gloss", bevel: 0.05 }));
  p.box(3.5, 0.14, 1.5, { at: [0, Y - 0.08, 0], color: PAL.walnut, mat: "gloss", bevel: 0.06, seg: 3 });
  p.box(3.42, 0.03, 1.42, { at: [0, Y, 0], color: 0x24131a, mat: "satin", bevel: 0.014 });
  p.box(2.2, 0.012, 1.18, { at: [0.55, Y + 0.018, 0.02], color: 0x641628, mat: "fabric", bevel: 0 });
  p.picture(2.18, 1.16, { key: `rl-${felt}`, at: [0.55, Y + 0.026, 0.02], rot: [-Math.PI / 2, 0, 0], res: 768, lit: true, finish: { roughness: 0.9 }, draw: rouletteFelt(felt) });
  p.group({ at: [-1.08, Y, 0] }, () => {
    p.lathe([[0.001, 0.02], [0.44, 0.02], [0.52, 0.11], [0.6, 0.15], [0.64, 0.13], [0.64, 0], [0.001, 0]], { color: PAL.walnut, mat: "lacquer", seg: 52 });
    p.torus(0.6, 0.014, { at: [0, 0.15, 0], rot: [Math.PI / 2, 0, 0], color: PAL.gold, mat: "metal", seg: 52 });
    p.move({ at: [0, 0.06, 0] }, (m) => {
      m.picture(0.92, 0.92, { key: "wheel-face", at: [0, 0, 0], rot: [-Math.PI / 2, 0, 0], res: 512, lit: true, transparent: true, finish: { roughness: 0.35 }, draw: wheelFace });
      m.lathe([[0.11, 0], [0.06, 0.04], [0.025, 0.1], [0.05, 0.13], [0.02, 0.18], [0.001, 0.2]], { color: PAL.gold, mat: "metal" });
      m.radial(4, 0.09, () => m.cyl(0.011, 0.011, 0.15, { at: [0, 0.09, 0.02], rot: [Math.PI / 2, 0, 0], color: PAL.gold, mat: "metal", seg: 8 }));
    }, (o, t) => { o.rotation.y = t * 0.7; });
    p.move({ at: [0, 0.1, 0] }, (m) => m.sphere(0.024, { at: [0.45, 0, 0], color: 0xffffff, mat: "gloss", seg: 10 }), (o, t) => { o.rotation.y = -t * 1.9; });
  });
  for (let i = 0; i < 6; i += 1) for (let k = 0; k < 2; k += 1) chipStack(p, -0.28 + i * 0.075, Y + 0.02, -0.5 + k * 0.08, 5 + ((i + k) % 4), CHIP_TONES[i]);
  for (let i = 0; i < 9; i += 1) chipStack(p, -0.1 + p.rand() * 1.5, Y + 0.026, -0.3 + p.rand() * 0.75, 1 + Math.floor(p.rand() * 4), CHIP_TONES[i % 6]);
  // Results tower
  p.post(0.03, 0.55, { at: [-1.6, Y, -0.55], color: PAL.gold, mat: "metal" });
  p.box(0.3, 0.72, 0.07, { at: [-1.6, Y + 0.85, -0.55], color: 0x15101c, mat: "gloss", bevel: 0.02 });
  p.picture(0.25, 0.66, { key: "rl-history", at: [-1.6, Y + 0.85, -0.512], res: 96, boost: 1.4, draw: (ctx, w, h) => { ctx.fillStyle = "#0a0610"; ctx.fillRect(0, 0, w, h); ctx.font = `800 ${h * 0.09}px ${FONT_UI}`; ctx.textAlign = "center"; [17, 32, 0, 8, 25, 19, 11, 36].forEach((n, i) => { ctx.fillStyle = n === 0 ? "#4af08a" : (REDS.has(n) ? "#ff5a5a" : "#f4ead4"); ctx.fillText(String(n), w * (REDS.has(n) ? 0.3 : 0.7), h * (0.11 + i * 0.12)); }); } });
  for (let i = 0; i < stools; i += 1) p.group({ at: [-0.2 + i * (1.7 / Math.max(1, stools - 1)), 0, 1.1] }, () => stoolShape(p, Math.PI));
  p.light({ at: [0, 3.1, 0.5], color: 0xffd9a0, intensity: 8, distance: 7, halo: 0 });
}, { solid: [3.6, 1.6] });

function crapsFelt(ctx, w, h) {
  feltFill(ctx, w, h, "green");
  ctx.strokeStyle = "#f4e6c0"; ctx.fillStyle = "#f4e6c0"; ctx.lineWidth = 2.5; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const half = (ox, flip) => {
    const X = (v) => ox + (flip ? w * 0.5 - v : v);
    const rect = (x, y, rw, rh, text, size = 0.05, fill = null) => {
      const x0 = Math.min(X(x), X(x + rw)); if (fill) { ctx.save(); ctx.fillStyle = fill; ctx.fillRect(x0, y, rw, rh); ctx.restore(); }
      ctx.strokeRect(x0, y, rw, rh); ctx.font = `700 ${h * size}px ${FONT_UI}`; ctx.fillText(text, x0 + rw / 2, y + rh / 2, rw * 0.92);
    };
    const bw = w * 0.055;
    ["4", "5", "SIX", "8", "NINE", "10"].forEach((t, i) => rect(w * 0.09 + bw * i, h * 0.08, bw, h * 0.2, t, 0.075));
    rect(w * 0.03, h * 0.08, w * 0.06, h * 0.2, "D.C.", 0.045);
    rect(w * 0.03, h * 0.28, w * 0.39, h * 0.17, "COME", 0.11);
    rect(w * 0.03, h * 0.45, w * 0.39, h * 0.17, "2 · 3 · 4 · FIELD · 9 · 10 · 11 · 12", 0.055, "rgba(226,172,74,0.22)");
    rect(w * 0.03, h * 0.62, w * 0.39, h * 0.11, "Don't Pass Bar", 0.05);
    rect(w * 0.03, h * 0.73, w * 0.39, h * 0.16, "PASS LINE", 0.09);
  };
  half(0, false); half(w * 0.5, true);
  ctx.strokeRect(w * 0.43, h * 0.08, w * 0.14, h * 0.81);
  ctx.font = `700 ${h * 0.05}px ${FONT_UI}`;
  ["HARD 6", "HARD 10", "HARD 8", "HARD 4", "ANY 7", "ANY CRAPS"].forEach((t, i) => ctx.fillText(t, w * 0.5, h * (0.16 + i * 0.13), w * 0.12));
}

/** Craps tub, 4 × 1.8. Dealers on -Z, shooters on +Z. */
define("crapsTable", (p) => {
  const Y = 0.72;
  for (const x of [-1.35, 0, 1.35]) p.block(0.34, 0.6, 0.9, { at: [x, 0, 0], color: PAL.walnut, mat: "gloss", bevel: 0.05 });
  const W = 3.9; const D = 1.75;
  const loop = [];
  for (let i = 0; i < 40; i += 1) {
    const a = (i / 40) * Math.PI * 2; const k = 0.32;
    loop.push([Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** k * (W / 2 - 0.08), 0, Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** k * (D / 2 - 0.08)]);
  }
  p.box(W - 0.14, 0.14, D - 0.14, { at: [0, Y - 0.08, 0], color: PAL.walnut, mat: "gloss", bevel: 0.05 });
  p.box(W - 0.2, 0.01, D - 0.2, { at: [0, Y, 0], color: 0x155a36, mat: "fabric", bevel: 0 });
  p.picture(W - 0.44, D - 0.42, { key: "craps", at: [0, Y + 0.008, 0], rot: [-Math.PI / 2, 0, 0], res: 1024, lit: true, finish: { roughness: 0.92 }, draw: crapsFelt });
  // Tub walls: rubber inside, walnut outside, chip rail on top.
  const wall = (r, y, color, mat) => p.tube(loop.map(([x, , z]) => [x, y, z]), r, { closed: true, color, mat, steps: 80, seg: 6, tension: 0.4 });
  for (let i = 0; i < 4; i += 1) wall(0.055, Y + 0.05 + i * 0.075, i < 3 ? 0x5a1c24 : PAL.walnut, i < 3 ? "fabric" : "gloss");
  wall(0.085, Y + 0.33, PAL.walnut, "lacquer");
  p.tube(loop.map(([x, , z]) => [x * 0.985, Y + 0.415, z * 0.965]), 0.012, { closed: true, color: PAL.gold, mat: "metal", steps: 80, seg: 4, tension: 0.4 });
  for (let i = 0; i < 7; i += 1) chipStack(p, -1.5 + i * 0.5, Y + 0.01, 0.1 + (i % 3) * 0.16, 2 + (i * 3) % 5, CHIP_TONES[i % 6]);
  const die = (x, z, ry) => p.group({ at: [x, Y + 0.045, z], rot: [0, ry, 0] }, () => { p.box(0.075, 0.075, 0.075, { color: 0xd8203a, mat: "lacquer", bevel: 0.012 }); p.sphere(0.011, { at: [-0.018, 0.037, -0.018], color: 0xffffff, seg: 6 }); p.sphere(0.011, { at: [0.018, 0.037, 0.018], color: 0xffffff, seg: 6 }); });
  die(0.62, 0.26, 0.5); die(0.8, 0.12, 1.1);
  p.cyl(0.075, 0.075, 0.022, { at: [-0.95, Y + 0.02, -0.52], color: 0xfffaf0, mat: "satin" });
  for (const x of [-0.55, 0.55]) p.group({ at: [x, 0, -0.52] }, () => chipTray(p, Y + 0.012, 0, 0.6));
  p.light({ at: [0, 3.1, 0.5], color: 0xffd9a0, intensity: 9, distance: 7.5, halo: 0 });
}, { solid: [4, 1.8] });

/** Poker table, 3 × 1.7 racetrack oval with a dealer cut-out on -Z. */
define("pokerTable", (p, { felt = "navy", stools = 6 }) => {
  const Y = 0.84; const A = 1.42; const B = 0.8;
  const oval = (a, b, n = 44) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return [Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** 0.62 * a, Math.sin(t) * b]; });
  p.mirror((s) => p.lathe([[0.001, 0], [0.34, 0], [0.34, 0.05], [0.15, 0.12], [0.12, 0.6], [0.28, 0.74], [0.001, 0.74]], { at: [s * 0.62, 0, 0], color: PAL.walnut, mat: "gloss" }));
  p.extrude(oval(A - 0.03, B - 0.03), 0.1, { at: [0, Y - 0.06, 0], rot: [Math.PI / 2, 0, 0], color: PAL.walnut, mat: "gloss", bevel: 0.02 });
  p.extrude(oval(A - 0.1, B - 0.1), 0.02, { at: [0, Y + 0.004, 0], rot: [Math.PI / 2, 0, 0], color: { navy: 0x1b3156, green: 0x155a36, wine: 0x641628, teal: 0x0c5650, black: 0x1f1a24 }[felt], mat: "fabric" });
  p.tube(oval(A - 0.04, B - 0.04).map(([x, z]) => [x, Y + 0.02, z]), 0.082, { closed: true, color: 0x1c1016, mat: "satin", steps: 80, seg: 8 });
  p.tube(oval(A - 0.34, B - 0.3).map(([x, z]) => [x, Y + 0.018, z]), 0.007, { closed: true, color: PAL.goldLight, mat: "satin", steps: 72, seg: 4 });
  for (let i = 0; i < 5; i += 1) card(p, -0.24 + i * 0.12, Y + 0.02, -0.03, 0, i < 4 ? i % 2 : null);
  for (let i = 0; i < 6; i += 1) chipStack(p, -0.16 + (i % 3) * 0.09, Y + 0.014, 0.2 + Math.floor(i / 3) * 0.08, 3 + (i * 2) % 4, CHIP_TONES[i]);
  chipTray(p, Y + 0.012, -B + 0.2, 0.5);
  p.cyl(0.05, 0.05, 0.016, { at: [0.34, Y + 0.024, 0.18], color: 0xffffff, mat: "satin" });
  for (let i = 0; i < stools; i += 1) {
    const a = ((i + 0.5) / stools) * Math.PI * 1.44 - Math.PI * 0.72;
    const x = Math.sin(a); const z = Math.cos(a);
    const px = Math.sign(x) * Math.abs(x) ** 0.7 * (A + 0.28); const pz = z * (B + 0.36);
    p.group({ at: [px, 0, pz] }, () => stoolShape(p, Math.atan2(-px, -pz), 0x2a1a22));
    chipStack(p, px * 0.7, Y + 0.014, pz * 0.62, 4 + i % 4, CHIP_TONES[(i + 2) % 6]); card(p, px * 0.62, Y + 0.02, pz * 0.52, a, null);
  }
  p.light({ at: [0, 3.1, 0.5], color: 0xffd9a0, intensity: 7, distance: 6.5, halo: 0 });
}, { solid: [3, 1.7] });

// ─── Cage and kiosks ───────────────────────────────────────────────────────

/** Free-standing rewards or ticket kiosk with a tall touchscreen. */
define("kiosk", (p, { c = 0x2fb6b4, title = "REWARDS", line = "Tap to begin" }) => {
  p.block(0.6, 0.08, 0.5, { color: PAL.gold, mat: "metal", bevel: 0.03 });
  p.block(0.5, 1.72, 0.16, { at: [0, 0.06, -0.04], color: 0x15101c, mat: "lacquer", bevel: 0.05 });
  p.picture(0.4, 0.86, { key: `kiosk-${title}-${c}`, at: [0, 1.22, 0.046], res: 192, boost: 1.25, draw: (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, css(c)); g.addColorStop(1, "#160a1c"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#fff6dc"; ctx.textAlign = "center"; ctx.font = `${w * 0.2}px ${FONT_DISPLAY}`; ctx.fillText(title, w / 2, h * 0.24, w * 0.86);
    ctx.fillStyle = "rgba(255,255,255,0.16)"; for (let i = 0; i < 3; i += 1) { ctx.beginPath(); ctx.roundRect(w * 0.12, h * (0.38 + i * 0.13), w * 0.76, h * 0.1, 8); ctx.fill(); }
    ctx.fillStyle = "#ffd98a"; ctx.beginPath(); ctx.roundRect(w * 0.12, h * 0.82, w * 0.76, h * 0.1, 10); ctx.fill(); ctx.fillStyle = "#2a1206"; ctx.font = `700 ${w * 0.1}px ${FONT_UI}`; ctx.fillText(line, w / 2, h * 0.885, w * 0.7);
  } });
  p.mirror((s) => p.box(0.018, 1.6, 0.02, { at: [s * 0.24, 0.92, 0.05], color: c, mat: "glow", boost: 1.8, bevel: 0 }));
  p.halo({ at: [0, 1.2, 0.3], color: c, size: 1.6, alpha: 0.22 });
}, { solid: [0.8, 0.7] });


/**
 * Cashier's cage as a small building: lit back wall with a vault, clerk's floor,
 * barred counter. `w` tiles wide, 2 deep; the clerk stands in the back half. The
 * front stays under 2 high so the clerk's face is never behind a canopy.
 */
define("cashierCage", (p, { w = 6, text = "CASHIER", c = 0x7a2036 }) => {
  const H = 2.95;
  p.block(w, H, 0.12, { at: [0, 0, -0.93], color: PAL.walnut, mat: "gloss", bevel: 0.02 });
  p.box(w - 0.3, 1.5, 0.03, { at: [0, 1.35, -0.86], color: c, grad: 0x2a0d1c, mat: "satin", bevel: 0.01 });
  p.box(w + 0.06, 0.12, 0.3, { at: [0, H, -0.84], color: PAL.gold, mat: "metal", bevel: 0.03 });
  p.box(w - 0.2, 0.04, 0.04, { at: [0, H - 0.1, -0.76], color: 0xffcf8a, mat: "glow", boost: 1.7, bevel: 0 });
  p.picture(Math.min(w - 0.6, 3.6), 0.5, { key: `cage-back-${text}`, at: [0, 2.5, -0.84], res: 512, boost: 1.5, transparent: true, draw: (ctx, cw, ch) => letter(ctx, text, cw / 2, ch * 0.54, ch * 0.8, { max: cw * 0.96, glow: "#ff9a3a" }) });
  // Vault door, ajar on nothing: the money is always somewhere else.
  p.group({ at: [w / 2 - 0.95, 1.35, -0.82] }, () => {
    p.torus(0.62, 0.07, { color: PAL.gold, mat: "metal", seg: 40 });
    p.cyl(0.6, 0.6, 0.1, { rot: [Math.PI / 2, 0, 0], color: PAL.steel, mat: "brushed", seg: 40 });
    p.radial(1, 0, () => { for (let i = 0; i < 12; i += 1) { const a = (i / 12) * Math.PI * 2; p.sphere(0.035, { at: [Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.05], color: PAL.goldLight, mat: "metal", seg: 8 }); } });
    p.torus(0.2, 0.025, { at: [0, 0, 0.16], color: PAL.gold, mat: "metal", seg: 24 });
    for (let i = 0; i < 3; i += 1) p.box(0.46, 0.03, 0.03, { at: [0, 0, 0.16], rot: [0, 0, (i * Math.PI) / 3], color: PAL.gold, mat: "metal", bevel: 0.008 });
    p.cyl(0.06, 0.08, 0.12, { at: [0, 0, 0.1], rot: [Math.PI / 2, 0, 0], color: PAL.goldDeep, mat: "metal", seg: 14 });
  });
  // Rack of chips behind the clerk.
  for (let s = 0; s < 3; s += 1) {
    p.box(1.3, 0.04, 0.16, { at: [-w / 2 + 0.95, 0.95 + s * 0.36, -0.78], color: PAL.goldDeep, mat: "metal", bevel: 0.01 });
    for (let i = 0; i < 9; i += 1) p.cyl(0.05, 0.05, 0.2, { at: [-w / 2 + 0.4 + i * 0.137, 1.07 + s * 0.36, -0.78], color: CHIP_TONES[(i + s) % 6], mat: "satin", seg: 10 });
  }
  // Side returns, stepping down to the counter.
  p.mirror((k) => {
    p.block(0.12, 1.1, 1.6, { at: [k * (w / 2 - 0.06), 0, -0.1], color: PAL.walnut, mat: "gloss", bevel: 0.02 });
    p.block(0.1, 1.15, 0.9, { at: [k * (w / 2 - 0.06), 1.05, -0.45], color: PAL.walnut, mat: "gloss", bevel: 0.02 });
  });
  p.group({ at: [0, 0, 0.55] }, () => {
    p.block(w, 1, 0.7, { color: PAL.walnut, mat: "gloss", bevel: 0.03 });
    const n = Math.max(2, Math.round(w / 1.5));
    const step = w / n;
    for (let i = 0; i < n; i += 1) {
      const x = -w / 2 + (i + 0.5) * step;
      p.box(step - 0.2, 0.62, 0.03, { at: [x, 0.5, 0.355], color: c, mat: "satin", bevel: 0.012 });
      p.torus(0.14, 0.014, { at: [x, 0.5, 0.375], color: PAL.gold, mat: "metal", seg: 24 });
      p.extrude([[0, 0.09], [0.07, 0], [0, -0.09], [-0.07, 0]], 0.02, { at: [x, 0.5, 0.375], color: PAL.goldLight, mat: "metal", bevel: 0.006 });
      // Arched window with bars either side of the pay slot.
      const hw = step / 2 - 0.09;
      p.tube([[x - hw, 1.08, 0.12], [x - hw, 1.62, 0.12], [x - hw * 0.6, 1.86, 0.12], [x, 1.94, 0.12], [x + hw * 0.6, 1.86, 0.12], [x + hw, 1.62, 0.12], [x + hw, 1.08, 0.12]], 0.022, { color: PAL.gold, mat: "metal", steps: 22, seg: 5 });
      for (const f of [0.92, 0.76, 0.6, 0.44]) p.mirror((k) => p.post(0.01, 0.76 - f * f * 0.24, { at: [x + k * hw * f, 1.08, 0.12], color: PAL.gold, mat: "metal", seg: 6 }));
      p.box(0.42, 0.02, 0.26, { at: [x, 1.09, 0.2], color: PAL.goldDeep, mat: "brushed", bevel: 0.006 });
      chipStack(p, x - 0.12, 1.1, 0.24, 9, CHIP_TONES[i % 6], 0.042); chipStack(p, x - 0.02, 1.1, 0.24, 6, CHIP_TONES[(i + 2) % 6], 0.042); chipStack(p, x + 0.09, 1.1, 0.25, 11, CHIP_TONES[(i + 3) % 6], 0.042);
    }
    p.box(w + 0.1, 0.08, 0.92, { at: [0, 1.04, 0.05], color: 0x15101a, mat: "lacquer", bevel: 0.03 });
    p.box(w - 0.06, 0.02, 0.02, { at: [0, 0.95, 0.42], color: 0xffcf8a, mat: "glow", boost: 1.8, bevel: 0 });
    for (let i = 0; i <= n; i += 1) {
      const x = -w / 2 + 0.05 + (i * (w - 0.1)) / n;
      p.block(0.11, 0.95, 0.16, { at: [x, 1.07, 0.12], color: PAL.goldDeep, grad: PAL.gold, mat: "metal", bevel: 0.02 });
      p.sphere(0.085, { at: [x, 2.1, 0.12], color: 0xffe2b0, mat: "glow", boost: 1.5, seg: 12 });
      p.halo({ at: [x, 2.1, 0.12], color: 0xffc27a, size: 0.8, alpha: 0.3 });
    }
  });
  p.light({ at: [0, 2.9, 0.2], color: 0xffcf8a, intensity: 7, distance: 6.5, halo: 0 });
}, { solid: [6, 2] });

// ─── Floor finishes, dividers and wall dressing ────────────────────────────

/** Dark border with two gilt lines, so big floor art ends cleanly. */
function frame(ctx, w, h, u, ground, line) {
  ctx.strokeStyle = ground; ctx.lineWidth = u * 0.075; ctx.strokeRect(u * 0.0375, u * 0.0375, w - u * 0.075, h - u * 0.075);
  ctx.strokeStyle = line; for (const [i, lw] of [[0.014, 0.012], [0.06, 0.005], [0.075, 0.009]]) { ctx.lineWidth = u * lw; ctx.strokeRect(u * i, u * i, w - u * i * 2, h - u * i * 2); }
}

const RUG_ART = {
  medallion(ctx, w, h, c, c2) {
    ctx.fillStyle = css(c); ctx.fillRect(0, 0, w, h);
    const u = Math.min(w, h);
    for (const [inset, lw] of [[0.035, 0.022], [0.085, 0.007], [0.15, 0.007]]) { ctx.strokeStyle = css(c2); ctx.lineWidth = u * lw; ctx.strokeRect(u * inset, u * inset, w - u * inset * 2, h - u * inset * 2); }
    ctx.fillStyle = css(c2, 0.75);
    const band = (x, y, dx, dy, n) => { for (let i = 0; i < n; i += 1) { ctx.save(); ctx.translate(x + dx * i, y + dy * i); ctx.rotate(Math.PI / 4); ctx.fillRect(-u * 0.014, -u * 0.014, u * 0.028, u * 0.028); ctx.restore(); } };
    const nx = Math.round(w / u * 14); const ny = Math.round(h / u * 14);
    band(u * 0.118, u * 0.118, (w - u * 0.236) / nx, 0, nx + 1); band(u * 0.118, h - u * 0.118, (w - u * 0.236) / nx, 0, nx + 1);
    band(u * 0.118, u * 0.118, 0, (h - u * 0.236) / ny, ny + 1); band(w - u * 0.118, u * 0.118, 0, (h - u * 0.236) / ny, ny + 1);
    ctx.translate(w / 2, h / 2);
    ctx.strokeStyle = css(c2, 0.8); ctx.lineWidth = u * 0.006; for (const r of [0.25, 0.265, 0.135]) { ctx.beginPath(); ctx.arc(0, 0, u * r, 0, 7); ctx.stroke(); }
    for (const [r, n, a] of [[0.27, 18, 0.5], [0.18, 12, 0.7], [0.1, 8, 0.95]]) {
      ctx.fillStyle = css(c2, a);
      for (let i = 0; i < n; i += 1) { ctx.save(); ctx.rotate((i / n) * Math.PI * 2); ctx.beginPath(); ctx.ellipse(0, -u * r * 0.72, u * r * 0.11, u * r * 0.2, 0, 0, 7); ctx.fill(); ctx.restore(); }
    }
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (let i = 0; i < 3; i += 1) { ctx.save(); ctx.translate(sx * (w / 2 - u * 0.21), sy * (h / 2 - u * 0.21)); ctx.rotate(Math.atan2(-sy, -sx) + Math.PI / 2 + (i - 1) * 0.75); ctx.fillStyle = css(c2, 0.75); ctx.beginPath(); ctx.ellipse(0, -u * 0.045, u * 0.012, u * 0.045, 0, 0, 7); ctx.fill(); ctx.restore(); }
  },
  runner(ctx, w, h, c, c2) {
    ctx.fillStyle = css(c); ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = css(c2); ctx.fillRect(w * 0.05, 0, w * 0.025, h); ctx.fillRect(w * 0.925, 0, w * 0.025, h);
    const n = Math.round(h / w * 1.6);
    for (let i = 0; i < n; i += 1) { ctx.save(); ctx.translate(w / 2, ((i + 0.5) * h) / n); ctx.rotate(Math.PI / 4); ctx.strokeStyle = css(c2, 0.7); ctx.lineWidth = w * 0.014; ctx.strokeRect(-w * 0.14, -w * 0.14, w * 0.28, w * 0.28); ctx.fillStyle = css(c2, 0.55); ctx.fillRect(-w * 0.05, -w * 0.05, w * 0.1, w * 0.1); ctx.restore(); }
  },
  /** Lily pond: scalloped water, koi and one great gilded lotus. */
  lotus(ctx, w, h, c, c2) {
    const u = Math.min(w, h); const r = u * 0.075; const pond = ctx.createRadialGradient(w / 2, h / 2, u * 0.1, w / 2, h / 2, w * 0.6);
    pond.addColorStop(0, "#1c6a6c"); pond.addColorStop(0.55, css(c)); pond.addColorStop(1, "#041a22"); ctx.fillStyle = pond; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h / (r * 0.5) + 2; y += 1) for (let x = -1; x < w / (r * 2) + 1; x += 1) for (const k of [1, 0.66, 0.33]) { ctx.strokeStyle = css(c2, 0.07 + k * 0.09); ctx.lineWidth = u * 0.0022; ctx.beginPath(); ctx.arc((x + (y % 2) / 2) * r * 2, y * r * 0.5, r * k, Math.PI, 0); ctx.stroke(); }
    const pad = (x, y, s, turn) => { ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.fillStyle = "#1f6a44"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, s, 0.25, 6.03); ctx.fill(); ctx.strokeStyle = "rgba(190,230,150,0.5)"; ctx.lineWidth = s * 0.05; for (let i = 1; i < 9; i += 1) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(0.25 + i * 0.64) * s * 0.9, Math.sin(0.25 + i * 0.64) * s * 0.9); ctx.stroke(); } ctx.restore(); };
    [[0.11, 0.2, 0.09, 1], [0.17, 0.32, 0.055, 3], [0.88, 0.2, 0.08, 2], [0.1, 0.82, 0.07, 5], [0.9, 0.8, 0.1, 4], [0.82, 0.88, 0.05, 1], [0.36, 0.1, 0.05, 2], [0.66, 0.9, 0.06, 0]].forEach(([x, y, k, t]) => pad(w * x, h * y, u * k, t));
    const koi = (x, y, turn, tone) => { ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(u * 0.1, u * 0.1); ctx.fillStyle = "rgba(0,20,26,0.35)"; ctx.beginPath(); ctx.ellipse(0.1, 0.14, 1, 0.32, 0, 0, 7); ctx.fill(); ctx.fillStyle = tone; ctx.beginPath(); ctx.moveTo(1, 0); ctx.bezierCurveTo(0.6, -0.42, -0.3, -0.34, -0.9, -0.05); ctx.lineTo(-1.5, -0.42); ctx.quadraticCurveTo(-1.25, 0, -1.5, 0.42); ctx.lineTo(-0.9, 0.05); ctx.bezierCurveTo(-0.3, 0.34, 0.6, 0.42, 1, 0); ctx.fill(); ctx.beginPath(); ctx.ellipse(0.25, -0.42, 0.28, 0.1, 0.6, 0, 7); ctx.ellipse(0.25, 0.42, 0.28, 0.1, -0.6, 0, 7); ctx.fill(); ctx.fillStyle = "#fff6e8"; ctx.beginPath(); ctx.ellipse(0.35, 0, 0.26, 0.16, 0, 0, 7); ctx.ellipse(-0.4, 0.04, 0.2, 0.12, 0, 0, 7); ctx.fill(); ctx.restore(); };
    koi(w * 0.24, h * 0.62, -0.7, "#f0803a"); koi(w * 0.77, h * 0.36, 2.4, "#e84a3a"); koi(w * 0.72, h * 0.7, 0.5, "#f0b04a"); koi(w * 0.3, h * 0.26, 3.6, "#f4e2c4");
    ctx.save(); ctx.translate(w / 2, h / 2);
    for (const [n, len, wide, tone, a] of [[16, 0.36, 0.05, "#8a2a4a", 0.95], [12, 0.29, 0.055, "#c8507a", 0.95], [10, 0.21, 0.05, "#f0a0a8", 0.95], [8, 0.13, 0.036, "#ffe0c8", 1]]) for (let i = 0; i < n; i += 1) { ctx.save(); ctx.rotate(((i + (n % 4 ? 0.5 : 0)) / n) * 6.2832); ctx.globalAlpha = a; ctx.fillStyle = tone; ctx.strokeStyle = css(c2); ctx.lineWidth = u * 0.004; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-u * wide * 1.4, -u * len * 0.62, 0, -u * len); ctx.quadraticCurveTo(u * wide * 1.4, -u * len * 0.62, 0, 0); ctx.fill(); ctx.stroke(); ctx.restore(); }
    ctx.fillStyle = css(c2); ctx.beginPath(); ctx.arc(0, 0, u * 0.042, 0, 7); ctx.fill(); ctx.restore();
    frame(ctx, w, h, u, "#0a1c22", css(c2));
  },
  /** Loud on purpose: an arcade carpet with every shape the eighties had. */
  arcade(ctx, w, h, c, c2) {
    ctx.fillStyle = "#0a0a16"; ctx.fillRect(0, 0, w, h); const s = 54; let k = 7; const next = () => { k = (k * 1103515245 + 12345) % 2147483648; return k / 2147483648; };
    const tones = [css(c), css(c2), "#ffd24a", "#8a5af0", "#f4f0ff"]; ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (let y = 0; y < h / s + 1; y += 1) for (let x = 0; x < w / s + 1; x += 1) {
      ctx.save(); ctx.translate((x + next() * 0.7) * s, (y + next() * 0.7) * s); ctx.rotate(next() * 6.28); ctx.globalAlpha = 0.8; ctx.strokeStyle = ctx.fillStyle = tones[Math.floor(next() * 5)]; ctx.lineWidth = 4.5; const z = s * (0.18 + next() * 0.14); ctx.beginPath();
      const kind = Math.floor(next() * 6);
      if (kind === 0) { ctx.moveTo(-z * 1.6, 0); for (let i = 1; i < 7; i += 1) ctx.lineTo(-z * 1.6 + i * z * 0.55, i % 2 ? -z * 0.5 : z * 0.3); ctx.stroke(); }
      else if (kind === 1) { ctx.moveTo(0, -z); ctx.lineTo(z, z * 0.8); ctx.lineTo(-z, z * 0.8); ctx.closePath(); ctx.stroke(); }
      else if (kind === 2) { ctx.arc(0, 0, z * 0.7, 0, 7); ctx.stroke(); } else if (kind === 3) { ctx.arc(0, 0, z * 1.1, 0, 3.6); ctx.stroke(); }
      else if (kind === 4) for (let i = 0; i < 9; i += 1) ctx.fillRect((i % 3) * 9 - 9, Math.floor(i / 3) * 9 - 9, 4, 4); else ctx.fillRect(-z * 0.5, -z * 0.5, z, z);
      ctx.restore();
    }
    for (const [i, tone, lw] of [[0.016, css(c), 9], [0.034, css(c2), 5]]) { ctx.strokeStyle = tone; ctx.lineWidth = lw; ctx.strokeRect(w * i, w * i, w - w * i * 2, h - w * i * 2); }
  },
  /** A football field, woven, with the only two teams that matter. */
  gridiron(ctx, w, h, c) {
    for (let i = 0; i < 12; i += 1) { ctx.fillStyle = i % 2 ? css(c) : "#17482c"; ctx.fillRect((i * w) / 12, 0, w / 12 + 1, h); }
    ctx.fillStyle = "#14284e"; ctx.fillRect(0, 0, w / 12, h); ctx.fillStyle = "#7a1c2a"; ctx.fillRect((w * 11) / 12, 0, w / 12 + 1, h);
    ctx.strokeStyle = "rgba(250,246,230,0.85)"; ctx.lineWidth = 4; for (let i = 1; i < 12; i += 1) { ctx.beginPath(); ctx.moveTo((i * w) / 12, 0); ctx.lineTo((i * w) / 12, h); ctx.stroke(); }
    ctx.lineWidth = 2; for (let i = 5; i < 55; i += 1) for (const y of [0.04, 0.36, 0.64, 0.96]) { const x = w / 12 + ((i - 5) / 50) * w * (10 / 12); ctx.beginPath(); ctx.moveTo(x, h * y - 6); ctx.lineTo(x, h * y + 6); ctx.stroke(); }
    const f = { font: FONT_UI, weight: 800, color: "rgba(250,246,230,0.88)" };
    ["10", "20", "30", "40", "50", "40", "30", "20", "10"].forEach((t, i) => { letter(ctx, t, ((i + 2) * w) / 12, h * 0.86, h * 0.1, f); ctx.save(); ctx.translate(((i + 2) * w) / 12, h * 0.14); ctx.rotate(Math.PI); letter(ctx, t, 0, 0, h * 0.1, f); ctx.restore(); });
    for (const [x, t, r] of [[w / 24, "HOUSE", -1], [(w * 23) / 24, "GUESTS", 1]]) { ctx.save(); ctx.translate(x, h / 2); ctx.rotate((r * Math.PI) / 2); letter(ctx, t, 0, 0, w * 0.052, { ...f, color: "#ffe09a", max: h * 0.8 }); ctx.restore(); }
  },
  /** Black and gold fans, quiet money. */
  deco(ctx, w, h, c, c2) {
    ctx.fillStyle = css(c); ctx.fillRect(0, 0, w, h); const u = Math.min(w, h); const s = u / 5; const nx = Math.round(w / s); const sx = w / nx;
    for (let y = 0; y < h / (s * 0.5) + 1; y += 1) for (let x = -1; x <= nx; x += 1) { const cx = (x + (y % 2) / 2 + 0.5) * sx; const cy = (y + 1) * s * 0.5; ctx.fillStyle = css(c); ctx.beginPath(); ctx.arc(cx, cy, s * 0.5, Math.PI, 0); ctx.fill(); ctx.strokeStyle = css(c2, 0.55); ctx.lineWidth = u * 0.0035; for (const k of [0.5, 0.42, 0.2]) { ctx.beginPath(); ctx.arc(cx, cy, s * k, Math.PI, 0); ctx.stroke(); } for (let i = 1; i < 8; i += 1) { const a = Math.PI + (i / 8) * Math.PI; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * s * 0.2, cy + Math.sin(a) * s * 0.2); ctx.lineTo(cx + Math.cos(a) * s * 0.42, cy + Math.sin(a) * s * 0.42); ctx.stroke(); } }
    frame(ctx, w, h, u, css(c), css(c2));
  },
  /** Knotted silk with a mandala at its heart. */
  mandala(ctx, w, h, c, c2) {
    const u = Math.min(w, h); const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.55); g.addColorStop(0, "#7a2434"); g.addColorStop(1, css(c)); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < 15; y += 1) for (let x = 0; x < Math.round((15 * w) / h); x += 1) { const px = ((x + (y % 2) / 2) / 15) * h; const py = ((y + 0.5) / 15) * h; ctx.fillStyle = css((x + y) % 3 ? c2 : 0x2a8a84, 0.28); for (let k = 0; k < 4; k += 1) { ctx.save(); ctx.translate(px, py); ctx.rotate(k * 1.571 + 0.785); ctx.beginPath(); ctx.ellipse(0, -u * 0.014, u * 0.005, u * 0.012, 0, 0, 7); ctx.fill(); ctx.restore(); } }
    ctx.save(); ctx.translate(w / 2, h / 2);
    for (const [r, tone] of [[0.4, "#1c0c1c"], [0.385, css(c2)], [0.375, "#3a1030"], [0.29, css(c2)], [0.282, "#174a4c"], [0.18, css(c2)], [0.172, "#8a2a34"], [0.08, css(c2)], [0.072, "#2a0f22"]]) { ctx.fillStyle = tone; ctx.beginPath(); ctx.arc(0, 0, u * r, 0, 7); ctx.fill(); }
    for (const [n, r, len, wide, tone] of [[24, 0.33, 0.036, 0.016, css(c2)], [16, 0.23, 0.045, 0.02, "#f0b060"], [12, 0.13, 0.04, 0.018, "#ffd9a0"], [8, 0.045, 0.026, 0.012, "#ffe8c0"]]) for (let i = 0; i < n; i += 1) { ctx.save(); ctx.rotate((i / n) * 6.2832); ctx.fillStyle = tone; ctx.beginPath(); ctx.moveTo(0, -u * (r + len)); ctx.quadraticCurveTo(u * wide * 1.6, -u * r, 0, -u * (r - len)); ctx.quadraticCurveTo(-u * wide * 1.6, -u * r, 0, -u * (r + len)); ctx.fill(); ctx.strokeStyle = "#5a1a24"; ctx.lineWidth = u * 0.0022; ctx.beginPath(); ctx.moveTo(0, -u * (r + len * 0.8)); ctx.lineTo(0, -u * (r - len * 0.8)); ctx.stroke(); ctx.restore(); }
    ctx.restore(); frame(ctx, w, h, u, "#1c0c1c", css(c2));
  },
  /** Concrete that has seen things: tyre arcs, spills, walked paint and arrows. */
  worn(ctx, w, h, c) {
    ctx.clearRect(0, 0, w, h); const u = Math.min(w, h);
    for (const [x, y, r, a] of [[0.3, 0.2, 0.2, 0.16], [0.72, 0.62, 0.26, 0.14], [0.4, 0.86, 0.16, 0.2]]) { const g = ctx.createRadialGradient(w * x, h * y, 0, w * x, h * y, u * r); g.addColorStop(0, `rgba(20,16,22,${a * 2})`); g.addColorStop(0.7, `rgba(20,16,22,${a})`); g.addColorStop(1, "rgba(20,16,22,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
    ctx.strokeStyle = "rgba(14,12,18,0.32)"; ctx.lineWidth = u * 0.03; for (const [x, y, r] of [[0.1, 0.4, 0.7], [0.16, 0.42, 0.7], [0.95, 0.1, 0.8]]) { ctx.beginPath(); ctx.arc(w * x, h * y, u * r, 0.2, 1.4); ctx.stroke(); }
    for (let i = 0; i < 3; i += 1) { const y = h * (0.2 + i * 0.3); ctx.fillStyle = css(c, 0.62); ctx.beginPath(); ctx.moveTo(w * 0.5, y - u * 0.13); ctx.lineTo(w * 0.5 + u * 0.1, y); ctx.lineTo(w * 0.5 + u * 0.04, y); ctx.lineTo(w * 0.5 + u * 0.04, y + u * 0.13); ctx.lineTo(w * 0.5 - u * 0.04, y + u * 0.13); ctx.lineTo(w * 0.5 - u * 0.04, y); ctx.lineTo(w * 0.5 - u * 0.1, y); ctx.fill(); }
    ctx.globalCompositeOperation = "destination-out"; for (let i = 0; i < 260; i += 1) { ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.arc(((i * 0.618) % 1) * w, ((i * 0.377) % 1) * h, (i % 5) + 1, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
  },
  hazard(ctx, w, h, c, c2) {
    ctx.clearRect(0, 0, w, h);
    const s = 34;
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.rect(s, s, w - s * 2, h - s * 2); ctx.clip("evenodd");
    ctx.fillStyle = css(c); ctx.fillRect(0, 0, w, h); ctx.strokeStyle = css(c2); ctx.lineWidth = 17;
    for (let x = -h; x < w + h; x += 46) { ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x + h, 0); ctx.stroke(); }
    ctx.restore();
  },
  mat(ctx, w, h, c) { ctx.fillStyle = css(c); ctx.fillRect(0, 0, w, h); ctx.fillStyle = "rgba(0,0,0,0.35)"; for (let y = 8; y < h; y += 16) for (let x = 8; x < w; x += 16) { ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); } },
};

/** Flat floor art: any key of `RUG_ART`. */
define("casinoRug", (p, { w = 4, d = 3, c = 0x4a1226, c2 = 0xd9a24c, art = "medallion" }) => {
  p.picture(w, d, { key: `rug-${art}-${w}-${d}-${c}-${c2}`, at: [0, 0.02, 0], rot: [-Math.PI / 2, 0, 0], res: Math.min(w > 7 ? 1280 : 640, Math.round(w * 110)), lit: true, transparent: art === "hazard" || art === "worn", finish: { roughness: 0.95 }, draw: (ctx, cw, ch) => RUG_ART[art](ctx, cw, ch, c, c2) });
});

function foliage(p, w, d, y, blooms, tones = [0xff8fb0, 0xf4f0ff, 0xffd27a]) {
  const n = Math.round(w * 4);
  for (let i = 0; i < n; i += 1) p.blobby(0.12 + p.rand() * 0.04, { at: [-w / 2 + ((i + 0.5) / n) * w, y + p.rand() * 0.05, (p.rand() - 0.5) * d * 0.5], color: PAL.leafDark, grad: i % 2 ? PAL.leaf : 0x3f8a44, mat: "leaf", detail: 1 });
  for (let i = 0; i < w * 5; i += 1) {
    const x = -w / 2 + ((i + p.rand()) / (w * 5)) * w; const turn = p.rand() * 6.28;
    for (let k = 0; k < 3; k += 1) p.box(0.04, 0.008, 0.22, { at: [x + Math.sin(turn + k * 2.1) * 0.1, y + 0.16, Math.cos(turn + k * 2.1) * 0.1], rot: [-0.7, turn + k * 2.1, 0], color: PAL.leafDark, grad: PAL.leaf, mat: "leaf", bevel: 0 });
  }
  for (let i = 0; i < n * blooms; i += 1) p.sphere(0.042, { at: [(p.rand() - 0.5) * w * 0.94, y + 0.17 + p.rand() * 0.08, (p.rand() - 0.35) * d * 0.7], scale: [1, 0.7, 1], color: tones[i % tones.length], seg: 6 });
}

/** Knee-high walnut divider planted with orchids: gives open floor some rooms. */
define("casinoDivider", (p, { w = 3, c = PAL.walnut, blooms = 2 }) => {
  p.block(w, 0.07, 0.46, { color: PAL.goldDeep, mat: "metal", bevel: 0.02 });
  p.block(w - 0.06, 0.44, 0.4, { at: [0, 0.05, 0], color: c, mat: "gloss", bevel: 0.03 });
  p.box(w - 0.02, 0.05, 0.46, { at: [0, 0.51, 0], color: 0x2a160e, mat: "satin", bevel: 0.018 }); p.box(w, 0.02, 0.02, { at: [0, 0.5, 0.235], color: PAL.gold, mat: "metal", bevel: 0 });
  p.box(w - 0.16, 0.02, 0.02, { at: [0, 0.12, 0.215], color: 0xffb766, mat: "glow", boost: 1.7, bevel: 0 });
  const n = Math.round(w / 0.7);
  for (let i = 0; i < n; i += 1) p.box(w / n - 0.14, 0.22, 0.02, { at: [-w / 2 + (i + 0.5) * (w / n), 0.3, 0.205], color: 0x7a4c2c, mat: "gloss", bevel: 0.008 });
  foliage(p, w - 0.2, 0.36, 0.56, blooms);
}, { solid: [3, 0.6] });

/** Fluted column with a gilded capital and an uplight at its foot. */
define("casinoColumn", (p, { h = 3, c = 0x2a1420, glow = 0xffb766 }) => {
  p.block(0.62, 0.16, 0.62, { color: 0x15101a, mat: "lacquer", bevel: 0.03 });
  p.lathe([[0.001, 0.16], [0.3, 0.16], [0.3, 0.22], [0.24, 0.27], [0.27, 0.32], [0.2, 0.38], [0.18, h - 0.4], [0.22, h - 0.36], [0.2, h - 0.3], [0.33, h - 0.08], [0.001, h - 0.08]], { color: PAL.gold, mat: "metal", seg: 24 });
  p.cyl(0.195, 0.215, h - 0.8, { at: [0, h / 2, 0], color: c, mat: "lacquer", seg: 24 });
  p.radial(10, 0.208, () => p.box(0.02, h - 0.86, 0.02, { at: [0, h / 2, 0], color: PAL.goldDeep, mat: "metal", bevel: 0 }));
  p.block(0.7, 0.1, 0.7, { at: [0, h - 0.1, 0], color: PAL.gold, mat: "metal", bevel: 0.03 });
  p.halo({ at: [0, 0.6, 0.34], color: glow, size: 1.3, alpha: 0.3 });
}, { solid: [0.7, 0.7] });

/** Gathered velvet on a gilt pelmet; stands against a wall. */
define("velvetDrape", (p, { w = 1.2, h = 2.9, c = PAL.wine, tie = 0 }) => {
  p.grounding = 0.5;
  const n = Math.round(w * 9);
  for (let i = 0; i < n; i += 1) {
    const x = -w / 2 + ((i + 0.5) / n) * w; const front = i % 2;
    const pull = tie * w * 0.34; const k = 1 - Math.abs((i + 0.5) / n - 0.5) * 0.4;
    const pts = [[x, h - 0.2, 0], [x * 0.96, h * 0.7, 0.02], [x * (tie ? 0.42 : 0.98) + pull, h * 0.42, 0.05 * k], [x * (tie ? 0.6 : 1) + pull * 0.9, 0.03, 0.03]];
    p.tube(pts, 0.075, { at: [0, 0, front ? 0.12 : 0.06], color: c, mat: "satin", steps: 10, seg: 6 });
  }
  if (tie) p.torus(w * 0.24, 0.035, { at: [tie * w * 0.34, h * 0.42, 0.13], rot: [Math.PI / 2, 0, 0], scale: [1, 0.55, 1], color: PAL.gold, mat: "metal", seg: 22 });
  p.box(w + 0.16, 0.22, 0.3, { at: [0, h - 0.1, 0.1], color: PAL.gold, mat: "metal", bevel: 0.05 });
  const swag = Math.max(2, Math.round(w * 2));
  for (let i = 0; i < swag; i += 1) p.sphere(w / swag / 1.7, { at: [-w / 2 + (i + 0.5) * (w / swag), h - 0.2, 0.16], scale: [1, 0.75, 0.4], color: c, mat: "satin", seg: 14 });
}, { solid: [1.2, 0.4] });

const CANVASES = {
  reef(ctx, w, h) {
    wash(ctx, w, h, ["#0b5a78", "#0a2f52", "#061426"]);
    for (let i = 0; i < 7; i += 1) { ctx.fillStyle = `rgba(160,235,240,${0.05 + (i % 3) * 0.03})`; ctx.beginPath(); ctx.moveTo(w * (0.1 + i * 0.13), 0); ctx.lineTo(w * (0.16 + i * 0.13), 0); ctx.lineTo(w * (0.02 + i * 0.15), h); ctx.lineTo(w * (-0.1 + i * 0.15), h); ctx.fill(); }
    ["#e06a4a", "#f0a84a", "#c8508a", "#4ab8a0", "#e06a4a", "#f0c060"].forEach((c, i) => { ctx.fillStyle = c; for (let k = 0; k < 6; k += 1) { ctx.beginPath(); ctx.ellipse(w * (0.05 + i * 0.18) + (k - 3) * w * 0.018, h * 0.97 - k % 3 * h * 0.05, w * 0.014, h * (0.1 + (k % 4) * 0.035), (k - 3) * 0.14, 0, 7); ctx.fill(); } });
    ctx.fillStyle = "#c8dce4"; ctx.beginPath(); ctx.moveTo(w * 0.24, h * 0.4); ctx.quadraticCurveTo(w * 0.5, h * 0.18, w * 0.78, h * 0.42); ctx.lineTo(w * 0.88, h * 0.3); ctx.lineTo(w * 0.85, h * 0.46); ctx.lineTo(w * 0.88, h * 0.56); ctx.lineTo(w * 0.77, h * 0.47); ctx.quadraticCurveTo(w * 0.5, h * 0.56, w * 0.24, h * 0.4); ctx.fill();
    ctx.beginPath(); ctx.moveTo(w * 0.48, h * 0.29); ctx.lineTo(w * 0.58, h * 0.12); ctx.lineTo(w * 0.6, h * 0.31); ctx.fill(); ctx.fillStyle = "#0a1a28"; ctx.beginPath(); ctx.arc(w * 0.32, h * 0.38, w * 0.009, 0, 7); ctx.fill();
  },
  sunset(ctx, w, h) {
    wash(ctx, w, h, ["#33205c", "#c84a6a", "#ffab5a", "#ffd98a"]);
    ctx.fillStyle = "#fff0c0"; ctx.beginPath(); ctx.arc(w * 0.62, h * 0.6, h * 0.14, 0, 7); ctx.fill();
    ctx.fillStyle = "#17606e"; ctx.fillRect(0, h * 0.68, w, h * 0.32); ctx.fillStyle = "rgba(255,220,140,0.6)"; for (let i = 0; i < 9; i += 1) ctx.fillRect(w * (0.62 - 0.1 + (i % 3) * 0.02), h * (0.7 + i * 0.03), w * (0.2 - i * 0.012), h * 0.008);
    ctx.fillStyle = "#1c0f22"; ctx.fillRect(w * 0.18, h * 0.36, w * 0.016, h * 0.6);
    for (let i = 0; i < 9; i += 1) { ctx.save(); ctx.translate(w * 0.188, h * 0.36); ctx.rotate((i / 9) * 6.28); ctx.beginPath(); ctx.ellipse(w * 0.09, 0, w * 0.1, h * 0.022, 0.18, 0, 7); ctx.fill(); ctx.restore(); }
  },
  lilies(ctx, w, h) {
    wash(ctx, w, h, ["#1f4a52", "#2f6a5a", "#173844"]);
    for (let i = 0; i < 26; i += 1) { const x = ((i * 0.377) % 1) * w; const y = ((i * 0.617) % 1) * h; ctx.fillStyle = ["#5a9a5a", "#3f7a52", "#7ab06a"][i % 3]; ctx.beginPath(); ctx.ellipse(x, y, w * 0.07, h * 0.03, 0, 0.3, 6); ctx.fill(); if (i % 3 === 0) { for (let k = 0; k < 6; k += 1) { ctx.fillStyle = k % 2 ? "#ffc0d4" : "#fff0f0"; ctx.beginPath(); ctx.ellipse(x + Math.cos(k) * w * 0.016, y - h * 0.02 + Math.sin(k) * h * 0.012, w * 0.016, h * 0.022, k, 0, 7); ctx.fill(); } } }
  },
  ace(ctx, w, h) {
    wash(ctx, w, h, ["#1a0f22", "#4a1430"]);
    ["♠", "♥", "♣", "♦"].forEach((s, i) => { ctx.save(); ctx.translate(w * (0.2 + i * 0.2), h * (0.56 - (i % 2) * 0.06)); ctx.rotate((i - 1.5) * 0.16); ctx.fillStyle = "#fbf2dc"; ctx.beginPath(); ctx.roundRect(-w * 0.1, -h * 0.3, w * 0.2, h * 0.6, 8); ctx.fill(); letter(ctx, s, 0, 0, h * 0.34, { font: FONT_UI, color: i % 2 ? "#b8203a" : "#1a1420" }); letter(ctx, "A", -w * 0.07, -h * 0.23, h * 0.1, { font: FONT_UI, weight: 800, color: i % 2 ? "#b8203a" : "#1a1420" }); ctx.restore(); });
  },
  derby(ctx, w, h) {
    wash(ctx, w, h, ["#e8c890", "#c89a5a", "#7a5a34"]);
    for (let i = 0; i < 4; i += 1) {
      const x = w * (0.2 + i * 0.2); const y = h * (0.52 + (i % 2) * 0.1);
      ctx.fillStyle = ["#3a1f14", "#17121a", "#7a4220", "#e8dcc8"][i];
      ctx.beginPath(); ctx.ellipse(x, y, w * 0.085, h * 0.09, -0.06, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + w * 0.05, y - h * 0.05); ctx.lineTo(x + w * 0.12, y - h * 0.2); ctx.lineTo(x + w * 0.165, y - h * 0.15); ctx.lineTo(x + w * 0.09, y + h * 0.03); ctx.fill();
      ctx.lineWidth = w * 0.013; ctx.strokeStyle = ctx.fillStyle; for (const [a, b] of [[-0.05, -0.12], [-0.04, 0.0], [0.05, 0.13], [0.04, 0.02]]) { ctx.beginPath(); ctx.moveTo(x + w * a, y + h * 0.04); ctx.lineTo(x + w * b, y + h * 0.24); ctx.stroke(); }
      ctx.fillStyle = ["#c8203a", "#2f8a9a", "#e8b84a", "#6a3a9a"][i]; ctx.beginPath(); ctx.ellipse(x + w * 0.02, y - h * 0.15, w * 0.035, h * 0.09, 0.6, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(x + w * 0.06, y - h * 0.25, h * 0.04, 0, 7); ctx.fill();
    }
  },
};

/** Gilt-framed canvas with its own picture light. `y` is the centre height. */
define("casinoPainting", (p, { art = "reef", w = 1.8, h = 1.1, y = 1.75 }) => {
  p.grounding = 0;
  p.group({ at: [0, y, 0.05] }, () => {
    p.box(w + 0.2, h + 0.2, 0.06, { color: 0x20131a, mat: "gloss", bevel: 0.02 });
    p.mirror((s) => p.box(0.12, h + 0.24, 0.11, { at: [s * (w / 2 + 0.06), 0, 0.02], color: PAL.gold, mat: "metal", bevel: 0.03 }));
    for (const s of [1, -1]) p.box(w + 0.24, 0.12, 0.11, { at: [0, s * (h / 2 + 0.06), 0.02], color: PAL.gold, mat: "metal", bevel: 0.03 });
    p.picture(w, h, { key: `canvas-${art}-${w}-${h}`, at: [0, 0, 0.045], res: 320, boost: 0.8, draw: CANVASES[art] });
    p.tube([[0, h / 2 + 0.1, 0.03], [0, h / 2 + 0.26, 0.1], [0, h / 2 + 0.2, 0.24]], 0.012, { color: PAL.gold, mat: "metal" });
    p.cyl(0.035, 0.035, w * 0.42, { at: [0, h / 2 + 0.19, 0.25], rot: [0, 0, Math.PI / 2], color: PAL.goldDeep, mat: "metal", seg: 10 });
    p.halo({ at: [0, h * 0.3, 0.2], color: 0xffd090, size: w * 1.1, alpha: 0.2 });
  });
});

/** Console table with a lamp or an orchid. */
define("casinoConsole", (p, { item = "lamp", w = 0.9, c = 0xffd9a0 }) => {
  p.block(w, 0.05, 0.4, { at: [0, 0.72, 0], color: 0x15101a, mat: "lacquer", bevel: 0.02 });
  p.box(w - 0.08, 0.12, 0.34, { at: [0, 0.65, 0], color: PAL.walnut, mat: "gloss", bevel: 0.02 });
  p.mirror((s) => { for (const z of [-0.13, 0.13]) p.cyl(0.024, 0.014, 0.62, { at: [s * (w / 2 - 0.1), 0.31, z], color: PAL.gold, mat: "metal", seg: 10 }); });
  p.box(w - 0.2, 0.02, 0.26, { at: [0, 0.16, 0], color: PAL.goldDeep, mat: "metal", bevel: 0.006 });
  if (item === "lamp") {
    p.lathe([[0.001, 0], [0.09, 0], [0.05, 0.05], [0.09, 0.14], [0.03, 0.26], [0.015, 0.34], [0.001, 0.34]], { at: [0, 0.77, 0], color: PAL.gold, mat: "metal", seg: 18 });
    p.cyl(0.1, 0.19, 0.24, { at: [0, 1.2, 0], color: c, mat: "glow", boost: 1.05, seg: 20, open: true });
    p.halo({ at: [0, 1.18, 0.1], color: c, size: 1.7, alpha: 0.35 });
  } else {
    p.lathe([[0.001, 0], [0.09, 0], [0.13, 0.1], [0.11, 0.18], [0.001, 0.16]], { at: [0, 0.77, 0], color: 0x1f6a70, mat: "lacquer", seg: 18 });
    for (let i = 0; i < 4; i += 1) p.box(0.06, 0.012, 0.26, { at: [Math.sin(i * 1.6) * 0.08, 0.98, Math.cos(i * 1.6) * 0.08], rot: [-0.5, i * 1.6, 0], color: PAL.leaf, mat: "leaf", bevel: 0 });
    p.mirror((s) => {
      p.tube([[0, 0.93, 0], [s * 0.06, 1.25, 0], [s * 0.24, 1.42, 0.03]], 0.009, { color: PAL.leafDark, mat: "matte" });
      for (let i = 0; i < 4; i += 1) for (let k = 0; k < 3; k += 1) p.sphere(0.036, { at: [s * (0.08 + i * 0.055) + Math.cos(k * 2.1) * 0.035, 1.3 + i * 0.045 + Math.sin(k * 2.1) * 0.035, 0.04], scale: [1, 1, 0.5], color: s > 0 ? 0xf28ab4 : 0xf8ecf4, seg: 7 });
    });
  }
}, { solid: [0.9, 0.5] });

/** Guardian lion on a lacquer plinth, gilded nose to tail. */
define("guardianLion", (p, { c = PAL.gold, h = 0.7 }) => {
  p.block(0.86, h, 0.86, { color: 0x15101a, mat: "lacquer", bevel: 0.04 });
  p.block(0.94, 0.08, 0.94, { color: PAL.goldDeep, mat: "metal", bevel: 0.02 });
  p.box(0.92, 0.07, 0.92, { at: [0, h, 0], color: PAL.gold, mat: "metal", bevel: 0.02 });
  p.box(0.5, h * 0.5, 0.02, { at: [0, h * 0.52, 0.44], color: 0x7a2036, mat: "satin", bevel: 0.006 });
  const m = { color: c, mat: "brushed" };
  p.group({ at: [0, h + 0.04, 0] }, () => {
    p.sphere(0.27, { at: [0, 0.27, -0.13], scale: [1, 1, 1.05], ...m });
    p.capsule(0.21, 0.3, { at: [0, 0.48, 0.02], rot: [-0.3, 0, 0], ...m });
    p.mirror((s) => {
      p.cyl(0.07, 0.085, 0.5, { at: [s * 0.13, 0.26, 0.2], ...m, seg: 12 });
      p.sphere(0.095, { at: [s * 0.13, 0.05, 0.26], scale: [1, 0.7, 1.3], ...m, seg: 12 });
      p.sphere(0.16, { at: [s * 0.23, 0.16, -0.05], scale: [0.7, 1, 1.3], ...m, seg: 14 });
      p.sphere(0.055, { at: [s * 0.15, 1.13, 0.04], ...m, seg: 10 });
      p.sphere(0.022, { at: [s * 0.075, 0.96, 0.365], color: 0x1a1014, mat: "gloss", seg: 8 });
    });
    for (let r = 0; r < 3; r += 1) for (let i = 0; i < 13 - r * 2; i += 1) {
      const a = (i / (13 - r * 2)) * Math.PI * 2; const rr = 0.27 - r * 0.02;
      p.sphere(0.085 - r * 0.008, { at: [Math.cos(a) * rr, 0.88 + Math.sin(a) * rr, 0.1 - r * 0.1], color: r % 2 ? PAL.goldDeep : c, mat: "brushed", seg: 9 });
    }
    p.sphere(0.23, { at: [0, 0.9, 0.16], ...m });
    p.sphere(0.125, { at: [0, 0.83, 0.34], scale: [1.15, 0.8, 1], ...m, seg: 14 });
    p.sphere(0.035, { at: [0, 0.89, 0.45], color: 0x3a1a14, mat: "gloss", seg: 8 });
    p.tube([[0.1, 0.14, -0.36], [0.3, 0.2, -0.42], [0.36, 0.5, -0.34], [0.28, 0.66, -0.3]], 0.034, { ...m });
    p.sphere(0.08, { at: [0.27, 0.72, -0.3], scale: [0.8, 1.3, 0.8], ...m, seg: 10 });
  });
  p.halo({ at: [0, h + 0.7, 0.4], color: 0xffc266, size: 1.7, alpha: 0.2 });
}, { solid: [0.9, 0.9] });

// ─── Slot floor extras ─────────────────────────────────────────────────────

/** Lit crown over a run of machines, `w` wide, legs behind the cabinets. */
define("slotCrown", (p, { w = 4, text = "LUCKY 7s", c = 0xff5a4a, bg = ["#7a0f22", "#2a0612"] }) => {
  p.grounding = 0;
  p.mirror((s) => p.post(0.05, 2.1, { at: [s * (w / 2 - 0.12), 0, -0.05], color: PAL.goldDeep, mat: "metal", seg: 12 }));
  const arch = [[-w / 2, 0], [w / 2, 0], [w / 2, 0.34], [w * 0.3, 0.42], [w * 0.16, 0.62], [0, 0.7], [-w * 0.16, 0.62], [-w * 0.3, 0.42], [-w / 2, 0.34]];
  p.extrude(arch, 0.2, { at: [0, 2.06, 0], color: 0x2a0d18, mat: "gloss", bevel: 0.03 });
  p.tube(arch.slice(2).map(([x, y]) => [x, y + 2.06, 0.13]), 0.026, { color: c, mat: "glow", boost: 2, steps: 60, tension: 0.2 });
  p.box(w, 0.03, 0.06, { at: [0, 2.08, 0.12], color: c, mat: "glow", boost: 1.8, bevel: 0 });
  p.picture(w * 0.94, 0.36, { key: `crown-${text}-${w}`, at: [0, 2.31, 0.134], res: 512, boost: 1.4, draw: (ctx, cw, ch) => { wash(ctx, cw, ch, bg); letter(ctx, text, cw / 2, ch * 0.54, ch * 0.76, { font: FONT_SCRIPT, color: "#fff2c8", glow: css(c), max: cw * 0.9 }); } });
  for (let i = 0; i < Math.round(w * 3); i += 1) p.sphere(0.03, { at: [-w / 2 + 0.12 + (i / (Math.round(w * 3) - 1)) * (w - 0.24), 2.55 - Math.abs(i / (Math.round(w * 3) - 1) - 0.5) * 0.16, 0.14], color: 0xfff0c0, mat: "glow", boost: 1.7, seg: 7 });
  p.halo({ at: [0, 2.35, 0.4], color: c, size: w * 0.9, alpha: 0.2 });
});

const HIGH_SLOTS = {
  roller: { c: 0xe2ac4a, name: "High Roller", bg: ["#3a2408", "#c88a30"], sym: ["777", "BAR", "777"], min: "$100 MIN" },
  emerald: { c: 0x3fd08a, name: "Emerald Koi", bg: ["#04281c", "#1f8a5a"], sym: ["♦", "♦", "7"], min: "$250 MIN" },
  noir: { c: 0xf25c8a, name: "Black Orchid", bg: ["#16081c", "#7a1f4a"], sym: ["♠", "♥", "♠"], min: "$500 MIN" },
};

/** High-denomination cabinet: tall curved screen, gilt case, club chair. */
define("highSlot", (p, { kind = "roller" }) => {
  const t = HIGH_SLOTS[kind];
  p.block(1.0, 0.12, 0.86, { at: [0, 0, 0.02], color: PAL.goldDeep, mat: "metal", bevel: 0.03 });
  p.block(0.94, 0.62, 0.6, { at: [0, 0.08, -0.08], color: 0x120d16, mat: "lacquer", bevel: 0.05 });
  p.box(0.66, 0.34, 0.02, { at: [0, 0.4, 0.225], color: PAL.walnut, mat: "gloss", bevel: 0.008 });
  p.torus(0.1, 0.014, { at: [0, 0.4, 0.24], color: PAL.gold, mat: "metal", seg: 20 });
  p.box(0.98, 0.08, 0.42, { at: [0, 0.75, 0.18], rot: [0.26, 0, 0], color: 0x2a1410, mat: "lacquer", bevel: 0.03 });
  for (let i = 0; i < 4; i += 1) p.cyl(0.042, 0.046, 0.03, { at: [-0.28 + i * 0.13, 0.805, 0.23], rot: [0.26, 0, 0], color: t.c, mat: "glow", boost: 1.2, seg: 12 });
  p.cyl(0.075, 0.08, 0.04, { at: [0.32, 0.805, 0.23], rot: [0.26, 0, 0], color: 0xfff0c8, mat: "glow", boost: 1.3, seg: 16 });
  p.group({ at: [0, 0.8, 0], rot: [-0.08, 0, 0] }, () => {
    p.block(0.94, 1.44, 0.24, { at: [0, 0, -0.12], color: 0x120d16, mat: "lacquer", bevel: 0.06 });
    p.mirror((s) => { p.box(0.05, 1.4, 0.1, { at: [s * 0.44, 0.72, 0.01], color: PAL.gold, mat: "metal", bevel: 0.018 }); p.box(0.016, 1.3, 0.02, { at: [s * 0.4, 0.72, 0.02], color: t.c, mat: "glow", boost: 1.9, bevel: 0 }); });
    p.picture(0.76, 1.24, { key: `high-${kind}`, at: [0, 0.72, 0.012], res: 256, boost: 1.15, draw: (ctx, w, h) => {
      wash(ctx, w, h, [t.bg[1], t.bg[0], t.bg[0]]);
      letter(ctx, t.name, w / 2, h * 0.12, h * 0.12, { font: FONT_SCRIPT, color: "#fff0c4", glow: css(t.c), max: w * 0.9 });
      for (let r = 0; r < 3; r += 1) for (let i = 0; i < 3; i += 1) { ctx.fillStyle = r === 1 ? "#fffaf0" : "#d8cbb0"; ctx.beginPath(); ctx.roundRect(w * (0.05 + i * 0.305), h * (0.22 + r * 0.185), w * 0.29, h * 0.175, 6); ctx.fill(); letter(ctx, t.sym[(i + r + 2) % 3], w * (0.195 + i * 0.305), h * (0.312 + r * 0.185), h * 0.1, { font: FONT_UI, weight: 800, color: css(t.c), max: w * 0.25 }); }
      ctx.strokeStyle = "#ffe08a"; ctx.lineWidth = 4; ctx.strokeRect(w * 0.03, h * 0.4, w * 0.94, h * 0.19);
      letter(ctx, t.min, w / 2, h * 0.87, h * 0.08, { font: FONT_UI, weight: 800, color: "#ffe6a8" });
    } });
    p.box(1.02, 0.1, 0.3, { at: [0, 1.46, -0.08], color: PAL.gold, mat: "metal", bevel: 0.03 });
    p.lathe([[0.16, 0], [0.12, 0.07], [0.05, 0.1], [0.07, 0.17], [0.001, 0.24]], { at: [0, 1.5, -0.08], color: PAL.goldLight, mat: "metal", seg: 16 });
  });
  p.group({ at: [0, 0, 0.98] }, () => {
    p.cyl(0.26, 0.28, 0.04, { at: [0, 0.02, 0], color: PAL.goldDeep, mat: "metal" }); p.post(0.05, 0.4, { color: PAL.gold, mat: "metal" });
    p.box(0.56, 0.14, 0.52, { at: [0, 0.46, 0], color: 0x3a1420, mat: "satin", bevel: 0.05 });
    p.box(0.56, 0.5, 0.12, { at: [0, 0.74, 0.24], rot: [0.12, 0, 0], color: 0x3a1420, mat: "satin", bevel: 0.05 });
    p.mirror((s) => p.capsule(0.05, 0.32, { at: [s * 0.27, 0.62, 0.04], rot: [Math.PI / 2, 0, 0], color: 0x3a1420, mat: "satin", seg: 10 }));
  });
  p.halo({ at: [0, 1.6, 0.4], color: t.c, size: 1.9, alpha: 0.18 });
}, { solid: [1, 0.9] });

/** Big Six wheel on a stand, spinning slowly for whoever still believes. */
define("bigSixWheel", (p) => {
  const R = 0.98; const Y = 1.62; const spokes = 24;
  p.block(1.7, 0.14, 0.8, { color: 0x15101a, mat: "lacquer", bevel: 0.04 });
  p.mirror((s) => p.extrude([[-0.12, 0], [0.12, 0], [0.05, 1.5], [-0.05, 1.5]], 0.1, { at: [s * 0.42, 0.12, -0.18], rot: [0, 0, s * 0.27], color: PAL.walnut, mat: "gloss", bevel: 0.02 }));
  // Leans back a little so the numbers read from above.
  p.group({ at: [0, Y, 0], rot: [-0.3, 0, 0] }, () => {
    p.cyl(0.1, 0.1, 0.3, { at: [0, 0, -0.08], rot: [Math.PI / 2, 0, 0], color: PAL.gold, mat: "metal" });
    p.torus(R + 0.09, 0.06, { at: [0, 0, 0], color: PAL.goldDeep, mat: "metal", seg: 60 });
    p.move({ at: [0, 0, 0.05] }, (m) => {
      m.cyl(R, R, 0.08, { rot: [Math.PI / 2, 0, 0], color: PAL.walnut, mat: "gloss", seg: 48 });
      m.picture(R * 1.96, R * 1.96, { key: "big-six", at: [0, 0, 0.045], res: 512, lit: true, transparent: true, finish: { roughness: 0.35 }, draw: (ctx, w) => {
        const c = w / 2; const step = (Math.PI * 2) / spokes; const pays = ["1", "2", "1", "5", "1", "2", "10", "1", "2", "1", "20", "★"]; const tones = ["#c22a42", "#17707a", "#e0a53c", "#3b2350", "#2f8a4a", "#d8622a"];
        for (let i = 0; i < spokes; i += 1) {
          ctx.fillStyle = tones[i % 6]; ctx.beginPath(); ctx.moveTo(c, c); ctx.arc(c, c, c * 0.99, i * step, (i + 1) * step); ctx.fill(); ctx.strokeStyle = "#ffe0a0"; ctx.lineWidth = 2.5; ctx.stroke();
          ctx.save(); ctx.translate(c, c); ctx.rotate((i + 0.5) * step + Math.PI / 2); letter(ctx, pays[i % 12], 0, -c * 0.82, w * 0.062, { font: FONT_UI, weight: 800, color: "#fff8e4" }); ctx.restore();
        }
        ctx.fillStyle = "#2a1018"; ctx.beginPath(); ctx.arc(c, c, c * 0.5, 0, 7); ctx.fill(); ctx.strokeStyle = "#e2ac4a"; ctx.lineWidth = 7; ctx.stroke(); letter(ctx, "Big Six", c, c, w * 0.12, { font: FONT_SCRIPT, color: "#ffd98a" });
      } });
      for (let i = 0; i < spokes; i += 1) { const a = (i / spokes) * Math.PI * 2; m.sphere(0.02, { at: [Math.cos(a) * R * 0.95, Math.sin(a) * R * 0.95, 0.07], color: PAL.goldLight, mat: "metal", seg: 6 }); }
    }, (o, t) => { o.rotation.z = -t * 0.45; });
    for (let i = 0; i < 20; i += 1) { const a = (i / 20) * Math.PI * 2; p.sphere(0.03, { at: [Math.cos(a) * (R + 0.09), Math.sin(a) * (R + 0.09), 0.06], color: 0xfff0c0, mat: "glow", boost: 1.7, seg: 7 }); }
    p.extrude([[-0.09, 0.2], [0.09, 0.2], [0, 0]], 0.05, { at: [0, R - 0.06, 0.14], color: 0xff4a3a, mat: "gloss", bevel: 0.01 });
  });
  p.light({ at: [0, 2.9, 1.2], color: 0xffc27a, intensity: 6, distance: 5, halo: 0 });
  p.halo({ at: [0, Y, 0.4], color: 0xffb060, size: 3, alpha: 0.16 });
}, { solid: [1.8, 0.8] });

/** Pit boss podium: screen, phone and a green lamp. */
define("pitPodium", (p, { c = PAL.walnut }) => {
  p.block(1.1, 0.96, 0.55, { color: c, mat: "gloss", bevel: 0.04 });
  p.box(0.8, 0.6, 0.02, { at: [0, 0.5, 0.28], color: 0x7a4c2c, mat: "gloss", bevel: 0.008 });
  p.torus(0.17, 0.016, { at: [0, 0.5, 0.295], color: PAL.gold, mat: "metal", seg: 28 }); p.cyl(0.13, 0.13, 0.02, { at: [0, 0.5, 0.29], rot: [Math.PI / 2, 0, 0], color: PAL.goldDeep, mat: "metal" });
  p.box(1.2, 0.06, 0.66, { at: [0, 0.98, 0], color: 0x15101a, mat: "lacquer", bevel: 0.02 });
  p.box(0.4, 0.27, 0.03, { at: [-0.22, 1.2, -0.06], rot: [-0.2, 0.2, 0], color: 0x0c0a12, mat: "gloss", bevel: 0.01 });
  p.box(0.35, 0.22, 0.01, { at: [-0.216, 1.2, -0.04], rot: [-0.2, 0.2, 0], color: 0x4ad0d8, mat: "glow", boost: 0.8, bevel: 0 });
  p.post(0.014, 0.3, { at: [0.32, 1, -0.05], color: PAL.gold, mat: "metal" }); p.cyl(0.07, 0.07, 0.26, { at: [0.32, 1.32, 0.02], rot: [0, 0, Math.PI / 2], color: 0x2f9a5a, mat: "glow", boost: 0.9, seg: 14 });
  p.box(0.2, 0.015, 0.26, { at: [0.12, 1.02, 0.14], rot: [0, 0.3, 0], color: 0xf6efe0, mat: "satin", bevel: 0 });
  p.halo({ at: [0.32, 1.25, 0.15], color: 0x8affb0, size: 0.8, alpha: 0.25 });
}, { solid: [1.2, 0.7] });

/** A pair of oversized golden dice on a planted plinth. */
define("goldenDice", (p) => {
  p.cyl(0.85, 0.95, 0.12, { at: [0, 0.06, 0], color: PAL.goldDeep, mat: "metal", seg: 40 });
  p.cyl(0.8, 0.86, 0.3, { at: [0, 0.24, 0], color: 0x15101a, mat: "lacquer", seg: 40 });
  p.torus(0.82, 0.03, { at: [0, 0.4, 0], rot: [Math.PI / 2, 0, 0], color: PAL.gold, mat: "metal", seg: 44 });
  p.radial(18, 0.62, (i) => { p.blobby(0.13, { at: [0, 0.43, 0], color: i % 2 ? PAL.leaf : PAL.leafDark, grad: PAL.leafLight, mat: "leaf" }); for (let k = 0; k < 3; k += 1) p.sphere(0.035, { at: [(p.rand() - 0.5) * 0.2, 0.56 + p.rand() * 0.05, 0.04 + p.rand() * 0.08], color: [0xff8fb0, 0xf4f0ff, 0xffd27a][k], seg: 6 }); });
  const S = 0.78; const PIPS = { 1: [[0, 0]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]] };
  const die = (at, rot, [top, front, right, left]) => p.group({ at, rot }, () => {
    p.box(S, S, S, { color: PAL.gold, mat: "brushed", bevel: 0.1, seg: 4 });
    const pip = (n, place) => PIPS[n].forEach(([a, b]) => p.sphere(0.075, { ...place(a * 0.22, b * 0.22), color: 0x3a0d1c, mat: "gloss", seg: 12 }));
    pip(top, (a, b) => ({ at: [a, S / 2, b], scale: [1, 0.25, 1] })); pip(front, (a, b) => ({ at: [a, b, S / 2], scale: [1, 1, 0.25] }));
    pip(right, (a, b) => ({ at: [S / 2, a, b], scale: [0.25, 1, 1] })); pip(left, (a, b) => ({ at: [-S / 2, a, b], scale: [0.25, 1, 1] }));
  });
  die([-0.14, 0.86, 0.08], [0, 0.5, 0], [6, 5, 3, 4]); die([0.2, 1.5, -0.06], [0.22, -0.3, 0.3], [5, 1, 4, 3]);
  p.light({ at: [0, 3, 1], color: 0xffd08a, intensity: 6, distance: 5, halo: 0 });
  p.halo({ at: [0, 1, 0.5], color: 0xffc266, size: 2.4, alpha: 0.18 });
}, { solid: [1.8, 1.8] });

/** Service desk with a lit emblem front. `title` is painted on the fascia. */
define("casinoDesk", (p, { w = 3, title = "CONCIERGE", c = 0x17606a, wood = PAL.walnut }) => {
  p.block(w, 0.92, 0.62, { color: wood, mat: "gloss", bevel: 0.04 });
  p.mirror((s) => p.cyl(0.31, 0.31, 0.92, { at: [s * w / 2, 0.46, 0], color: wood, mat: "gloss", seg: 24 }));
  p.box(w - 0.1, 0.56, 0.03, { at: [0, 0.48, 0.32], color: c, mat: "satin", bevel: 0.012 });
  p.picture(w - 0.3, 0.4, { key: `desk-${title}-${w}`, at: [0, 0.5, 0.34], res: 512, boost: 1.3, transparent: true, draw: (ctx, cw, ch) => letter(ctx, title, cw / 2, ch * 0.54, ch * 0.62, { max: cw * 0.94 }) });
  p.box(w + 0.6, 0.07, 0.86, { at: [0, 0.95, 0.02], color: 0x15101a, mat: "lacquer", bevel: 0.03 });
  p.box(w, 0.02, 0.02, { at: [0, 0.88, 0.36], color: 0xffcf8a, mat: "glow", boost: 1.8, bevel: 0 }); p.box(w, 0.05, 0.04, { at: [0, 0.1, 0.32], color: PAL.gold, mat: "metal", bevel: 0.012 });
  p.box(0.44, 0.3, 0.03, { at: [w / 2 - 0.45, 1.2, -0.1], rot: [0, Math.PI - 0.3, 0], color: 0x1a1620, mat: "gloss", bevel: 0.012 }); p.post(0.03, 0.1, { at: [w / 2 - 0.45, 0.98, -0.1], color: PAL.steel, mat: "metal" });
  p.lathe([[0.001, 0], [0.09, 0], [0.09, 0.02], [0.02, 0.04], [0.07, 0.05], [0.05, 0.1], [0.001, 0.12]], { at: [0.1, 0.985, 0.18], color: PAL.goldLight, mat: "metal", seg: 18 });
  for (let i = 0; i < 4; i += 1) p.box(0.1, 0.17, 0.02, { at: [-0.3 - i * 0.13, 1.07, 0.16], rot: [-0.25, 0, 0], color: [0x2fb6b4, 0xf25c8a, 0xe2ac4a, 0x7a4ce0][i], mat: "satin", bevel: 0.004 });
  p.lathe([[0.001, 0], [0.07, 0], [0.09, 0.09], [0.06, 0.2], [0.001, 0.2]], { at: [-w / 2 + 0.05, 0.985, 0], color: 0x1f6a70, mat: "lacquer", seg: 16 });
  for (let i = 0; i < 7; i += 1) p.sphere(0.06, { at: [-w / 2 + 0.05 + Math.cos(i * 2.4) * 0.09, 1.26 + (i % 3) * 0.05, Math.sin(i * 2.4) * 0.09], color: [0xff8fb0, 0xf8ecf4, 0xf25c8a][i % 3], seg: 8 });
}, { solid: [3.4, 0.8] });

/** The car nobody has won yet, turning on a mirrored drum. */
define("prizeCar", (p, { c = 0xb01c34 }) => {
  p.cyl(2.05, 2.15, 0.12, { at: [0, 0.06, 0], color: PAL.goldDeep, mat: "metal", seg: 56 });
  p.cyl(1.98, 1.98, 0.16, { at: [0, 0.2, 0], color: 0x15101a, mat: "lacquer", seg: 56 });
  p.torus(2.0, 0.03, { at: [0, 0.16, 0], rot: [Math.PI / 2, 0, 0], color: 0xffc46a, mat: "glow", boost: 2, seg: 72 });
  p.move({ at: [0, 0.29, 0] }, (m) => {
    const lac = { color: c, mat: "lacquer" };
    const plan = [[-1.6, 0.4], [-1.5, 0.56], [-0.5, 0.6], [0.6, 0.59], [1.3, 0.52], [1.62, 0.34], [1.7, 0]];
    m.extrude([...plan, ...plan.slice(0, -1).reverse().map(([x, z]) => [x, -z])], 0.26, { at: [0, 0.32, 0], rot: [Math.PI / 2, 0, 0], ...lac, bevel: 0.06 });
    m.extrude([[-1.62, 0.44], [-1.5, 0.6], [-0.8, 0.66], [0.5, 0.64], [1.2, 0.56], [1.62, 0.44]], 0.84, { ...lac, bevel: 0.07 });
    m.extrude([[-1.2, 0.62], [-0.72, 0.98], [0.02, 1.0], [0.66, 0.62]], 0.78, { color: 0x0e1420, mat: "lacquer", bevel: 0.05 });
    m.extrude([[-0.84, 0.93], [-0.7, 1.025], [0.02, 1.045], [0.13, 0.96]], 0.72, { ...lac, bevel: 0.05 });
    m.box(0.62, 0.02, 0.5, { at: [1.02, 0.66, 0], rot: [0, 0, -0.13], ...lac, bevel: 0.008 }); m.box(0.4, 0.02, 0.9, { at: [-1.56, 0.7, 0], rot: [0, 0, 0.1], ...lac, bevel: 0.008 });
    m.mirror((s) => {
      for (const x of [-1.02, 1.0]) {
        m.sphere(0.36, { at: [x, 0.4, s * 0.46], scale: [1.15, 0.82, 0.52], ...lac, seg: 20 });
        m.cyl(0.27, 0.27, 0.22, { at: [x, 0.26, s * 0.56], rot: [Math.PI / 2, 0, 0], color: 0x121016, mat: "satin", seg: 26 });
        m.cyl(0.18, 0.18, 0.02, { at: [x, 0.26, s * 0.675], rot: [Math.PI / 2, 0, 0], color: PAL.goldDeep, mat: "metal", seg: 22 });
        for (let i = 0; i < 5; i += 1) m.box(0.035, 0.32, 0.02, { at: [x, 0.26, s * 0.687], rot: [0, 0, (i * Math.PI) / 5], color: PAL.goldLight, mat: "metal", bevel: 0 });
      }
      m.box(1.5, 0.025, 0.02, { at: [0, 0.4, s * 0.655], color: PAL.goldLight, mat: "metal", bevel: 0 });
      m.sphere(0.1, { at: [1.52, 0.46, s * 0.36], scale: [0.7, 0.6, 1.2], color: 0xfff4d8, mat: "glow", boost: 1.8, seg: 12 });
      m.box(0.04, 0.06, 0.32, { at: [-1.67, 0.46, s * 0.26], color: 0xff3a3a, mat: "glow", boost: 1.7, bevel: 0 });
      m.sphere(0.07, { at: [0.45, 0.72, s * 0.56], scale: [1.2, 0.8, 0.8], ...lac, seg: 10 });
      // Gift ribbon and the two loops of its bow.
      m.torus(0.13, 0.045, { at: [-0.34, 1.13, s * 0.15], rot: [Math.PI / 2 - 0.35 * s, 0, 0], scale: [0.8, 1.25, 1], color: PAL.goldLight, mat: "satin", seg: 18 });
      m.box(0.13, 0.36, 0.015, { at: [-0.34, 0.83, s * 0.46], rot: [s * 0.16, 0, 0], color: PAL.goldLight, mat: "satin", bevel: 0 });
    });
    m.box(0.13, 0.015, 0.8, { at: [-0.34, 1.09, 0], color: PAL.goldLight, mat: "satin", bevel: 0 }); m.sphere(0.075, { at: [-0.34, 1.14, 0], color: PAL.gold, mat: "satin", seg: 10 });
    m.box(0.03, 0.12, 0.5, { at: [1.75, 0.3, 0], color: 0x15131a, mat: "gloss", bevel: 0.01 });
  }, (o, t) => { o.rotation.y = 0.5 + t * 0.16; });
  p.group({ at: [0, 0, 2.32], rot: [0, 0, 0] }, () => {
    p.box(1.5, 0.42, 0.06, { at: [0, 0.46, 0], rot: [-0.35, 0, 0], color: PAL.gold, mat: "metal", bevel: 0.02 });
    p.picture(1.4, 0.34, { key: "win-this-car", at: [0, 0.473, 0.033], rot: [-0.35, 0, 0], res: 384, boost: 1.2, draw: (ctx, w, h) => { wash(ctx, w, h, ["#7a1028", "#2a0612"]); letter(ctx, "Win this car", w / 2, h * 0.42, h * 0.56, { font: FONT_SCRIPT, color: "#fff2c8", glow: "#ff9a3a" }); letter(ctx, "DRAWING NIGHTLY · ODDS UNDISCLOSED", w / 2, h * 0.82, h * 0.15, { font: FONT_UI, weight: 700 }); } });
    p.mirror((s) => p.post(0.03, 0.34, { at: [s * 0.55, 0, -0.04], color: PAL.goldDeep, mat: "metal" }));
  });
  p.light({ at: [0.6, 3.1, 1.6], color: 0xffe0b0, intensity: 8, distance: 6, halo: 0 });
}, { solid: [4, 4] });

/**
 * Betty's: a chrome diner car parked against the west wall. Its long side (+X)
 * carries the door the map already frames; the window end faces the room.
 */
define("bettyDiner", (p, { len = 5 }) => {
  const pink = 0xff6aa8; const W = 1.7; const shell = 0x1f6a6c; const chrome = { color: PAL.chrome, mat: "metal" };
  const windowArt = { key: "betty-window", res: 256, boost: 1.05, draw: (ctx, w, h) => {
    wash(ctx, w, h, ["#ffb066", "#d8603a", "#6a1a2a"]);
    for (let r = 0; r < 2; r += 1) { ctx.fillStyle = "#4a1a16"; ctx.fillRect(0, h * (0.4 + r * 0.32), w, h * 0.03); for (let i = 0; i < 11; i += 1) { ctx.fillStyle = ["#2f8a7a", "#f4e0b0", "#a0283a", "#e8a03a", "#3a5a9a"][(i * 3 + r) % 5]; const bh = h * (0.18 + (i * 7 % 5) * 0.02); ctx.fillRect(w * (0.05 + i * 0.085), h * (0.4 + r * 0.32) - bh, w * 0.045, bh); ctx.fillRect(w * (0.064 + i * 0.085), h * (0.4 + r * 0.32) - bh - h * 0.06, w * 0.017, h * 0.07); } }
  } };
  p.block(W, 2.2, len, { color: shell, mat: "gloss", bevel: 0.14, seg: 4 });
  for (let i = 0; i < 4; i += 1) p.box(W + 0.05, 0.045, len + 0.05, { at: [0, 0.2 + i * 0.13, 0], ...chrome, bevel: 0.015 });
  p.box(W + 0.16, 0.12, len + 0.16, { at: [0, 2.2, 0], ...chrome, bevel: 0.05 });
  p.box(W - 0.1, 0.26, len - 0.1, { at: [0, 2.32, 0], color: 0x2f8f8c, mat: "gloss", bevel: 0.12, seg: 4 });
  for (let i = 0; i < 5; i += 1) p.cyl(0.13, 0.13, 0.08, { at: [-0.2, 2.47, -len / 2 + 0.6 + i * ((len - 1.2) / 4)], ...chrome, seg: 14 });
  p.tube([[W / 2 + 0.09, 2.2, -len / 2], [W / 2 + 0.09, 2.2, len / 2 + 0.02], [W / 2, 2.2, len / 2 + 0.09], [-W / 2, 2.2, len / 2 + 0.09]], 0.022, { color: pink, mat: "glow", boost: 2, tension: 0.05, steps: 40 });
  const glazed = (w) => {
    p.picture(w, 0.8, { ...windowArt, at: [0, 1.3, 0.012] });
    p.box(w + 0.12, 0.06, 0.08, { at: [0, 1.73, 0.02], ...chrome, bevel: 0.015 }); p.box(w + 0.12, 0.07, 0.12, { at: [0, 0.87, 0.04], ...chrome, bevel: 0.015 });
    const n = Math.round(w / 0.24);
    for (let i = 0; i < n; i += 1) p.group({ at: [-w / 2 + (i + 0.5) * (w / n), 1.86, 0.19], rot: [0.55, 0, 0] }, () => { const color = i % 2 ? 0xf6ecd8 : 0xe0608e; p.box(w / n - 0.004, 0.025, 0.44, { color, mat: "satin", bevel: 0 }); p.cyl(w / n / 2, w / n / 2, 0.025, { at: [0, 0, 0.22], color, mat: "satin", seg: 14 }); });
  };
  p.group({ at: [0, 0, len / 2 + 0.01] }, () => glazed(1.2));
  p.mirror((s) => p.group({ at: [W / 2 + 0.01, 0, s * (len / 2 - 0.72)], rot: [0, Math.PI / 2, 0] }, () => glazed(0.96)));
  // Roof sign, tipped toward the camera.
  p.group({ at: [0.05, 2.5, len / 2 - 0.45], rot: [-0.25, 0, 0] }, () => {
    p.extrude([[-0.95, 0], [0.95, 0], [0.88, 0.42], [0.4, 0.62], [-0.4, 0.62], [-0.88, 0.42]], 0.12, { color: 0x7a1f44, mat: "gloss", bevel: 0.03 });
    p.picture(1.66, 0.5, { key: "betty-sign", at: [0, 0.29, 0.1], res: 384, boost: 1.25, transparent: true, draw: (ctx, w, h) => letter(ctx, "Betty's Bar", w / 2, h * 0.52, h * 0.7, { font: FONT_SCRIPT, color: "#ffd8ea", glow: "#ff4a98", max: w * 0.96 }) });
    p.tube([[-0.95, 0.02, 0.09], [-0.88, 0.42, 0.09], [-0.4, 0.62, 0.09], [0.4, 0.62, 0.09], [0.88, 0.42, 0.09], [0.95, 0.02, 0.09]], 0.018, { color: pink, mat: "glow", boost: 1.9, tension: 0.1, steps: 40 });
  });
  p.light({ at: [1.4, 2.9, 1.2], color: 0xff9ac0, intensity: 5, distance: 5, halo: 0 }); p.halo({ at: [0.2, 2.7, len / 2], color: pink, size: 2.6, alpha: 0.18 });
}, { solid: [1.8, 5] });

const TOWN = ["VEGAS", "RENO", "PHOENIX", "SEATTLE", "DENVER", "OAKLAND", "TUCSON", "FRESNO"];
const panel = (ctx, x, y, w, h, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); };
function board(title, tone, rows) {
  return (ctx, w, h) => {
    wash(ctx, w, h, ["#071522", "#0b2032"]);
    ctx.fillStyle = tone; ctx.fillRect(0, 0, w, h * 0.13); letter(ctx, title, w / 2, h * 0.07, h * 0.09, { font: FONT_UI, weight: 800, color: "#06121c" });
    rows.forEach(([a, b, c], i) => {
      const rh = (h * 0.85) / rows.length; const y = h * 0.14 + rh * (i + 0.5);
      if (i % 2) { ctx.fillStyle = "rgba(120,190,230,0.1)"; ctx.fillRect(0, y - rh / 2, w, rh); }
      const f = { font: FONT_UI, weight: 700 };
      letter(ctx, a, w * 0.04, y, rh * 0.52, { ...f, color: "#eaf6ff", align: "left", max: w * 0.5 }); letter(ctx, b, w * 0.72, y, rh * 0.52, { ...f, color: b.startsWith("-") ? "#7af0b0" : "#ffb08a", align: "right" }); letter(ctx, c, w * 0.96, y, rh * 0.52, { ...f, color: "#ffd98a", align: "right" });
    });
  };
}

const LED_ART = {
  odds: board("TONIGHT · SPREADS", "#ffc24a", TOWN.map((t, i) => [t, ["-3.5", "+3.5", "-1.5", "+1.5", "-7", "+7", "-2", "+2"][i], ["-110", "-110", "+165", "-190", "-108", "-112", "O 54", "U 54"][i]])),
  futures: board("FUTURES", "#7ae0f0", [["Rain by Friday", "+900", "9-1"], ["Kona finds shade", "-240", "5-12"], ["Buffet runs out of crab", "+150", "3-2"], ["Dealer busts next", "+130", "13-10"], ["You leave up", "+2500", "25-1"], ["Carl gets a cab", "+400", "4-1"], ["Sal hits the bonus", "+650", "13-2"], ["One more hand", "-5000", "1-50"]]),
  tote(ctx, w, h) {
    wash(ctx, w, h, ["#0d2a1a", "#081a12"]);
    letter(ctx, "PAVILION DERBY", w / 2, h * 0.11, h * 0.13, { glow: "#ffb04a" });
    const names = ["Loose Change", "Comped Suite", "Tilt Control", "Late Checkout", "House Money"]; const c = ["#d8344a", "#f0c040", "#3aa0e0", "#e070c0", "#5ad08a"];
    names.forEach((n, i) => { const y = h * (0.28 + i * 0.145); panel(ctx, w * 0.04, y - h * 0.055, h * 0.11, h * 0.11, c[i]); letter(ctx, String(i + 1), w * 0.04 + h * 0.055, y + h * 0.005, h * 0.09, { font: FONT_UI, weight: 800, color: "#10080c" }); letter(ctx, n, w * 0.04 + h * 0.16, y, h * 0.095, { font: FONT_UI, weight: 700, color: "#f4ffe8", align: "left", max: w * 0.55 }); letter(ctx, ["5-2", "8-1", "3-1", "12-1", "7-2"][i], w * 0.96, y, h * 0.1, { font: FONT_UI, weight: 800, align: "right" }); });
  },
  dressage(ctx, w, h) {
    wash(ctx, w, h, ["#bcd8ec", "#e8f0e4", "#caa870", "#b08a54"]);
    ctx.fillStyle = "#4a7a4a"; ctx.fillRect(0, h * 0.34, w, h * 0.12); ctx.fillStyle = "#fff"; for (let i = 0; i < 17; i += 1) ctx.fillRect(i * w * 0.063, h * 0.44, w * 0.05, h * 0.05);
    drawHorse(ctx, w * 0.5, h * 0.62, h * 0.4, "#2a1a16", "#14121c", true);
    panel(ctx, w * 0.03, h * 0.83, w * 0.46, h * 0.13, "rgba(12,16,30,0.9)"); letter(ctx, "PIAFFE  8.5", w * 0.06, h * 0.9, h * 0.075, { font: FONT_UI, weight: 700, color: "#fff", align: "left" });
    panel(ctx, w * 0.7, h * 0.83, w * 0.27, h * 0.13, "#c89a3a"); letter(ctx, "78.214%", w * 0.835, h * 0.9, h * 0.075, { font: FONT_UI, weight: 800, color: "#1a1008" });
  },
  jumper(ctx, w, h) {
    wash(ctx, w, h, ["#6ab0e0", "#cfe8f0", "#5a9a50", "#3f7a3c"]);
    for (let i = 0; i < 180; i += 1) { ctx.fillStyle = ["#e0c090", "#c05a5a", "#5a8ac0", "#fff"][(i * 7) % 4]; ctx.fillRect(((i * 0.618) % 1) * w, h * (0.34 + ((i * 0.377) % 1) * 0.12), w * 0.008, h * 0.02); }
    for (let i = 0; i < 4; i += 1) { for (let k = 0; k < 8; k += 1) { ctx.fillStyle = (k + i) % 2 ? "#fff" : "#d2342c"; ctx.fillRect(w * (0.38 + k * 0.035), h * (0.66 + i * 0.07), w * 0.035, h * 0.028); } }
    ctx.fillStyle = "#f8f4ea"; ctx.fillRect(w * 0.35, h * 0.56, w * 0.026, h * 0.4); ctx.fillRect(w * 0.665, h * 0.56, w * 0.026, h * 0.4);
    ctx.save(); ctx.translate(w * 0.5, h * 0.42); ctx.rotate(-0.28); drawHorse(ctx, 0, 0, h * 0.36, "#7a4220", "#b8203a", false); ctx.restore();
    panel(ctx, w * 0.03, h * 0.05, w * 0.36, h * 0.13, "rgba(12,16,30,0.9)"); letter(ctx, "CLEAR · 61.4s", w * 0.21, h * 0.12, h * 0.075, { font: FONT_UI, weight: 800, color: "#8affb0" });
  },
};

/** Side-on horse and rider for the simulcast pictures, `s` tall at the withers. */
function drawHorse(ctx, x, y, s, coat, jacket, collected) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = coat; ctx.strokeStyle = coat; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.beginPath(); ctx.ellipse(0, 0, s * 0.42, s * 0.2, 0, 0, 7); ctx.fill();
  ctx.lineWidth = s * 0.2; ctx.beginPath(); ctx.moveTo(s * 0.32, -s * 0.06); ctx.lineTo(s * 0.52, -s * 0.4); ctx.stroke();
  ctx.lineWidth = s * 0.12; ctx.beginPath(); ctx.moveTo(s * 0.52, -s * 0.44); ctx.lineTo(collected ? s * 0.66 : s * 0.76, collected ? -s * 0.2 : -s * 0.34); ctx.stroke();
  ctx.lineWidth = s * 0.075;
  const legs = collected ? [[-0.3, -0.36, 0.3, -0.3, 0.52], [-0.22, -0.16, 0.28, -0.2, 0.5], [0.26, 0.42, 0.18, 0.34, 0.34], [0.32, 0.3, 0.3, 0.32, 0.52]] : [[-0.3, -0.52, 0.16, -0.7, 0.24], [-0.24, -0.44, 0.24, -0.62, 0.34], [0.28, 0.5, 0.12, 0.36, 0.24], [0.32, 0.56, 0.06, 0.44, 0.2]];
  for (const [a, b, c, d, e] of legs) { ctx.beginPath(); ctx.moveTo(s * a, s * 0.08); ctx.lineTo(s * b, s * c); ctx.lineTo(s * d, s * e); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(-s * 0.4, -s * 0.08); ctx.quadraticCurveTo(-s * 0.62, 0, -s * 0.54, s * 0.3); ctx.stroke();
  ctx.fillStyle = "#f4f0e8"; ctx.beginPath(); ctx.ellipse(s * 0.06, -s * 0.12, s * 0.07, s * 0.24, -0.3, 0, 7); ctx.fill();
  ctx.fillStyle = jacket; ctx.beginPath(); ctx.ellipse(s * 0.04, -s * 0.46, s * 0.1, s * 0.22, collected ? 0 : 0.5, 0, 7); ctx.fill();
  ctx.fillStyle = "#e0b088"; ctx.beginPath(); ctx.arc(s * (collected ? 0.05 : 0.16), -s * 0.74, s * 0.075, 0, 7); ctx.fill(); ctx.fillStyle = "#14121c"; ctx.beginPath(); ctx.arc(s * (collected ? 0.05 : 0.16), -s * 0.77, s * 0.085, Math.PI, 0); ctx.fill();
  ctx.restore();
}

/** Seamless LED panel. `y` is its centre; `stand` puts it on a gilt easel base. */
define("casinoLed", (p, { w = 4, h = 2, y = 2, art = "odds", stand = false, c = 0x8ad0ff }) => {
  p.grounding = 0;
  p.box(w + 0.16, h + 0.16, 0.14, { at: [0, y, 0.07], color: 0x0c0a12, mat: "gloss", bevel: 0.04 });
  p.box(w + 0.2, 0.05, 0.18, { at: [0, y - h / 2 - 0.09, 0.08], color: PAL.gold, mat: "metal", bevel: 0.015 }); p.box(w + 0.2, 0.05, 0.18, { at: [0, y + h / 2 + 0.09, 0.08], color: PAL.gold, mat: "metal", bevel: 0.015 });
  p.picture(w, h, { key: `led-${art}-${(w / h).toFixed(2)}`, at: [0, y, 0.15], res: Math.min(1024, Math.round(w * 130)), boost: art === "dressage" || art === "jumper" ? 0.78 : 1.05, draw: LED_ART[art] });
  if (stand) { p.mirror((s) => p.block(0.16, y - h / 2, 0.2, { at: [s * w * 0.36, 0, 0.04], color: PAL.goldDeep, mat: "metal", bevel: 0.03 })); p.block(w * 0.9, 0.12, 0.6, { at: [0, 0, 0.05], color: 0x15101a, mat: "lacquer", bevel: 0.04 }); }
  p.halo({ at: [0, y - h * 0.3, 0.7], color: c, size: w * 1.1, alpha: 0.12 });
}, { solid: [4, 0.6] });

// ─── Horses, and the machines and stalls built round them ──────────────────

/** Tapered limb between two points in the YZ plane. */
function limb(p, x, [y0, z0], [y1, z1], r0, r1, opts) {
  const dy = y1 - y0; const dz = z1 - z0; const len = Math.hypot(dy, dz);
  p.cyl(r1, r0, len, { at: [x, (y0 + y1) / 2, (z0 + z1) / 2], rot: [Math.atan2(dz, dy), 0, 0], seg: 10, ...opts });
  p.sphere(r1, { at: [x, y1, z1], seg: 10, ...opts });
}

/** Leg angles as [thigh, shin] for front pair then hind pair; 0 hangs straight. */
const GAITS = {
  stand: [[0.04, 0], [-0.04, 0], [-0.1, 0.08], [0.05, -0.05]],
  gallop: [[1.1, 0.7], [0.7, -0.3], [-0.9, -1.25], [-0.6, -1.1]],
  piaffe: [[1.0, -0.5], [0, 0], [-0.1, 0.1], [0.45, -0.55]],
  jump: [[1.35, -0.7], [1.15, -0.95], [-0.95, -1.5], [-0.8, -1.35]],
};

function horseHead(p, coat, mane, { mat = "satin", tuck = 0 } = {}) {
  const m = { color: coat, mat };
  limb(p, 0, [1.12, 0.42], [1.72, 0.84], 0.24, 0.13, m);
  p.sphere(0.155, { at: [0, 1.74, 0.88], scale: [0.85, 1, 1.05], ...m, seg: 14 });
  limb(p, 0, [1.74, 0.9], [1.5 - tuck * 0.06, 1.2 - tuck * 0.2], 0.13, 0.085, m);
  p.sphere(0.095, { at: [0, 1.5 - tuck * 0.06, 1.21 - tuck * 0.2], scale: [1.05, 0.9, 1], color: mat === "satin" ? 0x3a2a28 : coat, mat, seg: 12 });
  p.mirror((s) => {
    p.cone(0.045, 0.16, { at: [s * 0.08, 1.93, 0.84], rot: [-0.1, 0, -s * 0.18], ...m, seg: 8 });
    p.sphere(0.026, { at: [s * 0.115, 1.76, 0.98], color: mat === "satin" ? 0x0c080a : coat, mat: mat === "satin" ? "gloss" : mat, seg: 8 });
  });
  for (let i = 0; i < 7; i += 1) p.sphere(0.075, { at: [0, 1.26 + i * 0.098, 0.38 + i * 0.066], scale: [0.55, 1.25, 1.1], color: mane, mat, seg: 8 });
  p.sphere(0.06, { at: [0, 1.88, 0.95], scale: [0.7, 1.1, 0.8], color: mane, mat, seg: 8 });
}

/** Whole horse facing +Z, 1.3 at the withers. `silk` seats a rider. */
function horse(p, { coat = 0x5e2f1a, mane = 0x1c1210, gait = "stand", silk = null, mat = "satin" } = {}) {
  const m = { color: coat, mat };
  p.capsule(0.25, 0.72, { at: [0, 1.04, 0], rot: [Math.PI / 2, 0, 0], ...m, seg: 14 });
  p.sphere(0.28, { at: [0, 1.07, -0.38], ...m, seg: 14 });
  p.sphere(0.265, { at: [0, 1.04, 0.36], ...m, seg: 14 });
  GAITS[gait].forEach(([a, b], i) => {
    const x = (i % 2 ? 1 : -1) * 0.14; const z = i < 2 ? 0.4 : -0.42;
    const knee = [0.96 - Math.cos(a) * 0.44, z + Math.sin(a) * 0.44]; const foot = [knee[0] - Math.cos(b) * 0.42, knee[1] + Math.sin(b) * 0.42];
    limb(p, x, [0.96, z], knee, 0.105, 0.06, m); limb(p, x, knee, foot, 0.055, 0.042, m);
    p.cyl(0.048, 0.062, 0.08, { at: [x, foot[0], foot[1]], rot: [-b, 0, 0], color: mat === "satin" ? 0x1a1414 : coat, mat, seg: 10 });
  });
  horseHead(p, coat, mane, { mat, tuck: gait === "piaffe" ? 1 : 0 });
  const flow = gait === "gallop" || gait === "jump" ? 0.35 : 0;
  p.tube([[0, 1.2, -0.6], [0, 1.16, -0.78], [0, 0.9 + flow * 0.5, -0.86 - flow], [0, 0.55 + flow * 1.4, -0.84 - flow * 1.5]], 0.065, { color: mane, mat, seg: 8, steps: 12 });
  if (silk == null) return;
  p.box(0.52, 0.06, 0.46, { at: [0, 1.3, -0.02], color: 0xf4f0e8, bevel: 0.02 });
  const lean = gait === "piaffe" ? 0 : 0.75;
  p.group({ at: [0, 1.34, -0.04], rot: [lean, 0, 0] }, () => {
    p.capsule(0.13, 0.26, { at: [0, 0.24, 0], color: silk, seg: 12 }); p.sphere(0.12, { at: [0, 0.6, 0.02], color: 0xe0b088, seg: 12 });
    p.sphere(0.135, { at: [0, 0.63, 0.01], to: Math.PI * 0.55, color: gait === "piaffe" ? 0x14121c : silk, mat: "gloss", seg: 12 });
    p.mirror((s) => p.capsule(0.04, 0.3, { at: [s * 0.16, 0.28, 0.17], rot: [1.1 - lean * 0.4, 0, 0], color: silk, seg: 8 }));
  });
  p.mirror((s) => { p.capsule(0.07, 0.26, { at: [s * 0.24, 1.26, 0.08], rot: [0.9, 0, -s * 0.25], color: 0xf8f4ea, seg: 8 }); p.capsule(0.055, 0.28, { at: [s * 0.3, 0.98, 0.1], rot: [-0.25, 0, 0], color: 0x14100f, mat: "gloss", seg: 8 }); });
}

/** Point `u` (0–1) along a stadium loop: straights 2a long joined by radius r. */
function stadium(u, a, r) {
  const arc = Math.PI * r; const total = 4 * a + 2 * arc; let d = (((u % 1) + 1) % 1) * total;
  if (d < 2 * a) return [-a + d, r, Math.PI / 2];
  d -= 2 * a;
  if (d < arc) { const t = d / r; return [a + Math.sin(t) * r, Math.cos(t) * r, Math.PI / 2 + t]; }
  d -= arc;
  if (d < 2 * a) return [a - d, -r, -Math.PI / 2];
  const t = (d - 2 * a) / r;
  return [-a - Math.sin(t) * r, -Math.cos(t) * r, -Math.PI / 2 + t];
}
const loop = (a, r, y, n = 48) => Array.from({ length: n }, (_, i) => { const [x, z] = stadium(i / n, a, r); return [x, y, z]; });
const slab = (a, r, n = 48) => loop(a, r, 0, n).map(([x, , z]) => [x, z]);

const SILKS = [0xd8344a, 0xf0c040, 0x3aa0e0, 0xe070c0, 0x5ad08a];

/** The mechanical derby: five horses lapping a cabinet ringed with bet stations. */
define("derbyMachine", (p, { seats = 9 }) => {
  const A = 1.05; const Y = 0.88;
  const flat = (a, r, h, y, color, mat, bevel = 0) => p.extrude(slab(a, r, 36), h, { at: [0, y, 0], rot: [Math.PI / 2, 0, 0], color, mat, bevel });
  flat(A, 1.22, 0.5, 0.33, PAL.walnut, "gloss", 0.03);
  flat(A, 1.32, 0.06, 0.05, PAL.gold, "metal", 0.02);
  flat(A, 1.42, 0.16, 0.7, 0x15101a, "lacquer", 0.04);
  p.tube(loop(A, 1.47, 0.62), 0.02, { closed: true, color: 0xffb54a, mat: "glow", boost: 2, steps: 72, seg: 5 });
  flat(A, 1.12, 0.05, Y - 0.03, 0xa8784a, "matte");
  flat(A, 0.62, 0.05, Y - 0.012, 0x2f8a46, "fabric");
  p.tube(loop(A, 1.14, Y + 0.05), 0.045, { closed: true, color: PAL.gold, mat: "metal", steps: 72, seg: 7 });
  for (const r of [0.65, 1.06]) { p.tube(loop(A, r, Y + 0.09), 0.011, { closed: true, color: 0xffffff, mat: "gloss", steps: 64, seg: 4 }); for (let i = 0; i < 26; i += 1) { const [x, z] = stadium(i / 26, A, r); p.post(0.008, 0.08, { at: [x, Y + 0.01, z], color: 0xffffff, mat: "gloss", seg: 4 }); } }
  // Infield: pond, hedges and a little winner's stand.
  p.cyl(0.36, 0.36, 0.012, { at: [-0.7, Y + 0.02, 0.06], scale: [1.3, 1, 0.75], color: 0x3ab8d0, mat: "lacquer", seg: 24 });
  for (let i = 0; i < 12; i += 1) p.blobby(0.07 + (i % 3) * 0.02, { at: [-1.3 + i * 0.235, Y + 0.07, -0.33 + (i % 2) * 0.05], color: PAL.leaf, grad: PAL.leafLight, mat: "leaf" });
  p.block(0.6, 0.2, 0.22, { at: [0.45, Y, -0.1], color: 0xf4ead4, mat: "satin", bevel: 0.02 }); p.box(0.7, 0.03, 0.3, { at: [0.45, Y + 0.24, -0.1], color: PAL.crimson, mat: "gloss", bevel: 0.01 }); p.mirror((s) => p.post(0.012, 0.42, { at: [0.45 + s * 0.3, Y, 0.02], color: PAL.gold, mat: "metal", seg: 6 }));
  p.box(0.05, 0.012, 0.42, { at: [0.2, Y + 0.006, 0.86], color: 0xffffff, bevel: 0 });
  p.mirror((s) => p.post(0.014, 0.4, { at: [0.2, Y, 0.86 + s * 0.24], color: PAL.crimson, mat: "gloss", seg: 8 })); p.box(0.05, 0.1, 0.5, { at: [0.2, Y + 0.42, 0.86], color: 0xffd98a, mat: "glow", boost: 1.1, bevel: 0 });
  SILKS.forEach((silk, k) => {
    const r = 0.7 + k * 0.08; const coat = [0x5e2f1a, 0x1e1618, 0x8a5228, 0xd8ccb8, 0x3a2018][k];
    p.move({ at: [0, Y + 0.005, 0] }, (m) => m.group({ scale: 0.185 }, () => horse(thrifty(m, 0.185), { coat, gait: "gallop", silk })), (o, t) => {
      const [x, z, turn] = stadium(t / 15 + Math.sin(t * 0.4 + k * 1.7) * 0.035 + k * 0.022, A, r);
      o.position.set(x, Math.abs(Math.sin(t * 9 + k)) * 0.018, z); o.rotation.set(Math.sin(t * 9 + k) * 0.07, turn, 0);
    });
  });
  // Glass hood and the ring of betting stations.
  p.tube(loop(A, 1.14, Y + 0.32), 0.012, { closed: true, color: PAL.gold, mat: "metal", steps: 64, seg: 4 });
  const wall = loop(A, 1.14, 0, 40); wall.forEach(([x, , z], i) => { const [x2, , z2] = wall[(i + 1) % 40]; p.box(Math.hypot(x2 - x, z2 - z), 0.26, 0.008, { at: [(x + x2) / 2, Y + 0.19, (z + z2) / 2], rot: [0, -Math.atan2(z2 - z, x2 - x), 0], color: 0xcfeef4, mat: "glass", bevel: 0 }); });
  for (let i = 0; i < seats + 3; i += 1) {
    const [x, z, turn] = stadium((i + 0.5) / (seats + 3), A, 1.33); const out = turn - Math.PI / 2;
    p.group({ at: [x, 0, z], rot: [0, out, 0] }, () => {
      p.box(0.34, 0.03, 0.22, { at: [0, 0.8, 0.02], rot: [0.25, 0, 0], color: 0x2a1a30, mat: "gloss", bevel: 0.01 });
      p.box(0.26, 0.012, 0.14, { at: [0, 0.822, 0.02], rot: [0.25, 0, 0], color: SILKS[i % 5], mat: "glow", boost: 0.85, bevel: 0 });
      if (z > -1.2) p.group({ at: [0, 0, 0.62] }, () => stoolShape(p, Math.PI, 0x1f6a48));
    });
  }
  p.light({ at: [0, 3, 0.8], color: 0xfff0d0, intensity: 9, distance: 6.5, halo: 0 });
}, { solid: [5, 2.8] });

/** Tabletop dressage arena with one very collected horse. */
define("dressageRing", (p) => {
  const Y = 0.72;
  p.block(3.1, 0.66, 1.7, { color: 0x1b2436, mat: "gloss", bevel: 0.05 });
  p.box(3.26, 0.08, 1.86, { at: [0, 0.68, 0], color: PAL.gold, mat: "metal", bevel: 0.03 });
  p.picture(2, 0.34, { key: "dressage-fascia", at: [0, 0.34, 0.856], res: 384, boost: 1.1, transparent: true, draw: (ctx, w, h) => letter(ctx, "Arena Letters", w / 2, h / 2, h * 0.72, { font: FONT_SCRIPT, color: "#fff0cc" }) });
  p.box(3.0, 0.03, 1.6, { at: [0, Y, 0], color: 0x3f7a44, mat: "fabric", bevel: 0 });
  p.box(2.5, 0.03, 1.14, { at: [0, Y + 0.015, 0], color: 0xd8b888, mat: "matte", bevel: 0 });
  const rail = (x, z, w, d) => { p.box(w, 0.07, d, { at: [x, Y + 0.09, z], color: 0xffffff, mat: "satin", bevel: 0 }); };
  for (const s of [1, -1]) { rail(0, s * 0.58, 2.52, 0.025); rail(s * 1.26, 0, 0.025, 1.16); }
  p.picture(2.4, 0.13, { key: "arena-letters", at: [0, Y + 0.05, 0.7], rot: [-0.9, 0, 0], res: 512, lit: true, transparent: true, draw: (ctx, w, h) => ["F", "P", "B", "R", "M"].forEach((s, i) => letter(ctx, s, w * (0.08 + i * 0.21), h / 2, h * 0.9, { font: FONT_UI, weight: 800, color: "#ffffff" })) });
  for (let i = 0; i < 9; i += 1) for (let k = 0; k < 3; k += 1) p.sphere(0.03, { at: [-1.4 + i * 0.35 + k * 0.04, Y + 0.05 + (k % 2) * 0.03, -0.7], color: [0xf25c8a, 0xf4f0ff, PAL.leafLight][k], seg: 6 });
  p.block(0.4, 0.2, 0.2, { at: [0, Y + 0.01, -0.69], color: 0xf4ead4, bevel: 0.02 }); p.extrude([[-0.26, 0], [0.26, 0], [0, 0.13]], 0.24, { at: [0, Y + 0.21, -0.69], color: 0x1b2436, mat: "gloss" });
  p.move({ at: [0, Y + 0.03, 0] }, (m) => m.group({ scale: 0.3 }, () => horse(m, { coat: 0x2a1a16, gait: "piaffe", silk: 0x1b2436 })), (o, t) => {
    const a = t * 0.45; o.position.set(Math.sin(a) * 0.85, Math.abs(Math.sin(t * 4)) * 0.02, Math.sin(a * 2) * 0.3);
    o.rotation.set(0, Math.atan2(Math.cos(a) * 0.85, Math.cos(a * 2) * 0.6), Math.sin(t * 4) * 0.03);
  });
  p.light({ at: [0, 3, 0.8], color: 0xfff0d8, intensity: 6, distance: 5, halo: 0 });
}, { solid: [3.2, 1.8] });

/** Gilded horse and rider clearing an oxer: the landmark of the jumping screen. */
define("jumpingHorse", (p) => {
  p.block(3.4, 0.24, 1.9, { color: 0x15101a, mat: "lacquer", bevel: 0.05 }); p.box(3.44, 0.04, 1.94, { at: [0, 0.22, 0], color: PAL.gold, mat: "metal", bevel: 0.012 });
  p.box(3.3, 0.04, 1.8, { at: [0, 0.25, 0], color: 0x3f8a48, mat: "fabric", bevel: 0.01 });
  p.group({ at: [0.1, 0.27, 0] }, () => {
    for (const s of [1, -1]) { p.block(0.12, 0.95, 0.16, { at: [0, 0, s * 0.66], color: 0xf8f4ea, mat: "gloss", bevel: 0.02 }); p.block(0.5, 0.34, 0.24, { at: [0, 0, s * 0.72], color: 0x17606a, mat: "gloss", bevel: 0.03 }); for (let i = 0; i < 5; i += 1) p.sphere(0.08, { at: [-0.2 + i * 0.1, 0.38 + (i % 2) * 0.05, s * 0.72], color: [0xf25c8a, 0xffd27a, 0xf4f0ff][i % 3], seg: 8 }); }
    for (let r = 0; r < 4; r += 1) for (let i = 0; i < 6; i += 1) p.cyl(0.04, 0.04, 0.2, { at: [0, 0.2 + r * 0.17, -0.5 + i * 0.2], rot: [Math.PI / 2, 0, 0], color: (i + r) % 2 ? 0xd2342c : 0xf8f4ea, mat: "gloss", seg: 10 });
  });
  p.group({ at: [0.05, 0.85, 0], rot: [0, Math.PI / 2, 0] }, () => p.group({ rot: [-0.36, 0, 0], scale: 0.98 }, () => horse(p, { coat: PAL.gold, mane: PAL.goldDeep, gait: "jump", silk: 0xb8203a, mat: "brushed" })));
  p.light({ at: [0.3, 3.2, 1.5], color: 0xffe4b8, intensity: 7, distance: 5.5, halo: 0 });
  p.halo({ at: [0, 1.7, 0.4], color: 0xffc266, size: 3, alpha: 0.12 });
}, { solid: [3.4, 1.9] });

/** Stable block of `n` loose boxes under a shingle roof; the tenants look out. */
define("stableRow", (p, { n = 3 }) => {
  const W = 1.9; const w = n * W + 0.3; const H = 2.35;
  p.block(w, H, 0.3, { at: [0, 0, -0.75], color: 0x4a2c1a, mat: "satin", bevel: 0.02 });
  p.box(w, 0.04, 1.3, { at: [0, 0.02, -0.1], color: 0xc9a05a, mat: "matte", bevel: 0 });
  for (let i = 0; i <= n; i += 1) { const x = -w / 2 + 0.15 + i * W; p.block(0.2, H, 0.2, { at: [x, 0, 0.45], color: 0x7a4a28, mat: "satin", bevel: 0.03 }); p.block(0.14, H, 1.2, { at: [x, 0, -0.2], color: 0x5a3620, mat: "satin", bevel: 0.02 }); p.box(0.26, 0.08, 0.26, { at: [x, H - 0.3, 0.45], color: PAL.brass, mat: "metal", bevel: 0.02 }); }
  for (let i = 0; i < n; i += 1) p.group({ at: [-w / 2 + 0.15 + W * (i + 0.5), 0, 0.5] }, () => {
    p.block(W - 0.24, 1.06, 0.09, { color: 0x1f5a4a, mat: "gloss", bevel: 0.02 });
    p.box(W - 0.24, 0.08, 0.13, { at: [0, 1.07, 0], color: PAL.brass, mat: "metal", bevel: 0.02 });
    for (const s of [1, -1]) p.box(2, 0.09, 0.03, { at: [0, 0.53, 0.05], rot: [0, 0, s * 0.56], scale: [0.86, 1, 1], color: 0xf0e6cc, mat: "satin", bevel: 0.008 });
    p.box(W - 0.24, 0.09, 0.03, { at: [0, 0.07, 0.05], color: 0xf0e6cc, bevel: 0.008 }); p.box(W - 0.24, 0.09, 0.03, { at: [0, 0.97, 0.05], color: 0xf0e6cc, bevel: 0.008 });
    p.box(0.72, 0.17, 0.03, { at: [0, 0.53, 0.075], color: PAL.brass, mat: "metal", bevel: 0.01 });
    p.picture(0.66, 0.13, { key: `stall-${i % 3}`, at: [0, 0.53, 0.094], res: 192, lit: true, transparent: true, draw: (ctx, cw, ch) => letter(ctx, ["Loose Change", "Out to Grass", "Late Checkout"][i % 3], cw / 2, ch * 0.54, ch * 0.72, { color: "#2a1408", max: cw * 0.94 }) });
    if (i % 3 !== 1) p.move({ at: [0, 0.14, -0.98] }, (m) => horseHead(m, i % 3 ? 0xcfc2ae : 0x6a3418, i % 3 ? 0x8a7a6a : 0x1c1210), (o, t, k) => { o.rotation.set(Math.sin(t * 0.7 + i * 2 + k) * 0.05, Math.sin(t * 0.43 + i * 3) * 0.16, 0); });
    else { for (let k = 0; k < 9; k += 1) p.cyl(0.02, 0.02, 0.5, { at: [-0.4 + k * 0.1, 1.05 + (k % 3) * 0.08, -0.5], rot: [0.4, 0, (k % 5 - 2) * 0.25], color: 0xe0b860, mat: "matte", seg: 5 }); p.block(1.1, 0.95, 0.5, { at: [0, 0, -0.6], color: 0xc99a4a, mat: "matte", bevel: 0.05 }); }
    p.sphere(0.07, { at: [W / 2 - 0.35, 1.95, 0.02], scale: [0.8, 1.2, 0.8], color: 0xffd08a, mat: "glow", boost: 1.8, seg: 10 }); p.cone(0.11, 0.1, { at: [W / 2 - 0.35, 2.06, 0.02], color: PAL.goldDeep, mat: "metal", seg: 12 }); p.halo({ at: [W / 2 - 0.35, 1.95, 0.1], color: 0xffb860, size: 1.3, alpha: 0.35 });
  });
  // Shingles, pitched up and back so the horses stay in view.
  for (let r = 0; r < 4; r += 1) { const c = Math.round(w / 0.3); for (let i = 0; i < c; i += 1) p.box(0.29, 0.04, 0.4, { at: [-w / 2 + 0.15 + (i + (r % 2) * 0.4) * (w / c), H + 0.06 + r * 0.14, 0.18 - r * 0.28], rot: [0.5, 0, 0], color: (i * 7 + r * 3) % 5 < 2 ? 0x6a3626 : 0x7e4430, mat: "satin", bevel: 0 }); }
  p.box(w + 0.1, 0.12, 0.14, { at: [0, H, 0.42], color: 0x7a4a28, mat: "satin", bevel: 0.03 });
  p.light({ at: [0, 2.9, 1.7], color: 0xffd09a, intensity: 7, distance: 6, halo: 0 });
}, { solid: [6, 1.6] });

/** Straw bales, a bucket and a saddle on a rail. */
define("tackCorner", (p) => {
  const bale = (x, y, z, r) => p.group({ at: [x, y, z], rot: [0, r, 0] }, () => { p.block(0.8, 0.38, 0.46, { color: 0xd0a24a, grad: 0xe8c068, mat: "matte", bevel: 0.05 }); for (const k of [-0.22, 0.22]) p.box(0.03, 0.4, 0.48, { at: [k, 0.19, 0], color: 0x9a3a2a, bevel: 0 }); });
  bale(-0.42, 0, 0, 0.1); bale(0.44, 0, -0.05, -0.12); bale(-0.05, 0.38, -0.04, 0.3);
  p.sphere(0.24, { at: [-0.05, 0.86, 0], scale: [0.8, 0.45, 1.15], color: 0x6a3418, mat: "gloss", seg: 16 }); p.sphere(0.09, { at: [-0.05, 0.95, 0.22], color: 0x6a3418, mat: "gloss", seg: 10 });
  p.cyl(0.17, 0.13, 0.3, { at: [0.72, 0.15, 0.36], color: 0x2f8a9a, mat: "gloss", seg: 16 }); for (let i = 0; i < 4; i += 1) p.sphere(0.06, { at: [0.68 + (i % 2) * 0.1, 0.31, 0.32 + (i > 1 ? 0.1 : 0)], color: i % 2 ? 0xc8303a : 0x8ab84a, mat: "gloss", seg: 8 });
}, { solid: [1.7, 0.8] });

// ─── Race and sports book ──────────────────────────────────────────────────

/** Betting counter with `n` lit positions and tickets in the tray. */
define("bettingCounter", (p, { w = 4, title = "SPORTS", c = 0x4ab8ff }) => {
  p.block(w, 0.94, 0.62, { color: 0x1a2432, mat: "gloss", bevel: 0.03 });
  p.box(w - 0.12, 0.6, 0.03, { at: [0, 0.48, 0.315], color: 0x24405a, grad: 0x152436, mat: "gloss", bevel: 0.01 });
  p.picture(w - 0.5, 0.44, { key: `bets-${title}-${w}`, at: [0, 0.5, 0.336], res: 512, boost: 1.35, transparent: true, draw: (ctx, cw, ch) => letter(ctx, title, cw / 2, ch * 0.54, ch * 0.72, { max: cw * 0.96, color: "#f2faff", glow: css(c) }) });
  p.box(w + 0.06, 0.07, 0.84, { at: [0, 0.97, 0.03], color: 0x0f0c14, mat: "lacquer", bevel: 0.025 });
  for (const y of [0.12, 0.88]) p.box(w - 0.04, 0.022, 0.02, { at: [0, y, 0.345], color: c, mat: "glow", boost: 2, bevel: 0 });
  const n = Math.max(2, Math.round(w / 1.3));
  for (let i = 0; i < n; i += 1) {
    const x = -w / 2 + (i + 0.5) * (w / n);
    p.box(0.34, 0.22, 0.03, { at: [x - 0.26, 1.15, -0.12], rot: [0, Math.PI + 0.25, 0], color: 0x15131c, mat: "gloss", bevel: 0.01 }); p.post(0.02, 0.08, { at: [x - 0.26, 0.99, -0.12], color: PAL.steel, mat: "metal", seg: 8 });
    p.box(0.2, 0.12, 0.18, { at: [x + 0.18, 1.06, -0.05], color: 0x2a2632, mat: "gloss", bevel: 0.03 }); p.box(0.1, 0.004, 0.18, { at: [x + 0.18, 1.1, 0.1], rot: [0.3, 0, 0], color: 0xfff6d8, bevel: 0 });
    p.box(0.012, 0.36, 0.5, { at: [x + w / n / 2 - 0.01, 1.18, 0.02], color: 0xbfe8f4, mat: "glass", bevel: 0 });
  }
  p.light({ at: [0, 2.9, 1.2], color: c, intensity: 5, distance: 5.5, halo: 0 });
}, { solid: [4, 0.8] });

/**
 * A tier of leather recliners on its own riser, facing away (-Z) toward the
 * wall. Seats run along X, one per 1.2 tiles, with a shared table between each.
 */
define("reclinerTier", (p, { n = 4, tier = 0, c = 0x7a2a24 }) => {
  const S = 1.3; const w = n * S + 0.2; const h = 0.12 + tier * 0.16;
  p.block(w, h, 1.9, { color: 0x1c1826, mat: "satin", bevel: 0.03 });
  p.box(w - 0.1, 0.012, 1.8, { at: [0, h + 0.004, 0], color: 0x23324a, mat: "fabric", bevel: 0 });
  p.box(w - 0.04, 0.025, 0.02, { at: [0, h - 0.04, 0.955], color: 0x4ab8ff, mat: "glow", boost: 1.8, bevel: 0 });
  for (let i = 0; i < n; i += 1) p.group({ at: [-w / 2 + 0.1 + S * (i + 0.5), h, 0.1] }, () => {
    const m = { color: c, mat: "satin" };
    p.block(0.74, 0.3, 0.72, { at: [0, 0, 0], ...m, bevel: 0.05, seg: 1 }); p.box(0.6, 0.14, 0.62, { at: [0, 0.38, -0.06], ...m, bevel: 0.06, seg: 1 });
    p.box(0.64, 0.74, 0.18, { at: [0, 0.74, 0.34], rot: [0.24, 0, 0], ...m, bevel: 0.08 }); p.box(0.5, 0.2, 0.14, { at: [0, 1.08, 0.36], rot: [0.24, 0, 0], ...m, bevel: 0.06, seg: 1 });
    p.mirror((s) => p.box(0.15, 0.36, 0.72, { at: [s * 0.37, 0.4, 0], ...m, bevel: 0.06, seg: 1 }));
    p.box(0.58, 0.1, 0.46, { at: [0, 0.33, -0.58], rot: [-0.12, 0, 0], ...m, bevel: 0.045, seg: 1 });
    // Stitched back, which is the side the room sees.
    for (let k = 0; k < 3; k += 1) p.box(0.5, 0.012, 0.02, { at: [0, 0.58 + k * 0.17, 0.4 + k * 0.04], rot: [0.24, 0, 0], color: PAL.brass, mat: "metal", bevel: 0 });
    if (i < n - 1) p.group({ at: [S / 2, 0, -0.1] }, () => { p.post(0.03, 0.56, { color: PAL.steel, mat: "metal", seg: 10 }); p.cyl(0.2, 0.2, 0.03, { at: [0, 0.57, 0], color: 0x15101a, mat: "lacquer" }); p.box(0.24, 0.16, 0.02, { at: [0, 0.72, -0.08], rot: [0.3, Math.PI, 0], color: 0x0c0a12, mat: "gloss", bevel: 0.008 }); p.cyl(0.04, 0.03, 0.11, { at: [0.09, 0.64, 0.08], color: [0xffb65a, 0xf6ecd6, 0xff6f8a][i % 3], mat: "gloss", seg: 10 }); p.box(0.14, 0.004, 0.08, { at: [-0.06, 0.588, 0.08], rot: [0, 0.4, 0], color: 0xfff6d8, bevel: 0 }); });
  });
}, { solid: [5.4, 1.8] });

/** Glass trophy case with a lit back. */
define("trophyCase", (p, { w = 2.4 }) => {
  p.block(w, 0.4, 0.6, { color: 0x1a2432, mat: "gloss", bevel: 0.03 }); p.box(w + 0.06, 0.05, 0.66, { at: [0, 0.42, 0], color: PAL.gold, mat: "metal", bevel: 0.015 });
  p.box(w - 0.06, 0.02, 0.5, { at: [0, 0.47, 0], color: 0x9ad8ff, mat: "glow", boost: 0.5, bevel: 0 });
  p.box(w, 0.7, 0.02, { at: [0, 0.8, 0.28], color: 0xd8f0f8, mat: "glass", bevel: 0 }); p.box(w, 0.04, 0.6, { at: [0, 1.16, 0], color: 0xd8f0f8, mat: "glass", bevel: 0 });
  p.mirror((s) => { for (const z of [-0.27, 0.27]) p.box(0.03, 0.74, 0.03, { at: [s * (w / 2 - 0.015), 0.81, z], color: PAL.gold, mat: "metal", bevel: 0.006 }); });
  const n = Math.round(w / 0.5);
  for (let i = 0; i < n; i += 1) p.group({ at: [-w / 2 + (i + 0.5) * (w / n), 0.48, -0.02], scale: 0.8 + (i % 3) * 0.12 }, () => {
    p.block(0.2, 0.1, 0.2, { color: 0x20131a, mat: "gloss", bevel: 0.01 });
    if (i % 3 === 1) { p.sphere(0.13, { at: [0, 0.28, 0], scale: [1.45, 0.9, 0.9], color: 0x7a3a1c, mat: "satin", seg: 14 }); p.box(0.14, 0.012, 0.02, { at: [0, 0.395, 0.02], color: 0xffffff, bevel: 0 }); p.cyl(0.05, 0.07, 0.07, { at: [0, 0.13, 0], color: PAL.gold, mat: "metal", seg: 12 }); } else {
      p.lathe([[0.001, 0], [0.07, 0], [0.02, 0.06], [0.02, 0.14], [0.12, 0.26], [0.15, 0.44], [0.13, 0.44], [0.001, 0.3]], { at: [0, 0.1, 0], color: i % 2 ? PAL.gold : PAL.chrome, mat: "metal", seg: 18 }); p.mirror((s) => p.torus(0.07, 0.014, { at: [s * 0.15, 0.42, 0], color: i % 2 ? PAL.gold : PAL.chrome, mat: "metal", seg: 16 }));
    }
  });
  p.halo({ at: [0, 0.8, 0.3], color: 0x9ad8ff, size: w * 0.8, alpha: 0.2 });
}, { solid: [2.4, 0.7] });

// ─── Bars, tables and the piano ────────────────────────────────────────────

/** Island bar for one server standing in the middle; stools all the way round. */
define("cocktailRing", (p, { stools = 8, c = PAL.wine }) => {
  const R = 1.5;
  p.group({}, () => {
    p.lathe([[R - 0.34, 0], [R, 0], [R + 0.04, 0.05], [R - 0.02, 0.1], [R - 0.02, 0.84], [R + 0.06, 0.9], [R - 0.34, 0.9], [R - 0.34, 0]], { color: PAL.walnut, mat: "gloss", seg: 56 });
    p.lathe([[R - 0.42, 0.9], [R + 0.18, 0.9], [R + 0.2, 0.93], [R + 0.18, 0.965], [R - 0.42, 0.965], [R - 0.42, 0.9]], { color: 0x15101a, mat: "lacquer", seg: 56 });
    p.torus(R + 0.03, 0.018, { at: [0, 0.85, 0], rot: [Math.PI / 2, 0, 0], color: 0xffa64a, mat: "glow", boost: 2, seg: 64 });
    p.torus(R + 0.14, 0.026, { at: [0, 0.18, 0], rot: [Math.PI / 2, 0, 0], color: PAL.gold, mat: "metal", seg: 56 });
    p.radial(18, R - 0.005, (i) => p.box(0.34, 0.6, 0.03, { at: [0, 0.45, 0], color: i % 2 ? 0x7a2036 : 0x1f6a70, mat: "satin", bevel: 0.01 }));
    p.radial(18, R + 0.012, () => p.box(0.04, 0.72, 0.04, { at: [0, 0.46, 0], color: PAL.gold, mat: "metal", bevel: 0.01 }), { start: Math.PI / 18 });
  });
  // Four slim posts carry a halo of light, high enough to see under.
  p.radial(4, R - 0.24, () => p.post(0.026, 1.45, { at: [0, 0.96, 0], color: PAL.gold, mat: "metal", seg: 10 }), { start: Math.PI / 4 });
  p.torus(R - 0.24, 0.05, { at: [0, 2.42, 0], rot: [Math.PI / 2, 0, 0], color: PAL.goldDeep, mat: "metal", seg: 56 }); p.torus(R - 0.24, 0.024, { at: [0, 2.37, 0], rot: [Math.PI / 2, 0, 0], color: 0xffc27a, mat: "glow", boost: 2.1, seg: 56 });
  const tones = [0xff7a9a, 0xffb65a, 0x7ad8c8, 0xf6ecd6];
  p.radial(14, R - 0.16, (i) => {
    if (i % 2) { p.post(0.005, 0.09, { at: [0, 0.965, 0], color: 0xffffff, mat: "gloss", seg: 6 }); p.cyl(0.055, 0.006, 0.075, { at: [0, 1.09, 0], color: tones[i % 4], mat: "gloss", seg: 14 }); } else p.cyl(0.036, 0.032, 0.13, { at: [0, 1.03, 0], color: tones[(i / 2) % 4], mat: "gloss", seg: 10 });
  }, { start: 0.1 });
  for (let i = 0; i < 9; i += 1) { const a = Math.PI * (0.72 + i * 0.07); const color = [0xd8792a, 0x3f8a58, 0xf0e2c0, 0x8a2a3a, 0x3a6fb0][i % 5]; const at = [Math.sin(a) * (R - 0.32), 1.1, Math.cos(a) * (R - 0.32)]; p.cyl(0.042, 0.045, 0.26, { at, color, mat: "gloss", seg: 10 }); p.cyl(0.014, 0.02, 0.12, { at: [at[0], 1.28, at[2]], color, mat: "gloss", seg: 8 }); }
  for (let i = 0; i < stools; i += 1) { const a = ((i + 0.5) / stools) * Math.PI * 2; p.group({ at: [Math.sin(a) * (R + 0.6), 0, Math.cos(a) * (R + 0.6)] }, () => { p.cyl(0.2, 0.22, 0.025, { at: [0, 0.013, 0], color: PAL.gold, mat: "metal", seg: 16 }); p.post(0.03, 0.58, { color: PAL.gold, mat: "metal", seg: 10 }); p.cyl(0.21, 0.18, 0.1, { at: [0, 0.62, 0], color: c, mat: "satin", seg: 18 }); }); }
  p.light({ at: [0, 3, 0.9], color: 0xffb870, intensity: 7, distance: 6, halo: 3.4, haloAlpha: 0.1 });
}, { solid: [3.4, 3.4] });

function baccaratFelt(ctx, w, h) {
  feltFill(ctx, w, h, "wine");
  ctx.strokeStyle = "#f2d48c"; ctx.lineWidth = 2.5;
  const cx = w / 2; const oval = (rx, ry) => { ctx.beginPath(); ctx.ellipse(cx, h * 0.18, rx, ry, 0, 0.06, Math.PI - 0.06); ctx.stroke(); };
  // The cards lie across the top fifth; every word gets a band of its own below them.
  for (const k of [0.3, 0.47, 0.63, 0.76]) oval(w * (0.12 + k * 0.42), h * k * 0.94);
  letter(ctx, "BACCARAT", cx, h * 0.365, h * 0.125); letter(ctx, "TIE 8 TO 1", cx, h * 0.545, h * 0.08, { color: "#8ae0a8" }); letter(ctx, "BANKER", cx, h * 0.7, h * 0.085, { color: "#ffc0b0" }); letter(ctx, "PLAYER", cx, h * 0.836, h * 0.08, { color: "#b8d4ff" });
  for (let i = 0; i < 7; i += 1) { const a = Math.PI * (0.1 + i * 0.133); letter(ctx, String([1, 2, 3, 5, 6, 7, 8][6 - i]), cx + Math.cos(a) * w * 0.45, h * 0.18 + Math.sin(a) * h * 0.765, h * 0.08, { font: FONT_UI, weight: 700 }); }
}

/** Seven-seat baccarat table, 3.8 × 1.9, high-backed chairs on +Z. */
define("baccaratTable", (p, { chair = 0x3a1020 }) => {
  const Y = 0.84; const W = 3.5; const D = 1.5;
  p.group({ at: [0, 0, -0.72] }, () => {
    p.mirror((s) => p.lathe([[0.001, 0], [0.34, 0], [0.34, 0.06], [0.16, 0.14], [0.13, 0.5], [0.3, 0.76], [0.001, 0.76]], { at: [s * 1.0, 0, 0.55], color: PAL.walnut, mat: "gloss", seg: 24 }));
    p.extrude(kidney(W, D, 0.06), 0.12, { at: [0, Y - 0.08, 0], rot: [Math.PI / 2, 0, 0], color: PAL.walnut, mat: "gloss", bevel: 0.02 });
    p.extrude(kidney(W, D, 0.1), 0.02, { at: [0, Y + 0.004, 0], rot: [Math.PI / 2, 0, 0], color: 0x641628, mat: "fabric" });
    const rail = kidney(W, D, 0.02).map(([x, z]) => [x, Y + 0.012, z]);
    p.tube(rail, 0.085, { color: 0x1c1016, mat: "satin", steps: 70, seg: 10 }); p.tube(rail.map(([x, y, z]) => [x * 0.955, y + 0.03, z * 0.945]), 0.014, { color: PAL.gold, mat: "metal", steps: 70, seg: 6 });
    p.picture(W - 0.32, D - 0.26, { key: "baccarat", at: [0, Y + 0.018, D / 2 - 0.05], rot: [-Math.PI / 2, 0, 0], res: 768, lit: true, transparent: true, finish: { roughness: 0.92 }, draw: (ctx, w, h) => { ctx.save(); ctx.beginPath(); ctx.ellipse(w / 2, 0, w * 0.5, h, 0, 0, 7); ctx.clip(); baccaratFelt(ctx, w, h); ctx.restore(); } });
    chipTray(p, Y + 0.02, 0.1, 1.0);
    p.box(0.24, 0.14, 0.34, { at: [-0.86, Y + 0.09, 0.2], rot: [0, 0.4, 0], color: 0x181420, mat: "lacquer", bevel: 0.02 });
    for (const s of [1, -1]) { card(p, s * 0.2 - 0.05, Y + 0.024, 0.34, 0, 0); card(p, s * 0.2 + 0.05, Y + 0.026, 0.34, 0, 1); }
    for (let i = 0; i < 7; i += 1) {
      const a = ((i - 3) / 3) * 1.16; const x = Math.sin(a) * 1.8; const z = 0.28 + Math.cos(a) * 1.5;
      if (i % 2 === 0) for (let k = 0; k < 3; k += 1) chipStack(p, x * 0.74 + k * 0.08, Y + 0.018, z * 0.66 + 0.02, 5 + ((i + k * 3) % 6), CHIP_TONES[(i + k) % 6]);
      p.group({ at: [x * 1.02, 0, z + 0.1], rot: [0, a + Math.PI, 0] }, () => {
        p.mirror((s) => { for (const q of [-0.18, 0.18]) p.cyl(0.026, 0.018, 0.42, { at: [s * 0.18, 0.21, q], color: PAL.goldDeep, mat: "metal", seg: 8 }); });
        p.box(0.46, 0.13, 0.46, { at: [0, 0.47, 0], color: chair, mat: "satin", bevel: 0.05 }); p.box(0.46, 0.66, 0.1, { at: [0, 0.82, -0.21], rot: [-0.1, 0, 0], color: chair, mat: "satin", bevel: 0.045 });
        p.torus(0.11, 0.014, { at: [0, 0.98, -0.3], color: PAL.gold, mat: "metal", seg: 18 });
      });
    }
  });
  p.light({ at: [0, 3.2, 0.5], color: 0xffd9a0, intensity: 8, distance: 6.5, halo: 0 });
}, { solid: [3.7, 1.7] });

/** Concert grand with the lid up and a bench. */
define("grandPiano", (p) => {
  const shape = [[-0.72, 0.62], [0.72, 0.62], [0.72, -0.1], [0.66, -0.5], [0.46, -0.78], [0.2, -0.98], [0, -1.3], [-0.3, -1.46], [-0.6, -1.36], [-0.72, -1.1]];
  const flat = (o) => o.map(([x, z]) => [x, z]);
  p.mirror((s) => p.cyl(0.07, 0.045, 0.6, { at: [s * 0.58, 0.3, 0.42], color: 0x0f0c12, mat: "lacquer", seg: 12 })); p.cyl(0.07, 0.045, 0.6, { at: [-0.3, 0.3, -1.1], color: 0x0f0c12, mat: "lacquer", seg: 12 });
  p.extrude(flat(shape), 0.26, { at: [0, 0.74, 0], rot: [Math.PI / 2, 0, 0], color: 0x121016, mat: "lacquer", bevel: 0.025 });
  p.extrude(flat(shape.map(([x, z]) => [x * 0.9, z * 0.93 - 0.05])), 0.02, { at: [0, 0.895, 0], rot: [Math.PI / 2, 0, 0], color: PAL.gold, mat: "brushed" });
  for (let i = 0; i < 9; i += 1) p.box(0.008, 0.006, 1.3 - i * 0.09, { at: [-0.55 + i * 0.13, 0.915, -0.42 + i * 0.045], rot: [0, 0.05, 0], color: 0xf6e2b0, mat: "metal", bevel: 0 });
  p.box(1.5, 0.05, 0.34, { at: [0, 0.72, 0.76], color: 0x121016, mat: "lacquer", bevel: 0.02 }); p.box(1.3, 0.04, 0.2, { at: [0, 0.76, 0.76], color: 0xfaf6ea, mat: "gloss", bevel: 0.006 });
  for (let i = 0; i < 25; i += 1) if (i % 7 !== 2 && i % 7 !== 6) p.box(0.026, 0.03, 0.12, { at: [-0.62 + i * 0.052, 0.79, 0.72], color: 0x0c0a10, mat: "gloss", bevel: 0 });
  p.box(0.6, 0.3, 0.02, { at: [0, 1.06, 0.5], rot: [-0.25, 0, 0], color: 0x121016, mat: "lacquer", bevel: 0.008 }); p.box(0.36, 0.24, 0.01, { at: [0, 1.07, 0.52], rot: [-0.25, 0, 0], color: 0xfbf4e0, bevel: 0 });
  p.group({ at: [-0.72, 0.9, 0], rot: [0, 0, 0.72] }, () => p.extrude(flat(shape.slice(2).concat([[-0.72, 0.3], [0.7, 0.3]]).map(([x, z]) => [x + 0.72, z])), 0.03, { rot: [Math.PI / 2, 0, 0], color: 0x121016, mat: "lacquer", bevel: 0.01 }));
  p.cyl(0.014, 0.014, 0.8, { at: [0.36, 1.26, -0.3], rot: [0, 0, 0.28], color: PAL.gold, mat: "metal", seg: 8 });
  p.block(0.8, 0.1, 0.34, { at: [0, 0.4, 1.3], color: 0x5a1426, mat: "satin", bevel: 0.04 }); p.mirror((s) => { for (const z of [1.18, 1.42]) p.post(0.022, 0.42, { at: [s * 0.34, 0, z], color: 0x121016, mat: "lacquer", seg: 8 }); });
  p.group({ at: [0.56, 0.9, 0.36] }, () => { p.cyl(0.06, 0.07, 0.03, { at: [0, 0.015, 0], color: PAL.gold, mat: "metal", seg: 14 }); p.post(0.022, 0.2, { color: 0xfaf0dc, seg: 8 }); p.sphere(0.03, { at: [0, 0.25, 0], scale: [0.7, 1.5, 0.7], color: 0xffc26a, mat: "glow", boost: 2.2, seg: 8 }); p.halo({ at: [0, 0.26, 0], color: 0xffb050, size: 0.9, alpha: 0.4, flicker: 0.1 }); });
}, { solid: [1.7, 2.6] });

// ─── Foundation Room ───────────────────────────────────────────────────────

const SKY_W = 1800; const SKY_H = 330;
/** The Strip from the 63rd floor, one long picture shared by all the windows, on clear canvas: by daylight, or (`lit`) only its lamps. */
function paintStrip(ctx, lit) {
  const n = (i, k) => ((Math.sin(i * 127.1 + k * 311.7) * 43758.5) % 1 + 1) % 1;
  // Whatever stands in front hides the lamps behind it.
  const body = (fill, path) => { ctx.globalCompositeOperation = lit ? "destination-out" : "source-over"; ctx.fillStyle = lit ? "#000" : fill; ctx.beginPath(); path(); ctx.fill(); ctx.globalCompositeOperation = "source-over"; };
  if (!lit) for (const [y, tall, fill] of [[186, 20, "rgba(160,142,166,0.55)"], [206, 14, "rgba(150,122,120,0.85)"]]) { ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(0, SKY_H); for (let x = 0; x <= SKY_W; x += 30) ctx.lineTo(x, y + Math.sin(x * 0.011 + y) * tall + n(x, 4) * 12); ctx.lineTo(SKY_W, SKY_H); ctx.fill(); }
  const tower = (x, w, h, stone, lamps, k) => {
    body(stone, () => ctx.rect(x, 282 - h, w, h));
    if (!lit) { const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, "rgba(255,246,228,0.24)"); g.addColorStop(1, "rgba(24,22,56,0.42)"); ctx.fillStyle = g; ctx.fillRect(x, 282 - h, w, h); }
    ctx.fillStyle = lit ? lamps : "#3a4660"; for (let r = 0; r < h / 6 - 1; r += 1) for (let c = 0; c < w / 5 - 1; c += 1) if (!lit || n(r + k * 7, c + k) > 0.42) { ctx.globalAlpha = lit ? 0.45 + n(c, r + k) * 0.55 : 0.6; ctx.fillRect(x + 3 + c * 5, 285 - h + r * 6, 2.6, 2.6); } ctx.globalAlpha = 1;
    ctx.fillStyle = lit ? lamps : "#ece2d0"; ctx.fillRect(x, 281 - h, w, 2);
  };
  for (let i = 0; i < 46; i += 1) tower(i * 40 + n(i, 5) * 14, 22 + n(i, 6) * 20, 26 + n(i, 7) * 48, ["#b8a08c", "#a69ea6", "#c4ae92"][i % 3], ["#ffd08a", "#ffb0a0", "#a0d8ff"][i % 3], i);
  [[40, 74, 150, "#c8963c", "#ffd98a"], [330, 58, 120, "#7494b0", "#9ae0ff"], [402, 66, 138, "#7494b0", "#9ae0ff"], [560, 96, 112, "#c09a6a", "#ffcf7a"], [900, 84, 146, "#cf9c44", "#ffc05a"], [992, 84, 128, "#cf9c44", "#ffc05a"], [1290, 62, 160, "#9c8cb0", "#e0a0ff"], [1480, 110, 118, "#b4746c", "#ffb08a"], [1690, 76, 142, "#6ea69c", "#a0f0e0"]].forEach(([x, w, h, b, l], i) => tower(x, w, h, b, l, i + 60));
  // Black pyramid and its beam, castle, wheel, needle, a glowing globe.
  if (lit) { const beam = ctx.createLinearGradient(0, 180, 0, 0); beam.addColorStop(0, "rgba(255,250,220,0.95)"); beam.addColorStop(1, "rgba(255,250,220,0)"); ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(207, 178); ctx.lineTo(196, 0); ctx.lineTo(228, 0); ctx.lineTo(217, 178); ctx.fill(); }
  body("#24222e", () => { ctx.moveTo(212, 172); ctx.lineTo(300, 284); ctx.lineTo(124, 284); ctx.closePath(); }); if (!lit) body("#4a4a5c", () => { ctx.moveTo(212, 172); ctx.lineTo(186, 284); ctx.lineTo(124, 284); });
  ctx.beginPath(); ctx.moveTo(212, 172); ctx.lineTo(300, 284); ctx.lineTo(124, 284); ctx.closePath(); ctx.strokeStyle = lit ? "#ffd98a" : "#5c5a6c"; ctx.lineWidth = 1.5; ctx.stroke(); for (let r = 0; r < 8; r += 1) { ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.moveTo(212 - r * 11, 172 + r * 14); ctx.lineTo(212 + r * 11, 172 + r * 14); ctx.stroke(); } ctx.globalAlpha = 1;
  ["#d84a4a", "#f0ead8", "#3a6ad0", "#f0ead8", "#d8a03a"].forEach((c, i) => { const x = 672 + i * 24; ctx.globalAlpha = lit ? 0.75 : 1; ctx.fillStyle = "#e8dcd0"; ctx.fillRect(x, 206 - (i % 2) * 14, 17, 80); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x - 3, 206 - (i % 2) * 14); ctx.lineTo(x + 8.5, 176 - (i % 2) * 14); ctx.lineTo(x + 20, 206 - (i % 2) * 14); ctx.fill(); ctx.globalAlpha = 1; });
  ctx.strokeStyle = lit ? "#ff7ad0" : "#eceaf0"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(1160, 196, 68, 0, 7); ctx.stroke(); ctx.lineWidth = 1; for (let i = 0; i < 16; i += 1) { const a = (i / 16) * 6.283; ctx.beginPath(); ctx.moveTo(1160, 196); ctx.lineTo(1160 + Math.cos(a) * 68, 196 + Math.sin(a) * 68); ctx.stroke(); ctx.fillStyle = lit ? "#ffe0f4" : "#dfe6ee"; ctx.beginPath(); ctx.arc(1160 + Math.cos(a) * 68, 196 + Math.sin(a) * 68, 4, 0, 7); ctx.fill(); }
  ctx.fillStyle = lit ? "rgba(232,208,192,0.5)" : "#dcd0c4"; ctx.beginPath(); ctx.moveTo(1420, 284); ctx.lineTo(1430, 92); ctx.lineTo(1436, 92); ctx.lineTo(1446, 284); ctx.fill(); ctx.fillStyle = lit ? "#ff8a5a" : "#b85a44"; ctx.beginPath(); ctx.ellipse(1433, 88, 20, 9, 0, 0, 7); ctx.fill(); ctx.fillRect(1431, 48, 4, 40);
  const g = ctx.createRadialGradient(1632, 226, 6, 1645, 238, 52); (lit ? ["#fff0b0", "#ff9a4a", "#7a2a8a"] : ["#ffe6a8", "#f0a050", "#8a4a8a"]).forEach((c, i) => g.addColorStop(i / 2, c)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(1645, 240, 48, Math.PI, 0); ctx.fill();
  // The boulevard itself.
  body("#7c7672", () => ctx.rect(0, 280, SKY_W, 60));
  for (let i = 0; i < 620; i += 1) { const y = 284 + n(i, 11) * 44; ctx.fillStyle = (lit ? ["#ffd98a", "#ff6a5a", "#fff4dc", "#ff9ad0", "#8ad8ff"] : ["#5a7a4a", "#e8e4dc", "#a83a34", "#4a6a44", "#2a2a30"])[i % 5]; ctx.globalAlpha = 0.35 + n(i, 12) * 0.6; ctx.fillRect(n(i, 13) * SKY_W, y, 2 + (y - 284) * 0.09, 1.8); } ctx.globalAlpha = 1;
}

/** One bay (`i` of `n`) of the skyline glazing, with a pointed gothic head. */
define("skylineBay", (p, { i = 0, n = 4, w = 3.5, h = 3.3 }) => {
  p.grounding = 0.1;
  const pane = [0, 0.35 + (h - 0.35) / 2, 0.02];
  p.sky(w, h - 0.35, { at: [0, pane[1], 0.015], horizon: 0.35 + (h - 0.35) * 0.3, far: 6, eye: ((n - 1) / 2 - i) * w });
  p.view(w, h - 0.35, { key: `strip-${i}-${n}`, at: pane, res: 512, draw: (lit) => (ctx, cw, ch) => { ctx.save(); const k = ch / SKY_H; ctx.scale(k, k); ctx.translate(-(i / n) * (SKY_W - cw / k / 1), 0); paintStrip(ctx, lit); ctx.restore(); } });
  p.block(w, 0.36, 0.34, { at: [0, 0, 0.12], color: 0x2c1712, mat: "gloss", bevel: 0.03 }); p.box(w, 0.05, 0.42, { at: [0, 0.38, 0.14], color: PAL.goldDeep, mat: "metal", bevel: 0.015 });
  p.mirror((s) => p.block(0.13, h, 0.22, { at: [s * (w / 2), 0, 0.08], color: 0x2c1712, grad: 0x4a2818, mat: "gloss", bevel: 0.03 }));
  const bays = 2; const bw = w / bays;
  for (let b = 0; b < bays; b += 1) {
    const x = -w / 2 + bw * (b + 0.5); const r = bw / 2;
    if (b) p.block(0.07, h, 0.12, { at: [x - r, 0, 0.07], color: 0x3a1e14, mat: "gloss", bevel: 0.02 });
    p.mirror((s) => p.tube([[x + s * (r - 0.05), h - 1.1, 0.07], [x + s * r * 0.82, h - 0.66, 0.07], [x + s * r * 0.42, h - 0.28, 0.07], [x, h - 0.1, 0.07]], 0.036, { color: PAL.goldDeep, mat: "metal", steps: 16, seg: 7 }));
    p.torus(0.2, 0.022, { at: [x, h - 0.58, 0.07], color: PAL.goldDeep, mat: "metal", seg: 24 }); for (let k = 0; k < 4; k += 1) p.torus(0.075, 0.012, { at: [x + Math.cos(k * 1.571) * 0.095, h - 0.58 + Math.sin(k * 1.571) * 0.095, 0.07], color: PAL.goldDeep, mat: "metal", seg: 14 });
    p.box(bw, 0.035, 0.05, { at: [x, 1.35, 0.06], color: 0x3a1e14, mat: "gloss", bevel: 0.01 });
  }
  p.box(w + 0.1, 0.16, 0.3, { at: [0, h, 0.1], color: PAL.goldDeep, mat: "metal", bevel: 0.04 });
  p.halo({ at: [0, 0.8, 0.5], color: 0xff8a5a, size: 3, alpha: 0.1, night: true });
});

/** Seated Buddha, 2.9 high, gilded teak against a carved aureole. */
define("carvedBuddha", (p, { c = 0xc98a3a }) => {
  const m = { color: c, mat: "brushed" }; const dark = { color: 0x8a5420, mat: "brushed" };
  p.block(2.3, 0.3, 1.5, { color: 0x2a1510, mat: "gloss", bevel: 0.05 }); p.block(2.0, 0.26, 1.26, { at: [0, 0.3, 0], color: 0x4a2418, mat: "gloss", bevel: 0.04 }); p.box(2.1, 0.05, 1.36, { at: [0, 0.57, 0], color: PAL.gold, mat: "metal", bevel: 0.015 });
  for (let i = 0; i < 9; i += 1) p.torus(0.075, 0.015, { at: [-0.84 + i * 0.21, 0.43, 0.64], color: PAL.gold, mat: "metal", seg: 14, tubeSeg: 5 });
  p.group({ at: [0, 0.6, -0.05], scale: [1, 1, 0.8] }, () => {
    for (let r = 0; r < 2; r += 1) p.radial(16, 0.78 - r * 0.1, () => p.sphere(0.16, { at: [0, 0.1 + r * 0.12, 0], rot: [0.5 - r * 0.6, 0, 0], scale: [0.9, 1.2, 0.4], ...(r ? m : dark), seg: 7 }), { start: r * 0.196 });
    p.cyl(0.74, 0.7, 0.16, { at: [0, 0.2, 0], ...dark, seg: 36 });
  });
  p.group({ at: [0, 0.86, 0] }, () => {
    p.mirror((s) => {
      p.capsule(0.16, 0.5, { at: [s * 0.36, 0.17, 0.12], rot: [0, s * 0.5, Math.PI / 2], ...m }); p.sphere(0.2, { at: [s * 0.62, 0.18, 0.02], scale: [1, 0.85, 1], ...m, seg: 14 });
      p.capsule(0.105, 0.36, { at: [s * 0.38, 0.78, 0.02], rot: [0.12, 0, s * 0.24], ...m }); p.capsule(0.085, 0.34, { at: [s * 0.3, 0.46, 0.22], rot: [1.05, s * 0.75, 0], ...m });
      p.sphere(0.13, { at: [s * 0.27, 1.02, 0], ...m, seg: 12 });
      p.capsule(0.034, 0.16, { at: [s * 0.225, 1.38, 0.0], ...m, seg: 8 });
      p.sphere(0.055, { at: [s * 0.085, 1.44, 0.17], scale: [1.2, 0.32, 0.5], ...dark, seg: 8 });
    });
    p.sphere(0.12, { at: [0, 0.4, 0.33], scale: [1.5, 0.5, 0.9], ...m, seg: 12 });
    p.lathe([[0.001, 0.1], [0.36, 0.12], [0.3, 0.4], [0.27, 0.62], [0.33, 0.92], [0.22, 1.08], [0.11, 1.14], [0.1, 1.24], [0.001, 1.24]], { scale: [1, 1, 0.76], ...m, seg: 24 });
    // Robe over the left shoulder.
    for (let i = 0; i < 6; i += 1) p.tube([[0.28 - i * 0.03, 1.06 - i * 0.05, 0.08], [0.06 - i * 0.05, 0.8 - i * 0.05, 0.26], [-0.2 - i * 0.012, 0.44 - i * 0.03, 0.22]], 0.018, { ...dark, steps: 10, seg: 6 });
    p.sphere(0.215, { at: [0, 1.44, 0.01], scale: [0.95, 1.12, 0.98], ...m, seg: 20 });
    p.capsule(0.022, 0.07, { at: [0, 1.4, 0.215], ...m, seg: 8 }); p.box(0.09, 0.018, 0.03, { at: [0, 1.32, 0.195], color: 0x7a3a1c, mat: "satin", bevel: 0.006 }); p.sphere(0.017, { at: [0, 1.52, 0.205], color: 0xff5a3a, mat: "glow", boost: 1.4, seg: 8 });
    for (let r = 0; r < 5; r += 1) { const k = 14 - r * 2; const rr = 0.215 - r * r * 0.009; for (let i = 0; i < k; i += 1) { const a = (i / k) * Math.PI * 2 + r * 0.2; if (r < 2 && Math.cos(a) > 0.5) continue; p.sphere(0.034, { at: [Math.sin(a) * rr, 1.52 + r * 0.042, Math.cos(a) * rr - 0.01], color: 0x3a2418, mat: "brushed", seg: 6 }); } }
    p.sphere(0.09, { at: [0, 1.74, -0.01], color: 0x3a2418, mat: "brushed", seg: 12 }); p.sphere(0.03, { at: [0, 1.85, -0.01], color: PAL.goldLight, mat: "metal", seg: 8 });
    // Aureole: pierced ring with flames.
    p.torus(0.52, 0.035, { at: [0, 1.4, -0.26], color: PAL.gold, mat: "metal", seg: 44 }); p.torus(0.4, 0.016, { at: [0, 1.4, -0.26], color: PAL.gold, mat: "metal", seg: 40 }); p.cyl(0.5, 0.5, 0.02, { at: [0, 1.4, -0.29], rot: [Math.PI / 2, 0, 0], color: 0x5a2418, mat: "gloss", seg: 40 });
    for (let i = 0; i < 26; i += 1) { const a = (i / 26) * Math.PI * 2; p.cone(0.04, 0.17, { at: [Math.cos(a) * 0.6, 1.4 + Math.sin(a) * 0.6, -0.26], rot: [0, 0, a - Math.PI / 2], color: PAL.gold, mat: "metal", seg: 6 }); p.sphere(0.018, { at: [Math.cos(a) * 0.455, 1.4 + Math.sin(a) * 0.455, -0.255], color: 0xffc26a, mat: "glow", boost: 1.5, seg: 6 }); }
  });
  for (let i = 0; i < 9; i += 1) { const x = -0.96 + i * 0.24; const h = 0.1 + (i * 5 % 4) * 0.045; p.cyl(0.045, 0.045, h, { at: [x, 0.3 + h / 2, 0.7], color: 0xf6e4c0, mat: "satin", seg: 10 }); p.sphere(0.022, { at: [x, 0.33 + h, 0.7], scale: [0.8, 1.7, 0.8], color: 0xffc060, mat: "glow", boost: 2.2, seg: 7 }); p.halo({ at: [x, 0.35 + h, 0.72], color: 0xffa040, size: 0.55, alpha: 0.4, flicker: 0.15 }); }
  p.light({ at: [0, 3.3, 1.7], color: 0xffb868, intensity: 11, distance: 7, halo: 0 }); p.halo({ at: [0, 2.2, 0], color: 0xff9a40, size: 4, alpha: 0.2 });
}, { solid: [2.4, 1.6] });

/** Stone hearth under a pointed arch, with a live fire and a carved overmantel. */
define("gothicHearth", (p, { w = 3.4, h = 3.3 }) => {
  const stone = 0x6a5648; const pale = 0x8c7560;
  p.block(w, h, 0.4, { at: [0, 0, 0], color: 0x3a2a26, grad: 0x51392e, mat: "satin", bevel: 0.03 });
  p.block(w + 0.3, 0.14, 1.2, { at: [0, 0, 0.45], color: 0x2a2226, mat: "gloss", bevel: 0.03 });
  p.mirror((s) => {
    p.block(0.52, 1.5, 0.5, { at: [s * 1.2, 0.12, 0.24], color: stone, mat: "satin", bevel: 0.04 }); p.block(0.62, 0.12, 0.6, { at: [s * 1.2, 0.12, 0.26], color: pale, bevel: 0.03 }); p.block(0.62, 0.14, 0.6, { at: [s * 1.2, 1.5, 0.26], color: pale, bevel: 0.04 });
    p.mirror((k) => p.cyl(0.05, 0.05, 1.2, { at: [s * 1.2 + k * 0.17, 0.86, 0.5], color: pale, mat: "satin", seg: 12 }));
  });
  p.box(w + 0.1, 0.16, 0.74, { at: [0, 1.72, 0.26], color: 0x3a1e14, mat: "gloss", bevel: 0.04 }); p.box(w + 0.12, 0.03, 0.03, { at: [0, 1.65, 0.62], color: PAL.gold, mat: "metal", bevel: 0.008 });
  // Firebox with a pointed opening.
  p.box(1.9, 1.42, 0.04, { at: [0, 0.84, 0.22], color: 0x140c0e, grad: 0x2a1410, mat: "matte", bevel: 0 });
  p.mirror((s) => { p.extrude([[0.96, 1.5], [0.96, 0.72], [0.82, 1.02], [0.5, 1.32], [0, 1.5]].map(([x, y]) => [s * x, y]), 0.22, { at: [0, 0.12, 0.34], color: stone, mat: "satin" }); p.tube([[0.95, 0.2, 0.47], [0.95, 0.84, 0.47], [0.8, 1.14, 0.47], [0.48, 1.44, 0.47], [0, 1.61, 0.47]].map(([x, y, z]) => [s * x, y, z]), 0.03, { color: PAL.goldDeep, mat: "metal", steps: 24, seg: 7 }); });
  for (let i = 0; i < 4; i += 1) p.cyl(0.075, 0.085, 1.0, { at: [(i % 2 - 0.5) * 0.14, 0.24 + Math.floor(i / 2) * 0.13, 0.42 + (i % 2) * 0.12], rot: [0, (i % 2 - 0.5) * 0.5, Math.PI / 2], color: 0x3a2016, mat: "matte", seg: 10 });
  for (let i = 0; i < 9; i += 1) p.sphere(0.06, { at: [-0.44 + i * 0.11, 0.2, 0.56 + (i % 2) * 0.05], color: i % 2 ? 0xff5a1a : 0xffa03a, mat: "glow", boost: 1.3, seg: 7 });
  p.move({ at: [0, 0.34, 0.46] }, (m) => { for (let i = 0; i < 9; i += 1) { const t = Math.abs(i - 4) / 4; m.lathe([[0.001, 0], [0.09, 0.05], [0.1, 0.16], [0.05, 0.4], [0.001, 0.62]], { at: [-0.4 + i * 0.1, 0, (i % 3 - 1) * 0.07], scale: [1, 1.15 - t * 0.6 + (i % 2) * 0.15, 0.8], rot: [0, 0, (i % 3 - 1) * 0.12], color: 0xff5a14, grad: 0xffc24a, mat: "glow", boost: 1.5, seg: 9 }); } }, (o, t) => { o.scale.set(1 + Math.sin(t * 7) * 0.04, 1 + Math.sin(t * 11) * 0.1 + Math.sin(t * 5.3) * 0.08, 1); o.rotation.z = Math.sin(t * 3.7) * 0.03; });
  p.mirror((s) => { p.lathe([[0.001, 0], [0.07, 0], [0.03, 0.06], [0.03, 0.3], [0.06, 0.34], [0.001, 0.42]], { at: [s * 0.58, 0.14, 0.72], color: PAL.gold, mat: "metal", seg: 12 }); });
  // Overmantel: arched mirror between lancets, candles along the shelf.
  p.extrude([[-0.72, 0], [0.72, 0], [0.72, 0.55], [0.5, 0.95], [0, 1.3], [-0.5, 0.95], [-0.72, 0.55]], 0.08, { at: [0, 1.86, 0.24], color: PAL.goldDeep, mat: "metal", bevel: 0.03 }); p.extrude([[-0.58, 0.1], [0.58, 0.1], [0.58, 0.52], [0.4, 0.86], [0, 1.12], [-0.4, 0.86], [-0.58, 0.52]], 0.04, { at: [0, 1.86, 0.32], color: 0x3a2440, grad: 0xc07a5a, mat: "metal" });
  p.mirror((s) => { p.torus(0.2, 0.03, { at: [s * 1.24, 2.6, 0.22], color: PAL.goldDeep, mat: "metal", seg: 24 }); for (let k = 0; k < 4; k += 1) p.torus(0.08, 0.016, { at: [s * 1.24 + Math.cos(k * 1.571) * 0.1, 2.6 + Math.sin(k * 1.571) * 0.1, 0.22], color: PAL.goldDeep, mat: "metal", seg: 14 }); });
  for (let i = 0; i < 6; i += 1) { const x = (i < 3 ? -1 : 1) * (0.9 + (i % 3) * 0.24); const hh = 0.16 + (i % 3) * 0.07; p.cyl(0.05, 0.05, hh, { at: [x, 1.8 + hh / 2, 0.4], color: 0xf6e4c0, seg: 10 }); p.sphere(0.024, { at: [x, 1.84 + hh, 0.4], scale: [0.8, 1.7, 0.8], color: 0xffc060, mat: "glow", boost: 2.2, seg: 7 }); p.halo({ at: [x, 1.85 + hh, 0.42], color: 0xffa040, size: 0.6, alpha: 0.4, flicker: 0.12 }); }
  p.light({ at: [0, 0.9, 1.7], color: 0xff7a2a, intensity: 8, distance: 6.5, halo: 0 }); p.halo({ at: [0, 0.6, 0.8], color: 0xff6a20, size: 3.2, alpha: 0.32, flicker: 0.1 });
}, { solid: [3.6, 1.4] });

/** Deep-buttoned chesterfield with rolled arms; `w` 1.2 for a chair. */
define("tuftedSofa", (p, { w = 2.6, c = 0x5a1428 }) => {
  const m = { color: c, mat: "satin" }; const d = 0.95;
  p.mirror((s) => { for (const z of [-0.34, 0.38]) p.sphere(0.06, { at: [s * (w / 2 - 0.12), 0.06, z], color: PAL.goldDeep, mat: "metal", seg: 10 }); });
  p.box(w, 0.24, d, { at: [0, 0.23, 0], ...m, bevel: 0.06 }); p.box(w - 0.04, 0.03, 0.03, { at: [0, 0.13, d / 2 - 0.01], color: PAL.gold, mat: "metal", bevel: 0.008 });
  const seats = Math.max(1, Math.round((w - 0.4) / 0.75)); const sw = (w - 0.42) / seats;
  for (let i = 0; i < seats; i += 1) p.box(sw - 0.02, 0.16, 0.66, { at: [-(w - 0.42) / 2 + sw * (i + 0.5), 0.41, 0.1], ...m, bevel: 0.07, seg: 3 });
  p.box(w - 0.1, 0.5, 0.2, { at: [0, 0.56, -0.34], ...m, bevel: 0.07, seg: 3 }); p.capsule(0.13, w - 0.26, { at: [0, 0.82, -0.36], rot: [0, 0, Math.PI / 2], ...m, seg: 14 });
  p.mirror((s) => { p.box(0.2, 0.42, d - 0.06, { at: [s * (w / 2 - 0.1), 0.5, 0], ...m, bevel: 0.06 }); p.capsule(0.13, d - 0.24, { at: [s * (w / 2 - 0.1), 0.74, 0], rot: [Math.PI / 2, 0, 0], ...m, seg: 14 }); p.cyl(0.09, 0.09, 0.02, { at: [s * (w / 2 - 0.1), 0.74, d / 2 + 0.005], rot: [Math.PI / 2, 0, 0], color: PAL.gold, mat: "metal", seg: 16 }); });
  const cols = Math.round((w - 0.4) / 0.2);
  for (let r = 0; r < 3; r += 1) for (let i = 0; i < cols; i += 1) p.sphere(0.017, { at: [-(w - 0.5) / 2 + ((i + (r % 2) * 0.5) / cols) * (w - 0.4), 0.54 + r * 0.11, -0.232 - (r === 2 ? 0.01 : 0)], color: PAL.goldDeep, mat: "metal", seg: 6 });
  p.mirror((s) => p.box(0.34, 0.3, 0.12, { at: [s * (w / 2 - 0.42), 0.62, -0.16], rot: [-0.3, 0, s * 0.2], color: s > 0 ? 0xc8873a : 0x1f6a70, mat: "fabric", bevel: 0.05, seg: 3 }));
}, { solid: [2.6, 1] });

/** Low carved table: brass tray, candles, something in a short glass. */
define("carvedLowTable", (p, { w = 1.3, d = 0.8, c = 0x3a1e14 }) => {
  p.mirror((s) => { for (const z of [-1, 1]) p.lathe([[0.001, 0], [0.05, 0], [0.07, 0.1], [0.04, 0.2], [0.08, 0.34], [0.001, 0.34]], { at: [s * (w / 2 - 0.1), 0, z * (d / 2 - 0.1)], color: c, mat: "gloss", seg: 12 }); });
  p.box(w - 0.12, 0.1, d - 0.12, { at: [0, 0.32, 0], color: c, mat: "gloss", bevel: 0.02 }); p.box(w, 0.06, d, { at: [0, 0.4, 0], color: c, grad: 0x5a3020, mat: "lacquer", bevel: 0.025 });
  for (let i = 0; i < Math.round(w / 0.16); i += 1) p.torus(0.05, 0.01, { at: [-w / 2 + 0.12 + i * 0.16, 0.32, d / 2 - 0.05], color: PAL.goldDeep, mat: "metal", seg: 12 });
  p.cyl(0.24, 0.22, 0.025, { at: [-w * 0.12, 0.445, 0], color: PAL.gold, mat: "metal", seg: 28 });
  for (const [x, z, h] of [[-0.05, 0.05, 0.16], [0.07, -0.04, 0.1], [-0.02, -0.1, 0.22]]) { p.cyl(0.04, 0.04, h, { at: [-w * 0.12 + x, 0.46 + h / 2, z], color: 0xf6e4c0, seg: 10 }); p.sphere(0.02, { at: [-w * 0.12 + x, 0.49 + h, z], scale: [0.8, 1.7, 0.8], color: 0xffc060, mat: "glow", boost: 2.2, seg: 7 }); }
  p.cyl(0.045, 0.04, 0.09, { at: [w * 0.28, 0.475, 0.12], color: 0xd8852a, mat: "gloss", seg: 14 }); p.cyl(0.045, 0.04, 0.09, { at: [w * 0.34, 0.475, -0.14], color: 0xd8852a, mat: "gloss", seg: 14 });
  p.halo({ at: [-w * 0.12, 0.72, 0.05], color: 0xffa040, size: 1.3, alpha: 0.42, flicker: 0.1 });
}, { solid: [1.3, 0.8] });

/** Pierced teak screen with lancet tops, `n` panels folded a little. */
define("carvedScreen", (p, { n = 3, h = 1.9 }) => {
  for (let k = 0; k < n; k += 1) p.group({ at: [(k - (n - 1) / 2) * 0.86, 0, (k % 2) * 0.12], rot: [0, k % 2 ? 0.28 : -0.28, 0] }, () => {
    p.mirror((s) => p.block(0.07, h - 0.3, 0.07, { at: [s * 0.41, 0, 0], color: 0x4a2618, mat: "gloss", bevel: 0.015 }));
    for (const y of [0.1, 0.62, h - 0.36]) p.box(0.8, 0.07, 0.06, { at: [0, y, 0], color: 0x4a2618, mat: "gloss", bevel: 0.015 });
    p.box(0.76, 0.46, 0.03, { at: [0, 0.36, 0], color: 0x6a1a2a, mat: "satin", bevel: 0.008 }); p.torus(0.13, 0.018, { at: [0, 0.36, 0.02], color: PAL.gold, mat: "metal", seg: 20 });
    p.mirror((s) => p.tube([[s * 0.41, h - 0.33, 0], [s * 0.3, h - 0.12, 0], [0, h, 0]], 0.036, { color: 0x4a2618, mat: "gloss", seg: 7 })); p.sphere(0.05, { at: [0, h + 0.04, 0], color: PAL.gold, mat: "metal", seg: 10 });
    const rows = 4; const cell = (h - 1.02) / rows;
    for (let r = 0; r < rows; r += 1) for (let q = 0; q < 3; q += 1) p.torus(0.105, 0.017, { at: [(q - 1) * 0.255, 0.66 + cell * (r + 0.5), 0], rot: [0, 0, Math.PI / 4], scale: [1, 1, 1], color: 0x7a4426, mat: "gloss", seg: 4, tubeSeg: 5 });
    for (let q = 0; q < 2; q += 1) p.box(0.025, h - 1.0, 0.03, { at: [(q - 0.5) * 0.255, (h + 0.28) / 2, 0], color: 0x7a4426, mat: "gloss", bevel: 0 });
  });
}, { solid: [2.5, 0.5] });

/** Standing iron candelabrum. */
define("candelabrum", (p, { h = 1.5 }) => {
  p.lathe([[0.001, 0], [0.2, 0], [0.16, 0.05], [0.04, 0.1], [0.03, 0.4], [0.06, 0.46], [0.025, 0.52], [0.025, h - 0.3], [0.06, h - 0.25], [0.001, h - 0.2]], { color: 0x3a2a24, mat: "brushed", seg: 14 });
  const cup = (x, y, z) => { p.cyl(0.055, 0.03, 0.05, { at: [x, y, z], color: PAL.goldDeep, mat: "metal", seg: 12 }); p.post(0.024, 0.17, { at: [x, y + 0.02, z], color: 0xf6e4c0, seg: 8 }); p.sphere(0.024, { at: [x, y + 0.23, z], scale: [0.8, 1.7, 0.8], color: 0xffc060, mat: "glow", boost: 2.2, seg: 7 }); };
  cup(0, h - 0.18, 0);
  for (let i = 0; i < 6; i += 1) { const a = (i / 6) * Math.PI * 2; const x = Math.sin(a) * 0.27; const z = Math.cos(a) * 0.27; p.tube([[0, h - 0.42, 0], [x * 0.7, h - 0.5, z * 0.7], [x, h - 0.32, z]], 0.014, { color: 0x3a2a24, mat: "brushed" }); cup(x, h - 0.3, z); }
  p.halo({ at: [0, h, 0], color: 0xffa040, size: 1.9, alpha: 0.42, flicker: 0.1 });
}, { solid: [0.5, 0.5] });

/** Pierced brass lantern on a chain; place it with `y` near the north wall. */
define("moorLantern", (p, { c = 0xff8a3a, drop = 1.1 }) => {
  p.grounding = 0; p.shadow = false;
  p.post(0.012, drop, { at: [0, 0.34, 0], color: PAL.goldDeep, mat: "metal", seg: 6 });
  p.sphere(0.2, { scale: [1, 1.25, 1], color: c, mat: "glow", boost: 1.15, seg: 16 });
  p.radial(8, 0, () => p.torus(0.215, 0.014, { scale: [1, 1.25, 1], arc: Math.PI, rot: [0, 0, -Math.PI / 2], color: PAL.gold, mat: "metal", seg: 16, tubeSeg: 5 })); for (const y of [-0.13, 0.13]) p.torus(0.19, 0.014, { at: [0, y, 0], rot: [Math.PI / 2, 0, 0], color: PAL.gold, mat: "metal", seg: 22 });
  p.cone(0.13, 0.16, { at: [0, 0.3, 0], color: PAL.gold, mat: "metal", seg: 12 }); p.cone(0.05, 0.14, { at: [0, -0.32, 0], rot: [Math.PI, 0, 0], color: PAL.gold, mat: "metal", seg: 10 });
  p.halo({ at: [0, 0, 0], color: c, size: 2, alpha: 0.35 });
});

/** Members' lectern: ledger, brass lamp, carved front. */
define("memberStand", (p) => {
  p.block(1.0, 0.1, 0.62, { color: 0x2a1510, mat: "gloss", bevel: 0.03 }); p.block(0.86, 0.9, 0.46, { at: [0, 0.08, 0], color: 0x4a2618, mat: "gloss", bevel: 0.04 });
  p.mirror((s) => { p.cyl(0.05, 0.05, 0.84, { at: [s * 0.4, 0.52, 0.23], color: PAL.goldDeep, mat: "metal", seg: 12 }); p.tube([[s * 0.32, 0.3, 0.245], [s * 0.3, 0.62, 0.245], [0, 0.9, 0.245]], 0.02, { color: PAL.gold, mat: "metal", seg: 6 }); });
  p.torus(0.14, 0.018, { at: [0, 0.55, 0.245], color: PAL.gold, mat: "metal", seg: 24 }); p.cyl(0.12, 0.12, 0.02, { at: [0, 0.55, 0.235], rot: [Math.PI / 2, 0, 0], color: 0x7a1a2e, mat: "gloss", seg: 24 });
  p.box(1.02, 0.07, 0.62, { at: [0, 1.03, 0], rot: [-0.14, 0, 0], color: 0x2a1510, mat: "lacquer", bevel: 0.02 });
  p.box(0.42, 0.04, 0.3, { at: [-0.12, 1.09, 0], rot: [-0.14, 0, 0], color: 0xf4e8cc, bevel: 0.01 }); p.box(0.01, 0.05, 0.3, { at: [-0.12, 1.1, 0], rot: [-0.14, 0, 0], color: 0xb3263e, bevel: 0 });
  p.post(0.016, 0.34, { at: [0.36, 1.06, -0.05], color: PAL.gold, mat: "metal", seg: 8 }); p.cyl(0.05, 0.12, 0.12, { at: [0.36, 1.42, -0.02], color: 0xffc27a, mat: "glow", boost: 1.4, seg: 16 }); p.halo({ at: [0.36, 1.38, 0.05], color: 0xffb060, size: 1.2, alpha: 0.4 });
}, { solid: [1.1, 0.7] });

// ─── Back of house ─────────────────────────────────────────────────────────

/** Punch clock with a rack of time cards; hangs on a wall. */
define("timeClock", (p) => {
  p.box(1.5, 1.2, 0.05, { at: [0, 1.6, 0.03], color: 0x2f5a5e, mat: "satin", bevel: 0.015 });
  p.box(0.44, 0.66, 0.2, { at: [-0.46, 1.6, 0.13], color: 0x8a929a, mat: "brushed", bevel: 0.03 }); p.cyl(0.17, 0.17, 0.03, { at: [-0.46, 1.74, 0.235], rot: [Math.PI / 2, 0, 0], color: 0xf4eedc, seg: 26 }); p.torus(0.17, 0.018, { at: [-0.46, 1.74, 0.245], color: 0x2a2a30, mat: "gloss", seg: 26 });
  p.box(0.012, 0.12, 0.01, { at: [-0.46, 1.79, 0.255], color: 0x14121c, bevel: 0 }); p.box(0.08, 0.012, 0.01, { at: [-0.43, 1.74, 0.255], color: 0x14121c, bevel: 0 }); p.box(0.26, 0.07, 0.02, { at: [-0.46, 1.42, 0.235], color: 0x15131a, bevel: 0.006 }); p.sphere(0.022, { at: [-0.3, 1.36, 0.24], color: 0x5af08a, mat: "glow", boost: 1.8, seg: 8 });
  for (let r = 0; r < 4; r += 1) for (let i = 0; i < 6; i += 1) { p.box(0.105, 0.17, 0.012, { at: [0.02 + i * 0.122, 1.24 + r * 0.25, 0.08], rot: [-0.12, 0, 0], color: [0xf6eac8, 0xf6d8c8, 0xd8ecd8][(i * 3 + r) % 3], bevel: 0 }); p.box(0.12, 0.06, 0.04, { at: [0.02 + i * 0.122, 1.18 + r * 0.25, 0.09], color: 0x6a7278, mat: "brushed", bevel: 0.006 }); }
  p.halo({ at: [-0.46, 1.74, 0.4], color: 0xe8f4ff, size: 0.9, alpha: 0.18 });
}, { solid: [1.5, 0.4] });

/** Bank of `n` steel lockers with stickers, vents and one door ajar. */
define("staffLockers", (p, { n = 5, c = 0x3a7a80 }) => {
  p.block(n * 0.5, 0.12, 0.5, { color: 0x2a2a30, mat: "satin", bevel: 0.01 });
  for (let i = 0; i < n; i += 1) p.group({ at: [(i - (n - 1) / 2) * 0.5, 0.12, 0] }, () => {
    const tone = i % 3 === 1 ? 0xc8783a : c; p.block(0.49, 1.86, 0.48, { color: 0x23484c, mat: "satin", bevel: 0.012 });
    const ajar = i === n - 2;
    p.group({ at: ajar ? [-0.22, 0, 0.25] : [0, 0, 0.25], rot: [0, ajar ? -0.9 : 0, 0] }, () => p.group({ at: [ajar ? 0.22 : 0, 0, 0] }, () => {
      p.block(0.45, 1.78, 0.025, { at: [0, 0.04, 0], color: tone, mat: "satin", bevel: 0.008 });
      for (let k = 0; k < 4; k += 1) { p.box(0.24, 0.018, 0.012, { at: [0, 1.52 + k * 0.05, 0.016], color: 0x14242a, bevel: 0 }); p.box(0.24, 0.018, 0.012, { at: [0, 0.2 + k * 0.05, 0.016], color: 0x14242a, bevel: 0 }); }
      p.box(0.04, 0.16, 0.035, { at: [0.16, 0.95, 0.025], color: PAL.chrome, mat: "metal", bevel: 0.01 }); p.box(0.13, 0.06, 0.008, { at: [0, 1.36, 0.016], color: 0xf4eedc, bevel: 0 });
      if (i % 2 === 0) p.box(0.12, 0.12, 0.006, { at: [-0.08, 1.12, 0.016], rot: [0, 0, 0.2], color: [0xf25c8a, 0xffd24a, 0x7ad8c8][i % 3], bevel: 0 });
    }));
    if (ajar) { p.box(0.4, 1.7, 0.02, { at: [0, 0.93, 0.235], color: 0x101a1e, bevel: 0 }); p.box(0.24, 0.6, 0.05, { at: [0, 1.05, 0.25], color: 0xb3263e, mat: "fabric", bevel: 0.02 }); }
  });
  p.cyl(0.17, 0.15, 0.24, { at: [-n * 0.25 + 0.4, 2.1, 0], color: 0xe2ac4a, mat: "satin", seg: 18 }); p.box(0.44, 0.22, 0.34, { at: [0.3, 2.09, 0], color: 0xb08a5a, mat: "matte", bevel: 0.012 });
}, { solid: [2.5, 0.6] });

/** The machine that owes everyone money. */
define("vendingMachine", (p) => {
  p.block(1.06, 2.02, 0.72, { color: 0xb3263e, grad: 0x8a1c34, mat: "gloss", bevel: 0.05 }); p.block(1.0, 0.1, 0.66, { color: 0x15131a, mat: "satin", bevel: 0.01 });
  p.box(0.7, 1.3, 0.02, { at: [-0.12, 1.16, 0.355], color: 0x120e18, mat: "gloss", bevel: 0.006 });
  p.picture(0.66, 1.26, { key: "vending", at: [-0.12, 1.16, 0.37], res: 256, boost: 1.1, draw: (ctx, w, h) => {
    wash(ctx, w, h, ["#dff4ff", "#a8d0e8"]);
    for (let r = 0; r < 5; r += 1) { const y = h * (0.17 + r * 0.19); for (let i = 0; i < 5; i += 1) { if ((r * 5 + i) % 7 === 4) continue; const x = w * (0.05 + i * 0.185); ctx.fillStyle = ["#d8344a", "#f0a830", "#2f9a5a", "#7a4ce0", "#1f8a9a", "#e06a9a"][(r * 2 + i) % 6]; ctx.beginPath(); ctx.roundRect(x, y - h * 0.125, w * 0.14, h * 0.12, 5); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,0.8)"; ctx.fillRect(x + w * 0.02, y - h * 0.09, w * 0.1, h * 0.03); } ctx.fillStyle = "#5a6a78"; ctx.fillRect(0, y, w, h * 0.02); letter(ctx, "A1  A2  A3  A4  A5".replaceAll("A", "ABCDE"[r]), w / 2, y + h * 0.032, h * 0.02, { font: FONT_UI, weight: 700, color: "#2a3a48" }); }
  } });
  p.box(0.2, 0.3, 0.02, { at: [0.38, 1.3, 0.36], color: 0x15131a, mat: "gloss", bevel: 0.008 }); for (let i = 0; i < 9; i += 1) p.box(0.04, 0.04, 0.012, { at: [0.33 + (i % 3) * 0.052, 1.36 - Math.floor(i / 3) * 0.055, 0.372], color: 0xe8e8ee, bevel: 0 }); p.box(0.17, 0.05, 0.01, { at: [0.38, 1.42, 0.372], color: 0xff5a3a, mat: "glow", boost: 1.5, bevel: 0 });
  p.box(0.1, 0.16, 0.03, { at: [0.38, 1.0, 0.36], color: PAL.steel, mat: "brushed", bevel: 0.01 }); p.box(0.66, 0.2, 0.03, { at: [-0.12, 0.34, 0.36], color: 0x15131a, mat: "gloss", bevel: 0.01 });
  p.box(0.34, 0.2, 0.006, { at: [0.0, 1.62, 0.384], rot: [0, 0, -0.08], color: 0xfff2a0, bevel: 0 }); p.picture(0.32, 0.18, { key: "owes-me", at: [0, 1.62, 0.389], rot: [0, 0, -0.08], res: 128, lit: true, draw: (ctx, w, h) => { ctx.fillStyle = "#fff2a0"; ctx.fillRect(0, 0, w, h); letter(ctx, "OWES JOE $4.25", w / 2, h * 0.5, h * 0.27, { font: FONT_UI, weight: 800, color: "#7a1a1a", max: w * 0.92 }); } });
  p.light({ at: [0, 1.5, 1.3], color: 0xcfeaff, intensity: 3.5, distance: 4, halo: 2.2, haloAlpha: 0.16 });
}, { solid: [1.1, 0.8] });

/** Yellow wringer bucket, mop and a wet-floor sign. */
define("mopBucket", (p) => {
  p.lathe([[0.001, 0.08], [0.2, 0.08], [0.26, 0.42], [0.28, 0.44], [0.24, 0.44], [0.2, 0.3], [0.001, 0.3]], { scale: [1.2, 1, 0.9], color: 0xf0b428, mat: "gloss", seg: 20 }); p.cyl(0.22, 0.22, 0.01, { at: [0, 0.32, 0], scale: [1.2, 1, 0.9], color: 0x8ab0b8, mat: "lacquer", seg: 18 });
  p.block(0.3, 0.16, 0.24, { at: [0.12, 0.42, 0], color: 0xd89a1a, mat: "gloss", bevel: 0.03 }); for (const [x, z] of [[-0.2, -0.14], [0.2, -0.14], [-0.2, 0.14], [0.2, 0.14]]) p.sphere(0.05, { at: [x, 0.05, z], color: 0x2a2a30, mat: "satin", seg: 8 });
  p.cyl(0.018, 0.018, 1.3, { at: [-0.12, 0.98, -0.06], rot: [-0.08, 0, 0.12], color: 0xb08a5a, mat: "satin", seg: 8 }); for (let i = 0; i < 9; i += 1) p.capsule(0.022, 0.16, { at: [-0.06 + Math.cos(i) * 0.07, 0.4, Math.sin(i) * 0.06], rot: [Math.sin(i) * 0.4, 0, Math.cos(i) * 0.4], color: 0xe8e4d8, mat: "fabric", seg: 6 });
  p.group({ at: [0.72, 0, 0.1], rot: [0, -0.3, 0] }, () => { for (const s of [1, -1]) p.extrude([[-0.16, 0], [0.16, 0], [0.1, 0.62], [-0.1, 0.62]], 0.02, { at: [0, 0, s * 0.1], rot: [-s * 0.17, 0, 0], color: 0xf6c62a, mat: "gloss", bevel: 0.006 }); p.extrude([[-0.08, 0], [0.08, 0], [0, 0.15]], 0.01, { at: [0, 0.26, 0.085], rot: [-0.17, 0, 0], color: 0x14121c }); });
}, { solid: [0.8, 0.6] });

/** Canvas laundry cart heaped with towels (`fold` stacks them instead). */
define("linenCart", (p, { c = 0x2f6f9a, fold = false }) => {
  for (const [x, z] of [[-0.5, -0.3], [0.5, -0.3], [-0.5, 0.3], [0.5, 0.3]]) p.cyl(0.07, 0.07, 0.05, { at: [x, 0.07, z], rot: [Math.PI / 2, 0, 0], color: 0x2a2a30, seg: 12 });
  p.box(1.24, 0.05, 0.8, { at: [0, 0.17, 0], color: PAL.steel, mat: "brushed", bevel: 0.015 });
  if (fold) {
    p.mirror((s) => { for (const z of [-0.34, 0.34]) p.post(0.022, 1.1, { at: [s * 0.56, 0.18, z], color: PAL.chrome, mat: "metal", seg: 8 }); });
    for (let r = 0; r < 3; r += 1) { p.box(1.18, 0.03, 0.74, { at: [0, 0.2 + r * 0.4, 0], color: PAL.chrome, mat: "metal", bevel: 0.008 }); for (let i = 0; i < 3; i += 1) for (let k = 0; k < 4 - (i + r) % 2; k += 1) p.box(0.34, 0.07, 0.56, { at: [-0.38 + i * 0.38, 0.26 + r * 0.4 + k * 0.073, 0], color: [0xf6f2ea, 0x9fd0d0, 0xf4d8c0][(i + r) % 3], mat: "fabric", bevel: 0.03 }); }
  } else {
    p.box(1.16, 0.62, 0.72, { at: [0, 0.52, 0], color: c, mat: "fabric", bevel: 0.05 }); p.tube([[-0.58, 0.84, -0.36], [0.58, 0.84, -0.36], [0.58, 0.84, 0.36], [-0.58, 0.84, 0.36]], 0.032, { closed: true, tension: 0.08, color: PAL.chrome, mat: "metal", steps: 40 });
    for (let i = 0; i < 11; i += 1) p.blobby(0.19, { at: [-0.42 + (i % 4) * 0.28, 0.86 + (i % 3) * 0.06, -0.18 + (i % 3) * 0.18], scale: [1.1, 0.7, 1], color: i % 4 === 1 ? 0xf4d8c0 : 0xf6f2ea, mat: "fabric", rough: 0.5 });
    p.box(0.5, 0.18, 0.012, { at: [0, 0.54, 0.367], color: 0xf4eedc, bevel: 0 }); p.box(0.36, 0.04, 0.012, { at: [0, 0.54, 0.374], color: c, bevel: 0 });
  }
}, { solid: [1.3, 0.8] });

/**
 * Count room: caged counter, shelves of banded cash behind. `w` wide, 3 deep;
 * the clerk stands inside, just behind the counter.
 */
define("countRoom", (p, { w = 6 }) => {
  p.picture(w - 0.2, 2.6, { key: "count-mat", at: [0, 0.022, 0], rot: [-Math.PI / 2, 0, 0], res: 384, lit: true, draw: (ctx, cw, ch) => RUG_ART.mat(ctx, cw, ch, 0x2a4a3c) });
  const cash = (x, y, z, r = 0) => p.group({ at: [x, y, z], rot: [0, r, 0] }, () => { p.box(0.3, 0.11, 0.17, { at: [0, 0.055, 0], color: 0x5f9a62, mat: "matte", bevel: 0 }); p.box(0.07, 0.114, 0.174, { at: [0, 0.055, 0], color: [0xf0e2b0, 0xe8b84a, 0xc84a5a][Math.floor(p.rand() * 3)], bevel: 0 }); });
  // Racks against the wall.
  p.mirror((s) => {
    p.group({ at: [s * (w / 4 + 0.1), 0, -1.12] }, () => {
      const rw = w / 2 - 0.5; p.mirror((k) => { for (const z of [-0.2, 0.2]) p.post(0.026, 2.2, { at: [k * rw / 2, 0, z], color: PAL.steel, mat: "brushed", seg: 8 }); });
      for (let r = 0; r < 4; r += 1) { p.box(rw + 0.06, 0.04, 0.46, { at: [0, 0.3 + r * 0.56, 0], color: PAL.steel, mat: "brushed", bevel: 0.01 }); const n = Math.floor(rw / 0.33); for (let i = 0; i < n; i += 1) for (let k = 0; k < 1 + ((i * 5 + r * 3) % 3); k += 1) for (const z of [0.1, -0.1]) cash(-rw / 2 + 0.2 + i * 0.33, 0.32 + r * 0.56 + k * 0.113, z); }
    });
  });
  // One pallet nobody has signed for.
  p.group({ at: [w / 2 - 0.85, 0, 0.1] }, () => { p.block(1.0, 0.1, 0.8, { color: 0x9a7448, mat: "matte", bevel: 0.01 }); for (let y = 0; y < 5; y += 1) for (let i = 0; i < 3; i += 1) for (let k = 0; k < 4; k += 1) if (y < 4 || i + k < 3) cash(-0.31 + i * 0.31, 0.1 + y * 0.113, -0.28 + k * 0.185); });
  p.group({ at: [0, 0, 1.15] }, () => {
    p.block(w, 0.92, 0.5, { color: 0x3c4a56, mat: "satin", bevel: 0.02 }); p.box(w - 0.1, 0.07, 0.02, { at: [0, 0.7, 0.255], color: 0xf0b428, mat: "satin", bevel: 0 }); p.box(w + 0.06, 0.07, 0.66, { at: [0, 0.95, 0], color: 0x8a929a, mat: "brushed", bevel: 0.02 });
    // Light mesh: enough wire to read as a cage, few enough to see Cal. The rail stops at his shoulder
    // and the middle posts stand either side of him, so nothing yellow crosses his face.
    const x0 = -w / 2; const bars = Math.round(w / 0.26);
    for (let i = 0; i <= bars; i += 1) p.post(0.009, 0.72, { at: [x0 + (i / bars) * w, 0.98, 0.1], color: 0xb8c0c8, mat: "brushed", seg: 5 });
    for (let r = 0; r < 2; r += 1) p.box(w, 0.014, 0.014, { at: [0, 1.2 + r * 0.24, 0.1], color: 0xb8c0c8, mat: "brushed", bevel: 0 });
    for (const x of [x0 + 0.04, -w * 0.32, w * 0.12, w / 2 - 0.04]) p.block(0.09, 0.78, 0.09, { at: [x, 0.96, 0.1], color: 0xf0b428, mat: "satin", bevel: 0.015 }); p.box(w, 0.07, 0.07, { at: [0, 1.72, 0.1], color: 0xf0b428, mat: "satin", bevel: 0.015 });
    p.box(0.44, 0.26, 0.36, { at: [-1.1, 1.11, -0.02], color: 0x23262e, mat: "gloss", bevel: 0.03 }); p.box(0.22, 0.05, 0.01, { at: [-1.1, 1.17, 0.165], color: 0x5af0a0, mat: "glow", boost: 1.5, bevel: 0 }); cash(-1.1, 1.24, -0.02); for (let i = 0; i < 4; i += 1) cash(0.2 + i * 0.34, 0.985, 0.0, 0.1 * (i - 1)); cash(0.35, 1.1, 0, 0.3);
  });
  p.mirror((s) => { for (let i = 0; i < 9; i += 1) p.post(0.009, 1.7, { at: [s * (w / 2 - 0.04), 0, -1.2 + i * 0.28], color: 0xb8c0c8, mat: "brushed", seg: 5 }); for (const y of [0.7, 1.2, 1.72]) p.box(0.05, 0.05, 2.5, { at: [s * (w / 2 - 0.04), y, 0], color: 0xf0b428, mat: "satin", bevel: 0.01 }); });
  p.light({ at: [0, 3.0, 0.9], color: 0xd8ffe0, intensity: 7, distance: 6, halo: 0 });
}, { solid: [6, 3] });

/** Cork board: rota, lost property, and a note about the vending machine. */
define("noticeBoard", (p, { w = 2.4, v = 0 }) => {
  p.box(w + 0.12, 1.22, 0.06, { at: [0, 1.65, 0.03], color: 0x5a3a24, mat: "satin", bevel: 0.02 });
  p.picture(w, 1.1, { key: `notices-${v}-${w}`, at: [0, 1.65, 0.065], res: 512, lit: true, draw: (ctx, cw, ch) => {
    ctx.fillStyle = "#b98a56"; ctx.fillRect(0, 0, cw, ch); for (let i = 0; i < 600; i += 1) { ctx.fillStyle = i % 2 ? "rgba(90,50,20,0.25)" : "rgba(240,200,140,0.25)"; ctx.fillRect(((i * 0.618) % 1) * cw, ((i * 0.377) % 1) * ch, 3, 2); }
    const note = (x, y, nw, nh, turn, bg, lines, ink = "#2a1a18") => { ctx.save(); ctx.translate(x * cw, y * ch); ctx.rotate(turn); ctx.shadowColor = "rgba(0,0,0,0.4)"; ctx.shadowBlur = 6; ctx.fillStyle = bg; ctx.fillRect(-nw * cw / 2, -nh * ch / 2, nw * cw, nh * ch); ctx.shadowBlur = 0; lines.forEach((t, i) => letter(ctx, t, 0, (-nh / 2 + (nh / (lines.length + 0.4)) * (i + 0.75)) * ch, i ? ch * 0.062 : ch * 0.085, { font: FONT_UI, weight: i ? 600 : 800, color: ink, max: nw * cw * 0.9 })); ctx.fillStyle = "#d8203a"; ctx.beginPath(); ctx.arc(0, -nh * ch / 2 + 7, 5, 0, 7); ctx.fill(); ctx.restore(); };
    if (v) { note(0.2, 0.34, 0.3, 0.52, -0.03, "#f6f0e0", ["LOST PROPERTY", "1 shoe (left)", "1 wedding ring", "1 cello"]); note(0.53, 0.3, 0.26, 0.4, 0.04, "#ffe07a", ["POTLUCK FRI", "No crab.", "You know why."]); note(0.82, 0.38, 0.27, 0.56, -0.02, "#cfe8f0", ["SMILE", "Cameras 1–2,140", "are watching"]); note(0.36, 0.78, 0.3, 0.32, 0.03, "#f4c8d0", ["FOR SALE", "Lucky chair"]); note(0.72, 0.82, 0.3, 0.26, -0.04, "#d8f0c8", ["KARAOKE 2AM", "Ask Reggie"]); } else { note(0.24, 0.5, 0.38, 0.84, -0.015, "#f8f4ea", ["THIS WEEK'S ROTA", "Joe: nights", "Tessa: reels", "Cora: floor", "Cal: do not ask", "Sam: everywhere"]); note(0.62, 0.3, 0.28, 0.42, 0.04, "#ffd24a", ["DAYS SINCE", "a jackpot jam", "0"], "#7a1010"); note(0.86, 0.32, 0.22, 0.4, -0.05, "#f4c8d0", ["Machine", "still owes", "me $4.25. J"]); note(0.66, 0.78, 0.34, 0.34, -0.02, "#cfe8d8", ["CHIPS ARE NOT", "a food group"]); note(0.9, 0.78, 0.16, 0.3, 0.05, "#fff", ["Uniforms", "→"]); }
  } });
  p.box(w * 0.5, 0.03, 0.06, { at: [0, 2.36, 0.16], color: 0xeaf6ff, mat: "glow", boost: 1.5, bevel: 0 }); p.halo({ at: [0, 2.2, 0.3], color: 0xdcecff, size: w * 0.9, alpha: 0.14 });
});

/** Freight lift: brushed doors, hazard sill, floor dial. */
define("freightLift", (p) => {
  p.box(3.2, 2.7, 0.16, { at: [0, 1.35, 0.04], color: 0x4a525c, mat: "satin", bevel: 0.03 });
  p.mirror((s) => { p.box(1.22, 2.1, 0.08, { at: [s * 0.62, 1.1, 0.12], color: 0x9aa4ae, grad: 0xc0c8d0, mat: "brushed", bevel: 0.015 }); for (let i = 0; i < 3; i += 1) p.box(1.06, 0.03, 0.02, { at: [s * 0.62, 0.55 + i * 0.55, 0.17], color: 0x6a727c, mat: "brushed", bevel: 0.006 }); p.box(1.1, 0.34, 0.02, { at: [s * 0.62, 0.28, 0.165], color: 0x7a828c, mat: "brushed", bevel: 0.006 }); p.block(0.14, 2.3, 0.2, { at: [s * 1.33, 0, 0.12], color: 0xf0b428, mat: "satin", bevel: 0.02 }); });
  for (let i = 0; i < 9; i += 1) p.mirror((s) => p.box(0.15, 0.09, 0.01, { at: [s * 1.33, 0.2 + i * 0.25, 0.226], rot: [0, 0, 0.6], scale: [0.9, 1, 1], color: 0x1c1a20, bevel: 0 }));
  p.box(3.0, 0.42, 0.14, { at: [0, 2.5, 0.12], color: 0x23262e, mat: "gloss", bevel: 0.02 });
  p.picture(1.9, 0.3, { key: "freight", at: [0, 2.5, 0.195], res: 384, boost: 1.35, transparent: true, draw: (ctx, w, h) => { letter(ctx, "FREIGHT", w * 0.36, h * 0.54, h * 0.78, { font: FONT_UI, weight: 800, color: "#ffd24a", glow: "#ff9a2a", max: w * 0.66 }); letter(ctx, "▲ B2", w * 0.86, h * 0.54, h * 0.72, { font: FONT_UI, weight: 800, color: "#ff6a4a" }); } });
  p.box(0.2, 0.34, 0.04, { at: [1.62, 1.2, 0.1], color: PAL.steel, mat: "brushed", bevel: 0.01 }); for (const y of [1.27, 1.13]) p.sphere(0.035, { at: [1.62, y, 0.12], color: y > 1.2 ? 0x5af08a : 0xffb04a, mat: "glow", boost: 1.6, seg: 10 });
  p.light({ at: [0, 3, 1.4], color: 0xeaf4ff, intensity: 6, distance: 6, halo: 0 });
}, { solid: [3.2, 0.4] });

/** Rolling rail of showroom costumes: sequins, plumes, one tuxedo. */
define("showgirlRail", (p) => {
  p.mirror((s) => { p.post(0.028, 1.75, { at: [s * 0.95, 0.08, 0], color: PAL.chrome, mat: "metal", seg: 10 }); p.box(0.05, 0.05, 0.62, { at: [s * 0.95, 0.1, 0], color: PAL.chrome, mat: "metal", bevel: 0.01 }); for (const z of [-0.28, 0.28]) p.sphere(0.05, { at: [s * 0.95, 0.05, z], color: 0x2a2a30, seg: 8 }); }); p.cyl(0.024, 0.024, 1.96, { at: [0, 1.82, 0], rot: [0, 0, Math.PI / 2], color: PAL.chrome, mat: "metal", seg: 10 });
  const tones = [0xf25c8a, 0x1c1a24, 0xe2ac4a, 0x2fb6b4, 0xb3263e, 0x7a4ce0, 0xf4ead8, 0xff7a3c];
  tones.forEach((c, i) => p.group({ at: [-0.8 + i * 0.23, 0, 0], rot: [0, 0.35, 0] }, () => {
    p.lathe([[0.02, 1.72], [0.07, 1.66], [0.17, 1.58], [0.13, 1.3], [0.12, 1.1], [0.24, 0.55 + (i % 3) * 0.12], [0.001, 0.55 + (i % 3) * 0.12]].reverse(), { scale: [0.42, 1, 1.15], color: c, mat: i % 2 ? "satin" : "metal", seg: 14 });
    if (i % 3 === 0) for (let k = 0; k < 7; k += 1) p.group({ at: [0, 1.78, 0], rot: [(k - 3) * 0.3, 0, 0] }, () => p.sphere(0.05, { at: [0, 0.22, 0], scale: [0.5, 3.4, 1], color: k % 2 ? c : 0xfff0f4, mat: "fabric", seg: 8 }));
  }));
}, { solid: [2.1, 0.7] });

/** Crates, boxes of cards and drums of chips on a pallet. */
define("stockPallet", (p, { v = 0 }) => {
  for (let i = 0; i < 5; i += 1) p.box(1.3, 0.04, 0.2, { at: [0, 0.12, -0.44 + i * 0.22], color: 0xa9824e, mat: "matte", bevel: 0.006 }); for (const x of [-0.55, 0, 0.55]) p.box(0.1, 0.1, 1.05, { at: [x, 0.05, 0], color: 0x8a6638, mat: "matte", bevel: 0.006 });
  const carton = (x, y, z, w, h, d, r, c, text) => p.group({ at: [x, y, z], rot: [0, r, 0] }, () => { p.block(w, h, d, { color: c, mat: "matte", bevel: 0.015 }); p.box(0.07, 0.01, d + 0.004, { at: [0, h, 0], color: 0xe6cf9a, mat: "satin", bevel: 0 }); p.box(0.07, h * 0.4, 0.006, { at: [0, h * 0.8, d / 2], color: 0xe6cf9a, mat: "satin", bevel: 0 }); p.picture(w * 0.7, h * 0.36, { key: `carton-${text}`, at: [0, h * 0.34, d / 2 + 0.006], res: 128, lit: true, transparent: true, draw: (ctx, cw, ch) => letter(ctx, text, cw / 2, ch / 2, ch * 0.62, { font: FONT_UI, weight: 800, color: "#4a2414", max: cw * 0.96 }) }); });
  if (v) { p.mirror((s) => { p.cyl(0.3, 0.3, 0.78, { at: [s * 0.32, 0.53, -0.12], color: s > 0 ? 0x2f6f9a : 0xb3263e, mat: "gloss", seg: 24 }); for (const y of [0.28, 0.78]) p.torus(0.305, 0.02, { at: [s * 0.32, y, -0.12], rot: [Math.PI / 2, 0, 0], color: 0x2a2a30, mat: "satin", seg: 24 }); p.cyl(0.26, 0.26, 0.02, { at: [s * 0.32, 0.93, -0.12], color: PAL.steel, mat: "brushed", seg: 22 }); }); for (let i = 0; i < 16; i += 1) p.cyl(0.05, 0.05, 0.016, { at: [0.32 + Math.cos(i * 2.4) * 0.16, 0.95 + (i % 4) * 0.016, -0.12 + Math.sin(i * 2.4) * 0.16], rot: [0.15 * (i % 3 - 1), 0, 0], color: CHIP_TONES[i % 6], seg: 12 }); carton(0, 0.14, 0.36, 0.7, 0.3, 0.32, 0.08, 0xc09a62, "SPARE LUCK"); } else { carton(-0.3, 0.14, 0, 0.62, 0.5, 0.86, 0, 0xc09a62, "CARDS"); carton(0.34, 0.14, 0.06, 0.58, 0.42, 0.78, 0.06, 0xb48c54, "DICE"); carton(-0.18, 0.64, 0.04, 0.6, 0.38, 0.6, -0.14, 0xc8a46a, "TINY UMBRELLAS"); }
}, { solid: [1.3, 1.1] });

/** Break table: cards, mugs, somebody's lunch. */
define("breakTable", (p) => {
  p.cyl(0.62, 0.62, 0.05, { at: [0, 0.72, 0], color: 0xe8dcc4, mat: "gloss", seg: 36 }); p.torus(0.62, 0.026, { at: [0, 0.72, 0], rot: [Math.PI / 2, 0, 0], color: PAL.chrome, mat: "metal", seg: 36 }); p.post(0.05, 0.7, { color: PAL.steel, mat: "brushed" }); p.cyl(0.3, 0.34, 0.04, { at: [0, 0.02, 0], color: PAL.steel, mat: "brushed" });
  for (const [x, z, c] of [[-0.3, 0.1, 0xb3263e], [0.28, -0.22, 0x2f8a9a]]) { p.cyl(0.055, 0.05, 0.11, { at: [x, 0.8, z], color: c, mat: "gloss", seg: 14 }); p.torus(0.035, 0.012, { at: [x + 0.065, 0.8, z], color: c, mat: "gloss", seg: 12 }); }
  for (let i = 0; i < 5; i += 1) card(p, -0.02 + i * 0.06, 0.75 + i * 0.001, 0.26 + (i % 2) * 0.02, (i - 2) * 0.2, i % 2); p.box(0.3, 0.09, 0.2, { at: [0.12, 0.79, -0.02], rot: [0, 0.4, 0], color: 0xf0a83a, mat: "gloss", bevel: 0.02 }); p.sphere(0.055, { at: [-0.12, 0.8, -0.2], color: 0xd2342c, mat: "gloss", seg: 12 });
  p.radial(4, 0.98, (i) => p.group({ rot: [0, Math.PI + (i % 2 ? 0.3 : -0.2), 0] }, () => { p.box(0.42, 0.05, 0.4, { at: [0, 0.45, 0], color: [0xd8622a, 0x2f8a9a, 0xe2ac4a, 0x8a3a5a][i], mat: "satin", bevel: 0.02 }); p.box(0.42, 0.3, 0.04, { at: [0, 0.74, -0.2], rot: [-0.1, 0, 0], color: [0xd8622a, 0x2f8a9a, 0xe2ac4a, 0x8a3a5a][i], mat: "satin", bevel: 0.02 }); p.mirror((s) => { for (const z of [-0.16, 0.16]) p.post(0.014, 0.43, { at: [s * 0.18, 0, z], color: PAL.chrome, mat: "metal", seg: 6 }); p.post(0.014, 0.3, { at: [s * 0.18, 0.45, -0.18], color: PAL.chrome, mat: "metal", seg: 6 }); }); }), { start: 0.6 });
}, { solid: [1.3, 1.3] });

/** Overhead services along a wall: pipes, duct, valve. `len` runs along X. */
define("serviceRun", (p, { len = 6 }) => {
  p.grounding = 0;
  p.box(len, 0.36, 0.36, { at: [0, 2.6, 0.24], color: 0xa8b0b8, mat: "brushed", bevel: 0.03 }); for (let i = 0; i <= Math.round(len); i += 1) p.box(0.05, 0.42, 0.42, { at: [-len / 2 + (i / Math.round(len)) * len, 2.6, 0.24], color: 0x7a828c, mat: "brushed", bevel: 0.01 });
  [[2.25, 0x2f8a9a, 0.055], [2.08, 0xd2622a, 0.045], [1.95, 0xb8c0c8, 0.03]].forEach(([y, c, r]) => { p.cyl(r, r, len, { at: [0, y, 0.12], rot: [0, 0, Math.PI / 2], color: c, mat: "gloss", seg: 12 }); for (let i = 0; i < len / 2; i += 1) p.cyl(r * 1.35, r * 1.35, 0.08, { at: [-len / 2 + 0.7 + i * 2, y, 0.12], rot: [0, 0, Math.PI / 2], color: 0x5a626c, mat: "brushed", seg: 12 }); });
  p.cyl(0.045, 0.045, 1.95, { at: [len / 2 - 0.4, 1.02, 0.12], color: 0xd2622a, mat: "gloss", seg: 12 }); p.torus(0.13, 0.022, { at: [len / 2 - 0.4, 1.2, 0.24], color: 0xd2342c, mat: "gloss", seg: 20 }); for (const r of [0, Math.PI / 2]) p.box(0.25, 0.02, 0.02, { at: [len / 2 - 0.4, 1.2, 0.24], rot: [0, 0, r], color: 0xd2342c, mat: "gloss", bevel: 0 });
});

// ─── Set pieces: one large idea per room, and what gathers round it ────────

/** Silk lantern: lit body between gilt caps, tassel below. `[x, y, z]` is its middle. */
function silkLantern(p, at, { r = 0.2, h = 0.32, c = 0xff6a3a, cord = 0 } = {}) {
  p.group({ at }, () => {
    p.lathe([[r * 0.5, -h / 2], [r * 0.9, -h * 0.3], [r, 0], [r * 0.9, h * 0.3], [r * 0.5, h / 2]], { color: c, mat: "glow", boost: 1.0, seg: 14 });
    for (const k of [1, -1]) p.cyl(r * 0.52, r * 0.52, 0.035, { at: [0, (k * h) / 2, 0], color: PAL.gold, mat: "metal", seg: 12 });
    p.radial(7, r * 0.99, () => p.box(0.009, h * 0.62, 0.009, { color: PAL.goldDeep, mat: "metal", bevel: 0 }));
    p.cyl(0.012, 0.03, h * 0.6, { at: [0, -h * 0.85, 0], color: PAL.crimson, mat: "satin", seg: 7 });
    if (cord) p.post(0.006, cord, { at: [0, h / 2, 0], color: PAL.goldDeep, mat: "metal", seg: 4 });
  });
}

/**
 * Open lotus of gilded ribs with lanterns hung through it, big enough to roof a
 * table pit and thin enough to see past. `a` × `b` half-extents, `y` the lowest lantern.
 */
define("csLotusCanopy", (p, { a = 5, b = 3.4, y = 3.5, tones = [0xff6a3a, 0xffa84a, 0xe8406a] }) => {
  p.grounding = 0; p.shadow = false;
  const petal = (turn, len, rise, wide, r) => p.group({ at: [0, y + 1.1, 0], rot: [0, turn, 0] }, () => {
    p.mirror((s) => p.tube([[0, 0, 0.3], [s * wide, rise * 0.35, len * 0.5], [s * wide * 0.7, rise * 0.8, len * 0.8], [0, rise, len]], r, { color: PAL.gold, mat: "metal", steps: 14, seg: 5 }));
    p.tube([[0, 0, 0.3], [0, rise * 0.2, len * 0.55], [0, rise, len]], r * 0.7, { color: PAL.goldLight, mat: "metal", steps: 10, seg: 4 });
    p.sphere(0.05, { at: [0, rise, len], color: 0xffe0a0, mat: "glow", boost: 1.7, seg: 8 });
  });
  for (let i = 0; i < 8; i += 1) petal((i / 8) * 6.2832, 2.1, 0.75, 0.5, 0.022);
  for (let i = 0; i < 8; i += 1) petal(((i + 0.5) / 8) * 6.2832, 1.35, 1.0, 0.36, 0.02);
  p.lathe([[0.001, -0.3], [0.2, -0.22], [0.34, 0], [0.26, 0.2], [0.08, 0.34], [0.001, 0.36]], { at: [0, y + 1.15, 0], color: 0xffd08a, mat: "glow", boost: 1.1, seg: 20 });
  p.halo({ at: [0, y + 1.15, 0], color: 0xffb05a, size: 3, alpha: 0.3 });
  const n = 22;
  for (let i = 0; i < n; i += 1) {
    const u = (i / n) * 6.2832; const k = i % 2 ? 1 : 0.62; const lift = y + ((i * 5) % 7) * 0.1; const big = i % 3 === 0;
    const at = [Math.sin(u) * a * k, lift, Math.cos(u) * b * k];
    silkLantern(p, at, { r: big ? 0.27 : 0.19, h: big ? 0.42 : 0.3, c: tones[i % tones.length], cord: 1.9 });
    if (i % 2) p.halo({ at, color: tones[i % tones.length], size: 1.1, alpha: 0.24 });
  }
});

/**
 * A lantern dragon swimming laps overhead, outside whatever hangs in the middle: a
 * lit head, `n` silk drums that slide into one another and a tail, each a beat behind.
 */
define("csLanternDragon", (p, { a = 6.4, b = 4.3, y = 4.7, n = 17, lap = 58, c = 0xff4a2c, c2 = 0xffb03a }) => {
  p.grounding = 0; p.shadow = false;
  const fly = (lag) => (o, t) => {
    const u = t * (6.2832 / lap) - lag * 0.072; const w = u * 6;
    o.position.set(Math.sin(u) * (a + Math.sin(w * 0.5) * 0.35), y + Math.sin(w) * 0.26, Math.cos(u) * (b + Math.sin(w * 0.5) * 0.35));
    o.rotation.set(-Math.cos(w) * 0.27, Math.atan2(Math.cos(u) * a, -Math.sin(u) * b), 0, "YXZ");
  };
  const gold = { color: PAL.gold, mat: "gloss" }; const ivory = { color: 0xfff4e0, mat: "gloss" };
  p.move({}, (m) => m.group({ scale: 1.5 }, () => {
    // Mane first: two ruffs of flame, swept back from the neck.
    for (const [q, out, len, tone] of [[13, 0.2, 0.44, c2], [11, 0.14, 0.34, 0xfff0c8]]) for (let i = 0; i < q; i += 1) m.group({ rot: [0, 0, (i / q) * 6.2832] }, () => m.cone(0.06, len, { at: [0, out + 0.1, -0.16], rot: [-0.95, 0, 0], color: tone, mat: "glow", boost: 0.85, seg: 5 }));
    m.sphere(0.23, { scale: [1, 0.88, 1.15], color: c, mat: "glow", boost: 0.9, seg: 16 });
    // Long square muzzle over a dropped jaw, teeth and all.
    m.box(0.27, 0.15, 0.4, { at: [0, 0.01, 0.34], rot: [0.08, 0, 0], ...gold, bevel: 0.06 }); m.sphere(0.09, { at: [0, 0.09, 0.53], scale: [1.5, 0.85, 0.9], color: c, mat: "gloss", seg: 12 });
    m.box(0.22, 0.06, 0.36, { at: [0, -0.2, 0.29], rot: [0.42, 0, 0], ...gold, bevel: 0.025 }); m.box(0.1, 0.025, 0.32, { at: [0, -0.145, 0.36], rot: [0.3, 0, 0], color: 0xd8203a, mat: "gloss", bevel: 0.01 });
    m.mirror((s) => {
      m.sphere(0.024, { at: [s * 0.055, 0.12, 0.6], color: 0x2a0a08, seg: 6 });
      for (let i = 0; i < 4; i += 1) { m.cone(0.02, i ? 0.06 : 0.11, { at: [s * 0.115, i ? -0.09 : -0.11, 0.5 - i * 0.09], rot: [Math.PI, 0, 0], ...ivory, seg: 5 }); if (i < 3) m.cone(0.016, 0.05, { at: [s * 0.085, -0.2 + i * 0.035, 0.42 - i * 0.08], ...ivory, seg: 5 }); }
      m.sphere(0.078, { at: [s * 0.135, 0.13, 0.19], ...ivory, mat: "glow", boost: 0.9, seg: 12 }); m.sphere(0.04, { at: [s * 0.165, 0.15, 0.25], color: 0x14080a, mat: "gloss", seg: 10 });
      m.capsule(0.035, 0.15, { at: [s * 0.14, 0.215, 0.19], rot: [Math.PI / 2, 0, s * -0.35], ...gold, seg: 7 }); m.cone(0.05, 0.2, { at: [s * 0.26, 0.1, -0.02], rot: [-0.8, 0, s * -1], color: c, mat: "glow", boost: 0.9, seg: 5 });
      // Antlers and whiskers.
      m.tube([[s * 0.09, 0.2, 0], [s * 0.19, 0.36, -0.1], [s * 0.18, 0.5, -0.28], [s * 0.3, 0.6, -0.4]], 0.028, { ...gold, seg: 6, steps: 10 }); m.tube([[s * 0.185, 0.42, -0.17], [s * 0.3, 0.46, -0.12], [s * 0.34, 0.56, -0.08]], 0.02, { ...gold, seg: 5, steps: 6 });
      m.tube([[s * 0.12, 0.04, 0.54], [s * 0.34, 0.12, 0.62], [s * 0.5, -0.08, 0.44], [s * 0.66, -0.02, 0.18]], 0.013, { color: 0xffe0a0, mat: "glow", boost: 1.2, seg: 5, steps: 14 });
      m.cone(0.04, 0.24, { at: [s * 0.06, -0.31, 0.2], rot: [2.7, 0, 0], color: 0xfff0c8, mat: "glow", boost: 0.8, seg: 5 });
    });
    m.halo({ at: [0, 0.05, 0.1], color: c2, size: 1.3, alpha: 0.12 });
  }), fly(0));
  for (let i = 1; i <= n; i += 1) {
    const k = i < n - 5 ? 1 : 1 - (i - n + 5) * 0.13;
    p.move({}, (m) => m.group({ scale: k }, () => {
      m.lathe([[0.14, -0.3], [0.2, -0.2], [0.225, 0], [0.2, 0.2], [0.14, 0.3]], { rot: [Math.PI / 2, 0, 0], color: i % 2 ? c : c2, mat: "glow", boost: i % 2 ? 0.95 : 0.8, seg: 14 });
      m.torus(0.2, 0.022, { at: [0, 0, 0.2], color: PAL.goldLight, mat: "metal", seg: 16, tubeSeg: 5 });
      m.extrude([[-0.2, 0], [0.16, 0], [-0.14, 0.24]], 0.02, { at: [0.01, 0.2, 0], rot: [0, Math.PI / 2, 0], color: 0xffd890, mat: "glow", boost: 0.8 });
      if (i % 5 === 2) m.mirror((s) => m.tube([[s * 0.16, -0.08, 0], [s * 0.34, -0.2, 0.1], [s * 0.36, -0.36, 0.22]], 0.03, { color: PAL.gold, mat: "metal", seg: 5, steps: 8 }));
      if (i === n) for (const s of [-1, 0, 1]) m.cone(0.07, 0.6, { at: [s * 0.1, 0, -0.42], rot: [-1.57, 0, s * 0.35], color: c2, mat: "glow", boost: 1, seg: 6 });
      if (i % 4 === 0) m.halo({ color: c, size: 1.4, alpha: 0.2 });
    }), fly(i));
  }
});

/** Framed sign with chasing bulbs; hangs on a wall at `y`, or stands on legs with `stand`. */
define("csMarquee", (p, { w = 3, h = 1, y = 3.9, text = "JACKPOT", sub = "", c = 0xffc24a, bg = ["#5a0f24", "#1c0410"], stand = false, script = false }) => {
  p.grounding = stand ? 1 : 0;
  p.box(w + 0.18, h + 0.18, 0.14, { at: [0, y, 0.06], color: 0x140c14, mat: "lacquer", bevel: 0.04 });
  p.mirror((s) => { p.box(0.05, h + 0.2, 0.18, { at: [s * (w / 2 + 0.1), y, 0.08], color: PAL.gold, mat: "metal", bevel: 0.015 }); p.box(w + 0.24, 0.05, 0.18, { at: [0, y + s * (h / 2 + 0.1), 0.08], color: PAL.gold, mat: "metal", bevel: 0.015 }); });
  p.box(w * 0.5, 0.1, 0.12, { at: [0, y + h / 2 + 0.16, 0.07], color: PAL.goldDeep, mat: "metal", bevel: 0.03 });
  film(p, w, h, { key: `cs-marquee-${text}-${sub}-${c}-${(w / h).toFixed(2)}`, at: [0, y, 0.14], res: Math.min(448, Math.round(w * 130)), cols: 2, rows: 4, fps: 6, boost: 1.2, draw: (ctx, cw, ch, i) => {
    wash(ctx, cw, ch, bg); const u = Math.min(cw, ch); bulbs(ctx, cw, ch, i, { on: css(c), off: "#5a2418", step: u * 0.13, r: u * 0.036, inset: u * 0.07 });
    const f = script ? { font: FONT_SCRIPT } : { font: FONT_UI, weight: 800 };
    letter(ctx, text, cw / 2, ch * (sub ? 0.4 : 0.52), ch * (sub ? 0.36 : 0.5), { ...f, color: "#fff4d4", glow: css(c), max: cw * 0.82 });
    if (sub) letter(ctx, /\$[\d,]+\d{2}$/.test(sub) ? meter(sub, i) : sub, cw / 2, ch * 0.72, ch * 0.22, { font: FONT_UI, weight: 800, color: css(c), max: cw * 0.8 });
  } });
  if (stand) { p.mirror((s) => p.block(0.1, y - h / 2, 0.12, { at: [s * w * 0.36, 0, 0.05], color: PAL.goldDeep, mat: "metal", bevel: 0.02 })); p.block(w * 0.86, 0.08, 0.5, { at: [0, 0, 0.06], color: 0x15101a, mat: "lacquer", bevel: 0.03 }); }
  p.halo({ at: [0, y, 0.7], color: c, size: w * 0.9, alpha: 0.14 });
}, { solid: [3, 0.5] });

/** Smoked camera dome on a wall arm. It has seen the shoe trick. */
define("csEye", (p, { y = 3.3 }) => {
  p.grounding = 0;
  p.box(0.2, 0.26, 0.05, { at: [0, y + 0.1, 0.03], color: PAL.steel, mat: "brushed", bevel: 0.015 }); p.tube([[0, y + 0.12, 0.04], [0, y + 0.2, 0.3], [0, y + 0.08, 0.42]], 0.028, { color: PAL.steel, mat: "brushed", seg: 6 });
  p.cyl(0.17, 0.15, 0.09, { at: [0, y + 0.05, 0.42], color: 0xe8e4dc, mat: "satin", seg: 20 }); p.sphere(0.15, { at: [0, y, 0.42], color: 0x0c0a12, mat: "lacquer", seg: 16 });
  p.move({ at: [0, y - 0.02, 0.42] }, (m) => { m.sphere(0.03, { at: [0, -0.07, 0.115], color: 0xff3030, mat: "glow", boost: 2, seg: 8 }); m.halo({ at: [0, -0.07, 0.14], color: 0xff3030, size: 0.5, alpha: 0.5, flicker: 0.6 }); }, (o, t, i) => { o.rotation.y = Math.sin(t * 0.35 + i * 2) * 1.1; });
});

/** Bag of the only snack nobody has ever been given. */
function b4Bag(p, s = 1) {
  p.group({ scale: s }, () => {
    p.box(0.24, 0.3, 0.09, { at: [0, 0.17, 0], color: 0xf0a830, mat: "gloss", bevel: 0.04 }); p.mirror((k) => p.box(0.25, 0.035, 0.03, { at: [0, 0.17 + k * 0.155, 0], color: 0xd8344a, mat: "gloss", bevel: 0.006 }));
    p.picture(0.19, 0.2, { key: "cs-b4", at: [0, 0.17, 0.047], res: 96, lit: true, finish: { roughness: 0.4 }, draw: (ctx, w, h) => { ctx.fillStyle = "#f0a830"; ctx.fillRect(0, 0, w, h); ctx.fillStyle = "#d8344a"; ctx.beginPath(); ctx.arc(w / 2, h * 0.46, w * 0.4, 0, 7); ctx.fill(); letter(ctx, "B4", w / 2, h * 0.47, h * 0.42, { font: FONT_UI, weight: 800, color: "#fff4d0" }); } });
  });
}

/** Paper slips, confetti or chips on the floor. `kind`: tickets | confetti | chips. */
define("csLitter", (p, { w = 3, d = 2, n = 40, kind = "tickets" }) => {
  p.grounding = 0; p.shadow = false; const tones = { tickets: [0xf4ead4, 0xe8dcc0, 0xffd98a, 0xc8e4ee], confetti: [0xffc24a, 0xff5a6a, 0x4ad8d0, 0xf4f0ff, 0xe070c0], chips: CHIP_TONES }[kind];
  for (let i = 0; i < n; i += 1) {
    const g = () => (p.rand() + p.rand() + p.rand()) / 3 - 0.5; const at = [g() * 1.5 * w, 0.03 + (i % 5) * 0.003, g() * 1.5 * d]; const color = tones[i % tones.length];
    if (kind === "chips") p.cyl(0.05, 0.05, 0.018, { at, color, mat: "satin", seg: 10 });
    else p.box(kind === "tickets" ? 0.1 : 0.055, 0.004, kind === "tickets" ? 0.058 : 0.04, { at, rot: [(p.rand() - 0.5) * 0.3, p.rand() * 6.28, (p.rand() - 0.5) * 0.3], color, mat: "matte", bevel: 0 });
  }
});

/** A winner's corner: riser, giant cheque, balloons and confetti that never lands. */
define("csWinner", (p, { name = "JOE", sum = "$4.25", line = "FOUR DOLLARS AND TWENTY-FIVE CENTS" }) => {
  p.block(3, 0.16, 1.7, { color: 0x1a1018, mat: "lacquer", bevel: 0.04 }); p.box(3.02, 0.03, 0.03, { at: [0, 0.09, 0.85], color: 0xffc24a, mat: "glow", boost: 1.7, bevel: 0 });
  p.box(2.8, 0.014, 1.5, { at: [0, 0.165, 0], color: 0x7a1428, mat: "fabric", bevel: 0 });
  p.group({ at: [0, 1.05, -0.3], rot: [-0.24, 0, 0] }, () => {
    p.box(2.3, 1.06, 0.05, { color: 0xf8f0dc, mat: "satin", bevel: 0.015 });
    p.picture(2.22, 1.0, { key: `cs-cheque-${name}-${sum}`, at: [0, 0, 0.03], res: 640, lit: true, draw: (ctx, w, h) => {
      wash(ctx, w, h, ["#fdf6e2", "#dff0dc"]); ctx.strokeStyle = "#1f6a44"; ctx.lineWidth = 7; ctx.strokeRect(12, 12, w - 24, h - 24); ctx.lineWidth = 1.5; for (let i = 0; i < 26; i += 1) { ctx.strokeStyle = "rgba(31,106,68,0.14)"; ctx.beginPath(); ctx.arc(w * 0.5, h * 0.5, i * 13, 0, 7); ctx.stroke(); }
      const f = { font: FONT_UI, weight: 700, color: "#24382c", align: "left" }; letter(ctx, "MANDALAY BAY RESORT", w * 0.05, h * 0.15, h * 0.1, { ...f, font: FONT_DISPLAY, weight: "" }); letter(ctx, "JACKPOT", w * 0.95, h * 0.15, h * 0.1, { ...f, align: "right", color: "#b01c34", weight: 800 });
      letter(ctx, "PAY", w * 0.05, h * 0.38, h * 0.07, f); letter(ctx, name, w * 0.16, h * 0.37, h * 0.17, { ...f, font: FONT_SCRIPT, weight: "", color: "#1c2a6a" }); ctx.fillStyle = "#24382c"; ctx.fillRect(w * 0.15, h * 0.47, w * 0.45, 2); ctx.strokeStyle = "#24382c"; ctx.lineWidth = 3; ctx.strokeRect(w * 0.64, h * 0.26, w * 0.31, h * 0.22); letter(ctx, sum, w * 0.795, h * 0.375, h * 0.16, { ...f, align: "center", weight: 800, color: "#1f6a44" });
      letter(ctx, line, w * 0.05, h * 0.6, h * 0.068, { ...f, max: w * 0.9 }); ctx.fillRect(w * 0.05, h * 0.66, w * 0.9, 2); letter(ctx, "MEMO: for the machine, not the man", w * 0.05, h * 0.83, h * 0.06, { ...f, weight: 500, max: w * 0.46 }); letter(ctx, "The House", w * 0.77, h * 0.81, h * 0.13, { ...f, font: FONT_SCRIPT, weight: "", color: "#1c2a6a", align: "center" });
    } });
  });
  p.mirror((s) => {
    p.post(0.022, 1.15, { at: [s * 0.8, 0.16, -0.42], color: PAL.gold, mat: "metal", seg: 8 });
    p.group({ at: [s * 1.32, 0.16, -0.5] }, () => { p.cyl(0.09, 0.11, 0.14, { at: [0, 0.07, 0], color: PAL.gold, mat: "metal" }); });
    [[0, 1.75, 0xffc24a], [0.22, 1.48, 0xe8405a], [-0.18, 1.42, 0xf4ead4], [0.06, 1.2, 0x2fb6b4]].forEach(([x, y, c], i) => p.move({ at: [s * 1.32, 0.2, -0.5] }, (m) => { m.sphere(0.17, { at: [x, y, (i % 2) * 0.12], scale: [1, 1.18, 1], color: c, mat: "lacquer", seg: 16 }); m.cone(0.03, 0.05, { at: [x, y - 0.21, (i % 2) * 0.12], color: c, mat: "lacquer", seg: 6 }); m.tube([[0, 0, 0], [x * 0.4, y * 0.5, 0], [x, y - 0.2, (i % 2) * 0.12]], 0.005, { color: 0xf4ead4, mat: "matte", seg: 3, steps: 6 }); }, (o, t, k) => { o.rotation.z = Math.sin(t * 0.8 + i * 1.3 + k) * 0.05; }));
  });
  for (let k = 0; k < 3; k += 1) p.move({}, (m) => { for (let i = 0; i < 16; i += 1) m.box(0.05, 0.004, 0.035, { at: [(m.rand() - 0.5) * 3, m.rand() * 2.6, (m.rand() - 0.5) * 1.6], rot: [m.rand() * 6, m.rand() * 6, 0], color: [0xffd27a, 0xff6a7a, 0x6ae4dc, 0xffffff][i % 4], mat: "glow", boost: 0.8, bevel: 0 }); }, (o, t) => { const u = (t * 0.22 + k / 3) % 1; o.position.set(Math.sin(t * 0.9 + k * 2) * 0.12, 1.5 - u * 2.4, 0); o.scale.setScalar(Math.min(1, (1 - u) * 5, u * 5)); });
  p.light({ at: [0, 2.8, 1.2], color: 0xffd9a0, intensity: 7, distance: 5, halo: 0 });
}, { solid: [3, 1.7] });

/** Brass change cart: coin cups, a rack of rolls, and a bell nobody rings. */
define("csChangeCart", (p) => {
  p.block(1.1, 0.62, 0.62, { at: [0, 0.18, 0], color: 0x7a1c30, grad: 0x4a0f20, mat: "lacquer", bevel: 0.05 }); p.box(1.2, 0.06, 0.72, { at: [0, 0.83, 0], color: PAL.gold, mat: "metal", bevel: 0.025 });
  for (const x of [-0.42, 0.42]) for (const z of [-0.24, 0.24]) { p.cyl(0.1, 0.1, 0.05, { at: [x, 0.1, z], rot: [0, 0, Math.PI / 2], color: 0x18141c, mat: "gloss", seg: 16 }); p.cyl(0.035, 0.035, 0.06, { at: [x, 0.1, z], rot: [0, 0, Math.PI / 2], color: PAL.gold, mat: "metal", seg: 8 }); }
  p.picture(0.86, 0.3, { key: "cs-change", at: [0, 0.5, 0.315], res: 256, boost: 1.1, draw: (ctx, w, h) => { wash(ctx, w, h, ["#ffe0a0", "#e8a83a"]); letter(ctx, "CHANGE", w / 2, h * 0.42, h * 0.5, { color: "#5a0f20", max: w * 0.9 }); letter(ctx, "exact change, inexact plans", w / 2, h * 0.8, h * 0.18, { font: FONT_UI, weight: 700, color: "#5a0f20", max: w * 0.9 }); } });
  for (let i = 0; i < 12; i += 1) p.group({ at: [-0.42 + (i % 6) * 0.15, 0.86, -0.12 + Math.floor(i / 6) * 0.17] }, () => { p.cyl(0.062, 0.048, 0.13, { at: [0, 0.065, 0], color: i % 3 ? 0xf4ead4 : 0x2fb6b4, mat: "satin", seg: 12 }); p.sphere(0.056, { at: [0, 0.125, 0], scale: [1, 0.5, 1], color: PAL.goldLight, mat: "metal", seg: 10 }); });
  p.mirror((s) => p.post(0.018, 0.95, { at: [s * 0.52, 0.84, -0.28], color: PAL.gold, mat: "metal", seg: 8 })); p.box(1.2, 0.05, 0.4, { at: [0, 1.8, -0.16], rot: [0.2, 0, 0], color: 0x7a1c30, mat: "satin", bevel: 0.015 });
  for (let i = 0; i < 8; i += 1) p.box(0.07, 0.052, 0.405, { at: [-0.52 + i * 0.149, 1.801, -0.16], rot: [0.2, 0, 0], color: 0xf4ead4, mat: "satin", bevel: 0 }); for (let i = 0; i < 7; i += 1) p.sphere(0.03, { at: [-0.54 + i * 0.18, 1.75, 0.05], color: 0xffe2a0, mat: "glow", boost: 1.7, seg: 8 });
  p.tube([[0.6, 0.8, 0], [0.76, 0.86, 0], [0.8, 0.8, 0.12], [0.8, 0.8, -0.12]], 0.02, { color: PAL.gold, mat: "metal", seg: 6 }); p.halo({ at: [0, 1.7, 0.2], color: 0xffd08a, size: 1.6, alpha: 0.22 });
}, { solid: [1.3, 0.8] });

/** Silk banner on a pole for tall bare wall: a crest over a fringe. */
define("csBanner", (p, { w = 0.9, h = 2.4, y = 4.4, c = 0x7a1428, c2 = 0xe2ac4a, mark = "M" }) => {
  p.grounding = 0; p.post(0.03, w + 0.3, { at: [w / 2 + 0.15, y, 0.1], rot: [0, 0, Math.PI / 2], color: PAL.gold, mat: "metal", seg: 8 }); p.mirror((s) => p.sphere(0.06, { at: [s * (w / 2 + 0.16), y, 0.1], color: PAL.goldLight, mat: "metal", seg: 10 }));
  p.picture(w, h, { key: `cs-banner-${mark}-${c}-${c2}-${(w / h).toFixed(2)}`, at: [0, y - h / 2, 0.1], res: 160, lit: true, transparent: true, finish: { roughness: 0.6 }, draw: (ctx, cw, ch) => {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(cw, 0); ctx.lineTo(cw, ch * 0.86); ctx.lineTo(cw / 2, ch); ctx.lineTo(0, ch * 0.86); ctx.closePath(); ctx.save(); ctx.clip(); wash(ctx, cw, ch, [css(c), css(c), "#1c0814"]);
    ctx.strokeStyle = css(c2); ctx.lineWidth = cw * 0.05; ctx.stroke(); ctx.lineWidth = cw * 0.02; for (let i = 0; i < 9; i += 1) { ctx.beginPath(); ctx.arc(cw / 2, ch * (0.66 + i * 0.03), cw * (0.36 - i * 0.03), Math.PI, 0); ctx.stroke(); } ctx.restore();
    ctx.lineWidth = cw * 0.03; ctx.beginPath(); ctx.arc(cw / 2, ch * 0.3, cw * 0.34, 0, 7); ctx.stroke(); letter(ctx, mark, cw / 2, ch * 0.305, cw * 0.44, { color: css(c2), max: cw * 0.5 });
  } });
});

// ── South floor ──

/** Neon in outline: points in tiles, lit tubes on a wall or a frame. */
const NEONS = {
  palm: [[0x5affb0, [[0, 0], [0.06, 0.5], [0.02, 1]]], ...[-1, -0.55, 0.55, 1].map((s) => [0x4ae4e8, [[0.02, 1], [s * 0.32, 1.22 - Math.abs(s) * 0.12], [s * 0.6, 0.95 - Math.abs(s) * 0.2]]]), [0x4ae4e8, [[0.02, 1], [0.05, 1.2], [0.0, 1.36]]]],
  flamingo: [[0xff6a9a, [[-0.3, 0.72], [-0.1, 0.9], [0.18, 0.84], [0.26, 0.66], [0.02, 0.54], [-0.3, 0.72]]], [0xff6a9a, [[0.22, 0.8], [0.4, 1.0], [0.22, 1.2], [0.36, 1.36], [0.5, 1.28], [0.54, 1.14]]], [0xffa06a, [[0.04, 0.54], [0.02, 0.28], [0.06, 0]]], [0xffa06a, [[0.12, 0.56], [0.26, 0.34], [0.1, 0.26]]]],
  cocktail: [[0x4ae4e8, [[-0.4, 1.2], [0.4, 1.2], [0, 0.66], [-0.4, 1.2]]], [0x4ae4e8, [[0, 0.66], [0, 0.1]]], [0x4ae4e8, [[-0.24, 0.08], [0.24, 0.08]]], [0xff7a6a, [[0.1, 0.98], [0.42, 1.44]]], [0xffd24a, [[-0.26, 1.04], [0.26, 1.04]]]],
  shell: [[0xff7a6a, [[-0.5, 0.36], [-0.36, 0.86], [0, 1.08], [0.36, 0.86], [0.5, 0.36], [0.14, 0.1], [-0.14, 0.1], [-0.5, 0.36]]], ...[-0.3, -0.1, 0.1, 0.3].map((x) => [0xffd2b0, [[x * 0.4, 0.14], [x * 0.85, 0.6], [x, 0.9 - Math.abs(x) * 0.4]]])],
  bolt: [[0xffd24a, [[0.1, 1.36], [-0.24, 0.62], [0.04, 0.66], [-0.1, 0], [0.32, 0.84], [0.04, 0.8], [0.3, 1.36], [0.1, 1.36]]]],
  dice: [[0xf4f0ff, [[-0.4, 0.2], [0.2, 0.2], [0.2, 0.8], [-0.4, 0.8], [-0.4, 0.2]]], [0xf4f0ff, [[-0.4, 0.8], [-0.16, 1.04], [0.44, 1.04], [0.2, 0.8]]], [0xf4f0ff, [[0.44, 1.04], [0.44, 0.44], [0.2, 0.2]]]],
  wave: [[0x4ae4e8, [[-0.9, 0.2], [-0.5, 0.5], [-0.1, 0.9], [0.4, 1.0], [0.6, 0.7], [0.4, 0.55], [0.24, 0.7]]], [0x4a8af0, [[-0.9, 0.05], [-0.3, 0.3], [0.2, 0.24], [0.9, 0.05]]]],
};
define("csNeon", (p, { kind = "palm", y = 3.2, s = 1 }) => {
  p.grounding = 0; p.shadow = false;
  p.group({ at: [0, y, 0.08], scale: s }, () => {
    for (const [c, pts] of NEONS[kind]) { const soft = pts.length === 3 || kind === "wave" || kind === "shell" || kind === "flamingo"; p.tube(pts.map(([x, h]) => [x, h, 0]), 0.026, { color: c, mat: "glow", boost: 1.75, tension: soft ? 0.5 : 0.01, seg: 6, steps: pts.length * 9 }); }
    if (kind === "dice") for (const [x, h] of [[-0.24, 0.36], [-0.1, 0.5], [0.04, 0.64], [0.02, 0.92], [0.32, 0.62]]) p.sphere(0.04, { at: [x, h, 0.02], color: 0xff6a8a, mat: "glow", boost: 1.7, seg: 8 });
  });
  p.halo({ at: [0, y + 0.7 * s, 0.4], color: NEONS[kind][0][0], size: 2.6 * s, alpha: 0.3, flicker: 0.1 });
});

/** One post of a neon arch. */
define("csNeonPost", (p, { c = 0x2fe0d8, c2 = 0xff7a62 }) => {
  p.block(0.5, 0.2, 0.62, { color: 0x15101a, mat: "lacquer", bevel: 0.03 }); p.block(0.36, 2.34, 0.44, { at: [0, 0.18, 0], color: 0x181426, mat: "lacquer", bevel: 0.05 });
  [c, c2, c].forEach((tone, i) => p.box(0.04, 2.1, 0.03, { at: [(i - 1) * 0.1, 1.36, 0.23], color: tone, mat: "glow", boost: 1.6, bevel: 0 }));
  p.box(0.42, 0.07, 0.5, { at: [0, 2.52, 0], color: PAL.chrome, mat: "metal", bevel: 0.02 }); p.halo({ at: [0, 1.4, 0.4], color: c, size: 2.2, alpha: 0.2 });
}, { solid: [0.6, 0.6] });

/** The arch itself, standing on two posts `w` apart: three neon hoops and a name. */
define("csNeonArch", (p, { w = 5, c = 0x2fe0d8, c2 = 0xff7a62, text = "" }) => {
  p.grounding = 0; const R = w / 2; const Y = 2.5;
  const hoop = (r, z) => Array.from({ length: 17 }, (_, i) => { const a = Math.PI * (i / 16); return [Math.cos(a) * r, Y + Math.sin(a) * r * 0.52, z]; });
  [[R + 0.1, 0, c], [R, 0.1, c2], [R - 0.1, 0, c]].forEach(([r, z, tone]) => p.tube(hoop(r, 0.1 + z), 0.03, { color: tone, mat: "glow", boost: 1.7, steps: 44, seg: 6 }));
  p.tube(hoop(R + 0.18, 0), 0.055, { color: 0x181426, mat: "gloss", steps: 44, seg: 6 });
  // The name stands on the crown, clear in front of the tubes and out of the lane below.
  if (text) { const lit = `#${c2.toString(16).padStart(6, "0")}`; p.group({ at: [0, Y + R * 0.52 + 0.24, 0.34], rot: [-0.2, 0, 0] }, () => { p.box(w * 0.5, 0.52, 0.08, { color: 0x120e1c, mat: "lacquer", bevel: 0.05 }); p.picture(w * 0.47, 0.46, { key: `cs-arch-${text}-${c2}`, at: [0, 0, 0.046], res: 320, boost: 1.3, draw: (ctx, cw, ch) => { wash(ctx, cw, ch, ["#16122a", "#0a0814"]); letter(ctx, text, cw / 2, ch * 0.54, ch * 0.66, { font: FONT_SCRIPT, color: "#fff2ec", glow: lit, max: cw * 0.92 }); } }); }); p.mirror((s) => p.box(0.04, 0.34, 0.24, { at: [s * w * 0.16, Y + R * 0.5, 0.2], color: 0x181426, mat: "gloss", bevel: 0 })); }
});

/** Lights running along the floor beside an aisle, `len` long on X. */
define("csChaser", (p, { len = 6, c = 0x2fe0d8 }) => {
  p.grounding = 0; p.shadow = false; p.box(len, 0.02, 0.12, { at: [0, 0.012, 0], color: 0x14111c, mat: "gloss", bevel: 0 });
  film(p, len - 0.04, 0.07, { key: `cs-chaser-${len}-${c}`, at: [0, 0.027, 0], rot: [-Math.PI / 2, 0, 0], res: 384, cols: 1, rows: 8, fps: 9, boost: 1.7, draw: (ctx, w, h, i) => { ctx.fillStyle = "#0c0a14"; ctx.fillRect(0, 0, w, h); const n = Math.round(len * 2) * 2; for (let k = 0; k < n; k += 1) { const on = (((i - k * 2) % 8) + 8) % 8; ctx.fillStyle = css(c, Math.max(0.14, 1 - on * 0.2)); ctx.fillRect((k / n) * w + 1, 0, w / n - 3, h); } } });
});

/** The progressive wheel: two storeys of jackpot that spins up, thinks, and stops short. */
define("csMegaWheel", (p, { c = 0x2fe0d8, c2 = 0xff7a62 }) => {
  const R = 1.35; const Y = 2.05; const n = 20; const step = (Math.PI * 2) / n;
  p.block(2.9, 0.16, 1.3, { color: 0x15101a, mat: "lacquer", bevel: 0.04 }); p.block(2.3, 0.18, 0.94, { at: [0, 0.14, 0], color: 0x1f1a34, mat: "lacquer", bevel: 0.04 });
  p.box(2.92, 0.035, 0.03, { at: [0, 0.09, 0.65], color: c, mat: "glow", boost: 1.7, bevel: 0 }); p.box(2.32, 0.035, 0.03, { at: [0, 0.25, 0.475], color: c2, mat: "glow", boost: 1.7, bevel: 0 });
  p.mirror((s) => p.extrude([[-0.2, 0], [0.2, 0], [0.1, 1.85], [-0.1, 1.85]], 0.24, { at: [s * 0.74, 0.3, -0.5], rot: [0, 0, s * 0.36], color: 0x1f1a34, mat: "lacquer", bevel: 0.03 }));
  p.group({ at: [0, Y, 0], rot: [-0.3, 0, 0] }, () => {
    p.cyl(R + 0.2, R + 0.2, 0.16, { at: [0, 0, -0.14], rot: [Math.PI / 2, 0, 0], color: 0x181426, mat: "lacquer", seg: 64 });
    for (const [r, tone] of [[R + 0.2, c], [R + 0.05, c2]]) p.torus(r, 0.03, { at: [0, 0, -0.03], color: tone, mat: "glow", boost: 1.6, seg: 72, tubeSeg: 6 });
    for (let i = 0; i < 30; i += 1) { const a = (i / 30) * 6.2832; p.sphere(0.034, { at: [Math.cos(a) * (R + 0.125), Math.sin(a) * (R + 0.125), -0.03], color: i % 2 ? 0xfff2d0 : 0xffc24a, mat: "glow", boost: 1.6, seg: 7 }); }
    p.move({ at: [0, 0, -0.03] }, (m) => {
      m.cyl(R, R, 0.05, { rot: [Math.PI / 2, 0, 0], color: 0x14101c, mat: "gloss", seg: 56 });
      m.picture(R * 1.97, R * 1.97, { key: "cs-mega", at: [0, 0, 0.03], res: 640, boost: 0.95, transparent: true, draw: (ctx, w) => {
        const k = w / 2; const tones = ["#0f8f8c", "#e8604e", "#2a1f5a", "#f0a83a", "#c83a72"]; const pays = ["$5", "$20", "SPIN", "$10", "$50", "$5", "ALMOST", "$10", "$100", "$20"];
        for (let i = 0; i < n; i += 1) { ctx.save(); ctx.translate(k, k); ctx.rotate(i * step); const top = i === 0; ctx.fillStyle = top ? "#ffe27a" : tones[i % 5]; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, k * 0.99, -Math.PI / 2 - step / 2, -Math.PI / 2 + step / 2); ctx.fill(); ctx.strokeStyle = "#ffeec0"; ctx.lineWidth = 3; ctx.stroke(); ctx.translate(0, -k * 0.7); ctx.rotate(-Math.PI / 2); letter(ctx, top ? "JACKPOT" : pays[i % 10], 0, 0, w * (top ? 0.066 : 0.056), { font: FONT_UI, weight: 800, color: top ? "#8a1024" : "#fffaf0", max: k * 0.52 }); ctx.restore(); }
        const g = ctx.createRadialGradient(k, k, 2, k, k, k * 0.36); g.addColorStop(0, "#fff4c8"); g.addColorStop(0.4, "#f0b23a"); g.addColorStop(1, "#7a3a14"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(k, k, k * 0.36, 0, 7); ctx.fill();
      } });
      m.lathe([[0.001, 0.2], [0.1, 0.19], [0.16, 0.1], [0.3, 0.06], [0.34, 0]], { at: [0, 0, 0.03], rot: [Math.PI / 2, 0, 0], color: PAL.gold, mat: "metal", seg: 28 });
      for (let i = 0; i < n; i += 1) { const a = (i + 0.5) * step; m.cyl(0.018, 0.018, 0.09, { at: [Math.sin(a) * R * 0.95, Math.cos(a) * R * 0.95, 0.07], rot: [Math.PI / 2, 0, 0], color: PAL.goldLight, mat: "metal", seg: 6 }); }
    }, (o, t) => {
      // Eighteen seconds a go; it always stops one wedge past the jackpot.
      const k = Math.min(1, (t % 18) / 11); o.rotation.z = -step - (1 - (1 - k) ** 3) * Math.PI * 12;
    });
    p.extrude([[-0.13, 0.14], [0.13, 0.14], [0, -0.2]], 0.08, { at: [0, R + 0.08, 0.08], color: 0xfff2d0, mat: "glow", boost: 1.3, bevel: 0.01 });
    p.halo({ at: [0, 0, 0.4], color: c2, size: 4.6, alpha: 0.16 });
  });
  p.light({ at: [0, 2.6, 1.8], color: 0xff9a7a, intensity: 8, distance: 7, halo: 0 });
}, { solid: [2.8, 1.2] });

/** Claw machine stocked with prizes, one of them famous. */
define("csClaw", (p, { c = 0xff7a62 }) => {
  p.block(1.1, 0.72, 1.0, { color: 0x1f1a34, grad: 0x14101f, mat: "lacquer", bevel: 0.05 }); p.box(1.0, 0.05, 0.9, { at: [0, 0.76, 0], color: 0x3a2a5a, mat: "fabric", bevel: 0.01 });
  p.mirror((s) => { for (const z of [-0.46, 0.46]) p.box(0.05, 1.1, 0.05, { at: [s * 0.52, 1.28, z], color: PAL.chrome, mat: "metal", bevel: 0.012 }); p.box(0.012, 1.04, 0.86, { at: [s * 0.52, 1.28, 0], color: 0xcfeef4, mat: "glass", bevel: 0 }); }); p.box(1.0, 1.04, 0.012, { at: [0, 1.28, 0.47], color: 0xcfeef4, mat: "glass", bevel: 0 });
  p.box(1.02, 1.06, 0.03, { at: [0, 1.28, -0.47], color: 0x2a3a7a, grad: 0x7a2a6a, mat: "satin", bevel: 0 }); p.box(1.14, 0.3, 1.04, { at: [0, 1.96, 0], color: 0x1f1a34, mat: "lacquer", bevel: 0.05 }); for (const z of [-0.4, 0.4]) p.box(0.9, 0.03, 0.03, { at: [0, 1.79, z], color: 0xfff2e0, mat: "glow", boost: 1.7, bevel: 0 });
  p.picture(1.0, 0.24, { key: `cs-claw-${c}`, at: [0, 1.97, 0.525], res: 256, boost: 1.3, draw: (ctx, w, h) => { wash(ctx, w, h, [css(c), "#7a1f4a"]); letter(ctx, "ALMOST!", w / 2, h * 0.55, h * 0.72, { font: FONT_UI, weight: 800, color: "#fff8e0", max: w * 0.9 }); } });
  const plush = [0xff8a5a, 0x4ad8d0, 0xf0c040, 0xe070b0, 0x8a6af0, 0xf4ead4, 0x5ad08a];
  for (let i = 0; i < 17; i += 1) p.group({ at: [-0.4 + (i % 6) * 0.16 + p.rand() * 0.04, 0.87 + Math.floor(i / 12) * 0.13, -0.32 + (Math.floor(i / 6) % 3) * 0.27], rot: [0, p.rand() * 1.4 - 0.7, 0] }, () => { const color = plush[i % 7]; p.sphere(0.1, { color, mat: "fabric", seg: 10 }); p.sphere(0.07, { at: [0, 0.12, 0.03], color, mat: "fabric", seg: 9 }); p.mirror((s) => { p.sphere(0.028, { at: [s * 0.05, 0.18, 0.02], color, mat: "fabric", seg: 6 }); p.sphere(0.011, { at: [s * 0.026, 0.135, 0.093], color: 0x120c10, mat: "gloss", seg: 5 }); }); });
  p.group({ at: [0.12, 0.98, 0.2], rot: [-0.3, 0.2, 0.15] }, () => b4Bag(p, 0.8));
  p.move({ at: [0, 1.74, 0] }, (m) => { m.box(0.14, 0.08, 0.14, { color: PAL.chrome, mat: "metal", bevel: 0.02 }); m.move({}, (k) => { k.post(0.01, 0.7, { color: PAL.steel, mat: "metal", seg: 5 }); k.sphere(0.05, { color: PAL.chrome, mat: "metal", seg: 10 }); k.radial(3, 0.05, () => k.tube([[0, 0, 0], [0, -0.07, 0.06], [0, -0.17, 0.01]], 0.012, { color: PAL.chrome, mat: "metal", seg: 5, steps: 6 })); }, (o, t) => { const u = (t % 9) / 9; o.position.y = -0.2 - (u > 0.6 && u < 0.86 ? Math.sin(((u - 0.6) / 0.26) * Math.PI) * 0.34 : 0); }); }, (o, t) => { const u = Math.min(1, (t % 9) / 5); const home = 1 - Math.max(0, (t % 9) - 8); o.position.x = (Math.sin(u * 5.2) * 0.3 * (1 - u) + 0.12 * u) * home; o.position.z = (0.14 * u - Math.cos(u * 4) * 0.12 * (1 - u)) * home - 0.12 * (1 - home); });
  p.group({ at: [0, 0.74, 0.53] }, () => { p.box(0.9, 0.06, 0.24, { rot: [0.3, 0, 0], color: PAL.chrome, mat: "brushed", bevel: 0.02 }); p.post(0.014, 0.13, { at: [-0.2, 0.02, 0.02], color: 0x1a161e, mat: "gloss", seg: 6 }); p.sphere(0.045, { at: [-0.2, 0.16, 0.02], color: 0xe8304a, mat: "lacquer", seg: 12 }); p.cyl(0.05, 0.05, 0.03, { at: [0.22, 0.045, 0.02], rot: [0.3, 0, 0], color: 0xffd24a, mat: "glow", boost: 1.3, seg: 14 }); });
  p.box(0.4, 0.3, 0.03, { at: [-0.22, 0.34, 0.5], color: 0x0c0a12, mat: "gloss", bevel: 0.02 }); p.mirror((s) => p.box(0.03, 0.6, 0.03, { at: [s * 0.5, 0.38, 0.5], color: c, mat: "glow", boost: 1.6, bevel: 0 })); p.halo({ at: [0, 1.5, 0.6], color: 0xffd8e8, size: 1.8, alpha: 0.16 });
}, { solid: [1.2, 1.1] });

// ── Sports book ──

/** Eight frames of a play from snap to score, seen from the stands. */
function drawPlay(ctx, w, h, i) {
  const f = i / 8; const sky = ["#12305a", "#1f4a7a"]; wash(ctx, w, h, sky);
  for (let k = 0; k < 420; k += 1) { const up = i > 5 && (k + i) % 3 === 0 ? 0.02 : 0; ctx.fillStyle = ["#e0c090", "#c05a5a", "#5a8ac0", "#e8e8e8", "#2a2030", "#f0c040"][(k * 7) % 6]; ctx.fillRect(((k * 0.61803) % 1) * w, h * (0.03 + ((k * 0.377) % 1) * 0.29 - up), w * 0.0045, h * 0.026); }
  ctx.fillStyle = "#0c1a30"; ctx.fillRect(0, h * 0.32, w, h * 0.05); letter(ctx, "BETTY'S   ·   CARL'S CABS (EVENTUALLY)   ·   BUFFET   ·   BETTY'S   ·   B4", w / 2 - i * w * 0.01, h * 0.346, h * 0.036, { font: FONT_UI, weight: 800, color: "#ffd98a" });
  ctx.fillStyle = "#227a3e"; ctx.fillRect(0, h * 0.37, w, h * 0.63); const pan = f * w * 0.24;
  for (let k = -2; k < 13; k += 1) { const x = (k * w) / 9 - pan; if (k % 2) { ctx.fillStyle = "rgba(255,255,255,0.055)"; ctx.beginPath(); ctx.moveTo(x, h * 0.37); ctx.lineTo(x + w / 9, h * 0.37); ctx.lineTo(x + w / 9 + (x + w / 9 - w / 2) * 0.4, h); ctx.lineTo(x + (x - w / 2) * 0.4, h); ctx.fill(); } ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = w * 0.003; ctx.beginPath(); ctx.moveTo(x, h * 0.37); ctx.lineTo(x + (x - w / 2) * 0.4, h); ctx.stroke(); }
  const man = (x, y, tone, phase, up = false) => { const s = h * (0.1 + y * 0.13); const run = Math.sin(phase); ctx.save(); ctx.translate(x * w, h * (0.37 + y * 0.6)); ctx.fillStyle = "rgba(0,30,10,0.35)"; ctx.beginPath(); ctx.ellipse(0, s * 0.42, s * 0.3, s * 0.07, 0, 0, 7); ctx.fill(); ctx.lineCap = "round"; ctx.strokeStyle = "#f4ead4"; ctx.lineWidth = s * 0.14; ctx.beginPath(); ctx.moveTo(-s * 0.05, 0); ctx.lineTo(-s * 0.05 - run * s * 0.24, s * 0.38); ctx.moveTo(s * 0.05, 0); ctx.lineTo(s * 0.05 + run * s * 0.24, s * 0.38); ctx.stroke(); ctx.strokeStyle = tone; ctx.lineWidth = s * 0.12; ctx.beginPath(); if (up) { ctx.moveTo(-s * 0.16, -s * 0.36); ctx.lineTo(-s * 0.3, -s * 0.72); ctx.moveTo(s * 0.16, -s * 0.36); ctx.lineTo(s * 0.3, -s * 0.72); } else { ctx.moveTo(-s * 0.16, -s * 0.34); ctx.lineTo(-s * 0.26 + run * s * 0.12, -s * 0.06); ctx.moveTo(s * 0.16, -s * 0.34); ctx.lineTo(s * 0.26 + run * s * 0.12, -s * 0.06); } ctx.stroke(); ctx.fillStyle = tone; ctx.beginPath(); ctx.ellipse(0, -s * 0.22, s * 0.21, s * 0.27, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(s * 0.03, -s * 0.58, s * 0.15, 0, 7); ctx.fill(); ctx.fillStyle = "#1a1420"; ctx.fillRect(s * 0.06, -s * 0.6, s * 0.12, s * 0.07); ctx.restore(); };
  const red = "#d22f46"; const gold = "#f0b83a"; const run = i * 1.57;
  [[0.2, 0.2], [0.3, 0.44], [0.26, 0.68], [0.42, 0.3], [0.5, 0.6]].forEach(([x, y], k) => man(x + f * 0.16 + Math.sin(k * 2) * 0.02, y, gold, run + k));
  [[0.44, 0.2], [0.52, 0.46], [0.44, 0.76], [0.62, 0.26]].forEach(([x, y], k) => man(x + f * 0.1, y, red, run + k * 1.3));
  man(0.62 + Math.min(f, 0.7) * 0.26, 0.5, gold, run, i > 5);
  if (i < 6) { ctx.fillStyle = "#8a4a22"; ctx.beginPath(); ctx.ellipse(w * (0.3 + f * 0.68), h * (0.5 - Math.sin((f / 0.75) * Math.PI) * 0.34 + f * 0.1), h * 0.036, h * 0.022, -0.4, 0, 7); ctx.fill(); }
  if (i > 5) { ctx.fillStyle = i % 2 ? "rgba(240,184,58,0.95)" : "rgba(210,47,70,0.95)"; ctx.fillRect(w * 0.18, h * 0.4, w * 0.64, h * 0.3); letter(ctx, "TOUCHDOWN", w / 2, h * 0.56, h * 0.25, { font: FONT_UI, weight: 800, color: "#fffaf0", max: w * 0.6 }); }
  panel(ctx, w * 0.3, h * 0.87, w * 0.4, h * 0.11, "rgba(8,12,22,0.92)"); const s = { font: FONT_UI, weight: 800 }; letter(ctx, `VEGAS ${i > 5 ? 30 : 24}`, w * 0.32, h * 0.927, h * 0.065, { ...s, color: "#ffd98a", align: "left" }); letter(ctx, "21 RENO", w * 0.6, h * 0.927, h * 0.065, { ...s, color: "#ff8a8a", align: "right" }); letter(ctx, "4TH 1:58", w * 0.685, h * 0.927, h * 0.045, { ...s, color: "#fff", align: "right" });
}
const FILMS = {
  play: { draw: drawPlay, pick: (t) => { const f = Math.floor((t * 2.4) % 14); return f < 6 ? f : 6 + (f % 2); } },
  race: { fps: 7, draw(ctx, w, h, i) {
    wash(ctx, w, h, ["#7ab8e4", "#d8ecf0", "#4a8a48", "#b08050"]); for (let k = 0; k < 150; k += 1) { ctx.fillStyle = ["#e0c090", "#c05a5a", "#5a8ac0", "#fff"][(k * 7) % 4]; ctx.fillRect(((k * 0.618) % 1) * w, h * (0.32 + ((k * 0.377) % 1) * 0.1), w * 0.008, h * 0.022); }
    ctx.fillStyle = "#fff"; ctx.fillRect(0, h * 0.5, w, h * 0.016); for (let k = 0; k < 14; k += 1) ctx.fillRect((((k * w) / 12 - (i * w) / 24) % (w * 1.1) + w * 1.1) % (w * 1.1) - w * 0.05, h * 0.5, w * 0.008, h * 0.1);
    [["#2a1a16", "#d8344a", 0.24], ["#7a4220", "#3aa0e0", 0.44], ["#5a2f1a", "#f0c040", 0.66]].forEach(([coat, silk, x], k) => { ctx.save(); ctx.translate(w * (x + Math.sin(i * 0.8 + k) * 0.02), h * (0.6 + k * 0.05) - Math.abs(Math.sin((i / 8) * 6.28 + k)) * h * 0.03); ctx.rotate(Math.sin((i / 8) * 6.28 + k) * 0.08); drawHorse(ctx, 0, 0, h * 0.26, coat, silk, false); ctx.restore(); });
    panel(ctx, w * 0.03, h * 0.04, w * 0.5, h * 0.14, "rgba(12,16,30,0.9)"); letter(ctx, "RACE 7 · LOOSE CHANGE BY A NOSE", w * 0.28, h * 0.115, h * 0.07, { font: FONT_UI, weight: 800, color: "#8affb0", max: w * 0.46 });
  } },
  hoops: { fps: 5, draw(ctx, w, h, i) {
    wash(ctx, w, h, ["#241a34", "#3a2440", "#c88a4a", "#a86a34"]); ctx.strokeStyle = "rgba(255,240,210,0.8)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(w * 0.72, h * 0.8, w * 0.24, h * 0.14, 0, 0, 7); ctx.stroke(); ctx.fillStyle = "#f4f0ea"; ctx.fillRect(w * 0.78, h * 0.16, w * 0.14, h * 0.2); ctx.strokeStyle = "#e8502a"; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(w * 0.8, h * 0.36, w * 0.045, h * 0.02, 0, 0, 7); ctx.stroke();
    const u = i / 7; [[0.3, "#2f7ad0"], [0.48, "#f0a83a"], [0.62, "#2f7ad0"]].forEach(([x, c], k) => { const y = h * (0.74 - (k === 1 ? Math.sin(u * 3.14) * 0.14 : 0)); ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(w * x, y, h * 0.06, h * 0.12, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#8a5a3a"; ctx.beginPath(); ctx.arc(w * x, y - h * 0.17, h * 0.05, 0, 7); ctx.fill(); ctx.strokeStyle = "#8a5a3a"; ctx.lineWidth = h * 0.035; ctx.beginPath(); ctx.moveTo(w * x, y - h * 0.08); ctx.lineTo(w * x + h * 0.1, y - h * (k === 1 ? 0.28 : 0.12)); ctx.stroke(); });
    ctx.fillStyle = "#e8782a"; ctx.beginPath(); ctx.arc(w * (0.5 + u * 0.3), h * (0.42 - Math.sin(u * 3.14) * 0.3 + u * 0.1), h * 0.045, 0, 7); ctx.fill(); panel(ctx, w * 0.03, h * 0.84, w * 0.42, h * 0.12, "rgba(12,16,30,0.9)"); letter(ctx, "TUCSON 88  FRESNO 87", w * 0.24, h * 0.905, h * 0.065, { font: FONT_UI, weight: 800, color: "#fff", max: w * 0.38 });
  } },
  bout: { fps: 4, draw(ctx, w, h, i) {
    wash(ctx, w, h, ["#0c0a18", "#2a1830", "#d8d0c4", "#a8a0a0"]); ctx.lineWidth = 6; ["#d8344a", "#f4f0ea", "#3a7ad8"].forEach((c, k) => { ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(0, h * (0.42 + k * 0.1)); ctx.lineTo(w, h * (0.42 + k * 0.1)); ctx.stroke(); });
    [[0.4, "#d8344a", 1], [0.6, "#3a7ad8", -1]].forEach(([x, c, s], k) => { const jab = (i + k * 4) % 8 < 2 ? 1 : 0; const cx = w * (x + s * 0.02 * Math.sin(i)); ctx.fillStyle = "#b07a52"; ctx.beginPath(); ctx.ellipse(cx, h * 0.6, h * 0.09, h * 0.17, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(cx, h * 0.36, h * 0.07, 0, 7); ctx.fill(); ctx.fillStyle = c; ctx.fillRect(cx - h * 0.09, h * 0.7, h * 0.18, h * 0.13); ctx.beginPath(); ctx.arc(cx + s * h * (0.13 + jab * 0.2), h * (0.46 - jab * 0.06), h * 0.055, 0, 7); ctx.fill(); });
    letter(ctx, "ROUND 9 OF PROBABLY", w / 2, h * 0.1, h * 0.09, { font: FONT_UI, weight: 800, color: "#ffd98a", max: w * 0.9 });
  } },
};

/** A moving picture on the big wall. `art`: play | race | hoops | bout. */
define("csGame", (p, { w = 9, h = 3, y = 3.5, art = "play" }) => {
  p.grounding = 0; p.box(w + 0.14, h + 0.14, 0.12, { at: [0, y, 0.06], color: 0x0a0a12, mat: "gloss", bevel: 0.03 });
  const f = FILMS[art]; film(p, w, h, { key: `cs-game-${art}-${(w / h).toFixed(2)}`, at: [0, y, 0.13], res: w > 6 ? 960 : 384, cols: 2, rows: 4, boost: 1, ...f });
  p.box(w, 0.03, 0.03, { at: [0, y - h / 2 - 0.1, 0.12], color: 0x4ab8ff, mat: "glow", boost: 1.6, bevel: 0 }); p.halo({ at: [0, y - h * 0.3, 0.9], color: 0x9ad8ff, size: w * 0.9, alpha: 0.1 });
}, { solid: [4, 0.4] });

/** Centre-hung scoreboard: four tipped faces, a lit ring, and the house crest on its roof. */
define("csScoreboard", (p, { y = 4.3 }) => {
  p.grounding = 0; p.shadow = false; const W = 1.5;
  const face = { key: "cs-board", res: 320, boost: 1.15 }; const draw = (ctx, w, h, i) => {
    wash(ctx, w, h, ["#0c1830", "#060a16"]); const f = { font: FONT_UI, weight: 800 }; letter(ctx, "HOUSE", w * 0.24, h * 0.16, h * 0.14, { ...f, color: "#ffd98a" }); letter(ctx, "GUESTS", w * 0.76, h * 0.16, h * 0.14, { ...f, color: "#8ad0ff", max: w * 0.4 });
    panel(ctx, w * 0.05, h * 0.28, w * 0.38, h * 0.38, "#000"); panel(ctx, w * 0.57, h * 0.28, w * 0.38, h * 0.38, "#000"); letter(ctx, "998", w * 0.24, h * 0.49, h * 0.34, { ...f, color: "#ffb03a", glow: "#ff7a1a" }); letter(ctx, "3", w * 0.76, h * 0.49, h * 0.34, { ...f, color: "#ff5a4a", glow: "#ff2a1a" });
    if (i % 2 === 0) { ctx.fillStyle = "#fff"; ctx.fillRect(w * 0.488, h * 0.4, w * 0.024, w * 0.024); ctx.fillRect(w * 0.488, h * 0.53, w * 0.024, w * 0.024); }
    ctx.fillStyle = i % 4 < 2 ? "#d2304a" : "#2f6ad0"; ctx.fillRect(0, h * 0.75, w, h * 0.25); letter(ctx, ["MAKE SOME NOISE", "MAKE SOME NOISE", "ANY PERIOD", "HOUSE BALL", "HOUSE BALL", "STILL HOUSE BALL", "NO REFUNDS", "NO REFUNDS"][i], w / 2, h * 0.885, h * 0.15, { ...f, color: "#fff", max: w * 0.9 });
  };
  p.cyl(W * 0.5, W * 0.72, 0.84, { at: [0, y, 0], rot: [0, Math.PI / 4, 0], color: 0x0e0d16, mat: "gloss", seg: 4 });
  p.radial(4, 0, (i) => p.group({ at: [0, y, W * 0.448], rot: [-0.17, 0, 0] }, () => (i ? p.picture(1.3, 0.72, { ...face, draw }) : film(p, 1.3, 0.72, { ...face, cols: 2, rows: 4, fps: 1.6, draw }))));
  p.disc(0.74, { at: [0, y + 0.43, 0], color: 0x14213a, mat: "gloss", seg: 40 }); p.torus(0.74, 0.03, { at: [0, y + 0.43, 0], rot: [Math.PI / 2, 0, 0], color: 0xffc24a, mat: "glow", boost: 1.5, seg: 48 });
  p.picture(1.36, 1.36, { key: "cs-crest", at: [0, y + 0.445, 0], rot: [-Math.PI / 2, 0, 0], res: 256, transparent: true, draw: (ctx, w) => { ctx.strokeStyle = "#ffc24a"; ctx.lineWidth = 5; for (const k of [0.46, 0.36]) { ctx.beginPath(); ctx.arc(w / 2, w / 2, w * k, 0, 7); ctx.stroke(); } ctx.fillStyle = "#a8582a"; ctx.beginPath(); ctx.ellipse(w / 2, w * 0.5, w * 0.27, w * 0.17, -0.4, 0, 7); ctx.fill(); ctx.save(); ctx.translate(w / 2, w * 0.5); ctx.rotate(-0.4); ctx.strokeStyle = "#fff6e0"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-w * 0.12, 0); ctx.lineTo(w * 0.12, 0); for (let i = -2; i < 3; i += 1) { ctx.moveTo(i * w * 0.045, -w * 0.035); ctx.lineTo(i * w * 0.045, w * 0.035); } ctx.stroke(); ctx.restore(); } });
  p.mirror((k) => p.post(0.012, 2.2, { at: [k * 0.5, y + 0.4, 0], color: PAL.steel, mat: "metal", seg: 5 }));
  p.torus(1.02, 0.045, { at: [0, y - 0.5, 0], rot: [Math.PI / 2, 0, 0], color: 0x15131c, mat: "brushed", seg: 40 }); p.torus(1.02, 0.024, { at: [0, y - 0.45, 0], rot: [Math.PI / 2, 0, 0], color: 0x4ab8ff, mat: "glow", boost: 1.7, seg: 48 });
  p.halo({ at: [0, y - 0.4, 0], color: 0x8ac8ff, size: 3, alpha: 0.14 }); p.light({ at: [0, y - 1, 0.6], color: 0xcfe6ff, intensity: 7, distance: 7, halo: 0 });
});

/** Strings of pennants between two points overhead, `len` long on X. */
define("csPennants", (p, { len = 8, y = 4, sag = 0.4, tones = [0xd22f46, 0xf0b83a, 0x2f6ad0, 0xf4f0ea] }) => {
  p.grounding = 0; p.shadow = false; const n = Math.round(len * 2.4); const at = (u) => [-len / 2 + u * len, y - Math.sin(u * Math.PI) * sag, 0];
  p.tube([0, 0.25, 0.5, 0.75, 1].map(at), 0.009, { color: 0xf4ead4, mat: "matte", seg: 4, steps: 24 });
  for (let i = 0; i < n; i += 1) { const [x, h] = at((i + 0.5) / n); p.extrude([[-0.12, 0], [0.12, 0], [0, -0.34]], 0.012, { at: [x, h, 0], rot: [0.15 * Math.sin(i * 2), 0.2 * Math.sin(i), 0], color: tones[i % tones.length], mat: "satin" }); }
});

/** Snack cart: hot dogs turning, popcorn piled, cheese under pressure. */
define("csSnackCart", (p) => {
  p.block(1.7, 0.8, 0.72, { at: [0, 0.14, 0], color: 0xc22a3e, grad: 0x8a1a2c, mat: "lacquer", bevel: 0.05 }); p.box(1.8, 0.06, 0.82, { at: [0, 0.97, 0], color: PAL.chrome, mat: "brushed", bevel: 0.02 });
  p.mirror((s) => { p.torus(0.26, 0.03, { at: [s * 0.6, 0.27, 0.4], color: PAL.goldDeep, mat: "metal", seg: 24 }); p.radial(1, 0, () => { for (let i = 0; i < 4; i += 1) p.box(0.5, 0.02, 0.02, { at: [s * 0.6, 0.27, 0.4], rot: [0, 0, (i * Math.PI) / 4], color: PAL.goldDeep, mat: "metal", bevel: 0 }); }); p.post(0.02, 1.05, { at: [s * 0.82, 0.98, -0.34], color: PAL.chrome, mat: "metal", seg: 6 }); p.post(0.02, 0.9, { at: [s * 0.82, 0.98, 0.34], color: PAL.chrome, mat: "metal", seg: 6 }); });
  p.group({ at: [0, 1.94, 0], rot: [0.14, 0, 0] }, () => { for (let i = 0; i < 9; i += 1) p.box(0.21, 0.04, 0.95, { at: [-0.84 + i * 0.21, 0, 0], color: i % 2 ? 0xf6ecd8 : 0xc22a3e, mat: "satin", bevel: 0.01 }); for (let i = 0; i < 9; i += 1) p.cyl(0.105, 0.105, 0.04, { at: [-0.84 + i * 0.21, 0, 0.475], color: i % 2 ? 0xf6ecd8 : 0xc22a3e, mat: "satin", seg: 12 }); });
  p.box(0.56, 0.5, 0.44, { at: [-0.5, 1.25, 0], color: 0xdff4f8, mat: "glass", bevel: 0 }); for (let i = 0; i < 26; i += 1) p.blobby(0.055, { at: [-0.7 + p.rand() * 0.42, 1.04 + p.rand() * 0.2, -0.14 + p.rand() * 0.3], color: i % 4 ? 0xfff0c0 : 0xf0c860, mat: "matte", detail: 0 });
  p.move({ at: [0.32, 1.12, 0.02] }, (m) => { for (let i = 0; i < 5; i += 1) m.capsule(0.035, 0.26, { at: [0, Math.sin((i / 5) * 6.28) * 0.14, Math.cos((i / 5) * 6.28) * 0.14], rot: [0, 0, Math.PI / 2], color: 0xb0482a, mat: "gloss", seg: 8 }); }, (o, t) => { o.rotation.x = t * 0.7; }); p.mirror((s) => p.box(0.02, 0.4, 0.4, { at: [0.32 + s * 0.22, 1.17, 0.02], color: PAL.steel, mat: "brushed", bevel: 0.01 }));
  [0xf0b83a, 0xd22f46].forEach((c, i) => { p.cyl(0.045, 0.05, 0.19, { at: [0.64 + i * 0.12, 1.1, 0.24], color: c, mat: "gloss", seg: 10 }); p.cone(0.03, 0.08, { at: [0.64 + i * 0.12, 1.23, 0.24], color: c, mat: "gloss", seg: 8 }); });
  p.picture(1.3, 0.3, { key: "cs-snack", at: [0, 0.68, 0.365], res: 320, boost: 1.1, draw: (ctx, w, h) => { wash(ctx, w, h, ["#ffe2a0", "#f0a83a"]); letter(ctx, "NACHOS, ETC.", w / 2, h * 0.54, h * 0.62, { font: FONT_UI, weight: 800, color: "#8a1428", max: w * 0.92 }); } }); p.halo({ at: [0, 1.5, 0.4], color: 0xffd9a0, size: 1.9, alpha: 0.22 }); p.light({ at: [0, 1.8, 0.8], color: 0xffd9a0, intensity: 3, distance: 3.5, halo: 0 });
}, { solid: [1.8, 0.8] });

// ── High limit ──

/** Court piece: a black pool as still as glass, one island, one old bonsai. */
define("csBonsaiCourt", (p, { w = 3.4, d = 2.6 }) => {
  p.block(w, 0.34, d, { color: 0x120e16, mat: "lacquer", bevel: 0.05 }); p.box(w + 0.05, 0.03, d + 0.05, { at: [0, 0.08, 0], color: 0xffc27a, mat: "glow", boost: 1.3, bevel: 0 }); p.box(w - 0.24, 0.02, d - 0.24, { at: [0, 0.35, 0], color: 0x0c2226, mat: "lacquer", bevel: 0 });
  p.mirror((s) => { p.box(0.12, 0.06, d, { at: [s * (w / 2 - 0.06), 0.37, 0], color: PAL.goldDeep, mat: "metal", bevel: 0.02 }); p.box(w, 0.06, 0.12, { at: [0, 0.37, s * (d / 2 - 0.06)], color: PAL.goldDeep, mat: "metal", bevel: 0.02 }); });
  // Raked sand island with stones.
  p.lathe([[0.95, 0], [0.92, 0.07], [0.7, 0.1], [0.001, 0.11]], { at: [0.1, 0.35, -0.1], scale: [1.15, 1, 0.8], color: 0xd8cbb0, mat: "matte", seg: 36 }); for (const r of [0.5, 0.64, 0.78]) p.torus(r, 0.012, { at: [0.1, 0.45, -0.1], rot: [Math.PI / 2, 0, 0], scale: [1.15, 0.8, 1], color: 0xb8a888, mat: "matte", seg: 40, tubeSeg: 4 });
  for (const [x, z, r] of [[0.7, 0.24, 0.17], [0.92, 0.1, 0.1], [-0.72, 0.16, 0.13]]) p.blobby(r, { at: [x, 0.46, z], scale: [1.2, 0.8, 1], color: 0x4a4650, grad: 0x7a7480, mat: "matte", detail: 1 });
  p.blobby(0.44, { at: [0, 0.46, -0.16], scale: [1.2, 0.5, 0.9], color: 0x24482c, grad: 0x5a8a3c, mat: "matte", detail: 2 });
  p.tube([[0, 0.5, -0.15], [0.16, 0.8, -0.1], [-0.12, 1.1, -0.18], [0.12, 1.4, -0.14], [0.02, 1.72, -0.16]], 0.105, { color: 0x4a2c1c, mat: "matte", seg: 9, steps: 26 }); for (const [a, r] of [[0.2, 0.26], [2.2, 0.24], [4.1, 0.28]]) p.tube([[0, 0.62, -0.15], [Math.cos(a) * r * 0.6, 0.55, -0.15 + Math.sin(a) * r * 0.6], [Math.cos(a) * r * 1.3, 0.46, -0.15 + Math.sin(a) * r * 1.3]], 0.05, { color: 0x4a2c1c, mat: "matte", seg: 6, steps: 8 });
  const cloud = (x, y, z, r) => { p.tube([[0, y - 0.2, -0.15], [x * 0.5, y - 0.12, z * 0.5 - 0.08], [x, y - 0.06, z]], 0.04, { color: 0x4a2c1c, mat: "matte", seg: 6, steps: 8 }); for (let i = 0; i < 7; i += 1) { const a = (i / 6) * 6.28; const k = i === 6 ? 0 : 1; p.blobby(r * (k ? 0.5 : 0.66), { at: [x + Math.cos(a) * r * 0.62 * k, y + (k ? 0 : r * 0.24), z + Math.sin(a) * r * 0.5 * k], scale: [1, 0.62, 1], color: 0x8a2a50, grad: i % 2 ? 0xffb0c8 : 0xf27aa0, mat: "leaf", detail: 2 }); } };
  cloud(0.72, 1.32, 0.02, 0.36); cloud(-0.72, 1.12, -0.06, 0.38); cloud(0.36, 1.68, -0.3, 0.3); cloud(-0.3, 1.62, 0.06, 0.32); cloud(0.02, 1.96, -0.16, 0.36);
  for (let i = 0; i < 22; i += 1) p.box(0.05, 0.004, 0.035, { at: [(p.rand() - 0.5) * (w - 0.5), 0.368, (p.rand() - 0.5) * (d - 0.5)], rot: [0, p.rand() * 6, 0], color: 0xffb8cc, mat: "satin", bevel: 0 });
  // Floating candles drift a little; the reflection does the rest.
  [[-1.2, 0.8], [-0.7, 0.98], [1.2, 0.86], [1.32, -0.7], [-1.3, -0.6]].forEach(([x, z], i) => p.move({ at: [x, 0.37, z] }, (m) => { m.cyl(0.09, 0.06, 0.04, { at: [0, 0.02, 0], color: 0xf4e0d0, mat: "satin", seg: 14 }); m.sphere(0.028, { at: [0, 0.075, 0], scale: [0.7, 1.5, 0.7], color: 0xffd08a, mat: "glow", boost: 2, seg: 8 }); m.halo({ at: [0, 0.09, 0], color: 0xffb05a, size: 0.8, alpha: 0.4, flicker: 0.25 }); }, (o, t) => { o.position.x = Math.sin(t * 0.3 + i * 2) * 0.09; o.position.z = Math.cos(t * 0.23 + i) * 0.07; }));
  p.light({ at: [0.2, 2.9, 1], color: 0xffd2c0, intensity: 8, distance: 6, halo: 0 });
}, { solid: [3.4, 2.6] });

/** Rain of cut crystal hung in a slow spiral. `r` wide, lowest drop at `y`. */
define("csCrystalRain", (p, { r = 1.6, y = 3.4, n = 26, c = 0xffe4c0 }) => {
  p.grounding = 0; p.shadow = false; for (const k of [1, 0.55]) p.torus(r * k, 0.011, { at: [0, y + 1.6, 0], rot: [Math.PI / 2, 0, 0], color: PAL.goldDeep, mat: "metal", seg: 48, tubeSeg: 5 });
  for (let i = 0; i < n; i += 1) {
    const u = i / n; const a = u * 6.2832 * 3; const k = r * (0.25 + 0.75 * u); const low = y + (1 - u) * 0.2 + u * 1.1 + ((i * 7) % 5) * 0.05; const x = Math.cos(a) * k; const z = Math.sin(a) * k;
    p.post(0.004, y + 1.6 - low, { at: [x, low, z], color: 0xe8dcc8, mat: "metal", seg: 3 });
    for (let j = 0; j < 4; j += 1) p.sphere(j ? 0.032 : 0.055, { at: [x, low + j * 0.17, z], scale: [0.75, j ? 1 : 1.6, 0.75], color: j ? 0xf4f0ff : c, mat: j % 2 ? "glass" : "glow", boost: j ? 0.9 : 1.35, seg: j ? 5 : 6 });
  }
  p.halo({ at: [0, y + 0.7, 0], color: c, size: r * 2, alpha: 0.14 });
});

/** Museum plinth and glass, spotlit: the only B4 the machine ever let go. */
define("csRelic", (p) => {
  p.block(0.84, 0.14, 0.84, { color: 0x15101a, mat: "lacquer", bevel: 0.03 }); p.block(0.66, 0.9, 0.66, { at: [0, 0.12, 0], color: 0x1c1620, mat: "lacquer", bevel: 0.03 }); p.box(0.76, 0.07, 0.76, { at: [0, 1.04, 0], color: PAL.gold, mat: "metal", bevel: 0.02 });
  p.box(0.44, 0.08, 0.44, { at: [0, 1.11, 0], color: 0x6b1430, mat: "fabric", bevel: 0.03 }); p.group({ at: [0, 1.15, 0], rot: [-0.12, 0.2, 0] }, () => b4Bag(p, 1.05)); p.box(0.62, 0.62, 0.62, { at: [0, 1.4, 0], color: 0xdcf4f8, mat: "glass", bevel: 0 });
  p.mirror((s) => { for (const z of [-0.31, 0.31]) p.box(0.022, 0.64, 0.022, { at: [s * 0.31, 1.4, z], color: PAL.gold, mat: "metal", bevel: 0 }); }); p.box(0.68, 0.04, 0.68, { at: [0, 1.73, 0], color: 0x5a3c18, mat: "matte", bevel: 0.015 }); p.sphere(0.03, { at: [0, 1.68, 0], color: 0xfff2d8, mat: "glow", boost: 2, seg: 8 });
  p.picture(0.5, 0.26, { key: "cs-relic", at: [0, 0.68, 0.335], res: 160, lit: true, finish: { roughness: 0.3, metalness: 0.3 }, draw: (ctx, w, h) => { wash(ctx, w, h, ["#e8c070", "#b8863a"]); letter(ctx, "B4", w / 2, h * 0.28, h * 0.34, { color: "#24140a" }); letter(ctx, "circa 1999, unopened", w / 2, h * 0.58, h * 0.15, { color: "#24140a", max: w * 0.9 }); letter(ctx, "On loan. Do not tell Joe.", w / 2, h * 0.8, h * 0.15, { color: "#24140a", max: w * 0.9 }); } });
  p.halo({ at: [0, 1.4, 0.2], color: 0xffe0b0, size: 1.7, alpha: 0.3 });
}, { solid: [0.9, 0.9] });

/** Pyramid of coupes, poured from the top and never quite full. */
define("csChampagne", (p) => {
  p.lathe([[0.001, 0], [0.5, 0], [0.48, 0.05], [0.12, 0.12], [0.1, 0.7], [0.62, 0.8], [0.62, 0.86], [0.001, 0.86]], { color: 0x15101a, mat: "lacquer", seg: 32 }); p.torus(0.62, 0.02, { at: [0, 0.83, 0], rot: [Math.PI / 2, 0, 0], color: PAL.gold, mat: "metal", seg: 36 });
  [[7, 0.42], [6, 0.24], [3, 0.1], [1, 0]].forEach(([n, r], tier) => { for (let i = 0; i < n; i += 1) { const a = (i / n) * 6.28 + tier * 0.4; const at = [Math.cos(a) * r, 0.86 + tier * 0.2, Math.sin(a) * r]; p.lathe([[0.05, 0], [0.012, 0.015], [0.01, 0.1], [0.06, 0.14], [0.085, 0.19]], { at, color: 0xf0f4ff, mat: "glass", seg: 12 }); p.cyl(0.07, 0.04, 0.035, { at: [at[0], at[1] + 0.16, at[2]], color: 0xffd98a, mat: "glow", boost: 0.8, seg: 10 }); } });
  p.halo({ at: [0, 1.3, 0.2], color: 0xffe0a0, size: 1.5, alpha: 0.3 });
}, { solid: [1.2, 1.2] });

// ── Foundation Room ──

/** Low cloud of lanterns over a lounge: silk drums and pierced brass globes at every height. */
define("csLanternCloud", (p, { w = 4, d = 1.5, y = 3.4, n = 10, tones = [0xff7a3a, 0xffa84a, 0xd8405a] }) => {
  p.grounding = 0; p.shadow = false;
  for (let i = 0; i < n; i += 1) {
    const at = [(((i * 0.618) % 1) - 0.5) * w, y + ((i * 3) % 5) * 0.14, ((i + 0.5) / n - 0.5) * d]; const c = tones[i % tones.length];
    if (i % 3) silkLantern(p, at, { r: 0.12 + (i % 4) * 0.025, h: 0.22 + (i % 4) * 0.045, c, cord: 1.4 });
    else p.group({ at }, () => {
      p.sphere(0.13, { color: 0xffc070, mat: "glow", boost: 1.15, seg: 10 }); for (let k = 0; k < 6; k += 1) p.torus(0.17, 0.012, { rot: [0, (k / 6) * Math.PI, 0], color: PAL.goldDeep, mat: "metal", seg: 14, tubeSeg: 3 }); for (const h of [-0.08, 0.08]) p.torus(0.152, 0.012, { at: [0, h, 0], rot: [Math.PI / 2, 0, 0], color: PAL.goldDeep, mat: "metal", seg: 14, tubeSeg: 3 });
      p.lathe([[0.07, 0.15], [0.03, 0.24], [0.012, 0.3]], { color: PAL.gold, mat: "metal", seg: 10 }); p.post(0.006, 1.4, { at: [0, 0.28, 0], color: PAL.goldDeep, mat: "metal", seg: 4 }); p.cone(0.03, 0.12, { at: [0, -0.23, 0], rot: [Math.PI, 0, 0], color: PAL.gold, mat: "metal", seg: 8 });
    });
    if (i % 2) p.halo({ at, color: c, size: 1.4, alpha: 0.3 });
  }
  p.light({ at: [0, y - 0.4, 0.3], color: 0xff9a50, intensity: 5, distance: 5.5, halo: 0 });
});

/** Carved frame hung with strips of silk that breathe a little. */
define("csSilkScreen", (p, { w = 3, h = 2.1, c = 0x9a2440, c2 = 0xe0963c }) => {
  const wood = { color: 0x3a1a10, mat: "gloss" };
  p.mirror((s) => { p.block(0.12, h, 0.14, { at: [s * (w / 2), 0, 0], ...wood, bevel: 0.03 }); p.block(0.26, 0.1, 0.5, { at: [s * (w / 2), 0, 0], ...wood, bevel: 0.03 }); p.lathe([[0.001, 0], [0.07, 0.02], [0.09, 0.09], [0.03, 0.14], [0.05, 0.2], [0.001, 0.28]], { at: [s * (w / 2), h, 0], color: PAL.gold, mat: "metal", seg: 12 }); });
  p.box(w + 0.3, 0.12, 0.16, { at: [0, h - 0.04, 0], ...wood, bevel: 0.03 }); for (let i = 0; i < 9; i += 1) p.torus(0.075, 0.014, { at: [-w / 2 + ((i + 0.5) / 9) * w, h - 0.2, 0], color: PAL.goldDeep, mat: "metal", seg: 14, tubeSeg: 5 });
  const n = Math.round(w / 0.34);
  for (let g = 0; g < 2; g += 1) p.move({ at: [0, h - 0.1, 0] }, (m) => { for (let i = g; i < n; i += 2) { const x = -w / 2 + ((i + 0.5) / n) * w; for (let k = 0; k < 3; k += 1) m.tube([[x + (k - 1) * 0.09, 0, k % 2 ? 0.05 : 0], [x + (k - 1) * 0.1, -0.8, k % 2 ? 0.07 : 0.02], [x + (k - 1) * 0.11, -h + 0.2, k % 2 ? 0.05 : 0]], 0.062, { color: g ? c2 : c, mat: "satin", seg: 6, steps: 6 }); } }, (o, t) => { o.rotation.x = Math.sin(t * 0.8 + g * 2) * 0.025; o.rotation.z = Math.sin(t * 0.5 + g) * 0.008; });
}, { solid: [3, 0.5] });

/** Bronze censer on three legs; smoke climbs from it in slow curls. */
define("csCenser", (p, { s = 1 }) => p.group({ scale: s }, () => {
  p.block(0.62, 0.1, 0.62, { color: 0x2a140c, mat: "gloss", bevel: 0.02 }); p.radial(3, 0.2, () => p.tube([[0, 0.1, 0.06], [0, 0.26, 0.1], [0, 0.42, 0.02]], 0.035, { color: PAL.goldDeep, mat: "metal", seg: 6, steps: 8 }));
  p.lathe([[0.001, 0.36], [0.2, 0.38], [0.3, 0.52], [0.28, 0.66], [0.22, 0.7], [0.26, 0.74], [0.24, 0.8], [0.12, 0.92], [0.05, 0.98], [0.07, 1.04], [0.001, 1.1]], { color: 0x9a6428, mat: "metal", seg: 24 }); p.mirror((k) => p.torus(0.1, 0.022, { at: [k * 0.32, 0.6, 0], color: PAL.gold, mat: "metal", seg: 14 })); p.radial(6, 0.2, () => p.sphere(0.03, { at: [0, 0.84, 0], color: 0xff7a2a, mat: "glow", boost: 1.8, seg: 6 }));
  for (let i = 0; i < 6; i += 1) p.move({ at: [0, 1.05, 0] }, (m) => m.halo({ color: 0xd8c0d0, size: 0.75, alpha: 0.2 }), (o, t) => { const u = (t * 0.1 + i / 6) % 1; o.position.set(Math.sin(u * 7 + i) * 0.2 * u, u * 2.1, Math.cos(u * 5) * 0.1 * u); });
  p.halo({ at: [0, 0.85, 0.2], color: 0xff8a3a, size: 1.1, alpha: 0.3, flicker: 0.2 });
}), { solid: [0.7, 0.7] });

/** Three prayer wheels in a carved frame, turned by whoever is behind. */
define("csPrayerWheels", (p, { n = 3 }) => {
  const W = n * 0.56 + 0.2; p.block(W + 0.2, 0.14, 0.62, { color: 0x3a1c10, mat: "gloss", bevel: 0.03 });
  p.mirror((s) => { p.block(0.13, 1.6, 0.2, { at: [s * (W / 2), 0.12, 0], color: 0x6a2418, mat: "gloss", bevel: 0.03 }); p.sphere(0.08, { at: [s * (W / 2), 1.86, 0], color: PAL.gold, mat: "metal", seg: 12 }); }); p.box(W + 0.5, 0.12, 0.34, { at: [0, 1.7, 0], color: 0x6a2418, mat: "gloss", bevel: 0.03 }); p.extrude([[-W / 2 - 0.4, 0], [W / 2 + 0.4, 0], [W / 2 + 0.1, 0.2], [-W / 2 - 0.1, 0.2]], 0.5, { at: [0, 1.75, 0], color: 0x2a5a4a, mat: "gloss", bevel: 0.02 });
  for (let i = 0; i < n; i += 1) p.move({ at: [(i - (n - 1) / 2) * 0.56, 0.9, 0] }, (m) => {
    m.cyl(0.21, 0.21, 0.72, { color: 0xa8702a, mat: "metal", seg: 24 }); for (const y of [-0.36, -0.12, 0.12, 0.36]) m.torus(0.215, 0.022, { at: [0, y, 0], rot: [Math.PI / 2, 0, 0], color: PAL.goldLight, mat: "metal", seg: 20, tubeSeg: 4 });
    m.radial(8, 0.212, (k) => { m.box(0.07, 0.13, 0.02, { at: [0, 0.24, 0], color: k % 2 ? 0xb3263e : 0x1f6a70, mat: "gloss", bevel: 0 }); m.box(0.07, 0.13, 0.02, { at: [0, -0.24, 0], color: k % 2 ? 0x1f6a70 : 0xb3263e, mat: "gloss", bevel: 0 }); m.box(0.03, 0.14, 0.025, { color: PAL.goldLight, mat: "metal", bevel: 0 }); }); m.post(0.03, 0.5, { at: [0, -0.7, 0], color: 0x3a1c10, mat: "gloss", seg: 6 });
  }, (o, t) => { o.rotation.y = t * (0.5 + i * 0.22); });
  p.halo({ at: [0, 1, 0.5], color: 0xffb05a, size: 2, alpha: 0.18 });
}, { solid: [2.1, 0.7] });

/** Bare gilded tree hung with paper wishes, most of them numbers. */
define("csWishTree", (p) => {
  p.cyl(0.5, 0.42, 0.42, { at: [0, 0.21, 0], color: 0x2a1420, mat: "lacquer", seg: 28 }); p.torus(0.5, 0.03, { at: [0, 0.41, 0], rot: [Math.PI / 2, 0, 0], color: PAL.gold, mat: "metal", seg: 32 }); p.cyl(0.46, 0.46, 0.02, { at: [0, 0.41, 0], color: 0x24482c, mat: "matte", seg: 24 });
  p.tube([[0, 0.4, 0], [0.08, 0.9, 0.02], [-0.04, 1.4, 0]], 0.085, { color: PAL.goldDeep, mat: "metal", seg: 8 });
  for (let i = 0; i < 9; i += 1) { const a = (i / 9) * 6.28; const r = 0.55 + (i % 3) * 0.14; const y = 1.6 + ((i * 4) % 5) * 0.13; p.tube([[0, 1.1 + (i % 3) * 0.12, 0], [Math.cos(a) * r * 0.5, 1.45 + (i % 2) * 0.1, Math.sin(a) * r * 0.5], [Math.cos(a) * r, y, Math.sin(a) * r]], 0.026, { color: PAL.gold, mat: "metal", seg: 5, steps: 8 }); p.sphere(0.035, { at: [Math.cos(a) * r, y, Math.sin(a) * r], color: 0xffd08a, mat: "glow", boost: 1.6, seg: 7 }); }
  for (let g = 0; g < 3; g += 1) p.move({}, (m) => { for (let i = g; i < 27; i += 3) { const a = (i / 27) * 6.28; const r = 0.3 + ((i * 5) % 7) * 0.06; const y = 1.32 + ((i * 3) % 5) * 0.07; m.box(0.07, 0.24, 0.004, { at: [Math.cos(a) * r, y, Math.sin(a) * r], rot: [0, i, 0], color: [0xd8344a, 0xf4ead4, 0xffc24a, 0x2fa6a0][i % 4], mat: "satin", bevel: 0 }); } }, (o, t) => { o.rotation.set(Math.sin(t * 0.9 + g * 2) * 0.03, Math.sin(t * 0.5 + g) * 0.05, 0); });
  p.halo({ at: [0, 1.6, 0.3], color: 0xffb870, size: 2.2, alpha: 0.22 });
}, { solid: [1, 1] });

// ── Back of house ──

/** Garment conveyor: a motor, a loop of rail, and every uniform in the building going round. */
define("csConveyor", (p, { a = 3.4, r = 0.42, n = 18 }) => {
  p.grounding = 0.4; const Y = 2.02; const track = loop(a, r, Y);
  p.tube(track, 0.035, { closed: true, color: PAL.steel, mat: "brushed", steps: 90, seg: 6 }); p.tube(track.map(([x, y, z]) => [x, y + 0.12, z]), 0.018, { closed: true, color: PAL.goldDeep, mat: "metal", steps: 90, seg: 5 });
  for (const x of [-a, 0, a]) { p.block(0.1, Y + 0.1, 0.1, { at: [x, 0, 0], color: 0xd9a13a, mat: "satin", bevel: 0.015 }); p.box(0.08, 0.06, r * 2 + 0.1, { at: [x, Y + 0.06, 0], color: 0xd9a13a, mat: "satin", bevel: 0.01 }); p.block(0.34, 0.05, 0.6, { at: [x, 0, 0], color: 0x2a2830, mat: "satin", bevel: 0.01 }); }
  p.box(0.5, 0.42, 0.44, { at: [a + 0.1, Y + 0.38, 0], color: 0x2f6f6a, mat: "satin", bevel: 0.04 }); p.cyl(0.13, 0.13, 0.05, { at: [a + 0.1, Y + 0.38, 0.24], rot: [Math.PI / 2, 0, 0], color: PAL.steel, mat: "brushed", seg: 16 });
  const wear = [[0x14121c, 0xf4f0ea], [0x7a1428, 0xe2ac4a], [0xf4f0ea, 0xd8d0c4], [0xff6ab0, 0xffd0e4], [0x1f6a70, 0xf4ead4], [0x3a4a7a, 0xffc24a]];
  for (let i = 0; i < n; i += 1) p.move({}, (m) => {
    const [c, c2] = wear[i % 6]; const dress = i % 6 === 3; m.torus(0.035, 0.007, { at: [0, -0.03, 0], color: PAL.chrome, mat: "metal", seg: 10, tubeSeg: 4 }); m.tube([[0, -0.06, -0.17], [0, -0.02, 0], [0, -0.06, 0.17]], 0.012, { color: PAL.chrome, mat: "metal", seg: 4, steps: 8 });
    m.extrude(dress ? [[-0.15, 0], [0.15, 0], [0.11, -0.3], [0.27, -1.02], [-0.27, -1.02], [-0.11, -0.3]] : [[-0.2, -0.02], [-0.07, 0.03], [0.07, 0.03], [0.2, -0.02], [0.27, -0.44], [0.18, -0.46], [0.19, -0.72], [-0.19, -0.72], [-0.18, -0.46], [-0.27, -0.44]], 0.09, { at: [0, -0.09, 0], rot: [0, Math.PI / 2, 0], color: c, mat: dress ? "gloss" : "fabric", bevel: 0.02 });
    m.box(0.13, 0.36, 0.05, { at: [0, -0.28, 0], color: c2, mat: "fabric", bevel: 0.01 });
  }, (o, t) => { const u = t / 70 + i / n; const L = 4 * a + 2 * Math.PI * r; let d = (u % 1) * L; let x; let z; let turn = 0; if (d < 2 * a) { x = -a + d; z = r; } else if ((d -= 2 * a) < Math.PI * r) { turn = d / r; x = a + Math.sin(turn) * r; z = Math.cos(turn) * r; } else if ((d -= Math.PI * r) < 2 * a) { x = a - d; z = -r; turn = Math.PI; } else { turn = Math.PI + (d - 2 * a) / r; x = -a + Math.sin(turn) * r; z = Math.cos(turn) * r; } o.position.set(x, Y, z); o.rotation.set(Math.sin(t * 1.7 + i) * 0.05, turn, 0); });
}, { solid: [7.8, 1.1] });

/** Fluorescent batten and the light under it. `bad` is the one everybody has reported. */
define("csBatten", (p, { len = 2, y = 3.75, bad = false }) => {
  p.grounding = 0; p.shadow = false; const c = 0xe4f4ff; p.box(len, 0.08, 0.26, { at: [0, y + 0.06, 0], color: 0xc8ccd2, mat: "satin", bevel: 0.02 }); p.mirror((s) => p.post(0.008, 1.6, { at: [s * len * 0.4, y + 0.1, 0], color: PAL.steel, mat: "metal", seg: 4 }));
  p.move({}, (m) => { for (const z of [-0.07, 0.07]) m.cyl(0.026, 0.026, len - 0.1, { at: [0, y - 0.01, z], rot: [0, 0, Math.PI / 2], color: c, mat: "glow", boost: 1.9, seg: 8 }); m.halo({ at: [0, y - 0.1, 0], color: c, size: len * 1.1, alpha: 0.26 }); m.beam({ at: [0, y, 0], r0: 0.3, r1: 1.5, h: y, color: 0xcfe6f4, alpha: 0.05 }); }, (o, t) => { o.visible = !bad || (Math.sin(t * 31) + Math.sin(t * 13.7) > -0.5 && t % 5.3 > 0.7); }, 1);
});

/** Pipework along a wall, `len` on X, with valves, gauges and a joint that leaks steam. */
define("csPipes", (p, { len = 6, y = 2.7, leak = true }) => {
  p.grounding = 0; const runs = [[0, 0.09, 0xb8683a, "metal"], [0.24, 0.06, 0x3f8a6a, "satin"], [0.42, 0.045, 0xd8a03a, "satin"], [-0.22, 0.05, 0xc2ccd2, "brushed"]];
  runs.forEach(([dy, r, c, mat], i) => { p.cyl(r, r, len, { at: [0, y + dy, 0.18 + (i % 2) * 0.05], rot: [0, 0, Math.PI / 2], color: c, mat, seg: 12 }); for (let x = -len / 2 + 0.8 + i * 0.3; x < len / 2; x += 1.9) p.cyl(r + 0.022, r + 0.022, 0.09, { at: [x, y + dy, 0.18 + (i % 2) * 0.05], rot: [0, 0, Math.PI / 2], color: c, mat, seg: 12 }); });
  for (let x = -len / 2 + 0.4; x < len / 2; x += 1.6) p.box(0.05, 0.86, 0.06, { at: [x, y + 0.1, 0.06], color: 0x4a4852, mat: "brushed", bevel: 0.01 });
  const x = len * 0.22; p.torus(0.12, 0.02, { at: [x, y, 0.38], color: 0xc22a3e, mat: "gloss", seg: 20 }); for (let i = 0; i < 3; i += 1) p.box(0.22, 0.02, 0.02, { at: [x, y, 0.38], rot: [0, 0, i * 1.05], color: 0xc22a3e, mat: "gloss", bevel: 0 }); p.cyl(0.02, 0.02, 0.16, { at: [x, y, 0.3], rot: [Math.PI / 2, 0, 0], color: PAL.steel, mat: "metal", seg: 6 });
  p.cyl(0.1, 0.1, 0.05, { at: [-len * 0.2, y + 0.02, 0.32], rot: [Math.PI / 2, 0, 0], color: 0xf4f0ea, mat: "satin", seg: 18 }); p.torus(0.1, 0.014, { at: [-len * 0.2, y + 0.02, 0.35], color: PAL.goldDeep, mat: "metal", seg: 20 }); p.box(0.012, 0.08, 0.01, { at: [-len * 0.2 + 0.02, y + 0.04, 0.352], rot: [0, 0, -0.9], color: 0xc22a3e, bevel: 0 });
  if (leak) for (let i = 0; i < 5; i += 1) p.move({ at: [x + 0.4, y - 0.05, 0.25] }, (m) => m.halo({ color: 0xdfeaf0, size: 0.6, alpha: 0.26 }), (o, t) => { const u = (t * 0.55 + i / 5) % 1; o.position.set(u * 0.35, u * 0.5 - 0.25 * u * (1 - u), u * 0.7); });
});

/** Maintenance decking laid over a wide wall top: chequer plate, a painted edge, the odd plate that never matched. */
define("csRoofDeck", (p, { w = 4, d = 4 }) => {
  p.grounding = 0; const nx = Math.round(w / 1.2); const nz = Math.round(d / 1.2); const [sx, sz] = [w / nx, d / nz];
  for (let i = 0; i < nx; i += 1) for (let k = 0; k < nz; k += 1) {
    const x = -w / 2 + (i + 0.5) * sx; const z = -d / 2 + (k + 0.5) * sz; const odd = (i * 7 + k * 5) % 11;
    p.box(sx - 0.05, 0.05, sz - 0.05, { at: [x, 0.03, z], color: odd === 3 ? 0x8f6444 : odd === 8 ? 0x4a6e7a : (i + k) % 2 ? 0x868e98 : 0x767e8a, mat: "satin", bevel: 0 });
    for (const q of [-0.3, 0, 0.3]) p.box(sx * 0.7, 0.012, 0.035, { at: [x, 0.06, z + q * sz], rot: [0, (i + k) % 2 ? 0.5 : -0.5, 0], color: 0xc2cad2, mat: "satin", bevel: 0 });
  }
  p.mirror((s) => p.box(0.07, 0.07, d, { at: [s * w / 2, 0.04, 0], color: 0xe8ae2a, mat: "satin", bevel: 0 })); for (const s of [-1, 1]) p.box(w, 0.07, 0.07, { at: [0, 0.04, s * d / 2], color: 0xe8ae2a, mat: "satin", bevel: 0 });
});

/** What lives on top of a thick service wall: ventilation, conduit, and things somebody put down up there. `len` on X; hang it at the wall's height. */
define("csRoofDuct", (p, { len = 8 }) => {
  p.grounding = 0.3; const zinc = { color: 0xb2bac2, mat: "brushed" }; const seam = { color: 0x868e98, mat: "brushed", bevel: 0 }; const L = len / 2;
  p.box(len, 0.42, 0.62, { at: [0, 0.36, 0], ...zinc, bevel: 0.02 });
  for (let x = -L + 0.02; x < L; x += 1.15) { p.box(0.05, 0.5, 0.7, { at: [x, 0.36, 0], ...seam }); p.mirror((s) => p.box(0.08, 0.16, 0.05, { at: [x + 0.3, 0.08, s * 0.24], ...seam })); }
  // A branch off to one side, a grille, and a hatch in safety yellow.
  p.box(0.52, 0.36, 0.9, { at: [L * 0.42, 0.33, -0.7], ...zinc, bevel: 0.02 }); p.box(0.6, 0.44, 0.05, { at: [L * 0.42, 0.33, -0.36], ...seam });
  p.box(0.78, 0.02, 0.44, { at: [L * 0.05, 0.58, 0], color: 0x2a2e36, bevel: 0 }); for (let i = 0; i < 7; i += 1) p.box(0.04, 0.03, 0.44, { at: [L * 0.05 - 0.33 + i * 0.11, 0.59, 0], rot: [0, 0, 0.5], ...seam });
  p.box(0.56, 0.03, 0.46, { at: [-L * 0.3, 0.585, 0], color: 0xf0b428, mat: "satin", bevel: 0.008 }); p.box(0.16, 0.04, 0.03, { at: [-L * 0.3, 0.61, 0.12], color: 0x2a2e36, bevel: 0 });
  // Extractor with a cowl.
  p.cyl(0.4, 0.44, 0.3, { at: [-L * 0.72, 0.7, 0], ...zinc, seg: 22 }); p.torus(0.41, 0.03, { at: [-L * 0.72, 0.85, 0], rot: [Math.PI / 2, 0, 0], color: 0xd2622a, mat: "satin", seg: 26, tubeSeg: 5 }); p.cyl(0.37, 0.37, 0.02, { at: [-L * 0.72, 0.82, 0], color: 0x1c2028, mat: "matte", seg: 22 });
  for (let i = 0; i < 5; i += 1) p.box(0.34, 0.012, 0.13, { at: [-L * 0.72 + Math.cos(i * 1.257) * 0.17, 0.85, Math.sin(i * 1.257) * 0.17], rot: [0.3, -i * 1.257, 0], color: 0x9aa4ae, mat: "brushed", bevel: 0 }); p.sphere(0.06, { at: [-L * 0.72, 0.87, 0], ...seam, seg: 10 });
  // Conduit, a coil of cable, a hard hat and a flask.
  for (const [z, r, c] of [[0.52, 0.045, 0xd2622a], [0.64, 0.03, 0x2f8a9a], [0.73, 0.03, 0xd9a13a]]) { p.cyl(r, r, len, { at: [0, 0.07, z], rot: [0, 0, Math.PI / 2], color: c, mat: "gloss", seg: 10 }); }
  for (let x = -L + 0.6; x < L; x += 1.6) p.box(0.05, 0.05, 0.36, { at: [x, 0.12, 0.62], ...seam });
  for (let i = 0; i < 3; i += 1) p.torus(0.22 - i * 0.02, 0.03, { at: [L * 0.72, 0.04 + i * 0.05, -0.62], rot: [Math.PI / 2, 0, 0], color: 0x24262e, mat: "satin", seg: 20, tubeSeg: 5 });
  p.sphere(0.14, { at: [-L * 0.08, 0.57, 0.12], scale: [1, 0.8, 1.15], to: Math.PI / 2, color: 0xffd24a, mat: "gloss", seg: 14 }); p.cyl(0.17, 0.17, 0.015, { at: [-L * 0.08, 0.58, 0.12], scale: [1, 1, 1.15], color: 0xffd24a, mat: "gloss", seg: 14 }); p.cyl(0.05, 0.05, 0.2, { at: [L * 0.2, 0.67, 0.16], color: 0x1f6a70, mat: "gloss", seg: 10 }); p.cyl(0.04, 0.05, 0.05, { at: [L * 0.2, 0.79, 0.16], color: 0xe8dcc4, mat: "gloss", seg: 10 });
});

/** Floor robot on its one route, with a playing card stuck to it. Its name is on the lid. */
define("csFloorBot", (p, { run = 5 }) => {
  p.grounding = 0; p.move({}, (m) => {
    m.cyl(0.29, 0.32, 0.16, { at: [0, 0.12, 0], color: 0x3a4a5e, mat: "gloss", seg: 28 }); m.cyl(0.27, 0.29, 0.04, { at: [0, 0.22, 0], color: 0xe8ecf0, mat: "satin", seg: 28 }); m.torus(0.31, 0.02, { at: [0, 0.1, 0], rot: [Math.PI / 2, 0, 0], color: 0x18161e, mat: "satin", seg: 28 }); m.picture(0.3, 0.12, { key: "cs-bot", at: [0, 0.243, 0.08], rot: [-Math.PI / 2, 0, 0], res: 96, lit: true, transparent: true, draw: (ctx, w, h) => letter(ctx, "DEREK", w / 2, h * 0.55, h * 0.8, { font: FONT_UI, weight: 800, color: "#24303c", max: w * 0.95 }) });
    m.box(0.13, 0.008, 0.18, { at: [0.08, 0.245, -0.12], rot: [0, 0.5, 0], color: 0xfffaf0, mat: "satin", bevel: 0 }); m.box(0.04, 0.01, 0.05, { at: [0.08, 0.246, -0.12], rot: [0, 1.28, 0], color: 0xc8203a, bevel: 0 }); m.sphere(0.03, { at: [0, 0.25, -0.2], color: 0x4affa0, mat: "glow", boost: 1.8, seg: 8 }); m.halo({ at: [0, 0.25, -0.2], color: 0x4affa0, size: 0.6, alpha: 0.4, flicker: 0.4 }); m.mirror((s) => m.sphere(0.028, { at: [s * 0.1, 0.13, 0.31], color: 0xfff4d0, mat: "glow", boost: 1.8, seg: 8 }));
  }, (o, t) => { const u = (t * 0.55) % (run * 2 + 3); const out = u < run; const back = u - run - 1.5; o.position.x = out ? u - run / 2 : back < 0 ? run / 2 : Math.max(-run / 2, run / 2 - back); o.rotation.y = out ? Math.PI / 2 : back < 0 ? Math.PI / 2 + ((back + 1.5) / 1.5) * Math.PI : back < run ? -Math.PI / 2 : -Math.PI / 2 + ((back - run) / 1.5) * Math.PI; });
});

/** Shelf of retired costume heads and lost property, all facing the break table. */
define("csMascots", (p) => {
  p.mirror((s) => p.block(0.07, 2, 0.56, { at: [s * 1.2, 0, 0], color: 0x4a5a6a, mat: "satin", bevel: 0.01 })); for (const y of [0.18, 0.92, 1.66]) p.box(2.44, 0.05, 0.6, { at: [0, y, 0], color: 0x6a7a8a, mat: "satin", bevel: 0.012 });
  // Shark.
  p.group({ at: [-0.66, 1.28, 0.04] }, () => { p.sphere(0.34, { scale: [1, 0.86, 1.05], color: 0x6a8aa0, mat: "fabric", seg: 18 }); p.cone(0.13, 0.3, { at: [0, 0.34, -0.06], rot: [-0.4, 0, 0], color: 0x6a8aa0, mat: "fabric", seg: 10 }); p.sphere(0.26, { at: [0, -0.12, 0.14], scale: [1, 0.6, 0.9], color: 0xe8ecf0, mat: "fabric", seg: 14 }); p.box(0.36, 0.05, 0.05, { at: [0, -0.08, 0.33], color: 0x7a1c30, bevel: 0.02 }); for (let i = 0; i < 6; i += 1) p.cone(0.028, 0.07, { at: [-0.14 + i * 0.056, -0.1, 0.36], rot: [Math.PI, 0, 0], color: 0xffffff, seg: 5 }); p.mirror((s) => { p.sphere(0.075, { at: [s * 0.18, 0.1, 0.27], color: 0xffffff, mat: "gloss", seg: 10 }); p.sphere(0.034, { at: [s * 0.19, 0.1, 0.335], color: 0x100c14, mat: "gloss", seg: 8 }); }); });
  // Lucky seven, who never got over it.
  p.group({ at: [0.14, 1.26, 0.02], rot: [0, 0.2, 0] }, () => { p.sphere(0.32, { color: 0xf0b83a, mat: "fabric", seg: 18 }); p.picture(0.34, 0.34, { key: "cs-seven", at: [0, 0.02, 0.33], res: 128, lit: true, transparent: true, draw: (ctx, w, h) => { letter(ctx, "7", w / 2, h * 0.56, h * 0.95, { font: FONT_UI, weight: 800, color: "#c22a3e" }); } }); p.mirror((s) => p.sphere(0.07, { at: [s * 0.12, 0.25, 0.22], color: 0xffffff, mat: "gloss", seg: 10 })); p.mirror((s) => p.sphere(0.03, { at: [s * 0.12, 0.24, 0.285], color: 0x100c14, mat: "gloss", seg: 8 })); });
  // Pharaoh hat from an earlier theme.
  p.group({ at: [0.78, 1.2, 0] }, () => { p.lathe([[0.3, -0.2], [0.33, 0.05], [0.22, 0.3], [0.001, 0.36]], { color: 0x2f5ea8, mat: "satin", seg: 20 }); for (let i = 0; i < 4; i += 1) p.torus(0.31 - i * 0.025, 0.022, { at: [0, -0.12 + i * 0.12, 0], rot: [Math.PI / 2, 0, 0], color: PAL.gold, mat: "metal", seg: 24 }); });
  for (let i = 0; i < 6; i += 1) p.block(0.32, 0.26 + (i % 3) * 0.1, 0.4, { at: [-0.96 + i * 0.38, 0.2, 0], color: [0xb88a5a, 0x3a6a7a, 0xc8a070, 0x7a3a4a][i % 4], mat: "matte", bevel: 0.02 });
  p.block(0.3, 0.4, 0.3, { at: [-0.9, 1.69, 0], color: 0xb88a5a, mat: "matte", bevel: 0.02 }); p.torus(0.17, 0.06, { at: [-0.3, 1.76, 0], rot: [Math.PI / 2, 0, 0], color: 0xff6ab0, mat: "gloss", seg: 20 }); p.sphere(0.2, { at: [0.3, 1.88, 0], color: 0xd8344a, mat: "gloss", seg: 16 }); p.sphere(0.201, { at: [0.3, 1.88, 0], scale: [0.4, 1, 1], color: 0xf4f0ea, mat: "gloss", seg: 16 });
}, { solid: [2.5, 0.6] });

/** What grew up in front of the vending machine: candles, coins and a running tally. */
define("csShrine", (p) => {
  p.block(0.9, 0.3, 0.42, { color: 0x9a6a3c, mat: "matte", bevel: 0.02 }); p.box(0.96, 0.03, 0.48, { at: [0, 0.31, 0], color: 0xf4ead4, mat: "fabric", bevel: 0.01 });
  p.group({ at: [0, 0.33, -0.1], rot: [-0.2, 0, 0] }, () => { p.box(0.6, 0.46, 0.03, { at: [0, 0.23, 0], color: 0x5a3a20, mat: "gloss", bevel: 0.01 }); p.picture(0.54, 0.4, { key: "cs-tally", at: [0, 0.23, 0.02], res: 192, lit: true, draw: (ctx, w, h) => { ctx.fillStyle = "#1c2a24"; ctx.fillRect(0, 0, w, h); letter(ctx, "B4 WATCH", w / 2, h * 0.16, h * 0.17, { font: FONT_UI, weight: 800, color: "#f4f0e0" }); letter(ctx, "days without: 9,217", w / 2, h * 0.36, h * 0.12, { font: FONT_UI, weight: 700, color: "#ffd98a", max: w * 0.9 }); ctx.strokeStyle = "#f4f0e0"; ctx.lineWidth = 2.5; for (let i = 0; i < 24; i += 1) { const g = Math.floor(i / 5); const x = w * (0.1 + (g % 5) * 0.17); const y = h * 0.52; ctx.beginPath(); if (i % 5 === 4) { ctx.moveTo(x - 4, y + 22); ctx.lineTo(x + 22, y + 4); } else { ctx.moveTo(x + (i % 5) * 5, y); ctx.lineTo(x + (i % 5) * 5, y + 26); } ctx.stroke(); } letter(ctx, "we still believe", w / 2, h * 0.88, h * 0.13, { font: FONT_SCRIPT, color: "#ffb0c0" }); } }); });
  for (let i = 0; i < 6; i += 1) { const x = -0.38 + i * 0.152; const h = 0.07 + (i % 3) * 0.045; p.cyl(0.032, 0.034, h, { at: [x, 0.33 + h / 2, 0.14 + (i % 2) * 0.05], color: i % 2 ? 0xf4ead4 : 0xd8344a, mat: "satin", seg: 10 }); p.sphere(0.018, { at: [x, 0.36 + h, 0.14 + (i % 2) * 0.05], scale: [0.7, 1.6, 0.7], color: 0xffd08a, mat: "glow", boost: 2, seg: 6 }); } for (let i = 0; i < 12; i += 1) p.cyl(0.024, 0.024, 0.008, { at: [-0.35 + p.rand() * 0.7, 0.335, 0.05 + p.rand() * 0.06], color: i % 3 ? PAL.steel : PAL.goldLight, mat: "metal", seg: 8 });
  p.halo({ at: [0, 0.5, 0.2], color: 0xffb05a, size: 1.3, alpha: 0.35, flicker: 0.2 });
}, { solid: [0.9, 0.4] });

/** Crate in the lost-property loft: the dragon's missing segment, still lit, still dressed for work. */
define("csLostSegment", (p) => {
  const pine = { color: 0xb88a52, mat: "satin" };
  for (const s of [-1, 1]) for (let i = 0; i < 3; i += 1) { p.box(1.2, 0.14, 0.05, { at: [0, 0.1 + i * 0.18, s * 0.42], ...pine, bevel: 0.015 }); p.box(0.05, 0.14, 0.84, { at: [s * 0.58, 0.1 + i * 0.18, 0], ...pine, bevel: 0.015 }); }
  p.block(1.14, 0.3, 0.8, { at: [0, 0.02, 0], color: 0xe8cf8a, mat: "fabric", bevel: 0.08 });
  p.group({ at: [0, 0.52, 0], rot: [0.1, 0.5, 0.12] }, () => {
    p.lathe([[0.2, -0.27], [0.27, -0.16], [0.29, 0], [0.27, 0.16], [0.2, 0.27]], { rot: [Math.PI / 2, 0, 0], color: 0xff4a2c, mat: "glow", boost: 0.95, seg: 18 });
    p.mirror((k) => p.torus(0.22, 0.03, { at: [0, 0, k * 0.27], color: PAL.goldLight, mat: "metal", seg: 20, tubeSeg: 5 })); p.extrude([[-0.2, 0], [0.18, 0], [-0.13, 0.3]], 0.03, { at: [0.015, 0.27, 0], rot: [0, Math.PI / 2, 0], color: 0xffd890, mat: "glow", boost: 0.8 });
  });
  p.picture(0.62, 0.26, { key: "cs-lost-tag", at: [0, 0.3, 0.455], res: 256, draw: (ctx, w, h) => { ctx.fillStyle = "#f6efdc"; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = "#c22a3e"; ctx.lineWidth = 6; ctx.strokeRect(6, 6, w - 12, h - 12); letter(ctx, "UNCLAIMED", w / 2, h * 0.36, h * 0.3, { font: FONT_UI, weight: 800, color: "#c22a3e" }); letter(ctx, "warm to the touch", w / 2, h * 0.7, h * 0.18, { font: FONT_UI, weight: 600, color: "#2a2028" }); } });
  p.halo({ at: [0, 0.7, 0], color: 0xff8a4a, size: 2.2, alpha: 0.34 });
});
