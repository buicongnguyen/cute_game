"""The first seven companions, as volumes for sculpt.py: the ones every explorer meets before any boss gives up a baby.

They are drawn about twice as large as they walk (`fit` in the file's extras brings them to a pet's size), with a baby's
proportions: half of the body is head, and a third of the face is eyes. The bones are the wild creatures' (see
creatures_home.py), so src/creatures moves them; which way each one moves is in src/pet-body.ts. The parrot and the
dragon stand with their feet at y = 0, because they also sit on fence posts. Every design is original."""
import math
from sculpt import Creature, A, TAU
from creatures_home import leg, arm, cheeks, INK, IVORY
from creatures_away import quad, wings, membrane, key, flame


def look(c, at, w, h, iris, to=(.26, .04, 1), blush=None, ink=INK):
    """A baby's face: big shiny eyes without brows, and rosy cheeks."""
    c.eyes(at, w, h, look=to, iris=iris, ink=ink, angry=0, glint=1.15)
    if blush:
        cheeks(c, blush, w * .72, look=(to[0] * 1.8, to[1], 1))


def smile(c, at, w, up=.4, r=.012, colour='#8a3a2a', bone='head'):
    """A drawn smile, flat on the face: the ink outline (outline.ts) goes round every small solid thing, but not round this."""
    V, n = [], 8
    for i in range(n + 1):
        t = i / n * 2 - 1
        for d in (-1, 1):
            V.append(c.hit((at[0] + t * w, at[1] + up * w * t * t + d * r * (1 - .75 * t * t), at[2]), (0, 0, 1), .3) + A(0, 0, .009))
    F = [f for i in range(n) for f in ((2 * i, 2 * i + 2, 2 * i + 3), (2 * i, 2 * i + 3, 2 * i + 1))]
    c.mesh(V, F, colour, bone, normals=[A(0, .25, .97)] * len(V))


def nostrils(c, x, y, z, r, colour):
    for s in (-1, 1):
        c.decal((x * s, y, z), (.2 * s, .1, 1), r, r * .75, colour, 'head', .008, 6)


def star(points, inner, turn=0.0):
    """The outline of a star (radius 1)."""
    return [((1 if i % 2 == 0 else inner) * math.sin(math.radians(turn) + TAU * i / (points * 2)), (1 if i % 2 == 0 else inner) * math.cos(math.radians(turn) + TAU * i / (points * 2))) for i in range(points * 2)]


HEART = [(0, -1), (.62, -.32), (.98, .26), (.80, .78), (.40, .90), (0, .52), (-.40, .90), (-.80, .78), (-.98, .26), (-.62, -.32)]


def bunny():
    """A white mochi bunny with a flower behind its ear."""
    c = Creature('bunny', tris=760, cell=.030, blend=.09, shade=.82, fit=.50)
    white, pink, rose, sun = '#fffaf5', '#ff8fb8', '#ff4f96', '#ffd21f'
    c.bone('head', 'body', (0, .56, .04))
    c.ell((0, .36, -.03), (.35, .33, .35), white, 'body')
    c.ell((0, .80, .08), (.43, .36, .38), white, 'head', k=.10)
    c.ell((-.11, .69, .37), (.13, .10, .11), white, 'head', k=.05)
    c.ell((.11, .69, .37), (.13, .10, .11), white, 'head', k=.05)
    for s, t in ((-1, 'l'), (1, 'r')):
        leg(c, t, (.19 * s, .26, .04), (.23 * s, .17, .13), (.22 * s, .075, .08), (.14, .12, .10, .11), white, toe=.17)
        arm(c, t, (.24 * s, .50, .18), (.29 * s, .42, .27), (.21 * s, .37, .34), (.085, .08, .07, .085), white, parent='body', k=.04)
        e = c.bone('ear_' + t, 'head', (.18 * s, 1.08, .02))
        c.cap((.17 * s, 1.04, .02), (.27 * s, 1.50, -.05), .095, .115, white, e, k=.05)
        c.decal((.225 * s, 1.30, -.02), (.10 * s, .10, 1), .066, .225, pink, e, .004, 12, turn=-12 * s)
    c.bone('tail', 'body', (0, .32, -.34))
    c.ell((0, .34, -.42), (.15, .14, .13), white, 'tail', k=.02)
    c.decal((0, .765, .45), (0, .15, 1), .050, .036, rose, 'head', .009, 9)
    smile(c, (0, .675, .45), .065, .45, .011, '#b5486f')
    for i in range(5):  # the flower
        a = TAU * i / 5
        c.ball((-.24 + math.cos(a) * .072, 1.10 + math.sin(a) * .072, .235), (.052, .052, .026), rose, 'head', 7, 3, turn=(-24, -18, 0))
    c.ball((-.245, 1.10, .262), (.040, .040, .026), sun, 'head', 7, 3)
    look(c, (.185, .85, .3), .092, .132, '#e0357a', blush=(.31, .71, .3))
    return c


