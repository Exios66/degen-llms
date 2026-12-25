/**
 * Hats and glasses, badges, and everything people carry: real things in metres from docs/assets/people/things.bin (scripts/realism/people/things.py).
 * Each is a mesh of its own: what is worn hangs on a bone, what is in the hand where motion.js says the hand holds it.
 */
import { BufferAttribute, BufferGeometry, Group, Matrix4, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Quaternion, Sphere, Vector3 } from "../../vendor/three.bundle.js";
import { calm, lightOf } from "./casting.js";
import { thingStuff } from "./figure-stuff.js";
import { figureMaterial } from "./traced/light.js";

let book = null; let loading = null;

async function fetched() {
  const answer = await fetch(new URL("../../assets/people/things.bin", import.meta.url)); if (!answer.ok) throw new Error(`things.bin: ${answer.status}`); return answer.arrayBuffer();
}

/** @param {() => Promise<ArrayBuffer>} [read] where the file comes from, for tests without a browser */
export function loadThings(read = fetched) {
  loading ??= (async () => {
    let data = await read(); const mark = new Uint8Array(data, 0, 2);
    // Some servers have unpacked it already.
    if (mark[0] === 0x1f && mark[1] === 0x8b) data = await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    const bytes = new Uint8Array(data); const size = new DataView(data).getUint32(4, true); const head = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + size))); let at = 8 + size; const own = {};
    for (const [name, parts, count, wide] of head.arrays) {
      const all = parts * count; const plain = name === "tint" || name === "stuff"; const out = new (name === "index" ? Uint16Array : wide === 2 ? Int16Array : plain ? Uint8Array : Int8Array)(all);
      if (name === "index") own.steps = out;
      for (let c = 0, i = 0; c < parts; c += 1) for (let n = 0, value = 0; n < count; n += 1, i += 1) { const step = wide === 2 ? bytes[at + i] | (bytes[at + all + i] << 8) : bytes[at + i]; if (name === "index") out[i] = step; else { value += step; out[n * parts + c] = value; } }
      at += all * wide; own[name] = out;
    }
    // Indices count back from the newest point so far, thing by thing.
    for (const thing of Object.values(head.things)) for (const part of [thing.solid, thing.glass]) for (const [, , first, n] of Object.values(part ?? {})) for (let i = first, top = 0; i < first + n; i += 1) { const v = top - own.index[i]; own.index[i] = v; if (v === top) top += 1; }
    book = { ...head, ...own }; return book;
  })();
  loading.catch(() => { loading = null; });
  return loading;
}

const light = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4); const coded = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const linear = (hex) => calm(lightOf(hex));
/** Colours of a thing: the file's own, or a shade of the first or second dye. */
function painted([first, count], main, second) {
  const { tint } = book; const out = new Uint8Array(count * 4);
  for (let i = 0; i < count; i += 1) { const j = (first + i) * 4; const who = tint[j + 3]; const dye = who > 40 && who < 90 ? second : who > 100 && who < 150 ? main : null; for (let c = 0; c < 3; c += 1) out[i * 4 + c] = dye ? Math.round(coded(light(tint[j + c] / 255) * dye[c]) * 255) : tint[j + c]; out[i * 4 + 3] = 255; }
  return out;
}

const DYES = { cap: 0x2f6f86, visor: 0xf0ece2, sunhat: 0xd9bf8a, fedora: 0x2a2622, cowboy: 0x7a4a28, tophat: 0x15151a, bucket: 0xcabf9f, beanie: 0x3b4048, pillbox: 0x8c2230, plume: 0xc9607e, flower: 0xe05a6e, helm: 0xb3263e, nemes: 0x1f3f8a, jester: 0x7a3a9a, suitcase: 0x2a4a55, bag: 0x6b4021, shopping: 0xe9e2d2, towel: 0xf2efe8, balloon: 0xc8283c, phone: 0x2a3036, badge: 0xe2ac4a, lanyard: 0x2f7d44, wristband: 0x2fb6e0 };
const LUGGAGE = [0x23474b, 0x8a2f2a, 0x20242c, 0xb9bcc0, 0x7a6a50, 0x2f4a7a, 0xc79a3a, 0x5a2a4a]; const PURSES = [0x6b4021, 0x17171b, 0x8c2230, 0xc9a77a, 0x28415a, 0xe8e0d0];
const m = new Matrix4(); const p = new Vector3(); const n = new Vector3(); const q = new Quaternion(); const s = new Vector3(); const m2 = new Matrix4();

