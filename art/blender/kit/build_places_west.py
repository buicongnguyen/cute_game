"""Zoo Garden western places: the pieces that dress the road from the village to Sprout's Hollow.

A lantern-lit plank bridge, the giant tree with a glowing heart-shaped knot, two heights of bramble hedge that
tile end to end, a woodcutter's tent, campfire (its flame is a node of its own), lantern post, signpost, hollow-log
gate and stump seat. Shapes come from build_wilds.py's vertex/face helpers. All designs are original.
See CONTRACT.md, "Western places".

    blender -b --factory-startup --python art/blender/kit/build_places_west.py -- [--install] [--render]
    npm run art:compress

Outputs art/generated/kit/models/places-west.glb and places-west-manifest.json; --install copies the GLB to
public/assets/models/; --render writes art/previews/kit/places-west.webp (every piece) and places-west-scene.webp
(a small composed clearing at the game's camera angle). Blender is Z up, front -Y (south, toward the camera); the
GLB is Y up, front +Z. Deterministic. The build fails when a piece breaks its contract row below.

Every plain material is single sided, so the game bakes a piece's colours into one mesh (KitLibrary.mergedParts);
`Lamp glow` (more golden than the indoor lamps of that name, so it stays warm in the toon light) is a second draw, only on the pieces that shine.
"""
import json
import math
import os
import random
import shutil
import struct
import sys

import bpy
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import build_wilds as W  # noqa: E402
from build_wilds import (Geo, M, Piece, RAD, TAU, UP, bez, canopy, disc, facing, lathe, leaf_frame,  # noqa: E402
                         ngon, sweep, tilt_xf, xf)
from style import export_glb, game_camera, import_glb, mat, render, reset_scene, studio  # noqa: E402

GLB_NAME = 'places-west.glb'
TRIS_TOTAL = 9000
GRID = 1 / 128

# name: triangle budget, height range, largest half extent in x and y
CONTRACT = {
    'bridge_wood': dict(tris=1300, h=(1.0, 1.3), half=(4.25, 2.2)),
    'tree_heart': dict(tris=1800, h=(6.6, 7.3), half=(3.5, 3.5)),
    'thicket': dict(tris=350, h=(2.0, 2.3), half=(1.8, 0.85)),
    'thicket_low': dict(tris=250, h=(0.9, 1.05), half=(1.8, 0.85)),
    'tent_camp': dict(tris=600, h=(1.9, 2.5), half=(2.2, 2.0)),
    'campfire': dict(tris=400, h=(0.4, 0.8), half=(0.9, 0.9)),
    'campfire_flame': dict(tris=140, h=(0.8, 1.3), half=(0.45, 0.45), floats=True),
    'lantern_post': dict(tris=300, h=(2.1, 2.3), half=(0.8, 0.45)),
    'signpost': dict(tris=300, h=(2.0, 2.4), half=(1.0, 0.45)),
    'log_gate': dict(tris=900, h=(2.8, 3.2), half=(3.4, 0.95)),
    'stump_seat': dict(tris=220, h=(0.45, 0.7), half=(0.75, 0.75)),
}


def materials():
    """Names shared with scenery.glb and wilds.glb keep those files' exact definitions; `Lamp glow` is this file's own."""
    return dict(
        bark=M('Bark', '#94562E', 0.7), leaf_a=M('Leaf A', '#2FB33D', 0.55), leaf_b=M('Leaf B', '#62CE3C', 0.5),
        pine=M('Pine A', '#127E43', 0.6), rock=M('Rock', '#A7AEC2', 0.65), post=M('Fence post', '#A5602F', 0.65),
        rail=M('Fence rail', '#E39C55', 0.6), log_end=M('Log end', '#F0B46E', 0.6),
        cap=M('Mushroom cap', '#F2303A', 0.4), cream=M('Mushroom spots', '#FFF7EA', 0.5),
        glow=M('Lamp glow', '#FFB838', 0.3, emit='#FF8420', strength=0.7),
        # New here.
        dark=M('Bark dark', '#5E3120', 0.7), plank=M('Plank', '#C97B38', 0.6), sun=M('Leaf sun', '#A6E22B', 0.5),
        amber=M('Heart amber', '#FF8A12', 0.4), canvas=M('Canvas', '#FF6A1C', 0.6),
        flame=M('Campfire flame', '#FF7A14', 0.4, emit='#FF5A08', strength=1.4),
    )


# ---------------------------------------------------------------- small parts
def board(size, bev=0.03, ends=True):
    """A plank standing on z = 0 with sloping edges; no underside. Without `ends` only what shows between kerbs."""
    x, y, z = size[0] / 2, size[1] / 2, size[2]
    c = ((-1, -1), (1, -1), (1, 1), (-1, 1))
    verts = [(sx * x, sy * y, 0) for sx, sy in c] + [(sx * (x - bev), sy * (y - bev * ends), z) for sx, sy in c]
    return Geo(verts, [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4) if ends or i % 2] + [(4, 5, 6, 7)])


def peg(r, h, segs=8, bev=0.03, r0=None, phase=0.0):
    """An upright post with a softened top; open below."""
    return lathe([(r0 or r, 0), (r, h - bev), (r - bev, h), (0, h + bev * 0.3)], segs, phase=phase)


def pebble(r, squash=0.7, seed=1, segs=6):
    rng = random.Random(seed)
    g = lathe([(1.0, 0), (0.86, 0.62), (0, 1.0)], segs, phase=rng.uniform(0, 1))
    for v in g.verts:
        k = rng.uniform(0.9, 1.08)
        v.x, v.y, v.z = v.x * r * k, v.y * r * k, v.z * r * squash
    return g


