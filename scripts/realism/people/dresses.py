"""Dresses, the showgirl's costume, her swimsuit, the bride's veil."""
import numpy as np

from clothes import *
from cut import *
from wardrobe import ARMS, SHOULDERS, piece

BARE = SHOULDERS + ["hairTail"] * 0
HUG = [(0.79, 0.016), (0.87, 0.012), (0.95, 0.009), (1.02, 0.007), (1.095, 0.006), (1.16, 0.006), (1.24, 0.007), (1.35, 0.005), (1.42, 0.004)]


def straps_or(m, line_, strap=None):
    """Cloth below `line_(v)`; straps ((x at the bust, x at the shoulder), half width) go on over the shoulder."""
    def f(v):
        a = line_(v) - v[:, 1]
        if strap:
            (x0, x1), w = strap
            t = np.clip((v[:, 1] - 1.20) / 0.17, 0, 1)
            a = np.maximum(a, w - np.abs(np.abs(v[:, 0]) - (x0 + (x1 - x0) * t)))
        return a
    return f


def sweet(front, side, back, dip=0.018, bust=0.075):
    """A heart-shaped upper edge: heights in the middle of the front, under the arm, at the back."""
    def f(v):
        x = np.abs(v[:, 0])
        fr = front + dip * np.exp(-((x - bust) / 0.045) ** 2)
        k = step(x, 0.10, 0.155)
        fr = fr * (1 - k) + side * k
        b = back * (1 - k) + side * k
        z = step(v[:, 2], 0.0, 0.05)
        return fr * z + b * (1 - z)
    return f


def dress(st, name, out, tmp, neck, hem, down, stuff="satin", air=HUG, regions=None, draw=None, arms=None, pin_from=1.06, loose=1.02, levels=(2300, 660, 190), bones=BARE, size=0.016, sleeve=None, arm_air=((0, 0.006), (0.5, 0.006)), more=None, frames=50, waist=None, extra=None, skin_levels=(800, 260, 90)):
    g = Garment(st, "f")
    m = g.measure
    keep = [arms or (lambda s: armhole(s.v, m, -0.010))] if not sleeve else []
    s = top(g, air, hem, neck, sleeve, arm_air, keep=keep, size=size, down=down, sleeves=bool(sleeve), floor=0.004)
    if not sleeve:
        s.f["arm"][:] = -1
    # the bodice is boned and lined: it stays, the skirt falls
    pin = step(s.v[:, 1], pin_from - 0.05, pin_from + 0.04) * (1 if not sleeve else (s.f["arm"] < 0.05))
    g.drape(s, stuff, pin=pin, loose=loose, frames=frames, log=name)
    g.add(s, 0, thick=0.0025)
    if more:
        more(g, s)
    g.finish(name, out, tmp, regions or [CLOTH_0("cloth", 6, "color", 0.42)], levels, bones, skin_levels, draw=(lambda P: draw(P, m)) if draw else None, both=False, extra=extra)


def band_(P, y0, y1):
    return (P.y > y0) & (P.y < y1)


@piece("f_gown")
def gown(st, name, out, tmp):
    """V-neck with broad straps, a sash, a skirt that falls to the floor in folds."""
    m = Garment(st, "f").measure
    ne = v_neck(m, 1.185, 0.082, 0.05)
    dress(st, name, out, tmp, ne, 0.018, lambda y: 0.02 + 0.20 * np.clip((0.80 - y) / 0.78, 0, 1) ** 1.05, "satin", arms=lambda s: armhole(s.v, m, -0.030), pin_from=1.05, loose=1.0,
          draw=lambda P, m: {"h": 0.0016 * band_(P, 1.075, 1.115) * np.sin((P.y - 1.075) / 0.0085 * np.pi) + 0.0012 * band_(P, 1.12, 1.33) * np.sin((np.abs(P.x) + 0.35 * (P.y - 1.12)) / 0.007 * np.pi) * step(P.y, 1.12, 1.16)})


