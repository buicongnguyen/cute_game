"""The nine titans, one to a planet, as volumes for sculpt.py (see creatures_home.py for the words used here). They are
drawn 1.7 to 1.9 times this size (titan-content.ts): about 2.2 m tall here is four to six metres in the game. Their
small copies, the companions and trophies, stay in titans.glb. Every design is original."""
import math
from sculpt import Creature, A, TAU, unit
from creatures_home import leg, arm, ears, mouth_line, cheeks, INK, MAW, IVORY
from creatures_away import quad, ring, crystal, flame, seam, shine, np_cross


def face(c, at, w, h, look, iris, bone, angry=.6, brow='#3a2433', ink=INK):
    """Eyes for a second head: they do not blink, so they need no bones of their own."""
    x, y, z = at
    x0 = c.pivots[c.b(bone)][0]
    for s in (-1, 1):
        p, to = (x0 + x * s, y, z), unit((look[0] * s, look[1], look[2]))
        c.decal(p, to, w, h, ink, bone, .008, 14, dome=.012)
        m = c.hit(p, to)
        c.decal(m - A(0, h * .28, 0), to, w * .68, h * .56, iris, bone, .022, 10)
        c.decal(m + A(-w * .3, h * .36, 0), to, w * .34, h * .30, '#ffffff', bone, .028, 7)
        right = unit(np_cross(A(0, 1, 0), to))
        c.tube([c.hit(m + right * (d * w * 1.25) + A(0, h * (1.2 + angry * d * s), 0), to, .3) + to * .02 for d in (-1, 0, 1)], [h * .13, h * .2, h * .13], brow, bone, 5)


def pine(c, at, h, bone, leaf='#2fae3c', trunk='#8a5a34'):
    at = A(*at)
    c.tube([at - A(0, .05, 0), at + A(0, h * .3, 0)], [h * .09, h * .08], trunk, bone, 5, open_=True)
    for i, (y, r) in enumerate(((.22, .34), (.48, .27), (.72, .19))):
        c.tube([at + A(0, h * y, 0), at + A(0, h * (y + .36), 0)], [h * r, .003], leaf if i % 2 == 0 else '#54cf3e', bone, 7)


def turtle():
    """A mountain that walks: rock, snow, pines, a waterfall and one small cottage on an old turtle's back."""
    c = Creature('titan_turtle', tris=3000, cell=.052, blend=.10, shade=.74)
    skin, plate, moss, rock, snow, water = '#e0a03c', '#a8602c', '#5cc934', '#8d7a86', '#ffffff', '#3fc6ff'
    c.bone('back', 'body', (0, .62, -.10))
    c.bone('head', 'body', (0, .74, .92))
    c.bone('jaw', 'head', (0, .70, 1.30))
    c.ell((0, .56, -.05), (1.02, .34, 1.18), skin, 'body', k=.06)
    c.ell((0, .84, -.12), (1.20, .50, 1.36), moss, 'back', k=.02)
    c.carve('box', ((0, .36, -.12), (2, .16, 2), (0, 0, 0)), '#ffd98e', .02)
    c.torus((0, .60, -.12), 1.17, .115, plate, 'back', k=.03)
    for i in range(12):  # plates along the rim
        a = TAU * i / 12
        c.ell((math.sin(a) * 1.18, .66, math.cos(a) * 1.32 - .12), (.19, .13, .19), plate if i % 2 else '#c8763a', 'back', k=.02)
    c.cyl((0, 1.42, -.24), .62, .26, .40, .10, rock, 'back', k=.10)
    c.cyl((.40, 1.24, .10), .34, .16, .24, .08, rock, 'back', k=.08)
    c.cyl((-.44, 1.26, -.42), .36, .14, .28, .08, '#7a6876', 'back', k=.08)
    c.ell((0, 1.80, -.24), (.32, .20, .32), snow, 'back', k=.03)
    for a in (20, 100, 170, 245, 310):
        r = math.radians(a)
        c.ell((math.sin(r) * .27, 1.66, math.cos(r) * .27 - .24), (.10, .15, .10), snow, 'back', k=.03)
    fall = [c.hit((0, y, -.24), (.18, 0, 1), 1.2) + A(0, 0, .02) for y in (1.60, 1.42, 1.26)]
    pool = c.hit((.24, .9, .30), (.25, 1, .8), 1.2)
    c.tube(fall + [A(.12, 1.16, .44), pool + A(0, .02, -.02)], [.05, .075, .09, .10, .12], water, 'back', 6, open_=True)
    c.decal((.24, .9, .34), (.25, 1, .8), .24, .19, water, 'back', .012, 12)
    c.decal((.24, .9, .34), (.25, 1, .8), .13, .10, '#d8f6ff', 'back', .018, 10)
    for x, z, h in ((-.62, .42, .44), (-.36, .66, .36), (-.86, .10, .36), (.86, -.30, .42), (.70, -.66, .34), (.30, -1.02, .36), (-.24, -1.06, .42), (.74, .62, .28)):
        p = c.hit((x * .4, .8, z * .4 - .1), (x, .75, z), 1.6)
        pine(c, p, h, 'back')
    p = c.hit((-.28, .85, .26), (-.45, 1, .75), 1.4)  # the cottage
    c.box(p + A(0, .06, 0), (.11, .10, .11), .02, '#fff0d0', 'back', k=.004)
    c.tube([p + A(0, .15, 0), p + A(0, .33, 0)], [.20, .004], '#f5432e', 'back', 4)
    c.decal(p + A(0, .05, 0), (-.1, 0, 1), .035, .05, '#ffb81f', 'back', .006, 6)
    c.cap((0, .70, .90), (0, .92, 1.24), .30, .28, skin, ('body', 'head'), k=.12)
    c.ell((0, 1.02, 1.40), (.38, .34, .34), skin, 'head', k=.10)
    c.cap((0, .98, 1.52), (0, .92, 1.68), .25, .20, skin, 'head', k=.08)
    c.ell((0, .76, 1.44), (.24, .10, .26), '#f6c878', 'jaw', k=.02)
    c.tube([(0, .98, 1.82), (0, .90, 1.93), (0, .80, 1.90)], [.13, .09, .01], IVORY, 'head', 7, open_=True)
    for s, t in ((-1, 'l'), (1, 'r')):  # an old one's whiskers of moss
        b = c.bone('tuft%d' % (1 if s < 0 else 2), 'head', (.20 * s, .84, 1.60))
        c.ell((.20 * s, .80, 1.68), (.17, .10, .10), '#d8f59a', b, turn=(0, 0, -24 * s), k=.02)
        c.ell((.36 * s, .68, 1.60), (.13, .15, .09), '#d8f59a', b, turn=(0, 0, 22 * s), k=.05)
        c.ell((.09 * s, .56, 1.56), (.12, .20, .10), '#c4ea7c', 'jaw', k=.04)
    c.bone('tail', 'body', (0, .50, -1.14))
    c.cap((0, .52, -1.12), (0, .34, -1.60), .20, .05, skin, 'tail', k=.06)
    quad(c, .58, (.80, .80), (.62, -.80), (.33, .29, .27, .30), skin, toe=.12, high=('body', 'body'), claws=IVORY)
    c.eyes((.22, 1.10, 1.54), .092, .115, look=(.50, .18, 1), iris='#38c832', angry=.35, brow='#d8f59a', brow_up=1.12)
    return c


