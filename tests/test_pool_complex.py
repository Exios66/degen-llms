"""Tests for Mandalay Bay Pool Complex expansion."""

from __future__ import annotations

from mandalay_bay.chips import ChipWallet
from mandalay_bay.pool_complex import (
    POOL_EVENTS,
    POOL_PRICES,
    RAVE_ROUNDS,
    RAVE_TIPS,
    RING_AIM,
    RING_TARGETS,
    SWELLS,
    book_cabana,
    cabana_price,
    cabana_service,
    cabana_today,
    ensure_pool_complex,
    enter_beach_club,
    enter_zone,
    finish_wave,
    photograph_shark,
    play_catch_wave,
    play_ring_toss,
    rave_sequence,
    ring_chance,
    soak_hot_tub,
    start_rave_dance,
    start_wave,
    submit_rave_move,
)
from mandalay_bay.saves import session_from_dict, session_to_dict
from mandalay_bay.session import PlayerSession


def _session(balance: int = 5000) -> PlayerSession:
    return PlayerSession(wallet=ChipWallet(balance=balance))


def _dance_all_rounds(session: PlayerSession):
    result = None
    while rave_sequence(session):
        for move in rave_sequence(session):
            result = submit_rave_move(session, move)
    return result


def test_enter_zone_tracks_visit() -> None:
    session = _session()
    res = enter_zone(session, "wave_pool")
    assert res.ok is True
    pc = ensure_pool_complex(session)
    assert "wave_pool" in pc.visited_zones
    assert "first_splash" in pc.unlocked_events


def test_shark_photo_quest() -> None:
    session = _session()
    for species_id in ("sand_tiger", "green_sea_turtle", "sawfish", "golden_ray", "jellyfish"):
        photograph_shark(session, species_id)
    pc = ensure_pool_complex(session)
    assert len(pc.shark_photos) == 5
    assert "reef_photographer" in pc.unlocked_events


def test_steve_reef_rumor_unlock() -> None:
    session = _session()
    enter_zone(session, "shark_reef")
    soak_hot_tub(session, "gossip")
    pc = ensure_pool_complex(session)
    assert "steve_at_the_reef" in pc.unlocked_events


def test_beach_club_cover_charge() -> None:
    session = _session()
    before = session.wallet.balance
    res = enter_beach_club(session)
    assert res.ok is True
    assert session.wallet.balance == before - 75
    pc = ensure_pool_complex(session)
    assert "beach_club_initiate" in pc.unlocked_events


def test_rave_dance_sequence() -> None:
    session = _session()
    start_rave_dance(session)
    _dance_all_rounds(session)
    pc = ensure_pool_complex(session)
    assert pc.flags.get("rave_danced") is True
    assert "rave_til_dawn" in pc.unlocked_events


def test_cabana_booking() -> None:
    session = _session()
    res = book_cabana(session)
    assert res.ok is True
    assert ensure_pool_complex(session).flags.get("cabana_booked") is True


def test_pool_complex_save_roundtrip() -> None:
    session = _session()
    enter_zone(session, "wave_pool")
    play_catch_wave(session, 0)
    data = session_to_dict(session)
    assert "pool_complex" in data
    loaded = session_from_dict(data)
    pc = ensure_pool_complex(loaded)
    assert "wave_pool" in pc.visited_zones


def test_all_zones_unlock_eleven_acres() -> None:
    session = _session(10000)
    for zone_id in ("wave_pool", "hot_tubs", "cabanas", "shark_reef", "beach_club", "beach_rave"):
        enter_zone(session, zone_id)
    book_cabana(session)
    enter_beach_club(session)
    start_rave_dance(session)
    _dance_all_rounds(session)
    pc = ensure_pool_complex(session)
    assert "eleven_acres" in pc.unlocked_events
    assert len(POOL_EVENTS) >= 8


def test_no_pool_game_pays_a_perfect_player_more_than_it_costs() -> None:
    wave = sum(s["chance"] * s["perfect"] for s in SWELLS) / POOL_PRICES["wave"]
    rave = sum(t["chance"] * t["pays"] for t in RAVE_TIPS) / POOL_PRICES["rave"]
    rings = [ring_chance(i) * t["pays"] for i, t in enumerate(RING_TARGETS)]
    for share in (wave, rave, *rings):
        assert 0.8 < share < 0.97
    assert max(RING_AIM.values()) == 1
    assert abs(sum(s["chance"] for s in SWELLS) - 1) < 1e-9
    assert abs(sum(t["chance"] for t in RAVE_TIPS) - 1) < 1e-9


def test_a_paid_wave_is_owed_until_it_is_ridden() -> None:
    session = _session(100)
    start_wave(session)
    start_wave(session)
    assert session.wallet.balance == 80
    loaded = session_from_dict(session_to_dict(session))
    before = loaded.wallet.balance
    res = finish_wave(loaded, "perfect")
    assert res.won and loaded.wallet.balance == before + res.payout
    assert not finish_wave(loaded, "perfect").ok


def test_ring_toss_pays_the_listed_return(monkeypatch) -> None:
    from mandalay_bay import pool_complex

    for index, target in enumerate(RING_TARGETS):
        session = _session(100)
        monkeypatch.setattr(pool_complex.SECURE_RANDOM, "random", lambda: 0.0)
        assert play_ring_toss(session, 10, index).payout == 10 * target["pays"]
        monkeypatch.setattr(pool_complex.SECURE_RANDOM, "random", lambda t=target: t["chance"])
        assert not play_ring_toss(session, 10, index).won


def test_missing_a_rave_move_pays_only_the_rounds_done() -> None:
    session = _session(100)
    start_rave_dance(session)
    for move in rave_sequence(session):
        submit_rave_move(session, move)
    pc = ensure_pool_complex(session)
    res = submit_rave_move(session, (pc.rave_moves[0] + 1) % 4)
    assert res.over and res.payout == 10
    assert session.wallet.balance == 100 - 40 + 10
    assert len(RAVE_ROUNDS) == 3 and not pc.flags.get("rave_danced")


def test_cabana_is_a_day_rental_and_cheaper_for_pearl(monkeypatch) -> None:
    from mandalay_bay import pool_complex
    from mandalay_bay.rewards import ensure_rewards

    session = _session()
    assert not cabana_service(session, "nap").ok
    book_cabana(session)
    book_cabana(session)
    assert session.wallet.balance == 4800
    today = pool_complex._today(session)
    monkeypatch.setattr(pool_complex, "_today", lambda _session: today + 1)
    assert not cabana_today(session)
    ensure_rewards(session)
    session.rewards.lifetime_wagered = 10_000
    assert cabana_price(session) == 160
