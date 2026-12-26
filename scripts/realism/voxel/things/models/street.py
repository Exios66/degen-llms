"""What stands on the pavements of the boulevard: signposts for those on foot."""
from vkit import *

NAVY, SEA, GOLD, STONE = speck('paint #18264e', 'paint #1d2d5a', w=(3, 1)), speck('paint #17696c', 'paint #1c7678', w=(2, 1)), 'gold #cda45a', speck('matt #a9713f', 'matt #9f6838', w=(2, 1))


def signpost(*lines):
    """a post with a board for each place, read from the south"""
    def draw(v):
        v.box(-.2, .2, 0, .075, -.2, .2, STONE); v.box(-.175, .175, .075, .10, -.175, .175, GOLD); v.box(-.10, .10, .10, .275, -.10, .10, STONE); v.box(-.1125, .1125, .275, .30, -.1125, .1125, GOLD)
        v.box(-.05, .05, .30, 2.55, -.05, .05, NAVY); v.box(-.0625, .0625, 1.05, 1.075, -.0625, .0625, GOLD); v.box(-.0875, .0875, 2.55, 2.5875, -.0875, .0875, GOLD); v.ball(0, 2.6625, 0, .075, c=GOLD)
        for i, t in enumerate(lines):
            y = 2.2 - .375 * i; v.box(-.75, .75, y - .15, y + .15, .05, .10, SEA)
            for a, b, c, d in ((-.775, .775, y + .15, y + .175), (-.775, .775, y - .175, y - .15), (-.775, -.75, y - .15, y + .15), (.75, .775, y - .15, y + .15)): v.box(a, b, c, d, .0375, .1125, GOLD)
            for s in (-1, 1): v.box(s * .69 - .0125, s * .69 + .0125, y - .0125, y + .0125, .10, .1125, GOLD)
            v.g.text(t, .135, .008, 'figb', at=(0, -.1015, y - .045), r=(90, 0, 0), m='soft', c='#fff0d0')
    return draw


for name_, lines_ in (('signpost_valet', ['Valet parking']), ('signpost_taxi', ['Taxi line']), ('signpost_north', ['Luxor', 'Excalibur'])): thing(name_, cell=.0125, far='half')(signpost(*lines_))
