/** The three dining rooms, seen from your chair, and who looks after the table. */
import { circle, fade, glow, group, line, oval, path, rect, svg, times } from "./draw.js";

const W = 1200;
const H = 640;

export const DINING_ROOMS = {
  aureole: { cast: "herald_henry", name: "Henry", hello: "Good evening. The tower has just finished choosing something for you.", wall: ["#2c1530", "#160a1c"], glow: "#ffcf8a", cloth: ["#fffaf2", "#d8c8c0"], band: "#7a1c46" },
  border_grill: { cast: "cab_line_carl", name: "Carl", hello: "Best seat in the place. If a flamingo asks, you did not see me.", wall: ["#e8894a", "#a8432e"], glow: "#ffe2a0", cloth: ["#fff6e4", "#e8cfa8"], band: "#1f8f8a" },
  stripsteak: { cast: "valet_vic", name: "Vic", hello: "The fire is hot and the kitchen is showing off. What will it be?", wall: ["#3a1c14", "#150a08"], glow: "#ff9a4a", cloth: ["#4a2c20", "#241310"], band: "#e2ac4a" },
};

const ROOM = {
  aureole: () => group(rect(400, 0, 400, 520, "#0f1a2e") + rect(400, 0, 400, 520, "url(#dr-tower)")
    + times(7, (r) => rect(400, 62 + r * 66, 400, 5, "#e2ac4a", 0, 'opacity=".85"') + times(16, (i) => `<g transform="translate(${418 + i * 24.4} ${62 + r * 66})">${rect(-5, -34, 10, 34, ["#5a1024", "#24503a", "#7a5a1c", "#401030"][(i * 3 + r) % 4], 3)}${rect(-2, -46, 4, 14, "#c9963f", 1)}</g>`)) + times(3, (i) => rect(396 + i * 200, 0, 8, 520, "#c9963f"))
    + `<g transform="translate(690 190)">${line("M0 -190V-24", "#fff", 1.6, 'opacity=".7"')}${circle(0, -14, 13, "#8a5a3c")}${path("M-13 -18q0 -14 13 -14t13 14q-6 -6 -13 -6t-13 6Z", "#2a1410")}${path("M-13 0q13 -8 26 0l4 40h-34Z", "#1a1420")}${line("M-10 8l-26 -12M10 8l22 -20", "#1a1420", 8)}${line("M-8 40l-6 34M8 40l12 30", "#1a1420", 9)}${path("M-12 4q-46 -34 -54 6q20 -4 24 8q12 -8 30 2ZM12 4q46 -34 54 6q-20 -4 -24 8q-12 -8 -30 2Z", "#fff6e6", 'opacity=".92"')}${rect(30, -34, 9, 24, "#5a1024", 3)}</g>`)
    + [120, 270, 930, 1080].map((x) => rect(x - 52, 60, 104, 380, "#3c1c42", 52) + rect(x - 52, 60, 104, 380, "none", 52, 'stroke="#c9963f" stroke-width="4"') + circle(x, 190, 92, "url(#dr-lamp)") + path(`M${x - 18} 176h36l-7 34h-22Z`, "#ffe0a8") + line(`M${x} 210v26`, "#c9963f", 4)).join(""),
  border_grill: () => rect(150, 50, 900, 380, "#7fd3ea") + circle(880, 124, 46, "#fff0b8") + rect(150, 230, 900, 90, "#28a5bd") + rect(150, 304, 900, 126, "#f0d49a") + path("M150 372q220 -60 450 -14t450 -20v60q-220 40 -450 10t-450 28Z", "#4cc6d6") + times(9, (i) => line(`M${200 + i * 96} ${376 + (i % 3) * 9}q18 -7 36 0`, "#e9fbf7", 4))
    + [[300, 384, "#ff7a5c"], [760, 380, "#ffd34f"]].map(([x, y, tone]) => oval(x, y, 38, 13, tone) + oval(x, y - 2, 19, 6, "#4cc6d6") + circle(x + 4, y - 16, 10, "#a8683f")).join("")
    + [[230, 1], [980, -1]].map(([x, s]) => `<g transform="translate(${x} 400) scale(${s} 1)">${path("M-9 0Q-2 -120 24 -210H38Q12 -120 11 0Z", "#8a5a35")}${[-166, -138, -108, -76, -44, -12].map((a) => `<path d="M31 -210q50 -40 108 -2q-58 -14 -108 2" fill="#2f9168" transform="rotate(${a} 31 -210)"/>`).join("")}</g>`).join("")
    + times(4, (i) => rect(138 + i * 300, 40, 24, 404, "#7c2f20")) + rect(120, 30, 960, 26, "#7c2f20") + rect(120, 424, 960, 26, "#7c2f20")
    + line("M0 14Q300 74 600 24T1200 14", "#5a1f14", 3) + times(16, (i) => path(`M${20 + i * 76} ${26 + Math.sin(i * 0.8) * 15}h58v44l-29 -11 -29 11Z`, ["#f7669a", "#ffd34f", "#34c3bf", "#ff8a3d"][i % 4]))
    + times(10, (i) => rect(i * 124 - 4, 462, 116, 60, i % 2 ? "#1f8f8a" : "#f6e2b8") + path(`M${i * 124 + 54} 468l26 24 -26 24 -26 -24Z`, i % 2 ? "#f6e2b8" : "#d8402a")),
  stripsteak: () => times(12, (i) => rect(i * 102, 0, 98, 520, i % 2 ? "#4a2418" : "#3f1e14")) + rect(330, 80, 540, 330, "#1c0d09", 14) + rect(350, 100, 500, 220, "#0c0504", 8) + circle(600, 300, 260, "url(#dr-fire)")
    + times(11, (i) => { const x = 384 + i * 43; const h = 66 + ((i * 37) % 62); return path(`M${x - 22} 320q-4 ${-h * 0.5} 20 ${-h}q-2 ${h * 0.35} 14 ${h * 0.45}q12 -10 8 -26q22 40 4 ${h * 0.82 - 0}Z`, i % 2 ? "#ff8a2e" : "#ffc04a", 'opacity=".95"'); }) + rect(350, 306, 500, 14, "#ff5a1f", 0, 'opacity=".8"') + times(18, (i) => rect(360 + i * 28, 288, 5, 34, "#2a2224")) + rect(350, 286, 500, 7, "#4a4246")
    + times(5, (i) => `<g transform="translate(${420 + i * 90} 292)">${path("M-30 0q-4 -20 26 -20t34 14q0 8 -20 8t-40 -2Z", "#8a3a20")}${line("M-14 -14l-6 12M2 -16l-6 14M16 -13l-6 11", "#3a120a", 3)}</g>`) + rect(330, 330, 540, 24, "#c9963f", 4)
    + [130, 1070].map((x) => rect(x - 90, 250, 180, 240, "#7a1c1c", 40) + times(3, (i) => line(`M${x - 48 + i * 48} 268V470`, "#54100f", 6)) + circle(x, 150, 96, "url(#dr-lamp)") + path(`M${x - 40} 150q0 -44 40 -44t40 44Z`, "#c9963f") + oval(x, 150, 40, 8, "#ffe0a8") + line(`M${x} 0V106`, "#c9963f", 4)).join(""),
};

