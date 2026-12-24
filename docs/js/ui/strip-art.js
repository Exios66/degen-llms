/** The road between the five casinos you can ride to, and their shows. The casinos themselves are pictures of the real town: ui/city-scene.js. */
import { setArt } from "./venue-sets.js";
import { PAINT, roadside } from "../gfx/vegas/elevation.js";
import { circle, fade, glow, group, line, oval, path, rect, svg, times, words } from "./draw.js";

const W = 600;
const H = 300;
const ROAD = 262;

const stars = (n, color = "#fff") => times(n, (i) => circle((i * 97 + 31) % W, (i * 53 + 11) % 140, i % 5 ? 0.9 : 1.7, color, 'opacity=".75"'));
const road = (glint) => rect(0, ROAD, W, H - ROAD, "#120d18") + rect(0, ROAD, W, 2, glint, 0, 'opacity=".5"') + times(13, (i) => rect(i * 50 + 6, 280, 24, 3, "#ffe3a3", 1, 'opacity=".45"'));
const palm = (x, y, size = 1) => group(line("M0 0q-5-34 2-62", "#4a2c1c", 5) + times(6, (i) => line(`M2-62q${[-26, -20, -6, 10, 22, 28][i]} ${[-6, -22, -28, -28, -20, -4][i]} ${[-40, -34, -12, 18, 34, 42][i]} ${[14, -8, -26, -24, -6, 16][i]}`, "#1f5b45", 5)), `transform="translate(${x} ${y}) scale(${size})"`);


/** Metres north on gfx/vegas/data.js's map where the car stops at each property. */
const STOPS = { mandalay_bay: 60, luxor: 441, excalibur: 860, bellagio: 2360, circa: 8950 };
/** The sky and the light at each of the resort's hours: top, middle, low, the glint on the road, how dark the buildings are and how many windows are lit. */
const HOURS = [["#8a86b8", "#f0b9a0", "#ffe2b8", "#ffd9a8", 0.28, 0.35], ["#3f86d8", "#8fc2ea", "#dfeefa", "#ffffff", 0, 0], ["#2a1a58", "#a23c74", "#ff9a5a", "#ffd98a", 0.5, 0.85], ["#04040f", "#0d0d28", "#2a2348", "#ffd98a", 0.72, 1]];
const mixed = (color, other, share) => [16, 8, 0].reduce((sum, bit) => sum + (Math.round(((color >> bit) & 255) * (1 - share) + ((other >> bit) & 255) * share) << bit), 0);

/**
 * The car on Las Vegas Boulevard, and what really stands along it between one stop and the next. Northbound the west side goes by, southbound the east
 * side, and what is further back goes by more slowly.
 */
