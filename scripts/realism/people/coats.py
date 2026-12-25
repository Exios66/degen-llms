"""Jackets, uniforms, robes: open or buttoned in front, with lapels or a stand-up collar, over whatever is worn under them."""
import numpy as np

from clothes import *
from cut import *
from wardrobe import ARMS, piece


def v_edge(m, deep, wide, x0=0.0):
    """The edge of a V: x at height y, as cut by v_neck."""
    topy = m.J["neck"][1] - 0.045
    return lambda y: wide * 1.02 * np.clip((y - deep) / (topy - deep), 0, 1.6) + x0


def lapel(g, s, fr, deep, wide=0.066, broad=0.080, notch=1.395, peak=0.0, y1=None, region=1, shawl=False, lift=0.004):
    """Both lapels, lying on the front from the button up to the collar."""
    m = g.measure
    h = lambda y: hy(g.sex, y)
    e = v_edge(m, deep, wide)
    y1 = y1 or m.J["neck"][1] - 0.055
    n = 15
    out = []
    for d in (1, -1):
        P = []
        for i, t in enumerate(np.linspace(0, 1, n)):
            y = deep - 0.004 + (y1 - deep + 0.004) * t
            yn = (h(notch) - deep) / (y1 - deep)
            if shawl:
                w = broad * math.sin(math.pi * min(1, 0.06 + t * 0.80)) ** 0.75
            else:
                w = broad * min(1, (t / yn)) ** 0.75 if t <= yn else broad * (0.62 - 0.12 * (t - yn) / (1 - yn))
            x = float(e(y)) - 0.004
            row = []
            for j, k in enumerate((0, 0.12, 0.45, 0.8, 1.0)):
                up = peak * np.exp(-((t - yn) / 0.06) ** 2) * k if not shawl else 0
                q, nn = fr.at(d * (x + w * k), y + up + 0.10 * w * k)
                row.append(q + nn * (lift * (1.0 if 0 < j < 4 else 0.55) + (0.003 if j == 1 else 0)))
            P.append(row)
        P = np.array(P)
        for c in range(5):
            P[:, c, 2] = gaussian_filter1d(P[:, c, 2], 1.0, mode="nearest")
        l = grid_sheet(m, P, label=62 if d > 0 else 63)
        nn = np.cross(l.v[l.t[:, 1]] - l.v[l.t[:, 0]], l.v[l.t[:, 2]] - l.v[l.t[:, 0]]).sum(0)
        if nn[2] < 0:
            l.t = l.t[:, ::-1]
        out.append(g.add(l, region, rim=None, hem_deep=0.004, thick=0.004))
    return out


def coat(g, deep=1.13, wide=0.066, hem=0.80, air=None, sleeve=None, arm_air=None, stuff="suit", under=(), cutaway=0.035, loose=1.015, pad=0.006, size=0.015, flare=0.03, closed=False, neck=None, log="coat", frames=40):
    """A coat's body with sleeves. Heights are named on the man."""
    m = g.measure
    h = lambda y: float(hy(g.sex, y))
    air = air or [(0.80, 0.030), (0.95, 0.026), (1.05, 0.028), (1.12, 0.032), (1.28, 0.028), (1.40, 0.018), (1.5, 0.011)]
    air = [(h(y), a) for y, a in air]
    sleeve = sleeve or m.upper + m.lower - 0.025
    e = m.upper
    arm_air = arm_air or ((0.0, 0.016 + pad), (0.10, 0.022), (e, 0.024), (e + 0.15, 0.022), (e + 0.27, 0.018))
    nk = neck or (v_neck(m, h(deep), wide, 0.0, 1.0) if not closed else round_neck(m, -0.026, 0.004, -0.010))
    keep = []
    if cutaway and not closed:
        y0, yb = h(hem), h(deep)
        # below the button the fronts part in a curve
        keep.append(lambda s: np.where((s.v[:, 2] > 0.02) & (s.v[:, 1] < yb), np.abs(s.v[:, 0]) - 0.001 - cutaway * np.clip((yb - 0.05 - s.v[:, 1]) / (yb - 0.05 - y0), 0, 1.3) ** 2.2, 1.0))
    s = top(g, air, h(hem), nk, sleeve, arm_air, keep=keep if h(hem) >= Y[g.sex]["crotch"] else [], size=size, down=lambda y: flare * np.clip((Y[g.sex]["crotch"] - y) / 0.25, 0, 2), floor=0.012)
    if h(hem) < Y[g.sex]["crotch"] and keep:
        s.clip(keep[0](s))
        s = biggest(s)
    g.drape(s, stuff, more=list(under), loose=loose, frames=frames, log=log)
    return s


