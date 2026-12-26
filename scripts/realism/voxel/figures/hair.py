"""Hair and beards: bold plain forms, each with a silhouette of its own. A shape gets the place of every cube (Head) and says where there is hair: 1 the colour, 2 lit, 3 dark, 4 the second colour (a ribbon, a pin)."""
import numpy as np
from base import mix, put
from shapes import Tube, egg, capsule, line, path
from faces import over
HAIR, BEARDS = {}, {}
def shape(book, tags='', ears=True, brow=True):
    """tags: who the game may give it to; ears, brow: False where hair hides them"""
    def keep(fn): book[fn.__name__] = fn; fn.tags = tags.split(); fn.ears = ears; fn.brow = brow; return fn
    return keep
class Head:
    def __init__(self, q, s, spare=0): self.q, self.s = q, s; self.x, self.y, self.z = q[..., 0], q[..., 1], q[..., 2]; self.ax = np.abs(self.x); self.out = np.zeros(s.shape, int); r = q.copy(); r[..., 1:] = (np.floor(q[..., 1:] / .02 + 1e-6) + .5) * .02; self.r = r; self.b = (np.floor(q / .02 + 1e-6) + .5) * .02; self.r = self.b if spare else r   # r: in layers of two cubes; b: in blocks of two, for what is curly
    def low(self, brow=.08, temple=.048, burn=-.02, nape=-.078, corner=.034, part=0):
        """the hairline: over the brow (corners lower; part: higher on the one side), at the temple, in front of and behind the ear, at the nape"""
        x, z = self.x, self.z; side = np.interp(z, [-.13, -.05, -.02, .012, .014, .034, .036, .056], [nape, nape + .006, burn - .03, burn - .03, burn, burn, temple, max(temple, brow - .008)]); return np.where(z > .056, brow + part * np.clip((x - .03) / .04, -1, 1) - corner * np.clip((self.ax - .066) / .022, 0, 1), side)
    def cap(self, low, thick=.0095): put(self.out, (self.s <= thick) & (self.y > low), 1); return self
    def add(self, v, where=True, ink=1): put(self.out, (v <= 0) & where, ink); return self
    def egg(self, c, r, n=2.4, tilt=0, flat=True): return egg(self.r if flat else self.q, c, r, n, tilt)
    def both(self, c, r, n=2.4): """the same on both sides""" ; p = self.r.copy(); p[..., 0] = self.ax; return egg(p, c, r, n)
    def streak(self, g, a=.62, b=-.86, where=True): w = np.sin(g); on = (self.out == 1) & where; put(self.out, on & (w > a), 2); put(self.out, on & (w < b), 3); return self
    def free(self, x=.090, y=.050, z=.028): """nothing over the face""" ; put(self.out, (self.z > z) & (self.y < y) & (self.ax < x), 0); return self
    def back(self): return np.arctan2(self.x, self.z + .02)

# ─── short ───
@shape(HAIR, 'm short')
def quiff(h):
    x, y, z = h.x, h.y, h.z; low = h.low(.066, .06, -.05, -.078, .03) + np.where(z > .056, .022 * np.clip((x + .055) / .06, 0, 1), 0); h.cap(low); v = np.minimum(np.minimum(h.egg((.010, .118, -.012), (.100, .058, .06, .112, .108), 2.5), h.egg((.018, .135, .052), (.088, .048, .05, .066, .09), 2.4, -.25)), h.egg((.045, .160, .050), (.058, .036, .04, .058, .10), 2.2, -.3)); h.add(v, y > low + .002).streak(((x - .06) * .8 + z * .42 + y * .25) * 88, where=(v <= 0) & (y > .088))
@shape(HAIR, 'm short')
def parting(h):
    low = h.low(.080, part=.014); h.cap(low, .010).add(np.minimum(h.egg((-.006, .102, -.010), (.102, .062, .06, .112, .112), 2.4, -.05), h.egg((-.022, .118, .040), (.080, .045, .05, .078, .10), 2.4, -.2)), h.y > low + .002).streak((h.x - .05) * 60 + h.z * 20 + h.y * 10, .7, where=h.y > .07)
