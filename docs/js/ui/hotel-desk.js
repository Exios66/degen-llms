/** The front desk: check in, add nights, move up a room, read the bill and check out with Carmen. */
import { fmtChips } from "../core.js";
import {
  ensureHotel, getRoomType, ROOM_TYPES, ROOM_RANK, roomTierTerms, upgradeRoom, extendStay, EXTRA_NIGHT_FEE,
  findReservationAtDesk, getFolio, reviewFolio, lateCheckout, lateCheckoutTerms, checkoutStay, expressCheckout,
  settleHotelOverdue, reservationStatusMessage, canAccessHotelRoom, recordFrontDeskVisit, grantRoomKeyIfReservationReady,
  getWorldCycleSummary, quoteStay, bookStay, nightsText, rateStay, STAR_REBATE,
} from "../hotel.js";
import { hasBooking } from "../world-cycle.js";
import { getSessionTierIndex } from "../resort-bridge.js";
import { sfx } from "../sound.js";
import { frontDeskBack, frontDeskCounter, roomScene } from "./resort-art.js";
import { choices, paintCast, paneScreen, paper, stars } from "./resort-kit.js";
import { confirmDialog, openModal } from "./dialogs.js";

const LOG_LENGTH = 24;
const GREETING = "Welcome back. How can I comp you today?";