def hydra():
    """Three sweet tempers on one body: strawberry in the middle, blue sugar and lemon at the sides."""
    c = Creature('titan_hydra', tris=3600, cell=.050, blend=.10, shade=.80)
    pink, sky, sun, cream, red = '#ff3f94', '#22b8ff', '#ffc814', '#fff3dc', '#f5203a'
    c.bone('chest', 'body', (0, .80, .36))
    c.ell((0, .72, -.10), (.80, .56, .92), pink, 'body', k=.1)
    c.ell((0, .80, .40), (.70, .50, .50), pink, 'chest', k=.14)
    c.paint(cream, 'ell', (0, .42, .42), (.52, .50, .80), only=[pink])
    for x, y, z in ((0, 1.26, -.20), (.34, 1.20, -.02), (-.34, 1.20, -.02), (.28, 1.14, -.46), (-.28, 1.14, -.46), (0, 1.12, -.70)):  # gumdrops
        i = int(abs(x * 100) + z * -100) % 3
        c.ell(c.hit((x * .5, .7, z), (x, y - .7, 0), 1.2), (.13, .15, .13), (sky, sun, '#5be04a')[i], 'body', k=.012)
    names = (('neck_l', 'head_l', 'jaw_l', -1, sky), ('neck_r', 'head_r', 'jaw_r', 1, sun), ('stem', 'head', 'jaw', 0, pink))
    for neck, head, jaw, s, col in names:
        mid = s == 0
        p0, p1, p2, p3 = (A(0, 1.00, .52), A(0, 1.46, .74), A(0, 1.84, .70), A(0, 2.10, .86)) if mid else (A(.44 * s, .94, .40), A(.86 * s, 1.24, .60), A(1.04 * s, 1.52, .62), A(1.10 * s, 1.72, .84))
        c.bone(neck, 'chest', p0)
        c.bone(head, neck, p2)
        c.bone(jaw, head, p3 + A(0, -.06, .04))
        k = 1.0 if mid else .84
        c.chain([p0, p1, p2], [.30 * k, .21 * k, .21 * k], col, ['chest', neck, head], k=.08)
        for i in range(3):  # the stripes of a candy cane
            t = .25 + i * .3
            q = p0 * (1 - t) ** 2 + p1 * 2 * t * (1 - t) + p2 * t * t
            ring(c, q, p1 - p0 if t < .5 else p2 - p1, .225 * k, .030, cream, neck, 12, 5)
        c.ell(p3, (.31 * k, .27 * k, .32 * k), col, head, k=.08)
        c.cap(p3 + A(0, -.02, .20 * k), p3 + A(0, -.06, .48 * k), .20 * k, .15 * k, col, head, k=.07)
        c.cap(p3 + A(0, -.17, .10 * k), p3 + A(0, -.20, .42 * k), .15 * k, .11 * k, cream, jaw, k=.02)
        c.carve('box', (p3 + A(0, -.125, .46 * k), (.26 * k, .022, .24 * k), (3, 0, 0)), MAW)
        for q in (-1, 1):
            c.spike(p3 + A(q * .12 * k, -.10, .50 * k), p3 + A(q * .12 * k, -.23 * k, .52 * k), .036, IVORY, head, 5)
            c.tube([p3 + A(q * .17 * k, .20 * k, -.06), p3 + A(q * .30 * k, .44 * k, -.12), p3 + A(q * .22 * k, .62 * k, .0)], [.075 * k, .055 * k, .008], red if mid else cream, head, 7, open_=True)
        if not mid:
            face(c, (.15, p3[1] + .07, p3[2] + .06), .078, .10, (.42, .22, 1), '#ff2f6a' if s > 0 else '#ffe01f', head, brow='#0a5f9c' if s < 0 else '#b06a00')
    c.crown((0, 2.34, .82), .17, .16)
    c.bone('tail', 'body', (0, .62, -.92))
    c.bone('tail2', 'tail', (0, .50, -1.36))
    c.chain([(0, .66, -.86), (0, .48, -1.30), (0, .50, -1.70)], [.32, .20, .10], pink, ['body', 'tail', 'tail2'], k=.08)
    c.ball((0, .56, -1.84), (.22, .22, .22), red, 'tail2', 12, 8)
    ring(c, (0, .56, -1.84), (.5, 1, 0), .205, .04, cream, 'tail2', 12, 5)
    quad(c, .62, (.62, .60), (.46, -.56), (.33, .27, .24, .27), pink, toe=.12, high=('chest', 'body'), claws=cream)
    c.eyes((.16, 2.18, .94), .088, .115, look=(.42, .20, 1), iris='#7a3cff', angry=.65, brow='#a1124f')
    return c


