/** Heads: face, eyes with working lids, hair with partings and strands, beards, glasses and hats. */
import { B, bump, clamp, dim, lerp, lin, mix, smoothstep, table } from "./figure-mesh.js";

const HATS_THAT_COVER = new Set(["cap", "pillbox", "fedora", "chef", "sunhat", "cowboy", "beanie", "bucket", "tophat", "helm", "nemes", "jester"]);
const CY = 1.297; const RX = 0.186; const RY = 0.207; const RZ = 0.19;
/** Eye line, and how far forward the eyeball sits; people.js puts the lid and eye bones here. */
export const EYE = { y: 1.3, z: 0.139, x: 0.069 };
const GOLD = 0xe2ac4a;

/** Point on the skull along a direction, `lift` above the skin. */
function skull(face, dx, dy, dz, lift = 0) {
  const len = Math.hypot(dx, dy, dz) || 1;
  const x = dx / len; const y = dy / len; const z = dz / len;
  const low = Math.max(0, -y);
  const wide = 1 - (1 - face.jaw * 0.82) * low ** 1.3 + 0.03 * bump(y, -0.3, 0.4);
  const deep = z > 0 ? 1 + 0.05 * bump(y, -0.72, 0.4) : 1 - 0.34 * low;
  const n = Math.hypot(x / RX, y / RY, z / RZ);
  return [x * RX * wide + (x / RX / n) * lift, CY + y * RY + (y / RY / n) * lift, z * RZ * deep + (z / RZ / n) * lift];
}
/** Point on the front of the face at a given x and y. */
function facePoint(face, x, y, lift = 0) {
  const dy = clamp((y - CY) / RY, -0.98, 0.98);
  const low = Math.max(0, -dy);
  const dx = x / (RX * (1 - (1 - face.jaw * 0.82) * low ** 1.3 + 0.03 * bump(dy, -0.3, 0.4)));
  return skull(face, dx, dy, Math.sqrt(Math.max(0.01, 1 - dx * dx - dy * dy)), lift);
}

/** @param {import("./figure-mesh.js").Sculptor} s @param {object} look @param {object} f the build from figure-body.js */
export function sculptHead(s, look, f) {
  const { rand } = f;
  const face = {
    jaw: (f.femme ? 0.94 : 1.05) + (rand() - 0.5) * 0.12 + (f.b - 1) * 0.35, wide: 0.96 + rand() * 0.1,
    smile: 0.55 + rand() * 0.7, nose: 0.85 + rand() * 0.4, brow: (rand() - 0.5) * 0.016, lids: rand() * 0.16, iris: look.eyes ?? pickEyes(look, rand),
  };
  s.bind = B.head;
  paintFace(s, look, f, face);
  eyes(s, look, f, face);
  mouth(s, look, f, face);
  ears(s, look, f, face);
  const covered = HATS_THAT_COVER.has(look.hat);
  if (look.beard) beard(s, look, f, face);
  hair(s, look, f, face, covered);
  if (look.glasses) glasses(s, look, face);
  if (look.hat) hat(s, look, f, face);
}

function pickEyes(look, rand) {
  const dark = lin(look.skin)[0] < 0.42;
  const list = dark ? [0x5a341c, 0x3e2414, 0x6b4420] : [0x6a4426, 0x3f7fa8, 0x4f8a5c, 0x7a5a30, 0x5d86a0, 0x5a341c];
  return list[Math.floor(rand() * list.length)];
}

function paintFace(s, look, f, face) {
  const skin = lin(look.skin);
  const warm = mix(look.skin, 0xd8483c, 0.3); const deep = dim(look.skin, 0.66);
  const rough = look.beard || f.femme ? 0 : 0.1 + f.rand() * 0.14;
  const shadow = mix(look.skin, look.hairstyle === "bald" ? 0x3a3030 : look.hair, 0.5);
  s.grid(24, 14, (u, w) => {
    const a = (u + 0.5) * Math.PI * 2; const p = (w - 0.5) * Math.PI;
    return skull(face, Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p));
  }, {
    wrap: true, mat: "skin", color: (u, w, x, y, z) => {
      let c = skin;
      if (z > 0.02) {
        const cheek = bump(Math.hypot((Math.abs(x) - 0.105) / 0.055, (y - 1.232) / 0.04), 0, 1.4);
        c = mix(c, warm, cheek * (f.femme ? 0.75 : 0.5));
        const socket = bump(Math.hypot((Math.abs(x) - EYE.x) / 0.06, (y - EYE.y) / 0.062), 0, 1.3);
        c = mix(c, deep, socket * 0.42);
        if (rough) c = mix(c, shadow, rough * smoothstep(-(y - 1.24), 0, 0.05));
      }
      return mix(c, deep, smoothstep(-(y - 1.15), 0, 0.07) * 0.8);
    },
  });
  // Nose: a soft bridge into a rounded tip with nostrils.
  const tip = facePoint(face, 0, 1.246); const k = face.nose;
  s.grid(8, 5, (u, w) => {
    const a = lerp(-1.75, 1.75, u); const y = lerp(1.306, 1.228, w);
    const t = w ** 1.5; const r = lerp(0.013, 0.025 * k, t) * (w > 0.95 ? 0.5 : 1);
    return [Math.sin(a) * r * 1.08, y, facePoint(face, 0, y)[2] - 0.004 + Math.cos(a) * lerp(0.004, 0.034 * (0.7 + 0.3 * k), t) * (w > 0.95 ? 0.35 : 1)];
  }, { mat: "skin", face: [0, 0, 1], color: (u, w) => mix(look.skin, warm, w * 0.3) });
  s.group({ at: [0, 1.238, tip[2]] }, () => { for (const d of [-1, 1]) s.ball([0.012 * k, 0.0105, 0.014], { at: [d * 0.02 * k, 0, 0.004], seg: 8, color: dim(look.skin, 0.93) }); });
  if (f.freckles) for (let i = 0; i < 10; i += 1) {
    const side = i % 2 ? 1 : -1;
    s.ball([0.0035, 0.0035, 0.0012], { at: facePoint(face, side * (0.04 + f.rand() * 0.07), 1.225 + f.rand() * 0.035, 0.0005), seg: 5, rows: 3, color: dim(look.skin, 0.62) });
  }
  if (f.old) for (const d of [-1, 1]) {
    s.tube([facePoint(face, d * 0.034, 1.25, 0.001), facePoint(face, d * 0.052, 1.222, 0.001), facePoint(face, d * 0.055, 1.196, 0.001)], 0.0032, { seg: 4, steps: 5, color: dim(look.skin, 0.7), mat: "skin" });
    s.tube([-1, 0, 1].map((i) => facePoint(face, i * 0.05, 1.392 + d * 0.009 - Math.abs(i) * 0.004, 0.0005)), 0.0028, { seg: 4, steps: 5, color: dim(look.skin, 0.74), mat: "skin" });
  }
}

