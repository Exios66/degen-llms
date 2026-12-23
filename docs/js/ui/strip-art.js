/** The five casinos you can ride to, their shows, and the road between them. */
import { circle, fade, glow, group, line, oval, path, rect, svg, times, words } from "./draw.js";

const W = 600;
const H = 300;
const ROAD = 262;

const stars = (n, color = "#fff") => times(n, (i) => circle((i * 97 + 31) % W, (i * 53 + 11) % 140, i % 5 ? 0.9 : 1.7, color, 'opacity=".75"'));
const road = (glint) => rect(0, ROAD, W, H - ROAD, "#120d18") + rect(0, ROAD, W, 2, glint, 0, 'opacity=".5"') + times(13, (i) => rect(i * 50 + 6, 280, 24, 3, "#ffe3a3", 1, 'opacity=".45"'));
const palm = (x, y, size = 1) => group(line("M0 0q-5-34 2-62", "#4a2c1c", 5) + times(6, (i) => line(`M2-62q${[-26, -20, -6, 10, 22, 28][i]} ${[-6, -22, -28, -28, -20, -4][i]} ${[-40, -34, -12, 18, 34, 42][i]} ${[14, -8, -26, -24, -6, 16][i]}`, "#1f5b45", 5)), `transform="translate(${x} ${y}) scale(${size})"`);
const lights = (x, y, columns, rows, color, dx = 12, dy = 14) => times(columns * rows, (i) => ((i * 7 + 3) % 5 < 1 ? "" : rect(x + (i % columns) * dx, y + Math.floor(i / columns) * dy, 6, 7, color, 1, `opacity="${(i * 13) % 4 ? 0.9 : 0.4}"`)));
const sky = (defs, name) => ({ defs, back: rect(0, 0, W, H, `url(#${name})`) });

