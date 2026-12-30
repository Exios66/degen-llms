"""A room of cubes (masonry.Hall, kept as R.hall) among the others: what ../world needs of it to show, light and pack it.

    settle(R)            faces, parts and the light's sheet, worked out once
    pieces(R)            what the light is baked on, for bakery.py          free(R)   what stands in the light without a sheet of its own (lustres)
    save(…)              room.vox and room.small.vox, and their light in small
Parts: one for each group of masonry (`H.group`) and each piece of the plan `R.chunk` metres wide, so that what is out of sight is not drawn.
"""
import copy, hashlib, os, time
from types import SimpleNamespace
import numpy as np
from scipy.spatial import cKDTree
import native, voxfile
from masonry import halved, votes
from voxfile import linear, corners, NORMAL

SMALL = 2      # cubes a dot of light for low graphics


TILED = '', 'gallery', 'ceiling', 'floor'      # the house itself: groups that are drawn by pieces of the plan
AXES = np.array([[0, 2, 1], [1, 0, 2], [2, 0, 1]])      # for a side >> 1: across, along u, along v


def cut_up(r, H, W, groups):
    """cuts the rectangles of these groups where one piece of the plan ends and the next begins"""
    for axis in (0, 2):
        for k in range(-9, 10):
            line = int(round((15 + W * (k - .5) - H.at[axis]) / H.cell))
            for u in (2, 3):      # columns of the place along u and v; their lengths stand two farther on
                m = (AXES[r[:, 0] >> 1, u - 1] == axis) & (r[:, u] < line) & (r[:, u] + r[:, u + 2] > line) & np.isin(r[:, 7], groups)
                if m.any(): rest = r[m].copy(); rest[:, u + 2] -= line - rest[:, u]; rest[:, u] = line; r[m, u + 2] = line - r[m, u]; r = np.concatenate([r, rest])
    return r


def divided(H, seeds, W, light=2, clean=False):
    """the faces of a grid that can be seen from the seeds (cells) as parts: one for each group, and those of the house itself by pieces of the plan W metres wide. clean: no face reaches from one piece into the next. A group with back=0 stands at the north edge, where no camera gets behind it: the simpler room leaves out what looks north"""
    P = H.P; kind, mix, grp = P.tables(); r = native.rects(H.grid, native.air(H.grid, seeds), kind, mix, grp, 1020); parts = []; gives = [g for g, name in enumerate(P.groups) if H.fields.get(name, {}).get('gives')]
    if gives:      # what gives way as a whole must not leave a hole: everything else gets its faces as if it were not there
        own = np.isin(grp, gives); own[[0, 65535]] = False; kept = []      # taken out of the grid itself for a moment: a second one would be a gigabyte
        for x in range(0, H.grid.shape[0], 64): b = H.grid[x:x + 64]; m = np.flatnonzero(own[b]); kept.append((m, b.ravel()[m])); b.reshape(-1)[m] = 0
        try: rest = native.rects(H.grid, native.air(H.grid, seeds), kind, mix, grp, 1020)
        finally:
            for x, (m, was) in zip(range(0, H.grid.shape[0], 64), kept): H.grid[x:x + 64].reshape(-1)[m] = was
        r = np.concatenate([r[np.isin(r[:, 7], gives)], rest[~np.isin(rest[:, 7], gives)]])
    away = [g for g, name in enumerate(P.groups) if H.fields.get(name, {}).get('back', 1) == 0]
    if clean and away: r = r[~(np.isin(r[:, 7], away) & (r[:, 0] == 5))]
    if clean: r = cut_up(r, H, W, [g for g, name in enumerate(P.groups) if name in TILED])
    a = r[:, 0] >> 1; AX = AXES[a]; i = np.arange(len(r)); mid = np.zeros((len(r), 3)); mid[i, AX[:, 0]] = r[:, 1] + .5; mid[i, AX[:, 1]] = r[:, 2] + r[:, 4] / 2; mid[i, AX[:, 2]] = r[:, 3] + r[:, 5] / 2; mid = mid * H.cell + H.at; tile = np.floor((mid[:, [0, 2]] - 15) / W + .5).astype(int)
    for g, name in enumerate(P.groups):
        f = {'light': light, **H.fields.get(name, {})}; f.pop('back', None); whole = f.pop('whole', name not in TILED); mine = r[:, 7] == g
        for u in (np.unique(tile[mine], axis=0) if not whole else [None]) if mine.any() else []:
            m = mine if whole else mine & (tile == u).all(1); whole or f.update(tile=[round(15 + W * (v - .5 + e), 3) for e in (0, 1) for v in u.tolist()]); parts.append(voxfile.part((name or 'walls') + ('' if whole else f'_{u[0]}_{u[1]}'), H.grid, P, H.cell, H.at, hollow=not f['light'], rects=r[m], **f))
    return parts


