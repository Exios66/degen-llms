/** Hold'em: check the hand evaluator, the counted chances, the equity estimate and that the bots can play. */
import { Shoe } from "../../docs/js/blackjack/cards.js";
import { seeded } from "../../docs/js/gfx/hash.js";
import { cardCode, estimateEquity, faceUpEquity, handRank, startingPercentile } from "../../docs/js/holdem/equity.js";
import { HoldemTable } from "../../docs/js/holdem/game.js";
import { bestHandFromCards, compareScores } from "../../docs/js/holdem/hand_eval.js";
import { sevenCardChances } from "../../docs/js/odds/holdem.js";

const SUITS = "hsdc";
const codes = (text) => text.split(" ").map((c) => "23456789TJQKA".indexOf(c[0]) * 4 + SUITS.indexOf(c[1]));
const near = (a, b, within) => Math.abs(a - b) <= within;

/** Average result for the player in big blinds a hand, starting each hand 100 blinds deep. */
function playAgainstBots(hands, act) {
  let table;
  let net = 0;
  let squares = 0;
  let honest = true;
  for (let i = 0; i < hands; i += 1) {
    if (i % 40 === 0) table = HoldemTable.quickTable(1000, 4, [5, 10]);
    table.human.stack = 1000;
    table.startHand();
    const chips = () => table.players.reduce((sum, p) => sum + p.stack, table.pot);
    const before = chips();
    while (!table.handOver) {
      const player = table.players[table.actionIndex];
      if (player.isHuman) table.applyAction(player, ...act(table, player, table.legalActions(player)));
      else table.actOnce();
    }
    table.takeEvents();
    const result = (table.human.stack - 1000) / 10;
    if (chips() !== before || table.lastResult.net[0] !== result * 10) honest = false;
    net += result;
    squares += result ** 2;
  }
  return { mean: net / hands, error: Math.sqrt(squares / hands) / Math.sqrt(hands), honest };
}

export default async function checkHoldem(check) {
  // Published counts out of 133,784,560.
  const counts = [23294460, 58627800, 31433400, 6461620, 6180020, 4047644, 3473184, 224848, 37260, 4324];
  const seven = sevenCardChances();
  check(counts.every((n, i) => near(seven[i] * 133784560, n, 0.01)), "holdem: seven-card hands are counted exactly");

  const shoe = new Shoe(1);
  let agree = true;
  for (let i = 0; i < 4000; i += 1) {
    shoe.reshuffle();
    const board = Array.from({ length: 5 }, () => shoe.deal());
    const [a, b] = [0, 1].map(() => [...board, shoe.deal(), shoe.deal()]);
    const slow = compareScores(bestHandFromCards(a).score, bestHandFromCards(b).score);
    if (Math.sign(handRank(a.map(cardCode)) - handRank(b.map(cardCode))) !== slow) agree = false;
  }
  check(agree, "holdem: the fast evaluator ranks hands like the full one");

  check(near(faceUpEquity([codes("Ah Kh"), codes("Qs Qd")], codes("2h 7h 9c"))[0], 536 / 990, 1e-9), "holdem: flush draw with overcards against queens is counted out exactly");
  const random = seeded("equity check");
  const anyone = { width: 1, heat: 0 };
  check(near(estimateEquity(codes("Ah As"), [], [anyone], 20_000, random), 0.852, 0.012), "holdem: aces win about 85% against a random hand");
  check(near(estimateEquity(codes("7h 2s"), [], [anyone], 20_000, random), 0.346, 0.014), "holdem: seven deuce wins about 35%");
  const nines = codes("9h 9s");
  check(estimateEquity(nines, [], [{ width: 0.05, heat: 0 }], 4000, random) < estimateEquity(nines, [], [anyone], 4000, random) - 0.15, "holdem: a tight raiser is given credit");

  const caller = playAgainstBots(300, (t, p, legal) => [legal.has("check") ? "check" : "call"]);
  check(caller.honest, "holdem: no chips appear or vanish");
  check(caller.mean < 0, `holdem: calling everything loses to the table (${caller.mean.toFixed(1)} blinds a hand)`);
  const shover = playAgainstBots(300, (t, p, legal) => {
    const good = startingPercentile(...p.hole.map(cardCode)) < 0.09;
    if (legal.has("check") && !good) return ["check"];
    if (!good) return ["fold"];
    return legal.has("raise") ? ["raise", t.maxRaiseTo(p)] : ["call"];
  });
  check(shover.mean < 0.5 + 2 * shover.error, `holdem: moving all in with good hands is no free money (${shover.mean.toFixed(2)} blinds a hand)`);
}
