"""Hats and what else is worn on the head, in cubes of their own. fn(h): paints of every cube round the head; `lid`: height over the eyes above which no hair is drawn."""
import numpy as np
from base import B, mix, put
from shapes import Tube, egg, path
from faces import on_head
HATS = {}
def hat(lid=.088, box=((-.16, .06, -.17), (.16, .26, .17)), cell=.015, where=None):
    def keep(fn): HATS[fn.__name__] = fn; fn.lid = lid; fn.box = box; fn.cell = cell; fn.where = where; return fn
    return keep
class Hat:
    def __init__(self, f, q, colour, second, stuff): self.q = q; self.x, self.y, self.z = q[..., 0], q[..., 1], q[..., 2]; self.ax = np.abs(self.x); self.out = np.zeros(self.x.shape, int); self.a = f.paint(colour, stuff); self.b = f.paint(second, 'satin'); self.gold = f.paint(0xe0ac4a, 'metal'); self.dark = f.paint(mix(colour, 0, .3), stuff); self.lit = f.paint(mix(colour, 0xffffff, .22), stuff); self.f = f
    def on(self, where, ink): put(self.out, where, ink); return self
    def crown(self, low, high, r=.118, top=.9, deep=1.04, round=.02, cy=-.010):
        """a dome or a drum: how high, its half width, what is left of that at the top""" ; r1 = r * top; return Tube([[low, r, r * deep, None, 2.2], [low + (high - low) * .55, (r + r1) / 2, (r + r1) / 2 * deep], [high - round, r1, r1 * deep], [high, r1 * .72, r1 * .72 * deep]], slab=.025, even=(-9, high - round))(self.q - (0, 0, cy))
    def brim(self, y, r, deep=1.0, bend=0, cy=-.010): thick = self.cell * .55; x, z = self.x, self.z - cy; d = np.hypot(x, z / deep); return (d < r) & (np.abs(self.y - y - bend * np.clip((self.ax - .09) / .1, 0, 1)) < thick)
    def peak(self, y, long=.075, wide=.088, drop=.25): z = self.z - .085; thick = self.cell * .55; return (z > 0) & (self.ax < wide) & (z < long * np.sqrt(np.clip(1 - (self.ax / wide) ** 2.4, 0, 1))) & (np.abs(self.y - y + z * drop) < thick)
WIDE = ((-.24, .05, -.25), (.24, .25, .23))
@hat(box=WIDE, cell=.0165)
def sunhat(h): r = np.hypot(h.x / 1.02, h.z + .012); h.on(h.brim(.092, .205, cy=-.012), h.a).on((h.out > 0) & (np.sin(r * 150) > .5), h.dark); d = h.crown(.07, .192, .119, .9); h.on(d <= 0, h.a).on((d <= .004) & (h.y > .096) & (h.y < .131), h.b)
@hat(box=WIDE)
def panama(h): d = h.crown(.07, .200, .114, .88, 1.10); pinch = (h.ax < .02) & (h.y > .185); h.on(h.brim(.090, .166, 1.10), h.a).on((d <= 0) & ~pinch, h.a).on((d <= .003) & (h.y > .094) & (h.y < .122), h.b)
@hat(box=WIDE)
def fedora(h): d = h.crown(.07, .204, .113, .82, 1.12); pinch = (h.ax < .022) & (h.y > .186); h.on(h.brim(.092, .150, 1.12, bend=.012), h.a).on((d <= 0) & ~pinch, h.a).on((d <= .003) & (h.y > .096) & (h.y < .124), h.b)
@hat(box=WIDE)
def boater(h): d = h.crown(.07, .160, .115, .99, 1.06, .006); h.on(h.brim(.090, .172, 1.05), h.a).on(d <= 0, h.a).on((d <= .003) & (h.y > .096) & (h.y < .134), h.b)
@hat(box=WIDE, cell=.0165)
def stetson(h): d = h.crown(.07, .218, .112, .80, 1.12); h.on(h.brim(.092, .190, .92, bend=.055), h.a).on((d <= 0) & ~((h.ax < .02) & (h.y > .195)), h.a).on((d <= .003) & (h.y > .096) & (h.y < .114), h.b)
@hat(lid=.08, box=WIDE)
def bucket(h): d = h.crown(.06, .176, .118, .84, 1.05); low = Tube([[.048, .154, .160, None, 2.1], [.094, .122, .128]], slab=.0125)(h.q - (0, 0, -.01)); h.on((low <= 0) & (h.y > .050), h.a).on(d <= 0, h.a).on((d <= .003) & (np.abs(h.y - .104) < .0066), h.b)
@hat(box=((-.15, .05, -.16), (.15, .22, .20)))
def cap(h): d = h.crown(.07, .182, .117, .84, 1.06); h.on(d <= 0, h.a).on(h.peak(.086), h.b).on((h.ax < .008) & (np.abs(h.z + .01) < .008) & (h.y > .16) & (h.y < .19), h.b)
@hat(lid=.092, box=((-.15, .05, -.16), (.15, .22, .20)))
def visor(h): d = h.crown(.082, .114, .118, 1.0, 1.05, .001); h.on((d <= 0) & (h.y < .112), h.a).on(h.peak(.090, .085, .096), h.a)
visor.lid = .3
@hat(box=((-.17, .05, -.18), (.17, .23, .20)))
def peaked(h):
    """the cap of a pilot, a guard, a driver""" ; band = h.crown(.072, .118, .117, 1.0, 1.05, .001); top = Tube([[.112, .118, .122, None, 2.2], [.142, .150, .150], [.158, .150, .150], [.176, .110, .112]], slab=.0125)(h.q - (0, 0, -.008)); h.on(top <= 0, h.a).on((band <= 0) & (h.y < .118), h.b).on(h.peak(.084, .060, .092, drop=.45), h.f.paint(0x141418, 'leather')).on((h.z > .08) & (h.ax < .022) & (np.abs(h.y - .118) < .018) & (h.z < .150) & (h.out > 0), h.gold)
