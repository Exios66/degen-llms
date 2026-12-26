import { controlList, howToPanel, scorePanel } from "../../../../js/arcade/CabinetShell.js";
import { BLUES_HALL } from "../../../../js/arcade/beat/scenery.js";
import { BeatGame } from "../../../../js/arcade/beat/stage.js";
import { BLUES_SONGS, LEVELS } from "../../../../js/arcade/beat/songs.js";
import { INK } from "../../../../js/arcade/engine/paint.js";
import { createRunner } from "../../../../js/arcade/engine/runner.js";
import { hushScene } from "../../../../js/sound.js";
import { el } from "../../../../js/ui/shell.js";
import { countTo } from "../../../../js/ui/table-kit.js";
import { OverlayBase } from "../OverlayBase.js";

/** Chips for getting through a whole song, and how many paid sets a resort day allows. */
export const RHYTHM_SET_PAYOUT = 30;
export const RHYTHM_PAID_SETS_PER_DAY = 3;

export const STAGE_KEYS = { 1: "lane0", 2: "lane1", 3: "lane2", ArrowLeft: "lane0", ArrowDown: "lane1", ArrowRight: "lane2" };
const STAGE_PADS = { left: "lane0", down: "lane1", right: "lane2", x: "lane0", a: "lane1", b: "lane2", lb: "lane0", rb: "lane2" };
const LANES = [
  { color: INK.coral, label: "Kick" },
  { color: INK.gold, label: "Snare" },
  { color: INK.lagoon, label: "Hat" },
];
const REGULARS = [["Mama Delphine", 9480], ["Otis Reed", 7720], ["The Bouncer", 5100], ["Lou from Sound", 3260]];

const HOW = {
  keys: [["1 2 3", "Kick, snare and hat"]],
  touch: [["Tap a drum lane", "Kick, snare or hat"]],
  tips: ["You are the drummer. What you hit is what the room hears.", "Hit the drum as it lands on its ring.", "If the crowd meter empties, the band stops and nobody tips."],
};

/**
 * House of Blues: sit in on drums for one song. Getting to the last bar with
 * the crowd still there pays a small tip, a few times a day.
 */
export class RhythmOverlay extends OverlayBase {
  constructor(root, session, hooks) {
    super(root, session, hooks, "house_of_blues");
    this.sound = ["club", { air: "crowd" }];
    this.setlist = { song: 0, difficulty: 0 };
    /** Passed to the game; tests play a silent set at speed with it. */
    this.options = {};
  }

  /** Encore tips paid so far on the current resort day. */
  paidSetsToday() {
    return this._paidToday("hobEncores");
  }

  get _make() {
    return (canvas, api, options) => createRunner(canvas, api, (kit) => new BeatGame(kit, {
      song: BLUES_SONGS[this.setlist.song], level: this.setlist.difficulty, scenery: BLUES_HALL, lanes: LANES, keys: STAGE_KEYS, pads: STAGE_PADS, ...this.options,
    }), options);
  }

  _spec() {
    this.board = el("div");
    return {
      title: "House of Blues",
      accent: "#5a9cff",
      left: this.board,
      right: howToPanel(HOW),
      quit: "Leave stage",
      pauseText: "The band is vamping until you are ready.",
      onQuitRun: (runner) => { if (this.running) this._show({ ...runner.game.result(), quit: true }, this._finish({ ...runner.game.result(), cleared: false })); else this._attract(); },
      onHush: hushScene,
    };
  }

  _drawBoard(fresh = null) {
    const best = this.session.ensureRpgState().hobBest;
    const rows = [...REGULARS.map(([name, score]) => ({ name, score })), ...(best ? [{ name: this.session.playerName, score: best.score, mine: true, at: "best" }] : [])];
    this.board.replaceChildren(scorePanel(rows.sort((a, b) => b.score - a.score), { title: "House regulars", at: fresh }));
  }

  _tipLine() {
    const left = RHYTHM_PAID_SETS_PER_DAY - this.paidSetsToday();
    return left > 0 ? `Finish the song and the band tips you ${RHYTHM_SET_PAYOUT} chips. ${left} tip${left === 1 ? "" : "s"} left today.` : "The tip jar is empty until tomorrow. Play one for the room.";
  }

