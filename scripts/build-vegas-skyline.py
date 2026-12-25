#!/usr/bin/env python3
"""Builds docs/js/gfx/vegas/data.js: the real Las Vegas valley around the Strip as a small table.

    python scripts/build-vegas-skyline.py DATA_DIR [--out docs/js/gfx/vegas/data.js]

Run by hand when the city changes, never in CI. Needs numpy, scipy, shapely and pyarrow.

DATA_DIR holds public data, fetched once from the open "overturemaps-us-west-2" S3 bucket (release 2026-12-16.0)
and the open "elevation-tiles-prod" one, no account needed:

    b.parquet      theme=buildings/type=building       id,geometry,names,height,num_floors,has_parts,sources   box A
    p.parquet      theme=buildings/type=building_part  id,geometry,names,height,min_height,num_floors          box A
    seg.parquet    theme=transportation/type=segment   id,subtype,class,geometry,names                         box A
    infra.parquet  theme=base/type=infrastructure      subtype,class,geometry,names                            box A
    w.parquet      theme=buildings/type=building       geometry,names,height,num_floors                        box B
    dem.npz        terrarium tiles, zoom 10, tiles x 182-186, y 399-403, as metres: D[1280,1280], x0, y0 (global pixel of D[0,0])

    box A = -115.235,36.035,-115.095,36.215 (lon, lat)      box B = -115.36,35.955,-115.0,36.28

With the overturemaps command line tool (pip install overturemaps):
    overturemaps download --bbox=-115.235,36.035,-115.095,36.215 -f geoparquet --type=building -o b.parquet   (and so on)

What the raw data gets wrong is put right in RESORTS below, one reason beside each correction. A reason that says
"judged" is an estimate from photographs or general knowledge; all the others follow from the data or a published figure.
"""
import argparse, json, math, os
import numpy as np, pyarrow.parquet as pq, shapely
from scipy.ndimage import percentile_filter

LON0, LAT0 = -115.1745, 36.0915
KX, KY = 111320 * math.cos(math.radians(36.1)), 110950          # metres in a degree here
FLOOR = 3.2                                                      # a hotel floor, for towers known by storeys only


def local(g):
    g = shapely.from_wkb(g) if isinstance(g, (bytes, bytearray)) else g
    return shapely.transform(g, lambda a: (a - [LON0, LAT0]) * [KX, KY])


def load(path):
    rows = pq.read_table(path).to_pylist()
    for r in rows:
        r["g"], r["n"] = local(r["geometry"]), (r.get("names") or {}).get("primary")
    return rows


# ─── The table ───────────────────────────────────────────────
# (key, name, source, height or None, floors or None, skin, extra). The source is "b:" (building) or "p:" (building part)
# and the start of its Overture id, several joined with "+", "@x0,y0,x1,y1" to keep one part of an outline, or a list of points. None keeps what the data says.
# extra: base (it starts at this height), tol (outline tolerance, m), shape and its numbers (see SHAPES in data.js), why.
def T(key, name, src, h=None, fl=None, skin="", **extra):
    return key, name, src, h, fl, skin, extra


def box(cx, cy, along, across, bearing=0):
    a = math.radians(bearing); u, v = (math.sin(a), math.cos(a)), (math.cos(a), -math.sin(a))
    return [(cx + u[0] * i * along / 2 + v[0] * j * across / 2, cy + u[1] * i * along / 2 + v[1] * j * across / 2) for i, j in ((1, 1), (1, -1), (-1, -1), (-1, 1))]


def disc(cx, cy, r, n=12):
    return [(cx + r * math.sin(2 * math.pi * k / n), cy + r * math.cos(2 * math.pi * k / n)) for k in range(n)]


