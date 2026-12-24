from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, UTC
from enum import Enum
from math import isfinite
from numbers import Real


def is_finite_amount(amount: object) -> bool:
    """Reject nonnumeric and nonfinite values before they reach a ledger."""
    return not isinstance(amount, bool) and isinstance(amount, Real) and (isinstance(amount, int) or isfinite(amount))


class TransactionKind(str, Enum):
    BUY_IN = "buy_in"
    CASH_OUT = "cash_out"
    WAGER = "wager"
    WIN = "win"
    PUSH = "push"
    REFUND = "refund"
    # Promotional chips (pit-boss free play, comp vouchers): not a win, not a
    # buy-in. Matches TransactionKind.COMP in docs/js/core.js.
    COMP = "comp"
    # Bought from the resort, or money back on it (then the amount is positive):
    # never a bet. Matches TransactionKind.SPEND in docs/js/core.js.
    SPEND = "spend"


#: Ledger places that sell things. Their rows are spending unless the caller says
#: WAGER or WIN. Mirrors SERVICES in docs/js/core.js.
SERVICES = frozenset({
    "hotel", "dining", "bar", "shopping", "spa", "pool", "gentlemans_club", "limo", "rideshare", "strip", "phone",
})


@dataclass(frozen=True, slots=True)
class ChipTransaction:
    timestamp: datetime
    kind: TransactionKind
    amount: int
    activity: str
    description: str
    balance_after: int


@dataclass
class ChipWallet:
    """Unified chip economy shared across all casino activities."""

    balance: int
    transactions: list[ChipTransaction] = field(default_factory=list)

    def __post_init__(self) -> None:
        if not is_finite_amount(self.balance) or self.balance < 0:
            raise ValueError("Chip balance cannot be negative")

    def _record(self, kind: TransactionKind, amount: int, activity: str, description: str) -> None:
        self.transactions.append(
            ChipTransaction(
                timestamp=datetime.now(UTC),
                kind=kind,
                amount=amount,
                activity=activity,
                description=description,
                balance_after=self.balance,
            )
        )

    def can_afford(self, amount: int) -> bool:
        return is_finite_amount(amount) and amount > 0 and self.balance >= amount

    def debit(self, amount: int, activity: str, description: str, *, kind: TransactionKind | None = None) -> bool:
        if not self.can_afford(amount):
            return False
        self.balance -= amount
        kind = kind or (TransactionKind.SPEND if activity in SERVICES else TransactionKind.WAGER)
        self._record(kind, -amount, activity, description)
        return True

    def credit(self, amount: int, activity: str, description: str, *, kind: TransactionKind | None = None) -> None:
        if not is_finite_amount(amount) or not is_finite_amount(self.balance + amount):
            raise ValueError("Credit must be finite")
        if amount <= 0:
            return
        self.balance += amount
        kind = kind or (TransactionKind.SPEND if activity in SERVICES else TransactionKind.WIN)
        self._record(kind, amount, activity, description)

    def buy_in(self, amount: int) -> None:
        if not is_finite_amount(amount) or amount <= 0 or not is_finite_amount(self.balance + amount):
            raise ValueError("Buy-in must be positive and finite")
        self.balance += amount
        self._record(TransactionKind.BUY_IN, amount, "cashier", f"Purchased ${amount:,} in chips")

    def cash_out(self, amount: int) -> bool:
        if not self.can_afford(amount):
            return False
        self.balance -= amount
        self._record(TransactionKind.CASH_OUT, -amount, "cashier", f"Cashed out ${amount:,} in chips")
        return True

    def apply_delta(self, delta: int, activity: str, description: str) -> None:
        """Apply a net chip change and record it in the ledger."""
        if not is_finite_amount(delta) or not is_finite_amount(self.balance + delta) or self.balance + delta < 0:
            raise ValueError("Chip balance must remain finite and nonnegative")
        if delta == 0:
            return
        self.balance += delta
        kind = TransactionKind.WIN if delta > 0 else TransactionKind.WAGER
        self._record(kind, delta, activity, description)

    def reconcile(self, expected_balance: int, activity: str, description: str) -> None:
        """Align wallet balance with an external source (e.g. table rail)."""
        if not is_finite_amount(expected_balance) or expected_balance < 0:
            raise ValueError("Chip balance must remain finite and nonnegative")
        self.apply_delta(expected_balance - self.balance, activity, description)

    @property
    def net_session(self) -> int:
        """Result of play, leaving out chips bought, cashed and spent around the resort."""
        return sum(
            t.amount
            for t in self.transactions
            if t.kind not in (TransactionKind.BUY_IN, TransactionKind.CASH_OUT, TransactionKind.SPEND)
        )

    def recent_transactions(self, limit: int = 10) -> list[ChipTransaction]:
        return self.transactions[-limit:]
