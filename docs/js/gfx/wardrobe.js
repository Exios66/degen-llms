/** Which pieces an outfit and a head of hair are made of, and in what colours. Plain data and small choices; figures.js sews them together.
 *
 * A piece's name begins with the sex it was cut on; men's pieces with an axis "other" are let out for women by figures.js.
 * paint: { region: colour }, a colour being a name of the palette in figures.js, 0xrrggbb, [name, factor], [name, name, share], or
 * { paint, paint2, share, rough }: paint2 is the second colour of a pattern. tuck: 1 takes trousers in under a loose top. */

const WHITE = 0xf2efe8;
const SHOE = { black: { leather: 0x141214, laces: 0x141214 }, brown: { leather: 0x4a2c1c, laces: 0x3a2216 }, tan: { leather: 0x8a5c36, laces: 0x7a5030 } };

/** Roots and stubble under each style: how strongly the scalp takes the colour of the hair (0..255). */
const SCALP = { bald: 0, balding: 70, buzz: 235, locs: 230, afro: 235, curly: 225 };
const BEARD = { stubble: 120, short: 215, full: 235, goatee: 120, moustache: 60, handlebar: 60 };

/** Clothes by outfit: ({ femme, pick }) -> list of pieces. The first names that exist are taken. */
const p = (piece, paint, more) => ({ piece, paint, ...more });
const jeans = (tuck = 1, paint = {}) => p("m_jeans", { cloth: { paint: "jeans", paint2: "thread", share: 0.8 }, ...paint }, { tuck });
const trousers = (colour, more) => p("m_trousers", { cloth: { paint: colour, share: 0 }, ...more });
const trainers = (femme, paint) => p(femme ? "f_shoe_sneaker" : "m_shoe_sneaker", paint);
const oxfords = (femme, tone = "black") => (femme ? p("f_shoe_flat", SHOE[tone]) : p("m_shoe_oxford", SHOE[tone]));
const pumps = (colour = 0x141214) => p("f_shoe_pump", { leather: colour, sole: colour });
const sandals = (colour = "gold") => p("f_shoe_sandal", { leather: colour, sole: [colour, 0.6] });

