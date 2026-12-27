"""The Starlit Vault's creatures as volumes for sculpt.py: two small ones to a floor and the guardian that keeps its seal.
The small ones are drawn at this size, the guardians at 1.85 times it (enemy-types.ts enemyScale). Each stands out from
its own floor: warm on teal, white and gold on purple, pink on sea green, dark and orange on brown, pale on blue."""
import math
from sculpt import Creature, A, TAU, unit
from creatures_home import leg, arm, ears, mouth_line, cheeks, INK, MAW, IVORY
from creatures_away import quad, ring, crystal, flame, seam, shine, key, talons, claws3

STAR = [(math.sin(TAU * i / 10) * (1 if i % 2 == 0 else .46), math.cos(TAU * i / 10) * (1 if i % 2 == 0 else .46)) for i in range(10)]


def crescent(c, at, r, w, bone, colour='#ffc21f'):
    """A new moon lying on its back."""
    pts = [A(*at) + A(math.sin(q) * r, -math.cos(q) * r, 0) for q in [math.radians(-128 + 32 * i) for i in range(9)]]
    c.tube(pts, [.004] + [w * math.sin(math.pi * i / 8) + .006 for i in range(1, 8)] + [.004], colour, bone, 6, open_=True)


def shroom(c, at, h, r, cap, bone, stalk='#fff0d2', lean=(0, 0), dots='#fff7e6'):
    at, l = A(*at), A(lean[0], 0, lean[1])
    top = at + A(0, h, 0) + l
    c.tube([at - A(0, .05, 0), at + A(0, h * .5, 0) + l * .35, top], [r * .30, r * .26, r * .24], stalk, bone, 6, open_=True)
    c.tube([top - A(0, r * .06, 0), top + A(0, r * .10, 0), top + A(0, r * .50, 0), top + A(0, r * .74, 0)], [r * .92, r, r * .66, r * .10], cap, bone, 9)
    if dots:
        for i in range(4):
            a = TAU * i / 4 + .5
            c.ball(top + A(math.sin(a) * r * .74, r * .40, math.cos(a) * r * .74), r * .15, dots, bone, 6, 4)


# ================================================================ grotto
def gnat():
    """It carries its own lantern: a warm lamp for a tail."""
    c = Creature('dg_gnat', tris=900, cell=.024, blend=.05, shade=.84)
    coat, light, glass = '#ff6a4a', '#fff2c8', '#ffd21f'
    c.bone('head', 'body', (0, .60, .18))
    c.bone('tail', 'body', (0, .50, -.16))
    c.ell((0, .54, 0), (.17, .16, .20), coat, 'body')
    c.ell((0, .60, .10), (.20, .15, .14), light, 'body', k=.05)
    c.ell((0, .66, .30), (.24, .22, .21), coat, 'head', k=.04)
    c.cap((0, .52, -.18), (0, .44, -.30), .10, .08, '#a8323c', 'tail', k=.04)
    c.ell((0, .30, -.40), (.19, .22, .19), glass, 'tail', k=.02)
    c.ball((0, .30, -.40), (.105, .13, .20), '#fffbe0', 'tail', 9, 6)
    c.cyl((0, .53, -.40), .13, .09, .035, .015, '#a8323c', 'tail', k=.01)
    c.cyl((0, .09, -.40), .09, .12, .03, .015, '#a8323c', 'tail', k=.01)
    for s, t in ((-1, 'l'), (1, 'r')):
        w = c.bone('wing_' + t, 'body', (.10 * s, .68, -.02))
        c.plate([(0, -.05), (.10, .13), (.34, .20), (.50, .08), (.44, -.10), (.18, -.13)], .02, (.08 * s, .69, .0), (s, .30, -.12), (0, .1, 1), '#d2f6ff', w)
        c.plate([(0, -.05), (.08, .06), (.26, .06), (.34, -.05), (.22, -.14), (.06, -.13)], .02, (.08 * s, .66, -.09), (s, .10, -.35), (0, .1, 1), '#9fe4ff', w)
        a = c.bone('ear_' + t, 'head', (.09 * s, .84, .34))
        c.tube([(.08 * s, .83, .34), (.14 * s, .98, .40), (.24 * s, 1.02, .50)], [.018, .015, .012], INK, a, 5)
        c.ball((.24 * s, 1.02, .51), .042, glass, a, 7, 5)
        for z in (-.05, .10):
            c.tube([(.10 * s, .44, z), (.17 * s, .32, z + .03), (.13 * s, .22, z)], [.020, .016, .008], INK, 'body', 5)
    c.tube([(0, .60, .48), (0, .55, .60), (0, .47, .66)], [.035, .024, .004], INK, 'head', 6)
    c.eyes((.115, .70, .38), .068, .092, look=(.40, .12, 1), iris='#22b8ff', angry=.35, brow='#8a2432')
    return c


def truffle():
    """A beetle whose back is a garden of mushrooms."""
    c = Creature('dg_truffle', tris=1100, cell=.030, blend=.05, shade=.78)
    shell, belly, cap = '#c8682a', '#ffe0a8', '#ff3f5f'
    c.bone('head', 'body', (0, .40, .46))
    c.ell((0, .44, -.10), (.48, .36, .60), shell, 'body')
    c.ell((0, .30, -.06), (.42, .20, .54), belly, 'body', k=.02)
    c.ell((0, .42, .52), (.29, .24, .24), '#7a3a20', 'head', k=.03)
    seam(c, (0, .46, -.10), [(0, .6, 1), (0, 1, .5), (0, 1, 0), (0, 1, -.5), (0, .5, -1)], .020, '#7a3a20', 'body')
    for s in (-1, 1):
        for z, r in ((.20, .07), (-.14, .09), (-.46, .06)):
            c.decal((0, .42, z), (s, .42, 0), r, r, '#ffc24a', 'body', .006, 10)
    for x, z, h, r, col, lx, lz in ((-.13, -.06, .20, .185, cap, -.05, .02), (.16, -.24, .15, .145, '#ffb81f', .06, 0), (-.10, -.44, .12, .12, '#ff7a3a', -.04, -.05), (.15, .10, .09, .10, cap, .04, .04)):
        shroom(c, c.hit((x * .7, .5, z), (x * .5, 1, 0)), h, r, col, 'body', lean=(lx, lz))
    c.tube([(0, .50, .72), (0, .66, .88), (0, .88, .90)], [.075, .055, .008], IVORY, 'head', 7, open_=True)  # its horn
    for s, t in ((-1, 'l'), (1, 'r')):
        e = c.bone('ear_' + t, 'head', (.12 * s, .58, .64))
        c.tube([(.15 * s, .60, .48), (.28 * s, .78, .52), (.42 * s, .80, .62)], [.018, .016, .022], '#4a2218', e, 5)
        for i, z in enumerate((.26, -.06, -.38)):
            leg(c, '%d%s' % (i, t), (.34 * s, .32, z), (.58 * s, .32, z + (.08, 0, -.08)[i]), (.64 * s, .02, z + (.14, 0, -.14)[i]), (.075, .06, .045, .03), '#7a3a20', toe=0, k=.03)
    c.eyes((.13, .46, .6), .07, .09, look=(.42, .14, 1), iris='#5be04a', angry=.55, brow='#3a1a12')
    return c


