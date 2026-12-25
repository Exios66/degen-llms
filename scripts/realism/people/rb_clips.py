"""All movements of the guests. Most are whole movements of the Rocketbox library, made for exactly these bodies; what it lacks
(cards, dice, slot machines, trays, water, things in the hand) is keyed by hand on calm pieces of it, some of it recorded.

    RB_RAW=<folder of rb_read.py> CMU_KEEP=<folder with the recordings> python rb_clips.py [names]

Writes docs/assets/people/motion.bin (idles, walks, one of each talk, listen, sit) and motion-<part>.bin for the rest.
With names it builds only those and writes no file of the game (TRY=<folder> puts them elsewhere, KEEP=<file> keeps them to be put
together later: rb_clips.py --join <files>; four runs side by side take a minute and a half). The body that works is REF: everything that is not SHARED is built
twice, once for men and once for women.
"""
import os
import re
import sys

import numpy as np

from rb_check import report
from rb_keyed import anchor, back, curve, flip, hand, lasting, nod, stare, waves
from rb_library import exists, gait, lib, quiet, settled
from rb_rig import INDEX as I
from rb_rot import exp, log, mul, to_mat, to_quat, turn
from rb_work import HZ, REF, Clip, record

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, "../../../docs/assets/people"))
CLIPS = {}


def clip(name, **info):
    def keep(make):
        CLIPS[name] = (make, info)
        return make
    return keep


#: calm ground for work by hand
CALM = {"idle_1": "idle_neutral_02", "idle_2": "idle_neutral_03", "idle_3": "idle_neutral_04", "idle_4": "idle_neutral_09", "idle_7": "idle_neutral_01", "sit_1": "sit_chair_breathe_01"}


def base(name, seconds, still=.6):
    return quiet(CALM[name], seconds, still, seed=len(name) + int(name[-1]))


# ─── Out of the library ─────────────────────────────────────────────────────

STANDS = ("idle", "talk", "listen", "drink", "phone", "laugh", "fidget", "wave", "clap")


def middle(name, a, b, group):
    """What lies between raising the hands and letting them sink again, joined where its end is most like its beginning."""
    c = lib(name, a, b)
    long = b - a
    c = c.loop((0, min(1.6, long * .25)), (long - min(2.2, long * .3), long), window=.5)
    c.info["own"] = True
    return settled(c, name) if group in STANDS else c


def take(group, men, women, spot="feet", **info):
    """Movements of one group: names in the library, one list for men, one for women. A name may be (name, from, to)."""
    for sex, names in (("m", men), ("f", women)):
        for k, name in enumerate(names):
            piece = name if isinstance(name, tuple) else (name,)
            clip(f"{group}_{sex}{k + 1}", group=group, sex=sex, **info)(lambda p=piece: middle(*p, group) if len(p) == 3 else settled(lib(*p), p[0]) if group in STANDS else lib(*p, spot=spot))


take("idle", ["idle_neutral_04", "idle_neutral_09", "idle_neutral_03", "idle_neutral_02", "idle_waiting_01", "idle_neutral_08", "idle_waiting_02"], ["idle_neutral_04", "idle_neutral_08", "idle_neutral_05", "idle_neutral_03", "idle_waiting_01", "idle_neutral_06", "idle_neutral_07"], loop=True, change=.6)
take("fidget", ["idle_look_around_03", "idle_scratch_head_02", "idle_touch_face_01", "idle_dust_01", "idle_shake_arms_01", "idle_look_around_01"],
     ["idle_look_around_02", "idle_touch_hair_01", "idle_touch_face_01", "idle_dust_01", "idle_scratch_head_01", "idle_finger_nail_01"])
take("talk", ["gestic_talk_neutral_02", "gestic_talk_relaxed_01", "gestic_talk_neutral_01", "gestic_talk_relaxed_02", "gestic_talk_excited_01"],
     ["gestic_talk_relaxed_01", "gestic_talk_neutral_01", "gestic_talk_neutral_02", "gestic_talk_cool", "gestic_talk_self_assured_02"], loop=True, change=.8)
take("listen", ["gestic_listen_neutral_02", "gestic_listen_relaxed_01", "gestic_listen_neutral_03", "gestic_listen_neutral_01"],
     ["gestic_listen_neutral_01", "gestic_listen_neutral_02", "gestic_listen_relaxed_01", "gestic_listen_right_01"], loop=True, change=.7)
take("laugh", ["gestic_laugh_low", "gestic_laugh_loud"], ["gestic_laugh_low", "gestic_laugh_loud"], loop=True, change=.5)
take("wave", ["wave_01"], ["wave_01", "wave_02"], loop=True, change=.5)
take("phone", [("cell_phone_textmessage", 1.4, 33), ("cell_phone_talk_01", 1, 30.8)], [("cell_phone_textmessage", 1, 18.8), ("cell_phone_talk_01", 2, 38.6)], loop=True)
take("clap", [("claphands_02", .8, 13), ("claphands_01", .6, 4.6)], [("claphands_02", .7, 19.5), ("claphands_01", 1, 14.6)], loop=True, change=.5)
take("cheer", [("cheer_02", .4, 14), "cheer_05", ("cheer_01", 8.6, 22.6)], [("cheer_02", .4, 16.8), ("cheer_01", .5, 9.5), "cheer_05"], loop=True, change=.7)
take("dance", [("dancing_neutral", 3.6, 20.2), ("dancing_cool", 1, 28), ("dancing_silly", 1, 25)], [("dancing_neutral", 2.2, 23.2), ("dancing_affective", 1.2, 29.8), ("dancing_cool", 1, 22.6), ("dancing_silly", 1, 33)], loop=True, change=.7)
take("drink", ["drink_drinking", "drink_idle"], ["drink_drinking", "drink_idle"], loop=True, change=.5)
take("sit", ["sit_chair_breathe_01", "sit_chair_idle_neutral_01", "sit_chair_idle_relaxed_01", "sit_chair_idle_waiting_01", "sit_chair_idle_neutral_02"],
     ["sit_chair_breathe_01", "sit_chair_idle_neutral_01", "sit_chair_idle_relaxed_01", "sit_chair_idle_neutral_02", "sit_chair_idle_waiting_01"], "hips", loop=True, change=.8)
take("table", ["sit_table_idle_neutral_01", "sit_table_idle_neutral_02", "sit_table_idle_waiting_01"], ["sit_table_idle_neutral_01", "sit_table_idle_neutral_02", "sit_table_idle_waiting_01"], "hips", loop=True, change=.8)
take("sitdown", ["sit_down_chair_01"], ["sit_down_chair_01"], "hips")
take("standup", ["sit_stand_up_chair_01"], ["sit_stand_up_chair_01"], "hips")


def ways(group, men, women, **info):
    for sex, names in (("m", men), ("f", women)):
        for k, name in enumerate(names):
            clip(f"{group}_{sex}{k + 1}", group=group, sex=sex, **info)(lambda n=name: paced(n))


def paced(name):
    c = gait(name)
    v = c.info["speed"]
    if v < 2.2:  # the last centimetres of sliding soles
        own = dict(c.info)
        c.plant(fast=.38, high=.03, travel=(0, 0, v), min_s=.07, flat=False)
        c.info = own
    return c


ways("walk", ["walk_stroll_02", "walk_slow_01", "walk_slow_02", "walk_neutral_01", "walk_neutral_02", "walk_neutral", "walk_fast_02"],
     ["walk_stroll_02", "walk_neutral_03", "walk_stroll_01", "walk_self_assured", "walk_neutral_01", "walk_fast_03", "walk_fast_02"])
ways("run", ["run_slow_02", "run_neutral_02", "run_fast_01"], ["run_slow_01", "run_neutral_02", "run_fast_01"])


def folded(c):
    """Arms crossed over the chest: left lower arm under, right hand on the left upper arm."""
    hand(c, "L", [(0, (-.12, -.245, .185), (-1, .12, -.12), (.1, -.25, 1), (.75, -.6, .2))])
    hand(c, "R", [(0, (.135, -.2, .215), (1, .16, -.2), (.1, .25, 1), (-.75, -.6, .2))])
    return c


