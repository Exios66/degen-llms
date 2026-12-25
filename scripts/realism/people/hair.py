"""Hair, grown and not taken from the package: ribbons of strands that start on the scalp, follow a style's flow over the skull and fall.

One picture of strands serves all smooth styles, a second one all curly ones; the scalp under the ribbons is painted in the colour
of the hair by the head's own picture."""
import math

import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.ndimage import gaussian_filter, gaussian_filter1d

import bake as B
from body import INDEX, NAMES, normals
from export import Part, simplify, write
from parts import AX_HEAD
from skin import save, srgb

unit = B.unit

# ---- strands -------------------------------------------------------------------------------------------------------

# the picture's bands: (from, to, soft at the sides, soft at the root, hairs, how ragged the tips)
BANDS = {"sheet": (0.0, 0.40, False, False, 2600, 0.10), "root": (0.40, 0.70, False, True, 2000, 0.10), "lock": (0.70, 0.86, True, True, 760, 0.13), "thin": (0.86, 1.0, True, True, 190, 0.2)}


def tight(rng, shade, alpha, x0, x1, S, rag):
    """Small rings and arcs of hair over one another, dark between them."""
    shade[:, x0:x1], alpha[:, x0:x1] = 0.10, 0
    n = int((x1 - x0) * S / 42)
    a = np.linspace(0, 1, 26)
    for i in range(n):
        cx, cy = rng.uniform(x0, x1), rng.uniform(0, S * 0.985)
        r = rng.uniform(5, 13)
        t = rng.uniform(0, 6.28) + a * rng.uniform(3.0, 6.6)
        q = r * (1 - 0.35 * a)
        x, y = cx + np.cos(t) * q * rng.uniform(0.6, 1), cy + np.sin(t) * q
        v = 0.5 * (0.35 + 1.0 * i / n) * (0.75 + 0.5 * rng.random())
        lit = v * (0.75 + 0.45 * np.cos(t + 0.8))
        for dx, dy, w in ((0, 0, 1), (1, 0, 0.8), (0, 1, 0.8), (1, 1, 0.6)):
            xi, yi = np.clip(x.astype(int) + dx, x0, x1 - 1), np.clip(y.astype(int) + dy, 0, S - 1)
            shade[yi, xi] = shade[yi, xi] * (1 - w) + lit * w
            alpha[yi, xi] = np.maximum(alpha[yi, xi], w)
    y = np.arange(S)[:, None] / S
    z = gaussian_filter(rng.standard_normal((S, x1 - x0)), 7)
    alpha[:, x0:x1] = np.maximum(alpha[:, x0:x1] * (y < 0.97), y + 0.10 * z / z.std() < 0.86)


