/** The craps table: a layout you bet on with chips, dice thrown to the drawn roll, and a guide for beginners. */
import { track, trackWin } from "../achievements.js";
import { teardownHostedView } from "../activity-teardown.js";
import { fmtChips } from "../core.js";
import { BETS, CrapsTable, placeBet, stickCall, takeDownAll, takeDownBet } from "../craps.js";
import { isSalonVenue } from "../salon-exclusives.js";
import { getSetting, touchOnly } from "../settings.js";
import { sfx } from "../sound.js";
import { clearWord, leaveWord, netWords } from "../while-away.js";
import { createCrapsFelt, dieFace, explainBet } from "./dice-felt.js";
import { createFlatDice } from "./dice-2d.js";
import { planThrow, restingDice } from "./dice-motion.js";
import { confirmDialog } from "./dialogs.js";
import { celebrate, dealerSpot, fly, gameTop, leaveButton, liveScreen, oddsButton, tableFelt, wait, winSize } from "./table-kit.js";
import {
  betChip, brokeNote, clubPace, createReadout, createTray, limitsText, primaryButton, saveQuietly, showChips, tableDock, tableKeys, tableMinimum,
  toolButton, wireFelt,
} from "./wheel-dice-kit.js";
import { createClipView } from "./wheel-dice-view.js";

const lower = (id) => BETS[id].label.toLowerCase();
const listed = (items) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);

/** What the roll did to the player's bets, in one line. */
function verdict({ net, events, point, pointBefore }) {
  if (net > 0) return `You win ${fmtChips(net)}.`;
  if (net < 0) return `You lose ${fmtChips(-net)}.`;
  if (events.some((e) => e.result === "win")) return "You break even.";
  if (events.some((e) => e.result === "push")) return "Your bet is returned.";
  if (events.some((e) => e.result === "move")) return `Your come bet moves to the ${BETS[events.find((e) => e.to).to].number}.`;
  // The stick call has just said that a point is on, and the puck says which.
  return point && !pointBefore ? "" : "Nothing decided. Roll again.";
}

/** Line by line for anything that needs explaining. */
function breakdown({ events }) {
  const wins = events.filter((e) => e.result === "win").map((e) => `${BETS[e.id].label} wins ${fmtChips(e.profit)}`);
  const losses = events.filter((e) => e.result === "lose").map((e) => lower(e.id));
  const back = events.filter((e) => e.result === "return").map((e) => `${BETS[e.id].label} were off, so ${fmtChips(e.back)} comes back`);
  return [...wins, losses.length && (wins.length || losses.length > 1) ? `Lost: ${listed(losses.slice(0, 4))}${losses.length > 4 ? " and more" : ""}` : "", ...back].filter(Boolean).slice(0, 4).map((line) => `${line}.`).join(" ");
}

/**
 * What a beginner could sensibly do next: a sentence and up to three bets.
 * @param {CrapsTable} table
 * @param {{ minBet?: number, balance?: number }} [purse] what a bet costs here and what is left to pay for it
 */
export function advise(table, { minBet = 1, balance = Infinity } = {}) {
  const { point, bets } = table;
  const short = balance < table.least("pass", minBet);
  if (short && !table.onTable) {
    return { text: balance > 0 ? "Hardways and one-roll bets still start at $1, but the house keeps far more of those. The cashier is the better stop." : "The cashier can put you back in the game.", bets: [] };
  }
  if (short && !bets.pass && !bets.dont) return { text: `${point ? `The point is ${point}. ` : ""}Roll to decide the bets you have up.`, bets: [] };
  if (!point) {
    if (bets.pass || bets.dont) return { text: `Come-out roll. ${bets.pass ? "7 or 11 wins, 2, 3 or 12 loses" : "2 or 3 wins, 7 or 11 loses, 12 is returned"}. Any other number becomes the point.`, bets: [] };
    return { text: "Come-out roll. Start on the pass line: 7 or 11 wins, 2, 3 or 12 loses, and any other number becomes the point.", bets: ["pass", "dont"] };
  }
  const place = [6, 8].filter((n) => n !== point && !bets[`place_${n}`] && !bets[`come_${n}`]).map((n) => `place_${n}`).slice(0, 1);
  for (const [flat, odds] of [["pass", "pass_odds"], ["dont", "dont_odds"]]) {
    if (!bets[flat]) continue;
    const goal = flat === "pass" ? `roll ${point} before a 7` : `roll a 7 before ${point}`;
    if (balance < (bets[odds] ? table.least("come", minBet) : table.unit(odds))) return { text: `The point is ${point}: ${goal} to win. You have what you can afford on the table, so roll.`, bets: [] };
    return bets[odds]
      ? { text: `The point is ${point}: ${goal} to win. A come bet or a place bet puts another number to work.`, bets: ["come", ...place] }
      : { text: `The point is ${point}: ${goal} to win. Odds behind your line pay the true chance, the only bet here with no house edge.`, bets: [odds, "come", ...place] };
  }
  return { text: `The point is ${point}. The line is closed until it is decided, but a come bet works the same way from this roll.`, bets: ["come", ...place] };
}

