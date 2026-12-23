/**
 * Every drink in the resort, drawn from its recipe: a glass, what is poured
 * into it, the ice and the garnish.
 */
import { circle, fade, glow, group, line, oval, path, rect, svg, times } from "./draw.js";

/** Ingredients by short name: [label, colour]. */
const SHELF = {
  bourbon: ["Bourbon", "#b8641e"], whiskey: ["Whiskey", "#c07424"], scotch: ["Scotch", "#b96a1c"], cognac: ["Cognac", "#a04a16"], anejo: ["Aged tequila", "#c98a35"],
  vodka: ["Vodka", "#e6f1f4"], gin: ["Gin", "#dff0ec"], rum: ["Rum", "#e8d3a0"], tequila: ["Tequila", "#efe7bd"], liquors: ["Five clear spirits", "#eadfb8"],
  triple: ["Orange liqueur", "#f6b558"], aperol: ["Aperol", "#ff6a2b"], campari: ["Campari", "#d8202e"], vermouth: ["Sweet vermouth", "#7e2418"], dry: ["Dry vermouth", "#eef0cf"], curacao: ["Blue curaçao", "#1f8be0"], elder: ["Elderflower", "#f0efc6"],
  lime: ["Lime", "#c4e07a"], lemon: ["Lemon", "#f3e27a"], lemonade: ["Lemonade", "#f7e58a"], orange: ["Mandarin", "#ff9f2e"], pineapple: ["Pineapple", "#f8d44c"], mango: ["Mango", "#ffae2b"], passion: ["Passion fruit", "#ff9d2a"], berry: ["Strawberries", "#ee3355"], grenadine: ["Grenadine", "#d81e3f"], yuzu: ["Yuzu", "#eee47c"],
  ginger: ["Ginger beer", "#eccf86"], gale: ["Ginger ale", "#e9bb5c"], cola: ["Cola", "#5a2412"], soda: ["Soda", "#e3f3f5"], prosecco: ["Prosecco", "#f6df8c"], champagne: ["Champagne", "#f4d777"],
  coconut: ["Coconut cream", "#fff6e2"], bitters: ["Bitters", "#7a1f12"], syrup: ["Syrup", "#e7b75a"], agave: ["Agave", "#e5b14c"], walnut: ["Black walnut", "#3e1c0e"], herb: ["Rosemary and herbs", "#cfe0b4"], pea: ["Butterfly pea", "#5b46c9"], mint: ["Mint", "#6fbf6a"], beer: ["Beer", "#e39a24"],
};

const drink = (glass, pour, look, extra = {}) => ({ glass, pour, look, garnish: [], ...extra });
const neat = (glass, spirit, look) => drink(glass, [[spirit, 1]], look);
const bottle = (tone, label, bubbles) => ({ glass: "bottle", tone, label, bubbles, pour: [], look: [], garnish: [] });

