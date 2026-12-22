"""Casino floor amenities: The Shoppes at Mandalay Place and full-service bars."""

from __future__ import annotations

from dataclasses import dataclass, field

from mandalay_bay.chips import ChipWallet, TransactionKind
from mandalay_bay.intoxication import ensure_intoxication, record_consumption
from mandalay_bay.rounding import round_half_up
from mandalay_bay.session import PlayerSession


@dataclass(frozen=True, slots=True)
class ShopItem:
    id: str
    name: str
    description: str
    price: int


@dataclass(frozen=True, slots=True)
class ShopStore:
    id: str
    name: str
    tagline: str
    zone: str
    items: tuple[ShopItem, ...]


@dataclass(frozen=True, slots=True)
class BarDrink:
    id: str
    name: str
    description: str
    price: int


@dataclass(frozen=True, slots=True)
class CasinoBar:
    id: str
    name: str
    location: str
    vibe: str
    drinks: tuple[BarDrink, ...]


@dataclass
class CasinoAmenitiesState:
    """Purchases and bar visits while on the casino floor."""

    purchased_items: list[str] = field(default_factory=list)
    bar_orders: list[str] = field(default_factory=list)
    # Item worn in each slot, items on show in the room, and items used up.
    worn: dict[str, str] = field(default_factory=dict)
    display: list[str] = field(default_factory=list)
    used: list[str] = field(default_factory=list)
    # Stores whose full set has paid its bonus.
    sets: list[str] = field(default_factory=list)
    # Mood id to the last resort day it covers.
    moods: dict[str, int] = field(default_factory=dict)
    spa: dict = field(default_factory=lambda: {"visits": 0, "stamps": 0, "vouchers": 0, "tea_day": None, "tried": []})
    # Completion percentages whose reward has been collected.
    completion_claims: list[int] = field(default_factory=list)


MALL_NAME = "The Shoppes at Mandalay Place"
MALL_TAGLINE = (
    "Sky-bridge retail between Mandalay Bay and Luxor. Designer flagships, "
    "sport, souvenirs, and beach gear on the casino carpet."
)