def morel():
    """The grotto's mother: a honeycomb hood, a green shawl of moss, small ones about her feet."""
    c = Creature('dg_morel', tris=2200, cell=.040, blend=.08, shade=.80)
    hood, pit, skin, moss = '#ffb22e', '#b8541a', '#fff0d2', '#58d048'
    c.bone('chest', 'body', (0, .62, 0))
    c.bone('head', 'chest', (0, 1.02, 0))
    for s, t in ((-1, 'l'), (1, 'r')):
        leg(c, t, (.22 * s, .34, 0), (.24 * s, .20, .03), (.25 * s, .09, .02), (.19, .15, .14, .18), skin, paw='#b8541a', toe=.13)
        arm(c, t, (.46 * s, .82, .04), (.68 * s, .62, .10), (.72 * s, .46, .26), (.12, .10, .10, .14), skin, claws=IVORY, k=.06)
    c.ell((0, .62, 0), (.52, .46, .48), skin, 'body', k=.1)
    c.cap((0, .80, 0), (0, 1.14, 0), .44, .36, skin, ('chest', 'head'), k=.12)
    c.torus((0, .58, 0), .48, .10, moss, 'chest', k=.03)
    for i in range(9):  # the shawl's fringe
        a = TAU * i / 9 + .2
        c.ell((math.sin(a) * .51, .47, math.cos(a) * .48), (.12, .14, .10), moss if i % 2 else '#8be04a', 'chest', k=.03)
    c.ell((0, 1.24, -.02), (.66, .16, .64), hood, 'head', k=.03)
    c.ell((0, 1.60, -.04), (.56, .62, .54), hood, 'head', k=.10)
    for row, (e, n, w) in enumerate(((2, 9, .125), (24, 9, .125), (46, 7, .115), (68, 4, .10))):  # the honeycomb
        for i in range(n):
            a, q = TAU * (i + .5 * (row % 2)) / n, math.radians(e)
            d = (math.sin(a) * math.cos(q), math.sin(q), math.cos(a) * math.cos(q))
            c.decal((0, 1.54, -.04), d, w, w * 1.25, pit, 'head', .004, 6)
            c.decal((0, 1.54, -.04), d, w * .62, w * .80, '#7c3010', 'head', .009, 6)
    for x, z, h, r, col in ((-.52, .16, .12, .13, '#ff5fa2'), (.54, .10, .10, .12, '#3fd8ff'), (.30, -.50, .10, .12, '#ff5fa2')):
        shroom(c, c.hit((x * .7, .66, z * .7), (x, .9, z)), h, r, col, 'chest')
    c.eyes((.18, .98, .3), .095, .13, look=(.32, .02, 1), iris='#ff5a1f', angry=.6, brow=pit)
    cheeks(c, (.30, .84, .25), .075)
    mouth_line(c, (0, .82, .3), .11, sad=.5, r=.018)
    return c


# ================================================================ belfry
def tintoad():
    """A wind-up toad of white tin with a bell on its back."""
    c = Creature('dg_tintoad', tris=1100, cell=.030, blend=.05, shade=.80, key='z')
    tin, trim, gold = '#f2f6ff', '#2f9bff', '#ffc21f'
    c.bone('head', 'body', (0, .42, .14))
    c.ell((0, .36, -.06), (.42, .30, .44), tin, 'body', k=.06)
    c.ell((0, .44, .20), (.40, .26, .34), tin, 'head', k=.08)
    c.torus((0, .34, -.06), .425, .035, trim, 'body', k=.01)
    c.paint('#bfe4ff', 'ell', (0, .20, .24), (.30, .16, .30), only=[tin])
    seam(c, (0, .38, .20), [(-1, .02, .20), (-.8, -.02, .9), (-.3, -.02, 1), (.3, -.02, 1), (.8, -.02, .9), (1, .02, .20)], .018, '#ff4060', 'head')
    for s, t in ((-1, 'l'), (1, 'r')):
        c.ell((.20 * s, .68, .22), (.14, .14, .14), trim, 'head', k=.02)
        for i in range(3):
            a = TAU * i / 3 + .4
            c.ball(c.hit((0, .42, -.06), (s, math.sin(a) * .5 + .3, math.cos(a) * .7)), .032, gold, 'body', 6, 4)
        leg(c, 'f' + t, (.26 * s, .28, .22), (.36 * s, .18, .30), (.36 * s, .07, .34), (.09, .08, .07, .10), trim, toe=.10, k=.04)
        leg(c, 'b' + t, (.30 * s, .28, -.22), (.50 * s, .26, -.10), (.46 * s, .07, -.20), (.15, .12, .08, .11), trim, toe=.14, k=.04)
    c.eyes((.20, .69, .26), .075, .095, look=(.22, .08, 1), iris=gold, angry=.25, brow=trim)
    c.tube([(0, .62, -.16), (0, .72, -.16)], [.05, .05], '#c98a10', 'body', 7)
    c.tube([(0, .70, -.16), (0, .74, -.16), (0, .88, -.16), (0, .97, -.16)], [.19, .17, .12, .04], gold, 'body', 12)
    c.ball((0, .99, -.16), .038, '#c98a10', 'body', 7, 5)
    key(c, (0, .40, -.48), (0, .05, -1), .13, 'body', '#ff4060')
    return c


