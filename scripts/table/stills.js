/** Which pictures there are, how each is framed, and how much of it is left in each. */
import { DRINK_VIEW, POUR_VIEW } from "/js/ui/glass-shapes.js";
import { canMix, DRINKS, POURERS, stillOf } from "/js/ui/drink-art.js";
import { DISHES } from "./dishes.js";
import { bottle, drinkModel, pourer, tower, vessel } from "./drinks.js";
import { photograph, sheetOf } from "./studio.js";

const LEFT = [0.75, 0.5, 0.25, 0];
const glowOf = ({ look = [], pours, frozen }) => (frozen || pours || !look.length ? null : look[0]);

function drinkView(id) {
  const tone = glowOf(DRINKS[id]);
  return { ...DRINK_VIEW, pool: tone ? { color: tone, at: [0.62, -0.25], r: 0.95, power: 0.55 } : null };
}

const STILLS = {};
for (const id of Object.keys(DRINKS)) {
  if (stillOf(id) !== id) continue;
  STILLS[id] = { view: drinkView(id), models: [drinkModel(id, 1)] };
  STILLS[`${id}-left`] = { view: { ...drinkView(id), pool: null }, models: LEFT.map((level) => drinkModel(id, level)), scale: 0.72 };
}
const PLATE_VIEW = { width: 600, height: 400, tilt: 0.44, unit: 104, floor: 238, reach: 3.1, shadow: 0.85 };
for (const [id, model] of Object.entries(DISHES)) {
  STILLS[id] = { view: PLATE_VIEW, models: [(scene) => { model(scene, 4); }] };
  STILLS[`${id}-left`] = { view: PLATE_VIEW, models: [3, 2, 1, 0].map((left) => (scene) => { model(scene, left); }), scale: 0.72 };
}
for (const kind of new Set(Object.keys(DRINKS).filter(canMix).map((id) => DRINKS[id].glass))) STILLS[`glass-${kind}`] = { view: DRINK_VIEW, models: [(scene) => { vessel(scene, kind); }], scale: 1.6 };
for (const [key, { kind, color }] of Object.entries(POURERS)) STILLS[`pour-${key}`] = { view: { ...POUR_VIEW, shadow: 0 }, models: [(scene) => { pourer(scene, kind, color); }] };
for (const id of ["dom", "cristal", "ace", "louis", "scotch"]) STILLS[`bottle-${id}`] = { view: { width: 300, height: 500, tilt: 0.16, unit: 112, floor: 462 }, models: [(scene) => { bottle(scene, id, { rot: [0, 0.1, 0] }); }] };
// Same view for both, so the filled tower can be uncovered over the empty one.
const TOWER_VIEW = { width: 800, height: 880, tilt: 0.15, unit: 62, floor: 800, span: 14, reach: 8 };
for (const [id, filled] of [["tower-empty", false], ["tower-full", true]]) STILLS[id] = { view: TOWER_VIEW, models: [(scene) => { tower(scene, filled); }] };

export const ids = () => Object.keys(STILLS);

/** @returns {Promise<string>} the picture as a data URL */
export async function take(id, { draft = false } = {}) {
  const { view, models, scale = 1 } = STILLS[id];
  const shots = models.map((model) => photograph(model, view, { passes: draft ? 12 : 72, scale }));
  const canvas = shots.length > 1 ? sheetOf(shots, shots.length > 3 && view.width > view.height ? 2 : shots.length) : shots[0];
  return canvas.toDataURL("image/webp", shots.length > 1 ? 0.74 : 0.84);
}
