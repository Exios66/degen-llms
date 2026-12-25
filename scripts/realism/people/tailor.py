"""Sewing: garments cut out of a layer of air around the body, let fall on it with Blender's cloth, and turned back to the rest pose.

The cloth falls on a figure that stands with its arms down, for that is how people stand; the folds are kept in the rest pose by
undoing the skeleton's turn, so in the game they are right again whenever the arms hang."""
import math

import bpy
import mathutils
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

import bake as B
from body import INDEX, NAMES, PARENT, normals


# ---- standing with the arms down ----------------------------------------------------------------------------------

def rot(axis, deg):
    return np.array(mathutils.Matrix.Rotation(math.radians(deg), 3, axis))


def stance(arms=38, legs=4.0):
    R = {i: np.eye(3) for i in range(len(NAMES))}
    for s, d in (("L", 1), ("R", -1)):
        R[INDEX["arm" + s]] = rot("Z", -arms * d) @ rot("X", 6)
        R[INDEX["shoulder" + s]] = rot("Z", -4 * d)
        R[INDEX["fore" + s]] = rot("X", -4)
        R[INDEX["thigh" + s]] = rot("Z", -legs * d)
        R[INDEX["foot" + s]] = rot("Z", legs * d)
    return R


def matrices(J, R):
    n = len(J)
    W, M = [None] * n, [None] * n
    for i in range(n):
        p = PARENT[i]
        m = np.eye(4)
        m[:3, :3] = R[i]
        m[:3, 3] = J[i] - (J[p] if p >= 0 else 0)
        W[i] = W[p] @ m if p >= 0 else m
        q = W[i].copy()
        q[:3, 3] = W[i][:3, 3] - W[i][:3, :3] @ J[i]
        M[i] = q
    return np.array(M)


def bend(v, W, M):
    T = np.tensordot(W, M, 1)
    return (T[:, :3, :3] @ v[:, :, None])[:, :, 0] + T[:, :3, 3]


def unbend(v, W, M):
    T = np.linalg.inv(np.tensordot(W, M, 1))
    return (T[:, :3, :3] @ v[:, :, None])[:, :, 0] + T[:, :3, 3]


# ---- meshes as numbers ---------------------------------------------------------------------------------------------

