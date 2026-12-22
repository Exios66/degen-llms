/**
 * Arcade Alley's cabinets, played full screen. Opening one is free: it shows
 * the machine playing itself with the rules and scores beside it. The coin goes
 * in when the countdown ends, and each paid run is settled exactly once.
 */
import { track } from "../achievements.js";
import { fmtChips } from "../core.js";
import { reducedMotion } from "../settings.js";
import { setScene } from "../sound.js";
import { el } from "../ui/shell.js";
import { countTo } from "../ui/table-kit.js";
import { CabinetShell, PAD_ICONS, howToPanel, scorePanel } from "./CabinetShell.js";
import { LEVELS, REVUE_SONGS } from "./beat/songs.js";
import { getArcadeGame, runPrize } from "./catalog.js";
import { play as playSound } from "./engine/audio.js";
import { createHighRollerBreakout } from "./games/highRollerBreakout.js";
import { createNeonInvaders } from "./games/neonInvaders.js";
import { createShowgirlBeat } from "./games/showgirlBeat.js";
import { createStripCross } from "./games/stripCross.js";
import { ensureArcade, persistArcade } from "./state.js";
import { ticketSvg } from "./ui-art.js";

export const FACTORIES = {
  strip_cross: createStripCross,
  neon_invaders: createNeonInvaders,
  high_roller_breakout: createHighRollerBreakout,
  showgirl_beat: createShowgirlBeat,
};

const arrow = (name, hold) => ({ name, label: `Move ${name}`, icon: PAD_ICONS[name], hold });
const PADS = {
  strip_cross: [arrow("left"), arrow("down"), arrow("up"), arrow("right")],
  neon_invaders: [arrow("left", true), arrow("right", true), { name: "fire", label: "Fire", icon: PAD_ICONS.fire, hold: true, big: true }],
};

/** Ignore a key still being mashed from the run that just ended. */
const REPLAY_LOCK_MS = 700;

export class ArcadeCabinetOverlay {
  constructor(root, hooks = {}) {
    this.root = root;
    this.hooks = hooks;
    this.session = null;
    this.shell = null;
    this.gameId = null;
    this.active = false;
    this.settled = true;
    this.setlist = { songId: REVUE_SONGS[0].id, difficulty: 0 };
  }

  setSession(session) {
    this.session = session;
  }

  open(gameId) {
    const def = getArcadeGame(gameId);
    if (!this.session || !def || !FACTORIES[gameId]) return;
    if (this.active) this.close();
    this.def = def;
    this.gameId = gameId;
    this.active = true;
    this.settled = true;
    this.root.classList.add("arcade-overlay--open");
    this.root.setAttribute("aria-hidden", "false");
    this.root.setAttribute("aria-live", "off");
    document.body.classList.add("arcade-overlay-active");
    this.board = el("div");
    this.shell = new CabinetShell(this.root, {
      title: def.title,
      accent: def.accent,
      left: this.board,
      right: howToPanel(def),
      pads: PADS[gameId],
      quit: "Back to the alley",
      onLeave: () => this.close(),
      onQuitRun: (runner) => this._quit(runner),
      onHush: gameId === "showgirl_beat" ? (quiet) => setScene(quiet ? null : "club") : undefined,
    });
    this.shell.mount();
    this._drawBoard();
    this._attract();
  }

  get _make() {
    return (canvas, api, options) => FACTORIES[this.gameId](canvas, api, { ...this.setlist, ...options });
  }

  _drawBoard(at = null) {
    this.board.replaceChildren(scorePanel(ensureArcade(this.session).board(this.gameId), { at }));
  }

  /** The top of the table inside a card, for screens too narrow for the side panel. */
  _smallBoard(at = null) {
    return el("div", { className: "cab__small-board" }, [scorePanel(ensureArcade(this.session).board(this.gameId).slice(0, 5), { at })]);
  }