@clip("sleep_1", loop=True)
def _():
    c = base("sit_1", 9, .1)
    c.root[:] = c.root.mean(0)
    for b in ("hips", "spine", "chest", "top"):
        c.ease(b, .25)
    c.plant()
    back(c, [(0, (.1, .04, .1))])
    nod(c, [(0, (.55, .12, .2)), (3.4, (.62, .12, .23)), (6.6, (.68, .12, .25)), (7.05, (.44, .06, .12)), (7.6, (.5, .1, .17)), (9, (.55, .12, .2))])
    hand(c, "R", [(0, (.08, -.35, .17), (.86, -.3, .35), (-.15, .9, .5), (-.8, -.4, -.3))])
    hand(c, "L", [(0, (-.05, -.37, .19), (-.86, -.3, .35), (.15, .9, .5), (.8, -.4, -.3))])
    return c


@clip("recline_1", loop=True, legs="lie")
def _():
    return lounge(False)


@clip("recline_2", loop=True, legs="lie")
def _():
    return lounge(True)


def lounge(behind):
    """On a lounger: seat of the lounger under the hips, its back at half a right angle."""
    c = base("sit_1", 10, .25)
    n = c.n
    c.root[:] = c.root.mean(0)
    for b in ("hips", "spine", "chest", "top"):
        c.ease(b, .3)
    seat = c.at("thighL")[:, 1].mean() - .1
    G, P = c.world()
    tilt = turn([1, 0, 0], np.full(n, -.62))
    c.q[:, 0] = tilt
    c.posture(chest=-50, head=-12)
    hip = c.root.mean(0)
    w = waves(n, (.03, 1, 0), (.02, 3, .2))
    ankle = lambda x, y, z: np.broadcast_to([x + hip[0], seat + y, z + hip[2]], (n, 3)).copy()
    l = ankle(.12, .075, .84)
    r = ankle(-.13, .078, .5)
    flat = to_mat(turn([0, 1, 0], .16 + w)) @ to_mat(turn([1, 0, 0], -.95 + w))
    c._legs({"L": (l, flat), "R": (r, to_mat(turn([0, 1, 0], np.full(n, -.12))) @ to_mat(turn([1, 0, 0], np.full(n, .06))))})
    up = lambda m: (0, (m * .06, .035, -.13), (-m * .8, .1, -.35), (0, -.35, -.9), (m, .25, .1))
    if behind:
        hand(c, "L", [up(1)], on="head")
    else:
        hand(c, "L", [(0, (.21, .06, .16), (-.3, -.35, .9), (.2, .9, .3), (.9, 0, -.4))], on="hips", follow=.3)
    hand(c, "R", [(0, (-.02, .17, .13), (.9, -.2, .3), (-.1, .7, .7), (-.9, -.2, -.3))], on="hips", follow=1)
    c.info["seat"] = seat + .1
    return c


@clip("wheelchair_1", loop=True)
def _():
    c = base("sit_1", 8, .7)
    for s in "LR":
        k = [(0, (.235, .13, .06), (-.1, -.55, .8), (.75, .6, .2), (.6, .1, -.8))]
        hand(c, s, k if s == "L" else flip(k), on="hips", follow=0)
    return c


@clip("roll_1", loop=True)
def _():
    # hands on the rims: a push, and back over the top
    c = base("sit_1", 1.4, .5)
    for s in "LR":
        k = [(0, (.27, .145, -.1), (-.1, -.7, -.3), (.85, .4, .2), (.4, .2, -1)), (.3, (.27, .15, .06), (-.1, -.8, .3), (.85, .5, .1), (.5, .1, -1)), (.6, (.26, .06, .2), (0, -.8, .5), (.85, .4, .3), (.6, 0, -.8)),
             (.85, (.29, .02, .2), (0, -.8, .3), (.9, .3, .2), (.6, 0, -.8)), (1.12, (.31, .1, .02), (0, -.8, .0), (.9, .3, .1), (.5, .1, -1))]
        hand(c, s, k if s == "L" else flip(k), on="hips", follow=0)
    return back(c, [(0, (.1, 0, 0)), (.6, (.24, 0, 0)), (1.1, (.12, 0, 0))])


# ─── Glass, phone, camera ───────────────────────────────────────────────────

GLASS = (-.165, -.265, .29), (.62, .06, .78), (-.72, -.05, .6), (-.6, -.75, -.1)
LIPS = (-.085, -.09, .215), (.93, .3, -.12), (-.1, .1, 1), (-.9, -.45, .1)


def sip(c, at, long=1.0, s="R", rest=GLASS):
    """Glass from before the belt to the lips and back; at: seconds when it gets there."""
    keys = []
    # lips are keyed in the head's space, so both go through one list on the shoulders: the head is where it is by then
    G, P = c.world()
    o, R = anchor(c, "mid", G, P)
    h = P[:, I["head"]] + np.einsum("nij,nj->ni", G[:, I["head"]], np.broadcast_to(LIPS[0], (c.n, 3)))
    lips = np.einsum("nji,nj->ni", R, h - o)
    tip = [(0, 0)]
    keys.append((0, *rest))
    for t in at:
        m = lips[int((t + long / 2) * HZ) % c.n]
        half = tuple((np.array(rest[0]) + m) / 2 + [-.035, -.01, .035])
        mid = lambda a, b: tuple(np.array(a) * .5 + np.array(b) * .5)
        keys += [(t - .85, *rest), (t - .4, half, mid(rest[1], LIPS[1]), mid(rest[2], LIPS[2]), mid(rest[3], LIPS[3])), (t, tuple(m), *LIPS[1:]), (t + long, tuple(m), *LIPS[1:]),
                 (t + long + .45, half, mid(rest[1], LIPS[1]), mid(rest[2], LIPS[2]), mid(rest[3], LIPS[3])), (t + long + 1.0, *rest)]
        tip += [(t - .25, 0), (t + .15, -.5), (t + long - .25, -.85), (t + long + .2, 0)]
        c.info.setdefault("events", []).append([round(t + .1, 2), "sip"])
        c.info.setdefault("calm", []).append([round(t - .5, 2), round(t + long + .3, 2)])
    hand(c, s, keys)
    c.info["tip"] = [[round(a, 2), b] for a, b in tip]
    return c


def tilt(c, at, long=1.0):
    k = [(0, (0, 0, 0))]
    for t in at:
        k += [(t - .4, (.03, 0, 0)), (t + .1, (-.05, 0, 0)), (t + long - .2, (-.2, 0, 0)), (t + long + .5, (0, 0, 0))]
    return nod(c, k)


def side(c, s):
    k = [(0, (.185, .115, -.01), (-.7, -.4, .6), (.6, .55, .6), (1, .1, -.5))]
    return hand(c, s, k if s == "L" else flip(k), on="hips")


TEXT = (-.075, -.17, .285), (.42, .42, .8), (-.12, -.85, .5), (-.55, -.85, -.1)


@clip("photo_1", loop=True)
def _():
    c = base("idle_4", 11, .3)
    # up, follow it, take it, have a look, up again
    pan = [(0, (-.06, -.12, .03)), (1.8, (-.1, .16, -.02)), (3.4, (-.08, .05, .02)), (5.6, (-.07, .07, .02)), (6.4, (.33, 0, 0)), (8.6, (.35, .02, 0)), (9.5, (-.08, -.1, .03)), (11, (-.06, -.12, .03))]
    nod(c, pan)
    back(c, [(t, (a * .12, b * .6, 0)) for t, (a, b, _) in pan])
    up = (-.055, .035, .37), (.42, .86, .12), (-.1, .0, 1), (-.75, -.7, -.1)
    low = (-.07, -.13, .30), (.45, .5, .72), (-.12, -.7, .7), (-.55, -.85, -.1)
    up2 = (.06, .02, .36), (-.45, .82, .15), (.15, 0, 1), (.75, -.7, -.1)
    low2 = (.075, -.15, .29), (-.5, .45, .72), (.12, -.7, .7), (.55, -.85, -.1)
    t = [(0, 0), (5.5, 0), (6.3, 1), (8.7, 1), (9.5, 0)]
    hand(c, "R", [(a, *(low if k else up)) for a, k in t])
    hand(c, "L", [(a, *(low2 if k else up2)) for a, k in t])
    c.info["events"] = [[2.2, "shot"], [4.9, "shot"]]
    return c


