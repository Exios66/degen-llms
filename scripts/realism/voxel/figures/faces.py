"""Heads and faces. A face is a small drawing on the flat front of the head: one letter for HALF a cube, from the viewer's left to right, top to bottom; '.' leaves what is below.
face = dict(colours={'d': [r,g,b], 'l': [r,g,b,share], ...}, brow=[column, row of the first letter from between the eyes and the eye line, up; rows...], nose=[...], over=[...], eyes={open, half, shut}, mouth={rest, smile, wide, talk1, talk2, talk3, round}, blush=[x, y, size, r, g, b, share])
docs/js/gfx/figure-face.js draws the same."""
import math
import numpy as np
from base import H, mix, put
from shapes import Tube, egg
PLATE = .105   # how far in front of the neck the face is

def pick(face, state):
    eyes = face['eyes']; mouth = face['mouth']; lids = state.get('lids', 0); o = state.get('open', 0); smile = state.get('smile', 1)
    e = eyes['shut'] if lids == 2 else eyes.get('half', eyes['open']) if lids == 1 else eyes['open']
    m = mouth['round'] if state.get('round') and o else mouth['talk' + str(o)] if o else mouth['wide'] if smile > 1 else mouth['smile'] if smile > 0 else mouth['rest']
    return [(face.get('nose'), 0), (m, 0), (face.get('over'), 0), (e, 0), (face['brow'], 1 if state.get('brow', 0) > 0 else 0)]
def tone(face, p, state, sub=(0, 0)):
    side = sub is None; sub = sub or (0, 0); x, y = p['cell'][0] * 2 + sub[0], p['cell'][1] * 2 + sub[1]; c = p['rgb']
    if not face: return c
    if p.get('bare') and face.get('blush'): bx, by, size, r, g, b, k = face['blush']; k *= math.exp(-((abs(x + .5) - bx) ** 2 * .8 + (y + .5 - by) ** 2 * 1.3) / size ** 2); c = [a + (q - a) * k for a, q in zip(c, (r, g, b))]
    if side: return c
    for layer, up in pick(face, state):
        if not layer: continue
        r = layer[1] + up - y; k = x - layer[0]; rows = layer[2:]
        if 0 <= r < len(rows) and 0 <= k < len(rows[r]) and rows[r][k] in face['colours']: q = face['colours'][rows[r][k]]; c = [a + (b - a) * q[3] for a, b in zip(c, q)] if len(q) > 3 else q[:3]
    return c

EYES = dict(tall=(['.dddd.', 'dhhddd', 'dhhddd', 'dddddd', 'dddddd', 'dddddd', 'dddddd', '.dddd.'], ['dd..dd', '.dddd.'], 3), small=(['.ddd.', 'dhddd', 'ddddd', 'ddddd', 'ddddd', '.ddd.'], ['d...d', 'ddddd', '.ddd.'], 2),
    round=(['.dddd.', 'dhhddd', 'dhhddd', 'dddddd', 'dddddd', 'dddddd', '.dddd.'], ['dd..dd', '.dddd.'], 3), big=(['..ddd..', '.ddddd.', 'dhhdddd', 'dhhdddd', 'ddddddd', 'ddddddd', 'ddddddd', '.ddddd.', '..ddd..'], ['dd...dd', '.ddddd.'], 4), soft=(['.dddd.', 'dhhddd', 'dhhddd', 'dddddd', 'dddddd', '.dddd.'], ['dd..dd', '.dddd.'], 2))