FLAGSHIP_DESIGNER_STORES: tuple[ShopStore, ...] = (
    ShopStore(
        id="gucci_flagship",
        name="Gucci Flagship",
        tagline="Las Vegas flagship. Ready-to-wear, handbags, and signature GG.",
        zone="Flagship Designer Row (Casino Floor)",
        items=(
            ShopItem("gucci_dionysus", "Dionysus Mini Bag", "Iconic chain strap. Take a piece of the Strip home.", 2850),
            ShopItem("gucci_loafers", "Horsebit Loafers", "Polished leather for the high-limit tables.", 890),
            ShopItem("gucci_sunglasses", "Oversized Sunglasses", "Gold-frame aviators for pool-side recovery.", 425),
            ShopItem("gucci_belt", "GG Marmont Belt", "Double-G buckle. Cinched for the night.", 520),
            ShopItem("gucci_slides", "Rubber GG Slides", "Pool-to-lobby footwear with logo energy.", 310),
            ShopItem("gucci_scarf", "Silk GG Scarf", "Pocket square ambitions, scarf reality.", 395),
        ),
    ),
    ShopStore(
        id="louis_vuitton_flagship",
        name="Louis Vuitton Flagship",
        tagline="One of the largest LV boutiques on the Strip.",
        zone="Flagship Designer Row (Casino Floor)",
        items=(
            ShopItem("lv_keepall", "Keepall Bandoulière 45", "Monogram canvas weekender for a lucky streak.", 3200),
            ShopItem("lv_wallet", "Multiple Wallet", "Damier Graphite. Chips slide in easy.", 650),
            ShopItem("lv_key_pouch", "Key Pouch", "Compact essentials for the casino floor.", 395),
            ShopItem("lv_cap", "Monogram Cap", "Logo brim for the valet line.", 520),
            ShopItem("lv_trainers", "Trainer Sneaker", "Damier accents. Walk of fame adjacent.", 1180),
            ShopItem("lv_trunk_charm", "Mini Trunk Charm", "Bag charm that costs more than a buffet.", 740),
        ),
    ),
    ShopStore(
        id="prada_flagship",
        name="Prada Flagship",
        tagline="Minimalist luxury on the casino carpet.",
        zone="Flagship Designer Row (Casino Floor)",
        items=(
            ShopItem("prada_re_nylon", "Re-Nylon Backpack", "Lightweight carry for a day at the tables.", 1950),
            ShopItem("prada_saffiano", "Saffiano Card Case", "Crosshatch leather card holder.", 375),
            ShopItem("prada_sunglasses", "Symbole Sunglasses", "Angular frames. Paparazzi optional.", 520),
            ShopItem("prada_loafer", "Brushed Leather Loafer", "Quiet wealth for the salon rope.", 890),
            ShopItem("prada_bucket", "Re-Edition Bucket Bag", "Nylon classic revived for the sky bridge.", 1450),
            ShopItem("prada_tee", "Logo Triangle Tee", "Understated flex under a blazer.", 620),
        ),
    ),
    ShopStore(
        id="tom_ford_flagship",
        name="Tom Ford Flagship",
        tagline="Tailored glamour steps from the slot bank.",
        zone="Flagship Designer Row (Casino Floor)",
        items=(
            ShopItem("tf_suit", "O'Connor Suit", "Peak lapel. Boardroom to baccarat.", 4200),
            ShopItem("tf_oud", "Oud Wood Eau de Parfum", "Signature scent for a night on the floor.", 295),
            ShopItem("tf_sunglasses", "Whitman Sunglasses", "Bold acetate frames.", 485),
            ShopItem("tf_loafer", "Shannon Loafer", "Patent shine that survives carpet static.", 990),
            ShopItem("tf_tie", "Silk Evening Tie", "Narrow cut for high-limit lighting.", 225),
            ShopItem("tf_clutch", "Leather Evening Clutch", "Just enough room for ID and a marker.", 1850),
        ),
    ),
    ShopStore(
        id="rolex_boutique",
        name="Rolex Boutique",
        tagline="Swiss precision under Mandalay gold. Green seal, quiet flex.",
        zone="Flagship Designer Row (Casino Floor)",
        items=(
            ShopItem("rolex_submariner", "Oyster Perpetual Submariner", "Dive watch energy for dry land whales.", 12500),
            ShopItem("rolex_datejust", "Datejust 36", "Fluted bezel. The classic comps conversation starter.", 9800),
            ShopItem("rolex_oyster_bracelet", "Oyster Bracelet Polish", "Service kit souvenir. Still expensive.", 450),
            ShopItem("rolex_travel_pouch", "Green Leather Watch Pouch", "Protect the flex between properties.", 320),
            ShopItem("rolex_cap", "Boutique Cap", "Green crown. Understated until it isn't.", 85),
        ),
    ),
    ShopStore(
        id="tiffany_co",
        name="Tiffany & Co.",
        tagline="Robin's-egg blue on the casino carpet.",
        zone="Flagship Designer Row (Casino Floor)",
        items=(
            ShopItem("tiffany_bracelets", "T Wire Bracelet", "Gold wire. Subtle marker for a good night.", 1450),
            ShopItem("tiffany_key", "Keys Pendant", "Little key, big implication.", 875),
            ShopItem("tiffany_sunglasses", "TF Soft Square Sunglasses", "Blue-case energy without the proposal.", 420),
            ShopItem("tiffany_bone_china", "Tiffany Blue Espresso Cup", "For suite coffee that judges you.", 195),
            ShopItem("tiffany_scarf", "Silk Color Block Scarf", "Pocket of sky on your neck.", 350),
        ),
    ),
)

