/** Small helpers for the drawn scenes: SVG shapes as strings, and scenes you can press. */
import { el } from "./shell.js";

const attrs = (extra) => (extra ? ` ${extra}` : "");

export const rect = (x, y, w, h, fill, rx = 0, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"${attrs(extra)}/>`;
export const circle = (x, y, r, fill, extra = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${attrs(extra)}/>`;
export const oval = (x, y, rx, ry, fill, extra = "") => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"${attrs(extra)}/>`;
export const path = (d, fill, extra = "") => `<path d="${d}" fill="${fill}"${attrs(extra)}/>`;
export const line = (d, stroke, width = 2, extra = "") => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${attrs(extra)}/>`;
export const words = (x, y, text, size, fill, extra = "") => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="middle" font-family="Marcellus, serif"${attrs(extra)}>${text}</text>`;
export const group = (content, extra = "") => `<g${attrs(extra)}>${content}</g>`;
export const times = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join("");

/** Top-to-bottom gradient. */
export const fade = (id, ...stops) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${colorStops(stops)}</linearGradient>`;
export const glow = (id, color, strength = 0.75) => `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${strength}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;

function colorStops(stops) {
  return stops.map((color, i) => `<stop offset="${(i / Math.max(1, stops.length - 1)).toFixed(2)}" stop-color="${color}"/>`).join("");
}

let drawn = 0;

/** A finished picture. Gradient names are made unique so pictures can share a page. */
export function svg(width, height, defs, content, className = "") {
  drawn += 1;
  const own = (text) => text.replace(/id="([\w-]+)"/g, `id="$1-${drawn}"`).replace(/url\(#([\w-]+)\)/g, `url(#$1-${drawn})`);
  return `<svg class="${className}" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${own(defs)}</defs>${own(content)}</svg>`;
}

/**
 * A drawn place with things in it you can press.
 * @param {string | Node[]} art SVG text, or layers already built
 * @param {{ label: string, x: number, y: number, note?: string, run: () => void, on?: boolean, below?: boolean }[]} spots
 *   positions are percentages of the picture
 */
export function scene(art, { label, spots = [], className = "", layers = [] } = {}) {
  return el("div", { className: `scene ${className}`.trim(), role: "group", "aria-label": label }, [
    el("div", { className: "scene__art", innerHTML: art }),
    ...layers,
    ...spots.map((spot) => el("button", {
      type: "button",
      className: `scene__spot${spot.on ? " is-on" : ""}`,
      style: `left:${spot.x}%;top:${spot.y}%`,
      onclick: spot.run,
    }, [el("span", { textContent: spot.label }), spot.note ? el("small", { textContent: spot.note }) : null])),
  ]);
}
