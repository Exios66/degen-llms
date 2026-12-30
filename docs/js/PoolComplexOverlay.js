/** The pool deck: a hub with six places to go, four of them with a game in them. */
import { fmtChips } from "./core.js";
import {
  BEACH_CLUB_ACTIONS, CABANA_SERVICES, POOL_EVENTS, POOL_PRICES, POOL_ZONES, SOAKS,
  beachClubAction, bookCabana, cabanaPrice, cabanaService, cabanaToday, ensurePoolComplex, enterBeachClub, enterZone, getPoolSummary, soakHotTub,
} from "./pool-complex.js";
import { sfx } from "./sound.js";
import { POOL_SETS } from "./ui/pool-art.js";
import { enliven } from "./ui/living-still.js";
import { raveGame, reefGame, ringGame, waveGame } from "./ui/pool-games.js";
import { announceStories, choices, outcomeNote, speaker } from "./ui/resort-kit.js";
import { el } from "./ui/shell.js";
import { choicePills } from "./ui/venue-kit.js";
import { VenueOverlay, stageAndSide } from "./ui/venue-overlay.js";
import { setArt, setLayers, setPhoto } from "./ui/venue-sets.js";

const EXTRA_VIEWS = new Set(["hub", "events"]);
const GAME_ZONES = new Set(["wave_pool", "shark_reef", "beach_rave"]);
const CARD_NOTES = {
  wave_pool: `Rides ${fmtChips(POOL_PRICES.wave)}, rings from ${fmtChips(POOL_PRICES.ringMin)}`,
  hot_tubs: "Free",
  shark_reef: "Free",
  beach_rave: `Dances ${fmtChips(POOL_PRICES.rave)}`,
};

/** Only the beach and the wave pool have the big surf; each other corner has its own water. */
const ZONE_SOUND = {
  hub: ["pool", { air: "beach" }], events: ["pool", { air: "beach" }], wave_pool: ["pool", { air: "beach" }],
  hot_tubs: ["pool", { air: "tubs" }], cabanas: ["pool", { air: "cabanas" }], shark_reef: ["water", { air: "reef" }],
  beach_club: ["pool", { air: "sundeck" }], beach_rave: ["club", { air: "rave" }],
};

export class PoolComplexOverlay extends VenueOverlay {
  constructor(root, hooks = {}) {
    super(root, hooks, { openClass: "pool-overlay--open", bodyClass: "pool-overlay-active", sound: ZONE_SOUND.hub });
    this.zoneId = "hub";
    this.returnView = null;
    this._waveGame = "wave";
    this._result = null;
  }

  /** @param {string} zoneId "hub", "events", or one of POOL_ZONES */
  open(zoneId = "hub") {
    if (!this.session) return;
    ensurePoolComplex(this.session);
    this._enter();
    this.openZone(zoneId ?? "hub");
  }

  openZone(zoneId) {
    if (!this.active) { this.open(zoneId); return; }
    this.zoneId = EXTRA_VIEWS.has(zoneId) || POOL_ZONES[zoneId] ? zoneId : "hub";
    this._playScene(ZONE_SOUND[this.zoneId]);
    this._result = null;
    const paysAtTheRope = this.zoneId === "beach_club" && !ensurePoolComplex(this.session).flags.beach_club_pass;
    if (POOL_ZONES[this.zoneId] && !paysAtTheRope) {
      const res = enterZone(this.session, this.zoneId);
      // A game has no result line until it is played, so a story found at its door is a message.
      if (res.unlock && GAME_ZONES.has(this.zoneId)) announceStories(res);
      else if (res.unlock) this._result = res;
      this.hooks.onPersist?.();
    }
    this._show();
  }

  close() {
    if (!this.active) return;
    this.hooks.onPersist?.();
    this.zoneId = "hub";
    this._leave();
  }

  _refresh() {
    this._show();
  }

