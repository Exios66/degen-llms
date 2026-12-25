"""motion.bin: all movements in one small file, read by docs/js/gfx/motion.js."""
import gzip
import json
import os

import numpy as np

from body import INDEX as I
from rig import NAMES, PARENT
from rot import exp, inv, log, mul, steady, to_mat, to_quat
from work import EASE, KEPT, REF

TURN = np.pi / 32767 * 2
PLACE = 1e-4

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


def write(path, clips, rest=None):
    order = [NAMES[b] for b in KEPT]
    head = {"version": 1, "names": NAMES, "parent": PARENT, "ref": REF.J.round(5).tolist(), "kept": KEPT, "main": KEPT,
            "rest": [0, 0, 0, 1] * len(NAMES), "hands": {k: [x for f in v for x in f] for k, v in HANDS.items()}, "clips": {}}
    body = bytearray()
    total = 0
    for name, c in clips.items():
        bones = c.info.get("bones") or KEPT
        bones = [I[b] if isinstance(b, str) else b for b in bones]
        kk, m, dur, hz, e1, e2 = keys(c, bones, *c.info.get("tol", (0.9, 0.007)))
        free = "bones" in c.info
        track = kk[:, :-3] if free else kk
        w = len(bones) * 3
        ints = np.concatenate([np.round(track[:, :w] / TURN), np.round(track[:, w:] / PLACE)], 1).astype(np.int64)
        step = np.diff(ints, axis=0, prepend=0).T.reshape(-1)
        z = ((step << 1) ^ (step >> 63)) & 0xFFFF
        body += (z & 255).astype(np.uint8).tobytes() + (z >> 8).astype(np.uint8).tobytes()
        meta = {"n": m, "dur": round(dur, 4), "bones": bones}
        if free:
            meta["free"] = True
        for k in ("group", "loop", "legs", "sex", "speed", "run", "seat", "at", "look", "face", "fingers", "pins", "events", "change", "busy", "thing", "pace", "still", "tip", "calm", "bow", "step"):
            v = c.info.get(k)
            if v is not None and v is not False:
                meta[k] = round(float(v), 4) if isinstance(v, (float, np.floating)) else v
        meta["group"] = c.info.get("group") or name.rstrip("0123456789").rstrip("_")
        head["clips"][name] = meta
        total += dur
        c.info["packed"] = (hz, e1, e2)
    h = json.dumps(head, separators=(",", ":")).encode()
    h += b" " * (-len(h) % 4)
    raw = b"PMO1" + len(h).to_bytes(4, "little") + h + bytes(body)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(gzip.compress(raw, 9, mtime=0))
    print(f"{path}: {os.path.getsize(path) / 1024:.0f} KB, {len(clips)} movements, {total:.0f} seconds, header {len(h) / 1024:.0f} KB")
