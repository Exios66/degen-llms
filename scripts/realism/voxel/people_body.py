"""A dressed character opened up: which cells of a fine grid are body, what each cell of its surface is made of, where the pieces part.

Everything here works in the stance the figures were modelled in (metres, x to their left, y up, z to the front), on a grid of 5 mm that is symmetric about x = 0.
people_pieces.py cuts the pieces out of it, people.py writes them down."""
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree

import native
from sample import tones
from voxfile import coded, linear

G = .005  # metres a fine cell
LOW = np.array([-.8, -.02, -.45])
SHAPE = (320, 424, 180)
LIGHT = np.array([.2126, .7152, .0722])
SKIN, HAIR, DYE0, DYE1, OTHER = 0, 1, 2, 3, 4  # what a cell of the surface is; from OTHER on: its own colour
HEAD, CARD, EYE = 1, 2, 3  # parts of the mesh

hexed = lambda text: np.array([int(text[i:i + 2], 16) for i in (1, 3, 5)], float)


def lump(name):
    """the piece a bone belongs to"""
    side = name[-1] if name[-1] in "LR" else ""
    stem = name[:-1] if side else name
    for start, piece in (("thumb", "hand"), ("index", "hand"), ("middle", "hand"), ("ring", "hand"), ("little", "hand"), ("hand", "hand"), ("arm", "arm"), ("fore", "fore"), ("thigh", "thigh"), ("shin", "shin"), ("foot", "foot"), ("toe", "toe")):
        if stem.startswith(start):
            return piece + side
    return {"hips": "hips", "spine": "mid", "chest": "mid", "top": "top", "shoulder": "top", "neck": "neck"}.get(stem, "head")


def unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


def smooth(field, cells):
    return nd.gaussian_filter(field.astype(np.float32), cells, truncate=2.5)


def cached(make):
    def once(self, key):
        store = self.__dict__.setdefault("_" + make.__name__, {})
        if key not in store:
            store[key] = make(self, key)
        return store[key]
    return once


