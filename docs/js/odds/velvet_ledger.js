/** The Velvet Ledger's games, worked out from the tables they are played on. */
import { BOTTLE_CORKS, BOTTLE_PART_PAY, BOTTLE_ROUNDS, CASCADE_MOODS, CLUB_MINIGAMES } from "../gentlemans-club.js";

export const ante = (id) => CLUB_MINIGAMES.find((game) => game.id === id).ante;
const share = (entries, pay) => entries.reduce((sum, entry) => sum + entry.chance * pay(entry), 0);

export const cascadeReturn = (grade) => share(CASCADE_MOODS, (mood) => mood[grade]) / ante("tip_cascade");
export const bottleReturn = () => share(BOTTLE_CORKS, (cork) => cork.pays) / ante("bottle_memory");
/** Six ranks of thirteen win either call; the seven beats both. */
export const FLIP_CHANCE = 6 / 13;
export const flipReturn = () => FLIP_CHANCE * 2;

export function report() {
  const corks = BOTTLE_CORKS.map((cork) => cork.pays);
  return {
    title: "Games at the club",
    lead: "A steady hand and a good memory get you close to even. The house keeps a little either way.",
    rows: [
      { bet: "Tip Cascade, on the line", pays: `$${CASCADE_MOODS[0].perfect} to $${CASCADE_MOODS.at(-1).perfect}`, chance: 1, edge: 1 - cascadeReturn("perfect"), note: `$${ante("tip_cascade")} a pour` },
      { bet: "Tip Cascade, close to it", pays: `$${CASCADE_MOODS[0].good} to $${CASCADE_MOODS.at(-1).good}`, chance: 1, edge: 1 - cascadeReturn("good") },
      { bet: "Bottle Memory, every round", pays: `$${corks[0]} to $${corks.at(-1)}`, chance: 1, edge: 1 - bottleReturn(), note: `$${ante("bottle_memory")} a game, ${BOTTLE_ROUNDS.at(-1)} bottles at the end` },
      { bet: "Felt Flip, high or low", pays: "1 to 1", chance: FLIP_CHANCE, edge: 1 - flipReturn(), note: `$${ante("felt_flip")} a card` },
    ],
    method: `The first three rows are for playing them without a mistake. Finishing one, two or three rounds of Bottle Memory pays $${BOTTLE_PART_PAY.slice(1).join(", $")}. House edge is the share of each bet the club keeps over the long run.`,
  };
}
