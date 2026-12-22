/** Drawn scenes for the pool deck. Every scene is 1200 by 640 and keeps its action inside the middle 640. */
import { seeded } from "../gfx/hash.js";
import { circle, fade, glow, group, line, oval, path, rect, svg, times, words } from "./draw.js";

const W = 1200;
const H = 640;
const at = (x, y, s, art) => `<g transform="translate(${x} ${y}) scale(${s})">${art}</g>`;

function palm(x, y, s = 1, lean = 0, dark = false) {
  const leaf = (angle, length, tone) => `<path d="M0 0Q${length * 0.45} ${-length * 0.5} ${length} ${-length * 0.02}Q${length * 0.55} ${-length * 0.2} 0 0" fill="${tone}" transform="rotate(${angle})"/>`;
  const [front, back, bark] = dark ? ["#1d3b4a", "#142c3a", "#2a1c2e"] : ["#2f9168", "#1c6a54", "#8a5a35"];
  return at(x, y, s, `${path(`M-9 0Q${lean * 0.4 - 6} -120 ${lean - 6} -230h12Q${lean * 0.4 + 10} -120 11 0Z`, bark)}
    ${times(7, (i) => line(`M${lean * 0.09 * i - 8 + i * 0.5} ${-28 - i * 28}q9 5 17 0`, dark ? "#1c1220" : "#6b4125", 2.5))}
    <g transform="translate(${lean} -232)">${[-172, -146, -118, -88, -58, -30, -6].map((a, i) => leaf(a, 104 + (i % 3) * 16, back)).join("")}${[-160, -130, -100, -72, -44, -18].map((a, i) => leaf(a, 88 + (i % 2) * 20, front)).join("")}${circle(-7, 4, 7, "#7a4a22")}${circle(6, 6, 7, "#6b3f1c")}</g>`);
}

/** The gold hotel behind everything. */
function hotel(y, tone = "#d99a48", lit = "#fff0cd", shade = "#a8672f") {
  const wing = (x, w, h) => rect(x, y - h, w, h, tone) + rect(x, y - h, w, 10, shade)
    + times(Math.floor(h / 30) * Math.floor((w - 16) / 24), (i) => {
      const cols = Math.floor((w - 16) / 24);
      return rect(x + 13 + (i % cols) * 24, y - h + 22 + Math.floor(i / cols) * 30, 13, 17, (i * 7) % 5 ? lit : shade, 2, 'opacity=".75"');
    });
  return wing(130, 300, 190) + wing(770, 300, 190) + wing(420, 360, 250) + path(`M400 ${y - 250} 600 ${y - 312} 800 ${y - 250}Z`, shade) + circle(600, y - 272, 15, lit);
}

const clouds = (tone) => times(4, (i) => group(oval(0, 0, 90, 13, tone) + oval(34, -10, 48, 12, tone) + oval(-36, -7, 40, 10, tone), `transform="translate(${130 + i * 310} ${66 + (i % 2) * 44})" opacity="${0.5 - (i % 2) * 0.18}"`));

const DAY = ["#3f7fc4", "#86c5e2", "#ffe2b0"];
const DUSK = ["#2b1c5a", "#8d3f7e", "#ff9560", "#ffd08a"];
const NIGHT = ["#0d0a26", "#2a1350", "#5b1f63"];

const ripples = (y0, y1, tone, count = 26, seed = 7) => {
  const random = seeded(seed);
  return times(count, () => {
    const x = random() * W;
    const y = y0 + random() * (y1 - y0);
    const w = 24 + random() * 60;
    return line(`M${x.toFixed(0)} ${y.toFixed(0)}q${(w / 4).toFixed(0)} -5 ${(w / 2).toFixed(0)} 0t${(w / 2).toFixed(0)} 0`, tone, 2.4, `opacity="${(0.25 + random() * 0.4).toFixed(2)}"`);
  });
};