LOW = dict(tol=12)
RESORTS = [
    # ── Mandalay Bay and what stands with it
    T("mandalay_tower", "Mandalay Bay", "b:ccbb8f18", 146, 43, "gold", why="480 ft as published; 43 storeys, the data says 44"),
    T("w_tower", "W Las Vegas", "b:439611b0", 148, 43, "gold", why="485 ft; the former THEhotel and Delano, the W since the end of 2024"),
    T("mandalay_podium", "Mandalay Bay casino and shops", "b:25e238a0", 15, 2, "sand", **LOW, why="height missing; judged, two tall public storeys"),
    T("mandalay_porte_cochere", "Mandalay Bay front entrance", "b:ec5eab8e", 16, 1, "sand", tol=6),
    T("mandalay_convention", "Mandalay Bay Convention Center", "b:0bd85861@-500,-600,200,-262", 26, 3, "sand", tol=14, why="9 floors in the data; it is three tall halls. Judged. One outline holds the halls and the two low pieces below"),
    T("mandalay_west_wing", "Shark Reef and meeting rooms", "b:0bd85861@-500,-262,-222,0", 10, 1, "sand", tol=14, why="part of the convention centre's outline, west of the pools; one tall storey, judged"),
    T("mandalay_beach_stage", "Mandalay Bay Beach stage", "b:0bd85861@-222,-262,-90,-200", 12, 1, "sand", tol=5, why="part of the convention centre's outline, behind the wave pool's wall; judged"),
    T("michelob_arena", "Michelob Ultra Arena", "b:f758be85", 30, 5, "sand", tol=6, why="height missing; 12,000 seats, judged"),
    T("mandalay_garage", "Mandalay Bay garage", "b:c188600f", 17, 5, "concrete", **LOW),
    T("four_seasons", "Four Seasons Hotel lobby and pool house", "b:a6e7ec1b", 11, 2, "sand", **LOW, why="height missing; the hotel's rooms are floors 35 to 39 of the gold tower, only the low lobby stands apart"),
    T("moorea", "Mandalay Bay Beach Club", "b:7c5b7def", 8, 2, "sand", tol=4, why="height missing; judged"),
    # ── Luxor
    T("luxor_pyramid", "Luxor", "b:26ef39a6", 107, 30, "black", tol=6, shape="pyramid", why="350 ft as published; the data says 111"),
    T("luxor_west_tower", "Luxor west tower", "p:c8902185", None, 22, "bronze", why="22 storeys, the data says 20"),
    T("luxor_east_tower", "Luxor east tower", "p:7d85e016", None, 22, "bronze", why="22 storeys, the data says 20"),
    # The two ziggurats step down in 10 m stairs of 9 m; three stairs each keep the outline.
    T("luxor_steps_1", "Luxor west tower steps", "p:81233d27+p:4a41fd54", 65, 18, "bronze"),
    T("luxor_steps_2", "Luxor west tower steps", "p:6f4d00f4+p:1cb86bea+p:3bd59d6d", 40, 11, "bronze"),
    T("luxor_steps_3", "Luxor west tower steps", "p:f6d9a2a3+p:e9f931d8", 65, 18, "bronze"),
    T("luxor_steps_4", "Luxor west tower steps", "p:e27663b2+p:4b527646+p:489c5c91", 40, 11, "bronze"),
    T("luxor_steps_5", "Luxor east tower steps", "p:8efb65af+p:c7cd4e5c", 65, 18, "bronze"),
    T("luxor_steps_6", "Luxor east tower steps", "p:658c8a2c+p:69a3b80c+p:281d0712", 40, 11, "bronze"),
    T("luxor_steps_7", "Luxor east tower steps", "p:c8243f88+p:0d100535", 65, 18, "bronze"),
    T("luxor_steps_8", "Luxor east tower steps", "p:cb44a906+p:8409398f+p:875ba41f", 40, 11, "bronze"),
    T("luxor_podium", "Luxor north hall", "b:d63d2f57", 20, 2, "sand", **LOW),
    T("luxor_obelisk", "Luxor obelisk", "b:c5bcb63a", 43, None, "sand", shape="spire", why="140 ft; the data says 62"),
    T("luxor_sphinx", "Luxor sphinx", "b:59c237f9+b:5eeba58e", 34, None, "sand", tol=4, shape="sphinx", face=90, why="height missing; about 110 ft, looking east over the Boulevard"),
    T("luxor_garage", "Luxor garage", "b:4ff7e760", 14, 4, "concrete", **LOW, why="height missing; judged"),
    # ── Excalibur: two white L-shaped hotel towers round a cluster of turrets
    T("excalibur_north_tower", "Excalibur north tower", "p:54bd64fb", 81, 28, "white", why="265 ft and 28 storeys; the data says 20 floors and no height"),
    T("excalibur_south_tower", "Excalibur south tower", "p:44cd2acc", 81, 28, "white", why="265 ft and 28 storeys; the data says 20 floors and no height"),
    T("excalibur_podium", "Excalibur casino", "b:df4d0b90", 14, 2, "white", **LOW),
    T("excalibur_keep_ne", "Excalibur castle, north-east keep", "p:ec6ddc13", 29, 9, "white", tol=5),
    T("excalibur_keep_sw", "Excalibur castle, south-west keep", "p:a0cc50fc", 29, 9, "white", tol=5),
    T("excalibur_turret_1", "Excalibur turret", "p:e5c14feb", 60, 16, "white", shape="turret", roof="blue", why="height missing; storeys, and the cone on top"),
    T("excalibur_turret_2", "Excalibur turret", "p:3a7b6946", 54, 14, "white", shape="turret", roof="red", why="as above"),
    T("excalibur_turret_3", "Excalibur turret", "p:907da528", 54, 14, "white", shape="turret", roof="gold", why="as above"),
    T("excalibur_turret_4", "Excalibur turret", "p:85ba0099", 51, 13, "white", shape="turret", roof="blue", why="as above"),
    T("excalibur_turret_5", "Excalibur turret", "p:d756d0f3", 51, 13, "white", shape="turret", roof="red", why="as above"),
    T("excalibur_turret_6", "Excalibur turret", "p:5e3c736f", 54, 14, "white", shape="turret", roof="blue", why="as above"),
    T("excalibur_turret_7", "Excalibur turret", "p:98f3a822", 54, 14, "white", shape="turret", roof="blue", why="as above"),
    T("excalibur_turret_8", "Excalibur turret", "p:28d4004c", 54, 14, "white", shape="turret", roof="gold", why="as above"),
    T("excalibur_turret_9", "Excalibur turret", "p:cb4a7eee", 54, 14, "white", shape="turret", roof="red", why="as above"),
    T("excalibur_turret_10", "Excalibur turret", "p:a74fee90", 48, 12, "white", shape="turret", roof="blue", why="as above"),
    T("excalibur_turret_11", "Excalibur turret", "p:71b280dc", 48, 12, "white", shape="turret", roof="gold", why="as above"),
    T("excalibur_turret_12", "Excalibur turret", "b:3832c035", 48, 12, "white", shape="turret", roof="red", why="unnamed in the data; a turret of the castle like the others"),
    T("excalibur_garage", "Excalibur garage", "b:8396ba6b", 14, 4, "concrete", **LOW, why="height missing; judged"),
    # ── West of the freeway, and the Tropicana corner
    T("allegiant", "Allegiant Stadium", "b:d8257eab", 69, None, "black", tol=5, shape="stadium", why="the ring of parts is one glossy black shell; the lanai doors face the Strip"),
    T("ballpark", "Athletics ballpark, under construction", "b:ac979d1c", 84, None, "steel", tol=6, shape="ballpark", bowl=30, arches=3, span=213, face=315,
      why="height missing; three of the roof's arches stood by October 2026, the tallest 290 ft above a sunken field; the glass wall will look north-west at the corner"),
    T("oyo_tower", "OYO", "p:c74216b0", None, 19, "white"),
    T("oyo_wing", "OYO north wing", "p:92ccdc0a", None, 10, "white"),
    # ── New York-New York: the towers of its little Manhattan, south to north. Its model storeys are low, 3.1 m each
    T("nyny_1", "New York-New York", "p:2f7f5ef7", 87, 28, "brick"),
    T("nyny_empire", "New York-New York, the Empire State", "p:fcfe9212", 140, 44, "stone", shape="deco", mast=161, why="529 ft counts the mast; the shaft stops about 21 m lower, judged"),
    T("nyny_2", "New York-New York", "p:42377f6e", 108, 35, "sand"),
    T("nyny_3", "New York-New York, the Century", "p:fa767f6f", 124, 40, "brick"),
    T("nyny_4", "New York-New York", "p:49c832a4+p:ffc8988f", 108, 35, "stone"),
    T("nyny_5", "New York-New York", "p:c6cf96d0", 124, 40, "bronze"),
    T("nyny_6", "New York-New York", "p:14f5bdb1", 99, 32, "sand"),
    T("nyny_8", "New York-New York", "p:b29c558f", 71, 23, "stone"),
    T("nyny_chrysler", "New York-New York, the Chrysler", "p:8ab6f999", 118, 38, "stone", shape="deco", mast=149),
    T("nyny_7", "New York-New York", "p:c8094e60", 87, 28, "brick"),
    T("nyny_podium", "New York-New York casino", "b:ba6e71e0", 20, 2, "brick", **LOW, why="height missing; judged"),
    T("nyny_garage", "New York-New York garage", "b:64086a90", 25, 8, "concrete", **LOW),
    T("tmobile_arena", "T-Mobile Arena", "p:d373c446", 38, None, "bronze", tol=5, why="19.7 m is an average over the plaza too; 20,000 seats, judged"),
    # ── MGM Grand
    T("mgm_grand", "MGM Grand", "p:ac1f7907", 89, 30, "green"),
    T("mgm_grand_steps", "MGM Grand west wing, the stairs", "p:a12290ec+p:aeb88a20+p:93800647+p:7a9268b1+p:e1d781c5+p:ddc701ce", 72, 23, "green", why="six stairs of 18 to 28 floors taken as one"),
    T("mgm_grand_west", "MGM Grand west wing", "p:2a242127", 55, 18, "green"),
    T("mgm_podium", "MGM Grand casino", "b:534f957f", 20, 2, "green", tol=18, why="height missing; judged"),
    T("mgm_arena", "MGM Grand Garden Arena", "b:5b47c0bd", 26, 6, "green", **LOW, why="height missing; judged"),
    T("signature_1", "The Signature at MGM Grand 1", "b:f73b7ad1", None, None, "blue"),
    T("signature_2", "The Signature at MGM Grand 2", "b:0a6f5e0c", None, None, "blue"),
    T("signature_3", "The Signature at MGM Grand 3", "b:7a8cbb2a", None, None, "blue"),
    T("showcase", "Showcase Mall", "b:0e2ea70c", 24, 5, "white", **LOW, why="12 m is an average; the Coca-Cola bottle and the cinemas stand higher, judged"),
    # ── Park MGM and CityCenter
    T("park_mgm", "Park MGM", "b:c4ccb6d9", None, None, "sand"),
    T("park_mgm_podium", "Park MGM casino", "b:096bf4b3", 18, 3, "sand", **LOW, why="height missing; judged"),
    T("aria_main", "Aria", "b:a37eefff", None, 60, "silver", why="unnamed in the data; the taller of the two crescents, 600 ft"),
    T("aria_north", "Aria north crescent", "b:d7b83b1d", None, 55, "silver", why="unnamed in the data"),
    T("aria_wing_1", "Aria west wing", "b:77697833", None, 25, "silver", why="unnamed in the data"),
    T("aria_wing_2", "Aria middle wing", "b:4a3072ad", None, 25, "silver", why="unnamed in the data"),
    T("aria_wing_3", "Aria east wing", "b:63a30aeb", None, 35, "silver", why="unnamed in the data"),
    T("aria_podium", "Aria casino", "b:ab6f9402", 20, 3, "silver", tol=12),
    T("vdara_1", "Vdara", "p:27c2e870", None, 57, "silver"),
    T("vdara_2", "Vdara", "p:701f0e84", None, 55, "silver"),
    T("vdara_3", "Vdara", "p:116e5f4e", None, 48, "silver"),
    T("waldorf", "Waldorf Astoria", "b:cdfaece5", 164, 47, "silver"),
    T("veer_west", "Veer west tower", "b:cf4b1dca", None, None, "yellow", lean=-5, why="the pair lean five degrees, away from each other"),
    T("veer_east", "Veer east tower", "b:4e242825", None, None, "yellow", lean=5),
    T("crystals", "The Shops at Crystals", "b:ce31902e", 30, 3, "silver", **LOW),
    T("martin", "The Martin", "p:d13c265a", None, 45, "blue"),
    T("panorama_1", "Panorama Tower 1", "p:1f09883b", 122, 33, "white", why="height missing; tall flats, 3.7 m a storey"),
    T("panorama_2", "Panorama Tower 2", "p:135e1975", 122, 33, "white", why="height missing; tall flats, 3.7 m a storey"),
    # ── The middle: Cosmopolitan to Caesars
    T("cosmo_chelsea", "The Cosmopolitan, Chelsea tower", "b:0ea8a893", None, None, "blue"),
    T("cosmo_boulevard", "The Cosmopolitan, Boulevard tower", "b:ff0bc90c", None, None, "blue"),
    T("cosmo_podium", "The Cosmopolitan podium", "b:46b46369", 45, 11, "blue", tol=8),
    T("elara", "Elara", "p:f3117cd4", 183, 52, "blue", why="52 storeys, the data says 46"),
    T("planet_hollywood", "Planet Hollywood", "b:3a77254a", None, None, "sand"),
    T("planet_hollywood_s", "Planet Hollywood south wing", "b:be581b9a", None, None, "sand", why="unnamed in the data"),
    T("planet_hollywood_n", "Planet Hollywood north wing", "b:2ae999b3", None, None, "sand", why="unnamed in the data"),
    T("miracle_mile", "Miracle Mile Shops", "b:4dc76c99", 20, 3, "sand", tol=18),
    T("grand_chateau", "Marriott's Grand Chateau", "p:5c62ad73", 128, 38, "sand"),
    T("polo_towers", "Polo Towers", "b:19cd9753", 58, 18, "white", why="27 m for 18 storeys; an average, taken from the storeys"),
    T("eiffel", "Eiffel Tower", disc(204, 2326, 32, 8), 165, None, "iron", shape="eiffel", why="540 ft; its footprint in the data includes the hall it stands on, so a half-scale base is used"),
    T("paris", "Paris Las Vegas", "b:b7954735", None, None, "cream"),
    T("paris_podium", "Paris casino", "b:0e6b08f3", 18, 3, "cream", tol=12, why="height missing; judged"),
    T("paris_balloon", "Paris balloon sign", "b:be0bb166", None, None, "blue", shape="balloon"),
    T("versailles", "Paris, the Versailles tower", "b:38e29ccf", None, None, "cream", why="unnamed in the data; the old Jubilee tower of Bally's, joined to Paris in 2024"),
    T("horseshoe", "Horseshoe", "p:b3e9a580", None, None, "sand"),
    T("horseshoe_podium", "Horseshoe casino", "b:b2944a12", 20, 5, "sand", tol=22, why="26 floors belong to the tower, not to the whole plot; judged"),
    T("bellagio", "Bellagio", "b:8c869b37", 135, 36, "cream", why="120 m is the lower wings'; 508 ft counts the cupola, below"),
    T("bellagio_cupola", "Bellagio cupola", "p:db4347aa", 155, None, "cream", base=135, shape="cupola"),
    T("bellagio_spa", "Bellagio Spa tower", "b:bc559cff", 112, 33, "cream", why="100 m at the ends, 120 in the middle"),
    T("bellagio_podium", "Bellagio casino", "b:77b75bba", 15, 3, "cream", tol=22, why="height missing; judged"),
    T("caesars_augustus", "Caesars Palace, Augustus tower", "b:7a758c27", None, None, "cream"),
    T("caesars_octavius", "Caesars Palace, Octavius tower", "b:cd2609aa", None, None, "cream"),
    T("caesars_palace", "Caesars Palace, Palace tower", "b:db9b4937", None, None, "cream"),
    T("caesars_forum_tower", "Caesars Palace, Forum tower", "b:0e46b94e", None, None, "cream"),
    T("caesars_julius", "Caesars Palace, Julius tower", "b:a4d609e9", None, None, "cream"),
    T("caesars_julius_2", "Caesars Palace, Julius tower extension", "b:7d94cb45", None, None, "cream"),
    T("nobu", "Caesars Palace, Nobu", "b:e8e044cb", None, None, "cream"),
    T("caesars_podium", "Caesars Palace casino", "b:5fb05de4", 18, 2, "cream", tol=22, why="height missing; judged"),
    T("forum_shops", "The Forum Shops", "b:fdc351e5", 20, 3, "cream", tol=18, why="height missing; judged"),
    # ── East side, Flamingo to Venetian
    T("flamingo_1", "Flamingo", "b:806e178e", None, None, "pink", why="unnamed in the data"),
    T("flamingo_2", "Flamingo north tower", "b:27ef9622", None, None, "pink", why="unnamed in the data"),
    T("flamingo_hgv", "Hilton Grand Vacations at the Flamingo", "b:4903ffab", None, None, "white"),
    T("high_roller", "High Roller", box(573, 2874, 158, 8, 0), 167.6, None, "white", shape="wheel", r=79.2, face=90,
      why="not in the buildings layer; 550 ft, 520 ft across, at 36.1174 N 115.1681 W, turning in the plane of its boarding hall, which lies north-south: edge-on from Mandalay Bay"),
    T("linq", "The LINQ", "b:3047a565", None, None, "white", tol=6),
    T("harrahs_1", "Harrah's", "b:8e0bd4a0", None, None, "cream", why="unnamed in the data"),
    T("harrahs_2", "Harrah's south tower", "b:a0e9b6ef", None, None, "cream", why="unnamed in the data"),
    T("venetian", "The Venetian", "b:cd5d96a1", None, None, "cream"),
    T("venezia", "The Venetian, Venezia tower", "b:3820bc28", None, None, "cream"),
    T("palazzo", "The Palazzo", "b:91f655d5", None, None, "cream"),
    T("campanile", "The Campanile", "b:181a8cb8", None, None, "brick", shape="campanile"),
    T("venetian_podium", "The Venetian casino", "b:5edcd1bd", 24, 3, "cream", tol=22, why="height missing; judged"),
    T("venetian_expo", "Venetian Expo", "b:0a0ea620", 26, 3, "sand", tol=22, why="height missing; judged"),
    T("sphere", "Sphere", disc(1118, 3300, 78.5, 16), 112, None, "led", shape="sphere", r=78.5, why="366 ft tall and 516 ft across: a ball cut off below its middle"),
    # ── The old Mirage, Treasure Island, Wynn
    T("guitar", "Hard Rock guitar tower", "b:bcbfc74a", 201, 42, "blue", tol=2, shape="guitar", face=0,
      why="height 0; about 660 ft and 42 storeys, topped out in May 2026 and glazed in blue that summer, opening in 2027. The two broad faces look north and south"),
    T("hard_rock_tower", "Hard Rock, the former Mirage tower", "p:1bfaf88e", None, None, "white", tol=5),
    T("hard_rock_podium", "Hard Rock, under reconstruction", "b:080cfc4c", 15, 1, "concrete", tol=22, why="height missing; judged. The volcano is gone"),
    T("treasure_island", "Treasure Island", "p:8b3605fc", 112, 36, "coral", why="36 storeys, the data says 38"),
    T("fashion_show", "Fashion Show", "b:d8a2af03", 22, 3, "silver", tol=22, why="height missing; judged"),
    T("trump", "Trump International", "p:2db2f59e", None, None, "gold"),
    T("trump_podium", "Trump International base", "b:67cafaa0", 24, 6, "gold", tol=6, why="64 floors belong to the tower; the base has six"),
    T("wynn", "Wynn", "b:15c05719", 187, 45, "bronze"),
    T("encore", "Encore", "b:516e1050", 192, 52, "bronze"),
    T("encore_podium", "Encore casino", "b:ccf87370", 18, 2, "bronze", tol=22, why="height missing; judged"),
    T("palms_place", "Palms Place", "b:5427f86d", None, None, "blue"),
    T("palms_fantasy", "Palms, Fantasy tower", "p:6b615bbd", None, None, "white"),
    T("palms", "Palms", "p:7489c0a8", None, None, "white"),
    T("palms_podium", "Palms casino", "b:0f11276d", 15, 2, "white", tol=22, why="25 floors belong to the towers; judged"),
    T("rio_masquerade", "Rio, Masquerade tower", "b:6302f588", 124, 41, "violet", why="406 ft; four overlapping outlines of 120 to 140 m in the data"),
    T("rio_ipanema", "Rio, Ipanema tower", "b:54fa4a49", None, None, "violet"),
    T("gold_coast", "Gold Coast", "p:43e17694", None, None, "white"),
    T("orleans", "The Orleans", "b:023a790e", 73, 22, "cream", why="unnamed and without a height; 22 storeys"),
    T("westin", "The Westin", "p:2e81654b", None, None, "sand"),
    T("platinum", "Platinum", "p:db7d1846", None, None, "bronze"),
    T("virgin_1", "Virgin Hotels, Canyon tower", "p:f6ff5705", None, None, "white"),
    T("virgin_2", "Virgin Hotels, Opal tower", "p:fbbde9f1", None, None, "white"),
    T("virgin_3", "Virgin Hotels, Ruby tower", "p:4df0956c", None, None, "white"),
    T("park_towers", "Park Towers at Hughes Center", "b:2c0a3434", 70, 20, "cream", why="unnamed; 20 storeys of large flats, 3.5 m each"),
    T("park_towers_2", "Park Towers at Hughes Center 2", "b:7d224a24", 70, 20, "cream", why="25 m for 20 storeys; an average"),
    T("wells_fargo", "Wells Fargo Tower, Hughes Center", "b:0f1ea29b", 70, 18, "bronze", why="21 m for 18 storeys; an average, 3.9 m an office floor"),
    T("desert_blue", "Wyndham Desert Blue", "p:025bb5ac", None, None, "sand"),
    # ── North Strip
    T("resorts_world", "Resorts World", "p:c3d8b802", None, 59, "red"),
    T("resorts_world_podium", "Resorts World casino", "b:76835a4e", 22, 3, "white", tol=22, why="height missing; judged"),
    T("circus_skyrise", "Circus Circus, Skyrise tower", "p:41bb59b3", None, None, "white"),
    T("circus_west", "Circus Circus, West tower", "p:6f13a4a0", None, None, "white"),
    T("circus_casino_1", "Circus Circus, Casino tower", "p:871add34", None, None, "white"),
    T("circus_casino_2", "Circus Circus, Casino tower wing", "p:61b0dbf1", None, None, "white"),
    T("adventuredome", "The Adventuredome", "b:8083e454", 38, None, "pink", tol=5, shape="dome", why="height missing; the pink glass dome, judged"),
    T("fontainebleau", "Fontainebleau", "b:38e5430e", 224, 67, "blue", why="unnamed in the data; 735 ft, the tallest building in the city; 67 storeys"),
    T("fontainebleau_podium", "Fontainebleau casino", "b:cd8d2ed7", 34, 6, "blue", tol=18, why="height missing; judged"),
    T("turnberry_1", "Turnberry Place 1", "b:77171950", None, None, "cream", why="unnamed in the data"),
    T("turnberry_2", "Turnberry Place 2", "b:5dd95b27", None, None, "cream", why="unnamed in the data"),
    T("turnberry_3", "Turnberry Place 3", "b:4badb61e", None, None, "cream", why="named after a tenant in the data"),
    T("turnberry_4", "Turnberry Place 4", "b:647c1bc0", None, None, "cream", why="unnamed in the data"),
    T("turnberry_w", "Turnberry Towers west", "b:533e53a9", None, None, "cream"),
    T("turnberry_e", "Turnberry Towers east", "b:bb8c622c", None, None, "cream"),
    T("sky_las_vegas", "Sky Las Vegas", "b:ee088900", None, None, "blue"),
    T("allure", "Allure", "b:3de6ab2b", None, None, "blue"),
    T("hgv_boulevard", "Hilton Grand Vacations on the Boulevard", "b:7c04313f", None, None, "cream"),
    T("westgate", "Westgate", "p:8dc827c7", None, None, "white"),
    T("lvcc_west", "Convention Center West Hall", "b:c6b95181", 34, 3, "white", tol=10, why="height missing; judged from its sweeping roof"),
    T("lvcc", "Las Vegas Convention Center", "b:92de73a5", 20, 2, "sand", tol=22, why="height missing; judged"),
    T("springhill", "SpringHill Suites", "p:16d766fd", None, None, "sand"),
    T("sahara", "Sahara, Alexandria tower", "b:baee950b", 78, 24, "white", why="31 m for 24 storeys; an average. The other two towers are missing from the data and are left out"),
    T("sahara_podium", "Sahara casino", "b:c3977965", 18, 2, "white", tol=18),
    T("strat", "The Strat", disc(1707, 6203, 22, 10), 350, None, "white", shape="strat", why="1,149 ft to the tip of the mast; the pod is 244 to 281 m up"),
    T("strat_hotel", "The Strat hotel", "b:fa1b9f3a", None, None, "white", tol=5, why="unnamed in the data"),
    T("palace_station", "Palace Station", "b:f4a7ce3d", None, None, "white", why="unnamed in the data"),
    # ── Downtown
    T("circa", "Circa", box(2583, 8950, 112, 24, 29), 140, 35, "black", why="458 ft; the data gives 152 m to the whole block, but the tower is a slab along its Main Street side, judged"),
    T("circa_podium", "Circa sportsbook and pool deck", "b:2e2c96aa", 34, 7, "black", tol=6, why="judged"),
    T("plaza_south", "Plaza, south tower", "p:bf3f8011", 72, 22, "white", why="height missing; 22 storeys, published"),
    T("plaza_north", "Plaza, north tower", "p:dd5341df", 82, 25, "white", why="height missing; judged, a few storeys above its twin"),
    T("golden_nugget_rush", "Golden Nugget, Rush tower", "p:50665f4b", 90, 25, "gold", why="no height or storeys; 25 storeys, judged at 3.6 m"),
    T("golden_nugget", "Golden Nugget", "p:6f8c954c", None, None, "gold"),
    T("the_d", "The D", "p:9585e521", None, None, "red", why="named after a tenant in the data"),
    T("fremont", "Fremont", "p:d3fe15d0", 54, 14, "white", why="the building's 54 m belongs to this part"),
    T("fremont_podium", "Fremont casino", "b:c748c3d2", 13, 3, "white", **LOW, why="54 m belongs to the tower; the casino has four floors at most"),
    T("four_queens_1", "Four Queens", "p:3f8c26bb", None, None, "white"),
    T("four_queens_2", "Four Queens south tower", "p:bf8a6f58", 58, 18, "white", why="no height or storeys; judged like its twin"),
    T("binions", "Binion's, the old Mint tower", "p:622f0859", 83, 26, "white", why="unnamed; 26 storeys, the data says 22"),
    T("downtown_grand", "Downtown Grand", "p:71cbabee", None, None, "bronze"),
    T("downtown_grand_2", "Downtown Grand annex", "b:531a5bc4", None, None, "bronze", why="28 m for 19 storeys; an average"),
    T("california_1", "California", "p:fb163e74", None, None, "white"),
    T("california_2", "California west tower", "p:b18a25c3", None, None, "white"),
    T("main_street_station", "Main Street Station", "p:d13e7b34", None, None, "brick"),
    T("ogden", "The Ogden", "b:5ced698b", 73, 21, "white", why="26 m for 21 storeys; an average, taken from the storeys"),
    T("juhl", "Juhl", "p:b7609efd", 56, 18, "white", tol=5, why="no height or storeys; judged"),
    T("newport", "Newport Lofts", "b:3aa12022", 82, 23, "white", why="102 m for 23 storeys looks too tall; 3.6 m a loft, judged"),
    T("soho", "Soho Lofts", "b:9d792b85", 62, 17, "brick", why="unnamed, 10 m for 18 storeys; an average"),
    T("city_hall", "Las Vegas City Hall", "b:bffcc9fc", 47, 7, "silver", tol=5, why="21 m is an average; seven tall storeys with the solar trees, judged"),
    T("bofa", "Bank of America Plaza", "b:22245133", 68, 16, "bronze", why="34 m is an average; 16 office storeys, judged"),
    T("justice_center", "Regional Justice Center", "p:08eb0c2e", 67, 17, "stone", why="height missing; 17 storeys at 4 m"),
    T("wmc_a", "World Market Center A", "b:73774322", 45, 10, "red", tol=5, why="20 m for 10 tall showroom storeys; an average, 4.5 m each"),
    T("wmc_b", "World Market Center B", "b:ed224b40", 72, 16, "red", tol=5, why="19 m; an average, 4.5 m each"),
    T("wmc_c", "World Market Center C", "b:53f35889", 72, 16, "red", tol=5, why="height missing; 16 storeys, 4.5 m each"),
    # ── The airport
    T("airport_tower", "Airport control tower", disc(2960, -727, 9, 8), 107, None, "white", shape="control", why="352 ft; the wide outline is the building at its foot"),
    T("terminal_1", "Harry Reid Airport, Terminal 1", "b:7949278e", 18, 3, "sand", tol=22, why="10 m is an average; judged"),
    T("terminal_3", "Harry Reid Airport, Terminal 3", "b:7e27e3f0", 22, 4, "white", tol=18, why="18 m is an average; judged"),
    T("concourse_d", "Harry Reid Airport, Concourse D", "b:0434d0c6", 20, 3, "white", tol=22, why="height missing; judged"),
    T("a_gates", "Harry Reid Airport, A gates", "b:649439e8", 11, 2, "sand", tol=22),
    T("c_gates", "Harry Reid Airport, C gates", "b:0db1d073", 11, 2, "sand", tol=22),
    # ── Farther out, seen from the high windows
    T("south_point", "South Point", box(-56, -8905, 190, 24, 90), 88, 25, "sand", why="25 storeys; only its casino is in the data, so the slab's length and place on it are judged"),
    T("durango", "Durango", box(-9747, -3077, 110, 24, 0), 66, 15, "bronze", why="216 ft; only its casino is in the data, so the slab's length and place on it are judged"),
]

