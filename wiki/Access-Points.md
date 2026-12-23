# Ways to Play

Every way to play The Mandalay Bay, and every place to read about it.

_Unofficial fan-made parody; not affiliated with or endorsed by MGM Resorts or any other brand named. For adults 18 and over. All chips are play money._

## Play

| | Where | You need | Saves |
|---|-------|----------|-------|
| **The casino** | https://exios66.github.io/degen-llms/ | A browser | In the browser |
| **The resort walk** | https://exios66.github.io/degen-llms/rpg/ | A browser, with WebGL for the 3D view | The same saves as the casino |
| **The Python CLI** | `python3 -m mandalay_bay` | Python 3.11 or later | `~/.mandalay_bay/saves/` |
| **Blackjack only** | `python3 -m blackjack` | Python 3.11 or later | None |

**Not sure where to start?** Open the casino. It has every game and service in one lobby, and a link into the walk.

![The casino lobby, with pictures of each floor and the chip balance at the top](https://raw.githubusercontent.com/Exios66/degen-llms/main/docs/assets/screenshots/lobby.jpg)

## Links straight to a place

Add these to the address of the casino.

| To open | Address |
|---------|---------|
| The hotel, after you pick a save | https://exios66.github.io/degen-llms/?view=hotel-lobby |
| The hotel, as a guest | https://exios66.github.io/degen-llms/?guest=1&view=hotel-lobby |
| The Casino Guide | https://exios66.github.io/degen-llms/?guest=1&view=casino-guide |
| The odds room | https://exios66.github.io/degen-llms/?guest=1&view=odds-room |

| Option | Works in | What it does |
|--------|----------|--------------|
| `guest=1` | Both | Starts a visit that is not saved |
| `slot=1` to `slot=5` | Both | Opens a save slot |
| `chips=5000` | Both | Starting chips for a guest. From 0 to 1,000,000 |
| `skipIntro=1` | Both | Skips the title screen |
| `name=Ace` | Casino | The guest's name |
| `view=` | Casino | Opens a screen. An unknown name shows a "Wrong Floor" page with a way back |
| `archetype=local` | Walk | Picks a guest type: `weekend_warrior`, `high_roller`, `convention_goer` or `local` |
| `quality=low` | Walk | Sets the graphics level: `low`, `medium`, `high` or `ultra` |

## Python CLI commands

```bash
git clone https://github.com/Exios66/degen-llms.git
cd degen-llms

python3 -m mandalay_bay                                    # Choose a save and walk in
python3 -m mandalay_bay --no-save                          # Play without saving
python3 -m mandalay_bay --list-saves                       # Show your saves
python3 -m mandalay_bay --slot 1 --new-save --name "Ace"   # Start a save in slot 1
python3 -m blackjack                                       # Blackjack only
```

## Which saves are shared

| Between | Shared? |
|---------|---------|
| The casino and the resort walk | Yes, in the same browser |
| Two browsers or two devices | No |
| The browser and the Python CLI | No |

See [Save Slots](Save-Slots).

## Read

| Where | What |
|-------|------|
| [Documentation site](https://019f9a67-d5c9-226b-b6b1-a86d1655be69.share.connect.posit.cloud/) | These guides as a website |
| [GitHub Wiki](https://github.com/Exios66/degen-llms/wiki) | The same topics on GitHub |
| [Source code](https://github.com/Exios66/degen-llms) | Everything, including the guides |
| The Casino Guide, inside the game | Rules, controls and odds |

## For maintainers

Each copy is published by hand.

| What | How |
|------|-----|
| The live game | `bash scripts/deploy-gh-pages.sh` copies `docs/` to the `gh-pages` branch, which GitHub Pages serves from `/docs` |
| The wiki | `bash scripts/sync-github-wiki.sh` |
| The documentation site | `quarto render`, then the [publishing notes](https://github.com/Exios66/degen-llms/blob/main/dev-notes/posit-publish.md) |
