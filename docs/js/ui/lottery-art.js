/** Printed artwork for the lottery counter, drawn on a 300 by 130 plate. */

const plate = (id, inner) => `<svg viewBox="0 0 300 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${inner.replaceAll("#@", `#${id}-`).replaceAll('id="@', `id="${id}-`)}</svg>`;
const burst = (x, y, r, n, fill) => `<g fill="${fill}">${Array.from({ length: n }, (_, i) => `<path d="M${x} ${y}l${-r * 0.035} ${-r}h${r * 0.07}z" transform="rotate(${(360 / n) * i} ${x} ${y})"/>`).join("")}</g>`;
const ball = (x, y, r, text, tone, ink = "#2a1507") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${tone}"/><ellipse cx="${x - r * 0.3}" cy="${y - r * 0.42}" rx="${r * 0.36}" ry="${r * 0.22}" fill="#fff" opacity=".65"/><circle cx="${x}" cy="${y}" r="${r * 0.62}" fill="#fffaf0"/><text x="${x}" y="${y + r * 0.27}" text-anchor="middle" font-family="Figtree Variable,Figtree,sans-serif" font-weight="800" font-size="${r * 0.8}" fill="${ink}">${text}</text>`;

const nugget = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-10 4-7-6 1-10 10-4 9 6-1 10z" fill="#f5b52e"/><path d="M-7-6 1-10 3-2-5 1z" fill="#ffe28a"/><path d="M3-2 10-4 9 6 2 5z" fill="#c67c12"/></g>`;

const mesa = `<path d="M0 92 22 60h34l9 22 18-8 15 18z" fill="#a8432c"/><path d="m22 60 12 32h22l0-32z" fill="#c55a35"/><path d="M205 92l14-40h42l10 26 29-10v24z" fill="#a8432c"/><path d="m219 52 12 40h24l6-40z" fill="#c55a35"/>`;

const card = (x, y, angle, suit, rank, ink) => `<g transform="translate(${x} ${y}) rotate(${angle})"><rect x="-21" y="-30" width="42" height="60" rx="5" fill="#fffaf0" stroke="#d9c7a6"/><text x="-13" y="-14" font-family="Figtree Variable,Figtree,sans-serif" font-weight="800" font-size="15" text-anchor="middle" fill="${ink}">${rank}</text><path d="${suit}" transform="translate(-13 -9) scale(1.08)" fill="${ink}"/></g>`;
const HEART = "M12 21C5 15.5 2 12 2 7.8 2 4.6 4.4 2.5 7.2 2.5c2 0 3.8 1.1 4.8 3 1-1.9 2.8-3 4.8-3C19.6 2.5 22 4.6 22 7.8 22 12 19 15.5 12 21z";
const SPADE = "M12 1.5C15 6.5 21.5 9.5 21.5 14.5c0 2.9-2.1 4.7-4.6 4.7-1.5 0-2.8-.6-3.7-1.7.2 2.2 1 3.8 2.6 5H8.2c1.6-1.2 2.4-2.8 2.6-5-.9 1.1-2.2 1.7-3.7 1.7-2.5 0-4.6-1.8-4.6-4.7C2.5 9.5 9 6.5 12 1.5z";
const DIAMOND = "M12 1.5 20.5 12 12 22.5 3.5 12z";
const CLUB = "M12 1.8a4.7 4.7 0 0 1 4.2 6.8 4.7 4.7 0 1 1-2.9 8.3c.2 2.3 1 4.2 2.6 5.6H8.1c1.6-1.4 2.4-3.3 2.6-5.6A4.7 4.7 0 1 1 7.8 8.6 4.7 4.7 0 0 1 12 1.8z";

const SUITS = { spades: SPADE, hearts: HEART, diamonds: DIAMOND, clubs: CLUB };

/** A card printed on a ticket: rank over suit, large enough to read at a glance. */
export function printedCard({ rank, suit }) {
  const ink = suit === "hearts" || suit === "diamonds" ? "#c8203a" : "#1c1420";
  return `<svg viewBox="0 0 46 62" aria-hidden="true"><rect x="1" y="1" width="44" height="60" rx="6" fill="#fff" stroke="#d9c7a6" stroke-width="1.5"/><text x="23" y="29" text-anchor="middle" font-family="Figtree Variable,Figtree,sans-serif" font-weight="800" font-size="25" fill="${ink}">${rank}</text><path d="${SUITS[suit]}" transform="translate(12.5 34) scale(.9)" fill="${ink}"/></svg>`;
}

const tower = (x, w, h, tone) => `<rect x="${x}" y="${130 - h}" width="${w}" height="${h}" fill="${tone}"/>${Array.from({ length: Math.floor(h / 11) * Math.floor(w / 9) }, (_, i) => {
  const cols = Math.floor(w / 9);
  return (i * 7 + x) % 3 ? `<rect x="${x + 3 + (i % cols) * 9}" y="${134 - h + Math.floor(i / cols) * 11}" width="4" height="5" fill="#ffe7ad" opacity="${(i * 5 + x) % 4 ? 0.85 : 0.3}"/>` : "";
}).join("")}`;

