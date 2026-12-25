"""Clothes the library lacks, made on its characters.

  ROCKETBOX=<library> python rb_costumes.py <out> [ids ...]

Every costume becomes one more character in <out>/<Id>/ : <Id>.blend, Textures/, <Id>.json (see rb_tailor.Person.write).
"""
import sys
from rb_tailor import *

from scipy.spatial import cKDTree

import rb_gowns as gowns
import rb_prints as prints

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
        z = p.head["Bip01 Neck"][2] - (.012 if p.info["sex"] == "m" else .10)
        i = np.where(p.M == 1)[0]                        # skin that an open collar had shown
        up = p.split(i, lambda P: P[:, 2] - z)
        k = p.M == 1; k[up] = False
        p.drop(np.where(k)[0])
        p.lengthen_neck(out=1.05)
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
    for front in (.0, .015, .03):                        # some throats lie further back
        ok = (P0[:, 1] < front) & (np.abs(P0[:, 0]) < wide + .02)
        near = i[ok[p.F[i]].all(1)]
        z = P0[p.F[near]][:, :, 2]
        if ((z > top - bottom).any(1) & (z < top).any(1)).sum() > 12:
            break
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


def bow_tie(p, sh, centre, rect, width=.118, high=.054, colour=(.045, .045, .05), like=None, tilt=.03, bend=6.0, cloth="satin", lean=False):
    """a tied bow: two wings, the tails behind them, the knot. rect = free place on the sheet (x0, y0, x1, y1 in dots of 2048)"""
    c = np.asarray(centre, float)
    ca_, sa_ = 1.0, 0.0
    if lean:                                             # an open collar: the bow lies back on the slope of the shirt and does not hang in front of it
        q = p.P[np.unique(p.F[p.M == 0])]
        q = q[(np.abs(q[:, 2] - c[2]) < .034) & (q[:, 1] < -.02) & (np.abs(q[:, 0]) < width * .55)]
        mid = q[np.abs(q[:, 0]) < .026]
        cells = [mid[np.abs(mid[:, 2] - z) < .010] for z in np.linspace(c[2] - .026, c[2] + .026, 6)]
        pts = np.array([k[k[:, 1].argmin()] for k in cells if len(k)])
        slope = np.clip(np.polyfit(pts[:, 2], pts[:, 1], 1)[0], 0, 1.0)
        a = np.arctan(slope); ca_, sa_ = np.cos(a), np.sin(a)
        ly = q[:, 1] * ca_ - (q[:, 2] - c[2]) * sa_       # how far back a point lies, seen square to the slope
        lz = (q[:, 2] - c[2]) * ca_
        near = np.abs(lz) < high * .5
        q, ly = q[near], ly[near]
        front = ly[np.abs(q[:, 0]) < .02].min() - .0085
        far = np.abs(q[:, 0]) > .02
        bend = min(bend, ((ly[far] - .0085 - front) / q[far, 0] ** 2).min())
        c[1] = front / ca_
    elif c[1] == 0:                                        # as near to the collar as it goes: in front of everything that is there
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
            P.append((c[0] + x, c[1] + y * ca_ + z * sa_, c[2] + z * ca_ - y * sa_))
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
    p.info.update(tags=["tux", "evening", "staff:maitre", "guest"], tint=[], costume="tuxedo")
    return p


@costume(("Tuxedo_Male_01", "Business_Male_03"), ("Tuxedo_Male_02", "Business_Male_05"), ("Tuxedo_Male_03", "Business_Male_03", "Business_Male_01"),
         ("Tuxedo_Male_04", "Business_Male_03", "Male_Adult_05"))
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


def dealer_man(head=None, waistcoat=(.085, .085, .095), also=("#141416", "#4a1220", "#173a3c", "#1d2748", "#3b2a4d"), tie=(.06, .06, .068), garter=True, house=False):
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
    if garter and not house:
        garters(p, sh, sh.on(4, 5))
    if not house:
        bow_tie(p, sh, (0, 0, 1.491), (560, 1885, 860, 1990), width=.108, high=.047, colour=tie, bend=5)
    sh.mask[vest, 0] = 1
    p.info.update(tags=["staff:housekeeper"] if house else ["staff:dealer", "staff:server"], one={"name": "waistcoat", "also": list(also), "depth": .9}, two=None, costume="housekeeper" if house else "dealer")
    return p


@costume(("Dealer_Male_01",), ("Dealer_Male_02", "Business_Male_02"), ("Dealer_Male_03", "Male_Adult_12"), ("Dealer_Male_04", "Male_Adult_07"),
         ("Dealer_Male_05", "Male_Adult_03"), ("Dealer_Male_06", "Male_Adult_13"))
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


