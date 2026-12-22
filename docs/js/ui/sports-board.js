/** The lines board: one card for every event, with every price a tap away. */
import { availableBetTypes, betOptions, signedLine } from "../sports-bets.js";
import { fightResult } from "../fight-night.js";
import { shortName } from "../sportSimulator.js";
import { el } from "./shell.js";
import { badgeSvg, surfaceSvg, teamColors } from "./sports-art.js";
import { art, oddsTile } from "./sports-parts.js";

const COLUMNS = { spread: "Spread", moneyline: "Winner", total: "Total" };
const HIDDEN = { method: "How it ends", round: "Round it ends", prop: "Props" };

/** How a finished event reads in one line. */
export function finalWords(catalog, event) {
  const short = (name) => shortName(catalog, event.sport, name);
  if (event.void) return "Called off, all bets returned";
  if (event.eventType === "fight") return fightResult(event);
  if (["outright", "futures"].includes(event.eventType)) return `${event.winner} wins`;
  if (event.eventType === "match") return `Final: ${short(event.winner)}, ${event.periods.home.map((h, i) => `${h}-${event.periods.away[i]}`).join(" ")}`;
  return `Final: ${short(event.away)} ${event.awayScore}, ${short(event.home)} ${event.homeScore}`;
}

/** What fits above a price in its tile. */
function captionFor(event, option) {
  if (option.betType === "spread") return signedLine(option.pick === event.home ? event.spread : -event.spread);
  if (option.betType === "total") return `${option.pick === "over" ? "Over" : "Under"} ${event.total}`;
  return "";
}

/**
 * @param {object} deps
 * @param {() => object} deps.book the sports book's state
 * @param {(event: object, option: object) => void} deps.onPick
 * @param {(event: object) => void} deps.onWatch
 */
