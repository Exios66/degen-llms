/** Watching an event you can have money on, from the first whistle to the pay window. */
import { fmtChips } from "../core.js";
import { judgesCards } from "../fight-night.js";
import { pace, reducedMotion } from "../settings.js";
import { sfx } from "../sound.js";
import { gradeBet, pickLabel } from "../sports-bets.js";
import { liveEvent } from "../sports-live.js";
import { cashOutValue, ticketPays, ticketTitle } from "../sportsbook.js";
import { el } from "./shell.js";
import { badgeSvg, teamColors } from "./sports-art.js";
import { finalWords } from "./sports-board.js";
import { art, chanceChart, moneyWords, percent, pillTabs, plural, resultRow } from "./sports-parts.js";
import { sceneFor } from "./sports-scenes.js";
import { celebrate, winSize } from "./table-kit.js";
import { toast } from "./dialogs.js";

/** Roughly how long each kind of event lasts at normal speed, and how long a big moment holds. */
const LENGTH = { game: 27000, golf: 36000, bracket: 12000, fight: 48000 };
/** Games of a few long turns need room for each one to be played out. */
const LONG_TURNS = { NFL: 44000, NCAAF: 44000, MLB: 34000, Tennis: 34000 };
const HOLD = 650;
/** Sports whose scores are shown again take longer over each. */
const HIGHLIGHT = { NFL: 3400, NCAAF: 3400, MLB: 2800, Soccer: 3600, NHL: 3400, Tennis: 1300 };
const FEED = 6;

/**
 * @param {object} deps
 * @param {object} deps.desk
 * @param {object} deps.event an event that has just been decided with desk.start()
 * @param {string} deps.backText what the way out is called
 * @param {(event: object) => void} deps.onNext watch another event
 * @param {() => void} deps.onBack
 */
