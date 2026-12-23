/**
 * Where the televised games are played: a gridiron, a court, a rink, a soccer
 * pitch, a tennis court and a ballpark. Each has its painted surface, what
 * stands on it, its stands and the way the broadcast camera sees it.
 *
 * Everything is measured in the units of sports-world.js, with the middle of
 * the ground at the origin, x along it and z toward the camera.
 */
import {
  BufferAttribute, BufferGeometry, CanvasTexture, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace,
} from "../../vendor/three.bundle.js";
import { seeded } from "./hash.js";
import { canvasTexture, FONT_DISPLAY, FONT_UI, haloCloud, instanceProp, makeCanvas, PAL, PropBuilder } from "./kit.js";

const { PI } = Math;

/* ── Painting the ground ────────────────────────────────────────────────── */

/** A pen that works in world units on a canvas `w` by `d` of them. */
function board(w, d, width, cz = 0) {
  const canvas = makeCanvas(width, Math.round((width * d) / w));
  const c = canvas.getContext("2d");
  const k = width / w;
  c.setTransform(k, 0, 0, k, canvas.width / 2, canvas.height / 2 - cz * k);
  return c;
}

const line = (c, points, width, color = "#f6f3ea", close = false) => {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineJoin = "round";
  c.beginPath();
  points.forEach(([x, z], i) => (i ? c.lineTo(x, z) : c.moveTo(x, z)));
  if (close) c.closePath();
  c.stroke();
};
const circle = (c, x, z, r, width, color = "#f6f3ea", from = 0, to = 7) => { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.arc(x, z, r, from, to); c.stroke(); };
const fillBox = (c, x, z, w, d, color) => { c.fillStyle = color; c.fillRect(x, z, w, d); };

/** Fine grain laid over paint, so that nothing is one flat colour close up. */
function grain(c, strength, seed, stretch = 1) {
  const n = 256;
  const tile = makeCanvas(n);
  const t = tile.getContext("2d");
  const image = t.createImageData(n, n);
  const rng = seeded(seed);
  for (let i = 0; i < n * n; i += 1) {
    const v = rng();
    image.data.set([v < 0.5 ? 0 : 255, v < 0.5 ? 0 : 250, v < 0.5 ? 0 : 220, Math.abs(v - 0.5) * 2 * strength * 255], i * 4);
  }
  t.putImageData(image, 0, 0);
  const { canvas } = c;
  c.save();
  c.setTransform(stretch, 0, 0, 1, 0, 0);
  c.fillStyle = c.createPattern(tile, "repeat");
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.restore();
}

/** Grass: mown bands, soft wear and blades. */
function grass(c, { x, z, w, d, bands, light = "#4f9a45", dark = "#3f8639", across = false, seed = 3 }) {
  fillBox(c, x, z, w, d, dark);
  c.fillStyle = light;
  for (let i = 0; i < bands; i += 2) {
    if (across) c.fillRect(x, z + (i * d) / bands, w, d / bands); else c.fillRect(x + (i * w) / bands, z, w / bands, d);
  }
  const rng = seeded(seed);
  for (let i = 0; i < 240; i += 1) {
    c.fillStyle = rng() < 0.5 ? `rgba(20,52,18,${rng() * 0.09})` : `rgba(196,206,96,${rng() * 0.075})`;
    c.beginPath();
    c.ellipse(x + rng() * w, z + rng() * d, 2 + rng() * 9, 1 + rng() * 4, rng() * 3, 0, 7);
    c.fill();
  }
}

/** Worn patches where the most feet have been. */
function wear(c, spots, color, seed = 9) {
  const rng = seeded(seed);
  for (const [x, z, rx, rz, n] of spots) {
    for (let i = 0; i < n; i += 1) {
      c.fillStyle = `rgba(${color},${0.03 + rng() * 0.07})`;
      c.beginPath();
      c.ellipse(x + (rng() + rng() - 1) * rx, z + (rng() + rng() - 1) * rz, 0.4 + rng() * 1.6, 0.25 + rng() * 0.8, rng() * 3, 0, 7);
      c.fill();
    }
  }
}

/** Pools of light: bright in the middle, falling away behind the lines. */
function lamps(c, w, d, dark = 0.55, inner = 0.34, cz = 0) {
  c.save();
  c.translate(0, cz);
  c.scale(1, d / w);
  const g = c.createRadialGradient(0, 0, w * inner, 0, 0, w * 0.6);
  g.addColorStop(0, "rgba(8,5,18,0)");
  g.addColorStop(1, `rgba(8,5,18,${dark})`);
  c.fillStyle = g;
  c.fillRect(-w, -w, w * 2, w * 2);
  c.restore();
}

const text = (c, words, x, z, { size, color = "#f6f3ea", turn = 0, font = FONT_UI, weight = 800, width = null, outline = null }) => {
  c.save();
  c.translate(x, z);
  c.rotate(turn);
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = `${weight} ${size * 10}px ${font}`;
  const fit = width ? Math.min(1, (width * 10) / c.measureText(words).width) : 1;
  c.scale(0.1 * fit, 0.1 * (0.35 + fit * 0.65));
  if (outline) { c.strokeStyle = outline; c.lineWidth = size * 0.9; c.lineJoin = "round"; c.strokeText(words, 0, 0); }
  c.fillStyle = color;
  c.fillText(words, 0, size * 0.4);
  c.restore();
};
const crest = (c, image, x, z, h, alpha = 1) => { if (!image) return; c.save(); c.globalAlpha = alpha; c.drawImage(image, x - (h * 0.89) / 2, z - h / 2, h * 0.89, h); c.restore(); };