def waxwisp():
    """A candle that will not go out: its flame is its temper."""
    c = Creature('dg_waxwisp', tris=900, cell=.028, blend=.06, shade=.86)
    wax, glow, gold = '#fff6e0', '#ffd21f', '#ffb21f'
    c.bone('head', 'body', (0, .62, 0))
    c.bone('tuft', 'head', (0, 1.02, 0))
    c.cyl((0, .50, 0), .23, .21, .40, .06, wax, 'body', k=.03)
    c.cyl((0, .82, 0), .24, .23, .17, .05, wax, 'head', k=.05)
    c.torus((0, .98, 0), .19, .055, wax, 'head', k=.03)
    for a, y, r in ((20, .70, .075), (85, .56, .07), (150, .74, .065), (215, .52, .08), (290, .66, .07), (335, .48, .055)):  # the wax that ran down
        x = math.radians(a)
        c.cap((math.sin(x) * .215, .96, math.cos(x) * .215), (math.sin(x) * .235, y, math.cos(x) * .235), .055, r, '#ffe2b0' if a % 2 else wax, 'head' if y > .6 else ('head', 'body'), k=.03)
    c.cyl((0, .12, 0), .30, .34, .035, .02, gold, 'body', k=.01)
    c.cyl((0, .06, 0), .12, .10, .05, .02, gold, 'body', k=.02)
    c.tube([(.30, .14, 0), (.44, .20, 0), (.46, .06, 0), (.33, .06, 0)], [.03, .034, .034, .03], gold, 'body', 6)
    c.tube([(0, 1.0, 0), (0, 1.12, 0)], [.024, .020], INK, 'tuft', 5)
    flame(c, (0, 1.06, 0), .46, .155, 'tuft', cols=('#5a7bff', '#d6f0ff'))
    for s, t in ((-1, 'l'), (1, 'r')):
        a = c.bone('arm_' + t, 'body', (.24 * s, .52, .06))
        c.tube([(.21 * s, .54, .06), (.32 * s, .46, .10), (.35 * s, .38, .18)], [.05, .045, .05], wax, a, 6)
    c.eyes((.10, .80, .2), .062, .092, look=(.30, .02, 1), iris='#5a7bff', angry=.35, brow='#b06a1a')
    mouth_line(c, (0, .66, .2), .05, sad=.4)
    cheeks(c, (.15, .70, .2), .042, '#ffb060')
    return c


def owl():
    """Keeper of the belfry: a night-blue owl in white and gold, a bell at its breast that it rings with its wings."""
    c = Creature('dg_owl', tris=2300, cell=.042, blend=.08, shade=.80)
    coat, breast, gold, pale = '#3f6bff', '#fff6dc', '#ffc21f', '#bfe0ff'
    c.bone('chest', 'body', (0, .72, 0))
    c.bone('head', 'chest', (0, 1.26, .06))
    c.ell((0, .82, 0), (.60, .66, .52), coat, 'chest')
    c.ell((0, .76, .20), (.46, .54, .38), breast, 'chest', k=.02)
    for row in range(3):  # the breast's feathers
        for i in range(-2 + row % 2, 3):
            x = (i - .5 * (row % 2)) * .17
            if abs(x) < .36 - row * .05:
                c.decal((x * .5, .98 - row * .19, 0), (x * 1.3, -.05, 1), .062, .05, gold if (row + i) % 2 else pale, 'chest', .005, 6, shape=[(-1, .8), (1, .8), (0, -1)])
    c.ell((0, 1.42, .06), (.55, .44, .46), coat, 'head', k=.08)
    for s, t in ((-1, 'l'), (1, 'r')):
        c.ell((.21 * s, 1.42, .34), (.27, .28, .17), breast, 'head', k=.02)
        e = c.bone('ear_' + t, 'head', (.32 * s, 1.72, .08))
        c.cap((.30 * s, 1.70, .08), (.50 * s, 2.02, .0), .14, .02, coat, e, k=.06)
        w = c.bone('wing_' + t, 'chest', (.50 * s, 1.08, -.04))
        w2 = c.bone('wing_%s2' % t, w, (.86 * s, 1.00, -.06))
        c.plate([(0, -.52), (0, .16), (.20, .24), (.40, .18), (.44, -.58), (.22, -.70)], .10, (.48 * s, 1.06, -.04), (s, -.10, -.10), (0, 1, 0), coat, w, belly=.04)
        for i in range(5):
            r = math.radians(4 + i * 20)
            L = .70 - .06 * i
            c.plate([(0, -.09), (0, .10), (L * .78, .12), (L, 0), (L * .78, -.13)], .06, (.84 * s, 1.14 - i * .13, -.06 - .012 * i), (math.cos(r) * s, -math.sin(r), -.1), (math.sin(r) * s, math.cos(r), 0), (coat, gold, coat, pale, coat)[i], w2, belly=.03)
    c.spike((0, 1.40, .50), (0, 1.22, .66), .10, gold, 'head', 7, bend=(0, .04, .05))
    c.eyes((.21, 1.44, .4), .125, .15, look=(.22, .02, 1), iris=gold, angry=.7, brow=coat, brow_up=1.05)
    c.torus((0, 1.12, .06), .47, .05, gold, 'chest', k=.01)
    b = c.bone('tuft', 'chest', (0, 1.06, .52))  # the bell
    c.tube([(0, 1.06, .53), (0, .98, .57)], [.05, .04], '#c98a10', b, 6)
    c.tube([(0, 1.0, .58), (0, .90, .58), (0, .76, .58), (0, .70, .58)], [.05, .13, .18, .22], gold, b, 12)
    c.ball((0, .68, .58), .065, '#c0392b', b, 7, 5)
    c.crown((0, 1.82, .04), .17, .15, 'head', gem='#ff4f8f', gem2='#7fe7ff')
    c.bone('tail', 'body', (0, .42, -.36))
    for i in (-1, 0, 1):
        c.plate([(-.10, 0), (.10, 0), (.13, -.40), (0, -.54), (-.13, -.40)], .06, (i * .14, .46, -.42 - abs(i) * -.03), (1, 0, 0), (-.3 * -i, 1, .75), pale if i else gold, 'tail', belly=.02)
    talons(c, .22, .20, gold)
    return c


