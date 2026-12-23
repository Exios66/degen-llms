/** Drawn interiors of the hotel: the front desk, the way up, your room and its screens. */
import { VEGAS_TIMEZONE } from "../vegas-time.js";
import { circle, fade, glow, group, line, oval, path, rect, svg, times, words } from "./draw.js";

/** Sky, skyline and lamplight for dawn, midday, dusk and night. */
const SKIES = [
  { sky: ["#3b3d78", "#c9718a", "#ffb98a"], city: "#4a3560", lit: 0.35, wall: "#6a4a5e", wallLow: "#3c2740", sun: "#ffe0b0" },
  { sky: ["#3f8fc4", "#8cc9dc", "#f7e3c0"], city: "#7d8aa8", lit: 0.05, wall: "#8a6a72", wallLow: "#543a50", sun: "#fff6d8" },
  { sky: ["#2a1a52", "#9a3f7a", "#ff8a5c"], city: "#2a1838", lit: 0.8, wall: "#54334f", wallLow: "#2c1833", sun: "#ffb56a" },
  { sky: ["#0b0a22", "#1f1748", "#4c2560"], city: "#120c20", lit: 1, wall: "#3e2743", wallLow: "#1f1229", sun: "#e8ecff" },
];

/** The Strip seen from the south end, in a 600 by 300 box. */
export function skyline(phase, id = "sky") {
  const mood = SKIES[phase] ?? SKIES[2];
  const windows = (x, y, w, h, step = 11) => times(Math.floor(w / step) * Math.floor(h / step), (i) => {
    const col = i % Math.floor(w / step);
    const row = Math.floor(i / Math.floor(w / step));
    return (i * 7 + col * 3) % 5 < 2 ? "" : rect(x + 4 + col * step, y + 6 + row * step, 4, 5, (i * 13) % 7 ? "#ffd98a" : "#8ee9df", 0, `opacity="${mood.lit}"`);
  });
  const tower = (x, y, w, fill = mood.city) => rect(x, y, w, 300 - y, fill) + windows(x, y, w, 250 - y);
  return {
    mood,
    defs: fade(id, ...mood.sky) + glow(`${id}-sun`, mood.sun, 0.9),
    art: rect(0, 0, 600, 300, `url(#${id})`)
      + circle(430, phase === 2 ? 214 : 80, 90, `url(#${id}-sun)`) + circle(430, phase === 2 ? 214 : 80, phase === 3 ? 13 : 18, mood.sun)
      + (phase === 3 ? times(40, (i) => circle((i * 97) % 600, (i * 53) % 150, i % 4 ? 0.9 : 1.6, "#fff", 'opacity=".7"')) : "")
      + path("M0 236 90 190 170 226 270 176 380 220 480 184 600 230V300H0Z", mood.city, 'opacity=".45"')
      + tower(8, 150, 48) + tower(66, 118, 36)
      + path("M120 300 190 158 260 300Z", mood.city) + line("M190 158 190 0", "#e8f6ff", 3, `opacity="${mood.lit * 0.65}"`)
      + tower(270, 132, 40) + path("M322 300V210h12v-14l10-18 10 18v14h22v-22l12-22 12 22v22h20v-14l10-18 10 18v14h12v90Z", mood.city)
      + times(6, (i) => rect(334 + i * 17, 238, 5, 9, "#ffd98a", 0, `opacity="${mood.lit}"`))
      + circle(498, 208, 46, "none", `stroke="${mood.lit > 0.5 ? "#f7669a" : mood.city}" stroke-width="4"`)
      + times(12, (i) => line(`M498 208 L${(498 + Math.cos(i * 0.5236) * 45).toFixed(1)} ${(208 + Math.sin(i * 0.5236) * 45).toFixed(1)}`, mood.city, 1.5))
      + path("M480 300 498 208 516 300Z", mood.city) + tower(552, 126, 48),
  };
}

const lamp = (x, y, id, size = 120) => circle(x, y, size, `url(#${id})`) + path(`M${x - 17} ${y + 12} ${x - 10} ${y - 16}h20l7 28Z`, "#ffe5b4") + rect(x - 2, y + 12, 4, 16, "#c08a35");

function palm(x, y, s = 1) {
  const leaf = (a, l) => `<path d="M0 0Q${l * 0.5} -${l * 0.42} ${l} -${l * 0.06}Q${l * 0.5} -${l * 0.16} 0 0" fill="#1f6b57" transform="rotate(${a})"/>`;
  return `<g transform="translate(${x} ${y}) scale(${s})">${path("M-20 0h40l-6 52h-28Z", "#a8672f")}${rect(-23, -6, 46, 10, "#c98a45", 3)}<g transform="translate(0 -8)">${[-165, -138, -112, -88, -62, -36, -12].map((a, i) => leaf(a, 72 + (i % 3) * 14)).join("")}</g></g>`;
}

/** Hour and minute on the wall in another city. */
function cityTime(timeZone) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "numeric", minute: "numeric" }).formatToParts(new Date());
  return ["hour", "minute"].map((type) => Number(parts.find((part) => part.type === type).value));
}