@clip("photo_2", loop=True)
def _():
    # one hand high, over the heads of the others
    c = base("idle_2", 8, .3)
    pan = [(0, (-.2, .1, .04)), (2.5, (-.24, -.12, 0)), (5, (-.2, -.02, .04))]
    nod(c, pan)
    back(c, [(t, (a * .15, b * .5, 0)) for t, (a, b, _) in pan])
    hand(c, "R", [(0, (-.05, .17, .4), (.35, .9, .05), (-.1, -.15, 1), (-.8, -.6, 0)), (2.5, (-.07, .18, .4), (.35, .9, .05), (-.15, -.12, 1), (-.8, -.6, 0)), (5, (-.04, .165, .4), (.35, .9, .05), (-.05, -.15, 1), (-.8, -.6, 0))])
    c.info["events"] = [[3.2, "shot"], [6.8, "shot"]]
    return c


@clip("camera_1", loop=True, group="photocam")
def _():
    # at the eye; then down, and up again
    c = base("idle_4", 12, .3)
    pan = [(0, (.03, -.15, 0)), (2, (.0, .15, 0)), (4, (.02, .05, 0)), (6.2, (.04, 0, 0)), (7, (.0, .1, 0)), (9, (.0, -.25, 0)), (10.4, (.03, -.15, 0))]
    nod(c, pan)
    back(c, [(t, (.04, b * .6, 0)) for t, (a, b, _) in pan])
    a = (-.115, -.055, .175), (.32, .55, .72), (-.93, .1, .3), (-.75, -.7, .1)
    b = (.035, -.09, .165), (-.28, .42, .86), (.2, -.85, .45), (.6, -.8, .1)
    # down: before the chest
    d = (-.115, -.33, .24), (.32, .3, .86), (-.93, -.1, .3), (-.75, -.7, .1)
    e = (.035, -.365, .23), (-.28, .2, .93), (.2, -.9, .3), (.6, -.8, .1)
    t = [(0, 0), (6, 0), (6.8, 1), (9.2, 1), (10, 0)]
    hand(c, "R", [(x, *(d if k else a)) for x, k in t], on="head", follow=.6)
    hand(c, "L", [(x, *(e if k else b)) for x, k in t], on="head", follow=.6)
    c.info["events"] = [[1.4, "shot"], [3.1, "shot"], [5.2, "shot"], [11, "shot"]]
    return c


# ─── At the tables ──────────────────────────────────────────────────────────

@clip("deal_1", loop=True)
def _():
    # deck in the left hand over the table; a card to each of five places, then the cards are drawn in
    c = base("idle_2", 7.2, .3)
    c.info.pop("events", None)
    L = (.07, -.32, .3), (-.55, .1, .85), (.25, -.92, .1), (.7, -.7, -.1)
    take = (-.035, -.295, .335), (.75, .05, .62), (-.55, .55, .5), (-.8, -.6, -.1)
    keys, look, ev, lean, fing = [], [], [], [], []
    for i, a in enumerate((-.95, -.48, 0, .42, .85)):
        t = i * .98
        out = (float(np.sin(a) * .31 - .11), -.36 + .02 * abs(a), float(np.cos(a) * .24 + .2))
        d = (float(np.sin(a) * .8 + .25), -.12, float(np.cos(a)))
        keys += [(t + .02, *take), (t + .16, *take), (t + .52, out, d, (-.35, .85, .15), (-.75, -.6, -.2)), (t + .62, out, d, (-.35, .85, .15), (-.75, -.6, -.2))]
        ev.append([round(t + .5, 2), "deal"])
        look += [(t + .1, (.32, a * .25, 0)), (t + .5, (.2, a * .75, 0))]
        lean += [(t + .1, (.08, 0, 0)), (t + .5, (.14, a * .22, 0))]
        fing += [[round(t + .05, 2), "card"], [round(t + .5, 2), "flat"], [round(t + .75, 2), "soft"]]
    sweep = lambda x, z: ((x, -.37, z), (.8, -.25, .5), (-.3, .9, .2), (-.8, -.6, -.1))
    keys += [(5.3, *sweep(-.32, .28)), (5.75, *sweep(-.12, .33)), (6.2, *sweep(-.03, .27)), (6.7, *take)]
    look += [(5.3, (.3, -.2, 0)), (6.2, (.36, .1, 0)), (6.8, (.32, 0, 0))]
    lean += [(5.6, (.18, 0, 0)), (6.7, (.08, 0, 0))]
    back(c, lean)
    nod(c, look)
    hand(c, "L", [(0, *L)])
    hand(c, "R", keys)
    c.info["events"] = ev
    c.info["fingers"] = {"L": "deck", "R": fing + [[5.2, "flat"], [6.5, "soft"]]}
    return c


@clip("play_1", loop=True, change=.5)
def _():
    # a chip here, a chip there
    c = base("idle_3", 9, .35)
    c.info.pop("events", None)
    back(c, [(0, (.1, 0, 0)), (1.2, (.24, .12, 0)), (2.4, (.12, 0, 0)), (4.6, (.25, -.12, 0)), (6, (.12, 0, 0))])
    nod(c, [(0, (.22, -.05, 0)), (1.2, (.26, .16, 0)), (2.6, (.2, 0, 0)), (4.6, (.26, -.2, 0)), (6.4, (.16, -.05, 0)), (7.6, (.05, .2, 0))])
    home = (-.13, -.36, .28), (.45, -.1, .9), (-.35, .85, .2), (-.7, -.7, -.1)
    put = lambda x, z: ((x, -.39, z), (.3, -.45, .85), (-.3, .8, .45), (-.8, -.5, -.1))
    hand(c, "R", [(0, *home), (.6, *home), (1.2, *put(-.02, .34)), (1.45, *put(-.02, .34)), (2.2, *home), (3.9, *home), (4.6, *put(-.24, .36)), (4.85, *put(-.24, .36)), (5.6, *home)])
    hand(c, "L", [(0, (.19, -.42, .28), (-.45, -.15, .9), (.2, .95, .2), (.7, -.6, -.2))])
    c.info["fingers"] = {"R": [[0, "card"], [1.4, "open"], [2.1, "card"], [4.8, "open"], [5.4, "card"]], "L": "knee"}
    return c


@clip("play_2", loop=True, change=.5, pins=dict(L="floor", R="floor"))
def _():
    # waits for the wheel: hands on the rail, leans in, straightens up
    c = base("idle_3", 11, .5)
    c.info.pop("events", None)
    back(c, [(0, (.12, 0, 0)), (3, (.24, .06, 0)), (6, (.22, -.05, 0)), (7, (.05, 0, 0)), (9, (.08, 0, 0))])
    nod(c, [(0, (.12, .1, 0)), (3, (.1, .25, .03)), (6, (.12, -.1, 0)), (7, (-.05, 0, 0)), (9, (.12, .1, 0))])
    for s, x in (("L", .2), ("R", .22)):
        k = [(0, (x, 1.0, .3), (-.35, -.35, .85), (.25, .9, .35), (.85, -.4, -.3))]
        hand(c, s, k if s == "L" else flip(k), on="floor")
    return c


@clip("slot_1", loop=True, pins=dict(L="floor"))
def _():
    # presses, watches the reels, presses again; once it wins
    c = base("idle_4", 9, .3)
    c.info.pop("events", None)
    hit = [.5, 3.2, 5.9]
    k, n, b = [], [], []
    ready = (-.12, -.3, .3), (.2, -.12, .97), (-.25, .95, .1), (-.55, -.85, -.1)
    push = (-.12, -.345, .36), (.2, -.2, .95), (-.25, .92, .2), (-.55, -.85, -.1)
    for t in hit:
        k += [(t - .35, *ready), (t, *push), (t + .1, *push), (t + .5, *ready)]
        n += [(t - .3, (.2, -.05, 0)), (t + .1, (.2, -.05, 0)), (t + .7, (-.02, 0, 0)), (t + 2, (-.03, .04, 0))]
        b += [(t - .3, (.08, 0, 0)), (t, (.14, 0, 0)), (t + .6, (.05, 0, 0))]
    hand(back(nod(c, n), b), "R", k)
    hand(c, "L", [(0, (.17, 1.0, .33), (-.35, -.3, .9), (.2, .95, .3), (.8, -.5, -.3))], on="floor")
    c.info["events"] = [[t, "spin"] for t in hit]
    return c