def lantern(p, m, at, s=1.0, base='post', sides=6):
    """Base plate (none with base None), glowing glass and a pointed roof; `at` is the underside, about 0.46 s high."""
    f = xf(at, scale=s)
    if base:
        p.add(lathe([(0.0, 0.0), (0.16, 0.0), (0.13, 0.07)], sides), m[base], f)
    p.add(lathe([(0.13, 0.04 if base else 0.0), (0.15, 0.3)], sides), m['glow'], f)
    p.add(lathe([(0.205, 0.285), (0.05, 0.43), (0, 0.5)], sides), m['cap'], f)


def kite(length, width, lift=0.25):
    """A pointed leaf of two triangles, upper side +Z, along +Y."""
    return Geo([(0, 0, 0), (width / 2, length * 0.42, lift * length), (0, length, 0), (-width / 2, length * 0.42, lift * length)],
               [(0, 1, 2), (0, 2, 3)])


def on_blob(b, d, lift=0.0):
    """Point and normal where direction d leaves an ellipsoid blob."""
    d = Vector(d)
    k = 1 / math.sqrt(sum((d[i] / b['r'][i]) ** 2 for i in range(3)))
    q = d * k
    n = Vector([q[i] / b['r'][i] ** 2 for i in range(3)]).normalized()
    return Vector(b['c']) + q + n * lift, n


def leaves_on(p, material, blobs, count, size, seed, zmin=0.1, front=0.0):
    """Leaf kites lying on the outside of a blob crown, tips down; skips spots inside another blob. `front` is the
    share of north-side leaves moved to the south side, which the camera sees."""
    rng = random.Random(seed)
    done = tries = 0
    while done < count and tries < count * 60:
        tries += 1
        b = blobs[done % len(blobs)]
        a = rng.uniform(0, TAU)
        if front and math.sin(a) > 0 and rng.random() < front:
            a = -a
        pos, n = on_blob(b, (math.cos(a), math.sin(a), rng.uniform(0.05, 0.95)), 0.015)
        if pos.z < zmin or any(o is not b and W._inside(pos, o, 1.08) for o in blobs):
            continue
        k = size * rng.uniform(0.85, 1.15)
        p.add(kite(k, k * 0.62), material, facing(pos, n, up=(rng.uniform(-0.5, 0.5), rng.uniform(-0.5, 0.5), -1)))
        done += 1


def leaf_fringe(p, blobs, others, size, angles, rise=-0.12):
    """Pointed leaves hanging off the lower front edge of each lobe, in the lobe's own colour."""
    for b in blobs:
        for j, deg in enumerate(angles):
            a = RAD(deg)
            pos, n = on_blob(b, (math.cos(a), math.sin(a), rise + 0.16 * (j % 2)), -0.02)
            if any(o is not b and W._inside(pos, o, 1.0) for o in others):
                continue
            n = Vector((n.x, n.y, 0.35)).normalized()
            k = size * (1.0 if j % 2 else 0.82)
            p.add(kite(k, k * 0.72, 0.1), b['m'], facing(pos, n, up=(0.25 * math.cos(a), 0, -1)))


def rings_end(p, m, centre, normal, r, segs=8, style='rings', up=(0, 0, 1), phase=0.0):
    """A sawn log end facing `normal`: 'plain' pale wood or 'rings' with one dark growth ring."""
    f = facing(centre, normal, up)
    bands = dict(plain=[(1.0, 0.0, 'log_end')], rings=[(1.0, 0.72, 'log_end'), (0.72, 0.54, 'bark'), (0.54, 0.0, 'log_end')])[style]
    for a, b, key in bands:
        depth = 0.01
        p.add(lathe([(r * a, 0.0), (r * b, depth)] if b else [(r * a, 0.0), (0.0, depth)], segs, phase=phase), m[key], f)


def mushroom(p, m, base, h, r):
    f = xf(base)
    p.add(lathe([(r * 0.34, 0), (r * 0.28, h * 0.7)], 4), m['log_end'], f)
    p.add(lathe([(r, h * 0.56), (r * 0.76, h * 0.86), (0, h)], 7), m['cap'], f)
    for a in (-1.5, 0.4, 2.4):
        pos = Vector((math.cos(a) * r * 0.62, math.sin(a) * r * 0.62, h * 0.93))
        p.add(disc(ngon(4, r * 0.27), dome=0.004), m['log_end'], f @ facing(pos, (math.cos(a) * 0.5, math.sin(a) * 0.5, 1)))


# -------------------------------------------------------------------- pieces
def build_bridge_wood(m):
    """8 m of planks along X, flat at 0.12 m, between two log kerbs and bowed handrails; four lantern posts."""
    p = Piece('bridge_wood')
    rng = random.Random(5)
    n, half = 15, 4.0
    pitch = 2 * half / n
    for k in range(n):
        key = ('rail', 'plank', 'log_end', 'rail', 'plank')[k % 5]
        x = -half + pitch * (k + 0.5)
        p.add(board((pitch - 0.02, 3.6, 0.12 - rng.uniform(0, 0.012)), 0.035, ends=False), m[key],
              xf((x, 0, 0), (0, 0, rng.uniform(-0.012, 0.012))), smooth=False)
    ends, inner = 3.86, (-2.0, 0.0, 2.0)
    bow = lambda x: 0.66 + 0.3 * (1 - (x / ends) ** 2)
    for side in (-1, 1):
        y = 1.86 * side
        p.add(sweep([(-half - 0.06, y, 0.15), (half + 0.06, y, 0.15)], 0.15, sides=8, ang0=RAD(22.5)), m['post'], floor=0.0)
        for e in (-1, 1):
            rings_end(p, m, (e * (half + 0.06), y, 0.15), (e, 0, 0), 0.15, style='plain')
            p.add(peg(0.17, 0.7, 8, 0.05, r0=0.2), m['post'], xf((e * ends, y, 0)))
            lantern(p, m, (e * ends, y, 0.7), 1.15, base=None)
        for x in inner:
            p.add(lathe([(0.12, 0.12), (0.12, bow(x))], 6), m['post'], xf((x, y, 0)))
        xs = [-ends, -2.6, -1.3, 0, 1.3, 2.6, ends]
        p.add(sweep([(x, y, bow(x) - 0.02) for x in xs], 0.115, sides=6), m['rail'])
        p.add(sweep([(x, y, bow(x) * 0.58) for x in xs[::3]], 0.07, sides=5), m['rail'])
    return p.build(sharp=75)


