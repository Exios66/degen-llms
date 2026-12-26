/** The dice end of a craps table on a 2D canvas, for browsers without WebGL. */
import { ARENA, FACES, PIPS, faceAxes, turn } from "./dice-motion.js";

const FELT = { green: ["#1a7a68", "#083c37"], wine: ["#92293f", "#3f0d1c"], navy: ["#305487", "#101f3c"], black: ["#413849", "#15111b"] };
const LIGHT = [-0.32, 0.86, 0.4];

const minus = (a, b) => a.map((v, i) => v - b[i]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Projects table space to pixels the way the 3D camera would. */
function camera(width, height) {
  const { eye, look, fov } = ARENA.camera;
  const forward = norm(minus(look, eye));
  const right = norm(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);
  // A narrow window steps back until the landing area still fits across it.
  const back = Math.max(1, 1.75 / (width / height));
  const from = look.map((v, i) => v - forward[i] * Math.hypot(...minus(eye, look)) * back);
  const zoom = height / 2 / Math.tan((fov * Math.PI) / 360);
  const project = (p) => {
    const d = minus(p, from);
    const depth = dot(d, forward);
    return [width / 2 + (dot(d, right) / depth) * zoom, height / 2 - (dot(d, up) / depth) * zoom, depth];
  };
  return { project, from };
}

function path(g, points) {
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
}

function drawTable(g, { project }, width, height, felt) {
  const [light, dark] = FELT[felt] ?? FELT.green;
  const [, wallFoot] = project([0, 0, ARENA.wall]);
  const [, wallTop] = project([0, 1.7, ARENA.wall]);
  const cloth = g.createRadialGradient(width / 2, height * 0.62, 0, width / 2, height * 0.62, width * 0.62);
  cloth.addColorStop(0, light);
  cloth.addColorStop(1, dark);
  g.fillStyle = cloth;
  g.fillRect(0, 0, width, height);

  g.fillStyle = dark;
  g.fillRect(0, wallTop, width, wallFoot - wallTop);
  const size = (project([1, 0, ARENA.wall])[0] - project([0, 0, ARENA.wall])[0]) * 0.56;
  for (let row = 0; wallTop + row * size < wallFoot; row += 1) {
    for (let x = width / 2 - Math.ceil(width / 2 / size) * size - size; x < width + size; x += size) {
      const cx = x + (row % 2) * (size / 2);
      const cy = wallTop + (row + 0.5) * size;
      const h = size * 0.5;
      const corners = [[cx, cy - h], [cx + h, cy], [cx, cy + h], [cx - h, cy]];
      ["rgba(255,255,255,0.2)", "rgba(0,0,0,0.12)", "rgba(0,0,0,0.34)", "rgba(255,255,255,0.05)"].forEach((shade, i) => {
        path(g, [corners[i], corners[(i + 1) % 4], [cx, cy]]);
        g.fillStyle = shade;
        g.fill();
      });
    }
  }
  const rail = g.createLinearGradient(0, 0, 0, Math.max(1, wallTop));
  rail.addColorStop(0, "#2b1207");
  rail.addColorStop(0.7, "#7a4222");
  rail.addColorStop(1, "#4a2410");
  g.fillStyle = rail;
  g.fillRect(0, 0, width, wallTop);
  g.fillStyle = "#d9a648";
  g.fillRect(0, wallTop - 2, width, 2.5);
  const foot = g.createLinearGradient(0, wallFoot, 0, wallFoot + height * 0.12);
  foot.addColorStop(0, "rgba(0,0,0,0.45)");
  foot.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = foot;
  g.fillRect(0, wallFoot, width, height * 0.12);
}

function drawShadow(g, { project }, { p, q }) {
  const lift = Math.max(0, p[1] - 0.5);
  const drop = lift * 0.35;
  const points = Array.from({ length: 20 }, (_, i) => {
    const a = (i / 20) * Math.PI * 2;
    const r = 0.72 + lift * 0.1;
    return project([p[0] + 0.14 + drop + Math.cos(a) * r, 0, p[2] - 0.06 - drop + Math.sin(a) * r * 0.86]);
  });
  g.save();
  g.filter = `blur(${2 + lift * 2}px)`;
  path(g, points);
  g.fillStyle = `rgba(0,0,0,${Math.max(0.12, 0.5 - lift * 0.09)})`;
  g.fill();
  g.restore();
}

function drawDie(g, { project, from }, { p, q }) {
  const place = (local) => { const v = turn(q, local); return [v[0] + p[0], v[1] + p[1], v[2] + p[2]]; };
  for (const [value, normal] of Object.entries(FACES)) {
    const facing = turn(q, normal);
    const middle = place(normal.map((c) => c * 0.5));
    if (dot(facing, minus(from, middle)) <= 0) continue;
    const [u, v] = faceAxes(normal);
    const on = (a, b) => project(place(normal.map((c, i) => c * 0.5 + u[i] * a + v[i] * b)));
    const glow = Math.max(0, dot(facing, LIGHT));
    const shade = (r, gr, b) => `rgb(${[r, gr, b].map((c) => Math.round(c * (0.42 + glow * 0.72))).join()})`;
    path(g, [on(-0.47, -0.47), on(0.47, -0.47), on(0.47, 0.47), on(-0.47, 0.47)]);
    g.fillStyle = g.strokeStyle = shade(206, 26, 48);
    g.lineJoin = "round";
    g.lineWidth = Math.abs(on(0.06, 0)[0] - on(0, 0)[0]) + Math.abs(on(0.06, 0)[1] - on(0, 0)[1]);
    g.fill();
    g.stroke();
    g.fillStyle = `rgba(255,250,240,${0.72 + glow * 0.28})`;
    for (const [a, b] of PIPS[value]) {
      path(g, Array.from({ length: 14 }, (_, i) => {
        const angle = (i / 14) * Math.PI * 2;
        return on(a * 0.27 + Math.cos(angle) * 0.1, b * 0.27 + Math.sin(angle) * 0.1);
      }));
      g.fill();
    }
  }
}

export function createFlatDice(host, { felt = "green" } = {}) {
  const canvas = document.createElement("canvas");
  host.appendChild(canvas);
  const g = canvas.getContext("2d");
  let table = null;
  return {
    draw({ dice }) {
      const ratio = Math.min(2, devicePixelRatio || 1);
      const width = Math.round(host.clientWidth * ratio);
      const height = Math.round(host.clientHeight * ratio);
      if (width < 8 || height < 8) return;
      const view = camera(width, height);
      if (canvas.width !== width || canvas.height !== height || !table) {
        canvas.width = width;
        canvas.height = height;
        table = document.createElement("canvas");
        table.width = width;
        table.height = height;
        drawTable(table.getContext("2d"), view, width, height, felt);
      }
      g.drawImage(table, 0, 0);
      for (const die of dice) drawShadow(g, view, die);
      const depth = ({ p }) => view.project(p)[2];
      for (const die of [...dice].sort((a, b) => depth(b) - depth(a))) drawDie(g, view, die);
    },
    dispose() { canvas.remove(); },
  };
}