def dealer_woman(head=None, waistcoat=(.085, .085, .095), also=("#141416", "#4a1220", "#173a3c", "#1d2748", "#3b2a4d"), tie=(.06, .06, .068), house=False):
    """house: the same without bow and garters, for the housekeeping"""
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
    arm = [i for i, b in enumerate(p.bones) if any(k in b for k in ("UpperArm", "Forearm", "UpArm"))]
    f = p.split(f, .30 - p.W[:, arm].sum(1))             # and never onto the sleeve: there it stood out in points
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
    tone = base * (1 + (.02 if house else .08) * noise(sh.shape, 40, 2) + .07 * noise(sh.shape, 1, 4))[..., None]
    sh.col[vest] = np.clip(tone, 0, 1)[vest]
    sh.sp[vest] = np.where(front | house, .14, .5)[vest][:, None]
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
    fine = h - ndi.gaussian_filter(h, 7)                 # broad folds are for the light alone: painted they look like stains
    sh.col[:] *= (1 - .35 * np.clip(-(fine if house else h) / 2, 0, 1) * vest)[..., None]
    for zb in (1.215, 1.163, 1.111, 1.059, 1.010):
        button(sh, vest & front, -.002, zb, .0055)
    legs = sh.on(3, 4)
    calm(sh, legs, 9)
    wool(sh, legs, (.085, .087, .095))
    sh.smooth_normal(legs.astype(np.float32), .7)
    sh.recolour(sh.on(6, 7), (.06, .06, .065), .8, .8)
    if not house:
        garters(p, sh, sh.on(0), at=.62)
        bow_tie(p, sh, (0, 0, 1.428), (30, 1090, 330, 1195), width=.098, high=.043, colour=tie, bend=5, lean=True)
    sh.mask[vest, 0] = 1
    p.info.update(tags=["staff:housekeeper"] if house else ["staff:dealer", "staff:server"], one={"name": "waistcoat", "also": list(also), "depth": .9}, two=None,
                  costume="housekeeper" if house else "dealer")
    return p


