from __future__ import annotations

from mandalay_bay.activities.base import Activity, ActivityInfo
from mandalay_bay.craps import SIDE_BETS, CrapsTable
from mandalay_bay.dealers import announce_dealer, pick_quip
from mandalay_bay.session import PlayerSession
from mandalay_bay.stakes import effective_table_stakes, pick_stake_tier
from mandalay_bay.terminal_fx import animate_dice_roll


class CrapsActivity(Activity):
    info = ActivityInfo(
        id="craps",
        name="Mandalay Craps",
        floor="Table Games",
        description="Dice table — Pass / Don't Pass, Field, props, and hardways.",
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
        wager_min, wager_max = effective_table_stakes(
            tier, session.wallet.balance, activity_min=self.info.min_bet
        )

        table = CrapsTable()
        session_net = 0
        rolls = 0
        # Working line bet while a point is out
        line_bet: dict | None = None  # {kind, amount}
        hardways: dict[str, int] = {}
        side_stakes: dict[str, int] = {}

        ui.print("Pass Line wins on 7/11 come-out; point must repeat before 7.")
        ui.print("Don't Pass is the dark side. Field and props settle each roll.")

        try:
            while True:
                ui.chip_line(session.wallet.balance)
                phase = "POINT " + str(table.point) if table.point else "COME-OUT"
                ui.print(f"\n--- {phase} ---")
                if table.last_roll:
                    ui.dim(f"Last roll: {table.last_roll.label()}")
                if line_bet:
                    ui.print(f"Working {line_bet['kind']}: {line_bet['amount']:,}")
                if hardways:
                    ui.dim("Hardways: " + ", ".join(f"{k}={v}" for k, v in hardways.items()))

                if line_bet is None:
                    choice = ui.menu_choice(
                        [
                            "Pass Line",
                            "Don't Pass",
                            "One-roll props only (Field / Any Craps / Any Seven)",
                        ],
                        title="Line bet:",
                        back_label="Leave table",
                    )
                    if choice == 0:
                        break
                    line_kind = {1: "pass", 2: "dont", 3: None}[choice]
                    line_amount = 0
                    if line_kind:
                        line_label = "Don't Pass" if line_kind == "dont" else "Pass Line"
                        line_amount = ui.prompt_int(
                            f"{line_label} amount ({wager_min}-{wager_max}, 0 cancel)",
                            0,
                            wager_max,
                            default=wager_min,
                        )
                        if line_amount == 0 or line_amount < wager_min:
                            continue
                        if not session.wallet.debit(line_amount, self.info.id, f"Craps {line_kind}"):
                            ui.error("Insufficient chips.")
                            continue
                        line_bet = {"kind": line_kind, "amount": line_amount}
                        session_net -= line_amount

                # Optional one-roll sides each throw
                side_stakes = {}
                if ui.prompt_yes_no("Add one-roll side bets?", default=False):
                    for bet_id in ("field", "any_craps", "any_seven"):
                        amt = ui.prompt_int(
                            f"{SIDE_BETS[bet_id]['label']} (0 skip)",
                            0,
                            wager_max,
                            default=0,
                        )
                        if amt >= wager_min:
                            if session.wallet.debit(amt, self.info.id, f"Craps {bet_id}"):
                                side_stakes[bet_id] = amt
                                session_net -= amt
                            else:
                                ui.error(f"Could not afford {bet_id}.")

                if ui.prompt_yes_no("Add/press hardways?", default=False):
                    for bet_id in ("hard_4", "hard_6", "hard_8", "hard_10"):
                        if bet_id in hardways:
                            continue
                        amt = ui.prompt_int(
                            f"{SIDE_BETS[bet_id]['label']} (0 skip)",
                            0,
                            wager_max,
                            default=0,
                        )
                        if amt >= wager_min:
                            if session.wallet.debit(amt, self.info.id, f"Craps {bet_id}"):
                                hardways[bet_id] = amt
                                session_net -= amt

                point_before = table.point
                roll = table.roll()
                rolls += 1
                # Resolve every stake before displaying the roll. An interrupted
                # animation must not return bets whose outcome is already known.
                line_result = None
                if line_bet:
                    if line_bet["kind"] == "pass":
                        line_result = table.resolve_pass_line(line_bet["amount"], roll)
                    else:
                        line_result = table.resolve_dont_pass(line_bet["amount"], roll, point_before)
                    if not line_result.working:
                        line_bet = None
                        if line_result.payout > 0:
                            session.wallet.credit(line_result.payout, self.info.id, line_result.message)
                            session_net += line_result.payout

                side_results = []
                for bet_id, amt in list(side_stakes.items()):
                    result = table.resolve_side_bet(bet_id, amt, roll)
                    side_stakes.pop(bet_id, None)
                    if result.payout > 0:
                        session.wallet.credit(result.payout, self.info.id, result.message)
                        session_net += result.payout
                    side_results.append(result)

                hardway_results = []
                for bet_id, amt in list(hardways.items()):
                    result = table.resolve_side_bet(bet_id, amt, roll)
                    if not result.working:
                        del hardways[bet_id]
                        if result.payout > 0:
                            session.wallet.credit(result.payout, self.info.id, result.message)
                            session_net += result.payout
                    hardway_results.append(result)

                animate_dice_roll(ui, roll.label())
                ui.dim(f'  {dealer.name}: "{pick_quip(dealer, "deal")}"')
                if line_result:
                    ui.print(line_result.message)
                    if not line_result.working:
                        if line_result.payout > 0:
                            ui.success(f"Paid {line_result.payout:,}")
                            ui.dim(f'  {dealer.name}: "{pick_quip(dealer, "win")}"')
                        else:
                            ui.dim(f'  {dealer.name}: "{pick_quip(dealer, "lose")}"')
                for result in side_results + hardway_results:
                    ui.dim(result.message)

                # seven-out clears hardways already via resolve; if line cleared and no hardways, offer leave
                if line_bet is None and not hardways:
                    if not ui.prompt_yes_no("Shoot again?", default=True):
                        break

        finally:
            # Return chips still working when the player leaves or the run is interrupted.
            if line_bet:
                session.wallet.credit(line_bet["amount"], self.info.id, "Craps leave — line returned")
                session_net += line_bet["amount"]
                line_bet = None
            for bet_id, amt in list(hardways.items()):
                session.wallet.credit(amt, self.info.id, f"Craps leave — {bet_id} returned")
                session_net += amt
            hardways.clear()
            for bet_id, amt in list(side_stakes.items()):
                session.wallet.credit(amt, self.info.id, f"Craps leave — {bet_id} returned")
                session_net += amt
            side_stakes.clear()
            # The hand may end normally or via an interruption (the animation
            # and prompts above are interruptible); stats record either way so
            # credited winnings are never missing from the ledger.
            session.record_result(self.info.id, session_net, bets=rolls)

        ui.print(f"\nCraps session: {'+' if session_net >= 0 else ''}{session_net:,} over {rolls} roll(s)")
        ui.pause()
