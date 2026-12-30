"""The pool deck in the terminal."""

from __future__ import annotations

from mandalay_bay.display import TerminalUI
from mandalay_bay.hotel import fmt_chips
from mandalay_bay.pool_complex import (
    BEACH_CLUB_ACTIONS,
    CABANA_SERVICES,
    POOL_EVENTS,
    POOL_PRICES,
    POOL_ZONES,
    RAVE_MOVES,
    RING_TARGETS,
    SHARK_SPECIES,
    SOAKS,
    SWELLS,
    WAVE_BEATS,
    beach_club_action,
    book_cabana,
    cabana_price,
    cabana_service,
    cabana_today,
    ensure_pool_complex,
    enter_beach_club,
    enter_zone,
    finish_wave,
    get_pool_summary,
    photograph_shark,
    play_ring_toss,
    rave_sequence,
    soak_hot_tub,
    start_rave_dance,
    start_wave,
    submit_rave_move,
)
from mandalay_bay.session import PlayerSession


def run_pool_complex(session: PlayerSession, ui: TerminalUI) -> None:
    ensure_pool_complex(session)
    places = [
        ("wave_pool", _run_wave_pool),
        ("hot_tubs", _run_hot_tubs),
        ("cabanas", _run_cabanas),
        ("shark_reef", _run_shark_reef),
        ("beach_club", _run_beach_club),
        ("beach_rave", _run_beach_rave),
    ]
    while True:
        ui.banner("The pool deck")
        ui.chip_line(session.wallet.balance)
        ui.dim(get_pool_summary(session))
        choice = ui.menu_choice(
            [f"{POOL_ZONES[zone_id]['label']}: {POOL_ZONES[zone_id]['description']}" for zone_id, _ in places] + ["Stories found"],
            title="Where to?",
            back_label="Back to hotel lobby",
        )
        if choice == 0:
            return
        if choice <= len(places):
            places[choice - 1][1](session, ui)
        else:
            _run_pool_events(ui, session)


def _show_result(ui: TerminalUI, res) -> None:
    if res.ok:
        ui.success(res.message)
    else:
        ui.error(res.message)
    ui.pause()


def _priced(entry: dict) -> str:
    return f"{entry['label']} ({fmt_chips(entry['price'])})" if entry["price"] else entry["label"]


def _run_wave_pool(session: PlayerSession, ui: TerminalUI) -> None:
    enter_zone(session, "wave_pool")
    while True:
        ui.banner("Wave Pool")
        ui.chip_line(session.wallet.balance)
        pick = ui.menu_choice(
            [
                f"Catch a wave ({fmt_chips(POOL_PRICES['wave'])})",
                f"Ring toss ({fmt_chips(POOL_PRICES['ring_min'])} to {fmt_chips(POOL_PRICES['ring_max'])})",
            ],
            title="Wave pool:",
        )
        if pick == 0:
            return
        if pick == 1:
            _ride_wave(session, ui)
        else:
            _toss_ring(session, ui)


def _ride_wave(session: PlayerSession, ui: TerminalUI) -> None:
    start = start_wave(session)
    if not start.ok:
        _show_result(ui, start)
        return
    pc = ensure_pool_complex(session)
    swell = next(s for s in SWELLS if s["id"] == pc.wave_swell)
    lulls = ", ".join(["lull"] * (pc.wave_target - 1))
    ui.print(f"A {swell['label'].lower()} rolls in. Lou calls the count: {lulls}, crest.")
    beat = ui.menu_choice([f"Beat {n}" for n in range(1, WAVE_BEATS + 1)], title="Jump on which beat?", allow_back=False)
    miss = abs(beat - pc.wave_target)
    _show_result(ui, finish_wave(session, "perfect" if miss == 0 else "good" if miss == 1 else "miss"))


