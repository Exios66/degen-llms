"""Craps: every bet on the layout, what it pays and how each roll settles it.

Mirrors docs/js/craps.js; tests/test_wheel_dice_parity.py compares the two.

House rules: field pays double on 2 and triple on 12; buy and lay bets pay true
odds less 5%, taken only when they win; place, buy and come odds are off on the
come-out unless the player calls them on; winning place and buy bets stay up,
everything else that wins comes back with its winnings.
"""

from __future__ import annotations

from dataclasses import dataclass, field

from blackjack.rng import SECURE_RANDOM

POINTS = (4, 5, 6, 8, 9, 10)
FIELD_PAYS = {2: 2, 3: 1, 4: 1, 9: 1, 10: 1, 11: 1, 12: 3}

_TRUE_ODDS = {4: (2, 1), 5: (3, 2), 6: (6, 5), 8: (6, 5), 9: (3, 2), 10: (2, 1)}
_PLACE_ODDS = {4: (9, 5), 5: (7, 5), 6: (7, 6), 8: (7, 6), 9: (7, 5), 10: (9, 5)}
_HARD_PAYS = {4: 7, 6: 9, 8: 9, 10: 7}

#: Odds allowed behind a line or come bet, as multiples of it.
ODDS_RULES = {
    "3-4-5x": {4: 3, 5: 4, 6: 5, 8: 5, 9: 4, 10: 3},
    "10x": {4: 10, 5: 10, 6: 10, 8: 10, 9: 10, 10: 10},
}

# Smallest amounts that pay whole chips, or that a dealer would book.
_ODDS_UNIT = {4: 1, 5: 2, 6: 5, 8: 5, 9: 2, 10: 1}
_LAY_ODDS_UNIT = {4: 2, 5: 3, 6: 6, 8: 6, 9: 3, 10: 2}
_PLACE_UNIT = {4: 5, 5: 5, 6: 6, 8: 6, 9: 5, 10: 5}
_BUY_UNIT = {4: 5, 5: 10, 6: 5, 8: 5, 9: 10, 10: 5}
_LAY_UNIT = {4: 10, 5: 15, 6: 12, 8: 12, 9: 15, 10: 10}
_LAY_MIN = {4: 40, 5: 30, 6: 24, 8: 24, 9: 30, 10: 40}
_BUY_MIN = 20


@dataclass(frozen=True, slots=True)
class Bet:
    id: str
    kind: str
    label: str
    pays: tuple[int, int] | None = None
    number: int | None = None
    unit: int = 1
    least: int = 0
    flat: str | None = None
    lay: bool = False
    totals: dict[int, int] | None = None
    parts: tuple[str, ...] = ()


def _build_bets() -> dict[str, Bet]:
    bets: dict[str, Bet] = {}

    def add(bet_id: str, kind: str, label: str, **rest) -> None:
        bets[bet_id] = Bet(bet_id, kind, label, **rest)

    add("pass", "line", "Pass line", pays=(1, 1))
    add("dont", "line", "Don't pass", pays=(1, 1))
    add("come", "come", "Come", pays=(1, 1))
    add("dont_come", "come", "Don't come", pays=(1, 1))
    add("pass_odds", "odds", "Pass line odds", flat="pass")
    add("dont_odds", "odds", "Don't pass odds", flat="dont", lay=True)
    for n in POINTS:
        a, b = _TRUE_ODDS[n]
        add(f"come_{n}", "traveled", f"Come bet on {n}", number=n, pays=(1, 1))
        add(f"come_odds_{n}", "odds", f"Come odds on {n}", number=n, flat=f"come_{n}")
        add(f"dont_come_{n}", "traveled", f"Don't come on {n}", number=n, pays=(1, 1))
        add(f"dont_come_odds_{n}", "odds", f"Don't come odds on {n}", number=n, flat=f"dont_come_{n}", lay=True)
        add(f"place_{n}", "place", f"Place {n}", number=n, pays=_PLACE_ODDS[n], unit=_PLACE_UNIT[n])
        add(f"buy_{n}", "buy", f"Buy {n}", number=n, pays=(a, b), unit=_BUY_UNIT[n], least=_BUY_MIN)
        add(f"lay_{n}", "lay", f"Lay {n}", number=n, pays=(b, a), unit=_LAY_UNIT[n], least=_LAY_MIN[n])
    for n, pays in _HARD_PAYS.items():
        add(f"hard_{n}", "hardway", f"Hard {n}", number=n, pays=(pays, 1), least=1)
    add("field", "one_roll", "Field", totals=FIELD_PAYS)
    add("any_seven", "one_roll", "Any seven", totals={7: 4}, least=1)
    add("any_craps", "one_roll", "Any craps", totals={2: 7, 3: 7, 12: 7}, least=1)
    add("aces", "one_roll", "Aces", totals={2: 30}, least=1)
    add("ace_deuce", "one_roll", "Ace deuce", totals={3: 15}, least=1)
    add("yo", "one_roll", "Yo eleven", totals={11: 15}, least=1)
    add("boxcars", "one_roll", "Boxcars", totals={12: 30}, least=1)
    add("horn", "one_roll", "Horn", parts=("aces", "ace_deuce", "yo", "boxcars"), unit=4, least=4)
    add("c_and_e", "one_roll", "Craps and eleven", parts=("any_craps", "yo"), unit=2, least=2)
    return bets