/** Behind the clerk: panelling, key rack, clocks. The counter is a separate layer. */
export function frontDeskBack(phase) {
  const mood = SKIES[phase] ?? SKIES[2];
  const keys = times(40, (i) => {
    const x = 372 + (i % 10) * 47;
    const y = 96 + Math.floor(i / 10) * 47;
    return rect(x, y, 40, 40, "#24121f", 4) + ((i * 7) % 3 ? circle(x + 20, y + 14, 5, "none", 'stroke="#e2ac4a" stroke-width="2.5"') + rect(x + 18.5, y + 19, 3, 13, "#e2ac4a") : rect(x + 9, y + 9, 22, 24, "#e9d9bd", 2, 'transform="rotate(-6 ' + (x + 20) + " " + (y + 20) + ')"'));
  });
  const hand = (x, turn, length, width) => line(`M${x} 172l${(Math.sin(turn) * length).toFixed(1)} ${(-Math.cos(turn) * length).toFixed(1)}`, "#2a1520", width);
  const clock = (x, name, zone) => {
    const [hour, minute] = cityTime(zone);
    return circle(x, 172, 40, "#c08a35") + circle(x, 172, 34, "#fff3da") + times(12, (i) => `<path d="M${x} 141.500v${i % 3 ? 3 : 6}" stroke="#a06e23" stroke-width="2" transform="rotate(${i * 30} ${x} 172)"/>`)
      + hand(x, (hour + minute / 60) * Math.PI / 6, 17, 4.5) + hand(x, minute * Math.PI / 30, 26, 2.8) + circle(x, 172, 3, "#2a1520") + words(x, 240, name, 19, "#ffd98a");
  };
  return svg(1200, 520, fade("fd-wall", mood.wall, mood.wallLow) + glow("fd-lamp", "#ffcf87", 0.6) + fade("fd-wood", "#6d3b22", "#3b1c14"),
    rect(0, 0, 1200, 520, "url(#fd-wall)")
    + times(9, (i) => rect(20 + i * 134, 40, 112, 400, "#000", 6, 'opacity=".13"'))
    + rect(340, 62, 520, 246, "url(#fd-wood)", 10) + rect(340, 62, 520, 10, "#c08a35", 5) + keys
    + clock(120, "Las Vegas", VEGAS_TIMEZONE) + clock(236, "Macau", "Asia/Macau")
    + clock(964, "London", "Europe/London") + clock(1080, "Paris", "Europe/Paris")
    + lamp(300, 330, "fd-lamp", 190) + lamp(900, 330, "fd-lamp", 190)
    + palm(64, 410, 1.5) + palm(1140, 410, 1.5));
}

export function frontDeskCounter() {
  return svg(1200, 520, fade("fd-front", "#7a4326", "#35180f") + fade("fd-top", "#f7ecda", "#cdb79d"),
    rect(0, 388, 1200, 132, "url(#fd-front)")
    + times(11, (i) => rect(18 + i * 109, 420, 92, 90, "none", 6, 'stroke="#c08a35" stroke-width="2.5"') + path(`M${64 + i * 109} 436l16 28-16 28-16-28Z`, "#c08a35", 'opacity=".55"'))
    + rect(-10, 372, 1220, 30, "url(#fd-top)", 4) + rect(-10, 398, 1220, 7, "#c08a35")
    + oval(330, 374, 36, 7, "#8a5a1f") + path("M298 372a32 28 0 0 1 64 0Z", "#ffd98a") + circle(330, 342, 5, "#c08a35")
    + path("M790 372 806 344q38-12 62 6q26-18 62-6l16 28Z", "#fffaf0") + line("M868 350v20", "#b9a07a", 2) + line("M822 356h32M824 363h32M884 356h32M886 363h32", "#a7906e", 1.6)
    + rect(196, 336, 62, 38, "#2d1b3d", 5) + rect(201, 341, 52, 26, "#34c3bf", 3, 'opacity=".7"')
    + path("M1010 372l6-34h26l6 34Z", "#34c3bf") + times(5, (i) => line(`M1029 340q${-24 + i * 12} -30 ${-34 + i * 17} -${58 + (i % 2) * 14}`, "#1f6b57", 4) + circle(995 + i * 17, 280 - (i % 2) * 14, 11, i % 2 ? "#f7669a" : "#ffd0e0")));
}

const carpet = (id) => fade(id, "#5c2140", "#2e1028");

/** A corridor drawn from its vanishing point at (600, 236). */
function corridor(prefix, wing, extra) {
  const depth = [1, 0.62, 0.4, 0.27, 0.19];
  const at = (x, y, k) => `${(600 + x * k).toFixed(1)} ${(236 + y * k).toFixed(1)}`;
  const door = (side, near, far, number) => {
    const quad = path(`M${at(side * 600, -170, near)}L${at(side * 600, -170, far)}L${at(side * 600, 284, far)}L${at(side * 600, 284, near)}Z`, "#6d3b22");
    const lampAt = at(side * 600, -120, near * 1.12).split(" ");
    return quad + circle(lampAt[0], lampAt[1], 90 * near, `url(#${prefix}-lamp)`);
  };
  return svg(1200, 560, carpet(`${prefix}-carpet`) + glow(`${prefix}-lamp`, "#ffcf87", 0.55) + fade(`${prefix}-wall`, "#79506a", "#3a2140"),
    rect(0, 0, 1200, 560, `url(#${prefix}-wall)`)
    + path(`M0 0H1200L${at(600, -236, 0.14)}L${at(-600, -236, 0.14)}Z`, "#2b1830")
    + path(`M0 560H1200L${at(600, 324, 0.14)}L${at(-600, 324, 0.14)}Z`, `url(#${prefix}-carpet)`)
    + times(7, (i) => { const k = 0.98 * 0.72 ** i; return path(`M${at(-300, 324, k)}L${at(0, 324, k * 1.14)}L${at(300, 324, k)}L${at(0, 324, k * 0.88)}Z`, "#e2ac4a", 'opacity=".34"'); })
    + depth.slice(0, 4).map((k, i) => door(-1, k * 0.9, depth[i + 1] * 1.14) + door(1, k * 0.9, depth[i + 1] * 1.14)).join("")
    + rect(516, 203, 168, 78, "#23122c") + extra);
}

