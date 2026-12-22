/** The roulette wheel seen from above on a 2D canvas, for browsers without WebGL. */
import { WHEEL_ORDER, wheelColor } from "../roulette.js";
import { BOWL, POCKET } from "./wheel-motion.js";

export const POCKET_COLORS = { red: "#b3192f", black: "#17121c", green: "#15804a" };
const TURN = Math.PI * 2;

function layer(size, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const g = canvas.getContext("2d");
  g.translate(size / 2, size / 2);
  draw(g, size * 0.485);
  return canvas;
}

function ring(g, outer, inner, fill) {
  g.beginPath();
  g.arc(0, 0, outer, 0, TURN);
  if (inner) g.arc(0, 0, inner, 0, TURN, true);
  g.fillStyle = fill;
  g.fill();
}

function radial(g, from, to, stops) {
  const fill = g.createRadialGradient(0, 0, from, 0, 0, to);
  stops.forEach(([at, color]) => fill.addColorStop(at, color));
  return fill;
}

/** A sweep of light and dark, as polished metal or lacquer shows it. */
function sheen(g, colors) {
  const fill = g.createConicGradient(-0.6, 0, 0);
  colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
  return fill;
}

const BRASS = ["#8a5a1c", "#ffe3a0", "#c98f35", "#7a4b14", "#f3c766", "#a06e23", "#fff0c4", "#8a5a1c"];

function drawBowl(g, R) {
  ring(g, R, 0, radial(g, R * 0.6, R, [[0, "#3a1a0c"], [0.45, "#6d3517"], [0.75, "#8e4c22"], [0.86, "#4a220f"], [1, "#2b1207"]]));
  g.save();
  g.globalAlpha = 0.16;
  for (let i = 0; i < 46; i += 1) {
    g.beginPath();
    g.arc(0, 0, R * (0.67 + 0.33 * (i / 46)), i * 1.7, i * 1.7 + 2.2 + (i % 5) * 0.6);
    g.strokeStyle = i % 2 ? "#2a1006" : "#d08a4a";
    g.lineWidth = R * 0.006;
    g.stroke();
  }
  g.restore();
  g.globalCompositeOperation = "soft-light";
  ring(g, R, R * BOWL.rotor, sheen(g, ["#000", "#fff", "#444", "#000", "#999", "#222", "#fff", "#000"]));
  g.globalCompositeOperation = "source-over";
  ring(g, R * 0.985, R * 0.965, sheen(g, BRASS));
  ring(g, R * 0.905, R * 0.83, radial(g, R * 0.83, R * 0.905, [[0, "rgba(255,190,120,0.28)"], [0.5, "rgba(20,6,2,0.55)"], [1, "rgba(0,0,0,0.75)"]]));
  for (let i = 0; i < 8; i += 1) {
    g.save();
    g.rotate((i / 8) * TURN + 0.2);
    g.translate(0, -R * BOWL.stops);
    if (i % 2) g.rotate(Math.PI / 2);
    g.beginPath();
    g.moveTo(0, -R * 0.045); g.lineTo(R * 0.016, 0); g.lineTo(0, R * 0.045); g.lineTo(-R * 0.016, 0);
    g.fillStyle = "#e9bd62";
    g.shadowColor = "rgba(0,0,0,0.7)"; g.shadowBlur = R * 0.02; g.shadowOffsetY = R * 0.01;
    g.fill();
    g.restore();
  }
}

