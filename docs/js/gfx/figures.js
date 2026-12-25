/**
 * Who a look is, as numbers: the pieces of docs/assets/people (head, hands, clothes, hair, each on one skeleton) read from their files,
 * shaped to a person's height, build, age and face, coloured, and sewn into one list of points. No three.js here, so checks can run it
 * in Node; people.js turns the arrays into a mesh. The files are made by scripts/realism/people.
 *
 *   await loadFigures()              the list of all pieces, once
 *   await fetchFigure(look)          the pieces this look needs
 *   buildFigure(look)                the finished person, see the end of this file
 */
import { hashString, seeded } from "./hash.js";
import { dress } from "./wardrobe.js";

const HOME = new URL("../../assets/people/", import.meta.url);
/** Where the files are read from; a check in Node hands in its own reader: (path) -> Promise<ArrayBuffer>. */
let read = async (path) => {
  const answer = await fetch(new URL(path, HOME));
  if (!answer.ok) throw new Error(`${path}: ${answer.status}`);
  return answer.arrayBuffer();
};
export const readFrom = (reader) => { read = reader; };
export const pictureUrl = (layer, kind) => new URL(`tex/${layer}_${kind}.webp`, HOME).href;

let book = null; let opening = null;
const pieces = new Map(); const waiting = new Map();

/** people.json: bones, parents, joints of both sexes, pieces, layers of pictures. */
export function loadFigures() {
  opening ??= read("people.json").then((data) => { book = JSON.parse(new TextDecoder().decode(data)); return book; }).catch((error) => { opening = null; throw error; });
  return opening;
}
export const figureBook = () => book;

// ─── Files ─────────────────────────────────────────────────────────────────

const inflate = async (data) => {
  const head = new Uint8Array(data, 0, 2);
  if (head[0] !== 0x1f || head[1] !== 0x8b) return data;
  return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
};

const KINDS = { u1: Uint8Array, i1: Int8Array, u2: Uint16Array, u4: Uint32Array };
/** Undo what export.py did: numbers lie component by component, as differences, low bytes before high ones. */
function unpack(buffer) {
  const bytes = new Uint8Array(buffer);
  if (String.fromCharCode(...bytes.subarray(0, 4)) !== "PPL2") throw new Error("not a piece of a figure");
  const size = new DataView(buffer).getUint32(4, true); const head = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + size)));
  let at = 8 + size; const arrays = {};
  for (const [name, type, parts, count] of head.arrays) {
    const out = new KINDS[type](parts * count); const wide = type === "u2" || type === "u4"; const all = parts * count;
    let i = 0;
    for (let c = 0; c < parts; c += 1) {
      let value = 0;
      for (let n = 0; n < count; n += 1, i += 1) {
        value = wide ? (value + bytes[at + i] + (bytes[at + all + i] << 8)) & 65535 : (value + bytes[at + i]) & 255;
        out[n * parts + c] = value;
      }
    }
    at += wide ? all * 2 : all;
    arrays[name] = out;
  }
  return { ...head.meta, arrays };
}

function fetchPiece(name) {
  if (pieces.has(name)) return pieces.get(name);
  if (!waiting.has(name)) {
    waiting.set(name, read(`piece/${name}.bin`).then(inflate).then((data) => { const piece = unpack(data); pieces.set(name, piece); return piece; }).finally(() => waiting.delete(name)));
  }
  return waiting.get(name);
}

