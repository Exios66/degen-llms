# About The Mandalay Bay

The Mandalay Bay is a comic Las Vegas resort you can play in a browser or a terminal. You arrive with $1,000 in play chips, and the whole building is open: table games, slots, a sports book, a race track, a hotel room, a pool, three restaurants and a phone full of people who know your name.

_Unofficial fan-made parody; not affiliated with or endorsed by MGM Resorts or any other brand named._

It is satire for adults (18+), with gambling, drinking and a gentleman's club among its jokes. No real money is involved. Chips cannot be bought, won or cashed out for anything real.

![The casino lobby, with a picture card for each of the eight floors and the chip balance along the top](https://raw.githubusercontent.com/Exios66/degen-llms/main/docs/assets/screenshots/lobby.jpg)

## Three ways to play

| Version | What it is | Where |
|---------|------------|-------|
| **The casino** | Illustrated screens for every game and place in the resort, played by mouse, touch, keyboard or gamepad | https://exios66.github.io/degen-llms/ |
| **The resort walk** | The same resort in 3D, seen from above. You walk through it and talk to the people in it | https://exios66.github.io/degen-llms/rpg/ |
| **The Python CLI** | The resort as text menus in a terminal | `python3 -m mandalay_bay` |

The casino and the resort walk share the same saves, so your chips, your room and your rewards card follow you from one to the other. The Python CLI keeps its own save files. See [Save Slots](Save-Slots).

## What is in the building

| Place | What you find there |
|-------|---------------------|
| **Casino floors** | Eight of them: table games, slot machines, lottery, sports book, trading floor, arcade, racing and an equestrian arena |
| **Hotel** | A front desk, three kinds of room, room service, a minibar with opinions and a balcony over the Strip. See [Resort Hotel](Resort-Hotel) |
| **Pool** | A wave pool, hot tubs, cabanas, the Shark Reef, a beach club and a beach rave. See [Pool Complex](Pool-Complex) |
| **Restaurants** | Aureole, Border Grill and Stripsteak. See [Resort Dining](Resort-Dining) |
| **Shops, bars and spa** | 16 shops with 81 things to buy, eight bars and a spa with six treatments |
| **Rooms behind a rope** | The High Limit Salon, the Foundation Room and The Velvet Ledger |
| **The Strip** | A car to Luxor, Excalibur, Bellagio and Circa. See [Strip Ride](Strip-Ride) |

The resort walk lays all of this out as 33 rooms with 78 characters to talk to, 14 quests and 22 secrets. See [The Resort Walk](Resort-Walk).

## How it is meant to feel

**One wallet.** Every bet, dinner, minibar mistake and hotel bill comes out of the same chips. The cashier sells chips and buys them back, and an offshore account keeps winnings out of reach.

**Honest odds.** Each of the eleven betting games has an odds card worked out from the rules that game runs on, so you can read the house edge before you bet. An odds room lets you try a bankroll against any of them, and your statistics show how your luck compares.

**A resort that keeps going.** Two real hours are one resort day. The room is billed at dawn, the check-in rule changes, and people move to different places as the light does.

**A straight face.** The jokes sit inside a working casino. The stakes run from $1 to a tier named after a year of 401(k) contributions, and the front desk is patient about all of it.

## How it is built

The rules exist twice: in Python for the CLI, and in plain JavaScript modules for the browser. Tests compare the two so the shared rules and prices agree. A few things exist only in the browser, such as the rides along the Strip and the resort walk itself.

The 3D rooms are built in code and drawn with three.js, which ships with the project. The browser versions need no build step during development (the live site is bundled when it is published) and load nothing from other sites. Browsers without WebGL get a flat map view of the same rooms. [Architecture](Architecture) explains the rest.

## Map data

The Las Vegas around the resort is a model of the real city, built from open data:

- Building outlines, heights and roads: (c) OpenStreetMap contributors, Microsoft and the Overture Maps Foundation, available under the Open Database License (ODbL) 1.0 - [openstreetmap.org/copyright](https://www.openstreetmap.org/copyright).
- Terrain and laser scan: U.S. Geological Survey 3DEP and SRTM, via AWS Open Data.
- Ground colour: contains modified Copernicus Sentinel data 2026.

## See also

- [Getting Started](Getting-Started): play it in a minute
- [Player Guide](Player-Guide): every screen and every key
- [Casino Offerings](Casino-Offerings): the full list of games
