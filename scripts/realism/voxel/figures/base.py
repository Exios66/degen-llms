"""A figure: joints for the game's rig, pieces, paints; and the two files it becomes."""
import json, os, sys
import numpy as np
from scipy.ndimage import label
HERE = os.path.dirname(os.path.abspath(__file__)) + '/'
sys.path.insert(0, os.path.dirname(HERE[:-1]))
import native, voxfile
DOCS = os.path.abspath(HERE + '../../../../docs') + '/'
RIG = json.load(open(HERE + 'rig.json')); BONES = RIG['bones']; at = BONES.index
REF = {k: np.array(v).reshape(-1, 3) for k, v in RIG['joints'].items()}
unit = lambda v: np.asarray(v, float) / np.linalg.norm(v)
STUFFS = dict(skin=dict(rough=.62, vary=.0), hair=dict(rough=.5, vary=.02), cloth=dict(rough=.86, vary=.015), satin=dict(rough=.68, vary=.01), leather=dict(rough=.38, vary=0, coat=.04), metal=dict(rough=.28, metal=1, vary=.02, tilt=.12), lens=dict(rough=.12, vary=0, coat=.4))
M = np.diag([-1., 1, 1])
B = .015; H = .01                # a cube of cloth, a cube of skin and hair
rgb = lambda c: [(c >> 16) & 255, (c >> 8) & 255, c & 255] if isinstance(c, (int, np.integer)) else [float(v) for v in c]
def mix(a, b, k): return [int(round(x * (1 - k) + y * k)) for x, y in zip(rgb(a), rgb(b))]
def put(out, where, tone): out[where] = tone; return out

class Paints:
    """-> number of a paint. dye: 0 first garment, 1 second, 2 hair, 3 skin: what the game may give another colour; light: a shade of it"""
    def __init__(self): self.list = []; self.at = {}
    def __call__(self, colour, stuff='cloth', **k):
        p = dict(rgb=[int(v) for v in rgb(colour)], stuff=stuff, **{a: b for a, b in k.items() if b is not None}); key = json.dumps(p, sort_keys=True)
        if key not in self.at: self.list.append(p); self.at[key] = len(self.list)
        return self.at[key]

# Heights of joints and halves of widths, in metres, of somebody of `tall` (top of the skull, no hair)
MAN = dict(sex='m', tall=1.76, hip=.945, hipx=.062, knee=.515, anklex=.07, ankle=.085, foot=.115, toe=.02, turn=9, spine=1.04, chest=1.16, top=1.28, shoulder=1.385, shoulderx=.158, collarx=.05, upper=.262, fore=.238, palm=.85, neck=1.43, head=1.515, eye=1.625, eyex=.046, front=.1, big=1.11, drop=.032)
WOMAN = {**MAN, **dict(sex='f', tall=1.703, knee=.51, hipx=.052, anklex=.056, shoulder=1.345, shoulderx=.132, spine=1.03, chest=1.14, top=1.25, upper=.248, fore=.226, palm=.72, neck=1.385, head=1.462, eye=1.568, turn=7)}
CHILD = {**MAN, **dict(sex='c', tall=1.27, hip=.635, hipx=.047, knee=.35, anklex=.05, ankle=.072, foot=.09, toe=.018, turn=8, spine=.70, chest=.785, top=.865, shoulder=.925, shoulderx=.112, collarx=.035, upper=.172, fore=.158, palm=.66, neck=.962, head=1.02, eye=1.132, big=1.08, drop=.0)}
# The same heights on everybody, so that a garment is drawn once: (as drawn for the man, own)
MARKS = dict(m=[(0, 0), (.515, .515), (.945, .945), (1.05, 1.05), (1.385, 1.385), (1.46, 1.46), (2, 2)], f=[(0, 0), (.515, .51), (.945, .945), (1.05, 1.05), (1.385, 1.335), (1.46, 1.41), (2, 1.95)], c=[(0, 0), (.515, .35), (.945, .635), (1.05, .71), (1.385, .912), (1.46, .978), (2, 1.52)])
WIDE = dict(m=1.0, f=.785, c=.70); DEEP = dict(m=1.0, f=.92, c=.80)

