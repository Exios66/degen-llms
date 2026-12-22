/** Each bar's room: the lit back bar, the counter in front of the bartender, and who is pouring. */
import { circle, fade, glow, group, line, oval, path, rect, svg, times } from "./draw.js";
import { skyline } from "./resort-art.js";

const W = 1200;
const H = 640;

/** Bartender, room colours and what they say when you sit down. */
export const BAR_ROOMS = {
  eyecandy: { cast: "mead_maya", name: "Maya", hello: "Band is on in ten. What can I get you?", sign: "Eyecandy", wall: ["#3a1450", "#150722"], glow: "#f7669a", accent: "#34c3bf", wood: ["#b5306f", "#4c1238"], top: "#ffd0e4", decor: "speakers" },
  big_chill: { cast: "strip_vendor_viv", name: "Viv", hello: "Everything here comes with a straw. It is policy.", sign: "Big Chill", wall: ["#1a6a86", "#0a2c44"], glow: "#8be6e4", accent: "#ffd34f", wood: ["#e9f6f4", "#8fb9c4"], top: "#ffffff", decor: "slush" },
  rhythm_riiffs: { cast: "busker_bo", name: "Bo", hello: "I play at nine and pour until then. Sit anywhere.", sign: "Rhythm & Riffs", wall: ["#4a2416", "#1c0c0c"], glow: "#ffb35c", accent: "#ff7a5c", wood: ["#8a4a26", "#3a1b10"], top: "#e0a060", decor: "guitars" },
  betty_bar: { cast: "barkeep_betty", name: "Betty", hello: "There you are. I was about to give your stool away.", sign: "Betty's", wall: ["#4a2032", "#1a0b16"], glow: "#ff8fb4", accent: "#8ee9df", wood: ["#c8324e", "#5e1226"], top: "#ffe0c0", decor: "mirror" },
  skyfall_lounge: { cast: "delano_dana", name: "Dana", hello: "Best table in the city, and you are already at it.", sign: "Skyfall", wall: ["#1a1840", "#0c0a22"], glow: "#8ea2ff", accent: "#ffd98a", wood: ["#33305e", "#15132e"], top: "#aab2ee", decor: "window" },
  velvet_ledger: { cast: "club_bottle_blair", name: "Blair", hello: "Top shelf is up there. So is the ladder. I will do the climbing.", sign: "The Ledger", wall: ["#5a1236", "#1c0616"], glow: "#ff5fa0", accent: "#e2ac4a", wood: ["#7a1c46", "#2c0818"], top: "#f6c8a0", decor: "drapes" },
  pool_beach_club: { cast: "cocktail_cora", name: "Cora", hello: "Sun is out, blender is on. What will it be?", sign: "Beach Club", wall: ["#4aa9d8", "#c9ecec"], glow: "#fff0cd", accent: "#ff7a5c", wood: ["#c98a52", "#7c4a2a"], top: "#ffe2b0", decor: "beach" },
  foundation_room: { cast: "sommelier_sy", name: "Sy", hello: "Good evening. The usual, or shall I choose?", sign: "Foundation Room", wall: ["#2c1a1c", "#0c0709"], glow: "#ffb45c", accent: "#b98a3e", wood: ["#3c2218", "#170c0a"], top: "#c9935a", decor: "lanterns" },
};

const BOTTLES = [
  (t) => path("M-9 0V-52Q-9 -64 -4 -70V-92H4V-70Q9 -64 9 -52V0Z", t) + rect(-4.5, -98, 9, 9, "#e2ac4a", 2) + rect(-9, -42, 18, 22, "#fffaf0", 1, 'opacity=".8"'),
  (t) => path("M-13 0V-44Q-13 -54 -5 -58V-80H5V-58Q13 -54 13 -44V0Z", t) + rect(-5.5, -87, 11, 9, "#2a1a1a", 2) + rect(-13, -36, 26, 18, "#ffe0a0", 1, 'opacity=".8"'),
  (t) => path("M-7 0V-66L-3.500 -76V-100H3.500V-76L7 -66V0Z", t) + rect(-4, -104, 8, 7, "#fff0cd", 2) + rect(-7, -50, 14, 24, "#fffaf0", 1, 'opacity=".7"'),
  (t) => circle(0, -23, 22, t) + rect(-5, -66, 10, 24, t) + rect(-6, -74, 12, 10, "#e2ac4a", 3) + rect(-13, -31, 26, 14, "#fffaf0", 2, 'opacity=".75"'),
  (t) => path("M-11 0L-14 -40L-5 -56V-72H5V-56L14 -40L11 0Z", t) + rect(-5.500, -79, 11, 9, "#fffaf0", 2) + line("M-8 -10L-10 -38M0 -6V-44M8 -10L10 -38", "#fff", 1.6, 'opacity=".4"'),
];
const TINTS = ["#5a9a6a", "#c97a2a", "#d9e8ee", "#b8323e", "#e8b84a", "#4a7ac4", "#7a4aa8", "#e88a5a"];