const DRAW_TONES = { pick3: ["#0d5a5a", "#0a2f3a"], pick4: ["#7a2350", "#30102f"], pick3_high: ["#2b2433", "#0d0912"], pick4_high: ["#2b2433", "#0d0912"] };

function digitPlate(id, digits, high) {
  const [light, dark] = DRAW_TONES[id];
  const tones = high ? ["#e2ac4a", "#e2ac4a", "#e2ac4a", "#e2ac4a"] : ["#ff7a5c", "#ffd98a", "#34c3bf", "#f7669a"];
  const gap = digits.length === 3 ? 62 : 54;
  const left = 150 - (gap * (digits.length - 1)) / 2;
  return `<defs><radialGradient id="@g" cy=".2" r="1"><stop stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></radialGradient></defs><rect width="300" height="130" fill="url(#@g)"/>
    ${burst(150, 66, 220, 26, high ? "rgba(226,172,74,.16)" : "rgba(255,240,205,.1)")}
    <path d="M28 104q122 26 244 0" fill="none" stroke="${high ? "#e2ac4a" : "#ff7a5c"}" stroke-width="3" stroke-linecap="round"/>
    ${digits.map((d, i) => ball(left + gap * i, 62 + (i % 2 ? -6 : 4), digits.length === 3 ? 28 : 25, d, tones[i])).join("")}`;
}

function megaPlate(high) {
  const [a, b, c] = high === 2 ? ["#5d3a12", "#1b0f06", "#ffd98a"] : high ? ["#3a2a12", "#120a06", "#e2ac4a"] : ["#d14a62", "#4a1450", "#ffd98a"];
  return `<defs><radialGradient id="@g" cy=".6" r="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient></defs><rect width="300" height="130" fill="url(#@g)"/>
    ${burst(150, 72, 260, 32, "rgba(255,217,138,.2)")}
    ${ball(52, 80, 20, 8, "#34c3bf")}${ball(92, 60, 21, 21, "#ff7a5c")}${ball(208, 60, 21, 34, "#f7669a")}${ball(248, 80, 20, 55, "#8d6bd8")}
    ${ball(150, 66, 40, high === 2 ? "S" : "M", c)}`;
}

