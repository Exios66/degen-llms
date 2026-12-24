/**
 * The Strip north of the Cosmopolitan, the towers beside it and downtown, as they stood in December 2026.
 *
 * Each entry draws one building of data.js in real metres around its own x, y and ground: +X east, +Y up, -Z north.
 * `detail` is 2 near, 1 middle, 0 far; a far model is a few dozen triangles that keep the outline, the colours and the
 * lights that tell the building from its neighbours. Plans come from the outlines in data.js. Where a building is known by its curve,
 * the curve is drawn again here from the same points, only smoother.
 * Roof signs are rows of lit strokes without words, but for the names the game itself uses.
 */
import { PROFILES } from "./data.js";
import { addSkin, growOutline, hash2, outlineOf, rectOutline, roundOutline, wordWidth } from "./kit.js";

const DEG = Math.PI / 180;

// ─── Skins of our own ──────────────────────────────────────────────────────

/** The Sphere: one picture after another over the whole ball, turned to the south of the Strip and repeated three times round. Cells are 0..1 round and up. */
addSkin("orb", `
      float s0 = now / 22.0 + 0.05, show = mod(floor(s0), 8.0), k = fract(s0);
      float theta = (1.0 - cell.y) * 2.0077, az = cell.x * 6.2832;
      vec3 d = vec3(-cos(az) * sin(theta), cos(theta), sin(az) * sin(theta));
      float lon = (fract((atan(d.x, d.z) + 0.36) / 2.0944 + 0.5) - 0.5) * 2.0944, lat = asin(clamp(d.y, -1.0, 1.0)), r = length(d.xz);
      vec3 q = vec3(sin(lon) * r, d.y, cos(lon) * r), c;
      if (show < 0.5) {
        vec2 dart = (vec2(h2(vec2(floor(now / 2.6), 3.0)), h2(vec2(floor(now / 2.6), 8.0))) - 0.5) * vec2(0.5, 0.25);
        vec3 ahead = normalize(vec3(dart.x, 0.24 + dart.y, 1.0)); float a = acos(clamp(dot(q, ahead), -1.0, 1.0));
        vec2 round2 = vec2(atan(q.y - ahead.y, q.x - ahead.x), a);
        float vein = smoothstep(0.62, 0.74, soft2(vec2(round2.x * 9.0 + a * 2.0, a * 5.0))) * smoothstep(0.6, 1.1, a);
        vec3 iris = mix(vec3(0.05, 0.22, 0.6), vec3(0.3, 0.85, 1.0), soft2(vec2(round2.x * 14.0, a * 6.0))) * (0.55 + 0.9 * smoothstep(0.5, 0.25, a));
        c = mix(vec3(0.95, 0.9, 0.86), vec3(0.9, 0.2, 0.16), vein * 0.7);
        c = mix(iris, c, smoothstep(0.5, 0.53, a)); c *= 1.0 - 0.8 * smoothstep(0.06, 0.0, abs(a - 0.51));
        c *= smoothstep(0.19, 0.22, a); c += vec3(1.0) * smoothstep(0.1, 0.07, length(vec2(lon - ahead.x - 0.13, lat - ahead.y - 0.13)));
        float lid = smoothstep(0.03, 0.0, abs(fract(now / 5.2) - 0.5)); c = mix(c, vec3(0.75, 0.42, 0.32), step(1.0 - lid * 1.2, abs(lat - 0.1)));
      } else if (show < 1.5) {
        float wink = step(0.86, fract(now / 6.0)); vec2 f = vec2(lon, lat - 0.2);
        c = vec3(1.0, 0.72, 0.08) * (0.75 + 0.35 * lat);
        float eyes = length(vec2(abs(f.x) - 0.3, (f.y - 0.26) * (f.x > 0.0 ? 0.62 + 5.0 * wink : 0.62))); c = mix(vec3(0.16, 0.07, 0.03), c, smoothstep(0.1, 0.12, eyes));
        float grin = max(length(f * vec2(1.0, 1.1) - vec2(0.0, -0.02)) - 0.46, f.y + 0.06); c = mix(vec3(0.32, 0.05, 0.05), c, smoothstep(0.0, 0.02, grin));
        c = mix(vec3(1.0), c, max(smoothstep(0.0, 0.02, grin), step(0.05, abs(f.y + 0.11))));
        c = mix(c, vec3(1.0, 0.4, 0.25), 0.5 * smoothstep(0.16, 0.05, length(vec2(abs(f.x) - 0.56, f.y - 0.02))));
      } else if (show < 2.5) {
        float sea = soft2(q.xy * 3.0 + 4.0) * 0.6 + soft2(q.xy * 7.0) * 0.4; c = mix(vec3(0.3, 0.31, 0.35), vec3(0.92, 0.9, 0.84), smoothstep(0.3, 0.62, sea));
        for (float i = 1.0; i < 3.0; i += 1.0) { vec2 g = vec2(lon, lat) * 5.0 * i, o = floor(g); vec2 w = o + 0.5 + 0.4 * (vec2(h2(o), h2(o + 9.1)) - 0.5); float e = length(g - w) / (0.12 + 0.3 * h2(o + 4.7)); c *= 1.0 - 0.28 * smoothstep(1.0, 0.8, e) + 0.35 * smoothstep(0.18, 0.0, abs(e - 1.0)); }
      } else if (show < 3.5) {
        float turn = lon * 1.0 + now * 0.12; vec2 g = vec2(turn * 1.6, lat * 2.0); float land = soft2(g * 1.4 + 2.0) * 0.6 + soft2(g * 4.0) * 0.28 + soft2(g * 11.0) * 0.12;
        c = mix(vec3(0.02, 0.12, 0.45), vec3(0.03, 0.3, 0.7), soft2(g * 3.0)); c = mix(c, mix(vec3(0.12, 0.42, 0.12), vec3(0.6, 0.48, 0.22), soft2(g * 2.6 + 8.0)), smoothstep(0.52, 0.55, land));
        c = mix(c, vec3(0.95), max(smoothstep(1.15, 1.25, lat + 0.1 * land), 0.85 * smoothstep(0.56, 0.75, soft2(g * vec2(2.0, 4.5) + now * 0.05) * 0.7 + soft2(g * 8.0) * 0.3)));
      } else if (show < 4.5) {
        float w = sin(q.x * 3.0 + now * 0.5) + sin(q.y * 4.0 - now * 0.35 + q.x * 2.0) + 2.2 * soft2(q.xy * 2.2 + now * 0.12);
        c = (0.12 + 0.88 * hue(w * 0.16 + now * 0.02)) * (0.35 + 0.9 * pow(0.5 + 0.5 * sin(w * 4.0), 2.0));
      } else if (show < 5.5) {
        float t = now * 0.3; vec3 b = vec3(q.x * cos(t) + q.y * sin(t), q.y * cos(t) - q.x * sin(t), q.z);
        float seam = min(min(abs(b.x), abs(b.y)), abs(length(vec2(abs(b.x) - 1.05, b.y)) - 0.62)); c = vec3(0.9, 0.24, 0.015) * (0.75 + 0.3 * h2(floor(q.xy * 60.0)));
        c = mix(vec3(0.03), c, smoothstep(0.02, 0.035, seam));
      } else if (show < 6.5) {
        float zig = abs(fract(lon * 2.4) - 0.5); c = vec3(0.72, 0.02, 0.05) * (0.7 + 0.6 * smoothstep(0.5, 0.0, length(vec2(lon + 0.35, lat - 0.75))));
        float band = min(abs(abs(lat - 0.2) - 0.42), abs(lat - 0.2 - 0.3 * (zig - 0.25))); c = mix(c, vec3(1.0, 0.72, 0.2), smoothstep(0.045, 0.03, band));
        c += vec3(1.0, 0.95, 0.8) * step(0.985, h2(floor(vec2(lon, lat) * 26.0) + floor(now * 3.0)));
      } else {
        float haze1 = soft2(q.xy * 2.6 + now * 0.03) * 0.6 + soft2(q.xy * 6.0) * 0.4; c = mix(vec3(0.02, 0.01, 0.1), mix(vec3(0.6, 0.08, 0.5), vec3(0.1, 0.4, 0.95), soft2(q.yx * 2.0 + 5.0)), smoothstep(0.35, 0.8, haze1));
        c += vec3(1.0, 0.95, 0.85) * smoothstep(0.975, 1.0, h2(floor(vec2(lon, lat) * 48.0))) * (0.5 + 0.5 * sin(now * 2.0 + h2(floor(vec2(lon, lat) * 48.0) + 3.0) * 40.0));
      }
      c *= smoothstep(0.0, 0.035, k) * smoothstep(1.0, 0.965, k);
      // Close to, the picture falls apart into its pucks.
      vec2 dots = vec2(cell.x * 700.0 * max(0.2, floor(r * 8.0 + 0.5) / 8.0), cell.y * 280.0); float near = 1.0 - smoothstep(0.15, 0.45, max(fwidth(dots.y), 0.0)); c *= mix(1.0, 1.7 * smoothstep(0.5, 0.25, length(fract(dots) - 0.5)), near);
      surface = paint * day * 0.7 + skyAhead(R) * 0.05; light += c * amount * mix(0.62, 1.0, night);`);

/** Iron lattice, lit gold from inside. Every few minutes the white strobes run over it for a while. */
addSkin("iron", `
      float on = turnOn(at), t = fract(now / 210.0 + 0.9), show = step(t, 0.28) * step(0.5, night);
      surface *= 1.0 - 0.6 * on; light += lamp * amount * on * (0.62 + 0.38 * h2(floor(cell.xy * vec2(0.3, 1.0)))) * (1.0 - 0.35 * show);
      light += vec3(1.5, 1.45, 1.35) * show * step(0.9, h2(floor(cell.xy * vec2(0.6, 1.0)) + floor(now * 9.0) * 1.7));`);

/** A programmed light line: one colour, two that chase each other, or the whole rainbow, changing every half minute. Cell x is 0..1 along or around it. */
addSkin("chase", `
      float on = turnOn(at), turn = now / 26.0 + seed * 7.0, id = floor(turn), kindOf = mod(id, 3.0), fade = smoothstep(0.0, 0.08, fract(turn));
      vec3 a = mix(lamp, hue(h2(vec2(id, seed)) * 0.7 + 0.45), min(param, 1.0)), b = mix(lamp, hue(h2(vec2(id, seed + 3.0))), min(param, 1.0));
      float u = cell.x + cell.y; vec3 c = kindOf < 0.5 ? a : kindOf < 1.5 ? mix(a, b, smoothstep(-0.2, 0.2, sin(6.2832 * (u * 3.0 - now * 0.09)))) : mix(a, hue(u + now * 0.03), 0.8);
      surface *= 1.0 - 0.5 * on; light += c * amount * on * mix(0.4, 1.0, fade);`);

/** A pale wall under floodlights that change colour slowly: \`param\` is how far they stray from \`lamp\`. Cells as on other walls. */
addSkin("wash", `
      float on = turnOn(at), turn = now / 24.0 + seed * 9.0, id = floor(turn); vec3 a = hue(h2(vec2(id, 4.0 + seed))), b = hue(h2(vec2(id + 1.0, 4.0 + seed)));
      vec3 c = mix(lamp, 0.15 + 0.85 * mix(a, b, smoothstep(0.75, 1.0, fract(turn))), param);
      light += paint * c * amount * on * (0.55 + 0.5 * exp(-max(cell.y, 0.0) * 0.035));`);

// ─── Tools ─────────────────────────────────────────────────────────────────

/** Red tile, slate, and the usual roof. */
const TILE = 0xa86a4e; const SLATE = 0x4f6b78; const FLAT = 0x968d80;

/** The outline without its small notches: corners that stand less than `slack` metres off the line between their neighbours go. */
function thin(outline, slack) {
  const o = outline.slice();
  while (o.length > 4) {
    let least = slack; let at = -1;
    for (let i = 0; i < o.length; i += 1) {
      const [ax, ay] = o[(i + o.length - 1) % o.length]; const [bx, by] = o[(i + 1) % o.length]; const l = Math.hypot(bx - ax, by - ay) || 1;
      const off = Math.abs((bx - ax) * (o[i][1] - ay) - (by - ay) * (o[i][0] - ax)) / l;
      if (off < least) { least = off; at = i; }
    }
    if (at < 0) break;
    o.splice(at, 1);
  }
  return o;
}
const plan = (b, d) => thin(outlineOf(b), [7, 3, 1.4][d]);

/** Wall `i` of an outline: its middle, its length, and the compass direction it looks to. */
function wallOf(o, i) {
  const [ax, ay] = o[i]; const [bx, by] = o[(i + 1) % o.length]; const l = Math.hypot(bx - ax, by - ay);
  return { x: (ax + bx) / 2, y: (ay + by) / 2, l, face: (Math.atan2(by - ay, ax - bx) / DEG + 360) % 360 };
}
const apart = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
/** The longest wall that looks more or less toward compass direction `face`. */
function wallTo(o, face, spread = 50) {
  let best = null;
  for (let i = 0; i < o.length; i += 1) { const w = wallOf(o, i); if (apart(w.face, face) < spread && (!best || w.l > best.l)) best = w; }
  return best ?? wallOf(o, 0);
}
/** Where on a wall: `along` metres to the right as seen from outside, `out` metres off it. */
const onWall = ({ x, y, face }, along = 0, out = 0.7) => ({ x: x - Math.cos(face * DEG) * along + Math.sin(face * DEG) * out, y: y + Math.sin(face * DEG) * along + Math.cos(face * DEG) * out, face });

