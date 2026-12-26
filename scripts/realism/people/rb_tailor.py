"""Tools for changing the clothes of a library character (Microsoft Rocketbox, MIT).

A character is held as plain arrays in metres (x to its left, y backwards, z up; it looks along -y):
  P points, F triangles, UV per corner, M material of a triangle (0 body, 1 head, 2 opacity), N normal per corner,
  W weights on the bones, and its pictures as float arrays 0..1, row 0 on top.
Places on the pictures are found through the body itself: maps() gives for every dot of a picture
the place in space, the normal and the triangle, so that a stripe or a lapel is painted where it sits
on the person and not where it happens to lie on the sheet.
"""
import os, glob, json
import numpy as np
import bpy
from scipy import ndimage as ndi
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
from PIL import Image

from rb_load import FACE

KINDS = ("body", "head", "opacity")


def library():
    r = os.environ.get("ROCKETBOX")
    if not r:
        raise SystemExit("set ROCKETBOX to the folder of the Rocketbox library")
    return r


def picture(path):
    a = np.asarray(Image.open(path)).astype(np.float32) / 255
    return a if a.ndim == 3 else np.repeat(a[..., None], 3, 2)


def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def noise(shape, size, seed=0):
    """soft noise, mean 0, about -1..1, features of `size` dots"""
    r = np.random.default_rng(seed)
    k = max(1, int(size))
    n = r.standard_normal((shape[0] // k + 4, shape[1] // k + 4)).astype(np.float32)
    n = ndi.zoom(n, k, order=3)[: shape[0], : shape[1]]
    return n / 2.2


class Person:
    def __init__(self, name):
        self.name = name
        self.dir = glob.glob(f"{library()}/Assets/Avatars/*/{name}")
        self.dir = [d for d in self.dir if os.path.isdir(d + "/Export")][0]
        bpy.ops.wm.read_factory_settings(use_empty=True)
        facial = f"{self.dir}/Export/{name}_facial.fbx"          # with blend shapes: the resting face is relaxed as rb_load does it
        bpy.ops.wm.fbx_import(filepath=facial if os.path.exists(facial) else f"{self.dir}/Export/{name}.fbx")
        ob = [o for o in bpy.data.objects if o.type == "MESH" and "hipoly" in o.name][0]
        self.arm = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]
        for o in list(bpy.data.objects):
            if o not in (ob, self.arm):
                bpy.data.objects.remove(o)
        self.pre = ob.data.materials[0].name.split("_")[0]
        self.obname = ob.name
        self._read(ob)
        self.bones = [b.name for b in self.arm.data.bones]
        mw = self.arm.matrix_world
        self.head = {b.name: np.array(mw @ b.head_local) for b in self.arm.data.bones}
        self.tail = {b.name: np.array(mw @ b.tail_local) for b in self.arm.data.bones}
        self._weights(ob)
        self.ob = ob
        if (self.M == 9).any():                         # caps and gear with sheets of their own are left out
            self.L = np.full(len(self.F), -1)
            self.drop(np.where(self.M == 9)[0])
        self.L = self.islands(0)                        # which piece of the sheet a triangle belongs to; stays with it from here on
        self.pic = {}
        for f in glob.glob(f"{self.dir}/Textures/{self.pre}_*.tga"):
            k = os.path.basename(f)[len(self.pre) + 1: -4]
            self.pic[k] = picture(f)
        self.mask = np.zeros(self.pic["body_color"].shape[:2] + (3,), np.float32)
        self.info = {"from": name, "sex": "f" if "Female" in name else "m"}

    def _read(self, ob):
        me = ob.data
        mw = np.array(ob.matrix_world)
        nv, nf = len(me.vertices), len(me.polygons)
        a = np.empty(nv * 3, np.float32); me.vertices.foreach_get("co", a)
        a = a.reshape(-1, 3)
        if me.shape_keys:
            base = a.copy()
            for k, much in FACE.items():
                if k in me.shape_keys.key_blocks:
                    b = np.empty(nv * 3, np.float32); me.shape_keys.key_blocks[k].data.foreach_get("co", b)
                    a = a + much * (b.reshape(-1, 3) - base)
        self.P = (a @ mw[:3, :3].T + mw[:3, 3]).astype(np.float64)
        me.calc_loop_triangles()
        nt = len(me.loop_triangles)
        a = np.empty(nt * 3, np.int32); me.loop_triangles.foreach_get("vertices", a); self.F = a.reshape(-1, 3)
        l = np.empty(nt * 3, np.int32); me.loop_triangles.foreach_get("loops", l)
        a = np.empty(nt, np.int32); me.loop_triangles.foreach_get("material_index", a)
        order = [KINDS.index(k) if k in KINDS else 9 for k in (m.name.split(".")[0].split("_")[-1] for m in me.materials)]
        self.M = np.array(order, np.int32)[a]
        uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get("uv", uv)
        self.UV = uv.reshape(-1, 2)[l].reshape(-1, 3, 2).astype(np.float64)
        n = np.empty(len(me.loops) * 3, np.float32); me.corner_normals.foreach_get("vector", n)
        n = n.reshape(-1, 3)[l].reshape(-1, 3, 3)
        self.N = unit(n @ mw[:3, :3].T)

    def _weights(self, ob):
        g = [v.name for v in ob.vertex_groups]
        col = {n: i for i, n in enumerate(self.bones)}
        self.W = np.zeros((len(self.P), len(self.bones)), np.float32)
        for v in ob.data.vertices:
            for e in v.groups:
                if g[e.group] in col:
                    self.W[v.index, col[g[e.group]]] += e.weight

    # ---------------------------------------------------------------- finding things
    def islands(self, kind=0):
        """number of the piece of the sheet (joined by common corners there) of every triangle, -1 for other kinds"""
        f = np.where(self.M == kind)[0]
        key = np.concatenate([np.repeat(self.F[f][..., None], 1, 2).astype(np.int64),
                              np.round(self.UV[f] * 8192).astype(np.int64)], 2).reshape(-1, 3)
        _, idx = np.unique(key, axis=0, return_inverse=True)
        t = idx.reshape(-1, 3)
        n = t.max() + 1
        g = coo_matrix((np.ones(len(t) * 2), (np.r_[t[:, 0], t[:, 0]], np.r_[t[:, 1], t[:, 2]])), (n, n))
        _, lab = connected_components(g, False)
        out = np.full(len(self.F), -1)
        l = lab[t[:, 0]]
        # biggest first
        u, c = np.unique(l, return_counts=True)
        rank = {k: i for i, k in enumerate(u[np.argsort(-c)])}
        out[f] = [rank[k] for k in l]
        return out

    def parts(self, faces=None):
        """pieces of the mesh (joined in space) of the given triangles"""
        f = np.arange(len(self.F)) if faces is None else np.asarray(faces)
        _, idx = np.unique(np.round(self.P * 20000).astype(np.int64), axis=0, return_inverse=True)
        t = idx.ravel()[self.F[f]]
        n = t.max() + 1
        g = coo_matrix((np.ones(len(t) * 2), (np.r_[t[:, 0], t[:, 0]], np.r_[t[:, 1], t[:, 2]])), (n, n))
        _, lab = connected_components(g, False)
        l = lab[t[:, 0]]
        u, c = np.unique(l, return_counts=True)
        rank = {k: i for i, k in enumerate(u[np.argsort(-c)])}
        out = np.full(len(self.F), -1)
        out[f] = [rank[k] for k in l]
        return out

    def maps(self, kind=0, size=2048, pad=2):
        """for every dot of the sheet: face (-1 = none), place, normal"""
        face = np.full((size, size), -1, np.int32)
        pos = np.zeros((size, size, 3), np.float32)
        nor = np.zeros((size, size, 3), np.float32)
        for i in np.where(self.M == kind)[0]:
            uv = self.UV[i] * size
            uv = np.c_[uv[:, 0], size - uv[:, 1]] - .5
            x0, y0 = np.floor(uv.min(0)).astype(int) - 1
            x1, y1 = np.ceil(uv.max(0)).astype(int) + 2
            x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, size), min(y1, size)
            if x1 <= x0 or y1 <= y0:
                continue
            gx, gy = np.meshgrid(np.arange(x0, x1), np.arange(y0, y1))
            a, b, c = uv
            d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
            if abs(d) < 1e-9:
                continue
            v = ((gx - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (gy - a[1])) / d
            w = ((b[0] - a[0]) * (gy - a[1]) - (gx - a[0]) * (b[1] - a[1])) / d
            u = 1 - v - w
            e = 1.0 / max(np.sqrt(abs(d)), 1)      # about a dot over the edge
            k = (u >= -e) & (v >= -e) & (w >= -e)
            ins = (u >= 0) & (v >= 0) & (w >= 0)
            sub = face[y0:y1, x0:x1]
            k &= ins | (sub < 0)
            sub[k] = i
            bc = np.stack([u, v, w], -1)[k]
            pos[y0:y1, x0:x1][k] = bc @ self.P[self.F[i]]
            nor[y0:y1, x0:x1][k] = bc @ self.N[i]
        return face, pos, unit(nor)

    # ---------------------------------------------------------------- changing the mesh
    def drop(self, faces):
        k = np.ones(len(self.F), bool); k[faces] = False
        self.F, self.UV, self.M, self.N, self.L = self.F[k], self.UV[k], self.M[k], self.N[k], self.L[k]
        self._tidy()

    def _tidy(self):
        u, inv = np.unique(self.F, return_inverse=True)
        self.P, self.W = self.P[u], self.W[u]
        self.F = inv.reshape(-1, 3)

    def on(self, *labels):
        """triangles of these pieces"""
        return np.where(np.isin(self.L, labels))[0]

    def add(self, P, F, UV, W, kind=0, N=None, label=100):
        P, F = np.asarray(P, float), np.asarray(F, int)
        if N is None:
            N = corner_normals(P, F)
        n = len(self.P)
        self.P = np.r_[self.P, P]; self.W = np.r_[self.W, np.asarray(W, np.float32)]
        self.F = np.r_[self.F, F + n]; self.UV = np.r_[self.UV, UV]; self.N = np.r_[self.N, N]
        self.M = np.r_[self.M, np.full(len(F), kind)]; self.L = np.r_[self.L, np.full(len(F), label)]
        return np.arange(len(self.F) - len(F), len(self.F))

    def bone_weights(self, n, **w):
        W = np.zeros((n, len(self.bones)), np.float32)
        for k, v in w.items():
            W[:, self.bones.index("Bip01 " + k.replace("_", " "))] = v
        return W

    def weights_near(self, P, faces=None, k=6):
        """weights of the nearest points of the present mesh"""
        idx = np.unique(self.F if faces is None else self.F[faces])
        d, i = cKDTree(self.P[idx]).query(P, k=k)
        w = 1 / (d + 2e-3) ** 2
        w /= w.sum(1, keepdims=True)
        return (self.W[idx][i] * w[..., None]).sum(1)

    def graft_head(self, q, hands=True):
        """head, eyes, hair (and hands, with their skin) of another character q of the same sex on this body"""
        mine = self.M == 0
        his = q.M != 0
        if hands:
            a, b = self.hands(), q.hands()
            mine &= ~a; his |= b
        W = np.zeros((len(q.P), len(self.bones)), np.float32)
        for j, n in enumerate(q.bones):
            W[:, self.bones.index(n)] = q.W[:, j]
        n = len(self.P)
        if hands:
            fa, _, _ = self.maps(0); fb, _, _ = q.maps(0)
            old = (fa >= 0) & a[np.maximum(fa, 0)]
            new = (fb >= 0) & b[np.maximum(fb, 0)]
            for k in ("body_color", "body_normal", "body_specular"):
                src = q.pic[k][..., :3].copy()
                d, (iy, ix) = ndi.distance_transform_edt(~new, return_indices=True)
                near = (d < 14) & ~((fa >= 0) & ~old)
                self.pic[k][near] = src[iy[near], ix[near]]
        self.F = np.r_[self.F[mine], q.F[his] + n]
        self.UV = np.r_[self.UV[mine], q.UV[his]]; self.N = np.r_[self.N[mine], q.N[his]]; self.M = np.r_[self.M[mine], q.M[his]]
        self.L = np.r_[self.L[mine], np.where(q.M[his] == 0, 900, -1)]
        self.P = np.r_[self.P, q.P]; self.W = np.r_[self.W, W]
        for k in list(self.pic):
            if not k.startswith("body"):
                del self.pic[k]
        self.pic.update({k: v for k, v in q.pic.items() if not k.startswith("body")})
        self._tidy()
        self.info["head"] = q.name

    def hands(self):
        """the triangles of the two pieces of the sheet that are hands"""
        isl = self.L
        h = np.array(["Hand" in b or "Finger" in b for b in self.bones])
        w = self.W[:, h].sum(1)[self.F].mean(1)
        found = [k for k in range(6) if w[isl == k].mean() > .7 and (isl == k).sum() > 500]
        if len(found) != 2:
            raise ValueError(f"{self.name}: hands are not pieces of their own")
        return np.isin(isl, found)

    # ---------------------------------------------------------------- cutting and raising
    def split(self, faces, value):
        """cuts the given triangles along value(P) = 0. Returns the triangles now on the positive side."""
        faces = np.asarray(faces)
        v = value(self.P) if callable(value) else np.asarray(value, float)
        v = np.where(np.abs(v) < 2e-5, 2e-5, v)
        inside = np.zeros(len(self.F), bool); inside[faces] = (v[self.F[faces]] > 0).all(1)
        cut = faces[~((v[self.F[faces]] > 0).all(1) | (v[self.F[faces]] < 0).all(1))]
        newP, newW, seen = [], [], {}
        F, UV, N, M, S, B = [], [], [], [], [], []
        base = len(self.P)

        def mid(a, b):
            k = (min(a, b), max(a, b))
            if k not in seen:
                t = v[k[0]] / (v[k[0]] - v[k[1]])
                seen[k] = base + len(newP)
                newP.append(self.P[k[0]] * (1 - t) + self.P[k[1]] * t)
                newW.append(self.W[k[0]] * (1 - t) + self.W[k[1]] * t)
            return seen[k]
        for i in cut:
            f, uv, n = self.F[i], self.UV[i], self.N[i]
            s = v[f] > 0
            one = int(np.where(s == (s.sum() == 1))[0][0])
            r = [one, (one + 1) % 3, (one + 2) % 3]
            f, uv, n, s = f[r], uv[r], n[r], s[r]
            ab, ac = mid(f[0], f[1]), mid(f[0], f[2])
            t1, t2 = v[f[0]] / (v[f[0]] - v[f[1]]), v[f[0]] / (v[f[0]] - v[f[2]])
            u1, u2 = uv[0] * (1 - t1) + uv[1] * t1, uv[0] * (1 - t2) + uv[2] * t2
            n1, n2 = unit(n[0] * (1 - t1) + n[1] * t1), unit(n[0] * (1 - t2) + n[2] * t2)
            for tri, tu, tn, side in (((f[0], ab, ac), (uv[0], u1, u2), (n[0], n1, n2), s[0]),
                                      ((ab, f[1], f[2]), (u1, uv[1], uv[2]), (n1, n[1], n[2]), s[1]),
                                      ((ab, f[2], ac), (u1, uv[2], u2), (n1, n[2], n2), s[1])):
                F.append(tri); UV.append(tu); N.append(tn); M.append(self.M[i]); S.append(side); B.append(self.L[i])
        if len(cut):
            k = np.ones(len(self.F), bool); k[cut] = False
            self.P = np.r_[self.P, newP]; self.W = np.r_[self.W, np.float32(newW)]
            self.F = np.r_[self.F[k], F]; self.UV = np.r_[self.UV[k], UV]; self.N = np.r_[self.N[k], N]; self.M = np.r_[self.M[k], M]; self.L = np.r_[self.L[k], B]
            inside = np.r_[inside[k], np.array(S, bool)]
        return np.where(inside)[0]

    def open_edges(self, faces):
        """edges (triangle, corner a, corner b) that no other of these triangles shares in space"""
        _, idx = np.unique(np.round(self.P * 50000).astype(np.int64), axis=0, return_inverse=True)
        idx = idx.ravel()
        e = {}
        for t in faces:
            f = self.F[t]
            for a in range(3):
                b = (a + 1) % 3
                k = (idx[f[a]], idx[f[b]])
                if (k[1], k[0]) in e:
                    del e[(k[1], k[0])]
                else:
                    e[k] = (int(t), a, b)
        return e

    def patch_holes(self, faces, longest=.14):
        """closes small holes in a cloth (where straps or badges had been sewn in)"""
        E = list(self.open_edges(faces).values())
        key = lambda v: tuple(np.round(self.P[v] * 50000).astype(int))
        nxt = {key(self.F[t][b]): (key(self.F[t][a]), t, a, b) for t, a, b in E}
        done = 0
        while nxt:
            k0 = next(iter(nxt)); ring = []; k = k0
            while k in nxt:
                k, t, a, b = nxt.pop(k); ring.append((t, a, b))
            P = np.array([self.P[self.F[t][b]] for t, a, b in ring])
            if k != k0 or len(ring) < 3 or np.linalg.norm(P - np.roll(P, 1, 0), axis=1).sum() > longest:
                continue
            v = [self.F[t][b] for t, a, b in ring]
            uv = np.array([self.UV[t][b] for t, a, b in ring]); n = np.array([self.N[t][b] for t, a, b in ring]); W = self.W[v]
            m = len(v)
            F = np.array([(i, (i + 1) % m, m) for i in range(m)])
            uvc = uv[0] * 0 + uv.mean(0)
            self.add(np.r_[P, P.mean(0)[None]], F, np.r_[uv, uvc[None]][F], np.r_[W, W.mean(0)[None]], 0, np.r_[n, unit(n.mean(0))[None]][F], label=self.L[ring[0][0]])
            done += 1
        return done

    def lengthen_neck(self, down=.055, out=1.12):
        """the neck goes on under the collar (heads are cut off where their own collar began)"""
        i = np.where(self.M == 1)[0]
        zn = self.head["Bip01 Head"][2]
        E = [e for e in self.open_edges(i).values() if self.P[self.F[e[0]]][:, 2].max() < zn - .005 and np.abs(self.P[self.F[e[0]]][:, 0]).max() < .1]
        P, F, UV, W, N, at = [], [], [], [], [], {}
        for t, a, b in E:
            k = []
            for c in (a, b):
                v = self.F[t][c]
                q = tuple(np.round(self.P[v], 5))
                if q not in at:
                    at[q] = len(P)
                    o = self.P[v]
                    mid = np.array([0, .012, 0])
                    for r in (0, .5, 1):
                        s = 1 + (out - 1) * r
                        P.append([mid[0] + (o[0] - mid[0]) * s, mid[1] + (o[1] - mid[1]) * s, o[2] - down * r])
                        W.append(self.W[v]); UV.append(self.UV[t][c] + [0, -.004 * r]); N.append(self.N[t][c])
                k.append(at[q])
            i0, j0 = k
            for r in range(2):
                F += [(i0 + r, i0 + r + 1, j0 + r), (j0 + r, i0 + r + 1, j0 + r + 1)]
        if F:
            F = np.array(F)
            self.add(P, F, np.array(UV)[F], np.array(W), 1, np.array(N)[F], label=-1)

    def raise_(self, faces, much, tuck=.0, leave=None):
        """lifts triangles off as a cloth of its own thickness: moved outwards by much (number or by point), with an edge going back in.
        Returns the triangles of the edge."""
        faces = np.asarray(faces)
        F = self.F[faces]
        # one normal a place
        _, idx = np.unique(np.round(self.P * 50000).astype(np.int64), axis=0, return_inverse=True)
        idx = idx.ravel()
        n = np.zeros((idx.max() + 1, 3))
        for k in range(3):
            np.add.at(n, idx[F[:, k]], self.N[faces][:, k])
        n = unit(n)[idx]
        used, inv = np.unique(F, return_inverse=True)
        lift = much(self.P[used]) if callable(much) else np.full(len(used), much)
        P2 = self.P[used] + n[used] * lift[:, None]
        base = len(self.P)
        G = inv.reshape(-1, 3) + base
        # open edges in space
        e = {}
        for t, (f, g) in enumerate(zip(F, G)):
            for a in range(3):
                b = (a + 1) % 3
                k = (idx[f[a]], idx[f[b]])
                if (k[1], k[0]) in e:
                    del e[(k[1], k[0])]
                else:
                    e[k] = (t, a, b)
        old = self.P
        self.P = np.r_[self.P, P2]; self.W = np.r_[self.W, self.W[used]]
        self.F[faces] = G
        rf, ru, rn, rp, rw, rl = [], [], [], [], [], []
        base = len(self.P)
        self.left = []
        for t, a, b in e.values():
            i, j = G[t][a], G[t][b]
            if leave is not None and leave(old[F[t][a]]) and leave(old[F[t][b]]):
                self.left.append((int(faces[t]), a, b))
                continue
            oi, oj = F[t][a], F[t][b]
            m = len(rp); rl.append(self.L[faces[t]])
            pi, pj = old[oi] - n[oi] * tuck, old[oj] - n[oj] * tuck
            rp += [self.P[i], self.P[j], pi, pj]; rw += [self.W[i], self.W[j], self.W[oi], self.W[oj]]
            fn = unit(np.cross(pi - self.P[i], self.P[j] - self.P[i]))
            rf += [(base + m, base + m + 2, base + m + 1), (base + m + 1, base + m + 2, base + m + 3)]
            ui, uj = self.UV[faces[t]][a], self.UV[faces[t]][b]
            ru += [(ui, ui, uj), (uj, ui, uj)]
            rn += [[fn] * 3] * 2
        if rf:
            nf = len(self.F)
            self.P = np.r_[self.P, rp]; self.W = np.r_[self.W, np.float32(rw)]
            self.F = np.r_[self.F, rf]; self.UV = np.r_[self.UV, np.array(ru)]; self.N = np.r_[self.N, np.array(rn)]
            self.M = np.r_[self.M, np.zeros(len(rf), int)]; self.L = np.r_[self.L, np.repeat(rl, 2)]
            return np.arange(nf, len(self.F))
        return np.zeros(0, int)

    def inset(self, faces, dots=6, size=2048):
        """draws the border of a piece on the sheet inwards, so that its paint does not meet the paint of the neighbour"""
        faces = np.asarray(faces)
        key = np.round(self.UV[faces].reshape(-1, 2) * 65536).astype(np.int64)
        _, idx = np.unique(key, axis=0, return_inverse=True)
        t = idx.ravel().reshape(-1, 3)
        e = {}
        for f in t:
            for a in range(3):
                k = (f[a], f[(a + 1) % 3])
                e[tuple(sorted(k))] = e.get(tuple(sorted(k)), 0) + 1
        n = t.max() + 1
        edge = np.zeros(n, bool)
        for k, c in e.items():
            if c == 1:
                edge[list(k)] = True
        uv = self.UV[faces]
        d = np.zeros((n, 2))
        c = uv.mean(1)
        for k in range(3):
            np.add.at(d, t[:, k], unit(c - uv[:, k]))
        d = unit(d) * edge[:, None] * dots / size
        self.UV[faces] = uv + d[t]

    def place(self, q, faces, rect, kind=0):
        """puts triangles of character q (or of this one) with their paint into a free rectangle (x0, y0, x1, y1 in dots of 2048) of this sheet.
        q's triangles are added, own ones moved"""
        faces = np.asarray(faces)
        uv = q.UV[faces]
        x0, y0, x1, y1 = rect
        lo, hi = uv.reshape(-1, 2).min(0) - 6 / 2048, uv.reshape(-1, 2).max(0) + 6 / 2048
        k = min((x1 - x0) / 2048 / (hi[0] - lo[0]), (y1 - y0) / 2048 / (hi[1] - lo[1]))
        w, h = int((hi[0] - lo[0]) * k * 2048), int((hi[1] - lo[1]) * k * 2048)
        gx, gy = np.meshgrid((np.arange(w) + .5) / w, (np.arange(h) + .5) / h)
        src = KINDS[q.M[faces[0]]]
        new = {}
        for n in ("color", "normal", "specular"):
            a = q.pic[f"{src}_{n}"][..., :3]
            if k < 1:
                a = ndi.gaussian_filter(a, (.42 * (1 / k - 1), .42 * (1 / k - 1), 0))
            S = a.shape[0]
            c = [(1 - (hi[1] - gy * (hi[1] - lo[1]))) * S - .5, (lo[0] + gx * (hi[0] - lo[0])) * S - .5]
            new[n] = np.dstack([ndi.map_coordinates(a[..., i], c, order=1, mode="nearest") for i in range(3)])
        for n, a in new.items():
            self.pic["body_" + n][y0:y0 + h, x0:x0 + w] = a
        nuv = np.stack([x0 / 2048 + (uv[..., 0] - lo[0]) * k, 1 - y0 / 2048 - (hi[1] - uv[..., 1]) * k], -1)
        if q is self:
            self.UV[faces] = nuv
            return faces
        u, inv = np.unique(q.F[faces], return_inverse=True)
        return self.add(q.P[u], inv.reshape(-1, 3), nuv, q.W[u], kind, q.N[faces], label=500)

    # ---------------------------------------------------------------- keeping it
    def write(self, out, ident):
        d = f"{out}/{ident}"; os.makedirs(d + "/Textures", exist_ok=True)
        face, _, _ = self.maps(0, self.pic["body_color"].shape[0])
        bleed(self.pic, self.mask, face >= 0)
        for k, a in self.pic.items():
            Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f"{d}/Textures/{self.pre}_{k}.png", compress_level=1)
        Image.fromarray((np.clip(self.mask, 0, 1) * 255 + .5).astype(np.uint8)).save(f"{d}/Textures/{self.pre}_body_mask.png", compress_level=1)
        self.to_blender(ident)
        self.info.update(id=ident, pre=self.pre, triangles=int(len(self.F)))
        json.dump(self.info, open(f"{d}/{ident}.json", "w"), indent=1)
        for i in list(bpy.data.images):
            bpy.data.images.remove(i)
        bpy.ops.wm.save_as_mainfile(filepath=f"{d}/{ident}.blend", check_existing=False)

    def to_blender(self, ident):
        old = self.ob
        mats = {m.name.split(".")[0].split("_")[-1]: m for m in old.data.materials}
        me = bpy.data.meshes.new(ident)
        inv = np.linalg.inv(np.array(self.arm.matrix_world))
        P = self.P @ inv[:3, :3].T + inv[:3, 3]
        me.from_pydata(P.tolist(), [], self.F.tolist())
        uv = me.uv_layers.new(name="UVChannel_1")
        uv.data.foreach_set("uv", self.UV.reshape(-1).astype(np.float32))
        used = [k for i, k in enumerate(KINDS) if (self.M == i).any()]
        at = np.array([used.index(k) if k in used else 0 for k in KINDS])
        me.polygons.foreach_set("material_index", at[self.M].astype(np.int32))
        for k in used:
            m = mats.get(k) or bpy.data.materials.new(f"{self.pre}_{k}")
            me.materials.append(m)
        me.polygons.foreach_set("use_smooth", np.ones(len(self.F), bool))
        n = unit(self.N @ inv[:3, :3].T)
        me.normals_split_custom_set(n.reshape(-1, 3).tolist())
        ob = bpy.data.objects.new(f"{self.pre}_hipoly", me)
        bpy.context.scene.collection.objects.link(ob)
        for b in self.bones:
            ob.vertex_groups.new(name=b)
        # four bones a point, clean sum
        W = self.W.copy()
        if (W > 0).sum(1).max() > 4:
            t = np.sort(W, 1)[:, -4][:, None]; W[W < t] = 0
        W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
        for j, b in enumerate(self.bones):
            g = ob.vertex_groups[b]
            for i in np.where(W[:, j] > 1e-4)[0]:
                g.add([int(i)], float(W[i, j]), "REPLACE")
        ob.parent = self.arm
        md = ob.modifiers.new("Armature", "ARMATURE"); md.object = self.arm
        nm = old.name; bpy.data.objects.remove(old); ob.name = nm
        self.ob = ob
        return ob


