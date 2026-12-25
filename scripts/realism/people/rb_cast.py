"""The guests of the resort out of the Rocketbox library (MIT, Microsoft): one small file and one atlas of pictures a person, two sizes.

    ROCKETBOX=<clone> python rb_cast.py [--costumes <folder>] [--work <folder>] Business_Male_01 ...
    node rb_pack.mjs <work folder> <repo>/docs/assets/people/cast        (rb_cast.py calls it, NODE_PATH or MESHOPT_FROM must know meshoptimizer >= 1.0)
    python rb_cast.py --list                                             only writes cast.json anew

rb_people.json says of each: tags, where skin shows, what may be dyed and in which colours, what has to be painted out. Files and streams: see docs/js/gfx/cast-files.js."""
import argparse
import json
import os
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree

import rb_cloth as cloth
import rb_load as load
import rb_sheets as sheets
from rb_load import NAMES, PARENT
from rb_sheets import HIGH, WIDE, light, linear, screen

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[2] / "docs/assets/people"
TABLE = HERE / "rb_people.json"
GREY = .28  # how bright at most dyed cloth lies in the picture
SCALE = {"body": 1., "thing": .8, "head": 1.12, "eye": 1.75, "mouth": .5, "card": .78, "lash": 1.}
BUDGET = {"c": 148_000, "n": 66_000, "m": 26_000, "cs": 34_000, "ns": 15_000, "ms": 6_500}


def kind_of(material):
    for word, kind in (("opacity", "card"), ("glasses", "card"), ("head", "head"), ("body", "body")):
        if word in material:
            return kind
    return "thing"  # hats and scarves with a sheet of their own


def sheet(folder, material, what):
    """One painted sheet, 2048 square; None if there is none."""
    path = load.painted(folder, material, what)
    if path:
        a = load.picture(path)
        if a.shape[0] != 2048:
            a = cv2.resize(a, (2048, 2048), interpolation=cv2.INTER_AREA if a.shape[0] > 2048 else cv2.INTER_CUBIC).clip(0, 1)
        return a
    return None


def up(mask, soft=1.2):
    """A mask of 1024 as a soft one of 2048."""
    return cv2.GaussianBlur(cv2.resize(mask.astype(np.float32), (2048, 2048), interpolation=cv2.INTER_LINEAR), (0, 0), soft).clip(0, 1)


def dye_ready(colour, mask, rule):
    """Cloth in one even hue as light as before, and what the game needs to dye it: (new linear colour, { base, default })."""
    solid = mask > .6
    mean = colour[solid].mean(0)
    if rule.get("as"):
        mean = linear(np.array([int(rule["as"][i:i + 2], 16) / 255 for i in (1, 3, 5)]))
    shine = float(light(colour[solid].mean(0)))
    bright = light(colour)
    if shine < .03:  # eight bits of black are mostly noise
        bright = cv2.bilateralFilter(bright.astype(np.float32), 5, shine * .5, 2.2)
    own = np.clip(bright / max(shine, 1e-5), .05, 6) ** rule.get("depth", .9 if shine > .06 else .6)
    own = own / own[solid].mean()
    own = np.where(own > 1.6, 1.6 + (own - 1.6) * .5, own).clip(.12, 2.8)
    grey = float(np.clip(light(mean) * 1.3, .02, .5))  # about as light as the cloth itself: where a small copy mixes dyed and undyed dots nothing shines through
    m = mask[..., None]
    return colour * (1 - m) + own[..., None] * mean * m, {"base": [round(grey, 4)] * 3, "default": hexed(mean)}


def sharp(mask):
    """What the game does with a mask before it is used."""
    t = np.clip((mask - .25) / .5, 0, 1)
    return t * t * (3 - 2 * t)


def undyed(colour, mask, soft, fact):
    """The picture as it is stored: what the game makes of it with the person's own dyes is again `colour`."""
    lift = np.ones(colour.shape)
    for n in (0, 1):
        dyes = {"body": next((t for t in fact["tint"] if t["channel"] == n), None), "soft": fact["hair"] if n == 0 else None}
        for where, dye in dyes.items():
            if dye:
                hexa = linear(np.array([int(dye["default"][i:i + 2], 16) / 255 for i in (1, 3, 5)]))
                m = (mask[..., n] * (soft if where == "soft" else ~soft))[..., None]
                lift = lift * (1 - m + m * hexa / np.array(dye["base"]))
    return colour / np.maximum(lift, 1e-4)


def hexed(value):
    return "#" + "".join(f"{int(round(v * 255)):02x}" for v in screen(np.asarray(value)).clip(0, 1))


