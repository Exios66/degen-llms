"""python textures.py SOURCES OUT : the surface pictures of rooms and streets, and their entries in materials.json.

SOURCES is a folder of Poly Haven scans (CC0), NAME/NAME_{diff,nor_gl,rough,ao}_2k.jpg. Marble, carving, brass and enamel are computed here.
OUT is docs/assets/world: pictures go to OUT/tex, entries into OUT/materials.json beside those of others.
In a surface picture colour is sRGB, `n` is an OpenGL normal map, `o` holds occlusion, roughness and metal.
"""
import json, math, os, sys
import numpy as np
from PIL import Image
import cv2

SRC, OUT = (sys.argv + ['', ''])[1:3]; G = np.random.default_rng
lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
srgb = lambda a: np.where(np.clip(a, 0, 1) <= .0031308, np.clip(a, 0, 1) * 12.92, 1.055 * np.clip(a, 1e-9, 1) ** (1 / 2.4) - .055)
hexl = lambda h: lin(np.array([(h >> k & 255) / 255 for k in (16, 8, 0)]))
grey = lambda v: np.repeat(v[..., None], 3, -1)


def noise(n, size, seed, power=1.6, an=(1, 1), h=None):
    """noise without seams; `size` is that of its largest features in pixels, `power` how fast the small ones fade"""
    h = h or n; g = np.fft.rfft2(G(seed).normal(size=(h, n))); fy = np.fft.fftfreq(h)[:, None] * an[1]; fx = np.fft.rfftfreq(n)[None] * an[0]
    k = np.hypot(fx, fy) * size; w = 1 / (1 + k ** 2) ** power; w[0, 0] = 0; a = np.fft.irfft2(g * w, s=(h, n)); return (a / a.std()).astype(np.float32)


def shift(a, dx, dy):
    h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w].astype(np.float32); return cv2.remap(np.pad(a, ((0, 1), (0, 1)) + ((0, 0),) * (a.ndim - 2), 'wrap').astype(np.float32), ((x + dx) % w).astype(np.float32), ((y + dy) % h).astype(np.float32), cv2.INTER_LINEAR)


def bumps(h, k):
    """normal map of a height field; k = height of 1 in pixels"""
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k / 2; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k / 2; n = np.stack([-dx, dy, np.ones_like(h)], -1); return n / np.linalg.norm(n, axis=-1, keepdims=True) * .5 + .5


TABLE = {}


def save(name, c=None, n=None, rough=None, ao=None, metal=None, q=78, **entry):
    os.makedirs(OUT + '/tex', exist_ok=True); w = lambda a, tag, q: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/tex/{name}_{tag}.webp', quality=q, method=6)
    if c is not None: w(srgb(c), 'c', q); entry['map'] = f'{name}_c.webp'
    if n is not None: w(n, 'n', 80); entry['normal'] = f'{name}_n.webp'
    if rough is not None and np.ndim(rough): one = np.ones_like(rough); w(np.stack([one if ao is None else ao, rough, one * (metal or 0) if np.ndim(metal) == 0 else metal], -1), 'o', 74); entry['orm'] = f'{name}_o.webp'; entry.setdefault('rough', 1); entry.setdefault('metal', 1 if metal is not None else 0)
    elif rough is not None: entry['rough'] = rough
    TABLE[name] = entry


# ── polished stone ──
def veins(n, seed, size, sharp, warp=22, drift=1.6):
    """thin cracks filled with another mineral: where a slow noise passes nought, bent by others"""
    a = noise(n, size, seed, 1.9, (1, drift)); wx, wy = (noise(n, size * .45, seed + k, 1.5) * warp for k in (1, 2)); fx, fy = (noise(n, 40, seed + k, 1.2) * warp * .22 for k in (3, 4))
    return np.exp(-np.abs(shift(a, wx + fx, wy + fy)) * sharp)


