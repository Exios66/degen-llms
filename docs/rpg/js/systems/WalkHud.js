/** What stays on screen while you walk: chips, the clock, shortcuts and the next thing to do. */
import { fmtChips } from "../../../js/core.js";
import { iconSvg } from "../../../js/ui/icons.js";
import { el } from "../../../js/ui/shell.js";
import { getWorldCycleState, timeText } from "../../../js/world-cycle.js";
import { roomName, routeBetween } from "./RoomGraph.js";

const huds = new WeakMap();

/** A fortune in few enough letters for a phone's status bar. Rounded down: nobody is told they have more than they do. */
const shortChips = (n) => {
  const [unit, letter] = n >= 1e12 ? [1e12, "T"] : n >= 1e9 ? [1e9, "B"] : [1e6, "M"];
  const places = n / unit >= 100 ? 10 : 100;
  return `$${Math.floor((n / unit) * places) / places}${letter}`;
};

function build(root) {
  const text = (className, tag = "span") => el(tag, { className });
  const parts = {
    chips: text("hud-chips"), name: text("hud-name"), day: text("hud-time__day"), time: text("hud-time__clock"), phase: text("hud-time__phase"), alert: text("hud-alert", "p"),
    goalName: text("walk-goal__name"), goalText: text("walk-goal__text"), goalVia: text("walk-goal__via"),
  };
  const shortcut = (icon, label, action) => el("button", {
    type: "button", className: "icon-btn", "aria-label": label, title: label, innerHTML: icon,
    onclick: (e) => { e.currentTarget.blur(); huds.get(root).actions?.[action]?.(); },
  });
  parts.goal = el("button", { type: "button", className: "walk-goal", title: "Open the resort map", onclick: (e) => { e.currentTarget.blur(); huds.get(root).actions?.onMap?.(); } }, [
    parts.goalName, parts.goalText, parts.goalVia,
  ]);
  root.replaceChildren(el("div", { className: "walk-hud" }, [
    el("div", { className: "walk-hud__who" }, [el("span", { className: "walk-hud__chip", innerHTML: iconSvg("chip") }), parts.chips, parts.name]),
    el("div", { className: "hud-time" }, [parts.day, parts.time, parts.phase]),
    el("div", { className: "walk-hud__keys" }, [
      shortcut(iconSvg("camera"), "Photo mode (C)", "onPhoto"), shortcut(iconSvg("map"), "Resort map (M)", "onMap"), shortcut(iconSvg("gear"), "Menu (Esc)", "onMenu"),
    ]),
  ]), parts.goal, parts.alert);
  const hud = { parts, shown: {}, actions: null };
  huds.set(root, hud);
  return hud;
}

/**
 * Redraw only what changed; the scene calls this often.
 * @returns {string | null} the next room on the way to the current goal
 */
export function renderHud(root, saveAdapter, questManager = null, actions = null) {
  const hud = huds.get(root) ?? build(root);
  if (actions) hud.actions = actions;
  const { parts, shown } = hud;
  const set = (key, value) => {
    if (shown[key] === value) return;
    shown[key] = value;
    parts[key].textContent = value;
  };
  const { name, chips } = saveAdapter.hudLines();
  const { rpg, session } = saveAdapter;
  const cycle = getWorldCycleState(session);
  set("name", name);
  set("chips", chips);
  if (session.wallet.balance >= 1e6) parts.chips.dataset.short = shortChips(session.wallet.balance);
  else delete parts.chips.dataset.short;
  // Day, time and part of the day from one reading of the clock, so that they turn together.
  set("day", `Day ${cycle.displayDay} · `);
  set("time", timeText(cycle.dayProgress));
  set("phase", ` · ${cycle.phase.label}`);
  set("alert", cycle.roomEvicted ? `Your room is locked. ${fmtChips(cycle.overdueBalance)} is owed at the front desk.` : "");

  const goal = questManager?.objective?.() ?? null;
  const next = goal?.map && goal.map !== rpg.mapId ? routeBetween(rpg.mapId, goal.map)[1] ?? null : null;
  set("goalName", goal ? goal.label : "");
  set("goalText", goal ? goal.text : "");
  set("goalVia", next ? `Head for ${roomName(next)}` : (goal?.map === rpg.mapId ? "You are in the right place" : ""));
  parts.goal.hidden = !goal;
  return next;
}
