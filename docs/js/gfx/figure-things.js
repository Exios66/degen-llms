/**
 * Hats and glasses, badges, and everything people carry: real things in metres from docs/assets/people/things.bin (scripts/realism/people/things.py).
 * What sits on the head becomes part of the person's own mesh, so it costs no draw; what is in the hand is a mesh of its own that hangs where motion.js
 * says the hand holds it. Only glass that is seen through needs a second one.
 */
import { BufferAttribute, BufferGeometry, Group, Matrix4, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Quaternion, Sphere, Vector3 } from "../../vendor/three.bundle.js";
import { figureMaterial } from "./traced/light.js";

/** The picture number that means "no picture": see figure-stuff.js. */
export const PLAIN = 255;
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
const linear = (hex) => [16, 8, 0].map((s) => light(((hex >> s) & 255) / 255));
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

/** Where the skull of things.py lies in a head: its crown, and half its width and depth. */
const EAR = 0.0757; const DEEP = 0.1026;
function place(thing, figure, look, at) {
  const { anchors: a, headSize: _ } = figure; const size = a.headSize ?? [EAR, 0.12, DEEP]; const tall = figure.plan?.height ?? look.height ?? 1;
  if (at === "nose") {
    const eyes = p.fromArray(a.eyeL.at); const wide = size[0] / EAR; const y = eyes.y; const z = figure.bridge ?? (a.brow.at[2] + 0.004 * tall);
    return m.compose(p.set(0, y - 0.004 * tall, z), q.identity(), s.set(wide, tall, wide));
  }
  const bald = look.hairstyle === "bald" || look.hairstyle === "buzz"; const grow = (bald ? 1.02 : 1.055) * (thing === "tiara" || thing === "flower" || thing === "veil" ? 1.03 : 1);
  return m.compose(p.fromArray(a.crown.at).setY(a.crown.at[1] + (bald ? 0 : 0.004)), q.identity(), s.set((size[0] / EAR) * grow, tall, (size[2] / DEEP) * grow));
}

/** How far under the crown each hat begins, in the hats' own metres: over that there is no room for hair but close to the skull. */
const RIM = { cap: -0.066, fedora: -0.068, cowboy: -0.074, sunhat: -0.056, tophat: -0.072, bucket: -0.07, beanie: -0.084, pillbox: -0.034, chef: -0.064, nemes: -0.056, jester: -0.062, helm: -0.22 };
const back = new Matrix4();
/** Hair lies flat under a hat. */
function press({ position, stuff }, hat, matrix) {
  const rim = RIM[hat]; if (rim === undefined) return; back.copy(matrix).invert(); const helm = hat === "helm";
  for (let i = 0; i < position.length; i += 3) {
    if (stuff[(i / 3) * 4 + 1] !== 2) continue; p.fromArray(position, i).applyMatrix4(back); if (p.y < rim - 0.03) continue;
    // The room between skull and hat, a dome; just under the rim the hair comes out again.
    const up = Math.min(1, Math.max(0, (p.y + 0.068) / 0.08)); const room = (helm ? 0.09 : 0.0818) * (p.y < -0.068 ? 1 : Math.cos(Math.asin(up ** 1.16)) ** 0.62) + Math.max(0, rim - p.y) * 0.8;
    const wide = Math.hypot(p.x, (p.z + 0.012) / 1.297); if (wide > room) { const k = room / wide; p.x *= k; p.z = (p.z + 0.012) * k - 0.012; } p.y = Math.min(p.y, 0.011); p.applyMatrix4(matrix).toArray(position, i);
  }
}

/** The front of the body at a height and a place to its side, for what lies on the breast. */
function front(figure, x, y) { const { position: v, stuff } = figure; let best = -1; for (let i = 0; i < v.length; i += 3) if (v[i + 2] > best && Math.abs(v[i] - x) < 0.022 && Math.abs(v[i + 1] - y) < 0.022 && stuff[(i / 3) * 4 + 1] !== 2) best = v[i + 2]; return best; }

/**
 * What a look wears on top of its clothes, as points on the figure's own bones.
 * @returns {{ add: object[], glass: { name: string, matrix: Matrix4, bone: number }[] }} `add`: arrays with an index list for near and one for far
 */
