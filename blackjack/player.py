from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass, field

from blackjack.bankroll import compute_bot_bet
from blackjack.config import GameConfig
from blackjack.hand import Hand
from blackjack.rules import Action, TableState, legal_actions
from blackjack.side_bets import SIDE_BETS
from blackjack.strategy import basic_strategy_action


@dataclass
class PlayerHandState:
    hands: list[Hand] = field(default_factory=list)
    insurance_bet: int = 0
    current_hand_index: int = 0
    # Side bet id -> chips staked, see blackjack/side_bets.py
    side_bets: dict[str, int] = field(default_factory=dict)

    @property
    def total_staked(self) -> int:
        return sum(hand.bet for hand in self.hands) + self.insurance_bet + sum(self.side_bets.values())

    @property
    def active_hand(self) -> Hand | None:
        if not self.hands:
            return None
        return self.hands[self.current_hand_index]


class Player(ABC):
    def __init__(self, name: str, seat: int, bankroll: int) -> None:
        self.name = name
        self.seat = seat
        self.bankroll = bankroll
        self.round_state = PlayerHandState()

    def reset_round(self) -> None:
        self.round_state = PlayerHandState()

    @abstractmethod
    def place_bet(self, config: GameConfig) -> int:
        ...

    @abstractmethod
    def decide_insurance(self, config: GameConfig) -> bool:
        ...

    @abstractmethod
    def decide_action(
        self,
        hand: Hand,
        state: TableState,
        config: GameConfig,
        *,
        is_first_action: bool,
    ) -> Action:
        ...


class HumanPlayer(Player):
    def __init__(
        self,
        name: str,
        seat: int,
        bankroll: int,
        *,
        prompt_bet,
        prompt_insurance,
        prompt_action,
        prompt_side_bet=None,
    ) -> None:
        super().__init__(name, seat, bankroll)
        self._prompt_bet = prompt_bet
        self._prompt_insurance = prompt_insurance
        self._prompt_action = prompt_action
        self._prompt_side_bet = prompt_side_bet

    def place_bet(self, config: GameConfig) -> int:
        while True:
            amount = self._prompt_bet(self.bankroll, config)
            if amount == 0:
                return 0
            if amount < config.min_bet:
                continue
            if amount > config.max_bet:
                continue
            if amount > self.bankroll:
                continue
            return amount

    def place_side_bets(self, main_bet: int) -> dict[str, int]:
        """Chips on each side bet, none larger than the main bet or the chips left."""
        stakes: dict[str, int] = {}
        left = self.bankroll
        for bet in SIDE_BETS.values():
            limit = min(main_bet, left)
            stake = self._prompt_side_bet(bet, limit) if self._prompt_side_bet and limit > 0 else 0
            if 0 < stake <= limit:
                stakes[bet.id] = stake
                left -= stake
        return stakes

    def decide_insurance(self, config: GameConfig) -> bool:
        max_insurance = min(self.round_state.hands[0].bet // 2, self.bankroll) if self.round_state.hands else 0
        return self._prompt_insurance(max_insurance)

    def decide_action(
        self,
        hand: Hand,
        state: TableState,
        config: GameConfig,
        *,
        is_first_action: bool,
    ) -> Action:
        legal = legal_actions(
            hand,
            state,
            config,
            is_first_action=is_first_action,
            player_bankroll=self.bankroll,
            num_active_hands=len(self.round_state.hands),
        )
        return self._prompt_action(hand, legal, is_first_action)


def basic_strategy_decision(
    player: Player,
    hand: Hand,
    state: TableState,
    config: GameConfig,
    *,
    is_first_action: bool,
) -> Action:
    """Basic-strategy play for ``hand`` among the actions legal for ``player``."""
    legal = legal_actions(
        hand,
        state,
        config,
        is_first_action=is_first_action,
        player_bankroll=player.bankroll,
        num_active_hands=len(player.round_state.hands),
    )
    pair_rank = hand.cards[0].rank if hand.is_pair else None
    return basic_strategy_action(
        hand.value,
        state.dealer_up_card,  # type: ignore[arg-type]
        is_soft=hand.is_soft,
        is_pair=hand.is_pair,
        pair_rank=pair_rank,
        legal=legal,
        hits_soft_17=config.dealer_hits_soft_17,
    )


class SimulatedPlayer(Player):
    def place_bet(self, config: GameConfig) -> int:
        return compute_bot_bet(self.bankroll, config)

    def decide_insurance(self, config: GameConfig) -> bool:
        return False

    def decide_action(
        self,
        hand: Hand,
        state: TableState,
        config: GameConfig,
        *,
        is_first_action: bool,
    ) -> Action:
        return basic_strategy_decision(self, hand, state, config, is_first_action=is_first_action)