class Figure:
    # 0: as designed; 1, 2: plainer steps, for whoever wears so much that the budget is not enough (build.py)
    spare = 0
    # What hangs on these bones is designed as if the legs were `drop` longer: the head is `big` times as large as drawn and the legs are that much shorter, so that nobody grows
    HIGH = ('hips', 'spine', 'chest', 'top', 'neck', 'head')
    def __init__(self, id, form='man', tall=None, build=1.0, **dims):
        """tall: metres to the top of the skull; build: how broad, .85 to 1.3"""
        d = {**dict(man=MAN, woman=WOMAN, child=CHILD)[form], **dims}; base = d['tall']; tall = tall or base; over = base - d['neck']; k = self.k = (tall - over) / (base - over)
        for n in ('hip', 'knee', 'spine', 'chest', 'top', 'shoulder', 'neck', 'upper', 'fore'): d[n] = d[n] * k
        for n in ('head', 'eye'): d[n] += d['neck'] * (1 - 1 / k)
        w = self.build = build; slim = 1 + (w - 1) * .55; d['shoulderx'] *= slim; d['hipx'] *= 1 + (w - 1) * .7; d['anklex'] *= 1 + (w - 1) * .5; d['tall'] = tall; self.form = form; s = d['sex']
        self.marks = np.array(MARKS[s], float); self.marks[:, 1] = self.marks[:, 1] * k; self.wide = WIDE[s] * slim; self.deep = DEEP[s]; self.girth = dict(m=1.0, f=.81, c=.74)[s] * (1 + (w - 1) * .6)
        self.id = id; self.d = d; self.paint = Paints(); self.parts = []; self.face = None; self.more = {}; self.extra = []; self.legs_ = {}; self._joints()
    def _joints(self):
        d = self.d; R = REF[d['sex']]; J = self.J = np.zeros_like(R); j = lambda n, v: J.__setitem__(at(n), v)
        j('hips', (0, d['hip'], 0)); j('spine', (0, d['spine'], 0)); j('chest', (0, d['chest'], 0)); j('top', (0, d['top'], -.005)); j('neck', (0, d['neck'], -.008)); j('head', (0, d['head'], -.004))
        for n in Figure.HIGH: J[at(n), 1] -= d['drop']
        J[at('head'), 1] = d['eye'] - .118 - d['drop'] + (d['head'] - d['eye'] + .118) * d['big']; low = d['drop']
        for s, m in (('L', 1), ('R', -1)):
            f = np.array([m, 1, 1.]); r = lambda a, b: unit(R[at(b + s)] - R[at(a + s)]); a = np.array([m * d['shoulderx'], d['shoulder'] - low, -.008]); e = a + r('arm', 'fore') * d['upper']; h = e + r('fore', 'hand') * d['fore']
            j('shoulder' + s, (m * d['collarx'], d['shoulder'] - low + .02, -.008)); j('arm' + s, a); j('armTwist' + s, a); j('fore' + s, e); j('foreTwist' + s, e); j('hand' + s, h)
            for n in BONES:
                if n[:-2] in ('thumb', 'index', 'middle', 'ring', 'little') and n.endswith(s): j(n, h + (R[at(n)] - R[at('hand' + s)]) * d['palm'])
            t = np.radians(d['turn']); an = np.array([d['anklex'], d['ankle'], -.012]) * f; j('thigh' + s, (m * d['hipx'], d['hip'] - low, 0)); j('shin' + s, (m * (d['hipx'] + d['anklex']) / 2, d['knee'] - low * .5, .006)); j('foot' + s, an); j('toe' + s, an + np.array([m * np.sin(t) * d['foot'], d['toe'] - d['ankle'], np.cos(t) * d['foot']])); j('eye' + s, (m * d['eyex'] * d['big'], self.up(d['eye']), d['front'] * d['big']))
        eyes = (R[at('eyeL')] + R[at('eyeR')]) / 2; mine = (J[at('eyeL')] + J[at('eyeR')]) / 2
        for i, n in enumerate(BONES):
            if not J[i].any(): J[i] = mine + (R[i] - eyes)
    def j(self, n): return self.J[at(n)]
    def Y(self, y): """own height -> the same place on the man garments are drawn for""" ; return np.interp(y, self.marks[:, 1], self.marks[:, 0])
    def y(self, Y): """and back""" ; return np.interp(Y, self.marks[:, 0], self.marks[:, 1]) if np.ndim(Y) else float(np.interp(Y, self.marks[:, 0], self.marks[:, 1]))
    def up(self, y): """where a height of the head as it is drawn comes to be""" ; e = self.d['eye'] - .118; return e + (y - e) * self.d['big'] - self.d['drop']
    def frame(self, a, b, front=(0, 0, 1)):
        """axes of a limb from a to b: y back along it, z as near as may be to the front"""
        y = unit(self.j(a) - self.j(b)); x = unit(np.cross(y, front)); return np.stack([x, y, np.cross(x, y)], 1)
    def add(self, name, bone, cell, lo, hi, fn, origin=(0, 0, 0), frame=None, sides=False, **more):
        """fn(P body, Q own, cell) -> paints; lo, hi in metres of its own space. sides: once for the left and mirrored for the right"""
        F = np.eye(3) if frame is None else frame; lift = self.d['drop'] if bone in Figure.HIGH else 0; origin = np.array(origin, float) - (0, lift, 0); self.parts.append(dict(name=name + ('L' if sides else ''), bone=bone + ('L' if sides else ''), cell=cell, lo=np.array(lo, float), hi=np.array(hi, float), fn=fn, origin=np.array(origin, float), frame=F, mirror=False, lift=lift, more={**more, **({'mix': [[y, n + 'L'] for y, n in more['mix']]} if sides and 'mix' in more else {})}))
        if sides: self.parts.append(dict(name=name + 'R', bone=bone + 'R', cell=cell, lo=np.array([-hi[0], lo[1], lo[2]], float), hi=np.array([-lo[0], hi[1], hi[2]], float), fn=fn, origin=M @ np.array(origin, float), frame=M @ F @ M, mirror=True, lift=0, more={**more, **({'mix': [[y, n + 'R'] for y, n in more['mix']]} if 'mix' in more else {})}))
    def limb(self, a, mid, b, end, cell, lo, hi, fn, bend, **more):
        """A whole arm or leg in one piece, drawn straight down from its first joint: the upper bone `a` and the lower `b` share it, and `bend` metres above and below the joint between them it goes round the bend."""
        A = self.frame(a + 'L', b + 'L'); F = self.frame(b + 'L', end + 'L'); l = float(np.linalg.norm(self.j(a + 'L') - self.j(b + 'L'))); o = self.j(b + 'L') + F @ (0, l, 0)
        self.add(a, a, cell, lo, hi, fn, self.j(a + 'L'), A, True, mix=[[round(-l + bend, 5), a], [round(-l, 5), mid], [round(-l - bend, 5), b]], cuts=[-l - bend, -l - bend / 2, -l, -l + bend / 2, -l + bend], **more)
        for s, W in (('L', np.eye(3)), ('R', M)):
            f = [round(float(v), 5) for v in (W @ F @ (M if s == 'R' else W)).ravel()]; q = [round(float(v), 5) for v in W @ o]; self.extra += [dict(name=mid + s, bone=b + s, frame=f, origin=q, bend=[a + s, b + s, round(l, 5)]), dict(name=b + s, bone=b + s, frame=f, origin=q)]
    def cut(self, p, k=1):
        """-> grid of paints, its lowest cell; k: how much larger the cubes are"""
        c = p['cell'] * k; lo = np.floor(p['lo'] / c - 1e-6).astype(int); hi = np.ceil(p['hi'] / c + 1e-6).astype(int)
        def fill(c, lo, hi):
            key = (c, *lo, *hi); kept = p.setdefault('kept', {})
            if key in kept: return kept[key]
            q = np.stack(np.meshgrid(*[(np.arange(a, b) + .5) * c for a, b in zip(lo, hi)], indexing='ij'), -1); P = p['origin'] + (0, p['lift'], 0) + q @ p['frame'].T
            if p['mirror']: P = P @ M; q = q @ M
            g = np.asarray(p['fn'](P, q, c)).astype(np.uint16); kept[key] = g; return g
        return (fill(c, lo, hi) if k == 1 else self.coarse(fill(p['cell'], lo * k, hi * k), k, p['more'].get('share'))), lo
    def coarse(self, g, k, share=None):
        """a large cube where half of it is full, in the paint most seen of it"""
        n = [s // k for s in g.shape]; cells = lambda a: a.reshape(n[0], k, n[1], k, n[2], k).transpose(0, 2, 4, 1, 3, 5).reshape(-1, k ** 3); b = cells(g); full = np.nonzero((b > 0).mean(-1) >= (share or (.45 if k < 3 else .3)))[0]
        air = native.air(g); near = np.zeros(g.shape, bool)
        for ax in range(3):
            for s in (1, -1): near |= np.roll(air == 2, s, ax)
        w = cells(near & (g > 0))[full]; v = b[full].astype(int); many = int(v.max(initial=0)) + 1; row = np.arange(len(full))[:, None]; keys = (row * many + v).ravel(); size = len(full) * many
        votes = np.bincount(keys, (w * 1000 + (v > 0)).ravel(), size).reshape(len(full), many); votes[:, 0] = -1; out = np.zeros(int(np.prod(n)), np.uint16); out[full] = votes.argmax(1); out = out.reshape(n)
        if share:
            lumps, many = label(out > 0, np.ones((3, 3, 3))); size = np.bincount(lumps.ravel()); size[0] = 0; out[size[lumps] < size.max() * .3] = 0  # crumbs left of a thin hat
        return out
    def header(self):
        d = {**self.d}; J = self.J; r = lambda v: [round(float(x), 4) for x in v]; e = self.up(d['eye']); d.update(chest=d['chest'] - d['drop'], front=d['front'] * d['big'], eyex=d['eyex'] * d['big']); top = self.more.get('crown', d['tall']); crown = [0, round(top, 4), -.01]; d['eye'] = e; big = d['big']
        wrist = J[at('handL')]; way = unit(J[at('foreL')] - wrist); X, Z = self.wide, self.deep; breast = lambda Y: float(self.trunk_[1](self.y(Y))) if getattr(self, 'trunk_', None) else .1 * Z
        low = {k: [round(v[0] - d['drop'], 4), *v[1:]] if k in ('hips', 'waist', 'chest') else v for k, v in self.more.get('measures', {}).items()}
        fig = dict(tall=round(top, 4), crown=crown, skull=self.more.get('skull', [.1 * big, .11 * big]), anchors=dict(eyes=r([d['eyex'], d['eye'], d['front']]), crown=crown, nose=r([0, d['eye'] - .005, d['front'] + .01]), face=.09, breast=dict(at=r([.08 * X, self.y(1.26) - d['drop'], breast(1.26) * .96]), normal=[.1, .3, .95]), sternum=dict(at=r([0, self.y(1.34) - d['drop'], breast(1.34)])), wrist=dict(at=r(wrist + way * .03), way=r(-way), r=.03 * self.girth), band=None),
                   joints=[round(float(x), 4) for x in J.ravel()], sex=d['sex'], foot=[round(.2 * self.k, 3), .12], girth=0, hatted=True, glasses=True)
        return dict(who=self.id, figure=fig, face=self.face, paint=self.paint.list, measures=dict(crown=round(top, 4), hem=None, jacket=None, nose=-4, **low), slots=self.extra)
    def crown(self):
        """how high hair or hat reach"""
        top = 0
        for p in self.parts:
            if p['bone'] == 'head': g, lo = self.cut(p); y = np.nonzero((g > 0).any((0, 2)))[0]; top = max(top, p['origin'][1] + (y.max() + 1 + lo[1]) * p['cell']) if len(y) else top
        self.more['crown'] = float(top); return top
    def write(self, path, levels=((0, 1),)):
        """levels: (number in the game, how much larger the cubes are) -> bytes, triangles of each level"""
        P = voxfile.Palette(); stuff = {k: P.stuff(**v) for k, v in STUFFS.items()}; out = []; ids = np.zeros(65536, np.uint16); self.crown(); self.paws = 1 if self.spare > 1 else 2
        size = lambda p, lev, k: 1 if lev == 1 and p['more'].get('face') else 2 if lev == 2 and p['name'] == 'hat' and p['cell'] > .03 else 4 if lev == 2 and self.spare and p['name'] in ('head', 'hat') else k  # a face is always drawn in its own fine cubes
        # In the distance a hand is a hand
        grids = [(p, lev, size(p, lev, k), *self.cut(p, size(p, lev, k))) for lev, k in levels for p in self.parts if lev < self.paws or p['name'][:-1] != 'grip']
        for i, t in enumerate(self.paint.list, 1): ids[i] = P.tone((i >> 8, i & 255, 0), stuff[t['stuff']])
        for p, lev, k, g, lo in grids:
            c = p['cell'] * k; mixed = p['more'].get('mix'); sh = p['more'].get('shut'); own = {a: b for a, b in p['more'].items() if a not in ('near', 'shut', 'share')}; name = 'paw' + p['name'][-1] if lev >= self.paws and p['name'][:-1] == 'rest' else p['name']
            place = dict(bone=p['bone'], level=lev, frame=[round(float(v), 5) for v in p['frame'].ravel()], origin=[round(float(v), 5) for v in p['origin']])
            G = np.pad(ids[g], 1); air = native.air(G); sh and sh[0] and air[:, 0].fill(0); sh and sh[1] and air[:, -1].fill(0)
            if not mixed: out.append(voxfile.part(name, G, P, c, seen=air, at=(lo - 1) * c, **place, **own)); continue
            # cut where it bends, so that every ring of corners can go its own way
            n = G.shape[1]; cuts = p['more']['cuts']; cuts = cuts if k == 1 else cuts[::2] if len(cuts) < 7 or k == 3 else cuts; e = [0, *sorted({int(np.clip(round((y / c) - lo[1]) + 1, 1, n - 1)) for y in cuts}), n]; own.pop('cuts'); fall = own.pop('fall', None)
            for y0, y1 in zip(e[:-1], e[1:]):
                first, last = y0 == 0, y1 == n; g2 = np.zeros((G.shape[0], y1 - y0 + 2, G.shape[2]), np.uint16); a2 = np.zeros(g2.shape, np.uint8); g2[:, 1:-1] = G[:, y0:y1]; a2[:, 1:-1] = air[:, y0:y1]
                if not first: a2[:, 0] = air[:, y0 - 1]
                if not last: a2[:, -1] = air[:, y1]
                if not (g2 > 0).any(): continue
                h = [(lo[1] - 1 + y) * c for y in (y0, y1)]; more = {**own, 'flat': [9, 9, *[round(fall(y), 4) for y in h], *[round(float(y), 4) for y in h]]} if fall else own
                out.append(voxfile.part(name + ('0' if name == 'skirt' else ''), g2, P, c, seen=a2, at=(lo - 1 + (0, y0 - 1, 0)) * c, **place, **more))
        self.counts = {lev: {} for lev, _ in levels}
        for o in out: q = self.counts[o['level']]; q[o['name']] = q.get(o['name'], 0) + len(o['rects']) * 2
        return voxfile.write(path, P, out, **self.header()), {lev: sum(q.values()) for lev, q in self.counts.items()}
