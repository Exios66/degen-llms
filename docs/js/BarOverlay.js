/** The bars: pick a room, order from the back bar, and pour your own if you like. */
import { fmtChips } from "./core.js";
import {
  BAR_VENUES, canEnterBar, canEnterBarVenue, createBarRound, ensureBar, finishMix, getBarVenueById, orderBarVenueDrink, resolveBarEncounter, settleBarRound,
} from "./bar.js";
import { reducedMotion } from "./settings.js";
import { sfx } from "./sound.js";
import { BAR_ROOMS, barCard, barPhoto } from "./ui/bar-art.js";
import { canMix, drinkArt, recipeOf, stillOf } from "./ui/drink-art.js";
import { pourPainter, readyPour } from "./ui/pour-art.js";
import { choices, outcomeNote, paper } from "./ui/resort-kit.js";
import { el } from "./ui/shell.js";
import { celebrate } from "./ui/table-kit.js";
import { preloadStill } from "./ui/table-stills.js";
import { headMeter } from "./ui/venue-kit.js";
import { VenueOverlay, stageAndSide } from "./ui/venue-overlay.js";
import { setLayers } from "./ui/venue-sets.js";

const SIPS = 4;
const POUR_PER_SECOND = 0.26;
/** A press shorter than this keeps pouring until the next press. */
const TAP_MS = 180;
/** How long the bottle takes to tip or lift. */
const TIP_SECONDS = 0.16;

/** Each bar sounds like the room it is in. */
const BAR_SOUND = {
  bar: ["lounge", { air: "bar" }], skyfall_lounge: ["lounge", { air: "sky" }], velvet_ledger: ["club", { air: "velvet" }],
  pool_beach_club: ["pool", { air: "sundeck" }], foundation_room: ["lounge", { air: "members" }],
  eyecandy: ["club", { air: "crowd" }], rhythm_riiffs: ["club", { air: "crowd" }],
};

export class BarOverlay extends VenueOverlay {
  constructor(root, hooks = {}) {
    super(root, hooks, { openClass: "bar-overlay--open", bodyClass: "bar-overlay-active", sound: BAR_SOUND.bar });
    this.round = null;
    this.phase = "select";
  }

  /** @param {string | null} venueId a bar to walk straight into; the list of bars otherwise */
  open(venueId = null) {
    if (!this.session || this.active) return;
    const gate = venueId && getBarVenueById(venueId) ? canEnterBarVenue(this.session, venueId) : canEnterBar(this.session);
    if (!gate.ok) {
      this.hooks.onStatus?.(gate.message, "error");
      return;
    }
    ensureBar(this.session);
    this._fromList = !getBarVenueById(venueId);
    this._enter();
    if (this._fromList) this._list();
    else this._sit(venueId);
  }

  close() {
    if (!this.active) return;
    if (this.round && !this.round.closed) settleBarRound(this.session, this.round);
    this.round = null;
    this.phase = "select";
    this.hooks.onPersist?.();
    this._leave();
  }

  _refresh() {
    if (this.phase === "select") this._list();
  }

  /* Choosing a bar */

  _list() {
    this.phase = "select";
    this.round = null;
    this._playScene(BAR_SOUND.bar);
    const gate = canEnterBar(this.session);
    this._draw({
      key: "select", title: "Bars", line: "Pick a stool. Each room pours its own list.", still: "bar", back: { label: "Leave", run: () => this.close() },
      body: [gate.ok ? null : outcomeNote(gate), el("ul", { className: "bar-list menu-list" }, BAR_VENUES.map((venue, i) => barCard(this.session, venue, i + 1, () => this._sit(venue.id))))],
    });
  }

  /* Sitting at one */

  _sit(venueId) {
    this.phase = "bar";
    this._playScene(BAR_SOUND[venueId] ?? BAR_SOUND.bar);
    this.round = createBarRound(venueId);
    this.glass = null;
    this.pick = null;
    this._say = BAR_ROOMS[venueId].hello;
    this._result = null;
    this._bar();
  }

  get venue() {
    return getBarVenueById(this.round.venueId);
  }