/** Names that stand on roofs in full: the ones the game itself speaks of. Every sign below carries its name; add one here and its letters replace the strokes that stand in for them. */
export const ROOF_NAMES = new Set(["BELLAGIO", "CIRCA"]);

/** A roof sign `h` high around height `up`: a stroke and a dash of light for each letter of `text`, or the letters themselves if it is one of ROOF_NAMES. Far off it is one bar of light. */
function sign(p, d, wall, up, h, text, { along = 0, out = 0.8, fit = 0.92, ...o } = {}) {
  const at = onWall(wall, along, out); const opts = { skin: "sign", color: 0xf0e8d8, lamp: 0xfff2d8, amount: 1.7, at_: 0.05, ...o };
  const wide = wordWidth(text); const size = Math.min(h, (wall.l * fit) / wide); const w = wide * size;
  if (d && ROOF_NAMES.has(text)) return p.word(text, { at: [at.x, up, -at.y], face: wall.face, h: size, ...opts });
  const plate = (x0, x1, y0, y1, q) => p.quad([[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]], q);
  return p.group({ at: [at.x, up, -at.y], turn: wall.face }, () => {
    if (!d) { plate(-w / 2, w / 2, -size * 0.3, size * 0.3, { ...opts, amount: opts.amount * 0.7 }); return; }
    let x = -w / 2;
    [...text].forEach((c, i) => {
      const step = wordWidth(c) * size; const at0 = x + step * 0.1; x += step; if (c === " ") return;
      const [x0, x1, y0, y1] = [[0.3, 0.74, -0.5, -0.24], [0.3, 0.74, 0.24, 0.5], [0.5, 0.74, -0.5, 0.5], [0.3, 0.6, -0.13, 0.13]][Math.floor(hash2(i * 13 + 1, text.length * 7, 3) * 4)];
      plate(at0, at0 + step * 0.24, -size / 2, size / 2, opts); plate(at0 + step * x0, at0 + step * x1, size * y0, size * y1, opts);
    });
  });
}

/** Red lamps on the corners that stand farthest apart. */
function beacons(p, o, y, n = 2) {
  const far = (from) => o.reduce((a, b) => (Math.hypot(b[0] - from[0], b[1] - from[1]) > Math.hypot(a[0] - from[0], a[1] - from[1]) ? b : a));
  const a = far([0, 0]); const b = far(a);
  for (const [x, z] of [a, b].slice(0, n)) p.beacon([x * 0.97, y + 1.5, -z * 0.97]);
}

/** A band that stands out from the wall: cornices, parapets, floor lines. */
const band = (p, o, y, h, out, opts) => p.extrude(growOutline(o, out), y, y + h, { roof: false, ...opts });
/** A sloping roof over an outline, `inset` metres in at the top. */
const hip = (p, o, y, h, inset, opts) => p.extrude(o, y, y + h, { top: growOutline(o, -inset), roof: opts.color, storey: 3.5, ...opts });

/**
 * An ordinary shaft with a parapet, a plant room and its red lamps. `cap` is the height of the plain band on top, `glow` the colour of a light
 * line under it; everything else dresses the wall.
 */
function shaft(p, b, d, { o = plan(b, d), from = 0, top = b.height, cap = 4, capColor = null, glow = null, glowAt = 0.12, lamps = 2, plant = true, out = 0.5, roof = FLAT, ...skin } = {}) {
  const storey = Math.max(3, (top - from) / Math.max(2, b.floors * ((top - from) / b.height)));
  const body = { storey, bay: 4, lit: 0.35, ...skin };
  if (cap && d) { p.extrude(o, from, top - cap, { ...body, roof: false }); p.extrude(growOutline(o, out), top - cap, top, { color: capColor ?? skin.color, flood: skin.flood, roof, smooth: skin.smooth }); }
  else p.extrude(o, from, top, { ...body, roof });
  if (glow) p.crown(o, top - (d ? cap + 0.6 : 3), { h: d ? 1 : 2.2, out: out + 0.3, lamp: glow, amount: d ? 1.5 : 0.8, at_: glowAt });
  if (plant && d === 2) { const w = wallTo(o, 180, 95); const q = onWall(w, 0, -Math.min(9, b.height * 0.07)); p.block(Math.min(22, w.l * 0.3), 5, 9, { at: [q.x, top, -q.y], turn: w.face, color: 0xb0a898 }); }
  if (lamps) beacons(p, o, top, d ? lamps : 1);
  return o;
}

/** A low, wide casino or hall with its lit doors. */
function podium(p, b, d, { color, glow = 0xffd9a0, amount = 0.9, height = b.height, ...o } = {}) {
  const q = plan(b, d);
  if (!d) return p.extrude(q, 0, height, { color, skin: "ribbon", bay: 9, storey: 6, lit: 0.5, ...o });
  p.stack(q, 0, [[Math.min(7, height * 0.4), { color: 0x8d8272, skin: "lit", lamp: glow, amount, bay: 8, storey: 5, at_: 0.08 }], [height, { color, ...o }]]);
  if (d === 2) band(p, q, height - 1.2, 1.6, 0.8, { color: 0xe6dcc6 });
  return p;
}

/** A smooth curve through points, `n` steps to each. */
function curveThrough(points, n) {
  const out = []; const at = (i) => points[Math.max(0, Math.min(points.length - 1, i))];
  for (let i = 0; i < points.length - 1; i += 1) for (let k = 0; k < n; k += 1) {
    const t = k / n; const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * t * t * t)));
  }
  out.push(at(points.length - 1));
  return out;
}

/**
 * A tower that is one long curved wall. `spine` runs along its middle, `thick` metres deep, and `top(k)` is its height at k 0..1 along it.
 * The sides are `left` and `right` of the walk along the spine; `strip` lays a band on one of them, and `spot` finds the place for a sign.
 */
class CurvedWall {
  constructor(spine, thick, top) {
    const n = spine.length; const len = [0]; for (let i = 1; i < n; i += 1) len.push(len[i - 1] + Math.hypot(spine[i][0] - spine[i - 1][0], spine[i][1] - spine[i - 1][1]));
    this.length = len[n - 1]; this.top = top; this.thick = thick;
    this.at = spine.map(([x, y], i) => {
      const a = spine[Math.max(0, i - 1)]; const b = spine[Math.min(n - 1, i + 1)]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); const nx = -(b[1] - a[1]) / l; const ny = (b[0] - a[0]) / l;
      return { k: len[i] / this.length, s: len[i], nx, ny, h: top(len[i] / this.length), left: [x + nx * thick / 2, y + ny * thick / 2], right: [x - nx * thick / 2, y - ny * thick / 2] };
    });
  }

  /** One side from height lo(q) to hi(q), over the share k0..k1 of the length. */
  strip(p, side, lo, hi, o = {}, { k0 = 0, k1 = 1, out = 0 } = {}) {
    const coat = p._coat(o); const bay = o.bay ?? 4; const storey = o.storey ?? 3.4; const s = side === "left" ? 1 : -1; const put = [];
    for (const q of this.at) {
      if (q.k < k0 - 1e-4 || q.k > k1 + 1e-4) continue;
      const x = q[side][0] + q.nx * s * out; const y = q[side][1] + q.ny * s * out; const y0 = lo(q); const y1 = hi(q); const u = (s < 0 ? q.s : this.length - q.s) / bay;
      put.push([p._vertex(coat, x, y0, -y, q.nx * s, 0, -q.ny * s, u, y0 / storey), p._vertex(coat, x, y1, -y, q.nx * s, 0, -q.ny * s, u, y1 / storey)]);
    }
    for (let i = 1; i < put.length; i += 1) { const [a, b] = s < 0 ? [put[i - 1], put[i]] : [put[i], put[i - 1]]; p.solid.index.push(a[0], b[0], b[1], a[0], b[1], a[1]); }
    return this;
  }

  build(p, o, { from = 0, roof = FLAT } = {}) {
    for (const side of ["left", "right"]) this.strip(p, side, () => from, (q) => q.h, o);
    const end = (q, a, b) => p.quad([[a[0], from, -a[1]], [b[0], from, -b[1]], [b[0], q.h, -b[1]], [a[0], q.h, -a[1]]], o);
    const [first, last] = [this.at[0], this.at[this.at.length - 1]]; end(first, first.left, first.right); end(last, last.right, last.left);
    for (let i = 1; i < this.at.length; i += 1) { const a = this.at[i - 1]; const b = this.at[i]; p.quad([[a.right[0], a.h, -a.right[1]], [b.right[0], b.h, -b.right[1]], [b.left[0], b.h, -b.left[1]], [a.left[0], a.h, -a.left[1]]], { color: roof }, [[0, 9], [1, 9], [1, 9], [0, 9]]); }
    return this;
  }

  /** Both long sides and the ends in one band, for floor lines and light lines that follow the top. */
  belt(p, drop, h, o, out = 0.4) {
    for (const side of ["left", "right"]) this.strip(p, side, (q) => q.h - drop, (q) => q.h - drop + h, o, { out });
    for (const [q, a, b] of [[this.at[0], "left", "right"], [this.at[this.at.length - 1], "right", "left"]]) p.quad([[q[a][0], q.h - drop, -q[a][1]], [q[b][0], q.h - drop, -q[b][1]], [q[b][0], q.h - drop + h, -q[b][1]], [q[a][0], q.h - drop + h, -q[a][1]]], o);
    return this;
  }

  spot(side, k, l = 60) {
    const q = this.at.reduce((a, b) => (Math.abs(b.k - k) < Math.abs(a.k - k) ? b : a)); const s = side === "left" ? 1 : -1;
    return { x: q[side][0], y: q[side][1], l, h: q.h, face: (Math.atan2(q.nx * s, q.ny * s) / DEG + 360) % 360 };
  }

  beacons(p) { for (const q of [this.at[0], this.at[this.at.length - 1]]) p.beacon([(q.left[0] + q.right[0]) / 2, q.h + 1.5, -(q.left[1] + q.right[1]) / 2]); }
}

/** A signature in light that spells nothing: a tall first stroke, a run of `loops`, and a tail. `h` is the height of the first stroke. */
function flourish(p, wall, up, h, loops, { along = 0, t = 0.1, ...o } = {}) {
  const at = onWall(wall, along, 1); const opts = { skin: "sign", color: 0xf6ecd6, lamp: 0xfff0d6, amount: 1.9, at_: 0.05, ...o }; const n = loops * 7; const w = 0.42;
  const line = [[-0.62, 0.42], [-0.4, -0.4], [-0.16, 0.28], [0.08, -0.42]]; for (let i = 0; i <= n; i += 1) { const a = (i / 7) * Math.PI * 2; line.push([0.2 + (i / 7) * w - Math.sin(a) * 0.12, -0.2 - Math.cos(a) * 0.2]); }
  line.push([0.45 + loops * w, -0.3], [0.8 + loops * w, -0.12]); const mid = (0.2 + loops * w) / 2;
  p.group({ at: [at.x, up, -at.y], turn: wall.face, scale: h }, () => {
    for (let i = 1; i < line.length; i += 1) {
      const [ax, ay] = line[i - 1]; const [bx, by] = line[i]; const l = Math.hypot(bx - ax, by - ay); const sx = (-(by - ay) / l) * t * 0.5; const sy = ((bx - ax) / l) * t * 0.5; const ex = sy * 0.8; const ey = -sx * 0.8;
      p.quad([[ax - ex - sx - mid, ay - ey - sy, 0], [bx + ex - sx - mid, by + ey - sy, 0], [bx + ex + sx - mid, by + ey + sy, 0], [ax - ex + sx - mid, ay - ey + sy, 0]], opts);
    }
  });
}

/** A temple front: a gable `w` wide and `h` high over height `y`, `deep` metres from its face back into the building. */
function pediment(p, d, wall, w, y, h, { deep = 6, out = 1.6, light = 0x6fd0ff, along = 0, ...o } = {}) {
  const at = onWall(wall, along, out);
  p.group({ at: [at.x, y, -at.y], turn: wall.face }, () => {
    p.tri([-w / 2, 0, 0], [w / 2, 0, 0], [0, h, 0], o); p.quad([[w / 2, 0, 0], [w / 2, 0, -deep], [0, h, -deep], [0, h, 0]], { ...o, color: 0xb9b4a8 }); p.quad([[0, h, 0], [0, h, -deep], [-w / 2, 0, -deep], [-w / 2, 0, 0]], { ...o, color: 0xb9b4a8 });
    p.quad([[-w / 2, -1.6, 0], [w / 2, -1.6, 0], [w / 2, 0, 0], [-w / 2, 0, 0]], o);
    if (light && d) for (const s of [-1, 1]) p.bar([s * w / 2, 0.4, 0.3], [0, h + 0.4, 0.3], 0.8, { skin: "sign", color: 0xe8e4d8, lamp: light, amount: 1.3, at_: 0.16 });
  });
}

