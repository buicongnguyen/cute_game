"""Zoo Garden ember kit: the stone hand that holds the village's fire, its coal, and the feast.

A friendly cupped stone hand rising out of the green, open to the south so the game camera looks into the palm; the
coal it holds (cold and lit, same origin as the hand); an acorn keepsake lamp for each friend brought home, with its
glow as a node of its own; and the feast: soup pot, honey cake, long table and bench. All designs are original.
See CONTRACT.md, "Ember kit".

    blender -b --factory-startup --python art/blender/kit/build_ember.py -- [--install] [--render]
    npm run art:compress

Helpers and the build steps come from build_places_west.py. Deterministic; fails when a piece breaks its row below.
"""
import math
import os
import random
import sys

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import build_places_west as P  # noqa: E402
import build_wilds as W  # noqa: E402
from build_places_west import board, kite, pebble, peg, put, view  # noqa: E402
from build_wilds import Geo, M, Piece, RAD, TAU, UP, bez, canopy, disc, facing, lathe, ngon, sweep, xf  # noqa: E402
from style import reset_scene  # noqa: E402

GLB_NAME = 'ember.glb'
TRIS_TOTAL = 6000
CONTRACT = {
    'stone_hand': dict(tris=1700, h=(1.9, 2.6), half=(2.2, 2.2)),
    'hand_coal_cold': dict(tris=260, h=(0.7, 1.4), half=(0.95, 0.95), floats=True),
    'hand_coal_lit': dict(tris=460, h=(1.3, 2.3), half=(0.95, 0.95), floats=True),
    'lamp_friend': dict(tris=420, h=(1.5, 1.7), half=(0.5, 0.5)),
    'lamp_friend_glow': dict(tris=100, h=(1.1, 1.5), half=(0.3, 0.3), floats=True),
    'soup_pot': dict(tris=420, h=(0.4, 0.75), half=(0.45, 0.4)),
    'honey_cake': dict(tris=420, h=(0.25, 0.5), half=(0.3, 0.3)),
    'feast_table': dict(tris=1500, h=(0.8, 1.35), half=(2.6, 0.8)),
    'feast_bench': dict(tris=200, h=(0.35, 0.5), half=(1.3, 0.35)),
}
PALM = (0.0, -0.12)   # centre of the bowl
BOWL = 0.5            # height of the bowl's floor, where the coal rests


def materials():
    """Names shared with scenery.glb, wilds.glb and places-west.glb keep those files' exact definitions."""
    return dict(
        leaf_a=M('Leaf A', '#2FB33D', 0.55), leaf_b=M('Leaf B', '#62CE3C', 0.5), post=M('Fence post', '#A5602F', 0.65),
        rail=M('Fence rail', '#E39C55', 0.6), log_end=M('Log end', '#F0B46E', 0.6), cap=M('Mushroom cap', '#F2303A', 0.4),
        cream=M('Mushroom spots', '#FFF7EA', 0.5), glow=M('Lamp glow', '#FFB838', 0.3, emit='#FF8420', strength=0.7),
        flame=M('Campfire flame', '#FF7A14', 0.4, emit='#FF5A08', strength=1.4),
        # New here.
        stone=M('Hand stone', '#B697C2', 0.7), shade=M('Hand stone dark', '#6D4B80', 0.7), gold=M('Hand gold', '#FFC02E', 0.35),
        coal=M('Coal', '#3A2A48', 0.6), pot=M('Soup pot', '#3E4C8C', 0.45), soup=M('Soup', '#FF8A1E', 0.4),
        honey=M('Honey', '#FFB21A', 0.3), cake=M('Cake', '#C97B38', 0.6),
    )