# Tower cranes over the ballpark in December 2026. Cranes are there; these exact places on the site are judged.
CRANES = [(330, 780, 105), (505, 815, 110), (470, 960, 105), (318, 935, 100)]

# Boxes in the raw data that are not buildings of that height: roof signs, small shops with a sign tower.
NOT_TOWERS = {"e499c7e0": "a drive-through under a sign", "a26903d2": "a drive-through under a sign", "ba52c2c4": "a lift shaft of the Flamingo", "7ad0ddc6": "roof deck of the Rio", "2ce5a7ac": "roof restaurant of the Rio",
              "4aa5cf62": "second outline of the Rio tower", "0ae974f7": "roof garden blocks on the Cosmopolitan podium", "0d982abf": "the same", "8cedb45f": "the same", "7dac3ed7": "ten floors but ten metres: low flats"}


# ─── Ground and mountains ────────────────────────────────────
class Land:
    def __init__(self, path):
        d = np.load(path); self.D, self.x0, self.y0, self.n = d["D"], float(d["x0"]), float(d["y0"]), 256 * 2 ** int(d["z"])
        # Zoom 10 has hotels in it as bumps; the lower quartile of the neighbourhood is the street.
        self.street = percentile_filter(self.D, 25, size=9)

    def at(self, x, y, grid=None):
        G = self.D if grid is None else grid
        lon, lat = LON0 + np.asarray(x) / KX, np.radians(LAT0 + np.asarray(y) / KY)
        px = (lon + 180) / 360 * self.n - self.x0 - .5; py = (1 - np.arcsinh(np.tan(lat)) / math.pi) / 2 * self.n - self.y0 - .5
        j, i = np.clip(np.floor(px).astype(int), 0, G.shape[1] - 2), np.clip(np.floor(py).astype(int), 0, G.shape[0] - 2)
        a, b = np.clip(px - j, 0, 1), np.clip(py - i, 0, 1)
        return (1 - b) * ((1 - a) * G[i, j] + a * G[i, j + 1]) + b * ((1 - a) * G[i + 1, j] + a * G[i + 1, j + 1])