@shape(HAIR, 'm short old')
def sweep(h):
    low = h.low(.110, .050, -.02, -.080, .050) - np.where(h.z > .056, .010 * np.cos(h.x * 45), 0); h.cap(low, .010).add(h.egg((-.008, .105, -.030), (.094, .058, .06, .112, .092), 2.4, -.10), h.y > low).add(h.egg((0, 0, -.05), (.112, .11, .085, .055, .078), 2.5), (h.y > low) & (h.z < -.02)).streak((h.x - .05) * 52 + h.z * 24, .62, -.8, h.y > .05)
@shape(HAIR, 'm f short')
def crop(h): low = h.low(.082, .050, -.02, -.07, .02); h.cap(low, .0125).add(h.egg((0, .10, -.012), (.100, .055, .05, .110, .108), 2.5), h.y > low).streak(h.z * 60 + h.x * 12, .8, -.9, h.y > .1)
@shape(HAIR, 'm short')
def buzz(h): h.cap(h.low(.090, .056, -.005, -.055, .02), .0062)
@shape(HAIR, 'm short')
def slick(h): low = h.low(.098, .062, -.03, -.085, .02); h.cap(low, .011).add(h.egg((0, .098, -.030), (.100, .060, .06, .118, .100), 2.4, -.12), h.y > low).streak(h.x * 85, .55, -.8, h.y > .04)
@shape(HAIR, 'm short')
def flat(h): low = h.low(.082, .052, -.02, -.07, .01); h.cap(low, .010).add(h.egg((0, .100, -.006), (.102, .070, .05, .110, .104), 5.0), h.y > low)
@shape(HAIR, 'm f short')
def coils(h):
    low = h.low(.080, .050, -.01, -.066, .02); h.cap(low, .0125); v = egg(h.b, (0, .098, -.010), (.108, .068, .06, .118, .112), 2.5); h.add(v, h.y > low).streak(h.x * 105, .5, -.7, np.cos(h.z * 105) > 0)
@shape(HAIR, 'm short')
def spikes(h):
    low = h.low(.078, .050, -.02, -.07, .02); top = .125 + .034 * np.abs(np.sin(h.x * 42 + 1.0)) + .012 * np.cos(h.z * 40); h.cap(low, .0105).add(np.maximum(h.egg((0, .10, .0), (.099, .09, .06, .114, .11), 3), h.y - top), h.y > low).streak(h.x * 42 + 1, .8, -.9, h.y > .1)
@shape(HAIR, 'm short')
def wavy(h):
    low = h.low(.070, .044, -.045, -.092, .02) - .008 * np.where(h.z > .056, np.cos(h.x * 70), 0); v = np.minimum(egg(h.b, (0, .085, -.012), (.114, .074, .10, .118, .116), 2.5), egg(h.b, (0, -.01, -.052), (.114, .10, .085, .050, .080), 2.6)); h.add(v + .005 * np.sin(h.b[..., 1] * 90), h.y > low).streak(h.y * 80 + h.ax * 60 + h.z * 20, .6, -.8)
@shape(HAIR, 'm old short')
def ring(h):
    """bald on top, hair round the back""" ; y, z = h.y, h.z; low = np.interp(z, [-.13, -.05, -.02, .02], [-.080, -.074, -.045, -.030]); h.add(h.s - .013, (y > low) & (y < .055 - .25 * np.maximum(z, 0)) & (z < .030)).streak(h.y * 100, .7, -.9)
@shape(HAIR, 'm short', brow=False)
def bowl(h): v = Tube([[-.05, .110, .100, .116, 2.7], [.03, .114, .114, .120], [.09, .104, .110, .112], [.13, .080, .084, .086], [.155, .040, .04, .045]], slab=.02, even=(-.2, .1))(h.q); h.add(v, ~((h.z > .040) & (h.y < .056)) & (h.y > np.where(h.z < -.02, -.055, -.012))).streak(h.back() * 9, .88, -2, h.y > .05)
@shape(HAIR, 'm f short')
def tuft(h):
    """a child's or a busy man's: short, with one lock that stands up""" ; low = h.low(.074, .046, -.02, -.07, .02, .008); h.cap(low, .0115).add(h.egg((.004, .100, -.010), (.102, .058, .06, .114, .110), 2.4), h.y > low).add(h.egg((-.020, .160, -.030), (.022, .036, .03, .020, .034), 2.0, .5)).streak(h.x * 55 + h.z * 30, .75, -.9, h.y > .08)