/** `pour` is what goes in, in order, as shares of a full glass. `look` is the finished drink, bottom to top. */
export const DRINKS = {
  eyecandy_mandalay_mule: drink("mug", [["vodka", 0.3], ["lime", 0.15], ["ginger", 0.55]], ["#e7c36c", "#f3e0a6"], { ice: "cubes", garnish: ["lime", "mint"] }),
  eyecandy_sound_check: drink("flute", [["passion", 0.3], ["rum", 0.2], ["prosecco", 0.5]], ["#ff7a2a", "#ffc24a", "#f8e08a"], { fizz: true, garnish: ["flower"] }),
  eyecandy_neon_fizz: drink("highball", [["curacao", 0.3], ["lemon", 0.2], ["prosecco", 0.5]], ["#1a62e0", "#23b3ee", "#9ff0f2"], { ice: "cubes", fizz: true, garnish: ["lemon"] }),
  eyecandy_top_shelf: drink("rocks", [["syrup", 0.12], ["bitters", 0.08], ["bourbon", 0.8]], ["#8e3f10", "#d07f2c"], { ice: "block", garnish: ["orange"] }),
  big_chill_frozen_marg: drink("cup", [["tequila", 0.35], ["triple", 0.2], ["lime", 0.45]], ["#a8d64a", "#dcf29a"], { frozen: "#eaf8b8", garnish: ["lime", "straw"] }),
  big_chill_daquiri: drink("cup", [["rum", 0.35], ["berry", 0.5], ["lime", 0.15]], ["#d11e45", "#ff6a80"], { frozen: "#ff92a2", garnish: ["berry", "straw"] }),
  big_chill_refill: drink("cup", [["curacao", 0.25], ["rum", 0.3], ["lemonade", 0.45]], ["#1c9fc4", "#8be6e4"], { frozen: "#c4f5f0", garnish: ["straw"] }),
  big_chill_mojito: drink("cup", [["mint", 0.15], ["rum", 0.4], ["lime", 0.45]], ["#7cc06a", "#dff0b8"], { frozen: "#eefadc", garnish: ["mint", "straw"] }),
  rr_southern_lemonade: drink("highball", [["bourbon", 0.35], ["lemonade", 0.65]], ["#e39a34", "#f8e07a"], { ice: "cubes", garnish: ["lemon", "mint"] }),
  rr_kentucky_cooler: drink("highball", [["whiskey", 0.4], ["gale", 0.6]], ["#a94f16", "#e8b34c"], { ice: "cubes", fizz: true, garnish: ["cherry"] }),
  rr_dove_margarita: drink("margarita", [["tequila", 0.5], ["agave", 0.15], ["lime", 0.35]], ["#c9d85a", "#eef2a6"], { rim: true, garnish: ["lime"] }),
  rr_craft_beer: { glass: "flight", pours: ["#f2c14a", "#cf7a1e", "#4a2010"], foam: true, pour: [["beer", 1]], look: [], garnish: [] },
  betty_comp_marg: drink("margarita", [["tequila", 0.45], ["triple", 0.2], ["lime", 0.35]], ["#a9cf4c", "#e6f29a"], { rim: true, garnish: ["lime"] }),
  betty_rail_whiskey: neat("rocks", "whiskey", ["#8c3f0e", "#d58a30"]),
  betty_long_island: drink("highball", [["liquors", 0.45], ["lemon", 0.2], ["cola", 0.35]], ["#eadb9a", "#a45a22", "#5a2412"], { ice: "cubes", garnish: ["lemon", "straw"] }),
  betty_shot_special: neat("shot", "grenadine", ["#8c1230", "#ff5a78"]),
  skyfall_sunset: drink("wine", [["orange", 0.25], ["aperol", 0.3], ["prosecco", 0.45]], ["#ff4f3a", "#ff8a2e", "#ffd06a"], { ice: "cubes", fizz: true, garnish: ["orange"] }),
  skyfall_highball: drink("highball", [["scotch", 0.3], ["yuzu", 0.1], ["soda", 0.6]], ["#e4b04a", "#f8eab8"], { ice: "spear", fizz: true, garnish: ["lemon"] }),
  skyfall_zero_gravity: drink("coupe", [["vodka", 0.4], ["elder", 0.3], ["pea", 0.3]], ["#e9d8f6", "#a07be8", "#4a35b8"], { garnish: ["flower"] }),
  skyfall_champagne: drink("flute", [["champagne", 1]], ["#eec45c", "#fbeeb4"], { fizz: true }),
  pool_beach_club_bar: drink("hurricane", [["rum", 0.3], ["pineapple", 0.4], ["coconut", 0.3]], ["#ffd35a", "#fff1bc"], { frozen: "#fffaf0", garnish: ["pineapple", "umbrella"] }),
  pool_mango_freeze: drink("hurricane", [["rum", 0.25], ["mango", 0.5], ["coconut", 0.25]], ["#ff8f1f", "#ffc85a"], { frozen: "#ffe0a0", garnish: ["umbrella", "straw"] }),
  pool_cabana_spritz: drink("wine", [["aperol", 0.35], ["prosecco", 0.5], ["soda", 0.15]], ["#ff5a24", "#ff9a4a"], { ice: "cubes", fizz: true, garnish: ["orange"] }),
  pool_shark_bite: drink("shot", [["curacao", 0.7], ["grenadine", 0.3]], ["#d81e3f", "#2b86e6", "#6fc4f4"]),
  foundation_old_fashioned: drink("rocks", [["walnut", 0.15], ["bourbon", 0.85]], ["#5a220c", "#b8641e"], { ice: "sphere", smoke: true, garnish: ["orange"] }),
  foundation_champagne: drink("coupe", [["champagne", 1]], ["#eec45c", "#fbeeb4"], { fizz: true }),
  foundation_edible: { glass: "chocolate", pour: [], look: [], garnish: [] },
  foundation_zero_proof: drink("coupe", [["herb", 0.45], ["elder", 0.4], ["soda", 0.15]], ["#a8c58a", "#e6efc8"], { garnish: ["rosemary"] }),
  gc_club_soda: drink("highball", [["soda", 0.9], ["lime", 0.1]], ["#cfe9ee", "#f2fbfb"], { ice: "cubes", fizz: true, garnish: ["lime"] }),
  gc_old_fashioned: drink("rocks", [["syrup", 0.12], ["bitters", 0.08], ["bourbon", 0.8]], ["#7c350c", "#cf7a26"], { ice: "block", garnish: ["orange", "cherry"] }),
  gc_martini: drink("martini", [["dry", 0.12], ["gin", 0.88]], ["#cfe4dc", "#f4fbf6"], { garnish: ["olive"] }),
  gc_negroni: drink("rocks", [["gin", 0.34], ["campari", 0.33], ["vermouth", 0.33]], ["#8e1420", "#ec3a2c"], { ice: "sphere", garnish: ["orange"] }),
  gc_champagne_coupe: drink("coupe", [["champagne", 1]], ["#eec45c", "#fdf2c4"], { fizz: true }),
  gc_japanese_whisky: drink("rocks", [["scotch", 1]], ["#a85a14", "#e6a84a"], { ice: "sphere" }),
  gc_tequila_anejo: neat("snifter", "anejo", ["#a8661c", "#e8b45a"]),
  gc_cognac: neat("snifter", "cognac", ["#7a2c0a", "#cc7024"]),
  gc_bottle_dom: bottle("#20402c", "#e6d9a8", true),
  gc_bottle_cristal: bottle("#d9a944", "#fff4d0", true),
  gc_bottle_ace_of_spades: bottle("#e8b53e", "#2a1a10", true),
  gc_bottle_louis_xiii: { glass: "decanter", pour: [], look: [], garnish: [] },
  gc_bottle_rare_scotch: bottle("#8c4414", "#f3e6c8", false),
  aur_tower_pour: drink("wine", [["vermouth", 1]], ["#4a0818", "#a81c3c"]),
  aur_champagne: drink("flute", [["champagne", 1]], ["#eec45c", "#fbeeb4"], { fizz: true }),
  bg_margarita: drink("margarita", [["tequila", 0.45], ["triple", 0.2], ["lime", 0.35]], ["#a9cf4c", "#e6f29a"], { rim: true, garnish: ["lime"] }),
  bg_mezcal: { glass: "flight", pours: ["#f2ead0", "#e8c884", "#c98a35"], pour: [], look: [], garnish: [] },
  bg_bottomless: drink("flute", [["orange", 0.5], ["prosecco", 0.5]], ["#ff9a2e", "#ffd86a"], { fizz: true, garnish: ["orange"] }),
  ss_old_fashioned: drink("rocks", [["syrup", 0.12], ["bitters", 0.08], ["bourbon", 0.8]], ["#7c350c", "#cf7a26"], { ice: "block", garnish: ["orange", "cherry"] }),
  ss_martini: drink("martini", [["dry", 0.12], ["vodka", 0.88]], ["#c8d4b4", "#eef4e0"], { garnish: ["olive"] }),
  gc_velvet_flight: { glass: "flight", pours: ["#f0c860", "#d8202e", "#b8641e", "#5b46c9", "#e9e2b8"], pour: [], look: [], garnish: [] },
};

