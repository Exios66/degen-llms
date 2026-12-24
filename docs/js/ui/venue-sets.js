/**
 * Each place's stage set: a still of its 3D scene with light and air moving over it.
 * The stills and cut-outs are made by scripts/capture-venue-sets.cjs.
 */
import { el } from "./shell.js";

const ROOT = new URL("../../assets/venues/sets/", import.meta.url);

/** @param {string} id a set or cut-out in scripts/venue-sets.js */
export const setArt = (id) => new URL(`${id}.webp`, ROOT).href;

/** The still by itself, for cards. */
export const setPhoto = (id) => el("img", { className: "set-photo", src: setArt(id), alt: "", loading: "lazy", draggable: "false" });

const AIR = { neon: 7, fire: 9, steam: 4, water: 7, stage: 7 };

/**
 * What moves over a still: a slow light, and motes, embers, steam or glints.
 * @param {"neon" | "fire" | "steam" | "water" | "stage"} mood
 */
const setAir = (mood) => el("div", { className: `set-air set-air--${mood}`, "aria-hidden": "true" }, Array.from({ length: AIR[mood] }, () => el("i")));

/** A still with its air, for the inside of a stage. */
export const setLayers = (id, mood, picture = setPhoto(id)) => [picture, setAir(mood)];