@shape(HAIR, 'm short')
def undercut(h): low = h.low(.088, .055, -.01, -.06, .02); h.cap(low, .0055); put(h.out, h.out > 0, 3); h.add(np.minimum(h.egg((.012, .118, -.010), (.084, .050, .046, .112, .112), 2.6), h.egg((.018, .132, .05), (.076, .040, .04, .062, .09), 2.4, -.2)), h.y > .078).streak(h.x * 70 + h.z * 24, .62, -.85, h.y > .1)
@shape(HAIR, 'm long')
def knot(h):
    """combed back into a small knot""" ; low = h.low(.092, .060, -.02, -.070, .02); h.cap(low, .010).add(h.egg((0, .150, -.070), (.040, .038, .040), 2.2, flat=False)).streak(h.x * 70, .6, -.85)
@shape(HAIR, 'm long')
def mane(h):
    """to the shoulders, behind the ears""" ; low = h.low(.092, .058, .0, -.17, .03); h.cap(low, .011).add(h.egg((0, .10, -.02), (.106, .056, .06, .112, .108), 2.4), h.y > low).add(h.egg((0, -.05, -.076), (.112, .13, .125, .050, .046), 2.7), h.z < -.024).streak(h.x * 60 + h.y * 8, .62, -.82)
# ─── either ───
@shape(HAIR, 'm f big')
def afro(h, size=1.0): h.add(egg(h.b, (0, .070, -.022), (.150 * size, .120 * size, .125 * size, .128 * size, .142 * size), 2.3), ~((h.z > .046) & (h.y < .070) & (h.ax < .094)) & (h.y > -.062)).streak(h.x * 70 + np.cos(h.z * 70) * 2, .82, -.9)
@shape(HAIR, 'm f long')
def locs(h):
    """thick twists to the collar""" ; low = h.low(.084, .056, .0, -.15, .02); a = h.back(); h.cap(low, .012).add(h.egg((0, .098, -.014), (.104, .058, .06, .112, .110), 2.4), h.y > low); r = np.hypot(h.x / .120, (h.z + .026) / .100); h.add(np.where((r < 1.02) & (r > .70) & (np.cos(a * 15) > -.72), -1, 1), (h.z < .012) & (h.y < .05) & (h.y > -.150)).streak(a * 15, .6, -.72)
# ─── long and up ───
@shape(HAIR, 'f up')
def bun(h):
    low = h.low(.084, .046, .012, -.045); low = np.where(h.z > .056, low + .02 * np.clip((h.x + .02) / .06, -1, 1), np.interp(h.z, [-.13, -.06, -.02, .01, .03, .056], [-.045, -.045, .012, .030, .046, .060])); h.cap(low).add(egg(h.r, (0, .055, -.02), (.106, .100, .12, .118, .108), 2.2), (h.y > low) & ((h.z < .05) | (h.y > .09))).streak(h.x * 26 + h.z * 60 + h.y * 34, .72, where=h.y > .02); b = egg(h.q, (0, .150, -.075), (.066, .062, .060), 2.2); h.add(b).streak(np.arctan2(h.y - .15, h.x) * 3 + h.z * 60, .6, where=b <= 0); put(h.out, (np.abs(egg(h.q, (0, .118, -.055), (.062, .014, .058), 2.2)) < .006) & (b > 0) & (h.out == 0), 4)
@shape(HAIR, 'f up')
def lowbun(h): low = h.low(.082, .050, .006, -.06, .03, .012); h.cap(low, .011).add(h.egg((0, .085, -.018), (.103, .066, .09, .112, .106), 2.4), h.y > low).add(h.egg((0, -.045, -.130), (.058, .050, .050, .046, .052), 2.3)).streak(h.x * 50 + h.z * 20, .7, -.85)
@shape(HAIR, 'f up')
def twist(h):
    """a French roll""" ; low = h.low(.084, .052, .008, -.055, .03, -.012); h.cap(low, .011).add(h.egg((-.004, .100, -.004), (.100, .066, .07, .112, .104), 2.4, -.12), h.y > low).add(h.egg((.010, .055, -.106), (.044, .105, .10, .04, .040), 2.4)).streak(h.x * 70 + h.y * 16, .66, -.84)
