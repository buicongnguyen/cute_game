"""The creatures of the home world, as volumes for sculpt.py. Heights are before the game's own scale (src/enemy-types.ts
ENEMY_SCALE). The bone names are what the game moves (src/features/creature-rig.ts): head, jaw, tail, ears, wings,
stem, arms, claws, and legs as `leg_<place>`, `..2` (knee) and `..3` (ankle). Every design is original."""
from sculpt import Creature, A, TAU
import math

INK, MAW, TONGUE, IVORY = '#1b1830', '#7a1430', '#ff6f8f', '#fff6de'


def leg(c, tag, hip, knee, foot, r, colour, paw=None, sock=None, parent='body', toe=.10, claws=None, k=.07):
    """A jointed leg: r = (thigh, knee, ankle, paw)."""
    a = c.bone('leg_' + tag, parent, hip)
    b = c.bone('leg_' + tag + '2', a, knee)
    c.cap(hip, knee, r[0], r[1], colour, (a, b), k)
    if not toe:  # a pointed leg (crabs, spiders): it ends in its tip
        c.info.setdefault('tips', {})['leg_' + tag] = [round(float(x), 4) for x in foot]
        c.cap(knee, foot, r[1], r[3], colour, b, k)
        return a
    d = c.bone('leg_' + tag + '3', b, foot)
    ankle = A(*foot) + A(0, r[3] * .5, 0)
    c.cap(knee, ankle, r[1], r[2], colour, (b, d), k)
    c.ell(A(*foot) + A(0, r[3] * .02, toe * .45), (r[3], r[3] * .78, r[3] + toe * .5), paw or sock or colour, d, k=k * .7)
    if sock:
        c.cap(A(*knee) * .35 + ankle * .65, ankle, r[2] * 1.02, r[2] * 1.05, sock, d, k=.03)
    if claws:
        for i in (-1, 0, 1):
            p = A(*foot) + A(i * r[3] * .55, -r[3] * .28, toe * .95 + r[3] * (.72 - .12 * abs(i)))
            c.spike(p, p + A(i * .01, -r[3] * .18, r[3] * .62), r[3] * .2, claws, d, 5)
    return a


def arm(c, tag, shoulder, elbow, hand, r, colour, fist=None, parent='chest', claws=None, k=.07):
    a = c.bone('arm_' + tag, parent, shoulder)
    b = c.bone('arm_' + tag + '2', a, elbow)
    c.cap(shoulder, elbow, r[0], r[1], colour, (a, b), k)
    c.cap(elbow, hand, r[1], r[2], colour, b, k)
    c.ell(hand, r[3], fist or colour, b, k=k * .6)
    if claws:
        d = (A(*hand) - A(*elbow)) / max(1e-6, float(((A(*hand) - A(*elbow)) ** 2).sum()) ** .5)
        for i in (-1, 0, 1):
            p = A(*hand) + d * r[3] * .7 + A(i * r[3] * .5, 0, r[3] * .35)
            c.spike(p, p + d * r[3] * .85 + A(0, 0, r[3] * .2), r[3] * .19, claws, b, 5)
    return a


def ears(c, at, tip, r, colour, inner=None, parent='head', flat=.45):
    for s, t in ((-1, 'l'), (1, 'r')):
        base, end = A(at[0] * s, *at[1:]), A(tip[0] * s, *tip[1:])
        e = c.bone('ear_' + t, parent, base)
        c.cap(base, end, r, r * .16, colour, e, k=.05)
        if inner:
            m = base * .55 + end * .45
            c.decal(m, (.25 * s, .1, 1), r * .5, r * 1.05, inner, e, .004, 10, turn=-math.degrees(math.atan2(end[0] - base[0], end[1] - base[1])))


def mouth_line(c, at, w, colour='#3a1d33', bone='head', sad=0.0, r=.011, look=(0, 0, 1)):
    """A drawn mouth: `sad` > 0 turns its ends down."""
    pts = []
    for i in range(7):
        t = i / 3 - 1
        p = A(at[0] + t * w, at[1] - sad * w * t * t, at[2])
        pts.append(c.hit(p, look, .3) + A(*look) * .006)
    c.tube(pts, [r * .4, r, r, r, r, r, r * .4], colour, bone, 5)


def cheeks(c, at, w, colour='#ff8fb0', bone='head', look=(.75, .05, 1)):
    for s in (-1, 1):
        c.decal((at[0] * s, at[1], at[2]), (look[0] * s, look[1], look[2]), w, w * .72, colour, bone, .005, 10)


def fangs(c, pts, h, r, bone='head', colour=IVORY, up=False):
    for x, y, z in pts:
        c.spike((x, y, z), (x * .96, y + (h if up else -h), z + .01), r, colour, bone, 5)