def heart(n):
    """A plump heart, point down at (0, -1), about 2 wide and 1.8 high, counter-clockwise."""
    out = []
    for i in range(n):
        t = TAU * i / n + math.pi
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        out.append((-x / 16, (y + 2.5) / 14.5))
    return out


def build_tree_heart(m):
    """Sprout's giant tree: a stout trunk on seven roots, a glowing heart-shaped hollow facing south, and a layered
    crown that leans back (north) so it never covers the clearing in front of it."""
    p = Piece('tree_heart')
    prof = [(1.26, 0.0), (1.12, 0.35), (1.0, 1.0), (0.92, 1.9), (0.78, 2.9), (0.74, 3.8), (0.95, 4.7)]

    def radius(z):
        for (r0, z0), (r1, z1) in zip(prof, prof[1:]):
            if z <= z1:
                return r0 + (r1 - r0) * (z - z0) / (z1 - z0)
        return prof[-1][0]
    p.add(lathe(prof, 14, mod=lambda th, i: 1 - (0.05 if round((th + TAU / 4) / TAU * 14) % 2 and math.sin(th) > -0.75 else 0)),
          m['bark'])
    for k, yaw in enumerate((-40, 10, 62, 118, 172, 220)):
        d = Vector((math.cos(RAD(yaw)), math.sin(RAD(yaw)), 0))
        s = Vector((-d.y, d.x, 0)) * (0.25 if k % 2 else -0.22)
        reach = 2.05 + 0.25 * (k % 2)
        path = bez([d * 0.7 + UP * 1.0, d * 1.25 + UP * 0.45, d * 1.6 + s + UP * 0.2, d * reach + s * 1.6 - UP * 0.04], 4)
        p.add(sweep(path, [0.32, 0.34, 0.24, 0.06], sides=5), m['bark'], floor=0.0)
    for side in (-1, 1):  # the fork that carries the crown
        p.add(sweep(bez([(0, 0.05, 3.2), (side * 0.9, 0, 3.7), (side * 1.7, 0.1, 4.7)], 4), [0.42, 0.36, 0.3, 0.24], sides=7),
              m['bark'])
    # The heart, wrapped onto the trunk's front.
    n, cz, w, h = 18, 1.32, 0.76, 0.98
    shape = heart(n)

    def wrap(x, y, k, lift):
        x, z = x * w * k, cz + y * h * k + 0.06 * (1 - k)
        r = radius(max(0, z)) + lift
        return Vector((x, -math.sqrt(max(0.02, r * r - x * x)), z))
    ring = [wrap(x, y, 1.0, 0.03) for x, y in shape]
    centre = sum(ring, Vector()) / n
    sides, verts, faces = 5, [], []
    for i in range(n):
        out = (ring[i] - centre).normalized()
        fwd = Vector((ring[i].x * 0.6, ring[i].y, 0)).normalized()
        for s in range(sides):
            a = TAU * (s + 0.5) / sides
            verts.append(ring[i] + out * (0.13 * math.cos(a)) + fwd * (0.14 * math.sin(a)))
    for i in range(n):
        for s in range(sides):
            faces.append((i * sides + s, ((i + 1) % n) * sides + s, ((i + 1) % n) * sides + (s + 1) % sides, i * sides + (s + 1) % sides))
    p.add(Geo(verts, faces).outward(), m['rail'])
    for k0, k1, key in ((1.0, 0.84, 'dark'), (0.84, 0.66, 'amber'), (0.66, 0.0, 'glow')):
        a = [wrap(x, y, k0, 0.035) for x, y in shape]
        if k1:
            b = [wrap(x, y, k1, 0.035) for x, y in shape]
            g = Geo(a + b, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)])
        else:
            g = Geo(a + [wrap(0, 0.05, 1, 0.09)], [(i, (i + 1) % n, n) for i in range(n)])
        p.add(g.orient(lambda c: Vector((0, -1, 0))), m[key])
    # Crown.
    def blob(x, y, z, r, key, segs=13, lats=(-32, 8, 48), phase=0.0):
        return dict(c=Vector((x, y, z)), r=r, segs=segs, lats=lats, m=m[key], phase=phase)
    blobs = [blob(0.0, 0.5, 6.15, (1.2, 1.12, 0.9), 'sun', phase=0.2),
             blob(-1.05, 0.15, 5.7, (0.98, 0.92, 0.74), 'sun', phase=0.6), blob(1.08, 0.2, 5.78, (1.0, 0.92, 0.76), 'sun', phase=0.1),
             blob(-2.0, -0.2, 5.0, (1.05, 1.0, 0.76), 'leaf_a', phase=0.5), blob(2.05, -0.15, 5.08, (1.05, 1.0, 0.76), 'leaf_a', phase=0.1),
             blob(-0.75, -0.85, 5.0, (1.05, 0.88, 0.74), 'leaf_b', phase=0.3), blob(0.8, -0.9, 5.05, (1.02, 0.86, 0.74), 'leaf_b', phase=0.7),
             blob(-1.35, -0.45, 4.45, (0.95, 0.8, 0.5), 'leaf_a', 10, phase=0.8), blob(1.4, -0.4, 4.5, (0.95, 0.8, 0.5), 'leaf_a', 10, phase=0.4),
             blob(-2.4, 0.95, 4.65, (1.05, 1.1, 0.85), 'pine', 12, phase=0.3), blob(2.4, 1.0, 4.7, (1.05, 1.1, 0.85), 'pine', 12, phase=0.9),
             blob(0.0, 1.95, 5.1, (1.9, 1.2, 1.1), 'pine', 12, phase=0.4),
             blob(0.02, -0.2, 5.25, (1.0, 0.8, 0.85), 'leaf_a', 10, phase=0.2)]  # closes the gap between the lobes
    canopy(p, blobs, wobble=0.035, seed=11)
    leaf_fringe(p, blobs[3:9], blobs, 0.62, (-172, -146, -118, -90, -62, -34, -8))
    # Grooves in the bark, clear of the heart.
    for x, z, k in ((-0.62, 2.75, 0.8), (0.55, 2.95, 0.9), (0.05, 3.35, 0.7), (-0.25, 2.75, 0.42), (0.95, 0.75, 0.6), (-0.93, 0.85, 0.6)):
        r = radius(z) + 0.02
        at = Vector((x, -math.sqrt(max(0.02, r * r - x * x)), z))
        p.add(kite(k, 0.13, 0.0), m['dark'], facing(at, (at.x, at.y, 0.12), up=(0.05, 0, -1)))
    # Glowing lantern fruit under the front of the crown.
    for x, y, z in ((-1.75, -0.95, 3.75), (1.8, -0.85, 3.85), (-2.7, 0.15, 3.35), (2.75, 0.25, 3.45)):
        p.add(sweep([(x, y, z + 0.4), (x, y, z + 0.95)], 0.03, sides=3), m['bark'])
        lantern(p, m, (x, y, z), 1.15, base=None, sides=5)
    return p.build(sharp=75)


