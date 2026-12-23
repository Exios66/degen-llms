/** The Strip at night from a balcony at its south end, and the rail you are leaning on. */
import { seeded } from "../gfx/hash.js";
import { circle, fade, glow, group, line, oval, path, rect, svg, times } from "./draw.js";

const W = 1200;
const H = 700;
const GROUND = 520;
/** Extra sky above the picture's own zero. */
const SKY = 140;
const random = seeded(702);
const pick = (list) => list[Math.floor(random() * list.length)];

/** A tower with a scatter of lit rooms and a lit crown. */
function hotel(x, w, top, { tone = "#1c1236", crown = "#ffd98a", warm = ["#ffd98a", "#ffe9b8", "#ffb86a", "#8ee9df"] } = {}) {
  const cols = Math.floor((w - 8) / 11);
  const rows = Math.floor((GROUND - top - 16) / 13);
  let rooms = "";
  for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) if (random() < 0.5) rooms += `<path d="M${x + 6 + c * 11} ${top + 12 + r * 13}h6v7h-6Z" fill="${pick(warm)}" opacity="${(0.45 + random() * 0.5).toFixed(2)}"/>`;
  return rect(x, top, w, GROUND - top, tone) + rooms + rect(x - 2, top - 5, w + 4, 6, crown) + rect(x - 14, top - 16, w + 28, 26, crown, 13, 'opacity=".16"');
}

/** Drawn once: it never changes while you stand there. */
const CITY = [
  circle(960, 118, 150, "url(#bl-moon)") + circle(960, 118, 30, "#f4f0ff") + circle(950, 110, 6, "#d8d0ee") + circle(970, 126, 4, "#d8d0ee"),
  times(150, () => circle((random() * W).toFixed(0), (random() * 460 - SKY).toFixed(0), random() < 0.8 ? 1.1 : 2, "#fff", `opacity="${(0.3 + random() * 0.6).toFixed(2)}"`)),
  oval(620, GROUND, 760, 220, "url(#bl-haze)"),
  path("M0 420 90 372 190 402 300 350 430 398 560 364 700 402 820 356 960 396 1080 362 1200 392V540H0Z", "#1a1038"),
  times(26, (i) => rect(i * 48 - 8, 438 + ((i * 37) % 46), 40, 100, i % 2 ? "#1c1240" : "#22164a") + times(4, (k) => rect(i * 48 + (k % 2) * 16, 450 + ((i * 37) % 46) + (k > 1 ? 14 : 0), 5, 5, pick(["#ffd98a", "#f7a0c0", "#8ee9df"]), 0, 'opacity=".7"'))),
  hotel(24, 86, 292, { crown: "#ff9a4a" }),
  path("M238 -140 224 330H252Z", "url(#bl-beam)") + path("M238 -140 180 330H296Z", "url(#bl-beam)", 'opacity=".35"'),
  path(`M118 ${GROUND} 238 322 358 ${GROUND}Z`, "#15102c") + path(`M238 322 358 ${GROUND}H262Z`, "#20183e") + times(9, (r) => times(r + 1, (i) => rect(236 + (i - r / 2) * 22, 346 + r * 19, 5, 4, "#ffd98a", 0, `opacity="${(0.25 + random() * 0.6).toFixed(2)}"`))) + line(`M118 ${GROUND} 238 322 358 ${GROUND}`, "#ffe9b8", 2.4, 'opacity=".75"') + circle(238, 322, 46, "url(#bl-lamp)"),
  hotel(372, 64, 330, { crown: "#f7669a" }),
  hotel(440, 46, 372, { crown: "#8ee9df" }),
  group(path(`M494 ${GROUND}Q520 420 526 236L530 206H534L538 236Q544 420 570 ${GROUND}H554Q546 470 532 470T510 ${GROUND}Z`, "#e2a03a") + times(9, (i) => { const y = 260 + i * 24; const half = 5 + i * 1.7; return line(`M${532 - half} ${y}L${532 + half} ${y + 22}M${532 + half} ${y}L${532 - half} ${y + 22}`, "#fff0c0", 1.6); }) + rect(514, 352, 36, 7, "#ffe9b8", 2) + rect(506, 428, 52, 8, "#ffe9b8", 2) + circle(532, 204, 34, "url(#bl-lamp)") + circle(532, 204, 3.4, "#fff")),
  hotel(584, 92, 322, { tone: "#241643" }),
  hotel(688, 40, 400, { crown: "#ff9a4a" }),
  circle(780, 414, 150, "url(#bl-ball)") + circle(780, 414, 84, "#ffb02e") + path(`M696 ${GROUND}V500Q780 474 864 500V${GROUND}Z`, "#1c1236"),
  group(oval(780, 402, 64, 38, "#fff6e0") + circle(780, 402, 30, "#2f9ac0") + circle(780, 402, 15, "#0c0a1c") + circle(771, 392, 7, "#fff"), 'class="bl-eye"'),
  rect(866, 440, 24, 80, "#1c1236"),
  circle(948, 366, 118, "none", 'stroke="#f7669a" stroke-width="7"') + circle(948, 366, 118, "none", 'stroke="#ffd0e4" stroke-width="1.500"') + circle(948, 366, 150, "url(#bl-pink)"),
  path(`M930 ${GROUND} 948 366 966 ${GROUND}Z`, "#3a2456") + `<g class="bl-wheel">${times(14, (i) => { const a = (i / 14) * Math.PI * 2; const x = 948 + Math.cos(a) * 118; const y = 366 + Math.sin(a) * 118; return line(`M948 366L${x.toFixed(1)} ${y.toFixed(1)}`, "#b06a9a", 1.4) + circle(x.toFixed(1), y.toFixed(1), 8, i % 2 ? "#ffd98a" : "#8ee9df"); })}${circle(948, 366, 9, "#ffd0e4")}</g>`,
  hotel(1086, 84, 300, { crown: "#8ee9df" }),
  rect(0, GROUND, W, H - GROUND, "#0c0818"),
  path(`M560 ${GROUND}H680L860 ${H}H300Z`, "#171026") + path("M0 540H470L420 640H0Z", "#0e1c2c") + path("M1200 540H760L820 640H1200Z", "#1a1130"),
  times(20, (i) => { const x = i % 2 ? 770 + ((i * 61) % 400) : ((i * 53) % 440); return circle(x, 548 + ((i * 29) % 70), 2.6, pick(["#ffd98a", "#f7a0c0", "#8ee9df"])) + circle(x, 548 + ((i * 29) % 70), 12, "url(#bl-lamp)", 'opacity=".5"'); }),
  oval(602, 545, 118, 17, "#123a5c") + oval(602, 545, 118, 17, "none", 'stroke="#8ee9df" stroke-width="2" opacity=".6"'),
].join("");

