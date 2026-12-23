/** The Velvet Ledger's champagne tower and the money in the air. */
import { seeded } from "../gfx/hash.js";
import { circle, fade, glow, group, line, path, rect, svg, times } from "./draw.js";

const note = (x, y, turn, s = 1) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">${rect(-23, -11, 46, 22, "#4f9a62", 3)}${rect(-20, -8, 40, 16, "none", 2, 'stroke="#d5efc9" stroke-width="1.500"')}${circle(0, 0, 5.5, "#d5efc9")}</g>`;

/* The champagne tower: four rows of glasses that fill from the table up. */
const ROWS = 4;
const TOWER = { top: 26, base: 372, inside: 330 };
export const towerY = (level) => TOWER.base - 14 - level * TOWER.inside;
const glassesAt = (draw) => times(ROWS, (r) => times(r + 1, (i) => draw(200 + (i - r / 2) * 84, TOWER.top + r * 84)));
const bowl = (x, y, grow = 0) => `M${x - 38 - grow} ${y}H${x + 38 + grow}Q${x + 34 + grow} ${y + 38 + grow} ${x} ${y + 42 + grow}Q${x - 34 - grow} ${y + 38 + grow} ${x - 38 - grow} ${y}Z`;

/** @param {{ from: number, to: number, centre: number }} band where to stop, as shares of full */
export function champagneTower(band) {
  const y = towerY(band.centre);
  return svg(400, 400, fade("vt-gold", "#fff2b8", "#f0c04a") + glow("vt-glow", "#ffcf8a", 0.6) + `<clipPath id="vt-in">${glassesAt((x, gy) => `<path d="${bowl(x, gy + 4)}"/><path d="M${x - 3} ${gy + 44}h6v30h-6Z"/>`)}</clipPath>`,
    circle(200, 210, 210, "url(#vt-glow)") + rect(20, TOWER.base, 360, 12, "#e2ac4a", 6) + rect(40, TOWER.base + 12, 320, 16, "#7a1c46", 4)
    + rect(8, towerY(band.to), 384, towerY(band.from) - towerY(band.to), "#ffd98a", 8, 'opacity=".16"')
    + group(`<rect class="tower-fill" x="0" y="${TOWER.base}" width="400" height="400" fill="url(#vt-gold)"/>`, 'clip-path="url(#vt-in)"')
    + glassesAt((x, gy) => path(bowl(x, gy, 3), "#fff", 'opacity=".1"') + path(bowl(x, gy, 3), "none", 'stroke="#fff" stroke-width="2.200" opacity=".75"') + line(`M${x} ${gy + 46}V${gy + 76}M${x - 18} ${gy + 78}H${x + 18}`, "#fff", 2.6, 'opacity=".75"') + line(`M${x - 28} ${gy + 9}q4 18 14 25`, "#fff", 3, 'opacity=".55"'))
    + line(`M8 ${y}H392`, "#ffd98a", 4) + path(`M392 ${y}l-16 -10v20ZM8 ${y}l16 -10v20Z`, "#ffd98a"), "velvet-tower");
}

/** Banknotes to drift down over the room. Purely for show. */
export function notesInTheAir(count, seed) {
  const random = seeded(seed);
  const bill = svg(50, 26, "", note(25, 13, 0));
  return times(count, () => `<i style="left:${(random() * 100).toFixed(1)}%;animation-delay:${(random() * 1.8).toFixed(2)}s;animation-duration:${(2.4 + random() * 2).toFixed(2)}s;--turn:${Math.round(random() * 900 - 450)}deg;--drift:${Math.round(random() * 160 - 80)}px">${bill}</i>`);
}
