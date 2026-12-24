/**
 * The wave pool without WebGL: the same water, worked out a column at a time from the
 * nearest row to the farthest, so a tall wave hides what is behind it. It goes into a
 * small picture and is drawn up to size over the still; the guest and the floats are
 * cut-outs from one sheet (scripts/capture-wave-guest.cjs), and spray is drawn on top.
 */
import { TILE, waterTile } from "./water-tile.js";
import { CAMERA, CHOP, DROPS, HOURS, MIST, SCRAP, bow, breeze, clamp, lipAt, project, shoreZ, tallness } from "./wave-motion.js";

const { abs, cos, exp, hypot, max, min, round, sin, sqrt } = Math;
const TAU = Math.PI * 2;

/** Columns of water worked out, and share of the spray. */
const TIERS = { low: { across: 230, drops: 0.4 }, medium: { across: 320, drops: 0.7 }, high: { across: 420, drops: 1 }, ultra: { across: 520, drops: 1 } };

/** The cut-outs, in the order they stand on the sheet: what the guest is doing, or how far round they are. */
const turned = (soaked, act, degrees) => degrees.map((pitch) => ({ soaked, act, pitch }));
export const FRAMES = [
  { act: {} }, { act: { look: 1 } }, { act: { look: 0.5, coil: 0.5 } }, { act: { coil: 1 } }, { act: { reach: 1 } }, { act: { star: 1 } }, { act: { flail: 1 } },
  ...[45, 90, 135, 180, 225, 270, 315].map((yaw) => ({ act: { reach: 0.6, star: 0.4 }, yaw })),
  ...turned(false, { reach: 0.6, tuck: 0.4 }, [-30]), ...turned(false, { tuck: 1 }, [-60, -90, -120, -150, -180, -210]), ...turned(false, { star: 1 }, [-240, -270, -300, -330]),
  { soaked: true, act: {} }, { soaked: true, act: { look: 1 } }, { soaked: true, act: { coil: 1 } }, { soaked: true, act: { cheer: 1 } }, { soaked: true, act: { wipe: 1 } }, { soaked: true, act: { flail: 1 } },
  ...turned(true, { flail: 0.6, reach: 1 }, [45, 90, 130, 165, 200, 250, 300, 335]),
  ...[false, true].flatMap((soaked) => [{ soaked, act: { bask: 1 } }, ...[0, 0.25, 0.5, 0.75].map((stroke) => ({ soaked, act: { paddle: 1 }, stroke }))]),
  { float: { kind: "ring", c: 0x2fb6b4 } }, { float: { kind: "flamingo" } },
];
/** Square cells on the sheet: pixels, how many in a row, and the metres each one takes in. */
export const SHEET = { cell: 216, across: 8, metres: 1.8 };
/** How much of a cell, from the top, is above the underside of the ring. */
const AFLOAT = 0.77;
const TEAL = FRAMES.length - 2;
const REST_WET = FRAMES.findIndex((frame) => frame.soaked);
/** Dry and wet: lying back, then the four places of a paddle stroke. */
const IDLE = [TEAL - 10, TEAL - 5];

const near = (from, to, key, value) => {
  let best = from;
  for (let i = from; i < to; i += 1) if (abs((FRAMES[i][key] ?? 0) - value) < abs((FRAMES[best][key] ?? 0) - value)) best = i;
  return best;
};
const YAWS = [7, 14];
const TURNS = [14, 25];
const TUMBLE = [REST_WET + 6, REST_WET + 14];

/** Which cut-out shows what the guest is doing now, and how far to turn it as it stands on the page. */
export function frameFor(guest) {
  const { act, turned: gone } = guest;
  const pitch = ((guest.pitch[0] + gone.pitch) * 360) / TAU;
  const yaw = (((gone.yaw * 360) / TAU) % 360 + 360) % 360;
  if (guest.mode === "under" && pitch > 22 && pitch < 348) return near(...TUMBLE, "pitch", pitch);
  if (gone.pitch && pitch < -15 && pitch > -345) return near(...TURNS, "pitch", pitch);
  if (gone.yaw && yaw > 22 && yaw < 338) return near(...YAWS, "yaw", yaw);
  const wet = guest.soaked;
  if (act.paddle > 0.45) return IDLE[wet ? 1 : 0] + 1 + (Math.round((guest.idle.stroke / TAU) * 4) & 3);
  if (act.bask > 0.5) return IDLE[wet ? 1 : 0];
  if (abs(guest.gaze[0]) > 0.45) return wet ? REST_WET + 1 : 1;
  if (act.flail > 0.45) return wet ? REST_WET + 5 : 6;
  if (act.cheer > 0.4) return wet ? REST_WET + 3 : 5;
  if (act.wipe > 0.4) return wet ? REST_WET + 4 : 0;
  if (act.star > 0.45) return wet ? REST_WET + 3 : 5;
  if (act.reach > 0.45) return wet ? REST_WET + 3 : 4;
  if (act.coil > 0.45) return wet ? REST_WET + 2 : act.look > 0.35 ? 2 : 3;
  if (act.look > 0.45) return wet ? REST_WET + 1 : act.coil > 0.25 ? 2 : 1;
  return wet ? REST_WET : 0;
}