function eyes(s, look, f, face) {
  const [ex, r] = [0.0425, 0.0505];
  const on = (a, t, k = 1) => [ex * k * Math.sin(a), r * k * Math.cos(a) * Math.sin(t), r * k * Math.cos(a) * Math.cos(t)];
  const shadow = f.glam ? mix(look.skin, mix(look.accent, 0x5a2a4a, 0.45), 0.5) : dim(look.skin, 0.88);
  const lash = f.femme ? 0x140d12 : mix(look.hair, 0x140d12, 0.7);
  const hairy = look.hairstyle === "bald" && !look.beard ? dim(look.skin, 0.36) : mix(look.hair, 0x1a1012, 0.32);
  for (const d of [-1, 1]) {
    const eye = d > 0 ? B.eyeL : B.eyeR;
    s.group({ at: [d * EYE.x, EYE.y, EYE.z], rot: [0, d * 0.13, 0], bind: eye }, () => {
      s.grid(10, 5, (u, w) => on((w - 0.5) * 3, u * Math.PI * 2), { wrap: true, mat: "eye", color: 0xfbf6f0 });
      s.grid(12, 4, (u, w) => {
        const a = u * Math.PI * 2; const q = 0.02 + w * 0.66;
        return [ex * 1.02 * Math.sin(q) * Math.cos(a) * 1.02, r * 1.02 * Math.sin(q) * Math.sin(a), r * 1.025 * Math.cos(q)];
      }, { wrap: true, mat: "eye", face: [0, 0, 1], color: (u, w) => (w < 0.4 ? 0x0a070a : w > 0.9 ? mix(face.iris, 0x0a070a, 0.75) : mix(face.iris, 0xffe8c0, 0.05 + 0.28 * Math.max(0, -Math.sin(u * Math.PI * 2))) )});
    });
    s.group({ at: [d * EYE.x, EYE.y, EYE.z], rot: [0, d * 0.13, 0] }, () => {
      s.ball(0.0098, { at: [-0.0105, 0.0195, r * 0.99], scale: [1, 1.1, 0.45], seg: 7, rows: 4, mat: "spark", color: 0xffffff });
      s.ball(0.0048, { at: [0.012, -0.016, r * 0.985], scale: [1, 1, 0.4], seg: 5, rows: 3, mat: "spark", color: 0xffffff });
      // Lower lid.
      s.grid(8, 2, (u, w) => { const a = lerp(-1.4, 1.4, u); return on(a, lerp(-1.5, -0.66 + 0.26 * (a / 1.4) ** 2, w), 1.07); }, { mat: "skin", color: (u, w) => dim(look.skin, 0.8 + 0.14 * w) });
    });
    // Upper lid and lashes turn on one bone, so a blink is one rotation.
    s.group({ at: [d * EYE.x, EYE.y, EYE.z], rot: [0, d * 0.13, 0], bind: B.lids }, () => {
      const edge = (a) => 0.7 - face.lids - 0.3 * (a / 1.4) ** 2;
      s.grid(8, 4, (u, w) => { const a = lerp(-1.42, 1.42, u); return on(a, lerp(2, edge(a), w), 1.075); }, { mat: "skin", color: (u, w) => mix(look.skin, shadow, smoothstep(w, 0.2, 0.9)) });
      const line = [-1.3, -0.8, -0.2, 0.4, 0.9, 1.3].map((a) => on(a, edge(a), 1.1));
      if (d < 0) line.reverse();
      if (f.femme) { const e = line[5]; line.push([e[0] + d * 0.013, e[1] + 0.012, e[2] - 0.004]); }
      s.tube(line, (t) => (f.femme ? 0.0042 + t * 0.0034 : 0.0038), { seg: 5, steps: 8, mat: "cloth", color: lash });
      if (f.femme) for (const a of [0.55, 0.95]) { const p = on(a * d, edge(a), 1.1); s.tube([p, [p[0] + d * 0.006, p[1] + 0.004, p[2] + 0.01], [p[0] + d * 0.012, p[1] + 0.014, p[2] + 0.013]], (t) => 0.003 * (1.2 - t), { seg: 4, steps: 3, color: lash }); }
    });
    // Brow.
    const arch = f.femme ? 0.012 : 0.006;
    s.tube([0.03, 0.055, 0.082, 0.108].map((x, i) => facePoint(face, d * x, 1.374 + face.brow * (i ? 0.4 : -0.6) + [0.002, arch, arch, -0.008][i], 0.004)),
      (t) => [(f.femme ? 0.0058 : 0.0092) * (1.1 - t * 0.62), 0.0055], { seg: 6, steps: 7, mat: "cloth", color: hairy, up: () => [0, 0, 1] });
  }
}

function mouth(s, look, f, face) {
  const half = 0.04 * face.wide + (face.smile > 0.9 ? 0.005 : 0); const y0 = 1.197;
  const at = (q, drop = 0, lift = 0.002) => { const x = q * half; return facePoint(face, x, y0 + face.smile * 0.016 * q * q - drop, lift); };
  const lip = f.glam ? (look.lips ?? [0xb5283e, 0xc23a5a, 0x8e2440, 0xd04a4a][Math.floor(f.rand() * 4)]) : f.femme ? mix(look.skin, 0xc23a4a, 0.5) : mix(look.skin, 0x8e3a34, 0.42);
  const full = f.femme ? 1.25 : 0.85;
  const opening = (u, w) => [B.head, 1 - w, B.mouth, w];
  s.grid(10, 2, (u, w) => at((u - 0.5) * 1.9, w * 0.002, 0), { mat: "satin", face: [0, 0, 1], color: 0x4a1218, bind: (x, y, z, u, w) => opening(u, w) });
  s.grid(8, 1, (u, w) => at((u - 0.5) * 1.6, w * 0.001, 0.0008), { mat: "eye", face: [0, 0, 1], color: 0xfaf4ea, bind: (x, y, z, u, w) => opening(u, w * 0.42) });
  const line = [-1, -0.6, 0, 0.6, 1];
  s.tube(line.map((q) => at(q, -0.002 * (1 - q * q), 0.003)), (t) => { const k = 1 - (2 * t - 1) ** 2; return [0.002 + 0.0036 * k * full, 0.0045]; }, { seg: 6, steps: 8, mat: "satin", color: dim(lip, 0.86), up: () => [0, 0, 1] });
  s.tube(line.map((q) => at(q * 0.92, 0.0055 * (1 - q * q), 0.003)), (t) => { const k = 1 - (2 * t - 1) ** 2; return [0.001 + 0.0046 * k * full, 0.006 * (0.4 + 0.6 * k)]; }, { seg: 6, steps: 8, mat: "satin", color: lip, up: () => [0, 0, 1], bind: B.mouth });
  // The line between the lips, with a dimple at each corner.
  s.tube(line.map((q) => at(q * 1.1, 0.0015, 0.0055 - 0.003 * Math.abs(q))), 0.0021, { seg: 4, steps: 8, mat: "cloth", color: mix(lip, 0x2a0c10, 0.7) });
}

function ears(s, look, f, face) {
  const skin = dim(look.skin, 0.94);
  for (const d of [-1, 1]) {
    s.group({ at: [d * 0.182, 1.283, -0.008], rot: [0, d * -0.35, d * -0.1] }, () => {
      s.ball([0.013, 0.043, 0.029], { seg: 10, color: (u, w, x, y) => mix(skin, 0xb8483c, 0.16 + 0.1 * bump(y, 1.25, 0.04)) });
      s.tube([[d * 0.006, -0.022, 0.018], [d * 0.01, 0.012, 0.026], [d * 0.011, 0.04, 0.008], [d * 0.01, 0.03, -0.021], [d * 0.008, -0.006, -0.025], [d * 0.004, -0.036, -0.004]], 0.0068, { seg: 5, steps: 10, color: skin, mat: "skin" });
      if (f.glam || look.earrings) {
        const drop = look.earrings === "hoop" || (f.glam && f.rand.pick % 2 === 0);
        if (drop) s.tube([0, 1, 2, 3, 4, 5].map((i) => [d * 0.008, -0.062 + Math.cos(i * 1.047) * 0.021, Math.sin(i * 1.047) * 0.021]), 0.0036, { closed: true, seg: 5, steps: 12, mat: "metal", color: GOLD });
        else { s.ball(0.009, { at: [d * 0.012, -0.04, 0.002], seg: 7, mat: "metal", color: GOLD }); s.ball([0.007, 0.016, 0.007], { at: [d * 0.012, -0.064, 0.002], seg: 6, mat: "spark", color: look.accent }); }
      }
    });
  }
}

// ─── Hair ──────────────────────────────────────────────────────────────────