const PLACES = {
  mandalay_bay() {
    const { defs, back } = sky(fade("sky", "#1d0f3a", "#7a2c5e", "#ff9a5a") + fade("gold", "#ffe08f", "#c9822a", "#7a4418") + glow("sun", "#ffd98a", 0.9), "sky");
    const wing = (points) => path(points, "url(#gold)");
    return [defs, back + stars(24) + circle(470, 208, 120, "url(#sun)") + circle(470, 208, 26, "#ffe9b8")
      + wing("M150 262V74l70-22v210Z") + wing("M450 262V74l-70-22v210Z") + rect(220, 40, 160, 222, "url(#gold)") + times(17, (i) => rect(152, 80 + i * 10.6, 296, 2.4, "#5a2c12", 0, 'opacity=".38"')) + times(8, (i) => rect(240 + i * 17, 40, 2, 222, "#5a2c12", 0, 'opacity=".3"'))
      + rect(228, 78, 144, 28, "#2a1636", 5) + words(300, 98, "Mandalay Bay", 19, "#ffe9b8") + rect(190, 226, 220, 36, "#2a1636", 6) + times(10, (i) => rect(202 + i * 20, 234, 11, 18, "#ffd98a", 2)) + times(6, (i) => palm(60 + i * 96 + (i > 2 ? 20 : 0), 264, 0.7 + (i % 2) * 0.2)) + road("#ffb36b")];
  },
  luxor() {
    const { defs, back } = sky(fade("sky", "#050308", "#1c1208", "#5a3a12") + fade("beam", "#ffffff", "#e8f6ff00") + fade("glass", "#4a3a20", "#0d0906") + fade("sand", "#e6b75a", "#7a4d16"), "sky");
    return [defs, back + stars(46) + group(path("M292 78 258 0h84l-34 78Z", "#eaf7ff", 'opacity=".34"') + path("M297 78 286 0h28l-11 78Z", "#fff", 'opacity=".85"'), 'class="art-beam"')
      + path("M300 74 118 262h364Z", "url(#glass)") + path("M300 74 482 262H352Z", "#000", 'opacity=".34"') + times(11, (i) => line(`M${300 - (i + 1) * 15.2} ${74 + (i + 1) * 15.7}H${300 + (i + 1) * 15.2}`, "#e6b422", 1, 'opacity=".45"')) + line("M300 74 118 262M300 74 482 262M300 74 352 262", "#ffd76a", 2) + circle(300, 74, 6, "#fff")
      + path("M498 262V96l12-20 12 20v166Z", "url(#sand)") + times(6, (i) => rect(505, 112 + i * 22, 10, 10, "#7a4d16", 1))
      + path("M36 262v-34q0-16 22-16h56q8-44 38-44 32 0 38 50v44Z", "url(#sand)") + path("M122 212q-2-46 30-46t32 46l-6 24h-50Z", "#d9a441") + times(5, (i) => line(`M${124 + i * 3} ${186 + i * 9}h${58 - i * 6}`, "#2f5fa8", 3)) + oval(152, 194, 15, 19, "#e8bf72") + circle(146, 191, 2, "#2a1508") + circle(158, 191, 2, "#2a1508") + line("M147 202q5 3 10 0", "#7a4418", 2) + rect(30, 246, 70, 16, "#c98f3a", 6) + road("#e6b422")];
  },
  excalibur() {
    const { defs, back } = sky(fade("sky", "#170d2e", "#5a1f4a", "#ff8a5b") + fade("wall", "#fff4e4", "#c9a7a0"), "sky");
    const tower = (x, w, top, color) => rect(x, top, w, ROAD - top, "url(#wall)") + path(`M${x - 6} ${top}h${w + 12}L${x + w / 2} ${top - w * 1.5}Z`, color) + line(`M${x + w / 2} ${top - w * 1.5}v-16`, "#fff0cd", 2) + path(`M${x + w / 2} ${top - w * 1.5 - 16}l18 5-18 6Z`, "#ffcf5c") + rect(x + w / 2 - 4, top + 18, 8, 16, "#ffcf5c", 4) + rect(x + w / 2 - 4, top + 54, 8, 16, "#6b3a4a", 4);
    const crenels = (x, y, n) => times(n, (i) => rect(x + i * 16, y - 10, 10, 11, "#e9d6cc"));
    return [defs, back + stars(26) + tower(160, 34, 134, "#b3263e") + tower(406, 34, 134, "#1f6f9a") + rect(186, 168, 228, 94, "url(#wall)") + crenels(190, 168, 14) + tower(214, 40, 100, "#1f6f9a") + tower(346, 40, 100, "#b3263e") + tower(274, 52, 98, "#d9a441") + rect(92, 206, 72, 56, "url(#wall)") + crenels(94, 206, 5) + rect(436, 206, 72, 56, "url(#wall)") + crenels(438, 206, 5) + tower(76, 26, 178, "#d9a441") + tower(498, 26, 178, "#d9a441")
      + path("M276 262v-34a24 24 0 0 1 48 0v34Z", "#3a1420") + times(3, (i) => line(`M${288 + i * 12} 208v54`, "#c98f32", 2)) + line("M278 232h44", "#c98f32", 2)
      + times(4, (i) => path(`M${200 + i * 60 + (i > 1 ? 14 : 0)} 184h12v36l-6-7-6 7Z`, i % 2 ? "#1f6f9a" : "#b3263e")) + road("#ff8a5b")];
  },
  bellagio() {
    const { defs, back } = sky(fade("sky", "#06101c", "#123a56", "#3d7a93") + fade("stone", "#f3dfc0", "#a9886a") + fade("water", "#1d5a78", "#07202f") + fade("jet", "#ffffff", "#bfeaf6", "#bfeaf600"), "sky");
    const jet = (x, h, w = 9) => path(`M${x - 1} ${270 - h}q${w} ${h * 0.35} ${w} ${h}h-${w * 2}q0-${h * 0.65} ${w}-${h}Z`, "url(#jet)", 'opacity=".92"');
    return [defs, back + stars(30) + path("M120 214V92q180-26 360 0v122Z", "url(#stone)") + rect(262, 54, 76, 160, "url(#stone)") + path("M262 54q38-46 76 0Z", "#6f9aa3") + line("M300 30V12", "#ffe9b8", 3) + rect(252, 52, 96, 5, "#fff0d6") + lights(134, 106, 10, 7, "#ffd98a") + lights(350, 106, 10, 7, "#ffd98a") + lights(272, 74, 5, 9, "#ffd98a")
      + rect(0, 212, W, 92, "url(#water)") + times(18, (i) => rect((i * 71) % W, 222 + ((i * 17) % 66), 34, 2, "#ffd98a", 1, 'opacity=".3"')) + rect(0, 208, W, 6, "#d9c19a")
      + times(5, (n) => group(times(4, (i) => { const x = 62 + (n + i * 5) * 25; return jet(x, 66 + Math.abs(Math.sin(x * 0.021)) * 92); }), `class="art-jet" style="--d:${n * 0.22}s"`)) + oval(300, 268, 262, 7, "#dff6ff", 'opacity=".3"')];
  },
  circa() {
    const { defs, back } = sky(fade("sky", "#05050f", "#141446") + fade("screen", "#1c6bff", "#8a2be2", "#ff3fb4") + fade("block", "#23255e", "#0b0b24") + glow("neon", "#00e5ff", 0.55), "sky");
    return [defs, back + circle(300, 150, 260, "url(#neon)")
      + path("M0 30Q300-46 600 30v58Q300 10 0 88Z", "url(#screen)") + times(14, (i) => line(`M${i * 46} ${34 - Math.sin((i / 13) * Math.PI) * 38}v58`, "#05050f", 2)) + group(times(20, (i) => circle(18 + i * 30, 60 - Math.sin((i / 19) * Math.PI) * 38, 5, i % 2 ? "#fff" : "#ffe45c")), 'class="art-blink"')
      + rect(28, 122, 108, 140, "url(#block)") + rect(464, 122, 108, 140, "url(#block)") + rect(170, 98, 260, 164, "url(#block)") + rect(190, 118, 220, 86, "#02030c", 6) + rect(194, 122, 212, 78, "#0d5c33", 4) + times(9, (i) => rect(212 + i * 22, 122, 1.6, 78, "#fff", 0, 'opacity=".55"')) + group(circle(276, 168, 5, "#ff6be0") + circle(292, 152, 5, "#ff6be0") + circle(318, 166, 5, "#00e5ff") + circle(332, 146, 5, "#00e5ff") + oval(304, 160, 5, 3.4, "#c9743a"), 'class="art-blink"')
      + words(300, 236, "Circa", 34, "#00e5ff") + line("M170 98h260M170 262V98M430 262V98", "#00e5ff", 3) + line("M28 262V122h108v140M464 262V122h108v140", "#ff6be0", 3) + words(82, 160, "Lucky", 21, "#ffe45c") + words(518, 160, "Loans", 21, "#ffe45c") + lights(42, 180, 7, 4, "#ff9ee8") + lights(478, 180, 7, 4, "#8ef4ff") + road("#00e5ff")];
  },
};

