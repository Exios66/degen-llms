"""The wardrobe itself, piece by piece. What is worn with what is decided in docs/js/gfx/wardrobe.js."""
import numpy as np

from cut import *
from wardrobe import ARMS, SHOULDERS, piece

CLOTH_0 = lambda name="cloth", kind=0, paint="color", rough=0.8, **o: {"name": name, "kind": kind, "paint": paint, "rough": rough, **o}
BUTTON = {"name": "button", "kind": 13, "paint": "button", "rough": 0.35}
FORE = ["foreL", "foreTwistL", "foreR", "foreTwistR"]


def rng_noise(P, size, seed=1):
    """Soft blotches of about `size` metres."""
    z = gaussian_filter(np.random.default_rng(seed).standard_normal((P.S, P.S)), size / P.dot / 2.2, mode="wrap")
    return z / z.std()


def pocket(P, x0, x1, y0, y1, flap=0.0, side=0, corner=0.0):
    """Relief of a patch pocket on the front (or back); its opening is at y1."""
    X, Y_ = P.x, P.y
    on = (P.label % 10 % 4 == side) & (P.label < 20)
    d = np.minimum.reduce([X - x0, x1 - X, Y_ - y0 - np.maximum(0, np.abs(X - (x0 + x1) / 2) - (x1 - x0) / 2 + corner) * (corner > 0), y1 - Y_])
    h = 0.0010 * np.clip(d / 0.0015, 0, 1) - 0.0006 * line(d - 0.004, 0.0012)
    if flap:
        f = np.minimum.reduce([X - x0 + 0.003, x1 + 0.003 - X, Y_ - (y1 - flap), y1 + 0.006 - Y_])
        h = h + 0.0011 * np.clip(f / 0.0015, 0, 1)
    return np.where(on, h, 0)


# ---- T-shirts and what is like them ------------------------------------------------------------------------------------

LOOSE = [(0.83, 0.020), (1.0, 0.022), (1.12, 0.032), (1.25, 0.022), (1.40, 0.010), (1.5, 0.006)]


def tee_like(st, name, out, tmp, sleeve=0.80, hem=None, air=LOOSE, arm=((0.0, 0.016), (0.30, 0.020)), stuff="jersey", kind=11, neck=None, finish=None, draw=None, loose=1.03, band=0.018, levels=(2000, 580, 170), bones=ARMS, sex="m", **o):
    g = Garment(st, sex)
    m = g.measure
    s = top(g, air, hem or 0.885, neck or round_neck(m), m.upper * sleeve if sleeve < 1.5 else sleeve, arm)
    g.drape(s, stuff, loose=loose, log=name)
    rib_ = rib(g, s, band) if band else None
    g.add(s, 0)
    if rib_ is not None:
        g.add(rib_, 1, rim=False)
    if finish:
        finish(g, s)
    regions = [CLOTH_0("cloth", kind, "color", 0.85, paint2="accent", share=1), CLOTH_0("band", kind, "color", 0.85)] + o.pop("more", [])
    g.finish(name, out, tmp, regions, levels, bones, (330, 130, 50), draw=draw, **o)


@piece("m_tee")
def tee(st, name, out, tmp):
    tee_like(st, name, out, tmp)


@piece("m_tee_print")
def tee_print(st, name, out, tmp):
    """A souvenir: a badge with a sun over hills on the chest."""
    def draw(P):
        x, y = P.x, P.y - 1.325
        on = (P.label == 0)
        r = np.hypot(x, y)
        disc_ = (r < 0.088) & (r > 0.082)
        sun = (np.hypot(x, y - 0.012) < 0.036) & (y > -0.012)
        rays = (np.abs(((np.arctan2(y - 0.012, x) / np.pi * 12) % 1) - 0.5) < 0.18) & (np.hypot(x, y - 0.012) > 0.044) & (np.hypot(x, y - 0.012) < 0.070) & (y > -0.004)
        hills = (r < 0.076) & (y < -0.018 + 0.012 * np.sin(x * 60) + 0.006 * np.sin(x * 131 + 1)) & ~(np.abs(y + 0.040 - 0.006 * np.sin(x * 70)) < 0.0035)
        word = (np.abs(y + 0.104) < 0.008) & (np.abs(x) < 0.070) & ((np.floor(x / 0.014) % 5) != 3) & (np.abs((x / 0.014) % 1 - 0.5) < 0.40)
        return {"pat": gaussian_filter((on & (disc_ | sun | rays | hills | word)).astype(float), 1.0) * 0.92}
    tee_like(st, name, out, tmp, draw=draw)


