/** Slots: return bands on every machine and tier, and the PAR sheet against the played engine. */
import { MACHINES, calculatePayout, isFeatureLine, lineHit, machineForTier, rollFeature, spinReels } from "../../docs/js/slots.js";
import { machineOdds, moments, sampler } from "../../docs/js/odds/slots.js";
import { STAKE_TIERS, TIER_ORDER } from "../../docs/js/stakes.js";
import { seeded } from "../../docs/js/gfx/hash.js";

const TARGET = { penny: 0.89, standard: 0.945, high_limit: 0.96, "401k_contribution": 0.965, no_limit: 0.97 };
const JACKPOT_ODDS = { megabucks: [4e6, 7e6], monte_carlo: [0.8e6, 1.5e6], super_spin: [0.8e6, 1.5e6], salon_whale_watch: [1e4, 2e4] };

export default async function checkSlots(check) {
  let worst = 0;
  const hits = [];
  for (const machine of MACHINES) {
    for (const id of TIER_ORDER) {
      const odds = machineOdds(machine, id);
      worst = Math.max(worst, Math.abs(odds.rtp - TARGET[id]));
      hits.push(odds.hit);
      const total = [...odds.dist.values()].reduce((a, b) => a + b, 0);
      if (Math.abs(total - 1) > 1e-9) check(false, `slots: ${machine.id} at ${id} covers every outcome once`);
    }
    if (machine.progressive) {
      const [low, high] = JACKPOT_ODDS[machine.id] ?? [1.5e5, 3.5e5];
      const oneIn = 1 / machineOdds(machine, "penny").jackpot.chance;
      check(oneIn >= low && oneIn <= high, `slots: ${machine.id} jackpot is 1 in ${Math.round(oneIn).toLocaleString("en-US")}`);
      const small = machineOdds(machine, "penny", machine.minBet);
      if (!small.jackpot.plays) check(small.rtp < machineOdds(machine, "penny").rtp, `slots: ${machine.id} returns less below the qualifying bet`);
    }
  }
  check(worst < 0.004, `slots: every machine is within ${(worst * 100).toFixed(2)} points of its tier's target return`);
  check(Math.min(...hits) > 0.12 && Math.max(...hits) < 0.32, `slots: hit frequency runs ${(Math.min(...hits) * 100).toFixed(1)}% to ${(Math.max(...hits) * 100).toFixed(1)}%`);

  const random = seeded(777);
  const int = (lo, hi) => lo + Math.floor(random() * (hi - lo + 1));
  for (const id of ["fortune", "luxor_obelisk", "wheel_of_fortune", "buffalo_gold"]) {
    const machine = MACHINES.find((m) => m.id === id);
    const m = machineForTier(machine, "standard");
    const odds = machineOdds(machine, "standard");
    const n = 250_000;
    let paid = 0;
    let hit = 0;
    for (let i = 0; i < n; i += 1) {
      const reels = spinReels(m, int);
      const { win } = calculatePayout(reels, 1, m, null, isFeatureLine(reels, m) ? rollFeature(m, int) : null);
      paid += win;
      if (win > 0) hit += 1;
    }
    check(Math.abs(paid / n - odds.rtp) < (4 * odds.sd) / Math.sqrt(n), `slots: ${id} played ${n.toLocaleString("en-US")} times returns ${((paid / n) * 100).toFixed(1)}%, sheet says ${(odds.rtp * 100).toFixed(1)}%`);
    check(Math.abs(hit / n - odds.hit) < 4 * Math.sqrt((odds.hit * (1 - odds.hit)) / n), `slots: ${id} hit frequency matches the sheet`);
  }
  for (const machine of MACHINES.filter((m) => m.feature)) {
    const m = machineForTier(machine, "penny");
    const { feature } = machineOdds(machine, "penny");
    const n = 40_000;
    let paid = 0;
    for (let i = 0; i < n; i += 1) paid += rollFeature(m, int).multiple;
    check(Math.abs(paid / n - feature.mean) < (4 * feature.sd) / Math.sqrt(n), `slots: ${machine.id} feature averages ${(paid / n).toFixed(2)}x, sheet says ${feature.mean.toFixed(2)}x`);
  }
  const plain = sampler({ machineId: "blazin_7s", tierId: "no_limit" });
  const draws = Array.from({ length: 60_000 }, () => plain.draw(random));
  const seen = moments(new Map(draws.reduce((d, x) => d.set(x, (d.get(x) ?? 0) + 1 / draws.length), new Map())));
  check(Math.abs(seen.mean + plain.edge) < (4 * plain.sd) / Math.sqrt(draws.length), "slots: the simulator's draws match the edge it states");
  check(Object.keys(STAKE_TIERS).length === TIER_ORDER.length && MACHINES.every((m) => TIER_ORDER.every((id) => Number.isInteger(m.blankStops[id]))), "slots: every machine has a strip for every tier");
  const jackpot = MACHINES.find((m) => m.id === "salon_whale_watch");
  const whales = [0, 1, 2].map(() => jackpot.symbols[0]);
  check(calculatePayout(whales, 6500, jackpot, 250_000).win === 6500 * lineHit(whales, jackpot).pays, "slots: a jackpot smaller than its line pay is paid at the line");
}
