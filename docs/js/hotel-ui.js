/** The hotel: lobby, the way up, your room and everything in it. The front desk is in ui/hotel-desk.js. */
import { fmtChips } from "./core.js";
import {
  ensureHotel, getRoomType, currentHallwayBeat, hallwayChoice, resetHallway, useRoomKeyToDoor, nightsText,
  getWorldCycleSummary, reservationStatusMessage, canAccessHotelRoom, grantRoomKeyIfReservationReady,
  HALLWAY_LENGTH, WAKE_BONUS, WAKE_FEE,
} from "./hotel.js";
import {
  loadGuestRegistry, listAllGuests, signGuestDirectory, hasSigned, formatSignedAt,
} from "./guest-directory.js";
import {
  ROOM_EVENTS, ROOM_SERVICE_MENU, TV_CHANNELS, MINIBAR_ITEMS, PHONE_CALLS, ROOM_DECISIONS,
  tuneTvChannel, purchaseMinibarItem, makePhoneCall, makeRoomDecision, orderRoomService,
  getUnlockedEvents, ensureRoomAmenities, amenityGate, getEventHint, minibarPrice, servicePrice,
} from "./room-amenities.js";
import { dismissAwaySummary } from "./world-cycle.js";
import { activeMoods, ensureAmenities, itemDetails } from "./casino-amenities.js";
import { getResortCompletion, claimCompletionRewards, maybeAutoSignGuestBook } from "./resort-completion.js";
import * as diningApi from "./dining.js";
import { track } from "./achievements.js";
import { reducedMotion } from "./settings.js";
import { sfx } from "./sound.js";
import { buildFrontDesk } from "./ui/hotel-desk.js";
import { roomDoor, roomScene, shutLift, storyArt, tvPicture, wayUp, WAY_SPOTS } from "./ui/resort-art.js";
import { announceStories, choices, outcomeNote, paneScreen, priceTag } from "./ui/resort-kit.js";
import { dishArt, productArt, snackArt } from "./ui/shop-art.js";
import { scene } from "./ui/draw.js";
import { toast } from "./ui/dialogs.js";
import { venueArt } from "./ui/venue-art.js";

const TABLE_LOOKS = {
  aureole: { shade: "#5a1a2e", dish: "steak_frites" },
  border_grill: { shade: "#1f6b57", dish: "club_sandwich" },
  stripsteak: { shade: "#6b3a14", dish: "burger" },
};

