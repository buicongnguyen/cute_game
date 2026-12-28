"""The Delvers' Vault kit -> public/assets/models/dungeon.glb, a manifest, a preview and 256px bag icons.

Run: blender -b --factory-startup --python art/blender/kit/build_dungeon.py              (model, manifest, preview)
     blender -b --factory-startup --python art/blender/kit/build_dungeon.py -- --icons  (webp icons from the glb)

One top-level node per piece, origin at its ground centre, front facing -Y (glTF +Z), metres:
  dg_floor, dg_wall, dg_portal       the round arena (radius 23, wall at 24-26) and its portal
  dg_dress_<stage>                   per-stage props around the rim (grotto, belfry, coral, forge, observatory)
  dg_lobby, dg_keeper                the glowing circle by the south gate and Vault Keeper Wren
  item_dg_seal                       the Rune Seal (icon only)
Runtime recolours by material name: 'Vault floor', 'Vault inlay', 'Vault glow', 'Vault stone' (per stage).
Everything is original: shapes, colours and names are this project's own.
"""
import bpy, math, os, sys, json
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import style
R = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OUT = os.path.join(R, 'public', 'assets', 'models', 'dungeon.glb')
ICONS = os.path.join(R, 'public', 'assets', 'icons', 'items')
TAU = math.tau
INK = '#2a2236'


class P:
    """A part list with toy primitives; materials are cached by colour."""
    def __init__(self, tag):
        self.tag, self.parts, self.cache = tag, [], {}

    def m(self, c, glow=0.0, name=None):
        if not isinstance(c, str):
            return c
        key = name or 'DG %s %s%s' % (self.tag, c, ' glow' if glow else '')
        if key not in self.cache:
            self.cache[key] = style.mat(key, c, rough=.45, emit=c if glow else None, emit_strength=glow)
        return self.cache[key]

    def ball(self, p, s, c, sub=1, rot=(0, 0, 0), glow=0.0):
        s = s if isinstance(s, (tuple, list)) else (s, s, s)
        o = style.ico('b', 1, p, self.m(c, glow), subdiv=sub, scale=s, rot=rot)
        self.parts.append(o)
        return o

    def rod(self, a, b, r, c, r2=None, verts=8, glow=0.0):
        a, b = Vector(a), Vector(b)
        v = b - a
        o = style.cyl('r', r, v.length, (a + b) * .5, self.m(c, glow), verts=verts, bev=0, radius_top=r2 if r2 is not None else r)
        o.rotation_euler = v.to_track_quat('Z', 'Y').to_euler()
        self.parts.append(o)
        return o

    def cyl(self, p, r, h, c, r2=None, verts=12, glow=0.0, bev=0.0):
        o = style.cyl('c', r, h, (p[0], p[1], p[2] + h / 2), self.m(c, glow), verts=verts, bev=bev, radius_top=r2)
        self.parts.append(o)
        return o

    def cone(self, p, r, h, c, rot=(0, 0, 0), verts=8, glow=0.0):
        o = style.cone('k', r, h, p, self.m(c, glow), verts=verts, rot=rot)
        self.parts.append(o)
        return o

    def box(self, p, size, c, rot=(0, 0, 0), bev=.03, glow=0.0):
        o = style.box('x', size, p, self.m(c, glow), bev=bev, seg=1, rot=rot)
        self.parts.append(o)
        return o

    def torus(self, p, R_, r, c, rot=(0, 0, 0), segs=24, minor=6, glow=0.0):
        o = style.torus('t', R_, r, p, self.m(c, glow), major_segs=segs, minor_segs=minor, rot=rot)
        self.parts.append(o)
        return o

    def eye(self, x, y, z, r=.1, look=0.0):
        self.ball((x, y, z), (r, r * .6, r * 1.1), '#fffaf0')
        self.ball((x + look * r * .2, y - r * .5, z - r * .05), (r * .62, r * .3, r * .72), INK)
        self.ball((x - r * .22, y - r * .78, z + r * .3), (r * .2,) * 3, '#ffffff')

    def eyes(self, y, z, dx, r=.1):
        for s in (-1, 1):
            self.eye(s * dx, y, z, r)

    def cheeks(self, y, z, dx, r=.07, c='#ff8fb0'):
        for s in (-1, 1):
            self.ball((s * dx, y, z), (r, r * .4, r * .7), c)

    def smile(self, y, z, w=.08):
        self.torus((0, y, z), w, w * .22, INK, rot=(math.radians(90), 0, 0), segs=12, minor=4)