# ---------------------------------------------------------------- small creatures
def mushroom(cid='mushroom', king=False):
    big = 1.0
    c = Creature(cid, tris=900 if not king else 1700, cell=.036 if not king else .042, blend=.08, shade=.8)
    cap, spot, skin = ('#ff2f5b', '#fff7e6', '#fff0d2') if not king else ('#d81e8c', '#ffd23c', '#ffeccb')
    h = 2.35 if not king else 2.55
    s = h / 2.35
    c.bone('chest', 'body', (0, .62 * s, 0))
    c.bone('head', 'chest', (0, 1.30 * s, 0))
    for sd, t in ((-1, 'l'), (1, 'r')):
        leg(c, t, (.24 * sd, .42 * s, 0), (.26 * sd, .24 * s, .03), (.27 * sd, .10, .02), (.2, .16, .15, .19), skin, paw='#a5562c', toe=.14)
        arm(c, t, (.52 * sd, .86 * s, .04), (.70 * sd, .70 * s, .10), (.74 * sd, .56 * s, .22), (.12, .10, .09, .13), skin, k=.06)
    c.ell((0, .74 * s, 0), (.56, .54 * s, .52), skin, 'body', k=.1)
    c.cap((0, .9 * s, 0), (0, 1.36 * s, 0), .47, .36, skin, ('chest', 'head'), k=.12)
    # the cap: a dome with a rolled rim and soft gills
    c.ell((0, 1.50 * s, 0), (1.03, .30, 1.03), cap, 'head', k=.03)
    c.ell((0, 1.68 * s, -.02), (.90, .66, .90), cap, 'head', k=.16)
    c.carve('ell', ((0, 1.22 * s, 0), (.80, .22, .80), (0, 0, 0)), '#ffcfa3')
    for a, e, r in ((20, 38, .24), (95, 30, .20), (160, 44, .22), (232, 34, .25), (300, 42, .19), (60, 72, .2), (205, 74, .18), (340, 12, .15), (128, 10, .16)):
        x, y = math.radians(a), math.radians(e)
        d = (math.sin(x) * math.cos(y), math.sin(y), math.cos(x) * math.cos(y))
        c.decal((0, 1.55 * s, 0), d, r * .84, r * .84, spot, 'head', .004, 12, dome=.02)
    c.eyes((.22, .93 * s, .3), .105, .155, look=(.34, .02, 1), iris='#7a4bff' if king else '#b0502a', angry=.55, big=1)
    cheeks(c, (.36, .76 * s, .2), .085)
    mouth_line(c, (0, .72 * s, .3), .11, sad=.5)
    if king:
        c.crown((0, 2.30 * s, -.02), .40, .34)
        for sd in (-1, 1):  # a grand moustache
            c.tube([(0, .76 * s, .57), (.16 * sd, .72 * s, .60), (.33 * sd, .74 * s, .54), (.44 * sd, .86 * s, .46)], [.07, .085, .06, .012], '#fffaf0', 'head', 8)
    return c


def boar():
    """A steamed bun with a pig's face."""
    c = Creature('boar', tris=1200, cell=.03, blend=.08)
    dough, crust, pig = '#fff0d0', '#ef9d3c', '#ff8fae'
    c.bone('chest', 'body', (0, .72, .1))
    c.bone('head', 'chest', (0, .74, .46))
    c.ell((0, .80, -.08), (.62, .55, .70), dough, 'body', k=.1)
    c.ell((0, .98, -.1), (.44, .44, .46), dough, 'body', k=.14)
    c.ell((0, .75, .52), (.42, .38, .34), dough, 'head', k=.12)
    for i in range(9):  # the bun's pleats, gathered at the top
        a = TAU * i / 9
        ridge = [c.hit((0, .95, -.1), (math.sin(a + t), up, math.cos(a + t))) for t, up in ((0, .18), (.14, .45), (.34, .9), (.62, 1.9), (.95, 5))]
        c.tube(ridge, [.006, .022, .028, .026, .012], '#f2cf95', 'body', 5, open_=True)
    c.ball((0, 1.41, -.1), (.12, .07, .12), '#ff3d2e', 'body', 10, 6)
    c.cap((0, .68, .74), (0, .67, .92), .19, .17, pig, 'head', k=.05)
    for sd in (-1, 1):
        c.decal((.07 * sd, .67, .9), (0, 0, 1), .036, .055, '#b8325c', 'head', .006, 8)
        c.spike((.20 * sd, .60, .74), (.27 * sd, .78, .86), .045, IVORY, 'head', 7, bend=(.05 * sd, -.03, .03))
    ears(c, (.27, 1.02, .46), (.40, 1.22, .50), .13, pig, '#ff5f8c')
    for t, x, z in (('fl', -.33, .34), ('fr', .33, .34), ('bl', -.33, -.42), ('br', .33, -.42)):
        leg(c, t, (x, .50, z), (x * 1.04, .30, z + .02), (x * 1.05, .085, z), (.20, .165, .15, .16), dough, paw=crust, toe=.05)
    t = c.bone('tail', 'body', (0, .88, -.74))
    c.tube([(0, .86, -.70), (.05, .95, -.80), (-.04, 1.02, -.84), (-.03, .94, -.90), (.05, .96, -.93)], [.05, .045, .04, .035, .02], pig, t, 7)
    c.eyes((.19, .88, .6), .078, .115, look=(.42, .16, 1), iris='#a34a1e', angry=.5)
    cheeks(c, (.33, .70, .6), .07)
    return c


