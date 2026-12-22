/** Fight night at the Events Center: tonight's card, the tale of the tape and every price on a bout. */
import { fightResult } from "../fight-night.js";
import { betOptions } from "../sports-bets.js";
import { el } from "./shell.js";
import { faceSvg, lookOf } from "./sports-art.js";
import { art, oddsTile } from "./sports-parts.js";

const record = ([won, lost, drawn]) => `${won}-${lost}-${drawn}`;
const TAPE = [
  ["Record", (f) => record(f.record)], ["Knockouts", (f) => String(f.knockouts)], ["Age", (f) => String(f.age)], ["Height", (f) => f.height],
  ["Weight", (f) => `${f.weight} lb`], ["Reach", (f) => `${f.reach} in`], ["Stance", (f) => f.stance],
];

/**
 * @param {object} deps
 * @param {object} deps.desk
 * @param {(event: object, option: object) => void} deps.onPick
 * @param {(event: object) => void} deps.onWatch
 * @param {() => void} deps.onNextCard
 */
export function createFightCard({ desk, onPick, onWatch, onNextCard }) {
  const { book } = desk;
  let chosen = null;
  let tiles = [];
  const name = el("h2", { className: "poster__name" });
  const undercard = el("div", { className: "bouts", role: "group", "aria-label": "Bouts tonight" });
  const corners = el("div", { className: "tape" });
  const prices = el("div", { className: "fight-prices" });
  const bell = el("button", { type: "button", className: "btn primary big", onclick: ring });
  const node = el("section", { className: "fights", "aria-label": "Fight card" }, [
    el("div", { className: "poster" }, [name, corners, el("div", { className: "poster__go" }, [bell])]), undercard, prices,
  ]);

  /** The next bout still to be fought, the smaller ones before the main event. */
  const upNext = () => book.bouts.find((bout) => !bout.settled);

  function ring() {
    if (!chosen.settled) { onWatch(chosen); return; }
    if (!upNext()) { onNextCard(); return; }
    chosen = upNext();
    paint();
  }

  const tile = (option, caption) => {
    const button = oddsTile(option, { caption, format: book.oddsFormat, picked: book.isPicked(chosen, option), closed: chosen.settled, onPick: () => onPick(chosen, option) });
    tiles.push({ button, event: chosen, option });
    return button;
  };

  function corner(fighter, side, bout) {
    const { trim } = lookOf(fighter);
    const result = bout.settled ? (bout.winner === fighter.name ? "Winner" : bout.winner ? "Beaten" : "Draw") : null;
    return el("div", { className: `tape__corner tape__corner--${side}${result === "Beaten" ? " is-beaten" : ""}`, style: `--trim:${trim}` }, [
      art("tape__face", faceSvg(fighter)),
      el("strong", { textContent: fighter.name }),
      el("span", { className: "tape__nick", textContent: `"${fighter.nickname}"` }),
      el("span", { className: "dim", textContent: fighter.home }),
      result ? el("span", { className: "tape__result", textContent: result }) : null,
    ]);
  }

  function paintTape() {
    const { home, away } = chosen.corner;
    corners.replaceChildren(
      corner(home, "red", chosen),
      el("div", { className: "tape__middle" }, [
        el("p", { className: "tape__title", textContent: chosen.title }),
        el("p", { className: "dim", textContent: chosen.settled ? fightResult(chosen) : `${chosen.rounds} rounds of three minutes` }),
        el("dl", {}, TAPE.map(([label, read]) => el("div", {}, [el("dd", { textContent: read(home) }), el("dt", { textContent: label }), el("dd", { textContent: read(away) })]))),
      ]),
      corner(away, "blue", chosen),
    );
  }

  function paintPrices() {
    tiles = [];
    const { home, away } = chosen.corner;
    const group = (title, body, className = "") => el("section", { className }, [el("h3", { textContent: title }), el("div", { className: "board__grid" }, body)]);
    const [toAway, toHome, draw] = betOptions(chosen, "moneyline");
    const METHODS = { KO: "knockout", Decision: "on the cards" };
    const method = ({ pick }) => (pick === "draw" ? "Draw" : `${pick.startsWith("home") ? home.short : away.short}, ${METHODS[pick.slice(4)]}`);
    const rounds = betOptions(chosen, "round");
    const inRound = (side, fighter) => group(`${fighter.short} stops it in`, rounds.filter((o) => o.pick.startsWith(side)).map((o) => tile(o, `Round ${o.pick.split("-")[1]}`)), "fight-prices__rounds");
    prices.replaceChildren(
      group("Winner", [tile(toHome, home.short), tile(draw, "Draw"), tile(toAway, away.short)], "fight-prices__trio"),
      group("How long it lasts", [
        ...betOptions(chosen, "total").map((o) => tile(o, `${o.pick === "over" ? "Over" : "Under"} ${chosen.total} rounds`)),
        ...betOptions(chosen, "prop").map((o) => tile(o, o.pick === "yes" ? "Goes the distance" : "Ends early")),
      ], "fight-prices__pairs"),
      group("How it ends", betOptions(chosen, "method").map((o) => tile(o, method(o))), "fight-prices__wide"),
      inRound("home", home), inRound("away", away),
    );
  }

  function paint() {
    const { bouts } = book;
    if (!bouts.length) return;
    // The main event is listed last on the card and shown first here.
    const order = [...bouts].reverse();
    if (!bouts.includes(chosen)) chosen = order[0];
    name.textContent = `${book.fightNight?.cards.find((card) => card.bouts.some((b) => b.home === bouts[0].home && b.away === bouts[0].away))?.name ?? "Tonight"}`;
    undercard.replaceChildren(...order.map((bout, i) => el("button", {
      type: "button", className: `bout${bout.settled ? " is-final" : ""}`, "aria-pressed": String(bout === chosen), "aria-label": `${bout.title}: ${bout.label}`,
      onclick: () => { chosen = bout; paint(); },
    }, [
      art("crest", faceSvg(bout.corner.home)), art("crest", faceSvg(bout.corner.away)),
      el("span", { className: "bout__words" }, [
        el("span", { className: "dim", textContent: bout.settled ? fightResult(bout) : i ? bout.title : `Main event. ${bout.title}` }), el("strong", { textContent: bout.label }),
      ]),
    ])));
    paintTape();
    paintPrices();
    const words = !chosen.settled ? "Ring the bell" : upNext() ? "Next bout" : "Next fight card";
    bell.replaceChildren(el("span", { textContent: words }), el("kbd", { textContent: "R" }));
  }

  return {
    node,
    bell,
    paint,
    paintPicks() { for (const { button, event, option } of tiles) button.setAttribute("aria-pressed", String(book.isPicked(event, option))); },
  };
}
