/**
 * Guests, dealers and staff: stylised figures built from the shared kit, with a
 * jointed rig for walking, dealing, dancing and sitting. A look is plain data, so
 * the character creator, the overworld and the portraits all use the same person.
 */
import {
  Bone, BufferAttribute, Group, MathUtils, Skeleton, SkinnedMesh, Sphere, Vector3, mergeGeometries,
} from "../../vendor/three.bundle.js";
import { PAL, PropBuilder, finishMaterial, hashString } from "./kit.js";

export const OUTFITS = [
  "tux", "suit", "dealer", "gown", "cocktail", "polo", "aloha", "swim", "security", "valet",
  "chef", "hoodie", "showgirl", "concierge", "biker", "robe",
];
export const HAIRSTYLES = ["short", "side", "long", "bun", "curly", "ponytail", "buzz", "bald", "swept", "afro"];

const shade = (hex, k) => {
  const c = (s) => MathUtils.clamp(Math.round(((hex >> s) & 255) * k), 0, 255);
  return (c(16) << 16) | (c(8) << 8) | c(0);
};

/** Warmer cheeks: keep the red, drop green and blue a little. */
const blush = (hex) => (hex & 0xff0000) | (Math.round(((hex >> 8) & 255) * 0.86) << 8) | Math.round((hex & 255) * 0.84);

const DEFAULT = {
  skin: 0xe0ac84, hair: 0x2a1c18, hairstyle: "short", outfit: "suit", color: 0x24222e, accent: PAL.gold,
  height: 1, build: 1, glasses: false, hat: null, beard: false,
};

// ─── Parts ─────────────────────────────────────────────────────────────────

const HIP = 0.56;

/** Joint name → [parent index, x, y, z] in the parent's space. */
const RIG = [
  ["torso", -1, 0, HIP, 0], ["head", 0, 0, 0.53, 0],
  ["armL", 0, 0.188, 0.4, 0], ["armR", 0, -0.188, 0.4, 0],
  ["legL", -1, 0.082, HIP, 0], ["legR", -1, -0.082, HIP, 0],
];
const HEAD_SCALE = 1.2;

const bodies = new Map();

/** One skinned geometry per look: six rigid parts, one draw call per person. */
function bodyGeometry(look) {
  const key = JSON.stringify(look);
  const hit = bodies.get(key);
  if (hit) return hit;
  const builders = { torso: buildTorso, head: buildHead, armL: buildArm, armR: buildArm, legL: buildLeg, legR: buildLeg };
  const parts = RIG.map(([name], index) => {
    const p = new PropBuilder(`person:${name}:${key}`);
    p.grounding = 0;
    builders[name](p, look);
    const { geometry } = p.finish().buckets[0];
    if (name === "head") geometry.scale(HEAD_SCALE, HEAD_SCALE, HEAD_SCALE);
    const [x, y, z] = bindPosition(index);
    geometry.translate(x, y, z);
    const n = geometry.attributes.position.count;
    const skin = new Uint16Array(n * 4);
    const weight = new Float32Array(n * 4);
    for (let i = 0; i < n; i += 1) { skin[i * 4] = index; weight[i * 4] = 1; }
    geometry.setAttribute("skinIndex", new BufferAttribute(skin, 4));
    geometry.setAttribute("skinWeight", new BufferAttribute(weight, 4));
    return geometry;
  });
  const merged = mergeGeometries(parts, false);
  bodies.set(key, merged);
  return merged;
}

function bindPosition(index) {
  const [, parent, x, y, z] = RIG[index];
  if (parent < 0) return [x, y, z];
  const [px, py, pz] = bindPosition(parent);
  return [px + x, py + y, pz + z];
}

