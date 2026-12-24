#!/usr/bin/env node
/** The hotel stay, the shops, the spa and the Strip: rules a guest's money depends on. */
import assert from "node:assert/strict";
import { PlayerSession } from "../docs/js/core.js";
import {
  STAR_REBATE, SLEEP_THROUGH_LEVEL, WAKE_BONUS, WAKE_FEE, bookStay, buildFolioLines, checkoutStay, ensureHotel, extendStay,
  bookingRange, findReservationAtDesk, getFolio, hallwayChoice, lateCheckout, quoteStay, stayRebate, useRoomKeyToDoor,
} from "../docs/js/hotel.js";
import {
  DAILY_RATES, MS_PER_GAME_DAY, canAccessHotelRoom, ensureWorldCycle, locateReservationViaPhone, reservationStatusMessage, settleHotelOverdue, syncWorldCycle,
} from "../docs/js/world-cycle.js";
import { ensureRoomAmenities, makePhoneCall, makeRoomDecision, orderRoomService, purchaseMinibarItem } from "../docs/js/room-amenities.js";
import {
  ALL_SHOP_STORES, ITEM_DETAILS, PERK_CAP, SHOP_ITEMS_BY_ID, WEAR_SLOTS, hasMood, isInUse, itemDetails, perkTotal,
  purchaseShopItem, resaleValue, sellShopItem, shopPrice, storeSet, toggleItem, useShopItem,
} from "../docs/js/casino-amenities.js";
import { SPA_CARD_SIZE, SPA_TREATMENTS, bookTreatment, pourTea, spaQuote } from "../docs/js/spa.js";
import { claimCompletionRewards, getResortCompletion } from "../docs/js/resort-completion.js";
import { STRIP_DESTINATIONS, seeSignatureShow, travelByLimo, unlockLimoService } from "../docs/js/strip-destinations.js";
import { createBarRound, getBarVenueById, orderBarVenueDrink } from "../docs/js/bar.js";
import { ensureIntoxication } from "../docs/js/intoxication-effects.js";

let passed = 0;
const test = (name, run) => { run(); passed += 1; console.log(`PASS ${name}`); };

function guest(chips = 10_000) {
  const session = new PlayerSession({ playerName: "Test Guest", chips });
  ensureHotel(session);
  ensureWorldCycle(session);
  return session;
}

/** Move the resort clock so that `days` new days have begun. */
function sleep(session, days = 1) {
  const wc = ensureWorldCycle(session);
  wc.clockAnchorMs = Date.now() - (wc.processedDay + days) * MS_PER_GAME_DAY - 1000;
  return syncWorldCycle(session);
}

test("a week away costs one night, not seven", () => {
  const session = guest();
  session.hotel.nightsRemaining = 5;
  sleep(session, 7);
  assert.equal(session.wallet.balance, 10_000 - 159);
  assert.equal(session.hotel.nightsRemaining, 4);
  assert.deepEqual([session.worldCycle.away.daysAway, session.worldCycle.away.daysFree, session.worldCycle.away.billed], [7, 6, 159]);
});

test("a guest who has checked out is not billed", () => {
  const session = guest();
  assert.equal(checkoutStay(session).ok, true);
  const after = session.wallet.balance;
  sleep(session, 3);
  assert.equal(session.wallet.balance, after);
  assert.equal(session.worldCycle.away.noRoom, true);
  assert.equal(canAccessHotelRoom(session), false);
});

test("the booking runs out and the stay ends by itself", () => {
  const session = guest();
  session.hotel.nightsRemaining = 1;
  sleep(session);
  const balance = session.wallet.balance;
  sleep(session);
  assert.equal(session.hotel.roomAmenities.checkedOut, true);
  assert.equal(session.worldCycle.away.ended, true);
  assert.equal(session.hotel.lastStay.nights, 1);
  assert.ok(session.wallet.balance >= balance, "no bill for a night that was not booked");
});

test("late checkout keeps the key through dawn and holds the bill a day", () => {
  const session = guest();
  const start = session.wallet.balance;
  assert.equal(lateCheckout(session).ok, true);
  assert.equal(session.wallet.balance, start - 75);
  assert.equal(lateCheckout(session).ok, false, "once a stay");
  sleep(session);
  assert.equal(session.wallet.balance, start - 75);
  assert.equal(session.worldCycle.deferredCharge, 159);
  assert.equal(canAccessHotelRoom(session), true);
  sleep(session);
  assert.equal(session.wallet.balance, start - 75 - 318);
  assert.equal(session.worldCycle.deferredCharge, 0);
});