class Sheet:
    """Triangles with, for every point, the points of the body it hangs on (sparse rows: refs, ws of width 3) and any fields wanted along."""

    def __init__(self, v, t, refs, ws, label=None, **fields):
        self.v, self.t, self.refs, self.ws = np.asarray(v, float), np.asarray(t, np.int64), refs, ws
        self.label = np.zeros(len(t), int) if label is None else np.asarray(label)
        self.f = fields

    def copy(self):
        return Sheet(self.v.copy(), self.t.copy(), self.refs.copy(), self.ws.copy(), self.label.copy(), **{k: x.copy() for k, x in self.f.items()})

    def _more(self, a, b, k):
        """New points on the edges a-b at share k: rows of the body's points are joined and the three strongest kept."""
        k = k[:, None]
        v = self.v[a] * (1 - k) + self.v[b] * k
        r = np.concatenate([self.refs[a], self.refs[b]], 1)
        w = np.concatenate([self.ws[a] * (1 - k), self.ws[b] * k], 1)
        # join equal ones
        o = np.argsort(r, 1, kind="stable")
        r, w = np.take_along_axis(r, o, 1), np.take_along_axis(w, o, 1)
        for i in range(1, 6):
            same = r[:, i] == r[:, i - 1]
            w[:, i] += np.where(same, w[:, i - 1], 0)
            w[:, i - 1] = np.where(same, 0, w[:, i - 1])
        o = np.argsort(-w, 1, kind="stable")[:, :3]
        r, w = np.take_along_axis(r, o, 1), np.take_along_axis(w, o, 1)
        w = w / w.sum(1, keepdims=True)
        f = {n: (x[a].T * (1 - k[:, 0]) + x[b].T * k[:, 0]).T for n, x in self.f.items()}
        return v, r, w, f

    def _append(self, new):
        v, r, w, f = new
        n = len(self.v)
        self.v = np.concatenate([self.v, v]); self.refs = np.concatenate([self.refs, r]); self.ws = np.concatenate([self.ws, w])
        self.f = {k: np.concatenate([x, f[k]]) for k, x in self.f.items()}
        return n

    def clip(self, s):
        """Cut along s = 0, keep s > 0."""
        s = np.asarray(s, float)
        s = np.where(np.abs(s) < 1e-7, 1e-7, s)
        t = self.t
        pos = s[t] > 0
        n = pos.sum(1)
        keep = [t[n == 3]]
        lab = [self.label[n == 3]]
        cut = {}
        A, Bb, K = [], [], []

        def edge(a, b):
            q = (min(a, b), max(a, b))
            if q not in cut:
                cut[q] = len(self.v) + len(A)
                A.append(q[0]); Bb.append(q[1]); K.append(s[q[0]] / (s[q[0]] - s[q[1]]))
            return cut[q]
        new, nl = [], []
        for i in np.nonzero((n == 1) | (n == 2))[0]:
            tr, ps = t[i], pos[i]
            if n[i] == 1:
                k = int(np.argmax(ps))
                a, b, c = tr[k], tr[(k + 1) % 3], tr[(k + 2) % 3]
                new.append((a, edge(a, b), edge(a, c))); nl.append(self.label[i])
            else:
                k = int(np.argmin(ps))
                a, b, c = tr[k], tr[(k + 1) % 3], tr[(k + 2) % 3]
                e1, e2 = edge(a, b), edge(a, c)
                new += [(e1, b, c), (e1, c, e2)]; nl += [self.label[i]] * 2
        if A:
            self._append(self._more(np.array(A), np.array(Bb), np.array(K)))
            keep.append(np.array(new)); lab.append(np.array(nl))
        self.t = np.concatenate(keep).astype(np.int64)
        self.label = np.concatenate(lab)
        return self.tidy()

    def tidy(self, weld=1e-5):
        """Drop unused points and slivers."""
        used, inv = np.unique(self.t, return_inverse=True)
        self.t = inv.reshape(-1, 3)
        self.v, self.refs, self.ws = self.v[used], self.refs[used], self.ws[used]
        self.f = {k: x[used] for k, x in self.f.items()}
        if weld:
            _, first, w = np.unique(np.round(self.v / weld).astype(np.int64), axis=0, return_index=True, return_inverse=True)
            w = w.ravel()
            self.t = w[self.t]
            self.v, self.refs, self.ws = self.v[first], self.refs[first], self.ws[first]
            self.f = {k: x[first] for k, x in self.f.items()}
            ok = (self.t[:, 0] != self.t[:, 1]) & (self.t[:, 1] != self.t[:, 2]) & (self.t[:, 0] != self.t[:, 2])
            self.t, self.label = self.t[ok], self.label[ok]
            used, inv = np.unique(self.t, return_inverse=True)
            if len(used) < len(self.v):
                self.t = inv.reshape(-1, 3)
                self.v, self.refs, self.ws = self.v[used], self.refs[used], self.ws[used]
                self.f = {k: x[used] for k, x in self.f.items()}
        return self

    def coarsen(self, size):
        """Pull edges shorter than `size` together where the shape allows it (open edges stay where they are)."""
        for _ in range(12):
            open_ = {tuple(sorted(q)) for q in self.rim_edges().tolist()}
            side = {}
            for i, t in enumerate(self.t.tolist()):
                for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
                    side.setdefault((min(a, b), max(a, b)), []).append(self.label[i])
            line = open_ | {q for q, l in side.items() if len(set(l)) > 1}       # hems and seams stay in their place
            rim = np.zeros(len(self.v), bool)
            ends = np.bincount(np.array(sorted(line), int).ravel(), minlength=len(self.v)) if line else np.zeros(len(self.v), int)
            rim[ends > 0] = True
            corner = ends > 2
            nb, tr = {}, {}
            for i, t in enumerate(self.t.tolist()):
                for a in t:
                    nb.setdefault(a, set()).update(t)
                    tr.setdefault(a, []).append(i)
            e = np.unique(np.sort(np.concatenate([self.t[:, [0, 1]], self.t[:, [1, 2]], self.t[:, [2, 0]]]), 1), axis=0)
            l = np.linalg.norm(self.v[e[:, 0]] - self.v[e[:, 1]], axis=1)
            o = np.argsort(l)
            o = o[l[o] < size]
            lock = set()
            to = np.arange(len(self.v))
            fn = np.cross(self.v[self.t[:, 1]] - self.v[self.t[:, 0]], self.v[self.t[:, 2]] - self.v[self.t[:, 0]])
            count = 0
            for a, b in e[o].tolist():
                if a in lock or b in lock or (corner[a] and corner[b]):
                    continue
                on = (a, b) in line
                if rim[a] and rim[b] and not on:
                    continue
                if len((nb[a] & nb[b]) - {a, b}) != (1 if (a, b) in open_ else 2):
                    continue
                if (rim[b] and not rim[a]) or corner[b]:
                    a, b = b, a
                still = (rim[a] and not rim[b]) or corner[a]
                p = self.v[a] if still else (self.v[a] + self.v[b]) / 2      # b goes, a stays
                good = True
                for i in set(tr[a]) | set(tr[b]):
                    t = self.t[i].tolist()
                    if a in t and b in t:
                        continue
                    q = [p if x in (a, b) else self.v[x] for x in t]
                    c = np.cross(q[1] - q[0], q[2] - q[0])
                    if c @ fn[i] < 0.5 * np.linalg.norm(c) * np.linalg.norm(fn[i]) or np.linalg.norm(c) < 1e-9:
                        good = False
                        break
                    if max(np.linalg.norm(q[0] - q[1]), np.linalg.norm(q[1] - q[2]), np.linalg.norm(q[2] - q[0])) > size * 2.2:
                        good = False
                        break
                if not good:
                    continue
                if not still:
                    v, r, w, f = self._more(np.array([a]), np.array([b]), np.array([0.5]))
                    self.v[a], self.refs[a], self.ws[a] = v[0], r[0], w[0]
                    for k in self.f:
                        self.f[k][a] = f[k][0]
                to[b] = a
                lock |= nb[a] | nb[b]
                count += 1
            t = to[self.t]
            ok = (t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])
            self.t, self.label = t[ok], self.label[ok]
            used, inv = np.unique(self.t, return_inverse=True)
            self.t = inv.reshape(-1, 3)
            self.v, self.refs, self.ws = self.v[used], self.refs[used], self.ws[used]
            self.f = {k: x[used] for k, x in self.f.items()}
            if count < 10:
                break
        return self

    def even(self, size):
        """Triangles of about the same size."""
        for _ in range(2):
            self.refine(size * 1.35)
            self.coarsen(size * 0.72)
            rim = self.rim()
            n = self.normals()
            d = B.smooth_on(self.v, self.t, 1) - self.v
            d -= n * (d * n).sum(1, keepdims=True)
            self.v = np.where(rim[:, None], self.v, self.v + d * 0.6)
        return self

    def refine(self, size, only=None):
        """Halve every edge longer than `size` until none is left."""
        for _ in range(8):
            e = np.concatenate([self.t[:, [0, 1]], self.t[:, [1, 2]], self.t[:, [2, 0]]])
            q = np.sort(e, 1)
            u, inv = np.unique(q, axis=0, return_inverse=True)
            inv = inv.ravel()
            long = np.linalg.norm(self.v[u[:, 0]] - self.v[u[:, 1]], axis=1) > size
            if not long.any():
                break
            ids = np.full(len(u), -1)
            ids[long] = np.arange(long.sum()) + len(self.v)
            self._append(self._more(u[long, 0], u[long, 1], np.full(long.sum(), 0.5)))
            m = ids[inv].reshape(3, -1).T
            out, lab = [], []
            for i, (tr, h) in enumerate(zip(self.t, m)):
                a, b, c = tr
                ab, bc, ca = h
                k = int(ab >= 0) + int(bc >= 0) + int(ca >= 0)
                if k == 0:
                    out.append((a, b, c))
                elif k == 3:
                    out += [(a, ab, ca), (ab, b, bc), (ca, bc, c), (ab, bc, ca)]
                else:
                    # turn so that the first cut edge is a-b
                    while not (ab >= 0 and (k == 1 or ca < 0)):
                        a, b, c = b, c, a
                        ab, bc, ca = bc, ca, ab
                    if k == 1:
                        out += [(a, ab, c), (ab, b, c)]
                    else:     # ab and bc
                        out += [(ab, b, bc), (a, ab, bc), (a, bc, c)]
                lab += [self.label[i]] * (len(out) - len(lab))
            self.t, self.label = np.array(out), np.array(lab)
        return self

    def relax(self, times, keep=None, k=0.5):
        """Smooth the shape (not the rows)."""
        for _ in range(times):
            w = B.smooth_on(self.v, self.t, 1)
            self.v = self.v + (w - self.v) * k if keep is None else np.where(keep[:, None], self.v, self.v + (w - self.v) * k)
        return self

    def rim(self):
        """Points on open edges."""
        e = np.sort(np.concatenate([self.t[:, [0, 1]], self.t[:, [1, 2]], self.t[:, [2, 0]]]), 1)
        u, c = np.unique(e, axis=0, return_counts=True)
        m = np.zeros(len(self.v), bool)
        m[u[c == 1]] = True
        return m

    def rim_edges(self):
        """Open edges as they run round their triangle."""
        e = np.concatenate([self.t[:, [0, 1]], self.t[:, [1, 2]], self.t[:, [2, 0]]])
        q = np.sort(e, 1)
        _, inv, c = np.unique(q, axis=0, return_inverse=True, return_counts=True)
        return e[c[inv.ravel()] == 1]

    def normals(self):
        return normals(self.v, self.t)

    def weights(self, W):
        w = (W[self.refs] * self.ws[:, :, None]).sum(1)
        return w / w.sum(1, keepdims=True)

    def way(self, start):
        """Distance along the mesh from the points `start` (metres), roughly."""
        from scipy.sparse import coo_matrix
        from scipy.sparse.csgraph import dijkstra
        e = np.concatenate([self.t[:, [0, 1]], self.t[:, [1, 2]], self.t[:, [2, 0]]])
        d = np.linalg.norm(self.v[e[:, 0]] - self.v[e[:, 1]], axis=1) + 1e-9
        g = coo_matrix((d, (e[:, 0], e[:, 1])), shape=(len(self.v),) * 2).tocsr()
        return dijkstra(g, directed=False, indices=np.nonzero(start)[0], min_only=True)


