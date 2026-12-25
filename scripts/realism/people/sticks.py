"""Stick figures in strips, to check movement by eye. Lines between joints only."""
import sys

import numpy as np
from PIL import Image, ImageDraw

from body import INDEX as I

LINES = [("hips", "spine", 0), ("spine", "chest", 0), ("chest", "top", 0), ("top", "neck", 0), ("neck", "head", 0)]
for s, c in (("L", 1), ("R", 2)):
    LINES += [("top", "arm" + s, c), ("arm" + s, "fore" + s, c), ("fore" + s, "hand" + s, c), ("hand" + s, "index1" + s, c), ("index1" + s, "little1" + s, c), ("little1" + s, "hand" + s, c),
              ("middle1" + s, "middle3" + s, c), ("index1" + s, "index3" + s, c), ("hand" + s, "thumb3" + s, 3), ("hips", "thigh" + s, c), ("thigh" + s, "shin" + s, c), ("shin" + s, "foot" + s, c), ("foot" + s, "toe" + s, c)]
COL = [(60, 60, 60), (200, 40, 40), (30, 80, 210), (240, 160, 0)]


def figure(d, P, G, x0, y0, scale, yaw):
    c, s = np.cos(yaw), np.sin(yaw)

    def at(p):
        return x0 + (p[0] * c - p[2] * s) * scale, y0 - (p[1]) * scale

    def deep(p):
        return p[0] * s + p[2] * c
    items = sorted(LINES, key=lambda l: deep(P[I[l[0]]] + P[I[l[1]]]))
    for a, b, k in items:
        d.line([at(P[I[a]]), at(P[I[b]])], fill=COL[k], width=max(1, round(scale / 40)))
    for t in "LR":
        i = I["toe" + t]
        d.line([at(P[i]), at(P[i] + G[i] @ np.array([0, -0.02, 0.07]))], fill=COL[1 if t == "L" else 2], width=max(1, round(scale / 40)))
    h = I["head"]
    ring = [at(P[h] + G[h] @ np.array([0, 0.06 + 0.11 * np.cos(u), 0.04 + 0.09 * np.sin(u)])) for u in np.linspace(0, 6.283, 13)]
    d.line(ring, fill=COL[0])
    ring = [at(P[h] + G[h] @ np.array([0.075 * np.cos(u), 0.06, 0.04 + 0.09 * np.sin(u)])) for u in np.linspace(0, 6.283, 13)]
    d.line(ring, fill=COL[0])
    d.line([at(P[h] + G[h] @ np.array([0, 0.03, 0.13])), at(P[h] + G[h] @ np.array([0, 0.02, 0.17]))], fill=(220, 0, 160), width=2)


def strip(path, rows, scale=70, cell=None, views=(0.0, -1.35), centre=True, floor=0.0):
    """rows: list of (title, P (n,58,3), G, [frames], hz)"""
    cw = cell or int(scale * 1.15)
    ch = int(scale * 2.15)
    w = max(len(r[3]) for r in rows) * cw + 10
    im = Image.new("RGB", (w, len(rows) * len(views) * ch + 14 * len(rows)), (250, 250, 248))
    d = ImageDraw.Draw(im)
    y = 0
    for title, P, G, frames, hz in rows:
        d.text((3, y + 1), title, fill=(0, 0, 0))
        y += 14
        for v, yaw in enumerate(views):
            base = y + ch - 12
            d.line([0, base, w, base], fill=(200, 200, 200))
            for k, f in enumerate(frames):
                p = P[f].copy()
                if centre:
                    p[:, [0, 2]] -= P[f, 0, [0, 2]]
                figure(d, p, G[f], 5 + k * cw + cw / 2, base - floor * scale, scale, yaw)
                if v == 0:
                    d.text((6 + k * cw, y), f"{f / hz:.1f}", fill=(120, 120, 120))
            y += ch
    im.save(path, quality=88)
    return im.size