def bee():
    c = Creature('bee', tris=1000, cell=.026, blend=.07)
    gold, ink = '#ffc400', '#33233f'
    c.bone('head', 'body', (0, 1.02, .34))
    c.bone('tail', 'body', (0, .92, -.18))
    c.ell((0, 1.00, .06), (.33, .31, .32), gold, 'body', k=.1)
    c.ell((0, .90, -.36), (.36, .34, .46), gold, 'tail', k=.1)
    c.ell((0, 1.06, .44), (.34, .31, .29), gold, 'head', k=.05)
    for z in (-.20, -.45, -.68):
        c.paint(ink, 'box', (0, .9, z), (.6, .6, .062), only=[gold])
    c.ell((0, 1.10, .14), (.36, .30, .10), '#fff1c4', 'body', k=.05)
    c.spike((0, .86, -.80), (0, .78, -1.10), .075, ink, 'tail', 8)
    for sd, t in ((-1, 'l'), (1, 'r')):
        w = c.bone('wing_' + t, 'body', (.13 * sd, 1.24, .02))
        outline = [(0, 0), (.16, .13), (.42, .20), (.70, .15), (.84, .02), (.74, -.12), (.46, -.17), (.18, -.10)]
        c.plate(outline, .03, (.13 * sd, 1.24, .02), (sd, .28, -.25), (0, .1, 1), '#c9f0ff', w, bend=.05)
        c.plate([(p[0] * .62, p[1] * .7) for p in outline], .03, (.13 * sd, 1.20, -.14), (sd, .12, -.6), (0, .1, 1), '#eafaff', w)
        a = c.bone('ear_' + t, 'head', (.10 * sd, 1.32, .50))
        c.tube([(.10 * sd, 1.30, .50), (.15 * sd, 1.46, .58), (.20 * sd, 1.52, .70)], [.026, .02, .018], ink, a, 6)
        c.ball((.20 * sd, 1.53, .71), .05, '#ff7a1a', a, 8, 5)
        for i, z in enumerate((.16, -.02)):
            q = 'leg_%s%s' % ('fm'[i], t)
            c.bone(q, 'body', (.14 * sd, .74, z))
            c.tube([(.14 * sd, .76, z), (.24 * sd, .62, z + .02), (.22 * sd, .46, z - .06)], [.035, .032, .02], ink, q, 6)
    c.eyes((.17, 1.10, .5), .095, .13, look=(.5, .12, 1), iris='#ff7a1a', angry=.6)
    mouth_line(c, (0, .93, .6), .07, sad=-.3)
    cheeks(c, (.27, .97, .5), .055)
    return c


def frog():
    c = Creature('frog', tris=1200, cell=.028, blend=.09)
    skin, belly, spot = '#3fd63c', '#f4ffb0', '#a24bff'
    c.bone('head', 'body', (0, .70, .18))
    c.bone('jaw', 'head', (0, .56, .10))
    c.ell((0, .52, -.06), (.54, .42, .58), skin, 'body', k=.1)
    c.ell((0, .78, .26), (.56, .34, .44), skin, 'head', k=.12)
    c.ell((0, .60, .30), (.50, .18, .40), belly, 'jaw', k=.06)
    c.paint(belly, 'ell', (0, .34, .34), (.44, .34, .44), only=[skin])
    for sd in (-1, 1):
        c.ell((.31 * sd, 1.08, .26), (.21, .21, .20), skin, 'head', k=.08)
    for x, y, z, r in ((0, .95, -.25, .15), (.34, .86, -.34, .11), (-.36, .84, -.28, .12), (.10, .78, -.62, .1), (-.14, 1.02, .02, .08)):
        c.decal((x * .6, .5, z * .6), (x * .8, y - .42, z * .8), r, r, spot, 'body', .004, 11, dome=.012)
    for sd, t in ((-1, 'l'), (1, 'r')):
        a = c.bone('leg_b' + t, 'body', (.42 * sd, .48, -.34))
        b = c.bone('leg_b' + t + '2', a, (.62 * sd, .42, -.02))
        d = c.bone('leg_b' + t + '3', b, (.60 * sd, .08, -.30))
        c.cap((.40 * sd, .44, -.34), (.60 * sd, .42, -.04), .26, .17, skin, (a, b), k=.08)
        c.cap((.60 * sd, .40, -.04), (.58 * sd, .12, -.32), .14, .10, skin, (b, d), k=.05)
        for i in (-1, 0, 1):
            c.cap((.58 * sd, .07, -.28), (.62 * sd + i * .13, .05, .02 - abs(i) * .04), .07, .055, '#ffb02e', d, k=.05)
        a = c.bone('leg_f' + t, 'body', (.38 * sd, .44, .28))
        b = c.bone('leg_f' + t + '2', a, (.48 * sd, .26, .34))
        d = c.bone('leg_f' + t + '3', b, (.46 * sd, .06, .42))
        c.cap((.36 * sd, .44, .28), (.47 * sd, .26, .34), .14, .10, skin, (a, b), k=.08)
        c.cap((.47 * sd, .26, .34), (.46 * sd, .10, .42), .10, .08, skin, (b, d), k=.05)
        for i in (-1, 0, 1):
            c.cap((.46 * sd, .06, .42), (.46 * sd + i * .10, .045, .56 - abs(i) * .04), .055, .05, '#ffb02e', d, k=.04)
    c.eyes((.31, 1.10, .34), .115, .135, look=(.30, .10, 1), iris='#ffb52e', angry=.45, brow='#1f7a2a')
    mouth_line(c, (0, .68, .5), .30, sad=-.35, r=.015)
    cheeks(c, (.42, .70, .45), .07)
    return c


