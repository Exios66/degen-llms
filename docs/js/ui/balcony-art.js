/** What stands between you and the city on your balcony: a rail, a little table, and now and then an aeroplane. The city itself is ui/city-scene.js. */
import { circle, fade, glow, group, line, oval, path, rect, svg, times } from "./draw.js";

const W = 1200;

/** A flight on its way out over the city. Its paint and its lamps take their colours from the hour, in the style sheet. */
export const flight = () => svg(120, 60, "", `<g transform="translate(58 32) rotate(-9)">${path("M-34 0Q-30 -7 -14 -7H24Q34 -6 38 0Q34 5 24 5H-22Q-32 5 -34 0Z", "var(--skin)")}${path("M-4 0L-18 20H-8L14 2ZM-28 -4L-38 -18H-30L-18 -6Z", "var(--wing)")}${times(9, (i) => rect(-18 + i * 5, -3.5, 2.6, 2.6, "var(--pane)", 1))}<g class="balcony-plane__lamps">${group('<circle cx="-34" cy="0" r="2.4" fill="#ffffff"/><circle cx="-12" cy="19" r="2.4" fill="#ff4a4a"/>')}</g></g>`, "balcony-plane__art");

/**
 * The rail, and the little table with your smoke in the ashtray.
 * @param {number} left how much of it is left, 0 to 1
 */
export function balconyRail(left) {
  const length = 26 + left * 92;
  return svg(W, 240, fade("br-rail", "#d8a04a", "#6a4218") + fade("br-top", "#5a3a4a", "#241420") + glow("br-ember", "#ff8a3a", 0.95),
    rect(0, 44, W, 200, "#bfe6ff", 0, 'opacity=".07"') + times(5, (i) => path(`M${60 + i * 270} 240 L${130 + i * 270} 44h40L${100 + i * 270} 240Z`, "#fff", 'opacity=".05"')) + times(4, (i) => rect(146 + i * 300, 44, 10, 200, "#6a4218"))
    + rect(0, 24, W, 24, "url(#br-rail)", 6) + rect(0, 27, W, 4, "#ffe9b8", 2, 'opacity=".7"')
    + path("M760 180Q760 150 960 150T1160 180V240H760Z", "url(#br-top)") + oval(960, 176, 200, 28, "#6e4a58") + oval(960, 173, 190, 24, "#4a2c3c")
    + oval(930, 176, 78, 17, "#10202a") + path("M852 164Q852 190 930 194T1008 164Z", "#4a8a96") + oval(930, 164, 78, 17, "#8ed0d8") + oval(930, 164, 62, 12, "#24404a") + oval(930, 167, 40, 6, "#b8b0b4", 'opacity=".7"')
    + `<g transform="translate(962 152) rotate(-7)">${rect(-length, -6, length + 26, 12, "#fff6e6", 5)}${line(`M${-length + 8} -2H14`, "#d8c8b0", 1.4)}${rect(12, -6, 18, 12, "#e2ac4a", 4)}${rect(-length - 5, -5.5, 10, 11, "#8a8288", 4)}<g class="rail-ember">${circle(-length - 4, 0, 24, "url(#br-ember)")}${circle(-length - 4, 0, 5, left > 0 ? "#ff6a1f" : "#6a5a58")}</g></g>`
    + `<g transform="translate(1080 128)">${path("M-20 -34H20L15 34H-15Z", "#fff", 'opacity=".25"')}${path("M-18 -8H18L15 30H-15Z", "#c8702a", 'opacity=".9"')}${rect(-13, -4, 15, 15, "#ffe9c8", 3, 'opacity=".55" transform="rotate(12)"')}${path("M-20 -34H20L15 34H-15Z", "none", 'stroke="#fff" stroke-width="2" opacity=".7"')}</g>`
    + (left > 0 ? times(3, (i) => `<path class="rail-smoke" style="animation-delay:${i * -1.6}s" d="M${956 - length} 146q-16 -26 2 -48t-4 -56" fill="none" stroke="#e8e4f4" stroke-width="7" stroke-linecap="round"/>`) : ""), "balcony-rail");
}