export function createWatch({ desk, event, backText, onNext, onBack }) {
  const { book } = desk;
  const { catalog } = book;
  const entries = book.unpaid.filter((entry) => entry.eventId === event.eventId);
  const parlays = book.ticketsOn(event);
  const backed = entries.find((entry) => ["outright", "futures"].includes(entry.ticket?.betType))?.ticket.pick ?? null;
  const live = liveEvent(catalog, event, backed);
  const last = live.frames.length - 1;
  const scene = sceneFor(event, live, catalog);
  let at = -1;
  let timer = 0;
  let speed = 1;
  let view = null;
  let results = null;
  const chances = [];

  /* The scorebug. */
  const clock = el("p", { className: "bug__clock" });
  const scores = [el("strong", { className: "bug__score" }), el("strong", { className: "bug__score" })];
  const isFight = live.kind === "fight";
  // The red corner is announced first; everywhere else the visitors are.
  const order = isFight ? [1, 0] : [0, 1];
  const colorOf = (name, i) => (isFight ? ["#2f5ea8", "#b3263e"][i] : teamColors(name)[0]);
  const team = (name, i) => el("div", { className: `bug__team bug__team--${i === order[0] ? "left" : "right"}`, style: `--team:${colorOf(name, i)}` }, [
    art("crest", badgeSvg(event.sport, isFight && event.corner ? event.corner[i ? "home" : "away"] : name)),
    el("span", { textContent: live.names[i ? 0 : 1] }), isFight ? null : scores[i ? 0 : 1],
  ]);
  const corner = (i) => team(i ? event.home : event.away, i);
  const bug = el("header", { className: "bug" }, live.names
    ? [corner(order[0]), clock, corner(order[1])]
    : [el("h2", { textContent: event.label }), clock]);

  const lineScore = el("div", { className: "linescore" });
  // The chart follows the side the player's money is on; with none, the home side.
  const sideBet = entries.map((entry) => entry.ticket ?? entry.bet).find((bet) => ["moneyline", "spread"].includes(bet?.betType));
  const forAway = Boolean(live.names) && sideBet?.pick === event.away;
  const chanceIn = (shown) => (forAway && shown.chance != null
    ? shown.worth({ betType: "moneyline", pick: event.away })?.win ?? Number(event.winner === event.away)
    : shown.chance);
  const chart = chanceChart({ label: forAway ? `${live.names[1]} to win` : live.chartLabel });
  const feed = el("ul", { className: "feed", "aria-live": "off" });
  const ridingList = el("ul", { className: "riding" });
  const headline = el("p", { className: "game__result watch__headline", role: "status" });
  const resultList = el("ul", { className: "payouts" });

  const speeds = pillTabs("Speed", [[1, "1x"], [2, "2x"], [4, "4x"]], () => speed, (value) => { speed = value; });
  const skipButton = el("button", { type: "button", className: "btn", onclick: skip }, [el("span", { textContent: "Skip" }), el("kbd", { textContent: "S" })]);
  const doneButton = el("button", { type: "button", className: "btn primary big", hidden: true, onclick: back }, [el("span", { textContent: backText })]);
  const nextButton = el("button", { type: "button", className: "btn primary big", hidden: true });
  const dock = el("div", { className: "game__dock watch__dock" }, [headline, el("div", { className: "action-bar" }, [speeds, skipButton, nextButton, doneButton])]);

  const rows = ridingRows();
  const node = el("section", { className: `watch watch--${live.kind}`, "aria-label": event.label }, [
    bug,
    el("div", { className: "watch__grid" }, [
      el("div", { className: "watch__main" }, [scene.node, live.kind === "game" || isFight ? lineScore : null]),
      el("div", { className: "watch__side" }, [
        el("section", { className: "watch__bets" }, [el("h3", { textContent: rows.length ? "Riding on this" : "No bets on this one" }), rows.length ? ridingList : el("p", { className: "dim", textContent: "Enjoy the show. The result goes up on the board either way." }), resultList]),
        chart, feed,
      ]),
    ]),
    dock,
    el("div", { className: "menu-list" }, [el("button", { type: "button", className: "menu-btn back", innerHTML: `<span class="num">0</span> ${backText}`, onclick: back })]),
  ]);

  /**
   * Every bet that this event touches. Decided tickets and parlays with legs to
   * come look the same here, so the list never gives the ending away.
   */
  function ridingRows() {
    const singles = entries.map((entry) => ({ entry, title: entry.title, pays: entry.ticket ? ticketPays(entry.ticket) : entry.pays, legs: entry.ticket?.legs ?? null, bet: entry.ticket ?? entry.bet }));
    const waiting = parlays.map((ticket) => ({ entry: null, title: ticketTitle(ticket), pays: ticketPays(ticket), legs: ticket.legs, bet: ticket }));
    return [...singles, ...waiting].map(({ entry, title, pays, legs, bet }) => {
      const legBet = legs ? legs.find((leg) => leg.event.eventId === event.eventId) : bet;
      const chance = el("span", { className: "riding__chance" });
      const button = entry?.ticket && !legs ? el("button", { type: "button", className: "btn small riding__cash", onclick: () => cashOut(row) }) : null;
      const li = el("li", {}, [
        el("span", { className: "riding__what" }, [
          el("strong", { textContent: title }),
          el("span", { className: "dim", textContent: legs ? pickLabel(legBet) : `Pays ${fmtChips(pays)}` }),
        ]),
        chance, button,
      ]);
      const row = { entry, legBet, chance, button, li, value: 0 };
      return row;
    });
  }

  function paintRiding() {
    for (const row of rows) {
      const { legBet, chance, button, li, entry } = row;
      if (row.cashed) continue;
      const worth = legBet && !live.frames[at].done ? view.worth(legBet) : null;
      const win = worth && (legBet.against ? 1 - worth.win - worth.push : worth.win);
      const graded = live.frames[at].done && legBet ? gradeBet(event, legBet.betType, legBet.pick, legBet.propId) : null;
      const verdict = graded && legBet.against ? { win: "lose", lose: "win", push: "push" }[graded] : graded;
      chance.textContent = verdict ? { win: "It's in", lose: "Missed", push: "Push" }[verdict] : win == null ? "In play" : percent(win);
      li.classList.toggle("is-up", verdict ? verdict === "win" : win != null && win >= 0.5);
      li.classList.toggle("is-down", verdict ? verdict === "lose" : win != null && win < 0.5);
      if (!button) continue;
      row.value = worth && !view.waiting ? cashOutValue(entry.ticket, worth) : 0;
      button.hidden = Boolean(verdict);
      button.disabled = row.value < 1;
      button.textContent = row.value ? `Cash out ${fmtChips(row.value)}` : "Cash out";
    }
  }

  function cashOut(row) {
    if (results || row.cashed || row.value < 1) return;
    row.cashed = desk.cashOut(row.entry, row.value);
    row.chance.textContent = "";
    row.button.replaceWith(el("span", { className: "riding__cashed", textContent: `Cashed out for ${fmtChips(row.value)}` }));
    row.li.className = "is-cashed";
    sfx("register");
  }

  function paintLines(frame) {
    if (live.kind === "game") {
      const header = [el("span"), ...live.periods.slice(0, frame.lines[0].length).map((p) => el("span", { className: "dim", textContent: p })), el("strong", { textContent: event.eventType === "match" ? "Sets" : "Total" })];
      const row = (i) => [el("span", { className: "linescore__name", textContent: live.names[i] }), ...frame.lines[i].map((n) => el("span", { textContent: n ?? "" })), el("strong", { textContent: String(i ? frame.away : frame.home) })];
      lineScore.style.setProperty("--periods", String(frame.lines[0].length));
      lineScore.replaceChildren(...header, ...row(1), ...row(0));
      return;
    }
    if (frame.done && event.stats.distance) {
      const cards = judgesCards(event);
      lineScore.style.setProperty("--periods", String(cards.length));
      lineScore.replaceChildren(
        el("span"), ...cards.map((_, i) => el("span", { className: "dim", textContent: `Judge ${i + 1}` })), el("strong"),
        ...[0, 1].flatMap((i) => [el("span", { className: "linescore__name", textContent: live.names[i] }), ...cards.map((card) => el("span", { textContent: String(card[i]) })), el("strong")]),
      );
      return;
    }
    const [landed, downs] = [frame.landed ?? [0, 0], frame.downs ?? [0, 0]];
    lineScore.style.setProperty("--periods", "2");
    lineScore.replaceChildren(
      el("span"), el("span", { className: "dim", textContent: "Landed" }), el("span", { className: "dim", textContent: "Knockdowns" }), el("strong"),
      ...[0, 1].flatMap((i) => [el("span", { className: "linescore__name", textContent: live.names[i] }), el("span", { textContent: String(landed[i]) }), el("span", { textContent: String(downs[i]) }), el("strong")]),
    );
  }

  function report(frame) {
    if (!frame.text) return;
    const name = frame.side == null || !live.names ? null : frame.side === 0 ? event.home : event.away;
    const crest = name && (isFight && event.corner ? event.corner[frame.side === 0 ? "home" : "away"] : name);
    feed.prepend(el("li", { className: frame.big ? "is-big" : "" }, [
      crest ? art("crest", badgeSvg(event.sport, crest)) : el("span", { className: "crest" }),
      el("span", { textContent: frame.text }), el("span", { className: "dim", textContent: frame.clock }),
    ]));
    while (feed.children.length > FEED) feed.lastElementChild.remove();
  }

  function sound(frame) {
    if (frame.what === "land") sfx("step");
    else if (frame.what === "drop" || frame.what === "sub") sfx("door");
    else if (frame.bell || frame.done) sfx("gate");
    else if (frame.big || frame.side != null) sfx("tick");
  }

  function show(next, quiet = false) {
    at = next;
    const frame = live.frames[at];
    view = live.view(at);
    chances.push(chanceIn(view));
    if (frame.bell || !view.waiting || at < last) chart.draw(chances, live.frames.length);
    clock.textContent = frame.clock;
    if (live.names && !isFight) [frame.home, frame.away].forEach((score, i) => {
      if (scores[i].textContent !== "" && scores[i].textContent !== String(score)) scores[i].animate?.([{ transform: "scale(1.5)" }, { transform: "none" }], { duration: 320 });
      scores[i].textContent = String(score);
    });
    scene.show(frame, view, speed, pace(beat(frame)) / 1000, pace(holdFor(frame) / speed) / 1000);
    if (live.kind === "game" || isFight) paintLines(frame);
    report(frame);
    paintRiding();
    if (!quiet) sound(frame);
    if (frame.done) finish();
  }

  const holdFor = (frame) => (!frame.big ? 0 : live.kind === "game" && !reducedMotion() ? HIGHLIGHT[event.sport] ?? HOLD : HOLD);
  const beat = (frame) => (Math.min(1900, Math.max(60, (LONG_TURNS[event.sport] ?? LENGTH[live.kind]) / live.frames.length)) + holdFor(frame) + (frame.bell ? 900 : 0)) / speed;

  function run() {
    if (at >= last) return;
    timer = setTimeout(() => { show(at + 1); run(); }, pace(beat(live.frames[at])));
  }

  function skip() {
    if (results) return;
    clearTimeout(timer);
    const stride = Math.ceil((last - at) / 40);
    for (let i = at + 1; i < last; i += 1) {
      chances.push((i % stride ? null : chanceIn(live.view(i))) ?? chances.at(-1));
      report(live.frames[i]);
    }
    show(last);
  }

  /** Pay the window. Cashed-out tickets were paid when they were sold. */
  function collect() {
    clearTimeout(timer);
    results = [...rows.filter((row) => row.cashed).map((row) => row.cashed), ...desk.payOut(event)];
    return { net: results.reduce((sum, r) => sum + r.payout - r.stake, 0), staked: results.reduce((sum, r) => sum + r.stake, 0) };
  }

  function finish() {
    const { net, staked } = collect();
    const level = results.length && results.every((r) => r.result === "push");
    headline.textContent = !results.length ? finalWords(catalog, event) : level ? "A push. Your stake comes back" : moneyWords(net);
    headline.classList.toggle("is-win", net > 0);
    headline.classList.toggle("is-loss", net < 0);
    ridingList.hidden = results.length > 0 && !parlays.length;
    resultList.replaceChildren(...results.map(resultRow));
    if (net > 0) celebrate(winSize(net, staked));
    else if (results.length) sfx(level ? "push" : "lose");
    speeds.hidden = skipButton.hidden = true;
    const next = parlays.length ? parlays.flatMap((ticket) => ticket.legs).find((leg) => !leg.event.settled)?.event : null;
    if (next) {
      nextButton.replaceChildren(el("span", { textContent: "Next leg" }));
      nextButton.setAttribute("aria-label", `Next leg: ${next.label}`);
      nextButton.onclick = () => onNext(next);
      const legs = parlays[0].legs.filter((leg) => !leg.event.settled).length;
      if (!results.length) headline.textContent = `Your parlay is alive, ${plural(legs, "leg")} to go`;
    }
    nextButton.hidden = !next;
    doneButton.hidden = false;
    doneButton.classList.toggle("primary", !next);
  }

  function back() {
    if (!results) {
      const { net } = collect();
      if (results.length) toast({ title: moneyWords(net), text: finalWords(catalog, event), icon: net > 0 ? "star" : "chart", sound: net > 0 ? "win" : null });
    }
    onBack();
  }

  ridingList.replaceChildren(...rows.map((row) => row.li));
  return {
    node,
    keys: {
      s: skipButton,
      f: () => [...speeds.children].find((b) => Number(b.dataset.id) === { 1: 2, 2: 4, 4: 1 }[speed]),
      c: () => rows.find((row) => !row.cashed && row.button)?.button ?? null,
      enter: () => (results ? (nextButton.hidden ? doneButton : nextButton) : null),
    },
    start() { sfx("gate"); show(0, true); run(); },
    dispose() { clearTimeout(timer); scene.dispose(); },
  };
}
