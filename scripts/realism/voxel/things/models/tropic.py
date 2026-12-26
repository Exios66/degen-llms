"""The South Seas of the casino in cubes: beds of leaves and blossoms for its planted walls, and the lantern dragon that swims laps under the ceiling (head, link, tail; `lap` in docs/js/gfx/voxel/things.js)"""
import sys
from vkit import *
from vox_bloom import leaf
GOLD = 'gold #e3b45a'; DARK = 'gold #a87a34'
BROAD = ['leaf #1f6a3a', 'leaf #2c8046', 'leaf #17552f', 'leaf #3b9150']; CROTON = [('leaf #7c1f33', 'leaf #d8573e'), ('leaf #a8502a', 'leaf #f0b04a'), ('leaf #2c6b3a', 'leaf #d9c04c')]


def tuft(v, x, z, n, reach, high, w, tones, seed, ribs=None):
    for i in range(n): a = (i + .3) * 2.39996 + seed; k = (i + .5) / n; r = reach * (.45 + .55 * k); h = high * (1.05 - .55 * k); c, s = math.cos(a), math.sin(a) * .72; leaf(v, [(x + c * .02, .02, z + s * .02), (x + c * r * .5, h, z + s * r * .5), (x + c * r, h * .86, z + s * r), (x + c * r * 1.35, h * .45, z + s * r * 1.35)], w, tones[i % len(tones)], ribs[i % len(ribs)] if ribs else 'leaf #7db35c', .2)


@thing('bed_leaf', cell=.0125, seed=3, far='draw')
def bed_leaf(v):
    """broad leaves of the tropics, croton between them"""
    v.box(-.30, .30, 0, .025, -.16, .16, speck('soil #3c2c20', 'soil #4a382a', seed=2)); tuft(v, -.10, 0, 17, .27, .40, .125, BROAD, 1); tuft(v, .17, .02, 13, .19, .30, .08, [c[0] for c in CROTON], 4, [c[1] for c in CROTON])


@thing('bed_bloom', cell=.0125, seed=4, far='draw')
def bed_bloom(v):
    """red ginger and anthurium over dark leaves"""
    v.box(-.30, .30, 0, .025, -.16, .16, speck('soil #3c2c20', 'soil #4a382a', seed=2)); tuft(v, 0, 0, 14, .26, .27, .10, BROAD, 2)
    for i, (x, z, h, c) in enumerate(((-.20, .04, .40, 0), (-.05, -.05, .50, 1), (.11, .05, .43, 0), (.23, -.04, .36, 2), (.02, .09, .33, 2), (-.13, -.08, .35, 2))):
        v.line([(x * .6, .02, z * .6), (x * .9, h * .6, z), (x, h, z)], 'leaf #6f9c4c', 'under')
        if c < 2:      # ginger: a cone of bracts
            t = ('petal #d8283c', 'petal #f05a4a', 'petal #ff8a5a') if c == 0 else ('petal #e86a8a', 'petal #f6a0ac', 'petal #ffd0c8')
            for j in range(7): r = .045 * math.sin(pi * (j + 1.2) / 8.4) + .008; v.cyl(x, z, h - .02 + j * .02, h + j * .02, r, c=t[j % 3])
        else: leaf(v, [(x, h - .03, z - .03), (x, h + .02, z + .03), (x, h, z + .10)], .13, 'petal #e23a34', 'petal #ff7a5a', .1, 'add'); v.line([(x, h + .02, z + .02), (x, h + .08, z + .05)], 'petal #ffe08a')


RED = 'soft #e02a1c'; HOT = 'soft #ff6a2a'; YEL = 'soft #ffc04a'


@thing('dragon_link', cell=.025, seed=5, far='half', hang=True)
def dragon_link(v):
    """a lantern of the dragon's body, its wire goes up through the ceiling; middle at 0, it flies to +z"""
    v.lathe([(.10, -.25), (.17, -.20), (.215, -.10), (.225, 0), (.215, .10), (.17, .20), (.10, .25)], ax='z', c=bands(lambda x, y, z: np.where(np.mod(np.arctan2(y, x) / tau * 8, 1) < .5, 0, 1) + (y < -.12) * 2, RED, HOT, YEL, YEL)); 
    for z in (-.25, -.0125, .225): v.cyl(0, 0, z, z + .025, .12 if abs(z) > .1 else .24, ax='z', c=GOLD)
    for k in range(3): z = -.16 + k * .15; v.poly([(-.0125, .20), (.0125, .20), (.0125, .36 - .03 * abs(k - 1)), (-.0125, .36 - .03 * abs(k - 1))], z - .05, z + .025, GOLD)
    for s in (-1, 1): v.box(s * .20 - .0125, s * .20 + .0125, -.34, -.18, -.0125, .0125, 'petal #f0b04a'); v.box(s * .20 - .025, s * .20 + .025, -.36, -.32, -.025, .025, 'petal #c4202c')
    v.box(-.0125, .0125, .22, 2.6, -.0125, .0125, 'gold #8a6a3a')


