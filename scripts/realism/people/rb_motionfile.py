"""motion.bin and motion-<part>.bin: the movements in small files, read by docs/js/gfx/motion.js."""
import gzip
import json
import os

import numpy as np

from rb_rig import INDEX as I
from rb_rig import NAMES, PARENT
from rb_rot import exp, inv, log, mul, steady, to_mat, to_quat
from rb_work import EASE, KEPT, REF

TURN = 1e-3   # radians a step
PLACE = 5e-4  # metres a step
HAND = 4e-3   # one step of a way the fingers move together
FINGERS = [f + j for f in ("thumb", "index", "middle", "ring", "little") for j in "123"]

# Fingers: thumb, index, middle, ring, little; for each the bend of its three joints and how far it is spread, radians.
HANDS = {
    "rest": [[.08, .15, .2, 0], [.22, .34, .2, 0], [.3, .42, .24, 0], [.36, .48, .28, 0], [.4, .5, .3, 0]],
    "soft": [[.02, .08, .1, 0], [.1, .22, .12, .05], [.16, .26, .16, 0], [.2, .3, .18, -.03], [.22, .32, .2, -.08]],
    "open": [[-.1, 0, .02, 0], [-.02, .08, .05, .12], [0, .1, .06, 0], [.03, .12, .07, -.09], [.04, .14, .08, -.2]],
    "flat": [[0, .05, .05, 0], [0, .04, .02, 0], [0, .04, .02, 0], [0, .04, .02, 0], [0, .05, .03, 0]],
    "cup": [[.12, .1, .1, 0], [.12, .16, .1, 0], [.14, .18, .1, 0], [.16, .2, .12, 0], [.18, .22, .14, 0]],
    "talk": [[.0, .1, .12, 0], [.18, .3, .15, .06], [.3, .4, .22, 0], [.38, .46, .26, -.03], [.4, .46, .28, -.08]],
    "fist": [[.42, .6, .75, 0], [1.35, 1.55, .95, 0], [1.38, 1.6, .95, 0], [1.4, 1.6, .95, 0], [1.42, 1.55, .95, 0]],
    "loose": [[.3, .4, .4, 0], [.8, 1.0, .5, 0], [.88, 1.08, .55, 0], [.95, 1.12, .58, 0], [1.0, 1.1, .6, 0]],
    "point": [[.35, .5, .5, 0], [.03, .06, .04, 0], [1.05, 1.3, .8, 0], [1.2, 1.4, .85, 0], [1.25, 1.4, .85, 0]],
    "show": [[-.05, .05, .1, 0], [.02, .08, .05, .03], [.12, .16, .1, 0], [.2, .22, .14, 0], [.26, .26, .16, -.04]],
    "glass": [[.3, .22, .25, 0], [.48, .66, .42, .02], [.56, .74, .46, 0], [.64, .8, .5, 0], [.72, .82, .5, 0]],
    "phone": [[.24, .2, .22, 0], [.3, .62, .5, .04], [.36, .72, .52, 0], [.42, .76, .54, 0], [.46, .74, .52, 0]],
    "tap": [[.3, .3, .35, 0], [.38, .42, .2, 0], [.85, .95, .55, 0], [1.0, 1.1, .6, 0], [1.05, 1.1, .6, 0]],
    "card": [[.42, .3, .25, 0], [.72, .5, .25, 0], [.86, .66, .35, 0], [1.0, .9, .5, 0], [1.05, .95, .5, 0]],
    "deck": [[.34, .18, .15, 0], [.42, .5, .34, .06], [.5, .56, .36, 0], [.56, .6, .38, 0], [.62, .62, .4, 0]],
    "grip": [[.4, .5, .45, 0], [1.02, 1.22, .75, 0], [1.08, 1.28, .78, 0], [1.14, 1.3, .8, 0], [1.2, 1.3, .8, 0]],
    "tray": [[-.12, .02, .05, 0], [-.12, .08, .04, .16], [-.08, .06, .04, 0], [-.06, .08, .05, -.12], [-.04, .12, .06, -.26]],
    "knee": [[.1, .12, .15, 0], [.24, .36, .18, .05], [.3, .42, .2, 0], [.34, .44, .22, -.03], [.38, .44, .24, -.07]],
    "swim": [[.05, .05, .05, 0], [.02, .06, .04, .02], [.03, .06, .04, 0], [.04, .07, .05, -.02], [.05, .08, .05, -.04]],
}