DIGITS = {"7": ["11111", "00001", "00010", "00100", "00100", "01000", "01000"], "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"]}


def number(x, y, text, high):
    """Block figures; 1 where they are."""
    w = high * 5 / 7
    out = np.zeros(x.shape, bool)
    n = len(text)
    for i, c in enumerate(text):
        x0 = (i - n / 2) * w * 1.18 + w * 0.09
        u, v = (x - x0) / w, (high / 2 - y) / high
        k = (u > 0) & (u < 1) & (v > 0) & (v < 1)
        g_ = np.array([[int(q) for q in r] for r in DIGITS[c]])
        out |= k & (g_[np.clip((v * 7).astype(int), 0, 6), np.clip((u * 5).astype(int), 0, 4)] > 0)
    return out


@piece("m_jersey")
def jersey(st, name, out, tmp):
    def draw(P):
        n = (P.label == 0) & number(P.x, P.y - 1.22, "27", 0.17) | (P.label == 1) & number(-P.x, P.y - 1.24, "27", 0.23)
        side = (P.label < 20) & (P.seam < 0.030) & (P.y < 1.28)
        cuff = (P.label >= 20) & ((np.abs(P.rim - 0.030) < 0.008) | (np.abs(P.rim - 0.052) < 0.005))
        mesh = 0.00025 * np.sin(P.x / 0.0035 * np.pi) * np.sin(P.y / 0.0035 * np.pi)
        return {"pat": gaussian_filter((n | side | cuff).astype(float), 0.8), "h": 0.0004 * gaussian_filter(n.astype(float), 0.8) + mesh * 0}
    tee_like(st, name, out, tmp, 0.95, 0.86, [(a, b + 0.006) for a, b in LOOSE], ((0, 0.018), (0.3, 0.030)), neck=lambda v: v_neck(Garment(st, "m").measure, 1.41, 0.074)(v), draw=draw, band=0.012, loose=1.04)


@piece("m_tank")
def tank(st, name, out, tmp):
    """Sleeveless: rash vest, gym."""
    g = Garment(st, "m")
    m = g.measure
    s = top(g, [(0.83, 0.014), (1.0, 0.014), (1.12, 0.020), (1.25, 0.014), (1.45, 0.007)], 0.90, round_neck(m, 0.03, 0.02, 0.012), keep=[lambda s: armhole(s.v, m, -0.012)], sleeves=False)
    g.drape(s, "jersey", loose=1.02, log=name)
    g.add(s, 0)
    g.finish(name, out, tmp, [CLOTH_0("cloth", 11, "color", 0.85, paint2="accent", share=1)], (1500, 430, 130), SHOULDERS, (700, 230, 80), draw=lambda P: {"pat": ((P.rim < 0.008) & (P.y > 1.1)).astype(float)})


def flat_collar(g, s, region):
    c = shirt_collar(g, s, open_=True)
    g.add(c, region, rim=False)
    return c


def placket(P, y0, y1, w=0.016):
    on = (P.label % 20 % 5 != 1) & (P.label < 20)
    e = np.minimum(np.minimum(w - np.abs(P.x), P.y - y0), y1 - P.y)
    return np.where(on, 0.0011 * np.clip(e / 0.0015, 0, 1) - 0.0005 * line(e - 0.004, 0.0012), 0)


