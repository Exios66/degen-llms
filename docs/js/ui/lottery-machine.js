/** The ball machine: a glass drum of numbered balls, and the rack they land on. */
import { seeded } from "../gfx/hash.js";
import { pace, reducedMotion } from "../settings.js";
import { roll, sfx } from "../sound.js";
import { el } from "./shell.js";

const TONES = ["#ff7a5c", "#ffd98a", "#34c3bf", "#f7669a", "#8d6bd8"];
const GOLD = "#e2ac4a";

export const ballTone = (n) => TONES[n % TONES.length];

/** A numbered ball as an element. `mega` makes it the gold one. */
export function ballEl(n, { mega = false, className = "" } = {}) {
  return el("span", { className: `lotto-ball ${mega ? "lotto-ball--mega" : ""} ${className}`.trim(), style: `--tone:${mega ? GOLD : ballTone(n)}` }, [el("b", { textContent: String(n) })]);
}

/**
 * @param {{ slots: number, numbers: number[], megaNumbers?: number[] }} spec
 *   slots on the rack, the numbers tumbling in the drum, and those of the last ball if it has a drum of its own
 */
export function ballMachine({ slots, numbers, megaNumbers = null }) {
  const canvas = el("canvas", { className: "machine__drum", "aria-hidden": "true" });
  const rack = el("div", { className: "machine__rack" });
  const node = el("div", { className: "machine" }, [canvas, rack]);
  const rng = seeded(`drum${slots}`);
  let balls = [];
  let frame = 0;
  let jet = 0;
  let skip = false;
  let wake = null;
  let stopRoll = null;

  function fill(set, gold) {
    const shown = set.length > 34 ? Array.from({ length: 34 }, (_, i) => set[Math.floor(((i + rng()) / 34) * set.length)]) : set;
    balls = shown.map((n) => ({ n, gold, x: (rng() - 0.5) * 1.1, y: 0.35 + rng() * 0.45, vx: 0, vy: 0, a: rng() * 6, exit: 0 }));
    for (let i = 0; i < 90; i += 1) move(0.016);
  }

  const size = () => (balls.length > 12 ? 0.125 : 0.18);

  function move(dt) {
    const r = size();
    for (const b of balls) {
      if (b.exit) { b.x += (0 - b.x) * 0.25; b.y += (-1.25 - b.y) * 0.2; continue; }
      b.vy += 3.4 * dt;
      if (jet) {
        const lift = Math.max(0, 1 - Math.abs(b.x) * 1.5) * jet;
        b.vy -= lift * (9 + rng() * 9) * dt;
        b.vx += (rng() - 0.5) * 26 * jet * dt;
      }
      b.vx *= 0.992;
      b.vy *= 0.994;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.a += b.vx * dt * 4;
      const out = Math.hypot(b.x, b.y);
      if (out > 1 - r) {
        const nx = b.x / out;
        const ny = b.y / out;
        b.x = nx * (1 - r);
        b.y = ny * (1 - r);
        const into = b.vx * nx + b.vy * ny;
        if (into > 0) { b.vx -= 1.62 * into * nx; b.vy -= 1.62 * into * ny; }
      }
    }
    for (let i = 0; i < balls.length; i += 1) {
      for (let j = i + 1; j < balls.length; j += 1) {
        const a = balls[i];
        const b = balls[j];
        if (a.exit || b.exit) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const gap = Math.hypot(dx, dy) || 0.001;
        if (gap >= r * 2) continue;
        const push = (r * 2 - gap) / 2;
        const nx = dx / gap;
        const ny = dy / gap;
        a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
        const swap = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (swap > 0) { a.vx -= swap * nx * 0.9; a.vy -= swap * ny * 0.9; b.vx += swap * nx * 0.9; b.vy += swap * ny * 0.9; }
      }
    }
  }

  function draw() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * ratio)) { canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio); }
    const g = canvas.getContext("2d");
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.clearRect(0, 0, w, h);
    const R = Math.min(w / 2 - 14, h / 2 - 22);
    const cx = w / 2;
    const cy = h / 2 + 6;

    // Brass stand and the tube the drawn ball leaves by.
    g.fillStyle = "#6d4617";
    g.beginPath(); g.moveTo(cx - R * 0.62, h); g.lineTo(cx - R * 0.34, cy + R * 0.86); g.lineTo(cx + R * 0.34, cy + R * 0.86); g.lineTo(cx + R * 0.62, h); g.fill();
    g.fillStyle = "#e2ac4a";
    g.fillRect(cx - R * 0.42, cy + R * 0.9, R * 0.84, 5);
    g.fillStyle = "rgba(200,235,240,0.16)";
    g.fillRect(cx - R * 0.2, 0, R * 0.4, cy - R + 8);
    g.fillStyle = "#e2ac4a";
    g.fillRect(cx - R * 0.24, cy - R - 3, R * 0.48, 7);

    const glass = g.createRadialGradient(cx - R * 0.3, cy - R * 0.4, R * 0.1, cx, cy, R);
    glass.addColorStop(0, "rgba(214,240,245,0.2)");
    glass.addColorStop(1, "rgba(40,20,55,0.75)");
    g.fillStyle = glass;
    g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();

    const r = size() * R;
    for (const b of balls) {
      const x = cx + b.x * R;
      const y = cy + b.y * R;
      if (y < -r) continue;
      g.fillStyle = b.gold ? GOLD : ballTone(b.n);
      g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      g.fillStyle = "rgba(0,0,0,0.18)";
      g.beginPath(); g.arc(x, y, r, 0.35, 2.5); g.fill();
      g.save();
      g.translate(x, y);
      g.rotate(Math.sin(b.a) * 0.9);
      g.fillStyle = "#fffaf0";
      g.beginPath(); g.arc(0, 0, r * 0.62, 0, 7); g.fill();
      g.fillStyle = "#2a1507";
      g.font = `800 ${r * 0.78}px 'Figtree Variable', Figtree, sans-serif`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(String(b.n), 0, r * 0.05);
      g.restore();
      g.fillStyle = "rgba(255,255,255,0.6)";
      g.beginPath(); g.ellipse(x - r * 0.35, y - r * 0.5, r * 0.3, r * 0.17, -0.6, 0, 7); g.fill();
    }
    g.strokeStyle = "#e2ac4a";
    g.lineWidth = 4;
    g.beginPath(); g.arc(cx, cy, R + 2, 0, 7); g.stroke();
    g.strokeStyle = "rgba(255,255,255,0.4)";
    g.lineWidth = 5;
    g.lineCap = "round";
    g.beginPath(); g.arc(cx, cy, R * 0.88, 3.6, 4.4); g.stroke();
  }

  function animate(until) {
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      move(dt / 2);
      move(dt / 2);
      draw();
      frame = until() ? 0 : requestAnimationFrame(step);
    };
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(step);
  }

  const pause = (ms) => (skip ? Promise.resolve() : new Promise((resolve) => {
    const timer = setTimeout(done, pace(ms));
    function done() { clearTimeout(timer); wake = null; resolve(); }
    wake = done;
  }));

  function clear() {
    rack.replaceChildren(...Array.from({ length: slots }, (_, i) => el("span", { className: `machine__slot ${megaNumbers && i === slots - 1 ? "machine__slot--mega" : ""}`.trim() })));
  }

  const resize = new ResizeObserver(draw);
  resize.observe(canvas);
  fill(numbers, false);
  clear();

  return {
    node,
    /** Draw these numbers one at a time. `onBall(n, i)` runs as each lands on the rack. */
    async run(drawn, onBall) {
      skip = reducedMotion();
      clear();
      fill(numbers, false);
      jet = 1;
      let running = true;
      if (!skip) { animate(() => !running); stopRoll = roll({ freq: 420, gain: 0.05, rate: 11 }); }
      await pause(1100);
      for (const [i, n] of drawn.entries()) {
        const mega = Boolean(megaNumbers) && i === drawn.length - 1;
        if (mega && !skip) { fill(megaNumbers, true); await pause(700); }
        if (!skip) {
          const out = balls.find((b) => b.n === n) ?? balls[i];
          out.n = n;
          out.exit = 1;
          await pause(420);
          balls = balls.filter((b) => b !== out);
        }
        if (!node.isConnected) break;
        rack.children[i].replaceChildren(ballEl(n, { mega, className: skip ? "" : "is-landing" }));
        if (!skip) sfx("ballDrop");
        onBall(n, i);
        await pause(380);
        if (!megaNumbers && !skip) balls.push({ n, gold: false, x: 0, y: -0.6, vx: 0.4, vy: 0, a: 0, exit: 0 });
      }
      running = false;
      jet = 0;
      stopRoll?.();
      stopRoll = null;
      // Let the drum settle before the picture stops.
      const end = performance.now() + (reducedMotion() ? 0 : 1300);
      animate(() => performance.now() > end);
    },
    /** Land the balls that are left at once. */
    skip() { skip = true; wake?.(); },
    clear,
    dispose() { skip = true; cancelAnimationFrame(frame); stopRoll?.(); wake?.(); resize.disconnect(); },
  };
}
