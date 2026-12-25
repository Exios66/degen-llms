/**
 * Hats and glasses, badges, and everything people carry: real things in metres from docs/assets/people/things.bin (scripts/realism/people/things.py).
 * Each is a mesh of its own: what is worn hangs on a bone, what is in the hand where motion.js says the hand holds it.
 */
import { BoxGeometry, BufferAttribute, BufferGeometry, Group, Matrix4, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Quaternion, Sphere, Vector3 } from "../../vendor/three.bundle.js";
import { calm, lightOf } from "./casting.js";
import { thingStuff } from "./figure-stuff.js";
import { figureMaterial } from "./traced/light.js";
import { heldThing, loadHeld } from "./voxel/held.js";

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
    if (read === fetched) await loadHeld().catch((error) => console.warn("held.vox", error)); book = { ...head, ...own }; return book;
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
/** Metres some hats go further down over the head. */
const SINKS = { pillbox: 0.03, cap: -0.008, fedora: 0.0116 };
/** Crowns that are lower on a real head than they were made. */
const LOW = { fedora: 0.8 };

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
    const j = joints; const b = bone * 3; const rest = matrix.clone(); if (!name.startsWith("glove")) rest.premultiply(m2.makeTranslation(-j[b], -j[b + 1], -j[b + 2]));
    // Cubes for what is solid; the glass of spectacles stays as thin as it is.
    const cubes = [[name, main], [`${name}_trim`, second]].map(([part, colour]) => heldThing(part, colour, { plain, glass: null })).filter(Boolean); const meshes = cubes.flatMap((c) => c.meshes); if (!meshes.length) { const o = mesh(name, "solid", main, second, plain); if (o) meshes.push(o); } const glass = mesh(name, "glass", main, second, plain); if (glass) meshes.push(glass);
    meshes.forEach((object, i) => { list.push({ object, follow(frame) { boneMatrix(frame, bone, object.matrix).multiply(rest); object.matrixWorldNeedsUpdate = true; if (!i) for (const c of cubes) c.follow(); } }); });
  };
  const accent = look.accent ?? 0xe2ac4a; const head = bones.indexOf("head"); const top = bones.indexOf("top");
  if (look.hat && !figure.hatted) put(look.hat, place("crown", figure, look.hat), head, look.hatColor ?? DYES[look.hat] ?? look.color ?? 0x24222e, accent);
  if (look.glasses && !figure.glasses) put(look.glasses === "shades" ? "shades" : "clear", place("nose", figure), head, 0xffffff, look.frame ?? 0x241a16);
  const tint = look.wornColor ?? DYES[look.worn] ?? accent;
  if (look.worn === "badge") { const { at, normal } = a.breast; put("badge", m.compose(p.fromArray(at), q.setFromUnitVectors(n.set(0, 0, 1), s.fromArray(normal)), s.set(1, 1, 1)), top, tint, tint); }
  if (look.worn === "wristband") { const { at, way, r } = a.wrist; put("wristband", m.compose(p.fromArray(at), q.setFromUnitVectors(s.set(0, 1, 0), n.fromArray(way)), s.set(r / 0.034, 1, r / 0.034)), bones.indexOf("foreTwistL"), tint, tint); }
  if (look.worn === "lanyard") {
    const { at } = a.sternum; put("lanyard", m.compose(p.fromArray(at), q.identity(), s.set(1, 1, 1)), top, tint, tint);
    const object = new Mesh(ribbon(figure, tint), thingStuff({ plain })); object.matrixAutoUpdate = false; object.raycast = () => {}; const b = top * 3; const rest = new Matrix4().makeTranslation(-joints[b], -joints[b + 1], -joints[b + 2]); list.push({ object, follow(frame) { boneMatrix(frame, top, object.matrix).multiply(rest); object.matrixWorldNeedsUpdate = true; } });
  }
  if (look.gloves !== undefined && look.gloves !== null) for (const side of ["L", "R"]) {
    put(`glove${side}`, gloved(figure, side, new Matrix4()), bones.indexOf(`hand${side}`), look.gloves, accent);
  }
  return list;
}

