"""What somebody wears besides: glasses, jewellery, badges, bags. Each is one line in a recipe: ('name', {...})."""
import numpy as np
from base import B, H, mix, put
from faces import over, EYES
from shapes import capsule, egg, line, path
EXTRAS = {}
def extra(when='body'):
    """when: 'face' (a drawing, and temples on the head), 'head' (fn(f, art, **k) returns a painter (q, s)), 'trunk' (returns a painter of a Wear), 'body' (adds a piece)"""
    def keep(fn): EXTRAS[fn.__name__] = fn; fn.when = when; return fn
    return keep
# ─── glasses ───
RINGS = dict(round=['...wwwwwwww...', '..w........w..', '.w..........w.', *['w............w'] * 6, '.w..........w.', '..w........w..', '...wwwwwwww...'], square=['.wwwwwwwwwwww.', *['w............w'] * 9, '.wwwwwwwwwwww.'], oval=['...wwwwwwww...', '.ww........ww.', *['w............w'] * 5, '.ww........ww.', '...wwwwwwww...'], cat=['ww..........ww', 'wwwwwwwwwwwwww', *['w............w'] * 6, '.w..........w.', '..wwwwwwwwww..'], half=['w............w', 'w............w', '.w..........w.', '..wwwwwwwwww..'])
SHADES = ['.dddddddddddd.', 'dddddddddddddd', 'dhhddddddddddd', 'dhhddddddddddd', *['dddddddddddddd'] * 3, '.dddddddddddd.', '..dddddddddd..']
def frame(rows, set, bridge): w = len(rows[0]); gap = 2 * set - w + 0; rows = [r + ('w' if i in bridge else '.') * max(gap, 0) + r[::-1] for i, r in enumerate(rows)]; return rows
@extra('face')
def glasses(f, art, kind='round', colour=0x7a5428, set=8, **k):
    rows = RINGS[kind]; y = dict(round=5, square=5, oval=4, cat=6, half=-1)[kind]; m = 0 if kind == 'half' else len(rows) // 2 - 2 if kind != 'cat' else 2; rows = frame(rows, set, (m, m + 1) if kind != 'half' else (0,)); art['colours']['w'] = [int(v) for v in mix(colour, 0, 0)]; over(art, -len(rows[0]) // 2, y, rows); return temples(f, colour)