const shelf = (x, y, w, room, seed) => rect(x, y - 118, w, 118, room.glow, 0, 'opacity=".12"') + times(Math.floor(w / 36), (i) => {
  const k = (i * 7 + seed * 5) % BOTTLES.length;
  return `<g transform="translate(${x + 21 + i * 36} ${y})">${BOTTLES[k](TINTS[(i * 5 + seed * 3) % TINTS.length])}<path d="M-5 -8V-40" stroke="#fff" stroke-width="2.4" opacity=".45" stroke-linecap="round"/></g>`;
}) + rect(x - 8, y, w + 16, 9, room.top, 3) + rect(x - 8, y + 9, w + 16, 16, "url(#br-under)");

const DECOR = {
  speakers: () => [70, 1130].map((x) => rect(x - 52, 250, 104, 210, "#170a24", 10) + circle(x, 316, 30, "#37204c") + circle(x, 316, 13, "#0f0618") + circle(x, 404, 40, "#37204c") + circle(x, 404, 17, "#0f0618")).join("") + times(3, (i) => path(`M${360 + i * 240} 0h40l${-90 + i * 90} 420h-150Z`, ["#f7669a", "#ffd34f", "#34c3bf"][i], 'opacity=".12"')),
  slush: () => [[90, "#ff6a80"], [1110, "#8bd05a"]].map(([x, tone]) => rect(x - 62, 220, 124, 130, tone, 16) + path(`M${x - 62} 262q30 -22 62 0t62 0V350H${x - 62}Z`, "#fff", 'opacity=".35"') + rect(x - 62, 220, 124, 130, "none", 16, 'stroke="#fff" stroke-width="5" opacity=".8"') + rect(x - 70, 350, 140, 80, "#dfe9ee", 8) + rect(x - 14, 370, 28, 20, "#33475a", 4) + circle(x, 402, 8, tone)).join(""),
  guitars: () => [[84, -8, "#c8323e"], [1116, 8, "#2f8f8a"]].map(([x, turn, tone]) => `<g transform="translate(${x} 330) rotate(${turn})">${rect(-7, -170, 14, 160, "#6b3a1c")}${rect(-12, -196, 24, 34, "#2a1610", 5)}${path("M0 -30Q-44 -40 -40 0Q-38 18 -50 40Q-58 96 0 98Q58 96 50 40Q38 18 40 0Q44 -40 0 -30Z", tone)}${circle(0, 34, 15, "#1c0c0c")}${line("M-3 -170V70M3 -170V70", "#f6e6c0", 1.6)}</g>`).join(""),
  mirror: () => [84, 1116].map((x) => circle(x, 290, 62, "#e2ac4a") + circle(x, 290, 54, "#5a2a44") + path(`M${x - 34} 314L${x + 14} 252M${x - 14} 326L${x + 34} 266`, "none", 'stroke="#fff" stroke-width="8" opacity=".25" stroke-linecap="round"')).join(""),
  window: () => "",
  drapes: () => [0, 1].map((side) => `<g transform="translate(${side ? 1200 : 0} 0) scale(${side ? -1 : 1} 1)">${path("M0 0H190Q160 220 70 300Q40 330 56 470H0Z", "#a01f4c")}${times(5, (i) => line(`M${26 + i * 34} 0Q${20 + i * 28} 200 ${12 + i * 12} 330`, "#5c0f2c", 6, 'opacity=".5"'))}${oval(64, 312, 34, 12, "#e2ac4a")}</g>`).join(""),
  beach: () => rect(0, 250, W, 90, "#35b6c8") + rect(0, 330, W, 160, "#f0d49a") + times(14, (i) => line(`M${i * 92} ${268 + (i % 4) * 15}q16 -6 32 0t32 0`, "#e9fbf7", 3, 'opacity=".7"')) + [70, 1130].map((x, i) => `<g transform="translate(${x} 470) scale(${i ? -1 : 1} 1)">${path("M-10 0Q-4 -130 26 -250H40Q14 -130 12 0Z", "#8a5a35")}${[-170, -140, -108, -76, -44, -12].map((a) => `<path d="M34 -250q60 -46 128 -2q-68 -18 -128 2" fill="#2f9168" transform="rotate(${a} 34 -250)"/>`).join("")}</g>`).join(""),
  lanterns: () => [80, 200, 1000, 1120].map((x, i) => line(`M${x} 0V${110 + (i % 2) * 50}`, "#b98a3e", 3) + circle(x, 150 + (i % 2) * 50, 74, "url(#br-lamp)") + path(`M${x - 24} ${120 + (i % 2) * 50}h48l-8 62h-32Z`, "#ffca7a", 'opacity=".9"') + line(`M${x - 24} ${120 + (i % 2) * 50}h48M${x - 16} ${182 + (i % 2) * 50}h32`, "#7a5420", 5)).join(""),
};