# ------------------------------------------------------------------ companions: the guardians, small (the guardians themselves: creatures_vault.py)
def floor():
    p = P('floor')
    stone, inlay, glow = style.mat('Vault floor', '#3f7f86', rough=.8), style.mat('Vault inlay', '#59a8b0', rough=.6), style.mat('Vault glow', '#7fe7ff', rough=.3, emit='#7fe7ff', emit_strength=.55)
    tile = style.mat('Vault tile', '#356c72', rough=.85)
    o = style.cyl('f', 26.5, .5, (0, 0, -.25), stone, verts=48, bev=0)
    p.parts.append(o)
    for r in (5.5, 13.5, 21.5):
        p.torus((0, 0, .01), r, .1, glow if r == 13.5 else inlay, segs=48, minor=4)
    # Flagstones: a few slightly darker slabs scattered over the floor, so it reads as worn stone, not paint.
    import random
    rnd = random.Random(7)
    for i in range(110):
        a, d = rnd.random() * TAU, 3.2 + math.sqrt(rnd.random()) * 20.5
        if abs(d - 13.5) < .7 or abs(d - 5.5) < .7 or abs(d - 21.5) < .7:
            continue
        w = .7 + rnd.random() * .7
        p.box((math.cos(a) * d, math.sin(a) * d, .0), (w, w * (.7 + rnd.random() * .5), .05), tile, rot=(0, 0, rnd.random() * 3), bev=0)
    for i in range(8):
        a = i * TAU / 8
        p.box((math.cos(a) * 9.5, math.sin(a) * 9.5, .0), (8, .22, .06), inlay, rot=(0, 0, a), bev=0)
        p.box((math.cos(a + TAU / 16) * 17.5, math.sin(a + TAU / 16) * 17.5, .01), (.9, .9, .06), glow, rot=(0, 0, a + .785), bev=0)
    p.cyl((0, 0, -.02), 2.8, .06, inlay, verts=24)
    return p.parts


def wall():
    p = P('wall')
    stone, dark, glow = style.mat('Vault stone', '#6b6a86', rough=.85), style.mat('Vault stone dark', '#45445c', rough=.9), style.mat('Vault glow', '#7fe7ff')
    for i in range(24):
        a = i * TAU / 24
        x, y = math.cos(a) * 25.2, math.sin(a) * 25.2
        p.box((x, y, 1.6), (1.1, 1.1, 3.2), stone, rot=(0, 0, a), bev=.08)
        p.box((x, y, 3.3), (1.4, 1.4, .3), dark, rot=(0, 0, a), bev=.05)
        p.ball((x, y, 3.65), .26, glow, sub=1)
        b = a + TAU / 48
        p.box((math.cos(b) * 25.3, math.sin(b) * 25.3, .7), (5.6, .8, 1.4), dark, rot=(0, 0, b + math.pi / 2), bev=.06)
    return p.parts


def portal():
    p = P('portal')
    stone, glow = style.mat('Vault stone', '#6b6a86'), style.mat('Portal glow', '#b48cff', rough=.2, emit='#b48cff', emit_strength=2.2)
    p.cyl((0, 0, 0), 2.1, .25, stone, verts=20)
    p.torus((0, 0, 2.15), 1.75, .26, stone, rot=(math.radians(90), 0, 0), segs=28, minor=6)
    p.ball((0, 0, 2.15), (1.55, .08, 1.55), glow, sub=2)
    for s in (-1, 1):
        p.box((s * 1.9, 0, .9), (.5, .5, 1.8), stone, bev=.06)
        p.ball((s * 1.9, 0, 1.95), .2, glow)
    p.ball((0, 0, 4.0), .22, glow)
    return p.parts


def lobby():
    p = P('lobby')
    stone, glow = style.mat('Lobby stone', '#a99fc6', rough=.8), style.mat('Lobby glow', '#9be7ff', rough=.3, emit='#9be7ff', emit_strength=1.4)
    p.torus((0, 0, .03), 4.2, .12, glow, segs=48, minor=4)
    p.torus((0, 0, .02), 3.3, .06, glow, segs=40, minor=3)
    for i in range(6):
        a = i * TAU / 6
        x, y = math.cos(a) * 4.6, math.sin(a) * 4.6
        p.box((x, y, .45), (.42, .3, .9), stone, rot=(0, 0, a), bev=.06)
        p.ball((x, y, .98), .1, glow)
    for i in range(12):
        a = i * TAU / 12 + .26
        p.box((math.cos(a) * 3.75, math.sin(a) * 3.75, .02), (.35, .12, .04), glow, rot=(0, 0, a + math.pi / 2), bev=0)
    return p.parts