export function createBoard({ book, onPick, onWatch }) {
  const node = el("div", { className: "board" });
  const opened = new Set();
  let tiles = [];

  const tile = (event, option, caption = captionFor(event, option)) => {
    const button = oddsTile(option, { caption, format: book().oddsFormat, picked: book().isPicked(event, option), closed: event.settled, onPick: () => onPick(event, option) });
    tiles.push({ button, event, option });
    return button;
  };

  function side(event, name) {
    const short = shortName(book().catalog, event.sport, name);
    const rest = name.replace(short, "").trim();
    return el("span", { className: "board__side" }, [
      art("crest", badgeSvg(event.sport, name)),
      el("span", { className: "board__name" }, [el("strong", { textContent: short }), rest ? el("span", { className: "dim", textContent: rest }) : null]),
    ]);
  }

  /** Away over home, with a column for each main line. */
  function lines(event) {
    const types = ["spread", "moneyline", "total"].filter((type) => event[type] != null || type === "moneyline");
    const options = Object.fromEntries(types.map((type) => [type, betOptions(event, type)]));
    const row = (name, i) => [side(event, name), ...types.map((type) => tile(event, options[type][i]))];
    const cells = [
      el("span"), ...types.map((type) => el("span", { className: "board__column", textContent: COLUMNS[type] })),
      ...row(event.away, 0), ...row(event.home, 1),
    ];
    if (options.moneyline[2]) {
      cells.push(el("span", { className: "board__side dim", textContent: "Draw" }), ...types.map((type) => (type === "moneyline" ? tile(event, options.moneyline[2]) : el("span"))));
    }
    return el("div", { className: "board__lines", style: `--columns:${types.length}` }, cells);
  }

  function field(event) {
    const [type] = availableBetTypes(event);
    return el("div", { className: "board__field" }, betOptions(event, type).map((option) =>
      el("div", { className: "board__entry" }, [side(event, option.pick), tile(event, option)])));
  }

  /** Method, round and prop prices, opened from the card. */
  function more(event) {
    const groups = availableBetTypes(event).filter((type) => HIDDEN[type]).map((type) => {
      const options = betOptions(event, type);
      const body = type === "prop"
        ? event.props.map((prop) => el("div", { className: "board__prop" }, [
          el("span", { textContent: prop.label }),
          ...options.filter((o) => o.propId === prop.id).map((o) => tile(event, o, o.pick === "yes" ? "Yes" : "No")),
        ]))
        : [el("div", { className: "board__grid" }, options.map((o) => tile(event, o, shortened(event, o.label))))];
      return el("section", {}, [el("h4", { textContent: HIDDEN[type] }), ...body]);
    });
    return el("div", { className: "board__more" }, groups);
  }

  const shortened = (event, label) => [event.home, event.away].reduce((text, name) => text.replace(name, shortName(book().catalog, event.sport, name)), label);

  function card(event) {
    const listed = ["outright", "futures"].includes(event.eventType);
    const extras = availableBetTypes(event).some((type) => HIDDEN[type]);
    const riding = book().ticketsOn(event).length;
    const isOpen = opened.has(event.eventId);
    const [home, away] = [teamColors(event.home ?? event.field[0]), teamColors(event.away ?? event.field[1])];
    const toggle = extras && !event.settled ? el("button", {
      type: "button", className: "btn small ghost board__toggle", "aria-expanded": String(isOpen), textContent: isOpen ? "Fewer bets" : "More bets",
      onclick: () => { if (isOpen) opened.delete(event.eventId); else opened.add(event.eventId); paint(); },
    }) : null;
    return el("article", { className: `board__card${event.settled ? " is-final" : ""}`, style: `--home:${home[0]};--away:${away[0]}`, "aria-label": event.label }, [
      el("header", { className: "board__head" }, [
        el("span", { className: "board__sport", textContent: event.sportLabel }),
        listed ? el("strong", { textContent: event.label }) : null,
        riding ? el("span", { className: "board__riding", textContent: riding === 1 ? "You have a ticket on this" : `You have ${riding} tickets on this` }) : null,
        event.settled
          ? el("span", { className: "board__final", textContent: finalWords(book().catalog, event) })
          : el("span", { className: "board__actions" }, [
            toggle, el("button", { type: "button", className: "btn small board__watch", textContent: "Watch", "aria-label": `Watch ${event.label}`, onclick: () => onWatch(event) }),
          ]),
      ]),
      listed ? field(event) : lines(event),
      isOpen && !event.settled ? more(event) : null,
    ]);
  }

  let shown = [];
  function paint(events = shown) {
    shown = events;
    tiles = [];
    node.replaceChildren(...events.map(card));
  }

  return {
    node,
    paint,
    /** Only which prices are on the slip has changed. */
    paintPicks() { for (const { button, event, option } of tiles) button.setAttribute("aria-pressed", String(book().isPicked(event, option))); },
  };
}

/** The big screens over the board: tonight's feature game and the fight poster. */
export function createWall({ book, onFeature, onFight }) {
  const node = el("div", { className: "wall" });
  return {
    node,
    paint() {
      const feature = book().events.find((event) => !event.settled && event.eventType === "game") ?? book().events.find((event) => !event.settled);
      const main = book().bouts.at(-1);
      const screens = [];
      if (feature) {
        const pair = feature.home ? [feature.away, feature.home] : feature.field.slice(0, 2);
        screens.push(el("button", { type: "button", className: "wall__screen wall__screen--game", "aria-label": `Tonight's feature: ${feature.label}. Watch it`, onclick: () => onFeature(feature) }, [
          art("wall__pitch", surfaceSvg({ ...feature, home: pair[1], away: pair[0] })),
          art("crest", badgeSvg(feature.sport, pair[0])),
          el("span", { className: "wall__words" }, [el("span", { textContent: "Tonight's feature" }), el("strong", { textContent: feature.label })]),
          art("crest", badgeSvg(feature.sport, pair[1])),
        ]));
      }
      if (main && onFight) {
        screens.push(el("button", { type: "button", className: "wall__screen wall__screen--fight", "aria-label": `Fight night: ${main.label}`, onclick: onFight }, [
          art("crest", badgeSvg("Boxing", main.corner.home)),
          el("span", { className: "wall__words" }, [el("span", { textContent: "Fight night, Events Center" }), el("strong", { textContent: main.label })]),
          art("crest", badgeSvg("Boxing", main.corner.away)),
        ]));
      }
      node.replaceChildren(...screens);
    },
  };
}
