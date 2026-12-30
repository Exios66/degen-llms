"""Tells cloth, skin and hair apart on the sheets of a character. Works by place on the body and by colour; rb_people.json next to this file says where skin shows and what may be dyed."""
import cv2
import numpy as np
from scipy import ndimage as nd

from rb_load import NAMES
from rb_sheets import lab

SIZE = 1024
AREA = {}
for name in NAMES:
    stem = name.rstrip("LR") if name[-1] in "LR" else name
    stem = {"armTwist": "arm", "foreTwist": "fore"}.get(stem, stem)
    AREA[name] = ("hand" if stem == "hand" or stem[:-1] in ("thumb", "index", "middle", "ring", "little") else "fore" if stem == "fore" else "arm" if stem in ("arm",) else "thigh" if stem == "thigh" else
                  "shin" if stem == "shin" else "foot" if stem in ("foot", "toe") else "neck" if stem == "neck" else "chest" if stem in ("spine", "chest", "top", "shoulder") else "hips" if stem == "hips" else "head")
AREAS = ["hand", "fore", "arm", "chest", "neck", "hips", "thigh", "shin", "foot", "head"]
UPPER = ("arm", "fore", "chest", "neck", "hand", "head")
LOWER = ("thigh", "shin", "hips")


def areas(model, tris):
    """For each triangle the number of its area."""
    score = np.zeros((len(tris), len(AREAS)))
    of = np.array([AREAS.index(AREA[n]) for n in NAMES])
    for c in range(3):
        for k in range(4):
            v = tris[:, c]
            np.add.at(score, (np.arange(len(tris)), of[model["bones"][v, k]]), model["weights"][v, k])
    return score.argmax(1)