def crystal_queen():
    c = Creature('titan_crystal', tris=3000, cell=.048, blend=.07, shade=.80, key='y')
    ice, deep, pale, frost, rose = '#1fb0ff', '#2350e0', '#dff8ff', '#ffffff', '#ff4fa8'
    c.bone('chest', 'body', (0, 1.02, 0))
    c.bone('head', 'chest', (0, 1.62, .04))
    c.bone('tail', 'body', (0, .80, 0))
    c.bone('key', 'body', (0, 1.10, 0))
    c.cyl((0, .74, 0), .74, .32, .46, .10, deep, 'tail', k=.06)
    for i in range(10):  # a skirt of ice blades
        a = TAU * i / 10
        s, o = math.sin(a), math.cos(a)
        crystal(c, (s * .42, .92, o * .42), (s * .80, -1, o * .80), 1.02 if i % 2 else .84, .24, ice if i % 2 else pale, 'tail', 5)
    c.ell((0, 1.24, 0), (.36, .34, .27), ice, 'chest', k=.12)
    c.ell((0, 1.46, .02), (.40, .14, .26), pale, 'chest', k=.06)
    c.ball(c.hit((0, 1.28, 0), (0, .1, 1)), (.10, .13, .06), rose, 'chest', 6, 4)
    c.ell((0, 1.88, .06), (.36, .36, .33), frost, 'head', k=.06)
    c.ell((0, 1.98, -.10), (.40, .36, .32), deep, 'head', k=.02)
    for i in range(7):  # her crown: tall shards
        t = i / 3 - 1
        crystal(c, (t * .34, 2.14 - .10 * t * t, .10 - .16 * t * t), (t * .55, 1, -.05), .82 - .28 * abs(t), .095, (ice, pale, rose)[i % 3] if i != 3 else rose, 'head', 5)
    for s, t in ((-1, 'l'), (1, 'r')):
        arm(c, t, (.38 * s, 1.42, .02), (.72 * s, 1.18, .10), (.90 * s, 1.02, .38), (.13, .10, .11, .12), ice, fist=frost, claws=deep, k=.04)
        for j in range(3):
            crystal(c, (.42 * s, 1.50, -.04), (s, .75 - j * .42, -.25), .46 - j * .06, .09, pale if j % 2 else deep, 'chest', 5)
        e = c.bone('ear_' + t, 'head', (.32 * s, 1.90, -.06))
        c.tube([(.33 * s, 1.96, -.04), (.50 * s, 1.60, -.08), (.44 * s, 1.24, -.02)], [.13, .10, .01], deep, e, 6, flat=True)
        ring(c, (.49 * s, 1.62, -.08), (.1, 1, 0), .11, .03, rose, e, 8, 4)
    for i in range(5):  # shards that circle her
        a = TAU * i / 5
        p = A(math.sin(a) * 1.56, 1.06 + .16 * (i % 2), math.cos(a) * 1.40)
        c.tube([p - A(0, .40, 0), p, p + A(0, .46, 0)], [.003, .16, .003], ice if i % 2 else rose, 'key', 5, flat=True, open_=True)
    c.eyes((.15, 1.90, .3), .085, .12, look=(.30, .04, 1), iris='#22c8ff', angry=.55, brow='#2350e0', ink='#1a2468')
    mouth_line(c, (0, 1.72, .3), .07, '#c02a78', sad=.45, r=.018)
    cheeks(c, (.24, 1.78, .3), .06, '#ff9ccc')
    return c


