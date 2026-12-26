/**
 * What each cabinet looks like: colours, topper, marquee lettering, the version
 * of the shared symbols it carries, and the little drawings around its glass.
 */
import { el } from "./shell.js";
import { symbolSrc } from "./slot-symbols.js";

/* Lettering styles: font, weight, the fill from top to bottom, outline and side colour. */
const LETTERS = {
  gold: { fill: ["#fffbe0", "#ffe07a", "#eda11b", "#fff0b8"], edge: "#4a1a08", side: "#7a2c0a" },
  fire: { fill: ["#fff7b8", "#ffb21f", "#f0431a", "#b10d1c"], edge: "#3a0508", side: "#7a0b0b" },
  silver: { fill: ["#ffffff", "#d3deec", "#7e90a8", "#f3f8ff"], edge: "#111a2c", side: "#2d3d58" },
  emerald: { fill: ["#f6ffe2", "#a9f7a8", "#2fc274", "#dbffdc"], edge: "#032a1c", side: "#0a5236" },
  lilac: { fill: ["#ffffff", "#ecd8ff", "#bd83f2", "#f8edff"], edge: "#1b0836", side: "#4c1b86" },
  aqua: { fill: ["#ffffff", "#bff4ff", "#36b7dd", "#e4fdff"], edge: "#04263a", side: "#0d5a7c" },
  rose: { fill: ["#fffafc", "#ffd3e2", "#f787ae", "#ffeaf1"], edge: "#3c0720", side: "#8a2350" },
  sand: { fill: ["#fff8dc", "#ffdd8f", "#dd9a3a", "#fff0c4"], edge: "#2c1504", side: "#6b3a0c" },
  slime: { fill: ["#fbffd0", "#c8f04a", "#5fae12", "#eaffa0"], edge: "#12200a", side: "#2c5209" },
  onyx: { fill: ["#ffffff", "#f6ead0", "#d3b273", "#fff8e2"], edge: "#08080c", side: "#33291a" },
  neonPink: { neon: "#ff3fa4" }, neonCyan: { neon: "#2fe3f2" }, neonAmber: { neon: "#ffb52e" }, neonViolet: { neon: "#b46bff" },
};

/**
 * family: which aisle it stands in. shape: topper outline. skin: cabinet body,
 * dark to light. glow: lamp colour. trim: metal. strip: reel paper, edge to middle.
 */
const cab = (family, badge, shape, title, letters, skin, glow, strip, heroes, extra = {}) => ({ family, badge, shape, title, letters, skin, glow, strip, heroes, trim: "gold", ...extra });
const IVORY = ["#d9c7a0", "#fffaf0"];
const PEARL = ["#b9c6d8", "#fbfdff"];
const BLUSH = ["#dcb9bf", "#fff8f8"];
const DUSK = ["#0f0a20", "#33265c"];
const COAL = ["#08090d", "#2a2d38"];
const PAPYRUS = ["#c9a767", "#fdf0cf"];