export function rideArt(mode, from = "mandalay_bay", to = "bellagio", hour = 2) {
  const [y0, y1] = [STOPS[from] ?? 0, STOPS[to] ?? 0]; const north = y1 >= y0; const side = north ? -1 : 1; const ahead = north ? 1 : -1;
  const [top, mid, low, glint, dark, lit] = HOURS[hour]; const size = Math.max(0.5, Math.min(0.95, 2300 / Math.abs(y1 - y0)));
  const night = Number.parseInt((hour === 3 ? low : top).slice(1), 16); const bands = [[], [], [], []];
  for (const { b, along, back, shapes } of roadside(Math.min(y0, y1) - 420, Math.max(y0, y1) + 420, side)) {
    const band = Math.min(3, Math.floor(back / 190)); const k = size * [1, 0.82, 0.68, 0.56][band]; const at = 300 + ahead * (along - y0) * k;
    const d = shapes.map((points) => `M${points.map(([u, h]) => `${(at + u * k).toFixed(1)} ${(ROAD - Math.max(0, h) * k).toFixed(1)}`).join("L")}Z`).join("");
    const signs = b.skin === "led" ? "#8a5cff" : null;
    bands[band].push(path(d, signs ?? `#${mixed(mixed(PAINT[b.skin] ?? 0x9a8f8a, night, dark), Number.parseInt(low.slice(1), 16), band * 0.09).toString(16).padStart(6, "0")}`, 'stroke="#0005" stroke-width=".6"'));
    if (b.floors > 4 && !["pyramid", "turret"].includes(b.shape)) bands[band].push(path(d, lit ? "url(#lit)" : "url(#panes)", `opacity="${lit || 0.5}"`));
    if (b.shape === "pyramid" && lit > 0.5) bands[band].push(path(`M${at - 2} ${ROAD - b.height * k}L${at - 9}-20h18L${at + 2} ${ROAD - b.height * k}Z`, "#eaf4ff", 'opacity=".6"'));
  }
  const past = [3, 2, 1, 0].map((band) => { const k = size * [1, 0.82, 0.68, 0.56][band]; return group(bands[band].join(""), `class="art-pass" style="--far:${(-Math.abs(y1 - y0) * k).toFixed(0)}px"`); }).join("");
  const kerb = Math.abs(y1 - y0) * size + 600; const palms = group(times(Math.ceil(kerb / 90), (i) => palm(i * 90 + 20, ROAD + 1, 0.62)), `class="art-pass" style="--far:${(-Math.abs(y1 - y0) * size * 1.12).toFixed(0)}px"`);
  const wheel = (x) => group(circle(x, 0, 15, "#0b0a10") + circle(x, 0, 8, "#cfd3dc") + line(`M${x - 7} 0h14M${x} -7v14`, "#6b6f7c", 2), `class="art-wheel" style="transform-origin:${x}px 0"`);
  const car = mode === "rideshare"
    ? path("M-70 0v-20q2-12 26-15l22-19h44q14 0 26 19l20 5q8 4 8 14v16Z", "#e9edf4") + path("M-16-36l16-13h14v13ZM20-36v-13h10q8 2 14 13Z", "#26344f") + rect(-62, -20, 9, 6, "#ff5a4f", 2) + rect(66, -20, 10, 6, "#fff3c4", 2) + wheel(-40) + wheel(46)
    : path("M-140 0v-20q2-12 30-15l24-17h166q16 0 30 18l22 5q10 4 10 13v16Z", "#17131f") + path("M-84-36l12-10h146q10 0 18 10Z", "#4a5a7a") + times(4, (i) => rect(-48 + i * 34, -47, 4, 12, "#17131f")) + line("M-134-18H136", "#c98f32", 2) + rect(-134, -20, 9, 6, "#ff5a4f", 2) + rect(132, -20, 10, 6, "#fff3c4", 2) + wheel(-98) + wheel(98);
  const windows = (id, w, h, fill, gaps) => `<pattern id="${id}" width="20" height="18" patternUnits="userSpaceOnUse">${times(12, (i) => (gaps && (i * 7) % 5 < 2 ? "" : rect((i % 4) * 5 + 1, Math.floor(i / 4) * 6 + 1.5, w, h, i % 5 || !gaps ? fill : "#bfe4ff")))}</pattern>`;
  return svg(W, H, fade("sky", top, mid, low) + windows("lit", 2.4, 2.8, "#ffd98a", true) + windows("panes", 3, 3, "#2a3a50", false), rect(0, 0, W, ROAD, "url(#sky)") + (hour === 3 ? stars(46) : hour === 2 ? stars(16) : "")
    + past + road(glint) + palms + group(path("M150 -22 330 -40v52Z", "#fff3c4", `opacity="${lit * 0.18}"`) + car, 'transform="translate(250 276)"'), "strip-art strip-art--ride");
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
  // The fountains, over a picture of the real lake and the hotel behind it.
  const jet = (x, h, w = 9) => path(`M${x - 1} ${252 - h}q${w} ${h * 0.35} ${w} ${h}h-${w * 2}q0-${h * 0.65} ${w}-${h}Z`, "url(#jet)", 'opacity=".9"');
  return svg(W, H, fade("jet", "#ffffff", "#d6f0f8", "#bfeaf600"), `<image href="${setArt("stop-bellagio-3")}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/>`
    + times(5, (n) => group(times(4, (i) => { const x = 62 + (n + i * 5) * 25; return jet(x, 66 + Math.abs(Math.sin(x * 0.021)) * 92); }), `class="art-jet" style="--d:${n * 0.22}s"`)) + oval(300, 252, 262, 5, "#dff6ff", 'opacity=".3"'), `strip-art${outcome ? " is-showing" : ""}`);
}
