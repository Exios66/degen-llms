/**
 * The resort's deck, drawn as SVG so a card is crisp at any size. Ranks are
 * large for reading across a table; the courts are the bay's own characters.
 */
const SUIT_PATHS = {
  hearts: "M12 21C5 15.5 2 12 2 7.8 2 4.6 4.4 2.5 7.2 2.5c2 0 3.8 1.1 4.8 3 1-1.9 2.8-3 4.8-3C19.6 2.5 22 4.6 22 7.8 22 12 19 15.5 12 21z",
  diamonds: "M12 1.5 20.5 12 12 22.5 3.5 12z",
  spades: "M12 1.5C15 6.5 21.5 9.5 21.5 14.5c0 2.9-2.1 4.7-4.6 4.7-1.5 0-2.8-.6-3.7-1.7.2 2.2 1 3.8 2.6 5H8.2c1.6-1.2 2.4-2.8 2.6-5-.9 1.1-2.2 1.7-3.7 1.7-2.5 0-4.6-1.8-4.6-4.7C2.5 9.5 9 6.5 12 1.5z",
  clubs: "M12 1.8a4.7 4.7 0 0 1 4.2 6.8 4.7 4.7 0 1 1-2.9 8.3c.2 2.3 1 4.2 2.6 5.6H8.1c1.6-1.4 2.4-3.3 2.6-5.6A4.7 4.7 0 1 1 7.8 8.6 4.7 4.7 0 0 1 12 1.8z",
};
const INK = { hearts: "#c8203a", diamonds: "#c8203a", spades: "#1c1420", clubs: "#1c1420" };

const L = 30, M = 50, R = 70;
const PIPS = {
  2: [[M, 30], [M, 110]], 3: [[M, 30], [M, 70], [M, 110]], 4: [[L, 30], [R, 30], [L, 110], [R, 110]],
  5: [[L, 30], [R, 30], [M, 70], [L, 110], [R, 110]], 6: [[L, 30], [R, 30], [L, 70], [R, 70], [L, 110], [R, 110]],
  7: [[L, 30], [R, 30], [M, 50], [L, 70], [R, 70], [L, 110], [R, 110]],
  8: [[L, 30], [R, 30], [M, 50], [L, 70], [R, 70], [M, 90], [L, 110], [R, 110]],
  9: [[L, 28], [R, 28], [L, 56], [R, 56], [M, 70], [L, 84], [R, 84], [L, 112], [R, 112]],
  10: [[L, 28], [R, 28], [M, 42], [L, 56], [R, 56], [L, 84], [R, 84], [M, 98], [L, 112], [R, 112]],
};

const suitAt = (suit, x, y, size, flip = false) =>
  `<g transform="translate(${x} ${y})${flip ? " rotate(180)" : ""} scale(${size / 24}) translate(-12 -12)"><path d="${SUIT_PATHS[suit]}"/></g>`;

