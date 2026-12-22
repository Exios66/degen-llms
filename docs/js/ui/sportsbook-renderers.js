/** The sports book, the prediction desk and fight night, for the casino and the walk. */
import { fmtChips } from "../core.js";
import { sfx } from "../sound.js";
import { ODDS_FORMATS, fmtOdds } from "../sports-bets.js";
import { createBoard, createWall } from "./sports-board.js";
import { createDesk } from "./sports-desk.js";
import { createFightCard } from "./sports-fights.js";
import { pillTabs } from "./sports-parts.js";
import { TICK_MS, createQuestions } from "./sports-predictions.js";
import { createSlip } from "./sports-slip.js";
import { createTickets } from "./sports-tickets.js";
import { createWatch } from "./sports-watch.js";
import { modalOpen } from "./dialogs.js";
import { screenKeys } from "./screen-keys.js";
import { el } from "./shell.js";
import { gameTop, liveScreen, oddsButton } from "./table-kit.js";

const wayOut = (text, onclick) => el("div", { className: "menu-list" }, [
  el("button", { type: "button", className: "menu-btn back", onclick }, [el("span", { className: "num", textContent: "0)" }), text]),
]);

/** Switch between the four ways of writing a price. */
function formatTabs(book, repaint) {
  return pillTabs("How prices are shown", ODDS_FORMATS.map(([id, label]) => [id, fmtOdds(-110, id), `${label} odds`]), () => book.oddsFormat, (id) => { book.oddsFormat = id; repaint(); });
}

/**
 * A screen that shows its own floor until the player watches an event, then the
 * event until it is over. Everything decided is paid before the screen can go.
 * @param {object} ctx
 * @param {{ backText: string, floor: (parts: { desk: object, watch: (event: object) => void }) => { node: HTMLElement, keys: object, paint: () => void, tick?: () => void } }} spec
 */
function openHouse(ctx, { backText, floor: buildFloor }) {
  const desk = createDesk(ctx);
  const root = el("div", { className: "book", tabindex: "-1" });
  let watching = null;
  let dropKeys = () => {};

  function put({ node, keys }) {
    dropKeys();
    root.replaceChildren(node);
    dropKeys = screenKeys(ctx, root, keys);
    if (!root.isConnected) return;
    root.scrollIntoView({ block: "start" });
    root.focus({ preventScroll: true });
  }
  function goToFloor() {
    watching?.dispose();
    watching = null;
    floor.paint();
    put(floor);
  }
  function watch(event) {
    if (!event.settled) desk.start(event);
    watching?.dispose();
    watching = createWatch({ desk, event, backText, onNext: watch, onBack: goToFloor });
    put(watching);
    watching.start();
  }

  const floor = buildFloor({ desk, watch });
  desk.open();
  floor.paint();
  put(floor);
  desk.book.refreshBoardAsync().then(() => { if (!root.closed && !watching) floor.paint(); }).catch(() => { if (!root.closed) floor.fail(); });

  const clock = setInterval(() => { if (!watching && !document.hidden && !modalOpen()) floor.tick?.(); }, TICK_MS);
  root.update = () => { if (!watching) floor.paint(); };
  root.dispose = () => {
    clearInterval(clock);
    dropKeys();
    watching?.dispose();
    desk.close();
  };
  return root;
}

const loadingLine = () => el("p", { className: "book__loading dim", role: "status", textContent: "Putting the prices up..." });
const failWords = "The board could not be loaded. Step out and come back in to try again.";

/* ── The book ───────────────────────────────────────────────────────────── */

const TABS = [["sports", "Games"], ["futures", "Futures"], ["predictions", "Prediction markets"], ["tickets", "Your tickets"]];

