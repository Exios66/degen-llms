"""Blackjack and hold'em play by the same rules in Python and in the browser."""

import json
import shutil
import subprocess
from collections import Counter
from itertools import product
from pathlib import Path

import pytest

from blackjack.bankroll import settle_hand
from blackjack.cards import RANK_VALUES, Card, Rank, Suit
from blackjack.hand import Hand
from blackjack.rules import Action
from blackjack.side_bets import SIDE_BETS
from blackjack.strategy import basic_strategy_action
from poker.bots import BOT_ROSTER, BOT_STYLES
from poker.equity import Read, card_code, estimate_equity, hand_rank, starting_percentile
from poker.holdem import BettingAction, HoldemTable
from poker.stakes import HOLDEM_BLINDS, holdem_games, suggested_game

ROOT = Path(__file__).resolve().parents[1]
needs_node = pytest.mark.skipif(shutil.which("node") is None, reason="node is not installed")
SUITS = [Suit.SPADES, Suit.HEARTS, Suit.DIAMONDS, Suit.CLUBS]
MOVES = {Action.HIT, Action.STAND, Action.DOUBLE, Action.SPLIT, Action.SURRENDER}
LEGAL_SETS = [MOVES, MOVES - {Action.SURRENDER}, MOVES - {Action.SPLIT}, {Action.HIT, Action.STAND}]
PURSES = [6, 40, 199, 1_000, 25_000, 1_000_000]


def in_browser(script: str, payload: object) -> object:
    result = subprocess.run(
        ["node", "--experimental-default-type=module", "--input-type=module", "-e",
         f"const js = (p) => import('{ROOT.as_uri()}/docs/js/' + p);\n"
         "import { readFileSync } from 'node:fs';\n"
         f"const input = JSON.parse(readFileSync(0, 'utf8'));\n{script}"],
        input=json.dumps(payload), capture_output=True, text=True, check=True, timeout=60,
    )
    return json.loads(result.stdout)


def card(rank: Rank, suit: Suit = Suit.SPADES) -> Card:
    return Card(rank, suit)


@needs_node
def test_every_basic_strategy_play_matches() -> None:
    cases = []
    ours = []
    for legal, up, h17 in product(LEGAL_SETS, Rank, (True, False)):
        names = sorted(action.name for action in legal)
        spots = [(total, False, None) for total in range(4, 21)]
        spots += [(total, True, None) for total in range(13, 21)]
        spots += [(12 if r is Rank.ACE else RANK_VALUES[r] * 2, r is Rank.ACE, r) for r in Rank]
        for total, soft, pair in spots:
            allowed = legal if pair else legal - {Action.SPLIT}
            cases.append([total, up.value, soft, pair.value if pair else None,
                          [n for n in names if pair or n != "SPLIT"], h17])
            ours.append(basic_strategy_action(
                total, card(up), is_soft=soft, is_pair=pair is not None, pair_rank=pair, legal=allowed, hits_soft_17=h17,
            ).name)
    theirs = in_browser(
        """
        const { basicStrategyAction } = await js('blackjack/strategy.js');
        const { Action } = await js('blackjack/rules.js');
        const { makeCard } = await js('blackjack/cards.js');
        const nameOf = Object.fromEntries(Object.entries(Action).map(([name, value]) => [value, name]));
        console.log(JSON.stringify(input.map(([total, up, isSoft, pairRank, legal, hitsSoft17]) => nameOf[basicStrategyAction(
          total, makeCard(up, 'spades'), { isSoft, isPair: pairRank != null, pairRank, legal: new Set(legal.map((n) => Action[n])), hitsSoft17 })])));
        """,
        cases,
    )
    assert [c for c, a, b in zip(cases, ours, theirs, strict=True) if a != b] == []


def play(total: int, up: Rank, *, soft: bool = False, pair: Rank | None = None, h17: bool = True) -> Action:
    return basic_strategy_action(
        total, card(up), is_soft=soft, is_pair=pair is not None, pair_rank=pair, legal=MOVES, hits_soft_17=h17,
    )


