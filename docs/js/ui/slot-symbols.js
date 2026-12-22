/**
 * The artwork on the reels: one drawing per symbol, in a 100 x 100 box, as
 * plain SVG text. The reels draw them to canvas, everything else uses <img>.
 */
import { el } from "./shell.js";

/* ── Paint ──────────────────────────────────────────────────────────────── */

const PAINTS = {
  gold: ["#fff6cf", "#ffd34d", "#d08a12", "#ffe08c", "#a8640c"], silver: ["#ffffff", "#cfd8e3", "#8492a6", "#eef3f8", "#66758a"],
  copper: ["#ffd9b0", "#e08a4a", "#94441a", "#f2ab72"], steel: ["#dfe8f2", "#7f93aa", "#42536a", "#9fb1c6"],
  red: ["#ff9c86", "#ee2f2b", "#b10d1c", "#7a0716"], ruby: ["#ff8aa6", "#e0134e", "#8d0533"], rose: ["#ffd3dd", "#f2708f", "#b52a58"],
  blue: ["#a9e2ff", "#2f8fe8", "#0f4aa8"], sky: ["#e6faff", "#8fdcf7", "#3aa0d8"], navy: ["#4d74c4", "#1d3a86", "#0b1a48"],
  green: ["#c5f5a0", "#46b83e", "#14702c"], emerald: ["#b7ffd9", "#17b877", "#04573f"], jade: ["#d8ffe9", "#58cfa0", "#1f7d63"],
  purple: ["#e6c4ff", "#9a4be0", "#491a8c"], pink: ["#ffd9f0", "#ff6cbc", "#b8207c"], orange: ["#ffe0a3", "#ff9427", "#c7500a"],
  fire: ["#fff3a0", "#ffb31f", "#f4511a", "#a90f12"], teal: ["#c9fff4", "#2cc3b6", "#0a6f77"], ivory: ["#ffffff", "#f4ead2", "#cbb891"],
  sand: ["#fbe7b4", "#dcae62", "#9a6a2c"], brown: ["#c98f5c", "#83491f", "#46220c"], hide: ["#a7663a", "#5d3115", "#2e1508"],
  night: ["#4b3a86", "#241650", "#0e0828"], onyx: ["#6d7488", "#23262f", "#07080b"], skin: ["#ffe3c6", "#f0b98a", "#c07f52"], lime: ["#e4ff9e", "#8fd12b", "#3e7d0f"],
};
const paintDef = (name) => `<linearGradient id="${name}" x1="0" y1="0" x2=".25" y2="1">${PAINTS[name].map((color, i, all) => `<stop offset="${i / (all.length - 1)}" stop-color="${color}"/>`).join("")}</linearGradient>`;

const INK = "#1d0f14";
const fillOf = (paint) => (PAINTS[paint] ? `url(#${paint})` : paint);
const line = (width, color = INK) => `stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"`;
/** Outlined shape, plain shape, soft highlight, and bare stroke. */
const p = (d, paint, width = 3) => `<path d="${d}" fill="${fillOf(paint)}" ${line(width)}/>`;
const f = (d, paint, opacity = 1) => `<path d="${d}" fill="${fillOf(paint)}" opacity="${opacity}"/>`;
const hi = (d, opacity = 0.45) => f(d, "#fff", opacity);
const s = (d, color, width) => `<path d="${d}" fill="none" ${line(width, fillOf(color))}/>`;
const o = (cx, cy, rx, paint, { ry = rx, width = 3, turn = 0 } = {}) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fillOf(paint)}" ${width ? line(width) : ""}${turn ? ` transform="rotate(${turn} ${cx} ${cy})"` : ""}/>`;
const at = (body, x, y, scale = 1, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${scale})">${body}</g>`;
const ring = (n, draw) => Array.from({ length: n }, (_, i) => draw((i / n) * Math.PI * 2, i)).join("");
const polar = (cx, cy, r, a) => `${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`;
const burst = (cx, cy, outer, inner, points, start = -Math.PI / 2) => `M${Array.from({ length: points * 2 }, (_, i) => polar(cx, cy, i % 2 ? inner : outer, start + (i * Math.PI) / points)).join("L")}Z`;

/* Lettering drawn from strokes, because an SVG used as an image has no web fonts. */
const GLYPHS = {
  A: "M0 14L5 0L10 14M2 9.5H8", B: "M0 0V14H6Q10 14 10 10.5Q10 7 6 7H0M6 7Q9.4 7 9.4 3.5Q9.4 0 6 0H0", R: "M0 14V0H6Q10 0 10 3.8Q10 7.6 6 7.6H0M5 7.6L10 14",
  S: "M9.6 2Q8 0 5 0Q.4 0 .4 3.5Q.4 7 5 7Q9.8 7 9.8 10.5Q9.8 14 5 14Q2 14 .2 12", P: "M0 14V0H6Q10 0 10 4Q10 8 6 8H0", I: "M5 0V14", N: "M0 14V0L10 14V0",
  J: "M9 0V10Q9 14 5 14Q1 14 0 11", C: "M10 2.5Q8 0 5.2 0Q0 0 0 7Q0 14 5.2 14Q8 14 10 11.5", K: "M0 0V14M10 0L1 8M4 6L10 14", O: "M5 0Q0 0 0 7Q0 14 5 14Q10 14 10 7Q10 0 5 0", T: "M0 0H10M5 0V14",
};
function word(text, cx, cy, height, { fill = "gold", weight = 4, edge = 3, gap = 5 } = {}) {
  const scale = height / 14;
  const width = text.length * 10 + (text.length - 1) * gap;
  const d = [...text].map((ch, i) => `<path transform="translate(${i * (10 + gap)} 0)" d="${GLYPHS[ch]}"/>`).join("");
  const layer = (color, w) => `<g fill="none" stroke="${color}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round">${d}</g>`;
  return at(layer(INK, weight + edge) + layer(fill in PAINTS ? PAINTS[fill][1] : fill, weight) + layer("rgba(255,255,255,.55)", weight * 0.28), cx - (width * scale) / 2, cy - height / 2, scale);
}

/* ── Shared shapes ──────────────────────────────────────────────────────── */