def hedge(p, m, tall):
    """Lobes one metre apart, so the join between two 3 m tiles looks like every other join."""
    rng = random.Random(21 if tall else 33)
    blobs = []
    for i, x in enumerate((-1.0, 0.0, 1.0)):
        if tall:
            blobs.append(dict(c=Vector((x, -0.06, 0.6)), r=(0.66, 0.6, 0.85), segs=8, lats=(-5, 45), m=m['pine'], phase=0.3 * i))
            blobs.append(dict(c=Vector((x + (0.1, -0.1, 0.0)[i], 0.06, (1.45, 1.52, 1.4)[i])), r=(0.6, 0.55, (0.66, 0.69, 0.64)[i]),
                              segs=10, lats=(-20, 15, 52), m=m['leaf_a'], phase=0.4 + 0.3 * i))
        else:
            blobs.append(dict(c=Vector((x, 0.02, 0.32)), r=(0.66, 0.66, 0.5), segs=8, lats=(0, 45), m=m['pine'], phase=0.3 * i))
            blobs.append(dict(c=Vector((x + (0.12, -0.08, 0.05)[i], -0.02, (0.6, 0.64, 0.57)[i])), r=(0.5, 0.48, 0.37), segs=9,
                              lats=(-10, 38), m=m['leaf_a'], phase=0.4 + 0.3 * i))
    sub = Piece('tmp')
    canopy(sub, blobs, wobble=0.05, seed=4)
    # Drop what is under the ground line, then keep each lobe's own colour.
    for mi, material in enumerate(sub.materials):
        p.add(Geo(sub.verts, [f for f, k in zip(sub.faces, sub.mats) if k == mi]), material, floor=0.0)
    leaves_on(p, m['leaf_b'], blobs, 21 if tall else 16, 0.44 if tall else 0.36, seed=2, zmin=0.25, front=0.3)
    # Thorny canes arching over the leaves, and berries.
    canes = [((-1.25, -0.5, 0.1), (-0.9, -0.9, 1.35), (0.0, -0.72, 1.5), (0.35, -0.6, 0.55)),
             ((1.3, -0.45, 0.3), (0.95, -0.95, 2.0), (0.35, -0.6, 2.3), (-0.2, -0.45, 1.6))] if tall else \
            [((-1.2, -0.5, 0.05), (-0.8, -0.85, 0.95), (0.1, -0.78, 1.0), (0.5, -0.6, 0.15))]
    for c in canes:
        p.add(sweep(bez(c, 4), [0.055, 0.06, 0.05, 0.0], sides=3), m['bark'])
    for _ in range(7 if tall else 6):
        b = blobs[rng.randrange(len(blobs))]
        a = -rng.uniform(0.15, math.pi - 0.15)
        pos, nrm = on_blob(b, (math.cos(a), math.sin(a), rng.uniform(0.1, 0.9)), 0.03)
        p.add(lathe([(0.085, 0), (0, 0.12)], 4), m['cap'], facing(pos, nrm))


def build_thicket(m):
    p = Piece('thicket')
    hedge(p, m, True)
    return p.build()


def build_thicket_low(m):
    p = Piece('thicket_low')
    hedge(p, m, False)
    return p.build()