def suit(st, name, out, tmp, sex="m", deep=1.13, wide=0.064, broad=0.078, notch=1.40, peak=0.0, shawl=False, lapel_region=None, tie="tie", kind=9, rows=((0.0, (1.115, 1.02)),), draw=None, levels=(2700, 760, 220), hem=0.80, kerchief=True, stuff="suit", double=False, pocket_flaps=True, shirt_open=False, rough=0.85):
    g = Garment(st, sex)
    m = g.measure
    h = lambda y: float(hy(sex, y))
    sh = make_shirt(g, open_=shirt_open, air=[(h(y), a) for y, a in SHIRT_AIR], hem=h(1.022), log=name + " shirt")
    c = coat(g, deep, wide, hem, under=[sh], stuff=stuff, log=name, cutaway=0.0 if double else 0.040)
    under = buried(g, sh, c, 0.028, 0.06)
    fr_s = Front(sh)
    g.add(under, 1, rim=False)
    g.add(shirt_collar(g, sh, open_=shirt_open), 1, rim=False)
    g.add(c, 0, thick=0.004)
    fr = Front(c)
    ls = lapel(g, c, fr, h(deep), wide, broad, notch, peak, region=2, shawl=shawl)
    # the collar behind the neck, down to the notch
    k = lambda a: float(ease(np.clip((a - 0.35) / 1.4, 0, 1)))
    if not shawl:
        cl = collar(g, c, [lambda a: (0, 0, 0), lambda a: (0.026 * k(a) + 0.004, 0.001, 0), lambda a: (0.030 * k(a) + 0.006, 0.006, 0), lambda a: (0.004, 0.013, 0), lambda a: (-0.018 - 0.004 * k(a), 0.020 + 0.012 * (1 - k(a)), 0.004)], gap=0.62)
        g.add(cl, 2, rim=False)
    regions = [CLOTH_0("shell", kind, "color", rough, paint2="accent", share=0), CLOTH_0("shirt", 0, "white", 0.72), CLOTH_0("lapel", kind if lapel_region is None else lapel_region, "color" if lapel_region is None else "silk", rough if lapel_region is None else 0.35), CLOTH_0("tie", 6, "accent", 0.42), {**BUTTON, "paint": "button"}]
    y_knot = h(1.462)
    if tie == "tie":
        necktie(g, sh, fr_s, 3, y_knot, h(deep) - 0.03, 0.080 if sex == "m" else 0.05)
    elif tie == "bow":
        q, n = fr_s.at(0, y_knot)
        bow_tie(g, sh, q + n * 0.006, n, 3)
    for x, ys in rows:
        buttons(g, c, 4, x if np.ndim(x) == 0 else list(x), [h(y) for y in ys], 0.0075 if kind == 9 else 0.007, fr)
    for d in (1, -1):       # cuffs
        pass
    if kerchief:
        q, n = fr.at(0.098, h(1.325))
        up = np.array([0, 1.0, 0])
        rows_ = [[q + np.array([x, y, 0]) + n * z for x, y, z in ((-0.030, -0.006, 0.0035), (-0.010, -0.006, 0.0055), (0.012, -0.006, 0.0055), (0.032, -0.006, 0.0035))], [q + np.array([x, y, 0]) + n * z for x, y, z in ((-0.028, 0.013, 0.0045), (-0.012, 0.024, 0.0065), (0.010, 0.016, 0.0065), (0.030, 0.020, 0.0045))]]
        k_ = grid_sheet(m, np.array(rows_), label=64)
        if np.cross(k_.v[k_.t[0, 1]] - k_.v[k_.t[0, 0]], k_.v[k_.t[0, 2]] - k_.v[k_.t[0, 0]])[2] < 0:
            k_.t = k_.t[:, ::-1]
        g.add(k_, 1 if tie != "bow" else 1, rim=False)

    def paint(P):
        body = (P.sheet == 2)
        X = np.abs(P.x)
        welt = box(P.x, 0.060, 0.135) * box(P.y - 0.12 * (P.x - 0.098), h(1.305), h(1.305) + 0.022)
        flap = box(X, 0.062, 0.150) * box(P.y + 0.10 * (X - 0.10), h(0.965), h(0.965) + (0.045 if pocket_flaps else 0.010))
        dart = line(X - 0.088, 0.0018) * box(P.y, h(1.0), h(1.24), 0.03)
        cuff = 0.0
        got = {"h": np.where(body & (P.label == 0), 0.0012 * welt + 0.0012 * flap - 0.0008 * dart, 0) + np.where(P.sheet == 0, placket(P, 0.9, h(1.48)), 0) + np.where(body & (P.label == 1), -0.0010 * line(P.x, 0.0018), 0)}
        got["shade"] = 1 - 0.25 * (body & (P.label == 0)) * (line(P.y + 0.10 * (X - 0.10) - h(0.965) + 0.0, 0.004) * box(X, 0.062, 0.150) + line(P.y - 0.12 * (P.x - 0.098) - h(1.305) - 0.024, 0.003) * box(P.x, 0.060, 0.135))
        if draw:
            e = draw(P, body)
            got["h"] = got["h"] + e.pop("h", 0)
            got.update(e)
        return got
    g.finish(name, out, tmp, regions, levels, None, draw=paint)