/** What goes in, in order, for the mixing game and the menu. */
export const recipeOf = (id) => (DRINKS[id]?.pour ?? []).map(([key, share]) => ({ name: SHELF[key][0], color: SHELF[key][1], share }));

/* Each glass: the inside as a path, the line it fills to, its bottom, and the glass around it. */
const stem = (from, foot = 232) => line(`M100 ${from}V${foot - 4}`, "#fff", 6, 'opacity=".55"') + oval(100, foot, 36, 6.5, "#fff", 'opacity=".34"') + oval(100, foot - 1.5, 36, 5.5, "none", 'stroke="#fff" stroke-width="1.6" opacity=".7"');
const GLASSES = {
  rocks: { inside: "M58 132H142L136 226Q100 233 64 226Z", brim: 152, base: 230, body: "M52 122H148L140 232Q100 242 60 232Z", rim: [100, 122, 48, 7] },
  highball: { inside: "M70 74H130L126 226Q100 231 74 226Z", brim: 88, base: 230, body: "M64 62H136L130 232Q100 241 70 232Z", rim: [100, 62, 36, 6] },
  coupe: { inside: "M46 92H154Q150 138 100 142Q50 138 46 92Z", brim: 98, base: 142, body: "M40 86H160Q156 146 100 149Q44 146 40 86Z", rim: [100, 86, 60, 8], stem: 149 },
  martini: { inside: "M46 84H154L100 152Z", brim: 90, base: 152, body: "M36 76H164L100 160Z", rim: [100, 76, 64, 8], stem: 158 },
  flute: { inside: "M84 54H116Q119 138 100 160Q81 138 84 54Z", brim: 66, base: 160, body: "M79 44H121Q126 142 100 168Q74 142 79 44Z", rim: [100, 44, 21, 4], stem: 166 },
  wine: { inside: "M62 76H138Q146 144 100 152Q54 144 62 76Z", brim: 90, base: 152, body: "M58 58H142Q154 150 100 159Q46 150 58 58Z", rim: [100, 58, 42, 6.5], stem: 158 },
  margarita: { inside: "M42 92H158Q154 118 124 122Q124 156 100 158Q76 156 76 122Q46 118 42 92Z", brim: 96, base: 158, body: "M35 84H165Q162 124 130 129Q128 164 100 166Q72 164 70 129Q38 124 35 84Z", rim: [100, 84, 65, 8.5], stem: 165 },
  hurricane: { inside: "M70 62H130Q132 98 120 122Q112 146 124 168Q130 206 100 208Q70 206 76 168Q88 146 80 122Q68 98 70 62Z", brim: 66, base: 208, body: "M64 50H136Q140 98 127 124Q119 146 131 166Q140 214 100 216Q60 214 69 166Q81 146 73 124Q60 98 64 50Z", rim: [100, 50, 36, 6], stem: 214 },
  shot: { inside: "M78 158H122L117 224Q100 229 83 224Z", brim: 166, base: 228, body: "M72 148H128L122 232Q100 239 78 232Z", rim: [100, 148, 28, 5] },
  snifter: { inside: "M58 118Q62 172 100 176Q138 172 142 118Z", brim: 138, base: 176, body: "M70 82Q36 172 100 184Q164 172 130 82Z", rim: [100, 82, 30, 5], stem: 182 },
};