def build_tent_camp(m):
    """A striped ridge tent, open to the south, with a bedroll and a log pile."""
    p = Piece('tent_camp')
    hw, y0, y1, top = 1.35, -1.15, 1.35, 1.86
    rows = ((0.0, top), (0.56 * hw, 0.8), (hw, 0.05))
    n = 5
    for side in (-1, 1):
        for k in range(n):
            a, b = y0 + (y1 - y0) * k / n, y0 + (y1 - y0) * (k + 1) / n
            sag = lambda y: 0.09 * math.sin(math.pi * (y - y0) / (y1 - y0))
            verts = [(side * x, y, z - (sag(y) if z > 0.1 else 0)) for y in (a, b) for x, z in rows]
            p.add(Geo(verts, [(0, 1, 4, 3), (1, 2, 5, 4)]).orient(lambda c, s=side: Vector((s, 0, 1))),
                  m['canvas' if k % 2 == 0 else 'cream'])
        # Rolled door flap and the thick canvas hem along the opening.
        p.add(sweep([(side * x, y0 - 0.02, z) for x, z in rows], [0.075, 0.075, 0.09], sides=5), m['canvas'], floor=0)
        p.add(sweep([(side * 0.12, y0 - 0.03, 1.55), (side * 0.62, y0 - 0.08, 0.72), (side * 1.02, y0 - 0.02, 0.1)],
                    [0.05, 0.15, 0.08], sides=5), m['cream'], floor=0)
        for y in (y0 - 0.04, y1):
            p.add(sweep([(side * 0.4, y, 1.35), (-side * 0.24, y - 0.03 * side, 2.2)], [0.055, 0.045], sides=5), m['post'])
        for y in (y0 + 0.05, y1 - 0.05):  # guy ropes and pegs
            p.add(sweep([(side * 0.75, y, 0.85), (side * 1.85, y, 0.06)], 0.018, sides=3), m['cream'])
            p.add(peg(0.05, 0.2, 5, 0.02), m['post'], xf((side * 1.87, y, 0), (0, side * 0.35, 0)), floor=0)
    # Dark inside, back wall, ground sheet.
    tri = [(x, z) for x, z in rows] + [(-x, z) for x, z in reversed(rows[1:])]
    p.add(Geo([(x * 0.97, y0 + 0.55, z * 0.97) for x, z in tri], [(4, 3, 2, 1, 0)]), m['dark'], smooth=False)
    p.add(Geo([(x, y1, z) for x, z in tri], [(0, 1, 2, 3, 4)]), m['canvas'], smooth=False)
    p.add(board((1.9, 0.95, 0.05), 0.03), m['log_end'], xf((0, y0 + 0.2, 0)), smooth=False)
    # Bedroll in the doorway.
    f = xf((-0.12, y0 + 0.12, 0.2))
    p.add(sweep([(-0.45, 0, 0), (0.45, 0, 0)], 0.17, sides=8), m['cap'], f)
    for e in (-1, 1):
        p.add(sweep([(e * 0.2 - 0.04, 0, 0), (e * 0.2 + 0.04, 0, 0)], 0.182, sides=8), m['cream'], f)
        rings_end(p, m, (-0.12 + e * 0.45, y0 + 0.12, 0.2), (e, 0, 0), 0.17, style='plain')
    # Three split logs by the right side.
    for x, z in ((1.62, 0.15), (1.95, 0.15), (1.78, 0.42)):
        p.add(sweep([(x, -0.75, z), (x, 0.05, z)], 0.15, sides=7), m['post'], floor=0)
        rings_end(p, m, (x, -0.75, z), (0, -1, 0), 0.15, segs=7, style='plain')
    return p.build(sharp=80)


def build_campfire(m):
    """A ring of stones round five leaning logs; the flame is campfire_flame."""
    p = Piece('campfire')
    p.add(disc(ngon(10, 0.56), 0.02), m['dark'], xf((0, 0, 0.012)))
    for k in range(7):
        a = TAU * k / 7 + 0.2
        p.add(pebble(0.225 + 0.03 * (k % 2), 1.0, seed=k), m['rock'], xf((0.61 * math.cos(a), 0.61 * math.sin(a), 0)))
    for k in range(5):
        a = TAU * k / 5 - math.pi / 2 + 0.3
        d = Vector((math.cos(a), math.sin(a), 0))
        foot, tip = d * 0.42 + UP * 0.06, d * -0.1 + UP * (0.5 + 0.04 * (k % 2))
        p.add(sweep([foot, tip], 0.085, sides=6), m['post'], floor=0)
        rings_end(p, m, tip, tip - foot, 0.085, segs=6, style='plain', up=(0.1, 1, 0))
    return p.build(sharp=75)


def build_campfire_flame(m):
    """Curling tongues: orange behind, yellow in front. Same origin as campfire; pivot on the ground."""
    p = Piece('campfire_flame')
    tongues = [((0, 0.06), 1.16, 0.23, 'flame', 0.1), ((-0.2, 0.02), 0.8, 0.15, 'flame', -0.12), ((0.2, 0.0), 0.88, 0.15, 'flame', 0.14),
               ((0.0, -0.17), 0.72, 0.15, 'glow', -0.07), ((0.13, -0.16), 0.52, 0.1, 'glow', 0.08)]
    for (x, y), h, r, key, lean in tongues:
        z = 0.2
        path = [(x, y, z), (x, y, z + (h - z) * 0.3), (x + lean * 0.3, y, z + (h - z) * 0.62), (x + lean, y, h)]
        p.add(sweep(path, [r * 0.6, r, r * 0.6, 0], sides=5), m[key])
    return p.build()


def build_lantern_post(m):
    """A leaning-armed wooden post, 2.2 m, with one hanging lantern to its right."""
    p = Piece('lantern_post')
    for k, (x, y) in enumerate(((0.2, -0.12), (-0.19, -0.1), (0.02, 0.21))):
        p.add(pebble(0.2 - 0.02 * k, 0.8, seed=k + 3, segs=6), m['rock'], xf((x, y, 0)))
    p.add(peg(0.1, 2.14, 8, 0.05, r0=0.14), m['post'])
    p.add(lathe([(0.1, 0), (0.15, 0.03), (0.15, 0.13), (0.1, 0.16)], 6), m['post'], xf((0, 0, 1.88)))
    p.add(sweep(bez([(-0.18, 0, 1.92), (0.25, 0, 2.02), (0.62, 0, 1.98)], 4), [0.065, 0.07, 0.065, 0.06], sides=6), m['post'])
    p.add(sweep(bez([(0.06, 0, 1.45), (0.2, 0, 1.75), (0.42, 0, 1.96)], 3), 0.045, sides=5), m['post'])
    p.add(sweep([(0.5, 0, 1.78), (0.5, 0, 1.98)], 0.022, sides=4), m['post'])
    lantern(p, m, (0.5, 0, 1.19), 1.32)
    return p.build(sharp=75)


