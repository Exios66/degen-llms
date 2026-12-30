/** What is set in front of you in the dining rooms: a plate, or a glass from the drinks list. */
import { DRINKS, stillOf } from "./drink-art.js";
import { QUARTERS, preloadStill, tableStill } from "./table-stills.js";

const pictureOf = (id) => (DRINKS[id] ? stillOf(id) : id);

/** @param {string} id @param {number} left how many quarters of it are left; at 0 the plate is empty */
export const dishArt = (id, left = QUARTERS) => tableStill(pictureOf(id), left);

/** Fetch the pictures of it being finished, so the first bite does not blink. */
export const readyBites = (id) => preloadStill(`${pictureOf(id)}-left`);