def keeper():  # Vault Keeper Wren: a small, round old explorer in a big hat with a lantern
    p = P('keeper')
    p.cyl((0, 0, 0), .5, 1.0, '#5a6fb0', r2=.32, verts=14)
    p.ball((0, 0, 1.15), .3, '#ffd9b8', sub=2)
    p.eyes(-.25, 1.18, .1, .06)
    p.cheeks(-.27, 1.08, .17, .05)
    p.ball((0, .05, 1.0), (.26, .22, .14), '#f4f0ea')
    p.cyl((0, 0, 1.33), .55, .06, '#7a4a8a', verts=16)
    p.cyl((0, 0, 1.38), .26, .45, '#7a4a8a', r2=.08, verts=12)
    p.ball((.0, .1, 1.82), .07, '#ffd23f', glow=1)
    p.rod((.42, -.1, .4), (.5, -.15, 1.55), .035, '#8a5a3c')
    p.cyl((.5, -.15, 1.55), .12, .22, '#ffd23f', verts=8, glow=1.5)
    p.ball((-.42, -.05, .75), .1, '#ffd9b8')
    p.ball((.38, -.1, .8), .1, '#ffd9b8')
    p.box((-.3, .3, .55), (.3, .2, .4), '#c77a3a', bev=.04)
    return p.parts


def dressing(stage):
    """Props around the rim for one room, inside the wall (radius 19-22.5), clear of the portal."""
    p = P('dress ' + stage)
    spots = [(i * TAU / 14 + .2, 20.2 + (i % 3) * .9) for i in range(14)]
    for i, (a, r) in enumerate(spots):
        x, y = math.cos(a) * r, math.sin(a) * r
        if stage == 'grotto':
            h = .7 + (i % 3) * .45
            p.cyl((x, y, 0), .12 + h * .05, h, '#fff1d6', verts=8)
            p.ball((x, y, h), (.5 + h * .18, .5 + h * .18, .32 + h * .12), ['#7fe7ff', '#b48cff', '#ffd86b'][i % 3], sub=2, glow=.35)
            p.ball((x, y, h + .2 + h * .05), (.12, .12, .08), '#ffffff', glow=.6)
        elif stage == 'belfry':
            p.box((x, y, 1.0), (.25, .25, 2.0), '#8a6a4a', bev=.03)
            p.box((x, y, 2.05), (1.0, .25, .2), '#8a6a4a', rot=(0, 0, a), bev=.03)
            p.cyl((x, y, 1.25), .35, .6, '#ffd23f', r2=.14, verts=12, glow=.25)
        elif stage == 'coral':
            for j in range(3):
                b = a + j * 2.1
                p.rod((x, y, 0), (x + math.cos(b) * .5, y + math.sin(b) * .5, 1.0 + j * .35), .12, ['#ff7ab8', '#ff9a5a', '#7fe0ff'][(i + j) % 3], r2=.07)
            p.ball((x, y, .2), (.6, .6, .25), '#e8d6b0')
        elif stage == 'forge':
            if i % 2:
                p.box((x, y, .3), (.9, .5, .6), '#3a3440', rot=(0, 0, a), bev=.05)
                p.box((x, y, .7), (1.2, .55, .2), '#4e4352', rot=(0, 0, a), bev=.04)
            else:
                p.cyl((x, y, 0), .45, .8, '#4e4352', r2=.55, verts=10)
                p.ball((x, y, .9), (.4, .4, .3), '#ff8a2b', sub=2, glow=.9)
        else:
            if i % 2:
                p.cyl((x, y, 0), .3, .5, '#4a4f80', verts=10)
                p.rod((x, y, .5), (x + math.cos(a) * .9, y + math.sin(a) * .9, 2.0), .14, '#cfd7ff', r2=.2)
            else:
                p.ball((x, y, .9), (.3, .3, .7), '#b48cff', sub=2, glow=.45)
                p.cone((x, y, 1.6), .18, .5, '#fff6a8', glow=.6)
    return p.parts


def seal():
    p = P('seal')
    p.cyl((0, 0, 0), .5, .18, '#d8a24a', verts=20, bev=.03)
    p.torus((0, 0, .18), .4, .05, '#fff1b0', segs=20, minor=4)
    p.cone((0, 0, .26), .18, .16, '#9b6bff', verts=6, glow=.6)
    p.cyl((0, 0, .18), .12, .55, '#8a5a3c', verts=10)
    p.ball((0, 0, .8), .18, '#d8a24a')
    return p.parts


# ------------------------------------------------------------------ build
def empty(name):
    o = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(o)
    return o


def measure(objs):
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
    return [[round(min(p[i] for p in pts), 3) for i in range(3)], [round(max(p[i] for p in pts), 3) for i in range(3)]]