function buildTorso(p, look) {
  const { outfit, color, accent, skin } = look;
  const dark = shade(color, 0.6);
  const lapel = (c, w = 0.055) => p.mirror((s) => p.box(w, 0.3, 0.02, { at: [s * 0.065, 0.3, 0.158], rot: [-0.08, 0, s * 0.3], color: c, bevel: 0.008, mat: "satin" }));
  const buttons = (c, n = 3, x = 0, y = 0.05) => {
    for (let i = 0; i < n; i += 1) p.sphere(0.012, { at: [x, y + i * 0.075, 0.172], color: c, mat: "metal", seg: 8 });
  };
  const bow = (c) => {
    p.mirror((s) => p.cone(0.034, 0.066, { at: [s * 0.036, 0.462, 0.15], rot: [0, 0, s * Math.PI / 2], color: c, seg: 8 }));
    p.sphere(0.017, { at: [0, 0.462, 0.16], color: c, seg: 8 });
  };
  const trunk = (c, mat = "fabric", wide = 1) => p.lathe([
    [0.001, -0.04], [0.15 * wide, -0.04], [0.168 * wide, 0.02], [0.156, 0.16], [0.176, 0.32], [0.165, 0.42], [0.098, 0.49], [0.001, 0.5],
  ], { color: c, mat, scale: [1.08, 1, 0.86], seg: 22 });
  const shirt = (c = 0xf6f1e8) => p.box(0.12, 0.38, 0.03, { at: [0, 0.29, 0.146], color: c, bevel: 0.012 });
  const neck = () => p.cyl(0.058, 0.066, 0.12, { at: [0, 0.52, 0], color: shade(skin, 0.92), mat: "satin", seg: 12 });
  neck();
  switch (outfit) {
    case "tux": trunk(color); shirt(); lapel(dark, 0.06); bow(0x0c0a10); buttons(0x1a1820, 2); break;
    case "suit":
      trunk(color); shirt(); lapel(dark);
      p.extrude([[-0.02, 0.44], [0.02, 0.44], [0.028, 0.2], [0, 0.15], [-0.028, 0.2]], 0.014, { at: [0, 0, 0.168], color: accent, mat: "satin" });
      break;
    case "dealer":
      trunk(0xf4efe6); // shirt
      p.lathe([[0.001, -0.02], [0.158, -0.02], [0.17, 0.02], [0.16, 0.16], [0.182, 0.31], [0.15, 0.36]], { color, mat: "satin", scale: [1.09, 1, 0.88] });
      p.box(0.1, 0.2, 0.03, { at: [0, 0.34, 0.15], color: 0xf4efe6, rot: [0, 0, Math.PI / 4], scale: [0.8, 0.5, 1], bevel: 0.01 });
      bow(accent); buttons(PAL.gold, 3);
      p.box(0.07, 0.03, 0.012, { at: [0.1, 0.3, 0.158], color: PAL.gold, mat: "metal", bevel: 0.004 });
      break;
    case "gown":
      p.lathe([[0.27, -0.52], [0.235, -0.38], [0.165, -0.08], [0.126, 0.1], [0.162, 0.3], [0.15, 0.36], [0.001, 0.37]], { color, mat: "satin", scale: [1.04, 1, 0.9], grad: shade(color, 1.35), seg: 26 });
      p.lathe([[0.15, 0.35], [0.14, 0.43], [0.07, 0.49], [0.001, 0.5]], { color: skin, scale: [1.08, 1, 0.8] });
      p.torus(0.085, 0.009, { at: [0, 0.455, 0.012], rot: [Math.PI / 2 - 0.2, 0, 0], color: PAL.goldLight, mat: "metal" });
      break;
    case "cocktail":
      p.lathe([[0.25, -0.36], [0.222, -0.24], [0.17, -0.06], [0.13, 0.1], [0.162, 0.28], [0.15, 0.35], [0.001, 0.36]], { color, mat: "satin", scale: [1.04, 1, 0.9], seg: 26 });
      p.lathe([[0.15, 0.34], [0.14, 0.43], [0.07, 0.49], [0.001, 0.5]], { color: skin, scale: [1.08, 1, 0.8] });
      p.torus(0.145, 0.014, { at: [0, 0.09, 0], rot: [Math.PI / 2, 0, 0], color: accent, mat: "metal", scale: [1.04, 0.9, 1] });
      break;
    case "polo":
      trunk(color); p.mirror((s) => p.box(0.07, 0.03, 0.05, { at: [s * 0.045, 0.475, 0.1], rot: [0.3, 0, s * -0.3], color: shade(color, 1.25), bevel: 0.01 }));
      buttons(0xf4efe6, 2, 0, 0.34); break;
    case "aloha": {
      trunk(color);
      const petals = [0xffe3a1, 0xff7f6e, 0x7fe0c8, 0xffffff];
      for (let i = 0; i < 22; i += 1) {
        const a = p.rand() * Math.PI * 2; const y = 0.02 + p.rand() * 0.38;
        const r = 0.168;
        p.sphere(0.022, { at: [Math.sin(a) * r * 1.08, y, Math.cos(a) * r * 0.87], scale: [1, 1, 0.45], rot: [0, a, 0], color: petals[i % 4], seg: 7, mat: "matte" });
      }
      p.extrude([[-0.05, 0.47], [0.05, 0.47], [0, 0.33]], 0.02, { at: [0, 0, 0.148], color: skin });
      break;
    }
    case "swim":
      p.lathe([[0.001, -0.04], [0.15, -0.04], [0.156, 0.02], [0.142, 0.14], [0.168, 0.32], [0.158, 0.42], [0.09, 0.49], [0.001, 0.5]], { color: skin, scale: [1.08, 1, 0.84], mat: "satin" });
      p.lathe([[0.15, -0.06], [0.166, -0.03], [0.163, 0.05]], { color, scale: [1.08, 1, 0.88] });
      break;
    case "security":
      trunk(color); lapel(dark); shirt(0x22242e);
      p.box(0.055, 0.07, 0.014, { at: [0.105, 0.31, 0.15], color: PAL.gold, mat: "metal", bevel: 0.01 });
      p.torus(0.162, 0.016, { at: [0, 0.0, 0], rot: [Math.PI / 2, 0, 0], color: 0x111016, scale: [1.08, 0.9, 1] });
      p.box(0.05, 0.09, 0.04, { at: [-0.16, 0.04, 0.05], color: 0x15151c, bevel: 0.01 });
      break;
    case "valet":
      trunk(color); buttons(PAL.goldLight, 4, -0.045); buttons(PAL.goldLight, 4, 0.045);
      p.mirror((s) => p.box(0.1, 0.022, 0.07, { at: [s * 0.15, 0.44, 0], color: PAL.gold, mat: "metal", bevel: 0.008 }));
      break;
    case "chef": trunk(0xf5f2ec); buttons(0x2a2a30, 4, -0.05); buttons(0x2a2a30, 4, 0.05); p.torus(0.09, 0.024, { at: [0, 0.485, 0], rot: [Math.PI / 2, 0, 0], color: accent }); break;
    case "hoodie":
      trunk(color, "fabric", 1.05); p.torus(0.1, 0.045, { at: [0, 0.47, -0.03], rot: [Math.PI / 2 + 0.3, 0, 0], color: shade(color, 0.85), mat: "fabric" });
      p.box(0.19, 0.1, 0.03, { at: [0, 0.06, 0.145], color: shade(color, 0.85), bevel: 0.02 }); break;
    case "showgirl":
      p.lathe([[0.001, -0.06], [0.15, -0.05], [0.13, 0.1], [0.158, 0.28], [0.142, 0.34]], { color, mat: "gloss", scale: [1.05, 1, 0.88] });
      p.lathe([[0.15, 0.33], [0.14, 0.43], [0.07, 0.49], [0.001, 0.5]], { color: skin, scale: [1.08, 1, 0.8] });
      for (let i = 0; i < 9; i += 1) {
        const a = -1.2 + (i / 8) * 2.4;
        p.group({ at: [0, 0.2, -0.14], rot: [0.25, 0, a] }, () => {
          p.capsule(0.07, 0.5, { at: [0, 0.4, 0], scale: [1, 1, 0.35], color, grad: shade(color, 1.6), mat: "fabric", seg: 10 });
        });
      }
      break;
    case "concierge":
      trunk(color); shirt(); lapel(accent); p.box(0.04, 0.04, 0.01, { at: [0.1, 0.33, 0.152], color: PAL.goldLight, mat: "metal", bevel: 0.01 }); break;
    case "biker": trunk(0x1b1a20, "gloss"); shirt(0xd8d4cc); p.mirror((s) => p.box(0.05, 0.06, 0.02, { at: [s * 0.06, 0.45, 0.13], rot: [0, 0, s * 0.5], color: 0x2c2a32, mat: "gloss" })); break;
    case "robe":
      p.lathe([[0.24, -0.4], [0.235, -0.36], [0.175, -0.04], [0.15, 0.1], [0.178, 0.32], [0.165, 0.42], [0.1, 0.49], [0.001, 0.5]], { color, mat: "fabric", scale: [1.06, 1, 0.9], seg: 24 });
      p.mirror((s) => p.capsule(0.03, 0.34, { at: [s * 0.045, 0.3, 0.145], rot: [-0.1, 0, s * 0.24], color: shade(color, 1.12), mat: "fabric", seg: 10 }));
      p.torus(0.158, 0.02, { at: [0, 0.1, 0], rot: [Math.PI / 2, 0, 0], color: accent, mat: "fabric", scale: [1.06, 0.9, 1] }); p.capsule(0.016, 0.16, { at: [0.05, 0, 0.17], rot: [0, 0, 0.2], color: accent, mat: "fabric", seg: 8 });
      break;
    default: trunk(color);
  }
}

