"""Text-mode arcade cabinets for the Python CLI.

Each game runs turn by turn and goes on, level after level, until the player
runs out of lives or walks away. Scores are on the same scale as the web
cabinets, so both share one high-score table and one set of prizes.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import TYPE_CHECKING

from blackjack.rng import SECURE_RANDOM

if TYPE_CHECKING:
    from mandalay_bay.display import TerminalUI

QUIT = {"q", "quit"}
LEFT = {"a", "left"}
RIGHT = {"d", "right"}
FIRE = {"f", "fire", " "}


@dataclass(frozen=True, slots=True)
class ArcadeRun:
    score: int
    level: int
    cleared: bool


# --- Strip Cross -------------------------------------------------------------

CROSS_COLS = 9
CROSS_START = 9
CROSS_DOORS = (0, 2, 4, 6, 8)
#: Traffic lanes from the kerb up, with the way each one runs.
CROSS_LANES = {8: 1, 7: -1, 6: 1, 4: -1, 3: 1, 2: -1}


def _cross_traffic(level: int) -> dict[int, list[int]]:
    """Two cars a lane, never bumper to bumper; busier lanes get a third from block three."""
    traffic = {}
    for index, row in enumerate(CROSS_LANES):
        cars = 3 if level >= 3 and index % 2 else 2
        first = SECURE_RANDOM.randrange(CROSS_COLS)
        gap = CROSS_COLS // cars
        traffic[row] = [(first + i * gap) % CROSS_COLS for i in range(cars)]
    return traffic


def _cross_speed(row: int, level: int) -> int:
    """One more lane runs double speed on every block after the first."""
    fast = [6, 3, 7, 2, 8, 4][: level - 1]
    return 2 if row in fast else 1


def play_strip_cross(ui: TerminalUI) -> ArcadeRun:
    """Cross six lanes and fill five doors to reach the next block."""
    level, lives, score = 1, 3, 0
    doors: set[int] = set()
    traffic = _cross_traffic(level)
    col, row = CROSS_COLS // 2, CROSS_START
    furthest, turns = row, 0

    def render() -> None:
        ui.print("")
        for r in range(CROSS_START + 1):
            cells = ["·"] * CROSS_COLS
            if r == 0:
                cells = ["#"] * CROSS_COLS
                for door in CROSS_DOORS:
                    cells[door] = "x" if door in doors else "★"
            for car in traffic.get(r, ()):
                cells[car] = "▓"
            if r == row:
                cells[col] = "@"
            arrow = {1: ">", -1: "<"}.get(CROSS_LANES.get(r, 0), " ")
            ui.print(f"  {''.join(cells)} {arrow * (_cross_speed(r, level) if r in CROSS_LANES else 0)}")
        ui.print(f"  Block {level}, lives {lives}, score {score:,}, doors left {len(CROSS_DOORS) - len(doors)}")

    def drive() -> bool:
        """Move the traffic one turn. True when a car runs through the player's square."""
        hit = False
        for r, way in CROSS_LANES.items():
            for _ in range(_cross_speed(r, level)):
                traffic[r] = [(car + way) % CROSS_COLS for car in traffic[r]]
                hit = hit or (r == row and col in traffic[r])
        return hit

    ui.print("\nStrip Cross. Get to an open door (★) at the top. Traffic (▓) moves after you do.")
    while lives > 0:
        render()
        move = ui.prompt("Move: ").strip().lower()
        if move in QUIT:
            break
        steps = {"w": (0, -1), "up": (0, -1), "s": (0, 1), "down": (0, 1), "a": (-1, 0), "left": (-1, 0),
                 "d": (1, 0), "right": (1, 0), "x": (0, 0), "wait": (0, 0)}
        if move not in steps:
            ui.error("Use W, A, S, D to move, X to wait or Q to stop.")
            continue
        turns += 1
        dc, dr = steps[move]
        to_col = max(0, min(CROSS_COLS - 1, col + dc))
        to_row = max(0, min(CROSS_START, row + dr))
        if to_row == 0 and (to_col not in CROSS_DOORS or to_col in doors):
            ui.dim("No open door there.")
            to_col, to_row = col, row
        ran_into = to_col in traffic.get(to_row, ())
        col, row = to_col, to_row
        if ran_into or drive():
            lives -= 1
            ui.error("A taxi clips you. Back to the kerb." if lives else "A taxi clips you. That was your last life.")
            col, row, furthest, turns = CROSS_COLS // 2, CROSS_START, CROSS_START, 0
            continue
        if row < furthest:
            score += 10 * (furthest - row)
            furthest = row
        if row == 0:
            score += 50 * level + 5 * max(0, 30 - turns)
            doors.add(col)
            ui.success("Home. One more door filled.")
            col, row, furthest, turns = CROSS_COLS // 2, CROSS_START, CROSS_START, 0
            if len(doors) == len(CROSS_DOORS):
                score += 250 * level
                level += 1
                doors.clear()
                traffic = _cross_traffic(level)
                ui.success(f"Every door filled. On to block {level}.")
    return ArcadeRun(score, level, level > 1)