const CABINETS = {
  fortune: cab("Classic", "House classic", "arch", ["Mandalay", "Fortune"], "gold", ["#3a060e", "#a5162a"], "#ffcf5a", IVORY, ["seven", "bell"]),
  high_roller: cab("High Limit", "High limit", "crown", ["High Roller"], "onyx", ["#0b0b10", "#3a3326"], "#ffd98a", IVORY, ["diamond", "seven"], { looks: { seven: "gold" } }),
  megabucks: cab("Progressive", "Linked jackpot", "marquee", ["Megabucks"], "gold", ["#04301b", "#0f8a4a"], "#b8ff7a", IVORY, ["megabuck", "megabuck"]),
  wheel_of_fortune: cab("Video", "Wheel bonus", "fan", ["Wheel of", "Fortune"], "gold", ["#1d0a4a", "#5a27c0"], "#ffd34d", PEARL, ["wheel", "spin"]),
  blazin_7s: cab("Classic", "Three-reel", "flame", ["Blazin'", "7s"], "fire", ["#2a0507", "#c22412"], "#ff9a2e", IVORY, ["seven", "seven"], { looks: { seven: "flame", bar: "triple" }, skew: -8 }),
  buffalo_gold: cab("Video", "Free games", "sunset", ["Buffalo", "Gold"], "sand", ["#2b0f08", "#b3541a"], "#ffc04a", ["#2a0f0a", "#6d2c14"], ["buffalo", "gold"]),
  monte_carlo: cab("Progressive", "Linked jackpot", "arch", ["Monte Carlo"], "onyx", ["#0d1436", "#2c4aa8"], "#ffe2a0", IVORY, ["crown", "diamond"], { looks: { bar: "silver" }, trim: "chrome" }),
  super_spin: cab("Progressive", "Linked jackpot", "burst", ["Super Spin"], "gold", ["#3b0a3f", "#b3258c"], "#ffd34d", PEARL, ["star", "star"], { looks: { seven: "blue" }, trim: "chrome", skew: -6 }),
  triple_red_hot_7s: cab("Classic", "Three-reel", "marquee", ["Triple", "Red Hot 7s"], "fire", ["#1d0305", "#8f0d18"], "#ff5b36", IVORY, ["seven", "seven"], { looks: { seven: "hot", bar: "triple" }, trim: "chrome" }),
  double_jackpot: cab("Classic", "Three-reel", "marquee", ["Double", "Jackpot"], "gold", ["#071c4a", "#1c57c9"], "#ffe06a", IVORY, ["jackpot", "jackpot"], { looks: { bar: "triple" }, trim: "chrome" }),
  spooky_link: cab("Themed", "Pick bonus", "house", ["Spooky", "Link"], "slime", ["#160b2e", "#50308f"], "#b6ff5a", ["#a79fcf", "#f0edff"], ["ghost", "cauldron"]),
  wizard_of_oz: cab("Themed", "Hold and spin", "castle", ["Wizard", "of Oz"], "emerald", ["#03281a", "#12814f"], "#a8ff9a", ["#a9cfb4", "#f6fff2"], ["witch", "slipper"], { sub: "I'll Get You, My Pretty" }),
  emerald_guardian: cab("Themed", "High hit rate", "gem", ["Emerald", "Guardian"], "emerald", ["#04211d", "#0d6a5a"], "#6affc4", ["#062a22", "#13614c"], ["guardian", "emerald"]),
  tiger_and_dragon: cab("Themed", "Hold and spin", "pagoda", ["Tiger", "and Dragon"], "gold", ["#3b0408", "#c01a1f"], "#ffc93c", ["#e3b98a", "#fff6e2"], ["tiger", "dragon"], { sub: "Super Bonus" }),
  salon_obsidian: cab("Salon Exclusive", "Salon only", "gem", ["Obsidian", "Vault"], "silver", ["#050507", "#2a2c38"], "#b9a8ff", COAL, ["obsidian", "diamond"], { looks: { seven: "gold" }, trim: "black" }),
  salon_whale_watch: cab("Salon Exclusive", "Salon jackpot", "wave", ["Whale", "Watch"], "aqua", ["#03162c", "#0f4f86"], "#8fe4ff", PEARL, ["whale", "champagne"], { sub: "Progressive", trim: "chrome" }),
  salon_chairman_vault: cab("Salon Exclusive", "Salon only", "arch", ["Chairman", "Vault"], "onyx", ["#0a0f0c", "#23402f"], "#ffdf9a", IVORY, ["vault", "crown"]),
  luxor_obelisk: cab("Strip Exclusive", "Luxor", "pyramid", ["Luxor", "Obelisk"], "sand", ["#1b1005", "#8a5a1c"], "#ffd980", PAPYRUS, ["obelisk", "ankh"]),
  sphinx_spin: cab("Strip Exclusive", "Luxor", "pyramid", ["Sphinx", "Spin"], "gold", ["#0b1c3e", "#28599e"], "#ffd34d", PAPYRUS, ["sphinx", "eye"], { looks: { seven: "blue" } }),
  castle_jackpot: cab("Strip Exclusive", "Excalibur", "castle", ["Castle", "Jackpot"], "silver", ["#14204a", "#4664b8"], "#cfe2ff", PEARL, ["castle", "shield"], { looks: { bar: "silver" }, trim: "chrome" }),
  joust_reels: cab("Strip Exclusive", "Pick bonus", "castle", ["Joust Reels"], "gold", ["#35060f", "#a51f33"], "#ffd98a", ["#cdb58a", "#fff7e4"], ["trumpet", "helmet"]),
  fountain_fortune: cab("Strip Exclusive", "Bellagio", "wave", ["Fountain", "Fortune"], "aqua", ["#06233a", "#2478a4"], "#bdf0ff", PEARL, ["fountain", "glass"], { looks: { bar: "silver", seven: "blue" }, trim: "chrome" }),
  conservatory_spin: cab("Strip Exclusive", "Bellagio", "arch", ["Conservatory", "Spin"], "rose", ["#0c2b1b", "#3b7a4c"], "#ffc9dc", BLUSH, ["bloom", "pearl"]),
  neon_stadium: cab("Strip Exclusive", "Circa", "billboard", ["Neon", "Stadium"], "neonCyan", ["#050a22", "#1b2f86"], "#5fe8ff", DUSK, ["stadium", "neon"], { looks: { seven: "neon" }, trim: "chrome" }),
  fremont_flash: cab("Strip Exclusive", "Circa", "billboard", ["Fremont", "Flash"], "neonAmber", ["#14051f", "#5a1a7e"], "#ffc247", DUSK, ["flash", "dice"], { looks: { seven: "neon", bar: "neon" }, trim: "chrome", skew: -8 }),
  scarab_stampede: cab("Strip Exclusive", "Luxor", "pyramid", ["Scarab", "Stampede"], "sand", ["#04262a", "#0f7a78"], "#7af0e0", PAPYRUS, ["scarab", "pyramid"]),
  nile_nights: cab("Strip Exclusive", "Luxor", "wave", ["Nile Nights"], "silver", ["#070a28", "#2b3b92"], "#b7c8ff", ["#0a0f33", "#2b4796"], ["moon", "lotus"], { looks: { bar: "silver" }, trim: "chrome" }),
  beam_of_ra: cab("Strip Exclusive", "Luxor jackpot", "burst", ["Beam of Ra"], "gold", ["#2c1303", "#c4640f"], "#ffe36a", PAPYRUS, ["sun", "eye"]),
  dragon_keep: cab("Strip Exclusive", "Excalibur", "castle", ["Dragon", "Keep"], "fire", ["#16080a", "#6a1a16"], "#ff8240", ["#1c0a0c", "#54201c"], ["dragon", "flame"], { trim: "black" }),
  round_table_reels: cab("Strip Exclusive", "Excalibur", "arch", ["Round Table", "Reels"], "gold", ["#1d0f08", "#74421c"], "#ffd08a", ["#cfb78c", "#fff6e2"], ["table", "chalice"]),
  holy_grail_spin: cab("Strip Exclusive", "Excalibur jackpot", "burst", ["Holy Grail", "Spin"], "onyx", ["#2a0f3e", "#6c3aa0"], "#fff0b0", IVORY, ["grail", "sword"]),
  lake_lights: cab("Strip Exclusive", "Bellagio", "wave", ["Lake Lights"], "lilac", ["#0a1236", "#34489c"], "#d8d2ff", DUSK, ["lake", "spark"], { trim: "chrome" }),
  glass_garden: cab("Strip Exclusive", "Bellagio", "gem", ["Glass", "Garden"], "rose", ["#04262c", "#1d808a"], "#ffb6d4", BLUSH, ["glassflower", "butterfly"]),
  prima_fontana: cab("Strip Exclusive", "Bellagio jackpot", "crown", ["Prima", "Fontana"], "gold", ["#062c3c", "#1b7c9a"], "#ffe6a3", PEARL, ["fontana", "orchid"]),
  vegas_vamp: cab("Strip Exclusive", "Circa", "house", ["Vegas", "Vamp"], "neonPink", ["#15020d", "#6a0c36"], "#ff5fa8", ["#1a0413", "#4d1236"], ["vamp", "fang"], { trim: "black" }),
  stadium_swipe: cab("Strip Exclusive", "Circa", "billboard", ["Stadium", "Swipe"], "emerald", ["#04180c", "#1c6f34"], "#b9ffb0", PEARL, ["ball", "ticket"], { trim: "chrome", skew: -6 }),
  downtown_drop: cab("Strip Exclusive", "Circa jackpot", "burst", ["Downtown", "Drop"], "neonViolet", ["#0c0524", "#4a1f9e"], "#c79bff", DUSK, ["drop", "neon"], { looks: { seven: "neon" }, trim: "chrome" }),
};

