# Changelog

All notable changes to **degen-llms** (The Mandalay Bay) are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

The resort walk redressed: every room, every guest, the light and the sound.

### Added

- **A pixel art look** for the walk, under Options: big square pixels, a short palette and dark outlines, after the game's first version. The old button code now switches it on
- **Photo mode** (C, the camera button or the menu): move the camera, choose a finish, a pose, the lens and the hour, and save a PNG
- **Overheard chatter** in all 33 rooms, and a title card the first time you walk into each
- **Reflections, contact shadows, light shafts, haze and drifting air** in the 3D view, scaled by graphics level
- **About 200 new props and 160 more things to look at**, from a lantern dragon over the casino to a whale shark over the reef tunnel, with small stories that run from room to room
- **A sound of its own for every room**, and footsteps that change with the floor

### Changed

- **All 33 rooms redressed**, each around one centrepiece, with tall walls, a night skyline and moving traffic
- **People resculpted**: faces with eyes that blink, 18 hairstyles, 30 outfits, 18 hats, luggage, trays and phones, and more to do with their hands
- **Pictures across the casino retaken** in the new rooms: the lobby cards, bars, dining rooms, the club stage, the pool and the hotel
- **The camera** leans the way you walk, and looks lower and wider over the boulevards and the beach

### Fixed

- **Places no longer sound like each other.** The casino's crowd was swelling noise that sounded like the wave pool; crowds are now voices, and casinos have slot machines. All 33 rooms and every casino screen have an ambience of their own, and only places on the water have waves
- Closing the pool, a bar or a restaurant in the casino left its sound playing. The page's own sound now comes back
- Echoes and one-off sounds stop at the door with the rest of the room
- Guests no longer walk below the edge of the picture on the south side of the boulevards
- Portraits no longer go blank after many conversations

## [2.0.0] - 2026-12-23

The resort rebuilt. The walk is now a 3D place, the casino has a new look and full tables, and the betting games show their odds.

### Added

- **The resort walk in 3D**: 33 rooms furnished with props and people modelled in code and drawn with three.js, with lighting, crowds and four graphics quality levels. A flat map view takes over in browsers without WebGL
- **Odds cards** for eleven games, worked out from each game's own rules and paytables (`docs/js/odds/`), and an **odds room** with a bankroll simulator and your own results against what the odds predict
- **Roulette**: splits, streets, corners, six lines, columns and the French bets (voisins, tiers, orphelins). In the High Limit Salon, half of an even-money bet comes back when zero lands
- **Craps**: come and don't come, place, buy, lay, horn and other one-roll bets, and 3-4-5x odds, or 10x in the salon
- **Blackjack**: Perfect Pairs and 21+3 side bets, and optional strategy hints
- **Hold'em**: a choice of one to four opponents, blinds and buy-in, and opponents with their own styles
- **Slots**: wheel, pick, free-game and hold-and-spin features
- **Racing**: exactas, quinellas and trifectas at tote prices, and races, dressage and show jumping to watch in 3D
- **Sports book**: watch a game in a 3D stadium, with close shots and replays, or a fight as it happens; cash out a live ticket, and bet on a fight night card
- **Trading floor**: a live market with price charts, and short futures as well as long
- **Lottery**: foil to rub off the scratch tickets, a Mega jackpot that grows with every draw, and digit bets split between exact order and any order
- **Stables**: brush the eight residents, give them a treat, rename them and meet them again in the races
- **Spa treatments**, and chips from the resort for exploring a quarter, half, three quarters and all of it
- **Four story quests** for the walk (14 in all) and a resort map you can travel from
- **36 achievements**, gamepad support, and an options menu for speed, sound, motion, text size, felt colour, hints, odds and graphics
- **A line on your return** when the page closed in the middle of a hand, throw or spin: what happened, and the amount
- **Touch instructions** in place of keys on phones and tablets
- **Synthesised sound** for the whole resort: table and machine effects, room ambience and a small lounge band
- **Tests**: engine checks for every odds report, a reachability check for every room, and browser suites for the resort, lottery, trading and sports screens

### Changed