# --- Neon Invaders -----------------------------------------------------------

INVADER_WIDTH = 17
INVADER_GROUND = 8


def play_neon_invaders(ui: TerminalUI) -> ArcadeRun:
    """Signs march across, step down at each edge and drop bolts. Shoot the lowest one above you.

    They pause for breath every second turn on the first wave, every third on the
    second, and less and less often after that.
    """
    wave, lives, score, streak = 1, 3, 0, 0
    truck = INVADER_WIDTH // 2

    def line_up() -> set[tuple[int, int]]:
        drop = min(wave - 1, 2)
        return {(c * 2, r + drop) for r in range(3) for c in range(6)}

    signs, way = line_up(), 1
    bolts: list[tuple[int, int]] = []
    turn = 0

    def render() -> None:
        grid = [[" "] * INVADER_WIDTH for _ in range(INVADER_GROUND + 1)]
        for c, r in bolts:
            grid[r][c] = "!"
        for c, r in signs:
            grid[r][c] = "V"
        grid[INVADER_GROUND][truck] = "^"
        ui.print("")
        for cells in grid:
            ui.print("  " + "".join(cells))
        ui.print(f"  Wave {wave}, signs {len(signs)}, lives {lives}, score {score:,}, marching {'right' if way > 0 else 'left'}")

    ui.print("\nNeon Invaders. Clear the signs (V) before they land. Step out from under bolts (!).")
    while lives > 0:
        render()
        cmd = ui.prompt("Action: ").strip().lower() or "f"
        if cmd in QUIT:
            break
        if cmd in LEFT:
            truck = max(0, truck - 1)
        elif cmd in RIGHT:
            truck = min(INVADER_WIDTH - 1, truck + 1)
        elif cmd in FIRE:
            above = [sign for sign in signs if sign[0] == truck]
            if above:
                target = max(above, key=lambda sign: sign[1])
                signs.discard(target)
                streak += 1
                score += 50 * wave + 5 * min(streak, 10)
                ui.success("Lights out.")
            else:
                streak = 0
                ui.dim("Missed.")
        else:
            ui.error("Use A, D, F or Q.")
            continue

        if not signs:
            score += 200 * wave
            wave += 1
            signs, way, bolts = line_up(), 1, []
            ui.success(f"Wave cleared. Wave {wave} rolls in lower and angrier.")
            continue

        turn += 1
        columns = [c for c, _ in signs]
        at_edge = max(columns) == INVADER_WIDTH - 1 if way > 0 else min(columns) == 0
        if turn % (wave + 1):
            signs = {(c, r + 1) for c, r in signs} if at_edge else {(c + way, r) for c, r in signs}
            way = -way if at_edge else way
        if any(r >= INVADER_GROUND for _, r in signs):
            ui.error("The signs reached the Strip.")
            break

        struck = False
        falling = []
        for c, r in bolts:
            path = range(r + 1, min(r + 2, INVADER_GROUND) + 1)
            struck = struck or (c == truck and INVADER_GROUND in path)
            if r + 2 < INVADER_GROUND:
                falling.append((c, r + 2))
        bolts = falling
        if SECURE_RANDOM.random() < min(0.6, 0.15 + 0.07 * wave):
            c, r = SECURE_RANDOM.choice(sorted(signs))
            r = max(rr for cc, rr in signs if cc == c)
            if r + 1 < INVADER_GROUND:
                bolts.append((c, r + 1))
        if struck:
            lives -= 1
            streak = 0
            bolts = []
            ui.error("A bolt hits the truck." if lives else "A bolt hits the truck. That was your last life.")
    return ArcadeRun(score, wave, wave > 1)


# --- High-Roller Breakout ----------------------------------------------------

BREAKOUT_LAST_COL = 10
BREAKOUT_RAIL_ROW = 6


