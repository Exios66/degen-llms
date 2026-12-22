/**
 * Chances of winning from public information. Cards are numbers here (rank 0-12,
 * two to ace, times four plus suit) so thousands of deals take milliseconds.
 * Mirrored in poker/equity.py.
 */
import { seeded } from "../gfx/hash.js";
import { secureRandomInt } from "../secure-random.js";

const RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
const SUITS = ["hearts", "spades", "diamonds", "clubs"];
const WHEEL = 0b1000000001111;

export const cardCode = (card) => RANKS.indexOf(card.rank) * 4 + SUITS.indexOf(card.suit);

function straightTop(mask) {
  for (let top = 12; top >= 4; top -= 1) {
    if (((mask >> (top - 4)) & 31) === 31) return top;
  }
  return (mask & WHEEL) === WHEEL ? 3 : -1;
}

/** The highest `count` ranks in a mask, packed four bits each. */
function topRanks(mask, count) {
  let packed = 0;
  for (let rank = 12, left = count; left > 0; rank -= 1) {
    if (rank < 0) { packed <<= 4 * left; break; }
    if (mask & (1 << rank)) { packed = (packed << 4) | rank; left -= 1; }
  }
  return packed;
}

const counts = new Uint8Array(13);
const suitMasks = new Uint16Array(4);
const suitCounts = new Uint8Array(4);

/**
 * Strength of the best five cards among up to seven. Bigger is better and equal
 * means a tie. The class sits above bit 20, in the order of HAND_CLASS_NAMES
 * except that a royal flush is the highest straight flush.
 */
export function handRank(codes) {
  counts.fill(0); suitMasks.fill(0); suitCounts.fill(0);
  let mask = 0;
  for (const code of codes) {
    const rank = code >> 2;
    counts[rank] += 1;
    mask |= 1 << rank;
    suitMasks[code & 3] |= 1 << rank;
    suitCounts[code & 3] += 1;
  }
  const flush = suitCounts.findIndex((n) => n >= 5);
  if (flush >= 0) {
    const top = straightTop(suitMasks[flush]);
    if (top >= 0) return (8 << 20) | top;
  }
  let quads = -1, trips = -1, pairs = 0, pairCount = 0;
  for (let rank = 12; rank >= 0; rank -= 1) {
    const n = counts[rank];
    if (n === 4 && quads < 0) quads = rank;
    else if (n === 3 && trips < 0) trips = rank;
    else if (n >= 2) { pairs |= 1 << rank; pairCount += 1; }
  }
  if (quads >= 0) return (7 << 20) | (quads << 4) | topRanks(mask & ~(1 << quads), 1);
  if (trips >= 0 && pairCount) return (6 << 20) | (trips << 4) | topRanks(pairs, 1);
  if (flush >= 0) return (5 << 20) | topRanks(suitMasks[flush], 5);
  const straight = straightTop(mask);
  if (straight >= 0) return (4 << 20) | straight;
  if (trips >= 0) return (3 << 20) | (trips << 8) | topRanks(mask & ~(1 << trips), 2);
  if (pairCount >= 2) {
    const two = topRanks(pairs, 2);
    return (2 << 20) | (two << 4) | topRanks(mask & ~(1 << (two >> 4)) & ~(1 << (two & 15)), 1);
  }
  if (pairCount) return (1 << 20) | (topRanks(pairs, 1) << 12) | topRanks(mask & ~pairs, 3);
  return topRanks(mask, 5);
}

/** Chen's starting-hand points, doubled to stay whole, with small pairs raised to what they win. */
function chenPoints(high, low, suited) {
  const points = [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 20][high];
  if (high === low) return Math.max(14, points * 2);
  const gap = high - low - 1;
  const closed = [0, -2, -4, -8][gap] ?? -10;
  return points + (suited ? 4 : 0) + closed + (gap <= 1 && high < 10 ? 2 : 0);
}

/** Every two-card hand, best first, and the share of all of them that beats each kind. */
const { RANKED, PERCENTILE } = (() => {
  const kinds = [];
  for (let high = 0; high < 13; high += 1) {
    for (let low = 0; low <= high; low += 1) {
      for (const suited of high === low ? [false] : [true, false]) {
        const deals = [];
        for (let a = 0; a < 4; a += 1) {
          for (let b = high === low ? a + 1 : 0; b < 4; b += 1) {
            if (high === low || (a === b) === suited) deals.push([high * 4 + a, low * 4 + b]);
          }
        }
        kinds.push({ key: high * 26 + low * 2 + suited, deals, order: chenPoints(high, low, suited) * 1000 + high * 20 + low });
      }
    }
  }
  kinds.sort((a, b) => b.order - a.order);
  const percentile = new Float64Array(13 * 26);
  const ranked = [];
  for (const { key, deals } of kinds) {
    percentile[key] = ranked.length / 1326;
    ranked.push(...deals);
  }
  return { RANKED: ranked, PERCENTILE: percentile };
})();

