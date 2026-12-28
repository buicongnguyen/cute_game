"""The scenery that fills the screen: trees, bushes, stones, grass and the planets' plants, made with soft.py.

Run from the repository root:

    blender -b --factory-startup --python art/blender/kit/build_soft.py -- [--only tree_round,rock] [--install | --out DIR]

Without --install it writes one plain GLB per kit file to art/generated/kit/soft (or DIR). With it, the pieces take the
place of the same names in public/assets/models/<file>.glb; then run `npm run art:compress`.
"""
import math
import os
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from mathutils import Vector  # noqa: E402
from mathutils.bvhtree import BVHTree  # noqa: E402
from soft import TAU, Piece, V, outward, swap, unit  # noqa: E402

REPO = os.path.normpath(os.path.join(HERE, '..', '..', '..'))
MODELS = os.path.join(REPO, 'public', 'assets', 'models')

#: material: (colour in full light, how it shades, own glow)
MATERIALS = {
    'Bark': ('#a9643a', 'warm', 0), 'Leaf A': ('#37c244', 'leaf', 0), 'Leaf B': ('#7fe23f', 'leaf', 0),
    'Blossom A': ('#ff64a8', 'pink', 0), 'Blossom B': ('#ffaed0', 'pink', 0), 'Pine A': ('#179250', 'leaf', 0), 'Pine B': ('#36c25c', 'leaf', 0),
    'Berry': ('#8a62ff', 'pink', 0), 'Stem': ('#4fc03c', 'leaf', 0), 'Petal pink': ('#ff6fae', 'pink', 0), 'Petal blue': ('#43b6ff', 'white', 0),
    'Petal violet': ('#a274ff', 'pink', 0), 'Petal white': ('#fffdf4', 'white', 0), 'Flower centre': ('#ffbf2e', 'warm', 0),
    'Grass': ('#56cf3a', 'leaf', 0), 'Rock': ('#bcc2d4', 'stone', 0), 'Step stone': ('#bcc4d6', 'stone', 0),
    'Swamp bark': ('#8a5236', 'warm', 0), 'Swamp leaf A': ('#149068', 'leaf', 0), 'Swamp leaf B': ('#38cc86', 'leaf', 0), 'Moss': ('#9ad13a', 'leaf', 0),
    'Red rock A': ('#e25a34', 'warm', 0), 'Red rock B': ('#ff9e48', 'warm', 0), 'Crystal': (None, 'glow', 0), 'Crystal base': ('#7d74aa', 'stone', 0),
    'Fern A': ('#23ac50', 'leaf', 0), 'Fern B': ('#6fdc44', 'leaf', 0),
    'Jungle bark': ('#a0663e', 'warm', 0), 'Jungle leaf A': ('#1ea848', 'leaf', 0), 'Jungle leaf B': ('#58d848', 'leaf', 0), 'Vine': ('#9be03a', 'leaf', 0),
    'Palm trunk': ('#d6984e', 'warm', 0), 'Palm leaf': ('#3ed456', 'leaf', 0), 'Coconut': ('#7c4c2c', 'warm', 0),
    'Sky rock': ('#d6cef4', 'stone', 0), 'Sky grass': ('#66e04c', 'leaf', 0), 'Coral A': ('#ff2a72', 'pink', 0), 'Coral B': ('#ff7a26', 'warm', 0), 'Coral C': ('#a04cff', 'pink', 0),
    'Snow pine': ('#1f9a7c', 'leaf', 0), 'Snow': ('#fbfdff', 'white', 0), 'Ice': ('#4ccdf4', 'white', 0), 'Ice glow': (None, 'glow', 0), 'Frost rock': ('#8ea6de', 'stone', 0),
    'CTF tree #8a5a3c': ('#a9643a', 'warm', 0), 'CTF tree #6cc85a': ('#7fe23f', 'leaf', 0), 'CTF tree #3e9a42': ('#37c244', 'leaf', 0),
    'CTF rock #b4bac4': ('#bcc2d4', 'stone', 0), 'CTF rock #9aa0ab': ('#a8b0c6', 'stone', 0), 'CTF rock #7fc464': ('#7cd84a', 'leaf', 0),
    'RS #8a5a3c': ('#a9643a', 'warm', 0), 'RS leaf': ('#1f8a3a', 'leaf', 0), 'RS #ff6fae': (None, 'pink', 0),
    'Fruit leaf': ('#3fc048', 'leaf', 0), 'Fruit light': ('#8fe446', 'leaf', 0),
    'Basalt': ('#5a4854', 'dark', 0), 'Lava glow': (None, 'glow', 0),
    'Mushroom cap': ('#ff3a42', 'warm', 0), 'Mushroom spots': ('#fff8ec', 'white', 0), 'Mushroom stem': ('#ffecca', 'warm', 0),
}

#: These were drawn from both sides for no reason.
SINGLE = [m for m in MATERIALS if m.startswith(('CTF', 'RS'))]


