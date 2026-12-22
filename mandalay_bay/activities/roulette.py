from __future__ import annotations

from mandalay_bay.activities.base import Activity, ActivityInfo
from mandalay_bay.dealers import announce_dealer, pick_quip
from mandalay_bay.roulette import (
    BET_TYPES,
    PAYOUTS,
    SPOTS,
    RouletteBet,
    append_spin_history,
    layout_problem,
    resolve_bet,
    settle_spin,
    spin_wheel,
    wheel_color,
)
from mandalay_bay.session import PlayerSession
from mandalay_bay.stakes import effective_table_stakes, pick_stake_tier
from mandalay_bay.terminal_fx import animate_countdown, spin_pause

__all__ = [
    "BET_TYPES",
    "RouletteActivity",
    "RouletteBet",
    "append_spin_history",
    "resolve_bet",
    "spin_wheel",
    "wheel_color",
]

#: Inside bets named by their lowest number, and the question that finds it.
_BY_LOWEST = {
    "street": "Lowest number in the street (1, 4, 7 ... 34)",
    "corner": "Lowest number in the corner (1 to 32)",
    "line": "Lowest number in the six line (1, 4, 7 ... 31)",
}
_FIXED_INSIDE = ("trio:0-1-2", "trio:0-2-3", "four:0-1-2-3")


class RouletteActivity(Activity):
    info = ActivityInfo(
        id="roulette",
        name="Mandalay Roulette",
        floor="Table Games",
        description="European single-zero wheel — straights, colors, dozens, and even-money bets.",
        min_bet=5,
    )

    def run(self, session: PlayerSession, ui) -> None:
        session.record_visit(self.info.id)
        ui.banner(f"{self.info.floor} — {self.info.name}")
        ui.chip_line(session.wallet.balance)
        dealer = announce_dealer(session, ui, self.info.id)

        if not self.can_enter(session):
            ui.error(f"Minimum bet is {self.info.min_bet} chips.")
            ui.pause()
            return

        tier = pick_stake_tier(session, ui, title="Choose stake tier:")
        if tier is None:
            return
        ui.dim(tier.description)
        wager_min, _ = effective_table_stakes(tier, session.wallet.balance, activity_min=self.info.min_bet)

        ui.print("Single-zero wheel. Outside bets lose on 0; bets on the numbers may cover it.")
        session_net = 0
        spins = 0
        history: list[tuple[int, str]] = []
        last_wager = wager_min

        while True:
            ui.chip_line(session.wallet.balance)
            if history:
                ui.print("Results, newest first: " + self._recent(history))
            bets: dict[str, int] = {}
            while True:
                placed = self._ask_bet(ui, wager_min, session.wallet.balance - sum(bets.values()), last_wager)
                if placed is None:
                    break
                spot_id, amount = placed
                if amount:
                    bets[spot_id] = bets.get(spot_id, 0) + amount
                    last_wager = amount
                    ui.dim("On the layout: " + ", ".join(f"{SPOTS[k].label} {v:,}" for k, v in bets.items()))
                if bets and not ui.prompt_yes_no("Add another bet to this spin?", default=False):
                    break
            if not bets:
                break

            problem = layout_problem(bets, min_bet=wager_min, balance=session.wallet.balance)
            if problem or not session.wallet.debit(sum(bets.values()), self.info.id, "Roulette layout"):
                ui.error(problem or "Insufficient chips.")
                continue

            # Resolve and settle before the cosmetic animation: Ctrl+C during
            # the reveal must not void a determined win or replay the wager.
            number = spin_wheel()
            results = settle_spin(bets, number)
            returned = sum(back for _, _, back, _ in results)
            net = returned - sum(bets.values())
            spins += 1
            session_net += net
            history = append_spin_history(history, number)
            if returned:
                session.wallet.credit(returned, self.info.id, f"Roulette pays on {number}")

            spin_pause(0.2)
            animate_countdown(ui, "Wheel spinning", ticks=3)
            ui.dim(f'  {dealer.name}: "{pick_quip(dealer, "deal")}"')
            ui.print(f"\n  The ball lands on {number} ({wheel_color(number)})")
            for _, _, back, reason in results:
                (ui.success if back else ui.dim)(reason)
            ui.print(f"You {'win' if net >= 0 else 'lose'} {abs(net):,} chips.")
            ui.dim(f'  {dealer.name}: "{pick_quip(dealer, "win" if net > 0 else "lose")}"')

            if not ui.prompt_yes_no("Spin again?", default=True):
                break

        session.record_result(self.info.id, session_net, bets=spins)
        ui.print(f"\nRoulette session: {'+' if session_net >= 0 else ''}{session_net:,} over {spins} spin(s)")
        ui.pause()

    @staticmethod
    def _recent(history: list[tuple[int, str]]) -> str:
        return " · ".join(f"{n}({color[0]})" for n, color in history[:12])

    @staticmethod
    def _ask_bet(ui, wager_min: int, balance: int, last_wager: int) -> tuple[str, int] | None:
        """One bet as (spot id, amount). None means back; amount 0 means no bet."""
        inside_kinds = ("split", *_BY_LOWEST)
        labels = [
            *(f"{b.label} ({b.payout} to 1)" for b in BET_TYPES),
            *(f"{'Six line' if k == 'line' else k.capitalize()} ({PAYOUTS[k]} to 1)" for k in inside_kinds),
            *(f"{SPOTS[k].label} ({SPOTS[k].payout} to 1)" for k in _FIXED_INSIDE),
        ]
        choice = ui.menu_choice(labels, title="Place a bet (or back):")
        if choice == 0:
            return None
        if choice == 1:
            spot_id = f"straight:{ui.prompt_int('Pick a number (0–36)', 0, 36, default=7)}"
        elif choice <= len(BET_TYPES):
            spot_id = BET_TYPES[choice - 1].kind
        elif choice > len(BET_TYPES) + len(inside_kinds):
            spot_id = _FIXED_INSIDE[choice - len(BET_TYPES) - len(inside_kinds) - 1]
        else:
            kind = inside_kinds[choice - len(BET_TYPES) - 1]
            if kind == "split":
                pair = sorted(ui.prompt_int(f"{which} number", 0, 36) for which in ("First", "Second"))
                spot_id = f"split:{pair[0]}-{pair[1]}"
            else:
                prefix = f"{kind}:{ui.prompt_int(_BY_LOWEST[kind], 1, 34)}-"
                spot_id = next((key for key in SPOTS if key.startswith(prefix)), "")
            if spot_id not in SPOTS:
                ui.error("Those numbers do not make that bet on the layout.")
                return "", 0
        least = 1 if SPOTS[spot_id].inside else wager_min
        if balance < least:
            ui.error("You do not have the chips for that.")
            return spot_id, 0
        default = last_wager if least <= last_wager <= balance else least
        amount = ui.prompt_int(f"Wager ({least}-{balance}, 0 to cancel)", 0, balance, default=default)
        return spot_id, amount if amount >= least else 0
