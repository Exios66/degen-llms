"""python sheet.py NAMES|all|staff|guests|named [--out FILE.jpg] [--face | --line | --walk | --pose sit,wave,...]: pictures of recipes, eight people a sheet, without a browser and without a build.
The rows: front, side, back and sitting (--line: only from the front; --face: heads; --walk: eight moments of a step). Sitting and other poses ask node for the game's own movements (pose.mjs)."""
import argparse, json, os, subprocess, sys, tempfile, time
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
import build, recipe, view
import named, staff, guests
P = np.pi
def poses(id, wants):
    """-> the figure as it is built, and the matrices of every slot for some poses of the game"""
    with tempfile.TemporaryDirectory() as d:
        f = build.fit(id, d)[0]; json.dump(dict(entry=build.entry(f, (0, 0)), bones=build.BONES, parent=build.RIG['parent']), open(f'{d}/entry.json', 'w')); r = subprocess.run(['node', view.HERE + 'pose.mjs', d, f.id, json.dumps(wants)], capture_output=True, text=True)
        if r.returncode: raise RuntimeError(r.stderr[-1500:])
        return f, json.loads(r.stdout)
def column(id, mode, wants, cam):
    want = dict(walk=[dict(at=[2 + i * .14 for i in range(8)], speed=1.35)], pose=wants, line=[dict(at=[2.2])]).get(mode, [dict(at=[2.2]), dict(pose='sit', at=[7], seat=.46)]); f, q = (recipe.draw(id), None) if mode == 'face' else poses(id, want)
    if mode == 'face': shots = [dict(yaw=y) for y in (0, -.7, -P / 2, P)]; cam = {**cam, 'cy': f.up(f.d['eye']) + .01}
    elif mode == 'walk': shots = [dict(yaw=-P / 2, **p) for p in q]
    elif mode == 'pose': shots = [dict(yaw=y, **p) for p in q for y in (0, -P / 2)]
    elif mode == 'line': shots = [dict(yaw=0, **q[0])]
    else: shots = [dict(yaw=y, **q[0]) for y in (0, -P / 2, P)] + [dict(yaw=-.75, **q[1])]
    return np.concatenate([view.shot(dict(fig=f, **s), **cam) for s in shots])
def sheet(ids, out, mode='all', wants=None, jobs=3):
    cam = dict(w=300, h=300, scale=820, ss=2) if mode == 'face' else dict(w=230, h=480, scale=232, cy=.93, ss=2); cam = dict(cam, w=230, h=400, scale=195) if mode == 'walk' else cam
    with ProcessPoolExecutor(jobs) as pool: cols = list(pool.map(column, ids, [mode] * len(ids), [wants] * len(ids), [cam] * len(ids)))
    Image.fromarray(np.concatenate(cols, 1)).save(out, quality=90); print(out, '  '.join(ids), flush=True)
if __name__ == '__main__':
    p = argparse.ArgumentParser(); p.add_argument('ids', nargs='+'); p.add_argument('--out', default=os.path.join(tempfile.gettempdir(), 'people.jpg')); p.add_argument('--face', action='store_true'); p.add_argument('--line', action='store_true'); p.add_argument('--walk', action='store_true'); p.add_argument('--pose'); p.add_argument('--jobs', type=int, default=3); a = p.parse_args(); t = time.time()
    of = lambda m: [k for k in recipe.ORDER if k in {i for i in recipe.ORDER if recipe.HOME[i] == m}]; ids = [i for n in a.ids for i in (recipe.ORDER if n == 'all' else of(n) if n in ('named', 'staff', 'guests') else [n])]; mode = 'face' if a.face else 'line' if a.line else 'walk' if a.walk else 'pose' if a.pose else 'all'
    wants = [dict(pose=q.split(':')[0], at=[7], **(dict(clip=q.split(':')[1]) if ':' in q else {}), **(dict(seat=.46) if q.startswith(('sit', 'table')) else {})) for q in (a.pose or '').split(',') if q]
    for i in range(0, len(ids), 8): sheet(ids[i:i + 8], a.out if len(ids) <= 8 else a.out.replace('.jpg', f'-{i // 8 + 1}.jpg'), mode, wants, a.jobs)
    print(f'{time.time() - t:.0f} s')
