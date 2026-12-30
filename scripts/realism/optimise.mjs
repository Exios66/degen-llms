// node optimise.mjs in.glb out.glb [plain] : writes out.glb and, for low graphics, out.small.glb without what is `fine` and with about half the triangles: a thing of a hand's size may move 6 mm, a wall 3 cm.
// Welds, orders for the graphics card, quantises, packs with meshopt and gzip (not with "plain"). Keeps names, extras and all UVs. Prints the counts that matter.
// Needs, in this folder or one above:  npm install @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer@0.22
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { cloneDocument, dedup, getBounds, meshopt, prune, weld } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import { readFileSync, statSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
await MeshoptEncoder.ready; await MeshoptDecoder.ready; await MeshoptSimplifier.ready; MeshoptSimplifier.useExperimentalFeatures = true;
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
await doc.transform(dedup({ keepUniqueNames: true }), weld(), prune({ keepAttributes: true, keepExtras: true, keepLeaves: true }));

/** Edges softer than 50 degrees are shaded round, so that the points along them become one. */
function soften(p) {
  const at = p.getAttribute("POSITION"); const old = p.getAttribute("NORMAL"); if (!old) return; const near = new Map(); const n = at.getCount(); const a = at.getArray(); const b = old.getArray(); const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 1) { const k = `${Math.round(a[i * 3] * 2000)},${Math.round(a[i * 3 + 1] * 2000)},${Math.round(a[i * 3 + 2] * 2000)}`; const here = near.get(k); if (here) here.push(i); else near.set(k, [i]); }
  for (const here of near.values()) { const sets = []; for (const i of here) { const v = [b[i * 3], b[i * 3 + 1], b[i * 3 + 2]]; const set = sets.find(({ of }) => of[0] * v[0] + of[1] * v[1] + of[2] * v[2] > 0.64); if (set) { set.all.push(i); for (let k = 0; k < 3; k += 1) set.sum[k] += v[k]; } else sets.push({ of: v, sum: [...v], all: [i] }); } for (const { sum, all } of sets) { const l = Math.hypot(...sum) || 1; for (const i of all) for (let k = 0; k < 3; k += 1) out[i * 3 + k] = Math.round((sum[k] / l) * 63) / 63; } }
  p.setAttribute("NORMAL", old.clone().setArray(out));
}

