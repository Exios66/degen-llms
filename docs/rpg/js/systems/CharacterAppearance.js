/**
 * Player appearance palettes and persistence helpers.
 * Archetype (guest type) controls gameplay perks; appearance controls the sprite look.
 * Perk rules live in docs/js/archetype-perks.js so the shared casino engine applies them.
 */
import { ARCHETYPE_PERKS } from "../../../js/archetype-perks.js";

export const SKIN_TONES = [
  { id: "fair", label: "Fair", light: 0xffe8d0, mid: 0xffd8b8, shade: 0xffc8a8 },
  { id: "medium", label: "Medium", light: 0xe8c8a0, mid: 0xd8b890, shade: 0xc8a880 },
  { id: "tan", label: "Tan", light: 0xd8a878, mid: 0xc89868, shade: 0xb88858 },
  { id: "deep", label: "Brown", light: 0xa87850, mid: 0x986840, shade: 0x885838 },
  { id: "rich", label: "Deep brown", light: 0x74492e, mid: 0x633c25, shade: 0x52301d },
];

export const HAIR_COLORS = [
  { id: "chestnut", label: "Chestnut", color: 0x684010, shade: 0x503008 },
  { id: "blonde", label: "Blonde", color: 0xe8c878, shade: 0xc8a858 },
  { id: "black", label: "Black", color: 0x282830, shade: 0x181820 },
  { id: "auburn", label: "Auburn", color: 0x983828, shade: 0x782820 },
  { id: "silver", label: "Silver", color: 0xc0c8d8, shade: 0x9098a8 },
  { id: "pink", label: "Pink", color: 0xd888f0, shade: 0xa868c0 },
  { id: "teal", label: "Teal", color: 0x1a6070, shade: 0x104050 },
];

export const OUTFIT_COLORS = [
  { id: "tuxedo", label: "Tuxedo", body: 0x1c1c28, mid: 0x323244, shade: 0x0e0e16 },
  { id: "teal", label: "Teal", body: 0x48d8e8, mid: 0x30a8b8, shade: 0x208898 },
  { id: "gold", label: "Gold", body: 0xf0d050, mid: 0xc8a838, shade: 0x987820 },
  { id: "purple", label: "Purple", body: 0xd888f0, mid: 0xa868c0, shade: 0x7848a0 },
  { id: "green", label: "Green", body: 0x50e8a0, mid: 0x38b878, shade: 0x288858 },
  { id: "crimson", label: "Crimson", body: 0xf08088, mid: 0xc86068, shade: 0x984048 },
  { id: "navy", label: "Navy", body: 0x6080c0, mid: 0x4860a0, shade: 0x384880 },
  { id: "coral", label: "Coral", body: 0xffb060, mid: 0xd89048, shade: 0xa86830 },
];

const ARCHETYPE_DEFAULTS = {
  weekend_warrior: { skin: "fair", hair: "black", outfit: "tuxedo" },
  high_roller: { skin: "medium", hair: "black", outfit: "tuxedo" },
  convention_goer: { skin: "fair", hair: "chestnut", outfit: "tuxedo" },
  local: { skin: "tan", hair: "black", outfit: "tuxedo" },
};

export function defaultAppearance(archetype = "weekend_warrior") {
  const base = ARCHETYPE_DEFAULTS[archetype] ?? ARCHETYPE_DEFAULTS.weekend_warrior;
  return { skin: base.skin, hair: base.hair, outfit: base.outfit };
}

export function normalizeAppearance(rpg) {
  const archetype = rpg?.archetype || rpg?.playerSprite || "weekend_warrior";
  const defaults = defaultAppearance(archetype);
  const appearance = rpg?.appearance ?? {};
  return {
    skin: appearance.skin ?? defaults.skin,
    hair: appearance.hair ?? defaults.hair,
    outfit: appearance.outfit ?? defaults.outfit,
  };
}

export function resolvePalette(appearance) {
  const a = normalizeAppearance({ appearance });
  const skin = SKIN_TONES.find((s) => s.id === a.skin) ?? SKIN_TONES[0];
  const hair = HAIR_COLORS.find((h) => h.id === a.hair) ?? HAIR_COLORS[0];
  const outfit = OUTFIT_COLORS.find((o) => o.id === a.outfit) ?? OUTFIT_COLORS[0];
  return {
    skinLight: skin.light,
    skinMid: skin.mid,
    skinShade: skin.shade,
    hair: hair.color,
    hairShade: hair.shade,
    body: outfit.body,
    mid: outfit.mid,
    shade: outfit.shade,
  };
}

export function archetypeLabel(id) {
  const labels = {
    weekend_warrior: "Weekend Warrior",
    high_roller: "High Roller",
    convention_goer: "Convention Goer",
    local: "Local",
  };
  return labels[id] ?? id;
}

export const ARCHETYPES = [
  { id: "weekend_warrior", name: "Weekend Warrior" },
  { id: "high_roller", name: "High Roller" },
  { id: "convention_goer", name: "Convention Goer" },
  { id: "local", name: "Local" },
].map((a) => ({ ...a, perk: ARCHETYPE_PERKS[a.id]?.perk ?? "" }));

/** Perk line for a guest type ("" when unknown). */
export function archetypePerk(id) {
  return ARCHETYPE_PERKS[id]?.perk ?? "";
}