# ==================================================================== shared parts
def trunk(p, pts, radii, mat='Bark', n=6, roots=4, flare=.5, turn=.4, tones=None):
    p.tube(pts, radii, mat, n, tones or [.72] + [.95] * (len(pts) - 2) + [.55])
    foot, r = V(*pts[0]), radii[0]
    for i in range(roots):
        a = turn + TAU * i / roots + (p.rng.random() - .5) * .5
        d = V(math.cos(a), 0, math.sin(a))
        reach = r + flare * (.8 + .4 * p.rng.random())
        p.tube([foot + d * r * .55 + V(0, r * 1.25, 0), foot + d * (r + reach) * .55 + V(0, r * .42, 0), foot + d * reach + V(0, -.02, 0)], [r * .5, r * .36, .012], mat, 3, [.9, .82, .7])


def fruit(p, at, r, mat, n=6, m=4, tone=1.0):
    p.ball(at, r, mat, n, m, tone, ao=.6)


# ==================================================================== home
def tree_round():
    p = Piece('tree_round', 4)
    trunk(p, [(0, 0, 0), (.05, .62, .02), (-.06, 1.3, 0), (0, 1.75, 0)], [.27, .19, .17, .15], roots=3, flare=.34)
    p.tube([(-.02, 1.0, .02), (.36, 1.45, .12), (.58, 1.8, .16)], [.10, .085, .05], 'Bark', 5, [.8, .85, .5])
    p.crown([((0, 2.62, 0), (1.02, .84, .98), 9), ((-.82, 2.16, .22), (.62, .54, .60), 5), ((.80, 2.24, -.05), (.60, .52, .60), 5), ((.10, 2.10, .74), (.58, .48, .52), 4)], ['Leaf B', 'Leaf A'], .66, core='Leaf A', points=5, notch=.78)
    return p


def tree_blossom():
    p = Piece('tree_blossom', 9)
    trunk(p, [(0, 0, 0), (-.07, .6, 0), (.07, 1.25, .02), (.02, 1.7, 0)], [.25, .17, .15, .13], roots=3, flare=.32, turn=.9)
    p.tube([(.03, .95, 0), (-.34, 1.4, .10), (-.56, 1.72, .12)], [.09, .075, .04], 'Bark', 5, [.8, .85, .5])
    p.crown([((.06, 2.66, 0), (1.0, .82, .96), 9), ((-.80, 2.26, .10), (.62, .54, .60), 5), ((.74, 2.12, .26), (.60, .50, .58), 5), ((-.12, 2.10, .74), (.54, .46, .50), 4)], ['Blossom B', 'Blossom A'], .66, core='Blossom A', points=5, notch=.80)
    return p


def tree_pine():
    p = Piece('tree_pine', 5)
    trunk(p, [(0, 0, 0), (0, .5, 0), (.02, 1.0, 0)], [.24, .17, .14], roots=3, flare=.28)
    tiers = [(.52, 1.30, 1.02, 10, 'Pine A'), (1.20, 1.10, 1.02, 9, 'Pine A'), (1.88, .84, .98, 8, 'Pine B'), (2.58, .56, 1.20, 7, 'Pine B')]
    for k, (y, r, h, n, mat) in enumerate(tiers):
        skirt(p, (.02 * k, y, 0), r, h, n, mat, spin=.6 * k)
    return p


def skirt(p, at, r, h, n, mat, spin=0.0, droop=.24, tones=(.92, 1.0, .82, .55), snow=None, waist=.52):
    """One tier of a fir: a cone whose hem ends in hanging boughs; `snow`: the material of its upper part."""
    at = V(*at)
    top = at + V(0, h, 0)
    verts, tone, f = [top], [tones[0]], []
    for i in range(n):
        t = spin + TAU * i / n
        verts.append(at + V(math.cos(t) * r * waist, h * .42, math.sin(t) * r * waist))
        tone.append(tones[1])
    for i in range(2 * n):
        t = spin + TAU * (i - .5) / (2 * n)
        tip = i % 2 == 1
        k = r * ((1.0 + .10 * (p.rng.random() - .5)) if tip else .76)
        verts.append(at + V(math.cos(t) * k, -droop * r * (.55 if tip else -.10), math.sin(t) * k))
        tone.append(tones[2] if tip else tones[3])
    up, low = [], []
    for i in range(n):
        j = (i + 1) % n
        a, b, c = 1 + n + 2 * i, 1 + n + 2 * i + 1, 1 + n + (2 * i + 2) % (2 * n)
        up.append((0, 1 + j, 1 + i))
        low += [(1 + i, b, a), (1 + i, c, b), (1 + i, 1 + j, c)]
    verts = np.array(verts)
    nor = np.array([unit(V(v[0] - at[0], r * .55, v[2] - at[2])) for v in verts])
    if snow:
        p.mesh(verts, up, snow, tone, nor)
        p.mesh(verts, low, mat, tone, nor)
    else:
        p.mesh(verts, up + low, mat, tone, nor)
    # the dark inside, seen from below and between the boughs
    ring = [at + V(math.cos(spin + TAU * i / n) * r * .74, .02, math.sin(spin + TAU * i / n) * r * .74) for i in range(n)]
    p.mesh([at + V(0, h * .3, 0)] + ring, [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)], mat, .38, np.tile(V(0, -1, 0), (n + 1, 1)), ao=0)


def bush():
    p = Piece('bush', 6)
    p.crown([((-.10, .30, 0), (.36, .34, .34), 5), ((.34, .20, .12), (.24, .24, .24), 3)], ['Leaf B', 'Leaf A'], .31, core='Leaf A', low=-.1, points=5, high=.62)
    for x, y, z in ((-.22, .54, .22), (.10, .50, .30), (.02, .70, .02), (-.40, .34, .24), (.38, .36, .20)):
        fruit(p, (x, y, z), .052, 'Berry', 5, 3)
    return p


