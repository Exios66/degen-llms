/** Pool deck games, worked out from the tables they are played on. */
import { POOL_PRICES, RAVE_ROUNDS, RAVE_TIPS, RING_AIM, RING_TARGETS, SWELLS, ringChance } from "../pool-complex.js";

const share = (entries, pay) => entries.reduce((sum, entry) => sum + entry.chance * pay(entry), 0);

export const waveReturn = (grade) => share(SWELLS, (swell) => swell[grade]) / POOL_PRICES.wave;
export const raveReturn = () => share(RAVE_TIPS, (tip) => tip.pays) / POOL_PRICES.rave;
export const ringReturn = (index, aim = "true") => ringChance(index, aim) * RING_TARGETS[index].pays;

export function report() {
  return {
    title: "Pool deck games",
    lead: "Good timing gets you the best price, and the best price is still a little in the resort's favour.",
    rows: [
      { bet: "Wave, perfect jump", pays: `$${SWELLS[0].perfect} to $${SWELLS.at(-1).perfect}`, chance: 1, edge: 1 - waveReturn("perfect"), note: `$${POOL_PRICES.wave} a ride` },
      { bet: "Wave, good jump", pays: `$${SWELLS[0].good} to $${SWELLS.at(-1).good}`, chance: 1, edge: 1 - waveReturn("good") },
      ...RING_TARGETS.map((target, i) => ({ bet: `Ring toss, ${target.label.toLowerCase()}`, pays: `${target.pays - 1} to 1`, chance: ringChance(i), edge: 1 - ringReturn(i), note: "With a true aim" })),
      { bet: "Rave, all three rounds", pays: `$${RAVE_TIPS[0].pays} to $${RAVE_TIPS.at(-1).pays}`, chance: 1, edge: 1 - raveReturn(), note: `$${POOL_PRICES.rave} a dance, ${RAVE_ROUNDS.at(-1)} moves at the end` },
    ],
    method: `A throw near the gold keeps ${RING_AIM.near * 100}% of the listed chance and a wide one ${RING_AIM.wide * 100}%. A missed wave pays nothing. House edge is the share of each bet the resort keeps over the long run.`,
  };
}
