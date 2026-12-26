"""Skirts that hang: cloth simulated on the character by Blender, kept as a grid of few corners with the fine folds in the relief."""
import hashlib

from rb_tailor import *


def simulate(p, collider, ring, length, flare, pleats, seed=1, NU=160, step=.022, frames=60, stiff=.6, waves=.03, back=1.0):
    """ring(angle) -> (radius, height) of the waist. Returns the hanging cloth as an array (rows, columns, 3)."""
    a = np.arange(NU) / NU * 2 * np.pi
    NV = int(length / step) + 1
    top = np.array([ring(t) for t in a])
    keep = os.environ.get("RB_CACHE")                    # folder for finished cloths, when only the paint is being worked on
    if keep:
        key = hashlib.md5(repr((top.round(4).tolist(), p.P[np.unique(p.F[collider])].round(4).sum(0).tolist(), length, flare, pleats, seed, NU, step, frames, stiff, waves, back)).encode()).hexdigest()[:16]
        if os.path.exists(f"{keep}/{key}.npy"):
            return np.load(f"{keep}/{key}.npy")
    r = np.random.default_rng(seed)
    warp = a + .16 * np.sin(a * 2 + r.uniform(0, 6)) + .12 * np.sin(a * 3 + r.uniform(0, 6))
    wave = np.cos(warp * pleats + r.uniform(0, 6)) + .35 * np.cos(warp * (pleats * 2 - 3) + r.uniform(0, 6))
    G = np.zeros((NV, NU, 3))
    for i in range(NV):
        s = i / (NV - 1)
        f = flare * (1 + (back - 1) * .5 * (1 - np.cos(a)))
        rad = top[:, 0] + f * s ** .85 * length + waves * wave * ss(0, .55, s) * (.35 + .65 * s) + .006 * wave * ss(0, .06, s)
        z = top[:, 1] - np.sqrt(max(1 - flare ** 2, .1)) * length * s
        G[i] = np.c_[np.sin(a) * rad, .02 - np.cos(a) * rad, z]
    for o in list(bpy.data.objects):
        o.select_set(False)
    me = bpy.data.meshes.new("body")
    u, inv = np.unique(p.F[collider], return_inverse=True)
    me.from_pydata(p.P[u].tolist(), [], inv.reshape(-1, 3).tolist())
    body = bpy.data.objects.new("body", me); bpy.context.scene.collection.objects.link(body)
    c = body.modifiers.new("c", "COLLISION"); body.collision.thickness_outer = .008; body.collision.cloth_friction = 3
    F = [(i * NU + j, i * NU + (j + 1) % NU, (i + 1) * NU + (j + 1) % NU, (i + 1) * NU + j) for i in range(NV - 1) for j in range(NU)]
    me = bpy.data.meshes.new("cloth"); me.from_pydata(G.reshape(-1, 3).tolist(), [], F)
    ob = bpy.data.objects.new("cloth", me); bpy.context.scene.collection.objects.link(ob)
    g = ob.vertex_groups.new(name="pin"); g.add(list(range(NU)), 1.0, "REPLACE")
    m = ob.modifiers.new("cloth", "CLOTH"); t = m.settings
    t.quality = 7; t.mass = .3; t.tension_stiffness = t.compression_stiffness = 18; t.shear_stiffness = 8; t.bending_stiffness = stiff
    t.tension_damping = t.compression_damping = 8; t.bending_damping = .8; t.air_damping = 1.6; t.vertex_group_mass = "pin"
    m.collision_settings.collision_quality = 3; m.collision_settings.distance_min = .006
    m.collision_settings.use_self_collision = True; m.collision_settings.self_distance_min = .004
    sc = bpy.context.scene
    m.point_cache.frame_start = 1; m.point_cache.frame_end = frames
    for f in range(1, frames + 1):
        sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg).to_mesh()
    out = np.empty(NU * NV * 3, np.float32); ev.vertices.foreach_get("co", out)
    bpy.data.objects.remove(ob); bpy.data.objects.remove(body)
    out = out.reshape(NV, NU, 3).astype(float)
    if keep:
        np.save(f"{keep}/{key}.npy", out)
    return out


