"""Printed cloth, drawn: hibiscus, palm leaves, lemons. Every pattern is drawn once at twice the size and tiles."""
import cv2
import numpy as np

TILE = 640                                               # dots of the sheet, about 55 cm of cloth
SETS = {
    "aloha_red": dict(ground="#7d1f24", leaves=("#a8463b", "#5f161c", "#c98a5a"), petals=("#f0e0c4", "#e8b77a"), heart="#c23a2c", kind="hibiscus", n=9, leaf=16),
    "aloha_blue": dict(ground="#1f4668", leaves=("#2f6a86", "#163350", "#7fa8a5"), petals=("#efe9da", "#d9c9a4"), heart="#d08a3a", kind="hibiscus", n=9, leaf=16),
    "palms": dict(ground="#e4d9bf", leaves=("#4f7355", "#7f9a6c", "#2f5546"), petals=("#c9694a", "#b8503a"), heart="#f0cf7a", kind="hibiscus", n=4, leaf=24),
    "hibiscus": dict(ground="#efe8da", leaves=("#6f8f6a", "#9db48c", "#4e7360"), petals=("#c9485a", "#e08a86"), heart="#e9c25c", kind="hibiscus", n=12, leaf=15, size=.62),
    "lemon": dict(ground="#e9edea", leaves=("#4f7a5a", "#7fa07a", "#38604a"), petals=("#e9c53c", "#f2dd7a"), heart="#c9a22c", kind="lemon", n=16, leaf=20, size=.6),
    "leaves": dict(ground="#1d3a4a", leaves=("#3f7a72", "#5f9a86", "#2a5a62"), petals=("#e6d6b0", "#cfa878"), heart="#b8604a", kind="hibiscus", n=5, leaf=26, size=.8),
}
_done = {}