/** Hairline: how far down the shell reaches, by angle from the front. */
const LINE = [[0, 0.62], [0.5, 0.6], [0.82, 0.46], [1.02, 0.1], [1.2, -0.12], [1.36, -0.1], [1.52, 0.2], [1.74, 0.16], [1.98, -0.4], [2.6, -0.74], [3.15, -0.8]];
const strand = (q) => (Math.sin(q) + Math.sin(q * 2.3 + 1.3) * 0.7 + Math.sin(q * 4.7 + 0.4) * 0.45) / 2.15;

function hair(s, look, f, face, covered) {
  const { hairstyle } = look;
  const { rand } = f;
  if (hairstyle === "bald") return;
  const base = lin(look.hair);
  const bright = 0.3 * base[0] + 0.6 * base[1] + 0.1 * base[2];
  const light = look.streak ? mix(look.hair, look.streak, 0.8) : bright < 0.05 ? mix(look.hair, 0xb8b4d8, 0.1) : mix(look.hair, 0xffe8cc, 0.3); const dark = dim(look.hair, 0.42);
  /** k -1..1: root shadow to highlight. */
  const tone = (k) => (k > 0 ? mix(base, light, Math.min(1, k)) : mix(base, dark, Math.min(1, -k)));
  const sheen = (y, q) => bump(y, 1.45, 0.05) * (0.45 + 0.75 * Math.max(0, q));

  /** The mass of hair over the scalp. `flow(dx, dy, dz)` is constant along a strand. */
  const shell = ({ lift = () => 0.02, flow = (x) => x * 26, line = LINE, groove = 0.0055, part = null, mat = "hair", seg = 36, rows = 11, raise = 0, fade = 0 } = {}) => s.grid(seg, rows, (u, w) => {
    const a = u * Math.PI * 2; const from = Math.abs(a > Math.PI ? a - Math.PI * 2 : a);
    const low = table(line, from) + raise + 0.03 * strand(a * 9);
    const p = lerp(Math.PI / 2, low, w ** 0.9);
    const d = [Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p)];
    const edge = 1 - w ** 7;
    const cut = part == null ? 0 : bump(d[0], part, 0.13) * smoothstep(d[2], -0.35, 0.05);
    return skull(face, ...d, -0.004 + ((covered ? 0.008 : lift(...d)) + (covered ? 0.3 : 1) * groove * strand(flow(...d)) - cut * 0.012) * edge + 0.004 * w);
  }, {
    wrap: true, mat, color: (u, w, x, y, z) => {
      const d = [x / 0.21, (y - CY) / 0.23, z / 0.21]; const q = strand(flow(...d));
      const cut = part == null ? 0 : bump(d[0], part, 0.08) * smoothstep(d[2], -0.3, 0.1) * smoothstep(y, 1.4, 1.46);
      const c = tone(q * 0.55 + sheen(y, q) - 0.35 * w ** 5);
      if (cut > 0.45 && !covered) return mix(c, dim(look.skin, 0.8), (cut - 0.45) * 1.3);
      return fade ? mix(c, look.skin, fade * smoothstep(-(y - 1.4), 0, 0.11)) : c;
    },
  });
  /** One combed lock through directions [dx, dy, dz, lift]. */
  const lock = (points, wide, thick, k = 0, { root = 0.12, ...o } = {}) => s.tube(points.map(([x, y, z, lift]) => skull(face, x, y, z, lift)), (t) => { const q = Math.sin(Math.PI * clamp(root + t * (1 - root), 0, 1)) ** 0.6; return [wide * Math.max(0.12, q), thick * Math.max(0.12, q)]; }, {
    seg: 6, steps: 7, mat: "hair", up: (x, y, z) => [x, y - CY, z], color: (u, w, x, y) => tone(k * 0.45 + sheen(y, 0.5) * 0.8 + (Math.sin(u * Math.PI * 2) > 0.3 ? 0.2 : -0.35) + (w < 0.12 ? -0.4 : 0)), ...o,
  });
  const jit = (k) => (rand() - 0.5) * k;
  /** Hair hanging from the crown to `low`, open around the face. */
  const curtain = ({ low = 0.95, open = 1.12, wave = 0.004, curl = 0, seg = 26, volume = 0.03 }) => s.grid(seg, 9, (u, w) => {
    const a = lerp(open, Math.PI * 2 - open, u); const side = Math.abs(Math.sin(a));
    const y = lerp(1.4, low + 0.02 * strand(u * 31), w);
    const p = skull(face, Math.sin(a), clamp((y - CY) / RY, -0.35, 0.9), Math.cos(a), volume);
    const drop = smoothstep(w, 0.35, 1);
    const g = (0.006 + 0.004 * w) * strand(u * 44) + wave * Math.sin(w * 15 + u * 5) + curl * smoothstep(w, 0.7, 1);
    const pull = 1 - drop * 0.1 + g / 0.2;
    return [p[0] * pull * (1 - 0.06 * w), y, p[2] * pull - (1 - side) * drop * 0.012];
  }, {
    mat: "hair", color: (u, w, x, y) => { const q = strand(u * 44); return tone(q * 0.6 + bump(w, 0.22, 0.14) * 0.7 - (w > 0.85 ? 0.2 : 0)); },
    bind: (x, y) => { const k = smoothstep(-(y - 1.16), 0, 0.2); return [B.head, 1 - k, B.tail, k * 0.5, B.torso, k * 0.5]; },
  });
  const inside = (low, open) => s.grid(14, 3, (u, w) => { const a = lerp(open, Math.PI * 2 - open, u); const y = lerp(1.3, low + 0.03, w); return [Math.sin(a) * 0.165, y, Math.cos(a) * 0.15]; }, { color: dark, mat: "cloth", face: [0, 0, 1], bind: (x, y) => { const k = smoothstep(-(y - 1.16), 0, 0.2); return [B.head, 1 - k * 0.5, B.torso, k * 0.5]; } });
  const pulledBack = (part = null) => shell({ lift: (x, y, z) => 0.013 + 0.012 * bump(z, -0.1, 0.9), flow: (x, y, z) => Math.atan2(x, 0.75 + y * 0.4 + z * 0.12) * 21, groove: 0.0045, part });
  const tie = (at, r, rot) => s.tube([0, 1, 2, 3, 4, 5].map((i) => [Math.cos(i * 1.047) * r, 0, Math.sin(i * 1.047) * r]), 0.011, { at, rot, closed: true, seg: 6, steps: 14, color: look.accent, mat: "satin" });
  /** Loose strands in front of the ears. */
  const wisps = (len = 1.19) => { for (const d of [-1, 1]) { const x = d * 0.168; s.tube([[x * 0.94, 1.4, 0.09], [x * 1.09, 1.33, 0.095], [x * 1.11, len + 0.045, 0.075], [x * 1.0, len + 0.01, 0.098]], (t) => [0.0095 * (1.1 - t), 0.0045], { seg: 5, steps: 7, mat: "hair", color: tone(0.1) }); } };
  /** Long fringe pieces either side of a part. */
  const framing = (part, low) => {
    for (const d of [-1, 1]) for (const i of [0, 1]) {
      const x = part + d * 0.04;
      s.tube([skull(face, x, 0.98, 0.42 - i * 0.2, 0.03), skull(face, x + d * (0.42 + i * 0.12), 0.72, 0.62 - i * 0.2, 0.034), skull(face, d * 0.98, 0.18, 0.42 - i * 0.24, 0.03), [d * (0.192 - i * 0.004), 1.19, 0.07 - i * 0.05], [d * 0.166, low + i * 0.03, 0.085 - i * 0.06]],
        (t) => [0.03 * Math.sin(Math.PI * (0.16 + t * 0.78)) ** 0.7, 0.014], { seg: 6, steps: 11, mat: "hair", up: (px, py, pz) => [px, py > 1.3 ? py - CY : 0, pz], color: (u, w, px, py) => tone((i ? -0.05 : 0.2) + sheen(py, 0.5) * 0.8 + (Math.sin(u * 6.28) > 0.3 ? 0.18 : -0.3)),
          bind: (px, py) => { const k = smoothstep(-(py - 1.16), 0, 0.2); return [B.head, 1 - k * 0.6, B.torso, k * 0.6]; } });
    }
  };

  switch (hairstyle) {
    case "short":
      shell({ lift: (x, y, z) => 0.008 + 0.024 * smoothstep(y, 0.35, 0.85), flow: (x, y, z) => x * 19 + z * 7, groove: 0.007, fade: 0.25 });
      if (!covered) for (let i = 0; i < 12; i += 1) {
        const front = i < 7; const n = front ? i : i - 7; const x = front ? -0.54 + n * 0.18 : -0.42 + n * 0.21; const kick = 0.16 + jit(0.12);
        const z = front ? 0.34 : -0.3;
        lock([[x * 0.72 - 0.04, 0.96, z - 0.42, 0.016], [x * 0.9, 0.98, z, 0.032 + jit(0.01)], [x + kick * 0.6, front ? 0.8 : 0.95, z + 0.36, 0.034 + jit(0.012)], [x * 1.05 + kick, front ? 0.62 + Math.abs(x) * 0.1 : 0.9, z + (front ? 0.52 : 0.6), front ? 0.014 : 0.026]], 0.036, 0.014, jit(0.9), { steps: 8 });
      }
      break;
    case "side": {
      const part = 0.36;
      shell({ part, lift: (x, y, z) => 0.008 + (x < part ? 0.03 : 0.014) * smoothstep(y, 0.3, 0.8), flow: (x, y, z) => (z * 15 + x * 3), groove: 0.006, fade: 0.2 });
      if (covered) break;
      for (let i = 0; i < 8; i += 1) {
        const z = 0.68 - i * 0.2; const h = 0.036 - i * 0.002;
        lock([[part - 0.05, 0.92, z, 0.014], [0.06, 1, z + 0.08, h + 0.01], [-0.42, 0.82, z + 0.14 - i * 0.02, h], [-0.8, 0.46, z * 0.8 + 0.1, 0.02], [-0.95, 0.22, z * 0.6, 0.006]], 0.034, 0.015, (i % 2 ? 0.35 : -0.25) + jit(0.5));
      }
      for (let i = 0; i < 4; i += 1) { const z = 0.55 - i * 0.3; lock([[part + 0.05, 0.9, z, 0.012], [0.66, 0.7, z, 0.018], [0.9, 0.36, z - 0.05, 0.008]], 0.034, 0.01, i % 2 ? 0.2 : -0.2); }
      break;
    }
    case "swept":
      // Combed up off the forehead and back over the crown, short at the sides.
      shell({ lift: (x, y, z) => 0.006 + 0.024 * smoothstep(y, 0.5, 0.85), flow: (x, y, z) => x * 24, groove: 0.006, fade: 0.32 });
      if (covered) break;
      for (let i = 0; i < 8; i += 1) {
        const q = (i - 3.5) / 3.5; const x = q * 0.56 + 0.1 + jit(0.04); const up = (1 - q * q * 0.45) * (0.85 + rand() * 0.4); const lean = -0.42 - 0.12 * q + jit(0.1); const root = 0.58 + (i % 2) * 0.12 + jit(0.05);
        lock([[x + 0.12, root, 0.78 - Math.abs(q) * 0.12, 0.002], [x + 0.14, root + 0.2, 0.72, 0.064 * up + 0.012], [x + lean * 0.4, 1, 0.3, 0.092 * up + 0.006], [x * 0.95 + lean, 0.92, -0.26, 0.048 * up + 0.01], [x * 0.8 + lean * 1.1, 0.5, -0.8, 0.014], [x * 0.6 + lean * 0.7, 0.12 + jit(0.2), -1, 0.001]],
          0.039 + (i % 3) * 0.005 - Math.abs(q) * 0.006, 0.02, [0.5, -0.25, 0.2, -0.45][i % 4] + jit(0.3), { steps: 11, root: 0.03 });
      }
      // The one lock that never stays put.
      lock([[0.3, 0.86, 0.5, 0.05], [0.4, 0.72, 0.72, 0.075], [0.44, 0.52, 0.86, 0.05], [0.34, 0.34, 0.94, 0.022]], 0.02, 0.011, 0.4, { steps: 7 });
      break;
    case "pomp":
      shell({ lift: (x, y, z) => 0.01 + 0.04 * smoothstep(y, 0.5, 0.9), flow: (x) => x * 22, groove: 0.006, line: LINE.map(([a, p]) => [a, a > 1 && a < 1.4 ? p - 0.32 : p]) });
      if (covered) break;
      for (let i = 0; i < 9; i += 1) {
        const q = (i - 4) / 4; const x = q * 0.5; const up = 1 - q * q * 0.5;
        lock([[x, 0.7, 0.74, 0.012], [x * 1.05, 0.78, 0.86, 0.075 * up], [x, 1, 0.46, 0.098 * up], [x * 0.9, 0.98, -0.2, 0.06 * up + 0.01], [x * 0.7, 0.4, -0.9, 0.016]], 0.034, 0.024, (i % 2 ? 0.6 : -0.2) + jit(0.3), { steps: 10 });
      }
      break;
    case "pixie":
      shell({ part: 0.3, lift: () => 0.02, flow: (x, y, z) => z * 13 + x * 6 });
      if (covered) break;
      for (let i = 0; i < 12; i += 1) {
        const z = 0.8 - (i % 6) * 0.3; const side = i < 6 ? -1 : 1; const reach = side < 0 ? 1 : 0.7;
        lock([[0.28, 0.95, z * 0.7, 0.016], [0.28 + side * 0.4 * reach, 0.82, z, 0.04], [side * 0.92, 0.3, z * 0.9 + (i % 6 === 0 ? 0.3 : 0), 0.022], [side * 1.02, 0.02, z * 0.7, 0.008]], 0.034, 0.014, (i % 2 ? 0.45 : -0.2) + jit(0.4));
      }
      break;
    case "long": case "wavy": {
      const part = hairstyle === "long" ? 0.06 : 0.3; const wave = hairstyle === "wavy" ? 0.013 : 0.004;
      const low = look.gown ? 0.9 : 0.93;
      shell({ part, lift: () => 0.028, flow: (x, y, z) => z * 17 + (x - part) * 2, line: LINE.map(([a, p]) => [a, a > 0.6 ? Math.min(p, 0.1) : p]) });
      curtain({ low, wave }); inside(low, 1.2);
      if (!covered) framing(part, low + 0.06); else wisps(1.05);
      break;
    }
    case "bob":
      shell({ part: -0.2, lift: () => 0.028, flow: (x, y, z) => z * 17, line: LINE.map(([a, p]) => [a, a > 0.6 ? Math.min(p, 0.1) : p]) });
      curtain({ low: 1.1, open: 0.98, curl: -0.035, volume: 0.04 }); inside(1.12, 1.05);
      if (!covered) for (let i = 0; i < 7; i += 1) { const x = -0.5 + i * 0.17; lock([[-0.2, 0.95, 0.4, 0.024], [x * 0.7, 0.82, 0.72, 0.034], [x * 1.15, 0.5, 0.94, 0.014]], 0.036, 0.012, i % 2 ? 0.35 : -0.1); }
      break;
    case "bun": case "updo": {
      pulledBack(hairstyle === "updo" ? 0.3 : null); wisps();
      const at = covered ? [0, 1.2, -0.2] : hairstyle === "updo" ? [0, 1.42, -0.17] : [0, 1.5, -0.1];
      const r = hairstyle === "updo" ? 0.1 : 0.084;
      s.ball([r, r * 0.86, r], { at, rot: [-0.55, 0, 0], seg: 16, mat: "hair", color: (u, w) => tone(strand(u * 12.6 + w * 13) * 0.8 + bump(w, 0.32, 0.2) * 0.7) });
      tie([at[0], at[1] - r * 0.62, at[2] + 0.035], r * 0.62, [-0.55, 0, 0]);
      break;
    }
    case "ponytail": case "braid": {
      pulledBack(); wisps(1.22);
      const root = covered ? [0, 1.24, -0.19] : [0, 1.43, -0.17];
      const sway = (x, y) => { const k = smoothstep(-(y - root[1]), 0, 0.12); return [B.head, 1 - k, B.tail, k]; };
      tie([root[0], root[1], root[2] - 0.02], 0.036, [1.05, 0, 0]);
      if (hairstyle === "braid") for (let i = 0; i < 9; i += 1) s.ball([0.042 - i * 0.002, 0.036, 0.034], { at: [i % 2 ? 0.013 : -0.013, root[1] - 0.04 - i * 0.045, root[2] - 0.05 - 0.02 * Math.sin(i * 0.4)], rot: [0, 0, i % 2 ? 0.6 : -0.6], seg: 8, mat: "hair", color: (u, w) => tone(strand(u * 9 + i) * 0.6 + (w < 0.5 ? 0.3 : -0.3)), bind: sway });
      else for (let i = 0; i < 5; i += 1) {
        const q = (i - 2) * 0.02;
        s.tube([root, [q * 1.6, root[1] + 0.012, root[2] - 0.07 - (i % 2) * 0.012], [q * 2.2, root[1] - 0.12, root[2] - 0.1 - (i % 2) * 0.01], [q * 1.9, root[1] - 0.26, root[2] - 0.07], [q * 0.6 + jit(0.03), root[1] - 0.37 - jit(0.05), root[2] - 0.085]], (t) => [0.034 * Math.sin(Math.PI * (0.18 + t * 0.78)) ** 0.7, 0.024 * (1.1 - t * 0.6)], { seg: 6, steps: 10, mat: "hair", color: (u, w) => tone((i % 2 ? 0.25 : -0.15) + bump(w, 0.25, 0.18) * 0.7 + (Math.sin(u * 6.28) > 0 ? 0.1 : -0.25)), bind: sway });
      }
      break;
    }
    case "curly": {
      const curl = (a, p) => Math.abs(Math.sin(a * 5.5 + Math.sin(p * 7) * 1.4) * Math.sin(p * 8.5 + Math.sin(a * 4) * 1.1)) ** 0.7;
      const low = LINE.map(([a, p]) => [a, a > 1.3 ? (f.femme ? -0.75 : -0.3) : p]);
      s.grid(44, 14, (u, w) => {
        const a = u * Math.PI * 2; const from = Math.abs(a > Math.PI ? a - Math.PI * 2 : a); const p = lerp(Math.PI / 2, table(low, from), w ** 0.94);
        return skull(face, Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p), -0.004 + (covered && p > 0.4 ? 0.01 : 0.018 + 0.044 * curl(a, p)) * (1 - w ** 9));
      }, { wrap: true, mat: "hair", color: (u, w, x, y) => { const a = u * Math.PI * 2; const from = Math.abs(a > Math.PI ? a - Math.PI * 2 : a); const k = curl(a, lerp(Math.PI / 2, table(low, from), w ** 0.94)); return tone(k * 1.5 - 0.95 + sheen(y, 0.5) * 0.5); } });
      if (!covered) for (let i = 0; i < 15; i += 1) {
        const front = i < 8; const a = front ? (i - 3.5) * 0.26 : (i - 7) * 1.05; const p = front ? 0.72 + (i % 2) * 0.16 : 0.95 + jit(0.2);
        const r = 0.034 + rand() * 0.012; const k = jit(0.6);
        s.ball([r, r * 0.86, r], { at: skull(face, Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p), 0.028), rot: [jit(2), jit(2), jit(2)], seg: 8, rows: 4, mat: "hair", color: (u, w, x, y) => tone(k + strand(u * 6.28 + w * 7) * 0.5 + sheen(y, 0.4)) });
      }
      break;
    }
    case "afro": {
      const r = covered ? 0.215 : 0.258; const low = covered ? 1.4 : 9;
      const tuft = (u, w) => Math.sin(u * 88 + Math.sin(w * 9) * 2) * Math.sin(w * 34 + Math.sin(u * 19) * 2);
      s.grid(32, 16, (u, w) => {
        const a = u * Math.PI * 2; const from = Math.abs(a > Math.PI ? a - Math.PI * 2 : a);
        const p = lerp(Math.PI / 2, lerp(0.52, -0.66, smoothstep(from, 0.7, 1.75)), w); const edge = 1 - w ** 8 * 0.26 - 0.1 * smoothstep(-p, -0.1, 0.7);
        const q = (r + 0.01 * tuft(u, w)) * edge;
        return [Math.sin(a) * Math.cos(p) * q, Math.min(low, 1.335 + Math.sin(p) * q * 0.96), Math.cos(a) * Math.cos(p) * q - 0.034];
      }, { wrap: true, mat: "cloth", color: (u, w, x, y) => tone(tuft(u, w) * 0.7 + bump(y, 1.52, 0.1) * 0.7 - 0.35 * w) });
      break;
    }
    case "locs":
      shell({ lift: () => 0.02, flow: (x, y, z) => Math.atan2(x, z) * 9, groove: 0.009 });
      for (let i = 0; i < 20; i += 1) {
        const a = lerp(1.0, Math.PI * 2 - 1.0, i / 19) + jit(0.08); const x = Math.sin(a); const z = Math.cos(a); const low = 0.95 + rand() * 0.07;
        s.tube([skull(face, x * 0.4, 0.95, z * 0.4 - 0.1, covered ? 0.008 : 0.024), skull(face, x, 0.35, z, 0.026), [x * 0.2, 1.17, z * 0.19 - 0.01], [x * 0.18, low, z * 0.18 - 0.02]], (t) => 0.0135 * (1 - t * 0.25), {
          seg: 5, steps: 8, mat: "cloth", color: (u, w) => tone(Math.sin(w * 50) * 0.4 + (i % 3 ? 0 : 0.35) - 0.1), bind: (px, py) => { const k = smoothstep(-(py - 1.2), 0, 0.2); return [B.head, 1 - k, B.tail, k * 0.5, B.torso, k * 0.5]; } });
      }
      break;
    case "balding":
      shell({ lift: () => 0.012, flow: (x, y, z) => y * 15 + z * 5, raise: 0, line: LINE.map(([a, p]) => [a, a < 1 ? 1.5 : p]) });
      break;
    case "buzz":
      shell({ lift: () => 0.009, flow: (x, y, z) => x * 60 + z * 47, groove: 0.0015, mat: "cloth", fade: 0.5, seg: 32, rows: 10 });
      break;
    default: shell();
  }
}

