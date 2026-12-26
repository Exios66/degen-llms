"""Pictures of a character: which spot of a sheet is which spot of the body, cloth, skin and hair told apart, colours put right, everything packed into one atlas."""
import cv2
import numpy as np
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

WIDE, HIGH = 1024, 1536  # the atlas of a person


def linear(c):
    c = np.asarray(c)
    c = c.astype(np.float32 if c.size > 9999 else float)
    return np.where(c <= .04045, c / 12.92, ((np.maximum(c, 0) + .055) / 1.055) ** 2.4)


def screen(c):
    c = np.clip(c, 0, None)
    c = c.astype(np.float32 if c.size > 9999 else float)
    return np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)


def lab(c):
    return cv2.cvtColor(np.asarray(c, np.float32).clip(0, 1), cv2.COLOR_RGB2LAB)


def rgb(c):
    return cv2.cvtColor(np.asarray(c, np.float32), cv2.COLOR_LAB2RGB).clip(0, 1)


def light(c):
    c = np.asarray(c)
    return c @ np.array([.2126, .7152, .0722], c.dtype)


def spread(uv, tris, values, size):
    """Values of the corners painted over their triangles in the sheet: (size, size, k) and where there is something."""
    values = np.asarray(values, np.float32)
    out = np.zeros((size, size, values.shape[1]), np.float32)
    hit = np.zeros((size, size), bool)
    p = np.stack([uv[:, 0] * size - .5, (1 - uv[:, 1]) * size - .5], 1)
    for t in tris:
        a, b, c = p[t]
        x0, y0 = np.maximum(np.floor(np.minimum(np.minimum(a, b), c)).astype(int), 0)
        x1, y1 = np.minimum(np.ceil(np.maximum(np.maximum(a, b), c)).astype(int), size - 1)
        area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if abs(area) < 1e-9 or x1 < x0 or y1 < y0:
            continue
        ys, xs = np.mgrid[y0:y1 + 1, x0:x1 + 1]
        v = ((xs - a[0]) * (c[1] - a[1]) - (ys - a[1]) * (c[0] - a[0])) / area
        w = ((b[0] - a[0]) * (ys - a[1]) - (b[1] - a[1]) * (xs - a[0])) / area
        ok = (v >= -.02) & (w >= -.02) & (v + w <= 1.02)
        if ok.any():
            v, w = v[ok][:, None], w[ok][:, None]
            out[ys[ok], xs[ok]] = values[t[0]] * (1 - v - w) + values[t[1]] * v + values[t[2]] * w
            hit[ys[ok], xs[ok]] = True
    return out, hit


def fill(picture, hit):
    """Outside of what is used the nearest used colour, softer the further away: no seams in the small copies, few bytes in the file."""
    near = nd.distance_transform_edt(~hit, return_distances=False, return_indices=True)
    out = picture[near[0], near[1]]
    far = nd.distance_transform_edt(~hit)
    soft = cv2.GaussianBlur(out.astype(np.float32), (0, 0), 12)
    if soft.ndim < out.ndim:
        soft = soft[..., None]
    k = np.clip((far - 6) / 14, 0, 1)
    k = k[..., None] if out.ndim == 3 else k
    return (out * (1 - k) + soft * k).astype(np.float32)


def islands(uv, tris):
    """A number for every triangle: pieces of the sheet that hang together (or lie on each other, as both eyes do)."""
    key = np.unique(np.round(uv[tris.ravel()] * 4096).astype(int), axis=0, return_inverse=True)[1].reshape(-1, 3)
    n = key.max() + 1
    link = coo_matrix((np.ones(len(key) * 2), (np.r_[key[:, 0], key[:, 1]], np.r_[key[:, 1], key[:, 2]])), shape=(n, n))
    label = connected_components(link, False)[1][key[:, 0]]
    count = label.max() + 1
    size = 512
    masks = []
    for i in range(count):
        m = np.zeros((size, size), np.uint8)
        for t in tris[label == i]:
            q = np.stack([uv[t, 0] * size, (1 - uv[t, 1]) * size], 1)
            cv2.fillConvexPoly(m, np.round(q * 16).astype(np.int32), 1, shift=4)
        masks.append(m > 0)
    joined = list(range(count))
    order = np.argsort([-m.sum() for m in masks])
    for a, i in enumerate(order):
        for j in order[a + 1:]:
            if joined[j] == j and masks[j].any() and (masks[i] & masks[j]).sum() > .35 * masks[j].sum():
                joined[j] = joined[i]
    return np.array(joined)[label]


CELL = 4  # the packer thinks in squares of so many dots


def pack(pieces, wide=WIDE, high=HIGH):
    """pieces: [{ mask (its place at full size, bool), scale }]. Finds the largest common factor at which all fit; adds size, x, y, factor."""
    def attempt(factor):
        grid = np.zeros((high // CELL, wide // CELL), np.float32)
        placed = []
        for p in order:
            m = p["mask"]
            f = factor * p["scale"]
            h, w = m.shape
            small = cv2.dilate(m.astype(np.uint8), np.ones((3, 3))) if f < 1 else m.astype(np.uint8)
            small = cv2.resize(small, (max(1, int(np.ceil(w * f))), max(1, int(np.ceil(h * f)))), interpolation=cv2.INTER_AREA if f < 1 else cv2.INTER_NEAREST) > 0
            pad = np.pad(small, 4)
            hh, ww = (pad.shape[0] + CELL - 1) // CELL, (pad.shape[1] + CELL - 1) // CELL
            full = np.zeros((hh * CELL, ww * CELL), bool)
            full[:pad.shape[0], :pad.shape[1]] = pad
            cells = full.reshape(hh, CELL, ww, CELL).any((1, 3)).astype(np.float32)
            if hh > grid.shape[0] or ww > grid.shape[1]:
                return None
            free = cv2.matchTemplate(grid, cells, cv2.TM_CCORR) < .5
            spots = np.argwhere(free)
            if not len(spots):
                return None
            y, x = spots[0]
            grid[y:y + hh, x:x + ww] = np.maximum(grid[y:y + hh, x:x + ww], cells)
            placed.append((p, x * CELL + 4, y * CELL + 4, f))
        return placed
    order = sorted(pieces, key=lambda p: -(p["mask"].shape[0] * p["scale"]) * 4 - p["mask"].shape[1] * p["scale"])
    low, top, best = .05, 1., None
    for _ in range(9):
        mid = (low + top) / 2
        got = attempt(mid)
        if got:
            low, best = mid, got
        else:
            top = mid
    for p, x, y, f in best:
        p["x"], p["y"], p["f"] = int(x), int(y), f
    return low


def swellings(nx, ny, hit):
    """Whether green of a normal picture points up (True) or down: only one of both belongs to a surface."""
    hit = nd.binary_erosion(hit, iterations=3)
    dy = np.gradient(nx, axis=0)
    dx = np.gradient(ny, axis=1)
    return np.abs(-dy - dx)[hit].mean() < np.abs(-dy + dx)[hit].mean()
