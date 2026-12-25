"""Shoes, built round the measures of the foot: an upper that is one smooth skin over the last, a sole, a heel, laces, straps.

Everything is made for the left foot standing flat, in the foot's own terms (s from the heel 0 to the tip 1, across, up); a high
heel then turns foot, shoe and the joints of the foot together round the ball."""
import math

import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

import bake as B
import wardrobe as Wd
from body import INDEX, NAMES, normals
from export import Part, simplify, write
from parts import AX_BODY
from wardrobe import piece

ease = lambda x: x * x * (3 - 2 * x)
step = lambda x, a, b: ease(np.clip((x - a) / (b - a), 0, 1))


class Last:
    def __init__(self, st, sex):
        self.st, self.sex = st, sex
        sk = st.skin[sex]
        J = st.shape[sex].joints
        self.J = {n: J[INDEX[n]] for n in NAMES}
        v = sk.v
        W = st.rig.W.argmax(1)
        foot = np.isin(W, [i for i, n in enumerate(NAMES) if n in ("footL", "toeL") or n.startswith("toe") and n.endswith("L")]) & (v[:, 0] > 0)
        f = v[foot & (v[:, 1] < self.J["footL"][1] + 0.015)]
        flat = f[f[:, 1] < 0.04][:, [0, 2]]
        c = flat.mean(0)
        d = np.linalg.svd(flat - c, full_matrices=False)[2][0]
        d = d * np.sign(d[1])
        self.d = np.array([d[0], 0, d[1]])
        self.a = np.array([d[1], 0, -d[0]])         # across, towards the outside
        t = f @ self.d
        self.t0, self.t1 = t.min(), t.max()
        self.len = self.t1 - self.t0
        x = f @ self.a
        S = np.linspace(0.02, 0.98, 25)
        lo, hi, top = [], [], []
        for s in S:
            m = np.abs((t - self.t0) / self.len - s) < 0.035
            m2 = m & (f[:, 1] < 0.035)
            lo.append(x[m2].min()); hi.append(x[m2].max()); top.append(f[m][:, 1].max())
        self.S, self.lo, self.hi, self.top = S, np.array(lo), np.array(hi), np.array(top)
        from scipy.ndimage import gaussian_filter1d as g
        self.lo, self.hi, self.top = g(self.lo, 1.3, mode="nearest"), g(self.hi, 1.3, mode="nearest"), g(self.top, 1.2, mode="nearest")
        # girth of the ankle and shin by height
        ls = v[(v[:, 0] > 0) & (np.isin(W, [INDEX["shinL"], INDEX["footL"]]))]
        Y = np.linspace(self.J["footL"][1] - 0.01, self.J["shinL"][1] - 0.02, 16)
        self.Y = Y
        ring = []
        for y in Y:
            q = ls[np.abs(ls[:, 1] - y) < 0.012]
            a, b = q @ self.a, q @ self.d
            if y < self.J["footL"][1] + 0.03:     # not the instep
                m = b < self.J["footL"] @ self.d + 0.055
                a, b = a[m], b[m]
            ring.append((a.min(), a.max(), b.min(), b.max()))
        self.ring = g(np.array(ring), 0.8, axis=0, mode="nearest")

    def world(self, s, x, y):
        s, x, y = np.broadcast_arrays(np.asarray(s, float), np.asarray(x, float), np.asarray(y, float))
        return (self.t0 + s * self.len)[..., None] * self.d + x[..., None] * self.a + y[..., None] * np.array([0, 1.0, 0])