/** Upright ribs or half columns along the long walls. */
function ribs(p, o, y0, y1, step, { w = 1.2, out = 0.9, only = null, ...opts }) {
  o.forEach((_, i) => {
    const wall = wallOf(o, i); if (wall.l < step * 1.6 || (only && !only(wall))) return;
    const n = Math.round(wall.l / step); const coat = p._coat(opts); const st = opts.storey ?? 3.4;
    p.group({ at: [wall.x, 0, -wall.y], turn: wall.face }, () => {
      for (let k = 0; k <= n; k += 1) {
        const x = (k / n - 0.5) * (wall.l - w); const c = [[x - w / 2, 0], [x - w / 4, out], [x + w / 4, out], [x + w / 2, 0]];
        for (let j = 0; j < 3; j += 1) p.quad([[c[j][0], y0, c[j][1]], [c[j + 1][0], y0, c[j + 1][1]], [c[j + 1][0], y1, c[j + 1][1]], [c[j][0], y1, c[j][1]]], opts, [[0, y0 / st], [0, y0 / st], [0, y1 / st], [0, y1 / st]], coat);
      }
    });
  });
}

/** A tower crane: mast, jib along a compass bearing, and its red lamps. */
function crane(p, d, x, y, h, bearing, jib = 52) {
  const steel = { color: 0xe0a83a }; const [s, c] = [Math.sin(bearing * DEG), Math.cos(bearing * DEG)];
  p.bar([x, 0, -y], [x, h + 7, -y], 1.8, steel, 1.2); p.bar([x - s * 16, h, -y + c * 16], [x + s * jib, h, -y - c * jib], 1.6, steel, 0.9);
  if (d) { p.bar([x, h + 7, -y], [x + s * jib * 0.7, h + 0.6, -y - c * jib * 0.7], 0.4, steel); p.bar([x - s * 14, h - 1.4, -y + c * 14], [x - s * 10, h - 1.4, -y + c * 10], 3.4, { color: 0x77736a }); p.light([x + s * 2, h - 3, -y - c * 2], { size: 5, color: 0xf2f6ff, alpha: 0.7, at_: 0.2 }); }
  p.beacon([x, h + 8.5, -y]); if (d) p.beacon([x + s * jib, h + 1.4, -y - c * jib]);
}

/** A big moving picture on a wall: `w` by `h` metres with its foot at `y`. */
function screen(p, wall, w, h, y, { along = 0, out = 1, ...o } = {}) {
  const at = onWall(wall, along, out); const cell = 3.2;
  p.group({ at: [at.x, y, -at.y], turn: wall.face }, () => p.quad([[-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0]], { skin: "screen", color: 0x26242c, amount: 1.1, at_: 0.04, param: 1, ...o }, [[0, 0], [w / cell, 0], [w / cell, h / cell], [0, h / cell]]));
}

// ─── Families ──────────────────────────────────────────────────────────────

const COAT = {
  white: { color: 0xe2ddd2, skin: "punched" }, cream: { color: 0xdfcfae, skin: "punched" }, sand: { color: 0xd0ba94, skin: "punched" }, silver: { color: 0xa9b3b8, skin: "ribbon" },
  bronze: { color: 0x8c6a48, skin: "glass", lit: 0.3 }, blue: { color: 0x5f8fae, skin: "glass", lit: 0.35 }, black: { color: 0x3a414c, skin: "mirror", lit: 0.3 }, gold: { color: 0xc99f48, skin: "glass", lit: 0.25 },
  red: { color: 0xa85a48, skin: "ribbon", lit: 0.25 }, pink: { color: 0x9a7078, skin: "ribbon" }, concrete: { color: 0xa9a49a, skin: "ribbon", lit: 0.15 }, brick: { color: 0xa8674e, skin: "punched" },
  violet: { color: 0x7a3f6a, skin: "glass" }, stone: { color: 0xc8bba2, skin: "punched" }, coral: { color: 0xcf9a7c, skin: "punched" }, "": { color: 0xc4b8a4, skin: "punched" },
};
/** Any building of the data in nothing but its colour. */
const plain = (extra = {}) => (p, b, d) => { shaft(p, b, d, { ...(COAT[b.skin] ?? COAT[""]), cap: b.height > 40 ? 3 : 1.6, plant: b.height > 40, lamps: b.height > 60 ? 1 : 0, ...extra }); };
const hall = (extra = {}) => (p, b, d) => { podium(p, b, d, { color: (COAT[b.skin] ?? COAT[""]).color, ...extra }); };

/** White Roman slabs: giant columns the whole height, a cornice, a gable in the middle of the long sides, blue light at the top. */
function roman(p, b, d, { gables = [180], w = 40, floodlit = 0.38 } = {}) {
  const o = plan(b, d); const wall = { color: 0xe8e4da, flood: [0xc4d8ff, floodlit] }; const top = b.height - (b.height > 80 ? 9 : 4);
  p.extrude(o, 0, 9, { ...wall, skin: d ? "lit" : "wall", bay: 8, storey: 9, amount: 0.7, roof: false });
  p.extrude(o, 9, top - 6, { ...wall, skin: "fins", bay: d === 2 ? 5.6 : 6.4, storey: b.height / b.floors, lit: 0.38, roof: false });
  p.extrude(o, top - 6, top, { color: 0xe8e4da, skin: d ? "punched" : "wall", bay: 5.6, storey: 5, lit: 0.6, flood: [0x7fb4ff, 1], roof: d ? false : FLAT });
  if (d) { band(p, o, top, 2.4, 1.6, { color: 0xf0ece2, flood: [0x9cc6ff, 1], roof: FLAT }); band(p, o, top - 6.6, 1.2, 0.8, { color: 0xf0ece2 }); }
  if (d === 2) ribs(p, o, 9, top - 6, 11.2, { ...wall, w: 2.6, out: 1.5, skin: "wash", lamp: 0xb4ccff, param: 0, amount: 0.8 });
  if (b.height > 80) for (const g of gables) { const at = wallTo(o, g, 60); const wide = Math.min(w, at.l * 0.85); pediment(p, d, at, wide, top + (d ? 2.4 : 0), wide * 0.2, { color: 0xeeeae0, flood: [0x8ec0ff, 1], deep: 12 }); if (d) sign(p, d, at, top - 3, 3.6, "CAESARS PALACE", { lamp: 0xffb03a, color: 0xd9a93f, fit: wide / at.l }); }
  if (b.height > 80) beacons(p, o, b.height, d ? 2 : 1);
  return o;
}

/** Paris: tall windows, balustrades, and a steep slate roof with dormers over every arm. */
function parisian(p, b, d, { eaves = b.height - 14, name = false } = {}) {
  const o = plan(b, d); const cream = { color: 0xe0cca6, flood: [0xffdca8, 0.5] };
  p.extrude(o, 0, eaves, { ...cream, skin: "punched", bay: 4.4, storey: (b.height / b.floors) * (d === 2 ? 1 : 1.3), lit: 0.35, roof: false });
  if (d) { band(p, o, eaves - 1, 2, 1.1, { color: 0xeee0c2, flood: [0xffe2b0, 0.9], roof: 0xeee0c2 }); band(p, o, eaves * 0.72, 1.2, 0.7, { color: 0xeee0c2, flood: [0xffe2b0, 0.7] }); band(p, o, 12, 1.4, 0.8, { color: 0xeee0c2, flood: [0xffe2b0, 0.7] }); }
  hip(p, o, eaves + (d ? 1 : 0), b.height - eaves, 4.6, { color: SLATE, skin: d ? "punched" : "wall", bay: 6.5, storey: 5.5, lit: 0.3, flood: [0xa9c8ff, 1] });
  if (d === 2) o.forEach((_, i) => { const w = wallOf(o, i); if (w.l < 20) return; const n = Math.floor(w.l / 13); for (let k = 0; k < n; k += 1) { const q = onWall(w, ((k + 0.5) / n - 0.5) * w.l, -1.5); p.block(3, 4.4, 3, { at: [q.x, eaves + 1, -q.y], turn: w.face, color: 0xe8dabc, roof: SLATE }); } });
  if (name) {
    p.extrude(rectOutline(26, 26, 0, 0, 45), eaves, b.height - 4, { ...cream, skin: "punched", bay: 5, storey: 6, lit: 0.6, roof: false }); hip(p, rectOutline(28, 28, 0, 0, 45), b.height - 4, 11, 8.5, { color: SLATE, flood: [0xa9c8ff, 1] });
    if (d) { p.bar([0, b.height + 7, 0], [0, b.height + 13, 0], 0.8, { color: 0xd0b050 }, 0.2); for (const f of [225, 315]) sign(p, d, { ...onWall({ x: 0, y: 0, face: f }, 0, 13.6), l: 26 }, b.height - 9, 5.4, "PARIS", { lamp: 0xffd45c, color: 0xe8d27a }); }
  }
  beacons(p, o, b.height, d ? 2 : 1);
}

/** Sand-coloured walls, an arcade of light under the roof and a hipped roof of red tile, as at the Venetian. */
function venetian(p, b, d, { color = 0xdcc6a0, flood = [0xeef2ff, 0.6], signs = [], roof = TILE, loggia = 0xffe2b4, name = "VENETIAN", step = 0 } = {}) {
  const o = plan(b, d); const top = b.height - (b.height > 120 ? 8 : 6); const wall = { color, flood };
  p.extrude(o, 0, top - 9, { ...wall, skin: "punched", bay: 4.6, storey: (b.height / b.floors) * (d === 2 ? 1 : 1.25), lit: 0.35, roof: false });
  p.extrude(o, top - 9, top, { ...wall, skin: d ? "fins" : "wall", bay: 5, storey: 9, lit: 0.85, lamp: loggia, roof: false });
  if (d) { band(p, o, top, 1.8, 1.4, { color: 0xeee0c4, flood: [flood[0], 1], roof: 0xeee0c4 }); band(p, o, top - 10, 1.4, 0.8, { color: 0xeee0c4, flood: [flood[0], 1] }); }
  if (step) { const inner = growOutline(o, -step); p.extrude(inner, top, b.height - 3, { ...wall, flood: [flood[0], 1], skin: "fins", bay: 5, storey: 8, lit: 0.8, lamp: loggia, roof: false }); hip(p, growOutline(o, -step + 1), b.height - 3, 5, 4, { color: roof }); }
  else hip(p, growOutline(o, d ? 1.2 : 0.4), top + (d ? 1.8 : 0), b.height - top, 8, { color: roof });
  if (d === 2) ribs(p, o, 6, top - 10, 13.8, { ...wall, w: 1.6, out: 0.7 });
  for (const f of signs) sign(p, d, wallTo(o, f, 40), top - 14, b.height > 120 ? 6 : 4.4, name, { lamp: 0xffffff, color: 0xffffff, amount: 2 });
  if (b.height > 80) beacons(p, o, b.height, d ? 2 : 1);
  return o;
}

/** Pale condominium slabs with stepped, softly lit tops. */
const condo = ({ color = 0xdcc8a4, skin = "ribbon", glow = 0xffdca0, steps = 2 } = {}) => (p, b, d) => {
  const o = b.outline.length === 8 ? rectOutline(64, 26, 0, 0, b.x > 1650 === b.y > 5100 ? 45 : 135) : plan(b, d); const low = b.height - steps * 7;
  p.extrude(o, 0, low, { color, skin, bay: 5.5, storey: b.height / b.floors, lit: 0.45 });
  for (let i = 1; i <= steps; i += 1) p.extrude(growOutline(o, -4 * i), low, low + i * 7, { color: 0xe8d8b8, flood: [glow, 0.9], skin: d ? "punched" : "wall", bay: 5, storey: 3.5, lit: 0.5 });
  if (d === 2) ribs(p, o, 0, low + 2, 12, { color: 0xe8dabc, w: 2, out: 1.2 });
  beacons(p, growOutline(o, -4 * steps), b.height, d ? 2 : 1);
};

const BRONZE = { color: 0x7c553a, flood: [0xffb878, 0.3], skin: "glass", bay: 4.6, storey: 4.1, lit: 0.3 };
/** Wynn and Encore: a curved sheet of bronze glass with a cream line at every floor, the top sinking toward one end. */
function bronzeCurve(p, b, d, spine, thick, top) {
  const wall = new CurvedWall(curveThrough(spine, [1, 2, 3][d]), thick, top); wall.build(p, BRONZE, { roof: 0x6b5040 });
  const cream = { color: 0xdcc8a8, flood: [0xffd9a0, 0.45] }; const st = BRONZE.storey;
  if (d === 2) for (const side of ["left", "right"]) for (let y = st * 2; y < b.height - 6; y += st * 2) wall.strip(p, side, (q) => Math.min(y, q.h - 1), (q) => Math.min(y + 1.1, q.h - 0.5), cream, { out: 0.25 });
  else if (d) for (const side of ["left", "right"]) for (let y = st * 5; y < b.height - 10; y += st * 5) wall.strip(p, side, (q) => Math.min(y, q.h - 1), (q) => Math.min(y + 2, q.h - 0.5), cream, { out: 0.25 });
  wall.belt(p, d ? 3.4 : 5, d ? 3.6 : 5, { ...cream, flood: [0xffd9a0, 0.9] }, 0.5); wall.beacons(p);
  return wall;
}