const DEFS = fade("bl-sky", "#070618", "#1b1450", "#5a2a6e", "#c8506a") + glow("bl-moon", "#c8c4ff", 0.45) + glow("bl-haze", "#ff9a6a", 0.42) + glow("bl-lamp", "#ffd98a", 0.75) + glow("bl-pink", "#ff5fa0", 0.28) + glow("bl-ball", "#ffb02e", 0.55)
  + '<linearGradient id="bl-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8f6ff" stop-opacity=".05"/><stop offset="1" stop-color="#e8f6ff" stop-opacity=".85"/></linearGradient>'
  + `<clipPath id="bl-road"><path d="M560 ${GROUND}H680L860 ${H}H300Z"/></clipPath>`;

const jets = () => times(15, (i) => { const reach = 34 + Math.sin(i * 0.45) * 26; return `<path class="bl-jet" style="animation-delay:${(i * -0.23).toFixed(2)}s" d="M${506 + i * 13.7} 546q-3 -${reach.toFixed(0)} 0 -${(reach * 1.6).toFixed(0)}q3 ${(reach * 0.6).toFixed(0)} 0 ${(reach * 1.6).toFixed(0)}" fill="#dff6ff" opacity=".85"/>`; });
/** Head and tail lights, coming and going in perspective. */
const traffic = () => group(times(18, (i) => {
  const away = i % 2;
  const lane = away ? 1 : -1;
  const spread = 0.35 + (i % 3) * 0.24;
  const far = [620 + lane * spread * 52, GROUND];
  const near = [580 + lane * spread * 270, H + 20];
  const [from, to] = away ? [near, far] : [far, near];
  const seconds = 5 + (i % 5);
  return `<circle class="bl-car" r="${away ? 5 : 6}" fill="${away ? "#ff4a4a" : "#fff3c8"}" style="--x0:${from[0].toFixed(0)}px;--y0:${from[1]}px;--x1:${to[0].toFixed(0)}px;--y1:${to[1]}px;--s0:${away ? 1.5 : 0.35};--s1:${away ? 0.35 : 1.5};animation-duration:${seconds}s;animation-delay:${(-i * 0.61).toFixed(2)}s"/>`;
}), 'clip-path="url(#bl-road)"');
const plane = () => `<g class="bl-plane"><g transform="translate(350 16) rotate(-9)">${path("M-34 0Q-30 -7 -14 -7H24Q34 -6 38 0Q34 5 24 5H-22Q-32 5 -34 0Z", "#c8c4e8")}${path("M-4 0L-18 20H-8L14 2Z", "#a8a4cc")}${path("M-28 -4L-38 -18H-30L-18 -6Z", "#a8a4cc")}${times(5, (i) => rect(-10 + i * 8, -4, 4, 3, "#ffe9b8"))}${circle(-18, 20, 3, "#ff4a4a")}${circle(38, 0, 26, "url(#bl-lamp)")}</g></g>`;