def play_high_roller_breakout(ui: TerminalUI) -> ArcadeRun:
    """A chip, a rail and a wall of cards. The chip moves once a turn, and faster on later walls."""
    wall, lives, score = 1, 3, 0
    rail = 5
    combo = 0

    def build() -> set[tuple[int, int]]:
        return {(c, r) for r in range(3) for c in range(1, BREAKOUT_LAST_COL)}

    bricks = build()
    ball, way, held = (rail, BREAKOUT_RAIL_ROW - 1), (1, -1), True
    turn = 0

    def render() -> None:
        ui.print("")
        for r in range(BREAKOUT_RAIL_ROW + 1):
            cells = [" "] * (BREAKOUT_LAST_COL + 1)
            for c, br in bricks:
                if br == r:
                    cells[c] = "█"
            if r == BREAKOUT_RAIL_ROW:
                for c in range(max(0, rail - 1), min(BREAKOUT_LAST_COL, rail + 1) + 1):
                    cells[c] = "="
            if r == ball[1]:
                cells[ball[0]] = "●"
            ui.print("  " + "".join(cells))
        ui.print(f"  Wall {wall}, bricks {len(bricks)}, lives {lives}, score {score:,}")

    ui.print("\nHigh-Roller Breakout. Keep the chip (●) off the floor and knock down the cards.")
    while lives > 0:
        render()
        cmd = ui.prompt("Action: ").strip().lower() or "f"
        if cmd in QUIT:
            break
        if cmd in LEFT:
            rail = max(0, rail - 1)
        elif cmd in RIGHT:
            rail = min(BREAKOUT_LAST_COL, rail + 1)
        elif cmd in FIRE:
            held = False
        else:
            ui.error("Use A, D, F or Q.")
            continue
        if held:
            ball = (rail, BREAKOUT_RAIL_ROW - 1)
            continue

        turn += 1
        every = max(2, 7 - wall)
        for _ in range(2 if wall > 1 and turn % every == 0 else 1):
            (c, r), (dx, dy) = ball, way
            if not 0 <= c + dx <= BREAKOUT_LAST_COL:
                dx = -dx
            if r + dy < 0:
                dy = -dy
            if (c + dx, r + dy) in bricks:
                bricks.discard((c + dx, r + dy))
                combo += 1
                score += 50 * wall + 10 * min(combo - 1, 5)
                dy = -dy
                ball, way = (c, r), (dx, dy)
            elif r + dy >= BREAKOUT_RAIL_ROW:
                combo = 0
                if abs(c + dx - rail) > 1:
                    lives -= 1
                    held, way, ball = True, (1, -1), (rail, BREAKOUT_RAIL_ROW - 1)
                    ui.error("The chip drops off the table." if lives else "The chip drops off the table. That was your last one.")
                    break
                # The end of the rail sends the chip back the way it came; the middle lets it run on.
                # It rolls to where it was caught, so it never keeps to one colour of square.
                caught = c + dx
                if caught == rail - 1:
                    dx = -1
                elif caught == rail + 1:
                    dx = 1
                ball, way = (caught, r), (dx, -1)
            else:
                ball, way = (c + dx, r + dy), (dx, dy)
            if not bricks:
                score += 250 * wall
                wall += 1
                bricks = build()
                held, way, ball = True, (1, -1), (rail, BREAKOUT_RAIL_ROW - 1)
                ui.success(f"The wall is down. Here comes wall {wall}.")
                break
    return ArcadeRun(score, wall, wall > 1)


# --- Showgirl Beat -----------------------------------------------------------

BEAT_LABELS = ("KICK", "SNARE", "HAT")
BEAT_PHRASES = 8
#: Lines printed between hearing a phrase and playing it, so it has to be remembered.
CURTAIN_LINES = 40


def play_showgirl_beat(ui: TerminalUI) -> ArcadeRun:
    """Call and response: hear a phrase, then play it back from memory."""
    lives, score, streak, phrase = 3, 0, 0, 1
    ui.print("\nShowgirl Beat. Listen to the phrase, then play it back: 1 kick, 2 snare, 3 hat.")
    while lives > 0 and phrase <= BEAT_PHRASES:
        notes = [SECURE_RANDOM.randrange(3) for _ in range(phrase + 2)]
        ui.print(f"\nPhrase {phrase} of {BEAT_PHRASES}. The band plays:")
        ui.print("  " + "  ".join(BEAT_LABELS[note] for note in notes))
        ui.pause()
        ui.print("\n" * CURTAIN_LINES)
        raw = ui.prompt(f"Your turn, {len(notes)} notes: ").strip().lower()
        if raw in QUIT:
            break
        picks = raw.replace(" ", "")
        if not picks or any(key not in "123" for key in picks):
            ui.error("Play it with 1, 2 and 3, such as 1 2 1 3.")
            streak = 0
            lives -= 1
            continue
        if [int(key) - 1 for key in picks] != notes:
            lives -= 1
            streak = 0
            ui.error("Off beat. The band was playing " + ", ".join(BEAT_LABELS[note].lower() for note in notes) + ".")
            continue
        streak += 1
        score += len(notes) * 50 * min(4, streak)
        ui.success("Clean. The crowd loves it.")
        phrase += 1
    cleared = phrase > BEAT_PHRASES and lives > 0
    if cleared:
        score += 500
        ui.success("Standing ovation.")
    return ArcadeRun(score, min(phrase, BEAT_PHRASES), cleared)


PLAYERS = {
    "strip_cross": play_strip_cross,
    "neon_invaders": play_neon_invaders,
    "high_roller_breakout": play_high_roller_breakout,
    "showgirl_beat": play_showgirl_beat,
}


def run_cabinet(game_id: str, ui: TerminalUI) -> ArcadeRun:
    fn = PLAYERS.get(game_id)
    if fn is None:
        raise ValueError(f"Unknown cabinet: {game_id}")
    return fn(ui)