/** @param {object} ctx host context */
export function buildHotelRenderers(ctx) {
  const { pushView, goBack, navigateTo, persist, render, el, banner, chipLine, statusBanner, showStatus } = ctx;

  function session() {
    return ctx.session;
  }
  const hotel = () => ensureHotel(session());
  const keep = (title, text) => ctx.rewardsPhone?.tracker?.keepNote(title, text);
  const back = (label, view) => ({ label, run: () => navigateTo(view) });
  const heading = (title, line) => el("header", { className: "place-head" }, [banner(title), line ? el("p", { textContent: line }) : null]);

  /* ── Lobby ──────────────────────────────────────────────────────────── */

  function skipToDoor() {
    const result = useRoomKeyToDoor(session());
    persist();
    if (!result.ok) { showStatus(result.message, "error"); render(); return; }
    enterRoom();
  }

  function enterRoom() {
    sfx("door");
    track("room", { map: "guest_room" });
    pushView("hotel-room");
  }

  /** The one thing to do next about your room. */
  function nextStep() {
    const h = hotel();
    const summary = getWorldCycleSummary(session());
    if (!summary.booked) return { label: "Book a room", run: () => pushView("hotel-front-desk") };
    if (!canAccessHotelRoom(session())) return { label: "See Carmen at the front desk", run: () => pushView("hotel-front-desk") };
    if (h.reachedRoom) return { label: "Enter your room", run: enterRoom };
    return { label: "Take the elevator up", run: () => pushView("hotel-hallway") };
  }

  function keyCard() {
    const h = hotel();
    const summary = getWorldCycleSummary(session());
    const room = getRoomType(h);
    const open = summary.booked && canAccessHotelRoom(session());
    const next = nextStep();
    return el("section", { className: `key-card is-${h.roomType}`, "aria-label": "Your room key" }, [
      el("p", { className: "key-card__brand", textContent: "Mandalay Bay" }),
      el("p", { className: "key-card__room", textContent: summary.booked ? h.roomNumber : "No room yet" }),
      el("p", { textContent: summary.booked ? `${room.label}, floor ${h.floor}, ${h.wing} tower` : "You have checked out." }),
      el("p", { className: `key-card__state${open ? " is-open" : ""}`, textContent: h.roomEvicted ? "Locked" : open ? "Key active" : summary.booked ? "Waiting for check-in" : "Checked out" }),
      el("button", { type: "button", className: "btn primary", textContent: next.label, onclick: next.run }),
      open && !h.reachedRoom ? el("button", { type: "button", className: "btn ghost", textContent: "Go straight to your door", onclick: skipToDoor }) : null,
    ]);
  }

  function stayFacts() {
    const h = hotel();
    const cycle = getWorldCycleSummary(session());
    const fact = (label, value) => el("div", {}, [el("dt", { textContent: label }), el("dd", { textContent: value })]);
    const moods = activeMoods(session()).map((mood) => mood.label).join(", ");
    return el("dl", { className: "facts" }, [
      fact(`Day ${cycle.displayDay}`, cycle.phaseLabel),
      fact("Next dawn in", cycle.timeLabel.replace(/ until.*$/i, "")),
      cycle.booked ? fact("Your stay", h.nightsRemaining ? `${nightsText(h.nightsRemaining)} left` : "Ends at dawn") : null,
      cycle.dailyTotal ? fact("Tonight's bill", fmtChips(cycle.dailyTotal)) : null,
      moods ? fact("You feel", moods) : null,
    ]);
  }

  /** What dawn did while the guest was away. */
  function awayCard() {
    const { away } = getWorldCycleSummary(session());
    if (!away || (away.noRoom && away.daysAway < 2)) return null;
    const lines = [
      away.noRoom ? "You had no room booked, so nothing was billed." : null,
      away.billed > 0 ? `One night was billed: ${fmtChips(away.billed)}.` : null,
      away.daysFree > 0 ? `You were gone ${away.daysAway} resort days. Only the last night was charged.` : null,
      away.late ? "Late checkout held your room. Your key still works." : null,
      away.ended ? "Your booking ran out, so Carmen checked you out. Your receipt is at the desk." : null,
      away.overdue > 0 ? `${fmtChips(away.overdue)} is overdue. Settle it at the front desk to unlock your room.` : null,
      away.wake?.text,
    ].filter(Boolean);
    return el("section", { className: "note-card", "aria-label": "Since you were last here" }, [
      el("div", {}, [el("h2", { textContent: `Good morning. It is day ${away.day}.` }), ...lines.map((text) => el("p", { textContent: text }))]),
      el("button", { type: "button", className: "btn", textContent: "Got it", onclick: () => { dismissAwaySummary(session()); persist(); render(); } }),
    ]);
  }

  function placeCard(number, { label, text, art, run, tag }) {
    return el("li", {}, [el("button", { type: "button", className: "menu-btn venue-card", onclick: () => { sfx("click"); run(); } }, [
      el("img", { className: "venue-card__art", src: venueArt(art), alt: "", loading: "lazy", decoding: "async" }),
      el("span", { className: "num", textContent: `${number}` }),
      tag ? el("span", { className: "venue-card__tag", textContent: tag }) : null,
      el("span", { className: "venue-card__name", textContent: label }),
      el("span", { className: "venue-card__text", textContent: text }),
    ])]);
  }

  function explorerPanel() {
    const done = getResortCompletion(session());
    const ready = done.rewards.filter((reward) => reward.ready).reduce((sum, reward) => sum + reward.chips, 0);
    const reachable = (view) => typeof ctx.hasView !== "function" || ctx.hasView(view);
    return el("section", { className: "panel explorer" }, [
      el("div", { className: "explorer__head" }, [
        el("div", {}, [el("h2", { textContent: `You have seen ${done.percent}% of the resort` }), el("p", { className: "dim", textContent: done.tagline })]),
        ready ? el("button", { type: "button", className: "btn primary", textContent: `Collect ${fmtChips(ready)}`, onclick: collectRewards }) : null,
      ]),
      el("div", { className: "explorer__track", style: `--v:${done.percent}%` }, [
        el("i"),
        ...done.rewards.map((reward) => el("span", { className: reward.claimed ? "is-claimed" : reward.ready ? "is-ready" : "", style: `left:${reward.at}%` }, [
          el("b", { textContent: fmtChips(reward.chips) }), el("small", { textContent: reward.claimed ? "Collected" : `${reward.at}%` }),
        ])),
      ]),
      el("ul", { className: "explorer__list" }, done.items.map((item) => el("li", {}, [
        el("button", { type: "button", disabled: !reachable(item.view), onclick: () => pushView(item.view) }, [
          el("span", { textContent: item.label }), el("span", { className: "explorer__count", textContent: `${item.current} of ${item.total}` }),
          el("span", { className: "meter", style: `--v:${(item.current / item.total) * 100}%` }, [el("i")]),
        ]),
      ]))),
    ]);
  }

  function collectRewards() {
    const chips = claimCompletionRewards(session());
    persist();
    if (chips) toast({ title: `${fmtChips(chips)} from the resort`, text: "A thank-you for looking around.", icon: "chip", sound: "win" });
    render();
  }

  function renderHotelLobby() {
    grantRoomKeyIfReservationReady(session());
    return paneScreen(ctx.runtime, "hotel-lobby", (pane) => el("div", { className: "resort" }, [
      pane(statusBanner),
      el("header", { className: "resort-hero" }, [
        el("img", { src: venueArt("lobby"), alt: "" }),
        el("div", { className: "resort-hero__body" }, [banner("The Hotel"), el("p", { textContent: "Orchids, marble and a guest book older than the carpet." }), chipLine(), pane(stayFacts)]),
        pane(keyCard),
      ]),
      pane(awayCard),
      pane(() => el("ul", { className: "card-grid place-grid menu-list" }, [
        { label: "Front desk", text: "Check in, upgrade, settle up and check out with Carmen.", art: "lobby", run: () => pushView("hotel-front-desk") },
        { label: hotel().reachedRoom ? "Your room" : "Elevators", text: hotel().reachedRoom ? "Room service, television and that balcony." : "Find your way up to the room.", art: "suite", run: () => (hotel().reachedRoom ? enterRoom() : pushView("hotel-hallway")) },
        { label: "Spa", text: "Warm stones, cold water and a clear head.", art: "spa", run: () => pushView("spa-menu") },
        { label: "Pool complex", text: "Eleven acres of water and one lazy river.", art: "pool", run: () => openPoolComplex("hub") },
        { label: "Resort dining", text: "Three dining rooms worth dressing for.", art: "dining", run: () => pushView("hotel-dining") },
        { label: "The Velvet Ledger", text: "The gentleman's club, behind a velvet rope.", art: "club", run: () => pushView("gentlemans-club") },
        { label: "Horse stables", text: "Meet the residents before you bet on them.", art: "stables", run: () => pushView("horse-stables") },
        { label: "Guest directory", text: "Sign the lobby book. Everyone who came before is in it.", art: "lobby", run: () => pushView("hotel-guest-directory") },
      ].map((place, i) => placeCard(i + 1, place)))),
      pane(explorerPanel),
      choices([{ label: "Return to casino floor", run: () => viewToHub(ctx) }], { label: "Back", run: goBack }, { start: 9 }),
    ]));
  }

  /* ── The way up ─────────────────────────────────────────────────────── */

  function closedDoor(title, text) {
    return el("div", { className: "resort" }, [
      heading(title, text), chipLine(),
      scene(shutLift(), { label: "The elevators", className: "is-wide" }),
      choices([
        { label: "Front desk", note: "Carmen can sort out your key.", run: () => navigateTo("hotel-front-desk") },
        { label: "Hotel lobby", run: () => navigateTo("hotel-lobby") },
      ], { label: "Back", run: goBack }),
    ]);
  }

  function takeWay(root, index) {
    const from = hotel().hallwayProgress;
    const result = hallwayChoice(session(), index);
    persist();
    sfx(result.success ? "door" : "error");
    const moveOn = () => (result.done ? enterRoom() : render());
    if (!result.success || reducedMotion()) {
      moveOn();
      root.querySelector(".outcome")?.scrollIntoView({ block: "nearest" });
      return;
    }
    const spot = WAY_SPOTS[from]?.[index];
    const art = root.querySelector(".scene__art");
    art.style.transformOrigin = `${spot.x}% ${spot.y}%`;
    art.classList.add("is-leaving");
    setTimeout(() => { if (root.isConnected) moveOn(); }, 520);
  }

  function renderHotelHallway() {
    const h = hotel();
    if (!canAccessHotelRoom(session())) {
      return closedDoor("The elevators need a key", h.roomEvicted ? "Your room is locked until the overdue bill is settled." : reservationStatusMessage(session()));
    }
    grantRoomKeyIfReservationReady(session());
    if (h.reachedRoom) {
      return el("div", { className: "resort" }, [
        heading(`Room ${h.roomNumber}`, "The light goes green on the first try."),
        scene(roomDoor(h.roomNumber), { label: "Your door", className: "is-still", spots: [{ label: "Open the door", x: 50, y: 66, run: enterRoom }] }),
        choices([{ label: "Enter your room", run: enterRoom }], back("Back to hotel lobby", "hotel-lobby")),
      ]);
    }
    return paneScreen(ctx.runtime, "hotel-hallway", (pane) => {
      const root = el("div", { className: "resort" }, [
        heading("Find your room"), chipLine(),
        pane(() => {
          const beat = currentHallwayBeat(session());
          const ways = beat.choices(hotel());
          const step = hotel().hallwayProgress;
          return [
            el("p", { className: "scene-text", textContent: beat.text }),
            outcomeNote(hotel().hallwayNote ? { ok: hotel().hallwayNote.ok, message: hotel().hallwayNote.text } : null, `Your key says ${hotel().wing} tower, floor ${hotel().floor}, room ${hotel().roomNumber}.`),
            scene(wayUp(step, hotel()), {
              label: `Step ${step + 1} of ${HALLWAY_LENGTH}`,
              spots: ways.map((way, i) => ({ num: i + 1, label: way.label, ...WAY_SPOTS[step][i], run: () => takeWay(root, i) })),
            }),
            el("ol", { className: "steps", "aria-label": `Step ${step + 1} of ${HALLWAY_LENGTH}` }, Array.from({ length: HALLWAY_LENGTH }, (_, i) => el("li", { className: i < step ? "is-done" : i === step ? "is-now" : "" }))),
            choices([
              ...ways.map((way, i) => ({ label: way.label, run: () => takeWay(root, i) })),
              { label: "Skip the walk", note: "Use your key and go straight to the door.", run: skipToDoor },
              step > 0 ? { label: "Start again from the lobby", run: () => { resetHallway(session()); persist(); render(); } } : null,
            ], back("Back to hotel lobby", "hotel-lobby")),
          ];
        }),
      ]);
      return root;
    });
  }

  /* ── Guest book ─────────────────────────────────────────────────────── */

  function guestEntry(guest) {
    return el("li", {}, [
      el("strong", { textContent: guest.name }),
      el("time", { textContent: formatSignedAt(guest.signedAt) }),
      guest.note ? el("p", { textContent: guest.note }) : null,
    ]);
  }

  function signForm(onSigned) {
    const name = session().playerName?.trim() || "Guest";
    if (hasSigned(name)) return el("p", { className: "guest-book__done", textContent: `${name}, your signature is in the book. It stays there.` });
    const field = (id, label, attrs) => {
      const input = el("input", { id, type: "text", ...attrs });
      return { input, row: el("div", { className: "form-row" }, [el("label", { for: id, textContent: label }), input]) };
    };
    const who = field("guest-book-name", "Your name", { maxLength: 64, value: name, autocomplete: "off" });
    const note = field("guest-book-note", "A note, if you like", { maxLength: 160, placeholder: "What brought you here?", autocomplete: "off" });
    const problem = el("p", { className: "error", role: "alert" });
    return el("form", {
      onsubmit: (e) => {
        e.preventDefault();
        const result = signGuestDirectory(who.input.value, note.input.value);
        if (!result.ok) { problem.textContent = result.message; return; }
        sfx("unlock");
        onSigned();
      },
    }, [who.row, note.row, problem, el("button", { type: "submit", className: "btn primary", textContent: "Sign the book" })]);
  }

  async function openGuestBook(book) {
    try {
      const [registry, guests] = await Promise.all([loadGuestRegistry(), listAllGuests()]);
      book.replaceChildren(
        el("div", { className: "guest-book__page" }, [
          el("h2", { textContent: registry.title }), registry.subtitle ? el("p", { textContent: registry.subtitle }) : null,
          signForm(() => openGuestBook(book)),
        ]),
        el("div", { className: "guest-book__page" }, [
          el("h2", { textContent: `${guests.length} ${guests.length === 1 ? "signature" : "signatures"}` }),
          el("ol", {}, guests.map(guestEntry)),
        ]),
      );
    } catch {
      book.replaceChildren(el("p", { className: "guest-book__page", textContent: "The guest book is out being rebound. Try again in a moment." }));
    }
  }

  function renderHotelGuestDirectory() {
    const book = el("div", { className: "guest-book" }, [el("p", { className: "guest-book__page", textContent: "Opening the guest book." })]);
    openGuestBook(book);
    return el("div", { className: "resort" }, [
      heading("Guest directory", "A leather book in the lobby. Anyone who signs stays in it."), chipLine(), book,
      choices([], back("Back to hotel lobby", "hotel-lobby")),
    ]);
  }

  /* ── Your room ──────────────────────────────────────────────────────── */

  /** The last thing that happened with each amenity, kept until the next one. */
  const said = () => (ctx.runtime.roomSaid ??= {});

  function settle(spot, result, title) {
    said()[spot] = result;
    if (result.ok) keep(title, result.title ?? result.message);
    sfx(result.ok ? "register" : "error");
    announceStories(result);
    signWhenEveryStoryFound();
    persist();
    render();
  }

  function signWhenEveryStoryFound() {
    if (ensureRoomAmenities(hotel()).unlockedEvents.length < Object.keys(ROOM_EVENTS).length) return;
    const entry = maybeAutoSignGuestBook(session(), session().playerName?.trim() || "Guest");
    if (entry && !hasSigned(entry.name)) signGuestDirectory(entry.name, entry.note);
  }

  function openBalcony() {
    const overlay = ctx.balconySmokeOverlay;
    if (!overlay) { showStatus("The balcony door is stuck. Try again in a moment.", "error"); return; }
    overlay.setSession(session());
    overlay.open({ recordDecision: true });
  }

  /** What you can do now comes before what is locked, so it gets the number keys. */
  const openFirst = (items) => [...items.filter((item) => !item.disabled), ...items.filter((item) => item.disabled)];

  const inRoom = () => canAccessHotelRoom(session()) && hotel().reachedRoom;

  function lockedRoom() {
    const h = hotel();
    if (!canAccessHotelRoom(session())) {
      h.reachedRoom = false;
      return closedDoor(getRoomType(h).label, h.roomEvicted ? "Your room is locked until the overdue bill is settled." : reservationStatusMessage(session()));
    }
    return closedDoor(getRoomType(h).label, "Take the elevator up to your door first.");
  }

  /** A screen inside the room; it sends you downstairs when the key stops working. */
  const roomScreen = (view, build) => () => (inRoom() ? paneScreen(ctx.runtime, view, build) : lockedRoom());

  function displayShelf() {
    const items = ensureAmenities(session()).display;
    if (!items.length) return null;
    return el("div", { className: "room-shelf", "aria-label": `On show: ${items.map((id) => itemDetails(id).name).join(", ")}` },
      items.map((id) => el("span", { title: itemDetails(id).name, innerHTML: productArt(itemDetails(id)) })));
  }

  function drawRoom() {
    const h = hotel();
    const ra = ensureRoomAmenities(h);
    const cycle = getWorldCycleSummary(session());
    return scene(roomScene({ type: h.roomType, phase: cycle.phase.id, channel: ra.tvChannel, tray: h.stay.service > 0, wake: ra.wakeUpScheduled }), {
      label: `Your ${getRoomType(h).label}`,
      className: "scene--room",
      layers: [displayShelf()].filter(Boolean),
      spots: [
        { num: 6, label: "Balcony", x: 46, y: 15, run: openBalcony },
        { num: 1, label: "Television", x: 79, y: 50, run: () => pushView("hotel-room-tv") },
        { num: 2, label: "Minibar", x: 86, y: 82, run: () => pushView("hotel-room-minibar") },
        { num: 3, label: "Room service", x: 60.5, y: 90, run: () => pushView("hotel-room-service") },
        { num: 4, label: "Phone", x: 21, y: 74, run: () => pushView("hotel-room-phone") },
        { num: 5, label: "Around the room", x: 39, y: 78, run: () => pushView("hotel-room-decisions") },
        { num: 7, label: "Your things", x: 10, y: 26, run: () => pushView("mall-bag") },
      ],
    });
  }

  function storiesPanel() {
    const found = getUnlockedEvents(hotel());
    const total = Object.keys(ROOM_EVENTS).length;
    const last = found.at(-1);
    return el("section", { className: "panel" }, [
      el("h2", { textContent: "Room stories" }),
      el("div", { className: "meter", style: `--v:${(found.length / total) * 100}%` }, [el("i")]),
      el("p", { className: "dim", textContent: `${found.length} of ${total} found. Mix channels, calls and the minibar and see what happens.` }),
      last ? el("p", {}, [el("strong", { textContent: `${last.label}. ` }), last.narrative]) : null,
      el("button", { type: "button", className: "btn", textContent: "Open the story album", onclick: () => pushView("hotel-room-events") }),
    ]);
  }

  const renderHotelRoom = roomScreen("hotel-room", (pane) => el("div", { className: "resort" }, [
    pane(() => heading(getRoomType(hotel()).label, `Room ${hotel().roomNumber}, floor ${hotel().floor}. ${getRoomType(hotel()).description}`)),
    chipLine(),
    pane(drawRoom),
    pane(stayFacts),
    el("div", { className: "room-columns" }, [
      pane(() => choices([
        { label: "TV channels", note: "Resort loops and the shark cam", run: () => pushView("hotel-room-tv") },
        { label: "Minibar", note: "The sensor never sleeps", run: () => pushView("hotel-room-minibar") },
        { label: "Room service menu", note: "Food that clears your head", run: () => pushView("hotel-room-service") },
        { label: "Room phone", note: "Free calls, anywhere", run: () => pushView("hotel-room-phone") },
        { label: "Around the room", note: "The sign, the tip, the wake-up call", run: () => pushView("hotel-room-decisions") },
        { label: "Step onto the balcony", note: "A smoke break above the Strip", run: openBalcony },
        { label: "Your things", note: "What you bought, wore and put on the shelf", run: () => pushView("mall-bag") },
        { label: "Check out or add a night", note: "Front desk", run: () => navigateTo("hotel-front-desk") },
        { label: "Return to casino floor", run: () => viewToHub(ctx) },
      ], back("Hotel lobby", "hotel-lobby"))),
      pane(storiesPanel),
    ]),
  ]));

  const BACK_TO_ROOM = back("Back to room", "hotel-room");

  const renderHotelRoomTv = roomScreen("hotel-room-tv", (pane) => el("div", { className: "resort" }, [
    heading("Television"), chipLine(),
    el("div", { className: "tv" }, [
      pane(() => {
        const channel = TV_CHANNELS[ensureRoomAmenities(hotel()).tvChannel];
        return el("div", { className: `tv__set${channel ? "" : " is-off"}` }, [
          el("div", { className: "tv__picture", innerHTML: tvPicture(channel?.id) }),
          el("div", { className: "tv__caption", role: "status" }, channel
            ? [el("strong", { textContent: `Now playing. ${channel.label}` }), el("p", { textContent: `${channel.description} ${channel.flavor}` })]
            : [el("strong", { textContent: "The television is off" }), el("p", { textContent: "Pick a channel. Channel 47 is the shark tank." })]),
        ]);
      }),
      pane(() => {
        const ra = ensureRoomAmenities(hotel());
        return choices(Object.values(TV_CHANNELS).map((channel) => {
          const gate = amenityGate(session(), channel);
          return {
            label: channel.label, disabled: Boolean(gate), note: gate ?? (ra.tvChannel === channel.id ? "On now" : ra.channelsWatched.includes(channel.id) ? "Watched" : ""),
            run: () => settle("tv", { ...tuneTvChannel(session(), channel.id), title: channel.label }, "In-room television"),
          };
        }), BACK_TO_ROOM);
      }),
    ]),
  ]));

  function goodsCard({ art, name, text, price, list, disabled, tag, action, run }) {
    return el("li", { className: "goods" }, [
      el("div", { className: "goods__art", innerHTML: art }),
      el("div", { className: "goods__body" }, [
        el("h3", { textContent: name }), el("p", { textContent: text }),
        tag ? el("p", { className: "goods__tag", textContent: tag }) : null,
      ]),
      el("div", { className: "goods__buy" }, [
        priceTag(price, list),
        el("button", { type: "button", className: "btn small", disabled, textContent: action, "aria-label": `${action}: ${name}`, "data-label": name, onclick: run }),
      ]),
    ]);
  }

  const renderHotelRoomMinibar = roomScreen("hotel-room-minibar", (pane) => el("div", { className: "resort" }, [
    heading("Minibar", "Everything costs triple, and the shelf knows when you lift something."), chipLine(),
    pane(() => outcomeNote(said().minibar, "The fridge hums. Everything goes on your folio.")),
    pane(() => {
      const taken = ensureRoomAmenities(hotel()).minibarPurchases;
      return el("ul", { className: "goods-grid is-fridge" }, Object.values(MINIBAR_ITEMS).map((item) => {
        const gate = amenityGate(session(), item);
        const count = taken.filter((id) => id === item.id).length;
        return goodsCard({
          art: snackArt(item.id), name: item.label, text: gate ?? item.flavor, price: minibarPrice(session(), item), list: item.price,
          disabled: Boolean(gate), tag: count ? `Taken ${count === 1 ? "once" : `${count} times`}` : null, action: item.id === "stare_at_minibar" ? "Look" : "Take",
          run: () => settle("minibar", purchaseMinibarItem(session(), item.id), "Minibar"),
        });
      }));
    }),
    pane(() => el("p", { className: "dim", textContent: ensureRoomAmenities(hotel()).minibarTab ? `On this stay's folio from the minibar: ${fmtChips(ensureRoomAmenities(hotel()).minibarTab)}.` : "Nothing on the tab yet." })),
    choices([], BACK_TO_ROOM),
  ]));

  const renderHotelRoomService = roomScreen("hotel-room-service", (pane) => el("div", { className: "resort" }, [
    heading("Room service", "Food takes the edge off a long night. The heavier the plate, the clearer your head."), chipLine(),
    pane(() => outcomeNote(said().service, "The kitchen answers on the first ring.")),
    pane(() => {
      const tried = ensureRoomAmenities(hotel()).dishes;
      return el("ul", { className: "goods-grid" }, Object.values(ROOM_SERVICE_MENU).map((dish) => goodsCard({
        art: dishArt(dish.id), name: dish.label, text: dish.flavor, price: servicePrice(session(), dish), list: dish.price,
        tag: `Clears your head by ${dish.sober} points${tried.includes(dish.id) ? ". Tried" : ""}`, action: "Order",
        run: () => settle("service", orderRoomService(session(), dish.id), "Room service"),
      })));
    }),
    choices([], BACK_TO_ROOM),
  ]));

  // The overworld host has no Strip dispatch screen, so the guest stays by the phone there.
  function openStripLimoDispatch() {
    if (typeof ctx.hasView === "function" && !ctx.hasView("strip-limo")) {
      showStatus("Private driver on file. Strip rides leave from the casino lobby.");
      return;
    }
    pushView("strip-limo");
  }

  function dial(call) {
    const result = makePhoneCall(session(), call.id);
    settle("phone", result, "Room phone");
    if (result.openLimoDispatch) openStripLimoDispatch();
    if (result.openGentlemansClub) pushView("gentlemans-club");
  }

  const renderHotelRoomPhone = roomScreen("hotel-room-phone", (pane) => el("div", { className: "resort" }, [
    heading("Room phone", "Calls are free. The hotel would rather you were up here than unsupervised."), chipLine(),
    pane(statusBanner),
    pane(() => outcomeNote(said().phone, "You have a dial tone and a laminated card of numbers.")),
    pane(() => {
      const made = ensureRoomAmenities(hotel()).phoneCalls;
      return choices([
        made.includes("limo_service") ? { label: "Open the limo desk", note: "Your driver is waiting", run: openStripLimoDispatch } : null,
        made.includes("gentlemans_club") ? { label: "Enter Gentleman's Club", note: "The Velvet Ledger is expecting you", run: () => pushView("gentlemans-club") } : null,
        ...openFirst(Object.values(PHONE_CALLS).map((call) => {
          const gate = amenityGate(session(), call);
          return { label: call.label, note: gate ?? (made.includes(call.id) ? "Called" : ""), disabled: Boolean(gate), run: () => dial(call) };
        })),
      ], BACK_TO_ROOM);
    }),
  ]));

  function wakeUpCard() {
    const ra = ensureRoomAmenities(hotel());
    return el("section", { className: "panel wake-card" }, [
      el("div", {}, [
        el("h2", { textContent: ra.wakeUpScheduled ? "Wake-up call set for dawn" : "Wake-up call" }),
        el("p", { textContent: `Answer it and breakfast is worth ${fmtChips(WAKE_BONUS)}. Sleep through it after a heavy night and the second knock costs ${fmtChips(WAKE_FEE)}.` }),
      ]),
      ra.wakeUpScheduled
        ? el("button", { type: "button", className: "btn", textContent: "Cancel the call", onclick: () => { ra.wakeUpScheduled = false; persist(); render(); } })
        : el("button", { type: "button", className: "btn primary", textContent: "Set the call", onclick: () => settle("decisions", makeRoomDecision(session(), "wake_up_call"), "Wake-up call") }),
    ]);
  }

  /** Decisions with a screen or card of their own are left out of the list. */
  const ELSEWHERE = new Set(["wake_up_call", "room_service", "balcony"]);

  function decide(decision) {
    if (decision.id === "balcony_smoke_pov") { openBalcony(); return; }
    settle("decisions", makeRoomDecision(session(), decision.id), "Your room");
    if (decision.id === "sky_bridge_walk" && said().decisions.ok) pushView("mall-zone", { zone: "place" });
    if (decision.id === "spa_day" && said().decisions.ok) pushView("spa-menu");
  }

  const renderHotelRoomDecisions = roomScreen("hotel-room-decisions", (pane) => el("div", { className: "resort" }, [
    heading("Around the room", "Small choices. Some of them end up on the folio."), chipLine(),
    pane(() => outcomeNote(said().decisions)),
    pane(wakeUpCard),
    pane(() => {
      const made = ensureRoomAmenities(hotel()).decisions;
      return choices(openFirst(Object.values(ROOM_DECISIONS).filter((d) => !ELSEWHERE.has(d.id)).map((decision) => {
        const gate = amenityGate(session(), decision);
        return { label: decision.label, price: decision.price ? fmtChips(decision.price) : "", note: gate ?? (made.includes(decision.id) ? "Done this stay" : ""), disabled: Boolean(gate), run: () => decide(decision) };
      })), BACK_TO_ROOM);
    }),
  ]));

  const renderHotelRoomEvents = roomScreen("hotel-room-events", (pane) => el("div", { className: "resort" }, [
    heading("Story album", "What this room has seen, and hints for the rest."), chipLine(),
    pane(() => {
      const found = ensureRoomAmenities(hotel()).unlockedEvents;
      return el("ul", { className: "album" }, Object.values(ROOM_EVENTS).map((story, i) => {
        const seen = found.includes(story.id);
        return el("li", { className: seen ? "" : "is-hidden" }, [
          el("div", { className: "album__photo", innerHTML: storyArt(i) }),
          seen ? el("h3", { textContent: story.label }) : null,
          el("p", { textContent: seen ? story.narrative : getEventHint(story.id) }),
        ]);
      }));
    }),
    choices([], BACK_TO_ROOM),
  ]));

  /* ── Dining and the pool ────────────────────────────────────────────── */

  function openDining(venueId) {
    const overlay = ctx.diningOverlay;
    if (!overlay) { showStatus("The dining room is still being set. Try again in a moment.", "error"); return; }
    overlay.setSession(session());
    overlay.open(venueId);
  }

  function diningCard(venue, open) {
    const look = TABLE_LOOKS[venue.id] ?? TABLE_LOOKS.aureole;
    return el("li", { className: "dining-card", style: `--shade:${look.shade}` }, [
      el("div", { className: "dining-card__art", innerHTML: dishArt(look.dish) }),
      el("h2", { textContent: venue.name }),
      el("p", { className: "dining-card__kind", textContent: `${venue.type}. ${venue.hours.replace("&", "and")}.` }),
      el("p", { textContent: venue.description.replaceAll(" — ", ", ").replaceAll("'", "\u2019") }),
      el("p", { className: "dim", textContent: `Plates from ${fmtChips(Math.min(...venue.menu.map((item) => item.price)))} to ${fmtChips(Math.max(...venue.menu.map((item) => item.price)))}. Kitchen by ${venue.chef.replace("&", "and")}.` }),
      el("button", { type: "button", className: "btn primary", textContent: `Dine at ${venue.name}`, disabled: !open, onclick: () => openDining(venue.id) }),
    ]);
  }

  function renderHotelDining() {
    const gate = diningApi.canEnterDining(session());
    const summary = diningApi.diningSummary(session());
    return el("div", { className: "resort" }, [
      heading("Resort dining", "Three tables worth the reservation, and a stomach of steel."), chipLine(),
      gate.ok ? null : outcomeNote({ ok: false, message: gate.message }),
      el("ul", { className: "dining-grid" }, diningApi.DINING_VENUES.map((venue) => diningCard(venue, gate.ok))),
      el("p", { className: "dim", textContent: summary.visits ? `You have sat down ${summary.visits} ${summary.visits === 1 ? "time" : "times"}, finished ${summary.lifetimeCourses} courses and found ${summary.eggs} of ${summary.eggTotal} dining stories.` : "You have not eaten here yet. The kitchen has noticed." }),
      choices([{ label: "Let the host pick a table", disabled: !gate.ok, run: () => openDining(null) }], { label: "Back", run: goBack }),
    ]);
  }

  function openPoolComplex(zoneId) {
    if (typeof ctx.openPoolComplexVisual === "function") {
      const wasActive = ctx.poolOverlay?.active;
      const opened = ctx.openPoolComplexVisual(zoneId, { returnView: "hotel-lobby" });
      if (!opened || !wasActive) pushView("pool-complex");
      return;
    }
    const overlay = typeof ctx.ensurePoolOverlay === "function" ? ctx.ensurePoolOverlay() : ctx.poolOverlay;
    pushView("pool-complex");
    if (!overlay || overlay.active) return;
    overlay.setSession(session());
    overlay.returnView = "hotel-lobby";
    overlay.open(zoneId);
  }

  return {
    "hotel-lobby": renderHotelLobby,
    "hotel-front-desk": buildFrontDesk(ctx, { enterRoom, skipToDoor }),
    "hotel-dining": renderHotelDining,
    "hotel-guest-directory": renderHotelGuestDirectory,
    "hotel-hallway": renderHotelHallway,
    "hotel-room": renderHotelRoom,
    "hotel-room-tv": renderHotelRoomTv,
    "hotel-room-minibar": renderHotelRoomMinibar,
    "hotel-room-service": renderHotelRoomService,
    "hotel-room-phone": renderHotelRoomPhone,
    "hotel-room-decisions": renderHotelRoomDecisions,
    "hotel-room-events": renderHotelRoomEvents,
  };
}

function viewToHub(ctx) {
  if (typeof ctx.onExitToFloor === "function") {
    ctx.onExitToFloor();
    return;
  }
  ctx.viewStack.length = 0;
  ctx.viewStack.push({ name: "hub", data: {} });
  ctx.render();
}