test("a held-back night is settled at checkout", () => {
  const session = guest();
  lateCheckout(session);
  sleep(session);
  const before = session.wallet.balance;
  const { receipt } = checkoutStay(session);
  assert.equal(session.wallet.balance, before - 159 + receipt.bonus);
  assert.equal(session.worldCycle.deferredCharge, 0);
});

test("wake-up calls pay the sober and charge the sleepers", () => {
  for (const [level, delta] of [[0, WAKE_BONUS], [SLEEP_THROUGH_LEVEL, -WAKE_FEE]]) {
    const session = guest();
    makeRoomDecision(session, "wake_up_call");
    ensureIntoxication(session).level = level;
    sleep(session);
    assert.equal(session.wallet.balance, 10_000 - 159 + delta);
    assert.equal(session.hotel.roomAmenities.wakeUpScheduled, false);
    assert.equal(session.worldCycle.away.wake.answered, level === 0);
  }
});

test("a rested guest never sleeps through, and has no resort fee", () => {
  const session = guest();
  bookTreatment(session, "lagoon_massage");
  makeRoomDecision(session, "wake_up_call");
  ensureIntoxication(session).level = 60;
  const before = session.wallet.balance;
  sleep(session);
  assert.equal(session.worldCycle.away.wake.answered, true);
  assert.equal(session.wallet.balance, before - 159 + DAILY_RATES.standard.resort + WAKE_BONUS);
  assert.equal(hasMood(session, "rested"), false, "gone at dawn");
});

test("the folio adds up and the stars pay their share of it", () => {
  const session = guest();
  session.hotel.nightsRemaining = 3;
  purchaseMinibarItem(session, "mini_vodka");
  orderRoomService(session, "burger");
  makeRoomDecision(session, "tip_maid");
  makeRoomDecision(session, "wake_up_call");
  sleep(session);
  const folio = getFolio(session);
  const total = folio.rows.reduce((sum, row) => sum + row.amount, 0);
  assert.equal(folio.paid, total);
  assert.equal(folio.due, 0);
  assert.ok(buildFolioLines(session).includes(`Running folio total: $${total}`));
  const { receipt } = checkoutStay(session);
  assert.equal(receipt.stars, 5);
  assert.equal(receipt.bonus, Math.floor((total * STAR_REBATE[5]) / 100));
});

test("checkout holds unused nights and a new booking uses them first", () => {
  const session = guest();
  session.hotel.nightsRemaining = 3;
  checkoutStay(session);
  assert.equal(session.hotel.nightsRemaining, 2);
  const before = session.wallet.balance;
  const quote = quoteStay(session, "standard", 3);
  assert.deepEqual([quote.held, quote.extra, quote.total], [2, 150, 150]);
  const old = session.hotel.reservationCode;
  assert.equal(bookStay(session, "standard", 3).ok, true);
  assert.equal(session.wallet.balance, before - 150);
  assert.equal(session.hotel.nightsRemaining, 3);
  assert.notEqual(session.hotel.reservationCode, old);
  assert.equal(bookStay(session, "standard", 1).ok, false, "one room at a time");
  assert.equal(getFolio(session).rows.length, 1, "a fresh folio");
});

test("booking a better room costs its upgrade fee", () => {
  const session = guest();
  checkoutStay(session);
  assert.equal(bookStay(session, "suite", 1).ok, false, "needs a comp or a winning visit");
  session.wallet.credit(5000, "blackjack", "win");
  const before = session.wallet.balance;
  assert.equal(bookStay(session, "suite", 1).ok, true);
  assert.equal(session.wallet.balance, before - 500);
  assert.equal(session.hotel.roomType, "suite");
});

test("bookings and extensions refuse bad numbers and empty wallets", () => {
  const session = guest(100);
  for (const nights of [0, -1, 1.5, Infinity, true]) assert.equal(extendStay(session, nights).ok, false);
  assert.equal(extendStay(session, 1).ok, false);
  checkoutStay(session);
  for (const nights of [0, 8, 2.5, NaN]) assert.equal(bookStay(session, "standard", nights).ok, false);
});

test("the hallway remembers what it said", () => {
  const session = guest();
  for (let i = 0; i < 3 && !canAccessHotelRoom(session); i += 1) { findReservationAtDesk(session); session.hotel.foundReservation = true; }
  assert.equal(hallwayChoice(session, 0).success, false);
  assert.match(session.hotel.hallwayNote.text, /ballroom/);
  assert.equal(hallwayChoice(session, 1).success, true);
  assert.equal(useRoomKeyToDoor(session).ok, true);
});

