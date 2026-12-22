/** Every plate on the resort's menus, drawn to sit on a table: a plate, the food on it, and bites out of it. */
import { circle, fade, group, line, oval, path, rect, svg, times } from "./draw.js";
import { DRINKS, drinkArt } from "./drink-art.js";

const plate = (tone = "#fffdf8", ring = "#e2ac4a") => oval(150, 146, 134, 44, "#000", 'opacity=".28"') + oval(150, 136, 130, 46, "url(#ds-plate)") + oval(150, 133, 130, 45, tone) + oval(150, 134, 112, 37, "none", `stroke="${ring}" stroke-width="2.500"`) + oval(150, 135, 94, 29, "#efe4d6") + oval(150, 137, 92, 27, tone);
const board = () => oval(150, 150, 134, 38, "#000", 'opacity=".28"') + path("M24 128Q24 104 60 104H240Q276 104 276 128V142Q276 160 240 160H60Q24 160 24 142Z", "#8a5130") + path("M24 126Q24 102 60 102H240Q276 102 276 126Q276 146 240 146H60Q24 146 24 126Z", "#b87845") + line("M52 114H210M80 124H248M58 135H190", "#8a5130", 2, 'opacity=".5"');
const herbs = (spots, tone = "#5fae4a") => spots.map(([x, y, turn = 0]) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="2.600" fill="${tone}" transform="rotate(${turn} ${x} ${y})"/>`).join("");
const dots = (tone, r, spots) => spots.map(([x, y]) => circle(x, y, r, tone)).join("");
const lemon = (x, y, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn})">${path("M-15 0A15 15 0 0 1 15 0Z", "#f3c62c")}${path("M-11.500 0A11.500 11.500 0 0 1 11.500 0Z", "#fff3a8")}${line("M0 0V-10M0 0L-8 -7M0 0L8 -7", "#f3c62c", 1.6)}</g>`;
const marks = (x, y, n, gap = 17) => times(n, (i) => line(`M${x + i * gap} ${y}l-13 26`, "#4a1d10", 4.5, 'opacity=".75"'));
const shine = (d) => line(d, "#fff", 4, 'opacity=".38"');

const DISHES = {
  aur_amuse: () => [plate(),
    [[86, 130, "#2f7a5a", "#f2f6ea"], [150, 124, "#c8324e", "#ffe6c0"], [214, 130, "#e2873a", "#fff3da"]].map(([x, y, tone, cream]) => oval(x, y + 12, 23, 8, "#000", 'opacity=".16"') + path(`M${x - 21} ${y}q0 16 21 16t21 -16Z`, "#c98f56") + oval(x, y, 21, 8, "#e6b57c") + path(`M${x - 14} ${y - 1}q2 -20 14 -20t14 20Z`, cream) + circle(x, y - 22, 6, tone) + circle(x - 2, y - 24, 1.8, "#fff", 'opacity=".7"') + herbs([[x + 9, y - 14, -40]])).join("")],
  aur_tasting: () => [plate("#fffdf8", "#8c2f5c"),
    path("M70 140q24 -14 52 -4t74 -8 40 10", "none", 'stroke="#8e1430" stroke-width="7" stroke-linecap="round" opacity=".85"')
      + path("M100 128q-2 -26 26 -26t30 22q0 14 -28 14t-28 -10Z", "#7a2a1c") + path("M104 124q0 -20 22 -20t26 18q-22 -6 -48 2Z", "#c4574a") + oval(127, 118, 17, 7, "#e88474")
      + times(5, (i) => `<g transform="rotate(${-34 + i * 13} 186 134)">${rect(183, 88, 6, 42, i % 2 ? "#5fae4a" : "#7cc462", 3)}${oval(186, 88, 4.6, 7, "#3f8a3c")}</g>`) + oval(186, 130, 17, 6, "#f2dcc0")
      + dots("#ffb347", 5, [[82, 120], [222, 126], [210, 146]]) + dots("#f7a0c6", 3.4, [[94, 146], [228, 138], [160, 150]]) + herbs([[118, 104, 20], [134, 102, -20], [70, 132, 40]])],
  aur_steak: () => [plate(),
    path("M74 132q-6 -34 46 -38t88 14 16 38 -72 16 -78 -30Z", "#3e170e") + path("M76 126q-4 -30 44 -33t84 13 14 33 -68 13 -74 -26Z", "#8a3a20") + marks(112, 100, 6) + shine("M96 108q18 -10 40 -10")
      + path("M176 104q16 4 28 14", "none", 'stroke="#f6d9b0" stroke-width="7" stroke-linecap="round"') + line("M96 118q30 -24 62 -22", "#5fae4a", 3) + herbs([[104, 110, -50], [114, 103, 20], [126, 100, -40], [138, 95, 30], [150, 98, -30]])
      + rect(140, 102, 24, 13, "#ffe89a", 4) + rect(140, 102, 24, 5, "#fff6cc", 2.5) + circle(228, 132, 13, "#c8323e") + circle(212, 142, 11, "#e0483a") + circle(224, 128, 3, "#fff", 'opacity=".6"')],
  aur_dessert: () => [plate("#fffdf8", "#5a2c14"),
    path("M72 146q40 14 78 8t82 -8", "none", 'stroke="#4a2010" stroke-width="8" stroke-linecap="round" opacity=".8"') + circle(150, 100, 42, "#5a2a14") + circle(150, 98, 41, "url(#ds-choc)") + path("M126 66q24 -14 48 0q4 18 -4 30q-6 -14 -14 2q-8 -12 -14 6q-14 -12 -16 -38Z", "#e2a03a") + path("M130 66q20 -11 40 0", "none", 'stroke="#ffe0a0" stroke-width="4" stroke-linecap="round"')
      + `<g transform="translate(150 54)">${times(5, (i) => `<path d="M0 0l0 -11" stroke="#e2ac4a" stroke-width="5" stroke-linecap="round" transform="rotate(${-60 + i * 30})"/>`)}</g>` + dots("#c8102e", 6, [[92, 136], [206, 140], [216, 128]]) + dots("#ff8a98", 2, [[90, 134], [204, 138], [214, 126]]) + herbs([[102, 130, -30], [198, 130, 20]])],
  bg_guacamole: () => [board(),
    times(7, (i) => `<path d="M${50 + i * 9} ${118 - (i % 3) * 9}l26 -34 14 38Z" fill="${i % 2 ? "#f5c45a" : "#e8a93c"}" transform="rotate(${-26 + i * 11} ${62 + i * 9} 104)"/>`)
      + path("M112 96H232Q230 146 172 148Q114 146 112 96Z", "#4a4650") + oval(172, 96, 60, 17, "#6a6672") + oval(172, 95, 53, 14, "#4f8a34") + path("M124 94q12 -16 28 -9t30 -4 34 13q-10 14 -46 14t-46 -14Z", "#8cc04e") + dots("#e0483a", 5, [[150, 88], [184, 92], [200, 86], [166, 96]]) + dots("#fffaf0", 3, [[158, 82], [176, 84], [194, 96], [142, 94]]) + herbs([[170, 88, 30], [188, 82, -30], [148, 98, 10]], "#2f7a34") + lemon(238, 128, -10)],
  bg_ceviche: () => [plate("#fffdf8", "#34a3bf"),
    [[86, "#ffb8a0", "#ff8f70"], [150, "#ffe2c8", "#ffb070"], [214, "#ff9aa8", "#e85a72"]].map(([x, a, b], k) => path(`M${x - 25} 104H${x + 25}L${x + 15} 146H${x - 15}Z`, "#cfeff2", 'opacity=".75"') + path(`M${x - 23} 108H${x + 23}L${x + 14} 143H${x - 14}Z`, a) + times(6, (i) => rect(x - 18 + ((i * 13) % 32), 96 + ((i * 7) % 16), 12, 11, i % 2 ? b : "#fff5ec", 4)) + times(3, (i) => line(`M${x - 16 + i * 13} 98q7 -10 13 0`, "#b8327a", 2.4)) + oval(x, 104, 25, 6, "none", 'stroke="#fff" stroke-width="2" opacity=".8"') + herbs([[x - 6, 94, -30], [x + 8, 92, 30]]) + (k === 1 ? lemon(x + 14, 96, 24) : "")).join("")],
  bg_brunch: () => [plate("#fffdf8", "#f0803a"),
    path("M58 132q4 -22 40 -24t42 18 -26 26 -56 -20Z", "#fffefa") + circle(98, 124, 13, "#ffb52e") + circle(94, 120, 4, "#fff", 'opacity=".7"')
      + times(3, (i) => oval(196, 134 - i * 9, 42, 12, i % 2 ? "#e0a050" : "#f0bd70") + oval(196, 131 - i * 9, 42, 11, "#ffd894")) + path("M172 110q12 -8 28 -6t26 8q-2 12 -8 24q-6 2 -6 -8q-8 -8 -14 6q-6 0 -6 -12q-14 0 -20 -12Z", "#b8601c") + rect(188, 98, 18, 10, "#fff0a0", 3)
      + line("M116 146q12 -8 24 0t26 0", "#c8432e", 9) + line("M118 146q12 -8 24 0t24 0", "#ffb8a0", 3) + dots("#e8274b", 7, [[142, 116], [154, 124]]) + herbs([[150, 112, -40], [110, 108, 20], [80, 140, 10]])],
  bg_enchiladas: () => [plate("#fffdf8", "#d8402a"),
    times(3, (i) => `<g transform="translate(${88 + i * 42} ${128 - (i % 2) * 2}) rotate(-14)">${rect(-17, -30, 38, 56, "#a86a2c", 17)}${rect(-19, -33, 38, 56, "#e8ae5c", 17)}</g>`)
      + path("M66 122q8 -20 34 -14t38 -8 46 6 46 12q2 14 -18 14t-26 8 -40 -2 -38 4 -42 -20Z", "#7fb24a") + path("M84 114q18 -8 34 0t38 -6 48 8", "none", 'stroke="#fff8e4" stroke-width="7" stroke-linecap="round"') + path("M82 130q24 -8 44 0t44 -6 42 2", "none", 'stroke="#ffe08a" stroke-width="6" stroke-linecap="round"')
      + times(4, (i) => circle(104 + i * 30, 118 + (i % 2) * 8, 7, "none", 'stroke="#c44a8a" stroke-width="2.400"')) + herbs([[96, 112, 10], [132, 126, -30], [170, 110, 40], [198, 126, 0], [150, 120, 80]], "#2f7a34")],
  ss_oysters: () => [oval(150, 150, 134, 38, "#000", 'opacity=".28"') + path("M28 116H272L250 154Q150 172 50 154Z", "#aeb8c2") + oval(150, 116, 122, 34, "#d8e0e8") + times(24, (i) => rect(46 + ((i * 47) % 200), 98 + ((i * 17) % 34), 15, 12, "#f4fcff", 3, `opacity=".85" transform="rotate(${i * 33} ${52 + ((i * 47) % 200)} ${104 + ((i * 17) % 34)})"`)),
    [[78, 112, -30], [118, 100, -12], [162, 98, 8], [206, 108, 26], [98, 134, -20], [146, 128, 4], [194, 134, 20]].map(([x, y, turn]) => `<g transform="translate(${x} ${y}) rotate(${turn})">${oval(0, 2, 24, 14, "#6a7280")}${oval(0, 0, 22, 12, "#e4e0ea")}${oval(-1, 1, 15, 8, "#bcb2a8")}${oval(-3, 0, 9, 4.5, "#f2ece0")}${circle(8, 1, 2.6, "#fff")}</g>`).join("") + lemon(236, 124, 12) + lemon(60, 126, -20)],
  ss_wagyu: () => [plate("#262230", "#e2ac4a"),
    times(6, (i) => `<g transform="translate(${86 + i * 23} ${126 - Math.abs(2.5 - i) * -2.4}) rotate(${-12 + i * 3})">${rect(-15, -29, 27, 50, "#54200f", 7)}${rect(-10, -25, 19, 42, "#e2566a", 5)}${line("M-6 -18q6 8 2 16t4 18M4 -20q-6 10 0 18", "#ffd9d2", 2.2)}</g>`)
      + path("M62 150q36 10 80 6", "none", 'stroke="#ffb347" stroke-width="5" stroke-linecap="round"') + dots("#fff", 1.9, [[100, 104], [124, 98], [148, 100], [170, 98], [196, 106]]) + oval(224, 146, 16, 6, "#7cc462") + oval(224, 142, 11, 6, "#a4dc7c") + herbs([[74, 140, 20], [214, 132, -40]])],
  ss_prime: () => [plate(),
    path("M196 104q34 -22 58 -34 12 -2 12 10t-14 10q-22 14 -42 34Z", "#f4ead4") + path("M66 134q-8 -38 50 -42t96 12 16 42 -80 18 -82 -30Z", "#38140c") + path("M68 128q-6 -34 48 -37t92 12 14 36 -76 15 -78 -26Z", "#93401f") + marks(108, 98, 6, 18) + shine("M88 110q18 -12 42 -12") + path("M196 112q12 10 12 24", "none", 'stroke="#f6d9b0" stroke-width="7" stroke-linecap="round"')
      + line("M100 134q34 8 70 2", "#4a7a3a", 3) + herbs([[106, 130, 30], [120, 138, -20], [136, 132, 30], [152, 138, -20]]) + circle(82, 150, 8, "#f6e6c4") + circle(98, 153, 7, "#ecd6a8")],
  ss_fries: () => [plate("#fffdf8", "#2a1a12"),
    times(20, (i) => `<rect x="${96 + (i * 29) % 98}" y="${52 + (i * 13) % 32}" width="10" height="66" rx="3" fill="${["#f5c45a", "#e8a93c", "#ffd680"][i % 3]}" transform="rotate(${-24 + (i * 17) % 48} ${100 + (i * 29) % 98} 116)"/>`) + path("M100 98H200L188 150Q150 158 112 150Z", "#c4ccd6") + path("M100 98H200L198 108H102Z", "#eef3f7") + line("M116 110L122 146M134 112L137 150M184 110L178 146M166 112L163 150", "#8f9aa6", 2) + herbs([[126, 78, 20], [152, 62, -30], [176, 82, 40], [140, 96, 0]], "#3f8a3c") + oval(232, 140, 22, 9, "#fffdf8") + oval(232, 138, 17, 6, "#c8323e")],
  ss_cheesecake: () => [plate("#fffdf8", "#8a5a35"),
    path("M88 118L206 98 222 116 218 146 96 150Z", "#f4d79a") + path("M96 122L222 116 218 146 98 150Z", "#fff0c4") + path("M84 112Q140 88 206 92L224 112Q160 108 94 126Z", "#5e2c12") + path("M94 112Q146 94 202 97", "none", 'stroke="#a86030" stroke-width="5" stroke-linecap="round"') + line("M100 138Q160 130 216 130", "#f2d69c", 3) + dots("#c8102e", 7, [[82, 146], [70, 136]]) + dots("#5a3a9a", 6, [[232, 138], [226, 150]]) + dots("#fff", 1.8, [[80, 143], [68, 133], [230, 136]]) + herbs([[78, 126, -40], [238, 126, 30]])],
};

const BITES = [[212, 106, 36], [92, 112, 40], [156, 132, 46]];

/** @param {string} id @param {number} bites how many bites are out of it, 0 to 4; at 4 the plate is empty */
export function dishArt(id, bites = 0) {
  if (DRINKS[id]) return drinkArt(id, { level: 1 - bites / 4 });
  const [base, food] = DISHES[id]();
  const eaten = bites < 4 ? BITES.slice(0, bites).map(([x, y, r]) => circle(x, y, r, "#000") + circle(x - r * 0.8, y + 6, r * 0.5, "#000") + circle(x + r * 0.7, y + 10, r * 0.5, "#000")).join("") : "";
  const crumbs = bites ? times(bites * 3, (i) => circle(96 + ((i * 37) % 110), 126 + ((i * 11) % 24), 1.8 + (i % 2), "#b8763c", 'opacity=".8"')) : "";
  return svg(300, 200, fade("ds-plate", "#e8dccb", "#b9a892") + '<radialGradient id="ds-choc" cx="0.36" cy="0.3" r="0.8"><stop offset="0" stop-color="#a8623a"/><stop offset="1" stop-color="#3e1a0c"/></radialGradient>' + (eaten ? `<mask id="ds-bite">${rect(0, 0, 300, 200, "#fff")}${eaten}</mask>` : ""),
    base + crumbs + (bites < 4 ? group(food, eaten ? 'mask="url(#ds-bite)"' : "") : ""), "dish-art");
}
