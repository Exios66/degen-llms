/**
 * Blackjack figures, worked out from the table's own rules and strategy chart.
 *
 * For every pair of starting cards and every dealer upcard the dealer's final
 * total is found exactly, card by card without replacement, from a full shoe less
 * those three cards. The player's draws use that same shoe at fixed proportions,
 * the one approximation here.
 */
import { Ranks, Suits } from "../blackjack/cards.js";
import { Action } from "../blackjack/rules.js";
import { basicStrategyAction } from "../blackjack/strategy.js";
import { SIDE_BETS } from "../blackjack/side_bets.js";

const FINALS = 6; // the dealer ends on 17, 18, 19, 20, 21 or bust
const HANDS_MAX = 4;
/** One settled hand: chance of each net result from -2 to +2 for each dealer final. */
const NETS = 5;
const at = (net, d) => (net + 2) * FINALS + d;

const RANK_OF = { 1: Ranks.ACE, 10: Ranks.TEN };
const cardOf = (value) => ({ rank: RANK_OF[value] ?? String(value), value: value === 1 ? 11 : value });

const freshShoe = (decks) => [0, ...Array(9).fill(4 * decks), 16 * decks];
const sizeOf = (shoe) => shoe.reduce((a, b) => a + b, 0);

/** Add a card (ace = 1) to a hand kept as [best total, holds an ace worth 11]. */
function add([total, soft], value) {
  let sum = total + value;
  let high = soft;
  if (value === 1 && sum + 10 <= 21) { sum += 10; high = true; }
  if (sum > 21 && high) { sum -= 10; high = false; }
  return [sum, high];
}

/** Dealer's final total from an upcard, given that there is no blackjack underneath. */
export function dealerFinals(shoe, up, hitsSoft17) {
  const finals = new Float64Array(FINALS);
  const natural = up === 1 ? 10 : up === 10 ? 1 : 0;
  const draw = (total, soft, left, chance, isHole) => {
    if (total > 17 || (total === 17 && !(soft && hitsSoft17))) {
      finals[total > 21 ? 5 : total - 17] += chance;
      return;
    }
    for (let value = 1; value <= 10; value += 1) {
      const count = shoe[value];
      if (!count || (isHole && value === natural)) continue;
      shoe[value] -= 1;
      const [next, high] = add([total, soft], value);
      draw(next, high, left - 1, (chance * count) / left, false);
      shoe[value] += 1;
    }
  };
  const [total, soft] = add([0, false], up);
  draw(total, soft, sizeOf(shoe), 1, true);
  const reached = finals.reduce((a, b) => a + b, 0);
  return finals.map((p) => p / reached);
}

const naturalChance = (shoe, up) => (up === 1 ? shoe[10] : up === 10 ? shoe[1] : 0) / sizeOf(shoe);

/** Chance of each next card for the player, knowing the hole card does not make a blackjack. */
function drawChances(shoe, up) {
  const size = sizeOf(shoe);
  const natural = up === 1 ? 10 : up === 10 ? 1 : 0;
  if (!natural) return shoe.map((n) => n / size);
  const others = size - shoe[natural];
  return shoe.map((n, value) => (value === natural ? n : n - n / others) / (size - 1));
}

const book = new Map();

/** The chart's play. `stage` is "first" (two dealt cards), "split" (two cards after a split) or "later". */
function bookPlay([total, soft], pair, up, stage, hitsSoft17) {
  const key = `${total}${soft}${pair}${up}${stage}${hitsSoft17}`;
  let action = book.get(key);
  if (!action) {
    const legal = new Set([Action.HIT, Action.STAND]);
    if (stage !== "later") legal.add(Action.DOUBLE);
    if (stage === "first") legal.add(Action.SURRENDER);
    if (pair) legal.add(Action.SPLIT);
    action = basicStrategyAction(total, cardOf(up), { isSoft: soft, isPair: Boolean(pair), pairRank: pair ? cardOf(pair).rank : null, legal, hitsSoft17 });
    book.set(key, action);
  }
  return action;
}

