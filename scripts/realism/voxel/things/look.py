"""Path traced pictures of the voxel things in seconds, with a small tracer of our own (no Blender render).
    python look.py out.png [-a turn] [-p pitch] [-c cols] [-w tile width] [-q samples] [-z zoom] [-x x,y,z to look at] [-f far level] [-l leanest level] [-t true sizes in one row] [-d #hex dye] NAME[@turn]…   (NAME. = a whole module)
"""
import math, os, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE]
import numpy as np
from numba import njit, prange, set_num_threads
import vkit
from vkit import V, REG, STUFFS, PROPS
from PIL import Image

ART = {'p_art': 'p_art_c', 'p_print': 'p_art_c', 'p_screen': 'p_art_c', 'p_layout': 'p_game_c', 'p_card': 'p_game_c', 'p_slot': 'p_game_c', 'p_flame': 'p_flame_c', 'p_leaf': 'p_leaf_c'}
SHEETS = ['p_art_c', 'p_game_c', 'p_flame_c', 'p_leaf_c']; ROOT = os.path.abspath(HERE + '/../../../..')


def sharp(g):
    """the sharp parts: triangles, uv, colour, material row (kind 0 plain 1 glass 2 shines, rough, metal, sheet)"""
    import kit
    if g is None or not g.parts: return np.zeros((0, 3, 3)), np.zeros((0, 3, 2)), np.zeros((0, 4)), np.zeros((0, 4))
    T = []; U = []; C = []; M = []
    for p in g.parts:
        i = 0; n = kit.NAMES[p.m]; m = kit.MATS[n]; row = (1 if m.get('glass') else 2 if m.get('glow') else 0, m['rough'], m['metal'], SHEETS.index(ART[n]) if n in ART else -1)
        for f in p.f:
            for j in range(1, len(f) - 1): T.append(p.v[[f[0], f[j], f[j + 1]]] @ vkit.SWAP.T); U.append(p.uv[[i, i + j, i + j + 1]]); c = (p.c if p.c.ndim == 1 else p.c[i:i + len(f)].mean(0)).copy(); c[:3] *= m.get('glow', 1); C.append(c); M.append(row)
            i += len(f)
    return np.array(T), np.array(U), np.array(C), np.array(M, float)


def tree(T):
    """boxes in a tree over the triangles"""
    n = len(T)
    if not n: return np.zeros((1, 6)) + (9e9, 9e9, 9e9, -9e9, -9e9, -9e9), np.zeros((1, 3), int), np.zeros(0, int)
    lo = T.min(1); hi = T.max(1); mid = (lo + hi) / 2; B = []; N = []; O = []
    def go(ix):
        k = len(B); B.append(np.r_[lo[ix].min(0), hi[ix].max(0)]); N.append(None)
        if len(ix) <= 4: N[k] = (-1, len(O), len(ix)); O.extend(ix); return k
        a = np.argmax(np.ptp(mid[ix], axis=0)); o = ix[np.argsort(mid[ix, a], kind='stable')]; h = len(o) // 2; l = go(o[:h]); r = go(o[h:]); N[k] = (l, r, 0); return k
    sys.setrecursionlimit(9999); go(np.arange(n)); return np.array(B), np.array(N), np.array(O)


@njit(cache=True, fastmath=True)
def sky(x, y, z):
    """a bright hall: lit panels overhead, pale walls, two tall windows, a darker floor line"""
    if y > .05:
        u = x / y; w = z / y; b = 1.0 if (abs(u % 1.3 - .65) < .22 and abs((w + .4) % 1.5 - .75) < .3 and abs(u) < 3.4 and abs(w) < 3.4) else 0.
        return .55 + 5.5 * b, .52 + 5.1 * b, .47 + 4.4 * b
    a = math.atan2(x, z); q = 2.2 if (abs(a + .9) < .16 or abs(a - 1.9) < .2) and y > -.02 else 0.; s = .30 + .35 * max(0., y * 8 + .4) ; return s * 1.06 + q, s + q, s * .9 + q * .98