def marble(name, base, dark, light, vein, kind, seed, n=1024, size=2.4, **e):
    cloud = noise(n, 260, seed, 1.5) * .5 + noise(n, 70, seed + 1, 1.4) * .32 + noise(n, 14, seed + 2, 1.0) * .16; t = np.clip(cloud * .28 + .5, 0, 1)[..., None]
    c = (hexl(dark) * (1 - t) + hexl(light) * t) * .55 + hexl(base) * .45
    mask = np.clip(noise(n, 220, seed + 5, 1.7) * .55 + .45, 0, 1)
    if kind == 'crema': v = veins(n, seed + 10, 330, 26, 40) * mask * .55 + veins(n, seed + 20, 150, 34, 24) * np.clip(1.1 - mask, 0, 1) * .34 + veins(n, seed + 30, 60, 22, 12) * .10; fleck = np.clip(noise(n, 5, seed + 7, .9) - 1.7, 0, 1) * .10
    if kind == 'emperador': v = veins(n, seed + 10, 170, 16, 46) * (.35 + .65 * mask) * .8 + veins(n, seed + 20, 85, 18, 30) * .5 + veins(n, seed + 30, 38, 10, 14) * .20; fleck = np.clip(noise(n, 9, seed + 7, 1.1) - 1.2, 0, 1) * .25
    if kind == 'portoro': v = veins(n, seed + 10, 420, 44, 60, 2.6) * mask ** 1.5 * 1.0 + veins(n, seed + 20, 240, 60, 34, 2.2) * np.clip(mask - .35, 0, 1) * .8 + veins(n, seed + 30, 90, 40, 16) * np.clip(mask - .6, 0, 1) * .6; fleck = np.zeros((n, n))
    if kind == 'verde': v = veins(n, seed + 10, 200, 14, 60) * .5 * (.4 + mask) + veins(n, seed + 20, 70, 14, 30) * .35; fleck = np.clip(noise(n, 7, seed + 7, 1.1) - .9, 0, 1) * .22
    v = np.clip(v + fleck, 0, 1)[..., None]; c = c * (1 - v) + hexl(vein) * v
    # polish: a trace of wear in the shine, veins a little duller
    r = np.clip(.115 + .018 * noise(n, 120, seed + 40, 1.4) + .012 * noise(n, 6, seed + 41, 1.) + .05 * v[..., 0], .05, .4)
    save(name, c, None, r, size=size, detail='stone', specular=1.0, **e)


# ── carved plaster: one sheet of bands, each without a seam from left to right ──
def dome(sheet, x, y, r, h, power=.5):
    """raise a round hill"""
    H, W = sheet.shape; x0, x1, y0, y1 = int(x - r - 1), int(x + r + 2), max(0, int(y - r - 1)), min(H, int(y + r + 2))
    if y1 <= y0: return
    yy, xx = np.mgrid[y0:y1, x0:x1]; d = ((xx - x) ** 2 + (yy - y) ** 2) / (r * r); q = np.where(d < 1, h * (1 - d).clip(0) ** power, 0); ix = np.arange(x0, x1) % W; sheet[y0:y1, ix] = np.maximum(sheet[y0:y1, ix], q)


def leaf(sheet, x, y, a, l, w, h=1.0, lobes=5):
    """a carved leaf lying from x, y in direction a: hollow halves, a sharp rib, notched edge"""
    n = max(8, int(l * 1.4)); ca, sa = math.cos(a), math.sin(a)
    for i in range(n):
        t = i / (n - 1); hw = w * math.sin(math.pi * min(1, .10 + .9 * t)) ** .7 * (.72 + .28 * abs(math.sin(math.pi * lobes * t))) * (1 - .25 * t); bend = .5 * l * .22 * math.sin(math.pi * t)
        m = max(3, int(hw * 1.3))
        for s in np.linspace(-1, 1, 2 * m + 1):
            u = s * hw; px = x + ca * l * t - sa * (u + bend); py = y + sa * l * t + ca * (u + bend); q = h * (.42 + .42 * abs(s) ** .8 - .5 * max(0, abs(s) - .8) + .5 * math.exp(-(s / .16) ** 2)) * (1 - .3 * t)
            X, Y = int(px) % sheet.shape[1], int(py)
            if 0 <= Y < sheet.shape[0] - 1:
                for dy in (0, 1):
                    for dx in (0, 1): sheet[Y + dy, (X + dx) % sheet.shape[1]] = max(sheet[Y + dy, (X + dx) % sheet.shape[1]], q)