def from_body(skin, faces):
    """The named faces of the body as a sheet of its own."""
    t = np.array([(f[0][0], f[0][i], f[0][i + 1]) for f, k in zip(skin.faces, faces) if k for i in range(1, len(f[0]) - 1)])
    n = len(skin.v)
    refs = np.stack([np.arange(n)] * 3, 1)
    ws = np.tile([1.0, 0.0, 0.0], (n, 1))
    s = Sheet(skin.v.copy(), t, refs, ws, None, n=skin.n.copy())
    return s.tidy(0)


# ---- cutting pattern ------------------------------------------------------------------------------------------------

def object_of(s, name="cloth"):
    me = bpy.data.meshes.new(name)
    me.from_pydata([(x, -z, y) for x, y, z in s.v], [], s.t.tolist())
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def lay_flat(s, margin=0.012, weight=None):
    """Every label becomes a panel laid flat; returns uv per corner (t*3, 2), panels packed closely."""
    o = object_of(s)
    me = o.data
    me.uv_layers.new(name="uv")
    # a seam where the label changes
    lab = {}
    for i, t in enumerate(s.t):
        for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
            lab.setdefault((min(a, b), max(a, b)), []).append(s.label[i])
    for e in me.edges:
        q = lab.get((min(e.vertices), max(e.vertices)), [])
        e.use_seam = len(set(q)) > 1
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.unwrap(method="MINIMUM_STRETCH" if "MINIMUM_STRETCH" in [i.identifier for i in bpy.ops.uv.unwrap.get_rna_type().properties["method"].enum_items] else "ANGLE_BASED", margin=0.0)
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.average_islands_scale()
    bpy.ops.uv.pack_islands(shape_method="CONCAVE", margin=margin, rotate=True, scale=True)
    bpy.ops.object.mode_set(mode="OBJECT")
    uv = np.empty(len(me.loops) * 2, np.float32)
    me.uv_layers[0].data.foreach_get("uv", uv)
    bpy.data.objects.remove(o)
    return uv.reshape(-1, 2).astype(float)