export const cabinetOf = (machine) => CABINETS[machine.id];
export const lookOf = (machine, symbol) => cabinetOf(machine).looks?.[symbol] ?? "";
export const machineSymbolSrc = (machine, symbol) => symbolSrc(symbol, lookOf(machine, symbol));

/** Ink for the mark on a blank stop: light on dark reel paper, dark on light. */
export function blankInk({ skin, glow, strip }) {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(strip[1].slice(at, at + 2), 16));
  return r * 0.3 + g * 0.59 + b * 0.11 < 128 ? glow : skin[1];
}

/** Colours a cabinet hands to the stylesheet. */
export function cabinetStyle(machine) {
  const { skin, glow, strip } = cabinetOf(machine);
  return `--strip-ink:${blankInk(cabinetOf(machine))};--cab-deep:${skin[0]};--cab-body:${skin[1]};--cab-glow:${glow};--strip-edge:${strip[0]};--strip-mid:${strip[1]}`;
}

/* ── Topper ─────────────────────────────────────────────────────────────── */

/* Outlines in a 640 x 190 box, drawn from the bottom left corner round. */
const SHAPES = {
  arch: "M20 186V92Q320-70 620 92V186Z",
  marquee: "M20 186V58Q20 24 54 24H586Q620 24 620 58V186Z",
  fan: "M20 186V120Q60 10 320 10T620 120V186Z",
  flame: "M20 186V84Q70 92 82 44Q124 78 150 24Q204 70 250 12Q292 50 320 4Q348 50 390 12Q436 70 490 24Q516 78 558 44Q570 92 620 84V186Z",
  sunset: "M20 186V126L110 62L172 100L252 32L320 14L388 32L468 100L530 62L620 126V186Z",
  crown: "M20 186V44L120 92L196 22L262 78L320 6L378 78L444 22L520 92L620 44V186Z",
  burst: "M20 186V70L88 76L96 34L172 58L200 14L268 46L320 4L372 46L440 14L468 58L544 34L552 76L620 70V186Z",
  house: "M20 186V96L86 40L152 88V52L236 6L320 42L404 6L488 52V88L554 40L620 96V186Z",
  castle: "M20 186V30H48V52H76V30H104V52H132V74H196V50H232V74H268V26H296V46H344V26H372V74H408V50H444V74H508V52H536V30H564V52H592V30H620V186Z",
  gem: "M20 186V104L110 26H252L320 8L388 26H530L620 104V186Z",
  pagoda: "M20 186V104Q90 96 122 58L98 52Q214 48 244 14L226 6H414L396 14Q426 48 542 52L518 58Q550 96 620 104V186Z",
  wave: "M20 186V96Q70 36 132 62Q176 80 214 46Q262 4 320 24Q378 4 426 46Q464 80 508 62Q570 36 620 96V186Z",
  pyramid: "M20 186V150L150 74L190 96L320 4L450 96L490 74L620 150V186Z",
  billboard: "M20 186V30L60 16H580L620 30V186Z",
};
const METALS = {
  gold: ["#fff3c4", "#e2a83a", "#8a5410", "#ffe19a"], chrome: ["#ffffff", "#a9b8cb", "#4b5a70", "#e9f0f8"], black: ["#8b8f9e", "#33353f", "#0d0e12", "#5c6070"],
};
const FONTS = { display: '"Marcellus", "Times New Roman", serif', heavy: '"Figtree Variable", "Figtree", sans-serif' };
const HEAVY = new Set(["fire", "slime", "silver", "aqua"]);

