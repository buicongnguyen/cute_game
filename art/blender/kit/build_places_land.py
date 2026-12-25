"""Zoo Garden canyon, swamp and meadow places: cliffs that tile, a rock arch, the bear's den, a boardwalk and more.

Canyon: layered red cliff (tall, low, corner), arch over the road, overturned pumpkin cart, King Bear's den with ears of
rock, a giant empty turtle shell. Swamp: boardwalk tile, giant lily pad, carved crocodile post. Meadow: two giant
mushrooms and a stepping stone. All designs are original. See CONTRACT.md, "Canyon, swamp and meadow places".

    blender -b --factory-startup --python art/blender/kit/build_places_land.py -- [--install] [--render]
    npm run art:compress

Helpers and the build steps come from build_places_west.py. Deterministic; fails when a piece breaks its row below.
"""
import math
import os
import random
import sys

from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import build_places_west as P  # noqa: E402
import build_wilds as W  # noqa: E402
from build_places_west import board, kite, on_blob, pebble, put, rings_end, view  # noqa: E402
from build_wilds import Geo, M, Piece, RAD, TAU, UP, bez, canopy, disc, facing, lathe, leaf_frame, ngon, sweep, xf  # noqa: E402
from style import reset_scene  # noqa: E402

GLB_NAME = 'places-land.glb'
TRIS_TOTAL = 7500
CONTRACT = {
    'cliff': dict(tris=260, h=(2.9, 3.3), half=(2.1, 1.45)),
    'cliff_low': dict(tris=180, h=(0.9, 1.15), half=(2.1, 1.1)),
    'cliff_corner': dict(tris=220, h=(2.9, 3.4), half=(1.5, 1.5)),
    'red_arch': dict(tris=500, h=(4.6, 5.4), half=(3.4, 4.2)),
    'cart_broken': dict(tris=1100, h=(1.3, 2.4), half=(2.4, 1.8)),
    'bear_den': dict(tris=1300, h=(3.2, 4.4), half=(3.3, 3.3)),
    'shell_big': dict(tris=700, h=(1.5, 2.3), half=(2.6, 2.7)),
    'boardwalk': dict(tris=360, h=(0.4, 0.8), half=(2.05, 1.6)),
    'lily_big': dict(tris=280, h=(0.3, 0.6), half=(1.15, 1.15)),
    'reed_totem': dict(tris=600, h=(2.0, 2.6), half=(0.8, 1.3)),
    'mushroom_giant_a': dict(tris=700, h=(4.2, 5.0), half=(2.3, 2.9)),
    'mushroom_giant_b': dict(tris=760, h=(3.0, 3.8), half=(2.3, 2.5)),
    'stepping_stone_big': dict(tris=90, h=(0.08, 0.17), half=(0.95, 0.95)),
}


def materials():
    """Names shared with scenery.glb, wilds.glb, places-west.glb and ember.glb keep those files' exact definitions."""
    return dict(
        leaf_a=M('Leaf A', '#2FB33D', 0.55), leaf_b=M('Leaf B', '#62CE3C', 0.5), rock=M('Rock', '#A7AEC2', 0.65),
        post=M('Fence post', '#A5602F', 0.65), rail=M('Fence rail', '#E39C55', 0.6), log_end=M('Log end', '#F0B46E', 0.6),
        cap=M('Mushroom cap', '#F2303A', 0.4), cream=M('Mushroom spots', '#FFF7EA', 0.5), mstem=M('Mushroom stem', '#FFE8C4', 0.6),
        rock_a=M('Red rock A', '#D2482A', 0.7), rock_b=M('Red rock B', '#F58E3C', 0.65), dark=M('Bark dark', '#5E3120', 0.7),
        plank=M('Plank', '#C97B38', 0.6), honey=M('Honey', '#FFB21A', 0.3),
        glow=M('Lamp glow', '#FFB838', 0.3, emit='#FF8420', strength=0.7),
        # New here.
        sand=M('Sand top', '#FFC868', 0.7), pumpkin=M('Pumpkin', '#FF7B16', 0.42), shell=M('Turtle shell', '#14936F', 0.45),
        orange=M('Mushroom orange', '#FF8A14', 0.4), croc=M('Croc wood', '#3E9E4A', 0.55), pink=M('Lily pink', '#FF5C9E', 0.45),
    )


