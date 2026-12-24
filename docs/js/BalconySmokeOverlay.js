/** Your balcony: the Strip at the resort's hour, things to pick out down there, and a slow smoke. */
import {
  BALCONY_HIT_MAX, BALCONY_SIGHTS, closeBalconySitting, createBalconySitting, ensureBalconySmoke, lookAtSight, sightNow, startBalconyVisit, takeBalconyHit,
} from "./balcony-smoke.js";
import { ensureHotel, getRoomType } from "./hotel.js";
import { makeRoomDecision } from "./room-amenities.js";
import { reducedMotion } from "./settings.js";
import { sfx } from "./sound.js";
import { balconyRail, flight } from "./ui/balcony-art.js";
import { cityStill, liveCity } from "./ui/city-scene.js";
import { toast } from "./ui/dialogs.js";
import { fadeTo, followHour } from "./ui/resort-hour.js";
import { choices } from "./ui/resort-kit.js";
import { el } from "./ui/shell.js";
import { headMeter, progressMeter } from "./ui/venue-kit.js";
import { VenueOverlay, stageAndSide } from "./ui/venue-overlay.js";
import { getWorldPhase } from "./world-cycle.js";

const FINDS = {
  high_roller_haze: { title: "In no hurry at all", text: "Three slow puffs, and nowhere to be." },
  whole_strip: { title: "The whole Strip", text: "You have picked out every light worth picking out." },
};

/** What is out there at each of the resort's hours, in the order of WORLD_PHASES. */
const HOUR_LINES = ["The Strip at dawn", "The Strip at midday", "The Strip at neon dusk", "The Strip at night"];
const stripNow = (hour, sight) => el("div", { className: `balcony-scene__view balcony-view balcony-view--${hour}`, "aria-hidden": "true" }, [cityStill(sight, hour)]);

export class BalconySmokeOverlay extends VenueOverlay {
  constructor(root, hooks = {}) {
    super(root, hooks, {
      name: "balcony", openClass: "balcony-smoke-overlay--open", bodyClass: "balcony-smoke-overlay-active", label: "Balcony", sound: ["calm", { air: "balcony" }],
    });
    this.sitting = null;
  }

  /** @param {{ recordDecision?: boolean }} [opts] */
  open({ recordDecision = true } = {}) {
    if (!this.session || this.active) return;
    const started = startBalconyVisit(this.session);
    if (!started.ok) { this.hooks.onStatus?.(started.message, "error"); return; }
    if (recordDecision) makeRoomDecision(this.session, "balcony_smoke_pov");
    this.sitting = createBalconySitting(this.session);
    this.sight = null;
    this.words = "The door slides open and the whole Strip is there.";
    // The penthouse stands twenty floors above the others and sees over the pyramid.
    this._top = this.sitting.roomType === "penthouse";
    this._sight = this._top ? "balcony-top" : "balcony";
    this._view = this._drawView();
    this._plane = el("div", { className: "balcony-plane", "aria-hidden": "true", innerHTML: flight() });
    this._air = el("div", { className: "balcony-scene__live", "aria-hidden": "true" });
    this._enter();
    this.render();
    this._live = liveCity(this._air, this._sight);
    this.hooks.onPersist?.();
  }

  requestClose() {
    if (!this.active) return;
    this.hooks.onStatus?.(closeBalconySitting(this.session, this.sitting).message, "success");
    this.close();
  }

  close() {
    if (!this.active) return;
    this.sitting = null;
    this._view = null;
    this._live?.dispose();
    this._live = null;
    this._leave();
    this.hooks.onPersist?.();
  }

  _puff() {
    const result = takeBalconyHit(this.session, this.sitting);
    this.sight = null;
    this.words = result.message;
    sfx(result.ok ? "tick" : "error");
    if (result.ok) this.hooks.onIntoxChange?.();
    this._after(result);
    if (result.ok && !reducedMotion()) this._breathe();
  }

  _look(sightId) {
    const result = lookAtSight(this.session, sightId);
    this.sight = result.sight;
    this.words = result.message;
    sfx("click");
    this._after(result);
  }

