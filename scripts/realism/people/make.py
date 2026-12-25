"""Builds docs/assets/people: python make.py [names of pieces or pictures ...]; without names everything. See README.md."""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy  # noqa: F401  (brings mathutils)
import numpy as np

import parts as P
import skin as K
from body import BONES, INDEX, NAMES, PARENT
from export import simplify, write
from mhdata import Data
from shapes import shapes

ROOT = os.path.abspath(os.path.join(HERE, "../../.."))
OUT = os.environ.get("PEOPLE_OUT", os.path.join(ROOT, "docs/assets/people"))
ASSETS = os.environ["MH_ASSETS"]         # .../ara3d-data/package/assets
TMP = os.environ.get("PEOPLE_TMP", "/tmp/people")
os.makedirs(TMP, exist_ok=True)

SKINS = {   # picture: sex, sheet, brow, hair whose footprint is the scalp, depth of wrinkles, beard
    "skin_m": ("m", "young_caucasian_male", "eyebrow001", "short02", 1.0, True),
    "skin_m_old": ("m", "old_caucasian_male", "eyebrow008", "short02", 1.5, True),
    "skin_m_deep": ("m", "young_african_male", "eyebrow001", "short02", 1.0, True),
    "skin_f": ("f", "young_caucasian_female", "eyebrow002", "bob01", 0.7, False),
    "skin_f_old": ("f", "old_caucasian_female", "eyebrow003", "bob01", 1.3, False),
    "skin_f_deep": ("f", "young_african_female", "eyebrow002", "bob01", 0.7, False),
}
LASH = {"m": "eyelashes01", "f": "eyelashes02"}


class Studio:
    def __init__(self):
        self.data = Data(ASSETS)
        self.rig, self.shape = shapes(self.data)
        self.skin = {k: K.Skin(self.data, self.rig, s, k) for k, s in self.shape.items()}
        for k in self.skin:
            self.skin[k].marks = np.zeros(len(self.data.verts), np.uint8)
            self.skin[k].sets = P.sets(self.skin[k])
        self.meta = {}
        self.list = os.path.join(OUT, "people.json")
        self.book = json.load(open(self.list)) if os.path.exists(self.list) else {}

    def add(self, name, meta):
        self.book.setdefault("pieces", {})[name] = {k: meta[k] for k in meta if k in ("layer", "tris", "sex", "heel")}
        more = sorted({r["layer"] for r in meta["regions"] if r.get("layer") not in (None, "skin", "eyes")})
        if more:
            self.book["pieces"][name]["layers"] = more

    def layer(self, name, **o):
        self.book.setdefault("layers", {})[name] = o

    def save(self):
        b = self.book
        b["version"] = 1
        b["bones"], b["parent"] = NAMES, PARENT
        b["sex"] = {k: {
            "joints": s.joints.round(4).tolist(),
            "axes": {a: d.round(4).tolist() for a, d in s.joint_axes.items() if np.abs(d).max() > 1e-4},
        } for k, s in self.shape.items()}
        used = {p["layer"] for p in b.get("pieces", {}).values()} | {x for p in b.get("pieces", {}).values() for x in p.get("layers", ())} | set(SKINS) | {"eyes"}
        b["layers"] = {k: x for k, x in b.get("layers", {}).items() if k in used and os.path.exists(f"{OUT}/tex/{k}_c.webp")}
        for key in ("pieces", "layers"):
            b[key] = dict(sorted(b.get(key, {}).items()))
        os.makedirs(OUT, exist_ok=True)
        json.dump(b, open(self.list, "w"), separators=(",", ":"))


def skins(st, want):
    for name, (sex, sheet, brow, hair, wrinkle, beard) in SKINS.items():
        path = f"{TMP}/marks_{sex}.npy"
        if name in want or not os.path.exists(path):
            tone = K.paint(st.skin[sex], sheet, brow, ASSETS, hair, f"{OUT}/tex", name, wrinkle, beard, seed=len(name))
            st.layer(name, big=True, tone=[round(float(x), 4) for x in tone])
            if name in ("skin_m", "skin_f"):
                np.save(path, st.skin[sex].marks)
            print("skin", name, tone.round(3), flush=True)
        st.skin[sex].marks = np.load(path) if os.path.exists(path) else st.skin[sex].marks


