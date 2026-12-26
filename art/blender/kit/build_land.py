"""Zoo Garden land kit: what the explorer plants outside the fence, and what marks the ground as theirs.

One home tree for each region in three sizes, told apart by shape as much as by colour: cloud puffs of pink blossom
(forest), flat flame-coloured tiers (canyon), a teal willow with glowing drops (swamp), a golden swirl like whipped cream
(meadow). The biggest has a round door and lit windows. Then the seed spot and the sprout, one step of the bunting that runs
round the land (its white flags take the explorer's colour), the name sign and three flowers. All designs are original.
See CONTRACT.md, "Land kit".

    blender -b --factory-startup --python art/blender/kit/build_land.py -- [--install] [--render]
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
from build_places_west import board, on_blob, pebble, peg, put, view  # noqa: E402
from build_wilds import Geo, M, Piece, RAD, TAU, UP, bez, canopy, disc, facing, lathe, ngon, sweep, xf  # noqa: E402
from style import reset_scene  # noqa: E402

GLB_NAME = 'land.glb'
TRIS_TOTAL = 17000
SIZES = ('young', 'tall', 'giant')
# Height and crown of the three sizes, in metres.
HIGH = dict(young=2.6, tall=4.6, giant=7.2)
CONTRACT = {}
for _kind in ('forest', 'canyon', 'swamp', 'meadow'):
    for _size, _tris in (('young', 700), ('tall', 1300), ('giant', 2300)):
        _h = HIGH[_size]
        CONTRACT[f'land_{_kind}_{_size}'] = dict(tris=_tris, h=(_h * 0.8, _h * 1.25), half=(_h * 0.7, _h * 0.7))
CONTRACT.update({
    'land_seed': dict(tris=260, h=(0.4, 1.0), half=(0.9, 0.9)),
    'land_sprout': dict(tris=280, h=(0.9, 1.5), half=(0.9, 0.9)),
    'land_bunting': dict(tris=110, h=(1.2, 1.6), half=(1.4, 0.2)),
    'land_sign': dict(tris=260, h=(1.4, 2.0), half=(1.0, 0.35)),
    'land_flower_a': dict(tris=70, h=(0.2, 0.6), half=(0.3, 0.3)),
    'land_flower_b': dict(tris=90, h=(0.2, 0.6), half=(0.3, 0.3)),
})


def materials():
    return dict(
        bark=M('Bark', '#94562E', 0.7), dark=M('Bark dark', '#5E3120', 0.7), leaf=M('Leaf A', '#2FB33D', 0.55), lime=M('Leaf B', '#62CE3C', 0.5),
        post=M('Fence post', '#A5602F', 0.65), rail=M('Fence rail', '#E39C55', 0.6), plank=M('Plank', '#C97B38', 0.6), cream=M('Mushroom spots', '#FFF7EA', 0.5),
        glow=M('Lamp glow', '#FFB838', 0.3, emit='#FF8420', strength=0.7), soil=M('Land soil', '#8A4B2A', 0.8), gold=M('Hand gold', '#FFC02E', 0.35),
        cloth=M('Land cloth', '#FFFFFF', 0.6),
        pink_a=M('Land pink', '#FF5FA2', 0.5), pink_b=M('Land pink light', '#FF9BC8', 0.5), pink_c=M('Land pink pale', '#FFD0E4', 0.5),
        fire_a=M('Land flame', '#F2401E', 0.5), fire_b=M('Land flame orange', '#FF8A14', 0.5), fire_c=M('Land flame gold', '#FFC928', 0.5),
        teal_a=M('Land teal', '#0FA7A0', 0.5), teal_b=M('Land teal light', '#35D3C0', 0.5), teal_c=M('Land teal pale', '#9BF3DC', 0.5),
        sun_a=M('Land gold', '#F5B40A', 0.5), sun_b=M('Land gold light', '#FFDC38', 0.5), sun_c=M('Land lemon', '#E9F24A', 0.5),
        lilac=M('Land lilac', '#A878FF', 0.5),
    )


def trunk(p, m, high, r, bend, sides=8, seed=0):
    """A stout trunk with a flared foot; returns the top."""
    rng = random.Random(seed)
    path = bez([(0, 0, 0), (bend * 0.5, 0.02, high * 0.35), (-bend, 0.04, high * 0.7), (0, 0.02, high)], 6)
    p.add(sweep(path, [r * k for k in (1.35, 1.0, 0.88, 0.8, 0.74, 0.7)], sides=sides), m['bark'], floor=0.0)
    for k in range(5):
        a = RAD(20 + 72 * k + rng.uniform(-10, 10))
        d = Vector((math.cos(a), math.sin(a), 0))
        p.add(sweep([d * r * 0.5 + UP * r * 1.5, d * r * 1.5 + UP * r * 0.55, d * r * 2.4 - UP * 0.03], [r * 0.5, r * 0.42, r * 0.12], sides=4), m['bark'], floor=0.0)
    return Vector(path[-1])


def home(p, m, r, high):
    """The giant's round door with a step, and two lit windows: somebody could live here."""
    y, sill = -r * 1.3, r * 0.9
    face = facing((0, y - 0.05, sill), (0, -1, 0.02))
    R = r * 0.62
    p.add(disc(ngon(14, R * 1.2), dome=0.02), m['rail'], face)
    p.add(disc(ngon(14, R), dome=0.03), m['fire_a'], facing((0, y - 0.1, sill), (0, -1, 0.02)))
    p.add(peg(0.05, 0.07, 5), m['gold'], facing((R * 0.55, y - 0.13, sill), (0, -1, 0)))
    p.add(board((R * 2.3, 0.4, 0.12)), m['plank'], xf((0, y - 0.22, 0)))
    for x, z in ((-0.34, 1.5), (0.36, 1.92)):
        at = Vector((x * r, -r * 0.98, z))
        p.add(disc(ngon(10, r * 0.36), dome=0.02), m['rail'], facing(at, (x * 0.7, -1, 0)))
        p.add(disc(ngon(10, r * 0.26), dome=0.02), m['glow'], facing(at + Vector((x * 0.03, -0.045, 0)), (x * 0.7, -1, 0)))


