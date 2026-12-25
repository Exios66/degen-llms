"""The skeleton the movements are made for: one ordinary man and one ordinary woman, joints only."""
import os

import numpy as np

from body import INDEX, NAMES, PARENT, Rig, macro
from rot import T, frame, unit

HERE = os.path.dirname(os.path.abspath(__file__))
NAMES, PARENT = NAMES[:58], PARENT[:58]  # hairTail, the last one, is swung in the browser
SHAPES = {"m": dict(sex="male", height=0.5), "f": dict(sex="female", height=0.5)}
MIRROR = [INDEX[n[:-1] + ("R" if n[-1] == "L" else "L")] if n[-1] in "LR" and n[:-1] + ("R" if n[-1] == "L" else "L") in INDEX else i for i, n in enumerate(NAMES)]


def joints(kind="m"):
    """(58, 3) joints in metres with the soles on the floor."""
    path = os.path.join(HERE, "rig.npz")
    if not os.path.exists(path):
        from mhdata import Data
        data = Data(os.environ["MH"])  # folder with MakeHuman's own data, only needed to measure anew
        rig = Rig(data)
        out = {}
        for k, s in SHAPES.items():
            v = data.shaped(macro(**s))
            out[k] = (rig.joints(v)[:58] - [0, v[:13380, 1].min(), 0]) * 0.1
        np.savez(path, **out)
    return np.load(path)[kind]


class Body:
    """Joints of one figure and what follows from them."""

    def __init__(self, kind="m"):
        self.J = joints(kind) if isinstance(kind, str) else np.asarray(kind, float)
        J = self.J
        self.off = np.array([J[i] - (J[p] if p >= 0 else 0) for i, p in enumerate(PARENT)])
        self.leg = self.len("thighL", "shinL") + self.len("shinL", "footL")
        self.arm = self.len("armL", "foreL") + self.len("foreL", "handL")
        # Rest frames of the limbs: y along the bone, z the axis the next joint bends about.
        self.F = {}
        for s in "LR":
            a, b = self.dir("arm" + s, "fore" + s), self.dir("fore" + s, "hand" + s)
            h = np.cross(a, b)
            self.F["arm" + s], self.F["fore" + s] = frame(a, h), frame(b, h)
            h = np.array([1.0, 0, 0])
            self.F["thigh" + s] = frame(self.dir("thigh" + s, "shin" + s), h)
            self.F["shin" + s] = frame(self.dir("shin" + s, "foot" + s), h)
            d = self.dir("hand" + s, "middle1" + s)
            n = np.cross(J[INDEX["index1" + s]] - J[INDEX["little1" + s]], d) * (1 if s == "L" else -1)
            self.F["hand" + s] = frame(d, n)  # z out of the back of the hand... see palm()

    def len(self, a, b):
        return float(np.linalg.norm(self.J[INDEX[b]] - self.J[INDEX[a]]))

    def dir(self, a, b):
        return unit(self.J[INDEX[b]] - self.J[INDEX[a]])

    def fk(self, L, root):
        """World turns and places from local turns (n, 58, 3, 3) and the place of the hips (n, 3)."""
        G, P = np.empty_like(L), np.empty(L.shape[:2] + (3,))
        for i, p in enumerate(PARENT):
            if p < 0:
                G[:, i], P[:, i] = L[:, i], root
            else:
                G[:, i] = G[:, p] @ L[:, i]
                P[:, i] = P[:, p] + G[:, p] @ self.off[i]
        return G, P

    @staticmethod
    def local(G):
        return np.stack([G[:, i] if p < 0 else T(G[:, p]) @ G[:, i] for i, p in enumerate(PARENT)], 1)
