"""Zoo Garden practice yard: where the explorer trains (src/practice/).

An entrance with a barbell of two pumpkins for a sign, a round mat whose cushion takes the colour the game gives it
("Land cloth"), a straw dummy with a brave smile, a sack to punch on its frame, and a rack of garden weights.
All designs are original. See CONTRACT.md, "Practice yard".

    blender -b --factory-startup --python art/blender/kit/build_yard.py -- [--install] [--render]
    npm run art:compress

Deterministic; fails when a piece breaks its row below.
"""
import math
import os
import sys

from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import build_places_west as P  # noqa: E402
import build_wilds as W  # noqa: E402
import style  # noqa: E402
from build_places_west import board, peg, put, view  # noqa: E402
from build_wilds import Geo, M, Piece, TAU, UP, bez, disc, ellipsoid_lathe, facing, lathe, ngon, sweep, xf  # noqa: E402

GLB_NAME = 'yard.glb'
TRIS_TOTAL = 4200

CONTRACT = {
    'yard_gate': dict(tris=1200, h=(2.9, 3.5), half=(1.9, 0.6)),
    'yard_mat': dict(tris=420, h=(0.14, 0.3), half=(1.15, 1.15)),
    'yard_dummy': dict(tris=900, h=(1.7, 2.3), half=(0.95, 0.6)),
    'yard_sack': dict(tris=900, h=(2.3, 2.8), half=(1.1, 0.8)),
    'yard_rack': dict(tris=1100, h=(0.9, 1.5), half=(1.3, 0.65)),
}


def materials():
    return dict(
        post=M('Fence post', '#A5602F', 0.65), rail=M('Fence rail', '#E39C55', 0.6), plank=M('Plank', '#C97B38', 0.6), dark=M('Bark dark', '#5E3120', 0.7), end=M('Log end', '#F0B46E', 0.6),
        cream=M('Mushroom spots', '#FFF7EA', 0.5), cloth=M('Land cloth', '#FFFFFF', 0.6), rope=M('Yard rope', '#FFE2A0', 0.7),
        straw=M('Yard straw', '#FFCB3D', 0.7), straw_b=M('Yard straw dark', '#EE9F1E', 0.7), sack=M('Yard sack', '#F2C88A', 0.7), patch=M('Yard patch', '#2B7BEA', 0.6),
        red=M('Land flame', '#F2401E', 0.5), pink=M('Land pink', '#FF5FA2', 0.5), gold=M('Hand gold', '#FFC02E', 0.35), leaf=M('Leaf B', '#62CE3C', 0.5), stalk=M('Leaf A', '#2FB33D', 0.55),
        pump=M('Yard pumpkin', '#FF7A14', 0.5), pump_b=M('Yard pumpkin dark', '#E8590C', 0.5), melon=M('Yard melon', '#2FA84A', 0.5), melon_b=M('Yard melon light', '#8FE05A', 0.5),
        ink=M('Folk ink', '#33202A', 0.35), glint=M('Folk glint', '#FFFFFF', 0.3), cheek=M('Folk cheek', '#FF9A8C', 0.6),
    )


def ell(c, r, segs=10, lats=(-50, -15, 20, 55)):
    return ellipsoid_lathe(c, r, segs, lats)


def pumpkin(p, m, c, r, axis='x'):
    """A ribbed pumpkin with its flat ends on the bar."""
    prof = [(0.16 * r, -0.66 * r), (0.62 * r, -0.7 * r), (0.96 * r, -0.32 * r), (r, 0.05 * r), (0.86 * r, 0.46 * r), (0.5 * r, 0.7 * r), (0.14 * r, 0.6 * r)]
    turn = (0, math.pi / 2, 0) if axis == 'x' else (0, 0, 0)
    p.add(lathe(prof, 16, mod=lambda t, i: 1 + 0.11 * math.cos(8 * t)), m['pump'], xf(c, turn))


def melon(p, m, c, r):
    p.add(lathe([(0, -0.86 * r), (0.6 * r, -0.66 * r), (0.95 * r, -0.2 * r), (0.95 * r, 0.2 * r), (0.6 * r, 0.66 * r), (0, 0.86 * r)], 12, tag=lambda b, s: s % 2), {0: m['melon'], 1: m['melon_b']}, xf(c, (0, math.pi / 2, 0)))