def scorpion():
    c = Creature('titan_scorpion', tris=3200, cell=.050, blend=.06, shade=.72)
    plate, lava, sun, dark = '#c8261c', '#ff7a1a', '#ffd21f', '#5a1838'
    c.bone('head', 'body', (0, .70, .62))
    c.ell((0, .64, .10), (.66, .34, .76), dark, 'body', k=.06)
    for i, (z, w) in enumerate(((.42, .62), (.06, .70), (-.30, .66), (-.62, .54))):  # plates, hot between
        c.ell((0, .74, z), (w, .30, .25), plate, 'body', k=.012)
        if i < 3:
            c.tube([c.hit((0, .72, z - .18), (math.sin(a), math.cos(a), 0)) + A(0, .0, 0) for a in (-1.2, -.7, 0, .7, 1.2)], [.02, .05, .06, .05, .02], sun, 'body', 5, open_=True)
    c.ell((0, .70, .84), (.42, .28, .34), plate, 'head', k=.05)
    c.ell((0, .52, .92), (.30, .14, .26), lava, 'head', k=.03)
    pts = [(0, .80, -.74), (0, 1.02, -1.18), (0, 1.44, -1.42), (0, 1.92, -1.34), (0, 2.22, -.94), (0, 2.26, -.48)]
    prev = 'body'
    for i in range(5):  # the tail, bent over its back
        b = c.bone('tail%s' % ('' if i == 0 else i + 1), prev, pts[i])
        a_, b_ = A(*pts[i]), A(*pts[i + 1])
        c.ell((a_ + b_) / 2, (.24 - i * .012, .22 - i * .01, .27), plate if i % 2 == 0 else lava, b, turn=(-math.degrees(math.atan2((b_ - a_)[1], (b_ - a_)[2])), 0, 0), k=.03)
        prev = b
    c.ell((0, 2.24, -.34), (.25, .25, .30), dark, prev, k=.04)
    c.tube([(0, 2.24, -.14), (0, 2.20, .10), (0, 1.96, .22)], [.16, .10, .006], sun, prev, 8, open_=True)
    flame(c, (0, 2.42, -.36), .36, .11, prev)
    for s, t in ((-1, 'l'), (1, 'r')):
        a = c.bone('arm_' + t, 'body', (.46 * s, .66, .62))
        b = c.bone('arm_%s2' % t, a, (.98 * s, .72, .86))
        d = c.bone('claw_' + t, b, (1.02 * s, .80, 1.18))
        c.cap((.44 * s, .66, .60), (.98 * s, .70, .86), .15, .15, dark, (a, b), k=.05)
        c.ell((1.06 * s, .76, 1.20), (.32, .26, .38), plate, b, turn=(0, 10 * s, 0), k=.05)
        c.cap((1.22 * s, .76, 1.44), (1.04 * s, .80, 1.90), .19, .04, plate, b, k=.05)
        c.cap((.86 * s, .82, 1.40), (.88 * s, .86, 1.78), .13, .035, lava, d, k=.02)
        for i in range(3):
            c.spike((1.10 * s - .02 * i * s, .80, 1.50 + i * .12), (.98 * s, .81, 1.52 + i * .12), .04, IVORY, b, 4)
        for i, z in enumerate((.40, .10, -.20, -.50)):
            dz = (.36, .12, -.14, -.40)[i]
            leg(c, '%d%s' % (i, t), (.50 * s, .60, z), (1.12 * s, .96, z + dz * .7), (1.50 * s, .03, z + dz * 1.2), (.13, .105, .08, .035), dark if i % 2 else plate, toe=0, k=.04)
            ring(c, (1.12 * s, .96, z + dz * .7), (.6 * s, -.3, dz), .115, .032, sun, 'leg_%d%s2' % (i, t), 8, 4)
        c.tube([(.16 * s, .56, 1.12), (.22 * s, .44, 1.32), (.10 * s, .34, 1.34)], [.09, .07, .008], IVORY, 'head', 6, open_=True)
    c.eyes((.20, .82, 1.0), .105, .125, look=(.34, .22, 1), iris='#ffe01f', angry=.75, brow=sun)
    return c