def corner_normals(P, F, sharp=None):
    """smooth normals per corner; points at the same place are taken together"""
    f = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    _, idx = np.unique(np.round(P * 50000).astype(np.int64), axis=0, return_inverse=True)
    idx = idx.ravel()
    n = np.zeros((idx.max() + 1, 3))
    for k in range(3):
        np.add.at(n, idx[F[:, k]], f)
    N = unit(n)[idx[F]]
    if sharp is not None:
        fn = unit(f)[:, None].repeat(3, 1)
        N = np.where((N * fn).sum(-1, keepdims=True) < np.cos(np.radians(sharp)), fn, N)
    return N


def bleed(pics, mask, inside, far=12):
    d, (iy, ix) = ndi.distance_transform_edt(~inside, return_indices=True)
    k = (d > 0) & (d < far)
    for n in ("body_color", "body_normal", "body_specular"):
        a = pics[n]
        a[k] = a[iy[k], ix[k]]
    mask[k] = mask[iy[k], ix[k]]


# -------------------------------------------------------------------- pictures: relief
def slopes(nm):
    n = nm[..., :3] * 2 - 1
    z = np.maximum(n[..., 2], .15)
    return -n[..., 0] / z, n[..., 1] / z     # dh/dx to the right, dh/dy downwards


def from_slopes(gx, gy):
    n = np.stack([-gx, gy, np.ones_like(gx)], -1)
    return unit(n) * .5 + .5