/** The painted board as lit ground. */
function floorOf(c, w, d, { cz = 0, roughness = 0.95, env = 0.5, y = 0, metalness = 0 } = {}) {
  const map = new CanvasTexture(c.canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new Mesh(new PlaneGeometry(w, d).rotateX(-PI / 2), new MeshStandardMaterial({ map, roughness, metalness, envMapIntensity: env }));
  mesh.position.set(0, y, cz);
  mesh.receiveShadow = true;
  return mesh;
}

/** Flat dark floor beyond the painted part. */
function surround(color, size = 420) {
  const mesh = new Mesh(new PlaneGeometry(size, size).rotateX(-PI / 2), new MeshStandardMaterial({ color, roughness: 1, envMapIntensity: 0.4 }));
  mesh.position.y = -0.12;
  mesh.receiveShadow = true;
  return mesh;
}

/* ── Pieces ─────────────────────────────────────────────────────────────── */

const place = (group, p, places = [{ x: 0, z: 0 }]) => {
  const { group: made, halos } = instanceProp(p.finish(), places);
  group.add(made);
  if (halos.length) group.add(haloCloud(halos));
  return made;
};
const builder = (name) => { const p = new PropBuilder(`ground:${name}`); p.grounding = 0; return p; };

const netTexture = (cells) => canvasTexture(`ground-net-${cells}`, 512, 512, (c, w) => {
  c.clearRect(0, 0, w, w);
  c.strokeStyle = "rgba(255,255,255,.92)";
  c.lineWidth = 5;
  for (let i = 0; i <= cells; i += 1) {
    const v = (i / cells) * w;
    c.beginPath(); c.moveTo(v, 0); c.lineTo(v, w); c.moveTo(0, v); c.lineTo(w, v); c.stroke();
  }
});

/** Netting through four corners each. */
function netting(faces, cells = 16, opacity = 0.62) {
  const pos = []; const uv = [];
  for (const [a, b, c, d, us = 1, vs = 1] of faces) {
    for (const [q, u, v] of [[a, 0, 0], [b, us, 0], [c, us, vs], [a, 0, 0], [c, us, vs], [d, 0, vs]]) { pos.push(...q); uv.push(u, v); }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  return new Mesh(geometry, new MeshBasicMaterial({ map: netTexture(cells), transparent: true, opacity, side: DoubleSide, depthWrite: false }));
}

/** A frame with a net behind it: soccer and hockey. `z` half width, `h` height. */
function goal(group, x, out, { z, h, deep, color, tube, cells }) {
  const p = builder(`goal-${x}`);
  for (const s of [-1, 1]) {
    p.cyl(tube, tube, h, { at: [x, h / 2, s * z], color, mat: "gloss", seg: 10 });
    p.tube([[x, h, s * z], [x + out * deep * 0.45, h, s * z], [x + out * deep, 0.05, s * z]], tube * 0.55, { color: 0xc9ced6, seg: 6, tension: 0.1 });
  }
  p.cyl(tube, tube, z * 2 + tube * 2, { at: [x, h, 0], rot: [PI / 2, 0, 0], color, mat: "gloss", seg: 10 });
  p.cyl(tube * 0.7, tube * 0.7, z * 2, { at: [x + out * deep, 0.08, 0], rot: [PI / 2, 0, 0], color: 0xc9ced6, seg: 8 });
  place(group, p);
  const [a, b, c] = [x, x + out * deep * 0.45, x + out * deep];
  group.add(netting([
    [[c, 0, -z], [c, 0, z], [b, h, z], [b, h, -z]], [[a, h, -z], [a, h, z], [b, h, z], [b, h, -z], 1, 0.35],
    [[a, 0, -z], [c, 0, -z], [b, h, -z], [a, h, -z], 0.45, 1], [[a, 0, z], [c, 0, z], [b, h, z], [a, h, z], 0.45, 1],
  ], cells));
}

/** A row of seats for the substitutes under a clear roof. */
function dugout(p, x, z, w, color, k, back = -1) {
  p.group({ at: [x, 0, z], scale: k }, () => {
    p.block(w, 0.5, 0.6, { at: [0, 0, 0], color: 0x2a2236 });
    for (let i = 0; i < Math.floor(w / 0.75); i += 1) p.block(0.55, 0.62, 0.12, { at: [-w / 2 + 0.45 + i * 0.75, 0.5, back * 0.26], color, mat: "gloss" });
    p.box(w + 0.3, 0.07, 1.6, { at: [0, 2.15, back * 0.1], rot: [back * -0.16, 0, 0], color: 0x3a3048, mat: "gloss" });
    p.mirror((s) => p.box(0.06, 2.1, 1.3, { at: [s * (w / 2 + 0.1), 1.05, back * 0.1], color: 0x3a3048, mat: "gloss" }));
  });
}

/** A television camera on its legs. */
function lens(p, x, z, k, turn = 0) {
  p.group({ at: [x, 0, z], scale: k, rot: [0, turn, 0] }, () => {
    for (let i = 0; i < 3; i += 1) p.cyl(0.025, 0.03, 1.2, { at: [Math.sin(i * 2.1) * 0.24, 0.58, Math.cos(i * 2.1) * 0.24], rot: [Math.cos(i * 2.1) * -0.4, 0, Math.sin(i * 2.1) * 0.4], color: 0x18141f, seg: 6 });
    p.box(0.26, 0.3, 0.6, { at: [0, 1.32, 0], color: 0x23202c });
    p.cyl(0.1, 0.13, 0.32, { at: [0, 1.32, 0.42], rot: [PI / 2, 0, 0], color: 0x131018, mat: "gloss", seg: 12 });
    p.sphere(0.03, { at: [0.1, 1.5, 0.28], color: 0xff3040, mat: "glow", boost: 3, seg: 6 });
  });
}

/** Floodlight masts for the open grounds, at [x, z], turned to look at the middle. */
export function masts(spots, height, size = 1) {
  const group = new Group();
  const p = builder("mast");
  p.mirror((s) => p.cyl(0.35, 0.6, height, { at: [s * 1.6, height / 2, 0], color: 0x9d96a4, mat: "brushed", seg: 8 }));
  for (let y = 4; y < height; y += 4.5) p.box(3.3, 0.24, 0.24, { at: [0, y, 0], rot: [0, 0, y % 9 < 4.5 ? 0.5 : -0.5], color: 0x8a8392, mat: "brushed", bevel: 0 });
  p.group({ at: [0, height, 0], rot: [0.32, 0, 0] }, () => {
    p.box(12, 6.4, 0.6, { at: [0, 2.2, 0], color: 0x2a2432 });
    for (let i = 0; i < 24; i += 1) p.sphere(0.72, { at: [-4.9 + (i % 6) * 1.96, 0.1 + Math.floor(i / 6) * 1.45, 0.4], scale: [1, 1, 0.4], color: 0xfff4de, mat: "glow", boost: 3.2, seg: 10 });
  });
  for (const x of [-3.2, 3.2]) p.halo({ at: [x, height + 2, 2], color: 0xffe9c8, size: 26, alpha: 0.42 });
  place(group, p, spots.map(([x, z]) => ({ x, z, ry: Math.atan2(-x, -z), scale: size })));
  return group;
}

/** The lamps and trusses in the roof of an indoor house. */
function rafters(half, y) {
  const group = new Group();
  const p = builder("rafters");
  for (const z of [-0.9, -0.3, 0.3, 0.9]) {
    p.box(half[0] * 2.6, 0.5, 0.5, { at: [0, y, z * half[1] * 1.5], color: 0x2c2638, mat: "brushed", bevel: 0 });
    p.box(half[0] * 2.6, 0.3, 0.3, { at: [0, y + 2.4, z * half[1] * 1.5], color: 0x2c2638, mat: "brushed", bevel: 0 });
    for (let i = -5; i <= 5; i += 1) {
      const x = (i / 5) * half[0] * 1.15;
      p.box(3.4, 0.5, 1.5, { at: [x, y - 0.6, z * half[1] * 1.5], color: 0xfff2dc, mat: "glow", boost: 2.6 });
      if (i % 2 === 0) p.halo({ at: [x, y - 1.2, z * half[1] * 1.5], color: 0xffe6c4, size: 13, alpha: 0.24 });
    }
  }
  p.box(half[0] * 6, 0.4, half[1] * 8, { at: [0, y + 6, 0], color: 0x0d0914, mat: "matte", bevel: 0 });
  place(group, p);
  group.traverse((node) => { node.castShadow = false; });
  return group;
}

/** Banners from the roof, in the two sides' colours. */
function banners(colors, crests, x0, z, y, h) {
  const group = new Group();
  for (let i = 0; i < 8; i += 1) {
    const side = i < 4 ? 1 : 0;
    const key = `ground-banner-${colors[side].join()}-${i % 2}`;
    const map = canvasTexture(key, 128, 240, (c, w, t) => {
      c.fillStyle = colors[side][i % 2]; c.fillRect(0, 0, w, t);
      c.fillStyle = colors[side][1 - (i % 2)]; c.fillRect(0, t - 26, w, 26); c.fillRect(0, 0, w, 12);
      if (crests[side]) c.drawImage(crests[side], w / 2 - 40, 44, 80, 90);
      c.font = `700 40px ${FONT_UI}`; c.textAlign = "center"; c.fillText(String(1994 + i * 4), w / 2, 184);
    });
    const mesh = new Mesh(new PlaneGeometry(h * 0.53, h), new MeshStandardMaterial({ map, roughness: 0.9, side: DoubleSide }));
    mesh.position.set((i < 4 ? -1 : 1) * (x0 + (i % 4) * h * 0.72), y, z);
    group.add(mesh);
  }
  return group;
}

/* ── The grounds ────────────────────────────────────────────────────────── */

const SIDELINE = [1, -1];

function gridiron({ names, colors, crests }) {
  const [w, d] = [136, 68];
  const c = board(w, d, 2048);
  fillBox(c, -w / 2, -d / 2, w, d, "#27583a");
  grass(c, { x: -41, z: -22.5, w: 82, d: 45, bands: 20, light: "#4c9b46", dark: "#3b8438" });
  // Each end zone wears the colours of the side that guards it.
  for (const [side, x] of [[1, -50], [0, 41]]) {
    fillBox(c, x, -22.5, 9, 45, colors[side][0]);
    c.fillStyle = "rgba(255,255,255,.07)";
    for (let i = 0; i < 12; i += 1) c.fillRect(x, -22.5 + i * 3.8, 9, 1.9);
    text(c, names[side], x + 4.5, 0, { size: 6.6, turn: side ? -PI / 2 : PI / 2, color: "#f7f3e8", outline: colors[side][1], width: 38 });
  }
  const yard = 0.82;
  for (let i = 0; i <= 20; i += 1) line(c, [[-41 + i * yard * 5, -22.5], [-41 + i * yard * 5, 22.5]], i % 20 === 0 ? 0.34 : 0.17);
  for (let i = 1; i < 100; i += 1) if (i % 5) for (const z of [-22, -7, 7, 22]) line(c, [[-41 + i * yard, z - 0.4], [-41 + i * yard, z + 0.4]], 0.12);
  for (let i = 1; i < 10; i += 1) {
    const n = String(10 * (i <= 5 ? i : 10 - i));
    for (const s of SIDELINE) text(c, n, -41 + i * 8.2, s * 15.2, { size: 3.4, turn: s < 0 ? PI : 0 });
  }
  line(c, [[-50.4, -22.9], [50.4, -22.9], [50.4, 22.9], [-50.4, 22.9]], 0.9, "#f6f3ea", true);
  crest(c, crests[0], 0, 0, 11, 0.96);
  wear(c, [[0, 0, 34, 7, 150], [-34, 0, 9, 9, 40], [34, 0, 9, 9, 40]], "92,84,40");
  grain(c, 0.12, 21);
  lamps(c, w, d, 0.5);

  const group = new Group();
  group.add(floorOf(c, w, d), surround(0x1c3f26));
  const p = builder("posts");
  for (const s of [-1, 1]) {
    const x = s * 50.2;
    const gold = { color: 0xf3c433, mat: "gloss", seg: 10 };
    p.tube([[x + s * 2.4, 0, 0], [x + s * 2.4, 3.6, 0], [x + s * 1.2, 5.1, 0], [x, 5.3, 0]], 0.28, { ...gold, seg: 8 });
    p.cyl(0.42, 0.5, 2.6, { at: [x + s * 2.4, 1.3, 0], color: hexOf(colors[s < 0 ? 1 : 0][0]), mat: "fabric", seg: 12 });
    p.cyl(0.2, 0.2, 9.4, { at: [x, 5.3, 0], rot: [PI / 2, 0, 0], ...gold });
    p.mirror((k) => { p.cyl(0.16, 0.18, 12, { at: [x, 11.3, k * 4.7], ...gold }); p.box(0.06, 0.4, 1.1, { at: [x, 17.2, k * 4.7 + 0.5], color: 0xff7a3c, bevel: 0 }); });
    for (const z of [-22.5, 22.5]) for (const at of [41, 50]) p.block(0.36, 1.1, 0.36, { at: [s * at, 0, z], color: 0xff7a2c });
  }
  for (const s of [-1, 1]) dugout(p, s * 17, -28.5, 13, hexOf(colors[s < 0 ? 1 : 0][0]), 2.1);
  for (const [x, z] of [[-33, -27], [33, -27], [0, -27.5]]) lens(p, x, z, 2.2, x / 90);
  for (let i = -4; i <= 4; i += 1) p.block(0.7, 1.4, 0.7, { at: [i * 8.2, 0, -24.6], color: 0xff8a2c });
  place(group, p);
  return { group };
}

function court({ names, colors, crests }) {
  const [w, d] = [132, 70];
  const c = board(w, d, 2048);
  fillBox(c, -w / 2, -d / 2, w, d, "#2a1c2c");
  fillBox(c, -56, -28, 112, 56, colors[0][0]);
  const rng = seeded(17);
  // Maple in short strips, each a little different.
  for (let z = -22.5; z < 22.5; z += 0.75) {
    let x = -50 - rng() * 5;
    while (x < 50) {
      const len = 4 + rng() * 7;
      const v = rng();
      c.fillStyle = `rgb(${212 + v * 26},${158 + v * 27},${98 + v * 26})`;
      c.fillRect(Math.max(-50, x), z, Math.min(50, x + len) - Math.max(-50, x), 0.76);
      c.fillStyle = "rgba(94,52,20,.3)";
      c.fillRect(Math.max(-50, x), z, 0.07, 0.75);
      x += len;
    }
    c.fillStyle = "rgba(94,52,20,.16)"; c.fillRect(-50, z, 100, 0.06);
  }
  const paint = (side, s) => {
    fillBox(c, s < 0 ? -50 : 31, -7.5, 19, 15, colors[side][0]);
    line(c, [[s * 50, -7.5], [s * 31, -7.5], [s * 31, 7.5], [s * 50, 7.5]], 0.3);
    circle(c, s * 31, 0, 5.6, 0.3);
    circle(c, s * 44.4, 0, 3.6, 0.28, "#f6f3ea", s < 0 ? -PI / 2 : PI / 2, s < 0 ? PI / 2 : PI * 1.5);
    const r = 20.5;
    const a = Math.asin(19.4 / r);
    c.strokeStyle = "#f6f3ea"; c.lineWidth = 0.32; c.beginPath();
    if (s < 0) { c.moveTo(-50, -19.4); c.arc(-44.4, 0, r, -a, a); c.lineTo(-50, 19.4); } else { c.moveTo(50, 19.4); c.arc(44.4, 0, r, PI - a, PI + a); c.lineTo(50, -19.4); }
    c.stroke();
    text(c, names[side], s * 53, 0, { size: 3.8, turn: s < 0 ? -PI / 2 : PI / 2, color: "#f6f3ea", width: 40 });
  };
  paint(1, -1);
  paint(0, 1);
  line(c, [[-50, -22.4], [50, -22.4], [50, 22.4], [-50, 22.4]], 0.36, "#f6f3ea", true);
  line(c, [[0, -22.4], [0, 22.4]], 0.32);
  circle(c, 0, 0, 6.4, 0.3);
  c.fillStyle = "rgba(255,248,232,.24)"; c.beginPath(); c.arc(0, 0, 6.2, 0, 7); c.fill();
  crest(c, crests[0], 0, 0, 11.4);
  for (const s of [-1, 1]) text(c, "Mandalay Bay", s * 17.5, 25.3, { size: 3.4, font: FONT_DISPLAY, weight: 400 });
  text(c, "Events Center", 0, -25.2, { size: 3.2, font: FONT_DISPLAY, weight: 400 });
  grain(c, 0.045, 5, 6);
  lamps(c, w, d, 0.62, 0.36);

  const group = new Group();
  const maple = floorOf(c, w, d, { roughness: 0.34, env: 0.4 });
  maple.material.color.setScalar(0.84);
  group.add(maple, surround(0x120c1a));
  const p = builder("hoops");
  const nets = [];
  for (const s of [-1, 1]) {
    const back = s * 47.6;
    p.box(4.6, 2.2, 5.2, { at: [s * 58, 1.3, 0], color: hexOf(colors[s < 0 ? 1 : 0][0]), mat: "fabric", bevel: 0.5 });
    p.tube([[s * 58, 2, 0], [s * 56.6, 9, 0], [s * 51, 12.6, 0], [back + s * 0.4, 12.9, 0]], 0.5, { color: 0x2b2536, mat: "satin", seg: 10 });
    p.tube([[s * 59, 2, 0], [s * 56, 12, 0], [back + s * 0.6, 14.6, 0]], 0.2, { color: 0x3b344a, seg: 8 });
    p.box(0.22, 6.2, 10.4, { at: [back, 14, 0], color: 0xdfeaf2, mat: "glass", bevel: 0 });
    const frame = { color: 0xf4f0e8, mat: "gloss", bevel: 0 };
    p.box(0.3, 0.3, 10.6, { at: [back, 17.1, 0], ...frame }); p.box(0.42, 0.62, 10.6, { at: [back, 10.8, 0], color: hexOf(colors[0][0]), bevel: 0.1 });
    p.mirror((k) => p.box(0.3, 6.4, 0.3, { at: [back, 14, k * 5.2], ...frame }));
    p.box(0.26, 0.2, 3.3, { at: [back - s * 0.06, 14.5, 0], ...frame }); p.mirror((k) => p.box(0.26, 2.5, 0.2, { at: [back - s * 0.06, 13.3, k * 1.6], ...frame }));
    p.torus(1.45, 0.13, { at: [s * 44.4, 11.4, 0], rot: [PI / 2, 0, 0], color: 0xff6a26, mat: "gloss", seg: 28 });
    p.box(1.9, 0.2, 0.7, { at: [s * 46.6, 11.4, 0], color: 0xff6a26, mat: "gloss" });
    for (let i = 0; i < 12; i += 1) {
      const at = (k, r, y) => { const a = (k / 12) * PI * 2; return [s * 44.4 + Math.cos(a) * r, y, Math.sin(a) * r]; };
      nets.push([at(i, 0.8, 8.7), at(i + 1, 0.8, 8.7), at(i + 1, 1.42, 11.35), at(i, 1.42, 11.35), 0.25, 0.8]);
    }
  }
  // Courtside: the scorers' table, chairs and cameras.
  p.block(26, 2.6, 2.4, { at: [0, 0, -26.8], color: 0x1f1828 });
  p.picture(26, 2.2, { key: `courtside-${colors[0][0]}`, at: [0, 1.35, -25.55], res: 1024, boost: 1.15, draw: (g, a, b) => { g.fillStyle = colors[0][0]; g.fillRect(0, 0, a, b); g.fillStyle = "#fff3d8"; g.font = `52px ${FONT_DISPLAY}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Mandalay Bay Events Center", a / 2, b / 2 + 3); } });
  for (let i = 0; i < 12; i += 1) for (const s of [-1, 1]) p.block(1.9, 2.6, 0.5, { at: [s * (17 + i * 2.6), 0, -28], color: i % 2 ? 0x3a2f4a : 0x443756 });
  for (const s of [-1, 1]) lens(p, s * 57, -17, 3.2, s * -0.9);
  place(group, p);
  group.add(netting(nets, 6, 0.85));
  group.add(rafters([50, 24], 52), banners(colors, crests, 14, -44, 44, 10));
  return { group };
}

function rink({ colors, crests }) {
  const [w, d] = [104, 49];
  const r = 13.5;
  const c = board(w, d, 2048);
  c.fillStyle = "#e9f3f8"; c.fillRect(-w / 2, -d / 2, w, d);
  const rng = seeded(31);
  const clip = () => { c.beginPath(); c.roundRect(-50, -22.5, 100, 45, r); };
  c.save(); clip(); c.clip();
  for (let i = 0; i < 60; i += 1) { c.fillStyle = `rgba(${rng() < 0.5 ? "150,196,220" : "255,255,255"},${rng() * 0.16})`; c.beginPath(); c.ellipse((rng() - 0.5) * 100, (rng() - 0.5) * 45, 4 + rng() * 16, 1 + rng() * 5, rng() * 3, 0, 7); c.fill(); }
  const red = "#cf2f3f"; const blue = "#2657ae";
  for (const x of [-16.5, 16.5]) line(c, [[x, -23], [x, 23]], 1.1, blue);
  line(c, [[0, -23], [0, 23]], 1.1, red);
  for (let z = -21; z < 23; z += 2.4) fillBox(c, -0.3, z, 0.6, 0.9, "#f4f8fb");
  for (const s of [-1, 1]) {
    line(c, [[s * 41.5, -23], [s * 41.5, 23]], 0.28, red);
    c.fillStyle = "#8cc4e6"; c.strokeStyle = red; c.lineWidth = 0.24; c.beginPath(); c.arc(s * 41.5, 0, 5, s < 0 ? -PI / 2 : PI / 2, s < 0 ? PI / 2 : PI * 1.5); c.fill(); c.stroke();
    for (const z of [-11, 11]) {
      circle(c, s * 29.5, z, 7, 0.3, red);
      c.fillStyle = red; c.beginPath(); c.arc(s * 29.5, z, 0.8, 0, 7); c.fill();
      for (const k of [-1, 1]) for (const j of [-1, 1]) line(c, [[s * 29.5 + k * 1.2, z + j * 2.6], [s * 29.5 + k * 1.2, z + j * 1.1], [s * 29.5 + k * 3, z + j * 1.1]], 0.2, red);
      c.fillStyle = red; c.beginPath(); c.arc(s * 12, z, 0.8, 0, 7); c.fill();
    }
  }
  circle(c, 0, 0, 7, 0.3, blue);
  crest(c, crests[0], 0, 0, 12, 0.92);
  for (const s of [-1, 1]) text(c, "Mandalay Bay", s * 23, 0, { size: 3.1, color: "#5b3c69", font: FONT_DISPLAY, weight: 400 });
  // Every shift leaves its cuts in the ice.
  for (let i = 0; i < 900; i += 1) {
    c.strokeStyle = `rgba(${rng() < 0.6 ? "255,255,255" : "120,158,184"},${0.1 + rng() * 0.3})`; c.lineWidth = 0.05;
    const [x, z, a, b] = [(rng() - 0.5) * 98, (rng() - 0.5) * 43, 3 + rng() * 9, rng() * 7];
    c.beginPath(); c.arc(x, z, a, b, b + 0.4 + rng() * 0.8); c.stroke();
  }
  lamps(c, 100, 45, 0.3, 0.4);
  c.restore();
  const group = new Group();
  const floor = floorOf(c, w, d, { roughness: 0.34, env: 0.22 });
  floor.material.color.setRGB(0.68, 0.75, 0.82);
  group.add(floor, surround(0x120c1a));

  // The boards with their kick plate and rail, and the glass on top.
  const wall = builder("boards");
  const loop = (out, n = 72) => Array.from({ length: n }, (_, i) => {
    const u = i / n;
    const per = 2 * (100 - 2 * r + 45 - 2 * r) + 2 * PI * r;
    let s = u * per;
    const legs = [[100 - 2 * r, (t) => [-50 + r + t, -22.5 - out]], [(PI / 2) * r, (t) => [50 - r + Math.sin(t / r) * (r + out), -22.5 + r - Math.cos(t / r) * (r + out)]], [45 - 2 * r, (t) => [50 + out, -22.5 + r + t]],
      [(PI / 2) * r, (t) => [50 - r + Math.cos(t / r) * (r + out), 22.5 - r + Math.sin(t / r) * (r + out)]], [100 - 2 * r, (t) => [50 - r - t, 22.5 + out]], [(PI / 2) * r, (t) => [-50 + r - Math.sin(t / r) * (r + out), 22.5 - r + Math.cos(t / r) * (r + out)]],
      [45 - 2 * r, (t) => [-50 - out, 22.5 - r - t]], [(PI / 2) * r, (t) => [-50 + r - Math.cos(t / r) * (r + out), -22.5 + r - Math.sin(t / r) * (r + out)]]];
    for (const [len, at] of legs) { if (s <= len) return at(s); s -= len; }
    return legs[0][1](0);
  });
  const rail = (out, y, tube, color, mat = "gloss") => wall.tube(loop(out).map(([x, z]) => [x, y, z]), tube, { closed: true, steps: 220, seg: 6, color, mat, tension: 0.4 });
  rail(0.3, 2.9, 0.22, hexOf(colors[0][0]));
  rail(0.1, 0.25, 0.3, 0xe9c23c);
  place(group, wall);
  for (const s of [-1, 1]) goal(group, s * 41.5, s, { z: 3, h: 3.2, deep: 3, color: 0xd6283a, tube: 0.2, cells: 14 });
  const lampPlaces = builder("goal-lamps");
  for (const s of [-1, 1]) { lampPlaces.cyl(0.3, 0.3, 2, { at: [s * 51.6, 7.4, 0], color: 0x3a3048 }); lampPlaces.sphere(0.7, { at: [s * 51.6, 8.8, 0], color: 0x9a1524, mat: "gloss", seg: 12 }); }
  place(group, lampPlaces);
  group.add(rafters([50, 24], 48), banners(colors, crests, 14, -42, 40, 9));
  return { group };
}

function pitch({ colors }) {
  const [w, d] = [132, 68];
  const c = board(w, d, 2048);
  grass(c, { x: -w / 2, z: -d / 2, w, d, bands: 26, light: "#55a149", dark: "#438c3d", seed: 6 });
  const t = 0.26;
  line(c, [[-47.5, -20.5], [47.5, -20.5], [47.5, 20.5], [-47.5, 20.5]], t, "#fbfaf2", true);
  line(c, [[0, -20.5], [0, 20.5]], t);
  circle(c, 0, 0, 7, t);
  c.fillStyle = "#fbfaf2"; c.beginPath(); c.arc(0, 0, 0.45, 0, 7); c.fill();
  for (const s of [-1, 1]) {
    line(c, [[s * 47.5, -13], [s * 33, -13], [s * 33, 13], [s * 47.5, 13]], t);
    line(c, [[s * 47.5, -7], [s * 42.4, -7], [s * 42.4, 7], [s * 47.5, 7]], t);
    c.fillStyle = "#fbfaf2"; c.beginPath(); c.arc(s * 37, 0, 0.42, 0, 7); c.fill();
    circle(c, s * 37, 0, 7, t, "#fbfaf2", s < 0 ? -0.96 : PI - 0.96, s < 0 ? 0.96 : PI + 0.96);
    for (const z of [-20.5, 20.5]) circle(c, s * 47.5, z, 1.2, t);
  }
  wear(c, [[-45, 0, 4, 5, 60], [45, 0, 4, 5, 60], [0, 0, 8, 6, 36]], "110,96,46");
  grain(c, 0.12, 13);
  lamps(c, w, d, 0.46);
  const group = new Group();
  group.add(floorOf(c, w, d), surround(0x2f6a2c));
  for (const s of [-1, 1]) goal(group, s * 47.5, s, { z: 5.5, h: 4.7, deep: 3.4, color: 0xf8f6f0, tube: 0.18, cells: 18 });
  const p = builder("pitchside");
  for (const x of [-47.5, 47.5]) for (const z of [-20.5, 20.5]) { p.cyl(0.05, 0.05, 2.6, { at: [x, 1.3, z], color: 0xf4f0e8, seg: 6 }); p.box(0.9, 0.62, 0.05, { at: [x + 0.45, 2.3, z], color: 0xff6a3c, bevel: 0 }); }
  for (const s of [-1, 1]) dugout(p, s * 11, -26.2, 9, hexOf(colors[s < 0 ? 1 : 0][0]), 1.9);
  lens(p, 0, -24.6, 2, 0); lens(p, -30, -24.6, 2, 0.3); lens(p, 30, -24.6, 2, -0.3);
  place(group, p);
  return { group };
}

function tennis() {
  const [w, d] = [150, 84];
  const c = board(w, d, 2048);
  fillBox(c, -w / 2, -d / 2, w, d, "#1f6a5c");
  fillBox(c, -37.5, -17, 75, 34, "#2b62ad");
  const rng = seeded(41);
  for (let i = 0; i < 160; i += 1) { c.fillStyle = `rgba(${rng() < 0.5 ? "255,255,255" : "8,20,44"},${rng() * 0.035})`; c.beginPath(); c.ellipse((rng() - 0.5) * w, (rng() - 0.5) * d, 3 + rng() * 12, 2 + rng() * 6, rng() * 3, 0, 7); c.fill(); }
  const t = 0.34;
  line(c, [[-37.5, -17], [37.5, -17], [37.5, 17], [-37.5, 17]], t + 0.1, "#fbfaf2", true);
  for (const z of [-12.8, 12.8]) line(c, [[-37.5, z], [37.5, z]], t);
  for (const x of [-20, 20]) line(c, [[x, -12.8], [x, 12.8]], t);
  line(c, [[-20, 0], [20, 0]], t);
  for (const s of [-1, 1]) line(c, [[s * 37.5, 0], [s * 36.4, 0]], t);
  for (const s of [-1, 1]) text(c, "Mandalay Bay Open", s * 53, 0, { size: 5.4, turn: s < 0 ? -PI / 2 : -PI / 2, color: "rgba(247,243,232,.86)", font: FONT_DISPLAY, weight: 400 });
  wear(c, [[-40, 0, 5, 9, 50], [40, 0, 5, 9, 50]], "226,232,240", 4);
  grain(c, 0.09, 23);
  lamps(c, w, d, 0.42, 0.36);
  const group = new Group();
  group.add(floorOf(c, w, d, { roughness: 0.85 }), surround(0x173a36));
  group.add(netting([[[0, 0, -19], [0, 0, 19], [0, 3.1, 19], [0, 3.1, -19], 6, 0.5]], 14, 0.5));
  const p = builder("tennis");
  p.box(0.2, 0.42, 38, { at: [0, 3.15, 0], color: 0xf8f5ec, bevel: 0.05 });
  p.mirror((s) => p.cyl(0.24, 0.24, 3.6, { at: [0, 1.8, s * 19], color: 0x2a4a44, mat: "gloss" }));
  p.box(0.16, 3, 0.4, { at: [0, 1.5, 0], color: 0xf8f5ec, bevel: 0 });
  // The umpire's chair, the players' benches and the clock.
  p.group({ at: [0, 0, -25], scale: 3 }, () => {
    for (const [x, z] of [[-0.4, -0.35], [0.4, -0.35], [-0.4, 0.35], [0.4, 0.35]]) p.cyl(0.035, 0.05, 1.7, { at: [x, 0.85, z], rot: [z * -0.2, 0, x * 0.16], color: 0xf3eee3 });
    p.box(0.72, 0.07, 0.66, { at: [0, 1.7, 0], color: 0x1f6a5c }); p.box(0.72, 0.6, 0.07, { at: [0, 2, -0.3], color: 0x1f6a5c });
    for (let i = 1; i < 5; i += 1) p.box(0.6, 0.04, 0.07, { at: [0, i * 0.34, 0.42 - i * 0.02], color: 0xf3eee3, bevel: 0 });
    p.cyl(1.05, 1.05, 0.05, { at: [0, 3.2, 0], color: 0xf3eee3, seg: 18 }); p.cone(1.1, 0.42, { at: [0, 3.42, 0], color: 0x1f6a5c, mat: "fabric", seg: 10 }); p.cyl(0.03, 0.03, 1.3, { at: [0, 2.6, -0.32], color: 0xcfd6de });
  });
  for (const s of [-1, 1]) {
    p.group({ at: [s * 10, 0, -26], scale: 2.7 }, () => { p.block(2.4, 0.5, 0.6, { at: [0, 0, 0], color: 0xf3eee3 }); p.block(2.4, 0.6, 0.1, { at: [0, 0.5, -0.28], color: 0x1f6a5c }); p.block(0.5, 0.66, 0.5, { at: [1.7, 0, 0], color: 0x35518c, mat: "gloss" }); });
  }
  lens(p, -52, -20, 3, 1.2); lens(p, -52, 20, 3, 1.9);
  place(group, p);
  return { group };
}

/** Home plate and what the diamond hangs from. The outfield is drawn out to its true depth. */
export const PLATE = [0, 20.1];
export const deepen = (x, y) => {
  const out = Math.max(0, 13.4 - y);
  return [(x - 50) * (1 + out * 0.03), y - 22.5 - out * 2.05];
};
const WALL = { z: -14, r: 50 };

function diamond({ colors, crests }) {
  const [w, d, cz] = [152, 118, -12];
  const c = board(w, d, 2048, cz);
  fillBox(c, -w / 2, cz - d / 2, w, d, "#2f6a35");
  // Chequered by the mower, corner to corner.
  c.save();
  c.translate(0, 0); c.rotate(PI / 4);
  for (let i = -12; i < 12; i += 1) for (let j = -12; j < 12; j += 1) { c.fillStyle = (i + j) % 2 ? "#4b9743" : "#418a3b"; c.fillRect(i * 7.4, j * 7.4, 7.5, 7.5); }
  c.restore();
  const dirt = "#b9764a";
  c.strokeStyle = "#a96a42"; c.lineWidth = 5.4; c.beginPath(); c.arc(0, WALL.z, WALL.r - 2.4, PI, PI * 2); c.stroke();
  const [px, pz] = PLATE;
  c.fillStyle = dirt;
  c.beginPath(); c.moveTo(px, pz + 1.5); c.lineTo(-20.6, 0); c.arc(0, 5.4, 21.2, PI + 0.26, -0.26); c.closePath(); c.fill();
  c.fillStyle = "#469140"; c.beginPath(); c.moveTo(0, 16.6); c.lineTo(-11.8, 2.3); c.lineTo(0, -6.8); c.lineTo(11.8, 2.3); c.closePath(); c.fill();
  c.fillStyle = dirt; c.beginPath(); c.arc(px, pz, 5.4, 0, 7); c.fill();
  c.beginPath(); c.arc(0, 2.5, 2.9, 0, 7); c.fill();
  for (const [x, z] of [[14.6, 2.1], [-14.6, 2.1], [0, -9.1]]) { c.beginPath(); c.arc(x, z, 3.4, 0, 7); c.fill(); }
  wear(c, [[0, 20, 5, 4, 60], [0, 2.5, 3, 2, 30], [14, 0, 5, 4, 40], [-14, 0, 5, 4, 40], [0, -10, 9, 3, 40]], "92,48,24");
  const foul = (s) => line(c, [[px, pz], [px + s * 47, pz - 58]], 0.34, "#fbfaf2");
  foul(1); foul(-1);
  for (const s of [-1, 1]) line(c, [[s * 1.1, pz - 2.1], [s * 3.3, pz - 2.1], [s * 3.3, pz + 2.4], [s * 1.1, pz + 2.4]], 0.18, "#fbfaf2", true);
  crest(c, crests[0], 0, 30.4, 9, 0.9);
  grain(c, 0.12, 19);
  lamps(c, w * 0.96, d, 0.42, 0.4, cz);
  const group = new Group();
  group.add(floorOf(c, w, d, { cz }), surround(0x1b2a22));
  const p = builder("ballpark");
  for (const [x, z] of [[14.6, 2.1], [-14.6, 2.1], [0, -9.1]]) p.box(1.5, 0.3, 1.5, { at: [x, 0.12, z], rot: [0, PI / 4, 0], color: 0xfbf8f0, bevel: 0.08 });
  p.extrude([[-0.8, 0.6], [0.8, 0.6], [0.8, -0.1], [0, -0.8], [-0.8, -0.1]], 0.12, { at: [px, 0.06, pz], rot: [PI / 2, 0, 0], color: 0xfbf8f0 });
  p.lathe([[2.9, 0], [1.9, 0.34], [0.9, 0.46], [0.001, 0.46]], { at: [0, 0, 2.5], color: 0xb9764a, mat: "matte", seg: 24 });
  p.box(1.2, 0.08, 0.3, { at: [0, 0.5, 2.5], color: 0xfbf8f0, bevel: 0 });
  // Outfield wall, padded, with its yellow line and the poles at the corners.
  const n = 40;
  for (let i = 0; i < n; i += 1) {
    const a = PI + ((i + 0.5) / n) * PI;
    const [x, z] = [Math.cos(a) * WALL.r, WALL.z + Math.sin(a) * WALL.r];
    p.group({ at: [x, 0, z], rot: [0, PI / 2 - a + PI, 0] }, () => { p.block((PI * WALL.r) / n + 0.1, 4.6, 0.7, { at: [0, 0, 0], color: i % 2 ? 0x1d4436 : 0x204b3b, mat: "satin", bevel: 0.1 }); p.box((PI * WALL.r) / n + 0.1, 0.22, 0.8, { at: [0, 4.7, 0], color: 0xf4c832, bevel: 0 }); });
  }
  for (const s of [-1, 1]) {
    p.cyl(0.2, 0.24, 20, { at: [s * 44.6, 10, -35.2], color: 0xf4c832, mat: "gloss", seg: 8 });
    dugout(p, s * 35, 3, 12, hexOf(colors[s < 0 ? 1 : 0][0]), 1.9);
  }
  place(group, p);
  return { group };
}

/* ── The golf green ─────────────────────────────────────────────────────── */

/**
 * The last green of a course by the Strip, in metres, with the hole at the
 * origin. The gallery stands on a bank behind it.
 * @returns {{ group: Group, seats: object[], flag: Mesh }}
 */
export function links() {
  const [w, d] = [120, 96];
  const c = board(w, d, 2048, -6);
  grass(c, { x: -w / 2, z: -54, w, d, bands: 1, light: "#3c7a34", dark: "#3c7a34", seed: 12 });
  const rng = seeded(8);
  for (let i = 0; i < 900; i += 1) { c.fillStyle = `rgba(${rng() < 0.5 ? "24,58,22" : "120,150,62"},${0.05 + rng() * 0.1})`; c.beginPath(); c.ellipse((rng() - 0.5) * w, -6 + (rng() - 0.5) * d, 0.4 + rng() * 2, 0.3 + rng(), rng() * 3, 0, 7); c.fill(); }
  const blob = (x, z, rx, rz, color, wobble = 0.12, seed = 1) => {
    c.fillStyle = color; c.beginPath();
    for (let i = 0; i <= 60; i += 1) { const a = (i / 60) * PI * 2; const k = 1 + wobble * Math.sin(a * 3 + seed) + wobble * 0.5 * Math.sin(a * 5 + seed * 2); c.lineTo(x + Math.cos(a) * rx * k, z + Math.sin(a) * rz * k); }
    c.fill();
  };
  // The fairway comes in from the near side; then the fringe, and the green cut in two directions.
  blob(8, 34, 19, 30, "#4d933f", 0.08, 2);
  blob(0, -1, 17.4, 13.4, "#4a913d", 0.07, 4);
  c.save();
  blob(0, -1, 15.6, 11.8, "#66b150", 0.07, 4);
  c.clip();
  c.rotate(0.5);
  for (let i = -20; i < 20; i += 2) { c.fillStyle = "rgba(255,255,190,.085)"; c.fillRect(i * 1.3, -40, 1.3, 80); }
  c.restore();
  for (const [x, z, rx, rz, seed] of [[-20.5, 3, 4.8, 3.2, 1], [-15, -13, 5, 2.4, 3], [19.6, -8, 3.6, 4.4, 5]]) { blob(x, z + 0.25, rx + 0.5, rz + 0.45, "#2c5f29", 0.14, seed); blob(x, z, rx, rz, "#ecd9a6", 0.14, seed); blob(x + 0.3, z + 0.5, rx * 0.75, rz * 0.6, "rgba(255,246,216,.55)", 0.14, seed); }
  c.fillStyle = "#0a0c08"; c.beginPath(); c.arc(0, 0, 0.13, 0, 7); c.fill();
  circle(c, 0, 0, 0.14, 0.025, "#f4f4ea");
  grain(c, 0.1, 27);
  const group = new Group();
  const lawn = surround(0x35692e, 520);
  const turf = floorOf(c, w, d, { cz: -6, env: 0.25 });
  turf.material.color.setScalar(0.8);
  group.add(turf, lawn);

  // Water down the right, with the evening in it.
  const pond = new Mesh(new PlaneGeometry(1, 1), new MeshStandardMaterial({ color: 0x3f6f96, roughness: 0.12, metalness: 0.35, envMapIntensity: 1.5 }));
  const ring = []; const face = [];
  for (let i = 0; i <= 48; i += 1) { const a = (i / 48) * PI * 2; const k = 1 + 0.13 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 5); ring.push(39 + Math.cos(a) * 14 * k, 0.03, 4 - Math.sin(a) * 17 * k); if (i < 48) face.push(49, i, i + 1); }
  ring.push(39, 0.03, 4);
  const shape = new BufferGeometry();
  shape.setAttribute("position", new BufferAttribute(new Float32Array(ring), 3));
  shape.setIndex(face);
  shape.computeVertexNormals();
  pond.geometry.dispose();
  pond.geometry = shape;
  group.add(pond);

  // The bank and everyone on it.
  const seats = [];
  const [inner, depth, rows] = [20.5, 11, 6];
  const pos = []; const col = []; const index = [];
  const steps = 70;
  const [from, to] = [PI * 1.06, PI * 1.94];
  for (let i = 0; i <= steps; i += 1) {
    const a = from + ((to - from) * i) / steps;
    const end = Math.min(1, Math.min(i, steps - i) / 9);
    for (let k = 0; k <= 8; k += 1) {
      const t = k / 8;
      const out = inner - 2 + t * (depth + 12);
      const y = -0.06 + end * 3.3 * Math.sin(Math.min(1, t * 1.35) * PI * 0.5) * (t > 0.8 ? 1 - (t - 0.8) * 4 : 1);
      pos.push(Math.cos(a) * out, y, Math.sin(a) * out * 0.92 - 2);
      const v = 0.8 + 0.2 * Math.sin(i * 1.7 + k * 2.3);
      col.push(0.07 * v, 0.2 * v, 0.055 * v);
      if (i < steps && k < 8) { const q = i * 9 + k; index.push(q, q + 1, q + 9, q + 9, q + 1, q + 10); }
    }
  }
  const bank = new BufferGeometry();
  bank.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  bank.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
  bank.setIndex(index);
  bank.computeVertexNormals();
  const hill = new Mesh(bank, new MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0.4, side: DoubleSide }));
  hill.receiveShadow = true;
  group.add(hill);
  for (let row = 0; row < rows; row += 1) {
    const out = inner + row * 1.5;
    const t = (out - inner + 2) / (depth + 12);
    const n = Math.floor(((to - from) * out) / 0.98);
    for (let i = 3; i < n - 3; i += 1) {
      if (rng() < 0.12) continue;
      const a = from + ((to - from) * (i + (row % 2) * 0.5 + (rng() - 0.5) * 0.3)) / n;
      const end = Math.min(1, (Math.min(i, n - i) / n) * (steps / 9));
      seats.push({ x: Math.cos(a) * out, y: end * 3.3 * Math.sin(Math.min(1, t * 1.35) * PI * 0.5) - 0.5, z: Math.sin(a) * out * 0.92 - 2, light: 0.92 + rng() * 0.2, side: -1, u: i / n });
    }
  }
  const p = builder("links");
  // The rope, the flag, a leaderboard and the bags.
  const rope = [];
  for (let i = 0; i <= 26; i += 1) { const a = from + ((to - from) * i) / 26; const [x, z] = [Math.cos(a) * (inner - 1.3), Math.sin(a) * (inner - 1.3) * 0.92 - 2]; rope.push([x, 0.92, z]); p.cyl(0.03, 0.03, 1, { at: [x, 0.5, z], color: 0xf4efe2, seg: 6 }); }
  p.tube(rope, 0.022, { steps: 90, seg: 5, color: 0xf6e7bd });
  p.cyl(0.016, 0.02, 2.5, { at: [0, 1.25, 0], color: 0xf8f3e6, mat: "gloss", seg: 8 });
  place(group, p);
  const flag = new Mesh(new PlaneGeometry(0.72, 0.46, 8, 1).translate(0.36, 0, 0), new MeshStandardMaterial({ color: 0xe23b3b, roughness: 0.8, side: DoubleSide }));
  flag.position.set(0, 2.24, 0);
  flag.castShadow = true;
  group.add(flag);
  return { group, seats, flag };
}

const hexOf = (color) => parseInt(color.slice(1), 16);

/* ── Stands and cameras ─────────────────────────────────────────────────── */

const bySide = (x) => (x < -12 ? 1 : x > 12 ? 0 : -1);

/**
 * How each kind of place is laid out.
 * `camera(f)` gives the broadcast view for a focus point: where the eye is and what it looks at.
 */
export const PLACES = {
  gridiron: {
    build: gridiron, tall: 3.9, indoor: false, seat: 2, full: 0.95, span: [0.16, 0.84], sideAt: bySide,
    edge: { hx: 66, hz: 33.5, corner: 15 }, boards: { out: -1.2, y: 0.05, height: 2.1 },
    tiers: [{ out: 0, y: 3.4, rows: 12, deep: 2.5, rise: 1.35 }, { out: 34, y: 24, rows: 11, deep: 2.5, rise: 1.75, wall: 5 }], ribbon: { out: 33.8, y: 20.6, height: 2.6 },
    fov: 27, camera: (f) => ({ eye: [f.x * 0.92, 15.5, 52], look: [f.x, 2.6, f.z * 0.2] }), reach: 33, opening: { eye: [-74, 46, 62], look: [6, 0, -14] },
    masts: [[-78, -62], [78, -62]], mastHeight: 62, board: { x: 0, y: 40, z: -86, w: 46 }, palms: [],
  },
  court: {
    build: court, tall: 7.2, indoor: true, seat: 3.6, full: 0.96, span: [0.17, 0.83], sideAt: () => 0, light: 0.8,
    edge: { hx: 66, hz: 33, corner: 8 }, boards: { out: -0.8, y: 0.05, height: 2.8 },
    tiers: [{ out: 0, y: 3.4, rows: 9, deep: 4.2, rise: 2.5 }, { out: 43, y: 32, rows: 6, deep: 4.2, rise: 3.2, wall: 7 }], ribbon: { out: 42.6, y: 27.4, height: 3 },
    fov: 27, camera: (f) => ({ eye: [f.x * 0.8, 23, 66], look: [f.x * 0.98, 5.2, -1] }), reach: 28, opening: { eye: [-58, 40, 58], look: [4, 6, -8] }, cube: { y: 38, w: 22 },
  },
  rink: {
    build: rink, tall: 4.6, indoor: true, seat: 2.5, full: 0.96, span: [0.17, 0.83], sideAt: () => 0, light: 0.85,
    edge: { hx: 52, hz: 24.5, corner: 15 }, boards: { out: -1.6, y: 0.5, height: 2.3, white: true }, glass: true,
    tiers: [{ out: 0.4, y: 3.1, rows: 12, deep: 3, rise: 1.85 }, { out: 41, y: 31, rows: 7, deep: 3, rise: 2.4, wall: 6 }], ribbon: { out: 40.7, y: 27, height: 2.6 },
    fov: 25, camera: (f) => ({ eye: [f.x * 0.88, 20, 53], look: [f.x, 1.8, f.z * 0.25] }), reach: 29, opening: { eye: [-56, 38, 50], look: [4, 0, -6] }, cube: { y: 36, w: 20 },
  },
  pitch: {
    build: pitch, tall: 3.7, indoor: false, seat: 2, full: 0.94, span: [0.16, 0.84], sideAt: bySide,
    edge: { hx: 63, hz: 32, corner: 9 }, boards: { out: -3.4, y: 0.05, height: 1.9 },
    tiers: [{ out: 0, y: 2.6, rows: 17, deep: 2.5, rise: 1.4 }], roof: { out: 6, y: 34, deep: 42 },
    fov: 26, camera: (f) => ({ eye: [f.x * 0.9, 15.5, 51], look: [f.x, 2.3, f.z * 0.3] }), reach: 31, opening: { eye: [-70, 40, 58], look: [4, 0, -10] },
    masts: [[-92, -64], [92, -64]], mastHeight: 48, board: { x: 0, y: 31, z: -66, w: 34 },
  },
  tennis: {
    build: tennis, tall: 6.2, indoor: false, seat: 3.2, full: 0.95, span: [-0.14, 0.69], sideAt: () => -1,
    edge: { hx: 73, hz: 38, corner: 10 }, boards: { out: -0.9, y: 0.05, height: 3.4, deep: true },
    tiers: [{ out: 0, y: 4.6, rows: 10, deep: 3.6, rise: 2.3 }],
    fov: 27, camera: (f) => ({ eye: [94, 33, f.z * 0.12], look: [1, 0, f.z * 0.18] }), reach: 1, opening: { eye: [70, 60, 74], look: [-8, 0, -8] },
    masts: [[-104, -58], [-104, 58]], mastHeight: 52, board: { x: -122, y: 36, z: 0, w: 36, turn: Math.PI / 2 }, palms: [[-124, -44, 7], [-128, -24, 8], [-128, 26, 8], [-124, 46, 7], [-92, -88, 8], [-50, -92, 8], [-10, -92, 8], [30, -92, 8]],
  },
  diamond: {
    build: diamond, tall: 4, indoor: false, seat: 2.1, full: 0.93, span: [0.24, 0.76], sideAt: bySide, place: deepen,
    edge: { hx: 53, hz: 53, corner: 52.9 }, shift: -14, boards: null,
    tiers: [{ out: 0, y: 5.4, rows: 9, deep: 2.6, rise: 1.5 }],
    fov: 33, camera: (f) => ({ eye: [f.x * 0.3, 15, 51], look: [f.x * 0.45, 6.6, Math.min(0, f.z) * 0.3] }), reach: 40, opening: { eye: [-50, 34, 44], look: [6, 4, -20] },
    masts: [[-66, -62], [66, -62]], mastHeight: 46, board: { x: 0, y: 24, z: -92, w: 24 }, palms: [[-80, -40, 6], [-86, -28, 7], [80, -40, 6], [86, -28, 7]],
  },
};
