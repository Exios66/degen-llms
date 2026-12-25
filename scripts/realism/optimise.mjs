// node optimise.mjs in.glb out.glb [plain] : welds, orders for the graphics card, quantises, packs with meshopt and gzip (not with "plain"). Keeps names, extras and all UVs. Prints the counts that matter.
// Needs, in this folder or one above:  npm install @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer@0.22
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, weld } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import { readFileSync, statSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const [from, to] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
const doc = await io.read(from);
for (const m of doc.getRoot().listMaterials()) for (const slot of ["BaseColorTexture", "NormalTexture", "OcclusionTexture", "MetallicRoughnessTexture", "EmissiveTexture"]) if (m[`get${slot}`]()) { console.warn(`${m.getName()}: picture left out, pictures come from materials.json`); m[`set${slot}`](null); }
// Metres of material run far beyond 0..1, where they could not be quantised: each piece is brought into that range, and says in its extras (`uv0`: origin and span) how the game takes it out again.
const seen = new Set();
for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) {
  let uv = p.getAttribute("TEXCOORD_0"); if (!uv) continue; if (seen.has(uv)) { uv = uv.clone(); p.setAttribute("TEXCOORD_0", uv); } seen.add(uv);
  const a = uv.getArray(); let [x, y, X, Y] = [Infinity, Infinity, -Infinity, -Infinity]; for (let i = 0; i < a.length; i += 2) { x = Math.min(x, a[i]); y = Math.min(y, a[i + 1]); X = Math.max(X, a[i]); Y = Math.max(Y, a[i + 1]); }
  if (x >= 0 && y >= 0 && X <= 1 && Y <= 1) continue; const span = Math.max(X - x, Y - y, 1e-6); const near = (v) => Math.round(v * 1e5) / 1e5;
  uv.setArray(a.map((v, i) => Math.min(1, Math.max(0, (v - (i % 2 ? near(y) : near(x))) / near(span * 1.0001 + 1e-5))))); p.setExtras({ ...p.getExtras(), uv0: [near(x), near(y), near(span * 1.0001 + 1e-5)] });
}
await doc.transform(dedup({ keepUniqueNames: true }), weld(), prune({ keepAttributes: true, keepExtras: true, keepLeaves: true }), meshopt({ encoder: MeshoptEncoder, level: "high", quantizePosition: 15, quantizeNormal: 10, quantizeTexcoord: 16, quantizeColor: 8, quantizationVolume: "scene" }));
await io.write(to, doc);
if (process.argv[4] !== "plain") writeFileSync(to, gzipSync(readFileSync(to), { level: 9 }));      // the browser unpacks it by itself (room-files.js); servers do not pack models
let tris = 0; let calls = 0; const used = new Set();
for (const n of doc.getRoot().listNodes()) { const mesh = n.getMesh(); if (!mesh) continue; const inst = n.getExtension("EXT_mesh_gpu_instancing"); const k = inst ? inst.listAttributes()[0].getCount() : 1; for (const p of mesh.listPrimitives()) { calls += 1; tris += k * (p.getIndices()?.getCount() ?? p.getAttribute("POSITION").getCount()) / 3; used.add(p.getMaterial()?.getName()); } }
console.log(`${to}: ${(statSync(to).size / 1024).toFixed(0)} KB, ${calls} draws, ${Math.round(tris)} triangles, materials: ${[...used].join(" ")}`);
