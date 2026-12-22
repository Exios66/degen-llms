/** The dining rooms: a menu card, a table, a waiter who has opinions, and a bill. */
import { track } from "./achievements.js";
import { fmtChips } from "./core.js";
import {
  COURSES, DINING_EGGS, DINING_VENUES, canEnterDining, createSitting, ensureDining, getVenueById, giftRoom, orderAndConsume, resolveEncounter, settleSitting,
} from "./dining.js";
import { sfx } from "./sound.js";
import { DINING_ROOMS, diningRoom, diningTable } from "./ui/dining-art.js";
import { dishArt } from "./ui/dish-art.js";
import { choices, outcomeNote, paintCast, paper } from "./ui/resort-kit.js";
import { el } from "./ui/shell.js";
import { celebrate } from "./ui/table-kit.js";
import { choicePills, progressMeter } from "./ui/venue-kit.js";
import { VenueOverlay, stageAndSide } from "./ui/venue-overlay.js";

const BITES = 4;
const PACES = [
  { value: "pace", label: "Take your time", note: "Fills you less" },
  { value: "clean_plate", label: "Clear the plate", note: "Scores more" },
  { value: "chase_shots", label: "With a chaser", note: "One stiff drink" },
];
const TIPS = [0, 15, 18, 20, 25];
const TIP_WORDS = [[25, "That is very kind. Your table is your table from now on."], [18, "Thank you. It was a pleasure."], [15, "Thank you. Mind the step."], [0, "Of course. Good night."]];
const SIGNATURE = { aureole: "aur_tasting", border_grill: "bg_guacamole", stripsteak: "ss_wagyu" };

export class DiningOverlay extends VenueOverlay {
  constructor(root, hooks = {}) {
    super(root, hooks, { openClass: "dining-overlay--open", bodyClass: "dining-overlay-active", sound: "dining" });
    this.sitting = null;
    this.phase = "select";
  }

  /** @param {string | null} venueId a room to be seated in; the choice of rooms otherwise */
  open(venueId = null) {
    if (!this.session || this.active) return;
    const gate = canEnterDining(this.session);
    if (!gate.ok) {
      this.hooks.onStatus?.(gate.message, "error");
      return;
    }
    ensureDining(this.session);
    this.pace = "pace";
    this._fromList = !getVenueById(venueId);
    this._enter();
    if (this._fromList) this._rooms();
    else this._sit(venueId);
  }

  close() {
    if (!this.active) return;
    if (this.sitting && !this.sitting.closed) settleSitting(this.session, this.sitting, 0);
    this.sitting = null;
    this.phase = "select";
    this.hooks.onPersist?.();
    this._leave();
  }

  /* Choosing a room */

  _rooms() {
    this.phase = "select";
    this.sitting = null;
    const best = ensureDining(this.session).venueHighScores;
    this._draw({
      key: "select", title: "Resort dining", line: "Three rooms, one stomach.", still: "dining", back: { label: "Leave", run: () => this.close() },
      body: [el("ul", { className: "dining-rooms menu-list" }, DINING_VENUES.map((venue, i) => el("li", {}, [el("button", {
        type: "button", className: "menu-btn dining-room", onclick: () => { sfx("step"); this._sit(venue.id); },
      }, [
        el("span", { className: "dining-room__art", innerHTML: diningRoom(venue.id) + diningTable(venue.id) }),
        el("span", { className: "dining-room__dish", innerHTML: dishArt(SIGNATURE[venue.id]) }),
        el("span", { className: "dining-room__name" }, [el("span", { className: "num", textContent: `${i + 1})` }), el("span", { "data-label": venue.name, textContent: venue.name })]),
        el("span", { className: "dining-room__kind", textContent: `${venue.type} by ${venue.chef}` }),
        el("span", { className: "dining-room__text", textContent: venue.description }),
        el("span", { className: "dining-room__note", textContent: best[venue.id] ? `Your best table score is ${best[venue.id]}` : venue.hours }),
      ])])))],
    });
  }