function buildHead(p, look) {
  const { skin, hair, hairstyle, outfit } = look;
  const hs = { color: hair, mat: "satin" };
  // Skull and jaw, ears, nose.
  p.sphere(0.172, { at: [0, 0.17, 0], scale: [0.94, 1.04, 0.95], color: skin, seg: 24 });
  p.sphere(0.12, { at: [0, 0.075, 0.03], scale: [1.02, 0.78, 0.98], color: skin, seg: 18 });
  p.mirror((s) => p.sphere(0.036, { at: [s * 0.163, 0.145, -0.005], scale: [0.5, 1, 0.8], color: shade(skin, 0.94), seg: 10 }));
  p.sphere(0.022, { at: [0, 0.135, 0.17], scale: [0.85, 1, 0.8], color: shade(skin, 0.95), seg: 10 });
  // Eyes with a catchlight, brows, mouth, cheeks.
  p.mirror((s) => {
    p.sphere(0.026, { at: [s * 0.062, 0.182, 0.148], scale: [0.82, 1.18, 0.45], color: 0x17121a, mat: "gloss", seg: 12 });
    p.sphere(0.008, { at: [s * 0.062 + 0.008, 0.194, 0.16], color: 0xffffff, mat: "glow", seg: 6 });
    p.box(0.056, 0.012, 0.014, { at: [s * 0.064, 0.232, 0.15], rot: [-0.25, s * 0.25, s * -0.1], color: hairstyle === "bald" ? shade(skin, 0.45) : shade(hair, 0.85), bevel: 0.005 });
    p.sphere(0.026, { at: [s * 0.094, 0.115, 0.13], scale: [1, 0.6, 0.35], color: blush(skin), seg: 8 });
  });
  p.torus(0.04, 0.0065, { at: [0, 0.108, 0.146], rot: [0.12, 0, Math.PI + 0.6], arc: Math.PI - 1.2, color: outfit === "gown" || outfit === "cocktail" || outfit === "showgirl" ? 0xb5283e : 0x7e3630, seg: 12, tubeSeg: 6 });
  if (look.beard) p.lathe([[0.001, 0], [0.09, 0.005], [0.128, 0.05], [0.135, 0.1]], { at: [0, -0.02, 0.026], color: shade(hair, 0.95), mat: "fabric", scale: [1.03, 1, 0.98] });
  if (look.glasses) {
    p.mirror((s) => p.torus(0.04, 0.007, { at: [s * 0.062, 0.18, 0.168], color: look.glasses === "shades" ? 0x0b0a10 : PAL.gold, mat: "metal", seg: 18 }));
    if (look.glasses === "shades") p.mirror((s) => p.sphere(0.04, { at: [s * 0.062, 0.18, 0.162], scale: [1, 0.95, 0.25], color: 0x0b0a14, mat: "lacquer", seg: 14 }));
    p.box(0.035, 0.007, 0.007, { at: [0, 0.184, 0.176], color: 0x1a1820, bevel: 0 });
  }
  // Hair volumes.
  const cap = (k = 1, drop = 1.75, y = 0.19) => p.sphere(0.184 * k, { at: [0, y, -0.012], scale: [0.98, 1.02, 0.99], rot: [-0.32, 0, 0], to: drop, seg: 24, ...hs });
  switch (hairstyle) {
    case "short": cap(1.01, 1.55); p.sphere(0.1, { at: [0.03, 0.315, 0.07], scale: [1.25, 0.5, 0.95], ...hs }); break;
    case "side": cap(1.01, 1.6); p.sphere(0.12, { at: [0.055, 0.315, 0.06], scale: [1.15, 0.48, 1], rot: [0, 0, -0.25], ...hs }); p.sphere(0.075, { at: [-0.1, 0.27, 0.09], scale: [0.7, 0.8, 0.9], ...hs }); break;
    case "swept": cap(1.03, 1.65); for (let i = 0; i < 5; i += 1) p.capsule(0.045, 0.14, { at: [-0.1 + i * 0.05, 0.345, 0.01], rot: [1.2, 0, 0], ...hs }); break;
    case "long":
      cap(1.05, 1.75);
      p.capsule(0.15, 0.2, { at: [0, 0.05, -0.075], scale: [1.12, 1, 0.62], ...hs });
      p.mirror((s) => p.capsule(0.05, 0.2, { at: [s * 0.158, 0.06, 0.02], rot: [0, 0, s * 0.06], ...hs }));
      p.sphere(0.1, { at: [0.06, 0.305, 0.09], scale: [1.2, 0.5, 0.7], rot: [0, 0, -0.4], ...hs }); break;
    case "bun": cap(1.03, 1.65); p.sphere(0.085, { at: [0, 0.37, -0.07], ...hs }); p.torus(0.05, 0.012, { at: [0, 0.325, -0.05], rot: [1.2, 0, 0], color: look.accent, mat: "metal" }); break;
    case "ponytail": cap(1.03, 1.65); p.capsule(0.055, 0.24, { at: [0, 0.13, -0.225], rot: [0.32, 0, 0], ...hs }); p.torus(0.038, 0.014, { at: [0, 0.265, -0.175], rot: [0.9, 0, 0], color: look.accent }); break;
    case "curly": for (let i = 0; i < 26; i += 1) { const a = p.rand() * 6.28; const e = 0.25 + p.rand() * 1.15; p.sphere(0.058, { at: [Math.cos(a) * Math.cos(e) * 0.155, 0.19 + Math.sin(e) * 0.16, Math.sin(a) * Math.cos(e) * 0.15 - 0.035], ...hs, seg: 9 }); } cap(1, 1.5); break;
    case "afro": p.sphere(0.24, { at: [0, 0.255, -0.05], scale: [1.02, 0.96, 0.95], ...hs, mat: "fabric" }); break;
    case "buzz": cap(0.985, 1.5); break;
    default: break;
  }
  const hatColor = look.hatColor ?? look.color;
  if (look.hat === "cap") {
    p.sphere(0.192, { at: [0, 0.215, -0.01], to: 1.5, color: hatColor, mat: "fabric" });
    p.cyl(0.13, 0.13, 0.016, { at: [0, 0.225, 0.15], scale: [1.05, 1, 0.85], color: shade(hatColor, 0.8) });
  } else if (look.hat === "pillbox") {
    p.cyl(0.145, 0.15, 0.1, { at: [0, 0.35, -0.01], color: hatColor, mat: "fabric" }); p.torus(0.15, 0.011, { at: [0, 0.31, -0.01], rot: [Math.PI / 2, 0, 0], color: PAL.goldLight, mat: "metal" });
  } else if (look.hat === "fedora") {
    p.cyl(0.29, 0.29, 0.016, { at: [0, 0.285, -0.01], color: hatColor, mat: "fabric", seg: 28 }); p.cyl(0.135, 0.17, 0.15, { at: [0, 0.36, -0.01], color: hatColor, mat: "fabric" }); p.torus(0.17, 0.014, { at: [0, 0.305, -0.01], rot: [Math.PI / 2, 0, 0], color: look.accent });
  } else if (look.hat === "chef") {
    p.cyl(0.15, 0.155, 0.12, { at: [0, 0.35, 0], color: 0xfaf7f0, mat: "fabric" }); p.sphere(0.19, { at: [0, 0.45, 0], scale: [1, 0.6, 1], color: 0xfaf7f0, mat: "fabric" });
  } else if (look.hat === "plume") {
    p.torus(0.17, 0.02, { at: [0, 0.27, 0], rot: [Math.PI / 2 - 0.2, 0, 0], color: PAL.goldLight, mat: "metal" });
    for (let i = 0; i < 7; i += 1) p.group({ at: [0, 0.3, -0.05], rot: [-0.15, 0, -0.75 + i * 0.25] }, () => p.capsule(0.05, 0.3, { at: [0, 0.25, 0], scale: [1, 1, 0.3], color: hatColor, grad: 0xffffff, mat: "fabric" }));
  } else if (look.hat === "sunhat") {
    p.lathe([[0.38, 0], [0.32, 0.012], [0.212, 0.02], [0.206, 0.1], [0.14, 0.17], [0.001, 0.185]], { at: [0, 0.255, -0.01], color: 0xe6cf98, mat: "fabric" }); p.torus(0.212, 0.014, { at: [0, 0.295, -0.01], rot: [Math.PI / 2, 0, 0], color: look.accent });
  } else if (look.hat === "headset") {
    p.torus(0.185, 0.013, { at: [0, 0.18, 0], color: 0x15151c, arc: Math.PI }); p.mirror((s) => p.cyl(0.045, 0.045, 0.04, { at: [s * 0.18, 0.17, 0], rot: [0, 0, Math.PI / 2], color: 0x22222c }));
  }
}