BROWS = dict(level=['.cbbbbc.', 'bbbbbbbb'], arch=['..bbbbc.', '.bbbbbbb', 'bb....cc'], soft=['.cbbbbc.', 'cb....bc'], fine=['.cbbbbb.', 'cc....cb'], strong=['.bbbbbbc', 'bbbbbbbb', 'bbb..ccc'], round=['..bbbb..', '.bb..bb.'], short=['.bbbb.', 'cbbbbc'], flat=['bbbbbbbb'])
def art(skin, eyes='tall', brow=None, brows='arch', eye=(28, 18, 17), lip=(172, 84, 72), lash=False, set=8, wide=0, smile='line', glint=(236, 226, 214), freckles=False, mole=None):
    """the same few strokes for everybody, a little different in each. eyes `set` half cubes from the middle; smile: line, full (lips) or small; brow: a colour or None (under a fringe)"""
    skin = list(skin); deep = sum(skin) < 330; dark, tongue = ((92, 28, 28), (176, 78, 72)) if deep else ((120, 44, 38), (204, 112, 96)); o, shut, top = EYES[eyes]; n = len(o[0]); far = 2 * set - n
    c = dict(d=list(eye), h=list(glint), b=[*(brow or (0, 0, 0)), .92 if brow else 0], c=[*(brow or (0, 0, 0)), .45 if brow else 0], m=list(dark), l=[*lip, .92], k=[*lip, .5], r=list(tongue), f=[*mix(skin, (150, 74, 40), .5), .55], o=[*mix(skin, (40, 20, 16), .75), .9])
    pair = lambda rows: [r + '.' * far + r for r in rows]; x = -set - (n + 1) // 2; E = dict(open=[x, top, *pair(o)], half=[x, top - 3, *pair(['d' * n] * 2 + o[-3:])], shut=[x, 0 if n == 5 else -1, *pair(shut)])
    if lash:
        for name, at_ in (('open', 1), ('half', 0)):
            q = E[name]; rows = ['..' + r + '..' for r in q[2:]]; rows[at_] = 'dd' + rows[at_][2:-2] + 'dd'; rows[at_ + 1] = '.d' + rows[at_ + 1][2:-2] + 'd.'; E[name] = [q[0] - 2, q[1], *rows]
    w = wide; Y = -13; d = lambda a: '.' * a; full = ['l' + d(8 + w) + 'l', 'll' + 'l' * (6 + w) + 'll', '.l' + 'l' * (6 + w) + 'l.', '..k' + 'l' * (4 + w) + 'k..']
    happy = dict(line=['kl' + d(6 + w) + 'lk', '.ll' + 'l' * (4 + w) + 'll.', '..kl' + 'l' * (2 + w) + 'lk..'], full=full, small=['.l' + d(6 + w) + 'l.', '.kl' + 'l' * (4 + w) + 'lk.'])[smile]
    mouth = dict(rest=[-4 - w // 2, Y - 1, 'k' + 'l' * (6 + w) + 'k', '.k' + 'l' * (4 + w) + 'k.'], smile=[-5 - w // 2, Y, *happy], wide=[-5 - w // 2, Y, 'l' + d(8 + w) + 'l', 'lm' + 'm' * (6 + w) + 'ml', '.m' + 'r' * (6 + w) + 'm.', '..l' + 'l' * (4 + w) + 'l..'],
        talk1=[-3, Y, '.llll.', 'lmmmml', '.llll.'], talk2=[-3, Y, '.llll.', 'lmmmml', 'lmrrml', '.llll.'], talk3=[-4, Y, '.llllll.', 'lmmmmmml', 'lmrrrrml', 'lmrrrrml', '.llllll.'], round=[-2, Y, '.ll.', 'lmml', 'lmml', '.ll.'])
    B_ = BROWS[brows]; m = len(B_[0]); rows = [r + '.' * (2 * set - m) + r[::-1] for r in B_]; a = dict(cell=.005, colours=c, brow=[-set - m // 2, top + 5, *rows], nose=[-2, -6, 'nnnn', '.nn.'], eyes=E, mouth=mouth)
    if freckles: over(a, -14, -5, ['..f...f..............f...f..', 'f...f...f..........f...f...f', '..f...f..............f...f..'])
    if mole: over(a, mole[0], mole[1], ['oo', 'oo'])
    return a
def over(a, x, y, rows, first=False):
    """lay a drawing over the face, under the eyes, together with what is there already"""
    old = a.get('over')
    if not old: a['over'] = [x, y, *rows]; return
    X, Y, R = old[0], old[1], old[2:]; x0 = min(x, X); y1 = max(y, Y); x1 = max(x + max(map(len, rows)), X + max(map(len, R))); y0 = min(y - len(rows), Y - len(R)); g = [['.'] * (x1 - x0) for _ in range(y1 - y0)]
    for (px, py, rr) in ((x, y, rows), (X, Y, R)) if first else ((X, Y, R), (x, y, rows)):
        for i, r in enumerate(rr):
            for j, c in enumerate(r):
                if c != '.': g[y1 - py + i][px - x0 + j] = c
    a['over'] = [x0, y1, *[''.join(r) for r in g]]

def skull(f, wide=1.0, chin=.046, jaw=.078, long=0.0, deep=1.0):
    """the head: y from the eye line. Its front is one flat plate with round edges: the face is drawn on it"""
    e = f.d['eye']; w = wide; q = deep; t = Tube([[e - .124 - long, chin * .7 * w, .084, .03, 2.3], [e - .114 - long, chin * w, .100, .035, 2.5], [e - .092, jaw * .90 * w, .110, .066, 2.7], [e - .062, .088 * w, .114, .086, 2.8], [e - .045, .096 * w, .115, .096 * q, 2.9], [e + .06, .097 * w, .114, .108 * q, 2.8], [e + .09, .090 * w, .100, .104 * q, 2.4], [e + .122, .070 * w, .070, .080 * q, 2.1], [e + .139, .036 * w, .034, .040 * q, 2]], slab=.03, even=(e - .08, e + .09))
    return lambda P: np.maximum(t(P), P[..., 2] - np.where((P[..., 1] < e - .0999) | (P[..., 1] > e + .0701), PLATE - .01, PLATE))
def head(f, art, hair, beard=None, blush=(0xe0705a, .30), shape=None, ears=True, extra=None, zone=(-8, 8, -11, 7), nose=.10, lo=(-.17, -.24, -.20), hi=(.17, .28, .17)):
    """hair, beard, extra (q, s) -> paints over all, 0 where none; q from between the eyes, s metres from the skull. What lies on the plate, in the zone of the face, can be drawn on. All is drawn at the size of the skeleton and comes out `big` times as large"""
    e = f.d['eye']; k = f.d['big']; sk = shape or skull(f); f.face = art; ink = f.skin; skin = f.paint.list[ink - 1]['rgb']; x0, x1, y0, y1 = zone; art['blush'] = [11, -9.5, 3.6, *mix(blush[0], blush[0], 0), blush[1]]
    if nose: art['colours']['n'] = [*mix(skin, blush[0], .35), nose * 4]
    o = np.array([0, e, 0]); cheek = f.paint(mix(skin, blush[0], .10), 'skin', dye=f.paint.list[ink - 1].get('dye')); empty = lambda q, s: np.zeros(s.shape, int); hair = hair or empty
    def solid(q, c):
        P = o + q; x, y, z = q[..., 0], q[..., 1], q[..., 2]; s = sk(P); out = np.where(s <= 0, ink, 0); put(out, (np.abs(x) < .0101) & (y > -.0401) & (y < -.0199) & (z > .09) & (z < .1051), ink); i = np.floor(x / H + 1e-6).astype(int); j = np.floor(y / H + 1e-6).astype(int)
        if beard: h = beard(q, s); out = np.where(h > 0, h, out)
        front = (z > .055) & (out > 0) & (i >= x0) & (i < x1) & (j >= y0) & (j < y1)
        for t in np.unique(out[front]):
            old = f.paint.list[t - 1]
            for a, b in np.unique(np.stack([i[front & (out == t)], j[front & (out == t)]], -1), axis=0): put(out, front & (out == t) & (i == a) & (j == b), f.paint(old['rgb'], old['stuff'], zone='face', bare=int(t == ink), cell=[int(a), int(b)], dye=old.get('dye')))
        h = hair(q, s); out = np.where(h > 0, h, out)
        # an ear is one small rounded block on the side of the head, over the hair
        if ears: put(out, (np.abs(x) > .085) & (egg(P, (0, e - .015, -.020), (.1215, .0295, .0150), 3.0) <= 0), cheek)
        if extra: h = extra(q, s); out = np.where(h > 0, h, out)
        return out
    f.skull_ = lambda q: sk(o + q); f.at = (0, f.up(e) + f.d['drop'], 0)
    # no larger than what there is: the box is searched once in coarse cubes
    g = np.stack(np.meshgrid(*[np.arange(a, b, .01) + .005 for a, b in zip(lo, hi)], indexing='ij'), -1); s = sk(o + g); full = (s <= 0) | (hair(g, s) > 0)
    if beard: full |= beard(g, s) > 0
    if extra: full |= extra(g, s) > 0
    n = np.argwhere(full); a, b = n.min(0) * .01 + lo - .011, (n.max(0) + 1) * .01 + lo + .011; a[0], b[0] = min(a[0], -.13), max(b[0], .13)
    f.add('head', 'head', H * k, a * k, b * k, lambda P, q, c: solid(q / k, c / k), f.at, face=1)
def on_head(f, name, cell, lo, hi, fn):
    """something larger on the head, in its own cubes: fn(q) in the measures of the head as it is drawn""" ; k = f.d['big']; f.add(name, 'head', cell * k, np.array(lo) * k, np.array(hi) * k, lambda P, q, c: fn(q / k), f.at, share=.25)