class Mesh:
    def __init__(self):
        self.v, self.f, self.uv, self.reg, self.key = [], [], [], [], []
        self.n = self.m = 0

    def grid(self, P, U, region, keep=None, flip=False, wrap=False):
        """P (a, b, 3), U (a, b, 2)."""
        a, b = P.shape[:2]
        for i in range(a - 1):
            for j in range(b - 1):
                if keep is not None and not keep[i, j]:
                    continue
                q = [i * b + j, i * b + j + 1, (i + 1) * b + j + 1, (i + 1) * b + j]
                if flip:
                    q = q[::-1]
                self.f.append(([k + self.n for k in q], [k + self.m for k in q])); self.reg.append(region)
        self.v.append(P.reshape(-1, 3)); self.uv.append(U.reshape(-1, 2))
        self.n += a * b; self.m += a * b

    def done(self):
        return np.concatenate(self.v), self.f, np.concatenate(self.uv), np.array(self.reg)


def weld(v, faces, reg, eps=2e-4):
    q, inv = np.unique(np.round(v / eps).astype(np.int64), axis=0, return_inverse=True)
    inv = inv.ravel()
    first = np.zeros(len(q), int)
    first[inv[::-1]] = np.arange(len(v))[::-1]
    f, r = [], []
    for (a, b), k in zip(faces, reg):
        a = [int(inv[i]) for i in a]
        qa, qb = [], []
        for i, x in enumerate(a):
            if x != a[i - 1]:
                qa.append(x); qb.append(b[i])
        if len(set(qa)) >= 3:
            f.append((qa, qb)); r.append(k)
    return v[first], f, np.array(r)


def tiptoe(L, rise):
    """The turn of a foot on a high heel: function of points, and how much the ankle comes up."""
    ball = L.world(0.70, 0, 0.012)
    ank = L.J["footL"]
    back = ball @ L.d - ank @ L.d
    a = math.atan2(rise, L.len * 0.62)
    ca, sa = math.cos(a), math.sin(a)

    def turn(v, share):
        t, y = v @ L.d - ball @ L.d, v[:, 1] - ball[1]
        k = share
        aa = a * k
        c, s = np.cos(aa), np.sin(aa)
        t2, y2 = t * c + y * s, y * c - t * s
        return v + (t2 - t)[:, None] * L.d + (y2 - y)[:, None] * np.array([0, 1.0, 0])
    up = turn(ank[None], np.ones(1))[0] - ank

    def f(v):
        t = (v @ L.d - L.t0) / L.len
        k = 1 - step(t, 0.60, 0.82)
        w = turn(v, k) - np.array([up[0], 0, up[2]]) * 1.0
        leg = v + np.array([0, up[1], 0])
        q = step(v[:, 1], ank[1] - 0.015, ank[1] + 0.045)[:, None]
        return w * (1 - q) + leg * q
    return f, float(up[1]), a