const signLength = (text) => 70 + text.length * 25;

/** Everything behind the bartender. */
export function barBack(id) {
  const room = BAR_ROOMS[id];
  const view = room.decor === "window" ? skyline(3, "br-sky") : null;
  const outside = view ? `<g transform="translate(-20 -20) scale(2.066 1.72)">${view.art}</g>${times(6, (i) => rect(i * 238 - 6, 0, 12, 480, "#0c0a22"))}${rect(0, 470, W, 16, "#0c0a22")}` : "";
  const width = signLength(room.sign);
  const shelves = view
    ? shelf(300, 330, 600, room, 2) + shelf(300, 460, 600, room, 5)
    : shelf(190, 250, 820, room, 1) + shelf(190, 372, 820, room, 4) + shelf(190, 492, 820, room, 6);
  return svg(W, H, fade("br-wall", ...room.wall) + glow("br-glow", room.glow, 0.75) + glow("br-lamp", room.glow, 0.7) + `<linearGradient id="br-under" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${room.glow}" stop-opacity=".7"/><stop offset="1" stop-color="${room.glow}" stop-opacity="0"/></linearGradient>` + (view?.defs ?? ""),
    rect(0, 0, W, H, "url(#br-wall)") + outside + DECOR[room.decor]() + oval(600, 270, 560, 300, "url(#br-glow)", 'opacity=".6"')
    + (view ? rect(286, 196, 628, 300, "#0c0a22", 12, 'opacity=".72"') : rect(176, 118, 848, 400, "#0a0410", 16, 'opacity=".45"')) + shelves
    + rect(600 - width / 2, 36, width, 78, "#0a0410", 39, 'opacity=".72"') + rect(600 - width / 2, 36, width, 78, "none", 39, `stroke="${room.accent}" stroke-width="3.500"`)
    + `<text x="600" y="92" font-size="54" text-anchor="middle" font-family="Yellowtail, cursive" fill="#fff" stroke="${room.glow}" stroke-width="1.500" style="filter:drop-shadow(0 0 9px ${room.glow})">${room.sign.replace("&", "&amp;")}</text>`);
}

/** The counter, in front of the bartender. */
export function barCounter(id) {
  const room = BAR_ROOMS[id];
  return svg(W, H, fade("br-front", ...room.wood) + fade("br-top", "#fff", room.top) + glow("br-pool", room.glow, 0.55),
    rect(0, 506, W, 134, "url(#br-front)") + times(15, (i) => rect(i * 84 - 10, 530, 42, 110, "#fff", 0, 'opacity=".09"')) + rect(0, 482, W, 30, room.top) + rect(0, 482, W, 7, "#fff", 0, 'opacity=".55"') + rect(0, 512, W, 9, "#000", 0, 'opacity=".25"')
    + oval(600, 494, 210, 13, "#fff", 'opacity=".3"') + oval(600, 560, 420, 80, "url(#br-pool)", 'opacity=".5"')
    + group(oval(196, 484, 42, 7, "#000", 'opacity=".25"') + path("M162 440h68l-9 44h-50Z", "#cdd6de") + times(5, (i) => rect(166 + i * 12, 428 + (i % 2) * 5, 15, 15, "#f4fcff", 3, 'opacity=".9"')))
    + group(oval(1006, 484, 46, 7, "#000", 'opacity=".25"') + rect(976, 414, 22, 70, "#c4ccd6", 6) + path("M976 420q11 -30 22 0Z", "#e9eef4") + rect(1006, 440, 42, 44, room.accent, 6) + times(4, (i) => line(`M${1012 + i * 10} 440l${-6 + i * 5} -26`, i % 2 ? "#5fae3a" : "#f3c62c", 6))));
}
