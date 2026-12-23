/** What the members' phone draws: status emblems, home screen icons, the room key and portraits. */
import { circle, fade, glow, group, line, path, rect, svg, times, words } from "./ui/draw.js";
import { el } from "./ui/shell.js";
import { paintCast } from "./ui/resort-kit.js";

/** Metal and ink for each status. */
export const TIER_TONES = {
  sapphire: { light: "#7fb4f0", mid: "#2f62b8", dark: "#142a62", ink: "#ffffff" },
  pearl: { light: "#ffffff", mid: "#e2d6de", dark: "#b9a3b4", ink: "#3a2436" },
  gold: { light: "#ffe9ae", mid: "#e0a63c", dark: "#9a6416", ink: "#2c1806" },
  platinum: { light: "#f4f8fb", mid: "#aebccb", dark: "#61728a", ink: "#172230" },
  noir: { light: "#5a4a68", mid: "#231a2c", dark: "#0a070e", ink: "#ffe2a4" },
  chairman: { light: "#ff9ab8", mid: "#a01f4c", dark: "#4c0a26", ink: "#ffe9b8" },
};

/** The club's mark: a chip with the bay's rising sun. */
export function emblem(tierId, size = 64) {
  const tone = TIER_TONES[tierId] ?? TIER_TONES.sapphire;
  return svg(size, size, fade(`pe-${tierId}`, tone.light, tone.mid, tone.dark), group(
    circle(32, 32, 30, `url(#pe-${tierId})`) + times(8, (i) => `<rect x="28" y="2.500" width="8" height="7" rx="1.500" fill="${tone.ink}" opacity=".85" transform="rotate(${i * 45} 32 32)"/>`)
    + circle(32, 32, 20, "none", `stroke="${tone.ink}" stroke-width="1.600"`) + path("M20 36a12 12 0 0 1 24 0Z", tone.ink) + times(5, (i) => `<path d="M32 21V16.500" stroke="${tone.ink}" stroke-width="2.200" stroke-linecap="round" transform="rotate(${-56 + i * 28} 32 36)"/>`) + line("M19 40.500h26M23 44.500h18", tone.ink, 2),
    `transform="scale(${size / 64})"`,
  ));
}

const APPS = {
  comps: ["#ffcf6a", "#d8791f", path("M14 25h36v8a5 5 0 0 0 0 10v7H14v-7a5 5 0 0 0 0-10Z", "#fff") + line("M37 27v21", "#d8791f", 2.4, 'stroke-dasharray="3 3.500"') + path("M25 30l2.200 4.700 5 .5-3.800 3.400 1.200 5-4.600-2.700-4.600 2.700 1.200-5-3.800-3.400 5-.5Z", "#e08a26")],
  offers: ["#5fd0c4", "#14786f", path("M31 14h17v17L30 49 13 32Z", "#fff") + circle(41, 21, 3.4, "#14786f") + line("M25 33l9 5M31 27l-4 14", "#14786f", 2.8)],
  perks: ["#e88ab8", "#8c2a62", path("M14 44l-3-22 11 8 10-14 10 14 11-8-3 22Z", "#fff") + rect(14, 46, 36, 5, "#fff", 2) + circle(32, 36, 3.6, "#c04a86")],
};
/** @param {"comps" | "offers" | "perks"} id */
export const appIcon = (id) => svg(64, 64, fade(`pa-${id}`, APPS[id][0], APPS[id][1]), rect(0, 0, 64, 64, `url(#pa-${id})`, 16) + APPS[id][2]);

export const phoneGlyph = () => svg(40, 40, fade("pg-screen", "#ffcf8a", "#c8507a", "#4a1c5a"),
  rect(10, 2, 20, 36, "#1a0f20", 5) + rect(11.5, 3.5, 17, 33, "url(#pg-screen)", 3.6) + rect(17, 5.2, 6, 1.8, "#1a0f20", 1) + path("M14 24a6 6 0 0 1 12 0Z", "#fff6e2") + times(5, (i) => `<path d="M20 15.500V13" stroke="#fff6e2" stroke-width="1.600" stroke-linecap="round" transform="rotate(${-56 + i * 28} 20 24)"/>`) + line("M14 27h12M16 30h8", "#fff6e2", 1.5));