def bodies(st, want):
    for sex in "mf":
        sk = st.skin[sex]
        s = st.shape[sex]
        if f"{sex}_head" in want:
            eyes, at = P.eyeballs(sk, st.data)
            head = P.skin_part(sk, sk.sets["head"], (2100, 560, 170), P.AX_HEAD, face=True)
            regions = [{"name": "skin", "kind": 1, "paint": "skin", "rough": 0.52}, {"name": "eyes", "kind": 3, "paint": "half", "rough": 0.05, "layer": "eyes"}, {"name": "lashes", "kind": 2, "paint": "lash", "rough": 0.6, "layer": "eyes"}]
            eyes.reg[:] = 1
            lash = P.lashes(sk, st.data, LASH[sex])
            lash.reg[:] = 2
            simplify([head, eyes, lash], TMP, f"{sex}_head")
            J = s.joints
            v = sk.v
            hd = sk.data.base["regions"] == 0
            nose = v[hd][np.argmax(v[hd, 2])]
            chin = v[hd & (np.abs(v[:, 0]) < 0.01) & (v[:, 2] > J[INDEX["eyeL"]][2] - 0.02)]
            ears = [v[hd][np.argmax(v[hd, 0])], v[hd][np.argmin(v[hd, 0])]]
            crown = v[hd][np.argmax(v[hd, 1])]
            extra = {"sex": sex, "at": {
                "crown": crown.round(4).tolist(), "nose": nose.round(4).tolist(), "chin": chin[np.argmin(chin[:, 1])].round(4).tolist(),
                "earL": ears[0].round(4).tolist(), "earR": ears[1].round(4).tolist(), "eyeL": at["L"][0].round(4).tolist(), "eyeR": at["R"][0].round(4).tolist(),
                "back": v[hd][np.argmin(v[hd, 2])].round(4).tolist()}}
            st.add(f"{sex}_head", write(f"{OUT}/piece/{sex}_head.bin", f"{sex}_head", [head, eyes, lash], regions, "skin", extra))
        if f"{sex}_hands" in want:
            p = P.skin_part(sk, sk.sets["hands"], (1000, 260, 80), P.AX_BODY)
            simplify([p], TMP, f"{sex}_hands")
            st.add(f"{sex}_hands", write(f"{OUT}/piece/{sex}_hands.bin", f"{sex}_hands", [p], [{"name": "hands", "kind": 1, "paint": "skin", "rough": 0.55}], "skin", {"sex": sex}))
        if f"{sex}_legs" in want:
            p = P.skin_part(sk, sk.sets["legs"], (420, 160, 60), P.AX_BODY)
            simplify([p], TMP, f"{sex}_legs")
            st.add(f"{sex}_legs", write(f"{OUT}/piece/{sex}_legs.bin", f"{sex}_legs", [p], [{"name": "legs", "kind": 1, "paint": "skin", "rough": 0.5}], "skin", {"sex": sex}))


BODY = [f"{s}_{x}" for s in "mf" for x in ("head", "hands", "legs")]


def main(names):
    import wardrobe
    import clothes  # noqa: F401
    import coats  # noqa: F401
    import dresses  # noqa: F401
    import shoes  # noqa: F401
    import hair
    st = Studio()
    every = list(SKINS) + ["eyes"] + BODY + list(wardrobe.PIECES) + list(hair.STYLES)
    want = set(names or every)
    assert want <= set(every), want - set(every)
    skins(st, want)
    if "eyes" in want:
        P.eye_picture(f"{OUT}/tex/eyes_c.webp", f"{OUT}/tex/eyes_n.webp", ASSETS, LASH["f"])
        st.layer("eyes")
    bodies(st, want)
    for n in wardrobe.PIECES:
        if n in want:
            wardrobe.build(st, n, OUT, TMP)
            st.save()
    for n in hair.STYLES:
        if n in want:
            hair.build(st, n, OUT, TMP)
            st.save()
    st.save()
    for f in os.listdir(f"{OUT}/tex"):          # pictures nobody wears any more
        if f.rsplit("_", 1)[0] not in st.book["layers"]:
            os.remove(f"{OUT}/tex/{f}")
    for f in os.listdir(f"{OUT}/piece"):
        if f[:-4] not in st.book["pieces"]:
            os.remove(f"{OUT}/piece/{f}")


if __name__ == "__main__":
    main(sys.argv[1:])