@shape(HAIR, 'f bob', ears=False, brow=False)
def bob(h): v = Tube([[-.092, .118, .070, .098, 2.7], [-.04, .117, .080, .112], [.03, .113, .100, .120], [.08, .104, .104, .116], [.125, .082, .082, .090], [.152, .040, .040, .045]], slab=.02, even=(-.2, .1))(h.q); h.add(v, ~((h.z > .028) & (h.y < .050) & (h.ax < .092 + .012 * (h.y < -.02))) & ~((h.y < -.03) & (h.z > -.02) & (h.ax < .085))).streak(h.back() * 9, .88, -2, h.y > .05); put(h.out, (h.out > 0) & (np.abs(h.y - .092 - .01 * np.cos(h.x * 30)) < .0101) & (h.z > -.02) & (h.ax < .09), 2)
@shape(HAIR, 'f bob', ears=False)
def lob(h):
    """a smooth bob to the chin, parted at the side""" ; v = Tube([[-.125, .114, .040, .098, 2.8], [-.05, .118, .062, .112], [.03, .112, .098, .118], [.08, .104, .108, .116], [.125, .080, .086, .090], [.152, .040, .040, .045]], slab=.02, even=(-.2, .1))(h.q); line_ = .072 + .024 * np.clip((h.x + .03) / .05, -1, 1) - .05 * np.clip((h.ax - .064) / .02, 0, 1); h.add(v, ~((h.z > .036) & (h.y < line_) & (h.ax < .098)) & ~((h.y < -.03) & (h.z > -.02) & (h.ax < .084))).streak(h.back() * 8 + h.y * 6, .8, -.92)
@shape(HAIR, 'f long', ears=False)
def waves(h):
    low = np.where(h.z > .056, .075 - .034 * np.clip((h.ax - .066) / .022, 0, 1), np.interp(h.z, [-.13, .02, .056], [-.02, -.02, .040])); h.cap(low, .012).add(h.egg((0, .100, -.010), (.106, .060, .06, .110, .110), 2.4), h.y > low); r = h.b.copy(); r[..., 1] = (np.floor(h.y / .03 + 1e-6) + .5) * .03; w = .010 * np.sin(r[..., 1] * 62); p = r.copy(); p[..., 0] = np.abs(r[..., 0]) - w; p[..., 1:] = r[..., 1:]; b = r.copy(); b[..., 2] = r[..., 2] - w * .6; h.add(np.minimum(egg(p, (.086, -.055, -.022), (.034, .10, .115, .046, .050), 2.3), egg(b, (0, -.045, -.082), (.098, .13, .125, .040, .040), 2.6)), h.y > -.17).streak(np.arctan2(h.x, -h.z + .05) * 13 + h.y * 24, .62, -.8)
@shape(HAIR, 'f long', ears=False)
def straight(h):
    """long and smooth, parted in the middle""" ; low = np.where(h.z > .056, .100 - .75 * np.clip(h.ax - .012, 0, .075), np.interp(h.z, [-.13, .02, .056], [-.02, -.02, .040])); h.cap(low, .0115).add(h.egg((0, .095, -.012), (.104, .058, .06, .110, .110), 2.5), h.y > low).add(h.both((.094, -.060, -.012), (.020, .13, .130, .038, .05), 3.0)).add(h.egg((0, -.05, -.088), (.110, .14, .145, .044, .034), 3.2)).streak(h.back() * 10, .72, -.88)
@shape(HAIR, 'f long', ears=False)
def curls(h):
    """a cloud of curls to the shoulders""" ; bx, by = h.b[..., 0], h.b[..., 1]; w = .008 * np.cos(bx * 95) * np.cos(by * 95 + 1); low = .076 - .04 * np.clip((h.ax - .060) / .025, 0, 1); v = np.minimum(egg(h.b, (0, .078, -.016), (.128, .088, .10, .122, .122), 2.3), egg(h.b, (0, -.045, -.046), (.146, .115, .105, .072, .080), 2.4)); h.add(v + w, ~((h.z > .030) & (h.y < low) & (h.ax < .096))).streak(h.x * 95, .3, -.6, np.cos(h.y * 95 + 1) > .2)
@shape(HAIR, 'f long')
def tail(h):
    """a high ponytail""" ; low = h.low(.090, .058, .010, -.045, .03); h.cap(low, .0105).add(h.egg((0, .112, -.106), (.026, .026, .026), 2.2, flat=False), ink=4).add(path(h.q, [(0, .125, -.125), (0, .105, -.165), (0, .02, -.172), (0, -.07, -.150)], [.030, .038, .040, .020])).streak(h.x * 85, .6, -.84)