function courtHalf(rank, suit) {
  const red = suit === "hearts" || suit === "diamonds";
  const coat = { hearts: "#c8203a", diamonds: "#d9682a", spades: "#2b3a78", clubs: "#1c6a5a" }[suit];
  const trim = "#e2ac4a";
  const hair = rank === "Q" ? (red ? "#a5482a" : "#2a1a20") : rank === "K" ? (red ? "#8a6a4a" : "#e8ddd0") : (red ? "#c98b3c" : "#3a2620");
  const hat = {
    // King: the resort's tower as a crown. Queen: a sun. Jack: a bellman's cap.
    K: `<path d="M36 30V17l5 5 4-9 5 7 5-7 4 9 5-5v13z" fill="${trim}" stroke="#7a4a14"/><circle cx="50" cy="16" r="2" fill="${coat}"/>`,
    Q: `<g stroke="${trim}" stroke-width="2.4" stroke-linecap="round">${[-64, -40, -16, 16, 40, 64].map((a) => `<path d="M50 34 50 15" transform="rotate(${a} 50 34)"/>`).join("")}</g><path d="M37 32a13 13 0 0 1 26 0z" fill="${trim}" stroke="#7a4a14"/>`,
    J: `<path d="M38 30v-9q12-5 24 0v9z" fill="${coat}" stroke="#3a1a20"/><path d="M38 27q12-4 24 0v4H38z" fill="${trim}"/>`,
  }[rank];
  const face = {
    K: `<path d="M40 42q1 17 10 17t10-17l-3 3q-7-3-14 0z" fill="${hair}"/>`,
    Q: "",
    J: `<path d="M46.5 47.5q3.5-1.8 7 0" stroke="${hair}" stroke-width="1.6" fill="none"/>`,
  }[rank];
  const long = rank === "Q" ? `<path d="M36 34q-5 15 1 27h26q6-12 1-27z" fill="${hair}"/>` : `<path d="M38 30h24v13H38z" fill="${hair}"/>`;
  return `<g stroke-width=".8" stroke="none">
    ${long}
    <path d="M19 70q2-14 21-17l10 5 10-5q19 3 21 17z" fill="${coat}" stroke="#241018"/>
    <path d="M43 52h14l-1 8-6 5-6-5z" fill="#eebc93"/>
    <path d="m40 54 10 16 10-16 5 2-9 14H44l-9-14z" fill="#fff4dc"/>
    <path d="M24 70q1-9 8-12M76 70q-1-9-8-12M28.5 70q1-6 5-9M71.5 70q-1-6-5-9" fill="none" stroke="${trim}" stroke-width="1.7"/>
    <path d="M40 34q0 21 10 21t10-21q-10-6-20 0z" fill="#f6cba4"/>
    <circle cx="45.8" cy="41" r="1.25" fill="#2a1620"/><circle cx="54.2" cy="41" r="1.25" fill="#2a1620"/>
    <path d="M43.5 38.3q2.2-1.3 4.3-.2M52.2 38.1q2.2-1.1 4.3.2" stroke="${hair}" stroke-width="1.1" fill="none"/>
    <path d="M50 41.5v4" stroke="#d59a74" stroke-width="1.1"/>
    ${face}
    <path d="M47 49.8q3 ${rank === "Q" ? 2.6 : 1.6} 6 0" stroke="#b0304a" stroke-width="${rank === "Q" ? 1.9 : 1.2}" fill="none" stroke-linecap="round"/>
    ${hat}
  </g>`;
}

function faceArt(rank, suit) {
  if (rank === "A") {
    return `${suit === "spades" ? '<circle cx="50" cy="70" r="33" fill="none" stroke="#e2ac4a" stroke-width="1.2"/><circle cx="50" cy="70" r="36" fill="none" stroke="#e2ac4a" stroke-width=".5" stroke-dasharray="1 3"/>' : ""}${suitAt(suit, 50, 70, suit === "spades" ? 46 : 40)}`;
  }
  if (PIPS[rank]) return PIPS[rank].map(([x, y]) => suitAt(suit, x, y, 19, y > 70)).join("");
  const half = courtHalf(rank, suit);
  return `<rect x="18" y="12" width="64" height="116" rx="4" fill="#fdf0d6" stroke="#e2ac4a"/>
    <clipPath id="half"><rect x="18" y="12" width="64" height="58"/></clipPath>
    <g clip-path="url(#half)">${half}</g><g transform="rotate(180 50 70)"><g clip-path="url(#half)">${half}</g></g>
    <path d="M18 70h64" stroke="#e2ac4a" stroke-width="1.4"/>${suitAt(suit, 26.5, 21, 11)}${suitAt(suit, 73.5, 119, 11, true)}`;
}

function wrap(inner) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140">${inner}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const cache = new Map();

/** Data URL of a card's face. `card` needs only `rank` and `suit`. */
export function cardFaceUrl({ rank, suit }) {
  const key = `${rank}${suit}`;
  if (!cache.has(key)) {
    const corner = `<text x="10.5" y="20" text-anchor="middle" font-family="Figtree,Segoe UI,Arial,sans-serif" font-weight="800" font-size="${rank === "10" ? 16 : 20}" letter-spacing="${rank === "10" ? -1.6 : 0}">${rank}</text>${suitAt(suit, 10.5, 30, 12)}`;
    cache.set(key, wrap(`<rect width="100" height="140" rx="9" fill="#fffaf0"/><rect x=".7" y=".7" width="98.6" height="138.6" rx="8.4" fill="none" stroke="#d9c7a6" stroke-width="1.4"/><g fill="${INK[suit]}">${faceArt(rank, suit)}${corner}<g transform="rotate(180 50 70)">${corner}</g></g>`));
  }
  return cache.get(key);
}

let back = null;