const lounger = (x, y, s, tone) => at(x, y, s, `${oval(48, 34, 66, 6, "#000", 'opacity=".18"')}${path("M0 20h72l30-34 8 6-30 40H0Z", tone)}${path("M0 20h72v7H0Z", "#fff", 'opacity=".45"')}${rect(8, 27, 5, 12, "#7a4a2c")}${rect(74, 27, 5, 12, "#7a4a2c")}`);
const parasol = (x, y, s, a, b) => at(x, y, s, `${rect(-3, -120, 6, 124, "#f1e3cd")}${path("M-86 -112Q0 -190 86 -112Z", a)}${path("M-44 -128Q-24 -160 0 -168Q0 -140 -16 -112H-50Z", b)}${path("M44 -128Q24 -160 0 -168Q0 -140 16 -112H50Z", b)}`);

/** A guest in the resort's toy style, sitting in a rubber ring. */
const floater = (ring, skin, hair) => `${oval(0, 26, 62, 15, "#0d5f78", 'opacity=".35"')}${path("M-26 14Q-28 -26 0 -28T26 14Z", "#ff7a5c")}${circle(0, -48, 23, skin)}${path("M-24 -48Q-22 -76 0 -76T24 -48Q12 -60 -4 -60T-24 -48Z", hair)}${circle(-8, -46, 2.8, "#1c1420")}${circle(9, -46, 2.8, "#1c1420")}${line("M-6 -38q7 6 14 0", "#a0423a", 2.4)}${line("M-24 -10Q-52 -22 -58 -44M24 -10Q50 -24 60 -42", skin, 10)}${oval(0, 16, 58, 18, ring)}${oval(0, 11, 30, 8, "#ff7a5c")}${[-46, -16, 18, 46].map((x) => path(`M${x - 6} ${28 - Math.abs(x) / 9}l4 -20h9l2 21Z`, "#fff", 'opacity=".8"')).join("")}`;

/** The wave machine. `.wave-crest` and `.wave-rider` are moved by the game. */
export function waveScene() {
  const crest = path("M-420 250C-250 240 -190 40 -40 -6C20 -24 78 -6 92 40C98 66 80 84 58 78C70 60 58 38 34 42C-6 50 -14 130 60 250Z", "url(#wv-face)")
    + path("M-300 238C-170 210 -130 70 -30 20C-70 90 -70 170 -30 250Z", "#fff", 'opacity=".12"')
    + line("M-40 -6C20 -24 78 -6 92 40C98 66 80 84 58 78", "#fffaf0", 15) + line("M-210 116C-160 60 -110 16 -40 -6", "#fffaf0", 9, 'opacity=".85"')
    + [[96, 48, 13], [76, 84, 11], [104, 74, 8], [54, -12, 12], [118, 54, 6], [90, 100, 6], [26, -20, 9]].map(([x, y, r]) => circle(x, y, r, "#fffaf0")).join("");
  return svg(W, H, fade("wv-sky", ...DAY) + fade("wv-water", "#4fd3d8", "#178fae", "#0c5d7e") + fade("wv-face", "#a8f3ee", "#2fb6c6", "#127a99") + glow("wv-sun", "#fff6d8", 0.95),
    rect(0, 0, W, H, "url(#wv-sky)") + circle(930, 96, 150, "url(#wv-sun)") + circle(930, 96, 36, "#fffaf0") + clouds("#fff")
    + hotel(318) + rect(0, 300, W, 60, "#f0cf96") + rect(0, 300, W, 6, "#c9995c")
    + palm(60, 322, 1.05, 22) + palm(1130, 322, 1.1, -26) + palm(330, 306, 0.7, 10) + palm(884, 306, 0.72, -12)
    + parasol(196, 338, 0.6, "#ff7a5c", "#fff0cd") + lounger(206, 306, 0.6, "#34c3bf") + parasol(1006, 338, 0.6, "#34c3bf", "#fff0cd") + lounger(1016, 306, 0.6, "#f7669a")
    + at(716, 344, 0.8, rect(-34, -88, 68, 52, "#c8203a", 4) + rect(-42, -98, 84, 14, "#fff0cd", 4) + line("M-28 -36-42 0M28 -36 42 0M-34 -18H34", "#8a5a35", 6) + rect(-9, -66, 18, 6, "#fff") + rect(-3, -72, 6, 18, "#fff"))
    + rect(0, 344, W, 300, "url(#wv-water)") + rect(0, 344, W, 8, "#e9fbf7", 0, 'opacity=".6"') + ripples(366, 460, "#d9fbf6", 20)
    + group(crest, 'class="wave-crest" transform="translate(-220 372)"')
    + group(floater("#ffd34f", "#e9b48c", "#5a2f1f"), 'class="wave-rider" transform="translate(600 520)"')
    + group(line("M600 470V590", "#fff0cd", 3, 'stroke-dasharray="4 10"') + [462, 598].map((y) => circle(600, y, 9, "#ff7a5c") + rect(592, y - 2, 16, 4, "#fff")).join(""), 'class="wave-line" opacity=".9"')
    + ripples(560, 634, "#c4f4f0", 22, 3));
}