@shape(HAIR, 'f long')
def braid(h):
    """one plait over the shoulder""" ; low = h.low(.084, .052, .006, -.055, .03, .012); h.cap(low, .011).add(h.egg((0, .085, -.018), (.102, .064, .09, .112, .106), 2.4), h.y > low); y = np.clip((h.y + .23) / .19, 0, 1); r = .021 + .006 * np.abs(np.sin(h.y * 75)); h.add(np.maximum(np.hypot(h.x - .088 + .01 * y, h.z - .012 + .06 * y) - r, np.maximum(-.215 - h.y, h.y + .045))).streak(h.x * 60 + h.y * 60, .7, -.85); put(h.out, (h.out > 0) & (h.y < -.185) & (h.y > -.200), 4)
@shape(HAIR, 'f child')
def plaits(h):
    """two plaits with ribbons""" ; low = np.where(h.z > .056, .092 - .45 * np.clip(h.ax - .01, 0, .08), h.low(.08, .05, .004, -.05)); h.cap(low, .0115); r = .020 + .005 * np.abs(np.sin(h.y * 80)); h.add(np.maximum(np.hypot(h.ax - .112, h.z + .024) - r, np.maximum(-.165 - h.y, h.y + .030))).streak(h.ax * 60 + h.y * 60, .7, -.85); put(h.out, (np.hypot(h.ax - .112, h.z + .024) < .026) & (np.abs(h.y + .135) < .0101), 4)
@shape(HAIR, 'f child')
def bunches(h):
    """two tails high at the sides""" ; low = np.where(h.z > .056, .080 - .02 * np.clip((h.ax - .06) / .03, 0, 1), h.low(.08, .05, .004, -.05)); h.cap(low, .0115).add(h.both((.128, .045, -.020), (.032, .052, .085, .036, .036), 2.3)).streak(h.x * 60 + h.y * 14, .7, -.86); put(h.out, (np.abs(h.ax - .106) < .0101) & (np.hypot(h.y - .066, h.z + .020) < .024), 4)
@shape(HAIR, 'f up')
def puffs(h):
    """two round buns""" ; low = h.low(.084, .052, .004, -.05, .02); h.cap(low, .0115).add(h.both((.072, .142, -.020), (.046, .044, .046), 2.2)).streak(h.x * 60 + h.z * 30, .72, -.86)
@shape(HAIR, 'f short')
def pixie(h): low = h.low(.070, .040, -.032, -.080, .03, .016); h.cap(low, .012).add(np.minimum(h.egg((-.006, .096, -.010), (.106, .062, .06, .113, .114), 2.4), h.egg((-.020, .100, .046), (.082, .042, .042, .072, .07), 2.4, .1)), h.y > low).streak((h.x + .05) * 60 + h.z * 26 + h.y * 14, .68, -.86)
@shape(HAIR, 'f up')
def crown(h):
    """a plait laid round the head""" ; low = h.low(.082, .050, .004, -.055, .03); h.cap(low, .010); t = np.arctan2(h.x, h.z + .012); r = np.hypot(h.x, (h.z + .012) * .92); h.add(np.hypot(r - .096, h.y - .098 - .01 * np.cos(t)) - .022 - .005 * np.abs(np.sin(t * 9))).streak(t * 18, .5, -.75, h.y > .07)
@shape(HAIR, 'f long', ears=False)
def halfup(h):
    """the front tied back, the rest falls loose""" ; low = h.low(.090, .054, -.02, -.02, .03); h.cap(low, .0115).add(h.egg((0, .100, -.018), (.102, .060, .06, .108, .110), 2.4), h.y > low).add(h.egg((0, -.040, -.074), (.118, .13, .130, .050, .046), 2.8), h.z < -.010).add(h.egg((0, .070, -.128), (.030, .024, .020), 2.4, flat=False), ink=4).streak(h.back() * 9 + h.y * 8, .68, -.86)
@shape(HAIR, 'f old', ears=False)
def set_(h):
    """a neat short set of an older lady""" ; w = .006 * np.cos(h.b[..., 1] * 100); low = .078 - .03 * np.clip((h.ax - .062) / .025, 0, 1); h.add(np.minimum(egg(h.b, (0, .085, -.012), (.118, .078, .09, .122, .118), 2.4), egg(h.b, (0, .0, -.040), (.122, .09, .070, .066, .082), 2.5)) + w, ~((h.z > .034) & (h.y < low) & (h.ax < .098))).streak(h.y * 100 + h.back() * 5, .4, -.7)