  _attract() {
    const { def } = this;
    const state = ensureArcade(this.session);
    this.shell.showStats([["Your best", state.highScores[def.id] ?? 0], ["Tickets", state.tickets, "wide"], ["Chips", fmtChips(this.session.wallet.balance), "wide"]]);
    this.shell.attract(this._make, el("div", { className: "cab__card" }, [
      el("p", { className: "cab__sign", textContent: def.title }),
      el("p", { textContent: def.blurb }),
      this.gameId === "showgirl_beat" ? this._setlistPicker() : null,
      el("dl", { className: "cab__keys" }, def.keys.flatMap(([key, text]) => [el("dt", { textContent: key }), el("dd", { textContent: text })])),
      this._playButton("Play"),
      el("p", { className: "cab__fine", textContent: `A run pays up to ${def.cost} tickets and ${runPrize(def, { score: def.par }).payout} chips back, both reached at ${def.par.toLocaleString()} points.${this._ceiling()}` }),
      this._smallBoard(),
    ]));
  }

  /** Says so when the difficulty picked cannot reach the top prize. */
  _ceiling() {
    const { name, points } = LEVELS[this.setlist.difficulty];
    return this.gameId === "showgirl_beat" && points < this.def.par ? ` ${name} tops out at ${points.toLocaleString()}.` : "";
  }

  _playButton(label) {
    const { cost } = this.def;
    const short = this.session.wallet.balance < cost;
    return el("button", {
      type: "button",
      className: "btn primary big cab__play",
      "data-quiet": "",
      textContent: short ? `You need ${cost} chips` : `${label} for ${cost} chips`,
      disabled: short,
      onclick: () => this.play(),
    });
  }

  _setlistPicker() {
    const { grades } = ensureArcade(this.session);
    const group = (label, items, key, text) => el("div", { className: "cab__pick", role: "group", "aria-label": label }, items.map((item, i) => {
      const value = key === "songId" ? item.id : i;
      return el("button", {
        type: "button",
        className: "cab__choice",
        "aria-pressed": String(this.setlist[key] === value),
        "data-choice": `${key}-${value}`,
        onclick: () => { this.setlist[key] = value; this._attract(); this.shell.cards.querySelector(`[data-choice="${key}-${value}"]`)?.focus(); },
      }, text(item, i));
    }));
    return el("div", { className: "cab__setlist" }, [
      group("Song", REVUE_SONGS, "songId", (song) => [
        el("span", {}, [el("b", { textContent: song.title }), el("small", { textContent: song.feel })]),
        el("i", { className: "cab__grade", "data-grade": grades[`${song.id}:${this.setlist.difficulty}`] ?? "", textContent: grades[`${song.id}:${this.setlist.difficulty}`] ?? "" }),
      ]),
      group("Difficulty", LEVELS, "difficulty", (level) => [el("span", {}, [el("b", { textContent: level.name }), el("small", { textContent: level.text })])]),
    ]);
  }

  /** Start a run. The coin is taken as the countdown ends, before anything can score. */
  play() {
    const { def, session } = this;
    if (session.wallet.balance < def.cost) {
      this.hooks.onStatus?.(`You need ${def.cost} chips to play ${def.title}.`, "error");
      this._attract();
      return;
    }
    this.settled = true;
    const best = ensureArcade(session).highScores[def.id] ?? 0;
    this.shell.say(`${def.title}. Get ready.`);
    this.shell.play(this._make, {
      onBegin: () => {
        if (!session.wallet.debit(def.cost, "arcade", `${def.title} play`)) { this._attract(); return; }
        this.settled = false;
        track("arcade");
        this.hooks.onPersist?.();
      },
      onHud: (status) => this.shell.showStats([
        ["Score", status.score, "main"],
        [def.id === "showgirl_beat" ? "Set" : "Level", def.id === "showgirl_beat" ? LEVELS[status.level - 1].name : status.level],
        status.lives == null ? ["Crowd", `${Math.round(status.gauge * 100)}%`] : ["Lives", status.lives],
        ["Best", Math.max(best, status.score), "wide"],
        ...(status.note ? [["Now", status.note, "note"]] : []),
      ]),
      onOver: (result) => { this.outcome = this._settle(def, result); },
      onEnded: (result) => this._results(result, this.outcome),
    });
  }

  _quit(runner) {
    if (this.settled) { this._attract(); this.shell.spec.onHush?.(false); return; }
    const result = { ...runner.game.result(), cleared: false };
    this._results(result, this._settle(this.def, result));
  }