# ---------------------------------------------------------------------- hand
def finger(p, m, base, out, reach, height, r, curl):
    """A chunky finger: three stone segments with dark joints, leaning outward and curling back at the tip."""
    b, o = Vector(base), Vector((out[0], out[1], 0)).normalized()
    pts = [b, b + o * reach * 0.75 + UP * height * 0.3, b + o * reach + UP * height * 0.62, b + o * (reach - curl * 0.55) + UP * height * 0.88,
           b + o * (reach - curl) + UP * height]
    path = bez([pts[0], pts[1] + o * 0.12, pts[2] + UP * height * 0.22 + o * 0.12, pts[4]], 13)
    #           base        joint             joint                 round tip
    widths = [1.0, 1.0, 1.02, 1.0, 0.87, 1.0, 1.0, 0.97, 0.83, 0.97, 0.9, 0.62, 0.0]
    p.add(sweep(path, [r * w for w in widths], sides=8, ang0=RAD(22.5)), m['stone'])
    for s in (4, 8):  # a dark band sunk in each joint
        d = (path[s + 1] - path[s - 1]).normalized()
        p.add(sweep([path[s] - d * 0.05, path[s] + d * 0.05], r * 0.99, sides=8, ang0=RAD(22.5)), m['shade'])
    return path, o


def crack(p, m, pts, width):
    """A tapering gold vein lying on the surface: pts are (position, normal)."""
    verts, faces = [], []
    n = len(pts)
    for i, (at, nrm) in enumerate(pts):
        at, nrm = Vector(at), Vector(nrm).normalized()
        ahead = Vector(pts[min(i + 1, n - 1)][0]) - Vector(pts[max(i - 1, 0)][0])
        side = nrm.cross(ahead).normalized() * width * (0.25 if i in (0, n - 1) else 1.0)
        verts += [at + nrm * 0.02 - side, at + nrm * 0.02 + side]
    for i in range(n - 1):
        faces.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
    p.add(Geo(verts, faces).orient(lambda c: Vector(pts[0][1])), m['gold'])


def build_stone_hand(m):
    """Right hand, palm up: the heel faces south and stays low, four fingers rise along the north, the thumb east."""
    p = Piece('stone_hand')
    cx, cy = PALM

    def shape(th, i):
        s = math.sin(th)
        # Rings 2 to 4 are the rim: low at the heel (south), higher under the fingers.
        return (1 + 0.06 * math.cos(4 * th), (0.13 * s if i in (2, 3, 4) else 0.0))
    p.add(lathe([(1.02, 0.0), (1.12, 0.35), (1.27, 0.66), (1.2, 0.84), (1.02, 0.86)], 20, mod=shape), m['stone'], xf((cx, cy, 0)))
    p.add(lathe([(0.0, BOWL), (0.62, BOWL + 0.03), (1.02, 0.86)], 20, mod=lambda th, i: (1 + 0.06 * math.cos(4 * th), 0.13 * math.sin(th) if i == 2 else 0)).orient(
        lambda c: Vector((-c.x, -c.y, 1.5))), m['shade'], xf((cx, cy, 0)))
    # Heel pads, the soft cushions of a palm.
    pads = [dict(c=Vector((x, y, z)), r=r, segs=10, lats=(-25, 15, 52), m=m['stone'], phase=0.2) for x, y, z, r in (
        (-0.66, -0.9, 0.55, (0.6, 0.42, 0.34)), (0.72, -0.82, 0.58, (0.6, 0.46, 0.38)))]
    canopy(p, pads, wobble=0.03, seed=3)
    tips = []
    for deg, reach, height, r, curl in ((143, 0.5, 1.2, 0.29, 0.2), (112, 0.48, 1.55, 0.33, 0.22), (77, 0.48, 1.68, 0.34, 0.22),
                                        (43, 0.52, 1.5, 0.33, 0.22)):
        a = RAD(deg)
        d = Vector((math.cos(a), math.sin(a), 0))
        tips.append(finger(p, m, Vector((cx, cy, 0.4)) + d * 1.06, d, reach, height + 0.22, r, curl))
    a = RAD(-12)
    d = Vector((math.cos(a), math.sin(a), 0))
    tips.append(finger(p, m, Vector((cx, cy, 0.38)) + d * 1.02, Vector((1, 0.12, 0)), 0.6, 1.12, 0.36, 0.12))
    # Gold veins: over the heel, and up the inner side of two fingers.
    crack(p, m, [((-0.12, -1.24, 0.06), (0, -1, 0)), ((0.1, -1.32, 0.34), (0, -1, -0.2)), ((-0.08, -1.49, 0.53), (0, -1, 0)),
                 ((0.07, -1.41, 0.71), (0, -1, 0.7)), ((-0.03, -1.2, 0.77), (0, -0.2, 1))], 0.08)
    for (path, o), r in ((tips[1], 0.33), (tips[3], 0.33), (tips[2], 0.34)):
        veins = []
        for k, i in enumerate((5, 6, 7, 9, 10)):
            t = (path[i + 1] - path[i - 1]).normalized()
            inner = (-o - t * (-o).dot(t)).normalized()
            across = t.cross(inner) * (0.07 if k % 2 else -0.07)
            veins.append((path[i] + inner * r * 0.95 + across, inner))
        crack(p, m, veins, 0.062)
    # Moss on the knuckles and rim, stones where the hand breaks the ground.
    moss = [dict(c=Vector(c), r=r, segs=8, lats=(-15, 35), m=m[k], phase=0.3) for c, r, k in (
        ((-1.13, 0.1, 0.92), (0.3, 0.34, 0.16), 'leaf_a'), ((-0.95, -0.95, 0.78), (0.34, 0.24, 0.14), 'leaf_b'),
        ((1.2, -0.85, 0.7), (0.3, 0.24, 0.16), 'leaf_a'))]
    canopy(p, moss, wobble=0.06, seed=8)
    rng = random.Random(4)
    for k, deg in enumerate((-152, -112, -62, -28, 172)):
        a = RAD(deg)
        rr = 1.3 + 0.1 * (k % 2)
        p.add(pebble(0.24 + 0.07 * ((k * 2) % 3) / 2, 0.75, seed=k + 5), m['stone' if k % 3 else 'shade'],
              xf((cx + rr * math.cos(a), cy + rr * math.sin(a), 0), (0, 0, rng.uniform(0, 3))))
    for x, y, yaw in ((-1.6, -0.62, 0.3), (1.52, -0.95, 1.2), (0.55, -1.62, 2.0)):
        for j in range(3):
            p.add(kite(0.34, 0.17, 0.15), m['leaf_b'], W.leaf_frame((x, y, 0), yaw + TAU * j / 3, RAD(52)), smooth=False)
    return p.build(sharp=80)