const BARE_ARMS = new Set(["gown", "cocktail", "swim", "showgirl"]);
const SHORT_SLEEVES = new Set(["polo", "aloha"]);
const BARE_LEGS = new Set(["gown", "cocktail", "swim", "showgirl"]);

function buildArm(p, look) {
  const sleeve = look.outfit === "dealer" ? 0xf4efe6 : look.outfit === "chef" ? 0xf5f2ec : look.outfit === "biker" ? 0x1b1a20 : look.color;
  const bare = BARE_ARMS.has(look.outfit);
  const short = SHORT_SLEEVES.has(look.outfit);
  p.sphere(0.06, { at: [0, 0, 0], color: bare ? look.skin : sleeve, seg: 12 });
  p.capsule(short ? 0.057 : 0.049, 0.13, { at: [0, -0.09, 0], color: bare ? look.skin : sleeve, mat: bare ? "satin" : "fabric", seg: 12 });
  p.capsule(0.043, 0.15, { at: [0, -0.255, 0.018], rot: [-0.13, 0, 0], color: bare || short ? look.skin : sleeve, mat: bare || short ? "satin" : "fabric", seg: 12 });
  if (["tux", "suit", "concierge"].includes(look.outfit)) p.cyl(0.046, 0.046, 0.022, { at: [0, -0.345, 0.03], color: 0xf6f1e8, seg: 12 });
  p.sphere(0.047, { at: [0, -0.39, 0.036], scale: [0.85, 1.1, 0.9], color: look.skin, seg: 12 });
}

