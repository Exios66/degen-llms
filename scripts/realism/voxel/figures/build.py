"""python build.py [ids | --all] [--jobs 3]: figures into docs/assets/people/vox (a file for close by, one for the distance) and their lines in docs/assets/people/cast.json"""
import argparse, fcntl, json, os, time, traceback
from concurrent.futures import ProcessPoolExecutor
import recipe
from base import BONES, DOCS, RIG, mix
import named, staff, guests
OUT = os.environ.get('FIGURES_OUT', DOCS + 'assets/people/')   # elsewhere to try something out
NEAR, FAR = ((0, 1),), ((1, 2), (2, 3)); MOST = (6000, 3500, 1200); BYTES = 30 * 1024
STYLE = dict(quiff='pomp', parting='side', sweep='swept', slick='swept', buzz='buzz', coils='curly', wavy='wavy', ring='balding', knot='ponytail', mane='long', afro='afro', locs='locs', bun='bun', lowbun='bun', puffs='bun', twist='updo', crown='updo', bob='bob', lob='bob', waves='wavy', straight='long', halfup='long', curls='curly', set_='curly', tail='ponytail', bunches='ponytail', braid='braid', plaits='braid', pixie='pixie')
hexed = lambda c: '#%02x%02x%02x' % tuple(mix(c, c, 0))
def entry(f, sizes):
    a = f.about_; d = f.d; first = f.paint.list[next(i for i, p in enumerate(f.paint.list) if p.get('dye') == 0)] if any(p.get('dye') == 0 for p in f.paint.list) else None
    e = dict(file=f.id, height=round(d['tall'], 3), sex=d['sex'], tags=a['tags'], skin=hexed(a['skin']), eyes=[0, round(f.up(d['eye']), 4), round(d['front'] * d['big'], 4)], iris='#1c1211', seat=.1, style=STYLE.get(a['style'], 'short') if a['style'] else 'bald', old=bool(a['old']), beard=a['beard'], hair=dict(default=hexed(a['hair']), also=[]) if a['style'] else None, tint=[dict(name='coat', channel=0, default=hexed(first['rgb']), also=[hexed(c) for c in a.get('also', ())])] if first else [], bytes=list(sizes))
    if a['hat']: e['hat'] = True
    if a['dress']: e['skirt'] = f.more.get('skirt')
    if a['glasses']: e['glasses'] = True
    if d['sex'] == 'c': e['child'] = True
    if a.get('named'): e['named'] = True
    return e
def fit(id, folder):
    """the figure and its two files; drawn in plainer steps if it costs too much"""
    for spare in range(4):
        f = recipe.draw(id, spare); a, n = f.write(f'{folder}/{id}.vox', NEAR); b, m = f.write(f'{folder}/{id}_s.vox', FAR); n.update(m)
        if all(n[i] <= MOST[i] for i in range(3)): break
    return f, a, b, n
def make(id):
    t = time.time(); os.makedirs(OUT + 'vox', exist_ok=True)
    try: f, a, b, n = fit(id, OUT + 'vox')
    except Exception as e: return id, None, traceback.format_exc(limit=-3), 0
    return id, entry(f, (a, b)), n, time.time() - t
def build(ids, jobs=2):
    lines = {}; over = []
    with ProcessPoolExecutor(jobs) as pool:
        for id, e, n, t in pool.map(make, ids):
            if not e: over.append(id); print(f'{id:22} COULD NOT BE DRAWN\n{n}', flush=True); continue
            lines[id] = e; kb = sum(e['bytes']) / 1024; bad = [f'{n[i]} > {MOST[i]}' for i in range(3) if n[i] > MOST[i]] + ([f'{kb:.0f} KB'] if kb > 30 else []); bad and over.append(id); print(f'{id:22} {kb:5.1f} KB  near {n[0]:5} middle {n[1]:5} far {n[2]:5}  {t:4.1f} s  {" TOO MUCH: " + ", ".join(bad) if bad else ""}', flush=True)
    # several may build at the same time: only one's own lines change
    with open(OUT + 'cast.json', 'r+') as file:
        fcntl.flock(file, fcntl.LOCK_EX); book = json.load(file); people = {**{k: v for k, v in book['people'].items() if k in recipe.BOOK}, **lines}; text = json.dumps(dict(bones=BONES, parent=RIG['parent'], people={k: people[k] for k in recipe.ORDER if k in people}), separators=(',', ':')); file.seek(0); file.write(text); file.truncate()
    return over
if __name__ == '__main__':
    p = argparse.ArgumentParser(); p.add_argument('ids', nargs='*'); p.add_argument('--all', action='store_true'); p.add_argument('--jobs', type=int, default=2); a = p.parse_args(); over = build(recipe.ORDER if a.all else a.ids, a.jobs); print('over the budget or not drawn:', ', '.join(over) or 'nobody')
