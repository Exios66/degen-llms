"""The clothes. Each garment becomes one piece: its mesh in three levels, the skin that it leaves bare, and one pair of pictures."""
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.ndimage import gaussian_filter

import bake as B
from body import INDEX, NAMES, fit, islands, normals, polys
from export import Part, simplify, write
from parts import AX_BODY, border, skin_part
from skin import linear, load, noise, sample, save, srgb, tri

PIECES = {}


def piece(name, **o):
    def on(f):
        PIECES[name] = (f, o)
        return f
    return on


def build(st, name, out, tmp):
    f, o = PIECES[name]
    f(st, name, out, tmp, **o)


# ---- cloth as numbers ---------------------------------------------------------------------------------------------

class Cloth:
    """A garment on the grown man's (or woman's) body: points in metres, faces with their places in the pattern, and for each
    point the points of the body that it hangs on (so that it follows every build, and the other sex)."""

    def __init__(self, st, sex, v, faces, uv, refs, ws, region=None, other=None):
        self.st, self.sex = st, sex
        self.v, self.faces, self.uv = np.asarray(v, float), faces, np.asarray(uv, float)
        self.refs, self.ws = refs, ws
        self.region = np.zeros(len(faces), int) if region is None else np.asarray(region)
        self.other = other          # the same garment on the other sex

    @property
    def shape(self):
        return self.st.shape[self.sex]

    def weights(self):
        W = (self.st.rig.W[self.refs] * np.clip(self.ws, 0, None)[:, :, None]).sum(1)
        return W / W.sum(1, keepdims=True)

    def follow(self, field):
        return (field[self.refs] * self.ws[:, :, None]).sum(1)

    def tris(self):
        return tri(self.faces)

    def keep(self, m):
        """Only some faces; points stay."""
        m = np.asarray(m)
        return Cloth(self.st, self.sex, self.v, [f for f, k in zip(self.faces, m) if k], self.uv, self.refs, self.ws, self.region[m], self.other)


def from_pack(st, sex, name, kind="outfits", both=False):
    p = st.data.proxy(st.data.item(kind, name)["file"])
    v = st.shape[sex].wear(p)[0]
    a = p[1]
    c = Cloth(st, sex, v, polys(a), a["uvs"].reshape(-1, 2), a["refs"].reshape(-1, 3).astype(int), a["weights"].reshape(-1, 3).astype(float))
    if both:
        c.other = st.shape["f" if sex == "m" else "m"].wear(p)[0]
    return c


def join(*cs):
    v, f, uv, refs, ws, reg, oth = [], [], [], [], [], [], []
    n = m = 0
    for c in cs:
        f += [([i + n for i in a], [i + m for i in b]) for a, b in c.faces]
        v.append(c.v); uv.append(c.uv); refs.append(c.refs); ws.append(c.ws); reg.append(c.region)
        oth.append(c.other if c.other is not None else c.v)
        n += len(c.v); m += len(c.uv)
    return Cloth(cs[0].st, cs[0].sex, np.concatenate(v), f, np.concatenate(uv), np.concatenate(refs), np.concatenate(ws), np.concatenate(reg), np.concatenate(oth) if any(c.other is not None for c in cs) else None)


def components(faces, n):
    """The number of the connected piece every face belongs to, biggest first."""
    p = np.arange(n)

    def find(x):
        while p[x] != x:
            p[x] = p[p[x]]
            x = p[x]
        return x
    for vs, _ in faces:
        a = find(vs[0])
        for q in vs[1:]:
            p[find(q)] = a
    root = np.array([find(vs[0]) for vs, _ in faces])
    ids, count = np.unique(root, return_counts=True)
    order = {k: i for i, k in enumerate(ids[np.argsort(-count, kind="stable")])}
    return np.array([order[r] for r in root])


# ---- skin that stays bare -----------------------------------------------------------------------------------------

