"""The hotel stay, the shops and the spa: rules a guest's money depends on."""

from __future__ import annotations

import json
import shutil
import subprocess
from dataclasses import asdict
from pathlib import Path

import pytest

from mandalay_bay import casino_amenities as shops
from mandalay_bay import hotel as hotel_mod
from mandalay_bay import resort_completion, room_amenities, spa
from mandalay_bay.chips import ChipWallet
from mandalay_bay.hotel import (
    STAR_REBATE,
    book_stay,
    build_folio_lines,
    checkout_stay,
    ensure_hotel,
    extend_stay,
    late_checkout,
    quote_stay,
)
from mandalay_bay.intoxication import ensure_intoxication
from mandalay_bay.saves import SaveLibrary
from mandalay_bay.session import PlayerSession
from mandalay_bay.world_cycle import (
    DAILY_RATES,
    MS_PER_GAME_DAY,
    can_access_hotel_room,
    ensure_world_cycle,
    sync_world_cycle,
)

ROOT = Path(__file__).resolve().parents[1]
NIGHT = sum(DAILY_RATES["standard"].values())


@pytest.fixture
def guest(monkeypatch):
    clock = {"ms": 1_000}
    monkeypatch.setattr("mandalay_bay.world_cycle._now_ms", lambda: clock["ms"])
    session = PlayerSession(player_name="Test Guest", wallet=ChipWallet(10_000))
    ensure_world_cycle(session).clock_anchor_ms = 1_000
    ensure_hotel(session)

    def sleep(days: int = 1) -> dict:
        clock["ms"] += days * MS_PER_GAME_DAY
        return sync_world_cycle(session)

    session.sleep = sleep
    return session


def test_a_week_away_costs_one_night(guest) -> None:
    guest.hotel.nights_remaining = 5
    guest.sleep(7)
    assert guest.wallet.balance == 10_000 - NIGHT
    assert guest.hotel.nights_remaining == 4
    assert guest.world_cycle.away["days_free"] == 6


def test_no_bill_after_checkout(guest) -> None:
    assert checkout_stay(guest).ok
    balance = guest.wallet.balance
    guest.sleep(3)
    assert guest.wallet.balance == balance
    assert not can_access_hotel_room(guest)


def test_booking_runs_out(guest) -> None:
    guest.hotel.nights_remaining = 1
    guest.sleep()
    balance = guest.wallet.balance
    guest.sleep()
    assert guest.hotel.room_amenities.checked_out
    assert guest.hotel.last_stay["nights"] == 1
    assert guest.wallet.balance >= balance


def test_late_checkout_holds_key_and_bill(guest) -> None:
    assert late_checkout(guest).ok
    assert not late_checkout(guest).ok
    guest.sleep()
    assert guest.wallet.balance == 10_000 - 75
    assert guest.world_cycle.deferred_charge == NIGHT
    assert can_access_hotel_room(guest)
    guest.sleep()
    assert guest.wallet.balance == 10_000 - 75 - 2 * NIGHT


@pytest.mark.parametrize(("level", "delta"), [(0, hotel_mod.WAKE_BONUS), (hotel_mod.SLEEP_THROUGH_LEVEL, -hotel_mod.WAKE_FEE)])
def test_wake_up_call_at_dawn(guest, level, delta) -> None:
    room_amenities.make_room_decision(guest, "wake_up_call")
    ensure_intoxication(guest).level = level
    guest.sleep()
    assert guest.wallet.balance == 10_000 - NIGHT + delta
    assert guest.world_cycle.away["wake"]["answered"] is (level == 0)


def test_massage_waives_the_resort_fee(guest) -> None:
    assert spa.book_treatment(guest, "lagoon_massage").ok
    balance = guest.wallet.balance
    guest.sleep()
    assert guest.wallet.balance == balance - NIGHT + DAILY_RATES["standard"]["resort"]