SHAPE = dict(young=dict(s=1.0, r=0.17), tall=dict(s=1.75, r=0.3), giant=dict(s=2.75, r=0.62))


def build_forest(size, m):
    """Cloud blossom: round puffs, light on top."""
    p, s, r = Piece(f'land_forest_{size}'), SHAPE[size]['s'], SHAPE[size]['r']
    top = trunk(p, m, 1.35 * s, r, 0.12 * s, seed=1)
    big = size != 'young'
    sg, la = (12, (-34, 6, 44)) if big else (10, (-34, 6, 44))
    c = top + UP * 0.38 * s
    blobs = [dict(c=c + UP * 0.32 * s, r=(0.62 * s, 0.6 * s, 0.5 * s), segs=sg, lats=la, m=m['pink_c'], phase=0.2)]
    ring = 5 if big else 4
    for k in range(ring):
        a = TAU * k / ring + 0.4
        q = 0.74 * s if big else 0.6 * s
        blobs.append(dict(c=c + Vector((math.cos(a) * q, math.sin(a) * q, (-0.1 + 0.09 * (k % 2)) * s)), r=(0.55 * s, 0.53 * s, 0.44 * s), segs=sg, lats=la, m=m['pink_a' if k % 2 else 'pink_b'], phase=a))
    if size == 'giant':
        for a, z in ((0.9, 0.72), (3.6, 0.66)):
            blobs.append(dict(c=c + Vector((math.cos(a) * 0.45 * s, math.sin(a) * 0.45 * s, z * s)), r=(0.36 * s, 0.34 * s, 0.3 * s), segs=10, lats=la, m=m['pink_c'], phase=a))
    canopy(p, blobs, wobble=0.05, seed=3)
    rng, done = random.Random(5), 0
    while done < dict(young=8, tall=18, giant=34)[size]:  # open flowers lying on the puffs, most where the camera sees them
        b = blobs[rng.randrange(len(blobs))]
        a = rng.uniform(0, TAU)
        a = -a if math.sin(a) > 0 and rng.random() < 0.7 else a
        pos, n = on_blob(b, (math.cos(a), math.sin(a), rng.uniform(-0.1, 0.9)), 0.03)
        if any(o is not b and W._inside(pos, o, 1.06) for o in blobs):
            continue
        q = 0.105 * s ** 0.5
        p.add(disc([(math.cos(TAU * i / 10) * q * (1.25 if i % 2 else 0.6), math.sin(TAU * i / 10) * q * (1.25 if i % 2 else 0.6)) for i in range(10)], dome=0.03), m['cream' if b['m'] is not m['pink_c'] else 'pink_a'], facing(pos, n))
        done += 1
    if size == 'giant':
        home(p, m, r, 2.75)
    return p.build(sharp=60)


