/** The Strip from a balcony at its south end, at each of the four hours, and the rail you are leaning on. */
import { seeded } from "../gfx/hash.js";
import { circle, fade, glow, group, line, oval, path, rect, svg, times } from "./draw.js";

const W = 1200;
const H = 700;
const GROUND = 520;
/** Extra sky above the picture's own zero. */
const SKY = 140;

/**
 * What the resort's four hours do to the view: dawn, midday, neon dusk and late night, in the
 * order of WORLD_PHASES and in the colours the 3D rooms use (HOURS in rpg/js/world3d/themes.js).
 * `day` is how much of a wall's own colour shows, `cast` the light on it, `lit` the share of rooms
 * with a lamp on, `lamps` how strongly signs and street lamps glow, `beam` the pyramid's light.
 */
const HOURS = [
  {
    sky: ["#5c7fd0", "#a894d2", "#f3a7ae", "#ffd6a4", "#ffe3b4"], stars: 0, moon: false, sun: { x: 1052, y: 318, r: 30, halo: 330, color: "#ffd9a0", core: "#fff4d8" }, clouds: { color: "#ffd2cc", under: "#d99ab8", k: 0.8 },
    day: 0.9, cast: ["#e8939c", 0.34], lit: 0.24, glass: "#8a7ea8", lamps: 0.45, beam: 0, haze: ["#ffc4a0", 0.6], mist: ["#ffc9b4", 0.5], sunny: "right", car: 1,
  },
  {
    sky: ["#1f6fd6", "#4b97e2", "#86c2f0", "#bfe0f6", "#e2f2fb"], stars: 0, moon: false, sun: null, clouds: { color: "#ffffff", under: "#cfe0ee", k: 0.92 },
    day: 1, cast: ["#cfe4f2", 0.06], lit: 0, glass: "#56789a", lamps: 0, beam: 0, haze: ["#ffffff", 0.35], mist: ["#d8ebf6", 0.5], sunny: "left", car: 0,
  },
  {
    sky: ["#2a2f7c", "#7a3f98", "#dc5f96", "#ff9470", "#ffb878"], stars: 0.35, moon: false, sun: { x: 322, y: 352, r: 34, halo: 380, color: "#ffb060", core: "#ffeebc" }, clouds: { color: "#ff9fa0", under: "#a0508e", k: 0.7 },
    day: 0.5, cast: ["#d04a80", 0.3], lit: 0.8, glass: "#54305e", lamps: 0.85, beam: 0.8, haze: ["#ff8a6a", 0.6], mist: ["#ff8f86", 0.28], sunny: "left", car: 1,
  },
  {
    sky: ["#070618", "#1b1450", "#5a2a6e", "#c8506a"], stars: 1, moon: true, sun: null, clouds: null,
    day: 0, cast: ["#000000", 0], lit: 1, glass: null, lamps: 1, beam: 1, haze: ["#ff9a6a", 0.42], mist: null, sunny: null, car: 1,
  },
];

const channels = (hex) => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
const mix = (a, b, k) => { const to = channels(b); return `#${channels(a).map((from, i) => Math.round(from + (to[i] - from) * k).toString(16).padStart(2, "0")).join("")}`; };
const CLOUDS = [[210, -46, 1.25], [640, 40, 0.9], [905, -78, 1.4], [1100, 96, 0.8], [70, 110, 0.7], [470, 142, 0.55]];