const lens = (tone, pith) => circle(0, 0, 19, tone) + circle(0, 0, 15.5, pith) + times(8, (i) => `<path d="M0 0L-4.500 -13.500A14 14 0 0 1 4.500 -13.500Z" fill="${tone}" opacity=".85" transform="rotate(${i * 45})"/>`);
const leaf = (angle, x, y, s = 1) => `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${s})">${path("M0 0Q-13 -14 0 -34Q13 -14 0 0Z", "#4fa85a")}${line("M0 0V-28", "#2c7a44", 1.6)}</g>`;
const spot = (x, y, art, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn})">${art}</g>`;

/** Garnishes sit on the right of the rim unless they stand in the drink. */
const GARNISH = {
  lime: ([x, y, r]) => spot(x + r - 4, y - 2, lens("#5fae3a", "#e4f4b4"), 14),
  lemon: ([x, y, r]) => spot(x + r - 4, y - 2, lens("#f3c62c", "#fff6c4"), 14),
  orange: ([x, y, r]) => spot(x + r - 5, y - 1, lens("#ff8f1f", "#ffe0a8"), 10),
  cherry: ([x, y, r]) => spot(x - r * 0.35, y - 4, line("M0 0Q4 -22 20 -28", "#5a7a34", 2.4) + circle(0, 3, 9, "#c8102e") + circle(-3, 0, 2.6, "#ff9aa8")),
  mint: ([x, y, r]) => leaf(-34, x - r * 0.5, y + 6) + leaf(6, x - r * 0.42, y + 4, 1.15) + leaf(42, x - r * 0.34, y + 6, 0.9),
  rosemary: ([x, y, r]) => spot(x + r * 0.2, y + 10, line("M0 0L22 -52", "#4a7a4a", 3) + times(9, (i) => line(`M${2 + i * 2.2} ${-6 - i * 5}l9 -1M${2 + i * 2.2} ${-6 - i * 5}l-6 -7`, "#6aa56a", 2.6))),
  flower: ([x, y, r]) => spot(x + r - 8, y, times(5, (i) => `<ellipse cx="0" cy="-10" rx="6.500" ry="10" fill="${i % 2 ? "#ffc2dc" : "#f7a0c6"}" transform="rotate(${i * 72})"/>`) + circle(0, 0, 5, "#ffd34f")),
  berry: ([x, y, r]) => spot(x + r * 0.42, y - 20, path("M0 20Q-20 4 -13 -9Q0 -16 13 -9Q20 4 0 20Z", "#e8274b") + path("M-11 -9L0 -4 11 -9 5 -17H-5Z", "#4fa85a") + [[-5, 0], [5, 2], [0, 9]].map(([a, b]) => circle(a, b, 1.5, "#ffe08a")).join("")),
  olive: ([x, y]) => line(`M${x - 34} ${y - 14}L${x + 30} ${y + 40}`, "#e8dcc0", 2.6) + [[-8, 8], [8, 21]].map(([a, b]) => circle(x + a, y + b, 8.5, "#8aa03a") + circle(x + a + 3, y + b + 2.5, 2.8, "#d8402a")).join(""),
  pineapple: ([x, y, r]) => spot(x + r - 6, y - 4, path("M-14 14L0 -20 14 14Z", "#f8d44c") + line("M-14 14H14", "#a8702a", 5) + leaf(-24, -2, -14, 0.8) + leaf(16, 2, -14, 0.8), 10),
  umbrella: ([x, y, r]) => spot(x - r * 0.55, y + 8, line("M0 0L-12 -32", "#e8d0a0", 3) + `<g transform="translate(-12 -34) rotate(-14)">${path("M-32 12Q0 -26 32 12Z", "#ff5f7e")}${path("M-11 12Q0 -22 0 -8Q0 -22 11 12Z", "#ffe08a")}</g>`),
  straw: ([x, y, r]) => line(`M${x + r * 0.1} ${y + 30}L${x + r * 0.5} ${y - 40}l16 -6`, "#fff", 7) + line(`M${x + r * 0.1} ${y + 30}L${x + r * 0.5} ${y - 40}l16 -6`, "#ff5f7e", 7, 'stroke-dasharray="6 9" stroke-linecap="butt"'),
};

