"""Amusements and armchairs with colours of their own: three pinball tables (a neon city, a reef, a ranch) with a picture, bumpers, lanes and flippers under glass; leather in cognac for the sports book.
Own drawings, painted straight into the cubes; the names are the ones the walk's old tables bore."""
from vkit import *
CH = 'chrome #aeb5be'; CD = 'chrome #6f767f'; BK = 'lacquer #131417'; RUB = 'rubber #1b1c1f'
seats = lambda: sys.modules['vox_seats']; lobby = lambda: sys.modules['vox_lobby']


@thing('recliner_cognac', cell=.0125, far='half')
def recliner_cognac(v): seats().recliner(v, 'leather #a25a28 dye', 'leather #5c2f16 dye')


@thing('sofa_cognac')
def sofa_cognac(v): lobby().seating(v, 1.9, 2, 'leather', '#a25a28', tuft=True)


@thing('sofa_navy')
def sofa_navy(v): lobby().seating(v, 2.7, 3, 'velvet', '#2c4a86', cush='#35579a', pillows=((-.92, lobby().CREAM, 'cloth', 12), (.92, '#d08a34', 'velvet', -14)))


# ── pinball: pictures as numbers of tones over u, w in 0..1, w upwards ──
def city(u, w):
    n = np.where(w < .36, 0, np.where(w < .55, 1, np.where(w < .8, 2, 3))); r = np.hypot((u - .5) * 1.25, w - .42); n[(r < .30) & (w > .36)] = 4; n[(r < .30) & (w > .52)] = 5; n[(r < .30) & (w > .36) & (np.abs(np.mod(w * 11, 1) - .5) < .16) & (w < .56)] = 1
    k = np.floor(u * 11).astype(int); top = .36 + np.array([.20, .12, .27, .08, .05, .03, .04, .10, .24, .14, .22])[k.clip(0, 10)]; n[(w > .36) & (w < top)] = 6; n[(w > .39) & (w < top - .03) & (hash3(np.floor(u * 33).astype(int), np.floor(w * 22).astype(int), 0) > .62) & (np.abs(u - .5) > .2)] = 5
    line = (np.abs(np.mod((u - .5) / (.40 - w).clip(.03) * .5, 1) - .5) > .44) | (np.abs(w - np.array([.30, .20, .07])[:, None]) < .012).any(0); n[(w < .36) & line] = 7; q = np.hypot((u - .5) * 1.25, w - .17); n[q < .13] = 8; n[np.hypot((u - .455) * 1.25, w - .215) < .035] = 9; return n


def reef(u, w):
    n = (w * 4).astype(int).clip(0, 3); bow = .47 + .10 * np.sin((u - .1) * 3.4); fat = .125 * np.sqrt((1 - ((u - .47) / .40) ** 2).clip(0)); n[np.abs(w - bow) < fat] = 4; n[(np.abs(w - bow) < fat) & (w < bow - fat * .35)] = 5
    n[(np.abs(u - .50 + (w - .6) * .5) < (.76 - w) * .32) & (w > .58) & (w < .76)] = 4; n[(u > .83) & (np.abs(w - bow + .02) < (u - .82) * 1.35) & (np.abs(w - bow + .02) > (u - .885) * 2.2)] = 4; n[(np.abs(u - .46 - (.42 - w) * .6) < (w - .20) * .22) & (w > .22) & (w < .42)] = 4
    n[np.hypot((u - .20) * 1.25, w - .60) < .028] = 9; n[(u > .09) & (u < .28) & (np.abs(w - .485 - (u - .1) * .1) < .016)] = 9
    for c, h, t in ((.08, .30, 6), (.22, .17, 7), (.36, .12, 6), (.66, .15, 7), (.80, .26, 6), (.94, .34, 7)): n[(w < h) & (np.abs(u - c - .03 * np.sin(w * 30)) < .022 + .03 * (h - w) / h) | (np.hypot((u - c) * 1.25, w - h) < .04)] = t
    n[w < .05] = 8
    for x, y in ((.13, .74), (.17, .82), (.10, .86), (.88, .62), (.91, .72), (.86, .80)): n[np.hypot((u - x) * 1.25, w - y) < .02] = 9
    return n


