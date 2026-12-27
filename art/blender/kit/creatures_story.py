"""The people of the story (docs/REDESIGN.md, "The story") as volumes for sculpt.py.

Nib is a small piece of the dark that is afraid of the dark; a lost sock is its hat. Wick was keeper before the player.
Bo is the giant everybody dreams about: `bo_sleep` lies behind the hills under his quilt, drawn at 24 times this size, and
`bo` looks over the edge of the world when he wakes. The giants are only drawn in the story's scenes."""
import math
from sculpt import Creature, A, TAU
from creatures_home import leg, arm, mouth_line, cheeks


def nib():
    c = Creature('nib', tris=3000, cell=.017, blend=.05, shade=.86, tint=(.92, .84, 1.0))
    dark, soft, sole = '#3a2a86', '#5a45b8', '#241a5c'
    red, cream, gold = '#ff4a4f', '#fff0d2', '#ffc21f'
    c.bone('chest', 'body', (0, .24, 0))
    c.bone('head', 'chest', (0, .33, .0))
    for s, t in ((-1, 'l'), (1, 'r')):
        leg(c, t, (.085 * s, .20, 0), (.095 * s, .12, .02), (.095 * s, .035, 0), (.055, .042, .038, .055), dark, paw=sole, toe=.07, k=.03)
    arm(c, 'l', (-.15, .27, .02), (-.24, .20, .05), (-.25, .13, .12), (.045, .036, .034, .046), dark, fist=soft, k=.03)
    arm(c, 'r', (.15, .27, .02), (.25, .22, .08), (.27, .20, .20), (.045, .036, .034, .046), dark, fist=soft, k=.03)
    c.ell((0, .23, 0), (.165, .155, .145), dark, 'chest', k=.05)
    c.ell((0, .20, .055), (.115, .115, .105), soft, 'chest', k=.03)
    c.ell((0, .53, .01), (.285, .245, .245), dark, 'head', k=.05)
    # two torn corners of the night for ears
    for s, t in ((-1, 'l'), (1, 'r')):
        e = c.bone('ear_' + t, 'head', (.21 * s, .62, 0))
        c.cap((.21 * s, .60, 0), (.40 * s, .66, -.03), .070, .010, dark, e, k=.04)
    # the sock: striped, folded over, its toe hanging to one side
    hat = c.bone('tail', 'head', (.02, .84, -.04))
    c.cyl((0, .745, -.005), .205, .185, .045, .035, cream, 'head', k=.012)
    c.cap((0, .78, -.01), (.03, .92, -.05), .165, .125, red, ('head', hat), k=.02)
    tip = c.bone('tail2', hat, (.12, .97, -.07))
    c.chain([(.03, .92, -.05), (.12, .97, -.07), (.25, .92, -.08), (.31, .80, -.07)], [.125, .10, .080, .070], red, [hat, tip, tip], k=.02)
    for at, turn, r, bone in (((.014, .852, -.026), (-8, 0, -14), .150, hat), ((.10, .958, -.068), (0, 0, -52), .098, tip), ((.262, .905, -.078), (0, 0, -128), .078, tip)):
        c.torus(at, r, .021, cream, bone, turn=turn, k=.004)
    c.ell((.315, .745, -.065), (.062, .058, .062), gold, tip, k=.01)
    # eyes as big as saucers, lit from inside
    c.eyes((.118, .525, .2), .088, .108, look=(.30, .04, 1), iris='#ffe45a', ink='#fff6c4', angry=0, glint=.9)
    for s, t in ((-1, 'l'), (1, 'r')):  # the pupil: Nib looks at you out of the dark
        c.decal((.112 * s, .520, .2), (.30 * s, .04, 1), .050, .068, '#1b1044', 'eye_' + t, .034, 12)
        c.decal((.112 * s - .018, .548, .2), (.30 * s, .04, 1), .017, .021, '#ffffff', 'eye_' + t, .046, 8)
    cheeks(c, (.205, .435, .17), .036, '#ff7ab8')
    mouth_line(c, (0, .418, .2), .030, sad=.45, r=.0085, colour='#fff0d2')
    # an empty lantern, held out in front
    hand = 'arm_r2'
    c.tube([(.27, .215, .20), (.27, .175, .205)], [.007, .007], '#8a5a2a', hand, 5)
    c.mesh(*ring_box((.27, .11, .205), .048, .060), '#ffb13d', hand, flat=True)
    c.mesh(*ring_box((.27, .11, .205), .040, .048), '#fff3c4', hand, flat=True, light=1.0)
    c.tube([(.27, .165, .205), (.27, .182, .205), (.27, .195, .205)], [.058, .034, .010], '#c9742a', hand, 6)
    c.tube([(.27, .040, .205), (.27, .055, .205)], [.054, .054], '#c9742a', hand, 6)
    return c


