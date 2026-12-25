/**
 * The dressed characters as plain numbers for people.py: opens the files rb_cast.py wrote (docs/assets/people/cast, or the folder given) and lays every stream
 * of the finest version down as it is.
 *
 *   node people-read.mjs <folder with cast.json and cast/> <work folder> [id ...]      work/<id>.raw + work/<id>.json, work/hands.json
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readPerson } from "../../../docs/js/gfx/cast-files.js";
import { loadMotion, MOTION } from "../../../docs/js/gfx/motion.js";
import { figureOf } from "./people-figure.mjs";

const [from, to, ...some] = process.argv.slice(2); mkdirSync(to, { recursive: true });
const read = (path) => { const b = readFileSync(join(from, path)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const book = JSON.parse(readFileSync(join(from, "cast.json"), "utf8"));
for (const id of some.length ? some : Object.keys(book.people)) {
  const who = book.people[id]; const raw = await readPerson(read(`${who.file}.bin`)); const [at, solid, cardsAt, cards] = raw.levels[0]; const parts = []; const figure = JSON.parse(JSON.stringify(figureOf(raw, who, book), (k, v) => (typeof v === "number" ? Math.round(v * 1e4) / 1e4 : ArrayBuffer.isView(v) ? Array.from(v) : v))); delete figure.bones; delete figure.parents; const head = { who, figure, bones: book.bones, parent: book.parent, joints: Array.from(raw.joints), streams: {} }; let size = 0;
  const lay = (name, data, kind, wide) => { const b = Buffer.from(data.buffer, data.byteOffset, data.byteLength); head.streams[name] = [size, b.length, kind, wide]; parts.push(b); size += b.length; };
  lay("position", raw.position, "f4", 3); lay("normal", raw.normal, "i1", 4); lay("uv", raw.uv, "u2", 2); lay("bones", raw.bones, "u1", 4); lay("weights", raw.weights, "u1", 4); lay("part", raw.part, "u1", 1);
  lay("solid", Uint32Array.from(raw.index.subarray(at, at + solid)), "u4", 3); lay("cards", Uint32Array.from(raw.index.subarray(cardsAt, cardsAt + cards)), "u4", 3);
  writeFileSync(join(to, `${id}.raw`), Buffer.concat(parts)); writeFileSync(join(to, `${id}.json`), JSON.stringify(head));
}
// How fingers lie for each hand that has a name: turns as vectors of the three joints of thumb, index, middle, ring and little finger (left hand).
await loadMotion(read("motion.bin")); writeFileSync(join(to, "hands.json"), JSON.stringify(Object.fromEntries(Object.entries(MOTION.hands).map(([k, v]) => [k, Array.from(v)]))));
