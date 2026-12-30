"""The cutting room: a movement as local turns (n, 80, 4) and places of the hips (n, 3) on the reference figure.

Everything a recording needs before it may be shown: turned to the front, feet nailed down where they stand, soles flat,
ends joined, one part of the body taken from another recording, hands brought to a place.
"""
import numpy as np
from scipy.ndimage import gaussian_filter1d

from rb_rig import INDEX as I
from rb_rig import NAMES, PARENT
from rb_mocap import Take
from rb_retarget import move
from rb_rig import MIRROR, Current
from rb_rot import T, between, exp, frame, inv, log, mul, slerp, steady, to_mat, to_quat, turn, unit

REF = Current()
HZ = 30
SIDE = {"L": 1.0, "R": -1.0}
ARM = lambda s: [I[b + s] for b in ("shoulder", "arm", "fore", "hand")]
LEG = lambda s: [I[b + s] for b in ("thigh", "shin", "foot", "toe")]
SPINE = [I[b] for b in ("spine", "chest", "top", "neck", "head")]
UPPER = SPINE + ARM("L") + ARM("R")
KEPT = [I[b] for b in ("hips", "spine", "chest", "top", "neck", "head", "shoulderL", "armL", "foreL", "handL", "shoulderR", "armR", "foreR", "handR",
                       "thighL", "shinL", "footL", "toeL", "thighR", "shinR", "footR", "toeR")]
EASE = lambda x: (lambda t: t * t * t * (t * (t * 6 - 15) + 10))(np.clip(x, 0, 1))
_takes = {}


def take(name):
    if name not in _takes:
        if len(_takes) > 6:
            _takes.pop(next(iter(_takes)))
        _takes[name] = Take(name)
    return _takes[name]