@hat(box=((-.14, .06, -.15), (.14, .20, .15)))
def pillbox(h):
    """a bellman's""" ; d = h.crown(.084, .158, .098, 1.0, 1.02, .004); h.on(d <= 0, h.a).on((d <= .003) & (np.abs(h.y - .096) < .0126), h.b).on((d <= .003) & (np.abs(h.y - .150) < .0066), h.b)
@hat(lid=.084, box=((-.18, .05, -.18), (.18, .32, .18)), cell=.0165)
def toque(h):
    """a cook's""" ; band = h.crown(.070, .130, .116, 1.0, 1.05, .001); puff = egg(h.q, (0, .205, -.012), (.150, .085, .085, .150, .150), 2.5); h.on(puff <= 0, h.a).on((band <= 0) & (h.y < .134), h.lit)
@hat(lid=.084)
def beret(h): top = egg(h.q, (-.022, .130, -.018), (.138, .040, .040, .136, .132), 2.3); band = h.crown(.074, .110, .115, 1.0, 1.04, .001); h.on(top <= 0, h.a).on((band <= 0) & (h.y < .105), h.dark).on((np.hypot(h.x + .022, h.z + .018) < .009) & (h.y > .16) & (h.y < .186), h.dark)
@hat(lid=.07, box=((-.15, .04, -.16), (.15, .24, .16)))
def beanie(h): d = h.crown(.05, .186, .116, .80, 1.06, .03); h.on(d <= 0, h.a).on((d <= .010) & (h.y > .054) & (h.y < .092), h.b)
@hat(lid=.084, box=((-.16, .04, -.16), (.16, .33, .17)))
def topper(h): d = h.crown(.07, .285, .112, 1.0, 1.05, .004); h.on(h.brim(.090, .158, 1.06, bend=.012), h.a).on(d <= 0, h.a).on((d <= .003) & (h.y > .096) & (h.y < .124), h.b)
@hat(lid=-.9, box=((-.16, -.27, -.19), (.16, .21, .17)))
def headscarf(h):
    """a cloth laid round head and neck, the face free""" ; dome = egg(h.q, (0, .035, -.018), (.122, .148, .17, .122, .134), 2.5); fall = Tube([[-.235, .130, .100, .110, 2.4], [-.16, .104, .088, .100], [-.10, .108, .098, .110], [-.02, .120, .112, .126]], slab=.03, even=(-.2, -.02))(h.q); face = (h.z > .030) & (np.hypot(h.x / .092, (h.y + .018) / .098) < 1); h.on(np.minimum(dome, fall) <= 0, h.a).on((h.out > 0) & (np.abs(np.hypot(h.x / .092, (h.y + .018) / .098) - 1.06) < .07) & (h.z > .05), h.lit).on(face, 0)
@hat(lid=.050, box=((-.17, .03, -.18), (.17, .25, .16)))
def turban(h): d = egg(h.q, (0, .112, -.016), (.140, .088, .070, .128, .140), 2.4); g = (h.y - .06) * 60 - h.ax * 34; h.on((d <= 0) & ~((h.z > .06) & (h.y < .064 + .0 * h.ax)), h.a).on((h.out > 0) & (np.abs(np.sin(g)) < .24) & (h.z > -.02), h.dark).on((egg(h.q, (0, .112, .108), (.016, .022, .016), 2.2) <= 0), h.b)
@hat(lid=.064, box=((-.16, .02, -.19), (.16, .28, .16)))
def wrap(h):
    """a bright cloth wound high""" ; d = egg(h.q, (0, .110, -.024), (.124, .085, .070, .122, .128), 2.5); k = egg(h.q, (0, .185, .020), (.074, .052, .06, .052, .06), 2.2); h.on((d <= 0) & ~((h.z > .05) & (h.y < .070)), h.a).on(k <= 0, h.b).on((d <= 0) & (h.out > 0) & (np.abs(h.y - .086) < .0126) & (h.z > -.1), h.b)
