/** The arrival hall's stonework: panelled columns, balcony, tray ceiling, crystal lanterns, brass doors, direction screens. */
import { BufferAttribute, BufferGeometry, MeshBasicMaterial, PlaneGeometry } from "../../../vendor/three.bundle.js";
import { FONT_UI, PAL, canvasTexture, css, defineProp, litMaterial, makeCanvas } from "../kit.js";
import { FLOORS, UPPERS, WALLS } from "../surfaces.js";

const TAU = Math.PI * 2;
/** Painted plaster, its shadow, the bronze of the lanterns and the iron of the rail. */
const CREAM = 0xe6dac2; const SHADE = 0x9d8a6c; const BRONZE = 0x57412b; const IRON = 0x15130f;
const PLASTER = { color: CREAM, mat: "satin" };
const BRASS = { color: 0xd8a84e, mat: "brushed" };

// ─── Carving ───────────────────────────────────────────────────────────────

/** A rounded ridge along the current path: height as grey, brighter toward the middle. */
function ridge(ctx, width, top = 255) {
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (let k = 0; k < 5; k += 1) { const v = Math.round(top * (0.36 + k * 0.16)); ctx.strokeStyle = `rgb(${v},${v},${v})`; ctx.lineWidth = width * (1 - k * 0.2); ctx.stroke(); }
}
/** A pointed leaf from [x, y] toward `a`, `len` long, bending by `curl`, with a cut midrib. */
function carvedLeaf(ctx, x, y, a, len, wide, curl = 0) {
  const at = (t) => { const b = a + curl * t; return [x + Math.cos(b) * len * t, y + Math.sin(b) * len * t]; };
  for (let k = 0; k < 5; k += 1) {
    const v = 90 + k * 34; ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.beginPath();
    for (const side of [1, -1]) for (let i = 0; i <= 8; i += 1) { const t = side > 0 ? i / 8 : 1 - i / 8; const [px, py] = at(t); const w = wide * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.1)) * (1 - k * 0.19) * side; const n = a + curl * t * 1.6 + Math.PI / 2; ctx.lineTo(px + Math.cos(n) * w, py + Math.sin(n) * w); }
    ctx.fill();
  }
  ctx.strokeStyle = "rgb(70,70,70)"; ctx.lineWidth = Math.max(1, wide * 0.14); ctx.beginPath(); for (let i = 1; i <= 7; i += 1) ctx.lineTo(...at(i / 8)); ctx.stroke();
}
/** Paints plaster from a height map: `draw(ctx, w, h)` in greys. `from` is where the light comes from on the canvas; `glow` how much stronger it is at the foot. */
const carved = (draw, { c = CREAM, shade = SHADE, from = [0.25, 1], deep = 1, glow = 0 } = {}) => (ctx, w, h) => {
  const map = makeCanvas(w, h); const m = map.getContext("2d", { willReadFrequently: true }); m.fillStyle = "#000"; m.fillRect(0, 0, w, h); draw(m, w, h);
  const src = m.getImageData(0, 0, w, h).data; const out = ctx.createImageData(w, h); const at = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4];
  const hi = [(c >> 16) & 255, (c >> 8) & 255, c & 255]; const lo = [(shade >> 16) & 255, (shade >> 8) & 255, shade & 255]; const reach = Math.max(1, Math.round(h / 130));
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const slope = ((at(x + reach, y) - at(x - reach, y)) * -from[0] + (at(x, Math.min(h - 1, y + reach)) - at(x, Math.max(0, y - reach))) * -from[1]) / 255;
    // The ground of a carving never sees much light.
    const lit = (0.62 + at(x, y) / 670 + slope * 0.62 * deep) * (1 + glow * ((y / h) ** 2 - 0.35)); const k = Math.max(0, Math.min(1, lit)); const over = Math.max(0, lit - 1) * 26; const i = (y * w + x) * 4;
    for (let q = 0; q < 3; q += 1) out.data[i + q] = lo[q] * 0.55 + (hi[q] - lo[q] * 0.55) * k + over; out.data[i + 3] = 255;
  }
  ctx.putImageData(out, 0, 0); map.width = 0;
};
const materials = new Map();
/** A band of carving that repeats every `every` tiles along a moulding; the lamps hidden below it give it `shine`. */
function carving(name, every, w, h, draw, { shine = 0.3, ...opts } = {}) {
  if (!materials.has(name)) {
    const map = canvasTexture(`carved:${name}`, w, h, carved(draw, opts), { repeat: true }); map.repeat.set(1 / every, 1);
    materials.set(name, Object.assign(litMaterial({ map, roughness: 0.62, metalness: 0, envMapIntensity: 0.8, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: shine }), { name: `carved-${name}` }));
  }
  return materials.get(name);
}

