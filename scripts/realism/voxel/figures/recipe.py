"""A person is a recipe of a few lines: who(id, form, tall, build, skin, hair, face, top, bottom, shoes, hat, extras). See README.md."""
import sys
import numpy as np
import body, clothes, extras as ex, faces, hair as hr, hats
from base import Figure, mix, put
from body import cloth
SKIN = dict(porcelain=0xf5d3ba, fair=0xf0c8a4, rose=0xf3c7a6, light=0xe6ba9a, beige=0xe0b08a, warm=0xd8a884, olive=0xc99c72, tan=0xbd8a62, bronze=0xa8744e, brown=0x916044, umber=0x86604a, deep=0x74492f, dark=0x623c28, ebony=0x553425)
LOCKS = dict(black=0x17131a, soft=0x231512, espresso=0x2e1d16, brown=0x3a2417, chestnut=0x5a3520, auburn=0x7a3a22, red=0x98532f, copper=0xb5622c, caramel=0x8a5a30, honey=0xb98238, blond=0xd8a24c, sand=0xcfb07a, platinum=0xe6d6b0, grey=0x8a888e, silver=0xb9b8ba, white=0xdedbd6)
FACE = dict(eyes='tall', brows='arch', lash=None, set=8, wide=0, smile=None, freckles=False, mole=None, lip=None, eye=(28, 18, 17))
SHAPE = dict(plain=dict(), broad=dict(wide=1.05, chin=.052, jaw=.084), slim=dict(wide=.93, chin=.038, jaw=.072, deep=.95), soft=dict(wide=.98, chin=.050, jaw=.082, deep=.97), long=dict(wide=.95, chin=.042, jaw=.076, long=.010), heart=dict(wide=.96, chin=.034, jaw=.070, deep=.95), square=dict(wide=1.0, chin=.056, jaw=.084))
BOOK = {}; ORDER = []; HOME = {}   # recipes, their order, the table each comes from
def who(id, **k):
    """keep a recipe under its id; sheet.py and build.py make the figure"""
    assert id not in BOOK, f'{id} is there twice'; BOOK[id] = k; ORDER.append(id); fr = sys._getframe(1)
    while fr.f_globals['__name__'] == __name__ or fr.f_code.co_name != '<module>': fr = fr.f_back
    HOME[id] = fr.f_globals['__name__']
