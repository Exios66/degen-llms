/** The roulette table: a wheel that shows the drawn number, and a felt you bet on with chips. */
import { track, trackWin } from "../achievements.js";
import { teardownHostedView } from "../activity-teardown.js";
import { fmtChips } from "../core.js";
import { SPOTS, appendSpinHistory, layoutProblem, settleSpin, spinWheel, wheelColor } from "../roulette.js";
import { isSalonVenue } from "../salon-exclusives.js";
import { sfx } from "../sound.js";
import { clearWord, leaveWord } from "../while-away.js";
import { openModal } from "./dialogs.js";
import { celebrate, dealerSpot, gameTop, leaveButton, liveScreen, oddsButton, tableFelt, winSize } from "./table-kit.js";
import { createFlatWheel } from "./wheel-2d.js";
import {
  betChip, brokeNote, clubPace, createReadout, createTray, limitsText, primaryButton, saveQuietly, showChips, tableDock, tableKeys, tableMinimum,
  toolButton, wireFelt,
} from "./wheel-dice-kit.js";
import { createClipView } from "./wheel-dice-view.js";
import { createFelt, createRacetrack } from "./wheel-felt.js";
import { ROTOR_SPEED, planSpin, restingWheel } from "./wheel-motion.js";

const sum = (bets) => Object.values(bets).reduce((total, amount) => total + amount, 0);

/** "17 black. You win $350." */
function headline({ number, color, net, returned }) {
  const landed = `${number}${number ? ` ${color}` : ""}.`;
  if (net > 0) return `${landed} You win ${fmtChips(net)}.`;
  if (net === 0) return `${landed} You break even.`;
  return returned ? `${landed} You get ${fmtChips(returned)} back, down ${fmtChips(-net)}.` : `${landed} You lose ${fmtChips(-net)}.`;
}