def crab():
    """A lobster fit for a plate: a slice of lemon on its back, herbs, and a shell that shines."""
    c = Creature('crab', tris=1450, cell=.028, blend=.06)
    red, dark, pale = '#ff3a1c', '#c4120f', '#ffb35c'
    c.bone('head', 'body', (0, .52, .30))
    c.ell((0, .50, .14), (.36, .27, .46), red, 'body', k=.06)
    c.ell((0, .52, .46), (.28, .22, .24), red, 'head', k=.08)
    prev = 'body'
    for i, (z, r) in enumerate(((-.36, .29), (-.60, .25), (-.82, .20))):
        b = c.bone('tail%s' % ('' if i == 0 else i + 1), prev, (0, .46 - i * .03, z + .12))
        c.ell((0, .47 - i * .035, z), (r, r * .78, .17), red if i % 2 == 0 else dark, b, k=.025)
        prev = b
    for i in range(5):
        a = math.radians(-60 + 30 * i)
        c.plate([(-.05, 0), (.05, 0), (.10, .20), (.05, .30), (-.05, .30), (-.10, .20)], .05, (0, .37, -.92), (math.cos(a), 0, math.sin(a)), (math.sin(a), -.12, -math.cos(a)), red if i % 2 else dark, prev)
    c.paint(pale, 'ell', (0, .20, .1), (.30, .16, .5), only=[red])
    for sd, t in ((-1, 'l'), (1, 'r')):
        a = c.bone('arm_' + t, 'body', (.28 * sd, .46, .40))
        b = c.bone('arm_%s2' % t, a, (.54 * sd, .44, .56))
        d = c.bone('claw_' + t, b, (.60 * sd, .50, .74))
        c.cap((.26 * sd, .46, .38), (.54 * sd, .42, .56), .085, .09, red, (a, b), k=.04)
        c.ell((.60 * sd, .47, .78), (.19, .15, .24), red, b, turn=(0, 8 * sd, 0), k=.05)
        c.cap((.68 * sd, .47, .92), (.60 * sd, .49, 1.20), .115, .03, red, b, k=.05)
        c.cap((.49 * sd, .50, .90), (.49 * sd, .52, 1.12), .075, .025, pale, d, k=.02)
        for i, z in enumerate((.26, .06, -.14, -.32)):
            q = 'leg_%d%s' % (i, t)
            lx = .72 + .03 * (i % 2)
            fz = z + (.16, .04, -.08, -.20)[i]
            leg(c, '%d%s' % (i, t), (.24 * sd, .42, z), (.56 * sd, .56, z + (.10, .03, -.05, -.12)[i]), (lx * sd, .03, fz), (.065, .055, .038, .03), dark if i % 2 else red, toe=.0, k=.03)
        e = c.bone('ear_' + t, 'head', (.10 * sd, .66, .62))
        c.tube([(.10 * sd, .64, .62), (.26 * sd, .98, .82), (.52 * sd, 1.20, .70), (.80 * sd, 1.22, .34)], [.03, .024, .018, .008], dark, e, 6)
        c.tube([(.06 * sd, .60, .66), (.12 * sd, .78, .92), (.24 * sd, .88, 1.06)], [.022, .016, .006], red, e, 5)
        c.ell((.17 * sd, .74, .52), (.10, .11, .10), red, 'head', k=.05)
    # the garnish
    c.tube([(0, .74, .02), (0, .80, .02)], [.24, .24], '#ffd400', 'body', 18)
    c.tube([(0, .79, .02), (0, .815, .02)], [.205, .205], '#fff9b8', 'body', 18)
    for i in range(6):
        a = TAU * i / 6
        c.plate([(-.012, .04), (.012, .04), (.05, .17), (-.05, .17)], .012, (0, .822, .02), (math.cos(a), 0, -math.sin(a)), (math.sin(a), 0, math.cos(a)), '#ffe14a', 'body')
    for i in range(4):
        a = TAU * i / 4 + .4
        c.plate([(0, 0), (.05, .07), (0, .20), (-.05, .07)], .02, (-.16, .80, -.18), (math.cos(a), .3, -math.sin(a)), (math.sin(a), .7, math.cos(a)), '#36cf3a', 'body')
    c.eyes((.17, .78, .54), .072, .088, look=(.25, .22, 1), iris='#ffb000', angry=.5, brow='#7a0c12')
    mouth_line(c, (0, .50, .6), .08, sad=.4)
    return c


def cactus():
    """A cross pineapple in a pot of its own sand."""
    c = Creature('cactus', tris=900, cell=.03, blend=.07)
    skin, eye, leaf, leaf2 = '#ffb10a', '#d9680f', '#1fae3f', '#8be02c'
    c.bone('stem', 'body', (0, .10, 0))
    c.bone('stem2', 'stem', (0, .62, 0))
    c.bone('head', 'stem2', (0, 1.26, 0))
    c.ell((0, .10, 0), (.62, .12, .62), '#ffd98a', 'body', k=.02)
    c.ell((0, .74, 0), (.52, .66, .50), skin, 'stem2', k=.1)
    c.ell((0, .46, 0), (.50, .40, .48), skin, 'stem', k=.12)
    for r in range(5):  # scales in a criss-cross
        for i in range(9):
            a, y = TAU * (i + .5 * (r % 2)) / 9, .34 + r * .21
            if r in (2, 3) and abs(math.sin(a / 2)) < .42:
                continue  # the face
            d = (math.sin(a), .05, math.cos(a))
            p = c.hit((0, y, 0), d)
            c.spike(p - A(*d) * .03, p + A(*d) * .055 + A(0, .03, 0), .062, eye, 'stem2' if r > 1 else 'stem', 4)
    for ring, (n, L, t, col) in enumerate(((7, .50, 62, leaf), (6, .56, 38, leaf2), (4, .56, 14, leaf))):
        for i in range(n):
            a = TAU * (i + ring * .5) / n
            t2 = math.radians(t)
            out = A(math.sin(a), 0, math.cos(a))
            up = out * math.sin(t2) + A(0, math.cos(t2), 0)
            c.plate([(-.045, 0), (.045, 0), (.085, L * .45), (0, L), (-.085, L * .45)], .035, A(0, 1.32, 0) + out * .10, (math.cos(a), 0, -math.sin(a)), up, col, 'head', bend=-.03, belly=.012)
    for sd, t in ((-1, 'l'), (1, 'r')):
        a = c.bone('arm_' + t, 'stem2', (.46 * sd, .72, .06))
        c.plate([(-.07, 0), (.07, 0), (.13, .22), (.06, .46), (0, .54), (-.06, .46), (-.13, .22)], .05, (.44 * sd, .68, .06), (0, .2, 1), (sd, .55, .12), leaf, a, bend=-.02, belly=.02)
    c.eyes((.18, .88, .3), .095, .135, look=(.36, .05, 1), iris='#7a2b12', angry=.6, bone='stem2', brow='#7a2b12')
    mouth_line(c, (0, .66, .3), .10, sad=.6, bone='stem2')
    cheeks(c, (.32, .70, .3), .075, '#ff6f5a', 'stem2')
    return c


