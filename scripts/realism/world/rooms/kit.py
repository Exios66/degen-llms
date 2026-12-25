"""Everything of classic.py side by side, to look at: python build.py kit look"""
from classic import *


def build(R):
    R.views = dict(all=((0, 2.6, 11), (0, 3.2, 0), 52), cap=((-2.6, 5.4, 3.2), (-4.2, 6.1, 0), 40), lamp=((1.5, 4.2, 6.0), (3.2, 7.4, 1.0), 45), floor=((0, 5, 9.5), (0, 0, 5.5), 50), door=((5.5, 1.7, 4.5), (6.5, 1.5, -3), 50), wide=((0, 1.7, 13), (0, 3.5, -4), 60))
    x0, z0, x1, z1 = -9, -4, 9, 14; H = 7.6; room = inside(x0, z0, x1, z1)
    R.add('plaster', sheet(wall(x0, 0, z0, 0), 18, H, [(14.6, 0, 17.4, 3.0)]), dens=20); R.add('plaster', reveal(wall(x0, 0, z0, 0), (14.6, 0, 17.4, 3.0), .3)); R.add('plaster', architrave(wall(x0, 0, z0, 0), 14.6, 0, 17.4, 3.0))
    R.add('plaster', sheet(wall(x0, 0, z1, 90), 18, H), sheet(wall(x1, 0, z0, -90), 18, H), sheet(wall(x1, 0, z1, 180), 18, H)) if False else [R.add('plaster', sheet(wall(*w), 18, H)) for w in ((x0, 0, z1, 90), (x1, 0, z0, -90), (x1, 0, z1, 180))]
    for k in range(4): R.add('plaster', panel(wall(x0, 0, z0, 0), 1 + 3.2 * k, .6, 3.8 + 3.2 * k, 4.4)); 
    R.add('plaster', sweep(SKIRT, room, True, c=WHITE), sweep([(a, b + 1.0) for a, b in RAILM], room, True, c=WHITE)) if False else R.add('plaster', sweep(SKIRT, room, True, c=WHITE))
    for m, g in cornice(room, H).items(): R.add(m, g)
    for m, g in pier(1.0, H, 5.55).items(): R.add(m, at(g, -4.2, 0, 0))
    for m, g in pier(.95, H, 5.55, d=.35).items(): R.add(m, at(g, 0, 0, z0)); R.add(m, at(g, -9, 0, 3, 90))
    t, inner = tray(-.5, -2, 7, 5, H); [R.add(m, g) for m, g in t.items()]; ix0, iz0, ix1, iz1, iy = inner; hole = (2.3, .6, 4.1, 2.4); R.add('plaster', soffit(iy, (ix0, iz0, ix1, iz1), [hole])); R.add('plaster', soffit(H, (x0, z0, x1, z1), [(-.5, -2, 7, 5), (-8, 6, -5, 9)])); [R.add(m, g) for m, g in coffer(-8, 6, -5, 9, H).items()]
    for m, g in rose(*hole, iy).items(): R.add(m, g)
    for m, g in lantern(1.7).items(): R.add(m, at(g, 3.2, iy - .62, 1.5), dens=0 if m in ('crystal', 'milk') else 24)
    for m, g in balcony([(9, 14), (9, -4)], 4.6).items(): R.add(m, g)
    for m, g in doors(2.76, 2.98).items(): R.add(m, at(g, 7, 0, -4.18), dens=0 if m == 'glass' else 24)
    import shapely as sh
    med = compass(0, 6, 3.0); fl = sh.box(x0, z0, x1, z1).difference(sh.Point(0, 6).buffer(3.0, quad_segs=24)); R.add('marble_cream', slabs(fl, .9, 'cream'), dens=14)
    for i, (m, q) in enumerate(med.items()): R.add(m, slabs(sh.unary_union(q) if m == 'x' else sh.MultiPolygon([p for s in q for p in getattr(s, 'geoms', [s]) if p.geom_type == 'Polygon']) if q else sh.box(0, 0, 0, 0), None, m, seed=i), dens=14) if q else None
    R.lamp('area', 'always', at=(3.2, iy - .7, 1.5), power=2.6, size=(1.4, 1.4), color=(1, .82, .60))
    for a, b in (((-9, H), (0, 0)),): pass
    for x in (-6, 0, 6):
        for z in (0, 6, 11): R.lamp('spot', 'always', at=(x, H - .02, z), power=9, angle=95, blend=.8, radius=.06, color=(1, .84, .64))
    R.lamp('area', 'always', at=(0, .3, 13), to=(0, .4, -1), power=1.2, size=(8, .1), color=(1, .85, .7))
