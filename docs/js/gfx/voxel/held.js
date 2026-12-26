/**
 * What people carry and wear, made of cubes: docs/assets/people/held.vox (scripts/realism/voxel/things/models/held.py) and worn.vox (scripts/realism/voxel/people_worn.py),
 * a part and a coarser one (`_lo`) for each thing. 0, 0, 0 is where the hand holds it; hats lie on the crown. Glass and what is in it stay smooth.
 */
import { BoxGeometry, BufferAttribute, BufferGeometry, Color, Mesh, Vector3 } from "../../../vendor/three.bundle.js";
import { cubeStuff } from "../figure-stuff.js";
import { WORLD } from "../world-files.js";
import { sharpParts } from "./things.js";
import { Atlas, BITS, readVox, unzip } from "./vox-file.js";

let book = null; let loading = null;
async function fetched(name) { const answer = await fetch(new URL(`../people/${name}`, WORLD)); if (!answer.ok) throw new Error(`${name}: ${answer.status}`); return answer.arrayBuffer(); }

/** @param {(name: string) => Promise<ArrayBuffer>} [read] where a file comes from, for tests without a browser */
export function loadHeld(read = fetched) {
  loading ??= (async () => {
    const atlas = new Atlas(256, 64); const shapes = {}; const sharp = {};
    for (const bytes of await Promise.all(["held.vox", "worn.vox"].map((name) => read(name).then(unzip)))) { const { header, parts } = readVox(bytes, { atlas }); for (const part of parts) shapes[part.name] = part.geometry; for (const [name, keen] of Object.entries(header.keen)) sharp[name] = sharpParts({ keen, more: header.more }); }
    book = { shapes, atlas, sharp, stuff: new Map(), dyed: new Map() }; return book;
  })();
  loading.catch(() => { loading = null; });
  return loading;
}

function stuff(plain) {
  if (!book.stuff.has(plain)) { const material = cubeStuff({ map: book.atlas.map, size: book.atlas.size }, { plain }); material.name = "held"; material.vertexColors = true; book.stuff.set(plain, material); }
  return book.stuff.get(plain);
}

/** The shape in a colour: only its dye differs, the rest is shared. */
function dyed(name, colour) {
  const key = `${name}|${colour}`; let g = book.dyed.get(key); if (g) return g; const from = book.shapes[name]; g = from.clone(); for (const at of Object.keys(from.attributes)) g.setAttribute(at, from.attributes[at]); g.setIndex(from.index);
  const { r, g: green, b } = new Color(colour); const n = from.attributes.position.count; const color = new Float32Array(n * 3); for (let i = 0; i < n; i += 1) color.set([r, green, b], i * 3); g.setAttribute("color", new BufferAttribute(color, 3)); book.dyed.set(key, g); return g;
}

/**
 * Single cubes side by side, for what is laid out only when somebody wears it.
 * @param {number[][]} cells places in cubes @param {number} size metres a cube @param {number[]} colour sRGB, 0..255 @param {{ plain?: boolean }} [options] @returns {Mesh}
 */
export function looseCubes(cells, size, colour, { plain = false } = {}) {
  const box = new BoxGeometry(1, 1, 1); const { position: corner, normal: face } = box.attributes; const each = corner.count; const n = cells.length * each; const g = new BufferGeometry();
  const position = new Float32Array(n * 3); const normal = new Int8Array(n * 4); const cell = new Int16Array(n * 4); const look = new Uint8Array(n * 4); const texel = new Uint16Array(n * 2); const color = new Float32Array(n * 3).fill(1); const list = []; const [x, y] = book.atlas.spot(...colour, 255);
  cells.forEach((at, k) => {
    for (const i of box.index.array) list.push(k * each + i);
    for (let i = 0; i < each; i += 1) {
      const o = k * each + i; const side = Math.floor(i / 4); const along = side >> 1 === 0 ? 2 : 0; const up = side >> 1 === 1 ? 2 : 1; const cu = corner.array[i * 3 + along] > 0 ? 1 : 0; const cv = corner.array[i * 3 + up] > 0 ? 1 : 0; for (let c = 0; c < 3; c += 1) { position[o * 3 + c] = (corner.array[i * 3 + c] + at[c]) * size; normal[o * 4 + c] = face.array[i * 3 + c] * 127; }
      cell.set([at[along] + cu, at[up] + cv, at[side >> 1], side * BITS.side + cu * BITS.u + cv * BITS.v + 2 * BITS.vary], o * 4); look.set([178, 0, 0, 0], o * 4); texel.set([x * 2 + 1, y * 2 + 1], o * 2);
    }
  });
  box.dispose(); g.setIndex(list); g.setAttribute("position", new BufferAttribute(position, 3)); g.setAttribute("normal", new BufferAttribute(normal, 4, true)); g.setAttribute("_cell", new BufferAttribute(cell, 4)); g.setAttribute("_look", new BufferAttribute(look, 4, true)); g.setAttribute("_texel", new BufferAttribute(texel, 2)); g.setAttribute("color", new BufferAttribute(color, 3));
  const mesh = new Mesh(g, stuff(plain)); mesh.castShadow = mesh.receiveShadow = true; return mesh;
}

const here = new Vector3(); const eye = new Vector3();
/** Metres, seen through a lens of 45 degrees, from which the coarser one is enough. */
const FAR = 2.6;

/** Whether there is a thing of this name to carry or to wear. */
export const isHeld = (name) => Boolean(book?.shapes[name]);

/** The solid and the clear parts of a thing, or null if there is none of that name; with `glass: null` only the solid ones. @param {string} name @param {number} colour @param {{ plain?: boolean, glass: object }} use */
export function heldThing(name, colour, { plain = false, glass }) {
  if (!book?.shapes[name]) return null; const still = (o) => Object.assign(o, { matrixAutoUpdate: false, raycast() {} }); const meshes = [];
  const near = dyed(name, colour); const far = dyed(`${name}_lo`, colour); const solid = still(new Mesh(near, stuff(plain))); solid.name = `held-${name}`; solid.castShadow = solid.receiveShadow = true; meshes.push(solid);
  // The level for the next picture: a mesh may not change its shape while it is drawn.
  solid.onAfterRender = (renderer, scene, camera) => { if (!camera.isPerspectiveCamera) return; const d = here.setFromMatrixPosition(solid.matrixWorld).distanceTo(eye.setFromMatrixPosition(camera.matrixWorld)) / camera.projectionMatrix.elements[5] * 2.4; solid.userData.next = d > (solid.geometry === far ? FAR * 0.9 : FAR) ? far : near; };
  for (const { material, geometry } of book.sharp[name] ?? []) if (glass && material === "p_glass") { const o = still(new Mesh(geometry, glass)); o.renderOrder = 2; meshes.push(o); }
  return { meshes, follow() { if (solid.userData.next) solid.geometry = solid.userData.next; } };
}
