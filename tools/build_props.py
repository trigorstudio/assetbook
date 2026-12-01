"""Generate the 3D prop set: low-poly meshes, retro 32x32 pixel textures.

Run headless:
  blender --background --python tools/build_props.py

Outputs:
  3d/blender/<slug>.blend
  3d/glb/<slug>.glb
  3d/props.json
"""
import bpy
import math
import os
import json
import random

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BLEND_DIR = os.path.join(ROOT, '3d', 'blender')
GLB_DIR = os.path.join(ROOT, '3d', 'glb')
os.makedirs(BLEND_DIR, exist_ok=True)
os.makedirs(GLB_DIR, exist_ok=True)


# --------------------------------------------------------------------- colour --
def srgb(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))


def make_texture(name, hexcol, seed, rough=0.88, emissive=0.0):
    """32x32 pixel-art texture: base colour with chunky 4px shade blocks."""
    img = bpy.data.images.new(name, 32, 32, alpha=False)
    r, g, b = hex_rgb(hexcol)
    rnd = random.Random(seed)
    px = [0.0] * (32 * 32 * 4)
    blocks = {}
    for by in range(8):
        for bx in range(8):
            blocks[(bx, by)] = 1.0 + (rnd.random() - 0.5) * 0.3
    for y in range(32):
        for x in range(32):
            f = blocks[(x // 4, y // 4)]
            i = (y * 32 + x) * 4
            px[i] = srgb(min(1.0, max(0.0, r * f)))
            px[i + 1] = srgb(min(1.0, max(0.0, g * f)))
            px[i + 2] = srgb(min(1.0, max(0.0, b * f)))
            px[i + 3] = 1.0
    img.pixels[:] = px
    img.pack()

    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = img
    tex.interpolation = 'Closest'
    tex.extension = 'REPEAT'
    nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = rough
    if emissive > 0:
        nt.links.new(tex.outputs['Color'], bsdf.inputs['Emission Color'])
        bsdf.inputs['Emission Strength'].default_value = emissive
    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
    return mat


# ------------------------------------------------------------------ primitives --
def _finish(obj, mat):
    obj.data.materials.append(mat)
    for p in obj.data.polygons:
        p.use_smooth = False
    return obj


def cube(name, loc, size, mat, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return _finish(o, mat)


def cyl(name, loc, radius, depth, mat, verts=10, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    return _finish(o, mat)


def cone(name, loc, r1, r2, depth, mat, verts=8, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    return _finish(o, mat)


def ico(name, loc, scale, mat, subdiv=1):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=subdiv, radius=1, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return _finish(o, mat)


def uv_unwrap():
    """Cube-project every mesh so the pixel textures read on all faces."""
    objects = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    for o in objects:
        bpy.ops.object.select_all(action='DESELECT')
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        try:
            bpy.ops.uv.cube_project(cube_size=1.0, correct_aspect=True)
        except Exception:
            bpy.ops.uv.smart_project()
        bpy.ops.object.mode_set(mode='OBJECT')


# -------------------------------------------------------------------- builders --
def build_tree(mats):
    cyl('trunk', (0, 0, 0.7), 0.16, 1.4, mats['bark'], verts=6)
    cone('crown1', (0, 0, 1.75), 0.95, 0.0, 1.2, mats['leaf'], verts=7)
    cone('crown2', (0, 0, 2.4), 0.74, 0.0, 1.0, mats['leaf2'], verts=7)
    cone('crown3', (0, 0, 2.95), 0.5, 0.0, 0.85, mats['leaf'], verts=7)


def build_bush(mats):
    ico('bush1', (-0.32, 0, 0.42), (0.55, 0.5, 0.42), mats['leaf'])
    ico('bush2', (0.3, 0.1, 0.38), (0.48, 0.45, 0.36), mats['leaf2'])
    ico('bush3', (0.02, -0.3, 0.5), (0.42, 0.4, 0.34), mats['leaf'])
    ico('berry1', (0.5, 0.22, 0.62), (0.07, 0.07, 0.07), mats['berry'])
    ico('berry2', (-0.52, -0.1, 0.55), (0.06, 0.06, 0.06), mats['berry'])


def build_stone(mats):
    ico('stone-body', (0, 0, 0.42), (0.72, 0.58, 0.46), mats['rock'])
    ico('stone-small', (0.55, -0.28, 0.16), (0.26, 0.22, 0.16), mats['rock2'])


def build_mushroom(mats):
    cyl('stem', (0, 0, 0.32), 0.11, 0.55, mats['stem'], verts=8)
    ico('cap', (0, 0, 0.64), (0.42, 0.42, 0.26), mats['cap'], subdiv=1)
    for i, (x, y) in enumerate([(-0.16, -0.1), (0.14, 0.12), (0.02, 0.22)]):
        ico('spot%d' % i, (x, y, 0.8), (0.07, 0.07, 0.03), mats['spot'])


def build_crate(mats):
    cube('crate-body', (0, 0, 0.45), (0.9, 0.9, 0.9), mats['wood'])
    for x in (-0.46, 0.46):
        for y in (-0.46, 0.46):
            cube('post', (x, y, 0.45), (0.1, 0.1, 0.94), mats['wood_dark'])
    for z in (0.05, 0.85):
        cube('rim-x', (0, -0.47, z), (0.96, 0.06, 0.1), mats['wood_dark'])
        cube('rim-y', (-0.47, 0, z), (0.06, 0.96, 0.1), mats['wood_dark'])


def build_barrel(mats):
    cyl('barrel-body', (0, 0, 0.5), 0.44, 0.98, mats['wood'], verts=12)
    cyl('hoop1', (0, 0, 0.24), 0.465, 0.09, mats['iron'], verts=12)
    cyl('hoop2', (0, 0, 0.76), 0.465, 0.09, mats['iron'], verts=12)
    cyl('lid', (0, 0, 0.99), 0.41, 0.04, mats['wood_dark'], verts=12)


def build_campfire(mats):
    for i in range(6):
        a = i * math.pi / 3
        ico('ring%d' % i, (math.cos(a) * 0.72, math.sin(a) * 0.72, 0.12), (0.16, 0.14, 0.12), mats['rock'])
    for i in range(3):
        a = i * math.pi / 3
        cyl('log%d' % i, (0, 0, 0.14), 0.075, 1.05, mats['log'], verts=6,
            rot=(math.pi / 2, 0, a))
    cone('flame1', (0, 0, 0.62), 0.3, 0.0, 0.8, mats['flame'], verts=7)
    cone('flame2', (0.02, 0.02, 0.5), 0.18, 0.0, 0.5, mats['flame2'], verts=6)


def build_house(mats):
    cube('walls', (0, 0, 0.75), (1.6, 1.35, 1.1), mats['wall'])
    cone('roof', (0, 0, 1.62), 1.08, 0.0, 0.75, mats['roof'], verts=4, rot=(0, 0, math.pi / 4))
    cube('door', (0, -0.7, 0.42), (0.34, 0.08, 0.72), mats['door'])
    cube('window-a', (-0.45, -0.69, 0.85), (0.32, 0.06, 0.3), mats['glass'])
    cube('window-b', (0.45, -0.69, 0.85), (0.32, 0.06, 0.3), mats['glass'])
    cube('chimney', (0.5, 0.3, 1.72), (0.22, 0.22, 0.6), mats['brick'])


def build_car(mats):
    cube('body', (0, 0, 0.42), (1.9, 0.86, 0.42), mats['paint'])
    cube('cabin', (-0.05, 0, 0.8), (0.95, 0.76, 0.42), mats['paint2'])
    cube('windshield', (0.44, 0, 0.82), (0.06, 0.68, 0.3), mats['glass'])
    for x in (-0.62, 0.62):
        for y in (-0.47, 0.47):
            cyl('wheel', (x, y, 0.24), 0.24, 0.14, mats['tyre'], verts=10, rot=(math.pi / 2, 0, 0))
    cube('light-a', (0.96, -0.24, 0.46), (0.04, 0.2, 0.12), mats['light'])
    cube('light-b', (0.96, 0.24, 0.46), (0.04, 0.2, 0.12), mats['light'])


def build_lamp(mats):
    cyl('base', (0, 0, 0.08), 0.24, 0.16, mats['iron'], verts=8)
    cyl('pole', (0, 0, 1.1), 0.07, 2.1, mats['iron'], verts=8)
    cube('arm', (0.28, 0, 2.14), (0.6, 0.09, 0.09), mats['iron'])
    cube('head', (0.58, 0, 2.02), (0.3, 0.28, 0.22), mats['lamp'])
    cone('top', (0.58, 0, 2.2), 0.22, 0.0, 0.18, mats['iron'], verts=4, rot=(0, 0, math.pi / 4))


def build_bench(mats):
    cube('seat', (0, 0, 0.45), (1.3, 0.4, 0.08), mats['wood'])
    cube('back', (0, 0.2, 0.78), (1.3, 0.07, 0.36), mats['wood'])
    for x in (-0.52, 0.52):
        cube('leg', (x, 0, 0.22), (0.08, 0.34, 0.44), mats['iron'])


# ----------------------------------------------------------------------- props --
PROPS = [
    {
        'slug': 'tree', 'name': 'Tree', 'theme': 'nature', 'build': build_tree,
        'tags': ['foliage', 'pine'], 'description': 'Low-poly pine with a pixel-textured trunk and layered crown.',
        'colors': {'bark': '#6b4a2f', 'leaf': '#3f7d3a', 'leaf2': '#4f9147'},
    },
    {
        'slug': 'bush', 'name': 'Bush', 'theme': 'nature', 'build': build_bush,
        'tags': ['foliage', 'berries'], 'description': 'Clustered shrub with two leaf tones and a couple of berries.',
        'colors': {'leaf': '#3f7d3a', 'leaf2': '#568f46', 'berry': '#c1495a'},
    },
    {
        'slug': 'stone', 'name': 'Stone', 'theme': 'nature', 'build': build_stone,
        'tags': ['rock', 'cliff'], 'description': 'Two faceted boulders for cliff edges and scatter.',
        'colors': {'rock': '#8a8f93', 'rock2': '#767b80'},
    },
    {
        'slug': 'mushroom', 'name': 'Mushroom', 'theme': 'nature', 'build': build_mushroom,
        'tags': ['forest', 'detail'], 'description': 'Red cap mushroom with pale spots, forest floor detail.',
        'colors': {'stem': '#e6dcc4', 'cap': '#c14a3f', 'spot': '#f2ead6'},
    },
    {
        'slug': 'crate', 'name': 'Crate', 'theme': 'medieval', 'build': build_crate,
        'tags': ['storage', 'wood'], 'description': 'Planked crate with corner posts, ready to stack in a camp.',
        'colors': {'wood': '#a8794a', 'wood_dark': '#6f4c2c'},
    },
    {
        'slug': 'barrel', 'name': 'Barrel', 'theme': 'medieval', 'build': build_barrel,
        'tags': ['storage', 'tavern'], 'description': 'Staved barrel with two iron hoops and a lid.',
        'colors': {'wood': '#96683e', 'wood_dark': '#6b4626', 'iron': '#7d838c'},
    },
    {
        'slug': 'campfire', 'name': 'Campfire', 'theme': 'medieval', 'build': build_campfire,
        'tags': ['light', 'camp'], 'description': 'Log pile inside a stone ring with a layered flame.',
        'colors': {'rock': '#7f8488', 'log': '#6b4a2f', 'flame': '#e8863b', 'flame2': '#f4c34a'},
    },
    {
        'slug': 'house', 'name': 'House', 'theme': 'town', 'build': build_house,
        'tags': ['building', 'village'], 'description': 'Compact gabled cottage with lit windows and a chimney.',
        'colors': {'wall': '#d9c9a8', 'roof': '#b25a3f', 'door': '#5b3a25', 'glass': '#8fc7d8', 'brick': '#8d6b5a'},
    },
    {
        'slug': 'car', 'name': 'Car', 'theme': 'town', 'build': build_car,
        'tags': ['vehicle', 'street'], 'description': 'Boxy low-poly car with dark tyres and twin headlights.',
        'colors': {'paint': '#c25b4a', 'paint2': '#a2483b', 'glass': '#9fd6e8', 'tyre': '#2c2f33', 'light': '#f2d98a'},
    },
    {
        'slug': 'streetlamp', 'name': 'Street lamp', 'theme': 'town', 'build': build_lamp,
        'tags': ['light', 'street'], 'description': 'Iron street lamp with a warm emissive head.',
        'colors': {'iron': '#4b5058', 'lamp': '#f2d270'},
    },
    {
        'slug': 'bench', 'name': 'Bench', 'theme': 'town', 'build': build_bench,
        'tags': ['street', 'park'], 'description': 'Wooden bench with iron legs for parks and sidewalks.',
        'colors': {'wood': '#a8794a', 'iron': '#4b5058'},
    },
]


def build_one(spec):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    seed = sum(ord(c) for c in spec['slug'])
    mats = {}
    for key, col in spec['colors'].items():
        mats[key] = make_texture('%s-%s' % (spec['slug'], key), col, seed + len(key))

    spec['build'](mats)
    uv_unwrap()

    blend_path = os.path.join(BLEND_DIR, spec['slug'] + '.blend')
    glb_path = os.path.join(GLB_DIR, spec['slug'] + '.glb')

    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format='GLB',
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_texcoords=True,
        export_normals=True,
        export_materials='EXPORT',
        export_image_format='AUTO',
    )
    size = os.path.getsize(glb_path)
    print('built %s  (%d bytes)' % (spec['slug'], size))
    return size


def main():
    entries = []
    for spec in PROPS:
        size = build_one(spec)
        entries.append({
            'id': spec['slug'],
            'name': spec['name'],
            'theme': spec['theme'],
            'tags': spec['tags'],
            'description': spec['description'],
            'colors': spec['colors'],
            'glb': '3d/glb/%s.glb' % spec['slug'],
            'blend': '3d/blender/%s.blend' % spec['slug'],
            'bytes': size,
        })
    with open(os.path.join(ROOT, '3d', 'props.json'), 'w', encoding='utf-8') as f:
        json.dump(entries, f, indent=2)
    print('wrote 3d/props.json (%d props)' % len(entries))


main()
