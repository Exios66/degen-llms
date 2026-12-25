"""Turn meshes with cloth and skin on them into the game's own files: three levels of detail, shape axes, squeezed and packed.

A file: gzip of 'PPL2', length of the JSON head, the head, the arrays. Every array lies component by component; each number is
the difference to the one before it, and numbers of two bytes have all their low bytes first and then all their high ones.
That is what makes gzip bite. docs/js/gfx/figures.js undoes it.
"""
import gzip
import json
import os
import subprocess

import numpy as np

from body import normals, top4

HERE = os.path.dirname(os.path.abspath(__file__))


def squeeze(a):
    a = np.ascontiguousarray(a)
    flat = a.reshape(len(a), -1).T.astype(np.int64)
    d = np.diff(flat, axis=1, prepend=0)
    if a.dtype.itemsize == 1:
        return (d & 255).astype(np.uint8).tobytes()
    d = d & 65535
    return (d & 255).astype(np.uint8).tobytes() + (d >> 8).astype(np.uint8).tobytes()


def pack(path, meta, arrays):
    head = {"meta": meta, "arrays": []}
    body = bytearray()
    for name, a in arrays.items():
        a = np.asarray(a)
        head["arrays"].append([name, a.dtype.str[1:], int(np.prod(a.shape[1:]) if a.ndim > 1 else 1), len(a)])
        body += squeeze(a)
    h = json.dumps(head, separators=(",", ":")).encode()
    raw = b"PPL2" + len(h).to_bytes(4, "little") + h + bytes(body)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(gzip.compress(raw, 9, mtime=0))
    return os.path.getsize(path)


class Part:
    """One mesh of a piece, all of it of one stuff or of a few regions.

    v (n,3) metres; faces [(points, uvs)]; uv (m,2), (0,0) bottom left; W (n,bones); axes {name: (n,3)}; face {name: (n,3)} offsets of
    the face's expressions; region: index a face into the piece's regions; levels: triangles near, far, very far (0 = left out)."""

    def __init__(self, v, faces, uv, W, axes=None, face=None, region=0, levels=(3000, 900, 250), lock=None, lock_open=False, uv_weight=0.5, normal=None, mark=None, ao=None, smooth=True, norm_weight=0.4, flat=False):
        self.levels, self.uv_weight, self.norm_weight, self.lock_open = levels, uv_weight, norm_weight, lock_open
        region = np.full(len(faces), region) if np.isscalar(region) else np.asarray(region)
        key, self.of, self.uvi, reg, tris = {}, [], [], [], []
        for q, ((vs, us), r) in enumerate(zip(faces, region)):
            ids = []
            for a, b in zip(vs, us):
                k = (int(a), int(b), int(r)) if not flat else (int(a), int(b), int(r), q)
                if k not in key:
                    key[k] = len(key)
                    self.of.append(int(a))
                    self.uvi.append(int(b))
                    reg.append(int(r))
                ids.append(key[k])
            for i in range(1, len(ids) - 1):
                tris.append((ids[0], ids[i], ids[i + 1]))
        self.of = np.array(self.of)
        self.reg = np.array(reg, np.uint8)
        self.tris = np.array(tris, np.uint32)
        self.uv = np.asarray(uv, float)[self.uvi]
        self.base_v = np.asarray(v, float)
        self.W = np.asarray(W)
        self.axes = {k: np.asarray(d, float) for k, d in (axes or {}).items()}
        self.face = {k: np.asarray(d, float) for k, d in (face or {}).items()}
        self.given = None if normal is None else np.asarray(normal)
        self.mark = np.zeros(len(self.base_v), np.uint8) if mark is None else np.asarray(mark, np.uint8)
        self.ao = np.ones(len(self.base_v)) if ao is None else np.asarray(ao)
        self.lock = None if lock is None else np.asarray(lock, bool)
        self.flat = flat
        _, w = np.unique(np.round(self.base_v * 2e4).astype(np.int64), axis=0, return_inverse=True)
        self.w = w.ravel()[self.of] if not flat else np.arange(len(self.of))
        self.nw = int(self.w.max()) + 1

    def normals_of(self, v):
        """Smooth shading runs across the pattern's seams: points that share a place share a normal."""
        t = self.w[self.tris.astype(np.int64)]
        p = np.zeros((self.nw, 3))
        p[self.w] = v[self.of]
        good = (t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])
        return normals(p, t[good])[self.w]

    def fine(self):
        """Points, normals, uv and triangles of the fine model, on the points of this part."""
        if not hasattr(self, "n0"):
            self.n0 = self.normals_of(self.base_v) if self.given is None else self.given[self.of]
        return self.base_v[self.of], self.n0, self.uv, self.tris.astype(np.int64)


