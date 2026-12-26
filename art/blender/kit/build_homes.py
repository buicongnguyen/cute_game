"""Zoo Garden homes kit: the tree house of a giant tree on the player's land, and the four neighbours who move in.

The cabin stands on two stilts in front of the crown, with a ladder, a balcony and lit windows; its roof takes the colour
the game gives it ("Land cloth"). The lanterns are added when its neighbour is a best friend. A neighbour is five rigid
pieces round the joints in JOINTS (src/land/folk.ts has the same table): body, head, arm, leg and tail; the game uses the
arm and the leg twice. Hazel the squirrel wears an acorn cap, Flint the fox a blue vest, Pebble the otter a yellow rain
hat, Button the rabbit purple dungarees. All designs are original. See CONTRACT.md, "Homes kit".

    blender -b --factory-startup --python art/blender/kit/build_homes.py -- [--install] [--render]
    npm run art:compress

--render also writes the four portraits (160 x 160, art/generated/kit/icons/folk/); --install copies them to
public/assets/icons/folk/. Deterministic; fails when a piece breaks its row below.
"""
import math
import os
import shutil
import sys

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import build_places_west as P  # noqa: E402
import build_wilds as W  # noqa: E402
from build_items import icon_camera  # noqa: E402
from build_places_west import board, lantern, peg, put, view  # noqa: E402
from build_wilds import Geo, M, Piece, RAD, TAU, UP, _eevee, bez, disc, ellipsoid_lathe, facing, lathe, ngon, sweep, xf  # noqa: E402
from style import reset_scene, studio  # noqa: E402

GLB_NAME = 'land-homes.glb'
TRIS_TOTAL = 7600
FOLK = ('hazel', 'flint', 'pebble', 'button')
# The joints of a neighbour in metres (x, y, z; front is -Y). An arm and a leg stand at -x and +x.
JOINTS = dict(body=(0, 0, 0), head=(0, 0, 0.5), arm=(0.185, -0.01, 0.43), leg=(0.09, 0, 0.17), tail=(0, 0.13, 0.22))
FLOOR = 2.45  # the balcony's height; stilts and ladder reach the ground from here

CONTRACT = {
    'home_cabin': dict(tris=1500, h=(4.3, 4.9), half=(1.5, 1.75)),
    'home_lights': dict(tris=520, h=(3.2, 5.2), half=(2.0, 2.0), floats=True),
    'folk_bundle': dict(tris=160, h=(0.3, 0.8), half=(0.7, 0.7), hangs=True),
}
for _f in FOLK:
    CONTRACT.update({f'folk_{_f}_body': dict(tris=460, h=(0.45, 0.62), half=(0.3, 0.3), floats=True), f'folk_{_f}_head': dict(tris=760, h=(0.42, 0.95), half=(0.42, 0.42), hangs=True),
                     f'folk_{_f}_arm': dict(tris=120, h=(0.0, 0.08), half=(0.14, 0.14), hangs=True), f'folk_{_f}_leg': dict(tris=120, h=(0.0, 0.1), half=(0.16, 0.2), hangs=True),
                     f'folk_{_f}_tail': dict(tris=260, h=(0.0, 0.8), half=(0.4, 0.62), hangs=True)})


def materials():
    return dict(
        post=M('Fence post', '#A5602F', 0.65), rail=M('Fence rail', '#E39C55', 0.6), plank=M('Plank', '#C97B38', 0.6), dark=M('Bark dark', '#5E3120', 0.7),
        cream=M('Mushroom spots', '#FFF7EA', 0.5), wall=M('Home wall', '#FFE9BF', 0.6), cloth=M('Land cloth', '#FFFFFF', 0.6), stone=M('Home stone', '#B9A9C9', 0.7),
        glow=M('Lamp glow', '#FFB838', 0.3, emit='#FF8420', strength=0.7), gold=M('Hand gold', '#FFC02E', 0.35), leaf=M('Leaf B', '#62CE3C', 0.5), red=M('Land flame', '#F2401E', 0.5), pink=M('Land pink', '#FF5FA2', 0.5),
        ink=M('Folk ink', '#33202A', 0.35), glint=M('Folk glint', '#FFFFFF', 0.3), cheek=M('Folk cheek', '#FF9A8C', 0.6),
        nut=M('Folk nut', '#C4622A', 0.6), nut_b=M('Folk nut light', '#F0A050', 0.6), acorn=M('Folk acorn', '#7A4320', 0.7), scarf=M('Folk scarf', '#2FB5A8', 0.6),
        fox=M('Folk fox', '#FF6A1A', 0.6), sock=M('Folk sock', '#5A2C22', 0.6), vest=M('Folk vest', '#2B7BEA', 0.6),
        otter=M('Folk otter', '#8C5638', 0.6), face=M('Folk face', '#FFE3BE', 0.6), rain=M('Folk rain', '#FFCF1F', 0.45), boot=M('Folk boot', '#E8452F', 0.5),
        snow=M('Folk snow', '#FFF3E2', 0.6), dung=M('Folk dungarees', '#8A56F0', 0.6),
    )