function standResult(total, stake = 1) {
  const out = new Float64Array(NETS * FINALS);
  for (let d = 0; d < FINALS; d += 1) {
    const net = total > 21 ? -1 : d === 5 ? 1 : Math.sign(total - (17 + d));
    out[at(net * stake, d)] = 1;
  }
  return out;
}

function mix(chances, resultFor) {
  const out = new Float64Array(NETS * FINALS);
  for (let value = 1; value <= 10; value += 1) {
    if (!chances[value]) continue;
    const result = resultFor(value);
    for (let i = 0; i < out.length; i += 1) out[i] += chances[value] * result[i];
  }
  return out;
}

/** Everything that can happen to hands played by the chart against one upcard. */
function chartPlayer(chances, up, hitsSoft17) {
  const later = new Map();
  const settled = (total, stake) => {
    const key = `s${Math.min(total, 22)}x${stake}`;
    if (!later.has(key)) later.set(key, standResult(total, stake));
    return later.get(key);
  };
  const playOn = (hand) => {
    if (hand[0] >= 21) return settled(hand[0], 1);
    const key = `${hand[0]}${hand[1]}`;
    if (!later.has(key)) {
      later.set(key, bookPlay(hand, 0, up, "later", hitsSoft17) === Action.HIT
        ? mix(chances, (value) => playOn(add(hand, value)))
        : settled(hand[0], 1));
    }
    return later.get(key);
  };
  /** Two cards that will not be split. */
  const twoCards = (hand, stage) => {
    const action = bookPlay(hand, 0, up, stage, hitsSoft17);
    if (action === Action.SURRENDER) return null;
    if (action === Action.DOUBLE) return mix(chances, (value) => settled(add(hand, value)[0], 2));
    return action === Action.HIT ? mix(chances, (value) => playOn(add(hand, value))) : settled(hand[0], 1);
  };
  return { twoCards, playOn, settled };
}

/** Combine independent hands for each dealer final. Sums run from -8 to +8. */
const SUMS = 17;
const sumAt = (net, d) => (net + 8) * FINALS + d;

function addHand(sums, hand) {
  const out = new Float64Array(SUMS * FINALS);
  for (let d = 0; d < FINALS; d += 1) {
    for (let net = -8; net <= 8; net += 1) {
      const p = sums[sumAt(net, d)];
      if (!p) continue;
      for (let more = -2; more <= 2; more += 1) {
        if (Math.abs(net + more) <= 8) out[sumAt(net + more, d)] += p * hand[at(more, d)];
      }
    }
  }
  return out;
}

function splitResult(pair, chances, player) {
  const start = add([0, false], pair);
  const none = new Float64Array(SUMS * FINALS);
  for (let d = 0; d < FINALS; d += 1) none[sumAt(0, d)] = 1;
  if (pair === 1) {
    const one = mix(chances, (value) => player.settled(add(start, value)[0], 1));
    return addHand(addHand(none, one), one);
  }
  const alone = mix(chances.map((p, value) => (value === pair ? 0 : p)), (value) => player.twoCards(add(start, value), "split"));
  const paired = player.twoCards(add(start, pair), "split").map((p) => p * chances[pair]);
  const play = (open, splitsLeft) => {
    if (!open) return none;
    const out = addHand(play(open - 1, splitsLeft), alone);
    const again = splitsLeft
      ? play(open + 1, splitsLeft - 1).map((p) => p * chances[pair])
      : addHand(play(open - 1, 0), paired);
    return out.map((p, i) => p + again[i]);
  };
  return play(2, HANDS_MAX - 2);
}

const studies = new Map();