@piece("m_suit")
def m_suit(st, name, out, tmp):
    suit(st, name, out, tmp)


@piece("m_tux")
def m_tux2(st, name, out, tmp):
    """Dinner jacket: peaked satin lapels, one button, bow tie, studs."""
    suit(st, name, out, tmp, deep=1.10, wide=0.070, broad=0.084, notch=1.375, peak=0.030, lapel_region=6, tie="bow", rows=((0.0, (1.09,)),), pocket_flaps=False)


@piece("m_suit_double")
def m_double(st, name, out, tmp):
    suit(st, name, out, tmp, deep=1.14, wide=0.058, broad=0.092, notch=1.385, peak=0.028, rows=(((-0.055, 0.055), (1.10, 0.99)),), double=True)


@piece("f_suit")
def f_suit(st, name, out, tmp):
    """Her jacket, fitted, one button, an open blouse under it."""
    suit(st, name, out, tmp, "f", deep=1.14, wide=0.056, broad=0.066, notch=1.375, tie=None, kerchief=False, shirt_open=True, hem=0.84, rows=((0.0, (1.13,)),), stuff="wool")


# ---- buttoned to the top -----------------------------------------------------------------------------------------------

TUNIC = [(0.80, 0.026), (0.95, 0.022), (1.05, 0.022), (1.12, 0.026), (1.28, 0.024), (1.40, 0.015), (1.5, 0.007)]


def tunic(st, name, out, tmp, hem=0.86, rows=((0.0, (1.41, 1.33, 1.25, 1.17, 1.09, 1.01)),), straps=True, draw=None, regions=None, stuff="wool", collar_high=0.040, r=0.0085, dome=0.0045, air=TUNIC, more=None, levels=(2100, 600, 180), arm_air=None, bones=FORE):
    g = Garment(st, "m")
    m = g.measure
    c = coat(g, hem=hem, closed=True, air=air, stuff=stuff, log=name, arm_air=arm_air, cutaway=0)
    g.add(c, 0, thick=0.004)
    if collar_high:
        g.add(stand_collar(g, c, collar_high), 1, rim=False)
    fr = Front(c)
    for x, ys in rows:
        buttons(g, c, 2, x if np.ndim(x) == 0 else list(x), ys, r, fr, dome)
    if straps:
        shoulder_straps(g, c, 1)
    if more:
        more(g, c, fr)
    regions = regions or [CLOTH_0("cloth", 9, "color", 0.82, paint2="accent", share=1), CLOTH_0("trim", 6, "accent", 0.45), {**BUTTON, "name": "button", "kind": 5, "paint": "gold", "rough": 0.3}]
    g.finish(name, out, tmp, regions, levels, bones, (240, 90, 40), draw=lambda P: draw(P, m))