@thing('dragon_head', cell=.025, seed=6, far='half', hang=True)
def dragon_head(v):
    """the head: gilt jaws, glowing cheeks, horns, a beard and whiskers"""
    v.ball(0, 0, 0, .27, .25, .30, c=RED); v.box(-.17, .17, -.02, .13, .15, .62, RED, r=.03); v.box(-.19, .19, .10, .15, .16, .64, GOLD, r=.02); v.box(-.15, .15, -.20, -.12, .12, .52, GOLD, r=.02); v.box(-.125, .125, -.12, -.10, .15, .50, 'petal #c4202c')      # upper jaw, lower jaw, tongue
    for s in (-1, 1):
        for k in range(4): v.box(s * .14 - .0125, s * .14 + .0125, -.07, -.02, .26 + k * .09, .29 + k * .09, 'porcelain #fff6e0'); v.box(s * .115 - .0125, s * .115 + .0125, -.12, -.08, .24 + k * .08, .27 + k * .08, 'porcelain #fff6e0')
        v.ball(s * .16, .19, .17, .085, .085, .085, c='glow #fff2c4'); v.box(s * .16 - .025, s * .16 + .025, .16, .235, .235, .275, 'lacquer #14100c'); v.box(s * .06 - .03, s * .06 + .03, .14, .19, .56, .62, GOLD)
        v.tube([(s * .10, .24, 0), (s * .16, .42, -.12), (s * .26, .52, -.26), (s * .28, .66, -.34)], [.035, .032, .025, .015], GOLD, 24); v.tube([(s * .16, .06, .60), (s * .30, .12, .74), (s * .42, .02, .70), (s * .50, .10, .60)], .016, GOLD, 24)
        for k in range(5): a = k * .55 - .9; v.tube([(s * .22, .06 + .05 * k, -.08), (s * (.34 + .05 * math.cos(a)), .10 + .14 * math.sin(a), -.22), (s * (.44 + .04 * k % .08), .10 + .30 * math.sin(a), -.34)], [.045, .04, .015], (HOT, YEL)[k % 2], 14)
    for k in range(5): v.poly([(-.0125, .20), (.0125, .20), (.0125, .40 - .03 * k), (-.0125, .40 - .03 * k)], -.25 + k * .10, -.18 + k * .10, GOLD)
    for x in (-.075, 0, .075): v.tube([(x, -.19, .46), (x * 1.3, -.30, .42), (x * 1.4, -.44 + abs(x), .30)], [.03, .025, .012], YEL, 14)
    v.box(-.0125, .0125, .22, 2.6, -.0125, .0125, 'gold #8a6a3a')


@thing('dragon_tail', cell=.025, seed=7, far='half', hang=True)
def dragon_tail(v):
    v.lathe([(.16, .25), (.14, .05), (.09, -.15), (.04, -.32)], ax='z', c=RED); v.cyl(0, 0, .225, .25, .17, ax='z', c=GOLD); v.cyl(0, 0, 0, .025, .14, ax='z', c=GOLD)
    for i, (y, z, x) in enumerate(((.26, -.62, 0), (.10, -.74, .10), (.10, -.74, -.10), (-.08, -.66, 0), (.02, -.56, .20), (.02, -.56, -.20))): v.tube([(0, 0, -.26), (x * .6, y * .4, -.42), (x, y, z)], [.03, .06, .012], (HOT, YEL, YEL)[i % 3], 16)
    v.box(-.0125, .0125, .10, 2.6, -.0125, .0125, 'gold #8a6a3a')