const RING_SPOTS = [[430, 430], [600, 330], [772, 384]];
/** Where a thrown ring comes to rest on each target, in scene units. */
export const ringSpot = (index) => RING_SPOTS[index];

const RING_ART = [
  () => `${oval(0, 58, 78, 16, "#0d5f78", 'opacity=".4"')}${oval(0, 44, 72, 24, "#ff7a5c")}${oval(0, 38, 40, 12, "#1b8fb0")}${rect(-6, -30, 12, 74, "#fff0cd", 5)}${circle(0, -34, 10, "#ffd98a")}`,
  () => `${line("M-34 160-14 24M34 160 14 24M-28 112H28M-22 70H22", "#8a5a35", 8)}${rect(-42, -6, 84, 40, "#c8203a", 5)}${rect(-50, -14, 100, 12, "#fff0cd", 5)}${rect(-5, -76, 10, 66, "#fff0cd", 4)}${circle(0, -78, 9, "#ffd98a")}`,
  () => `${rect(-6, -48, 12, 172, "#8a5a35", 5)}${times(7, (i) => line(`M-6 ${-28 + i * 22}l12 -10`, "#fff0cd", 4))}${circle(0, -52, 10, "#ffd98a")}${path("M8 -44Q52 -58 86 -34L84 40Q50 24 8 34Z", "#34c3bf", 'opacity=".85"')}`,
];

/** The ring toss. `.ring-target` lights the chosen peg, `.ring-fly` is thrown by the game. */
export function ringScene() {
  return svg(W, H, fade("rt-sky", ...DUSK) + fade("rt-water", "#59c4d6", "#1a7aa0", "#10466e") + fade("rt-deck", "#c98a52", "#7c4a2a") + glow("rt-sun", "#fff0cd", 0.9) + glow("rt-pick", "#fff0cd", 0.8),
    rect(0, 0, W, H, "url(#rt-sky)") + circle(600, 236, 170, "url(#rt-sun)") + circle(600, 236, 40, "#ffe9b8") + clouds("#ffb7a0")
    + path("M0 262 150 214 300 250 470 204 660 246 850 206 1020 244 1200 212V300H0Z", "#5b2a60", 'opacity=".7"')
    + rect(0, 282, W, 260, "url(#rt-water)") + path("M540 290h120l60 240H480Z", "#ffe0a0", 'opacity=".22"') + ripples(300, 520, "#ffe0c0", 30, 11)
    + palm(76, 330, 1.15, 26, true) + palm(1128, 330, 1.15, -26, true)
    + RING_SPOTS.map(([x, y], i) => group(oval(0, 10, 118, 88, "url(#rt-pick)", 'class="ring-glow"') + RING_ART[i](), `class="ring-target" data-target="${i}" transform="translate(${x} ${y})"`)).join("")
    + rect(0, 540, W, 100, "url(#rt-deck)") + times(13, (i) => line(`M${i * 100} 540 ${i * 130 - 180} 640`, "#5d3320", 3)) + rect(0, 536, W, 8, "#e2b071")
    + at(884, 566, 1, line("M0 0V-96", "#f1e3cd", 5) + group(path("M0 0Q34 -10 62 0T96 0V28Q78 34 62 28T0 28Z", "#ff7a5c"), 'class="ring-flag" transform="translate(2 -94)"'))
    + times(4, (i) => oval(352 + i * 16, 596 - i * 9, 44, 12, "none", `stroke="${["#ffd34f", "#f7669a", "#34c3bf", "#ffd34f"][i]}" stroke-width="9"`))
    + group(oval(0, 0, 46, 15, "none", 'stroke="#ffd34f" stroke-width="11"') + oval(0, -3, 46, 15, "none", 'stroke="#fff6d0" stroke-width="3"'), 'class="ring-fly" transform="translate(600 600)" opacity="0"'));
}

