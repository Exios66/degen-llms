"""Own quick pictures: what the game will show, near enough, in a second. normals and hollows of a cube face as in over/js/gfx/figure-vox.js
    sheet(path, [dict(fig=Figure, yaw=0, pose=matrices or None, face=state)], …)"""
import ctypes, os, subprocess, tempfile, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from base import HERE, STUFFS
import native
so = os.path.join(tempfile.gettempdir(), 'figures-ras.so')
if not os.path.exists(so) or os.path.getmtime(so) < os.path.getmtime(HERE + 'ras.c'): subprocess.run(['gcc', '-O3', '-ffast-math', '-shared', '-fPIC', '-o', so, HERE + 'ras.c', '-lm'], check=True)
lib = ctypes.CDLL(so); ptr = lambda a: a.ctypes.data_as(ctypes.c_void_p)
lin = lambda c: np.where(np.asarray(c, float) / 255 <= .04045, np.asarray(c, float) / 255 / 12.92, ((np.asarray(c, float) / 255 + .055) / 1.055) ** 2.4)
SOFT = 1.41; WIDE = 2.83; SMOOTH = .88
def level(n, y, fl):
    if len(fl) > 4: n = n.copy(); n[:, 1] = np.hypot(n[:, 0], n[:, 2]) * np.interp(y, fl[4:6], fl[2:4]); return n
    s = np.hypot(n[:, 0], n[:, 2]); n = n.copy(); a = y < fl[0]; b = y > fl[1]; n[a, 1] = s[a] * (fl[2] if len(fl) > 2 else 0); n[b, 1] = s[b] * (fl[3] if len(fl) > 2 else 0); return n
def faces(fig, p, k=1):
    """every outer face of a piece: corners (own space), normals of the form at its corners, hollow at its corners, paint, its cell, side"""
    more = p['more']; k = 1 if more.get('face') and k < 3 else k; g, lo = fig.cut(p, k); g = np.pad(g, 4); lo = lo - 4; c = p['cell'] * k; s = (g > 0).astype(np.float32); b = gaussian_filter(s, SOFT); G = np.stack(np.gradient(b), -1); w = gaussian_filter(s, WIDE); out = []; air = native.air(g)
    sh = more.get('shut'); sh and sh[0] and air[:, :4].fill(0); sh and sh[1] and air[:, -4:].fill(0); AX = [(0, 2, 1), (1, 0, 2), (2, 0, 1)]; fl = more.get('flat') or more.get('fall') and [9] * 6; fall = more.get('fall'); tube = more.get('tube')
    for a, (ax, u, v) in enumerate(AX):
        for side in (1, -1):
            m = (g > 0) & (np.roll(air, -side, ax) == 2); i = np.argwhere(m)
            if not len(i): continue
            F = -(G + np.roll(G, -side, ax)); W = (w + np.roll(w, -side, ax)) / 2; own = np.zeros(3); own[ax] = side; NN = []; AA = []; base = i.astype(float); base[:, ax] += side > 0; V = np.repeat(base[:, None], 4, 1); V[:, 1, u] += 1; V[:, 2, u] += 1; V[:, 2, v] += 1; V[:, 3, v] += 1; V = (V + lo) * c
            for q, (du, dv) in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
                n = 0; ao = 0
                for eu in (-1, 0):
                    for ev in (-1, 0): j = i.copy(); j[:, u] += du + eu; j[:, v] += dv + ev; n = n + F[tuple(j.T)]; ao = ao + W[tuple(j.T)] / 4
                pos = V[:, q]; y = pos[:, 1]; n = n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-9)
                if tube: t = np.stack([pos[:, 0] / tube[0] ** 2, 0 * y, (pos[:, 2] - tube[2]) / tube[1] ** 2], -1); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9; r = np.clip((y + .03) / .03, 0, 1)[:, None] if ax != 1 else (y > -.03)[:, None]; n = t * (1 - r) + n * r
                if fall: n = n.copy(); n[:, 1] = np.hypot(n[:, 0], n[:, 2]) * np.vectorize(fall)(np.round(y, 3))
                elif fl and (ax != 1 or len(fl) > 4): n = level(n, y, fl)
                n = n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-9); n = n * SMOOTH + own * (1 - SMOOTH); NN.append(n / np.linalg.norm(n, axis=1, keepdims=True)); ao = np.clip(1 - 1.9 * (ao - .565), .35, 1); AA.append(np.ones_like(ao) if tube or more.get('calm') or fl and len(fl) > 4 else np.where((y < fl[0]) | (y > fl[1]), np.maximum(ao, .94), ao) if fl else ao)
            out.append((V, np.stack(NN, 1), np.stack(AA, 1), g[tuple(i.T)], np.full(len(i), ax * 2 + (side < 0))))
    return [np.concatenate(x) for x in zip(*out)] if out else None