@piece("m_polo")
def polo(st, name, out, tmp):
    def more(g, s):
        flat_collar(g, s, 1)
        buttons(g, s, 2, 0.0, [1.425, 1.385], 0.005)

    def draw(P):
        cuff = (P.label >= 20) & (P.rim < 0.016)
        crest = (P.label == 0) & (np.hypot((P.x - 0.085) / 0.9, P.y - 1.36) < 0.012)
        return {"h": placket(P, 1.35, 1.46), "pat": (cuff | crest).astype(float)}
    tee_like(st, name, out, tmp, 0.80, 0.90, neck=round_neck(Garment(st, "m").measure, 0.006, 0, 0.002), finish=more, draw=draw, band=0, more=[BUTTON])


def flowers(P, seed=4, n=34, size=0.052):
    """Hibiscus and leaves strewn over all panels, in the plane of the pattern."""
    rng = np.random.default_rng(seed)
    S = P.S
    yy, xx = np.mgrid[0:S, 0:S].astype(float)
    pat = np.zeros((S, S))
    r = size / P.dot
    pts = []
    while len(pts) < n:
        p = rng.uniform(0, S, 2)
        if all(np.hypot(*(p - q)) > r * 1.55 for q in pts) or rng.random() < 0.002:
            pts.append(p)
    for px, py in pts:
        a = rng.uniform(0, 6.28)
        q = r * rng.uniform(0.75, 1.1)
        w = slice(max(0, int(py - 1.7 * q)), int(py + 1.7 * q) + 1), slice(max(0, int(px - 1.7 * q)), int(px + 1.7 * q) + 1)
        dx, dy = xx[w] - px, yy[w] - py
        th, d = np.arctan2(dy, dx) + a, np.hypot(dx, dy) / q
        for k in range(3):      # leaves
            b = a + 2.1 * k + 0.5
            u, v = dx * np.cos(b) + dy * np.sin(b), -dx * np.sin(b) + dy * np.cos(b)
            leaf = (np.abs(v) / q < 0.22 * np.sin(np.pi * np.clip(u / q / 1.55, 0, 1)) ** 0.8) & (np.abs(v) / q > 0.02)
            pat[w] = np.maximum(pat[w], leaf * 0.45)
        petal = d < 0.62 + 0.34 * np.abs(np.cos(th * 2.5))
        vein = np.abs(np.sin(th * 2.5)) < 0.10
        pat[w] = np.where(petal, np.where(vein & (d > 0.2), 0.62, 0.95), pat[w])
        pat[w] = np.where(d < 0.16, 0.3, pat[w])
    return gaussian_filter(pat, 0.8)


@piece("m_aloha")
def aloha(st, name, out, tmp):
    def more(g, s):
        flat_collar(g, s, 1)
        buttons(g, s, 2, 0.0, [1.36, 1.28, 1.20, 1.12, 1.04, 0.96], 0.0055)
    tee_like(st, name, out, tmp, 0.86, 0.875, [(a, b + 0.006) for a, b in LOOSE], ((0, 0.018), (0.3, 0.032)), "shirting", 0, v_neck(Garment(st, "m").measure, 1.39, 0.070), more, lambda P: {"h": placket(P, 0.8, 1.42, 0.018) + pocket(P, 0.05, 0.135, 1.24, 1.35), "pat": flowers(P)}, 1.02, 0, more=[BUTTON])


# ---- shirts --------------------------------------------------------------------------------------------------------------

SHIRT_AIR = [(1.02, 0.008), (1.08, 0.016), (1.16, 0.022), (1.28, 0.018), (1.40, 0.010), (1.5, 0.005)]


def make_shirt(g, sleeve=None, open_=False, air=SHIRT_AIR, hem=1.022, stuff="shirting", log="", neck=None, loose=1.03, rolled=False):
    """A shirt that is tucked in: its lower edge is held by the belt."""
    m = g.measure
    s = top(g, air, hem, neck or (round_neck(m, -0.030, 0.006, -0.012) if not open_ else v_neck(m, 1.415, 0.058)), sleeve or m.upper + m.lower - 0.012, ((0.0, 0.012), (0.20, 0.016), (0.42, 0.017), (0.49, 0.010), (0.53, 0.007)))
    pin = 1 - step(s.v[:, 1], hem + 0.004, hem + 0.016)
    if not sleeve:
        pin = np.maximum(pin, step(s.f["arm"], m.upper + m.lower - 0.055, m.upper + m.lower - 0.03))
    g.drape(s, stuff, pin=pin, loose=loose, log=log or "shirt")
    return s