MANDALAY_PLACE_STORES: tuple[ShopStore, ...] = (
    ShopStore(
        id="lik_fine_art",
        name="LIK Fine Art",
        tagline="Award-winning photography. Vegas skylines and desert light.",
        zone="Mandalay Place Sky Bridge",
        items=(
            ShopItem("lik_vegas_skyline", "Vegas Skyline Print", "Limited edition. Mandalay gold hour.", 450),
            ShopItem("lik_desert_moon", "Desert Moon", "Mojave nightscape on archival paper.", 680),
            ShopItem("lik_neon_noir", "Neon Noir Series", "Three-print set. Pink, cyan, gold.", 920),
            ShopItem("lik_wave_pool", "Wave Pool Study", "Turquoise chaos framed for the suite.", 540),
        ),
    ),
    ShopStore(
        id="lush",
        name="LUSH Fresh Handmade Cosmetics",
        tagline="Self-appointed purveyor of bath bombs and spa recovery.",
        zone="Mandalay Place Sky Bridge",
        items=(
            ShopItem("lush_bath_bomb", "Intergalactic Bath Bomb", "Post-floor soak essential.", 12),
            ShopItem("lush_mist", "Sleepy Body Spray", "Lavender wind-down after a long session.", 28),
            ShopItem("lush_scrub", "Ocean Salt Scrub", "Exfoliate the cigarette patio shame.", 22),
            ShopItem("lush_mask", "Catastrophe Cosmetic Mask", "Blue clay for red-eye recovery.", 18),
            ShopItem("lush_soap", "Honey I Washed the Kids", "Solid soap. Novelty, still works.", 14),
        ),
    ),
    ShopStore(
        id="ron_jon",
        name="Ron Jon Surf Shop",
        tagline="Beach gear for the 11-acre pool complex.",
        zone="Mandalay Place Sky Bridge",
        items=(
            ShopItem("ron_jon_rashguard", "Mandalay Rash Guard", "Sun-safe for the wave pool.", 55),
            ShopItem("ron_jon_towel", "Strip Logo Beach Towel", "Claim your cabana in style.", 38),
            ShopItem("ron_jon_boardshorts", "Palm Boardshorts", "Quick-dry for lazy river circuits.", 64),
            ShopItem("ron_jon_hat", "Snapback Surf Cap", "Shade for the daybeds.", 32),
            ShopItem("ron_jon_cooler", "Soft-Sided Cooler", "Smuggle waters. Not contraband.", 48),
        ),
    ),
    ShopStore(
        id="flip_flop_shops",
        name="Flip Flop Shops",
        tagline="Sandals for the pool deck. Steps from Big Chill.",
        zone="Mandalay Place Sky Bridge",
        items=(
            ShopItem("ff_reefs", "Reef Fanning Sandals", "Bottle opener sole. Pool bar approved.", 65),
            ShopItem("ff_havaianas", "Havaianas Slim", "Brazilian classic in Mandalay teal.", 32),
            ShopItem("ff_olukai", "OluKai Ohana", "Beach-to-lobby comfort.", 85),
            ShopItem("ff_socks", "No-Show Resort Socks", "Because blisters ruin hot streaks.", 16),
        ),
    ),
    ShopStore(
        id="beauty_avenue",
        name="Beauty Avenue",
        tagline="Resort glam. Fragrance, skincare, and Vegas exclusives.",
        zone="Mandalay Place Sky Bridge",
        items=(
            ShopItem("ba_vegas_gloss", "Vegas Lights Lip Gloss", "Shimmer finish for the casino glow.", 24),
            ShopItem("ba_spa_kit", "Pool Recovery Kit", "Sunscreen, aloe, and cooling mist.", 48),
            ShopItem("ba_bronzer", "Desert Bronze Compact", "Contour like you mean it.", 36),
            ShopItem("ba_perfume", "Mandalay Gold Eau Fraiche", "Citrus, amber, faint cigarette nostalgia.", 72),
            ShopItem("ba_lash", "Showgirl Lash Kit", "Dramatic without the feathers.", 42),
        ),
    ),
    ShopStore(
        id="guinness_store",
        name="GUINNESS Store",
        tagline="Everything for celebrating Ireland's signature stout.",
        zone="Mandalay Place Sky Bridge",
        items=(
            ShopItem("guinness_pint_glass", "Official Pint Glass Set", "Pair for Ri Ra nightcap.", 35),
            ShopItem("guinness_hat", "Embroidered Cap", "Souvenir from the sky bridge.", 28),
            ShopItem("guinness_tee", "Harp Logo Tee", "Black tee, white harp, zero regrets.", 32),
            ShopItem("guinness_coaster", "Slate Coaster Set", "Four coasters. Protect the suite glass.", 22),
        ),
    ),
    ShopStore(
        id="nike_mandalay",
        name="Nike Store",
        tagline="Sport style for casino athletes and pool sprinters.",
        zone="Mandalay Place Sky Bridge",
        items=(
            ShopItem("nike_pegasus", "Air Zoom Pegasus", "Walk of shame, but cushioned.", 140),
            ShopItem("nike_dri_fit", "Dri-FIT Resort Tee", "Wicks regret and chlorine.", 45),
            ShopItem("nike_shorts", "Flex Stride Shorts", "Gym-to-buffet ready.", 55),
            ShopItem("nike_duffel", "Brasilia Duffel", "Stuff the shopping bag into a bag.", 40),
            ShopItem("nike_socks", "Everyday Cushion Socks (3-pack)", "Support for marathon sessions.", 22),
        ),
    ),
    ShopStore(
        id="house_of_blues_store",
        name="House of Blues Store",
        tagline="Merch from the joint next door. Blues, tees, and tour posters.",
        zone="Mandalay Place Sky Bridge",
        items=(
            ShopItem("hob_tee", "Guitar Skeleton Tee", "Classic HOB art on soft cotton.", 38),
            ShopItem("hob_poster", "Mandalay Live Poster", "Tonight's energy, framed later.", 45),
            ShopItem("hob_hat", "Trucker Cap", "Mesh back for the pit.", 28),
            ShopItem("hob_pint", "HOB Pint Glass", "For Rhythm & Riffs encore drinks.", 18),
            ShopItem("hob_hoodie", "Tour Hoodie", "AC is aggressive in the casino.", 72),
        ),
    ),
    ShopStore(
        id="surf_city",
        name="Surf City Squeeze / Beach Essentials",
        tagline="Smoothies upstairs, SPF and floaties downstairs.",
        zone="Mandalay Place Sky Bridge",
        items=(
            ShopItem("surf_float", "Inflatable Cabana Lounger", "Claim water real estate.", 45),
            ShopItem("surf_spf", "SPF 50 Resort Stick", "Nose and ears. Don't fry.", 18),
            ShopItem("surf_goggles", "Wave Pool Goggles", "See the foam coming.", 24),
            ShopItem("surf_bottle", "Insulated Squeeze Bottle", "Hydrate between bets.", 28),
        ),
    ),
    ShopStore(
        id="mandalay_souvenirs",
        name="Mandalay Bay Essentials",
        tagline="Official resort souvenirs. Gold, waves, and shark-adjacent merch.",
        zone="Mandalay Place Sky Bridge",
        items=(
            ShopItem("mb_mug", "Gold Wave Mug", "Coffee that remembers the night before.", 22),
            ShopItem("mb_keychain", "Shark Reef Keychain", "Cute. Slightly menacing.", 14),
            ShopItem("mb_hoodie", "Resort Crest Hoodie", "Warmth for the 2 a.m. walk.", 68),
            ShopItem("mb_deck", "Mandalay Playing Cards", "House-branded deck for the room.", 16),
            ShopItem("mb_tote", "Canvas Resort Tote", "Carry The Shoppes home.", 32),
            ShopItem("mb_magnet", "Skyline Magnet Set", "Fridge trophies.", 12),
        ),
    ),
)