/** The sheet has her paddling with one hand and looking over one shoulder; the other side is the same thing the other way round. */
export const mirrored = (guest) => (guest.act.paddle > 0.45 ? guest.idle.side < 0 : abs(guest.gaze[0]) > 0.45 && guest.gaze[0] > 0);

/** What each hour's light does to a cut-out taken at noon. */
const TINTS = ["#ffe2cc", "#ffffff", "#ffbfa4", "#a3a6d8"];

// Sines and wave profiles come from tables; a frame asks for them a hundred thousand times.
const SINES = 2048;
const sines = Float32Array.from({ length: SINES }, (_, i) => sin((i / SINES) * TAU));
const TURN = SINES / TAU;
const wave = (v) => sines[(v * TURN + 4194304) & (SINES - 1)];
const REACH = 9;
const STEPS = 1200;
const profile = (make) => Float32Array.from({ length: STEPS }, (_, i) => make((i / STEPS) * REACH * 2 - REACH));
const sech2 = (q) => { const c = 2 / (exp(q) + exp(-q)); return c * c; };
const CROWN = profile((q) => sech2(q > 0 ? q * 1.45 : q * 0.8));
const PULL = profile((q) => exp(-((q - 2) * (q - 2)) * 1.1));
const TAIL = profile((q) => (q < 0 ? sin(-q * 2.35) * exp(q * 0.42) * (1 - sech2(q * 0.8)) : 0));
const LIP = profile(lipAt);
const WIDE = 8;
const COLS = 512;
const across = (make) => Float32Array.from({ length: COLS }, (_, i) => make((i / COLS) * WIDE * 2 - WIDE));
const SHORE = across(shoreZ);
const BOW = [-1, 1].map((side) => across((x) => bow(x, side)));
const TALL = [-1, 1].map((side) => across((x) => tallness(x, side)));

const rgb = (hex) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
const step01 = (a, b, v) => { const k = (v - a) / (b - a); return k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k); };

const sheetUrl = new URL("../../assets/venues/sets/wave-guest.webp", import.meta.url).href;
const load = (src) => new Promise((done, fail) => { const img = new Image(); img.onload = () => done(img); img.onerror = fail; img.src = src; });
const plate = (width, height) => Object.assign(document.createElement("canvas"), { width, height });