CURVE = (1 - .13) / (2 * 6371000)                               # the earth falls away; refraction gives 13 % of it back
BANDS = [(5000, 22000), (22000, 42000), (42000, 90000)]          # near hills, the valley's walls, the far ranges


def ridges(land, x, y, eye):
    """Three rows of elevation angles, degrees, one per half degree of compass bearing from 0 (north) clockwise."""
    az = np.radians(np.arange(720) / 2)
    out = []
    e0 = float(land.at(x, y, land.street)) + eye
    for lo, hi in BANDS:
        r = np.arange(lo, hi, 90)[:, None]
        px, py = x + r * np.sin(az), y + r * np.cos(az)
        a = np.degrees(np.arctan2(land.at(px, py) - e0 - r * r * CURVE, r))
        out.append(a.max(0))
    return np.array(out)


STANDS = [("south", "Mandalay Bay, street", 0, 0, 2), ("mid", "Bellagio and Caesars", 100, 2400, 2), ("north", "the Strat", 1700, 6200, 2), ("downtown", "Fremont Street", 2600, 8800, 2)]
CODE = "".join(chr(c) for c in range(35, 127) if chr(c) not in "\\`")   # 90 plain characters, none needing an escape in a quoted string
CODE = CODE.replace('"', "")
STEP = .05


