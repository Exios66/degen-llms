# mandalay-bay

**The Mandalay Bay**: a satirical Las Vegas resort simulator for the terminal.

Play blackjack, Texas Hold'em, roulette, craps, 37 slot machines, the lottery, a sports book, a trading floor, arcade cabinets, horse racing and equestrian events from one chip wallet. Leave the casino floor to check into the hotel, visit the pool complex and restaurants, and climb the MGM Rewards tiers.

## Install

The package is not published on PyPI yet. Install it from source:

```bash
pip install "git+https://github.com/Exios66/degen-llms.git"
mandalay-bay            # the resort
blackjack --quick       # standalone blackjack table
```

Or from a clone:

```bash
git clone https://github.com/Exios66/degen-llms.git
cd degen-llms
pip install -e .        # or run without installing: python3 -m mandalay_bay
```

## Requirements

Python 3.11+ (standard library only at runtime).

## Saves

Five save slots, stored as JSON files in `~/.mandalay_bay/saves/` (override with `--save-dir` or `MANDALAY_BAY_SAVE_DIR`). Use `--slot N`, `--new-save`, `--no-save` and `--list-saves` to manage them.

CLI saves are separate from the browser versions below. The web terminal and the pixel RPG share saves with each other in browser `localStorage`. The CLI cannot load those saves, and the browser cannot load CLI saves.

## Play in the browser

- Web terminal: https://exios66.github.io/degen-llms/
- Pixel RPG: https://exios66.github.io/degen-llms/rpg/

## Source & docs

- Repository: https://github.com/Exios66/degen-llms
- Wiki: https://github.com/Exios66/degen-llms/wiki

## Disclaimer

Unofficial fan-made parody; not affiliated with or endorsed by MGM Resorts or any other brand named. Satire with adult themes (gambling, drinking). No real money is involved.

## License

MIT. See `LICENSE` in the repository root.