def ell(c, r, segs=10, lats=(-50, -15, 20, 55)):
    return ellipsoid_lathe(c, r, segs, lats)


# ------------------------------------------------------------------- the house
def build_cabin(m):
    """Origin on the ground under the middle of the balcony; the crown is behind it (+Y)."""
    p, F = Piece('home_cabin'), FLOOR
    for x in (-1.05, 1.05):  # stilts, with a brace each
        p.add(sweep([(x * 1.12, -1.02, 0), (x, -0.95, F * 0.5), (x, -0.95, F)], [0.12, 0.1, 0.09], sides=6), m['post'])
        p.add(sweep([(x, -0.95, F - 0.7), (x * 0.45, -0.95, F - 0.04)], [0.06, 0.055], sides=4), m['rail'])
    p.add(board((2.5, 1.95, 0.14)), m['plank'], xf((0, -0.12, F - 0.14)))
    for k in range(5):  # the planks' edge towards the camera
        p.add(board((0.46, 0.06, 0.1), bev=0.012), m['rail' if k % 2 else 'plank'], xf((-1.0 + 0.5 * k, -1.11, F - 0.12)))
    # The cabin: cream walls with corner posts under a steep roof that hangs well over them.
    w, d, h, back = 0.74, 0.5, 1.02, 0.2
    v = [(sx * w, back + sy * d, F + z) for z in (0, h) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    top = 0.72
    v += [(0, back - d, F + h + top), (0, back + d, F + h + top)]
    p.add(Geo(v, [(0, 1, 5, 8, 4), (1, 2, 6, 5), (2, 3, 7, 9, 6), (3, 0, 4, 7)]), m['wall'], smooth=False)
    for sx in (-1, 1):
        p.add(peg(0.06, h, 5), m['post'], xf((sx * w, back - d, F)))
    out, eave, t = 0.3, 0.36, 0.1
    slope = top / w
    for s in (-1, 1):  # one thick slab for each side of the roof, with three scallops along its eave
        x1, z1 = s * (w + eave), F + h - eave * slope
        ridge = F + h + top + 0.06
        y0, y1 = back - d - out, back + d + 0.16
        n = 6
        ys = [y0 + (y1 - y0) * i / n for i in range(n + 1)]
        drop = [0.0 if i % 2 == 0 else 0.11 for i in range(n + 1)]
        verts = [(0, y, ridge + t) for y in ys] + [(x1 + s * drop[i] * 0.8, y, z1 + t - drop[i] * slope * 0.8) for i, y in enumerate(ys)] + [(0, y, ridge - 0.04) for y in ys] + [(x1 + s * drop[i] * 0.8, y, z1 - 0.02 - drop[i] * slope * 0.8) for i, y in enumerate(ys)]
        a, faces = n + 1, []
        for i in range(n):
            faces += [(i, i + 1, a + i + 1, a + i), (2 * a + i, 3 * a + i, 3 * a + i + 1, 2 * a + i + 1), (a + i, a + i + 1, 3 * a + i + 1, 3 * a + i)]
        faces += [(0, a, 3 * a, 2 * a), (n, 2 * a + n, 3 * a + n, a + n)]
        p.add(Geo(verts, [f[::-1] if s > 0 else f for f in faces]), m['cloth'], smooth=False)
    p.add(sweep([(0, back - d - out - 0.05, F + h + top + 0.17), (0, back + d + 0.2, F + h + top + 0.17)], [0.075, 0.075], sides=6), m['rail'])
    p.add(lathe([(0, -0.12), (0.12, 0), (0, 0.16)], 7), m['gold'], xf((0, back - d - out - 0.05, F + h + top + 0.2)))
    front = back - d
    # A round-topped door, a round lit window in the gable and one on each side.
    door = [(-0.23, 0), (0.23, 0), (0.23, 0.42)] + [(0.23 * math.cos(RAD(a)), 0.42 + 0.23 * math.sin(RAD(a))) for a in (30, 60, 90, 120, 150)] + [(-0.23, 0.42)]
    p.add(disc([(x * 1.28, z * 1.1) for x, z in door], dome=0.0), m['rail'], facing((-0.26, front - 0.02, F), (0, -1, 0)))
    p.add(disc(door, dome=0.02), m['red'], facing((-0.26, front - 0.045, F), (0, -1, 0)))
    p.add(peg(0.035, 0.05, 5), m['gold'], facing((-0.12, front - 0.05, F + 0.32), (0, -1, 0)))
    for at, n, r in (((0.36, front, F + 0.52), (0, -1, 0), 0.23), ((0, front, F + h + 0.24), (0, -1, 0), 0.17), ((-w, back, F + 0.55), (-1, 0, 0), 0.2), ((w, back, F + 0.55), (1, 0, 0), 0.2)):
        c, n = Vector(at), Vector(n)
        p.add(disc(ngon(10, r * 1.32), dome=0.02), m['rail'], facing(c + n * 0.02, n))
        p.add(disc(ngon(10, r), dome=0.02), m['glow'], facing(c + n * 0.05, n))
    p.add(board((0.62, 0.16, 0.12), bev=0.02), m['dark'], xf((0.36, front - 0.1, F + 0.14)))  # a flower box
    for k in range(4):
        p.add(ell((0.13 + 0.155 * k, front - 0.12, F + 0.31), (0.085, 0.08, 0.075), 6, (-20, 35)), m[('pink', 'gold', 'cream', 'pink')[k]])
    p.add(board((0.24, 0.24, 0.62), bev=0.02), m['stone'], xf((0.42, back + 0.12, F + h + 0.12)))  # chimney
    p.add(board((0.32, 0.32, 0.1), bev=0.02), m['cream'], xf((0.42, back + 0.12, F + h + 0.72)))
    # The balcony's rail, open where the ladder comes up.
    y, r0 = -1.0, 0.44
    for x in (-1.16, -0.62, 0.0, 0.58, 1.16):
        p.add(peg(0.05, 0.5, 5), m['post'], xf((x, y, F)))
    p.add(sweep([(-0.62, y, F + r0), (0, y, F + r0 + 0.02), (1.16, y, F + r0)], [0.05] * 3, sides=5), m['rail'])
    for s in (-1, 1):
        p.add(sweep([(s * 1.16, y, F + r0), (s * 1.16, 0.5, F + r0)], [0.045] * 2, sides=4), m['rail'])
    a, b = Vector((-0.89, -1.62, 0)), Vector((-0.89, -1.08, F + 0.34))  # the ladder
    for s in (-0.2, 0.2):
        p.add(sweep([a + Vector((s, 0, 0)), b + Vector((s, 0, 0))], [0.05, 0.045], sides=5), m['post'], floor=0.0)
    for k in range(8):
        q = a.lerp(b, (k + 0.7) / 8.6)
        p.add(sweep([q + Vector((-0.24, 0, 0)), q + Vector((0.24, 0, 0))], [0.038] * 2, sides=4), m['cream'])
    return p.build(sharp=50)


def build_lights(m):
    """Lanterns along the balcony and two strings of lamps from the roof to the stilts' feet: a best friend's house."""
    p, F = Piece('home_lights'), FLOOR
    tip = Vector((0, -0.7, F + 1.92))
    for s in (-1, 1):
        end = Vector((s * 1.75, -1.15, F - 0.85))
        pts = bez([tip, (tip + end) / 2 + Vector((s * 0.35, -0.55, -0.15)), end], 8)
        p.add(sweep(pts, [0.018] * 8, sides=3), m['dark'])
        for k, q in enumerate(pts[1:]):
            p.add(lathe([(0, -0.13), (0.075, -0.03), (0, 0.06)], 5), m[('glow', 'pink', 'glow', 'gold')[k % 4]], xf(q - UP * 0.04))
        p.add(sweep([end, end + Vector((0, 0, -1.6))], [0.03, 0.03], sides=4), m['post'])
        p.add(lathe([(0, -0.1), (0.1, 0), (0, 0.12)], 6), m['gold'], xf(end))
    for x in (-0.3, 0.3, 0.86):
        p.add(lathe([(0, -0.26), (0.1, -0.2), (0.12, -0.08), (0.05, 0.0), (0, 0.02)], 7), m['glow'], xf((x, -1.09, F + 0.42)))
    return p.build(sharp=60)


# ------------------------------------------------------------------- the neighbours
HEAD_C, HEAD_R = Vector((0, -0.01, 0.23)), (0.285, 0.255, 0.245)


def on_head(d, lift=0.0):
    """The point of the head in direction d, and the way out there."""
    d = Vector(d).normalized()
    k = 1 / math.sqrt(sum((d[i] / HEAD_R[i]) ** 2 for i in range(3)))
    n = Vector([d[i] / HEAD_R[i] ** 2 for i in range(3)]).normalized()
    return HEAD_C + d * k + n * lift, n


def face(p, m, fur, light, muzzle=(0.13, 0.105, 0.09), nose='ink', eye=0.062, apart=0.46):
    """The head with big glossy eyes set low, a light muzzle, a nose and warm cheeks."""
    p.add(ell(HEAD_C, HEAD_R, 14, (-52, -24, 2, 28, 56)), m[fur])
    q, _ = on_head((0, -1, -0.34))
    p.add(ell(q + Vector((0, 0.035, 0)), muzzle, 10, (-35, 5, 42)), m[light])
    p.add(ell(q + Vector((0, 0.035 - muzzle[1] * 0.93, muzzle[2] * 0.42)), (0.04, 0.03, 0.028), 7, (-20, 30)), m[nose])
    for s in (-1, 1):
        c, n = on_head((s * apart, -1, 0.1))
        p.add(disc([(math.cos(TAU * i / 10) * eye, math.sin(TAU * i / 10) * eye * 1.35) for i in range(10)], dome=0.028), m['ink'], facing(c + n * 0.004, n))
        for dx, dz, r in ((-0.02, 0.03, 0.022), (0.018, -0.028, 0.011)):
            side = Vector((1, 0, 0))
            p.add(disc(ngon(5, r), dome=0.004), m['glint'], facing(c + n * 0.027 + side * dx + UP * dz, n))
        c, n = on_head((s * 0.92, -1, -0.24))
        p.add(disc([(math.cos(TAU * i / 8) * 0.052, math.sin(TAU * i / 8) * 0.034) for i in range(8)], dome=0.006), m['cheek'], facing(c + n * 0.004, n))


def ear(p, m, side, fur, inner, base, tip, width, depth=0.05, tuft=None):
    """A pointed ear: a flat cone from `base` to `tip`, its inside a little in front."""
    a, b = Vector((side * base[0], base[1], base[2])), Vector((side * tip[0], tip[1], tip[2]))
    axis = b - a
    p.add(sweep([a, a + axis * 0.45, a + axis * 0.8, b], [width, width * 0.86, width * 0.42, 0], sides=8, flatten=depth / width), m[fur])
    q = a + axis * 0.12 + Vector((0, -depth * 0.75, 0))
    p.add(Geo([tuple(q + Vector((-width * 0.55, 0, 0))), tuple(q + Vector((width * 0.55, 0, 0))), tuple(q + axis * 0.66 + Vector((0, -0.004, 0)))], [(0, 1, 2)]), m[inner])
    if tuft:
        p.add(sweep([a + axis * 0.82, b + axis * 0.32], [width * 0.34, 0], sides=5), m[tuft])


def torso(p, m, bands, belly=None):
    """The body from the hips to the neck; `bands`: three materials from below."""
    prof = [(0, 0.12), (0.15, 0.13), (0.215, 0.22), (0.21, 0.32), (0.165, 0.42), (0.105, 0.5), (0, 0.52)]
    p.add(lathe(prof, 12, tag=lambda b, s: 0 if b < 2 else 1 if b < 4 else 2), {i: m[k] for i, k in enumerate(bands)})
    if belly:
        p.add(ell((0, -0.075, 0.29), (0.145, 0.15, 0.13), 10, (-40, 0, 40)), m[belly])


def limb(name, m, sleeve, paw):
    p = Piece(name)
    p.add(sweep([(0, 0, 0.03), (0.02, -0.005, -0.09), (0.03, -0.02, -0.19)], [0.062, 0.06, 0.05], sides=7), m[sleeve])
    p.add(ell((0.032, -0.026, -0.215), (0.062, 0.06, 0.058), 7, (-35, 25)), m[paw])
    return p.build(sharp=60)


def foot(name, m, leg, shoe):
    p = Piece(name)
    p.add(sweep([(0, 0, 0.05), (0, 0, -0.12)], [0.075, 0.07], sides=7), m[leg])
    p.add(ell((0, -0.045, -0.115), (0.078, 0.12, 0.055), 8, (-30, 25)), m[shoe])
    return p.build(sharp=60)


def neckerchief(p, m, cloth, knot=True):
    p.add(lathe([(0.12, 0.43), (0.175, 0.45), (0.165, 0.5), (0.1, 0.52)], 12), m[cloth])
    if knot:
        p.add(Geo([(-0.12, -0.15, 0.46), (0.12, -0.15, 0.46), (0, -0.245, 0.3), (0, -0.19, 0.44)], [(0, 2, 3), (2, 1, 3)]), m[cloth])


def buttons(p, m, spots, r=0.026):
    for x, y, z in spots:
        p.add(disc(ngon(7, r), dome=0.008), m['gold'], facing((x, y, z), (x * 0.6, -1, 0.1)))


def hazel(m):
    out = {}
    p = Piece('folk_hazel_body')
    torso(p, m, ('nut', 'nut', 'nut'), belly='face')
    neckerchief(p, m, 'scarf')
    out['body'] = p.build(sharp=60)
    p = Piece('folk_hazel_head')
    face(p, m, 'nut', 'face')
    for s in (-1, 1):
        ear(p, m, s, 'nut', 'nut_b', (0.19, 0.03, 0.38), (0.245, 0.04, 0.56), 0.085, tuft='acorn')
    # An acorn's cap for a hat, a little askew.
    p.add(lathe([(0.17, 0.36), (0.225, 0.4), (0.2, 0.48), (0.11, 0.555), (0, 0.58)], 12, mod=lambda t, i: 1 + 0.045 * math.cos(6 * t + i * math.pi)), m['acorn'])
    p.add(sweep([(0, 0, 0.56), (0.02, 0, 0.62), (0.06, 0, 0.665)], [0.03, 0.025, 0.02], sides=5), m['acorn'])
    out['head'] = p.build(sharp=60)
    out['arm'], out['leg'] = limb('folk_hazel_arm', m, 'nut', 'face'), foot('folk_hazel_leg', m, 'nut', 'face')
    p = Piece('folk_hazel_tail')  # a big curl that rises behind the head
    pts = bez([(0, 0.0, 0.0), (0, 0.5, -0.06), (0, 0.42, 0.62), (0, 0.2, 0.62)], 9)
    p.add(sweep(pts, [0.05, 0.1, 0.15, 0.185, 0.2, 0.19, 0.16, 0.1, 0], sides=9, tag=lambda b: 0 if b < 5 else 1), {0: m['nut'], 1: m['nut_b']})
    out['tail'] = p.build(sharp=60)
    return out


def flint(m):
    out = {}
    p = Piece('folk_flint_body')
    torso(p, m, ('sock', 'vest', 'vest'))
    p.add(ell((0, -0.1, 0.35), (0.085, 0.115, 0.13), 8, (-40, 0, 40)), m['cream'])
    buttons(p, m, ((0.095, -0.2, 0.33), (0.1, -0.205, 0.25)))
    out['body'] = p.build(sharp=60)
    p = Piece('folk_flint_head')
    face(p, m, 'fox', 'cream', muzzle=(0.115, 0.15, 0.08))
    for s in (-1, 1):
        c, n = on_head((s * 0.95, -0.75, -0.42))  # white cheeks that end in a tuft
        p.add(Geo([tuple(c + n * 0.012 + UP * 0.085), tuple(c + Vector((s * 0.12, 0.03, -0.05))), tuple(c + Vector((-s * 0.1, -0.035, -0.07))), tuple(c + n * 0.03)], [(0, 3, 1), (1, 3, 2), (2, 3, 0)] if s < 0 else [(0, 1, 3), (1, 2, 3), (2, 0, 3)]), m['cream'])
        ear(p, m, s, 'fox', 'cream', (0.155, 0.02, 0.38), (0.235, 0.03, 0.7), 0.115, tuft='sock')
    p.add(sweep(bez([(0, -0.16, 0.42), (0, -0.13, 0.54), (0.06, -0.06, 0.56)], 4), [0.05, 0.06, 0.045, 0], sides=5), m['fox'])
    out['head'] = p.build(sharp=60)
    out['arm'], out['leg'] = limb('folk_flint_arm', m, 'fox', 'sock'), foot('folk_flint_leg', m, 'sock', 'sock')
    p = Piece('folk_flint_tail')
    pts = bez([(0, 0.0, 0.0), (0, 0.24, -0.12), (0, 0.48, 0.1), (0, 0.5, 0.42)], 8)
    p.add(sweep(pts, [0.04, 0.09, 0.135, 0.16, 0.16, 0.13, 0.08, 0], sides=9, tag=lambda b: 0 if b < 4 else 1), {0: m['fox'], 1: m['cream']})
    out['tail'] = p.build(sharp=60)
    return out


def pebble(m):
    out = {}
    p = Piece('folk_pebble_body')
    prof = [(0.2, 0.17), (0.25, 0.18), (0.225, 0.3), (0.17, 0.42), (0.11, 0.5), (0, 0.52)]  # a raincoat that flares
    p.add(lathe([(0, 0.12), (0.15, 0.13), (0.2, 0.2)], 12), m['otter'])
    p.add(lathe(prof, 12), m['rain'])
    p.add(lathe([(0.115, 0.44), (0.17, 0.45), (0.15, 0.51), (0.09, 0.53)], 12), m['rain'])
    p.add(sweep([(0, -0.262, 0.18), (0, -0.236, 0.3), (0, -0.178, 0.43)], [0.014] * 3, sides=4), m['cream'])
    buttons(p, m, ((0.055, -0.243, 0.26), (0.05, -0.213, 0.35)), r=0.028)
    out['body'] = p.build(sharp=60)
    p = Piece('folk_pebble_head')
    face(p, m, 'otter', 'face', muzzle=(0.15, 0.11, 0.1))
    for s in (-1, 1):
        p.add(ell((s * 0.262, 0.0, 0.29), (0.062, 0.05, 0.062), 8, (-25, 25)), m['otter'])
        for k in (-1, 0, 1):  # whiskers
            a = Vector((s * 0.1, -0.315, 0.135 + 0.022 * k))
            p.add(sweep([a, a + Vector((s * 0.15, 0.03, 0.035 * k))], [0.007, 0], sides=3), m['ink'])
    # A rain hat: the brim longer at the back.
    p.add(lathe([(0.33, 0.395), (0.245, 0.415), (0.225, 0.49), (0.145, 0.565), (0, 0.59)], 14, mod=lambda t, i: (1 + 0.16 * max(0, math.sin(t)), -0.05 * max(0, math.sin(t))) if i == 0 else 1), m['rain'])
    p.add(lathe([(0.245, 0.385), (0.33, 0.39)], 14, mod=lambda t, i: (1 + 0.16 * max(0, math.sin(t)), -0.05 * max(0, math.sin(t))) if i == 1 else 1), m['gold'])
    out['head'] = p.build(sharp=60)
    out['arm'], out['leg'] = limb('folk_pebble_arm', m, 'rain', 'otter'), foot('folk_pebble_leg', m, 'otter', 'boot')
    p = Piece('folk_pebble_tail')
    p.add(sweep(bez([(0, 0, -0.02), (0, 0.22, -0.13), (0, 0.44, -0.1)], 5), [0.1, 0.095, 0.08, 0.055, 0], sides=8, flatten=1.0), m['otter'])
    out['tail'] = p.build(sharp=60)
    return out


def button(m):
    out = {}
    p = Piece('folk_button_body')
    torso(p, m, ('dung', 'dung', 'snow'))
    p.add(Geo([(-0.1, -0.19, 0.33), (0.1, -0.19, 0.33), (0.085, -0.158, 0.445), (-0.085, -0.158, 0.445)], [(0, 1, 2, 3)]), m['dung'])
    for s in (-1, 1):
        p.add(sweep([(s * 0.075, -0.16, 0.43), (s * 0.1, -0.05, 0.51), (s * 0.08, 0.1, 0.47)], [0.024] * 3, sides=4), m['dung'])
    p.add(disc(ngon(10, 0.062), dome=0.014), m['gold'], facing((0, -0.195, 0.385), (0, -1, 0.2)))
    out['body'] = p.build(sharp=60)
    p = Piece('folk_button_head')
    face(p, m, 'snow', 'cream', muzzle=(0.115, 0.08, 0.075), nose='cheek')
    ear(p, m, -1, 'snow', 'cheek', (0.11, 0.03, 0.41), (0.15, 0.06, 0.93), 0.085)
    a = Vector((0.12, 0.03, 0.4))  # the other ear folds over
    pts = [a, a + Vector((0.03, 0.02, 0.2)), a + Vector((0.09, -0.01, 0.31)), a + Vector((0.19, -0.05, 0.27)), a + Vector((0.24, -0.08, 0.13))]
    p.add(sweep(pts, [0.075, 0.085, 0.08, 0.07, 0], sides=8, flatten=0.62), m['snow'])
    c, _ = on_head((-0.62, -0.62, 0.62), 0.03)  # a daisy beside the ear
    for i in range(5):
        a = TAU * i / 5
        d, w = Vector((math.cos(a), -0.35, math.sin(a))) * 0.1, Vector((-math.sin(a), 0, math.cos(a))) * 0.045
        p.add(Geo([tuple(c), tuple(c + d * 0.6 + w), tuple(c + d * 1.15), tuple(c + d * 0.6 - w)], [(0, 3, 2, 1)]), m['pink'])
    p.add(ell(c + Vector((0, -0.02, 0)), (0.032, 0.03, 0.032), 6, (-20, 30)), m['gold'])
    out['head'] = p.build(sharp=60)
    out['arm'], out['leg'] = limb('folk_button_arm', m, 'snow', 'snow'), foot('folk_button_leg', m, 'dung', 'snow')
    p = Piece('folk_button_tail')
    p.add(ell((0, 0.09, 0.0), (0.1, 0.1, 0.1), 9, (-40, 0, 40)), m['cream'])
    out['tail'] = p.build(sharp=60)
    return out


def build_bundle(m):
    """What a new neighbour brings: a stick over the shoulder with all they own in a cloth. Origin in the paw."""
    p = Piece('folk_bundle')
    p.add(sweep([(0, -0.28, -0.05), (0, 0.42, 0.34)], [0.022, 0.022], sides=5), m['post'])
    c = Vector((0, 0.44, 0.2))
    p.add(ell(c, (0.17, 0.16, 0.15), 9, (-45, -5, 40)), m['red'])
    for k in range(3):
        a = TAU * k / 3 + 0.5
        p.add(sweep([c + UP * 0.13, c + UP * 0.2 + Vector((math.cos(a), math.sin(a), 0)) * 0.09], [0.03, 0], sides=4), m['red'])
    for x, z in ((-0.08, 0.05), (0.07, -0.03), (0, 0.09)):
        p.add(disc(ngon(6, 0.026), dome=0.004), m['cream'], facing(c + Vector((x * 1.5, 0.1, z)).normalized() * 0.168, (x * 1.5, 0.1, z)))
    return p.build(sharp=60)


SETS = {}


def folk_piece(f, part):
    def build(m):
        if f not in SETS:
            SETS[f] = dict(hazel=hazel, flint=flint, pebble=pebble, button=button)[f](m)
        return SETS[f][part]
    return build


BUILDERS = {'home_cabin': build_cabin, 'home_lights': build_lights, 'folk_bundle': build_bundle,
            **{f'folk_{f}_{part}': folk_piece(f, part) for f in FOLK for part in ('body', 'head', 'arm', 'leg', 'tail')}}


# ------------------------------------------------------------------- pictures
def stand(objs, f, x, y, turn=0.0, scale=1.0, wave=0.0):
    """A neighbour put together as the game does; returns its pieces."""
    root = bpy.data.objects.new(f, None)
    bpy.context.scene.collection.objects.link(root)
    root.location, root.rotation_euler, root.scale = (x, y, 0), (0, 0, turn), (scale,) * 3
    made = []
    for part, sides in (('body', (0,)), ('head', (0,)), ('tail', (0,)), ('arm', (-1, 1)), ('leg', (-1, 1))):
        for s in sides:
            o = bpy.data.objects.new(f'{f} {part}', objs[f'folk_{f}_{part}'].data)
            j = JOINTS[part]
            o.location = ((s or 0) * j[0], j[1], j[2])
            if part == 'arm':
                o.rotation_euler = (0, -s * 0.35 - (wave if s > 0 else 0), 0)
                o.scale = (s, 1, 1)
            o.parent = root
            bpy.context.scene.collection.objects.link(o)
            made.append(o)
    return made


def portraits(objs, folder):
    os.makedirs(folder, exist_ok=True)
    before = set(bpy.data.objects)
    studio(size=(160, 160), transparent=True)
    _eevee(48)
    scene = bpy.context.scene
    next(n for n in scene.world.node_tree.nodes if n.type == 'BACKGROUND').inputs['Strength'].default_value = 0.6
    scene.view_settings.exposure = -0.15
    for o in objs.values():
        o.hide_render = True
    for f in FOLK:
        made = stand(objs, f, 0, 0)
        bpy.context.view_layer.update()
        head = next(o for o in made if o.name.startswith(f'{f} head'))
        cam = icon_camera(head, 14, 20, 1.12)
        path = os.path.join(folder, f + '.webp')
        scene.render.image_settings.file_format = 'WEBP'
        scene.render.image_settings.color_mode = 'RGBA'
        scene.render.image_settings.quality = 84
        bpy.ops.render.render(write_still=False)
        bpy.data.images['Render Result'].save_render(path, scene=scene)
        print('  portrait', f, os.path.getsize(path), 'bytes')
        for o in made + [cam, made[0].parent]:
            bpy.data.objects.remove(o, do_unlink=True)
    for o in set(bpy.data.objects) - before:
        bpy.data.objects.remove(o, do_unlink=True)
    scene.render.film_transparent = False
    scene.view_settings.exposure = 0


# Where the house stands from its tree, and the colour of its roof (src/land/homes.ts has the same).
PLACE = dict(forest=(-1.15, -2.75, '#2F9DF0'), canyon=(-1.15, -2.75, '#22B573'), swamp=(-1.15, -2.95, '#FF7A2E'), meadow=(-1.15, -2.7, '#F0457A'))


def previews(objs):
    portraits(objs, os.path.join(W.GEN, 'icons', 'folk'))
    P.stage(objs)
    trees = [f'land_{k}_giant' for k in PLACE]
    P.bring('land.glb', trees, [(t, -13.5 + i * 9, 4) for i, t in enumerate(trees)])
    for i, (kind, (x, y, roof)) in enumerate(PLACE.items()):
        at = (-13.5 + i * 9 + x, 4 + y)
        tint = M('Roof ' + kind, roof, 0.6)
        for name in ('home_cabin',) + (('home_lights',) if i % 2 else ()):
            c = put(objs, name, *at)
            c.data = c.data.copy()
            for k, mat in enumerate(c.data.materials):
                if mat.name == 'Land cloth':
                    c.data.materials[k] = tint
        stand(objs, FOLK[i], at[0] + 3.2, at[1] - 1.6, 0.25, 1.15, wave=1.9 if i % 2 else 0.0)
    P.bring('hero.glb', None, [(None, -17, -0.5)])
    view(os.path.join(W.PREVIEWS, 'homes.webp'), 36, (1900, 900), (0, 1.6, 2.4))
    for i, f in enumerate(FOLK):
        stand(objs, f, -3 + i * 2, -36, 0.3 - 0.2 * i, 1.0, wave=1.9 if i == 2 else 0.0)
    put(objs, 'folk_bundle', 4.4, -36)
    bpy.data.objects[-1].location.z = 0.4
    view(os.path.join(W.PREVIEWS, 'folk.webp'), 8.6, (1600, 560), (0.6, -35.7, 0.5))


def main():
    reset_scene()
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    if '--install' in argv:  # the portraits of the last --render
        src, dst = os.path.join(W.GEN, 'icons', 'folk'), os.path.join(os.path.dirname(W.PUBLIC_MODELS), 'icons', 'folk')
        os.makedirs(dst, exist_ok=True)
        for f in FOLK:
            if os.path.exists(os.path.join(src, f + '.webp')):
                shutil.copy2(os.path.join(src, f + '.webp'), os.path.join(dst, f + '.webp'))
    P.build_kit(GLB_NAME, os.path.basename(__file__), CONTRACT, BUILDERS, materials(), TRIS_TOTAL, previews)


if __name__ == '__main__':
    P.run(main)