const OUTFITS = {
  tux: ({ femme, bow }) => [p("m_tux", { shell: "color", lapel: "silk", tie: bow, button: "silk" }), trousers(["color", 0.85], { belt: "silk", buckle: "silk" }), femme ? pumps() : p("m_shoe_oxford", { leather: { paint: 0x0c0b0c, rough: 0.14 }, laces: 0x0c0b0c })],
  suit: ({ femme, pick }) => (femme
    ? [p("f_suit", { shell: "color", lapel: "color", shirt: WHITE }), trousers("color", { belt: "color" }), pumps()]
    : [p(pick % 3 === 0 ? "m_suit_double" : "m_suit", { shell: "color", lapel: "color", shirt: pick % 4 === 1 ? 0xcfdcec : WHITE, tie: "accent" }), trousers("color"), oxfords(false, pick % 2 ? "brown" : "black")]),
  bachelor: ({ femme }) => [p("m_tux", { shell: "color", lapel: "silk", tie: "accent", button: "silk" }), trousers("color", { belt: "silk" }), femme ? pumps() : oxfords(false)],
  concierge: ({ femme }) => [p("m_suit", { shell: "color", lapel: { paint: "accent", rough: 0.4 }, shirt: WHITE, tie: "accent", button: "gold" }), trousers(["color", 0.8]), oxfords(femme)],
  dealer: ({ femme, bow }) => [p("m_dealer", { waistcoat: { paint: "color", paint2: "accent" }, shirt: WHITE, bow, button: "accent" }), trousers(0x17171c), oxfords(femme)],
  server: ({ femme, bow }) => [p("m_dealer", { waistcoat: { paint: "color", paint2: "accent" }, shirt: WHITE, bow, button: "accent" }), trousers(0x17171c), p("m_apron", { cloth: 0xe9e5db }), oxfords(femme)],
  security: ({ femme }) => [p("m_shirt_uniform", { cloth: ["color", 1.5], collar: ["color", 1.5], tie: 0x0f1014, button: 0xc8c8cc }), trousers(["color", 0.6]), p("m_shoe_boot", { leather: 0x111012 })],
  business: ({ femme, pick }) => (femme && pick % 2
    ? [p("f_suit", { shell: "color", lapel: "color", shirt: WHITE }), trousers("color", { belt: "color" }), pumps()]
    : [p("m_shirt_tie", { cloth: pick % 2 ? 0xc9d8ea : WHITE, collar: pick % 2 ? 0xc9d8ea : WHITE, tie: "accent" }), trousers("color"), oxfords(femme, pick % 2 ? "brown" : "black")]),
  valet: ({ femme }) => [p("m_valet", { cloth: { paint: "color", paint2: "accent" }, trim: "accent" }), p("m_trousers_stripe", { cloth: { paint: 0x17171c, paint2: "accent", share: 1 } }), oxfords(femme)],
  chef: ({ femme }) => [p("m_chef", { cloth: WHITE, trim: WHITE, scarf: "accent" }), p("m_trousers_check", { cloth: { paint: 0xe4e2dc, paint2: 0x1c1f28, share: 0.92 } }, { tuck: 1 }), trainers(femme, { leather: 0x1a1a1c, sole: 0x1a1a1c, laces: 0x1a1a1c })],
  housekeeper: ({ femme }) => (femme ? [p("f_housekeeper", { cloth: "color", trim: WHITE, apron: WHITE }), p("f_legs"), trainers(true, { leather: WHITE })] : [p("m_chef", { cloth: "color", trim: "accent", scarf: "color" }), trousers(["color", 0.6], {}), trainers(false)]),
  polo: ({ femme, pick }) => [p("m_polo", { cloth: { paint: "color", paint2: "accent" }, band: "color" }), pick % 2 ? p("m_trousers", { cloth: { paint: "khaki", share: 0 } }, { tuck: 1 }) : jeans(), trainers(femme)],
  aloha: ({ femme, pick }) => [p("m_aloha", { cloth: { paint: "color", paint2: "accent", share: 0.9 }, band: "color" }), p("m_shorts", { cloth: { paint: "khaki", share: 0 } }, { tuck: 1 }), p(femme ? "f_legs" : "m_legs"), pick % 2 ? p(femme ? "f_shoe_flop" : "m_shoe_flop", { leather: 0x3a2a20 }) : trainers(femme)],
  tourist: ({ femme }) => [p("m_tee_print", { cloth: { paint: "color", paint2: WHITE }, band: "color" }), p("m_shorts", { cloth: { paint: "khaki", share: 0 } }, { tuck: 1 }), p(femme ? "f_legs" : "m_legs"), trainers(femme)],
  tee: ({ femme, pick }) => [pick % 3 ? p("m_tee", { cloth: { paint: "color", share: 0 }, band: "color" }) : p("m_tee_print", { cloth: { paint: "color", paint2: "accent" }, band: "color" }), jeans(), trainers(femme)],
  hoodie: ({ femme }) => [p("m_hoodie", { cloth: "color", hood: ["color", 0.94], cord: "accent" }), jeans(), trainers(femme)],
  jersey: ({ femme }) => [p("m_jersey", { cloth: { paint: "color", paint2: "accent" }, band: "accent" }), jeans(), trainers(femme)],
  biker: ({ femme }) => [p("m_biker", { leather: { paint: "hide", paint2: "silver" }, tee: "color" }), jeans(1, { cloth: { paint: 0x1f2126, paint2: 0x3a3c42, share: 0.5 } }), p("m_shoe_boot", { leather: 0x141213 })],
  cowboy: ({ femme }) => [p("m_shirt_western", { cloth: { paint: "color", paint2: "accent", share: 0.85 }, collar: "color", button: 0xe8e2d4 }), jeans(0, { belt: 0x5a3418, buckle: "gold" }), p("m_shoe_boot", { leather: 0x6a4024 })],
  jumpsuit: ({ femme }) => [p("m_jumpsuit", { cloth: { paint: "color", paint2: "accent" }, collar: { paint: "color", paint2: "accent" }, belt: "color", gem: "accent" }), p("m_jeans_flared", { cloth: { paint: "color", paint2: "accent" }, belt: "color" }), p("m_shoe_boot", { leather: WHITE })],
  robe: ({ femme }) => [p("m_robe", { cloth: "color", lapel: "color", belt: "color" }), p(femme ? "f_legs" : "m_legs"), p(femme ? "f_shoe_flop" : "m_shoe_flop", { leather: WHITE, sole: WHITE })],
  swim: ({ femme, pick }) => (femme
    ? [p("f_swimsuit", { cloth: { paint: "color", paint2: "accent" }, wrap: { paint: "accent", paint2: "color", share: 0.5 } }), p("f_legs"), p("f_shoe_flop", { leather: "accent" })]
    : [pick % 2 ? p("m_aloha", { cloth: { paint: "accent", paint2: "color", share: 0.9 }, band: "accent" }) : p("m_tank", { cloth: { paint: "accent", paint2: "color" } }), p("m_trunks", { cloth: { paint: "color", paint2: "accent" } }, { tuck: 1 }), p("m_legs"), p("m_shoe_flop")]),
  lifeguard: ({ femme }) => [p("m_tank", { cloth: { paint: 0xc62a24, paint2: WHITE } }), p("m_trunks", { cloth: { paint: 0xc62a24, paint2: WHITE, share: 0.9 } }, { tuck: 1 }), p(femme ? "f_legs" : "m_legs"), p(femme ? "f_shoe_flop" : "m_shoe_flop")],
  boxer: ({ femme }) => [p("m_tank", { cloth: { paint: "accent", paint2: "color" } }), p("m_shorts_boxing", { cloth: { paint: "color", paint2: "accent" } }, { tuck: 1 }), p(femme ? "f_legs" : "m_legs"), trainers(femme, { leather: "color", sole: WHITE }), p("m_gloves_boxing", { glove: "color" })],
  knight: () => [p("m_knight", { tabard: { paint: "color", paint2: "accent" } }), p("m_greaves"), p("m_shoe_boot", { leather: 0x3a3c42 })],
  gown: ({ femme, pick }) => (femme ? [p(["f_gown", "f_gown_sheath", "f_gown_halter"][pick % 3], { cloth: "color", band: "color" }), sandals()] : OUTFITS.tux({ femme, bow: "black" })),
  bridesmaid: () => [p("f_gown_sheath", { cloth: "color", band: "color" }), sandals()],
  bride: () => [p("f_bride", { cloth: "color", lace: "color" }), pumps(WHITE)],
  cocktail: ({ pick }) => [p(pick % 2 ? "f_cocktail" : "f_cocktail_sequins", { cloth: "color", band: "accent" }), p("f_legs"), pick % 3 ? pumps() : sandals("accent")],
  sundress: () => [p("f_sundress", { cloth: { paint: "color", paint2: "accent", share: 0.9 } }), p("f_legs"), p("f_shoe_flat", { leather: "accent", sole: 0x8a6a48 })],
  showgirl: () => [p("f_showgirl", { body: "color", gems: "accent", plume: { paint: "accent", paint2: "color", share: 0.6 } }), pumps("accent")],
};
const GLOVED = new Set(["valet", "showgirl"]);
const FEMALE = new Set(["gown", "bridesmaid", "bride", "cocktail", "sundress", "showgirl"]);