def strands(path, S=1024, curl=0.0, seed=2):
    """Colour: r shade, g root 0 .. tip 1; normal: r, g relief, b opacity. Roots at the top."""
    rng = np.random.default_rng(seed)
    shade, alpha, depth = np.zeros((S, S)), np.zeros((S, S)), np.full((S, S), -1.0)
    y = np.arange(S)
    t = y / (S - 1)
    walk = np.array([gaussian_filter1d(rng.standard_normal(S + 200), 70)[100:-100] for _ in range(160)])
    walk = walk / walk.std()
    for name, (u0, u1, side, root, n, rag) in BANDS.items():
        x0, x1 = int(u0 * S), int(u1 * S)
        W = x1 - x0
        nl = max(3, W // 22)
        locks = np.sort(rng.uniform(0, 1, nl))
        for i in range(n):
            z = rng.random()
            u = rng.uniform(0.0, 1.0) if not side else np.clip(rng.normal(0.5, 0.21), 0.04, 0.96)
            lock = int(np.argmin(np.abs(locks - u + rng.normal(0, 0.02))))
            lh = np.random.default_rng(lock * 7 + x0).random(3)
            end = u + (locks[lock] - u) * 0.65
            tip = 0.98 - rag * lh[0] - abs(rng.normal(0, rag * 0.6)) - (0.25 * abs(u - 0.5) if side else 0)
            start = -1 if not root else abs(rng.normal(0, 0.10 if side else 0.035)) + (0.06 if side else 0.02) * lh[1]
            wave = walk[(lock * 13 + i % 5) % 160] * 0.010 + walk[i % 160] * 0.004
            if curl:
                fr = curl * (0.75 + 0.5 * lh[2])
                wave = wave + (0.030 / max(W / S, 0.1) * 0.35) * np.sin(t * 2 * math.pi * fr + lh[0] * 9 + rng.normal(0, 0.4)) * np.clip(t * 8 + 0.3, 0, 1)
            x = x0 + W * np.clip(u + (end - u) * t ** 1.8 + wave, 0.004, 0.996)
            thick = rng.uniform(0.7, 1.5)
            v = 0.5 * (0.45 + 0.75 * rng.random() + 0.55 * (lh[1] - 0.5)) * (0.55 + 0.6 * z)
            for k in (-1, 0, 1, 2):
                xi = np.floor(x).astype(int) + k
                a = np.clip(thick * 0.8 - np.abs(xi - x), 0, 1) * np.clip((tip - t) / 0.05, 0, 1) * np.clip((t - start) / 0.03, 0, 1)
                ok = (a > 0.02) & (xi >= x0) & (xi < x1)
                yy, xx, aa = y[ok], xi[ok], a[ok]
                over = z >= depth[yy, xx]
                q = aa * np.where(over, 1.0, 0.25)
                shade[yy, xx] = np.where(alpha[yy, xx] < 0.01, v, shade[yy, xx] * (1 - q) + v * q)
                alpha[yy, xx] = np.maximum(alpha[yy, xx], aa)
                depth[yy, xx] = np.where(over & (aa > 0.5), z, depth[yy, xx])
        if curl and not side:
            tight(rng, shade, alpha, x0, x1, S, rag)
            continue
        if n > 700:     # felt under the hairs, so that a sheet holds together; it frays towards the tips
            lx = np.abs((np.arange(W) + 0.5) / W - 0.5) * 2
            fray = gaussian_filter(rng.standard_normal((S, W)), (70, 1.6))
            fray /= fray.std()
            felt = np.clip((0.80 - rag * 0.6 - t[:, None] + 0.055 * fray) / 0.06, 0, 1)
            if root:
                felt = felt * np.clip((t[:, None] - (0.13 if side else 0.055) + (0.05 if side else 0.022) * np.roll(fray, 31, 1)) / 0.03, 0, 1)
            if side:
                felt = felt * np.clip((0.80 - lx[None] + 0.06 * fray) / 0.10, 0, 1)
            q = slice(x0, x1)
            shade[:, q] = np.where(alpha[:, q] > 0.3, shade[:, q], 0.5 * (0.30 + 0.05 * fray))
            alpha[:, q] = np.maximum(alpha[:, q], felt)
    hit = np.where(alpha > 0.15, 0, -1)
    shade = B.spread(shade, hit)
    shade = np.clip(shade / np.average(shade[hit == 0]) * 0.5, 0, 1)
    r = srgb(shade)
    g = np.repeat(t[:, None], S, 1)
    soft = gaussian_filter(shade, (6, 1.2))
    nx = np.clip(np.gradient(soft, axis=1) * -9, -0.5, 0.5)
    # rows run downwards here; save() turns the picture, so give it upside down
    save(B.shrink(np.dstack([r, g, r]), 2)[::-1], path + "_c.webp", 80)
    save(B.shrink(np.dstack([0.5 + nx / 2, np.full((S, S), 0.5), np.clip(alpha * 1.1, 0, 1)]), 2)[::-1], path + "_n.webp", 82)


# ---- the skull -----------------------------------------------------------------------------------------------------

class Skull:
    def __init__(self, st, sex):
        self.st, self.sex = st, sex
        sk = st.skin[sex]
        self.v, self.n, self.tris = sk.v, B.smooth_on(sk.n, sk.tris, 4), sk.tris
        self.n = unit(self.n)
        self.J = {n: st.shape[sex].joints[INDEX[n]] for n in NAMES}
        reg = st.data.base["regions"]
        head = np.isin(reg, (0, 1))
        ht = self.tris[head[self.tris].all(1)]
        self.tree = BVHTree.FromPolygons(self.v.tolist(), self.tris.tolist())
        self.ht = ht
        self.scalp = np.load(f"{st.tmp}/marks_{sex}.npy") == 3
        self.scalp = B.smooth_on(self.scalp.astype(float), self.tris, 1)
        eye = self.J["eyeL"]
        hv = self.v[reg == 0]
        self.top = hv[:, 1].max()
        self.back = hv[:, 2].min()
        self.front = hv[(hv[:, 1] > eye[1] + 0.055)][:, 2].max()
        self.half = np.abs(hv[hv[:, 1] > eye[1] + 0.03][:, 0]).max()
        self.eye = eye
        self.mid = np.array([0, eye[1] + 0.035, (self.front + self.back) / 2])
        body = np.nonzero(reg != 255)[0]
        # the nearest point of the body for faces' axes
        self.near = lambda p: self.tris[self.tree.find_nearest(Vector(p))[2]]

    def roots(self, n, seed=1, where=None, dense=None):
        """Evenly scattered points of the scalp."""
        rng = np.random.default_rng(seed)
        t = self.ht[self.scalp[self.ht].min(1) > 0.45]
        a = np.linalg.norm(np.cross(self.v[t[:, 1]] - self.v[t[:, 0]], self.v[t[:, 2]] - self.v[t[:, 0]]), axis=1)
        k = rng.choice(len(t), n * 30, p=a / a.sum())
        r1, r2 = np.sqrt(rng.random(n * 30)), rng.random(n * 30)
        b = np.stack([1 - r1, r1 * (1 - r2), r1 * r2], 1)[:, :, None]
        p = (self.v[t[k]] * b).sum(1)
        nn = unit((self.n[t[k]] * b).sum(1))
        if where is not None:
            m = where(p)
            p, nn = p[m], nn[m]
        w = np.ones(len(p)) if dense is None else dense(p)
        # farthest first
        out = [0]
        d = np.linalg.norm(p - p[0], axis=1) * w
        while len(out) < min(n, len(p)):
            i = int(np.argmax(d))
            if d[i] < 1e-4:
                break
            out.append(i)
            d = np.minimum(d, np.linalg.norm(p - p[i], axis=1) * w)
        return p[out], nn[out]

    def away(self, p, gap):
        """Hold a point `gap` off head, neck and shoulders. Returns point and the skin's normal there."""
        q, n, i, d = self.tree.find_nearest(Vector(p))
        n = np.array(n)
        q = np.array(q)
        s = float((p - q) @ n)
        if s < gap:
            p = q + n * gap
        return p, n, s


def away_unit(x):
    return x / max(float(np.linalg.norm(x)), 1e-9)


def march(sk, p, n, flow, reach=0.4, extra=0.0, ds=0.006, lift=0.003, gravity=1.0, edge=0.5, least=0.0):
    """A path over the skull from p along flow until the scalp ends, then `extra` metres on, falling freely."""
    pts, nn = [p.copy()], [n]
    d = away_unit(flow(p, n, 0.0))
    gone, over = 0.0, None
    while gone < reach and len(pts) < 160:
        tri = sk.near(pts[-1])
        inside = sk.scalp[tri].mean() > edge or gone < least
        if over is None and not inside:
            over = gone
        if over is not None and gone - over >= extra:
            break
        want = flow(pts[-1], nn[-1], gone)
        if over is not None:
            k = min(1.0, (gone - over) / 0.05)
            want = away_unit(want) * (1 - 0.8 * k) + np.array([0, -1.0, 0]) * gravity * k
        d = away_unit(d * 0.55 + away_unit(want) * 0.45)
        q, m, off = sk.away(pts[-1] + d * ds, lift)
        if over is None:      # stay on the skull
            q = q - m * max(off - lift, 0) * 0.8
        d = away_unit(q - pts[-1])
        pts.append(q)
        k = min(max(off - 0.02, 0) / 0.05, 1)
        nn.append(away_unit(m * (1 - k) + away_unit((q - sk.mid) * [1, 0.1, 1]) * k))
        gone += ds
    return np.array(pts), np.array(nn)


def even_out(P, k):
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    t = np.linspace(0, d[-1], k)
    return np.stack([np.interp(t, d, P[:, c]) for c in range(3)], 1), d[-1]


def grow(sk, p, n, flow, length, steps, lift, gravity=1.0, stiff=0.5):
    """One lock: from its root along flow(p, n, s) over the skull, falling freely where the skull ends."""
    ds = length / steps
    pts, nn = [p + n * lift * 0.3], [n]
    d = away_unit(flow(p, n, 0.0))
    for i in range(1, steps + 1):
        s = i / steps
        want = flow(pts[-1], nn[-1], s)
        free = np.clip((np.linalg.norm(pts[-1] - pts[0])) / 0.12, 0, 1)
        d = away_unit(d * stiff + away_unit(want) * (1 - stiff) + np.array([0, -1, 0]) * gravity * 0.35 * free)
        q = pts[-1] + d * ds
        q, m, off = sk.away(q, lift * (0.35 + 0.65 * min(1, s * 1.6)))
        d = away_unit(q - pts[-1])
        pts.append(q)
        k = min(max(off - 0.02, 0) / 0.05, 1)
        nn.append(away_unit(m * (1 - k) + away_unit((q - sk.mid) * [1, 0.15, 1]) * k))
    return np.array(pts), np.array(nn)


class Head:
    """Sheets and ribbons of one style, collected."""

    def __init__(self, sk, seed=7):
        self.sk = sk
        self.V, self.F, self.UV, self.N = [], [], [], []
        self.n = 0
        self.rng = np.random.default_rng(seed)
        self.curly = False

    def sheet(self, paths, rows, thick, band="sheet", closed=False, repeat=3, v0=0.0, v1=1.0, lumps=0.0, round_=0.55, wave=None, soft=2):
        """Paths side by side become one skin of hair. thick(s, k): how far it stands off, s along (0..1), k which path (0..1)."""
        K = len(paths)
        P, Nn = np.zeros((K, rows, 3)), np.zeros((K, rows, 3))
        for i, (p, n) in enumerate(paths):
            P[i], _ = even_out(p, rows)
            q, _ = even_out(p, len(p))
            Nn[i] = unit(np.stack([np.interp(np.linspace(0, 1, rows), np.linspace(0, 1, len(n)), n[:, c]) for c in range(3)], 1))
        for _ in range(soft):      # neighbours even one another out
            m = "wrap" if closed else "nearest"
            P = 0.5 * P + 0.25 * (np.roll(P, 1, 0) + np.roll(P, -1, 0)) if closed else np.concatenate([P[:1], 0.5 * P[1:-1] + 0.25 * (P[2:] + P[:-2]), P[-1:]])
        s = np.linspace(0, 1, rows)
        k = np.linspace(0, 1, K, endpoint=not closed)
        T = np.array([[thick(a, b) for a in s] for b in k])
        if lumps:
            z = gaussian_filter(self.rng.standard_normal((K, rows)), (0.55, 2.4) if not self.curly else (0.8, 0.8), mode=["wrap" if closed else "nearest", "nearest"])
            T = T + z / z.std() * lumps * np.sin(np.pi * np.clip(s * 0.85 + 0.12, 0, 1))[None]
        P = P + Nn * T[:, :, None]
        if wave:
            amp, freq, ph = wave
            L = np.linalg.norm(np.diff(P, axis=1), axis=2).sum(1)[:, None] * s[None]
            t = unit(np.gradient(P, axis=1))
            sd = unit(np.cross(Nn, t))
            f = np.clip((L - 0.05) / 0.10, 0, 1) * amp
            a = 2 * np.pi * freq * L + ph + k[:, None] * 5
            P = P + sd * (f * np.sin(a))[:, :, None] + Nn * (f * 0.6 * np.cos(a * 1.0 + k[:, None] * 20))[:, :, None]
        u0, u1 = BANDS[band][:2]
        base = self.n
        for i in range(K + (1 if closed else 0)):
            x = (i / K * repeat * 2) % 2 if closed else (i / max(K - 1, 1) * repeat) % 2
            x = x if x <= 1 else 2 - x
            for j in range(rows):
                p = P[i % K, j]
                self.V.append(p)
                self.UV.append((u0 + (u1 - u0) * (0.03 + 0.94 * x), 1 - (0.006 + (v0 + (v1 - v0) * s[j]) * 0.985)))
        A = np.array(self.V[base:]).reshape(-1, rows, 3)
        if closed:
            tk = np.concatenate([A[1:2] - A[-2:-1], A[2:] - A[:-2], A[1:2] - A[-2:-1]])
        else:
            tk = np.gradient(A, axis=0)
        g = unit(np.cross(np.gradient(A, axis=1), tk))
        r = unit((A - self.sk.mid) * [1.0, 0.7, 1.0])
        sign = np.sign((g * np.concatenate([Nn, Nn[:1]])[: len(g)] ).sum(2).mean()) or 1.0
        self.N += list(unit(g * sign * (1 - round_) + r * round_).reshape(-1, 3))
        for i in range(len(A) - 1):
            for j in range(rows - 1):
                a = base + i * rows + j
                q = [a, a + 1, a + rows + 1, a + rows]
                self.F.append(q if sign > 0 else q[::-1])
        self.n += len(A) * rows
        return P

    def ribbon(self, pts, nn, wide, band="lock", v0=0.0, v1=1.0, bow=0.0, cross=1, round_=0.6):
        """A strip along pts, lying flat on the head; `bow` lifts its middle so that it is not flat (cross = 2)."""
        k = len(pts)
        t = unit(np.gradient(pts, axis=0))
        side = unit(np.cross(nn, t))
        up = unit(np.cross(t, side))
        w = (wide if callable(wide) else (lambda s: wide))
        base = self.n
        rows = cross + 1
        u0, u1 = BANDS[band][:2]
        if self.rng.random() < 0.5:
            u0, u1 = u1 - 0.004, u0 + 0.004
        for i in range(k):
            s = i / (k - 1)
            for j in range(rows):
                x = j / cross * 2 - 1
                p = pts[i] + side[i] * x * w(s) / 2 + up[i] * bow * (1 - x * x) * w(s)
                self.V.append(p)
                self.UV.append((u0 + (u1 - u0) * j / cross, 1 - (v0 + (v1 - v0) * s) * 0.985 - 0.006))
                r = away_unit((p - self.sk.mid) * [1.0, 0.8, 1.0])
                self.N.append(away_unit(up[i] * (1 - round_) + r * round_ + side[i] * x * 0.35))
        for i in range(k - 1):
            for j in range(cross):
                a = base + i * rows + j
                self.F.append([a, a + rows, a + rows + 1, a + 1])
        self.n += k * rows

    def tube(self, pts, radius, seg=6, turns=1.0, v=1.0):
        """A rope of hair (plait, bun, loc)."""
        k = len(pts)
        t = unit(np.gradient(pts, axis=0))
        ref = np.array([0.0, 0, 1])
        base = self.n
        a0 = unit(np.cross(t[0], ref) + 1e-6)
        for i in range(k):
            a0 = unit(a0 - t[i] * (a0 @ t[i]))
            b0 = np.cross(t[i], a0)
            s = i / (k - 1)
            r = radius(s) if callable(radius) else radius
            for j in range(seg + 1):
                a = 2 * math.pi * j / seg
                d = a0 * math.cos(a) + b0 * math.sin(a)
                self.V.append(pts[i] + d * r)
                self.N.append(d)
                self.UV.append((0.02 + 0.10 * j / seg, 1 - (0.03 + 0.6 * ((s * v) % 1.0001))))
        for i in range(k - 1):
            for j in range(seg):
                a = base + i * (seg + 1) + j
                self.F.append([a, a + 1, a + seg + 2, a + seg + 1])
        self.n += k * (seg + 1)

    def part(self, levels, tail_from=None):
        sk = self.sk
        V, N = np.array(self.V), np.array(self.N)
        W = np.zeros((len(V), len(NAMES)))
        y0 = sk.J["head"][1] - 0.005 if tail_from is None else tail_from
        low = np.clip((y0 - V[:, 1]) / 0.12, 0, 1) if np.isscalar(y0) else y0(V)
        W[:, INDEX["head"]] = 1 - low
        W[:, INDEX["hairTail"]] = low
        shape = sk.st.shape[sk.sex]
        ids = np.array([sk.near(p) for p in V])
        ax = {a: shape.axes[a][ids].mean(1) for a in AX_HEAD}
        t = np.array([(f[0], f[i], f[i + 1]) for f in self.F for i in (1, 2)])
        ax = {a: B.smooth_on(d, t, 2) for a, d in ax.items()}
        ao = B.hollow(V, N, [(sk.v, sk.tris), (V, t)], 0.035, 24)
        ao = B.smooth_on(ao, t, 1)
        return Part(V, [(f, f) for f in self.F], np.array(self.UV), W, ax, None, 0, levels, normal=N, ao=np.clip(0.25 + 1.1 * ao, 0, 1), uv_weight=0.25, norm_weight=0.12)


# ---- styles ---------------------------------------------------------------------------------------------------------

STYLES = {}


def style(name, sexes, sheet="hair_smooth", levels=(1700, 480, 140)):
    def on(f):
        for s in sexes:
            STYLES[f"{s}_hair_{name}"] = (f, s, sheet, levels)
        return f
    return on


class Do:
    """What a hairdresser needs: the crown, the line round the scalp, a parting."""

    def __init__(self, h, sk):
        self.h, self.sk = h, sk
        self.crown = self.on([0.004, sk.top, sk.back + 0.055])
        eye = sk.eye[1]
        self.tops = lambda p: float(np.clip((p[1] - eye - 0.035) / 0.05, 0, 1))

    def on(self, p):
        q, n, _, _ = self.sk.tree.find_nearest(Vector(p))
        return np.array(q), np.array(n)

    def rays(self, K, extra=0.0, centre=None, start=0.006, swirl=0.25, flow=None, edge=0.5, gravity=1.0, a0=0.0, a1=2 * math.pi, lift=0.002, reach=0.4):
        """From the crown outwards in all directions to the hairline. k = 0 forehead, 0.25 her left ear, 0.5 nape."""
        c, n = centre or self.crown
        x = away_unit(np.cross(n, [1.0, 0, 0]))
        fwd = away_unit(np.array([0, 0, 1.0]) - n * n[2])
        left = away_unit(np.cross(n, fwd)) * (1 if np.cross(n, fwd)[0] > 0 else -1)
        out = []
        for i in range(K):
            a = a0 + (a1 - a0) * i / (K if a1 - a0 > 6.2 else K - 1)
            d0 = fwd * math.cos(a) + left * math.sin(a)

            def f(p, m, s, d0=d0):
                ray = p - c
                ray = ray - m * (ray @ m)
                d = away_unit(ray) + 0.15 * d0 if np.linalg.norm(ray) > 0.012 else d0
                d = away_unit(d)
                d = d + np.cross(m, d) * swirl * (1 - min(s / 0.08, 1))
                if flow is not None:
                    d = flow(p, m, s, d)
                return d
            e = extra(i / K) if callable(extra) else extra
            p0, n0 = self.on(c + d0 * start)
            out.append(march(self.sk, p0, n0, f, extra=e, edge=edge, gravity=gravity, lift=lift, reach=reach, least=0.03))
        return out

    def rim(self, K, a0=0.0, a1=2 * math.pi, back=0.004):
        """Points on the hairline, by direction round the head (0 forehead, a quarter her left)."""
        rays = self.rays(K, swirl=0.0, a0=a0, a1=a1)
        out = []
        for p, n in rays:
            i = max(0, len(p) - 1 - int(back / 0.006))
            out.append((p[i], n[i]))
        return out

    def parting(self, x, K, front=None, rear=None):
        """Points along a parting from forehead to crown."""
        sk = self.sk
        z1 = (sk.front - 0.012) if front is None else front
        z0 = (sk.back + 0.045) if rear is None else rear
        out = []
        for z in np.linspace(z1, z0, K):
            t = (z - z0) / (z1 - z0)
            xx = x * (0.35 + 0.65 * t)
            hit = sk.tree.ray_cast(Vector((xx, sk.top + 0.1, z)), Vector((0, -1, 0)))
            out.append((np.array(hit[0]), np.array(hit[1])))
        # the first one must lie in the scalp
        return out


def comb(over, down=0.6, back=0.35, forward=0.0):
    def flow(p, n, s):
        d = np.array([over, -down * min(1, s / 0.06), -back])
        return d - n * (d @ n)
    return flow


def locks(h, roots, flow, length, steps, lift, wide, band="lock", gravity=1.0, stiff=0.5, jitter=0.12, wave=None, v1=1.0, cross=1, bow=0.0, over=0.006):
    rng = h.rng
    for p, n in zip(*roots):
        L = (length(p) if callable(length) else length) * rng.uniform(0.86, 1.12)
        f = (lambda a, b, s, q=rng.normal(0, jitter, 3): flow(a, b, s) + q * 0.6)
        l = lift(p) if callable(lift) else lift
        pts, nn = grow(h.sk, p, n, f, L, steps, l * rng.uniform(0.85, 1.25), gravity, stiff)
        if over is not None:        # not beyond the hairline
            out = [h.sk.scalp[h.sk.near(q)].mean() < 0.45 for q in pts]
            if out[0]:
                continue
            if any(out):
                i = out.index(True)
                ds = L / steps
                k = i - 1 + min(1.0, (over + ds * 0.5) / ds)
                if k * ds < 0.014:
                    continue
                g = np.linspace(0, k, steps + 1)
                pts = np.stack([np.interp(g, np.arange(steps + 1), pts[:, c]) for c in range(3)], 1)
                nn = unit(np.stack([np.interp(g, np.arange(steps + 1), nn[:, c]) for c in range(3)], 1))
        if wave:
            amp, freq = wave
            t = unit(np.gradient(pts, axis=0))
            sd = np.cross(nn, t)
            s = np.linspace(0, 1, len(pts))
            ph = rng.uniform(0, 0.9) + p[0] * 6
            k = np.clip((s * L - 0.05) / 0.10, 0, 1)
            pts = pts + sd * (amp * np.sin(2 * math.pi * freq * s * L + ph) * k)[:, None] + nn * (amp * 0.5 * np.cos(2 * math.pi * freq * s * L + ph) * k)[:, None]
        w = wide * rng.uniform(0.8, 1.2)
        h.ribbon(pts, nn, lambda s: w * (1 - 0.2 * s), band, bow=bow, cross=cross, v1=v1)


hump = lambda s, a=0.12, b=0.25: float(np.clip(s / a, 0, 1) ** 0.6 * np.clip((1 - s) / b, 0, 1) ** 0.6)


def crop(h, sk, top, sides, fringe=0.0, forward=0.5, lumps=0.0018, n=170, nape=0.0, wide=0.011, jitter=0.16, long=0.058):
    """Short hair from the crown: `top` and `sides` metres thick."""
    d = Do(h, sk)

    def flow(p, m, s, r):
        k = d.tops(p)
        return r + np.array([0, 0, forward]) * k + np.array([0, 0, -0.5]) * (1 - k) * (p[2] > sk.mid[2])
    ex = lambda k: (fringe if k < 0.09 or k > 0.91 else 0.003) if not (0.35 < k < 0.65) else nape
    rays = d.rays(32, extra=ex, flow=flow, swirl=0.4)

    def thick(s, k):
        a = math.cos(k * 2 * math.pi) * 0.5 + 0.5          # 1 forehead, 0 nape
        body = top * (1 - s ** 2) + sides * s ** 2
        return 0.001 + body * np.clip((1 - s) / 0.22, 0.12 + 0.2 * a ** 4, 1) ** 0.7
    h.sheet(rays, 9, thick, closed=True, repeat=5, lumps=lumps)
    r = sk.roots(n, 5)
    base = lambda p, m, s: flow(p, m, s, away_unit((p - d.crown[0]) - m * ((p - d.crown[0]) @ m)))
    T = lambda p: sides + (top - sides) * d.tops(p)
    locks(h, r, base, lambda p: 0.020 + (long - 0.020) * d.tops(p), 3, lambda p: 0.002 + T(p) * 1.02, wide, jitter=jitter, gravity=0.35)


@style("short", "m")
def short(h, sk):
    crop(h, sk, 0.016, 0.006)


@style("pixie", "f")
def pixie(h, sk):
    crop(h, sk, 0.022, 0.011, fringe=0.020, forward=0.35, nape=0.012, n=170, wide=0.013, long=0.07)
    side_fringe(h, sk, 0.035, 0.085, 22)


def side_fringe(h, sk, x, length, n):
    d = Do(h, sk)
    for i in range(n):
        p, m = d.on([x - 0.004 * i, sk.top, sk.front - 0.016 - 0.0012 * (i % 5)])
        f = lambda a, b, s: (lambda q: q - b * (q @ b))(np.array([-1.0, -0.25 - 1.0 * s, 0.35]))
        pts, nn = grow(sk, p, m, f, length * h.rng.uniform(0.85, 1.1), 5, 0.012 + 0.003 * h.rng.random(), 0.7, 0.55)
        h.ribbon(pts, nn, 0.015, "lock")


def parted(h, sk, x, extra, thick, rows=12, over=1.0, back=0.35, K=15, layers=1, wave=None, lumps=0.001, repeat=3, n=26, lock_len=0.12, down=0.7, fringe_back=0.15):
    """Hair from a parting to both sides, `extra` metres past the hairline."""
    d = Do(h, sk)
    P = d.parting(x, K)
    # past the crown the parting ends and the hair falls to the back
    crown, cn = P[-1]
    out = []
    for side in (1, -1):
        paths = []
        for i, (p, n) in enumerate(P):
            t = i / (K - 1)
            b = back + 0.5 * max(0, 0.25 - t) * (-1 if fringe_back < 0 else 1)
            f = lambda a, m, s, b=b: (lambda q: q - m * (q @ m))(np.array([side * over, -down * min(1, s / 0.05), -b * (1.0 if s < 0.10 else 0.5)]))
            e = extra(t, side) if callable(extra) else extra
            paths.append(march(sk, p + np.array([side * 0.001, 0, 0]), n, f, extra=e, reach=0.9))
        for i in range(1, 7):       # round the back
            a = i / 6 * math.pi / 2
            dr = np.array([side * math.cos(a), 0, -math.sin(a)])
            f = lambda q, m, s, dr=dr: (lambda w: w - m * (w @ m))(dr + np.array([0, -down * min(1, s / 0.05), 0]))
            e = extra(1.0 + i / 6, side) if callable(extra) else extra
            paths.append(march(sk, crown, cn, f, extra=e, reach=0.9))
        for l in range(layers):
            q = (l + 1) / layers
            h.sheet(paths, rows, lambda s, k, q=q: thick(s, k) * q, repeat=repeat, lumps=lumps, wave=wave)
        out.append(paths)
    return out


@style("side", "m")
def side(h, sk):
    """A gentleman's parting."""
    x = 0.040
    th = lambda s, k: 0.0015 + 0.020 * hump(s, 0.10, 0.35) * (1 - 0.3 * k)
    parted(h, sk, x, 0.003, th, rows=10, over=1.0, back=0.30, K=14, down=0.5, repeat=4)
    d = Do(h, sk)
    r = sk.roots(120, 5, where=lambda p: p[:, 1] > sk.eye[1] + 0.012)
    f = lambda p, n, s: (lambda q: q - n * (q @ n))(np.array([-1.0 if p[0] < x else 0.8, -0.25, -0.25]))
    locks(h, r, f, lambda p: 0.03 + 0.05 * d.tops(p), 4, lambda p: 0.004 + 0.017 * d.tops(p), 0.012, jitter=0.08, gravity=0.3)


def swept_back(h, sk, high, sides, lumps=0.0018, n=40):
    """From the forehead straight back."""
    d = Do(h, sk)
    rim = d.rim(26, -math.pi * 0.62, math.pi * 0.62)
    paths = []
    end = np.array([0, sk.eye[1] - 0.035, sk.back])
    for i, (p, n0) in enumerate(rim):
        a = (i / 25 - 0.5) * 2
        def f(q, m, s, a=a):
            w = np.array([-0.25 * a * (1 if s > 0.08 else 0), 0.55 * abs(a) ** 2 * (s < 0.03) - 0.5 * (q[2] < sk.mid[2] - 0.03), -1.0])
            return w - m * (w @ m)
        paths.append(march(sk, p, n0, f, extra=0.006, reach=0.36, least=0.03))
    def th(s, k):
        a = 1 - abs(k - 0.5) * 2
        front = high * np.clip(a * 1.7, 0, 1) ** 1.2
        return 0.001 + (sides * (1 - a) + front * np.clip(1.15 - s, 0.35, 1)) * np.clip(s / 0.10, 0, 1) ** 0.55 * np.clip((1 - s) / 0.15, 0.1, 1)
    h.sheet(paths, 12, th, "root", repeat=5, lumps=lumps)
    r = sk.roots(n * 3, 5, where=lambda p: p[:, 1] > sk.eye[1] + 0.02)
    f = lambda p, m, s: (lambda q: q - m * (q @ m))(np.array([p[0] * 1.5, -0.3 * (p[2] < sk.mid[2]), -1.0]))
    locks(h, r, f, 0.075, 4, lambda p: 0.003 + high * 0.66 * d.tops(p) * float(np.clip((p[2] - sk.back) / (sk.front - sk.back), 0.45, 1)), 0.013, jitter=0.06, gravity=0.3)


@style("swept", "mf")
def swept(h, sk):
    swept_back(h, sk, 0.017, 0.007)


@style("pomp", "m")
def pomp(h, sk):
    swept_back(h, sk, 0.040, 0.006, lumps=0.0008, n=46)


@style("balding", "m")
def balding(h, sk):
    """A wreath."""
    d = Do(h, sk)
    paths = []
    for i in range(24):
        a = math.pi * (0.36 + 1.28 * i / 23)
        dr = np.array([math.sin(a), 0, math.cos(a)])
        hit = sk.tree.ray_cast(Vector(sk.mid + np.array([0, 0.018, 0]) + dr * 0.3), Vector(-dr))
        f = lambda q, m, s: (lambda w: w - m * (w @ m))(np.array([0, -1.0, -0.35]))
        paths.append(march(sk, np.array(hit[0]), np.array(hit[1]), f, extra=0.004, reach=0.2))
    h.sheet(paths, 7, lambda s, k: 0.001 + 0.009 * hump(s, 0.25, 0.3), "root", repeat=6, lumps=0.001)
    h.sheet(paths, 5, lambda s, k: 0.001 + 0.004 * hump(s, 0.25, 0.3), "root", repeat=5)
    r = sk.roots(44, 5, where=lambda p: (p[:, 1] < sk.mid[1] + 0.012) & (p[:, 2] < sk.mid[2] + 0.055))
    locks(h, r, lambda p, m, s: (lambda q: q - m * (q @ m))(np.array([0, -1.0, -0.4])), 0.035, 3, 0.008, 0.022, jitter=0.2, gravity=0.3)


def hang(p, n, s, x, back):
    """Over the side of the head, then straight down."""
    k = 1 - min(1.0, s / 0.28)
    q = np.array([0.95 * k * np.sign(p[0] - x) - 0.10 * (1 - k) * np.sign(p[0]), -0.45 - 1.2 * (1 - k), back * k + 0.0])
    return q - n * (q @ n) * (0.4 + 0.6 * k)


def long_len(sk, end):
    """How far hair must go past the hairline to end at height `end`."""
    return lambda t, side: max(0.03, sk.eye[1] - 0.01 - end + 0.02 * math.sin(t * 9 + side))


@style("long", "f", levels=(2000, 560, 160))
def long(h, sk):
    end = sk.J["top"][1] - 0.01
    th = lambda s, k: 0.002 + 0.012 * hump(s, 0.10, 0.9)
    parted(h, sk, 0.012, long_len(sk, end), th, rows=15, over=1.0, back=0.42, K=11, down=0.8, repeat=4, lumps=0.0015, layers=2)
    r = sk.roots(64, 5, where=lambda p: p[:, 1] > sk.eye[1] + 0.03)
    f = lambda p, n, s: hang(p, n, s, 0.012, -0.35)
    locks(h, r, f, lambda p: p[1] - end + 0.05, 7, 0.013, 0.018, jitter=0.05, stiff=0.6, over=None)


@style("wavy", "f", levels=(2100, 580, 160))
def wavy(h, sk):
    end = sk.J["top"][1] + 0.02
    th = lambda s, k: 0.002 + 0.020 * hump(s, 0.12, 0.9)
    parted(h, sk, 0.034, long_len(sk, end), th, rows=17, over=1.0, back=0.32, K=11, down=0.75, repeat=4, lumps=0.003, wave=(0.010, 9.0, 0.0))
    r = sk.roots(60, 5, where=lambda p: p[:, 1] > sk.eye[1] + 0.02)
    f = lambda p, n, s: hang(p, n, s, 0.034, -0.3)
    locks(h, r, f, lambda p: p[1] - end + 0.05, 9, 0.022, 0.020, jitter=0.08, stiff=0.6, over=None, wave=(0.012, 9.0))


@style("bob", "f")
def bob(h, sk):
    end = sk.J["neck"][1] + 0.035
    th = lambda s, k: 0.002 + 0.018 * hump(s, 0.10, 1.0)
    parted(h, sk, 0.026, long_len(sk, end), th, rows=13, over=1.0, back=0.22, K=12, down=0.8, repeat=4, lumps=0.0008)
    r = sk.roots(80, 5, where=lambda p: p[:, 1] > sk.eye[1] + 0.03)
    f = lambda p, n, s: hang(p, n, s, 0.026, -0.15)
    locks(h, r, f, lambda p: p[1] - end + 0.02, 5, 0.019, 0.017, jitter=0.03, stiff=0.6, over=None)


def gathered(h, sk, G, thick=0.008, loose=0.0, n=26):
    """All hair combed from the hairline to the point G."""
    d = Do(h, sk)
    rim = d.rim(34)
    paths = []
    for i, (p, m) in enumerate(rim):
        def f(q, mm, s):
            w = away_unit(G - q)
            if q[2] > sk.mid[2] and G[1] < sk.top - 0.05:      # over the head, not through it
                w = w + np.array([0, 0.45, -0.2])
            return w - mm * (w @ mm)
        L = 0.03
        pts, nn = [p], [m]
        dd = away_unit(f(p, m, 0))
        for _ in range(70):
            if np.linalg.norm(pts[-1] - G) < 0.020:
                break
            dd = away_unit(dd * 0.4 + away_unit(f(pts[-1], nn[-1], 0)) * 0.6)
            q, mm, off = sk.away(pts[-1] + dd * 0.006, 0.002)
            if off > 0.002 and np.linalg.norm(q - G) > 0.035:
                q = q - mm * (off - 0.002) * 0.8
            pts.append(q); nn.append(mm)
        paths.append((np.array(pts), np.array(nn)))
    th = lambda s, k: 0.0008 + thick * np.clip(s / 0.35, 0, 1) ** 0.8 + loose * (0.5 + 0.5 * math.cos(k * 2 * math.pi)) * math.sin(math.pi * min(1, s * 1.1)) ** 1.0
    h.sheet(paths, 11, th, "root", closed=True, repeat=5, lumps=0.0008, v1=0.62)
    r = sk.roots(70, 5)
    T = lambda p: thick + 0.0015 + loose * d.tops(p) * 0.8
    f = lambda q, m, s: (lambda w: w - m * (w @ m))(away_unit(G - q) + (np.array([0, 0.45, -0.2]) if q[2] > sk.mid[2] and G[1] < sk.top - 0.05 else 0))
    locks(h, r, f, lambda p: min(0.10, max(0.03, 0.85 * float(np.linalg.norm(G - p)))), 4, T, 0.012, jitter=0.03, gravity=0.0)
    return paths


def knot(h, G, out, r, n=14, wide=0.024, seed=3):
    """Ropes of hair wound round a ball."""
    a = away_unit(np.cross(out, [0.0, 0, 1.0]) if abs(out[2]) < 0.9 else np.cross(out, [0, 1.0, 0]))
    b = np.cross(out, a)
    rng = np.random.default_rng(seed)
    # the ball under them
    rings, seg = 7, 12
    P = []
    for i in range(seg):
        th = 2 * math.pi * i / seg
        lat = np.linspace(-1.2, 1.5, rings)
        p = np.array([G + out * (r * 0.62 + r * 0.62 * math.sin(l)) + (a * math.cos(th + 0.5 * l) + b * math.sin(th + 0.5 * l)) * r * 0.92 * max(math.cos(l), 0.05) for l in lat])
        P.append((p, unit(p - (G + out * r * 0.62))))
    h.sheet(P, rings, lambda s, k: 0.0, "sheet", closed=True, repeat=3, v1=0.6, round_=0.0, soft=0)
    for i in range(n):
        ph = rng.uniform(0, 6.28)
        lat = rng.uniform(-0.7, 1.0)
        th = np.linspace(0, rng.uniform(2.4, 4.4), 8)
        l = lat + 0.35 * np.sin(th * 0.8 + i)
        p = np.array([G + out * (r * 0.62 + r * 0.66 * math.sin(q)) + (a * math.cos(t + ph) + b * math.sin(t + ph)) * r * 1.02 * max(math.cos(q), 0.1) for t, q in zip(th, l)])
        h.ribbon(p, unit(p - (G + out * r * 0.62)), lambda s: wide * math.sin(math.pi * (0.12 + 0.76 * s)) ** 0.5, "lock", bow=0.22, cross=2, v0=0.06, v1=0.72, round_=0.0)


@style("updo", "f")
def updo(h, sk):
    G = np.array([0, sk.top - 0.045, sk.back + 0.010])
    gathered(h, sk, G, 0.006, 0.007)
    knot(h, G, away_unit(np.array([0, 0.5, -1.0])), 0.040, 16)
    d = Do(h, sk)
    for s in (1, -1):         # a loose curl before each ear
        p, m = d.on([s * 0.062, sk.eye[1] + 0.035, sk.eye[2] - 0.022])
        pts, nn = grow(sk, p, m, lambda a, b, q: np.array([0.0, -1.0, 0.05]), 0.12, 9, 0.006, 1.0, 0.5)
        q = np.linspace(0, 1, 10)
        pts = pts + np.stack([np.sin(q * 11) * 0.005 * q * s, 0 * q, np.cos(q * 11) * 0.006 * q], 1)
        h.ribbon(pts, nn, 0.012, "lock")


@style("bun", "mf")
def bun(h, sk):
    G = np.array([0, sk.eye[1] + 0.02, sk.back - 0.004]) if sk.sex == "f" else np.array([0, sk.top - 0.05, sk.back + 0.012])
    gathered(h, sk, G, 0.0045)
    knot(h, G, away_unit(np.array([0, 0.15, -1.0])), 0.036 if sk.sex == "f" else 0.026, 14, 0.022)


@style("ponytail", "mf")
def ponytail(h, sk):
    G = np.array([0, sk.top - 0.055, sk.back + 0.006]) if sk.sex == "f" else np.array([0, sk.eye[1] - 0.01, sk.back + 0.002])
    gathered(h, sk, G, 0.0045)
    end = sk.J["top"][1] + 0.03
    L = G[1] - end
    paths, K = [], 12
    for i in range(K):
        a = 2 * math.pi * i / K
        s = np.linspace(0, 1, 14)
        r = 0.012 + 0.024 * np.sin(np.pi * np.clip(s * 0.8 + 0.08, 0, 1))
        cz = G[2] - 0.012 - 0.050 * np.sin(np.pi * np.clip(s * 0.75, 0, 1))
        cy = G[1] + 0.018 * np.sin(np.pi * np.clip(s * 4, 0, 1)) - L * s ** 1.15
        p = np.stack([np.cos(a) * r, cy + 0 * r, cz + np.sin(a) * r * 0.75], 1)
        paths.append((p, unit(np.stack([np.cos(a) * np.ones(14), 0 * s, np.sin(a) * np.ones(14)], 1))))
    h.sheet(paths, 14, lambda s, k: 0.0, "sheet", closed=True, repeat=2, round_=0.0, lumps=0.002, soft=0)
    h.sheet(paths, 10, lambda s, k: -0.008, "sheet", closed=True, repeat=2, round_=0.0, soft=0)
    ring(h, G + np.array([0, 0.004, -0.010]), away_unit(np.array([0, 0.5, -1.0])), 0.016)


def ring(h, c, axis, r):
    a = away_unit(np.cross(axis, [1.0, 0, 0]))
    b = np.cross(axis, a)
    th = np.linspace(0, 2 * math.pi, 13)
    h.tube(np.array([c + (a * math.cos(t) + b * math.sin(t)) * r for t in th]), 0.0045, 5)


@style("braid", "f")
def braid(h, sk):
    G = np.array([0, sk.eye[1] - 0.030, sk.back + 0.006])
    gathered(h, sk, G, 0.005, 0.003)
    end = sk.J["chest"][1] + 0.02
    L = G[1] - end
    n = 44
    s = np.linspace(0, 1, n)
    back = np.array([sk.away(np.array([0, G[1] - L * q, sk.back - 0.03]), 0.018)[0][2] for q in s])
    back = np.minimum(gaussian_filter1d(back, 3), G[2] - 0.004)
    mid = np.stack([0.010 * np.sin(s * 3), G[1] - L * s, back], 1)
    for k in range(3):
        a = 2 * math.pi * (k / 3 + s * 6.0)
        w = 0.013 * (1 - 0.45 * s)
        p = mid + np.stack([np.sin(a) * w, 0 * s, np.sin(2 * a) * w * 0.55], 1)
        h.tube(p, lambda q: 0.0125 * (1 - 0.45 * q), 5)
    ring(h, mid[-3], np.array([0, 1.0, 0]), 0.008)
    tuft = [(np.stack([mid[-1, 0] + math.cos(t) * np.linspace(0.006, 0.010, 5), mid[-1, 1] - np.linspace(-0.01, 0.06, 5), mid[-1, 2] + math.sin(t) * np.linspace(0.006, 0.010, 5)], 1), np.tile([math.cos(t), 0, math.sin(t)], (5, 1))) for t in np.linspace(0, 2 * math.pi, 8, endpoint=False)]
    h.sheet(tuft, 5, lambda s, k: 0.0, closed=True, repeat=1, round_=0.0, v0=0.4, soft=0)


@style("locs", "mf", "hair_smooth", (2400, 640, 180))
def locs(h, sk):
    d = Do(h, sk)
    gathered_ = d.rays(24, extra=0.0, swirl=0.1)
    h.sheet(gathered_, 7, lambda s, k: 0.004, closed=True, repeat=4)
    p, n = sk.roots(58, 4)
    end = sk.J["neck"][1] + (0.03 if sk.sex == "m" else -0.06)
    for a, m in zip(p, n):
        f = lambda q, mm, s: (lambda w: w - mm * (w @ mm))(np.array([a[0] * 7, -0.5, -0.25 if a[2] < sk.front - 0.03 else 0.0]))
        pts, _ = grow(sk, a, m, f, max(0.05, a[1] - end) * h.rng.uniform(0.85, 1.08), 7, 0.012 * h.rng.uniform(0.7, 1.4), 1.0, 0.45)
        h.tube(pts, lambda s: 0.0062 * (1 - 0.35 * s ** 3), 4)


def cloud(h, sk, top, side_, lumps, sheet_repeat=6, layers=(1.0,), n=0, nape=0.0, wide=0.035, extra=0.0):
    d = Do(h, sk)
    rays = d.rays(34, extra=extra, swirl=0.0)
    def th(s, k):
        a = math.cos(k * 2 * math.pi) * 0.5 + 0.5
        body = top * math.cos(s * 1.25) + side_ * math.sin(s * 1.45)
        return body * np.clip((1 - s) / 0.16, 0.10, 1) ** 0.6
    for q in layers:
        h.sheet(rays, 12, lambda s, k, q=q: th(s, k) * q, closed=True, repeat=sheet_repeat, lumps=lumps, round_=0.35)
    if n:
        r = sk.roots(n, 5)
        for p, m in zip(*r):
            t = away_unit(np.cross(m, h.rng.standard_normal(3)))
            L = h.rng.uniform(0.035, 0.055)
            off = top * d.tops(p) + side_ * (1 - d.tops(p))
            c = p + m * off * 0.92
            pts = np.array([c + t * L * x - m * 0.35 * L * (x * 2) ** 2 for x in np.linspace(-0.5, 0.5, 4)])
            h.ribbon(pts, np.tile(m, (4, 1)), wide, "lock", round_=0.8)


@style("afro", "mf", "hair_curly", (1700, 480, 140))
def afro(h, sk):
    cloud(h, sk, 0.052, 0.050, 0.0035, n=150, wide=0.03)


@style("curly", "mf", "hair_curly", (1900, 520, 150))
def curly(h, sk):
    if sk.sex == "m":
        cloud(h, sk, 0.028, 0.012, 0.0045, n=150, wide=0.024)
    else:
        end = sk.J["neck"][1] - 0.03
        th = lambda s, k: 0.002 + 0.034 * hump(s, 0.12, 0.8)
        parted(h, sk, 0.02, long_len(sk, end), th, rows=13, over=1.0, back=0.25, K=11, down=0.7, repeat=5, lumps=0.006)
        r = sk.roots(60, 5)
        f = lambda p, n, s: hang(p, n, s, 0.02, -0.2)
        locks(h, r, f, lambda p: max(0.05, p[1] - end) + 0.02, 6, 0.032, 0.036, jitter=0.25, stiff=0.6, over=None, wave=(0.008, 14.0))


TAIL = {}


def build(st, name, out, tmp):
    f, sex, sheet, levels = STYLES[name]
    st.tmp = tmp
    import os
    if not os.path.exists(f"{out}/tex/{sheet}_c.webp"):
        strands(f"{out}/tex/{sheet}", curl=0.0 if sheet == "hair_smooth" else 9.0)
        st.layer(sheet)
    sk = Skull(st, sex)
    h = Head(sk)
    h.curly = sheet == "hair_curly"
    f(h, sk)
    p = h.part(levels, TAIL.get(name))
    print("  hair has", len(p.tris), "triangles", flush=True)
    simplify([p], tmp, name)
    st.add(name, write(f"{out}/piece/{name}.bin", name, [p], [{"name": "hair", "kind": 2, "paint": "hair", "paint2": "tip", "share": 0.4, "rough": 0.85 if h.curly else 0.5}], sheet, {"sex": sex}))
