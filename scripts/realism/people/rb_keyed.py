"""Movements by hand on top of recorded ones: where a wrist is, which way the fingers and the back of the hand look, when.

The body underneath stays a recording (it breathes, shifts its weight), only what the job needs is keyed. Timing: a hand on
its way starts and stops softly, the elbow follows, the collar bone goes along when the hand goes high or far.
"""
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter1d

from rb_rig import INDEX as I
from rb_rot import T, exp, frame, log, mul, inv, slerp, steady, to_mat, to_quat, turn, unit
from rb_work import HZ, REF, Clip

EASE = lambda x: (lambda t: t * t * t * (t * (t * 6 - 15) + 10))(np.clip(x, 0, 1))


def curve(keys, n, hz=HZ, loop=True, soft=1.5):
    """keys: [(second, value or tuple)]: a curve through them that rests where two neighbours are alike and never overshoots."""
    t = np.array([k[0] for k in keys], float)
    v = np.array([np.atleast_1d(np.asarray(k[1], float)) for k in keys])
    dur = n / hz
    if loop:
        m = min(3, len(t))
        t = np.concatenate([t[-m:] - dur, t, t[:m] + dur])
        v = np.concatenate([v[-m:], v, v[:m]])
        t, i = np.unique(t, return_index=True)
        v = v[i]
    if len(t) == 1:
        out = np.repeat(v, n, 0)
    else:
        x = np.clip(np.arange(n) / hz, t[0], t[-1])
        out = PchipInterpolator(t, v, axis=0)(x)
    if soft:
        out = gaussian_filter1d(out, soft, axis=0, mode="wrap" if loop else "nearest")
    return out[:, 0] if out.shape[1] == 1 else out


def waves(n, *parts, loop=True, hz=HZ):
    """Sum of slow waves with whole numbers of rounds in the loop: (size, rounds, start)."""
    t = np.arange(n) / n
    return sum(a * np.sin(2 * np.pi * (r * t + p)) for a, r, p in parts)


def fit(c, seconds):
    """A loop brought to a length: whole rounds, a little faster or slower."""
    n = int(round(seconds * HZ))
    rounds = max(1, int(round(n / c.n)))
    x = np.arange(n) * (rounds * c.n / n)
    f = np.floor(x).astype(int)
    w = (x - f)[:, None]
    a, b = f % c.n, (f + 1) % c.n
    q = slerp(c.q[a], np.where((c.q[a] * c.q[b]).sum(-1, keepdims=True) < 0, -c.q[b], c.q[b]), np.broadcast_to(w, (n, c.q.shape[1])))
    out = Clip(q, c.root[a] * (1 - w) + c.root[b] * w)
    out.info = {"loop": True}
    return out


def palm(s, fingers, back):
    """World turn of a hand whose fingers point along `fingers` and whose back looks along `back`."""
    y = np.atleast_2d(np.asarray(fingers, float))
    z = np.atleast_2d(np.asarray(back, float))
    return frame(unit(y), np.broadcast_to(z, y.shape)) @ T(REF.F["hand" + s])


def anchor(c, on, G=None, P=None):
    """Place and turn (n, 3), (n, 3, 3) of what a hand is keyed against."""
    if G is None:
        G, P = c.world()
    n = c.n
    if on == "floor":
        return np.zeros((n, 3)), np.broadcast_to(np.eye(3), (n, 3, 3))
    if on == "mid":  # the middle between the shoulders, moving with the chest
        g = G[:, I["top"]]
        return P[:, I["top"]] + g @ (REF.mid - REF.J[I["top"]]), g
    return P[:, I[on]], G[:, I[on]]


def hand(c, s, keys, on="mid", loop=True, w=None, follow=1.0, soft=1.5):
    """keys: (second, wrist, fingers, back, elbow[, weight]). wrist: metres from the anchor (x to the figure's left). elbow: the way
    the elbow points. Mirrored for the right hand by the caller, see `sides`."""
    G, P = c.world()
    n = c.n
    o, R = anchor(c, on, G, P)
    if follow < 1:
        R = to_mat(exp(log(to_quat(R)) * follow))
    p = curve([(k[0], k[1]) for k in keys], n, loop=loop, soft=soft)
    f = curve([(k[0], unit(np.array(k[2], float))) for k in keys], n, loop=loop, soft=soft)
    b = curve([(k[0], unit(np.array(k[3], float))) for k in keys], n, loop=loop, soft=soft)
    e = curve([(k[0], unit(np.array(k[4], float))) for k in keys], n, loop=loop, soft=soft)
    if w is None:
        w = curve([(k[0], k[5] if len(k) > 5 else 1) for k in keys], n, loop=loop, soft=soft)
    w = np.clip(np.broadcast_to(np.asarray(w, float), (n,)), 0, 1)
    p, f, b, e = (np.atleast_2d(np.broadcast_to(x, (n, 3))) for x in (p, f, b, e))
    if on in ("mid", "shoulderL", "shoulderR"):  # her arms are not as long as his
        p = p * (REF.arm / REF.his.arm)
    goal = o + np.einsum("nij,nj->ni", R, p)
    # the collar bone goes with it
    i, a = I["shoulder" + s], I["arm" + s]
    v = goal - P[:, a]
    short = (np.linalg.norm(v, axis=1) - REF.arm * 1.02) * (w > .9)
    if short.max() > 0:
        c.info.setdefault("short", []).append((s, round(float(short.argmax()) / HZ, 2), round(float(short.max()), 3)))
    far = np.linalg.norm(v, axis=1) / REF.arm
    v = unit(v)
    m = 1 if s == "L" else -1
    lift = np.clip(v[:, 1] + 0.15, 0, 1) * 0.42 * w
    fwd = np.clip(v[:, 2], 0, 1) * np.clip(far - 0.62, 0, 0.45) * 0.75 * w
    across = np.clip(-v[:, 0] * m, 0, 1) * 0.3 * w
    c.add("shoulder" + s, [0, 0, 1], m * lift).add("shoulder" + s, [0, 1, 0], -m * (fwd + across))
    c.reach(s, goal, w, pole=np.einsum("nij,nj->ni", R, unit(e)), hand=palm(s, np.einsum("nij,nj->ni", R, unit(f)), np.einsum("nij,nj->ni", R, unit(b))), hw=w)
    return c


