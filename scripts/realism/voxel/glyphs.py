"""Hieroglyphs of our own drawing for cubes: small pictures nine cells wide and up to nine high, and how they stand in columns. No Blender, no room."""
import numpy as np

ART = dict(
eye="""
.#######.
#.......#
..#####..
.#..#..#.
#..###..#
.#..#..#.
..#####..
..##..##.
..#....##""", bird="""
.....##..
....####.
....#.###
...####..
.######..
######...
.####....
..#.#....
.##.##...""", ankh="""
...###...
..#...#..
..#...#..
...#.#...
#########
....#....
....#....
....#....
....#....""", water="""
.#..#..#.
#.##.##.#
.........
.#..#..#.
#.##.##.#
.........
.#..#..#.
#.##.##.#""", sun="""
..#####..
.#.....#.
#..###..#
#..###..#
#..###..#
.#.....#.
..#####..""", reed="""
...##....
..####...
..#####..
..####...
..####...
...##....
...#.....
...#.....
...#.....""", snake="""
......###
......#.#
......##.
.##...##.
####..##.
##.##.##.
##..####.
#....##..""", beetle="""
#..###..#
.#.###.#.
..#####..
#########
..##.##..
####.####
..##.##..
.#.###.#.
#.......#""", throne="""
##.......
##.......
##.......
##.......
########.
########.
##....##.
##....##.
########.""", lotus="""
#...#...#
##.###.##
.#######.
..#####..
...###...
....#....
.#..#..#.
.##.#.##.
...###...""", pyramid="""
....#....
...###...
...###...
..##.##..
..##.##..
.##...##.
.##...##.
#########""", cat="""
.#.#.....
.###.....
.####....
.###.....
..####...
..#####..
..#####.#
..####..#
..######.""", boat="""
....#....
...##....
..####...
.#####...
....#....
#...#...#
##..#..##
.#######.
..#####..""", hand="""
.........
#########
#########
.....#..#
.#######.""", bread="""
...###...
.#######.
#########
#########""", door="""
#########
#.......#
#########
.........
#########
#.......#
#########""", feather="""
...###...
..#####..
..####.#.
..#####..
..###.#..
..####...
...##....
...##....
...##....""", moon="""
#.......#
##.....##
#########
.#######.
...###...""")
GLYPHS = {k: np.array([[c == '#' for c in r.ljust(9, '.')] for r in v.strip('\n').split('\n')[::-1]]).T for k, v in ART.items()}; NAMES = list(GLYPHS); BIG = [k for k in NAMES if GLYPHS[k].shape[1] >= 8]


def column(high, seed=1, gap=2):
    """signs one under the other -> numbers [9][high]: 0 nothing, 1.. which ink"""
    g = np.random.default_rng(seed); out = np.zeros((9, high), int); y = high; last = None; n = 0
    while True:
        k = NAMES[int(g.integers(len(NAMES)))]
        if k == last: continue
        m = GLYPHS[k]; h = m.shape[1]
        if y - h < 0: break
        y -= h; out[:, y:y + h][m] = 1 + (n + int(g.integers(2))) % 3 if n % 3 == 0 else 1; y -= gap; last = k; n += 1
    if y > 1: out = np.roll(out, -((y + gap) // 2), 1)      # as much air above as below
    return out


def text(cols, high, seed=1, rule=True, side=2):
    """columns of signs between thin rules -> numbers [w][high], 9 for a rule"""
    w = cols * (9 + 2 * side) + (cols + 1 if rule else 0); out = np.zeros((w, high), int); x = 0
    for c in range(cols):
        if rule: out[x] = 9; x += 1
        out[x + side:x + side + 9] = column(high, seed * 31 + c); x += 9 + 2 * side
    if rule: out[x] = 9
    return out


def grown(m, k): return np.repeat(np.repeat(m, k, 0), k, 1)