  _show() {
    this._screenKeyDown = null;
    const draw = {
      hub: () => this._hub(), events: () => this._stories(), wave_pool: () => this._waves(), hot_tubs: () => this._hotTubs(),
      cabanas: () => this._cabanas(), shark_reef: () => this._game(reefGame), beach_club: () => this._beachClub(), beach_rave: () => this._game(raveGame),
    }[this.zoneId];
    draw();
  }

  _screen(body, { className = "", title = POOL_ZONES[this.zoneId].label, line = POOL_ZONES[this.zoneId].description } = {}) {
    this._draw({
      key: `${this.zoneId}${this.zoneId === "wave_pool" ? this._waveGame : ""}`, title, line, tone: "pool", className, still: "pool",
      back: { label: "Pool deck", run: () => this.openZone("hub") }, body,
    });
  }

  _hub() {
    const pc = ensurePoolComplex(this.session);
    const note = (id) => {
      if (id === "cabanas") return cabanaToday(this.session) ? "Yours today" : `${fmtChips(cabanaPrice(this.session))} a day`;
      if (id === "beach_club") return pc.flags.beach_club_pass ? "You have a pass" : `${fmtChips(POOL_PRICES.cover)} cover`;
      return CARD_NOTES[id];
    };
    this._draw({
      key: "hub", title: "Mandalay Beach", line: getPoolSummary(this.session), still: "pool", tone: "pool",
      back: { label: "Leave", run: () => this.close() },
      body: [
        el("div", { className: "pool-zones" }, Object.values(POOL_ZONES).map((zone, i) => el("button", {
          type: "button", className: `pool-zone-card menu-btn${pc.visitedZones.includes(zone.id) ? " is-visited" : ""}`, onclick: () => { sfx("step"); this.openZone(zone.id); },
        }, [
          el("span", { className: "pool-zone-card__art" }, [setPhoto(POOL_SETS[zone.id][0])]),
          el("span", { className: "pool-zone-card__name" }, [el("span", { className: "num", textContent: `${i + 1}` }), el("span", { "data-label": zone.label, textContent: zone.label })]),
          el("span", { className: "pool-zone-card__text", textContent: zone.description }),
          el("span", { className: "pool-zone-card__note", textContent: note(zone.id) }),
        ]))),
        choices([{ label: "Stories from the deck", note: `${pc.unlockedEvents.length} of ${Object.keys(POOL_EVENTS).length} found`, run: () => this.openZone("events") }], null, { start: 7 }),
      ],
    });
  }

  _stories() {
    const pc = ensurePoolComplex(this.session);
    const art = { first_splash: "wave_pool", steam_and_chips: "hot_tubs", cabana_king: "cabanas", reef_photographer: "shark_reef", beach_club_initiate: "beach_club", rave_til_dawn: "beach_rave", eleven_acres: "wave_pool", steve_at_the_reef: "shark_reef" };
    const hints = { first_splash: "Get into the wave pool.", steam_and_chips: "Sit in a hot tub while you are ahead for the trip.", cabana_king: "Rent a cabana.", reef_photographer: "Photograph all five species.", beach_club_initiate: "Get past the rope.", rave_til_dawn: "Finish all three rounds of a dance.", eleven_acres: "Visit every part of the deck.", steve_at_the_reef: "Hear a rumour in the hot tubs, then visit the reef." };
    this._screen([el("ul", { className: "pool-stories" }, Object.values(POOL_EVENTS).map((event) => {
      const found = pc.unlockedEvents.includes(event.id);
      return el("li", { className: found ? "" : "is-locked" }, [
        el("div", {}, [setPhoto(POOL_SETS[art[event.id]][0])]), el("h2", { textContent: found ? event.label : "Not yet" }), el("p", { textContent: found ? event.narrative : hints[event.id] }),
      ]);
    }))], { title: "Stories from the deck", line: `${pc.unlockedEvents.length} of ${Object.keys(POOL_EVENTS).length} found.` });
  }

  _game(build, before = null) {
    // The frame clears loops when it draws, so it goes up before the game starts its own.
    this._screen([], { className: "venue--game" });
    const game = build(this);
    this._body.replaceChildren(...[before, stageAndSide(game.stage, game.side)].filter(Boolean));
    this._screenKeyDown = game.onKey;
  }