def make_shoe(st, name, out, tmp, sex, levels=(620, 190, 60), size=256, sole=0.010, heel=0.0, block=0.022, block_len=0.26, welt=0.003, tip=0.05, point=0.0, room=0.004, toe_high=0.036, rim=((0.0, 0.075), (0.18, 0.06), (0.42, 0.075)), opens=0.45, shaft=None, shaft_room=0.008, keep=None, laces=None, relief=None, regions=None, region_of=None, skin=False, slim=None, extra=None, sole_reg=1, tongue=False, thick_front=None, ring_out=None):
    L = Last(st, sex)
    M = Mesh()
    k0 = np.linspace(0, math.pi, 27)
    s = (1 - np.cos(k0)) / 2
    s = 0.6 * s + 0.4 * np.linspace(0, 1, 27)
    long = 1 + tip
    sf = s * long - 0.012                                  # along the foot
    mid = (np.interp(sf, L.S, L.lo) + np.interp(sf, L.S, L.hi)) / 2
    half = (np.interp(sf, L.S, L.hi) - np.interp(sf, L.S, L.lo)) / 2 + room
    # a round heel and a tip of the wanted shape
    e0 = np.sqrt(np.clip(1 - (1 - np.clip(s / 0.13, 0, 1)) ** 2, 0, 1))
    wtip = 0.22 + 0.16 * point
    e1 = np.clip(1 - (1 - np.clip((1 - s) / wtip, 0, 1)) ** (2.0 - 0.5 * point), 0, 1) ** (0.5 + 0.22 * point)
    heelw = half[np.argmin(np.abs(s - 0.16))]
    toew = half[np.argmin(np.abs(s - 0.70))]
    half = np.where(s < 0.16, heelw, half) * e0
    half = np.where(s > 0.70, toew, half) * e1
    m1 = mid[np.argmin(np.abs(s - 0.72))]
    mid = np.where(s > 0.72, m1 - 0.006 * (s - 0.72) / 0.28, mid)
    top = np.interp(sf, L.S, L.top) + room + 0.002
    top = np.where(s > 0.60, np.maximum(np.minimum(top, 0.2), toe_high), top)
    ka = step(s, 0.60, 0.92)
    top = top * (1 - ka) + toe_high * ka
    top = top * (0.35 + 0.65 * np.sqrt(np.clip(1 - (1 - np.clip((1 - s) / 0.10, 0, 1)) ** 2, 0, 1)))
    R = np.array(rim, float)
    rimh = np.interp(s, R[:, 0], R[:, 1])
    is_open = s < opens
    N = 11
    base = -0.001
    ankle = [np.interp(0.0, [0, 1], [c[0], c[1]]) for c in L.ring.T]
    for side in (-1, 1):
        P, U = np.zeros((len(s), N, 3)), np.zeros((len(s), N, 2))
        for i in range(len(s)):
            j = np.linspace(0, 1, N)
            H = top[i]
            if is_open[i]:
                h = min(rimh[i], H + 0.05)
                y = base + (h - base) * j
                # from the last's width at the ground in to the ankle's
                rw = np.interp(h, L.Y, (L.ring[:, 1] - L.ring[:, 0]) / 2) + room
                rc = np.interp(h, L.Y, (L.ring[:, 1] + L.ring[:, 0]) / 2)
                x_ank = rw * e0[i]
                q = ease(np.clip(y / 0.075, 0, 1))
                bulge = 1 + 0.05 * np.sin(np.pi * np.clip(y / 0.045, 0, 1))
                x = (half[i] * (1 - q) + min(x_ank, half[i] * 1.05) * q) * bulge
                cx = mid[i] * (1 - q) + (mid[i] * 0.5 + rc * 0.5) * q
                # the heel leans in above
                back = np.zeros(N) + (0.010 * np.sin(np.pi * np.clip(y / 0.06, 0, 1)) - 0.002) * (1 - step(np.array([s[i]]), 0.0, 0.14)[0])
                P[i] = L.world(sf[i] - back / L.len * -1 * 0 + (-0.35 * back / L.len), cx + side * x, y)
            else:
                a = j * math.pi / 2
                x = half[i] * np.cos(a) ** 0.62
                y = base + (H - base) * np.sin(a) ** 0.86
                x = x * (1 + 0.05 * np.sin(np.pi * np.clip(y / 0.03, 0, 1)))
                x[-1] = 0
                P[i] = L.world(np.full(N, sf[i]), mid[i] + side * x, y)
            U[i, :, 0] = 0.03 + 0.94 * s[i]
            U[i, :, 1] = 0.03 + (0.0 if side < 0 else 0.34) + 0.31 * j if side < 0 else 0.03 + 0.34 + 0.31 * (1 - j)
        ok = np.ones((len(s) - 1, N - 1), bool)
        if keep is not None:
            jj = (np.arange(N - 1) + 0.5) / (N - 1)
            ss = (s[1:] + s[:-1]) / 2
            ok = keep(ss[:, None], jj[None], side)
        M.grid(P, U, 0, ok, flip=side < 0)
    if shaft is not None:                         # a boot's leg
        y = np.linspace(0.055, shaft, 9)
        th = np.linspace(0, 2 * math.pi, 21)
        P, U = np.zeros((len(y), len(th), 3)), np.zeros((len(y), len(th), 2))
        for i, h in enumerate(y):
            a0, a1, b0, b1 = [np.interp(h, L.Y, c) for c in L.ring.T]
            r = shaft_room + (0 if ring_out is None else ring_out(h))
            ca, cb = (a0 + a1) / 2, (b0 + b1) / 2
            x = ca + ((a1 - a0) / 2 + r) * np.cos(th)
            z = cb + ((b1 - b0) / 2 + r) * np.sin(th)
            dip = 0.0 if slim is None else slim * np.abs(np.cos(th)) ** 2 * (i / (len(y) - 1)) ** 3
            P[i] = x[:, None] * L.a + z[:, None] * L.d + (h - dip)[:, None] * np.array([0, 1.0, 0]) if slim is not None else x[:, None] * L.a + z[:, None] * L.d + np.array([0, h, 0])
            U[i, :, 0] = 0.03 + 0.94 * th / (2 * math.pi)
            U[i, :, 1] = 0.72 + 0.10 * i / (len(y) - 1)
        M.grid(P, U, 0, flip=True)
    # sole: outline of the last, a little wider, down to the ground
    out_ = half + welt * e0 * np.maximum(e1, 0.3)
    front = sole if thick_front is None else thick_front
    under = -(sole + (front - sole) * step(s, 0.4, 0.7))
    ring_s = np.concatenate([s, s[::-1]])
    ring_x = np.concatenate([mid - out_, (mid + out_)[::-1]])
    ring_f = np.concatenate([sf - 0.004 * (1 - np.clip(s / 0.1, 0, 1)) + 0.010 * np.clip((s - 0.9) / 0.1, 0, 1) * (welt / 0.003), (sf - 0.004 * (1 - np.clip(s / 0.1, 0, 1)) + 0.010 * np.clip((s - 0.9) / 0.1, 0, 1) * (welt / 0.003))[::-1]])
    ring_u = np.concatenate([under, under[::-1]])
    K = len(ring_s)
    P = np.stack([L.world(ring_f, ring_x * 0 + np.concatenate([mid, mid[::-1]]) + (ring_x - np.concatenate([mid, mid[::-1]])) * 0.94, np.full(K, 0.0015)), L.world(ring_f, ring_x, np.full(K, 0.0005)), L.world(ring_f, ring_x, ring_u)])
    U = np.stack([np.stack([0.03 + 0.94 * np.arange(K) / (K - 1), np.full(K, 0.86 + 0.05 * i)], 1) for i in range(3)])
    M.grid(P, U, sole_reg)
    i1 = np.arange(len(s))
    P = np.stack([L.world(sf, mid - out_, under), L.world(sf, mid + out_, under)])
    M.grid(P, np.stack([np.stack([0.03 + 0.94 * s, np.full(len(s), 0.97 + 0.01 * i)], 1) for i in range(2)]), sole_reg, flip=False)
    if skin:                                        # an insole one sees
        P = np.stack([L.world(sf, mid - half * 0.97, np.full(len(s), 0.001)), L.world(sf, mid + half * 0.97, np.full(len(s), 0.001))])
        M.grid(P, np.stack([np.stack([0.03 + 0.94 * s, np.full(len(s), 0.97 + 0.01 * i)], 1) for i in range(2)]), sole_reg, flip=True)
    v, f, uv, reg = M.done()
    n_shell = len(v)
    # laces: small bars across the tongue
    bars = []
    if laces:
        for q in laces["at"]:
            i = int(np.argmin(np.abs(s - q)))
            H = np.interp(q, s, top) + 0.0025
            c, w = np.interp(q, s, mid), laces["wide"]
            for sgn in (-1, 1):
                a, b = L.world(np.interp(q, s, sf) - sgn * 0.010, c - w, H - 0.006), L.world(np.interp(q, s, sf) + sgn * 0.010, c + w, H - 0.006)
                m = (a + b) / 2 + np.array([0, 0.0075, 0])
                r = laces.get("r", 0.0022)
                base_ = len(v)
                ring = []
                for p in (a, m, b):
                    for o in ((1, 0), (0, 1), (-1, 0), (0, -0.3)):
                        ring.append(p + L.d * o[0] * r * 1.4 + np.array([0, 1.0, 0]) * o[1] * r)
                v = np.concatenate([v, ring])
                for t in range(2):
                    for o in range(4):
                        f.append(([base_ + t * 4 + o, base_ + t * 4 + (o + 1) % 4, base_ + (t + 1) * 4 + (o + 1) % 4, base_ + (t + 1) * 4 + o], [len(uv)] * 4)); reg = np.append(reg, 2)
        uv = np.concatenate([uv, [[0.97, 0.72]]])
    if heel < 0.03 and block:                         # a low heel block is simply the sole's back, thicker
        m = v[:, 1] <= -sole + 1e-6
    lift = sole + (block if heel < 0.03 else 0)
    if heel < 0.03 and block:
        # heel block under the back
        ib = s < block_len
        n_ = ib.sum()
        o = np.concatenate([np.stack([sf[ib], (mid - out_)[ib]], 1), np.stack([sf[ib], (mid + out_)[ib]], 1)[::-1]])
        P = np.stack([L.world(o[:, 0], o[:, 1], np.full(len(o), -sole)), L.world(o[:, 0] + 0.0, o[:, 1], np.full(len(o), -sole - block))])
        P = np.concatenate([P, P[:, :1]], 1)
        base_ = len(v)
        U = np.stack([np.stack([0.03 + 0.94 * np.linspace(0, 1, P.shape[1]), np.full(P.shape[1], 0.93 + 0.03 * i)], 1) for i in range(2)])
        m2 = Mesh(); m2.grid(P, U, sole_reg)
        a, b, c, d = m2.done()
        f += [([i + base_ for i in x], [i + len(uv) for i in y]) for x, y in b]
        v, uv, reg = np.concatenate([v, a]), np.concatenate([uv, c]), np.append(reg, d)
        # the front of the shoe bends down to the ground: turn the last a little
    rise = block if heel < 0.03 else heel
    turn, up, ang = tiptoe(L, rise if rise > 0.004 else 0.0001)
    v = turn(v)
    if heel >= 0.03:                                  # a slender heel from the back of the sole to the ground
        q = turn(L.world(np.array([0.055, 0.10, 0.17]), np.interp([0.055, 0.10, 0.17], s, mid), np.full(3, -sole)))
        c = turn(L.world(np.array([0.09]), np.array([np.interp(0.09, s, mid)]), np.array([-sole])))[0]
        rr = [(0.024, 0.027, 0.0), (0.014, 0.016, 0.35), (0.0075, 0.009, 0.75), (0.0065, 0.0075, 1.0)] if block_len < 0.3 else [(0.026, 0.028, 0), (0.022, 0.024, 0.4), (0.021, 0.022, 0.8), (0.021, 0.022, 1.0)]
        g = min(turn(L.world(np.array([0.72]), np.array([0.0]), np.array([-front])))[0][1], 10)
        th = np.linspace(0, 2 * math.pi, 9)
        P = np.array([[np.array([c[0], 0, c[2]]) + L.a * wx * math.cos(a) + L.d * (wz * math.sin(a) - 0.010 * h) + np.array([0, (c[1] + 0.004) * (1 - h) + g * h, 0]) for a in th] for wx, wz, h in rr])
        # its top follows the slope of the sole
        P[0, :, 1] += -np.sin(th) * rr[0][1] * math.tan(ang) * 0.9
        U = np.array([[(0.05 + 0.4 * j / 8, 0.93 + 0.01 * i) for j in range(9)] for i in range(4)])
        m2 = Mesh(); m2.grid(P, U, sole_reg, flip=True)
        a, b, c_, d = m2.done()
        f += [([i + len(v) for i in x], [i + len(uv) for i in y]) for x, y in b]
        v, uv, reg = np.concatenate([v, a]), np.concatenate([uv, c_]), np.append(reg, d)
    ground = -v[:, 1].min()
    v = v + [0, ground, 0]
    v, f, reg = weld(v, f, reg)
    # which way is out: the upper's faces look away from the last
    n = len(v)
    sk, shp = st.skin[sex], st.shape[sex]
    tr = BVHTree.FromPolygons(sk.v.tolist(), sk.tris.tolist())
    un = v - [0, ground + up, 0]
    tri_ = np.array([sk.tris[tr.find_nearest(Vector(p))[2]] for p in un])
    W = st.rig.W[tri_].mean(1)
    foot_ = INDEX["footL"]
    W[:] = 0
    toe = step((v @ L.d - L.t0) / L.len, 0.66, 0.80)
    W[:, foot_] = 1 - toe
    W[:, INDEX["toeL"] if "toeL" in INDEX else foot_] += toe
    if shaft is not None:
        q = step(v[:, 1], L.J["footL"][1] + ground + 0.0, L.J["footL"][1] + ground + 0.05)
        W *= (1 - q)[:, None]
        W[:, INDEX["shinL"]] += q
    ax = {a: shp.axes[a][tri_].mean(1) for a in AX_BODY}
    T = np.array([(q[0], q[i], q[i + 1]) for q, _ in f for i in range(1, len(q) - 1)])
    ax = {a: B.smooth_on(d, T, 12) * [1, 0.0, 1] for a, d in ax.items()}
    # the right shoe
    mirror = lambda w: np.stack([w[:, INDEX[(nn[:-1] + ("R" if nn[-1] == "L" else "L")) if nn[-1] in "LR" else nn]] for nn in NAMES], 1)
    v2 = np.concatenate([v, v * [-1, 1, 1]])
    f2 = f + [([i + n for i in a][::-1], b[::-1]) for a, b in f]
    W2 = np.concatenate([W, mirror(W)])
    ax2 = {a: np.concatenate([d, d * [-1, 1, 1]]) for a, d in ax.items()}
    reg2 = np.concatenate([reg, reg])
    if region_of is not None:
        reg2 = region_of(v2, f2, uv, reg2)
    t2 = np.array([(q[0], q[i], q[i + 1]) for q, _ in f2 for i in range(1, len(q) - 1)])
    ao = B.smooth_on(B.hollow(v2, normals(v2, t2), [(v2, t2)], 0.05, 32), t2, 1)
    p = Part(v2, f2, uv, W2, ax2, None, reg2, tuple(x * 2 for x in levels), lock_open=False, ao=ao, uv_weight=0.3, norm_weight=0.5)
    parts = [p]
    regions = regions or [{"name": "leather", "kind": 4, "paint": "shoe", "rough": 0.32}, {"name": "sole", "kind": 4, "paint": "black", "rough": 0.6}, {"name": "laces", "kind": 0, "paint": "shoe", "rough": 0.7}]
    lift_all = ground + up
    if skin:
        m = sk.sets["feet"]
        w = sk.v.copy()
        lf = w[:, 0] > 0
        w[lf] = turn(w[lf])
        w[~lf] = turn(w[~lf] * [-1, 1, 1]) * [-1, 1, 1]
        w += [0, ground, 0]
        # what the shoe hides is cut away
        T_ = BVHTree.FromPolygons(v2.tolist(), t2.tolist())
        wn = normals(w, sk.tris)
        ids = np.unique([x for q, k in zip(sk.faces, m) if k for x in q[0]])
        hid = np.zeros(len(w), bool)
        for i in ids:
            hid[i] = T_.ray_cast(Vector(w[i] - wn[i] * 0.01), Vector(wn[i]), 0.035)[0] is not None
        m = m & np.array([not hid[q[0]].all() for q in sk.faces])
        import parts as P
        q = P.skin_part(sk, m, (900, 260, 80), AX_BODY, region=len(regions))
        q.base_v = np.where(hid[:, None], w - wn * 0.003, w)
        q.set_points(q.base_v) if hasattr(q, "set_points") else None
        regions = regions + [{"name": "skin", "kind": 1, "paint": "skin", "rough": 0.5, "layer": "skin"}]
        parts.append(q)
    simplify(parts, tmp, name)
    S = size * 2
    hh, hb = B.raster(p.uv, p.tris.astype(np.int64), S)
    yy, xx = np.mgrid[0:S, 0:S]
    uu, vv = (xx + 0.5) / S, (yy + 0.5) / S
    ss = (uu - 0.03) / 0.94
    j = np.where(vv < 0.355, (vv - 0.03) / 0.31, 1 - (vv - 0.37) / 0.31)
    j = np.where((vv > 0.03) & (vv < 0.68), np.clip(j, 0, 1), -1)
    rel, pat = None, None
    if relief is not None:
        got = relief(ss, j, vv < 0.355, S)
        h, pat = got if isinstance(got, tuple) else (got, None)
        rel = np.clip(B.relief(h, 0.27 / S), -0.8, 0.8)
    Wd.pictures(st, None, p, f"{out}/tex/{name}", size, relief=rel, pattern=pat, ao=ao, dark=0.5, q=(76, 74))
    st.layer(name)
    toes = {}
    for nn in NAMES:
        if nn[:3] == "toe" and nn[-1] == "L":
            q = turn(L.J[nn][None])[0] + [0, ground, 0]
            toes[nn] = q.round(4).tolist()
            toes[nn[:-1] + "R"] = (q * [-1, 1, 1]).round(4).tolist()
    meta = write(f"{out}/piece/{name}.bin", name, parts, regions, name, {"sex": sex, "heel": round(lift_all, 4), "toe": toes, **(extra or {})})
    st.add(name, meta)
    print(f"  stands {lift_all * 1000:.0f} mm higher", flush=True)


