"""Texas Hold'em table engine: the player against up to four others."""

from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum

from blackjack.cards import Card, Shoe
from blackjack.rng import SECURE_RANDOM
from poker.bots import decide, draw_bots
from poker.equity import Read
from poker.hand_eval import HandScore, best_hand_from_cards, describe_hand


class BettingAction(str, Enum):
    FOLD = "fold"
    CHECK = "check"
    CALL = "call"
    RAISE = "raise"


class Street(str, Enum):
    PREFLOP = "preflop"
    FLOP = "flop"
    TURN = "turn"
    RIVER = "river"
    SHOWDOWN = "showdown"


STREET_ORDER = (
    Street.PREFLOP,
    Street.FLOP,
    Street.TURN,
    Street.RIVER,
    Street.SHOWDOWN,
)


@dataclass
class HoldemPlayer:
    name: str
    is_human: bool
    hole: list[Card] = field(default_factory=list)
    stack: int = 0
    bet_this_street: int = 0
    total_in_hand: int = 0
    folded: bool = False
    all_in: bool = False
    has_acted: bool = False
    last_action_bet: int | None = None
    style: str | None = None
    # Chips put into pots and taken from them since sitting down.
    paid_in: int = 0
    collected: int = 0
    # What the table knows about them: hands dealt in and pre-flop raises made.
    hands_seen: int = 0
    raises_seen: int = 0
    read: Read = field(default_factory=Read)

    def reset_for_hand(self) -> None:
        self.hole = []
        self.bet_this_street = 0
        self.total_in_hand = 0
        self.folded = False
        self.all_in = False
        self.has_acted = False
        self.last_action_bet = None
        self.read = Read()


@dataclass
class PotResult:
    amount: int
    eligible: list[HoldemPlayer]
    winners: list[HoldemPlayer]
    # The winning hand in words, or None when everyone else folded.
    words: str | None


@dataclass
class HandResult:
    total: int
    pots: list[PotResult]
    net: list[int]

    @property
    def uncontested(self) -> bool:
        return self.pots[0].words is None


def _chips(amount: int) -> str:
    return f"${amount:,}"


def _says(player: HoldemPlayer, verb: str, rest: str = "") -> str:
    """'You call $20.' and 'Walt calls $20.'"""
    return f"{player.name} {verb}{'' if player.is_human else 's'}{rest}."