def sheep():
    """A cloud on four chocolate legs, with a golden bell."""
    c = Creature('pet_sheep', tris=820, cell=.030, blend=.06, shade=.84, fit=.56)
    wool, low, face, choc, red, gold = '#ffffff', '#d3e6ff', '#ffc796', '#7a4630', '#ff2f55', '#ffc21f'
    c.bone('head', 'body', (0, .66, .26))
    for x, y, z, r in ((0, .56, -.12, .36), (.20, .62, .10, .24), (-.20, .62, .10, .24), (.22, .56, -.28, .25), (-.22, .56, -.28, .25), (0, .80, -.12, .25), (0, .72, -.38, .22)):
        c.ell((x, y, z), (r, r * .92, r), wool, 'body', k=.05)
    for s in (-1, 1):
        c.ell((.15 * s, .40, -.10), (.22, .17, .30), low, 'body', k=.05)
    c.ell((0, .78, .40), (.32, .30, .27), face, 'head', k=.03)
    c.ell((0, .69, .60), (.15, .10, .09), '#ffe0bf', 'head', k=.04)
    for x, y, z, r in ((0, 1.08, .34, .18), (.19, 1.01, .32, .15), (-.19, 1.01, .32, .15), (.29, .87, .28, .12), (-.29, .87, .28, .12)):
        c.ell((x, y, z), (r, r * .88, r), wool, 'head', k=.05)
    for s, t in ((-1, 'l'), (1, 'r')):
        e = c.bone('ear_' + t, 'head', (.30 * s, .80, .36))
        c.cap((.31 * s, .80, .36), (.47 * s, .66, .37), .07, .085, face, e, k=.03)
        c.decal((.42 * s, .70, .38), (.15 * s, .1, 1), .042, .062, '#ff8a8a', e, .004, 8, turn=48 * s)
    nostrils(c, .045, .725, .66, .017, '#b5603a')
    smile(c, (0, .650, .66), .060, .45, .011, '#a8502e')
    quad(c, .34, (.17, .18), (.14, -.32), (.10, .085, .08, .095), choc, toe=.04, high=('body', 'body'))
    c.bone('tail', 'body', (0, .60, -.52))
    c.ell((0, .61, -.60), (.12, .12, .11), wool, 'tail', k=.03)
    c.torus((0, .53, .26), .215, .034, red, 'body', turn=(62, 0, 0), k=.005)
    c.ball((0, .455, .475), (.075, .078, .070), gold, 'body', 9, 6)
    c.ball((0, .415, .535), (.022, .016, .012), '#7a4a10', 'body', 5, 3)
    look(c, (.145, .84, .55), .078, .112, '#3f6fe0', blush=(.225, .72, .5))
    return c


