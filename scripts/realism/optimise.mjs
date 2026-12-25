// node optimise.mjs in.glb out.glb : welds, orders for the graphics card, quantises, packs with meshopt. Keeps names, extras and all UVs. Prints the counts that matter.
// Needs, in this folder or one above:  npm install @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer@0.22
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, weld } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import { statSync } from "node:fs";
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const [from, to] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
const doc = await io.read(from);
for (const m of doc.getRoot().listMaterials()) for (const slot of ["BaseColorTexture", "NormalTexture", "OcclusionTexture", "MetallicRoughnessTexture", "EmissiveTexture"]) if (m[`get${slot}`]()) { console.warn(`${m.getName()}: picture left out, pictures come from materials.json`); m[`set${slot}`](null); }
await doc.transform(dedup(), weld(), prune({ keepAttributes: true, keepExtras: true, keepLeaves: true }), meshopt({ encoder: MeshoptEncoder, level: "medium", quantizePosition: 16, quantizeNormal: 10, quantizeTexcoord: 14, quantizeColor: 8, quantizationVolume: "scene" }));
await io.write(to, doc);
let tris = 0; let calls = 0; const used = new Set();
for (const n of doc.getRoot().listNodes()) { const mesh = n.getMesh(); if (!mesh) continue; const inst = n.getExtension("EXT_mesh_gpu_instancing"); const k = inst ? inst.listAttributes()[0].getCount() : 1; for (const p of mesh.listPrimitives()) { calls += 1; tris += k * (p.getIndices()?.getCount() ?? p.getAttribute("POSITION").getCount()) / 3; used.add(p.getMaterial()?.getName()); } }
console.log(`${to}: ${(statSync(to).size / 1024).toFixed(0)} KB, ${calls} draws, ${Math.round(tris)} triangles, materials: ${[...used].join(" ")}`);