def tones(fig, state, sub=(0, 0)):
    """colour (as light) of every paint"""
    T = np.zeros((len(fig.paint.list) + 1, 3)); R = np.zeros(len(fig.paint.list) + 1); K = np.zeros((len(fig.paint.list) + 1, 3))
    from faces import tone
    for i, p in enumerate(fig.paint.list, 1):
        c = tone(fig.face, p, state, sub) if p.get('zone') == 'face' else p['rgb']; c = lin(c) * p.get('light', 1); dark = .02 * np.exp(-(c @ [.3, .6, .1]) / .014) if p['stuff'] in ('cloth',) else 0; T[i] = c + dark; R[i] = STUFFS[p['stuff']]['rough']; K[i] = (p['stuff'] == 'skin', p['stuff'] == 'hair', p['stuff'] == 'metal')
    return T, R, K
def gather(s):
    fig = s['fig']; V, N, A, I, S = [], [], [], [], []; k = s.get('k', 1); pose = s.get('pose'); shown = s.get('shown', ('rest', 'rest')); hands = ('rest', 'open', 'grip'); extra = {e['name']: (np.array(e['frame']).reshape(3, 3), np.array(e['origin'])) for e in fig.extra}
    def place(n, own):
        if pose is None: return own if n not in extra else extra[n]
        m = np.array(pose[n]).reshape(4, 4).T; return m[:3, :3], m[:3, 3]
    for p in fig.parts:
        n = p['name']
        if n[:-1] in hands and n[:-1] != shown[0 if n[-1] == 'L' else 1]: continue
        f = p.setdefault('faces', {}); f = f[k] if k in f else f.setdefault(k, faces(fig, p, k))
        if f is None: continue
        v, nn, ao, ids, side = f; F, O = (p['frame'], p['origin']) if n == 'skirt' else place(n, (p['frame'], p['origin'])); own = np.broadcast_to(F, (*v.shape[:2], 3, 3)); at = np.broadcast_to(O, v.shape)
        if 'mix' in p['more']:
            st = p['more']['mix']; X = [place(m, None if m in extra else (p['frame'], p['origin'])) for _, m in st]; hs = np.array([h for h, _ in st]); y = v[..., 1]; own = 0; at = 0
            for i, (M_, o) in enumerate(X):
                up_ = np.clip((hs[i - 1] - y) / (hs[i - 1] - hs[i]), 0, 1) if i else np.ones_like(y); dn = np.clip((y - hs[i + 1]) / (hs[i] - hs[i + 1]), 0, 1) if i < len(X) - 1 else np.ones_like(y); wi = np.minimum(up_, dn); own = own + wi[..., None, None] * M_; at = at + wi[..., None] * o
        V.append(np.einsum('...ij,...j->...i', own, v) + at); q = np.einsum('...ji,...j->...i', np.linalg.pinv(own), nn) + 1e-9; N.append(q / np.linalg.norm(q, axis=-1, keepdims=True)); A.append(ao); I.append(ids); S.append(side)
    return [np.concatenate(x) for x in (V, N, A, I, S)]
def raster(V, W, H):
    id = np.zeros((H, W), np.int32); z = np.full((H, W), -1e9, np.float32); a = np.zeros((H, W), np.float32); b = np.zeros((H, W), np.float32); v = np.ascontiguousarray(V.astype(np.float32)); lib.quads(ptr(v), ctypes.c_int64(len(v)), W, H, ptr(id), ptr(z), ptr(a), ptr(b)); return id, z, a, b
