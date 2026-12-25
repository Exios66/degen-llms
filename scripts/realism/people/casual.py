"""Everyday clothes, cut around the body and hung on it: T-shirt, jeans."""
import numpy as np

import bake as B
from tailor import *
from wardrobe import ARMS, SHOULDERS, piece


def trunk_shell(g, air, low, neck, sleeve, size=0.014, sleeve_air=0.012, round_=26, side=None):
    """A tube around the trunk with sleeves: `air` metres off the skin by height, hem at `low`, `neck(v)` > 0 is kept, sleeves end at `sleeve` metres down the arm."""
    m = g.measure
    s = from_body(m.skin, m.faces(TRUNK + ("arm", "armTwist", "thigh") + (("fore", "foreTwist") if sleeve > m.upper - 0.05 else ()) ))
    arm = m.arm[s.refs[:, 0]]
    s.f["arm"] = arm
    on_arm = np.clip((arm - 0.02) / 0.05, 0, 1)
    off = lerp_table(s.v[:, 1], air) * (1 - on_arm) + sleeve_air * on_arm
    s.f["n"] = B.smooth_on(s.f["n"], s.t, 4)
    s = pumped(s, m, off, round_)
    # keep off the skin after the smoothing
    s.v = outside(s.v, m.skin.v, m.tri, m.skin.n, 0.006)
    s.clip(s.v[:, 1] - low)
    s.clip(neck(s.v))
    s.clip(sleeve - s.f["arm"])
    s.even(size)
    s.f.pop("n")
    return s


def crew(m, front=0.012, back=0.0, wide=0.078):
    """The line of a round neck: a tilted ring around the throat."""
    N = m.J["neck"]
    zc = N[2] + 0.012
    pit, nape = N[1] - 0.062 - front, N[1] - 0.012 - back
    def line(v):
        low = np.interp(v[:, 2], [zc - 0.07, zc + 0.085], [nape, pit]) - v[:, 1]
        return np.maximum(low, np.minimum(np.hypot(v[:, 0], (v[:, 2] - zc) * 0.92) - wide, N[1] + 0.02 - v[:, 1]))
    return line


def before(s, m):
    """How far a point lies in front of the side seam (trunk) or of the arm's under and upper line (sleeve)."""
    J = m.J
    ys = [J["thighL"][1] - 0.2, J["hips"][1], J["spine"][1], J["chest"][1], J["top"][1], J["neck"][1]]
    zs = [J["thighL"][2] - 0.01, J["hips"][2] - 0.005, J["spine"][2] + 0.01, J["chest"][2] + 0.005, J["armL"][2], J["armL"][2] - 0.01]
    side = s.v[:, 2] - np.interp(s.v[:, 1], ys, zs)
    q = s.v * [1, 1, 1]
    q[:, 0] = np.abs(q[:, 0])
    a, f, h = J["armL"], J["foreL"], J["handL"]
    k = np.clip(((q - a) @ (f - a)) / ((f - a) @ (f - a)), -0.3, 1)[:, None]
    k2 = np.clip(((q - f) @ (h - f)) / ((h - f) @ (h - f)), 0, 1.2)[:, None]
    mid = a + (f - a) * k + (h - f) * k2
    d = f - a if True else 0
    d = d / np.linalg.norm(d)
    ahead = np.array([0, 0, 1.0]) - d * d[2]
    ahead /= np.linalg.norm(ahead)
    arm = (q - mid) @ ahead
    w = np.clip((s.f["arm"] + 0.02) / 0.05, 0, 1) if "arm" in s.f else 0
    return side * (1 - w) + arm * w


def panels(s, m, sleeves=True):
    """Front and back, and sleeves with their seam underneath."""
    if sleeves:
        s = split(s, s.f["arm"] - 0.012, 20)
    s = split(s, before(s, m), 1)
    lab = s.label.copy()
    c = s.v[s.t].mean(1)
    lab = np.where((lab >= 20) & (c[:, 0] < 0), lab + 10, lab)
    s.label = lab
    return s


def before_leg(s, m):
    """In front of the leg's outer and inner seam."""
    J = m.J
    ys = [J["footL"][1] - 0.08, J["footL"][1], J["shinL"][1], J["thighL"][1] - 0.12, J["thighL"][1], J["hips"][1] + 0.1]
    zs = [J["footL"][2] + 0.01, J["footL"][2] + 0.005, J["shinL"][2], J["thighL"][2] - 0.005, J["thighL"][2] - 0.005, J["hips"][2] - 0.01]
    return s.v[:, 2] - np.interp(s.v[:, 1], ys, zs)


@piece("m_tee")
def tee(st, name, out, tmp):
    g = Garment(st, "m")
    m = g.measure
    J = m.J
    s = trunk_shell(g, [(0.85, 0.022), (1.0, 0.024), (1.12, 0.034), (1.25, 0.022), (1.40, 0.010), (1.5, 0.006)], J["thighL"][1] - 0.075, crew(m), m.upper * 0.80, sleeve_air=0.017)
    s = panels(s, m)
    g.drape(s, "jersey", loose=1.03, log=name)
    g.add(s, 0)
    g.finish(name, out, tmp, [{"name": "cloth", "kind": 11, "paint": "color", "rough": 0.85, "paint2": "accent", "share": 0}], (1900, 560, 170), ARMS, (420, 150, 60))


@piece("m_jeans")
def jeans(st, name, out, tmp):
    g = Garment(st, "m")
    m = g.measure
    J = m.J
    s = from_body(m.skin, m.faces(("hips", "spine", "thigh", "shin", "foot")))
    leg = np.clip((J["thighL"][1] - s.v[:, 1]) / (J["thighL"][1] - J["footL"][1]), -0.2, 1.1)
    air = np.interp(leg, [-0.15, 0.0, 0.15, 0.5, 0.75, 1.0], [0.005, 0.007, 0.011, 0.018, 0.028, 0.034])
    s.f["n"] = B.smooth_on(s.f["n"], s.t, 4)
    s = pumped(s, m, air, 16)
    s.v = outside(s.v, m.skin.v, m.tri, m.skin.n, 0.004)
    s.clip(J["thighL"][1] + 0.075 - s.v[:, 1])
    s.clip(s.v[:, 1] - 0.028)
    s.even(0.014)
    s.f.pop("n")
    s = split(s, s.v[:, 0], 20)
    s = split(s, before_leg(s, m), 1)
    pin = np.clip((s.v[:, 1] - (J["thighL"][1] + 0.045)) / 0.02, 0, 1)
    g.drape(s, "denim", pin=pin, loose=1.03, log=name)
    g.add(s, 0)
    g.finish(name, out, tmp, [{"name": "cloth", "kind": 10, "paint": "color", "rough": 0.85}], (1700, 500, 150))
