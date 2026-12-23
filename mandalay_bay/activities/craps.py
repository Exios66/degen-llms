from __future__ import annotations

from mandalay_bay.activities.base import Activity, ActivityInfo
from mandalay_bay.craps import BETS, POINTS, CrapsTable, RollOutcome
from mandalay_bay.dealers import announce_dealer, pick_quip
from mandalay_bay.session import PlayerSession
from mandalay_bay.stakes import effective_table_stakes, pick_stake_tier
from mandalay_bay.terminal_fx import animate_dice_roll

ONE_ROLL_BETS = ("field", "any_seven", "any_craps", "aces", "ace_deuce", "yo", "boxcars", "horn", "c_and_e")
HARDWAYS = ("hard_4", "hard_6", "hard_8", "hard_10")
NUMBER_BETS = ("come", "dont_come", *(f"{kind}_{n}" for kind in ("place", "buy", "lay") for n in POINTS))


def pays_text(bet_id: str) -> str:
    bet = BETS[bet_id]
    if bet_id == "field":
        return "1 to 1, double on 2, triple on 12"
    if bet.parts:
        return "split evenly over " + ", ".join(BETS[part].label.lower() for part in bet.parts)
    if bet.totals:
        return f"{next(iter(bet.totals.values()))} to 1"
    a, b = bet.pays or (1, 1)
    return f"{a} to {b}{' less 5%' if bet.kind in ('buy', 'lay') else ''}"


