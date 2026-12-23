/** The Velvet Ledger's three games. Each builder returns a screen that stays put while it is played. */
import { fmtChips } from "../core.js";
import {
  BOTTLE_LABELS, BOTTLE_PART_PAY, BOTTLE_ROUNDS, CASCADE_BAND, CASCADE_MOODS, CLUB_MINIGAMES, CLUB_SECRETS,
  answerBottleMemory, bottleRound, ensureClub, finishTipCascade, playFeltFlip, startBottleMemory, startTipCascade,
} from "../gentlemans-club.js";
import { seeded } from "../gfx/hash.js";
import { pace, reducedMotion } from "../settings.js";
import { roll, sfx } from "../sound.js";
import { toast } from "./dialogs.js";
import { drinkArt } from "./drink-art.js";
import { createPlayingCardEl } from "./playing-cards.js";
import { choices, outcomeNote, speaker } from "./resort-kit.js";
import { screenKeys } from "./screen-keys.js";
import { el } from "./shell.js";
import { celebrate } from "./table-kit.js";
import { venueOdds } from "./venue-kit.js";
import { stageAndSide } from "./venue-overlay.js";
import { champagneTower, towerY } from "./velvet-art.js";

const gameOf = (id) => CLUB_MINIGAMES.find((game) => game.id === id);

/** Tell the player about the secrets they just found. */
export function announceSecrets(result) {
  for (const id of result.eggs ?? (result.egg ? [result.egg] : [])) toast({ title: CLUB_SECRETS[id].title, text: CLUB_SECRETS[id].text, icon: "star", ms: 6000, sound: "unlock" });
}

function resultLine(idle) {
  const node = el("div", { className: "log-area velvet-result" }, [outcomeNote(null, idle)]);
  node.show = (result) => node.replaceChildren(outcomeNote(result, idle));
  return node;
}

/** The parts every game shares: a live chip line, sound for the result, keys and tidy-up. */
function frame(ctx, { game, stage, side, keys, dispose, update }) {
  const chips = el("p", { className: "velvet-chips" }, ["You have ", el("strong", { textContent: fmtChips(ctx.session.wallet.balance) })]);
  const root = el("div", { className: "resort velvet velvet-game" }, [
    el("header", { className: "place-head" }, [ctx.banner(game.name), el("p", { textContent: game.blurb })]),
    stageAndSide(stage, [...side, venueOdds("velvet_ledger")]), choices([], { label: "Back to the games", run: () => ctx.goBack() }),
  ]);
  root.querySelector(".venue-side").prepend(chips);
  root.update = () => { chips.lastChild.textContent = fmtChips(ctx.session.wallet.balance); update?.(); };
  const stopKeys = screenKeys(ctx, root, keys);
  root.dispose = () => { stopKeys(); dispose?.(); };
  root.paid = (result = null) => {
    ctx.persist?.();
    root.update();
    if (!result) return;
    announceSecrets(result);
    if (!result.payout) sfx("lose");
    else if (result.payout > game.ante) celebrate(result.payout > game.ante * 2 ? "big" : "small");
    else sfx("push");
  };
  return root;
}

/* Tip Cascade */

const CLIMB_MS = { quiet: 2300, lively: 1900, roaring: 1500 };