const FISH = {
  sand_tiger: () => `${path("M-118 6Q-60 -44 30 -34Q96 -26 122 4Q92 30 20 34Q-62 38 -118 6Z", "#8c8a92")}${path("M-108 10Q-40 34 30 32Q92 28 120 6Q60 16 -10 14T-108 10Z", "#d8d2cc")}${path("M-4 -34 18 -78 44 -32Z", "#76747e")}${path("M-70 -20-62 -44-44 -26Z", "#76747e")}${path("M-108 6-166 -48-146 4-160 40Z", "#76747e")}${path("M22 28 2 66 52 32Z", "#76747e")}${circle(88, -8, 5, "#1c1420")}${circle(89.5, -9.5, 1.5, "#fff")}${line("M82 16q18 2 30 -8", "#5a3a3a", 3)}${[0, 9, 18].map((x) => line(`M${52 + x} -14q-6 12 0 24`, "#6a6872", 2.4)).join("")}${times(9, (i) => circle(-60 + i * 14, -14 + (i % 3) * 7, 2.6, "#5f5d68"))}`,
  green_sea_turtle: () => `${path("M34 -14Q84 -70 104 -58Q92 -18 42 8Z", "#5f9a5c")}${path("M-40 14Q-86 52 -96 40Q-86 10 -48 -4Z", "#5f9a5c")}${path("M30 20Q60 62 44 70Q14 54 8 26Z", "#4d8450")}${oval(-2, 0, 66, 42, "#7a5a2e")}${oval(-2, -4, 60, 36, "#a67c3e")}${path("M-6 -38 18 -14 12 14-16 16-24 -12ZM18 -14 48 -22M12 14 34 26M-16 16-34 26M-24 -12-52 -14", "none", 'stroke="#6a4a22" stroke-width="4"')}${oval(82, 4, 24, 17, "#76b06c")}${circle(90, -1, 4, "#1c1420")}${line("M92 10q7 0 11 -4", "#3c6a3e", 2.4)}`,
  sawfish: () => `${path("M-126 4-168 -34-152 6-164 34Z", "#7c6f5c")}${path("M-128 4Q-50 -30 44 -24Q82 -20 92 0Q82 18 44 22Q-50 30 -128 4Z", "#a08f74")}${path("M-14 -20-58 -58 28 -24ZM-14 20-50 60 28 22Z", "#8b7b62")}${path("M-84 -10-78 -36-58 -16Z", "#8b7b62")}${rect(88, -8, 90, 15, "#c9b894", 6)}${times(8, (i) => line(`M${98 + i * 10} -8v-9M${98 + i * 10} 7v9`, "#efe4cc", 3))}${circle(66, -8, 4.6, "#1c1420")}`,
  golden_ray: () => `${line("M-52 6Q-110 10 -156 -14", "#a87a2c", 6)}${path("M72 0Q48 -22 14 -28Q-22 -88 -66 -98Q-58 -42 -58 0Q-58 42 -66 98Q-22 88 14 28Q48 22 72 0Z", "#d8a53e")}${path("M60 0Q38 -14 10 -16Q-16 -52 -44 -66Q-42 -30 -44 0Q-42 30 -44 66Q-16 52 10 16Q38 14 60 0Z", "#f0c968", 'opacity=".75"')}${circle(50, -12, 4.4, "#1c1420")}${circle(50, 12, 4.4, "#1c1420")}`,
  jellyfish: () => `${[-34, -12, 10, 32].map((x, i) => line(`M${x} 6q${i % 2 ? 18 : -18} 34 0 62t${i % 2 ? -10 : 10} 60`, i % 2 ? "#ffb27a" : "#ff8f6a", 5, 'opacity=".75"')).join("")}${path("M-22 6Q-30 60 -8 92Q4 60 -2 6ZM8 6Q22 56 10 86Q0 40 2 6Z", "#ffd9b0", 'opacity=".6"')}${path("M-62 8Q-60 -58 0 -60T62 8Q46 20 31 8T0 8T-31 8T-62 8Z", "#f48a4e")}${path("M-44 -6Q-40 -44 0 -46Q-22 -28 -24 -4Z", "#ffd9b0", 'opacity=".7"')}`,
};

