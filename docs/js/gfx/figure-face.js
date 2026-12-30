/**
 * Faces are small drawings that come with each figure (`face` in the header of the file) and lie on the flat front of the head: one letter for HALF a cube, seen from before them left to right, top to bottom.
 * { colours: { d: [r, g, b], l: [r, g, b, share], … }, brow: [column, row, "…", …], nose, over, eyes: { open, half, shut }, mouth: { rest, smile, wide, talk1, talk2, talk3, round }, blush: [x, y, size, r, g, b, share] };
 * "." shows what is below, `over` is a moustache or glasses.
 *   faceDyed(face, dyes)             the same drawing for whoever chose another skin or hair
 *   faceState(move.face, extra)      what the numbers of motion.js come to
 *   faceTone(face, paint, sub, state) colour of a dot, 0..255; sub 0: the side of a cube, 1 to 4: a quarter of its front
 */
const coded = (c) => 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const mixed = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
/** The brows go with the hair, lips and nose with the skin: as faces.py does it. */
export function faceDyed(face, dyes) {
  const [, , hair, skin] = dyes; if (!face || !skin) return face; const S = skin.map(coded); const colours = { ...face.colours }; const lip = mixed(mixed(S, [168, 60, 56], 0.48), [0, 0, 0], 0.1); const put = (key, c) => { if (colours[key]) colours[key] = [...c, ...colours[key].slice(3)]; };
  put("l", lip); put("k", lip); if (face.blush) put("n", mixed(S, face.blush.slice(3, 6), 0.35)); if (hair) { const brow = mixed(mixed(hair.map(coded), [0, 0, 0], 0.12), S, 0.06); put("b", brow); put("c", brow); } return { ...face, colours };
}
const REST = { blink: 0, mouth: 0, smile: 0.2, brow: 0, eyeX: 0, eyeY: 0 };
/** lids 0 open, 1 half, 2 shut; open 0 to 3; smile 0 to 2; brow 0 or 1; round: an "o". */
export function faceState(face = REST, { round = 0, still = false } = {}) {
  const lids = still ? 0 : face.blink > 0.7 ? 2 : face.blink > 0.3 ? 1 : 0;
  return { lids, x: 0, y: 0, open: face.mouth > 0.62 ? 3 : face.mouth > 0.3 ? 2 : face.mouth > 0.1 ? 1 : 0, smile: face.smile > 0.6 ? 2 : face.smile < -0.1 ? 0 : 1, brow: face.brow > 0.3 ? 1 : 0, round: round > 0.5 ? 1 : 0 };
}
export function faceTone(face, { rgb, cell, bare }, sub, state) {
  if (!face) return rgb; let c = rgb; const x = cell[0] * 2 + (sub ? (sub - 1) & 1 : 0); const y = cell[1] * 2 + (sub ? (sub - 1) >> 1 : 0);
  if (bare && face.blush) { const [bx, by, size, r, g, b, share] = face.blush; const k = share * Math.exp(-((Math.abs(x + 0.5) - bx) ** 2 * 0.8 + (y + 0.5 - by) ** 2 * 1.3) / size ** 2); c = [r, g, b].map((q, i) => c[i] + (q - c[i]) * k); }
  if (!sub) return c;
  const { eyes, mouth } = face; const e = state.lids === 2 ? eyes.shut : state.lids === 1 ? eyes.half ?? eyes.open : eyes.open; const m = state.round && state.open ? mouth.round : state.open ? mouth[`talk${state.open}`] : state.smile > 1 ? mouth.wide : state.smile > 0 ? mouth.smile : mouth.rest;
  for (const [layer, up] of [[face.nose, 0], [m, 0], [face.over, 0], [e, 0], [face.brow, state.brow > 0 ? 1 : 0]]) { if (!layer || y > layer[1] + up) continue; const row = layer[2 + layer[1] + up - y]; const q = row && face.colours[row[x - layer[0]]]; if (q) c = q.length > 3 ? c.map((v, i) => v + (q[i] - v) * q[3]) : q; }
  return c;
}
