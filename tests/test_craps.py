"""Craps rules, and the edge of every bet by exact enumeration of the 36 rolls."""

from __future__ import annotations

from fractions import Fraction
from itertools import product
from types import SimpleNamespace

import pytest

from mandalay_bay.craps import BETS, POINTS, CrapsTable, DiceRoll, vig_on

ROLLS = [DiceRoll(a, b) for a, b in product(range(1, 7), repeat=2)]


def play(bets: dict[str, int], *rolls: tuple[int, int], point: int | None = None, **state):
    table = CrapsTable(point=point, bets=dict(bets), **state)
    outcomes = [table.settle(DiceRoll(*roll)) for roll in rolls]
    return table, outcomes


def expected_profit(bet_id: str, stake: int, point: int | None, bets: dict[str, int] | None = None) -> Fraction:
    """Mean profit until the bet is decided, solving out the rolls that change nothing."""
    before = CrapsTable(point=point, bets=dict(bets or {bet_id: stake}))
    decided = Fraction(0)
    waiting = 0
    for roll in ROLLS:
        table = CrapsTable(point=before.point, bets=dict(before.bets))
        outcome = table.settle(roll)
        event = next((e for e in outcome.events if e.id == bet_id), None)
        if event and event.result == "move":
            decided += expected_profit(event.to, stake, table.point or 4)
        elif event:
            decided += event.profit
        elif bet_id in ("pass", "dont") and table.point != before.point:
            decided += expected_profit(bet_id, stake, table.point)
        else:
            waiting += 1
    return decided / (36 - waiting)


def test_pass_line_natural_seven_wins() -> None:
    table, [outcome] = play({"pass": 10}, (3, 4))
    assert outcome.credited == 20 and outcome.net == 10
    assert not table.bets and table.point is None and not outcome.seven_out


def test_pass_line_establishes_point_then_wins_on_it() -> None:
    table, [first, second] = play({"pass": 25}, (2, 4), (3, 3))
    assert first.events == () and first.credited == 0 and first.point == 6
    assert second.point_made and second.credited == 50
    assert table.point is None and not table.bets


def test_dont_pass_wins_on_seven_out_loses_to_the_point_and_pushes_on_twelve() -> None:
    assert play({"dont": 10}, (2, 4), (3, 4))[1][1].credited == 20
    assert play({"dont": 10}, (3, 5), (4, 4))[1][1].net == -10
    [push] = play({"dont": 10}, (6, 6))[1]
    assert push.credited == 10 and push.net == 0


@pytest.mark.parametrize(("roll", "back"), [((1, 1), 30), ((6, 6), 40), ((1, 2), 20), ((5, 6), 20), ((2, 3), 0), ((3, 4), 0)])
def test_field_pays_double_on_two_and_triple_on_twelve(roll, back) -> None:
    assert play({"field": 10}, roll)[1][0].credited == back


def test_one_roll_props_pay_and_always_come_down() -> None:
    for roll in ROLLS:
        bets = {b: BETS[b].unit * 5 for b, bet in BETS.items() if bet.kind == "one_roll"}
        table, [outcome] = play(bets, (roll.die1, roll.die2))
        assert not table.bets and len(outcome.events) == len(bets)
    assert play({"any_craps": 5}, (1, 1))[1][0].credited == 40
    assert play({"horn": 4}, (5, 6))[1][0].net == 15 - 3
    assert play({"horn": 4}, (1, 1))[1][0].net == 30 - 3
    assert play({"c_and_e": 2}, (1, 2))[1][0].net == 7 - 1


def test_hardways_ignore_other_totals_and_lose_the_easy_way() -> None:
    table, [outcome] = play({"hard_8": 5}, (1, 2))
    assert table.bets == {"hard_8": 5} and not outcome.events
    assert play({"hard_8": 5}, (4, 4))[1][0].credited == 50
    assert play({"hard_8": 5}, (3, 5))[1][0].net == -5
    assert play({"hard_8": 5}, (3, 4))[1][0].net == -5