/** Running vine: a wave with a scroll in every hollow and leaves along it. */
function vine(ctx, w, h) {
  const n = 2; const s = w / n;
  for (let i = -1; i <= n; i += 1) {
    const up = i % 2 ? 1 : -1; const cx = (i + 0.5) * s; const cy = h * (0.5 - up * 0.02);
    ctx.beginPath(); for (let q = 0; q <= 20; q += 1) ctx.lineTo(i * s + (q / 20) * s, h * 0.5 + Math.sin((q / 20) * Math.PI) * up * h * 0.33); ridge(ctx, h * 0.075);
    ctx.beginPath(); for (let q = 0; q <= 40; q += 1) { const t = q / 40; const r = h * 0.29 * (1 - t * 0.86); const a = up * (Math.PI * 0.5 + t * TAU * 1.25); ctx.lineTo(cx + Math.cos(a) * r * 1.15, cy + Math.sin(a) * r); } ridge(ctx, h * 0.065);
    for (let q = 0; q < 7; q += 1) { const a = up * (0.6 + q * 0.78); carvedLeaf(ctx, cx + Math.cos(a) * h * 0.27, cy + Math.sin(a) * h * 0.25, a + up * 0.7, h * 0.22, h * 0.05, up * 0.8); }
    ctx.beginPath(); ctx.arc(cx, cy, h * 0.03, 0, TAU); ridge(ctx, h * 0.07);
    carvedLeaf(ctx, i * s, h * 0.5, up * -0.9, h * 0.34, h * 0.06, up * 1.1); carvedLeaf(ctx, i * s, h * 0.5, Math.PI + up * -0.9, h * 0.3, h * 0.05, up * 1.1);
  }
}
/** Tall leaves shoulder to shoulder, the back row showing between the front. */
function acanthus(ctx, w, h) {
  const n = 2; const s = w / n;
  for (let i = 0; i <= n; i += 1) { const x = i * s; carvedLeaf(ctx, x, h * 1.02, -Math.PI / 2, h * 0.96, s * 0.2); for (const k of [-1, 1]) for (let q = 0; q < 4; q += 1) carvedLeaf(ctx, x, h * (0.86 - q * 0.19), -Math.PI / 2 + k * 0.9, s * 0.34, s * 0.06, k * 0.7); }
  for (let i = 0; i < n; i += 1) {
    const x = (i + 0.5) * s;
    for (const k of [-1, 1]) { ctx.beginPath(); for (let q = 0; q <= 30; q += 1) { const t = q / 30; const r = s * 0.2 * (1 - t * 0.85); const a = Math.PI / 2 - k * (Math.PI / 2 + t * TAU * 1.1); ctx.lineTo(x + k * s * 0.22 - Math.cos(a) * r * k * -1, h * 0.3 + Math.sin(a) * r); } ridge(ctx, s * 0.06); }
    for (let q = -3; q <= 3; q += 1) carvedLeaf(ctx, x, h * 0.98, -Math.PI / 2 + q * 0.24, h * (0.62 - Math.abs(q) * 0.07), s * 0.055, q * 0.14);
  }
}
/** Egg and dart. */
function eggs(ctx, w, h) {
  const n = 4; const s = w / n;
  for (let i = 0; i < n; i += 1) {
    const x = (i + 0.5) * s; ctx.save(); ctx.translate(x, h * 0.5); ctx.scale(1, (h * 0.42) / (s * 0.34));
    for (let k = 0; k < 5; k += 1) { const v = 110 + k * 36; ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.beginPath(); ctx.arc(0, 0, s * 0.3 * (1 - k * 0.19), 0, TAU); ctx.fill(); }
    ctx.restore(); ctx.beginPath(); ctx.moveTo(x + s / 2, h * 0.1); ctx.lineTo(x + s / 2, h * 0.9); ridge(ctx, s * 0.13); ctx.beginPath(); ctx.moveTo(x - s / 2, h * 0.1); ctx.lineTo(x - s / 2, h * 0.9); ridge(ctx, s * 0.13);
  }
}
/** Pierced leafwork round a lantern. */
function pierced(ctx, w, h) {
  ctx.fillStyle = "rgb(30,30,30)"; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i += 1) { const a = i * 2.4; const x = ((i * 0.382) % 1) * w; const y = h * (0.12 + ((i * 0.618) % 1) * 0.76); for (const dx of [-w, 0, w]) carvedLeaf(ctx, x + dx, y, a, h * 0.34, h * 0.06, 1.4); }
  for (const y of [0.04, 0.96]) { ctx.beginPath(); ctx.moveTo(0, h * y); ctx.lineTo(w, h * y); ridge(ctx, h * 0.07); }
}
const VINE = () => carving("vine", 1.6, 512, 160, vine, { glow: 0.2, c: 0xf0e2bd, shade: 0x86703f, deep: 1.5, shine: 0.34 });
const ACANTHUS = () => carving("acanthus", 0.8, 384, 320, acanthus, { from: [0.12, 1.1], glow: 0.55, c: 0xf6ead2, shade: 0x8d7550, deep: 1.4, shine: 0.5 });
const EGGS = () => carving("eggs", 0.62, 256, 72, eggs, { deep: 1.3, shine: 0.4 });
const PIERCED = () => carving("pierced", 1, 384, 160, pierced, { shade: 0x3a2e20, deep: 1.3, shine: 0.45 });

// ─── Floors and walls ──────────────────────────────────────────────────────