def ring_box(at, r, h):
    """A six-sided glass between two lids."""
    x, y, z = at
    v = [(x + math.sin(TAU * i / 6) * r, y + s * h, z + math.cos(TAU * i / 6) * r) for s in (-1, 1) for i in range(6)]
    return v, [(i, (i + 1) % 6, 6 + (i + 1) % 6) for i in range(6)] + [(i, 6 + (i + 1) % 6, 6 + i) for i in range(6)]


def wick():
    c = Creature('wick', tris=2700, cell=.028, blend=.05, shade=.78)
    skin, wax, coat, trim = '#ffc79a', '#fff6e2', '#1f7f8c', '#ffc21f'
    red, boot, trousers = '#ff3f4a', '#6a3a22', '#3f4aa8'
    c.bone('chest', 'body', (0, .52, 0))
    c.bone('head', 'chest', (0, .82, .02))
    for s, t in ((-1, 'l'), (1, 'r')):
        leg(c, t, (.11 * s, .42, 0), (.12 * s, .24, .02), (.12 * s, .07, 0), (.095, .075, .070, .095), trousers, paw=boot, toe=.13, k=.03)
        arm(c, t, (.235 * s, .70, .02), (.36 * s, .56, .04), (.37 * s, .42, .13), (.085, .070, .062, .072), coat, fist=skin, k=.03)
    c.cyl((0, .53, 0), .275, .205, .22, .07, coat, 'chest', k=.03)
    c.ell((0, .70, .0), (.225, .15, .18), coat, 'chest', k=.05)
    c.cyl((0, .335, 0), .282, .278, .022, .018, trim, 'body', k=.01)
    for y in (.44, .55):
        c.ball(c.hit((0, y, .1), (0, 0, 1)), .026, trim, 'chest', 8, 5)
    # the scarf, twice round and one end down his back
    c.torus((0, .825, .02), .165, .062, red, 'chest', turn=(8, 0, 0), k=.02, sy=1.0)
    c.bone('tail', 'chest', (-.12, .82, -.14))
    c.bone('tail2', 'tail', (-.19, .62, -.24))
    c.chain([(-.10, .83, -.12), (-.17, .68, -.23), (-.20, .50, -.27), (-.22, .36, -.30)], [.052, .056, .056, .060], red, ['tail', 'tail', 'tail2'], k=.02)
    c.paint('#ffd9a0', 'ell', (-.215, .42, -.285), (.10, .022, .10), only=[red])
    c.ell((0, 1.02, .03), (.235, .225, .215), skin, 'head', k=.03)
    for s in (-1, 1):
        c.ell((.235 * s, 1.0, .01), (.045, .06, .04), skin, 'head', k=.02)
    # a beard of old candle wax, running down in drops
    c.ell((0, .905, .13), (.205, .125, .125), wax, 'head', k=.03)
    for x, y, r in ((-.11, .76, .052), (.0, .70, .062), (.115, .775, .050), (.055, .74, .048), (-.055, .735, .048)):
        c.cap((x, .88, .17), (x * 1.05, y, .20), .07, r, wax, 'head', k=.02)
    for s in (-1, 1):  # moustache
        c.cap((.02 * s, .955, .245), (.155 * s, .925, .215), .046, .018, wax, 'head', k=.015)
    c.ell((0, 1.0, .262), (.056, .052, .056), '#ff9f7a', 'head', k=.012)
    c.eyes((.092, 1.055, .15), .034, .047, look=(.28, .05, 1), angry=-.35, brow=wax, brow_up=1.35)
    cheeks(c, (.155, .99, .18), .032)
    # a hat with a candle on it, long gone out
    c.cyl((0, 1.185, .0), .285, .285, .016, .016, '#5a3a9a', 'head', turn=(-7, 0, 0), k=.01)
    c.cap((0, 1.20, .0), (0, 1.30, -.02), .175, .135, '#5a3a9a', 'head', k=.02)
    c.torus((0, 1.215, .0), .172, .022, trim, 'head', turn=(-7, 0, 0), k=.01)
    c.cyl((0, 1.45, -.025), .062, .055, .07, .016, wax, 'head', k=.012)
    c.cap((.048, 1.47, .02), (.054, 1.405, .03), .018, .014, wax, 'head', k=.01)
    c.tube([(0, 1.51, -.025), (.008, 1.545, -.022), (.022, 1.565, -.02)], [.008, .007, .003], '#3a2433', 'head', 5)
    return c