# ================================================================ coral
def urchin():
    c = Creature('dg_urchin', tris=1000, cell=.030, blend=.06, shade=.84)
    pink, belly, spine = '#ff4f9a', '#fff0d8', '#ffd21f'
    c.ell((0, .50, 0), (.42, .40, .41), pink, 'body')
    c.ell((0, .40, .10), (.35, .29, .34), belly, 'body', k=.02)
    for e, n, o in ((18, 9, 0), (50, 7, .4), (82, 2, .2), (-22, 7, .5)):
        for i in range(n):
            a, q = TAU * (i + o) / n, math.radians(e)
            if e < 40 and math.cos(a) > .62:
                continue
            d = A(math.sin(a) * math.cos(q), math.sin(q), math.cos(a) * math.cos(q))
            p = c.hit((0, .50, 0), d)
            c.spike(p - d * .03, p + d * .17, .058, spine, 'body', 6)
    for s, t in ((-1, 'l'), (1, 'r')):
        b = c.bone('ear_' + t, 'body', (.38 * s, .48, .04))
        c.plate([(0, -.08), (0, .08), (.13, .13), (.20, .03), (.15, -.10)], .035, (.39 * s, .48, .06), (s, .1, -.3), (0, 1, 0), spine, b, belly=.01)
        c.ell((.17 * s, .10, .12), (.12, .07, .15), '#ff8a1f', 'body', k=.02)
    c.bone('tail', 'body', (0, .46, -.38))
    c.plate([(0, -.05), (0, .06), (.12, .16), (.20, .15), (.16, 0), (.20, -.14), (.11, -.14)], .035, (0, .46, -.38), (0, .1, -1), (0, 1, 0), spine, 'tail', belly=.01)
    c.eyes((.16, .58, .3), .085, .115, look=(.36, .10, 1), iris='#12c8a8', angry=.5, brow='#a01a5a', bone='body')
    c.tube([c.hit((math.sin(TAU * i / 8) * .055, .40 + math.cos(TAU * i / 8) * .04, .2), (0, 0, 1)) + A(0, 0, .012) for i in range(9)], [.022] * 9, '#ff5a5a', 'body', 6, open_=True)
    cheeks(c, (.27, .46, .25), .05, '#ff9ac0', 'body')
    return c


def shrimp():
    c = Creature('dg_shrimp', tris=1100, cell=.026, blend=.045, shade=.82)
    shell, band, cream = '#ff7a2a', '#ffd0a0', '#fff4dc'
    c.bone('head', 'body', (0, .72, .20))
    c.bone('tail', 'body', (0, .52, -.24))
    c.bone('tail2', 'tail', (0, .36, -.50))
    c.ell((0, .60, .08), (.24, .28, .28), shell, 'body')
    c.ell((0, .84, .26), (.25, .24, .24), shell, 'head', k=.07)
    for i, (y, z, r, b) in enumerate(((.62, -.12, .235, 'body'), (.54, -.28, .205, 'tail'), (.42, -.42, .175, 'tail'), (.28, -.50, .145, 'tail2'), (.15, -.48, .115, 'tail2'))):
        c.ell((0, y, z), (r, r * .92, r * .72), band if i % 2 else shell, b, turn=(-20 - i * 24, 0, 0), k=.025)
    for s in (-1, 0, 1):
        c.plate([(-.05, 0), (.05, 0), (.09, .20), (0, .27), (-.09, .20)], .03, (s * .05, .08, -.44), (1, 0, -s * .4), (s * .55, -.12, 1), '#ff4f6f' if s else shell, 'tail2', belly=.01)
    c.ell((0, .54, .20), (.17, .19, .20), cream, 'body', k=.02)
    c.tube([(0, .80, .44), (0, .79, .60), (0, .80, .68)], [.085, .07, .095], cream, 'head', 9)
    c.ball((0, .80, .69), (.06, .06, .02), '#8a2a1a', 'head', 8, 4)
    c.spike((0, 1.00, .34), (0, 1.17, .58), .055, '#ff4f6f', 'head', 6)
    for s, t in ((-1, 'l'), (1, 'r')):
        a = c.bone('ear_' + t, 'head', (.09 * s, 1.02, .34))
        c.tube([(.08 * s, 1.02, .32), (.18 * s, 1.18, .18), (.24 * s, 1.14, -.12), (.26 * s, .98, -.34)], [.018, .016, .013, .006], '#ff4f6f', a, 5)
        ar = c.bone('arm_' + t, 'body', (.18 * s, .58, .26))
        c.tube([(.17 * s, .58, .24), (.29 * s, .50, .36), (.24 * s, .50, .50)], [.045, .04, .04], shell, ar, 6)
        c.ball((.23 * s, .51, .56), (.075, .065, .095), '#ff4f6f', ar, 8, 5)
        for i, z in enumerate((.22, .04, -.14)):
            leg(c, '%d%s' % (i, t), (.13 * s, .42, z), (.27 * s, .30, z + .02), (.30 * s, .01, z + (.05, 0, -.05)[i]), (.045, .036, .030, .018), '#ff4f6f', toe=0, k=.02)
    c.eyes((.14, .92, .34), .07, .092, look=(.50, .16, 1), iris='#2f8dff', angry=.45, brow='#a83a10')
    return c


