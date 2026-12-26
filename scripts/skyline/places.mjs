/** What the game knows of the city -> data.json, for the Python scripts beside this one. node places.mjs [work folder] */
import { writeFileSync } from "node:fs";
const game = process.env.GAME ? `file://${process.env.GAME}` : new URL("../..", import.meta.url).href.replace(/\/$/, "");
const { BUILDINGS, PLACES, ROADS } = await import(`${game}/docs/js/gfx/vegas/data.js`);
writeFileSync(`${process.argv[2] ?? "."}/data.json`, JSON.stringify({ B: BUILDINGS, P: PLACES, ROADS }));