/** A handset, for calls. */
export const handset = () => svg(24, 24, "", path("M6.600 3.200l3 .6 1.200 4.200-2.200 1.900a12 12 0 0 0 5.500 5.500l1.900-2.200 4.200 1.200.6 3a2.600 2.600 0 0 1-2.700 3.100C10.200 20.100 3.900 13.800 3.500 5.900a2.600 2.600 0 0 1 3.100-2.700Z", "currentColor"));

/** The tab bar's own icons. */
const TAB_SHAPES = {
  home: "M4 11l8-7 8 7v8.500a1 1 0 0 1-1 1h-4.500V15h-5v5.500H5a1 1 0 0 1-1-1Z",
  connect: "M4 5.500h16v11h-8.500L7 20.500v-4H4ZM8 9.500h8M8 12.700h5",
  reservation: "M8.500 15.500a4.500 4.500 0 1 1 4.200-6.200L20.500 9.500v3h-2.300v2.600h-3v-2.600h-2.300a4.500 4.500 0 0 1-4.400 3ZM8 11h.1",
  inbox: "M3.500 6h17v12.500h-17ZM3.500 6.500l8.500 7 8.500-7",
  card: "M3 6h18v12.500H3ZM3 10h18M6.500 14.800h4",
};
/** @param {"home" | "connect" | "reservation" | "inbox" | "card"} id */
export const tabIcon = (id) => svg(24, 24, "", line(TAB_SHAPES[id], "currentColor", 1.700));

/** The room key, lit when it works. */
export const roomKey = (number, live) => svg(300, 176, fade("pk-card", live ? "#ffe2a0" : "#8a7a88", live ? "#d8923a" : "#54465a", live ? "#a04a2e" : "#2f2436") + glow("pk-glow", "#fff3c8", 0.7),
  rect(0, 0, 300, 176, "url(#pk-card)", 20) + circle(238, 44, 92, "url(#pk-glow)", live ? "" : 'opacity=".2"')
  + path("M0 132Q60 112 120 130T240 128T300 122V176H0Z", "#2a1230", 'opacity=".35"') + path("M0 148Q70 130 150 148T300 142V176H0Z", "#2a1230", 'opacity=".45"')
  + `<g transform="translate(238 74)">${path("M-34 0a34 34 0 0 1 68 0Z", "#fff6e2", 'opacity=".95"')}${times(7, (i) => `<path d="M0 -44V-56" stroke="#fff6e2" stroke-width="5" stroke-linecap="round" transform="rotate(${-72 + i * 24})"/>`)}</g>`
  + words(24, 78, String(number), 46, "#fff", 'style="text-anchor:start"') + times(3, (i) => line(`M${28 + i * 10} ${120 - i * 5}q10 10 0 ${20 + i * 10}`, "#fff", 3.4, `opacity="${live ? 0.95 : 0.35}"`)));

const INITIALS = { pete_bookie: ["P", "#2f7a5a"], attorney_brief: ["HB", "#7a4a22"], rideshare_driver: ["S", "#c84a80"] };

/** A contact's face, painted once and kept. */
export function contactFace(contact, name) {
  const face = el("span", { className: "phone-face", "aria-hidden": "true" });
  if (contact.cast) {
    const canvas = el("canvas", { width: "144", height: "144" });
    paintCast(canvas, contact.cast, { frame: "face" });
    face.append(canvas);
  } else {
    const [letters, tone] = INITIALS[contact.id] ?? [name.trim().slice(0, 1), "#6a4a7a"];
    face.style.background = tone;
    face.textContent = letters;
  }
  return face;
}
