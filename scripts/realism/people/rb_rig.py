"""The one skeleton of all guests: the Rocketbox bones under our short names, all in one common rest stance.

Every bone lies along the axes of the FIGURE (x to its left, y up, z to the front) while the figure stands in the rest stance,
which is the bind pose of Business_Male_01. So a turn of nothing is that stance, and a movement cut for one character fits all.

    B, J = rb_rig.stance(names, turns, places)     the character's own bind -> joints of our 80 bones in the common stance
    points = rb_rig.repose(points, idx, w, ...)    the mesh brought into that stance
    idx, w = rb_rig.weights(points, idx, w, J)     weights for our bones, with the twist of the arms split

    python rb_rig.py <folder of numbers by rb_read.py>     writes rb_rig.json (names, library names, parents, turns, joints)
"""
import json
import os

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
FACE = [("eyeL", "LEye"), ("eyeR", "REye"), ("jaw", "MJaw"), ("lipLow", "MBottomLip"), ("lipLowL", "LMouthBottom"), ("lipLowR", "RMouthBottom"), ("lipUp", "MUpperLip"),
        ("lipUpL", "LUpperlip"), ("lipUpR", "RUpperlip"), ("canineL", "LCaninus"), ("canineR", "RCaninus"), ("cornerL", "LMouthCorner"), ("cornerR", "RMouthCorner"),
        ("cheekL", "LCheek"), ("cheekR", "RCheek"), ("lidTopL", "LEyeBlinkTop"), ("lidTopR", "REyeBlinkTop"), ("lidLowL", "LEyeBlinkBottom"), ("lidLowR", "REyeBlinkBottom"),
        ("browInL", "LInnerEyebrow"), ("browInR", "RInnerEyebrow"), ("browMid", "MMiddleEyebrow"), ("browOutL", "LOuterEyebrow"), ("browOutR", "ROuterEyebrow")]
ON_JAW = {"lipLow", "lipLowL", "lipLowR"}
#: bones of the library that are not ours: their weights go to another one
GONE = {"Bip01 MTongue": "jaw", "Bip01 LMasseter": "head", "Bip01 RMasseter": "head", "Bip01 MNose": "head"}


def _list():
    rows = [("hips", "Pelvis", None), ("spine", "Spine", "hips"), ("chest", "Spine1", "spine"), ("top", "Spine2", "chest"), ("neck", "Neck", "top"), ("head", "Head", "neck")]
    for s in "LR":
        rows += [("shoulder" + s, f"{s} Clavicle", "top"), ("arm" + s, f"{s} UpperArm", "shoulder" + s), ("armTwist" + s, None, "arm" + s),
                 ("fore" + s, f"{s} Forearm", "arm" + s), ("foreTwist" + s, None, "fore" + s), ("hand" + s, f"{s} Hand", "fore" + s)]
        for f, finger in enumerate(("thumb", "index", "middle", "ring", "little")):
            for j in (1, 2, 3):
                rows.append((f"{finger}{j}{s}", f"{s} Finger{f}{'' if j == 1 else j - 1}", f"{finger}{j - 1}{s}" if j > 1 else "hand" + s))
    for s in "LR":
        rows += [("thigh" + s, f"{s} Thigh", "hips"), ("shin" + s, f"{s} Calf", "thigh" + s), ("foot" + s, f"{s} Foot", "shin" + s), ("toe" + s, f"{s} Toe0", "foot" + s)]
    rows += [(n, lib, "jaw" if n in ON_JAW else "head") for n, lib in FACE]
    return rows


ROWS = _list()
NAMES = [r[0] for r in ROWS]
LIB = ["Bip01 " + r[1] if r[1] else None for r in ROWS]
INDEX = {n: i for i, n in enumerate(NAMES)}
PARENT = [INDEX[r[2]] if r[2] else -1 for r in ROWS]
MIRROR = [INDEX[n[:-1] + ("R" if n[-1] == "L" else "L")] if n[-1] in "LR" and n[:-1] + ("R" if n[-1] == "L" else "L") in INDEX else i for i, n in enumerate(NAMES)]
SOLE = 0.1017  # height of the ankle over the floor in the common stance
_file = os.path.join(HERE, "rb_rig.json")
DATA = json.load(open(_file)) if os.path.exists(_file) else None
#: turns of the library's bones in the common stance: (80, 3, 3), axes of the figure
REST = np.array(DATA["turns"]) if DATA else None


