/** node pose.mjs DIR ID '[{"pose":"idle","at":[2],"speed":0,"seat":0.46,"clip":"sit_f1"}]': the matrices of every slot of a figure in the game's own poses, for sheet.py. DIR holds its two files and entry.json. FIGURES_DOCS=.../docs/ takes another copy of the game. */
import { readFileSync } from "node:fs"; import { pathToFileURL } from "node:url"; import { gunzipSync } from "node:zlib";
const docs = process.env.FIGURES_DOCS ? pathToFileURL(process.env.FIGURES_DOCS) : new URL("../../../../docs/", import.meta.url); const [, , dir, id, wants] = process.argv; const buffer = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); const plain = (b) => (b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); const people = new URL("assets/people/", docs);
const { readFrom } = await import(new URL("js/gfx/folk.js", docs)); const M = await import(new URL("js/gfx/motion.js", docs)); const { Person } = await import(new URL("js/gfx/people.js", docs));
readFrom(async (name) => { if (name.startsWith(`vox/${id}`)) return buffer(plain(readFileSync(`${dir}/${name.slice(4)}`))); if (name === "cast.json") { const book = JSON.parse(readFileSync(new URL(name, people))); const { entry, ...rig } = JSON.parse(readFileSync(`${dir}/entry.json`)); Object.assign(book, rig); book.people[id] = entry; return buffer(new TextEncoder().encode(JSON.stringify(book))); } return buffer(plain(readFileSync(new URL(name, people)))); });
await M.loadMotion(readFileSync(new URL("motion.bin", people))); for (const part of new Set(Object.values(M.MOTION.parts).flat())) await M.loadPart(part, readFileSync(new URL(`motion-${part}.bin`, people)));
const out = [];
for (const s of JSON.parse(wants)) {
  const who = new Person({ who: id, ...(s.look ?? {}) }, {}); await who.ready; if (who.id !== id) throw new Error(`${id} is played by ${who.id}`); who.pose = s.pose ?? "idle"; who.face(0, true); if (s.clip) { const c = Object.values(M.MOTION.groups).flat().find((x) => x.name === s.clip); who.move._pick = () => c; who.move.choices = () => [c]; who.move.wanted = null; who.move.age = 0; } if (s.seat) who.seat = s.seat; let t = 0;
  for (const at of s.at ?? [2]) { while (t < at) { who.update(1 / 30, t, s.speed ?? 0); t += 1 / 30; } who.frame.due = true; who.frame.update(); const { slots, shown } = who.frame.rig; out.push({ shown: [...shown], pose: Object.fromEntries(slots.map((x, i) => [x.name, Array.from(who.frame.boneMatrices.subarray(i * 16, i * 16 + 16))])), face: who.skin.state }); }
  who.dispose();
}
process.stdout.write(JSON.stringify(out), () => process.exit(0));
