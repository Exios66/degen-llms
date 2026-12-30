/**
 * The ray-traced Las Vegas as files, and the sums that turn them into a picture for any moment of the day. No three.js in here: the shader of
 * skyline.js does these sums on the graphics card, `drawFlat` does them on the processor for a page without 3D.
 *
 * Every viewpoint is one picture of the real city, kept once for each light (scripts/skyline, LAYERS.md): six kinds of daylight and four groups of
 * lamps, all linear and without sky. A layer's pixel v stands for the light (exp2(v * log2(1 + S*k)) - 1) / k; k and S are in the view's json.
 */
import { PICTURES } from "./vegas/pictures.js";

const ROOT = new URL("../../assets/skyline/", import.meta.url);
const RAD = Math.PI / 180;

/** Lamps that come on one by one, in this order in the shader's `uShare`. */
export const LAMPS = ["windows", "streets", "floods", "signs"];

const once = new Map();
const keep = (key, make) => { if (!once.has(key)) once.set(key, make().catch((error) => { once.delete(key); throw error; })); return once.get(key); };
const get = async (file) => { const r = await fetch(new URL(file, ROOT)); if (!r.ok) throw new Error(`skyline: ${file} ${r.status}`); return r; };

/** What holds for all views: the sky of every sun height as half floats, weights of the daylights, shares of the lamps, colours of the thin lights. */
export const loadLook = () => keep("look", async () => {
  const [look, sky] = await Promise.all([get("look.json").then((r) => r.json()), get("look.sky.bin").then((r) => r.arrayBuffer())]);
  return { ...look, light: new Uint16Array(sky) };
});

/** The high clouds of the whole sky, seen from below: straight up in the middle, the horizon at the rim, north at the top. Red: cirrus, green: vapour trails, both as roots. */
export const loadClouds = async (small = false) => createImageBitmap(await (await get("look.clouds.webp")).blob(), { ...plain, ...(small ? { resizeWidth: 1024, resizeHeight: 1024 } : {}) });

/** The camera and the layers of one view, and where its lamps, roads and roofs stand. */
export const loadView = (name) => keep(name, () => get(`${name}.json`).then((r) => r.json()));

const plain = { colorSpaceConversion: "none", premultiplyAlpha: "none" };
/** One layer at full size. */
export const loadLayer = async (name, layer) => createImageBitmap(await (await get(`${name}.${layer}.webp`)).blob(), plain);
/** All layers of a view at once, small: they come as one sheet, one under the other. */
export async function loadSmall(name, { small: { w, h, order } }) {
  const sheet = await (await get(`${name}.small.webp`)).blob();
  return Object.fromEntries(await Promise.all(order.map(async (layer, i) => [layer, await createImageBitmap(sheet, 0, i * h, w, h, plain)])));
}

/** Rooms of the pool gardens that borrow the ring from the lazy river, until one of their own is taken: the beach's is nearer, but there a wall beside the sand hides the towers. */
const GARDENS = { beach_club: "lazy_river", cabana_row: "lazy_river", rave_stage: "lazy_river" };

/**
 * The picture to show at a spot on the map: its own, or else the one taken nearest to it that looks its way. Twice as high up counts like a walk of
 * two hundred metres: the town from a roof does not pass for the town from the kerb.
 */
export function pictureFor(spot, name = "") {
  if (PICTURES[name]) return name;
  if (PICTURES[GARDENS[name]]) return GARDENS[name];
  const above = (z) => Math.log2(Math.max(3, z + 4)); let best = null; let least = Infinity;
  for (const [key, [x, y, z, bearing, wide]] of Object.entries(PICTURES)) {
    const turned = Math.abs(((spot.bearing - bearing + 540) % 360) - 180); const aside = wide < 359 && turned > Math.max(4, wide / 2 - 25) ? 1e6 + turned : 0;
    const far = Math.hypot(x - spot.x, y - spot.y) + 200 * Math.abs(above(z) - above(spot.ground + spot.eye)) + aside;
    if (far < least) { least = far; best = key; }
  }
  return best;
}

/** A value on a line of [at, value] points. */
export function along(points, at) {
  if (at <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i += 1) { const [b, v] = points[i]; if (at <= b) { const [a, u] = points[i - 1]; return u + ((v - u) * (at - a)) / (b - a); } }
  return points[points.length - 1][1];
}

