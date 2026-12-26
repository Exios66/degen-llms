/**
 * The bet slip. A rail beside the board where there is room, and a sheet that
 * pulls up from the bottom of the screen where there is not.
 */
import { fmtChips } from "../core.js";
import { combineAmericanOdds, fmtOdds, profit } from "../sports-bets.js";
import { sfx } from "../sound.js";
import { el } from "./shell.js";
import { pillTabs, plural } from "./sports-parts.js";
import { chipPile, chipTray, countTo, fly, iconButton } from "./table-kit.js";

/**
 * Pick chips to build a stake. Shared by the slip and the contract ticket.
 * @param {{ desk: object, onChange: () => void }} spec
 */
export function stakePicker({ desk, onChange }) {
  const host = el("div", { className: "stake__tray" });
  const sum = el("strong");
  const clear = iconButton("undo", "Start the stake again", () => { node.value = 0; fresh = false; sfx("chips"); paint(); onChange(); });
  const node = el("div", { className: "stake" }, [host, el("p", { className: "stake__sum" }, [el("span", { textContent: "Stake" }), sum, clear])]);
  let key = "";
  /** Until a chip is pressed the stake is only a suggestion. */
  let fresh = true;
  const paint = () => { sum.textContent = fmtChips(node.value); clear.disabled = !node.value; };
  node.value = 0;
  /** Offer the chips that suit the balance, and keep the stake inside it. */
  node.fit = () => {
    const { minBet } = desk.limits();
    const { balance } = desk;
    const tray = chipTray({ min: minBet, balance, onPick: (value) => {
      node.value = Math.min(desk.balance, (fresh && value !== node.value ? 0 : node.value) + value);
      fresh = false;
      paint();
      onChange();
    } });
    const next = [...tray.children].map((chip) => chip.dataset.value).join();
    if (next !== key) { key = next; host.replaceChildren(tray); }
    if (fresh) node.value = Math.max(minBet, Number(host.querySelector("[aria-pressed='true']")?.dataset.value ?? 0));
    if (node.value > balance) node.value = Math.max(0, balance);
    paint();
  };
  node.reset = () => { fresh = true; };
  node.fit();
  return node;
}

/** A panel that is a rail when wide and a pull-up sheet when narrow. */
export function sheet({ label, body }) {
  const summary = el("span", { className: "sheet__summary" });
  const handle = el("button", { type: "button", className: "sheet__handle", "aria-expanded": "false", onclick: () => { sfx("click"); node.open(!node.classList.contains("is-open")); } }, [summary]);
  const node = el("aside", { className: "sheet", "aria-label": label }, [handle, el("div", { className: "sheet__body" }, body)]);
  node.open = (yes) => { node.classList.toggle("is-open", yes); handle.setAttribute("aria-expanded", String(yes)); };
  node.say = (text) => { summary.textContent = text; };
  return node;
}

/**
 * @param {object} deps
 * @param {object} deps.desk
 * @param {() => void} deps.onChange picks were taken off
 * @param {(tickets: object[]) => void} deps.onPlaced
 */
export function createSlip({ desk, onChange, onPlaced }) {
  let parlay = false;
  let shown = 0;
  const list = el("ul", { className: "slip__picks" });
  const modes = pillTabs("Kind of ticket", [["single", "Singles"], ["parlay", "Parlay"]], () => (parlay ? "parlay" : "single"), (id) => { parlay = id === "parlay"; paint(); });
  const stake = stakePicker({ desk, onChange: () => paint() });
  const toWin = el("strong");
  const terms = el("p", { className: "slip__terms dim" });
  const problem = el("p", { className: "slip__problem", role: "status" });
  const placeLabel = el("span", { textContent: "Place ticket" });
  const placeButton = el("button", { type: "button", className: "btn primary big slip__place", onclick: place }, [placeLabel, el("kbd", { textContent: "B" })]);
  const empty = el("p", { className: "slip__empty dim", textContent: "Tap any price on the board and it lands here. One pick makes a single. Two or more can ride together as a parlay." });
  const form = el("div", { className: "slip__form" }, [
    modes, list, stake, el("div", { className: "slip__foot" }, [el("p", { className: "slip__win" }, [el("span", { textContent: "To win" }), toWin]), terms, problem, placeButton]),
  ]);
  const node = sheet({ label: "Bet slip", body: [el("h2", { textContent: "Bet slip" }), empty, form] });

  const isParlay = (picks) => parlay && picks.length > 1;

  function paint() {
    const { book } = desk;
    const picks = book.selections();
    if (picks.length < 2) parlay = false;
    const format = book.oddsFormat;
    empty.hidden = picks.length > 0;
    form.hidden = !picks.length;
    node.classList.toggle("is-empty", !picks.length);
    if (!picks.length) { node.say("Tap a price to start a bet slip"); shown = 0; return; }
    modes.hidden = picks.length < 2;
    modes.paint();
    list.replaceChildren(...picks.map((pick) => el("li", {}, [
      el("span", { className: "slip__what" }, [el("strong", { textContent: pick.label }), el("span", { className: "dim", textContent: pick.event.label })]),
      el("span", { className: "slip__odds", textContent: fmtOdds(pick.odds, format) }),
      iconButton("close", `Take ${pick.label} off the slip`, () => { sfx("click"); book.togglePick(pick.event, pick); paint(); onChange(); }),
    ])));
    stake.fit();
    const together = isParlay(picks);
    const odds = together ? combineAmericanOdds(picks.map((p) => p.odds)) : null;
    const win = together ? profit(stake.value, odds) : picks.reduce((sum, p) => sum + profit(stake.value, p.odds), 0);
    countTo(toWin, shown, win, { ms: 300 });
    shown = win;
    const cost = together ? stake.value : stake.value * picks.length;
    terms.textContent = together
      ? `All ${picks.length} have to win. The parlay pays ${fmtOdds(odds, format)}.`
      : picks.length > 1 ? `${picks.length} tickets at ${fmtChips(stake.value)} each, ${fmtChips(cost)} in all.` : `Pays back ${fmtChips(cost + win)} with your stake.`;
    const stopped = desk.problem(picks, stake.value, together);
    problem.textContent = stopped ?? "";
    placeButton.disabled = Boolean(stopped);
    placeLabel.textContent = picks.length > 1 && !together ? `Place ${picks.length} tickets` : "Place ticket";
    node.say(`${plural(picks.length, "pick")}, ${fmtChips(cost)} to win ${fmtChips(win)}`);
  }

  function place() {
    const picks = desk.book.selections();
    const amount = stake.value;
    const from = stake.querySelector(".chip[aria-pressed='true']") ?? placeButton;
    const tickets = desk.place(picks, amount, isParlay(picks));
    if (!tickets) { sfx("error"); paint(); return; }
    fly(from, list, chipPile(amount, { size: 34, label: false }), { ms: 320, sound: "register" });
    desk.book.slip = [];
    stake.reset();
    node.open(false);
    paint();
    onPlaced(tickets);
  }

  return { node, paint, placeButton };
}