ALL_SHOP_STORES: tuple[ShopStore, ...] = FLAGSHIP_DESIGNER_STORES + MANDALAY_PLACE_STORES
SHOP_STORES_BY_ID = {s.id: s for s in ALL_SHOP_STORES}
SHOP_ITEMS_BY_ID = {item.id: item for store in ALL_SHOP_STORES for item in store.items}

CASINO_BARS: tuple[CasinoBar, ...] = (
    CasinoBar(
        id="eyecandy",
        name="Eyecandy Sound Lounge",
        location="Heart of the Mandalay Bay casino floor",
        vibe="Casual social scene with live music and a dance floor surrounded by casino energy.",
        drinks=(
            BarDrink("eyecandy_mandalay_mule", "Mandalay Mule", "House ginger beer, vodka, lime. Floor favorite.", 18),
            BarDrink("eyecandy_sound_check", "Sound Check", "Passion fruit, rum, sparkling wine.", 22),
            BarDrink("eyecandy_neon_fizz", "Neon Fizz", "Blue curaçao, lemon, prosecco. Dance-floor fuel.", 16),
            BarDrink("eyecandy_top_shelf", "Top Shelf Old Fashioned", "Bourbon, bitters, orange peel.", 24),
        ),
    ),
    CasinoBar(
        id="big_chill",
        name="Big Chill",
        location="Casino floor near The Shoppes at Mandalay Place entrance",
        vibe="Frozen drinks in souvenir cups. Refills at special pricing after shopping.",
        drinks=(
            BarDrink("big_chill_frozen_marg", "Frozen Margarita (Souvenir Cup)", "Classic lime. Keepsake cup included.", 16),
            BarDrink("big_chill_daquiri", "Strawberry Daiquiri (Souvenir Cup)", "Blended berries. Pool-bound.", 16),
            BarDrink("big_chill_refill", "Souvenir Cup Refill", "Bring your Big Chill cup back for less.", 10),
            BarDrink("big_chill_mojito", "Frozen Mojito", "Mint, rum, crushed ice. Sky-bridge cooldown.", 18),
        ),
    ),
    CasinoBar(
        id="rhythm_riiffs",
        name="Rhythm & Riffs Lounge",
        location="Center of the action-packed casino floor",
        vibe="Lounge seating, live music, and game-day energy. Signature cocktails and spirits.",
        drinks=(
            BarDrink("rr_southern_lemonade", "Southern Lemonade", "Bourbon, lemonade, mint. House of Blues spirit.", 20),
            BarDrink("rr_kentucky_cooler", "Kentucky Cooler", "Whiskey, ginger ale, cherry.", 19),
            BarDrink("rr_dove_margarita", "Dove Margarita", "Reposado, agave, lime. B Side classic.", 21),
            BarDrink("rr_craft_beer", "Craft Beer Flight", "Three rotating taps. Game on.", 15),
        ),
    ),
)