def anemone():
    """The coral queen: a pink column, a crown of waving arms, skirts of shell."""
    c = Creature('dg_anemone', tris=2400, cell=.042, blend=.07, shade=.84)
    pink, deep, tip, cream, sea = '#ff5fae', '#d81e7c', '#fff0a8', '#fff6e6', '#2fe0d0'
    c.bone('chest', 'body', (0, .60, 0))
    c.bone('head', 'chest', (0, 1.06, 0))
    c.cyl((0, .16, 0), .74, .60, .12, .08, '#ffb03a', 'body', k=.03)
    for i in range(10):  # a skirt of scallops
        a = TAU * i / 10
        c.ell((math.sin(a) * .66, .20, math.cos(a) * .66), (.20, .16, .16), cream if i % 2 else '#ff9ac8', 'body', k=.025)
    c.cyl((0, .62, 0), .50, .40, .44, .12, pink, ('body', 'chest'), k=.08)
    for i in range(8):  # the column's ribs
        a = TAU * i / 8 + .39
        c.tube([c.hit((0, y, 0), (math.sin(a), 0, math.cos(a))) for y in (.36, .62, .90)], [.02, .032, .02], deep, 'chest', 5, open_=True)
    c.ell((0, 1.24, 0), (.56, .40, .52), pink, 'head', k=.10)
    c.torus((0, 1.46, 0), .44, .10, deep, 'head', k=.04)
    for i in range(11):  # the arms of her crown, each with a will of its own
        a = TAU * i / 11
        s, o = math.sin(a), math.cos(a)
        long = 1.0 if o < .3 else .72
        t = c.bone('ear_%s' % 'abcdefghijk'[i], 'head', (s * .40, 1.48, o * .38))
        c.tube([(s * .38, 1.44, o * .36), (s * .62, 1.66, o * .58), (s * .72, 1.86 + .06 * (i % 2), o * .66), (s * .66, 1.98 + .10 * (i % 2) * long, o * .60)], [.10, .085, .07, .06], pink if i % 2 else '#ff8ac6', t, 7)
        c.ball((s * .65, 2.02 + .10 * (i % 2) * long, o * .59), .095, tip if i % 2 else sea, t, 8, 6)
    c.crown((0, 1.56, .06), .21, .20, 'head', gem='#2fe0d0', gem2='#ff4060')
    for s, t in ((-1, 'l'), (1, 'r')):
        a = c.bone('arm_' + t, 'chest', (.38 * s, .92, .10))
        b = c.bone('arm_%s2' % t, a, (.74 * s, .80, .20))
        c.tube([(.34 * s, .92, .08), (.56 * s, .92, .14), (.76 * s, .80, .22)], [.11, .10, .09], pink, a, 7)
        c.tube([(.76 * s, .80, .22), (.90 * s, .66, .34), (.84 * s, .60, .50)], [.09, .08, .06], pink, b, 7)
        c.ball((.83 * s, .60, .54), .11, sea, b, 9, 6)
        ring(c, (.56 * s, .92, .14), (s, 0, .2), .105, .028, tip, a, 9, 4)
        c.ell((.30 * s, .10, .56), (.16, .11, .14), '#ff7a3a', 'body', k=.02)
    c.eyes((.21, 1.28, .3), .115, .155, look=(.32, .02, 1), iris='#12b8a8', angry=.5, brow=deep, lashes=True)
    cheeks(c, (.35, 1.10, .3), .085, '#ff2f7f')
    mouth_line(c, (0, 1.06, .3), .09, '#8a1048', sad=.4, r=.016)
    return c


# ================================================================ forge
def imp():
    c = Creature('dg_imp', tris=1100, cell=.027, blend=.05, shade=.80)
    skin, dark, sun = '#ff2f3f', '#5a1238', '#ffd21f'
    c.bone('chest', 'body', (0, .46, 0))
    c.bone('head', 'chest', (0, .66, .02))
    for s, t in ((-1, 'l'), (1, 'r')):
        leg(c, t, (.11 * s, .32, 0), (.15 * s, .19, .05), (.14 * s, .06, 0), (.085, .065, .055, .085), dark, toe=.10, claws=IVORY, k=.04)
        arm(c, t, (.20 * s, .54, .02), (.33 * s, .42, .06), (.36 * s, .34, .18), (.065, .055, .055, .080), skin, fist=dark, claws=IVORY, k=.03)
    c.ell((0, .42, 0), (.21, .22, .18), skin, 'chest', k=.05)
    c.ell((0, .38, .08), (.15, .16, .12), sun, 'chest', k=.02)
    c.ell((0, .84, .04), (.30, .27, .26), skin, 'head', k=.05)
    for s, t in ((-1, 'l'), (1, 'r')):
        e = c.bone('ear_' + t, 'head', (.26 * s, .84, .0))
        c.cap((.24 * s, .84, .0), (.50 * s, .94, -.06), .085, .012, skin, e, k=.03)
        c.tube([(.13 * s, 1.04, .08), (.20 * s, 1.18, .10), (.15 * s, 1.30, .16)], [.06, .045, .005], sun, 'head', 7, open_=True)
    flame(c, (0, 1.02, -.04), .30, .10, 'head', cols=('#ff7a1a', '#ffe04a'))
    c.bone('tail', 'body', (0, .34, -.16))
    c.bone('tail2', 'tail', (0, .44, -.40))
    c.chain([(0, .34, -.14), (0, .36, -.32), (0, .52, -.44)], [.06, .045, .04], skin, ['body', 'tail', 'tail2'], k=.03)
    flame(c, (0, .50, -.45), .28, .085, 'tail2', cols=('#ff7a1a', '#ffe04a'))
    c.eyes((.125, .88, .2), .075, .098, look=(.34, .06, 1), iris=sun, angry=.7, brow=dark)
    mouth_line(c, (0, .74, .2), .10, sad=-.5, r=.013)
    c.spike(c.hit((.055, .735, .2), (.1, 0, 1), .3), c.hit((.055, .685, .2), (.1, 0, 1), .3) + A(0, 0, .015), .024, IVORY, 'head', 5)
    return c


