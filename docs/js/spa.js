/**
 * The spa: what each treatment costs and what it does for you. Drinks wear off
 * faster here than anywhere else, and a massage changes tonight's bill.
 */
import { fmtChips } from "./core.js";
import { ensureHotel, defaultStay } from "./hotel.js";
import { MOODS, ensureAmenities, perkTotal, setMood, soberUp } from "./casino-amenities.js";
import { getSessionTierIndex } from "./resort-bridge.js";

/** `sober` is how many points of drink it clears; `mood` lasts until dawn. */
export const SPA_TREATMENTS = [
  { id: "cold_plunge", name: "Cold plunge", minutes: 5, price: 45, sober: 15, scene: "plunge", text: "Four degrees of honesty. You come up with opinions.", result: "You surface, gasp once and remember your own name." },
  { id: "eucalyptus_steam", name: "Eucalyptus steam", minutes: 20, price: 60, sober: 8, scene: "steam", text: "A tiled room full of warm cloud.", result: "Twenty minutes of cloud. Your shoulders come down from your ears." },
  { id: "salt_glow", name: "Desert salt glow", minutes: 40, price: 150, mood: "glowing", scene: "stones", text: "Sea salt, citrus oil and a very thorough scrub.", result: "Polished like a brass rail. Shop clerks notice." },
  { id: "lagoon_massage", name: "Lagoon massage", minutes: 60, price: 180, mood: "rested", scene: "massage", text: "An hour of warm stones, and nobody mentions the tables.", result: "You sleep through the last ten minutes. So does the city." },
  { id: "recovery_drip", name: "Recovery drip", minutes: 45, price: 240, sober: 100, scene: "drip", text: "Fluids, vitamins and a recliner that knows what you did.", result: "Clear as a bell. Last night is now only a story." },
  { id: "gold_facial", name: "Gold leaf facial", minutes: 50, price: 320, sober: 5, mood: "glowing", scene: "facial", text: "Real gold on your face, which is one way to keep some.", result: "You leave twenty-four carats lighter in the wallet and brighter everywhere else." },
];

export const QUIET_TEA = { id: "quiet_tea", name: "Quiet tea", sober: 3, scene: "tea", text: "Jasmine tea in the relaxation room. On the house, once a day.", result: "The kettle clicks off. Nothing happens, beautifully." };

/** Every fifth paid treatment is on the house. */
export const SPA_CARD_SIZE = 5;
export const SPA_TIER_DISCOUNT = 15;
export const SPA_TIER_INDEX = 3;

const byId = Object.fromEntries(SPA_TREATMENTS.map((t) => [t.id, t]));

/** Percentage off at the spa: rewards tier plus anything you wear. */
export function spaDiscount(session) {
  return perkTotal(session, "spa") + (getSessionTierIndex(session) >= SPA_TIER_INDEX ? SPA_TIER_DISCOUNT : 0);
}

/** What a treatment costs right now. @returns {{ price: number, free: null | "voucher" | "card" }} */
export function spaQuote(session, treatmentId) {
  const { spa } = ensureAmenities(session);
  if (spa.vouchers > 0) return { price: 0, free: "voucher" };
  if (spa.stamps >= SPA_CARD_SIZE - 1) return { price: 0, free: "card" };
  return { price: Math.round((byId[treatmentId].price * (100 - spaDiscount(session))) / 100), free: null };
}

export const teaPoured = (session) => ensureAmenities(session).spa.teaDay === (session.worldCycle?.processedDay ?? 0);

function treat(session, treatment, price) {
  const cleared = treatment.sober ? soberUp(session, treatment.sober) : 0;
  if (treatment.mood) setMood(session, treatment.mood);
  const effects = [
    cleared > 0 ? "Your head clears." : null,
    treatment.mood ? `You feel ${MOODS[treatment.mood].label.toLowerCase()}. ${MOODS[treatment.mood].text}` : null,
  ].filter(Boolean).join(" ");
  const { spa } = ensureAmenities(session);
  spa.last = { id: treatment.id, title: treatment.name, text: treatment.result, effects, price };
  return { ok: true, price, cleared, message: [treatment.result, effects].filter(Boolean).join(" ") };
}

/** @returns {{ ok: boolean, message: string, price?: number, cleared?: number }} */
export function bookTreatment(session, treatmentId) {
  const treatment = byId[treatmentId];
  if (!treatment) return { ok: false, message: "That is not on the menu." };
  const { spa } = ensureAmenities(session);
  const { price, free } = spaQuote(session, treatmentId);
  if (price > 0 && !session.wallet.debit(price, "spa", treatment.name)) {
    return { ok: false, message: `${treatment.name} is ${fmtChips(price)}. You do not have the chips.` };
  }
  if (free === "voucher") spa.vouchers -= 1;
  else if (free === "card") spa.stamps = 0;
  else spa.stamps += 1;
  spa.visits += 1;
  if (!spa.tried.includes(treatmentId)) spa.tried.push(treatmentId);
  const hotel = ensureHotel(session);
  hotel.stay ??= defaultStay();
  hotel.stay.spa += 1;
  session.recordVisit("spa");
  return treat(session, treatment, price);
}

export function pourTea(session) {
  if (teaPoured(session)) return { ok: false, message: "One cup a day. The kettle is back on at dawn." };
  ensureAmenities(session).spa.teaDay = session.worldCycle?.processedDay ?? 0;
  return treat(session, QUIET_TEA, 0);
}