const elevatorDoors = (x, y, w, h, open = 0) => rect(x - 16, y - 16, w + 32, h + 16, "#c08a35", 8) + rect(x, y, w, h, "#ffedc4")
  + rect(x, y, w / 2 - open, h, "#d9a54a") + rect(x + w / 2 + open, y, w / 2 - open, h, "#d9a54a")
  + times(3, (i) => line(`M${x + 14 + i * 16} ${y + h}q${w / 4 - 10} -${h * 0.6} 0 -${h}`, "#8f5f1f", 2) + line(`M${x + w - 14 - i * 16} ${y + h}q-${w / 4 - 10} -${h * 0.6} 0 -${h}`, "#8f5f1f", 2));

const sign = (x, y, text, w = 190) => rect(x - w / 2, y - 26, w, 40, "#1d1026", 8, 'stroke="#c08a35" stroke-width="2.5"') + words(x, y + 2, text, 21, "#ffe9b8");

function guest(x, y, s, robe, hair) {
  return `<g transform="translate(${x} ${y}) scale(${s})">${path("M-26 0q-6-74 26-78q32 4 26 78Z", robe)}${circle(0, -96, 19, "#d9a27c")}${path("M-20 -98a20 21 0 0 1 40 0q-20-12-40 0Z", hair)}${rect(16, -52, 14, 18, "#ffd98a", 3)}</g>`;
}

const LOBBY_LIFT = (hotel) => svg(1200, 560, fade("ev-wall", "#7d5268", "#3a2140") + carpet("ev-carpet") + glow("ev-lamp", "#ffcf87", 0.55) + fade("ev-sea", "#0d5a77", "#062b45"),
  rect(0, 0, 1200, 430, "url(#ev-wall)") + rect(0, 430, 1200, 130, "url(#ev-carpet)") + times(9, (i) => path(`M${i * 150 - 20} 495l60-26 60 26-60 26Z`, "#e2ac4a", 'opacity=".3"'))
  + rect(60, 96, 250, 334, "#1f1129", 125) + circle(185, 270, 130, "url(#ev-lamp)") + sign(185, 74, "Convention center", 230)
  + rect(890, 96, 250, 334, "#2b1830", 125) + circle(1015, 270, 150, "url(#ev-lamp)") + sign(1015, 74, `${hotel.wing[0].toUpperCase()}${hotel.wing.slice(1)} tower`, 200)
  + rect(400, 60, 400, 330, "url(#ev-sea)", 14, 'stroke="#c08a35" stroke-width="6"')
  + times(9, (i) => circle(430 + (i * 83) % 340, 330 - (i * 47) % 220, 4 + (i % 3) * 2, "#8ee9df", 'opacity=".4"'))
  + path("M470 230q90-66 214-16l40-34-4 46 16 30-54-16q-112 54-212-10Z", "#8fb3c4") + path("M560 196l26-52 28 52Z", "#7da2b4") + circle(508, 224, 5, "#0a1c2a") + line("M488 246q16 10 34 6", "#0a1c2a", 3)
  + lamp(352, 220, "ev-lamp", 110) + lamp(848, 220, "ev-lamp", 110)
  + guest(660, 470, 1.15, "#f3e6d2", "#5b2c1a") + guest(730, 474, 1.08, "#f3e6d2", "#221318"));

const GOLD_LIFT = (hotel) => svg(1200, 560, fade("gl-wall", "#74496a", "#371f3d") + carpet("gl-carpet") + glow("gl-lamp", "#ffcf87", 0.55) + glow("gl-ice", "#8ee9df", 0.6),
  rect(0, 0, 1200, 440, "url(#gl-wall)") + rect(0, 440, 1200, 120, "url(#gl-carpet)") + times(9, (i) => path(`M${i * 150 - 20} 500l60-24 60 24-60 24Z`, "#e2ac4a", 'opacity=".3"'))
  + lamp(410, 180, "gl-lamp", 140) + lamp(790, 180, "gl-lamp", 140)
  + elevatorDoors(480, 96, 240, 344, 62) + sign(600, 56, `Floor ${hotel.floor}`, 150)
  + circle(200, 300, 210, "url(#gl-ice)") + rect(110, 160, 180, 280, "#cfe3ea", 14) + rect(128, 180, 144, 60, "#15384a", 8) + words(200, 219, "Ice", 34, "#8ee9df") + rect(140, 268, 120, 92, "#5e8798", 8)
  + times(12, (i) => rect(150 + (i % 6) * 17, 332 - Math.floor(i / 6) * 17, 14, 14, "#f1fdff", 3, `transform="rotate(${i * 17} ${157 + (i % 6) * 17} ${339 - Math.floor(i / 6) * 17})"`))
  + rect(910, 250, 190, 150, "#8a6239", 8) + rect(910, 244, 190, 12, "#c08a35", 4) + times(4, (i) => rect(924, 262 + i * 18, 104, 14, i % 2 ? "#fff" : "#f7d8e4", 6))
  + path("M1044 262h44v110q-22 14-44 0Z", "#34788a") + times(4, (i) => rect(930 + i * 26, 214, 16, 32, ["#34c3bf", "#fff3da", "#f7669a", "#ffd98a"][i], 5)) + circle(944, 418, 20, "#1b1026") + circle(1066, 418, 20, "#1b1026") + circle(944, 418, 7, "#c08a35") + circle(1066, 418, 7, "#c08a35")
  + rect(1130, 130, 80, 310, "#4d3550", 6));