def tier(p, m, c, R, h, mats, segs, seed):
    """A flat cushion of leaves with a scalloped rim: sunlit top, darker underside."""
    rng, ph = random.Random(seed), seed * 0.7
    lobes = 6
    mod = lambda th, i: 1 + (0.09 * math.cos(lobes * th + ph) if i in (1, 2, 3) else 0) + rng.uniform(-0.012, 0.012)
    p.add(lathe([(0, -0.16 * h), (R * 0.72, -0.3 * h), (R, 0.0), (R * 0.86, 0.36 * h), (R * 0.42, 0.62 * h), (0, 0.7 * h)], segs, mod=mod, phase=ph,
                tag=lambda b, s: 0 if b < 2 else 1 if b == 2 else 2), {0: m[mats[0]], 1: m[mats[1]], 2: m[mats[2]]}, xf(c))


def build_canyon(size, m):
    """Flame crown: wide flat tiers on a leaning, forked trunk, red below and gold on top."""
    p, s, r = Piece(f'land_canyon_{size}'), SHAPE[size]['s'], SHAPE[size]['r']
    high = 1.5 * s
    path = bez([(0, 0, 0), (-0.3 * s, 0, high * 0.4), (0.28 * s, 0, high * 0.7), (0.05 * s, 0, high)], 7)
    p.add(sweep(path, [r * k for k in (1.35, 1.0, 0.86, 0.76, 0.68, 0.6, 0.5)], sides=8), m['bark'], floor=0.0)
    for k in range(5):
        a = RAD(72 * k + 10)
        d = Vector((math.cos(a), math.sin(a), 0))
        p.add(sweep([d * r * 0.5 + UP * r * 1.4, d * r * 1.5 + UP * r * 0.5, d * r * 2.3 - UP * 0.03], [r * 0.48, r * 0.4, r * 0.12], sides=4), m['bark'], floor=0.0)
    segs = dict(young=12, tall=18, giant=24)[size]
    hot = (('fire_a', 'fire_a', 'fire_b'), ('fire_a', 'fire_a', 'fire_b'), ('fire_a', 'fire_b', 'fire_c')) if size != 'young' else (('fire_a', 'fire_a', 'fire_b'), ('fire_a', 'fire_b', 'fire_c'))
    tiers = [((0.0, 0.0, 1.62), 1.02, 0.44)] + ([((-0.72, 0.1, 1.28), 0.6, 0.36)] if size != 'young' else []) + [((0.12, 0.02, 2.0), 0.66, 0.4)]
    if size == 'giant':
        tiers += [((0.78, 0.12, 1.36), 0.52, 0.34), ((-0.05, 0.02, 2.3), 0.36, 0.3)]
    for k, (c, R, h) in enumerate(tiers):
        tier(p, m, Vector(c) * s, R * s, h * s, ('fire_b', 'fire_c', 'fire_c') if k == 4 else hot[min(k, 1)] if k == 3 else hot[k], segs if k < 2 else max(10, segs - 6), k + 1)
    for x, z in ((-0.72, 1.24),) if size == 'tall' else ((-0.72, 1.24), (0.78, 1.32)) if size == 'giant' else ():
        p.add(sweep([Vector((0.02 * s, 0, z * 0.72 * s)), Vector((x * 0.6 * s, 0.04 * s, z * 0.92 * s)), Vector((x * s, 0.1 * s, z * s))], [r * 0.45, r * 0.36, r * 0.25], sides=5), m['bark'])
    if size == 'giant':
        home(p, m, r, 2.75)
    return p.build(sharp=60)