# -------------------------------------------------------------------- canyon
#        height, half depth, colour of the band above this row
ROWS = [(0.0, 1.0, 'rock_a'), (0.72, 0.94, 'rock_b'), (0.82, 0.8, 'rock_b'), (1.42, 0.77, 'rock_a'), (1.52, 0.88, 'rock_a'),
        (2.18, 0.82, 'rock_b'), (2.28, 0.68, 'rock_b'), (2.98, 0.62, 'sand')]
ROWS_LOW = [(0.0, 0.82, 'rock_a'), (0.5, 0.76, 'rock_b'), (0.58, 0.64, 'rock_b'), (0.96, 0.58, 'sand')]


def wall(p, m, rows, columns, seed):
    """A layered wall along x whose two ends match, so tiles join without a step; both ends are closed."""
    rng = random.Random(seed)
    n = len(columns)
    sides = []
    for s in (-1, 1):
        bulge = [1.0 if i in (0, n - 1) else rng.uniform(0.78, 1.32) for i in range(n)]
        lift = [0.0 if i in (0, n - 1) else rng.uniform(-0.06, 0.09) for i in range(n)]
        sides.append([[Vector((x + (0 if i in (0, n - 1) else rng.uniform(-0.08, 0.08)),
                               s * d * (bulge[i] + (0 if i in (0, n - 1) else rng.uniform(-0.05, 0.05))), z + (lift[i] if z else 0)))
                       for i, x in enumerate(columns)] for z, d, _ in rows])
    for s, grid in zip((-1, 1), sides):
        verts = [v for row in grid for v in row]
        for r in range(len(rows) - 1):
            p.add(Geo(verts, [(r * n + i, r * n + i + 1, (r + 1) * n + i + 1, (r + 1) * n + i) for i in range(n - 1)]).orient(
                lambda c, s=s: Vector((0, s, 0.4))), m[rows[r][2]])
    front, back = sides[0][-1], sides[1][-1]
    p.add(Geo(front + back, [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]).orient(lambda c: UP), m[rows[-1][2]])
    for e, i in ((-1, 0), (1, n - 1)):
        for r in range(len(rows) - 1):
            p.add(Geo([sides[0][r][i], sides[1][r][i], sides[1][r + 1][i], sides[0][r + 1][i]], [(0, 1, 2, 3)]).orient(
                lambda c, e=e: Vector((e, 0, 0))), m[rows[r][2]])


def boulder(p, m, at, r, seed):
    p.add(pebble(r, 0.95, seed=seed, segs=7), m['rock_b' if seed % 2 else 'rock_a'], xf(at))


def build_cliff(m):
    p = Piece('cliff')
    wall(p, m, ROWS, (-2.0, -1.2, -0.45, 0.4, 1.25, 2.0), 6)
    boulder(p, m, (-0.85, -1.02, 0), 0.3, 1)
    boulder(p, m, (1.35, 1.0, 0), 0.28, 3)
    return p.build(sharp=38)


def build_cliff_low(m):
    p = Piece('cliff_low')
    wall(p, m, ROWS_LOW, (-2.0, -1.2, -0.45, 0.4, 1.25, 2.0), 9)
    boulder(p, m, (0.9, -0.82, 0), 0.24, 1)
    return p.build(sharp=38)


def build_cliff_corner(m):
    """A round stack a little fatter and taller than the wall: it closes a run at any angle."""
    p = Piece('cliff_corner')
    rng = random.Random(3)
    jit = [rng.uniform(0.93, 1.08) for _ in range(10)]
    prof = [(d * 1.16 + 0.12, z * 1.05) for z, d, _ in ROWS]
    g = lathe(prof + [(0, 3.2)], 10, mod=lambda th, i: jit[round(th / TAU * 10) % 10])
    for r in range(len(ROWS)):
        p.add(Geo(g.verts, g.faces[r * 10:(r + 1) * 10]), m[ROWS[r][2]])
    boulder(p, m, (0.75, -1.0, 0), 0.3, 1)
    return p.build(sharp=38)


