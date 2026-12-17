import subprocess
import sys
from pathlib import Path
from unittest.mock import patch

import pytest

from blackjack.config import GameConfig
from blackjack.main import run_game

ROOT = Path(__file__).resolve().parents[1]


def test_rounds_mode_auto_plays_every_round_at_minimum() -> None:
    """--rounds N is a hands-off demo: min bets, no 'Play another hand?' prompt."""
    config = GameConfig(starting_bankroll=500, min_bet=10, max_bet=100, num_decks=1, num_bots=0)

    with patch("blackjack.main.Table") as mock_table_cls, patch(
        "blackjack.main.Shoe"
    ) as mock_shoe_cls, patch("blackjack.main.Display") as mock_display_cls:
        mock_shoe = mock_shoe_cls.return_value
        mock_shoe.remaining = 52
        mock_shoe.shuffle_count = 1
        mock_shoe.last_shuffle_id = None

        mock_table = mock_table_cls.from_config.return_value
        mock_human = mock_table.human.return_value
        mock_human.bankroll = 500

        from blackjack.table import RoundOutcome

        mock_table.play_round.return_value = RoundOutcome()
        mock_display = mock_display_cls.return_value
        mock_display.prompt_continue.return_value = False

        run_game(config, max_rounds=5)

    prompt_bet = mock_human._prompt_bet
    assert prompt_bet(500, config) == 10
    assert mock_human._prompt_insurance(5) is False
    assert mock_table.play_round.call_count == 5
    mock_display.prompt_continue.assert_not_called()


def test_rounds_mode_runs_without_any_input(monkeypatch, capsys) -> None:
    """End to end: a real table finishes N hands with no input at all."""
    from blackjack.main import main

    def no_input(_prompt=""):
        raise AssertionError("--rounds must not prompt")

    monkeypatch.setattr("builtins.input", no_input)
    main(["--quick", "--bots", "2", "--rounds", "6", "--no-color", "--ascii"])
    out = capsys.readouterr().out
    assert out.count("RESULTS") == 6
    assert "Completed 6 round(s)." in out


def test_ascii_flag_keeps_table_output_pure_ascii(monkeypatch, capsys) -> None:
    from blackjack.main import main

    monkeypatch.setattr("builtins.input", lambda _prompt="": "")
    main(["--quick", "--bots", "2", "--rounds", "3", "--ascii", "--no-color"])
    out = capsys.readouterr().out
    assert "Seat" in out and " - " in out
    assert out.isascii(), sorted({ch for ch in out if not ch.isascii()})


def test_action_prompt_arrow_follows_unicode_setting(monkeypatch) -> None:
    from blackjack.cards import Card, Rank, Suit
    from blackjack.display import Display
    from blackjack.hand import Hand
    from blackjack.rules import Action

    hand = Hand(cards=[Card(Rank.SIX, Suit.SPADES), Card(Rank.SIX, Suit.DIAMONDS)])
    prompts: list[str] = []

    def fake_input(prompt: str = "") -> str:
        prompts.append(prompt)
        return "s"

    monkeypatch.setattr("builtins.input", fake_input)
    for use_unicode, arrow in [(False, "->"), (True, "\u2192")]:
        prompts.clear()
        display = Display(GameConfig(use_color=False, use_unicode=use_unicode))
        assert display.prompt_action(hand, {Action.HIT, Action.STAND}, True) == Action.STAND
        assert prompts[0].endswith(f" {arrow} ")
        assert prompts[0].isascii() is not use_unicode


@pytest.mark.parametrize("module", ["blackjack", "mandalay_bay"])
def test_version_flag_prints_package_version(module) -> None:
    import importlib

    version = importlib.import_module(module).__version__
    result = subprocess.run(
        [sys.executable, "-m", module, "--version"],
        cwd=ROOT,
        capture_output=True,
        text=True,
        check=False,
    )
    assert result.returncode == 0, result.stderr
    prog = "blackjack" if module == "blackjack" else "mandalay-bay"
    assert result.stdout.strip() == f"{prog} {version}"