def one_stuff(P, groups, metal=False, smooth=0):
    """in these groups all that is neither metal nor lamp becomes one stuff of middling roughness and all metal another (metal=True: metal goes with the rest), so that one face may carry all its tones: from afar nobody tells rough stone from smooth paint. smooth: what is smoother than that (polished stone) stays a stuff of its own; for the fine floor of a room, at the end of its build"""
    of = lambda i: P.stuffs[P.tones[P.ids[i][0]][3]]; own = [i for i, (t, g) in enumerate(P.ids) if i and P.groups[g] in groups and not of(i).get('glow')]; made = {}
    for ids in ([own] if metal else [[i for i in own if bool(of(i).get('metal')) == m and (of(i).get('rough', .8) < smooth) == p] for m in (False, True) for p in (False, True)]):
        if not ids: continue
        mean = lambda k: float(np.mean([of(i).get(k, 0) for i in ids])); s = P.stuff(1, rough=round(mean('rough'), 2), vary=round(mean('vary'), 3), grain=1, **({} if metal else dict(metal=round(mean('metal'), 2))))
        for i in ids:
            t, g = P.ids[i]; c = (*P.tones[t][:3], s)
            if c not in made: made[c] = len(P.tones); P.tones.append(c)
            P.ids[i] = (made[c], g)