def wolf():
    c = Creature('wolf', tris=1500, cell=.028, blend=.09)
    fur, dark, pale = '#6f8fd0', '#3f5596', '#f3f7ff'
    c.bone('chest', 'body', (0, .76, .12))
    c.bone('head', 'chest', (0, 1.02, .46))
    c.bone('jaw', 'head', (0, .92, .62))
    c.ell((0, .78, .20), (.29, .31, .34), fur, 'chest', k=.1)
    c.ell((0, .80, -.30), (.23, .24, .36), fur, 'body', k=.12)
    c.cap((0, .88, .28), (0, 1.04, .46), .27, .24, fur, ('chest', 'head'), k=.1)
    c.ell((0, 1.10, .54), (.34, .29, .29), fur, 'head', k=.08)
    c.cap((0, 1.03, .74), (0, 1.00, .98), .15, .10, pale, 'head', k=.06)  # muzzle
    c.cap((0, .92, .70), (0, .90, .90), .10, .07, pale, 'jaw', k=.03)
    c.ell((0, 1.05, 1.06), (.062, .05, .05), INK, 'head', k=.01)
    for sd in (-1, 1):  # cheek ruffs
        c.spike((.27 * sd, 1.04, .50), (.47 * sd, .88, .42), .12, fur, 'head', 7)
        c.spike((.24 * sd, .95, .50), (.38 * sd, .74, .44), .10, pale, 'head', 7)
    for x, y, z, l in ((0, .70, .52, .26), (.15, .74, .47, .22), (-.15, .74, .47, .22)):  # chest tuft
        c.spike((x, y + .06, z - .05), (x * .9, y - l * .62, z + .07), .11, pale, 'chest', 7)
    c.paint(dark, 'ell', (0, 1.10, -.18), (.20, .22, .72), only=[fur])
    c.paint(dark, 'ell', (0, 1.42, .52), (.12, .20, .34), only=[fur])
    c.paint(pale, 'ell', (0, .52, -.05), (.18, .16, .60), only=[fur])
    for sd in (-1, 1):
        c.paint(pale, 'ell', (.17 * sd, 1.26, .80), (.07, .05, .07), only=[fur])
    ears(c, (.21, 1.30, .48), (.29, 1.62, .44), .115, dark, '#ff9fc0')
    c.bone('tail', 'body', (0, .90, -.60))
    c.bone('tail2', 'tail', (0, 1.02, -.86))
    c.chain([(0, .88, -.56), (0, 1.02, -.84), (0, 1.26, -1.00)], [.10, .19, .13], fur, ['tail', 'tail2'], k=.08)
    c.cap((0, 1.24, -.99), (0, 1.42, -1.02), .13, .02, pale, 'tail2', k=.04)
    for t, x, z, back in (('fl', -.19, .26, 0), ('fr', .19, .26, 0), ('bl', -.18, -.46, 1), ('br', .18, -.46, 1)):
        knee = (x * 1.05, .40, z + (.10 if back else -.05))
        leg(c, t, (x, .70 if back else .66, z), knee, (x * 1.08, .075, z + (-.04 if back else 0)), (.165 if back else .135, .095, .078, .115), fur, sock=pale, toe=.09, parent='body' if back else 'chest')
    c.eyes((.165, 1.13, .7), .075, .105, look=(.42, .10, 1), iris='#ffc42e', angry=.62, brow=dark)
    fangs(c, [(.055, .95, .93), (-.055, .95, .93)], .07, .022)
    return c


def chomper():
    c = Creature('chomper', tris=1250, cell=.03, blend=.07)
    stem, leaf, head, petal, petal2 = '#25b04a', '#5fe03a', '#46d23c', '#ff2f78', '#ff86b8'
    prev = 'body'
    pts = [(0, .06, 0), (0, .44, -.10), (0, .86, -.06), (0, 1.22, .06)]
    for i, p in enumerate(pts[:3]):
        prev = c.bone('stem%s' % ('' if i == 0 else i + 1), prev, p)
    c.bone('head', 'stem3', pts[3])
    c.bone('jaw', 'head', (0, 1.44, .02))
    c.chain(pts, [.17, .12, .11, .14], stem, ['stem', 'stem2', 'stem3', 'head'], k=.05)
    c.ell((0, .07, 0), (.32, .11, .32), stem, 'body', k=.06)
    c.ell((0, 1.58, .16), (.46, .44, .44), head, 'head', k=.05)
    c.ell((0, 1.40, .24), (.41, .26, .40), leaf, 'jaw', k=.03)
    # a wide mouth, cut right through between the two halves
    c.carve('ell', ((0, 1.46, .52), (.37, .13, .40), (-6, 0, 0)), MAW)
    c.ell((0, 1.40, .38), (.17, .05, .24), TONGUE, 'jaw', k=.02)
    for i in range(7):
        a = math.radians(-66 + 22 * i)
        x, z = math.sin(a) * .335, .17 + math.cos(a) * .365
        c.spike((x, 1.56, z), (x * .97, 1.42, z + .01), .045, IVORY, 'head', 5)
        if i % 2 == 0:
            c.spike((x * .92, 1.36, z), (x * .92, 1.48, z), .036, IVORY, 'jaw', 5)
    for i in range(10):
        a = TAU * i / 10
        up = A(math.sin(a), math.cos(a), -.18)
        c.plate([(-.06, 0), (.06, 0), (.17, .22), (.13, .40), (0, .47), (-.13, .40), (-.17, .22)], .06, A(math.sin(a) * .36, 1.60 + math.cos(a) * .36, -.02), (math.cos(a), -math.sin(a), 0), up, petal if i % 2 else petal2, 'head', bend=.05, belly=.03)
    for i in range(6):
        a = TAU * i / 6 + .3
        c.plate([(-.08, 0), (.08, 0), (.17, .30), (.10, .56), (0, .70), (-.10, .56), (-.17, .30)], .05, (math.sin(a) * .14, .08, math.cos(a) * .14), (math.cos(a), 0, -math.sin(a)), (math.sin(a), .34, math.cos(a)), leaf if i % 2 else stem, 'body', bend=-.05, belly=.03)
    for sd, t in ((-1, 'l'), (1, 'r')):
        w = c.bone('arm_' + t, 'stem2', (.08 * sd, .72, -.08))
        c.plate([(-.07, 0), (.07, 0), (.15, .22), (.08, .44), (0, .54), (-.08, .44), (-.15, .22)], .05, (.06 * sd, .70, -.08), (0, .2, 1), (sd, .42, .25), leaf, w, bend=-.03, belly=.03)
    c.eyes((.20, 1.76, .34), .085, .115, look=(.38, .30, 1), iris='#ffd02e', angry=.6, brow='#0f6a2a')
    return c