/** Everything that stands still, at one hour. The seed is the same each time, so it is always the same city. */
function city(hour) {
  const random = seeded(702);
  const pick = (list) => list[Math.floor(random() * list.length)];
  const { day, lit, lamps, cast, sunny } = hour;
  /** A wall: its night colour, or its own by day under the hour's light. */
  const wall = (night, own) => mix(mix(night, own, day), cast[0], day ? cast[1] : 0);
  /** A sign or lamp: nothing by day, and as bright as the hour lets it be. */
  const shine = (picture) => (lamps ? group(picture, lamps < 1 ? `opacity="${lamps}"` : "") : "");
  /** The side of a tower that faces the sun. */
  const sunlit = (x, y, w, h) => (sunny ? rect(sunny === "left" ? x : x + w * 0.62, y, w * 0.38, h, hour.sun?.core ?? "#ffffff", 0, 'opacity=".22"') : "");

  /** A tower with a scatter of lit rooms and a lit crown. */
  function hotel(x, w, top, { tone = "#1c1236", own = "#e8dcc8", crown = "#ffd98a", warm = ["#ffd98a", "#ffe9b8", "#ffb86a", "#8ee9df"] } = {}) {
    const cols = Math.floor((w - 8) / 11);
    const rows = Math.floor((GROUND - top - 16) / 13);
    let rooms = "";
    let glass = "";
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const pane = `M${x + 6 + c * 11} ${top + 12 + r * 13}h6v7h-6Z`;
        glass += pane;
        if (random() >= 0.5) continue;
        const color = pick(warm);
        const bright = random();
        if (bright < lit) rooms += `<path d="${pane}" fill="${color}" opacity="${(0.45 + bright * 0.5).toFixed(2)}"/>`;
      }
    }
    return rect(x, top, w, GROUND - top, wall(tone, own)) + sunlit(x, top, w, GROUND - top) + (hour.glass ? path(glass, hour.glass, 'opacity=".6"') : "") + rooms
      + rect(x - 2, top - 5, w + 4, 6, lamps ? crown : mix(own, "#6a5a50", 0.4)) + shine(rect(x - 14, top - 16, w + 28, 26, crown, 13, 'opacity=".16"'));
  }

  const cloud = ([x, y, size]) => group([[0, 16, 92, 13], [-34, 6, 38, 17], [8, -3, 46, 23], [52, 8, 32, 14]].map(([dx, dy, rx, ry]) => oval(dx, dy + 7, rx, ry, hour.clouds.under)).join("")
    + [[0, 14, 88, 11], [-34, 3, 36, 16], [8, -8, 44, 22], [52, 5, 30, 13]].map(([dx, dy, rx, ry]) => oval(dx, dy, rx, ry, hour.clouds.color)).join(""), `opacity="${hour.clouds.k}" transform="translate(${x} ${y}) scale(${(size * 1.25).toFixed(2)} ${(size * 0.72).toFixed(2)})"`);
  const beam = (picture) => (hour.beam ? group(picture, hour.beam < 1 ? `opacity="${hour.beam}"` : "") : "");
  const star = () => circle((random() * W).toFixed(0), (random() * 460 - SKY).toFixed(0), random() < 0.8 ? 1.1 : 2, "#fff", `opacity="${((0.3 + random() * 0.6) * hour.stars).toFixed(2)}"`);

  const heavens = [
    hour.moon ? circle(960, 118, 150, "url(#bl-moon)") + circle(960, 118, 30, "#f4f0ff") + circle(950, 110, 6, "#d8d0ee") + circle(970, 126, 4, "#d8d0ee") : "",
    hour.stars ? times(150, star) : "",
    hour.sun ? circle(hour.sun.x, hour.sun.y, hour.sun.halo, "url(#bl-sun)") + circle(hour.sun.x, hour.sun.y, hour.sun.r, hour.sun.core) : "",
    hour.clouds ? CLOUDS.map(cloud).join("") : "",
  ];
  // By day there are no stars to draw; start the city from the same place all the same.
  const skipped = hour.stars ? 0 : 600;
  for (let i = 0; i < skipped; i += 1) random();

  return [
    ...heavens,
    oval(620, GROUND, 760, 220, "url(#bl-haze)"),
    path("M0 420 90 372 190 402 300 350 430 398 560 364 700 402 820 356 960 396 1080 362 1200 392V540H0Z", wall("#1a1038", "#b59a9c")),
    times(26, (i) => rect(i * 48 - 8, 438 + ((i * 37) % 46), 40, 100, i % 2 ? wall("#1c1240", "#cfc3b8") : wall("#22164a", "#b9b4c0")) + times(4, (k) => { const color = pick(["#ffd98a", "#f7a0c0", "#8ee9df"]); return rect(i * 48 + (k % 2) * 16, 450 + ((i * 37) % 46) + (k > 1 ? 14 : 0), 5, 5, lamps ? color : hour.glass, 0, `opacity="${(0.7 * (lamps || 0.8)).toFixed(2)}"`); })),
    hour.mist ? rect(0, 330, W, GROUND - 330, "url(#bl-mist)") : "",
    hotel(24, 86, 292, { crown: "#ff9a4a", own: "#d8a878" }),
    beam(path("M238 -140 224 330H252Z", "url(#bl-beam)") + path("M238 -140 180 330H296Z", "url(#bl-beam)", 'opacity=".35"')),
    path(`M118 ${GROUND} 238 322 358 ${GROUND}Z`, wall("#15102c", "#4d6f92")) + path(`M238 322 358 ${GROUND}H262Z`, wall("#20183e", "#2c4a6e"))
      + (day ? path(`M118 ${GROUND} 238 322 206 ${GROUND}Z`, "#ffffff", 'opacity=".16"') + times(9, (r) => line(`M${238 - (r + 1) * 12} ${322 + (r + 1) * 19.8}H${238 + (r + 1) * 12}`, "#ffffff", 1, 'opacity=".16"')) : "")
      + times(9, (r) => times(r + 1, (i) => { const bright = random(); return lamps ? rect(236 + (i - r / 2) * 22, 346 + r * 19, 5, 4, "#ffd98a", 0, `opacity="${((0.25 + bright * 0.6) * lamps).toFixed(2)}"`) : ""; }))
      + line(`M118 ${GROUND} 238 322 358 ${GROUND}`, "#ffe9b8", 2.4, 'opacity=".75"') + shine(circle(238, 322, 46, "url(#bl-lamp)")),
    hotel(372, 64, 330, { crown: "#f7669a", own: "#f0e4d8" }),
    hotel(440, 46, 372, { crown: "#8ee9df", own: "#9fc4cc" }),
    group(path(`M494 ${GROUND}Q520 420 526 236L530 206H534L538 236Q544 420 570 ${GROUND}H554Q546 470 532 470T510 ${GROUND}Z`, wall("#e2a03a", "#a8763e")) + times(9, (i) => { const y = 260 + i * 24; const half = 5 + i * 1.7; return line(`M${532 - half} ${y}L${532 + half} ${y + 22}M${532 + half} ${y}L${532 - half} ${y + 22}`, wall("#fff0c0", "#6e4a28"), 1.6); }) + rect(514, 352, 36, 7, wall("#ffe9b8", "#7e5630"), 2) + rect(506, 428, 52, 8, wall("#ffe9b8", "#7e5630"), 2) + shine(circle(532, 204, 34, "url(#bl-lamp)")) + circle(532, 204, 3.4, "#fff")),
    hotel(584, 92, 322, { tone: "#241643", own: "#e2b878" }),
    hotel(688, 40, 400, { crown: "#ff9a4a", own: "#d89a8a" }),
    shine(circle(780, 414, 150, "url(#bl-ball)")) + circle(780, 414, 84, "#ffb02e") + (day ? circle(780, 414, 84, "url(#bl-round)") : "") + path(`M696 ${GROUND}V500Q780 474 864 500V${GROUND}Z`, wall("#1c1236", "#c8c4c4")),
    group(oval(780, 402, 64, 38, "#fff6e0") + circle(780, 402, 30, "#2f9ac0") + circle(780, 402, 15, "#0c0a1c") + circle(771, 392, 7, "#fff"), 'class="bl-eye"'),
    rect(866, 440, 24, 80, wall("#1c1236", "#d0c4b4")),
    circle(948, 366, 118, "none", `stroke="${wall("#f7669a", "#e08aa8")}" stroke-width="7"`) + circle(948, 366, 118, "none", 'stroke="#ffd0e4" stroke-width="1.500"') + shine(circle(948, 366, 150, "url(#bl-pink)")),
    path(`M930 ${GROUND} 948 366 966 ${GROUND}Z`, wall("#3a2456", "#e4dce4")) + `<g class="bl-wheel">${times(14, (i) => { const a = (i / 14) * Math.PI * 2; const x = 948 + Math.cos(a) * 118; const y = 366 + Math.sin(a) * 118; return line(`M948 366L${x.toFixed(1)} ${y.toFixed(1)}`, wall("#b06a9a", "#e8c4d4"), 1.4) + circle(x.toFixed(1), y.toFixed(1), 8, i % 2 ? wall("#ffd98a", "#f0b45a") : wall("#8ee9df", "#58b4b0")); })}${circle(948, 366, 9, "#ffd0e4")}</g>`,
    hotel(1086, 84, 300, { crown: "#8ee9df", own: "#a8bcd8" }),
    rect(0, GROUND, W, H - GROUND, wall("#0c0818", "#b8a48c")),
    path(`M560 ${GROUND}H680L860 ${H}H300Z`, wall("#171026", "#6a6670")) + (day ? line(`M620 ${GROUND}L580 ${H}`, "#ffffff", 2, 'opacity=".5" stroke-dasharray="12 14"') : "") + path("M0 540H470L420 640H0Z", wall("#0e1c2c", "#6f9a5e")) + path("M1200 540H760L820 640H1200Z", wall("#1a1130", "#8aa468")),
    times(20, (i) => { const x = i % 2 ? 770 + ((i * 61) % 400) : ((i * 53) % 440); const y = 548 + ((i * 29) % 70); const color = pick(["#ffd98a", "#f7a0c0", "#8ee9df"]); return (day ? palm(x, y, wall("#101c1c", "#3f7a48"), wall("#1a1020", "#7a5a40")) : "") + shine(circle(x, y, 2.6, color) + circle(x, y, 12, "url(#bl-lamp)", 'opacity=".5"')); }),
    oval(602, 545, 118, 17, wall("#123a5c", "#3f9ccc")) + oval(602, 545, 118, 17, "none", `stroke="${wall("#8ee9df", "#e8f6fa")}" stroke-width="2" opacity=".6"`),
  ].join("");
}