def test_folio_adds_up_and_stars_pay(guest) -> None:
    guest.hotel.nights_remaining = 3
    room_amenities.purchase_minibar_item(guest, "mini_vodka")
    assert room_amenities.order_room_service(guest, "burger").ok
    room_amenities.make_room_decision(guest, "tip_maid")
    room_amenities.make_room_decision(guest, "wake_up_call")
    guest.sleep()
    total = 12 + 35 + 25 + NIGHT
    assert f"Running folio total: ${total}" in build_folio_lines(guest)
    assert checkout_stay(guest).ok
    assert guest.hotel.last_stay["stars"] == 5
    assert guest.hotel.last_stay["bonus"] == total * STAR_REBATE[5] // 100


def test_rebooking_uses_held_nights(guest) -> None:
    guest.hotel.nights_remaining = 3
    checkout_stay(guest)
    quote = quote_stay(guest, "standard", 3)
    assert (quote.held, quote.total) == (2, 150)
    balance = guest.wallet.balance
    assert book_stay(guest, "standard", 3).ok
    assert guest.wallet.balance == balance - 150
    assert not book_stay(guest, "standard", 1).ok


def test_suite_booking_needs_a_winning_visit(guest) -> None:
    checkout_stay(guest)
    assert not book_stay(guest, "suite", 1).ok
    guest.wallet.credit(5_000, "blackjack", "win")
    balance = guest.wallet.balance
    assert book_stay(guest, "suite", 1).ok
    assert guest.wallet.balance == balance - 500


@pytest.mark.parametrize("nights", [0, -1, 8, 1.5, True])
def test_bad_night_counts(guest, nights) -> None:
    checkout_stay(guest)
    assert not book_stay(guest, "standard", nights).ok
    if nights != 8:
        assert not extend_stay(guest, nights).ok


def test_worn_items_change_prices_and_can_be_sold(guest) -> None:
    shops.purchase_shop_item(guest, "gucci_belt")
    shops.toggle_item(guest, "gucci_belt")
    assert shops.perk_total(guest, "service") == 5
    balance = guest.wallet.balance
    assert shops.sell_shop_item(guest, "gucci_belt").ok
    assert guest.wallet.balance == balance + shops.resale_value("gucci_belt")
    assert shops.perk_total(guest, "service") == 0
    assert not shops.sell_shop_item(guest, "gucci_belt").ok


def test_consumables_work_once_and_restock(guest) -> None:
    shops.purchase_shop_item(guest, "lush_bath_bomb")
    ensure_intoxication(guest).level = 30
    assert shops.use_shop_item(guest, "lush_bath_bomb").ok
    assert guest.intoxication.level == 20
    assert not shops.use_shop_item(guest, "lush_bath_bomb").ok
    assert shops.purchase_shop_item(guest, "lush_bath_bomb").ok
    assert guest.amenities.purchased_items.count("lush_bath_bomb") == 1


def test_shopping_never_turns_a_profit(guest) -> None:
    guest.wallet.buy_in(1_000_000)
    for store in shops.ALL_SHOP_STORES:
        balance = guest.wallet.balance
        for _ in range(2):
            for item in store.items:
                shops.purchase_shop_item(guest, item.id)
            for item in store.items:
                shops.sell_shop_item(guest, item.id)
        assert guest.wallet.balance < balance, store.name


def test_spa_card_voucher_and_tea(guest) -> None:
    for _ in range(spa.SPA_CARD_SIZE - 1):
        assert spa.book_treatment(guest, "cold_plunge").ok
    assert spa.spa_quote(guest, "gold_facial") == (0, "card")
    spa.book_treatment(guest, "gold_facial")
    assert spa.spa_quote(guest, "gold_facial") == (320, None)
    assert spa.pour_tea(guest).ok
    assert not spa.pour_tea(guest).ok


def test_completion_rewards_pay_once(guest) -> None:
    ra = room_amenities.ensure_room_amenities(guest.hotel)
    ra.channels_watched = list(room_amenities.TV_CHANNELS)
    ra.unlocked_events = list(room_amenities.ROOM_EVENTS)
    ra.dishes = list(room_amenities.ROOM_SERVICE_MENU)
    percent = resort_completion.get_resort_completion(guest)["percent"]
    due = sum(chips for at, chips in resort_completion.COMPLETION_REWARDS if percent >= at)
    assert due > 0
    assert resort_completion.claim_completion_rewards(guest) == due
    assert resort_completion.claim_completion_rewards(guest) == 0


