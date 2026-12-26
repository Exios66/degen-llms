"""cubes.c for numpy: compiled on first use into a folder of temporary files (needs a C compiler)."""
import ctypes, hashlib, os, subprocess, tempfile
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); source = HERE + '/cubes.c'


def _load():
    f = os.path.join(tempfile.gettempdir(), f"cubes-{hashlib.sha1(open(source, 'rb').read()).hexdigest()[:12]}.so")
    if not os.path.exists(f): tmp = f'{f}.{os.getpid()}'; subprocess.run([os.environ.get('CC', 'cc'), '-O3', '-shared', '-fPIC', '-o', tmp, source, '-lm'], check=True); os.replace(tmp, f)
    return ctypes.CDLL(f)


lib = _load(); L, D = ctypes.c_int64, ctypes.c_double; lib.air.restype = lib.rects.restype = lib.tidy.restype = L
ptr = lambda a: None if a is None else a.ctypes.data_as(ctypes.c_void_p)
dims = lambda g: [L(n) for n in g.shape]
def _ok(a, t): assert a.dtype == t and a.flags.c_contiguous, (a.dtype, t); return ptr(a)


def hits(points, shape, thin=None, half=.5):
    """points (n, 3 corners, 3) in cells -> for each cell the number of a triangle or -1, and two weights. thin: which triangles count wherever they touch a cell (rods, wires, leaves)"""
    p = np.ascontiguousarray(points, np.float64); tri = np.full(shape, -1, np.int32); w1 = np.zeros(shape, np.float32); w2 = np.zeros(shape, np.float32); far = np.zeros(shape, np.float32)
    lib.hits(ptr(p), L(len(p)), *dims(tri), ptr(tri), ptr(w1), ptr(w2), ptr(far))
    if thin is not None and np.any(thin):
        ix = np.nonzero(thin)[0].astype(np.int32); own = np.full(shape, -1, np.int32); f2 = np.zeros(shape, np.float32); a1 = np.zeros(shape, np.float32); a2 = np.zeros(shape, np.float32); q = np.ascontiguousarray(p[ix]); lib.touched(ptr(q), L(len(q)), *dims(tri), ptr(own), ptr(a1), ptr(a2), ptr(f2), D(half))
        m = (tri < 0) & (own >= 0); tri[m] = ix[own[m]]; w1[m] = a1[m]; w2[m] = a2[m]
    return tri, w1, w2


def air(solid, seeds=None):
    """cells that can be reached from the seeds (none: from the edge of the grid) without going through anything solid"""
    g = np.ascontiguousarray(np.asarray(solid) != 0).view(np.uint8)
    if seeds is None:
        for ax in range(3):
            for e in (0, -1): s = [slice(None)] * 3; s[ax] = e; f = g[tuple(s)]; f[f == 0] = 2
    else:
        for s in seeds: g[tuple(s)] = 2
    lib.air(ptr(g), *dims(g)); return g


def rects(ids, open_, kind, mix, part, most=512, split=0):
    """-> (n, 8): direction, plane, u, v, width, height, id or 0 for several, part"""
    cap = 1 << 18
    while True:
        out = np.empty((cap, 8), np.int32); n = lib.rects(_ok(ids, np.uint16), None if open_ is None else _ok(open_, np.uint8), *dims(ids), _ok(kind, np.uint16), _ok(mix, np.uint8), _ok(part, np.uint16), L(most), L(split), ptr(out), L(cap))
        if n >= 0: return out[:n].copy()
        cap *= 4


def under(ids, r): out = np.empty(int((r[:, 4].astype(np.int64) * r[:, 5]).sum()), np.uint16); r = np.ascontiguousarray(r, np.int32); lib.under(_ok(ids, np.uint16), *dims(ids), ptr(r), L(len(r)), ptr(out)); return out


def hollows(solid, r, rays=48, reach=24, ground=-1e9): out = np.empty(int((r[:, 4].astype(np.int64) * r[:, 5]).sum()), np.float32); r = np.ascontiguousarray(r, np.int32); lib.hollows(_ok(solid, np.uint8), *dims(solid), ptr(r), L(len(r)), ctypes.c_int(rays), D(reach), D(ground), ptr(out)); return out


def tidy(ids, kind, least=2, rounds=2):
    """odd single cubes take the tone round them, in place"""
    for _ in range(rounds):
        if not lib.tidy(_ok(ids, np.uint16), *dims(ids), _ok(kind, np.uint16), ctypes.c_int(least)): break
    return ids
