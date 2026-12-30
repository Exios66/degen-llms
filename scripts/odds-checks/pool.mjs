/** Pool deck: play the games as hard as a perfect player could and make sure the resort still comes out ahead. */
import { PlayerSession } from "../../docs/js/core.js";
import { raveReturn, report, ringReturn, waveReturn } from "../../docs/js/odds/pool.js";
import {
  POOL_PRICES, RAVE_TIPS, RING_TARGETS, SWELLS, finishWave, playRingToss, raveSequence, startRaveDance, startWave, submitRaveMove,
} from "../../docs/js/pool-complex.js";

const ROUNDS = 30_000;
const player = () => new PlayerSession({ chips: 1e9 });

/** Mean return per unit staked, with the balance checked against what each round said it paid. */
function measure(cost, play) {
  const session = player();
  let paid = 0;
  let squares = 0;
  let honest = true;
  for (let i = 0; i < ROUNDS; i += 1) {
    const before = session.wallet.balance;
    const payout = play(session);
    if (session.wallet.balance !== before - cost + payout) honest = false;
    paid += payout;
    squares += payout ** 2;
    session.wallet.transactions.length = 0;
  }
  const mean = paid / ROUNDS;
  return { share: mean / cost, error: Math.sqrt((squares / ROUNDS - mean ** 2) / ROUNDS) / cost, honest };
}

export default async function checkPool(check) {
  for (const list of [SWELLS, RAVE_TIPS]) check(Math.abs(list.reduce((sum, entry) => sum + entry.chance, 0) - 1) < 1e-9, "pool: chances in a prize list add up to one");

  const games = [
    ["a perfect wave every time", POOL_PRICES.wave, waveReturn("perfect"), (s) => { startWave(s); return finishWave(s, "perfect").payout; }],
    ["a good wave every time", POOL_PRICES.wave, waveReturn("good"), (s) => { startWave(s); return finishWave(s, "good").payout; }],
    ...RING_TARGETS.map((target, i) => [`rings on the ${target.label.toLowerCase()}`, 20, ringReturn(i), (s) => playRingToss(s, 20, i).payout]),
    ["a flawless rave", POOL_PRICES.rave, raveReturn(), (s) => {
      startRaveDance(s);
      let last;
      while (raveSequence(s).length) for (const move of raveSequence(s)) last = submitRaveMove(s, move);
      return last.payout;
    }],
  ];
  for (const [name, cost, expected, play] of games) {
    const run = measure(cost, play);
    check(run.honest, `pool: ${name} moves chips by exactly what it reports`);
    check(expected < 0.97, `pool: ${name} returns ${(expected * 100).toFixed(1)}%, less than it costs`);
    check(Math.abs(run.share - expected) < 4 * run.error, `pool: ${ROUNDS.toLocaleString()} rounds of ${name} return ${(run.share * 100).toFixed(1)}%`);
  }
  check(ringReturn(0, "near") < ringReturn(0) && ringReturn(0, "wide") < ringReturn(0, "near"), "pool: a better aim is always worth more");
  check(report().rows.every((row) => row.edge > 0 && row.edge < 0.3), "pool: every price on the odds card favours the resort, and none is a trap");
}
