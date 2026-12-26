"""Cubes into the file the game reads (docs/js/gfx/voxel/vox-file.js), and the layout both sides work out in the same way.

    P = Palette()
    suit = P.tone(0x20242c, P.stuff(rough=.8, vary=.05)); gold = P.tone(0xd8a848, P.stuff(rough=.25, metal=1, tilt=.5))
    grid = np.zeros((40, 80, 30), np.uint16)      # [x][y][z], a cell holds 0 or a tone
    write('thing.vox', P, [part('body', grid, P, cell=.025, at=(-.5, 0, -.375), hollow=True, bone=3)])

A file is gzip of: "VOX1", length of the header (u32), header (JSON), columns of numbers. All numbers but the hollows are varints of 7 bits a byte, low ones first; "way" means zigzag (0, -1, 1, -2, …).
    header  { tones: [[r, g, b, stuff], …] sRGB, stuffs: [{ rough, metal, glow, coat, vary, tilt, grain }, …], columns: [bytes, …], sheet: [w, h] of the light,
              parts: [{ name, n: [rectangles facing +x -x +y -y +z -z], cell: metres, at: [x, y, z] of the corner of cell 0 0 0, light: cells a dot of light (0 none), common: see common(), hollow: 0/1, …whatever the maker adds }, …] }
    columns plane (difference to the one before, from 0 for each side of each part), v and u (way, difference to the rectangle before; from 0 on a new plane), width - 1, height - 1,
            tone + 1 or 0 for a mosaic, tones of the mosaics row by row, hollows (a byte a face: 0 dark … 15 free, for every rectangle of a part that has them),
            then those of the sharp parts, five each: see keen() in things/pack.py
u, v are z, y on sides facing x; x, z facing y; x, y facing z.
"""
import gzip, json, struct
import numpy as np
import native

BEYOND = 65535      # solid and never drawn: behind walls, beyond panes
STUFF = dict(rough=.8, metal=0, glow=0, coat=0, vary=.05, tilt=0, grain=1)


def srgb(c):
    """0xrrggbb or three numbers 0..255 -> three numbers 0..255"""
    return ((c >> 16) & 255, (c >> 8) & 255, c & 255) if isinstance(c, (int, np.integer)) else tuple(int(round(float(x))) for x in c)


def linear(c): a = np.asarray(c, np.float64) / 255; return np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
def coded(a): a = np.clip(a, 0, 1); return np.where(a <= .0031308, a * 12.92, 1.055 * np.maximum(a, 1e-9) ** (1 / 2.4) - .055) * 255


class Palette:
    """what cubes can be made of. stuff: how it shines; tone: a colour of a stuff, in a group (a group becomes a part of its own when it is drawn)"""
    def __init__(self): self.stuffs = []; self.tones = []; self.groups = ['']; self.ids = [(-1, 0)]; self._t = {}; self._i = {}; self.mix = [1]
    def stuff(self, mix=1, **k):
        """rough, metal, glow (light it sends, times its colour), coat (lacquer 0..1), vary (how much one cube differs from the next), tilt (how much each leans: glitter), grain (cells a cube). mix=0: rectangles of one tone only"""
        s = {**STUFF, **k}
        if (s, mix) not in [(a, b) for a, b in zip(self.stuffs, self.mix[1:])]: self.stuffs.append(s); self.mix.append(mix)
        return [(a, b) for a, b in zip(self.stuffs, self.mix[1:])].index((s, mix))
    def tone(self, colour, stuff=0, group=''):
        c = (*srgb(colour), stuff)
        if group not in self.groups: self.groups.append(group)
        k = (self._t.setdefault(c, len(self.tones)), self.groups.index(group)); k[0] == len(self.tones) and self.tones.append(c)
        if k not in self._i: self._i[k] = len(self.ids); self.ids.append(k)
        return self._i[k]
    def tables(self):
        """for native.rects: kind, mix and group of every id, as arrays of 65536"""
        n = len(self.ids); t = np.array([i[0] for i in self.ids]); g = np.array([i[1] for i in self.ids]); s = np.array([self.tones[i][3] if i >= 0 else -1 for i in t]); kind = np.zeros(65536, np.uint16); mix = np.zeros(65536, np.uint8); part = np.zeros(65536, np.uint16)
        kind[1:n] = (s * len(self.groups) + g + 1)[1:]; mix[1:n] = np.array(self.mix)[s + 1][1:]; part[:n] = g; return kind, mix, part
    def tone_of(self): a = np.full(65536, -1, np.int32); a[:len(self.ids)] = [i[0] for i in self.ids]; return a
    def linear(self): """colour of every id, linear""" ; a = np.zeros((65536, 3), np.float32); a[1:len(self.ids)] = [linear(self.tones[i[0]][:3]) for i in self.ids[1:]]; return a


