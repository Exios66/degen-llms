/** Drawn goods on a 120 by 120 card: shop items, minibar bottles and room service plates. */
import { circle, line, oval, path, rect, times, words } from "./draw.js";

const INK = "#1a0f22";
const shade = 'opacity=".22"';
const shine = 'opacity=".35"';

const cap = (c, t) => path("M26 70q0-38 36-38t34 38Z", c) + path("M24 70h74q14 2 14 10-30-6-88-4Z", c) + path("M24 70h74q14 2 14 10-30-6-88-4Z", INK, shade) + line("M60 32v36M42 37q-6 14-4 31M80 38q6 14 4 30", INK, 1.5, shade) + circle(60, 31, 3.5, t) + path("M52 48h18v12H52Z", t);
const shirt = (c, t, badge) => path("M42 26q18 14 36 0l26 14-10 24-12-6v42H38V58l-12 6-10-24Z", c) + path("M42 26q18 14 36 0l-6-3q-12 9-24 0Z", t) + badge + path("M82 58v42H70V52Z", INK, shade);
const shoe = (c, t, extra) => path("M16 76V58q14 4 26-8l24 16q30 2 38 14v6H16Z", c) + rect(14, 84, 92, 9, t, 4) + extra;
const bagBody = (c, t, d) => path(d, c) + line("M42 48q0-26 18-26t18 26", t, 5);
const jarBody = (c, t) => rect(34, 46, 52, 48, c, 10) + rect(32, 32, 56, 18, t, 5) + rect(42, 60, 36, 20, "#fff", 3, 'opacity=".75"') + rect(38, 50, 6, 38, "#fff", 3, shine);
const bottleShape = (c, t) => rect(44, 40, 32, 60, c, 9) + rect(51, 22, 18, 20, t, 4) + rect(48, 48, 5, 44, "#fff", 2, shine);