@hat(lid=.3, box=((-.17, -.42, -.22), (.17, .20, .12)), cell=.02)
def veil(h): a = np.arctan2(h.x, -h.z); r = np.hypot(h.x / (.118 + .10 * np.clip((.06 - h.y) / .5, 0, 1)), (h.z + .040) / (.130 + .05 * np.clip((.06 - h.y) / .5, 0, 1))); h.on((r < 1) & (r > .76) & (h.y < .125) & (h.z < -.030), h.a); t = np.hypot(h.x, h.z + .010); h.on((np.abs(t - .112) < .010) & (np.abs(h.y - .120) < .010 + .012 * (np.cos(np.arctan2(h.x, h.z) * 12) > .3)) & (h.z > -.05), h.b)
@hat(lid=.3, box=((-.15, .06, -.15), (.15, .19, .15)))
def tiara(h): r = np.hypot(h.x, h.z + .010); h.on((np.abs(r - .114) < .008) & (h.y > .096) & (h.y < .112 + .040 * np.clip(1 - h.ax / .075, 0, 1)) & (h.z > -.01), h.gold)
@hat(lid=.3, box=((-.17, .05, -.17), (.17, .17, .17)))
def flowers(h):
    """a wreath""" ; t = np.arctan2(h.x, h.z + .012); r = np.hypot(h.x, h.z + .012); k = np.cos(t * 7); v = np.hypot(r - .112, h.y - .098) - .013 - .010 * np.clip(k, 0, 1); h.on(v <= 0, h.f.paint(0x4c8a52)).on((v <= 0) & (k > .35), h.a).on((v <= 0) & (k > .35) & (np.floor(t * 7 / 2 / np.pi + .5) % 2 == 0), h.b)
@hat(lid=.3, box=((.05, -.02, -.05), (.17, .10, .06)), cell=.01)
def bloom(h):
    """a flower over the ear""" ; y, z = h.y - .040, h.z - .008; r = np.hypot(y, z); a = np.arctan2(y, z); h.on((r < .026 + .008 * np.cos(a * 5)) & (h.x > .098) & (h.x < .121), h.a).on((r < .011) & (h.x > .098) & (h.x < .131), h.gold)
@hat(lid=.3, box=((-.14, .03, -.14), (.14, .16, .14)), cell=.01)
def band(h): r = np.hypot(h.x / 1.0, (h.z + .012) / 1.08); h.on((np.abs(r - .110) < .012) & (np.abs(h.y - .072) < .0126) & (h.s_ > -.012), h.a)
@hat(lid=.3, box=((-.14, .02, -.10), (.14, .18, .04)), cell=.01)
def alice(h):
    """a band over the top of the hair, with a bow""" ; y = h.y - .012; r = np.hypot(h.x / .118, y / .150); h.on((np.abs(r - 1) < .07) & (np.abs(h.z + .022) < .0101) & (y > .02), h.a); k = np.abs(h.x - .062); h.on((k < .034) & (np.abs(h.y - .148) < .006 + k * .5) & (np.abs(h.z + .022) < .0151), h.a)
@hat(lid=.3, box=((-.16, -.10, -.08), (.16, .20, .15)), cell=.01)
def headset(h):
    """earphones, for a stage or a desk""" ; y = h.y - .010; r = np.hypot(h.x / .124, y / .152); h.on((np.abs(r - 1) < .06) & (np.abs(h.z + .015) < .0101) & (y > 0), h.a).on((h.ax > .106) & (h.ax < .141) & (np.hypot(h.y + .010, h.z + .015) < .036), h.a).on((h.ax > .131) & (h.ax < .141) & (np.hypot(h.y + .010, h.z + .015) < .020), h.b)
@hat(lid=.05, box=((-.16, -.02, -.17), (.16, .34, .17)), cell=.015)
def helm(h):
    """an open helmet with a plume""" ; d = egg(h.q, (0, .060, -.012), (.124, .120, .09, .126, .130), 2.3); h.on((d <= 0) & (h.y > np.where(h.z > .03, .066, -.010)), h.a).on((h.out > 0) & (h.z > .03) & (h.y < .092), h.gold).on(np.maximum(egg(h.q, (0, .175, -.035), (.018, .115, .05, .085, .110), 2.2), -d) <= 0, h.b)
@hat(lid=.06, box=((-.24, .02, -.17), (.24, .30, .16)), cell=.015)
def jester(h):
    """two horns in two colours, a bell on each""" ; d = egg(h.q, (0, .100, -.012), (.124, .070, .060, .122, .124), 2.4); p = h.q.copy(); p[..., 0] = h.ax; horn = path(p, [(.03, .135, -.01), (.115, .205, -.01), (.185, .165, -.01)], [.062, .046, .018]); on = ((d <= 0) & ~((h.z > .05) & (h.y < .070))) | (horn <= 0); h.on(on & (h.x > 0), h.a).on(on & (h.x <= 0), h.b).on(egg(p, (.195, .140, -.01), (.020, .020, .020), 2.2) <= 0, h.gold)
def put_on(f, name, colour, second=None, stuff='cloth'):
    fn = HATS[name]; second = second if second is not None else mix(colour, 0, .35)
    def draw(q): h = Hat(f, q, colour, second, stuff); h.cell = cell; h.s_ = f.skull_(q); fn(h); return h.out
    cell = fn.cell * (1, 1.2, 1.35, 1.6)[f.spare]; on_head(f, 'hat', cell, *fn.box, draw)