@clip("dice_1", loop=True, pins=dict(L="floor"))
def _():
    # picks them up, shakes them, throws them down the table, watches
    c = base("idle_1", 7.5, .3)
    c.info.pop("events", None)
    pick = (-.09, -.4, .3), (.2, -.75, .65), (-.2, .65, .7), (-.8, -.5, -.1)
    shake = lambda y, x=0: ((-.16 + x, -.1 + y, .22), (.5, .5, .55), (-.8, .2, .4), (-.75, -.65, 0))
    k = [(0, *pick), (.35, *pick)]
    for i in range(6):
        k.append((1.0 + i * .13, *shake(.03 * (-1) ** i, .012 * (-1) ** i)))
    k += [(1.95, (-.26, -.12, .06), (.2, .5, .6), (-.9, .1, .3), (-.9, -.4, -.4)), (2.27, (-.12, -.2, .45), (.15, .05, 1), (-.45, .85, .1), (-.6, -.8, 0)), (2.42, (-.07, -.24, .47), (.15, -.2, 1), (-.35, .9, .2), (-.6, -.8, 0)),
          (3.2, (-.14, -.33, .36), (.2, -.2, .95), (-.4, .85, .2), (-.6, -.8, 0)), (6.6, (-.14, -.35, .34), (.2, -.2, .95), (-.4, .85, .2), (-.6, -.8, 0))]
    back(c, [(0, (.34, .1, 0)), (.4, (.34, .1, 0)), (1.3, (.08, -.05, 0)), (1.95, (.02, -.22, 0)), (2.35, (.33, .16, 0)), (3.4, (.24, .08, 0)), (5.4, (.1, 0, 0)), (6.6, (.12, 0, 0))])
    nod(c, [(0, (.22, 0, 0)), (1.3, (-.02, .1, 0)), (2.3, (.0, .02, 0)), (3.4, (.05, .1, 0)), (4.8, (.02, .02, .04)), (6.4, (.1, 0, 0))])
    hand(c, "R", k)
    hand(c, "L", [(0, (.24, 1.0, .36), (-.35, -.3, .9), (.2, .95, .3), (.8, -.5, -.3))], on="floor")
    c.info["events"] = [[.3, "take"], [2.32, "dice"]]
    c.info["fingers"] = {"R": [[0, "card"], [.35, "loose"], [2.24, "open"], [3.1, "soft"], [6.6, "card"]], "L": "knee"}
    return c


# ─── Service and duty ───────────────────────────────────────────────────────

TRAY = (-.155, -.185, .235), (-.12, .1, .98), (.05, -.98, .1), (-.35, -.95, -.15)


@clip("tray_1", loop=True, change=.4)
def _():
    c = base("idle_2", 9, .9)
    hand(c, "R", [(0, *TRAY)])
    return behind(c, "L")


def behind(c, s):
    """A hand in the small of the back."""
    k = [(0, (.04, .15, -.175), (-.9, .25, -.1), (0, -.1, 1), (.95, 0, -.5))]
    return hand(c, s, k if s == "L" else flip(k), on="hips")


@clip("tray_2", loop=True, change=.4)
def _():
    # offers it: a small bow
    c = base("idle_4", 8, .7)
    back(c, [(0, (0, 0, 0)), (1, (0, 0, 0)), (1.9, (.16, .06, 0)), (3.6, (.15, .06, 0)), (4.6, (0, 0, 0))])
    nod(c, [(0, (0, 0, 0)), (1.9, (.1, .05, .04)), (3.6, (.02, .05, .05)), (4.6, (0, 0, 0))])
    out = (-.1, -.23, .34), (-.05, .06, 1), (.05, -.98, .1), (-.35, -.95, -.15)
    hand(c, "R", [(0, *TRAY), (1, *TRAY), (1.9, *out), (3.6, *out), (4.7, *TRAY)])
    hand(c, "L", [(0, (.12, -.4, .2), (-.75, -.2, .5), (.3, .3, .9), (.8, -.5, -.2)), (1, (.12, -.4, .2), (-.75, -.2, .5), (.3, .3, .9), (.8, -.5, -.2)), (2, (.24, -.25, .33), (.25, .1, .95), (.3, -.95, .1), (.6, -.8, -.1)), (3.5, (.24, -.25, .33), (.25, .1, .95), (.3, -.95, .1), (.6, -.8, -.1)), (4.6, (.12, -.4, .2), (-.75, -.2, .5), (.3, .3, .9), (.8, -.5, -.2))])
    c.info["fingers"] = {"R": "tray", "L": [[0, "soft"], [1.6, "show"], [4, "soft"]]}
    return c


@clip("guard_1", loop=True, change=.2, pins=dict(L="hips", R="hips"))
def _():
    # hands before the belt, one over the other
    c = base("idle_7", 12, .3)
    nod(c, [(0, (0, .35, 0)), (3, (0, .4, 0)), (4.2, (.02, -.1, 0)), (6.8, (0, -.12, 0)), (8, (0, -.42, 0)), (10.4, (.02, -.4, 0))])
    hand(c, "L", [(0, (-.015, .085, .185), (-.72, -.62, .2), (.25, .1, .95), (.9, .1, -.3))], on="hips")
    hand(c, "R", [(0, (.015, .1, .215), (.72, -.62, .2), (-.25, .1, .95), (-.9, .1, -.3))], on="hips")
    return c


@clip("guard_2", loop=True, change=.2, pins=dict(L="hips", R="hips"))
def _():
    # hands behind the back
    c = base("idle_4", 11, .3)
    nod(c, [(0, (0, -.3, 0)), (3.4, (0, -.35, 0)), (4.4, (.02, .1, 0)), (6.2, (.02, .1, 0)), (7.4, (0, .4, 0)), (9.6, (0, .3, 0))])
    hand(c, "L", [(0, (.01, .1, -.175), (-.85, -.5, .0), (0, -.15, 1), (.95, .1, -.5))], on="hips")
    hand(c, "R", [(0, (.03, .085, -.205), (.85, -.5, .0), (0, -.15, -1), (-.95, .1, -.5))], on="hips")
    return c


@clip("guard_3", loop=True, change=.2, pins=dict(L="mid", R="mid"))
def _():
    c = base("idle_3", 11, .3)
    nod(c, [(0, (0, -.2, 0)), (3.4, (0, -.25, 0)), (5, (.02, .3, 0)), (8, (.0, .3, 0))])
    return folded(c)


clip("sweep_1", loop=True)(lambda: sweeping())


def mid_feet(c):
    f = c.feet()
    return np.median((f["L"][0] + f["R"][0]) / 2, 0)[[0, 2]] + [0, 0.035]


def sweeping():
    c = record("13_23", 2.2, 7, 7)
    c.steady_heading(.3)
    c.posture(chest=15, head=24)
    c.plant().tall(12)
    c = c.loop((0, .8), (3.2, 4.6))
    c.plant()
    c.root[:, [0, 2]] -= mid_feet(c)
    return c


@clip("point_1", loop=True, change=.4)
def _():
    # there, over there; back; once more
    c = base("idle_1", 8, .5)
    pan = [(0, (-.02, -.1, 0)), (.8, (-.05, -.38, 0)), (2.6, (-.05, -.44, .03)), (3.4, (.02, .15, 0)), (4.6, (.02, .12, 0)), (5.3, (-.04, -.3, 0)), (6.7, (-.04, -.36, 0)), (7.6, (0, 0, 0))]
    nod(c, pan)
    back(c, [(t, (0, b * .4, 0)) for t, (a, b, _) in pan])
    out = lambda x=0, y=0: ((-.41 + x, .01 + y, .41), (-.45, .1, .88), (-.8, .5, -.35), (-.55, -.85, -.1))
    half = (-.24, -.24, .24), (.1, .2, .95), (-.85, .4, .1), (-.5, -.85, -.2)
    low = (-.25, -.45, .13), (.1, -.7, .6), (-.95, .2, .1), (-.4, -.3, -.9)
    hand(c, "R", [(0, *half, .85), (.65, *out()), (1.1, *out(.02, -.02)), (1.5, *out(-.01, .015)), (2.6, *out(.01)), (3.3, *half, .9), (4.5, *low, .25), (5.1, *out(.04, -.05)), (6.6, *out(.02, -.03)), (7.4, *half, .85)])
    c.info["fingers"] = {"L": "rest", "R": [[0, "point"], [3, "soft"], [4.8, "point"], [7, "soft"], [7.7, "point"]]}
    return c


@clip("look_up_1", loop=True, change=.4)
def _():
    c = base("idle_7", 10, .3)
    back(c, [(0, (-.13, .06, 0)), (5, (-.14, -.08, 0))])
    return nod(c, [(0, (-.42, .22, .03)), (2.6, (-.5, .1, 0)), (5, (-.44, -.25, -.03)), (7.4, (-.36, -.06, 0))])


