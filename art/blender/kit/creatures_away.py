"""The creatures of the other planets, as volumes for sculpt.py (see creatures_home.py for the home world and the words
used here). Each planet's set becomes one file, creatures-<planet>.glb, fetched on the way there. Every design is original."""
import math
from sculpt import Creature, A, TAU, unit
from creatures_home import leg, arm, ears, mouth_line, cheeks, fangs, INK, MAW, TONGUE, IVORY

GLOSS = '#ffffff'


# ---------------------------------------------------------------- parts many of them share
def quad(c, y, xs, zs, r, colour, toe=.07, spread=1.06, high=('chest', 'body'), **kw):
    """Four legs: y the hips' height, xs and zs how far out and ahead (front, back)."""
    for t, s, i in (('fl', -1, 0), ('fr', 1, 0), ('bl', -1, 1), ('br', 1, 1)):
        x, z = xs[i] * s, zs[i]
        leg(c, t, (x, y, z), (x * spread, y * .55, z + (.05 if i else -.04)), (x * spread * 1.03, r[3] * .72, z), r, colour, toe=toe, parent=high[i], **kw)


def ring(c, at, axis, R, r, colour, bone, n=12, sides=5):
    axis = unit(axis)
    u = unit(np_cross(axis, (0, 1, 0) if abs(axis[1]) < .9 else (1, 0, 0)))
    v = np_cross(axis, u)
    c.tube([A(*at) + (u * math.cos(TAU * i / n) + v * math.sin(TAU * i / n)) * R for i in range(n + 1)], [r] * (n + 1), colour, bone, sides, open_=True)