line = lambda x, w: np.exp(-(x / w) ** 2)


def oxford_marks(ss, j, inner, S):
    cap = line(ss - 0.80 - 0.03 * (1 - j) ** 2, 0.006)
    facing = line(j - (0.62 + 0.25 * (ss - 0.45)), 0.03) * (ss > 0.40) * (ss < 0.66)
    quarter = line(ss - 0.66 + 0.16 * (1 - j), 0.006) * (j < 0.8)
    crease = sum(line(ss - 0.70 - 0.012 * i + 0.02 * np.sin(j * 5), 0.004) for i in range(-1, 2)) * (j > 0.5) * 0.35
    return -0.0009 * (cap + facing + quarter) - 0.0007 * crease


@piece("m_shoe_oxford")
def m_oxford2(st, name, out, tmp):
    make_shoe(st, name, out, tmp, "m", sole=0.007, block=0.016, tip=0.075, point=0.35, toe_high=0.036, relief=oxford_marks, laces=dict(at=(0.50, 0.545, 0.59, 0.635), wide=0.013, r=0.0016))


def sneaker_marks(ss, j, inner, S):
    toe = line(ss - 0.80, 0.006) * (j < 1.1)
    side = line(j - 0.62, 0.02) * (ss > 0.35) * (ss < 0.70)
    foxing = line(j - 0.16, 0.02)
    heel = line(ss - 0.20 + 0.1 * j, 0.006)
    stripe = ((np.abs(ss - 0.44 - 0.10 * j) < 0.012) | (np.abs(ss - 0.50 - 0.10 * j) < 0.012) | (np.abs(ss - 0.56 - 0.10 * j) < 0.012)) & (j > 0.12) & (j < 0.62)
    return -0.0010 * (toe + side + heel) - 0.0006 * foxing + 0.0004 * stripe, np.clip(stripe * 1.0 + (ss < 0.10) * (j > 0.5), 0, 1)