const SEVEN = "M16 14H84V30Q60 52 56 88H31Q34 56 58 34H33V41H16Z";
const FLAME = "M50 3Q58 20 71 30Q75 22 73 14Q95 38 89 64Q84 96 50 97Q16 96 11 64Q8 44 24 26Q25 36 31 40Q35 16 50 3Z";
const STAR = burst(50, 53, 45, 19, 5);
const leaf = (paint = "green") => p("M0 0Q14-18 34-10Q22 10 0 0Z", paint, 2.5);
const coinFace = (paint, inner) => o(50, 50, 42, paint) + o(50, 50, 33, "none", { width: 2 }) + hi("M20 40Q28 18 50 15Q34 24 29 44Z", 0.55) + inner;
const plaque = (paint, trim) => p("M6 27H94V73H6Z", trim) + f("M11 32H89V68H11Z", paint) + hi("M11 32H89V42H11Z", 0.18);
const sevens = {
  classic: () => p(SEVEN, "red", 4) + s("M22 20H77V27Q56 46 50 82", "rgba(255,255,255,.35)", 4),
  flame: () => p(FLAME, "fire") + f("M50 24Q56 40 68 46Q80 70 50 90Q22 82 30 52Q38 52 40 44Q46 38 50 24Z", "#fff3a0", 0.75) + at(p(SEVEN, "red", 5) + s("M22 20H77V27Q56 46 50 82", "rgba(255,255,255,.5)", 4), 20, 27, 0.62),
  gold: () => p(SEVEN, "gold", 4) + s("M22 20H77V27Q56 46 50 82", "rgba(255,255,255,.55)", 3),
  hot: () => p(SEVEN, "fire", 4) + s("M22 20H77V27Q56 46 50 82", "rgba(255,255,255,.55)", 3) + s("M14 94Q20 86 14 78M88 72Q94 62 88 54", "#ff8a3c", 4),
  neon: () => s(SEVEN, "#ff2f7d", 9) + s(SEVEN, "#ffd0e2", 3),
  blue: () => p(SEVEN, "blue", 4) + s("M22 20H77V27Q56 46 50 82", "rgba(255,255,255,.5)", 3),
};
const bars = {
  classic: () => plaque("#241219", "gold") + word("BAR", 50, 50, 24),
  triple: () => [20, 50, 80].map((y) => p(`M10 ${y - 12}H90V${y + 12}H10Z`, "gold", 2.5) + f(`M14 ${y - 8.5}H86V${y + 8.5}H14Z`, "#7c0f1c") + word("BAR", 50, y, 11, { weight: 3.4, edge: 2 })).join(""),
  silver: () => plaque("#1b2433", "silver") + word("BAR", 50, 50, 24, { fill: "#eef4fb" }),
  neon: () => s("M8 28H92V72H8Z", "#24d6e8", 5) + word("BAR", 50, 50, 24, { fill: "#b8fbff", edge: 5 }),
};

/* ── The set ────────────────────────────────────────────────────────────── */