def simplify(parts, tmp, name="part"):
    """Three levels for every part, kept in part.lods (triangles on the part's own points)."""
    os.makedirs(tmp, exist_ok=True)
    jobs = []
    for i, p in enumerate(parts):
        v, n, uv, tris = p.fine()
        att = np.concatenate([n, uv, p.reg[:, None] * 3.0], 1).astype(np.float32)
        lock = np.zeros(len(v), np.uint8)
        if p.lock is not None:
            lock[p.lock[p.of]] = 1
        if p.lock_open:
            t = p.w[tris]
            e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1)
            u, c = np.unique(e, axis=0, return_counts=True)
            lock[np.isin(p.w, np.unique(u[c == 1]))] = 1
        base = os.path.join(tmp, f"{name}.{i}")
        for ext, a in (("idx", p.tris), ("pos", v.astype(np.float32)), ("att", att), ("lock", lock)):
            np.ascontiguousarray(a).tofile(f"{base}.{ext}")
        jobs.append({"base": base, "levels": [x for x in p.levels if x], "weights": [p.norm_weight] * 3 + [p.uv_weight] * 2 + [1.0]})
    path = os.path.join(tmp, f"{name}.jobs.json")
    json.dump(jobs, open(path, "w"))
    subprocess.run(["node", os.path.join(HERE, "simplify.mjs"), path], check=True)
    for p, j in zip(parts, jobs):
        p.lods = []
        for k, x in enumerate(p.levels):
            p.lods.append(np.fromfile(f"{j['base']}.lod{k}", np.uint32).astype(np.int64).reshape(-1, 3) if x else np.zeros((0, 3), np.int64))
    return parts


def write(path, name, parts, regions, layer, extra=None):
    """All parts of a piece into one file. Only points that some level uses are kept."""
    cols = {k: [] for k in ("pos", "nrm", "uv", "bone", "weight", "region", "mark", "ao")}
    names = {f"ax.{a}" for p in parts for a in p.axes} | {f"fx.{a}" for p in parts for a in p.face}
    axes = {k: [] for k in sorted(names)}
    axn = {k: [] for k in sorted(names)}
    lods = [[], [], []]
    n = 0
    for p in parts:
        v, n0, uv, _ = p.fine()
        order = np.concatenate([x.ravel() for x in p.lods])
        _, first = np.unique(order, return_index=True)
        order = order[np.sort(first)]
        new = np.full(len(v), -1, np.int64)
        new[order] = np.arange(len(order)) + n
        for i, x in enumerate(p.lods):
            lods[i].append(new[x])
        j, w = top4(p.W[p.of][order])
        cols["pos"].append(v[order]); cols["nrm"].append(n0[order]); cols["uv"].append(uv[order])
        cols["bone"].append(j); cols["weight"].append(w); cols["region"].append(p.reg[order])
        cols["mark"].append(p.mark[p.of][order]); cols["ao"].append(p.ao[p.of][order])
        for k in axes:
            d = (p.axes if k[0] == "a" else p.face).get(k[3:])
            if d is None:
                axes[k].append(np.zeros((len(order), 3))); axn[k].append(np.zeros((len(order), 3)))
            else:
                axes[k].append(d[p.of][order])
                axn[k].append(p.normals_of(p.base_v + d)[order] - p.normals_of(p.base_v)[order] if k[0] == "f" or p.mark.any() else np.zeros((len(order), 3)))
        n += len(order)
    cols = {k: np.concatenate(x) for k, x in cols.items()}
    lo, hi = cols["pos"].min(0), cols["pos"].max(0)
    size = np.maximum(hi - lo, 1e-6)
    assert cols["uv"].min() > -1e-3 and cols["uv"].max() < 1.001, (name, cols["uv"].min(), cols["uv"].max())
    uv = np.clip(cols["uv"], 0, 1)
    uv[:, 1] = 1 - uv[:, 1]   # from here on (0,0) is the top left dot of the picture
    arrays = {
        "pos": np.round((cols["pos"] - lo) / size * 65535).astype("<u2"),
        "nrm": np.round(cols["nrm"] * 127).astype("i1"),
        "uv": np.round(uv * 65535).astype("<u2"),
        "bone": cols["bone"], "weight": cols["weight"], "region": cols["region"], "mark": cols["mark"],
        "ao": np.round(np.clip(cols["ao"], 0, 1) * 255).astype("u1"),
    }
    for i, x in enumerate(lods):
        x = np.concatenate(x)
        arrays[f"lod{i}"] = x.astype("<u2") if n < 65536 else x.astype("<u4")
    tops = {}
    for k in axes:
        d = np.concatenate(axes[k])
        top = float(np.abs(d).max())
        if top < 3e-4:
            continue
        tops[k] = round(top, 6)
        arrays[k] = np.round(d / top * 127).astype("i1")
        dn = np.concatenate(axn[k])
        if np.abs(dn).max() > 0.02:
            arrays[k[:2] + "n" + k[2:]] = np.round(np.clip(dn, -1, 1) * 127).astype("i1")
    meta = {"name": name, "layer": layer, "lo": lo.round(5).tolist(), "size": size.round(5).tolist(), "regions": regions, "axes": tops, "tris": [int(sum(len(y) for y in x)) for x in lods], "points": n, **(extra or {})}
    size_ = pack(path, meta, arrays)
    print(f"{name:20s} {size_ / 1024:6.1f} KB  points {n:5d}  triangles {meta['tris']}", flush=True)
    return meta