def mat(q):
    x, y, z, w = np.moveaxis(np.asarray(q, float), -1, 0)
    return np.stack([np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], -1),
                     np.stack([2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], -1),
                     np.stack([2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1)], -2)


def pick(names, a):
    """Rows of the library's bones in our order; a bone we made ourselves gets those of its parent."""
    names = [str(n) for n in names]
    return np.stack([a[..., names.index(LIB[i] or LIB[PARENT[i]]), :] if a.ndim < 4 else a[:, names.index(LIB[i] or LIB[PARENT[i]])] for i in range(len(NAMES))], -2 if a.ndim < 4 else 1)


def own(names, B, J):
    """A character's bind in our order: turns (80, 3, 3) and places (80, 3). B: (n, 3, 3), J: (n, 3), axes of the figure, metres."""
    names = [str(n) for n in names]
    k = [names.index(LIB[i] or LIB[PARENT[i]]) for i in range(len(NAMES))]
    return np.asarray(B, float)[k], np.asarray(J, float)[k]


def stance(names, B, J):
    """The character's joints in the common rest stance, soles on the floor."""
    B, J = own(names, B, J)
    rest = REST if REST is not None else B
    out = np.zeros((len(NAMES), 3))
    for i, p in enumerate(PARENT):
        out[i] = out[p] + rest[p] @ (B[p].T @ (J[i] - J[p])) if p >= 0 else 0
    out[:, 1] += SOLE * leg(out) - out[INDEX["footL"], 1]
    return out


def leg(J):
    """1 for a grown-up, less for a child."""
    size = np.linalg.norm(J[INDEX["shinL"]] - J[INDEX["thighL"]]) + np.linalg.norm(J[INDEX["footL"]] - J[INDEX["shinL"]])
    return min(1.0, size / 0.79)


def repose(points, normals, idx, w, names, B, J):
    """Bring a mesh from the character's bind into the common stance. idx: numbers of the LIBRARY's bones (names), w: weights that
    add up to one, (points, k). Joints of the stance come from `stance`."""
    names = [str(n) for n in names]
    new = stance(names, B, J)
    b, j = own(names, B, J)
    ours = {n: i for i, n in reversed(list(enumerate(LIB))) if n}
    turn, move = np.tile(np.eye(3), (len(names), 1, 1)), np.zeros((len(names), 3))
    for k, n in enumerate(names):
        i = ours.get(n, INDEX.get(GONE.get(n, "head")))
        turn[k] = REST[i] @ b[i].T
        move[k] = new[i] - turn[k] @ j[i]
    M = np.einsum("pk,pkij->pij", w, turn[idx])
    return np.einsum("pij,pj->pi", M, points) + np.einsum("pk,pki->pi", w, move[idx]), _unit(np.einsum("pij,pj->pi", M, normals)), new


