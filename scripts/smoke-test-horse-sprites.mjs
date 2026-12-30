#!/usr/bin/env node
/** Draws every coat, gait and seat on a recording canvas, and checks the skeleton holds together. */
import { COATS, poseHorse } from "../docs/js/gfx/horse-rig.js";
import {
  assignHorseSprites, createHorseSpriteCanvas, drawHorse, getHorseSprite, getJockeySilks, HORSE_SPRITE_COUNT, HORSE_SPRITE_ROSTER, JOCKEY_SILKS,
} from "../docs/js/horse-sprites.js";

const fail = (message) => { throw new Error(message); };

/** A 2D context that accepts everything canvas does and refuses a number that is not one. */
function recordingContext() {
  const log = { calls: 0, saves: 0, text: [] };
  const gradient = { addColorStop: (at, color) => { if (!(at >= 0 && at <= 1) || /NaN|undefined/.test(color)) fail(`bad colour stop ${at} ${color}`); } };
  const g = new Proxy({}, {
    get(target, key) {
      if (key in target) return target[key];
      return (...args) => {
        log.calls += 1;
        if (key === "save") log.saves += 1;
        if (key === "restore") log.saves -= 1;
        if (key === "fillText") log.text.push(args[0]);
        if (args.some((a) => a === undefined || (typeof a === "number" && !Number.isFinite(a)))) fail(`${key}(${args.join(", ")})`);
        return /Gradient$/.test(key) ? gradient : undefined;
      };
    },
    set(target, key, value) {
      if (/Style$/.test(key) && typeof value === "string" && /NaN|undefined/.test(value)) fail(`${key} = ${value}`);
      target[key] = value;
      return true;
    },
  });
  return { g, log };
}

if (HORSE_SPRITE_COUNT !== 8 || HORSE_SPRITE_ROSTER.length !== 8) fail(`Expected 8 coats, got ${HORSE_SPRITE_COUNT}`);
if (HORSE_SPRITE_ROSTER.some((s) => /unicorn|galaxy|neon|kawaii/i.test(s.label))) fail("Fantasy coats are back");
if (new Set(JOCKEY_SILKS.map((s) => s.cloth)).size !== 8 || getJockeySilks(9) !== JOCKEY_SILKS[0]) fail("Saddlecloths must be eight different colours");

for (const { id } of HORSE_SPRITE_ROSTER) {
  if (!COATS[id] || getHorseSprite(id).id !== id) fail(`Missing coat ${id}`);
  for (const gait of ["stand", "walk", "trot", "canter", "gallop"]) {
    for (let f = 0; f < 6; f++) {
      const { g, log } = recordingContext();
      drawHorse(g, id, { x: 100, y: 90, size: 30, gait, phase: f / 6, seat: "race", number: 3, silks: getJockeySilks(3) });
      if (log.calls < 100 || log.saves !== 0 || !log.text.includes("3")) fail(`${id} ${gait} drew ${log.calls} calls, ${log.saves} unbalanced saves`);
    }
  }
}

const flat = (pose) => JSON.stringify(pose);
if (flat(poseHorse("gallop", 0, {})) === flat(poseHorse("gallop", 0.5, {}))) fail("The gallop does not move");
if (flat(poseHorse("gallop", 0.25, {})) !== flat(poseHorse("gallop", 0.25, {}))) fail("A pose must depend only on its phase");

if (new Set(assignHorseSprites(8, 3)).size !== 8) fail("Eight runners need eight coats");

const attributes = {};
globalThis.document = { createElement: () => ({ style: {}, getContext: () => recordingContext().g, setAttribute: (k, v) => { attributes[k] = v; } }) };
const portrait = createHorseSpriteCanvas("chestnut", { size: 90 });
if (portrait.width !== 90 || portrait.height !== 60 || attributes["aria-label"] !== "Chestnut horse") fail("Portraits must be sized and named");

console.log("Horse sprite smoke test passed.");