def even_skin(colour, mask, tone, spec):
    """Skin with fewer blotches: slow changes of tone drawn towards the person's own middle tone, the drawing kept."""
    pixels = sheets.lab(screen(colour))
    w = mask.astype(np.float32)
    few = cv2.resize(np.dstack([pixels * w[..., None], w]), (512, 512), interpolation=cv2.INTER_AREA)
    few = cv2.GaussianBlur(few, (0, 0), 6.5)
    soft = cv2.resize(few[..., :3] / np.maximum(few[..., 3:], 1e-3), (2048, 2048), interpolation=cv2.INTER_LINEAR)
    pull = np.float32(spec.get("even", [.12, .4, .35]))
    pixels = pixels + (tone - soft) * pull * w[..., None]
    pixels += np.float32(spec.get("tone", [2, 0, 0])) * w[..., None]
    pixels[..., 1:] *= 1 - .14 * w[..., None]  # photographs of skin taken with a flash are too red for a room
    return linear(cv2.cvtColor(pixels.astype(np.float32), cv2.COLOR_LAB2RGB))


EYE = (539, 1908, 34.5)  # where every sheet of the library has the iris


def clear_eye(colour, spec):
    """The painted eye anew: clear white, the person's own iris without the painted lamps, one small light in it."""
    x0, y0, r = EYE
    size = 118
    part = colour[y0 - size:y0 + size, x0 - size:x0 + size]
    ys, xs = np.mgrid[-size:size, -size:size].astype(float)
    far = np.hypot(xs, ys)
    way = np.arctan2(ys, xs)
    # The lower half of the iris has no lamps in it: it is used for the upper half too.
    low = cv2.remap(part.astype(np.float32), (np.cos(way) * np.minimum(far, r * 1.02) + size).astype(np.float32), (np.abs(np.sin(way)) * np.minimum(far, r * 1.02) + size).astype(np.float32), cv2.INTER_LINEAR)
    ring = np.array([np.median(low[(np.abs(far - k) < 1.2) & (ys > r * .35)] if k > r * .45 else low[np.abs(far - k) < 1.2], 0) for k in range(0, 37)])
    calm = np.stack([np.interp(far, np.arange(37), ring[:, c]) for c in range(3)], -1)
    iris = np.minimum(low, calm * 1.5 + .004) * .6 + calm * .4
    iris *= spec.get("iris", 1.5)
    pupil = 1 / (1 + np.exp(-(far - r * .37) / .9))
    iris = iris * pupil[..., None] + .0035 * (1 - pupil[..., None])
    iris *= (1 - .55 * np.exp(-((far - r) / 4.) ** 2))[..., None]
    white = np.array([.62, .565, .53]) * (1 - .30 * np.clip(far / 100, 0, 1) ** 2)[..., None]
    white *= 1 - np.array([0, .16, .2]) * np.clip((far - 55) / 45, 0, 1)[..., None]
    own = part / np.maximum(cv2.GaussianBlur(part.astype(np.float32), (0, 0), 5), 1e-3)
    white *= 1 + (own.clip(.8, 1.2) - 1) * .3
    edge = 1 / (1 + np.exp(-(far - r) / 1.3))[..., None]
    out = iris * (1 - edge) + white * edge
    out *= (1 - .28 / (1 + np.exp((ys + r * .72) / 5)))[..., None]  # shade of the upper lid
    out += .85 * np.exp(-(((xs + r * .36) ** 2 + (ys + r * .42) ** 2) / (2 * (r * .1) ** 2)))[..., None]
    keep = (1 / (1 + np.exp((far - 104) / 3)))[..., None]
    colour = colour.copy()
    colour[y0 - size:y0 + size, x0 - size:x0 + size] = out * keep + part * (1 - keep)
    return colour, np.median(iris[(far > r * .5) & (far < r * .85)], 0)


def calm_lids(colour, place, joints, tone):
    """Rims of the lids and the skin round the eyes without the red of a tired person."""
    near = np.min([np.linalg.norm((place - joints[NAMES.index(n)]) * [1, 1.25, .6], axis=-1) for n in ("eyeL", "eyeR")], 0)
    w = np.clip((.030 - near) / .010, 0, 1).astype(np.float32)
    w[512:] *= (np.arange(512, 1024) < 640)[:, None]  # the eyeball and the mouth have their own place on the sheet
    w = cv2.resize(cv2.GaussianBlur(w, (0, 0), 2), (2048, 2048))
    pixels = sheets.lab(screen(colour).astype(np.float32))
    red = np.maximum(pixels[..., 1] - (tone[1] + 1.5), 0)
    pixels[..., 1] -= red * .8 * w
    return linear(sheets.rgb(pixels)) * (w > .002)[..., None] + colour * (w <= .002)[..., None]


def same_hair(colour, solid, where, crown_tone):
    """The loose hair in the tone of the hair painted on the head."""
    pixels = sheets.lab(screen(colour).astype(np.float32))
    shift = crown_tone - np.median(pixels[solid], 0)
    pixels += np.float32(shift * [.6, .9, .9])
    return np.where(where[..., None], linear(sheets.rgb(pixels)), colour)