- **The casino** has a new design system (`docs/css/casino.css`, with one stylesheet per group of screens in `docs/css/screens/`). The lobby shows pictures of the resort's own rooms, and the tables have felt, chips, cards, dice and wheels. Number keys, Esc and P work as before
- **The walk opens the casino's own screens for every table game**, including roulette and hold'em
- **Arcade cabinets, Strip Drive and the House of Blues stage** rebuilt with new art and music
- **Hotel, pool, dining, bars, shops, the Velvet Ledger and the rewards phone** rebuilt with new screens. Rooms, plates, drinks and bottles are pictures of the project's own 3D models
- **The Strip has a day**: sky, skyline and window light follow the resort clock, and the casino's top bar now shows that clock instead of the time in Las Vegas
- **The Python CLI** has the new roulette, craps, side, tote and fight night bets, the spa and the exploring rewards, in text menus. The French bets and the salon's roulette rule are only in the browser
- **No CDN**: three.js (`docs/vendor/`) and the fonts (`docs/assets/fonts/`) are served with the site
- **Guide renamed**: `docs/pixel-rpg.md` is now `docs/resort-walk.md`, and the docs site redirects from the old address

### Removed

- Phaser, the tile and sprite art, the Kenney card images and the fonts loaded from Google

### Notes

- Version is 2.0.0 in `pyproject.toml`, `mandalay-bay.toml` and both package `__version__` values
- Existing browser and CLI saves keep working; the browser save version is still 8

## [1.3.0] - 2026-12-16

