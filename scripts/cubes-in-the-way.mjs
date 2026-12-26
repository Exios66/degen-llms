/**
 * Where a room is made of cubes (docs/assets/world/<map id>/room.vox and things/), what of it stands in somebody's place: for scripts/check-rooms.mjs.
 * A body is a slim column from the knee to the chin, that of a sitting one only its chest: whoever leans on a counter is let be, whoever stands in it is not.
 * Heights count from the feet: a singer on a stage is measured from its boards, and has boards to stand on.
 */
import { existsSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

const BIN = 0.5;

/** @param {URL|string} docs the folder of the game @param {string} id @returns {Promise<null | { hit: (x: number, z: number, body?: { r?: number, from?: number, to?: number }) => string | null, holds: (x: number, y: number, z: number) => boolean }>} */
export async function cubesInTheWay(docs, id) {
  const world = `${docs}/assets/world`; if (!existsSync(`${world}/${id}/room.vox`)) return null; const spec = JSON.parse(readFileSync(`${world}/${id}/room.json`, "utf8")); if (!spec.cubes) return null;
  const { Atlas, parseVox, readVox } = await import(`${docs}/js/gfx/voxel/vox-file.js`); const { sharpParts } = await import(`${docs}/js/gfx/voxel/things.js`); const { Box3, Matrix4 } = await import(`${docs}/vendor/three.bundle.js`);
  const open = (file) => { let b = readFileSync(file); if (b[0] === 0x1f) b = gunzipSync(b); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }; const bins = new Map();
  /** Every face as the box it fills: a body standing in a hollow counter is still cut by its top. */
  const add = (name, geometry, matrix) => {
    const { array: at } = geometry.attributes.position; const box = new Box3(); const { array: index } = geometry.index; const step = geometry.userData.sharp ? 3 : 6;
    for (let i = 0; i < index.length; i += step) {
      box.makeEmpty(); for (let k = 0; k < step; k += 1) { const o = index[i + k] * 3; box.min.x = Math.min(box.min.x, at[o]); box.max.x = Math.max(box.max.x, at[o]); box.min.y = Math.min(box.min.y, at[o + 1]); box.max.y = Math.max(box.max.y, at[o + 1]); box.min.z = Math.min(box.min.z, at[o + 2]); box.max.z = Math.max(box.max.z, at[o + 2]); }
      if (matrix) box.applyMatrix4(matrix); const { min, max } = box; if (max.y < 0.3 || min.y > 3.5) continue; const face = [name, min.x, min.y, min.z, max.x, max.y, max.z];
      for (let u = Math.floor(min.x / BIN); u <= Math.floor(max.x / BIN); u += 1) for (let v = Math.floor(min.z / BIN); v <= Math.floor(max.z / BIN); v += 1) { const key = u * 4096 + v; if (!bins.has(key)) bins.set(key, []); bins.get(key).push(face); }
    }
  };
  for (const part of readVox(open(`${world}/${id}/room.vox`), { atlas: new Atlas(2048, 256) }).parts) if (part.geometry && !part.mirror) add(part.name, part.geometry);
  const models = new Map(); const model = (name) => { if (!models.has(name)) { const { parts } = readVox(open(`${world}/things/${name}.vox`), { atlas: new Atlas(2048, 256) }); models.set(name, [parts[0]?.geometry, ...sharpParts(parseVox(open(`${world}/things/${name}_lo.vox`)).header).map(({ geometry }) => { geometry.userData.sharp = true; return geometry; })].filter(Boolean)); } return models.get(name); };
  for (const { is, at, lap } of spec.things ?? []) if (!lap) for (const [x, y, z, turn = 0, scale = 1] of at) { const matrix = new Matrix4().makeRotationY((turn * Math.PI) / 180).scale({ x: scale, y: scale, z: scale }).setPosition(x, y, z); for (const geometry of model(is)) add(is, geometry, matrix); }
  const hit = (x, z, { r = 0.1, from = 0.5, to = 1.5 } = {}) => {
    for (let u = Math.floor((x - r) / BIN); u <= Math.floor((x + r) / BIN); u += 1) for (let v = Math.floor((z - r) / BIN); v <= Math.floor((z + r) / BIN); v += 1) for (const [name, x0, y0, z0, x1, y1, z1] of bins.get(u * 4096 + v) ?? []) if (x1 > x - r && x0 < x + r && z1 > z - r && z0 < z + r && y1 > from && y0 < to) return name;
    return null;
  };
  /** Is there anything within a hand's breadth of the soles of whoever stands at this height? */
  return { hit, holds: (x, y, z) => hit(x, z, { r: 0.15, from: y - 0.12, to: y + 0.08 }) !== null };
}