BARS_BY_ID = {b.id: b for b in CASINO_BARS}
BAR_DRINKS_BY_ID = {d.id: d for bar in CASINO_BARS for d in bar.drinks}


# Item id to (place, perk or use, amount), as in docs/js/casino-amenities.js
# ITEM_DETAILS. A place is a slot you wear it in, "room" for a piece on show
# upstairs, or "use" for something that is gone once you use it.
ITEM_EFFECTS: dict[str, tuple[str, str, int]] = {
    "gucci_dionysus": ("bag", "shops", 5),
    "gucci_loafers": ("shoes", "rebate", 1),
    "gucci_sunglasses": ("eyes", "spa", 5),
    "gucci_belt": ("pocket", "service", 5),
    "gucci_slides": ("shoes", "spa", 5),
    "gucci_scarf": ("neck", "limo", 5),
    "lv_keepall": ("bag", "fee", 10),
    "lv_wallet": ("pocket", "minibar", 10),
    "lv_key_pouch": ("pocket", "limo", 5),
    "lv_cap": ("head", "service", 5),
    "lv_trainers": ("shoes", "limo", 10),
    "lv_trunk_charm": ("pocket", "shops", 2),
    "prada_re_nylon": ("bag", "service", 10),
    "prada_saffiano": ("pocket", "rebate", 1),
    "prada_sunglasses": ("eyes", "limo", 5),
    "prada_loafer": ("shoes", "rebate", 1),
    "prada_bucket": ("bag", "shops", 5),
    "prada_tee": ("outfit", "service", 5),
    "tf_suit": ("outfit", "rebate", 3),
    "tf_oud": ("use", "glowing", 0),
    "tf_sunglasses": ("eyes", "rebate", 1),
    "tf_loafer": ("shoes", "rebate", 2),
    "tf_tie": ("neck", "rebate", 1),
    "tf_clutch": ("bag", "rebate", 2),
    "rolex_submariner": ("wrist", "fee", 25),
    "rolex_datejust": ("wrist", "rebate", 3),
    "rolex_oyster_bracelet": ("room", "minibar", 5),
    "rolex_travel_pouch": ("pocket", "limo", 5),
    "rolex_cap": ("head", "spa", 5),
    "tiffany_bracelets": ("wrist", "spa", 10),
    "tiffany_key": ("neck", "shops", 3),
    "tiffany_sunglasses": ("eyes", "service", 5),
    "tiffany_bone_china": ("room", "service", 10),
    "tiffany_scarf": ("neck", "spa", 5),
    "lik_vegas_skyline": ("room", "fee", 5),
    "lik_desert_moon": ("room", "fee", 5),
    "lik_neon_noir": ("room", "fee", 10),
    "lik_wave_pool": ("room", "fee", 5),
    "lush_bath_bomb": ("use", "sober", 10),
    "lush_mist": ("use", "rested", 0),
    "lush_scrub": ("use", "glowing", 0),
    "lush_mask": ("use", "sober", 6),
    "lush_soap": ("use", "sober", 3),
    "ron_jon_rashguard": ("outfit", "spa", 5),
    "ron_jon_towel": ("room", "spa", 5),
    "ron_jon_boardshorts": ("outfit", "spa", 5),
    "ron_jon_hat": ("head", "limo", 5),
    "ron_jon_cooler": ("bag", "minibar", 15),
    "ff_reefs": ("shoes", "minibar", 5),
    "ff_havaianas": ("shoes", "spa", 5),
    "ff_olukai": ("shoes", "service", 5),
    "ff_socks": ("pocket", "spa", 2),
    "ba_vegas_gloss": ("use", "glowing", 0),
    "ba_spa_kit": ("use", "sober", 8),
    "ba_bronzer": ("use", "glowing", 0),
    "ba_perfume": ("use", "glowing", 0),
    "ba_lash": ("use", "glowing", 0),
    "guinness_pint_glass": ("room", "minibar", 5),
    "guinness_hat": ("head", "minibar", 5),
    "guinness_tee": ("outfit", "minibar", 10),
    "guinness_coaster": ("room", "minibar", 5),
    "nike_pegasus": ("shoes", "limo", 5),
    "nike_dri_fit": ("outfit", "spa", 5),
    "nike_shorts": ("outfit", "limo", 5),
    "nike_duffel": ("bag", "service", 5),
    "nike_socks": ("pocket", "limo", 2),
    "hob_tee": ("outfit", "service", 5),
    "hob_poster": ("room", "service", 5),
    "hob_hat": ("head", "limo", 5),
    "hob_pint": ("room", "minibar", 5),
    "hob_hoodie": ("outfit", "service", 5),
    "surf_float": ("room", "spa", 5),
    "surf_spf": ("use", "sober", 2),
    "surf_goggles": ("eyes", "spa", 5),
    "surf_bottle": ("pocket", "minibar", 5),
    "mb_mug": ("room", "service", 5),
    "mb_keychain": ("pocket", "limo", 3),
    "mb_hoodie": ("outfit", "fee", 5),
    "mb_deck": ("room", "fee", 2),
    "mb_tote": ("bag", "shops", 3),
    "mb_magnet": ("room", "fee", 2),
}

