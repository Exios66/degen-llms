/** Drawn crests, faces and playing surfaces for the sports book. All SVG text. */

const MOTIFS = {
  star: "M12 2l2.9 6.5 7.1.7-5.3 4.8 1.5 7L12 17.4 5.8 21l1.5-7L2 9.2l7.1-.7z",
  bolt: "M13.5 2 5 13.5h5.5L9 22l9.5-12.5H13z",
  flame: "M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-2.5 1.2-4 2.4-5 .2 1.6 1 2.4 1.8 2.6C9.6 8 10.4 4.6 12 2z",
  leaf: "M20 4C10 4 4 8.5 4 15c0 1.8.6 3.4 1.4 4.6C8 14 11.5 11 16 9c-4 3-7 6.4-8.7 11.6 1 .3 2 .4 3 .4C17 21 20.4 14 20 4z",
  peak: "M2 20 9 6l3.2 6L15 8l7 12z",
  crown: "M3 6l4.6 4.5L12 3l4.4 7.5L21 6l-1.8 11H4.8zM4.8 18.5h14.4V21H4.8z",
  anchor: "M10.8 8.6a3.4 3.4 0 1 1 2.4 0V10H17v2.4h-3.8v6.4c2.4-.4 4.3-2 4.9-4.2L16 15l3.6-4 2.4 4.6-1.6-.2c-.8 4-4.2 6.6-8.4 6.6s-7.6-2.6-8.4-6.6l-1.6.2L4.4 11 8 15l-2.1-.4c.6 2.2 2.5 3.8 4.9 4.2v-6.4H7V10h3.8z",
  wing: "M2 5c6 0 8 2.5 10 5.5C14 7.5 16 5 22 5c-1 3-3 4.5-5 5 1 .3 2 .3 3 0-1.5 3-4 4.5-6 4.5L12 20l-2-5.5c-2 0-4.5-1.5-6-4.5 1 .3 2 .3 3 0-2-.5-4-2-5-5z",
  horns: "M3 3c-1.5 6.5 2 10 6 10v3.5l3 4.5 3-4.5V13c4 0 7.5-3.5 6-10-1 3-3 4.7-6 4.7H9C6 7.7 4 6 3 3z",
  sail: "M11 2v14H3.5C7 13 10 8 11 2zM13 5c4 3 6 7 6.5 11H13zM3 18h18c-1 2.6-3 4-5 4H8c-2 0-4-1.4-5-4z",
  tree: "M12 2 5.5 10H9l-5 6.5h6.4V22h3.2v-5.5H20L15 10h3.5z",
  bird: "M2 8c5-1 8.5 1 10 4 1.5-4 5-8 10-8-2 1.5-3 3-3.4 5.4C17.8 15 14 19 7 20.5c2-1.5 3-3 3.3-4.5C6 15.6 3 12.6 2 8z",
  wave: "M2 8c3.3-3 5.7-3 10 0s6.7 3 10 0v4c-3.3 3-5.7 3-10 0S5.3 9 2 12zM2 15c3.3-3 5.7-3 10 0s6.7 3 10 0v4c-3.3 3-5.7 3-10 0s-6.7-3-10 0z",
  claw: "M5 3c2.4 6 2.4 12 0 18 5-4 6-12 3-18zM11 3c2.4 6 2.4 12 0 18 5-4 6-12 3-18zM17 3c2.4 6 2.4 12 0 18 5-4 6-12 3-18z",
  gem: "M6 4h12l4 6-10 11L2 10z",
  rocket: "M12 1.5c4 3 5 7 5 11.5l3 4v3.5L15.4 19H8.6L4 20.5V17l3-4c0-4.5 1-8.5 5-11.5z",
  arrow: "M12 2l8.5 9.5h-5V22h-7V11.5h-5z",
  sun: "M12 1l1.7 4.1L17.5 2.5l-.6 4.4 4.5.6L18.8 11 23 12l-4.2 1 2.6 3.5-4.5.6.6 4.4-3.8-2.6L12 23l-1.7-4.1-3.8 2.6.6-4.4-4.5-.6L5.2 13 1 12l4.2-1-2.6-3.5 4.5-.6-.6-4.4 3.8 2.6z",
  paw: "M12 11c3 0 6 3.2 6 6.2 0 2.2-1.6 3.3-3.3 3.3-1 0-1.7-.5-2.7-.5s-1.7.5-2.7.5C7.6 20.5 6 19.4 6 17.2 6 14.2 9 11 12 11zM5 7.5c1.3 0 2.3 1.3 2.3 3S6.3 13.3 5 13.3s-2.3-1.2-2.3-2.8 1-3 2.3-3zM19 7.5c1.3 0 2.3 1.3 2.3 3s-1 2.8-2.3 2.8-2.3-1.2-2.3-2.8 1-3 2.3-3zM9.2 3c1.3 0 2.2 1.5 2.2 3.2S10.5 9 9.2 9 7 7.8 7 6.2 7.9 3 9.2 3zM14.8 3C16.1 3 17 4.5 17 6.2S16.1 9 14.8 9s-2.2-1.2-2.2-2.8S13.5 3 14.8 3z",
  ring: "M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 5a5 5 0 1 0 0 10 5 5 0 0 0 0-10z",
};

