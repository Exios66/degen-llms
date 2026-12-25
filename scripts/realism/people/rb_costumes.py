"""Clothes the library lacks, made on its characters.

  ROCKETBOX=<library> python rb_costumes.py <out> [ids ...]

Every costume becomes one more character in <out>/<Id>/ : <Id>.blend, Textures/, <Id>.json (see rb_tailor.Person.write).
"""
import sys
from rb_tailor import *

import rb_gowns as gowns

COSTUMES = {}


def costume(*ids):
    def deco(f):
        for i in ids:
            COSTUMES[i[0]] = (f, i[1:])
        return f
    return deco


# ------------------------------------------------------------------ helpers
class Sheet:
    """the body's sheet with its places in space at hand"""
    def __init__(self, p):
        self.p = p
        self.face, self.pos, self.nor = p.maps(0, p.pic["body_color"].shape[0])
        self.isl = np.where(self.face >= 0, p.L[np.maximum(self.face, 0)], -1)
        self.x, self.y, self.z = (self.pos[..., i] for i in range(3))
        self.col, self.nm, self.sp = p.pic["body_color"], p.pic["body_normal"], p.pic["body_specular"]
        self.mask = p.mask
        self.shape = self.face.shape

    def on(self, *k):
        return np.isin(self.isl, k)

    def edge(self, sel):
        """distance (dots) to the edge of a selection, inside"""
        return ndi.distance_transform_edt(sel)

    def put(self, m, colour=None, spec=None):
        m = m.astype(np.float32)
        if colour is not None:
            self.col[:] = lay(self.col, colour, m)
        if spec is not None:
            self.sp[:] = lay(self.sp, spec, m)

    def recolour(self, m, colour, grain=1.0, spec=None):
        """another colour for a cloth: keeps its own shading and weave as brightness"""
        m = m.astype(np.float32)
        k = m > .5
        l = self.col @ np.float32([.3, .59, .11])
        t = l / max(np.median(l[k]), 1e-3)
        t = np.clip(t, .25, 2.2) ** grain
        c = np.clip(np.asarray(colour, np.float32) * t[..., None], 0, 1)
        self.col[:] = self.col * (1 - m[..., None]) + c * m[..., None]
        if spec is not None:
            self.sp[:] = self.sp * (1 - m[..., None]) + spec * m[..., None]

    def smooth_normal(self, m, keep):
        gx, gy = slopes(self.nm)
        k = 1 - m * (1 - keep)
        self.nm[:] = from_slopes(gx * k, gy * k)


def person(base, head=None):
    """a library character, if asked for with the head, hair and hands of another one (all of a sex share neck and skeleton)"""
    q = Person(head) if head and head != base else None
    p = Person(base)
    if q:
        p.graft_head(q)
        p.lengthen_neck()
    return p


def whiten(sh, m, white=(.93, .93, .925), depth=.38, spec=.1, crease=1.0):
    """washed white cotton with the folds of the cloth that was there"""
    l = lum(sh.col); l = l / np.percentile(l[m], 85)
    t = np.clip(1 - depth + depth * np.clip(l, 0, 1.15) ** crease, .3, 1.0)
    sh.col[m] = (np.float32(white) * t[..., None])[m]
    sh.sp[m] = spec


def lum(a):
    return a[..., :3] @ np.float32([.3, .59, .11])


def tube_faces(nu, nv, closed=True):
    F = []
    for i in range(nu - 1):
        for j in range(nv if closed else nv - 1):
            a, b = i * nv + j, i * nv + (j + 1) % nv
            c, d = a + nv, b + nv
            F += [(a, c, b), (b, c, d)]
    return F


def collar_band(p, rect, top, slope=.9, bottom=.06, off=.0028, wide=.062):
    """the closed stand of a shirt collar in front of the throat: the neck's own surface, a shade larger, in shirt cloth"""
    i = np.where(p.M == 1)[0]
    P0 = p.P
    ok = (P0[:, 1] < .0) & (np.abs(P0[:, 0]) < wide + .02)
    near = i[ok[p.F[i]].all(1)]
    keep = dict(P=p.P, F=p.F, UV=p.UV, M=p.M, N=p.N, W=p.W, L=p.L)
    f = p.split(near, lambda P: np.minimum(top + slope * np.abs(P[:, 0]) - P[:, 2], wide - np.abs(P[:, 0])))
    f = f[(p.P[p.F[f]][:, :, 2] > top - bottom).all(1)]
    F, N = p.F[f], p.N[f]
    u, inv = np.unique(F, return_inverse=True)
    n = np.zeros((len(u), 3)); np.add.at(n, inv.ravel(), N.reshape(-1, 3)); n = unit(n)
    P, W = p.P[u] + n * off, p.W[u]
    for k, v in keep.items():
        setattr(p, k, v)
    x0, y0, x1, y1 = rect
    lo, hi = P.min(0), P.max(0)
    uv = np.c_[(x0 + (P[:, 0] - lo[0]) / (hi[0] - lo[0]) * (x1 - x0)) / 2048, 1 - (y0 + (hi[2] - P[:, 2]) / (hi[2] - lo[2]) * (y1 - y0)) / 2048]
    F = inv.reshape(-1, 3)
    p.add(P, F, uv[F], W, 0, N, label=110)