def build_swamp(size, m):
    """Moon willow: a round teal head with long hanging strands that end in glowing drops."""
    p, s, r = Piece(f'land_swamp_{size}'), SHAPE[size]['s'], SHAPE[size]['r']
    top = trunk(p, m, 1.75 * s, r, -0.16 * s, seed=4)
    c = top + UP * 0.12 * s
    canopy(p, [dict(c=c + UP * 0.16 * s, r=(0.84 * s, 0.82 * s, 0.56 * s), segs=16 if size != 'young' else 12, lats=(-28, 8, 42), m=m['teal_b'], phase=0.1),
               dict(c=c + UP * 0.52 * s, r=(0.5 * s, 0.48 * s, 0.32 * s), segs=12, lats=(-10, 34), m=m['teal_c'], phase=0.5)], wobble=0.04, seed=9)
    for k in range(dict(young=8, tall=12, giant=16)[size]):  # short leaves combed down over the head
        a = TAU * (k + 0.5) / dict(young=8, tall=12, giant=16)[size]
        d, side = Vector((math.cos(a), math.sin(a), 0)), Vector((-math.sin(a), math.cos(a), 0)) * 0.15 * s
        q = c + UP * 0.5 * s
        a0, a1, a2 = q + d * 0.36 * s + UP * 0.16 * s, q + d * 0.8 * s - UP * 0.1 * s, q + d * 0.98 * s - UP * (0.52 + 0.1 * (k % 2)) * s
        p.add(Geo([tuple(a0), tuple(a1 - side), tuple(a1 + side), tuple(a1 + d * 0.06 * s + UP * 0.03 * s), tuple(a2)], [(0, 1, 3), (0, 3, 2), (1, 4, 3), (3, 4, 2)]), m['teal_c' if k % 2 else 'teal_b'])
    rng = random.Random(12)
    count = dict(young=9, tall=15, giant=22)[size]
    for k in range(count):
        a = TAU * k / count + rng.uniform(-0.1, 0.1)
        d, side = Vector((math.cos(a), math.sin(a), 0)), Vector((-math.sin(a), math.cos(a), 0))
        front = max(0.0, -math.sin(a)) if size == 'giant' else 0.0  # the door stays in view
        drop = rng.uniform(1.05, 1.42) * s * (1 - 0.42 * front)
        w = 0.13 * s
        a0, a1, a2, a3 = c + d * 0.62 * s + UP * 0.18 * s, c + d * 0.98 * s - UP * 0.08 * s, c + d * 1.1 * s - UP * drop * 0.62, c + d * 1.02 * s - UP * drop
        out = d * 0.05 * s
        verts = [a0 - side * w, a0 + side * w, a1 - side * w * 1.05, a1 + side * w * 1.05, a1 + out, a2 - side * w * 0.8, a2 + side * w * 0.8, a2 + out, a3, a0 + out]
        faces = [(0, 9, 4, 2), (9, 1, 3, 4), (2, 4, 7, 5), (4, 3, 6, 7), (5, 7, 8), (7, 6, 8), (0, 2, 3, 1), (2, 5, 6, 3), (5, 8, 6)]
        p.add(Geo([tuple(v) for v in verts], faces), m['teal_a' if k % 3 else 'teal_b'])
        if k % 2 == 0:
            q = 0.075 * s ** 0.6
            p.add(lathe([(0, -q * 1.5), (q, -q * 0.2), (0, q * 1.2)], 5), m['glow'], xf(a3))
    if size == 'giant':
        home(p, m, r, 2.75)
    return p.build(sharp=60)


