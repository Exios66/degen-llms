import random

import pytest

from mandalay_bay.arcade_games import ArcadeRun, play_high_roller_breakout, play_neon_invaders, play_showgirl_beat, play_strip_cross
from mandalay_bay.arcade_state import consume_arcade_slot_voucher
from mandalay_bay.chips import ChipWallet
from mandalay_bay.session import PlayerSession


class ScriptUI:
    def __init__(self, commands=()):
        self.commands = iter(commands)
        self.lines = []

    def print(self, value=""):
        self.lines.append(value)

    def prompt(self, *_):
        return next(self.commands, "q")

    def __getattr__(self, name):
        return lambda *args, **kwargs: None


def test_strip_cross_does_not_award_tickets_for_sidewalk_farming():
    assert play_strip_cross(ScriptUI(["a", "d"] * 200 + ["q"])) == ArcadeRun(0, 1, False)
    assert play_strip_cross(ScriptUI(["s", "x"] * 200 + ["q"])) == ArcadeRun(0, 1, False)


class ReadingUI(ScriptUI):
    """Plays a cabinet by reading the last picture it printed."""

    def __init__(self, choose, turns):
        super().__init__()
        self.choose = choose
        self.turns = turns

    def prompt(self, *_):
        self.turns -= 1
        if self.turns < 0:
            return "q"
        start = max(i for i, line in enumerate(self.lines) if line == "")
        return self.choose([line[2:] for line in self.lines[start + 1:]])


def test_strip_cross_fills_every_door_and_moves_to_a_faster_block():
    from mandalay_bay.arcade_games import CROSS_COLS, CROSS_DOORS, CROSS_LANES

    def choose(picture):
        rows, status = picture[:-1], picture[-1]
        level = int(status.split("Block ")[1].split(",")[0])
        row = next(i for i, line in enumerate(rows) if "@" in line)
        col = rows[row].index("@")
        cars = {r: ({i for i, cell in enumerate(rows[r][:CROSS_COLS]) if cell == "▓"}, max(1, len(rows[r][CROSS_COLS:].strip()))) for r in CROSS_LANES}
        open_doors = {i for i in CROSS_DOORS if rows[0][i] == "★"}
        assert {speed for _, speed in cars.values()} == ({1} if level == 1 else {1, 2})

        def hit(t, r, c):
            if r not in CROSS_LANES:
                return False
            lane, speed = cars[r]
            return any(c in {(car + CROSS_LANES[r] * k) % CROSS_COLS for car in lane} for k in range(speed * (t - 1), speed * t + 1))

        seen = {(row, col)}
        frontier = [(row, col, None)]
        for t in range(1, 40):
            following = []
            for r, c, first in frontier:
                for key, dc, dr in (("w", 0, -1), ("a", -1, 0), ("d", 1, 0), ("x", 0, 0), ("s", 0, 1)):
                    nr, nc = r + dr, c + dc
                    if not (0 <= nr <= 9 and 0 <= nc < CROSS_COLS) or (nr == 0 and nc not in open_doors) or hit(t, nr, nc):
                        continue
                    if nr == 0:
                        return first or key
                    if (t % CROSS_COLS, nr, nc) not in seen:
                        seen.add((t % CROSS_COLS, nr, nc))
                        following.append((nr, nc, first or key))
            frontier = following
        return "x"

    run = play_strip_cross(ReadingUI(choose, 260))
    assert run.cleared and run.level >= 3
    assert run.score >= 1500, "a careful player should reach the cabinet's par"


def test_invaders_reaching_the_ground_cannot_count_as_a_clear(monkeypatch):
    monkeypatch.setattr("mandalay_bay.arcade_games.SECURE_RANDOM.random", lambda: 1)
    ui = ScriptUI(["a"] * 160)
    errors = []
    ui.error = errors.append
    assert play_neon_invaders(ui) == ArcadeRun(0, 1, False)
    assert errors == ["The signs reached the Strip."]


def test_invaders_can_be_cleared_by_leading_the_signs(monkeypatch):
    monkeypatch.setattr("mandalay_bay.arcade_games.SECURE_RANDOM", random.Random(7))

    def choose(picture):
        rows = picture[:-1]
        way = 1 if "marching right" in picture[-1] else -1
        truck = rows[-1].index("^")
        danger = {i for line in rows[-3:-1] for i, cell in enumerate(line) if cell == "!"}
        signs = {i for line in rows for i, cell in enumerate(line) if cell == "V"}
        if truck in danger:
            return "d" if truck + 1 not in danger and truck < 16 else "a"
        if truck in signs:
            return "f"
        ahead = min(signs, key=lambda c: abs(c + way - truck))
        step = "d" if ahead + way > truck else "a"
        return step if truck + (1 if step == "d" else -1) not in danger else "f"

    run = play_neon_invaders(ReadingUI(choose, 600))
    assert run.cleared and run.level >= 3
    assert run.score >= 5000, "a sharp player should reach the cabinet's par"


def test_breakout_can_clear_every_row_with_rail_following_chip():
    def choose(picture):
        ball = next((line.index("●") for line in picture[:-1] if "●" in line), 5)
        rail = picture[-2].index("=") + 1 if picture[-2].count("=") == 3 else (0 if picture[-2][0] == "=" else 10)
        return "d" if ball > rail else "a" if ball < rail else "f"

    run = play_high_roller_breakout(ReadingUI(choose, 1500))
    assert run.cleared and run.level >= 2
    assert run.score >= 27 * 50 + 250