/** Chance of every net result of a one-unit bet, keyed by twice the net. */
export function mainBetResults({ decks = 6, hitsSoft17 = true } = {}) {
  const key = `${decks}${hitsSoft17}`;
  if (studies.has(key)) return studies.get(key);
  const results = new Map();
  let naturals = 0;
  const tally = (net, chance) => { if (chance) results.set(net * 2, (results.get(net * 2) ?? 0) + chance); };
  const shoe = freshShoe(decks);
  const take = (value) => { const left = sizeOf(shoe); const p = shoe[value] / left; shoe[value] -= 1; return p; };

  for (let up = 1; up <= 10; up += 1) {
    const pUp = take(up);
    for (let a = 1; a <= 10; a += 1) {
      const pA = take(a);
      for (let b = a; b <= 10; b += 1) {
        const p = pUp * pA * take(b) * (a === b ? 1 : 2);
        const pNatural = naturalChance(shoe, up);
        const hand = add(add([0, false], a), b);
        if (a === 1 && b === 10) {
          tally(0, p * pNatural);
          tally(1.5, p * (1 - pNatural));
          naturals += p * (1 - pNatural);
        } else {
          tally(-1, p * pNatural);
          playHand(hand, a === b ? a : 0, up, p * (1 - pNatural));
        }
        shoe[b] += 1;
      }
      shoe[a] += 1;
    }
    shoe[up] += 1;
  }

  function playHand(hand, pair, up, chance) {
    const chances = drawChances(shoe, up);
    const player = chartPlayer(chances, up, hitsSoft17);
    const action = bookPlay(hand, pair, up, "first", hitsSoft17);
    if (action === Action.SURRENDER) { tally(-0.5, chance); return; }
    const finals = dealerFinals(shoe, up, hitsSoft17);
    const split = action === Action.SPLIT;
    const result = split ? splitResult(pair, chances, player) : player.twoCards(hand, "first");
    for (let net = split ? -8 : -2; net <= (split ? 8 : 2); net += 1) {
      for (let d = 0; d < FINALS; d += 1) tally(net, chance * finals[d] * result[split ? sumAt(net, d) : at(net, d)]);
    }
  }

  const list = [...results].map(([twice, chance]) => ({ net: twice / 2, chance })).sort((x, y) => x.net - y.net);
  const mean = list.reduce((sum, r) => sum + r.net * r.chance, 0);
  const study = {
    results: list,
    edge: -mean,
    sd: Math.sqrt(list.reduce((sum, r) => sum + r.net ** 2 * r.chance, 0) - mean ** 2),
    winChance: list.reduce((sum, r) => sum + (r.net > 0 ? r.chance : 0), 0),
    naturals,
  };
  studies.set(key, study);
  return study;
}

/**
 * What each legal action is worth, per chip of the original bet, for the cards on
 * the table. The rest of the hand is played as well as possible (splits by the chart).
 * @param {{ cards: { value: number }[], up: { value: number }, legal: Set<string>, decks: number, hitsSoft17: boolean }} spot
 * @returns {Record<string, number>}
 */
export function actionValues({ cards, up, legal, decks, hitsSoft17 }) {
  const low = (card) => (card.value === 11 ? 1 : card.value);
  const shoe = freshShoe(decks);
  for (const card of [...cards, up]) shoe[low(card)] = Math.max(0, shoe[low(card)] - 1);
  const upValue = low(up);
  const finals = dealerFinals(shoe, upValue, hitsSoft17);
  const chances = drawChances(shoe, upValue);
  const stand = ([total]) => (total > 21 ? -1 : finals.reduce((sum, p, d) => sum + p * (d === 5 ? 1 : Math.sign(total - 17 - d)), 0));
  const best = new Map();
  const drawn = (hand, worth) => chances.reduce((sum, p, value) => (p ? sum + p * worth(add(hand, value)) : sum), 0);
  const playOn = (hand) => {
    if (hand[0] >= 21) return stand(hand);
    const key = `${hand[0]}${hand[1]}`;
    if (!best.has(key)) best.set(key, Math.max(stand(hand), drawn(hand, playOn)));
    return best.get(key);
  };
  const hand = cards.reduce((h, card) => add(h, low(card)), [0, false]);
  const worth = {
    [Action.STAND]: () => stand(hand),
    [Action.HIT]: () => drawn(hand, playOn),
    [Action.DOUBLE]: () => 2 * drawn(hand, stand),
    [Action.SURRENDER]: () => -0.5,
    [Action.SPLIT]: () => {
      const sums = splitResult(low(cards[0]), chances, chartPlayer(chances, upValue, hitsSoft17));
      return sums.reduce((total, p, i) => total + p * (Math.floor(i / FINALS) - 8) * finals[i % FINALS], 0);
    },
  };
  return Object.fromEntries([...legal].map((action) => [action, worth[action]()]));
}

