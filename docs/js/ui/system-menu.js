/** Options, achievements, controls and credits, opened from any screen. */
import { achievementList } from "../achievements.js";
import { getSetting, reducedMotion, setSetting, touchOnly } from "../settings.js";
import { sfx } from "../sound.js";
import { openModal } from "./dialogs.js";
import { iconSvg } from "./icons.js";
import { el } from "./shell.js";
import { PARODY_DISCLAIMER, REPO_URL } from "./site-credits.js";

const LOOKS = [["modern", "Modern 3D"], ["pixel", "Pixel art"]];
const GRAPHICS = [["auto", "Automatic"], ["low", "Low"], ["medium", "Medium"], ["high", "High"], ["ultra", "Ultra"]];

function row(label, control, hint = "") {
  const id = `opt-${label.toLowerCase().replace(/[^a-z]+/g, "-")}`;
  control.id = id;
  return el("div", { className: "option-row" }, [
    el("label", { for: id }, [label, hint ? el("span", { className: "dim", textContent: hint }) : null]),
    control,
  ]);
}

function slider(key) {
  const input = el("input", { type: "range", min: "0", max: "100", value: String(Math.round(getSetting(key) * 100)) });
  const paint = () => input.style.setProperty("--fill", `${input.value}%`);
  input.oninput = () => { paint(); setSetting(key, Number(input.value) / 100); };
  input.onchange = () => sfx("chip");
  paint();
  return input;
}

function toggle(value, onChange) {
  return el("input", { type: "checkbox", role: "switch", className: "switch", checked: value, onchange: (e) => { onChange(e.target.checked); sfx("click"); } });
}

function select(options, value, onChange) {
  return el("select", { onchange: (e) => onChange(e.target.value) }, options.map(([v, text]) =>
    el("option", { value: String(v), textContent: text, selected: String(v) === String(value) })));
}

/** Shows what is in force: when the device itself asks for less motion, the switch is on and fixed. */
function motionRow() {
  const chosen = getSetting("motion") === "reduced";
  const byDevice = reducedMotion() && !chosen;
  const control = toggle(chosen || byDevice, (v) => setSetting("motion", v ? "reduced" : "auto"));
  control.disabled = byDevice;
  return row("Reduce motion", control, byDevice ? "On, because your device asks for it." : "Shortens spins, deals and camera moves.");
}

function optionsPanel() {
  let graphics = "auto";
  try { graphics = localStorage.getItem("mandalay-graphics") ?? "auto"; } catch { /* storage blocked */ }
  const setGraphics = (value) => {
    // Same key and event as gfx/stage.js, without loading the 3D engine for a menu.
    try { if (value === "auto") localStorage.removeItem("mandalay-graphics"); else localStorage.setItem("mandalay-graphics", value); } catch { /* storage blocked */ }
    window.dispatchEvent(new CustomEvent("mandalay:graphics", { detail: value }));
  };
  let look = "modern";
  try { look = localStorage.getItem("mandalay-look") ?? look; } catch { /* storage blocked */ }
  const setLook = (value) => {
    try { if (value === "modern") localStorage.removeItem("mandalay-look"); else localStorage.setItem("mandalay-look", value); } catch { /* storage blocked */ }
    window.dispatchEvent(new CustomEvent("mandalay:look", { detail: value }));
  };
  const nodes = [
    el("h3", { textContent: "Sound" }),
    row("Mute everything", toggle(getSetting("muted"), (v) => setSetting("muted", v))),
    row("Overall volume", slider("master")),
    row("Music", slider("music")),
    row("Effects", slider("sfx")),
    row("Room ambience", slider("ambience")),
    el("h3", { textContent: "Picture" }),
    row("Graphics quality", select(GRAPHICS, graphics, setGraphics), "Automatic picks a level for your device."),
    row("Resort walk style", select(LOOKS, look, setLook), "Pixel art gives the walk big pixels and a small palette."),
    motionRow(),
    row("Larger text", toggle(getSetting("text") === "large", (v) => setSetting("text", v ? "large" : "normal"))),
    el("h3", { textContent: "At the tables" }),
    row("Game speed", select([[1, "Casino pace"], [1.6, "Brisk"], [3, "Fast"]], getSetting("speed"), (v) => setSetting("speed", Number(v)))),
    row("Strategy hints", toggle(getSetting("hints"), (v) => setSetting("hints", v)), "Suggests the mathematically best play."),
    row("Show odds", toggle(getSetting("odds"), (v) => setSetting("odds", v)), "House edge and chances beside each game."),
    row("Felt", select([["green", "Lagoon green"], ["wine", "Wine"], ["navy", "Midnight"], ["black", "Charcoal"]], getSetting("felt"), (v) => setSetting("felt", v))),
  ];
  if (document.fullscreenEnabled) {
    nodes.push(el("div", { className: "action-bar" }, [el("button", {
      type: "button", className: "btn", textContent: document.fullscreenElement ? "Leave full screen" : "Full screen",
      onclick: (e) => {
        if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {});
        e.target.textContent = document.fullscreenElement ? "Full screen" : "Leave full screen";
      },
    })]));
  }
  return nodes;
}

