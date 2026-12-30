"""Read movements (or characters) of the Rocketbox library with Blender and keep them as plain numbers.

    ROCKETBOX=<folder of the library> python rb_read.py <folder for the numbers> [names ...]

Writes <name>.npz: names of the bones, G (n, bones, 4) turns and P (n, bones, 3) places in the figure's space: metres, x to
the figure's left, y up, z to the front; 30 a second. Rest turns and places lie beside them as B and J.
"""
import glob
import os
import sys

import bpy
import numpy as np

ROOT = os.path.join(os.environ["ROCKETBOX"], "Assets")
AXES = np.array([[1.0, 0, 0], [0, 0, 1], [0, -1, 0]])  # Blender's z up, looking to -y, to ours


def quat(m):
    """(..., 3, 3) to x y z w."""
    t = np.stack([1 + m[..., 0, 0] - m[..., 1, 1] - m[..., 2, 2], 1 - m[..., 0, 0] + m[..., 1, 1] - m[..., 2, 2],
                  1 - m[..., 0, 0] - m[..., 1, 1] + m[..., 2, 2], 1 + m[..., 0, 0] + m[..., 1, 1] + m[..., 2, 2]], -1)
    k = t.argmax(-1)
    a = m[..., 2, 1] - m[..., 1, 2], m[..., 0, 2] - m[..., 2, 0], m[..., 1, 0] - m[..., 0, 1]
    b = m[..., 0, 1] + m[..., 1, 0], m[..., 0, 2] + m[..., 2, 0], m[..., 1, 2] + m[..., 2, 1]
    q = np.stack([np.stack([t[..., 0], b[0], b[1], a[0]], -1), np.stack([b[0], t[..., 1], b[2], a[1]], -1),
                  np.stack([b[1], b[2], t[..., 2], a[2]], -1), np.stack([a[0], a[1], a[2], t[..., 3]], -1)], -2)
    q = np.take_along_axis(q, k[..., None, None], -2)[..., 0, :]
    return q / np.linalg.norm(q, axis=-1, keepdims=True)


def mat(q):
    """(..., 4) w x y z as Blender has them, to matrices."""
    w, x, y, z = np.moveaxis(q / np.maximum(np.linalg.norm(q, axis=-1, keepdims=True), 1e-9), -1, 0)
    return np.stack([np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], -1),
                     np.stack([2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], -1),
                     np.stack([2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1)], -2)


def curves(arm):
    """Those of the skeleton itself, not of the footprints that lie beside it."""
    action, slot = arm.animation_data.action, arm.animation_data.action_slot.handle
    return [c for layer in action.layers for strip in layer.strips for bag in strip.channelbags if bag.slot_handle == slot for c in bag.fcurves]


def euler(a):
    """(n, 3) angles, x first, to matrices."""
    (cx, cy, cz), (sx, sy, sz) = np.cos(a).T, np.sin(a).T
    return np.stack([np.stack([cy * cz, sx * sy * cz - cx * sz, cx * sy * cz + sx * sz], -1),
                     np.stack([cy * sz, sx * sy * sz + cx * cz, cx * sy * sz - sx * cz], -1),
                     np.stack([-sy, sx * cy, cx * cy], -1)], -2)


def armature(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.wm.fbx_import(filepath=path)
    return next(o for o in bpy.data.objects if o.type == "ARMATURE")


def rest(arm):
    """Names, parents, turns and places of the stance the bones were bound in."""
    bones = [b for b in arm.data.bones if not b.name.endswith("Nub")]
    names = [b.name for b in bones]
    parent = [names.index(b.parent.name) if b.parent else -1 for b in bones]
    world = np.array(arm.matrix_world)
    M = np.array([world @ np.array(b.matrix_local) for b in bones])
    R = M[:, :3, :3] / np.linalg.norm(M[:, :3, :3], axis=1, keepdims=True)
    return names, parent, AXES @ R, M[:, :3, 3] @ AXES.T


def read(path):
    arm = armature(path)
    names, parent, B, J = rest(arm)
    scale = arm.matrix_world.to_scale()[0]
    action = arm.animation_data.action
    first, last = (int(round(x)) for x in action.frame_range)
    n = last - first + 1
    frames = np.arange(first, last + 1)
    q = np.tile([1.0, 0, 0, 0], (n, len(names), 1))
    p = np.zeros((n, len(names), 3))
    at = {b: i for i, b in enumerate(names)}
    whole = {"location": np.tile(np.array(arm.location), (n, 1)), "rotation_euler": np.tile(np.array(arm.rotation_euler), (n, 1))}
    for c in curves(arm):
        if not c.data_path.startswith("pose.bones"):
            if c.data_path in whole:
                k = np.empty(len(c.keyframe_points) * 2, np.float32)
                c.keyframe_points.foreach_get("co", k)
                whole[c.data_path][:, c.array_index] = np.interp(frames, k[::2], k[1::2])
            continue
        bone, what = c.data_path.split('"')[1], c.data_path.rsplit(".", 1)[1]
        if bone not in at or what not in ("location", "rotation_quaternion"):
            continue
        k = np.empty(len(c.keyframe_points) * 2, np.float32)
        c.keyframe_points.foreach_get("co", k)
        v = np.interp(frames, k[::2], k[1::2])
        (p if what == "location" else q)[:, at[bone], c.array_index] = v
    L = mat(q)
    G, P = np.empty((n, len(names), 3, 3)), np.empty((n, len(names), 3))
    for i, a in enumerate(parent):
        if a < 0:
            G[:, i], P[:, i] = B[i] @ L[:, i], J[i] + (p[:, i] * scale) @ B[i].T
        else:
            G[:, i] = G[:, a] @ (B[a].T @ B[i]) @ L[:, i]
            place = B[a].T @ (J[i] - J[a]) + (p[:, i] * scale) @ (B[a].T @ B[i]).T
            P[:, i] = P[:, a] + np.einsum("nij,nj->ni", G[:, a], place)
    # the way of the whole figure through the room
    W0 = np.array(arm.matrix_world)
    turn = AXES @ euler(whole["rotation_euler"]) @ (W0[:3, :3] / scale).T @ AXES.T
    old, new = AXES @ W0[:3, 3], whole["location"] @ AXES.T
    P = np.einsum("nij,nbj->nbi", turn, P - old) + new[:, None]
    G = turn[:, None] @ G
    return dict(names=names, parent=parent, G=quat(G).astype(np.float32), P=P.astype(np.float32), B=B.astype(np.float32), J=J.astype(np.float32), hz=bpy.context.scene.render.fps)


def character(path):
    """The bind of a character: B turns, J places."""
    names, parent, B, J = rest(armature(path))
    return dict(names=names, parent=parent, B=B.astype(np.float32), J=J.astype(np.float32))


if __name__ == "__main__":
    out, want = sys.argv[1], sys.argv[2:]
    os.makedirs(out, exist_ok=True)
    for path in sorted(glob.glob(f"{ROOT}/Avatars/*/*/Export/*.fbx")):
        name = os.path.basename(path)[:-4]
        if name in want:
            np.savez_compressed(f"{out}/{name}.npz", **character(path))
    for path in sorted(glob.glob(f"{ROOT}/Animations/*/*.fbx")):
        name = os.path.basename(path).split(".")[0].replace(" ", "_").replace("-", "_")
        if (want and name not in want) or os.path.exists(f"{out}/{name}.npz"):
            continue
        try:
            np.savez_compressed(f"{out}/{name}.npz", **read(path))
        except Exception as error:  # a file that is still on its way
            print("not yet:", name, error)
