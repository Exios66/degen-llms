"""What has no model of its own here: the realistic one of ../../props, part by part into cubes. Loaded last."""
import json
from vkit import *
SIZE = dict(stone_elephant=.05, ram_sphinx=.05, luxor_sphinx=.05, camel_resting=.05, held_sax=.00625, held_trumpet=.00625) | dict.fromkeys(('blackjack_table', 'roulette_table', 'craps_table', 'baccarat_table', 'poker_table', 'video_poker', 'atm', 'tripod_camera', 'signpost', 'chess_knight', 'anubis_guard'), .0125)      # cube of a thing, where its size alone does not say it well


def cube_for(name, tall): return SIZE.get(name) or (.00625 if tall <= .36 else .0125 if tall <= 1.3 else .025 if tall <= 6.6 else .05)


def turned(name, tint):
    import kit
    def paint(p, i, c): return tone_of(p) + ' dye' if tint and kit.NAMES[p.m] == tint else None
    return lambda v: v.old(name, paint=paint)


def rest():
    import reg; reg.REG or old_models(); f = os.environ.get('WORK', '') + '/lib/list.json'; L = json.load(open(f)) if os.path.exists(f) else {}
    for n, r in list(reg.REG.items()):
        if n not in REG: thing(n, cell=cube_for(n, max(L.get(n, dict(size=[1]))['size'])), seed=r['seed'], hang=bool(r['hang']), far='half', plain=True)(turned(n, r['tint']))
rest()