function buildLeg(p, look) {
  const bare = BARE_LEGS.has(look.outfit);
  const trouser = { dealer: 0x17161d, chef: 0x3c3f4a, polo: 0xc9b48c, aloha: 0xd8c6a0, hoodie: 0x33415c, biker: 0x20242e, valet: 0x15141b }[look.outfit] ?? shade(look.color, 0.82);
  const c = bare ? look.skin : trouser;
  const mat = bare ? "satin" : "fabric";
  if (look.outfit === "swim") p.capsule(0.078, 0.08, { at: [0, -0.06, 0], color: look.color, mat: "fabric" });
  p.capsule(0.07, 0.15, { at: [0, -0.12, 0], color: c, mat, seg: 12 });
  p.capsule(0.055, 0.2, { at: [0, -0.33, 0], color: c, mat, seg: 12 });
  const shoe = look.outfit === "swim" ? 0xd98a4a : bare ? look.accent : (["hoodie", "polo", "aloha"].includes(look.outfit) ? 0xf0ece4 : 0x141218);
  p.sphere(0.066, { at: [0, -0.505, 0.036], scale: [0.86, 0.72, 1.6], color: shoe, mat: bare || !["hoodie", "polo", "aloha"].includes(look.outfit) ? "gloss" : "satin", seg: 14 });
}

