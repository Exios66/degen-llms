/**
 * The files of a traced room, docs/assets/world/<map id>/ (made in Blender, see scripts/realism/README.md for how and for the format):
 *   room.json            layers of light and when they burn, atlases, volume, probes, camera, materials of its own
 *   room.glb             everything that stands still, meshopt; materials by name (materials.js)
 *   lm<n>.<layer>.webp   light of one layer on atlas n, .small.webp at half size for low graphics
 *   volume.bin           light in the air for people and small things, half floats: [layer][y][z][x][red, green, blue, sun][level, x, y, z]
 * rooms.json beside the folders lists the rooms that are converted; every other room is built the old way.
 */
import { GLTFLoader, MeshoptDecoder } from "../../../vendor/three.bundle.js";

const WORLD = new URL("../../../assets/world/", import.meta.url);
const urlOf = (path) => new URL(path, WORLD);
const get = async (path) => { const r = await fetch(urlOf(path)); if (!r.ok) throw new Error(`world: ${path} ${r.status}`); return r; };

const kept = new Map();
const once = (key, make) => { if (!kept.has(key)) kept.set(key, make().catch((error) => { kept.delete(key); throw error; })); return kept.get(key); };

let known = null;
/** Ask early which rooms are converted. Without the list there are none. */
export const loadRooms = () => once("rooms", async () => { known = new Set((await (await get("rooms.json")).json()).rooms); return known; }).catch(() => (known = new Set()));
/** Whether a room is to be drawn from its traced files. Until the list is there the answer is no. */
export const isTraced = (id) => Boolean(known?.has(id));

let loader = null;
const plain = { colorSpaceConversion: "none", premultiplyAlpha: "none" };
export const loadPicture = async (path) => createImageBitmap(await (await get(path)).blob(), plain);
/** A model of the shared library or of a room. The loader's scene, which nobody has changed yet. */
export async function loadModel(path) {
  loader ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const data = await (await get(path)).arrayBuffer();
  return loader.parseAsync(data, urlOf(path).href.replace(/[^/]*$/, ""));
}
export const loadLibrary = () => once("materials", async () => (await get("materials.json")).json()).catch(() => ({}));

/** The last few rooms stay in memory as files, so that a door leads back at once. */
const KEEP = 4;
const recent = [];
export function loadRoom(id) {
  const at = recent.findIndex((r) => r.id === id);
  if (at >= 0) { const [hit] = recent.splice(at, 1); recent.push(hit); return hit.files; }
  const files = (async () => {
    const [spec, library] = await Promise.all([get(`${id}/room.json`).then((r) => r.json()), loadLibrary()]);
    const [model, volume] = await Promise.all([loadModel(`${id}/room.glb`), spec.volume ? get(`${id}/volume.bin`).then((r) => r.arrayBuffer()) : null]);
    return { id, spec, library: { ...library, ...spec.materials }, model, volume: volume && new Uint16Array(volume) };
  })();
  recent.push({ id, files }); if (recent.length > KEEP) recent.shift();
  files.catch(() => { const i = recent.findIndex((r) => r.files === files); if (i >= 0) recent.splice(i, 1); });
  return files;
}