@clip("look_up_2", loop=True, change=.4, pins=dict(R="head"))
def _():
    # a hand over the eyes
    c = base("idle_4", 9, .3)
    back(c, [(0, (-.12, -.06, 0)), (4.5, (-.13, .08, 0))])
    nod(c, [(0, (-.36, -.2, 0)), (4.5, (-.42, .2, 0))])
    return hand(c, "R", [(0, (-.142, .122, .118), (.93, .1, .28), (-.16, .93, .3), (-.9, -.25, .3))], on="head")


@clip("look_up_3", loop=True, change=.4, pins=dict(L="hips", R="hips"))
def _():
    # hands on the hips
    c = base("idle_1", 10, .3)
    back(c, [(0, (-.15, .06, 0)), (5, (-.16, -.08, 0))])
    nod(c, [(0, (-.4, .2, 0)), (3, (-.46, 0, .04)), (6, (-.4, -.24, 0))])
    return side(side(c, "L"), "R")


@clip("lean_1", loop=True, change=.4)
def _():
    return leaning(False)


@clip("lean_2", loop=True, change=.4)
def _():
    return leaning(True)


def leaning(up):
    """Lower arms on a counter or a rail, 1.08 m high, a foot at ease behind."""
    c = base("idle_4", 10, .5)
    n = c.n
    c.root[:, [0, 2]] = c.root[:, [0, 2]].mean(0) + (c.root[:, [0, 2]] - c.root[:, [0, 2]].mean(0)) * .6
    c.root[:, 2] -= .13
    c.root[:, 1] -= .03
    c.add("hips", [1, 0, 0], .2)
    G, P = c.world()
    x = c.root[:, 0].mean()
    l = np.broadcast_to([.1, REF.J[I["footL"], 1], -.12], (n, 3)).copy()
    r = np.broadcast_to([-.1, REF.J[I["footL"], 1] + .055, -.33], (n, 3)).copy()
    c._legs({"L": (l, to_mat(turn([0, 1, 0], np.full(n, .2)))), "R": (r, to_mat(turn([0, 1, 0], np.full(n, -.25))) @ to_mat(turn([1, 0, 0], np.full(n, .5))))}, {"L": np.zeros(n, bool), "R": np.ones(n, bool)})
    c.posture(chest=30, head=4)
    nod(c, [(0, (0, .25, .04)), (3.2, (.03, .3, .05)), (4.4, (.05, -.1, 0)), (7, (.02, -.3, -.04)), (8.6, (.05, 0, 0))])
    if up:
        # chin near the hand
        hand(c, "R", [(0, (-.05, 1.33, .3), (.45, .85, .1), (-.4, .1, .9), (-.5, -1, .3)), (3.4, (-.05, 1.33, .3), (.45, .85, .1), (-.4, .1, .9), (-.5, -1, .3)), (4.3, (-.12, 1.14, .42), (.7, -.05, .6), (-.2, .9, .3), (-.9, -.35, -.1)), (8.4, (-.12, 1.14, .42), (.7, -.05, .6), (-.2, .9, .3), (-.9, -.35, -.1)), (9.4, (-.05, 1.33, .3), (.45, .85, .1), (-.4, .1, .9), (-.5, -1, .3))], on="floor")
    else:
        hand(c, "R", [(0, (-.03, 1.15, .43), (.8, .02, .45), (-.15, .95, .3), (-.9, -.35, -.1))], on="floor")
    hand(c, "L", [(0, (.09, 1.12, .4), (-.86, .0, .42), (.15, .95, .3), (.9, -.35, -.1))], on="floor")
    return c


@clip("kneel_1", loop=True, legs="low")
def _():
    # one knee on the ground, busy with something small before it, or looking up
    c = base("idle_4", 9, .4)
    n = c.n
    c.root[:, 0] = c.root[:, 0].mean() + (c.root[:, 0] - c.root[:, 0].mean()) * .3
    c.root[:, 1] = .505 + waves(n, (.004, 2, 0))
    c.root[:, 2] = -.05
    x = c.root[:, 0].mean()
    hy = REF.J[I["footL"], 1]
    # the right knee under its hip on the floor, the shin behind it, toes tucked under
    a = np.broadcast_to([x + .15, hy, .3], (n, 3)).copy()
    b = np.broadcast_to([x - .13, .158, -.44], (n, 3)).copy()
    c._legs({"L": (a, to_mat(turn([0, 1, 0], np.full(n, .12)))), "R": (b, to_mat(turn([0, 1, 0], np.full(n, -.05))) @ to_mat(turn([1, 0, 0], np.full(n, 1.15))))}, {"L": np.zeros(n, bool), "R": np.ones(n, bool)})
    c.posture(chest=16, head=12)
    nod(c, [(0, (.2, 0, 0)), (3, (.22, .06, 0)), (4, (-.25, .1, .04)), (6, (-.25, .05, .04)), (7, (.2, 0, 0))])
    hand(c, "R", [(0, (-.06, -.33, .34), (.4, -.1, .9), (-.5, .75, .3), (-.8, -.5, -.1)), (1.4, (-.04, -.31, .37), (.4, -.1, .9), (-.5, .75, .3), (-.8, -.5, -.1)), (2.7, (-.07, -.33, .33), (.4, -.1, .9), (-.5, .75, .3), (-.8, -.5, -.1)), (7, (-.06, -.33, .34), (.4, -.1, .9), (-.5, .75, .3), (-.8, -.5, -.1))])
    hand(c, "L", [(0, (-.03, .075, .33), (-.75, -.2, .5), (.1, .95, .2), (.8, .1, -.4))], on="thighL", follow=0)
    return c


# ─── In the water ───────────────────────────────────────────────────────────

def afloat_legs(c, much=1.0, spread_=.0):
    """Treading water: each leg draws its own circle, never quite in step."""
    n = c.n
    k = np.arange(n) / n * 2 * np.pi
    c.root[:, [0, 2]] = 0
    f = {}
    for s, m, p, r in (("L", 1, 0, 4), ("R", -1, 2.6, 4)):
        a = k * r + p + .35 * np.sin(k)
        x = m * (.2 + spread_ + .09 * much * np.cos(a))
        y = .3 + .085 * much * np.sin(a + .4)
        z = -.02 + .17 * much * np.sin(a)
        f[s] = (np.stack([x, y, z], 1) + c.root * [1, 0, 1], to_mat(turn([0, 1, 0], np.full(n, m * .35))) @ to_mat(turn([1, 0, 0], .75 + .35 * much * np.sin(a - 1.2))))
    c._legs(f)
    return c


def scull(c, sides="LR", r=5):
    n, d = c.n, c.n / HZ
    for s, p in (("L", 0), ("R", .12)):
        if s not in sides:
            continue
        k = []
        for i in range(r):
            t = lambda x: (i + x + p) / r * d % d
            k += [(t(0), (.2, -.17, .36), (.15, -.1, .95), (.35, .9, .1), (.8, -.6, -.1)), (t(.27), (.34, -.13, .3), (.5, -.05, .8), (-.1, .98, .1), (.8, -.6, -.1)), (t(.5), (.42, -.17, .2), (.7, -.1, .65), (-.45, .88, 0), (.8, -.5, -.3)), (t(.77), (.3, -.21, .31), (.4, -.15, .85), (.1, .98, .15), (.8, -.6, -.1))]
        k.sort(key=lambda x: x[0])
        hand(c, s, k if s == "L" else flip(k), soft=2.5)
    return c


def water(seconds=8, chest=10, head=-6):
    c = base("idle_2", seconds, .5)
    c.root[:, 1] = REF.J[0, 1] - .01 + waves(c.n, (.012, 5, .1), (.012, 2, .4))
    c.posture(chest=chest, head=head)
    c.add("spine", [0, 1, 0], waves(c.n, (.1, 1, 0), (.05, 2, .3))).add("chest", [0, 0, 1], waves(c.n, (.05, 1, .2), (.03, 4, 0)))
    return c


clip("swim_1", loop=True, change=.3)(lambda: scull(afloat_legs(water())))


@clip("swim_2", loop=True, change=.3)
def _():
    # bigger arms, as if a wave had just gone by
    c = afloat_legs(water(9, 6, -10), 1.15)
    return scull(c, r=4)


