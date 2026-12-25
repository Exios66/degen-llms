/**
 * Faces, drawn on the cubes they are made of: which colour each cube of the eyes and the mouth has at a moment. Cubes are 1 cm near the eye, 2 and 4 cm farther
 * away, and numbered from between the eyes: x to their left, y up. The eyes are three cubes wide and two high, their middles 7 cm apart.
 *
 *   faceState(move.face, extra)      what the numbers of motion.js come to in whole cubes
 *   faceTone(zone, cell, state, …)   colour of a cube as light
 */
const light = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4); const lit = (hex) => [16, 8, 0].map((s) => light(((hex >> s) & 255) / 255));
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k); const bright = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

const REST = { blink: 0, mouth: 0, smile: 0.2, brow: 0, eyeX: 0, eyeY: 0 };
/** lids 0 open, 1 half, 2 shut; x, y where the iris is, -1 to 1; open 0 to 3; smile -1 to 2; brow 0 or 1 (-1: a frown); round: an "o". */
export function faceState(face = REST, { round = 0, still = false } = {}) {
  const lids = still ? 0 : face.blink > 0.7 ? 2 : face.blink > 0.3 ? 1 : 0; const step = (v, most) => (v > most ? 1 : v < -most ? -1 : 0);
  return { lids, x: step(face.eyeX, 0.15), y: step(-face.eyeY, 0.17), open: face.mouth > 0.62 ? 3 : face.mouth > 0.3 ? 2 : face.mouth > 0.1 ? 1 : 0, smile: face.smile > 0.6 ? 2 : face.smile > 0.1 ? 1 : face.smile < -0.1 ? -1 : 0, brow: step(face.brow, 0.3), round: round > 0.5 ? 1 : 0 };
}

const WHITE = lit(0xe9e4dc); const PUPIL = lit(0x15110f); const TEETH = lit(0xe6e0d6); const DARK = lit(0x3a1512);

/** What is one person's own about a face, from their seed: how thick the brows are, how full the lips. */
function traits({ look, who, seed = 1 }) {
  const femme = who.sex === "f"; const child = who.sex === "c"; const pick = (n, m) => (Math.imul(seed ^ (n * 7919), 0x45d9f3b) >>> 9) % m;
  return { femme, child, old: Boolean(look.old ?? who.old), thick: !femme && !child && pick(1, 3) === 0, high: pick(2, 3) === 0, wide: pick(3, 2), full: femme || pick(4, 4) === 0, beard: Boolean(look.beard || who.beard) };
}

/** Lips: the skin, redder and a little darker. */
const lipOf = (skin, femme) => { const l = bright(skin); const c = [skin[0] * 0.86, skin[1] * 0.52, skin[2] * 0.52]; return mix(c, lit(femme ? 0xb0454a : 0xa85a50), femme ? 0.55 : 0.18).map((v) => v * (l < 0.08 ? 0.9 : 1)); };

/** Fine cubes of an eye. m: across, 2 3 4 from the nose outward; side 1 left -1 right */
function eyeTone(x, y, state, { skin, hair, person }, t) {
  const side = x >= 0 ? 1 : -1; const m = x >= 0 ? x : -1 - x; const shade = skin.map((v, i) => v * [0.8, 0.72, 0.7][i]); const line = t.femme ? mix(lit(0x1a1210), skin, 0.12) : mix(lit(0x1c1512), skin, 0.6);
  const iris = lit(parseInt((person.who.iris ?? "#4a2f1c").slice(1), 16)).map((v) => v * 1.25);
  const brow = mix(hair, skin, t.old ? 0.35 : t.femme || t.child ? 0.34 : bright(hair) > 0.25 ? 0.25 : 0.14); const by = 3 + (state.brow > 0 || t.high || t.femme ? 1 : 0) - (state.brow < 0 ? 1 : 0);
  if (y >= 2) {
    // Brows: four cubes, the outer end a step lower; a man's may be two cubes high.
    const from = 2; const to = t.wide ? 6 : 5; const inBrow = m >= from && m <= to; if (inBrow) { const at = by - (m === to ? 1 : 0) - (state.brow < 0 && m === from ? 1 : 0); if (y === at) return brow; if (t.thick && y === at - 1 && m < to) return mix(brow, skin, 0.25); }
    return y === 2 && m >= 2 && m <= 4 ? mix(skin, shade, 0.35) : skin;
  }
  if (m < 2 || m > 5) return y === -2 && m === 1 ? mix(skin, shade, 0.2) : skin;
  if (m === 5) return y === 1 && t.femme && state.lids < 2 ? mix(line, skin, 0.25) : y === 0 && state.lids === 2 ? mix(line, skin, 0.5) : skin;
  if (y === 1) return state.lids < 2 ? mix(line, skin, state.lids ? 0.35 : t.femme ? 0 : 0.1) : shade;
  if (y === -2) return mix(skin, shade, t.old ? 0.75 : 0.3);
  if (state.lids === 2) return y === 0 ? shade : line;
  if (state.lids === 1 && y === 0) return shade;
  // Two rows of the eye itself: the iris is one cube wide and moves by one; the light in it sits above.
  const at = 3 + state.x * side; if (m === at) return y === (state.y < 0 ? -1 : 0) ? PUPIL : state.y ? mix(WHITE, iris, 0.75) : iris;
  return m === 4 || m === 2 ? mix(WHITE, skin, y === 0 ? 0.16 : 0.06) : WHITE;
}

