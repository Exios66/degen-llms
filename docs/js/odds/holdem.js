/**
 * Hold'em figures. There is no house edge, only cards, so this counts how often
 * each hand turns up and plays out the all-in match-ups that come round most.
 */
import { seeded } from "../gfx/hash.js";
import { faceUpEquity, handRank } from "../holdem/equity.js";
import { HAND_CLASS_NAMES } from "../holdem/hand_eval.js";

const choose = (n, k) => {
  let ways = 1;
  for (let i = 0; i < k; i += 1) ways = (ways * (n - i)) / (i + 1);
  return ways;
};

function straightTop(mask) {
  for (let top = 12; top >= 4; top -= 1) if (((mask >> (top - 4)) & 31) === 31) return top;
  return (mask & 0b1000000001111) === 0b1000000001111 ? 3 : -1;
}

let classChances = null;

/**
 * Chance of each hand class as the best five of seven cards, counted exactly.
 * Every way of spreading seven cards over the ranks is visited once; suits are
 * counted, not listed.
 * @returns {number[]} indexed like HAND_CLASS_NAMES
 */
export function sevenCardChances() {
  if (classChances) return classChances;
  const ways = new Array(10).fill(0);
  const picked = [];

  const tally = () => {
    let mask = 0;
    let all = 1;
    const sizes = [];
    for (const [rank, n] of picked) { mask |= 1 << rank; all *= choose(4, n); sizes.push(n); }
    sizes.sort((a, b) => b - a);
    let suited = 0;
    if (picked.length >= 5) {
      // Fix one suit and choose which ranks have a card in it.
      for (let set = 0; set < 1 << picked.length; set += 1) {
        let inSuit = 0;
        let suitWays = 4;
        let suitMask = 0;
        picked.forEach(([rank, n], i) => {
          const has = (set >> i) & 1;
          inSuit += has;
          suitWays *= choose(3, n - has);
          if (has) suitMask |= 1 << rank;
        });
        if (inSuit < 5 || !suitWays) continue;
        const top = straightTop(suitMask);
        ways[top === 12 ? 9 : top >= 0 ? 8 : 5] += suitWays;
        suited += suitWays;
      }
    }
    const [a, b] = sizes;
    const kind = a === 4 ? 7 : a === 3 && b >= 2 ? 6 : straightTop(mask) >= 0 ? 4 : a === 3 ? 3 : a === 2 && b === 2 ? 2 : a === 2 ? 1 : 0;
    ways[kind] += all - suited;
  };
  const visit = (rank, left) => {
    if (left === 0) { tally(); return; }
    if (rank === 13) return;
    visit(rank + 1, left);
    for (let n = 1; n <= Math.min(4, left); n += 1) {
      picked.push([rank, n]);
      visit(rank + 1, left - n);
      picked.pop();
    }
  };
  visit(0, 7);
  const total = choose(52, 7);
  classChances = ways.map((w) => w / total);
  return classChances;
}

/** Chance that at least one of `outs` cards comes with `draws` cards to come from `unseen`. */
export const hitChance = (outs, unseen, draws) => 1 - choose(unseen - outs, draws) / choose(unseen, draws);

const RANKS = "23456789TJQKA";
const SUITS = "hsdc";
const codes = (text) => text.split(" ").map((c) => RANKS.indexOf(c[0]) * 4 + SUITS.indexOf(c[1]));

const MATCH_UPS = [
  { bet: "Bigger pair against smaller pair", hands: ["Ks Kd", "9h 9c"], note: "Kings all in against nines" },
  { bet: "Pair against two higher cards", hands: ["9s 9d", "Ah Kc"], note: "Nines all in against ace king" },
  { bet: "Ace king against ace queen", hands: ["As Kd", "Ah Qc"], note: "Same ace, better second card" },
  { bet: "Two high cards against two low", hands: ["Ks Qd", "8h 6c"], note: "King queen all in against eight six" },
];

export function report() {
  const seven = sevenCardChances();
  const made = [9, 8, 7, 6, 5, 4, 3, 2, 1].map((i) => ({ bet: HAND_CLASS_NAMES[i], pays: "", chance: seven[i], edge: null }));
  return {
    title: "Hold'em odds",
    lead: "You play the other guests, not the house, and this room takes nothing from the pot. A call is right when your chance of winning beats the share of the pot you are asked to put in.",
    rows: [
      ...MATCH_UPS.map(({ bet, hands, note }) => ({ bet, pays: "1 to 1", chance: faceUpEquity(hands.map(codes), [], 12_000)[0], edge: null, note: `${note}, share of the pot won` })),
      { bet: "Pocket pair flops a set", pays: "", chance: hitChance(2, 50, 3), edge: null, note: "Three of a kind or better using your pair" },
      { bet: "Flush draw, flop to river", pays: "", chance: hitChance(9, 47, 2), edge: null, note: "Nine cards help, two chances" },
      { bet: "Open straight draw, flop to river", pays: "", chance: hitChance(8, 47, 2), edge: null, note: "Eight cards help, two chances" },
      { bet: "Inside straight draw, flop to river", pays: "", chance: hitChance(4, 47, 2), edge: null, note: "Four cards help, two chances" },
      ...made.map((row) => ({ ...row, bet: `${row.bet} by the river`, note: "Best five of seven, if you never fold" })),
    ],
    method: "Hand chances are counted over all 133,784,560 seven-card hands. Match-ups deal thousands of boards.",
  };
}

let coinFlip = null;

/** Two unknown hands all in before the flop: a fair bet, now and then a tie. */
function randomAllIn() {
  if (coinFlip) return coinFlip;
  const random = seeded("two random hands");
  const deals = 8000;
  let ties = 0;
  for (let i = 0; i < deals; i += 1) {
    const cards = new Set();
    while (cards.size < 9) cards.add(Math.floor(random() * 52));
    const [a, b, c, d, ...board] = cards;
    if (handRank([a, b, ...board]) === handRank([c, d, ...board])) ties += 1;
  }
  coinFlip = { tie: ties / deals };
  return coinFlip;
}

export function sampler() {
  const { tie } = randomAllIn();
  return {
    bet: "All in before the flop, even money", edge: 0, sd: Math.sqrt(1 - tie),
    draw: (random) => {
      const roll = random();
      if (roll < tie) return 0;
      return roll < tie + (1 - tie) / 2 ? 1 : -1;
    },
  };
}