def face_on(p, m, c, r, front=-1, scale=1.0, plaster=True):
    """Two glossy eyes, a wide smile and warm cheeks on a round head of radius r about c (front is -Y)."""
    def on(x, z):
        d = Vector((x, -math.sqrt(max(0.05, 1 - x * x - z * z)), z))
        return c + d * r * 1.005, d
    for s in (-1, 1):
        q, n = on(s * 0.34, 0.1)
        p.add(disc([(math.cos(TAU * i / 10) * 0.055 * scale, math.sin(TAU * i / 10) * 0.085 * scale) for i in range(10)], dome=0.02), m['ink'], facing(q, n))
        p.add(disc(ngon(6, 0.02 * scale), dome=0.004), m['glint'], facing(q + n * 0.024 + Vector((-0.016, 0, 0.034)) * scale, n))
        q, n = on(s * 0.6, -0.16)
        p.add(disc([(math.cos(TAU * i / 8) * 0.055 * scale, math.sin(TAU * i / 8) * 0.036 * scale) for i in range(8)], dome=0.006), m['cheek'], facing(q, n))
    pts = [on(0.3 * math.sin(a), -0.24 - 0.17 * math.cos(a))[0] for a in (-1.25, -0.8, -0.3, 0.3, 0.8, 1.25)]
    p.add(sweep(pts, [0.008, 0.019, 0.022, 0.022, 0.019, 0.008], sides=5), m['ink'])
    if plaster:
        q, n = on(0.34, 0.56)
        for spin in (0.5, -0.9):
            p.add(disc([(-0.11 * scale, -0.032 * scale), (0.11 * scale, -0.032 * scale), (0.11 * scale, 0.032 * scale), (-0.11 * scale, 0.032 * scale)], dome=0.006), m['cream'], facing(q, n, spin=spin))


def build_gate(m):
    """Two thick posts and a beam; the sign hangs under it: a bar with two pumpkins for weights."""
    p = Piece('yard_gate')
    for s in (-1, 1):
        p.add(sweep([(s * 1.55, 0, 0), (s * 1.5, 0, 1.4), (s * 1.46, 0, 2.85)], [0.17, 0.145, 0.135], sides=8), m['post'])
        p.add(lathe([(0.24, 0), (0.22, 0.12), (0.15, 0.2)], 8), m['dark'], xf((s * 1.55, 0, 0)))
        p.add(lathe([(0.0, -0.02), (0.15, 0.0), (0.16, 0.08), (0.0, 0.17)], 8), m['gold'], xf((s * 1.455, 0, 2.86)))
        for k in range(3):  # a rope wound round the post
            p.add(lathe([(0.15, -0.045), (0.19, 0), (0.15, 0.045)], 8), m['rope'], xf((s * 1.5, 0, 1.3 + 0.085 * k)))
    p.add(sweep([(-1.8, 0, 2.58), (0, 0, 2.7), (1.8, 0, 2.58)], [0.115, 0.13, 0.115], sides=8), m['rail'])
    for s in (-1, 1):
        p.add(sweep([(s * 0.42, 0, 2.66), (s * 0.42, 0, 2.2)], [0.026] * 2, sides=5), m['rope'])
    p.add(sweep([(-0.86, 0, 2.14), (0.86, 0, 2.14)], [0.06] * 2, sides=7), m['dark'])
    for s in (-1, 1):
        pumpkin(p, m, (s * 0.72, 0, 2.14), 0.33)
        p.add(sweep([(s * 0.93, 0, 2.14), (s * 1.04, 0, 2.16)], [0.05, 0.035], sides=6), m['stalk'])
    return p.build(sharp=50)


def build_mat(m):
    """A slice of a big log with a cushion on it; the cushion is plain so that the game can colour it."""
    p = Piece('yard_mat')
    wob = lambda t, i: 1 + 0.02 * math.sin(3 * t + 0.6) + 0.012 * math.sin(7 * t)
    p.add(lathe([(1.07, 0.0), (1.1, 0.05), (1.07, 0.13)], 20, mod=wob), m['dark'])
    p.add(lathe([(1.07, 0.125), (0.95, 0.15), (0.9, 0.15)], 20, mod=wob), m['end'])
    p.add(lathe([(0.93, 0.13), (0.92, 0.19), (0.84, 0.215), (0, 0.22)], 20), m['cloth'])
    star = [(math.cos(math.pi / 2 + TAU * i / 10) * (0.44 if i % 2 == 0 else 0.2), math.sin(math.pi / 2 + TAU * i / 10) * (0.44 if i % 2 == 0 else 0.2)) for i in range(10)]
    p.add(disc(star, dome=0.0), m['cream'], xf((0, 0, 0.226)))
    return p.build(sharp=40)


