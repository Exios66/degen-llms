/** The dining rooms: who looks after your table, what they say when you sit down, and the card on the door. */
import { fmtChips } from "../core.js";
import { ensureDining } from "../dining.js";
import { sfx } from "../sound.js";
import { dishArt } from "./dish-art.js";
import { el } from "./shell.js";
import { setPhoto } from "./venue-sets.js";

export const DINING_ROOMS = {
  aureole: { name: "Henry", hello: "Good evening. Ask me about the wine tower if you like. Everybody does.", air: "neon" },
  border_grill: { name: "Carl", hello: "You have the best table by the water. Start with the guacamole.", air: "water" },
  stripsteak: { name: "Vic", hello: "The fire is hot and the wagyu is resting. What will it be?", air: "fire" },
};

const SIGNATURE = { aureole: "aur_tasting", border_grill: "bg_guacamole", stripsteak: "ss_wagyu" };

/** One dining room in the list. */
export function diningCard(session, venue, number, onOpen, open = true) {
  const best = ensureDining(session).venueHighScores[venue.id];
  const prices = venue.menu.map((item) => item.price);
  return el("li", {}, [el("button", { type: "button", className: "menu-btn dining-room", disabled: !open, onclick: () => { sfx("step"); onOpen(); } }, [
    el("span", { className: "dining-room__art" }, [setPhoto(`dining-${venue.id}`)]),
    el("span", { className: "dining-room__dish", innerHTML: dishArt(SIGNATURE[venue.id]) }),
    el("span", { className: "dining-room__name" }, [el("span", { className: "num", textContent: `${number}` }), el("span", { "data-label": venue.name, textContent: venue.name })]),
    el("span", { className: "dining-room__kind", textContent: `${venue.type} by ${venue.chef}` }),
    el("span", { className: "dining-room__text", textContent: venue.description }),
    el("span", { className: "dining-room__note", textContent: `${venue.hours}, ${fmtChips(Math.min(...prices))} to ${fmtChips(Math.max(...prices))}${best ? `. Your best table score is ${best}` : ""}` }),
  ])]);
}
