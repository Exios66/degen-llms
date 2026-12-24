/** The guest map: every room, how they connect, where you are and where to go. */
import { el } from "../../../js/ui/shell.js";
import { castForNpc } from "../../../js/gfx/cast.js";
import { sfx } from "../../../js/sound.js";
import { getMapDefinition, getNpcsForMap, mapIds } from "./MapData.js";
import { PLAN, WING_COLORS, connections, roomName, routeBetween } from "./RoomGraph.js";

/**
 * @param {{ here: string, visits: Record<string, number>, goal?: { map?: string, text: string } | null, onTravel: (mapId: string) => void, npcName?: (npc: object) => string }} spec
 */
export function renderWorldMap({ here, visits, goal = null, onTravel, npcName = (npc) => npc.name }) {
  const known = new Set(Object.keys(visits).filter((id) => visits[id]));
  known.add(here);
  const next = new Set(connections().filter(([a, b]) => known.has(a) || known.has(b)).flat());
  const route = goal?.map && goal.map !== here ? routeBetween(here, goal.map) : [];
  const onRoute = new Set(route.slice(1).map((id, i) => [route[i], id].sort().join("|")));

  const lines = connections().map(([a, b]) => {
    const [x1, y1] = PLAN[a];
    const [x2, y2] = PLAN[b];
    const cls = onRoute.has([a, b].sort().join("|")) ? "is-route" : (known.has(a) && known.has(b) ? "is-known" : "");
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}" vector-effect="non-scaling-stroke"/>`;
  }).join("");

  const detail = el("div", { className: "resort-map__detail", role: "status" });
  const board = el("div", { className: "resort-map__board" }, [
    el("div", { className: "resort-map__lines", innerHTML: `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>` }),
  ]);

  const show = (id) => {
    for (const button of board.querySelectorAll("button")) button.setAttribute("aria-pressed", String(button.dataset.room === id));
    const def = getMapDefinition(id);
    const been = known.has(id);
    const people = been ? getNpcsForMap(id).filter((n) => !castForNpc(n)?.object).map(npcName) : [];
    detail.replaceChildren(
      el("div", {}, [
        el("h3", { textContent: been || next.has(id) ? roomName(id) : "Not found yet" }),
        el("p", { className: "dim", textContent: id === here ? "You are here." : been
          ? [def.wing, people.length ? `Here: ${people.slice(0, 4).join(", ")}` : ""].filter(Boolean).join(". ")
          : next.has(id) ? `${def.wing}. Walk there once and you can come back from this map.` : "Keep exploring to put it on the map." }),
      ]),
      been && id !== here
        ? el("button", { type: "button", className: "btn primary", textContent: "Go there", onclick: () => { sfx("door"); onTravel(id); } })
        : "",
    );
  };

  for (const id of mapIds()) {
    if (!PLAN[id]) continue;
    const [x, y] = PLAN[id];
    const been = known.has(id);
    const visible = been || next.has(id);
    board.appendChild(el("button", {
      type: "button",
      className: `resort-map__room${been ? " is-known" : ""}${id === here ? " is-here" : ""}${goal?.map === id ? " is-goal" : ""}`,
      "data-room": id,
      style: `left:${x}%;top:${y}%;--wing:${WING_COLORS[getMapDefinition(id).wing] ?? "#ffd98a"}`,
      textContent: visible ? roomName(id).replace("The Boulevard: ", "Strip: ") : "?",
      "aria-label": visible ? roomName(id) : "Unexplored room",
      onclick: () => { sfx("click"); show(id); },
      ondblclick: () => { if (been && id !== here) onTravel(id); },
    }));
  }
  show(goal?.map && next.has(goal.map) ? goal.map : here);

  const scroller = el("div", { className: "resort-map__scroll", tabIndex: 0 }, [board]);
  requestAnimationFrame(() => {
    const at = board.querySelector(".is-here");
    if (at) scroller.scrollTo(at.offsetLeft - scroller.clientWidth / 2, at.offsetTop - scroller.clientHeight / 2);
  });
  return el("div", { className: "resort-map" }, [
    goal ? el("p", { className: "resort-map__goal", textContent: goal.text }) : null,
    scroller, detail,
    el("p", { className: "dim", textContent: `${known.size} of ${mapIds().length} rooms found.` }),
  ]);
}