def arrow(p, m, z, yaw, length, h, flip, key):
    """An arrow board with a dark backing edge, tipped a little toward the sky."""
    a, tip = length * 0.36, 0.3
    pts = [(-a, -h / 2), (length - a - tip, -h / 2), (length - a - tip, -h * 0.72), (length - a, 0), (length - a - tip, h * 0.72),
           (length - a - tip, h / 2), (-a, h / 2), (-a + 0.1, 0)]
    if flip:
        pts = [(-x, y) for x, y in reversed(pts)]
    n = len(pts)
    f = xf((0, -0.13, z), (RAD(90 - 12), 0, 0)) if not yaw else Matrix.Rotation(yaw, 4, 'Z') @ xf((0, -0.13, z), (RAD(90 - 12), 0, 0))
    c = Vector((sum(x for x, _ in pts) / n, 0))
    def ring(k, zz):
        return [((x - c.x) * k + c.x, y * k, zz) for x, y in pts]
    rings = ring(1.0, -0.05) + ring(1.0, 0.035)
    p.add(Geo(rings, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]), m['post'], f)
    face = Geo(ring(1.0, 0.035) + ring(0.86, 0.06), [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)])
    p.add(face, m['post'], f)
    p.add(Geo(ring(0.86, 0.06), [tuple(range(n))]), m[key], f, smooth=False)
    for s in (-0.07, 0.07):
        p.add(disc(ngon(5, 0.03), 0.02), m['post'], f @ xf((s, 0, 0.062)))


def build_signpost(m):
    """Two arrow boards, one each way, without text."""
    p = Piece('signpost')
    p.add(peg(0.105, 2.1, 8, 0.05, r0=0.135), m['post'])
    arrow(p, m, 1.72, RAD(6), 1.15, 0.4, False, 'log_end')
    arrow(p, m, 1.2, RAD(-7), 1.05, 0.38, True, 'log_end')
    for k, (x, y) in enumerate(((0.2, -0.1), (-0.2, -0.06))):
        p.add(pebble(0.2 - 0.03 * k, 0.8, seed=k + 13, segs=6), m['rock'], xf((x, y, 0)))
    for yaw in (-150, -30, 80):
        p.add(kite(0.34, 0.2, 0.2), m['leaf_b'], leaf_frame((0, 0, 2.1), RAD(yaw), RAD(28)), smooth=False)
    return p.build(sharp=75)


GATE_END = 3.05


def build_log_gate(m):
    """A hollow log laid across two stout stumps over a 3.4 m road; lanterns hang under both ends."""
    p = Piece('log_gate')
    for side in (-1, 1):
        x = 2.34 * side
        flare = lambda th, i: 1 + (0.22 * max(0, math.cos(3 * th + side)) if i == 0 else 0.0)
        p.add(lathe([(0.5, 0), (0.41, 0.4), (0.37, 1.3), (0.42, 2.2)], 10, mod=flare), m['bark'], xf((x, 0, 0)))
        for k, yaw in enumerate((-100, 20, 150)):
            d = Vector((math.cos(RAD(yaw)) * side, math.sin(RAD(yaw)), 0))
            reach = 0.56 if d.x * side < 0 else 0.8
            p.add(sweep([Vector((x, 0, 0.5)) + d * 0.3, Vector((x, 0, 0.16)) + d * (reach * 0.72), Vector((x, 0, -0.03)) + d * reach],
                        [0.17, 0.14, 0.04], sides=5), m['bark'], floor=0)
        # Light wood blaze and a bracket fungus step on each post.
        p.add(disc(ngon(7, 0.13), 0.02), m['log_end'], facing((x - 0.05 * side, -0.375, 1.35), (0, -1, 0.05)))
        mushroom(p, m, (x + 0.42 * side, -0.42, 0), 0.34, 0.17)
    zc = lambda x: 2.36 + 0.24 * (1 - (x / 3.1) ** 2)
    xs, n, cut = [-GATE_END, -1.5, 0.0, 1.5, GATE_END], 10, RAD(33)
    beam = sweep([(x, 0, zc(x)) for x in xs], [0.45, 0.39, 0.42, 0.38, 0.45], sides=n)
    for ring, e in ((0, -1), (4, 1)):
        mouth = beam.verts[ring * n:(ring + 1) * n]
        c = sum(mouth, Vector()) / n
        for v in mouth:
            v.x = e * GATE_END - e * math.tan(cut) * (v.z - c.z)
        c.x = e * GATE_END
        lip = [c + (v - c) * 0.7 for v in mouth]
        deep = c - Vector((e * 0.42, 0, 0.1))
        want = lambda _, e=e: Vector((e, 0, 0.6))
        p.add(Geo(list(mouth) + lip, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]).orient(want), m['log_end'])
        p.add(Geo(lip + [deep], [(i, (i + 1) % n, n) for i in range(n)]).orient(lambda q, c=deep, e=e: Vector((c.x + e * 2, 0, c.z)) - q), m['dark'])
    p.add(beam, m['bark'])
    for e in (-1, 1):
        # A sawn-off branch stub.
        a, b = Vector((e * 0.72, -0.2, 2.75)), Vector((e * 0.9, -0.5, 2.95))
        p.add(sweep([a, b], [0.12, 0.1], sides=6), m['bark'])
        rings_end(p, m, b, b - a, 0.1, segs=6, style='plain')
        p.add(sweep([(e * 3.0, 0, 1.72), (e * 3.0, 0, 2.1)], 0.03, sides=3), m['bark'])
        lantern(p, m, (e * 3.0, 0, 1.22), 1.2, base='bark')
    # Ivy cushions along the top, with leaves trailing over the front.
    blobs = [dict(c=Vector((x, y, z)), r=r, segs=8, lats=(-20, 35), m=m[k]) for x, y, z, r, k in (
        (-1.6, -0.08, 2.66, (0.62, 0.42, 0.25), 'leaf_a'), (-0.95, 0.06, 2.82, (0.42, 0.34, 0.2), 'leaf_a'),
        (1.7, -0.04, 2.64, (0.55, 0.42, 0.25), 'leaf_a'))]
    canopy(p, blobs, wobble=0.05, seed=2)
    leaves_on(p, m['leaf_a'], blobs[::2], 8, 0.3, seed=5, zmin=2.6, front=0.8)
    for k, x in enumerate((-1.95, -1.7, -1.42, -1.15, 1.45, 1.72, 2.0)):
        p.add(kite(0.44 - 0.08 * (k % 2), 0.24, 0.12), m['leaf_a'],
              facing((x, -0.43, 2.55), (0, -1, 0.15), up=(0.1 * (k % 3 - 1), 0, -1)), smooth=False)
    return p.build(sharp=75)


