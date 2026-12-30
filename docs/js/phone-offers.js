/** The daily offers on the members' phone: who can have one, whether today's is used, and handing it over. */
import { bookCabana, cabanaToday } from "./pool-complex.js";
import { ensureDining } from "./dining.js";
import { ensureClub } from "./gentlemans-club.js";
import { recordConsumption } from "./intoxication-effects.js";
import { RESORT_OFFERS, rewardsTierId, tierIndex } from "./rewards-perks.js";
import { TIERS } from "./rewards.js";
import { getWorldCycleState } from "./world-cycle.js";

const today = (session) => getWorldCycleState(session).dayIndex;
const usedToday = (session, id) => ensureDining(session).offerDays[id] === today(session);

function giveCourse(session) {
  ensureDining(session).buffetCompCredits += 1;
}

function openBottle(session) {
  recordConsumption(session, "gc_bottle_cristal", { source: "gentlemans_club" });
  ensureClub(session).drinks.push("gc_bottle_cristal");
}

const GIVE = {
  cabana: (session) => bookCabana(session),
  betty_marg: (session) => {
    recordConsumption(session, "betty_comp_marg", { source: "comp" });
    return { ok: true, message: "It is on its way, with an umbrella and an opinion." };
  },
  course: (session) => {
    giveCourse(session);
    return { ok: true, message: "Your next course at any of our restaurants is on the house." };
  },
  bottle: (session) => {
    openBottle(session);
    return { ok: true, message: "Blair opens a Cristal. The whole room pretends not to look." };
  },
  evening: (session) => {
    if (!cabanaToday(session)) bookCabana(session, { free: true });
    giveCourse(session);
    openBottle(session);
    return { ok: true, message: "The cabana is made up, a course is waiting, and a bottle is open at the Ledger." };
  },
};
/** The full evening already holds these. */
const IN_THE_EVENING = ["cabana", "course", "bottle"];

/**
 * Every offer as it stands right now.
 * @returns {{ id: string, title: string, detail: string, action: string, open: boolean, used: boolean, needs: string | null }[]}
 */
export function listOffers(session) {
  const mine = tierIndex(rewardsTierId(session));
  return RESORT_OFFERS.map((offer) => {
    const used = offer.id === "cabana" ? cabanaToday(session)
      : usedToday(session, offer.id) || (IN_THE_EVENING.includes(offer.id) && usedToday(session, "evening"))
        || (offer.id === "evening" && (usedToday(session, "course") || usedToday(session, "bottle")));
    return { ...offer, open: mine >= offer.minTierIndex, used, needs: mine >= offer.minTierIndex ? null : TIERS[offer.minTierIndex].label };
  });
}

/** Take today's. Each can be used once a casino day. */
export function useOffer(session, offerId) {
  const offer = listOffers(session).find((entry) => entry.id === offerId);
  if (!offer) return { ok: false, message: "That offer has ended." };
  if (!offer.open) return { ok: false, message: `That one opens with ${offer.needs} status.` };
  if (offer.used) return { ok: false, message: "You have had that one today. It comes back tomorrow." };
  const result = GIVE[offerId](session);
  if (result.ok) ensureDining(session).offerDays[offerId] = today(session);
  return result;
}