def flowers():
    p = Piece('flowers', 7)
    heads = [((-.17, .30, .06), 'Petal violet'), ((.05, .37, -.10), 'Petal pink'), ((.21, .29, .05), 'Petal blue'), ((.02, .24, .19), 'Petal white')]
    for (x, y, z), mat in heads:
        at = V(x, y, z)
        p.tube([(x * .45, 0, z * .45), at], [.018, .014], 'Stem', 3, [.6, .9])
        up = unit(V(x * .5, 1, z * .5 + .55))
        p.disc(at + up * .012, .105, mat, 15, up, 1.0, star=(1, 1, .46), spin=p.rng.random())
        p.disc(at + up * .03, .038, 'Flower centre', 5, up, dome=.018)
    for i in range(7):
        a = TAU * i / 7 + .3
        p.blade((math.cos(a) * .03, 0, math.sin(a) * .03), (math.cos(a) * .24, .13 + .05 * (i % 2), math.sin(a) * .24), .042, 'Stem', bend=.22, segs=2)
    return p


def tuft():
    p = Piece('tuft', 8)
    for i in range(8):
        a = TAU * i / 8 + .25
        r, h = (.10, .42) if i % 3 == 0 else (.25, .30) if i % 2 else (.18, .36)
        p.blade((math.cos(a) * .03, 0, math.sin(a) * .03), (math.cos(a) * r, h, math.sin(a) * r), .05, 'Grass', bend=.10, segs=2 if i % 2 else 1, tones=(.5, .85, 1))
    return p


def rock():
    p = Piece('rock', 10)
    p.stone((-.14, .16, 0), (.58, .50, .52), 'Rock', 4, bevel=0, seed=5)
    p.stone((.52, .06, .20), (.27, .26, .25), 'Rock', 2, bevel=0, seed=8, sides=5)
    return p


def stone_step():
    p = Piece('stone_step', 11)
    slab(p, (0, 0, 0), .42, .36, .075, 'Step stone', 9)
    return p


def slab(p, at, rx, rz, h, mat, n, lip=.88, rough=.10, low=.62):
    """A worn flat stone: a rounded top, a bevel that catches the light, a dark side."""
    at, rings = V(*at), []
    k = [1 + (p.rng.random() - .5) * 2 * rough for _ in range(n)]
    for q, y in ((lip, 1.0), (1.0, .55), (1.0, -.2)):
        rings.append([at + V(math.cos(TAU * i / n) * rx * q * k[i], h * y, math.sin(TAU * i / n) * rz * q * k[i]) for i in range(n)])
    v = np.array([at + V(0, h * 1.04, 0)] + sum(rings, []))
    f = [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)]
    for q in range(2):
        for i in range(n):
            a, b = 1 + q * n + i, 1 + q * n + (i + 1) % n
            f += [(a, b, a + n), (b, b + n, a + n)]
    p.mesh(v, f, mat, [1.0] + [1.0] * n + [.86] * n + [low] * n, ao=.4)


def cap(p, at, r, h, n, mat, spots, tones=(1.0, .96, .80), under='Mushroom stem', lean=(0, 0), spot=.18, rows=((.30, 0), (.62, .5))):
    at = V(*at)
    L = V(lean[0], 0, lean[1])
    verts, tone = [at + V(0, h, 0) + L * h], [tones[0]]
    for q, (k, y) in enumerate(((.62, .74), (1.0, .14))):
        for i in range(n):
            t = TAU * (i + .5 * q) / n
            verts.append(at + V(math.cos(t) * r * k, h * y, math.sin(t) * r * k) + L * h * y)
            tone.append(tones[1 + q])
    f = [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)]
    for i in range(n):
        j = (i + 1) % n
        f += [(1 + i, 1 + j, 1 + n + i), (1 + j, 1 + n + j, 1 + n + i)]
    p.mesh(verts, f, mat, tone, np.array([unit(v - (at - V(0, h * .35, 0))) for v in verts]))
    rim = [verts[1 + n + i] for i in range(n)]
    p.mesh([at + V(0, h * .22, 0)] + rim, [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)], under, [.45] + [.72] * n, np.tile(V(0, -1, 0), (n + 1, 1)), ao=0)
    k = 0
    for share, off in rows:
        for i in range(spots):
            t = TAU * (i + off) / spots + .4
            y = 1 - share ** 2 * .93
            q = at + V(math.cos(t) * r * share, h * (y * .93 + .02), math.sin(t) * r * share) + L * h * y
            up = unit(q - (at - V(0, h * .45, 0)))
            p.disc(q + up * r * .03, r * spot * (1.0 if k % 2 else .72), 'Mushroom spots', 5, up)
            k += 1


def mushroom():
    p = Piece('mushroom', 12)
    p.tube([(0, 0, 0), (0, .10, 0), (0, .20, 0)], [.085, .062, .055], 'Mushroom stem', 6, [.8, .95, .6])
    cap(p, (0, .16, 0), .20, .19, 9, 'Mushroom cap', 3, rows=((.42, 0), (.80, .5)), spot=.22)
    return p


