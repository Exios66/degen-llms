"""Resort dining in the terminal."""

from __future__ import annotations

from mandalay_bay.dining import (
    DINING_VENUES,
    can_enter_dining,
    create_sitting,
    dining_summary,
    encounter_chance,
    ensure_dining,
    get_venue,
    order_and_consume,
    resolve_encounter,
    settle_sitting,
)
from mandalay_bay.display import TerminalUI
from mandalay_bay.session import PlayerSession


def run_dining_lobby(session: PlayerSession, ui: TerminalUI) -> None:
    ensure_dining(session)
    while True:
        gate = can_enter_dining(session)
        summary = dining_summary(session)
        ui.banner("Resort dining")
        ui.chip_line(session.wallet.balance)
        ui.dim(
            f"{summary['visits']} visits, {summary['lifetime_courses']} courses, "
            f"{summary['eggs']} of {summary['egg_total']} table stories"
        )
        ui.print("Order what you like and pace yourself. The more you drink, the more people stop by.")
        ui.print()
        if not gate.ok:
            ui.error(gate.message)
            ui.pause()
            return

        options = [
            f"{v['name']}, {v['type']} ({v['price_range']})"
            for v in DINING_VENUES
        ]
        choice = ui.menu_choice(options, title="Carmen's tables:")
        if choice == 0:
            return
        run_dining_sitting(session, ui, DINING_VENUES[choice - 1]["id"])


def run_dining_sitting(session: PlayerSession, ui: TerminalUI, venue_id: str) -> None:
    venue = get_venue(venue_id)
    if not venue:
        ui.error("Restaurant not found.")
        return
    sitting = create_sitting(venue_id, session)
    pace = "pace"

    while not sitting.closed:
        ui.banner(f"{venue['name']}, {venue['chef']}")
        ui.chip_line(session.wallet.balance)
        ui.dim(venue["description"])
        ui.print(
            f"Fullness {sitting.fullness} of 100, composure {sitting.composure} of 100, "
            f"bill ${sitting.tab - sitting.encounter_chips:,}, table score {sitting.score}"
        )
        ui.dim(f"Chance of company after the next order: about {round(encounter_chance(sitting, session) * 100)}%")
        ui.print(sitting.last_message)
        ui.print()

        if sitting.busted:
            result = settle_sitting(session, sitting, tip_percent=18)
            ui.success(result.message) if result.ok else ui.error(result.message)
            ui.pause()
            return

        if sitting.pending_encounter:
            _run_encounter(session, ui, sitting)
            continue

        pace_labels = {
            "pace": "Take your time",
            "clean_plate": "Clear the plate",
            "chase_shots": "With a chaser",
        }
        menu_opts = [f"{item['name']}, ${item['price']}. {item['description']}" for item in venue["menu"]]
        menu_opts.append(f"How you eat: {pace_labels[pace].lower()}")
        choice = ui.menu_choice(menu_opts, title="Order:", back_label="Ask for the bill")
        if choice == 0:
            result = settle_sitting(session, sitting, tip_percent=18)
            ui.success(result.message)
            ui.pause()
            return
        if choice == len(venue["menu"]) + 1:
            pace = _pick_pace(ui, pace)
            continue
        item = venue["menu"][choice - 1]
        result = order_and_consume(session, sitting, item["id"], pace=pace)
        if result.ok:
            ui.success(result.message)
        else:
            ui.error(result.message)
        if result.encounter:
            ui.print()
            ui.dim("Somebody comes over to your table.")
        ui.pause()


def _pick_pace(ui: TerminalUI, current: str) -> str:
    options = ["Take your time", "Clear the plate", "With a chaser"]
    ids = ["pace", "clean_plate", "chase_shots"]
    choice = ui.menu_choice(options, title="How do you want to eat?")
    if choice == 0:
        return current
    return ids[choice - 1]


def _run_encounter(session: PlayerSession, ui: TerminalUI, sitting) -> None:
    enc = sitting.pending_encounter
    assert enc is not None
    ui.banner(enc["title"])
    ui.print(enc["body"])
    ui.print()
    labels = [c["label"] for c in enc["choices"]]
    choice = ui.menu_choice(labels, title="Respond:", allow_back=False)
    result = resolve_encounter(session, sitting, enc["choices"][choice - 1]["id"])
    ui.success(result.message) if result.ok else ui.error(result.message)
    ui.pause()
