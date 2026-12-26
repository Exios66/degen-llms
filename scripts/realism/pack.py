"""Light of a traced room into the files the game reads (format: README.md).

  import pack
  pack.write_lightmaps(folder, atlas, {"always": rgb, "day_noon": rgb, ...}, mask=cover, live={"glow": grey, ...})
  pack.write_volume(folder, lo, step, count, {"always": rgb[points,42,3], ...}, normals, {"day_noon": visible[points]})
  pack.read(folder)            # room.json as a dict; pack.save(folder, dict) writes it back

Arrays are linear float32, rows from the TOP of the picture. Blender keeps pictures from the bottom: turn them with a[::-1].
mask is 1 where the bake wrote something; the light is grown outwards from there, so that no black creeps in at the seams.
Points of the volume run x fastest, then z (south), then y (up): i = x + nx*(z + nz*y).
"""
import gzip, json, os, numpy as np
from PIL import Image
K = 120.0

def read(folder):
    p = os.path.join(folder, "room.json"); return json.load(open(p)) if os.path.exists(p) else {"version": 1, "layers": {}, "atlases": [], "probes": []}

def save(folder, d): json.dump(d, open(os.path.join(folder, "room.json"), "w"), separators=(",", ":"))

def grow(a, mask, rounds=24):
    """carry the light at the edge of every island outwards"""
    a = a.copy(); m = (mask > .5).astype(np.float32)
    for _ in range(rounds):
        if m.min() > 0: break
        s = np.zeros_like(a); w = np.zeros_like(m)
        for dy, dx in ((0,1),(1,0),(0,-1),(-1,0),(1,1),(-1,-1),(1,-1),(-1,1)):
            mm = np.roll(m, (dy, dx), (0, 1)); s += np.roll(a, (dy, dx), (0, 1)) * mm[..., None]; w += mm
        new = (m == 0) & (w > 0); a[new] = s[new] / w[new][:, None]; m[new] = 1
    if m.min() == 0: a[m == 0] = a[m > 0].mean(0)
    return a

def half(a): return (a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2]) / 4

def code(a, S, k=K): return np.log2(1 + np.clip(a, 0, S) * k) / np.log2(1 + S * k)

def webp(v, path, q):
    # a grain under one step: a wall in even light would show the steps of the coding
    v = v * 255 + np.random.default_rng(1).random(v.shape[:2])[..., None] * .8 + .1
    Image.fromarray(np.clip(v, 0, 255).astype(np.uint8)).save(path, quality=q, method=6)

def write_lightmaps(folder, atlas, layers, mask=None, live=None, quality=86, cut=99.97, floor=.004):
    """@returns bytes written. Layers darker than `floor` everywhere are left out."""
    os.makedirs(folder, exist_ok=True); d = read(folder); d["atlases"] += [{} for _ in range(atlas + 1 - len(d["atlases"]))]; size = 0; out = {}
    for name, a in layers.items():
        a = np.asarray(a, np.float32)[..., :3]; h, w = a.shape[:2]
        if mask is not None: a = grow(a, mask)
        S = float(np.percentile(a.max(-1), cut))
        if S < floor: continue
        S = max(S, .02); out[name] = {"k": K, "S": round(S, 4)}
        for b, tag, q in ((a, "", quality), (half(a), ".small", quality - 4)):
            p = os.path.join(folder, f"lm{atlas}.{name}{tag}.webp"); webp(code(b, S), p, q); size += os.path.getsize(p)
    entry = {"w": w, "h": h, "layers": out}
    if live:
        names = list(live)[:3]; a = np.stack([np.asarray(live[n], np.float32) for n in names] + [np.zeros((h, w), np.float32)] * (3 - len(names)), -1)
        if mask is not None: a = grow(a, mask)
        S = max(.02, float(np.percentile(a.max(-1), cut))); entry["live"] = {"names": names, "k": K, "S": round(S, 4)}
        for b, tag in ((a, ""), (half(a), ".small")): p = os.path.join(folder, f"lm{atlas}.live{tag}.webp"); webp(code(b, S), p, quality); size += os.path.getsize(p)
    d["atlases"][atlas] = entry; save(folder, d); return size

def fit(rgb, normals):
    """a level and a slope for each colour that come nearest to what the little ball shows: [points, 3 colours, (level, x, y, z)]"""
    A = np.concatenate([np.ones((len(normals), 1)), normals], 1); P = np.linalg.pinv(A)
    c = np.einsum("in,pnc->pci", P, rgb); c[..., 0] = np.maximum(c[..., 0], 0)
    # never more slope than one lamp alone would give, or a side turns black and then negative
    n = np.linalg.norm(c[..., 1:], axis=-1, keepdims=True); c[..., 1:] *= np.minimum(1, 1.95 * c[..., :1] / np.maximum(n, 1e-9)); return c

def write_volume(folder, lo, step, count, layers, normals, visible=None, inside=None, ys=None):
    """lo, step, count: [x, y, z] in game axes; layers: linear light on a white ball at every point; normals in game axes;
    visible: share of the sun's disc seen from the point, for each day layer; ys: the heights, if they are not even (at most 4); inside: points that lie in a wall or a thing (their light is taken from their neighbours)."""
    nx, ny, nz = count; d = read(folder); names = []; parts = []
    for name, rgb in layers.items():
        c = fit(np.asarray(rgb, np.float64), np.asarray(normals, np.float64)); v = np.ones(len(c)) if not visible or name not in visible else np.asarray(visible[name], np.float64)
        block = np.zeros((len(c), 4, 4)); block[:, :3] = c; block[:, 3, 0] = v; block = block.reshape(ny, nz, nx, 16)
        if inside is not None:
            good = ~np.asarray(inside, bool).reshape(ny, nz, nx)
            for _ in range(nx + nz):
                if good.all(): break
                s = np.zeros_like(block); w = np.zeros(good.shape)
                for ax in (0, 1, 2):
                    for sh in (1, -1):
                        g = np.roll(good, sh, ax).copy(); idx = [slice(None)] * 3; idx[ax] = 0 if sh == 1 else -1; g[tuple(idx)] = False; s += np.roll(block, sh, ax) * g[..., None]; w += g
                new = ~good & (w > 0); block[new] = s[new] / w[new][:, None]; good |= new
        most = np.abs(block[..., :12]).max(-1, keepdims=True); grain = 2.0 ** np.floor(np.log2(np.maximum(most, 1e-6))) / 64; block[..., :12] = np.round(block[..., :12] / grain) * grain      # a hundredth of the point's own light: the file packs to about half
        block[..., 12] = np.round(block[..., 12] * 64) / 64; names.append(name); parts.append(block.astype(np.float16))
    open(os.path.join(folder, "volume.bin"), "wb").write(gzip.compress(np.stack(parts).tobytes(), 9, mtime=0)); d["volume"] = {"min": list(map(float, lo)), "step": list(map(float, step)), "count": [nx, ny, nz], "layers": names, **({"ys": list(map(float, ys))} if ys else {})}
    save(folder, d); return os.path.getsize(os.path.join(folder, "volume.bin"))