def bow_tie(p, sh, centre, rect, width=.118, high=.054, colour=(.045, .045, .05), like=None, tilt=.03, bend=6.0, cloth="satin"):
    """a tied bow: two wings, the tails behind them, the knot. rect = free place on the sheet (x0, y0, x1, y1 in dots of 2048)"""
    c = np.asarray(centre, float)
    if c[1] == 0:                                        # as near to the collar as it goes: in front of everything that is there
        q = p.P[np.unique(p.F[p.M == 0])]
        q = q[(np.abs(q[:, 2] - c[2]) < high * .55) & (q[:, 1] < 0) & (np.abs(q[:, 0]) < width * .55)]
        c[1] = q[np.abs(q[:, 0]) < .02][:, 1].min() - .011
        far = q[np.abs(q[:, 0]) > .02]
        bend = min(bend, ((far[:, 1] - .0095 - c[1]) / far[:, 0] ** 2).min())
    P, F, UV = [], [], []
    x0, y0, x1, y1 = rect
    size = sh.shape[0]
    f = size / 2048
    knotw = (x1 - x0) * .17
    sx = (x1 - x0 - knotw - 12) / (width * 1.04)            # dots a metre
    sz = (y1 - y0) / (high * 1.12)

    def put(V, T, knot=False, back=0.0):
        n = len(P)
        V = np.asarray(V, float)
        for v in V:
            if knot:
                u = x1 - knotw / 2 + v[0] / .024 * knotw * .92
                w = (y0 + y1) / 2 - v[2] / .036 * (y1 - y0) * .9
            else:
                u = x0 + (x1 - x0 - knotw - 12) / 2 + v[0] * sx
                w = (y0 + y1) / 2 - v[2] * sz
            UV.append((u / 2048, 1 - w / 2048))
            x, y, z = v
            y = y + bend * x * x + back                     # lies round the neck
            z = z + tilt * x
            P.append((c[0] + x, c[1] + y, c[2] + z))
        F.extend([tuple(i + n for i in t) for t in T])

    def wing(s, w, h0, h1, th, dy, nu=8, nv=12, droop=0.0):
        V = []
        for i in range(nu):
            t = i / (nu - 1)
            x = .004 + (w / 2 - .004) * t
            hh = h0 + (h1 - h0) * (np.sin(min(t * 1.12, 1) * np.pi / 2) ** 1.25)
            belly = th * (.55 + 1.0 * np.sin(np.pi * min(t * 1.05, 1)) ** .8 * (1 - .35 * t))
            if i == nu - 1:
                belly *= .35
            for j in range(nv):
                a = 2 * np.pi * j / nv
                ca, sa = np.cos(a), np.sin(a)
                z = hh * np.sign(sa) * abs(sa) ** .55
                y = -belly * np.sign(ca) * abs(ca) ** .8
                # the edge of the wing is not a straight cut: slightly hollow
                xx = x - (.0035 * t * (1 - (z / hh) ** 2) if hh else 0) + .0
                V.append((s * xx, y + dy, z + droop * x))
        n = len(V)
        V.append((s * (w / 2 - .0035), dy, droop * w / 2))
        T = tube_faces(nu, nv)
        last = (nu - 1) * nv
        T += [(last + j, n, last + (j + 1) % nv) for j in range(nv)]
        if s > 0:
            T = [(a, c_, b) for a, b, c_ in T]
        put(V, T)

    for s in (-1, 1):
        wing(s, width, .0085, high / 2, .0075, -.0035)
        wing(s, width * .99, .008, high / 2 * .9, .0022, .0055, nu=5, nv=8, droop=.03 * s)
    # the knot: a soft box
    V, nu, nv = [], 7, 12
    for i in range(nu):
        t = i / (nu - 1) * 2 - 1
        r = (1 - abs(t) ** 3.2) ** .5 if abs(t) < 1 else 0.0
        for j in range(nv):
            a = 2 * np.pi * j / nv
            ca, sa = np.cos(a), np.sin(a)
            x = (.0088 + .0022 * t * t) * np.sign(sa) * abs(sa) ** .6 * (.72 + .28 * r)
            y = -.0128 * np.sign(ca) * abs(ca) ** .6 * (.35 + .65 * r)
            V.append((x, y, .0148 * t))
    T = [(a, c_, b) for a, b, c_ in tube_faces(nu, nv)]
    n = len(V); V += [(0, 0, -.0152), (0, 0, .0152)]
    T += [(j, (j + 1) % nv, n) for j in range(nv)] + [((nu - 1) * nv + (j + 1) % nv, (nu - 1) * nv + j, n + 1) for j in range(nv)]
    put(V, T, True)
    P, F, UV = np.array(P), np.array(F), np.array(UV)
    N = corner_normals(P, F)
    # outward: the front must look to the front
    fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    W = p.bone_weights(len(P), Neck=1.0) if like is None else np.repeat(like[None], len(P), 0)
    p.add(P, F, UV[F], W, 0, N)
    # its place on the sheet: folds run from the knot into the wings
    X0, Y0, X1, Y1 = (int(v * f) for v in (x0 - 8, y0 - 8, x1 + 8, y1 + 8))
    yy, xx = np.mgrid[Y0:Y1, X0:X1].astype(np.float32) / f
    kx = x1 - knotw - 6
    m = ((xx < kx).astype(np.float32))
    cx, cy = x0 + (x1 - x0 - knotw - 12) / 2, (y0 + y1) / 2
    dx, dy_ = np.abs(xx - cx) / ((kx - x0) / 2), (yy - cy) / ((y1 - y0) / 2)
    ang = dy_ / np.maximum(dx * .85 + .15, .1)
    fold = (np.cos(ang * 7.5 + np.sign(xx - cx) * .7) * .5 + .28 * np.cos(ang * 13 + 1.1)) * np.exp(-dx * 2.6) * 7
    fold += np.cos(ang * 3.2) * np.exp(-dx * 1.2) * 3
    edge = ss(.93, .97, np.abs(dy_) / 1.0) * 0
    hem = -1.2 * np.exp(-((dx - .93) / .015) ** 2)           # stitched edge
    k = noise(yy.shape, 26, 5) * 1.1
    h = (fold + hem + k) * m + (np.cos((xx - (x1 - knotw / 2)) * .33) * 1.6 + k * .7) * (1 - m)
    sub = np.s_[Y0:Y1, X0:X1]
    sh.nm[sub] = relief(np.full(yy.shape + (3,), (.5, .5, 1), np.float32), h * f)
    shade = np.clip(.72 + .5 * dx, 0, 1.12) * m + 1.0 * (1 - m)
    shade *= 1 + .04 * noise(yy.shape, 3, 7) + .1 * np.clip(h / 6, -1, 1)
    sh.col[sub] = np.clip(np.float32(colour) * shade[..., None], 0, 1)
    sh.sp[sub] = .78 if cloth == "satin" else .3
    return P