def corners(uv_c, t, digits=6):
    """uv per corner -> list of uvs and faces [(points, uvs)]"""
    q, inv = np.unique(np.round(uv_c, digits), axis=0, return_inverse=True)
    inv = inv.reshape(-1, 3)
    return q, [(a.tolist(), b.tolist()) for a, b in zip(t, inv)]


# ---- falling cloth --------------------------------------------------------------------------------------------------

# stretch, shear and bend: how willingly it gives way (metres per newton, about); grip on the body; weight does not matter for the shape
CLOTH = {
    "jersey": dict(give=2e-5, bend=0.05, grip=0.5),
    "shirting": dict(give=0, bend=0.10, grip=0.4),
    "denim": dict(give=0, bend=0.30, grip=0.6),
    "wool": dict(give=0, bend=0.25, grip=0.45),
    "suit": dict(give=0, bend=0.55, grip=0.5),
    "satin": dict(give=0, bend=0.03, grip=0.15),
    "terry": dict(give=1e-5, bend=0.22, grip=0.6),
    "leather": dict(give=0, bend=0.7, grip=0.5),
    "fleece": dict(give=1e-5, bend=0.18, grip=0.6),
    "chiffon": dict(give=0, bend=0.01, grip=0.15),
}


def colours(e, n):
    """Edges in groups in which no point occurs twice, so that a group can be pulled at once."""
    used = [0] * n
    c = np.empty(len(e), int)
    for i, (a, b) in enumerate(e.tolist()):
        m = used[a] | used[b]
        k = 0
        while m >> k & 1:
            k += 1
        c[i] = k
        used[a] |= 1 << k
        used[b] |= 1 << k
    return [np.nonzero(c == k)[0] for k in range(c.max() + 1)]


def fall(start, rest, t, body_v, body_t, stuff, frames=45, pin=None, gap=0.004, self_gap=0.006, gravity=1.0, steps=14, loose=1.0, wind=None, log=""):
    """Let a mesh (points `start`, natural lengths of `rest`) fall over a body (position based dynamics). Returns where it comes to lie.
    pin: 1 = held where it starts. loose: natural lengths times this."""
    from scipy.spatial import cKDTree
    k = CLOTH[stuff]
    n = len(start)
    t = np.asarray(t)
    e, opp = {}, []
    for a, b, c in t.tolist():
        for x, y, z in ((a, b, c), (b, c, a), (c, a, b)):
            q = (x, y) if x < y else (y, x)
            if q in e:
                opp.append((min(e[q], z), max(e[q], z)))
            else:
                e[q] = z
    E = np.array(list(e))
    D = np.array([q for q in opp if q[0] != q[1]])
    sets = []
    for edges, soft in ((E, None), (D, k["bend"])):
        L = np.linalg.norm(rest[edges[:, 0]] - rest[edges[:, 1]], axis=1) * loose
        for g in colours(edges, n):
            sets.append((edges[g, 0], edges[g, 1], L[g], soft))
    w = np.ones(n) if pin is None else 1 - np.clip(pin, 0, 1)
    hold = 0 if pin is None else np.clip(pin, 0, 1)[:, None]
    tree = BVHTree.FromPolygons(body_v.tolist(), np.asarray(body_t).tolist())
    x, vel = start.astype(float).copy(), np.zeros((n, 3))
    # neighbours in the cloth do not push one another away
    near = cKDTree(rest).query_pairs(self_gap * 2.2, output_type="ndarray") if self_gap else None
    skip = set(map(tuple, near.tolist())) if self_gap else ()
    dt = 1 / 30 / steps
    cp, cn, on = np.zeros((n, 3)), np.zeros((n, 3)), np.zeros(n, bool)
    A = np.zeros(0, int)
    for f in range(frames):
        damp = 0.985 if f < frames * 0.6 else 0.95
        for s in range(steps):
            if s % 5 == 0:
                for i, p in enumerate(x.tolist()):
                    q = tree.find_nearest(p, 0.05)
                    if q[0] is None:
                        on[i] = False
                    else:
                        on[i] = True
                        cp[i], cn[i] = q[0], q[1]
                if self_gap:
                    pr = cKDTree(x).query_pairs(self_gap, output_type="ndarray")
                    pr = np.array([q for q in pr.tolist() if tuple(q) not in skip], int).reshape(-1, 2)
                    A, Bb = pr[:, 0], pr[:, 1]
            vel[:, 1] -= 9.81 * gravity * dt
            vel *= damp
            old = x
            x = x + vel * dt * w[:, None]
            for a, b, L, soft in sets:
                d = x[a] - x[b]
                l = np.sqrt((d * d).sum(1)) + 1e-12
                ws = w[a] + w[b] + 1e-9
                c = (l - L) / l
                if soft is None:
                    c = np.where(c < 0, c * 0.8, c) * (1 if not k["give"] else 0.8)
                else:
                    c = c * soft
                d = d * (c / ws)[:, None]
                x[a] -= d * w[a][:, None]
                x[b] += d * w[b][:, None]
            if len(A):
                d = x[A] - x[Bb]
                l = np.sqrt((d * d).sum(1)) + 1e-9
                push = np.clip(self_gap - l, 0, None) / l * 0.4
                np.add.at(x, A, d * push[:, None])
                np.add.at(x, Bb, -d * push[:, None])
            h = ((x - cp) * cn).sum(1)
            hit = on & (h < gap)
            x[hit] += cn[hit] * (gap - h[hit])[:, None]
            mv = x[hit] - old[hit]
            mv -= cn[hit] * (mv * cn[hit]).sum(1, keepdims=True)
            x[hit] -= mv * k["grip"]
            if pin is not None:
                x = x * (1 - hold) + start * hold
            vel = (x - old) / dt
            sp = np.sqrt((vel * vel).sum(1, keepdims=True))
            vel *= np.minimum(1, 3.0 / np.maximum(sp, 1e-9))
    if log:
        d = np.linalg.norm(x - start, axis=1)
        print(f"  {log}: {n} points moved {d.mean() * 1000:.1f} mm, most {d.max() * 1000:.0f} mm", flush=True)
    assert np.isfinite(x).all()
    return x