/** Where a boxing glove (worn.vox) lies in the space of the hand's bone: x to the thumb, y to where the fingers close, z along the arm. */
function gloved({ joints, bones }, side, out) {
  const spot = (name) => new Vector3().fromArray(joints, bones.indexOf(name + side) * 3); const wrist = spot("hand"); const way = spot("middle1").sub(wrist).normalize();
  // The fingers close downwards from how the body was modelled; the thumb lies to the side.
  const palm = new Vector3(0, -1, 0); palm.addScaledVector(way, -palm.dot(way)).normalize(); const thumb = new Vector3().crossVectors(palm, way); return out.makeBasis(thumb, palm, way);
}

/** The band of a lanyard: small cubes laid over the breast from both sides of the neck to where the card hangs. */
function ribbon(figure, tint) {
  const size = 0.0125; const cells = new Map(); const dye = linear(tint).map((c) => Math.round(coded(c) * 255));
  for (const side of figure.anchors.band) side.forEach((to, i) => { if (!i) return; const from = side[i - 1]; const steps = Math.ceil(Math.hypot(...to.map((v, c) => v - from[c])) / size * 2); for (let n = 0; n <= steps; n += 1) { const cell = to.map((v, c) => Math.round((from[c] + ((v - from[c]) * n) / steps) / size)); cells.set(cell.join(), cell); } });
  const box = new BoxGeometry(size, size, size); const { position: corner, normal: way } = box.attributes; const each = corner.count; const count = cells.size * each; const g = new BufferGeometry(); const position = new Float32Array(count * 3); const normal = new Int8Array(count * 4); const colour = new Uint8Array(count * 4); const kind = new Uint8Array(count * 4); const list = []; let o = 0;
  for (const cell of cells.values()) { for (const i of box.index.array) list.push(o + i); for (let i = 0; i < each; i += 1, o += 1) { for (let c = 0; c < 3; c += 1) { position[o * 3 + c] = corner.array[i * 3 + c] + cell[c] * size; normal[o * 4 + c] = way.array[i * 3 + c] * 127; } colour.set([...dye, 255], o * 4); kind.set([0, 6, 200, 255], o * 4); } }
  box.dispose(); g.setIndex(list); g.setAttribute("position", new BufferAttribute(position, 3)); g.setAttribute("normal", new BufferAttribute(normal, 4, true)); g.setAttribute("uv", new BufferAttribute(new Float32Array(count * 2), 2)); g.setAttribute("tint", new BufferAttribute(colour, 4, true)); g.setAttribute("stuff", new BufferAttribute(kind, 4, true)); return g;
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
  const object = new Group(); object.matrixAutoUpdate = false; const cubes = heldThing(carry, main, { plain, glass: glassStuff(plain) }); const rolling = [];
  if (cubes) for (const o of cubes.meshes) object.add(o); else for (const kind of ["solid", "glass"]) { const o = mesh(carry, kind, main, second, plain); if (o) object.add(o); }
  if (carry === "chair") {
    const wheels = [-1, 1].map((d) => { const made = heldThing("wheel", main, { plain, glass: null }); const o = made?.meshes[0] ?? mesh("wheel", "solid", main, second, plain); if (made) rolling.push(made); o.position.set(d * 0.262, WHEEL, -0.06); if (d < 0) o.scale.x = -1; o.matrixAutoUpdate = true; object.add(o); return o; }); let roll = 0; let last = null;
    return { object, follow(frame, grip, who, t) { const dt = last === null ? 0 : Math.min(0.1, t - last); last = t; roll += (who.speed * dt) / WHEEL; for (const w of wheels) w.rotation.x = roll; cubes?.follow(); for (const w of rolling) w.follow(); } };
  }
  return { object, follow(frame, grip) {
    object.visible = Boolean(grip); cubes?.follow(); if (!grip) return; if (grip.bone < 0) object.matrix.identity(); else boneMatrix(frame, grip.bone, object.matrix); m.compose(p.fromArray(grip.at), q.fromArray(grip.q), s.set(1, 1, 1)); object.matrix.multiply(m); object.matrixWorldNeedsUpdate = true;
  } };
}