// ─── Rig ───────────────────────────────────────────────────────────────────

const FACE_ANGLE = { down: 0, up: Math.PI, left: -Math.PI / 2, right: Math.PI / 2 };

export class Person {
  constructor(look = {}) {
    this.root = new Group();
    this.body = new Group();
    this.root.add(this.body);
    this.phase = (hashString(JSON.stringify(look)) % 628) / 100;
    this.angle = 0;
    this.targetAngle = 0;
    this.pose = "idle";
    this.speed = 0;
    this._stride = 0;
    this._blend = 0;
    this.setLook(look);
  }

  setLook(look) {
    this.look = { ...DEFAULT, ...look };
    this.body.clear();
    const bones = [];
    for (const [name, parent, x, y, z] of RIG) {
      const bone = new Bone();
      bone.position.set(x, y, z);
      this[name] = bone;
      if (parent >= 0) bones[parent].add(bone);
      bones.push(bone);
    }
    const mesh = new SkinnedMesh(bodyGeometry(this.look), finishMaterial("figure"));
    mesh.add(bones[0], bones[4], bones[5]);
    mesh.updateMatrixWorld(true);
    mesh.bind(new Skeleton(bones));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.boundingSphere = new Sphere(new Vector3(0, 0.95, 0), 1.6);
    this.mesh = mesh;
    this.body.add(mesh);
    this.root.scale.set(this.look.height * this.look.build, this.look.height, this.look.height * this.look.build);
  }