def lumps(p, material_of, seed):
    """A heap of round coals in the palm."""
    rng = random.Random(seed)
    cx, cy = PALM
    spots = [(0, 0, 0.4, 0.06)] + [(0.36 * math.cos(TAU * k / 6 + 0.4), 0.36 * math.sin(TAU * k / 6 + 0.4), 0.27, 0.0) for k in range(6)]
    for k, (x, y, r, dz) in enumerate(spots):
        p.add(pebble(r, 1.0, seed=seed + k, segs=7 if k == 0 else 6), material_of(k), xf((cx + x, cy + y, BOWL + dz - 0.03), (0, 0, rng.uniform(0, 3))))


def build_hand_coal_cold(m):
    p = Piece('hand_coal_cold')
    lumps(p, lambda k: m['coal'], 30)
    return p.build(sharp=50)


def build_hand_coal_lit(m):
    """The same heap glowing, with a crown of flames."""
    p = Piece('hand_coal_lit')
    lumps(p, lambda k: m['glow' if k % 2 == 0 else 'flame'], 30)
    cx, cy = PALM
    for x, y, h, r, key, lean in ((0.02, 0.12, 1.42, 0.27, 'flame', 0.14), (-0.3, 0.06, 0.95, 0.19, 'flame', -0.16), (0.31, 0.04, 1.05, 0.19, 'flame', 0.18),
                                  (0.0, -0.14, 1.0, 0.2, 'glow', -0.1), (0.19, -0.16, 0.72, 0.13, 'glow', 0.1), (-0.2, -0.15, 0.66, 0.12, 'glow', -0.08)):
        z, top = BOWL + 0.2, BOWL + 0.2 + h
        path = [(cx + x, cy + y, z), (cx + x, cy + y, z + h * 0.28), (cx + x + lean * 0.35, cy + y, z + h * 0.62), (cx + x + lean, cy + y, top)]
        p.add(sweep(path, [r * 0.7, r, r * 0.55, 0], sides=6), m[key])
    return p.build(sharp=80)


