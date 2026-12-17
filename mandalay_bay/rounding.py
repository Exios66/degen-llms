"""Rounding helpers shared with the browser engine."""

from __future__ import annotations

import math


def round_half_up(value: float) -> int:
    """Round like JavaScript ``Math.round``: halves go toward +infinity.

    Python's built-in ``round`` uses banker's rounding (``round(4.5) == 4``),
    which made shared chip and odds math differ from docs/js by one unit.
    """
    return int(math.floor(value + 0.5))