def at(track, x, loop):
    """The curve motion.js draws through the keys."""
    n = len(track)
    i = np.floor(x).astype(int)
    if not loop:
        i = np.minimum(i, max(0, n - 2))
    f = (x - i)[:, None]
    w = (lambda k: k % n) if loop else (lambda k: np.clip(k, 0, n - 1))
    f2, f3 = f * f, f * f * f
    return track[w(i - 1)] * (-.5 * f3 + f2 - .5 * f) + track[w(i)] * (1.5 * f3 - 2.5 * f2 + 1) + track[w(i + 1)] * (-1.5 * f3 + 2 * f2 + .5 * f) + track[w(i + 2)] * (.5 * f3 - .5 * f2)


def smoothvec(v):
    """Turn vectors that do not jump when a turn goes past half a circle."""
    v = v.copy()
    for k in range(1, len(v)):
        a = np.linalg.norm(v[k])
        if a > 1e-6:
            u = v[k] / a
            best = min((v[k] + u * 2 * np.pi * m for m in (-1, 0, 1)), key=lambda c: np.linalg.norm(c - v[k - 1]))
            v[k] = best
    return v


def keys(c, bones, tol_deg=0.9, tol_m=0.007, rates=(8, 10, 12, 15, 20, 24, 30)):
    """As few keys as will do: the slowest rate that keeps every bone and the hands and feet in place."""
    loop = bool(c.info.get("loop"))
    n = c.n
    dur = n / c.hz if loop else (n - 1) / c.hz
    V = np.stack([smoothvec(log(steady(c.q[:, b]))) for b in bones], 1).reshape(n, -1)
    track = np.concatenate([V, c.root], 1)
    G0, P0 = c.world()
    frames = np.arange(n)
    for hz in rates:
        m = max(4, int(round(dur * hz))) + (0 if loop else 1)
        x = np.arange(m) * (n / m if loop else (n - 1) / (m - 1))
        kk = at(track, x, loop)
        # the curve runs through its keys, so fit the keys to the frames between them: two rounds are enough
        for _ in range(3):
            back = at(kk, frames * (m / n if loop else (m - 1) / (n - 1)), loop)
            miss = at(track - back, x, loop)
            kk = kk + miss
        back = at(kk, frames * (m / n if loop else (m - 1) / (n - 1)), loop)
        q = c.q.copy()
        for k, b in enumerate(bones):
            q[:, b] = exp(back[:, k * 3:k * 3 + 3])
        ang = np.degrees(np.linalg.norm(log(mul(inv(c.q[:, bones]), q[:, bones])), axis=-1))
        P = REF.fk(to_mat(q), back[:, -3:])[1]
        idx = [I[b] for b in ("handL", "handR", "footL", "footR", "head")]
        d = np.linalg.norm(P[:, idx] - P0[:, idx], axis=-1)
        if hz == rates[-1] or (np.percentile(ang, 99.5) < tol_deg * 1.6 and np.percentile(d, 99) < tol_m and np.percentile(d[:, 2:4], 99.5) < 0.004):
            return kk, m, dur, hz, float(ang.max()), float(d.max())


# The hands of this skeleton are a little bent at rest already; the numbers above count from a straight finger.
BENT = [[.05, .1, .1], [.12, .17, .13], [.12, .17, .12], [.14, .18, .1], [.16, .2, .08]]


def curls(kind="m"):
    """For every joint of the left hand the axis it closes about and the one it is spread about."""
    REF.use(kind)
    J = lambda n: REF.J[I[n + "L"]]
    unit = lambda v: v / np.linalg.norm(v)
    back = REF.F["handL"][:, 2]
    out = []
    for f in ("thumb", "index", "middle", "ring", "little"):
        for j in "123":
            d = unit(J(f + "2") - J(f + "1")) if j == "1" else unit(J(f + "3") - J(f + "2"))
            to = -back if f != "thumb" else J("ring1") - J("thumb1") - back * .05
            out.append((unit(np.cross(d, to)), back))
    return out


def named_hands():
    """Every hand by name as 45 numbers: turn vectors of the fifteen joints of a left hand."""
    axes = curls()
    out = {}
    for name, rows in HANDS.items():
        v = []
        for f, row in enumerate(rows):
            for j in range(3):
                curl, spread = axes[f * 3 + j]
                v += list(curl * (row[j] - BENT[f][j]) + (spread * row[3] if j == 0 else 0))
        out[name] = [round(float(x), 3) for x in v]
    return out


def fingers_of(c, s):
    """Recorded fingers of one hand, seen as a left one: (n, 45)."""
    v = np.stack([log(steady(c.q[:, I[b + s]])) for b in FINGERS], 1)
    if s == "R":
        v = v * [1, -1, -1]
    return v.reshape(c.n, 45)


