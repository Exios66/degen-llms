"""Read the MakeHuman data of the npm package ara3d-data (CC0) and shape bodies with it.

Everything is in MakeHuman's own space until `metres()`: decimetres, Y up, facing +Z.
"""
import gzip
import json
import os

import numpy as np

TYPES = {"Float32Array": "<f4", "Uint32Array": "<u4", "Uint16Array": "<u2", "Int16Array": "<i2", "Uint8Array": "u1"}


def read_pack(path):
    raw = open(path, "rb").read()
    if raw[:2] == b"\x1f\x8b":
        raw = gzip.decompress(raw)
    assert raw[:4] == b"MHP1", path
    size = int.from_bytes(raw[4:8], "little")
    head = json.loads(raw[8:8 + size])
    body = raw[8 + size:]
    arrays = {a["name"]: np.frombuffer(body, TYPES[a["type"]], a["length"], a["offset"]) for a in head["arrays"]}
    return head["meta"], arrays


class Data:
    def __init__(self, folder):
        self.folder = folder
        self.catalog = json.load(open(os.path.join(folder, "catalog.json")))
        self.meta, self.base = read_pack(os.path.join(folder, "base.pack"))
        self.verts = self.base["positions"].reshape(-1, 3).astype(np.float64)
        meta, arrays = read_pack(os.path.join(folder, "targets.pack"))
        self._targets = meta["targets"]
        self._idx = arrays["idx"]
        self._raw = [arrays[c + "lo"].astype(np.uint16) | (arrays[c + "hi"].astype(np.uint16) << 8) for c in "xyz"]
        self._proxies = {}

    def names(self):
        return self._targets.keys()

    def target(self, name):
        """(vertex indices, offsets) of one shape."""
        at, n, scale = self._targets[name]
        d = np.stack([np.cumsum(c[at:at + n], dtype=np.uint16).astype(np.int16) for c in self._raw], 1)
        return np.cumsum(self._idx[at:at + n].astype(np.int64)), d * scale

    def shaped(self, weights):
        v = self.verts.copy()
        for name, w in weights.items():
            if abs(w) < 1e-6 or name not in self._targets:
                continue
            i, d = self.target(name)
            v[i] += d * w
        return v

    def proxy(self, file):
        if file not in self._proxies:
            self._proxies[file] = read_pack(os.path.join(self.folder, file))
        return self._proxies[file]

    def item(self, kind, name):
        return next(i for i in self.catalog[kind] if i["id"] == name)