def turtle():
    """A little sea turtle that carries a starfish about."""
    c = Creature('pet_turtle', tris=800, cell=.030, blend=.07, shade=.76, fit=.56)
    shell, plate, rim, skin, belly, star_ = '#12b46a', '#5fe08c', '#ffd35a', '#a4e63c', '#fff0b0', '#ff7a1a'
    c.bone('shell', 'body', (0, .30, -.40))
    c.bone('head', 'body', (0, .44, .34))
    c.ell((0, .46, -.12), (.46, .40, .50), shell, 'shell', k=.02)
    c.cyl((0, .33, -.11), .49, .47, .055, .05, rim, 'shell', k=.02)
    c.ell((0, .27, -.10), (.40, .13, .44), belly, 'body', k=.03)
    c.cap((0, .38, .26), (0, .56, .46), .16, .18, skin, ('body', 'head'), k=.05)
    c.ell((0, .74, .54), (.36, .33, .32), skin, 'head', k=.07)
    c.ell((0, .66, .78), (.20, .13, .11), skin, 'head', k=.06)
    hexa = [(math.sin(TAU * i / 6), math.cos(TAU * i / 6)) for i in range(6)]
    c.decal((0, .46, -.12), (0, 1, -.06), .150, .150, plate, 'shell', .006, shape=hexa, dome=.010)
    for i in range(6):
        a = TAU * (i + .5) / 6
        if i != 1:
            c.decal((0, .46, -.12), (math.sin(a) * 1.05, .74, math.cos(a) * 1.05), .115, .110, plate, 'shell', .006, shape=hexa, dome=.008)
    a = TAU * 1.5 / 6
    c.decal((0, .46, -.12), (math.sin(a) * .95, .80, math.cos(a) * .95), .185, .185, star_, 'shell', .012, shape=star(5, .50, 12), dome=.040)
    quad(c, .30, (.31, .30), (.20, -.38), (.115, .10, .095, .115), skin, toe=.05, high=('body', 'body'))
    c.bone('tail', 'body', (0, .24, -.54))
    c.cap((0, .24, -.50), (0, .20, -.72), .08, .025, skin, 'tail', k=.05)
    nostrils(c, .045, .735, .86, .016, '#4f8a14')
    smile(c, (0, .630, .86), .105, .40, .014, '#3f7a16')
    look(c, (.165, .82, .75), .090, .130, '#11a86a', blush=(.27, .67, .72))
    return c


def robot():
    """A wind-up toy: a big glass face, a heart that is always on, and a key that never stops."""
    c = Creature('pet_robot', tris=680, cell=.030, blend=.03, shade=.80, fit=.54)
    white, blue, screen, light, red, steel = '#ffffff', '#14a8ff', '#1a2358', '#5ff7ff', '#ff3048', '#9fb4d8'
    c.bone('head', 'body', (0, .66, .0))
    c.box((0, .46, 0), (.25, .20, .20), .11, white, 'body', k=.02)
    c.cyl((0, .30, 0), .20, .23, .07, .05, blue, 'body', k=.02)
    c.cyl((0, .665, 0), .13, .13, .05, .03, steel, 'body', k=.01)
    c.box((0, .96, .02), (.42, .31, .34), .20, white, 'head', k=.02)
    c.box((0, .95, .30), (.335, .225, .10), .095, screen, 'head', k=.012)
    c.decal((0, .47, .12), (0, .05, 1), .085, .085, red, 'body', .008, shape=HEART, dome=.014)
    for s, t in ((-1, 'l'), (1, 'r')):
        c.cyl((.43 * s, .96, .02), .15, .13, .06, .04, blue, 'head', turn=(0, 0, -90 * s), k=.01)
        c.ball((.50 * s, .96, .02), (.035, .07, .07), '#ffd21f', 'head', 8, 5)
        leg(c, t, (.135 * s, .27, .0), (.145 * s, .17, .035), (.145 * s, .075, .02), (.085, .08, .08, .115), steel, paw=blue, toe=.10, k=.02)
        arm(c, t, (.28 * s, .56, .02), (.39 * s, .46, .06), (.38 * s, .35, .14), (.075, .07, .07, .105), steel, fist=blue, parent='body', k=.02)
    a = c.bone('tuft', 'head', (0, 1.25, .0))
    c.tube([(0, 1.24, 0), (0, 1.38, 0)], [.030, .022], steel, a, 6, open_=True)
    c.ball((0, 1.43, 0), .075, red, a, 9, 6)
    key(c, (0, .50, -.19), (0, 0, -1), .20, 'body')
    look(c, (.155, .98, .36), .080, .118, '#ffffff', to=(.05, 0, 1), ink=light)
    smile(c, (0, .835, .40), .080, .45, .015, light)
    return c