# ---------------------------------------------------------------- the guardians
def bear():
    c = Creature('bear', tris=2400, cell=.04, blend=.12)
    fur, dark, pale, cape = '#a8642c', '#6e3a1a', '#ffd79a', '#e0183c'
    c.bone('chest', 'body', (0, .98, 0))
    c.bone('head', 'chest', (0, 1.52, .16))
    c.bone('jaw', 'head', (0, 1.55, .42))
    c.ell((0, .78, -.02), (.56, .50, .50), fur, 'body', k=.14)
    c.ell((0, 1.18, 0), (.52, .44, .44), fur, 'chest', k=.2)
    c.cap((0, 1.38, .04), (0, 1.66, .14), .36, .34, fur, ('chest', 'head'), k=.12)
    c.ell((0, 1.80, .18), (.48, .42, .40), fur, 'head', k=.10)
    c.ell((0, 1.68, .50), (.22, .17, .20), pale, 'head', k=.06)
    c.ell((0, 1.58, .44), (.17, .09, .17), pale, 'jaw', k=.03)
    c.ell((0, 1.75, .69), (.085, .062, .055), INK, 'head', k=.01)
    c.paint(pale, 'ell', (0, .86, .42), (.38, .46, .30), only=[fur])
    for sd, t in ((-1, 'l'), (1, 'r')):
        e = c.bone('ear_' + t, 'head', (.34 * sd, 2.08, .12))
        c.ell((.35 * sd, 2.12, .12), (.155, .155, .09), fur, e, k=.05)
        c.decal((.35 * sd, 2.12, .12), (.15 * sd, 0, 1), .09, .09, '#ff9e7a', e, .006, 10)
        leg(c, t, (.30 * sd, .56, .02), (.35 * sd, .32, .10), (.34 * sd, .11, .04), (.30, .24, .20, .22), fur, paw=dark, toe=.22, claws=IVORY)
        arm(c, t, (.54 * sd, 1.26, .04), (.80 * sd, .92, .12), (.80 * sd, .56, .28), (.23, .21, .19, .22), fur, fist=dark, claws=IVORY)
    # the royal cape and its ermine collar
    n, V, F = 9, [], []
    b = c.bone('tail', 'chest', (0, 1.40, -.36))
    for j in range(5):
        for i in range(n):
            u, v = i / (n - 1) * 2 - 1, j / 4
            w = .46 + .34 * v
            V.append((u * w, 1.44 - v * 1.16, -.34 - .22 * v - .16 * (1 - u * u) * (1 - .3 * v) + .035 * math.cos(u * 9) * v))
    for j in range(4):
        for i in range(n - 1):
            p = j * n + i
            F += [(p, p + 1, p + n + 1), (p, p + n + 1, p + n)]
    V2 = [(x, y, z - .03) for x, y, z in V]
    m = len(V)
    c.mesh(V + V2, F + [tuple(m + i for i in f[::-1]) for f in F], cape, b)
    for i in range(12):
        a = TAU * i / 12
        if abs(math.sin(a / 2)) > .12:
            c.ball((math.sin(a) * .46, 1.47 + .05 * math.cos(a), .02 + math.cos(a) * .42), (.13, .10, .13), '#fffaf0', 'chest', 8, 5)
    c.ball((0, 1.38, .46), .09, '#ffc21f', 'chest', 10, 6)
    c.crown((0, 2.17, .14), .30, .25)
    c.eyes((.19, 1.86, .4), .085, .115, look=(.36, .08, 1), iris='#8a3d10', angry=.6, brow=dark)
    cheeks(c, (.36, 1.70, .4), .075, '#ff8a6a')
    fangs(c, [(.10, 1.60, .60), (-.10, 1.60, .60)], .075, .028)
    return c