def ranch(u, w):
    n = np.where(w < .22, 0, np.where(w < .42, 1, np.where(w < .62, 2, 3))); n[np.hypot((u - .5) * 1.25, w - .46) < .19] = 5
    for a, b, h in ((.02, .24, .50), (.70, .97, .56), (.56, .72, .38)): n[(w > .20) & (w < h) & (np.abs(u - (a + b) / 2) < (b - a) / 2 - (w - .2) * .10)] = 6; n[(w > .20) & (w < h) & (np.abs(u - (a + b) / 2) < (b - a) / 2 - (w - .2) * .10) & (np.mod(np.floor(w * 40), 4) == 0)] = 4
    c = .36; n[(np.abs(u - c) < .035) & (w < .58) & (w > .08)] = 7; n[(np.abs(u - c + .10) < .025) & (w > .30) & (w < .46)] = 7; n[(np.abs(w - .31) < .022) & (u > c - .12) & (u < c)] = 7; n[(np.abs(u - c - .10) < .025) & (w > .24) & (w < .52)] = 7; n[(np.abs(w - .25) < .022) & (u > c) & (u < c + .12)] = 7; n[(np.abs(u - c) < .008) & (w < .56) & (w > .10)] = 8
    n[(w < .20) & (np.abs(np.mod(w * 16 + np.sin(u * 9) * .4, 1) - .5) < .12)] = 1; return n


TABLES = dict(
    neon=dict(name='Degen Ball', art=city, body='lacquer #6a2aa8', side=('lacquer #ff4fb0', 'lacquer #38d8e8'), tones=['soft #2a0f4c', 'soft #7a1f8a', 'soft #45167a', 'soft #220a4a', 'soft #ff8a3c', 'soft #ffd04a', 'soft #160830', 'soft #28c8e0', 'soft #c8d0e0', 'soft #ffffff'], field=('paper #3a1470', 'paper #55208f', 'paper #ff4fb0', 'paper #38d8e8', 'paper #ffd04a'), caps=('soft #ff4f9a', 'soft #38d8e8', 'soft #ffc840')),
    reef=dict(name='Shark Tilt', art=reef, body='lacquer #12788e', side=('lacquer #ff8a4a', 'lacquer #a8f0e0'), tones=['soft #053a5c', 'soft #0a5f84', 'soft #1688a4', 'soft #35b4bc', 'soft #7d93a8', 'soft #e8eef0', 'soft #ff6a4a', 'soft #ffb040', 'soft #e8c888', 'soft #f4ffff'], field=('paper #0a4a68', 'paper #10688a', 'paper #ff7a4a', 'paper #8af0e0', 'paper #ffd060'), caps=('soft #ff6a4a', 'soft #ffc040', 'soft #40e0d0')),
    ranch=dict(name='High Noon', art=ranch, body='lacquer #b04a1a', side=('lacquer #ffd060', 'lacquer #5a1c10'), tones=['soft #a8542a', 'soft #e87a2c', 'soft #ffa844', 'soft #58b8d0', 'soft #c85a30', 'soft #fff0a8', 'soft #8a3420', 'soft #2c7a44', 'soft #8fd070', 'soft #ffffff'], field=('paper #7a2c14', 'paper #96401c', 'paper #ffb040', 'paper #ffe8b0', 'paper #58b8d0'), caps=('soft #ff5a3a', 'soft #ffd060', 'soft #58c8d8')))