def cuffs(P, m, long=0.055):
    c = m.upper + m.lower - 0.012 - long
    return -0.0011 * line(P.arm - c, 0.0018) * (P.label >= 20) + 0.0008 * (P.arm > c) * (P.label >= 20)


def shirt_piece(st, name, out, tmp, open_=False, sleeve=None, tie=False, draw=None, levels=(2000, 580, 170), pockets=False, straps=False):
    g = Garment(st, "m")
    m = g.measure
    s = make_shirt(g, sleeve and sleeve * m.upper, open_, log=name)
    g.add(s, 0, rim=s.v[:, 1] > 1.05)
    fr = Front(s)
    c = shirt_collar(g, s, open_=open_)
    g.add(c, 1, rim=False)
    if tie:
        necktie(g, s, fr, 3, 1.462, 1.035)
    buttons(g, s, 2, 0.0, [1.40, 1.32, 1.24, 1.16, 1.08] if not tie else [], 0.0048, fr)
    if straps:
        shoulder_straps(g, s, 1)

    def paint(P):
        got = {"h": placket(P, 0.9, 1.48) + (0 if sleeve else cuffs(P, m))}
        if pockets:
            got["h"] = got["h"] + pocket(P, 0.045, 0.135, 1.235, 1.345, 0.032) + pocket(P, -0.135, -0.045, 1.235, 1.345, 0.032)
        if draw:
            got.update(draw(P))
        return got
    regions = [CLOTH_0("cloth", 0, "color", 0.75, paint2="accent", share=0), CLOTH_0("collar", 0, "color", 0.75), BUTTON] + ([CLOTH_0("tie", 6, "accent", 0.42, paint2="white", share=0.0)] if tie else [])
    g.finish(name, out, tmp, regions, levels, ARMS if sleeve else FORE, (330, 130, 50), draw=paint)


def shoulder_straps(g, s, region, wide=0.042, x0=0.085, x1=0.165):
    """Epaulettes."""
    m = g.measure
    fr = Front(s)
    for d in (1, -1):
        rows = []
        for x in np.linspace(x0, x1, 5):
            row = []
            for z in (-1, 0, 1):
                w = wide * (1 if x < x1 - 0.001 else 0.8)
                q, n = fr.at(0, 0) if False else _down(fr, d * x, m.J["armL"][2] - 0.004 + z * w / 2)
                row.append(q + n * (0.0035 + 0.0012 * (z == 0)))
            rows.append(row)
        e = grid_sheet(m, np.array(rows), label=70)
        n = np.cross(e.v[e.t[0, 1]] - e.v[e.t[0, 0]], e.v[e.t[0, 2]] - e.v[e.t[0, 0]])
        if n[1] < 0:
            e.t = e.t[:, ::-1]
        g.add(e, region, rim=None, hem_deep=0.004, thick=0.0035)
        q, n = _down(fr, d * (x0 + 0.012), m.J["armL"][2] - 0.004)
        v, f = disc(q + n * 0.006, n, 0.006, 0.003)
        g.bit(v, f, q, 2, s)


def _down(fr, x, z):
    q, n, _, _ = fr.tree.ray_cast(Vector((x, 2.0, z)), Vector((0, -1, 0)))
    if q is None:
        q, n, _, _ = fr.tree.find_nearest(Vector((x, 1.5, z)))
    n = np.array(n)
    return np.array(q), n * (1 if n[1] > 0 else -1)


@piece("m_shirt")
def shirt(st, name, out, tmp):
    shirt_piece(st, name, out, tmp)


@piece("m_shirt_tie")
def shirt_tie(st, name, out, tmp):
    shirt_piece(st, name, out, tmp, tie=True)


