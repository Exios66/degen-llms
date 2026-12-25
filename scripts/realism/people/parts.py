"""What everybody has: head with eyes and lashes, hands, lower legs."""
import numpy as np
from PIL import Image

from body import INDEX, NAMES, normals, polys
from export import Part, simplify, write
from skin import linear, load, sample, save, srgb, tri

AX_HEAD = ("african", "asian", "old", "heavy", "thin", "belly", "face0", "face1", "face2", "face3", "face4")
AX_BODY = ("heavy", "thin", "belly")


def sets(skin):
    """Which faces of the body belong to the pieces that everybody shares: head with neck and collar bones, hands with wrists, shins, feet."""
    v, J = skin.v, skin.shape.joints
    c = np.array([v[f[0]].mean(0) for f in skin.faces])
    top = np.array([v[f[0]].max(0) for f in skin.faces])
    body = skin.part == "body"
    out = {"head": np.isin(skin.part, ("face", "socket")) | (body & (c[:, 1] > J[INDEX["top"]][1] + 0.085) & (np.abs(c[:, 0]) < 0.115))}
    hands = np.isin(skin.part, ("handL", "handR"))
    for s in "LR":
        w, e = J[INDEX["hand" + s]], J[INDEX["fore" + s]]
        d = (e - w) / np.linalg.norm(e - w)
        along = (c - w) @ d
        near = np.linalg.norm(c - w - along[:, None] * d, axis=1) < 0.07
        hands |= body & near & (along < 0.075) & (along > -0.08) & (np.sign(c[:, 0]) == np.sign(w[0]))
    out["hands"] = hands
    out["feet"] = np.isin(skin.part, ("footL", "footR"))
    out["legs"] = body & (top[:, 1] < J[INDEX["shinL"]][1] + 0.045) & ~out["feet"]
    return out


def border(skin, m):
    """Points between the faces of m and the rest of the body."""
    a, b = np.zeros(len(skin.v), bool), np.zeros(len(skin.v), bool)
    for f, k in zip(skin.faces, m):
        (a if k else b)[f[0]] = True
    return a & b


def skin_part(skin, m, levels, axes=AX_BODY, face=False, lock=None, region=0, uv_weight=0.3, hidden=None):
    """Some faces of the body as a part. Normals are those of the whole body, so no seam shows between two pieces."""
    s = skin.shape
    faces = [f for f, k in zip(skin.faces, m) if k]
    return Part(skin.v, faces, skin.uv, skin.rig.W, {a: s.axes[a] for a in axes}, s.face if face else None, region, levels, lock=border(skin, m) if lock is None else lock, uv_weight=uv_weight, normal=skin.n, mark=skin.marks if face else None)


# ---- eyes ---------------------------------------------------------------------------------------------------------

IRIS = {"brown": (0x5a3418, 0x2a140a), "blue": (0x6d93ae, 0x2c4a63), "green": (0x7c8a5c, 0x38462c), "grey": (0x8d9aa0, 0x47525a)}