def order(r):
    """rectangles as they stand in the file"""
    return r[np.lexsort((r[:, 2], r[:, 3], r[:, 1], r[:, 0]))]


def part(name, grid, P, cell, at=(0, 0, 0), hollow=False, seen=None, group=None, light=0, most=512, split=0, reach=None, ground=None, rects=None, **fields):
    """the outer faces of a grid as one part. seen: grid with 2 where faces are looked at from (default: all air that is open to the outside); hollow: trace the dark in hollows, `reach` metres deep; ground: height of the floor under a standing thing, in metres"""
    if rects is None:
        kind, mix, grp = P.tables(); seen = native.air(grid) if seen is None else seen; r = native.rects(grid, seen, kind, mix, grp, most, split)
        if group is not None: r = r[r[:, 7] == P.groups.index(group)]
    else: r = rects
    r = order(r); t = P.tone_of(); many = r[:, 6] == 0; tones = np.where(many, -1, t[r[:, 6]]); mosaic = t[native.under(grid, r[many])]
    dark = np.rint(native.hollows((grid != 0).astype(np.uint8), r, reach=(reach or .3) / cell, ground=-1e9 if ground is None else (ground - at[1]) / cell) * 15).astype(np.uint8) if hollow and len(r) else np.zeros(0, np.uint8)
    return dict(name=name, rects=r, tones=tones, mosaic=mosaic, dark=dark, cell=cell, at=[round(float(v), 5) for v in at], light=light, hollow=int(bool(hollow)), **fields)


def sheet(sizes, width):
    """where rectangles of dots go on a sheet: high ones first, else in their own order, in rows from the top. -> places, height. The reader does the very same."""
    sizes = np.asarray(sizes); out = np.zeros_like(sizes); x = y = row = 0
    for i in np.argsort(-sizes[:, 1], kind='stable'):
        w, h = sizes[i]
        if x + w > width: x = 0; y += row; row = 0
        row = max(row, h); out[i] = (x, y); x += w
    return out, y + row


def common(p):
    """which faces of a part lie on the common ground: `common=[lowest, highest]` in metres says that whatever looks up between these heights shares one piece of the light's sheet, as it lies in the plan, one dot a cell. For trodden sand and the like, where thousands of slim rectangles each with dots of their own would show as planks. There must be no two such faces one above the other"""
    r = p['rects']; c = p.get('common'); y = (r[:, 1] + 1) * p['cell'] + p['at'][1]; return (r[:, 0] == 2) & (y > c[0]) & (y < c[1]) if c else np.zeros(len(r), bool)


def dots(parts):
    """size in dots of light of every rectangle of the parts that have light"""
    return np.concatenate([np.where(common(p)[:, None], p['rects'][:, 4:6], np.ceil(p['rects'][:, 4:6] / p['light'])).astype(np.int64) for p in parts if p['light']])


def lay(parts, width):
    """the light's sheet of these parts -> places of their rectangles, height, box of the common ground (x, y, w, h) or None"""
    n = dots(parts); m = np.concatenate([common(p) for p in parts if p['light']]); spot, h = sheet(np.where(m[:, None], 0, n), width)
    if not m.any(): return spot, h, None
    r = np.concatenate([p['rects'] for p in parts if p['light']])[m]; lo = r[:, 2:4].min(0); size = (r[:, 2:4] + r[:, 4:6]).max(0) - lo; assert size[0] <= width, 'the common ground is wider than the sheet'; spot[m] = r[:, 2:4] - lo + (0, h); return spot, h + int(size[1]), (0, int(h), int(size[0]), int(size[1]))


