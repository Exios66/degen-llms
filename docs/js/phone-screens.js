/** The phone's own screens: home, comps, offers, perks, sounds, your room, the inbox and your card. Each returns `{ title, content }`. */
import { fmtChips } from "./core.js";
import { ensureDining } from "./dining.js";
import { ensureHotel, extendStay, findReservation, getRoomType, upgradeRoom } from "./hotel.js";
import { appIcon, emblem, roomKey } from "./phone-art.js";
import { phoneAudio, RINGTONE_CATALOG } from "./phone-audio.js";
import { formatMessageTime, getPhoneSettings, listUnlockedContacts, updatePhoneSettings, getThread } from "./phone-contacts.js";
import { listOffers, useOffer } from "./phone-offers.js";
import { getTierExperience } from "./rewards-perks.js";
import { COMP_CATALOG, TIERS, tierForWagered } from "./rewards.js";
import { sfx } from "./sound.js";
import { el } from "./ui/shell.js";
import { getReservationRequirement, grantRoomKeyIfReservationReady, hasBooking, reservationStatusMessage } from "./world-cycle.js";

const line = (text, className = "") => el("p", { className, textContent: text });
const action = (label, run, className = "") => el("button", { type: "button", className: `phone-action ${className}`.trim(), textContent: label, onclick: () => { phoneAudio.unlock(); run(); } });
const standing = (phone) => {
  const rewards = phone.tracker.ensureRewards();
  return { rewards, tier: tierForWagered(rewards.lifetimeWagered) };
};

/** Where you stand, and how far the next status is. */
function progressCard(phone) {
  const { rewards, tier } = standing(phone);
  const { next, pct, remaining } = phone.tracker.progressToNextTier();
  return el("section", { className: "phone-progress" }, [
    el("span", { className: "phone-progress__emblem", innerHTML: emblem(tier.id) }),
    el("div", {}, [
      el("strong", { textContent: tier.label }),
      line(next ? `${fmtChips(remaining)} more to play for ${next.label}` : "There is nothing above this. We checked."),
    ]),
    el("div", { className: "rewards-progress", role: "img", "aria-label": next ? `${pct}% of the way to ${next.label}` : "The highest status" }, [
      el("div", { className: "rewards-progress-fill", style: `width:${pct}%` }),
    ]),
    el("p", { className: "phone-progress__ends" }, [el("span", { textContent: `${fmtChips(rewards.lifetimeWagered)} played` }), next ? el("span", { textContent: fmtChips(next.minWagered) }) : null]),
  ]);
}

function home(phone) {
  const { session } = phone;
  const { rewards } = standing(phone);
  const hotel = ensureHotel(session);
  const comps = rewards.unlockedComps.filter((id) => !rewards.redeemedComps.includes(id)).length;
  const offers = listOffers(session).filter((offer) => offer.open && !offer.used).length;
  const courses = ensureDining(session).buffetCompCredits;
  const latest = listUnlockedContacts(session)
    .map((contact) => ({ contact, message: getThread(session, contact.id)?.messages.at(-1) }))
    .filter(({ message }) => message && message.dir === "in" && !message.read)
    .sort((a, b) => b.message.timestamp.localeCompare(a.message.timestamp))[0];
  const app = (id, label, waiting) => el("button", { type: "button", "aria-label": waiting ? `${label}, ${waiting} ready` : label, ...(waiting ? { "data-ready": waiting } : {}), onclick: () => phone._go(id) }, [el("i", { innerHTML: appIcon(id) }), label]);
  return { title: `Hello, ${session.playerName}`, content: [
    progressCard(phone),
    el("div", { className: "rewards-home-actions" }, [app("comps", "Comps", comps), app("offers", "Offers", offers), app("perks", "Perks", 0)]),
    latest ? el("button", { type: "button", className: "phone-row", onclick: () => phone.openConnect(latest.contact.id) }, [
      phone.face(latest.contact), el("span", {}, [el("strong", { textContent: latest.contact.resolveName(session) }), el("small", { textContent: spoken(latest.message.body) })]),
      el("b", { className: "rewards-contact-unread", textContent: String(getThread(session, latest.contact.id).messages.filter((m) => m.dir === "in" && !m.read).length) }),
    ]) : null,
    courses ? line(`${courses} ${courses === 1 ? "course" : "courses"} on the house, ready for your next dinner.`, "phone-note") : null,
    el("button", { type: "button", className: "phone-row", onclick: () => phone._go("reservation") }, [
      el("span", { className: "phone-row__key", innerHTML: roomKey(hotel.roomNumber, hotel.roomKeyActive) }),
      el("span", {}, [el("strong", { textContent: getRoomType(hotel).label }), el("small", { textContent: hasBooking(hotel) ? `Room ${hotel.roomNumber}, floor ${hotel.floor}` : "You have checked out" })]),
    ]),
    el("div", { className: "rewards-phone-sounds" }, [action("Sounds and ringtone", () => phone._go("sounds"), "is-quiet")]),
  ] };
}

