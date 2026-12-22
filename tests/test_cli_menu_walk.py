"""Scripted walks through the CLI menu layer (hub, hotel, pool, rewards, club, ...).

Every menu goes through ``ScriptedUI.menu_choice``, which also fails the test
if a screen hand-appends its own "Back"/"Leave" row: ``TerminalUI.menu_choice``
always prints ``0) Back`` (or its ``back_label``), so a second back row was
either dead or crashed (pool Hot Tubs / Shark Reef IndexError).
"""

from __future__ import annotations

import json
import os
import re
import subprocess
import sys
from collections.abc import Callable
from pathlib import Path

import pytest

from mandalay_bay.activities.registry import ACTIVITIES_BY_ID, FLOOR_ORDER
from mandalay_bay.chips import ChipWallet, TransactionKind
from mandalay_bay.display import TerminalUI, to_ascii
from mandalay_bay.session import PlayerSession

ROOT = Path(__file__).resolve().parents[1]
LEAVE_CASINO = str(len(FLOOR_ORDER) + 11)
BACK_ROW = re.compile(
    r"^(back|back to [\w ]+|leave|leave (table|arcade|casino)|exit without playing|done|return to [\w ]+)$",
    re.IGNORECASE,
)

Response = str | int | Callable[[list[str]], int]


def label(prefix: str) -> Callable[[list[str]], int]:
    """Pick the first menu option that starts with ``prefix``."""

    def pick(options: list[str]) -> int:
        for i, option in enumerate(options, start=1):
            if option.startswith(prefix):
                return i
        raise AssertionError(f"no option starting with {prefix!r} in {options}")

    return pick


def last(options: list[str]) -> int:
    return len(options)


class ScriptedUI(TerminalUI):
    """A real TerminalUI whose input comes from a script."""

    def __init__(self, responses: list[Response], *, use_unicode: bool = True) -> None:
        super().__init__(use_color=False, use_unicode=use_unicode)
        self._responses = list(responses)
        self.menus: list[tuple[str | None, list[str]]] = []
        self.back_flags: list[bool] = []

    def _next(self, context: str, options: list[str] | None = None) -> str:
        if not self._responses:
            raise AssertionError(f"Unexpected prompt: {context}")
        raw = self._responses.pop(0)
        if callable(raw):
            raw = raw(options or [])
        return str(raw)

    @property
    def exhausted(self) -> bool:
        return not self._responses

    def prompt(self, text: str) -> str:
        return self._next(text)

    def prompt_yes_no(self, prompt: str, default: bool = True) -> bool:
        raw = self._next(prompt).lower()
        return default if not raw else raw in {"y", "yes"}

    def prompt_int(self, prompt: str, low: int, high: int, default: int | None = None) -> int:
        raw = self._next(prompt)
        return default if not raw and default is not None else int(raw)

    def pause(self) -> None:
        pass

    def menu_choice(self, options, title=None, *, allow_back=True, back_label="Back") -> int:
        options = list(options)
        self.menus.append((title, options))
        self.back_flags.append(allow_back)
        if allow_back:
            extra = [o for o in options if BACK_ROW.match(o.strip())]
            assert not extra, f"{title!r} lists its own back row {extra} next to 0) {back_label}"
        raw = self._next(title or "menu", options)
        if allow_back and raw == "0":
            return 0
        choice = int(raw)
        assert 1 <= choice <= len(options), f"{title!r}: {choice} not in 1..{len(options)}"
        return choice


def _session(balance: int = 5_000, *, gold: bool = False) -> PlayerSession:
    from mandalay_bay.rewards import ensure_rewards

    session = PlayerSession(wallet=ChipWallet(balance=balance))
    ensure_rewards(session)
    if gold:
        session.rewards.lifetime_wagered = 50_000
    return session


def _in_room(session: PlayerSession):
    from mandalay_bay.hotel import ensure_hotel

    hotel = ensure_hotel(session)
    hotel.reached_room = True
    hotel.found_reservation = True
    hotel.reservation_confirmed_desk = True
    hotel.room_key_active = True
    return hotel


# --- Player Stats -----------------------------------------------------------


