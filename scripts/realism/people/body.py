"""Shapes of people: MakeHuman's macro sliders, fitting of its garments, the game's skeleton."""
import numpy as np

SUFFIX = ("L", "R")


def split3(v, names):
    lo, mid, hi = max(0, 1 - 2 * v), 1 - abs(2 * v - 1), max(0, 2 * v - 1)
    return [(n, w) for n, w in zip(names, (lo, mid, hi)) if w > 1e-6]


def macro(sex, age=0.5, weight=0.5, muscle=0.5, height=0.5, proportions=0.75, race=(0.34, 0.33, 0.33), cup=0.5, firm=0.5, extra=None):
    """Weights of MakeHuman targets. age .5 is 25 years, 1 is 90; race is (african, asian, caucasian)."""
    w = {}

    def add(n, x):
        if abs(x) > 1e-6:
            w[n] = w.get(n, 0) + x
    ages = [("young", 1 - (age - 0.5) * 2), ("old", (age - 0.5) * 2)] if age >= 0.5 else [("child", 1 - (age - 0.1875) / 0.3125), ("young", (age - 0.1875) / 0.3125)]
    muscles = split3(muscle, ("minmuscle", "averagemuscle", "maxmuscle"))
    weights = split3(weight, ("minweight", "averageweight", "maxweight"))
    h = height * 2 - 1
    p = proportions * 2 - 1
    for a, wa in ages:
        if wa < 1e-6:
            continue
        for r, wr in zip(("african", "asian", "caucasian"), race):
            add(f"macrodetails/{r}-{sex}-{a}", wr * wa)
        for m, wm in muscles:
            for k, wk in weights:
                c = wa * wm * wk
                add(f"macrodetails/universal-{sex}-{a}-{m}-{k}", c)
                if h:
                    add(f"macrodetails/height/{sex}-{a}-{m}-{k}-{'min' if h < 0 else 'max'}height", c * abs(h))
                if p:
                    add(f"macrodetails/proportions/{sex}-{a}-{m}-{k}-{'uncommon' if p < 0 else 'ideal'}proportions", c * abs(p))
                if sex == "female":
                    for cn, wc in split3(cup, ("mincup", "averagecup", "maxcup")):
                        for fn, wf in split3(firm, ("minfirmness", "averagefirmness", "maxfirmness")):
                            if (cn, fn) != ("averagecup", "averagefirmness"):
                                add(f"breast/{sex}-{a}-{m}-{k}-{cn}-{fn}", c * wc * wf)
    for n, x in (extra or {}).items():
        add(n, x)
    return w


def fit(proxy, v):
    """A garment on a shaped body: every point hangs on three points of the skin."""
    meta, a = proxy
    refs = a["refs"].reshape(-1, 3).astype(np.int64)
    ws = a["weights"].reshape(-1, 3)
    off = a["offsets"].reshape(-1, 3).astype(np.float64)
    s = np.ones(3)
    for k, sc in enumerate(meta["scale"]):
        if sc:
            s[k] = abs(v[int(sc[0]), k] - v[int(sc[1]), k]) / sc[2]
    return (v[refs] * ws[:, :, None]).sum(1) + off * s