@clip("swim_go_1", loop=True)
def _():
    # breast stroke, upright enough to see where one goes
    c = water(3.6, 34, -4)
    n, d = c.n, c.n / HZ
    c.add("hips", [1, 0, 0], .35)
    c.root[:, 1] += waves(n, (.02, 2, .1))
    c.root[:, [0, 2]] = 0
    f = {}
    for s, m in (("L", 1), ("R", -1)):
        ks = []
        for i in range(2):
            t = i * d / 2
            ks += [(t, (m * .1, .13, -.42)), (t + .55, (m * .14, .12, -.4)), (t + .95, (m * .2, .4, -.33)), (t + 1.2, (m * .36, .33, -.3)), (t + 1.45, (m * .24, .14, -.38))]
        p = curve(ks, n, soft=2)
        f[s] = (p, to_mat(turn([0, 1, 0], np.full(n, m * .3))) @ to_mat(turn([1, 0, 0], curve([(t % d, v) for i in range(2) for t, v in ((i * d / 2, 1.2), (i * d / 2 + .95, .5), (i * d / 2 + 1.2, .4), (i * d / 2 + 1.5, 1.2))], n, soft=2))))
    c._legs(f)
    for s in "LR":
        k = []
        for i in range(2):
            t = i * d / 2
            k += [(t, (.06, .02, .48), (-.05, .1, 1), (.2, .95, -.1), (.8, -.6, 0)), (t + .3, (.08, .02, .5), (.1, .05, 1), (.45, .85, -.1), (.8, -.6, 0)), (t + .75, (.36, -.05, .33), (.6, -.3, .7), (.1, .75, -.6), (.8, -.3, -.5)), (t + 1.1, (.24, -.22, .22), (-.3, -.3, .9), (.4, .8, -.2), (.8, -.6, -.2)), (t + 1.4, (.07, -.12, .28), (-.1, .2, .95), (.6, .75, 0), (.6, -.8, -.1))]
        hand(c, s, k if s == "L" else flip(k), soft=2, follow=0)
    return c


@clip("swim_wave_1", loop=True)
def _():
    c = scull(afloat_legs(water(8, 6, -8)), "L")
    k = []
    for i in range(20):
        m = (-1) ** i
        k.append((i * .4, (-.27 - .06 * m, .3, .12), (-.25 * m, 1, .05), (-.1 * m, .1, -1), (-.9, -.2, .2)))
    return hand(c, "R", k, soft=2)


@clip("swim_cheer_1", loop=True)
def _():
    c = afloat_legs(water(6, 0, -14), 1.2)
    for s, p in (("L", 0), ("R", .15)):
        k = []
        for i in range(8):
            t = (i * .75 + p) % 6
            k += [(t, (.25, .28, .1), (.05, 1, .1), (.9, 0, -.4), (1, -.1, .1)), ((t + .37) % 6, (.31, .39, .05), (.2, 1, 0), (.9, .1, -.4), (1, 0, .1))]
        k.sort(key=lambda x: x[0])
        hand(c, s, k if s == "L" else flip(k), soft=2.5)
    return c


@clip("astride_1", loop=True, legs="free")
def _():
    # sits on the board, legs in the water, hands before them on the deck
    c = water(9, 8, -2)
    n = c.n
    k = np.arange(n) / n * 2 * np.pi
    c.root[:, [0, 2]] = 0
    c.root[:, 1] = REF.J[0, 1]
    f = {}
    for s, m, p in (("L", 1, 0), ("R", -1, 2.3)):
        a = 2 * k + p
        f[s] = (np.stack([np.full(n, m * .37) + .01 * np.sin(a), .56 + .02 * np.cos(a), .2 + .085 * np.sin(a)], 1), to_mat(turn([0, 1, 0], np.full(n, m * .55))) @ to_mat(turn([1, 0, 0], .5 + .16 * np.sin(a - .9))))
    c._legs(f, knees={"L": [.5, .75, .6], "R": [-.5, .75, .6]})
    nod(c, [(0, (0, .3, 0)), (3, (0, .35, 0)), (5, (0, -.2, 0)), (7.5, (0, -.3, 0))])
    for s in "LR":
        h = [(0, (.13, .03, .23), (-.2, -.45, .85), (.2, .85, .45), (.85, 0, -.5))]
        hand(c, s, h if s == "L" else flip(h), on="hips", follow=0)
    return c


@clip("paddle_1", loop=True, legs="free")
def _():
    # lying on the board, which the game does by laying the figure down: up is along the board, the water is in front
    c = water(2.8, 0, 0)
    n, d = c.n, c.n / HZ
    k = np.arange(n) / n * 2 * np.pi
    c.root[:, [0, 2]] = 0
    c.root[:, 1] = REF.J[0, 1]
    c.posture(chest=-19, head=-52)
    roll = np.sin(2 * k)
    c.add("chest", [0, 1, 0], roll * .1).add("spine", [0, 0, 1], roll * .06)
    f = {}
    for s, m in (("L", 1), ("R", -1)):
        f[s] = (np.stack([np.full(n, m * .1), np.full(n, .085), -.03 + .03 * np.maximum(0, np.sin(k + (0 if m > 0 else 3.1)))], 1), to_mat(turn([1, 0, 0], np.full(n, 1.2))))
    c._legs(f)
    for s, p in (("L", 0), ("R", .5)):
        h = []
        for i in range(2):
            t = lambda x: ((i + x + p) / 2 % 1) * d
            h += [(t(0), (.2, .44, .16), (0, 1, .25), (.2, .1, -.97), (.95, .1, -.3)), (t(.18), (.19, .2, .42), (0, .45, .9), (.2, .85, -.45), (.95, .2, -.2)), (t(.36), (.21, -.16, .42), (0, -.5, .85), (.2, .85, .5), (.95, .2, -.2)), (t(.52), (.24, -.42, .14), (0, -1, .2), (.3, .1, .95), (.8, .1, -.7)),
                  (t(.68), (.36, -.2, -.05), (.3, -.7, .3), (.8, .3, -.3), (.8, .3, -.8)), (t(.84), (.4, .16, .02), (.3, .6, .3), (.6, .2, -.75), (1, .2, -.4))]
        h.sort(key=lambda x: x[0])
        hand(c, s, h if s == "L" else flip(h), soft=1.5)
    return c


def surfing(m):
    """On the board, side on: m 1 the nose lies at the left hand."""
    c = base("idle_2", 6, .3)
    n = c.n
    k = np.arange(n) / n * 2 * np.pi
    c.root[:, 0] = .015 * np.sin(k)
    c.root[:, 2] = -.06
    c.root[:, 1] = .74 + .02 * np.sin(3 * k) + .012 * np.sin(5 * k + 1)
    c.add("hips", [0, 1, 0], .3).add("hips", [1, 0, 0], .22)
    y = REF.J[I["footL"], 1]
    c._legs({"L": (np.broadcast_to([.4, y, .02], (n, 3)).copy(), to_mat(turn([0, 1, 0], np.full(n, .75)))), "R": (np.broadcast_to([-.36, y, .0], (n, 3)).copy(), to_mat(turn([0, 1, 0], np.full(n, -.05))))})
    c.posture(chest=26, head=8)
    c.add("spine", [0, 1, 0], .22).add("chest", [0, 1, 0], .22)
    nod(c, [(0, (0, .8, 0)), (3, (.03, .7, 0))])
    w = lambda t: .03 * np.sin(t * 2.1)
    hand(c, "L", [(t, (.36, -.12 + w(t), .28), (.75, -.1, .6), (-.1, .95, .1), (.3, -.95, -.2)) for t in (0, 1.5, 3, 4.5)], follow=.6)
    hand(c, "R", [(t, (-.45, .02 + w(t + 1), -.02), (-.9, .1, .1), (.1, .95, .1), (-.2, -.7, -.7)) for t in (0, 1.5, 3, 4.5)], follow=.6)
    return c if m > 0 else mirrored(c)


def mirrored(c):
    i = c.info
    c = c.mirror()
    c.info = i
    return c


clip("surf_1", loop=True, legs="board")(lambda: surfing(1))
clip("surf_goofy_1", loop=True, legs="board")(lambda: surfing(-1))