def part(p): """'name' or ('name', colour, ..., {more}) -> name, colours, more""" ; p = (p,) if isinstance(p, str) else p; more = p[-1] if isinstance(p[-1], dict) else {}; rest = p[1:-1] if isinstance(p[-1], dict) else p[1:]; return p[0], list(rest), dict(more)
def tint(c, book): return book[c] if isinstance(c, str) else c
def draw(id, spare=0): Figure.spare = spare; return person(id, **BOOK[id])
def person(id, form='man', tall=None, build=1.0, skin='light', hair=('crop', 'brown'), beard=None, tache=None, face=None, shape=None, blush=None, top=('suit', 0x2a3450), bottom=('trousers', 0x1d1d24), shoes=('oxford', 0x121216), socks=None, hat=None, extras=(), gloves=None, belly=0, bracelet=None, tags='', old=False, role=None, **about):
    """form: man, woman, child; tall: metres to the top of the head, without hair; build .85 to 1.3; belly: metres. Colours are 0xrrggbb, skins and hair also by name."""
    f = Figure(id, form, tall, build); S = tint(skin, SKIN); f.skin = f.paint(S, 'skin', dye=3); her = form == 'woman'; f.about_ = dict(tags=tags.split(), old=old, role=role, **about)
    name, cols, more = part(top); g = clothes.TOPS[name].about; body.neck(f); sk = more.pop('skirt', g['skirt']); long = more.pop('long', None); paint, m = clothes.TOPS[name](f, *cols, **more); c = m['c']; own = m.get('sleeve') or g['sleeve']
    legs_, lc, lm = part(bottom) if bottom else (None, [], {}); B_ = clothes.BOTTOMS[legs_] if legs_ else {}; main = m.get('flap') and c or c
    lower = m.get('seat') or (cloth(f, lc[0], dye=1) if lc else None); sk = sk if sk else B_.get('skirt'); dress = clothes.TOPS[name].kind == 'dress'; hem = g['hem']; tuck = g['tuck'] or dress is False and hem > .92 and not sk
    # ── trunk, with what lies on it
    lay = [ex.EXTRAS[n](f, *cs, **mm) for n, cs, mm in map(part, extras) if ex.EXTRAS[n].when == 'trunk']; seat = (c if dress or g['skirt'] else lower or c); belt = lm.pop('belt', 0x2a1c14 if g['tuck'] and not sk and name != 'apron' else None); bi = f.paint(belt, 'leather') if belt is not None else None; buckle = f.paint(lm.pop('buckle', 0xe0ac4a), 'metal') if bi else None
    under = lower or seat; waist = g['waist']; top_ = {'f': 1.4625, 'm': 1.4625, 'c': 1.4625}[f.d['sex']]
    def dress_(t):
        paint(t)
        if (g['tuck'] or high and not dress and not g['skirt']) and (lower or sk): t.paint(t.Y < 1.042, under.ink)
        if g['tuck'] and bi: clothes.belt(t, bi, buckle)
        for p in lay: p(t)
    skirted = bool(sk); high = skirted and sk not in ('pencil',); hem_ = 1.02 if high else min(hem, .93) if skirted else hem; f.reach = f.more.pop('room', 0)
    body.trunk(f, dress_, under.ink if not dress and (g['tuck'] or tuck or skirted) else c.ink, waist, hem_, top_, 0 if skirted else g['cutaway'], tuck=tuck, belly=belly * f.k, loose=.004 if name in ('hoodie', 'robe') else 0)
    # ── below
    skin_ = f.skin; sh, sc, sm = part(shoes); t0 = None
    if skirted: cl = c if dress or g['skirt'] else lower; t0 = body.skirt(f, sk, cl, hem=long, trim=(f.paint(lm.pop('trim'), 'satin'), .03) if 'trim' in lm else None, opening=m.get('opening'), pattern=m.get('pattern') if dress else None)
    if not skirted or t0 > .15 * f.k or name in ('robe', 'overcoat'):
        trous = None if skirted and name not in ('robe', 'overcoat') else lower; cut = B_.get('cut', 'straight'); long_ = lm.get('hem', B_.get('hem', .05)); hide = (cl.ink, t0 + .02) if skirted and trous is None else None
        body.legs(f, trous, cut, long_ * (f.k if f.form != 'child' else .72) if long_ > .12 else long_, under=hide, sock=(f.paint(socks), .20 * f.k) if socks is not None and (trous is None or long_ > .12) else None, turnup=trous.deep(.14) if trous and (B_.get('cuffed') or lm.get('turnup')) else None, side=f.paint(lm['side'], 'satin') if 'side' in lm else None)
        body.shoes(f, sh, *sc, socks=socks, **{'inside': bool(trous) and long_ <= .12, **sm})
    else: body.shoes(f, sh, *sc, hidden=True, **sm)   # a long skirt hides the legs, they need not be there
    # ── arms
    short = m['short'] if 'short' in m else g['short']; band = f.paint(*(bracelet if isinstance(bracelet, tuple) else (bracelet, 'metal'))) if bracelet is not None else None; body.arms(f, c, own, short, cuff=m.get('cuff'), band=band, trim=m.get('trim'), shoulder=m.get('shoulder'), stripes=about.get('stripes', 0), gold=f.paint(0xe0ac4a, 'satin'), pattern=m.get('pattern')); body.hands(f, f.paint(gloves) if gloves is not None else None)
    # ── head
    hn, hc, hm = part(hair) if hair else (None, [], {}); colour = tint(hc[0], LOCKS) if hc else LOCKS['brown']; second = hc[1] if len(hc) > 1 else 0xe0ac4a; hf = hr.HAIR.get(hn); q = {**FACE, **(face or {})}; q['lash'] = her if q['lash'] is None else q['lash']; q['smile'] = q['smile'] or ('full' if her else 'line'); deep = sum(mix(S, 0, 0)) < 380; q['lip'] = q['lip'] or tuple(mix(S, (206, 84, 78), .62 if her else .5) if deep else mix(mix(S, (168, 60, 56), .62 if her else .48), 0, .04 if her else .10)); brow = tuple(mix(mix(colour, 0, .12), S, .06)) if hf is None or hf.brow else None
    a = faces.art(mix(S, 0, 0), brow=brow, **{k: v for k, v in q.items()}); add = [ex.EXTRAS[n](f, a, *cs, **{'set': q['set'], **mm}) for n, cs, mm in map(part, extras) if ex.EXTRAS[n].when in ('face', 'head')]
    lid = None
    if hat: kn, kc, km = part(hat); L = hats.HATS[kn].lid; lid = (lambda q: (q[..., 1] > L) | (hats.HATS[kn] is hats.HATS['headscarf'])) if L < .29 else None
    if tache: hr.tache(f, a, tache if isinstance(tache, str) else tache[0], tint(tache[1], LOCKS) if not isinstance(tache, str) else colour)
    bd = None
    if beard:
        bn, bc, _ = part(beard); bcol = tint(bc[0], LOCKS) if bc else colour; P = hr.paints(f, bcol); fn = hr.BEARDS[bn]
        def bd(q, s): h = hr.Head(q, s); fn(h); return np.append(P, 0)[h.out]
        if bn in ('full', 'long', 'circle') and not tache: hr.tache(f, a, 'tache', bcol)
    def more_(q, s): o = np.zeros(s.shape, int); [put(o, r > 0, r[r > 0]) for r in (p(q, s) for p in add if p)]; return o
    shape = shape or ('slim' if her else 'soft' if form == 'child' else 'plain'); bl = blush or ((0xb0503c, .22) if deep else (0xe8806c, .36) if her or form == 'child' else (0xe0705a, .28))
    faces.head(f, a, hr.grow(f, hn, colour, second, lid), bd, bl, faces.skull(f, **SHAPE[shape]), ears=(hf is None or hf.ears) and not (hat and kn == 'headscarf'), extra=more_ if add else None)
    if hat: hats.put_on(f, kn, *kc, **km)
    f.about_.update(style=hn, beard=bool(beard or tache), hair=colour, skin=S, hat=hat and part(hat)[0], top=name, dress=skirted, glasses=any(part(e)[0] in ('glasses', 'shades') for e in extras)); return f