ROOM_DISPLAY_MAX = 3
# Percentage perks from everything worn and on show stop adding up here.
PERK_CAP = 25
GLOWING_SHOP_DISCOUNT = 10

PERK_TEXT = {
    "shops": "{n}% off in the shops",
    "spa": "{n}% off at the spa",
    "service": "{n}% off room service",
    "minibar": "{n}% off the minibar",
    "limo": "{n}% off Strip rides",
    "fee": "${n} off the nightly resort fee",
    "rebate": "+{n}% stay bonus at checkout",
    "sober": "Clears your head by {n} points",
    "rested": "Leaves you rested until dawn",
    "glowing": "Leaves you glowing until dawn",
}

MOOD_TEXT = {
    "rested": "Tonight's resort fee is waived, and you will not sleep through a wake-up call.",
    "glowing": f"{GLOWING_SHOP_DISCOUNT}% off in the shops until dawn.",
}


def perk_text(item_id: str) -> str:
    _, kind, amount = ITEM_EFFECTS[item_id]
    return PERK_TEXT[kind].format(n=amount)


@dataclass
class PurchaseResult:
    ok: bool
    message: str


def ensure_amenities(session: PlayerSession) -> CasinoAmenitiesState:
    if not hasattr(session, "amenities") or session.amenities is None:
        session.amenities = CasinoAmenitiesState()
    return session.amenities


def fmt_chips(amount: int) -> str:
    return f"${amount:,}"