/** @param {object} look @param {{ sex: string, femme: boolean, pick: number, roll: () => number, has: (name: string) => boolean }} who */
export function dress(look, { sex, femme, pick, has }) {
  const accent = look.accent ?? 0xe2ac4a; const gold = accent === 0xe2ac4a || accent === 0xffd257; const red = (accent >> 16 & 255) > 150 && (accent >> 8 & 255) < 90;
  const outfit = OUTFITS[look.outfit] && (femme || !FEMALE.has(look.outfit)) ? look.outfit : femme ? "gown" : "tux";
  let clothes = OUTFITS[outfit]({ femme, pick, bow: gold || red ? "black" : "accent" });
  if (!clothes.every((c) => has(c.piece))) clothes = femme ? [p("f_gown_halter")] : [p("m_tux", { bow: "black" }), p("m_shoe_oxford", SHOE.black)];
  const gloves = GLOVED.has(outfit) && has(`${sex}_gloves`);
  const pieces = [{ piece: `${sex}_head` }, gloves ? p(`${sex}_gloves`, { hands: outfit === "showgirl" ? "color" : WHITE }) : { piece: `${sex}_hands` }, ...clothes];
  if (outfit === "bride" && has("f_veil")) pieces.push(p("f_veil", { cloth: "color" }));
  const style = look.hairstyle ?? "short";
  if (style !== "bald" && style !== "buzz") { const hair = [`${sex}_hair_${style}`, femme ? "f_hair_bob" : "m_hair_short"].find(has); if (hair) pieces.push({ piece: hair }); }
  const beard = look.beard === true ? "full" : look.beard || null;
  const growth = beard && ["m_beard_" + beard].find(has); if (growth && !femme) pieces.push({ piece: growth });
  return { pieces, marks: [0, 225, beard ? BEARD[beard] ?? 120 : femme ? 0 : 26, SCALP[style] ?? 200] };
}