const ICE = {
  cubes: (g) => [[-18, 4, 12], [10, 0, -14], [-4, 26, 24], [16, 30, 6]].map(([x, y, turn]) => `<g transform="translate(${100 + x} ${g.brim + 12 + y}) rotate(${turn})">${rect(-11, -11, 22, 22, "#fff", 5, 'opacity=".42"')}${rect(-11, -11, 22, 22, "none", 5, 'stroke="#fff" stroke-width="2" opacity=".75"')}</g>`).join(""),
  block: (g) => `<g transform="translate(98 ${g.brim + 26}) rotate(-7)">${rect(-25, -25, 50, 50, "#fff", 8, 'opacity=".34"')}${rect(-25, -25, 50, 50, "none", 8, 'stroke="#fff" stroke-width="2.4" opacity=".75"')}${line("M-15 -14L6 -16", "#fff", 4, 'opacity=".8"')}</g>`,
  sphere: (g) => circle(100, g.brim + 28, 29, "#fff", 'opacity=".3"') + circle(100, g.brim + 28, 29, "none", 'stroke="#fff" stroke-width="2.4" opacity=".7"') + line(`M82 ${g.brim + 16}q8 -10 18 -11`, "#fff", 4.5, 'opacity=".85"'),
  spear: (g) => rect(88, g.brim + 4, 24, g.base - g.brim - 16, "#fff", 5, 'opacity=".36"') + rect(88, g.brim + 4, 24, g.base - g.brim - 16, "none", 5, 'stroke="#fff" stroke-width="2" opacity=".7"'),
};