def build_meadow(size, m):
    """Sun swirl: a golden spiral like whipped cream, with a star on the biggest."""
    p, s, r = Piece(f'land_meadow_{size}'), SHAPE[size]['s'], SHAPE[size]['r']
    top = trunk(p, m, 1.0 * s, r, 0.08 * s, seed=6)
    turns, steps = dict(young=(2.4, 24), tall=(3.0, 40), giant=(3.3, 56))[size]
    base, rise = top - UP * 0.02 * s, 1.5 * s
    path, wide = [], []
    for i in range(steps + 1):
        t = i / steps
        a, k = TAU * turns * t - RAD(100), (1 - t) ** 0.85
        path.append(base + Vector((math.cos(a) * 0.62 * s * k, math.sin(a) * 0.62 * s * k, rise * t + 0.12 * s)))
        wide.append((0.40 * k + 0.05) * s * min(1.0, 0.35 + t * 9))
    sides = 8 if size != 'young' else 7
    p.add(sweep(path, wide, sides=sides, tag=lambda b: min(2, b * 3 // steps)), {0: m['sun_a'], 1: m['sun_b'], 2: m['sun_c']})
    p.add(lathe([(0, 0.05 * s), (0.62 * s, 0.1 * s), (0.5 * s, 0.6 * s), (0.2 * s, 1.1 * s), (0, 1.3 * s)], 10), m['sun_a'], xf(base))
    rng = random.Random(8)
    for i in range(dict(young=5, tall=11, giant=18)[size]):  # round fruit on the swirl's outside
        j = int((0.06 + 0.82 * i / 18 * (18 / dict(young=5, tall=11, giant=18)[size])) * steps)
        o = path[j] - Vector((base.x, base.y, path[j].z))
        d = o.normalized() if o.length > 1e-4 else Vector((0, -1, 0))
        q = 0.105 * s ** 0.7
        p.add(lathe([(0, -q), (q * 0.9, -q * 0.4), (q * 0.9, q * 0.4), (0, q)], 6), m['sun_c' if i % 2 else 'pink_a'], xf(path[j] + d * wide[j] * 0.96 + UP * wide[j] * rng.uniform(-0.1, 0.35)))
    if size != 'young':
        q, verts = 0.26 * s ** 0.7, []
        for i in range(10):
            a = TAU * i / 10 + math.pi / 2
            k = q if i % 2 == 0 else q * 0.46
            verts.append((math.cos(a) * k, 0.0, math.sin(a) * k))
        verts += [(0, -q * 0.3, 0), (0, q * 0.3, 0)]
        p.add(Geo(verts, [(i, (i + 1) % 10, 10) for i in range(10)] + [((i + 1) % 10, i, 11) for i in range(10)]), m['glow'], xf(path[-1] + UP * q * 0.8))
    if size == 'giant':
        home(p, m, r, 2.75)
    return p.build(sharp=60)


def mound(p, m, r=0.62, stones=7):
    p.add(lathe([(r, 0), (r * 0.86, 0.1), (r * 0.4, 0.2), (0, 0.23)], 12), m['soil'])
    for k in range(stones):
        a = TAU * k / stones
        p.add(pebble(0.13, 0.75, k), m['cream' if k % 2 else 'gold'], xf((math.cos(a) * r * 1.05, math.sin(a) * r * 1.05, 0)))


def leafpair(p, mat, at, length, lift):
    for s in (-1, 1):
        a, b = Vector(at), Vector((s * length, 0, lift))
        w = Vector((0, length * 0.3, 0))
        mid = a + b * 0.55 + UP * lift * 0.35
        p.add(Geo([tuple(a), tuple(mid - w), tuple(a + b), tuple(mid + w), tuple(mid - UP * length * 0.12)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)] if s > 0 else [(1, 0, 4), (2, 1, 4), (3, 2, 4), (0, 3, 4)]), mat)
        p.add(Geo([tuple(a), tuple(mid - w), tuple(a + b), tuple(mid + w)], [(0, 3, 2, 1)] if s > 0 else [(0, 1, 2, 3)]), mat)


def build_seed(m):
    """The planting spot: a ring of stones round soft soil, an Ember seed glowing in it."""
    p = Piece('land_seed')
    mound(p, m)
    p.add(lathe([(0, 0.14), (0.15, 0.24), (0.17, 0.38), (0.08, 0.54), (0, 0.62)], 8), m['glow'])
    leafpair(p, m['lime'], (0, 0, 0.56), 0.2, 0.12)
    return p.build(sharp=60)


def build_sprout(m):
    p = Piece('land_sprout')
    mound(p, m)
    p.add(sweep(bez([(0, 0, 0.1), (0.05, 0, 0.45), (0, 0, 0.8)], 4), [0.06, 0.055, 0.05, 0.045], sides=6), m['leaf'])
    leafpair(p, m['lime'], (0, 0, 0.5), 0.34, 0.16)
    leafpair(p, m['leaf'], (0, 0, 0.78), 0.26, 0.2)
    p.add(lathe([(0, 0.76), (0.11, 0.86), (0.1, 0.98), (0, 1.12)], 7), m['glow'])
    return p.build(sharp=60)


def build_bunting(m):
    """One step of the border along X, 2.4 m: a post with a gold knob at the left end and the rope with four flags to the next."""
    p = Piece('land_bunting')
    L = 2.4
    x0 = -L / 2
    p.add(peg(0.07, 1.34, 5, r0=0.09), m['cream'], xf((x0, 0, 0)))
    p.add(lathe([(0, 1.29), (0.11, 1.39), (0, 1.5)], 5), m['gold'], xf((x0, 0, 0)))
    sag = lambda t: 1.27 - 0.62 * t * (1 - t)
    pts = [Vector((x0 + L * t, 0, sag(t))) for t in (0, 0.25, 0.5, 0.75, 1)]
    for a, b in zip(pts, pts[1:]):  # a flat ribbon seen from both sides
        p.add(Geo([tuple(a - UP * 0.02), tuple(b - UP * 0.02), tuple(b + UP * 0.02), tuple(a + UP * 0.02)], [(0, 1, 2, 3), (3, 2, 1, 0)]), m['cream'])
    n = 5
    for i in range(n):
        t0, t1 = (i + 0.07) / n, (i + 0.93) / n
        a, b = Vector((x0 + L * t0, 0, sag(t0))), Vector((x0 + L * t1, 0, sag(t1)))
        tip = (a + b) / 2 - UP * 0.47 + Vector((0, -0.05, 0))
        p.add(Geo([tuple(a), tuple(b), tuple(tip)], [(0, 2, 1), (0, 1, 2)]), m['cloth' if i % 2 == 0 else 'gold'])
    return p.build(sharp=60)


def build_sign(m):
    """The name board: two posts, a plank with a little roof; the game writes the name on the face (1.5 x 0.55 m, middle at 1.12 m)."""
    p = Piece('land_sign')
    for x in (-0.72, 0.72):
        p.add(peg(0.065, 1.5, 6, r0=0.085), m['post'], xf((x, 0.02, 0)))
    p.add(Geo([(-0.86, -0.08, 0.8), (0.86, -0.08, 0.8), (0.86, -0.08, 1.44), (-0.86, -0.08, 1.44), (-0.86, 0.0, 0.8), (0.86, 0.0, 0.8), (0.86, 0.0, 1.44), (-0.86, 0.0, 1.44)],
              [(0, 1, 2, 3), (5, 4, 7, 6), (4, 5, 1, 0), (1, 5, 6, 2), (4, 0, 3, 7), (3, 2, 6, 7)]), m['plank'], smooth=False)
    p.add(Geo([(-1.0, -0.26, 1.42), (1.0, -0.26, 1.42), (1.0, 0.0, 1.72), (-1.0, 0.0, 1.72), (1.0, 0.22, 1.42), (-1.0, 0.22, 1.42)],
              [(0, 1, 2, 3), (3, 2, 4, 5), (0, 3, 5), (1, 4, 2), (1, 0, 5, 4)]), m['cloth'], smooth=False)
    p.add(lathe([(0, 1.68), (0.1, 1.76), (0, 1.88)], 6), m['gold'])
    return p.build(sharp=60)


def build_flower_a(m):
    """A daisy: five petals, white so that the game can colour it."""
    p = Piece('land_flower_a')
    p.add(sweep([(0, 0, 0), (0.02, 0, 0.3)], [0.018, 0.015], sides=3), m['leaf'])
    leafpair(p, m['lime'], (0, 0, 0.06), 0.15, 0.08)
    c = Vector((0.02, -0.02, 0.31))
    for i in range(5):
        a = TAU * i / 5
        d, w = Vector((math.cos(a), math.sin(a), 0.18)), Vector((-math.sin(a), math.cos(a), 0)) * 0.065
        p.add(Geo([tuple(c), tuple(c + d * 0.1 + w), tuple(c + d * 0.19), tuple(c + d * 0.1 - w)], [(0, 3, 2, 1), (0, 1, 2, 3)]), m['cloth'])
    p.add(lathe([(0.05, 0.31), (0.035, 0.36), (0, 0.375)], 5), m['gold'], xf((0.02, -0.02, 0)))
    return p.build(sharp=60)


def build_flower_b(m):
    """A tulip."""
    p = Piece('land_flower_b')
    p.add(sweep([(0, 0, 0), (0.0, 0, 0.3)], [0.02, 0.017], sides=3), m['leaf'])
    leafpair(p, m['lime'], (0, 0, 0.04), 0.13, 0.2)
    p.add(lathe([(0, 0.27), (0.085, 0.33), (0.08, 0.42), (0.115, 0.5)], 6), m['cloth'])
    p.add(lathe([(0.115, 0.5), (0.05, 0.42), (0, 0.4)], 6), m['gold'])
    return p.build(sharp=60)


BUILDERS = {**{f'land_{kind}_{size}': (lambda m, f=f, size=size: f(size, m)) for kind, f in
               dict(forest=build_forest, canyon=build_canyon, swamp=build_swamp, meadow=build_meadow).items() for size in SIZES},
            'land_seed': build_seed, 'land_sprout': build_sprout, 'land_bunting': build_bunting, 'land_sign': build_sign,
            'land_flower_a': build_flower_a, 'land_flower_b': build_flower_b}


def previews(objs):
    P.stage(objs)
    for i, kind in enumerate(('forest', 'canyon', 'swamp', 'meadow')):
        x = -13.5 + i * 9
        put(objs, f'land_{kind}_giant', x, 4)
        put(objs, f'land_{kind}_tall', x - 2.4, -2.5)
        put(objs, f'land_{kind}_young', x + 1.9, -3.4)
    for n, x in (('land_seed', -9), ('land_sprout', -6.5), ('land_sign', -3.5), ('land_flower_a', -1.5), ('land_flower_b', -0.7), ('land_bunting', 2), ('land_bunting', 4.4), ('land_bunting', 6.8)):
        put(objs, n, x, -8)
    P.bring('hero.glb', None, [(None, -12, -8)])
    view(os.path.join(W.PREVIEWS, 'land.webp'), 36, (1900, 1000), (0, -0.6, 1.5))


def main():
    reset_scene()
    P.build_kit(GLB_NAME, os.path.basename(__file__), CONTRACT, BUILDERS, materials(), TRIS_TOTAL, previews)


if __name__ == '__main__':
    P.run(main)