# ==================================================================== the wilds of home
def tree_swamp():
    p = Piece('tree_swamp', 21)
    p.tube([(0, .55, 0), (.10, 1.05, .04), (-.06, 1.5, 0), (0, 1.9, 0)], [.24, .20, .17, .13], 'Swamp bark', 6, [.8, .95, .9, .5])
    for i in range(5):
        a = TAU * i / 5 + .5
        c, z = math.cos(a), math.sin(a)
        p.tube([(c * .06, .95, z * .06), (c * .46, .62, z * .46), (c * .92, -.02, z * .92)], [.13, .11, .05], 'Swamp bark', 3, [.95, .9, .6])
    p.crown([((0, 2.60, 0), (.98, .74, .96), 7), ((-.86, 2.14, .16), (.56, .46, .56), 3), ((.84, 2.20, .10), (.56, .46, .56), 3), ((.02, 2.02, .76), (.54, .44, .50), 3)], ['Swamp leaf B', 'Swamp leaf A'], .62, core='Swamp leaf A', points=5, notch=.80, droop=.30)
    for i in range(5):
        a = TAU * i / 5 + .5
        r = 1.22 + .12 * (i % 2)
        top = V(math.cos(a) * r, 2.02, math.sin(a) * r * .86)
        p.blade(top, top - V(0, 1.0 + .35 * (i % 3 == 0), 0), .08, 'Moss', side=V(-math.sin(a), 0, math.cos(a)), segs=1, tones=(.7, .9, 1.0), wide=.3)
    return p


def toadstools():
    p = Piece('toadstools', 22)
    for (x, z, h, r, lean), k in zip(((-.06, -.08, .36, .20, (-.10, 0)), (-.16, .24, .20, .145, (-.16, .10)), (.24, .12, .13, .10, (.18, .08))), range(3)):
        top = V(x + lean[0] * h, h, z + lean[1] * h)
        p.tube([(x, 0, z), top], [r * .42, r * .27], 'Mushroom stem', 5, [.8, .8])
        cap(p, top - V(0, r * .16, 0), r, r * .86, 7, 'Mushroom cap', 2 if k else 3, rows=((.44, 0), (.80, .5)) if k < 1 else ((.55, 0),), spot=.22, lean=lean)
    return p


def rock_red():
    p = Piece('rock_red', 23)
    p.stone((0, .16, 0), (1.14, .32, 1.0), 'Red rock A', 0, bevel=0, seed=11, sides=9, taper=.92, dome=0)
    p.stone((-.05, .60, -.03), (.90, .22, .80), 'Red rock B', 0, bevel=0, seed=12, foot=.40, sides=9, taper=.92, dome=0, turn=.3)
    p.stone((-.09, 1.06, -.05), (.76, .26, .66), 'Red rock A', 0, bevel=0, seed=13, foot=.74, sides=8, taper=.86, dome=.60, turn=.7)
    p.stone((-.09, 1.30, -.05), (.60, .14, .52), 'Red rock B', 0, bevel=0, seed=13, foot=1.16, sides=8, taper=.90, dome=0, turn=.7)
    p.stone((1.02, .10, .42), (.28, .26, .26), 'Red rock B', 1, bevel=0, seed=14, sides=5)
    return p


def crystals():
    p = Piece('crystals', 24)
    p.stone((0, .03, 0), (.48, .16, .44), 'Crystal base', 0, dome=.7, taper=.9, bevel=0, seed=6)
    for x, z, dx, dz, h, r in ((0, -.04, 0, 0, 1.12, .16), (-.18, .10, -.30, .10, .62, .115), (.20, .06, .34, .06, .72, .12), (.05, .22, .08, .26, .42, .10), (-.12, -.20, -.18, -.20, .54, .10)):
        p.prism((x, .04, z), (x + dx, h, z + dz), r, 'Crystal', n=6 if r > .15 else 5, point=.30, spin=x * 9)
    return p


def fern():
    p = Piece('fern', 25)
    for i in range(8):
        a = TAU * i / 8 + .2
        low = i % 2 == 0
        frond(p, (math.cos(a) * .03, 0, math.sin(a) * .03), a, .62 if low else .44, .40 if low else .58, .13, 'Fern A' if low else 'Fern B', 2)
    return p


def frond(p, base, a, reach, rise, w, mat, notches, tones=(.50, .92, 1.0), droop=.42, y=None):
    """An arching leaf with notched edges, folded along its rib."""
    base = V(*base)
    d, side = V(math.cos(a), 0, math.sin(a)), V(-math.sin(a), 0, math.cos(a))
    n = notches * 2 + 1
    at = lambda t: base + d * reach * t + V(0, rise * (math.sin(min(1, t * 1.05) * math.pi * .62) - droop * t * t), 0)
    v, tone, f = [at(0)], [tones[0]], []
    for i in range(1, n):
        t = i / n
        k = w * math.sin(math.pi * min(1, t * .85 + .10)) * (1.0 if i % 2 else .52)
        q, back = at(t), at(max(0, t + (.05 if i % 2 else -.03)))
        shade = tones[0] + (tones[1] - tones[0]) * min(1, t * 1.6)
        v += [back - side * k - V(0, k * .35, 0), q, back + side * k - V(0, k * .35, 0)]
        tone += [shade * (1.0 if i % 2 else .82), shade * .84, shade * (1.0 if i % 2 else .82)]
    v.append(at(1))
    tone.append(tones[2])
    f += [(0, 1, 2), (0, 2, 3)]
    for i in range(n - 2):
        q = 1 + i * 3
        f += [(q, q + 3, q + 4), (q, q + 4, q + 1), (q + 1, q + 4, q + 5), (q + 1, q + 5, q + 2)]
    q, last = 1 + (n - 2) * 3, len(v) - 1
    f += [(q, last, q + 1), (q + 1, last, q + 2)]
    v = np.array(v)
    c = np.cross(v[f[2][1]] - v[f[2][0]], v[f[2][2]] - v[f[2][0]])
    if c[1] < 0:
        f = [t[::-1] for t in f]
    out = np.array([unit(d * .35 * (q[0] - base[0] and 1) + V(0, 1, 0) + side * .25 * np.sign((q - base) @ side)) for q in v])
    p.mesh(v, f, mat, tone, out, ao=.35)