let ruler = null;
/** Type size at which `text` is at most `width` wide and `max` tall, and how wide that makes it. */
function fitted(text, font, weight, width, max) {
  ruler ??= document.createElement("canvas").getContext("2d");
  ruler.font = `${weight} 100px ${font}`;
  const natural = ruler.measureText(text).width / 100;
  const size = Math.min(max, width / natural);
  return { size, width: size * natural };
}

function lettering(cabinet, id) {
  const style = LETTERS[cabinet.letters];
  const heavy = HEAVY.has(cabinet.letters) || style.neon;
  const font = heavy ? FONTS.heavy : FONTS.display;
  const weight = heavy ? 900 : 400;
  const lines = cabinet.title;
  const small = cabinet.sub ? 26 : 0;
  const room = lines.length > 1 ? 66 - small / 3 : 84;
  const fits = lines.map((text) => fitted(text, font, weight, 364, room));
  const height = fits.reduce((sum, { size }) => sum + size, 0) * 0.86 + small;
  let y = (lines.length > 1 && !small ? 107 : 113) - height / 2;
  const rows = lines.map((text, i) => {
    const { size, width } = fits[i];
    y += size * 0.86;
    const at = `x="320" y="${y.toFixed(1)}" font-size="${size.toFixed(1)}" textLength="${width.toFixed(1)}" lengthAdjust="spacingAndGlyphs"`;
    if (style.neon) {
      return `<text ${at} fill="none" stroke="${style.neon}" stroke-width="9" opacity=".32">${text}</text><text ${at} fill="none" stroke="${style.neon}" stroke-width="4.5">${text}</text><text ${at} fill="none" stroke="#fff" stroke-width="1.4">${text}</text>`;
    }
    return `<text ${at} dy="5" fill="${style.side}" stroke="${style.edge}" stroke-width="11">${text}</text><text ${at} fill="url(#${id}-ink)" stroke="${style.edge}" stroke-width="7" paint-order="stroke">${text}</text>`;
  }).join("");
  const sub = cabinet.sub ? `<text x="320" y="${(y + small).toFixed(1)}" font-size="22" font-family='${FONTS.heavy}' font-weight="700" fill="#fff" stroke="${style.edge ?? "#000"}" stroke-width="4" paint-order="stroke">${cabinet.sub}</text>` : "";
  const skew = cabinet.skew ? ` transform="translate(320 120) skewX(${cabinet.skew}) translate(-320 -120)"` : "";
  return `<g font-family='${font}' font-weight="${weight}" text-anchor="middle" stroke-linejoin="round"${skew}>${rows}${sub}</g>`;
}