@costume(("Dealer_Female_01", None), ("Dealer_Female_02", "Business_Female_01"), ("Dealer_Female_03", "Female_Adult_05"),
         ("Dealer_Female_04", "Female_Adult_01"), ("Dealer_Female_05", "Female_Adult_13"), ("Dealer_Female_06", "Female_Adult_08"), ("Dealer_Female_07", "Female_Adult_09"),
         ("Dealer_Female_08", "Business_Female_03"), ("Dealer_Female_09", "Female_Adult_02"), ("Dealer_Female_11", "Female_Party_02"))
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
    """like person(), for clothes that show skin: hands stay, all skin of the body takes the tone of the new neck.
    Some heads end higher at the sides of the neck: what they lack comes from the old one. All heads lie the same way on their
    sheets, so the paint of the two throats fades into one another and no line is left"""
    q = Person(head) if head and head != base else None
    old = Person(base) if q else None                    # the one to be kept is read last: reading empties the scene
    p = Person(base)
    if q:
        k = (throat(q) / throat(p)) ** 1.0
        p.graft_head(q, hands=False)
        zn = p.head["Bip01 Neck"][2]
        size = p.pic["head_color"].shape[0]
        face, pos, _ = old.maps(1, size)
        c = ndi.zoom(old.pic["head_color"][..., :3], (size / old.pic["head_color"].shape[0],) * 2 + (1,), order=1)
        skin = (face >= 0) & (c[..., 0] - c[..., 2] > .10) & (lum(c) > .22)
        his = np.where(old.M == 1)[0]
        count = np.bincount(face[skin], minlength=len(old.F)) / np.maximum(np.bincount(face[face >= 0], minlength=len(old.F)), 1)
        mine = np.where(p.M == 1)[0]
        tree = cKDTree(p.P[p.F[mine]].mean(1))
        m = old.P[old.F[his]].mean(1)
        c0 = p.P[p.F[mine]].reshape(-1, 3)
        c0 = c0[(c0[:, 2] < zn + .08) & (np.hypot(c0[:, 0], c0[:, 1] - .02) < .12)]
        turn = lambda v: np.arctan2(v[:, 0], -(v[:, 1] - .02))
        ends = np.array([c0[np.abs(np.angle(np.exp(1j * (turn(c0) - a)))) < .16, 2].min(initial=zn + .03) if abs(a) > 2.2 else 9 for a in turn(m)])
        # at the nape only below where the new neck ends: two necks in one another tear
        miss = his[(m[:, 2] < np.minimum(zn + .03, ends + .004)) & (tree.query(m)[0] > .002) & (count[his] > .5)]
        new = np.zeros(len(old.F), bool); new[miss] = True
        on = face >= 0
        w = np.where(on, ss(zn + .078, zn + .030, pos[..., 2] + .020 * ss(.02, .05, pos[..., 1])), 0)
        w = np.where(on & new[np.maximum(face, 0)], 1, w).astype(np.float32)
        fq, pq, _ = p.maps(1, size)
        wide = np.hypot(pq[..., 0], pq[..., 1] - .02) > .092
        hair = (fq >= 0) & ((pq[..., 2] > zn + .085) | (wide & (pq[..., 2] > zn + .035) & (pq[..., 1] > -.02))
                            | (np.hypot(pq[..., 0], pq[..., 1] - .02) > .116) & (pq[..., 1] > .02))
        hair = ndi.binary_dilation(hair, iterations=3)
        far, (oy, ox) = ndi.distance_transform_edt(~on, return_indices=True)       # a little over the border of the pieces
        w = np.where(on, w, np.where(far < 9, w[oy, ox], 0))
        w = np.where(hair, 0, w)[..., None]                                        # places on the sheet that his hair needs
        clean = ndi.binary_erosion(skin, iterations=2).astype(np.float32)
        for n in ("color", "normal", "specular"):
            a = old.pic["head_" + n][..., :3]
            a = ndi.zoom(a, (size / a.shape[0],) * 2 + (1,), order=1) if a.shape[0] != size else a
            if n == "color":
                a = np.clip(a * np.float32(k), 0, 1)
                nape = clean * (pos[..., 1] > .02) * (pos[..., 2] < zn + .10)      # the shade of the old one's long hair
                if nape.sum() > 500:
                    slow = np.dstack([ndi.gaussian_filter(a[..., c] * nape, 22) for c in range(3)]) / np.maximum(ndi.gaussian_filter(nape, 22), 1e-3)[..., None]
                    goal = throat(p)
                    a = np.where(nape[..., None] > 0, np.clip(a * np.clip(goal / np.maximum(slow, .05), .8, 1.9) ** .85, 0, 1), a)
            # hair, chains and collars of the old one are filled with the skin around them
            fill, sure = a * clean[..., None], clean
            soft_ = np.zeros_like(a); got = np.zeros_like(clean)
            for sg in (6, 20, 60):
                q1, q2 = ndi.gaussian_filter(fill, (sg, sg, 0)), ndi.gaussian_filter(sure, sg)
                m2 = (got < .5) & (q2 > .02)
                soft_[m2] = (q1 / np.maximum(q2, 1e-6)[..., None])[m2]; got[m2] = 1
            a = a * clean[..., None] + soft_ * (1 - clean[..., None])
            # the nape under her long hair is full of painted strands: even skin with a trace of grain instead
            bare = ss(.015, .045, pos[..., 1]) * ss(zn + .13, zn + .10, pos[..., 2]) * on
            bare = bare[..., None]
            if n == "color":
                sure = clean * (lum(a) > np.median(lum(a)[(bare[..., 0] > .5) & (clean > .5)]) * .93) * (bare[..., 0] > .02)
                even = ndi.gaussian_filter(a * sure[..., None], (18, 18, 0)) / np.maximum(ndi.gaussian_filter(sure, 18), 1e-3)[..., None]
                even = np.where(ndi.gaussian_filter(sure, 18)[..., None] > .02, even, throat(p)) * (1 + .018 * noise(sure.shape, 2, 5) + .02 * noise(sure.shape, 9, 6))[..., None]
            else:
                even = np.broadcast_to(np.float32([.5, .5, 1]), a.shape) if n == "normal" else ndi.gaussian_filter(a, (18, 18, 0))
            a = a * (1 - bare) + even * bare
            got = np.maximum(got, bare[..., 0] > .5)
            t = p.pic["head_" + n]
            if t.shape[0] != size:
                t = p.pic["head_" + n] = ndi.zoom(t, (size / t.shape[0],) * 2 + (1,), order=1)
            t[..., :3] = t[..., :3] * (1 - w * got[..., None]) + a * w * got[..., None]
        # a triangle of the throat that lies where the other one keeps an earring takes its place from the other half of the sheet
        if len(miss):
            taken = np.bincount(face[on & hair], minlength=len(old.F))
            for t in miss[taken[miss] > 0]:
                flip = old.UV[t] * np.float32([-1, 1]) + np.float32([1, 0])
                x, y = (flip.mean(0) * size).astype(int)
                y = size - 1 - y
                if 0 <= x < size and 0 <= y < size and on[y, x] and not hair[y, x]:
                    old.UV[t] = flip
        if len(miss):
            u, inv = np.unique(old.F[miss], return_inverse=True)
            p.add(old.P[u], inv.reshape(-1, 3), old.UV[miss], old.W[u], 1, old.N[miss], label=510)
        # her whole old throat a little deeper: where the two meshes do not meet to the hair, skin lies behind and not the dark
        back = np.abs(turn(m)) > 2.0
        tight = (np.abs(turn(m)) > 1.5) & (np.hypot(m[:, 0], m[:, 1] - .02) < .09) & (m[:, 2] < zn + .08)
        under = his[((m[:, 2] < zn + np.where(back, .06, .02)) & (count[his] > np.where(back, .15, .5)) | tight & (count[his] > .05)) & (np.hypot(m[:, 0], m[:, 1] - .02) < .16)]
        if len(under):
            u, inv = np.unique(old.F[under], return_inverse=True)
            n = np.zeros((len(u), 3)); np.add.at(n, inv.ravel(), old.N[under].reshape(-1, 3))
            deep = (old.P[u] - unit(n) * .0022, inv.reshape(-1, 3), old.UV[under], old.W[u], 1, old.N[under])
        # the borders of the two differ by a millimetre or two: his is laid onto the body's
        rim = lambda i: np.unique([p.F[t][c] for t, a, b in p.open_edges(i).values() for c in (a, b)])
        i = np.where(p.M == 1)[0]
        mine, body = rim(i), rim(np.where(p.M == 0)[0])
        mine = mine[p.P[mine][:, 2] < zn + .05]
        d, j = cKDTree(p.P[body]).query(p.P[mine])
        near = d < .010
        p.P[mine[near]] = p.P[body[j[near]]]; p.W[mine[near]] = p.W[body[j[near]]]
        if len(under):
            p.add(*deep, label=511)
        p.skin_tone = k
    else:
        p.skin_tone = None
    return p


def tone_skin(p, sh, m):
    if p.skin_tone is not None:
        sh.col[m] = np.clip(sh.col[m] * np.float32(p.skin_tone), 0, 1)


def cut_at(p, faces, z):
    """takes away what hangs below a height, straight"""
    faces = np.asarray(faces)
    lab = np.unique(p.L[faces])
    faces = faces[(np.abs(p.P[p.F[faces]][:, :, 0]) < .23).all(1)]      # not the arms
    up = p.split(faces, lambda P: P[:, 2] - z)
    q = p.P[p.F]
    k = np.isin(p.L, lab) & (q[:, :, 2] <= z + 1e-5).all(1) & (np.abs(q[:, :, 0]) < .23).all(1)
    p.drop(np.where(k)[0])