def test_come_bet_travels_and_rides_to_its_own_number() -> None:
    table, [moved, won] = play({"come": 10}, (4, 5), (3, 6), point=6)
    assert moved.events[0].to == "come_9" and moved.credited == 0
    assert won.credited == 20 and table.point == 6 and not table.bets


def test_repeating_a_come_number_pays_the_old_bet_and_moves_the_new_one() -> None:
    table, [outcome] = play({"come_9": 10, "come": 15}, (4, 5), point=6)
    assert outcome.credited == 20 and table.bets == {"come_9": 15}


def test_come_odds_are_off_on_the_come_out_but_the_flat_bet_is_not() -> None:
    [seven] = play({"come_9": 10, "come_odds_9": 20}, (3, 4))[1]
    assert seven.net == -10 and seven.credited == 20
    [nine] = play({"come_9": 10, "come_odds_9": 20}, (4, 5))[1]
    assert nine.net == 10 and nine.credited == 40
    [working] = play({"come_9": 10, "come_odds_9": 20}, (4, 5), numbers_work=True)[1]
    assert working.net == 10 + 30


def test_place_bets_sleep_through_the_come_out_and_stay_up_after_a_win() -> None:
    table, [outcome] = play({"place_6": 12}, (3, 4))
    assert table.bets == {"place_6": 12} and not outcome.events
    table, [outcome] = play({"place_6": 12}, (2, 4), point=8)
    assert table.bets == {"place_6": 12} and outcome.credited == 14
    table, [outcome] = play({"place_6": 12}, (3, 4), point=8)
    assert not table.bets and outcome.net == -12


@pytest.mark.parametrize(("bet_id", "stake", "win"), [
    ("place_4", 5, 9), ("place_5", 5, 7), ("place_6", 6, 7), ("place_8", 6, 7), ("place_9", 5, 7), ("place_10", 5, 9),
    ("buy_4", 20, 39), ("buy_5", 20, 29), ("buy_6", 20, 23), ("buy_10", 100, 195),
])
def test_number_bets_pay_the_posted_odds(bet_id, stake, win) -> None:
    number = BETS[bet_id].number
    low = max(1, number - 6)
    assert play({bet_id: stake}, (low, number - low), point=5 if number != 5 else 6)[1][0].credited == win


@pytest.mark.parametrize(("number", "stake", "win"), [(4, 40, 19), (5, 30, 19), (6, 24, 19), (8, 24, 19), (9, 30, 19), (10, 200, 95)])
def test_lay_bets_win_on_seven_less_five_percent(number, stake, win) -> None:
    assert play({f"lay_{number}": stake}, (3, 4))[1][0].net == win


def test_vig_rounds_down_to_whole_chips_but_is_never_free() -> None:
    assert [vig_on(n) for n in (5, 20, 25, 40, 100)] == [1, 1, 1, 2, 5]


def test_odds_limits_follow_three_four_five_and_need_a_bet_to_back() -> None:
    for point, multiple in {4: 3, 5: 4, 6: 5, 8: 5, 9: 4, 10: 3}.items():
        table = CrapsTable(point=point, bets={"pass": 10, "dont": 10})
        assert table.max_odds("pass_odds") == 10 * multiple
        assert table.max_odds("dont_odds") == 60
        assert table.problem("pass_odds", 10 * multiple) is None
        assert "up to" in table.problem("pass_odds", 10 * multiple + 1)
    assert "Odds need" in CrapsTable(point=6).problem("pass_odds", 10)
    assert "once a point is on" in CrapsTable(bets={"pass": 10}).problem("pass_odds", 10)


