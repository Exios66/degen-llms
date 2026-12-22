/**
 * Odds reports for the three horse events. Every figure is an exact chance times
 * the price the window would really quote, averaged over a stack of fresh cards.
 */
import { BET_LABELS, BET_RULES, payoffText, PICKS, TAKEOUT } from "./racing-tote.js";

/** Every ticket a field offers for one kind of bet, as saddlecloth numbers. */
export function* tickets(betType, count) {
  const numbers = Array.from({ length: count }, (_, i) => i + 1);
  for (const a of numbers) {
    if (PICKS[betType] === 1) { yield [a]; continue; }
    for (const b of numbers) {
      if (b === a || (betType === "quinella" && b < a)) continue;
      if (PICKS[betType] === 2) { yield [a, b]; continue; }
      for (const c of numbers) if (c !== a && c !== b) yield [a, b, c];
    }
  }
}

const figures = (market, betType, picks) => {
  const chance = market.chance(betType, picks);
  const pays = market.price(betType, picks) / 200;
  return { chance, pays, back: chance * pays, square: chance * pays ** 2 };
};

/** Average over every ticket of this kind on every card. */
export function averageBet(markets, betType) {
  let n = 0; let chance = 0; let back = 0; let square = 0; let low = Infinity; let high = 0;
  for (const { market, count } of markets) {
    for (const picks of tickets(betType, count)) {
      const f = figures(market, betType, picks);
      n += 1; chance += f.chance; back += f.back; square += f.square;
      low = Math.min(low, f.pays); high = Math.max(high, f.pays);
    }
  }
  return { chance: chance / n, edge: 1 - back / n, sd: Math.sqrt(square / n - (back / n) ** 2), low: low * 200, high: high * 200 };
}

const capital = (text) => text[0].toUpperCase() + text.slice(1);
const percent = (share) => `${Math.round(share * 100)}%`;

export function eventReport({ title, lead, markets, bets, card = null, market = null, nameOf }) {
  const rows = bets.map((betType) => {
    const { chance, edge, sd, low, high } = averageBet(markets, betType);
    return { bet: BET_LABELS[betType], pays: `${payoffText(low)} to ${payoffText(high)}`, chance, edge, sd, note: capital(BET_RULES[betType]) };
  });
  const today = card ? card.entries.map((entry) => {
    const { chance, pays, back, square } = figures(market, "win", [entry.number]);
    return { bet: `${entry.number} ${nameOf(entry)} to win`, pays: payoffText(pays * 200), chance, edge: 1 - back, sd: Math.sqrt(square - back ** 2), note: "On this card" };
  }) : [];
  const takes = [...new Set(bets.map((b) => percent(TAKEOUT[b])))].sort();
  return {
    title, lead, rows: [...rows, ...today],
    method: `Prices are what $2 returns. The house takes ${takes.join(", ").replace(/, ([^,]*)$/, " or $1")} of each pool and rounds down to the dime; runners the crowd has overlooked cost a little less, and favourites that are over-bet a little more. Chances are exact, averaged over every ticket on ${markets.length} fresh cards.`,
  };
}

/** The favourite to win, on a card drawn from the same stack. */
export function favouriteSampler(markets, bet) {
  const plays = markets.map(({ market, count }) => [...tickets("win", count)].map((picks) => figures(market, "win", picks)).reduce((a, b) => (b.chance > a.chance ? b : a)));
  const mean = (key) => plays.reduce((sum, f) => sum + f[key], 0) / plays.length;
  return {
    bet, edge: 1 - mean("back"), sd: Math.sqrt(mean("square") - mean("back") ** 2),
    draw: (random) => {
      const { chance, pays } = plays[Math.floor(random() * plays.length)];
      return (random() < chance ? pays : 0) - 1;
    },
  };
}

export const stack = (size, generate, marketOf) => Array.from({ length: size }, () => {
  const card = generate();
  return { card, market: marketOf(card), count: card.entries.length };
});