@piece("m_valet")
def valet(st, name, out, tmp):
    """The page's tunic: braid down the front and round the cuffs, gilt buttons."""
    def draw(P, m):
        c = m.upper + m.lower - 0.025
        front = (P.label == 0) & (P.sheet == 0)
        braid = front & (np.abs(np.abs(P.x) - 0.062 - 0.10 * np.clip(P.y - 1.15, 0, 1)) < 0.005)
        cuff = (P.label >= 20) & ((np.abs(P.arm - c + 0.070) < 0.005) | (np.abs(P.arm - c + 0.055) < 0.0025))
        hemm = (P.sheet == 0) & (P.label < 20) & (np.abs(P.rim - 0.014) < 0.004) & (P.y < 1.0)
        b = gaussian_filter((braid | cuff | hemm).astype(float), 0.7)
        return {"pat": b, "h": 0.0010 * b - 0.0012 * line(P.x - 0.016, 0.0016) * front}
    tunic(st, name, out, tmp, 0.875, draw=draw)


@piece("m_chef")
def chef(st, name, out, tmp):
    def draw(P, m):
        front = (P.label == 0) & (P.sheet == 0)
        c = m.upper + m.lower - 0.025 - 0.075
        return {"h": -0.0013 * line(np.abs(P.x) - 0.082 - 0.03 * np.clip(P.y - 1.1, 0, 1), 0.0018) * front - 0.0012 * line(P.arm - c, 0.0018) * (P.label >= 20), "pat": ((P.sheet == 1) & (P.rim < 0.004)).astype(float)}

    def scarf(g, c, fr):
        s = collar(g, c, [lambda a: (0.014, 0.002, 0), lambda a: (0.036, 0.003, 0), lambda a: (0.034, 0.012, 0), lambda a: (0.012, 0.014, 0)])
        g.add(s, 3, rim=False)
        q, n = fr.at(0, 1.455)
        knot_of_tie(g, c, q + n * 0.010, 3, n, 0.034, 0.030)
        for d in (1, -1):
            b = strip(g.measure, fr, [(d * 0.004, 1.445), (d * 0.016, 1.425), (d * 0.026, 1.400), (d * 0.034, 1.375)], lambda t: 0.018 + 0.026 * t, 0.010, 3, 65)
            g.add(b, 3, rim=False)
    tunic(st, name, out, tmp, 0.84, rows=(((-0.062, 0.062), (1.40, 1.32, 1.24, 1.16, 1.08)),), straps=False, draw=draw, stuff="shirting", r=0.0068, dome=0.004, more=scarf,
          regions=[CLOTH_0("cloth", 0, "white", 0.8, paint2="accent", share=1), CLOTH_0("trim", 0, "white", 0.8, paint2="accent", share=1), {**BUTTON, "paint": "button"}, CLOTH_0("scarf", 0, "accent", 0.7)])


@piece("m_hoodie")
def hoodie(st, name, out, tmp):
    def draw(P, m):
        c = m.upper + m.lower - 0.025
        ribs = ((P.label >= 20) & (P.arm > c - 0.055)) | ((P.label < 20) & (P.sheet == 0) & (P.y < 0.86 + 0.055))
        r = np.where(P.label >= 20, np.sin(np.arctan2(P.z - 0.1, P.x) * 0 + P.pick(P.big.v[:, 2]) / 0.0032 * np.pi), np.sin(np.arctan2(P.z, P.x) * 95))
        x = np.abs(P.x)
        pk = np.minimum.reduce([0.150 - x - 0.30 * np.clip(P.y - 0.985, 0, 1), P.y - 0.925, 1.115 - P.y])
        on = (P.label == 0) & (P.sheet == 0)
        return {"h": 0.0007 * r * ribs - 0.0012 * (line(P.arm - c + 0.055, 0.002) * (P.label >= 20) + line(P.y - 0.915, 0.002) * (P.label < 20) * (P.sheet == 0)) + on * (0.0018 * np.clip(pk / 0.0018, 0, 1) - 0.0006 * line(pk - 0.005, 0.0012)), "pat": 0.0 * P.x}

    def hood(g, c, fr):
        k = lambda a: float(ease(np.clip((a - 0.25) / 1.9, 0, 1)))
        s = collar(g, c, [lambda a: (0, 0, 0), lambda a: (0.018 + 0.022 * k(a), 0.006, 0.004), lambda a: (0.030 + 0.040 * k(a), 0.020, 0.006), lambda a: (0.020 + 0.045 * k(a), 0.042 + 0.02 * k(a), 0.004), lambda a: (-0.012 + 0.010 * k(a), 0.050 + 0.045 * k(a), 0),
                          lambda a: (-0.045 - 0.075 * k(a), 0.040 + 0.045 * k(a), 0), lambda a: (-0.050 - 0.120 * k(a), 0.020 + 0.012 * k(a), 0)], gap=0.0, n=40)
        s.relax(2, s.rim())
        g.add(s, 1, rim=False)
        for d in (1, -1):
            b = strip(g.measure, Front(c, s), [(d * 0.030, y) for y in np.linspace(1.44, 1.27, 7)], 0.007, 0.004, 3, 66, 0.003)
            g.add(b, 2, rim=False)
    tunic(st, name, out, tmp, 0.86, rows=(), straps=False, collar_high=0, draw=draw, stuff="fleece", more=hood, air=[(0.80, 0.020), (0.88, 0.024), (0.96, 0.044), (1.05, 0.044), (1.12, 0.046), (1.28, 0.032), (1.40, 0.018), (1.5, 0.008)],
          arm_air=((0.0, 0.026), (0.25, 0.034), (0.44, 0.036), (0.48, 0.014), (0.53, 0.012)), regions=[CLOTH_0("cloth", 11, "color", 0.92, paint2="accent", share=0), CLOTH_0("hood", 11, "color", 0.92), CLOTH_0("cord", 0, "white", 0.8)])


