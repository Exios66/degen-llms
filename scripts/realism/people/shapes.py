"""Who the bodies are: one grown man and one grown woman, and the directions in which they can be changed."""
import numpy as np

from body import INDEX, NAMES, Rig, fit, macro

RACE = (0.12, 0.12, 0.76)
SEX = {
    "m": dict(sex="male", age=0.57, weight=0.5, muscle=0.62, height=0.55, proportions=0.88),
    "f": dict(sex="female", age=0.545, weight=0.47, muscle=0.52, height=0.5, proportions=0.9, cup=0.5, firm=0.62),
}
TALL = {"m": 1.79, "f": 1.70}
NARROW = {"m": 0.027, "f": 0.014}      # metres a side
ARMS = {"arm", "armTwist", "fore", "foreTwist", "hand"} | {f + k for f in ("thumb", "index", "middle", "ring", "little") for k in "123"}
AXES = {
    "heavy": dict(weight=1.0), "thin": dict(weight=0.08), "old": dict(age=0.88),
    "african": dict(race=(1, 0, 0)), "asian": dict(race=(0, 1, 0)),
}
HEAD_ONLY = ("african", "asian", "old")
BELLY = {"stomach/stomach-pregnant-incr": 0.75, "stomach/stomach-tone-decr": 0.6}

# Faces: small mixtures of MakeHuman's face sliders, each a person of their own.
FACES = {
    "m": [
        {"head/head-square": .7, "chin/chin-width-incr": .5, "nose/nose-scale-vert-incr": .4, "chin/chin-jaw-drop-incr": .4, "eyebrows/eyebrows-trans-down": .4},
        {"head/head-oval": .8, "nose/nose-hump-incr": .7, "nose/nose-scale-depth-incr": .5, "cheek/l-cheek-bones-incr": .6, "cheek/r-cheek-bones-incr": .6, "mouth/mouth-scale-horiz-incr": .4},
        {"head/head-round": .8, "nose/nose-scale-horiz-incr": .6, "nose/nose-point-up": .5, "cheek/l-cheek-volume-incr": .8, "cheek/r-cheek-volume-incr": .8, "chin/chin-height-decr": .4},
        {"head/head-rectangular": .7, "forehead/forehead-trans-backward": .5, "chin/chin-prominent-incr": .6, "nose/nose-base-down": .5, "mouth/mouth-scale-horiz-decr": .3, "chin/chin-cleft-incr": .8},
        {"head/head-triangular": .7, "nose/nose-width1-incr": .6, "mouth/mouth-lowerlip-volume-incr": .6, "mouth/mouth-upperlip-volume-incr": .5, "eyebrows/eyebrows-angle-up": .5},
    ],
    "f": [
        {"head/head-oval": .7, "cheek/l-cheek-bones-incr": .7, "cheek/r-cheek-bones-incr": .7, "mouth/mouth-lowerlip-volume-incr": .6, "nose/nose-scale-horiz-decr": .4},
        {"head/head-round": .7, "nose/nose-point-up": .6, "cheek/l-cheek-volume-incr": .6, "cheek/r-cheek-volume-incr": .6, "chin/chin-width-decr": .3, "nose/nose-scale-vert-decr": .4},
        {"head/head-diamond": .7, "nose/nose-scale-vert-incr": .4, "nose/nose-hump-incr": .4, "mouth/mouth-scale-horiz-incr": .5, "chin/chin-prominent-incr": .4},
        {"head/head-invertedtriangular": .6, "eyebrows/eyebrows-angle-up": .6, "mouth/mouth-upperlip-volume-incr": .7, "chin/chin-height-incr": .3, "forehead/forehead-scale-vert-incr": .4},
        {"head/head-square": .5, "nose/nose-scale-horiz-incr": .5, "mouth/mouth-scale-horiz-incr": .4, "chin/chin-width-incr": .4, "cheek/l-cheek-inner-decr": .6, "cheek/r-cheek-inner-decr": .6},
    ],
}
EXPRESSIONS = {
    "blink": {"eye-left-closure": 1, "eye-right-closure": 1},
    "open": {"mouth-open": 0.55, "mouth-depression": 0.25},
    "smile": {"mouth-corner-puller": 0.75, "mouth-retraction": 0.35, "mouth-parling": 0.35, "eye-left-slit": 0.35, "eye-right-slit": 0.35},
    "brow": {"eyebrows-left-up": 0.8, "eyebrows-right-up": 0.8, "eyebrows-left-inner-up": 0.5, "eyebrows-right-inner-up": 0.5},
}


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