def build_red_arch(m):
    """A natural arch over a road along x. It crosses at a slant, so the camera sees through it from the south."""
    p = Piece('red_arch')
    rng = random.Random(12)
    path = bez([(-2.0, -2.95, 0), (-2.1, -3.0, 6.0), (2.1, 3.0, 6.0), (2.0, 2.95, 0)], 15)
    radii = [1.15, 0.98, 0.88, 0.84, 0.86, 0.76, 0.72, 0.68, 0.74, 0.78, 0.88, 0.84, 0.9, 1.0, 1.18]
    g = sweep(path, radii, sides=9)
    for v in g.verts:
        v.x += rng.uniform(-0.07, 0.07)
        v.y += rng.uniform(-0.07, 0.07)
    bands = ('rock_a', 'rock_b', 'rock_a', 'rock_a', 'rock_b')
    for key in ('rock_a', 'rock_b', 'sand'):
        pick = []
        for f in g.faces:
            c = sum((g.verts[i] for i in f), Vector()) / len(f)
            up = (g.verts[f[1]] - g.verts[f[0]]).cross(g.verts[f[2]] - g.verts[f[0]]).normalized().z
            k = 'sand' if c.z > 4.2 and up > 0.6 else bands[int(max(0, c.z) / 0.62) % 5]
            if k == key:
                pick.append(f)
        p.add(Geo(g.verts, pick), m[key], floor=0.0)
    for at, r, seed in (((-2.9, -3.3, 0), 0.4, 1), ((-1.0, -3.55, 0), 0.32, 2), ((2.9, 2.5, 0), 0.42, 3)):
        boulder(p, m, at, r, seed)
    return p.build(sharp=38)


def wheel(p, m, f, r=0.62, floor=None):
    """A chunky wooden wheel around local Z."""
    rim = [(r * 0.8, -0.07), (r, -0.07), (r, 0.07), (r * 0.8, 0.07), (r * 0.8, -0.07)]
    p.add(lathe(rim, 11).outward(), m['post'], f, floor=floor)
    p.add(lathe([(0.14, -0.12), (0.14, 0.12), (0, 0.15)], 8), m['rail'], f, floor=floor)
    for k in range(6):
        a = TAU * k / 6
        p.add(sweep([(0.1 * math.cos(a), 0.1 * math.sin(a), 0), (r * 0.84 * math.cos(a), r * 0.84 * math.sin(a), 0)], 0.045, sides=3), m['rail'], f, floor=floor)


def pumpkin(p, m, at, r, spin=0.0, tip=0.0):
    f = xf(at, (tip, 0, spin))
    ribs = lambda th, i: 1 - (0.1 if round(th / TAU * 12) % 2 else 0)
    p.add(lathe([(r * 0.45, 0), (r, r * 0.38), (r * 0.98, r * 0.85), (r * 0.5, r * 1.28), (0, r * 1.18)], 12, mod=ribs), m['pumpkin'], f, floor=0)
    p.add(sweep([(0, 0, r * 1.1), (0.02, 0, r * 1.45), (r * 0.25, 0, r * 1.65)], [r * 0.16, r * 0.11, r * 0.1], sides=5), m['leaf_a'], f)