/** Team colours, a second colour, an emblem and one of the crest patterns. */
const TEAMS = {
  "Kansas City Chiefs": ["#c22034", "#f4b83a", "arrow", "chevron"], "Buffalo Bills": ["#1f4fae", "#e4574a", "horns", "slash"],
  "Baltimore Ravens": ["#3a2a7a", "#c9a04a", "bird", "plain"], "Las Vegas Raiders": ["#2a2c33", "#c4cad2", "claw", "halves"],
  "San Francisco 49ers": ["#a8201f", "#d2ac68", "gem", "hoops"], "Dallas Cowboys": ["#1d3b73", "#cfd8e4", "star", "plain"],
  "Philadelphia Eagles": ["#0f5a5a", "#c8d2d6", "wing", "chevron"], "Detroit Lions": ["#2180b8", "#cdd6de", "crown", "halves"],
  "Boston Celtics": ["#167a48", "#f3ead2", "leaf", "plain"], "Los Angeles Lakers": ["#5b2f8e", "#f6bd3c", "wave", "slash"],
  "Golden State Warriors": ["#1f54a8", "#f7c53f", "bolt", "hoops"], "Miami Heat": ["#a21f3d", "#f59a2e", "flame", "plain"],
  "Milwaukee Bucks": ["#1b5136", "#ece1c4", "horns", "chevron"], "Denver Nuggets": ["#173a66", "#f6c044", "peak", "halves"],
  "Phoenix Suns": ["#4b2a80", "#f08a2c", "sun", "plain"], "New York Knicks": ["#2065b4", "#f58a35", "crown", "hoops"],
  "New York Yankees": ["#1c2f58", "#e2e7ee", "crown", "stripes"], "Los Angeles Dodgers": ["#1d5fb0", "#f2f4f7", "sun", "slash"],
  "Boston Red Sox": ["#b82a35", "#f2efe7", "anchor", "hoops"], "Houston Astros": ["#1c3a66", "#ee7f2d", "rocket", "chevron"],
  "Atlanta Braves": ["#ad2340", "#e9dcc3", "flame", "halves"], "Chicago Cubs": ["#1f4a9a", "#e0484a", "paw", "stripes"],
  "San Francisco Giants": ["#23262b", "#f08039", "wave", "chevron"], "Philadelphia Phillies": ["#c23048", "#f0e6d8", "bolt", "stripes"], "New York Mets": ["#23509a", "#f5813a", "ring", "slash"],
  "Inter Miami": ["#e77fa9", "#20242c", "sun", "halves"], "LA Galaxy": ["#1c3768", "#f3c94a", "star", "slash"],
  "Atlanta United": ["#8e1f2f", "#d8b36a", "flame", "stripes"], "Seattle Sounders": ["#4e9a3c", "#1f5a88", "wave", "halves"],
  NYCFC: ["#6caad8", "#f28a3a", "ring", "hoops"], "Austin FC": ["#1f8a4c", "#20242c", "tree", "stripes"],
  "Bay FC": ["#20344e", "#e8806a", "sail", "chevron"], "Columbus Crew": ["#efc934", "#24262c", "anchor", "stripes"],
  "Vegas Golden Knights": ["#3a4048", "#c9a253", "crown", "chevron"], "Edmonton Oilers": ["#1d3f7e", "#f07a30", "ring", "hoops"],
  "Florida Panthers": ["#b0263a", "#d3b063", "claw", "chevron"], "Dallas Stars": ["#176a4a", "#cfd6d9", "star", "halves"],
  "Boston Bruins": ["#26262a", "#f2b63c", "paw", "ring"], "Colorado Avalanche": ["#742a44", "#7fb0d4", "peak", "slash"],
  "Toronto Maple Leafs": ["#23509e", "#f1f4f8", "leaf", "hoops"], "New York Rangers": ["#234fa2", "#d8404c", "sail", "slash"],
  "Alabama Crimson Tide": ["#94203a", "#ece6e0", "wave", "hoops"], "Georgia Bulldogs": ["#bb2436", "#25262b", "paw", "halves"],
  "Ohio State Buckeyes": ["#b5262c", "#c5cbd0", "tree", "stripes"], "Michigan Wolverines": ["#1b3765", "#f7cd44", "claw", "chevron"],
  "Texas Longhorns": ["#bd6326", "#f4eee4", "horns", "plain"], "Oregon Ducks": ["#1c6a42", "#f6e04c", "wing", "slash"],
  "Clemson Tigers": ["#ec7430", "#4d2f7c", "claw", "stripes"], "Notre Dame Fighting Irish": ["#1b365f", "#cfa34c", "leaf", "halves"],
  "Duke Blue Devils": ["#2352a4", "#eef2f8", "flame", "plain"], "Kentucky Wildcats": ["#2358b0", "#f0f3f8", "paw", "hoops"],
  "Kansas Jayhawks": ["#2458ae", "#dd3f45", "bird", "halves"], "UConn Huskies": ["#20304f", "#dfe5ec", "peak", "slash"],
  "Purdue Boilermakers": ["#2a2726", "#cfb36c", "rocket", "stripes"], "Arizona Wildcats": ["#b82c40", "#23407c", "sun", "chevron"],
  "Houston Cougars": ["#bb2a3c", "#e6e6e8", "claw", "slash"], "Gonzaga Bulldogs": ["#1f3460", "#cf4050", "bolt", "hoops"],
};
const HOUSE = ["#5b3c69", "#e2ac4a", "gem", "plain"];

