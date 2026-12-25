"""The solid pieces of a character: each bone's own block of cubes in its own grid, cut where the joint is and carried on into its neighbour, a little thinner
than the neighbour is, so that no bend opens a gap.

    Cutter(body, tones, size, fine).all()  -> [Piece]     size: metres a cube, fine: the same for head, neck and hands

Frames of the grids: head, trunk and legs stand along the axes of the body, arms and hands lie along the limb, shoes along the foot."""
import numpy as np
from scipy import ndimage as nd
from scipy.spatial import cKDTree

import native
from people_body import CARD, DYE0, DYE1, G, HAIR, HEAD, LOW, OTHER, SHAPE, SKIN, smooth, unit

FLIP = np.array([-1., 1., 1.])
HANDS = {"rest": "soft", "open": "flat", "glass": "glass", "phone": "phone", "grip": "grip", "card": "card", "point": "point"}  # our shapes and the hands of the motion files they are taken from


class Piece:
    """grid: tones by cube (0 nothing); a cube c lies at frame @ (c + .5) * size + at in the stance the body was modelled in, and goes with `bone`"""
    def __init__(self, slot, bone, grid, frame, at, size, **more):
        self.slot, self.bone, self.grid, self.frame, self.at, self.size, self.more = slot, bone, grid, np.asarray(frame, float), np.asarray(at, float), size, more

    def places(self, cells):
        return ((cells + .5) * self.size) @ self.frame.T + self.at


def folded(p):
    """places on the right carried over to the left"""
    return np.stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1)


def rotation(v):
    """turn whose axis times angle is v"""
    a = np.linalg.norm(v)
    if a < 1e-9:
        return np.eye(3)
    x, y, z = v / a
    k = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])
    return np.eye(3) + np.sin(a) * k + (1 - np.cos(a)) * k @ k