function beard(s, look, f, face) {
  const kind = typeof look.beard === "string" ? look.beard : ["full", "short", "goatee", "full"][f.rand.pick % 4];
  const base = lin(look.hair); const light = mix(look.hair, 0xffe2c0, 0.22); const dark = dim(look.hair, 0.5);
  const tone = (k) => (k > 0 ? mix(base, light, Math.min(1, k)) : mix(base, dark, Math.min(1, -k)));
  if (kind === "full" || kind === "short" || kind === "goatee") {
    const wide = kind === "goatee" ? 0.5 : 1.42; const deep = kind === "full" ? 0.026 : 0.01;
    const top = kind === "goatee" ? [[0, -0.62], [0.5, -0.6]] : [[0, -0.62], [0.24, -0.6], [0.42, -0.34], [0.85, -0.24], [1.42, 0.02]];
    s.grid(20, 6, (u, w) => {
      const a = lerp(-wide, wide, u); const p = lerp(table(top, Math.abs(a)), -1.28, w);
      const edge = Math.sin(Math.PI * clamp(w * 0.92 + 0.08, 0, 1)) ** 0.5 * (1 - (Math.abs(a) / wide) ** 8);
      return skull(face, Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p), -0.002 + (deep + 0.004 * strand(a * 24)) * edge + (kind === "full" ? 0.02 * bump(a, 0, 0.6) * bump(w, 0.6, 0.5) : 0));
    }, { mat: "cloth", color: (u, w) => mix(tone(strand(u * 60) * 0.6 - 0.2 * w), look.skin, kind === "short" ? 0.18 : 0) });
  }
  if (kind === "stubble") return;
  const curl = kind === "handlebar" ? 1 : 0;
  for (const d of [-1, 1]) s.tube([facePoint(face, d * 0.003, 1.217, 0.008), facePoint(face, d * 0.024, 1.215, 0.012), facePoint(face, d * 0.047, 1.2, 0.008), curl ? facePoint(face, d * 0.066, 1.214, 0.014) : facePoint(face, d * 0.056, 1.182, 0.004)],
    (t) => [0.0115 * (1.05 - t * 0.7), 0.009 * (1 - t * 0.5)], { seg: 6, steps: 7, mat: "cloth", up: () => [0, 0, 1], color: (u, w) => tone(strand(u * 9 + w * 4) * 0.5) });
}