const shine = (g) => path(g.body, "#fff", 'opacity=".09"') + path(g.body, "none", 'stroke="#fff" stroke-width="2.2" opacity=".55"') + oval(...g.rim, "none", 'stroke="#fff" stroke-width="2.2" opacity=".85"');

function stemware(id, g, { level, layers, dressed, mark, stream }) {
  const { look, ice, fizz, garnish, rim, frozen, smoke } = DRINKS[id];
  const depth = g.base - g.brim;
  const surface = g.base - depth * level;
  const stops = [...look].reverse();
  let liquid = "";
  if (layers) {
    let y = g.base;
    for (const layer of layers) {
      const h = depth * layer.amount;
      y -= h;
      liquid += rect(20, y.toFixed(1), 160, (h + 1).toFixed(1), layer.color);
    }
  } else if (level > 0) liquid = rect(20, surface, 160, g.base - surface + 6, "url(#dk-look)");
  const wet = layers ? layers.length > 0 : level > 0;
  const top = layers ? g.base - depth * layers.reduce((sum, layer) => sum + layer.amount, 0) : surface;
  const inside = liquid + (ice && dressed && wet ? ICE[ice](g) : "")
    + (fizz && wet && dressed ? times(12, (i) => circle(66 + ((i * 41) % 68), top + 10 + ((i * 29) % Math.max(12, g.base - top - 12)), 1.6 + (i % 3) * 0.7, "#fff", 'opacity=".75"')) : "")
    + (wet ? rect(20, top - 1, 160, 5, "#fff", 0, 'opacity=".35"') : "");
  const salt = rim ? times(22, (i) => circle((g.rim[0] + Math.cos(i * 0.2856) * g.rim[2]).toFixed(1), (g.rim[1] + Math.sin(i * 0.2856) * g.rim[3]).toFixed(1), 3.4, "#fffaf0")) : "";
  const slush = frozen && dressed && level > 0.9 ? path(`M${g.rim[0] - g.rim[2]} ${g.rim[1] + 4}Q${g.rim[0] - 26} ${g.rim[1] - 30} ${g.rim[0]} ${g.rim[1] - 24}Q${g.rim[0] + 30} ${g.rim[1] - 34} ${g.rim[0] + g.rim[2]} ${g.rim[1] + 4}Z`, frozen) : "";
  const straight = garnish.filter((name) => name === "straw" || name === "umbrella");
  const onRim = garnish.filter((name) => !straight.includes(name));
  return {
    defs: (stops.length ? fade("dk-look", ...stops) : "") + `<clipPath id="dk-in"><path d="${g.inside}"/></clipPath>`,
    art: (dressed ? straight.map((name) => GARNISH[name](g.rim)).join("") : "") + (g.stem ? stem(g.stem) : "") + slush + (stream ? rect(g.rim[0] - 3.5, -40, 7, (top + 40).toFixed(1), stream, 3.5) : "") + group(inside, 'clip-path="url(#dk-in)"') + shine(g)
      + line(`M${g.rim[0] - g.rim[2] * 0.72} ${g.rim[1] + 18}Q${g.rim[0] - g.rim[2] * 0.7} ${(g.rim[1] + g.base) / 2} ${g.rim[0] - g.rim[2] * 0.5} ${g.base - depth * 0.3}`, "#fff", 4, 'opacity=".5"') + salt
      + (dressed ? onRim.map((name) => GARNISH[name](g.rim)).join("") : "")
      + (mark === null ? "" : line(`M${g.rim[0] - g.rim[2] - 16} ${(g.base - depth * mark).toFixed(1)}H${g.rim[0] + g.rim[2] + 16}`, "#ffd98a", 3, 'stroke-dasharray="7 6"') + path(`M${g.rim[0] + g.rim[2] + 18} ${(g.base - depth * mark).toFixed(1)}l13 -8v16Z`, "#ffd98a"))
      + (smoke && dressed ? line("M84 108q-18 -24 0 -44t2 -42M118 104q18 -22 0 -40t2 -36", "#fff", 8, 'opacity=".22"') : ""),
  };
}