  _scene(drink) {
    const room = BAR_ROOMS[this.venue.id];
    this._words = el("p", { className: "bar-scene__words", role: "status" }, [el("strong", { textContent: room.name }), el("span", { textContent: this._say })]);
    return el("div", { className: "bar-scene", role: "group", "aria-label": `${this.venue.name}, ${room.name} behind the bar` }, [
      el("div", { className: "bar-scene__room" }, [...setLayers(null, "neon", barPhoto(this.session, this.venue)), drink]),
      this._words,
    ]);
  }

  _bar() {
    const cut = canEnterBar(this.session);
    const mixing = Boolean(this.round.mix && this.pour);
    const drink = this.pick && !this.glass ? this.venue.drinks.find((entry) => entry.id === this.pick) : null;
    this._screenKeyDown = null;
    this._draw({
      key: `bar${mixing ? "mix" : drink ? "pick" : ""}`, title: this.venue.name, line: this.venue.location, still: "bar", className: "venue--bar",
      back: drink && !mixing ? { label: "Menu", run: () => { this.pick = null; this._bar(); } } : { label: "Close the tab", run: () => this._settle() },
      body: [],
    });
    const glass = el("div", { className: `bar-scene__glass${mixing ? " is-mixing" : ""}` });
    const side = mixing ? this._mixSide(glass) : drink ? this._pickSide(drink, glass) : this._menuSide(glass, cut);
    this._body.replaceChildren(stageAndSide(this._scene(glass), side, mixing ? "is-mixing" : ""));
  }

  _tab() {
    const n = this.round.drinksThisRound;
    return el("p", { className: "bar-tab" }, [el("span", { textContent: n ? `${n} ${n === 1 ? "drink" : "drinks"} on your tab` : "Nothing on your tab yet" }), el("strong", { textContent: fmtChips(this.round.tab) })]);
  }

  _menuSide(glass, cut) {
    if (this.glass) glass.replaceChildren(this._sipButton());
    const encounter = this.round.pendingEncounter;
    if (encounter) {
      return [el("h2", { textContent: encounter.title }), el("p", { textContent: encounter.body }), choices(encounter.choices.map((choice) => ({
        label: choice.label, price: choice.effect.chips ? fmtChips(-choice.effect.chips) : null, disabled: this.session.wallet.balance < -(choice.effect.chips ?? 0),
        run: () => {
          const result = resolveBarEncounter(this.session, this.round, choice.id);
          this._say = result.message;
          sfx(result.ok ? "chip" : "error");
          this._paid();
          this._bar();
        },
      }))), this._tab()];
    }
    return [
      headMeter(this.session), outcomeNote(this._result),
      cut.ok ? this._short() : outcomeNote({ ok: false, message: cut.message }),
      el("ul", { className: "drink-list menu-list" }, this.venue.drinks.map((drink, i) => el("li", {}, [el("button", {
        type: "button", className: "menu-btn drink-row", disabled: !cut.ok || drink.price > this.session.wallet.balance, onclick: () => { sfx("click"); this.pick = drink.id; this.glass = null; this._result = null; this._bar(); },
      }, [
        el("span", { className: "drink-row__art", innerHTML: drinkArt(drink.id) }),
        el("span", { className: "drink-row__name" }, [i < 9 ? el("span", { className: "num", textContent: `${i + 1}` }) : null, el("span", { "data-label": drink.name, textContent: drink.name })]),
        el("span", { className: "drink-row__price", textContent: fmtChips(drink.price) }),
        el("span", { className: "drink-row__text", textContent: drink.description }),
      ])]))),
      this._tab(),
    ];
  }

  /** Why every drink is greyed out, when it is money. */
  _short() {
    const cheapest = Math.min(...this.venue.drinks.map((drink) => drink.price));
    const { balance } = this.session.wallet;
    return balance < cheapest ? outcomeNote({ ok: false, message: `Drinks here start at ${fmtChips(cheapest)}. You have ${fmtChips(balance)}.` }) : null;
  }

  _pickSide(drink, glass) {
    glass.innerHTML = drinkArt(drink.id);
    if (canMix(drink.id)) readyPour(drink.id);
    const recipe = recipeOf(drink.id);
    return [
      el("h2", { textContent: drink.name }), el("p", { textContent: drink.description }),
      recipe.length > 1 ? el("ul", { className: "recipe" }, recipe.map((part) => el("li", {}, [el("i", { style: `background:${part.color}` }), part.name]))) : null,
      choices([
        { label: "Order it", price: fmtChips(drink.price), run: () => this._order(drink, false) },
        canMix(drink.id) ? { label: "Make it yourself", price: fmtChips(drink.price), note: "Pour to the line. A good one gets 10% back, a perfect one 25%.", run: () => this._order(drink, true) } : null,
      ], { label: "Back to the menu", run: () => { this.pick = null; this._bar(); } }),
      this._tab(),
    ];
  }