@clip("tumble_1", loop=True, legs="free")
def _():
    # over the falls, everything going its own way
    c = base("idle_2", 4, .3)
    n = c.n
    k = np.arange(n) / n * 2 * np.pi
    c.root[:, [0, 2]] = 0
    c.root[:, 1] = REF.J[0, 1]
    c.posture(chest=22, head=26)
    c.add("spine", [1, 0, 0], .2 * np.sin(4 * k)).add("chest", [0, 1, 0], .3 * np.sin(3 * k)).add("chest", [0, 0, 1], .15 * np.sin(4 * k + 1)).add("neck", [0, 1, 0], .25 * np.sin(3 * k + 2))
    f = {}
    for s, m, p in (("L", 1, 0), ("R", -1, 2.2)):
        f[s] = (np.stack([m * (.24 + .1 * np.sin(3 * k + p)), .38 + .15 * np.sin(4 * k + p), .12 + .25 * np.sin(3 * k + p + 1)], 1), to_mat(turn([1, 0, 0], .7 + .4 * np.sin(3 * k + p))))
    c._legs(f)
    for s, p in (("L", 0), ("R", 1.3)):
        h = []
        for i in range(8):
            t = i * .5
            a = i * 2.4 + p
            h.append((t, (.33 + .1 * np.sin(a), .1 + .28 * np.sin(a * 1.7), .14 + .12 * np.cos(a)), (.6, .6 * np.sin(a * 1.7), .4), (.2, .3, -.9), (.9, -.3, -.2)))
        hand(c, s, h if s == "L" else flip(h), soft=2)
    return c


# ─── Things in the hand: only the arm that has them ─────────────────────────

def holding(name, seconds, make, sides="R", on="idle_2", **info):
    def build():
        c = base(on, seconds, .3)
        for b in ("spine", "chest", "top", "neck", "head", "shoulderL", "shoulderR"):
            c.ease(b, .3 if seconds > 2 else 0)
        c.ease("hips", .3 if seconds > 2 else 0)
        c.info.pop("events", None)
        make(c)
        c.info["bones"] = [b + s for s in sides for b in ("shoulder", "arm", "fore", "hand")] + ["hips", "spine", "chest", "top", "neck", "head"]  # the trunk only tells where the hand was, it is not played
        return c
    clip("hold_" + name, loop=True, group="hold_" + name, **info)(build)


def moving_with(name, make, sides="R", **info):
    """The same while walking: one round is one double step, left heel down at the beginning."""
    holding(name + "_walk", 1.2, make, sides, step=True, **info)


step = lambda a, p=0: [(t, a * np.cos(2 * np.pi * (t / 1.2 + p))) for t in (0, .15, .3, .45, .6, .75, .9, 1.05)]
G_ = dict(fingers={"R": "glass"}, pins={"R": "lips"})
holding("drink", 14, lambda c: sip(c, [5.2], 1.0), **G_)
holding("drink_sit", 16, lambda c: sip(c, [6.4], 1.1, rest=((-.2, -.27, .31), (.5, -.02, .86), (-.8, -.05, .55), (-.65, -.7, -.2))), **G_)
moving_with("drink", lambda c: hand(c, "R", [(t, (-.165 + a * .3, -.255 + abs(a) * .5, .29 + a), *GLASS[1:]) for t, a in step(.012)]), **G_)
P_ = dict(fingers={"R": "phone"}, pins={"R": "mid"})
holding("phone", 9, lambda c: hand(c, "R", [(0, *TEXT), (4, (-.08, -.18, .285), *TEXT[1:])]), **P_, bow=.4)
moving_with("phone", lambda c: hand(c, "R", [(t, (-.075, -.17 + a, .285), *TEXT[1:]) for t, a in step(.006)]), **P_, bow=.34)
holding("tray", 9, lambda c: hand(c, "R", [(0, *TRAY), (4.5, (-.157, -.182, .237), *TRAY[1:])]), fingers={"R": "tray"}, pins={"R": "mid"})
moving_with("tray", lambda c: hand(c, "R", [(t, (-.155, -.185 + a, .235), *TRAY[1:]) for t, a in step(.005)]), fingers={"R": "tray"}, pins={"R": "mid"})
CASE = (-.16, -.34, .16), (.12, -.4, .9), (-.35, .9, .3), (-.2, -.45, -.85)
holding("suitcase", 9, lambda c: hand(c, "R", [(0, *CASE)]), fingers={"R": "grip"})
moving_with("suitcase", lambda c: hand(c, "R", [(0, (-.12, -.46, -.22), (.05, -.8, -.6), (-.9, .1, -.2), (-.4, .2, -1))]), fingers={"R": "grip"})
BAG = (.115, -.5, .07), (-.02, -.98, .16), (1, 0, .1), (.35, .1, -1)
holding("bag", 9, lambda c: hand(c, "L", [(0, *BAG)]), "L", fingers={"L": "grip"}, pins={"L": "shoulder"})
moving_with("bag", lambda c: hand(c, "L", [(t, (.115, -.5 + abs(a) * .1, .05 + a), *BAG[1:]) for t, a in step(-.07)]), "L", fingers={"L": "grip"}, pins={"L": "shoulder"})
holding("shopping", 9, lambda c: hand(c, "L", [(0, *BAG)]), "L", fingers={"L": "grip"}, pins={"L": "shoulder"})
moving_with("shopping", lambda c: hand(c, "L", [(t, (.12, -.505 + abs(a) * .1, .04 + a), *BAG[1:]) for t, a in step(-.05)]), "L", fingers={"L": "grip"}, pins={"L": "shoulder"})
holding("balloon", 9, lambda c: hand(c, "R", [(0, (-.17, -.24, .24), (.35, .45, .75), (-.85, .1, .4), (-.6, -.8, -.1)), (4.5, (-.165, -.21, .24), (.35, .5, .72), (-.85, .1, .4), (-.6, -.8, -.1))]), fingers={"R": "grip"}, pins={"R": "mid"})
CANE = (-.17, -.44, .16), (.1, -.35, .93), (-.3, .93, .3), (-.15, -.4, -.9)
holding("cane", 9, lambda c: hand(c, "R", [(0, *CANE)]), fingers={"R": "grip"})
moving_with("cane", lambda c: hand(c, "R", [(t, (-.17, -.43 + max(0, a) * .1, .16 + a), *CANE[1:]) for t, a in step(.13)]), fingers={"R": "grip"})
holding("towel", 9, lambda c: hand(c, "L", [(0, (.06, -.23, .3), (-.75, .05, .66), (.35, .85, .35), (.75, -.65, -.1))]), "L", fingers={"L": "loose"}, pins={"L": "mid"})
holding("camera", 9, lambda c: (hand(c, "R", [(0, (-.115, -.23, .245), (.32, .25, .9), (-.93, 0, .3), (-.75, -.7, -.1))]), hand(c, "L", [(0, (.04, -.265, .235), (-.3, .15, .93), (.2, -.9, .3), (.7, -.75, -.1))])), "RL", fingers={"R": "phone", "L": "cup"}, pins={"R": "mid", "L": "mid"})
holding("broom", 9, lambda c: (hand(c, "R", [(0, (-.1, 1.28, .285), (.75, .1, .6), (-.55, .1, .8), (-.8, -.6, -.1))], on="floor"), hand(c, "L", [(0, (.115, .96, .33), (-.8, -.1, .55), (.45, .2, .85), (.7, -.7, -.2))], on="floor")), "RL", fingers={"R": "grip", "L": "grip"})


# ─── Defaults by group ──────────────────────────────────────────────────────