function bookFloor(ctx, { desk, watch }) {
  const { book } = desk;
  const { salonDesk } = book;
  const offered = TABS.filter(([id]) => !salonDesk || id === "sports" || id === "tickets");
  if (!offered.some(([id]) => id === book.activeTab)) book.activeTab = "sports";
  const onPick = (event, option) => { sfx("chip"); book.togglePick(event, option); board.paintPicks(); slip.paint(); };
  const paintPicks = () => { board.paintPicks(); };

  const board = createBoard({ book: () => book, onPick, onWatch: watch });
  const wall = createWall({ book: () => book, onFeature: watch, onFight: salonDesk ? null : () => ctx.pushView("fight-night") });
  const slip = createSlip({ desk, onChange: paintPicks, onPlaced: () => paint() });
  const questions = createQuestions({ desk, onWatch: watch });
  const tickets = createTickets({ desk, onWatch: watch });
  const formats = formatTabs(book, () => paint());

  const labels = () => offered.map(([id, text]) => {
    const open = id === "tickets" ? book.getOpenPositionCount() : 0;
    return [id, open ? `${text} (${open})` : text];
  });
  const tabs = pillTabs("Sports book", labels(), () => book.activeTab, (id) => { book.activeTab = id; if (id === "tickets") tickets.reset(); paint(); });
  tabs.classList.add("book__tabs");
  const sports = pillTabs("Sport", [["all", "All sports"]], () => book.sportFilter, (id) => { book.sportFilter = id; paint(); });
  const nextSlate = el("button", { type: "button", className: "btn small", onclick: () => { sfx("flip"); book.refreshBoard(true); paint(); desk.saveOnly(); } }, [el("span", { textContent: "Next slate" }), el("kbd", { textContent: "N" })]);
  const loading = loadingLine();
  const boardHead = el("header", { className: "book__row" }, [sports, nextSlate]);
  const lines = el("section", { "aria-label": "Lines" }, [boardHead, loading, board.node]);
  const main = el("div", { className: "book__main" });
  const grid = el("div", { className: "book__grid" }, [main]);
  const limits = el("p", { className: "dim" });
  const top = gameTop(salonDesk ? "The salon sports desk" : desk.title(), { extras: [formats, oddsButton("sportsbook")] });
  top.firstElementChild.append(limits);

  const VIEWS = {
    sports: () => [lines, slip.node], futures: () => [lines, slip.node], predictions: () => [questions.node, questions.rail], tickets: () => [tickets.node, null],
  };

  function paintLines() {
    const futures = book.activeTab === "futures";
    const present = [...new Map(book.events.map((event) => [event.sport, event.sportLabel.split(" · ")[0]]))];
    if (!present.some(([sport]) => sport === book.sportFilter)) book.sportFilter = "all";
    sports.hidden = futures || present.length < 2;
    sports.fill([["all", "All sports"], ...present]);
    nextSlate.hidden = futures || !book.canRotateSlate();
    boardHead.hidden = sports.hidden && nextSlate.hidden;
    const events = futures ? book.futures : book.events.filter((event) => book.sportFilter === "all" || event.sport === book.sportFilter);
    loading.hidden = events.length > 0;
    board.paint(events);
    slip.paint();
  }

  function paint() {
    const tab = book.activeTab;
    const [content, rail] = VIEWS[tab]();
    tabs.fill(labels());
    formats.paint();
    limits.textContent = `Bets from ${fmtChips(desk.limits().minBet)}`;
    wall.node.hidden = tab !== "sports";
    if (tab === "sports") wall.paint();
    if (main.firstElementChild !== content) main.replaceChildren(content);
    if (grid.children[1] !== rail) grid.replaceChildren(main, ...(rail ? [rail] : []));
    grid.classList.toggle("has-rail", Boolean(rail));
    if (tab === "predictions") questions.paint();
    else if (tab === "tickets") tickets.paint();
    else paintLines();
  }

  const showing = (tab, button) => () => (book.activeTab === tab ? button : null);
  return {
    node: el("div", { className: "book__floor" }, [top, wall.node, tabs, grid, wayOut("Leave the sports book", () => desk.leave())]),
    keys: {
      b: () => (book.activeTab === "predictions" ? questions.buyButton : slip.placeButton),
      n: nextSlate, e: showing("tickets", tickets.settleButton),
    },
    paint,
    fail() { loading.hidden = false; loading.textContent = failWords; },
    /** Questions only move while the player is looking at them or at what they hold. */
    tick() {
      if (!["predictions", "tickets"].includes(book.activeTab) || !book.predictions.scenarioDb) return;
      const settled = book.tickPredictions();
      if (settled.length) desk.payContracts(settled);
      else if (book.predictions.positions.length) desk.saveOnly();
      if (book.activeTab === "predictions") questions.tick(); else tickets.tick();
    },
  };
}

/* ── Fight night ────────────────────────────────────────────────────────── */

function fightFloor(ctx, { desk, watch }) {
  const { book } = desk;
  const card = createFightCard({
    desk,
    onPick: (event, option) => { sfx("chip"); book.togglePick(event, option); card.paintPicks(); slip.paint(); },
    onWatch: watch,
    onNextCard: () => { sfx("flip"); book.nextFightCard(); desk.saveOnly(); paint(); },
  });
  const slip = createSlip({ desk, onChange: () => card.paintPicks(), onPlaced: () => paint() });
  const formats = formatTabs(book, () => paint());
  const loading = loadingLine();
  const limits = el("p", { className: "dim" });
  const top = gameTop("Fight night", { extras: [formats, oddsButton("sportsbook", { view: "fight" })] });
  top.firstElementChild.append(limits);

  function paint() {
    const ready = book.bouts.length > 0;
    loading.hidden = ready;
    card.node.hidden = !ready;
    limits.textContent = `The Events Center. Bets from ${fmtChips(desk.limits().minBet)}`;
    formats.paint();
    card.paint();
    slip.paint();
  }

  return {
    node: el("div", { className: "book__floor" }, [
      top, el("div", { className: "book__grid has-rail" }, [el("div", { className: "book__main" }, [loading, card.node]), slip.node]),
      wayOut("Leave the Events Center", () => { sfx("back"); ctx.goBack(); }),
    ]),
    keys: { b: slip.placeButton, r: card.bell },
    paint,
    fail() { loading.hidden = false; loading.textContent = failWords; },
  };
}

export function buildSportsbookRenderers(ctx) {
  const { runtime } = ctx;
  const openBook = (tab = null) => {
    if (tab && !runtime.live?.sportsbook) runtime.sportsbook.activeTab = tab;
    return liveScreen(runtime, "sportsbook", () => openHouse(ctx, { backText: "Back to the board", floor: (parts) => bookFloor(ctx, parts) }));
  };
  return {
    sportsbook: () => openBook(),
    "sportsbook-prediction": () => openBook("predictions"),
    "sportsbook-settle": () => openBook("tickets"),
    "fight-night": () => liveScreen(runtime, "fight-night", () => openHouse(ctx, { backText: "Back to the card", floor: (parts) => fightFloor(ctx, parts) })),
  };
}