  _order(drink, mix) {
    const result = orderBarVenueDrink(this.session, this.venue.id, drink.id, this.round, { mix });
    this.pick = null;
    this._result = null;
    if (!result.ok) {
      sfx("error");
      this._say = result.message;
      this._bar();
      return;
    }
    sfx("chips");
    this._paid();
    this._say = mix ? "Behind the bar with you, then. Hold to pour, and let go at the line." : result.message;
    if (mix) this.pour = { id: drink.id, name: drink.name, parts: recipeOf(drink.id), layers: [], errors: [], on: false };
    else this._serve(drink.id, drink.name);
    this._bar();
  }

  _serve(id, name) {
    this.glass = { id, name, left: SIPS };
    preloadStill(`${stillOf(id)}-left`);
  }

  /** The drink in front of you. Each press takes a sip. */
  _sipButton() {
    const { glass } = this;
    const button = el("button", { type: "button", className: "bar-sip" });
    const show = () => {
      button.innerHTML = drinkArt(glass.id, glass.left);
      button.setAttribute("aria-label", glass.left ? `Sip the ${glass.name}, ${glass.left} of ${SIPS} left` : `Empty ${glass.name} glass. Clear it away`);
      if (glass.left) button.append(el("span", { className: "bar-sip__hint", textContent: "Take a sip" }));
    };
    button.addEventListener("click", () => {
      if (!glass.left) { this.glass = null; sfx("click"); this._bar(); return; }
      glass.left -= 1;
      sfx(glass.left ? "tick" : "push");
      show();
      if (!glass.left) this._speak("That one did not stand a chance. Another?");
    });
    show();
    return button;
  }

  _speak(text) {
    this._say = text;
    this._words.lastElementChild.textContent = text;
  }

  /* Pouring your own */