class Clip:
    def __init__(self, q, root, hz=HZ):
        self.q, self.root, self.hz = steady(np.array(q, float)), np.array(root, float), hz
        self.info = {}

    @property
    def n(self):
        return len(self.q)

    def copy(self):
        c = Clip(self.q, self.root, self.hz)
        c.info = dict(self.info)
        return c

    def world(self):
        return REF.fk(to_mat(self.q), self.root)

    def at(self, bone):
        return self.world()[1][:, I[bone]]

    def set_world(self, G):
        self.q = steady(to_quat(REF.local(G)))

    # ---- cutting -----------------------------------------------------------------------------------------------
    def cut(self, a, b):
        i, j = int(round(a * self.hz)), int(round(b * self.hz)) + 1
        c = Clip(self.q[i:j], self.root[i:j], self.hz)
        c.info = dict(self.info)
        return c

    def speed(self, k):
        """k times as fast."""
        t = np.arange(0, self.n - 1 + 1e-6, k)
        f = np.minimum(np.floor(t).astype(int), self.n - 2)
        w = t - f
        return Clip(slerp(self.q[f], self.q[f + 1], np.broadcast_to(w[:, None], (len(f), self.q.shape[1]))), self.root[f] + (self.root[f + 1] - self.root[f]) * w[:, None], self.hz)

    def smooth(self, frames, bones=None):
        """Quieter: a soft window over some frames."""
        idx = range(self.q.shape[1]) if bones is None else [I[b] if isinstance(b, str) else b for b in bones]
        for b in idx:
            self.q[:, b] = unit(gaussian_filter1d(self.q[:, b], frames, axis=0, mode="nearest"))
        if bones is None:
            self.root = gaussian_filter1d(self.root, frames, axis=0, mode="nearest")
        return self

    def yaw(self, a):
        """The whole figure turned by a radians (one number or one a frame)."""
        r = turn([0, 1, 0], np.broadcast_to(np.asarray(a, float), (self.n,)))
        self.q[:, 0] = mul(r, self.q[:, 0])
        self.root = np.einsum("nij,nj->ni", to_mat(r), self.root)
        self.q = steady(self.q)
        return self

    def heading(self):
        z = to_mat(self.q[:, 0])[:, :, 2]
        return np.unwrap(np.arctan2(z[:, 0], z[:, 2]))

    def front(self, how="mean"):
        """Turn it so that it looks to the front, and stand it on the middle."""
        h = self.heading()
        self.yaw(-(h.mean() if how == "mean" else h[0] if how == "first" else how))
        self.root[:, [0, 2]] -= self.root[:, [0, 2]].mean(0)
        return self

    def steady_heading(self, keep=0.25, sigma=1.0):
        """Take slow turning on the spot out of a long take, keep the small play."""
        h = self.heading()
        slow = gaussian_filter1d(h - h.mean(), sigma * self.hz, mode="nearest")
        return self.yaw(-slow * (1 - keep))

    def mirror(self):
        q = self.q[:, MIRROR] * [1, -1, -1, 1]
        c = Clip(q, self.root * [-1, 1, 1], self.hz)
        c.info = dict(self.info)
        return c

    def posture(self, chest=None, head=None, lean=None):
        """Mean pitch (degrees, forward is plus) of hips, chest and head, brought to what a figure at ease has."""
        for bone, want, spine in (("hips", lean, ("hips",)), ("top", chest, ("spine", "chest", "top")), ("head", head, ("neck", "head"))):
            if want is None:
                continue
            z = self.world()[0][:, I[bone], :, 2]
            d = np.radians(want) - np.median(np.arctan2(-z[:, 1], np.hypot(z[:, 0], z[:, 2])))
            for b in spine:
                i = I[b]
                self.q[:, i] = mul(self.q[:, i], turn([1, 0, 0], np.full(self.n, d / len(spine))))
        return self

    def level_head(self, pitch=0.0, k=1.0):
        """Face to the front on the mean: takes a tilt or a turn of the whole take out of neck and head."""
        G = self.world()[0]
        m = unit(steady(to_quat(G[:, I["head"]])).mean(0))
        base = to_mat(unit(steady(to_quat(G[:, I["top"]])).mean(0)))
        z = base[:, 2]
        want = to_quat(to_mat(turn([0, 1, 0], np.arctan2(z[0], z[2]))) @ to_mat(turn([1, 0, 0], np.radians(pitch))))
        d = exp(log(mul(want, inv(m))) * k)  # in the world
        n = np.broadcast_to(exp(log(d) * 0.5), (self.n, 4))
        G = G.copy()
        G[:, I["neck"]] = to_mat(n) @ G[:, I["neck"]]
        G[:, I["head"]] = to_mat(np.broadcast_to(d, (self.n, 4))) @ G[:, I["head"]]
        for b in ("eyeL", "eyeR"):
            G[:, I[b]] = G[:, I["head"]]
        self.set_world(G)
        return self

    def tall(self, knee=9, share=25):
        """Recordings stand with soft knees because their legs were measured on the suit. Lift the hips until the straighter leg is
        `knee` degrees bent (at the given percentile of the time), feet where they are."""
        for _ in range(4):
            G, P = self.world()
            d = []
            want = REF.len("thighL", "shinL") ** 2 + REF.len("shinL", "footL") ** 2 + 2 * REF.len("thighL", "shinL") * REF.len("shinL", "footL") * np.cos(np.radians(knee))
            for s in "LR":
                v = P[:, I["thigh" + s]] - P[:, I["foot" + s]]
                d.append(np.sqrt(np.maximum(want - v[:, 0] ** 2 - v[:, 2] ** 2, 0.01)) - v[:, 1])
            up = np.percentile(np.minimum(*d), share)
            f = self.feet()
            self.root[:, 1] += up
            self._legs(f)
            if abs(up) < 0.001:
                break
        return self

    # ---- layers ------------------------------------------------------------------------------------------------
    def wear(self, other, bones, world=0.0):
        """Take some bones from another movement (repeated or cut to this length). world: how far the chest keeps the
        direction it had in the other recording rather than follow these hips."""
        n = self.n
        k = np.arange(n) % other.n if other.n < n else np.arange(n)
        idx = [I[b] if isinstance(b, str) else b for b in bones]
        self.q[:, idx] = other.q[k][:, idx]
        if world and I["spine"] in idx:
            d = mul(inv(self.q[:, 0]), other.q[k][:, 0])
            self.q[:, I["spine"]] = mul(exp(log(d) * world), self.q[:, I["spine"]])
        self.q = steady(self.q)
        return self

    def add(self, bone, axis, angle):
        """A turn on top, about an axis of the figure as the bone's parent sees it. angle: number or one a frame, radians."""
        i = I[bone]
        self.q[:, i] = mul(turn(axis, np.broadcast_to(np.asarray(angle, float), (self.n,))), self.q[:, i])
        return self

    def ease(self, bone, k, to=None):
        """Less of a turn: k of what it differs from its own mean (or from `to`)."""
        i = I[bone]
        q = steady(self.q[:, i])
        m = unit(q.mean(0)) if to is None else np.asarray(to, float)
        self.q[:, i] = mul(np.broadcast_to(m, q.shape), exp(log(mul(inv(m), q)) * k))
        return self

    # ---- feet --------------------------------------------------------------------------------------------------
    def plant(self, fast=0.16, high=0.035, travel=(0, 0, 0), min_s=0.12, flat=True, floor=None, stand=False):
        """Find when heel and ball of each foot carry weight, hold them still and level there, and bend the legs to suit.
        travel: speed of the ground under the figure (m/s), for walks in place. stand: both feet never leave their place."""
        if self.info.get("loop") and not self.info.get("tiled"):
            n = self.n  # a loop has no ends: do it on three rounds and keep the middle one
            c = Clip(np.tile(self.q, (3, 1, 1)), np.tile(self.root, (3, 1)), self.hz)
            c.info = {"tiled": True, "loop": True}
            c.plant(fast, high, travel, min_s, flat, floor, stand)
            self.q, self.root = steady(c.q[n:2 * n]), c.root[n:2 * n]
            self.info["down"] = {s: c.info["down"][s][n:2 * n] for s in "LR"}
            return self
        G, P = self.world()
        n, hz = self.n, self.hz
        belt = np.outer(np.arange(n) / hz, travel)
        J = REF.J
        out, info = {}, {}
        ground = []
        for s in "LR":
            f, t = I["foot" + s], I["toe" + s]
            heel_r = np.array([0, -J[f, 1], -0.045])
            ball_r = np.array([J[t, 0] - J[f, 0], -J[f, 1], J[t, 2] - J[f, 2]])
            heel, ball = P[:, f] + G[:, f] @ heel_r + belt, P[:, f] + G[:, f] @ ball_r + belt
            ground.append(np.minimum(heel[:, 1], ball[:, 1]))
            out[s] = [heel_r, ball_r, heel, ball]
        low = np.percentile(np.minimum(*ground), 12) if floor is None else floor
        for s in "LR":
            f, t = I["foot" + s], I["toe" + s]
            heel_r, ball_r, heel, ball = out[s]

            def down(p):
                v = np.linalg.norm(np.gradient(gaussian_filter1d(p, 1.2, axis=0, mode="nearest"), axis=0) * hz, axis=1)
                return runs((v < fast) & (p[:, 1] - low < high), int(min_s * hz), 3)
            on_heel, on_ball = (np.ones(n, bool), np.ones(n, bool)) if stand else (down(heel), down(ball))
            level = on_heel & on_ball
            # 1. the sole: level where it all stands
            R = G[:, f]
            z = R[:, :, 2]
            y = np.arctan2(z[:, 0], z[:, 2])
            want = to_mat(turn([0, 1, 0], y))
            fix = log(to_quat(want @ T(R)))
            if flat:
                R = to_mat(exp(spread(fix, level, self.hz))) @ R
            # while the ball alone carries, it may pitch but not roll
            z = R[:, :, 2]
            y = np.arctan2(z[:, 0], z[:, 2])
            # hold the heading of a standing foot still
            hold = piecewise(y, on_ball | on_heel)
            R = to_mat(turn([0, 1, 0], spread((hold - y)[:, None], on_ball | on_heel, hz)[:, 0])) @ R
            # 2. the place: ball first, heel where only the heel touches
            a = P[:, f] + belt
            pball, pheel = a + R @ ball_r, a + R @ heel_r
            off = np.zeros((n, 3))
            state = np.where(on_ball, 1, np.where(on_heel, 2, 0))
            spot = kind = None
            for i in range(n):
                if state[i] == 0:
                    spot = None
                    continue
                if spot is None or state[i] != kind:
                    kind = state[i]
                    run = i
                    while run < n and state[run] == kind:
                        run += 1
                    p = pball if kind == 1 else pheel
                    if spot is None:
                        spot = p[i:run].mean(0)
                        spot[1] = 0
                    else:  # from heel to ball: go on from where the foot is now
                        spot = p[i] + off[i - 1]
                        spot[1] = 0
                off[i] = spot - (pball if kind == 1 else pheel)[i]
            off = spread(off, state > 0, hz)
            ankle = a + off
            # never through the floor, and clear of it while the foot swings
            free = np.zeros(n)
            i = 0
            while i < n:
                j = i
                while j < n and (state[j] > 0) == (state[i] > 0):
                    j += 1
                if state[i] == 0 and j - i > 3:
                    free[i:j] = 0.016 * np.sin(np.pi * np.clip((np.arange(j - i) + 1) / (j - i + 1), 0, 1)) ** 0.5
                i = j
            up = np.zeros(n)
            for r in (heel_r, ball_r):
                up = np.maximum(up, free - (ankle + R @ r)[:, 1])
            soft = np.maximum(gaussian_filter1d(up, 1.5, mode="nearest"), up)
            ankle[:, 1] += np.where(state == 0, soft, up)
            info[s] = (ankle - belt, R, on_heel, on_ball)
        self.info["down"] = {s: info[s][2] | info[s][3] for s in "LR"}
        self._legs({s: (info[s][0], info[s][1]) for s in "LR"}, {s: info[s][3] & ~info[s][2] for s in "LR"})
        return self

    def upright(self, side=6.0, pitch=(-9.0, 11.0), back_side=5.0, back=(-7.0, 5.0), hips=None):
        """A straight back and a head that sits straight on it: how far a recording leans, bows, tilts and nods is kept only as far as
        given (degrees), softly; turning stays. Hips and back first (None leaves them), then the head."""
        if hips is not None:
            feet = self.feet()
            self._straight("hips", (("hips", 1),), 9, hips)
            self._legs(feet)
        if back is not None:
            self._straight("top", (("spine", .35), ("chest", .7), ("top", 1)), back_side, back)
        return self._straight("head", (("neck", .55), ("head", 1)), side, pitch)

    def _straight(self, bone, shares, side, pitch):
        G = self.world()[0]
        B = G[:, I[bone]]
        z = B[:, :, 2]
        flat = to_mat(turn([0, 1, 0], np.arctan2(z[:, 0], z[:, 2])))
        local = np.einsum("nji,njk->nik", flat, B)
        p = np.arctan2(-local[:, 1, 2], np.hypot(local[:, 0, 2], local[:, 2, 2]))
        r = np.arctan2(local[:, 1, 0], local[:, 1, 1])  # up on the left = plus
        soft = lambda x, m: m * np.tanh(x / m)
        a, b = np.radians(pitch)
        mid = (a + b) / 2
        want = to_quat(flat @ to_mat(mul(turn([1, 0, 0], mid + soft(p - mid, (b - a) / 2)), turn([0, 0, 1], soft(r, np.radians(side))))))
        d = gaussian_filter1d(log(mul(want, inv(to_quat(B)))), 1.5, axis=0, mode="wrap" if self.info.get("loop") else "nearest")
        # what is above keeps its own turn in the world only if it is not carried along: arms and head go with the back
        old = [I[b] for b, _ in shares]
        new = {i: to_mat(exp(d * k)) @ G[:, i] for i, (_, k) in zip(old, shares)}
        parent = to_mat(self.q)
        up = G[:, PARENT[old[0]]] if PARENT[old[0]] >= 0 else np.broadcast_to(np.eye(3), (self.n, 3, 3))
        for i in old:
            parent[:, i] = np.einsum("nji,njk->nik", up, new[i])
            up = new[i]
        self.q = steady(to_quat(parent))
        return self

    def on_spot(self, side=0.055, way=0.04):
        """The hips over the feet: no further from the middle than given, softly. The feet stay where they are; then the whole goes
        to the middle of the figure's space."""
        f = self.feet()
        m = np.median((f["L"][0] + f["R"][0]) / 2, 0)
        x = self.root[:, 0] - m[0]
        z = self.root[:, 2] - np.median(self.root[:, 2])
        self.root[:, 2] += way * np.tanh(z / way) - z
        self.root[:, 0] = m[0] + side * np.tanh(x / side)
        self._legs(f)
        self.root[:, [0, 2]] -= [m[0], np.median(self.root[:, 2])]
        return self

    def _legs(self, feet, tiptoe=None, knees=None):
        """Bend hips and knees so that the ankles are where they should be; the hips come down if a leg is too short.
        knees: {side: direction} where a knee has to point, else it keeps the side of the leg it was on (never backwards)."""
        G, P = self.world()
        top = REF.leg * 0.9985
        # how far the hips have to come down
        sink = np.zeros(self.n)
        for s in "LR":
            h, a = P[:, I["thigh" + s]], feet[s][0]
            flat = np.linalg.norm((h - a)[:, [0, 2]], axis=1)
            sink = np.maximum(sink, h[:, 1] - a[:, 1] - np.sqrt(np.maximum(top * top - flat * flat, 0.01)))
        if sink.max() > 0:
            ends = "wrap" if self.info.get("loop") and not self.info.get("tiled") else "nearest"
            s = np.maximum(gaussian_filter1d(sink, 2.5, mode=ends), sink)
            s = np.maximum(gaussian_filter1d(s, 1.5, mode=ends), sink)
            self.root[:, 1] -= s
            P[..., 1] -= s[:, None]
        for s in "LR":
            hip, knee = I["thigh" + s], I["shin" + s]
            a = feet[s][0]
            d = unit(a - P[:, hip])
            if knees:
                e = np.broadcast_to(np.asarray(knees[s], float), d.shape)
            else:
                e = np.cross(d, G[:, hip] @ REF.F["thigh" + s][:, 2])
            e = unit(e - (e * d).sum(1, keepdims=True) * d)
            Gt, Gs = bend(P[:, hip], a, REF.len("thigh" + s, "shin" + s), REF.len("shin" + s, "foot" + s), G[:, hip], G[:, knee],
                          REF.dir("thigh" + s, "shin" + s), REF.dir("shin" + s, "foot" + s), REF.F["thigh" + s], REF.F["shin" + s], elbow=e)
            G[:, hip], G[:, knee] = Gt, Gs
            G[:, I["foot" + s]] = feet[s][1]
            toe = feet[s][1].copy()
            if tiptoe is not None:
                # the toes stay on the floor while the heel is up
                z = toe[:, :, 2]
                w = np.clip(-z[:, 1] / 0.12, 0, 1) * gaussian_filter1d(tiptoe[s].astype(float), 1.5, mode="nearest")
                level = to_mat(turn([0, 1, 0], np.arctan2(z[:, 0], z[:, 2])))
                toe = to_mat(slerp(to_quat(toe), to_quat(level), w))
            G[:, I["toe" + s]] = toe
        self.set_world(G)

    def feet(self):
        G, P = self.world()
        return {s: (P[:, I["foot" + s]].copy(), G[:, I["foot" + s]].copy()) for s in "LR"}

    # ---- hands -------------------------------------------------------------------------------------------------
    def reach(self, s, target, w=1.0, pole=None, hand=None, hw=None):
        """Bring the wrist of side s to target (n, 3) in the figure's space, by w (0..1, one a frame). pole: direction the elbow
        points to (else as it was). hand: world turn (n, 3, 3) of the hand (else it keeps its turn against the lower arm)."""
        G, P = self.world()
        n = self.n
        a, f, h = I["arm" + s], I["fore" + s], I["hand" + s]
        w = np.broadcast_to(np.asarray(w, float), (n,))
        goal = P[:, h] + (np.broadcast_to(target, (n, 3)) - P[:, h]) * w[:, None]
        Ga = G[:, a]
        if pole is not None:
            # turn the bend of the elbow toward the pole, by w
            d = unit(goal - P[:, a])
            p = np.broadcast_to(np.asarray(pole, float), (n, 3))
            e = P[:, f] - P[:, a]
            e = unit(e - (e * d).sum(1, keepdims=True) * d)
            p = unit(p - (p * d).sum(1, keepdims=True) * d)
            e = unit(e * (1 - w[:, None]) + p * w[:, None])
        else:
            e = None
        la, lf = REF.len("arm" + s, "fore" + s), REF.len("fore" + s, "hand" + s)
        G2, G3 = bend(P[:, a], goal, la, lf, G[:, a], G[:, f], REF.dir("arm" + s, "fore" + s), REF.dir("fore" + s, "hand" + s), REF.F["arm" + s], REF.F["fore" + s], elbow=e)
        old = T(G[:, f]) @ G[:, h]
        G[:, a], G[:, f] = G2, G3
        H = G3 @ old
        if hand is not None:
            hw = w if hw is None else np.broadcast_to(np.asarray(hw, float), (n,))
            H = to_mat(slerp(to_quat(H), to_quat(np.broadcast_to(hand, (n, 3, 3))), hw))
        G[:, h] = H
        for b in range(h + 1, len(NAMES)):
            if NAMES[b][-1] == s and NAMES[b][:-2] in ("thumb", "index", "middle", "ring", "little"):
                G[:, b] = H
        for b in ("armTwist" + s, "foreTwist" + s):
            G[:, I[b]] = G[:, PARENT[I[b]]]
        self.set_world(G)
        return self

    # ---- ends --------------------------------------------------------------------------------------------------
    def loop(self, a=None, b=None, window=0.7, drift=True):
        """Join the end to the beginning. With a and b (seconds, ranges) the best pair of frames is looked for first."""
        c = self
        if a is not None:
            i, j = best_loop(c, a, b)
            c = c.cut(i / c.hz, j / c.hz)
        n = c.n - 1  # the last frame is the first one again
        dq = log(mul(inv(c.q[n]), c.q[0]))  # what is missing at the end
        dr = c.root[0] - c.root[n]
        vq = log(mul(inv(c.q[0]), c.q[1])) - log(mul(inv(c.q[n - 1]), c.q[n]))
        k = int(window * c.hz)
        k = min(k, n // 2)
        t = np.arange(n + 1)
        # half of the difference is taken in at the end, half given back at the beginning
        up = EASE((t - (n - k)) / k) * 0.5
        dn = -(1 - EASE(t / k)) * 0.5
        w = up + dn
        q = mul(c.q, exp(dq[None] * w[:, None, None]))
        r = c.root + dr[None] * w[:, None]
        out = Clip(q[:n], r[:n], c.hz)
        out.info = dict(c.info)
        for k2, v in list(out.info.items()):
            if k2 == "down":
                out.info["down"] = {s: v[s][:n] for s in v}
        out.info["loop"] = True
        # a last soft pass over the joint itself
        m = 3
        qq = np.concatenate([out.q[-8:], out.q, out.q[:8]])
        qq = steady(qq)
        g = unit(gaussian_filter1d(qq, 1.3, axis=0))[8:-8]
        ww = np.maximum(np.clip(1 - np.arange(n) / 6, 0, 1), np.clip(1 - (n - 1 - np.arange(n)) / 6, 0, 1))
        out.q = slerp(out.q, near(g, out.q), np.broadcast_to(ww[:, None], out.q.shape[:2]))
        rr = np.concatenate([out.root[-8:], out.root, out.root[:8]])
        out.root = out.root + (gaussian_filter1d(rr, 1.3, axis=0)[8:-8] - out.root) * ww[:, None]
        return out


def near(a, b):
    return np.where((a * b).sum(-1, keepdims=True) < 0, -a, a)


def join(a, b, over=0.4):
    """One movement after the other, faded into each other."""
    k = int(over * a.hz)
    w = EASE(np.arange(1, k + 1) / (k + 1))
    q = slerp(a.q[-k:], near(b.q[:k], a.q[-k:]), np.broadcast_to(w[:, None], (k, a.q.shape[1])))
    r = a.root[-k:] + (b.root[:k] - a.root[-k:]) * w[:, None]
    return Clip(np.concatenate([a.q[:-k], q, b.q[k:]]), np.concatenate([a.root[:-k], r, b.root[k:]]), a.hz)


def runs(on, least, gap):
    """Tidy a yes/no curve: close short gaps, drop short pieces."""
    on = np.array(on, bool)
    for want, size in ((False, gap), (True, least)):
        i = 0
        while i < len(on):
            j = i
            while j < len(on) and on[j] == on[i]:
                j += 1
            if on[i] == want and j - i < size and i > 0 and j < len(on):
                on[i:j] = not want
            i = j
    return on


def spread(x, on, hz, soft=0.12):
    """Values known only where `on`: between them it goes over softly from the last to the next."""
    n = len(x)
    if not on.any():
        return np.zeros_like(x)
    k = np.flatnonzero(on)
    out = np.empty_like(x, dtype=float)
    out[k] = x[k]
    out[:k[0]] = x[k[0]]
    out[k[-1]:] = x[k[-1]]
    for a, b in zip(k[:-1], k[1:]):
        if b - a > 1:
            w = EASE(np.arange(1, b - a) / (b - a))
            out[a + 1:b] = x[a] + (x[b] - x[a]) * w[:, None]
    return out


def piecewise(x, on):
    """The mean of x over every run of `on`."""
    out = np.array(x, float)
    i = 0
    while i < len(on):
        j = i
        while j < len(on) and on[j] == on[i]:
            j += 1
        if on[i]:
            out[i:j] = np.median(x[i:j])
        i = j
    return out


def bend(p, goal, l1, l2, G1, G2, d1, d2, F1, F2, elbow=None):
    """Two bones from p to goal. Keeps the side the joint pointed to; returns world turns of both bones."""
    v = goal - p
    L = np.clip(np.linalg.norm(v, axis=1, keepdims=True), abs(l1 - l2) + 0.02, l1 + l2 - 1e-4)
    d = unit(v)
    if elbow is None:
        # the joint is on the side the bend axis says: axis h, joint lies along h x d ... from the old pose
        h = G1 @ F1[:, 2]
        e = np.cross(h, d)
        # knees point forward (h = +x): e = h x d; for the elbow h = a x b, so the joint lies against the bend
        e = unit(e - (e * d).sum(1, keepdims=True) * d)
        a, b = G1 @ d1, G2 @ d2
        m = a * l1
        old = m - (m * d).sum(1, keepdims=True) * d
        s = np.linalg.norm(old, axis=1, keepdims=True)
        side = np.sign((e * old).sum(1, keepdims=True))
        side[side == 0] = 1
        # where the limb is nearly straight only the axis can be trusted
        e = e * np.where(s > 0.01, 1, 1)
        if np.median((e * old).sum(1)) < 0:
            e = -e
    else:
        e = elbow
    c = np.clip((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1)
    a = d * c + e * np.sqrt(1 - c * c)
    b = unit(d * L - a * l1)
    h = np.cross(a, b)
    straight = np.linalg.norm(h, axis=1, keepdims=True)
    axis = np.cross(e, d)  # the bend axis: from the first bone to the second
    axis = np.where((axis * h).sum(1, keepdims=True) < 0, -axis, axis)
    axis = unit(axis)
    return frame(a, axis) @ T(F1), frame(b, axis) @ T(F2)


def feature(c):
    G, P = c.world()
    idx = [I[b] for b in ("head", "handL", "handR", "foreL", "foreR", "footL", "footR", "shinL", "shinR", "top", "hips")]
    p = P[:, idx].copy()
    p = p.reshape(len(p), -1)
    v = np.gradient(p, axis=0) * c.hz
    return np.concatenate([p, v * 0.25], 1)


def best_loop(c, a, b):
    """a, b: (from, to) in seconds for the first and the last frame."""
    f = feature(c)
    A = np.arange(int(a[0] * c.hz), min(int(a[1] * c.hz) + 1, c.n - 2))
    B = np.arange(int(b[0] * c.hz), min(int(b[1] * c.hz) + 1, c.n - 1))
    d = ((f[A][:, None] - f[B][None]) ** 2).sum(-1)
    i, j = np.unravel_index(d.argmin(), d.shape)
    c.info["join"] = float(np.sqrt(d.min()))
    return int(A[i]), int(B[j])


def record(name, a=0.0, b=None, cut=7.0, front=None):
    """A piece of a recording on the reference figure, looking to the front."""
    q, r, k = move(take(name), REF, a, b, HZ, cut)
    c = Clip(q, r)
    c.info["from"] = [name, a, b]
    return c.front() if front is None else c.front(front)


def walk(name, a=0.0, b=None, cut=8.0, sym=0.5, knee=8, head=0, chest=3, swing=1.0, fast=0.35, mirror=False, k=None):
    """One round of a walk, in place, beginning as the left heel comes down. Speed in info["speed"], metres a second."""
    c = record(name, a, b, cut)
    v = c.root[-1] - c.root[0]
    c.yaw(-np.arctan2(v[0], v[2]))
    if mirror:
        c = c.mirror()
    c.root[:, 0] -= np.polyval(np.polyfit(np.arange(c.n), c.root[:, 0], 1), np.arange(c.n))
    c.posture(chest=chest).level_head(head)
    c.plant(fast=fast, high=0.05, min_s=0.07)
    # one round: from the left foot's furthest reach in front to the next
    P = c.world()[1]
    f = P[:, I["footL"], 2] - P[:, I["footR"], 2]
    top = [i for i in range(1, c.n) if f[i - 1] < 0 <= f[i]]
    best = None
    F = feature(c)
    F[:, 2::3][:, :11] -= c.root[:, 2:3]
    for i, j in zip(top[:-1], top[1:]):
        if np.ptp(f[i:j]) < 0.8 * np.ptp(f):
            continue
        d = np.abs(F[i] - F[j]).sum()
        if k is None and (best is None or d < best[0]) or k == top.index(i):
            best = (d, i, j)
    _, i, j = best
    c = Clip(c.q[i:j + 1], c.root[i:j + 1])
    n = c.n - 1
    c.info = {"from": [name, a, b]}
    speed = (c.root[-1, 2] - c.root[0, 2]) / (n / c.hz)
    t = np.arange(n + 1) / n
    c.root[:, 2] -= speed * np.arange(n + 1) / c.hz
    # what the round does not close is given back evenly over the whole of it
    dq = log(mul(inv(c.q[n]), c.q[0]))
    c.q = mul(c.q, exp(dq[None] * (t - 0.5)[:, None, None]))
    c.root = c.root + (c.root[0] - c.root[n])[None] * (t - 0.5)[:, None]
    c = Clip(c.q[:n], c.root[:n])
    if sym:
        o = c.mirror()
        s = np.arange(n) + n / 2
        i0 = np.floor(s).astype(int)
        w = np.broadcast_to((s - i0)[:, None], (n, c.q.shape[1]))
        q = slerp(o.q[i0 % n], near(o.q[(i0 + 1) % n], o.q[i0 % n]), w)
        r = o.root[i0 % n] + (o.root[(i0 + 1) % n] - o.root[i0 % n]) * w[:, :1]
        c = Clip(slerp(c.q, near(q, c.q), np.full(c.q.shape[:2], sym)), c.root + (r - c.root) * sym)
    P = c.world()[1]
    first = int(np.argmax(P[:, I["footL"], 2] - P[:, I["footR"], 2]))
    c = Clip(np.roll(c.q, -first, 0), np.roll(c.root, -first, 0))
    c.root[:, [0, 2]] -= c.root[:, [0, 2]].mean(0)
    if swing != 1:
        for s_ in "LR":
            for b_ in ("arm", "fore"):
                c.ease(b_ + s_, swing)
    c.info = {"from": [name, a, b], "loop": True, "speed": speed}
    c.plant(fast=fast, high=0.03, travel=(0, 0, speed), min_s=0.07)
    c.tall(knee, 20)
    c.plant(fast=fast, high=0.03, travel=(0, 0, speed), min_s=0.07)
    return c