const LAST_CORRIDOR = (hotel) => corridor("lc", hotel.wing, sign(600, 192, `Rooms ${hotel.floor}001 to ${hotel.floor}040`, 262)
  + rect(560, 214, 80, 67, "#c08a35", 4) + rect(566, 220, 68, 61, "#7a4326", 3) + words(600, 254, hotel.roomNumber, 19, "#ffe9b8")
  + guest(330, 480, 1.5, "#34788a", "#c98a45") + path("M290 366h80l-12-22h-56Z", "#ffd98a")
  + rect(830, 420, 230, 26, "#a8405f", 10) + rect(842, 446, 14, 44, "#c08a35") + rect(1034, 446, 14, 44, "#c08a35") + rect(840, 372, 210, 52, "#8a2f4c", 14));

/** The elevators, waiting for a key that works. */
export const shutLift = () => svg(1200, 490, fade("sl-wall", "#74496a", "#371f3d") + carpet("sl-carpet") + glow("sl-lamp", "#ffcf87", 0.55),
  rect(0, 0, 1200, 440, "url(#sl-wall)") + rect(0, 440, 1200, 50, "url(#sl-carpet)") + times(9, (i) => path(`M${i * 150 - 20} 466l60-16 60 16-60 16Z`, "#e2ac4a", 'opacity=".3"'))
  + times(3, (i) => elevatorDoors(150 + i * 330, 110, 240, 330) + sign(270 + i * 330, 70, ["Floors 1 to 20", "Floors 21 to 40", "Floors 41 to 62"][i], 190))
  + times(2, (i) => lamp(435 + i * 330, 190, "sl-lamp", 150) + rect(417 + i * 330, 270, 36, 54, "#1d1026", 6) + circle(435 + i * 330, 286, 6, "#ff6e5f") + rect(425 + i * 330, 304, 20, 4, "#e2ac4a", 2)));

const WAYS = [LOBBY_LIFT, GOLD_LIFT, LAST_CORRIDOR];
/** Where each choice of a hallway step sits in its picture, in percent. */
export const WAY_SPOTS = [
  [{ x: 15, y: 60 }, { x: 85, y: 60 }, { x: 50, y: 32 }],
  [{ x: 50, y: 66 }, { x: 17, y: 44 }, { x: 84, y: 60 }],
  [{ x: 50, y: 55 }, { x: 27, y: 74 }, { x: 79, y: 72 }],
];
export const wayUp = (step, hotel) => (WAYS[step] ?? WAYS[0])(hotel);

export function roomDoor(number) {
  return svg(1200, 560, fade("rd-wall", "#74496a", "#371f3d") + fade("rd-door", "#8a4f2c", "#4a2415") + glow("rd-lamp", "#ffcf87", 0.6) + carpet("rd-carpet"),
    rect(0, 0, 1200, 480, "url(#rd-wall)") + rect(0, 480, 1200, 80, "url(#rd-carpet)") + times(8, (i) => rect(20 + i * 150, 60, 126, 400, "#000", 6, 'opacity=".1"'))
    + lamp(350, 210, "rd-lamp", 210) + lamp(850, 210, "rd-lamp", 210)
    + rect(452, 50, 296, 430, "#c08a35", 8) + rect(466, 64, 268, 416, "url(#rd-door)", 4) + rect(494, 96, 212, 140, "none", 6, 'stroke="#c08a35" stroke-width="3"') + rect(494, 300, 212, 150, "none", 6, 'stroke="#c08a35" stroke-width="3"')
    + words(600, 184, number, 54, "#ffe9b8") + rect(684, 252, 34, 48, "#1d1026", 6) + circle(701, 266, 5, "#6fe39a") + rect(664, 304, 56, 10, "#e2ac4a", 5));
}

const ROOM_LOOKS = {
  standard: { wood: "#6d3b22", cloth: "#1f6b6c", window: [330, 62, 420, 250], rug: "#5c2140" },
  suite: { wood: "#4a2a3a", cloth: "#a8405f", window: [250, 44, 600, 280], rug: "#1f3a56" },
  penthouse: { wood: "#2a1c30", cloth: "#c08a35", window: [130, 26, 880, 306], rug: "#3b1c44" },
};