def paint_out(colour, normal, rough, spots):
    """Marks of firms: the surrounding cloth drawn over them. spots: [x0, y0, x1, y1] in 2048ths of the sheet."""
    for x0, y0, x1, y1, *how in spots:
        pad = 12
        box = np.s_[max(0, y0 - pad):y1 + pad, max(0, x0 - pad):x1 + pad]
        hole = np.zeros(colour[box].shape[:2], np.uint8)
        hole[min(pad, y0):-pad, min(pad, x0):-pad] = 1
        for data in (colour, normal):
            if data is None:
                continue
            piece = data[box][..., :3]
            hit = hole > 0
            rows = np.arange(piece.shape[0])
            smooth = piece.copy()
            for c in range(3):
                left = np.median(piece[:, :pad, c], 1)
                right = np.median(piece[:, -pad:, c], 1)
                top = np.median(piece[:pad, :, c], 0)
                down = np.median(piece[-pad:, :, c], 0)
                u = np.linspace(0, 1, piece.shape[1])[None]
                v = rows[:, None] / max(1, rows[-1])
                across = left[:, None] * (1 - u) + right[:, None] * u
                along = top[None] * (1 - v) + down[None] * v
                dx, dy = np.minimum(u, 1 - u), np.minimum(v, 1 - v)
                smooth[..., c] = (across * dy + along * dx) / np.maximum(dx + dy, 1e-6)
            if "down" in how:  # stripes go on
                smooth[:] = np.median(piece[-pad:, :, :3], 0)[None]
            elif "flat" in how:
                smooth[:] = np.median(piece[hit].reshape(-1, 3), 0)
            plain = next((h for h in how if h.startswith("#")), None)
            if plain and data is colour:
                smooth[:] = linear(np.array([int(plain[i:i + 2], 16) / 255 for i in (1, 3, 5)]))
            elif plain:
                smooth[:] = [.5, .5, 1]
            grain = np.random.default_rng(3).normal(0, 1, piece.shape[:2])
            around = np.concatenate([piece[:pad].reshape(-1, 3), piece[-pad:].reshape(-1, 3)])
            grain = cv2.GaussianBlur(grain.astype(np.float32), (0, 0), 1.2) * 2.4 * min(float(np.median(np.abs(around - np.median(around, 0)))), .02) * .5
            blend = cv2.GaussianBlur(hit.astype(np.float32), (0, 0), 3)[..., None]
            data[box][..., :3] = piece * (1 - blend) + (smooth + (grain[..., None] if data is colour else 0)) * blend