# ---------------------------------------------------------------------- lamp
def build_lamp_friend(m):
    """An acorn lamp on a twig: a leafy cup holds the glass (lamp_friend_glow), the acorn's cap is its roof."""
    p = Piece('lamp_friend')
    p.add(lathe([(0.36, 0.0), (0.34, 0.07), (0.2, 0.12), (0, 0.13)], 10), m['stone'])
    p.add(sweep(bez([(0, 0, 0.08), (0.14, 0, 0.45), (-0.12, 0, 0.7), (0, 0, 1.02)], 7), [0.1, 0.075, 0.065, 0.06, 0.06, 0.065, 0.1], sides=7), m['post'])
    for k in range(5):
        a = TAU * k / 5 - math.pi / 2
        p.add(kite(0.34, 0.24, 0.12), m['leaf_b'], W.leaf_frame((0.05 * math.cos(a), 0.05 * math.sin(a), 1.0), a, RAD(24)), smooth=False)
    p.add(lathe([(0.24, 1.36), (0.3, 1.38), (0.27, 1.47), (0.13, 1.56), (0.04, 1.57), (0.03, 1.65), (0, 1.66)], 10), m['post'])
    # A small heart tag hanging from the stem.
    for s in (-1, 1):
        p.add(disc(ngon(6, 0.055), 0.03), m['cap'], facing((0.045 * s + 0.02, -0.13, 0.66), (0, -1, 0.35)))
    p.add(Geo([(-0.075, -0.13, 0.65), (0.02, -0.135, 0.53), (0.115, -0.13, 0.65), (0.02, -0.165, 0.66)], [(0, 1, 3), (1, 2, 3)]).orient(lambda c: Vector((0, -1, 0))), m['cap'])
    return p.build(sharp=60)


def build_lamp_friend_glow(m):
    p = Piece('lamp_friend_glow')
    p.add(lathe([(0.0, 0.98), (0.17, 1.03), (0.3, 1.18), (0.25, 1.38)], 10), m['glow'])
    return p.build()


# --------------------------------------------------------------------- feast
def pot(p, m, at, s=1.0, ladle=True):
    f = xf(at, scale=s)
    p.add(lathe([(0.2, 0.0), (0.31, 0.12), (0.33, 0.28), (0.29, 0.4), (0.34, 0.42), (0.34, 0.47), (0.27, 0.46)], 10), m['pot'], f)
    p.add(disc(ngon(10, 0.28), 0.02), m['soup'], f @ xf((0, 0, 0.43)))
    for e in (-1, 1):
        p.add(sweep([(0.31 * e, -0.09, 0.34), (0.42 * e, -0.06, 0.36), (0.42 * e, 0.06, 0.36), (0.31 * e, 0.09, 0.34)], 0.03, sides=5), m['pot'], f)
    for x, y, key in ((-0.1, -0.08, 'leaf_b'), (0.07, 0.05, 'cap'), (0.02, -0.15, 'cream'), (-0.06, 0.12, 'leaf_b')):
        p.add(pebble(0.05, 0.8, seed=2, segs=5), m[key], f @ xf((x, y, 0.435)))
    if ladle:
        p.add(sweep([(0.1, 0.02, 0.44), (0.28, 0.1, 0.72)], 0.025, sides=5), m['rail'], f)


def build_soup_pot(m):
    p = Piece('soup_pot')
    pot(p, m, (0, 0, 0))
    return p.build(sharp=60)