def test_player_stats_lists_every_activity_and_resort_venue(capsys) -> None:
    from mandalay_bay.hub import run_stats

    session = _session()
    for activity_id in ACTIVITIES_BY_ID:
        session.record_visit(activity_id)
        session.record_result(activity_id, -10)
    for venue in ("gentlemans_club", "dining", "shopping", "bar", "mystery_venue"):
        session.record_visit(venue)
    run_stats(session, ScriptedUI([]))
    out = capsys.readouterr().out
    for activity in ACTIVITIES_BY_ID.values():
        assert f"{activity.info.name}: 1 visit(s)" in out
    assert "Gentleman's Club — The Velvet Ledger: 1 visit(s)" in out
    assert "Resort dining: 1 visit(s)" in out
    assert "mystery_venue: 1 visit(s)" in out


def test_player_stats_from_the_lobby_after_playing(tmp_path: Path, capsys) -> None:
    from mandalay_bay.hub import run_hub
    from mandalay_bay.saves import SaveLibrary

    library = SaveLibrary(save_dir=tmp_path)
    session = library.create_session(1, starting_chips=1000)
    session.record_visit("arcade")
    session.record_result("arcade", 5, bets=1)
    ui = ScriptedUI([label("Player Stats"), LEAVE_CASINO, "y"])
    run_hub(session, ui, library=library, show_intro=False)
    assert "Mandalay Arcade: 1 visit(s), 1 bet(s), net +5 chips" in capsys.readouterr().out


# --- Pool complex -----------------------------------------------------------


def test_pool_menus_have_no_dead_back_rows_and_last_items_work() -> None:
    from mandalay_bay.pool_experience import run_pool_complex

    session = _session()
    ui = ScriptedUI([
        label("Wave Pool"), last, "10", last, "0",         # Ring toss, $10 bet, last target, back
        label("Hot Tubs"), last,                          # Odds challenge (was IndexError on Back)
        label("Cabanas"), last, "0",                      # people-watch
        label("Shark Reef"), last,                        # last species (was IndexError on Back)
        label("Beach Club"), last, last, "0",             # pay the cover, then the quiet deck
        label("Beach Rave"), "0",
        label("Stories found"),
        "0",                                              # 0) Back to hotel lobby
    ])
    run_pool_complex(session, ui)
    assert ui.exhausted
    titles = [t for t, _ in ui.menus]
    assert "Hot tubs:" in titles and "Photograph species:" in titles


def test_pool_back_from_every_submenu_returns() -> None:
    from mandalay_bay.pool_experience import run_pool_complex

    script: list[Response] = []
    for zone in ("Wave Pool", "Hot Tubs", "Cabanas", "Shark Reef", "Beach Club", "Beach Rave"):
        script += [label(zone), "0"]
    script += ["0"]
    ui = ScriptedUI(script)
    run_pool_complex(_session(), ui)
    assert ui.exhausted


# --- Hotel, room, front desk ----------------------------------------------


def test_hotel_lobby_front_desk_and_room_back_rows() -> None:
    from mandalay_bay.hotel_experience import run_hotel_lobby

    session = _session()
    _in_room(session)
    ui = ScriptedUI([
        label("Front Desk"), "0",                     # front desk 0) Back (old "Back" row looped)
        label("Enter room"),
        label("TV"), "0",
        label("Minibar"), "0",
        label("Room phone"), "0",
        label("Room decisions"), "0",
        "0",                                          # 0) Back to hotel lobby (old row 6 redrew)
        "0",                                          # 0) Return to casino floor
    ])
    run_hotel_lobby(session, ui)
    assert ui.exhausted


def test_hotel_lobby_shows_world_cycle_and_completion(capsys) -> None:
    from mandalay_bay.hotel_experience import run_hotel_lobby

    run_hotel_lobby(_session(), ScriptedUI(["0"]))
    out = capsys.readouterr().out
    assert re.search(r"Day 1 · .+ · \dh \d\dm until next day", out)
    assert re.search(r"Resort completion \d+% \(\d+/\d+\)", out)


def test_front_desk_hides_downgrades_for_penthouse_guest() -> None:
    from mandalay_bay.hotel_experience import run_front_desk

    session = _session()
    hotel = _in_room(session)
    hotel.room_type = "penthouse"
    ui = ScriptedUI(["0"])
    run_front_desk(session, ui)
    desk = ui.menus[0][1]
    assert not any(o.startswith("Upgrade to") for o in desk)


