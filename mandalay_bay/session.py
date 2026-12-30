from __future__ import annotations

from dataclasses import dataclass, field

from mandalay_bay.chips import ChipWallet


@dataclass
class ActivityStats:
    visits: int = 0
    hands_or_bets: int = 0
    net_winnings: int = 0


@dataclass
class PlayerSession:
    """Persistent casino visit state with unified chip wallet."""

    player_name: str = "Guest"
    wallet: ChipWallet = field(default_factory=lambda: ChipWallet(balance=1000))
    use_color: bool = True
    use_unicode: bool = True
    activity_stats: dict[str, ActivityStats] = field(default_factory=dict)
    slot_id: int | None = None
    slot_label: str = ""
    progressive_pools: dict[str, int] = field(default_factory=dict)
    casino_time_ms: int = 0
    arcade: dict | None = None
    #: Save keys owned by the web build (resort walk state, web sportsbook) that
    #: the CLI carries through untouched. See saves.WEB_ONLY_SAVE_KEYS.
    web_only_state: dict = field(default_factory=dict)

    def stat_for(self, activity: str) -> ActivityStats:
        if activity not in self.activity_stats:
            self.activity_stats[activity] = ActivityStats()
        return self.activity_stats[activity]

    def record_visit(self, activity: str) -> None:
        self.stat_for(activity).visits += 1

    def record_result(self, activity: str, net: int, bets: int = 1) -> None:
        stats = self.stat_for(activity)
        stats.hands_or_bets += bets
        stats.net_winnings += net

    @property
    def has_save_slot(self) -> bool:
        return self.slot_id is not None