SNEAKER = [{"name": "leather", "kind": 0, "paint": "white", "paint2": "accent", "share": 1, "rough": 0.7}, {"name": "sole", "kind": 13, "paint": "white", "rough": 0.7}, {"name": "laces", "kind": 0, "paint": "white", "rough": 0.8}]


@piece("m_shoe_sneaker")
def m_sneaker(st, name, out, tmp):
    make_shoe(st, name, out, tmp, "m", sole=0.026, thick_front=0.020, block=0, welt=0.004, tip=0.06, toe_high=0.046, room=0.007, relief=sneaker_marks, regions=SNEAKER, laces=dict(at=(0.48, 0.52, 0.56, 0.60, 0.64, 0.68), wide=0.017, r=0.0028))


@piece("f_shoe_sneaker")
def f_sneaker(st, name, out, tmp):
    make_shoe(st, name, out, tmp, "f", sole=0.024, thick_front=0.018, block=0, welt=0.004, tip=0.05, toe_high=0.042, room=0.006, relief=sneaker_marks, regions=SNEAKER, laces=dict(at=(0.48, 0.52, 0.56, 0.60, 0.64, 0.68), wide=0.015, r=0.0025))


PUMP_RIM = ((0.0, 0.052), (0.06, 0.050), (0.20, 0.030), (0.40, 0.019), (0.60, 0.016), (0.74, 0.020), (0.76, 0.03))