def build_cart_broken(m):
    """The farmer's cart on its side: the load bed faces the road, one wheel in the air, one come off."""
    p = Piece('cart_broken')
    f = xf((0.1, 0.45, 0.78), (RAD(78), 0, 0))  # bed local: +Z is up out of the bed, -Y the side lying on the ground
    for k in range(4):
        y = -0.7 + 0.35 * (k + 0.5)
        p.add(board((2.5, 0.34, 0.08), 0.02), m['rail' if k % 2 else 'plank'], f @ xf((0, y, 0)), smooth=False, floor=0)
    p.add(Geo([(-1.25, -0.7, 0), (1.25, -0.7, 0), (1.25, 0.7, 0), (-1.25, 0.7, 0)], [(3, 2, 1, 0)]), m['post'], f)
    for y, h in ((-0.72, 0.5), (0.72, 0.5)):
        s = 1 if y > 0 else -1
        p.add(sweep([(-1.3, y, h), (1.3, y, h)], 0.065, sides=5), m['post'], f, floor=0)
        p.add(sweep([(-1.3, y, h * 0.5), (1.3, y, h * 0.5)], 0.11, sides=4, ang0=RAD(45)), m['plank'], f, floor=0)
        for x in (-1.2, 0, 1.2):
            p.add(sweep([(x, y + 0.05 * s, -0.05), (x, y + 0.05 * s, h + 0.1)], 0.07, sides=5), m['post'], f, floor=0)
    for x in (-1.27, 1.27):
        p.add(sweep([(x, -0.7, 0.25), (x, 0.7, 0.25)], 0.17, sides=4, ang0=RAD(45)), m['plank'], f, floor=0)
    p.add(sweep([(0.1, -0.95, -0.25), (0.1, 1.0, -0.25)], 0.07, sides=6), m['post'], f, floor=0)
    wheel(p, m, f @ xf((0.1, 0.98, -0.25), (0.12, 0.1, 0.3)))
    wheel(p, m, xf((-1.75, -0.62, 0.5), (RAD(62), 0.0, RAD(-28))), 0.6, floor=0)
    for s in (-1, 1):  # shafts resting on the ground to the east
        p.add(sweep([f @ Vector((1.25, 0.35 * s, 0)), Vector((2.25, -0.1 + 0.42 * s, 0.08 if s > 0 else 0.06))], 0.06, sides=5), m['post'], floor=0)
    # The load: pumpkins tumbling out, a little straw under them.
    p.add(lathe([(1.15, 0), (0.7, 0.1), (0, 0.16)], 10, mod=lambda th, i: 1 + 0.16 * math.sin(5 * th) if i == 0 else 1), m['honey'], xf((0.15, -0.65, 0), scale=(1.1, 0.62, 1)))
    for at, r, spin, tip in (((-0.35, -0.2, 0.08), 0.42, 0.4, 0.3), ((0.55, -0.35, 0.08), 0.36, 1.2, -0.2), ((0.1, -0.95, 0.03), 0.33, 2.0, 0.5),
                             ((1.25, -0.95, 0.0), 0.27, 0.2, 0.0), ((-0.85, -1.2, 0.0), 0.24, 0.9, -0.4)):
        pumpkin(p, m, at, r, spin, tip)
    return p.build(sharp=60)


def honey_pot(p, m, at, r):
    f = xf(at)
    p.add(lathe([(r * 0.7, 0), (r, r * 0.55), (r * 0.92, r * 1.2), (r * 0.68, r * 1.45)], 9), m['plank'], f)
    p.add(lathe([(r * 0.95, r * 1.2), (r * 0.86, r * 1.5), (r * 0.6, r * 1.62), (0, r * 1.62)], 9,
                mod=lambda th, i: (1, -0.35 * r if i == 0 and round(th / TAU * 9) % 2 else 0)), m['honey'], f)


