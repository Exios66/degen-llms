"""carry.py ROOM OLD : takes the light of an earlier bake over to a new division of the same room (other pieces of the plan, other groups, faces merged): every dot of the new sheets gets what the nearest dot of the old ones on the same side has.

  OLD: the folder of the old bake (its layout.pkl and bake/); the new one is WORK/ROOM as for build.py. Nothing is traced: the shapes and lamps must be the same.
"""
import os, pickle, shutil, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE]
import numpy as np
from scipy.spatial import cKDTree
import build, bakery, filter

name, OLD = sys.argv[1:3]; R, T = build.prepare(name); was = pickle.load(open(f'{OLD}/layout.pkl', 'rb'))['pieces']; shutil.rmtree(f'{bakery.WORK(R)}/bake', ignore_errors=True)
if os.path.exists(f'{bakery.WORK(R)}/layout.pkl'): os.remove(f'{bakery.WORK(R)}/layout.pkl')
draws, pieces = bakery.arranged(R); D = f'{bakery.WORK(R)}/bake'; os.makedirs(D, exist_ok=True); assert sorted(was) == sorted(pieces), 'other sheets'
for f in os.listdir(f'{OLD}/bake'):
    if f.startswith('air.') or f in ('inside.npy', 'normals.npy'): shutil.copy(f'{OLD}/bake/{f}', D)
side = lambda n: np.abs(n).argmax(-1) * 2 + (np.take_along_axis(n, np.abs(n).argmax(-1)[..., None], -1)[..., 0] < 0)
for a in pieces:
    z = np.load(f'{OLD}/bake/{a}.mask.npz'); full = R.sizes.get(a, (2048, 2048)); found = {}
    def look(w, h):
        """for this size of the old sheet: where every dot of the new one finds its light"""
        n = z['mask'].shape[1] // w; good = z['mask'] & ~z['inside']; W, H = full[0] // n, full[1] // n; share = good.astype(np.float32) if n == 1 else good.reshape(h, n, w, n).mean((1, 3)); p, m, there = filter.places(was[a], w, h); P, M, here = filter.places(pieces[a], W, H); best = np.zeros((H, W), np.int64); far = np.full((H, W), 9., np.float32); s, S = side(m), side(M)
        for least in (.6, .01):      # first from dots that lie wholly on their face; what has none within 15 cm asks those at an edge too
            for k in range(6):
                old, new = np.nonzero((share > least) & there & (s == k)), np.nonzero(here & (S == k) & (far > .15))
                if len(old[0]) and len(new[0]): d, i = cKDTree(p[old]).query(P[new], workers=2); g = d < far[new] - .1; q = (new[0][g], new[1][g]); best[q] = old[0][i[g]] * w + old[1][i[g]]; far[q] = d[g]
        print(f'sheet {a} {w}x{h} -> {W}x{H}: {100 * (far[here] < .08).mean():.1f} % within 8 cm, the farthest {far[here].max():.2f} m', flush=True); return best, here, far
    for f in sorted(os.listdir(f'{OLD}/bake')):
        if not (f.startswith(f'{a}.') and f.endswith('.npy')): continue
        x = np.load(f'{OLD}/bake/{f}'); h, w = x.shape[:2]
        if (w, h) not in found: found[w, h] = look(w, h)
        best, here, far = found[w, h]; np.save(f'{D}/{f}', np.where(here[..., None], x.reshape(-1, x.shape[-1])[best], 0).astype(x.dtype))
    w, h = z['mask'].shape[::-1]
    if (w, h) not in found: found[w, h] = look(w, h)
    best, here, far = found[w, h]; np.savez_compressed(f'{D}/{a}.mask.npz', mask=here, inside=here & (far > .30))      # what lies deep inside something had no light then either
print('carried', name, f'{time.process_time():.0f} s', flush=True)