// ─── Person ────────────────────────────────────────────────────────────────

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const linear = (x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
const coded = (x) => (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055);
const rgb = (hex) => [linear((hex >> 16 & 255) / 255), linear((hex >> 8 & 255) / 255), linear((hex & 255) / 255)];
const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const dim = (a, k) => a.map((x) => x * k);
const light = (c) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;

/** Skin as it is measured, from fair to deep, linear. The palette's own skins are candy; only their lightness is used, and a little of their hue. */
const TONES = [[0.030, 0.0145, 0.0085], [0.075, 0.034, 0.019], [0.155, 0.078, 0.044], [0.265, 0.146, 0.088], [0.385, 0.226, 0.145], [0.500, 0.315, 0.220], [0.590, 0.400, 0.300]];
function skinTone(hex) {
  const own = rgb(hex); const l = light(own);
  // The palette runs from 0.06 (deep) to 0.68 (fair); measured skins from 0.02 to 0.44.
  const want = 0.022 + 0.42 * clamp((l - 0.045) / 0.62, 0, 1) ** 0.86;
  let i = 0; while (i < TONES.length - 2 && light(TONES[i + 1]) < want) i += 1;
  const a = light(TONES[i]); const b = light(TONES[i + 1]); const tone = mix(TONES[i], TONES[i + 1], clamp((want - a) / (b - a), 0, 1));
  return mix(tone, dim(own, light(tone) / Math.max(l, 1e-4)), 0.12);
}
const isDeep = (hex) => light(rgb(hex)) < 0.2;

/** Hair is never quite black nor sweets-coloured, unless it is dyed. */
function hairTone(hex) {
  const own = rgb(hex); const l = light(own); const grey = mix(own, [l, l, l], 0.18);
  return grey.map((x) => Math.max(x * 0.9, 0.0065));
}

/** Half man, half woman, never both: who a look is when it does not say. */
const DRESSES = new Set(["gown", "cocktail", "showgirl", "bride", "bridesmaid", "sundress", "housekeeper"]);
const HER_HAIR = new Set(["long", "wavy", "bun", "updo", "ponytail", "braid", "bob"]);
export const isFemme = (look) => look.femme ?? (!look.beard && (DRESSES.has(look.outfit) || HER_HAIR.has(look.hairstyle)));

/** What a look comes to: sex, how far each shape is mixed in, pieces with their paints. */
export function figurePlan(look) {
  const { carry: _c, wheelchair: _w, ...self } = look;
  const seed = JSON.stringify(self); const roll = seeded(`person:${seed}`); const pick = hashString(seed) >>> 5;
  const femme = isFemme(look); const sex = femme ? "f" : "m"; const build = clamp(look.build ?? 1, 0.82, 1.3); const belly = look.belly === true ? 0.8 : typeof look.belly === "number" ? look.belly : clamp((build - 1.08) * 2.4, 0, 0.6) * (femme ? 0.4 : 1);
  const deep = isDeep(look.skin ?? 0xe0ac84); const old = look.old ? 0.72 + roll() * 0.28 : roll() * 0.22;
  const shape = { heavy: clamp((build - 1) * 3.1, 0, 0.95), thin: clamp((1 - build) * 4.2, 0, 0.8), belly, old };
  // A face of its own: two of the five faces of that sex, and a share of where the forebears came from.
  const first = Math.floor(roll() * 5); const second = (first + 1 + Math.floor(roll() * 4)) % 5; const share = 0.55 + roll() * 0.55;
  shape[`face${first}`] = share; shape[`face${second}`] = (0.95 - share) * 0.7 + roll() * 0.2;
  const tone = light(rgb(look.skin ?? 0xe0ac84));
  shape.african = deep ? 0.6 + roll() * 0.35 : tone < 0.36 ? roll() * 0.3 : 0;
  shape.asian = deep ? 0 : roll() < 0.24 ? 0.5 + roll() * 0.4 : roll() * 0.12;
  const eyes = deep || tone < 0.3 || shape.asian > 0.4 ? 0 : [0, 1, 2, 3, 0, 1][Math.floor(roll() * 6)];
  const skin = `skin_${sex}${deep ? "_deep" : look.old ? "_old" : ""}`;
  return { sex, femme, deep, shape, eyes, skin, pick, jeans: JEANS[pick % JEANS.length], khaki: KHAKI[pick % KHAKI.length], height: look.height ?? 1, ...dress(look, { sex, femme, pick, roll, has: (name) => Boolean(book?.pieces[name]) }) };
}

const JEANS = [0x3d4f6b, 0x2c3850, 0x5a7090, 0x26282e, 0x495c78];
const KHAKI = [0xa8946c, 0x6e6a4c, 0x8a7a5a, 0x4a5262, 0xb8a888];
const names = (plan) => plan.pieces.map((p) => p.piece);
export async function fetchFigure(look) {
  await loadFigures();
  await Promise.all(names(figurePlan(look)).map(fetchPiece));
}
export const hasFigure = (look) => Boolean(book) && names(figurePlan(look)).every((name) => pieces.has(name));

const FX = ["blink", "open", "smile", "brow"];
const WHITE = [0.8, 0.78, 0.74];

/**
 * The finished person. All levels of detail share one list of points.
 * @returns {{ position: Float32Array, normal: Int8Array, uv: Float32Array, tint: Uint8Array, tint2: Uint8Array, stuff: Uint8Array, skinIndex: Uint8Array, skinWeight: Uint8Array,
 *   index: Uint16Array | Uint32Array, levels: number[][], fx: Record<string, Int8Array>, fxScale: number, joints: Float32Array, anchors: object, layers: string[], sex: string, height: number, heel: number, foot: number[], girth: number }}
 */
export function buildFigure(look) {
  const plan = figurePlan(look); const { shape, sex, height } = plan; const own = book.sex[sex];
  const worn = plan.pieces.map((entry) => ({ ...entry, data: pieces.get(entry.piece) }));
  for (const w of worn) if (!w.data) throw new Error(`figure: ${w.piece} is not loaded`);
  const heel = Math.max(0, ...worn.map((w) => w.data.heel ?? 0));
  const count = worn.reduce((n, w) => n + w.data.points, 0);
  const out = {
    position: new Float32Array(count * 3), normal: new Int8Array(count * 4), uv: new Float32Array(count * 2), tint: new Uint8Array(count * 4), tint2: new Uint8Array(count * 4), stuff: new Uint8Array(count * 4),
    skinIndex: new Uint8Array(count * 4), skinWeight: new Uint8Array(count * 4), fx: Object.fromEntries(FX.map((k) => [k, new Int8Array(count * 4)])), fxScale: 0.03,
  };
  const layers = []; const slot = (name) => { let i = layers.indexOf(name); if (i < 0) i = layers.push(name) - 1; return i; };
  const colours = palette(look, plan);
  const lods = [[], [], []]; let base = 0;
  for (const w of worn) {
    const { data } = w; const a = data.arrays; const n = data.points; const [lx, ly, lz] = data.lo; const [sx, sy, sz] = data.size;
    const p = new Float32Array(n * 3); const nrm = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 1) {
      p[i * 3] = lx + a.pos[i * 3] / 65535 * sx; p[i * 3 + 1] = ly + a.pos[i * 3 + 1] / 65535 * sy; p[i * 3 + 2] = lz + a.pos[i * 3 + 2] / 65535 * sz;
      for (let c = 0; c < 3; c += 1) nrm[i * 3 + c] = (a.nrm[i * 3 + c]) / 127;
    }
    const move = (key, k) => {
      const d = a[`ax.${key}`]; if (!d || !k) return;
      const f = data.axes[`ax.${key}`] / 127 * k; for (let i = 0; i < n * 3; i += 1) p[i] += d[i] * f;
      const dn = a[`axn.${key}`]; if (dn) for (let i = 0; i < n * 3; i += 1) nrm[i] += dn[i] / 127 * k;
    };
    // A garment cut on the other sex is let out or taken in first.
    if (data.sex && data.sex !== sex) move("other", 1);
    // Trousers under a loose top are taken in, so that nothing shows through.
    if (w.tuck) move("tuck", w.tuck);
    for (const [key, k] of Object.entries(shape)) move(key, k);
    const lift = data.heel ? 0 : heel;
    const looks = data.regions.map((r) => colours(r, w.paint ?? {}));
    for (let i = 0; i < n; i += 1) {
      const j = base + i; const r = a.region[i]; const m = data.regions[r]; const c = looks[r]; const mark = a.mark[i];
      out.position[j * 3] = p[i * 3] * height; out.position[j * 3 + 1] = p[i * 3 + 1] * height + lift; out.position[j * 3 + 2] = p[i * 3 + 2] * height;
      const l = 127 / (Math.hypot(nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]) || 1); for (let k = 0; k < 3; k += 1) out.normal[j * 4 + k] = Math.round(nrm[i * 3 + k] * l);
      out.uv[j * 2] = a.uv[i * 2] / 65535 + (m.kind === 3 ? plan.eyes * 0.25 : 0); out.uv[j * 2 + 1] = a.uv[i * 2 + 1] / 65535;
      out.tint.set(c.tint, j * 4); out.tint2.set(c.tint2, j * 4);
      if (m.kind === 1) out.tint2[j * 4 + 3] = mark ? plan.marks[mark] : 0;
      out.stuff[j * 4] = slot(m.layer === "skin" || (data.layer === "skin" && !m.layer) ? plan.skin : m.layer ?? data.layer); out.stuff[j * 4 + 1] = m.kind; out.stuff[j * 4 + 2] = c.rough; out.stuff[j * 4 + 3] = a.ao[i];
      for (let k = 0; k < 4; k += 1) { out.skinIndex[j * 4 + k] = a.bone[i * 4 + k]; out.skinWeight[j * 4 + k] = a.weight[i * 4 + k]; }
    }
    for (const key of FX) {
      const d = a[`fx.${key}`]; if (!d) continue;
      const f = data.axes[`fx.${key}`] * height / out.fxScale; for (let i = 0; i < n; i += 1) for (let k = 0; k < 3; k += 1) out.fx[key][(base + i) * 4 + k] = clamp(Math.round(d[i * 3 + k] * f), -127, 127);
    }
    for (let k = 0; k < 3; k += 1) { const list = a[`lod${k}`]; for (let i = 0; i < list.length; i += 1) lods[k].push(list[i] + base); }
    base += n;
  }
  out.levels = []; let start = 0;
  out.index = new (count < 65536 ? Uint16Array : Uint32Array)(lods[0].length + lods[1].length + lods[2].length);
  for (const list of lods) { out.index.set(list, start); out.levels.push([start, list.length]); start += list.length; }

  // Joints of this very body.
  const joints = own.joints.map((at) => [...at]);
  for (const [key, k] of Object.entries(shape)) { const d = own.axes[key]; if (d && k) joints.forEach((at, b) => { for (let c = 0; c < 3; c += 1) at[c] += d[b][c] * k; }); }
  joints.forEach((at) => { for (let c = 0; c < 3; c += 1) at[c] *= height; at[1] += heel; });
  const shod = worn.find((w) => w.data.toe)?.data;
  if (shod) for (const [bone, at] of Object.entries(shod.toe)) joints[book.bones.indexOf(bone)] = at.map((x) => x * height);
  out.joints = Float32Array.from(joints.flat());
  return Object.assign(out, { layers, sex, height, heel, girth: shape.belly * 0.12 + shape.heavy * 0.07, foot: [0.24 * height, 0.17 * height], anchors: anchorsOf(plan, joints, heel, worn), plan });
}