def open_coat(st, name, out, tmp, deep, hem, regions, inner=None, shawl=False, broad=0.085, belt=None, draw=None, stuff="leather", air=None, arm_air=None, zip_=False, levels=(2600, 740, 210), bones=FORE, flare=0.03, wide=0.066, notch=1.39, cutaway=0.0, sleeve=None, thick=0.004, extra=None):
    g = Garment(st, "m")
    m = g.measure
    under = []
    if inner:
        t = inner(g)
        under = [t]
    c = coat(g, deep, wide, hem, air=air, under=under, stuff=stuff, log=name, cutaway=cutaway, arm_air=arm_air, flare=flare, sleeve=sleeve)
    if inner:
        rib_ = rib(g, t, 0.018) if inner is inner_tee else None
        t = buried(g, t, c, 0.03, 0.07)
        g.add(t, 1, rim=False)
        if rib_:
            g.add(rib_, 1, rim=False)
    g.add(c, 0, thick=thick)
    fr = Front(c)
    lapel(g, c, fr, deep, wide, broad, notch, 0.0, region=2, shawl=shawl, lift=0.005)
    k = lambda a: float(ease(np.clip((a - 0.35) / 1.4, 0, 1)))
    g.add(collar(g, c, [lambda a: (0, 0, 0), lambda a: (0.030 * k(a) + 0.004, 0.001, 0), lambda a: (0.034 * k(a) + 0.006, 0.008, 0), lambda a: (0.004, 0.017, 0), lambda a: (-0.026 - 0.004 * k(a), 0.026 + 0.010 * (1 - k(a)), 0.004)], gap=0.45 if shawl else 0.62), 2, rim=False)
    if extra:
        extra(g, c, fr)
    g.finish(name, out, tmp, regions, levels, bones, (240, 90, 40), draw=(lambda P: draw(P, m)) if draw else None)


def inner_tee(g):
    m = g.measure
    s = top(g, [(0.9, 0.010), (1.1, 0.012), (1.3, 0.010), (1.5, 0.005)], 0.93, round_neck(m, 0.004, 0, 0.004), 0.10, ((0, 0.008), (0.1, 0.008)))
    return s


