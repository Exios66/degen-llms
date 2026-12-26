"""Arcade Alley catalog, tickets, CLI play, and floor registration."""

import json
import shutil
import subprocess
from pathlib import Path

import pytest

from mandalay_bay.activities.registry import ACTIVITIES_BY_ID, FLOOR_ORDER
from mandalay_bay.activities.arcade import ArcadeActivity, _apply_redeem_flag
from mandalay_bay.arcade_catalog import (
    ARCADE_GAMES,
    CABINETS,
    GAME_BY_ID,
    REDEEM_OFFERS,
    payout_from_mult,
    run_prize,
    tickets_from_score,
)
from mandalay_bay.arcade_state import ArcadeState, ensure_arcade
from mandalay_bay.saves import SaveLibrary
from mandalay_bay.session import PlayerSession


def test_arcade_floor_registered() -> None:
    assert "Arcade Alley" in FLOOR_ORDER
    assert "arcade" in ACTIVITIES_BY_ID
    assert ACTIVITIES_BY_ID["arcade"].info.floor == "Arcade Alley"
    assert ACTIVITIES_BY_ID["arcade"].info.min_bet == 5


def test_arcade_cabinets_listed() -> None:
    assert len(CABINETS) == 4
    assert len(ARCADE_GAMES) == 4
    names = {c[0] for c in CABINETS}
    assert "Strip Cross" in names
    assert "Showgirl Beat" in names


def test_arcade_activity_is_playable() -> None:
    assert isinstance(ACTIVITIES_BY_ID["arcade"], ArcadeActivity)
    assert hasattr(ACTIVITIES_BY_ID["arcade"], "_play_loop")


def test_ticket_math() -> None:
    assert tickets_from_score(250) == 2
    assert tickets_from_score(250, cleared=True) == 4
    assert tickets_from_score(-40) == 0
    assert tickets_from_score(99_999, cleared=True, cap=10) == 10
    assert payout_from_mult(10, 0.25) == 2
    assert payout_from_mult(10, 9) == 5, "no run gives back more than half the coin"
    assert payout_from_mult(10, -1) == 0


