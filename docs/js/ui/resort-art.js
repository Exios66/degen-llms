/** Drawn pictures for the spa, the bank card and the bills. */
import { circle, fade, glow, line, oval, path, rect, svg, times, words } from "./draw.js";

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