@njit(cache=True, fastmath=True)
def grid(A, ox, oy, oz, dx, dy, dz, far):
    """walks through the cells -> distance (cells), axis, tone"""
    nx, ny, nz = A.shape; t0 = 0.; t1 = far; ax = -1; o = (ox, oy, oz); d = (dx, dy, dz); N = (nx, ny, nz)
    for a in range(3):
        if abs(d[a]) < 1e-9:
            if o[a] < 0 or o[a] > N[a]: return -1., 0, 0, 0, 0, 0
            continue
        p = (0 - o[a]) / d[a]; q = (N[a] - o[a]) / d[a]
        if p > q: p, q = q, p
        if p > t0: t0 = p; ax = a
        if q < t1: t1 = q
    if t0 >= t1: return -1., 0, 0, 0, 0, 0
    e = t0 + 1e-6; i = min(max(int(math.floor(ox + dx * e)), 0), nx - 1); j = min(max(int(math.floor(oy + dy * e)), 0), ny - 1); k = min(max(int(math.floor(oz + dz * e)), 0), nz - 1)
    sx = 1 if dx > 0 else -1; sy = 1 if dy > 0 else -1; sz = 1 if dz > 0 else -1; ix = 1 / abs(dx) if abs(dx) > 1e-9 else 1e18; iy = 1 / abs(dy) if abs(dy) > 1e-9 else 1e18; iz = 1 / abs(dz) if abs(dz) > 1e-9 else 1e18
    tx = ((i + (sx > 0)) - ox) / dx if abs(dx) > 1e-9 else 1e18; ty = ((j + (sy > 0)) - oy) / dy if abs(dy) > 1e-9 else 1e18; tz = ((k + (sz > 0)) - oz) / dz if abs(dz) > 1e-9 else 1e18; t = t0
    while True:
        if A[i, j, k] and ax >= 0: return t, ax, A[i, j, k], i, j, k
        if tx <= ty and tx <= tz: t = tx; tx += ix; i += sx; ax = 0
        elif ty <= tz: t = ty; ty += iy; j += sy; ax = 1
        else: t = tz; tz += iz; k += sz; ax = 2
        if t >= t1 or i < 0 or j < 0 or k < 0 or i >= nx or j >= ny or k >= nz: return -1., 0, 0, 0, 0, 0


@njit(cache=True, fastmath=True)
def mesh(T, B, N, O, ox, oy, oz, dx, dy, dz, far):
    best = far; hit = -1; bu = bv = 0.; st = np.empty(64, np.int64); st[0] = 0; n = 1; ix = 1 / (dx if abs(dx) > 1e-12 else 1e-12); iy = 1 / (dy if abs(dy) > 1e-12 else 1e-12); iz = 1 / (dz if abs(dz) > 1e-12 else 1e-12)
    while n:
        n -= 1; k = st[n]; b = B[k]; p = (b[0] - ox) * ix; q = (b[3] - ox) * ix; lo = min(p, q); hi = max(p, q); p = (b[1] - oy) * iy; q = (b[4] - oy) * iy; lo = max(lo, min(p, q)); hi = min(hi, max(p, q)); p = (b[2] - oz) * iz; q = (b[5] - oz) * iz; lo = max(lo, min(p, q)); hi = min(hi, max(p, q))
        if hi < max(lo, 0.) - 1e-9 or lo > best: continue
        if N[k, 0] >= 0: st[n] = N[k, 0]; st[n + 1] = N[k, 1]; n += 2; continue
        for m in range(N[k, 1], N[k, 1] + N[k, 2]):
            t = O[m]; a = T[t, 0]; e0 = T[t, 1, 0] - a[0]; e1 = T[t, 1, 1] - a[1]; e2 = T[t, 1, 2] - a[2]; f0 = T[t, 2, 0] - a[0]; f1 = T[t, 2, 1] - a[1]; f2 = T[t, 2, 2] - a[2]; p0 = dy * f2 - dz * f1; p1 = dz * f0 - dx * f2; p2 = dx * f1 - dy * f0; D = e0 * p0 + e1 * p1 + e2 * p2
            if D < 1e-14: continue      # backs are not drawn
            s0 = ox - a[0]; s1 = oy - a[1]; s2 = oz - a[2]; u = (s0 * p0 + s1 * p1 + s2 * p2) / D
            if u < 0 or u > 1: continue
            q0 = s1 * e2 - s2 * e1; q1 = s2 * e0 - s0 * e2; q2 = s0 * e1 - s1 * e0; v = (dx * q0 + dy * q1 + dz * q2) / D
            if v < 0 or u + v > 1: continue
            w = (f0 * q0 + f1 * q1 + f2 * q2) / D
            if 1e-6 < w < best: best = w; hit = t; bu = u; bv = v
    return hit, best, bu, bv