def np_cross(a, b):
    a, b = A(*a), A(*b)
    return A(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def crystal(c, at, to, L, r, colour, bone, n=5):
    d = unit(to)
    at = A(*at)
    c.tube([at - d * L * .1, at + d * L * .55, at + d * L], [r * .72, r, .003], colour, bone, n, flat=True, open_=True)


def flame(c, at, h, r, bone, cols=('#ff4d17', '#ffb21f'), lean=(0, 0, 0), n=7):
    at, l = A(*at), A(*lean)
    c.tube([at, at + A(0, h * .28, 0) + l * .2, at + A(0, h * .62, 0) + l * .6, at + A(0, h, 0) + l], [r * .6, r, r * .52, .003], cols[0], bone, n, open_=True)
    f = A(0, 0, r * .42)
    c.tube([at + f, at + f + A(0, h * .22, 0) + l * .2, at + f * .8 + A(0, h * .42, 0) + l * .45, at + f * .4 + A(0, h * .66, 0) + l * .7], [r * .4, r * .72, r * .36, .003], cols[1], bone, n - 1, open_=True)


def seam(c, at, dirs, r, colour, bone, lift=.004, n=5):
    """A line drawn over the body: where rays from `at` leave it."""
    pts = [c.hit(at, d) + unit(d) * lift for d in dirs]
    c.tube(pts, [r * .5] + [r] * (len(pts) - 2) + [r * .5], colour, bone, n, open_=True)


def shine(c, at, look, w, bone='body'):
    """The white glint of something wet or sugary."""
    c.decal(at, look, w, w * .55, GLOSS, bone, .006, 9, turn=30)
    c.decal(A(*at) + A(w * 1.5, -w * .5, 0), look, w * .35, w * .3, GLOSS, bone, .006, 7)


def wings(c, at, reach, wide, cols, n=5, thick=.05, parent='body', lift=.12, tip=None):
    """Two feathered wings of two bones each, spread."""
    for sd, t in ((-1, 'l'), (1, 'r')):
        p = A(at[0] * sd, at[1], at[2])
        q = p + A(reach * .46 * sd, reach * lift * .46, .02)
        a = c.bone('wing_' + t, parent, p)
        b = c.bone('wing_%s2' % t, a, q)
        w = wide
        c.plate([(0, -w * .55), (0, w * .32), (reach * .22, w * .46), (reach * .48, w * .42), (reach * .48, -w * .60), (reach * .32, -w * .86), (reach * .14, -w * .78)], thick, p, (sd, lift, .02), (0, 0, 1), cols[0], a, belly=thick * .5)
        for i in range(n):
            r = math.radians(-8 + 84 / (n - 1) * i)
            L = reach * (.60 - .055 * i)
            c.plate([(0, -w * .12), (0, w * .13), (L * .78, w * .15), (L, 0), (L * .78, -w * .17)], thick * .6, q + A(-.02 * sd, -.004 * i, w * .30 - i * w * .19), (math.cos(r) * sd, lift, -math.sin(r)), (math.sin(r) * sd, 0, math.cos(r)), (tip or cols[1]) if i % 2 else cols[1] if tip else cols[0], b)


def membrane(c, at, reach, wide, colour, rib, parent='body', lift=.2):
    """Two bat wings of two bones each."""
    for sd, t in ((-1, 'l'), (1, 'r')):
        p = A(at[0] * sd, at[1], at[2])
        q = p + A(reach * .45 * sd, reach * lift, 0)
        a = c.bone('wing_' + t, parent, p)
        b = c.bone('wing_%s2' % t, a, q)
        r1, r2 = unit(q - p), unit(A(sd, -.10, -.12))
        c.plate([(0, -wide * .5), (0, wide * .08), (reach * .5, wide * .10), (reach * .5, -wide * .80), (reach * .26, -wide * .55)], .03, p, r1, (0, 0, 1), colour, a)
        c.plate([(0, -wide * .80), (0, wide * .10), (reach * .62, -wide * .12), (reach * .50, -wide * .62), (reach * .30, -wide * .50), (reach * .22, -wide * .92)], .03, q, r2, (0, 0, 1), colour, b)
        c.tube([p + A(0, .01, wide * .06), q + A(0, .03, wide * .08)], [wide * .09, wide * .07], rib, a, 6)
        c.tube([q + A(0, .03, wide * .08), q + r2 * reach * .62 + A(0, .02, -wide * .12)], [wide * .07, .012], rib, b, 6)
        c.spike(q + A(0, .02, wide * .06), q + A(0, .10, wide * .30), wide * .06, IVORY, b, 5)


def claws3(c, at, r, colour, bone, out=(0, -.3, 1)):
    d = unit(out)
    for i in (-1, 0, 1):
        p = A(*at) + A(i * r * .6, 0, r * .55)
        c.spike(p, p + d * r * .95, r * .22, colour, bone, 5)


# ================================================================ candy
def jelly():
    """A moulded fruit jelly with a cherry on its cream."""
    c = Creature('jelly', tris=1100, cell=.036, blend=.10, shade=.80)
    pink, deep = '#ff9a14', '#d9660a'
    c.bone('head', 'body', (0, .70, 0))
    c.cyl((0, .36, 0), .74, .60, .34, .16, pink, 'body')
    c.cyl((0, .94, 0), .52, .40, .36, .18, pink, 'head')
    for i in range(10):
        a = TAU * (i + .5) / 10
        s, o = math.sin(a), math.cos(a)
        c.cap((s * .66, .14, o * .66), (s * .52, .62, o * .52), .13, .10, pink, 'body', k=.05)
        c.cap((s * .44, .74, o * .44), (s * .33, 1.16, o * .33), .10, .08, pink, 'head', k=.05)
    c.ell((0, 1.34, 0), (.30, .13, .30), '#fff6fb', 'head', k=.03)
    c.ell((0, 1.45, 0), (.17, .10, .17), '#fff6fb', 'head', k=.04)
    c.ball((0, 1.58, .02), .125, '#e8102e', 'head', 10, 7)
    c.tube([(0, 1.68, .02), (.04, 1.80, .0), (.14, 1.88, -.02)], [.016, .014, .018], '#2f8f2a', 'head', 5)
    c.eyes((.21, .92, .4), .10, .15, look=(.34, .05, 1), iris='#ffd23c', angry=.4, brow=deep)
    mouth_line(c, (0, .70, .4), .12, sad=-.4)
    cheeks(c, (.36, .74, .34), .075, '#ff6a4a')
    shine(c, (-.30, 1.12, .2), (-.5, .35, 1), .07, 'head')
    return c


def gummy():
    """A hound of mint gum: every edge round, wet glints on its back."""
    c = Creature('gummy', tris=1300, cell=.03, blend=.10, shade=.78)
    g, light = '#1fdc94', '#a6ffd6'
    c.bone('chest', 'body', (0, .66, .14))
    c.bone('head', 'chest', (0, .92, .42))
    c.bone('jaw', 'head', (0, .82, .62))
    c.ell((0, .66, .20), (.34, .33, .34), g, 'chest')
    c.ell((0, .66, -.30), (.32, .31, .38), g, 'body')
    c.paint(light, 'ell', (0, .36, 0), (.24, .16, .70), only=[g])
    c.ell((0, 1.02, .52), (.40, .35, .34), g, 'head', k=.08)
    c.ell((0, .94, .84), (.22, .17, .18), light, 'head', k=.06)
    c.ell((0, .84, .78), (.17, .09, .16), light, 'jaw', k=.03)
    c.ball((0, 1.02, 1.01), (.08, .062, .05), '#0c6b48', 'head', 8, 5)
    for s, t in ((-1, 'l'), (1, 'r')):
        e = c.bone('ear_' + t, 'head', (.30 * s, 1.24, .46))
        c.cap((.30 * s, 1.24, .46), (.50 * s, .94, .42), .12, .13, '#12b877', e, k=.05)
    c.bone('tail', 'body', (0, .84, -.62))
    c.cap((0, .82, -.60), (0, 1.12, -.86), .13, .12, g, 'tail', k=.08)
    quad(c, .52, (.24, .22), (.30, -.38), (.18, .16, .15, .17), g, toe=.05)
    c.eyes((.18, 1.12, .7), .085, .115, look=(.38, .12, 1), iris='#ff5fb0', angry=.5, brow='#0c8a5c')
    fangs(c, [(.08, .90, .92), (-.08, .90, .92)], .06, .025)
    shine(c, (-.14, .84, -.2), (-.35, 1, .1), .08, 'body')
    shine(c, (-.16, 1.2, .5), (-.3, 1, .45), .06, 'head')
    return c


def lollipop():
    c = Creature('lollipop', tris=900, cell=.034, blend=.06, shade=.78)
    pink, cream, violet = '#10bcd4', '#fff3fa', '#8a4dff'
    c.bone('stem', 'body', (0, .10, 0))
    c.bone('stem2', 'stem', (0, .60, 0))
    c.bone('head', 'stem2', (0, 1.02, 0))
    c.ell((0, .10, 0), (.52, .14, .52), '#e8fbff', 'body', k=.03)
    c.cap((0, .12, 0), (0, .62, 0), .085, .08, cream, ('stem', 'stem2'), k=.05)
    c.cap((0, .62, 0), (0, 1.10, 0), .08, .075, cream, ('stem2', 'head'), k=.03)
    for i in range(5):
        y = .26 + i * .16
        ring(c, (0, y, 0), (.45, 1, 0), .088, .022, pink, 'stem' if y < .6 else 'stem2', 8, 4)
    c.ell((0, 1.58, 0), (.60, .60, .20), pink, 'head', k=.02)
    for sd in (1, -1):
        for arm_ in range(3):  # the swirl, front and back
            pts = []
            for i in range(8):
                r, a = .10 + i * .066, TAU * arm_ / 3 + i * .36
                pts.append(c.hit((math.sin(a) * r, 1.58 + math.cos(a) * r, 0), (0, 0, sd), .6) + A(0, 0, .002 * sd))
            c.tube(pts, [.02, .034, .045, .052, .056, .058, .058, .03], cream, 'head', 4, open_=True)
    ring(c, (0, 1.58, 0), (0, 0, 1), .585, .035, '#7fe6f2', 'head', 18, 5)
    c.ball((0, 1.04, .10), .075, violet, 'head', 8, 5)
    for s in (-1, 1):
        c.plate([(0, -.05), (0, .05), (.26, .15), (.32, 0), (.26, -.15)], .07, (.03 * s, 1.04, .10), (s, .1, .12), (0, 1, 0), violet, 'head', belly=.02)
    for i in range(6):
        a = TAU * i / 6 + .3
        c.plate([(-.06, 0), (.06, 0), (.15, .24), (0, .56), (-.15, .24)], .05, (math.sin(a) * .16, .12, math.cos(a) * .16), (math.cos(a), 0, -math.sin(a)), (math.sin(a), .42, math.cos(a)), '#3fd98a' if i % 2 else '#9cf05a', 'body', bend=-.04, belly=.02)
    for s, t in ((-1, 'l'), (1, 'r')):
        w = c.bone('arm_' + t, 'stem2', (.06 * s, .70, 0))
        c.plate([(-.05, 0), (.05, 0), (.13, .20), (0, .46), (-.13, .20)], .05, (.05 * s, .68, 0), (0, .2, 1), (s, .5, .1), '#3fd98a', w, bend=-.03, belly=.02)
    c.eyes((.20, 1.62, .1), .10, .14, look=(.10, .02, 1), iris='#ffb000', angry=.55, brow='#0a5f78')
    mouth_line(c, (0, 1.36, .1), .11, sad=.5)
    return c


def bunny():
    """A marshmallow with toasted feet."""
    c = Creature('bunny', tris=1000, cell=.034, blend=.09, shade=.80)
    soft, toast, pink = '#fff4ee', '#e8a35c', '#ff7fae'
    c.bone('head', 'body', (0, .86, .04))
    c.cyl((0, .56, 0), .50, .47, .34, .20, soft, 'body')
    c.cyl((0, 1.14, .04), .47, .42, .32, .20, soft, 'head')
    c.paint(toast, 'ell', (0, .14, 0), (.60, .16, .60), only=[soft])
    for s, t in ((-1, 'l'), (1, 'r')):
        leg(c, t, (.24 * s, .30, .04), (.27 * s, .20, .12), (.27 * s, .09, .06), (.17, .14, .13, .16), soft, paw=toast, toe=.20)
        arm(c, t, (.44 * s, .74, .12), (.54 * s, .62, .24), (.46 * s, .54, .36), (.10, .09, .08, .11), soft, parent='body', k=.05)
        e = c.bone('ear_' + t, 'head', (.20 * s, 1.44, 0))
        c.cap((.20 * s, 1.40, 0), (.30 * s, 2.16, -.06), .13, .14, soft, e, k=.05)
        c.decal((.255 * s, 1.80, -.03), (.12 * s, .1, 1), .075, .30, pink, e, .004, 12, turn=-8 * s)
    c.ball((0, .46, -.50), .17, soft, 'body', 9, 6)
    c.ball((0, 1.12, .485), (.06, .045, .04), pink, 'head', 8, 5)
    for s in (-1, 1):
        c.plate([(-.032, 0), (.032, 0), (.03, -.11), (-.03, -.11)], .03, (.034 * s, 1.03, .475), (1, 0, 0), (0, 1, .05), '#ffffff', 'head')
    c.eyes((.20, 1.22, .3), .09, .135, look=(.30, .06, 1), iris='#e0357a', angry=.5, brow='#b5743a')
    cheeks(c, (.33, 1.06, .3), .08)
    return c


def chocobeetle():
    """A praline on six legs: glossy shell, white drizzle, a hazelnut on top."""
    c = Creature('chocobeetle', tris=1250, cell=.032, blend=.06, shade=.70)
    choc, dark, wafer, white = '#7a3816', '#4a1f0e', '#f2b25c', '#fff1da'
    c.bone('head', 'body', (0, .54, .50))
    c.ell((0, .46, -.06), (.58, .22, .66), wafer, 'body', k=.03)
    c.ell((0, .60, -.12), (.62, .46, .70), choc, 'body', k=.03)
    c.carve('box', ((0, .30, -.1), (.9, .06, .9), (0, 0, 0)), wafer, .02)
    c.ell((0, .54, .60), (.34, .27, .28), dark, 'head', k=.05)
    c.tube([(0, .74, .78), (0, .98, 1.02), (0, 1.22, 1.06), (0, 1.38, .98)], [.10, .08, .05, .006], white, 'head', 7, open_=True)
    for s in (-1, 1):
        c.tube([(.20 * s, .44, .82), (.24 * s, .42, 1.00), (.12 * s, .42, 1.12)], [.055, .045, .006], white, 'head', 6, open_=True)
    seam(c, (0, .60, -.12), [(0, .55, 1), (0, 1, .3), (0, 1, -.4), (0, .5, -1)], .018, dark, 'body')
    for j in range(5):  # the drizzle runs to and fro
        z = .38 - j * .21
        seam(c, (0, .5, -.12), [(-1, .55, z), (-.5, 1, z - .05), (0, 1.1, z), (.5, 1, z - .05), (1, .55, z)], .026, white, 'body')
    c.ball((0, 1.10, -.14), (.15, .16, .15), '#d98a34', 'body', 9, 6)
    c.ball((0, 1.05, -.14), (.19, .07, .19), white, 'body', 9, 4)
    for s, t in ((-1, 'l'), (1, 'r')):
        for i, z in enumerate((.28, -.10, -.46)):
            leg(c, '%d%s' % (i, t), (.44 * s, .42, z), (.74 * s, .50, z + (.12, 0, -.12)[i]), (.84 * s, .04, z + (.22, 0, -.22)[i]), (.09, .075, .05, .045), dark, toe=0, k=.03)
    c.eyes((.17, .68, .74), .075, .095, look=(.36, .22, 1), iris='#ffb42e', angry=.6, brow=white)
    return c


def cake():
    c = Creature('cake', tris=2700, cell=.042, blend=.07, shade=.76)
    sponge, cream, pink, berry, choc = '#e9a14a', '#fff6e8', '#ff5fa2', '#f0142f', '#6e3214'
    c.bone('chest', 'body', (0, .86, 0))
    c.bone('head', 'chest', (0, 1.36, 0))
    c.bone('jaw', 'chest', (0, .78, .6))
    c.cyl((0, .74, 0), .84, .80, .34, .08, cream, 'body', k=.02)
    c.cyl((0, .52, 0), .80, .80, .12, .04, sponge, 'body', k=.01)
    c.cyl((0, 1.34, 0), .60, .56, .32, .08, pink, 'head', k=.02)
    for i in range(14):  # icing that runs down
        a = TAU * i / 14
        s, o, L = math.sin(a), math.cos(a), (.16, .30, .20, .36, .14)[i % 5]
        c.cap((s * .82, 1.04, o * .82), (s * .83, 1.04 - L, o * .83), .085, .065, choc, 'body', k=.03)
        if i % 2 == 0:
            c.cap((s * .57, 1.63, o * .57), (s * .58, 1.63 - L * .8, o * .58), .075, .06, cream, 'head', k=.03)
    c.ell((0, 1.64, 0), (.55, .08, .55), cream, 'head', k=.03)
    c.ell((0, 1.07, 0), (.80, .07, .80), choc, 'body', k=.03)
    for i in range(7):
        a = TAU * (i + .5) / 7
        p = A(math.sin(a) * .69, 1.17, math.cos(a) * .69)
        if abs(math.sin(a / 2)) > .3:
            c.ball(p, (.095, .12, .095), berry, 'body', 7, 5)
            c.ball(p + A(0, .11, 0), (.07, .025, .07), '#2fae3a', 'body', 5, 3)
    for i, (x, z, col) in enumerate(((-.30, -.16, '#28b8ff'), (.30, -.16, '#ffd21f'), (0, -.34, '#7be23a'))):
        c.tube([(x, 1.66, z), (x, 2.02, z)], [.045, .045], col, 'head', 7)
        flame(c, (x, 2.02, z), .20, .055, 'head', ('#ff8a1f', '#fff08a'))
    for s, t in ((-1, 'l'), (1, 'r')):
        leg(c, t, (.36 * s, .46, 0), (.40 * s, .28, .08), (.40 * s, .13, .04), (.26, .22, .20, .24), sponge, paw='#8a4a1c', toe=.14)
        arm(c, t, (.78 * s, .92, .10), (1.00 * s, .70, .24), (.94 * s, .52, .46), (.17, .16, .15, .21), sponge, fist=cream, k=.05)
    c.crown((0, 1.70, .02), .28, .25)
    c.eyes((.22, 1.40, .4), .10, .14, look=(.36, .04, 1), iris='#d0246a', angry=.65, brow='#8a1246')
    c.carve('ell', ((0, .82, .86), (.24, .10, .14), (0, 0, 0)), '#6d0f33')
    for x in (-.14, -.05, .05, .14):
        c.spike((x, .915, .80), (x, .83, .81), .036, '#fffdf4', 'body', 4)
    cheeks(c, (.42, 1.22, .36), .08, '#ff9cc0', 'head')
    return c


def gingerbread():
    c = Creature('gingerbread', tris=2500, cell=.04, blend=.10, shade=.72)
    cookie, dark, icing = '#f7b04a', '#b5651d', '#fffaf0'
    c.bone('chest', 'body', (0, .92, 0))
    c.bone('head', 'chest', (0, 1.42, .04))
    c.ell((0, .78, 0), (.46, .42, .32), cookie, 'body', k=.14)
    c.ell((0, 1.12, 0), (.50, .38, .33), cookie, 'chest', k=.16)
    c.ell((0, 1.80, .06), (.56, .50, .36), cookie, 'head', k=.12)
    for s, t in ((-1, 'l'), (1, 'r')):
        leg(c, t, (.28 * s, .58, 0), (.34 * s, .34, .06), (.34 * s, .13, .02), (.27, .23, .21, .24), cookie, toe=.14)
        arm(c, t, (.48 * s, 1.20, .02), (.80 * s, .98, .08), (.98 * s, .72, .20), (.20, .18, .17, .23), cookie)
        ring(c, (.34 * s, .20, .03), (0, 1, 0), .245, .034, icing, 'leg_%s3' % t, 12, 5)
        ring(c, (.94 * s, .78, .17), (.5 * s, -.75, .35), .205, .034, icing, 'arm_%s2' % t, 12, 5)
    for i in range(3):
        c.ball(c.hit((0, .72 + i * .24, 0), (0, .05, 1)), (.075, .075, .055), ('#ff2f55', '#2fcf5a', '#28a8ff')[i], 'body' if i == 0 else 'chest', 9, 5)
    # a bow of ribbon at the neck
    for s in (-1, 1):
        c.plate([(0, -.05), (0, .05), (.25, .15), (.29, 0), (.25, -.15)], .09, (.03 * s, 1.40, .37), (s, .05, .05), (0, 1, 0), '#ff2f55', 'chest', belly=.03)
    c.ball((0, 1.40, .40), .075, '#ffcf2e', 'chest', 8, 5)
    pts = []
    for i in range(19):  # icing round the face, in waves
        a = TAU * i / 18
        pts.append(c.hit((0, 1.80, .10), (math.sin(a), math.cos(a) * .92, .62 + .10 * math.sin(a * 9)), .8))
    c.tube(pts, [.028] * 19, icing, 'head', 5, open_=True)
    c.crown((0, 2.20, .04), .30, .25)
    c.eyes((.20, 1.86, .3), .09, .12, look=(.22, .04, 1), iris='#3fae2a', angry=.7, brow=icing)
    mouth_line(c, (0, 1.60, .3), .20, icing, sad=-.3, r=.026)
    cheeks(c, (.34, 1.68, .3), .08, '#ff7f8f')
    return c


def jellyqueen():
    c = Creature('jellyqueen', tris=2800, cell=.042, blend=.10, shade=.80)
    sea, deep, pearl, pink = '#22dcb8', '#0fa890', '#fff6ea', '#ff5fa8'
    c.bone('chest', 'body', (0, .72, 0))
    c.bone('head', 'chest', (0, 1.22, 0))
    c.cyl((0, .34, 0), .84, .62, .32, .16, sea, 'body')
    c.cyl((0, .92, 0), .60, .40, .34, .16, sea, 'chest')
    c.ell((0, 1.58, .02), (.50, .46, .46), sea, 'head', k=.10)
    for i in range(12):  # the skirt's scallops
        a = TAU * i / 12
        s, o = math.sin(a), math.cos(a)
        c.ell((s * .78, .13, o * .78), (.21, .13, .21), pink if i % 2 else deep, 'body', k=.03)
        c.ell((s * .54, .66, o * .54), (.15, .09, .15), pearl, 'chest', k=.03)
    for i in range(9):
        a = math.radians(-100 + 25 * i)
        c.ball(c.hit((0, 1.20, 0), (math.sin(a), .0, math.cos(a))), .052, '#ffffff', 'chest', 7, 4)
    c.ball((0, 1.10, .47), .085, pink, 'chest', 8, 6)
    for s, t in ((-1, 'l'), (1, 'r')):
        arm(c, t, (.40 * s, 1.06, .06), (.68 * s, .94, .18), (.74 * s, 1.10, .40), (.10, .09, .085, .12), sea, parent='chest', k=.05)
        e = c.bone('ear_' + t, 'head', (.42 * s, 1.66, -.02))
        c.chain([(.42 * s, 1.66, -.04), (.62 * s, 1.36, -.06), (.56 * s, 1.04, .0)], [.17, .15, .07], deep, [e], k=.08)
    c.tube([(.74, .78, .44), (.76, 1.60, .46)], [.028, .028], '#ffc21f', 'arm_r2', 6)
    c.ball((.76, 1.68, .46), .11, pink, 'arm_r2', 8, 6)
    c.crown((0, 1.98, .0), .31, .27, gem='#ff2d8e')
    c.eyes((.19, 1.62, .3), .10, .15, look=(.34, .03, 1), iris='#ff3f97', angry=.45, brow='#0a7a68')
    for s in (-1, 1):  # lashes
        for j in range(2):
            p = c.hit((.27 * s, 1.72 - j * .06, .3), (.55 * s, .05, 1), .4)
            c.spike(p, p + A(.10 * s, .05 - j * .03, .03), .016, INK, 'head', 4)
    mouth_line(c, (0, 1.40, .3), .08, '#a3125a', sad=-.6, r=.02)
    cheeks(c, (.32, 1.46, .3), .075)
    shine(c, (-.28, 1.86, .1), (-.5, .6, 1), .08, 'head')
    shine(c, (-.42, .60, .3), (-.6, .3, 1), .09, 'body')
    return c


# ================================================================ ice
def snowball():
    """It rolls, so there is a pattern all round it."""
    c = Creature('snowball', tris=900, cell=.036, blend=.05, shade=.80)
    snow, blue = '#f7fcff', '#7cc8ff'
    c.ell((0, .62, 0), .60, snow, 'body')
    for d in ((0, 1, -.2), (.9, -.3, -.5), (-.9, -.3, -.5), (0, -.2, -1), (.75, .7, -.3), (-.75, .7, -.3), (.55, -.85, .1), (-.55, -.85, .1)):
        u = unit(d)
        c.ell(A(0, .62, 0) + u * .50, .17, blue, 'body', k=.02)
    for i, d in enumerate(((.5, 1, .3), (-.5, 1, .3), (.95, .1, .1), (-.95, .1, .1), (0, .4, -1), (.5, -.3, -.9), (-.5, -.3, -.9), (0, -1, .1))):
        c.ball(A(0, .62, 0) + unit(d) * .60, .065, '#ff2f5e' if i % 2 else '#ff8a1f', 'body', 7, 5)
    c.spike((0, .60, .56), (0, .57, .96), .085, '#ff7a14', 'body', 8)
    c.eyes((.21, .76, .3), .095, .135, look=(.30, .12, 1), iris='#1f7ae0', angry=.6, brow='#2a5fa8', bone='body')
    mouth_line(c, (0, .42, .4), .14, '#2a4a80', 'body', sad=.5, r=.016)
    cheeks(c, (.38, .56, .3), .07, '#ff9cc0', 'body')
    return c


def penguin():
    c = Creature('penguin', tris=1300, cell=.032, blend=.08, shade=.70)
    navy, white, sun, red = '#2b4f9e', '#fbfdff', '#ff9d14', '#f0263c'
    c.bone('chest', 'body', (0, .62, 0))
    c.bone('head', 'chest', (0, 1.08, .02))
    c.ell((0, .60, -.02), (.46, .50, .42), navy, 'body')
    c.ell((0, 1.22, .02), (.38, .34, .35), navy, 'head', k=.12)
    c.ell((0, .56, .14), (.36, .40, .32), white, 'body', k=.02)
    for s in (-1, 1):
        c.ell((.14 * s, 1.22, .20), (.18, .20, .18), white, 'head', k=.03)
    c.tube([(0, 1.17, .34), (0, 1.15, .50), (0, 1.10, .60)], [.10, .07, .006], sun, 'head', 7, open_=True)
    for s, t in ((-1, 'l'), (1, 'r')):
        leg(c, t, (.20 * s, .30, .02), (.22 * s, .18, .07), (.22 * s, .07, .04), (.13, .10, .08, .11), navy, paw=sun, toe=.22)
        a = c.bone('arm_' + t, 'chest', (.42 * s, .88, 0))
        c.chain([(.40 * s, .88, 0), (.60 * s, .64, .02), (.66 * s, .40, .06)], [.10, .11, .05], navy, [a], k=.06)
    c.bone('tail', 'body', (0, .28, -.38))
    c.cap((0, .30, -.36), (0, .20, -.60), .12, .04, navy, 'tail', k=.06)
    # a warrior: helmet with horns, and a scarf
    c.ell((0, 1.40, .0), (.37, .24, .35), '#ffc21f', 'head', k=.015)
    ring(c, (0, 1.40, .0), (0, 1, 0), .375, .04, '#d98a0c', 'head', 14, 5)
    for s in (-1, 1):
        c.tube([(.30 * s, 1.50, 0), (.50 * s, 1.58, 0), (.58 * s, 1.80, .02)], [.09, .07, .006], IVORY, 'head', 7, open_=True)
    c.torus((0, .98, .02), .33, .075, red, 'chest', k=.02)
    b = c.bone('scarf', 'chest', (.24, .96, .28))
    c.plate([(-.07, 0), (.07, 0), (.09, -.34), (-.05, -.34)], .05, (.24, .96, .32), (1, 0, -.3), (0, 1, 0), red, b)
    c.eyes((.15, 1.24, .3), .075, .10, look=(.30, .04, 1), iris='#1f8ae0', angry=.6, brow=navy)
    return c


def icebloom():
    c = Creature('icebloom', tris=1000, cell=.032, blend=.07, shade=.76)
    ice, deep, white = '#ff6fb5', '#d92f86', '#fff2fa'
    pts = [(0, .06, 0), (0, .46, -.10), (0, .86, -.06), (0, 1.20, .06)]
    prev = 'body'
    for i, p in enumerate(pts[:3]):
        prev = c.bone('stem%s' % ('' if i == 0 else i + 1), prev, p)
    c.bone('head', 'stem3', pts[3])
    c.bone('jaw', 'head', (0, 1.42, .02))
    c.chain(pts, [.16, .11, .10, .13], '#2fb6a8', ['stem', 'stem2', 'stem3', 'head'], k=.05)
    c.ell((0, 1.54, .14), (.42, .40, .40), white, 'head', k=.05)
    c.ell((0, 1.36, .22), (.37, .22, .36), ice, 'jaw', k=.03)
    c.carve('ell', ((0, 1.42, .48), (.33, .11, .36), (-6, 0, 0)), '#7a1048')
    for i in range(7):
        a = math.radians(-60 + 20 * i)
        x, z = math.sin(a) * .30, .16 + math.cos(a) * .33
        c.spike((x, 1.51, z), (x, 1.38, z + .01), .038, white, 'head', 4)
    for i in range(9):
        a = TAU * i / 9
        out = A(math.sin(a), math.cos(a), -.16)
        crystal(c, A(math.sin(a) * .30, 1.56 + math.cos(a) * .30, -.04), out, .56 if i % 2 else .42, .13, ice if i % 2 else deep, 'head', 4)
    for i in range(6):
        a = TAU * i / 6 + .3
        crystal(c, (math.sin(a) * .12, .06, math.cos(a) * .12), (math.sin(a), .42, math.cos(a)), .60, .12, deep if i % 2 else ice, 'body', 4)
    for s, t in ((-1, 'l'), (1, 'r')):
        w = c.bone('arm_' + t, 'stem2', (.06 * s, .72, -.08))
        crystal(c, (.05 * s, .70, -.08), (s, .5, .2), .50, .10, ice, w, 4)
    c.eyes((.18, 1.70, .3), .085, .115, look=(.36, .26, 1), iris='#1f7ae0', angry=.6, brow='#8f1a5c')
    return c


def seal():
    """Plump as a rice cake; it gallops on its belly."""
    c = Creature('seal', tris=1250, cell=.034, blend=.10, shade=.76)
    blue, pale, dark = '#8a4f30', '#ffe9cc', '#5a2f1c'
    c.bone('chest', 'body', (0, .50, .20))
    c.bone('head', 'chest', (0, .82, .46))
    c.bone('jaw', 'head', (0, .78, .66))
    c.bone('tail', 'body', (0, .34, -.52))
    c.ell((0, .44, -.12), (.50, .42, .62), blue, 'body')
    c.cap((0, .52, .22), (0, .84, .48), .40, .32, blue, ('chest', 'head'))
    c.ell((0, .98, .56), (.36, .32, .33), blue, 'head', k=.06)
    c.cap((0, .34, -.50), (0, .20, -.98), .28, .10, blue, 'tail')
    c.paint(pale, 'ell', (0, .20, .22), (.40, .40, .72), only=[blue])
    for s in (-1, 1):
        c.ell((.09 * s, .88, .84), (.13, .10, .11), pale, 'head', k=.03)
        c.plate([(-.05, 0), (.06, 0), (.18, .20), (.12, .38), (-.02, .30)], .07, (.05 * s, .20, -.96), (s, 0, -.3), (.45 * s, 0, -1), dark, 'tail', belly=.02)
        for j in range(2):
            c.tube([(.14 * s, .88 - j * .05, .92), (.38 * s, .92 - j * .12, .90)], [.012, .004], dark, 'head', 4, open_=True)
        c.decal((.24 * s, .7, -.2), (.7 * s, .8, -.1), .09, .11, dark, 'body', .004, 9)
        c.decal((.14 * s, .7, -.4), (.4 * s, .9, -.4), .07, .08, dark, 'body', .004, 9)
    c.ell((0, .80, .78), (.10, .06, .09), pale, 'jaw', k=.02)
    c.ball((0, .97, .93), (.06, .045, .04), INK, 'head', 8, 5)
    for s, t in ((-1, 'l'), (1, 'r')):
        a = c.bone('arm_' + t, 'chest', (.38 * s, .36, .22))
        c.chain([(.36 * s, .36, .22), (.60 * s, .18, .30), (.80 * s, .07, .38)], [.14, .12, .06], dark, [a], k=.05)
        c.tube([(.08 * s, .84, .90), (.09 * s, .66, .95)], [.034, .006], IVORY, 'head', 5, open_=True)
    c.eyes((.17, 1.06, .7), .085, .115, look=(.34, .14, 1), iris='#2a6fd8', angry=.5, brow=dark)
    cheeks(c, (.28, .92, .7), .06)
    return c


def bird(c, y, body, chest, r=(.40, .46, .42), head=.36, z=.10):
    """An upright bird's body; returns the head's centre."""
    c.bone('head', 'body', (0, y + r[1] * .62, .04))
    c.ell((0, y, 0), r, body, 'body')
    c.ell((0, y - .04, r[2] * .34), (r[0] * .80, r[1] * .84, r[2] * .74), chest, 'body', k=.02)
    top = A(0, y + r[1] + head * .52, z)
    c.ell(top, (head, head * .92, head * .92), body, 'head', k=.10)
    return top


def talons(c, x, y, colour, length=.22, n='lr'):
    for s, t in zip((-1, 1), n):
        l = c.bone('leg_' + t, 'body', (x * s, y, .02))
        c.tube([(x * s, y + .05, .02), (x * s, y - length, .04)], [.075, .045], colour, l, 6)
        for i in (-1, 0, 1):
            c.spike((x * s, y - length, .04), (x * s + i * .09, y - length - .06, .20 - abs(i) * .03), .035, colour, l, 5)


def owl():
    c = Creature('owl', tris=1100, cell=.03, blend=.08, shade=.78)
    white, grey, sun = '#fdfdff', '#d98a2b', '#ffae14'
    h = bird(c, .80, white, white)
    for i in range(3):
        for j in range(5):
            a = math.radians(-50 + 25 * j + (12 if i % 2 else 0))
            c.decal((0, .62 + i * .16, 0), (math.sin(a), -.05, math.cos(a)), .045, .032, grey, 'body', .004, 6)
    for s in (-1, 1):
        c.ell(h + A(.15 * s, .0, .16), (.19, .20, .16), '#fff6e6', 'head', k=.02)
    c.paint(grey, 'ell', h + A(0, .30, -.10), (.30, .16, .34), only=[white])
    ears(c, (.20, h[1] + .22, h[2]), (.34, h[1] + .50, h[2] - .04), .10, grey)
    c.tube([h + A(0, .0, .31), h + A(0, -.06, .42), h + A(0, -.16, .40)], [.055, .05, .005], sun, 'head', 6, open_=True)
    wings(c, (.32, .98, -.04), 1.30, .46, (white, grey), 5, tip='#ffe0a0')
    c.bone('tail', 'body', (0, .50, -.34))
    for i in (-1, 0, 1):
        c.plate([(-.05, 0), (.05, 0), (.09, .30), (0, .38), (-.09, .30)], .04, (i * .10, .52, -.32), (1, 0, 0), (i * .3, -.25, -1), grey if i else white, 'tail')
    talons(c, .15, .42, sun, .12)
    c.eyes((.15, h[1] + .02, h[2] + .2), .10, .115, look=(.22, .06, 1), iris='#ffb81f', angry=.7, brow=grey)
    return c


def yeti():
    c = Creature('yeti', tris=2500, cell=.042, blend=.12, shade=.78)
    fur, blue, dark, horn = '#fff3da', '#4f78dc', '#2f4aa8', '#ffcf6a'
    c.bone('chest', 'body', (0, .98, 0))
    c.bone('head', 'chest', (0, 1.50, .18))
    c.bone('jaw', 'head', (0, 1.50, .40))
    c.ell((0, .78, -.02), (.58, .50, .50), fur, 'body', k=.14)
    c.ell((0, 1.22, 0), (.64, .48, .48), fur, 'chest', k=.18)
    c.ell((0, 1.72, .20), (.46, .44, .38), fur, 'head', k=.14)
    c.ell((0, 1.70, .38), (.33, .31, .26), blue, 'head', k=.02)
    c.ell((0, 1.50, .44), (.25, .13, .20), blue, 'jaw', k=.03)
    c.carve('ell', ((0, 1.545, .66), (.19, .055, .12), (0, 0, 0)), '#1c2a6a')
    c.ball((0, 1.70, .65), (.08, .055, .05), dark, 'head', 8, 5)
    for s in (-1, 1):
        c.spike((.13 * s, 1.52, .60), (.14 * s, 1.67, .64), .036, '#ffffff', 'jaw', 5)
        c.tube([(.34 * s, 1.96, .14), (.60 * s, 2.04, .12), (.70 * s, 2.30, .16)], [.12, .09, .006], horn, 'head', 8, open_=True)
        for y, z, L in ((1.50, .02, .30), (1.34, -.20, .28), (1.56, -.22, .26)):  # shaggy shoulders
            c.spike((.46 * s, y, z), (.84 * s, y - .16, z - .04), .15, fur, 'chest', 6)
    for i in range(5):
        a = math.radians(-60 + 30 * i)
        c.spike((math.sin(a) * .34, 1.34, .34 * math.cos(a) + .06), (math.sin(a) * .36, 1.02, .50 * math.cos(a) + .06), .13, fur, 'chest', 6)
    c.paint('#ffdca6', 'ell', (0, .80, .46), (.32, .40, .24), only=[fur])
    for s, t in ((-1, 'l'), (1, 'r')):
        leg(c, t, (.31 * s, .56, .02), (.37 * s, .32, .10), (.36 * s, .11, .04), (.31, .25, .21, .23), fur, paw=blue, toe=.22, claws=IVORY)
        arm(c, t, (.58 * s, 1.30, .04), (.82 * s, .90, .12), (.80 * s, .50, .28), (.25, .24, .21, .25), fur, fist=blue, claws=IVORY)
    for i in range(5):  # a crown of ice
        a = math.radians(-60 + 30 * i)
        crystal(c, (math.sin(a) * .26, 2.06, .12 + math.cos(a) * .20), (math.sin(a) * .5, 1, .1), .38 if i == 2 else .28, .085, '#58d4ff' if i % 2 else '#1f9cf0', 'head', 5)
    c.eyes((.15, 1.80, .5), .078, .10, look=(.24, .06, 1), iris='#ffd23c', angry=.75, brow='#ffffff')
    return c


def mammoth():
    c = Creature('mammoth', tris=2700, cell=.044, blend=.12, shade=.68)
    fur, dark, skin = '#8f431c', '#5a2410', '#e0955a'
    c.bone('chest', 'body', (0, .96, .30))
    c.bone('head', 'chest', (0, 1.20, .74))
    c.ell((0, .98, -.16), (.58, .52, .62), fur, 'body', k=.14)
    c.ell((0, 1.10, .34), (.58, .56, .48), fur, 'chest', k=.18)
    c.ell((0, 1.40, .86), (.46, .46, .40), fur, 'head', k=.10)
    c.ell((0, 1.76, .80), (.34, .24, .30), dark, 'head', k=.08)
    for i in range(5):  # a fringe
        a = math.radians(-52 + 26 * i)
        c.spike((math.sin(a) * .30, 1.80, .80 + math.cos(a) * .26), (math.sin(a) * .44, 1.50, .84 + math.cos(a) * .42), .12, dark, 'head', 6)
    for s in (-1, 1):  # the coat hangs in locks
        for z in (.50, .22, -.08, -.38, -.62):
            c.spike((.46 * s, .92, z), (.60 * s, .40, z - .03), .17, dark if z in (.22, -.38) else fur, 'chest' if z > .1 else 'body', 6)
    prev = 'head'
    pts = [(0, 1.30, 1.20), (0, 1.00, 1.42), (0, .66, 1.48), (0, .40, 1.62)]
    for i in range(3):
        prev = c.bone('trunk%s' % ('' if i == 0 else i + 1), prev, pts[i])
    c.chain([(0, 1.36, 1.10)] + pts, [.24, .20, .15, .115, .10], skin, ['head', 'trunk', 'trunk2', 'trunk3', 'trunk3'], k=.06)
    for s, t in ((-1, 'l'), (1, 'r')):
        c.tube([(.24 * s, 1.16, 1.14), (.40 * s, .82, 1.40), (.38 * s, .80, 1.72), (.24 * s, 1.02, 1.92)], [.10, .095, .07, .006], '#fff4d2', 'head', 8, open_=True)
        e = c.bone('ear_' + t, 'head', (.42 * s, 1.50, .72))
        c.plate([(-.04, .10), (.12, .22), (.34, .14), (.38, -.12), (.22, -.36), (.02, -.22)], .09, (.40 * s, 1.46, .72), (s, 0, -.35), (0, 1, 0), fur, e, belly=.02)
    quad(c, .66, (.36, .36), (.42, -.46), (.27, .24, .22, .25), fur, toe=.04, paw=dark)
    c.bone('tail', 'body', (0, 1.06, -.74))
    c.tube([(0, 1.08, -.72), (0, .86, -.92), (0, .66, -.94)], [.05, .035, .03], fur, 'tail', 6)
    c.ball((0, .60, -.94), (.07, .11, .07), dark, 'tail', 6, 5)
    c.crown((0, 1.94, .80), .28, .25)
    c.eyes((.20, 1.46, 1.06), .078, .10, look=(.44, .06, 1), iris='#38b0ff', angry=.6, brow=dark)
    return c


def frostowl():
    c = Creature('frostowl', tris=2300, cell=.038, blend=.10, shade=.76)
    sky, white, deep, sun = '#e6f3ff', '#ffffff', '#2a5fd0', '#ffb81f'
    h = bird(c, .86, sky, white, (.54, .58, .52), .48, .12)
    for i in range(4):
        for j in range(5):
            a = math.radians(-44 + 22 * j + (11 if i % 2 else 0))
            c.decal((0, .56 + i * .17, 0), (math.sin(a), -.05, math.cos(a)), .055, .038, '#8fd4ff', 'body', .004, 6)
    for s in (-1, 1):
        c.ell(h + A(.20 * s, .0, .20), (.25, .27, .22), white, 'head', k=.02)
    ears(c, (.26, h[1] + .30, h[2]), (.50, h[1] + .72, h[2] - .06), .15, deep)
    c.tube([h + A(0, .0, .42), h + A(0, -.08, .56), h + A(0, -.22, .52)], [.075, .065, .005], sun, 'head', 7, open_=True)
    wings(c, (.42, 1.10, -.06), 2.10, .66, (sky, deep), 6, .07, tip='#8fd4ff')
    c.bone('tail', 'body', (0, .50, -.44))
    for i in range(-2, 3):
        c.plate([(-.06, 0), (.06, 0), (.11, .46), (0, .58), (-.11, .46)], .05, (i * .12, .54, -.40), (1, 0, 0), (i * .28, -.18, -1), deep if i % 2 else sky, 'tail')
    talons(c, .22, .40, sun, .16)
    for i in range(5):
        a = math.radians(-56 + 28 * i)
        crystal(c, h + A(math.sin(a) * .24, .36, math.cos(a) * .16), (math.sin(a) * .5, 1, .12), .46 if i == 2 else .32, .095, '#dff8ff' if i % 2 else '#7fe4ff', 'head', 5)
    c.eyes((.19, h[1] + .02, h[2] + .3), .125, .145, look=(.22, .06, 1), iris='#ffc21f', angry=.75, brow=deep)
    return c


# ================================================================ lava
def slime(cid, small=False):
    c = Creature(cid, tris=1000 if not small else 700, cell=.034, blend=.10, shade=.78)
    hot, sun, crust = '#ff5312', '#ffc21f', '#43283c'
    c.bone('head', 'body', (0, .60, 0))
    c.ell((0, .46, 0), (.68, .46, .66), hot, 'body')
    c.ell((0, .68, .02), (.62, .54, .60), hot, 'head', k=.2)
    c.paint(sun, 'ell', (0, .06, 0), (.90, .22, .88), only=[hot])
    for i in range(5):
        a = TAU * i / 5 + .5
        c.cap((math.sin(a) * .56, .26, math.cos(a) * .56), (math.sin(a) * .74, .08, math.cos(a) * .74), .15, .09, sun, 'body', k=.06)
    if small:
        for x, z, h in ((-.14, .02, .30), (.14, .02, .30), (0, -.10, .40)):
            flame(c, (x, 1.14, z), h, .10, 'head', ('#ff7a1f', '#fff08a'))
    else:  # it carries cooled rock on its back, and burns between the plates
        for x, y, z, r in ((.30, 1.08, -.06, .20), (-.30, 1.10, -.04, .21), (0, 1.04, -.36, .24), (-.46, .78, -.26, .19), (.46, .74, -.28, .19), (.02, .66, -.56, .20)):
            c.ell((x, y, z), (r, r * .60, r), crust, 'head', turn=(z * 60, 0, -x * 70), k=.012)
        for x, z, h in ((-.10, .06, .34), (.12, .04, .42), (0, -.14, .36)):
            flame(c, (x, 1.14, z), h, .10, 'head')
    c.eyes((.20, .84, .3), .10, .14, look=(.32, .08, 1), iris='#8a0f1c', angry=.6, brow=crust)
    mouth_line(c, (0, .56, .4), .16, '#7a0f14', sad=-.35, r=.022)
    shine(c, (-.30, .96, .2), (-.6, .4, 1), .06, 'head')
    return c


def firelizard():
    """As red as a chilli, and as hot."""
    c = Creature('firelizard', tris=1200, cell=.03, blend=.08, shade=.70)
    red, sun, dark = '#ff3a1a', '#ffcf3c', '#b8140c'
    c.bone('chest', 'body', (0, .52, .26))
    c.bone('head', 'chest', (0, .72, .62))
    c.bone('jaw', 'head', (0, .66, .76))
    c.ell((0, .52, .22), (.32, .28, .36), red, 'chest')
    c.ell((0, .50, -.26), (.31, .26, .40), red, 'body')
    c.paint(sun, 'ell', (0, .24, .1), (.24, .18, .85), only=[red])
    c.cap((0, .62, .40), (0, .84, .68), .23, .24, red, ('chest', 'head'))
    c.ell((0, .92, .74), (.32, .25, .28), red, 'head', k=.06)
    c.cap((0, .86, .92), (0, .82, 1.18), .19, .13, red, 'head', k=.05)
    c.cap((0, .72, .84), (0, .71, 1.10), .16, .10, sun, 'jaw', k=.02)
    prev = 'body'
    pts = [(0, .50, -.58), (0, .52, -.92), (0, .74, -1.22)]
    for i in range(2):
        prev = c.bone('tail%s' % ('' if i == 0 else 2), prev, pts[i])
    c.chain(pts, [.22, .14, .08], red, ['tail', 'tail2', 'tail2'], k=.08)
    flame(c, (0, .70, -1.22), .52, .16, 'tail2', lean=(0, 0, -.10))
    for i, (z, y, h, b) in enumerate(((.66, 1.12, .32, 'head'), (.40, .92, .30, 'chest'), (.12, .76, .28, 'chest'), (-.16, .72, .26, 'body'), (-.44, .68, .22, 'body'))):
        flame(c, (0, y - .06, z), h, .085, b, ('#ff8a14', '#ffe14a'), (0, 0, -.12), 6)
    quad(c, .44, (.30, .30), (.30, -.40), (.15, .12, .10, .12), red, toe=.12, spread=1.35, claws=IVORY)
    for s in (-1, 1):
        c.spike((.18 * s, 1.10, .66), (.30 * s, 1.34, .46), .07, IVORY, 'head', 6)
    c.eyes((.18, 1.00, .88), .078, .10, look=(.44, .16, 1), iris='#ffd21f', angry=.7, brow=dark)
    fangs(c, [(.09, .78, 1.20), (-.09, .78, 1.20), (.14, .78, 1.05), (-.14, .78, 1.05)], .07, .022)
    return c


def volcano():
    c = Creature('volcano', tris=1300, cell=.036, blend=.09, shade=.70)
    rock, dark, hot, sun = '#43263f', '#2a1628', '#ff5312', '#ffc21f'
    c.bone('stem', 'body', (0, .10, 0))
    c.bone('head', 'stem', (0, .72, 0))
    c.cyl((0, .50, 0), .98, .46, .52, .10, rock, 'stem')
    for i in range(7):
        a = TAU * i / 7 + .2
        c.ell((math.sin(a) * .92, .12, math.cos(a) * .92), (.24, .18, .22), dark, 'body', k=.05)
    c.torus((0, 1.02, 0), .42, .11, dark, 'head', k=.05)
    c.ell((0, 1.04, 0), (.38, .14, .38), sun, 'head', k=.01)
    for a, L, r in ((62, .62, .10), (-70, .74, .11), (128, .55, .09), (-140, .60, .10), (180, .72, .11)):
        s, o = math.sin(math.radians(a)), math.cos(math.radians(a))
        c.cap((s * .44, 1.04, o * .44), (s * (.52 + L * .42), 1.04 - L, o * (.52 + L * .42)), r, r * .8, hot, 'stem', k=.02)
    for x, z, h, r in ((0, 0, .52, .19), (.17, .06, .34, .11), (-.18, -.04, .38, .12)):
        flame(c, (x, 1.04, z), h, r, 'head')
    for s, t in ((-1, 'l'), (1, 'r')):
        arm(c, t, (.70 * s, .46, .20), (.96 * s, .50, .34), (1.02 * s, .70, .46), (.13, .12, .11, .16), dark, parent='stem', k=.05)
    c.eyes((.22, .66, .5), .10, .13, look=(.30, .34, 1), iris='#ffb81f', angry=.65, brow=dark, bone='stem')
    c.carve('ell', ((0, .36, .84), (.20, .09, .16), (0, 0, 0)), '#ff7a1a')
    for x in (-.10, .10):
        c.spike((x, .44, .80), (x, .36, .83), .035, IVORY, 'stem', 4)
    return c


def firebat():
    c = Creature('firebat', tris=900, cell=.028, blend=.07, shade=.72)
    violet, deep, hot = '#8a3fd8', '#4f1f94', '#ff6a14'
    c.bone('head', 'body', (0, 1.02, .06))
    c.ell((0, .92, 0), (.34, .34, .32), violet, 'body')
    c.ell((0, 1.18, .08), (.36, .32, .32), violet, 'head', k=.12)
    c.ell((0, .86, .18), (.23, .25, .20), '#ffb46a', 'body', k=.02)
    ears(c, (.20, 1.38, .06), (.40, 1.80, .02), .17, violet, '#ff8f5a')
    membrane(c, (.26, 1.02, -.04), 1.24, .62, hot, deep)
    c.bone('tail', 'body', (0, .68, -.24))
    c.tube([(0, .70, -.24), (0, .58, -.44), (0, .66, -.62)], [.05, .035, .02], deep, 'tail', 6)
    flame(c, (0, .62, -.64), .26, .09, 'tail')
    for s, t in ((-1, 'l'), (1, 'r')):
        l = c.bone('leg_' + t, 'body', (.12 * s, .64, .04))
        c.tube([(.12 * s, .66, .04), (.13 * s, .50, .08)], [.06, .05], deep, l, 6)
        claws3(c, (.13 * s, .49, .06), .07, IVORY, l, (0, -.6, 1))
    for i in (-1, 0, 1):
        c.spike((i * .09, 1.46, .10), (i * .14, 1.64 + (.05 if not i else 0), .06), .06, hot, 'head', 5)
    c.eyes((.16, 1.22, .3), .09, .12, look=(.32, .06, 1), iris='#ffd21f', angry=.75, brow=deep)
    mouth_line(c, (0, 1.03, .3), .12, '#2a0f4a', sad=-.4, r=.016)
    fangs(c, [(.08, 1.03, .38), (-.08, 1.03, .38)], .085, .024)
    return c


def crabs(c, shell, limb, claw, pairs, wide=.56, eye='#ffd21f', brow='#3a1a2a'):
    """A true crab: broad, on `pairs` legs a side, eyes on stalks, two claws."""
    for s, t in ((-1, 'l'), (1, 'r')):
        a = c.bone('arm_' + t, 'body', (wide * .72 * s, .50, .30))
        b = c.bone('arm_%s2' % t, a, (wide * 1.36 * s, .54, .50))
        d = c.bone('claw_' + t, b, (wide * 1.34 * s, .64, .68))
        c.cap((wide * .70 * s, .48, .28), (wide * 1.36 * s, .52, .50), .10, .11, limb, (a, b), k=.04)
        c.ell((wide * 1.36 * s, .58, .72), (.21, .19, .26), claw, b, k=.04)
        c.cap((wide * 1.52 * s, .56, .84), (wide * 1.34 * s, .60, 1.16), .13, .03, claw, b, k=.05)
        c.cap((wide * 1.16 * s, .66, .82), (wide * 1.16 * s, .68, 1.10), .09, .025, IVORY, d, k=.02)
        for i in range(pairs):
            z = .16 - i * .24
            leg(c, '%d%s' % (i, t), (wide * .80 * s, .42, z), (wide * 1.42 * s, .62, z - .02 - i * .04), (wide * 1.72 * s, .04, z - .02 - i * .09), (.09, .075, .05, .035), limb, toe=0, k=.03)
        e = c.bone('ear_' + t, 'body', (.17 * s, .72, .36))
        c.cap((.16 * s, .66, .34), (.19 * s, .96, .42), .07, .06, limb, e, k=.03)
        c.ball((.19 * s, 1.03, .44), .135, '#fffaf0', e, 10, 7)
        c.decal((.19 * s, 1.03, .44), (.10 * s, .10, 1), .075, .095, INK, e, .008, 10)
        c.decal((.19 * s, 1.01, .44), (.10 * s, .02, 1), .045, .05, eye, e, .020, 8)
        c.tube([(.05 * s, 1.17, .50), (.20 * s, 1.19, .56), (.34 * s, 1.24, .48)], [.022, .032, .02], brow, e, 5, open_=True)


def magmacrab():
    c = Creature('magmacrab', tris=1350, cell=.03, blend=.05, shade=.68)
    rock, hot, sun = '#3a2040', '#ff5312', '#ffc21f'
    c.ell((0, .52, 0), (.60, .30, .46), rock, 'body')
    c.ell((0, .40, .02), (.54, .20, .42), hot, 'body', k=.03)
    for x, z, r in ((0, -.05, .20), (.32, .02, .15), (-.32, .02, .15), (.17, -.26, .14), (-.17, -.26, .14)):
        c.ell((x, .76 - abs(x) * .3, z), (r, r * .62, r), rock, 'body', k=.02)
    for a in (-60, -20, 25, 65, 140, -140):
        r = math.radians(a)
        seam(c, (0, .5, 0), [(math.sin(r) * k, 1.0 - k * .6, math.cos(r) * k) for k in (.15, .5, .9, 1.3)], .028, sun, 'body')
    crabs(c, rock, rock, hot, 3)
    mouth_line(c, (0, .50, .4), .14, sun, 'body', sad=.4, r=.022)
    return c


def magmaturtle():
    c = Creature('magmaturtle', tris=1300, cell=.034, blend=.08, shade=.70)
    skin, shell, hot, sun = '#e8782c', '#3f2445', '#ff5312', '#ffc21f'
    c.bone('shell', 'body', (0, .56, -.10))
    c.bone('head', 'body', (0, .56, .60))
    c.ell((0, .46, -.06), (.62, .24, .72), skin, 'body', k=.05)
    c.ell((0, .62, -.10), (.72, .50, .80), shell, 'shell', k=.02)
    c.carve('box', ((0, .32, -.10), (1, .10, 1), (0, 0, 0)), '#ffcf8a', .02)
    c.torus((0, .48, -.10), .70, .08, hot, 'shell', k=.03)
    for x, z, r in ((0, .30, .20), (0, -.52, .20), (.36, .06, .19), (-.36, .06, .19), (.33, -.40, .17), (-.33, -.40, .17)):  # plates of rock
        p = c.hit((x * .5, .6, z * .5 - .05), (x, .62, z), 1.2)
        c.ell(p - A(0, .05, 0), (r, .10, r), '#5a3360', 'shell', turn=(z * 45, 0, -x * 60), k=.012)
    c.cyl((0, 1.14, -.12), .26, .14, .14, .04, '#5a3360', 'shell', k=.05)
    flame(c, (0, 1.24, -.12), .34, .11, 'shell')
    c.cap((0, .54, .56), (0, .72, .84), .20, .22, skin, ('body', 'head'))
    c.ell((0, .80, .94), (.27, .25, .25), skin, 'head', k=.06)
    c.tube([(0, .74, 1.14), (0, .70, 1.26), (0, .62, 1.24)], [.11, .07, .006], IVORY, 'head', 7, open_=True)
    c.bone('tail', 'body', (0, .40, -.78))
    c.cap((0, .42, -.76), (0, .34, -1.04), .12, .03, skin, 'tail', k=.05)
    quad(c, .40, (.46, .46), (.36, -.48), (.20, .18, .17, .19), skin, toe=.08, high=('body', 'body'), claws=IVORY)
    c.eyes((.16, .88, 1.08), .072, .092, look=(.44, .16, 1), iris='#ffd21f', angry=.65, brow='#8a2f12')
    return c


def crawler(cid, tris, pts, radii, colour, belly, k=.05, cell=.03, bands=None, **kw):
    """A long body whose lengths follow one another (`spine1`…); pts run back from the neck."""
    c = Creature(cid, tris=tris, cell=cell, blend=k, **kw)
    names = ['body']
    for i in range(1, len(pts) - 1):
        names.append(c.bone('spine%d' % i, names[-1], pts[i]))
    for i in range(len(pts) - 1):
        col = bands[i % len(bands)] if bands else colour
        a, b = names[i], names[min(i + 1, len(names) - 1)]
        c.cap(pts[i], pts[i + 1], radii[i], radii[i + 1], col, a if a == b else (a, b), k)
    if belly:
        for i in range(len(pts) - 1):
            p, q = A(*pts[i]), A(*pts[i + 1])
            c.paint(belly, 'cap', p - A(0, radii[i] * .95, 0), q - A(0, radii[i + 1] * .95, 0), radii[i] * .62, radii[i + 1] * .62)
    return c


def lavaworm():
    c = crawler('lavaworm', 1500, [(0, .44, .30), (0, .38, -.10), (0, .36, -.52), (0, .33, -.94), (0, .29, -1.34), (0, .22, -1.72)], [.40, .38, .36, .32, .25, .08], '#d8341a', '#ffc21f', shade=.70, cell=.034, k=.06)
    dark, red = '#6a1f30', '#ff4a1c'
    c.bone('head', 'body', (0, .52, .34))
    c.bone('jaw', 'head', (0, .46, .50))
    c.ell((0, .66, .54), (.44, .38, .40), red, 'head', k=.08)
    c.ell((0, .46, .64), (.32, .17, .30), '#ffc21f', 'jaw', k=.03)
    c.carve('ell', ((0, .54, .94), (.27, .09, .22), (-4, 0, 0)), '#5a0a14')
    for i, z in enumerate((.10, -.28, -.66, -1.04, -1.42)):  # armour rings
        r = .475 - i * .05
        b = 'body' if i == 0 else 'spine%d' % i
        c.ell((0, .44 - i * .03, z), (r, r * .96, .13), dark, b, k=.02)
        crystal(c, (0, .82 - i * .075, z), (0, 1, -.45), .30 - i * .03, .10, '#ff9a1f', b, 4)
    for i in range(7):
        a = math.radians(-60 + 20 * i)
        c.spike((math.sin(a) * .28, .62, .60 + math.cos(a) * .30), (math.sin(a) * .28, .49, .62 + math.cos(a) * .30), .036, IVORY, 'head', 5)
    for s in (-1, 1):
        c.tube([(.34 * s, .56, .72), (.52 * s, .52, .92), (.36 * s, .50, 1.14)], [.08, .06, .006], IVORY, 'head', 6, open_=True)
        c.tube([(.24 * s, .96, .48), (.38 * s, 1.20, .38), (.36 * s, 1.40, .48)], [.08, .06, .006], '#ff9a1f', 'head', 6, open_=True)
    c.eyes((.20, .82, .7), .085, .105, look=(.34, .30, 1), iris='#ffe14a', angry=.75, brow=dark)
    return c


def golem():
    c = Creature('golem', tris=2700, cell=.044, blend=.05, shade=.66)
    rock, light, hot, sun = '#2f1932', '#55304f', '#ff5312', '#ffc21f'
    c.bone('chest', 'body', (0, .92, 0))
    c.bone('head', 'chest', (0, 1.52, .16))
    c.bone('jaw', 'head', (0, 1.56, .36))
    c.ell((0, .92, 0), (.44, .42, .36), hot, 'body', k=.06)  # the fire inside
    c.box((0, .66, 0), (.42, .20, .32), .10, rock, 'body', k=.02)
    c.box((0, 1.28, -.02), (.66, .36, .42), .14, rock, 'chest', k=.02)
    c.box((-.30, 1.34, .30), (.28, .24, .16), .09, light, 'chest', turn=(0, -10, 6), k=.02)
    c.box((.30, 1.34, .30), (.28, .24, .16), .09, light, 'chest', turn=(0, 10, -6), k=.02)
    c.box((0, 1.80, .20), (.32, .27, .28), .10, rock, 'head', k=.02)
    c.box((0, 1.60, .32), (.26, .10, .20), .06, light, 'jaw', k=.015)
    c.carve('box', ((0, 1.70, .52), (.22, .03, .16), (0, 0, 0)), sun)
    for s, t in ((-1, 'l'), (1, 'r')):
        a = c.bone('arm_' + t, 'chest', (.70 * s, 1.42, .02))
        b = c.bone('arm_%s2' % t, a, (.90 * s, 1.00, .10))
        c.ell((.72 * s, 1.40, .02), .20, hot, a, k=.03)
        c.box((.86 * s, 1.44, .02), (.24, .24, .26), .10, light, a, turn=(0, 0, -14 * s), k=.02)
        c.cap((.86 * s, 1.24, .06), (.90 * s, .98, .12), .15, .14, hot, (a, b), k=.03)
        c.box((.92 * s, .74, .22), (.25, .28, .26), .10, rock, b, turn=(-14, 0, 0), k=.02)
        c.box((.92 * s, .46, .32), (.27, .17, .27), .09, light, b, turn=(-14, 0, 0), k=.015)
        l = c.bone('leg_' + t, 'body', (.30 * s, .60, 0))
        m = c.bone('leg_%s2' % t, l, (.34 * s, .36, .06))
        f = c.bone('leg_%s3' % t, m, (.34 * s, .16, .02))
        c.cap((.30 * s, .58, 0), (.34 * s, .22, .04), .19, .17, hot, (l, m), k=.03)
        c.box((.35 * s, .15, .07), (.26, .15, .31), .08, rock, f, k=.015)
        c.box((.34 * s, .42, .06), (.21, .12, .22), .07, light, m, k=.015)
    for a in (-50, -10, 35):
        r = math.radians(a)
        c.tube([c.hit((0, 1.3 + d, -.1), (math.sin(r + d), .1, -1)) for d in (-.22, -.05, .08, .24)], [.02, .035, .035, .015], sun, 'chest', 5, open_=True)
    for x, z, h in ((0, .14, .50), (.20, .16, .34), (-.20, .16, .36), (.10, -.02, .30), (-.10, -.02, .32)):  # a crown of fire
        flame(c, (x, 2.04, z), h, .115, 'head')
    c.eyes((.15, 1.88, .4), .08, .085, look=(.12, .02, 1), iris='#ffe14a', angry=.75, brow=light, ink='#3a0a10')
    return c


def dragon():
    c = Creature('dragon', tris=2500, cell=.042, blend=.10, shade=.70)
    gold, belly, red, dark = '#ff9a14', '#fff0a8', '#e8281a', '#a8320c'
    c.bone('chest', 'body', (0, 1.02, .24))
    c.bone('neck', 'chest', (0, 1.26, .46))
    c.bone('head', 'neck', (0, 1.66, .84))
    c.bone('jaw', 'head', (0, 1.62, .98))
    c.ell((0, .98, .20), (.44, .46, .48), gold, 'chest', k=.12)
    c.ell((0, .88, -.28), (.42, .42, .48), gold, 'body', k=.14)
    c.chain([(0, 1.18, .42), (0, 1.48, .64), (0, 1.72, .86)], [.30, .24, .25], gold, ['chest', 'neck', 'head'])
    c.ell((0, 1.82, .92), (.32, .27, .30), gold, 'head', k=.07)
    c.cap((0, 1.76, 1.10), (0, 1.70, 1.42), .20, .15, gold, 'head', k=.06)
    c.cap((0, 1.60, 1.00), (0, 1.58, 1.34), .16, .11, belly, 'jaw', k=.02)
    c.paint(belly, 'ell', (0, .84, .30), (.30, .50, .58), only=[gold])
    c.paint(belly, 'cap', (0, 1.10, .66), (0, 1.56, .98), .20, .13, only=[gold])
    prev = 'body'
    pts = [(0, .80, -.64), (0, .74, -.98), (0, .84, -1.32), (0, 1.06, -1.56)]
    for i in range(3):
        prev = c.bone('tail%s' % ('' if i == 0 else i + 1), prev, pts[i])
    c.chain(pts, [.28, .19, .12, .06], gold, ['tail', 'tail2', 'tail3', 'tail3'], k=.08)
    flame(c, (0, 1.02, -1.56), .46, .15, 'tail3', lean=(0, 0, -.12))
    for i, (y, z, b) in enumerate(((2.06, .74, 'head'), (1.80, .56, 'neck'), (1.52, .34, 'neck'), (1.40, .06, 'chest'), (1.30, -.24, 'body'), (1.18, -.50, 'body'), (.96, -.84, 'tail'), (.90, -1.14, 'tail2'))):
        c.spike((0, y - .06, z), (0, y + .20 - i * .008, z - .16), .09, red, b, 4)
    membrane(c, (.34, 1.30, .06), 2.10, 1.00, red, dark, 'chest', .24)
    for i, (x, z, y) in enumerate(((-.30, .36, .76), (.30, .36, .76), (-.32, -.34, .66), (.32, -.34, .66))):
        l = c.bone('leg_%d' % (i + 1), 'chest' if i < 2 else 'body', (x, y, z))
        c.chain([(x, y, z), (x * 1.25, y - .26, z + .08), (x * 1.25, y - .46, z + .02)], [.18 if i > 1 else .13, .12, .10], gold, [l], k=.06)
        c.ell((x * 1.25, y - .50, z + .10), (.13, .09, .17), gold, l, k=.04)
        claws3(c, (x * 1.25, y - .53, z + .12), .13, IVORY, l)
    for s, t in ((-1, 'l'), (1, 'r')):
        c.tube([(.20 * s, 2.00, .82), (.34 * s, 2.22, .62), (.32 * s, 2.46, .46)], [.09, .065, .006], '#fff0c0', 'head', 7, open_=True)
        c.spike((.28 * s, 1.80, .84), (.56 * s, 1.86, .62), .09, red, 'head', 5)
        c.ell((.08 * s, 1.82, 1.46), (.055, .045, .06), gold, 'head', k=.04)
        fangs(c, [(.12 * s, 1.62, 1.40), (.15 * s, 1.62, 1.22)], .09, .028)
    c.eyes((.17, 1.90, 1.08), .085, .105, look=(.44, .12, 1), iris='#2fd04a', angry=.75, brow=dark)
    return c


# ================================================================ toys
def key(c, at, back, r, bone, colour='#ffc21f'):
    """A wind-up key that turns (bone `key`, about its own shaft)."""
    k = c.bone('key', bone, at)
    d = unit(back)
    p = A(*at)
    c.info['key'] = 'y' if abs(d[1]) > .7 else 'z'  # the way it turns
    c.tube([p - d * .05, p + d * r * .9], [r * .17, r * .17], colour, k, 6)
    q = p + d * r * 1.3
    side = unit(np_cross(d, (0, 1, 0)))
    for s in (-1, 1):
        ring(c, q + side * r * .52 * s, d if abs(d[1]) > .7 else np_cross(side, (0, 1, 0)), r * .46, r * .15, colour, k, 9, 5)


def toysoldier():
    c = Creature('toysoldier', tris=1000, cell=.032, blend=.05, shade=.74)
    red, blue, black, skin, gold = '#f5203a', '#2450d8', '#2a2440', '#ffcfa0', '#ffc21f'
    c.bone('chest', 'body', (0, .62, 0))
    c.bone('head', 'chest', (0, 1.02, 0))
    c.cyl((0, .74, 0), .36, .31, .29, .10, red, 'chest')
    c.cyl((0, .46, 0), .35, .35, .08, .04, '#ffffff', 'body', k=.02)
    c.ell((0, 1.24, .02), (.31, .28, .30), skin, 'head', k=.03)
    c.cyl((0, 1.62, 0), .31, .35, .27, .10, black, 'head', k=.02)
    c.cyl((0, 1.38, .06), .33, .33, .035, .02, gold, 'head', k=.01)
    c.spike((0, 1.62, .33), (0, 2.02, .36), .06, '#ffffff', 'head', 6)
    c.ball((0, 1.58, .36), .075, gold, 'head', 8, 5)
    for s in (-1, 1):  # crossed belts, buttons
        seam(c, (0, .74, 0), [(-.75 * s, .75, .7), (-.35 * s, .35, 1), (.05 * s, 0, 1), (.42 * s, -.34, 1), (.7 * s, -.6, .8)], .034, '#ffffff', 'chest')
        c.ball(c.hit((.12 * s, .92, 0), (.1 * s, 0, 1)), .032, gold, 'chest', 6, 4)
        c.ell((.38 * s, .98, 0), (.14, .06, .14), gold, 'chest', k=.02)
    for s, t in ((-1, 'l'), (1, 'r')):
        leg(c, t, (.17 * s, .42, 0), (.18 * s, .26, .04), (.18 * s, .09, 0), (.13, .12, .115, .125), blue, paw=black, toe=.10, k=.04)
        arm(c, t, (.38 * s, .92, 0), (.50 * s, .70, .06), (.48 * s, .50, .16), (.10, .09, .085, .11), red, fist='#ffffff', k=.04)
        c.tube([(0, 1.16, .32), (.10 * s, 1.14, .33), (.20 * s, 1.20, .28)], [.03, .035, .006], black, 'head', 5, open_=True)
    key(c, (0, .80, -.33), (0, 0, -1), .20, 'chest')
    c.ball((0, 1.22, .33), (.05, .045, .04), '#ff8a7a', 'head', 7, 5)
    c.eyes((.12, 1.29, .2), .055, .08, look=(.22, .02, 1), iris=None, angry=.6, brow=black)
    cheeks(c, (.20, 1.19, .2), .05, '#ff7f7f')
    return c


def windmouse():
    c = Creature('windmouse', tris=1000, cell=.03, blend=.07, shade=.74)
    blue, pale, pink, gold = '#12a55a', '#e6ffe9', '#ff6fa4', '#ffc21f'
    c.bone('head', 'body', (0, .60, .34))
    c.ell((0, .52, -.12), (.42, .38, .52), blue, 'body')
    c.ell((0, .64, .44), (.32, .29, .32), blue, 'head', k=.10)
    c.cap((0, .58, .66), (0, .54, .88), .19, .09, pale, 'head', k=.05)
    c.ball((0, .56, .98), .065, pink, 'head', 8, 5)
    ring(c, (0, .52, -.12), (0, 0, 1), .405, .03, gold, 'body', 16, 5)
    for s, t in ((-1, 'l'), (1, 'r')):
        e = c.bone('ear_' + t, 'head', (.24 * s, .86, .38))
        c.ell((.32 * s, 1.02, .36), (.22, .22, .06), blue, e, k=.03)
        c.decal((.32 * s, 1.02, .36), (.10 * s, 0, 1), .145, .145, pink, e, .004, 12)
        for j in range(2):
            c.tube([(.10 * s, .56 - j * .04, .86), (.34 * s, .60 - j * .10, .82)], [.012, .004], INK, 'head', 4, open_=True)
        c.ball(c.hit((0, .5, -.12), (s, .1, .05)), .045, gold, 'body', 7, 4)
    quad(c, .30, (.24, .26), (.22, -.40), (.12, .105, .10, .115), pale, toe=.06, high=('body', 'body'), k=.04)
    c.bone('tail', 'body', (0, .46, -.60))
    c.bone('tail2', 'tail', (0, .54, -.84))
    pts = [(math.sin(i * 1.5) * .07, .46 + i * .026 + math.cos(i * 1.5) * .07, -.58 - i * .045) for i in range(13)]
    c.tube(pts[:7], [.026] * 7, '#c9d4e8', 'tail', 5)
    c.tube(pts[6:], [.026] * 7, '#c9d4e8', 'tail2', 5)
    key(c, (0, .86, -.16), (0, 1, -.15), .22, 'body')
    c.eyes((.14, .74, .62), .075, .10, look=(.36, .22, 1), iris=None, angry=.55, brow='#0a5a32')
    c.plate([(-.05, 0), (.05, 0), (.045, -.09), (-.045, -.09)], .03, (0, .50, .90), (1, 0, 0), (0, 1, 0), '#ffffff', 'head')
    return c


def jackbox():
    c = Creature('jackbox', tris=1000, cell=.034, blend=.04, shade=.76)
    violet, sun, red, skin, teal = '#8a35ff', '#ffd21f', '#ff2f4f', '#ffd9b8', '#18d0b8'
    c.bone('stem', 'body', (0, .72, 0))
    c.bone('stem2', 'stem', (0, .98, 0))
    c.bone('head', 'stem2', (0, 1.20, 0))
    c.box((0, .36, 0), (.50, .36, .50), .07, violet, 'body')
    for y in (.06, .68):
        c.box((0, y, 0), (.54, .06, .54), .05, sun, 'body', k=.01)
    lid = c.bone('tail', 'body', (0, .74, -.50))
    c.box((0, 1.00, -.62), (.50, .30, .05), .04, sun, lid, turn=(-22, 0, 0), k=.01)
    star = [(math.sin(TAU * i / 10) * (1 if i % 2 == 0 else .45), math.cos(TAU * i / 10) * (1 if i % 2 == 0 else .45)) for i in range(10)]
    for d in ((0, 0, 1), (1, 0, 0), (-1, 0, 0)):
        c.decal((0, .37, 0), d, .22, .22, sun, 'body', .006, shape=star)
    spring = [(math.sin(i * 1.25) * .15, .72 + i * .036, math.cos(i * 1.25) * .15) for i in range(16)]
    c.tube(spring[:8], [.032] * 8, '#dfe6f5', 'stem', 5)
    c.tube(spring[7:], [.032] * 9, '#dfe6f5', 'stem2', 5)
    c.ell((0, 1.26, .0), (.34, .09, .34), teal, 'head', k=.02)
    c.ell((0, 1.54, .02), (.35, .32, .33), skin, 'head', k=.02)
    for s, t in ((-1, 'l'), (1, 'r')):
        c.ell((.36 * s, 1.60, -.04), (.16, .18, .17), red, 'head', k=.03)
        c.ell((.42 * s, 1.44, -.04), (.13, .13, .13), red, 'head', k=.04)
        a = c.bone('arm_' + t, 'stem2', (.26 * s, 1.20, .06))
        c.tube([(.20 * s, 1.22, .06), (.42 * s, 1.14, .16), (.58 * s, 1.24, .28)], [.055, .05, .05], teal, a, 6)
        c.ball((.61 * s, 1.27, .31), .11, '#ffffff', a, 8, 6)
        e = c.bone('ear_' + t, 'head', (.12 * s, 1.80, 0))  # a jester's cap of two horns
        c.chain([(.10 * s, 1.80, .0), (.30 * s, 2.02, .0), (.48 * s, 1.88, .02)], [.17, .11, .04], violet if s < 0 else teal, [e], k=.04)
        c.ball((.50 * s, 1.84, .02), .07, sun, e, 7, 5)
    c.ball((0, 1.50, .37), .075, red, 'head', 9, 6)
    c.eyes((.14, 1.62, .2), .07, .10, look=(.22, .02, 1), iris='#8a35ff', angry=.6, brow=INK)
    mouth_line(c, (0, 1.37, .2), .15, '#c0102e', sad=-.6, r=.024)
    return c


def robot():
    c = Creature('robot', tris=2300, cell=.042, blend=.03, shade=.74)
    sun, blue, red, steel, dark = '#ffd93a', '#1f86f5', '#f5203a', '#dfe8f8', '#27305c'
    c.bone('chest', 'body', (0, .86, 0))
    c.bone('head', 'chest', (0, 1.46, .02))
    c.bone('jaw', 'head', (0, 1.56, .30))
    c.box((0, .62, 0), (.36, .14, .28), .07, blue, 'body')
    c.box((0, 1.10, 0), (.56, .38, .38), .10, sun, 'chest')
    c.cyl((0, 1.50, .02), .18, .18, .10, .03, steel, 'head')
    c.box((0, 1.82, .04), (.44, .30, .34), .10, blue, 'head')
    c.box((0, 1.86, .34), (.35, .19, .06), .05, dark, 'head', k=.01)
    c.box((0, 1.60, .33), (.24, .07, .08), .03, steel, 'jaw', k=.01)
    c.box((0, 1.14, .37), (.36, .22, .04), .03, steel, 'chest', k=.01)
    for i, col in enumerate((red, '#2fd04a', sun)):
        c.ball((-.22 + i * .22, 1.24, .42), .062, col, 'chest', 8, 5)
    c.tube([(-.24, 1.03, .415), (-.10, 1.03, .415), (-.03, 1.12, .415), (.05, .96, .415), (.12, 1.03, .415), (.25, 1.03, .415)], [.018] * 6, red, 'chest', 5)
    e = c.bone('ear_l', 'head', (0, 2.12, 0))
    c.tube([(0, 2.10, 0), (0, 2.34, 0)], [.03, .024], steel, e, 6)
    c.ball((0, 2.40, 0), .095, red, e, 9, 6)
    for s, t in ((-1, 'l'), (1, 'r')):
        c.cyl((.50 * s, 1.82, .04), .13, .13, .07, .03, sun, 'head', turn=(0, 0, 90), k=.01)
        a = c.bone('arm_' + t, 'chest', (.66 * s, 1.32, 0))
        b = c.bone('arm_%s2' % t, a, (.80 * s, .96, .04))
        c.ell((.66 * s, 1.32, 0), .19, red, a, k=.02)
        c.cap((.70 * s, 1.26, 0), (.80 * s, .98, .04), .105, .105, steel, (a, b))
        c.cyl((.80 * s, .78, .10), .17, .15, .17, .05, blue, b, turn=(-14, 0, 0))
        for q in (-1, 1):  # pincers
            c.tube([(.80 * s + q * .06, .62, .15), (.80 * s + q * .19, .48, .20), (.80 * s + q * .08, .34, .26)], [.06, .06, .03], red, b, 6)
        l = c.bone('leg_' + t, 'body', (.24 * s, .54, 0))
        m = c.bone('leg_%s2' % t, l, (.26 * s, .36, .06))
        f = c.bone('leg_%s3' % t, m, (.26 * s, .15, .02))
        c.cap((.24 * s, .54, 0), (.26 * s, .22, .04), .12, .12, steel, (l, m))
        c.box((.27 * s, .13, .08), (.21, .13, .30), .07, red, f)
    key(c, (0, 1.14, -.40), (0, 0, -1), .26, 'chest')
    c.crown((0, 2.12, .04), .24, .20)
    for s, t in ((-1, 'l'), (1, 'r')):  # lamps for eyes
        q = c.bone('eye_' + t, 'head', (.17 * s, 1.87, .41))
        c.decal((.17 * s, 1.87, .3), (0, 0, 1), .105, .105, '#46f0ff', q, .008, 12, dome=.02)
        c.decal((.17 * s, 1.87, .3), (0, 0, 1), .05, .05, '#ffffff', q, .034, 8)
        b = c.bone('brow_' + t, 'head', (.17 * s, 2.0, .42))
        c.tube([(.05 * s, 1.95, .42), (.30 * s, 2.03, .41)], [.03, .03], red, b, 5)
    return c


# ================================================================ jungle
def monkey():
    c = Creature('monkey', tris=1300, cell=.03, blend=.08, shade=.70)
    fur, dark, face = '#b05f24', '#6e3512', '#ffd8a0'
    c.bone('chest', 'body', (0, .62, 0))
    c.bone('head', 'chest', (0, .98, .04))
    c.bone('jaw', 'head', (0, 1.02, .24))
    c.ell((0, .56, 0), (.31, .30, .28), fur, 'body')
    c.ell((0, .80, 0), (.33, .28, .27), fur, 'chest')
    c.ell((0, 1.22, .06), (.38, .35, .33), fur, 'head', k=.08)
    for s in (-1, 1):
        c.ell((.13 * s, 1.28, .24), (.16, .17, .14), face, 'head', k=.03)
        c.ell((.42 * s, 1.24, .02), (.13, .15, .07), face, 'head', k=.03)
    c.ell((0, 1.09, .30), (.22, .14, .16), face, 'head', k=.05)
    c.ell((0, 1.02, .27), (.16, .08, .15), face, 'jaw', k=.02)
    c.paint(face, 'ell', (0, .66, .28), (.21, .30, .16), only=[fur])
    for i in (-1, 0, 1):
        c.spike((i * .07, 1.52, .06), (i * .14, 1.74, .02 + .05 * abs(i)), .07, dark, 'head', 6)
    for s, t in ((-1, 'l'), (1, 'r')):
        leg(c, t, (.18 * s, .46, 0), (.25 * s, .28, .10), (.23 * s, .09, .02), (.15, .12, .10, .12), fur, paw=dark, toe=.16)
        arm(c, t, (.32 * s, .88, .02), (.54 * s, .64, .08), (.56 * s, .36, .22), (.12, .10, .09, .13), fur, fist=dark)
    c.tube([(.56, .30, .30), (.66, .44, .44), (.68, .62, .46), (.62, .74, .40)], [.03, .07, .065, .02], '#ffdc1f', 'arm_r2', 6)
    prev = 'body'
    pts = [(0, .46, -.26), (0, .46, -.58), (0, .80, -.80), (0, 1.12, -.66), (0, 1.10, -.44)]
    for i in range(3):
        prev = c.bone('tail%s' % ('' if i == 0 else i + 1), prev, pts[i])
    c.chain(pts, [.09, .075, .065, .06, .05], fur, ['tail', 'tail2', 'tail3', 'tail3', 'tail3'], k=.04)
    c.eyes((.13, 1.31, .3), .07, .095, look=(.26, .06, 1), iris='#7a3a10', angry=.55, brow=dark)
    mouth_line(c, (0, 1.06, .3), .12, sad=-.4)
    return c


def snake():
    c = crawler('snake', 1100, [(0, .22, .30), (0, .20, -.06), (0, .19, -.42), (0, .18, -.80), (0, .17, -1.18), (0, .14, -1.54), (0, .09, -1.86)], [.20, .22, .22, .20, .17, .12, .03], '#08603a', '#f2ff9c', shade=.72, cell=.028, k=.06)
    skin, sun, dark = '#08603a', '#ffd21f', '#04331f'
    c.bone('chest', 'body', (0, .34, .34))
    c.bone('head', 'chest', (0, .92, .48))
    c.bone('jaw', 'head', (0, .92, .62))
    c.chain([(0, .22, .30), (0, .52, .42), (0, .92, .46)], [.20, .18, .17], skin, ['body', 'chest', 'head'], k=.08)
    c.ell((0, .72, .38), (.36, .30, .10), skin, 'chest', k=.10)  # the hood
    c.paint('#f2ff9c', 'ell', (0, .64, .58), (.15, .40, .16), only=[skin])
    c.ell((0, 1.06, .60), (.27, .20, .30), skin, 'head', k=.06)
    c.cap((0, 1.02, .78), (0, 1.00, .94), .15, .11, skin, 'head', k=.05)
    c.ell((0, .93, .76), (.18, .065, .20), '#f2ff9c', 'jaw', k=.02)
    c.tube([(0, .95, .94), (0, .94, 1.14), (.05, .97, 1.24)], [.018, .016, .004], '#ff2f5e', 'jaw', 4, open_=True)
    c.tube([(0, .94, 1.12), (-.05, .97, 1.24)], [.014, .004], '#ff2f5e', 'jaw', 4, open_=True)
    for i, z in enumerate((-.02, -.34, -.66, -.98, -1.30)):
        r = .115 - i * .012
        c.decal((0, .16, z), (0, 1, 0), r, r * 1.35, sun, 'body' if i == 0 else 'spine%d' % (i + (0 if z > -.3 else 0)), .005, shape=[(0, 1), (1, 0), (0, -1), (-1, 0)])
        c.decal((0, .16, z), (0, 1, 0), r * .45, r * .6, dark, 'body' if i == 0 else 'spine%d' % i, .010, shape=[(0, 1), (1, 0), (0, -1), (-1, 0)])
    for s in (-1, 1):
        c.decal((.17 * s, .72, .38), (.25 * s, .1, 1), .075, .10, sun, 'chest', .005, 10)
    c.eyes((.15, 1.13, .76), .07, .09, look=(.42, .18, 1), iris='#ffb000', angry=.75, brow=dark)
    fangs(c, [(.07, .95, .98), (-.07, .95, .98)], .09, .02)
    return c


def chameleon():
    c = Creature('chameleon', tris=1250, cell=.03, blend=.07, shade=.72)
    skin, sun, pink, dark = '#1fbf6a', '#ffcf1f', '#ff4f8f', '#0c7a4a'
    c.bone('chest', 'body', (0, .66, .20))
    c.bone('head', 'chest', (0, .84, .48))
    c.bone('jaw', 'head', (0, .78, .62))
    c.ell((0, .66, -.06), (.27, .34, .58), skin, 'body')
    c.ell((0, .92, -.10), (.09, .16, .46), sun, 'body', k=.05)
    c.ell((0, .92, .66), (.28, .25, .34), skin, 'head', k=.08)
    c.spike((0, 1.02, .56), (0, 1.44, .22), .20, skin, 'head', 6)
    c.cap((0, .90, .86), (0, .86, 1.04), .17, .11, skin, 'head', k=.05)
    c.ell((0, .77, .80), (.20, .09, .26), '#ffe99a', 'jaw', k=.02)
    c.paint('#ffe99a', 'ell', (0, .34, -.02), (.20, .14, .56), only=[skin])
    for i, z in enumerate((.26, .02, -.22, -.46)):
        c.paint(pink if i % 2 else sun, 'ell', (0, .66, z), (.5, .30, .05), only=[skin])
    for s, t in ((-1, 'l'), (1, 'r')):  # turret eyes
        c.ell((.25 * s, 1.02, .74), (.15, .16, .15), dark, 'head', k=.03)
    quad(c, .52, (.22, .22), (.26, -.38), (.12, .095, .085, .10), skin, toe=.08, spread=1.7, paw=pink)
    c.bone('tail', 'body', (0, .60, -.60))
    c.bone('tail2', 'tail', (0, .62, -.92))
    pts = [(0, .62 + math.cos(i * .62) * .24 * (1 - i * .075) + .02, -.96 - math.sin(i * .62) * .24 * (1 - i * .075)) for i in range(-1, 10)]
    c.chain([(0, .62, -.56), (0, .74, -.80), pts[0]], [.18, .12, .085], skin, ['tail', 'tail2'], k=.05)
    c.tube(pts, [.085 - i * .006 for i in range(11)], skin, 'tail2', 7)
    c.eyes((.27, 1.04, .8), .085, .095, look=(.55, .12, 1), iris='#ff7a14', angry=.5, brow=sun)
    mouth_line(c, (0, .83, .9), .18, '#0a5030', sad=-.35, r=.016)
    return c


def flytrap():
    c = Creature('flytrap', tris=1400, cell=.034, blend=.07, shade=.72)
    skin, dark, inner, lime, trap = '#0d5c2c', '#07401d', '#ffd23f', '#ffc21f', '#b3123f'  # the traps are raspberry red: green on the jungle floor could not be seen
    pts = [(0, .08, 0), (0, .42, -.14), (0, .78, -.12), (0, 1.08, .02)]
    prev = 'body'
    for i, p in enumerate(pts[:3]):
        prev = c.bone('stem%s' % ('' if i == 0 else i + 1), prev, p)
    c.bone('head', 'stem3', pts[3])
    c.bone('jaw', 'head', (0, 1.26, -.10))
    c.chain(pts, [.22, .16, .15, .20], skin, ['stem', 'stem2', 'stem3', 'head'], k=.06)
    c.ell((0, 1.52, .18), (.62, .36, .56), trap, 'head', turn=(-16, 0, 0), k=.06)
    c.ell((0, 1.18, .30), (.56, .24, .52), trap, 'jaw', turn=(8, 0, 0), k=.03)
    c.carve('ell', ((0, 1.33, .62), (.52, .16, .54), (-4, 0, 0)), inner)
    c.ell((0, 1.22, .48), (.22, .07, .30), '#ff5f8f', 'jaw', k=.02)
    for i in range(9):
        a = math.radians(-76 + 19 * i)
        x, z = math.sin(a) * .56, .16 + math.cos(a) * .52
        c.spike((x, 1.46, z), (x * 1.04, 1.22, z + .05), .042, IVORY, 'head', 5)
        if i % 2:
            c.spike((x * .92, 1.20, z + .06), (x * .98, 1.42, z + .10), .036, IVORY, 'jaw', 5)
    for x, y, z, r in ((.30, 1.84, .10, .10), (-.34, 1.80, .02, .12), (.05, 1.88, -.12, .11), (.44, 1.66, -.12, .09), (-.40, 1.62, -.22, .1)):
        c.decal((x * .5, 1.5, z * .5 + .06), (x, y - 1.5, z), r, r, lime, 'head', .004, 10, dome=.01)
    for i in range(7):
        a = TAU * i / 7 + .25
        c.plate([(-.09, 0), (.09, 0), (.20, .34), (.12, .64), (0, .80), (-.12, .64), (-.20, .34)], .06, (math.sin(a) * .16, .08, math.cos(a) * .16), (math.cos(a), 0, -math.sin(a)), (math.sin(a), .32, math.cos(a)), dark if i % 2 else skin, 'body', bend=-.06, belly=.03)
    for s, t in ((-1, 'l'), (1, 'r')):  # two smaller traps on vines
        a = c.bone('arm_' + t, 'stem2', (.10 * s, .60, -.10))
        c.tube([(.06 * s, .58, -.12), (.36 * s, .74, -.04), (.60 * s, .66, .14)], [.07, .055, .05], skin, a, 6)
        for q in (1, -1):
            c.ball((.66 * s, .66 + q * .05, .24), (.15, .07, .17), trap if q > 0 else inner, a, 8, 5)
    c.eyes((.24, 1.76, .36), .095, .125, look=(.34, .42, 1), iris='#ffd21f', angry=.7, brow='#5a0620')
    return c


def gorilla():
    c = Creature('gorilla', tris=2500, cell=.042, blend=.12, shade=.66)
    fur, silver, skin, dark = '#5a4a86', '#c4c8ea', '#a888b8', '#352a58'
    c.bone('chest', 'body', (0, .96, .02))
    c.bone('head', 'chest', (0, 1.46, .24))
    c.bone('jaw', 'head', (0, 1.44, .46))
    c.ell((0, .76, -.02), (.48, .44, .42), fur, 'body', k=.14)
    c.ell((0, 1.18, .02), (.62, .48, .46), fur, 'chest', k=.18)
    c.ell((0, 1.66, .24), (.38, .38, .36), fur, 'head', k=.14)
    c.ell((0, 1.94, .14), (.20, .20, .24), fur, 'head', k=.12)
    c.paint(silver, 'ell', (0, 1.14, -.42), (.52, .56, .26), only=[fur])
    for s in (-1, 1):
        c.ell((.20 * s, 1.24, .30), (.26, .22, .20), skin, 'chest', k=.03)
        c.ell((.13 * s, 1.72, .46), (.15, .13, .12), skin, 'head', k=.03)
        c.ell((.38 * s, 1.68, .18), (.09, .12, .07), skin, 'head', k=.03)
        c.ball((.06 * s, 1.60, .66), (.045, .035, .03), dark, 'head', 7, 4)
    c.ell((0, 1.56, .52), (.24, .16, .18), skin, 'head', k=.05)
    c.ell((0, 1.44, .48), (.20, .09, .17), skin, 'jaw', k=.02)
    c.paint(skin, 'ell', (0, .82, .40), (.26, .24, .14), only=[fur])
    for s, t in ((-1, 'l'), (1, 'r')):
        leg(c, t, (.28 * s, .54, 0), (.36 * s, .32, .10), (.34 * s, .11, .02), (.27, .22, .19, .20), fur, paw=dark, toe=.18)
        arm(c, t, (.62 * s, 1.30, .06), (.90 * s, .86, .16), (.86 * s, .38, .34), (.27, .24, .22, .25), fur, fist=dark)
    c.crown((0, 2.10, .12), .25, .23)
    c.eyes((.14, 1.76, .5), .068, .082, look=(.24, .04, 1), iris='#ff5a1f', angry=.75, brow=dark)
    fangs(c, [(.10, 1.50, .66), (-.10, 1.50, .66)], .08, .028)
    return c


# ================================================================ sea
def jellyzap():
    c = Creature('jellyzap', tris=1000, cell=.032, blend=.06, shade=.80)
    sky, pale, pink, sun = '#ffd21f', '#fff6bf', '#ff5fc4', '#2fd8ff'
    c.bone('head', 'body', (0, 1.02, 0))
    c.ell((0, 1.18, 0), (.62, .50, .60), sky, 'head')
    c.carve('ell', ((0, .84, 0), (.56, .26, .54), (0, 0, 0)), pale, .05)
    for i in range(12):
        a = TAU * i / 12
        c.ell((math.sin(a) * .56, .94, math.cos(a) * .54), (.14, .11, .14), pink if i % 2 else pale, 'head', k=.04)
    for i in range(7):  # arms that trail
        a = TAU * i / 7
        s, o = math.sin(a), math.cos(a)
        t = c.bone('tuft%d' % (i + 1), 'body', (s * .30, .90, o * .30))
        w = .07
        c.tube([(s * .30, .94, o * .30), (s * .34 + w, .72, o * .34), (s * .32 - w, .48, o * .32), (s * .36 + w * .6, .26, o * .36), (s * .34, .12, o * .34)], [.065, .055, .045, .034, .012], pink if i % 2 else pale, t, 6)
    bolt = [(.1, 1), (-.6, -.1), (-.08, -.05), (-.3, -1), (.6, .22), (.06, .16), (.5, 1)]
    for a in (62, -62, 180):
        r = math.radians(a)
        c.decal((0, 1.2, 0), (math.sin(r), .35, math.cos(r)), .13, .20, sun, 'head', .008, shape=bolt)
    c.eyes((.21, 1.18, .4), .10, .14, look=(.32, .04, 1), iris=sun, angry=.5, brow='#a05a00')
    mouth_line(c, (0, .99, .5), .07, sad=.5)
    cheeks(c, (.38, 1.04, .4), .075)
    shine(c, (-.30, 1.46, .1), (-.5, .8, .7), .08, 'head')
    return c


def hammershark():
    """It came out of the sea on two legs, and is cross about it."""
    c = Creature('hammershark', tris=1500, cell=.032, blend=.08, shade=.72)
    blue, pale, dark, boot = '#143f78', '#f4fbff', '#0b2850', '#ffb01f'
    c.bone('chest', 'body', (0, .72, .16))
    c.bone('head', 'chest', (0, .86, .52))
    c.bone('jaw', 'head', (0, .74, .56))
    c.ell((0, .74, .06), (.36, .36, .56), blue, 'body')
    c.ell((0, .80, .44), (.33, .32, .40), blue, 'chest')
    c.ell((0, .92, .88), (.62, .13, .20), blue, 'head', k=.12)  # the hammer
    for s in (-1, 1):
        c.ell((.60 * s, .92, .88), (.15, .15, .20), blue, 'head', k=.06)
    c.ell((0, .62, .34), (.27, .22, .46), pale, 'chest', k=.03)
    c.ell((0, .68, .66), (.22, .09, .22), pale, 'jaw', k=.02)
    c.carve('ell', ((0, .76, .94), (.21, .055, .22), (0, 0, 0)), '#7a1430')
    for i in range(6):
        x = -.15 + i * .06
        c.spike((x, .82, .86 + .05 * (1 - abs(x) * 6)), (x, .74, .87 + .05 * (1 - abs(x) * 6)), .028, '#ffffff', 'head', 4)
    c.plate([(-.24, 0), (.20, 0), (-.10, .46), (-.24, .40)], .09, (0, 1.04, .10), (0, 0, 1), (0, 1, 0), dark, 'body', belly=.0)
    prev = 'body'
    pts = [(0, .74, -.42), (0, .76, -.78), (0, .82, -1.08)]
    for i in range(2):
        prev = c.bone('tail%s' % ('' if i == 0 else 2), prev, pts[i])
    c.chain(pts, [.26, .15, .08], blue, ['tail', 'tail2', 'tail2'], k=.08)
    c.plate([(-.10, 0), (.10, .02), (-.10, .46), (-.22, .44)], .07, (0, .80, -1.06), (0, 0, 1), (0, 1, -.25), dark, 'tail2')
    c.plate([(-.08, 0), (.08, .0), (-.06, .28), (-.16, .26)], .06, (0, .84, -1.06), (0, 0, 1), (0, -1, -.25), dark, 'tail2')
    for s, t in ((-1, 'l'), (1, 'r')):
        leg(c, t, (.20 * s, .52, -.02), (.23 * s, .32, .06), (.22 * s, .11, .0), (.15, .12, .11, .15), blue, paw=boot, toe=.18)
        a = c.bone('arm_' + t, 'chest', (.32 * s, .66, .26))
        c.plate([(-.12, 0), (.14, 0), (.02, .40), (-.12, .50)], .08, (.30 * s, .68, .24), (0, 0, 1), (s, -.42, -.2), dark, a)
        for j in range(3):
            c.tube([c.hit((0, .84 - d, .30 - j * .09), (s, .0, 0), .8) for d in (0, .10, .20)], [.012, .018, .008], dark, 'chest', 4, open_=True)
    c.eyes((.62, .94, .9), .078, .095, look=(.42, .16, 1), iris='#ffb81f', angry=.45, brow=dark)
    return c


def urchin():
    c = Creature('urchin', tris=700, cell=.034, blend=.05, shade=.74)
    violet, pink, coral, sand = '#8a2fd8', '#ff5fd0', '#ff6a4a', '#ffe0a0'
    c.bone('stem', 'body', (0, .30, 0))
    c.bone('head', 'stem', (0, .62, 0))
    c.ell((0, .10, 0), (.66, .14, .62), sand, 'body', k=.04)
    for x, z, h, col in ((.42, -.18, .52, coral), (-.44, -.10, .44, '#ffb01f'), (.10, -.46, .56, coral)):
        c.tube([(x, .10, z), (x * 1.06, h * .6, z), (x * 1.16, h + .10, z)], [.10, .08, .07], col, 'body', 7)
        c.tube([(x * 1.04, h * .5, z), (x * 1.4, h * .9, z + .04)], [.06, .05], col, 'body', 6)
    c.ell((0, .92, 0), (.54, .50, .52), violet, 'head')
    n = 44
    for i in range(n):  # spines all round, kept off the face
        y = 1 - 2 * (i + .5) / n
        a = i * 2.39996
        d = A(math.cos(a) * math.sqrt(1 - y * y), y, math.sin(a) * math.sqrt(1 - y * y))
        if d[2] > .60 and -.55 < d[1] < .62 or d[1] < -.72:
            continue
        p = A(0, .92, 0) + d * A(.54, .50, .52)
        L = .40 if i % 2 else .30
        c.tube([p - d * .03, p + d * L * .55, p + d * L], [.058, .040, .004], pink if i % 3 else '#ffd21f', 'head', 4, open_=True)
    c.eyes((.20, .98, .3), .10, .14, look=(.28, .06, 1), iris=pink, angry=.6, brow='#4a1090')
    mouth_line(c, (0, .74, .4), .11, sad=.5)
    cheeks(c, (.34, .80, .3), .07)
    return c


def leviathan():
    c = crawler('leviathan', 3000, [(0, .56, .34), (0, .54, -.16), (0, .48, -.66), (0, .42, -1.14), (0, .36, -1.60), (0, .30, -2.02)], [.52, .52, .46, .36, .24, .10], '#2458d8', '#9cf4ff', shade=.70, cell=.046, k=.10)
    blue, aqua, belly, dark = '#2458d8', '#12d0d8', '#9cf4ff', '#15307e'
    c.bone('chest', 'body', (0, .74, .44))
    c.bone('head', 'chest', (0, 1.40, .76))
    c.bone('jaw', 'head', (0, 1.36, .96))
    c.chain([(0, .60, .32), (0, 1.02, .56), (0, 1.46, .76)], [.50, .36, .33], blue, ['body', 'chest', 'head'])
    c.paint(belly, 'cap', (0, .66, .86), (0, 1.26, 1.06), .30, .20, only=[blue])
    c.ell((0, 1.64, .88), (.42, .34, .38), blue, 'head', k=.08)
    c.cap((0, 1.56, 1.10), (0, 1.50, 1.42), .28, .20, blue, 'head', k=.08)
    c.cap((0, 1.34, .98), (0, 1.32, 1.34), .22, .15, belly, 'jaw', k=.02)
    c.carve('box', ((0, 1.41, 1.36), (.4, .03, .30), (3, 0, 0)), MAW)
    for s, t in ((-1, 'l'), (1, 'r')):
        for i in range(4):
            c.spike((.20 * s - .008 * i * s, 1.45, 1.14 + i * .12), (.21 * s, 1.30, 1.15 + i * .12), .038, IVORY, 'head', 5)
        c.tube([(.26 * s, 1.90, .80), (.46 * s, 2.14, .60), (.44 * s, 2.40, .52)], [.10, .075, .006], '#ffd98a', 'head', 7, open_=True)
        e = c.bone('ear_' + t, 'head', (.38 * s, 1.62, .74))  # frills
        c.plate([(0, -.16), (0, .16), (.30, .34), (.26, .10), (.42, .02), (.26, -.10), (.30, -.32)], .05, (.36 * s, 1.62, .74), (s, .1, -.5), (0, 1, 0), aqua, e)
        a = c.bone('arm_' + t, 'body', (.46 * s, .50, .08))  # oars of fins
        c.plate([(0, -.30), (0, .30), (.52, .30), (1.10, .02), (1.40, -.34), (.96, -.36), (.50, -.44)], .11, (.42 * s, .48, .06), (s, -.10, -.05), (0, 0, 1), aqua, a, belly=.03)
        for q in (.45, .85):
            c.tube([(.42 * s, .52, .10), ((.42 + q) * s, .52 - .10 * q, .10 - q * .10)], [.035, .02], dark, a, 5)
    for i, (y, z, b) in enumerate(((1.98, .74, 'head'), (1.52, .40, 'chest'), (1.14, .06, 'body'), (1.06, -.34, 'body'), (.96, -.74, 'spine1'), (.80, -1.12, 'spine2'), (.62, -1.48, 'spine3'))):
        c.plate([(-.18, 0), (.16, 0), (-.06, .34 - i * .012), (-.20, .28)], .06, (0, y - .10, z), (0, 0, 1), (0, 1, -.2), aqua, b)
    c.plate([(-.08, -.05), (.08, .05), (.0, .50), (-.24, .62), (-.18, .24)], .06, (0, .30, -1.98), (.9, 0, -.4), (.5, .2, -1), aqua, 'spine4')
    c.plate([(-.08, -.05), (.08, .05), (.0, .50), (-.24, .62), (-.18, .24)], .06, (0, .30, -1.98), (-.9, 0, -.4), (-.5, .2, -1), aqua, 'spine4')
    for i in range(5):
        for s in (-1, 1):
            c.decal((0, .52 - i * .05, .10 - i * .42), (s, .42, 0), .06, .06, '#ffe14a', 'body' if i == 0 else 'spine%d' % i, .005, 8)
    c.eyes((.24, 1.74, 1.08), .09, .115, look=(.42, .14, 1), iris='#ffe01f', angry=.75, brow=dark)
    return c


# ================================================================ clouds
def cloudsheep():
    c = Creature('cloudsheep', tris=1300, cell=.034, blend=.06, shade=.82)
    wool, blue, face, gold = '#ffffff', '#bfe0ff', '#ffc490', '#ffc21f'
    c.bone('chest', 'body', (0, .74, .20))
    c.bone('head', 'chest', (0, .88, .52))
    for x, y, z, r in ((0, .78, -.05, .48), (.26, .86, .20, .30), (-.26, .86, .20, .30), (.30, .82, -.24, .31), (-.30, .82, -.24, .31), (0, 1.12, .06, .32), (0, 1.06, -.34, .32), (0, .74, -.52, .28), (.20, .54, .0, .30), (-.20, .54, .0, .30)):
        c.ell((x, y, z), (r, r * .92, r), wool if y > .6 else blue, 'chest' if z > .1 else 'body', k=.05)
    c.ell((0, .98, .66), (.28, .28, .28), face, 'head', k=.03)
    c.ell((0, .90, .86), (.17, .13, .13), '#ffdcb8', 'head', k=.04)
    for x, y, r in ((0, 1.28, .20), (.18, 1.22, .15), (-.18, 1.22, .15)):
        c.ell((x, y, .60), (r, r * .85, r), wool, 'head', k=.05)
    for s, t in ((-1, 'l'), (1, 'r')):
        c.tube([(.24 * s, 1.18, .56), (.44 * s, 1.24, .50), (.50 * s, 1.04, .56), (.38 * s, .94, .66), (.32 * s, 1.04, .72)], [.08, .075, .065, .045, .01], gold, 'head', 7, open_=True)
        e = c.bone('ear_' + t, 'head', (.26 * s, 1.02, .60))
        c.cap((.26 * s, 1.02, .60), (.44 * s, .88, .58), .07, .06, face, e, k=.03)
        c.ball((.05 * s, .94, .985), (.022, .016, .014), '#a8562a', 'head', 5, 3)
    quad(c, .44, (.22, .22), (.24, -.34), (.12, .105, .10, .115), '#5f7fe0', toe=.05, paw='#3450b0')
    c.bone('tail', 'body', (0, .82, -.76))
    c.ell((0, .84, -.84), (.15, .15, .15), wool, 'tail', k=.03)
    for i, col in enumerate(('#ff4f7f', '#ffd21f', '#2fd08a')):  # a rainbow for a collar
        c.torus((0, .80 + i * .02, .42 + i * .045), .30 - i * .015, .032, col, 'chest', turn=(74, 0, 0), k=.005)
    c.eyes((.13, 1.03, .8), .068, .092, look=(.36, .06, 1), iris='#3f6fe0', angry=.55, brow='#a8562a')
    cheeks(c, (.20, .92, .8), .055)
    return c


def boltfeather(L, w):
    return [(-w * .5, 0), (w * .5, 0), (w * .8, L * .42), (w * .2, L * .40), (w * .7, L), (-w * .7, L * .48), (-w * .1, L * .50)]


def thunderbird():
    c = Creature('thunderbird', tris=1100, cell=.03, blend=.08, shade=.72)
    sun, navy, white, hot = '#ffcf14', '#2342b0', '#fff8dc', '#ff7a14'
    h = bird(c, .82, sun, white, (.38, .42, .44), .33, .16)
    c.tube([h + A(0, .02, .28), h + A(0, .0, .48), h + A(0, -.12, .52)], [.085, .065, .005], hot, 'head', 7, open_=True)
    c.paint(navy, 'ell', h + A(0, .10, .10), (.40, .10, .34), only=[sun])
    for i in range(3):
        c.plate(boltfeather(.46 - i * .06, .13), .05, h + A(0, .24, -.02 - i * .10), (0, 0, -1), (0, 1, -.5 - i * .3), navy if i % 2 == 0 else hot, 'head')
    wings(c, (.30, 1.00, .0), 1.60, .52, (sun, navy), 5, tip=hot)
    c.bone('tail', 'body', (0, .62, -.38))
    for i in range(-1, 2):
        c.plate(boltfeather(.76 - abs(i) * .1, .16), .05, (i * .10, .64, -.36), (1, 0, 0), (i * .34, -.05, -1), navy if i else hot, 'tail')
    talons(c, .16, .46, hot, .14)
    c.eyes((.15, h[1] + .05, h[2] + .2), .078, .098, look=(.46, .08, 1), iris='#2fa8ff', angry=.8, brow=navy)
    return c


def windspirit():
    c = Creature('windspirit', tris=1200, cell=.032, blend=.08, shade=.82)
    mint, deep, white = '#3ff0d8', '#12b0c0', '#f0fffc'
    c.bone('head', 'body', (0, 1.06, 0))
    c.bone('tail', 'body', (0, .78, 0))
    c.bone('tail2', 'tail', (0, .46, -.06))
    c.ell((0, 1.24, 0), (.46, .42, .42), mint, 'head')
    c.chain([(0, .98, 0), (0, .66, -.02), (0, .38, -.12), (0, .16, .02)], [.38, .27, .16, .04], mint, ['body', 'tail', 'tail2', 'tail2'])
    for y, r, b in ((.86, .44, 'body'), (.60, .33, 'tail'), (.36, .22, 'tail2')):  # turning air
        pts = [(math.sin(a) * r * (1 + .02 * i), y + .05 * math.sin(a), math.cos(a) * r * (1 + .02 * i) - (.10 if b == 'tail2' else 0)) for i, a in enumerate(TAU * j / 12 for j in range(12))]
        c.tube(pts, [.01] + [.05] * 10 + [.01], white, b, 5, open_=True)
    for s, t in ((-1, 'l'), (1, 'r')):
        a = c.bone('arm_' + t, 'body', (.38 * s, 1.02, .06))
        c.chain([(.36 * s, 1.02, .06), (.62 * s, .92, .16), (.72 * s, 1.08, .32)], [.10, .09, .10], mint, [a], k=.05)
        e = c.bone('ear_' + t, 'head', (.20 * s, 1.58, -.02))
        c.tube([(.18 * s, 1.56, .0), (.34 * s, 1.80, -.06), (.56 * s, 1.80, -.14), (.58 * s, 1.64, -.12)], [.13, .10, .06, .008], deep, e, 7, open_=True)
    c.tube([(0, 1.62, .02), (0, 1.92, -.10), (.0, 1.98, -.34), (0, 1.84, -.40)], [.15, .11, .06, .008], mint, 'head', 7, open_=True)
    c.eyes((.19, 1.28, .3), .10, .14, look=(.32, .04, 1), iris='#ffb81f', angry=.6, brow=deep)
    c.ball(c.hit((0, 1.06, .2), (0, 0, 1)), (.07, .06, .03), '#0c6a78', 'head', 8, 5)
    cheeks(c, (.33, 1.12, .3), .07)
    return c


def phoenix():
    c = Creature('phoenix', tris=2100, cell=.038, blend=.09, shade=.74)
    red, hot, sun, white = '#c91f0c', '#ff8a14', '#ffd81f', '#fff4c0'
    h = bird(c, .92, red, sun, (.50, .56, .52), .42, .20)
    c.chain([(0, 1.20, .06), (0, 1.52, .16)], [.34, .30], red, ['body', 'head'])
    c.tube([h + A(0, .02, .36), h + A(0, .0, .58), h + A(0, -.14, .62)], [.10, .08, .005], '#ffb81f', 'head', 8, open_=True)
    for i in range(4):
        flame(c, h + A(0, .30 - i * .07, .06 - i * .13), .56 - i * .06, .115, 'head', (hot, sun), (0, 0, -.20 - i * .05))
    wings(c, (.40, 1.16, .0), 2.20, .72, (red, hot), 6, .07, tip=sun)
    c.bone('tail', 'body', (0, .66, -.44))
    c.bone('tail2', 'tail', (0, .56, -1.00))
    for i in range(-2, 3):
        c.plate([(-.06, 0), (.06, 0), (.10, .52), (-.10, .52)], .05, (i * .10, .68, -.42), (1, 0, 0), (i * .20, -.16, -1), red if i % 2 else hot, 'tail')
        p = A(i * .10, .68, -.42) + unit((i * .20, -.16, -1)) * .50
        c.plate([(-.08, 0), (.08, 0), (.15, .40), (0, .80 - abs(i) * .1), (-.15, .40)], .05, p, (1, 0, 0), (i * .26, .10, -1), hot if i % 2 else sun, 'tail2')
        c.ball(p + unit((i * .26, .10, -1)) * (.42) + A(0, .03, 0), (.07, .03, .09), '#28b8ff', 'tail2', 7, 4)
    talons(c, .20, .46, '#ffb81f', .18)
    for i in range(3):
        for j in range(4):
            a = math.radians(-36 + 24 * j + (12 if i % 2 else 0))
            c.decal((0, .70 + i * .17, 0), (math.sin(a), 0, math.cos(a)), .06, .04, hot, 'body', .004, 6)
    c.eyes((.18, h[1] + .05, h[2] + .26), .092, .115, look=(.44, .06, 1), iris='#2fd0ff', angry=.8, brow='#8a100c')
    return c


# ================================================================ night
def wisp():
    c = Creature('wisp', tris=900, cell=.032, blend=.10, shade=.88)
    blue, core, deep = '#38c8ff', '#eafcff', '#2f6fff'
    c.bone('head', 'body', (0, .80, 0))
    c.bone('tail', 'body', (0, .46, -.06))
    c.ell((0, .82, 0), (.48, .46, .44), blue, 'head')
    c.cap((0, .60, 0), (0, .20, -.10), .36, .05, blue, 'tail')
    c.ell((0, .76, .14), (.34, .33, .34), core, 'head', k=.02)
    for i in range(5):
        a = TAU * i / 5
        c.tube([(math.sin(a) * .28, .50, math.cos(a) * .26), (math.sin(a) * .36, .30, math.cos(a) * .34 - .05), (math.sin(a) * .28, .12, math.cos(a) * .26 - .10)], [.12, .075, .006], deep if i % 2 else blue, 'tail', 6, open_=True)
    for i, (x, z, H, r, l) in enumerate(((0, 0, .74, .26, 0), (.24, -.02, .50, .17, .10), (-.24, -.02, .54, .17, -.10))):
        e = c.bone('ear_' + 'clr'[i] if i else 'tuft1', 'head', (x, 1.14, z))
        c.tube([(x, 1.06, z), (x + l * .5, 1.06 + H * .4, z - .02), (x + l * 1.6, 1.06 + H * .75, z - .08), (x + l * 1.2, 1.06 + H, z - .04)], [r, r * .85, r * .4, .004], blue if i == 0 else deep, e, 7, open_=True)
    for s, t in ((-1, 'l'), (1, 'r')):
        a = c.bone('arm_' + t, 'body', (.44 * s, .68, .08))
        c.ell((.56 * s, .66, .18), (.12, .11, .12), blue, a, k=.03)
    c.eyes((.17, .84, .3), .095, .14, look=(.28, .04, 1), iris='#8a3fff', angry=.55, brow=deep)
    c.ball(c.hit((0, .62, .2), (0, 0, 1)), (.055, .065, .03), '#1c2f7a', 'head', 8, 5)
    return c


def spider():
    c = Creature('spider', tris=1100, cell=.032, blend=.06, shade=.76)
    violet, deep, neon, hot = '#8f4dff', '#5a24c0', '#3fffcf', '#ff4fb0'
    c.bone('head', 'body', (0, .62, .30))
    c.bone('tail', 'body', (0, .64, -.16))
    c.ell((0, .60, .06), (.30, .24, .30), deep, 'body')
    c.ell((0, .80, -.52), (.48, .44, .52), violet, 'tail', k=.05)
    c.ell((0, .66, .44), (.34, .29, .28), violet, 'head', k=.06)
    for i, (z, w) in enumerate(((-.36, .20), (-.58, .26), (-.80, .18))):
        c.decal((0, .8, -.52), (0, 1, (z + .52) * 2.2), w * .7, .06, neon if i % 2 == 0 else hot, 'tail', .006, shape=[(0, 1), (1, .1), (.35, 0), (1, -.9), (0, -.3), (-1, -.9), (-.35, 0), (-1, .1)])
    for s, t in ((-1, 'l'), (1, 'r')):
        for i in range(4):
            z = .26 - i * .14
            dz = (.42, .14, -.16, -.46)[i]
            leg(c, '%d%s' % (i, t), (.24 * s, .58, z), (.72 * s, .98, z + dz * .7), (1.02 * s, .02, z + dz * 1.25), (.075, .06, .045, .022), deep, toe=0, k=.03)
            ring(c, (.72 * s, .98, z + dz * .7), (.6 * s, -.3, dz), .068, .022, neon, 'leg_%d%s2' % (i, t), 7, 4)
        c.tube([(.12 * s, .50, .64), (.15 * s, .40, .78), (.10 * s, .26, .80)], [.06, .05, .005], IVORY, 'head', 6, open_=True)
        c.decal((.26 * s, .82, .5), (.8 * s, .6, 1), .042, .05, hot, 'head', .010, 8, dome=.01)
        c.decal((.10 * s, .90, .5), (.25 * s, .9, .8), .036, .042, hot, 'head', .010, 8, dome=.01)
    c.eyes((.14, .70, .6), .092, .115, look=(.28, .10, 1), iris=hot, angry=.65, brow=neon)
    return c


def demoneye():
    c = Creature('demoneye', tris=1000, cell=.034, blend=.05, shade=.82)
    white, lid, deep, gold = '#fff4f0', '#ff4f9c', '#a81f6a', '#ffb000'
    c.bone('head', 'body', (0, .96, 0))
    c.ell((0, .96, 0), (.50, .50, .50), white, 'head')
    c.ell((0, 1.06, -.09), (.545, .50, .50), lid, 'head', k=.015)
    c.ell((0, .80, -.12), (.53, .44, .49), lid, 'head', k=.015)
    look = (0, .04, 1)
    e = c.bone('eye_l', 'head', (0, .94, .48))
    c.decal((0, .94, 0), look, .27, .27, gold, e, .010, 18, dome=.016)
    c.decal((0, .94, 0), look, .20, .20, '#ff6a14', e, .030, 16)
    c.decal((0, .94, 0), look, .085, .17, INK, e, .038, 12)
    c.decal((-.10, 1.05, 0), look, .055, .055, '#ffffff', e, .046, 8)
    for s, t in ((-1, 'l'), (1, 'r')):
        b = c.bone('brow_' + t, 'head', (.2 * s, 1.30, .4))
        c.tube([c.hit((x * s, y, .1), (x * .5 * s, .25, 1), .5) + A(0, 0, .03) for x, y in ((.04, 1.22), (.20, 1.30), (.38, 1.40))], [.045, .06, .02], deep, b, 6)
        c.tube([(.26 * s, 1.40, -.02), (.42 * s, 1.62, .0), (.38 * s, 1.86, .06)], [.10, .075, .006], IVORY, 'head', 7, open_=True)
    membrane(c, (.46, 1.06, -.12), .84, .50, lid, deep, lift=.26)
    for i in range(5):
        a = TAU * i / 5 + .3
        s, o = math.sin(a), math.cos(a)
        t = c.bone('tuft%d' % (i + 1), 'body', (s * .20, .54, o * .20))
        c.tube([(s * .20, .58, o * .20), (s * .28, .38, o * .26), (s * .18, .20, o * .22), (s * .26, .08, o * .28)], [.075, .055, .04, .008], deep if i % 2 else lid, t, 6, open_=True)
    return c


def shadowlord():
    c = Creature('shadowlord', tris=2500, cell=.044, blend=.09, shade=.74)
    robe, trim, glow, dark, bone_ = '#6a2fd0', '#d07aff', '#ff3fc8', '#2c1468', '#ffe8c8'
    c.bone('chest', 'body', (0, 1.02, 0))
    c.bone('head', 'chest', (0, 1.56, .10))
    c.bone('jaw', 'head', (0, 1.58, .30))
    c.bone('tail', 'body', (0, .70, -.06))
    c.cyl((0, .70, -.02), .66, .40, .52, .10, robe, 'tail')
    c.ell((0, 1.22, 0), (.52, .40, .36), robe, 'chest', k=.14)
    c.ell((0, 1.80, .10), (.38, .40, .36), robe, 'head', k=.10)
    c.ell((0, 1.76, .28), (.28, .31, .24), dark, 'head', k=.015)
    for i in range(11):  # the robe's torn hem
        a = TAU * i / 11
        s, o = math.sin(a), math.cos(a)
        c.spike((s * .54, .34, o * .54 - .02), (s * .70, .04 + .08 * (i % 2), o * .70 - .02), .17, trim if i % 2 else robe, 'tail', 6)
    for s, t in ((-1, 'l'), (1, 'r')):
        arm(c, t, (.56 * s, 1.34, .02), (.84 * s, 1.06, .14), (.92 * s, .84, .40), (.19, .17, .20, .17), robe, fist=dark, claws=bone_)
        c.ell((.60 * s, 1.44, .0), (.26, .17, .27), trim, 'chest', turn=(0, 0, -18 * s), k=.02)
        for j in range(2):
            c.spike((.66 * s, 1.52, -.10 + j * .20), (.94 * s, 1.80 - j * .06, -.14 + j * .22), .09, bone_, 'chest', 6)
        c.tube([(.24 * s, 2.06, .08), (.50 * s, 2.26, .02), (.50 * s, 2.62, .08), (.34 * s, 2.78, .12)], [.12, .10, .06, .006], bone_, 'head', 8, open_=True)
        c.tube([(.84 * s, 1.08, .12), (.92 * s, .88, .36)], [.20, .235], trim, 'arm_%s2' % t, 9, open_=True)
    seam(c, (0, 1.70, .0), [(-.62, -.62, 1), (-.80, 0, 1), (-.62, .62, 1), (0, .95, 1), (.62, .62, 1), (.80, 0, 1), (.62, -.62, 1)], .045, trim, 'head')
    seam(c, (0, .8, 0), [(0, .85, 1), (0, .4, 1), (0, 0, 1), (0, -.42, 1)], .05, trim, 'tail')
    c.ball(c.hit((0, 1.24, 0), (0, .1, 1)), (.13, .15, .07), glow, 'chest', 8, 6)
    for i in (-1, 0, 1):
        crystal(c, (i * .15, 2.12, .20 - .05 * abs(i)), (i * .3, 1, .15), .38 if not i else .26, .085, glow, 'head', 5)
    n, V, F = 7, [], []
    b = c.bone('scarf', 'chest', (0, 1.44, -.30))  # the cloak
    for j in range(5):
        for i in range(n):
            u, v = i / (n - 1) * 2 - 1, j / 4
            w = .50 + .46 * v
            V.append((u * w, 1.50 - v * 1.30, -.28 - .30 * v - .14 * (1 - u * u) + .05 * math.cos(u * 8) * v))
    for j in range(4):
        for i in range(n - 1):
            p = j * n + i
            F += [(p, p + 1, p + n + 1), (p, p + n + 1, p + n)]
    m = len(V)
    c.mesh(V + [(x, y, z - .03) for x, y, z in V], F + [tuple(m + i for i in f[::-1]) for f in F], '#e0207a', b)
    c.eyes((.13, 1.82, .4), .085, .075, look=(.18, .02, 1), iris=glow, ink='#ffd0f4', angry=.8, brow=glow)
    for x in (-.11, -.04, .04, .11):
        c.spike((x, 1.62, .49), (x, 1.54, .50), .03, bone_, 'head', 4)
    return c


SETS = {
    'candy': [jelly, gummy, lollipop, bunny, chocobeetle, cake, gingerbread, jellyqueen],
    'ice': [snowball, penguin, icebloom, seal, owl, yeti, mammoth, frostowl],
    'lava': [lambda: slime('magmaslime'), lambda: slime('minislime', True), firelizard, volcano, firebat, magmacrab, magmaturtle, lavaworm, golem, dragon],
    'toy': [toysoldier, windmouse, jackbox, robot],
    'jungle': [monkey, snake, chameleon, flytrap, gorilla],
    'ocean': [jellyzap, hammershark, urchin, leviathan],
    'cloud': [cloudsheep, thunderbird, windspirit, phoenix],
    'shadow': [wisp, spider, demoneye, shadowlord],
}