export const teamColors = (name) => (TEAMS[name] ?? HOUSE).slice(0, 2);

const SHIELD = "M32 3c8 4 17 6 27 6v26c0 17-12 28-27 34C17 63 5 52 5 35V9c10 0 19-2 27-6z";
const PATTERNS = {
  plain: () => "",
  halves: (c) => `<path d="M32 0h32v72H32z" fill="${c}" opacity=".34"/>`,
  slash: (c) => `<path d="M-4 56 52-6l18 14L14 74z" fill="${c}" opacity=".32"/>`,
  chevron: (c) => `<path d="M0 46 32 22l32 24v16L32 38 0 62z" fill="${c}" opacity=".34"/>`,
  hoops: (c) => `<path d="M0 12h64v9H0zM0 48h64v9H0z" fill="${c}" opacity=".36"/>`,
  stripes: (c) => `<path d="M12 0h6v72h-6zM29 0h6v72h-6zM46 0h6v72h-6z" fill="${c}" opacity=".26"/>`,
  ring: (c) => `<circle cx="32" cy="34" r="25" fill="none" stroke="${c}" stroke-width="4" opacity=".5"/>`,
};

let serial = 0;

/** A team's crest: shield, pattern and emblem in its own colours. */
export function crestSvg(name) {
  const [main, second, motif, pattern] = TEAMS[name] ?? HOUSE;
  const id = `crest-${(serial += 1)}`;
  return `<svg viewBox="0 0 64 72" aria-hidden="true"><defs><clipPath id="${id}"><path d="${SHIELD}"/></clipPath></defs>
    <path d="${SHIELD}" fill="${main}"/><g clip-path="url(#${id})">${PATTERNS[pattern](second)}<path d="M0 0h64v20C44 14 20 14 0 26z" fill="#fff" opacity=".12"/></g>
    <path d="${MOTIFS[motif]}" transform="translate(12.5 14.5) scale(1.62)" fill="${second}" stroke="rgba(0,0,0,.35)" stroke-width=".8" fill-rule="evenodd" paint-order="stroke"/>
    <path d="${SHIELD}" fill="none" stroke="${second}" stroke-width="2.6"/></svg>`;
}