const WAXED = { roughness: 0.24, metalness: 0.02, envMapIntensity: 0.9 };
Object.assign(FLOORS, {
  /** The hall: pale polished marble, a small dark stone where four slabs meet. */
  arrivalMarble: {
    period: 4, res: 768, mirror: 0.5, mat: WAXED,
    draw(ctx, w, h) {
      FLOORS.hotelIvory.draw(ctx, w, h); const s = w / 2;
      ctx.fillStyle = "rgba(244,236,220,0.45)"; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(120,100,74,0.55)"; ctx.lineWidth = w * 0.003; for (let i = 0; i <= 2; i += 1) { ctx.beginPath(); ctx.moveTo(i * s, 0); ctx.lineTo(i * s, h); ctx.moveTo(0, i * s); ctx.lineTo(w, i * s); ctx.stroke(); }
      for (let y = 0; y <= 2; y += 1) for (let x = 0; x <= 2; x += 1) for (const [r, c] of [[0.05, "#8d7450"], [0.04, "#3b3229"]]) { ctx.fillStyle = c; ctx.beginPath(); for (let q = 0; q < 4; q += 1) ctx.lineTo(x * s + Math.cos(q * 1.5708) * w * r, y * s + Math.sin(q * 1.5708) * w * r); ctx.fill(); }
    },
  },
  /** Its walks: one lozenge to a tile, honey stone on grey. */
  arrivalWalk: {
    period: 2, res: 512, mirror: 0.5, mat: WAXED,
    draw(ctx, w, h) {
      FLOORS.arrivalMarble.draw(ctx, w, h); const s = w / 2;
      ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = "#b5a48a"; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = "source-over";
      for (let y = 0; y < 2; y += 1) for (let x = 0; x < 2; x += 1) for (const [r, c] of [[0.5, "#463a2d"], [0.46, "#e2d6bf"], [0.27, "#9c7a4c"], [0.235, "#d3b98d"]]) { ctx.fillStyle = c; ctx.beginPath(); for (let q = 0; q < 4; q += 1) ctx.lineTo((x + 0.5 + Math.cos(q * 1.5708) * r) * s, (y + 0.5 + Math.sin(q * 1.5708) * r) * s); ctx.fill(); }
    },
  },
});
/** A raised panel with light on its lower edges, as the lamps under the balcony give it. */
function panel(ctx, x, y, w, h, t) {
  ctx.fillStyle = "#efe4ce"; ctx.fillRect(x, y, w, h);
  for (const [o, top, side, foot] of [[0, "#8f7c5f", "#c2b092", "#fff7e6"], [t, "#fbf1dd", "#d6c7aa", "#a08c6c"]]) {
    ctx.fillStyle = top; ctx.fillRect(x + o, y + o, w - o * 2, t); ctx.fillStyle = foot; ctx.fillRect(x + o, y + h - o - t, w - o * 2, t);
    ctx.fillStyle = side; ctx.fillRect(x + o, y + o, t, h - o * 2); ctx.fillRect(x + w - o - t, y + o, t, h - o * 2);
  }
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, "#f1e6d0"); g.addColorStop(1, "#ddcfb4"); ctx.fillStyle = g; ctx.fillRect(x + t * 2, y + t * 2, w - t * 4, h - t * 4);
}
WALLS.arrival = {
  cap: 0xb7a78a, mat: { roughness: 0.7 },
  draw(ctx, w, h) {
    ctx.fillStyle = "#e3d7bd"; ctx.fillRect(0, 0, w, h); const t = w * 0.012;
    panel(ctx, w * 0.1, h * 0.09, w * 0.8, h * 0.6, t); panel(ctx, w * 0.1, h * 0.76, w * 0.8, h * 0.12, t);
    for (const [y, th, c] of [[0.715, 0.008, "#fbf1dd"], [0.723, 0.008, "#a08c6c"], [0.9, 0.012, "#fbf1dd"], [0.912, 0.012, "#93805f"], [0.955, 0.045, "#7c6a4e"]]) { ctx.fillStyle = c; ctx.fillRect(0, h * y, w, h * th); }
    for (const x of [0, 1]) { ctx.fillStyle = "rgba(120,100,72,0.35)"; ctx.fillRect(x * w - w * 0.045, 0, w * 0.012, h * 0.9); ctx.fillRect(x * w + w * 0.033, 0, w * 0.012, h * 0.9); }
  },
};
/** Above the balcony: plain walls, pale yellow. */
UPPERS.arrival = (ctx, w, h) => { const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#fbecb4"); g.addColorStop(0.5, "#eed995"); g.addColorStop(1, "#d6bf7c"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); };

// ─── Columns ───────────────────────────────────────────────────────────────

const square = (r) => [[-r, r], [-r, -r], [r, -r], [r, r]].reverse();
/** Leaves curling out of a corner or a panel. */
const petal = (p, at, rot, s) => p.sphere(1, { at, rot, scale: s, ...PLASTER, seg: 7 });
/** The flared, leaf-carved capital with a line of lamps at its foot, from `y`, on a shaft `r` from middle to face. */
function capital(p, y, r, h = 0.62, half = false) {
  const plan = half ? [[-r, -0.1], [-r, half], [r, half], [r, -0.1]] : square(r); const ends = { closed: !half };
  p.sweep(plan, [[0, y - 0.16], [0.05, y - 0.13], [0.05, y - 0.06], [0.1, y - 0.03], [0.1, y], [0, y]], { ...ends, ...PLASTER });
  p.sweep(plan, [[0.085, y], [0.03, y + 0.035]], { ...ends, color: 0xfff0d6, mat: "glow", boost: 1.7 });
  const k = r / 0.62; const flare = [[0.02, 0], [0.04, 0.3], [0.1, 0.58], [0.2, 0.82], [0.3, 1]].map(([o, t]) => [o * k, y + 0.03 + t * h]);
  p.sweep(plan, flare, { ...ends, smooth: false, material: ACANTHUS() });
  const top = y + h; const lip = 0.32 * k;
  p.sweep(plan, [[lip - 0.02, top + 0.03], [lip + 0.05, top + 0.06], [lip + 0.05, top + 0.12], [lip + 0.1, top + 0.15], [lip + 0.1, top + 0.22], [lip - 0.1, top + 0.24]], { ...ends, ...PLASTER });
  for (const [sx, sz] of half ? [[-1, 1], [1, 1]] : [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    const z = half || r; const a = Math.atan2(sx, sz);
    p.group({ at: [sx * r, y + 0.03, sz * z], rot: [0, a, 0] }, () => { for (let i = 0; i < 4; i += 1) for (const s of [-1, 1]) petal(p, [s * (0.05 + i * 0.012) * k, h * (0.2 + i * 0.2), (0.05 + i * i * 0.035) * k], [0.5 + i * 0.25, 0, s * -0.3], [0.05 * k, 0.12 * k, 0.035 * k]); });
  }
  return top + 0.24;
}
/** Carved leaves hanging at the head of a panel, on a face toward +Z. */
function spray(p, y, s = 1) {
  p.group({ at: [0, y, 0], scale: s }, () => {
    for (let i = -3; i <= 3; i += 1) petal(p, [Math.sin(i * 0.42) * 0.15, 0.05 + Math.cos(i * 0.42) * 0.12, 0.02], [0.25, 0, -i * 0.42], [0.036, 0.12, 0.03]);
    for (const k of [-1, 1]) for (let i = 0; i < 2; i += 1) petal(p, [k * (0.1 - i * 0.05), -0.08 - i * 0.12, 0.02], [0.2, 0, Math.PI + k * (0.7 - i * 0.2)], [0.034, 0.1, 0.028]);
    petal(p, [0, -0.3, 0.02], [0, 0, 0], [0.028, 0.11, 0.025]); petal(p, [0, 0.02, 0.05], [0, 0, 0], [0.05, 0.07, 0.04]);
  });
}
/** Great square column, 1.24 wide and `h` high: grouped strips at the corners, a sunk panel on each face. A stub of it goes on to the ceiling. */
defineProp("arrivalColumn", (p, { h = 4.3 }) => {
  const R = 0.62; const y1 = h - 0.86; const q = [[0.4, 0.62], [0.42, 0.56], [0.49, 0.56], [0.5, 0.5], [0.56, 0.49], [0.56, 0.42], [0.62, 0.4]];
  const plan = [0, 1, 2, 3].flatMap((i) => q.map(([x, z]) => { const a = i * Math.PI / 2; return [Math.round((x * Math.cos(a) + z * Math.sin(a)) * 1000) / 1000, Math.round((z * Math.cos(a) - x * Math.sin(a)) * 1000) / 1000]; }));
  p.grounding = 0.2;
  p.sweep(plan, [[0, 0.5], [0, y1]], { closed: true, color: 0xd3c4a8, grad: CREAM, mat: "satin" });
  p.sweep(square(R), [[0.16, 0], [0.16, 0.24], [0.13, 0.27], [0.13, 0.36], [0.08, 0.4], [0.08, 0.44], [0.02, 0.52], [-0.12, 0.52]], { closed: true, ...PLASTER });
  p.sweep(square(R), [[0.165, 0], [0.165, 0.07]], { closed: true, color: 0x5b4a36, mat: "gloss" });
  p.radial(4, 0.62, () => {
    const lo = 0.66; const hi = y1 - 0.28; const mid = (lo + hi) / 2;
    p.box(0.6, hi - lo, 0.012, { at: [0, mid, 0.004], color: 0xc9ba9d, grad: 0xefe3cb, mat: "satin", bevel: 0 });
    p.mirror((s) => p.box(0.045, hi - lo, 0.045, { at: [s * 0.3, mid, 0.01], ...PLASTER, bevel: 0.018, seg: 1 })); for (const y of [lo, hi]) p.box(0.645, 0.045, 0.045, { at: [0, y, 0.01], ...PLASTER, bevel: 0.018, seg: 1 });
    spray(p, hi - 0.12, 1.15);
  });
  const top = capital(p, y1, R);
  p.box(1.94, 0.04, 1.94, { at: [0, top - 0.02, 0], color: 0xcbbb9d, mat: "satin", bevel: 0.015 }); p.box(1.2, 0.1, 1.2, { at: [0, top + 0.04, 0], ...PLASTER, bevel: 0.03 });
  p.halo({ at: [0, y1 + 0.2, 0.7], color: 0xffeccc, size: 1.8, alpha: 0.12 });
}, { solid: [1.2, 1.2] });
/** What a column shows a camera under the ceiling: its last stub, and the ceiling's collar. */
defineProp("arrivalColumnStub", (p, { h = 4.3, top = 6.6 }) => {
  p.overhead = true; p.bounce = 0.3; p.shadow = false; p.grounding = 0;
  p.box(1, top - h, 1, { at: [0, (top + h) / 2, 0], ...PLASTER, bevel: 0 }); p.sweep(square(0.5), [[0, top - 0.16], [0.06, top - 0.12], [0.06, top - 0.06], [0.14, top]], { closed: true, ...PLASTER });
});
/** The same, half sunk in the wall behind it. */
defineProp("arrivalPilaster", (p, { h = 3.46 }) => {
  const y1 = h - 0.68; const w = 0.4;
  for (const [hw, d] of [[w, 0.2], [w - 0.1, 0.26]]) p.block(hw * 2, y1, d, { at: [0, 0, d / 2], color: 0xd3c4a8, grad: CREAM, mat: "satin", bevel: 0.012, seg: 1 });
  p.block(0.98, 0.42, 0.36, { at: [0, 0, 0.18], ...PLASTER, bevel: 0.03, seg: 1 }); p.block(1, 0.08, 0.38, { at: [0, 0, 0.19], color: 0x5b4a36, mat: "gloss", bevel: 0 });
  p.group({ at: [0, 0, 0.27] }, () => spray(p, y1 - 0.4, 0.9));
  capital(p, y1, w, 0.42, 0.24);
  p.halo({ at: [0, y1 + 0.1, 0.45], color: 0xf4ecff, size: 1.4, alpha: 0.16 });
});

// ─── Balcony and ceiling ───────────────────────────────────────────────────

/** Balcony round three sides, inside of `w` × `d` with its middle at the prop: carved front, iron rail, `y` at the foot. */
defineProp("arrivalBalcony", (p, { w = 26, d = 25, y = 3.52, top = 6.6 }) => {
  p.grounding = 0; p.shadow = false;
  const plan = [[-w / 2, d / 2], [-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2]];
  p.sweep(plan, [[0, y], [0.42, y], [0.46, y + 0.05], [0.46, y + 0.1], [0.54, y + 0.13]], PLASTER);
  p.sweep(plan, [[0.52, y + 0.13], [0.52, y + 0.5]], { material: VINE() });
  p.sweep(plan, [[0.52, y + 0.5], [0.62, y + 0.55], [0.62, y + 0.61], [0.5, y + 0.63], [0, y + 0.63]], PLASTER);
  const iron = { color: IRON, mat: "satin" }; const foot = y + 0.63; const out = 0.5;
  /** Runs of rail: corner to corner, then bay by bay. */
  for (const [x0, z0, x1, z1] of [[-w / 2 + out, d / 2, -w / 2 + out, -d / 2 + out], [-w / 2 + out, -d / 2 + out, w / 2 - out, -d / 2 + out], [w / 2 - out, -d / 2 + out, w / 2 - out, d / 2]]) {
    const len = Math.hypot(x1 - x0, z1 - z0); const n = Math.round(len / 1.3); const b = len / n; const H = 0.66; const slope = Math.atan2(H - 0.14, b);
    p.group({ at: [(x0 + x1) / 2, foot, (z0 + z1) / 2], rot: [0, Math.atan2(z0 - z1, x1 - x0), 0] }, () => {
      p.box(len, 0.055, 0.07, { at: [0, H, 0], ...iron, bevel: 0 }); p.box(len, 0.035, 0.04, { at: [0, 0.12, 0], ...iron, bevel: 0 });
      for (let i = 0; i <= n; i += 1) p.box(0.05, H, 0.05, { at: [-len / 2 + i * b, H / 2, 0], ...iron, bevel: 0 });
      for (let i = 0; i < n; i += 1) { const x = -len / 2 + (i + 0.5) * b; for (const s of [-1, 1]) p.box(Math.hypot(b, H - 0.14), 0.028, 0.028, { at: [x, (H + 0.12) / 2, 0], rot: [0, 0, s * slope], ...iron, bevel: 0 }); p.sphere(0.055, { at: [x, (H + 0.12) / 2, 0], scale: [1, 1, 0.55], color: 0x3a2c1a, mat: "metal", seg: 8 }); }
    });
  }
  // Cool light from the crown down the plain wall.
  for (const [len, at, ry] of [[w, [0, top - 1.35, -d / 2 + 0.02], 0], [d, [-w / 2 + 0.02, top - 1.35, 0], Math.PI / 2], [d, [w / 2 - 0.02, top - 1.35, 0], -Math.PI / 2]]) p.picture(len, 1.5, { key: "arrival-cove", at, rot: [0, ry, 0], res: 64, add: true, transparent: true, boost: 0.34, draw: (ctx, cw, ch) => { const g = ctx.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, "#f2f4ff"); g.addColorStop(0.35, "#8f8f94"); g.addColorStop(1, "#000"); ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch); } });
  // The crown of the room: a cove of cool light, egg and dart, and a gilded band.
  p.sweep(plan, [[0, top - 0.74], [0.12, top - 0.7], [0.16, top - 0.62]], PLASTER); p.sweep(plan, [[0.13, top - 0.61], [0.03, top - 0.6]], { color: 0xe9f0ff, mat: "glow", boost: 1.9 });
  p.sweep(plan, [[0.02, top - 0.44], [0.2, top - 0.34]], { material: EGGS() }); p.sweep(plan, [[0.2, top - 0.34], [0.24, top - 0.3], [0.24, top - 0.2]], { color: 0xc8923a, mat: "satin" }); p.sweep(plan, [[0.24, top - 0.2], [0.36, top - 0.1], [0.36, top + 0.01], [0, top + 0.01]], PLASTER);
});