  /** Pay a finished run. A second call for the same coin does nothing. */
  _settle(def, result) {
    if (!this.session || !this.active || this.settled) return null;
    this.settled = true;
    const { tickets, payout } = runPrize(def, result);
    if (payout > 0) this.session.wallet.credit(payout, "arcade", `${def.title} coin back`);
    const state = ensureArcade(this.session);
    const at = Date.now();
    const best = state.recordPlay(def.id, result.score, tickets, { name: this.session.playerName, level: result.level, at });
    if (result.detail && result.cleared) state.recordGrade(`${this.setlist.songId}:${this.setlist.difficulty}`, result.detail.grade);
    persistArcade(this.session, state);
    this.hooks.onPlayResult?.({ gameId: def.id, net: payout - def.cost, payout, tickets, score: result.score });
    this.hooks.onPersist?.();
    return { tickets, payout, best, at, rank: state.board(def.id).findIndex((row) => row.at === at) + 1 };
  }

  _results(result, outcome) {
    const { def, shell } = this;
    const { tickets, payout, best, at, rank } = outcome;
    const { detail } = result;
    const score = el("p", { className: "cab__score", textContent: "0" });
    const strip = el("div", { className: "cab__tickets", "aria-hidden": "true" });
    const again = this._playButton("Play again");
    const locked = !again.disabled;
    again.disabled = true;
    const headline = best && result.score > 0 ? "Your best yet" : result.cleared ? "Nicely played" : detail ? "The curtain came down" : "Game over";
    shell.results(el("div", { className: "cab__card cab__card--results" }, [
      el("h3", { textContent: headline }),
      detail ? el("p", { className: "cab__grade cab__grade--big", "data-grade": detail.grade, textContent: detail.grade }) : null,
      score,
      rank > 0 ? el("p", { className: "cab__rank", textContent: `Number ${rank} on the board` }) : null,
      detail ? el("dl", { className: "cab__judged" }, [["Perfect", detail.perfect], ["Great", detail.great], ["Good", detail.good], ["Missed", detail.missed], ["Best streak", detail.best]]
        .map(([k, v]) => el("div", {}, [el("dt", { textContent: k }), el("dd", { textContent: String(v) })]))) : null,
      strip,
      el("p", { className: "cab__paid", textContent: `${tickets || "No"} ticket${tickets === 1 ? "" : "s"}${payout ? ` and ${payout} chip${payout === 1 ? "" : "s"} back` : ""}` }),
      this._smallBoard(at),
      el("div", { className: "action-bar" }, [
        again,
        el("button", { type: "button", className: "btn", textContent: "Back to the alley", onclick: () => this.close() }),
      ]),
    ]), ".action-bar .btn:last-child");
    countTo(score, 0, result.score, { ms: 900, format: (n) => n.toLocaleString() });
    this._drawBoard(at);
    this._payTickets(strip, tickets);
    shell.say(`${headline}. ${result.score.toLocaleString()} points. ${tickets} tickets${payout ? `, ${payout} chips back` : ""}.`);
    if (locked) setTimeout(() => { again.disabled = false; if (again.isConnected) again.focus({ preventScroll: true }); }, REPLAY_LOCK_MS);
  }

  _payTickets(strip, count) {
    strip.innerHTML = Array.from({ length: count }, () => ticketSvg()).join("");
    const nodes = [...strip.children];
    if (reducedMotion()) return;
    nodes.forEach((node, i) => {
      node.animate([{ opacity: 0, transform: "translateY(-14px)" }, { opacity: 1, transform: "none" }], { duration: 160, delay: 300 + i * 85, fill: "backwards" }).finished
        .then(() => { if (node.isConnected) playSound("ticket"); }).catch(() => {});
    });
  }

  /** Leaving settles a run in progress with the score it had. */
  close() {
    if (!this.active) return;
    if (!this.settled && this.shell.runner) this._settle(this.def, { ...this.shell.runner.game.result(), cleared: false });
    this.active = false;
    this.gameId = null;
    this.shell.close();
    this.shell = null;
    this.root.classList.remove("arcade-overlay--open");
    this.root.setAttribute("aria-hidden", "true");
    document.body.classList.remove("arcade-overlay-active");
    this.hooks.onClosed?.();
  }
}