def test_bets_open_and_close_with_the_puck() -> None:
    come_out, on = CrapsTable(), CrapsTable(point=6)
    assert come_out.problem("pass", 5) is None and come_out.problem("come", 5)
    assert on.problem("pass", 5) and on.problem("come", 5) is None
    assert on.problem("come_6", 5)
    assert come_out.problem("pass", 5, min_bet=10)
    assert come_out.problem("horn", 5) and come_out.problem("horn", 8) is None
    assert come_out.problem("pass", 60, balance=50) == "You do not have the chips for that."
    for bad in (0, -5, 5.5, True, "5"):
        assert come_out.problem("pass", bad) == "Bets are whole chips."


def test_odds_carry_no_edge_at_any_point() -> None:
    for point in POINTS:
        assert expected_profit("pass_odds", 30, point, {"pass": 30, "pass_odds": 30}) == 0
        assert expected_profit("dont_odds", 30, point, {"dont": 30, "dont_odds": 30}) == 0


@pytest.mark.parametrize(("bet_id", "stake", "point", "edge"), [
    ("pass", 1, None, Fraction(7, 495)), ("dont", 1, None, Fraction(3, 220)),
    ("come", 1, 6, Fraction(7, 495)), ("dont_come", 1, 6, Fraction(3, 220)),
    ("field", 1, None, Fraction(1, 36)), ("any_seven", 1, None, Fraction(1, 6)), ("any_craps", 1, None, Fraction(1, 9)),
    ("aces", 1, None, Fraction(5, 36)), ("boxcars", 1, None, Fraction(5, 36)),
    ("ace_deuce", 1, None, Fraction(1, 9)), ("yo", 1, None, Fraction(1, 9)),
    ("horn", 4, None, Fraction(1, 8)), ("c_and_e", 2, None, Fraction(1, 9)),
    ("hard_4", 1, None, Fraction(1, 9)), ("hard_10", 1, None, Fraction(1, 9)),
    ("hard_6", 1, None, Fraction(1, 11)), ("hard_8", 1, None, Fraction(1, 11)),
    ("place_4", 5, 6, Fraction(1, 15)), ("place_5", 5, 6, Fraction(1, 25)), ("place_6", 6, 5, Fraction(1, 66)),
    ("place_8", 6, 5, Fraction(1, 66)), ("place_9", 5, 6, Fraction(1, 25)), ("place_10", 5, 6, Fraction(1, 15)),
    ("buy_4", 20, 6, Fraction(1, 60)), ("buy_5", 20, 6, Fraction(1, 50)), ("buy_6", 20, 5, Fraction(1, 44)),
    ("lay_4", 40, 6, Fraction(1, 60)), ("lay_5", 30, 6, Fraction(1, 50)), ("lay_6", 24, 5, Fraction(1, 44)),
])
def test_house_edge_by_enumeration(bet_id, stake, point, edge) -> None:
    assert -expected_profit(bet_id, stake, point) / stake == edge


def test_cli_player_cannot_walk_away_from_a_come_bet(monkeypatch) -> None:
    """Refunding a come bet once its number is set would hand the player an edge."""
    import mandalay_bay.activities.craps as module
    from mandalay_bay.session import PlayerSession

    table = CrapsTable(point=8, bets={"come_6": 25, "hard_4": 5})
    errors: list[str] = []
    answers = iter([0, 1, 0])
    ui = SimpleNamespace(menu_choice=lambda *_a, **_k: next(answers), error=errors.append)
    activity = module.CrapsActivity()
    assert activity._line_bet(ui, PlayerSession(), table) is True
    assert errors == ["Come bet on 6 is a contract bet. Roll until it is decided, then leave."]

    del table.bets["come_6"]
    assert activity._line_bet(ui, PlayerSession(), table) is False


def test_only_right_side_bets_with_a_number_are_contracts() -> None:
    table = CrapsTable(point=8)
    assert [bet_id for bet_id in BETS if table.locked(bet_id)] == ["pass", *(f"come_{n}" for n in (4, 5, 6, 8, 9, 10))]
    assert not CrapsTable().locked("pass")
