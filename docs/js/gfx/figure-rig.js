/**
 * How the pieces of somebody made of cubes go with their bones. Every piece is solid and hangs on one bone; what a bone alone cannot say is worked out here:
 * soles flat on the floor, which of the hands (open, round a glass, a fist…) is shown, skirts and the tails of jackets that hang from the hips over the legs
 * and swing a little late, hair that stays on the back while the head turns.
 *
 *   const rig = new Rig(shape.slots, figure, shape.measures);   rig.write(frame, out)      one matrix a slot, called by Frame.update
 *   rig.hat = true; rig.hands = [pose, pose]; rig.floor = 0     what the person says before that
 */
import { MathUtils } from "../../vendor/three.bundle.js";

const { clamp, smoothstep, lerp } = MathUtils; const { hypot, exp, abs, max, min, sqrt } = Math;
/** Hands there are cubes for, and the hands of motion.js they stand for. */
export const HANDS = { rest: "soft", open: "flat", glass: "glass", phone: "phone", grip: "grip", card: "card", point: "point" };
const NAMES = Object.keys(HANDS);
const FULL = new Float32Array(9);

/** Turn as nine numbers, row by row. */
function matrix(q, i, o) {
  const x = q[i]; const y = q[i + 1]; const z = q[i + 2]; const w = q[i + 3]; const x2 = x + x; const y2 = y + y; const z2 = z + z; const xx = x * x2; const xy = x * y2; const xz = x * z2; const yy = y * y2; const yz = y * z2; const zz = z * z2; const wx = w * x2; const wy = w * y2; const wz = w * z2;
  o[0] = 1 - yy - zz; o[1] = xy - wz; o[2] = xz + wy; o[3] = xy + wz; o[4] = 1 - xx - zz; o[5] = yz - wx; o[6] = xz - wy; o[7] = yz + wx; o[8] = 1 - xx - yy; return o;
}
const norm = (v) => { const l = hypot(v[0], v[1], v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; return v; };
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const cross = (a, b, o) => { const x = a[1] * b[2] - a[2] * b[1]; const y = a[2] * b[0] - a[0] * b[2]; o[2] = a[0] * b[1] - a[1] * b[0]; o[0] = x; o[1] = y; return o; };

export class Rig {
  /** @param {{ name: string, bone: string, frame: number[], origin: number[], pivot?: number[], high?: number, under?: number, walls?: number[] }[]} slots @param {object} figure @param {object} measures of people.py */
  constructor(slots, figure, measures, hands = null) {
    this.figure = figure; this.measures = measures; this.poses = hands; this.hat = false; this.hands = [null, null]; this.shown = ["rest", "rest"]; this.floor = 0; this.swing = 1; this.t = null; this.now = 0;
    const J = figure.joints; const bone = (name) => figure.bones.indexOf(name); this.bone = Object.fromEntries(["hips", "head", "top", "neck", ...["thigh", "shin", "foot", "toe"].flatMap((b) => [`${b}L`, `${b}R`])].map((n) => [n, bone(n)]));
    this.slots = slots.map((s) => { const b = bone(s.bone); return { ...s, b, side: s.name.endsWith("R") ? 1 : 0, kind: kindOf(s.name), hand: NAMES.find((n) => s.name === `${n}L` || s.name === `${n}R`) ?? null, off: [0, 1, 2].map((k) => s.origin[k] - J[b * 3 + k]) }; });
    // How far the heel reaches back from the ankle.
    this.heels = ["footL", "footR"].map((n) => { const s = this.slots.find((x) => x.name === n); if (s?.back === undefined) return 0.06; const f = s.frame; return clamp(-(s.back + s.off[0] * f[2] + s.off[1] * f[5] + s.off[2] * f[8]), 0.03, 0.2); });
    this.rings = this.slots.filter((s) => s.kind === "skirt").map((s) => ({ slot: s, tier: Number(s.name.slice(5)) })).sort((a, b) => a.tier - b.tier); this.R = new Float32Array(9); this.H = new Float32Array(9); this.feet = [new Float32Array(9), new Float32Array(9)]; this.lifts = [0, 0];
    // How the legs hang while the body stands as it was modelled: heights of hip, knee and ankle, and the line half way between both legs.
    const at = (n, k) => (J[this.bone[`${n}L`] * 3 + k] + J[this.bone[`${n}R`] * 3 + k]) / 2; this.rest = { hip: at("thigh", 1), thigh: at("thigh", 1) - at("shin", 1), shin: at("shin", 1) - at("foot", 1), z: ["thigh", "shin", "foot"].map((n) => at(n, 2)), x: ["thigh", "shin", "foot"].map((n) => J[this.bone[`${n}L`] * 3]) };
  }

  /** The same person after their shape has got more pieces. */
  for(slots) { if (slots.length === this.slots.length) return this; const next = new Rig(slots, this.figure, this.measures, this.poses); next.hat = this.hat; next.shown = this.shown; return next; }

  /** @param {object} frame solved @param {Float32Array} m sixteen numbers a slot */
  write(frame, m) {
    const { at, way } = frame; const dt = this.t === null ? 1 : clamp(this.now - this.t, 0, 0.1); this.t = this.now; this._soles(at, way); if (this.rings.length) this._skirt(at, way, dt); this._hands();
    for (let i = 0; i < this.slots.length; i += 1) {
      const s = this.slots[i]; const o = i * 16; let { R } = this; let x = at[s.b * 3]; let y = at[s.b * 3 + 1]; let z = at[s.b * 3 + 2]; let { off } = s;
      if ((s.kind === "crown" && this.hat) || (s.hand && s.hand !== this.shown[s.side])) { m.fill(0, o, o + 16); m[o + 15] = 1; continue; }
      if (s.kind === "skirt") { R = s.R; [x, y, z] = s.at; off = s.own; }
      else if (s.kind === "tail") { this._tail(s, at, way, dt); R = s.R; [x, y, z] = s.at; off = s.own; }
      else if (s.kind === "foot") { R = this.feet[s.side]; y += this.lifts[s.side]; if (s.bone.startsWith("toe")) { const f = this.toes?.[s.side]; if (f) { R = f.R; x = f.x; y = f.y; z = f.z; } } }
      else matrix(way, s.b * 4, R);
      const f = s.frame;
      for (let c = 0; c < 3; c += 1) { m[o + c * 4] = R[0] * f[c] + R[1] * f[3 + c] + R[2] * f[6 + c]; m[o + c * 4 + 1] = R[3] * f[c] + R[4] * f[3 + c] + R[5] * f[6 + c]; m[o + c * 4 + 2] = R[6] * f[c] + R[7] * f[3 + c] + R[8] * f[6 + c]; m[o + c * 4 + 3] = 0; }
      m[o + 12] = x + R[0] * off[0] + R[1] * off[1] + R[2] * off[2]; m[o + 13] = y + R[3] * off[0] + R[4] * off[1] + R[5] * off[2]; m[o + 14] = z + R[6] * off[0] + R[7] * off[1] + R[8] * off[2]; m[o + 15] = 1;
    }
  }

  /** Which hand is shown: the one of ours whose fingers lie most like those wanted; it changes only for a clearly better one. */
  _hands() {
    if (!this.poses) return;
    for (let s = 0; s < 2; s += 1) {
      const want = this.hands[s]; if (!want) { this.shown[s] = "rest"; continue; } let best = null; let least = Infinity;
      for (const name of NAMES) { const pose = this.poses[HANDS[name]]; let d = 0; for (let i = 0; i < 45; i += 1) d += (pose[i] - want[i]) ** 2 * (i < 9 ? 0.5 : 1); if (name === this.shown[s]) d = d * 0.72 - 0.05; if (d < least) { least = d; best = name; } } this.shown[s] = best;
    }
  }

  /** Soles that are almost on the floor lie on it, and nothing goes through it. */
  _soles(at, way) {
    const { joints: J } = this.figure; const { bone } = this; this.toes ??= [0, 1].map(() => ({ R: new Float32Array(9), x: 0, y: 0, z: 0 }));
    for (let s = 0; s < 2; s += 1) {
      const side = s ? "R" : "L"; const f = bone[`foot${side}`]; const t = bone[`toe${side}`]; const R = matrix(way, f * 4, this.feet[s]); const T = this.toes[s]; matrix(way, t * 4, T.R); T.x = at[t * 3]; T.y = at[t * 3 + 1]; T.z = at[t * 3 + 2]; this.lifts[s] = 0; if (this.floor === null) continue;
      // Heel and ball under the ankle, along the foot.
      const fx = J[t * 3] - J[f * 3]; const fz = J[t * 3 + 2] - J[f * 3 + 2]; const l = hypot(fx, fz) || 1; const ankle = J[f * 3 + 1]; const low = (k) => at[f * 3 + 1] + R[3] * (fx / l) * k - R[4] * ankle + R[5] * (fz / l) * k;
      const heel = low(-this.heels[s]) - this.floor; const ball = low(l) - this.floor; const lowest = min(heel, ball); if (lowest < -0.09) continue;
      const flat = smoothstep(R[4], 0.955, 0.992) * (1 - smoothstep(max(abs(heel), abs(ball)), 0.018, 0.04)); if (flat > 0) level(R, flat);
      const under = min(low(-this.heels[s]), low(l)) - this.floor; this.lifts[s] = under < 0 ? -under : -under * flat;
      // The toes go on from the ball of the foot, wherever that is now; flat if the ball is near the floor.
      T.x = at[f * 3] + R[0] * (J[t * 3] - J[f * 3]) + R[1] * (J[t * 3 + 1] - ankle) + R[2] * (J[t * 3 + 2] - J[f * 3 + 2]); T.y = at[f * 3 + 1] + this.lifts[s] + R[3] * (J[t * 3] - J[f * 3]) + R[4] * (J[t * 3 + 1] - ankle) + R[5] * (J[t * 3 + 2] - J[f * 3 + 2]); T.z = at[f * 3 + 2] + R[6] * (J[t * 3] - J[f * 3]) + R[7] * (J[t * 3 + 1] - ankle) + R[8] * (J[t * 3 + 2] - J[f * 3 + 2]);
      const near = 1 - smoothstep(low(l) + this.lifts[s] - this.floor, 0.012, 0.035); if (near > 0) level(T.R, near * smoothstep(T.R[4], 0.7, 0.85)); const tip = T.y - T.R[4] * J[t * 3 + 1] + min(0, T.R[3] * (fx / l) * 0.07 + T.R[5] * (fz / l) * 0.07) - this.floor; if (tip < 0) T.y -= tip; else if (near > 0) T.y -= min(tip, 0.012) * near;
    }
  }

  /**
   * Rings of cloth from the hips down. Seen from the side cloth has a front line and a back line: at every height the front one lies on whichever leg is farther
   * forward there, the back one on the other, both as far from it as they were made (closer where a leg lifts them), and what swings lags a little. A ring is put
   * between two heights of these lines; all this in the space of the hips as they stood when the body was modelled.
   */
  _skirt(at, way, dt) {
    const { rest, bone, H, rings, figure: { joints: J } } = this; matrix(way, bone.hips * 4, H); const h = bone.hips * 3; const legs = this.legs ??= [0, 1].map(() => ({ p: [0, 1, 2].map(() => [0, 0, 0]), a: [0, 0] }));
    const { thigh, shin, x: wide, z: line } = rest; const knee = thigh; const lean0 = [Math.atan2(line[1] - line[0], thigh), Math.atan2(line[2] - line[1], shin)];
    for (let s = 0; s < 2; s += 1) {
      const { p, a } = legs[s]; ["thigh", "shin", "foot"].forEach((n, i) => { const k = bone[n + (s ? "R" : "L")] * 3; const x = at[k] - at[h]; const y = at[k + 1] - at[h + 1]; const z = at[k + 2] - at[h + 2]; const o = p[i]; o[0] = H[0] * x + H[3] * y + H[6] * z + J[h]; o[1] = H[1] * x + H[4] * y + H[7] * z + J[h + 1]; o[2] = H[2] * x + H[5] * y + H[8] * z + J[h + 2]; });
      for (let i = 0; i < 2; i += 1) a[i] = angle(Math.atan2(p[i + 1][2] - p[i][2], p[i][1] - p[i + 1][1]) - lean0[i]);
    }
    const floor = J[h + 1] - at[h + 1] + (this.floor ?? -1); const levels = this.levels ??= [...rings.map(({ slot }) => slot), null].map(() => ({ F: [0, 0], B: [0, 0], f: null, b: null, X: 1 })); let start = 0;
    for (let i = 0; i <= rings.length; i += 1) {
      const { slot } = rings[min(i, rings.length - 1)]; const last = i === rings.length; const { walls, legs: inner } = slot; const front = walls[last ? 3 : 0]; const back = walls[last ? 4 : 1]; const side = walls[last ? 5 : 2]; const down = rest.hip - (last ? slot.under - 0.012 : slot.high); if (!i) start = down;
      const middle = down < thigh ? lerp(line[0], line[1], down / thigh) : lerp(line[1], line[2], (down - thigh) / shin); const legX = down < thigh ? lerp(wide[0], wide[1], down / thigh) : lerp(wide[1], wide[2], (down - thigh) / shin);
      const round = inner ? inner[last ? 2 : 0] : 0.088; const off = inner ? inner[last ? 3 : 1] - middle : 0; const L = levels[i]; let first = -Infinity; let least = Infinity; let far = 0; let mean = 0; const spots = [];
      for (let s = 0; s < 2; s += 1) {
        // The way the cloth faces changes gently over hip and knee.
        const { p, a } = legs[s]; const [u, v, k, own] = down < thigh ? [p[0], p[1], down / thigh, a[0]] : [p[1], p[2], (down - thigh) / shin, a[1]]; const turn = lerp(lerp(0, a[0], smoothstep(down, start - 0.02, start + 0.15)), a[1], smoothstep(down, knee - 0.11, knee + 0.11)); const bent = smoothstep(abs(turn), 0.25, 1.1); const y = lerp(u[1], v[1], k); const z = lerp(u[2], v[2], k); const miter = min(1.3, 1 / max(0.3, Math.cos(turn - own)));
        const n = [Math.sin(turn), Math.cos(turn)]; const ahead = lerp(front - middle, min(front - middle, round + off + 0.012), bent) * miter; const behind = lerp(middle - back, min(middle - back, round - off + 0.012), bent * 0.8); spots.push({ y, z, n, ahead, behind, need: round + off + 0.004, tight: round - off + 0.004 }); mean += turn / 2; far = max(far, abs(lerp(u[0], v[0], k)));
      }
      const ny = Math.sin(mean); const nz = Math.cos(mean); const F = [0, 0]; const B = [0, 0]; for (const q of spots) { const fy = q.y + q.n[0] * q.ahead; const fz = q.z + q.n[1] * q.ahead; const by = q.y - q.n[0] * q.behind; const bz = q.z - q.n[1] * q.behind; const f = fy * ny + fz * nz; const b = by * ny + bz * nz; if (f > first) { first = f; F[0] = fy; F[1] = fz; } if (b < least) { least = b; B[0] = by; B[1] = bz; } }
      // Cloth comes after the leg, but never so late that the leg would come out.
      const fresh = !L.f || dt > 0.09; const k = 1 - exp(-dt * (20 - 9 * i / rings.length)); if (fresh) { L.f = [...F]; L.b = [...B]; } else for (let e = 0; e < 2; e += 1) { L.f[e] += (F[e] - L.f[e]) * k; L.b[e] += (B[e] - L.b[e]) * k; }
      let push = 0; let pull = 0; for (const q of spots) { push = max(push, (q.y - L.f[0]) * ny + (q.z - L.f[1]) * nz + q.need); pull = max(pull, (L.b[0] - q.y) * ny + (L.b[1] - q.z) * nz + q.tight); }
      L.F[0] = L.f[0] + ny * push; L.F[1] = L.f[1] + nz * push; L.B[0] = L.b[0] - ny * pull; L.B[1] = L.b[1] - nz * pull;
      // Under the knees it hangs: a foot that is lifted behind does not lift the hem.
      if (down > thigh) { const drop = floor + (last ? slot.under : slot.high); const up = levels[i - 1]; const long = (rings[i - 1].slot.high - rings[i - 1].slot.under) * 1.45; for (const e of ["F", "B"]) { const p = L[e]; if (p[0] <= drop) continue; const reach = sqrt(max(0, long * long - (p[1] - up[e][1]) ** 2)); p[0] = min(p[0], max(drop, up[e][0] - reach)); }
        // From a knee that swings ahead it falls straight down, it does not go back with the shin.
        const hang = 1 - smoothstep(max(legs[0].a[0], legs[1].a[0]), 0.8, 1.2); L.F[1] = max(L.F[1], lerp(L.F[1], up.F[1] - 0.16 * (up.F[0] - L.F[0]), hang));
        // The heel of that foot carries it.
        for (let s = 0; s < 2; s += 1) { const j = bone[s ? "toeR" : "toeL"] * 3; const x = at[j] - at[h]; const y = at[j + 1] - at[h + 1]; const z = at[j + 2] - at[h + 2]; const [, , f] = legs[s].p; const hy = f[1] - (H[1] * x + H[4] * y + H[7] * z + J[h + 1] - f[1]) * 0.55; const hz = f[2] - (H[2] * x + H[5] * y + H[8] * z + J[h + 2] - f[2]) * 0.55 - 0.1 * smoothstep(hy - f[1], 0, 0.06) - 0.02; const k = smoothstep(hy + 0.44 - L.B[0], 0, 0.5); if (hz < L.B[1]) L.B[1] += (hz - L.B[1]) * k; } }
      const X = max(1, (far + min(side - legX, round + 0.012)) / side); L.X = fresh || X > L.X ? X : L.X + (X - L.X) * k;
    }
    rings.forEach(({ slot }, i) => {
      // The turn, slant and stretch that bring the walls it was made with onto the lines.
      const { F: a, B: b, X } = levels[i]; const { F: c, B: d, X: X2 } = levels[i + 1]; const { high, under: low, walls: [front, back, , front2, back2] } = slot; const tall = high - low;
      const ey = -tall; const ez = (front2 - front) * 0.6 + (back2 - back) * 0.4; const Ey = (c[0] - a[0]) * 0.6 + (d[0] - b[0]) * 0.4; const Ez = (c[1] - a[1]) * 0.6 + (d[1] - b[1]) * 0.4; const gz = (front + front2 - back - back2) / 2; const Gy = (a[0] + c[0] - b[0] - d[0]) / 2; const Gz = (a[1] + c[1] - b[1] - d[1]) / 2;
      const zy = Gy / gz; const zz = Gz / gz; const yy = (Ey - ez * zy) / ey; const yz = (Ez - ez * zz) / ey; const B = min(1.5, max(X, X2)); const R = slot.R ??= new Float32Array(9);
      for (let r = 0; r < 3; r += 1) { const u = H[r * 3 + 1]; const w = H[r * 3 + 2]; R[r * 3] = H[r * 3] * B; R[r * 3 + 1] = u * yy + w * yz; R[r * 3 + 2] = u * zy + w * zz; }
      const my = (a[0] + c[0] + b[0] + d[0]) / 4 - J[h + 1]; const mz = (a[1] + c[1] + b[1] + d[1]) / 4 - J[h + 2]; slot.at = [0, 1, 2].map((r) => at[h + r] + H[r * 3 + 1] * my + H[r * 3 + 2] * mz); slot.own = [slot.origin[0], slot.origin[1] - (high + low) / 2, slot.origin[2] - (front + front2 + back + back2) / 4];
    });
  }

  /** Long hair lies on the back: it goes only part of the way with the head. */
  _tail(s, at, way, dt) {
    const { bone, figure: { joints: J } } = this; const h = bone.head; const t = bone.top; const R = s.R ??= new Float32Array(9); matrix(way, h * 4, FULL); const p = s.pivot.map((v, i) => v - J[h * 3 + i]); s.at = [0, 1, 2].map((i) => at[h * 3 + i] + FULL[i * 3] * p[0] + FULL[i * 3 + 1] * p[1] + FULL[i * 3 + 2] * p[2]); s.own = s.origin.map((v, i) => v - s.pivot[i]);
    const q = s.q ??= [0, 0, 0, 1]; let dot = 0; for (let i = 0; i < 4; i += 1) dot += way[h * 4 + i] * way[t * 4 + i]; const goal = [0, 1, 2, 3].map((i) => way[t * 4 + i] * Math.sign(dot || 1) * 0.55 + way[h * 4 + i] * 0.45); const k = s.init && dt < 0.09 ? 1 - exp(-dt * 12) : 1; s.init = true; let same = 0; for (let i = 0; i < 4; i += 1) same += q[i] * goal[i]; if (same < 0) for (let i = 0; i < 4; i += 1) goal[i] = -goal[i]; for (let i = 0; i < 4; i += 1) q[i] += (goal[i] - q[i]) * k; const l = hypot(...q) || 1; for (let i = 0; i < 4; i += 1) q[i] /= l; matrix(q, 0, R);
  }
}

const kindOf = (name) => (name.startsWith("skirt") ? "skirt" : name === "crown" || name === "tail" ? name : /^(foot|toe)/.test(name) ? "foot" : "");

/** Lean a turn toward the one that only turns about the upright. */
function level(R, k) {
  const l = hypot(R[2], R[8]) || 1; const s = R[2] / l; const c = R[8] / l; const flat = [c, 0, s, 0, 1, 0, -s, 0, c]; for (let i = 0; i < 9; i += 1) R[i] += (flat[i] - R[i]) * k; if (k >= 1) return;
  const z = norm([R[2], R[5], R[8]]); const y = norm([R[1], R[4], R[7]]); const x = norm(cross(y, z, [0, 0, 0])); cross(z, x, y); for (let i = 0; i < 3; i += 1) { R[i * 3] = x[i]; R[i * 3 + 1] = y[i]; R[i * 3 + 2] = z[i]; }
}
