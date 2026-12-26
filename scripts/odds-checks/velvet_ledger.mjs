/** The Velvet Ledger: a player who never makes a mistake should still leave a little behind. */
import { PlayerSession } from "../../docs/js/core.js";
import {
  BOTTLE_CORKS, BOTTLE_PART_PAY, BOTTLE_ROUNDS, CASCADE_BAND, CASCADE_MOODS, answerBottleMemory, bottleRound, playFeltFlip, playTipCascade, startBottleMemory,
} from "../../docs/js/gentlemans-club.js";
import { FLIP_CHANCE, ante, bottleReturn, cascadeReturn, flipReturn, report } from "../../docs/js/odds/velvet_ledger.js";

const ROUNDS = 30_000;

function measure(cost, play) {
  const session = new PlayerSession({ chips: 1e9 });
  let paid = 0;
  let squares = 0;
  let honest = true;
  for (let i = 0; i < ROUNDS; i += 1) {
    const before = session.wallet.balance;
    const { payout } = play(session);
    if (session.wallet.balance !== before - cost + payout) honest = false;
    paid += payout;
    squares += payout ** 2;
    session.wallet.transactions.length = 0;
  }
  const mean = paid / ROUNDS;
  return { share: mean / cost, error: Math.sqrt((squares / ROUNDS - mean ** 2) / ROUNDS) / cost, honest };
}

export default async function checkVelvetLedger(check) {
  for (const list of [CASCADE_MOODS, BOTTLE_CORKS]) check(Math.abs(list.reduce((sum, entry) => sum + entry.chance, 0) - 1) < 1e-9, "club: chances in a prize list add up to one");

  const games = [
    ["a perfect pour every time", ante("tip_cascade"), cascadeReturn("perfect"), (s) => playTipCascade(s, CASCADE_BAND.centre)],
    ["a close pour every time", ante("tip_cascade"), cascadeReturn("good"), (s) => playTipCascade(s, CASCADE_BAND.from + 0.01)],
    ["a perfect memory", ante("bottle_memory"), bottleReturn(), (s) => {
      startBottleMemory(s);
      let last;
      while (bottleRound(s)) last = answerBottleMemory(s, bottleRound(s).sequence);
      return last;
    }],
    ["calling high", ante("felt_flip"), flipReturn(), (s) => playFeltFlip(s, "high")],
    ["calling low", ante("felt_flip"), flipReturn(), (s) => playFeltFlip(s, "low")],
  ];
  for (const [name, cost, expected, play] of games) {
    check(expected < 1 && expected > 0.6, `club: ${name} returns ${(expected * 100).toFixed(1)}%, between 60% and 100%`);
    const run = measure(cost, play);
    check(run.honest, `club: ${name} pays exactly what it says`);
    check(Math.abs(run.share - expected) < run.error * 4.5 + 1e-9, `club: ${name} measured ${(run.share * 100).toFixed(1)}% against ${(expected * 100).toFixed(1)}%`);
  }

  const session = new PlayerSession({ chips: 10_000 });
  for (const at of [0, CASCADE_BAND.from - 0.001, CASCADE_BAND.to + 0.001, 1]) check(playTipCascade(session, at).payout === 0, `club: a pour stopped at ${at} pays nothing`);
  for (let round = 0; round < BOTTLE_ROUNDS.length; round += 1) {
    startBottleMemory(session);
    for (let i = 0; i < round; i += 1) answerBottleMemory(session, bottleRound(session).sequence);
    const { sequence } = bottleRound(session);
    const wrong = sequence.map((label) => (label === "Dom" ? "Ace" : "Dom"));
    check(answerBottleMemory(session, wrong).payout === BOTTLE_PART_PAY[round], `club: a miss in round ${round + 1} keeps $${BOTTLE_PART_PAY[round]}`);
  }
  const rows = report().rows;
  check(rows.length === 4 && rows.every((row) => row.edge > 0 && row.edge < 0.4), "club: every row on the odds card favours the house, modestly");
  check(Math.abs(rows[3].chance - FLIP_CHANCE) < 1e-12, "club: the odds card shows the real chance of a flip");
}