# ─── Streets ─────────────────────────────────────────────────
ROADS = [  # shown name, kind, width, names in the data, axis the road runs along
    ("Las Vegas Boulevard", "strip", 36, ["South Las Vegas Boulevard", "Las Vegas Boulevard", "North Las Vegas Boulevard"], "y"),
    ("I-15", "freeway", 60, ["Las Vegas Freeway"], "y"), ("I-215", "freeway", 50, ["Bruce Woodbury Beltway"], "x"),
    ("US 95 / I-11", "freeway", 50, ["Purple Heart Highway", "Oran K. Gragson Freeway"], "x"),
    ("Tropicana Avenue", "avenue", 30, ["West Tropicana Avenue", "East Tropicana Avenue"], "x"), ("Flamingo Road", "avenue", 30, ["West Flamingo Road", "East Flamingo Road"], "x"),
    ("Sahara Avenue", "avenue", 30, ["West Sahara Avenue", "East Sahara Avenue"], "x"), ("Charleston Boulevard", "avenue", 30, ["West Charleston Boulevard", "East Charleston Boulevard"], "x"),
    ("Spring Mountain Road", "avenue", 26, ["Spring Mountain Road", "Sands Avenue", "East Twain Avenue"], "x"), ("Desert Inn Road", "avenue", 26, ["West Desert Inn Road", "East Desert Inn Road", "Wilbur Clark D.I. Road"], "x"),
    ("Harmon Avenue", "avenue", 22, ["West Harmon Avenue", "East Harmon Avenue"], "x"), ("Hacienda Avenue", "avenue", 22, ["West Hacienda Avenue"], "x"),
    ("Russell Road", "avenue", 28, ["West Russell Road", "East Russell Road"], "x"), ("Sunset Road", "avenue", 28, ["West Sunset Road", "East Sunset Road"], "x"),
    ("Warm Springs Road", "avenue", 26, ["West Warm Springs Road", "East Warm Springs Road"], "x"), ("Washington Avenue", "avenue", 24, ["West Washington Avenue", "East Washington Avenue"], "x"),
    ("Lake Mead Boulevard", "avenue", 26, ["West Lake Mead Boulevard", "East Lake Mead Boulevard"], "x"),
    ("Decatur Boulevard", "avenue", 30, ["South Decatur Boulevard", "North Decatur Boulevard"], "y"), ("Jones Boulevard", "avenue", 28, ["South Jones Boulevard", "North Jones Boulevard"], "y"),
    ("Valley View Boulevard", "avenue", 24, ["South Valley View Boulevard"], "y"), ("Dean Martin Drive", "avenue", 18, ["Dean Martin Drive"], "y"),
    ("Frank Sinatra Drive", "avenue", 18, ["Frank Sinatra Drive"], "y"), ("Koval Lane", "avenue", 20, ["Koval Lane"], "y"), ("Paradise Road", "avenue", 26, ["Paradise Road"], "y"),
    ("Maryland Parkway", "avenue", 28, ["South Maryland Parkway"], "y"), ("Eastern Avenue", "avenue", 28, ["South Eastern Avenue", "North Eastern Avenue"], "y"),
    ("Pecos Road", "avenue", 26, ["South Pecos Road", "Pecos Road", "North Pecos Road"], "y"), ("Fremont Street", "avenue", 22, ["Fremont Street"], "x"),
]