class Shape:
    """All points of MakeHuman's body for one sex, in metres with the feet on the floor, and its axes."""

    def __init__(self, data, rig, key):
        self.data, self.rig, self.key = data, rig, key
        n = SEX[key]
        raw = {None: data.shaped(macro(race=RACE, **n))}
        for a, change in AXES.items():
            raw[a] = data.shaped(macro(**{"race": RACE, **n, **change}))
        w = macro(race=RACE, **n)
        raw["belly"] = data.shaped({**w, **BELLY})
        for i, f in enumerate(FACES[key]):
            for t in f:
                assert t in data.names(), t
            raw[f"face{i}"] = data.shaped({**w, **f})
        self.expr = {}
        for e, units in EXPRESSIONS.items():
            x = dict(w)
            for r, share in zip(("african", "asian", "caucasian"), RACE):
                for u, k in units.items():
                    t = f"expression/units/{r}/{u}"
                    assert t in data.names(), t
                    x[t] = share * k
            raw["fx." + e] = data.shaped(x)
        base = raw[None]
        skin = data.base["regions"] != 255
        feet, top = base[skin, 1].min(), base[skin, 1].max()
        self.scale = TALL[key] / (top - feet)
        self.raw = raw
        self.origin = {a: np.array([0, v[skin, 1].min() if a not in ("fx.blink",) else feet, 0]) for a, v in raw.items()}
        neck = smooth(5.6, 6.3, base[:, 1])[:, None]
        # MakeHuman's shoulders are a hand too wide for people in evening clothes: arms and shoulders move in
        inward = rig.W[:, [i for i, b in enumerate(NAMES) if b[:-1] in ARMS]].sum(1) + 0.35 * rig.W[:, [INDEX["shoulderL"], INDEX["shoulderR"]]].sum(1)
        shift = np.zeros_like(base)
        shift[:, 0] = -np.sign(base[:, 0]) * inward * NARROW[key] / self.scale
        raw = {a: v + shift for a, v in raw.items()}
        self.raw, base = raw, raw[None]
        self.v = self._m(base, None)
        self.axes, self.face = {}, {}
        for a, v in raw.items():
            if a is None:
                continue
            d = self._m(v, a) - self.v
            if a in HEAD_ONLY or a.startswith("face"):
                # Only the head: the neck keeps its place, the rest its measure. The head sits where the neck ends.
                i = rig.at[5]
                d = (d - d[i].mean(0)) * neck
            if a.startswith("fx."):
                self.face[a[3:]] = d * neck
            else:
                self.axes[a] = d
        self.joints = rig.joints(self.v)
        self.joint_axes = {a: rig.joints(self.v + d) - self.joints for a, d in self.axes.items()}

    def _m(self, v, a):
        return (v - self.origin[a]) * self.scale

    def wear(self, proxy, axes=True):
        """A garment of the package on this body: points, axes, expressions, skin weights."""
        v = self._m(fit(proxy, self.raw[None]), None)
        ax, fx = {}, {}
        refs = proxy[1]["refs"].reshape(-1, 3).astype(int)
        ws = proxy[1]["weights"].reshape(-1, 3)
        for a in self.axes:
            if a in HEAD_ONLY or a.startswith("face"):
                ax[a] = (self.axes[a][refs] * ws[:, :, None]).sum(1)
            else:
                ax[a] = self._m(fit(proxy, self.raw[a]), a) - v
        for e in self.face:
            fx[e] = (self.face[e][refs] * ws[:, :, None]).sum(1)
        W = (self.rig.W[refs] * np.clip(ws, 0, None)[:, :, None]).sum(1)
        return v, ax, fx, W / W.sum(1, keepdims=True)


def shapes(data):
    rig = Rig(data)
    return rig, {k: Shape(data, rig, k) for k in SEX}