def outside(v, body_v, body_t, body_n, gap=0.004):
    """Push points that lie inside the body (or too close) out again."""
    tree = BVHTree.FromPolygons(body_v.tolist(), np.asarray(body_t).tolist())
    out = v.copy()
    for i, p in enumerate(v):
        q, n, f, d = tree.find_nearest(Vector(p), 0.08)
        if q is None:
            continue
        s = (Vector(p) - q).dot(n)
        if s < gap:
            out[i] = np.array(q + n * gap)
    return out


# ---- measures of the body --------------------------------------------------------------------------------------------

class Measure:
    """Where the body's points lie, in a tailor's terms: how far down the arm or the leg, which side, how high."""

    def __init__(self, st, sex):
        self.st, self.sex = st, sex
        self.skin = st.skin[sex]
        self.shape = st.shape[sex]
        v, J = self.skin.v, self.shape.joints
        self.J = {n: J[INDEX[n]] for n in NAMES}
        self.W = st.rig.W
        self.dom = self.W.argmax(1)
        n = len(v)
        self.arm = np.full(n, -1.0)      # metres from the shoulder joint down the arm
        self.leg = np.full(n, -1.0)      # metres from the hip joint down the leg
        for s in "LR":
            a, f, h = self.J["arm" + s], self.J["fore" + s], self.J["hand" + s]
            up = np.isin(self.dom, [INDEX[x + s] for x in ("arm", "armTwist")])
            lo = np.isin(self.dom, [INDEX[x + s] for x in ("fore", "foreTwist")])
            hd = np.isin(self.dom, [i for i, q in enumerate(NAMES) if q.endswith(s) and q[:-2] in ("thumb", "index", "middle", "ring", "little") or q == "hand" + s])
            L = np.linalg.norm(f - a)
            self.arm[up] = (v[up] - a) @ (f - a) / L
            self.arm[lo] = L + (v[lo] - f) @ (h - f) / np.linalg.norm(h - f)
            self.arm[hd] = L + np.linalg.norm(h - f) + 0.03
        self.upper, self.lower = np.linalg.norm(self.J["foreL"] - self.J["armL"]), np.linalg.norm(self.J["handL"] - self.J["foreL"])
        self.R = stance()
        self.M = matrices(J, self.R)
        self.stand = bend(v, self.W, self.M)
        self.tri = self.skin.tris

    def faces(self, bones):
        ok = np.isin(self.dom, [i for i, n in enumerate(NAMES) if n.rstrip("LR") in bones or n in bones])
        return np.array([bool(ok[f[0]].all()) for f in self.skin.faces]) & np.isin(self.skin.part, ("body", "face"))


TRUNK = ("hips", "spine", "chest", "top", "neck", "shoulder")
ARM = ("arm", "armTwist", "fore", "foreTwist")
LEG = ("thigh", "shin", "foot")


def pumped(s, body, where, times=10, floor=None):
    """Give a sheet air: move it `where` metres (a number a point) off the skin, then smooth out what only skin has."""
    n = s.f["n"] / np.maximum(np.linalg.norm(s.f["n"], axis=1, keepdims=True), 1e-9)
    s.v = s.v + n * where[:, None]
    s.relax(times)
    return s


def hem(s, thick=0.003, deep=0.018, which=None):
    """Turn the open edges in: a narrow band on the inside, so that cloth has a thickness. Returns points, faces and the edge point each belongs to."""
    e = s.rim_edges()
    if which is not None:
        e = e[which[e].all(1)]
    ids = np.unique(e)
    n = s.normals()
    # into the cloth, away from the edge
    into = np.zeros_like(s.v)
    for a, b, c in ((0, 1, 2), (1, 2, 0), (2, 0, 1)):
        np.add.at(into, s.t[:, a], s.v[s.t[:, b]] + s.v[s.t[:, c]] - 2 * s.v[s.t[:, a]])
    tang = np.zeros_like(s.v)
    d = s.v[e[:, 1]] - s.v[e[:, 0]]
    np.add.at(tang, e[:, 0], d); np.add.at(tang, e[:, 1], d)
    tang = B.unit(tang)
    into = into - tang * (into * tang).sum(1, keepdims=True) - n * (into * n).sum(1, keepdims=True)
    into = B.unit(into)
    k = {i: j for j, i in enumerate(ids)}
    r1 = s.v[ids] - n[ids] * thick * 0.6 - into[ids] * 0.001
    r2 = s.v[ids] - n[ids] * thick + into[ids] * deep * 0.25
    r3 = s.v[ids] - n[ids] * thick * 1.3 + into[ids] * deep
    m = len(ids)
    f = []
    for a, b in e:
        a, b = k[a], k[b]
        f += [((a, "edge"), (b, "edge"))]
    q = np.array([[k[a], k[b]] for a, b in e])
    # rings: 0 the edge itself, 1, 2, 3
    P = np.concatenate([s.v[ids], r1, r2, r3])
    F = []
    for i in range(3):
        for a, b in q:
            F.append([b + i * m, a + i * m, a + (i + 1) * m, b + (i + 1) * m])
    return P, F, np.tile(ids, 4)


