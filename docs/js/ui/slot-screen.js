/** Sitting at a slot machine: the cabinet, its controls and how each spin is shown. */
import { fmtChips, signedChips } from "../core.js";
import { track } from "../achievements.js";
import { hasArcadeSlotVoucher } from "../arcade/state.js";
import { machineOdds } from "../odds/slots.js";
import { getActivityTiming, rewardsTierId } from "../rewards-perks.js";
import { getSetting, pace, reducedMotion } from "../settings.js";
import { sfx } from "../sound.js";
import { clearWord, leaveWord, netWords } from "../while-away.js";
import { paytableEntries } from "../slots-ui.js";
import { poolBalance } from "../slots.js";
import { modalOpen } from "./dialogs.js";
import { el } from "./shell.js";
import { cabinetOf, cabinetStyle, topper } from "./slot-cabinets.js";
import { linePays, oneIn, openAutoSpin, openPaytable, percent, symbolRow, volatility } from "./slot-dialogs.js";
import { featureRules, openFeature } from "./slot-features.js";
import { betLadder, betLimits, betRange, playSpin, slotTier } from "./slot-play.js";
import { createReels } from "./slot-reels.js";
import { celebrate, countTo } from "./table-kit.js";
import { brokeNote, saveQuietly } from "./wheel-dice-kit.js";

const REELS_READABLE = 0.45;
const BIG_LINE = 50;
const RECENT_SPINS = 12;

const keyHints = () => el("dl", { className: "slotkeyhints", "aria-label": "Keys" }, [
  [["Space"], "Spin, or stop the reels"], [["←", "→"], "Change the bet"], [["M"], "Max bet"], [["A"], "Auto-spin"], [["I"], "Paytable and odds"],
].flatMap(([keys, does]) => [el("dt", {}, keys.map((key) => el("kbd", { textContent: key }))), el("dd", { textContent: does })]));

/** True when the first two reels have started a line worth holding your breath for. */
function isTease(machine, [a, b]) {
  return paytableEntries(machine).some(({ symbols, kind, pays }) => symbols.length === 3 && symbols[0] === a.name && symbols[1] === b.name && (kind !== "line" || pays >= BIG_LINE));
}

/** What happened, in words. */
function resultWords(machine, outcome) {
  const { win, bet, size, hit, feature, bonus, voucher } = outcome;
  const label = hit && paytableEntries(machine).find((e) => e.key === hit.key)?.label;
  const extra = bonus ? ` Your weekend bonus adds ${fmtChips(bonus)}.` : "";
  if (size === "loss") return voucher ? "No win. That spin was on the house." : "No win this time.";
  if (size === "push") return `${label}. Your ${fmtChips(bet)} comes back.${extra}`;
  if (size === "jackpot") return `The jackpot is yours: ${fmtChips(win)}.${extra}`;
  if (feature) return `${feature.name}: you win ${fmtChips(win)}.${extra}`;
  return `You win ${fmtChips(win)}. ${label}.${extra}`;
}