/** The property from across the street. */
export const placeArt = (id) => svg(W, H, ...(PLACES[id] ?? PLACES.mandalay_bay)(), `strip-art strip-art--${id}`);

/** The car on Las Vegas Boulevard, on its way to somewhere. */
export function rideArt(mode) {
  const block = (x) => rect(x, 128, 70, 134, "#241a44") + lights(x + 10, 142, 4, 7, "#ffd98a") + rect(x + 84, 164, 52, 98, "#3a1c4e") + lights(x + 92, 178, 3, 5, "#8ee9df") + path(`M${x + 146} 262l38-74 38 74Z`, "#1a1230") + rect(x + 230, 100, 38, 162, "#2d1a48") + lights(x + 236, 114, 2, 9, "#ff9ec4", 16);
  const wheel = (x) => group(circle(x, 0, 15, "#0b0a10") + circle(x, 0, 8, "#cfd3dc") + line(`M${x - 7} 0h14M${x} -7v14`, "#6b6f7c", 2), `class="art-wheel" style="transform-origin:${x}px 0"`);
  const car = mode === "rideshare"
    ? path("M-70 0v-20q2-12 26-15l22-19h44q14 0 26 19l20 5q8 4 8 14v16Z", "#e9edf4") + path("M-16-36l16-13h14v13ZM20-36v-13h10q8 2 14 13Z", "#26344f") + rect(-62, -20, 9, 6, "#ff5a4f", 2) + rect(66, -20, 10, 6, "#fff3c4", 2) + wheel(-40) + wheel(46)
    : path("M-140 0v-20q2-12 30-15l24-17h166q16 0 30 18l22 5q10 4 10 13v16Z", "#17131f") + path("M-84-36l12-10h146q10 0 18 10Z", "#4a5a7a") + times(4, (i) => rect(-48 + i * 34, -47, 4, 12, "#17131f")) + line("M-134-18H136", "#c98f32", 2) + rect(-134, -20, 9, 6, "#ff5a4f", 2) + rect(132, -20, 10, 6, "#fff3c4", 2) + wheel(-98) + wheel(98);
  return svg(W, H, fade("sky", "#0b0618", "#2a1246", "#a1345f"), rect(0, 0, W, H, "url(#sky)") + stars(36)
    + group(block(0) + block(300) + block(600) + block(900), 'class="art-pass"') + road("#ffd98a") + group(path("M150 -22 330 -40v52Z", "#fff3c4", 'opacity=".16"') + car, 'transform="translate(250 276)"'), "strip-art strip-art--ride");
}

