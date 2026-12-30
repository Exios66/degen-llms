/** Draws the ring toss over its still: the hoop with its stripes, its shade on the water, the splash. The motion is in ring-motion.js. */
import { HOOP, PEGS, RING_CAMERA, WATER, DROPS } from "./ring-motion.js";

const { cos, hypot, max, min, sin } = Math;
const TAU = Math.PI * 2;
const PIECES = 96;
const GOLD = [[232, 178, 58], [142, 86, 22]];
const CREAM = [[246, 238, 226], [150, 118, 118]];

const [, ey, ez] = RING_CAMERA.eye;
const [, ay, az] = RING_CAMERA.at;
const span = hypot(ay - ey, az - ez);
const C = (ez - az) / span;
const S = (ey - ay) / span;
const zoom = 0.5 / Math.tan((RING_CAMERA.fov * Math.PI) / 360);
/** [share across, share down, metres away] */
export function ringProject(x, y, z) {
  const deep = -(y - ey) * S - (z - ez) * C;
  return [0.5 + ((x / deep) * zoom) / 1.5, 0.5 - (((y - ey) * C - (z - ez) * S) / deep) * zoom, deep];
}

/** @param {HTMLElement} host @param {HTMLImageElement} still the picture behind, for putting the peg back in front of the hoop's far side */
export function createRingPainter(host, still) {
  const canvas = Object.assign(document.createElement("canvas"), { className: "wave-canvas", width: 900, height: 600 });
  host.append(canvas);
  const ctx = canvas.getContext("2d");
  /** Round the hoop: x, y, half the tube's width there, and which way is outwards. */
  const at = Array.from({ length: PIECES }, () => [0, 0, 0, 0, 0]);
  const size = () => { const w = host.clientWidth; if (w) { canvas.width = min(1200, max(320, Math.round(w * min(2, window.devicePixelRatio || 1)))); canvas.height = Math.round(canvas.width / 1.5); } };
  const sizer = new ResizeObserver(size);
  sizer.observe(host);
  size();

  function hoopPoints(h) {
    // Lean about a line in the water's plane that points along `way`.
    const ax = cos(h.way); const az2 = sin(h.way); const cl = cos(h.lean); const sl = sin(h.lean);
    for (let i = 0; i < PIECES; i += 1) {
      const a = (i / PIECES) * TAU + h.spin;
      const px = cos(a) * HOOP.r; const pz = sin(a) * HOOP.r;
      const along = px * ax + pz * az2; const over = -px * az2 + pz * ax;
      const x = h.x + along * ax - over * cl * az2; const z = h.z + along * az2 + over * cl * ax; const y = h.y + over * sl;
      const [u, v, deep] = ringProject(x, y, z);
      at[i][0] = u * canvas.width; at[i][1] = v * canvas.height; at[i][2] = (HOOP.tube * zoom * canvas.height) / deep;
    }
    for (let i = 0; i < PIECES; i += 1) { const p = at[(i + PIECES - 1) % PIECES]; const q = at[(i + 1) % PIECES]; const dx = q[0] - p[0]; const dy = q[1] - p[1]; const l = hypot(dx, dy) || 1; at[i][3] = -dy / l; at[i][4] = dx / l; }
  }
  const tone = ([light, dark], k) => `rgb(${light.map((v, i) => Math.round(dark[i] + (v - dark[i]) * k)).join(" ")})`;
  const shades = [GOLD, CREAM].map((pair) => Array.from({ length: 12 }, (_, i) => tone(pair, i / 11)));

  const cream = (i) => (i % 16 < 6 ? 1 : 0);
  /** The piece farthest away; the hoop is drawn from there round both sides to the nearest. */
  let far = 0;
  const wrap = (i) => (i + PIECES * 2) % PIECES;
  /** One layer of the tube along each stripe, on both sides, from `from` to `to` pieces off the farthest. Each stripe is an outline, so its ends meet the next one's exactly. */
  function pass(from, to, width, shift, shade) {
    for (const way of [1, -1]) {
      for (let k = from; k < to;) {
        const kind = cream(wrap(far + (way > 0 ? k : -k - 1)));
        let n = 0;
        while (k + n < to && cream(wrap(far + (way > 0 ? k + n : -k - n - 1))) === kind) n += 1;
        ctx.fillStyle = shade < 0 ? "rgb(255 252 240 / 0.55)" : shades[kind][shade];
        ctx.beginPath();
        for (let j = 0; j <= n * 2 + 1; j += 1) {
          const back = j > n; const i = wrap(far + way * (k + (back ? n * 2 + 1 - j : j)));
          const [x, y, half, nx, ny] = at[i]; const out = half * width * (back ? -1 : 1);
          ctx.lineTo(x + nx * out, y + ny * out + half * 2 * shift);
        }
        ctx.fill();
        // A hair of its own colour closes the seam to the next stripe.
        if (shade >= 0) { ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 0.7; ctx.stroke(); }
        k += n;
      }
    }
  }
  function tube(from, to) {
    pass(from, to, 1, 0, 2); pass(from, to, 0.84, -0.04, 6); pass(from, to, 0.52, -0.12, 10); pass(from, to, 0.11, -0.2, -1);
  }

  return {
    canvas,
    /** @param {import("./ring-motion.js").Toss} toss */
    draw(toss) {
      const { hoop: h } = toss;
      const w = canvas.width; const hgt = canvas.height;
      ctx.clearRect(0, 0, w, hgt);
      for (const ring of toss.rings) {
        const age = toss.t - ring.t;
        if (age > 2.2 || ring.power <= 0) continue;
        for (let k = 0; k < 3; k += 1) {
          const r = HOOP.r * min(1, ring.power * 1.4) + age * 0.8 - k * 0.17;
          if (r <= 0.05) continue;
          const [u, v, deep] = ringProject(ring.x, WATER, ring.z);
          const rx = (r * zoom * hgt) / deep;
          ctx.strokeStyle = `rgb(214 250 255 / ${(ring.power * 0.5 * Math.exp(-age * 1.9) * (1 - k * 0.25)).toFixed(3)})`;
          ctx.lineWidth = max(1, (0.03 * zoom * hgt) / deep);
          ctx.beginPath(); ctx.ellipse(u * w, v * hgt, rx, rx * ((ey - WATER) / deep), 0, 0, TAU); ctx.stroke();
        }
      }
      if (h.seen > 0.01) {
        hoopPoints(h);
        far = 0;
        for (let i = 1; i < PIECES; i += 1) if (at[i][2] < at[far][2]) far = i;
        if (h.mode !== "hand" && h.mode !== "sinking" && h.z < 11.6) {
          const [u, v, deep] = ringProject(h.x, WATER, h.z); const rx = (HOOP.r * zoom * hgt) / deep; const high = max(0, h.y - WATER);
          ctx.strokeStyle = `rgb(8 18 60 / ${(0.34 / (1 + high * 1.2)).toFixed(3)})`; ctx.lineWidth = rx * (0.36 + high * 0.1);
          ctx.beginPath(); ctx.ellipse(u * w, v * hgt, rx, rx * ((ey - WATER) / deep), 0, 0, TAU); ctx.stroke();
        }
        ctx.globalAlpha = h.seen;
        const half = PIECES / 2; // pieces on each side
        const split = PIECES / 4;
        tube(0, h.mode === "peg" ? split : half);
        if (h.mode === "peg" && still?.naturalWidth) {
          // The post stands inside the hoop: put it back over the far side, then draw the near side.
          const [tx, ty, tz] = toss.peg.tip;
          const [u, v, deep] = ringProject(tx, ty + 0.07, tz); const wide = (0.066 * zoom) / deep / 1.5; const down = ringProject(tx, h.y - 0.16, tz)[1];
          if (down > v) { const nw = still.naturalWidth; const nh = still.naturalHeight; ctx.drawImage(still, (u - wide) * nw, v * nh, wide * 2 * nw, (down - v) * nh, (u - wide) * w, v * hgt, wide * 2 * w, (down - v) * hgt); }
          tube(split, half);
        }
        ctx.globalAlpha = 1;
      }
      ctx.lineCap = "round"; ctx.strokeStyle = "#e6fbff";
      const { drops } = toss;
      for (let i = 0; i < DROPS; i += 1) {
        const o = i * 8;
        if (drops[o + 7] <= 0) continue;
        const [u, v, deep] = ringProject(drops[o], drops[o + 1], drops[o + 2]); const r = (drops[o + 6] * zoom * hgt) / deep;
        ctx.globalAlpha = min(0.9, drops[o + 7] * 4); ctx.lineWidth = max(1, r * 1.5);
        ctx.beginPath(); ctx.moveTo(u * w, v * hgt); ctx.lineTo(u * w + drops[o + 3] * r * 0.35 + 0.1, v * hgt - drops[o + 4] * r * 0.35); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },
    dispose() { sizer.disconnect(); canvas.remove(); },
  };
}
export const pegSpot = (i) => { const [u, v] = ringProject(...PEGS[i].tip); return { x: u * 1200, y: v * 800 }; };