/** The two daylights that are due, and how far it is from the first to the second. `solar` is the hour of the sun, 0 to 24 and on. */
export function daylights(look, height, solar, out = {}) {
  const knots = solar % 24 < 12 ? look.am : look.pm; let i = 0; while (i < knots.length - 2 && height >= knots[i + 1][1]) i += 1;
  const f = Math.min(1, Math.max(0, (height - knots[i][1]) / (knots[i + 1][1] - knots[i][1])));
  out.from = knots[i][0]; out.to = knots[i + 1][0]; out.mix = f * f * (3 - 2 * f);
  return out;
}

/** The share of a group of lamps that burns: by the height of the sun, and after midnight by the clock. */
export function burning(look, group, height, solar) {
  const late = look.late[group]; const hour = solar % 24;
  return along(look.lamps[group], height) * (late ? along(late, hour < 12 ? hour + 24 : hour) : 1);
}

/** What the high clouds send down at a height of the sun, as [r, g, b] or into something with a `set`. */
export function skyLight(veil, height, out = [0, 0, 0]) {
  let i = 1; while (i < veil.length - 1 && veil[i][0] < height) i += 1;
  const [a, from] = veil[i - 1]; const [b, to] = veil[i]; const f = Math.min(1, Math.max(0, (height - a) / (b - a))); const [x, y, z] = from.map((v, k) => v + (to[k] - v) * f);
  if (out.set) out.set(x, y, z); else { out[0] = x; out[1] = y; out[2] = z; }
  return out;
}

/** The pyramid's corner lines go once round their colours in twenty minutes. */
export function edgeColor(look, minutes, out = [0, 0, 0]) {
  const c = look.edges; const p = ((minutes / 20) * c.length) % c.length; const i = Math.floor(p); const [a, b] = [c[i], c[(i + 1) % c.length]];
  for (let k = 0; k < 3; k += 1) out[k] = a[k] + (b[k] - a[k]) * (p - i);
  return out;
}

const float = (h) => { const e = (h >> 10) & 31; const f = h & 1023; return (h >> 15 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + f / 1024) : 2 ** -14 * (f / 1024)); };

/** AgX in its short form, as grade and shader have it: linear light in, a colour ready for the screen out, both in `c`. */
function tone(c, power, saturation) {
  let [r, g, b] = c; r = Math.max(r, 1e-10); g = Math.max(g, 1e-10); b = Math.max(b, 1e-10);
  const ease = (v) => { const x = (Math.min(4.026069, Math.max(-12.47393, Math.log2(Math.max(v, 1e-10)))) + 12.47393) / 16.5; return Math.min(1, Math.max(0, ((((((15.5 * x - 40.14) * x + 31.96) * x - 6.868) * x + 0.4298) * x + 0.1191) * x) - 0.00232)) ** power; };
  const x = ease(0.842479062253094 * r + 0.0784335999999992 * g + 0.0792237451477643 * b); const y = ease(0.0423282422610123 * r + 0.878468636469772 * g + 0.0791661274605434 * b); const z = ease(0.0423756549057051 * r + 0.0784336 * g + 0.879142973793104 * b);
  const l = 0.2126 * x + 0.7152 * y + 0.0722 * z; const [p, q, s] = [x, y, z].map((v) => l + (v - l) * saturation);
  c[0] = 1.19687900512017 * p - 0.0980208811401368 * q - 0.0990297440797205 * s; c[1] = -0.0528968517574562 * p + 1.15190312990417 * q - 0.0989611768448433 * s; c[2] = -0.0529716355144438 * p - 0.0980434501171241 * q + 1.15107367264116 * s;
}

const [HIGH_BLUE, PEACH, EMBER] = [[0.4, 0.95, 2.4], [1.8, 0.97, 0.22], [2.5, 0.86, 0.01]];
const ramp = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Pixels of a bitmap as bytes. */
function bytes(bitmap) {
  const canvas = document.createElement("canvas"); canvas.width = bitmap.width; canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true }); ctx.drawImage(bitmap, 0, 0); return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
}