@piece("f_gown_sheath")
def gown_sheath(st, name, out, tmp):
    """One shoulder, draped across, narrow to the knee and wider below."""
    m = Garment(st, "f").measure

    def ne(v):
        top_ = 1.255 + 0.62 * np.clip(v[:, 0] + 0.06, 0, 0.3)            # rises to her left shoulder
        back = 1.23 + 0.66 * np.clip(v[:, 0] + 0.06, 0, 0.3)
        z = step(v[:, 2], 0.0, 0.05)
        N = m.J["neck"]
        return np.minimum(top_ * z + back * (1 - z) - v[:, 1], np.maximum(np.hypot(v[:, 0], v[:, 2] - N[2] - 0.012) - 0.080, 1.36 - v[:, 1]))
    dress(st, name, out, tmp, ne, 0.018, lambda y: -0.008 * np.clip((0.80 - y) / 0.3, 0, 1) + 0.24 * np.clip((0.52 - y) / 0.5, 0, 1) ** 1.3, "satin", arms=lambda s: armhole(s.v, m, -0.020), pin_from=1.02, loose=1.0,
          draw=lambda P, m: {"h": 0.0017 * np.sin((P.y - 0.55 * P.x) / 0.0105 * np.pi) * band_(P, 0.93, 1.42) * step(P.y, 0.93, 1.0) * (0.5 + 0.5 * np.sin(P.y * 37 + P.x * 23))})


@piece("f_cocktail")
def cocktail(st, name, out, tmp):
    """Sheath with a boat neck, to the knee."""
    m = Garment(st, "f").measure
    dress(st, name, out, tmp, round_neck(m, 0.004, 0.03, 0.040), 0.50, lambda y: -0.004 * np.clip((0.80 - y) / 0.3, 0, 1), "wool", arms=lambda s: armhole(s.v, m, -0.004), pin_from=0.98, loose=1.0, levels=(1500, 440, 130),
          regions=[CLOTH_0("cloth", 0, "color", 0.55)], draw=lambda P, m: {"h": -0.0010 * (line(np.abs(P.x) - 0.072, 0.0016) * band_(P, 0.95, 1.33) + line(P.y - 1.09, 0.0016)) - 0.0010 * line(P.x, 0.0018) * (P.label == 1)}, bones=BARE)


@piece("f_cocktail_sequins")
def cocktail_seq(st, name, out, tmp):
    """Thin straps, sequins all over."""
    dress(st, name, out, tmp, straps_or(None, sweet(1.255, 1.245, 1.20), ((0.074, 0.088), 0.007)), 0.53, lambda y: -0.002, "leather", arms=lambda s: armhole(s.v, Garment(st, "f").measure, -0.016) if False else np.ones(len(s.v)) * 1.0 - 2.0 * (s.f["arm"] > -0.5), pin_from=0.96, loose=1.0, levels=(1500, 440, 130),
          regions=[CLOTH_0("cloth", 7, "color", 0.35)])


@piece("f_sundress")
def sundress(st, name, out, tmp):
    m = Garment(st, "f").measure
    dress(st, name, out, tmp, straps_or(m, sweet(1.262, 1.245, 1.21, 0.010), ((0.076, 0.090), 0.015)), 0.47, lambda y: 0.015 + 0.16 * np.clip((0.80 - y) / 0.33, 0, 1), "shirting", air=[(0.79, 0.045), (0.87, 0.038), (0.95, 0.024), (1.02, 0.012), (1.095, 0.007), (1.16, 0.007), (1.24, 0.008), (1.42, 0.004)],
          arms=lambda s: 1.0 - 2.0 * (s.f["arm"] > -0.5), pin_from=1.10, loose=1.0, levels=(1900, 540, 160), regions=[CLOTH_0("cloth", 0, "color", 0.75, paint2="accent", share=0.9)],
          draw=lambda P, m: {"pat": flowers(P, 9, 90, 0.024), "h": 0.0011 * band_(P, 1.085, 1.105) - 0.0009 * line(np.abs(P.x) - 0.072, 0.0016) * band_(P, 1.10, 1.24)})


def lace(P, size=0.020):
    """Roses and net, as relief and shade."""
    S = P.S
    yy, xx = np.mgrid[0:S, 0:S] * P.dot
    net = (np.abs(np.sin(xx / 0.0045 * np.pi)) < 0.25) | (np.abs(np.sin((yy + xx * 0.5) / 0.0045 * np.pi)) < 0.25)
    pat = flowers(P, 12, 150, size)
    return np.clip(0.35 * net + (pat > 0.3) * 0.65, 0, 1)