def build_bear_den(m):
    """A rock mound with two round ears; a honey-coloured arch frames the doorway, with pots, a rug and a lantern."""
    p = Piece('bear_den')
    rng = random.Random(8)
    seg = 16
    jit = [rng.uniform(0.95, 1.05) for _ in range(seg)]
    prof = [(1.0, 0.0, 'rock_a'), (0.97, 0.75, 'rock_b'), (0.9, 0.84, 'rock_b'), (0.85, 1.6, 'rock_a'), (0.8, 1.7, 'rock_a'), (0.7, 2.45, 'rock_b'),
            (0.6, 2.54, 'rock_b'), (0.4, 3.15, 'sand')]
    g = lathe([(r, z) for r, z, _ in prof] + [(0, 3.4)], seg, mod=lambda th, i: jit[round(th / TAU * seg) % seg])
    for r in range(len(prof)):
        p.add(Geo(g.verts, g.faces[r * seg:(r + 1) * seg]), m[prof[r][2]], xf((0, 0.75, 0), scale=(3.05, 2.35, 1)))
    # The doorway: hood back into the mound, a dark inside, a chunky frame.
    arch = [(1.12 * math.cos(math.pi * k / 10), 1.05 + 1.05 * math.sin(math.pi * k / 10)) for k in range(11)]
    arch = [(1.12, 0.0)] + arch + [(-1.12, 0.0)]
    y0, n = -1.72, len(arch)
    p.add(Geo([(x * 1.2, y, z * 1.1) for y in (y0, 0.4) for x, z in arch], [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]).orient(
        lambda c: Vector((c.x, 0, c.z - 0.9))), m['rock_a'])
    p.add(Geo([(x, y0 + 0.02, z) for x, z in arch], [tuple(range(n))]).orient(lambda c: Vector((0, -1, 0))), m['dark'], smooth=False)
    frame = [(x * 1.12, y0 - 0.02, z * 1.07) for x, z in arch]
    p.add(sweep(frame, [0.36] + [0.3, 0.33] * 6, sides=7), m['rock_b'], floor=0.0)
    # Ears.
    for s in (-1, 1):
        ear = dict(c=Vector((1.3 * s, 0.55, 3.3)), r=(0.74, 0.4, 0.74), segs=11, lats=(-35, 5, 45), m=m['rock_a'], phase=0.1)
        canopy(p, [ear], wobble=0.02)
        pos, nrm = on_blob(ear, (0.0, -0.95, 0.35), 0.03)
        p.add(disc(ngon(9, 0.42), 0.05), m['rock_b'], facing(pos, nrm))
    # A sleepy face over the doorway: two eyes and a nose, so the door is the mouth.
    face = [dict(c=Vector((0.78 * s, -0.86, 2.62)), r=(0.17, 0.12, 0.21), segs=8, lats=(-20, 30), m=m['dark'], phase=0.2) for s in (-1, 1)]
    face.append(dict(c=Vector((0, -1.82, 2.62)), r=(0.4, 0.28, 0.24), segs=10, lats=(-20, 30), m=m['dark'], phase=0.1))
    canopy(p, face, wobble=0.0)
    # A round rug on the doorstep, honey, a cushion, firewood, and a lantern over the door.
    for r, z, key in ((1.0, 0.02, 'cap'), (0.72, 0.035, 'cream'), (0.5, 0.05, 'cap')):
        p.add(disc(ngon(14, r), 0.008), m[key], xf((0, -2.35, z), scale=(1.15, 0.62, 1)))
    for at, r in (((1.75, -2.05, 0), 0.36), ((2.3, -1.72, 0), 0.28), ((2.1, -2.42, 0), 0.24)):
        honey_pot(p, m, at, r)
    p.add(lathe([(0.3, 0), (0.42, 0.12), (0.3, 0.25), (0, 0.22)], 9), m['pumpkin'], xf((-1.72, -2.25, 0)))
    for x, z in ((-2.45, 0.15), (-2.12, 0.15), (-2.29, 0.42)):
        p.add(sweep([(x, -1.9, z), (x, -1.2, z)], 0.15, sides=7), m['post'], floor=0)
        rings_end(p, m, (x, -1.9, z), (0, -1, 0), 0.15, segs=7, style='plain')
    P.lantern(p, m, (0, -2.12, 1.62), 1.1, base=None)
    return p.build(sharp=50)


def build_shell_big(m):
    """A giant turtle's old shell, empty and good to sit by: raised plates, a scalloped rim, a dark doorway south."""
    p = Piece('shell_big')
    R, base = Vector((2.05, 1.9, 1.62)), 0.28

    def at(lon, lat, k):
        a, b = RAD(lon), RAD(lat)
        return Vector((R.x * k * math.cos(b) * math.cos(a), 0.1 + R.y * k * math.cos(b) * math.sin(a), base + R.z * k * math.sin(b)))
    p.add(lathe([(1.0, 0.0), (0.93, 0.36), (0.7, 0.71), (0.36, 0.93), (0, 1.0)], 18), m['leaf_b'], xf((0, 0.1, base), scale=tuple(R)))
    p.add(lathe([(1.02, 0.0), (1.2, 0.1), (1.18, 0.27), (0.98, 0.36)], 18, mod=lambda th, i: 1.045 if round(th / TAU * 18) % 2 and i in (1, 2) else 1.0),
          m['log_end'], xf((0, 0.1, 0), scale=(R.x, R.y, 1)))

    def plate(corners):
        n = len(corners)
        c = (sum(x for x, _ in corners) / n, sum(y for _, y in corners) / n)
        mid = sum((at(lon, lat, 1.0) for lon, lat in corners), Vector()) / n
        out = (mid - Vector((0, 0.1, base))).normalized()
        low = [at(lon, lat, 0.97) for lon, lat in corners]
        top = [mid + (at(lon, lat, 1.13) - mid) * 0.88 for lon, lat in corners]
        peak = mid + out * 0.36
        p.add(Geo(low + top + [peak], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [(n + i, n + (i + 1) % n, 2 * n) for i in range(n)]).orient(
            lambda q: q - mid + out * 0.12), m['shell'])
    plate([(60 * k + 30, 60) for k in range(6)])
    for k in range(6):
        lon = 60 * k + 60
        plate([(lon - 27, 17), (lon + 27, 17), (lon + 28, 42), (lon + 25, 54), (lon - 25, 54), (lon - 28, 42)])
    # Doorway.
    arch = [(0.62 * math.cos(math.pi * k / 8), 0.72 * math.sin(math.pi * k / 8)) for k in range(9)]
    y = -2.42
    p.add(Geo([(x, y, z) for x, z in arch], [tuple(range(9))]).orient(lambda c: Vector((0, -1, 0))), m['dark'], smooth=False)
    p.add(sweep([(x * 1.1, y - 0.02, z * 1.08) for x, z in arch], 0.15, sides=6), m['log_end'], floor=0.0)
    p.add(Geo([(x * 1.18, yy, z * 1.16) for yy in (y, -1.4) for x, z in arch], [(i, i + 1, 10 + i, 9 + i) for i in range(8)]).orient(
        lambda c: Vector((c.x, 0, c.z))), m['shell'])
    return p.build(sharp=40)