# ------------------------------------------------------------------ (1) tuxedo
SUITS = {   # pieces of the sheet: tie, shirt front, collar, cuffs, lapels, jacket, trousers, sleeves
    "Business_Male_03": dict(tie=(11, 16, 22), front=(19,), collar=(12, 13), cuffs=(14, 15), lapel=(9, 10), coat=(2, 20, 21, 25, 26, 27, 23, 24),
                             legs=(3, 4), sleeves=(5, 6), shoes=(7, 8), free=(742, 1770, 1070, 1892)),
    "Business_Male_05": dict(tie=(14, 15, 20), front=(13,), collar=(11, 12), cuffs=(), lapel=(9, 10), coat=(2, 18, 19, 23, 24, 25, 21, 22),
                             legs=(3, 4), sleeves=(5, 6), shoes=(7, 8), free=(742, 1770, 1070, 1892)),
}


def wool(sh, m, colour, level=1.0, spec=.12, weave=.05):
    """smooth dress cloth: neutral colour, folds of the original kept"""
    sh.recolour(m, colour, .75 * level, spec)
    n = noise(sh.shape, 1, 3)
    sh.col *= (1 + weave * n * m)[..., None]


def calm(sh, m, dots):
    """takes pattern and weave out of a cloth, leaves the slow light and shade"""
    w = m.astype(np.float32)
    b = np.dstack([ndi.gaussian_filter(sh.col[..., c] * w, dots) for c in range(3)]) / np.maximum(ndi.gaussian_filter(w, dots), 1e-3)[..., None]
    sh.col[m] = b[m]


