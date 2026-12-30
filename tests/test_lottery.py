import itertools
import math

import pytest

from mandalay_bay.lottery import (
    JACKPOT_CAP,
    JACKPOT_POOL,
    JACKPOT_START,
    MEGA_BALL_MAX,
    MEGA_POWERBALL_MAX,
    PRINT_RUN,
    SCRATCH_PRIZES,
    TICKET_ORDER,
    TICKET_TYPES,
    TicketResult,
    current_jackpot,
    is_jackpot,
    mega_prize,
    parse_pick_input,
    plays_for,
    read_scratch_ticket,
    resolve_mega,
    resolve_pick3,
    resolve_scratcher,
    roll_jackpot,
    scaled_ticket_price,
    score_digits,
    score_mega,
    scratch_prize,
    validate_mega_picks,
)
from mandalay_bay.session import PlayerSession
from mandalay_bay.stakes import STAKE_TIERS


def test_ticket_catalog_has_core_and_premium_products() -> None:
    core = {"pick3", "pick4", "mega", "scratch_gold", "scratch_wild"}
    premium = {
        "pick3_high",
        "pick4_high",
        "mega_high",
        "mega_salon",
        "scratch_platinum",
        "scratch_diamond",
    }
    assert core | premium <= set(TICKET_TYPES)
    assert set(TICKET_ORDER) == set(TICKET_TYPES)


def test_mega_ranges_and_multiples() -> None:
    mega = TICKET_TYPES["mega"]
    assert mega["ball_max"] == MEGA_BALL_MAX == 70
    assert mega["mega_max"] == MEGA_POWERBALL_MAX == 25
    assert TICKET_TYPES["mega_salon"]["prize_mult"] == 100


def test_parse_pick_input() -> None:
    assert parse_pick_input("7-4-2", 3) == [7, 4, 2]
    assert parse_pick_input("12", 3) is None


def test_validate_mega_picks() -> None:
    assert validate_mega_picks([1, 2, 3, 4, 5], 10) is None
    assert validate_mega_picks([1, 2, 3, 4, 5], 0) is not None
    assert validate_mega_picks([1, 2, 3, 4, 71], 10) is not None
    assert validate_mega_picks([1, 2, 3, 4, 4], 10) is not None


def test_scaled_ticket_price_follows_stake_tier() -> None:
    assert scaled_ticket_price(5, "penny") == 5
    assert scaled_ticket_price(5, "high_limit") == 20
    assert scaled_ticket_price(5, "no_limit") == 75


def test_pick3_returns_ticket_result() -> None:
    result = resolve_pick3([1, 2, 3], price=2)
    assert result.ticket_id == "pick3"
    assert result.price == 2
    assert len(result.draw) == 3
    assert result.win >= 0


def test_high_limit_pick_uses_ticket_id() -> None:
    result = resolve_pick3([1, 2, 3], price=25, ticket_id="pick3_high")
    assert result.ticket_id == "pick3_high"
    assert result.name == TICKET_TYPES["pick3_high"]["name"]


def test_resolve_mega_draw_in_corrected_range() -> None:
    result = resolve_mega([1, 2, 3, 4, 5], 7, price=5)
    assert result.ticket_id == "mega"
    assert len(result.draw) == 6
    assert all(1 <= n <= 70 for n in result.draw[:5])
    assert 1 <= result.draw[5] <= 25


def test_scratcher_returns_result() -> None:
    result = resolve_scratcher("scratch_gold")
    assert result.ticket_id == "scratch_gold"
    assert result.price == 5
    assert isinstance(result.reason, str)


def test_premium_scratcher_catalog() -> None:
    result = resolve_scratcher("scratch_diamond", tier_id="penny")
    assert result.ticket_id == "scratch_diamond"
    assert result.price == 250


@pytest.mark.parametrize(
    "ticket_id,picks",
    [("pick3", p) for p in ("123", "112", "111")] + [("pick4", p) for p in ("1234", "1123", "1122", "1112", "1111")],
)
def test_digit_games_return_60_to_75_percent_over_every_draw(ticket_id: str, picks: str) -> None:
    digits = [int(d) for d in picks]
    draws = [list(d) for d in itertools.product(range(10), repeat=len(digits))]
    for play in plays_for(digits):
        paid = sum(score_digits(digits, draw, 2, ticket_id=ticket_id, play=play).win for draw in draws)
        assert 0.60 <= paid / (2 * len(draws)) <= 0.75, play


def test_digits_that_cannot_be_reordered_are_only_played_straight() -> None:
    assert plays_for([7, 7, 7]) == ["straight"]
    assert plays_for([7, 7, 8]) == ["straight", "box", "split"]