def pattern_on(p, G, rects, tile, rows, metres=.50):
    """a printed cloth instead of a plain one. The skirt is cut as part of a ring, so the print lies on it without being stretched"""
    f = p.pic["body_color"].shape[0] / 2048
    NV = len(G)
    ring = np.linalg.norm(G - np.roll(G, 1, 1), axis=2).sum(1)            # length round at each height
    down = np.r_[0, np.cumsum(np.linalg.norm(np.diff(G, axis=0), axis=2).mean(1))]
    turn = max((ring[-1] - ring[0]) / down[-1], .05)
    T = tile.shape[0]
    for h, (x0, y0, x1, y1) in enumerate(rects):
        x0, y0, x1, y1 = (int(v * f) for v in (x0, y0, x1, y1))
        gy, gx = np.meshgrid((np.arange(y1 - y0) + .5) / (y1 - y0), (np.arange(x1 - x0) + .5) / (x1 - x0), indexing="ij")
        R = ring[0] / turn + np.interp(gy * (NV - 1), np.arange(NV), down)
        a = (gx - .5) * turn / 2
        u, v = R * np.sin(a) / metres * T + h * 211, R * np.cos(a) / metres * T
        new = np.dstack([ndi.map_coordinates(tile[..., i], [v, u], order=1, mode="grid-wrap") for i in range(3)])
        c = p.pic["body_color"][y0:y1, x0:x1]
        l = lum3(c)
        c[:] = np.clip(new * np.clip(l / np.percentile(l, 80), .35, 1.1)[..., None], 0, 1)


def lum3(a):
    return a[..., :3] @ np.float32([.3, .59, .11])


