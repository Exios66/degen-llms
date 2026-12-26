"""Read the CMU recordings (BVH) and put them on the game's skeleton.

The data used in this project was obtained from mocap.cs.cmu.edu.
The database was created with funding from NSF EIA-0196217.

Everything after `take()` is in the figure's space: metres, x to the figure's left, y up, z forward.
Rotations are matrices while we work and quaternions (x, y, z, w) in the file.
"""
import os
import subprocess

import numpy as np

CMU = os.environ.get("CMU", "cmu-mocap")  # a clone of una-dinosauria/cmu-mocap
KEEP = os.environ.get("CMU_KEEP", os.path.join(os.path.dirname(os.path.abspath(__file__)), "__pycache__", "cmu"))
UNIT = 0.0254 / 0.45  # the recordings are in inches times 0.45


def fetch(name):
    """The text of one take, e.g. "13_14"."""
    os.makedirs(KEEP, exist_ok=True)
    path = os.path.join(KEEP, name + ".bvh")
    if not os.path.exists(path):
        s = name.split("_")[0]
        raw = subprocess.run(["git", "-C", CMU, "show", f"HEAD:data/{int(s):03d}/{name}.bvh"], check=True, capture_output=True).stdout
        with open(path + ".part", "wb") as f:
            f.write(raw)
        os.replace(path + ".part", path)
    return path


def euler(order, deg):
    """Rotation matrices of (n, 3) angles applied in the order the channels are listed."""
    out = None
    for k, ax in enumerate(order):
        a = np.radians(deg[:, k])
        c, s, o, z = np.cos(a), np.sin(a), np.ones_like(a), np.zeros_like(a)
        m = {"X": [[o, z, z], [z, c, -s], [z, s, c]], "Y": [[c, z, s], [z, o, z], [-s, z, c]], "Z": [[c, -s, z], [s, c, z], [z, z, o]]}[ax]
        m = np.moveaxis(np.array(m), 2, 0)
        out = m if out is None else out @ m
    return out


class Take:
    """One recording: world rotations as the turn away from the T pose, and the places of the joints."""

    def __init__(self, name):
        self.name = name
        path = fetch(name)
        names, parent, offset, chans, stack = [], [], [], [], []
        with open(path) as f:
            lines = iter(f)
            for line in lines:
                w = line.split()
                if not w:
                    continue
                if w[0] in ("ROOT", "JOINT"):
                    names.append(w[1])
                    parent.append(stack[-1] if stack else -1)
                    offset.append(None)
                    chans.append([])
                elif w[0] == "End":
                    names.append(names[-1] + "End")
                    parent.append(stack[-1])
                    offset.append(None)
                    chans.append([])
                elif w[0] == "{":
                    stack.append(len(names) - 1)
                elif w[0] == "}":
                    stack.pop()
                elif w[0] == "OFFSET":
                    offset[stack[-1]] = [float(x) for x in w[1:4]]
                elif w[0] == "CHANNELS":
                    chans[stack[-1]] = w[2:]
                elif w[0] == "Frames:":
                    n = int(w[1])
                elif w[0] == "Frame":
                    self.dt = float(w[2])
                    break
            data = np.array([np.fromstring(x, sep=" ") for x in lines if x.strip()])
        self.dt = 1 / round(1 / self.dt)
        self.names, self.parent = names, parent
        self.at = {b: i for i, b in enumerate(names)}
        n = len(data)
        R = np.zeros((n, len(names), 3, 3))
        P = np.zeros((n, len(names), 3))
        c = 0
        for i, b in enumerate(names):
            local, off = np.eye(3)[None], np.array(offset[i])[None]
            ch = chans[i]
            if ch:
                d = data[:, c:c + len(ch)]
                c += len(ch)
                if len(ch) == 6:
                    off = d[:, :3]
                    ch, d = ch[3:], d[:, 3:]
                local = euler([x[0] for x in ch], d)
            p = parent[i]
            if p < 0:
                R[:, i], P[:, i] = local, off
            else:
                R[:, i] = R[:, p] @ local
                P[:, i] = P[:, p] + (R[:, p] @ np.array(offset[i])[None, :, None])[..., 0]
        self.T = P[0] * UNIT  # the T pose
        self.R = R[1:] @ np.swapaxes(R[0], 1, 2)[None]
        self.P = P[1:] * UNIT
        self.n = n - 1

    def joint(self, b):
        return self.P[:, self.at[b]]

    def turn(self, b):
        return self.R[:, self.at[b]]