let crystalMat = null; let milkMat = null;
/** Strings of crystal drops with a lamp behind them, and the milk glass under them. */
function crystal() {
  if (crystalMat) return crystalMat;
  const map = canvasTexture("arrival-crystal", 256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#fffdfb"); g.addColorStop(0.6, "#dcd6ee"); g.addColorStop(1, "#f2ecff"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const s = w / 16; for (let y = 0; y < 16; y += 1) for (let x = 0; x < 16; x += 1) { const v = ((x * 7 + y * 13) % 5) / 5; ctx.fillStyle = `rgba(${120 + v * 70},${112 + v * 60},${150 + v * 60},0.75)`; ctx.beginPath(); ctx.arc((x + 0.5) * s, (y + 0.5) * s, s * 0.46, 0, TAU); ctx.fill(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc((x + 0.4) * s, (y + 0.4) * s, s * (0.2 + v * 0.12), 0, TAU); ctx.fill(); }
  }, { repeat: true });
  map.repeat.set(1.6, 1); crystalMat = new MeshBasicMaterial({ map }); crystalMat.color.setScalar(1.25); crystalMat.name = "arrival-crystal";
  return crystalMat;
}
function milk() {
  if (milkMat) return milkMat;
  const map = canvasTexture("arrival-milk", 512, 512, (ctx, w) => {
    ctx.fillStyle = "#cfc8de"; ctx.fillRect(0, 0, w, w); const c = w / 2; const g = ctx.createRadialGradient(c, c, 0, c, c, c); g.addColorStop(0, "#fffaf6"); g.addColorStop(1, "#e2daec");
    ctx.strokeStyle = "#3d2f20"; ctx.lineWidth = w * 0.016;
    for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) for (const k of [0.3, 0.62]) { ctx.beginPath(); ctx.moveTo(x * w, c + (y - 0.5) * w * (1 - k)); ctx.lineTo(c + (x - 0.5) * w * (1 - k), y * w); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x * w, y * w); ctx.lineTo(c + (x - 0.5) * w * 0.4, c + (y - 0.5) * w * 0.4); ctx.stroke(); }
    ctx.beginPath(); for (let q = 0; q < 4; q += 1) ctx.lineTo(c + Math.cos(q * 1.5708) * w * 0.4, c + Math.sin(q * 1.5708) * w * 0.4); ctx.closePath(); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = w * 0.022; ctx.stroke(); ctx.lineWidth = w * 0.03; ctx.strokeRect(0, 0, w, w);
  });
  milkMat = new MeshBasicMaterial({ map }); milkMat.color.setScalar(1.15); milkMat.name = "arrival-milk";
  return milkMat;
}
/** A square lantern `r` from middle to side, hanging down from y = 0: bronze box, curved crystal sides, milk glass under it. */
function lantern(p, r) {
  const drop = r * 0.62; const box = r * 0.42; const bronze = { color: BRONZE, mat: "brushed" }; const plan = square(r);
  const curve = [[-0.13 * r, -box - drop], [-0.045 * r, -box - drop * 0.86], [-0.01 * r, -box - drop * 0.45], [0, -box]];
  p.sweep(plan, [[0.02, -box], [0.09 * r, -box], [0.09 * r, 0], [0, 0]], { closed: true, ...bronze }); p.sweep(plan, curve, { closed: true, smooth: false, material: crystal() });
  p.own(new PlaneGeometry(r * 1.74, r * 1.74), milk(), { at: [0, -box - drop, 0], rot: [Math.PI / 2, 0, 0] });
  for (let f = 0; f < 4; f += 1) p.group({ rot: [0, f * Math.PI / 2, 0] }, () => {
    const at = (x) => curve.map(([o, y]) => [x * (r + o) / r, y, r + o + 0.008 * r]);
    for (const x of [-0.6, -0.2, 0.2, 0.6]) p.tube(at(x * r), 0.012 * r, { ...bronze, seg: 4, steps: 6 });
    // Scalloped shoulder over the corner.
    p.group({ at: [r, 0, r], rot: [0, Math.PI / 4, 0] }, () => { p.sphere(1, { at: [0, -box + r * 0.02, -r * 0.12], scale: [r * 0.3, r * 0.46, r * 0.16], color: 0x3a2b1b, mat: "satin", seg: 12 }); for (let k = -2; k <= 2; k += 1) p.sphere(1, { at: [k * r * 0.1, -box, r * (0.02 - Math.abs(k) * 0.03)], scale: [r * 0.04, r * 0.42, r * 0.04], ...bronze, seg: 6 }); });
  });
}
/** The tray ceiling over `w` × `d`, `y` up, with a tray `tw` × `td` in it and lanterns at `lamps` [[x, z], …]. */
defineProp("arrivalCeiling", (p, { w = 26, d = 26, y = 6.6, tw = 17, td = 17, rise = 0.95, lamps = [], r = 1.05 }) => {
  p.overhead = true; p.bounce = 0.42; p.shadow = false; p.grounding = 0; const flat = { color: 0xd9cbb0, mat: "matte" };
  const under = (cw, cd, x, yy, z, opts) => p.box(cw, 0.04, cd, { at: [x, yy + 0.02, z], bevel: 0, ...opts });
  for (const s of [-1, 1]) { under(w, (d - td) / 2, 0, y, s * (d + td) / 4, flat); under((w - tw) / 2, td, s * (w + tw) / 4, y, 0, flat); }
  // Sunk panels between the tray and the walls.
  const frame = (cw, cd, x, z) => p.group({ at: [x, 0, z] }, () => { const plan = [[-cw / 2, cd / 2], [-cw / 2, -cd / 2], [cw / 2, -cd / 2], [cw / 2, cd / 2]]; p.sweep(plan, [[-0.08, y], [-0.06, y - 0.05], [0.03, y - 0.05], [0.12, y - 0.005]], { closed: true, ...PLASTER }); });
  const side = (d - td) / 2 - 1.5; for (const s of [-1, 1]) { for (const k of [-1, 0, 1]) { frame(tw / 3 - 0.7, side, k * tw / 3, s * (d + td) / 4 - s * 0.2); frame(side, td / 3 - 0.7, s * (w + tw) / 4 - s * 0.2, k * td / 3); } }
  const plan = [[-tw / 2, td / 2], [-tw / 2, -td / 2], [tw / 2, -td / 2], [tw / 2, td / 2]]; const sweep = (profile, opts) => p.sweep(plan, profile, { closed: true, ...opts });
  sweep([[-0.34, y - 0.002], [-0.3, y - 0.07], [-0.2, y - 0.07]], PLASTER); sweep([[-0.2, y - 0.07], [-0.04, y - 0.02]], { material: EGGS() }); sweep([[-0.04, y - 0.02], [0, y], [0, y + 0.12], [0.3, y + 0.12], [0.34, y + 0.18]], PLASTER);
  sweep([[0.34, y + 0.18], [0.46, y + 0.34]], { material: EGGS() }); sweep([[0.46, y + 0.34], [0.46, y + 0.42], [0.62, y + 0.42]], PLASTER);
  sweep([[0.62, y + 0.42], [0.62, y + 0.56], [1.3, y + 0.56]], { color: 0xc98f34, mat: "satin" }); sweep([[1.3, y + 0.56], [1.42, y + 0.6]], { material: EGGS() }); sweep([[1.42, y + 0.6], [1.42, y + 0.7], [1.75, y + 0.7], [1.8, y + rise]], PLASTER);
  under(tw - 3.4, td - 3.4, 0, y + rise, 0, { color: 0xe2d6bd, mat: "matte" });
  const top = y + rise;
  for (const [x, z] of lamps) p.group({ at: [x, top, z] }, () => {
    p.sweep(square(r * 1.12), [[0, -0.05], [r * 0.52, -0.05]], { closed: true, material: PIERCED() });
    for (const [q, e] of [[r * 1.1, 1], [r * 1.64, -1]]) p.sweep(square(q), [[-0.05, 0], [-0.05, -0.1], [0.05, -0.1], [0.05, 0]], { closed: true, ...PLASTER, color: e > 0 ? 0xd8c9ab : CREAM });
    lantern(p, r);
    p.halo({ at: [0, -r * 0.8, 0], color: 0xf2eaff, size: r * 4.4, alpha: 0.12 });
  });
});
/** The same lantern stood on a stone post, where a guest can walk up to it. */
defineProp("arrivalLamp", (p) => {
  p.sweep(square(0.26), [[0.1, 0], [0.1, 0.16], [0.04, 0.22], [0, 0.26], [0, 0.86], [0.04, 0.9], [0.09, 0.96], [0.09, 1.02], [-0.26, 1.02]], { closed: true, ...PLASTER });
  p.radial(4, 0.26, () => p.box(0.3, 0.42, 0.02, { at: [0, 0.55, 0.004], color: 0xcabb9e, mat: "satin", bevel: 0.008, seg: 1 }));
  p.group({ at: [0, 1.06, 0], rot: [Math.PI, 0, 0] }, () => lantern(p, 0.27));
  p.light({ at: [0, 1.6, 0.5], color: 0xfff0dc, intensity: 4, distance: 5, halo: 1.8, haloAlpha: 0.22 });
}, { solid: [0.7, 0.7] });