const GOODS = {
  cap,
  handbag: (c, t) => bagBody(c, t, "M22 50h76l-6 48H28Z") + path("M24 50h72l-4 22q-32 14-64 0Z", INK, shade) + rect(53, 66, 14, 12, t, 3) + line("M31 92h58", t, 1.5),
  tote: (c, t) => line("M40 44V32a20 18 0 0 1 40 0v12", t, 5) + path("M24 44h72l-6 56H30Z", c) + path("M46 82V70l5-9 5 9v12M60 82V64l5-10 5 10v18", t),
  backpack: (c, t) => line("M50 28v-6q10-8 20 0v6", t, 4) + rect(30, 28, 60, 72, c, 20) + rect(38, 62, 44, 30, INK, 8, shade) + path("M53 46h14l-7 10Z", t) + line("M40 62h40", t, 2),
  duffel: (c, t) => line("M42 56q0-28 18-28t18 28", t, 5) + rect(14, 50, 92, 44, c, 16) + rect(34, 50, 6, 44, t) + rect(80, 50, 6, 44, t) + line("M20 60h80", INK, 2, shade),
  clutch: (c, t) => rect(18, 42, 84, 46, c, 6) + path("M18 48q42 40 84 0v-2q0-4-6-4H24q-6 0-6 4Z", INK, shade) + circle(60, 66, 6, t),
  cooler: (c, t) => line("M38 44q0-20 22-20t22 20", t, 5) + rect(24, 42, 72, 54, c, 9) + rect(22, 38, 76, 14, t, 5) + rect(46, 66, 28, 14, "#fff", 4, 'opacity=".8"'),
  loafer: (c, t) => shoe(c, INK, path("M34 60q18 12 36 6l-4-8-20-10Z", INK, shade) + rect(46, 60, 18, 5, t, 2)),
  trainer: (c, t) => shoe(c, "#f6f0e4", path("M44 82q18-16 40-10l6 4q-24 0-34 8Z", t) + times(3, (i) => line(`M${44 + i * 8} ${54 + i * 5}l8-4`, t, 3))),
  slides: (c, t) => times(2, (i) => rect(20 + i * 42, 26, 36, 74, "#2a2024", 18) + rect(24 + i * 42, 30, 28, 66, "#4a3a40", 14) + rect(18 + i * 42, 46, 40, 24, c, 8) + rect(18 + i * 42, 55, 40, 6, t)),
  sandal: (c, t) => times(2, (i) => rect(20 + i * 42, 24, 36, 76, c, 18) + line(`M38 ${40}M${38 + i * 42} 40L${24 + i * 42} 66M${38 + i * 42} 40L${52 + i * 42} 66`, t, 6)),
  socks: (c, t) => times(2, (i) => path(`M${26 + i * 34} 22h22v42l20 16q4 14-10 16-14 0-32-18Z`, c) + rect(26 + i * 34, 22, 22, 10, t) + rect(26 + i * 34, 38, 22, 4, t)),
  shades: (c, t) => path("M14 50h42q2 30-20 30-22 0-22-30Z", c) + path("M64 50h42q0 30-22 30-22 0-20-30Z", c) + line("M56 54q4-4 8 0M14 52 6 46M106 52l8-6", t, 4) + path("M22 56h14l-10 16Z", "#fff", shine) + path("M72 56h14l-10 16Z", "#fff", shine),
  goggles: (c, t) => line("M8 62q52-24 104 0", t, 8) + oval(38, 62, 22, 18, t) + oval(82, 62, 22, 18, t) + oval(38, 62, 16, 12, c) + oval(82, 62, 16, 12, c) + path("M28 58h12l-8 8Z", "#fff", shine),
  belt: (c, t) => line("M22 76q-8-46 38-46t38 46q0 18-38 18-24 0-32-8", c, 13) + rect(44, 82, 30, 24, "none", 5, `stroke="${t}" stroke-width="6"`),
  scarf: (c, t) => path("M44 56l-10 44 20 4 12-46Z", c) + line("M36 92l20 4", t, 5) + path("M62 56l6 36 20-4-10-38Z", c) + line("M69 80l18-4", t, 5) + oval(60, 42, 38, 20, c) + oval(60, 36, 24, 9, INK, 'opacity=".4"') + path("M52 50q12-8 20 2l-2 14q-10 6-18-2Z", t) + line("M26 50q14 12 26 8", INK, 2, shade),
  wallet: (c, t) => rect(18, 36, 84, 54, c, 8) + rect(18, 36, 84, 26, INK, 8, shade) + rect(74, 54, 30, 18, c, 5) + circle(84, 63, 4, t) + line("M24 84h72", t, 1.5),
  pouch: (c, t) => rect(26, 40, 68, 52, c, 12) + line("M32 50h56", t, 4) + rect(84, 46, 10, 18, t, 4) + circle(60, 72, 8, "none", `stroke="${t}" stroke-width="3"`),
  charm: (c, t) => circle(60, 28, 12, "none", `stroke="${t}" stroke-width="5"`) + rect(30, 46, 60, 48, c, 6) + rect(30, 60, 60, 5, t) + rect(54, 58, 12, 14, t, 2) + rect(28, 44, 8, 8, t) + rect(84, 44, 8, 8, t),
  keychain: (c, t) => circle(60, 26, 13, "none", `stroke="${t}" stroke-width="5"`) + line("M60 40v10", t, 4) + path("M30 74q24-20 50-4l14-10-2 14 4 12-14-6q-26 14-52-6Z", c) + path("M52 66l8-14 10 12Z", c) + circle(42, 72, 2.5, INK),
  tee: (c, t) => shirt(c, t, circle(60, 60, 9, t)),
  rashguard: (c, t) => path("M44 24h32l18 12 8 44-14 4-6-28v44H38V56l-6 28-14-4 8-44Z", c) + path("M44 24h32l-4 10H48Z", t) + path("M38 70q22-14 44 0v10q-22-14-44 0Z", t),
  hoodie: (c, t) => shirt(c, INK, path("M44 74h32l6 18H38Z", INK, shade) + line("M54 36v18M66 36v18", t, 3)) + path("M40 28q20-22 40 0-8 18-20 18T40 28Z", c) + path("M46 30q14-12 28 0-6 10-14 10t-14-10Z", INK, 'opacity=".45"'),
  suit: (c, t) => path("M42 24h36l24 16-6 60H24l-6-60Z", c) + path("M46 24h28L60 66Z", t) + path("M46 24 60 66 40 48ZM74 24 60 66 80 48Z", INK, 'opacity=".45"') + path("M54 34l-6-4v10l6-4ZM66 34l6-4v10l-6-4Z", "#a8293f") + rect(55, 31, 10, 7, "#a8293f", 2) + circle(60, 76, 2.5, t) + circle(60, 88, 2.5, t),
  shorts: (c, t) => path("M28 30h64l10 60H66l-6-26-6 26H18Z", c) + rect(28, 28, 64, 11, t, 3) + path("M34 70q8-16 16 0M74 74q8-16 16 0", "none", `stroke="${t}" stroke-width="4"`),
  tie: (c, t) => path("M50 20h20l-5 15H55Z", c) + path("M55 35h10l12 48-17 19-17-19Z", c) + line("M52 56l18-8M48 72l25-11M50 86l24-11", t, 3),
  watch: (c, t) => rect(46, 10, 28, 100, c, 8) + times(4, (i) => line(`M46 ${18 + i * 8}h28M46 ${80 + i * 8}h28`, INK, 1.5, shade)) + circle(60, 60, 28, c) + circle(60, 60, 28, "none", `stroke="#fff" stroke-width="2" opacity=".4"`) + circle(60, 60, 21, t) + line("M60 60V46M60 60l10 6", "#fff", 3) + times(12, (i) => circle((60 + Math.sin(i * 0.5236) * 17).toFixed(1), (60 - Math.cos(i * 0.5236) * 17).toFixed(1), 1.4, "#fff")) + rect(88, 57, 5, 7, c, 2),
  polish: (c, t) => rect(24, 60, 72, 34, c, 6) + rect(24, 60, 72, 10, t, 4) + path("M34 58q-4-26 14-26t14 26Z", "#f1ebe0") + rect(68, 28, 18, 32, t, 5) + rect(72, 20, 10, 10, INK, 3),
  bracelet: (c, t) => oval(60, 62, 36, 28, "none", `stroke="${c}" stroke-width="7"`) + rect(51, 28, 6, 15, c, 2) + rect(63, 28, 6, 15, c, 2) + circle(60, 92, 6, t),
  pendant: (c, t) => line("M22 18q8 44 38 44t38-44", c, 2.5) + circle(60, 70, 11, "none", `stroke="${c}" stroke-width="5"`) + rect(57, 80, 6, 26, c, 2) + rect(63, 92, 9, 5, c) + rect(63, 100, 7, 5, c) + circle(60, 70, 4, t),
  scent: (c, t) => rect(34, 48, 52, 50, c, 8) + rect(40, 62, 40, 24, t, 3, 'opacity=".85"') + rect(50, 34, 20, 14, t, 3) + rect(46, 24, 28, 12, INK, 4) + rect(38, 52, 5, 42, "#fff", 2, shine),
  spray: (c, t) => bottleShape(c, t) + rect(38, 24, 14, 6, t, 2) + rect(48, 60, 24, 24, "#fff", 3, 'opacity=".7"') + times(3, (i) => circle(28 - i * 7, 20 + i * 6, 2, t)),
  bottle: (c, t) => bottleShape(c, t) + path("M46 70q14-10 28 0v8q-14-10-28 0Z", t),
  jar: jarBody,
  soap: (c, t) => rect(20, 48, 80, 38, c, 16) + rect(28, 54, 64, 26, t, 11, 'opacity=".4"') + circle(34, 36, 9, "#fff", 'opacity=".4"') + circle(52, 28, 6, "#fff", 'opacity=".4"') + circle(86, 36, 7, "#fff", 'opacity=".4"'),
  bathbomb: (c, t) => circle(60, 62, 34, c) + path("M30 48q30 18 62-4M27 68q32 20 66-2", "none", `stroke="${t}" stroke-width="7" opacity=".8"`) + times(6, (i) => circle(42 + (i * 23) % 40, 44 + (i * 17) % 40, 2, "#fff")),
  lipstick: (c, t) => rect(46, 62, 28, 40, INK, 4) + rect(49, 48, 22, 18, t, 2) + path("M51 48V28l18-10v30Z", c),
  compact: (c, t) => circle(60, 72, 30, t) + circle(60, 72, 24, c) + path("M34 58a30 30 0 0 1 52 0l-6-34q-20-12-40 0Z", t) + path("M44 50q16-10 32 0l-4-20q-12-6-24 0Z", "#cfe9f2"),
  kit: (c, t) => rect(18, 50, 84, 48, c, 10) + line("M24 60h72", t, 4) + rect(32, 26, 14, 26, t, 4) + rect(52, 20, 16, 32, "#8a6ac8", 4) + rect(74, 30, 14, 22, "#f7669a", 4) + rect(48, 74, 24, 12, t, 3),
  print: (c, t) => rect(18, 18, 84, 84, "#c08a35", 4) + rect(25, 25, 70, 70, "#fff8ea") + rect(32, 32, 56, 56, c) + circle(72, 48, 8, "#ffe9b8") + path("M32 88V70l12-12 10 12 10-20 12 24 12-8v22Z", t),
  cup: (c, t) => oval(56, 92, 36, 7, t) + path("M28 46h56q0 42-28 42T28 46Z", c) + line("M84 54q18 0 12 14-6 8-18 6", c, 6) + oval(56, 46, 28, 7, t) + oval(56, 47, 23, 5, "#4a2a1a"),
  mug: (c, t) => rect(30, 36, 50, 60, c, 7) + line("M80 50q20-2 18 14-2 14-18 12", c, 8) + path("M42 82V66l6-10 6 10v16M58 82V60l6-10 6 10v22", t),
  towel: (c, t) => rect(22, 40, 76, 18, c, 9) + rect(22, 58, 76, 18, t, 9) + rect(22, 76, 76, 18, c, 9) + circle(92, 67, 4, c),
  float: (c, t) => circle(60, 62, 38, c) + times(4, (i) => path("M60 62 47 26a38 38 0 0 1 26 0Z", t, `transform="rotate(${i * 90} 60 62)"`)) + circle(60, 62, 16, "#0f5a6a"),
  pint: (c, t) => path("M36 22h48l-6 78H42Z", c) + path("M36 22h48l-1.5 20h-45Z", t) + path("M42 46h7l3 48h-7Z", "#fff", shine),
  coaster: (c, t) => times(3, (i) => rect(26 + i * 4, 66 - i * 14, 64, 14, i % 2 ? t : c, 5)) + oval(66, 40, 14, 4, t),
  cards: (c, t) => rect(30, 26, 46, 66, "#fffaf0", 6, 'transform="rotate(-14 53 59)"') + rect(44, 28, 46, 66, c, 6, 'transform="rotate(8 67 61)"') + path("M68 44l10 17-13 17-8-20Z", t),
  magnet: (c, t) => rect(18, 30, 84, 60, c, 10) + rect(24, 36, 72, 48, INK, 6, 'opacity=".45"') + words(60, 58, "Las Vegas", 15, "#fff3da") + path("M46 78l8-12 8 12Z", t) + rect(66, 66, 6, 12, t),
};

