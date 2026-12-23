from __future__ import annotations

from dataclasses import replace

from mandalay_bay.activities.base import Activity, ActivityInfo
from mandalay_bay.chips import ChipWallet, TransactionKind
from mandalay_bay.dealers import announce_dealer, pick_quip
from mandalay_bay.session import PlayerSession
from mandalay_bay.stakes import effective_table_stakes, pick_stake_tier
from poker.bots import BOT_STYLES
from poker.hand_eval import HAND_CLASS_NAMES, describe_hand
from poker.holdem import STREET_ORDER, BettingAction, HoldemTable, Street, human_net_change
from poker.stakes import HoldemGame, holdem_games


def _take_to_table(wallet: ChipWallet, amount: int, description: str) -> bool:
    """Move chips from the wallet to the felt. They are not a bet until they go in a pot."""
    if not wallet.cash_out(amount):
        return False
    wallet.transactions[-1] = replace(wallet.transactions[-1], activity="holdem", description=description)
    return True


def _bring_back(wallet: ChipWallet, table: HoldemTable, buy_in: int, returned: int, reason: str) -> None:
    """Cash out so the ledger shows chips carried, chips bet and pots won, each once."""
    human = table.human
    wallet.credit(buy_in, "holdem", reason, kind=TransactionKind.BUY_IN)
    wallet.credit(human.collected, "holdem", "Hold'em pots won")
    if human.paid_in:
        wallet.debit(human.paid_in, "holdem", "Hold'em chips bet")
    assert buy_in + human.collected - human.paid_in == returned


