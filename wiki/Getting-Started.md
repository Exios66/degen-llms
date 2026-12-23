# Getting Started

![The title screen, with the Strip behind the name of the resort](https://raw.githubusercontent.com/Exios66/degen-llms/main/docs/assets/screenshots/title.jpg)

## Play in the browser

There is nothing to install.

| Version | Address |
|---------|---------|
| **The casino** | https://exios66.github.io/degen-llms/ |
| **The resort walk** | https://exios66.github.io/degen-llms/rpg/ |

Both work on a computer, a tablet or a phone. They share the same saves, so you can play a few hands in one and walk to your room in the other.

### Your first visit to the casino

1. Press **Play now**. You start as a guest with $1,000 in chips. Nothing is kept unless you save.
2. Pick a floor from the lobby. **Table Games**, then **Blackjack**, is a good start.
3. Choose your stakes. **Penny & Low Limit** starts at $1.
4. Play. The odds button on each game shows what the house keeps.
5. Press **0** or **Esc** to go back, and **P** for your phone.
6. To keep your chips, choose **Save game** in the lobby and pick a slot.

### Your first visit to the resort walk

1. Press **Walk in** and choose a save slot or a guest visit.
2. Pick a guest type and what you look like.
3. Walk with the arrow keys or **WASD**, or click or tap where you want to go.
4. Talk to people with **E**. A gold mark over someone's head means they have a quest for you.
5. Press **M** for the map and **Esc** for the menu.

The [Player Guide](Player-Guide) covers every screen and key.

## Play in a terminal

The Python CLI needs **Python 3.11 or newer** and nothing else.

```bash
git clone https://github.com/Exios66/degen-llms.git
cd degen-llms
python3 -m mandalay_bay
```

You begin at the save library. Pick an empty slot, give a name, and you are in the lobby with $1,000. Every menu takes a number, and **0** goes back. Your progress is saved after each activity and when you choose **Leave the casino**.

If you prefer a command of its own:

```bash
pip install -e .
mandalay-bay
```

### Options for the command line

| Option | Default | What it does |
|--------|---------|--------------|
| `--chips N` | 1000 | Starting chips for a new save |
| `--name "Name"` | Guest | Player name for a new save |
| `--slot N` | none | Open save slot 1 to 5 directly |
| `--new-save` or `--new` | off | With `--slot`, create a new save. Asks before it overwrites one |
| `--save-label "Label"` | none | Label for a save made with `--slot N --new-save` |
| `--no-save` | off | Play without saving anything |
| `--list-saves` | off | Print the save library and exit |
| `--save-dir PATH` | `~/.mandalay_bay/saves` | Keep the saves somewhere else |
| `--no-color` | off | No terminal colours |
| `--ascii` | off | Plain ASCII output. Switched on by itself when the terminal is not UTF-8 |
| `--no-intro` | off | Skip the welcome screen |
| `--version` | | Print the version and exit |

`--new-save` and `--save-label` need `--slot`. An empty slot, or one of these options used wrongly, exits with status 2 and says why.

```bash
python3 -m mandalay_bay --slot 1 --new-save --name "Ace" --chips 5000 --save-label "Big weekend"
python3 -m mandalay_bay --no-save --no-intro
```

### Blackjack on its own

The blackjack table can also be played without the resort around it:

```bash
python3 -m blackjack
python3 -m blackjack --quick --bots 3 --seat 2
python3 -m blackjack --quick --rounds 10    # plays 10 hands by the book, then exits
```

## Run the browser versions on your own machine

They are plain files with no build step. Serve the `docs` folder and open the address it prints:

```bash
python3 -m http.server 8000 --directory docs
```

The casino is at `http://localhost:8000/` and the resort walk at `http://localhost:8000/rpg/`.

## Run the tests

```bash
pip install -e ".[dev]"
python3 -m pytest -q
```

[Testing](Developer-Guide) covers the Python suite, the browser tests and what runs in CI.

## Publish the site

The browser versions live in `docs/`. GitHub Pages serves them from the `docs` folder of the `gh-pages` branch, and publishing is done by hand:

```bash
bash scripts/deploy-gh-pages.sh
```

For a fork, first set **Settings, Pages, Deploy from branch** to `gh-pages` and `/docs`.

## Where to go next

- [Player Guide](Player-Guide): every screen and key
- [Save Slots](Save-Slots): where saves live and what they hold
- [Chip Economy](Chip-Economy): the wallet, the cashier and the offshore account
- The **Casino guide** inside the game: in the lobby of every version, and in the save library of the casino