export function buildCrapsRenderers(ctx) {
  const { el, runtime } = ctx;

  function buildTable() {
    const sitting = runtime.craps;
    const { session } = ctx;
    const { wallet } = session;
    const stats = session.statFor("craps");
    const min = tableMinimum(ctx, "craps", sitting.tier ?? runtime.stakeTier);
    const waiting = !sitting.table && stats.table;
    const table = (sitting.table ??= stats.table ? CrapsTable.fromJSON(stats.table) : new CrapsTable());
    table.oddsRule = isSalonVenue(runtime) ? "10x" : "3-4-5x";
    sitting.undo ??= [];
    let takingOff = false;
    let lastRoll = null;
    ctx.recordActivityVisitOnce("craps");

    /** Working bets are saved with the slot, so a closed tab never swallows them. */
    const keepTable = () => {
      if (table.onTable) stats.table = table.toJSON();
      else delete stats.table;
    };

    // ── The dice ──────────────────────────────────────────────────────────
    let pose = restingDice(table.lastRoll ? [table.lastRoll.die1, table.lastRoll.die2] : [3, 4]);
    const felting = { felt: tableFelt(runtime) };
    const dice = createClipView({
      className: "cr-dice",
      label: "The dice",
      flat: (host) => createFlatDice(host, felting),
      solid: async () => {
        const { createSolidDice } = await import("./dice-3d.js");
        return (host) => createSolidDice(host, felting);
      },
      rest: () => pose,
    });

    // ── What is said ──────────────────────────────────────────────────────
    const result = el("p", { className: "game__result", role: "status" });
    const detail = el("p", { className: "cr-detail" });
    const say = (text, kind = "", more = "") => {
      result.textContent = text || (table.point ? "Place your bets, or roll." : "Place your bets.");
      result.className = `game__result${kind ? ` is-${kind}` : ""}`;
      detail.textContent = more;
    };
    const refuse = (text) => { say(text, "refused"); sfx("error"); };
    const dealer = dealerSpot(ctx, "craps");
    const guideText = el("p");
    const guideBets = el("div", { className: "cr-guide__bets" });
    const guide = el("section", { className: "cr-guide", "aria-label": "What you can bet now" }, [guideText, guideBets]);
    const info = el("p", { className: "cr-info" });
    const past = el("div", { className: "cr-past", role: "img" });
    const puck = el("p", { className: "cr-state" });
    const broke = el("div");
    const notes = el("div");

    // ── Placing bets ──────────────────────────────────────────────────────
    const felt = createCrapsFelt();
    const tray = createTray(min);
    const changed = () => { keepTable(); showChips(ctx); paint(); };

    const bet = (id) => {
      if (sitting.rolling) return;
      const spec = { minBet: min, balance: wallet.balance };
      const closed = table.closed(id);
      if (closed) { refuse(closed); return; }
      const amount = table.suggest(id, tray.value || min, spec);
      const problem = amount ? placeBet(table, wallet, id, amount, spec) : table.problem(id, table.unit(id), spec) ?? "You do not have the chips for that.";
      if (problem) { refuse(problem); return; }
      sitting.undo.push([id, amount]);
      sfx("chip");
      say("");
      changed();
      describe(id);
    };

    /** Take a bet down; where odds sit on a come bet, the odds come off first. */
    const takeOff = (id) => {
      if (sitting.rolling) return;
      const target = table.bets[id] ? id : BETS[id].flat;
      if (!table.bets[target]) return;
      const back = takeDownBet(table, wallet, target);
      if (!back) { refuse(`${BETS[target].label} is a contract once its number is set, so it stays until it is decided.`); return; }
      sitting.undo = sitting.undo.filter(([other]) => table.bets[other]);
      sfx("chip");
      say(`${fmtChips(back)} back from ${lower(target)}.`);
      changed();
    };

    const undo = () => {
      const last = !sitting.rolling && sitting.undo.pop();
      if (!last) return;
      takeDownBet(table, wallet, ...last);
      sfx("back");
      changed();
    };
    const clear = () => {
      if (sitting.rolling || !takeDownAll(table, wallet)) return;
      sitting.undo = [];
      sfx("chips");
      changed();
    };

    /** Put several bets down, skipping any the table will not take. Returns how many went on. */
    const layDown = (amounts) => {
      let placed = 0;
      for (const [id, amount] of Object.entries(amounts)) {
        if (amount <= 0 || placeBet(table, wallet, id, amount, { minBet: min })) continue;
        sitting.undo.push([id, amount]);
        placed += 1;
      }
      if (placed) { sfx("chips"); say(""); changed(); }
      return placed;
    };
    const missing = () => Object.fromEntries(Object.entries(sitting.lastBets ?? {})
      .map(([id, amount]) => [id, amount - (table.bets[id] ?? 0)])
      .filter(([id, amount]) => amount > 0 && !table.closed(id)));
    const rebet = () => {
      if (sitting.rolling) return false;
      if (layDown(missing())) return true;
      refuse(Object.keys(missing()).length ? "You do not have the chips to repeat those bets." : "Those bets cannot be repeated at this point.");
      return false;
    };
    const doubled = () => Object.fromEntries(Object.keys(table.bets).filter((id) => !table.closed(id)).map((id) => {
      const room = BETS[id].kind === "odds" ? table.maxOdds(id) - table.bets[id] : Infinity;
      return [id, Math.min(table.bets[id], room - (Number.isFinite(room) ? room % table.unit(id) : 0))];
    }).filter(([, amount]) => amount > 0));
    const double = () => {
      if (sitting.rolling || !Object.keys(doubled()).length) return;
      const need = Object.values(doubled()).reduce((a, b) => a + b, 0);
      if (need > wallet.balance) refuse(`Doubling takes ${fmtChips(need)} more. You have ${fmtChips(wallet.balance)}.`);
      else layDown(doubled());
    };
    const setTakingOff = (on) => {
      takingOff = on;
      root.classList.toggle("is-taking-off", on);
      tools.lift.setAttribute("aria-pressed", String(on));
      describe(null);
    };

    const hint = touchOnly()
      ? "Tap a bet to put a chip on it and see what wins."
      : "Point at any bet to see what wins it and what it pays.";
    const describe = (id) => {
      if (id == null) { info.textContent = takingOff ? "Choose a bet to take it down." : hint; return; }
      const down = table.bets[id] ? ` You have ${fmtChips(table.bets[id])} here.` : "";
      const most = BETS[id].kind === "odds" && table.maxOdds(id) ? ` Up to ${fmtChips(table.maxOdds(id))}.` : "";
      info.textContent = `${explainBet(id)}${most}${down}`;
    };

    // ── A roll ────────────────────────────────────────────────────────────
    async function roll() {
      if (sitting.rolling) { dice.skip(); return; }
      if (!table.onTable) {
        if (!Object.keys(missing()).length) { refuse(wallet.balance < min ? "You need a bet down to roll." : "Put a bet down first. The pass line is the place to start."); return; }
        if (!rebet()) return;
      }
      sitting.lastBets = { ...table.bets };
      const outcome = table.settle(table.roll());
      if (outcome.credited) wallet.credit(outcome.credited, "craps", `Craps pays on ${outcome.roll.total}`);
      lastRoll = outcome;
      Object.assign(sitting, { rolling: true, undo: [], rolls: sitting.rolls + 1, sessionNet: sitting.sessionNet + outcome.net });
      keepTable();
      leaveWord(session, "craps", `Your last craps roll was ${/^(8|11)$/.test(outcome.roll.total) ? "an" : "a"} ${outcome.roll.total}. ${netWords(outcome.net, "Your chips did not change.")}`);
      saveQuietly(ctx);

      setTakingOff(false);
      root.classList.add("is-rolling");
      for (const tool of Object.values(tools)) tool.disabled = true;
      go.setLabel("Skip");
      say("Dice are out.");
      dealer.say("deal");
      if (dice.node.getBoundingClientRect().top < 0) dice.node.scrollIntoView({ block: "center", behavior: "smooth" });

      const { die1, die2 } = outcome.roll;
      const plan = planThrow([die1, die2], Math.floor(performance.now() * 1000));
      await dice.play(plan, Math.max(420, clubPace(ctx, plan.seconds * 1150)));
      if (root.closed) return;
      pose = plan.at(plan.seconds);
      await reveal(outcome);
    }

    const countWin = () => { if (lastRoll) trackWin(lastRoll.net, lastRoll.events.map((e) => e.profit)); };

    async function reveal(outcome) {
      say(`${stickCall(outcome)}. ${verdict(outcome)}`.trim(), outcome.net > 0 ? "win" : outcome.net < 0 ? "loss" : "", breakdown(outcome));
      dealer.say(outcome.net > 0 ? "win" : outcome.net < 0 ? "lose" : "idle");
      if (outcome.events.some((e) => e.result === "win" && BETS[e.id].kind === "hardway")) track("hardway");
      if (outcome.hand.points) track("best", { key: "points_made_best", value: outcome.hand.points });
      countWin();
      const size = winSize(outcome.net, outcome.events.reduce((total, e) => total + e.stake, 0));
      if (size) celebrate(size);
      else if (outcome.net < 0) sfx("lose");
      felt.setPoint(outcome.point);
      clearWord(session, "craps");
      showChips(ctx);

      for (const event of outcome.events) {
        const pile = felt.anchor(event.id)?.firstElementChild;
        if (event.result === "lose") pile?.classList.add("is-lose");
        else if (event.result !== "move") pile?.classList.add("is-win");
      }
      const moves = outcome.events.filter((e) => e.to).map(async (event) => {
        const from = felt.anchor(event.id);
        const to = felt.node.querySelector(`[data-number="${BETS[event.to].number}"] .cr-number__name`);
        from.replaceChildren();
        await fly(from, to, betChip(event.stake), { ms: 520 });
      });
      await Promise.all([outcome.events.length ? wait(900) : null, ...moves]);
      if (root.closed) return;
      sitting.rolling = false;
      root.classList.remove("is-rolling");
      paint();
    }

    // ── Drawing the state ─────────────────────────────────────────────────
    const go = primaryButton("Roll", () => roll());
    const readout = createReadout("roll");
    const tools = {
      undo: toolButton("undo", "Undo", "Z", undo),
      clear: toolButton("clear", "Clear", "C", clear),
      rebet: toolButton("repeat", "Rebet", "R", rebet),
      double: toolButton("double", "Double", "D", double),
      lift: toolButton("lift", "Take off", "X", () => setTakingOff(!takingOff), { "aria-pressed": "false" }),
    };
    const working = el("button", {
      type: "button", className: "btn small cr-working",
      onclick: () => { if (sitting.rolling) return; table.numbersWork = !table.numbersWork; sfx("click"); changed(); },
    });

    function paintGuide() {
      guide.hidden = !getSetting("hints");
      const purse = { minBet: min, balance: wallet.balance };
      const { text, bets } = advise(table, purse);
      const offer = bets.filter((id) => !table.bets[id] && !table.problem(id, table.suggest(id, tray.value, purse), purse));
      guideText.textContent = text;
      guideBets.replaceChildren(...offer.map((id) => el("button", { type: "button", className: "btn small", textContent: BETS[id].label, onclick: () => bet(id) })));
      felt.suggest(getSetting("hints") ? offer : []);
    }

    function paint() {
      notes.replaceChildren(ctx.statusBanner() ?? "");
      if (sitting.rolling) return;
      const { point, bets } = table;
      const asleep = !point && !table.numbersWork;
      felt.setChips(Object.fromEntries(Object.entries(bets).map(([id, amount]) => {
        const { kind, lay, number } = BETS[id];
        const off = asleep && (kind === "place" || kind === "buy" || (kind === "odds" && !lay && number));
        return [id, betChip(amount, off ? "is-off" : "")];
      })));
      felt.setPoint(point);
      felt.setClosed((id) => table.closed(id));
      puck.replaceChildren(
        el("span", { className: `cr-puck cr-puck--${point ? "on" : "off"}`, textContent: point ? "ON" : "OFF" }),
        point ? `The point is ${point}` : "Come-out roll",
      );
      const resting = Object.keys(bets).some((id) => ["place", "buy"].includes(BETS[id].kind) || /^come_odds/.test(id));
      working.hidden = !resting;
      working.textContent = `Place bets on the come-out: ${table.numbersWork ? "on" : "off"}`;
      working.setAttribute("aria-pressed", String(table.numbersWork));

      tray.refresh(wallet.balance);
      readout.show(table.onTable, sitting.sessionNet, sitting.rolls);
      const repeatable = Object.keys(missing()).length > 0;
      const movable = Object.keys(bets).some((id) => !table.locked(id));
      tools.undo.disabled = !sitting.undo.length;
      tools.clear.disabled = tools.lift.disabled = !movable;
      tools.rebet.disabled = !repeatable;
      tools.double.disabled = !Object.keys(doubled()).length;
      go.setLabel(!table.onTable && repeatable ? "Rebet and roll" : "Roll");
      broke.replaceChildren(...(wallet.balance < min && !table.onTable ? [brokeNote(ctx, min)] : []));

      const rolls = table.rolls.slice(-8).reverse();
      past.setAttribute("aria-label", rolls.length ? `Last rolls, newest first: ${rolls.map((r) => r.label).join(", ")}` : "No rolls yet");
      past.replaceChildren(...rolls.map(({ die1, die2, total }) => el("span", { className: `cr-roll${total === 7 ? " is-seven" : ""}`, title: `${die1} and ${die2}` }, [
        el("span", { className: "cr-roll__dice" }, [dieFace(die1), dieFace(die2)]), String(total),
      ])));
      paintGuide();
    }

    async function leave() {
      const kept = Object.keys(table.bets).filter((id) => table.locked(id));
      if (kept.length && !sitting.rolling) {
        const go = await confirmDialog({
          title: "Leave with a bet still up?",
          text: `${listed(kept.map((id) => `${BETS[id].label} for ${fmtChips(table.bets[id])}`))} cannot be picked up once the number is set. It will be here when you come back. Your other bets come with you.`,
          confirm: "Leave table", cancel: "Keep rolling",
        });
        if (!go || root.closed) return;
      }
      teardownHostedView(ctx, "craps");
      ctx.goBack();
    }

    wireFelt(felt.node, { onBet: (id) => (takingOff ? takeOff(id) : bet(id)), onTakeOff: takeOff, onPoint: describe });
    const root = el("div", { className: "game craps" }, [
      gameTop("Craps", {
        limits: `${limitsText(min)}. ${table.oddsRule === "10x" ? "10 times odds" : "3-4-5 times odds"}`,
        extras: [dealer, oddsButton("craps", { oddsRule: table.oddsRule }), leaveButton(leave, "Leave table")],
      }),
      notes,
      el("div", { className: "cr-pit" }, [
        el("div", { className: "cr-stage" }, [dice.node, puck, past]),
        el("div", { className: "cr-news" }, [
          result, detail, broke,
          guide,
        ]),
      ]),
      el("div", { className: "game__felt cr-felt", "data-felt": tableFelt(runtime) }, [
        felt.node, el("div", { className: "cr-foot" }, [info, working]),
      ]),
      tableDock({ tray, readout, tools: Object.values(tools), primary: go }),
    ]);

    const releaseKeys = tableKeys(ctx, root, {
      " ": roll, z: undo, c: clear, r: rebet, d: double, x: () => { if (takingOff || !tools.lift.disabled) setTakingOff(!takingOff); },
    });
    describe(null);
    if (waiting && table.onTable) say("Welcome back. Your bets are still up.");
    else if (!table.rolls.length) say(wallet.balance < min && !table.onTable ? "New shooter." : "New shooter. Place your bets.");
    root.update = paint;
    root.follow = (key) => {
      if (key === "felt") { felting.felt = tableFelt(runtime); dice.remake(); }
      // The table knows the roll before the dice land, so the advice waits for them.
      if (key === "hints") { if (sitting.rolling) guide.hidden = !getSetting("hints"); else paintGuide(); }
    };
    root.dispose = () => {
      // Someone who leaves while the dice are out has been paid already.
      countWin();
      releaseKeys();
      dice.dispose();
      sitting.rolling = false;
    };
    return root;
  }

  return { craps: () => liveScreen(runtime, "craps", buildTable) };
}