def treant():
    c = Creature('treant', tris=2500, cell=.05, blend=.12)
    bark, dark, leaf, leaf2, leaf3 = '#9a5a2c', '#5e2f16', '#21b24c', '#7be23a', '#128a3e'
    c.bone('chest', 'body', (0, .90, 0))
    c.bone('head', 'chest', (0, 1.60, 0))
    c.bone('jaw', 'chest', (0, 1.18, .40))
    c.cap((0, .62, 0), (0, 1.75, 0), .50, .43, bark, ('body', 'chest'), k=.1)
    c.ell((0, .60, 0), (.60, .36, .56), bark, 'body', k=.14)
    for sd, t in ((-1, 'l'), (1, 'r')):  # it walks on two bundles of roots
        leg(c, t, (.34 * sd, .60, .02), (.44 * sd, .34, .12), (.46 * sd, .10, .04), (.34, .25, .20, .20), bark, toe=.10, k=.1)
        q = 'leg_%s3' % t
        for a in (-70, -15, 40, 160):
            r = math.radians(a) * sd
            c.cap((.46 * sd, .12, .06), (.46 * sd + math.sin(r) * .42, .05, .06 + math.cos(r) * .42), .13, .035, bark, q, k=.09)
        a = c.bone('arm_' + t, 'chest', (.44 * sd, 1.36, .02))
        b = c.bone('arm_%s2' % t, a, (.86 * sd, 1.30, .14))
        c.cap((.38 * sd, 1.36, .02), (.86 * sd, 1.30, .14), .17, .13, bark, (a, b), k=.1)
        c.cap((.86 * sd, 1.30, .14), (1.06 * sd, 1.78, .20), .13, .10, bark, b, k=.06)
        for dx, dy, dz in ((.20, .20, .05), (-.10, .28, .10), (.12, .10, .24)):
            c.cap((1.05 * sd, 1.74, .20), ((1.05 + dx) * sd, 1.78 + dy, .20 + dz), .08, .03, bark, b, k=.05)
        for dx, dy, dz, r, col in ((.02, .34, -.02, .22, leaf), (.20, .22, .06, .17, leaf2), (-.14, .24, .02, .16, leaf3)):
            c.ball(((1.05 + dx) * sd, 1.72 + dy, .18 + dz), (r, r * .82, r), col, b, 10, 7)
    # a crown of leaves in heaps
    for x, y, z, r, col in ((0, 2.42, -.02, .74, leaf), (.62, 2.18, .10, .50, leaf3), (-.62, 2.20, .06, .52, leaf3), (.16, 2.86, .02, .46, leaf2), (-.36, 2.72, .18, .36, leaf), (.42, 2.52, .42, .36, leaf2), (-.30, 2.28, .52, .38, leaf), (0, 2.24, -.56, .52, leaf3)):
        c.ell((x, y, z), (r, r * .78, r), col, 'head', k=.05)
    for i, (x, y, z) in enumerate(((.30, 2.78, .44), (-.52, 2.46, .46), (.74, 2.40, .40), (-.08, 3.08, .30), (.02, 2.52, .74), (-.86, 2.30, .28))):
        p = c.hit((x * .6, y * .6 + 2.4 * .4, z * .6), (x, (y - 2.4), z + .1), 1.2)
        for j in range(5):
            a = TAU * j / 5
            c.ball(p + A(math.cos(a) * .065, math.sin(a) * .065, .01), .052, '#ff86c0', 'head', 6, 4)
        c.ball(p + A(0, 0, .04), .042, '#ffe14a', 'head', 6, 4)
    for sd in (-1, 1):  # bark furrows
        for x, y0, y1 in ((.30, .70, 1.0), (.40, 1.10, 1.56), (.12, .52, .86)):
            c.paint(dark, 'cap', (x * sd, y0, .42), (x * sd * .92, y1, .40), .035, .02, only=[bark])
    c.carve('ell', ((0, 1.16, .50), (.22, .10, .22), (0, 0, 0)), '#3a1608', .03)
    for x in (-.11, .0, .11):
        c.spike((x, 1.24, .44), (x, 1.15, .46), .03, '#ffe2ae', 'chest', 4)
    c.eyes((.19, 1.42, .36), .10, .115, look=(.34, .02, 1), iris='#9dff3c', angry=.7, brow=dark, bone='chest', ink='#2a1206')
    return c