def dress(ident, source, costumes, spec):
    """Everything of one person: mesh with atlas places, three pictures, facts."""
    path, folder = load.find(source, ident, costumes)
    model = load.load(path, spec.get("face"))
    uv, tris, slot = model["uv"], model["triangles"], model["material"]
    kinds = [kind_of(m) for m in model["materials"]]
    drop = [i for i, m in enumerate(model["materials"]) if any(w in m for w in ("pistol", "equipment", *spec.get("drop", [])))]
    for what, boxes in spec.get("cut", {}).items():  # badges are pieces of their own: taken off by their place on the sheet
        mine = np.isin(slot, [i for i, k in enumerate(kinds) if k == what])
        for x0, y0, x1, y1 in boxes:
            place = np.stack([uv[tris][..., 0], 1 - uv[tris][..., 1]], -1) * 2048
            mine_here = mine & ((place > [x0, y0]) & (place < [x1, y1])).all((1, 2))
            tris, slot, mine = tris[~mine_here], slot[~mine_here], mine[~mine_here]
        model["triangles"], model["material"] = tris, slot
    joints = model["joints"]
    eyes = (joints[NAMES.index("eyeL")] + joints[NAMES.index("eyeR")]) / 2
    fact = {"skin": None, "hair": None, "tint": [], "dye": None, "iris": None}
    layers, pieces, faces_tone = {}, [], None
    order = sorted((i for i in range(len(kinds)) if i not in drop), key=lambda i: {"head": 0, "body": 1, "thing": 2, "card": 3}[kinds[i]])
    for i in order:
        kind, name = kinds[i], model["materials"][i]
        own = tris[slot == i]
        raw = sheet(folder, name, "color")
        colour = linear(raw[..., :3])
        bump = sheet(folder, name, "normal")
        shine = sheet(folder, name, "specular")
        shine = np.zeros((2048, 2048), np.float32) if shine is None else shine[..., :3].mean(-1)
        paint_out(colour, bump, shine, spec.get("erase", {}).get({"thing": "hat"}.get(kind, kind), []) + [[*b, "flat"] for b in spec.get("erase", {}).get("flat", []) if kind == "body"])
        half = cv2.resize(screen(colour).astype(np.float32), (1024, 1024), interpolation=cv2.INTER_AREA)
        alpha = np.ones((2048, 2048), np.float32)
        mask = np.zeros((2048, 2048, 3), np.float32)
        label = sheets.islands(uv, own)
        part = {"body": 0, "thing": 0, "head": 1, "card": 2}[kind]
        parts = np.full(len(own), part)
        sizes = {k: SCALE[kind] for k in np.unique(label)}
        if kind == "head":
            place, hit = sheets.spread(uv, own, model["position"], 1024)
            hair, tone = cloth.crown(half, hit, place, None, joints, {**spec, "bald": spec.get("hair", 1) is None})
            faces_tone = tone
            colour, fact["iris"] = clear_eye(colour, spec)
            inside = np.zeros((2048, 2048), np.float32)
            for k in sizes:
                v = own[label == k].ravel()
                top = np.bincount(model["bones"][v, 0], minlength=80).argsort()[::-1][:2]
                corner = uv[v].mean(0)
                if NAMES[top[0]] in ("eyeL", "eyeR"):
                    sizes[k] = SCALE["eye"]
                    parts[label == k] = 3
                elif uv[v, 0].max() < .2 and uv[v, 1].max() < .4 and corner[0] < .17:
                    sizes[k] = SCALE["mouth"]
            inside[int(2048 * .62):, :int(2048 * .2)] = 1
            hairy = up(hair)
            beard = up(cloth.tidy(hit & (cloth.near(sheets.lab(half), tone, (26, 9, 11)) > 1.7) & (hair < .3), 40), 2)
            skin = (up(hit, .5) > .5) * (1 - hairy) * (1 - beard) * (1 - inside)
            skin[EYE[1] - 118:EYE[1] + 118, EYE[0] - 118:EYE[0] + 118] = 0
            colour = even_skin(colour, skin, tone, spec)
            fact["skin"] = hexed(np.median(colour[skin > .9], 0))
            colour = calm_lids(colour, place, joints, tone)
            back = hit & (((place[..., 1] > eyes[1] + .085) & (place[..., 2] < eyes[2] - .06)) | ((place[..., 2] < eyes[2] - .12) & (place[..., 1] > eyes[1])))
            crown_tone = np.median(sheets.lab(half)[back], 0) if back.sum() > 300 else None
            if hairy.sum() > 8000:
                colour, fact["hair"] = dye_ready(colour, hairy, {"depth": spec.get("hairdepth", .65), "as": (spec.get("hair") or {}).get("as")})
                mask[..., 0] = hairy
            mask[..., 2] = np.maximum(skin, beard * .5 * (1 - inside))
            rough = .60 - .38 * shine
            rough = rough * (1 - hairy) + (.72 - .2 * shine) * hairy
            ys, xs = np.mgrid[:2048, :2048]
            rough = np.where(np.hypot(xs - EYE[0], ys - EYE[1]) < 112, .08, rough)
            rough = np.where(inside > 0, .35, rough)
        elif kind == "thing":
            rough = .85 - .5 * shine
        elif kind == "body":
            area = cloth.areas(model, own)
            field, group, of_island = cloth.fields(uv, own, area, label)
            given = [p for p in [load.painted(folder, name, "mask")] if p]
            if given:
                painted = load.picture(given[0])[..., :3]
                found = {"one": painted[..., 0] > .5, "two": painted[..., 1] > .5} if painted.shape[-1] > 1 else {"one": painted[..., 0] > .5}
                found = {k: cv2.resize(v.astype(np.uint8), (1024, 1024), interpolation=cv2.INTER_AREA) > 0 for k, v in found.items()}
                found["skin"] = cloth.split(half, field >= 0, field, {**spec, "one": None, "two": None}, faces_tone)["skin"]
                for which in ("one", "two"):  # what the costume left without a dye and the table wants dyed
                    if spec.get(which) and found.get(which, np.zeros(1)).sum() < 400:
                        found[which] = cloth.split(half, field >= 0, field, {**spec, "one": None, "two": None, which: spec[which]}, faces_tone, group, of_island).get(which, np.zeros((1024, 1024), bool))
            else:
                found = cloth.split(half, field >= 0, field, spec, faces_tone, group, of_island)
            skin = up(found["skin"])
            tone = faces_tone.copy()
            if found["skin"].sum() > 300:
                hand = np.median(sheets.lab(half)[found["skin"]], 0)
                tone[0] = hand[0] * .7 + tone[0] * .3
                tone[1:] = hand[1:] * .35 + tone[1:] * .65
                colour = even_skin(colour, skin, tone, {**spec, "even": [.1, .6, .6]})
            rough = .90 - .75 * shine
            rough = np.where(skin > .5, .58 - .3 * shine, rough)
            for n, which in enumerate(("one", "two")):
                rule = spec.get(which, {})
                if which in found and rule is not None and found[which].sum() > 400:
                    m = up(found[which]) * (1 - skin)
                    colour, dye = dye_ready(colour, m, rule)
                    mask[..., n] = m
                    fact["tint"].append({"name": rule.get("name", "top" if n == 0 else "bottom"), "channel": n, **dye, "also": rule.get("also", [])})
            mask[..., 2] = skin
        else:
            alpha = raw[..., 3] if raw.shape[-1] > 3 else alpha
            alpha = np.clip((alpha - .06) / .78, 0, 1)
            hairs = np.zeros(len(own), bool)
            for k in sizes:
                at = model["position"][own[label == k].ravel()].mean(0)
                if abs(at[1] - eyes[1]) < .022 and at[2] > eyes[2] - .012 and abs(at[0]) < .06:
                    sizes[k] = SCALE["lash"]
                    lash = np.zeros((2048, 2048), np.uint8)
                    for t in own[label == k]:
                        cv2.fillConvexPoly(lash, np.round(np.stack([uv[t, 0], 1 - uv[t, 1]], 1) * 2048).astype(np.int32), 1)
                    alpha[lash > 0] = np.clip(alpha[lash > 0] * 1.1 - .28, 0, .8)
                else:
                    hairs |= label == k
            where = np.zeros((2048, 2048), np.uint8)
            for t in own[hairs]:
                cv2.fillConvexPoly(where, np.round(np.stack([uv[t, 0], 1 - uv[t, 1]], 1) * 2048).astype(np.int32), 1)
            where = cv2.dilate(where, np.ones((9, 9))) > 0
            solid = where & (alpha > .5)
            if solid.sum() > 5000 and spec.get("hair", 1) is None:
                colour = sheets.fill(colour, alpha > .55)
                if spec.get("onehair", True) and crown_tone is not None and not spec.get("hat"):
                    colour = same_hair(colour, solid, where, crown_tone)
            elif solid.sum() > 5000:
                small = sheets.fill(cv2.resize(np.where((alpha > .55)[..., None], colour, 0).astype(np.float32), (1024, 1024), interpolation=cv2.INTER_NEAREST), cv2.resize((alpha > .55).astype(np.uint8), (1024, 1024), interpolation=cv2.INTER_NEAREST) > 0)
                colour = np.where((alpha > .55)[..., None], colour, cv2.resize(small, (2048, 2048), interpolation=cv2.INTER_LINEAR))
                m = where.astype(np.float32)
                colour, dye = dye_ready(colour, m, {"depth": spec.get("hairdepth", .65), "as": (spec.get("hair") or {}).get("as")})
                if not fact["hair"]:
                    fact["hair"] = dye
                mask[..., 0] = m
            colour = np.where((where | (alpha > .5))[..., None], colour, np.float32([.012, .009, .008]))
            rough = np.full((2048, 2048), .74)
            fact["cards"] = True
        nx = ny = np.zeros((2048, 2048), np.float32)
        if bump is not None:
            nx, ny = bump[..., 0] * 2 - 1, bump[..., 1] * 2 - 1
            deep = {"head": .85, "body": 1.}.get(kind, 0)
            nx, ny = nx * deep, ny * deep
        layers[i] = [colour.astype(np.float32), alpha, nx, ny, rough.astype(np.float32), mask, np.full((2048, 2048), {"head": 1., "card": 2.}.get(kind, 0.), np.float32)]
        used = {}
        for k in sizes:
            big = np.zeros((2048, 2048), np.uint8)
            for t in own[label == k]:
                cv2.fillConvexPoly(big, np.round(np.stack([uv[t, 0] * 2048 - .5, (1 - uv[t, 1]) * 2048 - .5], 1) * 16).astype(np.int32), 1, shift=4)
            y, x = np.nonzero(big)
            if not len(y):
                continue
            x0, y0, x1, y1 = x.min(), y.min(), x.max() + 1, y.max() + 1
            used[k] = {"sheet": i, "mask": big[y0:y1, x0:x1] > 0, "from": (x0, y0), "scale": sizes[k], "label": k}
        pieces += used.values()
        model.setdefault("label", np.full(len(tris), -1))[slot == i] = label
        model.setdefault("part", np.zeros(len(tris), int))[slot == i] = parts
    factor = sheets.pack(pieces)
    fact["density"] = round(float(factor), 3)
    return model, layers, pieces, fact, drop