# ==================================================================== the bright planets
def jungletree():
    p = Piece('jungletree', 31)
    trunk(p, [(0, 0, 0), (.08, 1.0, 0), (-.06, 2.1, .02), (0, 3.2, 0)], [.34, .24, .20, .16], 'Jungle bark', n=6, roots=5, flare=.50)
    p.tube([(0, 2.2, 0), (.6, 2.75, .2), (1.0, 3.0, .3)], [.12, .09, .05], 'Jungle bark', 4, [.85, .9, .5])
    for (x, y, z), r, h, n, mat, s in (((0, 3.98, 0), 1.30, .92, 8, 'Jungle leaf B', .2), ((0, 3.30, .02), 2.0, .95, 10, 'Jungle leaf A', .5), ((1.15, 2.98, .42), 1.0, .62, 7, 'Jungle leaf B', .9), ((-1.18, 2.88, .34), 1.0, .60, 7, 'Jungle leaf B', 1.7)):
        umbrella(p, (x, y, z), r, h, n, mat, s)
    for i in range(6):
        a = TAU * i / 6 + .35
        top = V(math.cos(a) * 1.62, 3.12, math.sin(a) * 1.55)
        p.blade(top, top - V(0, .7 + .4 * (i % 2), 0), .06, 'Vine', side=V(-math.sin(a), 0, math.cos(a)), segs=1, tones=(.7, .9, 1), wide=.25)
    return p


def umbrella(p, at, r, h, n, mat, spin=0.0):
    """A broad canopy tier: big leaves side by side from the middle out, each folded, over a dark underside."""
    at = V(*at)
    v, tone, f = [at + V(0, h, 0)], [1.0], []
    for i in range(n):
        t = spin + TAU * i / n
        v.append(at + V(math.cos(t) * r * .50, h * .84, math.sin(t) * r * .50))
        tone.append(1.0)
    for i in range(n):
        t = spin + TAU * (i + .5) / n
        v.append(at + V(math.cos(t) * r * .56, h * .60, math.sin(t) * r * .56))
        tone.append(.58)
    for i in range(3 * n):
        q, k = divmod(i, 3)
        t = spin + TAU * (q + (k - 1) * .32) / n
        out = (1.0 + .10 * (p.rng.random() - .5)) if k == 1 else .84
        v.append(at + V(math.cos(t) * r * out, h * (-.04 if k == 1 else .16), math.sin(t) * r * out))
        tone.append(.92 if k == 1 else .74)
    for i in range(n):
        j = (i + 1) % n
        ridge, dip, last = 1 + i, 1 + n + i, 1 + n + (i - 1) % n
        a, b, c = 1 + 2 * n + 3 * i, 1 + 2 * n + 3 * i + 1, 1 + 2 * n + 3 * i + 2
        f += [(0, 1 + j, dip), (0, dip, ridge), (ridge, b, a), (ridge, c, b), (ridge, a, last), (ridge, dip, c)]
    v = np.array(v)
    f = outward(v, f, at - V(0, r, 0))
    p.mesh(v, f, mat, tone, np.array([unit((q - at) * V(1, 0, 1) + V(0, r * .8, 0)) for q in v]))
    ring = [at + V(math.cos(spin + TAU * i / n) * r * .82, h * .12, math.sin(spin + TAU * i / n) * r * .82) for i in range(n)]
    p.mesh([at + V(0, h * .45, 0)] + ring, [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)], mat, .34, np.tile(V(0, -1, 0), (n + 1, 1)), ao=0)


def palm():
    p = Piece('palm', 32)
    pts = [V(.02 + 1.10 * (t ** 1.7), 4.05 * t, 0) for t in np.linspace(0, 1, 8)]
    for i in range(7):
        a, b = pts[i], pts[i + 1]
        r = .27 - .13 * i / 7
        p.tube([a, b + (b - a) * .04], [r * .80, r * 1.08], 'Palm trunk', 6, [.60, 1.0])
    top = pts[-1] + V(.02, .06, 0)
    for i in range(9):
        a = TAU * i / 9 + .15
        frond(p, top, a, 2.0 if i % 2 else 1.75, .52 if i % 2 else .86, .40, 'Palm leaf', 3, tones=(.62, .95, 1.0), droop=1.55)
    for i in range(3):
        a = TAU * i / 3 + .8
        p.ball(top + V(math.cos(a) * .20, -.20, math.sin(a) * .20), .15, 'Coconut', 6, 4)
    return p


