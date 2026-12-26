/**
 * The betting window every horse event shares: the programme with live tote
 * prices, the slip you build with chips, the event itself, and the results.
 * Each event brings its own card, picture and wording as a `spec`.
 *
 * Tickets are paid for and settled the moment the event starts, so walking out
 * halfway costs nothing and refunds nothing.
 */
import { track, trackWin } from "../achievements.js";
import { teardownHostedView } from "../activity-teardown.js";
import { fmtChips } from "../core.js";
import { createHorseSpriteCanvas } from "../horse-sprites.js";
import { BET_LABELS, BET_RULES, officialPayoffs, payoffText, PICKS, ticketName, ticketReturn, ticketWins } from "../racing-tote.js";
import { getSetting } from "../settings.js";
import { sfx } from "../sound.js";
import { clearWord, leaveWord, netWords } from "../while-away.js";
import { celebrate, gameTop, leaveButton, liveScreen, oddsButton, winSize } from "./table-kit.js";
import { el } from "./shell.js";
import {
  betChip, brokeNote, createReadout, createTray, primaryButton, saveQuietly, showChips, tableDock, tableKeys, tableMinimum, toolButton,
} from "./wheel-dice-kit.js";

const SINGLES = ["win", "place", "show", "clear"];
const PICK_HEADS = { exacta: ["1st", "2nd"], quinella: ["Pick", "Pick"], trifecta: ["1st", "2nd", "3rd"] };
const keyOf = (ticket) => `${ticket.betType}:${ticket.picks.join("-")}`;
const total = (slip) => slip.reduce((sum, t) => sum + t.amount, 0);
const oneIn = (chance) => `about 1 in ${chance > 0.1 ? Number((1 / chance).toFixed(1)) : Math.round(1 / chance).toLocaleString("en-US")}`;

/** What $2 returns, as a win bet's odds against: used for the Longshot badge. */
const isLongshot = (ticket) => ticket.per2 >= 1200;

export function openBook(ctx, spec) {
  return liveScreen(ctx.runtime, spec.activityId, () => buildBook(ctx, spec));
}