def build_dummy(m):
    """A straw man on a pole: a sack for a head, a bucket for a hat, both arms out. He can take it."""
    p = Piece('yard_dummy')
    p.add(sweep([(0, 0.04, 0), (0, 0.04, 1.4)], [0.085, 0.08], sides=7), m['post'])
    for a in range(4):  # the foot: two crossed boards
        p.add(sweep([(0, 0.04, 0.05), (math.cos(a * TAU / 4 + 0.4) * 0.48, 0.04 + math.sin(a * TAU / 4 + 0.4) * 0.48, 0.05)], [0.055, 0.05], sides=4), m['plank'])
    p.add(sweep([(-0.72, 0.04, 1.16), (0, 0.04, 1.2), (0.72, 0.04, 1.16)], [0.05] * 3, sides=6), m['rail'])
    p.add(lathe([(0.17, 0.5), (0.27, 0.56), (0.31, 0.78), (0.3, 1.02), (0.22, 1.22), (0.1, 1.3)], 12), m['straw'], xf((0, 0, 0)))
    for k in range(9):  # straw sticks out below the belt
        a = TAU * k / 9
        d = Vector((math.cos(a), math.sin(a), 0))
        p.add(sweep([d * 0.18 + UP * 0.6, d * 0.34 + UP * 0.34], [0.06, 0], sides=4), m['straw_b' if k % 2 else 'straw'])
    p.add(lathe([(0.305, 0.7), (0.34, 0.74), (0.34, 0.8), (0.31, 0.84)], 12), m['red'])
    p.add(disc([(-0.1, -0.1), (0.1, -0.1), (0.1, 0.1), (-0.1, 0.1)], dome=0.01), m['patch'], facing((-0.13, -0.3, 1.0), (-0.3, -1, 0.05), spin=0.2))
    for s in (-1, 1):  # the sleeves end in a tuft
        p.add(sweep([(s * 0.2, 0.02, 1.16), (s * 0.45, 0.03, 1.16), (s * 0.62, 0.03, 1.15)], [0.12, 0.115, 0.1], sides=7), m['straw'])
        p.add(lathe([(0.1, -0.03), (0.125, 0), (0.1, 0.03)], 8), m['red'], facing((s * 0.6, 0.03, 1.15), (s, 0, 0)))
        for k in range(4):
            a = TAU * k / 4 + 0.5
            p.add(sweep([(s * 0.62, 0.03, 1.15), (s * 0.84, 0.03 + math.cos(a) * 0.09, 1.15 + math.sin(a) * 0.09)], [0.05, 0], sides=4), m['straw_b' if k % 2 else 'straw'])
    c = Vector((0, -0.01, 1.5))
    p.add(ell(c, (0.285, 0.27, 0.265), 14, (-62, -30, 0, 30, 60)), m['sack'])
    p.add(lathe([(0.14, 1.24), (0.17, 1.27), (0.13, 1.31)], 10), m['rope'])
    face_on(p, m, c, 0.283, scale=1.15)
    # The bucket, a little askew, with its handle.
    tilt = xf((0.03, 0.02, 1.68), (0.06, 0.16, 0))
    p.add(lathe([(0.33, 0.0), (0.325, 0.05), (0.29, 0.05), (0.235, 0.34), (0, 0.35)], 14), m['red'], tilt)
    p.add(lathe([(0.278, 0.13), (0.285, 0.16), (0.27, 0.19)], 14), m['gold'], tilt)
    return p.build(sharp=50)


