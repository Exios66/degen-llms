"""Forms: every one gives a number a place, below 0 inside, about metres. Places are (…, 3): x to the figure's left, y up, z to the front."""
import numpy as np
from scipy.interpolate import PchipInterpolator

def smooth(xs, ys): return PchipInterpolator(xs, ys, extrapolate=True)

class Tube:
    """A limb or a trunk: cross-sections along `axis`, each a rounded box. keys: [at, half width, half depth front, half depth back, n, cx, cz]; missing ones as before"""
    def __init__(self, keys, axis=1, cap=0.0, low=None, high=None, slab=.045, even=(-9, 9)):
        self.slab = slab; self.even = even
        full = []; last = [0, .1, .1, None, 2.4, 0, 0]
        for k in keys:
            k = list(k); row = last[:]; row[:len(k)] = k; row = [last[i] if v is None and i != 3 else v for i, v in enumerate(row)]
            if row[3] is None: row[3] = row[2]
            full.append(row); last = row
        full.sort(key=lambda r: r[0]); a = np.array(full, float); self.t = a[:, 0]; self.f = [smooth(self.t, a[:, i]) for i in range(1, 7)] ; self.axis = axis; self.cap = cap
        self.lo = self.t[0] if low is None else low; self.hi = self.t[-1] if high is None else high
    def __call__(self, P):
        t = P[..., self.axis]; q = np.clip(np.where((t > self.even[0]) & (t < self.even[1]), (np.floor(t / self.slab + 1e-6) + .5) * self.slab, t), self.lo, self.hi); a, f, b, n, cx, cz = [g(q) for g in self.f]; x = P[..., 0] - cx; z = (P[..., 2] if self.axis == 1 else P[..., 1]) - cz; d = np.where(z > 0, f, b)
        over = np.maximum(np.maximum(self.lo - t, t - self.hi), 0)
        if self.cap: s = np.maximum(np.sqrt(np.clip(1 - (over / self.cap) ** 2, 0, 1)), 1e-3); a, d = a * s, d * s
        a, d = np.maximum(a, 1e-4), np.maximum(d, 1e-4); r = (np.abs(x / a) ** n + np.abs(z / d) ** n) ** (1 / n); v = (r - 1) * np.minimum(a, d)
        return np.maximum(v, over - self.cap) if self.cap else np.maximum(v, np.maximum(self.lo - t, t - self.hi))

def egg(P, c, r, n=2.0, tilt=0.0):
    """rounded lump; r three half sizes or (x, up, down, front, back); tilt about x, radians (front down)"""
    q = np.stack([P[..., i] - c[i] for i in range(3)], -1); y, z = q[..., 1], q[..., 2]
    if tilt: y, z = y * np.cos(tilt) + z * np.sin(tilt), z * np.cos(tilt) - y * np.sin(tilt)
    if len(r) == 3: r = (r[0], r[1], r[1], r[2], r[2])
    ry = np.where(y > 0, r[1], r[2]); rz = np.where(z > 0, r[3], r[4]); return ((np.abs(q[..., 0] / r[0]) ** n + np.abs(y / ry) ** n + np.abs(z / rz) ** n) ** (1 / n) - 1) * min(r)

def capsule(P, a, b, ra, rb=None):
    rb = ra if rb is None else rb; a, b = np.asarray(a, float), np.asarray(b, float); d = b - a; t = np.clip(((P - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(P - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)

def path(P, pts, r):
    """a rope through points, r a number or one each"""
    r = [r] * len(pts) if np.isscalar(r) else r; return np.minimum.reduce([capsule(P, pts[i], pts[i + 1], r[i], r[i + 1]) for i in range(len(pts) - 1)])

def under(P, n, d): """the half space n·p < d""" ; return P @ (np.asarray(n, float) / np.linalg.norm(n)) - d
def line(y, *pts): """a value that goes straight from point to point over height""" ; p = sorted(pts); return np.interp(y, [a for a, _ in p], [b for _, b in p])