@piece("m_biker")
def biker(st, name, out, tmp):
    def draw(P, m):
        front = (P.label % 20 == 0) & (P.sheet == 3 - 1)
        b = P.sheet >= 0
        zipx = P.x - 0.055 - 0.18 * (P.y - 1.10)
        teeth = (np.abs(P.x + 0.070 + 0.16 * (P.y - 1.15)) < 0.0032) & (P.label == 0) & (P.y < 1.18)
        pk = (np.abs(P.y - 1.235 - 0.35 * (np.abs(P.x) - 0.09)) < 0.0032) & (np.abs(np.abs(P.x) - 0.095) < 0.045) & (P.label == 0)
        low = (np.abs(P.y - 1.035 - 0.5 * (np.abs(P.x) - 0.10)) < 0.0032) & (np.abs(np.abs(P.x) - 0.105) < 0.035) & (P.label == 0)
        quilt = (P.label >= 20) * (P.arm < 0.10) * line((P.arm / 0.012) % 1 - 0.5, 0.12) * 0.0010
        crinkle = rng_noise(P, 0.010, 3) * 0.00022 + rng_noise(P, 0.0035, 4) * 0.00008
        return {"pat": np.clip((teeth | pk | low).astype(float), 0, 1), "h": -quilt + crinkle * 1.0, "shade": 1 + 0.10 * rng_noise(P, 0.02, 9)}
    open_coat(st, name, out, tmp, 1.12, 0.955, [CLOTH_0("leather", 4, "hide", 0.42, paint2="silver", share=1), CLOTH_0("tee", 11, "white", 0.85), CLOTH_0("lapel", 4, "hide", 0.40)], inner_tee, broad=0.098, draw=draw, cutaway=0.012, levels=(2500, 720, 210))


@piece("m_robe")
def robe(st, name, out, tmp):
    """Terry cloth to below the knee, shawl collar, tied."""
    def tied(g, c, fr):
        m = g.measure
        y = 1.085
        th = np.linspace(0, 2 * math.pi, 30, endpoint=False)
        ring_ = []
        for dy, o in ((-0.024, 0.002), (-0.020, 0.008), (0.020, 0.008), (0.024, 0.002)):
            row = []
            for a in th:
                d = np.array([math.sin(a), 0, math.cos(a)])
                q, n = fr.at(0, y + dy, d=tuple(-d))
                row.append(q + d * o)
            ring_.append(row)
        R = np.array(ring_)
        rad = gaussian_filter1d(R, 1.5, axis=1, mode="wrap")
        b = grid_sheet(m, rad[::-1], closed=True, label=80)
        g.add(b, 3, rim=False)
        fb = Front(c, b)
        q, n = fb.at(0.02, y)
        knot_of_tie(g, c, q + n * 0.002, 3, n, 0.050, 0.046)
        for x0, x1, y1 in ((0.012, 0.045, 0.78), (0.030, 0.075, 0.72)):
            g.add(strip(m, fb, [(x0 + (x1 - x0) * t, y - 0.01 - (y - y1) * t) for t in np.linspace(0, 1, 9)], 0.042, 0.007, 3, 81, 0.004), 3, rim=False)
    loops_ = lambda P, m: {"h": rng_noise(P, 0.004, 2) * 0.00025, "shade": 1 + 0.03 * rng_noise(P, 0.003, 2), "pat": 0 * P.x}
    open_coat(st, name, out, tmp, 1.10, 0.42, [CLOTH_0("cloth", 12, "color", 0.95, paint2="accent", share=0), CLOTH_0("tee", 11, "white", 0.85), CLOTH_0("lapel", 12, "color", 0.95), CLOTH_0("belt", 12, "color", 0.95)], None, True, 0.080, draw=loops_, stuff="terry",
              air=[(0.80, 0.036), (1.0, 0.030), (1.09, 0.026), (1.28, 0.032), (1.40, 0.020), (1.5, 0.010)], arm_air=((0, 0.026), (0.25, 0.036), (0.40, 0.042), (0.53, 0.050)), flare=0.045, wide=0.052, bones=FORE + ["neck", "top", "chest", "shoulderL", "shoulderR"], sleeve=0.46, extra=tied, thick=0.006)