/** A palm on the lawns, seen from high up. The dark hides them. */
const palm = (x, y, leaf, trunk) => line(`M${x} ${y + 14}q-1 -8 1 -14`, trunk, 2) + times(5, (i) => line(`M${x + 1} ${y}q${[-6, -4, 0, 5, 7][i]} ${[-4, -7, -8, -7, -3][i]} ${[-11, -8, 0, 9, 12][i]} ${[3, -4, -8, -3, 4][i]}`, leaf, 2.6));

const defs = ({ sky, haze, mist, sun }) => fade("bl-sky", ...sky) + glow("bl-moon", "#c8c4ff", 0.45) + glow("bl-haze", ...haze) + glow("bl-lamp", "#ffd98a", 0.75) + glow("bl-pink", "#ff5fa0", 0.28) + glow("bl-ball", "#ffb02e", 0.55)
  + (sun ? glow("bl-sun", sun.color, 0.85) : "")
  + (mist ? `<linearGradient id="bl-mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mist[0]}" stop-opacity="0"/><stop offset=".55" stop-color="${mist[0]}" stop-opacity="${mist[1]}"/><stop offset="1" stop-color="${mist[0]}" stop-opacity="${mist[1]}"/></linearGradient>` : "")
  + '<radialGradient id="bl-round" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".5" stop-color="#c87a10" stop-opacity="0"/><stop offset="1" stop-color="#6a3408" stop-opacity=".5"/></radialGradient>'
  + '<linearGradient id="bl-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8f6ff" stop-opacity=".05"/><stop offset="1" stop-color="#e8f6ff" stop-opacity=".85"/></linearGradient>'
  + `<clipPath id="bl-road"><path d="M560 ${GROUND}H680L860 ${H}H300Z"/></clipPath>`;