class Body:
    def __init__(self, name, raw, sheets):
        self.name = name
        head = json.loads((Path(raw) / f"{name}.json").read_text())
        data = (Path(raw) / f"{name}.raw").read_bytes()
        s = {k: np.frombuffer(data, np.dtype("<" + kind), size // np.dtype(kind).itemsize, at).reshape(-1, wide) for k, (at, size, kind, wide) in head["streams"].items()}
        self.who, self.figure = head["who"], head["figure"]
        self.bones = head["bones"]
        self.parent = head["parent"]
        self.joints = np.array(head["joints"]).reshape(-1, 3)
        self.v = s["position"].astype(float)
        self.uv = s["uv"] / 65535.
        self.part = s["part"][:, 0]
        self.solid_tris, self.card_tris = s["solid"], s["cards"]
        self.pieces = ["hips", "mid", "top", "neck", "head", *(p + q for q in "LR" for p in ("arm", "fore", "hand", "thigh", "shin", "foot", "toe"))]
        number = np.array([self.pieces.index(lump(b)) for b in self.bones])
        self.pull = np.zeros((len(self.v), len(self.pieces)), np.float32)
        for c in range(4):
            np.add.at(self.pull, (np.arange(len(self.v)), number[s["bones"][:, c]]), s["weights"][:, c] / 255)
        self.bone_pull = (s["bones"], s["weights"] / 255.)
        self.colour = Image.open(Path(sheets) / f"{name}_c.webp").convert("RGBA")
        self.mask = Image.open(Path(sheets) / f"{name}_m.webp").convert("RGB")
        self.colour = np.asarray(self.colour, np.float32) / 255
        self.mask = np.asarray(self.mask, np.float32) / 255
        self._surface()
        self._fill()
        self._paint()
        self._measure()

    def j(self, bone):
        return self.joints[self.bones.index(bone)]

    # ─── Cells the skin and the clothes go through ───

    def _look(self, tris, k, w):
        """picture and mask under points of triangles"""
        q = (self.uv[tris[k]] * w[..., None]).sum(1)
        dots = lambda sheet: sheet[np.minimum((q[:, 1] * sheet.shape[0]).astype(int), sheet.shape[0] - 1), np.minimum((q[:, 0] * sheet.shape[1]).astype(int), sheet.shape[1] - 1)]
        return dots(self.colour), dots(self.mask)

    def _surface(self):
        t = self.solid_tris
        tri, a, b = native.hits((self.v[t] - LOW) / G, SHAPE)
        on = np.nonzero(tri >= 0)
        k = tri[on]
        w = np.stack([1 - a[on] - b[on], a[on], b[on]], 1)
        paint, mask = self._look(t, k, w)
        self.cells = np.stack(on, 1)
        self.rgb = linear(paint[:, :3] * 255)
        self.kind = self.part[t[k, 0]]
        self.weight = (self.pull[t[k]] * w[..., None]).sum(1)
        self.skin, self.first, self.second = mask[:, 2] > .5, mask[:, 0] > .5, mask[:, 1] > .5
        self.at = (self.cells + .5) * G + LOW
        # Locks of hair are cards with holes; lashes are cards too and are drawn later.
        self.locks = np.zeros((0, 3), int)
        self.lock_rgb = np.zeros((0, 3))
        if len(self.card_tris):
            t = self.card_tris
            tri, a, b = native.hits((self.v[t] - LOW) / G, SHAPE, np.ones(len(t), bool), .5)
            on = np.nonzero(tri >= 0)
            k = tri[on]
            w = np.stack([1 - a[on] - b[on], a[on], b[on]], 1)
            paint, _ = self._look(t, k, w)
            cells = np.stack(on, 1)
            at = (cells + .5) * G + LOW
            eye = np.abs(self.j("eyeL"))
            lash = (np.abs(np.abs(at[:, 0]) - eye[0]) < .031) & (np.abs(at[:, 1] - eye[1]) < .026) & (at[:, 2] > eye[2] - .015)
            keep = (paint[:, 3] > .42) & ~lash
            self.locks, self.lock_rgb = cells[keep], linear(paint[keep, :3] * 255)

    # ─── The inside ───

    def _fill(self):
        shell = np.zeros(SHAPE, bool)
        c = self.cells
        shell[c[:, 0], c[:, 1], c[:, 2]] = True
        ring = np.ones((3, 1, 3), bool)
        full = shell.copy()
        for y in np.nonzero(shell.any((0, 2)))[0]:
            cut = nd.binary_closing(np.pad(shell[:, y], 2), np.ones((3, 3), bool), 2)[2:-2, 2:-2] | shell[:, y]
            full[:, y] = nd.binary_fill_holes(cut)
        self.shell, self.full = shell, full
        # A skirt: one closed ring round both legs a hand's width under the hips.
        hip = self.j("thighL")
        mid = SHAPE[0] // 2
        rows = lambda y: int((y - LOW[1]) / G)
        # Two legs of wide shorts that touch are no ring: that is as deep in the middle as it is at the sides.
        deep = lambda y: full[mid, y].sum() / max(1, full[:, y].any(0).sum())
        gone = next((y for y in range(rows(hip[1] - .1), rows(.01), -1) if deep(y) < .6), rows(.015))
        self.hem = LOW[1] + (gone + 1) * G if gone < rows(hip[1] - .17) else None
        if self.hem is not None:
            # Closed cloth without slits, that ends in a line.
            disc = np.hypot(*np.mgrid[-7:8, -7:8]) < 7.5
            first = rows(self.hem) + 5
            for y in range(rows(self.hem), rows(hip[1] - .1)):
                cut = full[:, max(y, first)]
                full[:, y] |= nd.binary_fill_holes(nd.binary_closing(np.pad(cut, 8), disc)[8:-8, 8:-8] | cut)
            self._drape(full, rows(self.hem), rows(hip[1] - .1))

    def _drape(self, full, low, high):
        """folds of a skirt in long straight runs: how far the cloth reaches in every direction, evened out along the way down, the same left and right"""
        if high - low < 12:
            return
        n, mid = 120, SHAPE[0] / 2
        z = np.nonzero(full[:, low:high].any((0, 1)))[0].mean()
        phi = np.arange(n) * 2 * np.pi / n
        r = np.arange(4, 90, .5)
        x, w = mid + r[None] * np.sin(phi)[:, None] - .5, z + r[None] * np.cos(phi)[:, None]
        reach = np.zeros((high - low, n))
        for i, y in enumerate(range(low, high)):
            on = nd.map_coordinates(full[:, y].astype(np.float32), [x, w], order=1) > .5
            reach[i] = np.where(on.all(1), len(r), np.argmin(on, 1)) * .5 + 4
        # Hands hang close by: nothing reaches farther out than its neighbours above and below on the whole.
        reach = (reach + np.roll(reach[:, ::-1], 1, 1)) / 2
        even = nd.gaussian_filter1d(np.pad(nd.median_filter(np.pad(reach, ((9, 9), (0, 0)), mode="edge"), (15, 1))[9:-9], ((0, 0), (6, 6)), mode="wrap"), 9, axis=0, mode="nearest")
        even = nd.gaussian_filter1d(even, .8, axis=1)[:, 6:-6]
        k = np.clip((high - low - np.arange(high - low)) / 14, 0, 1)[:, None]
        even = even * k + reach * (1 - k)
        X, Z = np.meshgrid(np.arange(SHAPE[0]) + .5 - mid, np.arange(SHAPE[2]) - z, indexing="ij")
        far, a = np.hypot(X, Z), (np.arctan2(X, Z) % (2 * np.pi)) * n / (2 * np.pi)
        near = far < 95
        for i, y in enumerate(range(low, high)):
            edge = np.interp(a, np.arange(n + 1), np.r_[even[i], even[i, 0]])
            full[:, y] = np.where(near, far < edge, full[:, y])

    # ─── What it is made of ───

    def _paint(self):
        who = self.who
        n = len(self.cells)
        kind = np.full(n, OTHER)
        body = self.kind == 0
        channels = {t["channel"]: t for t in who.get("tint", [])}
        kind[body & self.first] = DYE0 if 0 in channels else OTHER
        kind[body & self.second] = DYE1 if 1 in channels else OTHER
        kind[self.skin] = SKIN
        head = self.kind == HEAD
        kind[self.kind == EYE] = SKIN
        eye = self.j("eyeL")
        lum = self.rgb @ LIGHT
        if who.get("hair"):
            kind[head & self.first] = HAIR
        elif who["style"] not in ("bald", "scarf", "cap"):
            # Fair hair is painted like skin: it is where hair grows.
            y, z = self.at[:, 1] - eye[1], self.at[:, 2] - eye[2]
            kind[head & ((y > .062) | ((z < -.088) & (y > -.045)))] = HAIR
        face = head & (np.abs(self.at[:, 0]) < .058) & (self.at[:, 2] > eye[2] - .02) & (np.abs(self.at[:, 1] - eye[1] + .03) < .075)
        kind[face & (kind != HAIR)] = SKIN
        kind[head & (self.at[:, 1] < self.j("neck")[1] - .02) & (kind == SKIN)] = HAIR
        if who["style"] == "cap":
            # A cap that is as brown as skin is still a cap.
            y, z = self.at[:, 1] - eye[1], self.at[:, 2] - eye[2]
            kind[head & (kind == SKIN) & ((y > .058) | ((z < -.1) & (y > -.01)))] = OTHER
        self.beard_dark = None
        # Everything else in few clean colours.
        rest = kind == OTHER
        self.colours = np.zeros((0, 3))
        if rest.sum() > 30:
            lb, mid = tones(self.rgb[rest], 14, seed=3)
            lb, mid = merged(lb, mid)
            # Stockings and legs in the shade of a hem are legs.
            y = self.at[rest, 1]
            tan = lab_of(np.array([hexed(who["skin"])]))[0]
            for i, c in enumerate(lab_of(mid)):
                here = lb == i
                if here.any() and .11 < np.median(y[here]) < self.j("thighL")[1] - .05 and np.hypot(*c[1:]) > 12 and np.abs(np.arctan2(c[2], c[1]) - np.arctan2(tan[2], tan[1])) < .35 and abs(c[0] - tan[0]) < 24:
                    lb = np.where(here, SKIN - OTHER, lb)
            # A shirt as tan as its wearer would look like none: it and the brown of its own pattern become one clean cream shirt with a darker edge.
            up = [bool((lb == i).any()) and np.median(y[lb == i]) > self.j("thighL")[1] for i in range(len(mid))]
            lab = lab_of(mid)
            open_jacket = "casual" in who.get("tags", []) and any(t["name"] == "jacket" for t in who.get("tint", []))
            open_jacket &= any(u and np.linalg.norm(c - tan) < 24 for u, c in zip(up, lab))
            if open_jacket:
                for i, c in enumerate(lab):
                    if up[i] and np.hypot(*c[1:]) > 9 and np.abs(np.arctan2(c[2], c[1]) - np.arctan2(tan[2], tan[1])) < .5:
                        mid[i] = [233, 226, 210] if c[0] > tan[0] - 24 else [206, 196, 176]
            if who["style"] == "scarf" and who["sex"] == "m":
                # Red checks on white cloth would melt into pink: the scarf is white like the gown, a little warmer, its folds in sand.
                for i, c in enumerate(lab_of(mid)):
                    if c[1] > 4 and np.median(y[lb == i]) > self.j("thighL")[1]:
                        mid[i] = [236, 226, 204] if c[0] > 45 else [198, 176, 140]
            kind[rest] = OTHER + lb
            self.colours = mid
            if open_jacket:
                self._closed_shirt(kind, mid)
            if "tux" in who.get("tags", []) and 0 in channels:
                self._dinner_jacket(kind)
        self.matter = kind
        self.lum = lum

    def _closed_shirt(self, kind, tones_):
        """what shows between the halves of an open jacket: one even strip with straight edges, a darker collar along it"""
        light, dark = [int(np.abs(tones_ - c).sum(1).argmin()) + OTHER for c in ([233, 226, 210], [206, 196, 176])]
        side, y = np.abs(self.at[:, 0]), self.at[:, 1]
        ours = np.isin(kind, (DYE0, light, dark))
        top, low = self.j("neck")[1] - .01, self.j("thighL")[1] - .02
        front = ours & (self.at[:, 2] > .02) & (side < .14) & (y > low - .12) & (y < top)
        rows = np.arange(low, top - .02, .02)
        half = [.14 * np.mean(kind[front & (np.abs(y - h) < .02)] != DYE0) for h in rows]
        wide = np.clip(np.polyval(np.polyfit(rows, half, 2), np.clip(y, rows[0], rows[-1])), .026, .085)
        kind[front] = np.where(side < wide, light, DYE0)[front]
        kind[front & (side < wide) & (side > wide - .016) & (y > top - .2)] = dark
        # Elsewhere on the trunk the jacket is of one cloth.
        kind[ours & ~front & (kind != DYE0) & (y > low) & (y < top - .03) & (side < .3)] = DYE0

    def _dinner_jacket(self, kind):
        """a dinner jacket that takes a dye while the trousers stay black: sleeves and trunk of the dark cloth, down to a hem below the hip"""
        parts = [i for i, n in enumerate(self.pieces) if n.startswith(("arm", "fore", "hand"))]
        sleeve = self.weight[:, parts].sum(1) > .5
        flank = (np.abs(self.at[:, 1] - self.j("chest")[1]) < .06) & (np.abs(self.at[:, 0]) > .09) & ~sleeve
        cloth = int(np.bincount(kind[flank]).argmax())
        near = np.r_[[False] * OTHER, np.abs(self.colours - self.colours[cloth - OTHER]).sum(1) < 60][kind]
        kind[near & (self.kind != HEAD) & (sleeve | (self.at[:, 1] > self.j("thighL")[1] - .075))] = DYE0

    def votes(self, ban=(), only=None):
        """places of the surface and what each is made of, without the kinds that are banned"""
        key = (ban, only)
        if key not in self._votes:
            at, matter = np.concatenate([self.at, self.lock_at]), np.concatenate([self.matter, np.full(len(self.lock_at), HAIR)])
            keep = ~np.isin(matter, ban) if ban else np.ones(len(matter), bool)
            if only is not None:
                keep &= only(at)
            if keep.sum() < 30:
                keep[:] = True
            self._votes[key] = (cKDTree(at[keep]), matter[keep], None)
        return self._votes[key]

    # ─── Measures ───

    def _measure(self):
        self._votes = {}
        self.lock_at = (self.locks + .5) * G + LOW
        at, matter = self.at, self.matter
        hip, knee = self.j("thighL"), self.j("shinL")
        eye = self.j("eyeL")
        weight = self.weight
        head = self.pieces.index("head")
        # Whose a place is, head or trunk: as the nearest cell of the surface is.
        label = np.where(weight[:, head] > .5, 1, np.where((self.kind == HEAD) & (matter == SKIN) & (weight[:, self.pieces.index("neck")] > .3), 2, 0))
        upper = at[:, 1] > self.j("top")[1] - .02
        self._who = (cKDTree(np.concatenate([at[upper], self.lock_at])), np.concatenate([label[upper], np.ones(len(self.lock_at), int)]))
        self.crown = float(max(at[label == 1, 1].max(), np.percentile(self.lock_at[:, 1], 99.5) if len(self.lock_at) else 0))
        # A jacket or a long shirt: what is worn above hangs down over the hips, over something else.
        commonest = lambda m: int(np.bincount(m).argmax()) if len(m) else -1
        near = lambda low, high: (at[:, 1] > low) & (at[:, 1] < high) & (np.abs(at[:, 0]) < .3) & (weight[:, [self.pieces.index(q) for q in ("handL", "handR", "foreL", "foreR", "armL", "armR")]].sum(1) < .3)
        above, below = commonest(matter[near(hip[1] + .08, hip[1] + .2) & (matter != SKIN)]), commonest(matter[near(knee[1] + .02, knee[1] + .2)])
        self.jacket = self.jacket_matter = None
        if self.hem is None and above != below and above >= 0:
            low = np.percentile(at[near(knee[1], hip[1] + .2) & (matter == above), 1], 4)
            if low < hip[1] - .02:
                self.jacket, self.jacket_matter = float(low), above
        # Shoes and feet under a long hem are no part of it.
        ring = (at[:, 1] > max(self.hem or 0, .2)) & (at[:, 1] < hip[1])
        share = np.bincount(matter[ring], minlength=matter.max() + 1) / max(1, ring.sum())
        self.skirt_ban = tuple(int(k) for k in np.nonzero(share < .03)[0])
        flank = near(self.j("chest")[1] - .05, self.j("chest")[1] + .06) & (np.abs(at[:, 0]) > .09)
        self.coat = commonest(matter[flank])
        self.opening = self._opening()
        # How deep inside a cell lies: all round, and level with the floor.
        self.depth = np.zeros(SHAPE, np.float32)
        box = tuple(slice(max(0, int(u.min()) - 2), int(u.max()) + 3) for u in np.nonzero(self.full))
        self.depth[box] = nd.distance_transform_edt(self.full[box]).astype(np.float32) * G
        self.flat = np.full(SHAPE, 9, np.float32)
        for y in range(int((hip[1] + .14 - LOW[1]) / G)):
            self.flat[:, y] = nd.distance_transform_edt(np.pad(self.full[:, y], 1))[1:-1, 1:-1] * G
        self.floor = float(np.percentile(at[at[:, 1] < .04, 1], 1)) - G / 2
        # Neck: a clean column as thick as the skin that shows.
        n0 = self.j("neck")
        ring = (self.kind == HEAD) & (matter == SKIN) & (at[:, 1] > n0[1] + .012) & (at[:, 1] < n0[1] + .042)
        usual = {"m": (.060, .064), "f": (.051, .054), "c": (.046, .048)}[self.who["sex"]]
        if ring.sum() > 60:
            wide, z0, z1 = np.percentile(np.abs(at[ring, 0]), 97), *np.percentile(at[ring, 2], [3, 97])
            self.neck = (float(np.clip(wide, usual[0] * .93, usual[0] * 1.12)), float(np.clip((z1 - z0) / 2, usual[1] * .93, usual[1] * 1.1)), float(np.clip((z0 + z1) / 2, n0[2] - .02, n0[2] + .035)))
        else:
            self.neck = (*usual, float(n0[2]) + .008)
        # Legs that a skirt hides are there all the same.
        if self.hem is not None:
            foot = self.j("footL")
            line = np.array([[hip[1] + .06, .083, hip[0] - .004, hip[2]], [knee[1] + .2, .072, hip[0] * .5 + knee[0] * .5, hip[2] * .5 + knee[2] * .5], [knee[1], .055, knee[0], knee[2]], [foot[1], .038, foot[0], foot[2]], [0, .036, foot[0], foot[2]]])
            y = int((self.hem - .012 - LOW[1]) / G)
            cut = self.full[SHAPE[0] // 2:, y]
            if self.hem > .2 and cut.sum() > 40:
                x, z = np.nonzero(cut)
                r = np.sqrt(cut.sum() / np.pi) * G
                here = [np.interp(self.hem, line[::-1, 0], line[::-1, c]) for c in (1, 2, 3)]
                line[:, 1] *= np.clip(r / here[0], .8, 1.25)
                line[:, 2] += np.clip((x.mean() + .5) * G - here[1], -.02, .02)
                line[:, 3] += np.clip((z.mean() + .5) * G + LOW[2] - here[2], -.03, .03)
            self.leg_round = line[::-1]
        else:
            self.leg_round = None
        # Trouser legs belong to the shin, shoes to the foot; boots and bare feet part at the ankle.
        shin = commonest(matter[(at[:, 1] > .2) & (at[:, 1] < .32) & (at[:, 0] > 0)])
        low_cells = (at[:, 1] > .015) & (at[:, 1] < .09) & (at[:, 0] > 0)
        share = (matter[low_cells] == shin).mean() if low_cells.any() else 1
        self._shoe = None
        if shin != SKIN and share < .8 and self.hem is None:
            feet = (at[:, 1] < .2) & (at[:, 0] > 0)
            self._shoe = (cKDTree(at[feet]), nd_major(at[feet], matter[feet] != shin))

    def hemline(self):
        """where a shirt ends over trousers: (upper matter, lower matter, height by the angle round the body) with the ragged edge of the picture evened out, or None"""
        if not hasattr(self, "_hemline"):
            self._hemline = None
            hip, at, m = self.j("thighL")[1], self.at, self.matter
            trunk = self.weight[:, [self.pieces.index(q) for q in ("hips", "mid", "thighL", "thighR")]].sum(1) > .6
            most = lambda some: int(np.bincount(m[some]).argmax()) if some.sum() > 100 else -1
            up, down = most(trunk & (at[:, 1] > hip + .22) & (at[:, 1] < hip + .34)), most(trunk & (at[:, 1] > hip - .3) & (at[:, 1] < hip - .16))
            zone = trunk & (at[:, 1] > hip - .16) & (at[:, 1] < hip + .22)
            if self.hem is None and self.jacket is None and up != down and min(up, down) >= 0 and SKIN not in (up, down) and np.isin(m[zone], (up, down)).mean() > .8:
                n = 24
                sector = np.floor((np.arctan2(at[:, 0], at[:, 2]) / (2 * np.pi) + .5) * n).astype(int) % n
                rows = np.arange(hip - .16, hip + .22, G)
                line = np.zeros(n)
                for i in range(n):
                    some = zone & (sector == i)
                    y, high = at[some, 1], m[some] == up
                    line[i] = rows[np.argmin([(high & (y < r)).sum() + (~high & (y >= r)).sum() for r in rows])]
                line = (line + line[::-1]) / 2
                line = nd.uniform_filter1d(nd.median_filter(line, 7, mode="wrap"), 5, mode="wrap")
                self._hemline = up, down, line
        return self._hemline

    def wall(self, y):
        """where a skirt is at a height: front, back, half its width"""
        cut = self.full[:, int((y - LOW[1]) / G)]
        middle = np.nonzero(cut[SHAPE[0] // 2 - 6:SHAPE[0] // 2 + 6].any(0))[0]
        if not len(middle):
            middle = np.nonzero(cut.any(0))[0]
        # Hands hang beside it at the same height.
        half = cut[SHAPE[0] // 2:].any(1) | cut[:SHAPE[0] // 2][::-1].any(1)
        gone = np.nonzero(~half & (np.arange(len(half)) > 16))[0]
        return (middle.max() + 1) * G + LOW[2], middle.min() * G + LOW[2], float(gone[0] * G)

    def _opening(self):
        """the V of a jacket or a waistcoat: rows of (height, half its width) from the bottom up, or None"""
        at, matter = self.at, self.matter
        chest = self.j("chest")[1]
        front = (at[:, 2] > .03) & (np.abs(at[:, 0]) < .13) & (at[:, 1] > chest - .22) & (at[:, 1] < self.j("neck")[1] + .02) & (self.kind == 0)
        rows = []
        for y in np.arange(self.j("neck")[1] - .015, chest - .22, -.0125):
            here = front & (np.abs(at[:, 1] - y) < .00625)
            other = here & (matter != self.coat) & (np.abs(at[:, 0]) < .11)
            if here.sum() < 8:
                continue
            if other.sum() < 3:
                break
            rows.append((y, float(np.percentile(np.abs(at[other, 0]), 92))))
        return np.array(rows[::-1]) if len(rows) > 5 else None

    def region(self, p, name):
        """whose the places are: "head" or "top" (the trunk without the neck that shows)"""
        out = np.zeros(len(p), int)
        some = (p[:, 1] > self.j("top")[1]) & (np.abs(p[:, 0]) < .3)
        if some.any():
            tree, label = self._who
            _, k = tree.query(p[some], 5)
            votes = label[k]
            out[some] = np.where((votes == 1).sum(1) > 2, 1, np.where((votes == 2).sum(1) > 2, 2, 0))
        return out == 1 if name == "head" else out == 0

    def shoe(self, p):
        foot = self.j("footL")
        q = np.abs(p[:, :1]) * [[1, 0, 0]] + p * [0, 1, 1]
        if self._shoe is None:
            return (q - foot - [0, .012, 0]) @ unit([0, -1, .35]) > 0
        out = p[:, 1] < .17
        tree, label = self._shoe
        _, k = tree.query(q[out], 7)
        out[out] = label[k].mean(1) > .5
        return out

    def cuff(self):
        """how far past the wrist the sleeve goes"""
        d = unit(self.j("handL") - self.j("foreL"))
        far = (self.at - self.j("handL")) @ d
        near = (np.abs(far) < .05) & (np.linalg.norm(self.at - self.j("handL"), axis=1) < .09)
        cloth = near & (self.matter != SKIN)
        return float(np.clip(np.percentile(far[cloth], 96), -.03, .02)) + .002 if cloth.sum() > 40 else .0

    # ─── Head ───

    def face_front(self, h, eye):
        """the front of the face, smooth and even, with a nose of cubes. -> function(places, skull) -> skull"""
        xs, ys = np.arange(-7, 7), np.arange(-13, 6)
        depth = np.full((len(xs), len(ys)), np.nan)
        top = self.full
        for i, x in enumerate(xs):
            for k, y in enumerate(ys):
                a = [int(((x + e) * h - LOW[0]) / G) for e in (0, .5)]
                r = [int((eye[1] + (y + e) * h - LOW[1]) / G) for e in (0, .5)]
                col = top[np.ix_(a, r)].any((0, 1)) | top[::-1][np.ix_(a, r)].any((0, 1))
                z = np.nonzero(col)[0]
                if len(z):
                    depth[i, k] = (z[-1] + 1) * G + LOW[2]
        X, Y = np.meshgrid((xs + .5) * h, (ys + .5) * h, indexing="ij")
        nose = (np.abs(X) < .023) & (Y > -.058) & (Y < .012)
        mouth_side = np.abs(X) < .056
        good = ~np.isnan(depth) & ~nose & mouth_side & (Y > -.105)
        terms = lambda x, y: np.stack([np.ones_like(x), x ** 2, x ** 4, y, y ** 2, y ** 3, x ** 2 * y], -1)
        A = terms(X[good] * 10, Y[good] * 10)
        fit = np.linalg.lstsq(A, depth[good], rcond=None)[0]
        even = terms(X * 10, Y * 10) @ fit
        shape = np.where(mouth_side & (Y > -.105), even, depth)
        front = np.rint(shape / h)
        # The forehead goes over into the head as it is.
        for y, share in ((3, .3), (4, .7), (5, 1.)):
            row = ys == y
            front[:, row] = np.where(np.isnan(depth[:, row]), front[:, row], np.rint((even * (1 - share) + depth * share)[:, row] / h))
        bump = np.zeros_like(front)
        put = lambda x, y, n: bump.__setitem__((np.isin(xs, [x, -1 - x]), ys == y), n)
        profile = {"m": (0, 1, 1, 2, 2), "f": (0, 1, 1, 2), "c": (0, 1, 1)}[self.who["sex"]]
        for y, n in enumerate(profile):
            put(0, -y, n)
        low = 1 - len(profile)
        put(1, low, 1)
        if self.who["sex"] == "m":
            put(1, low + 1, 1)
        self.nose_low = low
        front = front + bump
        eye_y = eye[1]

        def face(p, skull):
            i, k = np.floor(p[:, 0] / h + 7 + 1e-6).astype(int), np.floor((p[:, 1] - eye_y) / h + 13 + 1e-6).astype(int)
            inside = (i >= 0) & (i < 14) & (k >= 0) & (k < 19) & (p[:, 2] > 0)
            f = np.full(len(p), np.nan)
            f[inside] = front[i[inside], k[inside]]
            known = ~np.isnan(f)
            return np.where(known, np.where(p[:, 2] / h < np.nan_to_num(f), skull | (p[:, 2] > .02), False), skull)
        coarse = h > .012
        return (lambda p, skull: skull) if coarse else face

    def before_face(self, p):
        eye = self.j("eyeL")
        return (np.abs(p[:, 0]) < .064) & (p[:, 1] < eye[1] + np.where(np.abs(p[:, 0]) < .056, .034, 0)) & (p[:, 1] > eye[1] - .14) & (p[:, 2] > eye[2] - np.where(np.abs(p[:, 0]) < .056, .035, .045))

    @cached
    def hair_field(self, h):
        """hair as one solid: locks are given a body, gaps between them closed"""
        out = np.zeros(SHAPE, np.float32)
        hair = np.zeros(SHAPE, bool)
        c = self.locks
        if len(c):
            hair[c[:, 0], c[:, 1], c[:, 2]] = True
        if not hair.any():
            return out
        low, high = [np.maximum(np.array([u.min() for u in np.nonzero(hair)]) - 14, 0), np.array([u.max() for u in np.nonzero(hair)]) + 15]
        box = tuple(slice(a, b) for a, b in zip(low, high))
        skull = self.full[box]
        some = nd.binary_dilation(hair[box], nd.generate_binary_structure(3, 1))
        ball = np.linalg.norm(np.stack(np.meshgrid(*[np.arange(-3, 4)] * 3, indexing="ij")), axis=0) < 3.3
        closed = nd.binary_closing(np.pad(some | skull, 5), ball)[5:-5, 5:-5, 5:-5] & (some | nd.binary_dilation(some, ball))
        # What hangs over the shoulders lies on them, and is as deep as a lock is: 2.5 cm.
        fall = int((self.j("head")[1] - .06 - LOW[1]) / G) - low[1]
        if fall > 0:
            hang = closed[:, :fall]
            back = np.zeros_like(hang)
            for k in range(6):
                back[..., :hang.shape[2] - k] |= hang[..., k:]
            closed[:, :fall] = nd.binary_closing(np.pad(back, 5), ball)[5:-5, 5:-5, 5:-5] | back
            # At the nape locks lie thinly over the collar: there nothing may show through.
            if (self.lock_at[:, 1] < self.j("head")[1] - .105).sum() > 400:
                near = nd.distance_transform_edt(~np.pad(closed, 10)) <= 8
                shut = (nd.distance_transform_edt(near) > 8)[10:-10, 10:-10, 10:-10]
                behind = int((self.j("head")[2] + .01 - LOW[2]) / G) - low[2]
                closed[:, :fall + 24, :behind] |= shut[:, :fall + 24, :behind]
        out[box] = smooth(closed, .55 * h / G)
        return out

    # ─── Hands ───

    def hand_axes(self):
        out = unit(self.j("middle1L") - self.j("handL"))
        across = self.j("index1L") - self.j("little1L")
        back = np.cross(across, out)
        back = unit(back - out * (back @ out))
        return out, back

    def hand_mesh(self):
        if not hasattr(self, "_hand"):
            t = self.solid_tris
            mine = (self.pull[:, self.pieces.index("handL")][t] > .35).all(1)
            tris = t[mine]
            third = np.full((len(tris), 3), 1 / 3)
            _, mask = self._look(tris, np.arange(len(tris)), third)
            used, tris = np.unique(tris, return_inverse=True)
            tris = tris.reshape(-1, 3)
            self._hand = dict(used=used, tris=tris, matter=np.where(mask[:, 2] > .5, SKIN, OTHER))
        return self._hand

    def bent(self, pose):
        """all points with the left hand's fingers bent; pose: turns as vectors, thumb to little finger, three joints each"""
        from people_pieces import rotation
        ids, w = self.bone_pull
        moves = {}
        pose = np.asarray(pose, float).reshape(5, 3, 3)
        for f, finger in enumerate(("thumb", "index", "middle", "ring", "little")):
            turn, shift = np.eye(3), np.zeros(3)
            for k in range(3):
                at = self.j(f"{finger}{k + 1}L")
                place = turn @ at + shift
                turn = turn @ rotation(pose[f, k])
                shift = place - turn @ at
                moves[self.bones.index(f"{finger}{k + 1}L")] = (turn, shift)
        out = np.zeros_like(self.v)
        for c in range(4):
            part = self.v.copy()
            for b, (r, s) in moves.items():
                m = ids[:, c] == b
                part[m] = self.v[m] @ r.T + s
            out += part * w[:, c:c + 1]
        return out


def nd_major(at, flag, near=.012):
    """a yes or no that most of the neighbours share"""
    tree = cKDTree(at)
    _, k = tree.query(at, 25)
    return flag[k].mean(1) > .5


def merged(label, colours, near=26.):
    """tones the eye cannot tell apart from a few metres become one; crumbs go to the nearest"""
    while len(colours) > 1:
        size = np.bincount(label, minlength=len(colours)).astype(float)
        lab = lab_of(colours)
        d = np.linalg.norm(lab[:, None] - lab[None], axis=-1) + np.eye(len(colours)) * 1e9
        few = np.minimum(size[:, None], size[None])
        d = d * np.where(few < .004 * len(label), .25, 1.)
        a, b = np.unravel_index(np.argmin(d), d.shape)
        if d[a, b] > near * .5:
            break
        a, b = (a, b) if size[a] >= size[b] else (b, a)
        if size[b] > size[a] * .25:
            colours = colours.copy()
            colours[a] = (colours[a] * size[a] + colours[b] * size[b]) / (size[a] + size[b])
        label = np.where(label == b, a, label)
        keep = [i for i in range(len(colours)) if i != b]
        new = np.zeros(len(colours), int)
        new[keep] = np.arange(len(keep))
        label, colours = new[label], colours[keep]
    return label, colours


def lab_of(rgb):
    """sRGB 0..255 -> L, a, b"""
    a = linear(rgb) @ np.array([[.4124, .2126, .0193], [.3576, .7152, .1192], [.1805, .0722, .9505]]) / [.9505, 1, 1.089]
    f = np.where(a > .008856, np.cbrt(np.maximum(a, 1e-9)), 7.787 * a + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