def cloth(sh, m, colour, spec, kind="satin", keep=.8, dots=5):
    """evening cloth over what was painted: folds stay as relief and shade, pattern goes"""
    calm(sh, m, dots)
    sh.recolour(m, colour, .3 if kind == "velvet" else .8, spec)
    if kind == "velvet":
        rim = np.clip(1 - np.abs(sh.nor[..., 1]), 0, 1)
        sh.col[m] *= (1 + .25 * rim + .04 * noise(sh.shape, 24, 6))[m][:, None]
        sh.sp[m] *= np.clip(1 + .5 * noise(sh.shape, 30, 7), .3, 1.7)[m][:, None]
    sh.smooth_normal(m.astype(np.float32), keep)


def fine_gathers(sh, all_, body, low):
    """the elastic of the summer top looks like crumpled leather in one plain cloth: its puckers go, what stays is the slow
    swell of the bodice, and soft narrow folds that fall from the seam under the bust and fade out"""
    w = all_.astype(np.float32)
    gx, gy = slopes(sh.nm)
    f = lambda a, s: ndi.gaussian_filter(a * w, s) / np.maximum(ndi.gaussian_filter(w, s), 1e-3)
    sh.nm[all_] = from_slopes(f(gx, 14) * .55, f(gy, 14) * .55).astype(np.float32)[all_]
    a = np.arctan2(sh.x, -(sh.y - .02))
    wander = .35 * np.sin(3 * a + 1.3) + .25 * np.sin(7 * a + .4)
    amp = body * ss(1.262, 1.235, sh.z) * (.45 + .55 * ss(low, 1.20, sh.z)) * (.7 + .3 * np.sin(11 * a + 2))
    fold = np.sin(46 * a + 4 * wander) * .7 + np.sin(71 * a + 6 * wander) * .3
    h = spread(np.where(all_, amp * fold * 1.0, 0).astype(np.float32), all_)
    sh.nm[:] = relief(sh.nm, ndi.gaussian_filter(h, 1.5), w, 1.0)
    sh.col[all_] *= (1 + .02 * amp * fold)[all_][:, None]


def ring_of(p, labels, z):
    f = p.on(*labels)
    g = girth(p, f[(np.abs(p.P[p.F[f]][:, :, 0]) < .23).all(1)])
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
    G = gowns.simulate(p, legs, lambda a: (r(a, zw + .012) - .002, zw), 1.075, .25, 9, seed=4, back=1.25, waves=.042, stiff=1.2)
    G[..., 2] = np.maximum(G[..., 2], .022)
    p.drop(p.on(3, 4, 9, 10))
    f = p.on(5, 6)                                       # of the boots only what the hem may show
    p.drop(f[p.P[p.F[f]][:, :, 2].min(1) > .20])
    sh = Sheet(p)
    m = sh.on(0)
    cloth(sh, m, colour, .10, kind, .18, 12)
    gowns.skirt(p, G, [(690, 1515, 1364, 2030), (690, 30, 1364, 560)], colour=colour, spec=.10, cloth=kind, on=(0,))
    gowns.sash(p, {"r": r, "z": zw + .006, "on": (0,)}, (20, 600, 640, 640), high=.034, colour=np.float32(colour) * .9, spec=.42)
    sh = Sheet(p)
    if head:                                             # her pendant lay on the chest
        m = sh.on(13) & (np.abs(sh.x) < .02) & (np.abs(sh.z - 1.348) < .03)
        w = ndi.gaussian_filter(m.astype(np.float32), 4)[..., None]
        rest = (sh.on(13) & ~m).astype(np.float32)
        sh.col[:] = sh.col * (1 - w) + ndi.gaussian_filter(sh.col * rest[..., None], (16, 16, 0)) / np.maximum(ndi.gaussian_filter(rest, 16), 1e-3)[..., None] * w
    tone_skin(p, sh, sh.on(1, 2, 13))
    sh.recolour(sh.on(5, 6, 9, 10, 16, 17, 25, 26, 33, 34), (.07, .06, .065), .7, .7)
    sh.mask[sh.on(0, 300, 310), 0] = 1
    p.info.update(tags=["gown", "evening", "guest"], one={"name": "gown", "also": list(also), "depth": .9}, two=None, costume="gown")
    return p


@costume(("Gown_01",), ("Gown_02", "Business_Female_01", (.05, .10, .22)))
def _gown(head=None, colour=(.30, .035, .07)):
    return gown_long_sleeve(head, colour)