@piece("f_shoe_pump")
def pump(st, name, out, tmp):
    make_shoe(st, name, out, tmp, "f", sole=0.0035, thick_front=0.0035, block=0, heel=0.070, welt=0.0, tip=0.05, point=0.75, toe_high=0.027, room=0.003, rim=PUMP_RIM, opens=0.755, skin=True)


@piece("f_shoe_sandal")
def sandal(st, name, out, tmp):
    def keep(s, j, side):
        toe = (np.abs(s - 0.73) < 0.045)
        back = (s < 0.16) & (j > 0.80)
        cross = (np.abs(s - 0.20 - 0.10 * j) < 0.05) & (j > 0.0) & (s < 0.4)
        return np.broadcast_to(toe | back | cross, np.broadcast(s, j).shape)
    make_shoe(st, name, out, tmp, "f", sole=0.005, thick_front=0.005, block=0, heel=0.060, welt=0.001, tip=0.03, point=0.1, toe_high=0.031, room=0.003, rim=((0, 0.085), (0.18, 0.085), (0.42, 0.10)), opens=0.50, keep=keep, skin=True)


@piece("f_shoe_flat")
def flat(st, name, out, tmp):
    make_shoe(st, name, out, tmp, "f", sole=0.005, block=0.008, block_len=0.24, welt=0.0005, tip=0.03, point=0.3, toe_high=0.029, room=0.003, rim=PUMP_RIM, opens=0.70, skin=True)