def parrot():
    """A scarlet macaw chick, all beak and feathers."""
    c = Creature('pet_parrot', tris=600, cell=.028, blend=.08, shade=.78, fit=.62)
    red, blue, sun, white, horn, grey = '#ff2b2b', '#1478ff', '#ffcc14', '#fffaf0', '#ffb52e', '#5a5f78'
    c.bone('head', 'body', (0, .56, .02))
    c.ell((0, .40, -.02), (.25, .30, .25), red, 'body')
    c.ell((0, .34, .10), (.18, .22, .17), '#ff7a3a', 'body', k=.02)
    c.ell((0, .78, .05), (.33, .30, .30), red, 'head', k=.09)
    for s in (-1, 1):
        c.ell((.14 * s, .78, .20), (.155, .175, .145), white, 'head', k=.015)
    c.tube([(0, .80, .32), (0, .80, .45), (0, .71, .53), (0, .60, .47)], [.105, .100, .062, .004], horn, 'head', 9, open_=True)
    c.bone('jaw', 'head', (0, .69, .32))
    c.tube([(0, .67, .30), (0, .645, .40), (0, .635, .455)], [.070, .052, .004], grey, 'jaw', 7, open_=True)
    for i, (dx, col) in enumerate(((-.9, sun), (0, blue), (.9, sun))):  # the crest
        c.plate([(-.030, 0), (.030, 0), (.052, .13), (0, .23 + (.05 if i == 1 else 0)), (-.052, .13)], .035, (dx * .07, 1.03, .02), (1, 0, 0), (dx * .42, 1, -.45), col, 'head')
    wings(c, (.20, .52, -.03), .66, .25, (sun, blue), 4, .035, lift=.10)
    c.bone('tail', 'body', (0, .24, -.20))
    for i, (dx, L, col) in enumerate(((-1, .36, sun), (1, .36, sun), (0, .50, blue))):
        c.plate([(-.042, 0), (.042, 0), (.062, L * .75), (0, L), (-.062, L * .75)], .035, (dx * .055, .26, -.19), (1, 0, 0), (dx * .22, -.24 - .1 * (dx == 0), -1), col, 'tail')
    for s, t in ((-1, 'l'), (1, 'r')):
        l = c.bone('leg_' + t, 'body', (.10 * s, .16, .02))
        c.tube([(.10 * s, .18, .02), (.10 * s, .05, .03)], [.050, .034], grey, l, 6, open_=True)
        for i in (-1, 0, 1):
            c.spike((.10 * s, .035, .02), (.10 * s + i * .055, .012, .135 - abs(i) * .02), .028, grey, l, 5)
    look(c, (.145, .80, .28), .078, .112, '#ff8a14', to=(.34, .03, 1), blush=(.235, .67, .2))
    return c


def dragon():
    """A hatchling that has just found out what its tail can do."""
    c = Creature('pet_dragon', tris=555, cell=.030, blend=.08, shade=.76, fit=.56)
    skin, belly, sun, wing, rib = '#ff5418', '#ffe48a', '#ffc21f', '#ffb01a', '#e02a14'
    c.bone('head', 'body', (0, .60, .04))
    c.bone('jaw', 'head', (0, .72, .28))
    c.ell((0, .40, -.02), (.28, .32, .27), skin, 'body')
    c.paint(belly, 'ell', (0, .36, .22), (.19, .26, .17), only=[skin])
    c.ell((0, .86, .08), (.37, .33, .33), skin, 'head', k=.09)
    c.ell((0, .77, .36), (.21, .125, .13), skin, 'head', k=.07)
    c.ell((0, .685, .31), (.15, .055, .13), belly, 'jaw', k=.015)
    for s, t in ((-1, 'l'), (1, 'r')):
        l = c.bone('leg_' + t, 'body', (.16 * s, .22, .02))
        c.cap((.16 * s, .22, .02), (.19 * s, .10, .04), .13, .10, skin, l, k=.05)
        c.ell((.19 * s, .075, .10), (.105, .075, .145), skin, l, k=.03)
        for i in (-1, 0, 1):
            c.spike((.19 * s + i * .055, .055, .215 - abs(i) * .015), (.19 * s + i * .060, .030, .285 - abs(i) * .02), .026, IVORY, l, 4)
        arm(c, t, (.23 * s, .50, .10), (.30 * s, .41, .19), (.23 * s, .37, .27), (.075, .07, .06, .075), skin, parent='body', k=.04)
        c.tube([(.17 * s, 1.12, .0), (.25 * s, 1.27, -.08), (.25 * s, 1.42, -.17)], [.070, .052, .005], '#fff3cc', 'head', 6, open_=True)
        c.spike((.33 * s, .90, .0), (.53 * s, .98, -.12), .075, sun, 'head', 5)
    nostrils(c, .065, .81, .46, .019, '#a82408')
    prev, pts = 'body', [(0, .24, -.22), (0, .13, -.46), (0, .17, -.70), (0, .34, -.88)]
    for i in range(3):
        prev = c.bone('tail%s' % ('' if i == 0 else i + 1), prev, pts[i])
    c.chain(pts, [.15, .10, .07, .045], skin, ['tail', 'tail2', 'tail3', 'tail3'], k=.06)
    flame(c, (0, .31, -.88), .32, .10, 'tail3', cols=('#ff3d12', '#ffd84a'), lean=(0, 0, -.06), n=6)
    for y, z, b in ((1.17, .06, 'head'), (1.10, -.15, 'head'), (.62, -.24, 'body'), (.42, -.28, 'body'), (.22, -.44, 'tail')):
        c.spike((0, y - .05, z), (0, y + .12, z - .12), .062, sun, b, 4)
    membrane(c, (.15, .58, -.17), .72, .40, wing, rib, 'body', .16)
    look(c, (.165, .92, .33), .088, .126, '#2fc24a', to=(.28, .04, 1), blush=(.275, .78, .28))
    return c