def tuxedo(base, colour=(.085, .087, .098), satin=(.066, .067, .076), tie=(.062, .062, .07), jacket=None, head=None):
    p = person(base, head); d = SUITS[base]
    p.drop(p.on(*d["tie"]))
    sh = Sheet(p)
    coat = ndi.gaussian_filter(sh.on(*d["coat"], *d["sleeves"]).astype(np.float32), .8)
    legs = sh.on(*d["legs"]).astype(np.float32)
    for m in (coat > .5, legs > .5):                      # no plaid or stripes under evening cloth: only the slow light and shade stay
        calm(sh, m, 7)
    wool(sh, coat, jacket or colour)
    wool(sh, legs, colour)
    # satin: lapels, the braid down the trouser leg, covered buttons
    lap = sh.on(*d["lapel"])
    e = sh.edge(lap)
    sh.recolour(lap, satin, .35)
    sheen = 1 + .16 * noise(sh.shape, 60, 11) + .03 * noise(sh.shape, 2, 12)
    sh.col[lap] *= sheen[lap][:, None]
    sh.sp[lap] = .8
    sh.smooth_normal(lap.astype(np.float32), .12)
    sh.nm[:] = relief(sh.nm, -1.0 * np.exp(-((e - 7) / 1.3) ** 2) * lap)
    for i in d["legs"]:
        m = sh.on(i)
        z = sh.z[m]; s = np.sign(np.median(sh.x[m]))
        zb = np.linspace(z.min(), z.max(), 24)
        P = p.P[np.unique(p.F[p.L == i])]
        yc = np.array([P[np.abs(P[:, 2] - q) < .05][np.argmax((P[np.abs(P[:, 2] - q) < .05][:, 0]) * s), 1] for q in zb])
        yc = ndi.gaussian_filter1d(yc, 2)
        dy = np.abs(sh.y - np.interp(sh.z, zb, yc))
        k = m * ss(.0118, .0108, dy) * (sh.nor[..., 0] * s > .3) * (sh.z < .97)
        sh.put(k, np.float32(satin) * 1.15, .8)
        sh.nm[:] = relief(sh.nm, .9 * k, k, .6)
    # shirt: white, marcella front, studs
    white = np.float32([.93, .93, .925])
    for name, m in (("front", sh.on(*d["front"])), ("collar", sh.on(*d["collar"])), ("cuffs", sh.on(*d["cuffs"]))):
        if m.any():
            if name == "front":                          # the buttons that were there
                calm(sh, m & (np.abs(sh.x) < .012), 12)
            whiten(sh, m, white)
    fr = sh.on(*d["front"])
    if fr.any():
        gx, gz = sh.x * 1000, sh.z * 1000
        pique = (np.cos(gx * 2 * np.pi / 3.2) + np.cos((gz + gx * .5) * 2 * np.pi / 3.2)) * .22
        plac = np.exp(-((np.abs(gx) - 14) / .7) ** 2) * -1.0
        sh.smooth_normal(fr.astype(np.float32), .25)
        sh.smooth_normal(fr * (np.abs(gx) < 11.), .0)
        sh.nm[:] = relief(sh.nm, (pique + plac) * fr)
        sh.col[fr] *= (1 + .05 * np.minimum(pique, 0) + .07 * plac)[fr][:, None]
        for z in (1.395, 1.325, 1.255):
            r = np.hypot(sh.x - np.interp(z, [1.18, 1.46], [-.002, 0]), sh.z - z) * 1000
            k = fr * ss(5.2, 4.4, r)
            sh.col[:] = lay(sh.col, np.float32([.03, .03, .035]), k)
            rim = fr * np.exp(-((r - 4.6) / .5) ** 2)
            sh.col[:] = lay(sh.col, np.float32([.75, .72, .66]), np.clip(rim, 0, 1))
            sh.sp[:] = lay(sh.sp, 1.0, np.clip(k + rim, 0, 1))
            sh.nm[:] = relief(sh.nm, k * 1.6 * np.sqrt(np.clip(1 - (r / 5.4) ** 2, 0, 1)), k, 0)
            sh.col[:] = lay(sh.col, np.float32([.55, .55, .55]), fr * np.exp(-((r - 6) / .8) ** 2) * .35 * (sh.z < z))
    shoes = sh.on(*d["shoes"])
    sh.recolour(shoes, (.06, .06, .065), .8, .85)
    like = p.bone_weights(1, Neck=1.0)[0]
    bow_tie(p, sh, d.get("bow", (0, -.0815, 1.485)), d["free"], colour=tie, like=like)
    p.info.update(tags=["evening", "staff:maitre"], tint=[], costume="tuxedo")
    return p


@costume(("Tuxedo_Male_01", "Business_Male_03"), ("Tuxedo_Male_02", "Business_Male_05"), ("Tuxedo_Male_03", "Business_Male_03", "Business_Male_01"),
         ("Tuxedo_Male_04", "Business_Male_03", "Male_Adult_03"))
def _tux(base, head=None):
    return tuxedo(base, head=head)


# ------------------------------------------------------------------ (2) dealer, croupier
def button(sh, m, x, z, r=.0052, colour=(.10, .10, .105), spec=.7, holes=True, x0=0.0):
    d = np.hypot(sh.x - x, sh.z - z) / r
    k = m * ss(1.12, .92, d)
    sh.col[:] = lay(sh.col, np.float32([.01, .01, .01]), m * np.exp(-(np.maximum(d - .95, 0) / .28) ** 2) * (sh.z < z + r * .6) * .55)
    sh.put(k, colour, spec)
    dots = r * 1000 * 1.45
    h = k * dots * .28 * (np.exp(-((d - .78) / .16) ** 2) + .35)
    sh.nm[:] = relief(sh.nm, h, k, 0)
    if holes:
        for a in (-1, 1):
            for b in (-1, 1):
                q = np.hypot(sh.x - x - a * r * .26, sh.z - z - b * r * .26) / (r * .15)
                sh.put(m * ss(1.3, .7, q), np.float32(colour) * .25)