def bellowbug():
    """Its back is a bellows: it breathes in, and out comes fire."""
    c = Creature('dg_bellowbug', tris=1100, cell=.028, blend=.04, shade=.78)
    iron, hot, gold = '#3f55d8', '#ff8a1f', '#ffc21f'
    c.bone('head', 'body', (0, .34, .42))
    c.ell((0, .30, -.04), (.40, .20, .54), iron, 'body', k=.03)
    for i in range(4):  # the folds
        z = .20 - i * .19
        r = (.34, .38, .36, .28)[i]
        c.ell((0, .42, z), (r, .30 - .02 * abs(i - 1), .075), hot, 'body', k=.02)
        if i < 3:
            c.ell((0, .40, z - .095), (r * .88, .25, .055), gold, 'body', k=.012)
    c.ell((0, .38, -.52), (.20, .16, .10), iron, 'body', k=.03)
    c.ell((0, .36, .50), (.27, .22, .22), iron, 'head', k=.03)
    c.tube([(0, .32, .68), (0, .30, .84), (0, .30, .94)], [.10, .075, .11], gold, 'head', 9)
    c.ball((0, .30, .95), (.07, .07, .02), '#ff3b1f', 'head', 8, 4)
    for s, t in ((-1, 'l'), (1, 'r')):
        e = c.bone('ear_' + t, 'head', (.11 * s, .52, .56))
        c.tube([(.11 * s, .54, .42), (.20 * s, .74, .44), (.33 * s, .80, .52)], [.02, .017, .014], INK, e, 5)
        c.ball((.34 * s, .80, .53), .042, hot, e, 6, 4)
        for i, z in enumerate((.26, -.04, -.34)):
            leg(c, '%d%s' % (i, t), (.30 * s, .26, z), (.50 * s, .28, z + (.08, 0, -.08)[i]), (.56 * s, .015, z + (.14, 0, -.14)[i]), (.065, .052, .04, .025), '#26307a', toe=0, k=.025)
            c.ball((.50 * s, .28, z + (.08, 0, -.08)[i]), .062, gold, 'leg_%d%s2' % (i, t), 7, 5)
    c.eyes((.13, .44, .58), .068, .088, look=(.44, .20, 1), iris=gold, angry=.5, brow=hot)
    return c


def bellows():
    """The old forge walks: a furnace for a belly, a chimney on each shoulder, one hand a hammer."""
    c = Creature('dg_bellows', tris=2300, cell=.042, blend=.045, shade=.78)
    iron, plate, hot, sun, gold = '#4a5fd8', '#2b3490', '#ff6a1a', '#ffe04a', '#ffc21f'
    c.bone('chest', 'body', (0, .82, 0))
    c.bone('head', 'chest', (0, 1.58, .12))
    c.bone('jaw', 'head', (0, 1.58, .28))
    for s, t in ((-1, 'l'), (1, 'r')):
        leg(c, t, (.32 * s, .62, 0), (.36 * s, .38, .06), (.37 * s, .14, 0), (.19, .17, .17, .23), plate, paw=iron, toe=.16, k=.03)
        ring(c, (.36 * s, .38, .06), (0, 1, 0), .165, .035, gold, 'leg_%s2' % t, 10, 4)
    c.ell((0, 1.06, 0), (.66, .58, .46), iron, 'chest', k=.05)
    c.torus((0, .78, 0), .50, .075, gold, 'chest', k=.01, sy=1.0)
    door = [c.hit((math.sin(TAU * i / 14) * .30, 1.06 + math.cos(TAU * i / 14) * .30, .1), (0, 0, 1)) + A(0, 0, .01) for i in range(15)]
    c.tube(door, [.05] * 15, gold, 'chest', 6, open_=True)  # the furnace door
    fire = [(-1, -.5), (-.6, -1), (.6, -1), (1, -.5), (.95, .3), (.62, .0), (.45, .62), (.2, .15), (0, 1), (-.22, .2), (-.5, .66), (-.66, .02), (-.95, .25)]
    c.decal((0, 1.06, .1), (0, 0, 1), .27, .27, '#ff3d12', 'chest', .012, 18)
    c.decal((0, 1.02, .1), (0, 0, 1), .22, .22, sun, 'chest', .020, shape=fire)
    c.decal((0, .97, .1), (0, 0, 1), .11, .12, '#fffbe0', 'chest', .026, shape=fire)
    for i in (-1, 0, 1):
        x = i * .13
        c.tube([(x, 1.06 - .27 + abs(i) * .03, .47), (x, 1.06, .52), (x, 1.06 + .27 - abs(i) * .03, .47)], [.024, .024, .024], plate, 'chest', 6)
    c.ell((0, 1.78, .14), (.33, .29, .30), plate, 'head', k=.03)
    c.ell((0, 1.96, .08), (.36, .14, .33), iron, 'head', k=.015)
    c.box((0, 1.56, .30), (.24, .08, .16), .05, gold, 'jaw', k=.01)
    for i in (-1, 0, 1):
        c.box((i * .14, 1.655, .435), (.045, .045, .022), .01, '#ffffff', 'jaw', k=.003)
    for s, t in ((-1, 'l'), (1, 'r')):  # lamps for eyes
        q = c.bone('eye_' + t, 'head', (.14 * s, 1.80, .42))
        c.decal((.14 * s, 1.80, .1), (.16 * s, .02, 1), .095, .105, sun, q, .008, 12, dome=.015)
        c.decal((.14 * s, 1.80, .1), (.16 * s, .02, 1), .045, .055, '#ff2f1f', q, .028, 8)
        b = c.bone('brow_' + t, 'head', (.14 * s, 1.93, .42))
        c.tube([(.02 * s, 1.88, .47), (.28 * s, 1.98, .38)], [.038, .038], hot, b, 6)
        c.ell((.70 * s, 1.36, 0), (.27, .25, .27), plate, 'chest', k=.02)  # shoulders with chimneys
        for i in range(5):
            a = TAU * i / 5 + .3
            c.ball(c.hit((.70 * s, 1.36, 0), (math.sin(a) + .4 * s, .7, math.cos(a))), .035, gold, 'chest', 6, 4)
        c.tube([(.50 * s, 1.50, -.22), (.52 * s, 1.90, -.26), (.52 * s, 1.92, -.26), (.52 * s, 2.02, -.26)], [.095, .09, .13, .13], plate, 'chest', 9)
        c.ball((.52 * s, 2.02, -.26), (.09, .03, .09), hot, 'chest', 8, 4)
        c.ball((.54 * s, 2.14, -.28), .12, '#fff4e6', 'chest', 8, 6)
        c.ball((.60 * s, 2.28, -.32), .085, '#fff4e6', 'chest', 7, 5)
    arm(c, 'l', (-.78, 1.28, .02), (-.98, .92, .08), (-1.00, .62, .26), (.15, .14, .16, .22), iron, fist=gold, claws=plate, k=.03)
    arm(c, 'r', (.78, 1.28, .02), (.98, .92, .08), (1.00, .66, .26), (.15, .14, .13, .14), iron, fist=gold, k=.03)
    c.cyl((1.00, .64, .42), .235, .235, .27, .05, '#e8eefc', 'arm_r2', turn=(90, 0, 0), k=.01)  # the hammer
    c.torus((1.00, .64, .62), .235, .045, gold, 'arm_r2', turn=(90, 0, 0), k=.006)
    c.torus((1.00, .64, .24), .235, .045, gold, 'arm_r2', turn=(90, 0, 0), k=.006)
    return c