def bare_legs(p, rects, zmax):
    """legs and open shoes of Female_Party_02 for characters that came in trousers; rects: foot left, foot right, leg left, leg right on this sheet"""
    q = Person("Female_Party_02")
    x = q.P[q.F][:, :, 0].mean(1)
    z = q.P[q.F][:, :, 2]
    body = q.M == 0
    feet = body & (z.max(1) < .175) & ~np.isin(q.L, (7, 8))
    legs = np.isin(q.L, (7, 8)) & (z.min(1) < zmax)
    # under the skirt the leg is a little thinner, so that no step pushes it through the cloth
    u = np.unique(q.F[legs])
    v = q.P[u]
    for sd in (-1, 1):
        m = v[:, 0] * sd > 0
        t = ss(zmax - .115, zmax - .02, v[m, 2]) * .42
        mid = np.array([np.median(v[m & (v[:, 2] > zmax - .12), 0]), np.median(v[m & (v[:, 2] > zmax - .12), 1])])
        v[m, :2] += (mid - v[m, :2]) * t[:, None]
    q.P[u] = v
    # foot and leg meet at the ankle: same tone on both sides of the line
    fq, pos, _ = q.maps(0)
    here = lambda a, b, l: (fq >= 0) & np.isin(q.L[np.maximum(fq, 0)], l) & (pos[..., 2] > a) & (pos[..., 2] < b)
    c = q.pic["body_color"]
    leg = np.median(c[here(.14, .30, (7, 8))], 0)
    foot = here(-1, .3, (5, 6)) & (c[..., 0] - c[..., 2] > .10) & (lum(c) > .25)
    if foot.any():
        c[foot] = np.clip(c[foot] * (leg / np.median(c[foot & (pos[..., 2] > .09)], 0)), 0, 1)
    for m in (feet, legs):
        q.inset(np.where(m)[0], 5)
    at = []
    for m, r in ((feet & (x > 0), rects[0]), (feet & (x < 0), rects[1]), (legs & (x > 0), rects[2]), (legs & (x < 0), rects[3])):
        at.append((q, np.where(m)[0], r))
    return at, throat(q)


def gown_straps(head=None, colour=(.02, .16, .13), kind="satin", length=1.075, flare=.28, spec=.40, seed=7, pleats=8, tag="gown", print_=None,
                also=("#0c3b30", "#7a1426", "#14224a", "#8c6f3a", "#1a191d", "#6b2b57")):
    """gathered bodice on straps, skirt to the floor (or the knee)"""
    legs = bare_legs(None, [(700, 1725, 900, 2040), (905, 1725, 1105, 2040), (1110, 1725, 1230, 2040), (1235, 1725, 1355, 2040)], .24 if length > .9 else .62)
    p = swap_face("Female_Adult_03", head)
    erase(p, (520, 735, 665, 910))                       # drawing on the arm, ribbons on the wrist
    erase(p, (92, 640, 165, 985))
    wrist = [k for k in np.unique(p.L[p.L >= 0]) if np.abs(p.P[p.F[p.on(k)]][:, :, 0]).min() > .44 and len(p.on(k)) < 60]
    p.drop(p.on(*wrist))
    bows = [k for k in np.unique(p.L[p.L >= 0]) if len(p.on(k)) < 70 and k not in (12, 14, 34) and p.P[p.F[p.on(k)]][:, :, 2].max() < 1.06 and p.P[p.F[p.on(k)]][:, :, 2].min() > .5]
    p.drop(p.on(*bows))
    zw = 1.075
    old = p.on(5, 6)
    cut_at(p, p.on(4, 7), zw)
    # the loose top comes nearer to the waist
    f = p.on(4, 7); u = np.unique(p.F[f]); q = p.P[u]
    k = ss(1.24, 1.09, q[:, 2]) * .10
    p.P[u, 0] *= 1 - k; p.P[u, 1] = .02 + (q[:, 1] - .02) * (1 - k * .8)
    r = ring_of(p, (4, 7), zw + .012)
    G = gowns.simulate(p, p.on(5, 6, 8, 9), lambda a: (r(a, zw + .012) - .002, zw), length, flare, pleats, seed=seed, back=1.45 if length > .9 else 1.2, waves=.045, stiff=1.0)
    G[..., 2] = np.maximum(G[..., 2], .022)
    p.drop(p.on(5, 6, 8, 9, 15, 16, 23, 24, 29, 30, 31, 32, 40, 41))
    sh = Sheet(p)
    dress = sh.on(4, 7, 10, 11, 34)
    cloth(sh, dress, colour, spec * .72, kind, .8, 16)
    fine_gathers(sh, dress, sh.on(4, 7), zw)
    skin = sh.on(0, 1, 2, 3, 12, 14, 510)
    his = throat(p)
    if p.skin_tone is not None:                          # the shade of her own long hair on the back
        for i in (12, 14):
            m = sh.on(i); w = m.astype(np.float32)
            slow = np.dstack([ndi.gaussian_filter(sh.col[..., c] * w, 26) for c in range(3)]) / np.maximum(ndi.gaussian_filter(w, 26), 1e-3)[..., None]
            goal = np.percentile(sh.col[m], 62, axis=0)
            sh.col[m] = np.clip(sh.col * np.clip(goal / np.maximum(slow, .05), .8, 1.9) ** .8, 0, 1)[m]
    tone_skin(p, sh, skin)
    gowns.skirt(p, G, [(20, 1215, 610, 2030), (1440, 1215, 2030, 2030)], colour=colour, spec=spec, cloth=kind, rows=15 if length > .9 else 10, on=(4, 7))
    if print_:
        gowns.pattern_on(p, G, [(20, 1215, 610, 2030), (1440, 1215, 2030, 2030)], prints.tile(print_), 15 if length > .9 else 10)
        l = lum(sh.col); l = np.clip(l / np.percentile(l[dress], 75), .4, 1.1)
        sh.col[dress] = np.clip(prints.cloth(print_, sh.shape[1], sh.shape[0], 1.0) * l[..., None], 0, 1)[dress]
    gowns.sash(p, {"r": r, "z": zw + .006, "on": (4, 7)}, (690, 1430, 1300, 1475), high=.036, colour=np.float32(colour) * .92, spec=spec + .04)
    q = legs[0][0][0]
    for k in ("body_color",):
        t = np.float32(his / legs[1])
        fq, _, _ = q.maps(0)
        m = (fq >= 0) & np.isin(q.L[np.maximum(fq, 0)], (5, 6, 7, 8))
        c = q.pic[k]
        c[m & (lum(c) > .25)] = np.clip(c[m & (lum(c) > .25)] * t, 0, 1)
    for a, faces, rect in legs[0]:
        p.place(a, faces, rect)
    sh = Sheet(p)
    if not print_:
        sh.mask[sh.on(4, 7, 10, 11, 34, 300, 310), 0] = 1
    p.info.update(tags={"sundress": ["resort", "pool", "casual", "guest"], "bride": ["bride"]}.get(tag, [tag, "evening", "guest"]),
                  one=None if print_ else {"name": "gown" if length > .9 else "dress", "also": list(also), "depth": .9}, two=None, costume=tag)
    return p


