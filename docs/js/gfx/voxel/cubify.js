/**
 * Turns the moving part of an old prop (js/gfx/kit.js) into cubes, as it is, with its own motion: floats that ride the waves, the gull, the rings on the slide.
 * For what must move by rules of its own and so cannot be one of the things (things.js). Pictures, glass and glows stay smooth.
 */
import { BufferAttribute, BufferGeometry } from "../../../vendor/three.bundle.js";

const SMOOTH = /glass|beam|sky|water/; const done = new WeakMap(); const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
/** A steady number from 0 to 1 for a cube. */
const dice = (i, j, k) => { const s = Math.sin(i * 12.9898 + j * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };

/**
 * The skin of a closed shape in cubes: every cube a face of it passes through, faces only where no other cube stands.
 * @param {BufferGeometry} from with colours at the corners @param {number} size metres a cube @returns {BufferGeometry}
 */
export function cubesOf(from, size) {
  const { position, normal: _, ...looks } = from.attributes; const { color } = looks; const index = from.index?.array; const n = index ? index.length : position.count; const cells = new Map(); const at = (i) => index ? index[i] : i;
  for (let i = 0; i < n; i += 3) {
    const [a, b, c] = [at(i), at(i + 1), at(i + 2)]; const p = [a, b, c].map((v) => [position.getX(v) / size, position.getY(v) / size, position.getZ(v) / size]);
    const far = (u, v) => Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]); const steps = Math.max(1, Math.ceil(Math.max(far(p[0], p[1]), far(p[1], p[2]), far(p[2], p[0])) * 1.8));
    for (let s = 0; s <= steps; s += 1) for (let t = 0; t <= steps - s; t += 1) {
      const u = s / steps; const v = t / steps; const w = 1 - u - v; const cell = [0, 1, 2].map((k) => Math.floor(p[0][k] * w + p[1][k] * u + p[2][k] * v + 1e-4)); const key = cell.join();
      // The colour that lies outermost wins, so that a stripe on a board is not lost in it.
      if (!cells.has(key)) cells.set(key, { cell, from: w >= u && w >= v ? a : u >= v ? b : c, seen: i }); else if (cells.get(key).seen !== i && color) Object.assign(cells.get(key), { from: w >= u && w >= v ? a : u >= v ? b : c, seen: i });
    }
  }
  // Air reaches the shape from outside only: nobody sees the inside of a float.
  const all = [...cells.values()]; const lo = [0, 1, 2].map((k) => all.reduce((m, { cell }) => Math.min(m, cell[k]), Infinity) - 1); const wide = [0, 1, 2].map((k) => all.reduce((m, { cell }) => Math.max(m, cell[k]), -Infinity) + 2 - lo[k]);
  const no = (x, y, z) => ((x - lo[0]) * wide[1] + y - lo[1]) * wide[2] + z - lo[2]; const full = new Uint8Array(wide[0] * wide[1] * wide[2]); for (const { cell } of all) full[no(...cell)] = 1;
  const open = [lo]; full[no(...lo)] = 2; while (open.length) { const [x, y, z] = open.pop(); for (const s of SIDES) { const c = [x + s[0], y + s[1], z + s[2]]; if (c.some((v, k) => v < lo[k] || v >= lo[k] + wide[k]) || full[no(...c)]) continue; full[no(...c)] = 2; open.push(c); } }
  const place = []; const normals = []; const more = Object.entries(looks).map(([name, values]) => ({ name, values, out: [] })); const list = [];
  for (const { cell: [x, y, z], from: v } of cells.values()) {
    const shade = 0.93 + 0.12 * dice(x, y, z);
    for (const side of SIDES) {
      if (full[no(x + side[0], y + side[1], z + side[2])] !== 2) continue; const o = place.length / 3; const axis = side.findIndex(Boolean); const b = (axis + 1) % 3; const c = (axis + 2) % 3;
      for (const [q, r] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const p = [x, y, z]; p[axis] += side[axis] > 0 ? 1 : 0; p[b] += q; p[c] += r; place.push(p[0] * size, p[1] * size, p[2] * size); normals.push(...side); for (const { name, values, out } of more) for (let i = 0; i < values.itemSize; i += 1) out.push(values.getComponent(v, i) * (name === "color" && i < 3 ? shade : 1)); }
      list.push(...(side[axis] > 0 ? [o, o + 1, o + 2, o, o + 2, o + 3] : [o, o + 2, o + 1, o, o + 3, o + 2]));
    }
  }
  const g = new BufferGeometry(); const put = (name, values, k) => g.setAttribute(name, new BufferAttribute(new Float32Array(values), k)); put("position", place, 3); put("normal", normals, 3); for (const { name, values, out } of more) put(name, out, values.itemSize); g.setIndex(list); g.computeBoundingSphere(); return g;
}

const cubic = (prop, size) => ({ ...prop, buckets: prop.buckets.map((bucket) => !size || bucket.material.map || bucket.material.transparent || SMOOTH.test(bucket.material.name) ? bucket : { ...bucket, geometry: cubesOf(bucket.geometry, size) }), moving: prop.moving.map((part) => ({ ...part, prop: cubic(part.prop, size) })) });

/** What of a prop moves, in cubes; what stands still in it is left out, a model has that. @param {object} prop from getProp() @param {number} [size] metres a cube, 0: as smooth as it is */
export function livingCubes(prop, size = 0.04) {
  if (!done.has(prop)) done.set(prop, { ...prop, buckets: [], lights: [], halos: [], blob: null, moving: prop.moving.map((part) => ({ ...part, prop: cubic(part.prop, size) })) }); return done.get(prop);
}