export function buildFrontDesk(ctx, { enterRoom, skipToDoor }) {
  const { pushView, navigateTo, persist, render, el, banner, chipLine } = ctx;
  const session = () => ctx.session;
  const hotel = () => ensureHotel(session());
  const tracker = () => ctx.rewardsPhone?.tracker ?? null;
  /** The booking being put together after checkout. */
  const booking = { room: "standard", nights: 2 };

  function say(text, ok = true) {
    const log = (hotel().carmenDeskLog ??= []);
    log.push({ who: "Carmen", ok, text });
    if (log.length > LOG_LENGTH) log.splice(0, log.length - LOG_LENGTH);
  }

  function desk(action, notice = null) {
    const result = action();
    say(result.message, result.ok);
    sfx(result.ok ? "register" : "error");
    if (result.ok && notice) tracker()?.pushNotification(notice, result.message);
    persist();
    render();
    return result;
  }

  /* ── Carmen ─────────────────────────────────────────────────────────── */

  function deskScene() {
    const clerk = el("canvas", { className: "desk__clerk", width: "520", height: "520", "aria-hidden": "true" });
    paintCast(clerk, "clerk_carmen", { frame: "bust", turn: -0.12 });
    return el("div", { className: "scene desk" }, [
      el("div", { className: "scene__art", innerHTML: frontDeskBack(getWorldCycleSummary(session()).phase.id) }),
      clerk,
      el("div", { className: "scene__art", innerHTML: frontDeskCounter() }),
    ]);
  }

  function speech() {
    const last = hotel().carmenDeskLog.at(-1);
    return el("div", { className: `desk__speech${last.ok ? "" : " is-no"}`, role: "status" }, [
      el("strong", { textContent: "Clerk Carmen" }),
      ...String(last.text).replace(/^Carmen: /, "").split("\n").slice(0, 3).map((text) => el("p", { textContent: text })),
    ]);
  }

  /* ── What you can do ────────────────────────────────────────────────── */

  function locate() {
    desk(() => {
      const result = findReservationAtDesk(session());
      grantRoomKeyIfReservationReady(session());
      return result.ok ? { ok: true, message: `${result.message} Your key is active.` } : result;
    }, "Desk check-in");
  }

  function keyChoices() {
    const h = hotel();
    const access = canAccessHotelRoom(session());
    return [
      { label: "Locate reservation", note: access ? `Done. Room ${h.roomNumber} is yours today.` : `Confirmation ${h.reservationCode}`, disabled: access, run: locate },
      access && h.reachedRoom ? { label: "Enter your room", run: enterRoom } : null,
      access && !h.reachedRoom ? { label: "Take the elevator up", note: "Find the room yourself", run: () => pushView("hotel-hallway") } : null,
      access && !h.reachedRoom ? { label: "Skip hallway", note: "Use your key and go straight to the door", run: skipToDoor } : null,
    ];
  }

  function stayChoices() {
    const h = hotel();
    const terms = lateCheckoutTerms(session());
    const comp = session().rewards?.unlockedComps?.includes("room_night") && !session().rewards.redeemedComps?.includes("room_night");
    return [
      { label: "Add a night", note: `${nightsText(h.nightsRemaining)} left`, price: comp ? "Comp" : fmtChips(EXTRA_NIGHT_FEE), run: () => desk(() => extendStay(session(), 1, tracker())) },
      {
        label: "Late checkout", price: terms.cost ? fmtChips(terms.cost) : "Free", disabled: h.lateCheckoutUsed,
        note: h.lateCheckoutUsed ? "Already used on this stay" : "Your key works through the next dawn, and that bill waits a day",
        run: () => desk(() => lateCheckout(session(), tracker())),
      },
    ];
  }

  function billChoices() {
    const folio = getFolio(session());
    const express = getSessionTierIndex(session()) >= 1;
    return [
      { label: "Settle overdue charges", price: folio.overdue ? fmtChips(folio.overdue) : "", disabled: !folio.overdue, note: folio.overdue ? "Pay this to unlock your room" : "You owe nothing", run: () => desk(() => settleHotelOverdue(session())) },
      { label: "Review folio", note: "Ask Carmen to read it back", run: readFolio },
      { label: "Express checkout", note: express ? "No line, and two more points on your stay bonus" : "For Pearl members and up", disabled: !express, run: () => leave(true) },
      { label: "Standard checkout", note: "Settle the bill and hand back the key", run: () => leave(false) },
    ];
  }

  function readFolio() {
    const folio = getFolio(session());
    desk(() => {
      reviewFolio(session());
      const total = folio.rows.reduce((sum, row) => sum + row.amount, 0);
      return { ok: true, message: total ? `${folio.rows.length} ${folio.rows.length === 1 ? "line" : "lines"}, ${fmtChips(total)} so far. The sensors do not lie.` : "Nothing on it yet. Suspiciously responsible for Vegas." };
    });
    ctx.runtime.live?.["hotel-front-desk"]?.querySelector(".paper")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  /* ── Better rooms ───────────────────────────────────────────────────── */

  function moveUp(type) {
    const result = desk(() => upgradeRoom(session(), type, tracker()), "Room upgrade");
    if (result.ok) sfx("unlock");
  }

  function roomCard(type, { number = null, chosen = false, run }) {
    const spec = ROOM_TYPES[type];
    const terms = roomTierTerms(session(), type, tracker());
    const price = terms.comp ? "Your comp covers it" : terms.cost ? fmtChips(terms.cost) : "Standard rate";
    return el("button", { type: "button", className: `menu-btn room-card${chosen ? " is-chosen" : ""}`, "aria-pressed": number ? null : String(chosen), onclick: run }, [
      el("span", { className: "room-card__art", innerHTML: roomScene({ type, phase: getWorldCycleSummary(session()).phase.id, channel: null }) }),
      number ? el("span", { className: "num", textContent: `${number})` }) : null,
      el("span", { className: "room-card__name", "data-label": spec.label, textContent: number ? `Upgrade to ${spec.label}` : spec.label }),
      el("span", { className: "room-card__text", textContent: `${spec.features.join(". ")}.` }),
      el("span", { className: "room-card__price", textContent: price }),
      terms.ok ? null : el("span", { className: "room-card__why", textContent: terms.reason }),
    ]);
  }

  function upgrades(start) {
    const better = Object.keys(ROOM_TYPES).filter((type) => ROOM_RANK[type] > ROOM_RANK[hotel().roomType]);
    if (!better.length) return null;
    return [el("h2", { textContent: "Move up" }), el("div", { className: "room-cards" }, better.map((type, i) => roomCard(type, { number: start + i <= 9 ? start + i : null, run: () => moveUp(type) })))];
  }

  /* ── The bill ───────────────────────────────────────────────────────── */

  function folio() {
    const h = hotel();
    const bill = getFolio(session());
    const total = bill.rows.reduce((sum, row) => sum + row.amount, 0);
    const { stars: earned, checks } = rateStay(session());
    return paper({
      title: "Your folio",
      lines: [`${session().playerName?.trim() || "Guest"}, room ${h.roomNumber}, ${getRoomType(h).label}`, `Confirmation ${h.reservationCode}, day ${getWorldCycleSummary(session()).displayDay}`],
      rows: bill.rows.length ? bill.rows.map((row) => ({ label: row.label, value: fmtChips(row.amount) })) : [{ label: "No charges yet", value: "" }],
      totals: [
        { label: "Total", value: fmtChips(total) },
        { label: "Paid", value: fmtChips(bill.paid) },
        bill.overdue ? { label: "Overdue", value: fmtChips(bill.overdue), kind: "due" } : null,
        bill.deferred ? { label: "Held back by late checkout", value: fmtChips(bill.deferred), kind: "due" } : null,
        bill.tonight ? { label: "Tonight, posts at dawn", value: fmtChips(bill.tonight), kind: "soon" } : null,
      ].filter(Boolean),
      extra: starList(earned, checks, `Check out now for ${STAR_REBATE[earned]}% of the bill back.`),
      foot: bill.parcels ? `${bill.parcels} shop ${bill.parcels === 1 ? "parcel" : "parcels"} sent up to your room.` : null,
    });
  }

  function starList(earned, checks, text) {
    return el("div", { className: "paper__stars" }, [
      stars(earned), el("p", { textContent: text }),
      el("ul", {}, checks.map((check) => el("li", { className: check.ok ? "is-ok" : "", textContent: check.label }))),
    ]);
  }

  function receipt(stay) {
    return paper({
      title: "Thank you for staying",
      lines: [`Room ${stay.roomNumber}, ${ROOM_TYPES[stay.roomType].label}, ${nightsText(stay.nights)}`, `Confirmation ${stay.code}`],
      rows: stay.rows.length ? stay.rows.map((row) => ({ label: row.label, value: fmtChips(row.amount) })) : [{ label: "No charges", value: "" }],
      totals: [{ label: "Total", value: fmtChips(stay.spent) }, { label: `Stay bonus, ${stay.rate}%`, value: fmtChips(stay.bonus), kind: "bonus" }],
      extra: starList(stay.stars, stay.checks, `${stay.stars} of 5 stars for this stay.`),
    });
  }

  async function leave(express) {
    const due = getFolio(session()).due;
    const yes = await confirmDialog({
      title: "Check out?",
      text: `${due ? `${fmtChips(due)} comes out of your chips. ` : ""}Your key stops working and the nightly bill stops with it. Unused nights are held for your next booking.`,
      confirm: "Check out", cancel: "Stay",
    });
    if (!yes) return;
    const result = desk(() => (express ? expressCheckout(session()) : checkoutStay(session())), "Checkout");
    if (result.receipt) {
      const dialog = openModal({ title: "Your receipt", body: receipt(result.receipt), actions: [el("button", { type: "button", className: "btn primary", textContent: "Done", onclick: () => dialog.close() })] });
      dialog.node.querySelector(".modal__foot .btn").focus();
    }
  }

  /* ── Booking after checkout ─────────────────────────────────────────── */

  function bookingDesk() {
    const quote = quoteStay(session(), booking.room, booking.nights, tracker());
    const parts = [
      quote.held ? `${nightsText(quote.held)} held from last time` : null,
      quote.roomNight ? "one night on your comp" : null,
      quote.fee ? `${fmtChips(quote.fee)} for the better room` : null,
      quote.extra ? `${fmtChips(quote.extra)} for extra nights` : null,
    ].filter(Boolean).join(", ");
    const nights = el("input", {
      id: "booking-nights", type: "range", min: "1", max: "7", step: "1", value: String(booking.nights), style: `--fill:${((booking.nights - 1) / 6) * 100}%`,
      onchange: (e) => { booking.nights = Number(e.target.value); render(); },
      oninput: (e) => { e.target.style.setProperty("--fill", `${((e.target.value - 1) / 6) * 100}%`); },
    });
    return el("section", { className: "booking" }, [
      el("h2", { textContent: "Book a new stay" }),
      el("div", { className: "room-cards" }, Object.keys(ROOM_TYPES).map((type) => roomCard(type, { chosen: booking.room === type, run: () => { booking.room = type; render(); } }))),
      el("div", { className: "form-row" }, [el("label", { for: "booking-nights", textContent: `How long? ${nightsText(booking.nights)}` }), nights]),
      el("div", { className: "action-bar" }, [
        el("button", { type: "button", className: "btn primary big", disabled: !quote.ok, textContent: `Book for ${quote.total ? fmtChips(quote.total) : "nothing"}`, onclick: () => desk(() => bookStay(session(), booking.room, booking.nights, tracker()), "New booking") }),
        el("p", { className: "booking__terms", textContent: quote.ok ? `${parts ? `${parts}. ` : ""}Then ${fmtChips(quote.nightly)} a night, billed at dawn.` : quote.reason }),
      ]),
    ]);
  }

  /* ── Screen ─────────────────────────────────────────────────────────── */

  function services() {
    const booked = hasBooking(hotel());
    const mine = booked ? [...keyChoices(), ...stayChoices(), ...billChoices()].filter(Boolean) : billChoices().slice(0, 1);
    const usable = mine.filter((item) => !item.disabled);
    const rest = mine.filter((item) => item.disabled);
    return [
      booked ? el("p", { className: "desk__today", textContent: canAccessHotelRoom(session()) ? `You are checked in to room ${hotel().roomNumber}.` : reservationStatusMessage(session()) }) : bookingDesk(),
      choices([
        ...usable,
        { label: "Resort dining", note: "Three tables worth the reservation", run: () => pushView("hotel-dining") },
        { label: "Guest Directory", note: "Sign the lobby book", run: () => pushView("hotel-guest-directory") },
        ...rest,
      ], { label: "Back to hotel lobby", run: () => navigateTo("hotel-lobby") }),
    ];
  }

  function side() {
    if (hasBooking(hotel())) return folio();
    return hotel().lastStay ? receipt(hotel().lastStay) : null;
  }

  return function renderFrontDesk() {
    grantRoomKeyIfReservationReady(session());
    if (!hotel().carmenDeskLog?.length) {
      recordFrontDeskVisit(session());
      say(GREETING);
      persist();
    }
    return paneScreen(ctx.runtime, "hotel-front-desk", (pane) => el("div", { className: "resort" }, [
      el("header", { className: "place-head" }, [banner("Front Desk")]),
      chipLine(),
      el("div", { className: "desk-stage" }, [deskScene(), pane(speech, { className: "desk__says" })]),
      el("div", { className: "desk-columns" }, [
        el("div", {}, [pane(services), pane(() => (hasBooking(hotel()) ? upgrades(10) : null))]),
        pane(side, { className: "desk__bill" }),
      ]),
    ]));
  };
}
