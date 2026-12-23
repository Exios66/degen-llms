/**
 * Every drink in the resort: its glass, what is poured into it, the ice and the
 * garnish. The pictures are stills of 3D models built from this list by
 * scripts/capture-table-stills.cjs.
 */
import { GLASSES } from "./glass-shapes.js";
import { tableStill } from "./table-stills.js";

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
const bottle = (id, bubbles) => ({ glass: "bottle", bottle: id, bubbles, pour: [], look: [], garnish: [] });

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
  gc_champagne_coupe: drink("coupe", [["champagne", 1]], ["#eec45c", "#fbeeb4"], { fizz: true }),
  gc_japanese_whisky: drink("rocks", [["scotch", 1]], ["#a85a14", "#e6a84a"], { ice: "sphere" }),
  gc_tequila_anejo: neat("snifter", "anejo", ["#a8661c", "#e8b45a"]),
  gc_cognac: neat("snifter", "cognac", ["#7a2c0a", "#cc7024"]),
  gc_bottle_dom: bottle("dom", true),
  gc_bottle_cristal: bottle("cristal", true),
  gc_bottle_ace_of_spades: bottle("ace", true),
  gc_bottle_louis_xiii: { glass: "decanter", pour: [], look: [], garnish: [] },
  gc_bottle_rare_scotch: bottle("scotch", false),
  aur_tower_pour: drink("wine", [["vermouth", 1]], ["#4a0818", "#a81c3c"], { fill: 0.6 }),
  aur_champagne: drink("flute", [["champagne", 1]], ["#eec45c", "#fbeeb4"], { fizz: true }),
  bg_margarita: drink("margarita", [["tequila", 0.45], ["triple", 0.2], ["lime", 0.35]], ["#a9cf4c", "#e6f29a"], { rim: true, garnish: ["lime"] }),
  bg_mezcal: { glass: "flight", pours: ["#f2ead0", "#e8c884", "#c98a35"], pour: [], look: [], garnish: [] },
  bg_bottomless: drink("flute", [["orange", 0.5], ["prosecco", 0.5]], ["#ff9a2e", "#ffd86a"], { fizz: true, garnish: ["orange"] }),
  ss_old_fashioned: drink("rocks", [["syrup", 0.12], ["bitters", 0.08], ["bourbon", 0.8]], ["#7c350c", "#cf7a26"], { ice: "block", garnish: ["orange", "cherry"] }),
  ss_martini: drink("martini", [["dry", 0.12], ["vodka", 0.88]], ["#c8d4b4", "#eef4e0"], { garnish: ["olive"] }),
  gc_velvet_flight: { glass: "flight", pours: ["#f0c860", "#d8202e", "#b8641e", "#5b46c9", "#e9e2b8"], pour: [], look: [], garnish: [] },
};

/** What goes in, in order, for the mixing game and the menu. */
export const recipeOf = (id) => (DRINKS[id]?.pour ?? []).map(([key, share]) => ({ key, name: SHELF[key][0], color: SHELF[key][1], share }));

/** Whether a drink can be built by hand: it has more than one thing in it and a glass you can see into. */
export const canMix = (id) => Boolean(GLASSES[DRINKS[id]?.glass]) && DRINKS[id].pour.length > 1;

const FIZZY = ["prosecco", "champagne"];
const PRESSED = ["lime", "lemon", "lemonade", "orange", "pineapple", "mango", "passion", "yuzu", "coconut", "pea", "herb"];

/** What each ingredient of a drink you can mix is poured from. */
export const POURERS = Object.fromEntries([...new Set(Object.keys(DRINKS).filter(canMix).flatMap((id) => DRINKS[id].pour.map(([key]) => key)))]
  .map((key) => [key, { kind: FIZZY.includes(key) ? "fizz" : PRESSED.includes(key) ? "carafe" : "bottle", color: SHELF[key][1] }]));

/** The drink whose picture this one uses: drinks served exactly alike share one. */
export function stillOf(id) {
  const served = ({ pour, ...rest }) => JSON.stringify(rest);
  return Object.keys(DRINKS).find((other) => served(DRINKS[other]) === served(DRINKS[id]));
}

/** @param {string} id @param {number} left how many quarters of it are left */
export const drinkArt = (id, left = 4) => tableStill(stillOf(id), left);

