/** Which pictures there are, how each is framed, and how much of it is left in each. */
import { DRINK_VIEW, GLASSES, POUR_VIEW } from "/js/ui/glass-shapes.js";
import { DRINKS, POURERS, stillOf } from "/js/ui/drink-art.js";
import { DISHES } from "./dishes.js";
import { bottle, drinkModel, pourer, vessel } from "./drinks.js";
import { photograph, sheetOf } from "./studio.js";

const LEFT = [0.75, 0.5, 0.25, 0];
const glowOf = ({ look = [], pours, frozen }) => (frozen || pours || !look.length ? null : look[0]);

function drinkView(id) {
  const tone = glowOf(DRINKS[id]);
  const close = DRINKS[id].special === "chocolate" ? { unit: 150, floor: 372 } : {};
  return { ...DRINK_VIEW, ...close, pool: tone ? { color: tone, at: [0.62, -0.25], r: 0.95, power: 0.55 } : null };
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
for (const kind of Object.keys(GLASSES)) STILLS[`glass-${kind}`] = { view: DRINK_VIEW, models: [(scene) => { vessel(scene, kind); }], scale: 1.6 };
for (const [key, { kind, color }] of Object.entries(POURERS)) STILLS[`pour-${key}`] = { view: { ...POUR_VIEW, shadow: 0 }, models: [(scene) => { pourer(scene, kind, color); }] };
for (const id of ["dom", "cristal", "ace", "louis", "scotch"]) STILLS[`bottle-${id}`] = { view: { width: 300, height: 500, tilt: 0.16, unit: 112, floor: 462 }, models: [(scene) => { bottle(scene, id, { rot: [0, 0.1, 0] }); }] };

export const ids = () => Object.keys(STILLS);

/** @returns {Promise<string>} the picture as a data URL */
export async function take(id, { draft = false } = {}) {
  const { view, models, scale = 1 } = STILLS[id];
  const shots = models.map((model) => photograph(model, view, { passes: draft ? 12 : 72, scale }));
  const canvas = shots.length > 1 ? sheetOf(shots, shots.length > 3 && view.width > view.height ? 2 : shots.length) : shots[0];
  return canvas.toDataURL("image/webp", shots.length > 1 ? 0.74 : 0.84);
}