@costume(("Bride_01", "Female_Adult_01", (.86, .84, .79), "satin", 1.075, .33, .36, 21, 9, "bride", None, ("#e9e4da",)),
         ("Sundress_01", "Female_Adult_01", (.80, .78, .72), "cotton", .56, .36, .12, 9, 9, "sundress", "hibiscus"),
         ("Sundress_02", "Business_Female_01", (.75, .70, .55), "cotton", .56, .36, .12, 9, 9, "sundress", "lemon"),
         ("Sundress_03", "Female_Party_02", (.15, .25, .45), "cotton", 1.02, .28, .12, 31, 8, "sundress", "leaves"),
         ("Gown_03",), ("Gown_04", "Female_Adult_11", (.42, .05, .08)), ("Cocktail_01", "Female_Adult_17", (.05, .07, .20), "satin", .56, .38, .38, 9, 9, "cocktail"),
         ("Cocktail_02", "Female_Adult_09", (.33, .03, .06), "satin", .56, .38, .38, 9, 9, "cocktail"))
def _gown_s(*a):
    return gown_straps(*a)


# ------------------------------------------------------------------ (4) bellman, valet, doorman
def trouser_stripe(p, sh, legs, colour, spec, half=.0113, top=.97):
    for i in legs:
        m = sh.on(i)
        z = sh.z[m]; s = np.sign(np.median(sh.x[m]))
        zb = np.linspace(z.min(), z.max(), 24)
        P = p.P[np.unique(p.F[p.L == i])]
        yc = np.array([P[np.abs(P[:, 2] - q) < .05][np.argmax((P[np.abs(P[:, 2] - q) < .05][:, 0]) * s), 1] for q in zb])
        yc = ndi.gaussian_filter1d(yc, 2)
        dy = np.abs(sh.y - np.interp(sh.z, zb, yc))
        k = m * ss(half * 1.05, half * .95, dy) * (sh.nor[..., 0] * s > .3) * (sh.z < top)
        sh.put(k, colour, spec)
        sh.nm[:] = relief(sh.nm, .9 * k, k, .6)


GOLD = (.74, .56, .27)


def bellman(head=None, coat=(.36, .045, .075), trousers=(.085, .085, .095), also=("#5a0f1e", "#12384a", "#1d2a52", "#14402f", "#2a2a2e"), tie=(.07, .065, .07)):
    p = person("Pilot_Male_01", head)
    p.drop(p.on(11, 20, 21, 31))                         # wings and name plate
    sh = Sheet(p)
    f = sh.shape[0] / 2048
    for k in ("body_color", "body_normal", "body_specular"):
        a = p.pic[k]
        for x0, x1 in ((205, 490), (1555, 1840)):        # stripes of the sleeves: cloth from above over them
            y0, y1, h = 1535, 1612, 82
            a[int(y0 * f):int(y1 * f), int(x0 * f):int(x1 * f)] = a[int((y0 - h) * f):int((y1 - h) * f), int(x0 * f):int(x1 * f)]
        a[int(925 * f):int(960 * f), int(1310 * f):int(1345 * f)] = a[int(965 * f):int(1000 * f), int(1310 * f):int(1345 * f)]
    c = sh.col
    jacket = sh.on(2, 5, 6, 9, 10, 22, 23, 24, 25, 28, 29, 32)
    gold = jacket & (c[..., 0] - c[..., 2] > .16) & (c[..., 0] > .35)
    gold = ndi.binary_dilation(ndi.binary_opening(gold, iterations=1), iterations=3) & jacket
    old = c.copy()
    calm(sh, jacket & ~gold, 4)
    wool(sh, jacket.astype(np.float32), coat, spec=.14)
    b = np.clip(lum(old) / .5, .25, 1.5)
    sh.col[gold] = np.clip(np.float32(GOLD) * b[..., None], 0, 1)[gold]; sh.sp[gold] = .85
    legs = sh.on(3, 4)
    wool(sh, legs, trousers)
    trouser_stripe(p, sh, (3, 4), np.float32(coat) * .9, .5)
    # piping on lapels, braid on the cuffs
    lap = sh.on(9, 10)
    e = sh.edge(lap)
    k = lap * ss(1.5, 2.5, e) * ss(8.5, 7.5, e)
    sh.put(k, GOLD, .7); sh.nm[:] = relief(sh.nm, k * 1.4 * (1 + .25 * np.sin((sh.z - sh.x) * 2 * np.pi / .0022)), k, .3)
    sl = sh.on(5, 6)
    yy = np.arange(sh.shape[0])[:, None] / f
    for y, w in ((1562, 7.5), (1582, 3.0)):
        k = sl * ss(w + .8, w - .8, np.abs(yy - y))
        k = k.astype(np.float32)
        sh.put(k, GOLD, .7); sh.nm[:] = relief(sh.nm, k * (1.6 + .4 * np.sin(np.arange(sh.shape[1]) * .9)), k, .2)
    if not head:                                         # his own cap: the badge goes, the braid stays
        i = np.where(p.M == 1)[0]
        part = p.parts(i)[i]
        q = p.P[p.F[i]].mean(1)
        for k in np.unique(part):
            a = q[part == k]
            if len(a) < 160 and a[:, 2].min() > 1.74 and np.abs(a[:, 0]).max() < .05 and a[:, 1].max() < -.05:
                print("badge", k, len(a)); p.drop(i[part == k]); break
        size = p.pic["head_color"].shape[0]
        face, pos, nor = p.maps(1, size)
        hc = p.pic["head_color"]
        cap = (face >= 0) & (pos[..., 2] > 1.758) & (pos[..., 1] < -.06)
        g = ndi.binary_dilation(cap & (hc[..., 0] - hc[..., 2] > .08) & (hc[..., 0] > .22), iterations=9) & (face >= 0)
        hc[g] = np.median(hc[cap & ~g & (lum(hc) < .2)], 0) * (1 + .12 * noise(g.shape, 1, 3)[g][:, None])
        p.pic["head_normal"][g] = (.5, .5, 1)
        p.pic["head_specular"][g] = np.median(p.pic["head_specular"][cap & ~g], 0)
        p.info["hat"] = True
    whiten(sh, sh.on(12, 13, 14, 15, 26, 27, 30), depth=.45)
    t = sh.on(16, 19)
    calm(sh, t, 8); sh.recolour(t, tie, .8, .5)
    sh.recolour(sh.on(7, 8), (.06, .06, .065), .8, .85)
    bright = ndi.gaussian_filter((c[..., 0] - c[..., 2] > .28).astype(np.float32) * (c[..., 1] > .33), .6)
    sh.mask[..., 0] = np.where(jacket, 1 - np.clip(bright * 1.3, 0, 1), 0)
    p.info.update(tags=["staff:valet", "staff:bellman"], one={"name": "coat", "also": list(also), "depth": .9}, two=None, costume="bellman")
    return p