function achievementsPanel() {
  const list = achievementList();
  const earned = list.filter((a) => a.earnedAt);
  return [
    el("p", { className: "dim", textContent: `${earned.length} of ${list.length} earned in this browser, across every visit and save.` }),
    el("div", { className: "meter", style: `--v:${(earned.length / list.length) * 100}%;margin-bottom:1rem` }, [el("i")]),
    el("ul", { className: "trophies" }, [...earned, ...list.filter((a) => !a.earnedAt)].map((a) => {
      const secret = a.hidden && !a.earnedAt;
      return el("li", { className: `trophy${a.earnedAt ? " is-earned" : ""}` }, [
        el("span", { className: "trophy__icon", innerHTML: iconSvg(a.earnedAt ? "trophy" : "lock") }),
        el("div", {}, [
          el("strong", { textContent: secret ? "Hidden" : a.name }),
          el("p", { className: "dim", textContent: secret ? "Keep playing to find this one." : a.text }),
          a.max && !a.earnedAt ? el("div", { className: "meter", style: `--v:${(a.value / a.max) * 100}%` }, [el("i")]) : null,
          a.max && !a.earnedAt ? el("small", { className: "dim", textContent: `${a.value.toLocaleString()} of ${a.max.toLocaleString()}` }) : null,
        ]),
      ]);
    })),
  ];
}

const KEYS = [
  ["Casino", [["1 to 9", "Choose the numbered option"], ["0 or Esc", "Go back"], ["P", "Players' club phone"], ["O", "Options"]]],
  ["Blackjack", [["H", "Hit"], ["S", "Stand"], ["D", "Double"], ["P", "Split"], ["U", "Surrender"]]],
  ["Walking the resort", [["Arrows or WASD", "Walk"], ["Shift", "Run"], ["E or Enter", "Talk, sit down, open a door"], ["M", "Resort map"], ["C", "Photo mode"], ["T", "Guest card"], ["P", "Players' club phone"], ["Esc or X", "Menu"], ["Click or tap", "Walk there"], ["Gamepad", "Left stick walks, A acts, B backs out, Start opens the menu. In photo mode the right stick turns the camera, a shoulder button makes it slide, the triggers zoom and X saves"]]],
];

const TOUCH = [
  ["Casino", [["Tap", "Choose, bet, deal, spin"], ["Drag", "Scratch a lottery ticket, slide an arcade paddle"], ["Corner button", "Players' club phone"], ["Gear", "Options"]]],
  ["Walking the resort", [["Tap the floor", "Walk there"], ["Tap a person", "Walk over and talk"], ["Arrows", "Step one way"], ["Run", "Hold it to hurry"], ["Talk", "Talk, sit down, open a door"], ["Camera", "Photo mode: drag to turn, two fingers to move and zoom"], ["Gear", "Menu"]]],
];

const controlsPanel = () => (touchOnly() ? TOUCH : KEYS).flatMap(([title, controls]) => [
  el("h3", { textContent: title }),
  el("dl", { className: "keys" }, controls.flatMap(([control, text]) => [el("dt", {}, [touchOnly() ? control : el("kbd", { textContent: control })]), el("dd", { textContent: text })])),
]);

const creditsPanel = () => [
  el("p", { textContent: "A love letter to nights spent at Mandalay Bay and up and down the Strip: the tables, the wave pool, the shark tunnel, the walk back to the elevator at sunrise." }),
  el("p", { textContent: "Every room, person, card, chip and sound is made in code for this project. The games run on tested engines, and the odds you see are worked out from those same engines." }),
  el("p", {}, ["The code is on ", el("a", { href: REPO_URL, target: "_blank", rel: "noopener", textContent: "GitHub" }), ". 3D by three.js. Type is Marcellus, Figtree and Yellowtail."]),
  el("p", { className: "dim", textContent: PARODY_DISCLAIMER }),
  el("p", { className: "dim", textContent: "Play money only. If gambling stops being fun, call or text 1-800-GAMBLER (US), free and confidential." }),
];

const TABS = { options: ["Options", optionsPanel], achievements: ["Achievements", achievementsPanel], controls: ["Controls", controlsPanel], credits: ["Credits", creditsPanel] };

/**
 * @param {{ tab?: keyof typeof TABS, actions?: Array<{ label: string, run: () => void, danger?: boolean }> }} [spec]
 *   actions: buttons for the host's own business, such as saving or leaving
 */
export function openSystemMenu({ tab = "options", actions = [] } = {}) {
  if (document.querySelector(".system-menu")) return null;
  const body = el("div", { role: "tabpanel", id: "system-panel" });
  const tabs = el("div", { className: "tabs", role: "tablist" });
  const show = (id) => {
    body.replaceChildren(...TABS[id][1]());
    for (const button of tabs.children) {
      const on = button.dataset.tab === id;
      button.setAttribute("aria-selected", String(on));
      button.tabIndex = on ? 0 : -1;
    }
    body.setAttribute("aria-labelledby", `system-tab-${id}`);
    body.parentElement?.scrollTo?.(0, 0);
  };
  for (const [id, [label]] of Object.entries(TABS)) {
    tabs.appendChild(el("button", {
      type: "button", role: "tab", id: `system-tab-${id}`, "aria-controls": "system-panel", "data-tab": id, textContent: label,
      onclick: () => { sfx("click"); show(id); },
    }));
  }
  tabs.addEventListener("keydown", (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    const all = [...tabs.children];
    const next = all[(all.indexOf(document.activeElement) + step + all.length) % all.length];
    e.preventDefault();
    next.focus();
    next.click();
  });
  const dialog = openModal({
    title: "The Mandalay Bay",
    className: "system-menu",
    body: [tabs, body],
    actions: actions.map(({ label, run, danger }) => el("button", {
      type: "button", className: `btn${danger ? " danger" : ""}`, textContent: label, onclick: () => { dialog.close(); run(); },
    })),
  });
  show(tab);
  tabs.querySelector("[aria-selected=true]").focus();
  return dialog;
}