/** The Eiffel Tower at half size: face by face, two curved legs braced with crosses that meet above the second platform. */
function eiffel(p, b, d) {
  const profile = PROFILES.eiffel.filter(([h]) => ![31, 62, 145].includes(h)).map(([h, w]) => [h, h < 100 ? w * 0.94 : w]);
  const half = (y) => { let i = 1; while (i < profile.length - 1 && profile[i][0] < y) i += 1; const [a, c] = [profile[i - 1], profile[i]]; return a[1] + ((c[1] - a[1]) * (y - a[0])) / (c[0] - a[0]); };
  const leg = (y) => Math.max(2.2, 12.5 - y * 0.135); const iron = { color: 0x6b5138, skin: "iron", lamp: 0xffae3c, amount: d ? 1.15 : 0.85, at_: 0.08 }; const dim = { ...iron, amount: iron.amount * 0.6 };
  const fat = [2.1, 1.35, 1][d]; const low = d === 2 ? [0, 7, 14, 21, 28, 33, 39, 45, 51, 57] : d ? [0, 9, 19, 28, 38, 48, 57] : [0, 28, 57]; const high = d === 2 ? [57, 63, 69, 76, 84, 92, 101, 110, 120, 130, 141] : d ? [57, 68, 80, 95, 116, 141] : [57, 90, 141];
  let id = 0;
  // A flat bar in the plane of a face: u to the side, y up; the face leans with the profile and lies `back` metres behind it.
  const strut = (u0, y0, u1, y1, t, o, back = 0) => {
    const l = Math.hypot(u1 - u0, y1 - y0); const sx = (-(y1 - y0) / l) * t / 2; const sy = ((u1 - u0) / l) * t / 2; const z = (y) => half(y) - back; id += 1; const v = id % 97;
    p.quad([[u0 - sx, y0 - sy, z(y0)], [u0 + sx, y0 + sy, z(y0)], [u1 + sx, y1 + sy, z(y1)], [u1 - sx, y1 - sy, z(y1)]], o, [[v * 7, v], [v * 7, v], [v * 7 + l, v], [v * 7 + l, v]]);
  };
  for (let side = 0; side < 4; side += 1) p.group({ rot: [0, side * Math.PI / 2, 0] }, () => {
    for (const s of [-1, 1]) for (let i = 1; i < low.length; i += 1) {
      const [a, c] = [low[i - 1], low[i]]; const [oa, oc] = [half(a) * s, half(c) * s]; const [ia, ic] = [(half(a) - leg(a)) * s, (half(c) - leg(c)) * s];
      strut(oa, a, oc, c, 1.9 * fat, iron); strut(ia, a, ic, c, 1.4 * fat, iron);
      if (d) { strut(oa, a, ic, c, 0.8 * fat, dim); strut(ia, a, oc, c, 0.8 * fat, dim); if (d === 2) strut(oc, c, ic, c, 0.7, dim); }
      if (d === 2) { strut(oa, a, oc, c, 1.4, dim, leg(a)); strut(ia, a, ic, c, 1.2, dim, leg(a)); strut(oa, a, ic, c, 0.7, dim, leg(a)); }
    }
    for (let i = 1; i < high.length; i += 1) {
      const [a, c] = [high[i - 1], high[i]]; const [ha, hc] = [half(a), half(c)];
      for (const s of [-1, 1]) { strut(ha * s, a, hc * s, c, Math.max(1.2, 1.7 - c * 0.004) * fat, iron); if (d) strut(ha * s, a, -hc * s, c, 0.7 * fat, dim); }
      if (d === 2) strut(-hc, c, hc, c, 0.6, dim);
    }
    // The arch between the feet.
    if (d) { const n = d === 2 ? 12 : 6; const r = half(0) - leg(0) - 0.5; const pt = (i) => { const a = (i / n) * Math.PI; return [Math.cos(a) * r, 5 + Math.sin(a) * 19]; }; for (let i = 0; i < n; i += 1) strut(...pt(i), ...pt(i + 1), 1.5 * fat, iron, 0.4); }
  });
  const deck = { color: 0x7d6148, skin: "lit", lamp: 0xffc46a, amount: 0.9, bay: 3, storey: 3, roof: 0x5a4636, at_: 0.08 }; const sq = (w) => rectOutline(w * 2, w * 2);
  p.extrude(sq(half(29) + 2.4), 28, 32.5, deck); p.extrude(sq(half(58) + 1.8), 57, 60.5, deck);
  p.extrude(sq(4.6), 140, 144, deck); if (d) { p.extrude(sq(3), 144, 148, { ...deck, color: 0x6b5138 }); p.cone(2.6, 4, { at: [0, 148, 0], seg: 6, ...iron }); }
  p.bar([0, 144, 0], [0, 165, 0], 1.3, iron, 0.4); p.beacon([0, 166, 0]);
}

/** The front of the guitar's body, as [half width, height]: the wide lower bout, the waist, the upper bout and its round shoulders. The neck stands on top. */
const BODY = [[40, 0], [45.5, 9], [48, 25], [46.6, 42], [41, 58], [34, 72], [30.6, 84], [32, 97], [36.6, 111], [39.4, 125], [38.4, 138], [33, 149], [24, 157], [13, 162], [6.5, 165]];
/** The Hard Rock guitar in December 2026: the blue body finished, the neck above it a steel frame, cranes beside it. */
function guitar(p, b, d) {
  let side = BODY;
  if (d === 2) side = curveThrough(side, 2); else if (!d) side = side.filter((_, i) => i % 2 === 0 || i === side.length - 1);
  // The body is a lens: flat in the middle, the shoulders turned back.
  const ring = (w) => (d ? [[-w, -4], [-w * 0.6, -11.5], [w * 0.6, -11.5], [w, -4], [w, 4], [w * 0.6, 11.5], [-w * 0.6, 11.5], [-w, 4]] : [[-w, -11], [w, -11], [w, 11], [-w, 11]]);
  const blue = { color: 0x3f7cc0, skin: "glass", bay: 4, storey: 4, lit: 0.09, lamp: 0xeaf2ff };
  for (let i = 1; i < side.length; i += 1) {
    const [w0, y0] = side[i - 1]; const [w1, y1] = side[i]; const [a, c] = [ring(w0), ring(w1)]; const n = a.length;
    for (let j = 0; j < n; j += 1) {
      const m = (j + 1) % n; const s = j < n / 2 ? 1 : -1; const cell = (q, y) => [(q[0] * s + (Math.abs(a[j][0] - a[m][0]) < 1 ? q[1] : 0)) / 4 + 60, y / 4];
      p.quad([[a[j][0], y0, -a[j][1]], [a[m][0], y0, -a[m][1]], [c[m][0], y1, -c[m][1]], [c[j][0], y1, -c[j][1]]], blue, [cell(a[j], y0), cell(a[m], y0), cell(c[m], y1), cell(c[j], y1)]);
    }
  }
  // A pale rim round the edge, and six strings of paler glass up the middle.
  if (d) { for (const s of [-1, 1]) for (let i = 1; i < side.length; i += 1) p.bar([s * side[i - 1][0], side[i - 1][1], 0], [s * side[i][0], side[i][1], 0], 1.6, { color: 0xb8d4ea }); }
  const pale = { color: 0xa6d2f0, skin: "glass", bay: 9, storey: 4, lit: 0 };
  for (const s of [-1, 1]) for (const x of d ? [-12.5, -7.5, -2.5, 2.5, 7.5, 12.5] : [0]) { const w = d ? 1 : 9; p.quad([[(x - w) * s, 5, 11.9 * s], [(x + w) * s, 5, 11.9 * s], [(x + w) * s, 156, 11.9 * s], [(x - w) * s, 156, 11.9 * s]], pale); }
  const steel = { color: 0x8a6a54 };
  if (d) {
    for (const x of [-6, 6]) for (const z of [-5, 5]) p.bar([x, 158, z], [x, z > 0 ? 182 : 178, z], 1.2, steel);
    for (const y of [168, 174, 180]) { p.bar([-6, y, 5], [6, y, 5], 0.8, steel); if (d === 2) { p.bar([-6, y - 2, -5], [6, y - 2, -5], 0.8, steel); for (const x of [-6, 6]) p.bar([x, y - 2, -5], [x, y, 5], 0.8, steel); p.bar([-6, y - 6, 5], [6, y, 5], 0.5, steel); } }
  } else p.bar([0, 160, 0], [0, 181, 0], 9, steel);
  const lamp = { size: 5, color: 0xf2f6ff, alpha: 0.6, at_: 0.2 };
  for (const [x, y] of d ? [[-20, 24], [14, 40], [-8, 71], [22, 97], [-15, 121], [3, 143], [0, 166], [4, 176]] : [[8, 40], [0, 170]]) p.light([x, y, 13], lamp);
  crane(p, d, 62, 22, 196, 250); if (d) crane(p, d, -58, 26, 150, 60, 44);
  p.beacon([0, 184, 0]); if (d) p.mirror((s) => p.beacon([s * 34, 140, 0]));
}

/** The big wheel: a rim of light 158 m across, 28 cabins outside it, cables, and four legs that lean in. It turns once in half an hour, so here it stands. */
function wheel(p, b, d) {
  const r = b.r; const hub = b.height - r; const n = [20, 36, 72][d]; const white = { color: 0xe8ebee }; const at = (a, q, z = 0) => [Math.sin(a) * q, hub + Math.cos(a) * q, z];
  p.group({ rot: [0, Math.PI / 2 - (b.face - 90) * DEG, 0] }, () => {
    const led = { color: 0xe4e8ec, skin: "chase", lamp: 0xff3fae, param: 1, amount: d ? 1.6 : 1.2, at_: 0.06 }; const t = [2.6, 1.7, 1.3][d]; const rim = r - 2.5; const coat = p._coat(led);
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2; const c = ((i + 1) / n) * Math.PI * 2; const uv = [[i / n, 0], [(i + 1) / n, 0], [(i + 1) / n, 0], [i / n, 0]];
      for (const s of [-1, 1]) { const face = [at(a, rim - t, s * t), at(c, rim - t, s * t), at(c, rim + t, s * t), at(a, rim + t, s * t)]; p.quad(s > 0 ? face : face.reverse(), led, uv, coat); }
      p.quad([at(a, rim + t, t), at(c, rim + t, t), at(c, rim + t, -t), at(a, rim + t, -t)], led, uv, coat); p.quad([at(a, rim - t, -t), at(c, rim - t, -t), at(c, rim - t, t), at(a, rim - t, t)], led, uv, coat);
    }
    if (d) for (let i = 0; i < 28; i += 1) {
      const a = ((i + 0.5) / 28) * Math.PI * 2; const cabin = { color: 0x7e93a4, skin: "lit", lamp: 0xeaf4ff, amount: 0.55, at_: 0.1 };
      if (d === 2) p.sphere(3.4, { at: at(a, r + 2), seg: 9, ...cabin }); else p.bar(at(a, r - 0.8), at(a, r + 4.8), 5.2, cabin);
      if (d === 2 || i % 4 === 0) for (const s of [-1, 1]) p.bar(at(a, 3, s * 4), at(a, rim), d === 2 ? 0.28 : 0.4, { color: 0xb4bcc4 });
    }
    p.group({ at: [0, hub, 0], rot: [Math.PI / 2, 0, 0] }, () => p.cyl(4.2, 16, { at: [0, -8, 0], seg: d ? 12 : 6, ...white }));
    for (const s of [-1, 1]) for (const x of [-1, 1]) p.bar([x * 34, 0, s * 21], [0, hub, s * 7], [3.6, 3.2, 3][d], white, 2.4);
    if (d) p.bar([0, 0, 44], [0, hub, 8], 3, white, 2.2);
  });
  p.beacon([0, b.height + 3, 0]);
}

