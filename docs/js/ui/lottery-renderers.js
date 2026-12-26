/** The lottery counter: a rack of tickets, scratch cards you rub, and two draw machines. */
import { openOddsCard } from "./odds-card.js";
import { track, trackWin } from "../achievements.js";
import { ACTIVITIES, fmtChips, signedChips } from "../core.js";
import {
  JACKPOT, MAX_LINES, MEGA_BALLS, MEGA_BALL_MAX, MEGA_POWERBALL_MAX, TICKET_ORDER, TICKET_TYPES, currentJackpot, megaPrize,
  playLines, playsFor, quickPickDigits, quickPickMega, resolveScratcher, rollJackpot, scaledTicketPrice, settlePendingLottery, ticketKind,
} from "../lottery.js";
import { prizeTable } from "../odds/lottery.js";
import { sfx } from "../sound.js";
import { getTierPayoutBoost } from "../stakes.js";
import { getActivityBranding } from "../strip-destinations.js";
import { clearWord, leaveWord } from "../while-away.js";
import { openModal, toast } from "./dialogs.js";
import { ticketArt } from "./lottery-art.js";
import { ballEl, ballMachine } from "./lottery-machine.js";
import { scratchTicket } from "./lottery-scratch.js";
import { screenKeys } from "./screen-keys.js";
import { celebrate, countTo, gameTop, leaveButton, liveScreen, oddsButton, winSize } from "./table-kit.js";
import { saveQuietly } from "./wheel-dice-kit.js";