  _waves() {
    const games = { wave: waveGame, ring: ringGame };
    this._game(games[this._waveGame], choicePills("Game", [{ value: "wave", label: "Catch a wave" }, { value: "ring", label: "Ring toss" }], this._waveGame, (value) => { this._waveGame = value; this._show(); }));
  }

  /** Do one thing, save it, and show what happened. */
  _act(run, sound = "chip") {
    const before = this.session.wallet.balance;
    this._result = run();
    sfx(this._result.ok ? (this.session.wallet.balance < before ? "chips" : sound) : "error");
    this.hooks.onPersist?.();
    this._show();
  }

  _place(host, options, idle) {
    const [id, mood] = POOL_SETS[this.zoneId];
    const stage = el("div", { className: "pool-picture", role: "img", "aria-label": POOL_ZONES[this.zoneId].label }, setLayers(id, mood));
    this._screen([stageAndSide(stage, [host, outcomeNote(this._result, idle), choices(options)])]);
    enliven(stage, id, setArt(id), this);
  }

  _hotTubs() {
    this._place(
      speaker("hot_tub_hal", "Hal, in the corner", "Plenty of room. Mind the bubbles, they have opinions."),
      Object.entries(SOAKS).map(([id, soak]) => ({ label: soak.label, run: () => this._act(() => soakHotTub(this.session, id), "push") })),
      "The water is warm and nobody is in a hurry.",
    );
  }

  _cabanas() {
    const booked = cabanaToday(this.session);
    const price = cabanaPrice(this.session);
    const discount = price < POOL_PRICES.cabana ? `Pearl members pay ${fmtChips(price)} instead of ${fmtChips(POOL_PRICES.cabana)}.` : "Pearl members save 20%.";
    this._place(
      speaker("cabana_curtis", "Curtis, cabana host", booked ? "Number four is all yours. Wave if you need ice." : "One left in the shade. It goes until the day turns over."),
      booked
        ? Object.entries(CABANA_SERVICES).map(([id, service]) => ({ label: service.label, price: service.price ? fmtChips(service.price) : "Free", run: () => this._act(() => cabanaService(this.session, id)) }))
        : [{ label: "Rent a cabana for the day", price: fmtChips(price), note: discount, run: () => this._act(() => bookCabana(this.session)) }],
      booked ? "Your cabana is booked until the resort's day ends." : "A day bed, a fan and four walls of canvas.",
    );
  }

  _beachClub() {
    const inside = ensurePoolComplex(this.session).flags.beach_club_pass;
    const openBar = () => {
      const bar = this.hooks.barOverlay;
      bar.setSession(this.session);
      bar.open("pool_beach_club");
    };
    this._place(
      speaker("cocktail_cora", "Cora, Beach Club", inside ? "Loungers on the left, bar on the right." : `The cover is ${fmtChips(POOL_PRICES.cover)}, once, and your pass is good for the whole stay.`),
      inside
        ? [
          this.hooks.barOverlay ? { label: "Order at the Beach Club bar", note: "Four frozen and fizzy drinks", run: openBar }
            : { label: BEACH_CLUB_ACTIONS.bar.label, price: fmtChips(POOL_PRICES.frozen), run: () => this._act(() => beachClubAction(this.session, "bar")) },
          { label: BEACH_CLUB_ACTIONS.sun_deck.label, price: "Free", run: () => this._act(() => beachClubAction(this.session, "sun_deck")) },
          { label: BEACH_CLUB_ACTIONS.vip_rope.label, price: fmtChips(POOL_PRICES.vip), run: () => this._act(() => beachClubAction(this.session, "vip_rope")) },
        ]
        : [{ label: `Pay the ${fmtChips(POOL_PRICES.cover)} cover`, note: `You have ${fmtChips(this.session.wallet.balance)}. For guests over 21.`, run: () => this._act(() => enterBeachClub(this.session)) },
          { label: "Not today", run: () => this.openZone("hub") }],
      inside ? "You have a pass for the stay." : "Nothing is charged until you say so.",
    );
  }
}