/** The picture beyond the glass. */
export const stripAtNight = () => svg(W, H + SKY, DEFS, rect(0, 0, W, H + SKY, "url(#bl-sky)") + group(CITY + jets() + traffic() + plane(), `transform="translate(0 ${SKY})"`), "balcony-view");

/**
 * The rail, and the little table with your smoke in the ashtray.
 * @param {number} left how much of it is left, 0 to 1
 */
export function balconyRail(left) {
  const length = 26 + left * 92;
  return svg(W, 240, fade("br-rail", "#d8a04a", "#6a4218") + fade("br-top", "#5a3a4a", "#241420") + glow("br-ember", "#ff8a3a", 0.95),
    rect(0, 44, W, 200, "#bfe6ff", 0, 'opacity=".07"') + times(5, (i) => path(`M${60 + i * 270} 240 L${130 + i * 270} 44h40L${100 + i * 270} 240Z`, "#fff", 'opacity=".05"')) + times(4, (i) => rect(146 + i * 300, 44, 10, 200, "#6a4218"))
    + rect(0, 24, W, 24, "url(#br-rail)", 6) + rect(0, 27, W, 4, "#ffe9b8", 2, 'opacity=".7"')
    + path("M760 180Q760 150 960 150T1160 180V240H760Z", "url(#br-top)") + oval(960, 176, 200, 28, "#6e4a58") + oval(960, 173, 190, 24, "#4a2c3c")
    + oval(930, 176, 78, 17, "#10202a") + path("M852 164Q852 190 930 194T1008 164Z", "#4a8a96") + oval(930, 164, 78, 17, "#8ed0d8") + oval(930, 164, 62, 12, "#24404a") + oval(930, 167, 40, 6, "#b8b0b4", 'opacity=".7"')
    + `<g transform="translate(962 152) rotate(-7)">${rect(-length, -6, length + 26, 12, "#fff6e6", 5)}${line(`M${-length + 8} -2H14`, "#d8c8b0", 1.4)}${rect(12, -6, 18, 12, "#e2ac4a", 4)}${rect(-length - 5, -5.5, 10, 11, "#8a8288", 4)}<g class="rail-ember">${circle(-length - 4, 0, 24, "url(#br-ember)")}${circle(-length - 4, 0, 5, left > 0 ? "#ff6a1f" : "#6a5a58")}</g></g>`
    + `<g transform="translate(1080 128)">${path("M-20 -34H20L15 34H-15Z", "#fff", 'opacity=".25"')}${path("M-18 -8H18L15 30H-15Z", "#c8702a", 'opacity=".9"')}${rect(-13, -4, 15, 15, "#ffe9c8", 3, 'opacity=".55" transform="rotate(12)"')}${path("M-20 -34H20L15 34H-15Z", "none", 'stroke="#fff" stroke-width="2" opacity=".7"')}</g>`
    + (left > 0 ? times(3, (i) => `<path class="rail-smoke" style="animation-delay:${i * -1.6}s" d="M${956 - length} 146q-16 -26 2 -48t-4 -56" fill="none" stroke="#e8e4f4" stroke-width="7" stroke-linecap="round"/>`) : ""), "balcony-rail");
}
