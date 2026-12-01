"""Build .blend + per-portion .glb files for the 3D building generators.

Run headless:
  blender --background --python tools/build3d_blend.py

Outputs:
  3d/blend/<type>.blend
  2d/glb/<type>/<portion>.glb
"""
import bpy
import os
import math

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BLEND_DIR = os.path.join(ROOT, "3d", "blend")
GLB_DIR = os.path.join(ROOT, "2d", "glb")

PAL = {
    "castle": {"stone": "#b7a98d", "stone2": "#9a8c70", "trim": "#d9c9a4", "roof": "#6b5a49", "accent": "#4f9d95", "path": "#c7b492", "grass": "#78985c"},
    "temple": {"stone": "#d9cfad", "stone2": "#b9ab86", "trim": "#eadcb4", "roof": "#4e918a", "accent": "#2f6f6a", "path": "#d6c69f", "grass": "#82a166"},
    "house": {"stone": "#d8c5a0", "stone2": "#b49d76", "trim": "#6f4a2f", "roof": "#a4553f", "accent": "#e3bd7c", "path": "#c9b690", "grass": "#7c9b5e"},
    "tower": {"stone": "#bcc6cc", "stone2": "#8f9ba3", "trim": "#e2e8ea", "roof": "#5e6a72", "accent": "#7fc4d8", "path": "#b9b3a6", "grass": "#7c9b5e"},
}

MATS = {}


def hex_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def material(key, hexcode):
    name = "%s_%s" % (key, hexcode.lstrip("#"))
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = hex_rgb(hexcode) + (1,)
        bsdf.inputs["Roughness"].default_value = 0.88
    MATS[name] = m
    return m


def new_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()


def collection(name):
    c = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(c)
    return c


def move_to(obj, coll):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    coll.objects.link(obj)


