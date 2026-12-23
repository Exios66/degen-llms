"""Arcade Alley: four cabinets played turn by turn in the terminal, and the prize counter."""
from __future__ import annotations

from mandalay_bay.activities.base import Activity, ActivityInfo
from mandalay_bay.arcade_catalog import (
    ARCADE_GAMES,
    REDEEM_OFFERS,
    run_prize,
)
from mandalay_bay.arcade_games import run_cabinet
from mandalay_bay.arcade_state import ensure_arcade, persist_arcade
from mandalay_bay.session import PlayerSession


def _apply_redeem_flag(session: PlayerSession, flag: str) -> None:
    """Mirror web arcade redeem flags onto session RPG/rewards blobs."""
    if not hasattr(session, "web_only_state") or session.web_only_state is None:
        session.web_only_state = {}
    rpg = session.web_only_state.setdefault("rpg", {})
    if not isinstance(rpg, dict):
        rpg = {}
        session.web_only_state["rpg"] = rpg
    flags = rpg.setdefault("flags", {})
    flags[flag] = True
    if flag == "arcade_drink_refill":
        from mandalay_bay.rewards import ensure_rewards

        rewards = ensure_rewards(session)
        if "welcome_drink" not in rewards.unlocked_comps:
            rewards.unlocked_comps.append("welcome_drink")
        rewards.redeemed_comps = [c for c in rewards.redeemed_comps if c != "welcome_drink"]
        flags["has_welcome_drink_comp"] = True
        flags.pop("redeemed_welcome_drink", None)


class ArcadeActivity(Activity):
    info = ActivityInfo(
        id="arcade",
        name="Mandalay Arcade",
        floor="Arcade Alley",
        description="Arcade cabinets that pay in prize tickets: Strip Cross, Neon Invaders, Breakout and Showgirl Beat.",
        min_bet=5,
    )

    def run(self, session: PlayerSession, ui) -> None:
        session.record_visit(self.info.id)
        state = ensure_arcade(session)
        session_net = 0
        plays = 0

        while True:
            ui.banner(f"{self.info.floor} — {self.info.name}")
            ui.chip_line(session.wallet.balance)
            ui.dim(f"Tickets: {state.tickets}, plays so far: {state.lifetime_plays}")
            choice = ui.menu_choice(
                [
                    "Play a cabinet",
                    "Prize counter",
                    "High scores",
                ],
                title="Arcade Alley:",
                back_label="Leave arcade",
            )
            if choice == 0:
                break
            if choice == 1:
                net, count = self._play_loop(session, ui, state)
                session_net += net
                plays += count
                persist_arcade(session, state)
            elif choice == 2:
                self._redeem_loop(session, ui, state)
                persist_arcade(session, state)
            elif choice == 3:
                self._show_high_scores(ui, state)
                ui.pause()

        persist_arcade(session, state)
        if plays:
            session.record_result(self.info.id, session_net, bets=plays)
        ui.pause()

    def _play_loop(self, session: PlayerSession, ui, state) -> tuple[int, int]:
        labels = [f"{g.title}, {g.cost} chips ({g.classic.lower()})" for g in ARCADE_GAMES]
        pick = ui.menu_choice(labels, title="Select cabinet:")
        if pick == 0:
            return 0, 0
        game = ARCADE_GAMES[pick - 1]
        if session.wallet.balance < game.cost:
            ui.error(f"Need {game.cost} chips to play.")
            ui.pause()
            return 0, 0
        if not session.wallet.debit(game.cost, self.info.id, f"Arcade: {game.title}"):
            ui.error("Insufficient chips.")
            ui.pause()
            return 0, 0

        ui.banner(game.title)
        ui.dim(game.blurb)
        ui.dim(game.controls)
        ui.dim(f"A run pays up to {game.cost} tickets and {run_prize(game, game.par)[1]} chips back, both at {game.par:,} points.")
        run = run_cabinet(game.id, ui)
        tickets, payout = run_prize(game, run.score, cleared=run.cleared)
        new_high = state.record_play(game.id, run.score, tickets, name=session.player_name, level=run.level)
        if payout > 0:
            session.wallet.credit(payout, self.info.id, f"{game.title} coin back")
        ui.print(f"\nFinal score: {run.score:,}")
        if new_high:
            ui.success("Your best yet.")
        ui.print(f"You earn {tickets} ticket{'' if tickets == 1 else 's'}, {state.tickets} in all.")
        if payout > 0:
            ui.success(f"You get {payout} chip{'' if payout == 1 else 's'} of your coin back.")
        ui.pause()
        return payout - game.cost, 1

    def _redeem_loop(self, session: PlayerSession, ui, state) -> None:
        while True:
            ui.banner("Prize counter")
            ui.print(f"Tickets: {state.tickets}")
            labels = []
            for offer in REDEEM_OFFERS:
                status = ""
                if offer.kind == "flag" and offer.flag and state.flags.get(offer.flag):
                    status = " [owned]"
                labels.append(f"{offer.label}, {offer.cost_tickets} tickets{status}")
            pick = ui.menu_choice(labels, title="Pick a prize:")
            if pick == 0:
                break
            offer = REDEEM_OFFERS[pick - 1]
            result = state.redeem(offer.id)
            if not result["ok"]:
                ui.error(result["message"])
                ui.pause()
                continue
            flag = result.get("flag")
            if flag:
                _apply_redeem_flag(session, flag)
            chips = int(result.get("chips") or 0)
            if chips > 0:
                session.wallet.credit(chips, self.info.id, f"Prize counter: {offer.label}")
            ui.success(result["message"])
            ui.pause()

    def _show_high_scores(self, ui, state) -> None:
        ui.print("\nHigh scores")
        if not state.high_scores:
            ui.dim("No scores yet. Play a cabinet.")
            return
        for game in ARCADE_GAMES:
            rows = state.scoreboards.get(game.id) or [{"name": "You", "score": state.high_scores.get(game.id, 0)}]
            ui.print(f"  {game.title}")
            for place, row in enumerate(rows[:3], start=1):
                ui.print(f"    {place}. {row['name']:<14} {row['score']:>9,}")
