/** Counts every spot on the layout over all 37 pockets, then plays the sampler. */
import { SPOTS, WHEEL_ORDER, resolveBet } from "../../docs/js/roulette.js";
import { report, sampler, spotOdds } from "../../docs/js/odds/roulette.js";
import { seeded } from "../../docs/js/gfx/hash.js";

const near = (a, b, slack = 1e-9) => Math.abs(a - b) <= slack;

export default async function (check) {
  const edges = [...SPOTS.values()].map((spot) => 1 - WHEEL_ORDER.reduce((sum, n) => sum + resolveBet(spot, 100, n).win, 0) / 3700);
  check(SPOTS.size === 157 && edges.every((edge) => near(edge, 1 / 37)), "roulette: all 157 spots cost exactly 1 in 37");
  check(report().rows.every((row) => near(row.edge, 1 / 37)), "roulette: the card shows 2.70% for every bet");
  check([...SPOTS].every(([id, spot]) => near(spotOdds(id).chance, spot.numbers.size / 37)), "roulette: chance of winning is numbers covered over 37");
  const french = report({ laPartage: true }).rows;
  check(near(french.at(-1).edge, 1 / 74) && french.slice(0, -1).every((row) => near(row.edge, 1 / 37)), "roulette: la partage halves the edge on even money only");

  for (const params of [{}, { laPartage: true }]) {
    const { draw, edge, sd } = sampler(params);
    const random = seeded(37);
    const spins = 400_000;
    let sum = 0;
    for (let i = 0; i < spins; i += 1) sum += draw(random);
    check(Math.abs(sum / spins + edge) < (4 * sd) / Math.sqrt(spins), `roulette: ${spins.toLocaleString("en-US")} sampled spins land on the edge${params.laPartage ? " with la partage" : ""}`);
  }
}
