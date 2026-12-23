/** The Velvet Ledger: its stage, its corners, the champagne tower and the money in the air. */
import { seeded } from "../gfx/hash.js";
import { circle, fade, glow, group, line, oval, path, rect, svg, times, words } from "./draw.js";

const W = 600;
const H = 320;
const defs = () => fade("ve-wall", "#4a0f34", "#1a0614") + glow("ve-lamp", "#ffcf8a", 0.8) + glow("ve-pink", "#ff5fa0", 0.55) + '<linearGradient id="ve-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3d0" stop-opacity=".6"/><stop offset="1" stop-color="#fff3d0" stop-opacity="0"/></linearGradient>';
const curtain = (x, w, flip = 1) => `<g transform="translate(${x} 0) scale(${flip} 1)">${path(`M0 0H${w}Q${w * 0.95} 130 ${w * 0.45} 170Q${w * 0.3} 190 ${w * 0.42} 270H0Z`, "#a01f4c")}${times(5, (i) => line(`M${w * (0.14 + i * 0.18)} 0Q${w * (0.12 + i * 0.15)} 110 ${w * (0.06 + i * 0.08)} 176`, "#5c0f2c", 5, 'opacity=".5"'))}${oval(w * 0.36, 178, w * 0.17, 7, "#e2ac4a")}</g>`;
const stageBase = (inside) => rect(0, 0, W, H, "url(#ve-wall)") + times(13, (i) => rect(i * 48, 0, 26, 262, "#000", 0, 'opacity=".14"')) + path("M250 -10H350L470 270H130Z", "url(#ve-beam)") + oval(300, 262, 210, 26, "#ffe7b4", 'opacity=".3"') + inside + path("M0 262H600V320H0Z", "#3a1524") + rect(0, 262, 600, 6, "#e2ac4a") + times(12, (i) => circle(25 + i * 50, 288, 7, "#ffe0a0") + circle(25 + i * 50, 288, 16, "url(#ve-lamp)")) + curtain(0, 150) + curtain(600, 150, -1) + path("M0 0H600V22Q560 52 520 24Q480 54 440 24Q400 54 360 24Q320 54 280 24Q240 54 200 24Q160 54 120 24Q80 54 40 24Q20 44 0 24Z", "#7d1639") + line("M0 23Q20 44 40 24Q80 54 120 24Q160 54 200 24Q240 54 280 24Q320 54 360 24Q400 54 440 24Q480 54 520 24Q560 52 600 22", "#e2ac4a", 3);
const microphone = (x, y) => line(`M${x} ${y}V262`, "#c4ccd6", 4) + oval(x, 263, 26, 6, "#8f9aa6") + rect(x - 8, y - 32, 16, 26, "#e9eef4", 8) + line(`M${x - 8} ${y - 26}h16M${x - 8} ${y - 19}h16M${x - 8} ${y - 12}h16`, "#7a8694", 1.8) + rect(x - 5, y - 8, 10, 12, "#8f9aa6", 2);