def test_wake_up_call_can_be_triggered_from_the_room(capsys) -> None:
    from mandalay_bay.hotel_experience import run_room
    from mandalay_bay.room_amenities import ensure_room_amenities

    session = _session()
    hotel = _in_room(session)
    ensure_room_amenities(hotel).wake_up_scheduled = True
    ui = ScriptedUI([label("Trigger wake-up call"), "0"])
    run_room(session, ui)
    assert ensure_room_amenities(hotel).wake_up_scheduled is False
    assert "Trigger wake-up call now" not in ui.menus[-1][1]


def test_completing_room_vignettes_auto_signs_the_guest_book(capsys) -> None:
    from mandalay_bay.guest_directory import has_signed
    from mandalay_bay.hotel_experience import run_room
    from mandalay_bay.resort_completion import get_resort_completion
    from mandalay_bay.room_amenities import ROOM_EVENTS, ensure_room_amenities

    session = _session()
    session.player_name = "Vignette Hunter"
    hotel = _in_room(session)
    before = get_resort_completion(session)
    assert {i["id"] for i in before["items"]} >= {"guest_book", "room_events"}
    ensure_room_amenities(hotel).unlocked_events = list(ROOM_EVENTS)
    run_room(session, ScriptedUI(["0"]))
    assert has_signed("Vignette Hunter")
    assert "signed the guest directory" in capsys.readouterr().out
    after = get_resort_completion(session)
    assert after["earned"] == before["earned"] + len(ROOM_EVENTS) + 1


def test_upgrade_room_never_downgrades_or_recharges() -> None:
    from mandalay_bay.hotel import upgrade_room
    from mandalay_bay.rewards import ensure_rewards

    session = _session(10_000)
    rewards = ensure_rewards(session)
    rewards.unlocked_comps += ["suite_upgrade", "penthouse_fantasy", "room_night"]
    assert upgrade_room(session, "penthouse").ok
    res = upgrade_room(session, "suite")
    assert not res.ok and "below your current room" in res.message
    assert not upgrade_room(session, "penthouse").ok  # same room: no second charge
    assert not upgrade_room(session, "standard").ok
    assert "suite_upgrade" not in rewards.redeemed_comps
    assert "room_night" not in rewards.redeemed_comps
    assert session.hotel.room_type == "penthouse"


# --- Casino floor, dining, club ---------------------------------------------


def test_casino_floor_menus_back_out_cleanly() -> None:
    from mandalay_bay.casino_amenities_experience import run_casino_floor

    session = _session(gold=True)
    ui = ScriptedUI([
        label("The Shoppes"), 1, "0", "0",            # mall -> flagship row -> back to floor
        label("Full Service Bar"), 1, "0", "0",       # bar select -> bar -> 0) Back to casino floor
        label("Resort dining"), "0",
        label("Gentleman's Club"), "0",
        "0",
    ])
    run_casino_floor(session, ui)
    assert ui.exhausted


def test_velvet_ledger_tip_cascade_uses_player_timing(monkeypatch) -> None:
    import mandalay_bay.gentlemans_club as club

    ticks = iter([100.0, 101.4])  # 1.4 s into a 2 s sweep = 70%: perfect
    monkeypatch.setattr(club, "_clock", lambda: next(ticks))
    monkeypatch.setattr(club.SECURE_RANDOM, "random", lambda: 0.0)
    session = _session(gold=True)
    ui = ScriptedUI([label("Games"), 1, "", "", "0", "0"])
    club.run_gentlemans_club(session, ui)
    assert ui.exhausted
    assert "egg_perfect_cascade" in club.ensure_club(session).eggs


def test_cascade_position_wraps() -> None:
    from mandalay_bay.gentlemans_club import cascade_position

    assert cascade_position(1.4) == pytest.approx(0.7)
    assert cascade_position(3.4) == pytest.approx(0.7)
    assert cascade_position(0.0) == 0.0