def coarse(H, least=None, flat=(), slab=16, twice=None, drop=(), one=(), shine=()):
    """the same room in cubes twice as large, for low graphics: a large cube stands where half of it was full (least: {group: how many of its 8 cells are enough}, for bars and leaves) and takes the tone that shows most, what glows before what does not. flat: groups one cell high, which are painted on what they lie on. twice: {group: (how many of 8, None or the ids of a lining that shows only where nothing lies over it)} for long slanting things that save nothing at twice the size: they are drawn at four times it, or at eight times with a third number 4 (rocks, already hewn in large cubes). drop: groups of fine inlay that are left out: at twice the size they would be blotches. one: groups ('' = the house itself) in which all that is neither metal nor lamp becomes one stuff and all metal another, shine: those in which metal goes with the rest: many fewer faces, the same picture from afar"""
    P = copy.deepcopy(H.P); [k.update(grain=1) for k in P.stuffs]; one_stuff(P, one); one_stuff(P, shine, True); n = len(P.ids); group = np.array([i[1] for i in P.ids]); need, first = votes(P); wins = need == 1; paint = np.zeros(65536, bool); paint[1:n] = np.isin(group[1:], [P.groups.index(k) for k in flat]); out_ = np.zeros(65536, bool); out_[1:n] = np.isin(group[1:], [P.groups.index(k) for k in drop])
    for k, v in (least or {}).items(): need[1:n][group[1:] == P.groups.index(k)] = v
    need[wins] = 1
    g = H.grid; assert not any(k % 2 for k in g.shape); out = np.zeros([k // 2 for k in g.shape], np.uint16)
    for x in range(0, g.shape[0], slab):
        x1 = min(x + slab, g.shape[0]); b = np.pad(g[max(x - 1, 0):x1 + 1], ((int(x == 0), int(x1 == g.shape[0])), (1, 1), (1, 1)), mode='edge')
        if drop: b[out_[b]] = 0
        m = paint[b]
        if m.any(): below = b[:, :-1]; below[m[:, 1:]] = b[:, 1:][m[:, 1:]]; b[m] = 0
        out[x // 2:x1 // 2] = halved(b, need, first)
    for k, (v, lining, *more) in (twice or {}).items():
        s = more[0] if more else 2; v = v * (s // 2) ** 3
        own = np.zeros(65536, bool); own[1:n] = group[1:] == P.groups.index(k); m = own[out]; q = np.argwhere(m); a, z = q.min(0) // s * s, np.minimum(-(-(q.max(0) + 1) // s) * s, np.array(out.shape) // s * s); box = tuple(slice(i, j) for i, j in zip(a, z)); O = out[box]; B = np.where(m[box], O, 0); w = [i // s for i in B.shape]
        B = B.reshape(w[0], s, w[1], s, w[2], s).transpose(0, 2, 4, 1, 3, 5).reshape(*w, s ** 3); full = (B > 0).sum(-1) >= v; tone = np.zeros(w, np.uint16); most = np.zeros(w, int)
        for i in np.unique(B[B > 0]): c = (B == i).sum(-1); t = c > most; tone[t] = i; most[t] = c[t]
        if lining is not None:      # the lining of a trough stays inside
            inner = np.zeros(65536, bool); inner[lining] = True; coat = np.where(inner[B], 0, B); shell = np.zeros(w, np.uint16); most[:] = 0; ids, c = np.unique(coat[coat > 0], return_counts=True); shell[:] = ids[c.argmax()]
            for i in ids: c = (coat == i).sum(-1); t = c > most; shell[t] = i; most[t] = c[t]
            over = np.zeros(w, bool); over[:, :-1] = full[:, 1:]; lined = inner[B].any(-1) & ~over; tone = np.where(lined, np.where(inner[tone], tone, np.where(inner[B], B, 0).max(-1)), shell)
        big = np.where(full, tone, 0)
        for ax in range(3): big = np.repeat(big, s, ax)
        O[m[box]] = 0; free_ = O == 0; O[free_] = big[free_]
    return SimpleNamespace(P=P, grid=out, cell=H.cell * 2, at=H.at, fields={k: {**f, **({'light': SMALL} if f.get('light', 1) else {})} for k, f in H.fields.items()}, seeds=[tuple(H.c(v, i) // 2 for i, v in enumerate(s)) for s in H.seeds])


def places(parts, spot, n):
    """where the dots of a sheet lie in the room -> positions, side, column, row"""
    P = []; S = []; X = []; Y = []; o = 0
    for p in parts:
        v, cu, cv = corners(p); r = p['rects']; k = len(r); d, at = n[o:o + k], spot[o:o + k]; o += k; q = np.arange(k); first = v[q, np.argmin(cu + cv, 1)]; U = v[q, np.argmax(cu * 2 - cv, 1)] - first; V = v[q, np.argmax(cv * 2 - cu, 1)] - first
        area = d[:, 0].astype(np.int64) * d[:, 1]; k = np.repeat(q, area); i = np.arange(area.sum()) - np.repeat(np.r_[0, np.cumsum(area)[:-1]], area); a, b = i % d[k, 0], i // d[k, 0]
        P.append((first[k] + U[k] * ((a + .5) / d[k, 0])[:, None] + V[k] * ((b + .5) / d[k, 1])[:, None]).astype(np.float32)); S.append(r[k, 0].astype(np.int8)); X.append(at[k, 0] + a); Y.append(at[k, 1] + b)
    return np.concatenate(P), np.concatenate(S), np.concatenate(X), np.concatenate(Y)


def settle(R):
    H = R.hall
    if getattr(H, 'parts', None): return H.parts
    t = time.time(); H.parts = divided(H, [tuple(H.c(v, i) for i, v in enumerate(s)) for s in H.seeds], getattr(R, 'chunk', 9.))
    H.width = R.sizes.get(0, (2048,))[0]; H.spot, h, H.common = voxfile.lay(H.parts, H.width); H.high = int(-(-h // 64) * 64); R.sizes[0] = (H.width, H.high)
    print(f"cubes: {sum(len(p['rects']) for p in H.parts)} rectangles, {len(H.P.tones)} tones, light {H.width}x{H.high}, {time.time() - t:.0f} s", flush=True); return H.parts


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
        n = len(p['rects']); size = voxfile.dots([p]); at = H.spot[o:o + n]; o += n; x = at[:, :1] + d.pop('cu') * size[:, :1]; y = at[:, 1:] + d.pop('cv') * size[:, 1:]; d.pop('part'); d['lm'] = np.stack([x / H.width, 1 - y / H.high], -1).reshape(-1, 2); d['c'] = tint(p, H.P); out.append(('cubes', d))
    return out


def free(R):
    out = []
    for p, d in zip([p for p in settle(R) if not p['light']], corners4([p for p in settle(R) if not p['light']])): [d.pop(k) for k in ('cu', 'cv', 'part')]; d['c'] = tint(p, R.hall.P); out.append(dict(key=p['name'], mat='cubes', atlas=-1, flags={k: v for k, v in p.items() if k == 'lamp'}, d=d, cubes=True))
    return out


def shown(R, folder, T):
    """for pictures in Blender (SMALL=1: of the simpler room): every face its colour, every stuff its shine -> [(material, arrays)], and the materials"""
    from PIL import Image
    P, parts = smaller(R) if os.environ.get('SMALL') else (R.hall.P, settle(R)); S = P.stuffs; which = np.array([t[3] for t in P.tones]); W = 4096; rects = []; out = []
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
    H = R.hall; n = voxfile.dots(settle(R)); out = np.zeros((H.high, H.width), bool); [out.__setitem__((slice(y, y + b), slice(x, x + a)), True) for (x, y), (a, b) in zip(H.spot, n) if min(a, b) >= least]; x, y, a, b = H.common or (0, 0, 0, 0); out[y:y + b, x:x + a] = True; k = H.width // w; return out[::k, ::k][::-1]


def smaller(R):
    """the parts of the coarse room -> palette, parts"""
    H = R.hall; K = coarse(H, **getattr(R, 'coarse', {})); assert all(K.grid[s] == 0 for s in K.seeds), 'a seed lies in a cube'; return K.P, divided(K, K.seeds, getattr(R, 'chunk', 9.), SMALL, clean=True)


def pure(H, x, y, parts, width):
    """which dots of the sheet still belong to one rectangle alone on a sheet `width` wide: where two share a dot, one is lit by what falls on the other"""
    div = H.width // width; n = voxfile.dots([p for p in parts if p['light']]); own = np.repeat(np.arange(len(n)), n[:, 0] * n[:, 1]); at = (y // div) * width + x // div; size = width * (H.high // div + 1)
    lo, hi = np.full(size, len(n)), np.full(size, -1); np.minimum.at(lo, at, own); np.maximum.at(hi, at, own); return (lo == hi)[at]


def save(R, folder, L, pack):
    """the files of the game, and the room in larger cubes for low graphics with the light L {layer: rows from the top} looked up for them, on a sheet of its own -> size of that sheet"""
    parts = settle(R); H = R.hall; voxfile.write(folder + '/room.vox', H.P, parts, light=H.width, high=H.high); lit = [p for p in parts if p['light']]; at, side, x, y = places(lit, H.spot, voxfile.dots(lit))
    P, low = smaller(R); lit = [p for p in low if p['light']]; n = voxfile.dots(lit); W = H.width // 2; spot, h, _ = voxfile.lay(lit, W); h = int(-(-h // 64) * 64); voxfile.write(folder + '/room.small.vox', P, low, light=W, high=h); print(f"cubes for low graphics: {sum(len(p['rects']) for p in low)} rectangles, light {W}x{h}", flush=True)
    to, face, X, Y = places(lit, spot, n); near = np.zeros((len(to), 6), np.int64); weigh = np.zeros((len(to), 6)); good = pure(H, x, y, parts, min(a.shape[1] for a in L.values())) if getattr(R, 'pure', False) else np.ones(len(at), bool)
    for some, within in ((np.ones(len(at), bool), 1e9),) + (((good, .25),) if not good.all() else ()):      # where no such dot is near the others stay
        for k in range(6):
            a, b = np.nonzero((side == k) & some)[0], np.nonzero(face == k)[0]
            if len(a) < 6: continue
            d, i = cKDTree(at[a]).query(to[b], 6, workers=2); u = d[:, 0] < within; near[b[u]] = a[i[u]]; weigh[b[u]] = np.exp(-(d[u] / .06) ** 2) + 1e-6 / (d[u] + 1e-3)
    weigh /= weigh.sum(1, keepdims=True); J = pack.read(folder)['atlases'][0]['layers']
    for name, a in L.items():
        if name not in J: continue
        div = H.width // a.shape[1]; out = np.zeros((h, W, 3), np.float32); out[Y, X] = (a[y[near] // div, x[near] // div] * weigh[..., None]).sum(1); pack.webp(pack.code(out, J[name]['S'], J[name]['k']), f'{folder}/lm0.{name}.small.webp', 80)
    return [int(W), h]