/** Three concrete legs that close into one shaft, the round pod, and the mast with its rides. */
function strat(p, b, d) {
  const concrete = { color: 0xe6e2d8, skin: "wash", lamp: 0xeaeaff, param: 0.35, amount: 0.95, at_: 0.14 }; const seg = [8, 12, 28][d];
  const legs = [[0, 23], [14, 18.5], [30, 14], [50, 10], [70, 7.6], [84, 6.4]];
  if (d) for (let i = 0; i < 3; i += 1) p.group({ rot: [0, (i / 3) * Math.PI * 2 + 0.5, 0] }, () => {
    for (let j = 1; j < legs.length; j += 1) {
      const [y0, r0] = legs[j - 1]; const [y1, r1] = legs[j]; const w0 = 5.4 - y0 * 0.012; const w1 = 5.4 - y1 * 0.012; const q = (s, r, y) => [s, y, r]; const i0 = r0 - 9 + y0 * 0.05; const i1 = r1 - 9 + y1 * 0.05;
      p.quad([q(-w0, r0, y0), q(w0, r0, y0), q(w1, r1, y1), q(-w1, r1, y1)], concrete); p.quad([q(w0, r0, y0), q(w0, i0, y0), q(w1, i1, y1), q(w1, r1, y1)], concrete);
      p.quad([q(-w0, i0, y0), q(-w0, r0, y0), q(-w1, r1, y1), q(-w1, i1, y1)], concrete); p.quad([q(w0, i0, y0), q(-w0, i0, y0), q(-w1, i1, y1), q(w1, i1, y1)], concrete);
    }
  });
  p.lathe(d ? [[4.6, 0], [5, 40], [8.6, 74], [8, 110], [7.6, 170], [8, 228]] : [[20, 0], [11, 40], [8.4, 80], [7.6, 170], [8, 228]], { seg: d ? seg : 6, bay: 5, ...concrete });
  // The pod: a cup that opens to the wide ring of windows, then a stepped cone.
  const pod = { color: 0xd4d2ca, flood: [0xffd0f0, 0.8] }; const dark = { color: 0x48505c, skin: "ribbon", bay: 5, storey: 4.2, lit: 0.8, lamp: 0xffd8a8 };
  p.lathe([[8, 228], [10, 234], [17, 243]], { seg, ...pod }); p.lathe([[17, 243], [22.5, 250], [24.5, 256]], { seg, ...dark }); p.lathe([[24.5, 256], [24, 259], [20, 262]], { seg, ...pod }); p.lathe([[20, 262], [18.5, 270]], { seg, ...dark, color: 0x6a7078 });
  p.lathe([[18.5, 270], [17, 273], [12, 277], [7, 281], [5, 287]], { seg, ...pod });
  const ring = (r, y, h, lamp) => p.lathe([[r, y], [r, y + h]], { seg, uvCells: [1, 0], color: 0xc8c4bc, skin: "chase", lamp, param: 0.85, amount: d ? 1.6 : 1.3, at_: 0.06 });
  ring(24.9, 255.5, d ? 1.4 : 3, 0xff5ad0); if (d) { ring(20.6, 261, 1.2, 0xff5ad0); ring(17.4, 243, 1, 0xff5ad0); ring(12.6, 276, 1, 0xff8ae0); }
  // The mast: lattice below, a needle above, and the drop tower round it.
  p.bar([0, 284, 0], [0, 322, 0], d ? 3.6 : 4, { color: 0xd0ccc4, flood: [0xffffff, 0.8] }, 2.6); p.bar([0, 322, 0], [0, b.height, 0], 1.6, { color: 0xc04a3a }, 0.5);
  if (d === 2) for (let i = 0; i < 4; i += 1) { const a = (i * Math.PI) / 2; const [x, z] = [Math.cos(a) * 3.6, Math.sin(a) * 3.6]; p.bar([x, 282, z], [x, 328, z], 0.7, { color: 0xe6e2da }); for (let y = 286; y < 326; y += 8) p.bar([x, y, z], [-z, y + 8, x], 0.35, { color: 0xe6e2da }); }
  p.beacon([0, b.height + 1, 0], { size: 6, px: 3, alpha: 1.6 }); if (d) p.beacon([0, 318, 0]);
  for (let i = 0; i < (d ? 4 : 0); i += 1) { const a = i * Math.PI / 2; p.beacon([Math.cos(a) * 25, 257, Math.sin(a) * 25]); }
}

/** Balloon, blue and gold, over a flared stem. */
function balloon(p, b, d) {
  const seg = [7, 12, 28][d]; const y = b.height - 13; const blue = { color: 0x2c55b8, flood: [0x8fb0ff, 1] }; const neon = { color: 0xe8c04a, skin: "sign", lamp: 0xffd25a, amount: 1.5, at_: 0.05 };
  p.lathe([[3.4, y - 16], [6.5, y - 12.5], [9.6, y - 7.5], [11, y - 1], [10.4, y + 4], [8, y + 8.4], [4.4, y + 11.2], [0.1, y + 12.2]], { seg, ...blue });
  p.lathe([[11.2, y - 2.2], [11.2, y + 1.2]], { seg, ...neon, amount: 0.75 });
  if (d) {
    const at = (r, h, a) => [Math.sin(a) * r, h, Math.cos(a) * r]; const n = d === 2 ? 12 : 6;
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2; const step = (Math.PI * 2) / n; p.path([at(4, y - 15, a), at(9.9, y - 7.5, a), at(11.4, y - 2, a)], 0.4, { ...neon, lamp: 0x6f9cff, color: 0x86a8f0 });
      p.path([at(10.7, y + 4, a), at(10.2, y + 5, a + step / 2), at(10.7, y + 4, a + step)], 0.45, neon); p.path([at(10.7, y + 4, a), at(8.2, y + 8.6, a), at(0.5, y + 12.6, a)], 0.35, { ...neon, lamp: i % 2 ? 0xff5a4a : 0xffd25a, color: i % 2 ? 0xb8332f : 0xe8c04a });
    }
    p.block(8.5, 6, 8.5, { at: [0, y - 23, 0], skin: "screen", param: 1, amount: 1, color: 0x2a2630 }); for (const s of [-1, 1]) for (const q of [-1, 1]) p.bar([s * 4, y - 17, q * 4], [s * 3.2, y - 13, q * 3.2], 0.4, { color: 0xe8c04a });
  }
  p.lathe([[9, 0], [4, 3], [2.4, y - 23]], { seg: d ? 10 : 5, color: 0x3a62b8, flood: [0x8fb0ff, 0.8] });
}

/** One pink feather after another, fanned out in neon. */
function plume(p, wall, y, s, along = 0) {
  const at = onWall(wall, along, 1);
  p.group({ at: [at.x, y, -at.y], turn: wall.face, scale: s }, () => {
    for (let i = 0; i < 6; i += 1) { const a = (-62 + i * 21) * DEG; const l = 0.8 + 0.24 * Math.sin(((i + 0.6) / 6) * Math.PI); const q = (k, b) => [Math.sin(a + b * k) * l * k, Math.cos(a + b * k) * l * k, 0]; p.path([q(0.12, 0), q(0.55, 0.1), q(1, 0.34)], 0.075, { skin: "sign", color: 0xff8ab8, lamp: i % 2 ? 0xff3f98 : 0xff86c0, amount: 1.7, at_: 0.05 }); }
  });
}

// ─── The buildings ─────────────────────────────────────────────────────────