const FACES = {
  "Carlos Alcaraz": ["#d8a47c", "#2a1c18", "short", "#e8653a"], "Novak Djokovic": ["#eac4a0", "#3a2a22", "short", "#2f6fb0"],
  "Jannik Sinner": ["#f2cfae", "#b4582c", "curly", "#3f9a58"], "Daniil Medvedev": ["#f0cdb0", "#6a4a34", "short", "#5a3f8a"],
  "Iga Swiatek": ["#f2cfae", "#8a5a38", "ponytail", "#d2452f"], "Coco Gauff": ["#7a4a30", "#1c1518", "ponytail", "#2fa6a4"],
  "Aryna Sabalenka": ["#f2cfae", "#d8b068", "ponytail", "#b3263e"], "Elena Rybakina": ["#eec6a4", "#4a3020", "ponytail", "#3a57b0"],
  "Jon Jones": ["#6b4028", "#1c1518", "buzz", "#2a2c33"], "Alex Pereira": ["#b07a50", "#1c1518", "buzz", "#1f8a4a"],
};
const SKINS = ["#f2cfae", "#e0ac84", "#c08a5e", "#8a5a3a"];
const HAIRS = ["#2a1c18", "#4a2c1c", "#7a4a2a", "#c89a54"];
const KITS = ["#b3263e", "#2f5ea8", "#1f8a6a", "#e2ac4a", "#5a3f8a", "#d0662e"];

const hashOf = (text) => [...text].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);

const HAIR_SHAPES = {
  short: (c) => `<path d="M17 28c-2-14 6-20 15-20s18 6 15 21c-2-7-5-10-9-11-6 2-13 1-17-1-2 2-3 6-4 11z" fill="${c}"/>`,
  buzz: (c) => `<path d="M18 26c-1-12 6-17 14-17s15 5 14 17c-2-7-7-10-14-10s-12 3-14 10z" fill="${c}"/>`,
  curly: (c) => `<g fill="${c}"><circle cx="20" cy="19" r="6"/><circle cx="27" cy="13" r="6.5"/><circle cx="36" cy="12" r="6.5"/><circle cx="43" cy="18" r="6"/><circle cx="46" cy="25" r="4"/><circle cx="18" cy="26" r="4"/></g>`,
  swept: (c) => `<path d="M17 29c-3-16 8-23 20-21 7 1 12 7 10 21-1-6-3-9-6-11-8 1-14-1-17-3 0 6-5 7-7 14z" fill="${c}"/>`,
  side: (c) => `<path d="M17 28c-3-13 5-20 15-20s18 6 15 20c-1-6-3-9-5-10-7 0-14-2-18-5 0 5-5 8-7 15z" fill="${c}"/>`,
  ponytail: (c) => `<path d="M46 16c9 2 11 14 6 26-2-6-1-12-7-17z" fill="${c}"/><path d="M17 29c-2-15 6-21 15-21s18 6 15 21c-2-8-6-11-15-12-8 1-13 4-15 12z" fill="${c}"/>`,
};
HAIR_SHAPES.bun = (c) => `<circle cx="32" cy="7" r="7" fill="${c}"/>${HAIR_SHAPES.side(c)}`;

/** What a player or fighter looks like: their own colours, or steady ones made from the name. */
export function lookOf(person) {
  const name = typeof person === "string" ? person : person.name;
  if (person.trunks) {
    const { skin, hair, hairstyle: style, trunks: kit, trim, top = null } = person;
    return { skin, hair, style, kit, trim, top };
  }
  const seed = hashOf(name);
  const [skin, hair, style, kit] = FACES[name] ?? [
    SKINS[seed % 4], HAIRS[(seed >>> 3) % 4], ["short", "side", "swept", "curly"][(seed >>> 5) % 4], KITS[(seed >>> 7) % 6],
  ];
  return { skin, hair, style, kit, trim: "#f4efe2", top: null };
}