GRASS, MEADOW, BLOSSOM = '#58c93a', '#9be84a', '#ff8fc0'
SKIN, WARM = '#ffc08a', '#ff9f6a'


def tuft(c, at, h, r, colour, bone):
    """A tree, seen from very far: he is that big."""
    at = A(*at)
    c.tube([at - A(0, h * .2, 0), at + A(0, h * .3, 0)], [r * .22, r * .18], '#8a5a2a', bone, 4, open_=True)
    c.tube([at + A(0, h * .15, 0), at + A(0, h * .42, 0), at + A(0, h, 0)], [r, r * .72, r * .05], colour, bone, 6)


def bo_sleep():
    """Lying on his back, head to the left, under a quilt of fields."""
    c = Creature('bo_sleep', tris=3000, cell=.045, blend=.08, shade=.80, tint=(.95, .82, .86))
    c.bone('head', 'body', (-1.25, .10, 0))
    c.bone('chest', 'body', (-.10, .0, 0))
    c.bone('arm_l', 'chest', (-.62, .36, .56))
    # the head, face up: x points to his feet, y is where he looks
    c.ell((-1.40, .20, 0), (.50, .47, .50), SKIN, 'head', k=.05)
    c.ell((-1.47, .655, 0), (.075, .078, .085), WARM, 'head', k=.035)          # nose
    for z in (.21, -.21):                                                     # cheeks
        c.ell((-1.24, .53, z), (.14, .12, .14), SKIN, 'head', k=.10)
    c.ell((-1.05, .50, 0), (.12, .13, .18), SKIN, 'head', k=.10)              # chin
    c.ell((-1.36, .10, .50), (.10, .10, .07), WARM, 'head', k=.03)            # ear
    # asleep: two long lids and a small smile, thick enough to be read from the village
    on = lambda x, z: c.hit((x, .3, z), (0, 1, 0), .5) + A(0, .006, 0)
    line = [-1, -.7, -.35, 0, .35, .7, 1]
    for s in (-1, 1):
        c.tube([on(-1.46 + .055 * (1 - u * u), .205 * s + u * .115) for u in line], [.012, .024, .030, .032, .030, .024, .012], '#5a2a1a', 'head', 6)
        c.tube([on(-1.63 - .03 * (1 - u * u), .20 * s + u * .105) for u in line], [.014, .022, .028, .030, .028, .022, .014], '#3f9a2f', 'head', 6)
        c.decal((-1.27, .5, .285 * s), (.05, 1, .45 * s), .075, .062, '#ff8f8a', 'head', .008, 12)
    c.tube([on(-1.13 - .055 * u * u, u * .115) for u in line], [.010, .018, .022, .024, .022, .018, .010], '#8a2f3f', 'head', 6)
    # hair of meadow, with woods in it
    for at, r in (((-1.72, .34, 0), (.24, .30, .46)), ((-1.62, .05, .34), (.34, .26, .24)), ((-1.62, .05, -.34), (.34, .26, .24)), ((-1.80, .06, .0), (.26, .30, .42)), ((-1.60, .50, .28), (.12, .13, .14)), ((-1.62, .52, -.22), (.12, .13, .14))):
        c.ell(at, r, GRASS, 'head', k=.06)
    for i, (x, y, z, h) in enumerate(((-1.86, .58, .10, .22), (-1.92, .48, -.16, .18), (-1.72, .60, .26, .17), (-1.98, .36, .20, .20), (-1.74, .66, -.10, .15), (-1.94, .28, -.32, .18), (-1.66, .30, .53, .16))):
        tuft(c, (x, y - .05, z), h, h * .42, (MEADOW, '#2fae4a', BLOSSOM)[i % 3], 'head')
    # the quilt: hills
    c.ell((-.12, .12, 0), (.86, .52, .66), GRASS, 'chest', k=.12)
    c.ell((1.05, .02, .02), (.90, .38, .60), GRASS, 'body', k=.18)
    c.ell((2.25, .10, .16), (.34, .50, .26), GRASS, 'body', k=.20)
    c.ell((2.32, .08, -.20), (.34, .46, .26), GRASS, 'body', k=.20)
    c.chain([(-.84, -.10, .60), (-.80, .26, .46), (-.76, .47, .20), (-.76, .47, -.20), (-.80, .26, -.46)], [.085] * 5, '#fff4d8', ['chest'], k=.04)  # the turned-down sheet
    patches = (MEADOW, '#ffd23f', '#ff8a5a', '#3fc8b0', '#ff8fc0', '#7fdc4a')
    for i in range(6):
        for j in range(4):
            if (i + j) % 2 == 0:
                x, z = -.58 + i * .52, -.54 + j * .36
                c.paint(patches[(i * 2 + j) % 6], 'box', (x, .4, z), (.25, .9, .17), only=[GRASS])
    for x, y, z, h in ((-.30, .60, .30, .20), (.20, .60, .10, .17), (.72, .40, .34, .20), (1.30, .38, .18, .18), (1.62, .30, .42, .20), (.42, .46, -.34, .2), (2.24, .56, .20, .14)):
        tuft(c, (x, y - .04, z), h, h * .42, '#2fae4a' if h > .18 else BLOSSOM, 'chest' if x < .6 else 'body')
    # one hand on the quilt, small and round
    c.cap((-.62, .36, .56), (-.28, .52, .52), .12, .10, '#ff6f6a', 'arm_l', k=.03)
    c.ell((-.16, .56, .50), (.13, .09, .11), SKIN, 'arm_l', k=.03)
    for k in range(3):
        c.cap((-.10, .57, .43 + k * .06), (.02, .55, .42 + k * .07), .042, .036, SKIN, 'arm_l', k=.012)
    return c