const stops = (colors) => colors.map((color, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${color}"/>`).join("");
let count = 0;

/** The lit sign on top of the cabinet. */
export function topper(machine) {
  const cabinet = cabinetOf(machine);
  const id = `topper${(count += 1)}`;
  const path = SHAPES[cabinet.shape];
  const style = LETTERS[cabinet.letters];
  const [left, right] = cabinet.heroes.map((name) => machineSymbolSrc(machine, name));
  const svg = `<svg viewBox="0 0 640 190" role="img" aria-label="${machine.name}">
    <defs>
      <linearGradient id="${id}-metal" x1="0" y1="0" x2=".2" y2="1">${stops(METALS[cabinet.trim])}</linearGradient>
      ${style.neon ? "" : `<linearGradient id="${id}-ink" x1="0" y1="0" x2="0" y2="1">${stops(style.fill)}</linearGradient>`}
      <radialGradient id="${id}-lamp" cx=".5" cy=".72" r=".75"><stop offset="0" stop-color="${cabinet.glow}" stop-opacity=".95"/><stop offset=".38" stop-color="${cabinet.skin[1]}"/><stop offset="1" stop-color="${cabinet.skin[0]}"/></radialGradient>
      <clipPath id="${id}-cut"><path d="${path}"/></clipPath>
    </defs>
    <path d="${path}" fill="url(#${id}-lamp)" stroke="url(#${id}-metal)" stroke-width="15" stroke-linejoin="round"/>
    <g clip-path="url(#${id}-cut)" class="topper__rays">${Array.from({ length: 18 }, (_, i) => `<path d="M320 190L${(320 + Math.cos((i / 18) * Math.PI) * 460).toFixed(0)} ${(190 - Math.sin((i / 18) * Math.PI) * 460).toFixed(0)}L${(320 + Math.cos(((i + 0.45) / 18) * Math.PI) * 460).toFixed(0)} ${(190 - Math.sin(((i + 0.45) / 18) * Math.PI) * 460).toFixed(0)}Z" fill="${cabinet.glow}" opacity=".16"/>`).join("")}</g>
    <path class="topper__bulbs" d="${path}" fill="none" stroke="#fffbe6" stroke-width="7" stroke-linecap="round" stroke-dasharray="0 19"/>
    <path class="topper__bulbs topper__bulbs--b" d="${path}" fill="none" stroke="${cabinet.glow}" stroke-width="7" stroke-linecap="round" stroke-dasharray="0 38"/>
    <image href="${left}" x="34" y="80" width="98" height="98"/><image href="${right}" x="508" y="80" width="98" height="98"/>
    ${lettering(cabinet, id)}
  </svg>`;
  return el("div", { className: "slotcab__topper", innerHTML: svg });
}

