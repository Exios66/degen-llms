"""The light of the city's pictures for a set that stands in them: the same sun, sky, exposure and hours as scripts/skyline (look.py), and the town itself, seen all round, as what surrounds it."""
import json, math, os, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); SKYLINE = os.path.abspath(HERE + '/../../skyline'); SHOWN = os.path.abspath(HERE + '/../../../docs/assets/skyline')


def look():
    """look.py of the city without its table of the sky, which only its own renders need"""
    import types; m = types.ModuleType('look'); src = open(SKYLINE + '/look.py').read(); a = src.index("_h=os.path"); b = src.index("WB=np.array"); exec(compile(src[:a] + src[b:], 'look.py', 'exec'), m.__dict__); return m


LOOK = look(); SUNT = np.array(json.load(open(HERE + '/sun.json'))['rows'])
HOURS = LOOK.HOURS


def hour(name):
    """what light.py of the city does for one of its six daylights"""
    el, az = HOURS[name]; ev = LOOK.exposure(el); shade, fill = LOOK.shade(el); d = dict(el=el, az=az, ev=ev if el > -12 else 0, shade=shade, fill=fill, night=float(np.interp(el, [-9, -2], [1, 0])) * 1.25, sun=None)
    if el > -1: rgb = np.array([np.interp(el, SUNT[:, 0], SUNT[:, i]) for i in (1, 2, 3)]) * LOOK.SUNWB * LOOK.landlight(el) * ev; d['sun'] = (rgb, az, el)
    elif el < -12: d['sun'] = (np.array([.62, .76, 1]) * .016, 118, 56)
    return d


def ring(place, layer):
    """a layer of the town round a place as linear light, its cover (1 = town, 0 = sky), and its record"""
    J = json.load(open(f'{SHOWN}/{place}.json')); m = J['layers'][layer]; a = np.asarray(Image.open(f'{SHOWN}/{place}.{layer}.webp').convert('RGB')).astype(np.float32) / 255; t = np.asarray(Image.open(f'{SHOWN}/{place}.matte.webp').convert('RGB')).astype(np.float32)[..., 0] / 255
    if t.shape != a.shape[:2]: t = np.asarray(Image.fromarray((t * 255).astype(np.uint8)).resize((a.shape[1], a.shape[0]))).astype(np.float32) / 255
    return (np.exp2(a * np.log2(1 + m['S'] * m['k'])) - 1) / m['k'], t, J


def around(place, layer, w=1024, ground=None):
    """the ring as a whole sphere, true north in the middle column, zenith at the top: (light, cover). Under the ring's lower edge its last rows go on, darker with depth"""
    L, a, J = ring(place, layer); h = w // 2; b = (np.arange(w) + .5) / w * 360 - 180; up = 90 - (np.arange(h) + .5) / h * 180; H = J['fov'] * J['h'] / J['w']; u = ((b - J['bearing']) / J['fov'] + .5) % 1; v = 1 - (up / H + J['below']); iu = np.minimum((u * L.shape[1]).astype(int), L.shape[1] - 1); iv = np.clip((v * L.shape[0]).astype(int), 0, L.shape[0] - 1)
    small = np.zeros((h, w, 3), np.float32); cover = np.zeros((h, w), np.float32); k = max(1, L.shape[1] // w)
    for d in range(k): small += L[iv][:, (iu + d) % L.shape[1]] / k; cover += a[iv][:, (iu + d) % L.shape[1]] / k
    over = v < 0; small[over] = 0; cover[over] = 0; low = v > 1
    if low.any(): last = L[-max(2, L.shape[0] // 60):].mean((0, 1)); small[low] = last if ground is None else ground; cover[low] = 1
    return small, cover


def sunlit(place, el, az):
    """share of the sun's disc that the town leaves open, seen from the place"""
    _, a, J = ring(place, 'day_noon'); H = J['fov'] * J['h'] / J['w']; u = ((az - J['bearing']) / J['fov'] + .5) % 1; v = 1 - (el / H + J['below'])
    if v < 0: return 1.0
    y, x = int(v * a.shape[0]), int(u * a.shape[1]); return float(1 - a[max(0, y - 3):y + 3, max(0, x - 4):x + 5].mean())


def aim(az, el, bearing):
    """direction towards something at a true bearing, in the game's axes, for a room that looks along `bearing`"""
    a = math.radians(az - bearing); e = math.radians(el); return (math.sin(a) * math.cos(e), math.sin(e), -math.cos(a) * math.cos(e))


if __name__ == '__main__':
    for n in HOURS: h = hour(n); print(n, h, 'open to the sun %.2f' % sunlit(sys.argv[1], h['el'], h['az']) if len(sys.argv) > 1 else '')