def split(s, field, step=10):
    """Run a cut along field = 0 and give the side where it is positive other labels."""
    a, b = s.copy().clip(field), s.copy().clip(-np.asarray(field, float))
    return whole(stack(b, a, [0, step]).tidy(1e-6)).coarsen(0.008)


def whole(s, least=0.02):
    """Panels without crumbs: bits smaller than a share of the whole go to the panel they lie on."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    for _ in range(4):
        e = np.concatenate([s.t[:, [0, 1]], s.t[:, [1, 2]], s.t[:, [2, 0]]])
        q = np.sort(e, 1)
        f = np.tile(np.arange(len(s.t)), 3)
        o = np.lexsort((q[:, 1], q[:, 0]))
        same = (q[o][1:] == q[o][:-1]).all(1)
        A, C = f[o][:-1][same], f[o][1:][same]
        k = s.label[A] == s.label[C]
        n = len(s.t)
        _, comp = connected_components(coo_matrix((np.ones(k.sum()), (A[k], C[k])), shape=(n, n)), False)
        area = np.linalg.norm(np.cross(s.v[s.t[:, 1]] - s.v[s.t[:, 0]], s.v[s.t[:, 2]] - s.v[s.t[:, 0]]), axis=1)
        a = np.bincount(comp, area)
        small = a < a.sum() * least
        if not small[comp].any():
            break
        A, C = np.concatenate([A, C]), np.concatenate([C, A])
        m = small[comp[A]] & (comp[A] != comp[C])
        best = {}
        for i, j in zip(comp[A[m]].tolist(), C[m].tolist()):
            if i not in best or a[comp[j]] > a[comp[best[i]]]:
                best[i] = j
        lab = s.label.copy()
        for i, j in best.items():
            if a[comp[j]] >= a[i]:
                lab[comp == i] = s.label[j]
        s.label = lab
    return s


def stack(a, b, step=(0, 100)):
    n = len(a.v)
    return Sheet(np.concatenate([a.v, b.v]), np.concatenate([a.t, b.t + n]), np.concatenate([a.refs, b.refs]), np.concatenate([a.ws, b.ws]), np.concatenate([a.label + step[0], b.label + step[1]]), **{k: np.concatenate([a.f[k], b.f[k]]) for k in a.f})


def loops(s):
    """Open edges as closed rings of points, each running round its hole; longest first."""
    e = s.rim_edges()
    to = {a: b for a, b in e.tolist()}
    out, seen = [], set()
    for a in to:
        if a in seen:
            continue
        ring = [a]
        seen.add(a)
        while to.get(ring[-1]) is not None and to[ring[-1]] not in seen:
            ring.append(to[ring[-1]])
            seen.add(ring[-1])
        out.append(np.array(ring))
    return sorted(out, key=lambda r: -len(r))


def lengthen(s, m, ring, lines):
    """Go on downwards from the open ring of a hem. lines: function (direction (n, 2), y share 0..1) -> list of (height, how far from the axis);
    simply: `lines` = [(y, grow metres outward)], each a new row of the skirt."""
    v, n = s.v, len(s.v)
    c = v[ring].mean(0)
    base = v[ring]
    ax = base[:, [0, 2]] - c[[0, 2]]
    r = np.linalg.norm(ax, axis=1)
    d = ax / r[:, None]
    rows, T, lab = [base], [], []
    ids = [ring]
    k = len(ring)
    # label of the triangle over every edge of the ring
    edge = {}
    for i, t in enumerate(s.t.tolist()):
        for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
            edge[(a, b)] = i
    V = [v]
    near = getattr(m, "_leg_tree", None)
    if near is None:
        near = m._leg_tree = BVHTree.FromPolygons(m.skin.v.tolist(), m.tri.tolist())
    R, WW = [s.refs], [s.ws]
    for q, (y, g) in enumerate(lines):
        o = g(d) if callable(g) else np.full(k, float(g))
        p = np.stack([c[0] + d[:, 0] * (r + o), base[:, 1] * 0 + (y(d) if callable(y) else y), c[2] + d[:, 1] * (r + o)], 1)
        ids.append(np.arange(k) + n)
        n += k
        V.append(p)
        rr, ww = [], []
        for x in p:
            co, no, f, _ = near.find_nearest(Vector(x))
            t = m.tri[f]
            a, b, cc = m.skin.v[t]
            bc = mathutils.interpolate.poly_3d_calc([Vector(a), Vector(b), Vector(cc)], co)
            rr.append(t); ww.append(bc)
        R.append(np.array(rr)); WW.append(np.array(ww))
        A, C = ids[-2], ids[-1]
        for i in range(k):
            j = (i + 1) % k
            l = s.label[edge[(int(ring[i]), int(ring[j]))]] if (int(ring[i]), int(ring[j])) in edge else 0
            T += [(A[j], A[i], C[i]), (A[j], C[i], C[j])]
            lab += [l, l]
    f = {}
    for key, x in s.f.items():
        f[key] = np.concatenate([x] + [x[ring]] * len(lines))
    out = Sheet(np.concatenate(V), np.concatenate([s.t, np.array(T)]), np.concatenate(R), np.concatenate(WW), np.concatenate([s.label, lab]), **f)
    return out


def lerp_table(x, table):
    t = np.array(table, float)
    return np.interp(x, t[:, 0], t[:, 1])


FLAT = (0.006, 0.006)


class Garment:
    """Collects sheets and small parts of one garment and turns them into a file with its pictures."""

    def __init__(self, st, sex):
        self.st, self.sex, self.m = st, sex, None
        self.sheets = []
        self.small = []

    @property
    def measure(self):
        if self.m is None:
            self.m = Measure(self.st, self.sex)
        return self.m

    def drape(self, s, stuff, pin=None, frames=45, more=(), start=None, **o):
        """Fold a sheet as it hangs on somebody standing. `more`: other sheets it has to lie on (points in the rest pose)."""
        m = self.measure
        W = self.skin_of(s)
        a = bend(s.v, W, m.M)
        bv, bt, bn = m.stand, m.tri, normals(m.stand, m.tri)
        solid = [(bv, bt)]
        a = outside(a, bv, bt, bn, 0.004)
        for x in more:
            xv = bend(x.v, self.skin_of(x), m.M)
            solid.append((xv, x.t))
            a = outside(a, xv, x.t, normals(xv, x.t), 0.004)
        n = 0
        V, T = [], []
        for v, t in solid:
            V.append(v); T.append(np.asarray(t) + n); n += len(v)
        w = fall(a, s.v if start is None else start, s.t, np.concatenate(V), np.concatenate(T), stuff, frames, pin, **o)
        s.v = unbend(w, W, m.M)
        return s

    def skin_of(self, s, times=3):
        if "W" not in s.f or len(s.f["W"]) != len(s.v):
            s.f["W"] = B.smooth_on(s.weights(self.st.rig.W), s.t, times)
        return s.f["W"]

    def add(self, s, region, rim=None, seam=True, hem_deep=0.018, thick=0.003):
        """A finished sheet (rest pose). rim: which open edges are turned in (None all, False none)."""
        self.sheets.append(dict(s=s, region=region, rim=rim, seam=seam, deep=hem_deep, thick=thick))
        return s

    def bit(self, v, faces, on, region, sheet=None):
        """A small stiff thing (button, buckle) at the point `on` of a sheet: it moves as one."""
        s = sheet or self.sheets[0]["s"]
        i = int(np.argmin(np.linalg.norm(s.v - np.asarray(on), axis=1)))
        self.small.append(dict(v=np.asarray(v, float), f=faces, s=s, i=i, region=region))

    def finish(self, name, out, tmp, regions, levels=(2600, 800, 240), bones=None, skin_levels=(700, 220, 70), size=512, reach=0.08, dark=0.6, draw=None, extra=None, both=True, small_levels=(500, 80, 0), folds_weight=0.4, hems=True, parts=()):
        """regions: list of dicts, their order is the number given to add()."""
        import wardrobe as Wd
        from export import Part, simplify, write
        st, m = self.st, self.measure
        # one mesh, one cutting pattern
        big = None
        reg = []
        for k, e in enumerate(self.sheets):
            s = e["s"]
            self.skin_of(s)
            c = Sheet(s.v, s.t, s.refs, s.ws, s.label + 1000 * (k + 1), W=s.f["W"], rim=np.minimum(s.way(s.rim()) if s.rim().any() else np.full(len(s.v), 1.0), 1.0), at=np.full(len(s.v), k), arm=s.f.get("arm", np.full(len(s.v), -1.0)))
            sm = np.zeros(len(s.v), bool)
            if e["seam"]:
                lab = {}
                for q, (t, l) in enumerate(zip(s.t, s.label)):
                    for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
                        lab.setdefault((min(a, b), max(a, b)), set()).add(int(l))
                for (a, b), l in lab.items():
                    if len(l) > 1:
                        sm[[a, b]] = True
            c.f["seam"] = np.minimum(c.way(sm), 1.0) if sm.any() else np.ones(len(s.v))
            big = c if big is None else stack(big, c, (0, 0))
        uvc = lay_flat(big)
        uvc = 0.02 + uvc * 0.978
        uv, faces = corners(uvc, big.t)
        # which uv belongs to which point (first one found), for the turned edges
        near = np.zeros(len(big.v), int)
        for a, b in faces:
            near[a] = b
        region = [self.sheets[int(k)]["region"] for k in big.f["at"][big.t[:, 0]]]
        n_big = len(big.v)
        V, F, RF, R_, W_, reg_ = [big.v], list(faces), [big.refs], [big.ws], [big.f["W"]], list(region)
        tucks = [e["s"].f.get("tuck", np.zeros((len(e["s"].v), 3))) for e in self.sheets]
        n = n_big
        off = 0
        for k, e in enumerate(self.sheets):
            s = e["s"]
            if e["rim"] is not False and hems and s.rim().any():
                P, f, ids = hem(s, e["thick"], e["deep"], None if e["rim"] is None else e["rim"])
                V.append(P)
                F += [([i + n for i in q], [near[ids[i] + off] for i in q]) for q in f]
                RF.append(s.refs[ids]); R_.append(s.ws[ids]); W_.append(s.f["W"][ids]); tucks.append(tucks[k][ids])
                reg_ += [e["region"]] * len(f)
                n += len(P)
            off += len(s.v)
        flat = len(uv)
        uv = np.concatenate([uv, [FLAT]])
        W = np.concatenate(W_)
        refs, ws, v = np.concatenate(RF), np.concatenate(R_), np.concatenate(V)
        sh = st.shape[self.sex]
        t_all = np.array([(f[0][0], f[0][i], f[0][i + 1]) for f in F for i in range(1, len(f[0]) - 1)])
        follow = lambda field: B.smooth_on((field[refs] * ws[:, :, None]).sum(1), t_all, 5)
        axes = {a: follow(sh.axes[a]) for a in ("heavy", "thin", "belly")}
        if both:
            o = st.shape["f" if self.sex == "m" else "m"]
            axes["other"] = follow(o.v - sh.v)
        tuck_ = np.concatenate(tucks)
        if np.abs(tuck_).max() > 1e-6:
            axes["tuck"] = tuck_
        # darkness between folds, body and the other layers
        sk = st.skin[self.sex]
        nn = normals(v, t_all)
        blockers = [(v, t_all), (sk.v - sk.n * 0.006, sk.tris)] + [(p["v"], np.array([(f[0], f[i], f[i + 1]) for f in p["f"] for i in range(1, len(f) - 1)])) for p in self.small]
        ao = B.smooth_on(B.hollow(v, nn, blockers, reach, 32), t_all, 1)
        main = Part(v, F, uv, W, axes, None, np.array(reg_), levels, lock_open=False, ao=0.4 + 0.6 * ao, uv_weight=0.35, norm_weight=folds_weight)
        ps = [main]
        if self.small:
            sv, sf, sW, sr, sx = [], [], [], [], {a: [] for a in axes}
            q = 0
            for p in self.small:
                sf += [([i + q for i in f], [flat] * len(f)) for f in p["f"]]
                sr += [p["region"]] * len(p["f"])
                sv.append(p["v"]); k = len(p["v"]); q += k
                r, w = p["s"].refs[p["i"]], p["s"].ws[p["i"]]
                sW.append(np.tile(p["s"].f["W"][p["i"]], (k, 1)))
                for a in axes:
                    if a == "tuck":
                        sx[a].append(np.tile(p["s"].f["tuck"][p["i"]] if "tuck" in p["s"].f else np.zeros(3), (k, 1)))
                        continue
                    field = sh.axes[a] if a != "other" else o.v - sh.v
                    sx[a].append(np.tile((field[r] * w[:, None]).sum(0), (k, 1)))
            ps.append(Part(np.concatenate(sv), sf, uv, np.concatenate(sW), {a: np.concatenate(x) for a, x in sx.items()}, None, np.array(sr), small_levels, uv_weight=0, norm_weight=0.2))
        if bones:
            c = Wd.Cloth(st, self.sex, v, F, uv, refs, ws)
            regions = regions + [{"name": "skin", "kind": 1, "paint": "skin", "rough": 0.5, "layer": "skin"}]
            c.stand = (bend(v, W, m.M), m.stand)
            p = Wd.bare_part(st, c, bones, skin_levels, len(regions) - 1)
            if p is not None:
                if both:
                    p.axes["other"] = o.v - sh.v
                ps.append(p)
        ps += list(parts)
        simplify(ps, tmp, name)
        # pictures
        S = size * 2
        hh, hb = B.raster(uv, main.tris.astype(np.int64)[: len(big.t)], S) if False else B.raster(main.uv, main.tris.astype(np.int64), S)
        pick = lambda field: (np.concatenate([field, np.zeros(len(v) - n_big) + field.max()])[main.of][main.tris.astype(np.int64)[np.maximum(hh, 0)]] * hb).sum(-1)
        a3 = np.linalg.norm(np.cross(big.v[big.t[:, 1]] - big.v[big.t[:, 0]], big.v[big.t[:, 2]] - big.v[big.t[:, 0]]), axis=1).sum()
        q3 = uvc.reshape(-1, 3, 2)
        d1, d2 = q3[:, 1] - q3[:, 0], q3[:, 2] - q3[:, 0]
        a2 = np.abs(d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]).sum()
        dot = math.sqrt(a3 / a2) / S
        rimd, seam = pick(big.f["rim"]), pick(big.f["seam"])
        h = -0.0011 * np.exp(-(seam / 0.0024) ** 2) + 0.0007 * np.exp(-((seam - 0.005) / 0.003) ** 2)
        if hems:
            h = h - 0.0010 * np.exp(-((rimd - 0.02) / 0.0024) ** 2) * (seam > 0.004)
        sh_, pat = np.full((S, S), 0.5), None
        if draw is not None:
            class P:
                pass
            P.x, P.y, P.z = [pick(big.v[:, c]) for c in range(3)]
            P.arm = pick(arm) if (arm := big.f["arm"]) is not None else None
            P.label = np.where((hh >= 0) & (hh < len(big.t)), big.label[np.clip(hh, 0, len(big.t) - 1)] % 1000, -1)
            P.sheet = np.where((hh >= 0) & (hh < len(big.t)), big.label[np.clip(hh, 0, len(big.t) - 1)] // 1000 - 1, -1)
            P.rim, P.seam, P.S, P.dot, P.pick, P.big = rimd, seam, S, dot, pick, big
            got = draw(P)
            h = h + got.get("h", 0)
            pat = got.get("pat")
            if "shade" in got:
                sh_ = sh_ * got["shade"]
        rel = np.clip(B.relief(h, dot), -0.8, 0.8)
        line = 1 - 0.22 * np.exp(-(seam / 0.0028) ** 2)
        # the patch for buttons
        k = int(FLAT[0] * 2 * S)
        path = f"{out}/tex/{name}"
        Wd.pictures(st, None, main, path, size, shade=sh_ * line, pattern=pat, relief=rel, ao=0.0 + ao, dark=dark, flat=k)
        st.layer(name)
        meta = write(f"{out}/piece/{name}.bin", name, ps, regions, name, {"sex": self.sex, **(extra or {})})
        st.add(name, meta)
        print(f"  {dot * 2000:.1f} mm a dot, pattern fills {a2 / 2 * 100:.0f} %", flush=True)
        return meta