  /* At the table */

  _sit(venueId) {
    this.phase = "table";
    this.sitting = createSitting(venueId, this.session);
    this.plate = null;
    this.glass = null;
    this.pick = null;
    this._result = null;
    this._say = this.sitting.fullness ? this.sitting.lastMessage : DINING_ROOMS[venueId].hello;
    this._table();
  }

  get venue() {
    return getVenueById(this.sitting.venueId);
  }

  _table() {
    const { sitting, venue } = this;
    const item = this.pick ? venue.menu.find((entry) => entry.id === this.pick) : null;
    this._draw({
      key: `table${item ? "pick" : sitting.pendingEncounter ? "guest" : ""}`, title: venue.name, line: `${venue.type} by ${venue.chef}`, still: "dining", className: "venue--dining",
      back: item ? { label: "Menu", run: () => { this.pick = null; this._table(); } } : { label: "Ask for the bill", run: () => this._bill() },
      body: [stageAndSide(this._scene(item), item ? this._pickSide(item) : sitting.pendingEncounter ? this._guestSide(sitting.pendingEncounter) : sitting.busted ? this._fullSide() : this._menuSide())],
    });
  }

  _scene(item) {
    const room = DINING_ROOMS[this.venue.id];
    if (this._waiter?.dataset.cast !== room.cast) {
      this._waiter = el("canvas", { className: "dining-scene__waiter", width: "520", height: "520", "data-cast": room.cast, "aria-hidden": "true" });
      paintCast(this._waiter, room.cast, { frame: "bust" });
    }
    const preview = item ? { id: item.id, name: item.name, left: BITES } : null;
    const isGlass = item?.course === "pour";
    this._words = el("p", { className: "bar-scene__words", role: "status" }, [el("strong", { textContent: room.name }), el("span", { textContent: this._say })]);
    return el("div", { className: "bar-scene dining-scene", role: "group", "aria-label": `Your table at ${this.venue.name}, with ${room.name} beside it` }, [
      el("div", { className: "bar-scene__room" }, [
        el("div", { className: "bar-scene__layer", innerHTML: diningRoom(this.venue.id) }), this._waiter,
        el("div", { className: "bar-scene__layer", innerHTML: diningTable(this.venue.id) }),
        el("div", { className: "dining-scene__plate" }, [preview && !isGlass ? this._serving(preview, true) : this.plate ? this._serving(this.plate) : null]),
        el("div", { className: "dining-scene__glass" }, [preview && isGlass ? this._serving(preview, true) : this.glass ? this._serving(this.glass) : null]),
      ]),
      this._words,
    ]);
  }

  /** What is in front of you. Each press takes a bite or a sip. */
  _serving(dish, preview = false) {
    if (preview) return el("div", { className: "dining-serving", innerHTML: dishArt(dish.id) });
    const drink = dish === this.glass;
    const button = el("button", { type: "button", className: `dining-serving${dish.fresh ? " is-fresh" : ""}` });
    dish.fresh = false;
    const show = () => {
      button.innerHTML = dishArt(dish.id, BITES - dish.left);
      button.disabled = !dish.left;
      button.setAttribute("aria-label", dish.left ? `${drink ? "Sip" : "Taste"} the ${dish.name}, ${dish.left} of ${BITES} left` : `${dish.name}, finished`);
      if (dish.left) button.append(el("span", { className: "bar-sip__hint", textContent: drink ? "Take a sip" : "Take a bite" }));
    };
    button.addEventListener("click", () => {
      dish.left -= 1;
      sfx(dish.left ? "tick" : "push");
      show();
      if (!dish.left) this._speak(drink ? "Can I bring you another?" : "I will tell the kitchen. They worry.");
    });
    show();
    return button;
  }

  _speak(text) {
    this._say = text;
    this._words.lastElementChild.textContent = text;
  }