function glasses(s, look, face) {
  const shades = look.glasses === "shades"; const frame = shades ? 0x0c0a10 : (look.frame ?? 0x2a1c18);
  const z = facePoint(face, EYE.x, EYE.y)[2] + 0.027; const wide = shades ? 0.052 : 0.049; const tall = shades ? 0.042 : 0.045;
  for (const d of [-1, 1]) {
    s.group({ at: [d * 0.066, 1.3, z], rot: [0, d * 0.2, 0] }, () => {
      const rim = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return [Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.8 * wide, Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.8 * tall - (shades ? 0.004 * Math.cos(2 * a) : 0), 0]; });
      s.tube(rim, shades ? 0.0062 : 0.0052, { closed: true, seg: 4, steps: 18, color: frame, mat: shades ? "patent" : "satin" });
      if (shades) s.ball([wide, tall, 0.012], { seg: 12, rows: 4, mat: "patent", color: (u, w) => mix(0x0a0810, look.lens ?? 0x5a3a6a, 0.1 + 0.5 * (1 - w)) });
    });
    s.tube([[d * 0.113, 1.312, z - 0.008], [d * 0.168, 1.312, z - 0.07], [d * 0.192, 1.306, 0], [d * 0.192, 1.285, -0.03]], 0.0045, { seg: 5, steps: 8, color: frame, mat: "satin" });
  }
  s.tube([[-0.022, 1.306, z + 0.005], [0, 1.312, z + 0.01], [0.022, 1.306, z + 0.005]], 0.0045, { seg: 5, steps: 5, color: frame, mat: "satin" });
}

