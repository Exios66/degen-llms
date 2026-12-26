# People

Everybody in the game is drawn by a recipe of a few lines and made of cubes: calm, clean, symmetrical forms, a head slightly large, two dark eyes with one light in them, closed mitten hands, straight cloth, bold hair with an outline of its own. Nobody is a recoloured copy of somebody else.

**Always:** everybody is fully dressed in every state and picture, children from the neck to the arms; at the pool that is shirts, shorts, sun dresses, robes and swim shirts. No real person's likeness, no marks of firms, clubs or airlines, no caricature of any people or culture.

## A recipe

    who('beach_dj', tall=1.76, skin='deep', hair=('undercut', 'black'), beard=None, face=dict(brows='strong'),
        top=('aloha', 0x5a3ab8, dict(flower=0x6ad0d8)), bottom=('shorts', 0x24243a), shoes=('sneaker', 0xf0ece2),
        hat=('headset', 0xf2c53d), extras=['shades'], tags='beach staff')

A part is `'name'` or `('name', colour, second colour, dict(more))`. Colours are `0xrrggbb`; skins and hairs also have names. Everything but the id may be left out.

| | |
|---|---|
| `form` | `man`, `woman`, `child` (child: `tall` 1.10 to 1.40) |
| `tall`, `build`, `belly` | metres without the hair; .85 (slight) to 1.3 (sturdy); metres of belly, .02 to .06 |
| `skin` | porcelain fair rose light beige warm olive tan bronze brown umber deep dark ebony |
| hair colours | black soft espresso brown chestnut auburn red copper caramel honey blond sand platinum grey silver white |
| `hair` | quiff parting sweep crop buzz slick flat coils spikes wavy ring bowl tuft undercut knot mane afro locs bun lowbun twist bob lob waves straight curls tail braid plaits bunches puffs pixie crown halfup set_ (`None`: bald) |
| `beard`, `tache` | short full long goatee circle curtain burns shadow; see `TACHES` in `hair.py` |
| `face` | `dict(eyes=, brows=, smile=, set=, freckles=, mole=)`, names in `faces.py` |
| `shape` | of the head: plain broad slim soft long heart square |
| `top`, coats | dinner suit threepiece double blazer jacket mess bomber cardigan robe overcoat tabard motley |
| `top`, uniforms | uniform tunic chef hivis overalls apron waistcoat |
| `top`, shirts | shirt aloha camp polo tee striped sweater hoodie swimshirt blouse singlet |
| `top`, dresses | gown sundress cocktail shirtdress wrapdress shift caftan frock (with `bottom=None`) |
| `bottom` | trousers slim jeans chinos wide flared even sweatpants shorts swimshorts bermudas pencil skirt full midi maxi sarong |
| `shoes` | oxford loafer pump heel flat sneaker boot ankleboot sandal slipper wellington |
| `hat` | sunhat panama fedora boater stetson bucket cap visor peaked pillbox toque beret beanie topper headscarf turban wrap veil tiara flowers bloom band alice headset helm jester |
| `extras` | glasses shades earrings necklace badge lanyard sash flower lei camera crossbag backpack shoulderbag beltbag radio whistle braces towel |
| `gloves`, `socks`, `bracelet` | a colour |
| `tags`, `also`, `old` | where the game may use them (`WEAR` in `docs/js/gfx/casting.js`); other colours of the first garment; walks like somebody older |

What each part can do more is in its line in `clothes.py`, `hats.py`, `extras.py`.

## Who is where

| file | who |
|---|---|
| `named.py` | the player and everybody of `docs/js/gfx/cast.js`, under the same id; never used for anybody else |
| `staff.py` | uniforms of the house without a name |
| `guests.py` | everybody else, children too |

Each table has one author at a time. A new part goes into `clothes.py`, `hair.py`, `hats.py` or `extras.py` as one function; the tables stay lists.

## Build and look

    python sheet.py NAME [NAME ...] --out people.jpg     front, side, back, sitting; eight a picture, about a second each
    python sheet.py NAME ... --face | --line | --walk | --pose wave,phone,sit
    python build.py NAME ...                             writes docs/assets/people/vox/NAME.vox and NAME_s.vox and their lines in cast.json
    python build.py --all --jobs 3                       everybody, some minutes
    python things.py                                     what people carry: docs/assets/people/things.vox
    node ../../../smoke-test-people.mjs; node ../../../smoke-test-people-motion.mjs

Needs numpy, scipy, pillow and a C compiler. `sheet.py` needs neither a build nor a browser; its poses are the game's own movements (`pose.mjs`). Several may build at once: only one's own lines of `cast.json` change. `FIGURES_OUT=DIR/` builds into another folder that holds a `cast.json`, `FIGURES_DOCS=DIR/` poses with another `docs/`.

Budgets, checked by `build.py` and the test: 6000 triangles near, 3500 in the middle distance, 1200 far; 30 KB for both files. Whoever is over gets plainer cubes by itself, in three steps (`Figure.spare`); if that is not enough `build.py` says so: take something off.

## How it works

| file | |
|---|---|
| `shapes.py`, `ras.c` | soft tubes and eggs, and the picture of a sheet |
| `base.py` | `Figure`: joints, proportions of man, woman and child, cubes in three distances, writing |
| `body.py` | trunk, arms, legs, hands, shoes and skirts |
| `faces.py`, `hair.py` | head and face, hair and beards |
| `clothes.py`, `hats.py`, `extras.py` | the parts box |
| `recipe.py` | puts a person together |
| `solid.mjs` | the pieces as solids, for the test |

A person is one mesh and one draw, with hat, glasses, bag and what they hold: `Shape.with()` in `docs/js/gfx/figure-vox.js` joins the pieces of `things.vox`. `figure-rig.js` moves the pieces and lays skirts over both legs, sitting too; in a gown to the floor the steps under the cloth are small. The movements come from Rocketbox (MIT, `docs/assets/people/LICENSE-rocketbox.txt`); bodies, faces and clothes are our own.
