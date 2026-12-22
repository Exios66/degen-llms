"""Casino floor amenities — CLI experience for shopping and bars."""

from __future__ import annotations

from mandalay_bay.casino_amenities import (
    CASINO_BARS,
    FLAGSHIP_DESIGNER_STORES,
    MALL_NAME,
    MALL_TAGLINE,
    MANDALAY_PLACE_STORES,
    PurchaseResult,
    ensure_amenities,
    fmt_chips,
    list_purchased_items,
    order_bar_drink,
    ITEM_EFFECTS,
    is_in_use,
    perk_text,
    purchase_shop_item,
    resale_value,
    sell_shop_item,
    shop_price,
    toggle_item,
    use_shop_item,
)
from mandalay_bay.display import TerminalUI
from mandalay_bay.session import PlayerSession


def run_casino_floor(session: PlayerSession, ui: TerminalUI) -> None:
    while True:
        ui.banner("Casino Floor")
        ui.chip_line(session.wallet.balance)
        ui.dim("Mandalay Bay casino carpet — gaming, shopping, and bars within steps.")
        choice = ui.menu_choice(
            [
                f"{MALL_NAME}",
                "Full Service Bar — choose your lounge",
                "Resort dining — Aureole, Border Grill, Stripsteak",
                "View shopping bag",
                "Gentleman's Club — The Velvet Ledger",
                "Spa Mandalay",
            ],
            title="On the casino floor:",
            back_label="Back to lobby",
        )
        if choice == 0:
            return
        if choice == 1:
            run_shopping_mall(session, ui)
        elif choice == 2:
            run_bar_select(session, ui)
        elif choice == 3:
            from mandalay_bay.dining_experience import run_dining_lobby

            run_dining_lobby(session, ui)
        elif choice == 4:
            _show_bag(session, ui)
        elif choice == 5:
            from mandalay_bay.gentlemans_club import run_gentlemans_club

            run_gentlemans_club(session, ui)
        elif choice == 6:
            run_spa(session, ui)


def run_spa(session: PlayerSession, ui: TerminalUI) -> None:
    from mandalay_bay.spa import SPA_CARD_SIZE, SPA_TREATMENTS, book_treatment, pour_tea, spa_quote, tea_poured

    while True:
        ui.banner("Spa Mandalay")
        ui.chip_line(session.wallet.balance)
        ui.dim(f"Stamp card: {ensure_amenities(session).spa['stamps']} of {SPA_CARD_SIZE - 1}. The next one is free.")
        options = []
        for treatment in SPA_TREATMENTS:
            price, _ = spa_quote(session, treatment.id)
            options.append(f"{treatment.name}: {fmt_chips(price) if price else 'on the house'}. {treatment.text}")
        if not tea_poured(session):
            options.append("Quiet tea: on the house, once a day")
        choice = ui.menu_choice(options, title="Treatments:")
        if choice == 0:
            return
        if choice > len(SPA_TREATMENTS):
            _show_result(ui, pour_tea(session))
        else:
            _show_result(ui, book_treatment(session, SPA_TREATMENTS[choice - 1].id))


def run_shopping_mall(session: PlayerSession, ui: TerminalUI) -> None:
    while True:
        ui.banner(MALL_NAME)
        ui.chip_line(session.wallet.balance)
        ui.print(MALL_TAGLINE)
        ui.print()
        choice = ui.menu_choice(
            [
                "Flagship Designer Row (casino floor)",
                "Mandalay Place boutiques (sky bridge)",
                "View shopping bag",
            ],
            title="Browse:",
        )
        if choice == 0:
            return
        if choice == 1:
            _browse_zone(session, ui, FLAGSHIP_DESIGNER_STORES, "Flagship Designer Row")
        elif choice == 2:
            _browse_zone(session, ui, MANDALAY_PLACE_STORES, "Mandalay Place")
        elif choice == 3:
            _show_bag(session, ui)


def _browse_zone(session: PlayerSession, ui: TerminalUI, stores: tuple, zone_name: str) -> None:
    while True:
        ui.banner(zone_name)
        ui.chip_line(session.wallet.balance)
        options = [f"{s.name} — {s.tagline}" for s in stores]
        choice = ui.menu_choice(options, title=f"{zone_name} — select a store:")
        if choice == 0:
            return
        _browse_store(session, ui, stores[choice - 1])