/** Points for hats, glasses, badges and things carried: { at, bone, normal } in the rest pose. */
function anchorsOf(plan, joints, heel, worn) {
  const head = worn.find((w) => w.data.at)?.data; const { shape, height } = plan; const bone = (name) => book.bones.indexOf(name);
  const J = (name) => joints[bone(name)]; const out = {};
  // The head's own axes at its marked places are taken from the nearest point of the head piece.
  const a = head.arrays; const [lx, ly, lz] = head.lo; const [sx, sy, sz] = head.size;
  for (const [name, at] of Object.entries(head.at)) {
    let best = 0; let far = Infinity;
    for (let i = 0; i < head.points; i += 1) {
      const d = (lx + a.pos[i * 3] / 65535 * sx - at[0]) ** 2 + (ly + a.pos[i * 3 + 1] / 65535 * sy - at[1]) ** 2 + (lz + a.pos[i * 3 + 2] / 65535 * sz - at[2]) ** 2;
      if (d < far) { far = d; best = i; }
    }
    const p = [...at];
    for (const [key, k] of Object.entries(shape)) { const d = a[`ax.${key}`]; if (d && k) for (let c = 0; c < 3; c += 1) p[c] += d[best * 3 + c] * head.axes[`ax.${key}`] / 127 * k; }
    out[name] = { at: [p[0] * height, p[1] * height + heel, p[2] * height], bone: bone("head"), normal: [0, 1, 0] };
  }
  const { crown, chin, earL, earR, nose, back } = out;
  out.brow = { at: [0, out.eyeL.at[1] + 0.03 * height, (out.eyeL.at[2] + nose.at[2]) / 2], bone: bone("head"), normal: [0, 0, 1] };
  out.throat = { at: [0, J("neck")[1] - 0.045 * height, J("neck")[2] + 0.075 * height], bone: bone("neck"), normal: [0, 0.2, 1] };
  out.headSize = [(earL.at[0] - earR.at[0]) / 2 * 0.86, (crown.at[1] - chin.at[1]) / 2, (nose.at[2] - back.at[2]) / 2 * 0.92];
  for (const s of ["L", "R"]) {
    const d = s === "L" ? 1 : -1; const hand = J(`hand${s}`); const knuckle = J(`middle1${s}`); const fore = J(`fore${s}`);
    out[`palm${s}`] = { at: hand.map((x, c) => x + (knuckle[c] - x) * 0.75), bone: bone(`hand${s}`), normal: [-d, 0, 0] };
    out[`wrist${s}`] = { at: hand.map((x, c) => x + (fore[c] - x) * 0.12), bone: bone(`foreTwist${s}`), normal: [d, 0, 0] };
    out[`chest${s}`] = { at: [d * 0.085 * height, J("top")[1] + 0.02 * height, J("top")[2] + (plan.femme ? 0.13 : 0.165) * height], bone: bone("top"), normal: [d * 0.25, 0.15, 1] };
  }
  out.belt = { at: [0, J("spine")[1] - 0.02 * height, J("hips")[2] + (0.135 + shape.belly * 0.13 + shape.heavy * 0.05) * height], bone: bone("hips"), normal: [0, 0, 1] };
  return out;
}