def cube(coll, name, x, y, z, w, d, h, mat):
    """x/y = ground plane, z = up (Blender), matching the site's x / depth / height."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x + w / 2, y + d / 2, z + h / 2))
    obj = bpy.context.object
    obj.name = name
    obj.scale = (w, d, h)
    obj.data.materials.append(mat)
    move_to(obj, coll)
    return obj


def gable(coll, name, x, y, z, w, d, h, mat):
    x0, x1 = x, x + w
    y0, y1 = y, y + d
    ym = (y0 + y1) / 2
    verts = [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z), (x0, ym, z + h), (x1, ym, z + h)]
    faces = [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5), (0, 1, 2, 3)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    coll.objects.link(obj)
    return obj


def pyramid(coll, name, x, y, z, w, d, h, mat):
    x0, x1 = x, x + w
    y0, y1 = y, y + d
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    verts = [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z), (cx, cy, z + h)]
    faces = [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (0, 1, 2, 3)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    coll.objects.link(obj)
    return obj


def path(coll, mat, length=8, width=1.6):
    x = -width / 2
    y = 1.0
    end = y + length
    i = 0
    while y < end:
        seg = min(1.0, end - y)
        cube(coll, "Path_%02d" % i, x, y, 0.02, width, seg * 0.94, 0.09, mat)
        y += 1.1
        i += 1


def build_castle():
    pal = PAL["castle"]
    colls = {k: collection("castle_" + k) for k in ("foundation", "walls", "roof", "windows", "towers", "props", "path")}
    m = {k: material("castle", pal[k]) for k in ("stone", "stone2", "trim", "roof", "accent", "path", "grass")}

    cube(colls["foundation"], "Ground", -14, -14, -0.35, 28, 28, 0.35, m["grass"])
    w, d, f = 11, 9, 2
    wall_h = 1.4 + f * 1.9

    cube(colls["walls"], "Curtain_Back", -w / 2, -d / 2 - 0.4, 0, w, 0.8, wall_h * 0.82, m["stone"])
    cube(colls["walls"], "Curtain_Left", -w / 2 - 0.4, -d / 2, 0, 0.8, d, wall_h * 0.82, m["stone"])
    cube(colls["walls"], "Curtain_Right", w / 2 - 0.4, -d / 2, 0, 0.8, d, wall_h * 0.82, m["stone"])
    cube(colls["walls"], "Curtain_Front_L", -w / 2, d / 2 - 0.4, 0, w * 0.28, 0.8, wall_h * 0.82, m["stone"])
    cube(colls["walls"], "Curtain_Front_R", w / 2 - w * 0.28, d / 2 - 0.4, 0, w * 0.28, 0.8, wall_h * 0.82, m["stone"])
    cube(colls["walls"], "Keep", -2.4, -2.2, 0, 4.8, 4.4, wall_h + 2.6, m["stone"])

    cube(colls["roof"], "Keep_Battlement", -2.6, -2.4, wall_h + 2.6, 5.2, 4.8, 0.42, m["stone2"])
    for i in range(5):
        cube(colls["roof"], "Merlon_%d" % i, -2.6 + i * 1.1, d / 2 - 0.5, wall_h * 0.82, 0.5, 0.5, 0.45, m["stone2"])

    cube(colls["windows"], "Gate", -0.9, d / 2 - 0.06, 0, 1.8, 0.14, 2.2, material("castle", "#7a5632"))
    cube(colls["windows"], "Keep_Window", -0.3, 0.0, wall_h + 0.8, 0.6, 0.12, 1.0, material("castle", "#a9c9d5"))

    for i, (tx, ty) in enumerate(((-4.8, -3.9), (3.4, -3.9), (-4.8, 3.3), (3.4, 3.3))):
        cube(colls["towers"], "Tower_%d" % i, tx, ty, 0, 2.2, 2.2, wall_h + 1.6, m["stone"])
        pyramid(colls["towers"], "TowerRoof_%d" % i, tx - 0.15, ty - 0.15, wall_h + 1.6, 2.5, 2.5, 1.6, m["roof"])

    cube(colls["props"], "FlagPole", -5.0, 4.4, wall_h + 1.6, 0.1, 0.1, 1.6, m["trim"])
    cube(colls["props"], "Flag", -4.9, 4.45, wall_h + 2.7, 0.9, 0.06, 0.5, m["accent"])

    path(colls["path"], m["path"], 9.4, 1.7)
    return colls


def build_temple():
    pal = PAL["temple"]
    colls = {k: collection("temple_" + k) for k in ("foundation", "walls", "roof", "windows", "towers", "props", "path")}
    m = {k: material("temple", pal[k]) for k in ("stone", "stone2", "trim", "roof", "accent", "path", "grass")}

    cube(colls["foundation"], "Ground", -14, -14, -0.35, 28, 28, 0.35, m["grass"])
    w, d = 10, 8
    cube(colls["foundation"], "Podium_0", -w / 2 - 1.2, -d / 2 - 1.2, 0, w + 2.4, d + 2.4, 0.45, m["stone"])
    cube(colls["foundation"], "Podium_1", -w / 2 - 0.65, -d / 2 - 0.65, 0.45, w + 1.3, d + 1.3, 0.45, m["stone2"])

    cube(colls["walls"], "Cella", -w * 0.27, -d * 0.3, 0.9, w * 0.54, d * 0.6, 4.2, m["stone"])
    for i in range(6):
        x = -w / 2 + 0.6 + i * ((w - 1.2) / 5)
        cube(colls["walls"], "ColFront_%d" % i, x - 0.22, d / 2 - 0.8, 0.9, 0.44, 0.44, 4.2, m["stone"])
        cube(colls["walls"], "ColBack_%d" % i, x - 0.22, -d / 2 + 0.36, 0.9, 0.44, 0.44, 4.2, m["stone"])

    cube(colls["roof"], "Entablature", -w / 2 - 0.6, -d / 2 - 0.6, 5.1, w + 1.2, d + 1.2, 0.6, m["trim"])
    gable(colls["roof"], "Pediment", -w / 2 - 0.9, -d / 2 - 0.5, 5.7, w + 1.8, d + 1.0, 1.8, m["roof"])

    cube(colls["windows"], "Door", -0.8, d * 0.3 - 0.06, 0.9, 1.6, 0.12, 2.4, material("temple", "#8a5a33"))
    cube(colls["props"], "Brazier_L", -2.8, d / 2 + 1.4, 0, 0.5, 0.5, 1.0, m["stone2"])
    cube(colls["props"], "Brazier_R", 2.3, d / 2 + 1.4, 0, 0.5, 0.5, 1.0, m["stone2"])

    for i in range(3):
        cube(colls["foundation"], "Step_%d" % i, -2.1 + i * 0.2, d / 2 + 1.2 + i * 0.55, 0, 4.2 - i * 0.4, 0.6, 0.6 - i * 0.18, m["stone2"])

    path(colls["path"], m["path"], 9.8, 2.0)
    return colls


def build_house():
    pal = PAL["house"]
    colls = {k: collection("house_" + k) for k in ("foundation", "walls", "roof", "windows", "towers", "props", "path")}
    m = {k: material("house", pal[k]) for k in ("stone", "stone2", "trim", "roof", "accent", "path", "grass")}

    cube(colls["foundation"], "Ground", -14, -14, -0.35, 28, 28, 0.35, m["grass"])
    w, d, f = 7, 6, 2
    body_h = 1.4 + f * 2.1

    cube(colls["foundation"], "Plinth", -w / 2 - 0.2, -d / 2 - 0.2, 0, w + 0.4, d + 0.4, 0.45, m["stone2"])
    cube(colls["walls"], "Body", -w / 2, -d / 2, 0.45, w, d, body_h, m["stone"])
    cube(colls["props"], "Post_L", -w / 2, d / 2 - 0.18, 0.45, 0.32, 0.32, body_h, m["trim"])
    cube(colls["props"], "Post_R", w / 2 - 0.32, d / 2 - 0.18, 0.45, 0.32, 0.32, body_h, m["trim"])

    gable(colls["roof"], "Roof", -w / 2 - 0.55, -d / 2 - 0.55, 0.45 + body_h, w + 1.1, d + 1.1, 2.0, m["roof"])
    cube(colls["roof"], "Chimney", w / 2 - 1.7, -0.4, 0.45 + body_h + 1.0, 0.7, 0.7, 2.0, m["stone2"])

    cube(colls["windows"], "Door", -0.85, d / 2 - 0.05, 0.45, 1.7, 0.16, 2.2, m["trim"])
    cube(colls["windows"], "DoorPanel", -0.55, d / 2 + 0.1, 0.9, 1.1, 0.06, 1.7, material("house", "#8a5a33"))
    for i in range(3):
        cube(colls["windows"], "WinF_%d" % i, -w / 2 + 0.9 + i * 2.0, d / 2 + 0.02, 2.1, 0.75, 0.1, 0.9, material("house", "#b7d9e4"))
        cube(colls["windows"], "WinB_%d" % i, -w / 2 + 0.9 + i * 2.0, -d / 2 - 0.12, 2.1, 0.75, 0.1, 0.9, material("house", "#a3c9d6"))

    for i in range(6):
        cube(colls["props"], "Fence_%d" % i, -w / 2 - 2 + i * 1.2, d / 2 + 2.5, 0, 0.18, 0.18, 0.9, m["trim"])

    path(colls["path"], m["path"], 8.6, 1.5)
    return colls


def build_tower():
    pal = PAL["tower"]
    colls = {k: collection("tower_" + k) for k in ("foundation", "walls", "roof", "windows", "towers", "props", "path")}
    m = {k: material("tower", pal[k]) for k in ("stone", "stone2", "trim", "roof", "accent", "path", "grass")}

    cube(colls["foundation"], "Ground", -14, -14, -0.35, 28, 28, 0.35, m["grass"])
    w, d, f = 5.4, 5.4, 6
    cube(colls["foundation"], "Podium", -w / 2 - 1.4, -d / 2 - 1.4, 0, w + 2.8, d + 2.8, 1.1, m["stone2"])
    cube(colls["foundation"], "PodiumTrim", -w / 2 - 0.9, -d / 2 - 0.9, 1.1, w + 1.8, d + 1.8, 0.25, m["trim"])

    total = f * 2.0
    cube(colls["walls"], "Shaft", -w / 2, -d / 2, 1.35, w, d, total, m["stone"])

    for b in range(f):
        z = 1.95 + b * 2.0
        cube(colls["windows"], "BandF_%d" % b, -w / 2 + 0.3, d / 2 + 0.01, z, w - 0.6, 0.08, 0.9, m["accent"])
        cube(colls["windows"], "BandB_%d" % b, -w / 2 + 0.3, -d / 2 - 0.09, z, w - 0.6, 0.08, 0.9, material("tower", "#a3c9d6"))
        if b % 3 == 2:
            cube(colls["roof"], "Balcony_%d" % b, -w / 2 - 0.5, -d / 2 - 0.5, z + 1.2, w + 1.0, d + 1.0, 0.18, m["trim"])

    for i in range(4):
        x = -w / 2 + i * (w / 3)
        cube(colls["windows"], "Mullion_%d" % i, x - 0.12, d / 2, 1.35, 0.24, 0.12, total, m["trim"])

    cube(colls["roof"], "Parapet", -w / 2, -d / 2, 1.35 + total, w, 0.3, 0.35, m["stone2"])
    cube(colls["roof"], "ParapetBack", -w / 2, d / 2 - 0.3, 1.35 + total, w, 0.3, 0.35, m["stone2"])
    cube(colls["props"], "Antenna", -0.08, -0.08, 1.35 + total, 0.16, 0.16, 2.6, m["trim"])
    cube(colls["props"], "Canopy", -1.4, d / 2 + 0.4, 3.2, 2.8, 1.6, 0.25, m["roof"])

    cube(colls["windows"], "Lobby", -0.9, d / 2 - 0.02, 1.35, 1.8, 0.1, 1.9, material("tower", "#b9e4ef"))
    path(colls["path"], m["path"], 8.8, 1.8)
    return colls


BUILDERS = {"castle": build_castle, "temple": build_temple, "house": build_house, "tower": build_tower}

os.makedirs(BLEND_DIR, exist_ok=True)
os.makedirs(GLB_DIR, exist_ok=True)

for name, builder in BUILDERS.items():
    new_scene()
    colls = builder()
    bpy.context.scene.unit_settings.system = "METRIC"

    blend_path = os.path.join(BLEND_DIR, name + ".blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)

    out_dir = os.path.join(GLB_DIR, name)
    os.makedirs(out_dir, exist_ok=True)
    for portion, coll in colls.items():
        bpy.ops.object.select_all(action="DESELECT")
        for obj in coll.all_objects:
            if obj.type == "MESH":
                obj.select_set(True)
        glb_path = os.path.join(out_dir, portion + ".glb")
        try:
            bpy.ops.export_scene.gltf(filepath=glb_path, export_format="GLB", use_selection=True)
        except TypeError:
            bpy.ops.export_scene.gltf(filepath=glb_path, export_format="GLB", export_selected=True)
        print("exported", glb_path)
    print("saved", blend_path)