@piece("m_jumpsuit")
def jumpsuit(st, name, out, tmp):
    """White, high collar, studs: the king's suit, upper half."""
    g = Garment(st, "m")
    m = g.measure
    s = top(g, [(1.0, 0.008), (1.12, 0.014), (1.28, 0.014), (1.40, 0.010), (1.5, 0.006)], 1.022, v_neck(m, 1.27, 0.060), m.upper + m.lower - 0.03, ((0, 0.012), (0.25, 0.015), (0.38, 0.020), (0.52, 0.050)))
    g.drape(s, "wool", pin=1 - step(s.v[:, 1], 1.026, 1.040), loose=1.01, log=name)
    g.add(s, 0, rim=s.v[:, 1] > 1.05)
    c = collar(g, s, [lambda a: (0, 0, 0), lambda a: (0.045, 0.010, 0), lambda a: (0.085 - 0.02 * max(0, 1 - a), 0.030, 0), lambda a: (0.083 - 0.02 * max(0, 1 - a), 0.034, 0), lambda a: (0.020, 0.014, 0)], gap=0.42)
    g.add(c, 1, rim=False)
    fr = Front(s)
    # the great belt
    th = np.linspace(0, 2 * math.pi, 28, endpoint=False)
    R = []
    for y, o in ((1.000, 0.003), (1.004, 0.008), (1.066, 0.008), (1.070, 0.003)):
        row = []
        for a in th:
            d = np.array([math.sin(a), 0, math.cos(a)])
            q, _ = fr.at(0, max(y, 1.03), d=tuple(-d))
            row.append(np.array([q[0], y - 0.012 * max(0, math.cos(a)) ** 6, q[2]]) + d * (o + 0.004))
        R.append(row)
    b = grid_sheet(m, np.array(R)[::-1], closed=True, label=80)
    g.add(b, 2, rim=False)
    fb = Front(b)
    for x in (-0.09, -0.045, 0, 0.045, 0.09):
        q, n = fb.at(x, 1.03)
        v, f = disc(q, n, 0.020 if x else 0.026, 0.005, 10)
        g.bit(v, f, q, 3, b)

    def draw(P):
        x, y = np.abs(P.x), P.y
        e = x - (0.030 + 0.9 * np.clip(y - 1.27, 0, 1) ** 0.9 * 0.45)
        star = np.abs(e - 0.018) < 0.0045
        pts = ((np.hypot(((y / 0.022) % 1 - 0.5) * 0.022, e - 0.038) < 0.0058) | (np.hypot(((y / 0.022) % 1 - 0.5) * 0.022, e - 0.0) < 0.0050) | star) & (P.label % 20 == 0) & (P.label < 20) & (y > 1.09)
        slv = (P.label >= 20) & (np.hypot(((P.arm / 0.024) % 1 - 0.5) * 0.024, P.seam - 0.012) < 0.0058)
        c = (P.sheet == 1) & (np.abs(P.rim - 0.008) < 0.003)
        k = gaussian_filter((pts | slv | c).astype(float), 0.7)
        return {"pat": k, "h": 0.0012 * k}
    g.finish(name, out, tmp, [CLOTH_0("cloth", 9, "color", 0.7, paint2="accent", share=1), CLOTH_0("collar", 9, "color", 0.7, paint2="accent", share=1), CLOTH_0("belt", 4, "color", 0.45, paint2="accent", share=1), {"name": "gem", "kind": 5, "paint": "accent", "rough": 0.25}], (2100, 600, 180), FORE + ["neck", "top", "chest", "shoulderL", "shoulderR"], (420, 150, 60), draw=draw)


# ---- over everything ---------------------------------------------------------------------------------------------------------

@piece("m_apron")
def apron(st, name, out, tmp):
    """The waiter's long apron, tied round the hips."""
    g = Garment(st, "m")
    m = g.measure
    s = top(g, [(0.8, 0.034), (1.045, 0.024), (1.1, 0.024)], 0.50, lambda v: 1.075 - v[:, 1], sleeves=False, down=lambda y: 0.020 * np.clip((0.85 - y) / 0.3, 0, 1.2))
    s.f["arm"][:] = -1
    s.clip(np.where(s.v[:, 2] > -0.02, 1.0, -1.0) if False else s.v[:, 2] - 0.0 + 0.055 * np.clip((s.v[:, 1] - 0.95) / 0.1, 0, 1) + 0.0)
    s = biggest(s)
    g.drape(s, "shirting", pin=step(s.v[:, 1], 1.045, 1.055), loose=1.02, log=name)
    g.add(s, 0)
    P_ = lambda P: {"h": -0.0011 * line(P.y - 1.045, 0.0018) - 0.0012 * line(P.x, 0.0016) * (P.y < 1.0) + pocket(P, 0.05, 0.14, 0.80, 0.93)}
    g.finish(name, out, tmp, [CLOTH_0("cloth", 0, "white", 0.8)], (700, 220, 80), None, draw=P_)


# ---- the knight --------------------------------------------------------------------------------------------------------------