def finish(name, parts, budget, fit=None):
    """Joins parts into '<name>_body' under an empty '<name>'; optional fit=(height) rescales to that height."""
    body = style.join(parts, name + '_body')
    if fit:
        zs = [v.co.z for v in body.data.vertices]
        k = fit / (max(zs) - min(zs))
        z0 = min(zs)
        for v in body.data.vertices:
            v.co = (v.co.x * k, v.co.y * k, (v.co.z - z0) * k)
    tris = style.triangles(body)
    assert tris <= budget, (name, tris, budget)
    root = empty(name)
    body.parent = root
    return root, body, tris


def main():
    style.reset_scene()
    roots, manifest = [], {}

    def add(name, parts, budget, fit=None):
        root, body, tris = finish(name, parts, budget, fit)
        roots.append(root)
        manifest[name] = {'triangles': tris, 'bounds': measure([body])}
        return root
    add('dg_floor', floor(), 4000)
    add('dg_wall', wall(), 7000)
    add('dg_portal', portal(), 2500)
    add('dg_lobby', lobby(), 2500)
    add('dg_keeper', keeper(), 2500)
    for stage in ('grotto', 'belfry', 'coral', 'forge', 'observatory'):
        add('dg_dress_' + stage, dressing(stage), 5000)
    add('item_dg_seal', seal(), 1200)
    objs = [o for r in roots for o in [r] + list(r.children_recursive)]
    size = style.export_glb(objs, OUT)
    assert size < 2500000, size
    mp = os.path.join(R, 'art', 'generated', 'kit', 'dungeon-manifest.json')
    os.makedirs(os.path.dirname(mp), exist_ok=True)
    open(mp, 'w').write(json.dumps(manifest, indent=2))
    # Preview: portal and keeper on a vault floor.
    import preview as pres
    pres.stage((1800, 1100), ground='#3c4a5e')
    for o in roots:
        o.hide_render = True
        for c in o.children_recursive:
            c.hide_render = True
    show = [r for r in roots if r.name in ('dg_portal', 'dg_keeper')]
    x = -8.0
    for r in show:
        r.hide_render = False
        for c in r.children_recursive:
            c.hide_render = False
        r.location = (x, 0, 0)
        x += 4.2 if r.name == 'dg_portal' else 1.8
    pres.camera(26, 12, (-1.5, 0, 1.2), 17, distance=60)
    pp = os.path.join(R, 'art', 'previews', 'kit', 'dungeon.webp')
    os.makedirs(os.path.dirname(pp), exist_ok=True)
    style.render(pp)
    print('DUNGEON_OK', size, json.dumps({k: v['triangles'] for k, v in manifest.items()}))


def icons():
    import build_items
    style.reset_scene()
    style.import_glb(OUT)
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    style.studio(size=(256, 256), transparent=True)
    build_items._eevee(48)
    scene = bpy.context.scene
    scene.view_settings.exposure = -.15
    scene.render.filter_size = 1.2
    scene.render.image_settings.file_format = 'WEBP'
    scene.render.image_settings.color_mode = 'RGBA'
    next(n for n in scene.world.node_tree.nodes if n.type == 'BACKGROUND').inputs['Strength'].default_value = .6
    for o in bpy.data.objects:
        if o.type == 'LIGHT':
            o.data.angle = math.radians(22)
    os.makedirs(ICONS, exist_ok=True)
    for node, iid in [('item_dg_seal', 'dg_seal')]:
        root = bpy.data.objects[node]
        parts = [o for o in root.children_recursive if o.type == 'MESH']
        for o in meshes:
            o.hide_render = o not in parts
        tmp = []
        for o in parts:
            c = o.copy()
            c.data = o.data.copy()
            bpy.context.collection.objects.link(c)
            c.parent = None
            c.matrix_world = o.matrix_world.copy()
            c.hide_render = False
            tmp.append(c)
        bpy.context.view_layer.update()
        joined = style.join(tmp, 'tmpjoin')
        cam = build_items.icon_camera(joined, elevation=30, yaw=22, margin=1.14)
        bpy.ops.render.render(write_still=False)
        res = bpy.data.images['Render Result']
        dest = os.path.join(ICONS, iid + '.webp')
        for q in (88, 82, 76, 70, 64):
            scene.render.image_settings.quality = q
            res.save_render(dest, scene=scene)
            if os.path.getsize(dest) <= 30000:
                break
        bpy.data.objects.remove(cam, do_unlink=True)
        bpy.data.objects.remove(joined, do_unlink=True)
        print('ICON', iid, os.path.getsize(dest))
    print('DUNGEON_ICONS_OK')


if __name__ == '__main__':
    icons() if '--icons' in sys.argv else main()
