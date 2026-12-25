"""Head, hands and the bits of skin that show: their pictures and their meshes.

A skin picture holds the head, one hand, one foot and a patch of plain skin; nothing else of the body is copied out of the package.
"""
import os

import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from PIL import Image
from scipy.ndimage import gaussian_filter, distance_transform_edt

from bake import raster, relief, spread, unit
from body import INDEX, fit, islands, normals, polys

SIZE = 1024
SS = 1
# Where things lie in the picture (u0, v0, u1, v1), (0,0) at the bottom left.
HEAD = (0.004, 0.004, 0.560, 0.996)
HAND = (0.580, 0.700, 0.880, 0.990)
FOOT = (0.580, 0.440, 0.830, 0.680)
PLAIN = (0.580, 0.010, 0.990, 0.420)
MOUTH = (0.900, 0.880, 0.990, 0.990)


def srgb(x):
    x = np.clip(x, 0, 1)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055)


def linear(x):
    return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)


def load(path, channels=3):
    return np.asarray(Image.open(path).convert("RGBA" if channels == 4 else "RGB"), np.float32)[::-1] / 255


def sample(pic, uv):
    """Bilinear, (0,0) at the bottom left, rows upwards."""
    h, w = pic.shape[:2]
    x, y = np.clip(uv[..., 0], 0, 1) * w - 0.5, np.clip(uv[..., 1], 0, 1) * h - 0.5
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = (x - x0)[..., None], (y - y0)[..., None]
    g = lambda a, b: pic[np.clip(b, 0, h - 1), np.clip(a, 0, w - 1)]
    return (g(x0, y0) * (1 - fx) + g(x0 + 1, y0) * fx) * (1 - fy) + (g(x0, y0 + 1) * (1 - fx) + g(x0 + 1, y0 + 1) * fx) * fy


def into(rect, uv, lo, hi, keep=True):
    """Move a box of the old sheet into a box of ours, same scale both ways if `keep`."""
    r0, r1 = np.array(rect[:2]), np.array(rect[2:])
    s = (r1 - r0) / (hi - lo)
    if keep:
        s = np.full(2, s.min())
    return r0 + (uv - lo) * s


class Skin:
    """What all skins of one sex share: which faces belong to what, and where they lie in the picture."""

    def __init__(self, data, rig, shape, key):
        self.data, self.rig, self.shape, self.key = data, rig, shape, key
        b = data.base
        reg = b["regions"]
        self.faces = polys(b, lambda i, vs: (reg[vs] != 255).all())
        uv = b["uvs"].reshape(-1, 2).astype(float)
        isl = islands(self.faces, len(uv))
        dom = rig.W.argmax(1)
        names = {}
        for i in np.unique(isl):
            sel = np.nonzero(isl == i)[0]
            vs = np.unique([x for k in sel for x in self.faces[k][0]])
            d = np.bincount(dom[vs]).argmax()
            top = data.verts[vs, 1].mean()
            if d == INDEX["head"]:
                names[i] = "face" if len(sel) > 2000 else "mouth" if len(sel) > 350 else "socket"
            elif d == INDEX["handL"]:
                names[i] = "handL"
            elif d == INDEX["handR"]:
                names[i] = "handR"
            elif d == INDEX["toeL"]:
                names[i] = "footL"
            elif d == INDEX["toeR"]:
                names[i] = "footR"
            else:
                names[i] = "body"
        self.part = np.array([names[i] for i in isl])
        new = np.zeros_like(uv)
        self.old = uv
        for name, rect in (("face", HEAD), ("handL", HAND), ("handR", HAND), ("footL", FOOT), ("footR", FOOT), ("mouth", MOUTH), ("body", PLAIN), ("socket", MOUTH)):
            us = np.unique([u for k in np.nonzero(self.part == name)[0] for u in self.faces[k][1]])
            q = uv[us].copy()
            lo, hi = q.min(0), q.max(0)
            if name in ("handR", "footR"):   # the right one lies over the left one, mirrored
                q[:, 0] = lo[0] + hi[0] - q[:, 0]
            new[us] = into(rect, q, lo, hi)
        self.uv = new
        self.v = shape.v
        t = np.array([(f[0][0], f[0][i], f[0][i + 1]) for f in self.faces for i in range(1, len(f[0]) - 1)])
        self.tris = t
        self.n = normals(shape.v, t)

    def pick(self, parts):
        m = np.isin(self.part, parts)
        return [f for f, k in zip(self.faces, m) if k]


def tri(faces):
    v = np.array([(f[0][0], f[0][i], f[0][i + 1]) for f in faces for i in range(1, len(f[0]) - 1)])
    u = np.array([(f[1][0], f[1][i], f[1][i + 1]) for f in faces for i in range(1, len(f[1]) - 1)])
    return v, u