@piece("m_knight")
def knight(st, name, out, tmp):
    """Breastplate, shoulder pieces, arm harness over mail, a tabard skirt."""
    g = Garment(st, "m")
    m = g.measure
    s = top(g, [(0.83, 0.030), (0.98, 0.024), (1.08, 0.022), (1.2, 0.036), (1.32, 0.034), (1.45, 0.018), (1.5, 0.012)], 0.62, round_neck(m, -0.030, 0.0, -0.006), m.upper + m.lower - 0.02, ((0, 0.040), (0.07, 0.040), (0.10, 0.020), (0.23, 0.020), (0.26, 0.032), (0.29, 0.022), (0.50, 0.022)), down=lambda y: 0.035, floor=0.012)
    s.relax(6, s.rim())
    skirt_ = s.copy()
    k = s.v[s.t][:, :, 1].mean(1) > 1.03
    s.t, s.label = s.t[k], s.label[k]
    s.tidy(0)
    skirt_.t, skirt_.label = skirt_.t[~k], skirt_.label[~k]
    skirt_.tidy(0)
    g.add(s, 0, thick=0.005)
    g.drape(skirt_, "wool", pin=step(skirt_.v[:, 1], 1.0, 1.02), loose=1.03, log=name)
    g.add(skirt_, 1)
    g.add(stand_collar(g, s, 0.045, 0.006, 0.0), 0, rim=False)
    fr = Front(s)

    def draw(P):
        x = np.abs(P.x)
        plate = (P.sheet != 1)
        lames = -0.0022 * (line((P.y - 1.035) / 0.045 % 1 - 0.5, 0.06) * box(P.y, 1.03, 1.17) + 0) * (P.label < 20)
        keel = 0.004 * np.exp(-x / 0.012) * (P.label == 0) * box(P.y, 1.16, 1.42, 0.05)
        arms = -0.0022 * sum(line(P.arm - a, 0.0022) for a in (0.075, 0.10, 0.235, 0.255, 0.275, 0.295, 0.46)) * (P.label >= 20)
        rivets = (np.hypot(((P.arm - 0.088) % 1), (P.seam % 0.03) - 0.015) < 0.003) * (P.label >= 20)
        dents = rng_noise(P, 0.03, 4) * 0.0004 + rng_noise(P, 0.006, 5) * 0.00006
        cross = ((np.abs(P.x) < 0.016) | (np.abs(P.y - 0.84) < 0.016)) & (P.label % 20 == 0) & (np.abs(P.x) < 0.055) & (np.abs(P.y - 0.82) < 0.085)
        trim = (P.rim < 0.012) & (P.y < 0.8)
        return {"h": np.where(plate, lames + keel + arms + dents + 0.001 * rivets, 0), "pat": np.where(plate, 0, (cross | trim).astype(float)), "shade": np.where(plate, 1 + 0.12 * rng_noise(P, 0.02, 7) - 0.35 * np.clip(-arms / 0.0022, 0, 1) - 0.3 * np.clip(-lames / 0.0022, 0, 1), 1)}
    g.finish(name, out, tmp, [{"name": "plate", "kind": 5, "paint": "silver", "rough": 0.34}, CLOTH_0("tabard", 9, "color", 0.85, paint2="accent", share=1)], (2300, 650, 190), None, draw=draw)


@piece("m_greaves")
def greaves(st, name, out, tmp):
    def draw(P):
        k = np.abs(P.y - 0.53)
        h = -0.0022 * (line(P.y - 0.60, 0.0024) + line(P.y - 0.47, 0.0024) + line(P.y - 0.11, 0.0024) + line(P.y - 0.08, 0.0024)) + 0.010 * np.exp(-(k / 0.035) ** 2) * (P.label % 20 == 0)
        return {"h": h + rng_noise(P, 0.02, 4) * 0.0004, "shade": 1 + 0.12 * rng_noise(P, 0.02, 7) - 0.3 * np.clip(-h / 0.0022, 0, 1)}
    trousers(st, name, out, tmp, [(-0.15, 0.010), (0.0, 0.012), (0.15, 0.014), (0.42, 0.016), (0.50, 0.026), (0.58, 0.016), (0.75, 0.020), (1.0, 0.018)], "leather", 5, crease=False, belt=False, draw=draw, hem=0.045, paint="silver", rough=0.34)