const TV_PICTURES = {
  news: rect(0, 0, 200, 112, "#12315a") + line("M10 78 40 60 66 70 96 40 128 54 190 18", "#6fe39a", 4) + rect(0, 88, 200, 24, "#c8203a") + rect(10, 96, 120, 7, "#fff", 2),
  aquarium: rect(0, 0, 200, 112, "#0d5a77") + path("M34 58q50-34 116-6l28-18-4 26 10 18-36-10q-62 28-114-10Z", "#a9c6d2") + path("M88 36l14-26 14 26Z", "#8fb3c4") + circle(54, 54, 3, "#071a26") + times(7, (i) => circle(20 + i * 27, 96 - (i * 31) % 70, 3, "#8ee9df")),
  wave_pool: rect(0, 0, 200, 112, "#8cc9dc") + path("M0 60q25-26 50 0t50 0 50 0 50 0V112H0Z", "#34a9c0") + path("M0 82q25-20 50 0t50 0 50 0 50 0V112H0Z", "#1f7f9a") + path("M92 46h30l-6-12h-18Z", "#ffd98a") + rect(86, 45, 42, 4, "#e2ac4a", 2),
  vegas_loop: rect(0, 0, 200, 112, "#1f1040") + path("M34 112 74 30 114 112Z", "#f7669a") + rect(130, 26, 20, 86, "#ffd98a") + rect(158, 48, 26, 64, "#34c3bf") + times(12, (i) => circle(10 + i * 16, 12 + (i % 3) * 8, 2, "#fff")),
  steve_harvey: rect(0, 0, 200, 112, "#3b1c5a") + circle(100, 56, 30, "#7a4a2c") + rect(82, 60, 36, 9, "#1c0f10", 4) + path("M58 112q42-40 84 0Z", "#ffd98a") + rect(0, 0, 200, 10, "#e2ac4a"),
  foreign_films: rect(0, 0, 200, 112, "#c9c4bc") + path("M70 112V48q30-34 60 0v64Z", "#2a2830") + rect(62, 38, 76, 8, "#1a181f", 3) + rect(78, 18, 44, 22, "#1a181f", 4) + line("M130 74 150 70", "#fff", 3) + circle(154, 66, 7, "#eee", 'opacity=".6"'),
  arena_boxing: rect(0, 0, 200, 112, "#26123a") + rect(0, 80, 200, 32, "#e8dcc4") + times(3, (i) => rect(0, 40 + i * 14, 200, 3, "#c8203a")) + circle(76, 46, 11, "#c98a62") + rect(66, 56, 22, 34, "#1f6f9a", 6) + circle(100, 52, 8, "#c8203a") + circle(130, 44, 11, "#7a4a2c") + rect(120, 54, 22, 36, "#ffd98a", 6),
  house_of_blues: rect(0, 0, 200, 112, "#101a3e") + circle(100, 40, 60, "#34508c", 'opacity=".6"') + path("M96 24h8v60h-8Z", "#e2ac4a") + oval(100, 82, 26, 20, "#b3263e") + circle(100, 80, 8, "#101a3e"),
};
export const tvPicture = (channel) => svg(200, 112, "", TV_PICTURES[channel] ?? rect(0, 0, 200, 112, "#0c0812"));

/**
 * The guest's room.
 * @param {{ type: string, phase: number, channel: string | null, tray: boolean, wake: boolean }} look
 */
export function roomScene({ type, phase, channel, tray, wake }) {
  const look = ROOM_LOOKS[type] ?? ROOM_LOOKS.standard;
  const sky = skyline(phase, "room-sky");
  const [wx, wy, ww, wh] = look.window;
  const wide = type !== "standard";
  const window_ = `<svg x="${wx}" y="${wy}" width="${ww}" height="${wh}" viewBox="0 0 600 300" preserveAspectRatio="xMidYMax slice">${sky.art}</svg>`
    + rect(wx, wy, ww, wh, "none", 4, 'stroke="#c08a35" stroke-width="7"') + times(wide ? 4 : 2, (i) => (i ? rect(wx + (ww * i) / (wide ? 4 : 2) - 3, wy, 6, wh, "#c08a35") : ""));
  const curtain = (x, flip) => path(`M${x} ${wy - 14}h${flip * 62}q${flip * -10} 150 ${flip * -26} ${wh + 60}h${flip * -36}Z`, look.cloth) + times(3, (i) => line(`M${x + flip * (14 + i * 14)} ${wy}q${flip * -4} 140 ${flip * -8} ${wh + 30}`, "#000", 2, 'opacity=".22"'));
  const bed = rect(300, 268, 330, 120, look.wood, 16) + rect(312, 280, 306, 96, look.cloth, 12, 'opacity=".55"')
    + rect(290, 392, 350, 112, "#f6ead6", 18) + path("M286 440q180-26 358 0v88H286Z", look.cloth) + path("M286 440q180-26 358 0v18q-180-26-358 0Z", "#fff", 'opacity=".25"')
    + rect(318, 352, 132, 54, "#fffaf0", 18) + rect(480, 352, 132, 54, "#fffaf0", 18) + rect(410, 368, 110, 42, "#e2ac4a", 14)
    + rect(286, 524, 14, 26, look.wood) + rect(630, 524, 14, 26, look.wood);
  const stand = rect(186, 418, 92, 112, look.wood, 6) + rect(186, 412, 92, 10, "#c08a35", 3) + circle(232, 474, 4, "#ffd98a")
    + lamp(208, 384, "room-lamp", 170) + rect(228, 396, 44, 16, "#1c1420", 5) + path("M226 396q24-20 48 0l-5 5q-19-13-38 0Z", "#f1e4cc") + (wake ? circle(268, 388, 6, "#6fe39a") : "");
  const console_ = rect(800, 414, 300, 116, look.wood, 8) + rect(800, 408, 300, 10, "#c08a35", 3) + rect(948, 426, 6, 98, "#000", 0, 'opacity=".25"')
    + rect(966, 430, 122, 90, "#1c1420", 6) + rect(972, 436, 110, 78, "#9fdfe4", 3, 'opacity=".5"') + times(5, (i) => rect(982 + i * 20, 456, 10, 30, ["#6fe39a", "#ffd98a", "#f7669a", "#e8f6ff", "#ff7a5c"][i], 4)) + rect(980, 488, 94, 3, "#fff", 0, 'opacity=".5"')
    + `<g class="room-tv">${rect(816, 214, 268, 166, "#0a0710", 10)}<svg x="826" y="224" width="248" height="146" viewBox="0 0 200 112" preserveAspectRatio="xMidYMid slice">${TV_PICTURES[channel] ?? rect(0, 0, 200, 112, "#1b1226") + path("M0 0H90L20 112H0Z", "#fff", 'opacity=".05"')}</svg></g>`
    + rect(936, 380, 30, 30, "#1c1420");
  const service = rect(684, 470, 86, 60, "#3a2030", 4) + rect(676, 462, 102, 10, "#c08a35", 4)
    + (tray ? path("M694 460a33 28 0 0 1 66 0Z", "#e8e4ee") + circle(727, 430, 4, "#c08a35") + rect(688, 458, 78, 5, "#b9b4c4", 2) : path("M700 462l8-32h34l8 32Z", "#fffaf0") + line("M712 442h26M711 450h28", "#a7906e", 2));
  const shelf = rect(20, 170, 146, 10, "#c08a35", 3) + rect(20, 270, 146, 10, "#c08a35", 3) + rect(16, 120, 154, 410, look.wood, 8, 'opacity=".45"');
  const telescope = type === "penthouse" ? line("M160 520 190 400 214 520M190 400v120", "#c08a35", 6) + path("M150 376l84-34 9 22-84 34Z", "#e2ac4a") + circle(240, 350, 14, "#ffd98a") : "";
  const sofa = wide ? rect(1110, 420, 130, 110, "#8a2f4c", 20) + rect(1102, 452, 40, 78, "#a8405f", 14) : palm(1150, 470, 1.15);
  return svg(1200, 580, sky.defs + fade("room-wall", sky.mood.wall, sky.mood.wallLow) + fade("room-floor", "#4a2c3a", "#24131f") + glow("room-lamp", "#ffcf87", 0.7) + glow("room-tv", "#7db8ff", 0.5),
    rect(0, 0, 1200, 500, "url(#room-wall)") + rect(0, 500, 1200, 80, "url(#room-floor)") + oval(560, 552, 420, 34, look.rug) + oval(560, 552, 380, 26, "none", 'stroke="#e2ac4a" stroke-width="3" opacity=".6"')
    + window_ + curtain(wx - 34, 1) + curtain(wx + ww + 34, -1) + rect(wx - 50, wy - 22, ww + 100, 10, "#c08a35", 5)
    + shelf + telescope + bed + stand + (channel ? circle(950, 300, 260, "url(#room-tv)") : "") + console_ + service + sofa);
}