# --------------------------------------------------------------------- swamp
def build_boardwalk(m):
    """4 m of planks along x with short posts and a sagging rope; the rope height matches at both ends."""
    p = Piece('boardwalk')
    rng = random.Random(7)
    for k in range(8):
        x = -1.75 + 0.5 * k
        w = 2.4 + rng.uniform(-0.05, 0.12)
        p.add(board((0.47, w, 0.12 - rng.uniform(0, 0.015)), 0.03), m[('plank', 'rail', 'plank', 'log_end')[k % 4]],
              xf((x, rng.uniform(-0.04, 0.04), 0)), smooth=False)
    for s in (-1, 1):
        y = 1.28 * s
        for x in (-1, 1):
            p.add(lathe([(0.13, 0), (0.115, 0.55), (0.0, 0.62)], 7), m['post'], xf((x, y, 0)))
        rope = [(-2, 0.33), (-1.5, 0.37), (-1, 0.48), (-0.5, 0.37), (0, 0.33), (0.5, 0.37), (1, 0.48), (1.5, 0.37), (2, 0.33)]
        p.add(sweep([(x, y, z) for x, z in rope], 0.035, sides=5), m['honey'])
    for x, y, yaw in ((-0.4, -1.32, 0.4), (1.5, 1.32, 1.4)):
        for j in range(4):
            p.add(kite(0.42, 0.16, 0.15), m['leaf_b'], leaf_frame((x, y, 0), yaw + TAU * j / 4, RAD(56)), smooth=False)
    return p.build(sharp=75)


def build_lily_big(m):
    """A pad big enough to stand on, its rim curled up, with a pink flower at the back."""
    p = Piece('lily_big')
    n = 16
    ang = [RAD(-64) + RAD(328) * k / (n - 1) for k in range(n)]
    verts = [(0, 0, 0.05)]
    for r, z in ((0.88, 0.05), (1.06, 0.15), (1.0, 0.0)):
        verts += [(r * math.cos(a), r * math.sin(a), z) for a in ang]
    p.add(Geo(verts[:n + 1], [(0, 1 + k, 2 + k) for k in range(n - 1)]), m['leaf_b'])
    p.add(Geo(verts, [(1 + k, 1 + n + k, 2 + n + k, 2 + k) for k in range(n - 1)]).orient(lambda c: UP), m['leaf_a'])
    p.add(Geo(verts, [(1 + n + k, 1 + 2 * n + k, 2 + 2 * n + k, 2 + n + k) for k in range(n - 1)]).orient(lambda c: Vector((c.x, c.y, 0))), m['leaf_a'])
    at = Vector((0.36, 0.42, 0.06))
    for count, reach, up, r, off in ((7, 0.36, 0.2, 0.13, 0.0), (5, 0.2, 0.36, 0.11, 0.4)):
        for k in range(count):
            a = TAU * k / count + off
            d = Vector((math.cos(a), math.sin(a), 0))
            p.add(sweep([at, at + d * reach * 0.6 + UP * up * 0.4, at + d * reach + UP * up], [0.05, r, 0], sides=5, flatten=0.8), m['pink'])
    p.add(pebble(0.1, 1.6, seed=1, segs=7), m['honey'], xf(at + UP * 0.1))
    return p.build(sharp=75)