def _unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def weights(points, idx, w, names, J, most=4):
    """Weights for our 80 bones: those that are gone go to a neighbour, upper and lower arm are split along their length so that the
    twist of the hand runs up the arm. points and J in the common stance. Returns (points, most) numbers and weights."""
    names = [str(n) for n in names]
    ours = {n: i for i, n in enumerate(LIB) if n}
    to = np.array([ours.get(n, INDEX[GONE.get(n, "head")]) for n in names])
    n = len(points)
    full = np.zeros((n, len(NAMES)))
    np.add.at(full, (np.arange(n)[:, None], to[idx]), w)
    for s in "LR":
        for bone, end in (("arm", "fore"), ("fore", "hand")):
            a, b = J[INDEX[bone + s]], J[INDEX[end + s]]
            t = np.clip((points - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1)
            t = t * t * (3 - 2 * t)
            i, k = INDEX[bone + s], INDEX[bone + "Twist" + s]
            full[:, k], full[:, i] = full[:, i] * t, full[:, i] * (1 - t)
    k = np.argsort(-full, axis=1)[:, :most]
    v = np.take_along_axis(full, k, 1)
    return k, v / np.maximum(v.sum(1, keepdims=True), 1e-9)


def _frame(y, z):
    y, z = _unit(np.asarray(y, float)), np.asarray(z, float)
    x = _unit(np.cross(y, z))
    return np.stack([x, y, np.cross(x, y)], -1)


class Body:
    """Joints of one figure and what follows from them, for the cutting room."""

    def __init__(self, kind="m"):
        self.kind = kind if isinstance(kind, str) else None
        self.J = J = np.array(DATA["joints"][kind]) if isinstance(kind, str) else np.asarray(kind, float)
        self.off = np.array([J[i] - (J[p] if p >= 0 else 0) for i, p in enumerate(PARENT)])
        self.leg = self.len("thighL", "shinL") + self.len("shinL", "footL")
        self.arm = self.len("armL", "foreL") + self.len("foreL", "handL")
        self.mid = (J[INDEX["armL"]] + J[INDEX["armR"]]) / 2
        # Rest frames of the limbs: y along the bone, z the axis the next joint bends about.
        self.F = {}
        for s in "LR":
            a, b = self.dir("arm" + s, "fore" + s), self.dir("fore" + s, "hand" + s)
            h = np.cross(a, b)
            self.F["arm" + s], self.F["fore" + s] = _frame(a, h), _frame(b, h)
            h = np.array([1.0, 0, 0])
            self.F["thigh" + s] = _frame(self.dir("thigh" + s, "shin" + s), h)
            self.F["shin" + s] = _frame(self.dir("shin" + s, "foot" + s), h)
            d = self.dir("hand" + s, "middle1" + s)
            n = np.cross(J[INDEX["index1" + s]] - J[INDEX["little1" + s]], d) * (1 if s == "L" else -1)
            self.F["hand" + s] = _frame(d, n)  # z out of the back of the hand

    def len(self, a, b):
        return float(np.linalg.norm(self.J[INDEX[b]] - self.J[INDEX[a]]))

    def dir(self, a, b):
        return _unit(self.J[INDEX[b]] - self.J[INDEX[a]])

    def fk(self, L, root):
        """World turns and places from local turns (n, 80, 3, 3) and the place of the hips (n, 3)."""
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
        return np.stack([G[:, i] if p < 0 else np.swapaxes(G[:, p], -1, -2) @ G[:, i] for i, p in enumerate(PARENT)], 1)


class Current:
    """The body the cutting room works on now: `REF.use("f")`, then everything reads her joints."""

    def __init__(self):
        self.bodies = {}
        self.use("m")
        self.__dict__["his"] = self.bodies["m"]

    def use(self, kind):
        if kind not in self.bodies:
            self.bodies[kind] = Body(kind)
        self.__dict__["now"] = self.bodies[kind]
        return self

    def __getattr__(self, name):
        return getattr(self.__dict__["now"], name)


if __name__ == "__main__":
    import sys
    folder = sys.argv[1]
    m, f = (np.load(f"{folder}/{n}.npz") for n in ("Business_Male_01", "Business_Female_01"))
    REST, _ = own(m["names"], mat(m["B"]) if m["B"].shape[-1] == 4 else m["B"], m["J"])
    out = {"names": NAMES, "library": LIB, "parent": PARENT, "turns": np.round(REST, 7).tolist(), "gone": GONE,
           "joints": {s: np.round(stance(d["names"], d["B"], d["J"]), 5).tolist() for s, d in (("m", m), ("f", f))}}
    json.dump(out, open(_file, "w"), separators=(",", ":"))
    for s in "mf":
        J = np.array(out["joints"][s])
        print(s, {n: J[INDEX[n]].round(3).tolist() for n in ("hips", "neck", "eyeL", "armL", "foreL", "handL", "thighL", "footL", "toeL")})