  face(direction, instant = false) {
    this.targetAngle = typeof direction === "number" ? direction : (FACE_ANGLE[direction] ?? 0);
    if (instant) this.angle = this.targetAngle;
  }

  faceToward(dx, dz) { if (dx || dz) this.face(Math.atan2(dx, dz)); }

  /** @param {number} dt seconds @param {number} t clock @param {number} speed tiles per second */
  update(dt, t, speed = 0) {
    let turn = this.targetAngle - this.angle;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    this.angle += turn * Math.min(1, dt * 14);
    this.root.rotation.y = this.angle;

    const moving = speed > 0.05;
    this._blend += ((moving ? 1 : 0) - this._blend) * Math.min(1, dt * 12);
    this._stride += dt * (5.2 + speed * 0.95);
    const w = this._blend;
    const s = Math.sin(this._stride);
    const amp = (speed > 6.8 ? 0.95 : 0.62) * w;
    const c = t * 1.6 + this.phase;
    const breathe = Math.sin(c) * (1 - w);

    this.legL.rotation.set(s * amp, 0, 0);
    this.legR.rotation.set(-s * amp, 0, 0);
    this.armL.rotation.set(-s * amp * 0.85, 0, 0.12 + breathe * 0.02);
    this.armR.rotation.set(s * amp * 0.85, 0, -0.12 - breathe * 0.02);
    this.body.position.y = Math.abs(Math.cos(this._stride)) * 0.045 * w;
    this.torso.position.y = HIP + breathe * 0.006;
    this.torso.rotation.set(speed > 6.8 ? 0.16 * w : 0.05 * w, s * 0.07 * w, 0);
    this.head.rotation.set(-0.03 * w, Math.sin(c * 0.37) * 0.22 * (1 - w), Math.sin(c * 0.5) * 0.03 * (1 - w));

    if (!moving && this.pose !== "idle") this._applyPose(t + this.phase);
  }