const KNIGHTS = { Red: "#c8203a", Blue: "#2f6fd6", Green: "#2f9a55", Gold: "#e2ac4a" };

function knight(color, x, flip, className = "") {
  return group(group(
    path("M-44 6q-6-32 22-34h36q8-22 26-26l10 8-8 10 4 22-10 4-6 36h-8l-4-22h-34l-4 22h-8l-2-22Z", "#6b4a34") + path("M-40-26h46l6 26-12 8-34-2Z", color) + line("M40-50q6-10 0-14", "#6b4a34", 5)
    + path("M-26-28q-2-34 10-36t14 36Z", "#cfd3dc") + circle(-15, -72, 10, "#e6e9ef") + rect(-14, -76, 12, 4, "#2a2436", 1) + path("M-16-82q-10-14 6-18 6 8 2 18Z", color) + path("M-12-54h16v14q-8 10-16 0Z", color, 'stroke="#fff4dc" stroke-width="2"') + line("M-18-46 78-58", "#f1e3cd", 5) + path("M78-62l14 3-14 6Z", "#cfd3dc"),
    flip ? 'transform="scale(-1 1)"' : ""), `class="${className}" style="--x:${x}px"`);
}

/** What the show looks like: before it, and once it has been played. */
export function showArt(show, outcome = null) {
  if (show === "joust") {
    const crowd = times(44, (i) => circle(10 + (i % 22) * 27.6 + (i > 21 ? 13 : 0), i > 21 ? 78 : 54, 11, ["#5a2a44", "#7a3a34", "#3d3a66", "#6b5430"][(i * 7) % 4]));
    const banners = times(4, (i) => path(`M${66 + i * 156}-2h34v44l-17-12-17 12Z`, Object.values(KNIGHTS)[i]));
    const winner = outcome ? knight(KNIGHTS[outcome], 0, false, "art-winner") : knight(KNIGHTS.Red, 0, false, "art-left") + knight(KNIGHTS.Blue, 0, true, "art-right");
    return svg(W, H, fade("hall", "#2a0f1a", "#6b2236"), rect(0, 0, W, H, "url(#hall)") + crowd + rect(0, 94, W, 16, "#8a5a35") + banners + rect(0, 110, W, 190, "#c99a5c") + times(30, (i) => rect((i * 79) % W, 122 + ((i * 37) % 170), 14, 2, "#a87a40", 1)) + winner + rect(0, 246, W, 7, "#fff4dc") + times(9, (i) => rect(20 + i * 70, 246, 6, 26, "#d9c9b0")) + (outcome ? group(words(430, 178, `${outcome} wins`, 36, "#3a1420"), 'class="art-pop"') : ""), "strip-art");
  }
  if (show === "board") {
    const man = (x, y, color) => circle(x, y, 8, color) + path(`M${x - 9} ${y + 24}q0-16 9-16t9 16Z`, color);
    return svg(W, H, fade("night", "#080817", "#1e1f50"), rect(0, 0, W, H, "url(#night)") + rect(40, 18, 520, 208, "#02030c", 10) + rect(48, 26, 504, 192, "#0d6b3a", 4) + times(11, (i) => rect(72 + i * 46, 26, 2, 192, "#fff", 0, 'opacity=".5"'))
      + group(times(5, (i) => man(244, 40 + i * 36, "#ff6be0")) + man(208, 112, "#ff6be0"), 'class="art-line"') + times(6, (i) => man(330 + (i % 2) * 34, 38 + i * 29, "#00e5ff"))
      + (outcome === "Pass" ? line("M208 120Q330 6 470 92", "#ffe45c", 4, 'stroke-dasharray="4 10"') + oval(470, 92, 9, 6, "#c9743a") : "") + (outcome === "Run" ? line("M208 120q70 60 130 8t140 24", "#ffe45c", 4, 'stroke-dasharray="4 10"') + oval(478, 152, 9, 6, "#c9743a") : "")
      + (outcome ? group(rect(210, 92, 180, 60, "#02030c", 10, 'opacity=".86"') + words(300, 135, outcome, 38, "#ffe45c"), 'class="art-pop"') : group(rect(200, 236, 200, 34, "#15163a", 8) + words(300, 260, "Third and four", 20, "#00e5ff"))) + times(16, (i) => circle(20 + i * 38, 298, 20, i % 2 ? "#15163a" : "#1e1f50")), "strip-art");
  }
  if (show === "beam") {
    const looker = (x, color) => group(path("M-15 0q-4-52 15-54t15 54Z", color) + circle(0, -66, 13, color), `transform="translate(${x} 300)"`);
    const spread = outcome ? 1 : 0.55;
    const beam = (wide, tall, fill, extra) => path(`M${300 - wide * 0.12} 222 ${300 - wide * spread} ${tall}h${wide * 2 * spread}L${300 + wide * 0.12} 222Z`, fill, extra);
    return svg(W, H, fade("night", "#04020a", "#120b1c", "#4a2f12") + fade("light", "#ffffff18", "#f1f8ff") + glow("lamp", "#fff6da", outcome ? 0.95 : 0.6),
      rect(0, 0, W, H, "url(#night)") + stars(60) + group(beam(190, -10, "url(#light)", 'opacity=".5"') + beam(96, -10, "url(#light)", 'opacity=".9"'), 'class="art-beam"')
      + times(outcome ? 34 : 14, (i) => circle(300 + Math.sin(i * 2.4) * (24 + (i % 9) * 13 * spread), 206 - ((i * 37) % 200), 1.6 + (i % 3) * 0.7, "#fff6da", 'opacity=".85"'))
      + circle(300, 222, 150, "url(#lamp)") + path("M300 212 40 300h520Z", "#120c08") + times(7, (i) => line(`M${300 - (i + 1) * 36} ${212 + (i + 1) * 12.2}H${300 + (i + 1) * 36}`, "#e6b422", 1.2, 'opacity=".5"')) + line("M40 300 300 212 560 300", "#ffd76a", 2.5) + rect(291, 206, 18, 9, "#fffaf0", 3)
      + looker(96, "#0a0610") + looker(134, "#160d1c") + looker(498, "#0a0610"), `strip-art${outcome ? " is-showing" : ""}`);
  }
  return svg(W, H, ...PLACES.bellagio(), `strip-art${outcome ? " is-showing" : ""}`);
}
