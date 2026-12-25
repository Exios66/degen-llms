// Levels of detail with meshoptimizer: node simplify.mjs jobs.json (written by export.py); needs `npm i meshoptimizer` beside it or NODE_PATH.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const require = createRequire(process.env.MESHOPT_FROM ? `${process.env.MESHOPT_FROM}/x.js` : import.meta.url);
const { MeshoptSimplifier } = await import(pathToFileURL(require.resolve("meshoptimizer")).href);
await MeshoptSimplifier.ready;
for (const job of JSON.parse(readFileSync(process.argv[2], "utf8"))) {
  const raw = (name, Type) => { const b = readFileSync(`${job.base}.${name}`); return new Type(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
  const index = raw("idx", Uint32Array); const position = raw("pos", Float32Array); const attr = raw("att", Float32Array); const lock = raw("lock", Uint8Array);
  let from = index;
  job.levels.forEach((tris, i) => {
    let out = from;
    if (tris * 3 < from.length) {
      const flags = [];
      const [a] = MeshoptSimplifier.simplifyWithAttributes(from, position, 3, attr, job.weights.length, job.weights, lock, tris * 3, 0.2, flags);
      out = a;
      if (out.length > tris * 3 * 1.15) {
        const [b] = MeshoptSimplifier.simplifyWithAttributes(out, position, 3, attr, job.weights.length, job.weights.map((w) => w * 0.15), lock, tris * 3, 1, ["Permissive"]);
        out = b;
      }
    }
    writeFileSync(`${job.base}.lod${i}`, Buffer.from(out.buffer, out.byteOffset, out.byteLength));
    from = out;
  });
}