  _applyPose(t) {
    const { armL, armR, legL, legR, torso, head } = this;
    switch (this.pose) {
      case "deal": {
        const k = (Math.sin(t * 2.2) + 1) / 2;
        armL.rotation.set(-1.05, 0.35, 0.05); armR.rotation.set(-1.0 - k * 0.45, -0.35 + k * 0.7, -0.05);
        torso.rotation.set(0.1, (k - 0.5) * 0.14, 0); head.rotation.set(0.16, Math.sin(t * 0.7) * 0.3, 0); break;
      }
      case "play": {
        const k = Math.max(0, Math.sin(t * 1.4)) ** 6;
        armR.rotation.set(-1.25 + k * 0.35, 0, -0.05); armL.rotation.set(-0.55, 0.2, 0.1); head.rotation.set(0.05, 0, 0); break;
      }
      case "sit":
        this.body.position.y = -0.16; legL.rotation.x = legR.rotation.x = -1.45;
        armL.rotation.set(-0.75, 0.2, 0.1); armR.rotation.set(-0.85 + Math.sin(t * 0.8) * 0.12, -0.2, -0.1); break;
      case "cheer":
        armL.rotation.set(-2.7 + Math.sin(t * 7) * 0.2, 0, 0.3); armR.rotation.set(-2.7 + Math.cos(t * 7) * 0.2, 0, -0.3);
        this.body.position.y = Math.abs(Math.sin(t * 5)) * 0.1; break;
      case "dance": {
        const b = t * 6.2;
        this.body.position.y = Math.abs(Math.sin(b)) * 0.06; torso.rotation.set(0, Math.sin(b * 0.5) * 0.35, Math.sin(b) * 0.08);
        armL.rotation.set(-1.7 + Math.sin(b) * 0.6, 0, 0.35); armR.rotation.set(-1.7 - Math.sin(b) * 0.6, 0, -0.35);
        legL.rotation.x = Math.sin(b) * 0.22; legR.rotation.x = -Math.sin(b) * 0.22; head.rotation.set(Math.sin(b * 2) * 0.08, 0, 0); break;
      }
      case "drink": {
        const k = Math.max(0, Math.sin(t * 0.9)) ** 8;
        armR.rotation.set(-1.0 - k * 1.1, -0.35 - k * 0.3, 0); head.rotation.x = -k * 0.18; break;
      }
      case "wave": armR.rotation.set(-2.6, 0, -0.35 + Math.sin(t * 6) * 0.3); break;
      case "serve": armR.rotation.set(-1.5, 0, -0.25); armL.rotation.set(-0.2, 0, 0.12); break;
      case "guard": armL.rotation.set(-0.55, 0.9, 0.12); armR.rotation.set(-0.55, -0.9, -0.12); head.rotation.y = Math.sin(t * 0.4) * 0.5; break;
      default: break;
    }
  }
}

export { lookFromPalette, randomGuest } from "./looks.js";