/** A paper card for each story found upstairs: a small scene in the colour of its night. */
export function storyArt(index) {
  const sky = skyline(index % 4, `story-${index}`);
  return svg(600, 300, sky.defs, sky.art);
}

/** The spa: a warm pool, stones and steam, with the thing you booked in front. */
export function spaScene(kind = "pool") {
  const candle = (x, y, s = 1) => circle(x, y - 24 * s, 60 * s, "url(#spa-glow)") + rect(x - 11 * s, y - 14 * s, 22 * s, 30 * s, "#fff3da", 5) + path(`M${x} ${y - 40 * s}q${9 * s} ${16 * s} 0 ${24 * s}q${-9 * s} ${-8 * s} 0 ${-24 * s}Z`, "#ffb04a");
  const ripple = (x, y, w) => oval(x, y, w, w * 0.16, "none", 'stroke="#d6fff8" stroke-width="2.5" opacity=".5" class="spa-ripple"');
  const steam = times(5, (i) => line(`M${330 + i * 130} 330q-26-50 0-96t0-96`, "#fff", 14, `opacity=".12" class="spa-steam" style="animation-delay:-${i}s"`));
  const bench = rect(420, 330, 360, 46, "#f6ead6", 22) + rect(440, 366, 320, 14, "#8a5a35", 6) + rect(470, 380, 18, 70, "#6d3b22") + rect(712, 380, 18, 70, "#6d3b22") + rect(436, 300, 92, 40, "#fffaf0", 18);
  const centre = {
    plunge: rect(430, 300, 340, 150, "#bfe6ee", 26) + oval(600, 306, 168, 34, "#5fc4d6") + times(9, (i) => rect(462 + i * 32, 292 + (i % 3) * 9, 20, 15, "#f1fdff", 4, `transform="rotate(${i * 23} ${472 + i * 32} ${300 + (i % 3) * 9})"`)),
    steam: rect(360, 356, 480, 34, "#a8744a", 8) + rect(360, 400, 480, 34, "#8a5a35", 8) + rect(560, 312, 80, 44, "#fffaf0", 12) + times(3, (i) => line(`M${530 + i * 70} 300q-22-44 0-84t0-84`, "#fff", 20, 'opacity=".28" class="spa-steam"')),
    stones: bench + times(6, (i) => oval(556 + i * 34, 326 - (i % 2) * 3, 18, 11, "#3f3a46") + oval(551 + i * 34, 321 - (i % 2) * 3, 7, 3, "#7c7488")),
    massage: bench + path("M520 330q120-52 240 0Z", "#d9a27c") + path("M640 330q70-34 130 0Z", "#34788a") + rect(800, 392, 60, 58, "#8a5a35", 6) + rect(816, 352, 28, 40, "#34c3bf", 6),
    drip: bench + rect(800, 160, 8, 290, "#c9c4d4", 3) + rect(770, 160, 66, 8, "#c9c4d4", 3) + path("M776 172h44v66q-22 16-44 0Z", "#ffd98a", 'opacity=".9"') + line("M798 250q-10 60-90 84", "#ffe9b8", 3),
    facial: oval(600, 330, 74, 90, "#e0ab84") + path("M524 320q-6-118 76-116t76 116q-22-52-76-52t-76 52Z", "#fffaf0") + path("M540 326q60-30 120 0q4 74-60 88-64-14-60-88Z", "#ffd98a") + oval(576, 340, 14, 8, "#8fc98a") + oval(624, 340, 14, 8, "#8fc98a") + line("M584 384q16 9 32 0", "#a8574a", 4),
    tea: rect(410, 392, 380, 18, "#8a5a35", 6) + path("M500 330h110q8 62-55 62t-55-62Z", "#34788a") + line("M610 344q40-4 40 26", "#34788a", 9) + rect(536, 316, 40, 14, "#34788a", 6) + path("M680 356h62q2 36-31 36t-31-36Z", "#fff3da") + times(2, (i) => line(`M${702 + i * 18} 346q-9-18 0-34t0-30`, "#fff", 5, 'opacity=".5" class="spa-steam"')),
    pool: ripple(600, 380, 150) + ripple(600, 380, 90) + oval(600, 372, 26, 9, "#f7a9c4") + path("M600 372q-22-26 0-34q22 8 0 34M600 372q-34-8-32-24q24-2 32 24M600 372q34-8 32-24q-24-2-32 24", "#ffd0e0"),
  }[kind];
  return svg(1200, 520, fade("spa-wall", "#1f5560", "#123841") + fade("spa-water", "#3fb8b4", "#0d5a66") + glow("spa-glow", "#ffcf87", 0.75) + glow("spa-moon", "#c9fff4", 0.35),
    rect(0, 0, 1200, 340, "url(#spa-wall)") + circle(600, 160, 330, "url(#spa-moon)") + circle(600, 168, 128, "#e8fff6", 'opacity=".18"')
    + times(11, (i) => rect(30 + i * 24 + (i > 5 ? 860 : 0), 0, 13, 340, i % 2 ? "#4f8a5e" : "#3d7350", 5) + times(4, (j) => rect(29 + i * 24 + (i > 5 ? 860 : 0), 60 + j * 78 + (i % 3) * 16, 15, 4, "#2a5238")))
    + rect(0, 330, 1200, 190, "url(#spa-water)") + times(8, (i) => ripple(90 + i * 150, 430 + (i % 3) * 26, 60))
    + oval(150, 470, 130, 40, "#3f3a46") + oval(130, 446, 84, 27, "#56505f") + oval(140, 424, 48, 17, "#746c80") + oval(1070, 476, 140, 38, "#3f3a46") + oval(1084, 452, 80, 24, "#56505f")
    + candle(270, 460) + candle(310, 476, 0.8) + candle(930, 468) + candle(890, 484, 0.75) + candle(1086, 430, 0.8) + steam + centre);
}

