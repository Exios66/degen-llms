# Credits and third-party notices

The Mandalay Bay is MIT-licensed original work (see [`LICENSE`](LICENSE)), except for the third-party assets and libraries below, which keep their own licenses.

## Trademarks and parody

The Mandalay Bay is an unofficial fan-made parody; it is not affiliated with or endorsed by MGM Resorts or any other brand named. Resort, casino, restaurant, rideshare and rewards-program names are used only to set the satirical scene. All trademarks belong to their owners. No real money is wagered.

## Art assets in this repository

| Asset | Where | Author | License |
|-------|-------|--------|---------|
| Playing Cards Pack (56 card sprites) | [`docs/assets/cards/`](docs/assets/cards/) | [Kenney](https://kenney.nl/assets/playing-cards-pack) | CC0 1.0 (public domain). See [`ATTRIBUTION.md`](docs/assets/cards/ATTRIBUTION.md) and [`LICENSE-kenney.txt`](docs/assets/cards/LICENSE-kenney.txt). |

Everything else visual is first-party: the RPG's maps, tiles and character sprites are drawn procedurally at runtime (`docs/rpg/js/systems/TextureFactory.js`), and the favicon, social preview images, wiki screenshots and docs figures are project work.

## Libraries and fonts loaded at runtime

Nothing below is vendored in the repository; browsers fetch it from the CDN.

| Library / font | Used by | Loaded from | License |
|----------------|---------|-------------|---------|
| [Phaser](https://phaser.io/) 3.80.1, © Richard Davey / Phaser Studio | Pixel RPG (`docs/rpg/`) | cdn.jsdelivr.net | MIT |
| [JetBrains Mono](https://fonts.google.com/specimen/JetBrains+Mono) | Web terminal, RPG | Google Fonts | SIL Open Font License 1.1 |
| [Cormorant Garamond](https://fonts.google.com/specimen/Cormorant+Garamond) | Web terminal | Google Fonts | SIL Open Font License 1.1 |
| [Manrope](https://fonts.google.com/specimen/Manrope) | Web terminal | Google Fonts | SIL Open Font License 1.1 |
| [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) | Pixel RPG | Google Fonts | SIL Open Font License 1.1 |

The Python CLI uses only the standard library.

## Data references

| Reference | Used for |
|-----------|----------|
| [Poker Hand dataset](https://archive.ics.uci.edu/dataset/158/poker+hand), UCI Machine Learning Repository (also on [Kaggle](https://www.kaggle.com/datasets/joogollucci/poker-hands-dataset)), CC BY 4.0 | Hand-class encoding in `poker/hand_eval.py` and `docs/js/holdem/hand_eval.js`; a few sample rows in `tests/test_poker_hand_eval.py` |

## Build, test and docs tooling

Not shipped with the game: [esbuild](https://esbuild.github.io/) (MIT) bundles the GitHub Pages build, [Playwright](https://playwright.dev/) (Apache-2.0) drives the browser tests, [pytest](https://pytest.org/) (MIT) and [Ruff](https://docs.astral.sh/ruff/) (MIT) test and lint the Python, and [Quarto](https://quarto.org/) renders the docs site.