@costume(("Bellman_01",), ("Bellman_02", "Male_Adult_12"), ("Bellman_03", "Male_Adult_02"))
def _bell(head=None):
    return bellman(head)


# ------------------------------------------------------------------ (5) resort wear, sport, leather
def shirt_print(base, shirt, print_, head=None, scale=1.0, shorts=None, legs=(), trim=(), tags=("resort", "pool", "casual", "guest"), two=None):
    """a printed shirt: the pattern takes light and folds from the shirt that was there"""
    p = swap_face(base, head)
    sh = Sheet(p)
    m = sh.on(*shirt)
    calm(sh, m, 9)
    l = lum(sh.col)
    t = np.ones_like(l)
    for i in shirt:                                      # each piece against itself: the old stripes run across, so they are averaged down the sheet
        k = sh.on(i); w = k.astype(np.float32)
        a = ndi.gaussian_filter(np.where(k, l, 0), (34, 9)) / np.maximum(ndi.gaussian_filter(w, (34, 9)), 1e-3)
        t[k] = np.clip(a / np.percentile(a[k], 60), .72, 1.10)[k]
    sh.col[m] = np.clip(prints.cloth(print_, sh.shape[1], sh.shape[0], scale) * t[..., None], 0, 1)[m]
    sh.sp[m] = .10
    if shorts is not None:
        k = sh.on(*legs)
        calm(sh, k, 3); sh.recolour(k, shorts, .9, .08)
        sh.mask[k, 0] = 1
    if p.skin_tone is not None:
        skin = np.isin(sh.isl, [i for i in np.unique(p.L[p.L >= 0]) if i in SKIN[base]])
        tone_skin(p, sh, skin)
    p.info.update(tags=list(tags), one={"name": "shorts", "also": ["#c9b78f", "#2c3a52", "#8a8f86", "#e6dfcf"], "depth": .9} if shorts is not None else None, two=None, costume="resort")
    return p


SKIN = {"Male_Adult_01": (0, 1, 7, 8, 14, 16), "Male_Adult_11": (0, 1), "Sports_Male_04": (0, 1, 5, 6, 9, 10), "Male_Adult_16": (0, 1)}


@costume(("Aloha_Male_01", None, "aloha_red"), ("Aloha_Male_02", "Business_Male_07", "aloha_blue"), ("Aloha_Male_03", "Business_Male_05", "palms"))
def _aloha(head, print_):
    return shirt_print("Male_Adult_01", (2, 9, 10, 11, 15, 17), print_, head, 1.0, (.72, .64, .48), (5, 6))