def atlas(layers, pieces):
    """All pieces in one picture of the agreed size."""
    data = np.zeros((HIGH, WIDE, 11), np.float32)
    data[..., 5:6] = .8
    hit = np.zeros((HIGH, WIDE), bool)
    small = {}  # one at a time: they are large
    for p in sorted(pieces, key=lambda p: (p["sheet"], p["f"])):
        f = p["f"]
        i = p["sheet"]
        x0, y0 = p["from"]
        h, w = p["mask"].shape
        hh, ww = int(np.ceil(h * f)) + 4, int(np.ceil(w * f)) + 4
        # Every dot of the atlas is the middle of the dots of the sheet it stands for.
        if (i, f) not in small:
            stack = np.dstack([a.astype(np.float32) for a in layers[i]])
            blur = max(0, (1 / f - 1) * .42)
            if blur > .05:
                stack = np.dstack([cv2.GaussianBlur(stack[..., c], (0, 0), blur) for c in range(stack.shape[-1])])
            small = {(i, f): stack}
        stack = small[i, f]
        ys, xs = np.mgrid[-2:hh - 2, -2:ww - 2].astype(np.float32)
        mx, my = ((xs + .5) / f + x0 - .5).astype(np.float32), ((ys + .5) / f + y0 - .5).astype(np.float32)
        got = np.dstack([cv2.remap(stack[..., c], mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) for c in range(stack.shape[-1])])
        # At the rim of a piece the masks fade: what is true a little further in holds up to the edge and beyond.
        m = cv2.remap(cv2.dilate(np.pad(p["mask"], 3).astype(np.uint8), np.ones((3, 3))).astype(np.float32), (mx - x0 + 3).astype(np.float32), (my - y0 + 3).astype(np.float32), cv2.INTER_LINEAR, borderValue=0) > .02
        sure = cv2.erode(np.pad(m, 1).astype(np.uint8), np.ones((5, 5)))[1:-1, 1:-1] > 0
        if sure.sum() > 30:
            nearest = nd.distance_transform_edt(~sure, return_distances=False, return_indices=True)
            got[..., 7:10] = got[nearest[0], nearest[1], 7:10]
        Y, X = p["y"] - 2, p["x"] - 2
        ay, ax = max(0, -Y), max(0, -X)
        by, bx = min(hh, HIGH - Y), min(ww, WIDE - X)
        spot = np.s_[Y + ay:Y + by, X + ax:X + bx]
        cut = np.s_[ay:by, ax:bx]
        data[spot][m[cut]] = got[cut][m[cut]]
        hit[spot] |= m[cut]
        p["at"] = (p["x"], p["y"])
    alpha = data[..., 3].copy()
    cards = data[..., 10] > 1.5
    data = sheets.fill(data, hit)
    # Beside a card there is nothing, else its edge would show the neighbour; everything else is solid.
    beside = nd.distance_transform_edt(~cards) < np.minimum(nd.distance_transform_edt(~(hit & ~cards)), 14)
    data[..., 3] = np.where(hit, alpha, ~beside)
    return data