def bo():
    """Awake, six years old and one tooth short: his chin over the edge of the world, both hands on it."""
    c = Creature('bo', tris=4000, cell=.040, blend=.07, shade=.84, tint=(.95, .82, .86))
    c.bone('chest', 'body', (0, -.1, -.2))
    c.bone('head', 'chest', (0, .25, -.05))
    y = .62
    c.ell((0, y, 0), (.50, .47, .46), SKIN, 'head', k=.05)
    for s in (-1, 1):
        c.ell((.27 * s, y - .15, .24), (.17, .15, .15), SKIN, 'head', k=.08)
        c.ell((.50 * s, y - .03, -.02), (.075, .11, .07), WARM, 'head', k=.03)
    c.ell((0, y - .06, .465), (.062, .055, .060), WARM, 'head', k=.03)
    for at, r in (((0, y + .34, -.06), (.44, .22, .40)), ((-.36, y + .22, .0), (.18, .22, .30)), ((.36, y + .22, .0), (.18, .22, .30)), ((0, y + .12, -.30), (.46, .38, .26)), ((-.20, y + .36, .27), (.17, .12, .14)), ((.05, y + .38, .30), (.16, .11, .13)), ((.27, y + .33, .22), (.14, .13, .14))):
        c.ell(at, r, GRASS, 'head', k=.05)
    for i, (x, dy, z, h) in enumerate(((-.12, .52, .0, .20), (.16, .53, -.06, .22), (-.34, .42, -.02, .16), (.36, .42, .02, .17), (.02, .50, -.22, .18), (-.24, .46, .18, .14), (.27, .44, .16, .13))):
        tuft(c, (x, y + dy - .05, z), h, h * .42, (MEADOW, '#2fae4a', BLOSSOM)[i % 3], 'head')
    c.eyes((.165, y + .0, .3), .088, .112, look=(.20, .0, 1), iris='#8a5a2a', ink='#2a1626', angry=-.30, brow='#3f9a2f', brow_up=1.15, glint=1.1)
    cheeks(c, (.30, y - .15, .3), .065, '#ff8f8a', look=(.5, 0, 1))
    pts = [c.hit((x, y - .225 - .9 * (.012 - x * x), .3), (0, 0, 1), .4) + A(0, 0, .004) for x in (-.11, -.07, -.025, .025, .07, .11)]
    c.tube(pts, [.006, .014, .017, .017, .014, .006], '#8a2f3f', 'head', 6)
    c.decal((.03, y - .25, .3), (0, 0, 1), .022, .024, '#ffffff', 'head', .016, 8)
    # pyjama collar and shoulders
    c.ell((0, .0, -.14), (.52, .24, .30), '#ff6f6a', 'chest', k=.08)
    c.torus((0, .17, -.05), .23, .07, '#fff4d8', 'chest', k=.03)
    for x in (-.36, -.12, .12, .36):
        c.paint('#fff4d8', 'box', (x, .0, -.1), (.045, .5, .6), only=['#ff6f6a'])
    for s, t in ((-1, 'l'), (1, 'r')):
        a = c.bone('arm_' + t, 'chest', (.50 * s, .02, -.10))
        c.cap((.46 * s, .02, -.10), (.66 * s, .02, .30), .13, .11, '#ff6f6a', a, k=.05)
        c.ell((.66 * s, .05, .42), (.15, .10, .12), SKIN, a, k=.03)
        for k in range(4):
            x = (.555 + k * .07) * s
            c.cap((x, .08, .47), (x, .02, .585), .042, .038, SKIN, a, k=.012)
    return c


NIGHT = [nib, bo_sleep]  # the opening film needs these two, so they weigh little
MORNING = [wick, bo]