/** Data URL of the back: brass sunbursts over a wine lattice. */
export function cardBackUrl() {
  if (!back) {
    const rays = Array.from({ length: 24 }, (_, i) => `<path d="M50 70 50 ${i % 2 ? 47 : 42}" transform="rotate(${i * 15} 50 70)"/>`).join("");
    back = wrap(`<defs><pattern id="p" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="#7a1b3a"/><path d="M0 0h10v10" fill="none" stroke="#c46a45" stroke-width="1"/><circle cx="5" cy="5" r="1.3" fill="#e2ac4a"/></pattern></defs>
      <rect width="100" height="140" rx="9" fill="#fffaf0"/><rect x="5" y="5" width="90" height="130" rx="6" fill="url(#p)"/><rect x="5" y="5" width="90" height="130" rx="6" fill="none" stroke="#e2ac4a" stroke-width="1.6"/>
      <circle cx="50" cy="70" r="31" fill="#4d1028" stroke="#e2ac4a" stroke-width="1.6"/><g stroke="#ffd98a" stroke-width="1.7" stroke-linecap="round">${rays}</g><circle cx="50" cy="70" r="17" fill="#e2ac4a"/><path d="M39 74q5.5-6 11 0t11 0M41 80q4.5-5 9 0t9 0" fill="none" stroke="#7a1b3a" stroke-width="2.2" stroke-linecap="round"/>`);
  }
  return back;
}

const RED = new Set(["hearts", "diamonds"]);
const SUIT_NAMES = { hearts: "hearts", diamonds: "diamonds", spades: "spades", clubs: "clubs" };
const RANK_NAMES = { A: "Ace", K: "King", Q: "Queen", J: "Jack" };

/** "Ace of spades" */
export function cardName(card) {
  return `${RANK_NAMES[card.rank] ?? card.rank} of ${SUIT_NAMES[card.suit]}`;
}

/**
 * One card. `deal` slides it in from the shoe, `flip` turns it over.
 * @param {{ rank: string, suit: string } | null} card
 * @param {{ hidden?: boolean, empty?: boolean, deal?: boolean, flip?: boolean, delayMs?: number }} [opts]
 */
export function createPlayingCardEl(card, { hidden = false, empty = false, deal = true, flip = false, delayMs = 0 } = {}) {
  const node = document.createElement("div");
  const faceDown = !empty && (hidden || !card);
  node.className = [
    "playing-card",
    empty ? "playing-card--empty" : faceDown ? "playing-card--back" : "playing-card--face",
    deal && !empty ? "playing-card--deal" : "",
    flip ? "playing-card--flip" : "",
  ].filter(Boolean).join(" ");
  if (delayMs) node.style?.setProperty("--deal-delay", `${delayMs}ms`);
  if (empty) {
    node.setAttribute("aria-hidden", "true");
    return node;
  }
  node.setAttribute("role", "img");
  node.setAttribute("aria-label", faceDown ? "Face-down card" : cardName(card));
  if (!faceDown) node.dataset && (node.dataset.color = RED.has(card.suit) ? "red" : "black");
  const inner = document.createElement("div");
  inner.className = "playing-card__inner";
  for (const [side, url] of [["face", faceDown ? null : cardFaceUrl(card)], ["back", cardBackUrl()]]) {
    if (!url) continue;
    const img = document.createElement("img");
    img.className = `playing-card__${side}`;
    img.alt = "";
    img.draggable = false;
    img.src = url;
    inner.appendChild(img);
  }
  node.appendChild(inner);
  return node;
}

/** @type {Map<string, string[]>} what each named row last showed */
const lastRows = new Map();

/** Forget a row, so its next cards are dealt afresh. */
export function resetCardRow(rowId) {
  lastRows.delete(rowId);
}

/**
 * A row of cards. Cards that are new since this row was last built are dealt in;
 * a card that was face down turns over.
 * @param {Array<object | null>} cards
 * @param {{ hiddenMask?: (i: number, card: object | null) => boolean, slots?: number | null, rowId?: string, animate?: boolean }} [opts]
 */
export function createCardSpriteRow(cards, { hiddenMask = null, slots = null, rowId = "default", animate = true } = {}) {
  const row = document.createElement("div");
  row.className = "card-row";
  const before = lastRows.get(rowId) ?? [];
  const now = [];
  let dealt = 0;
  for (let i = 0; i < (slots ?? cards.length); i++) {
    const card = cards[i] ?? null;
    const empty = !card && slots != null;
    const hidden = !empty && (hiddenMask ? hiddenMask(i, card) : !card);
    const key = empty ? "empty" : hidden ? "back" : `${card.rank}${card.suit}`;
    now.push(key);
    const changed = animate && !empty && key !== before[i];
    const flip = changed && before[i] === "back";
    row.appendChild(createPlayingCardEl(card, {
      hidden, empty, flip, deal: changed && !flip, delayMs: changed ? dealt++ * 110 : 0,
    }));
  }
  lastRows.set(rowId, now);
  return row;
}