const ID = "lottery";
const LETTERS = "ABCDE";
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const count = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function buildLotteryRenderers(ctx) {
  const { el, goBack, render, persist, recordActivityVisitOnce, clearActivityVisit, recordActivityResult } = ctx;
  const { runtime } = ctx;

  const key = (letter) => el("kbd", { textContent: letter });
  const cashierButton = () => el("button", { type: "button", className: "btn", textContent: "Go to the cashier", onclick: () => { runtime.lottery.resume = runtime.lottery.lastTicketId; ctx.pushView("cashier"); } });
  const hasCashier = () => !ctx.hasView || ctx.hasView("cashier");

  function renderLottery() {
    return liveScreen(runtime, ID, buildCounter);
  }

  function buildCounter() {
    const L = runtime.lottery;
    recordActivityVisitOnce(ID);
    persist();
    const tierId = L.tier?.id ?? runtime.stakeTier?.id ?? null;
    const boost = getTierPayoutBoost(tierId);
    const priceOf = (ticketId) => scaledTicketPrice(TICKET_TYPES[ticketId].price, tierId);
    const jackpotFor = (ticketId) => megaPrize(ticketId, priceOf(ticketId), MEGA_BALLS, true, currentJackpot(ctx.session));

    /** Tickets of this visit, newest first: { result }. A trip to the cashier does not end the visit. */
    if (!L.tickets) L.wallet = [];
    const wallet = (L.wallet ??= []);
    const status = el("p", { className: "game__result lottery__status", role: "status" });
    const heard = el("p", { className: "sr-only", "aria-live": "polite" });
    const walletButton = el("button", { type: "button", className: "btn small lottery__wallet", onclick: openWallet }, ["My tickets"]);
    const stage = el("div", { className: "lottery__stage" });
    const wayOut = leaveButton(() => (page.back ?? leave)());
    const root = el("div", { className: "game lottery" }, [
      gameTop(getActivityBranding(ctx.session, ID, ACTIVITIES[ID].name).name, {
        limits: boost > 1 ? `${L.tier?.name ?? runtime.stakeTier?.name} tickets: ${boost} times the price, ${boost} times the prizes` : null,
        extras: [walletButton, oddsHere(), wayOut],
      }),
      stage, heard,
    ]);
    /** The page on the counter right now: { paint, keys, hides, dispose }. `hides` names a ticket not revealed yet. */
    let page = {};
    const press = (letter) => () => page.keys?.[letter] ?? null;
    const stopKeys = screenKeys(ctx, root, Object.fromEntries(["b", "q", "a", "s", "r", "t"].map((k) => [k, press(k)])));

    function oddsHere() {
      const button = oddsButton(ID);
      button.onclick = () => openOddsCard(ID, { jackpot: currentJackpot(ctx.session) });
      return button;
    }

    function show(next) {
      page.dispose?.();
      page = {};
      say("");
      const { nodes, ...rest } = next;
      stage.replaceChildren(...nodes.filter(Boolean));
      page = rest;
      wayOut.querySelector(".wd-leave__words").textContent = page.back ? "Back" : "Leave";
      walletButton.textContent = wallet.length ? `My tickets (${wallet.length})` : "My tickets";
    }

    function say(text, tone = "") {
      status.textContent = text;
      status.className = `game__result lottery__status ${tone}`.trim();
    }

    /** What to do with a page nobody has bought from yet, or what it would take to buy. */
    function invite(price, text) {
      const short = ctx.session.wallet.balance < price;
      say(short ? `You need ${fmtChips(price)} for this ticket.` : text);
      page.afford = short ? () => { if (ctx.session.wallet.balance >= price) { page.afford = null; say(text); } } : null;
    }

    /**
     * Pay for a ticket and settle it. The win is in the wallet and in the save before
     * anything is shown, but the balance on screen only moves once you have seen why.
     */
    function buy(price, label, decide) {
      if (!ctx.session.wallet.debit(price, ID, label)) {
        sfx("error");
        say(`You need ${fmtChips(price)} for that ticket.`);
        return null;
      }
      persist();
      render();
      const result = decide();
      L.pendingOutcome = { result, price };
      settlePendingLottery(ctx.session, L);
      leaveWord(ctx.session, "lottery", `Your ${result.name} ticket was settled while you were away. ${result.win ? `It wins ${fmtChips(result.win)}.` : "It had no prize."}`);
      saveQuietly(ctx);
      wallet.unshift({ result });
      walletButton.textContent = `My tickets (${wallet.length})`;
      sfx("register");
      return result;
    }

    /** Tell the player what a ticket did, once it has been revealed. */
    function announce({ win, price }) {
      clearWord(ctx.session, "lottery");
      persist();
      render();
      const net = win - price;
      trackWin(net);
      if (win && net <= 0) { say(`You win ${fmtChips(win)}${net ? ` back from ${fmtChips(price)}` : ", your money back"}`); sfx("push"); return; }
      say(win ? `You win ${fmtChips(win)}` : "No prize this time", win ? "is-win" : "is-loss");
      const size = winSize(net, price);
      if (size) celebrate(size); else sfx("lose");
    }

    /* ── The counter ─────────────────────────────────────────────────────── */

    function counterPage() {
      const card = (ticketId) => el("button", { type: "button", className: `lottery-ticket-card lottery-ticket-card--${ticketKind(ticketId)}`, onclick: () => { sfx("click"); open(ticketId); } }, [
        el("span", { className: "lottery-ticket-card__art", innerHTML: ticketArt(ticketId) }),
        el("span", { className: "lottery-ticket-card__name", textContent: TICKET_TYPES[ticketId].name }),
        el("span", { className: "lottery-ticket-card__price", textContent: fmtChips(priceOf(ticketId)) }),
        el("span", { className: "lottery-ticket-card__text", textContent: ticketKind(ticketId) === "mega" ? `Play for ${fmtChips(jackpotFor(ticketId))}` : TICKET_TYPES[ticketId].description }),
      ]);
      const shelf = (heading, kind) => el("section", { className: "lottery__shelf" }, [
        el("h2", { textContent: heading }),
        el("div", { className: `lottery__rack lottery__rack--${kind}` }, TICKET_ORDER.filter((id) => ticketKind(id) === kind).map(card)),
      ]);
      const spent = wallet.reduce((sum, { result }) => sum + result.price, 0);
      const won = wallet.reduce((sum, { result }) => sum + result.win, 0);
      show({
        nodes: [
          jackpotSign("mega", () => open("mega")),
          shelf("Scratch tickets", "scratch"),
          shelf("Pick your digits", "pick"),
          shelf("Mega draws", "mega"),
          wallet.length ? el("p", { className: "dim", textContent: `This visit: ${count(wallet.length, "ticket")} for ${fmtChips(spent)}, prizes of ${fmtChips(won)}. That is ${signedChips(won - spent)}.` }) : null,
        ],
      });
    }

    function jackpotSign(ticketId, onclick = null) {
      const jackpot = currentJackpot(ctx.session);
      const amount = el("strong", { className: "jackpot__amount" });
      const meter = el("div", { className: "meter", role: "img", "aria-label": "How close the jackpot is to its cap" }, [el("i")]);
      meter.style.setProperty("--v", `${Math.round(100 * (0.06 + 0.94 * ((jackpot - JACKPOT.start) / (JACKPOT.cap - JACKPOT.start))))}%`);
      const shown = jackpotFor(ticketId);
      amount.textContent = fmtChips(shown);
      if (onclick) countTo(amount, Math.round(shown * 0.98), shown, { ms: 1100 });
      return el(onclick ? "button" : "div", { className: "jackpot", ...(onclick ? { type: "button", onclick } : {}) }, [
        el("span", { className: "jackpot__sign", textContent: "Mega jackpot" }), amount, meter,
        el("span", { className: "jackpot__text", textContent: `Grows with every draw until somebody hits it, up to ${fmtChips(megaPrize(ticketId, priceOf(ticketId), MEGA_BALLS, true, JACKPOT.cap))}` }),
      ]);
    }

    function open(ticketId) {
      L.lastTicketId = ticketId;
      if (ticketKind(ticketId) === "scratch") scratchPage(ticketId); else drawPage(ticketId);
      root.scrollIntoView({ block: "start" });
      window.scrollTo?.({ top: 0 });
    }

    /* ── Scratch tickets ─────────────────────────────────────────────────── */

    function scratchPage(ticketId) {
      const price = priceOf(ticketId);
      const { name } = TICKET_TYPES[ticketId];
      let result = null;
      let seen = true;
      const ticket = scratchTicket(ticketId, price, { onOpen: (text) => { heard.textContent = text; }, onDone: reveal });

      const buyButton = el("button", { type: "button", className: "btn primary big", onclick: buyTicket });
      const nextButton = el("button", { type: "button", className: "btn", onclick: () => ticket.scratchNext() }, ["Scratch one spot", key("S")]);
      const allButton = el("button", { type: "button", className: "btn primary big", onclick: () => ticket.revealAll() }, ["Reveal all", key("R")]);
      const turnButton = el("button", { type: "button", className: "btn lottery__turn", onclick: () => { sfx("flip"); paint(ticket.turn()); } });

      const chipsButton = cashierButton();

      function paint(turned = ticket.node.classList.contains("is-turned")) {
        turnButton.replaceChildren(turned ? "Back to the front" : "Prizes on the back", key("T"));
        buyButton.replaceChildren(result ? `Another for ${fmtChips(price)}` : `Buy for ${fmtChips(price)}`, key("B"));
        buyButton.disabled = ctx.session.wallet.balance < price;
        buyButton.hidden = ticket.live;
        chipsButton.hidden = ticket.live || !buyButton.disabled || !hasCashier();
        nextButton.hidden = allButton.hidden = !ticket.live;
      }

      function buyTicket() {
        const bought = buy(price, name, () => resolveScratcher(ticketId, { price }));
        if (!bought) return;
        result = bought;
        seen = false;
        ticket.turn(false);
        ticket.load(result);
        say("Rub the foil to scratch it off");
        paint();
        allButton.focus({ preventScroll: true });
      }

      function reveal() {
        seen = true;
        if (result.win) track("scratch_win", 1);
        announce(result);
        paint();
        if (document.activeElement === document.body || !document.activeElement?.isConnected || document.activeElement.hidden) buyButton.focus({ preventScroll: true });
      }

      show({
        nodes: [
          el("div", { className: "lottery__table" }, [ticket.node]),
          el("div", { className: "game__dock lottery__dock" }, [status, el("div", { className: "action-bar" }, [buyButton, allButton, nextButton, chipsButton, turnButton])]),
        ],
        back: counterPage,
        paint,
        keys: { b: buyButton, s: nextButton, r: allButton, t: turnButton },
        hides: (bought) => !seen && bought === result,
        dispose: () => { ticket.dispose(); if (!seen) unseen(result); },
      });
      paint();
      invite(price, "Buy the ticket, then rub off the foil");
    }

    /** A ticket put down before it was finished: say what it did, so no win goes unnoticed. */
    function unseen(result) {
      clearWord(ctx.session, "lottery");
      if (result.win && ticketKind(result.ticketId) === "scratch") track("scratch_win", 1);
      trackWin(result.win - result.price);
      persist();
      toast({ title: result.name, text: result.win ? `Your unfinished ticket wins ${fmtChips(result.win)}.` : "Your unfinished ticket had no prize.", icon: "star" });
    }

    /* ── Draw games ──────────────────────────────────────────────────────── */

    function drawPage(ticketId) {
      const ticket = TICKET_TYPES[ticketId];
      const isMega = ticket.kind === "mega";
      const price = priceOf(ticketId);
      const quickLine = (play = "straight") => {
        if (isMega) return quickPickMega();
        const digits = quickPickDigits(ticket.digits);
        return { digits, play: playsFor(digits).some((p) => p.id === play) ? play : "straight" };
      };
      const lines = [quickLine()];
      let active = 0;
      let slot = 0;
      let result = null;
      let drawing = false;
      let landed = 0;

      const missing = (line) => (isMega ? MEGA_BALLS - line.balls.length + (line.mega ? 0 : 1) : line.digits.filter((d) => d == null).length);
      const machine = isMega
        ? ballMachine({ slots: 6, numbers: range(1, MEGA_BALL_MAX), megaNumbers: range(1, MEGA_POWERBALL_MAX) })
        : ballMachine({ slots: ticket.digits, numbers: range(0, 9) });
      const jackpotHost = el("div", { className: "lottery__pot" });
      const slip = el("div", { className: "slip__pick" });
      const list = el("div", { className: "slip__lines" });
      const drawButton = el("button", { type: "button", className: "btn primary big", onclick: play });
      const skipButton = el("button", { type: "button", className: "btn big", onclick: () => machine.skip() }, ["Skip", key("S")]);
      const quickButton = el("button", { type: "button", className: "btn", onclick: quickPick }, ["Quick pick", key("Q")]);
      const addButton = el("button", { type: "button", className: "btn", onclick: addLine }, ["Add a line", key("A")]);

      const chipsButton = cashierButton();

      /** Any change to the slip puts the last draw away. */
      function edit(change) {
        if (drawing) return;
        if (result) { result = null; machine.clear(); say("Pick your numbers or keep these"); }
        change();
        paint();
      }

      function quickPick() {
        sfx("shuffle");
        edit(() => { lines[active] = quickLine(lines[active].play); });
      }

      function addLine() {
        sfx("click");
        edit(() => { lines.push(quickLine(lines[active].play)); active = lines.length - 1; slot = 0; });
      }

      const isHit = (line, n, mega) => result && result.draw.slice(0, landed).some((d, i) => d === n && (i === MEGA_BALLS) === mega);

      function lineBalls(line, i) {
        if (isMega) {
          return [
            ...[...line.balls, ...Array(MEGA_BALLS - line.balls.length).fill(null)].map((n) => (n ? ballEl(n, { className: isHit(line, n, false) ? "is-hit" : "" }) : el("span", { className: "lotto-ball lotto-ball--blank" }))),
            line.mega ? ballEl(line.mega, { mega: true, className: isHit(line, line.mega, true) ? "is-hit" : "" }) : el("span", { className: "lotto-ball lotto-ball--blank lotto-ball--mega" }),
          ];
        }
        const pool = result ? result.draw.slice(0, landed) : [];
        return line.digits.map((d, at) => {
          if (d == null) return el("span", { className: "lotto-ball lotto-ball--blank" });
          let hit = false;
          if (line.play === "straight") hit = at < pool.length && pool[at] === d;
          else { const found = pool.indexOf(d); if (found >= 0) { hit = true; pool.splice(found, 1); } }
          return ballEl(d, { className: `${hit ? "is-hit" : ""} ${i === active && at === slot && !result && !drawing ? "is-next" : ""}` });
        });
      }

      function paintLines() {
        list.replaceChildren(...lines.map((line, i) => {
          const scored = result && !drawing ? result.lines[i] : null;
          const left = missing(line);
          const note = scored ? (scored.win ? `Wins ${fmtChips(scored.win)}` : "No prize") : left ? `${left} to pick` : isMega ? "" : playsFor(line.digits).find((p) => p.id === line.play)?.label ?? "";
          return el("div", { className: `slip__line ${scored?.win ? "is-win" : ""}`.trim() }, [
            el("button", { type: "button", className: "slip__choose", "aria-pressed": String(i === active), "aria-label": `Line ${LETTERS[i]}: ${isMega ? `${line.balls.join(", ")} and Megaball ${line.mega ?? "not picked"}` : line.digits.join(" ")}. ${note}`, onclick: () => { active = i; slot = 0; paint(); } }, [
              el("b", { textContent: LETTERS[i] }), el("span", { className: "slip__balls" }, lineBalls(line, i)), el("span", { className: "slip__note", textContent: note }),
            ]),
            lines.length > 1 && !drawing ? el("button", { type: "button", className: "icon-btn slip__remove", "aria-label": `Remove line ${LETTERS[i]}`, textContent: "\u00d7", onclick: () => edit(() => { lines.splice(i, 1); active = Math.min(active, lines.length - 1); }) }) : null,
          ]);
        }));
      }

      function megaPicker(line) {
        const board = (heading, max, chosen, mega) => el("div", { className: "slip__board", role: "group", "aria-label": heading }, [
          el("p", { className: "slip__heading" }, [heading, el("span", { className: "dim", textContent: mega ? "1 number" : `${chosen.length} of ${MEGA_BALLS}` })]),
          el("div", { className: `slip__grid ${mega ? "slip__grid--mega" : ""}`.trim() }, range(1, max).map((n) => el("button", {
            type: "button", textContent: String(n), "aria-pressed": String(chosen.includes(n)), "data-n": String(n), disabled: drawing,
            onclick: () => {
              if (!mega && !chosen.includes(n) && chosen.length === MEGA_BALLS) { sfx("error"); say("Five numbers are picked. Tap one again to take it off."); return; }
              sfx("tick");
              edit(() => {
                if (mega) line.mega = line.mega === n ? null : n;
                else line.balls = chosen.includes(n) ? chosen.filter((b) => b !== n) : [...chosen, n].sort((a, b) => a - b);
              });
            },
          }))),
        ]);
        return [board("Lucky numbers", MEGA_BALL_MAX, line.balls, false), board("Megaball", MEGA_POWERBALL_MAX, line.mega ? [line.mega] : [], true)];
      }

      function digitPicker(line) {
        const plays = missing(line) ? playsFor(range(0, ticket.digits - 1)) : playsFor(line.digits);
        return [
          el("div", { className: "slip__digits", role: "group", "aria-label": "Your digits" }, line.digits.map((d, i) => el("button", {
            type: "button", textContent: d ?? "", "aria-pressed": String(i === slot), "aria-label": `Digit ${i + 1}: ${d ?? "empty"}`, disabled: drawing, onclick: () => { slot = i; sfx("click"); paint(); },
          }))),
          el("div", { className: "slip__pad", role: "group", "aria-label": "Digits" }, range(0, 9).map((n) => el("button", {
            type: "button", textContent: String(n), "data-n": String(n), disabled: drawing,
            onclick: () => {
              sfx("tick");
              edit(() => {
                line.digits[slot] = n;
                slot = (slot + 1) % ticket.digits;
                if (!missing(line) && !playsFor(line.digits).some((p) => p.id === line.play)) line.play = "straight";
              });
            },
          }))),
          plays.length > 1 ? el("div", { className: "tabs", role: "tablist", "aria-label": "How to play them" }, plays.map((p) => el("button", { type: "button", role: "tab", textContent: p.label, title: p.text, disabled: drawing, "aria-selected": String(p.id === line.play), onclick: () => { sfx("click"); edit(() => { line.play = p.id; }); } }))) : null,
          paysTable(line, plays),
        ].filter(Boolean);
      }

      /** What each way of playing these digits pays, with the chosen one lit. */
      function paysTable(line, plays) {
        if (missing(line)) return el("p", { className: "slip__pays", textContent: "Pick every digit to see what the line pays." });
        const row = (play) => prizeTable(ticketId, { price, digits: line.digits, play: play.id }).map(({ label, prize, chance }, i) => el("tr", { className: play.id === line.play ? "is-chosen" : "" }, [
          el("th", { scope: "row", textContent: i ? "" : play.label }), el("td", { textContent: label }),
          el("td", { textContent: fmtChips(prize) }), el("td", { textContent: `1 in ${Math.round(1 / chance).toLocaleString("en-US")}` }),
        ]));
        return el("table", { className: "slip__table" }, [
          el("thead", {}, [el("tr", {}, ["Play", "Your digits come up", "Pays", "Chance"].map((t) => el("th", { scope: "col", textContent: t })))]),
          el("tbody", {}, plays.flatMap(row)),
        ]);
      }

      function paintButtons() {
        const total = price * lines.length;
        const open = lines.findIndex((line) => missing(line) > 0);
        drawButton.replaceChildren(open >= 0 ? `Finish line ${LETTERS[open]}` : `${result && !drawing ? "Draw again" : "Buy and draw"}, ${fmtChips(total)}`, key("B"));
        drawButton.disabled = open >= 0 || ctx.session.wallet.balance < total;
        drawButton.hidden = drawing;
        skipButton.hidden = !drawing;
        chipsButton.hidden = drawing || ctx.session.wallet.balance >= total || !hasCashier();
        quickButton.disabled = drawing;
        addButton.disabled = drawing || lines.length >= MAX_LINES || ctx.session.wallet.balance < total + price;
      }

      function paint() {
        const held = document.activeElement;
        const picked = slip.contains(held) ? held.dataset.n : null;
        const board = picked && [...slip.children].findIndex((c) => c.contains(held));
        slip.replaceChildren(...(isMega ? megaPicker(lines[active]) : digitPicker(lines[active])));
        if (picked) slip.children[board]?.querySelector(`[data-n="${picked}"]`)?.focus({ preventScroll: true });
        paintLines();
        paintButtons();
      }

      function paintJackpot() {
        if (isMega) jackpotHost.replaceChildren(jackpotSign(ticketId));
      }

      async function play() {
        const jackpot = currentJackpot(ctx.session);
        const bought = buy(price * lines.length, ticket.name, () => {
          const outcome = playLines(ticketId, lines, price, { jackpot });
          if (isMega) rollJackpot(ctx.session, outcome.jackpot);
          return outcome;
        });
        if (!bought) return;
        result = bought;
        drawing = true;
        landed = 0;
        say("The balls are in the air");
        paint();
        skipButton.focus({ preventScroll: true });
        machine.node.scrollIntoView({ block: "nearest" });
        await machine.run(result.draw, (n, i) => {
          landed = i + 1;
          heard.textContent = `${isMega && i === MEGA_BALLS ? "Megaball" : "Ball"} ${n}`;
          paintLines();
        });
        if (!drawing) return;
        drawing = false;
        announce(result);
        paintJackpot();
        paint();
        drawButton.focus({ preventScroll: true });
      }

      show({
        nodes: [
          el("div", { className: "lottery__draw" }, [
            el("section", { className: "lottery__drum", "aria-label": "The draw" }, [
              el("h2", { textContent: ticket.name }), machine.node, list, jackpotHost,
              isMega ? prizeList(ticketId, price) : null,
            ]),
            el("section", { className: "slip", "aria-label": "Your play slip" }, [slip]),
          ]),
          el("div", { className: "game__dock lottery__dock" }, [status, el("div", { className: "action-bar" }, [drawButton, skipButton, chipsButton, quickButton, addButton])]),
        ],
        back: counterPage,
        paint,
        keys: { b: drawButton, s: skipButton, q: quickButton, a: addButton },
        hides: (bought) => drawing && bought === result,
        dispose: () => { const cut = drawing; drawing = false; machine.dispose(); if (cut) unseen(result); },
      });
      paintJackpot();
      paint();
      invite(price, "Pick your numbers or keep these");
    }

    function prizeList(ticketId, price) {
      const rows = [[5, true], [5, false], [4, true], [4, false], [3, true], [3, false], [2, true], [2, false], [1, true], [0, true]];
      return el("details", { className: "slip__prizes" }, [
        el("summary", { textContent: "What each match pays" }),
        el("ul", {}, rows.map(([matched, hit]) => el("li", {}, [
          el("span", { textContent: matched ? `${matched} number${matched > 1 ? "s" : ""}${hit ? " and Megaball" : ""}` : "Megaball only" }),
          el("strong", { textContent: matched === 5 && hit ? "Jackpot" : fmtChips(megaPrize(ticketId, price, matched, hit)) }),
        ]))),
      ]);
    }

    /* ── Wallet ──────────────────────────────────────────────────────────── */

    function openWallet() {
      const done = wallet.filter(({ result }) => !page.hides?.(result));
      const row = ({ result }) => {
        const { ticketId, name, price, win, lines, draw } = result;
        const mega = ticketKind(ticketId) === "mega";
        const balls = (numbers, hits) => numbers.map((n, i) => ballEl(n, { mega: mega && i === MEGA_BALLS, className: hits?.(n, i) ? "is-hit" : "" }));
        return el("div", { className: "wallet__ticket" }, [
          el("div", { className: "wallet__art", innerHTML: ticketArt(ticketId) }),
          el("div", {}, [
            el("p", { className: "wallet__name" }, [el("strong", { textContent: name }), el("span", { className: "dim", textContent: fmtChips(price) })]),
            ...(lines ? [
              el("p", { className: "wallet__line" }, ["Drawn", el("span", { className: "slip__balls" }, balls(draw))]),
              ...lines.map((line, i) => el("p", { className: "wallet__line" }, [`Line ${LETTERS[i]}`, el("span", { className: "slip__balls" }, balls(line.playerPicks, (n, at) => (mega ? (at === MEGA_BALLS ? n === draw[MEGA_BALLS] : draw.slice(0, MEGA_BALLS).includes(n)) : line.play === "straight" ? draw[at] === n : draw.includes(n))))])),
            ] : []),
          ]),
          el("strong", { className: win ? "success" : "dim", textContent: win ? `Won ${fmtChips(win)}` : "No prize" }),
        ]);
      };
      const spent = done.reduce((sum, { result }) => sum + result.price, 0);
      const won = done.reduce((sum, { result }) => sum + result.win, 0);
      openModal({
        title: "My tickets",
        className: "lottery-wallet",
        body: done.length ? [
          el("p", { textContent: `${count(done.length, "ticket")} checked. You spent ${fmtChips(spent)} and won ${fmtChips(won)}.` }),
          el("div", { className: "wallet" }, done.map(row)),
        ] : el("p", { textContent: "Tickets you buy on this visit are kept here with their results, checked and paid." }),
      });
    }

    function leave() {
      page.dispose?.();
      page = {};
      if (L.tickets) recordActivityResult(ID, L.sessionNet, L.tickets);
      L.sessionNet = 0;
      L.tickets = 0;
      clearActivityVisit(ID);
      persist();
      goBack();
    }

    root.update = () => { page.paint?.(); page.afford?.(); };
    root.dispose = () => { page.dispose?.(); page = {}; stopKeys(); };
    const { resume } = L;
    L.resume = null;
    if (resume) open(resume); else counterPage();
    return root;
  }

  return { lottery: renderLottery };
}