def cake(p, m, at, s=1.0):
    """Two sponge layers under dripping honey, with berries and a leaf, on a cream plate."""
    f = xf(at, scale=s)
    p.add(lathe([(0.17, 0), (0.28, 0.035), (0.0, 0.03)], 12), m['cream'], f)
    p.add(lathe([(0.21, 0.03), (0.215, 0.13)], 12), m['cake'], f)
    p.add(lathe([(0.225, 0.12), (0.225, 0.155)], 12), m['cream'], f)
    p.add(lathe([(0.21, 0.15), (0.205, 0.25)], 12), m['cake'], f)
    p.add(lathe([(0.228, 0.21), (0.222, 0.265), (0.17, 0.29), (0, 0.295)], 12, mod=lambda th, i: (1, -0.055 if i == 0 and round(th / TAU * 12) % 3 else 0)), m['honey'], f)
    for k in range(4):
        a = TAU * k / 4 + 0.5
        p.add(lathe([(0.045, 0.0), (0.04, 0.045), (0, 0.07)], 6), m['cap'], f @ xf((0.12 * math.cos(a), 0.12 * math.sin(a), 0.285)))
    for a in (0.3, 2.6):
        p.add(kite(0.13, 0.08, 0.2), m['leaf_b'], f @ W.leaf_frame((0, 0, 0.295), a, RAD(35)), smooth=False)


def build_honey_cake(m):
    p = Piece('honey_cake')
    cake(p, m, (0, 0, 0))
    return p.build(sharp=60)


TOP = 0.62


def build_feast_table(m):
    """A long low table of three planks on two trestles: runner, soup, cake, bread, fruit, bowls and two acorn lights."""
    p = Piece('feast_table')
    for k, key in enumerate(('rail', 'log_end', 'rail')):
        y = (k - 1) * 0.47
        p.add(board((5.0, 0.455, 0.09), 0.03), m[key], xf((0, y, TOP - 0.09)), smooth=False)
    p.add(Geo([(-2.45, -0.68, TOP - 0.08), (2.45, -0.68, TOP - 0.08), (2.45, 0.68, TOP - 0.08), (-2.45, 0.68, TOP - 0.08)], [(3, 2, 1, 0)]), m['post'])
    for x in (-1.9, 0, 1.9):
        for s in (-1, 1):
            p.add(sweep([(x, 0.6 * s, 0), (x, 0.4 * s, TOP - 0.08)], [0.1, 0.085], sides=6), m['post'], floor=0)
    # A red runner with cream ends hanging over both short sides.
    zs = TOP + 0.012
    for x0, x1, key in ((-2.3, 2.3, 'cap'), (-2.52, -2.3, 'cream'), (2.3, 2.52, 'cream')):
        p.add(Geo([(x0, -0.24, zs), (x1, -0.24, zs), (x1, 0.24, zs), (x0, 0.24, zs)], [(0, 1, 2, 3)]), m[key], smooth=False)
    for e in (-1, 1):
        p.add(Geo([(e * 2.53, -0.24, zs), (e * 2.53, 0.24, zs), (e * 2.55, 0.0, TOP - 0.32)], [(0, 1, 2)]).orient(lambda c, e=e: Vector((e, 0, 0))), m['cream'], smooth=False)
    pot(p, m, (0, 0.02, TOP), 0.95)
    cake(p, m, (-1.15, 0.05, TOP), 1.35)
    # Bread: a plump loaf with pale cuts.
    f = xf((1.12, 0.12, TOP + 0.02), (0, 0, 0.25))
    p.add(sweep([(-0.36, 0, 0.08), (-0.28, 0, 0.1), (0, 0, 0.12), (0.28, 0, 0.1), (0.36, 0, 0.08)], [0, 0.13, 0.17, 0.13, 0], sides=8), m['cake'], f)
    for x in (-0.16, 0, 0.16):
        p.add(kite(0.2, 0.08, 0.02), m['log_end'], f @ facing((x, -0.09, 0.285 - abs(x) * 0.12), (0, -0.25, 1), up=(0.4, 1, 0)), smooth=False)
    # Fruit in a bowl, and four supper bowls along the edges.
    p.add(lathe([(0.1, 0), (0.24, 0.13), (0.2, 0.12)], 10), m['post'], xf((1.8, -0.02, TOP)))
    for x, y, z, key in ((-0.09, -0.06, 0.1, 'cap'), (0.09, -0.05, 0.1, 'soup'), (0.0, 0.09, 0.1, 'leaf_b'), (0, 0, 0.19, 'cap')):
        p.add(pebble(0.1, 1.5, seed=3, segs=7), m[key], xf((1.8 + x, y - 0.02, TOP + z)))
    for x, y in ((-0.62, -0.47), (0.55, -0.48), (1.45, -0.46), (-1.75, -0.47), (1.6, 0.47)):
        p.add(lathe([(0.07, 0), (0.15, 0.09), (0.13, 0.085)], 8), m['pot'], xf((x, y, TOP)))
        p.add(disc(ngon(8, 0.135), 0.01), m['soup'], xf((x, y, TOP + 0.07)))
    # Lanterns stand on the runner.
    for x in (-2.0, 0.62):
        P.lantern(p, dict(m, post=m['post']), (x, 0.05, TOP + 0.01), 0.9)
    return p.build(sharp=75)