export function buildRouletteRenderers(ctx) {
  const { el, runtime } = ctx;

  function buildTable() {
    const table = runtime.roulette;
    const { wallet } = ctx.session;
    table.bets ??= {};
    table.undo ??= [];
    const rules = { laPartage: isSalonVenue(runtime) };
    const min = tableMinimum(ctx, "roulette", table.tier ?? runtime.stakeTier);
    let takingOff = false;
    let rotor = 0;
    let watched = false;
    let lastSpin = null;
    ctx.recordActivityVisitOnce("roulette");

    // ── The wheel ─────────────────────────────────────────────────────────
    const wheel = createClipView({
      className: "rl-wheel",
      label: "Roulette wheel",
      flat: createFlatWheel,
      solid: async () => {
        const [{ createSolidWheel }] = await Promise.all([import("./wheel-3d.js"), document.fonts.load('700 40px "Figtree Variable"')]);
        return (host) => createSolidWheel(host, { felt: tableFelt(runtime) });
      },
      rest: (seconds) => {
        const slowing = 1.6 * (1 - Math.exp(-seconds / 1.6));
        const pullBack = Math.min(1, Math.max(0, (seconds - 1.6) / 1.4));
        return {
          ...restingWheel(table.lastNumber, rotor + ROTOR_SPEED * (slowing * 0.8 + seconds * 0.2)),
          close: watched ? 1 - pullBack * pullBack * (3 - 2 * pullBack) : 0,
        };
      },
    });

    // ── What is said ──────────────────────────────────────────────────────
    const result = el("p", { className: "game__result", role: "status" });
    const detail = el("p", { className: "rl-detail" });
    const landed = el("div", { className: "rl-landed", "aria-hidden": "true" });
    const say = (text, kind = "", more = "") => {
      result.textContent = text || "Place your bets.";
      result.className = `game__result${kind ? ` is-${kind}` : ""}`;
      detail.textContent = more;
      landed.replaceChildren();
    };
    const refuse = (text) => { say(text, "refused"); sfx("error"); };
    const dealer = dealerSpot(ctx, "roulette");
    const info = el("p", { className: "rl-info" });
    const broke = el("div");
    const recent = el("div", { className: "rl-recent" });
    const notes = el("div");

    // ── Placing bets ──────────────────────────────────────────────────────
    const felt = createFelt();
    const tray = createTray(min);
    const left = () => wallet.balance - sum(table.bets);

    const change = (next) => {
      table.undo.push(table.bets);
      table.bets = next;
      table.outcome = null;
      say("");
      paint();
    };

    /** Add chips to several spots at once, or none of them. */
    const addBets = (units) => {
      if (table.spinning) return;
      const next = { ...table.bets };
      for (const [id, count] of Object.entries(units)) {
        const wanted = (next[id] ?? 0) + tray.value * count;
        next[id] = SPOTS.get(id).inside ? wanted : Math.max(min, wanted);
      }
      const extra = sum(next) - sum(table.bets);
      if (!tray.value || extra > left()) {
        refuse(left() > 0 ? `That takes ${fmtChips(extra || min)}. You have ${fmtChips(left())} left to bet.` : "Every chip you have is already on the table.");
        return;
      }
      sfx(Object.keys(units).length > 1 ? "chips" : "chip");
      change(next);
    };

    const takeOff = (id) => {
      if (table.spinning || !table.bets[id]) return;
      const { [id]: gone, ...rest } = table.bets;
      sfx("chip");
      change(rest);
      info.textContent = `${fmtChips(gone)} taken off ${SPOTS.get(id).label.toLowerCase()}.`;
    };

    const undo = () => {
      if (table.spinning || !table.undo.length) return;
      table.bets = table.undo.pop();
      sfx("back");
      paint();
    };
    const clear = () => { if (!table.spinning && sum(table.bets)) { sfx("chips"); change({}); } };
    const rebet = () => {
      if (table.spinning || !table.lastBets) return false;
      if (sum(table.lastBets) > wallet.balance) { refuse(`Your last bets came to ${fmtChips(sum(table.lastBets))}. You have ${fmtChips(wallet.balance)}.`); return false; }
      sfx("chips");
      change({ ...table.lastBets });
      return true;
    };
    const double = () => {
      if (table.spinning) return;
      if (!sum(table.bets) && !rebet()) return;
      if (sum(table.bets) > left()) { refuse(`Doubling takes ${fmtChips(sum(table.bets))} more. You have ${fmtChips(left())}.`); return; }
      sfx("chips");
      change(Object.fromEntries(Object.entries(table.bets).map(([id, amount]) => [id, amount * 2])));
    };
    const setTakingOff = (on) => {
      takingOff = on;
      root.classList.toggle("is-taking-off", on);
      tools.lift.setAttribute("aria-pressed", String(on));
      describe(null);
    };

    const describe = (id) => {
      if (id == null) {
        felt.cover(null);
        info.textContent = takingOff ? "Tap a bet to take it off." : "Bet on a number, on a line between numbers, or on a box outside.";
        return;
      }
      const spot = SPOTS.get(id);
      felt.cover(spot.numbers);
      const down = table.bets[id] ? ` You have ${fmtChips(table.bets[id])} here.` : "";
      info.textContent = `${spot.label} pays ${spot.payout} to 1.${rules.laPartage && spot.group === "even" ? " Zero returns half." : ""}${down}`;
    };
    wireFelt(felt.node, { onBet: (id) => (takingOff ? takeOff(id) : addBets({ [id]: 1 })), onTakeOff: takeOff, onPoint: describe });
    const racetrack = createRacetrack({
      onBet: addBets,
      onPoint: (numbers, text) => { if (numbers) { felt.cover(numbers); info.textContent = `${text}.`; } else describe(null); },
    });

    // ── A spin ────────────────────────────────────────────────────────────
    async function spin() {
      if (table.spinning) { wheel.skip(); return; }
      if (!sum(table.bets) && table.lastBets && !rebet()) return;
      const problem = layoutProblem(table.bets, { minBet: min, balance: wallet.balance });
      if (problem) { refuse(problem); return; }
      const bets = table.bets;
      if (!wallet.debit(sum(bets), "roulette", "Roulette bets")) { refuse("You do not have the chips for that layout."); return; }
      showChips(ctx);

      const number = spinWheel();
      const outcome = settleSpin(bets, number, rules);
      if (outcome.returned) wallet.credit(outcome.returned, "roulette", `Roulette pays on ${number}`);
      Object.assign(table, {
        spinning: true, outcome, lastNumber: number, lastBets: bets, bets: {}, undo: [],
        spins: table.spins + 1, sessionNet: table.sessionNet + outcome.net,
      });
      lastSpin = outcome;
      table.history = appendSpinHistory(table.history, number);
      leaveWord(ctx.session, "roulette", `Your last roulette spin landed on ${headline(outcome)}`);
      saveQuietly(ctx);

      setTakingOff(false);
      describe(null);
      felt.mark(null);
      root.classList.add("is-spinning");
      for (const tool of Object.values(tools)) tool.disabled = true;
      go.setLabel("Skip");
      say("No more bets.");
      dealer.say("deal");
      if (root.getBoundingClientRect().top < -40 || wheel.node.getBoundingClientRect().top < 0) wheel.node.scrollIntoView({ block: "center", behavior: "smooth" });

      const plan = planSpin(number, Math.floor(performance.now() * 1000), rotor);
      await wheel.play({ ...plan, rumble: { freq: 640, gain: 0.05, rate: 11 } }, clubPace(ctx, plan.seconds * 1000));
      if (root.closed) return;
      rotor = plan.at(plan.seconds).rotor;
      watched = true;
      table.spinning = false;
      root.classList.remove("is-spinning");
      wheel.refresh();
      clearWord(ctx.session, "roulette");
      showChips(ctx);
      reveal(outcome);
    }

    function reveal(outcome) {
      paint();
      const paid = outcome.results.filter((r) => r.win);
      say(headline(outcome), outcome.net > 0 ? "win" : outcome.net < 0 ? "loss" : "", paid.slice(0, 4).map((r) => `${r.reason}.`).join(" "));
      landed.replaceChildren(pocket(outcome.number, "is-new"));
      dealer.say(outcome.net > 0 ? "win" : outcome.net < 0 ? "lose" : "push");
      if (outcome.results.some((r) => r.outcome === "win" && r.id.startsWith("straight"))) track("straight_up");
      countWin();
      const size = winSize(outcome.net, outcome.staked);
      if (size) celebrate(size);
      else sfx(outcome.net < 0 ? "lose" : "push");
    }

    const countWin = () => { if (lastSpin) trackWin(lastSpin.net, lastSpin.results.map((r) => r.win - r.stake)); };

    // ── Past results ──────────────────────────────────────────────────────
    const pocket = (n, className = "") => el("span", { className: `rl-pocket rl-pocket--${wheelColor(n)} ${className}`.trim(), textContent: String(n) });

    function openHistory() {
      const seen = table.history.map((h) => h.number);
      const counts = Array.from({ length: 37 }, (_, n) => ({ n, times: seen.filter((s) => s === n).length }));
      const repeats = counts.filter((c) => c.times > 1).sort((a, b) => b.times - a.times || a.n - b.n);
      const share = (test) => `${Math.round((seen.filter(test).length / seen.length) * 100)}%`;
      const row = (label, list, note) => el("div", { className: "rl-stat" }, [el("strong", { textContent: label }), el("span", { className: "rl-stat__row" }, list), note ? el("span", { className: "dim", textContent: note }) : null]);
      const missing = counts.filter((c) => !c.times).map((c) => pocket(c.n));
      openModal({
        title: `Last ${seen.length} result${seen.length === 1 ? "" : "s"}`,
        body: [
          el("div", { className: "rl-stat__row" }, table.history.map((h) => pocket(h.number))),
          repeats.length ? row("Came up most", repeats.slice(0, 5).map((c) => el("span", { className: "rl-count" }, [pocket(c.n), `${c.times}`]))) : null,
          seen.length >= 20 && missing.length ? row("Not seen yet", missing) : null,
          el("p", { textContent: `Red ${share((n) => wheelColor(n) === "red")}, black ${share((n) => wheelColor(n) === "black")}, zero ${share((n) => n === 0)}.` }),
          el("p", { className: "dim", textContent: "This is a record, not a forecast. The wheel has no memory: every number has the same 1 in 37 chance on the next spin, however long it has been away." }),
        ].filter(Boolean),
      });
    }

    // ── Drawing the state ─────────────────────────────────────────────────
    const go = primaryButton("Spin", () => spin());
    const readout = createReadout("spin");
    const tools = {
      undo: toolButton("undo", "Undo", "Z", undo),
      clear: toolButton("clear", "Clear", "C", clear),
      rebet: toolButton("repeat", "Rebet", "R", rebet),
      double: toolButton("double", "Double", "D", double),
      lift: toolButton("lift", "Take off", "X", () => setTakingOff(!takingOff), { "aria-pressed": "false" }),
    };

    function paint() {
      notes.replaceChildren(ctx.statusBanner() ?? "");
      if (table.spinning) return;
      const total = sum(table.bets);
      const { outcome } = table;
      felt.setChips(outcome && !total
        ? outcome.results.map((r) => ({ id: r.id, node: betChip(r.win > r.stake ? r.win : r.stake, `is-${r.outcome}`) }))
        : Object.entries(table.bets).map(([id, amount]) => ({ id, node: betChip(amount) })));
      felt.mark(table.lastNumber);
      tray.refresh(wallet.balance);
      readout.show(total, table.sessionNet, table.spins);
      tools.undo.disabled = !table.undo.length;
      tools.clear.disabled = tools.lift.disabled = !total;
      tools.rebet.disabled = !table.lastBets || Boolean(total);
      tools.double.disabled = !total && !table.lastBets;
      go.setLabel(!total && table.lastBets && sum(table.lastBets) <= wallet.balance ? "Rebet and spin" : "Spin");
      broke.replaceChildren(...(wallet.balance < min ? [brokeNote(ctx, min)] : []));
      recent.replaceChildren(...(table.history.length
        ? [...table.history.slice(0, 16).map((h, i) => pocket(h.number, i ? "" : "is-new")),
          el("button", { type: "button", className: "odds-note", textContent: "All results", onclick: openHistory })]
        : [el("span", { className: "dim", textContent: "Results show up here after the first spin." })]));
    }

    const leave = () => { teardownHostedView(ctx, "roulette"); ctx.goBack(); };
    const root = el("div", { className: "game roulette" }, [
      gameTop(rules.laPartage ? "French roulette" : "Roulette", {
        limits: limitsText(min), extras: [dealer, oddsButton("roulette", rules), leaveButton(leave, "Leave table")],
      }),
      notes,
      el("div", { className: "rl-room" }, [
        el("div", { className: "rl-side" }, [wheel.node, el("div", { className: "rl-news" }, [landed, result, detail, broke])]),
        el("div", { className: "rl-main" }, [
          recent,
          el("div", { className: "game__felt rl-felt", "data-felt": tableFelt(runtime) }, [felt.node, info, racetrack]),
        ]),
      ]),
      tableDock({ tray, readout, tools: Object.values(tools), primary: go }),
    ]);

    const releaseKeys = tableKeys(ctx, root, {
      " ": spin, z: undo, c: clear, r: rebet, d: double, x: () => { if (takingOff || sum(table.bets)) setTakingOff(!takingOff); },
    });
    describe(null);
    say("");
    root.update = paint;
    root.follow = (key) => { if (key === "felt") wheel.remake(); };
    root.dispose = () => {
      // Someone who leaves while the ball runs has been paid already.
      countWin();
      releaseKeys();
      wheel.dispose();
      table.spinning = false;
    };
    return root;
  }

  return { roulette: () => liveScreen(runtime, "roulette", buildTable) };
}