def skirt(p, G, rects, cols=54, rows=15, colour=(.3, .02, .05), spec=.55, cloth="satin", label=300, calmer=.55, on=None):
    """the simulated cloth G as a mesh of cols x rows with its folds as relief; rects = places on the sheet for the front and the back half"""
    NV, NU = G.shape[:2]
    # the folds a little fuller and shallower than they fell: deep narrow ones look like slits on a coarse mesh
    wide = ndi.gaussian_filter1d(G, 9, axis=1, mode="wrap")
    G = ndi.gaussian_filter1d(wide + calmer * (G - wide), 1.8, axis=1, mode="wrap")
    # the columns begin at the left side (angle -90) so that the halves are front and back
    G = np.roll(G, NU // 4, axis=1)
    size = p.pic["body_color"].shape[0]
    H = np.concatenate([G[:, -8:], G, G[:, :9]], 1)      # goes round
    soft = np.dstack([ndi.gaussian_filter(H[..., k], (1.0, NU / cols * .32), mode="nearest") for k in range(3)])
    ci = np.linspace(0, NU, cols + 1)
    ri = (NV - 1) * np.linspace(0, 1, rows) ** .92
    gr, gc = np.meshgrid(ri, ci + 8, indexing="ij")
    P = np.dstack([ndi.map_coordinates(soft[..., k], [gr, gc], order=1, mode="nearest") for k in range(3)])
    P[:, -1] = P[:, 0]
    # the hem is level all round: only a breath of the folds stays in its height
    zh = np.median(P[-1, :, 2])
    for i in range(1, rows):
        P[i, :, 2] += (zh + .15 * (P[-1, :, 2] - zh) - P[-1, :, 2]) * (i / (rows - 1)) ** 3
    P[0] = np.dstack([ndi.map_coordinates(H[..., k], [gr[:1], gc[:1]], order=1) for k in range(3)])[0]
    def nrm(A, wrap=False):
        du = np.gradient(A, axis=1); dv = np.gradient(A, axis=0)
        if wrap:
            du[:, 0] = du[:, -1] = (A[:, 1] - A[:, -2]) / 2
        return unit(np.cross(dv, du)), unit(du)
    N, _ = nrm(P, True)
    s = np.sign((N * (P - [0, .02, 0]) * [1, 1, 0]).sum(-1).mean())
    N = N * s
    idx = np.arange(rows * (cols + 1)).reshape(rows, cols + 1)
    V, F, UV, NN, W = P.reshape(-1, 3), [], [], [], []
    half = cols // 2
    for j in range(cols):
        x0, y0, x1, y1 = rects[0 if j < half else 1]
        x0, y0, x1, y1 = x0 + 2.5, y0 + 2.5, x1 - 2.5, y1 - 2.5      # inside the paint: on its edge the neighbour shows as a line
        jj = j if j < half else j - half
        for i in range(rows - 1):
            q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
            uv = [((x0 + (x1 - x0) * (jj + (c - j)) / half) / 2048, 1 - (y0 + (y1 - y0) * ri[r_] / (NV - 1)) / 2048) for r_, c in q]
            for t in ((0, 1, 2), (0, 2, 3)):
                f = [q[k] for k in t]; F.append([idx[k] for k in f]); UV.append([uv[k] for k in t]); NN.append([N[k] for k in f])
    F, UV, NN = np.array(F), np.array(UV), np.array(NN)
    a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]
    if ((np.cross(b - a, c - a) * NN[:, 0]).sum(1)).mean() < 0:
        F, UV, NN = F[:, ::-1], UV[:, ::-1], NN[:, ::-1]
    W = hang(p, V)
    if on:                                               # the upper edge goes with the bodice it is sewn to, else a slit opens under the sash
        top = V[:cols + 1, 2].mean()
        k = ss(top - .11, top - .02, V[:, 2])[:, None]
        W = W * (1 - k) + p.weights_near(V, p.on(*on)) * k
    new = p.add(V, F, UV, W, 0, NN, label=label)
    # the hem turned in, so that no paper edge shows
    last = idx[-1]
    I = V[last] + unit((np.array([0, .02, 0]) - V[last]) * [1, 1, 0]) * .006
    K = V[last] + unit((np.array([0, .02, 0]) - V[last]) * [1, 1, 0]) * .010 + [0, 0, .035]
    R = np.r_[V[last], I, K]; n = cols + 1
    F2 = []
    for j in range(cols):
        for o in (0, n):
            F2 += [(j + o, j + o + n, j + 1 + o), (j + 1 + o, j + o + n, j + 1 + o + n)]
    F2 = np.array(F2)
    x0, y0, x1, y1 = rects[0]
    uv2 = np.array([((x0 + (x1 - x0) * (.2 + .6 * (k % n) / n)) / 2048, 1 - (y1 - 8) / 2048) for k in range(3 * n)])
    p.add(R, F2, uv2[F2], np.r_[W[last], W[last], W[last]], 0, None, label=label)
    # paint: the fine folds against the coarse form
    Nh, _ = nrm(H); Nh *= np.sign((Nh * (H - [0, .02, 0]) * [1, 1, 0]).sum(-1).mean())
    f = size / 2048
    for h, (x0, y0, x1, y1) in enumerate(rects):
        x0, y0, x1, y1 = (int(v * f) for v in (x0, y0, x1, y1))
        gy, gx = np.meshgrid((np.arange(y0, y1) + .5 - y0) / (y1 - y0), (np.arange(x0, x1) + .5 - x0) / (x1 - x0), indexing="ij")
        r_, c_ = gy * (NV - 1), (gx / 2 + h / 2) * NU + 8
        fine = unit(np.dstack([ndi.map_coordinates(ndi.gaussian_filter(Nh[..., k], 1.3), [r_, c_], order=3, mode="nearest") for k in range(3)]))
        lr, lc = np.interp(r_, ri, np.arange(rows)), (gx / 2 + h / 2) * cols
        big = unit(np.dstack([ndi.map_coordinates(N[..., k], [lr, lc], order=1, mode="nearest") for k in range(3)]))
        Pu = np.dstack([ndi.map_coordinates(np.gradient(P[..., k], axis=1), [lr, lc], order=1, mode="nearest") for k in range(3)])
        T = unit(Pu - big * (Pu * big).sum(-1, keepdims=True))
        B = np.cross(big, T)
        B *= np.sign(B[..., 2].mean())                  # up on the sheet is up on her
        n = np.dstack([(fine * T).sum(-1), (fine * B).sum(-1), np.maximum((fine * big).sum(-1), .55)])
        sub = np.s_[y0:y1, x0:x1]
        nm = unit(n) * .5 + .5
        k = noise(gx.shape, 2, 3) * (.25 if cloth == "velvet" else .04)
        nm = relief(nm.astype(np.float32), k)
        p.pic["body_normal"][sub] = nm
        # light in the folds: how far a dot lies behind its surroundings
        rad = np.hypot(H[..., 0], H[..., 1] - .02)
        deep = ndi.gaussian_filter(rad, (6, 9)) - rad
        ao = ndi.map_coordinates(ndi.gaussian_filter(deep, 1), [r_, c_], order=1, mode="nearest")
        shade = np.clip(1 - 15 * np.maximum(ao, 0) + 4 * np.maximum(-ao, 0), .55, 1.10)
        shade *= 1 + .05 * noise(gx.shape, 50, 9) + .03 * noise(gx.shape, 1, 10)
        p.pic["body_color"][sub] = np.clip(np.float32(colour) * shade[..., None], 0, 1)
        sp = np.full(gx.shape, spec, np.float32) * np.clip(shade, .3, 1)
        if cloth == "velvet":
            sp *= np.clip(.6 + .6 * noise(gx.shape, 24, 12), .2, 1.4)
        p.pic["body_specular"][sub] = sp[..., None]
    return new