export const LANDMARKS_NORTH = {
  // Planet Hollywood and the blocks behind it
  planet_hollywood(p, b, d) {
    const o = shaft(p, b, d, { color: 0xccbca2, skin: "punched", bay: 4.4, lit: 0.36, cap: 7, capColor: 0x5e4e6e, glow: 0xff3b6b, glowAt: 0.08 });
    if (d === 2) ribs(p, o, 0, 115, 17.6, { color: 0xddd0b8, w: 2, out: 0.9 });
    if (d) p.block(20, 8, 20, { at: [-14, 122, 0], color: 0x5e4e6e });
    sign(p, d, wallTo(o, 250, 30), 118.4, 6, "PLANET HOLLYWOOD", { lamp: 0xff3b6b, color: 0xe9e9f2 }); sign(p, d, wallTo(o, 290, 30), 118.4, 6, "PLANET HOLLYWOOD", { lamp: 0xff3b6b, color: 0xe9e9f2 });
  },
  planet_hollywood_s: plain({ color: 0xccbca2, cap: 4, capColor: 0x5e4e6e, bay: 4.4 }),
  planet_hollywood_n: plain({ color: 0xccbca2, cap: 4, capColor: 0x5e4e6e, bay: 4.4 }),
  miracle_mile(p, b, d) {
    podium(p, b, d, { color: 0xb8a488, glow: 0xff9ad0, amount: 1 }); const west = wallTo(plan(b, d), 270, 30);
    screen(p, west, 70, 15, 9, { along: 20 }); if (d) { screen(p, west, 26, 26, 9, { along: -46 }); p.block(12, 34, 7, { at: [-172, 0, 98], color: 0x3a3440, skin: "screen", param: 1 }); }
  },
  elara(p, b, d) {
    const n = [4, 10, 24][d]; const south = Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return [-73 + k * 142, -9 - 3 * Math.sin(k * Math.PI * 5)]; });
    const o = [...south, [69, 11], [-59, 11], [-73, 6]]; const glass = { color: 0x4d83a6, flood: [0x8fc0ff, 0.12], skin: "glass", bay: 4.8, storey: 3.5, lit: 0.4, lamp: 0xffe0b0 };
    p.extrude(o, 0, 177, { ...glass, roof: d ? false : FLAT }); if (d) p.extrude(o, 177, b.height, { ...glass, color: 0x9cc4dc, skin: "mirror", lit: 0.1 });
    if (d === 2) for (let y = 14; y < 176; y += 14) band(p, o, y, 0.7, 0.3, { color: 0xc4d4dc });
    p.crown(o, d ? b.height - 0.8 : b.height - 3, { h: d ? 1.2 : 3, lamp: 0x5aa0ff, amount: d ? 1.4 : 0.7 }); if (d) sign(p, d, { x: -44, y: -10, l: 40, face: 180 }, 172, 5, "ELARA", { lamp: 0xffffff, color: 0xffffff });
    beacons(p, o, b.height, d ? 2 : 1);
  },
  grand_chateau(p, b, d) {
    const o = plan(b, d); const wall = { color: 0xd8c5a4, bay: 4.2, storey: 3.35, lit: 0.36 };
    p.extrude(o, 0, 108, { ...wall, skin: "punched", roof: false }); p.extrude(o, 108, 118, { ...wall, skin: d ? "fins" : "wall", bay: 5, storey: 10, lit: 0.6, flood: [0xffdca0, 0.8], roof: false });
    if (d) band(p, o, 118, 1.6, 1.2, { color: 0xe8dabc, roof: 0xe8dabc }); hip(p, growOutline(o, d ? 1 : 0.2), d ? 119.6 : 118, 9, 9, { color: 0x6c8f86 }); if (d === 2) ribs(p, o, 0, 108, 12.6, { color: 0xe8dabc, w: 1.8, out: 0.8 });
    beacons(p, o, b.height, d ? 2 : 1);
  },
  o_7d8a4: plain({ color: 0xb4a994, skin: "ribbon", lit: 0.2 }),
  polo_towers: plain({ color: 0xd8c4a0 }),

  // Paris and its neighbours
  paris(p, b, d) { parisian(p, b, d, { name: true }); },
  versailles(p, b, d) { parisian(p, b, d, { eaves: 70 }); },
  eiffel, paris_balloon: balloon,
  paris_podium(p, b, d) {
    podium(p, b, d, { color: 0xd8c6a2, glow: 0xffd49a, flood: [0xffdca8, 0.6] }); if (!d) return;
    // The opera house front and the arch, small by the Boulevard.
    p.block(46, 12, 40, { at: [-132, 18, 26], color: 0xdccaa6, flood: [0xffdca8, 0.8] }); hip(p, rectOutline(46, 40, -132, -26), 30, 9, 12, { color: SLATE, flood: [0xa9c8ff, 0.8] });
    for (const x of [-1, 1]) p.block(8, 20, 14, { at: [-176, 0, 72 + x * 11], color: 0xe2d4b6, flood: [0xffdca8, 0.4] }); p.block(8, 9, 36, { at: [-176, 20, 72], color: 0xe2d4b6, flood: [0xffdca8, 0.4] });
  },
  horseshoe(p, b, d) {
    const o = shaft(p, b, d, { color: 0xd4ccbe, skin: "fins", bay: 4.6, lit: 0.36, cap: 6, capColor: 0xc4bcae });
    if (d) ribs(p, o, 0, 74, d === 2 ? 18 : 30, { color: 0x3a64ac, w: 3, out: 0.7, flood: [0x5a8aff, 0.9] });
    for (const f of [180, 270]) { const w = wallTo(o, f, 30); sign(p, d, w, 71, 5.4, "HORSESHOE", { lamp: 0xffc64a, color: 0xd9a93f }); }
    if (d) for (const f of [180, 270]) { const w = onWall(wallTo(o, f, 30), 0, 1.4); p.group({ at: [w.x, 58, -w.y], turn: w.face }, () => { const q = Array.from({ length: 9 }, (_, i) => { const a = (-150 + i * 37.5) * DEG; return [Math.sin(a) * 5, Math.cos(a) * 6, 0]; }); p.path(q, 1.5, { skin: "sign", color: 0xd9a93f, lamp: 0xffc64a, amount: 1.6, at_: 0.06 }); }); }
  },
  horseshoe_podium: hall({ color: 0xbdb2a0, glow: 0xffc46a, amount: 1 }),

  // Bellagio on its lake
  bellagio(p, b, d) {
    const o = plan(b, d); const wall = { color: 0xe6d3aa, flood: [0xffd8a0, 0.4] }; const top = 121;
    p.extrude(o, 0, top - 14, { ...wall, skin: "punched", bay: 5, storey: 6.4, lit: 0.36, roof: false }); p.extrude(o, top - 14, top, { ...wall, skin: d ? "fins" : "wall", bay: 5, storey: 14, lit: 0.6, flood: [0xffe2b4, 0.6], roof: d ? false : FLAT });
    if (d) { for (const [y, h, out] of [[top, 2.4, 1.6], [top - 15, 1.4, 1], [58, 1.2, 0.7], [14, 1.4, 0.9]]) band(p, o, y, h, out, { color: 0xf0e2c0, flood: [0xffe2b4, 0.9], roof: y === top ? 0xb0705a : false }); }
    if (d === 2) ribs(p, o, 14, top - 15, 15, { ...wall, color: 0xf0e2c0, w: 1.8, out: 0.8 });
    // Pavilions at the three ends and at the crossing, under low red roofs.
    for (const [x, y, w, h, turn] of [[42, 108, 27, 9, 25], [42, -108, 27, 9, 155], [-94, 0, 28, 9, 90], [12, 0, 38, 14, 90]]) { const q = rectOutline(w, w, x, y, turn); if (!d && h < 10) continue; p.extrude(q, d ? 0 : top - 8, top + h - 5, { ...wall, skin: "punched", bay: 5, storey: 6.4, lit: 0.36, roof: false }); hip(p, growOutline(q, 1.4), top + h - 5, 7, 10, { color: 0xb0705a, flood: [0xffd0a0, 0.6] }); }
    sign(p, d, { x: 34, y: 50, l: 60, face: 104 }, top + (d ? 7 : 2), 7.6, "BELLAGIO", { lamp: 0xffe9b8, color: 0xf3e2b0, amount: 2, out: 1 });
    beacons(p, o, top + 4, d ? 2 : 1);
    // The fountains, out on the lake: white jets that climb and fall in turn.
    if (d) for (let i = 0; i < (d === 2 ? 22 : 10); i += 1) { const n = d === 2 ? 22 : 10; const k = i / (n - 1) - 0.5; const x = 236 - Math.cos(k * 3) * 26 + 20; const z = 36 + k * 190; const h = 26 + 44 * Math.cos(k * 9) ** 2; p.beam([x, -8, z], [x, h, z], { w0: 0.7, w1: 1.7, color: 0xfff4dc, alpha: 0.36, at_: 0.12 }); for (let j = 0; j < d; j += 1) p.mover([x, -6, z], [x + (j ? 1.5 : -1), h * (1 - j * 0.12), z], { size: 2.6, px: 1, color: 0xfff4dc, alpha: 0.4, at_: 0.12, period: 2.2 + (i % 5) * 0.3, phase: i * 0.13 + j * 0.45 }); }
  },
  bellagio_cupola(p, b, d) {
    const lit = [0xfff0c8, 1]; const y = b.base; const seg = [8, 14, 24][d];
    if (d) { p.extrude(roundOutline(9.4, seg), y - 9, y + 1, { color: 0xeadab4, skin: "fins", bay: 4, storey: 9, lit: 0.9, lamp: 0xffe2a8, flood: lit }); p.extrude(roundOutline(10.4, seg), y + 1, y + 2.2, { color: 0xf4e8ca, flood: lit }); } else p.extrude(rectOutline(17, 17), y - 9, y + 2, { color: 0xeadab4, flood: lit });
    p.lathe([[9, y + 2], [8.5, y + 5.6], [6.4, y + 9.4], [3.2, y + 11.8], [2.2, y + 12.2]], { seg, color: 0x6fa08f, flood: [0xeaffe0, 1] });
    if (d) { p.extrude(roundOutline(2.2, 8), y + 12, y + 15.4, { color: 0xf0e2c0, skin: "lit", lamp: 0xffe2a8, bay: 2, storey: 3 }); p.cone(2.4, 2.6, { at: [0, y + 15.4, 0], seg: 8, color: 0x6fa08f }); }
    p.bar([0, y + 12, 0], [0, b.height, 0], 0.7, { color: 0xe0c060 }, 0.2); p.light([0, y + 8, 0], { size: 22, color: 0xfff0c8, alpha: 0.16, at_: 0.12 });
  },
  bellagio_spa(p, b, d) {
    const o = plan(b, d); const wall = { color: 0xe6d3aa, flood: [0xffdcaa, 0.7] };
    p.extrude(o, 0, 94, { ...wall, skin: "punched", bay: 5, storey: 6.4, lit: 0.36, roof: false }); p.extrude(o, 94, 104, { ...wall, skin: d ? "fins" : "wall", bay: 5, storey: 10, lit: 0.6, roof: false });
    if (d) band(p, o, 104, 1.8, 1.3, { color: 0xf0e2c0, flood: [0xffe2b4, 1], roof: 0xf0e2c0 }); hip(p, growOutline(o, 1), d ? 105.8 : 104, 7, 9, { color: 0xb0705a }); if (d === 2) ribs(p, o, 0, 94, 15, { ...wall, color: 0xf0e2c0, w: 1.8, out: 0.8 }); beacons(p, o, b.height, 1);
  },
  bellagio_podium: hall({ color: 0xdcc8a0, glow: 0xffdca0, flood: [0xffdcaa, 0.6] }),

  // Caesars Palace
  caesars_augustus(p, b, d) {
    roman(p, b, d, { gables: [180, 0], w: 48 });
    // The tall sign at the corner of Flamingo Road.
    p.block(22, 64, 6, { at: [183, 0, 76], color: 0xe2dccc, turn: 135 }); for (const f of [135, 315]) screen(p, { x: 183, y: -76, face: f }, 20, 40, 16, { out: 3.5 }); if (d) p.group({ at: [183, 64, 76], turn: 135 }, () => { p.tri([-12, 0, 3.2], [12, 0, 3.2], [0, 6, 3.2], { color: 0xf0ead8 }); p.tri([12, 0, -3.2], [-12, 0, -3.2], [0, 6, -3.2], { color: 0xf0ead8 }); });
  },
  caesars_octavius(p, b, d) { roman(p, b, d, { gables: [180], w: 40 }); },
  caesars_palace(p, b, d) { roman(p, b, d, { gables: [180, 0, 90], w: 50 }); },
  caesars_forum_tower(p, b, d) { roman(p, b, d); }, caesars_julius(p, b, d) { roman(p, b, d); }, caesars_julius_2(p, b, d) { roman(p, b, d); },
  nobu: plain({ color: 0x6d6258, skin: "ribbon", lamps: 0 }),
  caesars_podium(p, b, d) { podium(p, b, d, { color: 0xe2dcce, flood: [0xcfe0ff, 0.6] }); if (d) { p.cyl(20, 10, { at: [60, 18, 40], rTop: 20, seg: 16, color: 0xe8e2d4, skin: "fins", bay: 4, storey: 9, flood: [0xcfe0ff, 0.9] }); p.lathe([[21, 28], [17, 34], [8, 38], [0.1, 39]], { at: [60, 0, 40], seg: 16, color: 0x8fb0a4, flood: [0xcfe0ff, 0.8] }); } },
  forum_shops: hall({ color: 0xe0d4bc, glow: 0xffd4a0, flood: [0xffe2b4, 0.5] }),

  // The east side: Flamingo, the wheel, the LINQ, Harrah's
  flamingo_1(p, b, d) {
    const o = shaft(p, b, d, { color: 0x8c6a70, skin: "ribbon", bay: 6, lit: 0.36, cap: 5, capColor: 0xb08a90 }); if (d === 2) ribs(p, o, 0, 78, 24, { color: 0xa88088, w: 2.4, out: 0.8 });
    const pink = { lamp: 0xff4fa0, color: 0xff7fb8 }; const south = wallTo(o, 180, 25); sign(p, d, south, 70, 8.4, "FLAMINGO", { ...pink, along: 6, fit: 0.6 }); if (d) { plume(p, south, 50, 22, -52); plume(p, wallTo(o, 0, 25), 50, 20); } p.crown(o, b.height - 1.4, { h: 1.6, lamp: 0xff4fa0, amount: 1.2 });
  },
  flamingo_2(p, b, d) {
    const o = shaft(p, b, d, { color: 0x8c6a70, skin: "ribbon", bay: 6, lit: 0.36, cap: 5, capColor: 0xb08a90 });
    const pink = { lamp: 0xff4fa0, color: 0xff7fb8 }; sign(p, d, wallTo(o, 270, 40), 72, 6, "FLAMINGO", pink); if (d) plume(p, wallTo(o, 180, 40), 48, 20); p.crown(o, b.height - 1.4, { h: 1.6, lamp: 0xff4fa0, amount: 1.2 });
  },
  flamingo_hgv: plain({ color: 0xe0d8cc }),
  high_roller: wheel,
  linq(p, b, d) { const o = shaft(p, b, d, { color: 0xdedcd6, skin: "ribbon", bay: 6, lit: 0.36, cap: 4, capColor: 0x8f9296, lamps: 0 }); sign(p, d, wallTo(o, 180, 40), 58, 6, "LINQ", { lamp: 0xff5a3c, color: 0xffffff }); sign(p, d, wallTo(o, 270, 40), 58, 6, "LINQ", { lamp: 0xff5a3c, color: 0xffffff }); },
  harrahs_1(p, b, d) {
    const o = shaft(p, b, d, { color: 0xd2be9e, skin: "punched", bay: 4.2, lit: 0.36, cap: 9, capColor: 0xe2d2b2, flood: [0x9a5cff, 0.9], glow: 0x9a5cff }); if (d) ribs(p, o, 0, 100, d === 2 ? 16 : 26, { color: 0xe2d2b2, w: 2.2, out: 0.9, skin: "wash", lamp: 0x9a5cff, amount: 1.7 });
    sign(p, d, wallTo(o, 270, 60), 103.5, 5.6, "HARRAHS", { lamp: 0xffe08a, color: 0xf2e6c0 }); sign(p, d, wallTo(o, 180, 60), 103.5, 5, "HARRAHS", { lamp: 0xffe08a, color: 0xf2e6c0 });
  },
  harrahs_2: plain({ color: 0xd2be9e, flood: [0x9a5cff, 0.7] }),

  // The guitar and what is left of the Mirage
  guitar,
  hard_rock_tower(p, b, d) {
    // Every wall has been stripped to a different height; new blue glass follows from below, the old white and gold is still above.
    const o = plan(b, d); const cuts = d ? [0, 22, 40, 58, 76, 90, b.height] : [0, 45, b.height];
    for (let k = 1; k < cuts.length; k += 1) p.extrude(o, cuts[k - 1], cuts[k], { color: 0xe6dfd0, skin: "ribbon", storey: 3.4, bay: 5, lit: 0.04, lamp: 0xeef4ff, roof: k === cuts.length - 1 ? FLAT : false, wall: (i) => { const done = 18 + hash2(i, 4, 11) * 80; return cuts[k] < done ? { color: 0x4f88c4, skin: "glass", storey: 4 } : cuts[k - 1] < done + 9 && k < cuts.length - 1 ? { color: 0x6a645c, skin: "ribbon", lit: 0.12 } : k % 2 ? { color: 0xd8a548, skin: "glass", lit: 0.03 } : null; } });
    if (d) { band(p, o, b.height - 3, 3, 0.6, { color: 0xeae4d8, roof: FLAT }); for (const [x, y, z] of [[-60, 47, 13], [30, 62, 40], [-30, 34, 16], [55, 81, 70]]) p.light([x, y, z], { size: 5, color: 0xf2f6ff, alpha: 0.5, at_: 0.22 }); }
    crane(p, d, -20, -30, 132, 200, 50); beacons(p, o, b.height, d ? 2 : 1);
  },
  hard_rock_podium(p, b, d) { p.extrude(plan(b, d), 0, b.height, { color: 0xa8a296, skin: "ribbon", bay: 9, storey: 5, lit: 0.12, lamp: 0xf2f6ff, roof: 0xb4aea2 }); if (d) { crane(p, d, 150, -60, 72, 300, 46); crane(p, d, -120, 70, 66, 80, 46); for (const [x, z] of [[90, 60], [-60, 90], [190, 20], [-150, -40]]) p.light([x, 19, z], { size: 8, color: 0xf2f6ff, alpha: 0.6, at_: 0.2 }); } },

  // Venice
  venetian(p, b, d) { venetian(p, b, d, { signs: [180, 270, 45] }); },
  venezia(p, b, d) { venetian(p, b, d, { signs: d ? [180] : [], name: "VENEZIA" }); },
  palazzo(p, b, d) { venetian(p, b, d, { color: 0xdac498, flood: [0xffc46b, 0.85], loggia: 0xffcf86, signs: [150, 270, 330], roof: 0xb4a27c, step: 6, name: "PALAZZO" }); },
  campanile(p, b, d) {
    const w = 13; const brick = { color: 0xb8704c, flood: [0xffd8a0, 0.9] }; const white = { color: 0xf0e8d6, flood: [0xffe6b8, 1] };
    p.extrude(rectOutline(w, w), 0, 60, { ...brick, skin: d ? "fins" : "wall", bay: 3.2, storey: 12, lit: 0 }); p.extrude(rectOutline(w + 1.6, w + 1.6), 60, 62, white); p.extrude(rectOutline(w + 0.4, w + 0.4), 62, 71, { ...white, skin: "fins", bay: 3.3, storey: 9, lit: 1, lamp: 0xffe2a8 }); p.extrude(rectOutline(w + 2, w + 2), 71, 73, white);
    p.extrude(rectOutline(w - 1, w - 1), 73, 79, brick); p.pyramid(rectOutline(w + 0.6, w + 0.6), 79, 93, { color: 0x4f9478, flood: [0xe0ffe0, 0.8] }); p.bar([0, 92, 0], [0, b.height, 0], 1.2, { color: 0xf0c850, flood: [0xffe090, 1] }, 0.4);
  },
  venetian_podium(p, b, d) { podium(p, b, d, { color: 0xdcc8a4, flood: [0xffe2b4, 0.7], skin: d ? "fins" : "ribbon", bay: 5, storey: 9, lit: 0.6 }); },
  venetian_expo: hall({ color: 0xc8b490, amount: 0.4 }),
  sphere(p, b, d) {
    const y = b.height - b.r; const to = Math.acos(-y / b.r); p.sphere(b.r, { at: [0, y, 0], seg: [16, 26, 64][d], to, cells: [1, 1], skin: "orb", color: 0x4a4d55, amount: 0.8 });
    p.light([0, y, 0], { size: b.r * 3.4, color: 0x7f8cff, alpha: 0.05, at_: 0.2, px: 0 }); if (d) p.extrude(roundOutline(66, 28), 0, 5, { color: 0x3a3c44, skin: "lit", lamp: 0xaac4ff, amount: 0.8, roof: false });
  },

  // North of there
  treasure_island(p, b, d) {
    const o = shaft(p, b, d, { color: 0xd49c7c, skin: "punched", bay: 4.2, lit: 0.36, cap: 0, flood: [0xffcf9a, 0.2], roof: 0xb08468 }); const cream = { color: 0xead9c2, flood: [0xffcf9a, 1] };
    if (d) { band(p, o, 99, 1.4, 0.8, cream); band(p, o, b.height - 2, 3.4, 1.2, { ...cream, roof: 0xb08468 }); band(p, o, 30, 1.2, 0.6, cream); if (d === 2) ribs(p, o, 0, 99, 16.8, { color: 0xe4b498, w: 2, out: 0.8 }); } else p.crown(o, b.height - 10, { h: 9, ...cream, skin: "wall" });
    for (const f of [180, 270, 135]) sign(p, d, wallTo(o, f, 35), 105, 7, "TI", { lamp: 0xff8a3c, color: 0xffffff });
  },
  fashion_show(p, b, d) {
    podium(p, b, d, { color: 0xd6d6d2, glow: 0xdfe8ff }); if (!d) return;
    // The Cloud: a silver ellipse over the pavement, on legs.
    const c = roundOutline(73, 28, 250, -70, 24); p.extrude(c, 37, 40, { color: 0xc4cad0, roof: 0xd4d8dc, skin: "screen", param: 0, lamp: 0xbfd0ff, amount: 0.7 }); p.slab(c, 36.9, { color: 0xaab0b8, skin: "screen", param: 0, lamp: 0xbfd0ff, amount: 0.5 }); for (const x of [-40, 0, 40]) p.bar([250 + x, 0, 70], [250 + x, 37, 70], 2.4, { color: 0xc8ccd0 });
  },
  trump(p, b, d) {
    const o = shaft(p, b, d, { color: 0xc48e30, flood: [0xffc060, 0.22], skin: "glass", bay: 3.4, storey: 3.05, lit: 0.18, cap: 0, roof: 0x9a7a40, plant: false, smooth: 0.8 }); if (d) { band(p, o, b.height - 1.6, 1.8, 0.4, { color: 0xf0cc70 }); if (d === 2) for (const y of [24, 60, 96, 132, 168]) band(p, o, y, 0.8, 0.25, { color: 0xc89236 }); }
    for (const f of [180, 0]) sign(p, d, { ...wallTo(o, f, 40), l: 60 }, b.height - 10, 7, "TRUMP", { lamp: 0xfff6dc, color: 0xf7e7b0, amount: 2 });
  },
  trump_podium: hall({ color: 0xcaa866 }),
  wynn(p, b, d) {
    const wall = bronzeCurve(p, b, d, [[0, -113], [11, -68], [13, -24], [8, 14], [-3, 48], [-18, 80], [-36, 107]], 22, (k) => b.height - 30 * Math.max(0, 1 - k / 0.62) ** 1.6);
    const at = wall.spot("left", 0.8); if (!d) sign(p, d, at, at.h - 14, 9, "WYNN"); else flourish(p, at, at.h - 16, 13, 3);
  },
  encore(p, b, d) {
    const wall = bronzeCurve(p, b, d, [[-63, 60], [-38, 28], [-18, 7], [5, -11], [38, -31], [74, -43]], 24, (k) => b.height - 28 * Math.max(0, (k - 0.4) / 0.6) ** 1.6);
    const at = wall.spot("right", 0.28); if (!d) sign(p, d, at, at.h - 13, 8, "ENCORE"); else flourish(p, at, at.h - 15, 12, 5);
  },
  encore_podium: hall({ color: 0xa88462, glow: 0xffcf96 }),
  resorts_world(p, b, d) {
    const red = { color: d ? 0x7e2c2a : 0x82443c, flood: [0xff7858, 0.5], skin: "glass", bay: 4.6, storey: 3.5, lit: 0.3, lamp: 0xffcf9a }; const step = [1, 2, 6][d]; const top = b.height;
    const west = new CurvedWall(curveThrough([[-118, 21], [-78, 36], [-45, 41], [-12, 40], [5, 30]], step), 21, () => top); const east = new CurvedWall(curveThrough([[7, 26], [26, -8], [54, -45], [96, -72]], step), 21, () => top - 6);
    for (const wall of [west, east]) {
      wall.build(p, red, { roof: 0x6a4238 }); const gold = { color: 0xb4804a, flood: [0xffb070, 0.4], skin: "glass", bay: 4.6, storey: 3.5, lit: 0.3 };
      if (d) for (const side of ["left", "right"]) for (let y = 16, i = 0; y < wall.at[0].h - 8; y += d === 2 ? 11 : 26, i += 1) wall.strip(p, side, () => y, () => y + (d === 2 ? 1.8 : 3.4) + (i % 3) * 0.8, gold, { out: 0.35 });
      wall.belt(p, 4, 4.4, { color: 0xe0b878, flood: [0xffb070, 1] }); wall.beacons(p);
    }
    // The great screen looks north-east over the Boulevard; a smaller one stands on the eastern half.
    const led = { skin: "screen", color: 0x3a1418, lamp: 0xff2f2f, param: 2, amount: 1.2, at_: 0.05, bay: 3.2, storey: 3.2 };
    west.strip(p, "left", () => 92, () => 192, led, { k0: 0.48, k1: 1, out: 0.9 }); if (d) east.strip(p, "left", () => 120, () => 170, { ...led, param: 1 }, { k0: 0.6, k1: 1, out: 0.9 });
    sign(p, d, { ...west.spot("right", 0.5), l: 80 }, top - 11, 6, "RESORTS WORLD", { lamp: 0xffffff, color: 0xffffff }); sign(p, d, { ...east.spot("right", 0.75), l: 60 }, top - 17, 5, "RESORTS WORLD", { lamp: 0xffffff, color: 0xffffff });
  },
  resorts_world_podium(p, b, d) { podium(p, b, d, { color: 0xc8beb0, glow: 0xffb0a0 }); if (d) p.sphere(8, { at: [120, 18, 90], seg: 14, skin: "screen", param: 0, lamp: 0xff4a3a, cells: [14, 7] }); },
  circus_west(p, b, d) { circusSlab(p, b, d); for (const f of [115, 295]) sign(p, d, wallTo(plan(b, d), f, 40), b.height - 7, 7, "CIRCUS CIRCUS", { lamp: 0xff4a7f, color: 0xe23b6b }); },
  circus_skyrise: (p, b, d) => circusSlab(p, b, d), circus_casino_2: (p, b, d) => circusSlab(p, b, d),
  circus_casino_1(p, b, d) {
    circusSlab(p, b, d);
    // The big top beside the Boulevard, striped pink and white.
    const n = d ? 16 : 8; const o = roundOutline(34, n, 74, 4); const lamp = { flood: [0xffa0c0, 1] };
    for (let i = 0; i < n; i += 1) { const a = o[i]; const c = o[(i + 1) % n]; const colour = { color: i % 2 ? 0xe2558a : 0xf4e8e0, ...lamp }; p.quad([[a[0], 0, -a[1]], [c[0], 0, -c[1]], [c[0], 12, -c[1]], [a[0], 12, -a[1]]], colour); p.tri([a[0], 12, -a[1]], [c[0], 12, -c[1]], [74, 32, -4], colour); }
    if (d) p.string(o.map(([x, y]) => [x, 12.5, -y]), 28, { size: 2, px: 1, color: 0xffe0a0 });
  },
  adventuredome(p, b, d) {
    const o = plan(b, d); const glass = { color: 0xd96a98, skin: "lit", lamp: 0xff6fae, amount: 0.38, bay: 7, storey: 7, at_: 0.12 }; const rise = [[0, 0], [8, 1], [22, 10], [32, 26], [36.5, 42]];
    for (let i = 1; i < rise.length; i += 1) p.extrude(growOutline(o, -rise[i - 1][1]), rise[i - 1][0], rise[i][0], { ...glass, top: growOutline(o, -rise[i][1]), roof: i === rise.length - 1 ? 0xd97aa2 : false, color: i === 1 ? 0xe8d8d4 : glass.color });
    if (d === 2) for (const h of [8, 22, 32]) band(p, growOutline(o, -(rise.find(([y]) => y === h)[1])), h, 0.8, 0.5, { color: 0xf0e4e0 });
  },
  fontainebleau(p, b, d) {
    const wall = new CurvedWall(curveThrough([[-51, 57], [-47, 24], [-36, -4], [-15, -22], [8, -25], [28, -19], [56, 1], [84, 20]], [1, 2, 4][d]), 27, () => b.height - 4);
    wall.build(p, { color: d ? 0x1f4a74 : 0x34566f, flood: [0x7ab8ff, 0.35], skin: "glass", bay: 3.6, storey: 3.35, lit: 0.35, lamp: 0xffe6c0 }, { roof: 0x3a4a5c }); if (d) for (const side of ["left", "right"]) for (let y = 34; y < 214; y += d === 2 ? 6.7 : 36) wall.strip(p, side, () => y, () => y + (d === 2 ? 0.45 : 0.9), { color: 0xaec4d8 }, { out: 0.2 });
    wall.belt(p, 0.2, 4, { color: 0x2c5a8a, skin: "mirror", bay: 5, storey: 4, lit: 0.2 }, -0.8); wall.belt(p, d ? 1 : 3, d ? 1.3 : 3, { skin: "sign", color: 0xc0d4e4, lamp: 0x7fc4ff, amount: 1.6, at_: 0.08 });
    for (const [side, k] of [["right", 0.44], ["left", 0.82], ["right", 0.88]]) sign(p, d, { ...wall.spot(side, k), l: 44 }, b.height - 13, 6.5, "FONTAINEBLEAU", { lamp: 0xdff0ff, color: 0xffffff, fit: 1 }); wall.beacons(p);
  },
  fontainebleau_podium: hall({ color: 0x8fa8bc, glow: 0x9fd0ff, skin: "ribbon", bay: 8, storey: 6, lit: 0.6 }),

  // Behind the Strip and up to the Strat
  turnberry_1: condo(), turnberry_2: condo(), turnberry_3: condo(), turnberry_4: condo(), turnberry_w: condo({ color: 0xe0d0b0, steps: 1 }), turnberry_e: condo({ color: 0xe0d0b0, steps: 1 }),
  park_towers: condo({ steps: 1 }), park_towers_2: condo({ steps: 1 }),
  sky_las_vegas(p, b, d) { const o = shaft(p, b, d, { color: 0x6fa4b8, skin: "glass", bay: 5, lit: 0.48, cap: 5, capColor: 0xd4dcdc, glow: 0x9fd8ff }); if (d) ribs(p, o, 0, 147, 18, { color: 0xd8dcd8, w: 1.6, out: 1 }); },
  allure(p, b, d) { const o = shaft(p, b, d, { color: 0x8abac4, skin: "glass", bay: 5, lit: 0.48, cap: 4, capColor: 0xe6e3da, glow: 0x7fd0ff, smooth: 0.7 }); if (d) for (let y = 12; y < 136; y += d === 2 ? 6.9 : 20) band(p, o, y, d === 2 ? 1 : 1.6, 0.7, { color: 0xe6e3da }); },
  hgv_boulevard(p, b, d) { shaft(p, b, d, { color: 0xe2d2b2, bay: 4.4, skin: "punched", lit: 0.36, cap: 5, plant: false }); p.extrude(roundOutline(17, 8, 9, -34), 0, b.height + 6, { color: 0xe8dabc, skin: "punched", bay: 5, storey: 3.2, lit: 0.36, flood: [0xffe2a8, 0.4] }); if (d) p.crown(roundOutline(17, 8, 9, -34), b.height + 2, { lamp: 0xffe2a8 }); },
  westgate(p, b, d) {
    const o = shaft(p, b, d, { color: 0xece6da, skin: "ribbon", bay: 6, lit: 0.36, cap: 7, capColor: 0xf0eadc }); for (const f of [170, 250, 30]) sign(p, d, wallTo(o, f, 35), b.height - 3.4, 5.4, "WESTGATE", { lamp: 0xffffff, color: 0xffffff });
    p.block(6, 85, 22, { at: [-170, 0, -20], color: 0xc8c4bc }); for (const f of [180, 0, 90, 270]) if (d || f === 180) screen(p, { x: -170, y: 20, face: f }, f % 180 ? 21 : 6, 62, 20, { out: f % 180 ? 3.3 : 11.3, lamp: 0xff6a4a }); p.beacon([-170, 87, -20]);
  },
  lvcc_west(p, b, d) { podium(p, b, d, { color: 0xe6e4de, glow: 0xe4eeff }); if (d) screen(p, wallTo(plan(b, d), 270, 40), 84, 18, 14); },
  lvcc: hall({ color: 0xc8c0b0, amount: 0.5 }), springhill: plain(),
  sahara(p, b, d) {
    shaft(p, b, d, { color: 0xe8e4da, skin: "punched", lit: 0.32, cap: 6 }); sign(p, d, wallTo(plan(b, d), 270, 40), b.height - 8, 6.5, "SAHARA", { lamp: 0xffb84a, color: 0xd9a93f }); sign(p, d, wallTo(plan(b, d), 180, 40), b.height - 8, 6, "SAHARA", { lamp: 0xffb84a, color: 0xd9a93f });
    // The other two of its three slabs, which the map leaves out: the tall one of 1988 and the first tower.
    if (d) for (const [x, y, w, h] of [[-62, -58, 76, 82], [60, -42, 60, 64]]) p.extrude(rectOutline(w, 19, x, y, x < 0 ? 0 : 90), 0, h, { color: 0xe2ddd0, skin: "punched", bay: 4.4, storey: 3.2, lit: 0.32 });
  },
  sahara_podium: hall({ color: 0xdcd0b8, glow: 0xffc070 }),
  strat, strat_hotel: plain({ color: 0xe0dcd2, skin: "ribbon", bay: 5, flood: [0xcfd8ff, 0.5], cap: 5, glow: 0xff5ad0 }),
  palace_station: plain({ color: 0xe4ddd0, skin: "ribbon" }),

  // West of the freeway
  rio_masquerade(p, b, d) { rio(p, b, d); }, rio_ipanema(p, b, d) { rio(p, b, d); },
  palms_fantasy(p, b, d) {
    const o = washed(p, b, d, 0x8a5cff);
    p.cyl(12, 5, { at: [-4, b.height, 0], rTop: 15, seg: d ? 20 : 8, color: 0xd8d4cc, skin: "lit", lamp: 0xd0a0ff, amount: 1 }); p.cyl(17, 1.4, { at: [-4, b.height + 5, 0], seg: d ? 20 : 8, color: 0xe6e2da, skin: "chase", lamp: 0x9a6aff, param: 1 }); sign(p, d, wallTo(o, 90, 40), b.height - 7, 5.6, "PALMS", { lamp: 0xffffff, color: 0xffffff });
  },
  palms(p, b, d) { const o = washed(p, b, d, 0xff5fb0); const east = wallTo(o, 90, 40); screen(p, { ...east, y: 0, x: 27.4, face: 90 }, 17, 83, 30); sign(p, d, wallTo(o, 180, 30), b.height - 5, 5, "PALMS", { lamp: 0xffffff, color: 0xffffff }); },
  palms_place(p, b, d) { const o = shaft(p, b, d, { color: 0x93acb8, skin: "glass", bay: 5.5, lit: 0.45, cap: 5, capColor: 0xdfe4e4, glow: 0xbfe0ff }); if (d) for (let y = 14; y < 150; y += d === 2 ? 6.6 : 20) band(p, o, y, 1, 0.8, { color: 0xdfe4e4 }); },
  palms_podium: hall({ color: 0xd0c8ba, glow: 0xffb8e0 }), gold_coast: plain({ color: 0xe6e0d2 }),
  westin: plain(), platinum: plain(), virgin_1: plain(), virgin_2: plain(), virgin_3: plain(), wells_fargo: plain(), desert_blue: plain(),

  // Downtown
  circa(p, b, d) {
    const o = shaft(p, b, d, { color: 0x3c4452, skin: "mirror", bay: 4, storey: 4, lit: 0.3, cap: 0, plant: false, roof: 0x3a3e46 }); const red = { skin: "line", color: 0x8a2c28, lamp: 0xff4a3a, amount: 1.5, param: 1.6, at_: 0.08 };
    // A lit fin at every floor on the sides that look south and east; light runs across them.
    for (const f of [207, 118]) { const w = wallTo(o, f, 25); const at = onWall(w, 0, 0.8); const step = d === 2 ? 4 : d ? 9 : 24; p.group({ at: [at.x, 0, -at.y], turn: w.face }, () => { for (let y = 38; y < b.height - 12; y += step) p.quad([[-w.l / 2, y, 0], [w.l / 2, y, 0], [w.l / 2, y + step * 0.14, 0], [-w.l / 2, y + step * 0.14, 0]], { ...red, amount: d ? 1.5 : 1.1 }, [[f, y * 0.06], [f + w.l, y * 0.06], [f + w.l, y * 0.06], [f, y * 0.06]]); }); }
    for (const f of [207, 27]) sign(p, d, wallTo(o, f, 25), b.height - 6, 6, "CIRCA", { lamp: 0xff4a3a, color: 0xd9352b, amount: 2, fit: 0.95 }); if (d) { sign(p, d, { ...wallTo(o, 118, 25), l: 40 }, b.height - 6, 7, "CIRCA", { lamp: 0xff4a3a, color: 0xd9352b, amount: 2 }); screen(p, wallTo(o, 27, 25), 16, 69, 50); }
  },
  circa_podium: hall({ color: 0x4a4c56, glow: 0xffb090, skin: "ribbon", bay: 8, storey: 6, lit: 0.5 }),
  plaza_south(p, b, d) { shaft(p, b, d, { ...PLAZA, lamps: 0 }); }, plaza_north(p, b, d) { const o = shaft(p, b, d, { ...PLAZA, lamps: 1 }); const w = wallTo(o, 120, 60); if (d) p.group({ at: [w.x, 0, -w.y], turn: w.face }, () => { for (let i = -3; i <= 3; i += 1) p.bar([i * 2.6, 16, 0.8], [i * 2.6, 78, 0.8], 0.7, { skin: "line", color: 0xd0c4a8, lamp: 0xffcf5a, amount: 1.5, param: -3, at_: 0.08 }); }); sign(p, d, w, 78.5, 5, "PLAZA", { lamp: 0xffcf5a, color: 0xf0d890 }); },
  golden_nugget_rush(p, b, d) { nugget(p, b, d); }, golden_nugget(p, b, d) { nugget(p, b, d); },
  the_d(p, b, d) { const o = shaft(p, b, d, { color: 0xb04a40, skin: "punched", bay: 4.4, lit: 0.32, cap: 7, capColor: 0xe4dcd0, glow: 0xff3a3a }); for (const f of [180, 300]) sign(p, d, wallTo(o, f, 60), b.height - 3.6, 6, "THE D", { lamp: 0xff4a4a, color: 0xf0e4dc }); },
  fremont(p, b, d) { const o = shaft(p, b, d, { color: 0xe4ddce, skin: "ribbon", bay: 5, lit: 0.32, cap: 5, lamps: 0 }); sign(p, d, wallTo(o, 118, 60), b.height - 8, 7, "FREMONT", { lamp: 0xffb04a, color: 0xf0d8a8 }); if (d) ribs(p, o, 0, 49, 9, { color: 0xc8baa0, w: 1.4, out: 1 }); p.crown(o, b.height - 1, { h: 1.4, lamp: 0xff9a4a }); },
  fremont_podium(p, b, d) { podium(p, b, d, { color: 0xb8a890, glow: 0xffa050, amount: 1.4 }); if (!d) return; const w = wallTo(plan(b, d), 208, 60); for (let i = 0; i < 6; i += 1) p.crown(growOutline(plan(b, d), 0.2 * i), 6 + i * 1.1, { h: 0.5, lamp: i % 2 ? 0xff7a30 : 0xffd06a, amount: 1.5 }); sign(p, d, w, 11, 5, "FREMONT", { lamp: 0xffe0a0 }); },
  binions(p, b, d) { const o = shaft(p, b, d, { color: 0xe8e2d4, skin: "fins", bay: 5, lit: 0.25, cap: 5 }); p.crown(o, b.height - 2, { h: 1.6, lamp: 0xffb84a }); if (d) p.uprights(o, 10, b.height - 2, { lamp: 0xffb84a, param: 2 }); },
  four_queens_1(p, b, d) { const o = shaft(p, b, d, { color: 0xe0d6c2, skin: "ribbon", bay: 5, lit: 0.3, cap: 4, lamps: 0 }); sign(p, d, wallTo(o, 210, 60), b.height - 6, 6, "FOUR QUEENS", { lamp: 0xff5a4a }); }, four_queens_2: plain({ color: 0xe0d6c2, skin: "ribbon", lamps: 0 }),
  main_street_station: plain({ color: 0xb0745a }), downtown_grand: plain(), downtown_grand_2: plain(),
  california_1(p, b, d) { const o = shaft(p, b, d, { color: 0xe4dccc, bay: 4.6, skin: "punched", lit: 0.3, cap: 4, lamps: 0 }); sign(p, d, wallTo(o, 200, 60), b.height - 5, 5, "CALIFORNIA", { lamp: 0xffc04a }); }, california_2: plain(),
  ogden: plain({ color: 0xd8d2c6, skin: "ribbon", glow: 0xff9a4a }), juhl: plain({ skin: "ribbon" }), newport: plain({ color: 0xd8c8a8, skin: "ribbon", glow: 0x8fc8ff }), soho: plain(),
  city_hall(p, b, d) { shaft(p, b, d, { color: 0xa8bac4, skin: "glass", bay: 5, lit: 0.3, cap: 2, lamps: 0 }); if (d) p.crown(plan(b, d), b.height - 1, { lamp: 0x7ab0ff }); }, bofa: plain({ color: 0x6a4e3a }), justice_center: plain(),
  wmc_a: plain({ color: 0xa8604a, bay: 8, storey: 7, lit: 0.12, flood: [0xff8a60, 0.6] }), wmc_b: plain({ color: 0xa8604a, bay: 8, storey: 7, lit: 0.12, flood: [0xff8a60, 0.6] }), wmc_c: plain({ color: 0xa8604a, bay: 8, storey: 7, lit: 0.12, flood: [0xff8a60, 0.6] }),
};