def test_no_run_is_worth_its_coin_even_at_the_best_ticket_rate() -> None:
    best_rate = max(o.amount / o.cost_tickets for o in REDEEM_OFFERS if o.kind == "chips")
    for game in ARCADE_GAMES:
        assert run_prize(game, 0) == (0, 0)
        assert run_prize(game, game.par) == run_prize(game, game.par * 100, cleared=True) == (game.cost, game.cost // 2)
        worth = game.cost * best_rate + game.cost // 2
        assert worth < game.cost, f"{game.id} is worth {worth:.2f} chips for {game.cost}"


@pytest.mark.skipif(shutil.which("node") is None, reason="node is not installed")
def test_catalog_and_prizes_match_the_web_cabinets() -> None:
    script = """
const { ARCADE_GAMES, REDEEM_OFFERS, runPrize } = await import(process.argv[1]);
const at = (g) => [0, 1, 0.13, 0.499, 0.5, 0.77, 0.999, 1, 6].map((x) => Math.round(g.par * x));
process.stdout.write(JSON.stringify({
  games: ARCADE_GAMES.map((g) => [g.id, g.title, g.classic, g.cost, g.par]),
  offers: REDEEM_OFFERS.map((o) => [o.id, o.label, o.costTickets, o.kind, o.amount ?? 0, o.flag ?? null, Boolean(o.keepsake)]),
  prizes: ARCADE_GAMES.flatMap((g) => at(g).flatMap((score) => [false, true].map((cleared) => {
    const p = runPrize(g, { score, cleared });
    return [g.id, score, cleared, p.tickets, p.payout];
  }))),
}));
"""
    catalog = (Path(__file__).resolve().parents[1] / "docs" / "js" / "arcade" / "catalog.js").as_uri()
    out = subprocess.run(
        ["node", "--experimental-default-type=module", "--input-type=module", "-e", script, catalog],
        capture_output=True, text=True, check=True, timeout=30,
    ).stdout
    web = json.loads(out)
    assert web["games"] == [[g.id, g.title, g.classic, g.cost, g.par] for g in ARCADE_GAMES]
    assert web["offers"] == [[o.id, o.label, o.cost_tickets, o.kind, o.amount, o.flag, o.keepsake] for o in REDEEM_OFFERS]
    for game_id, score, cleared, tickets, payout in web["prizes"]:
        assert run_prize(GAME_BY_ID[game_id], score, cleared=cleared) == (tickets, payout), (game_id, score, cleared)


def test_cabinet_costs_within_plan_range() -> None:
    for _name, cost, _blurb in CABINETS:
        assert 5 <= cost <= 25


def test_arcade_state_round_trip() -> None:
    session = PlayerSession()
    state = ensure_arcade(session)
    state.record_play("strip_cross", 420, 4)
    state.flags["arcade_slot_voucher"] = True
    session.arcade = state
    restored = ArcadeState.from_dict(state.to_dict())
    assert restored.tickets == 4
    assert restored.high_scores["strip_cross"] == 420
    assert restored.flags["arcade_slot_voucher"] is True


def test_a_cli_save_keeps_the_web_scoreboards_and_grades() -> None:
    web = {
        "tickets": 7, "lifetimePlays": 3, "highScores": {"showgirl_beat": 5200},
        "scoreboards": {"showgirl_beat": [{"name": "Jordan", "score": 5200, "level": 2, "at": 1}]},
        "grades": {"feathers:1": "A"}, "flags": {"arcade_keepsake_token": True},
    }
    state = ArcadeState.from_dict(web)
    assert state.to_dict() == web
    assert state.record_play("showgirl_beat", 900, 2, name="Jordan") is False
    assert state.record_play("showgirl_beat", 6100, 15, name="Jordan") is True
    assert [row["score"] for row in state.to_dict()["scoreboards"]["showgirl_beat"]] == [6100, 5200, 900]
    assert state.high_scores["showgirl_beat"] == 6100
    for score in range(1, 30):
        state.record_play("strip_cross", score, 0)
    assert [row["score"] for row in state.scoreboards["strip_cross"]] == list(range(29, 19, -1))


def test_arcade_redeem_chips() -> None:
    state = ArcadeState(tickets=130)
    result = state.redeem("chips_50")
    assert result["ok"] is True
    assert result["chips"] == 50
    assert state.tickets == 5
    assert state.redeem("chips_50")["ok"] is False
    assert state.tickets == 5


def test_a_keepsake_is_bought_once() -> None:
    state = ArcadeState(tickets=100)
    assert state.redeem("keepsake_token")["ok"] is True
    assert state.flags["arcade_keepsake_token"] is True
    assert state.redeem("keepsake_token") == {"ok": False, "message": "You already have that one."}
    assert state.tickets == 70


def test_a_cli_run_moves_the_wallet_by_the_coin_and_its_prize(monkeypatch) -> None:
    from mandalay_bay.activities import arcade
    from mandalay_bay.arcade_games import ArcadeRun
    from mandalay_bay.chips import ChipWallet

    class UI:
        def __getattr__(self, _name):
            return lambda *args, **kwargs: None

        def menu_choice(self, *args, **kwargs):
            return 2

    monkeypatch.setattr(arcade, "run_cabinet", lambda *_: ArcadeRun(2_600, 2, True))
    session = PlayerSession(wallet=ChipWallet(balance=100))
    state = ensure_arcade(session)
    assert ArcadeActivity()._play_loop(session, UI(), state) == (-8, 1)
    assert session.wallet.balance == 92
    assert (state.tickets, state.high_scores["neon_invaders"]) == (7, 2_600)


def test_arcade_welcome_refill_updates_rewards_and_stays_loadable(tmp_path: Path) -> None:
    library = SaveLibrary(save_dir=tmp_path / "saves")
    session = library.create_session(1, player_name="Tester")
    session.rewards.lifetime_wagered = 20_000
    session.rewards.redeemed_comps.append("welcome_drink")

    _apply_redeem_flag(session, "arcade_drink_refill")

    assert "welcome_drink" in session.rewards.unlocked_comps
    assert "welcome_drink" not in session.rewards.redeemed_comps
    assert session.web_only_state["rpg"]["flags"]["has_welcome_drink_comp"] is True

    library.save_slot(session)
    loaded = library.load_slot(1)

    assert loaded is not None
    assert loaded.rewards.lifetime_wagered == 20_000
    assert "welcome_drink" in loaded.rewards.unlocked_comps
    assert loaded.web_only_state["rpg"]["flags"]["has_welcome_drink_comp"] is True