def skyrock():
    p = Piece('skyrock', 33)
    p.stone((0, .38, 0), (.88, .50, .86), 'Sky rock', 2, bevel=0, seed=21, sides=8, taper=.92, dome=.74)
    p.stone((.62, .12, .50), (.26, .24, .24), 'Sky rock', 1, bevel=0, seed=22, sides=5)
    blanket(p, (0, .38, 0), (1.0, .60, .98), 'Sky grass', 9, (1.08, .98, .62), .16)
    for x, z, h, r in ((-.10, .10, .52, .085), (.10, .02, .36, .065), (-.26, -.02, .30, .06)):
        p.prism((x, .90, z), (x * 1.5, .90 + h, z * 1.3), r, 'Crystal', n=5, point=.35, spin=x)
    return p


def coral():
    p = Piece('coral', 34)
    foot = V(-.30, 0, .06)
    for i in range(6):
        a = TAU * i / 6 + .3
        q = .17 if i else .02
        mid = foot + V(math.cos(a) * q, .34 + .06 * (i % 2), math.sin(a) * q)
        tip = mid + V(math.cos(a) * .07, .26 + .16 * (i % 3) / 2, math.sin(a) * .06)
        p.tube([foot + V(0, .02, 0), mid, tip], [.085, .06, .035], 'Coral A', 5, [.55, .85, 1.0], cap=True)
    p.ball((.36, .13, .20), (.29, .24, .27), 'Coral B', 8, 5, wob=.07, foot=0)
    fan, n = V(.18, .0, -.26), 9
    ring = [fan + V(math.cos(math.pi * (i / (n - 1)) * 1.1 - .16) * .40 * (1 if i % 2 else .84), .16 + math.sin(math.pi * (i / (n - 1)) * 1.1 - .16) * .52 * (1 if i % 2 else .86), -.05 * math.cos(math.pi * i / (n - 1))) for i in range(n)]
    p.mesh([fan] + ring, [(0, 1 + i + 1, 1 + i) for i in range(n - 1)], 'Coral C', [.45] + [1.0 if i % 2 else .74 for i in range(n)], np.tile(unit(V(0, .4, 1)), (n + 1, 1)), ao=.4)
    return p


# ==================================================================== the harsh planets
def snow_pine():
    p = Piece('snow_pine', 41)
    p.tube([(0, 0, 0), (0, .5, 0), (.02, 1.0, 0)], [.24, .17, .14], 'Bark', 6, [.8, .95, .6])
    for k, (y, r, h, n) in enumerate(((.58, 1.32, 1.10, 10), (1.32, 1.08, 1.06, 9), (2.04, .82, 1.02, 8), (2.74, .54, 1.26, 7))):
        skirt(p, (.02 * k, y, 0), r, h, n, 'Snow pine', spin=.6 * k, snow='Snow', waist=.84)
    drift(p, 0, 0, .46, .13, 8)
    return p


def drift(p, x, z, r, h, n):
    v = [V(x, h, z)] + [V(x + math.cos(TAU * i / n) * r * q, h * y, z + math.sin(TAU * i / n) * r * q) for q, y in ((.6, .74), (1.0, -.1)) for i in range(n)]
    f = [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)]
    for i in range(n):
        a, b = 1 + i, 1 + (i + 1) % n
        f += [(a, b, a + n), (b, b + n, a + n)]
    p.mesh(v, f, 'Snow', [1.0] + [.98] * n + [.72] * n, ao=.7)


def ice_spire():
    p = Piece('ice_spire', 42)
    for x, z, dx, dz, h, r in ((0, 0, .06, 0, 2.76, .30), (-.24, .14, -.24, .10, 1.45, .19), (.27, .10, .28, .08, 1.80, .20), (.06, .32, .08, .24, .86, .15), (-.10, -.26, -.14, -.22, 1.10, .16)):
        spear(p, (x, -.02, z), (x + dx, h, z + dz), r, 'Ice', 'Ice glow', 6 if r > .25 else 5, x * 7 + .4)
    drift(p, 0, .04, .54, .14, 9)
    return p


def spear(p, base, tip, r, body, point, n, spin):
    """A prism with its own point in a second material."""
    base, tip = V(*base), V(*tip)
    d = tip - base
    p.tube([base, base + d * .74], [r * .80, r], body, n, [.55, 1.0], spin=spin)
    q = p.parts.pop()
    p.mesh(q['v'], q['f'], body, q['t'] * np.array([(.80 + .20 * ((i % n) * 3 % n) / (n - 1)) for i in range(len(q['v']))]), flat=True)
    ring = q['v'][-n:]
    v = np.vstack([ring, tip])
    p.mesh(v, outward(v, [(i, (i + 1) % n, n) for i in range(n)], base + d * .8), point, [.86] * n + [1.0], flat=True)


def snow_rock():
    p = Piece('snow_rock', 43)
    p.stone((0, .24, 0), (.88, .50, .78), 'Frost rock', 2, bevel=0, seed=31, sides=8, taper=.86, dome=.5)
    blanket(p, (0, .24, 0), (1.0, .66, .92), 'Snow', 9, (1.04, .94, .46), .16)
    p.stone((.70, .08, .42), (.24, .20, .22), 'Frost rock', 1, bevel=0, seed=33, sides=5)
    return p