def clock():
    """A wind-up spider with the time on its back: the hands go round as it walks."""
    c = Creature('titan_clock', tris=2800, cell=.050, blend=.04, shade=.78, key='y')
    red, gold, cream, steel, blue = '#f0342e', '#ffc21f', '#fff6dc', '#c9d6ea', '#2f7dff'
    c.bone('head', 'body', (0, .80, .60))
    c.bone('jaw', 'head', (0, .66, .94))
    c.cyl((0, .82, -.28), .84, .80, .30, .12, red, 'body', k=.03)
    c.cyl((0, .60, -.10), .50, .50, .16, .06, steel, 'body', k=.03)
    c.torus((0, 1.08, -.28), .80, .085, gold, 'body', k=.01)
    c.tube([(0, 1.08, -.28), (0, 1.135, -.28)], [.76, .74], cream, 'body', 24)
    for i in range(12):
        a = TAU * i / 12
        s, o = math.sin(a), math.cos(a)
        big = i % 3 == 0
        w, h = (.055, .20) if big else (.034, .12)
        q = [A(s * r + o * x, 1.141, o * r - s * x - .28) for r, x in ((.50, -w), (.50, w), (.50 + h, w), (.50 + h, -w))]
        c.mesh(q, [(0, 3, 2, 1)], '#25305c' if big else red, 'body')  # the hours, flat on the face
        c.box((s * .92, .90, o * .92 - .28), (.09, .13, .09), .03, gold, 'body', turn=(0, math.degrees(a), 0), k=.01)  # cog teeth
    c.bone('key', 'body', (0, 1.16, -.28))  # the hands, and the knob they turn on
    c.plate([(-.04, -.12), (.04, -.12), (.05, .44), (0, .60), (-.05, .44)], .035, (0, 1.19, -.28), (1, 0, 0), (0, 0, 1), blue, 'key')
    c.plate([(-.045, -.10), (.045, -.10), (.055, .28), (0, .42), (-.055, .28)], .035, (0, 1.22, -.28), (0, 0, 1), (-1, 0, 0), INK, 'key')
    c.ball((0, 1.24, -.28), (.11, .08, .11), gold, 'key', 10, 6)
    for s in (-1, 1):  # the bells of an alarm clock
        c.ball((.36 * s, 1.30, -.88), (.25, .20, .25), gold, 'body', 12, 7)
        c.tube([(.30 * s, 1.02, -.84), (.36 * s, 1.22, -.88)], [.05, .05], steel, 'body', 6)
        c.ball((.36 * s, 1.53, -.88), .06, red, 'body', 7, 5)
    c.tube([(0, 1.05, -.94), (0, 1.40, -.96)], [.035, .03], steel, 'body', 6)
    c.ball((0, 1.44, -.96), .085, INK, 'body', 8, 5)
    c.ell((0, .86, .78), (.44, .36, .36), gold, 'head', k=.04)
    c.ell((0, .93, .96), (.41, .25, .235), '#25305c', 'head', k=.008)
    c.box((0, .60, .92), (.28, .08, .20), .04, steel, 'jaw', k=.01)
    for i in (-1, 0, 1):
        c.box((i * .16, .69, 1.08), (.05, .045, .03), .01, '#ffffff', 'jaw', k=.004)
    for s, t in ((-1, 'l'), (1, 'r')):
        for i, z in enumerate((.26, -.06, -.42, -.74)):
            dz = (.44, .14, -.16, -.46)[i]
            leg(c, '%d%s' % (i, t), (.56 * s, .68, z), (1.20 * s, 1.14, z + dz * .7), (1.60 * s, .03, z + dz * 1.2), (.10, .085, .07, .05), steel, toe=0, k=.02)
            for p in ((1.20 * s, 1.14, z + dz * .7), ):
                c.ball(p, .135, red if i % 2 else blue, 'leg_%d%s2' % (i, t), 9, 6)
    for s, t in ((-1, 'l'), (1, 'r')):  # lamps
        q = c.bone('eye_' + t, 'head', (.16 * s, .95, 1.15))
        c.decal((.16 * s, .95, .8), (.12 * s, 0, 1), .115, .115, '#3fe8ff', q, .008, 14, dome=.02)
        c.decal((.16 * s, .95, .8), (.12 * s, 0, 1), .055, .055, '#ffffff', q, .036, 8)
        b = c.bone('brow_' + t, 'head', (.16 * s, 1.12, 1.14))
        c.tube([(.03 * s, 1.05, 1.19), (.32 * s, 1.18, 1.10)], [.035, .035], red, b, 6)
    return c