const PLATES = {
  scratch_gold: `<defs><linearGradient id="@s" x2="0" y2="1"><stop stop-color="#ff9a4f"/><stop offset=".55" stop-color="#ffd27a"/><stop offset="1" stop-color="#ffe9b4"/></linearGradient></defs>
    <rect width="300" height="130" fill="url(#@s)"/>${burst(150, 84, 190, 22, "rgba(255,250,225,.5)")}<circle cx="150" cy="84" r="33" fill="#fff3c4"/>${mesa}
    <path d="M0 92h300v38H0z" fill="#7c3222"/><path d="M0 114h300" stroke="#4d1c14" stroke-width="3"/><path d="${Array.from({ length: 16 }, (_, i) => `M${8 + i * 20} 109v11`).join("")}" stroke="#4d1c14" stroke-width="4"/>
    ${[[118, 66, 1.1], [138, 60, 1.35], [160, 58, 1.5], [181, 65, 1.15], [149, 70, 1.3], [170, 71, 1.2]].map((n) => nugget(...n)).join("")}
    <path d="M100 72h100l-13 34h-74z" fill="#5a4a55"/><path d="M100 72h100l-2 7H102z" fill="#8f7f8c"/><path d="M118 79l4 27M150 79v27M182 79l-4 27" stroke="#3f323b" stroke-width="3"/>
    <circle cx="127" cy="109" r="8" fill="#2c2028"/><circle cx="127" cy="109" r="3" fill="#a797a4"/><circle cx="173" cy="109" r="8" fill="#2c2028"/><circle cx="173" cy="109" r="3" fill="#a797a4"/>
    <g transform="rotate(38 226 84)"><rect x="223" y="54" width="6" height="58" rx="2" fill="#8a5326"/><path d="M200 60q26-20 52 0l-4 5q-22-13-44 0z" fill="#6f7886"/></g>${nugget(66, 111, 0.8)}${nugget(252, 116, 0.7)}`,
  scratch_wild: `<defs><radialGradient id="@g" cy=".9" r="1.1"><stop stop-color="#2fae8e"/><stop offset="1" stop-color="#0a4a49"/></radialGradient></defs><rect width="300" height="130" fill="url(#@g)"/>${burst(150, 128, 240, 28, "rgba(255,240,205,.13)")}
    ${card(82, 76, -32, CLUB, "J", "#1c1420")}${card(114, 62, -16, DIAMOND, "Q", "#c8203a")}${card(150, 57, 0, SPADE, "A", "#1c1420")}${card(186, 62, 16, HEART, "K", "#c8203a")}${card(218, 76, 32, SPADE, "10", "#1c1420")}
    <g fill="none" stroke="#ff7ab0" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M32 112c-14-8-14-26 2-28 14-2 20 12 10 20-9 7-2 14 6 10M44 40c0-9 13-9 13 0 0 16-20 22-13 44"/><path d="M57 40l7 3"/></g><path d="M268 112c14-8 14-26-2-28-14-2-20 12-10 20 9 7 2 14-6 10M256 40c0-9-13-9-13 0 0 16 20 22 13 44M243 40l-7 3" fill="none" stroke="#ff7ab0" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`,
  scratch_platinum: `<defs><linearGradient id="@s" x2="0" y2="1"><stop stop-color="#141b3d"/><stop offset=".7" stop-color="#5a548e"/><stop offset="1" stop-color="#c98aa8"/></linearGradient></defs><rect width="300" height="130" fill="url(#@s)"/>
    <path d="M70 130 22 0h44zM230 130 254 0h34z" fill="#cfe0ff" opacity=".16"/><circle cx="238" cy="30" r="15" fill="#f3f0ff"/><circle cx="232" cy="26" r="13" fill="#29295a"/>
    <g fill="#fff">${[[30, 20], [62, 34], [96, 14], [128, 28], [172, 12], [196, 34], [280, 52], [16, 56]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.2"/>`).join("")}</g>
    ${tower(8, 27, 52, "#222a55")}${tower(38, 36, 78, "#2c3566")}${tower(78, 27, 60, "#1c2349")}${tower(188, 36, 70, "#2c3566")}${tower(228, 27, 56, "#1c2349")}${tower(258, 36, 82, "#222a55")}
    <path d="M112 130V42l38-18 38 18v88z" fill="#e8ecf8"/><path d="M150 24l38 18v88h-38z" fill="#b9c3de"/><path d="${Array.from({ length: 7 }, (_, i) => `M116 ${52 + i * 11}h68`).join("")}" stroke="#5b679a" stroke-width="4"/><path d="M150 24v106" stroke="#fff" stroke-width="2"/><path d="M150 8v16" stroke="#ffd98a" stroke-width="3"/>`,
  scratch_diamond: `<defs><radialGradient id="@g"><stop stop-color="#4d5f78"/><stop offset="1" stop-color="#10161f"/></radialGradient><linearGradient id="@m" x2="1" y2="1"><stop stop-color="#e3ebf4"/><stop offset=".5" stop-color="#8996a8"/><stop offset="1" stop-color="#d1dae6"/></linearGradient></defs><rect width="300" height="130" fill="url(#@g)"/>
    <path d="M0 16 300 48M0 100 300 70M0 62 300 118" stroke="#ff5470" stroke-width="1.5" opacity=".8"/>
    <circle cx="150" cy="65" r="60" fill="url(#@m)"/><circle cx="150" cy="65" r="47" fill="#2a3442"/><circle cx="150" cy="65" r="47" fill="none" stroke="#6c7a8e" stroke-width="3"/>
    <g fill="#5a6778">${Array.from({ length: 12 }, (_, i) => `<circle cx="150" cy="11.5" r="3.4" transform="rotate(${i * 30} 150 65)"/>`).join("")}</g>
    ${burst(150, 63, 44, 18, "rgba(190,240,255,.4)")}
    <path d="M126 50h48l13 15-37 36-37-36z" fill="#9ee7ff"/><path d="m126 50 9 15 15-15zM174 50l-9 15-15-15z" fill="#e9fbff"/><path d="M135 65h30l-15 36z" fill="#d3f6ff"/><path d="m113 65 22 0 15 36z" fill="#62c8ec"/><path d="M187 65h-22l-15 36z" fill="#48acd6"/><path d="m126 50-13 15h22zM174 50l13 15h-22z" fill="#b9efff"/><path d="M135 65 150 50l15 15z" fill="#fff"/>`,
  pick3: digitPlate("pick3", [7, 0, 3], false),
  pick4: digitPlate("pick4", [2, 9, 4, 6], false),
  pick3_high: digitPlate("pick3_high", [7, 7, 3], true),
  pick4_high: digitPlate("pick4_high", [8, 1, 8, 5], true),
  mega: megaPlate(0),
  mega_high: megaPlate(1),
  mega_salon: megaPlate(2),
};

let copies = 0;

/** SVG for a ticket. Each copy gets its own gradient ids, so one leaving the page cannot blank another. */
export function ticketArt(ticketId) {
  copies += 1;
  return plate(`lot${copies}`, PLATES[ticketId]);
}

/** Foil colours of each scratch game: base, sheen, ink of the printed pattern. */
export const FOILS = {
  scratch_gold: ["#c9962f", "#f8dc8f", "#9b6a14"],
  scratch_wild: ["#8fa7a0", "#e3f0ea", "#5f7a72"],
  scratch_platinum: ["#9aa2b8", "#eef1fa", "#6d7691"],
  scratch_diamond: ["#7f9fb4", "#e2f5ff", "#4f7086"],
};