def _toss_ring(session: PlayerSession, ui: TerminalUI) -> None:
    try:
        bet = int(ui.prompt("How much a throw? "))
    except ValueError:
        ui.error("Enter a whole number of chips.")
        ui.pause()
        return
    target = ui.menu_choice(
        [f"{t['label']}: pays {t['pays']} times your bet, {t['chance']:.0%} chance" for t in RING_TARGETS],
        title="Target:",
    )
    if target:
        _show_result(ui, play_ring_toss(session, bet, target - 1))


def _run_hot_tubs(session: PlayerSession, ui: TerminalUI) -> None:
    enter_zone(session, "hot_tubs")
    pick = ui.menu_choice([soak["label"] for soak in SOAKS.values()], title="Hot tubs:")
    if pick:
        _show_result(ui, soak_hot_tub(session, list(SOAKS)[pick - 1]))


def _run_cabanas(session: PlayerSession, ui: TerminalUI) -> None:
    enter_zone(session, "cabanas")
    while True:
        rent = "Your cabana is booked for today" if cabana_today(session) else f"Rent a cabana for the day ({fmt_chips(cabana_price(session))})"
        pick = ui.menu_choice([rent] + [_priced(s) for s in CABANA_SERVICES.values()], title="Cabanas:")
        if pick == 0:
            return
        _show_result(ui, book_cabana(session) if pick == 1 else cabana_service(session, list(CABANA_SERVICES)[pick - 2]))


def _run_shark_reef(session: PlayerSession, ui: TerminalUI) -> None:
    enter_zone(session, "shark_reef")
    pick = ui.menu_choice([s["label"] for s in SHARK_SPECIES.values()], title="Photograph species:")
    if pick:
        _show_result(ui, photograph_shark(session, list(SHARK_SPECIES)[pick - 1]))


def _run_beach_club(session: PlayerSession, ui: TerminalUI) -> None:
    while True:
        if not ensure_pool_complex(session).flags.get("beach_club_pass"):
            pick = ui.menu_choice([f"Pay the {fmt_chips(POOL_PRICES['cover'])} cover"], title="Beach Club, guests over 21:")
            if pick == 0:
                return
            _show_result(ui, enter_beach_club(session))
            continue
        enter_zone(session, "beach_club")
        pick = ui.menu_choice([_priced(a) for a in BEACH_CLUB_ACTIONS.values()], title="Beach Club, guests over 21:")
        if pick == 0:
            return
        _show_result(ui, beach_club_action(session, list(BEACH_CLUB_ACTIONS)[pick - 1]))


def _run_beach_rave(session: PlayerSession, ui: TerminalUI) -> None:
    enter_zone(session, "beach_rave")
    while True:
        waiting = bool(ensure_pool_complex(session).rave_moves)
        pick = ui.menu_choice(["Finish your dance" if waiting else f"Dance ({fmt_chips(POOL_PRICES['rave'])})"], title="Beach rave:")
        if pick == 0:
            return
        start = start_rave_dance(session)
        if not start.ok:
            _show_result(ui, start)
            continue
        _dance(session, ui)


def _dance(session: PlayerSession, ui: TerminalUI) -> None:
    pc = ensure_pool_complex(session)
    while pc.rave_moves:
        if pc.rave_step == 0:
            ui.print(f"The pads light up: {', '.join(RAVE_MOVES[m] for m in rave_sequence(session))}.")
            ui.pause()
            ui.print("\n" * 30)
        pick = ui.menu_choice(list(RAVE_MOVES), title=f"Move {pc.rave_step + 1}:", back_label="Step off the floor")
        if pick == 0:
            return
        res = submit_rave_move(session, pick - 1)
        if res.over:
            _show_result(ui, res)
        else:
            ui.success(res.message)


def _run_pool_events(ui: TerminalUI, session: PlayerSession) -> None:
    pc = ensure_pool_complex(session)
    ui.banner("Stories from the pool deck")
    for event_id, event in POOL_EVENTS.items():
        if event_id in pc.unlocked_events:
            ui.success(f"{event['label']}: {event['narrative']}")
        else:
            ui.dim(f"{event['label']}: not yet")
    ui.pause()