/** Glasses you cannot see into, and things that are not in a glass. */
const SPECIAL = {
  mug: (id, { dressed }) => ({
    defs: fade("dk-cu", "#f2a56a", "#c4683a", "#8c3f20"),
    art: line("M142 128q38 4 36 38t-42 34", "#c4683a", 12) + path("M52 112H148L142 230Q100 242 58 230Z", "url(#dk-cu)") + oval(100, 112, 48, 10, "#7a3418") + oval(100, 114, 43, 7.5, "#f0d58c")
      + (dressed ? [[80, 108, 10], [104, 104, -14], [122, 110, 20]].map(([x, y, turn]) => `<g transform="translate(${x} ${y}) rotate(${turn})">${rect(-10, -10, 20, 17, "#fff", 4, 'opacity=".75"')}</g>`).join("") + GARNISH.lime([100, 108, 44]) + GARNISH.mint([100, 104, 44]) : "")
      + line("M68 134Q70 190 76 220", "#ffd9b4", 6, 'opacity=".7"') + times(12, (i) => circle(74 + ((i * 31) % 58), 140 + ((i * 47) % 80), 2.6, "#ffd0a4", 'opacity=".5"')),
  }),
  cup: (id, { level, dressed }) => ({
    defs: fade("dk-look", ...[...DRINKS[id].look].reverse()) + `<clipPath id="dk-in"><path d="M66 82H134L126 232Q100 238 74 232Z"/></clipPath>`,
    art: (dressed && DRINKS[id].garnish.includes("straw") ? GARNISH.straw([100, 60, 38]) : "")
      + (level > 0.9 ? path("M58 82Q52 58 78 56Q84 34 104 40Q128 34 128 58Q148 62 142 82Z", DRINKS[id].frozen) + line("M74 70q12 -10 24 -2t26 -6", "#fff", 4, 'opacity=".6"') : "")
      + group(rect(50, 236 - 154 * level, 100, 160, "url(#dk-look)"), 'clip-path="url(#dk-in)"') + path("M62 78H138L128 234Q100 242 72 234Z", "#fff", 'opacity=".12"') + rect(56, 74, 88, 11, "#fff", 5.5, 'opacity=".85"')
      + `<path d="M70 132H131L127 196H74Z" fill="#fffaf0" opacity=".92"/>` + path("M84 168l8-20 8 14 8-14 8 20Z", "#ff7a5c") + line("M80 178H121", "#34c3bf", 4) + line("M74 96L82 224", "#fff", 4, 'opacity=".5"')
      + (dressed ? DRINKS[id].garnish.filter((g) => g !== "straw").map((name) => GARNISH[name]([100, 72, 40])).join("") : ""),
  }),
  flight: (id, { level }) => {
    const { pours, foam } = DRINKS[id];
    const gap = 168 / pours.length;
    const w = gap * 0.72;
    return { defs: "", art: rect(10, 214, 180, 16, "#8a5a35", 6) + rect(10, 214, 180, 5, "#c98a52", 2.5) + pours.map((tone, i) => {
      const x = 16 + gap * i + (gap - w) / 2;
      const h = 84 * level;
      return rect(x + 3, 210 - h, w - 6, h, tone, 3) + (foam && level > 0.5 ? rect(x + 3, 202 - h, w - 6, 13, "#fff6e0", 6) : "") + rect(x, 108, w, 105, "#fff", 5, 'opacity=".12"') + rect(x, 108, w, 105, "none", 5, 'stroke="#fff" stroke-width="2" opacity=".6"') + line(`M${x + 6} 120V194`, "#fff", 2.6, 'opacity=".5"');
    }).join("") };
  },
  bottle: (id) => {
    const { tone, label, bubbles } = DRINKS[id];
    return { defs: glow("dk-spark", "#ffe9b8", 0.9), art: bubbles
      ? circle(122, 34, 40, "url(#dk-spark)") + times(9, (i) => `<path d="M122 34L${(122 + Math.cos(i * 0.7) * 34).toFixed(1)} ${(34 + Math.sin(i * 0.7) * 34).toFixed(1)}" stroke="#ffe9b8" stroke-width="2.6" stroke-linecap="round"/>`)
        + `<g transform="rotate(11 100 150)">${path("M76 226V122Q76 100 90 88V34H112V88Q126 100 126 122V226Z", tone)}${rect(88, 28, 26, 40, "#e2ac4a", 5)}${rect(80, 132, 42, 44, label, 4)}${line("M84 120V210", "#fff", 5, 'opacity=".35"')}</g>`
        + path("M44 158H156L144 232Q100 244 56 232Z", "#c4ccd6") + path("M44 158H156L152 180H48Z", "#e9eef4") + times(6, (i) => rect(54 + i * 16, 146 + (i % 2) * 5, 17, 16, "#eefaff", 4, `opacity=".9" transform="rotate(${i * 23} ${62 + i * 16} 154)"`)) + line("M62 176L70 226", "#fff", 5, 'opacity=".6"')
      : rect(86, 40, 28, 26, "#e2ac4a", 6) + path("M90 64H110V98Q150 108 150 150V214Q150 230 134 230H66Q50 230 50 214V150Q50 108 90 98Z", tone) + path("M90 64H110V98Q150 108 150 150V214Q150 230 134 230H66Q50 230 50 214V150Q50 108 90 98Z", "none", 'stroke="#fff" stroke-width="3" opacity=".35"') + rect(66, 146, 68, 48, label, 5) + line("M76 160H124M82 172H118M88 183H112", "#7a4a20", 3) + times(5, (i) => circle(56 + i * 22, 122, 5, "#fff", 'opacity=".3"')) + line("M60 144V212", "#fff", 5, 'opacity=".4"') };
  },
  decanter: () => ({ defs: fade("dk-cognac", "#e08a2a", "#8a2e10"), art: times(6, (i) => circle(100 + Math.cos(i * 1.047) * 76, 156 + Math.sin(i * 1.047) * 70, 8, "#fff", 'opacity=".45"')) + path("M88 90H112V100Q168 108 168 158Q168 226 100 226Q32 226 32 158Q32 108 88 100Z", "#fff", 'opacity=".22"') + path("M42 142Q40 216 100 216Q160 216 158 142Z", "url(#dk-cognac)") + path("M88 90H112V100Q168 108 168 158Q168 226 100 226Q32 226 32 158Q32 108 88 100Z", "none", 'stroke="#fff" stroke-width="3" opacity=".7"') + rect(84, 78, 32, 12, "#e2ac4a", 4) + path("M100 24L112 40L128 38L118 52L124 68L100 78L76 68L82 52L72 38L88 40Z", "#eaf6ff", 'opacity=".9"') + path("M100 34V74M84 46L116 62M116 46L84 62", "none", 'stroke="#9ab6cc" stroke-width="2"') + circle(100, 168, 24, "#e2ac4a") + path("M100 150Q112 162 104 176L108 184H92L96 176Q88 162 100 150Z", "#7a3410") + line("M50 150Q50 186 66 202", "#fff", 5, 'opacity=".5"') }),
  chocolate: () => ({ defs: fade("dk-choc", "#7a4424", "#3e1c0e"), art: path("M34 176L100 138L166 176L100 218Z", "#15101a") + path("M34 176L100 138L166 176L100 218Z", "none", 'stroke="#e2ac4a" stroke-width="2"') + path("M66 158L100 138L134 158V176L100 198L66 176Z", "url(#dk-choc)") + path("M66 158L100 138L134 158L100 178Z", "#8e5430") + line("M83 148L117 168M117 148L83 168", "#5a2c14", 3) + path("M92 150q8 -12 18 0q-8 10 -18 0Z", "#e2ac4a") }),
};

/**
 * @param {string} id
 * @param {{ level?: number, layers?: { color: string, amount: number }[], dressed?: boolean, mark?: number, stream?: string }} [options]
 *   `level` is how full it still is; `layers` draws what has been poured so far, `mark` the line to pour to,
 *   and `stream` the colour coming out of the bottle.
 */
export function drinkArt(id, { level = 1, layers = null, dressed = true, mark = null, stream = null } = {}) {
  const { glass } = DRINKS[id];
  const { defs, art } = GLASSES[glass] ? stemware(id, GLASSES[glass], { level, layers, dressed, mark, stream }) : SPECIAL[glass](id, { level, dressed });
  return svg(200, 250, defs, oval(100, 236, 58, 7, "#000", 'opacity=".28"') + art, "drink-art");
}

/** Whether a drink can be built by hand: it has more than one thing in it and a glass you can see into. */
export const canMix = (id) => Boolean(GLASSES[DRINKS[id]?.glass]) && DRINKS[id].pour.length > 1;