def garters(p, sh, m, at=.60, colour=(.07, .07, .075), wide=.0095, metal=(.72, .58, .30)):
    """a ribbon with a buckle round each upper arm that holds the sleeve"""
    for s, S in ((1, "L"), (-1, "R")):
        a, b = p.head[f"Bip01 {S} UpperArm"], p.head[f"Bip01 {S} Forearm"]
        ax = (b - a) / np.linalg.norm(b - a)
        t = (sh.pos - a) @ ax / np.linalg.norm(b - a)
        off = sh.pos - a - ((sh.pos - a) @ ax)[..., None] * ax
        near = m & (sh.x * s > .1) & (np.linalg.norm(off, axis=-1) < .12)
        e = np.abs(t - at) * np.linalg.norm(b - a)
        k = near * ss(wide * 1.06, wide * .94, e)
        side = near * np.exp(-((e - wide - .004) / .004) ** 2) * (e > wide)
        sh.col *= (1 - .3 * side)[..., None]
        wave = np.sin((sh.pos @ np.array([0, .6, .8])) * 2 * np.pi / .004) * .3
        sh.put(k, colour, .55)
        sh.nm[:] = relief(sh.nm, k * (2.2 + wave) - side * 1.5, k, .15)


def dealer_man(head=None, waistcoat=(.085, .085, .095), also=("#141416", "#4a1220", "#173a3c", "#1d2748", "#3b2a4d"), tie=(.06, .06, .068), garter=True):
    p = person("Business_Male_04", head)
    p.drop(p.on(15))
    collar_band(p, (1020, 1830, 1190, 1880), 1.509, bottom=.05)
    sh = Sheet(p)
    vest = sh.on(6, 9, 10, 14, 18, 19, 22, 23)
    shirt = sh.on(4, 5, 11, 12, 13, 20, 21, 24, 25, 110)
    legs = sh.on(2, 3)
    calm(sh, vest, 3)
    front = sh.on(9, 10)
    sh.recolour(vest, waistcoat, .8, .16)
    back = sh.on(6)
    sh.sp[back] = .5
    sh.col[front] *= (1 + .10 * noise(sh.shape, 1, 4) + .05 * np.sin((sh.x + sh.z) * 2 * np.pi / .0032))[front][:, None]
    # buttons again, small and dark
    P = p.P[np.unique(p.F[p.on(9)])]
    zs = [1.262, 1.208, 1.150, 1.090, 1.030]
    whiten(sh, shirt, depth=.5, crease=.85)
    calm(sh, legs, 9)
    wool(sh, legs, (.085, .087, .095))
    sh.smooth_normal(legs.astype(np.float32), .55)
    belt = legs & (sh.z > 1.0)
    shoes = sh.on(7, 8)
    sh.recolour(shoes, (.06, .06, .065), .8, .85)
    if garter:
        garters(p, sh, sh.on(4, 5))
    bow_tie(p, sh, (0, 0, 1.491), (560, 1885, 860, 1990), width=.108, high=.047, colour=tie, bend=5)
    sh.mask[vest, 0] = 1
    p.info.update(tags=["staff:dealer", "staff:server"], one={"name": "waistcoat", "also": list(also), "depth": .9}, two=None, costume="dealer")
    return p


@costume(("Dealer_Male_01",), ("Dealer_Male_02", "Business_Male_02"), ("Dealer_Male_03", "Business_Male_06"), ("Dealer_Male_04", "Business_Male_05"))
def _dealer(head=None):
    return dealer_man(head)


def hem_down(p, edges, hem, radius, clear=.007, rows=3, run=.5):
    """a cloth that ends in a level edge goes on down to hem(angle), over what is worn below. radius(angle, z) = outside of that"""
    first = len(p.F)
    P, F, UV, W, N, at = [], [], [], [], [], {}
    L = []
    lab = np.where(p.L == p.L[edges[0][0]])[0]
    mid, zm = p.UV[lab].mean(1), p.P[p.F[lab]][:, :, 2].mean(1)
    down = {}
    for t, a, b in edges:                                # which way the sheet runs there
        k = np.argsort(np.linalg.norm(mid - p.UV[t].mean(0), axis=1))[:40]
        down[t] = np.sign(np.polyfit(zm[k], mid[k, 1], 1)[0])
    for t, a, b in edges:
        ids = []
        for c in (a, b):
            v = p.F[t][c]
            o = p.P[v]
            q = (int(v), round(float(p.UV[t][c][0]), 5), round(float(p.UV[t][c][1]), 5))
            if q not in at:
                at[q] = len(P)
                ang = np.arctan2(o[0], -(o[1] - .02))
                k = np.array([0, down[t] * run])
                h = hem(ang)
                r0 = np.hypot(o[0], o[1] - .02)
                for r in range(rows + 1):
                    s = r / rows
                    z = o[2] + (h - o[2]) * s
                    rr = max(radius(ang, z) + clear, r0 * (1 - s * .5) + (radius(ang, z) + clear) * s * .5) if r else r0
                    P.append([np.sin(ang) * rr, .02 - np.cos(ang) * rr, z])
                    UV.append(p.UV[t][c] + k * (z - o[2])); W.append(p.W[v])
            ids.append(at[q])
        i, j = ids
        for r in range(rows):
            F += [(i + r, i + r + 1, j + r), (j + r, i + r + 1, j + r + 1)]
        L.append(ids)
    P, F, W = np.array(P), np.array(F), np.array(W)
    n = len(P)
    # the edge turned in
    low = [(i + rows, j + rows) for i, j in L]
    cx = np.array([0, .02, 0])
    Q = P.copy(); Q[:, :2] = cx[:2] + (Q[:, :2] - cx[:2]) * (1 - clear / .16)
    F2 = [t for i, j in low for t in ((i, i + n, j), (j, i + n, j + n))]
    N = corner_normals(P, F)
    N2 = np.tile([0, 0, -1.0], (len(F2), 3, 1))
    uv = np.array(UV)
    F2 = np.array(F2)
    lab = p.L[edges[0][0]]
    p.add(P, F, uv[F], W, 0, N, label=lab)
    p.add(np.r_[P, Q], F2, np.r_[uv, uv][F2], np.r_[W, W], 0, N2, label=lab)
    return np.arange(first, len(p.F))