def bare(st, cloth, bones, reach=0.07):
    """Skin beside a garment: faces of the body that no cloth hides, only on the named bones, never what the shared pieces have already."""
    sk = st.skin[cloth.sex]
    cv, v = getattr(cloth, "stand", None) or (cloth.v, sk.v)      # clothes were hung on somebody standing with the arms down
    n = normals(v, sk.tris) if hasattr(cloth, "stand") else sk.n
    t = BVHTree.FromPolygons(cv.tolist(), cloth.tris()[0].tolist())
    dom = st.rig.W.argmax(1)
    ok = np.isin(dom, [INDEX[b] for b in bones])
    shared = sk.sets["head"] | sk.sets["hands"] | sk.sets["legs"] | sk.sets["feet"] | (sk.part != "body")
    m = np.array([bool(ok[f[0]].all()) for f in sk.faces]) & ~shared
    ids = np.unique([x for f, k in zip(sk.faces, m) if k for x in f[0]])
    hid = np.zeros(len(v), bool)
    for i in ids:
        hid[i] = t.ray_cast(Vector(v[i] - n[i] * 0.015), Vector(n[i]), reach)[0] is not None
    m &= np.array([not hid[f[0]].all() for f in sk.faces])
    return m, hid


def bare_part(st, cloth, bones, levels, region):
    sk = st.skin[cloth.sex]
    m, hid = bare(st, cloth, bones)
    if not m.any():
        return None
    p = skin_part(sk, m, levels, region=region)
    p.base_v = np.where(hid[:, None], sk.v - sk.n * 0.005, sk.v)
    return p


# ---- pictures of a garment ----------------------------------------------------------------------------------------

def cloth_part(c, levels, ao=None, lock_open=True, **o):
    s = c.shape
    ax = {a: c.follow(s.axes[a]) for a in AX_BODY}
    if c.other is not None:
        ax["other"] = c.other - c.v
    return Part(c.v, c.faces, c.uv, c.weights(), ax, None, c.region, levels, lock_open=lock_open, ao=ao, **o)


def pictures(st, c, part, path, size=512, shade=None, pattern=None, rough=None, relief=None, over=2, ao=None, dark=0.62, q=(80, 78), flat=0):
    """Colour and normal picture of a finished part. shade, pattern, rough, relief: pictures of size*over dots in the pattern's plane."""
    S = size * over
    _, n0, uv, fine = part.fine()
    low = part.lods[0]
    nrm, hit = B.folds(uv, n0, fine, part.base_v[part.of], n0, low, S, relief)
    hh, hb = B.raster(uv, fine, S)
    col = np.full((S, S), 0.5) if shade is None else shade.copy()
    if ao is not None:
        a = (ao[part.of][fine[np.maximum(hh, 0)]] * hb).sum(-1)
        col = col * (1 - dark + dark * np.clip(a, 0, 1) ** 1.1)
    pat = np.zeros((S, S)) if pattern is None else pattern
    ro = np.full((S, S), 0.5) if rough is None else rough
    C = B.spread(np.dstack([col, col, col]), hh)
    C = srgb(C)
    if pattern is not None:
        C[..., 1] = B.spread(pat, hh)
        C[..., 2] = C[..., 0]
    N = np.dstack([nrm[..., :2] * 0.5 + 0.5, ro])
    N = B.spread(N, hh)
    if flat:
        C[:flat, :flat] = (srgb(0.5), 0, srgb(0.5)) if pattern is not None else srgb(0.5)
        N[:flat, :flat] = 0.5
    save(B.shrink(C, over), path + "_c.webp", q[0])
    save(B.shrink(N, over), path + "_n.webp", q[1])


def darkness(st, cs, reach=0.10, rays=36, body=True, sex=None):
    """Self shadow of clothes, for each of them the share of light at every point. All of `cs` and the body shade one another."""
    blockers = [(c.v, c.tris()[0]) for c in cs]
    if body:
        sk = st.skin[sex or cs[0].sex]
        blockers.append((sk.v - sk.n * 0.004, sk.tris))
    out = []
    for c in cs:
        t = c.tris()[0]
        n = normals(c.v, t)
        out.append(B.smooth_on(B.hollow(c.v, n, blockers, reach, rays), t, 1))
    return out