def build_reed_totem(m):
    """A carved post with a cheerful wooden crocodile on top, looking south over the water."""
    p = Piece('reed_totem')
    bands = [(0.3, 0.0, 'post'), (0.27, 0.5, 'cap'), (0.27, 0.68, 'cream'), (0.265, 0.8, 'post'), (0.26, 1.18, 'honey'), (0.26, 1.34, 'post'), (0.27, 1.62, 'post')]
    for (r0, z0, key), (r1, z1, _) in zip(bands, bands[1:]):
        bump = 0.03 if key != 'post' else 0.0
        p.add(lathe([(r0 + bump, z0), (r1 + bump, z1)], 9), m[key])
    # Head: skull, upper snout, lower jaw.
    canopy(p, [dict(c=Vector((0, 0.05, 1.86)), r=(0.42, 0.42, 0.34), segs=10, lats=(-30, 10, 48), m=m['croc'])], wobble=0.0)
    p.add(sweep([(0, -0.1, 1.9), (0, -0.55, 1.86), (0, -0.95, 1.84), (0, -1.14, 1.84)], [0.24, 0.19, 0.22, 0.0], sides=8, flatten=1.7), m['croc'])
    p.add(sweep([(0, -0.1, 1.6), (0, -0.6, 1.53), (0, -0.95, 1.55), (0, -1.05, 1.57)], [0.16, 0.11, 0.1, 0.0], sides=6, flatten=2.1), m['croc'])
    p.add(sweep([(0, -0.15, 1.7), (0, -0.88, 1.66)], [0.1, 0.07], sides=4, flatten=2.2), m['cap'])
    for s in (-1, 1):
        for k in range(4):
            y = -0.42 - 0.17 * k
            p.add(lathe([(0.055, 0), (0, 0.17)], 4), m['cream'], facing((0.31 * s, y, 1.78), (0.15 * s, 0, -1), up=(0, 1, 0)))
        eye = dict(c=Vector((0.2 * s, -0.2, 2.13)), r=(0.15, 0.15, 0.17), segs=8, lats=(-20, 30), m=m['cream'], phase=0.2)
        canopy(p, [eye], wobble=0.0)
        pos, nrm = on_blob(eye, (0.0, -1, 0.35), 0.012)
        p.add(disc(ngon(7, 0.075), 0.02), m['dark'], facing(pos, nrm))
        p.add(disc(ngon(5, 0.035), 0.01), m['dark'], facing((0.09 * s, -1.0, 1.975), (0, -0.5, 1)))
    for k, (x, y) in enumerate(((0, 0.12), (0, 0.32))):  # back scutes
        p.add(lathe([(0.1, 0), (0, 0.2)], 4), m['honey'], facing((x, y, 2.15 - 0.1 * k), (0, 0.3 + 0.5 * k, 1)))
    for j in range(9):  # reeds around the foot
        a = TAU * j / 9 + 0.2
        p.add(kite(0.7 + 0.12 * (j % 3), 0.17, 0.1), m['leaf_b' if j % 2 else 'leaf_a'], leaf_frame((0.24 * math.cos(a), 0.24 * math.sin(a), 0), a, RAD(60)), smooth=False)
    return p.build(sharp=65)


# -------------------------------------------------------------------- meadow
def giant(p, m, foot, lean, height, R, H, key, stem_r, spots, segs=16):
    """One mushroom: a bellied stem with a frill, and a domed cap set north of its foot, tipped a touch to the camera."""
    foot = Vector(foot)
    top = foot + Vector((lean[0], lean[1], height))
    p.add(sweep(bez([foot, foot + UP * height * 0.5, top], 5), [stem_r * 1.25, stem_r * 1.05, stem_r * 0.85, stem_r * 0.78, stem_r * 0.8], sides=9), m['mstem'], floor=0.0)
    mid = foot.lerp(top, 0.72) + Vector((0, 0, 0))
    p.add(lathe([(stem_r * 1.45, -0.12), (stem_r * 0.8, 0.12)], 10), m['cream'], xf(mid))
    f = xf(top, (RAD(7), 0, 0))
    lats = (0, 22, 48, 70)
    p.add(lathe([(R * 0.9, -0.16)] + [(R * math.cos(RAD(a)), H * math.sin(RAD(a))) for a in lats] + [(0, H)], segs), m[key], f)
    p.add(lathe([(0.0, 0.05), (R * 0.9, -0.16)], segs).orient(lambda c: Vector((0, 0, -1))), m['mstem'], f)
    dome = dict(c=Vector((0, 0, 0)), r=(R, R, H))
    for lon, lat, r in spots:
        a, b = RAD(lon), RAD(lat)
        pos, nrm = on_blob(dome, (math.cos(a) * math.cos(b), math.sin(a) * math.cos(b), math.sin(b) * H / R), 0.0)
        p.add(lathe([(r, -0.02), (r * 0.75, 0.05), (0, 0.06)], 7), m['cream'], f @ facing(pos * 0.985, nrm))