def test_stay_and_shopping_survive_a_save(tmp_path) -> None:
    library = SaveLibrary(save_dir=tmp_path)
    session = library.create_session(1, starting_chips=5_000)
    shops.purchase_shop_item(session, "gucci_belt")
    shops.toggle_item(session, "gucci_belt")
    spa.book_treatment(session, "salt_glow")
    late_checkout(session)
    library.save_slot(session)
    loaded = library.load_slot(1)
    assert asdict(loaded.amenities) == asdict(session.amenities)
    assert asdict(loaded.hotel) == asdict(session.hotel)


_NODE = r"""
const load = (rel) => import(new URL(rel, `file://${process.argv[1]}/docs/js/`).href);
await load("core.js");
const shop = await load("casino-amenities.js");
const hotel = await load("hotel.js");
const room = await load("room-amenities.js");
const spa = await load("spa.js");
const done = await load("resort-completion.js");
const effects = Object.fromEntries(Object.entries(shop.ITEM_DETAILS).map(([id, d]) => [id, [d[3], d[4][0], d[4][1] ?? 0]]));
process.stdout.write(JSON.stringify({
  effects,
  perkText: Object.fromEntries(Object.keys(shop.ITEM_DETAILS).map((id) => [id, shop.itemDetails(id).perkText])),
  shop: [shop.PERK_CAP, shop.ROOM_DISPLAY_MAX, shop.GLOWING_SHOP_DISCOUNT],
  hotel: [hotel.EXTRA_NIGHT_FEE, hotel.WAKE_BONUS, hotel.WAKE_FEE, hotel.SLEEP_THROUGH_LEVEL, hotel.STAR_REBATE],
  fees: Object.fromEntries(Object.entries(hotel.ROOM_TYPES).map(([id, r]) => [id, r.upgradeFee])),
  service: Object.values(room.ROOM_SERVICE_MENU).map((d) => [d.id, d.label, d.price, d.sober, d.flavor]),
  spa: spa.SPA_TREATMENTS.map((t) => [t.id, t.name, t.price, t.sober ?? 0, t.mood ?? null, t.result]),
  spaRules: [spa.SPA_CARD_SIZE, spa.SPA_TIER_DISCOUNT, spa.SPA_TIER_INDEX, spa.QUIET_TEA.sober],
  rewards: done.COMPLETION_REWARDS.map((r) => [r.at, r.chips]),
}));
"""


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_browser_twin_has_the_same_rules() -> None:
    run = subprocess.run(
        ["node", "--input-type=module", "-e", _NODE, str(ROOT)], capture_output=True, text=True, check=True, timeout=60
    )
    js = json.loads(run.stdout)
    assert js["effects"] == {item: list(effect) for item, effect in shops.ITEM_EFFECTS.items()}
    assert js["perkText"] == {item: shops.perk_text(item) for item in shops.ITEM_EFFECTS}
    assert js["shop"] == [shops.PERK_CAP, shops.ROOM_DISPLAY_MAX, shops.GLOWING_SHOP_DISCOUNT]
    assert js["hotel"] == [
        hotel_mod.EXTRA_NIGHT_FEE, hotel_mod.WAKE_BONUS, hotel_mod.WAKE_FEE, hotel_mod.SLEEP_THROUGH_LEVEL, list(STAR_REBATE),
    ]
    assert js["fees"] == {kind: room["upgrade_fee"] for kind, room in hotel_mod.ROOM_TYPES.items()}
    assert js["service"] == [
        [k, d["label"], d["price"], d["sober"], d["flavor"]] for k, d in room_amenities.ROOM_SERVICE_MENU.items()
    ]
    assert js["spa"] == [[t.id, t.name, t.price, t.sober, t.mood, t.result] for t in spa.SPA_TREATMENTS]
    assert js["spaRules"] == [spa.SPA_CARD_SIZE, spa.SPA_TIER_DISCOUNT, spa.SPA_TIER_INDEX, spa.QUIET_TEA.sober]
    assert js["rewards"] == [list(row) for row in resort_completion.COMPLETION_REWARDS]