const SNACKS = {
  mini_vodka: () => rect(47, 44, 26, 56, "#cfeaf2", 7) + rect(53, 28, 14, 18, "#cfeaf2", 3) + rect(51, 20, 18, 11, "#b3263e", 3) + rect(47, 58, 26, 26, "#1f6f9a"),
  salted_almonds: () => path("M34 30h52l6 68H28Z", "#a06e23") + rect(34, 24, 52, 9, "#5d3a12", 2) + times(5, (i) => oval(44 + (i * 17) % 34, 62 + (i * 11) % 24, 7, 4, "#e2b27a", `transform="rotate(${i * 40} ${44 + (i * 17) % 34} ${62 + (i * 11) % 24})"`)),
  champagne_split: () => path("M48 104V58q0-14 8-20V20h8v18q8 6 8 20v46Z", "#1f5a3e") + rect(53, 14, 14, 24, "#e2ac4a", 4) + rect(48, 64, 24, 24, "#fff3da"),
  energy_drink: () => rect(42, 26, 36, 76, "#2a6fd0", 9) + rect(45, 22, 30, 7, "#c9c4d4", 3) + path("M64 40 50 66h10l-4 24 16-30H62Z", "#ffd98a"),
  bottled_water: () => rect(45, 40, 30, 62, "#8fd6e8", 9) + rect(52, 22, 16, 18, "#fff", 4) + rect(45, 60, 30, 18, "#1f6f9a"),
  noir_herb_preroll: () => rect(26, 58, 68, 34, "#23202c", 7) + path("M34 52 92 34l2 7-56 20Z", "#f1ebe0") + path("M90 34l8-2 1 6-6 3Z", "#ff7a5c") + line("M98 28q8-8 2-18", "#cbbfd6", 3),
  foundation_edible: () => rect(24, 60, 72, 34, "#3a2030", 8) + times(3, (i) => rect(30 + i * 21, 40, 18, 22, ["#8a2f4c", "#1f6b57", "#a06e23"][i], 6)) + rect(44, 72, 32, 10, "#e2ac4a", 3),
  stare_at_minibar: () => rect(26, 18, 68, 86, "#c9c4d4", 8) + rect(33, 26, 54, 70, "#9fdfe4", 4) + line("M33 50h54M33 74h54", "#fff", 3) + path("M46 58q14-14 28 0-14 14-28 0Z", "#fff") + circle(60, 58, 5, "#1a0f22"),
};