def girth(p, faces, cy=.02):
    """outside of some triangles as a function (angle from the front, height)"""
    q = p.P[np.unique(p.F[faces])]
    tri = p.P[p.F[faces]]
    q = np.r_[q, tri.mean(1), (tri[:, 0] + tri[:, 1]) / 2, (tri[:, 1] + tri[:, 2]) / 2]
    ang, rad = np.arctan2(q[:, 0], -(q[:, 1] - cy)), np.hypot(q[:, 0], q[:, 1] - cy)

    def f(a, z):
        d = np.abs((ang - a + np.pi) % (2 * np.pi) - np.pi)
        k = (d < .22) & (np.abs(q[:, 2] - z) < .022)
        return rad[k].max() if k.any() else 0.0
    return f


def soften(p, faces, steps=6, keep_edge=True):
    """irons a cloth: its points drawn to the middle of their neighbours (never inwards by more than a little)"""
    F = p.F[faces]
    _, idx = np.unique(np.round(p.P * 50000).astype(np.int64), axis=0, return_inverse=True)
    idx = idx.ravel(); n = idx.max() + 1
    Q = np.zeros((n, 3)); Q[idx] = p.P
    e = np.unique(np.sort(np.concatenate([idx[F][:, [0, 1]], idx[F][:, [1, 2]], idx[F][:, [2, 0]]]), 1), axis=0)
    edge = np.zeros(n, bool)
    if keep_edge:
        for t, a, b in p.open_edges(faces).values():
            edge[idx[p.F[t][a]]] = edge[idx[p.F[t][b]]] = True
    g = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr()
    deg = np.maximum(np.asarray(g.sum(1)).ravel(), 1)
    mine = np.zeros(n, bool); mine[idx[F]] = True
    for _ in range(steps):
        A = g @ Q / deg[:, None]
        k = mine & ~edge
        Q[k] = Q[k] * .5 + A[k] * .5
    u = np.unique(F)
    p.P[u] = Q[idx[u]]