A bug-sweep and performance release for the live site (#158–#161), followed by a portfolio-readiness pass across all three surfaces.

### Added

- **Web Casino Guide** — in-app rules and controls (11 sections), reachable from the hub and the save library
- **Keyboard menus in the web terminal** — 1–9 pick the numbered option, 0 / Esc go back, focus is kept across re-renders
- **Pixel RPG guest-type perks** — Weekend Warrior first-win slot bonus, High Roller salon access at 5,000 chips, Convention Goer buy-in bonus (Local keeps the back-hall shortcut); applied only to a guest type chosen in the RPG
- **RPG Trainer Card wardrobe** — change skin, hair and outfit from the START menu (guest type stays locked); exit-to-terminal now asks first
- **Pit-boss comps** on the CLI, web terminal and RPG after a losing sitting at blackjack, hold'em, roulette, craps or slots, capped at the loss and booked as a `comp` transaction
- **Interactive Velvet Ledger minigames** in the CLI, plus web-matching make-it-rain tip-back odds
- **Credits footer, social preview cards and web manifest** for the live site; `CREDITS.md` for third-party assets, fonts and libraries
- **Tests** — scripted CLI menu walks, a Python/JS cross-engine parity test, `scripts/test-rpg-browser-regressions.py`, semantic RPG world checks, and CI jobs for lint (`ruff check .`), Python 3.11–3.13, packaging, a generated-data drift check, and every Node and Playwright suite (including the RPG browser regressions)
- **Docs** — `scripts/README.md` script index, `dev-notes/` for maintainer notes, fresh chrome-free screenshots in `docs/assets/screenshots/` and the wiki, and a portfolio-style README

### Changed

- **GitHub Pages performance** — bundled JS and CSS for a fast boot, fewer save writes, no idle overworld autosaves (#159)
- **Randomness** — every outcome-deciding roll in the CLI, web terminal and RPG now uses the OS CSPRNG; `Math.random` is linted down to a cosmetic allowlist
- **House of Blues rhythm minigame** rebuilt as call-and-response with a visible pattern and capped daily tips
- **CLI menus** — one `0)` back option per menu; lobby, overview and Casino Guide generated from one source; world-cycle rollovers and overdue charges are reported on return
- **CLI flags** — bad `--slot` / `--new-save` / `--save-label` use exit 2; `--ascii` covers all output and turns on automatically for non-UTF-8 terminals; `blackjack --rounds N` auto-plays basic strategy
- **Shared rules** — half-up rounding to match JavaScript, matching salon and room-upgrade rules, and aligned activity blurbs and comp effects across Python and JS
- **Quarto docs site** reframed as project documentation with the web-terminal palette
- **Repository hygiene** — deploy logs stay local (opt-in commit), deploy scripts no longer write git config, the Posit publish script caches OAuth tokens in a private `~/.config` file instead of `/tmp`, audits and maintainer notes moved to `dev-notes/`, unused `uv.lock` removed, package metadata completed (SPDX license, URLs, classifiers)

### Fixed

- **Casino bug sweep** across CLI, web terminal and RPG — table-game legality, shoe and lottery interruption gaps, bar ledger and folio defects, arcade input edge cases, toast queuing, RPG quest tracking and hold'em escrow (#158)
- **Interrupted wagers** are settled or refunded before results are shown; trading floor menu crash; clean exit when `--save-dir` is not a directory (#161)
- **Pages verifier** clock on macOS; verifier now checks the deployed bundles (#160)
- CLI crashes in Player Stats and the pool menus; browser saves handed to the CLI are refused with a clear message instead of crashing
- Web terminal: `?chips=` crash, bare `?view=` deep links, lost Velvet Ledger results, the exit dead end, a missing blackjack Leave button, and nested 404 page styling
- RPG: Bar Crawl counts any three bars, HUD clock matches the day phase, found eggs save immediately, neighbors have their own dialogue
- Documentation no longer claims that the CLI shares save slots with the browser (the web terminal and RPG share browser saves; the CLI keeps its own)

### Removed

- Unused JS exports and Python functions, the orphaned RPG sprite-sheet pipeline, and the legacy `sync-gh-pages` skill

### Notes

- Version is 1.3.0 in `pyproject.toml`, `mandalay-bay.toml` and both package `__version__` values (kept in sync by a test)
- An unofficial-parody / non-affiliation disclaimer now appears in the README, the web terminal, the RPG title screen and the docs site footer

## [1.2.2] - 2026-08-26

### Added

- **Python CLI gambling parity** — text-mode Arcade Alley cabinets, 37-machine slots catalog synced from web JS, terminal FX pacing, and arcade state in save slots (#155)

### Changed

- **Arcade Alley redeem shop** — ticket perks now wire into casino infrastructure: free-spin voucher consumes on next slot pull, welcome drink refill re-unlocks Sapphire cocktail on Rewards; arcade smoke test added (#154)

### Fixed

- **Web terminal casino audit** — pending-refund parity on leave for sportsbook/trading/racing; slots and roulette finalize in-flight spins; sportsbook wallet typo; blackjack leave/change-save navigation (#156)
- **Phaser RPG hosted games & resort overlays** — shared activity-teardown on exit; stake-tier table limits; pool/bar z-index stacking; strip-limo black-car vs rideshare toggle; horse-sprite smoke test (#157)
- **Strip limo / private driver** — local `menuBtn` helper in strip-limo UI prevents blank-screen crash from room-phone dispatch; strip-limo render smoke test added (#144)

### Documentation

- **Strip Ride guide** — `docs/strip-ride.md` and `wiki/Strip-Ride.md` wired into Quarto nav; hotel, slots, MGM Rewards, and player-guide parity across docs and wiki (#152)

### Notes

- Intentionally excluded: meta-changelog PR (#151), no-op merge #87 (save carry-over already on main via #92), Quarto freeze refresh commits

## [1.2.1] - 2026-07-27

### Changed

- **Strip destination menus** — Luxor, Excalibur, Bellagio, and Circa away casinos use distinct accent colors, typography, and table skins instead of Mandalay Bay cyan chrome (#148)

### Documentation

- Docs / wiki / Posit parity — Strip Ride guide, destination exclusives, Rewards Connect rideshare, viewport notes
- README play section revised with terminal screenshot and Web Casino Terminal GitHub Pages badge (#150)

### Notes

- Intentionally excluded: prior changelog PR (#147) and strip-limo render smoke-test-only PR (#149)

## [1.2.0] - 2026-07-27

### Added

- **Gentleman's Club (Velvet Ledger)** — hotel amenity with bottle-service Ledger Bar and tier/suite/phone access paths (#125, #146)
- **Resort dining overlay** — first-person POV with food/drink sprites, capacity minigame, and per-venue scenery (Aureole wine tower, Border Grill poolside, Stripsteak booth) (#117, #123, #128)
- **First-person bar overlays** for eight lounge environments (Eyecandy, Big Chill, Rhythm & Riffs, Betty's, Skyfall, Ledger Bar, Beach Club, Foundation Room) (#133)
- **Mandalay Beach Pool Complex** graphic fullscreen overlay wired into web terminal hub, amenities, and hotel lobby (#119, #132)
- **Suite balcony POV** Strip smoke-break minigame from any guest room balcony once checked in (#120, #135)
- **Strip Ride / limo travel** to themed away casinos (Luxor, Excalibur, Bellagio, Circa) with exclusive slots and destination branding; Uber/Lyft unlock via Rewards Phone Connect (#141, #142)
- **Rewards Phone audio** — Web Audio SFX, customizable ringtones, and multi-turn call dialogues for all 18 contacts (#140)
- **Trading Floor symbol DB** with category-filtered tape and 1D/1W sparkline charts (#121)
- **Offshore spend decision tree** — life/business expense branches and in-world resort privilege purchases (#126)
- **Interactive PR development graph** on the Quarto / Posit documentation site (#136)
- **Shoppes expansion** — 16 stores / 81 SKUs including Rolex Boutique, Tiffany & Co., Nike, and House of Blues Store (#146)

### Changed

- **Lottery counter** — premium stakes, Powerball selectors, and draw overlays (#113)
- **Arcade Alley** — 2× pixel sprites, FX polish, and CRT readability scaling (#112, #115)
- **Desktop Rewards Phone** — enlarged shell/LCD and wired comp/Connect effects to wallet, dining, and hotel state (#129)
- **Room folio** — minibar and priced room decisions record line items with running total preview (#135)
- **Noir/Chairman tier** auto-applies suite/penthouse comp upgrades without a full Carmen reset (#135)
- **Intoxication max visuals** settle after three minutes (#124)
- **Responsive viewport** — terminal, overlays, and menus size against `100dvh` and safe-area tokens (#145)
- Posit Connect publish loads credentials from a local env file when dashboard secrets are absent (#139)

### Fixed

- **Strip Drive** road projection into a scanline boulevard (#116)
- **Strip Ride / private driver** blank-screen crash from missing `menuBtn` helper (#143)
- **Casino boot** ES module cache-skew that duplicated `venues.js` instances (#131, #138)
- **Slots spin glitches** — in-place reel updates instead of full `#app` re-render every 90ms (#135)
- **Tier gates** — sync effective lifetime wagered for Gentleman's Club, Foundation Room, and express checkout (#135, #146)
- **Velvet Ledger access** — amenity UI reads live session context instead of stale boot wallet (#146)
- **Pool overlay** menu clipping and text-menu fallback under the graphic overlay (#134)
- **Hotel hallway access**, Carmen front desk replies, and High Limit Salon exclusives (#118, #122)
- **gh-pages live verify** false failure on moved horse canvas helper (#114)
- **Phone comp redeem** triggers immediate persist/render so chips and credits appear in-game (#135)

### Documentation

- Docs parity pass — eight-floor catalog, Arcade Alley wiki, Posit Connect Cloud Agent secret setup (#127, #130)
- README deployment badges and access links updated
- PR graph page wired into Quarto navbar and Overview (#136, #137)

### Notes

- Strip Ride is web-terminal only; the pixel RPG hub is unchanged (#141)
- Intentionally excluded: gh-pages sync log commits and routine Quarto freeze refreshes

## [1.1.0] - 2026-07-26

### Added

- **Trading Floor** — 744 stored futures/options contracts (NYSE, commodities, crypto) with filter chips, paging, and settlement (#105)
- **Market databases** — 337 sports events and 204 prediction scenarios with board paging, parlays, and futures (#105)
- **Trading ticker** — live underlying tape and rotating sparkline chart on web and CLI (#108)
- **Arcade Alley** — four CRT overlay cabinet minigames (Strip Cross, Neon Invaders, High-Roller Breakout, Showgirl Beat) with tickets and skill payouts (#110)
- **Vegas Strip Drive** — OutRun-lite arcade from valet garage via Valet Vic (#106)
- **Craps, Lottery Counter, and expanded prediction markets** on the casino floor (#68)
- **Cabinet-style title/attract scene** for the web terminal with skip flags (#94)
- **Animated Kenney playing-card sprites** on table game displays (#91)
- **Pixel RPG expansion** — web-terminal parity, Pokémon-style systems, and phone controls (#67, #89)
- **Walkable Las Vegas Blvd Strip overworld** with 32 explorable rooms
- **Mobile touch controls** and DS-style 2× pixel rendering for the RPG (#75)
- **RPG character customization**, closer camera, and enhanced NPC dialogue (#76)
- **Guest corridor expansion** with lobby/hallway room access (#86)
- **Quarto Posit Connect Cloud** documentation site (#62, #63)
- **Full GitHub Wiki** with themed sidebar, footer, and web UI screenshots (#71, #74)
- **Cursor skills** — `gh-pages-deploy-loop` (#72), `publish-mandalay-bay-pypi` (#83), `update-docs-parity` (#107)
- **Dedicated `mandalay-bay.toml`** for PyPI publish (#80)
- **Save-profile carry-over** between casino terminal and RPG with shared-slot helpers (#92)
- **GitHub pull request template** (#81)

### Changed

- Cashier buy-in raised to **$1M** per purchase; offshore cash-out up to **$1B** with tier-scaled withdraw limits (#108)
- **Table games** no longer cap max bets by stake tier — wager up to bankroll; slots keep tier/machine caps (#108)
- **MGM Rewards tier thresholds** aligned to docs: Pearl $10k, Gold $50k, Platinum $200k, Noir $500k, Chairman $1M lifetime wagered (#109)
- Major **RPG art upgrades** — SNES-era painterly tiles, animated water, shoreline fringes, contact shadows, and cozy resort atmosphere (#82, #84, #97, #98, #101)
- **32×44 tuxedo procedural characters** with feet-origin zone travel for seamless door/zone transitions (#93, #99)
- **Casino floor legibility** — distinct zones, textures, and signage in the pixel RPG (#77)
- Slot machines **remember last bet amount**; roulette shows **animated spin history** (#66)
- **Texas Hold'em** — full street flow, no-limit raises, 5-max table (#65)
- GitHub Pages deploy switched to **manual skill loop**; automatic workflow disabled (#72, #79)
- **Documentation parity** across wiki, Quarto `docs/`, and README — floor catalog kept aligned with `FLOOR_ORDER` (#102, #107)

### Fixed

- Mobile Rewards Phone opens downward under touch-pad layout; Delano suite wing door connected; Carmen front-desk routing scrollable on phones (#103)
- **Valet garage exit softlock** — strip/elevator wayfinding signs, path ramps, and interactive Keys Desk (#106)
- RPG character sprites **clipped to top-left quarter** after tuxedo upgrade (#95)
- **Chopped overworld sprites** and movement blocked by system toasts (#96)
- RPG title screen **blank boot** (#88)
- Hotel front desk interactions and phone reservation room unlock (#78)
- Registration lobby enter/exit loop
- RPG walk facing with vendored tiles and unique staff sprites (#90)

### Removed

- ~900KB of orphaned RPG tiles, dead modules (`EnvironmentTextures.js`, `sportsDataProvider.js`), and legacy archives (#100)

### Documentation

- Posit Connect Cloud added to README access points (#69)
- README access points and project structure updated (#70)
- Player guide, architecture, GDD, and wiki synced for Trading Floor, arcade content, and current deploy model (#102, #107)

### Notes

- Existing saves keep lifetime wager totals; tier is recomputed from the new thresholds, so players who maxed the old ladder may drop until they wager more (#109)
- Posit Connect republish requires Posit Connect Cloud credentials (`POSIT_CONNECT_CLOUD_*`) in the publishing environment
- Intentionally excluded: gh-pages sync log commits and Quarto freeze refresh (#104)