/** One animal, facing right, about 300 wide with (0, 0) at its middle. */
export const fishArt = (id) => FISH[id]();
/** An album photo, or the shape of an animal still to be found. */
export const fishPicture = (id, found = true) => svg(360, 220, fade("fp-sea", "#2a8fb0", "#0c3f66"), rect(0, 0, 360, 220, "url(#fp-sea)") + ripples(10, 60, "#bff0ee", 6, 5) + group(at(176, 112, 0.92, FISH[id]()), found ? "" : 'style="filter:brightness(0) opacity(.4)"'));

/** The big tank. Animals go in `.reef-life`, drawn by the game. */
export function reefScene() {
  const coral = (x, y, s, tone) => at(x, y, s, times(5, (i) => line(`M0 0Q${-40 + i * 20} -40 ${-52 + i * 26} ${-84 - (i % 2) * 26}`, tone, 15)) + times(5, (i) => circle(-52 + i * 26, -88 - (i % 2) * 26, 11, tone)));
  const weed = (x, h, tone) => path(`M${x} 600q-26 ${-h / 3} 0 ${-h / 1.8}t4 ${-h / 2}q20 ${h / 3} 4 ${h / 1.9}t10 ${h / 2}Z`, tone);
  return svg(W, H, fade("rf-sea", "#39b4cc", "#1573a0", "#0a3a66", "#08244a") + glow("rf-light", "#d9fbff", 0.5) + fade("rf-sand", "#e6cf9a", "#a98a5c"),
    rect(0, 0, W, H, "url(#rf-sea)") + oval(600, 0, 620, 240, "url(#rf-light)")
    + times(6, (i) => path(`M${180 + i * 150} 0h52L${120 + i * 190} 640h-90Z`, "#d9fbff", `opacity="${0.05 + (i % 3) * 0.025}"`))
    + path("M0 640V430Q90 390 170 450T330 500Q430 530 500 640Z", "#123a5c") + path("M1200 640V400Q1100 370 1020 440T880 500Q780 540 720 640Z", "#123a5c")
    + `<g class="reef-life"></g>`
    + path("M0 600Q300 566 600 596T1200 584V640H0Z", "url(#rf-sand)") + coral(150, 600, 1.1, "#f7669a") + coral(246, 610, 0.8, "#ffb35c") + coral(1040, 596, 1.15, "#ff7a5c") + coral(946, 610, 0.72, "#b97be0")
    + weed(330, 190, "#2c9a72") + weed(372, 130, "#1f7a5e") + weed(850, 160, "#2c9a72") + weed(1140, 210, "#1f7a5e")
    + times(16, (i) => circle(320 + ((i * 131) % 560), 60 + ((i * 97) % 440), 3 + (i % 4), "none", 'stroke="#e9fbff" stroke-width="1.6" opacity=".45"')));
}