BETS = _build_bets()


@dataclass(frozen=True, slots=True)
class DiceRoll:
    die1: int
    die2: int

    @property
    def total(self) -> int:
        return self.die1 + self.die2

    @property
    def is_hard(self) -> bool:
        return self.die1 == self.die2 and self.total in {4, 6, 8, 10}

    def label(self) -> str:
        hard = " hard" if self.is_hard else ""
        return f"{self.die1}-{self.die2} ({self.total}{hard})"


@dataclass(frozen=True, slots=True)
class BetEvent:
    """What a roll did to one bet. ``back`` is everything handed to the player."""

    id: str
    stake: int
    result: str  # win | lose | push | return | move
    profit: int
    back: int
    stays: bool = False
    to: str | None = None


@dataclass(frozen=True, slots=True)
class RollOutcome:
    roll: DiceRoll
    events: tuple[BetEvent, ...]
    credited: int
    net: int
    point_before: int | None
    point: int | None
    point_made: bool
    seven_out: bool


def vig_on(amount: int) -> int:
    """The house's 5%, rounded down but never less than a chip."""
    return max(1, amount // 20)


def _one_roll_win(bet: Bet, stake: int, total: int) -> int | None:
    if bet.parts:
        each = stake // len(bet.parts)
        for part in bet.parts:
            if total in BETS[part].totals:
                return each * BETS[part].totals[total] - each * (len(bet.parts) - 1)
        return None
    return stake * bet.totals[total] if total in bet.totals else None


def win_amount(bet_id: str, stake: int, point: int | None = None) -> int:
    """Profit when a number, line or odds bet wins."""
    bet = BETS[bet_id]
    a, b = bet.pays or _TRUE_ODDS[bet.number or point]
    if bet.kind == "odds" and bet.lay:
        a, b = b, a
    gross = stake * a // b
    if bet.kind == "buy":
        return gross - vig_on(stake)
    if bet.kind == "lay":
        return gross - vig_on(gross)
    return gross


@dataclass
class CrapsTable:
    point: int | None = None
    bets: dict[str, int] = field(default_factory=dict)
    rolls: list[DiceRoll] = field(default_factory=list)
    numbers_work: bool = False
    odds_rule: str = "3-4-5x"

    @property
    def last_roll(self) -> DiceRoll | None:
        return self.rolls[-1] if self.rolls else None

    def odds_number(self, bet_id: str) -> int | None:
        """The number an odds bet rides on, or None when there is nothing to back."""
        bet = BETS[bet_id]
        return (bet.number or self.point) if self.bets.get(bet.flat) else None

    def max_odds(self, bet_id: str) -> int:
        number = self.odds_number(bet_id)
        if not number:
            return 0
        a, b = _TRUE_ODDS[number]
        limit = self.bets[BETS[bet_id].flat] * ODDS_RULES[self.odds_rule][number]
        return limit * a // b if BETS[bet_id].lay else limit

    def unit(self, bet_id: str) -> int:
        bet = BETS[bet_id]
        if bet.kind != "odds":
            return bet.unit
        return (_LAY_ODDS_UNIT if bet.lay else _ODDS_UNIT).get(self.odds_number(bet_id), 1)

    def least(self, bet_id: str, min_bet: int) -> int:
        """Least a bet may total. Odds have no minimum of their own."""
        bet = BETS[bet_id]
        if bet.kind == "odds":
            return self.unit(bet_id)
        if bet.kind == "hardway" or (bet.kind == "one_roll" and bet_id != "field"):
            return bet.least
        return -(-max(min_bet, bet.least) // bet.unit) * bet.unit

    def closed(self, bet_id: str) -> str | None:
        """Why a bet cannot be made at this moment whatever its size, or None."""
        bet = BETS[bet_id]
        if bet.kind == "line" and self.point:
            return "The line is closed until this point is decided."
        if bet.kind == "come" and not self.point:
            return "Come bets open once a point is on."
        if bet.kind == "traveled":
            return "Come bets travel here by themselves. Start in the come box."
        if bet.kind == "odds" and not self.odds_number(bet_id):
            if self.bets.get(bet.flat):
                return "Odds open once a point is on."
            return f"Odds need a {BETS[bet.flat].label.lower()} in front of them."
        return None

    def problem(self, bet_id: str, amount: int, *, min_bet: int = 1, balance: int | None = None) -> str | None:
        """Why ``amount`` more cannot go on a bet, or None when it can."""
        if bet_id not in BETS:
            return "There is no such bet."
        if not isinstance(amount, int) or isinstance(amount, bool) or amount <= 0:
            return "Bets are whole chips."
        closed = self.closed(bet_id)
        if closed:
            return closed
        bet = BETS[bet_id]
        total = self.bets.get(bet_id, 0) + amount
        if bet.kind == "odds" and total > self.max_odds(bet_id):
            return f"{bet.label} go up to ${self.max_odds(bet_id):,} here."
        if total < self.least(bet_id, min_bet):
            return f"{bet.label} starts at ${self.least(bet_id, min_bet):,}."
        if bet.kind == "one_roll" and total % bet.unit:
            return f"{bet.label} is split {bet.unit} ways, so bet a multiple of {bet.unit}."
        if balance is not None and amount > balance:
            return "You do not have the chips for that."
        return None

    def locked(self, bet_id: str) -> bool:
        """A pass line or come bet is a contract once its number is set."""
        return (bet_id == "pass" and self.point is not None) or (
            BETS[bet_id].kind == "traveled" and bet_id.startswith("come_")
        )

    def add(self, bet_id: str, amount: int) -> None:
        self.bets[bet_id] = self.bets.get(bet_id, 0) + amount

    def roll(self) -> DiceRoll:
        return DiceRoll(SECURE_RANDOM.randint(1, 6), SECURE_RANDOM.randint(1, 6))

    def _outcome(self, bet_id: str, stake: int, roll: DiceRoll) -> BetEvent | None:
        """What one bet does on a roll, or None when nothing happens to it."""
        bet = BETS[bet_id]
        total = roll.total
        come_out = self.point is None

        def win(profit: int, keep: bool = False) -> BetEvent:
            return BetEvent(bet_id, stake, "win", profit, profit + (0 if keep else stake), keep)

        def refund(result: str) -> BetEvent:
            return BetEvent(bet_id, stake, result, 0, stake)

        lose = BetEvent(bet_id, stake, "lose", -stake, 0)

        def race(good: bool, bad: bool, keep: bool = False) -> BetEvent | None:
            if good:
                return win(win_amount(bet_id, stake, self.point), keep)
            return lose if bad else None

        if bet.kind == "one_roll":
            profit = _one_roll_win(bet, stake, total)
            return lose if profit is None else win(profit)
        if bet.kind == "come" or (bet.kind == "line" and come_out):
            right = bet_id in ("pass", "come")
            if total in (7, 11):
                return win(stake) if right else lose
            if total == 12 and not right:
                return refund("push")
            if total in (2, 3, 12):
                return lose if right else win(stake)
            return BetEvent(bet_id, stake, "move", 0, 0, to=f"{bet_id}_{total}") if bet.kind == "come" else None

        seven = total == 7
        hit = total == (bet.number or self.point)
        off = come_out and not self.numbers_work
        if bet.kind == "hardway":
            return race(hit and roll.is_hard, seven or hit)
        if bet.kind in ("place", "buy"):
            return None if off else race(hit, seven, True)
        if bet.kind == "odds" and not bet.lay and bet.number and off:
            return refund("return") if hit or seven else None
        against = bet.kind == "lay" or bet.lay or bet_id == "dont" or bet_id.startswith("dont_come")
        return race(seven, hit) if against else race(hit, seven)

    def settle(self, roll: DiceRoll) -> RollOutcome:
        """Play one roll: settle every bet, move the puck and the come bets."""
        point_before = self.point
        events = []
        moves = []
        for bet_id, stake in list(self.bets.items()):
            event = self._outcome(bet_id, stake, roll)
            if event is None:
                continue
            events.append(event)
            if not event.stays:
                del self.bets[bet_id]
            if event.to:
                moves.append((event.to, stake))
        self.bets.update(moves)

        point_made = point_before is not None and roll.total == point_before
        seven_out = point_before is not None and roll.total == 7
        if point_made or seven_out:
            self.point = None
        elif point_before is None and roll.total in POINTS:
            self.point = roll.total
        self.rolls = [*self.rolls, roll][-40:]
        return RollOutcome(
            roll=roll,
            events=tuple(events),
            credited=sum(e.back for e in events),
            net=sum(e.profit for e in events),
            point_before=point_before,
            point=self.point,
            point_made=point_made,
            seven_out=seven_out,
        )