def dealer_woman(head=None, waistcoat=(.085, .085, .095), also=("#141416", "#4a1220", "#173a3c", "#1d2748", "#3b2a4d"), tie=(.06, .06, .068)):
    p = person("Pilot_Female_01", head)
    if not head:
        p.lengthen_neck()
    p.drop(p.on(10, 11))
    p.patch_holes(p.on(0))
    collar_band(p, (625, 1510, 725, 1560), 1.452, slope=1.1, bottom=.075)
    P = p.P
    ax, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]
    f = p.split(p.on(0), .2 - ax)
    f = p.split(f, lambda P: P[:, 2] - 1.054)

    def neck(P):
        ax, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]
        v = ax - np.maximum(z - 1.235, 0) * .37
        b = (np.hypot(ax / .080, (z - 1.478) / .040) - 1) * .06
        t = ss(.0, .05, y)
        return v * (1 - t) + b * t
    f = p.split(f, neck)
    f = p.split(f, lambda P: np.hypot(np.abs(P[:, 0]) - .213, (P[:, 2] - 1.362) / 1.02) - .098)
    p.L[f] = 200
    p.inset(f)
    rim = p.raise_(f, .0065, tuck=.002, leave=lambda q: q[2] < 1.0545)
    loop = p.left
    soften(p, f, 5)
    rad = girth(p, p.on(3, 4))

    def hem(a):
        x = abs(np.sin(a)) * .13 if abs(a) < 1.4 else .2
        return float(np.interp(x, [0, .012, .05, .13, .2], [.985, .962, .948, .968, .974]))
    belt = 1.054                                         # the waist widens softly towards what it has to go over
    u = np.unique(p.F[f]); q = p.P[u]
    ang, r = np.arctan2(q[:, 0], -(q[:, 1] - .02)), np.hypot(q[:, 0], q[:, 1] - .02)
    want = np.array([rad(a, 1.035) for a in ang]) + .009
    k = ss(1.150, belt, q[:, 2]) * np.maximum(want - r, 0) / r
    p.P[u, :2] += (q[:, :2] - [0, .02]) * k[:, None]
    low = hem_down(p, loop, hem, rad, .010)
    z = p.P[p.F][:, :, 2]; ax = np.abs(p.P[p.F][:, :, 0])
    hidden = (np.isin(p.L, (3, 4)) & (z > .992).all(1)) | ((p.L == 0) & (z < 1.0545).all(1) & (ax < .22).all(1))
    low = low - np.cumsum(hidden)[low]; f = f - np.cumsum(hidden)[f]
    p.drop(np.where(hidden)[0])
    p.L[low] = 200
    allv = np.r_[f, low]
    soften(p, allv[:len(allv) - len(loop) * 2], 3)
    p.N[allv] = corner_normals(p.P, p.F[allv]) if True else p.N[allv]
    flat = low[len(low) - len(loop) * 2:]
    p.N[flat] = [0, 0, -1]
    sh = Sheet(p)
    vest = sh.on(200)
    shirt = sh.on(0, 5, 110)
    calm(sh, sh.on(0) & (sh.z > 1.36) & (np.abs(sh.x) > .07) & (np.abs(sh.x) < .22), 14)
    whiten(sh, shirt, depth=.45)
    base = np.float32(waistcoat)
    front = sh.y < .02
    tone = base * (1 + .08 * noise(sh.shape, 40, 2) + .07 * noise(sh.shape, 1, 4))[..., None]
    sh.col[vest] = np.clip(tone, 0, 1)[vest]
    sh.sp[vest] = np.where(front, .16, .5)[vest][:, None]
    sh.smooth_normal(vest.astype(np.float32), .0)
    # darts, seams, welts, the front edge, buttons
    ax = np.abs(sh.x); zz = sh.z
    seam = lambda d, w=.0011: np.exp(-(d / w) ** 2)
    d1 = ax - (.062 + .02 * ss(1.12, 1.27, zz) + .012 * ss(1.10, .97, zz))
    h = -1.4 * seam(d1) * front
    edge = sh.x + .012
    h += 2.2 * ss(-.0012, .0012, edge) * front * ss(1.236, 1.222, zz)
    h += -.5 * seam(edge - .005, .0007) * front
    for s in (-1, 1):
        d = zz - 1.078 - (sh.x * s - .085) * .16
        k = front * ss(.036, .034, np.abs(sh.x * s - .088))
        h += k * (1.6 * seam(d, .0045) - 2.0 * seam(d - .006, .0008) - 1.2 * seam(d + .0065, .0008))
    waist = np.exp(-((zz - 1.11) / .05) ** 2)
    h += waist * noise(sh.shape, 34, 8) * 1.6 + noise(sh.shape, 90, 9) * 2.5
    h = spread(np.where(vest, h, 0), vest)
    sh.nm[:] = relief(sh.nm, h.astype(np.float32), vest.astype(np.float32), 1)
    sh.col[:] *= (1 - .35 * np.clip(-h / 2, 0, 1) * vest)[..., None]
    for zb in (1.215, 1.163, 1.111, 1.059, 1.010):
        button(sh, vest & front, -.002, zb, .0055)
    legs = sh.on(3, 4)
    calm(sh, legs, 9)
    wool(sh, legs, (.085, .087, .095))
    sh.smooth_normal(legs.astype(np.float32), .7)
    sh.recolour(sh.on(6, 7), (.06, .06, .065), .8, .8)
    garters(p, sh, sh.on(0), at=.62)
    bow_tie(p, sh, (0, 0, 1.428), (770, 1640, 1010, 1730) if False else (30, 1090, 330, 1195), width=.098, high=.043, colour=tie, bend=5)
    sh.mask[vest, 0] = 1
    p.info.update(tags=["staff:dealer", "staff:server"], one={"name": "waistcoat", "also": list(also), "depth": .9}, two=None, costume="dealer")
    return p


@costume(("Dealer_Female_01", None), ("Dealer_Female_02", "Business_Female_01"), ("Dealer_Female_03", "Female_Adult_05"))
def _dealer_f(head=None):
    return dealer_woman(head)


# ------------------------------------------------------------------ (3) gowns, cocktail dresses
def erase(p, box):
    """paints drawings on skin out (box in dots of 2048): the skin round it grows over them"""
    import cv2
    x0, y0, x1, y1 = box
    pad = 40
    for k in ("body_color", "body_normal", "body_specular"):
        a = p.pic[k][y0 - pad:y1 + pad, x0 - pad:x1 + pad]
        m = np.zeros(a.shape[:2], np.uint8); m[pad:-pad, pad:-pad] = 255
        s = cv2.resize((np.clip(a, 0, 1) * 255).astype(np.uint8), None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA)
        q = cv2.inpaint(s, cv2.dilate(cv2.resize(m, s.shape[1::-1], interpolation=cv2.INTER_NEAREST), np.ones((3, 3))), 5, cv2.INPAINT_TELEA)
        q = cv2.GaussianBlur(cv2.resize(q, a.shape[1::-1], interpolation=cv2.INTER_CUBIC), (0, 0), 4).astype(np.float32) / 255
        n = noise(a.shape[:2], 2, 5)[..., None] * (.008 if k == "body_color" else .0)
        w = ndi.gaussian_filter((m > 0).astype(np.float32), 5)[..., None]
        a[:] = a * (1 - w) + (q + n) * w