@piece("m_shirt_uniform")
def shirt_uniform(st, name, out, tmp):
    """Security: short sleeves, two pockets with flaps, shoulder straps, tie."""
    shirt_piece(st, name, out, tmp, sleeve=0.86, tie=True, pockets=True, straps=True)


@piece("m_shirt_western")
def shirt_western(st, name, out, tmp):
    def draw(P):
        y = 1.36 - 0.045 * np.cos(np.abs(np.abs(P.x) - 0.09) / 0.055 * 1.2) * (P.label % 20 == 0) - 0.03 * (P.label == 1) * np.cos(P.x * 14)
        yoke = (P.y > y) & (P.label < 20)
        h = -0.0011 * line(P.y - y, 0.0016) * (P.label < 20)
        a, b = np.abs(P.x) + 0 * P.y, P.y
        check = (np.abs((P.x / 0.030) % 1 - 0.5) < 0.12) * 0.5 + (np.abs((P.y / 0.030) % 1 - 0.5) < 0.12) * 0.5
        return {"pat": np.clip(yoke * 0.9 + (~yoke) * check * (P.label < 20) + (P.label >= 20) * check, 0, 1), "h": h + placket(P, 0.9, 1.48) + cuffs(P, Garment(st, "m").measure)}
    shirt_piece(st, name, out, tmp, open_=True, draw=draw)


# ---- waistcoat ------------------------------------------------------------------------------------------------------------

def waistcoat(g, under, deep=1.235, air=((0.95, 0.012), (1.05, 0.014), (1.15, 0.022), (1.28, 0.021), (1.42, 0.013), (1.5, 0.009)), points=0.055, hem=0.995):
    """Lies on a shirt that has hung already; two points in front."""
    m = g.measure
    low = lambda v: v[:, 1] - (hem - points * np.where(v[:, 2] > 0.02, np.exp(-((np.abs(v[:, 0]) - 0.055) / 0.040) ** 2), 0) - 0.0 * v[:, 0])
    s = top(g, list(air), 0.93, v_neck(m, deep, 0.066, 0.004, 0.9), None, keep=[lambda s: armhole(s.v, m, -0.014), lambda s: low(s.v)], sleeves=False, floor=0.010)
    s.f["arm"][:] = -1
    pin = None
    g.drape(s, "suit", pin=pin, more=[under], loose=1.01, frames=30, log="waistcoat")
    return s


def dealer(st, name, out, tmp, apron=False, bow=True, levels=(2500, 700, 200)):
    g = Garment(st, "m")
    m = g.measure
    s = make_shirt(g, log=name)
    w = waistcoat(g, s)
    s2 = buried(g, s, w)
    g.add(s2, 1, rim=False)
    fr = Front(s2, w)
    c = shirt_collar(g, s, open_=False)
    g.add(c, 1, rim=False)
    g.add(w, 0, thick=0.004)
    buttons(g, w, 3, 0.0, np.linspace(1.215, 1.03, 5), 0.0058, fr)
    regions = [CLOTH_0("waistcoat", 9, "color", 0.8, paint2="accent", share=1), CLOTH_0("shirt", 0, "white", 0.72), CLOTH_0("bow", 6, "black", 0.42), {**BUTTON, "paint": "accent"}]
    if bow:
        q, n = fr.at(0, 1.462)
        bow_tie(g, s2, q + n * 0.006, n, 2)
    else:
        necktie(g, s2, Front(s2), 2, 1.462, 1.17)

    def draw(P):
        on = P.sheet == 2
        edge = on * (P.rim < 0.0055)
        welt = on * (P.label == 0) * box(np.abs(P.x), 0.055, 0.125) * box(P.y - 0.10 * (np.abs(P.x) - 0.09), 1.085, 1.099)
        front = on * (P.label == 0) * line(P.x + 0.012, 0.0016)
        dart = on * line(np.abs(P.x) - 0.085, 0.0016) * (P.y < 1.2) * 0.6
        return {"pat": np.clip(edge, 0, 1).astype(float), "h": 0.0011 * welt - 0.0012 * front - 0.0008 * dart + np.where(P.sheet == 0, placket(P, 0.9, 1.48) + cuffs(P, m), 0)}
    g.finish(name, out, tmp, regions, levels, [], draw=draw)