function buildBook(ctx, spec) {
  const { session } = ctx;
  const { wallet } = session;
  const book = ctx.runtime[spec.bucket];
  const singles = spec.bets.filter((b) => SINGLES.includes(b));
  const exotics = spec.bets.filter((b) => !SINGLES.includes(b));
  const min = tableMinimum(ctx, spec.activityId, book.tier ?? ctx.runtime.stakeTier);
  const wordKey = spec.activityId.replace("_", "-");
  book.slip ??= [];
  book.sitting ??= { net: 0, events: 0 };
  let undo = [];
  let tab = "singles";
  let picks = [];
  let market = null;
  let running = false;
  let unreported = null;
  let closed = false;
  /** The odds card reads the field as it stands when it is opened. */
  const oddsFor = {};

  ctx.recordActivityVisitOnce(spec.activityId);

  // ── The parts ───────────────────────────────────────────────────────────
  const view = spec.createView();
  const heading = el("div", { className: "book-heading" });
  const note = el("p", { className: "book-note", role: "status" });
  const programme = el("div", { className: "book-programme" });
  const result = el("div", { className: "book-result", tabindex: "-1" });
  const slipList = el("ul", { className: "book-slip", "aria-label": "Your tickets" });
  const broke = el("div");
  const status = el("div");
  const tray = createTray(min);
  const readout = createReadout(spec.unit);
  readout.node.firstElementChild.firstChild.textContent = "Tickets ";
  const go = primaryButton(spec.runLabel, () => (book.phase === "result" ? nextCard() : run()));
  const tools = {
    undo: toolButton("undo", "Undo", "Z", () => { if (undo.length) { sfx("back"); book.slip = undo.pop(); paint(); } }),
    clear: toolButton("clear", "Clear", "C", () => { if (book.slip.length) { sfx("chips"); change([]); } }),
    rebet: toolButton("repeat", "Rebet", "R", () => rebet()),
  };
  const dock = tableDock({ tray, readout, tools: Object.values(tools), primary: go });

  // ── The slip ────────────────────────────────────────────────────────────
  const left = () => wallet.balance - total(book.slip);
  const say = (text) => { note.textContent = text; };
  const refuse = (text) => { say(text); note.classList.add("is-refused"); sfx("error"); };
  const change = (next) => { undo.push(book.slip); book.slip = next; paint(); };
  const nameOf = (number) => spec.nameOf(book.card.entries.find((e) => e.number === number));

  function addTicket(betType, chosen) {
    if (running || book.phase === "result") return false;
    const chips = tray.value;
    const per2 = market.price(betType, chosen);
    const ticket = { betType, picks: betType === "quinella" ? [...chosen].sort((a, b) => a - b) : [...chosen], per2 };
    const held = book.slip.find((t) => keyOf(t) === keyOf(ticket));
    const extra = held ? chips : Math.max(min, chips);
    if (!chips || extra > left()) {
      refuse(left() > 0 ? `That takes ${fmtChips(extra || min)}. You have ${fmtChips(left())} left to bet.` : "Every chip you have is already on a ticket.");
      return false;
    }
    sfx("chip");
    change(held ? book.slip.map((t) => (t === held ? { ...t, amount: t.amount + extra } : t)) : [...book.slip, { ...ticket, amount: extra }]);
    describe(betType, ticket.picks);
    return true;
  }

  const removeTicket = (ticket) => { sfx("chip"); change(book.slip.filter((t) => keyOf(t) !== keyOf(ticket))); };

  function rebet() {
    if (running || !book.last?.length || book.slip.length) return;
    const numbers = new Set(book.card.entries.map((e) => e.number));
    const again = book.last.filter((t) => t.picks.every((n) => numbers.has(n))).map((t) => ({ ...t, per2: market.price(t.betType, t.picks) }));
    if (!again.length) { refuse("None of your last numbers are running this time."); return; }
    if (total(again) > wallet.balance) { refuse(`Those tickets come to ${fmtChips(total(again))}. You have ${fmtChips(wallet.balance)}.`); return; }
    sfx("chips");
    change(again);
    say(again.length < book.last.length ? "Same numbers as last time, less the ones not running." : "Same numbers as last time, at today's prices.");
  }

  /** Say what a bet needs, pays, and how likely it is. */
  function describe(betType, chosen) {
    note.classList.remove("is-refused");
    const pays = payoffText(market.price(betType, chosen));
    const who = chosen.length === 1 ? nameOf(chosen[0]) : chosen.map((n) => `${n} ${nameOf(n)}`).join(betType === "quinella" ? " and " : ", then ");
    const chance = getSetting("odds") ? ` It comes in ${oneIn(market.chance(betType, chosen))}.` : "";
    say(`${BET_LABELS[betType]}, ${who}: ${BET_RULES[betType]}. $2 returns ${pays}.${chance}`);
  }
  const hint = () => { note.classList.remove("is-refused"); say(spec.hint); };

  // ── The programme ───────────────────────────────────────────────────────
  function priceCell(entry, betType) {
    const held = book.slip.find((t) => t.betType === betType && t.picks[0] === entry.number);
    const pays = payoffText(market.price(betType, [entry.number]));
    return el("button", {
      type: "button", className: `tote${held ? " is-held" : ""}`, "data-bet": betType, "data-number": String(entry.number),
      "aria-label": `${BET_LABELS[betType]} on ${entry.number}, ${spec.nameOf(entry)}. $2 returns ${pays}${held ? `. You have ${fmtChips(held.amount)} on it` : ""}`,
      onclick: () => addTicket(betType, [entry.number]),
      onpointerenter: () => describe(betType, [entry.number]),
      onfocus: () => describe(betType, [entry.number]),
    }, [el("span", { className: "tote__label", textContent: betType === "clear" ? "Clear" : BET_LABELS[betType] }), el("strong", { textContent: pays }), held ? betChip(held.amount) : null]);
  }

  function pickCell(entry, column) {
    const quinella = tab === "quinella";
    const on = quinella ? picks.includes(entry.number) : picks[column] === entry.number;
    return el("button", {
      type: "button", className: `tote tote--pick${on ? " is-held" : ""}`, "aria-pressed": String(on),
      "aria-label": `${entry.number}, ${spec.nameOf(entry)}, ${quinella ? "in the first two" : `to finish ${PICK_HEADS[tab][column]}`}`,
      onclick: () => {
        if (quinella) picks = on ? picks.filter((n) => n !== entry.number) : [...picks.slice(-1), entry.number];
        else {
          picks = PICK_HEADS[tab].map((_, i) => (i === column ? (on ? undefined : entry.number) : picks[i] === entry.number ? undefined : picks[i]));
        }
        sfx("click");
        paint();
      },
    }, [el("strong", { textContent: quinella ? (on ? "In" : "Pick") : PICK_HEADS[tab][column] })]);
  }

  function row(entry) {
    const point = () => view.look(entry.number);
    return el("li", { className: "runner", onpointerenter: point, onfocusin: point }, [
      spec.badge(entry),
      createHorseSpriteCanvas(entry.spriteId, { size: 78 }),
      el("div", { className: "runner__who" }, [el("strong", { textContent: spec.nameOf(entry) }), el("span", { textContent: spec.subtitle(entry) })]),
      el("dl", { className: "runner__facts" }, spec.facts(entry).map(([label, value, title]) => el("div", { title: title ?? "" }, [el("dt", { textContent: label }), el("dd", { textContent: value })]))),
      el("div", { className: `runner__prices runner__prices--${tab === "singles" ? singles.length : tab === "quinella" ? 1 : PICKS[tab]}` },
        tab === "singles" ? singles.map((b) => priceCell(entry, b)) : (tab === "quinella" ? [0] : PICK_HEADS[tab].map((_, i) => i)).map((i) => pickCell(entry, i))),
    ]);
  }

  function exoticBar() {
    const chosen = picks.filter(Boolean);
    const ready = chosen.length === PICKS[tab];
    const link = tab === "quinella" ? " and " : " then ";
    return el("div", { className: "exotic-bar" }, [
      el("p", {}, ready
        ? [el("strong", { textContent: `${BET_LABELS[tab]} ${chosen.join(tab === "quinella" ? " and " : "-")}` }), ` returns ${payoffText(market.price(tab, chosen))} for $2${getSetting("odds") ? `, ${oneIn(market.chance(tab, chosen))}` : ""}`]
        : [el("strong", { textContent: BET_LABELS[tab] }), `: ${BET_RULES[tab]}. ${chosen.length ? `You have ${chosen.join(link)}.` : `Pick ${PICKS[tab] === 2 ? "two" : "three"}.`}`]),
      el("button", {
        type: "button", className: "btn primary", disabled: ready ? null : "", textContent: `Bet ${fmtChips(Math.max(min, tray.value))}`,
        onclick: () => { if (addTicket(tab, chosen)) { picks = []; paint(); } },
      }),
    ]);
  }

  function paintProgramme() {
    const names = { singles: singles.length > 3 ? "Win, place, show, clear" : "Win, place, show" };
    const tabs = el("div", { className: "tabs", role: "tablist", "aria-label": "Kind of bet" }, ["singles", ...exotics].map((id) => el("button", {
      type: "button", role: "tab", "aria-selected": String(tab === id), textContent: names[id] ?? BET_LABELS[id],
      onclick: () => { tab = id; picks = []; sfx("click"); paint(); hint(); },
    })));
    programme.replaceChildren(
      tabs,
      el("ol", { className: "runners", onpointerleave: () => view.look(null) }, book.card.entries.map(row)),
      tab === "singles" ? el("p", { className: "dim book-small", textContent: "Prices are what $2 returns, stake included. Your ticket keeps the price it was written at." }) : exoticBar(),
    );
  }

  // ── Tickets ─────────────────────────────────────────────────────────────
  function ticketRow(ticket, { state = "", text = null } = {}) {
    const back = ticketReturn(ticket.amount, ticket.per2);
    return el("li", { className: `ticket ${state}`.trim(), "data-ticket": keyOf(ticket) }, [
      el("span", { className: "ticket__bet" }, [el("strong", { textContent: ticketName(ticket) }), el("span", { textContent: ticket.picks.map(nameOf).join(", ") })]),
      el("span", { className: "ticket__money" }, [el("strong", { textContent: fmtChips(ticket.amount) }), el("span", { textContent: text ?? `returns ${fmtChips(back)}` })]),
      running || book.phase === "result" ? null : el("button", { type: "button", className: "icon-btn ticket__drop", "aria-label": `Take back ${ticketName(ticket)}`, title: "Take back", textContent: "×", onclick: () => removeTicket(ticket) }),
    ]);
  }

  /** While the event runs, light the tickets that would cash as things stand. */
  function follow(order, extra = {}) {
    for (const node of slipList.children) {
      const ticket = book.live?.find((t) => keyOf(t) === node.dataset.ticket);
      if (!ticket) continue;
      const cashing = ticket.betType === "clear" ? extra.clear?.has(ticket.picks[0]) : order.length >= ticket.picks.length && ticketWins(ticket.betType, ticket.picks, order);
      node.classList.toggle("is-cashing", Boolean(cashing));
    }
  }

  // ── Off they go ─────────────────────────────────────────────────────────
  async function run() {
    if (running) return;
    const slip = book.slip;
    const stake = total(slip);
    if (stake > wallet.balance) { refuse(`Your tickets come to ${fmtChips(stake)}. You have ${fmtChips(wallet.balance)}.`); return; }
    if (stake && !wallet.debit(stake, spec.activityId, `${spec.title} tickets`)) { refuse("You do not have the chips for those tickets."); return; }
    running = true;
    showChips(ctx);
    const outcome = spec.simulate(book.card);
    const settled = slip.map((ticket) => ({ ticket, ...spec.settle(ticket, outcome) }));
    const paid = settled.reduce((sum, r) => sum + r.payout, 0);
    if (paid) wallet.credit(paid, spec.activityId, `${spec.title} payout`);
    spec.onSettled?.(session, book.card);
    if (stake) {
      book.sitting = { net: book.sitting.net + paid - stake, events: book.sitting.events + 1 };
      book.last = slip;
      unreported = { net: paid - stake, settled };
    }
    Object.assign(book, { slip: [], live: slip, settled, paid, stake });
    if (stake) leaveWord(session, wordKey, `Your last ${spec.title} ${spec.unit} finished while you were away. ${netWords(paid - stake, "You break even.")}`);
    saveQuietly(ctx);
    undo = [];
    if (slip.length) sfx("register");
    root.dataset.phase = "run";
    slipList.replaceChildren(...slip.map((t) => ticketRow(t)));
    view.scrollIntoView({ block: view.getBoundingClientRect().top < 80 ? "start" : "nearest" });
    const backed = new Set(slip.flatMap((t) => t.picks));
    await view.run(book.card, backed, follow);
    if (closed) return;
    running = false;
    book.phase = "result";
    clearWord(session, wordKey);
    showChips(ctx);
    report();
    paint();
    if (!slip.length) return;
    const net = paid - stake;
    const size = winSize(net, stake);
    if (size) celebrate(size); else sfx(net < 0 ? "lose" : "push");
    if (document.activeElement === document.body || root.contains(document.activeElement)) result.focus({ preventScroll: true });
  }

  /** Put the settled event on the record, once. */
  function report() {
    if (!unreported) return;
    const { net, settled } = unreported;
    unreported = null;
    ctx.recordActivityResult(spec.activityId, net, 1);
    trackWin(net, settled.map((r) => r.payout - r.ticket.amount));
    const winners = settled.filter((r) => r.won);
    if (winners.length) track("race_win", { game: spec.activityId });
    if (winners.some((r) => isLongshot(r.ticket))) track("longshot", { game: spec.activityId });
  }

  function verdict() {
    const { stake, paid, settled } = book;
    if (!settled.length) return "You sat that one out.";
    const net = paid - stake;
    if (net > 0) return `You win ${fmtChips(net)}.`;
    if (net === 0) return "You break even.";
    return paid ? `You get ${fmtChips(paid)} back, down ${fmtChips(-net)}.` : `No tickets cashed. You lose ${fmtChips(-net)}.`;
  }

  function paintResult() {
    const order = spec.order(book.card);
    const { rows, exotics: combos } = officialPayoffs(market.price, order, spec.bets);
    const cell = (value) => el("td", { textContent: value ? payoffText(value) : "" });
    const columns = ["win", "place", "show"].filter((b) => spec.bets.includes(b));
    result.replaceChildren(
      el("p", { className: `game__result${book.paid > book.stake ? " is-win" : book.stake ? " is-loss" : ""}`, role: "status", textContent: verdict() }),
      el("div", { className: "book-result__grid" }, [
        el("section", {}, [el("h2", { textContent: spec.standingsTitle }), el("ol", { className: "finish" }, spec.standings(book.card).map(({ entry, score, detail }, i) => el("li", {}, [
          el("span", { className: "finish__place", textContent: String(i + 1) }), spec.badge(entry),
          el("span", { className: "runner__who" }, [el("strong", { textContent: spec.nameOf(entry) }), detail ? el("span", { textContent: detail }) : null]),
          el("span", { className: "finish__score", textContent: score ?? "" }),
        ])))]),
        el("section", {}, [
          el("h2", { textContent: "Payoffs for $2" }),
          el("div", { className: "ledger-table-wrap" }, [el("table", { className: "ledger-table payoffs" }, [
            el("thead", {}, [el("tr", {}, ["", ...columns.map((b) => BET_LABELS[b])].map((h) => el("th", { scope: "col", textContent: h })))]),
            el("tbody", {}, rows.map((r) => el("tr", {}, [el("th", { scope: "row" }, [`${r.number} ${nameOf(r.number)}`]), ...columns.map((b) => cell(r[b]))]))),
          ])]),
          el("ul", { className: "payoff-list" }, [...combos.map((c) => el("li", {}, [ticketName(c), el("strong", { textContent: payoffText(c.per2) })])), ...(spec.extraPayoffs?.(book.card, market) ?? []).map(([label, per2]) => el("li", {}, [label, el("strong", { textContent: payoffText(per2) })]))]),
        ]),
        book.settled.length ? el("section", {}, [
          el("h2", { textContent: "Your tickets" }),
          el("ul", { className: "book-slip" }, book.settled.map((r) => ticketRow(r.ticket, { state: r.won ? "is-won" : "is-lost", text: r.won ? `pays ${fmtChips(r.payout)}` : "lost" }))),
        ]) : null,
      ]),
      view.replay ? el("button", { type: "button", className: "btn book-replay", textContent: "Watch it again", onclick: () => watchAgain() }) : null,
    );
  }

  async function watchAgain() {
    if (running) return;
    running = true;
    root.dataset.phase = "run";
    book.live = book.settled.map((r) => r.ticket);
    slipList.replaceChildren(...book.live.map((t) => ticketRow(t)));
    view.scrollIntoView({ block: "center" });
    await view.run(book.card, new Set(book.live.flatMap((t) => t.picks)), follow);
    if (closed) return;
    running = false;
    paint();
  }

  // ── A fresh card ────────────────────────────────────────────────────────
  function deal(card) {
    book.card = card;
    oddsFor.card = card;
    market = spec.market(card);
    heading.replaceChildren(el("h2", { textContent: spec.cardTitle(card) }), el("p", { className: "dim", textContent: spec.cardNote(card) }));
    view.setCard(card, (number) => market.price("win", [number]));
  }

  function nextCard() {
    if (running) return;
    sfx("click");
    Object.assign(book, { phase: "bet", settled: [], live: null });
    picks = [];
    result.replaceChildren();
    deal(spec.generate(session));
    hint();
    paint();
    root.scrollIntoView({ block: "start" });
  }

  function paint() {
    status.replaceChildren(ctx.statusBanner?.() ?? "");
    if (running) return;
    const done = book.phase === "result";
    root.dataset.phase = done ? "result" : "bet";
    tray.refresh(wallet.balance);
    readout.show(total(book.slip), book.sitting.net, book.sitting.events);
    tools.undo.disabled = done || !undo.length;
    tools.clear.disabled = done || !book.slip.length;
    tools.rebet.disabled = done || !book.last?.length || Boolean(book.slip.length);
    go.setLabel(done ? spec.nextLabel : book.slip.length ? spec.runLabel : spec.watchLabel);
    broke.replaceChildren(...(wallet.balance < min && !book.slip.length ? [brokeNote(ctx, min)] : []));
    if (done) { paintResult(); slipList.replaceChildren(); } else {
      const focus = document.activeElement?.closest?.(".tote")?.getAttribute("aria-label")?.split(".")[0];
      paintProgramme();
      slipList.replaceChildren(...book.slip.map((t) => ticketRow(t)));
      if (focus) [...programme.querySelectorAll(".tote")].find((b) => b.getAttribute("aria-label").startsWith(focus))?.focus({ preventScroll: true });
    }
  }

  function leave() {
    if (unreported) {
      const { net } = unreported;
      report();
      const outcome = net > 0 ? `You won ${fmtChips(net)}.` : net < 0 ? `You are down ${fmtChips(-net)}.` : "You broke even.";
      ctx.showStatus(`The ${spec.unit} finished without you. ${outcome}`, net > 0 ? "success" : "info");
    }
    teardownHostedView(ctx, spec.view);
    ctx.goBack();
  }

  const root = el("div", { className: "game tote-window", "data-phase": "bet" }, [
    gameTop(spec.title, { limits: `Tickets from ${fmtChips(min)}, no maximum`, extras: [spec.extra?.(), oddsButton(spec.activityId, oddsFor), leaveButton(leave)] }),
    el("div", { className: "book-notices" }, [status, broke]),
    el("div", { className: "book-room" }, [heading, view, note, result, programme, slipList]), dock,
  ]);
  const digits = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [String(i + 1), () => {
    const entry = book.card.entries[i];
    if (!entry || running || book.phase === "result") return;
    if (tab === "singles") addTicket("win", [entry.number]);
    else {
      const open = tab === "quinella" ? 0 : Math.max(0, PICK_HEADS[tab].findIndex((_, c) => !picks[c]));
      programme.querySelectorAll(".runner")[i].querySelectorAll(".tote")[open].click();
    }
  }]));
  const releaseKeys = tableKeys(ctx, root, {
    " ": () => go.click(), z: () => tools.undo.click(), c: () => tools.clear.click(), r: () => tools.rebet.click(), ...digits,
  });

  if (!book.card?.entries || (book.card.results && book.phase !== "result")) { book.card = spec.generate(session); book.phase = "bet"; }
  book.phase ??= "bet";
  book.settled ??= [];
  book.slip = book.slip.filter((t) => total([t]) > 0);
  deal(book.card);
  hint();
  if (book.phase === "result") view.showResult(book.card);

  root.update = paint;
  root.follow = (key) => { if (key === "odds" && !running && book.phase === "bet") { hint(); paint(); } };
  root.dispose = () => {
    closed = true;
    releaseKeys();
    view.close();
    if (unreported) { report(); ctx.persist(); }
    if (running) Object.assign(book, { card: null, phase: "bet", settled: [] });
  };
  return root;
}