@extra('face')
def shades(f, art, colour=0x1c1c22, set=8, **k):
    """dark glasses: they are drawn in place of the eyes""" ; rows = frame(SHADES, set, (2, 3)); art['colours']['w'] = [int(v) for v in mix(colour, 0, 0)]; art['colours']['d'] = [int(v) for v in mix(colour, 0, 0)]; e = [-len(rows[0]) // 2, 4, *rows]; art['eyes'] = dict(open=e, half=e, shut=e); return temples(f, colour)
def temples(f, colour):
    ink = f.paint(colour, 'leather')
    def draw(q, s): x, y, z = q[..., 0], q[..., 1], q[..., 2]; return np.where((s > 0) & (s < .0101) & (np.abs(x) > .07) & (z < .0951) & (z > .012) & (y > 0) & (y < .0101), ink, 0)
    return draw
# ─── jewellery ───
@extra('head')
def earrings(f, art, kind='drop', colour=0xe0ac4a, **k):
    ink = f.paint(colour, 'metal')
    def draw(q, s):
        x, y, z = q[..., 0], q[..., 1], q[..., 2]; ax = np.abs(x); near = np.abs(z + .014) < .0101
        if kind == 'stud': on = (ax > .110) & (ax < .131) & (y < -.030) & (y > -.050) & near
        elif kind == 'hoop': r = np.hypot(y + .070, z + .014); on = (np.abs(r - .024) < .0062) & (ax > .098) & (ax < .110)
        else: on = (ax > .096) & (ax < .1165) & (y < -.042) & (y > -.092) & near & ((y < -.055) | (ax < .107))
        return np.where(on, ink, 0)
    return draw
@extra('trunk')
def necklace(f, colour=0xe0ac4a, low=1.345, pearls=False, drop=None, **k):
    ink = f.paint(colour, 'satin' if pearls else 'metal'); d = f.paint(drop, 'satin') if drop is not None else None
    def paint(t): r = np.hypot(t.X / .088, (t.Y - 1.46) / (1.46 - low)); t.lay((np.abs(r - 1) < (.10 if pearls else .07)) & (t.Y < 1.445) & t.front, ink, .9); d and t.lay(t.front & (np.hypot(t.X, t.Y - low + .006) < .014), d, 1.6)
    return paint
@extra('trunk')
def badge(f, colour=0xe0ac4a, kind='plate', side=1, **k):
    """plate: a name plate; star: an officer's; round"""
    ink = f.paint(colour, 'metal')
    def paint(t): x = t.sx - .088 * side; y = t.Y - 1.262; t.lay(t.front & ((np.abs(x) < .027) & (np.abs(y) < .009) if kind == 'plate' else np.hypot(x, y) < .020 + (.010 * np.cos(np.arctan2(x, y) * 5) if kind == 'star' else 0)), ink, .9)
    return paint
@extra('trunk')
def lanyard(f, colour=0x2f7d44, card=0xf4f0e6, **k):
    ink, c = f.paint(colour), f.paint(card); photo = f.paint(mix(colour, 0, .2))
    def paint(t): t.lay(t.front & (np.abs(t.X - line(t.Y, (1.17, .004), (1.42, .062))) < t.cx * .8) & (t.Y > 1.17), ink, .9); q = t.front & (t.X < .034) & (np.abs(t.Y - 1.135) < .042); t.lay(q, c, 1.6); t.lay(q & (t.Y > 1.150), photo, 1.6)
    return paint
@extra('trunk')
def sash(f, colour=0x9c1f3a, edge=None, **k):
    """a broad ribbon from one shoulder to the other hip""" ; ink = f.paint(colour, 'satin'); e = f.paint(edge, 'satin') if edge is not None else None
    def paint(t): v = t.sx - (t.Y - 1.21) * .62; t.lay(np.where(t.z > 0, np.abs(v), np.abs(t.sx - (t.Y - 1.21) * .62)) < .036, ink, .9); e and t.paint((np.abs(np.abs(v) - .032) < .0085) & (t.out == ink), e)
    return paint
@extra('trunk')
def flower(f, colour=0xb3263e, **k):
    a, b = f.paint(colour), f.paint(0x4c8a52)
    def paint(t): x, y = t.sx - .080, t.Y - 1.275; t.lay(t.front & (np.hypot(x, y) < .020), a, 1.8); t.lay(t.front & (np.abs(x) < .008) & (y < -.018) & (y > -.045), b, .9)
    return paint
@extra('trunk')
def lei(f, colour=0xf2c53c, second=0xe0567a, **k):
    """a garland""" ; a, b = f.paint(colour), f.paint(second)
    def paint(t): r = np.hypot(t.X / .108, (t.Y - 1.44) / .165); n = np.floor(np.arctan2(t.sx, t.Y - 1.44) * 5) % 2 == 0; on = (np.abs(r - 1) < .13) & (t.Y < 1.44); t.lay(on & (t.z > -.02), a, 2.0); t.lay(on & n & (t.z > -.02), b, 2.0)
    return paint
# ─── bags and what hangs on a strap ───
def box(t, x, y, z, a, b, c): return (np.abs(t.sx - x) < a) & (np.abs(t.Y - y) < b) & (np.abs(t.z - z * t.f.deep) < c)
@extra('trunk')
def camera(f, colour=0x23232a, strap=0x3a2418, **k):
    """on the breast; the strap ends at its corners"""
    st, cam, sil, lens = f.paint(strap), f.paint(colour, 'leather'), f.paint(0xb9bcc4, 'metal'), f.paint(0x1a2c50, 'lens'); f.more['room'] = .05
    def paint(t):
        c0 = 1.1175; z0 = float(f.trunk_[1](f.y(c0))); k_ = t.z - z0; x, y = t.x, t.y - f.y(c0); ax = np.abs(x); t.paint(t.front & (np.abs(t.X - line(t.Y, (1.14, .050), (1.42, .092))) < t.cx * .55) & (t.Y > 1.14), st); b = (k_ > -.02) & (k_ < .026) & (ax < .0526) & (np.abs(y) < .0376); o = t.out; put(o, b, cam); put(o, b & (y > .0225), sil); put(o, (k_ > -.02) & (k_ < .014) & (ax < .0226) & (y > .0325) & (y < .0525), cam); r = np.hypot(x, y + .0075); put(o, (r < .030) & (k_ > 0) & (k_ < .042), sil); put(o, (r < .020) & (k_ > 0) & (k_ < .042), lens)
    return paint
@extra('trunk')
def crossbag(f, colour=0x8a5a30, side=1, flap=None, size=1.0, **k):
    """a small bag on the hip, its strap across the breast"""
    ink, fl, st = f.paint(colour, 'leather'), f.paint(flap if flap is not None else mix(colour, 0, .22), 'leather'), f.paint(mix(colour, 0, .35), 'leather'); f.more['room'] = max(f.more.get('room', 0), .06)
    def paint(t): v = t.sx * side + (t.Y - 1.21) * .60; t.lay((np.abs(v) < .012) & (t.Y > 1.0), st, .9); a = float(f.trunk_[0](f.y(.98))) / f.wide; q = (np.abs(t.sx * side - a - .012) < .032) & (np.abs(t.Y - .965) < .055 * size) & (np.abs(t.z) < .070 * size); put(t.out, q, ink); put(t.out, q & (t.Y > .975), fl)
    return paint
@extra('trunk')
def backpack(f, colour=0x3a5a8a, second=None, **k):
    ink, d = f.paint(colour), f.paint(second if second is not None else mix(colour, 0, .25)); f.more['room'] = max(f.more.get('room', 0), .13)
    def paint(t): z0 = -float(f.trunk_[2](f.y(1.2))); t.lay((np.abs(t.X - .088) < .014) & (t.Y > 1.10) & (t.z > -.03), d, .9); r = ((np.abs(t.X) / .115) ** 4 + (np.abs(t.Y - 1.225) / .165) ** 4 + (np.abs(t.z - z0 + .035 * f.deep) / (.075 * f.deep)) ** 4) < 1; q = r & (t.z < z0 + .02); put(t.out, q, ink); put(t.out, q & (t.Y < 1.18) & (t.z < z0 - .070 * f.deep) & (t.X < .080), d); put(t.out, q & (np.abs(t.Y - 1.32) < t.cy * .6), d)
    return paint
@extra('trunk')
def shoulderbag(f, colour=0xb5404e, side=1, **k):
    """a bag under the arm"""
    ink, d = f.paint(colour, 'leather'), f.paint(mix(colour, 0, .3), 'leather'); g = f.paint(0xe0ac4a, 'metal'); f.more['room'] = max(f.more.get('room', 0), .06)
    def paint(t): a = float(f.trunk_[0](f.y(1.12))) / f.wide; t.lay((np.abs(t.sx * side - .118) < .010) & (t.Y > 1.12), d, .9); q = (np.abs(t.sx * side - a - .006) < .030) & (np.abs(t.Y - 1.075) < .058) & (np.abs(t.z + .012) < .088); put(t.out, q, ink); put(t.out, q & (np.abs(t.Y - 1.10) < .009), d); put(t.out, q & (np.abs(t.Y - 1.10) < .009) & (np.abs(t.z + .012) < .012), g)
    return paint
@extra('trunk')
def beltbag(f, colour=0x2f8a7a, **k):
    ink, d = f.paint(colour), f.paint(mix(colour, 0, .3)); f.more['room'] = max(f.more.get('room', 0), .05)
    def paint(t): z0 = float(f.trunk_[1](f.y(1.0))); t.lay(np.abs(t.Y - 1.02) < .012, d, .9); q = (((t.X) / .075) ** 4 + ((t.Y - 1.0) / .038) ** 4 < 1) & (t.z > z0 - .02) & (t.z < z0 + .042); put(t.out, q, ink); put(t.out, q & (np.abs(t.Y - 1.012) < t.cy * .6), d)
    return paint
@extra('trunk')
def radio(f, colour=0x1a1a1e, **k):
    """a guard's: at the shoulder and on the belt""" ; ink = f.paint(colour, 'leather')
    def paint(t): t.lay((np.abs(t.sx + .095) < .016) & (np.abs(t.Y - 1.345) < .024) & t.front, ink, 1.6); t.lay((np.abs(np.abs(t.sx) - .128) < .022) & (np.abs(t.Y - 1.02) < .036), ink, 1.6)
    return paint
@extra('trunk')
def whistle(f, colour=0xd23a32, **k):
    st, w = f.paint(colour), f.paint(0xf2f0ea, 'satin')
    def paint(t): t.lay(t.front & (np.abs(t.X - line(t.Y, (1.24, .004), (1.42, .060))) < t.cx * .7) & (t.Y > 1.235), st, .9); t.lay(t.front & (t.X < .018) & (np.abs(t.Y - 1.222) < .013), w, 1.6)
    return paint
@extra('trunk')
def braces(f, colour=0x7a2433, **k):
    ink = f.paint(colour)
    def paint(t): t.paint((np.abs(t.X - .078) < t.cx * .95) & (t.Y > 1.05), ink)
    return paint
@extra('trunk')
def towel(f, colour=0xf0ece2, stripe=0x3aa0c0, **k):
    """round the neck""" ; a, b = f.paint(colour), f.paint(stripe)
    def paint(t): x = line(t.Y, (1.15, .092), (1.42, .078)); on = (np.abs(t.X - x) < .030) & (t.Y > 1.14) & (t.z > -.02); back = (t.z < .0) & (t.Y > 1.36) & (t.X < .115); t.lay(on | back, a, 1.8); t.lay(on & (np.abs(t.Y - 1.185) < .012), b, 1.8)
    return paint
