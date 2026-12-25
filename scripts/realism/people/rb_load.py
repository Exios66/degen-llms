"""Reads one library character (or one of our costumes, a .blend made the same way) into plain arrays, in the space of the game: metres, y up, facing +z, feet on 0.

The points are moved into the common rest stance (rb_rig.json), so that afterwards the joints alone describe the skeleton."""
import os
from pathlib import Path

import bpy
import numpy as np

import rb_rig

NAMES = rb_rig.NAMES
PARENT = rb_rig.PARENT
TURN = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float)  # library (z up) to game

# How the resting face is relaxed: names of the library's blend shapes and how much of each.
FACE = {"AK_44_MouthSmileLeft": .28, "AK_45_MouthSmileRight": .28, "AK_03_BrowInnerUp": .12, "AK_09_EyeBlinkLeft": .06, "AK_10_EyeBlinkRight": .06, "AK_19_EyeSquintLeft": .14, "AK_20_EyeSquintRight": .14,
        "AK_07_CheekSquintLeft": .12, "AK_08_CheekSquintRight": .12}


def find(source, ident, costumes=None):
    """The model file and the folder of pictures of somebody."""
    if costumes and (Path(costumes) / ident).is_dir():
        home = Path(costumes) / ident
        return home / f"{ident}.blend", home / "Textures"
    for kind in ("Adults", "Children", "Professions"):
        home = Path(source) / "Assets/Avatars" / kind / ident
        plain = home / "Export" / f"{ident}.fbx"
        facial = home / "Export" / f"{ident}_facial.fbx"
        if plain.exists() or facial.exists():
            return (facial if facial.exists() else plain), home / "Textures"
    raise SystemExit(f"{ident}: not in {source}")


def rows(mesh, what, name, wide, kind=np.float32):
    out = np.empty(len(what) * wide, kind)
    what.foreach_get(name, out)
    return out.reshape(-1, wide) if wide > 1 else out


def load(path, face=None):
    """{ position, normal, uv, bones, weights, material, triangles, joints, materials }: one entry a corner that differs."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if str(path).endswith(".blend"):
        bpy.ops.wm.open_mainfile(filepath=str(path))
    else:
        bpy.ops.wm.fbx_import(filepath=str(path))
    arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    fine = [o for o in meshes if "hipoly" in o.name] or [max(meshes, key=lambda o: len(o.data.polygons))]
    bind = {b.name: np.array(arm.matrix_world @ b.matrix_local) for b in arm.data.bones}
    library = list(bind)
    turns = np.array([TURN @ (m[:3, :3] / np.linalg.norm(m[:3, :3], axis=0)) for m in bind.values()])
    places = np.array([TURN @ m[:3, 3] for m in bind.values()])
    parts = []
    materials = []
    for obj in fine:
        mesh = obj.data
        world = np.array(obj.matrix_world)
        point = rows(mesh, mesh.vertices, "co", 3)
        if mesh.shape_keys:
            basis = point.copy()
            keys = mesh.shape_keys.key_blocks
            for name, much in {**FACE, **(face or {})}.items():
                if name in keys and much:
                    point = point + much * (rows(mesh, keys[name].data, "co", 3) - basis)
        point = (point @ world[:3, :3].T + world[:3, 3]) @ TURN.T
        mesh.calc_loop_triangles()
        tris = rows(mesh, mesh.loop_triangles, "loops", 3, np.int32)
        slot = rows(mesh, mesh.loop_triangles, "material_index", 1, np.int32)
        corner = rows(mesh, mesh.loops, "vertex_index", 1, np.int32)
        normal = rows(mesh, mesh.corner_normals, "vector", 3) @ np.linalg.inv(world[:3, :3]) @ TURN.T
        normal /= np.maximum(np.linalg.norm(normal, axis=1, keepdims=True), 1e-9)
        uv = rows(mesh, mesh.uv_layers.active.data, "uv", 2)
        groups = [library.index(g.name) if g.name in library else -1 for g in obj.vertex_groups]
        bones = np.zeros((len(point), 4), np.int32)
        weights = np.zeros((len(point), 4))
        for i, v in enumerate(mesh.vertices):
            own = sorted(((g.weight, groups[g.group]) for g in v.groups if groups[g.group] >= 0 and g.weight > 1e-4), reverse=True)[:4]
            for k, (w, b) in enumerate(own):
                bones[i, k] = b
                weights[i, k] = w
        weights /= np.maximum(weights.sum(1, keepdims=True), 1e-9)
        names = [m.name.split(".")[0] for m in mesh.materials]
        slots = []
        for name in names:
            if name not in materials:
                materials.append(name)
            slots.append(materials.index(name))
        parts.append((point[corner], normal, uv, bones[corner], weights[corner], np.array(slots)[slot], tris, corner))
    base = 0
    out = [[] for _ in range(8)]
    seen = 0
    for p in parts:
        for i, a in enumerate(p):
            out[i].append(a + base if i == 6 else a + seen if i == 7 else a)
        base += len(p[0])
        seen += p[7].max() + 1
    position, normal, uv, bones, weights, material, tris, corner = (np.concatenate(a) for a in out)
    position, normal, joints = rb_rig.repose(position, normal, bones, weights, library, turns, places)
    bones, weights = rb_rig.weights(position, bones, weights, library, joints)
    return {"position": position, "normal": normal, "uv": uv, "bones": bones, "weights": weights, "material": material, "triangles": tris, "corner": corner, "joints": joints, "materials": materials}


def picture(path):
    """A picture as float rows from the top, or None."""
    if not os.path.exists(path):
        return None
    image = bpy.data.images.load(str(path))
    image.colorspace_settings.name = "Non-Color"
    wide, high = image.size
    data = np.empty(wide * high * image.channels, np.float32)
    image.pixels.foreach_get(data)
    count = image.channels
    bpy.data.images.remove(image)
    return data.reshape(high, wide, count)[::-1].copy()


def painted(folder, material, what):
    """The file of a material's picture; some characters write their names a little differently."""
    word = material.split("_")[-1]
    for pattern in (f"{material}_{what}*", f"{material}_opacity_{what}*", f"*{word}_{what}*"):
        found = sorted(p for p in Path(folder).glob(pattern) if p.suffix in (".tga", ".png"))
        if found:
            return found[0]
    return None
