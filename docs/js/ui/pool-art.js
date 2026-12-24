/** The pool deck's game scenes: moving parts laid over the stills. Every scene is 1200 by 800. */
import { circle, fade, glow, group, line, oval, path, rect, svg, times } from "./draw.js";
import { setArt } from "./venue-sets.js";

const W = 1200;
const H = 800;

const image = (id, x, y, w, h, extra = "") => `<image href="${setArt(id)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"${extra ? ` ${extra}` : ""}/>`;

/** The still for each part of the deck, and what moves over it. */
export const POOL_SETS = {
  wave_pool: ["pool-wave", "water"], hot_tubs: ["pool-hot_tubs", "steam"], cabanas: ["pool-cabanas", "fire"],
  shark_reef: ["pool-reef", "water"], beach_club: ["pool-beach_club", "neon"], beach_rave: ["pool-beach_rave", "stage"],
};

/** Where the tip of each peg is in the still. */
const PEG_SPOTS = [{ x: 280, y: 515 }, { x: 600, y: 235 }, { x: 908, y: 272 }];

/** Over the ring toss: `.ring-target` marks the chosen peg. */
export const ringScene = () => svg(W, H, glow("rt-pick", "#ffe9b0", 0.6),
  PEG_SPOTS.map(({ x, y }, i) => group(circle(0, 0, 84, "url(#rt-pick)") + group(path("M-20 -74H20L0 -44Z", "#ffd98a", 'stroke="#3a1a10" stroke-width="3" stroke-linejoin="round"'), 'class="ring-arrow"'), `class="ring-target" data-target="${i}" transform="translate(${x} ${y})"`)).join(""));

const FISH_BOX = { jellyfish: [-140, -205, 280, 410] };

/** One animal, facing right, about 340 wide with (0, 0) at its middle. */
export const fishArt = (id) => image(id, ...(FISH_BOX[id] ?? [-180, -109, 360, 218]));

/** An album photo, or the shape of an animal still to be found. */
export const fishPicture = (id, found = true) => svg(360, 260, fade("fp-sea", "#3fb6cc", "#0c4a78"),
  rect(0, 0, 360, 260, "url(#fp-sea)") + group(fishArt(id), `transform="translate(180 130) scale(${id === "jellyfish" ? 0.58 : 0.92})"${found ? "" : ' style="filter:brightness(0) opacity(.45)"'}`));

/** Over the still of the big tank. Animals go in `.reef-life`; those and the bubbles are moved by the game. */
export function reefScene() {
  return svg(W, H, fade("rf-deep", "#0a3a66", "#08244a"),
    rect(0, 0, W, H, "url(#rf-deep)", 0, 'opacity=".22"') + `<g class="reef-life"></g>`
    + times(18, () => `<g class="reef-bubble" opacity="0">${circle(0, 0, 10, "#e9fbff", 'fill-opacity=".1" stroke="#e9fbff" stroke-width="2.4" stroke-opacity=".6"')}${circle(-3.6, -3.8, 2.2, "#fff", 'opacity=".75"')}</g>`));
}

const LAMPS = [74, 284, 494, 704, 914, 1124];
const BEAMS = ["#f7669a", "#34c3bf", "#9a7bff", "#ffd34f"];

/** Over the still of the rave. `.rave-beam` and `.rave-floor` flare in time with the pads. */
export function raveScene() {
  return svg(W, H, BEAMS.map((tone, i) => `<linearGradient id="rv-${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tone}" stop-opacity=".85"/><stop offset="1" stop-color="${tone}" stop-opacity="0"/></linearGradient>`).join(""),
    LAMPS.map((x, i) => path(`M${x - 8} 146h16l${120 - i * 26} 520h-190Z`, `url(#rv-${i % BEAMS.length})`, `class="rave-beam" style="--turn:${[7, -6, 9, -8, 6, -9][i]}deg;transform-origin:${x}px 146px;animation-delay:${(-i * 1.7).toFixed(1)}s;animation-duration:${[7.3, 9.1, 6.1, 8.3, 9.7, 6.7][i]}s"`)).join("")
    + path("M170 566H1030L1112 682H88Z", "#fff", 'class="rave-floor"') + line("M170 566H1030L1112 682H88Z", "#fff", 4, 'class="rave-floor"'));
}
