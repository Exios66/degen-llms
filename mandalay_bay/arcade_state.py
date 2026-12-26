"""Persisted Arcade Alley progress: tickets, scores, song grades and prizes."""
from __future__ import annotations

import time
from dataclasses import dataclass, field

from mandalay_bay.arcade_catalog import OFFER_BY_ID

#: How many of the player's own runs each cabinet remembers.
BOARD_SIZE = 10


@dataclass
class ArcadeState:
    tickets: int = 0
    lifetime_plays: int = 0
    high_scores: dict[str, int] = field(default_factory=dict)
    #: Best runs per cabinet, highest first: ``{name, score, level, at}``.
    scoreboards: dict[str, list[dict]] = field(default_factory=dict)
    #: Best grade per song in the web game. Kept so a CLI save does not lose them.
    grades: dict[str, str] = field(default_factory=dict)
    flags: dict[str, bool] = field(default_factory=dict)

    @classmethod
    def from_dict(cls, data: dict | None) -> ArcadeState:
        if not data:
            return cls()
        return cls(
            tickets=max(0, int(data.get("tickets", 0))),
            lifetime_plays=max(0, int(data.get("lifetimePlays", data.get("lifetime_plays", 0)))),
            high_scores={k: int(v) for k, v in (data.get("highScores") or data.get("high_scores") or {}).items()},
            scoreboards={
                game: [dict(row) for row in rows if isinstance(row, dict) and isinstance(row.get("score"), (int, float))][:BOARD_SIZE]
                for game, rows in (data.get("scoreboards") or {}).items()
                if isinstance(rows, list)
            },
            grades=dict(data.get("grades") or {}),
            flags={k: bool(v) for k, v in (data.get("flags") or {}).items()},
        )

    def to_dict(self) -> dict:
        return {
            "tickets": self.tickets,
            "lifetimePlays": self.lifetime_plays,
            "highScores": dict(self.high_scores),
            "scoreboards": {game: [dict(row) for row in rows] for game, rows in self.scoreboards.items()},
            "grades": dict(self.grades),
            "flags": dict(self.flags),
        }

    def record_play(self, game_id: str, score: int, tickets_earned: int, *, name: str = "You", level: int = 1) -> bool:
        """Book a run. Returns whether it is the player's best on the cabinet."""
        self.lifetime_plays += 1
        self.tickets += max(0, tickets_earned)
        if score > 0:
            row = {"name": str(name)[:14], "score": score, "level": level, "at": int(time.time() * 1000)}
            rows = [*self.scoreboards.get(game_id, []), row]
            self.scoreboards[game_id] = sorted(rows, key=lambda r: -r["score"])[:BOARD_SIZE]
        if score > self.high_scores.get(game_id, 0):
            self.high_scores[game_id] = score
            return True
        return False

    def can_redeem(self, offer_id: str) -> bool:
        offer = OFFER_BY_ID.get(offer_id)
        if not offer:
            return False
        if self.tickets < offer.cost_tickets:
            return False
        if offer.kind == "flag" and offer.flag and self.flags.get(offer.flag):
            return False
        return True

    def redeem(self, offer_id: str) -> dict:
        offer = OFFER_BY_ID.get(offer_id)
        if not offer:
            return {"ok": False, "message": "That prize is not on the shelf."}
        if not self.can_redeem(offer_id):
            if offer.kind == "flag" and offer.flag and self.flags.get(offer.flag):
                return {"ok": False, "message": "You already have that one."}
            return {"ok": False, "message": "Not enough tickets yet."}
        self.tickets -= offer.cost_tickets
        if offer.kind == "chips":
            return {
                "ok": True,
                "message": f"{offer.cost_tickets} tickets for {offer.amount} chips.",
                "chips": offer.amount,
            }
        assert offer.flag
        self.flags[offer.flag] = True
        return {"ok": True, "message": f"{offer.label} is yours.", "chips": 0, "flag": offer.flag}


def ensure_arcade(session) -> ArcadeState:
    raw = getattr(session, "arcade", None)
    if raw is None:
        raw = {}
        session.arcade = raw
    if isinstance(raw, ArcadeState):
        return raw
    state = ArcadeState.from_dict(raw if isinstance(raw, dict) else None)
    session.arcade = state
    return state


def persist_arcade(session, state: ArcadeState) -> None:
    session.arcade = state


def consume_arcade_slot_voucher(session) -> bool:
    """Consume the ticket-shop voucher stored with the portable RPG flags."""
    rpg = (getattr(session, "web_only_state", None) or {}).get("rpg", {})
    flags = rpg.get("flags", {}) if isinstance(rpg, dict) else {}
    if not isinstance(flags, dict) or not flags.get("arcade_slot_voucher"):
        return False
    del flags["arcade_slot_voucher"]
    return True