/** The room behind the waiter. */
export function diningRoom(id) {
  const room = DINING_ROOMS[id];
  return svg(W, H, fade("dr-wall", ...room.wall) + glow("dr-lamp", room.glow, 0.8) + glow("dr-fire", "#ff7a2e", 0.75) + fade("dr-tower", "#ffe0a8", "#0f1a2e").replace("/>", ' stop-opacity=".45"/>').replace(/(offset="1.00"[^/]*)\/>/, '$1 stop-opacity="0"/>'), rect(0, 0, W, H, "url(#dr-wall)") + ROOM[id]());
}

/** Your table, in front of the waiter. */
export function diningTable(id) {
  const room = DINING_ROOMS[id];
  const fork = (x) => line(`M${x} 540V606`, "#c4ccd6", 6) + line(`M${x - 8} 506v22q0 12 8 12t8 -12v-22M${x} 506v30`, "#c4ccd6", 3.4);
  const knife = (x) => line(`M${x} 556V606`, "#c4ccd6", 7) + path(`M${x - 3} 556V502q12 10 10 54Z`, "#e4eaf0");
  return svg(W, H, fade("dt-cloth", ...room.cloth) + glow("dt-pool", room.glow, 0.5),
    path("M60 470H1140L1230 640H-30Z", "url(#dt-cloth)") + path("M60 470H1140L1146 482H54Z", "#fff", 'opacity=".5"') + path("M6 572H1194L1204 590H-4Z", room.band, 'opacity=".85"') + oval(600, 560, 460, 90, "url(#dt-pool)")
    + fork(388) + fork(362) + knife(806)
    + group(circle(250, 462, 70, "url(#dt-pool)") + oval(250, 512, 26, 8, "#000", 'opacity=".25"') + path("M226 462h48l-5 48h-38Z", "#fff", 'opacity=".35"') + rect(238, 480, 24, 28, "#fff3d8", 3) + path("M250 480q-10 -14 0 -28q10 14 0 28Z", "#ffb52e"))
    + group(oval(1010, 530, 60, 15, "#000", 'opacity=".2"') + path("M960 526l22 -46h56l22 46q-50 14 -100 0Z", "#fffdf8") + line("M982 480l8 44M1038 480l-8 44M1010 480v48", "#d8ccc0", 3)));
}