/** @param {HTMLElement} host @param {{ still: string, hour: number, tier?: string | null }} look */
export function createFlatPool(host, { still, hour, tier: asked = null }) {
  let name = asked ?? "medium";
  const canvas = plate(900, 600);
  canvas.className = "wave-canvas";
  host.append(canvas);
  const ctx = canvas.getContext("2d");
  const tile = waterTile();

  // ─── The grid: one row of water per line of the picture, and a few under its bottom edge ───
  let W; let H; let sea; let seaCtx; let shot; let pixels; let rows;
  const horizon = Array.from({ length: 3 }, () => new Float32Array(1));
  const [ex, ey, ez] = CAMERA.eye;
  const [, ay, az] = CAMERA.at;
  const span = hypot(ay - ey, az - ez);
  const C = (ez - az) / span;
  const S = (ey - ay) / span;
  const zoom = 0.5 / Math.tan((CAMERA.fov * Math.PI) / 360);
  function lay() {
    W = TIERS[name].across; H = round(W / 1.5);
    sea = plate(W, H); seaCtx = sea.getContext("2d"); shot = seaCtx.createImageData(W, H);
    pixels = new Uint32Array(shot.data.buffer);
    horizon.forEach((_, i) => { horizon[i] = new Float32Array(W); });
    const z = [];
    // Coarser under the edge of the picture, where only a tall wave shows.
    for (let at = 14.3; project(0, 0, at)[1] > 1.01; at -= 0.085) z.push(at);
    for (let at = z.at(-1); at > 5.05;) { z.push(at); const here = project(0, 0, at)[1]; let next = at - 0.01; while (next > 5 && (here - project(0, 0, next)[1]) * H < 0.9) next -= 0.004; at = next; }
    rows = z.map((at) => {
      const d = ey * S - (at - ez) * C;
      const vz = ez - at; const l = hypot(ey, vz);
      return { z: at, wide: (d * 1.5) / zoom, vy: ey / l, vz: vz / l };
    });
  }
  lay();

  // ─── What the hour changes ───
  let hue = {};
  let beach = null;
  let falls = null;
  let sheet = null;
  let cutouts = null;
  let ready = false;
  let shownHour = hour;
  const puff = plate(64, 64);
  function light(at) {
    shownHour = at;
    const h = HOURS[at] ?? HOURS[1];
    hue = Object.fromEntries(["deep", "shallow", "net", "sun", "foam", "shade"].map((key) => [key, rgb(h[key])]));
    const [r, g, b] = hue.foam;
    hue.drop = `rgb(${r} ${g} ${b})`;
    const l = hypot(...h.from);
    hue.from = h.from.map((v) => v / l);
    const p = puff.getContext("2d");
    p.clearRect(0, 0, 64, 64);
    const soft = p.createRadialGradient(32, 32, 0, 32, 32, 32);
    soft.addColorStop(0, `rgb(${r} ${g} ${b} / 0.3)`); soft.addColorStop(1, `rgb(${r} ${g} ${b} / 0)`);
    p.fillStyle = soft; p.fillRect(0, 0, 64, 64);
    if (sheet) {
      cutouts = plate(sheet.width, sheet.height);
      const c = cutouts.getContext("2d");
      c.drawImage(sheet, 0, 0);
      c.globalCompositeOperation = "multiply"; c.fillStyle = TINTS[at] ?? "#fff"; c.fillRect(0, 0, sheet.width, sheet.height);
      c.globalCompositeOperation = "destination-in"; c.drawImage(sheet, 0, 0);
    }
  }
  const FALLS = [[896, 300, 78, 140], [1071, 232, 118, 170]];
  const streaks = plate(TILE, TILE);
  {
    const s = streaks.getContext("2d"); const paint = s.createImageData(TILE, TILE);
    for (let y = 0; y < TILE; y += 1) for (let x = 0; x < TILE; x += 1) { const o = (y * TILE + x) * 4; const v = tile[(((y >> 2) * TILE + x) * 4) + 3]; paint.data[o] = paint.data[o + 1] = paint.data[o + 2] = 255; paint.data[o + 3] = max(0, v - 105) * 1.5; }
    s.putImageData(paint, 0, 0);
  }
  function dress(url, at) {
    light(at);
    load(url).then((img) => {
      const small = plate(120, 80); const s = small.getContext("2d", { willReadFrequently: true });
      s.drawImage(img, 0, 0, 120, 80);
      beach = s.getImageData(0, 0, 120, 80).data;
      // Falling water shows only where the still itself is that colour, so rocks and leaves stay in front.
      falls = FALLS.map(([x, y, w, h]) => {
        const mask = plate(w, h); const m = mask.getContext("2d", { willReadFrequently: true });
        m.drawImage(img, (x * img.width) / 1200, (y * img.height) / 800, (w * img.width) / 1200, (h * img.height) / 800, 0, 0, w, h);
        const data = m.getImageData(0, 0, w, h);
        for (let i = 0; i < data.data.length; i += 4) data.data[i + 3] = 255 * step01(4, 24, data.data[i + 2] - data.data[i]) * step01(76, 128, data.data[i + 1]);
        m.putImageData(data, 0, 0);
        return { mask, at: [x, y, w, h], work: plate(w, h) };
      });
      ready = Boolean(sheet);
    }).catch(() => { ready = Boolean(sheet); });
  }
  load(sheetUrl).then((img) => { sheet = img; light(shownHour); ready = true; }).catch(() => { ready = true; });
  dress(still, hour);

  // ─── The water ───
  const EMPTY = { z: 0, height: 0, width: 1, lean: 0, white: 0, wash: 0, trough: 0, tail: 0, lip: 0, fall: 0, side: 1, passed: 0 };
  const phases = new Float32Array(CHOP.length);
  function water(pool, marks) {
    const t = pool.chopTime;
    const lively = breeze(pool);
    const stir = min(lively, 1);
    const g = pool.guest;
    const [dr, dg, db] = hue.deep; const [sr, sg, sb] = hue.shallow; const [nr, ng, nb] = hue.net; const [fr, fg, fb] = hue.foam; const [hr, hg, hb] = hue.shade; const [ur, ug, ub] = hue.sun;
    const [lx, ly, lz] = hue.from;
    CHOP.forEach(([, , speed], i) => { phases[i] = (speed * t) % TAU; });
    const a = pool.swells[0]?.now ?? EMPTY; const b = pool.swells[1]?.now ?? EMPTY;
    const busy = a.height > 0.02 || b.height > 0.02;
    const rings = pool.rings.filter((ring) => ring.power > 0.02 && pool.t - ring.t < 4);
    pixels.fill(0);
    for (const line of horizon) line.fill(H);
    const over = g.mode === "air" ? max(0, g.y) : 0;
    const dim = 0.62 * (1 - (g.mode === "air" ? 0.6 * min(1, over * 2) : g.sunk)) / (1 + over * 1.6);
    const spread = 0.75 + over * 0.35;
    const tx1 = t * 0.021; const tz1 = t * 0.013; const tx2 = 9 - t * 0.027; const tz2 = 7.4 + t * 0.019;
    const s1 = CHOP[0]; const s2 = CHOP[1]; const s3 = CHOP[2]; const s4 = CHOP[3]; const s5 = CHOP[4];
    for (let c = 0; c < W; c += 1) {
      const sx = (c + 0.5) / W - 0.5;
      for (const rim of marks) {
        const dx = (sx * (ey * S - (rim.z - ez) * C) * 1.5) / zoom - rim.x;
        rim.at = rim.z + sqrt(max(0, rim.r * rim.r - dx * dx));
      }
      let top = H; let mark = 0; let before = 0; let beforeZ = 15; let pr = 0; let pg = 0; let pb = 0;
      for (let j = 0; j < rows.length; j += 1) {
        const row = rows[j]; const { z } = row;
        const x = ex + sx * row.wide;
        while (mark < marks.length && z < marks[mark].at) { horizon[mark][c] = top; mark += 1; }
        const col = max(0, min(COLS - 1, ((x + WIDE) * (COLS / (WIDE * 2))) | 0));
        const edge = z - SHORE[col];
        if (edge <= 0) break;
        let up = lively * (s1[3] * wave(s1[0] * x + s1[1] * z - phases[0]) + s2[3] * wave(s2[0] * x + s2[1] * z - phases[1]) + s3[3] * wave(s3[0] * x + s3[1] * z - phases[2]) + s4[3] * wave(s4[0] * x + s4[1] * z - phases[3]) + s5[3] * wave(s5[0] * x + s5[1] * z - phases[4]));
        let thrown = 0; let froth = 0; let wash = 0; let thick = 0; let crest = 0; let face = 0; let lump = 0; let hollow = 0; let tumble = z;
        if (busy) for (let k = 0; k < 2; k += 1) {
          const now = k ? b : a;
          if (now.height < 0.02) continue;
          const s = now.side > 0 ? 1 : 0;
          const q = (z - now.z - BOW[s][col]) / now.width;
          const at = ((q + REACH) * (STEPS / (REACH * 2))) | 0;
          if (at < 0 || at >= STEPS) continue;
          const tall = TALL[s][col]; const crown = CROWN[at];
          up += now.height * tall * step01(0, 0.9, edge) * (crown - now.trough * PULL[at] + now.tail * TAIL[at]);
          thrown += now.lean * tall * crown * crown;
          const big = step01(0.12, 0.95, now.height);
          const lead = step01(-0.8, 0.1, q);
          crest = max(crest, crown * lead * big);
          face = max(face, big * crown * step01(-0.3, 0.7, q));
          thick = max(thick, big * (1 - step01(1, 1.9, q)) * step01(0.25, 0.9, q));
          if (now.white > 0.01 || now.wash > 0.01) {
            const run = step01(-1.4, 1.2, now.white * 3 - abs(x + now.side * 1.6) * 0.42);
            if (now.lip > 0.01 && q > 0) {
              // The sheet flung over the face, its white edge and the dark behind it. It is already down where the guest is.
              const over = step01(-1.4, 1.2, now.white * 3 + 0.8 - abs(x + now.side * 1.6) * 0.42) * (1 - step01(2.6, 1.9, g.z - now.z) * (1 - step01(0.7, 1.7, abs(x - g.x))));
              const lip = now.lip * over * LIP[at];
              thrown += lip; up += lip * (0.12 - 0.8 * now.fall);
              const edgeOn = min(1, now.lip * 2.4) * over;
              froth = max(froth, edgeOn * step01(0.16, 0.3, q) * (1 - step01(0.36, 0.52, q)));
              hollow = max(hollow, edgeOn * step01(0.42, 0.62, q) * (1 - step01(0.8, 1.7, q)));
            }
            if (q > -1.6) tumble = q * now.width * (1 + 0.8 * now.height) - t * 0.8;
            const fall = 0.12 + now.white * run * (0.5 + 0.3 * now.fall + 1.3 * step01(-0.3, 1.2, now.passed));
            const roll = now.white * run * step01(-1.1, -0.2, q) * (1 - step01(fall * 0.3, fall * 1.15, q)) * step01(0, 0.25, now.height);
            froth = max(froth, roll);
            if (q < 0) wash = max(wash, now.wash * run * exp(q * now.width * 0.24)); else wash = max(wash, now.white * run * (1 - step01(0.6, 1.9, q)) * 0.4);
            if (roll > 0.02) { const o = (((((q * 0.16 - t * 0.13 + 900) * TILE) | 0) % TILE) * TILE + (((x * 0.21 + 20) * TILE) | 0) % TILE) * 4; lump = max(lump, roll * (tile[o + 3] / 255 - 0.3) * 0.42 * min(now.height, 0.8)); }
          }
        }
        up += lump;
        for (const ring of rings) {
          const r = hypot(x - ring.x, z - ring.z); const age = pool.t - ring.t;
          if (r > age * 1.35 + 0.9) continue;
          const front = r - age * 1.35; const band = front / (0.22 + age * 0.12);
          up += ring.power * 0.075 * exp(-age * 1.05 - band * band) * cos(front * 8);
          if (ring.power > 0.1) wash = max(wash, min(1, ring.power * 1.5) * exp(-age * 0.75) * (1 - step01(0.3 + age * 0.5, 0.75 + age * 0.9, r)));
        }
        up *= step01(0, 0.35, edge);
        const dy = up - ey; const dz = z + thrown - ez;
        const deep = -dy * S - dz * C;
        const v = (0.5 - ((dy * C - dz * S) / deep) * zoom) * H;
        const slope = (before - up) / max(0.02, beforeZ - z);
        before = up; beforeZ = z;
        if (v >= top - 0.02) continue;

        // Two sheets of small waves drifting apart give the grain; no two frames meet it alike.
        const o1 = ((((z * 0.27 + tz1 + 40) * TILE) | 0) % TILE * TILE + (((x * 0.27 + tx1 + 40) * TILE) | 0) % TILE) * 4;
        const o2 = ((((z * 0.71 + tz2 + 40) * TILE) | 0) % TILE * TILE + (((x * 0.71 + tx2 + 40) * TILE) | 0) % TILE) * 4;
        const gx = (tile[o1] + tile[o2] - 256) / 255; const gz = (tile[o1 + 1] + tile[o2 + 1] - 256) / 255;
        const lean = 0.07 + 0.09 * stir;
        let nx = gx * lean; let nz = -slope + gz * lean;
        const len = 1 / sqrt(nx * nx + nz * nz + 1); nx *= len; nz *= len;
        const facing = max(0, len * row.vy + nz * row.vz);
        const glass = 1 - facing; const fres = (0.03 + 0.97 * glass * glass * glass * glass) * 0.7;
        const depth = min(1, max(0, 0.16 + 0.75 * exp(-edge * 1.5) + (tile[o1 + 3] / 255 - 0.5) * 0.24));
        let r = dr + (sr - dr) * depth; let gg = dg + (sg - dg) * depth; let bb = db + (sb - db) * depth;
        if (thick) { const k = thick * 0.6; r += (dr * 0.55 - r) * k; gg += (dg * 0.78 - gg) * k; bb += (db * 0.86 - bb) * k; }
        if (crest) { const k = crest * 0.8; r += (sr * 0.4 + nr * 0.6 - r) * k; gg += (sg * 0.4 + ng * 0.6 - gg) * k; bb += (sb * 0.4 + nb * 0.6 - bb) * k; }
        if (hollow) { r *= 1 - 0.56 * hollow; gg *= 1 - 0.34 * hollow; bb *= 1 - 0.24 * hollow; }
        // The net of light on the floor: where the lines of two drifting nets cross.
        const qx = x + nx * 0.75; const qz = z + nz * 0.75;
        const n1 = lace(qx * 0.13 + 40 + 0.03 * wave(qz * 0.8 + t * 0.41), qz * 0.13 + 40 + t * 0.011);
        const n2 = lace(qx * 0.19 + 40.7 + t * 0.012, qz * 0.19 + 40.4 - t * 0.009);
        const lit = (step01(196, 262, n1) * 0.42 + step01(200, 262, n2) * 0.18) * (1 - 0.7 * thick) * (1 - 0.85 * face);
        r += nr * lit; gg += ng * lit; bb += nb * lit;
        if (face > 0.02) {
          const d1 = tile[((((face * 0.22 + t * 0.05 + 4) * TILE) | 0) % TILE * TILE + (((x * 0.55 + 20) * TILE) | 0) % TILE) * 4 + 2];
          const d2 = tile[((((face * 0.31 + t * 0.08 + 4) * TILE) | 0) % TILE * TILE + (((x * 1.3 + 20.3) * TILE) | 0) % TILE) * 4 + 3];
          const drawn = step01(0.3, 0.75, (d1 * d2) / 65025) * face * 0.5; r += fr * drawn; gg += fg * drawn; bb += fb * drawn;
        }
        if (beach) {
          const line = 0.672 - 0.036 * step01(1.9, 2.5, x);
          const my = min(line - 0.02, max(0.01, line - (v / H - line) * 1.05 - 0.02 - nz * 0.42 - gz * 0.03));
          const o = (((my * 80) | 0) * 120 + min(119, max(0, ((sx + 0.5 + nx * 0.1) * 120) | 0))) * 4;
          r += (beach[o] * 0.92 - r) * fres; gg += (beach[o + 1] - gg) * fres; bb += (beach[o + 2] * 1.02 - bb) * fres;
        }
        // Sun: half way between the light and the eye.
        const spark = nx * lx + len * (ly + row.vy) + nz * (lz + row.vz);
        const half = spark / hypot(lx, ly + row.vy, lz + row.vz);
        if (half > 0.965) { const k = step01(0.965, 1, half) * step01(115, 190, tile[o2 + 3]) * 0.8; r += ur * k; gg += ug * k; bb += ub * k; }

        // Foam.
        const lap = (1 - step01(0.05, 0.42 + 0.16 * wave(x * 1.7 + t * 0.83) + 0.1 * wave(x * 3.9 - t * 0.57), edge)) * 0.62;
        const gdx = x - g.x; const gdz = z - g.z; const around = sqrt(gdx * gdx + gdz * gdz);
        let cover = max(wash, lap);
        if (around < 1) cover = max(cover, (dim / 0.62) * (1 - step01(0, 0.2, abs(around - 0.7 - 0.03 * wave(t * 2.1 + x * 9)))) * 0.55);
        if (cover > 0.02 || froth > 0.02) {
          const o3 = ((((z * 0.23 + 40 + t * 0.007) * TILE) | 0) % TILE * TILE + (((x * 0.23 + 40 + gx * 0.03) * TILE) | 0) % TILE) * 4;
          const o4 = ((((z * 0.62 + 40.3 + t * 0.019) * TILE) | 0) % TILE * TILE + (((x * 0.62 + 40.3 + gx * 0.07) * TILE) | 0) % TILE) * 4;
          const web = (tile[o3 + 2] * 0.62 + tile[o4 + 2] * 0.3 + tile[o4 + 3] * 0.5) / 255 - 0.25;
          const cv = min(1, cover) * 0.86;
          let white = step01(1.02 - cv, 1.22 - cv, web + 0.12);
          let solid = 0;
          if (froth > 0.001) { const rolls = (tile[((((tumble * 0.3 + 900) * TILE) | 0) % TILE * TILE + (((x * 0.21 + 20) * TILE) | 0) % TILE) * 4 + 3] * 0.6 + tile[o4 + 3] * 0.55) / 255; solid = step01(0.62 - froth * 0.62, 0.8 - froth * 0.5, rolls * step01(0, 0.3, froth)); white = max(white, solid); }
          if (white > 0.01) {
            const roll = solid > 0.3 ? tumble : z - t * 0.3;
            const o5 = ((((roll * 0.62 + 900) * TILE) | 0) % TILE * TILE + (((x * 0.45 + 20) * TILE) | 0) % TILE) * 4;
            const bx = nx + (tile[o5] / 255 - 0.5) * 3.4; const bz = nz + (tile[o5 + 1] / 255 - 0.5) * 3.4;
            const sun = max(0, (bx * lx + len * ly + bz * lz) / sqrt(bx * bx + len * len + bz * bz));
            // Round heads of foam, dark where they meet.
            const heads = solid > 0.02 ? tile[((((roll * 0.42 + 900 + tile[o5 + 1] * 0.0005) * TILE) | 0) % TILE * TILE + (((x * 0.36 + 20 + tile[o5] * 0.0005) * TILE) | 0) % TILE) * 4 + 2] / 255 : 0;
            const k = min(1, max(0, 0.16 + 0.6 * sun + (tile[o5 + 3] / 255 - 0.45) * 0.9 + solid * (0.24 - heads * 0.5)));
            const m = white * (0.82 + 0.15 * solid);
            r += (hr + (fr - hr) * k - r) * m; gg += (hg + (fg - hg) * k - gg) * m; bb += (hb + (fb - hb) * k - bb) * m;
          }
        }
        if (around < spread) { const k = dim * (1 - step01(0.25, spread, around)); r *= 1 - 0.6 * k; gg *= 1 - 0.28 * k; bb *= 1 - 0.16 * k; }
        r = min(255, r); gg = min(255, gg); bb = min(255, bb);
        const alpha = 255 * step01(0.02, 0.26 + 0.05 * wave(x * 5 + t), edge);

        const from = max(0, round(v)); const to = min(H, round(top));
        const tallness = to - from;
        for (let y = to - 1, i = 1; y >= from; y -= 1, i += 1) {
          // A steep face covers several lines at once; run the colour along it.
          const k = tallness > 1 && top < H ? i / tallness : 1;
          pixels[y * W + c] = (alpha << 24) | ((pb + (bb - pb) * k) << 16) | ((pg + (gg - pg) * k) << 8) | (pr + (r - pr) * k);
        }
        pr = r; pg = gg; pb = bb;
        top = v;
      }
      while (mark < marks.length) { horizon[mark][c] = top; mark += 1; }
    }
    seaCtx.putImageData(shot, 0, 0);
  }

  /** The lace of the tile, smoothed: the net on the floor is drawn far bigger than the tile. */
  function lace(u, v) {
    const x = u * TILE; const y = v * TILE; const x0 = x | 0; const y0 = y | 0; const fx = x - x0; const fy = y - y0;
    const a = (y0 % TILE) * TILE; const b = ((y0 + 1) % TILE) * TILE; const l = x0 % TILE; const r = (x0 + 1) % TILE;
    return (tile[(a + l) * 4 + 2] * (1 - fx) + tile[(a + r) * 4 + 2] * fx) * (1 - fy) + (tile[(b + l) * 4 + 2] * (1 - fx) + tile[(b + r) * 4 + 2] * fx) * fy;
  }

  // ─── Everything else ───
  const scaleAt = (deep) => (zoom * canvas.height) / deep;
  function cutout(index, x, y, z, { roll = 0, sx = 1, sy = 1, wade = false, alpha = 1 } = {}) {
    if (!cutouts) return;
    const [u, v, deep] = project(x, y, z);
    const size = SHEET.metres * scaleAt(deep);
    // Afloat, what hangs below the ring is under water.
    const shown = wade ? AFLOAT : 1;
    ctx.save();
    ctx.translate(u * canvas.width, v * canvas.height);
    ctx.rotate(roll);
    ctx.scale(sx, sy);
    ctx.globalAlpha = alpha;
    ctx.drawImage(cutouts, (index % SHEET.across) * SHEET.cell, Math.floor(index / SHEET.across) * SHEET.cell, SHEET.cell, SHEET.cell * shown, -size / 2, -size / 2, size, size * shown);
    ctx.restore();
  }
  /** Lay the water that is nearer than something back over it. */
  function cover(line, x, y, z) {
    const [u, , deep] = project(x, y, z);
    const half = (SHEET.metres * 0.5 * zoom) / deep / 1.5;
    const from = max(0, Math.floor((u - half) * W)); const to = min(W - 1, Math.ceil((u + half) * W));
    if (to <= from) return;
    const kx = canvas.width / W; const ky = canvas.height / H;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(from * kx, canvas.height);
    for (let c = from; c <= to; c += 1) ctx.lineTo((c + 0.5) * kx, line[c] * ky);
    ctx.lineTo((to + 1) * kx, canvas.height);
    ctx.clip();
    ctx.drawImage(sea, 0, 0, canvas.width, canvas.height);
    ctx.restore();
  }
  function fallingWater(t) {
    if (!falls) return;
    const kx = canvas.width / 1200; const ky = canvas.height / 800;
    falls.forEach(({ mask, at: [x, y, w, h], work }, i) => {
      const f = work.getContext("2d");
      f.globalCompositeOperation = "source-over"; f.clearRect(0, 0, w, h);
      // Two sheets at speeds that never fall in step.
      for (const [speed, wide, from] of [[92, 1, 0], [137, 1.7, 61]]) {
        const long = h * 1.6; const off = (t * speed * (1 + i * 0.13) + from) % long;
        f.drawImage(streaks, 0, off, w * wide, long); f.drawImage(streaks, 0, off - long, w * wide, long);
      }
      f.globalCompositeOperation = "destination-in"; f.drawImage(mask, 0, 0);
      ctx.globalAlpha = 0.42; ctx.drawImage(work, x * kx, y * ky, w * kx, h * ky); ctx.globalAlpha = 1;
    });
  }
  function spray(pool) {
    const { drops } = pool;
    const most = DROPS * TIERS[name].drops;
    ctx.fillStyle = hue.drop; ctx.strokeStyle = hue.drop; ctx.lineCap = "round";
    for (let i = 0, n = 0; i < DROPS && n < most; i += 1) {
      const o = i * 9;
      const life = drops[o + 7];
      if (life <= 0) continue;
      n += 1;
      const [u, v, deep] = project(drops[o], drops[o + 1], drops[o + 2]);
      if (deep < 0.6) continue;
      const px = u * canvas.width; const py = v * canvas.height; const r = drops[o + 6] * scaleAt(deep);
      if (drops[o + 6] > SCRAP && drops[o + 6] < MIST) { ctx.globalAlpha = min(0.4, life * 1.6); ctx.lineWidth = r * 0.9; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + drops[o + 3] * r * 0.5 + 0.1, py - drops[o + 4] * r * 0.5); ctx.stroke(); continue; }
      if (drops[o + 6] > MIST) { const size = r * (1.9 - min(1, life * 4)) * 2.2; ctx.globalAlpha = min(1, life * 2); ctx.drawImage(puff, px - size / 2, py - size / 2, size, size); continue; }
      ctx.globalAlpha = min(0.92, life * 4);
      ctx.lineWidth = max(0.8, r * 1.35);
      ctx.beginPath(); ctx.moveTo(px, py);
      ctx.lineTo(px + drops[o + 3] * r * 0.32 + 0.1, py - drops[o + 4] * r * 0.32); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function resize() {
    const { clientWidth: w } = host;
    if (!w) return;
    canvas.width = round(min(1200, max(320, w * min(2, window.devicePixelRatio || 1)))); canvas.height = round(canvas.width / 1.5);
  }
  const sizer = typeof ResizeObserver === "function" ? new ResizeObserver(resize) : null;
  sizer?.observe(host);
  resize();

  let slow = 0;
  /** The cut-out of her that is up, the one before it and how long ago they changed. */
  const pose = { index: 0, flip: 1, was: 0, turned: 1, since: 9 };
  /** Where each float meets the water in front of it: middle and radius, nearest first. */
  const marks = [0.7, 0.53, 0.53].map((r) => ({ x: 0, z: 0, r, at: 0 }));
  return {
    canvas,
    get ready() { return ready; },
    dress,
    /** @param {import("./wave-motion.js").WavePool} pool */
    draw(pool, dt = 0) {
      const began = performance.now();
      const { guest: g, floats: [teal, bird] } = pool;
      [g, bird, teal].forEach((at, i) => { marks[i].x = at.x; marks[i].z = at.z; });
      marks[0].r = g.mode === "air" ? 0 : 0.7;
      water(pool, marks);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      fallingWater(pool.chopTime);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(sea, 0, 0, canvas.width, canvas.height);
      for (const [at, index, line] of [[teal, TEAL, 2], [bird, TEAL + 1, 1]]) {
        cutout(index, at.x, at.y + 0.1, at.z, { roll: -at.roll[0], sy: 1 + at.pitch[0] * 0.35 });
        cover(horizon[line], at.x, at.y, at.z);
      }
      const s = g.squash[0];
      const turn = g.mode === "under" || abs(g.turned.pitch) > 0.3 ? 0 : g.pitch[0];
      const afloat = g.mode === "float" || g.mode === "press";
      const index = frameFor(g); const flip = afloat && mirrored(g) ? -1 : 1;
      pose.since += dt;
      if (index !== pose.index || flip !== pose.flip) { Object.assign(pose, { was: pose.index, turned: pose.flip, index, flip, since: 0 }); }
      const how = { roll: -(g.roll[0] + g.turned.roll), sx: 1 - s * 0.45, sy: (1 + s) * (1 - clamp(turn, -0.4, 0.4) * 0.28), wade: afloat };
      // Afloat she melts from one pose into the next; in the air it goes too fast to need it.
      const k = afloat ? min(1, pose.since / 0.14) : 1;
      if (k < 1) cutout(pose.was, g.x, g.y + 0.11, g.z, { ...how, sx: how.sx * pose.turned });
      cutout(index, g.x, g.y + 0.11, g.z, { ...how, sx: how.sx * flip, alpha: k });
      cover(horizon[0], g.x, g.y, g.z);
      spray(pool);
      // Fewer columns before fewer frames.
      if (asked) return;
      slow = max(0, slow + (performance.now() - began > 13 ? 1 : -0.5));
      const lower = Object.keys(TIERS)[Object.keys(TIERS).indexOf(name) - 1];
      if (slow > 60 && lower) { slow = 0; name = lower; lay(); }
    },
    dispose() { sizer?.disconnect(); canvas.remove(); },
  };
}