def _resort_day(session: PlayerSession) -> int:
    world = getattr(session, "world_cycle", None)
    return world.processed_day if world else 0


def has_mood(session: PlayerSession, mood: str) -> bool:
    amenities = getattr(session, "amenities", None)
    until = amenities.moods.get(mood) if amenities else None
    return until is not None and _resort_day(session) <= until


def set_mood(session: PlayerSession, mood: str) -> None:
    ensure_amenities(session).moods[mood] = _resort_day(session)


def sober_up(session: PlayerSession, points: int) -> int:
    """Take the edge off. Returns the points actually removed."""
    state = ensure_intoxication(session)
    removed = min(state.level, points)
    state.level -= removed
    return removed


def perk_total(session: PlayerSession, kind: str) -> int:
    """Sum of one perk over everything worn and on show."""
    amenities = getattr(session, "amenities", None)
    if amenities is None:
        return 0
    effects = [ITEM_EFFECTS[i] for i in [*amenities.worn.values(), *amenities.display] if i in ITEM_EFFECTS]
    total = sum(amount for _, effect, amount in effects if effect == kind)
    return total if kind == "fee" else min(PERK_CAP, total)


def perk_price(session: PlayerSession, kind: str, price: int) -> int:
    """A price after the guest's perks, never below one chip."""
    return max(1, round_half_up(price * (100 - perk_total(session, kind)) / 100))


def nightly_fee_credit(session: PlayerSession) -> float:
    """What comes off tonight's resort fee."""
    return float("inf") if has_mood(session, "rested") else perk_total(session, "fee")


def shop_discount(session: PlayerSession) -> int:
    return perk_total(session, "shops") + (GLOWING_SHOP_DISCOUNT if has_mood(session, "glowing") else 0)


def shop_price(session: PlayerSession, item_id: str) -> int:
    price = SHOP_ITEMS_BY_ID[item_id].price
    return max(1, round_half_up(price * (100 - shop_discount(session)) / 100))


def _set_bonus(session: PlayerSession, store: ShopStore) -> int:
    """Owning everything in a store pays back a tenth of its list price, once."""
    amenities = ensure_amenities(session)
    if store.id in amenities.sets or any(i.id not in amenities.purchased_items for i in store.items):
        return 0
    amenities.sets.append(store.id)
    bonus = round_half_up(sum(i.price for i in store.items) / 10)
    session.wallet.credit(bonus, "shopping", f"Full set at {store.name}", kind=TransactionKind.COMP)
    return bonus


def purchase_shop_item(session: PlayerSession, item_id: str) -> PurchaseResult:
    item = SHOP_ITEMS_BY_ID.get(item_id)
    if item is None:
        return PurchaseResult(False, "Unknown item.")
    amenities = ensure_amenities(session)
    refill = item_id in amenities.used
    if item_id in amenities.purchased_items and not refill:
        return PurchaseResult(False, f"You already own the {item.name}.")
    wallet: ChipWallet = session.wallet
    price = shop_price(session, item_id)
    if not wallet.debit(price, "shopping", f"{item.name}, The Shoppes"):
        return PurchaseResult(False, f"The {item.name} is {fmt_chips(price)}. You do not have the chips.")
    if refill:
        amenities.used.remove(item_id)
    else:
        amenities.purchased_items.append(item_id)
    session.record_visit("shopping")
    store = store_for_item(item_id)
    bonus = _set_bonus(session, store)
    extra = f" That completes the {store.name} set: {fmt_chips(bonus)} back." if bonus else ""
    return PurchaseResult(True, f"{item.name} is yours for {fmt_chips(price)}.{extra}")


def _owns_unused(amenities: CasinoAmenitiesState, item_id: str) -> bool:
    return item_id in amenities.purchased_items and item_id not in amenities.used


def resale_value(item_id: str) -> int:
    return SHOP_ITEMS_BY_ID[item_id].price // 2


def is_in_use(session: PlayerSession, item_id: str) -> bool:
    amenities = ensure_amenities(session)
    return item_id in amenities.display or item_id in amenities.worn.values()


def _put_away(amenities: CasinoAmenitiesState, item_id: str) -> None:
    amenities.display = [i for i in amenities.display if i != item_id]
    amenities.worn = {slot: i for slot, i in amenities.worn.items() if i != item_id}


