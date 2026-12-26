# Credits and third-party notices

The Mandalay Bay is MIT-licensed original work (see [`LICENSE`](LICENSE)), except for the third-party software and fonts below, which keep their own licenses.

## Trademarks and parody

The Mandalay Bay is an unofficial fan-made parody; it is not affiliated with or endorsed by MGM Resorts or any other brand named. Resort, casino, restaurant, rideshare and rewards-program names are used only to set the satirical scene. All trademarks belong to their owners. No real money is wagered.

## Art and sound

The art and sound are project work, except for the people. The rooms and props are modelled in code ([`docs/js/gfx/`](docs/js/gfx/)). The people and most of their movements come from the Microsoft Rocketbox avatar library named below; they were prepared for the browser, and partly dressed anew, by the scripts in [`scripts/realism/people/`](scripts/realism/people/). Their hats and what they carry are project work. Playing cards, chips, icons and drinks are drawn in code. Music and effects are synthesised with Web Audio ([`docs/js/sound.js`](docs/js/sound.js)). The Las Vegas around the resort ([`docs/assets/skyline/`](docs/assets/skyline/)) is ray-traced from a model built for this project by the scripts in [`scripts/skyline/`](scripts/skyline/), from the map data named below. The pictures in [`docs/assets/venues/`](docs/assets/venues/) are stills of the project's own 3D rooms and props, made by [`scripts/capture-venue-art.cjs`](scripts/capture-venue-art.cjs).

## Software and fonts in this repository

These ship with the site. Nothing is loaded from a CDN when you play.

| Item | Used for | Where | License |
|------|----------|-------|---------|
| [three.js](https://threejs.org/) r188 (npm 0.188.0), © 2010-2026 three.js authors | The 3D rooms, people, races, wheel and dice | [`docs/vendor/three.bundle.js`](docs/vendor/three.bundle.js), a trimmed bundle built by [`scripts/vendor/build-three.sh`](scripts/vendor/build-three.sh) | [MIT](https://github.com/mrdoob/three.js/blob/dev/LICENSE) |
| [meshoptimizer](https://github.com/zeux/meshoptimizer) 0.22 decoder, © 2016-2024 Arseny Kapoulkine | Unpacks the models of the resort's rooms and people | In the three.js bundle | [MIT](https://github.com/zeux/meshoptimizer/blob/master/LICENSE.md) |
| [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) avatar library, © 2020 Microsoft | The guests, dealers and staff, and their movements, changed for this project | [`docs/assets/people/`](docs/assets/people/) | [MIT](docs/assets/people/LICENSE-rocketbox.txt) |
| [Marcellus](https://fonts.google.com/specimen/Marcellus), © 2012 Brian J. Bonislawsky DBA Astigmatic | Names and headings | [`marcellus-latin-400-normal.woff2`](docs/assets/fonts/marcellus-latin-400-normal.woff2) | [SIL Open Font License 1.1](docs/assets/fonts/LICENSE-marcellus.txt) |
| [Figtree](https://fonts.google.com/specimen/Figtree), © 2022 The Figtree Project Authors | Text, buttons and numbers | [`figtree-latin-wght-normal.woff2`](docs/assets/fonts/figtree-latin-wght-normal.woff2) | [SIL Open Font License 1.1](docs/assets/fonts/LICENSE-variable-figtree.txt) |
| [Yellowtail](https://fonts.google.com/specimen/Yellowtail), Astigmatic | Neon signs | [`yellowtail-latin-400-normal.woff2`](docs/assets/fonts/yellowtail-latin-400-normal.woff2) | [Apache License 2.0](docs/assets/fonts/LICENSE-yellowtail.txt) |

The Python CLI uses only the standard library.

## Las Vegas

The model of the city, the pictures made of it and the map in [`docs/js/gfx/vegas/data.js`](docs/js/gfx/vegas/data.js) are built from open data:

- Building outlines, heights and roads: (c) OpenStreetMap contributors, Microsoft and the Overture Maps Foundation, available under the Open Database License (ODbL) 1.0 - [openstreetmap.org/copyright](https://www.openstreetmap.org/copyright).
- Terrain and laser scan: U.S. Geological Survey 3DEP and SRTM, via AWS Open Data.
- Ground colour: contains modified Copernicus Sentinel data 2026.

The database derived from the map (`data.js`) is offered under the same [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

## Data references

| Reference | Used for |
|-----------|----------|
| [Poker Hand dataset](https://archive.ics.uci.edu/dataset/158/poker+hand), UCI Machine Learning Repository (also on [Kaggle](https://www.kaggle.com/datasets/joogollucci/poker-hands-dataset)), CC BY 4.0 | Hand-class encoding in `poker/hand_eval.py` and `docs/js/holdem/hand_eval.js`; a few sample rows in `tests/test_poker_hand_eval.py` |

## Build, test and docs tooling

Not shipped with the game: [esbuild](https://esbuild.github.io/) (MIT) bundles the site and three.js, [Playwright](https://playwright.dev/) (Apache-2.0) drives the browser tests, [pytest](https://pytest.org/) (MIT) and [Ruff](https://docs.astral.sh/ruff/) (MIT) test and lint the Python, and [Quarto](https://quarto.org/) renders the docs site.