def build_stump_seat(m):
    p = Piece('stump_seat')
    p.add(lathe([(0.52, 0), (0.41, 0.2), (0.39, 0.44), (0.36, 0.48)], 10,
                mod=lambda th, i: 1 + (0.25 * max(0, math.cos(4 * th + 0.6)) if i == 0 else 0.0)), m['bark'])
    rings_end(p, m, (0, 0, 0.48), (0, 0, 1), 0.36, segs=10, up=(0, 1, 0))
    blobs = [dict(c=Vector((0.3, -0.16, 0.42)), r=(0.2, 0.2, 0.12), segs=8, lats=(-20, 30), m=m['leaf_b'])]
    canopy(p, blobs)
    mushroom(p, m, (-0.42, -0.36, 0), 0.28, 0.15)
    return p.build(sharp=75)


BUILDERS = {name: globals()['build_' + name] for name in CONTRACT}


def snap(obj):
    """Rounds every vertex to a grid finer than anyone can see: the codec packs the same shapes a good deal smaller."""
    for v in obj.data.vertices:
        v.co = [round(c / GRID) * GRID for c in v.co]
    return obj


# ------------------------------------------------------------------- checking
def stats_of(obj):
    me = obj.data
    me.calc_loop_triangles()
    co = [v.co for v in me.vertices]
    lo, hi = [min(c[i] for c in co) for i in range(3)], [max(c[i] for c in co) for i in range(3)]
    return dict(triangles=len(me.loop_triangles), vertices=len(co), materials=[x.name for x in me.materials],
                min=[round(v, 3) for v in lo], max=[round(v, 3) for v in hi])


def shorten(path):
    """Material factors as four-digit numbers (Blender writes 17 digits each); returns the new file size."""
    with open(path, 'rb') as fh:
        data = fh.read()
    n = struct.unpack_from('<I', data, 12)[0]
    doc, rest = json.loads(data[20:20 + n]), data[20 + n:]

    def tidy(v):
        if isinstance(v, dict):
            return {k: tidy(x) for k, x in v.items()}
        return [tidy(x) for x in v] if isinstance(v, list) else round(v, 4) if isinstance(v, float) else v
    doc['materials'] = tidy(doc['materials'])
    text = json.dumps(doc, separators=(',', ':')).encode()
    text += b' ' * (-len(text) % 4)
    out = struct.pack('<III', 0x46546C67, 2, 20 + len(text) + len(rest)) + struct.pack('<II', len(text), 0x4E4F534A) + text + rest
    with open(path, 'wb') as fh:
        fh.write(out)
    return len(out)


def check(name, s, contract):
    c, out = contract[name], []
    if s['triangles'] > c['tris']:
        out.append(f"{s['triangles']} triangles > {c['tris']}")
    if not c['h'][0] <= s['max'][2] <= c['h'][1]:
        out.append(f"height {s['max'][2]} outside {c['h']}")
    if not c.get('hangs') and (s['min'][2] < -0.02 or (s['min'][2] > 0.02 and not c.get('floats'))):
        out.append(f"base at {s['min'][2]}")
    for i in (0, 1):
        if max(-s['min'][i], s['max'][i]) > c['half'][i]:
            out.append(f"{'xy'[i]} {s['min'][i]}..{s['max'][i]} beyond {c['half'][i]}")
    return [f'{name}: {x}' for x in out]


# ------------------------------------------------------------------- previews
def put(objs, name, x, y, rz=0.0, scale=1.0):
    o = objs[name]
    c = bpy.data.objects.new(name + ' copy', o.data)
    c.location, c.rotation_euler, c.scale = (x, y, 0), (0, 0, rz), (scale,) * 3
    bpy.context.scene.collection.objects.link(c)
    return c


def view(path, ortho, size, target=(0, 0, 0)):
    cam = game_camera(target, ortho)
    bpy.context.scene.render.resolution_x, bpy.context.scene.render.resolution_y = size
    render(path)
    bpy.data.objects.remove(cam, do_unlink=True)


def bring(file, names, spots):
    """Places nodes (or a whole one-model file, names None) of another installed kit for scale."""
    before = set(bpy.data.objects)
    import_glb(os.path.join(W.PUBLIC_MODELS, file))
    new = [o for o in bpy.data.objects if o not in before]
    for o in new:
        o.hide_render = True
    for key, x, y in spots:
        for o in new:
            if o.type == 'MESH' and (names is None or o.name.split('.')[0] == key):
                c = o.copy()
                c.matrix_world = Matrix.Translation((x, y, 0)) @ o.matrix_world
                c.hide_render = False
                bpy.context.scene.collection.objects.link(c)