@piece("f_bride")
def bride(st, name, out, tmp):
    """Lace bodice with long sleeves, satin skirt with a train."""
    m = Garment(st, "f").measure

    def train(d):
        return 0
    def draw(P, m):
        up = (P.y > 1.02) | (P.label >= 20)
        l = lace(P)
        edge = (P.rim < 0.075) & (P.y < 0.3)
        k = np.where(up | edge, l, 0)
        return {"h": 0.0010 * k + 0.0012 * band_(P, 1.085, 1.105), "shade": np.where(up | edge, 0.80 + 0.28 * l, 1.0)}
    dress(st, name, out, tmp, v_neck(m, 1.20, 0.086, 0.04), 0.012, lambda y: 0.03 + 0.42 * np.clip((0.80 - y) / 0.79, 0, 1) ** 0.95, "satin", air=[(0.79, 0.055), (0.87, 0.045), (0.95, 0.028), (1.02, 0.012), (1.095, 0.007), (1.16, 0.006), (1.24, 0.007), (1.42, 0.004)], sleeve=m.upper + m.lower - 0.010,
          arm_air=((0, 0.006), (0.2, 0.006), (0.48, 0.005)), pin_from=1.08, loose=1.0, size=0.019, levels=(2600, 740, 210), regions=[CLOTH_0("cloth", 6, "color", 0.45)], draw=draw, bones=BARE, skin_levels=(420, 140, 60))