@piece("m_dealer")
def m_dealer(st, name, out, tmp):
    dealer(st, name, out, tmp)


# ---- trousers -------------------------------------------------------------------------------------------------------------

def tuck(g, s, top_=1.09, low=0.86):
    """An axis that pulls the seat and waist in to the body, for tops that hang over the trousers."""
    m = g.measure
    tree = BVHTree.FromPolygons(m.skin.v.tolist(), m.tri.tolist())
    d = np.zeros_like(s.v)
    for i, p in enumerate(s.v):
        if p[1] > low - 0.02:
            q, n, _, _ = tree.find_nearest(Vector(p))
            d[i] = (np.array(q) - np.array(n) * 0.004 - p) * step(p[1], low - 0.02, low + 0.03)
    s.f["tuck"] = d
    return s


def fly(P, w):
    """Waistband, fly, slanted pockets, back pockets."""
    front, back = P.label % 20 == 0, P.label % 20 == 1
    band = -0.0012 * line(P.y - (w - 0.038), 0.0016) + 0.0006 * (P.y > w - 0.038)
    j = np.where(front, -0.0009 * line(np.hypot(np.maximum(0, w - 0.17 - P.y) * 1.5, P.x - 0.0) - 0.030, 0.0014) * (P.x > 0) * (P.y > w - 0.20) * (P.y < w - 0.04), 0)
    pk = np.where(front, -0.0012 * line(np.abs(P.x) - (0.150 - 0.35 * (w - 0.04 - P.y)) - 0.0, 0.0018) * box(P.y, w - 0.17, w - 0.04, 0.004), 0)
    return band + j + pk