def fields(uv, tris, area, label):
    """Two sheets of numbers: area and piece of every dot; and the area most of each piece lies in."""
    field, group = np.full((SIZE, SIZE), -1), np.full((SIZE, SIZE), -1)
    side, rise = uv[tris[:, 1]] - uv[tris[:, 0]], uv[tris[:, 2]] - uv[tris[:, 0]]
    wide = np.abs(side[:, 0] * rise[:, 1] - side[:, 1] * rise[:, 0])
    most = {k: np.bincount(area[label == k], wide[label == k], minlength=len(AREAS)).argmax() for k in np.unique(label)}
    for t, a, k in zip(tris, area, label):
        q = np.round(np.stack([uv[t, 0] * SIZE - .5, (1 - uv[t, 1]) * SIZE - .5], 1) * 16).astype(np.int32)
        x0, y0 = np.maximum(q.min(0) // 16, 0)
        x1, y1 = np.minimum(q.max(0) // 16 + 2, SIZE)
        small = np.zeros((max(1, y1 - y0), max(1, x1 - x0)), np.uint8)
        cv2.fillConvexPoly(small, q - np.array([x0, y0]) * 16, 1, shift=4)
        spot = np.s_[y0:y0 + small.shape[0], x0:x0 + small.shape[1]]
        field[spot][small > 0] = a
        group[spot][small > 0] = k
    return field, group, most


def near(pixels, middle, wide):
    return np.sqrt((((pixels - middle) / np.asarray(wide)) ** 2).sum(-1))


def tidy(mask, least=60):
    """Without specks and pinholes."""
    m = cv2.medianBlur(mask.astype(np.uint8), 5) > 0
    for flip in (False, True):
        label, n = nd.label(m != flip)
        size = np.bincount(label.ravel())
        small = np.flatnonzero(size < least)
        m = np.where(np.isin(label, small[small > 0]), flip, m)
    return m


def main_colours(pixels, close=16, k=5):
    """The colours that cloth is made of: [(share, middle)], those that are alike put together."""
    pick = pixels[np.random.default_rng(1).choice(len(pixels), min(len(pixels), 12000), replace=False)].astype(np.float32) * np.float32([.45, 1, 1])
    _, label, middle = cv2.kmeans(pick, k, None, (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 30, .3), 3, cv2.KMEANS_PP_CENTERS)
    share = np.bincount(label.ravel(), minlength=k) / len(pick)
    left = sorted(zip(share, middle.tolist()), reverse=True)
    out = []
    for s, c in left:
        for o in out:
            if np.linalg.norm(np.array(o[1]) - c) < close:
                o[1] = ((np.array(o[1]) * o[0] + np.array(c) * s) / (o[0] + s)).tolist()
                o[0] += s
                o[2].append(c)
                break
        else:
            out.append([s, c, [c]])
    return sorted(out, key=lambda o: -o[0])


def split(colour, where, area, spec, faces, group=None, most=None):
    """Masks on the body sheet. spec: { skin: [areas], one: [areas] | null, two: ..., pick: {one: nth colour} }"""
    pixels = lab(colour)
    zone = {n: where & (area == i) for i, n in enumerate(AREAS)}
    skin = np.zeros_like(where)
    if spec.get("gloves"):
        tone = faces
    else:
        hand = pixels[zone["hand"]]
        tone = np.median(hand, 0) if len(hand) else faces
    far = np.minimum(near(pixels, tone, (30, 8, 10)), near(pixels, faces, (30, 8, 10)))
    for n in spec.get("skin", ["hand", "neck"]):
        skin |= zone[n] & (far < spec.get("reach", 1.9))
    if not spec.get("gloves"):
        skin |= zone["hand"] & (far < 2.4)
    if group is not None:  # the end of a sleeve lies at the hand too, but on a piece of its own
        hands = np.isin(group, [k for k, a in most.items() if AREAS[a] == "hand" or (AREAS[a] in ("fore", "arm") and "fore" in spec.get("skin", []))])
        skin &= ~zone["hand"] | hands
        if spec.get("whole"):  # a brown jacket is no bare chest: skin and cloth are never one piece on this one
            for k in most:
                here = (group == k) & zone["chest"]
                if here.any() and skin[here].mean() < .6:
                    skin &= ~here
    skin = tidy(skin, 150) & where
    out = {"skin": skin}
    for slot, usual in (("one", UPPER), ("two", LOWER)):
        rule = spec.get(slot, {})
        if rule is None:
            continue
        zones = rule.get("areas", usual)
        cloth = np.zeros_like(where)
        for n in zones:
            cloth |= zone[n]
        if group is not None:
            # A piece of cloth belongs to one garment, also where it hangs over the hips.
            for k, a in most.items():
                here = group == k
                if AREAS[a] in ("arm", "fore", "chest", "neck", "head", "hips", "thigh", "shin") and not rule.get("parted"):
                    share = (cloth & here).sum() / max(1, here.sum())
                    cloth = cloth | here if share > .5 else cloth & ~here
        cloth &= ~skin
        if group is not None and not spec.get("gloves"):
            cloth &= ~(hands & zone["hand"])
        if cloth.sum() < 500:
            continue
        if rule.get("all"):
            out[slot] = cloth & where & ~skin
            continue
        kinds = main_colours(pixels[cloth])
        own = kinds[rule.get("nth", 0)]
        flat = pixels * np.float32([.45, 1, 1])
        dist = np.min([np.linalg.norm(flat - np.float32(c), axis=-1) for c in own[2]], 0)
        other = [np.linalg.norm(flat - np.float32(c), axis=-1) for o in kinds if o is not own for c in o[2]]
        mask = cloth & (dist < rule.get("reach", 17))
        if other:
            mask &= dist < np.min(other, 0) * 1.15
        mask = tidy(mask)
        if group is not None:  # a tie that only happens to have some dots of the colour stays as it is, a coat with a pattern is one coat
            for k in most:
                here = (group == k) & ~skin
                share = mask[here].mean() if here.any() else 0
                if share < .5:
                    mask &= ~here
                elif share > .93:
                    mask |= here
        out[slot] = mask & where & ~skin
    if "one" in out and "two" in out:
        out["two"] &= ~out["one"]
    return out


def crown(colour, where, place, normal, joints, spec):
    """Hair on the head sheet: learnt from the crown and the back of the head against the cheeks and the brow."""
    pixels = lab(colour)
    head = joints[NAMES.index("head")]
    eyes = (joints[NAMES.index("eyeL")] + joints[NAMES.index("eyeR")]) / 2
    x, y, z = place[..., 0], place[..., 1] - eyes[1], place[..., 2] - eyes[2]
    face = where & (z > -.045) & (y < .02) & (y > -.075) & (np.abs(x) < .055) & (y < spec.get("brow", 9))
    skin = np.median(pixels[face], 0)
    top = where & (((y > .085) & (z < -.06)) | ((z < -.12) & (y > .0)))
    if spec.get("bald") or spec.get("hair", 1) is None or top.sum() < 100:
        return np.zeros(where.shape, np.float32), skin
    hair = np.median(pixels[top], 0)
    if np.linalg.norm((hair - skin) * [.7, 1, 1]) < 13:  # shaved
        return np.zeros(where.shape, np.float32), skin
    a = near(pixels, skin, (15, 7, 9))
    b = near(pixels, hair, (15, 6, 8))
    rough = cv2.GaussianBlur((b - a).astype(np.float32), (0, 0), 1.2)
    out = where & (rough < spec.get("bias", 0)) & (y > np.where(z < -.06, spec.get("nape", -.16), spec.get("low", -.07)))
    # The face itself (brows, lashes, lips, beard) stays as it was painted.
    out &= ~((z > -.035) & (y < spec.get("line", .035)) & (np.abs(x) < .052))
    solid = tidy(out, 200)
    # Thin hair lets the skin through: how sure the colour is, is how much of it is dyed.
    sure = np.clip(.5 - .45 * rough, 0, 1) * cv2.GaussianBlur(cv2.dilate(solid.astype(np.uint8), np.ones((5, 5))).astype(np.float32), (0, 0), 1.5)
    return np.maximum(sure, solid * .35).astype(np.float32), skin