def flip(keys):
    """The same keys for the other hand."""
    m = np.array([-1, 1, 1])
    return [(k[0], *(tuple(np.array(x, float) * m) for x in k[1:5]), *k[5:]) for k in keys]


def nod(c, keys, bones=(("top", .08), ("neck", .24), ("head", .68)), loop=True, soft=2):
    """Pitch, turn and tilt (radians, forward, left and left are plus) shared by some bones: keys (second, (pitch, turn, tilt))."""
    v = curve([(k[0], k[1]) for k in keys], c.n, loop=loop, soft=soft)
    v = np.broadcast_to(v, (c.n, 3))
    for b, k in bones:
        c.add(b, [0, 0, 1], -v[:, 2] * k).add(b, [1, 0, 0], v[:, 0] * k).add(b, [0, 1, 0], v[:, 1] * k)
    return c


def back(c, keys, loop=True, soft=2):
    """The same for the back."""
    return nod(c, keys, (("spine", .4), ("chest", .35), ("top", .25)), loop, soft)


def stare(c, k=0.35):
    """Less looking about than the recording has: for work that needs the eyes."""
    for b in ("neck", "head"):
        c.ease(b, k)
    return c


def grip(c, s):
    """Middle of the closed hand (n, 3)."""
    G, P = c.world()
    h = I["hand" + s]
    f = REF.F["hand" + s]
    return P[:, h] + G[:, h] @ (f[:, 1] * REF.len("hand" + s, "middle1" + s) * 0.92 - f[:, 2] * 0.032)


def alive(c, k=1.0, seed=0):
    """Slow small play of back, head and hips for a short piece that has to last long."""
    n, r = c.n, np.random.default_rng(seed)
    t = np.arange(n) / n
    rounds = np.array([1, 2, 3, 5])
    slow = lambda size: k * size * sum(np.sin(2 * np.pi * (m * t + r.random())) / m ** .7 for m in rounds)
    c.add("spine", [1, 0, 0], slow(.012)).add("spine", [0, 0, 1], slow(.012)).add("chest", [0, 1, 0], slow(.02))
    c.add("neck", [0, 1, 0], slow(.05)).add("head", [0, 1, 0], slow(.06)).add("head", [1, 0, 0], slow(.022)).add("neck", [0, 0, 1], slow(.02))
    return c


def shortest(c, bone, a, b):
    """Between two moments (seconds) a joint takes the shortest way: for a wrist that would go round the long one."""
    i, f, g = I[bone], int(a * HZ), int(b * HZ)
    x = np.linspace(0, 1, g - f + 1)
    q = np.broadcast_to
    c.q[f:g + 1, i] = slerp(q(c.q[f, i], (len(x), 4)).copy(), q(c.q[g, i], (len(x), 4)).copy(), x * x * (3 - 2 * x))
    c.q[:, i] = steady(c.q[:, i])
    return c


def at_sides(c, out=0.222, front=0.075, keep=0.35):
    """Arms that hang: hands beside the thighs, palms to the legs, elbows at the body. Recordings carry them away from it, because
    of the suit with its markers. Only where a hand does hang; of its play `keep` stays."""
    ends = "wrap" if c.info.get("loop") else "nearest"
    for s, m in (("L", 1.0), ("R", -1.0)):
        G, P = c.world()
        h = P[:, I["hand" + s]] - P[:, 0]
        w = gaussian_filter1d(1 - np.clip((h[:, 1] - 0.01) / 0.13, 0, 1), 4, mode=ends)
        w = w * w * (3 - 2 * w)
        if w.max() < 0.02:
            continue
        a = P[:, I["arm" + s]] - P[:, 0]
        x = m * (out + keep * (h[:, 0] * m - out))
        z = front + 0.5 * (h[:, 2] - front)
        long = REF.arm * 0.982
        y = a[:, 1] - np.sqrt(long ** 2 - (x - a[:, 0]) ** 2 - (z - a[:, 2]) ** 2)
        n = c.n
        c.reach(s, P[:, 0] + np.stack([x, y, z], 1), w, pole=np.broadcast_to([m * 0.35, 0, -1.0], (n, 3)),
                hand=palm(s, np.broadcast_to([-m * 0.04, -1, 0.16], (n, 3)), np.broadcast_to([m, 0.02, 0.38], (n, 3))), hw=w * 0.75)
    return c


def lasting(c, seconds, k=1.0, seed=0):
    """A short quiet piece made long: there and back again, softly, with play on top."""
    n = int(round(seconds * HZ))
    m = c.n - 1
    rounds = max(1, int(round(n / (2 * m))))
    x = (0.5 - 0.5 * np.cos(np.arange(n) / n * 2 * np.pi * rounds)) * m
    f = np.minimum(np.floor(x).astype(int), m - 1)
    w = (x - f)[:, None]
    q = slerp(c.q[f], c.q[f + 1], np.broadcast_to(w, (n, c.q.shape[1])))
    out = Clip(q, c.root[f] * (1 - w) + c.root[f + 1] * w)
    out.info = {"loop": True}
    return alive(out, k, seed)
