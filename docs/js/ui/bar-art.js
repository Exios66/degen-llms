/** The bars themselves: who pours, what they say when you sit down, the colour of the room, and the card on its door. */
import { canEnterBar, canEnterBarVenue, ensureBar } from "../bar.js";
import { fmtChips } from "../core.js";
import { sfx } from "../sound.js";
import { el } from "./shell.js";
import { progressMeter } from "./venue-kit.js";
import { hourPicture } from "./resort-hour.js";
import { setPhoto } from "./venue-sets.js";

export const BAR_ROOMS = {
  eyecandy: { name: "Maya", hello: "The band is on in ten minutes. What can I get you?", glow: "#f7669a" },
  big_chill: { name: "Viv", hello: "Everything here comes frozen, with a straw. What will it be?", glow: "#8be6e4" },
  rhythm_riiffs: { name: "Bo", hello: "I play at nine and pour until then. Sit anywhere.", glow: "#ffb35c" },
  betty_bar: { name: "Betty", hello: "There you are. I kept your stool.", glow: "#ff8fb4" },
  skyfall_lounge: { name: "Dana", hello: "Best view in the city. What can I bring you to go with it?", glow: "#8ea2ff" },
  velvet_ledger: { name: "Blair", hello: "Name a bottle and I will find it. The list is long.", glow: "#ff5fa0" },
  pool_beach_club: { name: "Cora", hello: "The sun is out and the blender is on. What will it be?", glow: "#fff0cd" },
  foundation_room: { name: "Sy", hello: "Good evening. The usual, or shall I choose?", glow: "#ffb45c" },
};

/** The bar as it looks now. Skyfall is all window, so it is a different picture at each hour. */
export const barPhoto = (session, venue) => (venue.id === "skyfall_lounge" ? hourPicture(session, (hour) => `bar-${venue.id}-${hour}`, setPhoto) : setPhoto(`bar-${venue.id}`));

/** One bar in the list: its room, its prices, or what would open it. The list itself says when every bar is closed to you. */
export function barCard(session, venue, number, onOpen) {
  const gate = canEnterBarVenue(session, venue.id);
  const prices = venue.drinks.map((drink) => drink.price);
  const been = ensureBar(session).venueVisits[venue.id] ? ". You have been here" : "";
  return el("li", {}, [el("button", {
    type: "button", className: `menu-btn bar-card${gate.ok ? "" : " is-locked"}`, disabled: !gate.ok, style: `--glow:${BAR_ROOMS[venue.id].glow}`, onclick: () => { sfx("step"); onOpen(); },
  }, [
    el("span", { className: "bar-card__art" }, [barPhoto(session, venue)]),
    el("span", { className: "bar-card__name" }, [el("span", { className: "num", textContent: `${number}` }), el("span", { "data-label": venue.name, textContent: venue.name })]),
    el("span", { className: "bar-card__text", textContent: gate.ok || !canEnterBar(session).ok ? venue.vibe : gate.message }),
    gate.progress ? progressMeter(gate.progress.share, gate.progress.text) : el("span", { className: "bar-card__price", textContent: `${fmtChips(Math.min(...prices))} to ${fmtChips(Math.max(...prices))}${been}` }),
  ])]);
}
