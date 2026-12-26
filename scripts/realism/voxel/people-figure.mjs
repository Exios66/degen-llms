/**
 * What the game must know of somebody without their mesh: joints, and where hats, glasses, badges and bands sit. Measured once by people-read.mjs, kept in the head of <name>_s.vox.
 */
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

function measured({ position: v, part, joints: j, bones: b, weights: w }, names) {
  const J = (name) => { const i = names.indexOf(name) * 3; return [j[i], j[i + 1], j[i + 2]]; }; const count = v.length / 3; const head = names.indexOf("head"); const [, eyeY, eyeZ] = J("eyeL");
  let top = -Infinity; let tall = 0; let crownZ = 0;
  for (let i = 0; i < count; i += 1) { const y = v[i * 3 + 1]; tall = Math.max(tall, y); if (part[i] === 1 && y > top) { top = y; crownZ = v[i * 3 + 2]; } }
  // The skull at the height of a hat's brim, with half of the hair on it.
  const ring = (y, half, ok) => { let wide = 0; let front = -Infinity; let back = Infinity; for (let i = 0; i < count; i += 1) if (Math.abs(v[i * 3 + 1] - y) < half && ok(i)) { wide = Math.max(wide, Math.abs(v[i * 3])); front = Math.max(front, v[i * 3 + 2]); back = Math.min(back, v[i * 3 + 2]); } return [wide, front, back]; };
  const onHead = (i) => b[i * 4] === head && part[i] === 1; const [wide, front, back] = ring(top - 0.06, 0.016, onHead); const [face] = ring(eyeY + 0.02, 0.012, (i) => onHead(i) && v[i * 3 + 2] > eyeZ - 0.055 && v[i * 3 + 2] < eyeZ - 0.02);
  const bridge = (() => { let z = -Infinity; for (let i = 0; i < count; i += 1) if (part[i] === 1 && Math.abs(v[i * 3]) < 0.008 && Math.abs(v[i * 3 + 1] - eyeY) < 0.01) z = Math.max(z, v[i * 3 + 2]); return Number.isFinite(z) ? z : eyeZ + 0.03; })();
  const front_ = (x, y) => { let z = -Infinity; for (let i = 0; i < count; i += 1) if (part[i] < 2 && Math.abs(v[i * 3] - x) < 0.03 && Math.abs(v[i * 3 + 1] - y) < 0.03 && w[i * 4] > 60) z = Math.max(z, v[i * 3 + 2]); return Number.isFinite(z) ? z : 0.12; };
  const chest = J("top"); const y = chest[1] + 0.03; const z = front_(0.085, y); const side = front_(0.12, y); const up = front_(0.085, y + 0.05); const slope = [clamp((z - side) / 0.035, 0, 0.8), clamp((z - up) / 0.05, -0.3, 0.8), 1]; const l = Math.hypot(...slope);
  const neck = J("neck"); const low = neck[1] - 0.235; const hand = J("handL"); const fore = J("foreL"); const way = [0, 1, 2].map((k) => fore[k] - hand[k]); const long = Math.hypot(...way);
  const band = [1, -1].map((d) => Array.from({ length: 14 }, (_, i) => { const t = i / 13; const x = d * 0.066 * (1 - t) ** 0.8; const h = neck[1] + 0.03 - (neck[1] + 0.03 - low) * t; return [x, h, front_(x, h) + 0.005]; }));
  return {
    tall, crown: [0, top, crownZ * 0.3 + (front + back) * 0.35], skull: [Math.max(0.07, wide), Math.max(0.085, (front - back) / 2)],
    anchors: { eyes: J("eyeL"), crown: [0, top, (front + back) / 2 - 0.012], nose: [0, eyeY - 0.004, bridge + 0.004], face: clamp(face, 0.062, 0.082), breast: { at: [0.085, y, z + 0.003], normal: slope.map((k) => k / l) }, sternum: { at: [0, low + 0.232 - 0.0, front_(0, low - 0.05) + 0.005] }, wrist: { at: hand.map((k, i) => k + way[i] * 0.12), way: way.map((k) => k / long), r: 0.033 }, band },
  };
}
/** What motion.js and figure-things.js need to know of somebody. */
export const figureOf = (raw, who, book) => ({ ...measured(raw, book.bones), joints: raw.joints, bones: book.bones, parents: book.parent, sex: who.sex, foot: [0.24, 0.17], girth: who.girth ?? 0, hatted: Boolean(who.hat) || COVERED.has(who.style) });
/** Who has something on the head already. */
const COVERED = new Set(["scarf", "cap"]);