def pinball(v, name, art, body, side, tones, field, caps):
    q = v.h; top = lambda z: .85 + .14 * (.65 - z); G = lambda z: top(z) - .0625; far = q > .02
    for s in (-1, 1):      # slim legs with a foot
        for z, h in ((.60, .62), (-.55, .64)): v.box(s * .3125, s * .3375, .025, h, z - .0125, z + .0125, CD); v.box(s * .30, s * .35, 0, .025, z - .025, z + .025, RUB)
    v.poly([(.65, .5875), (.65, top(.65)), (-.625, top(-.625)), (-.625, .6125)], -.35, .35, body, 'x')
    # the sides: two stripes that sweep up to the head, a star of the second colour
    for c, a in ((side[0], .0), (side[1], .085)): v.sdf(lambda X, Y, Z: (np.abs(X) > .35 - q * 1.01) & (np.abs(Y - (.655 + a + .15 * (((.65 - Z) / 1.27).clip(0, 1)) ** 2)) < .024), (-.35, .58, -.625), (.35, 1.05, .65), c, 'paint')
    v.box(-.35, .35, .5875, .6125, -.625, .65, BK, mode='paint'); v.box(-.35, .35, top(.65) - .025, top(.65) + .0125, .65, .675, CH); v.box(-.10, .10, .65, .775, .65, .6625, CD); [v.box(x - .0375, x + .0375, .675, .75, .6625, .675, 'matt #08080a') for x in (-.05, .05)]; v.box(-.24, -.2125, .73, .7575, .65, .6625, 'soft #ff5a3a')
    v.cyl(.2875, .775, .65, .70, .0125, c=CH, ax='z'); v.cyl(.2875, .775, .70, .725, .025, c=CH, ax='z')
    # playfield: a sunk picture, lanes, bumpers, flippers
    v.sdf(lambda X, Y, Z: (np.abs(X) < .30) & (Y > G(Z)), (-.30, .70, -.425), (.30, 1.1, .60), None, 'cut')
    def paint(X, Y, Z):
        u = (X + .30) / .60; w = (Z + .425) / 1.025; n = np.where(hash3(np.floor(u * 6).astype(int), np.floor(w * 11).astype(int), 0) > 2, 1, 0); r = np.hypot(X, Z + .10); n[np.abs(np.mod(r * 7, 1) - .5) < .16] = 1; n[(np.abs(np.hypot(X, Z + .10) - .255) < .012) & (Z < -.10)] = 2; n[(np.abs(np.abs(X) - .255) < .012) & (Z >= -.10) & (Z < .30)] = 2
        for x, z in ((-.15, .16), (0, .19), (.15, .16), (-.09, .27), (.09, .27)): n[(np.abs(X - x) * 1.6 + np.abs(Z - z)) < .040] = 4
        for x in (-.12, 0, .12): n[(np.abs(X - x) < .018) & (Z < -.29) & (Z > -.38)] = 3
        return n
    v.sdf(lambda X, Y, Z: (np.abs(X) < .30) & (Y > G(Z) - q * 1.6), (-.30, .70, -.425), (.30, 1.1, .60), bands(paint, *field), 'paint')
    for i, (x, z) in enumerate(((-.115, -.17), (.115, -.17), (0, .0))): g = G(z); v.cyl(x, z, g - q, g + .025, .05, c='plastic #f4ecd8'); v.cyl(x, z, g + .025, g + .05, .0626, c=caps[i]); v.cyl(x, z, g + .0375, g + .0625, .025, c='plastic #f4ecd8')
    for s in (-1, 1):
        g = G(.36); v.poly([(s * .235, .22), (s * .235, .36), (s * .155, .40)], g - q, g + .0375, field[2].replace('paper', 'plastic'), 'y'); v.line([(s * .2125, G(.50) + q * .6, .47), (s * .06, G(.55) + q * .6, .545)], 'plastic #fff2d8', w=1 if far else 2); v.line([(s * .27, g + q * .6, .24), (s * .27, G(.45) + q * .6, .45)], CH)
    v.line([(.2875, G(-.2) + q * .5, -.20), (.2875, G(.55) + q * .5, .55)], CH) if not far else None; v.ball(.05, G(.10) + .0125, .10, .019, c='chrome #e8eef4')
    pane(v, [(-.30, top(.60) - .004, .60), (.30, top(.60) - .004, .60), (.30, top(-.425) - .004, -.425), (-.30, top(-.425) - .004, -.425)], (.80, .90, .95, .05))
    for s in (-1, 1): v.poly([(.65, top(.65) - .0125), (.65, top(.65) + .0125), (-.425, top(-.425) + .0125), (-.425, top(-.425) - .0125)], *sorted((s * .3125, s * .35)), CH, 'x')
    # the head: a picture in light, the score under it, chrome round it
    v.box(-.25, .25, .95, 1.075, -.60, -.425, BK); v.box(-.3875, .3875, 1.05, 1.8125, -.625, -.3875, body); v.box(-.3875, .3875, 1.05, 1.8125, -.3875, -.375, CH); v.box(-.3625, .3625, 1.075, 1.7875, -.3875, -.375, BK)
    for s in (-1, 1): v.box(s * .375, s * .3875, 1.15, 1.70, -.575, -.4375, side[0], mode='paint'); v.box(s * .375, s * .3875, 1.25, 1.60, -.5375, -.475, side[1], mode='paint')
    v.box(-.3375, .3375, 1.1, 1.1875, -.3875, -.375, 'matt #08080a'); v.sdf(lambda X, Y, Z: (np.abs(X) < .3375) & (Y > 1.2125) & (Y < 1.7625), (-.3375, 1.2125, -.3875), (.3375, 1.7625, -.375), bands(lambda X, Y, Z: art((X + .3375) / .675, (Y - 1.2125) / .55), *tones), 'paint'); v.box(-.3125, .3125, 1.6125, 1.7375, -.3875, -.375, 'lacquer #0c0716', mode='paint')
    v.box(-.3875, .3875, 1.8125, 1.8375, -.60, -.40, CH); [v.box(x - .0125, x + .0125, 1.8375, 1.8625, -.5125, -.4875, 'soft #ffd890') for x in np.arange(-.3375, .34, .075)]
    v.g.text(name, .125, .006, 'marc', at=(0, .372, 1.672), r=(90, 0, 0), m='soft', c='#fff2c8'); v.g.text('1,337,420', .085, .004, 'figb', at=(0, .372, 1.142), r=(90, 0, 0), m='soft', c='#ff9a2c', track=1.1)


@thing('pinball_neon', cell=.0125, far='half')
def pinball_neon(v): pinball(v, **TABLES['neon'])


@thing('pinball_reef', cell=.0125, far='half')
def pinball_reef(v): pinball(v, **TABLES['reef'])


@thing('pinball_ranch', cell=.0125, far='half')
def pinball_ranch(v): pinball(v, **TABLES['ranch'])