const ACTS = {
  trio: () => path("M176 178Q176 150 236 150H300Q318 150 318 172V204H176Z", "#17101c") + path("M180 150Q214 96 318 112V150Z", "#241a2b") + line("M250 150L292 118", "#c9963f", 3) + rect(176, 196, 142, 12, "#fffaf0", 2) + times(13, (i) => rect(183 + i * 10.4, 196, 5, 7, "#17101c")) + line("M188 208V260M306 208V260", "#17101c", 7)
    + `<g transform="translate(372 190) rotate(9)">${rect(-4, -120, 8, 92, "#4a2412")}${path("M0 -34Q-30 -32 -27 -6Q-25 8 -35 24Q-42 66 0 70Q42 66 35 24Q25 8 27 -6Q30 -32 0 -34Z", "#a8541f")}${line("M-14 6q-6 12 0 24M14 6q6 12 0 24", "#3a170a", 3)}${line("M-3 -112V58M3 -112V58", "#f6e6c0", 1.2)}</g>`
    + circle(444, 226, 34, "#c8324e") + circle(444, 226, 27, "#fff2dc") + words(444, 232, "TLE", 17, "#7a1c46") + rect(406, 184, 36, 18, "#e8e0ec", 3) + oval(488, 168, 30, 6, "#e2ac4a", 'transform="rotate(-10 488 168)"') + line("M488 170V260", "#8f9aa6", 3),
  comic: () => rect(190, 60, 220, 202, "#7a3524") + times(9, (r) => times(6, (i) => rect(192 + i * 37 - (r % 2) * 18, 63 + r * 22, 34, 18, (i + r) % 3 ? "#93452e" : "#a5553a", 2))) + microphone(286, 150) + rect(330, 196, 46, 9, "#c98a52", 4) + line("M337 205L330 262M369 205L376 262M334 236H372", "#8a5a35", 5) + path("M344 172h14l-2 24h-10Z", "#dff2f6", 'opacity=".9"') + rect(345, 182, 12, 13, "#9ad4e2"),
  magician: () => rect(240, 206, 120, 56, "#7a1c46", 4) + path("M232 200H368V212Q352 224 334 212Q316 224 300 212Q282 224 266 212Q248 224 232 212Z", "#e2ac4a") + path("M268 200L262 138H330L324 200Z", "#17101c") + rect(246, 194, 100, 9, "#241a2b", 4) + rect(264, 178, 64, 12, "#c8324e") + path("M290 138q-26 -44 -4 -58q4 14 20 10q22 -12 40 4q-16 4 -20 18q4 16 -10 26Z", "#fffaf0") + circle(286, 88, 2.4, "#17101c") + path("M280 90l-9 3 9 3Z", "#ff9a2e") + times(5, (i) => `<g transform="translate(${392 + i * 15} ${176 - Math.sin(i * 0.8) * 34}) rotate(${-26 + i * 14})">${rect(-12, -17, 24, 34, "#fffaf0", 3)}${path("M0 -8l6 8 -6 8 -6 -8Z", i % 2 ? "#17101c" : "#c8102e")}</g>`) + times(7, (i) => path(`M${206 + ((i * 53) % 190)} ${70 + ((i * 37) % 90)}l3 -9 3 9 9 3 -9 3 -3 9 -3 -9 -9 -3Z`, "#ffe08a")),
  singer: () => microphone(300, 146) + times(3, (i) => line(`M${226 + i * 14} 262Q${220 + i * 10} 230 ${206 + i * 24} 206`, "#3f8a3c", 4) + circle(206 + i * 24, 200, 13, "#c8102e") + line(`M${200 + i * 24} 200q6 -9 12 0q-4 7 -8 2`, "#7a0a1c", 2.4)) + path("M200 262q24 -20 62 0Z", "#fff0cd") + rect(366, 196, 60, 66, "#5c0f2c", 6) + path("M360 192h72l-6 14h-60Z", "#e2ac4a") + circle(396, 178, 15, "url(#ve-lamp)") + rect(388, 172, 16, 20, "#fff3d8", 2) + path("M396 172q-6 -9 0 -18q6 9 0 18Z", "#ffb52e"),
};

/** @param {string} actId one of CLUB_ACTS */
export const stageScene = (actId) => svg(W, H, defs(), stageBase(ACTS[actId]()));

const note = (x, y, turn, s = 1) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">${rect(-23, -11, 46, 22, "#4f9a62", 3)}${rect(-20, -8, 40, 16, "none", 2, 'stroke="#d5efc9" stroke-width="1.500"')}${circle(0, 0, 5.5, "#d5efc9")}</g>`;

