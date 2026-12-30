"""Movements of the Rocketbox library, as rb_read.py wrote them down, on our skeleton: turns against the common stance.

RB_RAW: the folder of numbers. The library has one set for men and one for women; `REF.use("f")` chooses.
"""
import os

import numpy as np
from scipy.ndimage import gaussian_filter1d

import rb_rig
from rb_rig import INDEX as I
from rb_rot import T, exp, inv, log, mul, steady, to_mat, to_quat
from rb_work import HZ, REF, Clip

RAW = os.environ.get("RB_RAW", "")
FACE = [I[n] for n, _ in rb_rig.FACE]
TWIST = [I[b + s] for b in ("armTwist", "foreTwist") for s in "LR"]


def exists(name):
    return os.path.exists(f"{RAW}/{REF.kind}_{name}.npz")


def world(name):
    d = np.load(f"{RAW}/{REF.kind}_{name}.npz")
    G = np.einsum("nbij,bkj->nbik", rb_rig.mat(rb_rig.pick(d["names"], d["G"])), rb_rig.REST)
    return G, rb_rig.pick(d["names"], d["P"]).astype(float)


def lib(name, a=0.0, b=None, spot="feet"):
    """A whole movement (they begin and end in the same stance, so all of them join) or a piece of it. spot: what stands over
    the middle of the figure's space, feet or hips."""
    G, P = world(name)
    for i in FACE + TWIST:
        G[:, i] = G[:, rb_rig.PARENT[i]]
    i, j = int(round(a * HZ)), len(G) if b is None else int(round(b * HZ)) + 1
    c = Clip(to_quat(REF.local(G[i:j])), P[i:j, 0])
    c.info = {"from": [name, a, b], "own": True}
    m = np.median((P[i:j, I["footL"]] + P[i:j, I["footR"]]) / 2, 0)
    c.root[:, 0] -= m[0] if spot == "feet" else np.median(c.root[:, 0])
    c.root[:, 2] -= np.median(c.root[:, 2])
    if b is None and a == 0 and np.abs(log(mul(inv(c.q[0]), c.q[-1]))).max() < 0.05:
        c = close(c)
    return c


def settled(c, name=""):
    """Somebody who stands and talks: feet that do not move at all, hips that stay over them, a head that tilts no further than people
    do. Where the recording shuffled a little the legs give way; a real step is reported, such a piece should not be used."""
    c.on_spot(side=.085, way=.06)._straight("head", (("neck", .55), ("head", 1)), 15.0, (-16.0, 24.0))
    if REF.kind == "m":  # his arms were recorded held away from the body; where they only hang they may hang closer
        P = c.world()[1]
        for s, m in (("L", 1), ("R", -1)):
            low = P[:, I["hand" + s], 1] - P[:, 0, 1]
            w = gaussian_filter1d(np.clip((.06 - low) / .1, 0, 1), 5, mode="wrap" if c.info.get("loop") else "nearest")
            c.add("arm" + s, [0, 0, 1], -m * .06 * w)
    P = c.world()[1]
    moved = max(float(np.percentile(np.linalg.norm(P[:, I["foot" + s]] - np.median(P[:, I["foot" + s]], 0), axis=1), 99)) for s in "LR")
    if moved > .05:
        print(f"{name}: a foot goes {moved * 100:.0f} cm")
    feet = {}
    for s in "LR":
        p, R = c.feet()[s]
        q = steady(to_quat(R))
        m = q.mean(0)
        m /= np.linalg.norm(m)
        feet[s] = (np.broadcast_to(np.median(p, 0), p.shape).copy(), np.broadcast_to(to_mat(m), R.shape).copy())
        feet[s][0][:, 1] = REF.J[I["foot" + s], 1]
    c._legs(feet)
    return c


def close(c):
    """The last frame is the first one again: drop it, and spread what little is missing over the last half second."""
    n = c.n - 1
    k = min(15, n // 3)
    w = np.clip((np.arange(n + 1) - (n - k)) / k, 0, 1)
    w = w * w * (3 - 2 * w)
    q = mul(c.q, exp(log(mul(inv(c.q[n]), c.q[0]))[None] * w[:, None, None]))
    r = c.root + (c.root[0] - c.root[n])[None] * w[:, None]
    out = Clip(q[:n], r[:n], c.hz)
    out.info = {**c.info, "loop": True}
    return out


def gait(name, sym=0.0):
    """One round of a walk or a run on the spot, beginning as the left foot is furthest in front. Speed in info["speed"]."""
    G, P = world(name)
    for i in FACE + TWIST:
        G[:, i] = G[:, rb_rig.PARENT[i]]
    c = Clip(to_quat(REF.local(G)), P[:, 0])
    way = c.root[-1] - c.root[0]
    c.yaw(-np.arctan2(way[0], way[2]))
    n = c.n - 1
    speed = float(np.hypot(way[0], way[2]) / (n / HZ))
    c.root[:, 2] -= speed * np.arange(n + 1) / HZ
    c.info = {"from": [name], "own": True}
    c = close(c)
    c.root[:, [0, 2]] -= c.root[:, [0, 2]].mean(0)
    P = c.world()[1]
    first = int(np.argmax(P[:, I["footL"], 2] - P[:, I["footR"], 2]))
    c.q, c.root = steady(np.roll(c.q, -first, 0)), np.roll(c.root, -first, 0)
    c.info["speed"] = speed
    return c


def quiet(name, seconds, still=1.0, seed=0):
    """A calm piece of a standing or sitting movement, made to last `seconds` and to join: ground for work done by hand."""
    whole = lib(name, spot="hips" if name.startswith("sit") else "feet")
    n = int(round(seconds * HZ))
    G, P = whole.world()
    if whole.n < n + 20:  # short: there and back
        from rb_keyed import lasting
        c = lasting(whole, seconds, .5, seed)
    else:
        hands = np.maximum(P[:, I["handL"], 1], P[:, I["handR"], 1])
        busy = np.convolve(np.clip(hands - hands[0] - .04, 0, 1), np.ones(n) / n, "valid")
        step = np.arange(0, whole.n - n - 1, 3)
        e = np.array([np.abs(log(mul(inv(whole.q[i]), whole.q[i + n]))).sum() + 4 * np.abs(whole.root[i] - whole.root[i + n]).sum() for i in step]) + 40 * busy[step]
        i = int(step[e.argmin()])
        c = whole.cut(i / HZ, (i + n) / HZ).loop()
    c.info = {"loop": True, "from": [name]}
    if still < 1:
        for b in ("neck", "head"):
            c.ease(b, still)
    return c