test("all 81 items have a drawing, a place and an effect", () => {
  const items = ALL_SHOP_STORES.flatMap((store) => store.items);
  assert.equal(items.length, 81);
  assert.equal(Object.keys(ITEM_DETAILS).length, 81);
  const places = new Set([...WEAR_SLOTS.map(([id]) => id), "room", "use"]);
  for (const { id } of items) {
    const item = itemDetails(id);
    assert.ok(places.has(item.slot), id);
    assert.ok(item.perkText.length > 5 && !/undefined/.test(item.perkText), id);
    assert.match(item.color, /^#[0-9a-f]{6}$/i);
  }
});

test("wearing a jacket dresses the avatar, and taking it off gives the old clothes back", () => {
  const session = guest();
  session.ensureRpgState().appearance = { outfit: "teal" };
  purchaseShopItem(session, "tf_suit");
  toggleItem(session, "tf_suit");
  assert.equal(session.rpg.appearance.outfit, "tuxedo");
  assert.equal(perkTotal(session, "rebate"), 3);
  toggleItem(session, "tf_suit");
  assert.equal(session.rpg.appearance.outfit, "teal");
  assert.equal(perkTotal(session, "rebate"), 0);
});

test("perks stack to a cap and change the price paid", () => {
  const session = guest(100_000);
  for (const store of ALL_SHOP_STORES) for (const item of store.items) {
    session.wallet.credit(item.price, "test", "gift", "comp");
    purchaseShopItem(session, item.id);
    if (!isInUse(session, item.id)) toggleItem(session, item.id);
  }
  for (const kind of ["shops", "spa", "service", "minibar", "limo", "rebate"]) assert.ok(perkTotal(session, kind) <= PERK_CAP, kind);
  assert.ok(shopPrice(session, "tf_suit") < SHOP_ITEMS_BY_ID.tf_suit.price);
});

test("no way to profit from buying, collecting sets and selling back", () => {
  const session = guest(1_000_000);
  for (const store of ALL_SHOP_STORES) {
    const before = session.wallet.balance;
    for (let round = 0; round < 2; round += 1) {
      for (const item of store.items) purchaseShopItem(session, item.id);
      for (const item of store.items) sellShopItem(session, item.id);
    }
    assert.ok(session.wallet.balance < before, store.name);
    assert.equal(storeSet(session, store.id).paid, true);
  }
});

test("sold and used items leave the bag", () => {
  const session = guest();
  purchaseShopItem(session, "gucci_belt");
  toggleItem(session, "gucci_belt");
  const before = session.wallet.balance;
  assert.equal(sellShopItem(session, "gucci_belt").ok, true);
  assert.equal(session.wallet.balance, before + resaleValue("gucci_belt"));
  assert.equal(perkTotal(session, "service"), 0);
  assert.equal(sellShopItem(session, "gucci_belt").ok, false);
  purchaseShopItem(session, "lush_bath_bomb");
  ensureIntoxication(session).level = 30;
  assert.equal(useShopItem(session, "lush_bath_bomb").ok, true);
  assert.equal(session.intoxication.level, 20);
  assert.equal(useShopItem(session, "lush_bath_bomb").ok, false);
  assert.equal(sellShopItem(session, "lush_bath_bomb").ok, false);
  assert.equal(purchaseShopItem(session, "lush_bath_bomb").ok, true, "a used-up item can be bought again");
  assert.equal(session.amenities.purchasedItems.filter((id) => id === "lush_bath_bomb").length, 1);
});

test("spa: stated prices, stated effects, fifth visit free, vouchers and one tea a day", () => {
  const session = guest();
  ensureIntoxication(session).level = 50;
  const before = session.wallet.balance;
  assert.equal(bookTreatment(session, "cold_plunge").ok, true);
  assert.equal(session.wallet.balance, before - 45);
  assert.equal(session.intoxication.level, 35);
  for (let i = 1; i < SPA_CARD_SIZE - 1; i += 1) bookTreatment(session, "cold_plunge");
  assert.deepEqual(spaQuote(session, "gold_facial"), { price: 0, free: "card" });
  const paid = session.wallet.balance;
  bookTreatment(session, "gold_facial");
  assert.equal(session.wallet.balance, paid);
  assert.equal(spaQuote(session, "gold_facial").price, 320);
  session.rewards = { ...session.rewards, lifetimeWagered: 200_000 };
  assert.equal(spaQuote(session, "gold_facial").price, 272, "Platinum pays less");
  makePhoneCall(session, "spa_concierge");
  makePhoneCall(session, "spa_concierge");
  assert.equal(session.amenities.spa.vouchers, 1, "one voucher a stay");
  assert.equal(pourTea(session).ok, true);
  assert.equal(pourTea(session).ok, false);
  assert.ok(SPA_TREATMENTS.every((t) => t.sober || t.mood));
});

test("exploring pays each reward once", () => {
  const session = guest();
  assert.equal(claimCompletionRewards(session), 0);
  session.hotel.roomAmenities = null;
  const ra = ensureRoomAmenities(session.hotel);
  const { items, possible } = getResortCompletion(session);
  assert.equal(items.reduce((sum, item) => sum + item.total, 0), possible);
  ra.channelsWatched = Array.from({ length: items.find((i) => i.id === "tv_channels").total }, (_, i) => `c${i}`);
  ra.unlockedEvents = Array.from({ length: items.find((i) => i.id === "room_events").total }, (_, i) => `e${i}`);
  const { percent, rewards } = getResortCompletion(session);
  const due = rewards.filter((r) => percent >= r.at).reduce((sum, r) => sum + r.chips, 0);
  assert.ok(due > 0);
  assert.equal(claimCompletionRewards(session), due);
  assert.equal(claimCompletionRewards(session), 0);
});

test("each Strip property has one free show a day, and it never beats the fare", () => {
  for (const dest of Object.values(STRIP_DESTINATIONS).filter((d) => d.signature)) {
    const session = guest();
    unlockLimoService(session);
    assert.equal(travelByLimo(session, dest.id).ok, true);
    const { picks, prize = 0 } = dest.signature;
    assert.ok(prize / (picks?.length ?? 1) < dest.fare, dest.id);
    if (picks) assert.equal(seeSignatureShow(session, "Purple").ok, false);
    const before = session.wallet.balance;
    const show = seeSignatureShow(session, picks?.[0]);
    assert.equal(show.ok, true);
    assert.equal(session.wallet.balance, before + show.won);
    assert.equal(seeSignatureShow(session, picks?.[0]).ok, false);
  }
});

test("a locked room says what is owed, and paying it opens the door", () => {
  const session = guest(200);
  findReservationAtDesk(session);
  session.hotel.nightsRemaining = 3;
  session.wallet.balance = 50;
  sleep(session);
  assert.equal(session.hotel.roomEvicted, true);
  const owed = session.worldCycle.overdueBalance;
  assert.ok(owed > 0 && reservationStatusMessage(session).includes(`locked until the $${owed}`), reservationStatusMessage(session));
  assert.equal(locateReservationViaPhone(session).ok, false);
  session.wallet.balance = 5000;
  const paid = settleHotelOverdue(session);
  assert.equal(paid.ok, true);
  assert.equal(canAccessHotelRoom(session), paid.message.includes("key works again"), paid.message);
  assert.ok(!/locked/.test(reservationStatusMessage(session)));
});

test("a booking runs for exactly the nights you choose, and never fewer than you hold", () => {
  const session = guest();
  checkoutStay(session);
  session.hotel.nightsRemaining = 2;
  assert.deepEqual(bookingRange(session), { min: 2, max: 7 });
  const refused = bookStay(session, "standard", 1);
  assert.ok(!refused.ok && refused.message.includes("2 nights"), refused.message);
  assert.equal(bookStay(session, "standard", 3).ok, true);
  assert.equal(session.hotel.nightsRemaining, 3);
});

test("the folio and the receipt work out the stay bonus the same way", () => {
  const session = guest(200_000);
  assert.equal(stayRebate(session, 1), STAR_REBATE[1]);
  const watch = "rolex_datejust";
  purchaseShopItem(session, watch);
  if (!isInUse(session, watch)) toggleItem(session, watch);
  assert.equal(stayRebate(session, 1), STAR_REBATE[1] + perkTotal(session, "rebate"));
  assert.ok(stayRebate(session, 1) > STAR_REBATE[1]);
  assert.equal(stayRebate(session, 1, { express: true }), stayRebate(session, 1) + 2);
});

test("nobody comes over twice in one sitting at the bar", () => {
  for (let i = 0; i < 40; i += 1) {
    const session = guest();
    const round = createBarRound("eyecandy");
    const met = [];
    for (let n = 0; n < 6; n += 1) {
      const served = orderBarVenueDrink(session, "eyecandy", getBarVenueById("eyecandy").drinks[0].id, round);
      if (served.encounter) { met.push(served.encounter.id); round.pendingEncounter = null; }
      session.intoxication.level = 0;
    }
    assert.equal(new Set(met).size, met.length, met.join());
  }
});

test("everything survives a save and a load", async () => {
  const session = guest();
  purchaseShopItem(session, "tf_suit");
  toggleItem(session, "tf_suit");
  bookTreatment(session, "salt_glow");
  lateCheckout(session);
  const back = PlayerSession.fromJSON(JSON.parse(JSON.stringify(session.toJSON())));
  assert.deepEqual(back.amenities, session.amenities);
  assert.deepEqual(back.hotel.stay, session.hotel.stay);
  assert.equal(back.hotel.lateCheckoutPending, true);
});

console.log(`${passed} resort stay checks passed.`);