// ─── Doors, screens and palms ──────────────────────────────────────────────

/** Brass and glass, with the next hall's lights beyond. */
function glassLeaf(p, x, w, h) {
  p.box(w - 0.02, h, 0.05, { at: [x, h / 2, 0.05], color: 0x120f10, mat: "gloss", bevel: 0 });
  p.mirror((s) => p.box(0.07, h, 0.09, { at: [x + s * (w / 2 - 0.035), h / 2, 0.07], ...BRASS, bevel: 0.012, seg: 1 })); for (const [y, t] of [[0.09, 0.18], [h - 0.05, 0.1]]) p.box(w, t, 0.08, { at: [x, y, 0.07], ...BRASS, bevel: 0.012, seg: 1 });
}
const beyond = (ctx, w, h) => {
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#3c2a18"); g.addColorStop(0.55, "#a8824a"); g.addColorStop(0.62, "#d8b880"); g.addColorStop(1, "#5a4228"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i += 1) { const x = w * ((i * 0.618) % 1); const y = h * (0.16 + ((i * 0.37) % 1) * 0.22); const r = ctx.createRadialGradient(x, y, 0, x, y, h * 0.12); r.addColorStop(0, "rgba(255,240,206,0.95)"); r.addColorStop(0.2, "rgba(255,214,140,0.5)"); r.addColorStop(1, "rgba(255,190,100,0)"); ctx.fillStyle = r; ctx.fillRect(0, 0, w, h); }
  for (const x of [0.2, 0.52, 0.85]) { ctx.fillStyle = "rgba(240,224,190,0.5)"; ctx.fillRect(w * x, h * 0.2, w * 0.05, h * 0.52); }
  ctx.fillStyle = "rgba(255,250,240,0.16)"; ctx.beginPath(); ctx.moveTo(w * 0.1, 0); ctx.lineTo(w * 0.3, 0); ctx.lineTo(w * 0.12, h); ctx.lineTo(-w * 0.08, h); ctx.fill();
};
const bannerText = (ctx, text, w, h, color = "#f1e6cc") => { ctx.fillStyle = color; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `700 ${h * 0.5}px ${FONT_UI}`; ctx.fillText(text.toUpperCase(), w / 2, h * 0.54, w * 0.92); };
/** A row of `n` brass-framed glass doors under a dark banner. */
defineProp("arrivalDoors", (p, { n = 4, w = 3.8, text = "GUEST SERVICES" }) => {
  const h = 2.15; const lw = (w - 0.2) / n; p.grounding = 0.1;
  p.picture(w - 0.1, h, { key: "arrival-beyond", at: [0, h / 2 + 0.02, 0.085], res: 384, boost: 0.8, draw: beyond });
  for (let i = 0; i < n; i += 1) { const x = -w / 2 + 0.1 + (i + 0.5) * lw; glassLeaf(p, x, lw, h); p.tube([[x + (i % 2 ? -1 : 1) * (lw / 2 - 0.12), 0.8, 0.12], [x + (i % 2 ? -1 : 1) * (lw / 2 - 0.12), 0.84, 0.18], [x + (i % 2 ? -1 : 1) * (lw / 2 - 0.12), 1.3, 0.18], [x + (i % 2 ? -1 : 1) * (lw / 2 - 0.12), 1.34, 0.12]], 0.02, { ...BRASS, seg: 6, steps: 12 }); }
  p.picture(w - 0.04, 0.42, { key: `arrival-banner-${text}`, at: [0, h + 0.3, 0.13], res: 640, boost: 0.8, draw: (ctx, cw, ch) => { ctx.fillStyle = "#0d1a30"; ctx.fillRect(0, 0, cw, ch); ctx.fillStyle = "rgba(90,130,200,0.18)"; for (let i = 0; i < 9; i += 1) { ctx.beginPath(); ctx.moveTo(i * cw / 8, 0); ctx.lineTo((i + 0.5) * cw / 8, 0); ctx.lineTo((i - 0.1) * cw / 8, ch); ctx.lineTo((i - 0.6) * cw / 8, ch); ctx.fill(); } bannerText(ctx, text, cw, ch); } });
  p.box(w + 0.1, 0.52, 0.1, { at: [0, h + 0.3, 0.07], ...BRASS, bevel: 0.02 }); p.mirror((s) => p.block(0.14, h + 0.56, 0.18, { at: [s * (w / 2), 0, 0.09], ...BRASS, bevel: 0.02 }));
  p.light({ at: [0, 1.7, 1], color: 0xffdca0, intensity: 4, distance: 5, halo: 2.6, haloAlpha: 0.1 });
});
/** One way through the wall in the same brass and glass, standing open. */
defineProp("arrivalDoorway", (p, { c = PAL.goldLight }) => {
  p.grounding = 0.1;
  p.picture(1.5, 2.3, { key: "arrival-hall", at: [0, 1.17, 0.03], boost: 0.95, res: 160, draw: (ctx, w, h) => {
    beyond(ctx, w, h); ctx.fillStyle = "#cdb88e"; ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(w * 0.36, h * 0.6); ctx.lineTo(w * 0.64, h * 0.6); ctx.lineTo(w, h); ctx.fill();
    const g = ctx.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h * 0.42, w * 0.6); g.addColorStop(0, "rgba(255,238,200,0.95)"); g.addColorStop(1, "rgba(255,210,140,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  } });
  p.mirror((s) => { p.block(0.2, 2.42, 0.22, { at: [s * 0.86, 0, 0.1], ...BRASS, bevel: 0.03 }); p.group({ at: [s * 0.76, 0, 0.16], rot: [0, s * -1.25, 0] }, () => { p.box(0.62, 2.1, 0.02, { at: [s * -0.33, 1.1, 0], color: 0xcfe0e0, mat: "glass" }); for (const x of [0.03, 0.64]) p.box(0.06, 2.16, 0.06, { at: [s * -x, 1.09, 0], ...BRASS, bevel: 0.012, seg: 1 }); for (const [y, t] of [[0.1, 0.16], [2.14, 0.08]]) p.box(0.64, t, 0.055, { at: [s * -0.33, y, 0], ...BRASS, bevel: 0.012, seg: 1 }); }); });
  p.box(1.96, 0.42, 0.16, { at: [0, 2.6, 0.1], color: 0x0d1a30, mat: "gloss", bevel: 0.02 }); for (const y of [2.38, 2.84]) p.box(2.02, 0.07, 0.24, { at: [0, y, 0.11], ...BRASS, bevel: 0.02 });
  p.box(1.36, 0.045, 0.05, { at: [0, 2.33, 0.12], color: c, mat: "glow", boost: 1.35, bevel: 0 });
  p.light({ at: [0, 1.5, 0.9], color: c, intensity: 2.8, distance: 5, halo: 2.2, haloAlpha: 0.12 });
});

/** Pale blue screen, slightly bowed, pointing the way. `rows` are [[arrow, place], …]; `post` stands it on legs, else it hangs from the balcony. */
defineProp("arrivalScreen", (p, { rows = [], w = 1.9, post = true }) => {
  const h = 0.2 + rows.length * 0.17; const y = post ? 1.78 : 0; const n = 6; const bow = 0.3; const R = w / bow; p.grounding = post ? 0.2 : 0;
  p.picture(w, h, { key: `screen-${JSON.stringify(rows)}`, at: [0, y, R - Math.cos(bow / 2) * R + 0.045], res: 512, boost: 1.05, draw: (ctx, cw, ch) => {
    const g = ctx.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, "#9ccbf0"); g.addColorStop(1, "#6fb0e6"); ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = "#17305c"; ctx.fillRect(0, 0, cw, ch * 0.05); ctx.fillRect(0, ch * 0.95, cw, ch * 0.05); ctx.textBaseline = "middle"; const s = (ch * 0.86) / rows.length;
    rows.forEach(([arrow, place], i) => { const yy = ch * 0.07 + (i + 0.5) * s; ctx.font = `700 ${s * 0.68}px ${FONT_UI}`; ctx.fillStyle = "#17305c"; ctx.textAlign = "left"; ctx.fillText(place, cw * 0.15, yy, cw * 0.8); ctx.save(); ctx.translate(cw * 0.075, yy); ctx.rotate({ w: Math.PI, e: 0, n: -Math.PI / 2, s: Math.PI / 2 }[arrow]); ctx.beginPath(); ctx.moveTo(s * 0.26, 0); ctx.lineTo(-s * 0.18, -s * 0.24); ctx.lineTo(-s * 0.18, s * 0.24); ctx.fill(); ctx.restore(); });
  } });
  p.box(w + 0.08, h + 0.08, 0.07, { at: [0, y, 0.02], color: 0xb9c2cc, mat: "brushed", bevel: 0.02 }); for (const s of [-1, 1]) p.box(0.06, h + 0.12, 0.1, { at: [s * (w / 2 + 0.05), y, 0.03], color: 0x8f98a4, mat: "brushed", bevel: 0.02, seg: 1 });
  if (post) { p.mirror((s) => p.post(0.03, y - h / 2, { at: [s * w * 0.3, 0, 0], color: 0x9aa3ad, mat: "brushed", seg: 10 })); p.box(w * 0.8, 0.05, 0.42, { at: [0, 0.025, 0], color: 0x3a3a40, mat: "brushed", bevel: 0.015 }); } else p.mirror((s) => p.box(0.03, 0.5, 0.03, { at: [s * w * 0.3, h / 2 + 0.25, 0], color: 0x8f98a4, mat: "brushed", bevel: 0 }));
  p.halo({ at: [0, y, 0.3], color: 0x9ccbf0, size: 2, alpha: 0.14 });
}, { solid: [1.6, 0.5] });

/** One arching frond with pairs of narrow leaflets, along +Z from the origin. */
function frond(len, lean, wide, rand) {
  const position = []; const n = 13; const at = (t) => { const b = lean * t * (0.45 + t * 1.15); return [Math.sin(b) * len * t, Math.cos(b) * len * t]; };
  for (let k = 2; k <= n; k += 1) {
    const [z, y] = at(k / n); const [z0, y0] = at((k - 1) / n); const run = Math.hypot(z - z0, y - y0); const dz = (z - z0) / run; const dy = (y - y0) / run; const l = wide * (Math.sin(Math.PI * (0.12 + (k / n) * 0.8)) * 0.9 + 0.12) * (0.85 + rand() * 0.3); const t = wide * 0.075;
    for (const s of [-1, 1]) {
      // Base, two shoulders and the tip, swept forward and hanging a little.
      const point = (o, f, sag) => [s * o, y + dy * f - sag, z + dz * f]; const [a, b, c, d] = [point(0, 0, 0), point(l * 0.45, l * 0.2 - t, l * 0.02), point(l, l * 0.62, l * 0.3), point(l * 0.42, l * 0.24 + t, l * 0.02)];
      for (const q of [a, b, c, a, c, d]) position.push(...q);
    }
  }
  const geometry = new BufferGeometry(); geometry.setAttribute("position", new BufferAttribute(new Float32Array(position), 3)); geometry.computeVertexNormals();
  return geometry;
}
/** Parlour palm in a square stone pot. */
defineProp("arrivalPalm", (p, { h = 1.6 }) => {
  p.sweep(square(0.3), [[-0.06, 0], [0, 0.52], [0.03, 0.54], [0.03, 0.6], [-0.04, 0.6], [-0.05, 0.52], [-0.3, 0.52]], { closed: true, color: 0x7d7a74, mat: "matte" });
  p.grounding = 0;
  for (let i = 0; i < 17; i += 1) {
    const lean = 0.2 + ((i * 7) % 17) * 0.065; const len = h * (0.78 + p.rand() * 0.3);
    p.group({ at: [0, 0.5, 0], rot: [0, i * 2.4, 0] }, () => {
      p.tube([0, 0.35, 0.7, 1].map((t) => { const b = lean * t * (0.45 + t * 1.15); return [0, Math.cos(b) * len * t, Math.sin(b) * len * t]; }), 0.011, { color: 0x5a6a34, seg: 3, steps: 6 });
      p.add(frond(len, lean, 0.34, p.rand), { color: [0x1e4a26, 0x2a5f2c, 0x356f34][i % 3], mat: "leaf" });
    });
  }
}, { solid: [0.8, 0.8] });