def ways(clips, k=8):
    """The few ways in which the fingers of all recordings move together."""
    A = np.concatenate([fingers_of(c, s)[::5] for c in clips if c.info.get("own") for s in "LR"])
    m = A.mean(0)
    B = np.linalg.svd(A - m, full_matrices=False)[2][:k]
    return m, B


def still_feet(c):
    """Feet that never leave their place: written once, not frame by frame."""
    G, P = c.world()
    out = []
    for s in "LR":
        i = I["foot" + s]
        q = steady(to_quat(G[:, i]))
        m = q.mean(0)
        m /= np.linalg.norm(m)
        a = np.degrees(np.linalg.norm(log(mul(inv(m), q)), axis=-1))
        p = np.median(P[:, i], 0)
        if np.percentile(np.linalg.norm(P[:, i] - p, axis=1), 99) > .012 or np.percentile(a, 99) > 4:
            return None
        out.append([round(float(x), 4) for x in (*p, *m)])
    return out


def pack(clips, hands=None):
    head, body, total = {}, bytearray(), 0
    for name, c in clips.items():
        REF.use(c.info.get("sex") or "m")
        free = "bones" in c.info
        bones = c.info.get("bones") or KEPT
        bones = [I[b] if isinstance(b, str) else b for b in bones]
        meta = {}
        if not free and c.info.get("legs") == "stand":
            feet = still_feet(c)
            if feet:
                meta["feet"] = feet
                bones = [b for b in bones if not NAMES[b].startswith(("foot", "toe"))]
        kk, m, dur, hz, e1, e2 = keys(c, bones, *c.info.get("tol", (1.0, 0.007)))
        w = len(bones) * 3
        cols = [np.round(kk[:, :w] / TURN)]
        if not free:
            cols.append(np.round(kk[:, w:] / PLACE))
        if c.info.get("own") and hands is not None:
            mean, B = hands
            loop = bool(c.info.get("loop"))
            x = np.arange(m) * (c.n / m if loop else (c.n - 1) / (m - 1))
            for s in "LR":
                cols.append(np.round(at((fingers_of(c, s) - mean) @ B.T, x, loop) / HAND))
            meta["hands"] = len(B)
        ints = np.concatenate(cols, 1).astype(np.int64)
        step = np.diff(ints, axis=0, prepend=0).T.reshape(-1)
        z = ((step << 1) ^ (step >> 63)) & 0xFFFF
        body += (z & 255).astype(np.uint8).tobytes() + (z >> 8).astype(np.uint8).tobytes()
        meta.update({"n": m, "dur": round(dur, 4), "bones": bones})
        if free:
            meta["free"] = True
        for k in ("group", "loop", "legs", "sex", "speed", "run", "seat", "at", "look", "face", "fingers", "pins", "events", "change", "busy", "thing", "pace", "still", "tip", "calm", "bow", "step", "own"):
            v = c.info.get(k)
            if v is not None and v is not False:
                meta[k] = round(float(v), 4) if isinstance(v, (float, np.floating)) else v
        head[name] = meta
        total += dur
        c.info["packed"] = (hz, e1, e2, w)
    return head, bytes(body), total


def write(folder, clips, part_of):
    """part_of(name): "" for what everybody needs at once, else the name of the part that is fetched when it is asked for."""
    hands = ways(clips.values())
    parts = {}
    for name, c in clips.items():
        parts.setdefault(part_of(name, c), {})[name] = c
    more = {}
    for part, some in parts.items():
        if part:
            for c in some.values():
                p = more.setdefault(c.info["group"], [])
                if part not in p:
                    p.append(part)
    os.makedirs(folder, exist_ok=True)
    for part, some in sorted(parts.items(), key=lambda x: x[0] != ""):
        found, body, total = pack(some, hands)
        head = {"version": 2, "clips": found}
        if not part:
            bodies = {}
            for k in "mf":
                bodies[k] = REF.use(k).J.round(5).reshape(-1).tolist()
            head.update({"names": NAMES, "parent": PARENT, "ref": bodies, "kept": KEPT, "parts": more,
                         "hands": named_hands(), "handMean": hands[0].round(4).tolist(), "handWays": hands[1].round(4).tolist()})
        h = json.dumps(head, separators=(",", ":")).encode()
        h += b" " * (-len(h) % 4)
        path = os.path.join(folder, f"motion{'-' + part if part else ''}.bin")
        with open(path, "wb") as f:
            f.write(gzip.compress(b"PMO2" + len(h).to_bytes(4, "little") + h + body, 9, mtime=0))
        print(f"{path}: {os.path.getsize(path) / 1024:.0f} KB, {len(some)} movements, {total:.0f} seconds, header {len(h) / 1024:.0f} KB")