@njit(cache=True, fastmath=True)
def lean(nx, ny, nz, r):
    x = np.random.normal() * r; y = np.random.normal() * r; z = np.random.normal() * r; nx += x; ny += y; nz += z; l = 1 / math.sqrt(nx * nx + ny * ny + nz * nz); return nx * l, ny * l, nz * l


@njit(cache=True, fastmath=True, parallel=True)
def trace(A, h, at, RGB, ST, T, U, C, M, B, N, O, SH, SW, eye, fw, rt, up, w, hh, half, spp, floor, ortho, joint):
    img = np.zeros((hh, w, 9))
    for y in prange(hh):
        np.random.seed(y * 7 + 1)
        for x in range(w):
            for s in range(spp):
                px = (x + np.random.random() - w / 2) / w * 2 * half; py = -(y + np.random.random() - hh / 2) / w * 2 * half
                if ortho: o0, o1, o2 = eye[0] + rt[0] * px + up[0] * py, eye[1] + rt[1] * px + up[1] * py, eye[2] + rt[2] * px + up[2] * py; d0, d1, d2 = fw[0], fw[1], fw[2]
                else: o0, o1, o2 = eye[0], eye[1], eye[2]; d0 = fw[0] + rt[0] * px + up[0] * py; d1 = fw[1] + rt[1] * px + up[1] * py; d2 = fw[2] + rt[2] * px + up[2] * py; l = 1 / math.sqrt(d0 * d0 + d1 * d1 + d2 * d2); d0 *= l; d1 *= l; d2 *= l
                k0 = k1 = k2 = 1.; r0 = r1 = r2 = 0.
                for b in range(6):
                    t = 1e9; kind = 0; g = grid(A, (o0 - at[0]) / h, (o1 - at[1]) / h, (o2 - at[2]) / h, d0, d1, d2, 1e9)
                    if g[0] >= 0: t = g[0] * h; kind = 1
                    if floor > -9 and d1 < 0 and (floor - o1) / d1 < t: t = (floor - o1) / d1; kind = 2
                    if len(T):
                        q, tt, u, v = mesh(T, B, N, O, o0, o1, o2, d0, d1, d2, t + 1e-4 * (kind == 1))
                        if q >= 0: t = tt; kind = 3
                    if kind == 0:
                        a0, a1, a2 = sky(d0, d1, d2)
                        if b == 0: img[y, x, 3] += .6 / spp; img[y, x, 4] += .6 / spp; img[y, x, 5] += .6 / spp
                        r0 += k0 * a0; r1 += k1 * a1; r2 += k2 * a2; break
                    p0 = o0 + d0 * t; p1 = o1 + d1 * t; p2 = o2 + d2 * t; metal = 0.; coat = 0.; glow = 0.; alpha = 1.
                    if kind == 1:
                        n0 = n1 = n2 = 0.; sg = -1. if d0 * (g[1] == 0) + d1 * (g[1] == 1) + d2 * (g[1] == 2) > 0 else 1.
                        if g[1] == 0: n0 = sg
                        elif g[1] == 1: n1 = sg
                        else: n2 = sg
                        c0, c1, c2 = RGB[g[2], 0], RGB[g[2], 1], RGB[g[2], 2]; rough = ST[g[2], 0]; metal = ST[g[2], 1]; glow = ST[g[2], 2]; coat = ST[g[2], 3]; hs = (g[3] * 73856093 ^ g[4] * 19349663 ^ g[5] * 83492791) * 2654435761 >> 9 & 1023; e = 1 + ST[g[2], 4] * (hs / 511.5 - 1); f0 = (p0 - at[0]) / h - g[3]; f1 = (p1 - at[1]) / h - g[4]; f2 = (p2 - at[2]) / h - g[5]
                        if metal > .5: n0 += (hs % 32 / 31. - .5) * .09; n1 += (hs // 32 / 31. - .5) * .09; n2 += (hs % 29 / 28. - .5) * .09
                        ed = 9.; w_ = .10
                        for a in range(3):
                            if a == g[1]: continue
                            f = f0 if a == 0 else f1 if a == 1 else f2; ds = min(f, 1 - f); ed = min(ed, ds)
                            if ds < w_ and joint: q_ = (1 - ds / w_) * .45 * (1 if f > .5 else -1); n0 += q_ * (a == 0); n1 += q_ * (a == 1); n2 += q_ * (a == 2)
                        if ed < .05 and joint: e *= .78
                        c0 *= e; c1 *= e; c2 *= e; l = 1 / math.sqrt(n0 * n0 + n1 * n1 + n2 * n2); n0 *= l; n1 *= l; n2 *= l
                    elif kind == 2: n0, n1, n2 = 0., 1., 0.; c0, c1, c2 = .52, .49, .45; rough = .12; c = 1. if (math.floor(p0 / .5) + math.floor(p2 / .5)) % 2 else .93; c0 *= c; c1 *= c; c2 *= c
                    else:
                        a = T[q, 0]; e0 = T[q, 1] - a; e1 = T[q, 2] - a; n0 = e0[1] * e1[2] - e0[2] * e1[1]; n1 = e0[2] * e1[0] - e0[0] * e1[2]; n2 = e0[0] * e1[1] - e0[1] * e1[0]; l = 1 / math.sqrt(n0 * n0 + n1 * n1 + n2 * n2); n0 *= l; n1 *= l; n2 *= l; c0, c1, c2, alpha = C[q]; rough = M[q, 1]; metal = M[q, 2]; sh = int(M[q, 3])
                        if sh >= 0:
                            uu = U[q, 0, 0] * (1 - u - v) + U[q, 1, 0] * u + U[q, 2, 0] * v; vv = U[q, 0, 1] * (1 - u - v) + U[q, 1, 1] * u + U[q, 2, 1] * v; W_ = SW[sh, 1]; H_ = SW[sh, 0]; i_ = int(uu % 1. * W_) % W_; j_ = int((1 - vv) % 1. * H_) % H_; o_ = SW[sh, 2] + (j_ * W_ + i_) * 4; c0 *= SH[o_]; c1 *= SH[o_ + 1]; c2 *= SH[o_ + 2]; al = SH[o_ + 3]
                            if sh >= 2 and al < .45: o0 = p0 + d0 * 1e-4; o1 = p1 + d1 * 1e-4; o2 = p2 + d2 * 1e-4; continue
                        if M[q, 0] == 2: glow = 1.
                        if M[q, 0] == 1:
                            fr = .04 + .96 * (1 - abs(d0 * n0 + d1 * n1 + d2 * n2)) ** 5; z = np.random.random()
                            if z > fr and np.random.random() > alpha: k0 *= .6 + .4 * c0; k1 *= .6 + .4 * c1; k2 *= .6 + .4 * c2; o0 = p0 + d0 * 1e-4; o1 = p1 + d1 * 1e-4; o2 = p2 + d2 * 1e-4; continue
                            coat = 1.
                    if b == 0: img[y, x, 3] += min(c0, 1.) / spp; img[y, x, 4] += min(c1, 1.) / spp; img[y, x, 5] += min(c2, 1.) / spp; img[y, x, 6] += n0 / spp; img[y, x, 7] += n1 / spp; img[y, x, 8] += n2 / spp
                    if glow > 0: r0 += k0 * c0 * glow; r1 += k1 * c1 * glow; r2 += k2 * c2 * glow; break
                    vn = -(d0 * n0 + d1 * n1 + d2 * n2); o0 = p0 + n0 * 1e-4; o1 = p1 + n1 * 1e-4; o2 = p2 + n2 * 1e-4
                    if kind == 1: G = g[1]; o0 = p0 + (sg * 1e-4 if G == 0 else 0.); o1 = p1 + (sg * 1e-4 if G == 1 else 0.); o2 = p2 + (sg * 1e-4 if G == 2 else 0.)
                    fr = .04 + .96 * max(0., 1 - max(vn, 0.)) ** 5 * (1 - rough) ** 1.5; spec = metal > .5 or np.random.random() < fr * (1 if coat < .2 else 1.2)
                    if spec:
                        a = .05 if coat > .3 and metal < .5 else rough * rough; m0, m1, m2 = lean(n0, n1, n2, a * .75); q_ = 2 * (d0 * m0 + d1 * m1 + d2 * m2); d0 -= q_ * m0; d1 -= q_ * m1; d2 -= q_ * m2
                        if metal > .5: k0 *= c0; k1 *= c1; k2 *= c2
                        if kind == 1: ins = d0 * sg if g[1] == 0 else d1 * sg if g[1] == 1 else d2 * sg
                        else: ins = d0 * n0 + d1 * n1 + d2 * n2
                        if ins <= 0: d0 -= 2 * ins * (n0 if kind != 1 else sg * (g[1] == 0)); d1 -= 2 * ins * (n1 if kind != 1 else sg * (g[1] == 1)); d2 -= 2 * ins * (n2 if kind != 1 else sg * (g[1] == 2))
                    else:
                        z = 1 - 2 * np.random.random(); a = tau_ * np.random.random(); r = math.sqrt(max(0., 1 - z * z)); d0 = n0 + r * math.cos(a) * .999; d1 = n1 + z * .999; d2 = n2 + r * math.sin(a) * .999; l = 1 / math.sqrt(d0 * d0 + d1 * d1 + d2 * d2); d0 *= l; d1 *= l; d2 *= l; k0 *= c0; k1 *= c1; k2 *= c2
                    if max(k0, k1, k2) < .02: break
                img[y, x, 0] += min(r0, 12.) / spp; img[y, x, 1] += min(r1, 12.) / spp; img[y, x, 2] += min(r2, 12.) / spp
    return img


tau_ = 2 * math.pi; _sheets = None
def pictures(work=None):
    global _sheets
    if _sheets is None:
        a = []; w = []; n = 0
        for f in SHEETS:
            q = np.asarray(Image.open(f'{ROOT}/docs/assets/world/tex/{f}.webp').convert('RGBA'), np.float32) / 255; q = np.concatenate([np.where(q[..., :3] <= .04045, q[..., :3] / 12.92, ((q[..., :3] + .055) / 1.055) ** 2.4), q[..., 3:]], 2).astype(np.float32); a.append(q.ravel()); w.append((*q.shape[:2], n)); n += q.size
        _sheets = np.concatenate(a), np.array(w)
    return _sheets


def picture(v, w=420, h=420, turn=28, pitch=14, spp=20, zoom=1., look=None, hang=False, dye=None, joint=True, scale=None):
    lin = lambda c: np.where(np.asarray(c, float) / 255 <= .04045, np.asarray(c, float) / 255 / 12.92, ((np.asarray(c, float) / 255 + .055) / 1.055) ** 2.4); RGB = np.zeros((256, 3)); ST = np.zeros((256, 5))
    for i, t in enumerate(v.tones[1:], 1): RGB[i] = lin(t['rgb']) * (lin([int(dye[k:k + 2], 16) for k in (1, 3, 5)]) if dye and t['dye'] else 1); q = STUFFS[t['stuff']]; ST[i] = q['rough'], q.get('metal', 0), q.get('glow', 0), q.get('coat', 0), q.get('vary', 0)
    T, U, C, M = sharp(v._g); B, N, O = tree(T); a, p = math.radians(turn), math.radians(pitch); fw = np.array([-math.sin(-a) * math.cos(p), -math.sin(p), -math.cos(a) * math.cos(p)]); rt = np.cross(fw, (0, 1, 0)); rt /= np.linalg.norm(rt); up = np.cross(rt, fw)
    I = np.argwhere(v.a > 0); P = [(I + o + v.lo) * v.h for o in ((0, 0, 0), (1, 1, 1), (0, 1, 0), (1, 0, 1))] if len(I) else []; P = np.concatenate(P + ([T.reshape(-1, 3)] if len(T) else [])); q = np.stack([P @ rt, P @ up], 1); lo = q.min(0); hi = q.max(0); m = (lo + hi) / 2 if look is None else np.array([np.dot(look, rt), np.dot(look, up)]); half = max((hi[0] - lo[0]) / 2, (hi[1] - lo[1]) / 2 * w / h) * 1.07 / zoom if scale is None else scale
    eye = rt * m[0] + up * m[1] - fw * 60; img = trace(v.a, v.h, v.lo * v.h, RGB, ST, T, U, C, M, B, N, O, *pictures(), eye, fw, rt, up, w, h, half, spp, -10. if hang else 0., True, joint and v.h / half * w > 5); return still(img)


def still(i):
    """takes the noise out, if Open Image Denoise is there"""
    i = np.ascontiguousarray(i, np.float32); c, a, n = (np.ascontiguousarray(i[..., k:k + 3]) for k in (0, 3, 6))
    try: import pyoidn
    except ImportError: return c
    return pyoidn.denoise(c, albedo=a, normal=n, hdr=True)


def develop(i):
    i = i * .9; a = (i * (2.51 * i + .03)) / (i * (2.43 * i + .59) + .14); return (np.clip(a, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8)


def level(name, v, k):
    """the far (2) or the leanest (3) one, as pack.py makes them"""
    r = vkit.REG[name]
    if k == 3 and r.get('lean'): f = vkit.V(v.h * r['lean'], r['seed']); f.lean = True; f.tones, f.names = v.tones, v.names; r['fn'](f); f.tidy(2, False); f.bare()
    elif r.get('far') == 'draw': f = vkit.V(r.get('lo', v.h * 2) * (1 if k == 2 else 2 if v.h < .02 else 1.5), r['seed']); f.tones, f.names = v.tones, v.names; r['fn'](f); f.tidy(2)
    else: f = v.half(); f = f.half() if k == 3 else f; f.tidy(2, False); f.bare()
    return f


if __name__ == '__main__':
    set_num_threads(int(os.environ.get('THREADS', 2))); a = sys.argv[1:]; K = dict(turn=28., pitch=14., w=420, spp=20, zoom=1.); cols = 0; far = False; row = False; names = []; out = a.pop(0)
    while a:
        x = a.pop(0)
        if x in ('-f', '-l'): far = 2 if x == '-f' else 3
        elif x == '-t': row = True
        elif x == '-x': K['look'] = [float(q) for q in a.pop(0).split(',')]
        elif x == '-d': K['dye'] = a.pop(0)
        elif x == '-c': cols = int(a.pop(0))
        elif x in ('-a', '-p', '-w', '-q', '-z'): K[{'-a': 'turn', '-p': 'pitch', '-w': 'w', '-q': 'spp', '-z': 'zoom'}[x]] = (float if x in ('-a', '-p', '-z') else int)(a.pop(0))
        else: names.append(x)
    vkit.modules(); names = [k for n in names for k in ([k for k, r in REG.items() if r['fn'].__module__ == 'vox_' + n[:-1]] if n.endswith('.') else [n])]; made = {}; tiles = []; t0 = time.time()
    for n in names:
        m, *t = n.split('@'); k = dict(K); t and k.update(turn=float(t[0]))
        if m not in made: made[m] = vkit.make(m)
        v = level(m, made[m], far) if far else made[m]; s = np.array(v.a.shape) * v.h; ar = min(1.6, max(.6, (s[1] * math.cos(math.radians(k['pitch'])) + max(s[0], s[2]) * math.sin(math.radians(k['pitch']))) / max(s[0], s[2], .01))) if cols == 1 or len(names) == 1 else 1; tiles.append(develop(picture(v, h=int(k['w'] * ar), hang=REG[m]['hang'], **k))); print(f'{n:24s} {s[0]:.2f} x {s[1]:.2f} x {s[2]:.2f} m  cube {v.h * 100:.2f} cm  {v.count():7d} cubes  {len(v.tones) - 1} tones  {time.time() - t0:.0f} s', flush=True)
    cols = cols or max(1, math.ceil(math.sqrt(len(tiles) * 1.5))); rows = [np.concatenate(tiles[i:i + cols] + [np.zeros_like(tiles[0])] * (cols - len(tiles[i:i + cols]) if len(tiles) > cols else 0), 1) for i in range(0, len(tiles), cols)]; Image.fromarray(np.concatenate(rows)).save(out)