def test_velvet_ledger_bottle_memory_and_felt_flip_take_input(monkeypatch) -> None:
    import mandalay_bay.gentlemans_club as club

    monkeypatch.setattr(club.SECURE_RANDOM, "choice", lambda seq: seq[2])  # "Ace" every time
    monkeypatch.setattr(club.SECURE_RANDOM, "random", lambda: 0.999)       # the best cork
    monkeypatch.setattr(club.SECURE_RANDOM, "randint", lambda a, b: b)     # card K
    session = _session(gold=True)
    ace = club.BOTTLE_LABELS.index("Ace") + 1
    answers: list[Response] = []
    for size in club.BOTTLE_ROUNDS:
        answers += ["", *[ace] * size]  # memorize, then name every bottle
    ui = ScriptedUI([label("Games"), 2, *answers, 3, 1, "0", "0"])  # then Felt Flip: call high
    before = session.wallet.balance
    club.run_gentlemans_club(session, ui)
    assert ui.exhausted
    assert "egg_triple_ace" in club.ensure_club(session).eggs
    # Bottle: -150 + 400; Felt Flip: -250 + 500.
    assert session.wallet.balance == before + 250 + 250
    assert ("Dante: high or low?", ["High (8 through K)", "Low (A through 6)"]) in ui.menus


def test_felt_flip_seven_belongs_to_the_house(monkeypatch) -> None:
    import mandalay_bay.gentlemans_club as club

    monkeypatch.setattr(club.SECURE_RANDOM, "randint", lambda a, b: 7)
    session = _session(gold=True)
    before = session.wallet.balance
    assert [club.play_felt_flip(session, call)["win"] for call in ("high", "low")] == [False, False]
    assert session.wallet.balance == before - 500


def test_club_minigame_back_refunds_nothing_and_charges_nothing() -> None:
    import mandalay_bay.gentlemans_club as club

    session = _session(gold=True)
    before = session.wallet.balance
    ui = ScriptedUI([label("Games"), 3, "0", "0", "0"])
    club.run_gentlemans_club(session, ui)
    assert session.wallet.balance == before


def test_dining_sitting_close_out_is_the_back_option(monkeypatch, capsys) -> None:
    from mandalay_bay.dining_experience import run_dining_lobby

    # Pin the encounter roll: a random table visitor would consume a scripted input.
    monkeypatch.setattr("mandalay_bay.dining.SECURE_RANDOM.random", lambda: 0.999)
    session = _session()
    ui = ScriptedUI([1, 1, "0", "0"])  # Aureole, order first course, 0) Close out tab, back
    run_dining_lobby(session, ui)
    assert ui.exhausted
    assert "Closed out at" in capsys.readouterr().out


def test_dining_encounter_has_no_back_option(monkeypatch) -> None:
    from mandalay_bay.dining_experience import run_dining_lobby

    monkeypatch.setattr("mandalay_bay.dining.SECURE_RANDOM.random", lambda: 0.0)  # force a visitor
    session = _session()
    before = session.wallet.balance
    ui = ScriptedUI([1, 1, 1, "0", "0"])  # Aureole, order, answer visitor with 1, close out, back
    run_dining_lobby(session, ui)
    assert ui.exhausted
    respond = [allow for (title, _), allow in zip(ui.menus, ui.back_flags, strict=True) if title == "Respond:"]
    assert respond == [False], "the encounter must be answered; 0) Back used to pick option 1"
    assert session.wallet.balance != before


def test_blackjack_custom_table_wizard_menus_have_no_back_row() -> None:
    session = _session(1_000)
    # Full table with AI players; defaults for min/max bet, decks, bots, seat; H17.
    ui = ScriptedUI([2, "", "", "", "", "", 1])
    config = ACTIVITIES_BY_ID["blackjack"]._custom_wizard(session, ui, 10, 500)
    assert ui.exhausted
    assert [t for t, _ in ui.menus] == ["Table mode:", "Dealer rule:"]
    assert ui.back_flags == [False, False], "0) Back used to silently pick option 1"
    assert config.num_bots >= 1 and config.dealer_hits_soft_17


# --- MGM Rewards --------------------------------------------------------------