const jets = () => times(15, (i) => { const reach = 34 + Math.sin(i * 0.45) * 26; return `<path class="bl-jet" style="animation-delay:${(i * -0.23).toFixed(2)}s" d="M${506 + i * 13.7} 546q-3 -${reach.toFixed(0)} 0 -${(reach * 1.6).toFixed(0)}q3 ${(reach * 0.6).toFixed(0)} 0 ${(reach * 1.6).toFixed(0)}" fill="#dff6ff" opacity=".85"/>`; });
const PAINT = ["#f0ece4", "#2f4a7a", "#c43a34", "#3a3a42", "#e0b040"];
/** Head and tail lights, coming and going in perspective. In full daylight it is the paint you see. */
const traffic = (lights) => group(times(18, (i) => {
  const away = i % 2;
  const lane = away ? 1 : -1;
  const spread = 0.35 + (i % 3) * 0.24;
  const far = [620 + lane * spread * 52, GROUND];
  const near = [580 + lane * spread * 270, H + 20];
  const [from, to] = away ? [near, far] : [far, near];
  const seconds = 5 + (i % 5);
  return `<circle class="bl-car" r="${away ? 5 : 6}" fill="${!lights ? PAINT[i % PAINT.length] : away ? "#ff4a4a" : "#fff3c8"}" style="--x0:${from[0].toFixed(0)}px;--y0:${from[1]}px;--x1:${to[0].toFixed(0)}px;--y1:${to[1]}px;--s0:${away ? 1.5 : 0.35};--s1:${away ? 0.35 : 1.5};animation-duration:${seconds}s;animation-delay:${(-i * 0.61).toFixed(2)}s"/>`;
}), 'clip-path="url(#bl-road)"');
const plane = () => `<g class="bl-plane"><g transform="translate(350 16) rotate(-9)">${path("M-34 0Q-30 -7 -14 -7H24Q34 -6 38 0Q34 5 24 5H-22Q-32 5 -34 0Z", "#c8c4e8")}${path("M-4 0L-18 20H-8L14 2Z", "#a8a4cc")}${path("M-28 -4L-38 -18H-30L-18 -6Z", "#a8a4cc")}${times(5, (i) => rect(-10 + i * 8, -4, 4, 3, "#ffe9b8"))}${circle(-18, 20, 3, "#ff4a4a")}${circle(38, 0, 26, "url(#bl-lamp)")}</g></g>`;

/**
 * The picture beyond the glass.
 * @param {number} phase the resort's hour, 0 (dawn) to 3 (late night), as in WORLD_PHASES
 */
export function stripView(phase) {
  const hour = HOURS[phase] ?? HOURS[3];
  return svg(W, H + SKY, defs(hour), rect(0, 0, W, H + SKY, "url(#bl-sky)") + group(city(hour) + jets() + traffic(hour.car) + plane(), `transform="translate(0 ${SKY})"`), `balcony-view balcony-view--${phase}`);
}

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