function hotTubs() {
  const steam = (x, y, s) => at(x, y, s, line("M0 0q-26 -34 0 -66t0 -70", "#fff", 13, 'opacity=".16"') + line("M44 6q-24 -30 0 -58t0 -60", "#fff", 11, 'opacity=".13"'));
  const tub = (x, y, s) => at(x, y, s, oval(0, 30, 224, 72, "#4a3448") + oval(0, 14, 224, 70, "#8d7482") + oval(0, 8, 186, 52, "#0f6f86") + oval(0, 10, 178, 46, "#3fc4cc") + times(24, (i) => circle(-140 + ((i * 53) % 280), -14 + ((i * 29) % 48), 3 + (i % 4) * 1.6, "#eafffb", 'opacity=".75"')));
  const bather = (x, y, s, skin, hair) => at(x, y, s, path("M-30 40Q-30 0 0 0T30 40Z", skin) + circle(0, -20, 24, skin) + path("M-25 -20Q-24 -48 0 -48T25 -20Q10 -32 -4 -32T-25 -20Z", hair) + line("M-13 -17h8M5 -17h8", "#1c1420", 2.8) + line("M-6 -7q6 5 12 0", "#a0423a", 2.4));
  return svg(W, H, fade("ht-sky", ...DUSK) + fade("ht-deck", "#8a5a42", "#42261f") + glow("ht-lamp", "#ffcf87", 0.75),
    rect(0, 0, W, H, "url(#ht-sky)") + hotel(330, "#8b4a5c", "#ffd98a", "#5d2a4a") + palm(120, 380, 1.3, 30, true) + palm(1086, 380, 1.3, -30, true)
    + path("M0 330Q160 270 330 330T640 316T930 330T1200 300V460H0Z", "#5b3f52") + path("M0 372Q200 320 420 372T800 356T1200 350V480H0Z", "#6d4e60")
    + rect(0, 430, W, 210, "url(#ht-deck)") + times(9, (i) => line(`M0 ${446 + i * 23}H1200`, "#2e1a18", 2, 'opacity=".5"'))
    + [250, 950].map((x) => circle(x, 366, 120, "url(#ht-lamp)") + rect(x - 11, 350, 22, 30, "#ffe5b4", 5) + rect(x - 3, 380, 6, 76, "#3a2230")).join("")
    + tub(600, 500, 1.35) + bather(470, 468, 1.1, "#c98a62", "#2a1a1a") + bather(724, 464, 1.1, "#f0c6a0", "#c9702e") + oval(600, 556, 236, 22, "#3fc4cc", 'opacity=".55"')
    + at(836, 476, 1, path("M-10 0h20l-3 34H-7Z", "#fff", 'opacity=".35"') + path("M-9 8H9L6.600 34H-6.600Z", "#ffb35c") + circle(10, 0, 6, "#ff7a5c"))
    + steam(500, 430, 1.3) + steam(640, 414, 1.5) + steam(740, 440, 1.1));
}