export function buildSlotScreen(ctx, leave) {
  const { session, runtime } = ctx;
  const { slots } = runtime;
  const { machine } = slots;
  const tier = slotTier(runtime);
  const cabinet = cabinetOf(machine);
  const speed = Math.max(REELS_READABLE, getActivityTiming(rewardsTierId(session)).speedMultiplier);
  const poolNow = () => poolBalance(session, machine.progressivePoolId, machine.progressiveSeed);

  let limits = betLimits(session, machine, tier);
  let ladder = betLadder(limits);
  let bet = Math.min(limits.maxBet, Math.max(limits.minBet, slots.lastBet ?? limits.minBet));
  let busy = false;
  let auto = null;
  let feature = null;
  let halted = false;
  let shownBalance = session.wallet.balance;
  let shownPool = machine.progressive ? poolNow() : 0;
  let best = 0;

  /* ── Parts ── */

  const reels = createReels(machine, tier.id);
  const glass = el("div", { className: "slotcab__glass" }, [reels.node, el("span", { className: "slotcab__shine", "aria-hidden": "true" })]);
  const plate = el("div", { className: "slotcab__plate", "aria-hidden": "true" });
  glass.appendChild(plate);
  const say = el("p", { className: "slotsay", role: "status", "aria-live": "polite", textContent: machine.tagline });
  const meter = (label, extra = "") => { const value = el("b"); return { value, node: el("div", { className: `slotmeter ${extra}` }, [el("span", { textContent: label }), value]) }; };
  const credit = meter("Chips");
  const won = meter("Win", "slotmeter--win");
  won.value.textContent = fmtChips(0);
  const betMeter = el("output", { className: "betstep__value", "aria-label": "Bet" });
  const down = el("button", { type: "button", className: "betstep__btn", "aria-label": "Bet less", textContent: "−", onclick: () => step(-1) });
  const up = el("button", { type: "button", className: "betstep__btn", "aria-label": "Bet more", textContent: "+", onclick: () => step(1) });
  const spinButton = el("button", { type: "button", className: "slot-spin-btn", onclick: () => press() }, [el("b"), el("span")]);
  const maxButton = el("button", { type: "button", className: "slotkey", textContent: "Max bet", onclick: () => setBet(limits.maxButton) });
  const autoButton = el("button", { type: "button", className: "slotkey", textContent: "Auto", onclick: () => (auto ? stopAuto("Auto-spin stopped.") : askAuto()) });
  const payButton = el("button", { type: "button", className: "slotkey", textContent: "Paytable", onclick: showPaytable });
  const free = el("p", { className: "slotfree", textContent: `Free spin ready: ${fmtChips(machine.minBet)} on the house. It cannot win the jackpot.`, hidden: "" });
  const broke = el("div");
  const betstep = el("div", { className: "betstep", role: "group", "aria-label": "Bet" }, [down, el("div", {}, [el("span", { textContent: "Bet" }), betMeter]), up]);

  const jackpotValue = el("b");
  const jackpotNote = el("span");
  const jackpot = machine.progressive ? el("div", { className: "slotpot" }, [el("i", { textContent: "Jackpot" }), jackpotValue, jackpotNote]) : null;

  const payRows = paytableEntries(machine).map((entry) => ({
    entry, value: el("b"), sub: el("small"),
  }));
  for (const row of payRows) row.node = el("li", { className: `is-${row.entry.kind}` }, [symbolRow(machine, row.entry), el("span", { className: "sr-only", textContent: row.entry.label }), el("div", {}, [row.value, row.sub])]);
  const payRail = el("aside", { className: "slotrail slotrail--pays", "aria-label": "Paytable" }, [el("h2", { textContent: "Pays" }), el("ol", {}, payRows.map((r) => r.node)), keyHints()]);

  const lastSpins = el("ol");
  const netValue = el("b");
  const netNote = el("p", { className: "dim" });
  const chart = el("div", { className: "slotchart", "aria-hidden": "true" });
  const oddsNote = el("dl", { className: "slotodds" });
  const infoRail = el("aside", { className: "slotrail slotrail--info", "aria-label": "Your session" }, [
    el("section", {}, [el("h2", { textContent: "This sitting" }), netValue, chart, netNote]),
    el("section", { className: "slotlast" }, [el("h2", { textContent: "Last spins" }), lastSpins]),
    machine.feature ? el("section", { className: "slotrail__feature" }, [symbolRow(machine, { symbols: machine.feature.key.split("|") }), el("h2", { textContent: machine.feature.name }), el("p", { textContent: featureRules(machine) })]) : null,
    getSetting("odds") ? el("section", {}, [el("h2", { textContent: "What it pays back" }), oddsNote]) : null,
  ]);

  const cabinetNode = el("div", { className: `slotcab slotcab--${cabinet.trim}` }, [
    topper(machine),
    jackpot,
    el("div", { className: "slotcab__body" }, [
      el("i", { className: "slotcab__lamp", "aria-hidden": "true" }), el("i", { className: "slotcab__lamp slotcab__lamp--r", "aria-hidden": "true" }),
      glass, say,
      el("div", { className: "slotdeck" }, [
        el("div", { className: "slotdeck__meters" }, [credit.node, won.node]),
        free,
        el("div", { className: "slotdeck__keys" }, [
          betstep, broke,
          el("div", { className: "slotkeys" }, [maxButton, autoButton, payButton]),
          spinButton,
        ]),
      ]),
    ]),
  ]);
  const root = el("div", { className: "slotplay", style: cabinetStyle(machine) }, [
    el("h1", { className: "sr-only", textContent: machine.name }),
    el("div", { className: "slotplay__bar" }, [
      el("button", { type: "button", className: "menu-btn back slotleave", onclick: () => { halt(); leave(); } }, [el("span", { className: "num", textContent: "0" }), "Leave machine"]),
      el("p", { textContent: `${tier.name}: ${betRange(machine, tier)} a spin` }),
    ]),
    el("div", { className: "slotplay__row" }, [payRail, cabinetNode, infoRail]),
  ]);

  /* ── Bets ── */

  function setBet(value) {
    if (busy || auto) return;
    bet = value;
    slots.lastBet = bet;
    sfx("chip");
    refresh();
  }
  function step(by) {
    const at = ladder.findIndex((v) => v >= bet);
    const next = ladder[Math.max(0, Math.min(ladder.length - 1, (at < 0 ? ladder.length - 1 : at) + by))];
    if (next !== bet) setBet(next);
  }

  /* ── What is on show ── */

  const cents = (n) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const affordable = () => hasArcadeSlotVoucher(session) || session.wallet.balance >= limits.minBet;

  function refresh() {
    limits = betLimits(session, machine, tier);
    ladder = betLadder(limits);
    if (!busy) {
      bet = Math.max(limits.minBet, Math.min(bet, Math.max(limits.maxBet, limits.minBet)));
      shownBalance = session.wallet.balance;
      if (machine.progressive) shownPool = poolNow();
    }
    const voucher = hasArcadeSlotVoucher(session) && !busy;
    credit.value.textContent = fmtChips(shownBalance);
    betMeter.textContent = fmtChips(bet);
    free.hidden = !voucher;
    const locked = busy || Boolean(auto);
    down.disabled = locked || bet <= limits.minBet;
    up.disabled = locked || bet >= limits.maxBet;
    maxButton.disabled = locked || bet === limits.maxButton || limits.maxButton < limits.minBet;
    autoButton.textContent = auto ? `Stop, ${auto.left} left` : "Auto";
    autoButton.disabled = !auto && (busy || !affordable());
    const short = !busy && !affordable();
    broke.replaceChildren(...(short ? [brokeNote(ctx, limits.minBet)] : []));
    betstep.hidden = short;
    const [big, small] = spinButton.children;
    big.textContent = feature ? "Next" : busy ? "Stop" : voucher ? "Free spin" : "Spin";
    small.textContent = feature ? "" : busy ? "the reels" : voucher ? "on the house" : fmtChips(bet);
    spinButton.classList.toggle("is-busy", busy);
    if (jackpot) {
      const plays = bet >= limits.qualifying;
      jackpotValue.textContent = cents(shownPool);
      jackpotNote.textContent = plays ? "You are playing for it" : `Bet ${fmtChips(limits.qualifying)} to play for it`;
      jackpot.classList.toggle("is-live", plays);
    }
    for (const row of payRows) {
      const pays = linePays(row.entry, { bet, pool: Math.floor(shownPool), qualifying: limits.qualifying });
      row.value.textContent = pays.main;
      row.sub.textContent = pays.sub;
    }
    if (!busy) refreshSession();
  }

  let oddsFor = null;
  function refreshSession() {
    netValue.textContent = signedChips(slots.sessionNet);
    netValue.className = slots.sessionNet > 0 ? "is-up" : slots.sessionNet < 0 ? "is-down" : "";
    netNote.textContent = slots.spins
      ? `${slots.spins.toLocaleString("en-US")} ${slots.spins === 1 ? "spin" : "spins"}${best ? `, best win ${fmtChips(best)}` : ""}`
      : "No spins yet";
    drawChart();
    const recent = slots.recent ?? [];
    lastSpins.replaceChildren(...recent.map(({ reels: names, net }) => el("li", {}, [
      symbolRow(machine, { symbols: names }), el("b", { className: net > 0 ? "is-up" : net < 0 ? "is-down" : "", textContent: signedChips(net) }),
    ])), ...Array.from({ length: RECENT_SPINS - recent.length }, () => el("li", { className: "is-empty", "aria-hidden": "true" }, [symbolRow(machine, { symbols: ["blank", "blank", "blank"] })])));
    if (getSetting("odds") && oddsFor !== bet) {
      oddsFor = bet;
      const odds = machineOdds(machine, tier.id, bet);
      const lines = [["Return", percent(odds.rtp)], ["Any pay", `${percent(odds.hit)} of spins`], ["Swings", volatility(odds.sd)]];
      if (odds.jackpot) lines.push(["Jackpot", oneIn(odds.jackpot.chance)]);
      if (odds.feature) lines.push([machine.feature.name, oneIn(odds.feature.chance)]);
      oddsNote.replaceChildren(...lines.flatMap(([k, v]) => [el("dt", { textContent: k }), el("dd", { textContent: v })]));
    }
  }

  function drawChart() {
    const points = [0, ...(slots.history ?? [])];
    if (points.length < 3) { chart.replaceChildren(); return; }
    const lo = Math.min(...points);
    const hi = Math.max(...points, lo + 1);
    const y = (v) => (44 - ((v - lo) / (hi - lo)) * 40).toFixed(1);
    const path = points.map((v, i) => `${((i / (points.length - 1)) * 200).toFixed(1)} ${y(v)}`).join("L");
    chart.innerHTML = `<svg viewBox="0 0 200 48" preserveAspectRatio="none"><path d="M0 ${y(0)}H200" class="slotchart__zero"/><path d="M${path}" class="slotchart__line"/></svg>`;
  }

  function markRow(hit, outcome) {
    const kind = outcome?.jackpot ? "jackpot" : outcome?.feature ? "feature" : null;
    for (const row of payRows) {
      const on = Boolean(hit) && row.entry.key === hit.key && (kind ? row.entry.kind === kind : row.entry.kind !== "jackpot");
      row.node.classList.toggle("is-hit", on);
    }
  }

  /** Save, and let the host's own chip count catch up. */
  const settle = () => { ctx.persist(); ctx.render(); };

  /* ── A spin ── */

  function press() {
    if (feature) { feature.advance(); return; }
    if (reels.spinning) { reels.slam(); return; }
    if (!busy) spin();
  }

  async function spin() {
    if (busy || halted) return;
    if (!affordable()) {
      stopAuto();
      say.textContent = `The smallest bet here is ${fmtChips(limits.minBet)}. You have ${fmtChips(session.wallet.balance)}.`;
      sfx("error");
      return;
    }
    const outcome = playSpin(session, slots, tier, bet, settle);
    if (!outcome) { stopAuto(); refresh(); return; }
    // Bank the settled result now; the host's own save and balance follow the reels.
    leaveWord(session, "slots-play", `Your last spin on ${machine.name} finished while you were away. ${netWords(outcome.net)}`);
    saveQuietly(ctx);
    track("slot", { machine: machine.id });
    busy = true;
    slots.spinning = true;
    if (auto) auto.left -= 1;
    shownBalance = outcome.balanceBefore;
    reels.clear();
    markRow(null);
    cabinetNode.dataset.mood = "spin";
    plate.className = "slotcab__plate";
    stopCount(credit.value);
    showWin(0, 0);
    say.textContent = "Good luck.";
    say.className = "slotsay";
    refresh();

    await reels.spin(outcome.reels.map((r) => r.name), { speed, tease: isTease(machine, outcome.reels) });
    if (halted) return;
    if (outcome.feature) await playFeature(outcome);
    if (halted) return;
    present(outcome);
  }

  /* A count still running would write over the next figure: countTo only takes over when it animates. */
  const stopCount = (node) => { node._count = null; };
  let winShown = 0;
  /** Count the win display to an amount. It lights up only when that beats the bet. */
  function showWin(amount, ms = 420, lit = amount > 0) {
    won.node.classList.toggle("is-on", lit);
    stopCount(won.value);
    countTo(won.value, winShown, amount, { ms });
    winShown = amount;
  }

  async function playFeature(outcome) {
    track("slot_feature");
    reels.highlight(3, 1600);
    markRow(outcome.hit, outcome);
    say.textContent = `Three of them! Next: ${machine.feature.name}.`;
    sfx("bigWin");
    const byItself = Boolean(auto) && !auto.stopOnFeature;
    if (auto?.stopOnFeature) auto = null;
    await new Promise((resolve) => setTimeout(resolve, pace(1300)));
    if (halted) return;
    feature = openFeature({ host: glass, machine, feature: outcome.feature, bet: outcome.bet, reels, auto: byItself, say: (text) => { say.textContent = text; }, total: showWin });
    refresh();
    await feature.done;
    feature = null;
    if (halted) return;
    reels.show(outcome.reels.map((r) => r.name));
    spinButton.focus({ preventScroll: true });
  }

  /** Everything has landed: say it, light it, count it, and only then cheer. */
  function present(outcome) {
    const { size, win, bonus, hit } = outcome;
    const paid = win + bonus;
    busy = false;
    slots.spinning = false;
    clearWord(session, "slots-play");
    best = Math.max(best, size === "push" ? 0 : paid);
    slots.recent = [{ reels: outcome.reels.map((r) => r.name), net: outcome.net }, ...(slots.recent ?? [])].slice(0, RECENT_SPINS);
    markRow(hit, outcome);
    say.textContent = resultWords(machine, outcome);
    say.className = `slotsay is-${size}`;
    cabinetNode.dataset.mood = ["loss", "push"].includes(size) ? "" : size;
    if (hit) reels.highlight(hit.count, size === "push" ? 900 : 4200);
    settle();
    if (paid) {
      showWin(paid, size === "win" || size === "push" ? 600 : 1800, size !== "push");
      countTo(credit.value, outcome.balanceBefore, outcome.balanceAfter, { ms: 700 });
    }
    if (size === "push") sfx("push");
    else if (size === "win") celebrate("small");
    else if (size !== "loss") {
      celebrate(size === "big" ? "big" : "jackpot");
      plate.replaceChildren(el("span", { textContent: size === "jackpot" ? "Jackpot" : size === "mega" ? "Huge win" : "Big win" }), el("b"));
      countTo(plate.lastElementChild, 0, paid, { ms: 1700 });
      plate.classList.add("is-on");
    }
    if (outcome.jackpot) track("jackpot");
    if (auto) nextAuto(outcome);
  }

  /* ── Auto-spin ── */

  function askAuto() {
    if (busy || !affordable()) return;
    openAutoSpin({
      machine, bet, balance: session.wallet.balance,
      onStart(plan) { auto = { ...plan, from: slots.sessionNet }; refresh(); spin(); },
    });
  }

  function stopAuto(message = null) {
    if (!auto) return;
    auto = null;
    if (message) say.textContent = message;
    refresh();
  }

  function nextAuto({ size, win, bet: staked }) {
    const behind = auto.from - slots.sessionNet;
    const reason = size === "jackpot" ? "" : win >= auto.winStop * staked ? "Auto-spin stopped on the win."
      : behind >= auto.lossLimit ? `Auto-spin stopped: you are down ${fmtChips(behind)}.`
        : session.wallet.balance < bet ? "Auto-spin stopped: not enough chips for another."
          : auto.left <= 0 ? "Auto-spin finished." : null;
    if (reason != null) { stopAuto(`${say.textContent} ${reason}`.trim()); return; }
    refresh();
    const hold = { loss: 260, push: 700, win: 1200, big: 2600, mega: 3600 }[size];
    const mine = auto;
    setTimeout(() => { if (auto === mine && !halted && !modalOpen()) spin(); else if (auto === mine) stopAuto(); }, pace(hold));
  }

  /* ── Keys and coming and going ── */

  function showPaytable() {
    if (auto) stopAuto("Auto-spin stopped.");
    openPaytable({ machine, tier, bet, pool: Math.floor(shownPool), slots });
  }

  const KEYS = {
    " ": press, Enter: press, ArrowUp: () => step(1), ArrowRight: () => step(1), ArrowDown: () => step(-1), ArrowLeft: () => step(-1),
    m: () => { if (!maxButton.disabled) maxButton.click(); }, a: () => { if (!autoButton.disabled) autoButton.click(); }, i: showPaytable,
  };
  function onKey(event) {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || !root.isConnected || modalOpen() || ctx.rewardsPhone?.isOpen?.()) return;
    const target = event.target;
    if (target instanceof Element && target.closest("input, select, textarea")) return;
    const pressing = event.key === " " || event.key === "Enter";
    if (pressing && target instanceof Element && target.closest("button, a")) return;
    const action = KEYS[event.key.length === 1 ? event.key.toLowerCase() : event.key];
    if (!action) return;
    event.preventDefault();
    action();
  }
  document.addEventListener("keydown", onKey);

  /** Stop everything that moves. Chips are already settled. */
  function halt() {
    if (halted) return;
    halted = true;
    auto = null;
    slots.spinning = false;
    feature?.close();
    reels.dispose();
    document.removeEventListener("keydown", onKey);
  }

  reels.show((slots.last?.reels ?? machine.symbols.slice(0, 3)).map((r) => r.name));
  root.update = refresh;
  root.halt = halt;
  root.dispose = halt;
  // The host moves focus to the first button, which is Leave. The machine wants Spin.
  requestAnimationFrame(() => { if (!halted && root.isConnected) spinButton.focus({ preventScroll: true }); });
  if (reducedMotion()) root.classList.add("is-still");
  return root;
}