def noise(shape, scales, seed=1):
    rng = np.random.default_rng(seed)
    out = np.zeros(shape)
    for s, k in scales:
        n = gaussian_filter(rng.standard_normal(shape), s, mode="wrap")
        out += k * n / n.std()
    return out


def paint(skin, sheet, brow, assets, hair_file, out, name, wrinkle=1.0, beard=True, seed=1):
    """The two pictures of one skin. Colour is divided by its own mean, so that a person's tint gives the tone."""
    S = SIZE * SS
    pic = load(f"{assets}/textures/skin_{sheet}.jpg")
    parts = ["face", "handL", "footL", "mouth"]
    faces = skin.pick(parts)
    vt, ut = tri(faces)
    hit, bary = raster(skin.uv, ut, S)
    k = np.maximum(hit, 0)
    at_old = (skin.old[ut[k]] * bary[..., None]).sum(2)
    col = linear(sample(pic, at_old))
    pos = (skin.v[vt[k]] * bary[..., None]).sum(2)
    face_n = np.nonzero(skin.part == "face")[0]
    # Mean of cheeks and forehead: the tone of this skin.
    x0, y0, x1, y1 = [int(q * S) for q in HEAD]
    eye = skin.shape.joints[INDEX["eyeL"]]
    cheek = (hit >= 0) & (np.abs(pos[..., 0]) < 0.06) & (pos[..., 1] > eye[1] - 0.055) & (pos[..., 1] < eye[1] + 0.05) & (pos[..., 2] > eye[2] - 0.02)
    mean = np.median(col[cheek], 0)
    rel = col / mean
    rel = np.where((hit >= 0)[..., None], rel, 1)
    # A little less red in the shadows of the package's own light, and the neck fades into plain skin.
    chin = skin.shape.joints[INDEX["head"]][1]
    low = np.clip((chin - 0.01 - pos[..., 1]) / 0.07, 0, 1)
    head = np.zeros((S, S), bool)
    head[y0:y1, x0:x1] = True
    fade = np.where(head & (hit >= 0), low * low * (3 - 2 * low), 0)[..., None]
    plain = 1 + 0.035 * noise((S, S), ((1.3, 0.6), (5, 0.8), (22, 1.0)), seed)[..., None] * np.array([0.8, 1.0, 1.1])
    rel = rel * (1 - fade) + plain * fade
    rect = [int(q * S) for q in PLAIN]
    free = hit < 0
    body = np.zeros((S, S), bool)
    body[max(rect[1] - 6, 0):rect[3] + 6, max(rect[0] - 6, 0):rect[2] + 6] = True
    rel = np.where((body & free)[..., None], plain, rel)
    hit2 = np.where(body, 0, hit)
    lum = rel @ np.array([0.3, 0.55, 0.15])
    fine = lum - gaussian_filter(lum, 7 * SS)
    height = np.clip(fine, -0.25, 0.15) * 0.0011 * wrinkle + noise((S, S), ((0.9, 1.0),), seed + 4) * 0.000012
    dot = 0.28 / (0.5 * S)   # about: metres a dot on a face
    slope = np.clip(relief(height, dot), -0.7, 0.7)
    slope[hit2 < 0] = 0
    nrm = unit(np.concatenate([slope, np.ones((S, S, 1))], 2))
    mask, zone = hairy(skin, assets, brow, hair_file, pos, hit, bary, vt, S, head, beard, seed)
    rgb = srgb(np.clip(spread(rel, hit2), 0, 2) * 0.5)
    m = np.concatenate([nrm[..., :2] * 0.5 + 0.5, mask[..., None]], 2)
    m = np.where((hit2 >= 0)[..., None], m, [0.5, 0.5, 0])
    save(rgb, f"{out}/{name}_c.webp", 82)
    save(m, f"{out}/{name}_n.webp", 82)
    return mean


def save(p, path, q=80):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    Image.fromarray(np.round(np.clip(p, 0, 1) * 255).astype(np.uint8)[::-1]).save(path, quality=q, method=6)