def trousers(st, name, out, tmp, air, stuff="wool", kind=9, hem=0.030, waist=None, draw=None, loose=1.02, paint="trousers", crease=True, belt=True, levels=(1300, 380, 110), rough=0.85, turnup=False, bones=(), stripe=False, more=None, rows=None, regions=None, skin_levels=(330, 130, 50)):
    g = Garment(st, "m")
    m = g.measure
    w = waist or Y["m"]["belt"]
    s = legs(g, air, w, hem)
    pin = step(s.v[:, 1], w - 0.05, w - 0.02)
    g.drape(s, stuff, pin=pin, loose=loose, log=name)
    tuck(g, s)
    g.add(s, 0)
    reg = regions or [CLOTH_0("cloth", kind, paint, rough, paint2="accent", share=1)]
    if belt:
        J = m.J
        r = max(loops(s), key=lambda r: s.v[r][:, 1].mean())
        p = s.v[r]
        c = np.array([0, 0, (p[:, 2].min() + p[:, 2].max()) / 2])
        a = np.arctan2(p[:, 0], p[:, 2] - c[2])
        o = np.argsort(a)
        q = np.linspace(-math.pi, math.pi, 28, endpoint=False)
        pp = np.stack([np.interp(q, np.r_[a[o] - 2 * math.pi, a[o], a[o] + 2 * math.pi], np.r_[p[o, k], p[o, k], p[o, k]]) for k in range(3)], 1)
        d = pp - c
        d[:, 1] = 0
        d = B.unit(d)
        lw = np.array([[0, 1.0, 0]])
        P_ = np.array([pp + d * x + lw * y for x, y in ((0.0015, -0.036), (0.0048, -0.034), (0.0048, -0.004), (0.0015, -0.002))])
        b = grid_sheet(m, P_[::-1], closed=True, label=80)
        tuck(g, b)
        g.add(b, len(reg), rim=False)
        reg = reg + [CLOTH_0("belt", 4, "belt", 0.4), {"name": "buckle", "kind": 5, "paint": "buckle", "rough": 0.25}]
        fr = Front(b)
        q, n = fr.at(0, w - 0.019)
        up = np.array([0, 1.0, 0])
        ring_ = []
        for z in (0.0005, 0.0035):
            for x, y in ((0.021, 0.017), (0.014, 0.011)):
                ring_.append([q + n * z + np.array([sx * x, sy * y, 0]) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        v = np.array(ring_).reshape(-1, 3)
        f = []
        for i in range(4):
            k = (i + 1) % 4
            f += [[8 + i, 8 + k, 12 + k, 12 + i], [i, k, 8 + k, 8 + i], [12 + i, 12 + k, 4 + k, 4 + i]]
        g.bit(v, f, q, len(reg) - 1, b)

    def paint_(P):
        front, back = P.label % 20 == 0, P.label % 20 == 1
        h = np.where(P.sheet == 0, fly(P, w), 0)
        got = {"h": h}
        if crease:      # pressed: a line down the middle of each leg, in front and behind
            mid = lambda y: np.interp(y, [0.05, 0.53, 0.86], [0.197, 0.152, 0.115])
            e = np.abs(P.x) - mid(P.y)
            got["h"] = got["h"] + np.where(P.sheet == 0, 0.0016 * np.exp(-np.abs(e) / 0.006) * box(P.y, 0.0, 0.90, 0.10), 0)
        if turnup:
            got["h"] = got["h"] + 0.0016 * (P.rim < 0.04) * (P.y < 0.12)
        if stripe:
            got["pat"] = ((P.seam < 0.011) & (np.abs(P.x) > np.interp(P.y, [0.05, 0.53, 0.86], [0.19, 0.15, 0.115])) & (P.sheet == 0) & (P.y < w - 0.04)).astype(float)
        if draw:
            extra = draw(P)
            got["h"] = got["h"] + extra.pop("h", 0)
            got.update(extra)
        return got
    if more:
        more(g, s)
    g.finish(name, out, tmp, reg, levels, list(bones) or None, skin_levels, draw=paint_)


@piece("m_trousers")
def m_trousers(st, name, out, tmp):
    trousers(st, name, out, tmp, [(-0.15, 0.006), (0.0, 0.010), (0.15, 0.018), (0.5, 0.026), (0.75, 0.034), (1.0, 0.040)])


@piece("m_trousers_stripe")
def m_trousers_stripe(st, name, out, tmp):
    trousers(st, name, out, tmp, [(-0.15, 0.006), (0.0, 0.010), (0.15, 0.018), (0.5, 0.026), (0.75, 0.034), (1.0, 0.040)], stripe=True)


@piece("m_trousers_check")
def m_trousers_check(st, name, out, tmp):
    """The cook's."""
    q = 0.013
    trousers(st, name, out, tmp, [(-0.15, 0.008), (0.0, 0.014), (0.15, 0.022), (0.5, 0.032), (0.75, 0.040), (1.0, 0.044)], "shirting", 0, crease=False, belt=False, paint="white", draw=lambda P: {"pat": 0.5 * ((P.x / q) % 1 < 0.5) + 0.5 * ((P.y / q) % 1 < 0.5)})


def worn(P):
    """Jeans: paler where they are worn, whiskers at the hip, orange seams."""
    front = P.label % 20 == 0
    mid = np.interp(P.y, [0.05, 0.53, 0.86], [0.197, 0.152, 0.115])
    e = np.abs(P.x) - mid
    fade = 0.34 * np.exp(-(e / 0.045) ** 2) * box(P.y, 0.30, 0.86, 0.25) + (front == 0) * 0.20 * np.exp(-((np.abs(P.x) - 0.09) / 0.05) ** 2 - ((P.y - 0.90) / 0.07) ** 2)
    whisk = sum(line(P.y - 0.85 + 0.018 * i - 0.25 * (np.abs(P.x) - 0.1), 0.004) for i in range(-2, 3)) * 0.10 * front * (np.abs(P.x) < 0.17) * (np.abs(P.x) > 0.03)
    n = rng_noise(P, 0.012, 5) * 0.05 + rng_noise(P, 0.0014, 6) * 0.05
    stitch = 0.5 * (np.abs(P.seam - 0.0055) < 0.0011) + 0.4 * (np.abs(P.rim - 0.018) < 0.0012)
    back = np.where(P.label % 20 == 1, 1, 0)
    px = np.minimum.reduce([0.062 - np.abs(np.abs(P.x) - 0.092), P.y - 0.845 + np.abs(np.abs(P.x) - 0.092) * -0.35, 0.965 - P.y])
    pk = back * (0.0011 * np.clip(px / 0.0015, 0, 1) - 0.0008 * line(px - 0.004, 0.0012))
    return {"shade": 1 + fade + whisk + n, "pat": np.clip(stitch + 0.45 * back * (np.abs(px - 0.004) < 0.0011), 0, 1), "h": pk - 0.0011 * line(P.seam - 0.0055, 0.0012)}


@piece("m_jeans")
def jeans(st, name, out, tmp):
    trousers(st, name, out, tmp, [(-0.15, 0.005), (0.0, 0.008), (0.15, 0.014), (0.5, 0.020), (0.75, 0.030), (1.0, 0.036)], "denim", 10, crease=False, draw=worn, loose=1.03, paint="jeans", hem=0.022,
             regions=[CLOTH_0("cloth", 10, "jeans", 0.88, paint2="thread", share=0.8)])


@piece("m_jeans_flared")
def jeans_flared(st, name, out, tmp):
    trousers(st, name, out, tmp, [(-0.15, 0.005), (0.0, 0.007), (0.15, 0.010), (0.45, 0.012), (0.7, 0.045), (1.0, 0.088)], "wool", 9, crease=False, draw=lambda P: {"pat": gems(P)}, loose=1.02, hem=0.012, regions=[CLOTH_0("cloth", 9, "color", 0.7, paint2="accent", share=1)])


def gems(P):
    """Studs down the outer seam."""
    y = (P.y / 0.030) % 1 - 0.5
    outer = np.abs(P.x) > np.interp(P.y, [0.05, 0.53, 0.86], [0.19, 0.15, 0.115])
    d = np.hypot(y * 0.030, P.seam - 0.010)
    return ((d < 0.0065) & outer & (P.y < 0.95)).astype(float)


def shorts(st, name, out, tmp, hem, air, stuff="shirting", kind=0, **o):
    trousers(st, name, out, tmp, air, stuff, kind, hem=hem, crease=False, bones=("thighL", "thighR", "shinL", "shinR"), levels=(950, 280, 90), skin_levels=(420, 150, 60), **o)


@piece("m_shorts")
def m_shorts(st, name, out, tmp):
    shorts(st, name, out, tmp, 0.56, [(-0.15, 0.006), (0.0, 0.012), (0.2, 0.030), (0.5, 0.050)], paint="khaki")


@piece("m_trunks")
def m_trunks(st, name, out, tmp):
    """For the pool: loose, a cord, a stripe down the side."""
    def draw(P):
        waves = (np.abs(((P.y + 0.010 * np.sin(P.x * 90)) / 0.055) % 1 - 0.5) < 0.12) & (P.y < 0.80)
        return {"pat": np.clip(waves * 1.0 + ((P.seam < 0.013) & (np.abs(P.x) > 0.14)), 0, 1)}
    shorts(st, name, out, tmp, 0.60, [(-0.15, 0.006), (0.0, 0.014), (0.2, 0.036), (0.5, 0.055)], "satin", belt=False, draw=draw, regions=[CLOTH_0("cloth", 0, "color", 0.6, paint2="accent", share=1)])


@piece("m_shorts_boxing")
def m_shorts_boxing(st, name, out, tmp):
    draw = lambda P: {"pat": np.clip(((P.seam < 0.020) & (np.abs(P.x) > 0.14)) * 1.0 + (P.y > 1.0) + (P.rim < 0.018) * (P.y < 0.8), 0, 1)}
    shorts(st, name, out, tmp, 0.57, [(-0.15, 0.008), (0.0, 0.020), (0.2, 0.048), (0.5, 0.070)], "satin", belt=False, draw=draw, regions=[CLOTH_0("cloth", 6, "color", 0.4, paint2="accent", share=1)])