/** Head and shoulders of a player or fighter. */
export function faceSvg(person) {
  const { skin, hair, style, kit } = lookOf(person);
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="${kit}"/><circle cx="32" cy="24" r="30" fill="#fff" opacity=".1"/>
    <path d="M8 64c1-13 11-18 24-18s23 5 24 18z" fill="${kit}"/><path d="M8 64c1-13 11-18 24-18s23 5 24 18z" fill="#000" opacity=".28"/>
    <path d="M25 40h14v9c-3 4-11 4-14 0z" fill="${skin}"/><path d="M25 42c4 4 10 4 14 0v4c-4 3-10 3-14 0z" fill="#000" opacity=".16"/>
    <ellipse cx="17.5" cy="29" rx="3" ry="4.5" fill="${skin}"/><ellipse cx="46.5" cy="29" rx="3" ry="4.5" fill="${skin}"/>
    <path d="M18 25c0-11 6-15 14-15s14 4 14 15c0 11-6 19-14 19S18 36 18 25z" fill="${skin}"/>
    <path d="M23 25.5c2-1.5 4-1.5 6 0M35 25.5c2-1.5 4-1.5 6 0" stroke="${hair}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <circle cx="26.3" cy="29.5" r="1.7" fill="#1c1518"/><circle cx="37.7" cy="29.5" r="1.7" fill="#1c1518"/>
    <path d="M32 30v4.5l-1.5.6M28 38.5c2.5 1.3 5.5 1.3 8 0" stroke="#1c1518" stroke-opacity=".5" stroke-width="1.3" fill="none" stroke-linecap="round"/>${HAIR_SHAPES[style](hair)}</svg>`;
}

const TEAM_SPORTS = new Set(["NFL", "NBA", "MLB", "Soccer", "NHL", "NCAAF", "NCAAB"]);
export const badgeSvg = (sport, name) => (TEAM_SPORTS.has(sport) ? crestSvg(name) : faceSvg(name));

/* ── Playing surfaces, seen from above, 400 by 180 ───────────────────────── */

const white = (d, w = 1.5) => `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="${w}"/>`;
const bands = (n, a, b, x = 0, w = 400) => Array.from({ length: n }, (_, i) => `<rect x="${x + (i * w) / n}" width="${w / n + 0.5}" height="180" fill="${i % 2 ? a : b}"/>`).join("");

const SURFACES = {
  gridiron: ([home], [away]) => `${bands(10, "#2f7a44", "#2a6f3d", 36, 328)}<rect width="36" height="180" fill="${away}"/><rect x="364" width="36" height="180" fill="${home}"/>
    ${white(Array.from({ length: 11 }, (_, i) => `M${36 + i * 32.8} 0v180`).join(""))}${white(Array.from({ length: 40 }, (_, i) => `M${44 + i * 8} 62v5M${44 + i * 8} 113v5`).join(""), 1)}`,
  court: ([home], [away]) => `<rect width="400" height="180" fill="#c98d4e"/>${Array.from({ length: 12 }, (_, i) => `<path d="M0 ${i * 15}h400" stroke="#8a5526" stroke-opacity=".22"/>`).join("")}
    <rect y="60" width="76" height="60" fill="${away}"/><rect x="324" y="60" width="76" height="60" fill="${home}"/><circle cx="200" cy="90" r="24" fill="${home}" opacity=".85"/>
    ${white("M200 0v180M76 60v60M0 60h76M0 120h76M324 60v60M400 60h-76M400 120h-76M0 14h44c60 18 60 134 0 152H0M400 14h-44c-60 18-60 134 0 152h44M76 68a22 22 0 0 1 0 44M324 68a22 22 0 0 0 0 44M176 90a24 24 0 1 1 48 0 24 24 0 1 1-48 0")}`,
  diamond: () => `${bands(14, "#2f7a44", "#2a6f3d")}<path d="M200 172 96 92q104-96 208 0z" fill="#b5784a"/><path d="M200 146 142 98l58-46 58 46z" fill="#2f7a44"/>
    <circle cx="200" cy="100" r="9" fill="#b5784a"/>${white("M200 172 40 48M200 172 360 48")}<g fill="#fff"><path d="M196 142h8v6h-8zM138 95h7v7h-7zM255 95h7v7h-7zM196 49h7v7h-7z"/></g>`,
  rink: ([home], [away]) => `<rect width="400" height="180" rx="54" fill="#e4eff6"/><rect x="2" y="2" width="396" height="176" rx="52" fill="none" stroke="#8aa4b8" stroke-width="3"/>
    <path d="M200 0v180" stroke="#c8313f" stroke-width="4"/><path d="M142 0v180M258 0v180" stroke="#2a5cae" stroke-width="4"/><path d="M34 8v164M366 8v164" stroke="#c8313f" stroke-width="2"/>
    <circle cx="200" cy="90" r="26" fill="${home}" fill-opacity=".22" stroke="#2a5cae" stroke-width="2"/><g fill="none" stroke="#c8313f" stroke-width="2"><circle cx="82" cy="48" r="20"/><circle cx="82" cy="132" r="20"/><circle cx="318" cy="48" r="20"/><circle cx="318" cy="132" r="20"/></g>
    <path d="M34 78a13 13 0 0 1 0 24z" fill="${away}"/><path d="M366 78a13 13 0 0 0 0 24z" fill="${home}"/>`,
  pitch: () => `${bands(12, "#348a49", "#2e7e42")}${white("M10 8h380v164H10zM200 8v164M10 44h52v92H10M390 44h-52v92h52M10 68h20v44H10M390 68h-20v44h20M172 90a28 28 0 1 1 56 0 28 28 0 1 1-56 0")}`,
  tennis: () => `<rect width="400" height="180" fill="#2c6b57"/><rect x="50" y="22" width="300" height="136" fill="#2f5f9e"/>${white("M50 22h300v136H50zM50 40h300M50 140h300M124 40v100M276 40v100M124 90h152", 2)}<path d="M200 10v160" stroke="#fff" stroke-width="3"/>`,
  green: () => `<rect width="400" height="180" fill="#2a6a38"/><path d="M0 130c70-40 130 10 210-24s120-20 190-60v134H0z" fill="#33793f"/><ellipse cx="250" cy="92" rx="118" ry="52" fill="#58a85a"/><ellipse cx="238" cy="86" rx="84" ry="34" fill="#67b765"/>
    <path d="M70 60q30-26 58 0t-10 30q-60 6-48-30z" fill="#e6d3a0"/><path d="M262 88V30" stroke="#f6f0e2" stroke-width="2.5"/><path d="M262 30l32 9-32 10z" fill="#d2452f"/><ellipse cx="262" cy="89" rx="6" ry="2.5" fill="#14301c"/>`,
  ring: () => `<rect width="400" height="180" fill="#241630"/><path d="M96 34h208l46 116H50z" fill="#d9d2c4"/><path d="M96 34h208l46 116H50z" fill="none" stroke="#b3263e" stroke-width="5"/><circle cx="200" cy="96" r="24" fill="#2f5ea8" opacity=".6"/>`,
  trophy: () => `<rect width="400" height="180" fill="#2a1838"/><g fill="none" stroke="#e2ac4a" stroke-opacity=".55" stroke-width="2"><path d="M20 26h50v36H20M20 118h50v36H20M70 44h46v92H70M116 90h48M380 26h-50v36h50M380 118h-50v36h50M330 44h-46v92h46M284 90h-48"/></g>
    <path d="M176 48h48v24a24 24 0 0 1-48 0zM194 96h12v20h-12zM180 116h40v12h-40z" fill="#e2ac4a"/><path d="M176 54h-14c0 16 4 24 16 26M224 54h14c0 16-4 24-16 26" fill="none" stroke="#e2ac4a" stroke-width="5"/>`,
};

const SURFACE_OF = {
  NFL: "gridiron", NCAAF: "gridiron", NBA: "court", NCAAB: "court", MLB: "diamond", NHL: "rink", Soccer: "pitch", Tennis: "tennis", Golf: "green", UFC: "ring", Boxing: "ring",
};

/** The surface an event is played on, in the two sides' colours. */
export function surfaceSvg(event) {
  const surface = event.eventType === "futures" ? "trophy" : SURFACE_OF[event.sport] ?? "trophy";
  return `<svg class="surface" viewBox="0 0 400 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${SURFACES[surface](teamColors(event.home), teamColors(event.away))}</svg>`;
}