def scrolls(w, h, turns=2):
    """a running scroll of acanthus: a wave of stem, a spiral in every bay, turned about from bay to bay"""
    s = np.zeros((h, w), np.float32); bay = w / turns
    for k in range(turns):
        up = 1 if k % 2 == 0 else -1; cx = (k + .5) * bay; cy = h / 2 + up * h * .02; R = min(bay * .40, h * .43); N = 460
        for i in range(N):
            t = i / N; ang = up * (math.pi * 1.0 + t * math.pi * 4.1); r = R * (1 - t) ** .85 + R * .10; x, y = cx + r * math.cos(ang) * 1.10, cy + r * math.sin(ang) * .98; dome(s, x, y, h * (.036 - .012 * t), .85 + .1 * t)
            if i % 34 == 12 and t < .80:
                out = ang + up * .95; l = h * (.21 - .12 * t); leaf(s, x, y, out, l, l * .30, .9)
                if t < .5: leaf(s, x, y, ang + math.pi - up * .7, l * .8, l * .24, .75)
        for i in range(8): leaf(s, cx, cy, i * math.pi / 4 + .2, h * .105, h * .036, 1.05, 2)
        dome(s, cx, cy, h * .034, 1.25)
        # the stem to the next bay, and leaves in the gores
        for i in range(120): t = i / 120; x = cx - R * 1.05 + t * -(bay - 2.1 * R) * 1.0; y = cy + up * (h * .30 * math.sin(t * math.pi) * .6); dome(s, x, y, h * .034, .85)
        for sx in (-1, 1):
            for sy in (-1, 1): leaf(s, cx + sx * bay * .5, h / 2 + sy * h * .08, math.atan2(sy * 1.0, sx * -.55), h * .36, h * .085, .9); leaf(s, cx + sx * bay * .47, h / 2 + sy * h * .12, math.atan2(sy, sx * -1.6), h * .26, h * .06, .75)
    return s


def eggs(w, h, n):
    s = np.zeros((h, w), np.float32); p = w / n
    for k in range(n):
        cx = (k + .5) * p; yy, xx = np.mgrid[0:h, 0:w]; dx = (xx - cx + w / 2) % w - w / 2; y = (yy - h * .40) / (h * .46); r = np.hypot(dx / (p * .25) * (1 + .12 * y), y); s = np.maximum(s, np.where(r < 1, .25 + .95 * np.sqrt(np.maximum(0, 1 - r ** 2)), 0)); s = np.maximum(s, .62 * np.exp(-((r - 1.24) / .10) ** 2)); d2 = (xx - k * p + w / 2) % w - w / 2; s = np.maximum(s, np.where((np.abs(d2) < p * .055 * (1.4 - yy / h)), .8 * (1 - np.abs(d2) / (p * .09)), 0))
    s[: int(h * .07)] = .9; s[int(h * .93):] = .5; return s


def beads(w, h, n):
    s = np.zeros((h, w), np.float32); p = w / n
    for k in range(n): dome(s, (k + .5) * p, h / 2, min(p * .46, h * .42), 1.0)
    return s


def leafband(w, h, n):
    """a row of small upright leaves, water-leaf fashion"""
    s = np.zeros((h, w), np.float32); p = w / n
    for k in range(n): leaf(s, (k + .5) * p, h * .96, -math.pi / 2, h * .92, p * .42, 1.0, 3); leaf(s, k * p, h * .96, -math.pi / 2, h * .74, p * .26, .55, 2)
    return s


BANDS = {}      # name: (v from, v to, metres of one repeat, metres high)


def hollow(h, k, reach=30, ways=16):
    """how much of the open sky each place of a relief sees: h = 1 stands k pixels high"""
    a = np.zeros_like(h)
    for w in range(ways):
        t = 2 * math.pi * w / ways; top = np.zeros_like(h)
        for r in np.unique(np.round(np.geomspace(1, reach, 9)).astype(int)): q = np.roll(h, (int(round(math.sin(t) * r)), int(round(math.cos(t) * r))), (0, 1)); top = np.maximum(top, (q - h) * k / r)
        a += 1 - top / np.sqrt(1 + top ** 2)
    return a / ways