# ─── beards: on the jaw; moustaches are drawn on the face ───
def jaw(h, thick, edge, back=(-.03, .008), low=(-.13, -.03)): return (h.s <= thick) & (h.y < edge) & (h.z > line(h.y, back, low))
def cheek(h, *pts): return np.where(h.z > .055, line(h.ax, *pts), np.interp(h.z, [-.01, .014, .016, .055], [-.03, -.03, -.044, -.044]))
@shape(BEARDS)
def short(h): put(h.out, jaw(h, .0055, cheek(h, (0, -.080), (.028, -.080), (.042, -.076), (.056, -.062), (.068, -.046), (.080, -.036))), 1)
@shape(BEARDS)
def full(h): put(h.out, jaw(h, .017, cheek(h, (0, -.080), (.028, -.080), (.040, -.066), (.056, -.050), (.080, -.036))), 1); h.streak(h.x * 80, .7, -.85); return dict(tache=1)
@shape(BEARDS)
def long(h): put(h.out, jaw(h, .013, cheek(h, (0, -.080), (.028, -.080), (.040, -.066), (.056, -.050), (.080, -.036))), 1); h.add(h.egg((0, -.125, .072), (.060, .05, .060, .042, .05), 2.4), h.y < -.080).streak(h.x * 80, .7, -.85); return dict(tache=1)
@shape(BEARDS)
def goatee(h): put(h.out, (h.s <= .0075) & (h.y < -.085) & (h.ax < .034) & (h.z > .04), 1)
@shape(BEARDS)
def circle(h): put(h.out, (h.s <= .0065) & (h.y < -.082) & (h.ax < .042) & (h.z > .04), 1); return dict(tache=1)
@shape(BEARDS)
def curtain(h): put(h.out, jaw(h, .010, cheek(h, (0, -.100), (.040, -.096), (.058, -.074), (.070, -.050), (.080, -.036))), 1)
@shape(BEARDS)
def burns(h): put(h.out, (h.s <= .008) & (h.ax > .076) & (h.y < -.004) & (h.y > -.078) & (h.z > -.004) & (h.z < .070), 1)
@shape(BEARDS)
def shadow(h):
    """no more than a tone on the skin""" ; put(h.out, jaw(h, 0, cheek(h, (0, -.078), (.030, -.078), (.050, -.058), (.080, -.038))) & (h.s <= 0), 5)
TACHES = dict(brush=['..tttttttttt..', '.tttttttttttt.', '.ttt......ttt.'], tache=['....tttttttttt....', '..tttttttttttttt..', '.ttttt......ttttt.'], pencil=['..ttttt..ttttt..', '.tt..........tt.'], handlebar=['....tttt..tttt....', 't.tttttttttttttt.t', 'tttttt......tttttt', '.tt............tt.'], walrus=['...tttttttttt...', '.tttttttttttttt.', 'tttttttttttttttt', 'tttt........tttt'])

def paints(f, colour, second=0xe0ac4a, dye=2, stuff='hair'):
    """the five paints of a head of hair: they are shades of one, so that a head can be dyed"""
    r = f.paint.list[f.skin - 1]['rgb']; dark = sum(mix(colour, 0, 0)) < 150; ink = f.paint(colour, stuff, dye=dye); return np.array([0, ink, f.paint(mix(colour, 0xffe8d8, .12 if dark else .16), stuff, dye=dye), f.paint(mix(colour, 0, .18), stuff, dye=dye), f.paint(second, 'satin'), f.paint(mix(r, colour, .30), 'skin')])
def grow(f, name, colour, second=0xe0ac4a, lid=None, book=HAIR, **k):
    """-> hair(q, s) for head(); lid(q): where a hat is, there is none"""
    if name is None: return None
    P = paints(f, colour, second); fn = book[name]
    def hair(q, s): h = Head(q, s, f.spare); fn(h, **k); put(h.out, lid(q), 0) if lid else None; return P[h.out]
    return hair
def tache(f, art, name, colour): art['colours']['t'] = [*mix(colour, 0, .05), 1.0]; rows = TACHES[name]; over(art, -len(rows[0]) // 2, -8, rows); [m.__setitem__(1, m[1] - 1) for m in art['mouth'].values()]