def test_rewards_phone_back_and_comp_redemption() -> None:
    from mandalay_bay.dining import ensure_dining
    from mandalay_bay.rewards import ensure_rewards
    from mandalay_bay.rewards_experience import run_rewards_phone

    session = _session()
    rewards = ensure_rewards(session)
    rewards.lifetime_wagered = 60_000
    rewards.unlocked_comps += ["slot_freeplay", "buffet_comp"]
    before = session.wallet.balance
    ui = ScriptedUI([
        label("My comps"), label("Redeem $10 Slot Free-Play"), label("Redeem Buffet Comp"), "0",
        "0",
    ])
    run_rewards_phone(session, ui)
    assert ui.exhausted
    assert session.wallet.balance == before + 10
    assert session.wallet.transactions[-1].kind == TransactionKind.COMP
    assert ensure_dining(session).buffet_comp_credits == 1
    assert {"slot_freeplay", "buffet_comp"} <= set(rewards.redeemed_comps)


def test_buffet_comp_pays_for_one_food_course() -> None:
    from mandalay_bay.dining import create_sitting, ensure_dining, order_and_consume

    session = _session()
    ensure_dining(session).buffet_comp_credits = 1
    sitting = create_sitting("aureole")
    before = session.wallet.balance
    assert order_and_consume(session, sitting, "aur_amuse", rng=lambda: 1.0).ok
    assert session.wallet.balance == before and sitting.tab == 0
    assert order_and_consume(session, sitting, "aur_amuse", rng=lambda: 1.0).ok
    assert session.wallet.balance == before - 28


def test_member_and_reservation_ids_are_randomized() -> None:
    from mandalay_bay.hotel import default_hotel_state
    from mandalay_bay.rewards import RewardsState

    members = {RewardsState().member_id for _ in range(20)}
    assert len(members) > 1 and all(re.fullmatch(r"MB-\d{6}", m) for m in members)
    hotels = [default_hotel_state() for _ in range(20)]
    assert len({h.reservation_code for h in hotels}) > 1
    assert all(23010 <= h.room_number <= 23038 for h in hotels)


# --- Pit boss -----------------------------------------------------------------


def test_pit_boss_comp_after_losing_sitting(monkeypatch, capsys) -> None:
    from mandalay_bay import hub
    from mandalay_bay.rewards import ensure_rewards

    session = _session(1_000)
    ensure_rewards(session).lifetime_wagered = 1_000_000  # Chairman
    roulette = ACTIVITIES_BY_ID["roulette"]

    def losing_run(self, sess, ui):
        sess.wallet.debit(300, "roulette", "Spin")
        sess.record_result("roulette", -300)

    monkeypatch.setattr(type(roulette), "run", losing_run)
    monkeypatch.setattr("blackjack.rng.SECURE_RANDOM.random", lambda: 0.0)
    hub.run_floor(session, ScriptedUI([label("Mandalay Roulette")]), "Table Games")
    comp = session.wallet.transactions[-1]
    assert comp.kind == TransactionKind.COMP and comp.activity == "pit_boss"
    assert comp.amount <= 300  # never more than the loss
    assert "Pit boss comp" in capsys.readouterr().out


def test_pit_boss_ignores_wins_and_non_pit_games() -> None:
    from mandalay_bay.rewards import ensure_rewards
    from mandalay_bay.rewards_perks import apply_pit_boss_topup, maybe_pit_boss_topup

    session = _session()
    ensure_rewards(session).lifetime_wagered = 1_000_000
    assert apply_pit_boss_topup(session, "lottery", 500, roll=0.0) is None
    assert apply_pit_boss_topup(session, "roulette", 0, roll=0.0) is None
    assert apply_pit_boss_topup(session, "roulette", 500, roll=0.99) is None
    assert maybe_pit_boss_topup("chairman", 7, 0.0) == 7


# --- Casino Guide -------------------------------------------------------------


def test_guide_has_equestrian_and_resort_sections_once(capsys) -> None:
    from mandalay_bay.help_text import GUIDE_TOPICS
    from mandalay_bay.hub import run_help

    keys = [k for _, k in GUIDE_TOPICS]
    for key in ("equestrian", "hotel", "pool", "rewards", "bank", "dining", "club"):
        assert key in keys
    run_help(ScriptedUI([last]))  # View all sections
    out = capsys.readouterr().out
    assert out.count("EQUESTRIAN ARENA") == 1
    assert "THE VELVET LEDGER" in out and "POOL COMPLEX" in out


