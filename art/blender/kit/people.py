"""The people of the village, sculpted on the explorer's own joints (sculpt.py for the shapes, sculpt_people.py for the file).

Pepper cooks, Sprout gardens, Barley farms. Each is the explorer's set of six parts with the pivots of hero_spec.py, so the
walk, the work poses, hats, clothes and weapons fit them as they fit the explorer. What makes them somebody is drawn here:
the face, the hair, the clothes and what they wear on the head. Each has three faces, and the talk bar picks one.

A person is {part: Creature}. `head-leaf` is everything a hat of the player's would hide (the explorer's sprout has that
name too); the hair under it stays inside the explorer's hair (0.62 m round the head's centre), so every hat still sits.
Axes are the game's: x to the person's left, y up, z ahead, metres, feet at y = 0. Every design is original."""
import math
from sculpt import Creature, A, TAU, unit

PIVOTS = {'body': (0, .85, 0), 'head': (0, 1.12, 0), 'arm-left': (-.37, 1.08, -.02), 'arm-right': (.37, 1.08, -.02),
          'leg-left': (-.18, .52, 0), 'leg-right': (.18, .52, 0), 'hand-left': (-.37, .72, .05), 'hand-right': (.37, .72, .05)}
MOODS = ('calm', 'worry', 'joy')
INK = '#2a1a2e'


def part(name, tris, cell=.026, blend=.05, shade=.80):
    c = Creature(name, tris=tris, cell=cell, blend=blend, shade=shade, tint=(.95, .76, .80))
    for spare in 'abc':  # sculpt.py writes four bones a corner; a rigid part needs only the first
        c.bone(spare, 'body', (0, 0, 0))
    return c