  _standing() {
    const { sitting } = this;
    const full = sitting.fullness;
    return el("div", { className: "dining-standing" }, [
      progressMeter(full / 100, full < 30 ? "Hungry" : full < 60 ? "Comfortable" : full < 85 ? "Getting full" : "One more bite, maybe"),
      progressMeter(sitting.composure / 100, sitting.composure > 70 ? "Composed" : sitting.composure > 40 ? "A little loud" : "Tie on your head"),
    ]);
  }

  _tab() {
    const { sitting } = this;
    return el("p", { className: "bar-tab" }, [
      el("span", { textContent: sitting.coursesCleared ? `Table score ${sitting.score}` : "Nothing ordered yet" }),
      el("strong", { textContent: fmtChips(sitting.tab - sitting.encounterChips) }),
    ]);
  }

  _menuSide() {
    const credit = ensureDining(this.session).buffetCompCredits;
    let number = 0;
    return [
      this._standing(), outcomeNote(this._result),
      el("section", { className: "menu-card", "aria-label": `Menu at ${this.venue.name}` }, [
        el("h2", { textContent: this.venue.name }),
        credit ? el("p", { className: "menu-card__credit", textContent: `You have ${credit} dining ${credit === 1 ? "credit" : "credits"}. Each covers one plate.` }) : null,
        ...Object.entries(COURSES).map(([course, title]) => {
          const items = this.venue.menu.filter((item) => item.course === course);
          return items.length ? el("div", {}, [el("h3", { textContent: title }), el("ul", { className: "menu-list" }, items.map((item) => {
            number += 1;
            const free = credit > 0 && item.kind === "food";
            return el("li", {}, [el("button", {
              type: "button", className: "menu-btn menu-line", disabled: !free && item.price > this.session.wallet.balance, onclick: () => { sfx("click"); this.pick = item.id; this._result = null; this._table(); },
            }, [
              el("span", { className: "num", textContent: `${number})` }), el("span", { className: "menu-line__name", "data-label": item.name, textContent: item.name }),
              el("span", { className: "menu-line__price", textContent: free ? "Credit" : fmtChips(item.price) }), el("span", { className: "menu-line__text", textContent: item.description }),
            ])]);
          }))]) : null;
        }),
      ]),
      this._tab(),
    ];
  }

  _pickSide(item) {
    const free = ensureDining(this.session).buffetCompCredits > 0 && item.kind === "food";
    return [
      el("h2", { textContent: item.name }), el("p", { textContent: item.description }),
      choicePills(item.course === "pour" ? "How will you have it?" : "How will you eat it?", PACES, this.pace, (value) => { this.pace = value; }),
      el("button", { type: "button", className: "btn primary big", textContent: free ? "Order it with a dining credit" : `Order it, ${fmtChips(item.price)}`, onclick: () => this._order(item) }),
      choices([], { label: "Back to the menu", run: () => { this.pick = null; this._table(); } }), this._standing(),
    ];
  }

  _order(item) {
    const known = new Set(ensureDining(this.session).unlockedEggs);
    const result = orderAndConsume(this.session, this.sitting, item.id, this.pace);
    this.pick = null;
    if (!result.ok) {
      sfx("error");
      this._result = result;
      this._table();
      return;
    }
    sfx("chips");
    this._paid();
    const dish = { id: item.id, name: item.name, left: BITES, fresh: true };
    if (item.course === "pour") this.glass = dish; else this.plate = dish;
    this._say = result.busted ? result.message : `${item.name}. Enjoy.`;
    this._result = { ok: !result.busted, message: this._withStories(result.message, known) };
    this._table();
  }

  _withStories(text, known) {
    const found = ensureDining(this.session).unlockedEggs.filter((id) => !known.has(id));
    if (found.length) sfx("unlock");
    return [text, ...found.map((id) => `Story found: ${DINING_EGGS[id]}`)].join(" ");
  }