def varints(a):
    a = np.asarray(a, np.int64)
    if not len(a): return b''
    k = np.ones(len(a), np.int64)
    for s in (7, 14, 21, 28): k += a >= (1 << s)
    out = np.zeros((len(a), 5), np.uint8)
    for i in range(5): out[:, i] = ((a >> (7 * i)) & 127) | ((k > i + 1).astype(np.int64) << 7)
    return out[np.arange(5) < k[:, None]].tobytes()


way = lambda a: np.where(a >= 0, a * 2, -a * 2 - 1)


def write(path, P, parts, light=None, high=None, **header):
    """-> bytes written. light: width of the light's sheet, if there is one; high: its height, if it is more than needed. A dict anywhere in the header may bring `columns` (a list of bytes) of its own: they go behind the others, and `at` says from which on"""
    plane, us, vs, heads = [], [], [], []
    for p in parts:
        r = p['rects']; n = [int((r[:, 0] == d).sum()) for d in range(6)]; heads.append({**{k: v for k, v in p.items() if k not in ('rects', 'tones', 'mosaic', 'dark')}, 'n': n})
        if not len(r): continue
        new = np.r_[True, r[1:, 0] != r[:-1, 0]]; d = np.where(new, r[:, 1], r[:, 1] - np.r_[0, r[:-1, 1]]); fresh = new | (d != 0); plane.append(d); vs.append(np.where(fresh, r[:, 3], r[:, 3] - np.r_[0, r[:-1, 3]])); us.append(np.where(fresh, r[:, 2], r[:, 2] - np.r_[0, r[:-1, 2]]))
    cat = lambda k: np.concatenate([p[k] for p in parts]) if parts else np.zeros(0, int); R = cat('rects'); used = np.unique(np.r_[cat('tones'), cat('mosaic')]); used = used[used >= 0]; new = np.full(len(P.tones) + 1, -1); new[used] = np.arange(len(used)); old = [P.tones[i] for i in used]; stuffs = sorted({t[3] for t in old})
    one = lambda q: np.concatenate(q) if q else np.zeros(0, int); cols = [varints(one(plane)), varints(way(one(vs))), varints(way(one(us))), varints(R[:, 4] - 1), varints(R[:, 5] - 1), varints(np.where(cat('tones') < 0, 0, new[cat('tones')] + 1)), varints(new[cat('mosaic')]), cat('dark').astype(np.uint8).tobytes()]
    J = dict(tones=[[*t[:3], stuffs.index(t[3])] for t in old], stuffs=[P.stuffs[s] for s in stuffs], parts=heads, columns=[len(c) for c in cols])
    more = []
    def own(o):
        if not isinstance(o, dict): return o
        o = {k: own(v) for k, v in o.items()}
        if 'columns' in o: q = o.pop('columns'); o['at'] = len(more); more.extend(q)
        return o
    J.update({k: own(v) for k, v in header.items()}); J['columns'] += [len(c) for c in more]; cols += more
    if light: J['sheet'] = [light, int(high or lay(parts, light)[1])]
    head = json.dumps(J, separators=(',', ':')).encode(); head += b' ' * (-len(head) % 4); data = gzip.compress(b'VOX1' + struct.pack('<I', len(head)) + head + b''.join(cols), 9, mtime=0); open(path, 'wb').write(data); return len(data)


def corners(p):
    """the rectangles of a part as they lie in the room: (n, 4 corners, 3) in metres, anticlockwise from the front, and how far each corner is along u and v"""
    r = p['rects']; n = len(r); out = np.zeros((n, 4, 3)); a = r[:, 0] >> 1; plus = 1 - (r[:, 0] & 1); AX = np.array([[0, 2, 1], [1, 0, 2], [2, 0, 1]])[a]; i = np.arange(n); turn = (plus == 1) ^ (a == 2)      # u x v looks along the axis only for z
    cu = np.array([[0, 1, 1, 0], [0, 0, 1, 1]])[turn.astype(int)]; cv = np.array([[0, 0, 1, 1], [0, 1, 1, 0]])[turn.astype(int)]
    for k in range(4): out[i, k, AX[:, 0]] = r[:, 1] + plus; out[i, k, AX[:, 1]] = r[:, 2] + cu[:, k] * r[:, 4]; out[i, k, AX[:, 2]] = r[:, 3] + cv[:, k] * r[:, 5]
    return out * p['cell'] + np.array(p['at']), cu, cv
NORMAL = np.array([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], float)
