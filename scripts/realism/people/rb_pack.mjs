// Meshes of the cast: levels of detail, order for the graphics card, small numbers, one compressed file. node rb_pack.mjs <work> <out> id...   (called by rb_cast.py)
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const require = createRequire(process.env.MESHOPT_FROM ? `${process.env.MESHOPT_FROM}/x.js` : import.meta.url);
const { MeshoptSimplifier: S, MeshoptEncoder: E } = await import(pathToFileURL(require.resolve("meshoptimizer")).href);
await Promise.all([S.ready, E.ready]);
const [work, out, ...ids] = process.argv.slice(2);

/** Fewer triangles over the same points. */
function thin(index, m, wanted, seams) {
  if (index.length <= wanted * 3) return index;
  const n = m.points; const attr = new Float32Array(n * 5); for (let i = 0; i < n; i += 1) attr.set([m.nor[i * 3], m.nor[i * 3 + 1], m.nor[i * 3 + 2], m.uv[i * 2], m.uv[i * 2 + 1]], i * 5);
  const w = seams ? [0.35, 0.35, 0.35, 1.2, 1.2] : [0.12, 0.12, 0.12, 0.3, 0.3];
  let [got] = S.simplifyWithAttributes(index, m.pos, 3, attr, 5, w, null, wanted * 3, 1, []);
  if (got.length > wanted * 3 * 1.08) [got] = S.simplifyWithAttributes(got, m.pos, 3, attr, 5, w.map((x) => x * 0.4), null, wanted * 3, 1, ["Permissive"]);
  return got;
}

function encode(m, ranges, name, joints) {
  // Points in the order they are used; those that nobody uses are left out.
  const all = new Uint32Array(ranges.reduce((k, r) => k + r.length, 0)); let at = 0; const starts = ranges.map((r) => { all.set(r, at); at += r.length; return at - r.length; });
  const remap = new Int32Array(m.points).fill(-1); let points = 0; for (const i of all) if (remap[i] < 0) { remap[i] = points; points += 1; }
  const low = [1e9, 1e9, 1e9]; const high = [-1e9, -1e9, -1e9]; for (let i = 0; i < m.points; i += 1) if (remap[i] >= 0) for (let c = 0; c < 3; c += 1) { low[c] = Math.min(low[c], m.pos[i * 3 + c]); high[c] = Math.max(high[c], m.pos[i * 3 + c]); }
  const size = high.map((h, c) => h - low[c]);
  const position = new Uint16Array(points * 4); const normal = new Int8Array(points * 4); const uv = new Uint16Array(points * 2); const bones = new Uint8Array(points * 4); const weights = new Uint8Array(points * 4);
  for (let i = 0; i < m.points; i += 1) {
    const to = remap[i]; if (to < 0) continue;
    for (let c = 0; c < 3; c += 1) { position[to * 4 + c] = Math.round(((m.pos[i * 3 + c] - low[c]) / size[c]) * 65535); normal[to * 4 + c] = Math.round(m.nor[i * 3 + c] * 127); }
    normal[to * 4 + 3] = m.prt[i]; for (let c = 0; c < 2; c += 1) uv[to * 2 + c] = Math.round(Math.min(1, Math.max(0, m.uv[i * 2 + c])) * 65535);
    let left = 255; for (let c = 3; c > 0; c -= 1) { const w = Math.round(m.wei[i * 4 + c] * 255); weights[to * 4 + c] = w; left -= w; bones[to * 4 + c] = w ? m.bon[i * 4 + c] : 0; } weights[to * 4] = left; bones[to * 4] = m.bon[i * 4];
  }
  const index = new Uint16Array(all.length); all.forEach((i, k) => { index[k] = remap[i]; });
  const bytes = (a) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength); const streams = {}; const blocks = []; let from = 0;
  const put = (key, data, count, stride, mode) => { const b = E.encodeGltfBuffer(bytes(data), count, stride, mode); streams[key] = [from, b.length, count, stride]; const pad = (4 - (b.length % 4)) % 4; blocks.push(Buffer.from(b), Buffer.alloc(pad)); from += b.length + pad; };
  put("position", position, points, 8, "ATTRIBUTES"); put("normal", normal, points, 4, "ATTRIBUTES"); put("uv", uv, points, 4, "ATTRIBUTES"); put("bones", bones, points, 4, "ATTRIBUTES"); put("weights", weights, points, 4, "ATTRIBUTES"); put("index", index, index.length, 2, "TRIANGLES");
  const levels = []; for (let l = 0; l < ranges.length; l += 2) levels.push([starts[l], ranges[l].length, starts[l + 1], ranges[l + 1].length]);
  const round = (v) => Math.round(v * 1e6) / 1e6; const head = { points, box: [low.map(round), size.map(round)], levels: levels.length === 2 ? [levels[0], ...levels] : levels, joints, streams };
  let json = Buffer.from(JSON.stringify(head)); json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 32)]); const size4 = Buffer.alloc(4); size4.writeUInt32LE(json.length);
  const file = Buffer.concat([Buffer.from("RBP1"), size4, json, ...blocks]); writeFileSync(`${out}/${name}`, file); return [points, file.length, levels.map((l) => Math.round((l[1] + l[3]) / 3))];
}

for (const id of ids) {
  const job = JSON.parse(readFileSync(`${work}/${id}.json`, "utf8"));
  const raw = (name, Type) => { const b = readFileSync(`${work}/${id}.${name}`); return new Type(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
  const m = { pos: raw("pos", Float32Array), nor: raw("nor", Float32Array), uv: raw("uv", Float32Array), bon: raw("bon", Uint8Array), wei: raw("wei", Float32Array), prt: raw("prt", Uint8Array) }; m.points = m.prt.length; const index = raw("idx", Uint32Array);
  const solid = index.slice(0, job.solid * 3); const loose = index.slice(job.solid * 3, (job.solid + job.loose) * 3); const lash = index.slice((job.solid + job.loose) * 3); const cards = index.slice(job.solid * 3);
  E.reorderMesh(solid, true, true);
  // reorderMesh numbers the points anew; the order of the triangles is what is wanted here.
  const again = index.slice(0, job.solid * 3); const [order] = E.reorderMesh(again.slice(), true, true); const back = new Uint32Array(m.points); order.forEach((to, i) => { if (to !== 0xffffffff) back[to] = i; }); const fine = solid.map((i) => back[i]);
  const mid = thin(fine, m, 3300 - Math.min(400, job.loose), true); const far = thin(mid, m, 1150, false);
  const looseMid = thin(loose, m, Math.min(500, Math.ceil(job.loose * 0.75)), true); const looseFar = thin(looseMid, m, Math.min(230, Math.ceil(job.loose * 0.4)), false);
  void lash;
  console.log(id, encode(m, [fine, cards, mid, looseMid, far, looseFar], `${id}.bin`, job.joints), encode(m, [mid, looseMid, far, looseFar], `${id}.s.bin`, job.joints));
}