def strip(c, on, pts, radii, colour, lift=.012):
    """A drawn line on the face `on`: flat, so the ink outline does not go round it. `pts` are (x, y), met from the front."""
    V, n = [], len(pts)
    for i, (x, y) in enumerate(pts):
        a, b = pts[max(0, i - 1)], pts[min(n - 1, i + 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        L = math.hypot(dx, dy) or 1
        for d in (-1, 1):
            V.append(on.hit((x - dy / L * radii[i] * d, y + dx / L * radii[i] * d, .3), (0, 0, 1), .5) + A(0, 0, lift))
    F = [f for i in range(n - 1) for f in ((2 * i, 2 * i + 2, 2 * i + 3), (2 * i, 2 * i + 3, 2 * i + 1))]
    c.mesh(V, F, colour, normals=[A(0, .25, .97)] * len(V))


def shape(c, on, outline, colour, lift=.010):
    """A filled flat shape on the face: an open mouth, a tongue."""
    mid = A(sum(p[0] for p in outline) / len(outline), sum(p[1] for p in outline) / len(outline))
    V = [on.hit((x, y, .3), (0, 0, 1), .5) + A(0, 0, lift) for x, y in [tuple(mid)] + list(outline)]
    n = len(outline)
    c.mesh(V, [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)], colour, normals=[A(0, .25, .97)] * len(V))


def arc(w, y, up, n=8):
    return [((i / n * 2 - 1) * w, y + up * w * (i / n * 2 - 1) ** 2) for i in range(n + 1)]


def eye(c, on, s, x, y, w, h, iris, lid=0.0, skin=None, glad=False, lash=False):
    """One eye, flat on the face: dark, a coloured iris, two lights. `lid`: how far a sleepy lid covers it. `glad`: shut in a laugh."""
    if glad:
        strip(c, on, [(s * x + dx * w * 1.15, y - h * .1 + h * .62 * (1 - dx * dx)) for dx in (-1, -.66, -.33, 0, .33, .66, 1)], [.006, .014, .017, .018, .017, .014, .006], INK, .016)
        return
    to = unit((.20 * s, .02, 1))
    at = on.hit((s * x, y, .3), (0, 0, 1), .5)
    c2 = c  # decals are laid on `on`, kept in `c`

    def put(mid, ew, eh, colour, lift, n):
        keep, on.solid = on.solid, []
        on.decal(mid, to, ew, eh, colour, 'body', lift, n)
        for m in on.solid:
            c2._col(m['c'])
            c2.solid.append(m)
        on.solid = keep
    put(at, w, h, INK, .010, 14)
    put(at - A(0, h * .22, 0), w * .74, h * .66, iris, .016, 11)
    put(at - A(0, h * .02, 0), w * .42, h * .44, INK, .021, 9)
    put(at + A(-w * .28, h * .40, 0), w * .34, h * .28, '#ffffff', .027, 8)
    put(at + A(w * .34, -h * .44, 0), w * .17, h * .14, '#ffffff', .027, 6)
    if lid:
        edge = y + h * (1 - 2 * lid)
        top = [(s * x + math.cos(math.pi * i / 8) * w * 1.12, edge + math.sin(math.pi * i / 8) * (y + h * 1.10 - edge)) for i in range(9)]
        shape(c, on, top, skin, .034)
        strip(c, on, [(s * x + dx * w * 1.12, edge + .020 * (1 - dx * dx) - .010) for dx in (-1, -.5, 0, .5, 1)], [.006, .011, .012, .011, .006], INK, .038)
    if lash:
        for k, (dx, dy) in enumerate(((.95, .62), (1.12, .30))):
            strip(c, on, [(s * (x + w * dx * .82), y + h * dy * .9), (s * (x + w * (dx + .42)), y + h * (dy + .24))], [.012, .004], INK, .014)


def face(on, mood, iris, brow, lip, skin, x=.215, y=1.565, w=.082, h=.118, lid=0.0, lash=False, gap=False, brow_up=0.0, grin=1.0):
    """The three faces. Returns a Creature that holds only the flat drawing on the head `on`."""
    c = part('mood-' + mood, 0)
    for s in (-1, 1):
        eye(c, on, s, x, y, w, h * (1.07 if mood == 'worry' else 1), iris, lid * (.5 if mood == 'worry' else 1), skin, mood == 'joy', lash)
        by = y + h * ((1.42 if mood == 'joy' else 1.34) + brow_up)
        tip = {'calm': (.0, .0), 'worry': (.045, -.030), 'joy': (.012, .0)}[mood]  # inner end, outer end
        strip(c, on, [(s * (x + dx * w * 1.05), by + (tip[0] if dx < 0 else tip[1]) * abs(dx) + .020 * (1 - dx * dx)) for dx in (-1, -.5, 0, .5, 1)], [.009, .017, .019, .016, .007], brow, .014)
    my = 1.385
    if mood == 'calm':
        strip(c, on, arc(.072 * grin, my - .012, .42), [.004, .010, .012, .012, .012, .012, .012, .010, .004], lip)
    elif mood == 'worry':
        strip(c, on, [(dx * .062, my - .006 + .012 * math.sin(dx * 5.2)) for dx in (-1, -.7, -.35, 0, .35, .7, 1)], [.005, .011, .012, .012, .012, .011, .005], lip)
    else:
        top = [(dx * .100, my + .012 * dx * dx) for dx in (-1, -.5, 0, .5, 1)]
        low = [(math.cos(math.pi * i / 8) * .100, my + .012 - math.sin(math.pi * i / 8) * .098) for i in range(1, 8)]
        shape(c, on, top + low, '#8a1f36', .010)
        shape(c, on, [(math.cos(TAU * i / 10) * .052, my - .058 + math.sin(TAU * i / 10) * .026) for i in range(10)], '#ff6f86', .016)
        shape(c, on, [(-.070, my + .004), (.070, my + .004), (.060, my - .020), (-.060, my - .020)], '#ffffff', .016)
        if gap:
            shape(c, on, [(-.012, my + .006), (.012, my + .006), (.012, my - .024), (-.012, my - .024)], '#8a1f36', .020)
    return c


def skull(name, skin, hair, blush, tris=780, cell=.028, face_at=(0, 1.475, .42), face_r=(.475, .30, .36), cheeks=.0):
    """A head: a soft round face let into a cap of hair. Locks in another tone of hair are added by the caller, over the face."""
    c = part(name, tris, cell, .06, .84)
    c.ell((0, 1.56, .0), (.565, .475, .535), skin)
    for s in (-1, 1):
        c.ell((.26 * s, 1.42, .30), (.21 + cheeks, .17 + cheeks, .19), skin, k=.12)
    c.ell((0, 1.65, -.055), (.600, .490, .560), hair, k=.02)
    c.paint(skin, 'ell', face_at, face_r, only=(hair,))
    for s in (-1, 1):
        c.decal((.345 * s, 1.425, .3), (.42 * s, 0, 1), .082, .050, blush, 'body', .007, 12)
    c.decal((0, 1.455, .4), (0, .1, 1), .034, .022, blush, 'body', .008, 9)
    return c


def lock(c, pts, radii, hair, k=.025):
    for i in range(len(pts) - 1):
        c.cap(pts[i], pts[i + 1], radii[i], radii[i + 1], hair, k=k)


def limbs(out, skin, sleeve, cuff, leg, shoe, sock=None, arm_r=.118, leg_r=.108, shoe_r=.17, glove=None, half=False):
    """Arms with a soft sleeve, a cuff and a hand with a thumb; legs with shoes."""
    for s, tag in ((-1, 'left'), (1, 'right')):
        a = part('arm-' + tag, 190, .022, .03)
        x = .37 * s
        a.cap((x, 1.06, -.02), (x + .006 * s, .93 if half else .86, .0), arm_r, arm_r * .96, sleeve)
        if half:
            a.cap((x, .92, .0), (x + .006 * s, .84, .01), arm_r * .70, arm_r * .66, skin, k=.01)
        a.torus((x + .005 * s, .905 if half else .835, .0), arm_r * .84, .030, cuff, k=.01)
        a.ell((x + .008 * s, .755, .022), (.110, .112, .110), glove or skin, k=.02)
        a.ell((x - .070 * s, .778, .075), (.045, .055, .045), glove or skin, k=.03)
        out['arm-' + tag] = a
        g = part('leg-' + tag, 170, .022, .03)
        x = .18 * s
        g.cap((x, .52, 0), (x, .30, 0), leg_r, leg_r * .92, leg)
        if sock:
            g.torus((x, .30, 0), leg_r * .78, .034, sock, k=.01)
        g.ell((x, .145, .055), (shoe_r * .80, .135, shoe_r * 1.12), shoe, k=.03)
        g.box((x, .035, .055), (shoe_r * .80, .035, shoe_r * 1.12), .03, '#5a2f22', k=.0)
        out['leg-' + tag] = g


def pepper():
    """The cook: round, warm and worried. A red dress, a big apron, and a soft white hat as tall as her temper."""
    skin, hair, tone, red, white = '#f6bd8f', '#3a1f4a', '#4b2a60', '#f0352b', '#fffaf0'
    out = {}
    h = skull('head', skin, hair, '#ff7f7a', cheeks=.022)
    for s in (-1, 1):  # a middle parting, tucked behind the ears, and a low bun
        lock(h, [(.02 * s, 1.995, .30), (.22 * s, 1.905, .44), (.42 * s, 1.70, .36), (.52 * s, 1.50, .16)], [.050, .085, .085, .055], tone)
        h.ball((.565 * s, 1.40, .10), .046, '#ffc928', 'body', 8, 6)
    h.ell((0, 1.38, -.53), (.20, .18, .16), tone, k=.04)
    h.torus((0, 1.40, -.42), .13, .035, red, turn=(72, 0, 0), k=.01)
    out['head'] = h
    for m in MOODS:
        out['mood-' + m] = face(h, m, '#b4561f', tone, '#a8323a', skin, lash=True)
    t = part('head-leaf', 560, .032, .07, .86)  # the hat: a red band, a puff that leans
    t.cyl((0, 1.99, -.05), .47, .49, .085, .03, red, k=.0)
    t.torus((0, 2.075, -.05), .47, .034, '#ffd23a', k=.01)
    t.ell((0, 2.27, -.06), (.55, .21, .52), white, k=.03)
    for i in range(6):
        a = TAU * i / 6 + .3
        t.ell((math.cos(a) * .36, 2.30 + .05 * math.sin(a * 2), -.06 + math.sin(a) * .33), (.25, .20, .25), white, k=.05)
    t.ell((.10, 2.44, -.08), (.34, .18, .32), white, k=.08)
    out['head-leaf'] = t
    b = part('body', 620, .026, .05)
    b.ell((0, .80, 0), (.395, .33, .345), red)
    b.cyl((0, .635, 0), .455, .375, .125, .05, red, k=.06)
    b.ell((0, 1.04, 0), (.315, .17, .25), red, k=.08)
    b.cyl((0, .655, .035), .445, .375, .135, .05, white, k=.0)
    b.paint(red, 'box', (0, .66, -.36), (.60, .30, .30), only=(white,))
    b.box((0, .93, .19), (.20, .145, .12), .05, white, k=.02)
    b.torus((0, .775, .0), .385, .030, '#ffd23a', k=.01)
    b.torus((0, 1.125, .02), .205, .052, '#22a84f', k=.01)  # a green neckerchief
    b.ell((.04, 1.06, .245), (.062, .075, .045), '#22a84f', k=.01)
    b.box((.0, .665, .405), (.125, .070, .045), .03, '#ffe3b0', k=.0)  # the pocket, and the carrot she counted
    b.cap((.03, .76, .435), (.045, .69, .425), .034, .026, '#ff8a1f', k=.0)
    for i, a in enumerate((-.5, 0, .5)):
        b.ball((.03 + a * .05, .80, .438), (.014, .040, .012), '#2bb24c', 'body', 5, 4, turn=(0, 0, -a * 50))
    for s in (-1, 1):  # the bow behind
        b.ell((.125 * s, .80, -.38), (.115, .080, .050), white, turn=(0, 0, 24 * s), k=.01)
        b.cap((.05 * s, .76, -.38), (.10 * s, .60, -.43), .036, .046, white, k=.01)
    out['body'] = b
    limbs(out, skin, red, white, '#fff0dc', '#8a2f2a', half=True)
    return out


def sprout():
    """The gardener: small, freckled and proud of everything. Carrot hair with two leaves that really grow there."""
    skin, hair, tone, teal, sun = '#ffcf9f', '#ff7a14', '#ff9228', '#0f9fb0', '#ffd02e'
    out = {}
    h = skull('head', skin, hair, '#ff8f7a')
    for x, y, d in ((-.36, 1.765, .36), (-.14, 1.765, .50), (.10, 1.775, .50), (.34, 1.765, .38)):  # a ragged fringe
        lock(h, [(x * .65, 2.03, .22), (x, 1.90, d - .04), (x * 1.06, y, d)], [.115, .115, .042], tone)
    for s in (-1, 1):  # tufts that will not lie down
        lock(h, [(.46 * s, 1.68, .02), (.60 * s, 1.52, .08), (.68 * s, 1.47, .12)], [.15, .105, .030], tone)
        lock(h, [(.40 * s, 1.55, -.28), (.54 * s, 1.36, -.30), (.62 * s, 1.30, -.30)], [.16, .11, .030], hair)
    lock(h, [(0, 1.60, -.42), (0, 1.36, -.54), (0, 1.28, -.60)], [.18, .12, .035], hair)
    for s in (-1, 1):
        for dx, dy in ((.0, .0), (.055, .030), (-.048, .034)):
            h.decal((.335 * s + dx, 1.462 + dy, .3), (.40 * s, 0, 1), .013, .012, '#d9773f', 'body', .012, 6)
    out['head'] = h
    for m in MOODS:
        out['mood-' + m] = face(h, m, '#12a06a', '#d4560a', '#a8453a', skin, x=.205, w=.090, h=.126, gap=True)
    t = part('head-leaf', 190, .022, .02, .86)
    t.cap((0, 2.08, -.02), (0, 2.24, -.03), .046, .036, '#3aa83a')
    leaf = [(0, 0), (.16, .13), (.20, .30), (.12, .46), (0, .56), (-.12, .46), (-.20, .30), (-.16, .13)]
    for s, c in ((-1, '#35c24a'), (1, '#5fdc4a')):
        t.plate([(x * .92, y * .92) for x, y in leaf], .050, (.01 * s, 2.20, -.03), (-.30 * s, .30, -1), (.80 * s, .62, .10), c, bend=.05, belly=.03)
    out['head-leaf'] = t
    b = part('body', 560, .026, .05)
    b.ell((0, 1.00, 0), (.315, .20, .250), sun)
    b.ell((0, .76, 0), (.365, .255, .320), teal, k=.02)
    b.cyl((0, .635, 0), .385, .355, .105, .05, teal, k=.05)
    b.box((0, .935, .205), (.170, .120, .075), .04, teal, k=.02)
    for s in (-1, 1):
        b.paint(teal, 'cap', (.145 * s, 1.02, .24), (.205 * s, 1.20, -.05), .046, .046, only=(sun,))
        b.paint(teal, 'cap', (.205 * s, 1.20, -.05), (.10 * s, .90, -.34), .046, .046, only=(sun,))
        b.ball((.130 * s, 1.005, .285), (.034, .034, .016), '#ffffff', 'body', 8, 4)
    b.torus((0, 1.150, .02), .200, .046, '#ff9a1f', k=.01)
    b.box((0, .905, .290), (.085, .055, .025), .02, '#0b7f92', k=.0)
    b.cap((.035, .945, .298), (.035, 1.02, .300), .014, .014, '#a8622c', k=.0)  # a trowel in the pocket
    b.ell((.035, 1.055, .300), (.032, .042, .012), '#cfe3f0', k=.0)
    b.decal((-.20, .68, .2), (-.45, 0, 1), .075, .070, '#ffb01f', 'body', .010, 4, turn=45)  # a patch
    out['body'] = b
    limbs(out, skin, sun, '#ff9a1f', teal, '#c2452a', sock='#0b7f92', arm_r=.110, leg_r=.116, glove='#fff0d6')
    return out


def barley():
    """The farmer: tall, broad and never in a hurry. Two thick braids, half-shut eyes, a hat as wide as a cartwheel."""
    skin, hair, tone, blue, shirt = '#eaa873', '#f2b21c', '#ffc93a', '#2c62d8', '#ff5a3c'
    out = {}
    h = skull('head', skin, hair, '#f2806a', face_r=(.49, .33, .36))
    for s in (-1, 1):
        lock(h, [(-.05 + .05 * s, 2.02, .26), (.20 * s, 1.90, .46), (.40 * s, 1.765, .42), (.52 * s, 1.62, .20)], [.06, .095, .085, .05], tone)
        for i in range(4):  # the braids, in front of the shoulders
            h.ell((.545 * s - .012 * i * s, 1.43 - .125 * i, .135 + .045 * i), (.105 - .008 * i, .088, .100 - .008 * i), tone if i % 2 else hair, k=.018)
        h.torus((.508 * s, .975, .290), .050, .024, '#ff4f96', k=.0)
        h.ell((.505 * s, .915, .300), (.058, .065, .055), hair, k=.01)
    out['head'] = h
    for m in MOODS:
        out['mood-' + m] = face(h, m, '#2f7ae0', '#c98710', '#a04434', skin, lid=.30, brow_up=.16, grin=1.25)
    t = part('head-leaf', 620, .034, .05, .84)
    t.ell((0, 2.08, -.06), (.47, .235, .45), '#ffcf3f')
    t.cyl((0, 1.955, -.06), .93, .86, .034, .03, '#ffc21f', k=.05)
    t.torus((0, 2.015, -.06), .475, .046, '#e8303f', k=.0, sy=1.25)
    for a, y in ((-26, .0), (8, .05)):  # two ears of barley behind the band
        t.cap((.40, 2.03, .16), (.40 + .20 * math.cos(math.radians(50 - a)), 2.03 + .24 * math.sin(math.radians(50 - a)), .12 + y), .014, .012, '#a9c832', k=.0)
        t.ell((.40 + .29 * math.cos(math.radians(50 - a)), 2.03 + .35 * math.sin(math.radians(50 - a)), .12 + y), (.040, .125, .036), '#fff0a0', turn=(0, 0, -40 - a), k=.0)
    out['head-leaf'] = t
    b = part('body', 600, .026, .05)
    b.ell((0, .99, 0), (.365, .215, .270), shirt)
    b.ell((0, .76, 0), (.385, .265, .325), blue, k=.02)
    b.cyl((0, .635, 0), .400, .375, .110, .05, blue, k=.05)
    b.box((0, .945, .215), (.195, .135, .080), .04, blue, k=.02)
    for s in (-1, 1):
        b.paint(blue, 'cap', (.165 * s, 1.03, .24), (.235 * s, 1.20, -.05), .052, .052, only=(shirt,))
        b.paint(blue, 'cap', (.235 * s, 1.20, -.05), (.11 * s, .90, -.34), .052, .052, only=(shirt,))
        b.ball((.150 * s, 1.025, .300), (.038, .038, .018), '#ffd23a', 'body', 8, 4)
    b.torus((0, 1.150, .02), .215, .050, '#ffffff', k=.01)
    b.box((0, .925, .300), (.095, .060, .022), .02, '#1f48ab', k=.0)
    b.paint('#8a4a22', 'box', (0, .745, 0), (.60, .030, .60), only=(blue,))
    b.ball((0, .745, .345), (.050, .042, .018), '#ffd23a', 'body', 4, 4)
    out['body'] = b
    limbs(out, skin, shirt, '#ffffff', blue, '#8a4a22', sock='#1f48ab', arm_r=.126, leg_r=.118, shoe_r=.185)
    return out


# ---------------------------------------------------------------- the explorer's four heads
# art/put-hero-heads.mjs puts them on the explorer's body files at every height. The hair is this one brown and lighter or
# darker steps of it, nothing else on the head has its hue: friend-view.ts recolourHair finds it by that.
HAIR, LIGHT = '#7C4527', '#91522f'
SKIN, BLUSH, LIP = '#f9cfa2', '#ff8f7f', '#a8453a'


def finish(head, iris, **how):
    return {'head': head, 'face': face(head, 'calm', iris, '#5f3119', LIP, SKIN, **how)}


def boy():
    """A crop that was combed once, this morning: everything falls to his left, and the crown stands up."""
    h = skull('head', SKIN, HAIR, BLUSH, tris=900)
    for a, b, c, r in (((.20, 2.04, .20), (.02, 1.93, .46), (-.16, 1.775, .50), .12), ((.10, 2.06, .14), (-.16, 1.93, .42), (-.36, 1.765, .38), .12),
                       ((.24, 2.02, .20), (.22, 1.90, .46), (.10, 1.80, .52), .10), ((.28, 2.00, .16), (.40, 1.86, .36), (.42, 1.72, .33), .10)):
        lock(h, [a, b, c], [r, r * .92, .034], LIGHT)
    for s in (-1, 1):
        lock(h, [(.47 * s, 1.72, .04), (.575 * s, 1.55, .14), (.575 * s, 1.42, .19)], [.14, .090, .026], HAIR)
        lock(h, [(.38 * s, 1.60, -.30), (.50 * s, 1.38, -.34), (.57 * s, 1.27, -.36)], [.16, .11, .030], HAIR)
    lock(h, [(0, 1.62, -.44), (.03, 1.36, -.55), (.07, 1.24, -.60)], [.18, .12, .032], HAIR)
    lock(h, [(-.06, 2.02, -.20), (-.14, 2.14, -.33), (-.10, 2.20, -.42)], [.14, .080, .022], LIGHT)
    lock(h, [(.12, 2.00, -.24), (.22, 2.09, -.38), (.31, 2.10, -.46)], [.13, .075, .022], LIGHT)
    return finish(h, '#18a266', x=.205, w=.088, h=.126, gap=True)


def girl():
    """Two bunches with red ribbons that swing when she runs, and a full round fringe."""
    h = skull('head', SKIN, HAIR, BLUSH, tris=820)
    for x, y, d in ((-.33, 1.775, .40), (-.115, 1.750, .51), (.115, 1.750, .51), (.33, 1.775, .40)):
        lock(h, [(x * .5, 2.05, .18), (x * .95, 1.92, d - .03), (x, y, d)], [.12, .115, .052], LIGHT)
    for s in (-1, 1):
        lock(h, [(.47 * s, 1.74, .10), (.545 * s, 1.58, .20), (.53 * s, 1.44, .24)], [.10, .062, .022], LIGHT)  # the wisp before the ear
        h.ell((.625 * s, 1.52, -.10), (.055, .085, .085), '#ff3f5f', k=.0)
        for dy, t in ((.07, 28), (-.07, -28)):  # the bow
            h.ell((.655 * s, 1.52 + dy, -.02), (.030, .070, .085), '#ff3f5f', turn=(t, 0, 0), k=.01)
        lock(h, [(.64 * s, 1.49, -.11), (.735 * s, 1.34, -.10), (.745 * s, 1.17, -.06), (.70 * s, 1.05, -.02)], [.085, .125, .105, .026], HAIR)
    return finish(h, '#8a48e0', x=.210, w=.092, h=.130, lash=True)


def man():
    """Swept back from the brow, short at the sides, with a beard no longer than a weekend."""
    h = skull('head', SKIN, HAIR, '#f58f78', tris=860, face_r=(.480, .335, .37))
    for x, lean, up in ((-.34, -.10, .0), (-.16, -.07, .035), (.03, -.02, .050), (.22, .05, .030), (.37, .09, -.01)):  # one wave, combed back to his right
        lock(h, [(x, 1.875, .435 - abs(x) * .35), (x + lean * .6, 2.02 + up, .30), (x * .95 + lean, 2.065 + up, .04), (x * .8, 1.99, -.26)], [.050, .105, .120, .06], LIGHT, k=.075)
    for s in (-1, 1):
        lock(h, [(.505 * s, 1.74, .12), (.530 * s, 1.58, .17), (.515 * s, 1.46, .20)], [.080, .052, .024], HAIR)  # sideburns
        strip_ = [(.235 * s, 1.262), (.150 * s, 1.226), (.060 * s, 1.214)]
        for a, b in zip(strip_, strip_[1:]):
            h.paint('#e9b488', 'cap', (a[0], a[1], .40), (b[0], b[1], .44), .052, .052, only=(SKIN,))
    return finish(h, '#2c7fe6', x=.205, y=1.575, w=.074, h=.100, brow_up=.06, grin=1.15)


def woman():
    """Long hair over one shoulder, a side fringe, and a flower she picked on the way."""
    h = skull('head', SKIN, HAIR, BLUSH, tris=860)
    lock(h, [(.20, 2.05, .18), (.02, 1.96, .43), (-.22, 1.86, .45), (-.43, 1.70, .33), (-.545, 1.50, .17)], [.10, .115, .105, .085, .04], LIGHT)
    lock(h, [(.22, 2.04, .18), (.38, 1.90, .36), (.50, 1.70, .26), (.56, 1.48, .14)], [.09, .100, .085, .04], LIGHT)
    for s, low in ((-1, 1.02), (1, 1.10)):
        lock(h, [(.50 * s, 1.62, -.06), (.575 * s, 1.38, .02), (.545 * s, 1.18, .12), (.48 * s, low, .17)], [.14, .125, .100, .030], HAIR)
    for x, low in ((-.28, 1.00), (0, .96), (.28, 1.00)):
        lock(h, [(x, 1.58, -.42), (x * 1.15, 1.30, -.51), (x * 1.05, low, -.47)], [.17, .150, .050], HAIR)
    for i in range(5):
        a = TAU * i / 5 + .3
        h.ell((.505, 1.80 + .062 * math.sin(a), .30 + .062 * math.cos(a)), (.030, .044, .044), '#ff6fa8', k=.0)
    h.ell((.535, 1.80, .30), (.026, .032, .032), '#ffd23a', k=.0)
    return finish(h, '#0fa3a8', x=.208, w=.084, h=.116, lash=True)


HEADS = {'boy': boy, 'girl': girl, 'man': man, 'woman': woman}
PEOPLE = {'pepper': pepper, 'sprout': sprout, 'clover': barley}  # the ids of src/friends-state.ts