def throat(q):
    """middle colour of the neck of a character's own head sheet"""
    face, pos, _ = q.maps(1, 512)
    a = q.pic["head_color"]
    a = a[::a.shape[0] // 512, ::a.shape[0] // 512, :3]
    zc = q.head["Bip01 Neck"][2]
    m = (face >= 0) & (np.abs(pos[..., 2] - zc) < .03) & (pos[..., 1] < .03)
    return np.median(a[m], 0)


def swap_face(base, head):
    """like person(), for clothes that show skin: hands stay, all skin of the body takes the tone of the new neck"""
    q = Person(head) if head and head != base else None
    p = Person(base)
    if q:
        k = (throat(q) / throat(p)) ** 1.0
        p.graft_head(q, hands=False)
        p.lengthen_neck(down=.02, out=1.0)
        p.skin_tone = k
    else:
        p.skin_tone = None
    return p


def tone_skin(p, sh, m):
    if p.skin_tone is not None:
        sh.col[m] = np.clip(sh.col[m] * np.float32(p.skin_tone), 0, 1)


def cut_at(p, faces, z):
    """takes away what hangs below a height, straight"""
    up = p.split(faces, lambda P: P[:, 2] - z)
    k = np.zeros(len(p.F), bool); k[np.isin(p.L, np.unique(p.L[up]))] = True
    k[up] = False
    k &= (p.P[p.F][:, :, 2] <= z + 1e-5).all(1)
    p.drop(np.where(k)[0])


def cloth(sh, m, colour, spec, kind="satin", keep=.8, dots=5):
    """evening cloth over what was painted: folds stay as relief and shade, pattern goes"""
    calm(sh, m, dots)
    sh.recolour(m, colour, .8, spec)
    if kind == "velvet":
        rim = np.clip(1 - np.abs(sh.nor[..., 1]), 0, 1)
        sh.col[m] *= (1 + .25 * rim + .10 * noise(sh.shape, 24, 6))[m][:, None]
        sh.sp[m] *= np.clip(1 + .5 * noise(sh.shape, 30, 7), .3, 1.7)[m][:, None]
    sh.smooth_normal(m.astype(np.float32), keep)


def ring_of(p, labels, z):
    f = p.on(*labels)
    g = girth(p, f)
    A = np.linspace(-np.pi, np.pi, 73)
    T = {}

    def r(a, h):
        k = round(h, 3)
        if k not in T:
            v = np.array([g(t, h) for t in A]); v[v == 0] = np.nan
            v = np.interp(A, A[~np.isnan(v)], v[~np.isnan(v)])
            v = np.r_[v[:-1], v[:-1], v[:-1]]
            T[k] = ndi.gaussian_filter1d(v, 1.2)[72:145]
        return float(np.interp((a + np.pi) % (2 * np.pi) - np.pi, A, T[k]))
    return r


def gown_long_sleeve(head=None, colour=(.30, .035, .07), kind="velvet", also=("#4a0f1c", "#10233f", "#0f3b2e", "#17161a", "#3a1747")):
    """floor length, long sleeves, V neck"""
    p = swap_face("Female_Adult_11", head)
    for k in range(7, 60):
        if k not in (9, 10, 13, 16, 17, 25, 26, 30, 33, 34):   # the belt with all its studs
            p.drop(p.on(k))
    zw = 1.10
    cut_at(p, p.on(0), zw)
    r = ring_of(p, (0,), zw + .01)
    legs = p.on(3, 4, 5, 6, 9, 10)
    G = gowns.simulate(p, legs, lambda a: (r(a, zw + .012) - .002, zw), 1.075, .235, 13, seed=4, back=1.25)
    G[..., 2] = np.maximum(G[..., 2], .022)
    p.drop(p.on(3, 4))
    sh = Sheet(p)
    m = sh.on(0)
    cloth(sh, m, colour, .22, kind, .55, 6)
    gowns.skirt(p, G, [(690, 1515, 1364, 2030), (690, 30, 1364, 560)], colour=colour, spec=.22, cloth=kind)
    gowns.sash(p, {"r": r, "z": zw + .006, "on": (0,)}, (20, 600, 640, 640), high=.034, colour=np.float32(colour) * .9, spec=.72)
    sh = Sheet(p)
    tone_skin(p, sh, sh.on(1, 2, 13))
    sh.recolour(sh.on(5, 6, 9, 10, 16, 17, 25, 26, 33, 34), (.07, .06, .065), .7, .7)
    sh.mask[sh.on(0, 300, 310), 0] = 1
    p.info.update(tags=["gown", "evening", "guest"], one={"name": "gown", "also": list(also), "depth": .9}, two=None, costume="gown")
    return p


@costume(("Gown_01",), ("Gown_02", "Female_Adult_15", (.05, .10, .22)))
def _gown(head=None, colour=(.30, .035, .07)):
    return gown_long_sleeve(head, colour)


if __name__ == "__main__":
    out = sys.argv[1]
    for i in sys.argv[2:] or list(COSTUMES):
        f, a = COSTUMES[i]
        p = f(*a)
        p.write(out, i)
        print("costume", i, len(p.P), "points", len(p.F), "triangles")
