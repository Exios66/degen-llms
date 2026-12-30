"""What stands on the pavements of the boulevard: signposts for those on foot."""
from vkit import *

NAVY, SEA, GOLD, STONE = speck('paint #18264e', 'paint #1d2d5a', w=(3, 1)), speck('paint #17696c', 'paint #1c7678', w=(2, 1)), 'gold #cda45a', speck('matt #a9713f', 'matt #9f6838', w=(2, 1))


def signpost(*lines):
    """a slim post with a small board for each place, read from the south"""
    def draw(v):
        v.box(-.15, .15, 0, .05, -.15, .15, STONE); v.box(-.125, .125, .05, .075, -.125, .125, GOLD); v.box(-.0375, .0375, .075, 2.10, -.0375, .0375, NAVY); v.box(-.05, .05, 1.0, 1.025, -.05, .05, GOLD); v.box(-.0625, .0625, 2.10, 2.125, -.0625, .0625, GOLD); v.box(-.0375, .0375, 2.125, 2.15, -.0375, .0375, GOLD)
        for i, t in enumerate(lines):
            y = 1.925 - .275 * i; w = .55; v.box(-w, w, y - .10, y + .10, .0375, .075, SEA)
            for a, b, c, d in ((-w - .025, w + .025, y + .10, y + .125), (-w - .025, w + .025, y - .125, y - .10), (-w - .025, -w, y - .10, y + .10), (w, w + .025, y - .10, y + .10)): v.box(a, b, c, d, .025, .0875, GOLD)
            q = v.g.text(t, .165, .010, 'figb', at=(0, -.0762, 0), r=(90, 0, 0), m='soft', c='#f6e6c2', track=1.04); z = q.v[:, 2]; q.v[:, 2] += y - (cap(t, z))      # capitals in the middle of the board
    return draw


def cap(t, z):
    """where the middle of the capitals lies: below hang only g, j, p, q, y"""
    top = z.max(); return top - .5 * .70 * .165


for name_, lines_ in (('signpost_valet', ['Valet parking']), ('signpost_taxi', ['Taxi line']), ('signpost_north', ['Luxor', 'Excalibur'])): thing(name_, cell=.0125, far='half')(signpost(*lines_))


@thing('traffic_signal', far='half')
def signal(v):
    """a green mast with a short arm (+x) and one head, square to it, which looks along the arm: seen from the pavement it is slim"""
    G, D, B = 'paint #1f4a3c', 'paint #17382e', 'plastic #14181a'; v.box(-.15, .15, 0, .05, -.15, .15, D); v.box(-.10, .10, .05, .60, -.10, .10, G); v.box(-.125, .125, .60, .65, -.125, .125, GOLD); v.box(-.05, .05, .65, 3.70, -.05, .05, G); v.box(-.075, .075, 3.70, 3.75, -.075, .075, GOLD); v.box(-.05, .05, 3.75, 3.80, -.05, .05, GOLD)
    v.box(.05, 1.45, 3.55, 3.60, -.025, .025, G); [v.box(.05 + .05 * k, .10 + .05 * k, 3.30 + .05 * k, 3.40 + .05 * k, -.025, .025, G) for k in range(4)]; v.box(1.35, 1.40, 3.50, 3.60, -.05, .05, D)
    x, y, w = 1.375, 3.10, .125; v.box(x - .05, x + .05, y - .40, y + .40, -w, w, D); v.box(x - .075, x - .05, y - .45, y + .45, -w - .05, w + .05, D)      # head and flat back plate
    for i, c in enumerate(('glow #ff3a22', 'paint #5a3f0c', 'paint #12402c')):
        q = y + .25 - .25 * i; v.box(x + .05, x + .075, q - .075, q + .075, -.075, .075, c); v.box(x + .05, x + .15, q + .075, q + .10, -.10, .10, B); [v.box(x + .05, x + .125, q, q + .075, s * .075, s * .10, B) for s in (-1, 1)]
    v.box(.10, .15, 2.2, 2.45, -.10, .10, B); v.box(.15, .175, 2.25, 2.40, -.05, .05, 'soft #ffb050')