def colour_of(st, c, picture):
    """The package picture's colour in the middle of every face."""
    pic = load(f"{st.data.folder}/textures/{picture}")
    return sample(pic, np.array([c.uv[f[1]].mean(0) for f in c.faces]))


ARMS = ["armTwistL", "foreL", "foreTwistL", "armL", "armTwistR", "foreR", "foreTwistR", "armR"]
SHOULDERS = ARMS + ["shoulderL", "shoulderR", "top", "neck", "chest"]


# ---- first set, straight from the package ---------------------------------------------------------------------------

@piece("m_tux")
def tux(st, name, out, tmp):
    c = from_pack(st, "m", "toigo_suit_with_dinner_jacket")
    comp = components(c.faces, len(c.v))
    col = colour_of(st, c, "outfit_toigo_suit_with_dinner_jacket.jpg").mean(1)
    # 0 jacket, 1 trousers, 2 3 5 bow tie, 4 collar, the last shirt front, the rest buttons
    reg = np.where(comp == 0, np.where(col < 0.35, 1, 0), 0)
    size = np.bincount(comp)
    reg[comp == 1] = 2
    reg[np.isin(comp, [k for k in range(len(size)) if size[k] in (580, 316)])] = 3
    reg[np.isin(comp, [k for k in range(len(size)) if size[k] in (474, 194)])] = 4
    reg[np.isin(comp, [k for k in range(len(size)) if size[k] == 206])] = 5
    c.region = reg
    regions = [{"name": "shell", "kind": 9, "paint": "color", "rough": 0.85}, {"name": "lapel", "kind": 6, "paint": "silk", "rough": 0.35}, {"name": "trousers", "kind": 9, "paint": "trousers", "rough": 0.85},
               {"name": "bow", "kind": 6, "paint": "bow", "rough": 0.4}, {"name": "shirt", "kind": 0, "paint": "white", "rough": 0.7}, {"name": "button", "kind": 13, "paint": "black", "rough": 0.3}]
    ao, = darkness(st, [c])
    main = np.isin(reg, (0, 1, 2, 4))
    a, b = c.keep(main), c.keep(~main)
    p = cloth_part(a, (3600, 900, 260), ao)
    p2 = cloth_part(b, (420, 60, 0), ao, lock_open=False)
    simplify([p, p2], tmp, name)
    both = Part(c.v, c.faces, c.uv, c.weights(), {}, None, reg)
    both.lods = [both.tris.astype(np.int64)]
    pictures(st, a, p, f"{out}/tex/{name}", ao=ao)
    st.layer(name)
    st.add(name, write(f"{out}/piece/{name}.bin", name, [p, p2], regions, name, {"sex": "m"}))


@piece("m_oxford")
def oxford(st, name, out, tmp):
    c = from_pack(st, "m", "shoes02", "shoes")
    ao, = darkness(st, [c], body=False)
    p = cloth_part(c, (700, 200, 60), ao)
    simplify([p], tmp, name)
    pictures(st, c, p, f"{out}/tex/{name}", ao=ao, size=256)
    st.layer(name)
    st.add(name, write(f"{out}/piece/{name}.bin", name, [p], [{"name": "leather", "kind": 4, "paint": "shoe", "rough": 0.32}], name, {"sex": "m"}))


@piece("f_gown_halter")
def gown_halter(st, name, out, tmp):
    c = from_pack(st, "f", "toigo_halter_dress_with_fluted_skirt")
    ao, = darkness(st, [c])
    skin = bare_part(st, c, SHOULDERS, (900, 260, 90), 1)
    p = cloth_part(c, (2600, 800, 240), ao)
    simplify([p, skin], tmp, name)
    pictures(st, c, p, f"{out}/tex/{name}", ao=ao)
    st.layer(name)
    st.add(name, write(f"{out}/piece/{name}.bin", name, [p, skin], [{"name": "dress", "kind": 6, "paint": "color", "rough": 0.38}, {"name": "skin", "kind": 1, "paint": "skin", "rough": 0.5, "layer": "skin"}], name, {"sex": "f"}))