const CORNERS = {
  rain: () => stageBase(times(16, (i) => note(180 + (i % 4) * 76 + ((i * 29) % 34), 72 + Math.floor(i / 4) * 44 + ((i * 37) % 26), (i * 67) % 180, 0.8 + (i % 3) * 0.16)) + times(6, (i) => circle(190 + i * 44, 252 - (i % 2) * 6, 10, "#e2ac4a") + circle(190 + i * 44, 252 - (i % 2) * 6, 6, "none", 'stroke="#8a5a14" stroke-width="1.500"'))),
  people: () => rect(0, 0, W, H, "url(#ve-wall)") + circle(300, 110, 190, "url(#ve-lamp)") + path("M60 140Q60 84 120 84H480Q540 84 540 140V290H60Z", "#8c1c46") + times(9, (i) => line(`M${96 + i * 51} 96V214`, "#5c0f2c", 5)) + times(8, (i) => circle(121 + i * 51, 140, 4.5, "#e2ac4a")) + rect(60, 214, 480, 80, "#a8285a", 18) + oval(300, 262, 170, 26, "#241018") + oval(300, 257, 170, 26, "#5a2a1c") + line("M300 20V66", "#e2ac4a", 3) + path("M262 92q0 -28 38 -28t38 28Z", "#e2ac4a") + oval(300, 92, 38, 7, "#fff0c0")
    + [[232, "#c8324e"], [368, "#e2ac4a"]].map(([x, tone]) => path(`M${x - 24} 196H${x + 24}L${x} 226Z`, "#fff", 'opacity=".28"') + path(`M${x - 18} 201H${x + 18}L${x} 222Z`, tone) + line(`M${x} 226V250`, "#fff", 3, 'opacity=".7"') + oval(x, 252, 16, 4, "#fff", 'opacity=".5"')).join("") + rect(290, 224, 20, 28, "#fff3d8", 3) + path("M300 224q-7 -10 0 -20q7 10 0 20Z", "#ffb52e"),
  games: () => rect(0, 0, W, H, "#0f3a34") + circle(300, 150, 250, "url(#ve-lamp)", 'opacity=".55"') + path("M-20 320Q300 170 620 320V-10H-20Z", "#14594e") + line("M-20 300Q300 150 620 300", "#e2ac4a", 4) + times(4, (r) => times(r + 1, (i) => `<g transform="translate(${156 + (i - r / 2) * 48} ${74 + r * 44})">${path("M-20 0H20Q18 18 0 20Q-18 18 -20 0Z", "#ffe08a", 'opacity=".92"')}${path("M-22 -4H22Q20 20 0 22Q-20 20 -22 -4Z", "none", 'stroke="#fff" stroke-width="2" opacity=".8"')}${line("M0 22V38M-10 39H10", "#fff", 2.2, 'opacity=".8"')}</g>`)) + [[372, 164, -13, "A", "#c8102e"], [442, 156, 9, "7", "#241018"]].map(([x, y, turn, rank, tone]) => `<g transform="translate(${x} ${y}) rotate(${turn})">${rect(-38, -54, 76, 108, "#fffaf0", 8)}${words(0, 16, rank, 48, tone)}</g>`).join(""),
  ledger: () => rect(0, 0, W, H, "url(#ve-wall)") + circle(430, 80, 170, "url(#ve-lamp)") + path("M0 236H600V320H0Z", "#4a2414") + rect(0, 236, 600, 6, "#8a4a26") + `<g transform="translate(290 200) rotate(-4)">${path("M-190 40L-170 -78Q-90 -100 0 -72Q90 -100 170 -78L190 40Q90 18 0 44Q-90 18 -190 40Z", "#7a1c46")}${path("M-176 28L-158 -80Q-84 -98 0 -70V34Q-84 8 -176 28Z", "#fff6e2")}${path("M176 28L158 -80Q84 -98 0 -70V34Q84 8 176 28Z", "#fbeccc")}${times(5, (i) => line(`M${-142 - i * 3} ${-58 + i * 17}Q-80 ${-72 + i * 17} -22 ${-52 + i * 17}`, "#b89a78", 2.6) + line(`M22 ${-52 + i * 17}Q80 ${-72 + i * 17} ${142 + i * 3} ${-58 + i * 17}`, "#b89a78", 2.6))}${line("M30 -18Q84 -38 146 -24M30 -13Q84 -33 146 -19", "#c8102e", 3)}</g>` + `<g transform="translate(470 218) rotate(34)">${rect(-5, -92, 10, 96, "#17101c", 5)}${rect(-5, -20, 10, 5, "#e2ac4a")}${path("M-5 4H5L0 20Z", "#e2ac4a")}</g>`,
};
/** @param {"rain" | "people" | "games" | "ledger"} id */
export const velvetScene = (id) => svg(W, H, defs(), CORNERS[id]());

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