@piece("f_veil")
def veil(st, name, out, tmp):
    """Tulle from the crown to the elbows."""
    from export import Part, simplify, write
    import wardrobe as Wd
    sk, sh = st.skin["f"], st.shape["f"]
    J = {n: sh.joints[INDEX[n]] for n in NAMES}
    top_ = sk.v[:, 1].max()
    G = np.array([0, top_ - 0.02, sk.v[(sk.v[:, 1] > top_ - 0.1)][:, 2].min() + 0.045])
    K, R = 26, 18
    P = np.zeros((R, K, 3))
    tree = BVHTree.FromPolygons(sk.v.tolist(), sk.tris.tolist())
    for j in range(K):
        a = math.radians(80) + math.radians(200) * j / (K - 1)       # round the back from ear to ear
        d = np.array([math.sin(a), 0, math.cos(a)])
        fold = 0.012 * math.cos(j * 2.3)
        for i in range(R):
            t = i / (R - 1)
            y = G[1] + 0.012 * math.sin(math.pi * min(1, t * 6)) - 0.72 * max(0, t - 0.06) ** 1.05
            r = 0.012 + 0.115 * min(1, t / 0.16) ** 0.7 + 0.10 * t + fold * min(1, t * 2.5)
            p = np.array([G[0], y, G[2]]) + d * r * np.array([1.0, 0, 0.85])
            q, n, _, dist = tree.find_nearest(Vector(p))
            q, n = np.array(q), np.array(n)
            if (p - q) @ n < 0.022:
                p = q + n * 0.022
            P[i, j] = p
    m = Garment(st, "f").measure
    s = grid_sheet(m, P)
    W = np.zeros((len(s.v), len(NAMES)))
    y = s.v[:, 1]
    k = step(J["head"][1] + 0.02 - y, 0.0, 0.20)
    W[:, INDEX["head"]] = 1 - k
    W[:, INDEX["top"]] = k
    uv = np.stack(np.meshgrid(np.linspace(0.02, 0.98, K), np.linspace(0.98, 0.02, R)), -1).reshape(-1, 2)
    f = [([i * K + j, i * K + j + 1, (i + 1) * K + j + 1, (i + 1) * K + j],) * 2 for i in range(R - 1) for j in range(K - 1)]
    p = Part(s.v, f, uv, W, {a: (sh.axes[a][s.refs] * s.ws[:, :, None]).sum(1) for a in ("heavy", "thin")}, None, 0, (850, 260, 90), lock_open=False)
    simplify([p], tmp, name)
    S = 512
    yy, xx = np.mgrid[0:S, 0:S]
    net = (((xx + yy) % 6) < 2) | (((xx - yy) % 6) < 2)
    v_ = yy / S
    u_ = xx / S
    e = np.minimum.reduce([u_, 1 - u_, v_])
    dots = np.hypot((xx % 64) - 32, ((yy + 32 * ((xx // 64) % 2)) % 64) - 32) < 4
    border = (e < 0.035) & (e > 0.012 + 0.010 * np.abs(np.sin((u_ + v_) * 60)))
    al = np.where(border | dots, 1.0, np.where(net, 0.62, 0.0))
    from skin import save
    save(np.full((S, S, 3), 0.735), f"{out}/tex/{name}_c.webp", 60)
    save(np.dstack([np.full((S, S), 0.5)] * 2 + [al]), f"{out}/tex/{name}_n.webp", 60)
    st.layer(name)
    st.add(name, write(f"{out}/piece/{name}.bin", name, [p], [CLOTH_0("cloth", 8, "color", 0.7)], name, {"sex": "f"}))


@piece("f_housekeeper")
def housekeeper(st, name, out, tmp):
    """Shirt dress to the knee, white collar and cuffs, a small apron."""
    m = Garment(st, "f").measure

    def more(g, s):
        c = shirt_collar(g, s, open_=False)
        g.add(c, 1, rim=False)
        fr = Front(s)
        buttons(g, s, 3, 0.0, [1.36, 1.30, 1.24, 1.18], 0.005, fr)
        rows = []
        for y in np.linspace(1.095, 0.60, 14):
            w = 0.135 + 0.05 * np.clip((1.09 - y) / 0.2, 0, 1)
            w = w * math.sqrt(max(0.02, 1 - max(0, (0.72 - y) / 0.125) ** 2)) if y < 0.72 else w
            rows.append([(lambda q, n: q + n * 0.007)(*fr.at(x * w, y)) for x in np.linspace(-1, 1, 11)])
        P = np.array(rows)
        P[:, :, 2] = gaussian_filter(P[:, :, 2], (1.2, 1.0), mode="nearest")
        a = grid_sheet(m, P, label=68)
        if np.cross(a.v[a.t[0, 1]] - a.v[a.t[0, 0]], a.v[a.t[0, 2]] - a.v[a.t[0, 0]])[2] < 0:
            a.t = a.t[:, ::-1]
        g.add(a, 2, rim=None, hem_deep=0.006)
    dress(st, name, out, tmp, round_neck(m, -0.030, 0.004, -0.010), 0.49, lambda y: 0.012 + 0.09 * np.clip((0.80 - y) / 0.3, 0, 1), "shirting", air=[(0.79, 0.034), (0.87, 0.030), (0.95, 0.020), (1.02, 0.012), (1.095, 0.008), (1.16, 0.012), (1.24, 0.014), (1.42, 0.006)], sleeve=m.upper * 0.75, arm_air=((0, 0.010), (0.3, 0.016)), pin_from=1.08, loose=1.01, levels=(2100, 600, 180),
          regions=[CLOTH_0("cloth", 0, "color", 0.8, paint2="white", share=1), CLOTH_0("trim", 0, "white", 0.75), CLOTH_0("apron", 0, "white", 0.75), BUTTON], more=more, bones=ARMS, skin_levels=(330, 130, 50),
          draw=lambda P, m: {"h": placket(P, 0.5, 1.39) + 0.0011 * band_(P, 1.08, 1.11) * (P.sheet == 0) + pocket(P, 0.07, 0.13, 0.86, 0.94) * (P.sheet == 2), "pat": ((P.label >= 20) & (P.label < 40) & (P.rim < 0.028)).astype(float)})


# ---- pool ----------------------------------------------------------------------------------------------------------------------

@piece("f_swimsuit")
def swimsuit(st, name, out, tmp):
    """One piece with broad straps, and a cloth knotted round the hips down to the calf."""
    m = Garment(st, "f").measure
    g = Garment(st, "f")
    s = top(g, [(0.79, 0.004), (1.42, 0.003)], 0.90, round_neck(m, 0.065, 0.10, 0.018), keep=[lambda s: armhole(s.v, m, -0.026)], sleeves=False, floor=0.003)
    s.f["arm"][:] = -1
    g.add(s, 0, thick=0.002)
    w = top(g, [(0.79, 0.022), (0.87, 0.018), (0.95, 0.013), (1.0, 0.010)], 0.36, lambda v: 0.965 + 0.05 * (v[:, 0] / 0.18) - v[:, 1], sleeves=False, down=lambda y: 0.012 + 0.09 * np.clip((0.80 - y) / 0.4, 0, 1))
    w.f["arm"][:] = -1
    # open over her right thigh, the edge falls away
    w.clip(np.where(w.v[:, 2] > 0.02, w.v[:, 0] + 0.105 + 0.10 * np.clip((0.9 - w.v[:, 1]) / 0.55, 0, 1) ** 1.5 * -1, 1.0)) if False else None
    g.drape(w, "chiffon", pin=step(w.v[:, 1], 0.90, 0.935), more=[s], loose=1.0, log=name)
    s2 = buried(g, s, w, 0.03, 0.05)
    g.sheets[0]["s"] = s2
    g.sheets[0]["rim"] = s2.v[:, 1] > 1.0
    g.add(w, 1, thick=0.0015)
    fr = Front(w)
    q, n = fr.at(-0.135, 0.925)
    knot_of_tie(g, w, q + n * 0.002, 1, n, 0.045, 0.040)
    for x0, x1, y1 in ((-0.140, -0.175, 0.78), (-0.130, -0.145, 0.74)):
        g.add(strip(m, fr, [(x0 + (x1 - x0) * t, 0.92 - (0.92 - y1) * t) for t in np.linspace(0, 1, 8)], lambda t: 0.018 + 0.05 * t, 0.007, 3, 81, 0.004), 1, rim=False)
    g.finish(name, out, tmp, [CLOTH_0("cloth", 11, "color", 0.45, paint2="accent", share=1), CLOTH_0("wrap", 0, "accent", 0.6, paint2="color", share=0.6)], (2000, 580, 170), BARE, (800, 260, 90), both=False,
             draw=lambda P: {"pat": np.where(P.sheet == 0, ((P.rim > 0.004) & (P.rim < 0.010) & (P.y > 1.0)).astype(float), flowers(P, 21, 60, 0.040)), "h": np.where(P.sheet == 0, -0.0008 * line(np.abs(P.x) - 0.07, 0.0016) * band_(P, 1.0, 1.24), 0)})


# ---- stage --------------------------------------------------------------------------------------------------------------------------

@piece("f_showgirl")
def showgirl(st, name, out, tmp):
    """A bodysuit from neck to wrist and ankle, jewelled bodice and belt over it, a fan of ostrich feathers behind."""
    g = Garment(st, "f")
    m = g.measure
    J = m.J
    body = shell(g, TRUNK + ("arm", "armTwist", "fore", "foreTwist", "thigh", "shin", "foot"), lambda s: np.full(len(s.v), 0.0035), [lambda s: round_neck(m, -0.030, 0.0, -0.008)(s.v), lambda s: m.upper + m.lower - 0.006 - s.f["arm"], lambda s: s.v[:, 1] - 0.085], 0.018, 4, floor=0.0028)
    body = panels(body, m, True)
    g.add(body, 0, thick=0.0015, hem_deep=0.004)
    # stiff bodice with a heart-shaped edge and a cut-away leg line: all of it lies on the suit
    hip = lambda v: v[:, 1] - (0.845 + 0.10 * np.clip((np.abs(v[:, 0]) - 0.03) / 0.13, 0, 1) ** 1.3)
    b = top(g, [(0.79, 0.009), (1.42, 0.0085)], 0.83, straps_or(m, sweet(1.275, 1.26, 1.18, 0.012)), keep=[lambda s: hip(s.v), lambda s: 1.0 - 2.0 * (s.f["arm"] > -0.5)], sleeves=False, floor=0.0075)
    b.f["arm"][:] = -1
    g.add(b, 1, thick=0.003, hem_deep=0.006)
    s2 = buried(g, body, b, 0.02, 0.03)
    g.sheets[0]["s"] = s2
    g.sheets[0]["rim"] = False
    # the fan
    V = []
    rng = np.random.default_rng(3)
    root = np.array([0, 1.02, -0.085])
    feathers = []
    for layer, (n, L, z) in enumerate(((13, 0.80, -0.03), (10, 0.60, -0.005))):
        for i in range(n):
            a = math.radians(-78 + 156 * i / (n - 1))
            d = np.array([math.sin(a), math.cos(a) * 0.95 + 0.05, -0.30])
            d = d / np.linalg.norm(d)
            l = L * (0.86 + 0.14 * math.cos(a)) * rng.uniform(0.95, 1.05)
            c = root + np.array([math.sin(a) * 0.05, 0.02 * math.cos(a), z])
            t = np.linspace(0, 1, 7)
            pts = c + d * (t * l)[:, None] + np.array([math.sin(a) * 0.05, -0.16, -0.14]) * (t ** 3)[:, None] * l
            sd = np.cross(d, [0, 0, 1.0]); sd /= np.linalg.norm(sd)
            w = 0.075 * np.sin(np.pi * np.clip(0.10 + 0.86 * t, 0, 1)) ** 0.6
            cup = np.array([0, 0, 1.0])
            feathers.append((pts, sd, w, cup))
    from export import Part
    v, f, uv = [], [], []
    for pts, sd, w, cup in feathers:
        b0 = len(v)
        for i in range(7):
            for j, x in enumerate((-1, 0, 1)):
                v.append(pts[i] + sd * x * w[i] * 1.35 - cup * abs(x) * w[i] * 0.35)
                uv.append((0.02 + 0.21 * (x + 1) / 2, 0.02 + 0.40 * i / 6))
        for i in range(6):
            for j in range(2):
                a = b0 + i * 3 + j
                f.append(([a, a + 1, a + 4, a + 3],) * 2)
    v = np.array(v)
    W = np.zeros((len(v), len(NAMES)))
    W[:, INDEX["spine"]] = 1
    near = int(np.argmin(np.linalg.norm(m.skin.v - root, axis=1)))
    sh = st.shape["f"]
    fan = Part(v, f, np.array(uv), W, {a: np.tile(sh.axes[a][near], (len(v), 1)) for a in ("heavy", "thin", "belly")}, None, 2, (520, 180, 60), lock_open=False)
    fan.stage = "feather"

    def draw(P):
        jewels = (P.sheet == 1)
        r1 = np.hypot(((P.x + 0.5 * 0.018 * (np.floor(P.y / 0.018) % 2)) / 0.018 % 1 - 0.5), (P.y / 0.018 % 1 - 0.5)) < 0.32
        belt = band_(P, 0.985, 1.035) | (P.rim < 0.016) | ((np.abs(P.x) < 0.016) & (P.y < 1.24))
        k = jewels * (r1 * belt)
        return {"pat": k.astype(float), "h": 0.0016 * gaussian_filter(k.astype(float), 0.8), "shade": np.where(jewels & ~r1 & belt, 0.7, 1.0)}
    g.finish(name, out, tmp, [CLOTH_0("tights", 11, "suit", 0.5), CLOTH_0("body", 7, "color", 0.35, paint2="accent", share=1), {"name": "plume", "kind": 8, "paint": "accent", "paint2": "color", "share": 0.6, "rough": 0.8, "layer": "feather"}], (2700, 760, 220), None, draw=draw, both=False, parts=[fan], extra={"foot": "pointed"})
    feather_picture(f"{out}/tex/feather")
    st.layer("feather")
    st.save()


def feather_picture(path, S=512):
    """An ostrich plume in the lower left quarter: quill, long curling barbs."""
    from skin import save, srgb
    rng = np.random.default_rng(5)
    H, W = int(S * 0.44), int(S * 0.25)
    sh, al = np.zeros((S, S)), np.zeros((S, S))
    cx = W / 2
    for i in range(1500):
        y0 = rng.uniform(0.03, 0.93) * H
        side = rng.choice((-1, 1))
        L = W * 0.50 * (0.6 + 0.4 * math.sin(math.pi * min(1, y0 / H + 0.1))) * rng.uniform(0.7, 1.05)
        t = np.linspace(0, 1, 70)
        x = cx + side * L * t ** 0.9
        y = y0 + L * 0.7 * t - L * 0.95 * t ** 3 + 2 * np.sin(t * 9 + rng.random() * 6)
        xi, yi = np.clip(x.astype(int), 1, W - 2), np.clip(y.astype(int), 0, H - 1)
        v = 0.5 * (0.55 + 0.75 * rng.random()) * (0.65 + 0.5 * t)
        sh[yi, xi], al[yi, xi] = v, np.maximum(al[yi, xi], 1 - 0.55 * t ** 2)
    sh[: H - 6, int(cx) - 1:int(cx) + 1], al[: H - 6, int(cx) - 1:int(cx) + 1] = 0.7, 1
    al = np.clip(gaussian_filter(al, 0.6) * 1.35, 0, 1)
    sh = B.spread(sh, np.where(al > 0.1, 0, -1))
    g = np.repeat(np.linspace(0, 1 / 0.44, S)[:, None], S, 1).clip(0, 1)
    save(np.dstack([srgb(np.clip(sh, 0, 1)), g, srgb(np.clip(sh, 0, 1))]), path + "_c.webp", 74)
    save(np.dstack([np.full((S, S), 0.5)] * 2 + [al]), path + "_n.webp", 74)