/** A bar seen from the door: lit bottles, a counter and three glasses. */
export function barShelf(glowColor, glass) {
  const bottle = (i) => {
    const h = 44 + ((i * 37) % 26);
    const tint = [glass, "#5a8f6a", "#c98a2a", "#e8e0f2", glowColor][(i * 3) % 5];
    return rect(24 + i * 27, 128 - h, 15, h, tint, 4, 'opacity=".85"') + rect(28.5 + i * 27, 112 - h, 6, 18, tint, 2, 'opacity=".85"') + rect(26 + i * 27, 100 - h / 3, 11, 14, "#fffaf0", 1, 'opacity=".7"');
  };
  const coupe = path("M146 154h48q-3 28-24 28t-24-28Z", glass) + rect(168, 180, 4, 26, "#fff", 0, 'opacity=".7"') + oval(170, 207, 17, 3.5, "#fff", 'opacity=".7"') + circle(190, 152, 7, "#ffd98a");
  const tall = path("M212 146h34l-4 62h-26Z", glowColor, 'opacity=".9"') + rect(218, 152, 10, 10, "#fff", 2, 'opacity=".55" transform="rotate(14 223 157)"') + rect(229, 164, 10, 10, "#fff", 2, 'opacity=".45" transform="rotate(-12 234 169)"') + line("M236 128l-8 50", "#fffaf0", 4);
  const rocks = path("M88 168h40l-4 40H92Z", "#fff", 'opacity=".24"') + path("M90 184h36l-2 22H94Z", "#c98a2a") + rect(98, 172, 17, 17, "#fff", 3, 'opacity=".65" transform="rotate(10 106 180)"');
  return svg(340, 230, glow("bar-glow", glowColor, 0.7) + fade("bar-wall", "#2a1733", "#130b1b"),
    rect(0, 0, 340, 230, "url(#bar-wall)") + oval(170, 76, 190, 96, "url(#bar-glow)") + times(11, bottle) + rect(12, 128, 316, 7, glowColor, 3) + rect(0, 196, 340, 34, "#5d3320") + rect(0, 196, 340, 5, "#c9854a") + rocks + coupe + tall);
}

/** Chip and contactless mark on the account card. */
export const bankArt = () => svg(120, 44, fade("contact", "#ffe9b8", "#c98f32"),
  rect(2, 4, 48, 36, "url(#contact)", 7) + line("M2 16h16v12H2M50 16H34v12h16M18 4v36M34 4v36", "#7a5420", 1.6)
  + times(3, (i) => line(`M${72 + i * 11} ${15 - i * 4}q${8 + i * 2} ${7 + i * 4} 0 ${14 + i * 8}`, "#ffe9b8", 3)));