function cabanas() {
  const cabana = (x, y, s, a, b, open) => at(x, y, s, `${rect(-150, -190, 300, 200, "#3a1f2c", 4)}${rect(-150, -190, 300, 200, "url(#cb-in)", 4)}
    ${path("M-108 -12H108V-54Q100 -66 78 -64H-78Q-100 -66 -108 -54Z", "#fffaf0")}${rect(-108, -30, 216, 34, "#f1e3cd", 6)}${[-66, 0, 66].map((c, i) => rect(c - 26, -72, 52, 34, i === 1 ? b : a, 10)).join("")}
    ${circle(0, -150, 14, "#ffe5b4")}${line("M0 -190V-164", "#e2ac4a", 3)}
    ${path("M-168 -196Q-120 -150 -132 12H-168ZM168 -196Q120 -150 132 12H168Z", open ? a : b)}${times(3, (i) => line(`M${-158 + i * 10} -180q${8 - i} 90 ${4 - i} 188M${158 - i * 10} -180q${-8 + i} 90 ${-4 + i} 188`, "#000", 2, 'opacity=".16"'))}
    ${path("M-184 -186 0 -268 184 -186Z", a)}${path("M-92 -227 0 -268 0 -186H-122ZM92 -227 128 -211 184 -186H60Z", b, 'opacity=".85"')}${times(12, (i) => circle(-168 + i * 30.6, -184, 15, i % 2 ? a : b))}${circle(0, -272, 9, "#ffd98a")}`);
  return svg(W, H, fade("cb-sky", ...DAY) + fade("cb-in", "#6b3a45", "#8f5648") + fade("cb-lawn", "#8fb45c", "#4d7a3e") + fade("cb-path", "#f3deb4", "#d0aa74"),
    rect(0, 0, W, H, "url(#cb-sky)") + clouds("#fff") + hotel(330) + rect(0, 326, W, 60, "#3f8a5c") + times(26, (i) => circle(i * 48, 330, 34 + (i % 3) * 8, i % 2 ? "#3f8a5c" : "#357a50"))
    + rect(0, 380, W, 260, "url(#cb-lawn)") + path("M470 640 560 420h80l90 220Z", "url(#cb-path)")
    + cabana(180, 500, 0.86, "#ff7a5c", "#fff0cd", false) + cabana(1020, 500, 0.86, "#f7669a", "#fff0cd", false) + cabana(600, 540, 1.22, "#2fa6a4", "#fff0cd", true)
    + at(740, 562, 1, oval(0, 34, 40, 8, "#000", 'opacity=".2"') + path("M-26 -8h52l-7 42h-38Z", "#cdd6de") + rect(-29, -13, 58, 8, "#eef4f8", 4) + path("M-7 -12 2 -62h9l4 52Z", "#1f6b4a") + rect(1, -76, 11, 18, "#ffd98a", 3))
    + palm(380, 470, 1.15, 20) + palm(838, 470, 1.15, -22));
}

function beachClub() {
  const post = (x) => rect(x - 6, 470, 12, 104, "#e2ac4a", 5) + circle(x, 464, 13, "#ffd98a") + oval(x, 576, 28, 8, "#a06e23");
  return svg(W, H, fade("bc-sky", ...DAY) + fade("bc-sea", "#53d0d4", "#1c8fae") + fade("bc-sand", "#f7e2b6", "#d9b27a") + glow("bc-sun", "#fff6d8", 0.95),
    rect(0, 0, W, H, "url(#bc-sky)") + circle(250, 110, 160, "url(#bc-sun)") + circle(250, 110, 38, "#fffaf0") + clouds("#fff")
    + rect(0, 300, W, 120, "url(#bc-sea)") + ripples(312, 404, "#e9fbf7", 24, 9) + path("M0 404Q300 380 600 402T1200 392V640H0Z", "url(#bc-sand)")
    + at(890, 430, 1.05, rect(-150, -120, 300, 130, "#8a5a35", 6) + rect(-138, -108, 276, 66, "#3a1f1c") + times(12, (i) => rect(-126 + i * 22, -96 + (i % 3) * 6, 12, 50 - (i % 3) * 6, ["#34c3bf", "#ff7a5c", "#ffd34f", "#7ed08a"][i % 4], 4)) + rect(-162, -42, 324, 16, "#e8c488", 5)
      + path("M-196 -112Q0 -216 196 -112L176 -96H-176Z", "#c99a56") + times(16, (i) => line(`M${-176 + i * 23.4} -108l${-6 + (i % 3) * 5} 24`, "#a87a3c", 5)) + words(0, -10, "Beach Club", 25, "#fff0cd"))
    + parasol(250, 520, 1, "#ff7a5c", "#fff0cd") + lounger(196, 480, 1.1, "#fffaf0") + parasol(480, 486, 0.8, "#34c3bf", "#fff0cd") + lounger(440, 452, 0.9, "#f7669a")
    + palm(70, 520, 1.35, 30) + palm(1136, 520, 1.35, -34)
    + group([430, 540, 660, 770].map(post).join("") + line("M430 482Q485 536 540 482M660 482Q715 536 770 482", "#a01f3c", 12) + line("M540 482Q600 536 660 482", "#a01f3c", 12, 'class="club-rope"')));
}