def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def tile(name):
    if name in _done:
        return _done[name]
    s = SETS[name]
    r = np.random.default_rng(sum(map(ord, name)))
    S = 2
    n = TILE * S
    im = np.zeros((n, n, 3), np.uint8); im[:] = rgb(s["ground"])

    def poly(pts, col):
        for dx in (-n, 0, n):
            for dy in (-n, 0, n):
                q = pts + [dx, dy]
                if q[:, 0].max() > 0 and q[:, 0].min() < n and q[:, 1].max() > 0 and q[:, 1].min() < n:
                    cv2.fillPoly(im, [np.round(q * 16).astype(np.int32)], col, cv2.LINE_AA, 4)

    def line(a, b, col, w):
        for dx in (-n, 0, n):
            for dy in (-n, 0, n):
                cv2.line(im, tuple(np.int32(a + [dx, dy])), tuple(np.int32(b + [dx, dy])), col, w, cv2.LINE_AA)

    def spots(k, far, given=()):
        out = list(given)
        for _ in range(4000):
            c = r.uniform(0, n, 2)
            if all(np.linalg.norm((c - o + n / 2) % n - n / 2) > far for o in out):
                out.append(c)
            if len(out) - len(given) >= k:
                break
        return out[len(given):]

    def leaf(c, a, L, col, vein):
        t = np.linspace(0, 1, 14)
        w = np.sin(np.pi * t ** .8) * L * .17
        p = np.r_[np.c_[t * L, w], np.c_[t[::-1] * L, -w[::-1]]]
        p[:, 1] += np.sin(p[:, 0] / L * np.pi) * L * .10
        R = np.array([[np.cos(a), np.sin(a)], [-np.sin(a), np.cos(a)]])
        poly(p @ R + c, col)
        line(c, np.array([L * .95, 0]) @ R + c, vein, 2)

    def frond(c, a, L, col):
        R = np.array([[np.cos(a), np.sin(a)], [-np.sin(a), np.cos(a)]])
        for t in np.linspace(.08, 1, 15):
            for sd in (-1, 1):
                l = L * .42 * np.sin(np.pi * (.15 + .8 * t)) + 4
                b = np.array([t * L, np.sin(t * 2) * L * .08])
                d = np.array([.62, sd * .8]) * l
                q = np.array([b + [-3, 0], b + d * .5 + [3.2, 2], b + d, b + d * .5 - [3.2, 2]])
                poly(q @ R + c, col)
        line(c, np.array([L, np.sin(2) * L * .08]) @ R + c, col, 4)

    def hibiscus(c, a, L, cols, heart):
        for k in range(5):
            b = a + k * 2 * np.pi / 5
            t = np.linspace(-1, 1, 19)
            edge = L * (1 - .33 * t ** 2 + .035 * np.cos(t * 11))
            ang = b + t * .66
            p = np.r_[[[0, 0]], np.c_[np.cos(ang) * edge, np.sin(ang) * edge]]
            poly(p * 1.05 + c, tuple(int(v * .82) for v in cols[1])); poly(p + c, cols[0] if k % 2 else tuple(int(.75 * u + .25 * v) for u, v in zip(*cols)))
            for q in (-.35, 0, .35):
                e = np.array([np.cos(b + q * .7), np.sin(b + q * .7)])
                line(c + e * L * .2, c + e * L * (.72 - abs(q) * .3), cols[1], 2)
        e = np.array([np.cos(a), np.sin(a)])
        t = np.linspace(0, 2 * np.pi, 24)
        poly(np.c_[np.cos(t), np.sin(t)] * L * .17 + c, heart)
        line(c, c + e * L * .62, heart, 5)
        for q in np.linspace(.4, .66, 5):
            o = c + e * L * q + r.normal(0, L * .03, 2)
            poly(np.c_[np.cos(t), np.sin(t)] * L * .035 + o, (240, 205, 110))

    def lemon(c, a, L, cols, heart):
        t = np.linspace(0, 2 * np.pi, 40)
        q = np.c_[np.cos(t) * (1 + .16 * np.abs(np.cos(t)) ** 9), .70 * np.sin(t)] * L * .62
        R = np.array([[np.cos(a), np.sin(a)], [-np.sin(a), np.cos(a)]])
        poly(q @ R + c, tuple(int(v * .9) for v in cols[0])); poly(q * .86 @ R + c + [-L * .04, -L * .05], cols[0]); poly(q * .4 @ R + c + [-L * .14, -L * .16], cols[1])
    z = s.get("size", 1.0)
    big = 92 * S * z
    cs = spots(s["n"], n / np.sqrt(s["n"]) * .74)
    lc = [rgb(h) for h in s["leaves"]]
    for k, c in enumerate(spots(s["leaf"], n / np.sqrt(s["leaf"]) * .70)):
        if k % 3 == 0:
            frond(c, r.uniform(0, 6.28), 150 * S * z * r.uniform(.8, 1.1), lc[k // 3 % 3])
        else:
            a = r.uniform(0, 6.28)
            for q in (-.6, 0, .6):
                leaf(c, a + q, 105 * S * z * r.uniform(.8, 1.1), lc[k % 3], tuple(int(v * .8) for v in lc[k % 3]))
    for c in cs:
        a = r.uniform(0, 6.28)
        for q in (1.2, 1.9):
            leaf(c, a + q, big * 1.35, lc[2 if s["kind"] == "lemon" else 0], lc[1])
        (hibiscus if s["kind"] == "hibiscus" else lemon)(c, a, big * r.uniform(.85, 1.1) * (.62 if s["kind"] == "hibiscus" else .6), (rgb(s["petals"][0]), rgb(s["petals"][1])), rgb(s["heart"]))
    out = cv2.resize(im, (TILE, TILE), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    _done[name] = out
    return out


def cloth(name, w, h, scale=1.0):
    t = tile(name)
    if scale != 1:
        k = int(TILE * scale)
        t = cv2.resize(t, (k, k), interpolation=cv2.INTER_AREA)
    return np.tile(t, (h // t.shape[0] + 1, w // t.shape[1] + 1, 1))[:h, :w]


def letters(sh, m, text, at, wide, colour=(.93, .92, .90), back=False):
    """letters on the cloth, set in space; at = middle (x, z), wide = metres"""
    W, H = 1400, 220
    im = np.zeros((H, W), np.uint8)
    (w, h), _ = cv2.getTextSize(text, cv2.FONT_HERSHEY_DUPLEX, 5, 22)
    cv2.putText(im, text, (int((W - w * 1) / 2) if w < W else 10, 170), cv2.FONT_HERSHEY_DUPLEX, 5 * min(1, (W - 40) / w), 255, 22, cv2.LINE_AA)
    x = (sh.x - at[0]) * (-1 if back else 1) / wide * W + W / 2
    y = -(sh.z - at[1]) / wide * W + H / 2
    k = cv2.remap(im.astype(np.float32) / 255, x.astype(np.float32), y.astype(np.float32), cv2.INTER_LINEAR, borderValue=0) * m
    sh.put(cv2.GaussianBlur(k, (0, 0), .6), colour)