class HoldemActivity(Activity):
    info = ActivityInfo(
        id="holdem",
        name="Texas Hold'em",
        floor="Table Games",
        description="No-limit Hold'em against one to four players, from the blinds to the showdown.",
        min_bet=10,
    )

    def run(self, session: PlayerSession, ui) -> None:
        session.record_visit(self.info.id)
        ui.banner(f"{self.info.floor} — {self.info.name}")
        ui.chip_line(session.wallet.balance)
        dealer = announce_dealer(session, ui, self.info.id)

        if not self.can_enter(session):
            ui.error(f"Minimum buy-in is {self.info.min_bet} chips.")
            ui.pause()
            return

        tier = pick_stake_tier(session, ui, title="Choose stake tier:")
        if tier is None:
            return
        ui.dim(tier.description)
        floor, most = effective_table_stakes(tier, session.wallet.balance, activity_min=self.info.min_bet)
        game = self._pick_game(ui, holdem_games(tier.id, most, floor))
        if game is None:
            return
        assert game.min is not None and game.usual is not None

        buy_in = ui.prompt_int(
            f"Buy-in amount (${game.min:,}-${game.max:,}, 0 to leave)", 0, game.max, default=game.usual
        )
        if buy_in == 0 or buy_in < game.min:
            return
        table = HoldemTable.quick_table(buy_in, num_bots=4, blinds=(game.small_blind, game.big_blind))
        if not _take_to_table(session.wallet, buy_in, "Hold'em buy-in"):
            ui.error("Insufficient chips.")
            ui.pause()
            return

        hands = 0
        settled = False

        def cash_out(reason: str, *, refund_unresolved: bool = False) -> None:
            nonlocal settled
            if settled:
                return
            settled = True
            human = table.human
            returned = human.stack
            if refund_unresolved and not table.hand_over and not human.folded:
                returned += human.total_in_hand
                human.paid_in -= human.total_in_hand
            _bring_back(session.wallet, table, buy_in, returned, reason)
            session.record_result(self.info.id, returned - buy_in, bets=hands)

        try:
            ui.print(f"\nNo-limit Hold'em, blinds ${game.small_blind:,} and ${game.big_blind:,}. You and 4 others:")
            for p in table.players[1:]:
                ui.dim(f"  {p.name}: {BOT_STYLES[p.style].name.lower()}, ${p.stack:,}")
            ui.print("\nHands from lowest to highest:")
            for name in HAND_CLASS_NAMES:
                ui.dim(f"  {name}")

            while True:
                if table.human.stack < table.big_blind:
                    ui.print(f"\nYou have ${table.human.stack:,} left, less than the big blind.")
                    added = self._top_up(session, ui, table, game, required=True)
                    if not added:
                        break
                    buy_in += added
                elif hands:
                    choice = ui.menu_choice(["Deal the next hand", "Add chips"], back_label="Leave the table")
                    if choice == 0:
                        break
                    if choice == 2:
                        buy_in += self._top_up(session, ui, table, game, required=False)
                ui.print(f"\n--- Hand {hands + 1} ---")
                ui.print(
                    f"Your stack: ${table.human.stack:,} | Bought in for ${buy_in:,} | "
                    f"Session: {human_net_change(table, buy_in):+,}"
                )
                table.start_hand()
                leaving = not self._play_hand(session, ui, table)
                hands += 1
                self._show_result(ui, table)
                if leaving:
                    break
                won = table.human.name in table.winners
                ui.dim(f'  {dealer.name}: "{pick_quip(dealer, "win" if won else "lose")}"')

            cash_out("Cash out from Hold'em table")
            net = human_net_change(table, buy_in)
            ui.print(f"\nHold'em session: {net:+,} over {hands} hand(s)")
            ui.pause()
        finally:
            if not settled:
                cash_out("Hold'em interrupted: table stack returned", refund_unresolved=True)

    def _pick_game(self, ui, games: list[HoldemGame]) -> HoldemGame | None:
        affordable = [game for game in games if game.min is not None]
        if not affordable:
            ui.error("You do not have enough chips for the smallest game at this tier.")
            ui.pause()
            return None
        if len(affordable) == 1:
            return affordable[0]
        choice = ui.menu_choice(
            [f"${g.small_blind:,}/${g.big_blind:,} blinds, buy in for ${g.min:,}-${g.max:,}" for g in affordable],
            title="Which game?",
        )
        return affordable[choice - 1] if choice else None

    def _top_up(self, session: PlayerSession, ui, table: HoldemTable, game: HoldemGame, *, required: bool) -> int:
        """Bring more chips to the table. Returns how many were added."""
        room = max(game.max, game.big_blind * 200) - table.human.stack
        most = min(room, session.wallet.balance)
        least = max(1, table.big_blind - table.human.stack) if required else 1
        if most < least:
            ui.print("No more chips to bring to the table." if required else "Your stack is already at the maximum.")
            return 0
        amount = ui.prompt_int(f"Add chips (${least:,}-${most:,}, 0 for none)", 0, most, default=0)
        if amount < least or not _take_to_table(session.wallet, amount, "Hold'em top-up"):
            return 0
        table.top_up(amount)
        return amount

    def _play_hand(self, session: PlayerSession, ui, table: HoldemTable) -> bool:
        """Play one hand. Returns False when the player leaves in the middle of it."""
        logged = 0
        while not table.hand_over:
            player = table.players[table.action_index]
            for line in table.action_log[logged:]:
                ui.dim(line)
            logged = len(table.action_log)
            if not player.is_human:
                action, raise_to = table.bot_action(player)
                table.apply_action(player, action, raise_to=raise_to)
                continue
            self._show_table(session, ui, table)
            decision = self._ask_player(ui, table)
            if decision is None:
                table.play_out_alone()
                return False
            table.apply_action(player, decision[0], raise_to=decision[1])
        for line in table.action_log[logged:]:
            if line not in table.result_lines():
                ui.dim(line)
        return True

    def _show_table(self, session: PlayerSession, ui, table: HoldemTable) -> None:
        streets = " → ".join(f"[{s.value}]" if s == table.street else s.value for s in STREET_ORDER)
        ui.print(f"\nStreet: {streets}")
        ui.print(f"Pot: ${table.pot:,} | Current bet: ${table.current_bet:,}")
        if table.community:
            ui.print(f"Board: {' '.join(c.label(session.use_unicode) for c in table.community)}")
        for i, p in enumerate(table.players):
            status = ["button"] if i == table.dealer_index else []
            if p.folded:
                status.append("folded")
            if p.all_in:
                status.append("all in")
            if p.bet_this_street:
                status.append(f"bet ${p.bet_this_street:,}")
            ui.dim(f"  {p.name}: ${p.stack:,}" + (f" ({', '.join(status)})" if status else ""))
        ui.print(f"Your cards: {' '.join(c.label(session.use_unicode) for c in table.human.hole)}")

    def _ask_player(self, ui, table: HoldemTable) -> tuple[BettingAction, int | None] | None:
        human = table.human
        legal = table.legal_actions(human)
        to_call = min(human.stack, max(0, table.current_bet - human.bet_this_street))
        low, high = table.min_raise_to(human), table.max_raise_to(human)
        options = [
            (BettingAction.CHECK, "(c) Check"),
            (BettingAction.CALL, f"(c) Call ${to_call:,} (the pot is ${table.pot:,})"),
            (BettingAction.RAISE, f"(r) {'Bet' if to_call == 0 else 'Raise to'} (${low:,}-${high:,})"),
            (BettingAction.FOLD, "(f) Fold"),
        ]
        options = [(action, text) for action, text in options if action in legal]
        choice = ui.menu_choice([text for _, text in options], title="Your action:", back_label="Leave the table (check if free, else fold)")
        if choice == 0:
            return None
        action = options[choice - 1][0]
        if action != BettingAction.RAISE:
            return action, None
        return action, ui.prompt_int(f"Raise to amount (${low:,}-${high:,})", low, high, default=low)

    def _show_result(self, ui, table: HoldemTable) -> None:
        if table.street == Street.SHOWDOWN:
            for name, score in table.showdown_scores:
                player = next(p for p in table.players if p.name == name)
                ui.dim(f"  {name}: {' '.join(c.label() for c in player.hole)} ({describe_hand(score)})")
        for line in table.result_lines():
            ui.print(line)
