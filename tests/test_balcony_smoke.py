"""The balcony: who gets one, what a smoke does, and what there is to see."""

from __future__ import annotations

import time

import pytest

from mandalay_bay.balcony_smoke import (
    BALCONY_DAY_LINES,
    BALCONY_HIT_MAX,
    BALCONY_SIGHTS,
    BALCONY_VIBE_LINES,
    can_enter_balcony_smoke,
    close_balcony_sitting,
    look_at_sight,
    start_balcony_visit,
    take_balcony_hit,
)
from mandalay_bay.chips import ChipWallet
from mandalay_bay.hotel import ensure_hotel, find_reservation, use_room_key_to_door, upgrade_room
from mandalay_bay.session import PlayerSession
from mandalay_bay.world_cycle import MS_PER_GAME_DAY, ensure_world_cycle


def _suite_session() -> PlayerSession:
    session = PlayerSession(wallet=ChipWallet(balance=5000))
    session.wallet.credit(800, "blackjack", "win")
    find_reservation(session)
    use_room_key_to_door(session)
    assert upgrade_room(session, "suite").ok
    find_reservation(session)
    use_room_key_to_door(session)
    return session


def test_every_room_has_a_balcony_once_you_are_upstairs() -> None:
    session = PlayerSession()
    ensure_hotel(session)
    assert can_enter_balcony_smoke(session).ok is False
    find_reservation(session)
    use_room_key_to_door(session)
    assert session.hotel.room_type == "standard"
    assert can_enter_balcony_smoke(session).ok is True


def test_balcony_smoke_hits_and_close() -> None:
    session = _suite_session()
    assert can_enter_balcony_smoke(session).ok is True
    gate, sitting = start_balcony_visit(session)
    assert gate.ok and sitting is not None
    for _ in range(BALCONY_HIT_MAX):
        hit = take_balcony_hit(session, sitting)
        assert hit.ok
    assert sitting.hits == BALCONY_HIT_MAX
    done = take_balcony_hit(session, sitting)
    assert done.ok is False and done.done is True
    closed = close_balcony_sitting(session, sitting)
    assert closed.ok
    assert session.balcony_smoke.lifetime_hits >= BALCONY_HIT_MAX
    assert "high_roller_haze" in session.balcony_smoke.eggs


def test_seeing_every_sight_is_remembered_once() -> None:
    session = _suite_session()
    found = [look_at_sight(session, sight["id"]).egg for sight in BALCONY_SIGHTS]
    assert found == [None] * (len(BALCONY_SIGHTS) - 1) + ["whole_strip"]
    assert look_at_sight(session, BALCONY_SIGHTS[0]["id"]).egg is None
    assert not look_at_sight(session, "the_moon").ok
    assert session.balcony_smoke.eggs == ["whole_strip"]


@pytest.mark.parametrize("hour", range(4))
def test_the_words_agree_with_the_hour(hour: int) -> None:
    session = _suite_session()
    ensure_world_cycle(session).clock_anchor_ms = int(time.time() * 1000 - (hour * 0.25 + 0.05) * MS_PER_GAME_DAY)
    _, sitting = start_balcony_visit(session)
    assert take_balcony_hit(session, sitting).message in (BALCONY_DAY_LINES if hour < 2 else BALCONY_VIBE_LINES)
    assert ("off by day" in look_at_sight(session, "pyramid").message) == (hour < 2)