def carving(n=1024):
    S = 2; N = n * S; sheet = np.zeros((N, N), np.float32); y = 0; pad = 10 * S
    for name, h, run, make in (('scroll', 336, 1.72, lambda w, h: scrolls(w, h, 2)), ('lace', 300, 1.5, lambda w, h: np.maximum(scrolls(w, h, 4), 0)), ('leaves', 128, 1.6, lambda w, h: leafband(w, h, 10)), ('eggs', 108, 1.28, lambda w, h: eggs(w, h, 11)), ('beads', 40, .82, lambda w, h: beads(w, h, 20))):
        hh = h * S; a = make(N, hh - 2 * pad); sheet[y + pad: y + hh - pad] = a; BANDS[name] = (round(1 - (y + pad) / N, 5), round(1 - (y + hh - pad) / N, 5), run, round(run * (hh - 2 * pad) / N, 4)); y += hh
    sheet = cv2.GaussianBlur(sheet, (0, 0), 1.6); h = cv2.resize(sheet, (n, n), interpolation=cv2.INTER_AREA)
    # hollows hold shade and old dust, edges are rubbed lighter
    ao = hollow(h, 46); deep = sum(np.clip(cv2.GaussianBlur(h, (0, 0), s) - h, 0, 1) * w for s, w in ((3, .8), (9, .8), (22, .5))); edge = np.clip(h - cv2.GaussianBlur(h, (0, 0), 5), 0, 1)
    c = np.array([1, 1, 1.]) * (.90 + .16 * edge - .02 * noise(n, 40, 3, 1.3))[..., None] * (1 - (1 - ao[..., None]) * np.array([.62, .70, .80])); return h, c, ao


def scan(name, src, n=1024, mean=None, sat=1.0, keep=1.0, strength=1.0, rk=(0, 1), **e):
    """a scanned surface, brought to a mean colour; keep = how much of its unevenness stays; rk = roughness: (add, times)"""
    L = lambda m, g=False: (lambda f: np.asarray(Image.open(f).convert('RGB').resize((n, n), Image.LANCZOS)).astype(np.float32) / 255 if os.path.exists(f) else None)(f'{SRC}/{src}/{src}_{m}_2k.jpg')
    c = lin(L('diff')); m = c.mean((0, 1)); g = c / m; l = g.mean(-1, keepdims=True); g = l + (g - l) * sat; low = cv2.GaussianBlur(np.tile(g, (1, 1, 1)), (0, 0), n / 9, borderType=cv2.BORDER_WRAP if False else cv2.BORDER_REFLECT); g = g / (low ** .55); g = 1 + (g - 1) * keep; c = np.clip(g * (hexl(mean) if mean is not None else m), 0, 1)
    k = L('nor_gl'); k = np.tile([.5, .5, 1.], (n, n, 1)) if k is None else k; v = k * 2 - 1; v[..., :2] *= strength; v /= np.linalg.norm(v, axis=-1, keepdims=True); r = L('rough'); r = np.full((n, n), .8) if r is None else r[..., 0]; a = L('ao'); save(name, c, v * .5 + .5, np.clip(rk[0] + r * rk[1], .04, 1), None if a is None else a[..., 0], **e)