export function wornThings(figure, look) {
  const add = []; const glass = []; const { anchors } = figure; if (!anchors?.crown) return { add, glass };
  const hat = look.hatColor ?? DYES[look.hat] ?? look.color ?? 0x24222e; const put = (name, matrix, bone, main, second) => {
    const thing = book.things[name]; if (!thing) return; if (thing.solid) add.push(sewn(thing.solid, matrix, bone, main, second)); if (thing.glass) glass.push({ name, matrix: matrix.clone(), bone });
  };
  if (look.hat) press(figure, look.hat, place(look.hat, figure, look, "crown"));
  if (look.hat) put(look.hat, place(look.hat, figure, look, "crown"), anchors.crown.bone, linear(hat), linear(look.accent ?? 0xe2ac4a));
  if (look.glasses) put(look.glasses === "shades" ? "shades" : "clear", place("glasses", figure, look, "nose"), anchors.crown.bone, [1, 1, 1], linear(look.frame ?? 0x241a16));
  const tint = linear(look.wornColor ?? DYES[look.worn] ?? look.accent ?? 0xe2ac4a);
  if (look.worn === "badge") { const { at, bone } = anchors.chestL; const y = at[1]; const x = at[0]; const z = front(figure, x, y); const side = front(figure, x + 0.03, y); put("badge", m.compose(p.set(x, y, z + 0.002), q.setFromUnitVectors(n.set(0, 0, 1), s.set(Math.max(0, z - side) * 0.6, 0.12, 0.05 + 0.03).normalize()), s.set(1, 1, 1)), bone, tint, tint); }
  if (look.worn === "wristband") { const { at, bone } = anchors.wristL; const parents = figure.joints; const f = bone * 3; const r = 0.0285 * (figure.plan?.height ?? 1); n.set(parents[f] - at[0], parents[f + 1] - at[1], parents[f + 2] - at[2]); if (n.lengthSq() < 1e-6) n.set(-1, 1, 0); put("wristband", m.compose(p.fromArray(at), q.setFromUnitVectors(s.set(0, 1, 0), n.normalize()), s.set(r * 1.05, 1, r * 1.05)), bone, tint, tint); }
  if (look.worn === "lanyard") {
    const { bone } = anchors.chestL; const top = anchors.throat.at[1] + 0.02; const low = top - 0.235; put("lanyard", m.compose(p.set(0, low + 0.232, front(figure, 0, low - 0.05) + 0.004), q.identity(), s.set(1, 1, 1)), bone, tint, tint); add.push(ribbon(figure, bone, top, low, tint));
  }
  return { add, glass };
}

/** A thing's points, moved to where it sits, held by one bone. */
function sewn(part, matrix, bone, main, second) {
  const levels = [part.hi, part.lo ?? part.hi]; const count = levels.reduce((k, l) => k + l[1], 0); const out = blank(count); let base = 0; const { scale, uvScale } = book; const turned = m2.copy(matrix).invert().transpose(); out.levels = [];
  for (const [first, k, start, len] of levels) {
    for (let i = 0; i < k; i += 1) {
      const a = (first + i) * 3; const o = base + i; p.set(book.position[a] * scale, book.position[a + 1] * scale, book.position[a + 2] * scale).applyMatrix4(matrix).toArray(out.position, o * 3);
      n.set(book.normal[a], book.normal[a + 1], book.normal[a + 2]).transformDirection(turned); out.normal[o * 4] = n.x * 127; out.normal[o * 4 + 1] = n.y * 127; out.normal[o * 4 + 2] = n.z * 127; out.uv[o * 2] = book.uv[(first + i) * 2] * uvScale; out.uv[o * 2 + 1] = book.uv[(first + i) * 2 + 1] * uvScale;
      out.stuff[o * 4] = PLAIN; for (let c = 0; c < 3; c += 1) out.stuff[o * 4 + 1 + c] = book.stuff[a + c]; out.skinIndex[o * 4] = bone; out.skinWeight[o * 4] = 255;
    }
    out.tint.set(painted([first, k], main, second), base * 4); out.levels.push(Array.from(book.index.subarray(start, start + len), (i) => i + base)); base += k;
  }
  return out;
}
const blank = (count) => ({ position: new Float32Array(count * 3), normal: new Int8Array(count * 4), uv: new Float32Array(count * 2), tint: new Uint8Array(count * 4), stuff: new Uint8Array(count * 4), skinIndex: new Uint8Array(count * 4), skinWeight: new Uint8Array(count * 4) });

