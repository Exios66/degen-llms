"""The colours of a character: a short list of chosen tones, and which cube gets which. Faces are drawn by the game (docs/js/gfx/figure-face.js) on cubes that are
marked here; beards, too."""
import numpy as np
from scipy import ndimage as nd
from scipy.spatial import cKDTree

import native
from people_body import DYE0, DYE1, G, HAIR, HEAD, LOW, OTHER, SKIN, hexed, lab_of
from voxfile import coded, linear

LIGHT = np.array([.2126, .7152, .0722])
# Lightness of the painted skin -> the tone we give it: even, natural, neither orange nor grey.
SKINS = [(17, "#443026"), (26, "#5f4536"), (36, "#7c5c49"), (46, "#9d7760"), (54, "#ba937a"), (61, "#d2ac93"), (67, "#e0c0aa"), (74, "#ebd2c1")]
EYES, MOUTH = ((-7, 7), (-2, 5)), ((-4, 4), (-11, -5))  # cubes of the face that are drawn: columns, rows seen from the eyes


def natural(skin):
    """our tone for a skin of the library"""
    level = lab_of(np.array([skin]))[0, 0]
    at = [s[0] for s in SKINS]
    return np.array([np.interp(level, at, [hexed(s[1])[c] for s in SKINS]) for c in range(3)])