# ── beach ──
def sand():
    """a dry beach many feet have crossed, and the smooth wet sand where the sea runs up; computed, 3 m and 2 m a tile"""
    n = 1024; S = 3.0; px = n / S; g = G(77); y, x = np.mgrid[0:n, 0:n].astype(np.float32); h = .012 * noise(n, 170, 1, 1.5) + .005 * noise(n, 40, 2, 1.4)
    for i in range(300):      # a foot sinks in, pushes a rim up in front and behind, and wipes out what was there; most prints have slumped
        a = g.normal(0, .5) + (math.pi if g.random() < .5 else 0) + (g.random() < .3) * 1.4; cx, cy = g.random(2) * n; L, W = g.uniform(.20, .30) * px / 2, g.uniform(.13, .19) * px / 2; dx = (x - cx + n / 2) % n - n / 2; dy = (y - cy + n / 2) % n - n / 2; ca, sa = math.cos(a), math.sin(a); u = (dx * sa + dy * ca) / L; v = (dx * ca - dy * sa) / (W * (1 + .22 * np.clip(u, -1, 1))); wob = 1 + .10 * np.sin(3 * np.arctan2(v, u) + cx) + .06 * np.sin(5 * np.arctan2(v, u) + cy); r = (np.abs(u) ** 2.4 + np.abs(v) ** 2.4) ** (1 / 2.4) * wob; d = g.uniform(.008, .030) * (1 if i > 190 else .6); soft = g.uniform(1.6, 3.6)
        inside = 1 / (1 + np.exp((r - 1) * soft * 1.6)); rim = np.exp(-((r - 1.35) / .34) ** 2) * d * (.30 + .22 * u.clip(-1, 1)); pan = -d * (1 + .35 * np.cos(u * 3.4)) + .003 * np.sin(cx); h = h * (1 - .8 * inside) + pan * inside + rim
    for i in range(42):      # heels dragged, toes dug in
        cx, cy = g.random(2) * n; dx = (x - cx + n / 2) % n - n / 2; dy = (y - cy + n / 2) % n - n / 2; r = np.hypot(dx, dy * g.uniform(.6, 1)) / (px * g.uniform(.05, .13)); h += g.uniform(-.018, .012) * np.exp(-r ** 2)
    h = cv2.GaussianBlur(np.tile(h.astype(np.float32), (3, 3)), (0, 0), 2.2)[n:2 * n, n:2 * n]; crumb = np.clip(noise(n, 9, 5, 1.1) - .9, 0, 2); h = h + .0016 * crumb + .0011 * noise(n, 5, 6, .9); fine = noise(n, 2.2, 7, .7); ao = hollow(h, px * .9, 22, 10); low = noise(n, 260, 8, 1.6)
    up = (h - cv2.GaussianBlur(h, (0, 0), 30)) / .012; c = hexl(0xd9c6a4) * (1 + .035 * fine + .030 * low + .045 * np.clip(up, -1.6, 1.4))[..., None] * (1 - (1 - ao[..., None]) * np.array([.55, .66, .76])); speck = (noise(n, 2.6, 9, .8) > 2.75)[..., None]; pale = (noise(n, 3.4, 10, .9) > 2.9)[..., None]; c = np.where(speck, c * .62, np.where(pale, c * 1.18, c))
    save('sand', c, cv2.resize(bumps(h * px + .07 * fine, 1.0).astype(np.float32), (768, 768), interpolation=cv2.INTER_AREA), np.full((512, 512), .94), cv2.resize(ao.astype(np.float32), (512, 512), interpolation=cv2.INTER_AREA), q=70, size=S, detail='stone')
    n = 512; h = noise(n, 60, 21, 1.5, (.5, 1.6)) * .8 + noise(n, 7, 22, 1.1) * .10; low = noise(n, 130, 23, 1.6); save('sand_wet', hexl(0xb09670) * (1 + .03 * low + .02 * noise(n, 2.5, 24, .8))[..., None], bumps(h, .55), np.clip(.40 + .05 * low + .03 * h, .2, 1), size=2.0, detail='stone')