def croc():
    c = Creature('croc', tris=2600, cell=.042, blend=.10)
    skin, dark, belly = '#0a7068', '#053f44', '#ffd27a'  # teal and warm: green on the green swamp could not be seen
    c.bone('chest', 'body', (0, .66, .42))
    c.bone('head', 'chest', (0, .82, .86))
    c.bone('jaw', 'head', (0, .74, .92))
    c.ell((0, .60, -.10), (.50, .36, .74), skin, 'body', k=.14)
    c.ell((0, .66, .46), (.46, .36, .44), skin, 'chest', k=.14)
    c.ell((0, .88, 1.00), (.40, .27, .36), skin, 'head', k=.10)
    c.cap((0, .86, 1.22), (0, .84, 1.72), .25, .20, skin, 'head', k=.08)
    c.cap((0, .66, 1.00), (0, .64, 1.64), .22, .155, belly, 'jaw', k=.02)
    c.carve('box', ((0, .745, 1.52), (.4, .035, .46), (3, 0, 0)), MAW)
    c.cap((0, .745, 1.15), (0, .73, 1.55), .09, .06, TONGUE, 'jaw', k=.02)
    for sd in (-1, 1):
        c.ell((.12 * sd, 1.02, 1.80), (.07, .055, .07), skin, 'head', k=.05)
        c.decal((.12 * sd, 1.02, 1.80), (.3 * sd, .5, 1), .03, .024, '#03282c', 'head', .004, 8)
        c.ell((.24 * sd, 1.16, 1.06), (.15, .15, .15), skin, 'head', k=.06)
        for i in range(5):
            z = 1.24 + i * .11
            c.spike((.215 * sd - .006 * i * sd, .80, z), (.225 * sd - .006 * i * sd, .67 if i % 2 else .64, z + .01), .034, IVORY, 'head', 5)
            if i < 4:
                c.spike((.165 * sd, .70, z + .055), (.17 * sd, .80, z + .06), .028, IVORY, 'jaw', 5)
    for x in (-.07, .07):
        c.spike((x, .80, 1.90), (x, .66, 1.92), .034, IVORY, 'head', 5)
    c.paint(belly, 'ell', (0, .24, .0), (.36, .22, 1.0), only=[skin])
    tail = ['body', 'tail', 'tail2', 'tail3']
    pts = [(0, .60, -.62), (0, .54, -1.02), (0, .44, -1.44), (0, .36, -1.92)]
    for i in range(1, 4):
        c.bone(tail[i], tail[i - 1], pts[i - 1])
    c.chain(pts, [.36, .25, .15, .04], skin, ['tail', 'tail2', 'tail3', 'tail3'], k=.08)
    for i in range(8):
        z = .52 - i * .29
        for x in ((-.13, .13) if i < 5 else (0,)):
            p = c.hit((x, .5, z), (x * .6, 1, 0))
            c.spike(p - A(0, .05, 0), p + A(x * .3, .17 - .008 * i, -.06), .085 - .004 * i, dark, 'chest' if z > .3 else 'body' if z > -.62 else 'tail' if z > -1.05 else 'tail2' if z > -1.4 else 'tail3', 4)
    for x, z, r in ((.34, .1, .11), (-.36, -.2, .13), (.30, -.42, .10), (-.28, .44, .1), (.18, .72, .08), (-.16, -.9, .09)):
        c.paint(dark, 'ell', (x, .82, z), (r, .2, r * 1.2), only=[skin])
    for t, x, z in (('fl', -.44, .50), ('fr', .44, .50), ('bl', -.46, -.42), ('br', .46, -.42)):
        s = 1 if x > 0 else -1
        leg(c, t, (x, .52, z), (x + .20 * s, .34, z + .04), (x + .22 * s, .09, z + .08), (.20, .16, .13, .16), skin, toe=.16, claws=IVORY, parent='chest' if z > 0 else 'body')
    c.crown((0, 1.24, .92), .24, .22, tilt=(-8, 0, 0))
    c.eyes((.25, 1.19, 1.12), .072, .088, look=(.36, .12, 1), iris='#ffd21f', angry=.65, brow=dark)
    return c


def forest_raptor():
    c = Creature('forest_raptor', tris=1300, cell=.03, blend=.08)
    brown, dark, cream, gold = '#a8642e', '#5b2f1c', '#ffe9bf', '#ffb300'
    c.bone('head', 'body', (0, 1.22, .34))
    c.bone('jaw', 'head', (0, 1.28, .60))
    c.bone('tail', 'body', (0, .96, -.42))
    c.ell((0, 1.00, .02), (.31, .33, .46), brown, 'body', k=.1)
    c.cap((0, 1.14, .24), (0, 1.32, .42), .22, .21, cream, ('body', 'head'), k=.08)
    c.ell((0, 1.40, .46), (.27, .25, .27), cream, 'head', k=.06)
    c.paint(brown, 'ell', (0, 1.62, .36), (.20, .16, .34), only=[cream])
    c.paint(cream, 'ell', (0, .84, .26), (.24, .30, .36), only=[brown])
    c.tube([(0, 1.40, .66), (0, 1.40, .84), (0, 1.32, .96), (0, 1.22, .97)], [.10, .085, .05, .008], gold, 'head', 8)
    c.tube([(0, 1.31, .66), (0, 1.29, .80), (0, 1.27, .86)], [.07, .045, .006], '#e08a00', 'jaw', 7)
    for i in range(5):
        x = (i - 2) * .11
        c.plate([(-.05, 0), (.05, 0), (.085, .36), (.05, .56), (-.05, .56), (-.085, .36)], .035, (x * .7, .96, -.40), (1, 0, 0), (x * .9, .05, -1), dark if i % 2 else brown, 'tail', belly=.01)
    for sd, t in ((-1, 'l'), (1, 'r')):
        a = c.bone('wing_' + t, 'body', (.24 * sd, 1.14, .08))
        b = c.bone('wing_%s2' % t, a, (.80 * sd, 1.22, .10))
        c.plate([(0, -.26), (.02, .16), (.30, .22), (.60, .20), (.60, -.30), (.42, -.40), (.20, -.36)], .06, (.22 * sd, 1.14, .06), (sd, .12, .02), (0, 0, 1), brown, a, belly=.03)
        for i in range(5):
            r = math.radians(-6 + 20 * i)
            c.plate([(0, -.06), (.02, .07), (.52 - i * .05, .075), (.66 - i * .06, .0), (.52 - i * .05, -.085)], .035, (.78 * sd, 1.215 - i * .004, .18 - i * .09), (math.cos(r) * sd, .10, -math.sin(r)), (math.sin(r) * sd * 0, 0, 1) if i == 0 else (math.sin(r) * sd, 0, math.cos(r)), dark if i % 2 else brown, b)
        l = c.bone('leg_' + t, 'body', (.14 * sd, .76, -.02))
        c.tube([(.14 * sd, .80, -.02), (.16 * sd, .58, .02), (.16 * sd, .44, .04)], [.10, .05, .045], gold, l, 7)
        for i in (-1, 0, 1):
            c.spike((.16 * sd, .45, .04), (.16 * sd + i * .09, .34, .20 - abs(i) * .04), .035, '#3a2030', l, 5, bend=(0, .05, .02))
    c.eyes((.15, 1.43, .58), .07, .085, look=(.62, .10, 1), iris='#ff8a00', angry=.75, brow=dark)
    return c


HOME = [mushroom, boar, bee, wolf, frog, crab, chomper, cactus, forest_raptor]
# The four who guard home's far corners: a file of their own, fetched when the explorer comes near one.
GUARDS = [bear, treant, croc, lambda: mushroom('mushking', True)]
