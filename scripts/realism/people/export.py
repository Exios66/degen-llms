"""Turn a dressed body into the game's own files: levels of detail, shape axes, quantised and packed."""
import gzip
import json
import os
import subprocess

import numpy as np

from body import normals, top4

HERE = os.path.dirname(os.path.abspath(__file__))


def pack(path, meta, arrays):
    """A small container: 'PPL1', length of the JSON head, the head, then the arrays, all gzipped."""
    head = {"meta": meta, "arrays": []}
    body = bytearray()
    for name, a in arrays.items():
        a = np.ascontiguousarray(a)
        while len(body) % 4:
            body.append(0)
        head["arrays"].append([name, a.dtype.str[1:], len(body), int(a.size)])
        body += a.tobytes()
    h = json.dumps(head, separators=(",", ":")).encode()
    h += b" " * (-len(h) % 4)
    raw = b"PPL1" + len(h).to_bytes(4, "little") + h + bytes(body)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(gzip.compress(raw, 9, mtime=0))
    return os.path.getsize(path)


class Piece:
    """One mesh of a person. v: points in metres (n,3); faces: [(points, uvs)]; uv (m,2); W (n,bones);
    axes: {name: (n,3) offsets}; faceset: {name: (n,3)} offsets of the face's expressions; region: one number a face."""

    def __init__(self, name, v, faces, uv, W, axes=None, region=None, regions=None, face=None, layer=None, levels=(3000, 1400, 350), lock_open=False, two=False, uv_weight=0.5, extra=None):
        self.name, self.layer, self.levels = name, layer or name, levels
        self.regions, self.two, self.lock_open, self.uv_weight = regions or [{"name": "main"}], two, lock_open, uv_weight
        self.extra = extra or {}
        region = np.zeros(len(faces), int) if region is None else np.asarray(region)
        key, self.of, self.uvi, self.reg, tris = {}, [], [], [], []
        for (vs, us), r in zip(faces, region):
            ids = []
            for a, b in zip(vs, us):
                k = (a, b, int(r))
                if k not in key:
                    key[k] = len(key)
                    self.of.append(a)
                    self.uvi.append(b)
                    self.reg.append(int(r))
                ids.append(key[k])
            for i in range(1, len(ids) - 1):
                tris.append((ids[0], ids[i], ids[i + 1]))
        self.of = np.array(self.of)
        self.reg = np.array(self.reg, np.uint8)
        self.tris = np.array(tris, np.uint32)
        self.uv = np.asarray(uv)[self.uvi]
        self.base_v = np.asarray(v, float)
        self.W = np.asarray(W)
        self.axes = {k: np.asarray(d, float) for k, d in (axes or {}).items()}
        self.face = {k: np.asarray(d, float) for k, d in (face or {}).items()}
        self._weld()

    def _weld(self):
        """Smooth shading runs across the pattern's seams: points that share a place share a normal."""
        _, w = np.unique(np.round(self.base_v * 1e5).astype(np.int64), axis=0, return_inverse=True)
        self.w = w.ravel()[self.of]
        self.nw = int(self.w.max()) + 1

    def _normals(self, v):
        t = self.w[self.tris]
        p = np.zeros((self.nw, 3))
        p[self.w] = v[self.of]
        good = (t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])
        return normals(p, t[good])[self.w]

    def write_job(self, tmp):
        p = self.base_v[self.of].astype(np.float32)
        self.n0 = self._normals(self.base_v)
        att = np.concatenate([self.n0, self.uv, self.reg[:, None] * 3.0], 1).astype(np.float32)
        lock = np.zeros(len(p), np.uint8)
        t = self.w[self.tris].astype(np.int64)
        e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1)
        u, c = np.unique(e, axis=0, return_counts=True)
        if self.lock_open:
            rim = np.unique(u[c == 1])
            lock[np.isin(self.w, rim)] = 1
        base = os.path.join(tmp, self.name)
        for ext, a in (("idx", self.tris), ("pos", p), ("att", att), ("lock", lock)):
            np.ascontiguousarray(a).tofile(f"{base}.{ext}")
        return {"base": base, "levels": list(self.levels), "weights": [0.4, 0.4, 0.4, self.uv_weight, self.uv_weight, 1.0]}

    def finish(self, tmp, path):
        lods = [np.fromfile(os.path.join(tmp, f"{self.name}.lod{i}"), np.uint32) for i in range(len(self.levels))]
        # The coarse levels use the first points of the list, so a far figure never reads the rest.
        order, seen = [], np.zeros(len(self.of), bool)
        counts = []
        for ix in reversed(lods):
            for i in ix:
                if not seen[i]:
                    seen[i] = True
                    order.append(i)
            counts.append(len(order))
        counts.reverse()
        order = np.array(order)
        new = np.full(len(self.of), -1, np.int64)
        new[order] = np.arange(len(order))
        pts = self.base_v[self.of][order]
        lo, hi = pts.min(0), pts.max(0)
        size = np.maximum(hi - lo, 1e-6)
        arrays = {
            "pos": np.round((pts - lo) / size * 65535).astype("<u2"),
            "nrm": np.round(self.n0[order] * 127).astype("i1"),
        }
        uv = self.uv[order]
        ulo, uhi = np.minimum(uv.min(0), 0), np.maximum(uv.max(0), 1)
        arrays["uv"] = np.round((uv - ulo) / (uhi - ulo) * 65535).astype("<u2")
        j, w = top4(self.W[self.of][order])
        arrays["bone"], arrays["weight"], arrays["region"] = j, w, self.reg[order]
        for i, ix in enumerate(lods):
            arrays[f"lod{i}"] = new[ix].astype("<u2" if len(order) < 65536 else "<u4")
        axes = {}
        for kind, table in (("ax", self.axes), ("fx", self.face)):
            for name, d in table.items():
                dv = d[self.of][order]
                top = float(np.abs(dv).max())
                if top < 2e-4:
                    continue
                dn = self._normals(self.base_v + d)[order] - self.n0[order]
                axes[f"{kind}.{name}"] = top
                arrays[f"{kind}.{name}"] = np.round(dv / top * 127).astype("i1")
                arrays[f"{kind}n.{name}"] = np.round(np.clip(dn, -1, 1) * 127).astype("i1")
        meta = {
            "name": self.name, "layer": self.layer, "lo": lo.round(5).tolist(), "size": size.round(5).tolist(),
            "uv": [*ulo.round(5).tolist(), *(uhi - ulo).round(5).tolist()], "counts": counts, "tris": [len(x) // 3 for x in lods],
            "regions": self.regions, "axes": {k: round(x, 6) for k, x in axes.items()}, "two": self.two, **self.extra,
        }
        return pack(path, meta, arrays), meta


def build(pieces, tmp, folder):
    os.makedirs(tmp, exist_ok=True)
    jobs = os.path.join(tmp, "jobs.json")
    json.dump([p.write_job(tmp) for p in pieces], open(jobs, "w"))
    subprocess.run(["node", os.path.join(HERE, "simplify.mjs"), jobs], check=True)
    out = {}
    for p in pieces:
        size, meta = p.finish(tmp, os.path.join(folder, p.name + ".bin"))
        out[p.name] = meta
        print(f"{p.name:28s} {size / 1024:6.0f} KB  points {meta['counts']}  triangles {meta['tris']}")
    return out