/** Calls are kept in the thread with a marker in front. */
export const spoken = (body) => body.replace(/^\[(Call|Wrong #)\] /, "");

function sounds(phone) {
  const settings = getPhoneSettings(phone.session);
  const change = (patch) => { updatePhoneSettings(phone.session, patch); phone._changed(); };
  const toggle = (label, on, run) => el("button", { type: "button", className: "rewards-sound-toggle", role: "switch", "aria-checked": String(on), onclick: () => { phoneAudio.unlock(); run(); } }, [label, el("i")]);
  return { title: "Sounds", content: [
    el("div", { className: "rewards-phone-sounds" }, [
      toggle("Phone sounds", !settings.muted, () => change({ muted: !settings.muted })),
      toggle("Message sounds", settings.smsSound, () => change({ smsSound: !settings.smsSound })),
      el("h3", { textContent: "Ringtone" }),
      el("div", { className: "rewards-ringtone-list", role: "radiogroup", "aria-label": "Ringtone" }, RINGTONE_CATALOG.map((tone) => el("button", {
        type: "button", role: "radio", "aria-checked": String(tone.id === settings.ringtoneId), className: `rewards-ringtone-option${tone.id === settings.ringtoneId ? " active" : ""}`, textContent: tone.label,
        onclick: () => { phoneAudio.unlock(); change({ ringtoneId: tone.id }); phoneAudio.playRingtone(tone.id); },
      }))),
      line("Volume follows the casino's own sound settings.", "phone-note"),
    ]),
  ] };
}

/** How each comp reads on the phone, and what the button does. */
const COMP_COPY = {
  welcome_drink: { title: "A welcome cocktail", text: "Betty pours it and has opinions about it.", button: "Have it sent over" },
  slot_freeplay: { title: "$10 of slot play", text: "Added to your chips. Any machine you like.", button: "Add $10" },
  buffet_comp: { title: "A course on the house", text: "Your next course at any of our three restaurants.", button: "Add it to my next dinner" },
  room_night: { title: "A night in your room", text: "One more night, and we pay.", button: "Stay another night" },
  suite_upgrade: { title: "A suite", text: "Your things are moved for you. Even the towel you took.", button: "Move me to a suite" },
  penthouse_fantasy: { title: "The penthouse", text: "The top floor. Your ears will pop.", button: "Move me to the penthouse" },
};

function useComp(phone, compId) {
  const { session, tracker } = phone;
  if (compId === "suite_upgrade" || compId === "penthouse_fantasy") {
    const result = upgradeRoom(session, compId === "suite_upgrade" ? "suite" : "penthouse", tracker);
    tracker.pushNotification(result.ok ? "Your new room is ready" : "Not just yet", result.message);
  } else if (compId === "room_night") {
    const result = extendStay(session, 1, tracker);
    tracker.pushNotification(result.ok ? "One more night" : "Not just yet", result.message);
  } else tracker.redeemComp(compId);
  phone._changed();
}

function comps(phone) {
  const { rewards, tier } = standing(phone);
  const locked = TIERS.filter((entry) => entry.comp && !rewards.unlockedComps.includes(entry.comp) && entry.minWagered > tier.minWagered);
  return { title: "Your comps", content: [
    ...rewards.unlockedComps.filter((id) => COMP_CATALOG[id]).map((id) => {
      const used = rewards.redeemedComps.includes(id);
      const copy = COMP_COPY[id];
      return el("article", { className: `rewards-comp-row${used ? " is-used" : ""}` }, [el("h3", { textContent: copy.title }), line(copy.text), used ? line("Used", "phone-note") : action(copy.button, () => useComp(phone, id))]);
    }),
    ...locked.map((entry) => el("article", { className: "rewards-comp-row is-locked" }, [el("h3", { textContent: COMP_COPY[entry.comp].title }), line(`Comes with ${entry.label}, at ${fmtChips(entry.minWagered)} played.`)])),
  ] };
}

/** The full evening goes first once it is yours, so the smaller offers do not use it up by accident. */
const offersInOrder = (session) => listOffers(session).sort((a, b) => Number(b.open && b.id === "evening") - Number(a.open && a.id === "evening"));

function offers(phone) {
  return { title: "Today's offers", content: offersInOrder(phone.session).map((offer) => el("article", { className: `rewards-comp-row${offer.open ? (offer.used ? " is-used" : "") : " is-locked"}` }, [
    el("h3", { textContent: offer.title }), line(offer.detail),
    !offer.open ? line(`Opens with ${offer.needs} status.`, "phone-note") : offer.used ? line(offer.id === "cabana" ? "It is yours all day." : "You have had today's. It comes back tomorrow.", "phone-note") : action(offer.action, () => {
      const result = useOffer(phone.session, offer.id);
      if (result.ok) phone.tracker.pushNotification(offer.title, result.message);
      else { sfx("error"); phone._showToast({ title: "Not just yet", body: result.message }); }
      phone._changed();
    }),
  ])) };
}

function perks(phone) {
  const { tier } = standing(phone);
  const mine = getTierExperience(tier.id);
  const next = TIERS[TIERS.indexOf(tier) + 1];
  const pit = (exp) => (exp.pitTopupChance ? `When you leave a table down, a ${Math.round(exp.pitTopupChance * 100)}% chance that the pit boss gives back ${fmtChips(exp.pitTopupMin)} to ${fmtChips(exp.pitTopupMax)} of it` : null);
  const list = (exp) => el("ul", { className: "phone-list" }, [...exp.perks, pit(exp)].filter(Boolean).map((perk) => el("li", { textContent: perk })));
  return { title: `${mine.label} perks`, content: [
    line(mine.tagline, "phone-lead"), list(mine), line(`Dues: ${mine.monthlyAmortizedCost}`, "phone-note"),
    next ? el("section", { className: "phone-next" }, [el("h3", { textContent: `Next, ${next.label}` }), list(getTierExperience(next.id))]) : null,
  ] };
}

function reservation(phone) {
  const { session, tracker } = phone;
  const hotel = ensureHotel(session);
  if (!hasBooking(hotel)) {
    const held = hotel.nightsRemaining;
    return { title: "Your room", content: [
      el("div", { className: "phone-key", innerHTML: roomKey(hotel.roomNumber, false) }),
      line(reservationStatusMessage(session)),
      held ? line(held === 1 ? "One unused night is held for your next stay." : `${held} unused nights are held for your next stay.`, "phone-note") : null,
    ] };
  }
  const need = getReservationRequirement(session);
  const ready = hotel.roomKeyActive || (hotel.foundReservation && (!need.needsDesk || hotel.reservationConfirmedDesk));
  if (ready && !hotel.roomKeyActive) {
    grantRoomKeyIfReservationReady(session);
    if (hotel.roomKeyActive) phone.onPersist();
  }
  const { rewards } = standing(phone);
  const freeNight = rewards.unlockedComps.includes("room_night") && !rewards.redeemedComps.includes("room_night");
  const next = hotel.roomEvicted ? null : hotel.reachedRoom ? "You are checked in. Go in from the hotel lobby."
    : ready ? "Your key works. Take the elevator from the hotel lobby."
      : need.needsPhone && !hotel.foundReservation ? "We need to find your booking first."
        : need.needsDesk && !hotel.reservationConfirmedDesk ? "See Carmen at the front desk to confirm your booking." : null;
  return { title: "Your room", content: [
    el("div", { className: `phone-key${ready ? " is-live" : ""}`, innerHTML: roomKey(hotel.roomNumber, ready) }),
    el("dl", { className: "phone-facts" }, [["Room", getRoomType(hotel).label], ["Tower", `${hotel.wing.slice(0, 1).toUpperCase()}${hotel.wing.slice(1)}, floor ${hotel.floor}`], ["Nights left", String(hotel.nightsRemaining)], ["Booking", hotel.reservationCode]].map(([name, value]) => el("div", {}, [el("dt", { textContent: name }), el("dd", { textContent: value })]))),
    line(next ?? reservationStatusMessage(session)),
    !ready && need.needsPhone && !hotel.foundReservation && !hotel.roomEvicted ? action("Find my booking", () => {
      const result = findReservation(session);
      if (result.ok) grantRoomKeyIfReservationReady(session);
      tracker.pushNotification(result.ok ? "We found your booking" : "Not just yet", result.message);
      phone._changed();
    }) : null,
    freeNight ? action("Use my free night", () => useComp(phone, "room_night")) : null,
  ] };
}

function inbox(phone) {
  const { rewards } = standing(phone);
  const notes = rewards.notifications.slice(0, 20);
  if (!notes.length) return { title: "Inbox", content: [line("Nothing here yet.", "phone-note")] };
  return { title: "Inbox", content: [
    notes.some((note) => !note.read) ? action("Mark all as read", () => { phone.tracker.markAllRead(); phone._changed(); }, "is-quiet") : null,
    ...notes.map((note) => el("button", { type: "button", className: `rewards-note${note.read ? " read" : ""}`, onclick: () => { if (note.read) return; phone.tracker.markRead(note.id); phone._changed(); } }, [
      el("span", { className: "rewards-note__top" }, [el("strong", { textContent: note.title }), note.timestamp ? el("time", { textContent: formatMessageTime(note.timestamp) }) : null]), el("span", { textContent: note.body }),
    ])),
  ] };
}

function card(phone) {
  const { rewards, tier } = standing(phone);
  return { title: "Your card", content: [
    el("div", { className: `rewards-member-card rewards-member-card--${tier.id}` }, [
      el("span", { className: "rewards-member-emblem", innerHTML: emblem(tier.id, 80) }),
      el("strong", { className: "rewards-tier", textContent: tier.label }),
      el("span", { className: "rewards-member-name", textContent: phone.session.playerName }),
      el("span", { className: "rewards-member-id", textContent: rewards.memberId }),
    ]),
    progressCard(phone),
    el("ol", { className: "phone-ladder" }, TIERS.map((entry) => el("li", { className: entry.id === tier.id ? "is-here" : entry.minWagered <= rewards.lifetimeWagered ? "is-done" : "" }, [
      el("i", { innerHTML: emblem(entry.id, 40) }), el("strong", { textContent: entry.label }), el("span", { textContent: entry.minWagered ? `${fmtChips(entry.minWagered)} played` : "Where everybody starts" }),
    ]))),
    action(`See what ${tier.label} gets you`, () => phone._go("perks"), "is-quiet"),
  ] };
}

export const PHONE_SCREENS = { home, comps, offers, perks, sounds, reservation, inbox, card };