/** Fewer triangles from the same points. `most`: metres a surface may move; its shading and its place in the light picture count as well. */
function simplify(p, most, scale) {
  const index = p.getIndices(); if (!index || index.getCount() < 300) return; const at = p.getAttribute("POSITION"); const n = at.getCount();
  const parts = [["NORMAL", 3, 0.6], ["TEXCOORD_1", 2, 5 / most], ["COLOR_0", 3, 2]].filter(([name]) => p.getAttribute(name)); const wide = parts.reduce((k, [, size]) => k + size, 0); const extra = new Float32Array(n * wide); const weights = []; let to = 0; const e = [];
  for (const [name, size, weight] of parts) { const a = p.getAttribute(name); for (let i = 0; i < n; i += 1) { a.getElement(i, e); for (let k = 0; k < size; k += 1) extra[i * wide + to + k] = e[k]; } for (let k = 0; k < size; k += 1) weights.push(weight / scale); to += size; }
  // Each piece that hangs together by itself: a handrail or a balloon may move less than a sofa, or it would vanish or grow corners.
  const all = index.getArray(); const pos = at.getArray(); const up = new Uint32Array(n).map((_, i) => i); const root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; const first = new Map();
  for (let i = 0; i < n; i += 1) { const k = `${pos[i * 3].toFixed(4)},${pos[i * 3 + 1].toFixed(4)},${pos[i * 3 + 2].toFixed(4)}`; if (first.has(k)) up[root(i)] = root(first.get(k)); else first.set(k, i); }
  for (let i = 0; i < all.length; i += 3) { up[root(all[i])] = root(all[i + 1]); up[root(all[i + 1])] = root(all[i + 2]); }
  const boxes = new Map(); for (let i = 0; i < n; i += 1) { const r = root(i); const q = boxes.get(r) ?? [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; for (let k = 0; k < 3; k += 1) { q[k] = Math.min(q[k], pos[i * 3 + k]); q[k + 3] = Math.max(q[k + 3], pos[i * 3 + k]); } boxes.set(r, q); }
  const steps = [0.0015, 0.003, 0.006, 0.015, most].filter((v) => v <= most); const sets = steps.map(() => []);
  for (let i = 0; i < all.length; i += 3) { const [a, b, c, d, f, g] = boxes.get(root(all[i])); const [least, middle] = [d - a, f - b, g - c].sort((u, v) => u - v); const thin = Math.max(least, middle * 0.35) * scale; const may = thin < 0.03 ? thin * 0.2 : thin < 0.4 ? 0.006 : thin < 1 ? 0.015 : most; let k = 0; while (k + 1 < steps.length && steps[k + 1] <= may) k += 1; sets[k].push(all[i], all[i + 1], all[i + 2]); }
  const less = sets.flatMap((set, k) => (set.length ? [...MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(set), new Float32Array(pos), 3, extra, wide, weights.map((w) => w * steps[k]), null, 0, steps[k] / scale, ["ErrorAbsolute"])[0]] : []));
  if (less.length && less.length < index.getCount()) p.setIndices(small.createAccessor().setType("SCALAR").setArray(n > 65535 ? new Uint32Array(less) : new Uint16Array(less)).setBuffer(small.getRoot().listBuffers()[0]));
}
const small = cloneDocument(doc);
const rounded = new Set(); for (const mesh of small.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) {
  soften(p); const hollow = p.getAttribute("_AO"); if (hollow && !rounded.has(hollow)) { rounded.add(hollow); hollow.setArray(hollow.getArray().map((v) => Math.round(v * 12) / 12)); }
}
await small.transform(weld());
for (const node of small.getRoot().listNodes()) if (Number(node.getExtras().fine)) { const mesh = node.getMesh(); node.dispose(); if (mesh && !mesh.listParents().some((p) => p.propertyType === "Node")) { for (const p of mesh.listPrimitives()) p.dispose(); mesh.dispose(); } }
for (const node of small.getRoot().listNodes()) { const mesh = node.getMesh(); if (!mesh || mesh.getExtras().done) continue; mesh.setExtras({ ...mesh.getExtras(), done: 1 }); const scale = Math.max(...node.getWorldScale()); for (const p of mesh.listPrimitives()) simplify(p, p.getAttribute("TEXCOORD_1") ? 0.02 : 0.035, scale); }
for (const mesh of small.getRoot().listMeshes()) { const { done, ...rest } = mesh.getExtras(); mesh.setExtras(rest); }
await small.transform(prune({ keepAttributes: true, keepExtras: true, keepLeaves: true }));

// Places are kept to a grid over the whole room: 2 mm at the most, or painted lines sink into the road of a long street.
const { min, max } = getBounds(doc.getRoot().listScenes()[0]); const fineness = Math.ceil(Math.log2(Math.max(...max.map((v, i) => v - min[i])) / 0.002));
for (const [d, path, least] of [[doc, to, 15], [small, to.replace(/\.glb$/, ".small.glb"), 14]]) {
  const position = Math.min(16, Math.max(least, fineness));
  // The last bits of the places in pictures cost much and show nothing: a few millimetres of material, an eighth of a dot of light.
  for (const a of new Set(d.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).flatMap((p) => ["TEXCOORD_0", "TEXCOORD_1"].map((n) => p.getAttribute(n))).filter(Boolean))) { const step = (d === small ? 16 : 4) / 65535; a.setArray(a.getArray().map((v) => Math.min(1, Math.round(v / step) * step))); }
  await d.transform(meshopt({ encoder: MeshoptEncoder, level: "high", quantizePosition: position, quantizeNormal: d === doc ? 10 : 8, quantizeTexcoord: 16, quantizeColor: 8, quantizeGeneric: 8, quantizationVolume: "scene" }));
  await io.write(path, d);
  if (process.argv[4] !== "plain") writeFileSync(path, gzipSync(readFileSync(path), { level: 9 }));      // the browser unpacks it by itself (room-files.js); servers do not pack models
  let tris = 0; let calls = 0; const used = new Set();
  for (const n of d.getRoot().listNodes()) { const mesh = n.getMesh(); if (!mesh) continue; const inst = n.getExtension("EXT_mesh_gpu_instancing"); const k = inst ? inst.listAttributes()[0].getCount() : 1; for (const p of mesh.listPrimitives()) { calls += 1; tris += k * (p.getIndices()?.getCount() ?? p.getAttribute("POSITION").getCount()) / 3; used.add(p.getMaterial()?.getName()); } }
  console.log(`${path}: ${(statSync(path).size / 1024).toFixed(0)} KB, ${calls} draws, ${Math.round(tris)} triangles${d === doc ? `, materials: ${[...used].join(" ")}` : ""}`);
}