unit = lambda v: np.asarray(v, float) / np.linalg.norm(v)
KEY = unit((-.5, .85, .85)); BG = lin((150, 138, 122))
def shot(s, w=360, h=720, scale=370, cy=.92, cx=0, ss=3):
    """scale: dots a metre; yaw turns the figure"""
    V, N, A, I, S = gather(s); T, R, K = tones(s['fig'], s.get('face', {})); T4 = np.stack([tones(s['fig'], s.get('face', {}), q)[0] for q in ((0, 0), (1, 0), (0, 1), (1, 1), None)]); y = s.get('yaw', 0); pitch = s.get('pitch', .05); Y = np.array([[np.cos(y), 0, np.sin(y)], [0, 1, 0], [-np.sin(y), 0, np.cos(y)]]); X = np.array([[1, 0, 0], [0, np.cos(pitch), -np.sin(pitch)], [0, np.sin(pitch), np.cos(pitch)]]); C = X @ Y
    V = V @ Y.T; N = N @ Y.T; sc = scale * ss; W, H = w * ss, h * ss; D = 1.0
    fl = 1.3; floor = np.array([[[-fl, 0, fl], [fl, 0, fl], [fl, 0, -fl], [-fl, 0, -fl]]]); V2 = np.concatenate([V, floor]); n2 = np.concatenate([N, np.broadcast_to([0., 1, 0], (1, 4, 3))]); ao = np.concatenate([A, np.ones((1, 4))]); ids = np.r_[I, 0]; S = np.r_[S, 9]
    P = (V2 - [cx, cy, 0]) @ X.T; far = 4.2; persp = far / (far - P[..., 2]); q = np.stack([W / 2 + P[..., 0] * sc * persp, H / 2 - P[..., 1] * sc * persp, P[..., 2]], -1); id, z, a, b = raster(q, W, H)
    # the lamp's own picture, for shadows
    zl = KEY; xl = unit(np.cross((0, 1, 0), zl)); yl = np.cross(zl, xl); L = np.stack([xl, yl, zl]); SM = 900; ls = 380; lv = (V - [0, .9, 0]) @ L.T; lq = np.stack([SM / 2 + lv[..., 0] * ls, SM / 2 + lv[..., 1] * ls, lv[..., 2]], -1); _, lz, _, _ = raster(lq, SM, SM)
    hit = id > 0; k = id[hit] - 1; aa, bb = a[hit], b[hit]; vv = V2[k]; pos = vv[:, 0] + (vv[:, 1] - vv[:, 0]) * aa[:, None] + (vv[:, 3] - vv[:, 0]) * bb[:, None]; ww = np.stack([(1 - aa) * (1 - bb), aa * (1 - bb), aa * bb, (1 - aa) * bb], -1); n = (n2[k] * ww[..., None]).sum(1); n /= np.linalg.norm(n, axis=1, keepdims=True); hol = (ao[k] * ww).sum(1); pid = ids[k]; sub = np.where(S[k] == 4, (aa > .5) + 2 * (bb > .5), 4)
    lp = (pos + n * .012 - [0, .9, 0]) @ L.T; sh = np.zeros(len(k))
    for dx, dy in ((0, 0), (1.5, .6), (-1.5, -.6), (.6, -1.5), (-.6, 1.5), (3, 2), (-3, -2), (2, -3), (-2, 3)): i = np.clip((SM / 2 + lp[:, 0] * ls + dx).astype(int), 0, SM - 1); jy = np.clip((SM / 2 + lp[:, 1] * ls + dy).astype(int), 0, SM - 1); sh += lz[jy, i] < lp[:, 2] + .006
    sh /= 9; up = n[:, 1] * .5 + .5; nl = np.clip(n @ KEY, 0, 1); wrap = np.clip((n @ unit((.6, .2, .7))) * .5 + .5, 0, 1); amb = np.array([.60, .55, .50]) * (.35 + .65 * up)[:, None] + np.array([.16, .17, .2]) * wrap[:, None]; light = amb * hol[:, None] + np.array([1.05, .98, .88]) * (nl * sh * .95)[:, None]
    alb = np.where((pid > 0)[:, None], T4[sub, pid], lin((176, 164, 146))); st = K[pid]; joint = np.where(pid > 0, .5, 0); joint = np.where(st[:, 0] > 0, .08, np.where(st[:, 1] > 0, .25, np.where(pid > 0, .28, 0))); e = np.minimum(np.minimum(aa, 1 - aa), np.minimum(bb, 1 - bb)) < .05; alb = alb * (1 - joint * e)[:, None]
    view = unit((0, 0, 1)); hv = unit(KEY + view); spec = np.clip(n @ hv, 0, 1); r = R[pid]; g = 2 / np.maximum(r, .1) ** 4; sp = spec ** g * (g + 2) / 8 * .04 * sh * (pid > 0) * np.where(st[:, 0] > 0, .6, np.where(st[:, 1] > 0, .5, 1)); met = st[:, 2:3]; col = alb * light * (1 - met) + sp[:, None] * (1 - met) + met * alb * (light * .8 + (spec ** 12 * 1.5)[:, None] + .25)
    img = np.empty((H, W, 3)); img[:] = BG; img[hit] = col; img = img.reshape(h, ss, w, ss, 3).mean((1, 3)); img = img * 1.05; x = img; x = (x * (2.51 * x * .6 + .03)) / (x * .6 * (2.43 * x * .6 + .59) + .14) * 0 + 1 - np.exp(-x * 1.45); out = np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - .055); return (np.clip(out, 0, 1) * 255).astype(np.uint8)
def sheet(path, shots, cols=4, **k):
    im = [shot(s, **{**k, **s.get('cam', {})}) for s in shots]; h, w = im[0].shape[:2]; rows = -(-len(im) // cols); A = np.zeros((rows * h, cols * w, 3), np.uint8)
    for i, x in enumerate(im): A[i // cols * h:(i // cols + 1) * h, i % cols * w:(i % cols + 1) * w] = x
    Image.fromarray(A).save(path, quality=93)