const PLAZA = { color: 0xe8e0ce, skin: "ribbon", bay: 5, lit: 0.36, cap: 5, capColor: 0xf0e8d6, glow: 0xffcf5a };

/** White slabs striped in pink. */
function circusSlab(p, b, d) { const o = shaft(p, b, d, { color: 0xeeded6, skin: "punched", bay: 4.6, lit: 0.32, cap: 5, capColor: 0xe2558a, lamps: b.height > 60 ? 2 : 0 }); if (d) ribs(p, o, 0, b.height - 5, d === 2 ? 14 : 22, { color: 0xe2558a, w: 3.4, out: 0.6, flood: [0xff80b0, 0.6] }); return o; }

/** Mirror glass in fields of violet, blue and red, tied round with lines of light that never stop changing. */
function rio(p, b, d) {
  const o = plan(b, d); const fields = [0x6e3f7a, 0x2f5a98, 0x9c3240]; const tall = b.height > 100; const n = d ? (tall ? 5 : 3) : 1; const h = (b.height - 5) / n;
  // The colours climb the tower in steps, wall by wall.
  for (let k = 0; k < n; k += 1) p.extrude(o, k * h, (k + 1) * h, { color: fields[1], skin: "glass", bay: 5, storey: 3.2, lit: 0.3, roof: false, smooth: 0.8, wall: (i) => ({ color: fields[(i + k) % 3] }) });
  p.extrude(o, b.height - 5, b.height, { color: 0xd8d0dc, skin: "chase", lamp: 0xff3fd0, param: 1, amount: 0.9, roof: 0x6a5a70, bay: 60, storey: 60 });
  if (d) for (let y = h; y < b.height - 8; y += d === 2 ? h / 2 : h) band(p, o, y, d === 2 ? 1.1 : 1.6, 0.5, { color: 0xc8c0d0, skin: "chase", lamp: 0xff3fd0, param: 1, amount: 1.5, bay: 80, storey: 40, at_: 0.06 });
  if (d === 2 || (d && tall)) for (const [x, y] of o) p.bar([x, 0, -y], [x, b.height, -y], 1, { skin: "line", color: 0xc8c0d0, lamp: 0xff3fd0, amount: 1.4, param: 2, at_: 0.06 });
  if (tall) { p.extrude(roundOutline(13, d ? 14 : 8, 0, -6), b.height, b.height + 7, { color: 0xb8a8c0, skin: "lit", lamp: 0xffb0e8 }); sign(p, d, { ...wallTo(o, 180, 40), l: 30 }, b.height - 13, 9, "RIO", { lamp: 0xffffff, color: 0xffffff, fit: 1 }); }
  beacons(p, o, b.height, d ? 2 : 1);
}

