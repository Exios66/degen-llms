/**
 * The characters as rb_cast.py leaves them, for ../voxel/people-read.mjs, which makes cubes of them; the game does not read these. cast.json says who there is, cast/<id>.bin is the mesh of one of them (cast/<id>.s.bin with fewer points for weak
 * machines), cast/<id>_c|n|m.webp are the pictures (`.s.webp` half the size). Made by scripts/realism/people/rb_cast.py.
 *
 *   c  colour (sRGB); alpha is only there for hair cards and lashes
 *   n  red and green: the normal (+y up in the picture), blue: roughness
 *   m  red: first cloth that can be dyed (on head and cards: the hair), green: second cloth, blue: skin
 *
 * What can be dyed lies in the picture as an even grey and is always painted, in the person's own colour too:  colour = mix(c, c * dye / base, smoothstep(.25, .75, mask)), all linear,
 * one cloth after the other.
 */
import { MeshoptDecoder } from "../../../docs/vendor/three.bundle.js";

export const PART = { body: 0, head: 1, card: 2, eye: 3 };

/** One mesh file as arrays for the graphics card. Levels: [first index, how many, first index of the cards, how many], fine to coarse. */
export async function readPerson(buffer) {
  await MeshoptDecoder.ready; const head = new DataView(buffer); if (head.getUint32(0, true) !== 0x31504252) throw new Error("not one of our people");
  const long = head.getUint32(4, true); const { points, box, levels, joints, streams } = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 8, long)));
  const take = (name, Kind, mode = "ATTRIBUTES") => { const [at, bytes, count, stride] = streams[name]; const out = new Uint8Array(count * stride); MeshoptDecoder.decodeGltfBuffer(out, count, stride, new Uint8Array(buffer, 8 + long + at, bytes), mode); return new Kind(out.buffer); };
  const raw = take("position", Uint16Array); const normal = take("normal", Int8Array); const position = new Float32Array(points * 3); const part = new Uint8Array(points);
  for (let i = 0; i < points; i += 1) { for (let c = 0; c < 3; c += 1) position[i * 3 + c] = box[0][c] + (raw[i * 4 + c] / 65535) * box[1][c]; part[i] = normal[i * 4 + 3]; normal[i * 4 + 3] = 0; }
  return { points, position, normal, uv: take("uv", Uint16Array), bones: take("bones", Uint8Array), weights: take("weights", Uint8Array), part, index: take("index", Uint16Array, "TRIANGLES"), levels, joints: Float32Array.from(joints, (v) => v / 10000) };
}