/** Colours by name: every region of a piece says what it is painted with, the outfit may say otherwise. */
function palette(look, plan) {
  const skin = skinTone(look.skin ?? 0xe0ac84); const hair = hairTone(look.hair ?? 0x2a1c18);
  const table = {
    color: () => rgb(look.color ?? 0x24222e), accent: () => rgb(look.accent ?? 0xe2ac4a), skin: () => skin, hair: () => hair, tip: () => mix(hair.map((x) => x * 1.7 + 0.006), [0.5, 0.36, 0.22], 0.05), lash: () => mix(hair, [0.008, 0.006, 0.006], 0.85), half: () => [0.5, 0.5, 0.5],
    white: () => WHITE, black: () => [0.012, 0.012, 0.014], silk: () => [0.014, 0.014, 0.017], gold: () => [0.72, 0.49, 0.2], silver: () => [0.62, 0.63, 0.65], leather: () => [0.05, 0.022, 0.012],
    suit: () => mix(dim(rgb(look.color ?? 0xb02a50), 0.75), skin, 0.35), button: () => [0.02, 0.018, 0.018], belt: () => [0.02, 0.013, 0.01], buckle: () => [0.5, 0.42, 0.28], shoe: () => [0.02, 0.013, 0.01], sole: () => [0.12, 0.1, 0.085], hide: () => [0.016, 0.015, 0.016],
    trousers: () => [0.02, 0.021, 0.027], jeans: () => rgb(plan.jeans), khaki: () => rgb(plan.khaki), thread: () => [0.32, 0.17, 0.06],
  };
  /** "color", "0xrrggbb", a number, or [name, factor] or [name, name, share]. */
  const paintOf = (p) => {
    if (typeof p === "number") return rgb(p);
    if (Array.isArray(p)) return p.length === 2 ? dim(paintOf(p[0]), p[1]) : mix(paintOf(p[0]), paintOf(p[1]), p[2]);
    return (table[p] ?? table.color)();
  };
  const bytes = (c, a) => [...c.map((x) => Math.round(coded(clamp(x, 0, 1)) * 255)), a];
  return (region, own) => {
    const mine = own[region.name] ?? {}; const o = typeof mine === "object" && !Array.isArray(mine) ? mine : { paint: mine };
    const first = o.paint ?? region.paint; const second = o.paint2 ?? region.paint2 ?? "hair"; const share = o.share ?? region.share ?? (region.paint2 ? 1 : 0);
    return { tint: bytes(paintOf(first), 255), tint2: bytes(paintOf(second), Math.round(share * 255)), rough: Math.round((o.rough ?? region.rough ?? 0.7) * 255) };
  };
}
