"""What has no model of its own here: the realistic one of ../../props, part by part into cubes. Loaded last."""
import json
from vkit import *
SIZE = dict(camel_resting=.05, held_sax=.00625, held_trumpet=.00625) | dict.fromkeys(('blackjack_table', 'roulette_table', 'craps_table', 'baccarat_table', 'poker_table', 'video_poker', 'atm', 'tripod_camera', 'signpost', 'chess_knight', 'anubis_guard', 'photo_board', 'arcade_upright'), .0125)      # cube of a thing, where its size alone does not say it well


def cube_for(name, tall): return SIZE.get(name) or (.00625 if tall <= .36 else .0125 if tall <= 1.3 else .025 if tall <= 6.6 else .05)


def bell(v):
    """the trumpet's bell as a closed shell: too thin to be found by turning its surface into cubes"""
    R = lambda z: np.interp(z, (.12, .30, .40, .47, .505, .5285), (.007, .012, .028, .036, .048, .0655)); d = lambda x, y: np.hypot(x - .012, y + .012)
    with v.at(0, 1.60, .11, rx=4):
        v.sdf(lambda x, y, z: d(x, y) < .068, (-.08, -.10, .425), (.10, .08, .55), None, 'cut'); v.sdf(lambda x, y, z: d(x, y) <= R(z), (-.08, -.10, .20), (.10, .08, .5285), 'gold #cda45a')
        v.sdf(lambda x, y, z: d(x, y) <= R(z) - .010, (-.08, -.10, .45), (.10, .08, .56), None, 'cut'); v.sdf(lambda x, y, z: d(x, y) <= R(z) - .006, (-.08, -.10, .465), (.10, .08, .52), 'gold #a8854f', 'paint')


def turned(name, tint):
    import kit
    def paint(p, i, c): return tone_of(p) + ' dye' if tint and kit.NAMES[p.m] == tint else None
    def draw(v):
        v.old(name, paint=paint)
        if name == 'amp_stack': v.box(-1, 1, 0, .2, .2375, 1, mode='cut'); v.box(-1, -.39, 0, .2, -1, 1, mode='cut')      # without its cable on the floor
        if name == 'held_trumpet': bell(v)
    return draw


def rest():
    import reg; reg.REG or old_models(); f = os.environ.get('WORK', '') + '/lib/list.json'; L = json.load(open(f)) if os.path.exists(f) else {}
    for n, r in list(reg.REG.items()):
        if n not in REG: thing(n, cell=cube_for(n, max(L.get(n, dict(size=[1]))['size'])), seed=r['seed'], hang=bool(r['hang']), far='draw' if n == 'craps_table' else 'half', plain=True)(turned(n, r['tint']))
rest()