def test_guide_overview_numbers_match_the_lobby() -> None:
    from mandalay_bay.help_text import CASINO_OVERVIEW, lobby_labels

    for number, option in enumerate(lobby_labels(), start=1):
        name = option.removeprefix("Explore ") if number <= len(FLOOR_ORDER) else option
        name = name.split(" — ")[0]
        assert re.search(rf"^\s*{number}\) {re.escape(name)}\s", CASINO_OVERVIEW, re.MULTILINE), name
    assert f"{len(lobby_labels())}) Leave Casino" in CASINO_OVERVIEW


# --- Slots catalog ------------------------------------------------------------


def test_slots_back_from_away_casino_returns_to_catalog() -> None:
    from mandalay_bay.activities.slots import SlotsActivity

    ui = ScriptedUI([label("Strip destination"), "0", "0"])
    assert SlotsActivity()._pick_catalog(_session(), ui) is None
    assert [t for t, _ in ui.menus] == ["Slot catalog:", "Away casino:", "Slot catalog:"]


# --- World cycle --------------------------------------------------------------


def test_hub_reports_charges_that_accrued_while_away(tmp_path: Path, capsys) -> None:
    from mandalay_bay.hub import run_hub
    from mandalay_bay.saves import SaveLibrary
    from mandalay_bay.world_cycle import MS_PER_GAME_DAY, ensure_world_cycle

    library = SaveLibrary(save_dir=tmp_path)
    session = library.create_session(1, starting_chips=1000)
    ensure_world_cycle(session).clock_anchor_ms -= 7 * 12 * MS_PER_GAME_DAY // 1  # 84 resort days
    run_hub(session, ScriptedUI([LEAVE_CASINO, "y"]), library=library, show_intro=False)
    out = capsys.readouterr().out
    assert "While you were away: 84 resort day(s) rolled over." in out
    assert "Only the last night was billed." in out
    assert "Overdue resort charges" not in out
    lobby = out.split("Choose your adventure")[0]
    assert "Chips: $841" in lobby


# --- Flags, exit codes, output encoding ---------------------------------------


def test_empty_slot_exits_2(tmp_path: Path, capsys) -> None:
    from mandalay_bay import main as casino_main

    with pytest.raises(SystemExit) as result:
        casino_main.main(["--save-dir", str(tmp_path), "--slot", "2", "--no-color"])
    assert result.value.code == 2
    assert "Slot 2 is empty" in capsys.readouterr().err


@pytest.mark.parametrize("args", [["--new-save"], ["--save-label", "x"]])
def test_slot_only_flags_without_slot_exit_2(args, tmp_path: Path, capsys) -> None:
    from mandalay_bay import main as casino_main

    with pytest.raises(SystemExit) as result:
        casino_main.main(["--save-dir", str(tmp_path), *args])
    assert result.value.code == 2
    assert "needs --slot" in capsys.readouterr().err


def test_no_save_with_slot_warns(tmp_path: Path, monkeypatch, capsys) -> None:
    from mandalay_bay import main as casino_main

    monkeypatch.setattr(casino_main, "run_hub", lambda *a, **k: None)
    casino_main.main(["--save-dir", str(tmp_path), "--no-save", "--slot", "1", "--no-intro"])
    assert "--slot 1 is ignored" in capsys.readouterr().err
    assert not (tmp_path / "slot_1.json").exists()


def test_help_text_describes_the_resort() -> None:
    from mandalay_bay.main import build_parser

    text = build_parser().format_help()
    assert text.startswith("usage: mandalay-bay")
    assert "resort simulator" in text


def _run_cli(args: list[str], stdin: str, *, encoding: str, home: Path) -> subprocess.CompletedProcess:
    env = {**os.environ, "PYTHONIOENCODING": encoding, "HOME": str(home), "MANDALAY_BAY_SAVE_DIR": str(home / "s")}
    return subprocess.run(
        [sys.executable, "-m", "mandalay_bay", *args],
        input=stdin.encode(),
        capture_output=True,
        cwd=ROOT,
        env=env,
        timeout=60,
        check=False,
    )


@pytest.mark.parametrize("extra", [["--ascii"], []])
@pytest.mark.parametrize("encoding", ["cp1252", "ascii"])
def test_cli_survives_a_non_utf8_terminal(extra, encoding, tmp_path: Path) -> None:
    proc = _run_cli(
        ["--no-save", "--no-intro", "--no-color", *extra],
        f"{len(FLOOR_ORDER) + 18}\n{len(FLOOR_ORDER) + 12 + 9}\n\n{LEAVE_CASINO}\ny\n",
        encoding=encoding,
        home=tmp_path,
    )
    assert proc.returncode == 0, proc.stderr.decode(errors="replace")
    assert b"Traceback" not in proc.stderr
    out = proc.stdout.decode("ascii")  # pure ASCII: no replacement surprises
    assert "Thanks for visiting" in out
    assert "=" * 24 in out