def wheel(v, R, n, tones, hub, pegs, rim=GOLD, back='lacquer #1a1014', prize=None):
    """a wheel of fortune facing +z, its middle at 0; it turns about z (`roll` in things.js)"""
    ang = lambda x, y: np.mod(np.arctan2(x, y) / tau + 1, 1); v.cyl(0, 0, -.075, -.025, R, ax='z', c=back); v.cyl(0, 0, -.025, .025, R - .05, ax='z', c=bands(lambda x, y, z: np.where(prize is not None and True, np.where(np.floor(ang(x, y) * n + .5) % n == 0, len(tones), np.floor(ang(x, y) * n + .5) % len(tones)), 0), *tones, prize))
    v.ring(R - .025, .035, c=rim, ax='z', n=96); v.ring(R * .62, .02, z=.03, c=rim, ax='z', n=72); v.cyl(0, 0, .025, .05, R * .30, ax='z', c=hub); v.ring(R * .30, .03, z=.05, c=rim, ax='z', n=48); v.ball(0, 0, .06, R * .10, R * .10, .06, c=rim)
    for i in range(n):
        a = (i + .5) / n * tau; s, c = math.sin(a), math.cos(a); v.line([(s * R * .32, c * R * .32, .03), (s * (R - .05), c * (R - .05), .03)], rim); v.box(s * (R - .05) - .0125, s * (R - .05) + .0125, c * (R - .05) - .0125, c * (R - .05) + .0125, .025, .10, pegs)
        b = i / n * tau; s, c = math.sin(b), math.cos(b); v.ball(s * R * .82, c * R * .82, .03, .045, .045, .02, c='soft #fff0c8' if i else 'glow #fff2c4')
    for i in range(8): a = i / 8 * tau; s, c = math.sin(a), math.cos(a); v.tube([(0, 0, .05), (s * R * .24, c * R * .24, .05)], .018, rim)


@thing('mega_wheel', cell=.025, seed=8, far='half', hang=True)
def mega_wheel(v): wheel(v, 1.25, 24, ['lacquer #e0503a', 'lacquer #12707a', 'lacquer #f0a03a', 'lacquer #2a3f8a', 'lacquer #c43a6a', 'lacquer #2a9a7a'], 'lacquer #7a1430', 'gold #f0c468', prize='glow #ffd060')


@thing('big_six', cell=.0125, seed=9, far='half', hang=True)
def big_six(v): wheel(v, .75, 18, ['lacquer #8c1424', 'lacquer #14100f', 'lacquer #e8dcc0', 'lacquer #14100f', 'lacquer #1c6a4c', 'lacquer #14100f'], 'wood #5a2c18', 'gold #f0c468', back='wood #4a2414', prize='gold #ffd060')


@thing('jelly_lamp', cell=.025, seed=10, far='half', hang=True, tidy=None)
def jelly_lamp(v):
    """a lamp like a jellyfish: a bell of shell over strings of glass beads; its top at 0, over it the rod it hangs from, which ends in the ceiling"""
    v.box(-.0125, .0125, 0, 1.40, -.0125, .0125, GOLD)
    e = lambda x, y, z, a, b: (np.hypot(x, z) / a) ** 2 + ((y + .40) / b) ** 2; v.sdf(lambda x, y, z: (e(x, y, z, .35 + .02 * np.cos(np.arctan2(x, z) * 12), .36) < 1) & (e(x, y, z, .30, .31) > 1) & (y > -.40), (-.4, -.40, -.4), (.4, 0, .4), bands(lambda x, y, z: np.where(np.mod(np.arctan2(x, z) / tau * 12, 1) < .5, 0, 1) + 2 * (y < -.35), 'soft #7fe6dc', 'soft #bff6ea', 'soft #ff9a8a', 'soft #ffc0ac')); v.cyl(0, 0, -.06, 0, .06, c=GOLD); v.ball(0, -.24, 0, .12, .10, .12, c='glow #fff0d0')
    for i in range(12):
        a = i * tau / 12; L = .55 + .22 * ((i * 5) % 4) / 3; c, s = math.cos(a), math.sin(a)
        for k in range(int(L / .05)): y = -.40 - k * .05; w = .02 * math.sin(k * .8 + i); r = .30 - .10 * k * .05 / L; X, Z = c * r + w, s * r + w; X, Z = round(X / .025) * .025, round(Z / .025) * .025; v.box(X, X + .025, y - .05, y, Z, Z + .025, ('soft #9af0e4', 'soft #ff9a8a', 'soft #fff2d8')[k % 3 if k % 4 else 2]); k % 2 and v.box(X, X + .025, y - .025, y, Z, Z + .025, GOLD)