def blanket(p, at, half, mat, n, heights, drip):
    """A soft cover over a boulder's top: crown, shoulder and a hem of drips (heights in shares of the stone's)."""
    at, half = V(*at), V(*half)
    v, tone = [at + V(0, half[1] * heights[0], 0)], [1.0]
    for i in range(n):
        t = TAU * i / n
        v.append(at + V(math.cos(t) * .58, heights[1], math.sin(t) * .58) * half)
        tone.append(1.0)
    for i in range(2 * n):
        t = TAU * (i - .5) / (2 * n)
        low = i % 2 == 1
        v.append(at + V(math.cos(t) * (.99 if low else .95), heights[2] - (drip * (1 + p.rng.random()) if low else -.06), math.sin(t) * (.99 if low else .95)) * half)
        tone.append(.80 if low else .66)
    f = [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)]
    for i in range(n):
        j = (i + 1) % n
        a, b, c = 1 + n + 2 * i, 1 + n + 2 * i + 1, 1 + n + (2 * i + 2) % (2 * n)
        f += [(1 + i, b, a), (1 + i, c, b), (1 + i, 1 + j, c)]
    p.mesh(v, f, mat, tone, np.array([unit((q - at) / half) for q in v]), ao=.5)


def lava_rock():
    p = Piece('lava_rock', 44)
    p.stone((-.06, .20, 0), (.74, .66, .70), 'Basalt', 3, bevel=0, seed=41, low=.45, crisp=1, sides=8, taper=.78, dome=.40)
    p.stone((.58, .10, .32), (.30, .28, .28), 'Basalt', 1, bevel=0, seed=42, crisp=1, sides=5)
    p.stone((-.62, .06, .34), (.24, .20, .24), 'Basalt', 1, bevel=0, seed=43, crisp=1, sides=5)
    # the glow in the clefts: ragged cracks from the crown down the sides, wider towards the ground
    body = BVHTree.FromPolygons([Vector(x) for x in p.parts[0]['v']], [tuple(int(i) for i in t) for t in p.parts[0]['f']], all_triangles=True)
    for a0, pts in ((1.05, ((.00, .1), (.22, -.10), (.44, .16), (.66, -.06), (.80, .2))), (2.2, ((.0, .0), (.24, .20), (.48, -.05), (.72, .15))), (.05, ((.0, .1), (.26, -.12), (.5, .1), (.70, 0))), (3.5, ((.0, 0), (.3, .2), (.6, 0))), (4.7, ((.0, 0), (.3, -.2), (.6, .1)))):
        rib = []
        for y, turn in pts:
            t = a0 + turn
            d = Vector((-math.cos(t), 0, -math.sin(t)))
            hit = body.ray_cast(Vector((math.cos(t) * 2 - .06, y, math.sin(t) * 2)), d)
            if hit[0] is not None:
                rib.append((V(*hit[0]) + V(*hit[1]) * .034, V(-math.sin(t), 0, math.cos(t)), V(*hit[1])))
        v, f, nor = [], [], []
        for i, (q, side, n) in enumerate(rib):
            w = .085 * (1 - .90 * i / max(1, len(rib) - 1))
            v += [q - side * w, q + side * w]
            nor += [n, n]
        for i in range(len(rib) - 1):
            k = i * 2
            f += [(k, k + 1, k + 2), (k + 1, k + 3, k + 2)]
        v = np.array(v)
        if len(f) and np.cross(v[f[0][1]] - v[f[0][0]], v[f[0][2]] - v[f[0][0]]) @ nor[0] < 0:
            f = [t[::-1] for t in f]
        if len(f):
            p.mesh(v, f, 'Lava glow', 1.0, np.array(nor), ao=0)
    return p


# ==================================================================== Flag Rush and Rescue
def small_tree(name, seed, wood, leaf, lobes, r, sun=.16):
    p = Piece(name, seed)
    p.tube([(0, 0, 0), (.04, .5, 0), (0, 1.35, 0)], [.24, .16, .12], wood, 5, [.75, .95, .55])
    return p.crown(lobes, leaf, r, points=5, notch=.80, sun=sun)


def ctf_tree():
    return small_tree('ctf_tree', 51, 'CTF tree #8a5a3c', ['CTF tree #6cc85a', 'CTF tree #3e9a42'], [((0, 2.14, 0), (.86, .74, .82), 7), ((-.56, 1.68, .24), (.50, .42, .46), 3), ((.56, 1.74, .16), (.48, .42, .46), 3)], .66)


def ctf_rock():
    p = Piece('ctf_rock', 52)
    p.stone((0, .42, 0), (1.05, .96, 1.0), 'CTF rock #b4bac4', 4, bevel=0, seed=51, sides=8)
    p.stone((.82, .12, .62), (.42, .38, .40), 'CTF rock #9aa0ab', 2, bevel=0, seed=52, sides=6)
    blanket(p, (0, .42, 0), (1.10, 1.06, 1.05), 'CTF rock #7fc464', 8, (1.05, .94, .74), .12)
    return p