// ─── Worn ──────────────────────────────────────────────────────────────────

/** The skull the hats of things.py were made on: half its width and depth, how far its middle lies behind the crown, and the eyes below it. */
const EAR = 0.0775; const DEEP = 0.1005; const BACK = 0.012; const EYES = 0.119;

/** How much larger than that skull a hat may be: hair gives way under it. */
const MOST_HAT = 1.1;
/** What a hat does to the hair: from which height it is pressed, into which half width and depth, and round which line. null: nothing. */
export function pressed(figure, look) { if (!look.hat || figure.hatted || BARE.has(look.hat)) return null; const { anchors: a, skull: [wide, deep] } = figure; return [a.crown[1] - 0.064, Math.min(MOST_HAT * EAR, wide) * 1.03, Math.min(MOST_HAT * DEEP, deep) * 1.03, a.crown[2]]; }
/** Metres some hats go further down over the head. */
const SINKS = { pillbox: 0.03, cap: -0.008, fedora: 0.0116 };
/** Crowns that are lower on a real head than they were made. */
const LOW = { fedora: 0.8 };
const BARE = new Set(["headset", "flower", "visor", "plume"]);

/**
 * Where a hat or a pair of glasses sits.
 * @param {object} figure see folk.js: `anchors.crown`, `anchors.nose`, `skull` [half width, half depth] with the hair that stays under a hat
 */
function place(at, figure, name) {
  const { anchors: a, skull } = figure; const [wide, deep] = skull; const down = SINKS[name] ?? 0;
  if (at === "nose") { const k = Math.min(1.12, Math.max(0.94, a.eyes[0] / 0.0325)); return m.compose(p.fromArray(a.nose), q.identity(), s.set(Math.max(k, a.face / 0.074), k, k)); }
  const kx = Math.min(MOST_HAT, wide / EAR); const kz = Math.min(MOST_HAT, deep / DEEP); return m.compose(p.set(0, a.crown[1] - down, a.crown[2] + BACK * kz), q.identity(), s.set(kx, Math.min(1.1, (a.crown[1] - a.eyes[1]) / EYES) * (LOW[name] ?? 1), kz));
}

/**
 * What a look wears on top of its clothes.
 * @returns {{ object: Mesh, follow(frame: object): void }[]}
 */
export function wornThings(figure, look, plain) {
  const list = []; const { anchors: a, joints, bones } = figure; if (!book) return list;
  const put = (name, matrix, bone, main, second) => {
    for (const kind of ["solid", "glass"]) {
      const object = mesh(name, kind, main, second, plain); if (!object) continue; object.userData.reach = 5; const j = joints; const b = bone * 3; const rest = matrix.clone().premultiply(m2.makeTranslation(-j[b], -j[b + 1], -j[b + 2]));
      list.push({ object, follow(frame) { boneMatrix(frame, bone, object.matrix).multiply(rest); object.matrixWorldNeedsUpdate = true; } });
    }
  };
  const accent = look.accent ?? 0xe2ac4a; const head = bones.indexOf("head"); const top = bones.indexOf("top");
  if (look.hat && !figure.hatted) put(look.hat, place("crown", figure, look.hat), head, look.hatColor ?? DYES[look.hat] ?? look.color ?? 0x24222e, accent);
  if (look.glasses && !figure.glasses) put(look.glasses === "shades" ? "shades" : "clear", place("nose", figure), head, 0xffffff, look.frame ?? 0x241a16);
  const tint = look.wornColor ?? DYES[look.worn] ?? accent;
  if (look.worn === "badge") { const { at, normal } = a.breast; put("badge", m.compose(p.fromArray(at), q.setFromUnitVectors(n.set(0, 0, 1), s.fromArray(normal)), s.set(1, 1, 1)), top, tint, tint); }
  if (look.worn === "wristband") { const { at, way, r } = a.wrist; put("wristband", m.compose(p.fromArray(at), q.setFromUnitVectors(s.set(0, 1, 0), n.fromArray(way)), s.set(r, 1, r)), bones.indexOf("foreTwistL"), tint, tint); }
  if (look.worn === "lanyard") {
    const { at } = a.sternum; put("lanyard", m.compose(p.fromArray(at), q.identity(), s.set(1, 1, 1)), top, tint, tint);
    const object = new Mesh(ribbon(figure, tint), thingStuff({ plain })); object.matrixAutoUpdate = false; object.raycast = () => {}; const b = top * 3; const rest = new Matrix4().makeTranslation(-joints[b], -joints[b + 1], -joints[b + 2]); list.push({ object, follow(frame) { boneMatrix(frame, top, object.matrix).multiply(rest); object.matrixWorldNeedsUpdate = true; } });
  }
  if (look.gloves !== undefined && look.gloves !== null) for (const side of ["L", "R"]) {
    const hand = bones.indexOf(`hand${side}`); const object = new Mesh(glove(figure, side, look.gloves, accent), thingStuff({ plain })); object.matrixAutoUpdate = false; object.castShadow = object.receiveShadow = true; object.raycast = () => {};
    list.push({ object, follow(frame) { boneMatrix(frame, hand, object.matrix); object.matrixWorldNeedsUpdate = true; } });
  }
  return list;
}

