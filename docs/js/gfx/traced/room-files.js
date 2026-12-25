/**
 * The files of a traced room, docs/assets/world/<map id>/ (made in Blender, see scripts/realism/README.md for how and for the format):
 *   room.json            layers of light and when they burn, atlases, volume, probes, camera, materials of its own
 *   room.glb             everything that stands still, meshopt; materials by name (materials.js). room.small.glb: the same with fewer triangles, for low graphics
 *   room.vox             walls, floor and ceiling of rooms made of cubes (`cubes` in room.json), room.small.vox the same with coarser light (voxel/vox-file.js)
 *   lm<n>.<layer>.webp   light of one layer on atlas n, .small.webp at half size for low graphics
 *   volume.bin           light in the air for people and small things, half floats: [layer][y][z][x][red, green, blue, sun][level, x, y, z]
 * The model and the volume are packed with gzip.
 * rooms.json beside the folders lists the rooms that are converted; every other room is built the old way.
 */
import { BufferAttribute, GLTFLoader, MeshoptDecoder } from "../../../vendor/three.bundle.js";
import { WORLD } from "../world-files.js";

const urlOf = (path) => new URL(path, WORLD);
const get = async (path) => { const r = await fetch(urlOf(path)); if (!r.ok) throw new Error(`world: ${path} ${r.status}`); return r; };

const kept = new Map();
const once = (key, make) => { if (!kept.has(key)) kept.set(key, make().catch((error) => { kept.delete(key); throw error; })); return kept.get(key); };

let known = null;
/** Ask early which rooms are converted. Without the list there are none. */
export const loadRooms = () => once("rooms", async () => { known = new Set((await (await get("rooms.json")).json()).rooms); return known; }).catch(() => (known = new Set()));
/** Whether a room is to be drawn from its traced files. Until the list is there the answer is no. */
export const isTraced = (id) => Boolean(known?.has(id));

/** Models and volumes are packed with gzip, which no server does for them. What a server has unpacked already is left as it is. */
async function unpacked(response) {
  const data = await response.arrayBuffer(); const [a, b] = new Uint8Array(data, 0, 2); if (a !== 0x1f || b !== 0x8b) return data;
  return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}

let loader = null;
const plain = { colorSpaceConversion: "none", premultiplyAlpha: "none" };
export const loadPicture = async (path) => createImageBitmap(await (await get(path)).blob(), plain);
/** Metres of material come squeezed into 0..1, with their origin and span beside them (scripts/realism/optimise.mjs). */
function spread(geometry) {
  const { uv0 } = geometry.userData; const uv = geometry.attributes.uv; if (!uv0 || !uv) return; delete geometry.userData.uv0;
  const metres = new Float32Array(uv.count * 2); for (let i = 0; i < uv.count; i += 1) { metres[i * 2] = uv.getX(i) * uv0[2] + uv0[0]; metres[i * 2 + 1] = uv.getY(i) * uv0[2] + uv0[1]; } geometry.setAttribute("uv", new BufferAttribute(metres, 2));
}
/** A model of the shared library or of a room. The loader's scene, which nobody has changed yet. */
export async function loadModel(path) {
  loader ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const model = await loader.parseAsync(await unpacked(await get(path)), urlOf(path).href.replace(/[^/]*$/, ""));
  model.scene.traverse((o) => { if (o.geometry) spread(o.geometry); }); return model;
}
export const loadLibrary = () => once("materials", async () => (await get("materials.json")).json()).catch(() => ({}));

/** The last few rooms stay in memory as files, so that a door leads back at once. */
const KEEP = 4;
const recent = [];
/** The room in cubes; the larger ones of low graphics are also what a floor mirrors. */
export const loadCubes = (id, small = false) => get(`${id}/room${small ? ".small" : ""}.vox`).then(unpacked);
export function loadRoom(id, small = false) {
  const at = recent.findIndex((r) => r.id === id && r.small === small);
  if (at >= 0) { const [hit] = recent.splice(at, 1); recent.push(hit); return hit.files; }
  const files = (async () => {
    const [spec, library] = await Promise.all([get(`${id}/room.json`).then((r) => r.json()), loadLibrary()]);
    const whole = () => loadModel(`${id}/room.glb`);
    const [model, volume, cubes] = await Promise.all([small ? loadModel(`${id}/room.small.glb`).catch(whole) : whole(), spec.volume ? get(`${id}/volume.bin`).then(unpacked) : null, spec.cubes ? (small ? loadCubes(id, true).catch(() => loadCubes(id)) : loadCubes(id)) : null]);
    return { id, spec, library: { ...library, ...spec.materials }, model, volume: volume && new Uint16Array(volume), cubes };
  })();
  recent.push({ id, small, files }); if (recent.length > KEEP) recent.shift();
  files.catch(() => { const i = recent.findIndex((r) => r.files === files); if (i >= 0) recent.splice(i, 1); });
  return files;
}