def test_box_and_split_pay_the_orders_they_cover() -> None:
    straight = score_digits([1, 2, 3], [3, 2, 1], 2, ticket_id="pick3")
    box = score_digits([1, 2, 3], [3, 2, 1], 2, ticket_id="pick3", play="box")
    split = score_digits([1, 2, 3], [1, 2, 3], 2, ticket_id="pick3", play="split")
    assert (straight.win, box.win, split.win) == (0, 232, 816)


@pytest.mark.parametrize("ticket_id", ["mega", "mega_high", "mega_salon"])
@pytest.mark.parametrize("jackpot", [JACKPOT_START, JACKPOT_CAP])
def test_mega_returns_60_to_75_percent_over_every_match(ticket_id: str, jackpot: int) -> None:
    """Every one of the 302,575,350 tickets, counted by how many numbers they match."""
    price = TICKET_TYPES[ticket_id]["price"]
    combinations = paid = 0
    for matched in range(6):
        for mega_hit, balls in ((True, 1), (False, MEGA_POWERBALL_MAX - 1)):
            count = math.comb(5, matched) * math.comb(MEGA_BALL_MAX - 5, 5 - matched) * balls
            combinations += count
            paid += count * mega_prize(ticket_id, price, matched, mega_hit, jackpot)
    assert combinations == 302_575_350
    assert 0.60 <= paid / (combinations * price) <= 0.75


@pytest.mark.parametrize("ticket_id", list(SCRATCH_PRIZES))
def test_scratch_games_return_60_to_75_percent_over_the_print_run(ticket_id: str) -> None:
    rows = SCRATCH_PRIZES[ticket_id]
    paid = sum(scratch_prize(rows, roll) for roll in range(PRINT_RUN))
    assert paid == sum(count * multiple for count, multiple in rows)
    assert 0.60 <= paid / PRINT_RUN <= 0.75


@pytest.mark.parametrize("ticket_id", list(SCRATCH_PRIZES))
def test_a_scratched_ticket_shows_exactly_what_it_pays(ticket_id: str) -> None:
    for _ in range(1500):
        ticket = resolve_scratcher(ticket_id, price=20)
        assert read_scratch_ticket(ticket.layout) * 20 == ticket.win


@pytest.mark.parametrize("multiple", [m for _, m in SCRATCH_PRIZES["scratch_diamond"]])
def test_every_prize_can_be_printed(monkeypatch, multiple: int) -> None:
    import mandalay_bay.lottery as module

    for ticket_id, rows in SCRATCH_PRIZES.items():
        prize = multiple if multiple in dict((m, c) for c, m in rows) else rows[0][1]
        monkeypatch.setattr(module, "scratch_prize", lambda rows, prize=prize: prize)
        ticket = resolve_scratcher(ticket_id, price=5)
        assert ticket.win == prize * 5 == read_scratch_ticket(ticket.layout) * 5


def test_stake_tiers_scale_price_and_prizes_together() -> None:
    for tier_id in STAKE_TIERS:
        price = scaled_ticket_price(5, tier_id)
        factor = price // 5
        assert mega_prize("mega", price, 3, False) == 100 * factor
        assert mega_prize("mega", price, 5, True, JACKPOT_CAP) == JACKPOT_CAP * factor
        assert score_digits([1, 2, 3], [1, 2, 3], scaled_ticket_price(2, tier_id), ticket_id="pick3").win == 1400 * factor
        ticket = resolve_scratcher("scratch_gold", tier_id=tier_id)
        assert ticket.price == price and ticket.win % price == 0


def test_jackpot_grows_between_its_floor_and_cap_and_resets_when_won() -> None:
    session = PlayerSession()
    assert current_jackpot(session) == JACKPOT_START
    seen = [roll_jackpot(session, won=False) for _ in range(500)]
    assert all(JACKPOT_START <= j <= JACKPOT_CAP for j in seen) and max(seen) > JACKPOT_START
    session.progressive_pools[JACKPOT_POOL] = JACKPOT_CAP
    assert roll_jackpot(session, won=True) == JACKPOT_START


def test_jackpot_is_recognised_whatever_order_the_balls_fall_in() -> None:
    hit = score_mega([1, 2, 3, 4, 5], 7, ([5, 3, 1, 2, 4], 7), 5, ticket_id="mega")
    assert is_jackpot(hit) and hit.win == JACKPOT_START
    assert not is_jackpot(score_mega([1, 2, 3, 4, 5], 7, ([5, 3, 1, 2, 4], 8), 5, ticket_id="mega"))
    assert not is_jackpot(TicketResult("pick3", "Strip Pick 3", 2, [1, 2, 3], [1, 2, 3], 1400, ""))
