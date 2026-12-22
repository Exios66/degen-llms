/**
 * The two optional bets beside the main circle. Both are decided by the first
 * cards out of the shoe, before anyone acts. Mirrored in blackjack/side_bets.py.
 */
const RANK_ORDER = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const isRed = (card) => card.suit === "hearts" || card.suit === "diamonds";

function pairKind([a, b]) {
  if (a.rank !== b.rank) return null;
  if (a.suit === b.suit) return "perfect";
  return isRed(a) === isRed(b) ? "coloured" : "mixed";
}

function isStraight(cards) {
  const [a, b, c] = cards.map((card) => RANK_ORDER.indexOf(card.rank)).sort((x, y) => x - y);
  return (b === a + 1 && c === b + 1) || (a === 0 && b === 11 && c === 12);
}

function pokerKind(cards) {
  const flush = cards.every((card) => card.suit === cards[0].suit);
  const trips = cards.every((card) => card.rank === cards[0].rank);
  if (trips) return flush ? "suited_trips" : "trips";
  if (isStraight(cards)) return flush ? "straight_flush" : "straight";
  return flush ? "flush" : null;
}

/** `pays` is to one. `uses` is how many of [first card, second card, dealer's upcard] decide it. */
export const SIDE_BETS = {
  pairs: {
    id: "pairs", name: "Perfect Pairs", uses: 2, kind: pairKind,
    text: "Your first two cards make a pair.",
    paytable: [
      { id: "perfect", name: "Perfect pair", pays: 25 },
      { id: "coloured", name: "Coloured pair", pays: 12 },
      { id: "mixed", name: "Mixed pair", pays: 6 },
    ],
  },
  poker: {
    id: "poker", name: "21+3", uses: 3, kind: pokerKind,
    text: "Your first two cards and the dealer's upcard make a three-card poker hand.",
    paytable: [
      { id: "suited_trips", name: "Suited trips", pays: 100 },
      { id: "straight_flush", name: "Straight flush", pays: 40 },
      { id: "trips", name: "Three of a kind", pays: 30 },
      { id: "straight", name: "Straight", pays: 10 },
      { id: "flush", name: "Flush", pays: 5 },
    ],
  },
};

/** The paytable row a side bet lands on, or null when it loses. */
export function sideBetHit(id, cards) {
  const bet = SIDE_BETS[id];
  const kind = bet.kind(cards.slice(0, bet.uses));
  return bet.paytable.find((row) => row.id === kind) ?? null;
}