def flower():
    c = Creature('titan_flower', tris=3400, cell=.052, blend=.08, shade=.76)
    red, spot, green, dark, gold = '#f0203f', '#fff0c8', '#46c83a', '#1f8f3a', '#ffc21f'
    prev = 'body'
    pts = [(0, .10, -.10), (0, .46, -.20), (0, .82, -.14)]
    for i, p in enumerate(pts[:2]):
        prev = c.bone('stem%s' % ('' if i == 0 else 2), prev, p)
    c.bone('head', 'stem2', pts[2])
    c.bone('jaw', 'head', (0, 1.00, .06))
    c.chain(pts, [.44, .34, .36], green, ['stem', 'stem2', 'head'], k=.08)
    for i in range(8):  # leaves on the ground
        a = TAU * i / 8 + .2
        c.plate([(-.14, 0), (.14, 0), (.34, .56), (.20, 1.10), (0, 1.36), (-.20, 1.10), (-.34, .56)], .09, (math.sin(a) * .26, .10, math.cos(a) * .26), (math.cos(a), 0, -math.sin(a)), (math.sin(a), .16, math.cos(a)), dark if i % 2 else green, 'body', bend=-.10, belly=.04)
    # The bloom: five thick petals round a mouth that looks forward and up.
    R = lambda x, y, z: A(x, 1.24 + y * .86 + z * .50, .16 + z * .86 - y * .50)
    for i in range(5):
        a = TAU * i / 5 + math.pi / 5
        s, o = math.sin(a), math.cos(a)
        t = 'jaw' if o < -.5 else 'head'
        m = R(s * .86, o * .86, -.04)
        c.ell(m, (.52, .16, .52), red, t, turn=(60, 0, 0), k=.10)
        for x, y, r in ((.94, .22, .13), (.90, -.22, .10), (1.18, -.02, .12)):  # round spots laid on the petal's own curve
            on = lambda u, v: R(s * u + o * v, o * u - s * v, -.04 + .165 * math.sqrt(max(.02, 1 - ((u - .86) ** 2 + v * v) / .285)) + .012)
            c.mesh([on(x, y)] + [on(x + math.cos(TAU * j / 10) * r, y + math.sin(TAU * j / 10) * r) for j in range(10)], [(0, 1 + (j + 1) % 10, 1 + j) for j in range(10)], spot, t)
    c.torus(R(0, 0, .04), .56, .15, '#ff6a3f', 'head', turn=(60, 0, 0), k=.05)
    c.ell(R(0, 0, -.20), (.50, .34, .50), '#c01038', 'head', turn=(60, 0, 0), k=.05)
    c.carve('ell', (R(0, 0, .10), (.42, .30, .42), (60, 0, 0)), MAW, .03)
    c.ell(R(0, -.16, .02), (.20, .10, .26), '#ff7f9f', 'jaw', turn=(20, 0, 0), k=.02)
    for i in range(12):
        a = TAU * i / 12
        s, o = math.sin(a), math.cos(a)
        c.spike(R(s * .47, o * .47, .14), R(s * .22, o * .22, .20), .065, IVORY, 'head' if o > -.3 else 'jaw', 6)
    for s, t in ((-1, 'l'), (1, 'r')):  # vines with a bud for a fist
        a = c.bone('arm_' + t, 'stem', (.34 * s, .44, -.10))
        b = c.bone('arm_%s2' % t, a, (1.02 * s, .82, .10))
        c.tube([(.26 * s, .40, -.14), (.66 * s, .72, -.10), (1.02 * s, .84, .10)], [.13, .11, .10], dark, a, 7)
        c.tube([(1.02 * s, .84, .10), (1.26 * s, .74, .36), (1.24 * s, .60, .62)], [.10, .09, .08], dark, b, 7)
        c.ball((1.22 * s, .60, .78), (.23, .21, .26), red, b, 10, 7)
        for i in range(3):
            c.spike((1.22 * s + (i - 1) * .10, .60, .96), (1.22 * s + (i - 1) * .14, .56, 1.16), .05, IVORY, b, 5)
        e = c.bone('ear_' + t, 'head', R(.26 * s, .62, .0))  # eyes on stalks
        c.tube([R(.24 * s, .50, .0), R(.32 * s, .84, .10)], [.10, .09], green, e, 7)
        p = R(.33 * s, .96, .16)
        c.ball(p, .21, '#ffffff', e, 12, 8)
        to = unit((.10 * s, -.02, 1))
        q = c.bone('eye_' + t, e, p)
        for w, h, col, l in ((.125, .15, INK, .195), (.075, .09, gold, .205), (.045, .05, '#ffffff', .213)):
            o_ = p + to * l + (A(-.03, .06, 0) if col == '#ffffff' else A(0, 0, 0))
            c.mesh([o_] + [o_ + A(math.cos(TAU * i / 12) * w, math.sin(TAU * i / 12) * h, 0) for i in range(12)], [(0, 1 + i, 1 + (i + 1) % 12) for i in range(12)], col, q)
        c.tube([p + A(-.20 * s, .10, .16), p + A(.04 * s, .22, .12), p + A(.22 * s, .26, .02)], [.05, .06, .03], dark, e, 6)
    return c