  _mixSide(glass) {
    const { pour } = this;
    const steps = el("ol", { className: "pour-steps" }, pour.parts.map((part) => el("li", {}, [el("i", { style: `background:${part.color}` }), el("span", { textContent: part.name }), el("small")])));
    const button = el("button", { type: "button", className: "btn primary big pour-btn" });
    const total = () => pour.layers.reduce((sum, layer) => sum + layer.amount, 0);
    const markFor = (index) => pour.parts.slice(0, index + 1).reduce((sum, part) => sum + part.share, 0);
    let index = pour.errors.length;
    let pressedAt = 0;
    let stop = null;
    let tip = 0;
    let time = 0;

    const painter = pourPainter(pour.id);
    glass.replaceChildren(painter.node);
    const draw = () => painter.paint({ layers: pour.layers, mark: index < pour.parts.length ? markFor(index) : null, pour: pour.parts[index]?.key ?? null, tip, time });
    /** Tip the bottle over or lift it, by `dt` seconds. */
    const lean = (dt) => {
      if (!reducedMotion()) time += dt;
      const step = reducedMotion() ? 1 : dt / TIP_SECONDS;
      tip = Math.max(0, Math.min(1, tip + (pour.on ? step : -step)));
    };
    const label = () => {
      button.textContent = pour.on ? "Let go at the line" : `Pour the ${pour.parts[index].name.toLowerCase()}`;
      [...steps.children].forEach((node, i) => { node.classList.toggle("is-now", i === index); node.classList.toggle("is-done", i < index); });
    };
    const start = () => {
      if (pour.on || index >= pour.parts.length) return;
      pour.on = true;
      pressedAt = performance.now();
      pour.layers.push({ color: pour.parts[index].color, amount: 0 });
      sfx("push");
      label();
      stop = this._loop((dt) => {
        pour.layers.at(-1).amount += dt * POUR_PER_SECOND;
        lean(dt);
        draw();
        if (total() >= 1.06) { release(true); return false; }
        return true;
      });
      this._onStop(() => { pour.on = false; });
    };
    const release = (force = false) => {
      if (!pour.on || (!force && performance.now() - pressedAt < TAP_MS)) return;
      stop?.();
      pour.on = false;
      const off = total() - markFor(index);
      pour.errors.push(Math.abs(off));
      steps.children[index].lastElementChild.textContent = Math.abs(off) < 0.018 ? "On the line" : off > 0 ? "A splash over" : "A little short";
      index += 1;
      sfx("tick");
      if (index < pour.parts.length) {
        label();
        this._loop((dt) => { if (pour.on) return false; lean(dt); draw(); return tip > 0; });
        return;
      }
      this._finishPour();
    };
    button.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      e.preventDefault();
      button.focus({ preventScroll: true });
      if (pour.on) { release(true); return; }
      button.setPointerCapture?.(e.pointerId);
      start();
    });
    button.addEventListener("pointerup", () => release());
    button.addEventListener("pointercancel", () => release(true));
    button.addEventListener("contextmenu", (e) => e.preventDefault());
    const isPress = (e) => e.key === " " || e.key === "Enter";
    button.addEventListener("keydown", (e) => {
      if (!isPress(e)) return;
      e.preventDefault();
      if (e.repeat) return;
      if (pour.on) release(true); else start();
    });
    button.addEventListener("keyup", (e) => { if (isPress(e)) { e.preventDefault(); release(); } });
    draw();
    label();
    return [
      el("h2", { textContent: pour.name }), steps, button,
      el("p", { className: "dim", textContent: "Hold the button, or tap once to start and again to stop." }),
      choices([], { label: "Let the bar finish it", run: () => this._finishPour(true) }),
    ];
  }

  _finishPour(handOver = false) {
    const { pour } = this;
    const { mix } = this.round;
    const miss = pour.errors.reduce((sum, error) => sum + Math.max(0, error - 0.012), 0) / Math.max(1, pour.errors.length);
    const result = finishMix(this.session, this.round, handOver ? 0 : Math.max(0, 100 - miss * 700));
    this.pour = null;
    this._serve(mix.drinkId, pour.name);
    this._say = handOver ? "No shame in it. Here you go." : result.message;
    this._result = handOver ? null : { ok: true, title: `${result.score} out of 100`, message: result.refund ? `You get ${fmtChips(result.refund)} back.` : "No money back this time." };
    if (result.refund) celebrate("small"); else sfx("push");
    this._paid();
    this._bar();
  }

  /* The bill */

  _settle() {
    if (this.round.mix) this._finishPour(true);
    const result = settleBarRound(this.session, this.round);
    this.hooks.onPersist?.();
    const leave = () => { if (this._fromList) this._list(); else this.close(); };
    if (!result.drinks && !this.round.tab) { leave(); return; }
    const counts = new Map();
    for (const id of this.round.drinksOrdered) counts.set(id, (counts.get(id) ?? 0) + 1);
    const rows = [...counts].map(([id, n]) => {
      const drink = this.venue.drinks.find((entry) => entry.id === id);
      return { label: n > 1 ? `${drink.name}, ${n}` : drink.name, value: fmtChips(drink.price * n) };
    });
    const extra = this.round.tab - rows.reduce((sum, row, i) => sum + this.venue.drinks.find((entry) => entry.id === [...counts.keys()][i]).price * [...counts.values()][i], 0);
    if (extra) rows.push({ label: extra > 0 ? "Tips and rounds" : "Mixed it yourself", value: extra > 0 ? fmtChips(extra) : `-${fmtChips(-extra)}`, kind: extra < 0 ? "bonus" : "" });
    this.phase = "bill";
    this._screenKeyDown = null;
    this._draw({
      key: "bill", title: "Last call", line: this.venue.name, still: "bar", back: { label: this._fromList ? "All bars" : "Leave", run: leave },
      body: [el("div", { className: "venue-bill" }, [
        paper({ title: this.venue.name, lines: [`Served by ${BAR_ROOMS[this.venue.id].name}`], rows, totals: [{ label: "Paid", value: fmtChips(this.round.tab) }], foot: "Drink some water." }),
        choices([{ label: "One more round", run: () => this._sit(this.venue.id) }], { label: this._fromList ? "Try another bar" : "Leave", run: leave }),
      ])],
    });
    if (!reducedMotion()) this._panel.classList.add("is-billed");
  }
}