def rs_tree():
    return small_tree('rs_tree', 53, 'RS #8a5a3c', ['RS leaf'], [((0, 2.18, 0), (.84, .72, .80), 6), ((-.50, 1.68, .26), (.50, .40, .46), 2), ((.54, 1.72, .14), (.48, .40, .46), 2)], .70, sun=.38)


def rs_bush():
    p = Piece('rs_bush', 54)
    p.crown([((-.18, .52, 0), (.72, .58, .66), 6), ((.62, .36, .16), (.46, .42, .44), 3)], ['RS leaf'], .54, core='RS leaf', low=-.1, points=5, high=.62, sun=.36)
    for x, y, z in ((-.40, .98, .42), (.16, .92, .52), (-.10, 1.22, .10), (.72, .72, .40)):
        up = unit(V(x * .4, 1, .8))
        p.disc((x, y, z), .11, 'RS #ff6fae', 10, up, star=(1, .55), spin=x * 5)
    return p


# ==================================================================== fruit trees: new leaves on the old wood and fruit
def grove(kind, least=0.0):
    def make():
        p = Piece('crop_' + kind, 60 + len(kind))
        p.graft = {'Fruit leaf': 0, 'Fruit light': least}
        p.crown([((.27, 1.05, 0), (.28, .20, .24), 4), ((-.14, 1.07, -.18), (.28, .20, .22), 4), ((-.14, 1.06, .17), (.28, .20, .22), 4), ((.0, 1.18, .0), (.24, .18, .22), 3)], ['Fruit light', 'Fruit leaf'], .22, core='Fruit leaf', points=5, notch=.80, low=.05)
        return p
    make.__name__ = 'crop_' + kind
    return make


def crop_coconut():
    p = Piece('crop_coconut', 71)
    p.graft = {'Fruit leaf': 0, 'Fruit light': 0}
    for i in range(9):
        frond(p, (.14, 1.13, 0), TAU * i / 9 + .15, .64 if i % 2 else .56, .16 if i % 2 else .26, .13, 'Fruit light' if i % 2 else 'Fruit leaf', 2, tones=(.62, .95, 1.0), droop=1.5)
    return p


def crop_grape():
    p = Piece('crop_grape', 72)
    p.graft = {'Fruit leaf': 0}
    for i in range(7):
        x = -.42 + .14 * i
        p.clump((x, 1.10 + .03 * (i % 2), .03 - .05 * (i % 2)), (x * .5, 1, .55 - .6 * (i % 2)), .15, 'Fruit light' if i % 2 else 'Fruit leaf', points=5, notch=.7)
    return p


def crop_pineapple():
    p = Piece('crop_pineapple', 73)
    p.graft = {'Fruit leaf': 0, 'Fruit light': 0}
    for i in range(11):
        a = TAU * i / 11
        p.blade((math.cos(a) * .06, .03, math.sin(a) * .06), (math.cos(a) * .50, .26 + .06 * (i % 2), math.sin(a) * .50), .085, 'Fruit light' if i % 2 else 'Fruit leaf', bend=.18, segs=2)
    for i in range(9):
        a, k = TAU * i / 9, 1.0 if i % 2 else .62
        p.blade((math.cos(a) * .03, .63, math.sin(a) * .03), (math.cos(a) * .20 * k, 1.02 - .10 * (1 - k), math.sin(a) * .20 * k), .055, 'Fruit light' if i % 2 else 'Fruit leaf', bend=.12, segs=2)
    return p


FILES = {
    'scenery.glb': [tree_blossom, tree_round, tree_pine, bush, flowers, tuft, rock, stone_step, mushroom],
    'wilds.glb': [tree_swamp, toadstools, rock_red, crystals, fern],
    'worlds-bright.glb': [jungletree, palm, skyrock, coral],
    'worlds-harsh.glb': [snow_pine, ice_spire, snow_rock, lava_rock],
    'ctf.glb': [ctf_tree, ctf_rock],
    'rescue.glb': [rs_tree, rs_bush],
    'fruit_crops.glb': [grove('apple'), grove('mango'), grove('durian', .004), grove('lychee'), grove('peach'), crop_coconut, crop_grape, crop_pineapple],
}


# ==================================================================== the files
def option(name, default=''):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default


def main():
    only = option('--only').split(',') if '--only' in sys.argv else None
    install = '--install' in sys.argv
    out = option('--out', os.path.join(REPO, 'art', 'generated', 'kit', 'soft'))
    os.makedirs(out, exist_ok=True)
    for file, makers in FILES.items():
        pieces = []
        for make in makers:
            if only and make.__name__ not in only:
                continue
            p = make().light()
            lo, hi = p.size()
            print('MADE %-18s %4d tris  %.2f x %.2f x %.2f m  foot %.2f' % (p.name, p.tris(), *(hi - lo), lo[1]), flush=True)
            pieces.append(p)
        if not pieces:
            continue
        path = os.path.join(out, file)
        # The rest of the file stays: start from the installed one, decoded.
        subprocess.run(['node', os.path.join(REPO, 'art', 'compress-models.mjs'), '--decode', os.path.join(MODELS, file), path], check=True)
        swap(path, pieces, MATERIALS, SINGLE)
        if install:
            shutil.copyfile(path, os.path.join(MODELS, file))
        print('WROTE', path if not install else file, os.path.getsize(path), flush=True)


import numpy as np  # noqa: E402

main()