def flipflop(s, j, side):
    near = np.abs(s - (0.80 - 0.34 * (1 - j))) < 0.035
    return np.broadcast_to(near & (s > 0.42), np.broadcast(s, j).shape)


for sex_ in "mf":
    def flop(st, name, out, tmp, sex=sex_):
        make_shoe(st, name, out, tmp, sex, sole=0.014, block=0, welt=0.004, tip=0.03, toe_high=0.032, room=0.004, keep=flipflop, skin=True,
                  regions=[{"name": "leather", "kind": 4, "paint": "shoe", "rough": 0.55}, {"name": "sole", "kind": 13, "paint": "sole", "rough": 0.85}, {"name": "laces", "kind": 0, "paint": "shoe", "rough": 0.7}])
    piece(f"{sex_}_shoe_flop")(flop)


def boot_marks(ss, j, inner, S):
    return -0.0009 * (line(ss - 0.62 + 0.10 * (1 - j), 0.006) + line(j - 0.12, 0.02)) - 0.0008 * sum(line(ss - 0.46 - 0.03 * i, 0.007) for i in range(3)) * (j > 0.4)


@piece("m_shoe_boot")
def boot(st, name, out, tmp):
    make_shoe(st, name, out, tmp, "m", levels=(560, 180, 60), sole=0.012, block=0.022, tip=0.09, point=0.3, toe_high=0.044, room=0.006, shaft=0.24, relief=boot_marks)