/** Fine cubes of the mouth: eight wide, six high; the lips lie at -9 and -8. */
function mouthTone(x, y, state, { skin, hair, person }, t) {
  const m = x >= 0 ? x : -1 - x; const lip = lipOf(skin, t.femme); const low = mix(lip, skin, t.full ? 0.12 : 0.4); const { open } = state; const wide = state.round ? 1 : state.smile > 0 ? 3 : 2; const ground = beardAt(m, y, t) ? mix(hair, skin, 0.12) : skin;
  // The corners go up with a smile, down when somebody is sad.
  if (m === wide + (state.round ? 0 : 0) && !state.round) { if (y === -8 + (state.smile > 0 ? 1 : state.smile < 0 ? -1 : 0)) return mix(lip, skin, state.smile > 1 ? 0.1 : 0.35); if (y === -8 && state.smile > 1 && open === 0) return lip; if (m === 3) return ground; }
  if (m > wide || (m === 3 && wide === 3)) return ground;
  if (open === 0) { if (state.smile > 1 && y === -8) return m < 3 ? TEETH : lip; if (y === -8) return mix(lip, DARK, 0.25); if (y === -7 && t.full && m < 2) return mix(lip, skin, 0.35); if (y === -7 && state.smile > 1) return lip; if (y === -9 && m < 2 + (state.smile > 1 ? 1 : 0)) return low; return ground; }
  const depth = open === 3 ? 2 : open === 2 ? 1.5 : 1; if (y === -7) return m < 2 || state.round ? lip : mix(lip, skin, 0.3);
  if (y === -8) return open === 1 ? DARK : m < 2 && !state.round ? TEETH : DARK; if (y === -9) return depth > 1 ? (m < 2 ? DARK : low) : m < 2 ? low : ground; if (y === -10) return depth > 1 && m < 2 ? (open === 3 ? DARK : low) : ground; if (y === -11) return open === 3 && m < 2 ? low : ground; return ground;
}

/** Cubes of 2 cm are too large to be mixed from the small ones: an eye would become a grey spot. A dark cube, a light one beside it, a brow above, one row of lips. */
function eyeFar(x, y, state, { skin, hair, person }, t) {
  const side = x >= 0 ? 1 : -1; const m = x >= 0 ? x : -1 - x; if (m < 1 || m > 2) return skin; const shade = skin.map((v, i) => v * [0.8, 0.72, 0.7][i]);
  if (y === 1) return mix(hair, skin, (t.thick ? 0.2 : t.femme || t.child ? 0.45 : 0.32) + (bright(hair) > 0.25 ? 0.1 : 0)); if (y === -1) return mix(skin, shade, 0.3); if (y) return skin; if (state.lids === 2) return mix(shade, lit(0x1c1512), 0.4);
  const iris = lit(parseInt((person.who.iris ?? "#4a2f1c").slice(1), 16)); return (m === 1) === (state.x * side <= 0) ? mix(iris, PUPIL, 0.6) : mix(WHITE, skin, 0.35);
}
function mouthFar(x, y, state, { skin, hair, person }, t) {
  const m = x >= 0 ? x : -1 - x; const lip = lipOf(skin, t.femme); const ground = t.beard && (y <= -5 || y === -3 || m > 1) ? mix(hair, skin, 0.12) : skin; if (m > 1 || (state.round && m)) return ground;
  if (y === -4) return m ? (state.smile > 0 || t.femme ? mix(lip, skin, 0.45) : ground) : state.open > 1 ? DARK : state.smile > 1 ? mix(TEETH, lip, 0.3) : state.open ? mix(lip, DARK, 0.5) : lip;
  return y === -5 && !m && state.open > 1 ? lip : ground;
}

/** Where a beard covers the cubes round the mouth. */
const beardAt = (m, y, t) => t.beard && (y <= -9 || y === -6 || (y === -7 && m > 2) || (y === -8 && m > 2));

/**
 * @param {string} zone eyes or mouth and how many centimetres its cubes have (eyes1, mouth2, …) @param {[number, number]} cell @param {ReturnType<typeof faceState>} state
 * @param {{ skin: number[], hair: number[], person: object }} own @returns {number[]} light
 */
export function faceTone(zone, [x, y], state, own) {
  const step = Number(zone.slice(-1)); const t = own.traits ??= traits(own.person); const tone = zone.startsWith("eyes") ? eyeTone : mouthTone; if (step === 1) return tone(x, y, state, own, t);
  if (step === 2) return (zone.startsWith("eyes") ? eyeFar : mouthFar)(x, y, state, own, t);
  // A larger cube has the colour of what lies on it, the dark of an eye more than the rest.
  const sum = [0, 0, 0]; let all = 0; let least = null; for (let i = 0; i < step; i += 1) for (let k = 0; k < step; k += 1) { const c = tone(x * step + i, y * step + k, state, own, t); const w = 1; for (let e = 0; e < 3; e += 1) sum[e] += c[e] * w; all += w; if (!least || bright(c) < bright(least)) least = c; }
  const mean = sum.map((v) => v / all); return mix(mean, least, bright(least) < bright(own.skin) * 0.35 ? 0.35 : 0);
}

/** The jaw of whoever has a beard; a shaved man's is a shade darker. */
export function beardTone(person, skin, hair) { const t = traits(person); if (t.beard) return mix(hair, skin, 0.1); return person.who.sex === "m" && bright(hair) < 0.12 ? mix(skin, hair, 0.09) : skin; }