def stage(objs, ground='#3F9A1C'):
    """Game-like light on a coloured ground; the originals at the origin stay out of the pictures."""
    lights, _ = studio(ground, (1600, 1100))
    for light, energy in zip(lights, (2.3, 0.35, 0.5)):
        light.data.energy = energy
    next(n for n in bpy.context.scene.world.node_tree.nodes if n.type == 'BACKGROUND').inputs['Strength'].default_value = 0.6
    for o in objs.values():
        o.hide_render = True


def previews(objs):
    stage(objs)
    sheet = [put(objs, 'tree_heart', -8.5, 3), put(objs, 'log_gate', -1.2, 5.6), put(objs, 'bridge_wood', 7, 5.4),
             put(objs, 'thicket', -2.5, 1.2), put(objs, 'thicket', 0.5, 1.2), put(objs, 'thicket_low', -2.5, -2.2),
             put(objs, 'thicket_low', 0.5, -2.2), put(objs, 'tent_camp', 5, 0.2), put(objs, 'campfire', 8.4, -0.6),
             put(objs, 'campfire_flame', 8.4, -0.6), put(objs, 'campfire', 10.6, -0.6), put(objs, 'lantern_post', -10.5, -3.4),
             put(objs, 'signpost', -7.6, -3.4), put(objs, 'stump_seat', 5, -3.4), put(objs, 'stump_seat', 7, -3.4, 2.0)]
    view(os.path.join(W.PREVIEWS, 'places-west.webp'), 26, (1700, 1150), (0, 1.8, 0.6))
    debug = os.environ.get('PLACES_DEBUG')
    if debug:
        for a, (x, y, z, ortho) in dict(tree=(-8.5, 3, 3, 10), gate=(-1.2, 5.6, 1.3, 8), bridge=(7, 5.4, 0.3, 9), hedge=(-1, 0, 0.8, 8),
                                        camp=(7.4, -1, 0.6, 8.5), posts=(-9, -3.4, 1, 5.5)).items():
            view(os.path.join(debug, a + '.png'), ortho, (900, 760), (x, y, z))
    for o in sheet:
        bpy.data.objects.remove(o, do_unlink=True)
    # A small hollow: hedge horseshoe open to the south, the tree, camp, gate and the cottage for comparison.
    path = mat('Preview road', '#F0C47A', 0.9)
    for x, y, sx, sy in ((0, -4.2, 3.2, 9), (0, 1.5, 7.5, 5)):
        bpy.context.scene.collection.objects.link(o := bpy.data.objects.new('road', bpy.data.meshes.new('road')))
        o.data.from_pydata([(x + math.cos(a) * sx / 2, y + math.sin(a) * sy / 2, 0.01) for a in [TAU * i / 40 for i in range(40)]], [], [tuple(range(40))])
        o.data.materials.append(path)
    put(objs, 'tree_heart', 0, 5.2)
    for k in range(9):
        a = RAD(-28 + 236 * k / 8)
        put(objs, 'thicket', math.cos(a) * 7.0, 2.2 + math.sin(a) * 6.2, a + math.pi / 2 if math.sin(a) < 0.4 else a - math.pi / 2)
    for side in (-1, 1):
        put(objs, 'thicket_low', side * 4.4, -2.4, side * 0.35)
    put(objs, 'log_gate', 0, -3.4)
    put(objs, 'tent_camp', -9.8, -5.6, 0.35)
    put(objs, 'campfire', -7.0, -7.2)
    put(objs, 'campfire_flame', -7.0, -7.2)
    put(objs, 'stump_seat', -8.6, -8.6)
    put(objs, 'signpost', 2.5, -6.6)
    put(objs, 'lantern_post', -2.3, -6.4)
    bring('cottage.glb', None, [(None, 10.8, -4.5)])
    bring('scenery.glb', 1, [('tree_round', -11, 1), ('tree_pine', 11.5, 2.5), ('bush', 4.5, -7.5), ('tree_pine', -12.5, -2)])
    bring('hero.glb', None, [(None, 0.2, -1.2)])
    view(os.path.join(W.PREVIEWS, 'places-west-scene.webp'), 28, (1600, 1000), (0, 0, 0.8))


def build_kit(glb, script, contract, builders, m, tris_total, previews):
    """Builds, checks and exports one kit; also used by build_ember.py and build_places_land.py."""
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    objs, stats, failures = {}, {}, []
    for name, build in builders.items():
        objs[name] = snap(build(m))
        s = stats[name] = stats_of(objs[name])
        failures += check(name, s, contract)
        print(f"  {name:18s} {s['triangles']:5d} tris  {s['min']} .. {s['max']}")
    total = sum(s['triangles'] for s in stats.values())
    if total > tris_total:
        failures.append(f'{total} triangles in all')
    path = os.path.join(W.MODELS, glb)
    export_glb(list(objs.values()), path)
    size = shorten(path)
    print(f'  {glb}: {total} triangles, {size} bytes before compression')
    with open(os.path.join(W.GEN, glb.replace('.glb', '-manifest.json')), 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(dict(generator='art/blender/kit/' + script, file=glb, plain_bytes=size, triangles=total, nodes=stats), fh, indent=2)
        fh.write('\n')
    if '--render' in argv:
        previews(objs)
    if failures:
        print('\nContract failures:\n  ' + '\n  '.join(failures))
        sys.stdout.flush()
        os._exit(1)
    if '--install' in argv:
        shutil.copyfile(path, os.path.join(W.PUBLIC_MODELS, glb))
        print('installed', glb)
    print(f'\n{glb} OK')
    sys.stdout.flush()


def run(main):
    """Any error ends Blender with exit code 1."""
    try:
        main()
    except Exception:
        import traceback
        traceback.print_exc()
        sys.stdout.flush()
        os._exit(1)


def main():
    reset_scene()
    build_kit(GLB_NAME, os.path.basename(__file__), CONTRACT, BUILDERS, materials(), TRIS_TOTAL, previews)


if __name__ == '__main__':
    run(main)
