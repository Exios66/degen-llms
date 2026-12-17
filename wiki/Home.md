# The Mandalay Bay Wiki

Welcome to the official wiki for **[degen-llms](https://github.com/Exios66/degen-llms)** — a satirical Las Vegas resort simulator you can play three ways: a Python CLI, a vanilla-JS browser terminal, and a Phaser 3 pixel RPG.

_Unofficial fan-made parody; not affiliated with or endorsed by MGM Resorts or any other brand named._

![Main casino lobby — The Mandalay Bay web terminal](images/casino-floor.png)

*Web terminal main lobby — chip wallet, floor navigation, and resort amenities.*

## Play now

| Surface | Link |
|---------|------|
| **Web terminal** | https://exios66.github.io/degen-llms/ |
| **Pixel RPG** | https://exios66.github.io/degen-llms/rpg/ |
| **CLI** | `python3 -m mandalay_bay` |
| **Project docs site** (Quarto) | https://019f9a67-d5c9-226b-b6b1-a86d1655be69.share.connect.posit.cloud/ |

See [[Access-Points]] for full details on every surface.

📸 **More screenshots:** [[Screenshots-Gallery]]

---

## About the resort

- [[About-The-Mandalay-Bay]] — Vision, tone, and what makes this project unique
- [[Casino-Offerings]] — Every floor, activity, and amenity on property
- [[MGM-Rewards]] — Tier progression, comps, and perks
- [[Resort-Hotel]] — Check-in, rooms, amenities, and day/night cycle
- [[Strip-Ride]] — Limo / Uber / Lyft to Luxor, Excalibur, Bellagio, Circa (web)
- [[Resort-Dining]] — Aureole, Border Grill, Stripsteak capacity overlay
- [[Pool-Complex]] — 11-acre pool expansion, Shark Reef, beach club

---

## Player guides

- [[Getting-Started]] — Install, launch, first visit
- [[Player-Guide]] — Every menu, dialog, and navigation flow
- [[Chip-Economy]] — Wallet, ledger, buy-ins, cash-outs
- [[Save-Slots]] — Save library, CLI flags, RPG state

### Games & activities

- [[Blackjack]]
- [[Table-Games]] — Texas Hold'em, roulette, craps
- [[Slot-Machines]]
- [[Lottery-Counter]]
- [[Sports-Book-and-Prediction-Markets]]
- [[Trading-Floor]]
- [[Arcade-Alley]]
- [[Racing-and-Equestrian]]

---

## Pixel RPG simulator

Walk the resort in a **Pokémon-style pixel overworld** built with Phaser 3.

- [[Pixel-RPG-Simulator]] — Maps, controls, encounters, quests, saves, and expansion roadmap

---

## Developer documentation

- [[Architecture]] — Packages, data flow, activity system
- [[Developer-Guide]] — Adding activities, testing, deployment
- [[RNG-and-Fairness]] — Where randomness comes from; parody slot math

---

## Repository

- **Source:** https://github.com/Exios66/degen-llms
- **License:** MIT
- **Tests:** 490+ pytest cases, plus Node and Playwright suites for the browser

The rules run on two runtimes — Python for the CLI, vanilla ES modules for the browser terminal and the pixel RPG — kept in step by parity tests. The browser surfaces share save slots; CLI saves are separate.