def test_strategy_follows_the_soft_17_rule() -> None:
    assert play(11, Rank.ACE) is Action.DOUBLE
    assert play(11, Rank.ACE, h17=False) is Action.HIT
    assert play(18, Rank.FOUR, soft=True) is Action.DOUBLE
    assert play(19, Rank.SIX, soft=True) is Action.DOUBLE
    assert play(16, Rank.TEN) is Action.SURRENDER
    assert play(8, Rank.THREE, pair=Rank.FOUR) is Action.HIT
    assert play(8, Rank.FIVE, pair=Rank.FOUR) is Action.SPLIT


def side_bet_counts(bet_id: str, decks: int) -> Counter:
    """How often each line lands over every deal from a full shoe, counted by symmetry."""
    bet = SIDE_BETS[bet_id]
    first = card(Rank.ACE)
    counts: Counter = Counter()
    deck = [Card(rank, suit) for rank in Rank for suit in SUITS]
    # The first card's suit never matters, but in 21+3 its rank does: an ace sits at both ends of a straight.
    for lead in [first] if bet.uses == 2 else [card(rank) for rank in Rank]:
        for second in deck:
            ways = decks - (second == lead)
            if bet.uses == 2:
                counts[getattr(bet.hit([lead, second]), "id", None)] += ways
                continue
            for third in deck:
                left = decks - (third == lead) - (third == second)
                counts[getattr(bet.hit([lead, second, third]), "id", None)] += ways * left
    return counts


@pytest.mark.parametrize(("bet_id", "decks", "edge"), [("pairs", 6, 0.0611), ("pairs", 8, 0.0411), ("poker", 6, None), ("poker", 8, None)])
def test_side_bets_cost_what_the_odds_page_says(bet_id: str, decks: int, edge: float | None) -> None:
    counts = side_bet_counts(bet_id, decks)
    total = sum(counts.values())
    pays = {line.id: line.pays for line in SIDE_BETS[bet_id].paytable}
    ours = -sum(n * pays.get(kind, -1) for kind, n in counts.items()) / total
    assert 0.01 < ours < 0.15
    if edge is not None:
        assert ours == pytest.approx(edge, abs=0.0002)


@needs_node
def test_side_bet_lines_match_on_every_kind_of_deal() -> None:
    deck = [Card(rank, suit) for rank in Rank for suit in SUITS]
    deals = [[a, b, c] for a in deck[::7] for b in deck for c in deck[::3]]
    ours = [[getattr(SIDE_BETS[i].hit(d), "pays", None) for i in ("pairs", "poker")] for d in deals]
    theirs = in_browser(
        """
        const { sideBetHit } = await js('blackjack/side_bets.js');
        const { makeCard } = await js('blackjack/cards.js');
        const { suits, ranks } = input;
        const deck = ranks.flatMap((r) => suits.map((s) => makeCard(r, s)));
        const out = [];
        for (let a = 0; a < 52; a += 7) for (let b = 0; b < 52; b += 1) for (let c = 0; c < 52; c += 3) {
          const cards = [deck[a], deck[b], deck[c]];
          out.push(['pairs', 'poker'].map((id) => sideBetHit(id, cards)?.pays ?? null));
        }
        console.log(JSON.stringify(out));
        """,
        {"suits": ["spades", "hearts", "diamonds", "clubs"], "ranks": [rank.value for rank in Rank]},
    )
    assert ours == theirs


def test_odd_bets_round_for_the_house() -> None:
    hand = Hand(bet=1)
    hand.cards = [card(Rank.TEN), card(Rank.SIX)]
    hand.is_surrendered = True
    dealer = Hand()
    dealer.cards = [card(Rank.TEN), card(Rank.NINE)]
    assert settle_hand(hand, dealer, dealer_has_blackjack=False).net_change == -1
    hand.bet = 25
    assert settle_hand(hand, dealer, dealer_has_blackjack=False).net_change == -13