  _attract() {
    this._drawBoard();
    const best = this.session.ensureRpgState().hobBest;
    this.shell.showStats([["Your best", best?.score ?? 0], ["Tips today", `${this.paidSetsToday()} of ${RHYTHM_PAID_SETS_PER_DAY}`]]);
    const pick = (label, items, key, text) => el("div", { className: "cab__pick", role: "group", "aria-label": label }, items.map((item, i) => el("button", {
      type: "button", className: "cab__choice", "aria-pressed": String(this.setlist[key] === i), "data-choice": `${key}-${i}`,
      onclick: () => { this.setlist[key] = i; this._attract(); this.shell.cards.querySelector(`[data-choice="${key}-${i}"]`)?.focus(); },
    }, [el("span", {}, text(item).map(([tag, value]) => el(tag, { textContent: value })))])));
    this.shell.attract(this._make, el("div", { className: "cab__card" }, [
      el("p", { className: "cab__sign", textContent: "Sit in on drums" }),
      el("p", { textContent: "The band needs a drummer for one song. Three drums, one room full of people." }),
      el("div", { className: "cab__setlist" }, [
        pick("Song", BLUES_SONGS, "song", (song) => [["b", song.title], ["small", song.feel]]),
        pick("Difficulty", LEVELS, "difficulty", (level) => [["b", level.name], ["small", level.text]]),
      ]),
      controlList(HOW, "cab__keys"),
      el("button", { type: "button", className: "btn primary big cab__play rhythm-start", "data-quiet": "", textContent: "Count it in", onclick: () => this.play() }),
      el("p", { className: "cab__fine", textContent: this._tipLine() }),
    ]));
  }

  play() {
    this.shell.say("Four bars in. Get ready.");
    this.shell.play(this._make, {
      onBegin: () => { this.running = true; },
      onHud: (s) => this.shell.showStats([["Score", s.score, "main"], ["Crowd", `${Math.round(s.gauge * 100)}%`], ["Set", LEVELS[s.level - 1].name, "wide"], ["Now", s.note, "note"]]),
      onOver: (result) => { this.outcome = this._finish(result); },
      onEnded: (result) => this._show(result, this.outcome),
    });
  }

  _settle(result) {
    const rpg = this.session.ensureRpgState();
    const best = result.score > (rpg.hobBest?.score ?? 0);
    if (best) rpg.hobBest = { score: result.score, grade: result.detail.grade };
    if (!result.cleared) return { tip: 0, best };
    rpg.flags.hob_cleared = true;
    if (this.paidSetsToday() >= RHYTHM_PAID_SETS_PER_DAY) return { tip: 0, best };
    this._countPaid("hobEncores");
    this._pay(RHYTHM_SET_PAYOUT, "Encore tip from the band");
    return { tip: RHYTHM_SET_PAYOUT, best };
  }

  _show(result, { tip, best }) {
    const { detail, cleared } = result;
    const score = el("p", { className: "cab__score", textContent: "0" });
    const headline = cleared ? (tip ? "Encore" : "They want another one") : result.quit ? "You left the stage" : "The band stopped";
    const line = tip ? `The band tips you ${tip} chips.` : cleared ? "No tip left today, but the room is yours." : `No tip this time. ${this.setlist.difficulty > 0 ? `Go again, or try the ${LEVELS[this.setlist.difficulty - 1].name} set.` : "The band will play it again whenever you like."}`;
    this.shell.results(el("div", { className: "cab__card cab__card--results" }, [
      el("h3", { textContent: headline }),
      cleared ? el("p", { className: "cab__grade cab__grade--big", "data-grade": detail.grade, textContent: detail.grade }) : null,
      score,
      best && result.score ? el("p", { className: "cab__rank", textContent: "Your best set yet" }) : null,
      el("dl", { className: "cab__judged" }, [["Perfect", detail.perfect], ["Great", detail.great], ["Good", detail.good], ["Missed", detail.missed], ["Best streak", detail.best]]
        .map(([k, v]) => el("div", {}, [el("dt", { textContent: k }), el("dd", { textContent: String(v) })]))),
      el("p", { className: "cab__paid", textContent: line }),
      el("div", { className: "action-bar" }, [
        el("button", { type: "button", className: "btn primary big rhythm-start", textContent: "Pick another song", onclick: () => this._attract() }),
        el("button", { type: "button", className: "btn", textContent: "Leave stage", onclick: () => this.close() }),
      ]),
    ]), ".action-bar .btn:last-child");
    countTo(score, 0, result.score, { ms: 900, format: (n) => n.toLocaleString() });
    this._drawBoard(best ? "best" : null);
    this.shell.say(`${headline}. ${result.score.toLocaleString()} points. ${line}`);
  }
}