def build_feast_bench(m):
    """Half a log on two stubby legs."""
    p = Piece('feast_bench')
    n = 5
    ring = [(0.24 * math.cos(math.pi + math.pi * k / n), 0.18 * math.sin(math.pi + math.pi * k / n) + 0.4) for k in range(n + 1)]
    verts = [(e * 1.2, y, z) for e in (-1, 1) for y, z in ring]
    p.add(Geo(verts, [(k, k + 1, n + 2 + k, n + 1 + k) for k in range(n)]).orient(lambda c: Vector((0, c.y, c.z - 0.4))), m['post'])
    p.add(Geo([(e * 1.2, y, 0.4) for e in (-1, 1) for y in (-0.24, 0.24)], [(0, 2, 3, 1)]).orient(lambda c: UP), m['log_end'], smooth=False)
    for e in (-1, 1):
        p.add(Geo([(e * 1.2, y, z) for y, z in ring], [tuple(range(n + 1))]).orient(lambda c, e=e: Vector((e, 0, 0))), m['log_end'], smooth=False)
        for s in (-1, 1):
            p.add(sweep([(e * 0.85, s * 0.2, 0), (e * 0.8, s * 0.1, 0.3)], [0.075, 0.07], sides=6), m['post'], floor=0)
    return p.build(sharp=60)


BUILDERS = {name: globals()['build_' + name] for name in CONTRACT}


def previews(objs):
    P.stage(objs)
    for n, x, y in (('stone_hand', -5.6, 1.2), ('hand_coal_lit', -5.6, 1.2), ('stone_hand', -1.0, 1.2), ('hand_coal_cold', -1.0, 1.2),
                    ('lamp_friend', 1.9, 1.6), ('lamp_friend_glow', 1.9, 1.6), ('lamp_friend', 3.1, 1.6), ('soup_pot', 4.4, 1.6), ('honey_cake', 5.6, 1.6),
                    ('feast_table', 4.2, -1.1), ('feast_bench', 2.8, -2.3), ('feast_bench', 5.6, -2.3), ('feast_bench', 4.2, 0.2)):
        put(objs, n, x, y)
    P.bring('hero.glb', None, [(None, -3.3, -0.6)])
    out = os.path.join(W.PREVIEWS, 'ember.webp')
    view(out, 16, (1700, 850), (-0.5, 0.2, 0.5))
    debug = os.environ.get('PLACES_DEBUG')
    if debug:
        for a, (x, y, z, ortho) in dict(hand=(-5.6, 1.2, 1, 4.8), cold=(-1, 1.2, 1, 4.8), small=(3.7, 1.6, 0.6, 5), table=(4.2, -1.1, 0.5, 6)).items():
            view(os.path.join(debug, a + '.png'), ortho, (900, 760), (x, y, z))


def main():
    reset_scene()
    P.build_kit(GLB_NAME, os.path.basename(__file__), CONTRACT, BUILDERS, materials(), TRIS_TOTAL, previews)


if __name__ == '__main__':
    P.run(main)