def sell_shop_item(session: PlayerSession, item_id: str) -> PurchaseResult:
    """Hand something back for half its list price."""
    amenities = ensure_amenities(session)
    if item_id not in SHOP_ITEMS_BY_ID or not _owns_unused(amenities, item_id):
        return PurchaseResult(False, "That is not in your bag.")
    _put_away(amenities, item_id)
    amenities.purchased_items.remove(item_id)
    value = resale_value(item_id)
    name = SHOP_ITEMS_BY_ID[item_id].name
    session.wallet.credit(value, "shopping", f"{name}, returned", kind=TransactionKind.REFUND)
    return PurchaseResult(True, f"Sold the {name} back for {fmt_chips(value)}.")


def toggle_item(session: PlayerSession, item_id: str) -> PurchaseResult:
    """Wear it, show it in the room, or take it off again."""
    amenities = ensure_amenities(session)
    slot = ITEM_EFFECTS.get(item_id, ("use", "", 0))[0]
    if slot == "use" or not _owns_unused(amenities, item_id):
        return PurchaseResult(False, "That is not in your bag.")
    name = SHOP_ITEMS_BY_ID[item_id].name
    if is_in_use(session, item_id):
        _put_away(amenities, item_id)
        return PurchaseResult(True, f"{name}: put away.")
    if slot == "room":
        if len(amenities.display) >= ROOM_DISPLAY_MAX:
            return PurchaseResult(False, f"Your room shows {ROOM_DISPLAY_MAX} pieces at a time. Put one away first.")
        amenities.display.append(item_id)
        return PurchaseResult(True, f"{name}: now on show in your room.")
    amenities.worn[slot] = item_id
    return PurchaseResult(True, f"You are wearing the {name}.")


def use_shop_item(session: PlayerSession, item_id: str) -> PurchaseResult:
    """Use up a bath bomb, a perfume, a face mask."""
    amenities = ensure_amenities(session)
    slot, kind, amount = ITEM_EFFECTS.get(item_id, ("", "", 0))
    if slot != "use" or not _owns_unused(amenities, item_id):
        return PurchaseResult(False, "That is not in your bag.")
    amenities.used.append(item_id)
    name = SHOP_ITEMS_BY_ID[item_id].name
    if kind == "sober":
        if sober_up(session, amount):
            return PurchaseResult(True, f"{name}: your head clears a little.")
        return PurchaseResult(True, f"{name}: pleasant, though you were already clear-headed.")
    set_mood(session, kind)
    return PurchaseResult(True, f"{name}: you feel {kind}. {MOOD_TEXT[kind]}")


def order_bar_drink(session: PlayerSession, drink_id: str) -> PurchaseResult:
    drink = BAR_DRINKS_BY_ID.get(drink_id)
    if drink is None:
        return PurchaseResult(False, "Unknown drink.")
    bar = next(b for b in CASINO_BARS if any(d.id == drink_id for d in b.drinks))
    wallet: ChipWallet = session.wallet
    if not wallet.debit(drink.price, "bar", f"{drink.name} @ {bar.name}"):
        return PurchaseResult(False, f"Insufficient chips: {drink.name} is {fmt_chips(drink.price)}.")
    amenities = ensure_amenities(session)
    amenities.bar_orders.append(drink_id)
    session.record_visit("bar")
    record_consumption(session, drink_id, source="bar")
    return PurchaseResult(
        True,
        f"{drink.name} served at {bar.name}: {fmt_chips(drink.price)}. "
        f"Balance: {fmt_chips(wallet.balance)}.",
    )


def store_for_item(item_id: str) -> ShopStore | None:
    for store in ALL_SHOP_STORES:
        if any(i.id == item_id for i in store.items):
            return store
    return None


def list_purchased_items(session: PlayerSession) -> list[tuple[ShopItem, ShopStore]]:
    amenities = ensure_amenities(session)
    result: list[tuple[ShopItem, ShopStore]] = []
    for item_id in amenities.purchased_items:
        item = SHOP_ITEMS_BY_ID.get(item_id)
        store = store_for_item(item_id)
        if item and store:
            result.append((item, store))
    return result