  _after(result) {
    this.hooks.onPersist?.();
    this.render();
    if (result.egg) toast({ ...FINDS[result.egg], icon: "star", ms: 6000, sound: "unlock" });
  }

  /** The city at this hour. When the hour turns it turns too, and the line over it with it. */
  _drawView() {
    const watch = (view) => followHour(view, this.session, async (hour) => {
      const next = stripNow(hour, this._sight);
      await next.firstChild.decode?.().catch(() => {});
      if (!this.active || this._view !== view) return;
      // Drawn again first, for the words that go with the hour, then the new city fades in over the old one.
      if (this.sight) this.words = sightNow(this.session, this.sight).text;
      this.render();
      this._view = watch(fadeTo(view, next));
    });
    return watch(stripNow(getWorldPhase(this.session).id, this._sight));
  }

  _hourLine() {
    return this._hour ??= el("p", { className: "balcony-hour" });
  }

  /** A breath of smoke across the view. */
  _breathe() {
    const cloud = el("div", { className: "balcony-breath", "aria-hidden": "true" }, [el("i"), el("i"), el("i"), el("i")]);
    this._stage.append(cloud);
    this._later(() => cloud.remove(), 3600);
  }

  render() {
    if (!this.active) return;
    const hotel = ensureHotel(this.session);
    const { hits } = this.sitting;
    const { sights } = ensureBalconySmoke(this.session);
    const next = BALCONY_SIGHTS.find((sight) => !sights.includes(sight.id))
      ?? BALCONY_SIGHTS[(BALCONY_SIGHTS.indexOf(this.sight) + 1) % BALCONY_SIGHTS.length];
    const hour = getWorldPhase(this.session).id;
    this._hourLine().textContent = HOUR_LINES[hour];
    this._plane.className = `balcony-plane balcony-plane--${hour}`;
    // Drawn again while the hour is still fading in: the old city is gone from under it, so the new one is simply there.
    this._view.classList.remove("is-turning");
    const named = (sight) => sightNow(this.session, sight).name;
    this._stage = el("div", { className: "balcony-scene" }, [
      el("div", { className: "balcony-scene__far" }, [
        this._view, this._air, this._plane,
        ...BALCONY_SIGHTS.map((sight) => [sight, this._top ? sight.top : sight.at]).map(([sight, [x, y]]) => el("button", {
          type: "button", className: `balcony-sight${sights.includes(sight.id) ? " is-seen" : ""}${this.sight === sight ? " is-here" : ""}${x > 0.8 ? " is-right" : ""}`,
          style: `left:${x * 100}%;top:${y * 100}%`, "aria-label": `Look at ${named(sight).toLowerCase()}`, onclick: () => this._look(sight.id),
        }, [el("i"), this.sight === sight ? el("span", { textContent: named(sight) }) : null])),
      ]),
      el("div", { className: "balcony-scene__rail", "aria-hidden": "true", innerHTML: balconyRail(1 - hits / BALCONY_HIT_MAX) }),
    ]);
    this._draw({
      key: "balcony", title: "Your balcony", line: `${getRoomType(hotel).label}, room ${hotel.roomNumber}, floor ${hotel.floor}`, still: "strip", tone: "balcony",
      back: { label: "Step inside", run: () => this.requestClose() },
      body: [stageAndSide(this._stage, [
        this._hourLine(),
        el("div", { className: "balcony-words", role: "status" }, [this.sight ? el("h2", { textContent: named(this.sight) }) : null, el("p", { textContent: this.words })]),
        choices([
          { label: hits >= BALCONY_HIT_MAX ? "It has burned down" : hits ? "Take another puff" : "Light up and take a puff", note: `${BALCONY_HIT_MAX - hits} of ${BALCONY_HIT_MAX} left`, disabled: hits >= BALCONY_HIT_MAX, run: () => this._puff() },
          { label: sights.length < BALCONY_SIGHTS.length ? "Look for something new" : "Look around again", note: "Or press a ring in the picture", run: () => this._look(next.id) },
        ], { label: "Step inside", run: () => this.requestClose() }),
        progressMeter(sights.length / BALCONY_SIGHTS.length, `${sights.length} of ${BALCONY_SIGHTS.length} sights picked out`),
        headMeter(this.session),
      ])],
    });
  }
}
