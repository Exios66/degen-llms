# mandalay-bay

**The Mandalay Bay**: a satirical Las Vegas resort you play in the terminal.

One chip wallet pays for everything: blackjack with side bets, Texas Hold'em, roulette with inside and outside bets, craps with odds, 37 slot machines, the lottery, a sports book with a fight night, a trading floor, arcade cabinets, horse racing, dressage and show jumping. When you have had enough of the casino floor, check into the hotel, spend a day at the pool, book the spa, eat well and climb the players' club.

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

The two browser games below share their own saves, kept in the browser. The CLI cannot load those, and the browser cannot load CLI saves.

## Play in the browser

The same resort, with pictures. Nothing to install.

- The casino, with illustrated tables, machines and an odds card for each game: https://exios66.github.io/degen-llms/
- The resort walk, a 3D stroll through the building with people to meet and quests to finish: https://exios66.github.io/degen-llms/rpg/

## Source and docs

- Repository: https://github.com/Exios66/degen-llms
- Wiki: https://github.com/Exios66/degen-llms/wiki

## Disclaimer

Unofficial fan-made parody; not affiliated with or endorsed by MGM Resorts or any other brand named. Satire for adults (18+), with gambling and drinking among its jokes. No real money is involved.

## License

MIT. See `LICENSE` in the repository root.