def _browse_store(session: PlayerSession, ui: TerminalUI, store) -> None:
    amenities = ensure_amenities(session)
    while True:
        ui.banner(store.name)
        ui.chip_line(session.wallet.balance)
        ui.dim(store.zone)
        ui.print(store.tagline)
        ui.print()
        options = []
        for item in store.items:
            owned = ", yours" if item.id in amenities.purchased_items and item.id not in amenities.used else ""
            options.append(f"{item.name} ({fmt_chips(shop_price(session, item.id))}{owned}): {perk_text(item.id)}")
        choice = ui.menu_choice(options, title=f"{store.name} — tender in chips:")
        if choice == 0:
            return
        item = store.items[choice - 1]
        result = purchase_shop_item(session, item.id)
        _show_result(ui, result)


def run_bar_select(session: PlayerSession, ui: TerminalUI) -> None:
    while True:
        ui.banner("Full Service Bar")
        ui.chip_line(session.wallet.balance)
        ui.print("Three lounges on the Mandalay Bay casino floor — pick where you'd like to drink.")
        ui.print()
        options = [f"{b.name} — {b.location}" for b in CASINO_BARS]
        choice = ui.menu_choice(options, title="Choose your bar:")
        if choice == 0:
            return
        _run_bar_menu(session, ui, CASINO_BARS[choice - 1])


def _run_bar_menu(session: PlayerSession, ui: TerminalUI, bar) -> None:
    while True:
        ui.banner(bar.name)
        ui.chip_line(session.wallet.balance)
        ui.dim(bar.location)
        ui.print(bar.vibe)
        ui.print()
        options = [f"{d.name} — {fmt_chips(d.price)}" for d in bar.drinks]
        choice = ui.menu_choice(
            options + ["Choose another bar"],
            title="Full service menu:",
            back_label="Back to casino floor",
        )
        if choice == 0:
            return
        if choice == len(bar.drinks) + 1:
            run_bar_select(session, ui)
            return
        drink = bar.drinks[choice - 1]
        result = order_bar_drink(session, drink.id)
        _show_result(ui, result)


def _show_bag(session: PlayerSession, ui: TerminalUI) -> None:
    ui.banner("Shopping Bag")
    purchased = list_purchased_items(session)
    if not purchased:
        ui.dim("Your bag is empty — browse The Shoppes at Mandalay Place.")
    else:
        ui.print("Purchases (paid in chips):")
        for item, store in purchased:
            state = " (in use)" if is_in_use(session, item.id) else ""
            ui.print(f"  • {item.name} from {store.name}{state}: {perk_text(item.id)}")
    amenities = ensure_amenities(session)
    if amenities.bar_orders:
        ui.print("\nRecent bar orders:")
        from mandalay_bay.casino_amenities import BAR_DRINKS_BY_ID

        for drink_id in amenities.bar_orders[-10:]:
            drink = BAR_DRINKS_BY_ID.get(drink_id)
            if drink:
                bar = next(b for b in CASINO_BARS if any(d.id == drink_id for d in b.drinks))
                ui.print(f"  • {drink.name} @ {bar.name}")
    _manage_bag(session, ui)


def _manage_bag(session: PlayerSession, ui: TerminalUI) -> None:
    """Wear, show, use up or sell back what is in the bag."""
    while True:
        amenities = ensure_amenities(session)
        items = [item for item, _ in list_purchased_items(session) if item.id not in amenities.used]
        if not items:
            ui.pause()
            return
        pick = ui.menu_choice([f"{item.name}: {perk_text(item.id)}" for item in items], title="Pick an item:")
        if pick == 0:
            return
        item = items[pick - 1]
        place = ITEM_EFFECTS[item.id][0]
        action = "Use it" if place == "use" else "Put it away" if is_in_use(session, item.id) else "Show it in the room" if place == "room" else "Wear it"
        choice = ui.menu_choice([action, f"Sell it back for {fmt_chips(resale_value(item.id))}"], title=f"{item.name}:")
        if choice == 1:
            _show_result(ui, use_shop_item(session, item.id) if place == "use" else toggle_item(session, item.id))
        elif choice == 2:
            _show_result(ui, sell_shop_item(session, item.id))


def _show_result(ui: TerminalUI, result: PurchaseResult) -> None:
    if result.ok:
        ui.success(result.message)
    else:
        ui.error(result.message)
    ui.pause()