/** The rave. `.rave-beam` and `.rave-floor` pulse in time with the pads. */
function rave() {
  const beams = ["#f7669a", "#34c3bf", "#ffd34f", "#9a7bff"];
  const dancer = (x, y, s, tone, arms) => at(x, y, s, path("M-20 60Q-24 6 0 4T20 60Z", tone) + circle(0, -14, 17, tone) + line(arms, tone, 10));
  return svg(W, H, fade("rv-sky", ...NIGHT) + fade("rv-sea", "#3a2a8c", "#14103e") + fade("rv-floor", "#3a1d56", "#160a28") + glow("rv-stage", "#f7669a", 0.85),
    rect(0, 0, W, H, "url(#rv-sky)") + times(50, (i) => circle((i * 197) % 1200, (i * 83) % 240, i % 5 ? 1.1 : 2, "#fff", 'opacity=".7"')) + hotel(330, "#3b2358", "#ffd98a", "#241338")
    + rect(0, 318, W, 120, "url(#rv-sea)") + ripples(330, 420, "#f7a6e0", 26, 4) + oval(600, 330, 460, 210, "url(#rv-stage)")
    + beams.map((c, i) => path(`M${450 + i * 100} 300 ${120 + i * 290} -20h110L${470 + i * 100} 300Z`, c, 'class="rave-beam" opacity=".2"')).join("")
    + palm(110, 440, 1.3, 26, true) + palm(1090, 440, 1.3, -26, true)
    + rect(380, 250, 440, 170, "#1a0e2c", 10) + rect(396, 266, 408, 60, "#2a1645", 6) + times(24, (i) => rect(404 + i * 16.6, 318 - ((i * 37) % 44), 11, 6 + ((i * 37) % 44), beams[i % 4], 2, 'class="rave-bar"'))
    + [330, 870].map((x) => rect(x - 46, 256, 92, 176, "#120a20", 8) + circle(x, 306, 26, "#2d1b45") + circle(x, 306, 11, "#0c0716") + circle(x, 380, 36, "#2d1b45") + circle(x, 380, 15, "#0c0716")).join("")
    + rect(480, 340, 240, 84, "#2d1b45", 8) + rect(492, 352, 216, 12, "#f7669a", 5) + circle(540, 392, 22, "#0c0716") + circle(660, 392, 22, "#0c0716") + circle(540, 392, 7, "#ffd34f") + circle(660, 392, 7, "#34c3bf")
    + path("M0 430Q600 400 1200 430V640H0Z", "url(#rv-floor)") + times(5, (i) => oval(600, 540, 130 + i * 100, 26 + i * 20, "none", `stroke="${beams[i % 4]}" stroke-width="4" opacity=".4" class="rave-floor"`))
    + [[150, 520, 1.4, "M-14 20-46 -34M14 20 44 -40"], [286, 560, 1.7, "M-14 20-50 6M14 20 40 -44"], [916, 560, 1.7, "M-14 20-40 -44M14 20 50 0"], [1056, 516, 1.4, "M-14 20-44 -38M14 20 46 -30"]].map(([x, y, s, arms], i) => dancer(x, y, s, "#0e0719", arms) + circle(x + 44 * s, y - 40 * s, 6, beams[i])).join(""));
}

const SCENES = { wave_pool: waveScene, hot_tubs: hotTubs, cabanas, shark_reef: reefScene, beach_club: beachClub, beach_rave: rave };

/** The picture for a zone, used on its card and behind its controls. */
export function poolScene(id) {
  const art = SCENES[id]();
  return id === "shark_reef" ? art.replace('<g class="reef-life"></g>', `<g class="reef-life">${at(470, 260, 1.15, fishArt("sand_tiger"))}${at(770, 380, 0.9, fishArt("green_sea_turtle"))}${at(690, 150, 0.6, fishArt("golden_ray"))}</g>`) : art;
}