def hang(p, V):
    """weights of a skirt: hips above, then both thighs, then thighs and calves, soft from left to right"""
    hip, knee = p.head["Bip01 L Thigh"][2], p.head["Bip01 L Calf"][2]
    x, z = V[:, 0], V[:, 2]
    L = ss(-.15, .15, x)
    th = ss(hip + .08, hip - .22, z) * .96
    ca = ss(knee + .09, knee - .20, z) * .88
    W = np.zeros((len(V), len(p.bones)), np.float32)
    b = p.bones.index
    W[:, b("Bip01 Pelvis")] = (1 - th) * (1 - ca)
    k = th * (1 - ca) + (1 - th) * 0
    W[:, b("Bip01 L Thigh")] = k * L; W[:, b("Bip01 R Thigh")] = k * (1 - L)
    W[:, b("Bip01 L Calf")] = ca * L; W[:, b("Bip01 R Calf")] = ca * (1 - L)
    low = z < knee + .02                                 # four bones a point are enough: no hips down there
    W[low, b("Bip01 Pelvis")] = 0
    return W / W.sum(1, keepdims=True)


def sash(p, ring, rect, high=.03, out=.006, cols=44, colour=(.3, .02, .05), spec=.7, label=310):
    """a folded band round the waist over the seam; ring(angle, z) = outside of what it lies on"""
    prof = [(0.0, -.0030), (.04, .35), (.22, .85), (.5, 1.0), (.78, .85), (.96, .35), (1.0, -.0030)]
    a = np.arange(cols + 1) / cols * 2 * np.pi - np.pi   # seam at the back
    z0 = ring["z"]
    V = []
    for s, o in prof:
        for t in a:
            z = z0 + (s - .5) * high
            r = ring["r"](t, z) + (out * o if o > 0 else o)
            V.append((np.sin(t) * r, .02 - np.cos(t) * r, z))
    V = np.array(V); n = cols + 1; F, UV = [], []
    x0, y0, x1, y1 = rect
    uv = np.array([((x0 + (x1 - x0) * (k % n) / cols) / 2048, 1 - (y1 - (y1 - y0) * prof[k // n][0]) / 2048) for k in range(len(V))])
    for i in range(len(prof) - 1):
        for j in range(cols):
            k = i * n + j
            F += [(k, k + 1, k + n), (k + 1, k + n + 1, k + n)]
    F = np.array(F)
    N = corner_normals(V, F)
    if (N[:, 0] * (V[F[:, 0]] - [0, .02, 0]) * [1, 1, 0]).sum(1).mean() < 0:
        F = F[:, ::-1]; N = corner_normals(V, F)
    p.add(V, F, uv[F], p.weights_near(V, p.on(*ring["on"])), 0, N, label=label)
    f = p.pic["body_color"].shape[0] / 2048
    x0, y0, x1, y1 = (int(v * f) for v in (x0 - 4, y0 - 4, x1 + 4, y1 + 4))
    gy, gx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
    w = (gx - x0 - 4 * f) / (x1 - x0 - 8 * f) * 2 * np.pi  # goes round without a step
    q = (gy - y0) / (y1 - y0) + .05 * np.sin(w * 3) + .03 * np.sin(w * 7 + 1)
    h = 1.3 * np.cos(q * 2 * np.pi * 3.2) + .5 * np.cos(q * 2 * np.pi * 7 + np.sin(w * 2))
    p.pic["body_normal"][y0:y1, x0:x1] = relief(np.full(gx.shape + (3,), (.5, .5, 1), np.float32), h)
    p.pic["body_color"][y0:y1, x0:x1] = np.clip(np.float32(colour) * (1 + .1 * h / 3)[..., None], 0, 1)
    p.pic["body_specular"][y0:y1, x0:x1] = spec
