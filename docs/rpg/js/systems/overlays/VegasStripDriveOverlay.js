import { PAD_ICONS, controlList, howToPanel } from "../../../../js/arcade/CabinetShell.js";
import { el } from "../../../../js/ui/shell.js";
import { countTo } from "../../../../js/ui/table-kit.js";
import { OverlayBase } from "../OverlayBase.js";
import { STAGES } from "../drive-art.js";
import { DENTS, FARE, createStripDriveGame } from "../vegas-strip-drive.js";

const HOW = {
  keys: [["Up", "Gas. Let go to coast"], ["Down", "Brake"], ["Left and right", "Steer"]],
  touch: [["Gas", "Hold to drive, let go to coast"], ["Brake", "Hold to slow down"], ["Arrows", "Steer"]],
  tips: ["Every landmark buys more time and adds to the fare.", "Fast cars run wide, so lift before a bend.", "Pass close for tips. The fifth dent ends the drive."],
};
const PADS = [
  { name: "left", label: "Steer left", icon: PAD_ICONS.left, hold: true },
  { name: "right", label: "Steer right", icon: PAD_ICONS.right, hold: true },
  { name: "down", label: "Brake", hold: true },
  { name: "up", label: "Gas", hold: true, big: true },
];

/** Strip Drive: take one passenger the length of the boulevard before the clock runs out. */
export class VegasStripDriveOverlay extends OverlayBase {
  constructor(root, session, hooks) {
    super(root, session, hooks, "vegas_strip_drive");
    this.sound = ["strip", { air: "limo" }];
  }

  faresToday() {
    return this._paidToday("stripFares");
  }

  get _make() {
    return (canvas, api, options) => createStripDriveGame(canvas, api, { ...this.size, ...options });
  }

  _spec() {
    const phone = window.innerWidth < window.innerHeight;
    this.size = phone ? { width: 480, height: 640 } : { width: 880, height: 550 };
    this.route = el("div", { className: "drive-route" });
    return {
      title: "Strip Drive",
      accent: "#ff7a5c",
      ...this.size,
      left: this.route,
      right: howToPanel(HOW),
      pads: PADS,
      quit: "Hand back the keys",
      pauseText: "The meter is off. The road waits for you.",
      onQuitRun: (runner) => { if (this.running) { const result = { ...runner.game.result(), cleared: false, quit: true }; this._show(result, this._finish(result)); } else this._attract(); },
    };
  }

  _drawRoute(reached = 0) {
    this.route.replaceChildren(
      el("h3", { textContent: "The route" }),
      el("ol", {}, STAGES.map((stage, i) => el("li", { className: i < reached ? "is-done" : i === reached ? "is-next" : "", style: `--stop:${stage.glow}` }, [stage.name]))),
    );
    this.reached = reached;
  }

  _attract() {
    this._drawRoute(-1);
    const left = FARE.perDay - this.faresToday();
    this.shell.showStats([["Your best", this.session.ensureRpgState().stripDriveBest ?? 0], ["Fares today", `${this.faresToday()} of ${FARE.perDay}`]]);
    this.shell.attract(this._make, el("div", { className: "cab__card" }, [
      el("p", { className: "cab__sign", textContent: "Strip Drive" }),
      el("p", { textContent: "One passenger, five landmarks, twenty-two seconds on the clock. Every landmark buys you more." }),
      controlList(HOW, "cab__keys"),
      el("button", { type: "button", className: "btn primary big cab__play drive-start", "data-quiet": "", textContent: "Start the meter", onclick: () => this.play() }),
      el("p", { className: "cab__fine", textContent: left > 0 ? `A fare pays up to ${FARE.cap} chips. ${left} paid fare${left === 1 ? "" : "s"} left today.` : "No more paid fares today. This one is for the view." }),
    ]));
  }

  play() {
    this._drawRoute(0);
    this.shell.say("Get ready to drive.");
    this.shell.play(this._make, {
      onBegin: () => { this.running = true; },
      onHud: (s) => {
        if (s.level - 1 !== this.reached) this._drawRoute(s.level - 1);
        this.shell.showStats([["Time", s.time, s.time <= 5 ? "main cab__stat--hot" : "main"], ["Fare", s.fare], ["mph", s.speed], ["Dents", `${DENTS - s.lives} of ${DENTS}`], ["Next", s.note, "note cab__stat--wide"]]);
      },
      onOver: (result) => { this.outcome = this._finish(result); },
      onEnded: (result) => this._show(result, this.outcome),
    });
  }

  _settle(result) {
    const rpg = this.session.ensureRpgState();
    const best = result.score > (rpg.stripDriveBest ?? 0);
    if (best) rpg.stripDriveBest = result.score;
    if (result.cleared) rpg.flags.strip_drive_cleared = true;
    // Handing back the keys before the first landmark is not a drive.
    if (result.detail.stages || !result.quit) rpg.flags.strip_drive_landmark = true;
    const paid = this.faresToday() < FARE.perDay ? result.fare : 0;
    if (paid > 0) {
      this._countPaid("stripFares");
      this._pay(paid, result.cleared ? "Strip Drive, full fare" : "Strip Drive, part fare");
    }
    return { paid, best };
  }

  _show(result, { paid, best }) {
    const { detail } = result;
    this._drawRoute(detail.stages);
    const score = el("p", { className: "cab__score", textContent: "0" });
    const headline = result.quit ? "You pulled over" : result.cleared ? "Right on time" : detail.wrecked ? "She got out here" : "Out of time";
    const chips = `${paid} chip${paid === 1 ? "" : "s"}`;
    const line = paid
      ? detail.wrecked ? `She pays ${chips} for the landmarks, and no tip.` : `The meter says ${chips}.`
      : detail.stages ? "No paid fares left today, but she waved." : "You need to reach the first landmark to earn a fare.";
    const again = el("button", { type: "button", className: "btn primary big drive-start", "data-quiet": "", textContent: "Drive it again", onclick: () => this.play() });
    again.disabled = true;
    this.shell.results(el("div", { className: "cab__card cab__card--results" }, [
      el("h3", { textContent: headline }),
      score,
      best && result.score ? el("p", { className: "cab__rank", textContent: "Your best drive yet" }) : null,
      el("dl", { className: "cab__judged" }, [["Landmarks", `${detail.stages} of ${STAGES.length}`], ["Close shaves", detail.close], ["Chips picked up", detail.chips], ["Dents", detail.dents]]
        .map(([k, v]) => el("div", {}, [el("dt", { textContent: k }), el("dd", { textContent: String(v) })]))),
      el("p", { className: "cab__paid", textContent: line }),
      el("div", { className: "action-bar" }, [again, el("button", { type: "button", className: "btn", textContent: "Hand back the keys", onclick: () => this.close() })]),
    ]), ".action-bar .btn:last-child");
    countTo(score, 0, result.score, { ms: 900, format: (n) => n.toLocaleString() });
    this.shell.say(`${headline}. ${result.score.toLocaleString()} points. ${line}`);
    setTimeout(() => { again.disabled = false; if (again.isConnected) again.focus({ preventScroll: true }); }, 700);
  }
}