def eye_picture(path_c, path_n, assets, lash):
    """One small picture for all: four eyes in the top row, lashes, teeth and the dark of the mouth."""
    S = 512
    c = np.full((S, S, 3), 0.5)
    n = np.dstack([np.full((S, S), 0.5), np.full((S, S), 0.5), np.zeros((S, S))])
    q = S // 4
    rng = np.random.default_rng(5)
    Y, X = np.mgrid[0:q, 0:q]
    x, y = (X + 0.5) / q * 2 - 1, (Y + 0.5) / q * 2 - 1
    r, a = np.hypot(x, y), np.arctan2(y, x)
    fib = np.interp((a + np.pi) / (2 * np.pi) * 180, np.arange(181), np.convolve(np.r_[rng.random(180), 0], [0.25, 0.5, 0.25], "same"))
    for i, (name, (light, dark)) in enumerate(IRIS.items()):
        lt, dk = [linear(np.array([(h >> 16 & 255), (h >> 8 & 255), h & 255]) / 255) for h in (light, dark)]
        R, P = 0.43, 0.155     # iris and pupil as shares of the seen half of the ball
        white = np.array([0.66, 0.60, 0.56]) * (1 - 0.35 * np.clip(r - 0.5, 0, 1)[..., None] * np.array([0.6, 1.0, 1.0]))
        t = np.clip((r - P) / (R - P), 0, 1)
        iris = dk + (lt - dk) * (np.clip(np.sin(t * np.pi) ** 0.8 * (0.45 + 0.75 * fib), 0, 1.1)[..., None])
        iris = iris * (1 - 0.75 * np.clip((r - R + 0.075) / 0.075, 0, 1))[..., None]
        iris = iris * np.clip((r - P) / 0.02, 0.0, 1)[..., None] + 0.004
        k = np.clip((r - R) / 0.03, 0, 1)[..., None]
        eye = iris * (1 - k) + white * k
        eye *= (1 - 0.55 * np.clip((y - 0.02) / 0.5, 0, 1) ** 1.2 - 0.18 * np.clip((-y - 0.15) / 0.5, 0, 1))[..., None]     # the lid's shadow
        c[S - q:, i * q:(i + 1) * q] = srgb(np.clip(eye, 0, 1) * 0.5 / 0.5)
        n[S - q:, i * q:(i + 1) * q, 2] = 1
    # lashes: lower left, 256 x 256
    pic = load(f"{assets}/textures/eyelashes_{lash}.png", 4)
    U = (np.stack(np.meshgrid(np.arange(256), np.arange(256)), -1) + 0.5) / 256
    s = sample(pic, U)
    c[:256, :256] = 0.5
    n[:256, :256, 2] = np.clip(s[..., 3] * 1.25, 0, 1)
    # teeth and the dark behind them: 256.. x 0..128
    ty, tx = np.mgrid[0:128, 0:256]
    tooth = np.abs(np.sin(tx / 256 * np.pi * 8)) ** 0.25
    row = np.clip((ty - 10) / 20, 0, 1)
    c[:128, 256:] = srgb(np.stack([0.30 * tooth * row, 0.28 * tooth * row, 0.245 * tooth * row], -1))
    n[:128, 256:, 2] = 1
    save(c, path_c, 88)
    save(n, path_n, 88)


def eyeballs(skin, data, levels=(200, 60, 0)):
    """Front halves of the two eyes, looking ahead; iris 0 (brown), the game moves u by a quarter for the others."""
    p = data.proxy(data.catalog["eyeMesh"])
    s = skin.shape
    v, ax, _, _ = s.wear(p)
    V, F, UV, W, AX = [], [], [], [], {a: [] for a in AX_HEAD}
    at = {}
    for side in "LR":
        m = (v[:, 0] > 0) == (side == "L")
        # the ball: a sphere through the points
        q = v[m]
        A = np.c_[2 * q, np.ones(len(q))]
        sol = np.linalg.lstsq(A, (q * q).sum(1), rcond=None)[0]
        mid = sol[:3]
        r = float(np.sqrt(sol[3] + mid @ mid))
        r = min(max(r, 0.0105), 0.0135)
        at[side] = (mid, r)
        base = len(V)
        rings, seg = 7, 14
        lon = np.concatenate([[0], np.linspace(0.16, 1.25, rings)])
        cor = 0.42      # the clear front bulges a little where the iris lies
        pts, uvs = [], []
        for i, t in enumerate(lon):
            for k in range(1 if i == 0 else seg):
                a = 2 * np.pi * k / seg
                bulge = 1 + 0.045 * max(0, 1 - (np.sin(t) / cor) ** 2)
                d = np.array([np.sin(t) * np.cos(a), np.sin(t) * np.sin(a), np.cos(t)])
                pts.append(mid + d * r * bulge)
                uvs.append((0.125 + 0.118 * np.sin(t) * np.cos(a), 0.875 + 0.118 * np.sin(t) * np.sin(a)))
        idx = lambda i, k: base + (0 if i == 0 else 1 + (i - 1) * seg + k % seg)
        for i in range(len(lon) - 1):
            for k in range(seg):
                f = [idx(0, 0), idx(1, k), idx(1, k + 1)] if i == 0 else [idx(i, k), idx(i + 1, k), idx(i + 1, k + 1), idx(i, k + 1)]
                F.append((f, f))
        V += pts
        UV += uvs
        w = np.zeros(len(NAMES))
        w[INDEX["eye" + side]] = 1
        W += [w] * len(pts)
        for a in AX_HEAD:
            AX[a] += [ax[a][m].mean(0)] * len(pts)
    part = Part(np.array(V), F, np.array(UV), np.array(W), {a: np.array(x) for a, x in AX.items()}, None, 0, levels)
    return part, at


def lashes(skin, data, lash, levels=(260, 0, 0)):
    p = data.proxy(data.item("eyelashes", lash)["file"])
    v, ax, fx, W = skin.shape.wear(p)
    uv = p[1]["uvs"].reshape(-1, 2) * 0.5
    return Part(v, polys(p[1]), uv, W, {a: ax[a] for a in AX_HEAD}, fx, 0, levels, uv_weight=0.2, norm_weight=0.05)