  _guestSide(guest) {
    const { balance } = this.session.wallet;
    return [el("h2", { textContent: guest.title }), el("p", { textContent: guest.body }), choices(guest.choices.map((choice) => {
      const { chips = 0 } = choice.effect;
      const gift = Math.min(chips, giftRoom(this.sitting));
      return {
        label: choice.label, price: chips < 0 ? fmtChips(-chips) : null, note: gift > 0 ? `Takes ${fmtChips(gift)} off your bill` : null, disabled: balance < -chips,
        run: () => {
          const result = resolveEncounter(this.session, this.sitting, choice.id);
          this._result = result;
          this._paid();
          if (chips > 0) celebrate("small"); else sfx(result.ok ? "chip" : "error");
          this._table();
        },
      };
    })), this._tab()];
  }

  _fullSide() {
    return [this._standing(), outcomeNote(this._result), el("button", { type: "button", className: "btn primary big", textContent: "Ask for the bill", onclick: () => this._bill() }), this._tab()];
  }

  /* The bill */

  _bill() {
    const { sitting, venue } = this;
    const leave = () => { if (this._fromList) this._rooms(); else this.close(); };
    if (!sitting.coursesCleared) { sitting.closed = true; leave(); return; }
    this.phase = "bill";
    this.tip ??= 18;
    const draw = () => {
      const tip = Math.round(sitting.tab * (this.tip / 100));
      const food = new Map();
      for (const id of sitting.orderedIds) food.set(id, (food.get(id) ?? 0) + 1);
      const rows = [...food].map(([id, n]) => {
        const item = venue.menu.find((entry) => entry.id === id);
        return { label: n > 1 ? `${item.name}, ${n}` : item.name, value: fmtChips(item.price * n), price: item.price * n };
      });
      const listed = rows.reduce((sum, row) => sum + row.price, 0);
      const extras = sitting.encounterLog.reduce((sum, entry) => sum + (entry.cost ?? 0), 0);
      if (extras) rows.push({ label: "Sent to other tables", value: fmtChips(extras) });
      if (listed + extras > sitting.tab) rows.push({ label: "Dining credit", value: `-${fmtChips(listed + extras - sitting.tab)}`, kind: "bonus" });
      if (sitting.encounterChips) rows.push({ label: "With our compliments", value: `-${fmtChips(sitting.encounterChips)}`, kind: "bonus" });
      const afford = tip <= this.session.wallet.balance;
      this._draw({
        key: "bill", title: "The bill", line: venue.name, still: "dining", back: { label: "Pay and leave", run: () => this._pay(leave) },
        body: [el("div", { className: "venue-bill" }, [
          paper({
            title: venue.name, lines: [`Served by ${DINING_ROOMS[venue.id].name}`], rows,
            totals: [{ label: "Paid as you ordered", value: fmtChips(sitting.tab - sitting.encounterChips) }, { label: `Tip, ${this.tip}%`, value: fmtChips(tip), kind: "due" }],
            foot: `Table score ${sitting.score}`,
          }),
          choicePills("Leave a tip", TIPS.map((value) => ({ value, label: value ? `${value}%` : "None" })), this.tip, (value) => { this.tip = value; draw(); }),
          el("button", { type: "button", className: "btn primary big", disabled: !afford, textContent: tip ? `Tip ${fmtChips(tip)} and leave` : "Leave without a tip", onclick: () => this._pay(leave) }),
          afford ? null : outcomeNote({ ok: false, message: `You have ${fmtChips(this.session.wallet.balance)} left. Pick a smaller tip.` }),
        ])],
      });
    };
    draw();
    this._panel.classList.add("is-billed");
  }

  _pay(leave) {
    const best = ensureDining(this.session).venueHighScores[this.venue.id] ?? 0;
    const percent = Math.round(this.sitting.tab * (this.tip / 100)) <= this.session.wallet.balance ? this.tip : 0;
    const result = settleSitting(this.session, this.sitting, percent);
    track("meal", { venue: this.venue.id });
    sfx("chips");
    this._paid();
    const words = TIP_WORDS.find(([least]) => percent >= least)[1];
    this.hooks.onStatus?.(`${words} ${result.message}${result.score > best ? " A new best table." : ""}`, "success");
    leave();
  }
}