def test_to_ascii_transliterates_menu_symbols() -> None:
    assert to_ascii("Day 1 · Neon dusk — 2h ★ → ok") == "Day 1 | Neon dusk - 2h * -> ok"
    assert to_ascii("🎰 jackpot").endswith("jackpot")


def test_terminal_ui_print_accepts_end_for_reel_animation(capsys) -> None:
    ui = TerminalUI(use_color=False)
    ui.print("spin", end="")
    ui.print(" done")
    assert capsys.readouterr().out == "spin done\n"


# --- Guest book storage -------------------------------------------------------


def test_no_save_session_never_writes_the_guest_book_to_home(tmp_path: Path) -> None:
    home = tmp_path / "home"
    home.mkdir()
    stdin = f"{len(FLOOR_ORDER) + 7}\n{label_index_guest_dir()}\n1\nnote\n0\n0\n{LEAVE_CASINO}\ny\n"
    proc = _run_cli(["--no-save", "--no-intro", "--no-color"], stdin, encoding="utf-8", home=home)
    assert proc.returncode == 0, proc.stderr.decode()
    assert "signed the guest directory" in proc.stdout.decode()
    assert not list(home.rglob("guest_directory_signatures.json"))


def label_index_guest_dir() -> int:
    return 2  # hotel lobby: 1) Front Desk, 2) Guest Directory


def test_guest_book_lives_beside_a_custom_save_dir(tmp_path: Path) -> None:
    from mandalay_bay.guest_directory import signatures_path_for_save_dir

    assert signatures_path_for_save_dir(tmp_path / "saves") == tmp_path / "saves" / "guest_directory_signatures.json"
    default = Path.home() / ".mandalay_bay" / "saves"
    assert signatures_path_for_save_dir(default) == Path.home() / ".mandalay_bay" / "guest_directory_signatures.json"


# --- Foreign / damaged saves --------------------------------------------------


WEB_SAVE = ROOT / "tests" / "fixtures" / "web_v8_save.json"


def test_browser_save_is_refused_with_a_clear_error() -> None:
    from mandalay_bay.saves import BrowserSaveError, session_from_dict

    with pytest.raises(BrowserSaveError, match="browser save"):
        session_from_dict(json.loads(WEB_SAVE.read_text()))


def test_browser_save_in_a_slot_fails_gracefully(tmp_path: Path, capsys) -> None:
    from mandalay_bay import main as casino_main
    from mandalay_bay.saves import SaveLibrary

    (tmp_path / "slot_1.json").write_text(WEB_SAVE.read_text())
    library = SaveLibrary(tmp_path)
    assert library.load_slot(1) is None
    assert "browser save" in (library.last_load_error or "")
    with pytest.raises(SystemExit) as result:
        casino_main.main(["--save-dir", str(tmp_path), "--slot", "1", "--no-color"])
    assert result.value.code == 2
    err = capsys.readouterr().err
    assert "browser save" in err and "Traceback" not in err


def test_null_sections_load_as_defaults() -> None:
    from mandalay_bay.saves import session_from_dict

    session = session_from_dict({
        "version": 3,
        "player_name": "Nully",
        "wallet": {"balance": 700, "transactions": []},
        "activity_stats": None,
        "hotel": None,
        "bank": None,
        "rewards": None,
        "world_cycle": None,
        "pool_complex": None,
        "dining": None,
        "amenities": None,
        "progressive_pools": None,
    })
    assert session.player_name == "Nully"
    assert session.wallet.balance == 700
    assert session.bank is not None and session.hotel is not None


@pytest.mark.parametrize("payload", [[], "x", {"wallet": []}, {"hotel": "lobby"}])
def test_corrupted_save_shapes_raise_value_errors(payload) -> None:
    from mandalay_bay.saves import session_from_dict

    with pytest.raises((ValueError, TypeError, AttributeError, KeyError)):
        session_from_dict(payload)