# ================================================================ observatory
def comet():
    c = Creature('dg_comet', tris=900, cell=.024, blend=.04, shade=.90)
    star, light = '#ffd21f', '#fff6b0'
    c.bone('tail', 'body', (0, .44, -.12))
    c.bone('tail2', 'tail', (0, .48, -.44))
    c.ell((0, .44, 0), (.24, .24, .16), star, 'body', k=.05)
    for i in range(5):
        a = TAU * i / 5
        t = 'body'
        if i in (1, 4):
            t = c.bone('arm_' + ('r' if i == 1 else 'l'), 'body', (math.sin(a) * .20, .44 + math.cos(a) * .20, 0))
        c.cap((math.sin(a) * .16, .44 + math.cos(a) * .16, 0), (math.sin(a) * .40, .44 + math.cos(a) * .40, .02), .13, .045, star, t, k=.05)
    c.ell((0, .43, .09), (.18, .16, .09), light, 'body', k=.03)
    for i, (x, y, L, r, col) in enumerate(((0, .46, .84, .13, '#3fd8ff'), (-.12, .52, .62, .08, '#ff7fd0'), (.12, .38, .62, .08, '#7a7bff'))):
        c.tube([(x * .6, y, -.08), (x, y + .03, -.30), (x * 1.25, y + .10, -.08 - L * .62), (x * 1.1, y + .20, -.08 - L)], [r, r * .92, r * .55, .004], col, 'tail2' if i == 0 else 'tail', 7, open_=True)
    c.eyes((.085, .48, .12), .055, .080, look=(.20, .04, 1), iris='#2f7dff', angry=.3, brow='#c98a10', bone='body')
    mouth_line(c, (0, .37, .1), .05, sad=-.6, bone='body')
    cheeks(c, (.14, .39, .1), .036, '#ff9a5a', 'body', look=(.3, 0, 1))
    return c


def moonhare():
    """A guard of the observatory in a crescent helmet."""
    c = Creature('dg_moonhare', tris=1200, cell=.026, blend=.045, shade=.88)
    fur, mail, gold, pink = '#ffffff', '#ff4f8f', '#ffc21f', '#ffa8cc'
    c.bone('chest', 'body', (0, .48, 0))
    c.bone('head', 'chest', (0, .80, .04))
    for s, t in ((-1, 'l'), (1, 'r')):
        leg(c, t, (.15 * s, .36, -.02), (.21 * s, .24, .10), (.17 * s, .07, -.02), (.125, .10, .065, .085), fur, toe=.20, k=.04)
        arm(c, t, (.20 * s, .66, .05), (.29 * s, .52, .12), (.24 * s, .50, .26), (.065, .055, .055, .072), fur, k=.03)
    c.ell((0, .50, 0), (.22, .27, .20), fur, 'chest', k=.05)
    c.ell((0, .58, .01), (.235, .17, .215), mail, 'chest', k=.012)  # breastplate
    c.torus((0, .44, 0), .215, .028, gold, 'chest', k=.006)
    c.decal((0, .60, 0), (0, .05, 1), .075, .075, gold, 'chest', .008, shape=STAR)
    c.ell((0, .98, .06), (.27, .25, .24), fur, 'head', k=.04)
    c.ell((0, .90, .22), (.14, .09, .11), fur, 'head', k=.04)
    c.ball((0, .945, .32), (.036, .026, .02), '#ff5f9a', 'head', 7, 4)
    c.ell((0, 1.10, .0), (.285, .16, .255), mail, 'head', k=.012)
    c.torus((0, 1.03, .02), .27, .026, gold, 'head', k=.006)
    crescent(c, (0, 1.32, .18), .12, .042, 'head', gold)
    for s, t in ((-1, 'l'), (1, 'r')):
        e = c.bone('ear_' + t, 'head', (.12 * s, 1.18, -.04))
        c.cap((.12 * s, 1.20, -.04), (.20 * s, 1.68, -.12), .075, .055, fur, e, k=.03)
        c.decal((.17 * s, 1.48, -.08), (.12 * s, .05, 1), .036, .15, pink, e, .004, 9, turn=-9 * s)
    c.bone('tail', 'body', (0, .40, -.20))
    c.ell((0, .40, -.24), (.10, .10, .10), fur, 'tail', k=.02)
    c.tube([(.25, .10, .28), (.25, .86, .32), (.25, 1.18, .335)], [.022, .022, .022], '#8a5a34', 'arm_r2', 6)  # the spear
    c.tube([(.25, 1.16, .335), (.25, 1.26, .34), (.25, 1.46, .35)], [.03, .075, .003], '#dff4ff', 'arm_r2', 5, flat=True)
    c.ball((.25, 1.16, .335), .042, gold, 'arm_r2', 7, 5)
    c.eyes((.12, 1.00, .2), .066, .092, look=(.36, .02, 1), iris='#7a4bff', angry=.5, brow=mail)
    cheeks(c, (.19, .90, .2), .045, '#ffb0c8')
    return c