def polys(a, keep=None):
    """Faces as lists of (vertex, uv) corners."""
    out = []
    at = 0
    fv, fu = a["faceVerts"], a["faceUVs"]
    sizes = a["faceSizes"] if len(a.get("faceSizes", ())) else np.full(len(fv) // 4, 4)
    for i, n in enumerate(sizes):
        n = int(n)
        vs, us = fv[at:at + n].astype(int), fu[at:at + n].astype(int)
        at += n
        if keep is None or keep(i, vs):
            out.append((vs.tolist(), us.tolist()))
    return out


def islands(faces, nuv):
    """The piece of the cutting pattern every face lies in."""
    parent = np.arange(nuv)

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x
    for _, us in faces:
        a = find(us[0])
        for u in us[1:]:
            b = find(u)
            if a != b:
                parent[b] = a
    return np.array([find(us[0]) for _, us in faces])


# ---- the skeleton of the game -------------------------------------------------------------------------------------

FINGERS = ("thumb", "index", "middle", "ring", "little")


def _bones():
    """name, parent, MakeHuman joint of its head, MakeHuman bones whose skin it moves"""
    out = [
        ("hips", None, "spine05.head", ("root", "pelvis.L", "pelvis.R", "spine05")),
        ("spine", "hips", "spine04.head", ("spine04", "spine03")),
        ("chest", "spine", "spine02.head", ("spine02",)),
        ("top", "chest", "spine01.head", ("spine01", "breast.L", "breast.R")),
        ("neck", "top", "neck01.head", ("neck01", "neck02", "neck03")),
        ("head", "neck", "head.head", ("head",)),
    ]
    for s in SUFFIX:
        out += [
            ("shoulder" + s, "top", f"clavicle.{s}.head", (f"clavicle.{s}",)),
            ("arm" + s, "shoulder" + s, f"upperarm01.{s}.head", (f"shoulder01.{s}", f"upperarm01.{s}")),
            ("armTwist" + s, "arm" + s, f"upperarm02.{s}.head", (f"upperarm02.{s}",)),
            ("fore" + s, "arm" + s, f"lowerarm01.{s}.head", (f"lowerarm01.{s}",)),
            ("foreTwist" + s, "fore" + s, f"lowerarm02.{s}.head", (f"lowerarm02.{s}",)),
            ("hand" + s, "fore" + s, f"wrist.{s}.head", tuple([f"wrist.{s}"] + [f"metacarpal{i}.{s}" for i in range(1, 5)])),
        ]
        for i, f in enumerate(FINGERS, 1):
            for k in (1, 2, 3):
                out.append((f"{f}{k}{s}", f"{f}{k - 1}{s}" if k > 1 else "hand" + s, f"finger{i}-{k}.{s}.head", (f"finger{i}-{k}.{s}",)))
        out += [
            ("thigh" + s, "hips", f"upperleg01.{s}.head", (f"upperleg01.{s}", f"upperleg02.{s}")),
            ("shin" + s, "thigh" + s, f"lowerleg01.{s}.head", (f"lowerleg01.{s}", f"lowerleg02.{s}")),
            ("foot" + s, "shin" + s, f"foot.{s}.head", (f"foot.{s}",)),
            ("toe" + s, "foot" + s, f"toe2-1.{s}.head", ()),
            ("eye" + s, "head", f"eye.{s}.head", (f"eye.{s}",)),
        ]
    # Ponytails, plaits and long hair swing on this one.
    out.append(("hairTail", "head", "head.head", ()))
    return out


BONES = _bones()
NAMES = [b[0] for b in BONES]
INDEX = {n: i for i, n in enumerate(NAMES)}
PARENT = [INDEX[b[1]] if b[1] else -1 for b in BONES]


class Rig:
    def __init__(self, data):
        self.data = data
        mh = {b["name"]: b for b in data.meta["bones"]}
        own = {m: i for i, b in enumerate(BONES) for m in b[3]}
        for n in mh:
            if n.startswith("toe"):
                own[n] = INDEX["toe" + n[-1]]

        def up(n):
            while n not in own:
                n = mh[n]["parent"]
            return own[n]
        self.map = np.array([up(b["name"]) for b in data.meta["bones"]])
        n = len(data.verts)
        W = np.zeros((n, len(BONES)), np.float32)
        off, bone, val = data.base["wOff"], data.base["wBone"], data.base["wVal"]
        rows = np.repeat(np.arange(n), np.diff(off.astype(np.int64)))
        np.add.at(W, (rows, self.map[bone]), val)
        # The deltoid is moved half by the arm, half by the collar bone.
        for s in SUFFIX:
            sh = [i for i, b in enumerate(data.meta["bones"]) if b["name"] == f"shoulder01.{s}"][0]
            m = bone == sh
            half = np.zeros(n, np.float32)
            np.add.at(half, rows[m], val[m] * 0.5)
            W[:, INDEX["arm" + s]] -= half
            W[:, INDEX["shoulder" + s]] += half
        self.W = W / np.maximum(W.sum(1, keepdims=True), 1e-9)
        J = data.meta["joints"]
        self.at = []
        for b in BONES:
            name = b[2].replace(".head", "____head")
            self.at.append(np.array(J[name]))

    def joints(self, v):
        return np.stack([v[i].mean(0) for i in self.at])


def top4(W):
    """The four strongest bones of every point, weights as bytes that add up to 255."""
    j = np.argsort(-W, 1)[:, :4]
    w = np.take_along_axis(W, j, 1)
    w = w / w.sum(1, keepdims=True)
    b = np.floor(w * 255 + 0.5).astype(int)
    b[:, 0] += 255 - b.sum(1)
    j = np.where(b > 0, j, 0)
    return j.astype(np.uint8), b.astype(np.uint8)


def normals(v, tris):
    """Smooth normals, weighted by angle."""
    n = np.zeros_like(v)
    p = v[tris]
    fn = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])
    fn /= np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-12)
    for k in range(3):
        a, b = p[:, (k + 1) % 3] - p[:, k], p[:, (k + 2) % 3] - p[:, k]
        c = (a * b).sum(1) / np.maximum(np.linalg.norm(a, axis=1) * np.linalg.norm(b, axis=1), 1e-12)
        np.add.at(n, tris[:, k], fn * np.arccos(np.clip(c, -1, 1))[:, None])
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