class Paint:
    """tones: number (from 1) -> dict(rgb, rough, metal, dye, light, zone); the zones are painted by the game: eyes, mouth, beard, cheek"""
    def __init__(self, body):
        self.b, self.list, self.known = body, [], {}
        who = body.who
        skin = natural(hexed(who["skin"]))
        self.skin = [self.tone(skin, "skin", zone="skin", light=k) for k in (1., .88)]
        self.cheek = self.tone(skin, "skin", zone="cheek")
        self.beard = self.tone(skin, "skin", zone="beard")
        self.nail = self.tone(skin, "skin", zone="skin", light=1.05)
        hair = who.get("hair")
        lock = hexed(hair["default"]) if hair else self.fair()
        self.hair = [self.tone(lock, "hair", dye=2, light=k) for k in (1., .72, 1.35)]
        self.hair_rgb = lock
        self.dyes = {}
        for t in who.get("tint", []):
            rgb = hexed(t["default"])
            self.dyes[DYE0 + t["channel"]] = [self.tone(rgb, "cloth", dye=t["channel"], light=k) for k in (1., .8, 1.32, .55)]
        self.others = [self.tone(chosen(c), "cloth") for c in body.colours]
        self.leather = [self.tone(chosen(c), "leather") for c in body.colours]
        # A jacket with lapels, or a waistcoat over a shirt.
        named = {t["name"] for t in who.get("tint", [])}
        tags = set(who["tags"])
        self.vest = "waistcoat" in named and "staff:housekeeper" not in tags
        self.suit = bool(tags & {"suit", "tux"}) or ("jacket" in named and bool(tags & {"business"}))
        if body.coat >= OTHER:
            rgb = chosen(body.colours[body.coat - OTHER])
            self.coat = [self.tone(rgb, "cloth", light=k) for k in (1., .8, 1.32, .55)]
        else:
            self.coat = self.dyes.get(body.coat)
        self.collar = self.white()

    def tone(self, rgb, stuff, dye=None, light=1., zone=None, cell=None):
        key = (tuple(np.round(rgb).astype(int)), stuff, dye, light, zone, cell)
        if key not in self.known:
            self.list.append(dict(rgb=[int(v) for v in np.clip(np.round(rgb), 0, 255)], stuff=stuff, dye=dye, light=light, zone=zone, cell=cell))
            self.known[key] = len(self.list)
        return self.known[key]

    def settle(self, grid, least=9):
        """single odd cubes of cloth take the tone round them"""
        plain = np.zeros(65536, np.uint16)
        for i, t in enumerate(self.list, 1):
            plain[i] = 1 if t["zone"] in (None, "skin") and t["stuff"] != "button" and t["light"] in (1., .88) else 0
        grid = np.ascontiguousarray(grid)
        solid = grid == 65535
        grid[solid] = 0
        old = grid.copy()
        native.tidy(grid, plain, 2)
        grid = np.where(plain[old] == 0, old, grid).astype(np.uint16)
        # So do small crumbs of another tone.
        near = np.ones((3, 3, 3), bool)
        for t in np.unique(grid):
            if not t or not plain[t]:
                continue
            lumps, many = nd.label(grid == t, near)
            if many < 2:
                continue
            for i in np.nonzero(np.bincount(lumps.ravel())[1:] < least)[0] + 1:
                at = np.argwhere(lumps == i)
                a, z = np.maximum(at.min(0) - 1, 0), at.max(0) + 2
                box = tuple(slice(u, v) for u, v in zip(a, z))
                own = lumps[box] == i
                rim = grid[box][nd.binary_dilation(own, near) & ~own]
                rim = rim[plain[rim] > 0]
                if len(rim):
                    grid[box][own] = np.bincount(rim).argmax()
        grid[solid] = 65535
        return np.ascontiguousarray(grid)

    def tailor(self, cut, p, need, tone, s):
        """lapels, buttons, seams and pockets: what makes a jacket out of a dark shape"""
        b = self.b
        if b.opening is None or self.coat is None or not (self.suit or self.vest) or s > .03:
            return tone
        plain, dark, light, deep = self.coat
        tone = self.shirt(p, need, tone, s)
        ix = np.nonzero(need & (tone == plain) & (p[:, 2] > .02))[0]
        q = p[ix]
        x, y = np.abs(q[:, 0]), q[:, 1]
        end = b.opening[0, 0]
        new = np.full(len(ix), plain, np.uint16)
        wide = np.interp(y, b.opening[:, 0], b.opening[:, 1])
        if self.suit:
            broad = np.interp(y, [end, end + .1, end + .24], [.012, .034, .044])
            lapel = (y > end - .005) & (x < wide + broad + s * .5) & (x < .125)
            new[lapel] = light
            new[(y > end - .005) & (x >= wide + broad + s * .5) & (x < wide + broad + s * 1.5) & (x < .13)] = deep
            hip = cut.joint["thigh"][1]
            row = lambda h: np.abs(y - h) < s * .5
            new[row(hip + .055) & (x > .062) & (x < .128)] = deep
            # A handkerchief in the breast pocket, on their left.
            if s < .02:
                new[(np.abs(y - (end + .105)) < s) & (q[:, 0] > .083) & (q[:, 0] < .083 + 3 * s) & (new == plain)] = self.tone([232, 230, 224], "cloth")
        seam = (y < end) & (q[:, 0] > 0) & (q[:, 0] < s) & (y > (b.jacket or -9))
        new[seam] = deep
        if s < .02:
            for k in range(2 if self.suit else 4):
                at = end - .03 - k * (.085 if self.suit else .055)
                new[(np.abs(y - at) < s * .5) & (q[:, 0] < 0) & (q[:, 0] > -s)] = self.tone([150, 136, 110], "button")
        tone[ix] = new
        return tone

    def white(self):
        """the shirt under a jacket or waistcoat, if it has a collar"""
        b = self.b
        if b.opening is None or self.coat is None or not (self.suit or self.vest):
            return None
        rows, side = b.opening, np.abs(b.at[:, 0])
        m = b.matter[(b.at[:, 2] > .03) & (b.at[:, 1] > rows[0, 0]) & (b.at[:, 1] < b.j("neck")[1] - .03) & (b.matter != b.coat) & (b.matter != HAIR) & (side > .022) & (side < .07)]
        m = int(np.bincount(m).argmax()) if len(m) else SKIN
        return None if m == SKIN else self.table()[m]

    def shirt(self, p, need, tone, s):
        """the V of the jacket with straight edges, in it the shirt, on it the tie"""
        b = self.b
        tone = tone.copy()
        rows = b.opening
        end, top = rows[0, 0], min(rows[-1, 0], b.j("neck")[1] - .03)
        edge = np.maximum.accumulate(np.convolve(np.pad(rows[:, 1], 2, mode="edge"), np.ones(5) / 5, "valid"))
        ix = np.nonzero(need & (p[:, 2] > .02) & (p[:, 1] > end - s) & (p[:, 1] < top) & (np.abs(p[:, 0]) < .125))[0]
        x, y = np.abs(p[ix, 0]), p[ix, 1]
        inside = x < np.interp(y, rows[:, 0], edge)
        at, matter = b.at, b.matter
        front = (at[:, 2] > .03) & (at[:, 1] > end) & (at[:, 1] < top) & (matter != b.coat) & (matter != HAIR)
        common = lambda m: int(np.bincount(m).argmax()) if len(m) else SKIN
        side = np.abs(at[:, 0])
        shirt = common(matter[front & (side > .022) & (side < .07)])
        middle = front & (side < .012)
        tie = common(matter[middle & (matter != shirt)])
        table = self.table()
        now = tone[ix]
        now[inside & (now == self.coat[0])] = table[shirt]
        now[~inside & (now != self.coat[0])] = self.coat[0]
        long = middle & (matter == tie)
        if tie != shirt and long.sum() > 60 and np.ptp(np.percentile(at[long, 1], [3, 97])) > .1:
            high = np.percentile(at[long, 1], 98)
            k = (high - y) / .0125
            half = np.where(k < 2.2, .024, np.where(k < 3.4, .0124, np.interp(k, [3.4, 7, 14], [.0245, .0252, .0372])))
            now[inside & (now != table[SKIN])] = table[shirt]
            now[inside & (y < high + .004) & (x < np.maximum(half, s * .6))] = table[tie]
            now[inside & (np.abs(k - 2.9) < .6) & (x < .0124)] = self.tone(self.list[table[tie] - 1]["rgb"], "cloth", light=.72)
        tone[ix] = now
        return tone

    def fair(self):
        b = self.b
        if b.who["style"] == "scarf":
            return np.array([58., 42., 32.])
        m = b.matter == HAIR
        rgb = b.lock_rgb if len(b.lock_rgb) > 200 else b.rgb[m] if m.sum() > 50 else np.array([linear([120, 90, 60])])
        return np.clip(coded(np.median(rgb, 0)) * 1.12, 0, 255)

    def table(self):
        """matter of the surface -> tone"""
        n = OTHER + len(self.others)
        out = np.zeros(n, np.uint16)
        out[SKIN], out[HAIR] = self.skin[0], self.hair[0]
        for d in (DYE0, DYE1):
            out[d] = self.dyes[d][0] if d in self.dyes else self.skin[0]
        out[OTHER:] = self.others
        return out

    def of(self, matter, p, body, size):
        return self.table()[matter]

    def lining(self, b):
        d = self.dyes.get(DYE0)
        return d[1 if b.hem and b.hem < .3 else 3] if d else self.others[int(np.bincount(b.matter[b.matter >= OTHER] - OTHER).argmax())]

    # ─── Head ───

    def head(self, cut, p, need, h, eye):
        b = self.b
        out = np.zeros(len(p), np.uint16)
        ix = np.nonzero(need)[0]
        q = p[ix]
        tree, matter, _ = b.votes()
        _, k = tree.query(q, 9)
        got = matter[k]
        votes = np.array([np.bincount(row, minlength=b.matter.max() + 2).argmax() for row in got])
        # A clean hairline.
        near = cKDTree(q)
        some = near.query(q, 13, distance_upper_bound=2.3 * h)[1]
        flag = votes == HAIR
        for _ in range(3):
            pad = np.append(flag, False)
            most = pad[some].sum(1) / (some < len(q)).sum(1)
            flag = np.where(most > .56, True, np.where(most < .44, False, flag))
        votes = np.where(flag, HAIR, np.where(votes == HAIR, SKIN, votes))
        votes[~cut.solid(q, h) & (cut.field(b.hair_field(h), q) > .5) & (b.who["style"] != "scarf")] = HAIR
        if len(b.locks) and b.who["style"] != "scarf":
            votes[(q[:, 1] < eye[1] - .1) & (votes != SKIN)] = HAIR
            # Skin that lies outside of a lock is none: seen between two locks it would hang in the air.
            lock = np.nonzero(votes == HAIR)[0]
            odd = np.nonzero((votes == SKIN) & (np.abs(q[:, 0]) > .05) & (q[:, 1] < eye[1] - .03) & (q[:, 2] > b.j("head")[2] - .03))[0]
            if len(lock) and len(odd):
                inward = cKDTree(q[lock])
                for step in range(1, 7):
                    d, _ = inward.query(q[odd] - np.sign(q[odd, :1]) * [[step * h, 0, 0]])
                    votes[odd[d < h * 1.1]] = HAIR
        tone = self.table()[votes]
        c = np.floor((q - eye) / h + 1e-6).astype(int)
        hair = votes == HAIR
        tone[hair] = self.strands(q[hair], h)
        front = np.zeros(len(q), bool)
        # The frontmost cube of every column of the face.
        far = {}
        for i, (x, y, z) in enumerate(c):
            if z > 0 and far.get((x, y), (-99, 0))[0] < z:
                far[(x, y)] = (z, i)
        front[[i for _, i in far.values()]] = True
        skin = (tone == self.skin[0]) | (tone == self.skin[1])
        fine = h < .012
        step = 1 if fine else 2 if h < .03 else 4
        for i in np.nonzero(front)[0]:
            x, y, z = c[i]
            if hair[i] and y > (1 if fine else 0):
                continue
            for zone, ((x0, x1), (y0, y1)) in (("eyes", EYES), ("mouth", MOUTH)):
                if x0 <= x * step < x1 and y0 <= y * step < y1 or (not fine and x0 <= x * step < x1 and y0 < (y + 1) * step <= y1):
                    tone[i] = self.tone([0, 0, 0], "skin", zone=f"{zone}{step}", cell=(int(x), int(y)))
                    break
            else:
                if fine and skin[i] and y == b.nose_low and -2 <= x <= 1:
                    tone[i] = self.skin[1]
                elif fine and skin[i] and -5 <= y <= -3 and (3 <= x <= 5 or -6 <= x <= -4):
                    tone[i] = self.cheek
        # Jaw and chin: where a beard grows.
        w = np.abs(q[:, 0])
        y = (q[:, 1] - eye[1])
        z = q[:, 2] - b.j("eyeL")[2]
        jaw = skin & (y < -.055 + .0 * w) & (y > -.15) & (z > -.075) & (y < -.045 - (.05 - np.minimum(w, .05)) * .35)
        side = skin & (w > .055) & (z > -.075) & (z < -.03) & (y < -.01) & (y > -.15)
        plain = np.isin(tone, [self.skin[0], self.skin[1], self.cheek])
        tone[(jaw | side) & plain] = self.beard
        out[ix] = tone
        return out

    def strands(self, p, h):
        """hair in three tones that run down in strands"""
        a = np.arctan2(p[:, 0], p[:, 2] + .02)
        n = np.floor(a * 9.5 + np.sin(p[:, 1] * 38) * .6).astype(int)
        r = np.modf(np.abs(np.sin(n * 12.9898) * 43758.5453))[0]
        return np.where(r < .24, self.hair[1], np.where(r > .82, self.hair[2], self.hair[0]))

    def locks(self, cut, p, need, h):
        out = np.zeros(len(p), np.uint16)
        out[need] = self.strands(p[need], h)
        return out

    def neck(self, cut, p, need, h):
        out = np.zeros(len(p), np.uint16)
        out[need] = self.skin[1]
        return out

    # ─── Hands and shoes ───

    def hand(self, cut, q, need, tree, label, h, shape):
        out = np.zeros(len(q), np.uint16)
        ix = np.nonzero(need)[0]
        _, k = tree.query(q[ix], 5)
        cloth = (label[k] != SKIN).mean(1) > .5
        tone = np.full(len(ix), self.skin[0], np.uint16)
        glove = np.nonzero(self.b.matter >= OTHER)[0]
        if cloth.any() and len(glove):
            near = np.linalg.norm(self.b.at[glove] - self.b.j("handL"), axis=1) < .08
            tone[cloth] = self.others[int(np.bincount(self.b.matter[glove[near]] - OTHER).argmax())] if near.any() else self.skin[0]
        out[ix] = tone
        return out

    def shoe(self, cut, p, need, s):
        out = cut.tint(p, need, s, ban=(HAIR, DYE0, DYE1), only=low_down)
        shine = np.arange(len(self.list) + 1, dtype=np.uint16)
        shine[self.others] = self.leather
        return shine[out]


def low_down(at):
    return at[:, 1] < .16


def chosen(rgb):
    """a colour out of a photograph as a clean one: whites white, darks dark, a little stronger"""
    lab = lab_of(np.array([rgb]))[0]
    grey = float(linear(np.array(rgb)) @ LIGHT)
    out = linear(np.array(rgb))
    out = grey + (out - grey) * 1.12
    lift = np.interp(lab[0], [0, 20, 60, 80, 90], [1.1, 1.15, 1.2, 1.2, 1.08])
    return coded(np.clip(out * lift, 0, .9))