// ─── Hats ──────────────────────────────────────────────────────────────────

function hat(s, look, f, face) {
  const color = look.hatColor ?? look.color; const deep = dim(color, 0.62); const trim = look.accent;
  const weave = (c, a, b, k = 0.12) => (u, w) => mix(c, 0x000000, k * (0.5 + 0.5 * Math.sin(u * a) * Math.sin(w * b)));
  /** A brim: a thin closed ring, `shape(a) → [reach, rise]` around the head. */
  const brim = (y, shape, c, o = {}) => s.grid(28, 5, (u, w) => {
    const a = u * Math.PI * 2; const [reach, rise] = shape(a);
    const t = [0, 0.5, 1, 1, 0.5, 0][Math.round(w * 5)]; const under = w > 0.5 ? -0.007 : 0.007;
    return [Math.sin(a) * lerp(0.17, 0.2 + reach, t), y + under + rise * t * t, Math.cos(a) * lerp(0.172, 0.204 + reach, t) - 0.008];
  }, { wrap: true, color: c, ...o });
  const crown = (rings, c, o = {}) => s.loft(rings.map(([y, r, rz = r]) => [y, r, rz, -0.01]), { seg: 24, color: c, ...o });
  const band = (y, r, c, h = 0.016, mat = "satin") => s.loft([[y - h, r], [y - h, r + 0.006], [y + h, r + 0.004], [y + h, r - 0.004]].map(([q, k]) => [q, k, k * 1.02, -0.01]), { seg: 24, color: c, mat });
  switch (look.hat) {
    case "cap": {
      s.grid(28, 8, (u, w) => { const a = u * Math.PI * 2; const p = lerp(Math.PI / 2, 0.36 - 0.26 * Math.max(0, -Math.cos(a)), w); return skull(face, Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p), 0.016 + 0.008 * Math.sin(p)); },
        { wrap: true, color: (u, w) => dim(color, Math.abs(((u * 6 + 0.25) % 1) - 0.5) > 0.44 ? 0.72 : 1 - 0.18 * w ** 4) });
      s.ball(0.012, { at: [0, 1.53, 0], scale: [1, 0.6, 1], seg: 8, color: deep, mat: "cloth" });
      // Curved peak.
      s.grid(12, 5, (u, w) => {
        const a = lerp(-0.95, 0.95, u); const t = [0, 0.5, 1, 1, 0.5, 0][Math.round(w * 5)];
        return [Math.sin(a) * lerp(0.19, 0.205, t), 1.374 - 0.045 * (Math.abs(a) / 0.95) ** 2 * (0.4 + t) - t * 0.012 + (w > 0.5 ? -0.007 : 0.007), Math.cos(a) * lerp(0.185, 0.21, t) + t * 0.105 * Math.cos(a * 0.9)];
      }, { color: (u, w) => dim(look.peak ?? color, w > 0.5 ? 0.45 : 0.82) });
      if (look.badge !== false) s.ball([0.026, 0.019, 0.005], { at: [0, 1.44, 0.181], rot: [-0.6, 0, 0], seg: 9, rows: 4, color: trim, mat: "satin" });
      break;
    }
    case "pillbox":
      crown([[1.41, 0.182], [1.42, 0.187], [1.5, 0.176], [1.525, 0.168], [1.53, 0]], color, { mat: "wool" });
      for (const y of [1.425, 1.5]) band(y, y > 1.45 ? 0.177 : 0.187, 0xf0c060, 0.005, "metal");
      s.box(0.05, 0.036, 0.008, { at: [0, 1.462, 0.177], color: 0xf0c060, mat: "metal" });
      for (const d of [-1, 1]) s.tube([[d * 0.184, 1.42, 0.02], [d * 0.196, 1.28, 0.06], [d * 0.13, 1.12, 0.12], [0, 1.09, 0.155]], 0.0042, { seg: 4, steps: 9, color: 0x1a1218, mat: "leather" });
      break;
    case "fedora":
      brim(1.418, (a) => [0.085, 0.022 * Math.abs(Math.sin(a)) - 0.026 * Math.max(0, Math.cos(a))], color, { mat: "wool" });
      s.grid(26, 8, (u, w) => {
        const a = u * Math.PI * 2; const p = [[1.41, 0.19], [1.45, 0.183], [1.5, 0.172], [1.545, 0.158], [1.566, 0.14], [1.566, 0.09], [1.553, 0.05], [1.545, 0.02], [1.545, 0]][Math.round(w * 8)];
        const pinch = 1 - 0.24 * bump(w, 0.55, 0.4) * bump(Math.abs(Math.sin(a)), 0.75, 0.5) * Math.max(0, Math.cos(a));
        return [Math.sin(a) * p[1] * pinch * 0.96, p[0] + 0.012 * Math.cos(a) * (w > 0.4 ? 1 : 0), Math.cos(a) * p[1] * 1.06 * pinch - 0.01];
      }, { wrap: true, color: (u, w) => dim(color, 1 - 0.4 * bump(w, 0.8, 0.25)), mat: "wool" });
      band(1.436, 0.188, trim, 0.018);
      s.tube([[0.19, 1.436, 0.01], [0.212, 1.5, -0.02], [0.2, 1.57, -0.05]], (t) => [0.013 * Math.sin(Math.PI * (0.15 + t * 0.8)), 0.003], { seg: 5, steps: 6, color: mix(trim, 0xffffff, 0.45), up: () => [1, 0, 0] });
      break;
    case "cowboy":
      brim(1.418, (a) => [0.135 - 0.03 * Math.abs(Math.sin(a)), 0.105 * Math.abs(Math.sin(a)) ** 3 - 0.03 * Math.abs(Math.cos(a)) ** 3], color, { mat: "wool" });
      s.grid(26, 8, (u, w) => {
        const a = u * Math.PI * 2; const p = [[1.41, 0.19], [1.46, 0.182], [1.52, 0.17], [1.575, 0.16], [1.602, 0.142], [1.606, 0.1], [1.582, 0.06], [1.568, 0.03], [1.565, 0]][Math.round(w * 8)];
        const pinch = 1 - 0.22 * bump(w, 0.5, 0.35) * bump(Math.abs(Math.sin(a)), 0.7, 0.5) * Math.max(0, Math.cos(a));
        return [Math.sin(a) * p[1] * pinch * 0.92, p[0], Math.cos(a) * p[1] * 1.08 * pinch - 0.01];
      }, { wrap: true, color: (u, w) => dim(color, 1 - 0.45 * bump(w, 0.85, 0.25)), mat: "wool" });
      band(1.438, 0.188, 0x3a2016, 0.012, "leather");
      s.box(0.034, 0.026, 0.01, { at: [0, 1.438, 0.19], color: 0xe8e2d8, mat: "metal" });
      break;
    case "chef":
      band(1.44, 0.186, 0xfaf7f0, 0.034, "cloth");
      s.grid(36, 8, (u, w) => {
        const a = u * Math.PI * 2; const p = [[1.47, 0.186], [1.52, 0.2], [1.575, 0.222], [1.625, 0.222], [1.66, 0.19], [1.675, 0.13], [1.67, 0.08], [1.668, 0.03], [1.668, 0]][Math.round(w * 8)];
        const r = p[1] * (1 + 0.05 * Math.sin(u * Math.PI * 2 * 12));
        return [Math.sin(a) * r + 0.02 * w, p[0], Math.cos(a) * r - 0.01];
      }, { wrap: true, color: (u, w) => dim(0xfaf7f0, 0.84 + 0.16 * Math.sin(u * Math.PI * 2 * 12)) });
      break;
    case "plume": {
      band(1.418, 0.19, 0xf4c860, 0.02, "metal");
      for (let i = 0; i < 9; i += 1) s.ball(0.011, { at: [Math.sin((i - 4) * 0.28) * 0.199, 1.42, Math.cos((i - 4) * 0.28) * 0.203 - 0.01], seg: 6, color: trim, mat: "spark" });
      s.ball([0.024, 0.034, 0.012], { at: [0, 1.452, 0.196], seg: 8, color: trim, mat: "patent" });
      for (let i = 0; i < 9; i += 1) {
        const a = (i - 4) * 0.25; const len = 0.4 - Math.abs(i - 4) * 0.026; const [sx, cy] = [Math.sin(a), Math.cos(a)];
        const p = (t, back) => [sx * (0.04 + len * t), 1.43 + cy * len * t, -0.05 - back];
        s.tube([p(0, 0), p(0.35, 0.02), p(0.75, 0.035), p(1, 0.075), p(1.04, 0.13)], (t) => [0.046 * Math.sin(Math.PI * (0.1 + t * 0.78)) ** 0.8, 0.009], { seg: 5, steps: 7, up: () => [0, 0.1, 1], color: (u, w) => mix(mix(color, 0xffffff, w * 0.55), 0x000000, 0.2 * Math.abs(Math.sin(w * 26))) });
      }
      break;
    }
    case "sunhat":
      brim(1.42, (a) => [0.17, 0.018 * Math.sin(a * 3) - 0.03], 0xe6cf98, { color: (u, w) => mix(0xe9d3a0, 0xb8925a, 0.5 * Math.abs(Math.sin(w * 22)) * (w > 0.5 ? 1.4 : 0.6)) });
      crown([[1.41, 0.19], [1.46, 0.186], [1.51, 0.168], [1.545, 0.13], [1.558, 0.07], [1.56, 0]], (u, w) => mix(0xe9d3a0, 0xb8925a, 0.35 * Math.abs(Math.sin(w * 26))));
      band(1.44, 0.187, trim, 0.016);
      for (const d of [-1, 1]) s.tube([[0, 1.44, -0.2], [d * 0.05, 1.42, -0.235], [d * 0.07, 1.37, -0.3]], (t) => [0.02 * (0.5 + t), 0.004], { seg: 5, steps: 5, color: trim, mat: "satin", up: () => [0, 1, 0] });
      break;
    case "bucket":
      crown([[1.38, 0.2], [1.41, 0.194], [1.5, 0.172], [1.52, 0.155], [1.525, 0]], weave(color, 60, 40));
      s.loft([[1.4, 0.19, 0.194, -0.01], [1.36, 0.235, 0.245, -0.01], [1.345, 0.252, 0.262, -0.01], [1.342, 0.246, 0.256, -0.01], [1.39, 0.18, 0.184, -0.01]], { seg: 24, color: (u, w) => dim(color, w > 0.7 ? 0.5 : Math.abs(Math.sin(w * 20)) > 0.9 ? 0.75 : 0.95) });
      break;
    case "beanie":
      crown([[1.37, 0.19], [1.375, 0.2], [1.41, 0.202], [1.415, 0.196], [1.49, 0.18], [1.54, 0.13], [1.56, 0.07], [1.562, 0]], (u, w) => dim(color, 0.8 + 0.2 * Math.sin(u * 150)), { seg: 30 });
      s.ball(0.036, { at: [0, 1.58, -0.01], seg: 9, color: trim, mat: "cloth" });
      break;
    case "tophat":
      brim(1.42, (a) => [0.075, 0.03 * Math.abs(Math.sin(a)) ** 2], color, { mat: "satin" });
      crown([[1.41, 0.186], [1.5, 0.176], [1.62, 0.178], [1.7, 0.188], [1.707, 0.18], [1.707, 0]], color, { mat: "satin" }); band(1.44, 0.186, trim, 0.02);
      break;
    case "visor":
      s.loft([[1.395, 0.19, 0.196, -0.006], [1.395, 0.2, 0.205, -0.006], [1.43, 0.194, 0.2, -0.006], [1.43, 0.184, 0.19, -0.006]], { seg: 24, color });
      s.grid(12, 5, (u, w) => { const a = lerp(-1.05, 1.05, u); const t = [0, 0.5, 1, 1, 0.5, 0][Math.round(w * 5)]; return [Math.sin(a) * lerp(0.19, 0.215, t), 1.4 - 0.03 * (a / 1.05) ** 2 * (0.4 + t) - t * 0.02 + (w > 0.5 ? -0.005 : 0.005), Math.cos(a) * lerp(0.19, 0.215, t) + t * 0.11 * Math.cos(a * 0.9)]; }, { color: (u, w) => mix(color, 0x0a5a40, w > 0.5 ? 0.5 : 0.1), mat: "patent" });
      break;
    case "headset":
      s.tube([[-0.21, 1.3, 0], [-0.2, 1.43, 0], [-0.1, 1.55, 0], [0, 1.575, 0], [0.1, 1.55, 0], [0.2, 1.43, 0], [0.21, 1.3, 0]], (t) => [0.017, 0.009], { seg: 6, steps: 18, color: 0x1a1a22, mat: "satin", up: (x, y) => [x, y - 1.3, 0] });
      for (const d of [-1, 1]) { s.loft([[0, 0.05, 0.05], [0.012, 0.056, 0.056], [0.034, 0.05, 0.05], [0.042, 0.03, 0.03], [0.042, 0, 0]], { at: [d * 0.186, 1.29, 0], rot: [0, 0, d * -Math.PI / 2], seg: 16, color: (u, w) => (w > 0.7 ? lin(trim) : lin(0x20202a)), mat: "satin" }); }
      s.tube([[0.2, 1.27, 0.03], [0.185, 1.2, 0.13], [0.09, 1.18, 0.21]], 0.0042, { seg: 5, steps: 8, color: 0x15151c, mat: "satin" }); s.ball([0.013, 0.01, 0.01], { at: [0.08, 1.18, 0.213], seg: 7, color: 0x0c0c10, mat: "cloth" });
      break;
    case "tiara": case "veil":
      if (look.hat === "veil") s.grid(22, 9, (u, w) => {
        const a = lerp(1.2, Math.PI * 2 - 1.2, u); const y = lerp(1.51, 0.62, w); const r = lerp(0.15, 0.27, smoothstep(w, 0, 0.8)) + 0.012 * Math.sin(u * 40) * w;
        return [Math.sin(a) * r, y, Math.cos(a) * r - 0.05 - 0.06 * w];
      }, { color: (u, w) => mix(0xffffff, 0xd8dcf0, 0.35 + 0.35 * Math.sin(u * 40)), mat: "satin", bind: (x, y) => { const k = smoothstep(-(y - 1.2), 0, 0.3); return [B.head, 1 - k, B.torso, k]; } });
      s.tube([-3, -2, -1, 0, 1, 2, 3].map((i) => [Math.sin(i * 0.4) * 0.19, 1.45 - Math.abs(i) * 0.012, Math.cos(i * 0.4) * 0.19 - 0.02]), 0.007, { seg: 5, steps: 14, color: 0xfff0c8, mat: "metal" });
      for (let i = -3; i <= 3; i += 1) { const h = 0.05 - Math.abs(i) * 0.01; s.ball([0.008, h, 0.006], { at: [Math.sin(i * 0.24) * 0.187, 1.456 + h * 0.7 - Math.abs(i) * 0.005, Math.cos(i * 0.24) * 0.187 - 0.02], seg: 6, rows: 4, color: i % 2 ? 0xfff0c8 : 0xe8f4ff, mat: i % 2 ? "metal" : "spark" }); }
      break;
    case "helm":
      crown([[1.3, 0.2, 0.21], [1.38, 0.205, 0.215], [1.45, 0.196, 0.205], [1.51, 0.16, 0.168], [1.545, 0.09, 0.095], [1.555, 0]], (u, w) => dim(0xb8c0cc, Math.min(u, 1 - u) < 0.2 && w < 0.2 ? 0.7 : 0.9 + 0.2 * w), { mat: "metal" });
      s.grid(14, 4, (u, w) => { const a = lerp(-1.4, 1.4, u); const r = 0.214 + 0.02 * Math.cos(a); const y = lerp(1.405, 1.49, w); return [Math.sin(a) * r * (1 - w * 0.06), y, Math.cos(a) * (r + 0.02 * bump(w, 0.4, 0.5) * Math.cos(a)) * (1 - w * 0.1)]; }, { color: (u, w) => dim(0xb8c0cc, Math.abs(Math.sin(u * 30)) > 0.8 && w > 0.2 && w < 0.8 ? 0.2 : 1.05), mat: "metal" });
      for (let i = 0; i < 5; i += 1) { const x = (i - 2) * 0.016; s.tube([[x * 0.4, 1.54, 0.02], [x, 1.63, -0.03], [x * 1.6, 1.6, -0.17], [x * 2, 1.44 - (i % 2) * 0.03, -0.27]], (t) => [0.024 * Math.sin(Math.PI * (0.2 + t * 0.7)), 0.018 * (1.1 - t * 0.6)], { seg: 6, steps: 9, color: (u, w) => mix(color, 0xffffff, 0.3 * w + (i % 2) * 0.15) }); }
      break;
    case "nemes":
      // Striped cloth headdress with a gold brow band.
      s.grid(30, 16, (u, w) => {
        const a = lerp(0.62, Math.PI * 2 - 0.62, u); const side = Math.abs(Math.sin(a)); const y = lerp(1.545, 1.02, w); const r = w < 0.3 ? lerp(0.05, 0.215, Math.sin((w / 0.3) * Math.PI / 2)) : 0.215 + 0.055 * smoothstep(w, 0.3, 0.7) * side - 0.02 * smoothstep(w, 0.75, 1);
        return [Math.sin(a) * r, y - 0.05 * side * w, Math.cos(a) * r * 0.98 - 0.008 + (w < 0.3 ? 0.01 : 0.03 * side * w)];
      }, { hard: true, color: (u, w) => (Math.floor(w * 16) % 2 ? lin(GOLD) : lin(color)), mat: "satin", bind: (x, y) => { const k = smoothstep(-(y - 1.2), 0, 0.15); return [B.head, 1 - k * 0.4, B.torso, k * 0.4]; } });
      crown([[1.4, 0.2], [1.47, 0.198], [1.52, 0.165], [1.552, 0.1], [1.56, 0]], (u, w) => (Math.floor(w * 4.01) % 2 ? lin(color) : lin(GOLD)), { hard: true, mat: "satin" });
      band(1.408, 0.2, 0xf4c860, 0.018, "metal"); s.tube([[0, 1.41, 0.205], [0, 1.45, 0.235], [0, 1.485, 0.222], [0, 1.5, 0.245]], (t) => [0.013 + 0.008 * bump(t, 0.7, 0.3), 0.009], { seg: 6, steps: 7, color: 0xf4c860, mat: "metal" });
      break;
    case "jester":
      band(1.42, 0.196, trim, 0.022);
      crown([[1.42, 0.196], [1.47, 0.188], [1.52, 0.15], [1.55, 0.08], [1.555, 0]], (u) => (u < 0.5 ? lin(color) : lin(trim)));
      [[-1, 0], [1, 0], [0, -1]].forEach(([dx, dz], i) => { s.tube([[dx * 0.06, 1.48, dz * 0.06], [dx * 0.17, 1.58, dz * 0.16], [dx * 0.29, 1.54, dz * 0.26], [dx * 0.33, 1.42, dz * 0.29]], (t) => 0.085 * (1 - t) ** 0.8 + 0.012, { seg: 9, steps: 8, color: i === 1 ? color : i ? 0xe2ac4a : trim, mat: "satin" }); s.ball(0.026, { at: [dx * 0.335, 1.395, dz * 0.295], seg: 8, color: 0xf4c860, mat: "metal" }); });
      break;
    case "flower":
      for (let i = 0; i < 3; i += 1) s.group({ at: [0.165, 1.4 - i * 0.045, 0.09 - i * 0.055], rot: [0, 1.1 + i * 0.3, 0] }, () => { for (let k = 0; k < 5; k += 1) s.ball([0.018, 0.024, 0.008], { at: [Math.sin(k * 1.257) * 0.02, Math.cos(k * 1.257) * 0.02, 0], rot: [0, 0, -k * 1.257], seg: 6, rows: 4, color: i === 1 ? 0xffffff : trim, mat: "satin" }); s.ball(0.01, { at: [0, 0, 0.008], seg: 6, color: 0xffd24a, mat: "cloth" }); });
      break;
    default: break;
  }
}