class Cutter:
    def __init__(self, body, paint, size, fine, hands, thin=1.):
        self.b, self.paint, self.size, self.fine, self.hands = body, paint, size, fine, hands
        b = body
        self.full = {}
        for s in {size, fine}:
            # The body is the same left and right; folds and what hangs over one shoulder are evened out.
            solid = b.full.astype(np.float32)
            even = (solid + solid[::-1]) / 2
            if b.hem is not None:
                low = slice(0, int((b.j("thighL")[1] - .1 - LOW[1]) / G))
                even[:, low] = np.maximum(solid, solid[::-1])[:, low]
            self.full[s] = smooth(even, .75 * s / G * thin)
        self.deep = b.depth
        self.flat = b.flat
        j = b.j
        self.joint = {k: j(k + "L") for k in ("arm", "fore", "hand", "thigh", "shin", "foot", "toe")}
        self.cut = {
            "arm": (self.joint["arm"] + [-.03, 0, 0], unit([.965, -.26, 0])),
            "fore": (self.joint["fore"], unit(unit(self.joint["fore"] - self.joint["arm"]) + unit(self.joint["hand"] - self.joint["fore"]))),
            "hand": (self.joint["hand"], unit(self.joint["hand"] - self.joint["fore"])),
            "thigh": (self.joint["thigh"] + [0, 0, 0], unit([.36, -.93, 0])),
            "shin": (self.joint["shin"], np.array([0, -1., 0])),
            "foot": (self.joint["foot"] + [0, .012, 0], unit([0, -1, .35])),
            "toe": (self.joint["toe"] * [1, 0, 1] - unit((self.joint["toe"] - self.joint["foot"]) * [1, 0, 1]) * .012, unit((self.joint["toe"] - self.joint["foot"]) * [1, 0, 1])),
        }
        self.waist = (j("spine")[1] + .028, (j("chest")[1] + j("top")[1]) / 2)

    # ─── What lies where, for places in the body's space ───

    def beyond(self, cut, p):
        at, n = self.cut[cut]
        return (p - at) @ n

    def field(self, data, p, order=1, cval=0.):
        q = ((p - LOW) / G - .5).T
        return nd.map_coordinates(data, q, order=order, cval=cval, prefilter=False)

    def solid(self, p, size):
        return self.field(self.full[size], p) > .5

    def inner(self, p, size, by=.95):
        return self.field(self.deep, p) > size * by

    # ─── Colours ───

    def tint(self, p, need, size, ban=(), only=None, plain=None):
        """tones for the cubes at p (those that are `need`ed): what most of the surface near them is made of"""
        out = np.zeros(len(p), np.uint16)
        ix = np.nonzero(need)[0]
        if not len(ix):
            return out
        if plain is not None:
            out[ix] = plain
            return out
        tree, matter, soft = self.b.votes(tuple(sorted(ban)), only)
        sums = None
        for side, share in ((1, 1.), (-1, .85)):
            d, k = tree.query(p[ix] * [side, 1, 1], 20, workers=2)
            w = np.exp(-(d / (.62 * size)) ** 2) + np.exp(-(d / .05) ** 2) * 1e-4
            votes = np.zeros((len(ix), self.b.matter.max() + 1))
            for c in range(k.shape[1]):
                votes[np.arange(len(ix)), matter[k[:, c]]] += w[:, c] * share
            sums = votes if sums is None else sums + votes
        out[ix] = self.paint.of(self.even(sums.argmax(1), p[ix]), p[ix], self.b, size)
        return out

    def even(self, matter, p):
        """a shirt that ends in a line"""
        line = self.b.hemline()
        if line is None:
            return matter
        up, down, rows = line
        n = len(rows)
        a = (np.arctan2(p[:, 0], p[:, 2]) / (2 * np.pi) + .5) * n - .5
        high = np.interp(a, np.arange(-1, n + 1), np.r_[rows[-1], rows, rows[0]])
        near = np.isin(matter, (up, down)) & (np.abs(p[:, 1] - high) < .11) & (np.abs(p[:, 0]) < self.b.wall(high.mean())[2] + .02)
        return np.where(near, np.where(p[:, 1] > high, up, down), matter)

    # ─── Building one piece ───

    def block(self, slot, bone, box, inside, size, frame=np.eye(3), at=(0., 0., 0.), colour=None, **more):
        """box: low and high corner in the frame, metres. inside(p) -> own cubes, cubes of the joint"""
        at = np.asarray(at, float)
        lo, hi = np.floor(np.array(box[0]) / size + 1e-6).astype(int), np.ceil(np.array(box[1]) / size - 1e-6).astype(int)
        shape = hi - lo
        c = np.stack(np.meshgrid(*[np.arange(a, b) for a, b in zip(lo, hi)], indexing="ij"), -1).reshape(-1, 3)
        p = ((c + .5) * size) @ np.asarray(frame).T + at
        got = inside(p)
        own, over = got if isinstance(got, tuple) else (got, np.zeros(len(p), bool))
        there = (own | over).reshape(shape)
        there = tidy_shape(there)
        if slot == "tail":
            there = one_cloth(there)
        if not there.any():
            return None
        need = (there & ~nd.binary_erosion(there, border_value=0)).ravel()
        grid = np.zeros(len(p), np.uint16)
        grid[there.ravel()] = 65535
        tone = (colour or (lambda q, n: self.tint(q, n, size)))(p, need)
        grid[need] = tone[need]
        grid = self.paint.settle(grid.reshape(shape), 24 if slot.startswith("skirt") else 9)
        used = np.nonzero(there)
        a, z = [int(u.min()) for u in used], [int(u.max()) + 1 for u in used]
        grid = grid[a[0]:z[0], a[1]:z[1], a[2]:z[2]]
        low = lo + a
        more = {**more, "low": low}
        return Piece(slot, bone, grid, frame, at + np.asarray(frame) @ (low * size), size, **more)

    def pair(self, slot, bone, box, inside, size, frame, at, colour=None, **more):
        """the left one, and the right one as its mirror image with its own colours"""
        frame, at = np.asarray(frame, float), np.asarray(at, float)
        out = [self.block(slot + "L", bone + "L", box, inside, size, frame, at, colour, **more)]
        turned = np.diag(FLIP) @ frame @ np.diag(FLIP)
        (x0, y0, z0), (x1, y1, z1) = box
        colour = colour and (lambda q, n, paint=colour: paint(q * FLIP, n))
        out.append(self.block(slot + "R", bone + "R", ((-x1, y0, z0), (-x0, y1, z1)), lambda p: inside(p * FLIP), size, turned, at * FLIP, colour, **more))
        return [p for p in out if p is not None]

    def ball(self, p, at, r):
        return ((p - at) ** 2).sum(1) < r * r

    def girth(self, at, n, u, most=.16, both=True):
        """how far the body reaches from a joint along u and back, metres"""
        t = np.arange(0, most, .0025)
        hit = lambda d: t[np.nonzero(self.field(self.full[self.size], at + t[:, None] * d) > .5)[0].max(initial=0)]
        return max(hit(u), hit(-u)) if both else hit(u)

    # ─── All of them ───

    def all(self):
        return [p for p in [*self.trunk(), *self.head(), *self.arms(), *self.legs(), *self.skirt(), *self.fingers()] if p is not None]

    def trunk(self):
        b, s = self.b, self.size
        w1, w2 = self.waist
        j = b.j
        mid = (j("chest")[2]) * .5
        shoulder, r = self.joint["arm"], self.shoulder_round()
        along = unit(self.joint["fore"] - shoulder)

        def arm(p):
            # What lies beyond the armhole and near the arm's own line; the flank under the armpit stays with the trunk.
            q = folded(p)
            d = q - shoulder
            off = np.linalg.norm(d - (d @ along)[:, None] * along, axis=1)
            return np.where(off < r + .012, self.beyond("arm", q), -1.)

        reach = {y: self.reach(y) for y in (w1, w2)}

        def bend(p, y):
            # A lying roll at each bend of the back: it stays the same however far one bows.
            deep, middle = reach[y]
            return ((p[:, 1] - y) ** 2 + (p[:, 2] - middle) ** 2) < deep ** 2

        hip = lambda p: self.beyond("thigh", folded(p))

        hair = nd.maximum_filter(b.hair_field(self.fine), 7) if len(b.locks) else b.hair_field(self.fine)

        def under_hair(p):
            """a collar gives way to the hair that hangs over it"""
            return (self.field(hair, p) > .4) & (p[:, 2] < .02)

        def hips(p):
            solid = self.solid(p, s)
            y = p[:, 1]
            own = solid & (y < w1) & (hip(p) < 0)
            thigh = self.joint["thigh"]
            under = self.hidden(p, s)
            # Round the line through both joints, so that sitting down does not push it through the seat.
            low = ((y - thigh[1]) ** 2 + (p[:, 2] - thigh[2]) ** 2 < .096 ** 2) & (np.abs(p[:, 0]) < thigh[0] + .03) & (hip(p) >= 0)
            up = bend(p, w1) & (y >= w1)
            return own, under & (low | up)

        def mid_(p):
            y = p[:, 1]
            solid = self.solid(p, s)
            own = solid & (y >= w1) & (y < w2) & (arm(p) < 0)
            return own, self.inner(p, s) & ((bend(p, w1) & (y < w1)) | (bend(p, w2) & (y >= w2))) & (arm(p) < 0)

        def ring(p):
            """the collar of a shirt: a clean band round the neck, higher at the back, open under the chin"""
            wide, deep, z = b.neck
            x, y = p[:, 0], p[:, 1] - neck
            out = np.sqrt((x / wide) ** 2 + ((p[:, 2] - z) / deep) ** 2)
            behind = np.clip((z + .03 - p[:, 2]) / .08, 0, 1)
            return (out > .96) & (out < 1.0 + 1.35 * s / min(wide, deep)) & (y > -.016) & (y < .016 + .02 * behind) & ((np.abs(x) > .016 + np.maximum(y, 0) * .8) | (p[:, 2] < z))

        def top(p):
            y = p[:, 1]
            own = self.solid(p, s) & (y >= w2) & (arm(p) < 0) & self.is_top(p) & ~under_hair(p)
            if self.paint.collar:
                own = (own & (y < neck + .004)) | ring(p)
            return own, self.inner(p, s) & bend(p, w2) & (y < w2) & (arm(p) < 0)

        x = .3
        neck = j("neck")[1]

        def dress(q, n):
            tone = self.paint.tailor(self, q, n, self.tint(q, n, s, ban=(HAIR, SKIN) if self.paint.collar else (HAIR,)), s)
            if self.paint.collar:
                tone[n & ring(q)] = self.paint.collar
                if "tux" in b.who["tags"]:
                    x, y = np.abs(q[:, 0]), np.abs(q[:, 1] - neck + .022)
                    tone[n & (q[:, 2] > b.neck[2]) & (x < .05) & (y < np.maximum(.008, .004 + x * .42))] = self.paint.tone([22, 22, 26], "leather")
            return tone

        yield self.block("hips", "hips", ((-x, w1 - .42, -.25), (x, w1 + .2, .25)), hips, s, colour=dress)
        yield self.block("mid", "chest", ((-x, w1 - .2, -.3), (x, w2 + .2, .3)), mid_, s, colour=dress)
        yield self.block("top", "top", ((-x, w2 - .2, -.3), (x, neck + .16, .3)), top, s, colour=dress)

    def shoulder_round(self):
        if not hasattr(self, "_round"):
            at = self.joint["arm"]
            d = unit(self.joint["fore"] - at)
            self._round = min(.085, max(self.girth(at + d * .02, d, unit([-d[1], d[0], 0])), self.girth(at + d * .02, d, np.array([0, 0, 1.]))) + .004)
        return self._round

    def reach(self, y):
        """half the depth of the trunk at a height, and where its middle is"""
        z = np.arange(-.25, .25, .0025)
        on = np.nonzero(self.field(self.full[self.size], np.stack([np.zeros_like(z), np.full_like(z, y), z], 1)) > .5)[0]
        return ((z[on[-1]] - z[on[0]]) / 2 + .004, (z[on[-1]] + z[on[0]]) / 2) if len(on) else (.1, 0.)

    def is_top(self, p):
        return self.b.region(p, "top")

    def hidden(self, p, s):
        """well inside: under a skirt or a jacket, inside the cloth too"""
        deep = self.inner(p, s)
        if self.b.hem is not None:
            deep &= self.field(self.flat, p) > min(2.2 * s, .07)
        elif self.b.jacket is not None:
            deep &= (self.field(self.flat, p) > 1.6 * s) | (p[:, 1] > self.joint["thigh"][1])
        return deep

    # ─── Head, hair and neck ───

    def head(self):
        b, h = self.b, self.fine
        eye = np.array([0, b.j("eyeL")[1], 0])
        top = b.crown
        face = b.face_front(h, eye)
        hair = b.hair_field(h)
        brim = np.round((top - .066 - eye[1]) / h) * h + eye[1]
        fall = b.j("head")[1] - .075

        def both(p):
            skull = self.solid(p, h) & b.region(p, "head")
            locks = self.field(hair, p) > .5
            return face(p, skull), locks & ~b.before_face(p)

        def base(p):
            skull, locks = both(p)
            return (skull | (locks & (p[:, 1] > fall))) & (p[:, 1] < brim)

        def crown(p):
            skull, locks = both(p)
            return (skull | locks) & (p[:, 1] >= brim)

        def tail(p):
            # A thin lock must not break where the cubes are large.
            skull, _ = both(p)
            return (self.field(hair, p) > (.5 if h < .012 else .3)) & ~b.before_face(p) & ~skull & (p[:, 1] <= fall + .02)

        paint = lambda q, n: self.paint.head(self, q, n, h, eye)
        lock = lambda q, n: self.paint.locks(self, q, n, h)
        box = ((-.2, -.34, -.3), (.2, .3, .24))
        yield self.block("head", "head", box, base, h, at=eye, colour=paint)
        yield self.block("crown", "head", ((-.2, 0, -.3), (.2, .3, .24)), crown, h, at=eye, colour=paint)
        if len(b.locks) and (b.lock_at[:, 1] < fall - .03).sum() > 120:
            yield self.block("tail", "head", ((-.22, -.6, -.3), (.22, .1, .2)), tail, h, at=eye, colour=lock, pivot=[0., round(float(b.j("head")[1] + .01), 4), -.055])
        # The neck is a clean column from inside the chest to inside the skull.
        n0, n1 = b.j("neck"), b.j("head")
        wide, deep, z0 = b.neck
        low, high = n0[1] - .05, n1[1] + .035

        def neck(p):
            t = (p[:, 1] - n0[1]) / (n1[1] - n0[1])
            z = z0 + (n1[2] - n0[2]) * (t - .5) * .8
            flare = 1 + .10 * np.clip(.4 - t, 0, 1)
            return ((p[:, 0] / (wide * flare)) ** 2 + ((p[:, 2] - z) / (deep * flare)) ** 2 < 1) & (p[:, 1] > low) & (p[:, 1] < high)

        yield self.block("neck", "neck", ((-.12, low - eye[1], -.15), (.12, high - eye[1], .15)), neck, h, at=eye, colour=lambda q, n: self.paint.neck(self, q, n, h))

    # ─── Arms and hands ───

    def arms(self):
        s = self.size
        a, f, h = self.joint["arm"], self.joint["fore"], self.joint["hand"]
        front = np.array([0, 0, 1.])

        def along(d):
            """y down the limb is up the grid's -y; z to the front"""
            y = -unit(d)
            x = unit(np.cross(y, front))
            return np.stack([x, y, np.cross(x, y)], 1)

        e = self.joint_round("fore", f, unit(h - a))
        # The shoulder is a ball round its joint, so it stays the same however the arm is turned: as high as the shoulder of the body is, but not much wider than the sleeve.
        d = unit(f - a)
        across = unit([-d[1], d[0], 0])
        slim = max(self.girth(a + d * .11, d, across, .09, False), self.girth(a + d * .11, d, front, .09)) + .004
        cap = float(np.clip(self.girth(a - [.02, 0, 0], d, np.array([0, 1., 0]), .1, False) + .002, slim * .86, slim * .95))

        sleeves = self.limb("arm", a, f, s, .06, .1), self.limb("fore", f, h, s, .2)
        # A child's arm is so thin that the ball of the elbow must come nearer to its skin.
        deep = .5 if self.b.who["sex"] == "c" else 1.

        def upper(p):
            q = p - a
            on, off = q @ d, self.beyond("fore", p)
            # From the ball of the shoulder into the sleeve without a step.
            wide, most = sleeves[0].far(p)
            k = np.clip(on / .15, 0, 1)
            k = k * k * (3 - 2 * k)
            own = (wide < max(cap, s * .75) * (1 - k) + most * k) & (on >= 0) & (off < 0)
            return own, ((q ** 2).sum(1) < cap * cap) & (on < 0) | self.inner(p, s, deep) & self.ball(p, f, e) & (off >= 0)

        cuff = self.b.cuff()

        def lower(p):
            solid = sleeves[1](p) & (p[:, 0] > .2)
            on, off = self.beyond("fore", p), self.beyond("hand", p)
            # On into the wrist, so that a bent hand still hangs on it.
            q = p - h
            along_ = q @ unit(h - f)
            core = (np.linalg.norm(q - along_[:, None] * unit(h - f), axis=1) < .021) & (along_ > -.06) & (along_ < .016)
            return solid & (on >= 0) & (off < cuff), core | (self.inner(p, s, deep) & self.ball(p, f, e) & (on < 0))

        paint = lambda q, n: self.tint(q, n, s, ban=(HAIR,))

        def dress(q, n):
            # Round the joint: the tone of the sleeve a little farther down, not what lies inside.
            left = folded(q)
            on = (left - a) @ d
            down = np.maximum(.055 - on, 0)[:, None] * d
            return paint(q + down * np.where(q[:, :1] < 0, [[-1., 1, 1]], [[1., 1, 1]]), n)

        F = along(f - a)
        yield from self.pair("arm", "arm", ((-.13, -.42, -.13), (.13, .13, .13)), upper, s, F, a, colour=dress)
        F = along(h - f)
        yield from self.pair("fore", "fore", ((-.12, -.36, -.12), (.12, .12, .12)), lower, s, F, f, colour=paint)

    def limb(self, name, a, b, size, side=.0, first=0.):
        """sleeve, trouser leg, arm or leg between two joints as one drawn out shape: how far it reaches from the line between them, by the way along it and round it,
        with the creases of the picture evened out. -> f(p) inside or not"""
        key = name, size
        if not hasattr(self, "_limbs"):
            self._limbs = {}
        if key not in self._limbs:
            d, long = unit(b - a), np.linalg.norm(b - a)
            u = unit(np.cross(d, [0, 0, 1.]))
            w = np.cross(d, u)
            t = np.arange(first, long + .005, .01)
            phi = np.arange(48) * np.pi / 24
            r = np.arange(.01, .14, .0025)
            ray = np.cos(phi)[:, None] * u + np.sin(phi)[:, None] * w
            p = a + t[:, None, None, None] * d + r[None, None, :, None] * ray[None, :, None]
            on = (self.field(self.full[size], p.reshape(-1, 3)) > .5) & (p.reshape(-1, 3)[:, 0] > side)
            on = on.reshape(len(t), 48, len(r))
            reach = np.where(on.all(2), len(r), np.argmin(on, 2)) * .0025 + .01
            reach = nd.median_filter(np.pad(np.pad(reach, ((0, 0), (3, 3)), mode="wrap"), ((3, 3), (0, 0)), mode="edge"), 5)[3:-3, 3:-3]
            # A cape or a wide sleeve that hangs from the arm is no arm: it stays with the trunk.
            reach = np.minimum(reach, np.minimum(np.median(reach, 1, keepdims=True) * 1.45 + .008, .085 if name in ("arm", "fore") else 1))
            # Never so thin that large cubes would miss it.
            reach = np.maximum(nd.gaussian_filter(reach, (3.2, 1.8), mode=("nearest", "wrap")), size * .75)
            self._limbs[key] = a, d, u, w, np.pad(reach, ((0, 0), (1, 1)), mode="wrap"), first
        a, d, u, w, reach, first = self._limbs[key]

        def far(p):
            q = p - a
            x, z = q @ u, q @ w
            t, phi = (q @ d - first) / .01, (np.arctan2(z, x) % (2 * np.pi)) * 24 / np.pi + 1
            return np.hypot(x, z), nd.map_coordinates(reach, [t, phi], order=1, mode="nearest")

        def inside(p):
            wide, most = far(p)
            return wide < most
        inside.far = far
        return inside

    def joint_round(self, name, at, d):
        u = unit(np.cross(d, [0, 0, 1.]) if abs(d[2]) < .9 else [1., 0, 0])
        w = np.cross(d, u)
        return (self.girth(at, d, u, .12) + self.girth(at, d, w, .12)) / 2 + .002

    def fingers(self):
        """hands as they close round something: the fingers bent as the motion files have them, then turned into cubes"""
        b, h = self.b, self.fine
        k = b.hand_mesh()
        wrist = self.joint["hand"]
        out, back = b.hand_axes()
        frame = np.stack([np.cross(-out, back), -out, back], 1)
        for shape, source in HANDS.items():
            v = b.bent(self.hands[source])[k["used"]]
            fine = h / 3
            q = (v - wrist) @ frame
            lo = np.floor(q.min(0) / h - 1) * h
            shape3 = tuple((np.ceil((q.max(0) - lo) / h) + 1).astype(int) * 3)
            tri, _, _ = native.hits((q[k["tris"]] - lo) / fine, shape3)
            shell = tri >= 0
            full = shell.copy()
            for y in np.nonzero(shell.any((0, 2)))[0]:
                full[:, y] = nd.binary_fill_holes(nd.binary_closing(np.pad(shell[:, y], 2), np.ones((3, 3), bool))[2:-2, 2:-2] | shell[:, y])
            soft = nd.gaussian_filter(full.astype(np.float32), 1.1)
            where = np.argwhere(shell)
            tree = cKDTree((where + .5) * fine + lo)
            label = k["matter"][tri[shell]]
            limit = .022

            def hand(p, soft=soft, lo=lo):
                g = ((p - wrist) @ frame - lo) / fine - .5
                on = nd.map_coordinates(soft, g.T, order=1) > .42
                y = ((p - wrist) @ frame)[:, 1]
                thick = nd.map_coordinates(nd.uniform_filter(soft, 5), g.T, order=1)
                return on & (y <= limit * .3), on & (y > limit * .3) & (y < .045) & (thick > .93)

            def paint(p, need, tree=tree, label=label):
                q = (p - wrist) @ frame
                return self.paint.hand(self, q, need, tree, label, h, shape)

            yield from self.pair(f"{shape}", "hand", ((-.13, -.24, -.13), (.13, .06, .13)), hand, h, frame, wrist, colour=paint)

    # ─── Legs, shoes, skirts ───

    def legs(self):
        b, s = self.b, self.size
        t, k, f, toe = (self.joint[n] for n in ("thigh", "shin", "foot", "toe"))
        hem = b.hem
        r = self.joint_round("shin", k, np.array([0, 1., 0])) if hem is None or hem > k[1] + .06 else float(np.interp(k[1], b.leg_round[:, 0], b.leg_round[:, 1])) + .006
        side = lambda p: p[:, 0] > 0
        bare = b.leg_round  # what is hidden under a skirt: (y, radius, middle x, z)
        lining = self.paint.lining(b)

        even = self.limb("thigh", t, k, s, .004, .15), self.limb("shin", k, f, s, .004)

        def leg(p):
            """the leg itself: the body, or under a skirt what must be there"""
            y = p[:, 1]
            on = np.where((y < t[1] - .16) & (y > .17), np.where(y > k[1], even[0](p), even[1](p)), self.solid(p, s))
            if hem is not None:
                free = p[:, 1] < hem - (.02 if hem < .2 else .004)
                at = [np.interp(p[:, 1], bare[:, 0], bare[:, c]) for c in (1, 2, 3)]
                inside = (p[:, 0] - at[1]) ** 2 + (p[:, 2] - at[2]) ** 2 < at[0] ** 2
                return np.where(free, on, inside & self.hidden(p, s)) & side(p)
            if b.jacket is not None:
                return on & side(p) & ((p[:, 1] < b.jacket) | (self.field(self.flat, p) > 1.35 * s))
            return on & side(p)

        def thigh(p):
            own = leg(p) & (self.beyond("thigh", p) >= 0) & (p[:, 1] > k[1])
            if hem is not None and s > .04:
                # Under a short skirt large cubes would leave nothing between hip and knee.
                far = np.clip((p - t) @ (k - t) / ((k - t) @ (k - t)), 0, 1)
                own |= (((p - t - far[:, None] * (k - t)) ** 2).sum(1) < .04 ** 2) & (self.beyond("thigh", p) >= 0) & (p[:, 1] > k[1]) & side(p)
            up = self.ball(p, t, .096) & (self.beyond("thigh", p) < 0) & self.hidden(p, s)
            return own, (up | (self.ball(p, k, r) & (p[:, 1] <= k[1]))) & self.leg_inner(p, s, leg)

        shoe = b.shoe
        sole = lambda p: shoe(p) & side(p)

        def shin(p):
            on = leg(p)
            own = on & (p[:, 1] <= k[1]) & ~sole(p)
            return own, self.ball(p, k, r) & (p[:, 1] > k[1]) & self.leg_inner(p, s, leg)

        def paint(q, n):
            out = self.tint(q, n, s, ban=(HAIR, DYE0) if b.jacket is not None else (HAIR,))
            if hem is not None:
                out = np.where(n & (q[:, 1] > hem + .03), lining, out)
            return out.astype(np.uint16)

        yield from self.pair("thigh", "thigh", ((-.02, k[1] - .12, -.2), (.26, t[1] + .13, .2)), thigh, s, np.eye(3), (0, 0, 0), colour=paint)
        yield from self.pair("shin", "shin", ((-.02, 0, -.22), (.3, k[1] + .12, .22)), shin, s, np.eye(3), (0, 0, 0), colour=paint)
        # Shoes stand along the foot, the sole exactly on the floor.
        d = unit((toe - f) * [1, 0, 1])
        F = np.stack([np.cross([0, 1., 0], d), [0, 1., 0], d], 1)
        at = np.array([f[0], 0, f[2]])
        floor = b.floor

        def ankle(p):
            """goes up into the trouser leg"""
            q = p - [f[0], 0, f[2] - .004]
            return (q[:, 0] ** 2 + q[:, 2] ** 2 < .034 ** 2) & (p[:, 1] < .165) & (p[:, 1] > .05) & self.inner(p, s, 1.1)

        def slipper(p):
            """under a gown that sweeps the floor nobody sees more than a tip"""
            q = (p - at) @ F
            long = np.linalg.norm((toe - f) * [1, 0, 1]) + .07
            z = q[:, 2]
            wide = np.interp(z, [-.055, -.03, .04, long - .05, long - .01, long], [.016, .028, .034, .036, .022, .0])
            high = np.interp(z, [-.055, -.02, .05, long - .06, long], [.075, .085, .07, .04, .026])
            return (np.abs(q[:, 0]) < wide) & (p[:, 1] < high) & (p[:, 1] > 0)

        def lower(p):
            if hem is not None and hem < .07:
                return slipper(p)
            # The grid stands on 0; the mesh may lie a few millimetres above or below.
            q = p + [0, floor, 0]
            return self.field(self.full[s], q) > (.42 if s < .04 else .2)

        def foot(p):
            on = lower(p) & sole(p)
            if hem is not None:
                on &= (p[:, 1] < hem - .02) | (hem < .07)
            ahead = self.beyond("toe", p)
            q = p - self.cut["toe"][0]
            roll = (q[:, 1] ** 2 + ahead ** 2 < .03 ** 2)
            return (on & (ahead < 0)), (ankle(p) & ~on) | (roll & (ahead >= 0) & lower(p) & self.inner(p, s, .6))

        def toes(p):
            on = lower(p) & sole(p)
            ahead = self.beyond("toe", p)
            return on & (ahead >= 0), (ahead < 0) & (ahead > -.028) & on & self.inner(p, s, .6)

        dress = lambda q, n: self.paint.shoe(self, q, n, s)
        yield from self.pair("foot", "foot", ((-.1, 0, -.16), (.1, .18, .24)), foot, s, F, at, colour=dress)
        yield from self.pair("toe", "toe", ((-.1, 0, -.02), (.1, .12, .26)), toes, s, F, at, colour=dress)

    def leg_inner(self, p, s, leg):
        """a cube inside the leg on all sides"""
        e = s * .55
        out = np.ones(len(p), bool)
        for d in ((e, 0, 0), (-e, 0, 0), (0, 0, e), (0, 0, -e)):
            out &= leg(p + d)
        return out

    def skirt(self):
        """rings of cloth one under the other; the game bends them round the legs (figure-rig.js) and needs their walls: front, back and half width, above and below"""
        b, s = self.b, self.size
        hem = b.hem if b.hem is not None else b.jacket
        if hem is None:
            return
        t = self.joint["thigh"]
        top = t[1] - .02 if b.hem is not None else t[1] + .005
        n = 1 if b.hem is None else max(2, min(7, int(round((top - hem) / .11))))
        lines = np.linspace(top, hem, n + 1)
        thick = max(1.05 * s, .019)
        hip = lambda p: self.beyond("thigh", folded(p))
        ban = tuple(sorted({HAIR, SKIN, *b.skirt_ban})) if b.hem is not None else tuple({HAIR, SKIN, DYE1, *range(OTHER, OTHER + len(b.colours))} - {b.jacket_matter})
        for i in range(n):
            high, low = lines[i], lines[i + 1]

            def ring(p, high=high, low=low, i=i):
                y = p[:, 1]
                on = self.solid(p, s)
                flat = self.field(self.flat, p)
                under = (y < high) if i else (hip(p) >= 0) & (y < high + .05)
                own = on & (flat < thick + s * .3) & (y > low) & under
                # Up into the ring above, on its inside.
                lap = on & (flat > s * .85) & (flat < thick + s * 1.15) & (y > low) & ~under & (y < high + .055)
                return own, lap

            walls = [round(float(v), 4) for v in (*b.wall(high), *b.wall(low + .006))]
            # What is inside: radius and middle (to the front) of the leg, above and below.
            legs = [round(float(np.interp(y, b.leg_round[:, 0], b.leg_round[:, c])), 4) for y in (high, low) for c in (1, 3)] if b.leg_round is not None else None
            yield self.block(f"skirt{i}", "hips", ((-.4, low - .02, -.42), (.4, high + .12, .42)), ring, s, colour=lambda q, n_: self.paint.tailor(self, q, n_, self.tint(q, n_, s, ban=ban), s), high=round(float(high), 4), under=round(float(low), 4), walls=walls, legs=legs)


def one_cloth(there):
    """a scarf hangs before and behind the shoulders: large cubes must not lose the narrow bridge between both halves"""
    near = np.ones((3, 3, 3), bool)
    for i in range(1, 4):
        size = np.sort(np.bincount(nd.label(there, near)[0].ravel())[1:])
        if len(size) < 2 or size[-2] < size[-1] * .2:
            break
        there = there | nd.binary_closing(np.pad(there, i), near, iterations=i)[i:-i, i:-i, i:-i]
    return there


def tidy_shape(there):
    """no crumbs beside the block and no single holes or pimples on it"""
    if there.sum() < 8:
        return there
    near = nd.convolve(there.astype(np.uint8), nd.generate_binary_structure(3, 1).astype(np.uint8), mode="constant")
    there = (there & (near > 2)) | (~there & (near >= 5))
    label, n = nd.label(there)
    if n > 1:
        size = np.bincount(label.ravel())
        size[0] = 0
        there = np.isin(label, np.nonzero(size > max(6, size.max() * .02))[0])
    return there