const BILLS = {
  dining: () => oval(60, 74, 40, 12, "#f1e3cd") + path("M30 66a30 28 0 0 1 60 0Z", "#e2ac4a") + circle(60, 34, 5, "#ffd98a") + line("M26 68h68", "#a06e23", 4),
  transport: () => path("M20 72V58l12-4 10-16h34l12 16 14 4v14Z", "#ffd98a") + path("M46 53l6-10h9v10ZM66 53V43h8l6 10Z", "#2d3a55") + rect(50, 29, 20, 9, "#1c1420", 2) + circle(38, 73, 9, "#1c1420") + circle(84, 73, 9, "#1c1420") + circle(38, 73, 4, "#cdbda6") + circle(84, 73, 4, "#cdbda6"),
  shopping: () => path("M32 44h56l6 46H26Z", "#c23a7a") + line("M46 54V38a14 14 0 0 1 28 0v16", "#ffd0e0", 4) + rect(26, 82, 68, 8, "#8f2458"),
  lodging: () => rect(18, 42, 7, 46, "#8a5a35", 2) + rect(18, 68, 84, 12, "#34788a", 4) + rect(95, 60, 7, 28, "#8a5a35", 2) + rect(27, 54, 24, 14, "#fffaf0", 5) + path("M51 58h36q10 0 10 10H51Z", "#4fa9b8"),
  entertainment: () => path("M28 34h64v24q0 34-32 34t-32-34Z", "#8b5cb8") + line("M42 50q6-7 12 0M66 50q6-7 12 0", "#fff0cd", 4) + path("M44 64q16 20 32 0Z", "#fff0cd"),
  legal_fees: () => rect(57, 28, 6, 60, "#c98f32", 2) + rect(40, 86, 40, 6, "#c98f32", 2) + line("M28 38h64", "#e2ac4a", 4) + line("M30 38 20 64h20L30 38M90 38 80 64h20L90 38", "#ffd98a", 2.4) + path("M18 64h24q-2 12-12 12T18 64ZM78 64h24q-2 12-12 12T78 64Z", "#e2ac4a"),
  debt_repayment: () => rect(30, 26, 52, 66, "#fffaf0", 3) + times(4, (i) => rect(38, 38 + i * 9, 36 - (i % 2) * 10, 3.4, "#a08a92")) + `<g transform="rotate(-16 66 76)">${rect(40, 66, 54, 20, "none", 4, 'stroke="#c8203a" stroke-width="3"')}${words(67, 81, "Paid", 15, "#c8203a")}</g>`,
  business_expenses: () => rect(22, 44, 76, 46, "#7a4a2c", 7) + rect(46, 34, 28, 14, "none", 5, 'stroke="#c98f5a" stroke-width="5"') + rect(22, 62, 76, 5, "#54301a") + rect(54, 57, 12, 14, "#ffd98a", 2),
  business_contracts: () => rect(30, 24, 48, 66, "#fffaf0", 3) + times(5, (i) => rect(38, 34 + i * 8, 32, 3, "#a08a92")) + line("M40 80q8-12 13 0t12-3", "#2d3a8a", 2.4) + `<g transform="rotate(38 84 62)">${rect(80, 36, 8, 44, "#1f3a66", 3)}${path("M80 80h8l-4 11Z", "#ffd98a")}</g>`,
  other: () => rect(24, 40, 72, 48, "#c9b48c", 5) + path("M24 44 60 68l36-24", "none", 'stroke="#8a6a3c" stroke-width="3"') + circle(60, 66, 8, "#b3263e"),
  arcade_voucher: () => `<g transform="rotate(-10 60 60)">${path("M20 42h80v12a8 8 0 0 0 0 14v12H20V68a8 8 0 0 0 0-14Z", "#ffd98a")}${line("M76 44v34", "#a06e23", 2, 'stroke-dasharray="3 6"')}${words(48, 67, "Spin", 19, "#5d2a12")}</g>`,
  welcome: () => path("M34 32h52L60 64Z", "#8ee9df", 'opacity=".55"') + path("M41 41h38L60 64Z", "#ff8f7a") + rect(58, 62, 4, 26, "#f1ebe0") + oval(60, 90, 18, 4, "#f1ebe0") + circle(82, 32, 8, "#7ed08a") + line("M74 24 58 50", "#fff0cd", 3),
  late_checkout_credit: () => circle(60, 58, 34, "#c98f32") + circle(60, 58, 28, "#fffaf0") + line("M60 40v18l14 8", "#3a2348", 4) + circle(60, 58, 3.5, "#c8203a"),
  vip_host_retainer: () => rect(20, 86, 80, 6, "#5d3a12", 3) + times(2, (i) => rect(27 + i * 60, 38, 7, 50, "#e2ac4a", 3) + circle(30.5 + i * 60, 34, 7, "#ffd98a")) + line("M31 46q30 38 59 0", "#a01f3c", 8),
  high_limit_marker: () => `<g transform="rotate(-6 60 60)">${rect(18, 38, 84, 44, "#dcefe0", 4)}${rect(23, 43, 74, 34, "none", 2, 'stroke="#2f7a46" stroke-width="2"')}${words(60, 67, "$10,000", 17, "#1f5c36")}</g>`,
  recovery_spa: () => oval(60, 84, 34, 10, "#3f3a46") + oval(60, 70, 25, 8, "#56505f") + oval(60, 58, 17, 6, "#746c80") + path("M60 48q-14-16 0-26q14 10 0 26M60 48q-20-4-19-16q15-1 19 16M60 48q20-4 19-16q-15-1-19 16", "#ffd0e0"),
};
const BILL_ALIASES = { personal: "dining", legal: "legal_fees", business: "business_expenses", betty_welcome: "welcome", arcade_drink: "welcome" };

/** A picture for a bill or a privilege. */
export const expenseArt = (id) => svg(120, 120, "", (BILLS[id] ?? BILLS[BILL_ALIASES[id]] ?? BILLS.other)());