const ART = {
  seven: (look) => (sevens[look] ?? sevens.classic)(),
  bar: (look) => (bars[look] ?? bars.classic)(),
  diamond: () => p("M24 18H76L95 42L50 92L5 42Z", "sky") + f("M24 18L35 42H5Z", "#fff", 0.55) + f("M35 42H65L50 92Z", "#fff", 0.35) + f("M65 42H95L50 92Z", "#0f4aa8", 0.35) + s("M5 42H95M24 18L35 42L50 18L65 42L76 18M35 42L50 92L65 42", "rgba(15,60,120,.65)", 2),
  bell: () => o(50, 82, 10, "copper") + p("M50 10Q58 10 58 18Q78 26 78 52Q79 68 90 76H10Q21 68 22 52Q22 26 42 18Q42 10 50 10Z", "gold") + hi("M31 34Q34 26 42 23Q35 38 34 62H27Q32 50 31 34Z", 0.6) + s("M17 71H83", "rgba(120,60,0,.55)", 3),
  cherry: () => s("M32 62Q36 32 62 16Q66 40 70 58", "#3f7d1d", 5) + at(leaf(), 62, 17, 1, 8) + o(31, 71, 21, "red") + o(71, 69, 21, "red") + hi("M18 66Q20 56 30 55Q23 60 23 70Z", 0.7) + hi("M58 64Q60 54 70 53Q63 58 63 68Z", 0.7),
  lemon: () => p("M9 58Q6 48 16 44Q32 18 60 22Q74 24 82 34Q94 34 92 44Q90 72 60 80Q34 84 20 66Q10 66 9 58Z", "#ffdf3a") + hi("M26 48Q36 30 58 30Q38 38 32 56Z", 0.7) + f("M88 44Q86 68 60 76Q40 80 26 68Q70 74 88 44Z", "#d89a06", 0.55) + at(leaf(), 80, 33, 0.7, -30),
  megabuck: () => at(p("M-40-22H40V22H-40Z", "green") + s("M-34-16H34V16H-34Z", "#e4ffd6", 2) + o(0, 0, 13, "#dff5cc", { width: 2 }) + word("S", 0, 0, 14, { fill: "#14702c", weight: 3, edge: 0 }) + s("M0-11V11", "#14702c", 2), 50, 62, 1, -8) + p("M22 36L16 10L34 22L50 5L66 22L84 10L78 36Z", "gold") + [22, 50, 78].map((x) => o(x === 50 ? 50 : x === 22 ? 16 : 84, x === 50 ? 5 : 10, 4, "ruby", { width: 2 })).join("") + hi("M26 32L22 18L34 27Z"),
  wheel: () => o(50, 50, 44, "gold") + ring(8, (a, i) => `<path d="M50 50L${polar(50, 50, 37, a)}A37 37 0 0 1 ${polar(50, 50, 37, a + Math.PI / 4)}Z" fill="${["#e0232e", "#ffd34d", "#1f86d8", "#33a852"][i % 4]}" ${line(1.5)}/>`) + o(50, 50, 10, "gold", { width: 2.5 }) + ring(12, (a) => `<circle cx="${polar(50, 50, 40.5, a).split(" ")[0]}" cy="${polar(50, 50, 40.5, a).split(" ")[1]}" r="2" fill="#fff"/>`) + p("M42 0H58L50 15Z", "red", 2.5),
  spin: () => p(burst(50, 50, 49, 41, 16), "gold", 2.5) + o(50, 50, 37, "purple") + s("M26 34A29 29 0 0 1 74 34M74 66A29 29 0 0 1 26 66", "#ffe08c", 5) + p("M68 22L82 36L65 41Z", "gold", 2) + p("M32 78L18 64L35 59Z", "gold", 2) + word("SPIN", 50, 50, 17, { fill: "#fff6cf", weight: 4.4 }),
  buffalo: () => p("M14 26Q2 34 6 50Q16 52 24 42L30 58Q30 82 44 94H56Q70 82 70 58L76 42Q84 52 94 50Q98 34 86 26Q88 38 74 36Q66 20 50 20Q34 20 26 36Q12 38 14 26Z", "hide") + f("M14 26Q2 34 6 50Q16 52 24 42L27 37Q12 38 14 26ZM86 26Q98 34 94 50Q84 52 76 42L73 37Q88 38 86 26Z", "ivory") + p("M30 34Q50 18 70 34Q66 48 50 46Q34 48 30 34Z", "brown", 2) + o(38, 57, 3.6, "#ffcf3f", { width: 2 }) + o(62, 57, 3.6, "#ffcf3f", { width: 2 }) + o(50, 82, 13, "#2b1309", { ry: 9, width: 2 }) + o(45, 82, 2.6, "#000", { width: 0 }) + o(55, 82, 2.6, "#000", { width: 0 }) + hi("M38 28Q48 24 58 26Q46 30 40 36Z", 0.3),
  gold: () => p("M22 40H78L92 74H8Z", "gold") + p("M30 22H70L78 40H22Z", "gold", 2.5) + f("M34 26H66L70 35H30Z", "#fff6cf", 0.8) + s("M26 48L16 69M74 48L84 69", "rgba(120,60,0,.5)", 2) + p(burst(78, 24, 14, 3.5, 4), "#fff", 0),
  sunset: () => `<clipPath id="round"><circle cx="50" cy="50" r="43"/></clipPath><g clip-path="url(#round)">${f("M0 0H100V100H0Z", "fire")}${o(50, 58, 22, "#fff3a0", { width: 0 })}${f("M0 60L20 44L34 58L56 38L76 58L100 46V100H0Z", "#5b1a2e")}${f("M0 74Q30 62 52 74T100 70V100H0Z", "#2a0c1c")}${s("M10 30H34M62 22H90", "rgba(255,255,255,.55)", 3)}</g>${o(50, 50, 43, "none", { width: 4 })}`,
  eagle: () => p("M50 24Q66 24 72 12Q82 20 97 18Q92 42 68 50L62 76L50 90L38 76L32 50Q8 42 3 18Q18 20 28 12Q34 24 50 24Z", "brown") + p("M38 30Q38 14 52 14Q66 16 66 30Q74 34 70 44Q64 38 58 40Q50 50 42 44Q36 38 38 30Z", "ivory", 2.5) + p("M58 34Q72 30 72 46Q64 40 57 42Z", "gold", 2) + o(53, 29, 3, INK, { width: 0 }) + s("M16 26Q26 34 36 34M84 26Q78 34 70 36", "rgba(255,255,255,.35)", 3),
  ace: () => p("M39 8H61L92 92H69L63.5 75H36.5L31 92H8ZM50 32L42.5 58H57.5Z", "red", 4) + s("M41 14L14 88", "rgba(255,255,255,.45)", 3.5),
  king: () => p("M14 8H36V40L62 8H90L58 46L92 92H64L43 62L36 70V92H14Z", "blue", 4) + s("M19 14V86", "rgba(255,255,255,.45)", 3.5),
  freecoin: () => coinFace("gold", p(burst(50, 50, 28, 13, 5), "red", 2.5) + ring(16, (a) => `<circle cx="${polar(50, 50, 37.5, a).split(" ")[0]}" cy="${polar(50, 50, 37.5, a).split(" ")[1]}" r="1.8" fill="#8a4a05"/>`)),
  crown: () => p("M12 74L6 28L30 48L50 14L70 48L94 28L88 74Z", "gold") + p("M12 74H88V88H12Z", "gold", 2.5) + [[6, 26, "ruby"], [50, 13, "blue"], [94, 26, "ruby"]].map(([x, y, c]) => o(x, y, 5.5, c, { width: 2 })).join("") + [28, 50, 72].map((x, i) => o(x, 81, 4, ["emerald", "ruby", "emerald"][i], { width: 1.5 })).join("") + hi("M18 66L14 40L30 54Z", 0.6),
  star: () => p(STAR, "gold", 4) + f("M50 8L61 38L50 53Z", "#fff", 0.6) + f("M93 40L68 57L50 53Z", "#a8640c", 0.35) + f("M77 90L50 72V53Z", "#a8640c", 0.35),
  jackpot: () => p(burst(50, 50, 48, 38, 14), "red", 2.5) + o(50, 50, 35, "gold", { width: 2.5 }) + p("M4 36H96L90 50L96 64H4L10 50Z", "ruby", 3) + word("JACKPOT", 50, 50, 13, { fill: "#fff6cf", weight: 3.4, edge: 2 }) + [30, 50, 70].map((x) => p(burst(x, 25, 5, 2, 5) + burst(x, 76, 5, 2, 5), "#fff", 1)).join(""),
  ghost: () => p("M50 8Q80 8 80 46V88L69 78L60 90L50 79L40 90L31 78L20 88V46Q20 8 50 8Z", "ivory") + o(39, 42, 6, INK, { ry: 9, width: 0 }) + o(61, 42, 6, INK, { ry: 9, width: 0 }) + o(50, 62, 7, INK, { ry: 9, width: 0 }) + hi("M28 38Q30 18 46 14Q36 24 34 44Z", 0.9),
  mummy: () => p("M50 8Q80 8 80 42Q80 92 50 92Q20 92 20 42Q20 8 50 8Z", "ivory") + f("M22 38Q50 30 78 38V52Q50 46 22 52Z", INK) + o(39, 44, 5, "#ffe14d", { width: 0 }) + o(61, 44, 5, "#ffe14d", { width: 0 }) + s("M24 26Q48 34 72 20M23 60Q50 54 78 64M26 74Q52 80 74 72M36 88Q50 82 62 88", "#b39c72", 3),
  yeti: () => p("M50 6L60 14L72 10L76 24L90 30L84 44L94 60L82 68L82 84L66 84L50 96L34 84L18 84L18 68L6 60L16 44L10 30L24 24L28 10L40 14Z", "sky") + p("M28 44Q28 28 50 28Q72 28 72 44Q74 74 50 78Q26 74 28 44Z", "#5f86a8", 2.5) + o(40, 46, 4.5, "#fff", { width: 2 }) + o(60, 46, 4.5, "#fff", { width: 2 }) + p("M36 60H64Q62 72 50 72Q38 72 36 60Z", INK, 1) + f("M39 60L43 67L47 60ZM53 60L57 67L61 60Z", "#fff"),
  moon: () => p("M64 8Q34 16 34 50Q34 84 64 92Q14 98 12 50Q14 2 64 8Z", "gold") + hi("M44 14Q22 24 21 50Q24 30 44 14Z", 0.7) + p(burst(72, 34, 14, 5, 5), "#fff6cf", 2) + p(burst(84, 64, 8, 3, 5), "#fff6cf", 1.5),
  skull: () => p("M50 8Q88 8 88 44Q88 60 76 66V82H60V90H40V82H24V66Q12 60 12 44Q12 8 50 8Z", "ivory") + o(34, 46, 11, INK, { width: 0 }) + o(66, 46, 11, INK, { width: 0 }) + f("M50 56L57 69H43Z", INK) + s("M42 76V86M50 76V88M58 76V86", INK, 3) + o(34, 47, 4, "#7bf05a", { width: 0 }) + o(66, 47, 4, "#7bf05a", { width: 0 }),
  bat: () => p("M50 40L42 26L38 36Q18 22 2 30Q14 40 14 58Q24 50 32 58Q38 58 42 70L50 82L58 70Q62 58 68 58Q76 50 86 58Q86 40 98 30Q82 22 62 36L58 26Z", "night") + o(44, 48, 3, "#ff5a5a", { width: 0 }) + o(56, 48, 3, "#ff5a5a", { width: 0 }) + f("M45 56H55L52 62H48Z", "#fff") + s("M10 34Q24 34 34 46M90 34Q76 34 66 46", "rgba(200,170,255,.45)", 2),
  cauldron: () => p("M30 34Q26 14 42 20Q44 4 58 14Q74 10 70 32Z", "lime") + o(39, 12, 4, "lime", { width: 2 }) + o(66, 7, 3, "lime", { width: 2 }) + p("M16 40Q2 92 38 90H62Q98 92 84 40Z", "onyx") + p("M8 32H92V44H8Z", "onyx") + hi("M20 52Q16 72 28 82Q20 82 16 70Q14 60 20 52Z", 0.4) + p("M26 86L20 97M74 86L80 97", "none", 6),
  witch: () => p("M50 2L62 34H88Q92 42 78 44H22Q8 42 12 34H36Z", "night") + p("M28 44H72Q74 82 52 94Q28 82 28 44Z", "lime") + s("M34 30H66", "#ffb31f", 5) + o(40, 58, 3.4, INK, { width: 0 }) + o(61, 58, 3.4, INK, { width: 0 }) + p("M50 58Q62 68 52 74Q46 72 48 64Z", "green", 2) + s("M42 82Q52 86 60 80", INK, 3) + p("M22 44Q14 70 24 86L30 60ZM78 44Q86 70 76 86L70 60Z", "#25152e", 2),
  slipper: () => p("M8 60Q20 74 44 60Q58 50 66 28Q76 18 90 26Q94 48 86 88H78Q78 66 70 62Q56 82 28 82Q8 80 8 60Z", "ruby") + p("M34 58Q26 46 40 44Q50 52 60 44Q68 54 54 62Q48 58 40 64Z", "red", 2) + [[20, 70], [34, 74], [50, 70], [80, 40], [72, 46]].map(([x, y]) => f(burst(x, y, 5, 1.4, 4), "#fff", 0.95)).join(""),
  emerald: () => p("M32 10H68L90 32V68L68 90H32L10 68V32Z", "emerald") + s("M32 10L38 30H62L68 10M90 32L70 38V62L90 68M68 90L62 70H38L32 90M10 68L30 62V38L10 32M38 30L30 38M62 30L70 38M70 62L62 70M38 70L30 62", "rgba(0,60,40,.6)", 2) + hi("M32 10H68L62 30H38Z", 0.5) + f("M38 70H62L68 90H32Z", "#01382a", 0.35),
  tin: () => p("M50 2L66 28H34Z", "steel") + p("M24 32Q24 26 50 26Q76 26 76 32V70Q76 92 50 92Q24 92 24 70Z", "silver") + o(38, 48, 5, "#fff", { width: 2.5 }) + o(62, 48, 5, "#fff", { width: 2.5 }) + o(38, 49, 2, INK, { width: 0 }) + o(62, 49, 2, INK, { width: 0 }) + p("M50 54L56 66H44Z", "steel", 2) + s("M36 76Q50 84 64 76", INK, 3) + [30, 70].map((x) => o(x, 34, 2, "#66758a", { width: 0 }) + o(x, 84, 2, "#66758a", { width: 0 })).join(""),
  lion: () => p(burst(50, 50, 48, 38, 13), "copper") + p("M26 36Q34 24 50 26Q66 24 74 36Q80 66 50 82Q20 66 26 36Z", "sand", 2.5) + o(39, 46, 4, INK, { width: 0 }) + o(61, 46, 4, INK, { width: 0 }) + p("M42 56H58L50 65Z", "brown", 2) + s("M50 65V71M40 71Q45 77 50 71Q55 77 60 71", INK, 3) + p("M50 27L40 14L47 16L50 6L53 16L60 14Z", "red", 2),
  scarecrow: () => p("M50 4Q62 10 68 32H32Q38 10 50 4Z", "brown") + p("M10 34Q50 22 90 34Q88 42 50 42Q12 42 10 34Z", "brown", 2.5) + p("M26 42H74Q78 86 50 90Q22 86 26 42Z", "sand") + s("M24 46L12 56M25 56L12 70M76 46L88 56M75 56L88 70", "#e3b341", 5) + s("M34 52L42 58M42 52L34 58M58 52L66 58M66 52L58 58", INK, 3) + p("M50 60L55 68H45Z", "orange", 2) + s("M36 76H64M42 72V80M50 72V80M58 72V80", INK, 2.5),
  balloon: () => p("M50 3Q86 5 84 38Q82 54 60 68H40Q18 54 16 38Q14 5 50 3Z", "emerald") + f("M50 3Q66 8 66 38Q64 56 55 68H45Q36 56 34 38Q34 8 50 3Z", "gold") + s("M34 38Q34 8 50 3Q66 8 66 38Q64 56 55 68M34 38Q36 56 45 68", INK, 2) + hi("M24 34Q24 16 38 10Q30 20 30 38Z", 0.5) + s("M40 68L42 80M60 68L58 80", INK, 2.5) + p("M38 79H62L59 95H41Z", "copper", 2.5),
  guardian: () => p("M18 20Q30 4 40 20Q50 12 60 20Q70 4 82 20Q90 40 80 52Q84 82 50 96Q16 82 20 52Q10 40 18 20Z", "emerald") + p("M28 40L46 48L42 56Q30 56 28 40ZM72 40L54 48L58 56Q70 56 72 40Z", "gold", 2) + o(38, 50, 2.4, INK, { width: 0 }) + o(62, 50, 2.4, INK, { width: 0 }) + p("M38 68Q50 60 62 68Q62 82 50 86Q38 82 38 68Z", "jade", 2) + f("M42 71L46 80L49 71ZM51 71L54 80L58 71Z", "#fff") + s("M50 22V36M42 26V34M58 26V34", "#04573f", 3),
  shield: () => p("M50 5Q70 16 90 16Q92 70 50 95Q8 70 10 16Q30 16 50 5Z", "silver") + p("M50 14Q66 22 81 23Q82 64 50 84Q18 64 19 23Q34 22 50 14Z", "blue", 2) + f("M50 14Q66 22 81 23L80 46H50ZM50 46V84Q24 68 20 46Z", "gold") + s("M50 14V84M20 46H80", INK, 2),
  sword: () => at(p("M-7 26V-36L0-50L7-36V26Z", "silver") + s("M0-40V22", "rgba(60,80,100,.7)", 2) + p("M-24 24H24V33H-24Z", "gold", 2.5) + p("M-5 33H5V50H-5Z", "brown", 2.5) + o(0, 53, 6, "ruby", { width: 2.5 }), 50, 48, 0.9, 38),
  gem: () => p("M50 6L90 34L74 88H26L10 34Z", "purple") + f("M50 6L66 38H34Z", "#fff", 0.6) + f("M34 38H66L58 88H42Z", "#fff", 0.2) + f("M66 38L90 34L74 88H58Z", "#260a54", 0.4) + s("M10 34L34 38H66L90 34M34 38L50 6L66 38M34 38L26 88M66 38L74 88", "rgba(40,10,80,.6)", 2),
  coin: () => coinFace("gold", p("M39 39H61V61H39Z", "#7a4206", 2.5) + s("M50 20V31M50 69V80M20 50H31M69 50H80", "#8a4a05", 4)),
  tiger: () => o(20, 24, 11, "orange") + o(80, 24, 11, "orange") + p("M50 12Q90 14 88 50Q86 90 50 92Q14 90 12 50Q10 14 50 12Z", "orange") + p("M50 54Q74 54 70 72Q64 88 50 88Q36 88 30 72Q26 54 50 54Z", "ivory", 2) + f("M46 14H54L50 34ZM32 18L40 18L41 34ZM68 18L60 18L59 34ZM13 44L30 50L13 54ZM87 44L70 50L87 54ZM15 64L29 64L18 72ZM85 64L71 64L82 72Z", INK) + o(35, 47, 6, "#d8f25a", { width: 2.5 }) + o(65, 47, 6, "#d8f25a", { width: 2.5 }) + o(35, 47, 2, INK, { width: 0, ry: 4 }) + o(65, 47, 2, INK, { width: 0, ry: 4 }) + p("M43 60H57L50 68Z", "rose", 2) + s("M50 68V74M40 75Q45 81 50 74Q55 81 60 75", INK, 2.5),
  dragon: () => p("M20 12Q30 14 34 26Q42 18 50 18Q58 18 66 26Q70 14 80 12Q80 28 74 36Q92 44 82 58Q92 66 76 70Q72 92 50 94Q28 92 24 70Q8 66 18 58Q8 44 26 36Q20 28 20 12Z", "red") + p("M28 40L46 47Q42 58 32 54ZM72 40L54 47Q58 58 68 54Z", "gold", 2) + o(39, 49, 2.4, INK, { width: 0 }) + o(61, 49, 2.4, INK, { width: 0 }) + p("M34 66Q50 56 66 66Q66 84 50 86Q34 84 34 66Z", "gold", 2) + o(44, 68, 2.4, INK, { width: 0 }) + o(56, 68, 2.4, INK, { width: 0 }) + f("M38 76L42 84L46 77ZM54 77L58 84L62 76Z", "#fff") + s("M30 66Q12 74 8 90M70 66Q88 74 92 90", "#ffd34d", 3) + p("M50 20L56 32H44Z", "gold", 2),
  pearl: () => p("M6 58Q10 28 50 26Q90 28 94 58Q90 88 50 90Q10 88 6 58Z", "teal") + s("M50 88L22 38M50 88L50 30M50 88L78 38M50 88L10 56M50 88L90 56", "rgba(0,70,80,.6)", 2.5) + o(50, 46, 22, "ivory") + hi("M36 42Q38 30 50 29Q42 34 41 46Z", 1) + f("M66 52Q62 66 48 66Q60 60 62 46Z", "#e6b9d8", 0.8),
  fan: () => p("M50 88L6 40Q24 8 50 8Q76 8 94 40Z", "red") + s("M50 86L14 34M50 86L30 18M50 86L50 10M50 86L70 18M50 86L86 34", "#ffd34d", 3) + s("M18 48Q32 26 50 26Q68 26 82 48", "#ffe08c", 4) + p("M44 78H56L53 97H47Z", "gold", 2.5) + o(50, 40, 7, "gold", { width: 2 }),
  lantern: () => s("M50 2V12", INK, 4) + p("M34 12H66V20H34Z", "gold", 2.5) + p("M34 20H66Q92 28 90 47Q90 66 66 74H34Q10 66 10 47Q8 28 34 20Z", "red") + s("M38 21Q24 47 38 73M50 20V74M62 21Q76 47 62 73", "rgba(120,0,16,.7)", 2.5) + o(50, 47, 13, "#ffe9a0", { ry: 18, width: 0 }) + p("M34 74H66V81H34Z", "gold", 2.5) + s("M42 82V97M50 82V99M58 82V97", "#ffb31f", 3),
  envelope: () => p("M16 8H84V92H16Z", "red") + f("M16 8H84L50 44Z", "#8d0a18") + s("M16 8L50 44L84 8", "#ffd34d", 3) + o(50, 52, 17, "gold", { width: 2.5 }) + p("M44 46H56V58H44Z", "#7a4206", 2) + s("M26 80H74M34 86H66", "#ffd34d", 2.5),
  obsidian: () => p("M40 4L70 12L90 46L74 90L30 96L8 58L16 22Z", "onyx") + f("M40 4L52 44L16 22Z", "#b9c2d8", 0.55) + f("M52 44L90 46L70 12L40 4Z", "#fff", 0.22) + f("M52 44L74 90L30 96Z", "#7d5cff", 0.32) + s("M40 4L52 44L16 22M52 44L90 46M52 44L74 90M52 44L30 96M52 44L8 58", "rgba(200,205,230,.5)", 1.8),
  whale: () => p("M6 52Q6 26 40 26Q66 28 74 50Q82 48 82 34Q72 32 70 20Q82 18 87 28Q92 18 100 22Q98 34 91 36Q94 74 56 80Q12 82 6 52Z", "blue") + f("M9 60Q30 70 62 62Q56 78 38 79Q14 78 9 60Z", "#e6faff", 0.9) + o(24, 48, 3.4, INK, { width: 0 }) + s("M34 20Q30 8 22 12M34 20Q38 8 46 12M34 24V14", "#8fdcf7", 4) + hi("M20 36Q30 30 44 32Q30 34 22 42Z", 0.6),
  champagne: () => at(p("M-14 48V4Q-13-12-6-18V-34H6V-18Q13-12 14 4V48Z", "emerald") + p("M-7-40H7V-20H-7Z", "gold", 2.5) + p("M-14 10H14V32H-14Z", "ivory", 2) + p(burst(0, 21, 8, 3.4, 5), "gold", 1) + hi("M-10 4V46H-7V2Z", 0.5), 38, 48, 0.98, -12) + p("M62 34H90Q92 58 76 62Q60 58 62 34Z", "sky", 2.5) + f("M64 44H88Q87 58 76 60Q65 57 64 44Z", "gold") + s("M76 62V86M66 88H86", INK, 4) + [[70, 28], [80, 22], [74, 14]].map(([x, y]) => o(x, y, 3, "#fff6cf", { width: 1.5 })).join(""),
  chip: () => o(50, 50, 44, "ruby") + ring(8, (a) => `<path d="M${polar(50, 50, 43, a - 0.17)}L${polar(50, 50, 43, a + 0.17)}L${polar(50, 50, 31, a + 0.2)}L${polar(50, 50, 31, a - 0.2)}Z" fill="#fff"/>`) + o(50, 50, 29, "ivory", { width: 2.5 }) + p(burst(50, 50, 20, 8.5, 5), "ruby", 2) + hi("M16 40Q24 16 48 12Q30 22 25 44Z", 0.35),
  vault: () => p("M8 8H92V88H8Z", "steel") + o(50, 48, 33, "silver") + o(50, 48, 25, "steel", { width: 2.5 }) + ring(8, (a) => `<circle cx="${polar(50, 48, 29, a).split(" ")[0]}" cy="${polar(50, 48, 29, a).split(" ")[1]}" r="2.4" fill="#42536a"/>`) + s("M50 28V68M30 48H70M36 34L64 62M64 34L36 62", "#ffd34d", 5) + o(50, 48, 8, "gold", { width: 2.5 }) + p("M16 88H32V96H16ZM68 88H84V96H68Z", "steel", 2.5),
  obelisk: () => p("M50 3L62 18L68 82H32L38 18Z", "sand") + f("M50 3L62 18L68 82H52Z", "#7a4d18", 0.35) + p("M50 3L62 18H38Z", "gold", 2) + p("M20 82H80V94H20Z", "sand") + s("M46 28H54M45 38L55 44M50 50V60M44 66H56M46 72H54", "#6b3f12", 3),
  scarab: () => p("M50 26Q20 8 2 32Q14 62 40 56ZM50 26Q80 8 98 32Q86 62 60 56Z", "gold", 2.5) + s("M10 34Q24 26 42 36M16 44Q28 38 42 44M90 34Q76 26 58 36M84 44Q72 38 58 44", "#1f86d8", 4) + o(50, 60, 21, "teal", { ry: 28 }) + p("M34 38Q36 22 50 22Q64 22 66 38Q50 46 34 38Z", "teal", 2.5) + s("M50 42V87M32 62L20 72M34 74L24 86M68 62L80 72M66 74L76 86", INK, 3) + o(50, 13, 9, "red", { width: 2.5 }) + hi("M38 54Q38 72 44 80Q34 74 34 58Z", 0.5),
  ankh: () => p("M50 4Q74 4 72 28Q70 40 58 48H88V62H58V96H42V62H12V48H42Q30 40 28 28Q26 4 50 4ZM50 16Q38 16 40 28Q42 38 50 44Q58 38 60 28Q62 16 50 16Z", "gold").replace("/>", ' fill-rule="evenodd"/>') + s("M50 54V90M20 55H80", "#1f86d8", 4),
  sphinx: () => p("M50 6Q74 6 80 32L94 78Q72 90 68 66H32Q28 90 6 78L20 32Q26 6 50 6Z", "gold") + s("M22 36L14 76M29 40L23 80M78 36L86 76M71 40L77 80", "#1f55b8", 5) + p("M32 30Q50 18 68 30Q72 64 50 76Q28 64 32 30Z", "skin", 2.5) + s("M36 42Q42 38 47 42M53 42Q58 38 64 42M44 60Q50 64 56 60M50 44V54", INK, 3) + p("M46 72H54L52 96H48Z", "blue", 2) + p("M45 8H55L50 24Z", "red", 2),
  pyramid: () => o(74, 24, 13, "#ffd34d", { width: 2 }) + p("M50 12L96 86H4Z", "sand") + f("M50 12L96 86H62Z", "#7a4d18", 0.55) + s("M34 38H56M26 52H58M17 67H60", "rgba(100,60,20,.6)", 2.5) + p("M50 12L60 28H40Z", "gold", 2),
  eye: () => p("M4 46Q28 18 56 22Q82 26 96 46Q74 68 48 66Q22 64 4 46Z", "ivory") + o(50, 44, 17, "blue") + o(50, 44, 8, INK, { width: 0 }) + hi("M40 36Q44 30 50 30Q46 36 46 42Z", 1) + s("M8 26Q34 4 66 10Q84 14 94 28", "#d08a12", 6) + s("M44 66L38 92M60 66Q64 86 82 88Q90 84 84 78Q78 76 78 82", "#d08a12", 6),
  castle: () => p("M8 34V22H16V28H22V22H30V34L28 42V90H10V42ZM92 34V22H84V28H78V22H70V34L72 42V90H90V42Z", "ivory") + p("M28 46H34V52H42V46H58V52H66V46H72V90H28Z", "silver") + p("M19 4L33 22H5ZM81 4L95 22H67Z", "red", 2.5) + p("M40 90V72Q50 58 60 72V90Z", "brown", 2.5) + p("M50 22L68 46H32Z", "blue", 2.5) + s("M50 22V8", INK, 3) + p("M50 8L66 13L50 18Z", "gold", 2) + f("M16 50H22V60H16ZM78 50H84V60H78Z", INK),
  lance: () => s("M8 92L70 30", "#7a4420", 9) + s("M8 92L70 30", "#ffd34d", 3) + p("M92 8L78 38L62 22Z", "silver") + p("M34 52Q46 50 50 66L38 76Q24 70 24 60Z", "steel") + p("M56 34Q34 20 14 30L24 36L16 46Q36 40 52 46Z", "red", 2.5),
  helmet: () => p("M50 14Q24 0 8 22Q22 20 30 30Z", "red") + p("M24 38Q24 14 50 14Q78 14 78 40V64Q74 92 50 94Q26 92 24 64Z", "silver") + f("M24 44H60L78 38V52L60 58H24Z", INK) + s("M34 68H52M34 76H50M36 84H48", INK, 3) + s("M56 16V94", "rgba(60,80,100,.55)", 2.5) + hi("M32 36Q34 22 46 20Q38 28 38 38Z", 0.8),
  banner: () => s("M14 4V97", "#7a4420", 6) + o(14, 5, 5, "gold", { width: 2 }) + p("M18 12H92L78 38L92 64H18Z", "ruby") + p("M18 12H40V64H18Z", "gold", 2) + p(burst(62, 38, 14, 6, 5), "gold", 2),
  trumpet: () => p("M4 44H62Q80 42 94 18V80Q80 56 62 54H4Z", "gold") + s("M18 54V68Q18 78 30 78H48Q58 78 58 68V54", "#b9770e", 6) + s("M30 34V44M40 34V44M50 34V44", INK, 5) + p("M26 56H60L54 96L43 86L32 96Z", "blue", 2.5) + hi("M8 46H62Q74 44 84 32Q76 48 62 50H8Z", 0.7) + p(burst(43, 70, 9, 4, 5), "gold", 1.5),
  fountain: () => s("M50 64Q50 8 50 8M50 40Q46 10 28 16Q18 22 18 42M50 40Q54 10 72 16Q82 22 82 42M50 54Q46 34 36 38Q30 44 30 56M50 54Q54 34 64 38Q70 44 70 56", "#8fdcf7", 5) + s("M50 60V12", "#fff", 2) + p("M10 62H90Q86 80 60 82V88H74V96H26V88H40V82Q14 80 10 62Z", "ivory") + f("M16 65H84Q82 70 78 73H22Q18 70 16 65Z", "sky"),
  glass: () => p("M26 6H74Q78 48 54 58V84H70V93H30V84H46V58Q22 48 26 6Z", "sky") + f("M28 26H72Q70 46 50 52Q30 46 28 26Z", "gold") + hi("M31 10H37Q34 38 44 50Q30 42 31 10Z", 0.9) + [[46, 34], [56, 40], [52, 18]].map(([x, y]) => o(x, y, 2.6, "#fff", { width: 0 })).join(""),
  orchid: () => ring(3, (a) => o(50, 50, 13, "pink", { ry: 24, width: 2.5 }).replace("/>", ` transform="rotate(${(a * 180) / Math.PI} 50 50) translate(0 -23)"/>`)) + at(p("M0 0Q-34-22-40 6Q-26 24 0 0ZM0 0Q34-22 40 6Q26 24 0 0Z", "rose", 2.5), 50, 48) + p("M50 46Q66 54 58 70Q50 76 42 70Q34 54 50 46Z", "purple", 2.5) + o(50, 50, 6, "gold", { width: 2 }),
  bloom: () => ring(8, (a) => o(50, 50, 11, "rose", { ry: 18, width: 2.5 }).replace("/>", ` transform="rotate(${(a * 180) / Math.PI} 50 50) translate(0 -27)"/>`)) + o(50, 50, 17, "gold") + ring(8, (a) => `<circle cx="${polar(50, 50, 10, a).split(" ")[0]}" cy="${polar(50, 50, 10, a).split(" ")[1]}" r="2" fill="#a8640c"/>`),
  marble: () => p("M22 8H78V20H70V80H78V92H22V80H30V20H22Z", "ivory") + s("M38 22V78M46 22V78M54 22V78M62 22V78", "rgba(120,100,70,.55)", 3) + s("M24 14H76M24 86H76", "#d08a12", 3),
  stadium: () => p("M4 56Q4 28 50 28Q96 28 96 56V70Q94 90 50 90Q6 90 4 70Z", "navy") + o(50, 54, 38, "green", { ry: 18 }) + s("M50 37V71M22 47Q28 54 22 62M78 47Q72 54 78 62", "#fff", 2.5) + o(50, 54, 7, "none", { width: 0 }) + s("M12 32V10M88 32V10", INK, 4) + p("M3 4H21V14H3ZM79 4H97V14H79Z", "#fff6cf", 2) + s("M8 74H92M14 82H86", "rgba(140,190,255,.6)", 2),
  neon: () => s("M12 14H88V76H12Z", "#ff2f9e", 6) + s("M12 14H88V76H12Z", "#ffd0ea", 2) + s("M50 24L58 40H74L61 50L66 66L50 56L34 66L39 50L26 40H42Z", "#24d6e8", 5) + s("M50 24L58 40H74L61 50L66 66L50 56L34 66L39 50L26 40H42Z", "#e0fdff", 1.6) + s("M36 78V94M64 78V94", "#7b88a0", 5),
  flash: () => p("M58 3L16 54H42L32 97L86 38H56L72 3Z", "gold", 4) + f("M58 3L16 54H30L62 10Z", "#fff", 0.6),
  vamp: () => p("M12 60Q4 10 50 8Q96 10 88 60L80 88L72 60Q74 34 50 34Q26 34 28 60L20 88Z", "onyx") + p("M28 38L50 24L72 38Q76 70 50 86Q24 70 28 38Z", "ivory", 2.5) + p("M50 22L58 34H42Z", "onyx", 1) + s("M34 44L45 48M66 44L55 48", INK, 3) + o(40, 52, 3, "#e0134e", { width: 0 }) + o(60, 52, 3, "#e0134e", { width: 0 }) + p("M36 66Q50 60 64 66Q56 74 50 72Q44 74 36 66Z", "ruby", 2) + f("M42 69L45 78L47 70ZM53 70L55 78L58 69Z", "#fff") + p("M20 84L50 96L80 84L64 78L50 90L36 78Z", "red", 2),
  dice: () => at(p("M-24-24H24V24H-24Z", "red") + [[-12, -12], [12, -12], [0, 0], [-12, 12], [12, 12]].map(([x, y]) => o(x, y, 4.4, "#fff", { width: 0 })).join(""), 36, 40, 1, -14) + at(p("M-22-22H22V22H-22Z", "ivory") + [[-10, -10], [10, 10], [0, 0]].map(([x, y]) => o(x, y, 4.4, INK, { width: 0 })).join(""), 68, 68, 1, 16),
  boat: () => p("M52 8L82 58H52Z", "ivory") + p("M48 16L22 58H48Z", "orange", 2.5) + s("M50 4V66", INK, 4) + p("M4 58Q14 66 50 66Q86 66 98 48Q92 84 66 86H34Q10 84 4 58Z", "brown") + s("M16 74H84", "#ffd34d", 3) + s("M4 95Q16 88 28 95T52 95T76 95T98 94", "#3aa0d8", 4),
  lotus: () => p("M50 20Q66 44 50 78Q34 44 50 20Z", "pink") + p("M24 32Q46 44 50 78Q22 70 24 32ZM76 32Q54 44 50 78Q78 70 76 32Z", "pink", 2.5) + p("M4 52Q34 48 50 78Q16 84 4 52ZM96 52Q66 48 50 78Q84 84 96 52Z", "rose", 2.5) + s("M14 90Q32 82 50 90T86 90", "#3aa0d8", 5) + o(50, 74, 5, "gold", { width: 2 }),
  cobra: () => p("M30 92Q20 84 32 78Q48 74 42 64Q8 56 20 26Q28 6 50 6Q72 6 80 26Q92 56 58 64Q54 74 66 76Q84 80 80 94Z", "emerald") + s("M30 30Q28 48 40 54M70 30Q72 48 60 54", "#ffd34d", 5) + p("M38 18Q50 10 62 18Q64 38 50 44Q36 38 38 18Z", "lime", 2.5) + o(44, 26, 2.6, "#e0134e", { width: 0 }) + o(56, 26, 2.6, "#e0134e", { width: 0 }) + s("M50 44V54M50 54L46 60M50 54L54 60", "#e0134e", 2.5) + s("M44 80H64", "#ffd34d", 3),
  sun: () => p(burst(50, 50, 49, 30, 12), "fire") + o(50, 50, 27, "gold") + s("M38 46Q42 42 46 46M54 46Q58 42 62 46M40 58Q50 66 60 58", "#8a4a05", 3) + hi("M30 44Q34 30 48 27Q38 34 36 48Z", 0.7),
  flame: () => p(FLAME, "fire") + f("M50 40Q56 54 66 60Q72 84 50 92Q28 84 34 62Q42 60 42 54Q48 50 50 40Z", "#fff3a0", 0.95),
  table: () => o(50, 60, 45, "brown", { ry: 30 }) + o(50, 54, 45, "copper", { ry: 30 }) + ring(12, (a) => `<path d="M50 54L${(50 + Math.cos(a) * 42).toFixed(1)} ${(54 + Math.sin(a) * 27).toFixed(1)}" ${line(2)}/>`) + o(50, 54, 15, "red", { ry: 10, width: 2.5 }) + p("M50 8L56 40H60V46H52V54H48V46H40V40H44Z", "silver", 2),
  chalice: () => p("M20 10H80Q82 50 56 56V78H72V92H28V78H44V56Q18 50 20 10Z", "gold") + s("M22 24H78", "#a8640c", 3) + [34, 50, 66].map((x, i) => o(x, 36, 4.5, ["ruby", "emerald", "ruby"][i], { width: 2 })).join("") + hi("M27 14H33Q32 38 42 48Q27 40 27 14Z", 0.7),
  grail: () => p(burst(50, 40, 49, 30, 14), "#fff3b0", 0).replace("/>", ' opacity=".75"/>') + at(ART.chalice(), 14, 12, 0.72) + o(50, 19, 21, "ivory", { ry: 5, width: 2 }),
  cross: () => p("M38 6H62V38H94V62H62V94H38V62H6V38H38Z", "red") + s("M44 12H56V44H88V56H56V88H44V56H12V44H44Z", "#ffd34d", 2.5) + o(50, 50, 9, "gold", { width: 2.5 }),
  lake: () => `<clipPath id="round"><circle cx="50" cy="50" r="43"/></clipPath><g clip-path="url(#round)">${f("M0 0H100V100H0Z", "night")}${f("M0 52L22 26L38 44L58 20L82 46L100 36V60H0Z", "#5a63a8")}${f("M0 56H100V100H0Z", "blue")}${s("M18 66H42M54 74H84M26 84H62M60 62H78", "#c9f2ff", 3)}${o(72, 24, 7, "#fff6cf", { width: 0 })}</g>${o(50, 50, 43, "none", { width: 4 })}`,
  spark: () => p(burst(50, 50, 48, 12, 4), "gold") + p(burst(50, 50, 30, 10, 4, -Math.PI / 4), "#fff6cf", 2) + o(50, 50, 8, "#fff", { width: 0 }),
  glassflower: () => ring(6, (a, i) => o(50, 50, 14, ["orange", "teal", "rose"][i % 3], { ry: 21, width: 2.5 }).replace("/>", ` opacity=".94" transform="rotate(${(a * 180) / Math.PI} 50 50) translate(0 -25)"/>`)) + o(50, 50, 13, "gold", { width: 2.5 }) + hi("M42 46Q44 40 50 39Q46 43 46 50Z", 0.9),
  vase: () => p("M36 6H64V14Q58 24 74 40Q86 60 66 88H34Q14 60 26 40Q42 24 36 14Z", "blue") + s("M24 48Q50 58 76 48M22 62Q50 72 78 62", "#ffd34d", 3) + p(burst(50, 40, 9, 4, 6), "ivory", 1.5) + hi("M32 42Q24 58 34 76Q22 60 32 42Z", 0.6) + p("M30 88H70V95H30Z", "gold", 2),
  butterfly: () => p("M50 46Q30 8 6 18Q2 46 34 52Q14 60 20 84Q42 92 50 56ZM50 46Q70 8 94 18Q98 46 66 52Q86 60 80 84Q58 92 50 56Z", "teal") + f("M42 42Q28 20 14 24Q14 40 42 42ZM58 42Q72 20 86 24Q86 40 58 42Z", "orange") + o(30, 72, 6, "gold", { width: 2 }) + o(70, 72, 6, "gold", { width: 2 }) + s("M50 36V78M50 36Q46 22 40 18M50 36Q54 22 60 18", INK, 5),
  fontana: () => p(burst(50, 40, 46, 34, 12), "gold", 2) + at(ART.fountain(), 12, 6, 0.76) + p("M8 76H92L84 86L92 96H8L16 86Z", "ruby", 2.5) + [30, 50, 70].map((x) => p(burst(x, 86, 6, 2.6, 5), "gold", 1)).join(""),
  fang: () => p("M4 40Q26 16 50 30Q74 16 96 40Q76 78 50 78Q24 78 4 40Z", "ruby") + f("M14 41Q34 32 50 40Q66 32 86 41Q70 60 50 60Q30 60 14 41Z", INK) + p("M26 38L34 66L42 39ZM74 38L66 66L58 39Z", "ivory", 2) + p("M66 72Q74 84 66 90Q58 84 66 72Z", "red", 2),
  ball: () => at(o(0, 0, 46, "brown", { ry: 28 }) + s("M-20-24Q-30 0-20 24M20-24Q30 0 20 24", "#fff", 4) + s("M-14 0H14M-8-6V6M0-6V6M8-6V6", "#fff", 3.5) + hi("M-34-8Q-20-22 0-22Q-20-14-28-2Z", 0.4), 50, 50, 1, -32),
  ticket: () => at(p("M-44-24H44V-9A9 9 0 0 0 44 9V24H-44V9A9 9 0 0 0-44-9Z", "gold") + s("M22-20V20", "#a8640c", 2.5) + p(burst(-12, 0, 15, 6.5, 5), "red", 2) + s("M30-10V10M36-10V10", INK, 3), 50, 50, 1.02, -16),
  drop: () => p("M50 4Q86 48 84 64Q82 94 50 95Q18 94 16 64Q14 48 50 4Z", "purple") + p("M50 34L68 56L50 82L32 56Z", "sky", 2.5) + s("M32 56H68", "rgba(15,60,120,.6)", 2) + hi("M28 60Q30 44 42 30Q36 46 34 66Z", 0.55),
};

/* ── Getting at them ────────────────────────────────────────────────────── */

const PAINT_USE = /url\(#(\w+)\)/g;
const cache = new Map();

/** The drawing as a data URI. `look` picks a version of the symbols that have several. */
export function symbolSrc(name, look = "") {
  const key = `${name}:${look}`;
  if (!cache.has(key)) {
    const body = ART[name](look);
    const used = [...new Set([...body.matchAll(PAINT_USE)].map((m) => m[1]))].filter((id) => PAINTS[id]);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="-3 -3 106 106"><defs>${used.map(paintDef).join("")}</defs>${body}</svg>`;
    cache.set(key, `data:image/svg+xml,${encodeURIComponent(svg)}`);
  }
  return cache.get(key);
}

export const hasSymbol = (name) => name in ART;

export const symbolImg = (name, look = "", attrs = {}) => el("img", { src: symbolSrc(name, look), alt: "", draggable: "false", ...attrs });
