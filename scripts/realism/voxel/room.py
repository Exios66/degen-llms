"""A room of cubes (masonry.Hall, kept as R.hall) among the others: what ../world needs of it to show, light and pack it.

    settle(R)            faces, parts and the light's sheet, worked out once
    pieces(R)            what the light is baked on, for bakery.py          free(R)   what stands in the light without a sheet of its own (lustres)
    save(…)              room.vox and room.small.vox, and their light in small
Parts: one for each group of masonry (`H.group`) and each piece of the plan `R.chunk` metres wide, so that what is out of sight is not drawn.
"""
import hashlib, os, sys, time
import numpy as np
import native, voxfile
from voxfile import linear, corners, NORMAL

SMALL = 5      # cells a dot of light for low graphics


def settle(R):
    H = R.hall
    if getattr(H, 'parts', None): return H.parts
    t = time.time(); P = H.P; seeds = [tuple(H.c(v, i) for i, v in enumerate(s)) for s in H.seeds]; seen = native.air(H.grid, seeds); kind, mix, grp = P.tables(); r = native.rects(H.grid, seen, kind, mix, grp, 1020); H.parts = []; W = getattr(R, 'chunk', 9.)
    a = r[:, 0] >> 1; AX = np.array([[0, 2, 1], [1, 0, 2], [2, 0, 1]])[a]; i = np.arange(len(r)); mid = np.zeros((len(r), 3)); mid[i, AX[:, 0]] = r[:, 1] + .5; mid[i, AX[:, 1]] = r[:, 2] + r[:, 4] / 2; mid[i, AX[:, 2]] = r[:, 3] + r[:, 5] / 2; mid = mid * H.cell + H.at; tile = np.floor((mid[:, [0, 2]] - 15) / W + .5).astype(int)
    for g, name in enumerate(P.groups):
        f = {'light': 2, **H.fields.get(name, {})}; whole = f.pop('whole', name not in ('', 'gallery', 'ceiling', 'floor')); mine = r[:, 7] == g
        for u in (np.unique(tile[mine], axis=0) if not whole else [None]) if mine.any() else []:
            m = mine if whole else mine & (tile == u).all(1); light = f['light']; H.parts.append(voxfile.part((name or 'walls') + ('' if whole else f'_{u[0]}_{u[1]}'), H.grid, P, H.cell, H.at, hollow=not light, rects=r[m], **f))
    H.width = R.sizes.get(0, (2048,))[0]; H.spot, h = voxfile.sheet(voxfile.dots(H.parts), H.width); H.high = int(-(-h // 64) * 64); R.sizes[0] = (H.width, H.high)
    print(f"cubes: {len(r)} rectangles, {len(P.tones)} tones, light {H.width}x{H.high}, {time.time() - t:.0f} s", flush=True); return H.parts


def corners4(parts, sheet=None, spot=None):
    """arrays as ../world has them; the colour of a mosaic is its mean, the place in the light covers whole dots"""
    out = []
    for p in parts:
        r = p['rects']; n = len(r); v, cu, cv = corners(p); q = np.arange(n)[:, None] * 4; t = np.concatenate([q + (0, 1, 2), q + (0, 2, 3)]).astype(np.int64); d = dict(v=v.reshape(-1, 3), n=np.repeat(NORMAL[r[:, 0]], 4, 0), uv=np.zeros((n * 4, 2)), t=t, cu=cu, cv=cv, part=p); out.append(d)
    return out


def tint(p, P):
    """the mean colour of every rectangle, linear"""
    L = np.array([linear(t[:3]) for t in P.tones]); r = p['rects']; c = np.zeros((len(r), 3)); one = p['tones'] >= 0; c[one] = L[p['tones'][one]]; k = ~one
    if k.any(): area = r[k, 4].astype(np.int64) * r[k, 5]; end = np.cumsum(area); S = np.add.reduceat(L[p['mosaic']], np.r_[0, end[:-1]]); c[k] = S / area[:, None]
    return np.repeat(c, 4, 0)


def pieces(R):
    """[(material, arrays with lm)] for the bake"""
    parts = settle(R); H = R.hall; lit = [p for p in parts if p['light']]; out = []; o = 0
    for p, d in zip(lit, corners4(lit)):
        n = len(p['rects']); size = np.ceil(p['rects'][:, 4:6] / p['light']); at = H.spot[o:o + n]; o += n; x = at[:, :1] + d.pop('cu') * size[:, :1]; y = at[:, 1:] + d.pop('cv') * size[:, 1:]; d.pop('part'); d['lm'] = np.stack([x / H.width, 1 - y / H.high], -1).reshape(-1, 2); d['c'] = tint(p, H.P); out.append(('cubes', d))
    return out


def free(R):
    out = []
    for p, d in zip([p for p in settle(R) if not p['light']], corners4([p for p in settle(R) if not p['light']])): [d.pop(k) for k in ('cu', 'cv', 'part')]; d['c'] = tint(p, R.hall.P); out.append(dict(key=p['name'], mat='cubes', atlas=-1, flags={k: v for k, v in p.items() if k == 'lamp'}, d=d, cubes=True))
    return out


def shown(R, folder, T):
    """for pictures in Blender: every face its colour, every stuff its shine -> [(material, arrays)], and the materials"""
    from PIL import Image
    parts = settle(R); P = R.hall.P; S = P.stuffs; which = np.array([t[3] for t in P.tones]); W = 4096; rects = []; out = []
    for p, d in zip(parts, corners4(parts)):
        r = p['rects']; big = np.maximum(r[:, 4:6], 1); first = p['tones'].copy(); m = first < 0; area = r[m, 4].astype(np.int64) * r[m, 5]; at = np.r_[0, np.cumsum(area)[:-1]] if m.any() else np.zeros(0, int); first[m] = p['mosaic'][at] if m.any() else first[m]; rects.append((p, d, big, first, m, at))
    size = np.concatenate([b for _, _, b, _, _, _ in rects]); one = np.concatenate([~m for *_, m, _ in rects]); size = np.where(one[:, None], 1, size); spot, h = voxfile.sheet(size, W); A = np.zeros((h, W, 3), np.uint8); C = np.array([t[:3] for t in P.tones], np.uint8); o = 0
    for p, d, b, first, m, at in rects:
        n = len(first); s = spot[o:o + n]; z = size[o:o + n]; o += n; A[s[~m, 1], s[~m, 0]] = C[first[~m]]
        for k, a in zip(np.nonzero(m)[0], at): x, y = s[k]; w_, h_ = b[k]; A[y:y + h_, x:x + w_] = C[p['mosaic'][a:a + w_ * h_]].reshape(h_, w_, 3)
        in_ = np.where((~m)[:, None], .5, 0.); u = s[:, :1] + np.where(m[:, None], d['cu'] * z[:, :1], .5); v = s[:, 1:] + np.where(m[:, None], d['cv'] * z[:, 1:], .5); uv = np.stack([u / W, 1 - v / h], -1).reshape(-1, 2); st = which[first]
        for k in np.unique(st): q = np.repeat(st == k, 4); ix = np.nonzero(q)[0]; e = dict(v=d['v'][ix], n=d['n'][ix], uv=uv[ix], c=np.ones((len(ix), 3)), t=(np.arange(len(ix) // 4)[:, None] * 4 + np.array([[0, 1, 2], [0, 2, 3]])[:, None]).reshape(-1, 3)); out.append((f'cubes{k}', e))
    Image.fromarray(A).save(folder + '/cubes.png'); [T.__setitem__(f'cubes{k}', dict(map='cubes.png', folder=folder + '/', rough=s['rough'], metal=s['metal'], clearcoat=s['coat'], sharp=1, **({'emit': [s['glow']] * 3} if s['glow'] else {}))) for k, s in enumerate(S)]; return out


def stamp(R): h = hashlib.sha1(); g = R.hall.grid; [h.update(g[i].tobytes()) for i in range(0, g.shape[0])]; h.update(repr((R.hall.P.tones, R.hall.P.stuffs, R.hall.P.ids, R.hall.fields, R.hall.at.tolist(), getattr(R, 'chunk', 9.))).encode()); return h.hexdigest()


def broad(R, w, h, least=12):
    """which dots of the light's sheet, rows from the bottom, lie in pieces large enough for a picture filter: nothing lies between the pieces, so the sheet itself does not show it"""
    H = R.hall; n = voxfile.dots(settle(R)); out = np.zeros((H.high, H.width), bool); [out.__setitem__((slice(y, y + b), slice(x, x + a)), True) for (x, y), (a, b) in zip(H.spot, n) if min(a, b) >= least]; k = H.width // w; return out[::k, ::k][::-1]


def save(R, folder, L, pack):
    """the files of the game, and the light L {layer: rows from the top} once more for low graphics, with coarser dots on a sheet of its own -> size of that sheet"""
    parts = settle(R); H = R.hall; voxfile.write(folder + '/room.vox', H.P, parts, light=H.width, high=H.high); low = [{**p, 'light': p['light'] and SMALL} for p in parts if not p.get('fine')]; lit = [p for p in low if p['light']]; n = voxfile.dots(lit); W = H.width // 2; spot, h = voxfile.sheet(n, W); h = -(-h // 64) * 64; voxfile.write(folder + '/room.small.vox', H.P, low, light=W, high=h)
    keep = np.concatenate([np.full(len(p['rects']), not p.get('fine')) for p in parts if p['light']]); full = voxfile.dots(parts)[keep]; from_ = H.spot[keep]; area = n[:, 0] * n[:, 1]; k = np.repeat(np.arange(len(n)), area); q = np.arange(area.sum()) - np.repeat(np.r_[0, np.cumsum(area)[:-1]], area); u, v = q % n[k, 0], q // n[k, 0]; X, Y = spot[k, 0] + u, spot[k, 1] + v
    J = pack.read(folder)['atlases'][0]['layers']
    for name, a in L.items():
        if name not in J: continue
        s = np.zeros((len(k), 3), np.float64); div = H.width // a.shape[1]
        for i in range(3):
            for j in range(3): x = from_[k, 0] + np.minimum(((u + (i + .5) / 3) / n[k, 0] * full[k, 0]).astype(int), full[k, 0] - 1); y = from_[k, 1] + np.minimum(((v + (j + .5) / 3) / n[k, 1] * full[k, 1]).astype(int), full[k, 1] - 1); s += a[y // div, x // div]
        out = np.zeros((h, W, 3), np.float32); out[Y, X] = s / 9; pack.webp(pack.code(out, J[name]['S'], J[name]['k']), f'{folder}/lm0.{name}.small.webp', 80)
    return [int(W), int(h)]