def relief(nm, h, where=None, keep=1.0):
    """add a height field (in dots of the sheet) to a normal picture; keep = how much of the old one stays inside `where`"""
    gx, gy = slopes(nm)
    hx = ndi.sobel(h, 1) / 8; hy = ndi.sobel(h, 0) / 8
    k = 1.0 if where is None else (1 - where) + where * keep
    return from_slopes(gx * k + hx, gy * k + hy).astype(np.float32)


def spread(h, inside):
    """a height field goes on over the border of its piece, so that the border itself gives no step"""
    _, (iy, ix) = ndi.distance_transform_edt(~inside, return_indices=True)
    return h[iy, ix]


def lay(a, colour, m):
    """colour over a picture with mask m"""
    m = m[..., None]
    return a * (1 - m) + np.asarray(colour, np.float32) * m


def sheet_of(person, kind, path, size=1400, face=None):
    """picture of a sheet with the numbers of its pieces, for finding things"""
    import cv2
    isl = person.L if kind == 0 else person.islands(kind)
    a = person.pic[KINDS[kind] + "_color"][..., :3]
    im = (np.clip(a ** .6, 0, 1) * 255).astype(np.uint8)
    im = cv2.resize(im, (size, size), interpolation=cv2.INTER_AREA)
    for k in range(isl.max() + 1):
        f = np.where(isl == k)[0]
        for i in f:
            q = (np.c_[person.UV[i][:, 0], 1 - person.UV[i][:, 1]] * size).astype(np.int32)
            cv2.polylines(im, [q], True, (90, 90, 160), 1)
        c = person.UV[f].reshape(-1, 2).mean(0) * size
        cv2.putText(im, str(k), (int(c[0]) - 8, int(size - c[1]) + 6), 0, .7, (0, 0, 0), 4)
        cv2.putText(im, str(k), (int(c[0]) - 8, int(size - c[1]) + 6), 0, .7, (255, 255, 60), 2)
        lo, hi = person.P[person.F[f]].reshape(-1, 3).min(0), person.P[person.F[f]].reshape(-1, 3).max(0)
        print(k, len(f), "x", lo.round(3)[0], hi.round(3)[0], "y", lo.round(3)[1], hi.round(3)[1], "z", lo.round(3)[2], hi.round(3)[2])
    Image.fromarray(im).save(path)