/** Number ring and pockets, drawn to `outer` for the rotor's edge. Also the 3D wheel's texture. */
export function drawPockets(g, outer) {
  const at = (r) => (r / BOWL.rotor) * outer;
  WHEEL_ORDER.forEach((n, i) => {
    const from = (i - 0.5) * POCKET - Math.PI / 2;
    const color = POCKET_COLORS[wheelColor(n)];
    g.beginPath();
    g.arc(0, 0, outer, from, from + POCKET);
    g.arc(0, 0, at(BOWL.cone), from + POCKET, from, true);
    g.fillStyle = color;
    g.fill();
    g.save();
    g.rotate(i * POCKET);
    g.fillStyle = "#fff8ea";
    g.font = `700 ${outer * 0.088}px "Figtree Variable", Figtree, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(String(n), 0, -at((BOWL.rotor + BOWL.numbers) / 2));
    g.restore();
  });
  ring(g, at(BOWL.numbers), at(BOWL.cone), radial(g, at(BOWL.cone), at(BOWL.numbers), [[0, "rgba(0,0,0,0.6)"], [0.35, "rgba(0,0,0,0.12)"], [1, "rgba(0,0,0,0.42)"]]));
}

function drawRotor(g, R) {
  ring(g, R * (BOWL.rotor + 0.012), 0, sheen(g, BRASS));
  drawPockets(g, R * BOWL.rotor);
  g.strokeStyle = "#e6b75c";
  g.lineWidth = R * 0.007;
  for (const r of [BOWL.numbers, BOWL.cone]) { g.beginPath(); g.arc(0, 0, R * r, 0, TURN); g.stroke(); }
  for (let i = 0; i < 37; i += 1) {
    g.save();
    g.rotate((i + 0.5) * POCKET);
    g.beginPath(); g.moveTo(0, -R * BOWL.numbers); g.lineTo(0, -R * BOWL.cone); g.stroke();
    g.restore();
  }
  ring(g, R * (BOWL.cone - 0.004), 0, radial(g, 0, R * BOWL.cone, [[0, "#a3602f"], [0.5, "#6d3517"], [1, "#35160a"]]));
  for (let i = 0; i < 4; i += 1) {
    g.save();
    g.rotate((i / 4) * TURN);
    g.fillStyle = "#d9a648";
    g.fillRect(-R * 0.014, -R * 0.24, R * 0.028, R * 0.24);
    g.beginPath(); g.arc(0, -R * 0.24, R * 0.032, 0, TURN); g.fillStyle = "#ffdf97"; g.fill();
    g.restore();
  }
  ring(g, R * 0.105, 0, sheen(g, BRASS));
  ring(g, R * 0.062, 0, radial(g, 0, R * 0.062, [[0, "#fff4d2"], [0.5, "#e2ac4a"], [1, "#83561c"]]));
}

export function createFlatWheel(host) {
  const canvas = document.createElement("canvas");
  host.appendChild(canvas);
  const g = canvas.getContext("2d");
  let bowl = null;
  let rotor = null;

  return {
    draw({ rotor: turn, ball }) {
      const size = Math.round(Math.min(host.clientWidth, host.clientHeight) * Math.min(2, devicePixelRatio || 1));
      if (size < 8) return;
      if (canvas.width !== size) {
        canvas.width = canvas.height = size;
        bowl = layer(size, drawBowl);
        rotor = layer(size, drawRotor);
      }
      const R = size * 0.485;
      g.clearRect(0, 0, size, size);
      g.drawImage(bowl, 0, 0);
      g.save();
      g.translate(size / 2, size / 2);
      g.rotate(turn);
      g.drawImage(rotor, -size / 2, -size / 2);
      g.restore();
      if (!ball) return;
      const r = R * BOWL.ball * (1 + Math.max(0, ball.y) * 1.8);
      const x = size / 2 + Math.sin(ball.angle) * ball.r * R;
      const y = size / 2 - Math.cos(ball.angle) * ball.r * R;
      const lift = R * (0.012 + Math.max(0, ball.y + 0.085) * 0.4);
      g.beginPath(); g.arc(x + lift * 0.5, y + lift, r * 1.05, 0, TURN); g.fillStyle = "rgba(0,0,0,0.45)"; g.fill();
      const shine = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
      shine.addColorStop(0, "#ffffff"); shine.addColorStop(0.6, "#efe7d8"); shine.addColorStop(1, "#a89a88");
      g.beginPath(); g.arc(x, y, r, 0, TURN); g.fillStyle = shine; g.fill();
    },
    dispose() { canvas.remove(); },
  };
}