def kraken():
    c = Creature('titan_kraken', tris=3600, cell=.052, blend=.10, shade=.76)
    skin, pale, teal, gold = '#e8386a', '#ffc4d4', '#1fd8c8', '#ffc21f'
    c.bone('chest', 'body', (0, .78, 0))
    c.bone('head', 'chest', (0, 1.06, -.04))
    c.bone('jaw', 'chest', (0, .66, .50))
    c.ell((0, .76, 0), (.62, .40, .60), skin, 'chest', k=.12)
    c.ell((0, 1.50, -.16), (.66, .84, .66), skin, 'head', turn=(-10, 0, 0), k=.12)
    c.cap((0, 1.96, -.30), (0, 2.30, -.46), .36, .12, skin, 'head', k=.14)
    for s in (-1, 1):  # the mantle's fins
        c.plate([(0, -.36), (0, .34), (.30, .44), (.52, .16), (.40, -.20)], .09, (.50 * s, 1.86, -.30), (s, .15, -.1), (0, 1, -.15), teal, 'head', belly=.03)
    for i in range(9):
        a = math.radians(-80 + 20 * i)
        for y, r in ((1.94, .055), (1.74, .075)):
            if (i + (y > 1.9)) % 2:
                c.decal((0, y, -.24), (math.sin(a), .15, math.cos(a)), r, r, teal, 'head', .006, 9, dome=.012)
    c.spike((0, .72, .54), (0, .54, .82), .16, gold, 'chest', 8, bend=(0, .07, .06))
    c.spike((0, .56, .50), (0, .52, .70), .12, '#e09a00', 'jaw', 8)
    for i in range(8):  # eight arms to walk on
        a = TAU * (i + .5) / 8
        s, o = math.sin(a), math.cos(a)
        tag = '%d%s' % (min(i, 7 - i), 'r' if s > 0 else 'l')
        hip, knee, foot = A(s * .44, .62, o * .42), A(s * 1.08, .60, o * 1.00), A(s * 1.52, .05, o * 1.38)
        leg(c, tag, hip, knee, foot, (.24, .175, .12, .055), skin, toe=0, k=.08)
        d = unit(A(s, 0, o))
        up = A(-d[2], 0, d[0]) if s > 0 else A(d[2], 0, -d[0])
        c.tube([foot + A(0, .03, 0), foot + d * .22 + A(0, .02, 0), foot + d * .36 + up * .12 + A(0, .10, 0), foot + d * .26 + up * .22 + A(0, .16, 0)], [.065, .055, .04, .012], skin, 'leg_%s2' % tag, 6)
        for j, t in enumerate((.18, .48, .78)):
            p = knee * (1 - t) + foot * t
            q = c.hit(p, (d[0] * .5, .8, d[2] * .5), .4)
            c.ball(q, (.065 - j * .01, .035, .065 - j * .01), pale, 'leg_%s2' % tag, 7, 4)
        ring(c, hip * .35 + knee * .65, knee - hip, .20, .035, teal, 'leg_%s' % tag, 9, 4)
    for s, t in ((-1, 'l'), (1, 'r')):  # two long arms to strike with
        a = c.bone('arm_' + t, 'chest', (.40 * s, .86, .36))
        b = c.bone('arm_%s2' % t, a, (.92 * s, 1.20, .66))
        c.tube([(.34 * s, .84, .30), (.70 * s, .98, .60), (.92 * s, 1.22, .66)], [.16, .14, .12], skin, a, 8)
        c.tube([(.92 * s, 1.22, .66), (1.04 * s, 1.52, .60), (1.02 * s, 1.72, .78)], [.12, .11, .10], skin, b, 8)
        c.ball((1.01 * s, 1.78, .92), (.20, .24, .14), skin, b, 10, 7)
        for j in range(3):
            c.ball((1.01 * s, 1.66 + j * .12, 1.05), (.06, .06, .035), pale, b, 6, 4)
    c.eyes((.28, 1.24, .3), .165, .20, look=(.42, .06, 1), iris=gold, angry=.62, brow='#8a1440')
    cheeks(c, (.44, 1.00, .3), .09, '#ff9ab8')
    return c


def whale():
    c = Creature('titan_whale', tris=3000, cell=.054, blend=.10, shade=.82)
    blue, belly, cloud, gold, deep = '#2f86ff', '#ffffff', '#fff4fa', '#ffc814', '#1c50c8'
    c.bone('head', 'body', (0, .90, .50))
    c.bone('jaw', 'head', (0, .66, .90))
    c.bone('tail', 'body', (0, .92, -.74))
    c.bone('tail2', 'tail', (0, 1.02, -1.30))
    c.ell((0, .92, .20), (.86, .66, 1.10), blue, 'body', k=.12)
    c.ell((0, .94, .86), (.76, .56, .70), blue, 'head', k=.14)
    c.chain([(0, .96, -.60), (0, 1.02, -1.16), (0, 1.16, -1.62)], [.52, .28, .13], blue, ['body', 'tail', 'tail2'], k=.14)
    c.ell((0, .62, .92), (.66, .28, .64), belly, 'jaw', k=.03)
    c.paint(belly, 'ell', (0, .32, .10), (.72, .42, 1.30), only=[blue])
    for i in range(5):  # the furrows of its throat
        x = -.36 + i * .18
        c.tube([c.hit((x, .7, z), (x * .4, -1, .1 if z < 1.2 else .8)) + A(0, -.006, 0) for z in (.40, .80, 1.16, 1.36)], [.008, .022, .022, .008], '#a8d4ff', 'jaw', 5, open_=True)
    seam(c, (0, .80, .80), [(-1, -.10, .10), (-.85, -.04, .8), (-.45, .0, 1), (0, .02, 1), (.45, .0, 1), (.85, -.04, .8), (1, -.10, .10)], .03, deep, 'head')
    for s, t in ((-1, 'l'), (1, 'r')):
        w = c.bone('wing_' + t, 'body', (.72 * s, .74, .40))
        w2 = c.bone('wing_%s2' % t, w, (1.18 * s, .74, .28))
        c.ell((.98 * s, .72, .32), (.40, .11, .30), blue, w, turn=(0, 12 * s, -4 * s), k=.08)
        c.ell((1.42 * s, .74, .14), (.36, .085, .22), '#5cb4ff', w2, turn=(0, 34 * s, 4 * s), k=.05)
        c.ell((.40 * s, 1.22, -1.80), (.44, .085, .24), '#5cb4ff', 'tail2', turn=(0, 28 * s, 10 * s), k=.05)
    for x, y, z, r in ((0, 1.66, .16, .30), (.30, 1.58, .02, .24), (-.30, 1.58, .06, .25), (.16, 1.56, .44, .22), (-.18, 1.54, .46, .20), (0, 1.56, -.24, .25), (.22, 1.48, -.36, .18), (-.24, 1.46, -.34, .19)):
        c.ell((x, y - .06, z), (r, r * .82, r), cloud, 'body', k=.05)  # a cloud it has caught
    c.tube([(0, 1.36, 1.22), (0, 1.66, 1.42), (0, 2.04, 1.66)], [.13, .09, .005], gold, 'head', 9, open_=True)
    for i in range(3):
        ring(c, (0, 1.46 + i * .16, 1.29 + i * .10), (0, .8, .5), .115 - i * .026, .022, '#fff2b0', 'head', 9, 4)
    star = [(math.sin(TAU * i / 10) * (1 if i % 2 == 0 else .45), math.cos(TAU * i / 10) * (1 if i % 2 == 0 else .45)) for i in range(10)]
    for s in (-1, 1):
        for x, y, z, r in ((.8, 1.06, -.10, .13), (.7, 1.26, .30, .09), (.6, 1.10, -.50, .10), (.8, .92, .40, .07)):
            c.decal((0, y, z), (s, .25, 0), r, r, gold, 'body', .008, shape=star)
    c.eyes((.50, 1.00, 1.1), .10, .125, look=(.95, .10, .8), iris='#6a4bff', angry=.35, brow=deep)
    cheeks(c, (.52, .84, 1.15), .10, '#ff9ccc', look=(.9, 0, .9))
    return c