def firefly():
    """A beetle child of the night with its own lantern."""
    c = Creature('pet_firefly', tris=590, cell=.028, blend=.07, shade=.82, fit=.60)
    amber, night, light, core, wing = '#ff9a1c', '#4a3fc4', '#f4ff3a', '#ffffc8', '#c4f4ff'
    c.bone('head', 'body', (0, .56, .14))
    c.bone('tail', 'body', (0, .50, -.10))
    c.ell((0, .50, .02), (.22, .22, .22), night, 'body', k=.06)
    c.ell((0, .43, -.28), (.24, .23, .31), light, 'tail', k=.05)
    c.paint(core, 'ell', (0, .36, -.36), (.17, .16, .22), only=[light])
    for z in (-.20, -.36):
        c.torus((0, .44, z), .215 if z > -.3 else .20, .022, '#ffc414', 'tail', turn=(90, 0, 0), k=.004)
    c.ell((0, .74, .22), (.35, .31, .31), amber, 'head', k=.05)
    c.ell((0, .80, .10), (.36, .30, .25), night, 'head', k=.01)  # its hood
    for s, t in ((-1, 'l'), (1, 'r')):
        a = c.bone('ear_' + t, 'head', (.12 * s, 1.05, .16))
        c.tube([(.12 * s, 1.03, .16), (.19 * s, 1.18, .20), (.25 * s, 1.24, .30)], [.026, .021, .018], night, a, 6)
        c.ball((.255 * s, 1.25, .32), .062, light, a, 9, 6)
        w = c.bone('wing_' + t, 'body', (.10 * s, .68, -.04))
        outline = [(0, 0), (.12, .10), (.32, .16), (.52, .13), (.62, .02), (.54, -.10), (.34, -.14), (.13, -.08)]
        c.plate(outline, .025, (.10 * s, .68, -.05), (s, .42, -.30), (0, .1, 1), wing, w, bend=.04)
        c.plate([(p[0] * .66, p[1] * .75) for p in outline], .025, (.10 * s, .64, -.14), (s, .16, -.62), (0, .1, 1), '#f0fdff', w)
        for i, z in enumerate((.12, -.02)):
            q = c.bone('leg_%s%s' % ('fm'[i], t), 'body', (.12 * s, .36, z))
            c.tube([(.12 * s, .37, z), (.18 * s, .27, z + .03), (.15 * s, .18, z + .01)], [.032, .030, .034], night, q, 6)
    look(c, (.165, .77, .45), .092, .134, '#ff7a14', to=(.30, .04, 1), blush=(.265, .62, .4))
    smile(c, (0, .600, .5), .070, .45, .013, '#8a3a10')
    return c


PETS = [robot, parrot, turtle, sheep, firefly, dragon, bunny]