class CrapsActivity(Activity):
    info = ActivityInfo(
        id="craps",
        name="Mandalay Craps",
        floor="Table Games",
        description="Pass, come, place, buy, lay, field, hardways and props, with 3-4-5x odds.",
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
        self.wager_min, _ = effective_table_stakes(
            tier, session.wallet.balance, activity_min=self.info.min_bet
        )

        table = CrapsTable()
        session_net = 0
        rolls = 0

        ui.print("Pass line wins on 7 or 11 on the come-out; after that the point has to repeat before a 7.")
        ui.print("Don't pass takes the other side. Odds behind either one carry no house edge.")

        try:
            while True:
                self._show_table(ui, session, table)
                if not self._line_bet(ui, session, table):
                    break
                if table.point:
                    self._odds(ui, session, table)
                    if ui.prompt_yes_no("Add come, place, buy or lay bets?", default=False):
                        self._number_bets(ui, session, table)
                if ui.prompt_yes_no("Add one-roll side bets?", default=False):
                    self._ask_each(ui, session, table, ONE_ROLL_BETS)
                if ui.prompt_yes_no("Add/press hardways?", default=False):
                    self._ask_each(ui, session, table, [b for b in HARDWAYS if b not in table.bets])
                if not table.bets:
                    ui.error("Put a bet down before you roll.")
                    continue

                # Settle every stake before showing the roll. An interrupted
                # animation must not return bets whose outcome is already known.
                outcome = table.settle(table.roll())
                rolls += 1
                session_net += outcome.net
                if outcome.credited:
                    session.wallet.credit(outcome.credited, self.info.id, f"Craps pays on {outcome.roll.total}")

                animate_dice_roll(ui, outcome.roll.label())
                self._show_outcome(ui, dealer, outcome)
                if not table.bets and not ui.prompt_yes_no("Shoot again?", default=True):
                    break
        finally:
            # Return chips still working when the player leaves or the run is
            # interrupted, and record the settled rolls either way.
            for bet_id, amount in table.bets.items():
                name = "line" if BETS[bet_id].kind == "line" else bet_id
                session.wallet.credit(amount, self.info.id, f"Craps leave — {name} returned")
            table.bets.clear()
            session.record_result(self.info.id, session_net, bets=rolls)

        ui.print(f"\nCraps session: {'+' if session_net >= 0 else ''}{session_net:,} over {rolls} roll(s)")
        ui.pause()

    def _show_table(self, ui, session: PlayerSession, table: CrapsTable) -> None:
        ui.chip_line(session.wallet.balance)
        ui.print(f"\n--- {f'POINT {table.point}' if table.point else 'COME-OUT'} ---")
        if table.last_roll:
            ui.dim(f"Last roll: {table.last_roll.label()}")
        if table.bets:
            ui.print("Your bets: " + ", ".join(f"{BETS[k].label} {v:,}" for k, v in table.bets.items()))
        if not table.point and any(BETS[k].kind in ("place", "buy") for k in table.bets):
            ui.dim("Place and buy bets are off until there is a point.")

    def _line_bet(self, ui, session: PlayerSession, table: CrapsTable) -> bool:
        """Offer a line bet. False when the player walks away instead."""
        if "pass" in table.bets or "dont" in table.bets:
            return True
        while True:
            if table.point:
                choice = ui.menu_choice(["Keep rolling"], title="No line bet up:", back_label="Leave table")
                staying = choice == 1
            else:
                choice = ui.menu_choice(
                    ["Pass Line", "Don't Pass", "No line bet"], title="Line bet:", back_label="Leave table"
                )
                staying = choice == 3
            contracts = [BETS[b].label for b in table.bets if table.locked(b)]
            if choice == 0 and contracts:
                ui.error(f"{contracts[0]} is a contract bet. Roll until it is decided, then leave.")
                continue
            if choice == 0 or staying:
                return staying
            bet_id, label = {1: ("pass", "Pass Line"), 2: ("dont", "Don't Pass")}[choice]
            if self._ask(ui, session, table, bet_id, f"{label} amount"):
                return True

    def _odds(self, ui, session: PlayerSession, table: CrapsTable) -> None:
        for bet_id in [b for b, bet in BETS.items() if bet.kind == "odds" and table.odds_number(b)]:
            room = table.max_odds(bet_id) - table.bets.get(bet_id, 0)
            unit = table.unit(bet_id)
            room -= room % unit
            if room and ui.prompt_yes_no(f"Add {BETS[bet_id].label.lower()}?", default=False):
                self._ask(ui, session, table, bet_id, f"{BETS[bet_id].label} in {unit}s, up to {room:,}")

    def _number_bets(self, ui, session: PlayerSession, table: CrapsTable) -> None:
        while True:
            choice = ui.menu_choice(
                [f"{BETS[b].label} ({pays_text(b)})" for b in NUMBER_BETS], title="Bet on a number:", back_label="Done"
            )
            if choice == 0:
                return
            bet_id = NUMBER_BETS[choice - 1]
            self._ask(ui, session, table, bet_id, f"{BETS[bet_id].label} in {table.unit(bet_id)}s")

    def _ask_each(self, ui, session: PlayerSession, table: CrapsTable, bet_ids) -> None:
        for bet_id in bet_ids:
            self._ask(ui, session, table, bet_id, f"{BETS[bet_id].label} ({pays_text(bet_id)})")

    def _ask(self, ui, session: PlayerSession, table: CrapsTable, bet_id: str, prompt: str) -> bool:
        balance = session.wallet.balance
        amount = ui.prompt_int(f"{prompt} (0 to skip)", 0, balance, default=0)
        if amount == 0:
            return False
        problem = table.problem(bet_id, amount, min_bet=self.wager_min, balance=balance)
        if problem or not session.wallet.debit(amount, self.info.id, f"Craps {bet_id}"):
            ui.error(problem or "Insufficient chips.")
            return False
        table.add(bet_id, amount)
        return True

    @staticmethod
    def _show_outcome(ui, dealer, outcome: RollOutcome) -> None:
        ui.dim(f'  {dealer.name}: "{pick_quip(dealer, "deal")}"')
        if outcome.seven_out:
            ui.print("Seven out. The dice pass to a new shooter.")
        elif outcome.point_made:
            ui.print(f"The {outcome.point_before} is made. Next roll is a come-out.")
        elif outcome.point_before is None and outcome.point:
            ui.print(f"The point is {outcome.point}.")
        for event in outcome.events:
            label = BETS[event.id].label
            if event.result == "win":
                ui.success(f"{label} wins {event.profit:,}")
            elif event.result == "lose":
                ui.dim(f"{label} loses {event.stake:,}")
            elif event.result == "move":
                ui.dim(f"{label} bet moves to the {outcome.roll.total}")
            else:
                ui.dim(f"{label} returned")
        if outcome.net:
            ui.dim(f'  {dealer.name}: "{pick_quip(dealer, "win" if outcome.net > 0 else "lose")}"')
