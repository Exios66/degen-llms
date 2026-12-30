"""From a recording to the game's skeleton: same directions of the limbs, our lengths, feet that stand."""
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.signal import butter, filtfilt

from rb_rig import INDEX
from rb_rig import NAMES, PARENT
from rb_rot import T, frame, log, mul, inv, slerp, steady, to_mat, to_quat, turn, unit

I = INDEX
SOURCE = {"hips": "Hips", "spine": "LowerBack", "chest": "Spine", "top": "Spine1", "neck": "Neck", "head": "Head"}
for s, side in (("L", "Left"), ("R", "Right")):
    SOURCE.update({"shoulder" + s: side + "Shoulder", "arm" + s: side + "Arm", "fore" + s: side + "ForeArm", "hand" + s: side + "Hand",
                   "thigh" + s: side + "UpLeg", "shin" + s: side + "Leg", "foot" + s: side + "Foot", "toe" + s: side + "ToeBase"})


def smooth(q, hz, cut):
    """Low pass on turns, for the tremble of the markers."""
    if not cut or cut >= hz / 2 or len(q) < 20:
        return q
    b, a = butter(2, cut / (hz / 2))
    return unit(filtfilt(b, a, steady(q), axis=0, padlen=min(len(q) - 1, 18)))


def move(take, body, a=0.0, b=None, hz=30, cut=8.0, spine=1.0):
    """World turns of the 80 bones and places of the hips, `hz` a second, from second a to second b."""
    src = 1 / take.dt
    i0, i1 = int(round(a * src)), take.n if b is None else min(take.n, int(round(b * src)) + 1)
    sel = slice(i0, i1)
    G = np.broadcast_to(np.eye(3), (i1 - i0, len(NAMES), 3, 3)).copy()
    TP, at = take.T, take.at
    for name, joint in SOURCE.items():
        i, d = I[name], take.R[sel, at[joint]]
        if name[:-1] in ("arm", "fore", "thigh", "shin", "hand"):
            side = {"L": "Left", "R": "Right"}[name[-1]]
            nxt = {"arm": "ForeArm", "fore": "Hand", "thigh": "Leg", "shin": "Foot", "hand": "HandIndex1"}[name[:-1]]
            y = TP[at[side + nxt]] - TP[at[joint]]
            if name[:-1] in ("arm", "fore"):
                h = np.array([-0.121, -0.880, 0.5]) if name[-1] == "L" else np.array([-0.121, 0.880, -0.5])
            elif name[:-1] == "hand":
                h = np.array([0.0, 1, 0])
            else:
                h = np.array([1.0, 0, 0])
            d = d @ frame(y, h) @ T(body.F[name])
        G[:, i] = d
    # the twist of the lower arm hangs in the wrist joint of the recording; bones that only follow stay at rest
    for i, p in enumerate(PARENT):
        if NAMES[i] not in SOURCE:
            G[:, i] = G[:, p]
    k = body.leg / (np.linalg.norm(TP[at["LeftUpLeg"]] - TP[at["LeftLeg"]]) + np.linalg.norm(TP[at["LeftLeg"]] - TP[at["LeftFoot"]]))
    hipmid = (take.joint("LeftUpLeg")[sel] + take.joint("RightUpLeg")[sel]) / 2
    mid = (body.J[I["thighL"]] + body.J[I["thighR"]]) / 2 - body.J[I["hips"]]
    root = hipmid * k - (G[:, 0] @ mid)
    L = body.local(G)
    q = smooth(to_quat(L), src, cut)
    root = np.stack([filt(root[:, c], src, cut) for c in range(3)], 1)
    step = src / hz
    t = np.arange(0, len(q) - 1, step)
    f = np.floor(t).astype(int)
    q = slerp(q[f], q[np.minimum(f + 1, len(q) - 1)], np.broadcast_to((t - f)[:, None], (len(f), q.shape[1])))
    root = root[f] + (root[np.minimum(f + 1, len(root) - 1)] - root[f]) * (t - f)[:, None]
    return steady(q), root, k


def filt(x, hz, cut):
    if not cut or cut >= hz / 2 or len(x) < 20:
        return x
    b, a = butter(2, cut / (hz / 2))
    return filtfilt(b, a, x, padlen=min(len(x) - 1, 18))