def athlete(head=None, top=(.70, .06, .06), short=(.66, .06, .06), words=None, spec=(.10, .10), tags=("staff:lifeguard", "pool"), stripe=None):
    """tank top and shorts"""
    p = swap_face("Sports_Male_04", head)
    sh = Sheet(p)
    shirt, trunks = sh.on(2, 15, 16), sh.on(7, 8, 13, 14)
    calm(sh, shirt, 6)
    l = lum(sh.col)
    blue = shirt & (sh.isl == 2)
    b = ndi.gaussian_filter(np.where(blue, l, 0), 20) / np.maximum(ndi.gaussian_filter(blue.astype(np.float32), 20), 1e-3)
    gx, gy = slopes(sh.nm)                               # a panel is sewn in on breast and back: it looks like a second collar, only soft folds stay
    w = blue.astype(np.float32)
    f = lambda a, s: ndi.gaussian_filter(a * w, s) / np.maximum(ndi.gaussian_filter(w, s), 1e-3)
    low = ss(1.30, 1.12, sh.z)
    sh.nm[blue] = from_slopes(f(gx, 5) * (.12 + .75 * low), f(gy, 5) * (.12 + .75 * low)).astype(np.float32)[blue]
    b = np.where(blue, b * low + l * (1 - low), b)
    sh.col[shirt] = np.clip(np.float32(top) * np.clip(.35 + .65 * l / np.maximum(b, .02), .6, 1.15)[..., None], 0, 1)[shirt]
    sh.sp[shirt] = spec[0]
    sh.recolour(trunks, short, .9, spec[1])
    if stripe:                                           # a band along the hem: the side seam of the trunks is no straight line
        z = sh.z[trunks]; lo = np.percentile(z, 1)
        sh.put(trunks * ss(lo + .050, lo + .048, sh.z), stripe, spec[1])
    if words:
        prints.letters(sh, blue & (sh.y > .02), words, (0, 1.36), .30, back=True)
        prints.letters(sh, blue & (sh.y < 0), words, (0, 1.335), .235)
    tone_skin(p, sh, sh.on(*SKIN["Sports_Male_04"]))
    p.info.update(tags=list(tags), one=None, two=None, costume="sport")
    return p


@costume(("Lifeguard_Male_01", None), ("Lifeguard_Male_02", "Male_Adult_12"))
def _guard(head):
    return athlete(head, words="LIFEGUARD")


@costume(("Boxer_01", "Male_Adult_12", (.05, .05, .055), (.62, .47, .16), (.9, .88, .82)), ("Boxer_02", None, (.75, .74, .72), (.55, .04, .05), (.92, .9, .86)))
def _boxer(head, top, short, stripe):
    return athlete(head, top, short, None, (.10, .7), ("boxer",), stripe)


@costume(("Security_Male_03", "Security_Male_01", "Male_Adult_12", ["staff:security"]),)
def _other_head(base, head, tags):
    p = person(base, head)
    p.info.update(tags=tags, one=None, two=None)
    return p


@costume(("Housekeeper_01", "Female_Adult_05"), ("Housekeeper_02", "Female_Adult_11"))
def _housekeeper(head):
    return dealer_woman(head, (.30, .37, .40), ("#31525a", "#5a3440", "#3a4458", "#6a6a5a"), house=True)


@costume(("Housekeeper_Male_01", "Business_Male_02"),)
def _houseman(head):
    return dealer_man(head, (.30, .37, .40), ("#31525a", "#5a3440", "#3a4458", "#6a6a5a"), house=True)


@costume(("Chef_Male_01", "Business_Male_06"),)
def chef(head, apron=(.075, .078, .088)):
    """a long white tunic with a stand collar becomes the double-breasted jacket above the waist and the long apron below"""
    p = person("Male_Adult_15", head)
    sh = Sheet(p)
    coat = sh.on(2, 5, 6, 9, 10, 11, 12, 15, 16)
    calm(sh, coat, 2)
    whiten(sh, coat, depth=.5)
    x, y, z = sh.x, sh.y, sh.z
    body = sh.on(2, 11, 12)
    below = body * ss(1.052, 1.050, z)
    l = lum(sh.col); l = np.clip(l / np.percentile(l[coat], 70), .5, 1.1)
    c = np.float32(apron) * (l * (1 + .06 * noise(sh.shape, 1, 21)))[..., None]
    sh.col[:] = sh.col * (1 - below[..., None]) + c * below[..., None]
    band = body * ss(1.007, 1.009, z) * ss(1.054, 1.052, z)
    seam = lambda d, w=.0009: np.exp(-(d / w) ** 2)
    h = 2.6 * band - .8 * band * (seam(z - 1.013) + seam(z - 1.047))
    front = body * (y < -.02) * (z > 1.056)
    edge = x + .082 + .10 * ss(1.40, 1.50, z) * (z - 1.40)               # the overlap runs up to his right collar
    h = h + front * (2.0 * ss(-.0012, .0012, edge) - .6 * seam(edge - .006, .0007))
    h = spread(np.where(body, h, 0), body)
    sh.nm[:] = relief(sh.nm, h.astype(np.float32), body.astype(np.float32), .9)
    sh.col[:] *= (1 - .30 * front * seam(edge + .0015, .0016))[..., None]
    for zb in (1.405, 1.325, 1.245, 1.165, 1.095):
        for xb in (-.060, .052):
            button(sh, front > .5, xb, zb, .0072)
    legs = sh.on(7, 8)
    calm(sh, legs, 4); wool(sh, legs, (.20, .205, .215))
    shoes = sh.on(3, 4, 13, 14)
    calm(sh, shoes, 12); sh.recolour(shoes, (.06, .06, .065), .3, .45)
    p.info.update(tags=["staff:chef"], one=None, two=None, costume="chef")
    return p


if __name__ == "__main__":
    out = sys.argv[1]
    for i in sys.argv[2:] or list(COSTUMES):
        f, a = COSTUMES[i]
        p = f(*a)
        p.write(out, i)
        print("costume", i, len(p.P), "points", len(p.F), "triangles")