/** Exact chance of each paying line of a side bet from a full shoe. */
export function sideBetOdds(id, decks = 6) {
  const bet = SIDE_BETS[id];
  const deck = Object.values(Suits).flatMap((suit) => Object.values(Ranks).map((rank) => ({ rank, suit })));
  const ways = new Map();
  let total = 0;
  const visit = (from, picked, weight) => {
    if (picked.length === bet.uses) {
      total += weight;
      const kind = bet.kind(picked);
      if (kind) ways.set(kind, (ways.get(kind) ?? 0) + weight);
      return;
    }
    for (let i = from; i < deck.length; i += 1) {
      let copies = 0;
      for (let k = picked.length - 1; k >= 0 && picked[k] === deck[i]; k -= 1) copies += 1;
      // Choosing the copies in order: C(decks, copies + 1) built up one card at a time.
      visit(i, [...picked, deck[i]], (weight * (decks - copies)) / (copies + 1));
    }
  };
  visit(0, [], 1);
  const lines = bet.paytable.map((row) => ({ ...row, chance: (ways.get(row.id) ?? 0) / total }));
  const winChance = lines.reduce((sum, l) => sum + l.chance, 0);
  return { lines, winChance, edge: 1 - lines.reduce((sum, l) => sum + l.chance * (l.pays + 1), 0) };
}

/** Insurance off the top: only the dealer's ace is known. */
export function insuranceOdds(decks = 6) {
  const chance = (16 * decks) / (52 * decks - 1);
  return { chance, edge: 1 - 3 * chance };
}

const spread = (pays) => (pays.length > 1 ? `${pays.at(-1)} to 1, up to ${pays[0]} to 1` : `${pays[0]} to 1`);

export function report({ decks = 6, hitsSoft17 = true } = {}) {
  const main = mainBetResults({ decks, hitsSoft17 });
  const insurance = insuranceOdds(decks);
  const sideRow = (id) => {
    const odds = sideBetOdds(id, decks);
    return {
      bet: SIDE_BETS[id].name, pays: spread(SIDE_BETS[id].paytable.map((l) => l.pays)),
      chance: odds.winChance, edge: odds.edge, note: SIDE_BETS[id].text,
    };
  };
  return {
    title: "Blackjack odds",
    lead: `Play every hand by the book and this ${decks}-deck table keeps about ${(main.edge * 100).toFixed(2)}% of your opening bet. Guessing costs several times that.`,
    rows: [
      { bet: "Main bet", pays: "1 to 1, blackjack 3 to 2", chance: main.winChance, edge: main.edge, sd: main.sd, note: `Basic strategy, dealer ${hitsSoft17 ? "hits" : "stands on"} soft 17` },
      { bet: "Insurance", pays: "2 to 1", chance: insurance.chance, edge: insurance.edge, note: "A separate bet that the dealer has blackjack" },
      sideRow("pairs"),
      sideRow("poker"),
      { bet: "Main bet at a 6 to 5 table", pays: "1 to 1, blackjack 6 to 5", chance: main.winChance, edge: main.edge + main.naturals * 0.3, note: "Not dealt here. Common elsewhere on the Strip" },
    ],
    method: "Worked out card by card from a full shoe with this table's rules and strategy chart. Bets with an odd number of chips lose the half chip on a blackjack or a surrender.",
  };
}

export function sampler({ decks = 6, hitsSoft17 = true } = {}) {
  const { results, edge, sd } = mainBetResults({ decks, hitsSoft17 });
  return {
    bet: "Main bet, basic strategy", edge, sd,
    draw(random) {
      let roll = random();
      for (const { net, chance } of results) {
        roll -= chance;
        if (roll < 0) return net;
      }
      return results.at(-1).net;
    },
  };
}