SPOTS = ((-90, 38, 0.36), (-38, 30, 0.27), (-145, 28, 0.3), (-70, 72, 0.26), (20, 48, 0.32), (160, 52, 0.3), (-112, 12, 0.18), (-62, 12, 0.2))


def build_mushroom_giant_a(m):
    p = Piece('mushroom_giant_a')
    giant(p, m, (0, 0, 0), (0.1, 0.5, 0), 3.15, 2.05, 1.42, 'cap', 0.46, SPOTS)
    giant(p, m, (0.85, -0.25, 0), (0.12, 0.05, 0), 0.7, 0.44, 0.36, 'cap', 0.13, ((-90, 35, 0.1), (-20, 40, 0.08), (-160, 45, 0.08)), segs=10)
    return p.build(sharp=55)


def build_mushroom_giant_b(m):
    """A pair: the taller orange one behind, a shorter one beside it."""
    p = Piece('mushroom_giant_b')
    giant(p, m, (-0.35, 0.1, 0), (-0.1, 0.4, 0), 2.35, 1.55, 1.05, 'orange', 0.36, [(a, b, r * 0.78) for a, b, r in SPOTS])
    giant(p, m, (0.95, -0.1, 0), (0.2, 0.15, 0), 1.25, 0.88, 0.66, 'orange', 0.24, [(a, b, r * 0.5) for a, b, r in SPOTS[:5]], segs=12)
    return p.build(sharp=55)


def build_stepping_stone_big(m):
    p = Piece('stepping_stone_big')
    rng = random.Random(2)
    jit = [rng.uniform(0.9, 1.08) for _ in range(10)]
    p.add(lathe([(0.84, 0), (0.8, 0.09), (0.68, 0.12), (0, 0.12)], 10, mod=lambda th, i: jit[round(th / TAU * 10) % 10]), m['rock'])
    p.add(disc(ngon(7, 0.22), 0.015), m['leaf_b'], xf((0.38, 0.3, 0.125), scale=(1.2, 0.8, 1)))
    return p.build(sharp=50)


BUILDERS = {name: globals()['build_' + name] for name in CONTRACT}


def previews(objs):
    P.stage(objs)
    spots = dict(cliff=(-9, 6), cliff_low=(-9, -1.4), cliff_corner=(-4.6, 6), red_arch=(0.6, 5.2), bear_den=(8, 5.4), cart_broken=(-3.2, -1.2), shell_big=(2.6, -1.4),
                 boardwalk=(-9, -5.2), lily_big=(-3.9, -5.4), reed_totem=(-1.4, -5.4), mushroom_giant_a=(6.6, -3.6), mushroom_giant_b=(11.4, -3.6), stepping_stone_big=(1.2, -5.4))
    for name, (x, y) in spots.items():
        put(objs, name, x, y)
    for name in ('cliff', 'cliff_low', 'boardwalk'):  # a second tile shows the join
        put(objs, name, spots[name][0] - 4, spots[name][1])
    P.bring('hero.glb', None, [(None, 4.6, -4.6)])
    view(os.path.join(W.PREVIEWS, 'places-land.webp'), 31, (1800, 1250), (0.2, 0.2, 1))
    debug = os.environ.get('PLACES_DEBUG')
    if debug:
        for name, ortho, z in (('cliff', 9, 1), ('red_arch', 9.5, 2), ('bear_den', 8.5, 1.3), ('cart_broken', 6, 0.6), ('shell_big', 6, 0.6), ('boardwalk', 8, 0.2),
                               ('reed_totem', 5, 0.9), ('mushroom_giant_a', 8, 2), ('lily_big', 4, 0.1), ('mushroom_giant_b', 7, 1.4)):
            x, y = spots[name]
            view(os.path.join(debug, name + '.png'), ortho, (900, 760), (x - (2 if name in ('cliff', 'boardwalk') else 0), y, z))


def main():
    reset_scene()
    P.build_kit(GLB_NAME, os.path.basename(__file__), CONTRACT, BUILDERS, materials(), TRIS_TOTAL, previews)


if __name__ == '__main__':
    P.run(main)