const plate = (food) => oval(60, 86, 50, 13, "#d8d2e0") + oval(60, 83, 46, 11, "#fffaf0") + food;
const DISHES = {
  club_sandwich: () => plate(times(2, (i) => path(`M${22 + i * 38} 80l19-36 19 36Z`, "#e8c288") + path(`M${25 + i * 38} 74h32l-3-6H28Z`, "#6fbf5a", i ? 'transform="translate(3 0)"' : "") + line(`M${41 + i * 38} 26v26`, "#c9a45a", 2) + rect(41 + i * 38, 26, 12, 8, "#b3263e"))),
  burger: () => plate(path("M28 56q2-28 32-28t32 28Z", "#d08a3e") + times(5, (i) => oval(44 + i * 8, 40 + (i % 2) * 5, 2, 1.3, "#fff0cd")) + rect(26, 56, 68, 6, "#6fbf5a", 3) + rect(26, 62, 68, 9, "#5b2c1a", 4) + rect(28, 70, 64, 10, "#d08a3e", 5)),
  hangover_breakfast: () => plate(oval(46, 74, 22, 9, "#fff") + circle(46, 72, 7, "#ffb84a") + line("M68 78q8-8 24-6", "#a8432f", 6) + rect(74, 34, 24, 28, "#fff", 4) + line("M98 42q9 0 7 9-3 6-9 5", "#fff", 4) + oval(86, 35, 11, 3, "#4a2a1a") + line("M82 26q-4-8 1-14M91 26q-4-8 1-14", "#cbbfd6", 2)),
  lobster_mac: () => rect(24, 58, 72, 28, "#c8503a", 9) + oval(60, 58, 36, 9, "#ffd070") + times(8, (i) => line(`M${32 + i * 7} ${56 + (i % 2) * 4}q4-5 7 0`, "#f0a93a", 4)) + path("M52 52q-14-26 4-30 2 8 8 10 6-2 8-10 18 6 2 30Z", "#d8452f"),
  steak_frites: () => plate(path("M20 74q0-20 26-18t18 18q-6 10-24 8t-20-8Z", "#6b2f1f") + line("M30 66l24 10M38 62l20 8", "#3a1610", 3) + times(6, (i) => rect(68 + i * 4, 40 + (i % 3) * 5, 5, 38, "#ffcf6a", 2, `transform="rotate(${-14 + i * 6} ${70 + i * 4} 70)"`))),
  midnight_sundae: () => path("M34 54h52l-16 34H50Z", "#cfeaf2", 'opacity=".9"') + rect(56, 86, 8, 12, "#cfeaf2") + oval(60, 100, 20, 5, "#cfeaf2") + circle(46, 48, 14, "#fff0cd") + circle(74, 48, 14, "#f7a9c4") + circle(60, 36, 14, "#5b2c1a") + circle(60, 20, 6, "#c8203a") + line("M80 40 96 14", "#c9a45a", 3),
};

const card = (content) => `<svg viewBox="0 0 120 120" aria-hidden="true">${content}</svg>`;

export const productArt = ({ art, color, trim }) => card(oval(60, 105, 40, 5, "#000", 'opacity=".3"') + (GOODS[art]?.(color, trim) ?? ""));
export const snackArt = (id) => card(oval(60, 106, 34, 5, "#000", 'opacity=".3"') + SNACKS[id]());
export const dishArt = (id) => card(DISHES[id]());
export const hasGoodsArt = (art) => art in GOODS;
export const hasSnackArt = (id) => id in SNACKS;
export const hasDishArt = (id) => id in DISHES;