def void_eye():
    c = Creature('titan_eye', tris=2800, cell=.050, blend=.06, shade=.76, key='y')
    shell, violet, white, iris, sun = '#5b2bc8', '#a24dff', '#fff2f6', '#ff2458', '#ffc21f'
    c.bone('head', 'body', (0, 1.16, 0))
    c.bone('key', 'body', (0, 1.16, 0))
    c.ell((0, 1.16, .04), (.80, .80, .78), white, 'head')
    c.ell((0, 1.32, -.14), (.90, .80, .80), shell, 'head', turn=(-12, 0, 0), k=.02)
    c.ell((0, .92, -.18), (.88, .70, .78), shell, 'head', turn=(14, 0, 0), k=.02)
    look = (0, .02, 1)
    e = c.bone('eye_l', 'head', (0, 1.14, .80))
    for w, h, col, lift in ((.44, .44, '#8a0f3c', .010), (.40, .40, iris, .026), (.27, .27, '#ff7a3a', .040), (.10, .27, INK, .052)):
        c.decal((0, 1.14, 0), look, w, h, col, e, lift, 20)
    c.decal((-.16, 1.32, 0), look, .10, .10, '#ffffff', e, .062, 10)
    c.decal((.17, .98, 0), look, .05, .05, '#ffffff', e, .062, 8)
    for i in range(6):  # veins at the white's edge
        a = TAU * i / 6 + .3
        s, o = math.sin(a), math.cos(a)
        c.tube([c.hit((s * r, 1.14 + o * r * .8, .2), look) + A(0, 0, .006) for r in (.48, .56, .64)], [.006, .012, .016], '#ff8aa8', 'head', 4, open_=True)
    for s, t in ((-1, 'l'), (1, 'r')):
        b = c.bone('brow_' + t, 'head', (.34 * s, 1.72, .56))
        c.tube([c.hit((x * s, y, .1), (x * .3 * s, .25, 1), .9) + A(0, 0, .05) for x, y in ((.05, 1.60), (.32, 1.74), (.62, 1.92))], [.08, .12, .03], violet, b, 7)
        c.tube([(.42 * s, 1.86, -.10), (.72 * s, 2.14, -.10), (.66 * s, 2.52, .02)], [.16, .12, .008], IVORY, 'head', 8, open_=True)
        c.tube([(.74 * s, 1.46, -.24), (1.14 * s, 1.60, -.30), (1.32 * s, 1.92, -.24)], [.14, .10, .008], IVORY, 'head', 8, open_=True)
    for i in range(8):  # what hangs under it
        a = TAU * i / 8
        s, o = math.sin(a), math.cos(a)
        t = c.bone('tuft%d' % (i + 1), 'body', (s * .40, .50, o * .36 - .10))
        c.tube([(s * .38, .56, o * .34 - .10), (s * .56, .32, o * .50 - .08), (s * .44, .12, o * .42 - .06), (s * .62, -.08, o * .58 - .04)], [.14, .11, .08, .010], violet if i % 2 else shell, t, 7, open_=True)
    for i in range(6):  # stones held in its pull
        a = TAU * i / 6
        p = A(math.sin(a) * 1.52, 1.10 + .22 * math.cos(a * 2), math.cos(a) * 1.44)
        c.tube([p - A(.06, .22, 0), p, p + A(.06, .25, 0)], [.003, .17, .003], sun if i % 2 else violet, 'key', 6, flat=True, open_=True)
    return c


TITANS = {'home': turtle, 'candy': hydra, 'ice': crystal_queen, 'lava': scorpion, 'toy': clock, 'jungle': flower, 'ocean': kraken, 'cloud': whale, 'shadow': void_eye}
