# Arcade Alley

Four playable cabinets, each a small game with its own levels, sounds and high-score table. They open full screen from the casino floor and inside the resort walk.

## Cabinets

| Game | Kind | Cost | Goal |
|------|------|------|------|
| **Strip Cross** | Road crossing | 5 chips | Cross six lanes and the lagoon, fill five hotel doors, move to a faster block |
| **Neon Invaders** | Shooter | 10 chips | Clear waves of old signs behind crumbling hotel shields |
| **High-Roller Breakout** | Brick breaker | 10 chips | Eight walls of cards, silver and brass bricks, falling power-ups |
| **Showgirl Beat** | Rhythm | 15 chips | Three songs in three difficulties, played on the beat |

Opening a cabinet is free: it plays itself behind the rules until you press Play. The coin goes in when the countdown ends. **Esc** pauses; ending a run early settles it with the score so far.

Controls are keyboard, touch and gamepad. The games step at a fixed 120 Hz, so a 60 Hz and a 144 Hz screen play the same game. Showgirl Beat is judged against the audio clock, with windows of 48, 92 and 140 ms either side of a note.

## What a run pays

At a cabinet's par score (1,500 for Strip Cross, 5,000 for Neon Invaders and Breakout, 6,000 for Showgirl Beat) a run pays its full strip of tickets, one per chip of the cost, and half the coin back. Nothing pays more than that. The best chip prize is worth about 0.42 chips a ticket, so even a perfect run returns less than its coin.

| Prize | Tickets |
|-------|---------|
| Welcome drink refill (once) | 25 |
| Free-spin voucher (once) | 40 |
| 50 chips | 125 |
| 150 chips | 360 |
| Keepsakes for the shelf: token, fuzzy dice, snow globe, neon flamingo, reef shark | 30 to 300 |

Play counts as a wager for MGM Rewards.

## Saves

Tickets, the ten best runs on each cabinet, song grades and prizes are saved with the player (`session.arcadeData` on the web, `session.arcade` in the CLI, `arcade` in the save file).

## Code

| Path | Role |
|------|------|
| `docs/js/arcade/catalog.js` | Costs, par scores, prizes (mirrored in `mandalay_bay/arcade_catalog.py`) |
| `docs/js/arcade/ArcadeCabinetOverlay.js`, `CabinetShell.js` | Coin, settling, and the frame every cabinet plays in |
| `docs/js/arcade/engine/` | Fixed-step runner, drawing, effects, gamepad, synthesiser |
| `docs/js/arcade/beat/` | Rhythm engine, songs and note charts, stage scenery |
| `docs/js/arcade/games/` | The four games |
| `docs/js/ui/arcade-renderers.js` | The alley and the prize counter |
| `mandalay_bay/activities/arcade.py`, `mandalay_bay/arcade_games.py` | Turn-by-turn versions for the terminal |

The House of Blues stage and Strip Drive in the resort walk use the same frame and runner: see [[Pixel-RPG-Simulator]].

See also [[Casino-Offerings]] and [[Player-Guide]].