/** The band of a lanyard, laid over the breast from both sides of the neck. */
function ribbon(figure, bone, top, low, tint) {
  const rows = 14; const out = blank(rows * 4); const list = [];
  for (const side of [0, 1]) for (let i = 0; i < rows; i += 1) {
    const t = i / (rows - 1); const d = side ? -1 : 1; const x = d * 0.066 * (1 - t) ** 0.8; const y = top + 0.015 - (top + 0.015 - low) * t; const z = front(figure, x, y) + 0.004;
    for (const e of [0, 1]) { const j = (side * rows + i) * 2 + e; out.position.set([x + (e - 0.5) * 0.014, y + (e - 0.5) * d * 0.004, z], j * 3); out.normal.set([0, 20, 125], j * 4); out.uv.set([e * 0.014, t * 0.3], j * 2); out.tint.set([...tint.map((c) => Math.round(coded(c) * 255)), 255], j * 4); out.stuff.set([PLAIN, 6, 120, 255], j * 4); out.skinIndex[j * 4] = bone; out.skinWeight[j * 4] = 255; }
    if (i) { const k = (side * rows + i - 1) * 2; list.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  out.levels = [list, list]; return out;
}

// ─── Glass, and things in hand ─────────────────────────────────────────────

let clear = null;
/** Thin glass and what is in it: colours and thickness are in the corners. */
function glassStuff(plain) {
  if (clear) return clear; clear = plain ? new MeshStandardMaterial({ roughness: 0.06 }) : new MeshPhysicalMaterial({ roughness: 0.04, specularIntensity: 1, ior: 1.5 }); Object.assign(clear, { name: "figure-glass", transparent: true, depthWrite: false, vertexColors: true });
  // A mirror image on glass is as strong however thin the glass is.
  clear.onBeforeCompile = (shader) => { shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", "diffuseColor.a = clamp(max(diffuseColor.a, dot(outgoingLight, vec3(0.3)) * 0.55), 0.0, 1.0);\n#include <opaque_fragment>"); };
  clear.customProgramCacheKey = () => "figure-glass"; return figureMaterial(clear, { kind: "glass" });
}

const shapes = new Map();
/** The mesh data of a thing in its colours, near and far one after another. */
function shape(name, kind, main, second) {
  const key = `${name}|${kind}|${main}|${second}`; let g = shapes.get(key); if (g) return g; const part = book.things[name]?.[kind]; if (!part) return null;
  const { scale, uvScale } = book; const levels = [part.hi, part.lo ?? part.hi]; const count = levels.reduce((k, l) => k + l[1], 0); const position = new Float32Array(count * 3); const normal = new Int8Array(count * 4); const uv = new Float32Array(count * 2); const tint = new Uint8Array(count * 4); const stuff = new Uint8Array(count * 4); const index = new Uint16Array(levels.reduce((k, l) => k + l[3], 0)); let base = 0; let at = 0; g = new BufferGeometry(); g.userData.ranges = [];
  for (const level of levels) {
    const [first, k, start, len] = level;
    for (let i = 0; i < k; i += 1) { const a = (first + i) * 3; const o = base + i; for (let c = 0; c < 3; c += 1) { position[o * 3 + c] = book.position[a + c] * scale; normal[o * 4 + c] = book.normal[a + c]; stuff[o * 4 + 1 + c] = book.stuff[a + c]; } stuff[o * 4] = PLAIN; uv[o * 2] = book.uv[(first + i) * 2] * uvScale; uv[o * 2 + 1] = book.uv[(first + i) * 2 + 1] * uvScale; }
    tint.set(painted(level, linear(main), linear(second)), base * 4); for (let i = 0; i < len; i += 1) index[at + i] = book.index[start + i] + base; g.userData.ranges.push([at, len]); base += k; at += len;
  }
  g.setIndex(new BufferAttribute(index, 1)); g.setAttribute("position", new BufferAttribute(position, 3)); g.setAttribute("normal", new BufferAttribute(normal, 4, true)); g.setAttribute("uv", new BufferAttribute(uv, 2));
  if (kind === "glass") { const color = new Float32Array(count * 4); for (let i = 0, o = 0; o < count; i += 1) { const [first, k] = levels[i]; for (let j = 0; j < k; j += 1, o += 1) for (let c = 0; c < 4; c += 1) color[o * 4 + c] = c < 3 ? light(book.tint[(first + j) * 4 + c] / 255) : book.tint[(first + j) * 4 + 3] / 255; } g.setAttribute("color", new BufferAttribute(color, 4)); }
  else { g.setAttribute("tint", new BufferAttribute(tint, 4, true)); g.setAttribute("tint2", new BufferAttribute(new Uint8Array(count * 4), 4, true)); g.setAttribute("stuff", new BufferAttribute(stuff, 4, true)); }
  g.computeBoundingSphere(); shapes.set(key, g); return g;
}

const eye = new Vector3();
/** Near or far, by how far away it is. Shared shapes: the range is set again for every draw. */
function near(renderer, scene, camera, geometry) { const [at, len] = geometry.userData.ranges[eye.setFromMatrixPosition(this.matrixWorld).distanceTo(p.setFromMatrixPosition(camera.matrixWorld)) * camera.projectionMatrix.elements[5] ** -1 > (this.userData.reach ?? 2.2) ? 1 : 0]; geometry.setDrawRange(at, len); }
function mesh(name, kind, main, second, stuff, plain) {
  const g = shape(name, kind, main, second); if (!g) return null; const o = new Mesh(g, kind === "glass" ? glassStuff(plain) : stuff); o.castShadow = kind !== "glass"; o.receiveShadow = kind !== "glass"; o.onBeforeRender = near; o.raycast = () => {}; o.matrixAutoUpdate = false; if (kind === "glass") o.renderOrder = 2; return o;
}

/** Turn a bone's place and turn into a matrix. */
function boneMatrix(frame, bone, out) { return out.compose(p.fromArray(frame.at, bone * 3), q.fromArray(frame.way, bone * 4), s.set(1, 1, 1)); }

/** Glass on the head (lenses, a veil): a mesh that follows the bone. */
export function glassOf(list, plain) {
  return list.map(({ name, matrix, bone }) => { const object = mesh(name, "glass", 0xffffff, 0xffffff, null, plain); object.userData.reach = 6; const own = matrix.clone(); return { object, follow(frame) { const j = frame.joints; boneMatrix(frame, bone, object.matrix); m.makeTranslation(-j[bone * 3], -j[bone * 3 + 1], -j[bone * 3 + 2]); object.matrix.multiply(m).multiply(own); object.matrixWorldNeedsUpdate = true; } }; });
}

const WHEEL = 0.3045;
/** What somebody carries, as something that follows the hand; null for nothing. */
export function handOver(carry, look, stuff, plain, seed) {
  if (!carry || !book?.things[carry]) return null;
  const main = look.carryColor ?? (carry === "suitcase" ? LUGGAGE[seed % LUGGAGE.length] : carry === "bag" ? PURSES[(seed >> 3) % PURSES.length] : carry === "towel" ? (seed % 3 ? DYES.towel : look.accent) : carry === "chair" ? look.accent : DYES[carry]) ?? 0x8a8478; const second = look.accent ?? 0xe2ac4a;
  const object = new Group(); object.matrixAutoUpdate = false; for (const kind of ["solid", "glass"]) { const o = mesh(carry, kind, main, second, stuff, plain); if (o) object.add(o); }
  if (carry === "chair") {
    const wheels = [-1, 1].map((d) => { const o = mesh("wheel", "solid", main, second, stuff, plain); o.position.set(d * 0.262, WHEEL, -0.06); if (d < 0) o.scale.x = -1; o.matrixAutoUpdate = true; object.add(o); return o; }); let roll = 0; let last = null;
    return { object, follow(frame, grip, who, t) { const dt = last === null ? 0 : Math.min(0.1, t - last); last = t; roll += (who.speed * dt) / WHEEL; for (const w of wheels) w.rotation.x = roll; } };
  }
  return { object, follow(frame, grip) {
    object.visible = Boolean(grip); if (!grip) return; if (grip.bone < 0) object.matrix.identity(); else boneMatrix(frame, grip.bone, object.matrix); m.compose(p.fromArray(grip.at), q.fromArray(grip.q), s.set(1, 1, 1)); object.matrix.multiply(m); object.matrixWorldNeedsUpdate = true;
  } };
}