/** A boxing glove round a closed fist, in the space of the hand's bone: the padded mitt, the thumb beside it, the cuff with its band. */
function glove({ joints, bones }, side, colour, band) {
  const spot = (name) => new Vector3().fromArray(joints, bones.indexOf(name + side) * 3); const wrist = spot("hand"); const way = spot("middle1").sub(wrist).normalize();
  // The fingers close downwards from how the body was modelled; the thumb lies to the side.
  const palm = new Vector3(0, -1, 0); palm.addScaledVector(way, -palm.dot(way)).normalize(); const thumb = new Vector3().crossVectors(way, palm); if (thumb.dot(spot("thumb2").sub(wrist)) < 0) thumb.negate();
  const position = []; const uv = []; const tint = []; const stuff = []; const list = []; const at = new Vector3();
  const main = linear(colour).map((c) => Math.round(coded(c) * 255)); const other = linear(band).map((c) => Math.round(coded(c) * 255));
  /** A grid of points bent round: `spots(u, v)` gives along the arm, to the thumb, to the palm; the dye goes by u. */
  const skin = (rows, around, spots, dye) => {
    const base = position.length / 3;
    for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= around; j += 1) { const u = i / rows; const v = (j / around) * Math.PI * 2; const [a, b, c] = spots(u, v); at.set(0, 0, 0).addScaledVector(way, a).addScaledVector(thumb, b).addScaledVector(palm, c); position.push(at.x, at.y, at.z); uv.push(j / around * 0.42, u * 0.26); tint.push(...dye(u), 255); stuff.push(0, 6, 96, 255); }
    for (let i = 0; i < rows; i += 1) for (let j = 0; j < around; j += 1) { const k = base + i * (around + 1) + j; list.push(k, k + around + 1, k + 1, k + 1, k + around + 1, k + around + 2); }
  };
  const egg = (u, power) => Math.max(0, Math.sin(u * Math.PI)) ** power;
  skin(14, 22, (u, v) => { const w = egg(u, 0.62); const c = Math.cos(v); const d = Math.sin(v); return [0.085 - Math.cos(u * Math.PI) * 0.092, c * w * 0.064 * (1 + 0.1 * u), 0.014 + d * w * (d > 0 ? 0.05 : 0.058) + Math.sin(u * Math.PI) * 0.006]; }, () => main);
  skin(9, 12, (u, v) => { const w = egg(u, 0.6); return [0.052 - Math.cos(u * Math.PI) * 0.05, 0.058 + Math.sin(u * Math.PI) * 0.008 + Math.cos(v) * w * 0.024, 0.026 + Math.sin(v) * w * 0.026]; }, () => main);
  skin(7, 18, (u, v) => { const r = 0.043 + 0.007 * (1 - u) + (u > 0.3 && u < 0.72 ? 0.0025 : 0); return [-0.088 + u * 0.115, Math.cos(v) * r, Math.sin(v) * r * 0.92 + 0.004 * u]; }, (u) => (u > 0.28 && u < 0.72 ? other : main));
  const g = new BufferGeometry(); g.setIndex(list); g.setAttribute("position", new BufferAttribute(new Float32Array(position), 3)); g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2)); g.setAttribute("tint", new BufferAttribute(new Uint8Array(tint), 4, true)); g.setAttribute("stuff", new BufferAttribute(new Uint8Array(stuff), 4, true));
  g.computeVertexNormals(); return g;
}

