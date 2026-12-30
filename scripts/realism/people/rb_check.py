"""Numbers for a movement: do the feet slide, does it jump at the joint, do joints go where no joint goes."""
import numpy as np

from rb_rig import INDEX as I
from rb_rot import inv, log, mul, to_mat
from rb_work import REF


def report(name, c, travel=0.0):
    G, P = c.world()
    n, hz = c.n, c.hz
    out = {}
    belt = np.zeros((n, 3))
    belt[:, 2] = np.arange(n) / hz * travel
    slide, sink = 0, 0
    J = REF.J
    for s in "LR":
        f, t = I["foot" + s], I["toe" + s]
        for r in (np.array([0, -J[f, 1], -0.045]), np.array([J[t, 0] - J[f, 0], -J[f, 1], J[t, 2] - J[f, 2]])):
            p = P[:, f] + G[:, f] @ r + belt
            sink = min(sink, p[:, 1].min())
            on = p[:, 1] < 0.0015
            if on.sum() > 3:
                v = np.linalg.norm(np.gradient(p[:, [0, 2]], axis=0) * hz, axis=1)
                slide = max(slide, float(np.percentile(v[on], 95)))
    out["slide"], out["sink"] = slide, sink
    if c.info.get("loop"):
        q = np.concatenate([c.q[-3:], c.q[:3]])
        w = np.linalg.norm(log(mul(inv(q[:-1]), q[1:])), axis=-1) * hz
        allw = np.linalg.norm(log(mul(inv(c.q[:-1]), c.q[1:])), axis=-1) * hz
        out["jump"] = float((w[2] - (w[1] + w[3]) / 2).max())
    v = np.linalg.norm(np.diff(P, 2, axis=0), axis=-1) * hz * hz
    out["jerk"] = float(np.percentile(v.max(1), 99))
    knee, elbow = [], []
    for s in "LR":
        a, b = G[:, I["thigh" + s]] @ REF.dir("thigh" + s, "shin" + s), G[:, I["shin" + s]] @ REF.dir("shin" + s, "foot" + s)
        knee.append(np.degrees(np.arccos(np.clip((a * b).sum(1), -1, 1))))
        a, b = G[:, I["arm" + s]] @ REF.dir("arm" + s, "fore" + s), G[:, I["fore" + s]] @ REF.dir("fore" + s, "hand" + s)
        elbow.append(np.degrees(np.arccos(np.clip((a * b).sum(1), -1, 1))))
    out["knee"] = (float(np.min(knee)), float(np.max(knee)))
    out["elbow"] = (float(np.min(elbow)), float(np.max(elbow)))
    print(f"{name:16s} {n / hz:5.1f}s slide {slide * 100:5.1f} cm/s  sink {sink * 1000:5.1f} mm  jump {out.get('jump', 0):5.2f} rad/s  acc {out['jerk']:6.1f}  knee {out['knee'][0]:3.0f}-{out['knee'][1]:3.0f}  elbow {out['elbow'][0]:3.0f}-{out['elbow'][1]:3.0f}  join {c.info.get('join', 0):.2f}" + (f"  TOO FAR {c.info['short']}" if c.info.get("short") else ""))
    return out