def hairy(skin, assets, brow, hair_file, pos, hit, bary, vt, S, head, beard, seed):
    """Where hair grows out of the skin: brows from the package's cards, stubble and scalp as fine dots with soft edges."""
    data = skin.data
    mask = np.zeros((S, S))
    p = data.proxy(data.item("eyebrows", brow)["file"])
    bv, _, _, _ = skin.shape.wear(p)
    f = polys(p[1])
    t, u = tri(f)
    pic = load(f"{assets}/textures/eyebrows_{brow}.png", 4)
    tree = BVHTree.FromPolygons(bv.tolist(), t.tolist())
    uvs = p[1]["uvs"].reshape(-1, 2)
    lo, hi = bv.min(0) - 0.004, bv.max(0) + 0.004
    near = (hit >= 0) & head & (pos[..., 1] > lo[1]) & (pos[..., 1] < hi[1]) & (pos[..., 0] > lo[0]) & (pos[..., 0] < hi[0]) & (pos[..., 2] > lo[2] - 0.01)
    for y, x in zip(*np.nonzero(near)):
        q, n, i, d = tree.find_nearest(Vector(pos[y, x]), 0.012)
        if q is None:
            continue
        a, b, c = bv[t[i]]
        q = np.array(q)
        v0, v1, v2 = b - a, c - a, q - a
        d00, d01, d11, d20, d21 = v0 @ v0, v0 @ v1, v1 @ v1, v2 @ v0, v2 @ v1
        den = max(d00 * d11 - d01 * d01, 1e-18)
        v, w = (d11 * d20 - d01 * d21) / den, (d00 * d21 - d01 * d20) / den
        s = sample(pic, (uvs[u[i][0]] * (1 - v - w) + uvs[u[i][1]] * v + uvs[u[i][2]] * w)[None])[0]
        mask[y, x] = s[3] * (1 - 0.35 * s[:3].mean())
    marks = np.zeros(len(data.verts), np.uint8)
    dots = np.clip(0.55 + 0.45 * noise((S, S), ((0.75, 1.0),), seed + 9), 0, 1)
    v = skin.v
    J = skin.shape.joints
    eye, headj = J[INDEX["eyeL"]], J[INDEX["head"]]
    # The scalp: what the package's short hair covers.
    hp = data.proxy(data.item("hair", hair_file)["file"])
    hv, _, _, _ = skin.shape.wear(hp)
    ht = BVHTree.FromPolygons(hv.tolist(), tri(polys(hp[1]))[0].tolist())
    reg = data.base["regions"]
    cover = np.zeros(len(v))
    hd = np.nonzero((reg == 0) & (v[:, 1] > eye[1] - 0.09))[0]
    ears = np.abs(v[:, 0]) > np.abs(v[hd, 0]).max() * 0.985
    for i in hd:
        r = ht.ray_cast(Vector(v[i] - skin.n[i] * 0.004), Vector(skin.n[i]), 0.035)
        cover[i] = r[0] is not None and not (abs(v[i, 0]) < 0.075 and v[i, 1] < eye[1] + 0.028 and v[i, 2] > eye[2] - 0.05)
    from bake import smooth_on
    cover = smooth_on(cover, skin.tris, 3)
    c = (cover[vt[np.maximum(hit, 0)]] * bary).sum(-1)
    c = np.clip((c + 0.12 * noise((S, S), ((2.2, 1.0),), seed + 2) - 0.35) / 0.35, 0, 1) * head * (hit >= 0)
    mask = np.maximum(mask, c * (0.72 + 0.28 * dots))
    marks[(cover > 0.02)] = 3
    if beard:
        # Jaw, chin, upper lip: by place, soft edges, thinner on the cheeks.
        mouth = np.array([0, eye[1] - 0.073, eye[2] + 0.02])
        x, y, z = np.abs(pos[..., 0]), pos[..., 1] - mouth[1], pos[..., 2]
        line = 0.0 + 0.036 * np.clip(x / 0.062, 0, 1) ** 1.6   # the beard climbs towards the ear
        b = np.clip((line + 0.018 * (x < 0.03) - y) / 0.016, 0, 1) * np.clip((y + 0.085 - 0.25 * np.maximum(x - 0.03, 0)) / 0.02, 0, 1) * np.clip((z - eye[2] + 0.105) / 0.02, 0, 1)
        lips = np.clip(((x / 0.027) ** 2 + ((y - 0.0) / 0.0095) ** 2 - 1.0) / 0.5, 0, 1)
        b = b * lips * head * (hit >= 0)
        b = np.clip(b + 0.1 * noise((S, S), ((2.0, 1.0),), seed + 5) * (b > 0), 0, 1)
        mask = np.maximum(mask, b * dots)
        av = np.abs(v[:, 0])
        yy = v[:, 1] - mouth[1]
        zone = (reg == 0) & (yy < 0.045) & (yy > -0.11) & (v[:, 2] > eye[2] - 0.115) & (marks == 0)
        marks[zone] = 2
    bz = np.zeros(len(v), bool)
    m = (v[:, 1] > lo[1] - 0.006) & (v[:, 1] < hi[1] + 0.006) & (np.abs(v[:, 0]) < hi[0] + 0.006) & (v[:, 2] > lo[2] - 0.012) & (reg == 0) & (v[:, 1] > eye[1] + 0.006)
    marks[m] = 1
    skin.marks = marks
    return mask, marks