def build_sack(m):
    """A punching sack with a face, hung from a frame of three poles."""
    p = Piece('yard_sack')
    for x in (-0.95, 0.95):
        p.add(sweep([(x, 0.3, 0), (x * 0.92, 0.3, 1.3), (x * 0.86, 0.3, 2.45)], [0.11, 0.1, 0.09], sides=7), m['post'])
        p.add(sweep([(x, -0.32, 0.03), (x * 0.96, 0.28, 0.72)], [0.065, 0.055], sides=5), m['rail'])
    p.add(sweep([(-1.02, 0.3, 2.4), (1.02, 0.3, 2.4)], [0.1, 0.1], sides=7), m['rail'])
    p.add(sweep([(0, 0.3, 2.4), (0, 0.12, 2.36), (0, 0, 2.3)], [0.07, 0.06, 0.055], sides=6), m['dark'])
    p.add(sweep([(0, 0, 2.32), (0, 0, 1.98)], [0.032] * 2, sides=5), m['rope'])
    p.add(lathe([(0, 0.62), (0.24, 0.66), (0.33, 0.84), (0.34, 1.3), (0.32, 1.66), (0.2, 1.86), (0.1, 1.9)], 14, tag=lambda b, s: 1 if b == 2 else 0), {0: m['red'], 1: m['red']})
    p.add(lathe([(0.1, 1.86), (0.14, 1.92), (0.09, 1.99), (0, 2.0)], 9), m['rope'])
    for z in (0.92, 1.72):
        p.add(lathe([(0.325, z - 0.05), (0.355, z), (0.325, z + 0.05)], 14), m['cream'])
    c = Vector((0, 0, 1.36))
    for s in (-1, 1):
        q, n = Vector((s * 0.13, -0.315, 1.42)), Vector((s * 0.38, -1, 0))
        p.add(disc([(math.cos(TAU * i / 10) * 0.05, math.sin(TAU * i / 10) * 0.08) for i in range(10)], dome=0.02), m['ink'], facing(q, n))
        p.add(disc(ngon(6, 0.018), dome=0.004), m['glint'], facing(q + n.normalized() * 0.023 + Vector((-0.014, 0, 0.032)), n))
        p.add(sweep([q + Vector((-s * 0.03, -0.014, 0.13)), q + Vector((s * 0.07, 0.016, 0.16))], [0.02, 0.012], sides=4), m['ink'])
    pts = [(0.14 * math.sin(a), -0.345 + 0.05 * abs(math.sin(a)), 1.23 - 0.07 * math.cos(a)) for a in (-1.25, -0.7, 0, 0.7, 1.25)]
    p.add(sweep(pts, [0.008, 0.018, 0.02, 0.018, 0.008], sides=5), m['ink'])
    return p.build(sharp=50)


def build_rack(m):
    """Two rows of garden weights: a pumpkin bar above, melons and small pumpkins below."""
    p = Piece('yard_rack')
    for s in (-1, 1):
        p.add(sweep([(s * 1.0, -0.34, 0.0), (s * 1.0, 0.1, 1.02)], [0.085, 0.07], sides=6), m['post'], floor=0.0)
        p.add(sweep([(s * 1.0, 0.42, 0.0), (s * 1.0, 0.12, 0.98)], [0.08, 0.065], sides=6), m['post'], floor=0.0)
        p.add(sweep([(s * 1.0, -0.24, 0.34), (s * 1.0, 0.33, 0.34)], [0.055] * 2, sides=5), m['rail'])
    for y in (-0.2, 0.22):
        p.add(sweep([(-1.12, y, 0.36), (1.12, y, 0.36)], [0.055] * 2, sides=6), m['rail'])
    p.add(sweep([(-1.15, 0.06, 1.06), (1.15, 0.06, 1.06)], [0.045] * 2, sides=7), m['dark'])
    for s in (-1, 1):
        pumpkin(p, m, (s * 0.74, 0.06, 1.08), 0.29)
    melon(p, m, (-0.68, -0.02, 0.63), 0.27)
    melon(p, m, (-0.04, -0.02, 0.61), 0.24)
    pumpkin(p, m, (0.62, -0.02, 0.56), 0.27, axis='z')
    p.add(sweep([(0.62, -0.02, 0.72), (0.65, -0.03, 0.86)], [0.045, 0.03], sides=5), m['stalk'])
    return p.build(sharp=50)


BUILDERS = {'yard_gate': build_gate, 'yard_mat': build_mat, 'yard_dummy': build_dummy, 'yard_sack': build_sack, 'yard_rack': build_rack}


def previews(objs):
    P.stage(objs)
    for name, x in (('yard_gate', -5.2), ('yard_mat', -2.2), ('yard_dummy', 0.2), ('yard_sack', 2.8), ('yard_rack', 5.6)):
        put(objs, name, x, 0)
    P.bring('hero.glb', None, [(None, -2.2, -0.2)])
    view(os.path.join(W.PREVIEWS, 'yard.webp'), 15.5, (1800, 620), (0.3, 0.2, 1.1))


if __name__ == '__main__':
    style.reset_scene()
    P.run(lambda: P.build_kit(GLB_NAME, os.path.basename(__file__), CONTRACT, BUILDERS, materials(), TRIS_TOTAL, previews))
