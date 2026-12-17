# Getting Started

![Main casino lobby — web terminal entry](images/casino-floor.png)

## Requirements

- **Python 3.11+**
- No third-party runtime dependencies (stdlib only)
- Optional: `pytest` for running tests

## Installation

Clone the repository and run directly — no install step required:

```bash
git clone https://github.com/Exios66/degen-llms.git
cd degen-llms
python3 -m mandalay_bay
```

Optional editable install:

```bash
pip install -e ".[dev]"
mandalay-bay
```

## Launch the casino

```bash
python3 -m mandalay_bay
```

You begin at the **Save Library** to load an existing save or create a new one (5 slots). Default starting balance for new saves is **$1,000**.

### Command-line options

| Flag | Default | Description |
|------|---------|-------------|
| `--chips N` | 1000 | Starting chips for **new** saves |
| `--name "Name"` | Guest | Default player name for new saves |
| `--slot N` | — | Load save slot 1–5 directly (an empty or damaged slot exits with status 2) |
| `--new-save` / `--new` | off | Create a new save in `--slot N` (asks before overwriting) |
| `--save-label "Label"` | — | Label for `--slot N --new-save` |
| `--no-save` | off | Play an ephemeral session; nothing is written (`--slot` is ignored with a warning) |
| `--list-saves` | off | Print the save library and exit |
| `--save-dir PATH` | `~/.mandalay_bay/saves` | Custom save directory |
| `--no-color` | off | Disable ANSI terminal colors |
| `--ascii` | off | Pure-ASCII output; switched on automatically when the terminal is not UTF-8 |
| `--no-intro` | off | Skip the welcome screen |

`--new-save` or `--save-label` without `--slot` is a usage error (exit status 2).

Examples:

```bash
python3 -m mandalay_bay --list-saves
python3 -m mandalay_bay --slot 2
python3 -m mandalay_bay --slot 1 --new-save --name "Ace" --chips 5000 --save-label "High Roller"
python3 -m mandalay_bay --save-dir ./my_saves
python3 -m mandalay_bay --no-save --no-intro    # quick throwaway visit
```

## Play in the browser

No install required:

| Surface | URL |
|---------|-----|
| Web terminal | https://exios66.github.io/degen-llms/ |
| Pixel RPG | https://exios66.github.io/degen-llms/rpg/ |

Browser saves use `localStorage` key `mandalay-bay-library`, shared between the terminal and the RPG. They are separate from CLI saves.

## Standalone blackjack

Blackjack can be played outside the casino hub:

```bash
python3 -m blackjack
python3 -m blackjack --quick --bots 3 --seat 2
python3 -m blackjack --quick --rounds 10       # auto-play 10 hands with basic strategy, then exit
python3 -m blackjack --help
```

When played inside The Mandalay Bay, blackjack shares your casino chip wallet.

## First visit walkthrough

1. **Save Library** — one row per slot (`Load Slot N` or `New save in Slot N`), then `Delete a save` and `0) Exit without playing`
2. **Welcome screen** — overview of the floor and your chips (skip with `--no-intro`)
3. **Main lobby** — 19 numbered options: the eight floors (1–8), then Casino Floor shopping & bars, Cashier, Offshore Account, Staff Manifest, Player Stats, Save Game, Exit to Hotel, MGM Rewards, Explore Resort (RPG), Casino Guide, Leave Casino
4. **Explore a floor** — e.g. Table Games → Blackjack
5. **Play** — wager chips; progress auto-saves when you return to the lobby
6. **Save Game** — manual save from the lobby (option 14)
7. **Leave Casino** — auto-saves and exits (option 19)

See [Save Slots](Save-Slots) for full save system documentation.

## Running tests

```bash
pip install -e ".[dev]"
python3 -m pytest -q    # 490+ tests
```

See [Testing](Developer-Guide) for details.

## GitHub Pages (web terminal + RPG)

The browser terminal and pixel RPG live in `docs/` and publish to **https://exios66.github.io/degen-llms/** from the **`gh-pages`** branch `/docs` folder.

**One-time setup:** Repository **Settings → Pages → Deploy from branch → `gh-pages` → `/docs`.**

Deploys are manual (no push or schedule trigger):

```bash
bash scripts/deploy-gh-pages.sh
# or: gh workflow run deploy-gh-pages.yml   # workflow_dispatch only
```

- Web terminal: `/` (`docs/index.html`)
- Pixel RPG: `/rpg/` (`docs/rpg/index.html`)

The browser surfaces keep their own saves in `localStorage`; CLI saves are separate files and do not carry over. See [Save Slots](Save-Slots).

## Next steps

- Read the [Player Guide](Player-Guide) for every menu and dialog
- Review [Chip Economy](Chip-Economy) for wallet behavior
- Use the in-game **Casino Guide** for quick reference (CLI lobby option 18; on the web it is on the hub and the save library)