def squeeze(rgb, budget, path, qualities, alpha=None):
    """As good as the budget allows."""
    a = (np.dstack([rgb, alpha]) if alpha is not None else rgb).clip(0, 1)
    image = Image.fromarray((a * 255 + .5).astype(np.uint8))
    for q in qualities:
        image.save(path, "WEBP", quality=q, method=6, alpha_quality=20, exact=alpha is not None)
        if os.path.getsize(path) <= budget:
            break
    return os.path.getsize(path), q


def pictures(data, folder, ident, fact):
    size = {}
    for tail, f in (("", 1), (".s", 2)):
        d = data if f == 1 else np.dstack([cv2.resize(data[..., c], (WIDE // f, HIGH // f), interpolation=cv2.INTER_AREA) for c in range(data.shape[-1])])
        s = "s" if tail else ""
        path = f"{folder}/{ident}_m{tail}.webp"
        m = np.dstack([cv2.resize(d[..., 7 + c], (WIDE // f // 2, HIGH // f // 2), interpolation=cv2.INTER_AREA) for c in range(3)])
        size["m" + s] = squeeze(m, BUDGET["m" + s], path, (84, 76, 68, 60, 50, 40, 30))
        # The colours are worked out against the mask as it will arrive, faults and all: so no seam ever shows in somebody's own colours.
        got = np.asarray(Image.open(path).convert("RGB"), np.float32) / 255
        got = np.dstack([cv2.resize(got[..., c], (WIDE // f, HIGH // f), interpolation=cv2.INTER_LINEAR) for c in range(3)])
        colour = undyed(d[..., :3], sharp(got), d[..., 10] > .5, fact)
        cut = d[..., 3]
        size["c" + s] = squeeze(screen(colour), BUDGET["c" + s], f"{folder}/{ident}_c{tail}.webp", (90, 86, 82, 78, 74, 70, 65, 60, 54, 48, 42, 34), cut if cut.min() < .5 else None)
        n = np.dstack([d[..., 4] * .5 + .5, d[..., 5] * .5 + .5, d[..., 6]])
        size["n" + s] = squeeze(n, BUDGET["n" + s], f"{folder}/{ident}_n{tail}.webp", (86, 82, 78, 74, 70, 65, 60, 54, 48, 40, 32))
    return size


def lie_on(position, normal, part, head):
    """Hair cards close to the scalp take its light, else each of them would show as a plate of its own."""
    v = np.flatnonzero(part == 2)
    out = position - head
    under = np.flatnonzero((part == 1) & ((normal * out).sum(1) > .3 * np.linalg.norm(out, axis=1)))
    if not len(v) or len(under) < 50:
        return normal
    way, at = cKDTree(position[under]).query(position[v], k=6)
    share = 1 / (way + .004)
    skin = (normal[under[at]] * share[..., None]).sum(1)
    skin /= np.maximum(np.linalg.norm(skin, axis=1, keepdims=True), 1e-9)
    near = np.clip((.06 - way[:, :1]) / .035, 0, 1) * .95
    mixed = skin * near + normal[v] * (1 - near)
    normal = normal.copy()
    normal[v] = mixed / np.maximum(np.linalg.norm(mixed, axis=1, keepdims=True), 1e-9)
    return normal


def cut(model, pieces, drop, ident, work):
    """The mesh for rb_pack.mjs."""
    tris, slot = model["triangles"], model["material"]
    keep = ~np.isin(slot, drop)
    where = {(p["sheet"], p["label"]): p for p in pieces}
    uv = np.zeros((len(model["uv"]), 2))
    part = np.zeros(len(uv), int)
    for (i, k), p in where.items():
        v = np.unique(tris[(slot == i) & (model["label"] == k)])
        x = model["uv"][v, 0] * 2048 - p["from"][0]
        y = (1 - model["uv"][v, 1]) * 2048 - p["from"][1]
        uv[v] = np.stack([(x * p["f"] + p["at"][0]) / WIDE, (y * p["f"] + p["at"][1]) / HIGH], 1)
    np.put(part, tris.ravel(), np.repeat(model["part"], 3))
    position, normal = model["position"], model["normal"].copy()
    joints = model["joints"]
    tris = tris[keep].copy()
    kind = model["part"][keep]
    head = joints[NAMES.index("head")] + [0, .085, -.005]
    eye = joints[NAMES.index("eyeL")]
    cards = kind == 2
    # Hair is lit as the head under it is: softly round, whichever side of a card is seen. The triangles look outwards.
    v = np.unique(tris[cards]) if cards.any() else np.zeros(0, int)
    out = position[v] - head
    out[:, 1] = np.where(out[:, 1] < -.05, out[:, 1] * .3, out[:, 1])
    out /= np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-9)
    sign = np.sign((normal[v] * out).sum(1, keepdims=True))
    mixed = normal[v] * np.where(sign == 0, 1, sign) * .4 + out * .6
    normal[v] = mixed / np.maximum(np.linalg.norm(mixed, axis=1, keepdims=True), 1e-9)
    normal = lie_on(position, normal, np.where(np.isin(np.arange(len(part)), tris), part, 9), head)
    a, b, c = (position[tris[:, i]] for i in range(3))
    turn = cards & ((np.cross(b - a, c - a) * (normal[tris].sum(1))).sum(1) < 0)
    tris[turn] = tris[turn][:, ::-1]
    # What lies further in is drawn first.
    middle = position[tris].mean(1)
    lash = cards & (np.abs(middle[:, 1] - eye[1]) < .022) & (middle[:, 2] > eye[2] - .012)
    far = np.linalg.norm(middle - head, axis=1)
    solid = tris[~cards]
    loose = tris[cards & ~lash][np.argsort(far[cards & ~lash], kind="stable")]
    lashes = tris[lash]
    order = np.concatenate([solid, loose, lashes])
    code = np.c_[model["corner"], np.round(uv * 8192).astype(int), np.round(normal * 24).astype(int), part]
    used = np.unique(order)
    _, first, back = np.unique(code[used], axis=0, return_index=True, return_inverse=True)
    pick = used[first]
    new = np.zeros(len(uv), np.uint32)
    new[used] = back.reshape(-1)
    order = new[order]
    base = f"{work}/{ident}"
    for name, a, t in (("pos", position[pick], np.float32), ("nor", normal[pick], np.float32), ("uv", uv[pick], np.float32), ("bon", model["bones"][pick], np.uint8), ("wei", model["weights"][pick], np.float32), ("prt", part[pick], np.uint8), ("idx", order, np.uint32)):
        np.ascontiguousarray(a, t).tofile(f"{base}.{name}")
    json.dump({"id": ident, "solid": int(len(solid)), "loose": int(len(loose)), "lash": int(len(lashes)), "joints": np.round(joints * 10000).astype(int).ravel().tolist()}, open(f"{base}.json", "w"))
    return len(pick), len(order)


def facts(ident, model, fact, spec):
    """What the game wants to know of a person."""
    J = model["joints"]
    at = NAMES.index
    p = model["position"]
    solid = model["part"].repeat(3) < 2
    top = p[model["triangles"].ravel()[solid], 1].max()
    thigh, shin = J[at("thighL")], J[at("shinL")]
    middle = (thigh + shin) / 2
    ring = (np.abs(p[:, 1] - middle[1]) < .06) & (np.abs(p[:, 0] - middle[0]) < .1)
    also = (spec.get("hair") or {}).get("also", [])
    return {"height": round(float(top), 3), "sex": "c" if "Child" in ident else spec.get("sex", "f" if "Female" in ident else "m"), "tags": spec.get("tags", []), "skin": fact["skin"], "eyes": [round(float(v), 4) for v in (J[at("eyeL")] + J[at("eyeR")]) / 2],
            "iris": hexed(fact["iris"]), "seat": round(float(middle[2] - p[ring, 2].min()), 3) if ring.any() else .09, "style": spec.get("style", "short"), "old": spec.get("old", False), "beard": spec.get("beard", False),
            "hair": {**fact["hair"], "also": also} if fact["hair"] else None, "tint": [{k: v for k, v in t.items()} for t in fact["tint"]], **({"child": True} if "Child" in ident else {}), **({"hat": True} if spec.get("hat") else {})}


def costumed(table, own):
    """What holds for a costume: skin as on the body it was cut on, hair, age and beard as of the head, the rest is its own."""
    body = table["people"].get(own.get("from"), {})
    head = table["people"].get(own.get("head") or own.get("from"), {})
    spec = {k: head[k] for k in ("style", "old", "beard", "hair", "hairdepth", "iris", "even", "tone", "face", "hat") if k in head}
    spec["skin"] = body.get("skin", ["hand", "neck"])
    marks = {k: v for k, v in head.get("erase", {}).items() if k in ("head", "hat")}  # the clothes were painted anew
    if marks:
        spec["erase"] = marks
    if own.get("hat") is False:
        spec.pop("hat", None)
    return colours(table, {"one": None, "two": None, **spec, **{k: v for k, v in own.items() if k != "hair"}})


def colours(table, spec):
    """Names of palettes made to lists of colours."""
    spec = dict(spec)
    for key in ("one", "two", "hair"):
        rule = spec.get(key)
        if rule and isinstance(rule.get("also"), str):
            spec[key] = {**rule, "also": table["palettes"][rule["also"]]}
    return spec


def main():
    ask = argparse.ArgumentParser()
    ask.add_argument("ids", nargs="*")
    ask.add_argument("--source", default=os.environ.get("ROCKETBOX", ""))
    ask.add_argument("--costumes", default=os.environ.get("ROCKETBOX_COSTUMES"))
    ask.add_argument("--work", default="/tmp/rb-cast")
    ask.add_argument("--out", default=str(OUT))
    ask.add_argument("--list", action="store_true")
    ask = ask.parse_args()
    table = json.loads(TABLE.read_text())
    work = Path(ask.work)
    work.mkdir(parents=True, exist_ok=True)
    folder = Path(ask.out) / "cast"
    folder.mkdir(parents=True, exist_ok=True)
    for ident in ask.ids:
        spec = colours(table, table["people"].get(ident, {}))
        if ask.costumes and (Path(ask.costumes) / ident / f"{ident}.json").exists():
            own = json.loads((Path(ask.costumes) / ident / f"{ident}.json").read_text())
            spec = {**costumed(table, own), **spec}
        model, layers, pieces, fact, drop = dress(ident, ask.source, ask.costumes, spec)
        data = atlas(layers, pieces)
        size = pictures(data, folder, ident, fact)
        points, corners = cut(model, pieces, drop, ident, work)
        (work / f"{ident}.fact.json").write_text(json.dumps(facts(ident, model, fact, spec)))
        print(ident, "points", points, "triangles", corners, "density", fact["density"], {k: (v[0] // 1000, v[1]) for k, v in size.items()}, "skin", fact["skin"], "tint", [(t["name"], t["default"]) for t in fact["tint"]], "hair", fact["hair"] and fact["hair"]["default"], flush=True)
    if ask.ids:
        subprocess.run(["node", str(HERE / "rb_pack.mjs"), str(work), str(folder), *ask.ids], check=True)
    listing(work, folder, Path(ask.out) / "cast.json", table)


def listing(work, folder, path, table):
    """cast.json out of the facts of everybody whose files stand."""
    old = json.loads(path.read_text())["people"] if path.exists() else {}
    people = {}
    for ident in sorted({*old, *(p.name[:-10] for p in work.glob("*.fact.json"))}):
        file = work / f"{ident}.fact.json"
        entry = json.loads(file.read_text()) if file.exists() else old[ident]
        if not (folder / f"{ident}.bin").exists():
            continue
        spec = table["people"].get(ident, {})
        for key in ("tags", "style", "old", "beard"):
            if key in spec:
                entry[key] = spec[key]
        if "Child" in ident:
            entry["sex"] = "c"
        entry["bytes"] = [sum(os.path.getsize(folder / f"{ident}{t}") for t in ts) for ts in ((".bin", "_c.webp", "_n.webp", "_m.webp"), (".s.bin", "_c.s.webp", "_n.s.webp", "_m.s.webp"))]
        people[ident] = {"file": f"cast/{ident}", **{k: v for k, v in entry.items() if k != "file"}}
    head = {"bones": NAMES, "parent": PARENT, "atlas": [WIDE, HIGH]}
    text = json.dumps(head, separators=(",", ":"))[:-1] + ',"people":{\n' + ",\n".join(f"{json.dumps(k)}:{json.dumps(v, separators=(',', ':'))}" for k, v in people.items()) + "\n}}\n"
    path.write_text(text)
    print(len(people), "people,", round(sum(sum(p["bytes"]) for p in people.values()) / 1e6, 2), "MB")


if __name__ == "__main__":
    sys.path.insert(0, str(HERE))
    main()