@thing('derby_horse', cell=.0125, seed=11, far='half', dye=1)
def derby_horse(v):
    """a horse of a mechanical derby with its jockey, .3 m long, running to +x; the silks take the dye"""
    B = 'lacquer #5a3420'; v.ball(0, .155, 0, .10, .05, .035, c=B); v.tube([(.07, .17, 0), (.12, .225, 0), (.135, .245, 0)], [.032, .024, .02], B, 12); v.tube([(.13, .245, 0), (.18, .225, 0)], .017, B, 8); v.tube([(-.09, .17, 0), (-.15, .16, 0), (-.18, .13, 0)], .012, 'lacquer #20140e', 8); v.line([(.06, .215, 0), (.11, .265, 0)], 'lacquer #20140e')
    for x, dx, z in ((.07, .08, .02), (.06, .05, -.02), (-.07, -.08, .02), (-.06, -.04, -.02)): v.line([(x, .13, z), (x + dx * .6, .08, z), (x + dx, .03, z)], B, w=1)
    v.box(-.03, .02, .19, .20, -.03, .03, 'cloth #f2ead8'); v.ball(.0, .235, 0, .035, .04, .028, c='cloth #f2f2f2 dye'); v.ball(.045, .285, 0, .024, .026, .022, c='lacquer #f2f2f2 dye'); v.box(-.02, .01, .16, .20, .028, .042, 'cloth #f2ead8'); v.box(-.02, .01, .16, .20, -.042, -.028, 'cloth #f2ead8'); v.cyl(0, 0, 0, .13, .008, c=GOLD)


@thing('prize_car', far='half')
def prize_car(v):
    """the car one can win: the sports car of vehicles.py in deep red without a coat of clear lacquer, or its bonnet and roof turn white under a hall full of lamps"""
    R = 'paint #a81420'; M = 'plastic #17181b'; sys.modules['vox_vehicles'].car(v, R, 'paint #560a10', belt=.85, nose=.65, hood=.80, deck=.90, roof=1.30, sill=.175, A=(.90, .05), C=(-1.70, -.80), posts=(), doors=(.80, -.60), rim='steel #a9adb2', n=5, roof_in=.17, top=R, trim=M)
    v.box(-.80, .80, 1.05, 1.075, -2.475, -2.225, R); [v.box(s * .55, s * .60, .90, 1.05, -2.40, -2.30, M) for s in (-1, 1)]; [v.box(s * .92, s * 1.0, .45, .60, -.95, -.72, M, mode='paint') for s in (-1, 1)]


@thing('ginger_pot', cell=.0125, seed=12, far='draw')
def ginger_pot(v):
    """a glazed pot with a brass rim: broad leaves of the tropics, over them red ginger and anthurium"""
    gl = speck('porcelain #155e5c', 'porcelain #1a6b68', 'porcelain #12514f', seed=3); v.lathe([(.14, 0), (.20, .025), (.25, .10), (.27, .19), (.26, .26), (.245, .29)], c=gl); v.lathe([(.245, .265), (.265, .28), (.265, .3125)], c='gold #d9a848', hole=.23); v.cyl(0, 0, .27, .2875, .235, c=speck('soil #3c2c20', 'soil #4a382a', seed=2)); v.cyl(0, 0, 0, .025, .15, c='gold #d9a848')
    for i in range(26):
        k = (i + .5) / 26; a = i * 2.39996; c, s = math.cos(a), math.sin(a); out = .12 + .30 * k ** .8; top = .30 + (.42 - .24 * k); b = .04 + .10 * k; hot = i % 7 == 5; t = CROTON[i % 3] if hot else (BROAD[i % 4], 'leaf #7db35c')
        leaf(v, [(c * b, .28, s * b), (c * (b + out) / 2, top, s * (b + out) / 2), (c * out, top - .02 - .05 * k, s * out), (c * (out + .09), top - .10 - .12 * k, s * (out + .09))], .10 if hot else .125, t[0], t[1], .2)
    for i in range(8):
        a = i * 2.39996 + .8; r = .05 + .028 * i; c, s = math.cos(a), math.sin(a); x, z = c * r, s * r; h = .82 - .032 * i; v.line([(x * .3, .28, z * .3), (x * .8, (h + .28) / 2, z * .8), (x, h, z)], 'leaf #6f9c4c', 'under')
        if i % 3 < 2:
            t = ('petal #d8283c', 'petal #f05a4a', 'petal #ff8a5a') if i % 3 == 0 else ('petal #e0557a', 'petal #ee7f92', 'petal #f7a6a6')
            for j in range(8): q = .046 * math.sin(pi * (j + 1.2) / 9.4) + .008; v.cyl(x, z, h - .02 + j * .02, h + j * .02, q, c=t[j % 3])
        else: leaf(v, [(x - c * .03, h - .03, z - s * .03), (x + c * .03, h + .02, z + s * .03), (x + c * .10, h, z + s * .10)], .13, 'petal #e23a34', 'petal #ff7a5a', .1, 'add'); v.line([(x, h + .02, z), (x + c * .03, h + .08, z + s * .03)], 'petal #ffd070')
