"""Pictures of a garment, worked out in the plane of its cutting pattern: the folds of the fine model as a normal map for the coarse one, and the darkness between them."""
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.ndimage import distance_transform_edt


def raster(uv, tris, size):
    """Which triangle lies on every dot (-1 none) and where in it. uv 0..1 with (0,0) at the bottom left; rows run upwards."""
    hit = np.full((size, size), -1, np.int64)
    bary = np.zeros((size, size, 3), np.float32)
    P = uv[tris] * size - 0.5
    lo = np.maximum(np.floor(P.min(1)).astype(int), 0)
    hi = np.minimum(np.ceil(P.max(1)).astype(int) + 1, size)
    a, b, c = P[:, 0], P[:, 1], P[:, 2]
    det = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (b[:, 1] - a[:, 1])
    eps = 1e-4
    for i in np.nonzero(np.abs(det) > 1e-9)[0]:
        x0, y0 = lo[i]
        x1, y1 = hi[i]
        if x1 <= x0 or y1 <= y0:
            continue
        X, Y = np.meshgrid(np.arange(x0, x1), np.arange(y0, y1))
        d = det[i]
        v = ((X - a[i, 0]) * (c[i, 1] - a[i, 1]) - (c[i, 0] - a[i, 0]) * (Y - a[i, 1])) / d
        w = ((b[i, 0] - a[i, 0]) * (Y - a[i, 1]) - (X - a[i, 0]) * (b[i, 1] - a[i, 1])) / d
        u = 1 - v - w
        m = (u >= -eps) & (v >= -eps) & (w >= -eps)
        if m.any():
            sub = hit[y0:y1, x0:x1]
            sub[m] = i
            bary[y0:y1, x0:x1][m] = np.stack([u, v, w], -1)[m]
    return hit, bary


def spread(picture, hit):
    """The colour of the nearest covered dot for every dot between the pieces, so that small versions stay clean."""
    if (hit >= 0).all():
        return picture
    _, (y, x) = distance_transform_edt(hit < 0, return_indices=True)
    return picture[y, x]


def shrink(p, n=2):
    h, w = p.shape[:2]
    return p.reshape(h // n, n, w // n, n, -1).mean((1, 3))


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def take(values, tris, hit, bary):
    t = tris[np.maximum(hit, 0)]
    return (values[t] * bary[..., None]).sum(2)


def frames(p, uv, tris):
    """How the picture's two directions run over every triangle: gradients of u and v on the surface."""
    a, b, c = p[tris[:, 0]], p[tris[:, 1]], p[tris[:, 2]]
    e1, e2 = b - a, c - a
    n = np.cross(e1, e2)
    nn = np.maximum((n * n).sum(1, keepdims=True), 1e-20)
    g1, g2 = np.cross(e2, n) / nn, np.cross(n, e1) / nn
    d1, d2 = uv[tris[:, 1]] - uv[tris[:, 0]], uv[tris[:, 2]] - uv[tris[:, 0]]
    return g1 * d1[:, :1] + g2 * d2[:, :1], g1 * d1[:, 1:] + g2 * d2[:, 1:]


def folds(uv, high_n, high_tris, low_p, low_n, low_tris, size, extra=None):
    """Normal map (3 numbers a dot, unit) that turns the coarse model's smooth normals into the fine one's. All arrays hang on the same points and uv."""
    hh, hb = raster(uv, high_tris, size)
    lh, lb = raster(uv, low_tris, size)
    fine = unit(take(high_n, high_tris, hh, hb))
    n = unit(take(low_n, low_tris, lh, lb))
    gu, gv = frames(low_p, uv, low_tris)
    k = np.maximum(lh, 0)
    T, B = gu[k], gv[k]
    T = T - n * (T * n).sum(-1, keepdims=True)
    B = B - n * (B * n).sum(-1, keepdims=True)
    s = 1 / np.sqrt(np.maximum(np.maximum((T * T).sum(-1), (B * B).sum(-1)), 1e-20))
    T, B = T * s[..., None], B * s[..., None]
    tt, bb, tb = (T * T).sum(-1), (B * B).sum(-1), (T * B).sum(-1)
    ft, fb = (fine * T).sum(-1), (fine * B).sum(-1)
    det = tt * bb - tb * tb
    det = np.where(np.abs(det) < 1e-3, 1e9, det)
    out = np.stack([(ft * bb - fb * tb) / det, (fb * tt - ft * tb) / det, np.maximum((fine * n).sum(-1), 0.12)], -1)
    ok = (hh >= 0) & (lh >= 0)
    out[~ok] = (0, 0, 1)
    out = unit(out)
    if extra is not None:   # a finer relief that lies in the pattern's own plane already
        out = unit(np.stack([out[..., 0] + extra[..., 0] * out[..., 2], out[..., 1] + extra[..., 1] * out[..., 2], out[..., 2]], -1))
    return out, np.where(ok, hh, -1)


def relief(height, metres):
    """Slopes of a height picture (metres) whose dots are `metres` wide."""
    gy, gx = np.gradient(height, metres)
    return np.stack([-gx, -gy], -1)


def hollow(points, norms, blockers, reach=0.12, rays=40, seed=3):
    """Share of the sky that each point sees within `reach`. blockers: [(points, triangles)]"""
    pts, tri, n = [], [], 0
    for p, t in blockers:
        pts.append(p)
        tri.append(np.asarray(t) + n)
        n += len(p)
    tree = BVHTree.FromPolygons(np.concatenate(pts).tolist(), np.concatenate(tri).tolist())
    rng = np.random.default_rng(seed)
    k = np.arange(rays) + 0.5
    z = np.sqrt(1 - k / rays)
    a = k * 2.399963
    r = np.sqrt(1 - z * z)
    local = np.stack([r * np.cos(a), r * np.sin(a), z], 1)
    out = np.ones(len(points))
    up = np.where(np.abs(norms[:, 1:2]) < 0.9, [[0, 1, 0]], [[1, 0, 0]])
    t = unit(np.cross(up, norms))
    b = np.cross(norms, t)
    for i in range(len(points)):
        ang = rng.random() * 6.283
        ca, sa = np.cos(ang), np.sin(ang)
        d = (t[i] * (local[:, :1] * ca - local[:, 1:2] * sa) + b[i] * (local[:, :1] * sa + local[:, 1:2] * ca) + norms[i] * local[:, 2:])
        o = Vector(points[i] + norms[i] * 0.0015)
        s = 0.0
        for q in d:
            hit = tree.ray_cast(o, Vector(q), reach)
            if hit[0] is not None:
                s += 1 - hit[3] / reach
        out[i] = 1 - s / rays
    return out


def smooth_on(values, tris, times=2):
    """Average over neighbours along the mesh."""
    n = len(values)
    e = np.concatenate([tris[:, [0, 1]], tris[:, [1, 2]], tris[:, [2, 0]]])
    e = np.concatenate([e, e[:, ::-1]])
    v = np.asarray(values, float)
    flat = v.reshape(n, -1)
    c = np.bincount(e[:, 0], minlength=n)[:, None] + 1.0
    for _ in range(times):
        s = flat.copy()
        for k in range(flat.shape[1]):
            s[:, k] += np.bincount(e[:, 0], flat[e[:, 1], k], minlength=n)
        flat = s / c
    return flat.reshape(v.shape)