/** The band of a lanyard, laid over the breast from both sides of the neck to where the card hangs. */
function ribbon(figure, tint) {
  const { band } = figure.anchors; const position = []; const uv = []; const list = []; const normal = []; const colour = []; const kind = []; const dye = linear(tint).map((c) => Math.round(coded(c) * 255));
  for (const side of band) side.forEach(([x, y, z], i) => {
    for (const e of [0, 1]) { position.push(x + (e - 0.5) * 0.014, y, z); normal.push(0, 20, 125, 0); uv.push(e * 0.014, i * 0.02); colour.push(...dye, 255); kind.push(0, 6, 120, 255); }
    if (i) { const k = position.length / 3 - 4; list.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  });
  const g = new BufferGeometry(); g.setIndex(list); g.setAttribute("position", new BufferAttribute(new Float32Array(position), 3)); g.setAttribute("normal", new BufferAttribute(new Int8Array(normal), 4, true)); g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2)); g.setAttribute("tint", new BufferAttribute(new Uint8Array(colour), 4, true)); g.setAttribute("stuff", new BufferAttribute(new Uint8Array(kind), 4, true)); return g;
}

// ─── Glass, and things in hand ─────────────────────────────────────────────

let clear = null;
/** Thin glass and what is in it: colours and thickness are in the corners. */
function glassStuff(plain) {
  if (clear) return clear; clear = plain ? new MeshStandardMaterial({ roughness: 0.06 }) : new MeshPhysicalMaterial({ roughness: 0.04, specularIntensity: 1, ior: 1.5 }); Object.assign(clear, { name: "figure-glass", transparent: true, depthWrite: false, vertexColors: true });
  // A mirror image on glass is as strong however thin the glass is.
  clear.onBeforeCompile = (shader) => { shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", "diffuseColor.a = clamp(max(diffuseColor.a, dot(outgoingLight, vec3(0.3)) * 0.32), 0.0, 1.0);\n#include <opaque_fragment>"); };
  clear.customProgramCacheKey = () => "figure-glass"; return figureMaterial(clear, { kind: "glass" });
}

const shapes = new Map();
/** The mesh data of a thing in its colours, near and far one after another. */
function shape(name, kind, main, second) {
  const key = `${name}|${kind}|${main}|${second}`; let g = shapes.get(key); if (g) return g; const part = book.things[name]?.[kind]; if (!part) return null;
  const { scale, uvScale } = book; const levels = [part.hi, part.lo ?? part.hi]; const count = levels.reduce((k, l) => k + l[1], 0); const position = new Float32Array(count * 3); const normal = new Int8Array(count * 4); const uv = new Float32Array(count * 2); const tint = new Uint8Array(count * 4); const stuff = new Uint8Array(count * 4); const index = new Uint16Array(levels.reduce((k, l) => k + l[3], 0)); let base = 0; let at = 0; g = new BufferGeometry(); g.userData.ranges = [];
  for (const level of levels) {
    const [first, k, start, len] = level;
    for (let i = 0; i < k; i += 1) { const a = (first + i) * 3; const o = base + i; for (let c = 0; c < 3; c += 1) { position[o * 3 + c] = book.position[a + c] * scale; normal[o * 4 + c] = book.normal[a + c]; stuff[o * 4 + 1 + c] = book.stuff[a + c]; } uv[o * 2] = book.uv[(first + i) * 2] * uvScale; uv[o * 2 + 1] = book.uv[(first + i) * 2 + 1] * uvScale; }
    tint.set(painted(level, linear(main), linear(second)), base * 4); for (let i = 0; i < len; i += 1) index[at + i] = book.index[start + i] + base; g.userData.ranges.push([at, len]); base += k; at += len;
  }
  g.setIndex(new BufferAttribute(index, 1)); g.setAttribute("position", new BufferAttribute(position, 3)); g.setAttribute("normal", new BufferAttribute(normal, 4, true)); g.setAttribute("uv", new BufferAttribute(uv, 2));
  if (kind === "glass") { const color = new Float32Array(count * 4); for (let i = 0, o = 0; o < count; i += 1) { const [first, k] = levels[i]; for (let j = 0; j < k; j += 1, o += 1) for (let c = 0; c < 4; c += 1) color[o * 4 + c] = c < 3 ? light(book.tint[(first + j) * 4 + c] / 255) : book.tint[(first + j) * 4 + 3] / 255; } g.setAttribute("color", new BufferAttribute(color, 4)); }
  else { g.setAttribute("tint", new BufferAttribute(tint, 4, true)); g.setAttribute("stuff", new BufferAttribute(stuff, 4, true)); }
  g.computeBoundingSphere(); shapes.set(key, g); return g;
}

const eye = new Vector3();
/** Near or far, by how far away it is. Shared shapes: the range is set again for every draw. */
function near(renderer, scene, camera, geometry) { const [at, len] = geometry.userData.ranges[eye.setFromMatrixPosition(this.matrixWorld).distanceTo(p.setFromMatrixPosition(camera.matrixWorld)) * camera.projectionMatrix.elements[5] ** -1 > (this.userData.reach ?? 2.2) ? 1 : 0]; geometry.setDrawRange(at, len); }
function mesh(name, kind, main, second, plain) {
  const g = shape(name, kind, main, second); if (!g) return null; const o = new Mesh(g, kind === "glass" ? glassStuff(plain) : thingStuff({ plain })); o.castShadow = kind !== "glass"; o.receiveShadow = kind !== "glass"; o.onBeforeRender = near; o.raycast = () => {}; o.matrixAutoUpdate = false; if (kind === "glass") o.renderOrder = 2; return o;
}

/** Turn a bone's place and turn into a matrix. */
function boneMatrix(frame, bone, out) { return out.compose(p.fromArray(frame.at, bone * 3), q.fromArray(frame.way, bone * 4), s.set(1, 1, 1)); }

const WHEEL = 0.3045;
/** What somebody carries, as something that follows the hand; null for nothing. */
export function handOver(carry, look, plain, seed) {
  if (!carry || !book?.things[carry]) return null;
  const main = look.carryColor ?? (carry === "suitcase" ? LUGGAGE[seed % LUGGAGE.length] : carry === "bag" ? PURSES[(seed >> 3) % PURSES.length] : carry === "towel" ? (seed % 3 ? DYES.towel : look.accent) : carry === "chair" ? look.accent : DYES[carry]) ?? 0x8a8478; const second = look.accent ?? 0xe2ac4a;
  const object = new Group(); object.matrixAutoUpdate = false; for (const kind of ["solid", "glass"]) { const o = mesh(carry, kind, main, second, plain); if (o) object.add(o); }
  if (carry === "chair") {
    const wheels = [-1, 1].map((d) => { const o = mesh("wheel", "solid", main, second, plain); o.position.set(d * 0.262, WHEEL, -0.06); if (d < 0) o.scale.x = -1; o.matrixAutoUpdate = true; object.add(o); return o; }); let roll = 0; let last = null;
    return { object, follow(frame, grip, who, t) { const dt = last === null ? 0 : Math.min(0.1, t - last); last = t; roll += (who.speed * dt) / WHEEL; for (const w of wheels) w.rotation.x = roll; } };
  }
  return { object, follow(frame, grip) {
    object.visible = Boolean(grip); if (!grip) return; if (grip.bone < 0) object.matrix.identity(); else boneMatrix(frame, grip.bone, object.matrix); m.compose(p.fromArray(grip.at), q.fromArray(grip.q), s.set(1, 1, 1)); object.matrix.multiply(m); object.matrixWorldNeedsUpdate = true;
  } };
}
