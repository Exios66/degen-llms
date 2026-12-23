/** The Velvet Ledger's champagne tower and the money in the air. */
import { seeded } from "../gfx/hash.js";
import { circle, glow, group, line, path, rect, svg, times } from "./draw.js";
import { stillUrl } from "./table-stills.js";

const note = (x, y, turn, s = 1) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">${rect(-23, -11, 46, 22, "#4f9a62", 3)}${rect(-20, -8, 40, 16, "none", 2, 'stroke="#d5efc9" stroke-width="1.500"')}${circle(0, 0, 5.5, "#d5efc9")}</g>`;

/* The champagne tower: two pictures of the same glasses, the filled one uncovered from the tray up. */
const TOWER = { width: 400, height: 440, top: 28, base: 352 };
const BOTTLE = { width: 176, height: 120, mouth: [28, 92] };
export const towerY = (level) => TOWER.base - level * (TOWER.base - TOWER.top);
const still = (id) => `<image href="${stillUrl(id)}" width="${TOWER.width}" height="${TOWER.height}"`;

/** @param {{ from: number, to: number, centre: number }} band where to stop, as shares of full */
export function champagneTower(band) {
  const y = towerY(band.centre);
  const { width, height } = TOWER;
  const [mx, my] = BOTTLE.mouth;
  return svg(width, height + 74, glow("vt-glow", "#ffcf8a", 0.55) + `<linearGradient id="vt-line"><stop offset="0" stop-color="#ffd98a"/><stop offset=".12" stop-color="#ffd98a" stop-opacity=".55"/><stop offset=".88" stop-color="#ffd98a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd98a"/></linearGradient>`
    + `<clipPath id="vt-full"><rect class="tower-fill" width="${width}" height="${height}"/></clipPath><clipPath id="vt-empty"><rect class="tower-rest" width="${width}" height="${height}"/></clipPath>`,
    group(circle(200, 200, 215, "url(#vt-glow)")
      + rect(6, towerY(band.to), width - 12, towerY(band.from) - towerY(band.to), "#ffd98a", 8, 'opacity=".2"')
      + `${still("tower-empty")} clip-path="url(#vt-empty)"/>${still("tower-full")} clip-path="url(#vt-full)"/>`
      + rect(8, y - 1.5, width - 16, 3, "url(#vt-line)", 1.5) + path(`M${width - 4} ${y}l-16 -10v20ZM4 ${y}l16 -10v20Z`, "#ffd98a")
      + group(line(`M200 ${my - 64}V${TOWER.top + 8}`, "#ffe39a", 3.4, 'opacity=".9"') + `<image href="${stillUrl("pour-prosecco")}" x="${200 - mx}" y="${-64}" width="${BOTTLE.width}" height="${BOTTLE.height}"/>`, 'class="tower-pour"'), 'transform="translate(0 74)"'), "velvet-tower");
}

/**
 * @param {ParentNode} root holds the tower
 * @param {number} level 0 to 1
 * @param {boolean} pouring whether the bottle is tipped over the top glass
 */
export function showTower(root, level, pouring) {
  const tower = root.querySelector(".velvet-tower");
  const y = towerY(level);
  tower.dataset.level = level.toFixed(3);
  tower.classList.toggle("is-pouring", pouring);
  tower.querySelector(".tower-fill").setAttribute("y", y.toFixed(1));
  tower.querySelector(".tower-rest").setAttribute("y", (y - TOWER.height).toFixed(1));
}

/** Banknotes to drift down over the room. Purely for show. */
export function notesInTheAir(count, seed) {
  const random = seeded(seed);
  const bill = svg(50, 26, "", note(25, 13, 0));
  return times(count, () => `<i style="left:${(random() * 100).toFixed(1)}%;animation-delay:${(random() * 1.8).toFixed(2)}s;animation-duration:${(2.4 + random() * 2).toFixed(2)}s;--turn:${Math.round(random() * 900 - 450)}deg;--drift:${Math.round(random() * 160 - 80)}px">${bill}</i>`);
}
