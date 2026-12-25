"""The cast as people of cubes: docs/assets/people/vox/<name>.vox (cubes of 1.25 cm, head and hands 1 cm) and <name>_s.vox (2.5 and 5 cm, for the distance and for
weak machines). Read by docs/js/gfx/figure-vox.js. How the parts go together: README.md here.

    node people-read.mjs ../../../docs/assets/people <work> < /dev/null        the characters, out of the files they were in
    python people.py <work> [names]                                            all of them: 20 minutes on two cores"""
import json
import sys
import time
from multiprocessing import Pool
from pathlib import Path

import numpy as np

import native
import voxfile
from people_body import Body
from people_paint import Paint
from people_pieces import Cutter

PEOPLE = Path(__file__).resolve().parents[3] / "docs/assets/people"
LEVELS = ((.0125, .01), (.025, .02), (.05, .04))  # metres a cube: body, head and hands
STUFFS = {
    "skin": dict(rough=.62, vary=.02), "hair": dict(rough=.5, vary=.07), "cloth": dict(rough=.86, vary=.045),
    "leather": dict(rough=.58, vary=.03, coat=.06), "button": dict(rough=.3, vary=0), "metal": dict(rough=.28, metal=1, vary=.02, tilt=.3)}


def parts(body, paint, level, hands):
    """pieces -> parts of a file, their tones as numbers in the first two colours"""
    P = voxfile.Palette()
    size, fine = LEVELS[level]
    pieces = Cutter(body, paint, size, fine, hands).all()
    stuff = {k: P.stuff(**v) for k, v in STUFFS.items()}
    ids = np.zeros(65536, np.uint16)
    for i, t in enumerate(paint.list, 1):
        ids[i] = P.tone((i >> 8, i & 255, 0), stuff[t["stuff"]])
    ids[65535] = voxfile.BEYOND
    out = []
    for p in pieces:
        frame = [round(float(v), 5) for v in p.frame.ravel()]
        origin = p.at - p.frame @ (p.more["low"] * p.size)
        more = {k: v for k, v in p.more.items() if k != "low"}
        # Air all round, or the faces at the edge of the grid count as covered.
        grid = np.pad(ids[p.grid], 1)
        out.append(voxfile.part(p.slot, grid, P, p.size, (p.more["low"] - 1) * p.size, hollow=True, reach=.09,
                                bone=p.bone, level=level, frame=frame, origin=[round(float(v), 5) for v in origin], **more))
    return P, out, pieces


def make(job):
    name, work = job
    start = time.time()
    hands = json.loads((Path(work) / "hands.json").read_text())
    body = Body(name, work, PEOPLE / "cast")
    paint = Paint(body)
    (PEOPLE / "vox").mkdir(exist_ok=True)
    sizes, sit = [], None
    for ending, levels in (("", (0,)), ("_s", (1, 2))):
        P, all_parts = None, []
        for level in levels:
            P, some, pieces = parts(body, paint, level, hands)
            sit = sit if level else seat(body, pieces)
            all_parts += some
        head = dict(who=name, figure=body.figure if ending else None, paint=[{k: v for k, v in t.items() if v is not None} for t in paint.list], measures=dict(measures(body), sit=sit[0], thigh=sit[1]))
        if not ending:
            head = dict(who=name, paint=head["paint"])
        sizes.append(voxfile.write(PEOPLE / "vox" / f"{name}{ending}.vox", P, all_parts, **head))
    return name, sizes, time.time() - start


def seat(b, pieces):
    """how high the joints of the hips are over a seat: hips leaning back and thighs level, both resting on it"""
    joint, lean, low = b.j("thighL"), np.radians(31 if b.who["sex"] == "f" else 23), []
    for p in pieces:
        if p.slot in ("hips", "thighL"):
            q = p.places(np.argwhere(p.grid > 0)) - joint
            if p.slot == "hips":
                down = -q[:, 2] * np.sin(lean) - q[:, 1] * np.cos(lean)
            else:
                down = -q[(q[:, 1] < -.02) & (q[:, 1] > -.2), 2]
            low.append(np.percentile(down, 99.5) + p.size / 2)
    # How thick a thigh is round its bone, for hands that lie on it.
    hip, knee = b.j("thighL"), b.j("shinL")
    q = next(p for p in pieces if p.slot == "thighL")
    q = q.places(np.argwhere(q.grid > 0))
    k = (hip[1] - q[:, 1]) / (hip[1] - knee[1])
    some = (k > .3) & (k < .7)
    thigh = np.percentile(q[some, 2] - hip[2] - (knee[2] - hip[2]) * k[some], 99) + .006
    if b.leg_round is not None:
        low[1] += .014  # the skirt round them
        thigh += .02
    return round(float(max(low)), 4), round(float(thigh), 4)


def measures(b):
    """what the game must know of the shape: how wide the trunk is where arms hang, how low the seat of the trousers is, how high the crown"""
    r = lambda v: round(float(v), 4)
    out = dict(crown=r(b.crown), hem=b.hem and r(b.hem), jacket=b.jacket and r(b.jacket), nose=b.nose_low)
    trunk = b.weight[:, [b.pieces.index(q) for q in ("hips", "mid", "top", "thighL", "thighR")]].sum(1) > .6
    for name, y in (("hips", b.j("thighL")[1] + .01), ("waist", b.j("spine")[1] + .02), ("chest", b.j("chest")[1] + .06)):
        ring = trunk & (np.abs(b.at[:, 1] - y) < .02)
        out[name] = [r(np.percentile(np.abs(b.at[ring, 0]), 98)), *(r(v) for v in np.percentile(b.at[ring, 2], [2, 98]))] if ring.sum() > 20 else None
    return out


if __name__ == "__main__":
    work = sys.argv[1]
    names = sys.argv[2:] or [p["id"] if isinstance(p, dict) else p for p in json.loads((PEOPLE / "cast.json").read_text())["people"]]
    with Pool(2) as pool:
        for name, sizes, took in pool.imap_unordered(make, [(n, work) for n in names]):
            print(f"{name:22} {sizes[0] / 1024:6.1f} {sizes[1] / 1024:6.1f} KB  {took:4.0f} s", flush=True)
