/**
 * The buildings of gfx/vegas/data.js from the side, as flat outlines: for the drawn pictures (the ride along the Strip) and the canvases that have
 * no 3D (the flat race course). Nothing here needs a renderer.
 */
import { BUILDINGS, GUITAR, PROFILES, onBoulevard, sight } from "./data.js";

const DEG = Math.PI / 180;
/** Plain daylight colours of the skins, for flat pictures. */
export const PAINT = {
  gold: 0xc8963c, sand: 0xc9b48e, concrete: 0xa8a49c, black: 0x34343c, bronze: 0x5a4636, white: 0xe4e0d8, steel: 0x8a5a48, brick: 0x9a5442, stone: 0xbcae98, green: 0x2f8a63, blue: 0x5a86a8,
  silver: 0x9fb0bc, yellow: 0xc8a848, iron: 0x7a6a50, cream: 0xe2cfa8, pink: 0xe09aa8, led: 0x6a5acd, coral: 0xd88a6a, violet: 0x7a5a9a, red: 0xb04038,
};

const arc = (x, y, rx, ry, from, to, n = 20) => Array.from({ length: n + 1 }, (_, i) => { const a = (from + ((to - from) * i) / n) * DEG; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; });
const turned = (profile, x) => [...profile.map(([h, r]) => [x - r, h]), ...[...profile].reverse().map(([h, r]) => [x + r, h])];

/**
 * One building seen along `bearing` (compass degrees the viewer looks), as polygons of [across, up] in metres from its middle and its ground.
 * Across runs to the viewer's right.
 */
export function outline(b, bearing) {
  const [rx, ry] = [Math.cos(bearing * DEG), -Math.sin(bearing * DEG)]; let left = Infinity; let right = -Infinity;
  for (let i = 0; i < b.outline.length; i += 2) { const u = b.outline[i] * rx + b.outline[i + 1] * ry; left = Math.min(left, u); right = Math.max(right, u); }
  const [h, from, mid, half] = [b.height, b.base ?? 0, (left + right) / 2, (right - left) / 2];
  const box = (l, r, y0, y1) => [[l, y0], [l, y1], [r, y1], [r, y0]];
  // How much of a flat thing that faces `face` is turned to the viewer.
  const broad = b.face == null ? 1 : Math.abs(Math.cos((b.face - bearing) * DEG));
  switch (b.shape) {
    case "pyramid": return [[[left, 0], [mid, h], [right, 0]]];
    case "spire": return [[[left, 0], [mid - half * 0.7, h * 0.86], [mid, h], [mid + half * 0.7, h * 0.86], [right, 0]]];
    case "turret": return [box(left, right, from, h * 0.68), [[left - 1, h * 0.68], [mid, h], [right + 1, h * 0.68]]];
    case "sphinx": { const s = Math.sin((b.face - bearing) * DEG) < 0 ? -1 : 1; const head = mid + s * half * 0.35; return [box(left, right, 0, h * 0.42), box(head - h * 0.24, head + h * 0.24, 0, h)]; }
    case "wheel": { const r = b.r; const w = Math.max(3, r * broad); return [[...arc(0, h - r, w, r, -90, 270, 36), ...arc(0, h - r, Math.max(1, w - 5), r - 5, 270, -90, 36)], [[-w * 0.5, 0], [-1.5, h - r], [1.5, h - r], [w * 0.5, 0], [w * 0.5 - 5, 0], [0, h - r - 6], [-w * 0.5 + 5, 0]]]; }
    case "sphere": { const c = h - b.r; const a = Math.asin(Math.min(1, c / b.r)) / DEG; return [arc(0, c, b.r, b.r, -a, 180 + a, 30)]; }
    case "strat": case "control": case "eiffel": return [turned(PROFILES[b.shape], mid)];
    case "guitar": return [GUITAR.map(([up, r]) => [up, Math.max(18, r * broad)])].flatMap((p) => [turned(p, mid)]);
    case "balloon": return [arc(mid, h - half, half, half, 0, 360, 18), box(mid - 2, mid + 2, 0, h - half)];
    case "deco": return [box(left, right, 0, h * 0.62), box(mid - half * 0.7, mid + half * 0.7, 0, h * 0.84), box(mid - half * 0.4, mid + half * 0.4, 0, h), [[mid - 2, h], [mid, b.mast ?? h], [mid + 2, h]]];
    case "campanile": return [box(left, right, 0, h * 0.84), [[left, h * 0.84], [mid, h], [right, h * 0.84]]];
    case "dome": case "cupola": case "stadium": return [[[left, from], ...arc(mid, from + (h - from) * 0.45, half, (h - from) * 0.55, 180, 0, 14), [right, from]]];
    case "ballpark": return [box(left, right, 0, b.bowl ?? h * 0.4), [...arc(mid, 0, half * 0.8, h, 180, 0, 16), ...arc(mid, 0, half * 0.8 - 4, h - 4, 0, 180, 16)]];
    default: return [box(left, right, from, h), ...(b.mast ? [box(mid - 1, mid + 1, h, b.mast)] : [])];
  }
}

/**
 * The town as it stands round one spot, far things first: polygons of [bearing, height] in degrees, bearings measured from the middle of the view.
 * @param {{x: number, y: number, ground: number, eye: number}} place @param {{ bearing: number, fov: number, nearest?: number, least?: number }} view
 */
export function panorama(place, { bearing, fov, nearest = 0, least = 0.25 }) {
  const off = (a) => ((a - bearing + 540) % 360) - 180;
  return BUILDINGS.map((b) => ({ b, s: sight(place, b) }))
    .filter(({ s }) => s.distance > nearest && s.top - Math.max(s.foot, -1) > least && Math.abs(off(s.bearing)) < fov / 2 + 12)
    .sort((a, c) => c.s.distance - a.s.distance)
    .map(({ b, s }) => {
      const up = b.ground - place.ground - place.eye - (s.distance * s.distance * 0.87) / 12742000;
      return { key: b.key, skin: b.skin, floors: b.floors, distance: s.distance, shapes: outline(b, s.bearing).map((points) => points.map(([u, h]) => [off(s.bearing) + Math.atan2(u, s.distance) / DEG, Math.atan2(h + up, s.distance) / DEG])) };
    });
}

/**
 * One side of the Boulevard between two places on it, as seen from the other side.
 * @returns {{ b: object, along: number, back: number, shapes: number[][][] }[]} far things first; `along` in metres north, `back` metres behind the kerb
 */
export function roadside(from, to, side) {
  const [south, north] = [Math.min(from, to), Math.max(from, to)];
  return BUILDINGS.map((b) => ({ b, along: b.y, back: (b.x - onBoulevard(b.y, 0).x) * side }))
    .filter(({ b, along, back }) => along > south && along < north && back > 14 && back < 760 && b.height > 13)
    .sort((a, c) => c.back - a.back)
    .map((entry) => ({ ...entry, shapes: outline(entry.b, side < 0 ? 270 : 90) }));
}