def test_breakout_dropping_three_chips_ends_the_run():
    drops = []
    ui = ReadingUI(lambda _: "f", 500)
    ui.error = drops.append
    run = play_high_roller_breakout(ui)
    assert run.level == 1 and not run.cleared
    assert len(drops) == 3 and ui.turns > 0, "a rail left alone should lose all three chips"


def test_showgirl_beat_pays_for_memory_and_not_for_guessing():
    keys = {"KICK": "1", "SNARE": "2", "HAT": "3"}

    class Drummer(ScriptUI):
        def prompt(self, *_):
            phrase = next(line for line in reversed(self.lines) if any(word in line for word in keys))
            return " ".join(keys[word] for word in phrase.split())

    assert play_showgirl_beat(Drummer()) == ArcadeRun(9_800, 8, True)
    assert play_showgirl_beat(ScriptUI(["", "9", "1"])) == ArcadeRun(0, 1, False)


def test_slot_voucher_is_consumed_exactly_once():
    session = PlayerSession()
    session.web_only_state = {"rpg": {"flags": {"arcade_slot_voucher": True}}}
    assert consume_arcade_slot_voucher(session)
    assert not consume_arcade_slot_voucher(session)


def test_cli_slots_honors_arcade_voucher_without_charging(monkeypatch):
    from mandalay_bay.activities import slots
    from mandalay_bay.stakes import get_tier

    class UI(ScriptUI):
        def menu_choice(self, *args, **kwargs):
            return 1

        def prompt_int(self, *args, **kwargs):
            return 5

        def prompt_yes_no(self, *args, **kwargs):
            return False

    session = PlayerSession(wallet=ChipWallet(balance=100))
    session.web_only_state = {"rpg": {"flags": {"arcade_slot_voucher": True}}}
    machine = slots.MACHINES["fortune"]
    lemon = next(s for s in machine.symbols if s.name == "lemon")
    monkeypatch.setattr(slots, "pick_stake_tier", lambda *a, **k: get_tier("penny"))
    monkeypatch.setattr(slots.SlotsActivity, "_pick_catalog", lambda *a: "main_floor")
    monkeypatch.setattr(slots, "_spin_reels", lambda _: [lemon] * 3)
    monkeypatch.setattr(slots, "spin_pause", lambda _: None)
    monkeypatch.setattr(slots, "animate_reel_tease", lambda *a: None)
    slots.SlotsActivity().run(session, UI())
    assert session.wallet.balance == 100
    assert session.activity_stats["slots"].net_winnings == 0
    assert not consume_arcade_slot_voucher(session)


def test_mixed_slot_combos_are_visible_in_paytable():
    from mandalay_bay.activities.slots import MACHINES, format_paytable, _payout

    machine = MACHINES["tiger_and_dragon"]
    reels = [next(s for s in machine.symbols if s.name == name)
             for name in ("tiger", "tiger", "dragon")]
    payout, reason = _payout(reels, 2, machine)
    assert payout == 180 and "combo" in reason
    assert "tiger / tiger / dragon" in format_paytable(machine)


def test_dining_gifts_are_included_in_recorded_session_net():
    from mandalay_bay.dining import create_sitting, order_and_consume, resolve_encounter, settle_sitting

    session = PlayerSession(wallet=ChipWallet(balance=1000))
    sitting = create_sitting("stripsteak")
    order_and_consume(session, sitting, "ss_fries", rng=lambda: 1)
    # Use a small synthetic encounter so the ledger assertion is independent
    # of catalog wording and encounter RNG.
    sitting.pending_encounter = {"id": "test_gift", "title": "Gift", "choices": [
        {"id": "accept", "label": "Accept", "effect": {"chips": 50}}]}
    assert resolve_encounter(session, sitting, "accept").ok
    settle_sitting(session, sitting, tip_percent=0)
    assert session.activity_stats["dining"].net_winnings == session.wallet.balance - 1000 == -15, "a gift is capped at a fifth of the bill"
    settle_sitting(session, sitting, tip_percent=0)
    assert session.activity_stats["dining"].net_winnings == -15


def test_cli_slots_interrupt_during_reveal_keeps_the_spin_outcome(monkeypatch):
    """Ctrl+C while the reels are still animating must not void a settled spin."""
    from mandalay_bay.activities import slots
    from mandalay_bay.stakes import get_tier

    class UI(ScriptUI):
        def menu_choice(self, *args, **kwargs):
            return 1

        def prompt_int(self, *args, **kwargs):
            return 5

        def prompt_yes_no(self, *args, **kwargs):
            return False

    machine = slots.MACHINES["fortune"]
    monkeypatch.setattr(slots, "pick_stake_tier", lambda *a, **k: get_tier("penny"))
    monkeypatch.setattr(slots.SlotsActivity, "_pick_catalog", lambda *a: "main_floor")
    monkeypatch.setattr(slots, "_spin_reels", lambda _: list(machine.symbols[:3]))
    monkeypatch.setattr(slots, "_payout", lambda *a, **k: (50, "test win"))

    def interrupted(*args, **kwargs):
        raise KeyboardInterrupt

    monkeypatch.setattr(slots, "animate_reel_tease", interrupted)
    session = PlayerSession(wallet=ChipWallet(balance=100))
    with pytest.raises(KeyboardInterrupt):
        slots.SlotsActivity().run(session, UI())
    assert session.wallet.balance == 145  # 100 - 5 stake + 50 win