/** The Palms: pale piers washed in colours that change slowly together. */
function washed(p, b, d, lamp) {
  const wash = { color: 0xdcd6c8, skin: "wash", lamp, param: 0.75, amount: 1.9, at_: 0.12 }; const o = shaft(p, b, d, { color: 0xd8d2c4, skin: "ribbon", bay: 5, lit: 0.3, cap: 0, plant: false, flood: [lamp, 0.5] });
  p.extrude(growOutline(o, 0.5), b.height - 9, b.height + 1, { ...wash, storey: 60 }); ribs(p, o, 0, b.height - 9, d === 2 ? 9 : d ? 13 : 24, { ...wash, w: d ? 2.4 : 6, out: 1 });
  return o;
}

/** White and gold in turn. */
function nugget(p, b, d) { const o = shaft(p, b, d, { color: 0xd8ab4c, skin: "ribbon", bay: 5, storey: 3.6, lit: 0.32, cap: 7, capColor: 0xe8c468, flood: [0xffcf5a, 0.5], glow: 0xffcf5a, lamps: b.height > 60 ? 1 : 0 }); if (d) for (let y = 10; y < b.height - 9; y += 10.8) band(p, o, y, 2, 0.5, { color: 0xf0e8d6 }); sign(p, d, wallTo(o, 208, 60), b.height - 3.6, 5, "GOLDEN NUGGET", { lamp: 0xffd87a, color: 0xf6e4a8 }); }