def main():
    n = 1024
    marble('marble_cream', 0xe6d8bf, 0xd9c7a8, 0xf1e7d4, 0xb08f62, 'crema', 100, mirror=.55)
    marble('marble_brown', 0x59402c, 0x3c2819, 0x77563a, 0xc9ab84, 'emperador', 200, size=1.6, mirror=.5)
    marble('marble_black', 0x1a1715, 0x100e0d, 0x26211d, 0xc9a566, 'portoro', 300, size=2.0, mirror=.5)
    marble('marble_gold', 0xc99a4e, 0xb07f38, 0xdcb468, 0x7a4a20, 'crema', 400, size=1.6, mirror=.5)
    marble('marble_green', 0x2f4a3c, 0x1d3228, 0x476553, 0x9db39c, 'verde', 500, size=1.6, mirror=.5)
    marble('marble_white', 0xe9e6e0, 0xdcd8d2, 0xf4f2ee, 0x8f8d8c, 'crema', 600, size=2.4)
    # painted plaster of the halls: rolled, with the light unevenness of many coats; colour comes from the vertices
    p = noise(512, 3.2, 1, 1.2) * .7 + noise(512, 1.4, 2, 1.) * .3; cl = noise(512, 150, 3, 1.5)
    save('plaster', grey(np.clip(.965 + .010 * cl + .004 * p, 0, 1)), bumps(p, .35), np.clip(.62 + .03 * cl + .02 * p, 0, 1), size=.9, detail='stone')
    h, c, ao = carving(); save('carved', c, bumps(h, 15.0), np.clip(.62 - .06 * h, 0, 1), ao, size=1, bands=BANDS)
    # metals
    sm = noise(512, 34, 11, 1.4); fine = noise(512, 3, 12, 1.0); hair = noise(512, 260, 13, .9, (1, 90))
    save('brass', grey(np.clip(.95 + .022 * sm, 0, 1)) * hexl(0xd8b070), bumps(noise(512, 120, 15, 1.3), 1.6), np.clip(.17 + .035 * sm + .008 * fine, .08, 1), metal=1, size=.8, detail='metal', color=[.60, .57, .53])
    save('bronze', grey(np.clip(.86 + .04 * sm + .01 * fine, 0, 1)) * hexl(0x6e4e30), bumps(sm + fine * .3, .08), np.clip(.32 + .03 * sm, .1, 1), metal=1, size=.8, detail='metal')
    save('goldleaf', np.clip(1 + .05 * sm + .03 * fine, 0, 1.2)[..., None] * hexl(0xdcbf86) * .92, bumps(noise(512, 60, 14, 1.2) + fine * .4, .16), np.clip(.34 + .06 * sm + .03 * fine, .1, 1), metal=1, size=1.1, detail='metal', color=[.72, .69, .64])
    save('steel', grey(np.clip(.62 + .006 * sm + .02 * hair, 0, 1)) * np.array([1, .99, .97]), None, np.clip(.30 + .012 * sm + .04 * hair, .08, 1), metal=1, size=.8, detail='metal')
    save('iron', grey(np.clip(1 + .08 * fine + .05 * sm, 0, 2)) * hexl(0x1b1a1a), bumps(fine, .5), np.clip(.48 + .05 * sm, .1, 1), size=.5, detail='metal')
    TABLE['glass'] = dict(color=[.93, .97, .96], rough=.03, metal=0, glass=True); TABLE['city_glass'] = dict(color=[.9, .95, .95], rough=.02, metal=0, glass=True)
    for k, e in {'glow': [1, 1, 1], 'glow_warm': [7, 5.2, 3.2], 'glow_sign': [2.6, 2.1, 1.4], 'glow_soft': [4, 3.8, 3.4], 'glow_lamp': [9, 6.8, 4.0], 'glow_poster': [1.1, 1.0, .9]}.items(): TABLE[k] = dict(color={'glow_lamp': [.72, .70, .64], 'glow_sign': [.075, .048, .026], 'glow_poster': [.35, .33, .30]}.get(k, [.5, .5, .48]), rough=.35, metal=0, emit=e)
    # crystal lit from within: rows of cut studs, each with its own sparkle; milk glass with the lamps behind it
    n = 256; y, x = np.mgrid[0:n, 0:n] / 32; u, w = (x + .5 * (y.astype(int) % 2)) % 1 - .5, y % 1 - .5; id_ = ((x + .5 * (y.astype(int) % 2)).astype(int) % 8) + 8 * y.astype(int); r = np.hypot(u, w); sp = G(5).random((64, 3))[id_ % 64]; stud = np.exp(-((u - .16 * (sp[..., 0] - .5) * 2) ** 2 + (w - .16 * (sp[..., 1] - .5) * 2) ** 2) * 60) * (.35 + 1.1 * sp[..., 2] ** 2) + .22 * np.clip(1 - r * 1.8, 0, 1) + .16 + .25 * (np.abs(r - .43) < .05)
    save('crystal', grey(np.clip(stud, 0, 1)) * np.array([1, .93, .82]), rough=.2, size=.28, emit=[14, 12.9, 11]); g = noise(256, 90, 6, 1.4); save('milk', grey(np.clip(.82 + .07 * g, 0, 1)) * np.array([1, .975, .93]), rough=.3, size=1.1, emit=[5, 4.8, 4.4])
    y, x = np.mgrid[0:256, 0:256] / 255; ray = np.clip(noise(256, 60, 8, 1.2, (1.6, .12)), 0, 2) * (1 - y) ** 1.6; save('tank_back', np.clip(np.array([.03, .30, .46]) * (1 - y[..., None]) ** 1.1 + np.array([.002, .035, .085]) + ray[..., None] * np.array([.14, .30, .32]) * .7, 0, 1), rough=.5, size=1, emit=[.85, .85, .85], detail='none')
    y, x = np.mgrid[0:256, 0:256] / 256; c = np.zeros((256, 256, 3)); bay = (x * 6) % 1; c += np.array([1, .80, .55]) * (.10 + .45 * np.exp(-((y - .22) / .10) ** 2) + .16 * np.exp(-((y - .62) / .2) ** 2))[..., None]; c += np.array([1, .86, .62]) * (np.exp(-((bay - .5) / .05) ** 2 - ((y - .16) / .035) ** 2) * .9)[..., None]; c *= (1 - .55 * (np.abs(bay - .02) < .09))[..., None] * (1 - .5 * (y > .8))[..., None]; save('glow_lobby', np.clip(cv2.GaussianBlur(c.astype(np.float32), (0, 0), 2.2), 0, 1), rough=.08, size=11.4, emit=[1.5, 1.5, 1.5], detail='none', color=[.06, .056, .05], clearcoat=1.0)
    TABLE['pane_dark'] = dict(color=[.018, .022, .024], rough=.05, metal=0, specular=1.0, clearcoat=1.0)
    TABLE['paint'] = dict(color=[1, 1, 1], rough=.38, metal=0, specular=1.0); TABLE['enamel'] = dict(color=[1, 1, 1], rough=.16, metal=0, clearcoat=1.0)
    if SRC:
        scan('mahogany', 'dark_wood' if os.path.isdir(SRC + '/dark_wood') else 'wood_table_001', 1024, mean=0x4c2715, sat=.55, keep=.8, strength=.5, rk=(-.12, .7), size=1.2, detail='none', clearcoat=.6)
        scan('asphalt', 'asphalt_04', mean=0x4b4a49, sat=.5, keep=1.25, strength=1.0, size=2.6, detail='stone'); scan('paving', 'brushed_concrete', mean=0xb9ae9c, sat=.5, keep=.62, strength=.55, size=2.2, detail='stone'); scan('kerb', 'concrete_floor_02', 512, mean=0xa9a59c, sat=.3, keep=.42, strength=.6, size=1.6, detail='stone')
        scan('sandstone', 'white_plaster_02', 768, mean=0xd1c1a5, sat=.55, keep=.65, strength=.8, size=2.0, detail='stone'); scan('stucco', 'painted_plaster_wall', 512, mean=0xffffff, sat=.4, keep=.5, strength=1.0, size=1.6, detail='stone'); scan('gravel', 'gravel_floor', 512, mean=0xb09468, sat=.8, keep=1.0, strength=1.0, size=1.0, detail='stone'); scan('soil', 'coast_sand_01', 512, mean=0x5a4636, sat=.7, keep=1.0, size=1.2, detail='stone')
        scan('granite', 'granite_tile', 512, mean=0x4a4a4c, sat=.4, keep=.7, strength=.4, size=1.4, detail='stone'); scan('carpet_cut', 'dirty_carpet', 512, mean=0xffffff, sat=0, keep=.35, strength=.6, size=.7, detail='cloth')
    sand(); write()


def write():
    f = OUT + '/materials.json'; d = json.load(open(f)) if os.path.exists(f) else {}; d.update(TABLE); json.dump(d, open(f, 'w'), indent=1, sort_keys=True)
    for k in TABLE: print(k, [os.path.getsize(f'{OUT}/tex/{v}') // 1024 for v in (TABLE[k].get(t) for t in ('map', 'normal', 'orm')) if v], end='; ')


if __name__ == '__main__': main()
