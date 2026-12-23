/** The pool deck's game scenes: moving parts laid over the stills. Every scene is 1200 by 800. */
import { circle, fade, glow, group, line, oval, path, rect, svg, times } from "./draw.js";
import { setArt } from "./venue-sets.js";

const W = 1200;
const H = 800;

const image = (id, x, y, w, h, extra = "") => `<image href="${setArt(id)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"${extra ? ` ${extra}` : ""}/>`;
const still = (id) => image(id, 0, 0, W, H);

/** The still for each part of the deck, and what moves over it. */
export const POOL_SETS = {
  wave_pool: ["pool-wave", "water"], hot_tubs: ["pool-hot_tubs", "steam"], cabanas: ["pool-cabanas", "fire"],
  shark_reef: ["pool-reef", "water"], beach_club: ["pool-beach_club", "neon"], beach_rave: ["pool-beach_rave", "stage"],
};

/** The wave machine. `.wave-crest` and `.wave-rider` stand on their waterline and are moved by the game; `.wave-ripple` stays where the rider floats. */
export function waveScene() {
  return svg(W, H, glow("wv-shade", "#04304a", 0.6),
    still("pool-wave")
    + group(oval(0, 4, 640, 30, "url(#wv-shade)") + image("breaker", -750, -385, 1500, 460), 'class="wave-crest"')
    + group(oval(0, 0, 150, 30, "url(#wv-shade)") + oval(0, -6, 118, 21, "none", 'stroke="#eafffb" stroke-width="5" opacity=".55"'), 'class="wave-ripple" transform="translate(600 706)"')
    + group(image("rider", -140, -268, 280, 280), 'class="wave-rider"'));
}

/** Where a thrown ring settles on each peg: tip of the peg, ring size there, and how far it slides down. */
const RING_SPOTS = [{ x: 280, y: 515, scale: 1.45, drop: 62 }, { x: 600, y: 235, scale: 0.98, drop: 44 }, { x: 908, y: 272, scale: 1.12, drop: 96 }];
export const ringSpot = (index) => RING_SPOTS[index];

/** The ring toss. `.ring-target` marks the chosen peg, `.ring-fly` is thrown by the game. */
export function ringScene() {
  return svg(W, H, glow("rt-pick", "#ffe9b0", 0.6) + '<clipPath id="rt-hung"><path clip-rule="evenodd" d="M-130 -65H130V65H-130ZM-7 -65V4H7V-65Z"/></clipPath>',
    still("pool-ring")
    + RING_SPOTS.map(({ x, y }, i) => group(circle(0, 0, 84, "url(#rt-pick)") + group(path("M-20 -74H20L0 -44Z", "#ffd98a", 'stroke="#3a1a10" stroke-width="3" stroke-linejoin="round"'), 'class="ring-arrow"'), `class="ring-target" data-target="${i}" transform="translate(${x} ${y})"`)).join("")
    + group(group(image("ring", -130, -65, 260, 130), 'class="ring-whole"') + group(image("ring", -130, -65, 260, 130), 'class="ring-hung" clip-path="url(#rt-hung)"'), 'class="ring-fly" opacity="0"'));
}

const FISH_BOX = { jellyfish: [-140, -205, 280, 410] };

/** One animal, facing right, about 340 wide with (0, 0) at its middle. */
export const fishArt = (id) => image(id, ...(FISH_BOX[id] ?? [-180, -109, 360, 218]));

/** An album photo, or the shape of an animal still to be found. */
export const fishPicture = (id, found = true) => svg(360, 260, fade("fp-sea", "#3fb6cc", "#0c4a78"),
  rect(0, 0, 360, 260, "url(#fp-sea)") + group(fishArt(id), `transform="translate(180 130) scale(${id === "jellyfish" ? 0.58 : 0.92})"${found ? "" : ' style="filter:brightness(0) opacity(.45)"'}`));

/** The big tank. Animals go in `.reef-life`, drawn by the game. */
export function reefScene() {
  return svg(W, H, fade("rf-deep", "#0a3a66", "#08244a"),
    still("pool-reef") + rect(0, 0, W, H, "url(#rf-deep)", 0, 'opacity=".22"') + `<g class="reef-life"></g>`
    + times(16, (i) => circle(60 + ((i * 331) % 1080), 820, 4 + (i % 4) * 2, "none", `class="reef-bubble" stroke="#e9fbff" stroke-width="2" opacity=".6" style="animation-delay:${(-i * 1.37).toFixed(2)}s;animation-duration:${7 + (i % 5) * 1.6}s"`)));
}

const LAMPS = [74, 284, 494, 704, 914, 1124];
const BEAMS = ["#f7669a", "#34c3bf", "#9a7bff", "#ffd34f"];

/** The rave. `.rave-beam` and `.rave-floor` flare in time with the pads. */
export function raveScene() {
  return svg(W, H, BEAMS.map((tone, i) => `<linearGradient id="rv-${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tone}" stop-opacity=".85"/><stop offset="1" stop-color="${tone}" stop-opacity="0"/></linearGradient>`).join(""),
    still("pool-beach_rave")
    + LAMPS.map((x, i) => path(`M${x - 8} 146h16l${120 - i * 26} 520h-190Z`, `url(#rv-${i % BEAMS.length})`, `class="rave-beam" style="--turn:${i % 2 ? -7 : 7}deg;transform-origin:${x}px 146px;animation-delay:${-i * 0.9}s"`)).join("")
    + path("M170 566H1030L1112 682H88Z", "#fff", 'class="rave-floor"') + line("M170 566H1030L1112 682H88Z", "#fff", 4, 'class="rave-floor"'));
}