export function tipCascade(ctx) {
  const game = gameOf("tip_cascade");
  const stage = el("div", { className: "velvet-table", innerHTML: champagneTower(CASCADE_BAND) });
  const call = el("p", { className: "stage-call", role: "status" });
  const fill = stage.querySelector(".tower-fill");
  stage.append(call);
  const result = resultLine("Press Stop as the champagne reaches the gold line. It climbs once, and it does not wait.");
  const button = el("button", { type: "button", className: "btn primary big", onclick: () => press() });
  let pour = null;
  let raf = 0;

  /** The second half of a double click on Pour is not a stop. */
  const press = () => { if (!pour) start(); else if (performance.now() - pour.began > 350) stop(); };
  const show = (level) => fill.setAttribute("y", towerY(level).toFixed(1));
  const label = () => {
    button.replaceChildren(pour ? "Stop" : ensureClub(ctx.session).cascade ? "Pour the round you paid for" : `Pour, ${fmtChips(game.ante)}`, el("kbd", { textContent: "Space" }));
    button.classList.toggle("is-hot", Boolean(pour));
  };
  function start() {
    const res = startTipCascade(ctx.session);
    if (!res.ok) { sfx("error"); result.show(res); return; }
    root.paid();
    pour = { began: performance.now(), ms: CLIMB_MS[res.mood.id], noise: roll() };
    call.textContent = `${res.mood.label}. The line pays ${fmtChips(res.mood.perfect)}.`;
    label();
    const step = () => {
      if (!pour) return;
      if (!root.isConnected) { stop(); return; }
      const level = (performance.now() - pour.began) / pour.ms;
      show(Math.min(1, level));
      if (level >= 1) stop(); else raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  function stop() {
    if (!pour) return;
    cancelAnimationFrame(raf);
    const level = Math.min(1, (performance.now() - pour.began) / pour.ms);
    pour.noise();
    pour = null;
    show(level);
    const res = finishTipCascade(ctx.session, level);
    call.textContent = res.payout ? fmtChips(res.payout) : "";
    result.show({ ok: res.payout > 0, title: res.perfect ? "Perfect" : res.hit ? "Close" : null, message: res.message });
    root.paid(res);
    label();
  }
  const root = frame(ctx, {
    game, stage, keys: { " ": button },
    side: [speaker("club_bottle_blair", "Blair", "I pour, you say when. The louder the room, the better they tip and the faster it climbs."), button, result,
      el("ul", { className: "velvet-pays" }, CASCADE_MOODS.map((mood) => el("li", {}, [el("span", { textContent: mood.label }), el("strong", { textContent: `${fmtChips(mood.perfect)} or ${fmtChips(mood.good)}` })])))],
    dispose: () => { if (pour) stop(); },
  });
  show(0);
  label();
  return root;
}

/* Bottle Memory */

const BOTTLE_ART = { Dom: "gc_bottle_dom", Cristal: "gc_bottle_cristal", Ace: "gc_bottle_ace_of_spades", Paradis: "gc_bottle_louis_xiii", Macallan: "gc_bottle_rare_scotch" };

export function bottleMemory(ctx) {
  const game = gameOf("bottle_memory");
  const result = resultLine("Watch which bottles light up, then press them in the same order.");
  const call = el("p", { className: "stage-call", role: "status" });
  const dots = el("div", { className: "velvet-dots", "aria-hidden": "true" });
  const bottles = BOTTLE_LABELS.map((label, i) => el("button", { type: "button", className: "velvet-bottle", disabled: true, onclick: () => press(label) }, [
    el("span", { innerHTML: drinkArt(BOTTLE_ART[label]) }), el("strong", { textContent: label }), el("kbd", { textContent: String(i + 1) }),
  ]));
  const start = el("button", { type: "button", className: "btn primary big", onclick: () => begin() });
  const again = el("button", { type: "button", className: "btn", textContent: "Show me again", onclick: () => flash() });
  const rounds = el("ol", { className: "velvet-rounds" }, BOTTLE_ROUNDS.map((size, i) => el("li", {}, [el("span", { textContent: `${size} bottles` }), el("strong", { textContent: i + 1 < BOTTLE_ROUNDS.length ? `Keep ${fmtChips(BOTTLE_PART_PAY[i + 1])}` : "Pop the cork" })])));
  let guess = [];
  let answering = false;
  let timers = [];

  const stopTimers = () => { timers.forEach(clearTimeout); timers = []; };
  const lights = (on) => bottles.forEach((node, i) => node.classList.toggle("is-lit", BOTTLE_LABELS[i] === on));
  const lay = () => {
    const now = bottleRound(ctx.session);
    dots.replaceChildren(...(now?.sequence ?? []).map((_, i) => el("i", { className: i < guess.length ? "is-in" : "" })));
    bottles.forEach((node) => { node.disabled = !answering; });
    start.hidden = Boolean(now) && (answering || timers.length > 0);
    start.textContent = now ? "Carry on with your round" : `Play, ${fmtChips(game.ante)}`;
    again.hidden = !answering;
    [...rounds.children].forEach((node, i) => { node.classList.toggle("is-now", now?.round === i); node.classList.toggle("is-done", Boolean(now) && i < now.round); });
  };
  function begin() {
    const res = startBottleMemory(ctx.session);
    if (!res.ok) { sfx("error"); result.show(res); return; }
    root.paid();
    flash();
  }
  function flash() {
    const { sequence } = bottleRound(ctx.session);
    stopTimers();
    guess = [];
    answering = false;
    call.textContent = `Watch: ${sequence.length} bottles`;
    const beat = Math.max(420, pace(720));
    sequence.forEach((label, i) => {
      timers.push(setTimeout(() => { lights(label); call.textContent = label; sfx("tick"); }, 500 + i * beat));
      timers.push(setTimeout(() => lights(null), 500 + i * beat + beat * 0.68));
    });
    timers.push(setTimeout(() => { timers = []; answering = true; call.textContent = "Your turn"; lay(); bottles[0].focus({ preventScroll: true }); }, 500 + sequence.length * beat));
    lay();
  }
  function press(label) {
    if (!answering) return;
    const { sequence } = bottleRound(ctx.session);
    guess.push(label);
    sfx("click");
    call.textContent = guess.join(", ");
    if (guess.length < sequence.length) { lay(); return; }
    answering = false;
    const res = answerBottleMemory(ctx.session, guess);
    guess = [];
    result.show({ ok: res.correct || res.payout > 0, title: res.done ? (res.correct ? "Every bottle" : "So close") : null, message: res.message });
    if (res.done) { call.textContent = res.payout ? fmtChips(res.payout) : ""; root.paid(res); lay(); return; }
    root.paid();
    announceSecrets(res);
    sfx("win");
    timers.push(setTimeout(flash, pace(1100)));
    lay();
  }
  const root = frame(ctx, {
    game, stage: el("div", { className: "velvet-table velvet-shelf" }, [call, el("div", { className: "velvet-bottles" }, bottles), dots]),
    side: [speaker("club_bottle_blair", "Blair", "One more bottle every round. Take as many looks as you like."), start, again, result, rounds],
    keys: Object.fromEntries(bottles.map((node, i) => [String(i + 1), node])), dispose: stopTimers,
  });
  lay();
  return root;
}

/* Felt Flip */

export function feltFlip(ctx) {
  const game = gameOf("felt_flip");
  const result = resultLine("Eight and up is high. Ace to six is low. Seven is Dante's.");
  const spot = el("div", { className: "velvet-card" }, [createPlayingCardEl(null, { hidden: true, deal: false })]);
  const past = el("ul", { className: "velvet-past", "aria-label": "Cards so far" });
  const dante = speaker("doorman_dante", "Dante", "One card. High or low.");
  const bets = [["high", "High", "8 to king"], ["low", "Low", "Ace to 6"]].map(([call, label, note]) => el("button", { type: "button", className: "btn primary big velvet-call", onclick: () => play(call) }, [
    el("span", { textContent: label }), el("small", { textContent: note }), el("kbd", { textContent: label[0] }),
  ]));
  let busy = 0;

  function play(call) {
    if (busy) return;
    const res = playFeltFlip(ctx.session, call);
    if (!res.ok) { sfx("error"); result.show(res); return; }
    ctx.persist?.();
    sfx("chips");
    bets.forEach((node) => { node.disabled = true; });
    spot.replaceChildren(createPlayingCardEl(null, { hidden: true }));
    result.show({ ok: true, message: `${fmtChips(game.ante)} on ${call}.` });
    const suit = ["hearts", "spades", "diamonds", "clubs"][Math.floor(seeded(ensureClub(ctx.session).minigamesPlayed)() * 4)];
    busy = setTimeout(() => {
      busy = 0;
      const card = { rank: res.card, suit };
      spot.replaceChildren(createPlayingCardEl(card, { flip: !reducedMotion(), deal: false }));
      sfx("flip");
      result.show({ ok: res.win, title: res.win ? `You win ${fmtChips(game.ante)}` : "Dante takes it", message: res.message });
      dante.say(res.win ? "Nicely called." : res.card === "7" ? "Seven. I do love a seven." : "Another?");
      past.prepend(el("li", { className: res.win ? "is-win" : "", textContent: res.card, title: res.win ? "Won" : "Lost" }));
      if (past.children.length > 10) past.lastChild.remove();
      root.paid(res);
      bets.forEach((node) => { node.disabled = false; });
      if (root.isConnected && document.activeElement === document.body) bets[call === "high" ? 0 : 1].focus({ preventScroll: true });
    }, pace(650));
  }
  const root = frame(ctx, {
    game, stage: el("div", { className: "velvet-table velvet-felt" }, [el("p", { className: "velvet-felt__rule", textContent: "Seven to the house" }), spot, past]),
    side: [dante, el("p", { textContent: `${fmtChips(game.ante)} a card, and a right call doubles it.` }), el("div", { className: "velvet-calls" }, bets), result],
    keys: { h: bets[0], l: bets[1] }, dispose: () => clearTimeout(busy),
  });
  return root;
}