REST = dict(L="rest", R="rest")
CLASP = dict(L="cup", R="cup")
DEFAULTS = {
    "idle": dict(legs="stand", look=.8, fingers=REST),
    "fidget": dict(legs="stand", look=.3, fingers=dict(L="soft", R="soft")),
    "walk": dict(legs="walk", loop=True, fingers=REST),
    "run": dict(legs="walk", loop=True, run=True, fingers=dict(L="loose", R="loose")),
    "talk": dict(legs="stand", look=.5, face=dict(talk=1, smile=.25), fingers=dict(L="talk", R="talk")),
    "listen": dict(legs="stand", look=.4, face=dict(smile=.2), fingers=CLASP),
    "sit": dict(legs="seat", look=.8, still=True, fingers=dict(L="knee", R="knee")),
    "sitdown": dict(legs="seat", look=0, fingers=REST),
    "standup": dict(legs="seat", look=0, fingers=REST),
    "sleep": dict(legs="seat", look=0, still=True, face=dict(lids=1, mouth=.12, smile=0), fingers=dict(L="cup", R="cup")),
    "recline": dict(legs="lie", at=.38, look=.6, still=True, face=dict(smile=.3), fingers=dict(L="cup", R="cup")),
    "wheelchair": dict(legs="seat", look=.8, still=True, fingers=dict(L="loose", R="loose")),
    "roll": dict(legs="seat", look=.5, fingers=dict(L="loose", R="loose")),
    "drink": dict(legs="stand", look=.6, busy=True, thing="drink", fingers=dict(L="cup", R="glass"), pins=dict(R="lips")),
    "phone": dict(legs="stand", look=.12, busy=True, thing="phone", fingers=dict(L="phone", R="phone"), pins=dict(R="mid", L="mid")),
    "photo": dict(legs="stand", look=0, busy=True, thing="phone", face=dict(smile=.35), fingers=dict(L="phone", R="phone"), pins=dict(R="mid", L="mid")),
    "photocam": dict(legs="stand", look=0, busy=True, thing="camera", fingers=dict(L="cup", R="phone"), pins=dict(R="head", L="head")),
    "deal": dict(legs="stand", look=.1, busy=True, face=dict(smile=.2)),
    "play": dict(legs="stand", look=.25, busy=True, fingers=dict(L="knee", R="knee")),
    "slot": dict(legs="stand", look=.1, busy=True, fingers=dict(L="knee", R="tap")),
    "dice": dict(legs="stand", look=.1, busy=True, face=dict(smile=.35)),
    "tray": dict(legs="stand", look=.5, busy=True, thing="tray", face=dict(smile=.35), fingers=dict(L="soft", R="tray"), pins=dict(R="mid", L="mid")),
    "guard": dict(legs="stand", look=.35, still=True, face=dict(smile=0), fingers=CLASP),
    "sweep": dict(legs="stand", look=.1, busy=True, thing="broom", fingers=dict(L="grip", R="grip")),
    "wave": dict(legs="stand", look=.2, face=dict(smile=.7, mouth=.25)),
    "point": dict(legs="stand", look=.15, face=dict(talk=.8, smile=.3)),
    "look_up": dict(legs="stand", look=.15, face=dict(mouth=.28, brow=.7), fingers=dict(L="soft", R="flat")),
    "clap": dict(legs="stand", look=.4, busy=True, face=dict(smile=.7, mouth=.3), fingers=dict(L="cup", R="flat"), pins=dict(R="mid", L="mid"), tol=(1.4, .009)),
    "cheer": dict(legs="stand", look=.3, busy=True, face=dict(smile=.9, mouth=.8, brow=.5), fingers=dict(L="open", R="open")),
    "dance": dict(legs="dance", look=.3, face=dict(smile=.5), fingers=dict(L="soft", R="soft")),
    "lean": dict(legs="lean", look=.4, fingers=dict(L="cup", R="cup"), pins=dict(L="floor", R="floor")),
    "kneel": dict(legs="low", look=.2, busy=True, face=dict(smile=.4), fingers=dict(L="knee", R="card"), pins=dict(L="thighL")),
    "swim": dict(legs="free", look=.6, busy=True, face=dict(smile=.35, mouth=.12), fingers=dict(L="swim", R="swim")),
    "swim_go": dict(legs="free", look=.2, busy=True, face=dict(mouth=.2), fingers=dict(L="swim", R="swim")),
    "swim_wave": dict(legs="free", look=.3, busy=True, face=dict(smile=.7, mouth=.4), fingers=dict(L="swim", R="open")),
    "swim_cheer": dict(legs="free", look=.3, busy=True, face=dict(smile=.9, mouth=.8), fingers=dict(L="open", R="open")),
    "astride": dict(legs="free", look=.4, busy=True, fingers=dict(L="knee", R="knee")),
    "paddle": dict(legs="free", look=.1, busy=True, fingers=dict(L="swim", R="swim")),
    "surf": dict(legs="board", look=.1, busy=True, face=dict(mouth=.25, smile=.4), fingers=dict(L="open", R="open")),
    "surf_goofy": dict(legs="board", look=.1, busy=True, face=dict(mouth=.25, smile=.4), fingers=dict(L="open", R="open")),
    "tumble": dict(legs="free", look=0, busy=True, face=dict(mouth=.9), fingers=dict(L="open", R="open")),
}
SEATS = ("sit", "table", "sitdown", "standup", "sleep", "wheelchair", "roll")
DEFAULTS["table"] = {**DEFAULTS["sit"], "look": .6}
DEFAULTS["laugh"] = dict(legs="stand", look=.2, face=dict(smile=1, mouth=.32))

#: Work by hand is done once for him and once for her where both stand in the same way; the rest is the same for both.
ONCE = ("hold_", "swim", "astride", "paddle", "surf", "tumble", "sleep", "recline", "wheelchair", "roll")
for _n, (_f, _i) in list(CLIPS.items()):
    if "sex" not in _i and not _n.startswith(ONCE):
        del CLIPS[_n]
        for _s in "mf":
            CLIPS[re.sub(r"(\d+)$", _s + r"\1", _n)] = (_f, {**_i, "sex": _s})

#: What is there from the start; everything else comes when somebody first needs it.
BASE = re.compile(r"(idle_[mf][123]|walk_.*|run_.*|talk_[mf][12]|listen_[mf][12]|sit_[mf][12]|fidget_[mf][13]|hold_.*)$")
PARTS = {"work": "deal play slot dice tray guard sweep lean kneel", "party": "dance clap cheer drink laugh", "seat": "sit table sitdown standup sleep recline wheelchair roll",
         "water": "swim swim_go swim_wave swim_cheer astride paddle surf surf_goofy tumble", "chat": "idle fidget talk listen wave phone photo photocam point look_up"}


def part_of(name, c):
    return "" if BASE.match(name) else next(p for p, groups in PARTS.items() if c.info["group"] in groups.split())


def tipped(c):
    """How far the glass is tilted: only close to the lips."""
    G, P = c.world()
    lips = P[:, I["lipLow"]]
    d = np.linalg.norm(P[:, I["handR"]] - lips, axis=1)
    near = np.clip((.2 - d) / .07, 0, 1)
    v = -.62 * near * near * (3 - 2 * near)
    out = [[0, round(float(v[0]), 2)]]
    for i in range(3, c.n, 5):
        x = round(float(v[i]), 2)
        if x != out[-1][1] or (i + 5 < c.n and round(float(v[i + 5]), 2) != x):
            out.append([round(i / HZ, 2), x])
    return out


_built = {}


def built(name):
    """A finished movement."""
    if name not in _built:
        make, info = CLIPS[name]
        REF.use(info.get("sex") or "m")
        c = make()
        group = info.get("group") or re.sub(r"_[fm]?\d+$", "", name)
        c.info["group"] = group
        for k, v in {**DEFAULTS.get(group, {}), **info}.items():
            if k == "fingers" and c.info.get("own") and k not in info:
                continue
            if k not in c.info or k in info:
                c.info[k] = v
        if group in SEATS:
            G, P = c.world()
            y = (P[:, I["thighL"], 1] + P[:, I["thighR"], 1]) / 2
            c.info["seat"] = float(np.median(y) if group not in ("sitdown", "standup") else y[-1] if group == "sitdown" else y[0])
        if group == "drink":
            c.info["tip"] = tipped(c)
        _built[name] = c
    return _built[name]


def make(names=None):
    out = {}
    for name in CLIPS:
        if names and not any(name.startswith(n) for n in names):
            continue
        try:
            c = built(name)
        except FileNotFoundError as e:
            print(name, "is missing:", e)
            continue
        report(name, c, c.info["speed"] if c.info.get("legs") == "walk" else 0)
        out[name] = c
    return out


if __name__ == "__main__":
    import pickle
    from rb_motionfile import write
    args = sys.argv[1:]
    if args[:1] == ["--join"]:  # what several runs left in KEEP becomes the files
        clips = {}
        for f in args[1:]:
            for n, (q, root, info) in pickle.load(open(f, "rb")).items():
                clips[n] = Clip(q, root)
                clips[n].info = info
        write(os.environ.get("TRY", OUT), {n: clips[n] for n in CLIPS if n in clips}, part_of)
        if os.environ.get("KEYS"):
            for n, c in clips.items():
                print(f"   {n:16s} {c.info['packed'][0]:3d} keys/s  worst {c.info['packed'][1]:.1f} deg {c.info['packed'][2] * 1000:.0f} mm")
    else:
        clips = make(args)
        if os.environ.get("KEEP"):
            pickle.dump({n: (c.q, c.root, c.info) for n, c in clips.items()}, open(os.environ["KEEP"], "wb"))
        elif not args or os.environ.get("TRY"):  # a few movements alone never replace the files of the game
            write(os.environ.get("TRY", OUT), clips, part_of)