def centreline(pieces, axis, step=300, tol=22):
    """One line down the middle of both carriageways: the average crossing in slices along the road's axis."""
    pts = []
    for g in pieces:
        n = max(1, int(g.length // 20)); pts += [g.interpolate(k / n, normalized=True).coords[0] for k in range(n + 1)]
    a = np.array(pts); u = a[:, 0 if axis == "x" else 1]; v = a[:, 1 if axis == "x" else 0]
    out = []
    for lo in np.arange(u.min(), u.max(), step):
        m = (u >= lo) & (u < lo + step)
        if m.sum() > 2: out.append((u[m].mean(), np.median(v[m])))
    line = shapely.LineString([(p, q) if axis == "x" else (q, p) for p, q in out]).simplify(tol)
    return [(round(x), round(y)) for x, y in line.coords]


# ─── Places ──────────────────────────────────────────────────
# (key, x, y, eye above the ground, bearing of the room's -Z, why). A key that is a room of the resort walk is that room.
# key, x, y, eye height, bearing, note, and the ground where the scan of the resort knows better than the terrain map
PLACES = [
    ("Mandalay Bay, outdoors", [
        ("mandalay_beach", -95, -133, 2, 220, "On the sand by the water, as every guest sees it: across the wave pool to the wave wall, the convention centre behind it and the McCullough Range. In December the sun sets to the right of the middle. The gold tower stands behind you", 4),
        ("mandalay_place", -100, 262, 21, 0, "Over the roofs of the shops that bridge Mandalay Bay Road, halfway to Luxor: the pyramid fills the north, the W stands to the west, the Boulevard to the east"),
        ("beach_club", -84, -186, 2, 350, "Moorea, the beach club between the wave pool and its bungalows. Tower ahead to the right, W to the left, as the room has them"),
        ("cabana_row", -20, -240, 2, 10, "The cabanas and villas in the south-east corner of the gardens. Tower ahead to the left, the Tropicana corner beyond its east wing"),
        ("lazy_river", -190, -205, 2, 30, "Inside the lazy river's loop, west of the wave pool. Tower ahead"),
        ("rave_stage", -85, -235, 2, 35, "The foot of the beach stage, turned north-east: tower to the left, airport and Frenchman Mountain to the right"),
        ("strip_sidewalk", 172, -38, 2, 302, "The Boulevard's east pavement, just far enough south for the great sign to stand between the gold tower and Luxor's pyramid. The road crosses the view; the Strip itself stands at the right edge, up the road"),
        ("front_drive", 80, 64, 2, 90, "Out of the front doors: the Boulevard, the empty lots, the airport and the eastern hills. No Strip at all"),
        ("valet_garage", -318, 222, 2, 20, "The west valet, where the drive comes round the W. Ahead Luxor's pyramid over the back of the shops and CityCenter beside it, the W to the right, the garage behind you"),
        ("convention_center", -118, -522, 2, 180, "The convention centre's south doors: open sky, South Point and the McCullough Range"),
        ("ultra_arena", -482, -100, 2, 280, "The arena's west side: Allegiant Stadium across the freeway, Red Rock behind it"),
        ("sky_bridge", 12, 246, 9, 0, "Where the tram crosses Mandalay Bay Road. Pyramid to the left, Excalibur and New York-New York ahead, MGM Grand and the ballpark to the right"),
    ]),
    ("Mandalay Bay, windows", [
        ("guest_room", -28, 141, 82, 8, "24th floor, the end of the north wing: straight up the Strip"),
        ("guest_room_pool", -80, -14, 82, 190, "The same floor on the garden side: wave pool below, convention centre, McCullough Range"),
        ("guest_corridor", -90, 20, 82, 350, "The window seat, inner side of the west wing: the W to the left, the pyramid and the Strip ahead, the north wing shuts off the right"),
        ("foundation_room", -28, 141, 140, 8, "Top floor, north end"),
        ("skyfall_lounge", -236, 158, 131, 17.8, "The lounge near the top of the W, the end of its east wing: the pyramid's point below, the Strip straight ahead, valley and mountains to the left", 3),
        ("delano_wing", -245, 158, 60, 10, "The W's east wing, half way up, north side. Mandalay Bay is to the right, as in the walk"),
    ]),
    ("Next door", [
        ("strip_luxor", 168, 545, 2, 225, "Before the Luxor's east tower, looking back south-west: Mandalay Bay left of the middle, where the walk's door leads, then the W, the pyramid and the tower at the right", -1),
        ("luxor_atrium", 102, 305, 2, 17, "Out of Luxor's doors by the Boulevard: the obelisk, Excalibur, the great signs, MGM Grand and the ballpark up the road", 0),
        ("strip_excalibur", 178, 1020, 2, 222, "The MGM Grand corner, across the Boulevard. Castle ahead, the pyramid's point and the gold tower to the left, where the walk's door to Luxor leads; from any nearer corner the castle hides the pyramid"),
        ("excalibur_courtyard", -232, 664, 2, 38, "West of the hotel, by the drive on the Reno Avenue side: the castle's cones between the two white towers, Luxor's dark steps to the south"),
    ]),
    ("Where the limousine stops: the resort from its kerb, and the view back out", [
        ("dest_mandalay_bay", 172, -38, 2, 302, "Across the Boulevard, as in strip_sidewalk: the gold tower with its name, and the great sign"),
        ("dest_mandalay_bay_out", 172, -38, 2, 354, "The Boulevard northward: the pyramid to the left, the lights of the Strip at the end of the road"),
        ("dest_luxor", 122, 505, 2, 252, "The drive off the Boulevard: the sphinx, the pyramid behind it, the W and the gold tower to the left"),
        ("dest_luxor_out", 122, 505, 2, 17, "Up the Boulevard: Excalibur, the ballpark, MGM Grand"),
        ("dest_excalibur", 152, 905, 2, 258, "Across the Boulevard: the castle between the two white hotel towers, its sign to the left"),
        ("dest_excalibur_out", 178, 1020, 2, 335, "New York-New York and MGM Grand face to face over the crossing"),
        ("dest_bellagio", 112, 2330, 2, 284, "The lake rail: Bellagio across the water, Caesars Palace to the right"),
        ("dest_bellagio_out", -20, 2293, 2, 85, "From the door over the lake: Eiffel Tower, Paris, Planet Hollywood"),
        ("dest_circa", 2478, 8742, 2, 19, "Main Street by the Plaza: Circa's black slab with its red lines between the golden Plaza and the downtown towers"),
        ("dest_circa_out", 2492, 8815, 2, 180, "Down Main Street with your back to Circa: the Golden Nugget to the left, City Hall, the beam of the pyramid far to the south"),
    ]),
]


# ─── Build ───────────────────────────────────────────────────
def main():
    ap = argparse.ArgumentParser(); ap.add_argument("data"); ap.add_argument("--out", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "../docs/js/gfx/vegas/data.js"))
    args = ap.parse_args(); at = lambda f: os.path.join(args.data, f)
    land = Land(at("dem.npz")); home = float(land.at(-28, 34, land.street))
    print("Mandalay Bay stands at", round(home, 1), "m")
    src = {"b": load(at("b.parquet")), "p": load(at("p.parquet"))}
    index = {k: {r["id"][:8]: r for r in rows} for k, rows in src.items()}

    def find(token):
        kind, key = token.split(":")
        if key not in index[kind]: raise SystemExit(f"{token} is not in this release")
        return index[kind][key]

    out, used, used_h, log = [], [], [], []

    def add(key, name, g, h, fl, skin, extra):
        tol = extra.pop("tol", 2.5)
        if g.geom_type == "MultiPolygon": g = max(g.geoms, key=lambda p: p.area)
        # Closing, then opening again takes off the small notches without losing wings.
        s = g.buffer(tol / 2, join_style="mitre").buffer(-tol / 2, join_style="mitre")
        s = (s if s.geom_type == "Polygon" else g).simplify(tol)
        c = g.centroid if key != "luxor_sphinx" else g.envelope.centroid
        x, y = round(c.x), round(c.y); ring = list(shapely.geometry.polygon.orient(s).exterior.coords)[:-1]
        ground = round(float(land.at(c.x, c.y, land.street)) - home)
        out.append([key, name, x, y, ground, round(h, 1) if h % 1 else int(h), int(fl or 0), skin, [int(round(v)) for px, py in ring for v in (px - x, py - y)], extra])

    for key, name, source, h, fl, skin, extra in RESORTS:
        extra = dict(extra); why = extra.pop("why", None)
        if isinstance(source, str):
            source, _, clip = source.partition("@")
            rows = [find(t) for t in source.split("+")]
            g = shapely.unary_union([r["g"].buffer(.6, join_style="mitre") for r in rows]) if len(rows) > 1 else rows[0]["g"]
            if clip: g = g.intersection(shapely.box(*map(float, clip.split(","))))
            used += [r["g"] for r in rows]; raw_h, raw_f = rows[0]["height"], rows[0]["num_floors"]
        else:
            g = shapely.Polygon(source); used.append(g); raw_h = raw_f = None
        fl = fl or raw_f; h = h or raw_h or (fl and fl * FLOOR)
        if raw_h and fl and h == raw_h and h < fl * 2.6: h = fl * FLOOR
        used_h += [h] * (len(used) - len(used_h))
        if why: log.append(f"  {key}: {raw_h and round(raw_h)} m, {raw_f} floors -> {round(h)} m, {fl or '-'} floors. {why}")
        add(key, name, g, h, fl, skin, extra)
    print("Put right by hand:", *log, sep="\n")

    # Everything else of 30 m and more, straight from the data.
    taken = shapely.STRtree(used); extra_rows = []
    for kind in "bp":
        for r in src[kind]:
            fl, h, i8 = r["num_floors"] or 0, r["height"] or 0, r["id"][:8]
            if h < fl * 2.6: h = fl * FLOOR                       # a height below its storeys is an average over the whole plot
            if h < 30 or i8 in NOT_TOWERS or (r["g"].area < 160): continue
            over = [k for k in taken.query(r["g"]) if used[k].intersection(r["g"]).area > .4 * r["g"].area]
            if over:
                if h > max(used_h[k] for k in over) + 8: print(f"  left out, stands on something listed: {i8} {r['n']} {round(h)} m {fl} floors {round(r['g'].area)} m2 at {round(r['g'].centroid.x)},{round(r['g'].centroid.y)}")
                continue
            if r["g"].area > 9000: h = min(h, fl * 3.1 or h)
            extra_rows.append((r["g"], r["n"], h, fl, i8))
    keep = []
    for row in sorted(extra_rows, key=lambda a: -a[2]):           # a part inside a building already taken adds nothing
        if not any(k[0].intersection(row[0]).area > .4 * row[0].area for k in keep): keep.append(row)
    keep.sort(key=lambda a: a[0].centroid.y)
    print("From the data as it is:", len(keep))
    for g, n, h, fl, i8 in keep:
        print(f"  {i8} {n} {round(g.centroid.x)},{round(g.centroid.y)} {round(h)} m {fl} floors {round(g.area)} m2")
        add("o_" + i8[:5], (n or "").replace(" - A Caesars Rewards Destination", ""), g, h, fl, "", {"tol": 7 if g.area < 6000 else 14}); used.append(g)

    # Fill: the rest of the city in 250 m cells.
    cell, X0, Y0, NX, NY = 250, -9000, -9500, 72, 98
    fill = np.zeros((NY, NX)); mass = np.zeros((NY, NX)); tree = shapely.STRtree([shapely.Polygon([(r[8][k] + r[2], r[8][k + 1] + r[3]) for k in range(0, len(r[8]), 2)]).buffer(0) for r in out])
    w = pq.read_table(at("w.parquet"), columns=["geometry", "height", "num_floors"])
    G = local(shapely.from_wkb(w["geometry"].to_numpy(zero_copy_only=False))); area = shapely.area(G); C = shapely.centroid(G); cx, cy = shapely.get_x(C), shapely.get_y(C)
    H = np.array([a or (b or 0) * FLOOR for a, b in zip(w["height"].to_pylist(), w["num_floors"].to_pylist(), strict=True)], float); H[H == 0] = np.where(area[H == 0] < 500, 4.5, 8)
    inside = np.zeros(len(G), bool); inside[np.unique(tree.query(C, predicate="within")[0])] = True
    ix, iy = ((cx - X0) // cell).astype(int), ((cy - Y0) // cell).astype(int); ok = ~inside & (ix >= 0) & (ix < NX) & (iy >= 0) & (iy < NY)
    np.add.at(fill, (iy[ok], ix[ok]), area[ok]); np.add.at(mass, (iy[ok], ix[ok]), (area * np.minimum(H, 40) ** 2)[ok])
    tall = np.sqrt(mass / np.maximum(fill, 1)); cover = fill / cell ** 2      # root mean square: the taller blocks count for more
    cls = np.clip(np.ceil(cover / .05), 0, 8).astype(int); cls[cover < .004] = 0
    hc = np.digitize(tall, [4.2, 5.2, 6.5, 8, 10, 13, 17, 23])
    rows = ["".join(CODE[int(a * 9 + b)] if a else " " for a, b in zip(cls[j], hc[j], strict=True)) for j in range(NY - 1, -1, -1)]

    # Streets, rails, runways.
    seg = load(at("seg.parquet")); lines = []
    for shown, kind, width, names, axis in ROADS:
        pieces = [r["g"] for r in seg if r["n"] in names and r["class"] in ("motorway", "trunk", "primary", "secondary")]
        if not pieces: print("no pieces for", shown); continue
        lines.append([shown, kind, width, centreline(pieces, axis, 300, 45 if kind == "avenue" else 25)])
    infra = load(at("infra.parquet"))
    # Harry Reid's four and North Las Vegas's three, longest first; the short bits are blast pads.
    for r in sorted((r for r in infra if r["class"] == "runway" and r["g"].length > 600), key=lambda r: -r["g"].length):
        a, b = r["g"].coords[0], r["g"].coords[-1]; lines.append(["Runway", "runway", 46, [(round(a[0]), round(a[1])), (round(b[0]), round(b[1]))]])
    mono = [r["g"] for r in seg if r["class"] == "monorail"]
    lines += [["Las Vegas Monorail", "rail", 4, rail(mono, 45)]]
    tram = [r["g"] for r in infra if r["n"] == "Mandalay Bay Tram" and r["g"].geom_type == "LineString"]
    lines += [["Mandalay Bay Tram", "rail", 4, rail(tram, 6)]]

    stands = {k: (label, x, y, eye, ridges(land, x, y, eye)) for k, label, x, y, eye in STANDS}
    for k, s in stands.items(): print(k, "highest", s[4].max(1).round(2), "at", s[4].argmax(1) / 2)
    write(args.out, out, rows, (cell, X0, Y0, NX, NY), lines, stands, home, land)


def rail(pieces, tol=12):
    pts = np.array([c for g in pieces for c in g.coords]); line = shapely.line_merge(shapely.unary_union(pieces))
    longest = line if line.geom_type == "LineString" else max(line.geoms, key=lambda g: g.length)
    # Two tracks and loose ends: walk the points by nearest neighbour from the southern end instead when the merge fell apart.
    if longest.length < .8 * (np.ptp(pts[:, 1])):
        left = [tuple(p) for p in pts]; cur = min(left, key=lambda p: p[1]); path = [cur]; left.remove(cur)
        while left:
            nxt = min(left, key=lambda p: (p[0] - cur[0]) ** 2 + (p[1] - cur[1]) ** 2)
            if math.dist(nxt, cur) > 400: break
            left = [p for p in left if math.dist(p, nxt) > 12]; path.append(nxt); cur = nxt
        longest = shapely.LineString(path)
    s = longest.simplify(tol)
    return [(round(x), round(y)) for x, y in s.coords]


def write(path, out, fill, grid, lines, stands, home, land):
    js = lambda v: json.dumps(v, ensure_ascii=False, separators=(",", ":"))
    enc = lambda row: "".join(CODE[int(np.clip(round((a + .4) / STEP), 0, len(CODE) - 1))] for a in row)
    parts = [HEAD.replace("@HOME@", str(round(home)))]
    parts.append("/** key, name, x, y, ground, height, floors, skin, outline as x,y pairs from the centre, extras */\nconst ROWS = [\n")
    for r in out:
        extra = r[9]; tail = "" if not extra else "," + "{" + ",".join(f"{k}:{js(v)}" for k, v in extra.items()) + "}"
        parts.append("[" + ",".join(js(v) for v in r[:9]) + tail + "],\n")
    parts.append("];\n" + AFTER_ROWS.replace("@CRANES@", js([list(c) for c in CRANES])))
    cell, X0, Y0, NX, NY = grid
    parts.append(FILL_DOC + f"export const FILL = {{ cell: {cell}, x0: {X0}, y0: {Y0}, nx: {NX}, ny: {NY}, rows: [\n" + "".join(js(r) + ",\n" for r in fill) + "] };\n")
    parts.append(FILL_FN)
    parts.append(ROAD_DOC + "export const ROADS = [\n" + "".join(js([n, k, w, [v for p in pts for v in p]]) + ",\n" for n, k, w, pts in lines) + "].map(([name, kind, width, line]) => ({ name, kind, width, line }));\n")
    parts.append(RIDGE_DOC + "export const RIDGES = {\n" + "".join(f"{k}: {{ label: {js(l)}, x: {x}, y: {y}, eye: {e}, layers: [\n" + "".join(js(enc(row)) + ",\n" for row in a) + "] },\n" for k, (l, x, y, e, a) in stands.items()) + "};\n" + RIDGE_FN)
    parts.append(PLACE_DOC + "export const PLACES = {\n")
    for title, rows in PLACES:
        parts.append(f"  // {title}\n")
        for key, x, y, eye, bearing, note, *ground in rows:
            z = ground[0] if ground else round(float(land.at(x, y, land.street)) - home)
            parts.append(f"  {key}: {{ x: {x}, y: {y}, ground: {z}, eye: {eye}, bearing: {bearing} }}, // {note}\n")
    parts.append("};\n" + PLACE_FN)
    text = "".join(parts).replace("@CODE@", js(CODE))
    os.makedirs(os.path.dirname(path), exist_ok=True); open(path, "w").write(text); print(path, len(text.encode()), "bytes", len(out), "buildings")


HEAD = '''/**
 * The real Las Vegas around the Strip, as numbers: what stands where, how high, and the mountains behind.
 * Made by scripts/build-vegas-skyline.py. Change the script, not this file.
 *
 * Building outlines, heights and roads: (c) OpenStreetMap contributors, Microsoft and the Overture Maps Foundation
 * (release 2026-12-16), Open Database License 1.0. This file is a derived database under the same licence:
 * https://opendatacommons.org/licenses/odbl/1-0/  https://openstreetmap.org/copyright  https://docs.overturemaps.org/attribution
 * Terrain: AWS Terrain Tiles; 3DEP and SRTM data courtesy of the U.S. Geological Survey.
 *
 * The map is flat and in metres: x runs east and y north of 36.0915 N, 115.1745 W, beside Mandalay Bay's gold tower.
 * Bearings are compass degrees: 0 north, 90 east. Heights stand on the building's own ground; ground is relative to
 * the street at Mandalay Bay, which is @HOME@ m above the sea. The city is as it was in December 2026.
 */

'''
AFTER_ROWS = '''
/**
 * Every building that matters to the skyline. The named resorts come first, then ("o_...") the other buildings of 30 m and more.
 * extras.shape, when a plain block with the outline will not do:
 *   pyramid   four faces from the outline to a point          spire      a square needle tapering to a small pyramid
 *   sphinx    a lying lion looking along `face`; only the head has the full height, the back is half
 *   turret    a round tower whose top third is a cone in `roof`
 *   stadium   a smooth black bowl with a rounded edge         ballpark   a `bowl` m high ring, `arches` steel arches of `span` m, open towards `face`
 *   deco      stepped setbacks to `height`, then a mast that ends at `mast`
 *   eiffel    four curved legs to a point                     balloon    a globe on a short stem
 *   cupola    starts at `base`                                wheel      radius `r`, its axle along `face`
 *   campanile a square shaft with a pyramid roof              sphere     radius `r`, cut off by the ground
 *   guitar    see GUITAR; the broad sides look along `face` and away from it
 *   dome      rounded over the outline                        strat, control   see PROFILES
 * extras.base: the height it starts at. extras.lean: degrees off upright, positive to the east.
 */
export const BUILDINGS = ROWS.map(([key, name, x, y, ground, height, floors, skin, outline, extras]) => ({ key, name, x, y, ground, height, floors, skin, outline, ...extras }));

/** Side views of the turned shapes, as [height, half width] pairs from the ground up. */
export const PROFILES = {
  strat: [[0, 22], [30, 15], [70, 10.5], [150, 8], [225, 8.5], [240, 12], [246, 22], [262, 28], [270, 27], [277, 18], [281, 9], [285, 4], [300, 2.5], [350, 0.6]],
  control: [[0, 7], [80, 6], [86, 11], [98, 11], [101, 6], [107, 0.5]],
  eiffel: [[0, 32], [14, 25], [30, 19], [31, 21], [35, 16], [60, 10], [62, 11.5], [66, 8.5], [100, 4.5], [142, 2.2], [145, 4], [149, 3], [165, 0.4]],
};
/** The guitar tower's front, the same way: two bodies back to back share this outline. Drawn from the published pictures. */
export const GUITAR = [[0, 40], [12, 46], [32, 48], [55, 45], [80, 36], [100, 31], [118, 31], [140, 35], [160, 38], [176, 36], [184, 28], [188, 22], [195, 15], [201, 6]];
/** Tower cranes at the ballpark, [x, y, height]. */
export const CRANES = @CRANES@;

'''
FILL_DOC = '''/**
 * The rest of the city, for far blocks in the haze and the carpet of lights seen from high windows. Square cells of `cell`
 * metres; row 0 is the northernmost, a space is empty desert. Read it with fillAt.
 */
'''
FILL_FN = '''const CODE = @CODE@;
const digit = Object.fromEntries([...CODE].map((c, i) => [c, i]));
const ROOF = [3.8, 4.7, 5.8, 7.2, 9, 11.5, 15, 20, 28];
/** The cell's built-up share of the ground (0 to 0.4) and its usual roof height in metres. */
export function fillAt(col, row) {
  const c = FILL.rows[row]?.[col] ?? " ";
  if (c === " ") return { cover: 0, height: 0 };
  return { cover: Math.floor(digit[c] / 9) * 0.05, height: ROOF[digit[c] % 9] };
}

'''
ROAD_DOC = '''/** Main roads, rails and runways: kind, width in metres and the middle of the road as x,y pairs. */
'''
RIDGE_DOC = '''/**
 * The mountain horizon from four standpoints on the street. Three layers, nearest first (5 to 22 km, 22 to 42 km, 42 to 90 km), each one
 * character per half degree of bearing from north, clockwise. From Mandalay Bay:
 *   near  Sunrise and Frenchman Mountain (52 to 64 degrees), Black Mountain (138 to 152), Blue Diamond Hill (258 to 275), La Madre's foothills (304 to 314)
 *   mid   Gass Peak and the Las Vegas Range (350 to 15), the McCullough Range (145 to 180), Mount Potosi (238 to 250), Mount Wilson and the Red Rock cliffs (265 to 288), La Madre Mountain (289 to 305)
 *   far   Mount Charleston (293) and Mummy Mountain (299), the Sheep Range (350 to 12), the south McCulloughs (180), Arizona beyond Lake Mead (55 to 110)
 */
'''
RIDGE_FN = '''const AWAY = [19000, 31000, 52000];
/** Elevation of a layer's edge in degrees above the eye's own level, at any compass bearing. An `eye` of 140 m lowers the near hills by 0.4 of a degree. */
export function ridgeAt(stand, layer, bearing, eye = 2) {
  const row = RIDGES[stand].layers[layer], at = ((((bearing % 360) + 360) % 360) * 2), i = Math.floor(at), t = at - i;
  const read = (k) => digit[row[k % 720]] * 0.05 - 0.4;
  return read(i) * (1 - t) + read(i + 1) * t - ((eye - 2) / AWAY[layer]) * 57.3;
}
/** The standpoint whose mountains to use for a place. */
export function ridgesFor({ y }) {
  if (y < 1500) return "south";
  return y < 4300 ? "mid" : y < 7600 ? "north" : "downtown";
}

'''

PLACE_DOC = '''/**
 * Where the rooms are, and which way they look. x, y: metres on the map. ground: the street there against Mandalay Bay's.
 * eye: metres above that street. bearing: the compass direction of the room's -Z axis (away from the camera); +X is 90 degrees clockwise of it.
 */
'''
PLACE_FN = '''
/** A viewpoint anywhere along the Boulevard, by northing; looks north unless told to look `back`. */
export function onBoulevard(y, back = false) {
  const { line } = ROADS[0]; let i = 0;
  while (i < line.length - 4 && line[i + 3] < y) i += 2;
  const [ax, ay, bx, by] = line.slice(i, i + 4), t = (y - ay) / (by - ay);
  const near = BUILDINGS.reduce((a, b) => (Math.abs(b.y - y) < Math.abs(a.y - y) ? b : a));
  return { x: ax + (bx - ax) * t, y, ground: near.ground, eye: 2, bearing: ((Math.atan2(bx - ax, by - ay) * 180) / Math.PI + (back ? 180 : 360)) % 360 };
}

/** How a building looks from a place: distance in metres, bearings of its left and right edge, the angles of its foot and top, all in degrees. */
export function sight(place, b) {
  const dx = b.x - place.x, dy = b.y - place.y, distance = Math.hypot(dx, dy), deg = 180 / Math.PI;
  const mid = Math.atan2(dx, dy) * deg;
  let left = 0, right = 0;
  for (let i = 0; i < b.outline.length; i += 2) {
    const off = ((Math.atan2(dx + b.outline[i], dy + b.outline[i + 1]) * deg - mid + 540) % 360) - 180;
    left = Math.min(left, off); right = Math.max(right, off);
  }
  const foot = b.ground - place.ground - place.eye - (distance * distance * 0.87) / 12742000;
  return { distance, bearing: (mid + 360) % 360, left: (mid + left + 360) % 360, right: (mid + right + 360) % 360, foot: Math.atan2(foot + (b.base ?? 0), distance) * deg, top: Math.atan2(foot + (b.mast ?? b.height), distance) * deg };
}
'''

if __name__ == "__main__":
    main()
