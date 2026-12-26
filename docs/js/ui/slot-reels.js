/**
 * Three spinning reels on a canvas. What they land on is decided before they
 * move; this only shows it. Weights come from the machine's real strips, so
 * blanks and big symbols pass the glass about as often as they are drawn.
 */
import { pace, reducedMotion } from "../settings.js";
import { sfx } from "../sound.js";
import { seeded } from "../gfx/hash.js";
import { machineForTier } from "../slots.js";
import { blankInk, cabinetOf, machineSymbolSrc } from "./slot-cabinets.js";
import { el } from "./shell.js";

const ROWS = 2.62;
const CELL_RATIO = 0.8;
const GAP = 0.045;
const STRIP = 44;
const CRUISE = 21;
const CURVE = 0.46;
const SMEAR = 48;

/** The strip on show: every symbol at least once, the rest in proportion. */
function buildStrip(machine, reel) {
  const rng = seeded(`${machine.id}:${reel}`);
  const total = machine.symbols.reduce((sum, s) => sum + s.weight, 0);
  const cells = machine.symbols.flatMap((s) => Array(Math.max(1, Math.round((s.weight / total) * STRIP))).fill(s.name));
  for (let i = cells.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return cells;
}

const sprites = new Map();

/** A symbol drawn once at the size it is needed, sharp and smeared. */
function sprite(src, size) {
  const key = `${size}:${src}`;
  if (!sprites.has(key)) {
    if (sprites.size > 240) sprites.clear();
    sprites.set(key, new Promise((resolve) => {
      const image = new Image();
      image.onload = () => {
        const sharp = document.createElement("canvas");
        sharp.width = sharp.height = size;
        sharp.getContext("2d").drawImage(image, 0, 0, size, size);
        const smear = document.createElement("canvas");
        smear.width = size;
        smear.height = size * 2;
        const g = smear.getContext("2d");
        g.globalAlpha = 0.045;
        for (let i = 0; i < SMEAR; i += 1) g.drawImage(sharp, 0, (i / (SMEAR - 1)) * size);
        resolve({ sharp, smear });
      };
      image.onerror = () => resolve(null);
      image.src = src;
    }));
  }
  return sprites.get(key);
}

export function createReels(machine, tierId) {
  const cabinet = cabinetOf(machine);
  const ink = blankInk(cabinet);
  const played = machineForTier(machine, tierId);
  const canvas = el("canvas", { className: "reelglass__canvas", "aria-hidden": "true" });
  const node = el("div", { className: "reelglass", role: "img", "aria-label": "Reels" }, [canvas]);
  const g = canvas.getContext("2d");
  const art = new Map();
  const reels = [0, 1, 2].map((i) => {
    const strip = buildStrip(played, i);
    return { strip, pos: Math.floor(strip.length / 2), speed: 0, phase: "still", result: null };
  });
  const paper = document.createElement("canvas");
  let size = { w: 0, h: 0, reel: 0, cell: 0, gap: 0 };
  let frame = null;
  let last = 0;
  let win = null;
  let hot = -1;
  let closed = false;

  const nameAt = (reel, index) => reel.strip[((index % reel.strip.length) + reel.strip.length) % reel.strip.length];
  const paperGradient = (ctx, h) => {
    const [edge, mid] = cabinet.strip;
    const fill = ctx.createLinearGradient(0, 0, 0, h);
    [[0, edge], [0.3, mid], [0.7, mid], [1, edge]].forEach(([at, color]) => fill.addColorStop(at, color));
    return fill;
  };

  function layout() {
    const ratio = Math.min(2, devicePixelRatio || 1);
    const w = Math.round(node.clientWidth * ratio);
    if (!w || w === size.w) return;
    const gap = Math.round(w * GAP * 0.5);
    const reel = Math.round((w - gap * 4) / 3);
    const cell = Math.round(reel * CELL_RATIO);
    size = { w, h: Math.round(cell * ROWS), reel, cell, gap };
    canvas.width = paper.width = size.w;
    canvas.height = paper.height = size.h;
    paintPaper();
    art.clear();
    const pixels = Math.round(cell * 0.94);
    for (const { name } of machine.symbols) {
      sprite(machineSymbolSrc(machine, name), pixels).then((drawn) => { if (drawn && !closed) { art.set(name, drawn); kick(); } });
    }
    kick();
  }

  function paintPaper() {
    const c = paper.getContext("2d");
    c.fillStyle = "#050308";
    c.fillRect(0, 0, size.w, size.h);
    reels.forEach((_, i) => {
      c.fillStyle = paperGradient(c, size.h);
      c.beginPath();
      c.roundRect(size.gap + i * (size.reel + size.gap), 0, size.reel, size.h, size.gap * 0.7);
      c.fill();
    });
  }

  function drawBlank(x, y, squash, alpha) {
    g.save();
    g.translate(x, y);
    g.scale(1, squash);
    g.globalAlpha = 0.3 * alpha;
    g.strokeStyle = g.fillStyle = ink;
    g.lineWidth = Math.max(1, size.cell * 0.018);
    const r = size.cell * 0.09;
    g.beginPath();
    g.moveTo(-r * 4.2, 0); g.lineTo(-r * 1.5, 0); g.moveTo(r * 1.5, 0); g.lineTo(r * 4.2, 0);
    g.stroke();
    g.beginPath();
    g.moveTo(0, -r); g.lineTo(r, 0); g.lineTo(0, r); g.lineTo(-r, 0);
    g.closePath();
    g.fill();
    g.restore();
  }

  function drawReel(reel, i, now) {
    const x = size.gap + i * (size.reel + size.gap) + size.reel / 2;
    const middle = size.h / 2;
    const fast = Math.abs(reel.speed) > 9;
    const base = Math.floor(reel.pos);
    for (let index = base - 2; index <= base + 3; index += 1) {
      const d = reel.pos - index;
      if (Math.abs(d) > 2) continue;
      const angle = d * CURVE;
      const y = middle + (size.cell * Math.sin(angle)) / Math.sin(CURVE);
      const squash = Math.cos(angle) ** 0.8;
      const name = nameAt(reel, index);
      const winning = win && index === Math.round(reel.pos) && i < win.count;
      const alpha = win && !winning ? 0.34 : 1;
      if (name === "blank") { if (!fast) drawBlank(x, y, squash, alpha); continue; }
      const drawn = art.get(name);
      if (!drawn) continue;
      const beat = winning ? 1.05 + 0.07 * Math.sin((now - win.start) / 130) : 1;
      const side = drawn.sharp.width * beat;
      g.globalAlpha = alpha;
      if (fast) g.drawImage(drawn.smear, x - side / 2, y - side, side, side * 2);
      else {
        if (winning) { g.shadowColor = cabinet.glow; g.shadowBlur = size.cell * 0.3; }
        g.drawImage(drawn.sharp, x - side / 2, y - (side * squash) / 2, side, side * squash);
        g.shadowBlur = 0;
      }
      g.globalAlpha = 1;
    }
  }

  function drawGlass(now) {
    reels.forEach((_, i) => {
      const x = size.gap + i * (size.reel + size.gap);
      const shade = g.createLinearGradient(0, 0, 0, size.h);
      [[0, "rgba(8,3,10,.82)"], [0.2, "rgba(8,3,10,.22)"], [0.42, "rgba(8,3,10,0)"], [0.58, "rgba(8,3,10,0)"], [0.8, "rgba(8,3,10,.22)"], [1, "rgba(8,3,10,.82)"]].forEach(([at, color]) => shade.addColorStop(at, color));
      g.fillStyle = shade;
      g.fillRect(x, 0, size.reel, size.h);
      if (i === hot) {
        g.strokeStyle = cabinet.glow;
        g.globalAlpha = 0.65 + 0.35 * Math.sin(now / 70);
        g.lineWidth = size.gap * 0.7;
        g.strokeRect(x + g.lineWidth / 2, g.lineWidth / 2, size.reel - g.lineWidth, size.h - g.lineWidth);
        g.globalAlpha = 1;
      }
    });
    const y = size.h / 2;
    const reach = win ? size.gap + win.count * (size.reel + size.gap) - size.gap : size.w;
    if (win) {
      g.strokeStyle = cabinet.glow;
      g.lineWidth = Math.max(3, size.cell * 0.035);
      const top = y - size.cell * 0.5;
      g.shadowColor = cabinet.glow;
      g.shadowBlur = size.cell * 0.2;
      g.beginPath();
      g.roundRect(size.gap * 0.6, top, reach - size.gap * 0.2, size.cell, size.cell * 0.12);
      g.stroke();
      g.shadowBlur = 0;
      return;
    }
    g.strokeStyle = "rgba(226,38,58,.5)";
    g.lineWidth = Math.max(1, size.cell * 0.014);
    g.beginPath();
    g.moveTo(0, y); g.lineTo(size.w, y);
    g.stroke();
  }

  function draw(now) {
    g.drawImage(paper, 0, 0);
    reels.forEach((reel, i) => drawReel(reel, i, now));
    drawGlass(now);
  }

  /* Each reel winds back, runs, then eases past its stop and settles on it. */
  function advance(reel, dt, now) {
    const before = reel.pos;
    if (reel.phase === "wind") {
      const t = Math.min(1, (now - reel.at) / reel.wind);
      reel.pos = reel.from - 0.28 * Math.sin((t * Math.PI) / 2);
      if (t === 1) reel.phase = "run";
    } else if (reel.phase === "run") {
      reel.velocity += (reel.cruise - reel.velocity) * Math.min(1, dt * 9);
      reel.pos += reel.velocity * dt;
      if (now >= reel.stopAt) land(reel, now);
    } else if (reel.phase === "land") {
      const t = Math.min(1, (now - reel.at) / reel.span);
      const m = reel.velocity * (reel.span / 1000);
      const t2 = t * t;
      const t3 = t2 * t;
      reel.pos = (2 * t3 - 3 * t2 + 1) * reel.from + (t3 - 2 * t2 + t) * m + (3 * t2 - 2 * t3) * reel.over;
      if (t === 1) { reel.phase = "settle"; reel.at = now; sfx("reelStop"); reel.onStop?.(); }
    } else if (reel.phase === "settle") {
      const t = Math.min(1, (now - reel.at) / 170);
      reel.pos = reel.over + (reel.target - reel.over) * (1 - (1 - t) ** 2);
      if (t === 1) { reel.phase = "still"; reel.pos = reel.target; }
    }
    reel.speed = dt ? (reel.pos - before) / dt : 0;
  }

  /** Line the strip up, unseen in the blur, so the drawn symbol comes to the payline. */
  function land(reel, now) {
    const run = reel.velocity < 14 ? 4 : 5;
    reel.target = Math.round(reel.pos) + run;
    alignStrip(reel, reel.target);
    reel.from = reel.pos;
    reel.over = reel.target + 0.17;
    reel.span = ((2.4 * (reel.over - reel.from)) / reel.velocity) * 1000;
    reel.at = now;
    reel.phase = "land";
  }

  function alignStrip(reel, target) {
    const wanted = reel.result;
    const spots = reel.strip.flatMap((name, i) => (name === wanted ? [i] : []));
    const spot = spots[reel.turn % spots.length];
    const length = reel.strip.length;
    const shift = (((spot - target) % length) + length) % length;
    reel.strip = [...reel.strip.slice(shift), ...reel.strip.slice(0, shift)];
    if (nameAt(reel, target) !== wanted) throw new Error(`reel misaligned on ${wanted}`);
  }

  function tick(now) {
    frame = null;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    reels.forEach((reel) => advance(reel, dt, now));
    draw(now);
    const moving = reels.some((r) => r.phase !== "still");
    if (!moving && settled) { const done = settled; settled = null; done(); }
    if (moving || hot >= 0 || (win && now - win.start < win.ms)) frame = requestAnimationFrame(tick);
  }
  let settled = null;
  function kick() {
    if (closed || frame != null || !size.w) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  const observer = new ResizeObserver(layout);
  observer.observe(node);

  let turn = 0;
  return {
    node,
    /**
     * Spin to `result` (three symbol names). `speed` scales the whole spin,
     * `tease` holds the last reel back. `onStop(i)` fires as each reel lands.
     */
    spin(result, { speed = 1, tease = false, onStop = () => {} } = {}) {
      win = null;
      hot = -1;
      turn += 1;
      node.setAttribute("aria-label", "Reels spinning");
      if (reducedMotion() || !size.w) {
        reels.forEach((reel, i) => { reel.result = result[i]; reel.turn = turn; alignStrip(reel, Math.round(reel.pos)); reel.pos = Math.round(reel.pos); reel.phase = "still"; onStop(i); });
        kick();
        return new Promise((resolve) => setTimeout(resolve, 60));
      }
      sfx("reelStart");
      const now = performance.now();
      const unit = pace(1000) / 1000 * speed;
      reels.forEach((reel, i) => {
        const wait = [620, 920, 1220][i] + (tease && i === 2 ? 1500 : 0);
        Object.assign(reel, {
          result: result[i], turn, phase: "wind", at: now + i * 25, from: reel.pos, wind: 130, velocity: 4, cruise: CRUISE,
          stopAt: now + 200 + wait * unit,
          onStop: () => {
            if (i === 1 && tease && reels[2].phase === "run") { hot = 2; reels[2].cruise = 11; sfx("tease"); }
            if (i === 2) hot = -1;
            onStop(i);
          },
        });
      });
      return new Promise((resolve) => { settled = resolve; kick(); });
    },
    /** Stop every reel that is still running, now. */
    slam() {
      const now = performance.now();
      reels.forEach((reel) => { if (reel.phase === "run" || reel.phase === "wind") { reel.stopAt = now; reel.velocity = Math.max(reel.velocity, 18); if (reel.phase === "wind") reel.phase = "run"; } });
    },
    get spinning() { return reels.some((r) => r.phase !== "still"); },
    show(result) {
      reels.forEach((reel, i) => { reel.result = result[i]; reel.turn = turn; alignStrip(reel, reel.pos); });
      kick();
    },
    /** Light the first `count` symbols on the payline. */
    highlight(count, ms = 3600) {
      win = { count, ms: reducedMotion() ? 0 : ms, start: performance.now() };
      kick();
    },
    clear() { win = null; hot = -1; kick(); },
    dispose() {
      closed = true;
      observer.disconnect();
      if (frame != null) cancelAnimationFrame(frame);
      const done = settled;
      settled = null;
      done?.();
    },
  };
}
