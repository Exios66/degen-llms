"""Takes the noise out of a baked sheet. A picture filter alone would mix pieces that only happen to lie side by side on the sheet: mouldings a few texels wide come out smeared.
So every texel knows its place and direction in the room, and narrow pieces are smoothed among what is near them there."""
import numpy as np


def places(pieces, w, h):
    """[(material, arrays)] with 'lm' → place and normal of each texel of a sheet, rows from the bottom; zeros where nothing lies"""
    pos, nor = np.zeros((h, w, 3), np.float32), np.zeros((h, w, 3), np.float32); have = np.zeros((h, w), bool)
    P = np.concatenate([d['lm'][d['t']] for _, d in pieces]).astype(np.float64) * (w, h) - .5; V = np.concatenate([d['v'][d['t']] for _, d in pieces]); N = np.concatenate([d['n'][d['t']] for _, d in pieces])
    lo = np.floor(P.min(1) - .6).astype(int).clip(0); hi = np.ceil(P.max(1) + .6).astype(int); size = (hi - lo + 1).max(1); u, v = P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]; det = u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]; good = abs(det) > 1e-9
    slack = .75 / np.maximum(np.minimum(np.hypot(*u.T), np.hypot(*v.T)), 1e-3)      # corners reach a little over their edge, as the sheet's own margin does
    for tight in (False, True):
        for s in sorted({2 ** int(np.ceil(np.log2(x))) for x in np.unique(size[good])}):
            who = np.nonzero(good & (size <= s) & (size > s // 2))[0]; gy, gx = np.mgrid[0:s, 0:s]; gx, gy = gx.ravel(), gy.ravel()
            for part in np.array_split(who, max(1, len(who) * s * s // 4_000_000)):
                X = lo[part, 0][:, None] + gx; Y = lo[part, 1][:, None] + gy; a, b = X - P[part, 0, 0][:, None], Y - P[part, 0, 1][:, None]; D = det[part][:, None]
                r = (a * v[part, 1][:, None] - b * v[part, 0][:, None]) / D; q = (b * u[part, 0][:, None] - a * u[part, 1][:, None]) / D; e = 1e-6 if tight else np.minimum(slack[part], .9)[:, None]; ok = (r >= -e) & (q >= -e) & (r + q <= 1 + e) & (X < w) & (Y < h); i, j = np.nonzero(ok); k = part[i]; r, q = np.clip(r[i, j], 0, 1)[:, None], np.clip(q[i, j], 0, 1)[:, None]
                x, y = X[i, j], Y[i, j]; pos[y, x] = V[k, 0] * (1 - r - q) + V[k, 1] * r + V[k, 2] * q; nor[y, x] = N[k, 0] * (1 - r - q) + N[k, 1] * r + N[k, 2] * q; have[y, x] = True
    return pos, nor / np.maximum(np.linalg.norm(nor, axis=-1, keepdims=True), 1e-6), have


def neighbours(pos, nor, use, k=24, bend=.28, workers=2):
    """for each texel in use: its nearest ones in the room that look the same way, with weights"""
    from scipy.spatial import cKDTree
    F = np.concatenate([pos[use], nor[use] * bend], 1).astype(np.float32); tree = cKDTree(F, leafsize=24); D = np.empty((len(F), k), np.float32); I = np.empty((len(F), k), np.int32)
    for a in range(0, len(F), 200_000): d, i = tree.query(F[a:a + 200_000], k, eps=.25, workers=workers); D[a:a + 200_000] = d; I[a:a + 200_000] = i
    s = np.maximum(D[:, k * 2 // 3:].mean(1, keepdims=True) * .62, 1e-4); W = np.exp(-.5 * (D / s) ** 2); return I, W / W.sum(1, keepdims=True)


def calm(x, use, near):
    """single bright dots (light that got through a gap or off a mirror) are held back to what their neighbours show"""
    I, _ = near; c = x[use].astype(np.float32); lum = c.mean(1); mid = np.median(lum[I[:, :14]], 1); k = np.minimum(1, (2.6 * mid + .01) / np.maximum(lum, 1e-6)); out = x.astype(np.float32).copy(); out[use] = c * k[:, None]; return out


def smooth(x, use, near):
    """x (h, w, 3) averaged over the neighbours in the room"""
    I, W = near; out = x.copy(); out[use] = np.einsum('nk,nkc->nc', W, x[use][I]); return out


def tones(pic, soft, use):
    """light from the picture filter, its colour from the neighbours in the room: colour changes slowly, and what is dark must not take the hue of the piece beside it"""
    lum = lambda a: a @ np.array([.3, .5, .2], np.float32); a, b = lum(pic), lum(soft); k = a / np.maximum(b, 1e-6); near = np.clip(1 - abs(np.log2(np.maximum(k, 1e-6))) / 1.2, 0, 1)[..., None]; return np.where(use[..., None], pic * (1 - near) + soft * k[..., None] * near, pic)


def wide(mask, half=5):
    """which texels belong to pieces broad enough for the picture filter"""
    import cv2
    k = np.ones((2 * half + 1, 2 * half + 1), np.uint8); return (cv2.morphologyEx(mask.astype(np.uint8), cv2.MORPH_OPEN, k) > 0) & mask


def clean(x, mask, near, big, denoise):
    """near: neighbours() of the texels in mask; big: wide(mask); denoise(picture, mask) the picture filter"""
    import cv2
    x = calm(x, mask, near); soft = smooth(smooth(x, mask, near), mask, near); a = np.where(big[..., None], x, soft); pic = tones(np.maximum(denoise(a, mask), 0), soft, big); out = np.where(big[..., None], pic, soft); return np.where(mask[..., None], out, 0)



def clear(x, use, have, pos, nor, spots, rim=.12, ring=.6):
    """the floor under a thing that can give way (it stands before the eye) is as light as the floor round it, not black: no ray ever got there. spots: (x0, z0, x1, z1); -> light, usable texels
    With a height and a share behind it, (x0, z0, x1, z1, y, share): the earth of a bed at that height gets this share of the light on its rim"""
    y, ok = x.copy(), use.copy(); ground = have & (nor[..., 1] > .5) & (pos[..., 1] < .06)
    for x0, z0, x1, z1, *bed in spots:
        out = np.maximum(np.maximum(x0 - pos[..., 0], pos[..., 0] - x1), np.maximum(z0 - pos[..., 2], pos[..., 2] - z1)); edge = 0 if bed else rim; floor = ground if not bed else have & (nor[..., 1] > .5) & (abs(pos[..., 1] - bed[0]) < .04); from_ = ground if not bed else have & (nor[..., 1] > .5) & (pos[..., 1] > bed[0] + .04) & (pos[..., 1] < bed[0] + .16)
        under = np.nonzero(floor & (out < edge)); near = np.nonzero(from_ & use & (out >= edge) & (out < ring)); pick = np.random.default_rng(3).permutation(len(near[0]))[:900]; near = tuple(n[pick] for n in near)
        if not len(near[0]) or not len(under[0]): continue
        a, b, light = pos[under][:, ::2], pos[near][:, ::2], x[near]
        for i in range(0, len(a), 4096): w = 1 / (((a[i:i + 4096, None] - b[None]) ** 2).sum(2) + .01) ** 1.5; y[tuple(u[i:i + 4096] for u in under)] = (w @ light) / w.sum(1)[:, None] * (bed[1] if bed else 1)
        ok[under] = True
    return y, ok


def even(x, use, pos, nor, size=.35, least=.16):
    """takes the last blotches out of the light of large quiet walls, in the room and not on the sheet: colour changes no quicker than over `size` metres, and what is less than `least` stops off the mean round a place comes back to it. x (h, w, 3); pos, nor: places() of the texels in use"""
    from scipy.ndimage import map_coordinates, uniform_filter1d
    c = x[use].astype(np.float64); lum = np.maximum(c @ np.array([.3, .5, .2]), 1e-6); n = nor[use]; p = pos[use].astype(np.float64); a = abs(n).argmax(1); side = a * 2 + (n[np.arange(len(n)), a] < 0); lo = p.min(0) - size * 2; out = c.copy()
    for s in range(6):
        m = np.nonzero(side == s)[0]
        if not len(m): continue
        # flat boxes: thin across the wall, so that a panel and its frame do not mix
        for cell, colour in ((np.where(np.arange(3) == s >> 1, .30, size), True), (np.where(np.arange(3) == s >> 1, .05, size * .5), False)):
            q = (p[m] - lo) / cell; dims = tuple(np.ceil(q.max(0)).astype(int) + 3); at = np.ravel_multi_index(tuple(np.floor(q).astype(int).T), dims); value = c[m] if colour else np.log2(lum[m])[:, None]; B = [np.bincount(at, v, minlength=int(np.prod(dims))).reshape(dims) for v in (*value.T, np.ones(len(m)))]
            for i, b in enumerate(B):
                for k in range(3):
                    if colour or k != s >> 1: b = uniform_filter1d(uniform_filter1d(b, 3, axis=k, mode='constant'), 3, axis=k, mode='constant')
                B[i] = b
            g = q - .5; g[:, s >> 1] = np.floor(q[:, s >> 1]) if not colour else g[:, s >> 1]; S = [map_coordinates(b, g.T, order=1, mode='nearest') for b in B]; w = np.maximum(S[-1], 1e-9)
            if colour: h = np.stack(S[:3], 1) / w[:, None]; hue = h / np.maximum(h @ np.array([.3, .5, .2]), 1e-9)[:, None]
            else: mean = S[0] / w; off = np.log2(lum[m]) - mean; soft = np.where(abs(off) < least * 3, np.sign(off) * np.maximum(abs(off) - least, 0) * 1.5, off); bright = 2 ** (mean + soft)
        out[m] = hue * bright[:, None]
    y = x.copy(); y[use] = out; return y


def low(x, use, have, pos, nor, height, share=.62):
    """the small steps of the ground (a dune one cube high, the rim of a footprint) stand on edge to every lamp above and would be drawn as black lines: below `height` metres they get at least a share of the light of the ground beside them"""
    from scipy.spatial import cKDTree
    y = pos[..., 1]; ground = use & (nor[..., 1] > .5) & (abs(y) < height); edge = have & (abs(nor[..., 1]) < .5) & (abs(y) < height); out = x.copy()
    if not ground.any() or not edge.any(): return out, use
    _, i = cKDTree(pos[ground][:, ::2]).query(pos[edge][:, ::2], k=6); out[edge] = np.maximum(np.where(use[edge][:, None], x[edge], 0), x[ground][i].mean(1) * share); return out, use | edge
