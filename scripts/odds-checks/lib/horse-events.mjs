/** Checks shared by racing, dressage and show jumping. */

export function checkEvent(check, { game, bets, report, races, edges, stack, averageBet, tickets, play, settle }) {
  // The chances of all the ways a pool can fall must add up to the number of tickets that cash.
  const cashing = { win: 1, place: 2, show: 3, exacta: 1, quinella: 1, trifecta: 1 };
  for (const betType of bets.filter((b) => cashing[b])) {
    const worst = Math.max(...stack.map(({ market, count }) => Math.abs([...tickets(betType, count)].reduce((sum, picks) => sum + market.chance(betType, picks), 0) - cashing[betType])));
    check(worst < 1e-6, `${game}: every ${betType} pool pays exactly ${cashing[betType]}`);
  }

  let best = 1;
  for (const { market, count } of stack) for (const betType of bets) for (const picks of tickets(betType, count)) {
    // The legal minimum payoff can lift a near-certainty a little, as it does at any track.
    best = Math.min(best, 1 - (market.chance(betType, picks) * market.price(betType, picks)) / 200);
  }
  check(best > 0, `${game}: no ticket favours the player (the kindest costs ${(best * 100).toFixed(1)}%)`);

  for (const betType of bets) {
    const row = report.rows.find((r) => r.note && r.bet.toLowerCase().startsWith(betType));
    check(Math.abs(row.edge - edges[betType]) < 0.025, `${game}: ${betType} costs ${(row.edge * 100).toFixed(1)}%`);
  }

  // Bet every runner every way on real results.
  const singles = bets.filter((b) => b !== "trifecta");
  const tally = Object.fromEntries(singles.map((b) => [b, { n: 0, sum: 0, square: 0 }]));
  for (let i = 0; i < races; i++) {
    const { card, market, count } = stack[i % stack.length];
    const result = play(card);
    for (const betType of singles) {
      const first = 1 + (i % count);
      const picks = betType === "exacta" || betType === "quinella" ? [first, 1 + ((first + (i % (count - 1))) % count)] : [first];
      if (picks[0] === picks[1]) continue;
      const back = settle({ betType, picks, amount: 100_000, per2: market.price(betType, picks) }, result).payout / 100_000;
      const want = (market.chance(betType, picks) * market.price(betType, picks)) / 200;
      const t = tally[betType];
      t.n += 1; t.sum += back - want; t.square += (back - want) ** 2;
    }
  }
  for (const [betType, { n, sum, square }] of Object.entries(tally)) {
    check(Math.abs(sum) < 4.5 * Math.sqrt(square), `${game}: ${n.toLocaleString("en-US")} settled ${betType} tickets return what they are priced to`);
  }
  check(averageBet(stack, "win").edge > 0.1, `${game}: a random win ticket costs a tote's takeout`);
}