export function startingPercentile(a, b) {
  const [ra, rb] = [a >> 2, b >> 2];
  const suited = ra !== rb && (a & 3) === (b & 3);
  return PERCENTILE[Math.max(ra, rb) * 26 + Math.min(ra, rb) * 2 + (suited ? 1 : 0)];
}

/** Share of a big bettor's hands assumed to be nothing special. */
const BLUFF_SHARE = 0.25;

/**
 * The share of the pot a hand wins on average, from its own cards, the board and
 * how each opponent has bet.
 * @param {number[]} hole two card codes
 * @param {number[]} board zero to five card codes
 * @param {{ width: number, heat: number }[]} rivals `width` is the share of starting hands they
 *   would have played this way; `heat` counts their bets since the flop
 */
export function estimateEquity(hole, board, rivals, trials = 300, random = seeded(secureRandomInt(1, 0x7fffffff))) {
  const gone = new Uint8Array(52);
  const drawHand = (width) => {
    const plausible = Math.max(6, Math.round(width * RANKED.length));
    for (let tries = 0; ; tries += 1) {
      const pair = RANKED[Math.floor(random() * (tries < 40 ? plausible : RANKED.length))];
      if (!gone[pair[0]] && !gone[pair[1]]) return pair;
    }
  };
  /** The best of a few plausible hands: the harder they have bet, the more tries they get. */
  const drawRival = ({ width, heat }) => {
    let best = drawHand(width);
    if (!board.length || !heat || random() < BLUFF_SHARE) return best;
    let strength = handRank([...best, ...board]);
    for (let i = 0; i < heat; i += 1) {
      const next = drawHand(width);
      const rank = handRank([...next, ...board]);
      if (rank > strength) { best = next; strength = rank; }
    }
    return best;
  };

  let won = 0;
  for (let t = 0; t < trials; t += 1) {
    gone.fill(0);
    for (const code of hole) gone[code] = 1;
    for (const code of board) gone[code] = 1;
    const hands = [];
    for (const rival of rivals) {
      const hand = drawRival(rival);
      gone[hand[0]] = gone[hand[1]] = 1;
      hands.push(hand);
    }
    const full = [...board];
    while (full.length < 5) {
      const code = Math.floor(random() * 52);
      if (gone[code]) continue;
      gone[code] = 1;
      full.push(code);
    }
    const mine = handRank([...hole, ...full]);
    let ties = 1;
    for (const hand of hands) {
      const theirs = handRank([...hand, ...full]);
      if (theirs > mine) { ties = 0; break; }
      if (theirs === mine) ties += 1;
    }
    if (ties) won += 1 / ties;
  }
  return won / trials;
}

/**
 * Each live hand's share of the pot when every card is face up. Counts every
 * possible turn and river once the flop is out, and samples `trials` boards before that.
 */
export function faceUpEquity(hands, board, trials = 1500) {
  const random = seeded(hands.flat().join());
  const known = new Set([...hands.flat(), ...board]);
  const deck = [];
  for (let code = 0; code < 52; code += 1) if (!known.has(code)) deck.push(code);
  const shares = hands.map(() => 0);
  let boards = 0;
  const score = (full) => {
    const ranks = hands.map((hand) => handRank([...hand, ...full]));
    const best = Math.max(...ranks);
    const winners = ranks.filter((r) => r === best).length;
    ranks.forEach((r, i) => { if (r === best) shares[i] += 1 / winners; });
    boards += 1;
  };
  const missing = 5 - board.length;
  if (missing === 0) score(board);
  else if (missing === 1) for (const a of deck) score([...board, a]);
  else if (missing === 2) deck.forEach((a, i) => { for (let j = i + 1; j < deck.length; j += 1) score([...board, a, deck[j]]); });
  else {
    for (let t = 0; t < trials; t += 1) {
      for (let i = 0; i < missing; i += 1) {
        const j = i + Math.floor(random() * (deck.length - i));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      score([...board, ...deck.slice(0, missing)]);
    }
  }
  return shares.map((s) => s / boards);
}