/** Column and row (0 to 1, from the left and the top) at which a view shows what lies `off` radians beside its axis and at the slope `tall`. */
export function placeOf(view, off, tall, out = [0, 0]) {
  if (view.pano) { const turn = off - Math.round(off / (2 * Math.PI)) * 2 * Math.PI; out[0] = turn / RAD / view.fov + 0.5; out[1] = 1 - (Math.atan(tall) / RAD / ((view.fov * view.h) / view.w) + view.below); return out; }
  const p = view.pitch * RAD; const z = Math.cos(off); const f = z * Math.cos(p) + tall * Math.sin(p); const t = 2 * Math.tan((view.fov / 2) * RAD);
  out[0] = f > 0 ? Math.sin(off) / f / t + 0.5 : -1; out[1] = 0.5 - (tall * Math.cos(p) - z * Math.sin(p)) / f / ((t * view.h) / view.w); return out;
}

/**
 * Draws a view into a 2D canvas for a browser without WebGL: `hour` as hourAt fills it, `fov` degrees from top to bottom, `up` degrees the eye looks above
 * the level, `bearing` its compass direction. Works in slices, so that a page goes on answering meanwhile.
 */
export async function drawFlat(canvas, name, hour, { fov = 34, up = 0, bearing = null } = {}) {
  const [look, view] = await Promise.all([loadLook(), loadView(name)]); const { height, azimuth } = hour.sunAt; const day = daylights(look, height, hour.solar);
  const shares = [[`day_${day.from}`, 1 - day.mix], [`day_${day.to}`, day.mix], ...LAMPS.map((g) => [`lamp_${g}`, burning(look, g, height, hour.solar)]), ["lamp_thin", 1]].filter(([layer, s]) => s > 0.004 && view.layers[layer]);
  const layers = await Promise.all(shares.map(async ([layer, share]) => {
    const { k, S } = view.layers[layer]; const table = new Float32Array(256); for (let i = 0; i < 256; i += 1) table[i] = ((2 ** ((i / 255) * Math.log2(1 + S * k)) - 1) / k) * share;
    return { data: bytes(await loadLayer(name, layer)), table, thin: layer === "lamp_thin" };
  }));
  const matte = bytes(await loadLayer(name, "matte")); const { w, h } = view; const { width: W, height: H } = canvas; const ctx = canvas.getContext("2d"); const image = ctx.createImageData(W, H);
  const { width: sw, height: sh, suns } = look.sky; let slice = 1; while (slice < suns.length - 1 && suns[slice] < height) slice += 1; const f = Math.min(1, Math.max(0, (height - suns[slice - 1]) / (suns[slice] - suns[slice - 1])));
  const sky = new Float32Array(sw * sh * 3); for (let i = 0; i < sw * sh; i += 1) for (let c = 0; c < 3; c += 1) sky[i * 3 + c] = float(look.light[((slice - 1) * sw * sh + i) * 4 + c]) * (1 - f) + float(look.light[(slice * sw * sh + i) * 4 + c]) * f;
  const own = view.clouds === false; const sheet = own ? await loadClouds(true) : null; const veil = own ? bytes(sheet) : null; const cw = sheet?.width ?? 0; const light = skyLight(look.veil, height); const low = Math.min(1, Math.max(0, (14 - height) / 9)); const lowSun = low * low * (3 - 2 * low);
  const thin = [["beam", look.beam], ["edges", edgeColor(look, 0)], ["beacons", look.beacon]].map(([g, c]) => c.map((v) => v * burning(look, g, height, hour.solar)));
  const tan = Math.tan((fov / 2) * RAD); const [cu, su] = [Math.cos(up * RAD), Math.sin(up * RAD)]; const heading = ((bearing ?? view.bearing) - view.bearing) * RAD; const at = [0, 0]; const c = [0, 0, 0]; let rested = performance.now();
  for (let y = 0; y < H; y += 1) {
    if (performance.now() - rested > 12) { await new Promise((next) => { setTimeout(next); }); rested = performance.now(); }
    for (let x = 0; x < W; x += 1) {
      const rx = ((x + 0.5) / W - 0.5) * 2 * tan * (W / H); const ry = (0.5 - (y + 0.5) / H) * 2 * tan; const ahead = cu - ry * su; const off = Math.atan2(rx, ahead) + heading; const tall = (su + ry * cu) / Math.hypot(rx, ahead);
      placeOf(view, off, tall, at); const inside = at[0] >= 0 && at[0] <= 1 && at[1] >= 0;
      const px = Math.min(w - 1.001, Math.max(0, at[0] * w - 0.5)); const py = Math.min(h - 1.001, Math.max(0, at[1] * h - 0.5)); const x0 = Math.floor(px); const y0 = Math.floor(py); const fx = px - x0; const fy = py - y0; const i = (y0 * w + x0) * 4;
      const [a00, a10, a01, a11] = [(1 - fx) * (1 - fy), fx * (1 - fy), (1 - fx) * fy, fx * fy]; const read = (d, k) => d[i + k] * a00 + d[i + 4 + k] * a10 + d[i + w * 4 + k] * a01 + d[i + w * 4 + 4 + k] * a11;
      const open = inside ? 1 - read(matte, 0) / 255 : 1;
      const v = Math.sqrt(Math.max(0, Math.atan(tall) / RAD) / 90) * (sh - 1); const v0 = Math.min(sh - 2, Math.floor(v)); const turn = Math.abs(off + (view.bearing - azimuth) * RAD); let u = (Math.abs(turn - Math.round(turn / (2 * Math.PI)) * 2 * Math.PI) / Math.PI) * (sw - 1); if (u < 1) u *= u * (2 - u); const u0 = Math.min(sw - 2, Math.floor(u)); const s = (v0 * sw + u0) * 3;
      for (let k = 0; k < 3; k += 1) c[k] = open * ((sky[s + k] * (1 - u + u0) + sky[s + 3 + k] * (u - u0)) * (1 - v + v0) + (sky[s + sw * 3 + k] * (1 - u + u0) + sky[s + sw * 3 + 3 + k] * (u - u0)) * (v - v0));
      const above = Math.max(0, Math.atan(tall)); const toSun = Math.cos(turn) * 0.5 + 0.5; const dusky = (view.evening ?? 0) * ramp(-9, -2, height) * (1 - ramp(7, 12, height));
      if (dusky > 0 && open > 0) {   // as in the shader: `heaven` of skyline.js
        const l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; const side = 0.45 + 0.65 * toSun; const band = Math.min(1, Math.exp(-((above * 2) ** 1.5)) * side); const fire = Math.min(1, Math.exp(-((above * 2.6) ** 1.5)) * side); const by = 0.97 * dusky * Math.exp(-above * 0.25);
        for (let m = 0; m < 3; m += 1) c[m] += (l * (1 - 0.6 * band) * (HIGH_BLUE[m] + (PEACH[m] + (EMBER[m] - PEACH[m]) * fire - HIGH_BLUE[m]) * band) - c[m]) * by;
      }
      if (own && open > 0 && tall > 0) {
        const n = off + view.bearing * RAD; const r = 0.5 * Math.tan(Math.PI / 4 - Math.atan(tall) / 2); const o = (Math.min(cw - 1, Math.floor((0.5 - r * Math.cos(n)) * cw)) * cw + Math.min(cw - 1, Math.floor((0.5 + r * Math.sin(n)) * cw))) * 4;
        const k = Math.max((veil[o] / 255) ** 2 * 0.95, (veil[o + 1] / 255) ** 2 * 0.9); const near = Math.cos(turn) * 0.5 + 0.5; const gold = lowSun * near ** 10 * Math.exp(-above * 2.6); const shade = 1 + (0.55 + 0.8 * near * near - 1) * lowSun;
        const gild = Math.exp(-above * 1.8); const all = (0.2126 * light[0] + 0.7152 * light[1] + 0.0722 * light[2]) * (0.55 + 0.75 * near);
        for (let m = 0; m < 3; m += 1) { const own_ = light[m] * shade * (1 + ([1.9, 1.35, 0.75][m] - 1) * gold); const dusk = all * ([1.2, 1, 0.95][m] * (1 - gild) + [2.4, 1, 0.18][m] * gild); c[m] = c[m] * (1 - k * 0.45) + open * k * (own_ + (dusk - own_) * dusky); }
      }
      if (inside) for (const { data, table, thin: fine } of layers) for (let k = 0; k < 3; k += 1) { const l = table[Math.round(read(data, k))]; if (fine) for (let m = 0; m < 3; m += 1) c[m] += l * thin[k][m]; else c[k] += l; }
      tone(c, look.power, look.saturation); const o = (y * W + x) * 4; const grain = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453 % 0.5 + 0.5;
      image.data[o] = c[0] * 255 + grain - 0.5; image.data[o + 1] = c[1] * 255 + grain - 0.5; image.data[o + 2] = c[2] * 255 + grain - 0.5; image.data[o + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}