@needs_node
def test_holdem_games_and_people_match() -> None:
    tiers = [None, *HOLDEM_BLINDS]
    ours = {
        "games": [
            [[g.small_blind, g.big_blind, g.min, g.max, g.usual] for g in holdem_games(tier, purse, 10)]
            + [getattr(suggested_game(holdem_games(tier, purse, 10), purse), "big_blind", None)]
            for tier in tiers for purse in PURSES
        ],
        "roster": [list(person) for person in BOT_ROSTER],
        "styles": {key: [s.range, s.raise_, s.bluff, s.loose] for key, s in BOT_STYLES.items()},
    }
    theirs = in_browser(
        """
        const { holdemGames, suggestedGame } = await js('holdem/stakes.js');
        const { BOT_ROSTER, BOT_STYLES } = await js('holdem/bots.js');
        const games = [];
        for (const tier of input.tiers) for (const purse of input.purses) {
          const list = holdemGames(tier, purse, 10);
          games.push([...list.map((g) => [g.smallBlind, g.bigBlind, g.min, g.max, g.usual]), suggestedGame(list, purse)?.bigBlind ?? null]);
        }
        console.log(JSON.stringify({ games, roster: BOT_ROSTER.map((b) => (Array.isArray(b) ? b : [b.name, b.style])),
          styles: Object.fromEntries(Object.entries(BOT_STYLES).map(([k, s]) => [k, [s.range, s.raise, s.bluff, s.loose]])) }));
        """,
        {"tiers": tiers, "purses": PURSES},
    )
    assert ours == theirs


@needs_node
def test_hand_ranks_and_starting_hands_match() -> None:
    sevens = [[(i * 7 + k * k * 5 + k * 11) % 52 for k in range(7)] for i in range(400)]
    sevens = [codes for codes in sevens if len(set(codes)) == 7]
    assert len(sevens) > 50
    pairs = [[a, b] for a in range(52) for b in range(a)]
    theirs = in_browser(
        """
        const { handRank, startingPercentile } = await js('holdem/equity.js');
        console.log(JSON.stringify({ ranks: input.sevens.map(handRank), starts: input.pairs.map(([a, b]) => startingPercentile(a, b)) }));
        """,
        {"sevens": sevens, "pairs": pairs},
    )
    ours = [hand_rank(codes) for codes in sevens]

    # The packed numbers may differ; which hand beats which may not.
    def order(ranks: list[int]) -> list[int]:
        place = {rank: i for i, rank in enumerate(sorted(set(ranks)))}
        return [place[rank] for rank in ranks]

    assert order(ours) == order(theirs["ranks"])
    assert [starting_percentile(a, b) for a, b in pairs] == pytest.approx(theirs["starts"])


def test_equity_of_known_hands() -> None:
    aces = [card_code(card(Rank.ACE)), card_code(card(Rank.ACE, Suit.HEARTS))]
    assert estimate_equity(aces, [], [Read()], trials=3000) == pytest.approx(0.85, abs=0.035)
    seven_two = [card_code(card(Rank.SEVEN)), card_code(card(Rank.TWO, Suit.HEARTS))]
    assert estimate_equity(seven_two, [], [Read()], trials=3000) == pytest.approx(0.35, abs=0.04)


def test_the_others_fold_raise_and_bluff_in_their_own_way() -> None:
    did = {style: Counter() for style in BOT_STYLES}
    for _ in range(120):
        table = HoldemTable.quick_table(1000, num_bots=4, blinds=(5, 10))
        table.start_hand()
        while not table.hand_over:
            player = table.players[table.action_index]
            if player.is_human:
                table.apply_action(player, BettingAction.CHECK if BettingAction.CHECK in table.legal_actions(player) else BettingAction.FOLD)
                continue
            action, raise_to = table.bot_action(player)
            did[player.style][action] += 1
            table.apply_action(player, action, raise_to=raise_to)
    share = {style: seen[BettingAction.FOLD] / sum(seen.values()) for style, seen in did.items()}
    assert all(seen[BettingAction.FOLD] and seen[BettingAction.RAISE] for seen in did.values()), did
    assert share["rock"] > share["caller"], share
    assert share["rock"] > share["gambler"], share
