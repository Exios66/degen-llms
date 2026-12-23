# Arcade Alley

Four cabinets, each a small game with its own levels, sounds and high-score table. They open full screen, both in the casino and in the resort walk.

## Cabinets

| Game | Kind | Cost | Goal |
|------|------|------|------|
| **Strip Cross** | Road crossing | 5 chips | Cross six lanes and the lagoon, fill five hotel doors, move to a faster block |
| **Neon Invaders** | Shooter | 10 chips | Clear waves of old signs behind crumbling hotel shields |
| **High-Roller Breakout** | Brick breaker | 10 chips | Eight walls of cards, silver and brass bricks, falling power-ups |
| **Showgirl Beat** | Rhythm | 15 chips | Three songs in three difficulties, played on the beat |

Looking is free. A cabinet plays itself behind the rules until you press Play, and your coin goes in when the countdown ends. `Esc` pauses. If you end a run early, you are paid for the score so far.

You can play with a keyboard, a touch screen or a gamepad. The games run at a fixed 120 steps a second, so they play the same on a slow screen and a fast one. Showgirl Beat listens to the music clock, and calls a hit perfect within 48 milliseconds, great within 92 and good within 140.

## What a run pays

Each cabinet has a par score.

| Game | Par |
|------|-----|
| Strip Cross | 1,500 |
| Neon Invaders | 5,000 |
| High-Roller Breakout | 5,000 |
| Showgirl Beat | 6,000 |

At par, a run pays one ticket for every chip it cost, and half the coin back. Nothing pays more than that. A ticket is worth at most about 0.42 chips at the prize counter, so even a perfect run returns a little less than its coin. You play for fun and for the shelf.

| Prize | Tickets |
|-------|---------|
| Welcome drink refill (once) | 25 |
| Free-spin voucher (once) | 40 |
| 50 chips | 125 |
| 150 chips | 360 |
| Keepsakes: token, fuzzy dice, snow globe, neon flamingo, reef shark | 30 to 300 |

What you spend on the cabinets counts toward your MGM Rewards tier.

## Saves

Tickets, the ten best runs on each cabinet, song grades and prizes are kept in your save.

## In the resort walk

The cabinets stand in The Shoppes at Mandalay Place. The House of Blues stage and Strip Drive are two more games of the same kind, found only in the walk. See [The Resort Walk](resort-walk.md).

## In the Python CLI

The CLI has turn-by-turn versions of the four games, with the same costs and prizes.

## In the code

| Path | Role |
|------|------|
| `docs/js/arcade/catalog.js` | Costs, par scores, prizes (mirrored in `mandalay_bay/arcade_catalog.py`) |
| `docs/js/arcade/ArcadeCabinetOverlay.js`, `docs/js/arcade/CabinetShell.js` | Coin, settling, and the frame every cabinet plays in |
| `docs/js/arcade/engine/` | The game clock, drawing, effects, gamepad and sound |
| `docs/js/arcade/beat/` | Rhythm engine, songs and note charts, stage scenery |
| `docs/js/arcade/games/` | The four games |
| `docs/js/ui/arcade-renderers.js` | The alley and the prize counter |
| `mandalay_bay/activities/arcade.py`, `mandalay_bay/arcade_games.py` | The CLI versions |