@dataclass
class HoldemTable:
    players: list[HoldemPlayer]
    small_blind: int
    big_blind: int
    shoe: Shoe = field(default_factory=lambda: Shoe(num_decks=1))
    community: list[Card] = field(default_factory=list)
    pot: int = 0
    street: Street = Street.PREFLOP
    dealer_index: int = 0
    current_bet: int = 0
    min_raise: int = 0
    action_index: int = 0
    hand_over: bool = False
    winners: list[str] = field(default_factory=list)
    showdown_scores: list[tuple[str, HandScore]] = field(default_factory=list)
    last_message: str = ""
    bot_stack: int = 0
    action_log: list[str] = field(default_factory=list)
    # Bets and raises made on this street; the blinds do not count.
    raises: int = 0
    last_result: HandResult | None = None

    @classmethod
    def quick_table(
        cls, human_stack: int, num_bots: int = 4, blinds: tuple[int, int] | None = None
    ) -> HoldemTable:
        """Seat the player and up to four others. Blinds follow the stack when left out."""
        fallback = max(10, min(50, human_stack // 20))
        small_blind, big_blind = blinds or (max(5, fallback // 2), fallback)
        table = cls(
            players=[HoldemPlayer("You", True, stack=human_stack)],
            small_blind=small_blind,
            big_blind=big_blind,
            bot_stack=big_blind * 100 if blinds else max(human_stack, 500),
        )
        for name, style in draw_bots(max(1, min(int(num_bots), 4))):
            table.players.append(HoldemPlayer(name, False, stack=table._bot_buy_in(), style=style))
        return table

    def _bot_buy_in(self) -> int:
        """Stacks vary, in whole big blinds."""
        blinds = max(1, self.bot_stack // self.big_blind)
        return self.big_blind * SECURE_RANDOM.randint(-(-blinds * 3 // 5), -(-blinds * 3 // 2))

    @property
    def human(self) -> HoldemPlayer:
        return next(p for p in self.players if p.is_human)

    def min_raise_to(self, player: HoldemPlayer) -> int:
        """Minimum total bet size for a full raise (or open bet)."""
        max_total = player.bet_this_street + player.stack
        full_min = self.current_bet + self.min_raise if self.current_bet > 0 else self.min_raise
        return min(full_min, max_total)

    def max_raise_to(self, player: HoldemPlayer) -> int:
        """No-limit: player may put their entire stack in."""
        return player.bet_this_street + player.stack

    def start_hand(self) -> None:
        self.community = []
        self.pot = 0
        self.street = Street.PREFLOP
        self.current_bet = 0
        self.min_raise = self.big_blind
        self.hand_over = False
        self.winners = []
        self.showdown_scores = []
        self.last_message = ""
        self.action_log = []
        self.raises = 0
        self.last_result = None

        # Someone new takes the seat of anyone who has run out of chips.
        for seat, p in enumerate(self.players):
            if not p.is_human and p.stack <= 0:
                [(name, style)] = draw_bots(1, [other.name for other in self.players])
                self.players[seat] = HoldemPlayer(name, False, stack=self._bot_buy_in(), style=style)
                self._say(f"{p.name} is out of chips and leaves. {name} sits down.")

        for p in self.players:
            p.reset_for_hand()
            p.folded = p.stack <= 0

        eligible = [p for p in self.players if p.stack > 0]
        if len(eligible) < 2:
            self.hand_over = True
            self.last_message = "Not enough players with chips."
            return

        n = len(self.players)
        # Hold'em uses a fresh, complete deck for every hand.
        self.shoe.reshuffle()
        if n == 2:
            sb_idx = self.dealer_index
            bb_idx = (self.dealer_index + 1) % n
        else:
            sb_idx = (self.dealer_index + 1) % n
            bb_idx = (self.dealer_index + 2) % n

        self._post_blind(sb_idx, self.small_blind)
        self._post_blind(bb_idx, self.big_blind)
        self.current_bet = max(p.bet_this_street for p in self.players)
        if len(self._active_actors()) > 1:
            self.current_bet = max(self.big_blind, self.current_bet)

        for p in self.players:
            if not p.folded:
                p.hole = [self.shoe.deal(), self.shoe.deal()]
                p.hands_seen += 1

        # Preflop action starts left of the big blind.
        self.action_index = (bb_idx + 1) % n
        self._seek_actor()
        self._say(f"Blinds are {_chips(self.small_blind)} and {_chips(self.big_blind)}. Cards are dealt.")
        if self._round_complete():
            self._advance_street()

    def _say(self, message: str) -> None:
        self.last_message = message
        self.action_log.append(message)

    def _pay(self, player: HoldemPlayer, amount: int) -> None:
        player.stack -= amount
        player.bet_this_street += amount
        player.total_in_hand += amount
        player.paid_in += amount
        self.pot += amount
        if player.stack == 0:
            player.all_in = True

    def _post_blind(self, idx: int, amount: int) -> None:
        player = self.players[idx]
        if player.stack <= 0:
            player.folded = True
            return
        self._pay(player, min(amount, player.stack))
        # Blinds do not count as voluntary actions for the round.
        player.has_acted = False

    def _seek_actor(self) -> None:
        n = len(self.players)
        for _ in range(n):
            p = self.players[self.action_index]
            if not p.folded and not p.all_in:
                return
            self.action_index = (self.action_index + 1) % n

    def _players_in_hand(self) -> list[HoldemPlayer]:
        return [p for p in self.players if not p.folded]

    def _active_actors(self) -> list[HoldemPlayer]:
        return [p for p in self.players if not p.folded and not p.all_in]

    def legal_actions(self, player: HoldemPlayer) -> set[BettingAction]:
        if player.folded or player.all_in or self.hand_over:
            return set()
        to_call = self.current_bet - player.bet_this_street
        actions: set[BettingAction] = {BettingAction.FOLD}
        if to_call <= 0:
            actions.add(BettingAction.CHECK)
        elif player.stack > 0:
            # Short all-in calls are allowed in no-limit.
            actions.add(BettingAction.CALL)
        can_reopen = player.last_action_bet is None or self.current_bet - player.last_action_bet >= self.min_raise
        if player.stack > to_call and can_reopen and len(self._active_actors()) > 1:
            actions.add(BettingAction.RAISE)
        return actions

    def apply_action(
        self,
        player: HoldemPlayer,
        action: BettingAction,
        raise_to: int | None = None,
    ) -> str:
        if self.hand_over:
            return "Hand is over."
        if player is not self.players[self.action_index]:
            raise ValueError("It is not this player's turn")
        legal = self.legal_actions(player)
        if action not in legal:
            raise ValueError(f"{player.name} cannot {action.value} now")

        to_call = max(0, self.current_bet - player.bet_this_street)
        pot_before = self.pot
        raised = False

        if action == BettingAction.FOLD:
            player.folded = True
            msg = _says(player, "fold")
        elif action == BettingAction.CHECK:
            if to_call > 0:
                raise ValueError("Cannot check facing a bet")
            msg = _says(player, "check")
        elif action == BettingAction.CALL:
            pay = min(to_call, player.stack)
            self._pay(player, pay)
            msg = _says(player, "call", f" all in for {_chips(pay)}" if player.all_in else f" {_chips(pay)}")
        elif action == BettingAction.RAISE:
            max_total = self.max_raise_to(player)
            min_total = self.min_raise_to(player)
            target = raise_to if raise_to is not None else min_total
            if isinstance(target, bool) or isinstance(target, float) and not target.is_integer():
                raise ValueError("Raise amount must be an integer")
            try:
                target = int(target)
            except (TypeError, ValueError, OverflowError) as exc:
                raise ValueError("Raise amount must be an integer") from exc

            # No-limit: any size from min full raise up to all-in.
            # All-in for less than a full raise is always allowed.
            if target < min_total and target < max_total:
                raise ValueError(f"Raise must be at least {min_total} (or all-in)")
            if target > max_total:
                target = max_total
            if target <= player.bet_this_street:
                raise ValueError("Raise must increase your bet")

            add = target - player.bet_this_street
            add = min(add, player.stack)
            opening_bet = to_call <= 0
            self._pay(player, add)

            if player.bet_this_street > self.current_bet:
                raise_size = player.bet_this_street - self.current_bet
                # Only a full raise updates the minimum re-raise size.
                if raise_size >= self.min_raise:
                    self.min_raise = raise_size
                self.current_bet = player.bet_this_street
                raised = True
            size = _chips(player.bet_this_street) + (", all in" if player.all_in else "")
            msg = _says(player, "bet" if opening_bet else "raise", f" {size}" if opening_bet else f" to {size}")
        else:
            raise ValueError(f"Unknown action {action}")

        player.has_acted = True
        player.last_action_bet = None if action == BettingAction.CHECK else self.current_bet
        self._update_read(player, action, to_call, pot_before)
        if raised:
            self.raises += 1
            for other in self.players:
                if other is not player and not other.folded and not other.all_in:
                    other.has_acted = False

        self._say(msg)
        self._after_action(player)
        return msg

    def _update_read(self, player: HoldemPlayer, action: BettingAction, to_call: int, pot_before: int) -> None:
        """Narrow down what a player can hold, from nothing but the bet everyone just saw."""
        read = player.read
        blinds = player.bet_this_street / self.big_blind
        if self.street == Street.PREFLOP:
            if action == BettingAction.RAISE:
                player.raises_seen += 1
                # Start from a usual raiser and lean towards how often this one really does it.
                habit = (2.2 + player.raises_seen) / (10 + player.hands_seen)
                size = 0.55 if blinds > 12 else 0.8 if blinds > 4.5 else 1
                read.width = min(read.width, max(0.03, min(0.9, habit * size * 0.5**self.raises)))
            elif action == BettingAction.CALL:
                width = 0.75 if self.raises == 0 else 0.12 if blinds > 12 else 0.2 if self.raises > 1 else 0.4
                read.width = min(read.width, width)
        elif action == BettingAction.RAISE:
            oversized = player.bet_this_street - to_call > pot_before * 1.2
            read.heat = min(4, read.heat + (2 if self.raises > 0 else 1) + oversized)
        elif action == BettingAction.CALL and to_call > pot_before * 0.15:
            read.heat = min(3, read.heat + 1)

    def _after_action(self, acted: HoldemPlayer) -> None:
        live = self._players_in_hand()
        if len(live) == 1:
            self._award_uncontested(live[0])
            return

        n = len(self.players)
        self.action_index = (self.players.index(acted) + 1) % n
        self._seek_actor()

        if self._round_complete():
            self._advance_street()

    def _round_complete(self) -> bool:
        active = self._active_actors()
        if not active:
            return True
        if len(active) == 1 and active[0].bet_this_street >= self.current_bet:
            return True
        return all(p.has_acted and p.bet_this_street == self.current_bet for p in active)

    def _return_uncalled(self) -> None:
        """Chips nobody called go straight back to whoever bet them."""
        top, *rest = sorted(self.players, key=lambda p: -p.total_in_hand)
        extra = top.total_in_hand - (rest[0].total_in_hand if rest else 0)
        if extra <= 0:
            return
        top.stack += extra
        top.total_in_hand -= extra
        top.bet_this_street = max(0, top.bet_this_street - extra)
        top.paid_in -= extra
        self.pot -= extra

    def _advance_street(self) -> None:
        self._return_uncalled()
        if len(self._players_in_hand()) == 1:
            self._award_uncontested(self._players_in_hand()[0])
            return

        for p in self.players:
            p.bet_this_street = 0
            p.has_acted = False
            p.last_action_bet = None
        self.current_bet = 0
        self.min_raise = self.big_blind
        self.raises = 0

        if self.street == Street.PREFLOP:
            self.community.extend([self.shoe.deal() for _ in range(3)])
            self.street = Street.FLOP
        elif self.street == Street.FLOP:
            self.community.append(self.shoe.deal())
            self.street = Street.TURN
        elif self.street == Street.TURN:
            self.community.append(self.shoe.deal())
            self.street = Street.RIVER
        elif self.street == Street.RIVER:
            self._showdown()
            return

        dealt = self.community if self.street == Street.FLOP else self.community[-1:]
        self._say(f"The {self.street.value}: {' '.join(c.label() for c in dealt)}.")

        # Fewer than two players able to bet → run out remaining board.
        if len(self._active_actors()) < 2:
            self._advance_street()
            return

        self.action_index = (self.dealer_index + 1) % len(self.players)
        self._seek_actor()

    def _showdown(self) -> None:
        self._return_uncalled()
        self.street = Street.SHOWDOWN
        scored = [(p, best_hand_from_cards(p.hole + self.community)[0]) for p in self._players_in_hand()]
        self.showdown_scores = [(p.name, s) for p, s in scored]

        # Each level of contribution is a pot of its own. Folded chips stay in,
        # but a short all-in can win only the levels it paid for.
        pots: list[tuple[int, list[tuple[HoldemPlayer, HandScore]]]] = []
        previous = 0
        for level in sorted({p.total_in_hand for p in self.players if p.total_in_hand > 0}):
            amount = (level - previous) * sum(p.total_in_hand >= level for p in self.players)
            eligible = [(p, s) for p, s in scored if p.total_in_hand >= level]
            if pots and len(pots[-1][1]) == len(eligible):
                pots[-1] = (pots[-1][0] + amount, eligible)
            else:
                pots.append((amount, eligible))
            previous = level

        results = []
        for amount, eligible in pots:
            best = max((s for _, s in eligible), key=HandScore.as_tuple)
            beaten = [s for _, s in eligible if s.as_tuple() != best.as_tuple()]
            made = 2 if best.hand_class == 2 else 1
            # Name the kicker only when it is what decided the pot.
            kicker = any(s.hand_class == best.hand_class and s.tiebreak[:made] == best.tiebreak[:made] for s in beaten)
            results.append(PotResult(
                amount,
                [p for p, _ in eligible],
                [p for p, s in eligible if s.as_tuple() == best.as_tuple()],
                describe_hand(best, kicker=kicker),
            ))
        self._finish_hand(results)

    def _award_uncontested(self, winner: HoldemPlayer) -> None:
        self._return_uncalled()
        self._finish_hand([PotResult(self.pot, [winner], [winner], None)])

    def _finish_hand(self, pots: list[PotResult]) -> None:
        """Pay every pot and record how the hand ended."""
        seats = len(self.players)
        total = self.pot
        won = [0] * seats
        for pot in pots:
            # The first seat left of the button gets any odd chip.
            pot.winners.sort(key=lambda p: (self.players.index(p) - self.dealer_index - 1) % seats)
            share, odd = divmod(pot.amount, len(pot.winners))
            for i, player in enumerate(pot.winners):
                amount = share + (i < odd)
                player.stack += amount
                player.collected += amount
                won[self.players.index(player)] += amount
        self.winners = list(dict.fromkeys(p.name for pot in pots for p in pot.winners))
        self.last_result = HandResult(total, pots, [w - p.total_in_hand for w, p in zip(won, self.players, strict=True)])
        self.hand_over = True
        self.pot = 0
        for line in self.result_lines():
            self._say(line)
        self.dealer_index = (self.dealer_index + 1) % seats

    def result_lines(self) -> list[str]:
        """The end of the hand in words, one line for each pot."""
        assert self.last_result is not None
        pots = self.last_result.pots
        if self.last_result.uncontested:
            return [_says(pots[0].winners[0], "win", f" {_chips(pots[0].amount)}. Everyone else folded")]
        lines = []
        for i, pot in enumerate(pots):
            side = f"side pot {i}" if len(pots) > 2 else "the side pot"
            source = "" if len(pots) == 1 else " from the main pot" if i == 0 else f" from {side}"
            if len(pot.winners) == 1:
                lines.append(_says(pot.winners[0], "win", f" {_chips(pot.amount)}{source} with {pot.words}"))
            else:
                names = [p.name for p in pot.winners]
                who = f"{', '.join(names[:-1])} and {names[-1]}"
                lines.append(f"{who} split {_chips(pot.amount)}{source} with {pot.words}.")
        return lines

    def top_up(self, amount: int) -> None:
        """More chips from the player's pocket, between hands only."""
        if not self.hand_over and self.human.hole:
            raise ValueError("Chips can only be added between hands")
        if amount <= 0:
            raise ValueError("Top-up must be positive")
        self.human.stack += amount

    def play_out_alone(self) -> None:
        """Finish the hand for someone who has left: check where it is free, fold otherwise."""
        while not self.hand_over:
            player = self.players[self.action_index]
            if not player.is_human:
                action, raise_to = self.bot_action(player)
                self.apply_action(player, action, raise_to=raise_to)
            elif BettingAction.CHECK in self.legal_actions(player):
                self.apply_action(player, BettingAction.CHECK)
            else:
                self.apply_action(player, BettingAction.FOLD)

    def bot_action(self, player: HoldemPlayer) -> tuple[BettingAction, int | None]:
        """Return (action, raise_to) for a bot. raise_to is set only for RAISE."""
        return decide(self, player)


def human_net_change(table: HoldemTable, starting_stack: int) -> int:
    return table.human.stack - starting_stack