def empress():
    """A great moth whose wings carry the night: the vault's last guardian."""
    c = Creature('dg_empress', tris=2200, cell=.040, blend=.07, shade=.90)
    fur, dusk, moon, rose, gold, sky = '#fff4ff', '#8a3cff', '#ffe04a', '#ff5fb8', '#ffc21f', '#3fd8ff'
    c.bone('chest', 'body', (0, 1.02, 0))
    c.bone('head', 'chest', (0, 1.42, .08))
    c.bone('tail', 'body', (0, .82, -.04))
    c.bone('tail2', 'tail', (0, .48, -.12))
    c.ell((0, 1.08, 0), (.30, .32, .27), dusk, 'chest', k=.05)
    for i, (y, z, r, b) in enumerate(((.78, -.04, .27, 'tail'), (.60, -.08, .24, 'tail'), (.43, -.13, .20, 'tail2'), (.28, -.19, .15, 'tail2'), (.15, -.26, .10, 'tail2'))):
        c.ell((0, y, z), (r, .13, r * .92), moon if i % 2 else dusk, b, k=.02)
    for i in range(12):  # the ruff about her neck
        a = TAU * i / 12
        c.ell((math.sin(a) * .28, 1.30, math.cos(a) * .25 + .02), (.13, .13, .13), fur, 'chest', k=.03)
    c.ell((0, 1.60, .08), (.32, .30, .29), fur, 'head', k=.04)
    c.crown((0, 1.84, .06), .15, .20, 'head', gem=rose, gem2=sky)
    for s, t in ((-1, 'l'), (1, 'r')):
        e = c.bone('ear_' + t, 'head', (.14 * s, 1.84, .10))
        pts = [A(.13 * s, 1.82, .12), A(.30 * s, 2.08, .16), A(.54 * s, 2.24, .12), A(.76 * s, 2.24, .04)]
        c.tube(pts, [.026, .024, .020, .010], dusk, e, 5)
        for i in range(1, 8):  # combs
            f = i / 7 * (len(pts) - 1)
            q = pts[min(int(f), 2)] * (1 - (f - min(int(f), 2))) + pts[min(int(f), 2) + 1] * (f - min(int(f), 2))
            L = .15 * math.sin(math.pi * (i + .6) / 8.6)
            c.spike(q, q + A(.02 * s, L, .02), .022, rose, e, 4)
            c.spike(q, q + A(.06 * s, -L, .02), .022, rose, e, 4)
        w = c.bone('wing_' + t, 'chest', (.20 * s, 1.20, -.10))
        w2 = c.bone('wing_%s2' % t, w, (.80 * s, 1.36, -.12))
        at, to = A(.18 * s, 1.18, -.12), (s, .10, -.10)
        inner = [(0, -.10), (0, .10), (.30, .40), (.66, .62), (.66, -.30), (.34, -.34)]
        outer = [(.50, -.27), (.52, .50), (.70, .66), (1.02, .86), (1.40, .90), (1.50, .74), (1.40, .42), (1.20, .10), (.96, -.20)]
        c.plate(inner, .05, at, to, (0, 1, 0), dusk, w, belly=.01)
        c.plate(outer, .05, at, to, (0, 1, 0), dusk, w2, belly=.01)
        low = [(.02, -.12), (.40, -.30), (.84, -.24), (1.06, -.46), (1.02, -.78), (.78, -.96), (.62, -1.10), (.52, -.86), (.26, -.56)]
        c.plate(low, .05, at + A(0, 0, -.05), to, (0, 1, 0), rose, w, belly=.01)
        right, up = unit(A(*to)), A(0, 1, 0)
        out = unit(A(right[1] * up[2] - right[2] * up[1], right[2] * up[0] - right[0] * up[2], right[0] * up[1] - right[1] * up[0]))
        for side in (1, -1):  # the pattern, front and back: moons, a pale edge, stars
            def mark(shape, col, b, lift, back=0.0):
                q = [at + A(0, 0, back) + right * x + up * y + out * side * lift for x, y in shape]
                m = sum(q) / len(q)
                order = list(range(len(q)))
                area = sum(q[i][0] * q[(i + 1) % len(q)][1] - q[(i + 1) % len(q)][0] * q[i][1] for i in order)
                face = 1 if out[2] * side > 0 else -1
                flip = (area > 0) != (face > 0)
                c.mesh([m] + q, [(0, 1 + (i + 1) % len(q), 1 + i) if flip else (0, 1 + i, 1 + (i + 1) % len(q)) for i in order], col, b)
            disc = lambda x, y, r, n=12, sq=1.0: [(x + math.cos(TAU * i / n) * r, y + math.sin(TAU * i / n) * r * sq) for i in range(n)]
            mark(disc(1.12, .52, .25), moon, w2, .046)
            mark(disc(1.20, .58, .17), dusk, w2, .052)
            mark(disc(1.14, .52, .06), '#ffffff', w2, .056)
            mark([(1.00, .80), (1.38, .84), (1.43, .74), (1.36, .50), (1.34, .72)], sky, w2, .046)
            mark(disc(.40, .14, .10), sky, w, .046)
            mark([(.40 + x * .055, .14 + y * .055) for x, y in STAR], '#ffffff', w, .052)
            mark([(.70 + x * .075, .22 + y * .075) for x, y in STAR], moon, w2, .046)
            mark([(.90 + x * .06, -.02 + y * .06) for x, y in STAR], moon, w2, .046)
            mark(disc(.76, -.56, .17), moon, w, .046, -.05)
            mark(disc(.76, -.56, .10), dusk, w, .052, -.05)
            mark(disc(.42, -.44, .07), '#ffd0ec', w, .046, -.05)
        arm(c, t, (.24 * s, 1.14, .10), (.38 * s, .98, .20), (.30 * s, .92, .36), (.065, .055, .05, .07), fur, k=.03)
    c.tube([(.30, .62, .40), (.30, 1.30, .42)], [.024, .024], gold, 'arm_r2', 6)  # her sceptre
    crescent(c, (.30, 1.46, .42), .15, .055, 'arm_r2', moon)
    c.ball((.30, 1.47, .42), .06, sky, 'arm_r2', 7, 5)
    c.eyes((.13, 1.62, .25), .085, .115, look=(.36, .02, 1), iris=dusk, angry=.45, brow=dusk, lashes=True)
    cheeks(c, (.21, 1.50, .25), .055, '#ff9ccc')
    mouth_line(c, (0, 1.47, .25), .05, '#a02a7a', sad=.4, r=.012)
    return c


VAULT = [gnat, truffle, tintoad, waxwisp, urchin, shrimp, imp, bellowbug, comet, moonhare, morel, owl, anemone, bellows, empress]
