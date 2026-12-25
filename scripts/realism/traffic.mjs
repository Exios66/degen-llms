// node traffic.mjs LIBRARY OUT.glb name… : what drives, from the models of the library (LIBRARY/name.glb with a node `name_lo`, LIBRARY/materials.json).
// A car has a dozen materials, and a street has a dozen cars. So everything solid on a model becomes one piece, with its gloss at the corners:
//   _PBR   roughness, metal, own light / 8, lacquer (0 none, 0.5 lacquer, 1 lacquer in the colour of the car, which the game gives)
//   name.body, name.glass, name.art (what shows a picture of art_c.webp)
// Needs the same packages as optimise.mjs.
import { Document, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, weld } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import { readFileSync, statSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
MeshoptSimplifier.useExperimentalFeatures = true;
const [library, out, ...names] = process.argv.slice(2); const MOST = Number(process.env.MOST ?? 6500);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
const materials = JSON.parse(readFileSync(`${library}/materials.json`, "utf8")); const to = new Document(); const buffer = to.createBuffer(); const scene = to.createScene();
const partOf = (name) => (materials[name]?.glass ? "glass" : materials[name]?.map === "art_c.webp" ? "art" : "body");

for (const name of names) {
  const from = await io.read(`${library}/${name}.glb`); const node = from.getRoot().listNodes().find((n) => n.getName() === `${name}_lo`) ?? from.getRoot().listNodes()[0];
  const parts = {}; const m = node.getWorldMatrix(); let paint = null;
  for (const p of node.getMesh().listPrimitives()) {
    const kind = p.getMaterial().getName(); const spec = materials[kind] ?? {}; const part = (parts[partOf(kind)] ??= { position: [], normal: [], color: [], pbr: [], uv: [], index: [] }); const base = part.position.length / 3;
    const [P, N, C, U, A] = ["POSITION", "NORMAL", "COLOR_0", "TEXCOORD_0", "_AO"].map((s) => p.getAttribute(s)); const el = []; const mean = spec.map && partOf(kind) === "body" ? spec.mean ?? 1 : 1; const glow = spec.emit ? Math.max(...spec.emit) / 8 : 0;
    for (let i = 0; i < P.getCount(); i += 1) {
      P.getElement(i, el); part.position.push(m[0] * el[0] + m[4] * el[1] + m[8] * el[2] + m[12], m[1] * el[0] + m[5] * el[1] + m[9] * el[2] + m[13], m[2] * el[0] + m[6] * el[1] + m[10] * el[2] + m[14]);
      N.getElement(i, el); part.normal.push(m[0] * el[0] + m[4] * el[1] + m[8] * el[2], m[1] * el[0] + m[5] * el[1] + m[9] * el[2], m[2] * el[0] + m[6] * el[1] + m[10] * el[2]);
      const c = C ? C.getElement(i, []) : [1, 1, 1, 1]; const dark = A ? A.getElement(i, [])[0] ?? A.getScalar(i) : 1; if (kind === "p_car") { paint ??= c.slice(0, 3); c.splice(0, 3, 1, 1, 1); }
      const k = mean * (glow ? 1 : 0.35 + 0.65 * dark); part.color.push(c[0] * k, c[1] * k, c[2] * k, c[3] ?? 1); part.pbr.push(spec.rough ?? 0.6, spec.metal ?? 0, glow, kind === "p_car" ? 1 : spec.clearcoat ? 0.5 : 0);
      if (U) part.uv.push(...U.getElement(i, []).slice(0, 2)); else part.uv.push(0, 0);
    }
    const I = p.getIndices(); for (let i = 0; i < I.getCount(); i += 1) part.index.push(base + I.getScalar(i));
  }
  const holder = to.createNode(name).setExtras({ paint: paint?.map((v) => Math.round(v * 1e4) / 1e4) ?? null }); scene.addChild(holder); const said = [];
  for (const [part, d] of Object.entries(parts)) {
    let index = new Uint32Array(d.index); const share = part === "body" ? MOST : MOST * 0.2;
    if (index.length / 3 > share) { const extra = new Float32Array(d.position.length / 3 * 8); for (let i = 0; i < extra.length / 8; i += 1) { extra.set(d.normal.slice(i * 3, i * 3 + 3), i * 8); extra.set(d.color.slice(i * 4, i * 4 + 3), i * 8 + 3); extra[i * 8 + 6] = d.pbr[i * 4]; extra[i * 8 + 7] = d.pbr[i * 4 + 3]; }
      [index] = MeshoptSimplifier.simplifyWithAttributes(index, new Float32Array(d.position), 3, extra, 8, [0.25, 0.25, 0.25, 0.6, 0.6, 0.6, 0.6, 0.6], null, Math.round(share) * 3, 0.02, ["Prune"]); }
    const make = (type, array) => to.createAccessor().setType(type).setArray(array).setBuffer(buffer); const byte = (a) => new Uint8Array(a.map((v) => Math.max(0, Math.min(255, Math.round(v * 255)))));
    const p = to.createPrimitive().setMaterial(to.createMaterial(`traffic_${part}`)).setIndices(make("SCALAR", index)).setAttribute("POSITION", make("VEC3", new Float32Array(d.position))).setAttribute("NORMAL", make("VEC3", new Float32Array(d.normal))).setAttribute("COLOR_0", make("VEC4", byte(d.color)).setNormalized(true)).setAttribute("_PBR", make("VEC4", byte(d.pbr)).setNormalized(true));
    if (part === "art") p.setAttribute("TEXCOORD_0", make("VEC2", new Float32Array(d.uv)));
    holder.addChild(to.createNode(`${name}.${part}`).setMesh(to.createMesh(`${name}.${part}`).addPrimitive(p))); said.push(`${part} ${index.length / 3}`);
  }
  console.log(name, said.join(", "));
}
await to.transform(dedup({ keepUniqueNames: true }), weld(), prune({ keepAttributes: true, keepExtras: true, keepLeaves: true }), meshopt({ encoder: MeshoptEncoder, level: "high", quantizePosition: 13, quantizeNormal: 9, quantizeTexcoord: 14, quantizeColor: 8, quantizationVolume: "scene" }));
await io.write(out, to); writeFileSync(out, gzipSync(readFileSync(out), { level: 9 })); console.log(out, `${(statSync(out).size / 1024).toFixed(0)} KB`);
