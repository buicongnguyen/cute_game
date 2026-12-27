"""Soft sculpting for creatures: one smooth skinned body from a short list of blended volumes.

A creature is a list of volumes (ellipsoids, tapered capsules, boxes) that melt into each other, each with a colour and
a bone. The tool walks a grid through the blended distance field, takes its surface, simplifies it (Blender's decimate),
puts every corner back on the true surface and reads from the field, per corner: the normal, how much light reaches it
(baked shade), and which bones pull it. Colour borders are cut into the triangles, so they are crisp at any distance.
Eyes, brows, teeth, claws and wings are small shapes laid on that surface.

Axes are the game's: x to the creature's left hand side of the picture (+x is "r"), y up, z ahead, metres, feet at y = 0.
Used by sculpt_creatures.py; see CONTRACT.md "Creatures".
"""
import json
import math
import struct
import numpy as np

TAU = math.tau


def hexrgb(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])


def A(*v):
    return np.array(v, float)


def unit(v):
    v = np.asarray(v, float)
    return v / max(1e-9, np.linalg.norm(v))


def rot(rx=0.0, ry=0.0, rz=0.0):
    """Degrees, turned about x, then y, then z."""
    a, b, c = (math.radians(d) for d in (rx, ry, rz))
    X = np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]])
    Y = np.array([[math.cos(b), 0, math.sin(b)], [0, 1, 0], [-math.sin(b), 0, math.cos(b)]])
    Z = np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]])
    return Z @ Y @ X


def smin(a, b, k):
    if k <= 0:
        return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * h * k / 6


class Vol:
    """One volume: dist(P) and a box that holds it."""

    def __init__(s, kind, data, colour, bones, k, cut=False):
        s.kind, s.data, s.colour, s.bones, s.k, s.cut = kind, data, colour, bones, k, cut

    def dist(s, P):
        if s.kind == 'ell':
            c, r, R = s.data
            q = (P - c) @ R  # into the volume's own axes (R's columns)
            k0 = np.linalg.norm(q / r, axis=-1)
            k1 = np.linalg.norm(q / (r * r), axis=-1)
            return np.where(k0 < 1e-6, -r.min(), k0 * (k0 - 1) / np.maximum(k1, 1e-9))
        if s.kind == 'cap':
            a, b, ra, rb = s.data
            ba = b - a
            h = np.clip(((P - a) @ ba) / max(1e-9, ba @ ba), 0, 1)
            return np.linalg.norm(P - a - h[..., None] * ba, axis=-1) - (ra + (rb - ra) * h)
        if s.kind == 'box':
            c, half, r, R = s.data
            q = np.abs((P - c) @ R) - (half - r)
            return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
        if s.kind == 'cyl':
            c, rb, rt, h, r, R = s.data
            q = (P - c) @ R
            t = np.clip(q[..., 1] / h * .5 + .5, 0, 1)
            dx = (np.hypot(q[..., 0], q[..., 2]) - (rb + (rt - rb) * t) + r) * math.cos(math.atan2(abs(rb - rt), 2 * h))
            dy = np.abs(q[..., 1]) - (h - r)
            return np.hypot(np.maximum(dx, 0), np.maximum(dy, 0)) + np.minimum(np.maximum(dx, dy), 0) - r
        if s.kind == 'tor':
            c, R0, r0, R, sy = s.data
            q = (P - c) @ R
            return np.hypot(np.hypot(q[..., 0], q[..., 2]) - R0, q[..., 1] / sy) - r0
        raise ValueError(s.kind)

    def share(s, P):
        """0..1 along a capsule (for a volume shared by two bones)."""
        a, b = s.data[0], s.data[1]
        ba = b - a
        return np.clip(((P - a) @ ba) / max(1e-9, ba @ ba), 0, 1)

    def box(s):
        if s.kind == 'ell':
            c, r, R = s.data
            e = np.sqrt(((R * r) ** 2).sum(1))
            return c - e, c + e
        if s.kind == 'cap':
            a, b, ra, rb = s.data
            return np.minimum(a - ra, b - rb), np.maximum(a + ra, b + rb)
        if s.kind == 'box':
            c, half, r, R = s.data
            e = np.abs(R) @ half
            return c - e, c + e
        if s.kind == 'cyl':
            c, rb, rt, h, r, R = s.data
            e = np.abs(R) @ A(max(rb, rt), h, max(rb, rt))
            return c - e, c + e
        c, R0, r0, R, sy = s.data
        e = np.full(3, R0 + r0 * max(1, sy))
        return c - e, c + e


class Creature:
    def __init__(s, cid, tris=1300, cell=.03, blend=.09, shade=.66, tint=(.93, .72, .80), **info):
        s.id, s.tris, s.cell, s.blend, s.shade, s.tint, s.info = cid, tris, cell, blend, shade, np.array(tint), info
        s.names, s.parents, s.pivots = [], [], []
        s.vols, s.paints, s.solid = [], [], []
        s.colours = {}
        s.bone('body', None, (0, 0, 0))

    # ------------------------------------------------------------ bones
    def bone(s, name, parent, at):
        s.names.append(name)
        s.parents.append(-1 if parent is None else s.names.index(parent))
        s.pivots.append(A(*at))
        return name

    def b(s, name):
        return s.names.index(name)

    # ------------------------------------------------------------ volumes
    def _col(s, c):
        s.colours.setdefault(c, hexrgb(c))
        return c

    def add(s, kind, data, colour, bone, k, cut):
        bones = (bone,) if isinstance(bone, str) else tuple(bone)
        s.vols.append(Vol(kind, data, s._col(colour), tuple(s.b(n) for n in bones), s.blend if k is None else k, cut))
        return s

    def ell(s, c, r, colour, bone='body', turn=(0, 0, 0), k=None, cut=False):
        r = A(r, r, r) if np.isscalar(r) else A(*r)
        return s.add('ell', (A(*c), r, rot(*turn)), colour, bone, k, cut)

    def carve(s, kind, data, colour, k=.02):
        """Takes a volume out of the body; the wall it leaves is `colour`."""
        data = (A(*data[0]), A(*data[1]), rot(*data[2])) if kind == 'ell' else (A(*data[0]), A(*data[1]), .02, rot(*data[2]))
        s.vols.append(Vol(kind, data, s._col(colour), (0,), k, True))
        return s

    def cap(s, a, b, ra, rb, colour, bone='body', k=None, cut=False):
        return s.add('cap', (A(*a), A(*b), ra, rb), colour, bone, k, cut)

    def box(s, c, half, r, colour, bone='body', turn=(0, 0, 0), k=None, cut=False):
        return s.add('box', (A(*c), A(*half), r, rot(*turn)), colour, bone, k, cut)

    def cyl(s, c, rb, rt, h, r, colour, bone='body', turn=(0, 0, 0), k=None):
        """A drum or cone with soft edges: radius below and above, half its height, and the edge's rounding."""
        return s.add('cyl', (A(*c), rb, rt, h, r, rot(*turn)), colour, bone, k, False)

    def torus(s, c, R0, r0, colour, bone='body', turn=(0, 0, 0), k=None, sy=1.0):
        return s.add('tor', (A(*c), R0, r0, rot(*turn), sy), colour, bone, k, False)

    def chain(s, pts, radii, colour, bones, k=None):
        """A bent limb, tail or neck: one capsule per span, pulled by the bone at each of its ends."""
        for i in range(len(pts) - 1):
            a, b = bones[min(i, len(bones) - 1)], bones[min(i + 1, len(bones) - 1)]
            s.cap(pts[i], pts[i + 1], radii[i], radii[i + 1], colour, a if a == b else (a, b), k)
        return s

    def paint(s, colour, kind, *data, only=None, **kw):
        """Colours the surface inside a volume: paint('#fff', 'ell', centre, radii)."""
        if kind == 'ell':
            c, r = data
            v = Vol('ell', (A(*c), A(r, r, r) if np.isscalar(r) else A(*r), rot(*kw.get('turn', (0, 0, 0)))), s._col(colour), (0,), 0)
        elif kind == 'cap':
            a, b, ra, rb = data
            v = Vol('cap', (A(*a), A(*b), ra, rb), s._col(colour), (0,), 0)
        else:
            c, half = data
            v = Vol('box', (A(*c), A(*half), kw.get('r', .001), rot(*kw.get('turn', (0, 0, 0)))), s._col(colour), (0,), 0)
        s.paints.append((v, only))
        return s

    # ------------------------------------------------------------ the field
    def field(s, P, cull=False):
        d = np.full(P.shape[:-1], 9.0)
        for v in s.vols:
            if cull:
                lo, hi = v.box()
                m = np.all((P > lo - v.k - .12) & (P < hi + v.k + .12), axis=-1)
                if not m.any():
                    continue
                e = v.dist(P[m])
                d[m] = -smin(-d[m], e, v.k) if v.cut else smin(d[m], e, v.k)
            else:
                e = v.dist(P)
                d = -smin(-d, e, v.k) if v.cut else smin(d, e, v.k)
        return d

    def grad(s, P, e=.004):
        g = np.stack([s.field(P + np.eye(3)[i] * e) - s.field(P - np.eye(3)[i] * e) for i in range(3)], -1)
        return g / np.maximum(np.linalg.norm(g, axis=-1, keepdims=True), 1e-9)

    def settle(s, P, steps=3):
        for _ in range(steps):
            d = s.field(P)
            P = P - s.grad(P) * np.clip(d, -.05, .05)[:, None]
        return P

    def hit(s, at, to, far=1.2):
        """The surface point met going from outside at `at` + to*far back towards it."""
        to = unit(to)
        p = A(*at) + to * far
        gone, best, near = 0.0, 9.0, p
        while gone < far * 2 + .6:
            d = float(s.field(p[None])[0])
            if d < best:
                best, near = d, p
            if d < .0006:
                return p
            step = max(.0005, d * .7)
            p, gone = p - to * step, gone + step
        return s.settle(near[None], 6)[0]  # the line missed the body: the place it came nearest

    # ------------------------------------------------------------ small shapes on the surface
    def mesh(s, verts, faces, colour, bone='body', flat=False, light=1.0, normals=None):
        s.solid.append(dict(v=np.asarray(verts, float), f=[tuple(f) for f in faces], c=s._col(colour), b=s.b(bone), flat=flat, light=light, n=normals))
        return s

    def decal(s, at, to, w, h, colour, bone='body', lift=.006, n=14, turn=0.0, shape=None, dome=0.0):
        """A flat shape (an oval by default) laid on the surface where the line from `at` along `to` leaves it."""
        to = unit(to)
        right = unit(np.cross(A(0, 1, 0), to)) if abs(to[1]) < .95 else A(1, 0, 0)
        up = np.cross(to, right)
        c, q = math.cos(math.radians(turn)), math.sin(math.radians(turn))
        right, up = right * c + up * q, up * c - right * q
        mid = s.hit(at, to)
        ring = [(math.cos(TAU * i / n) * w, math.sin(TAU * i / n) * h) for i in range(n)] if shape is None else [(x * w, y * h) for x, y in shape]
        pts = [mid + to * (lift + dome)]
        inner = [(x * .62, y * .62) for x, y in ring]
        for (x, y), up2 in [(p, dome * .7) for p in inner] + [(p, 0) for p in ring]:
            p = s.hit(mid + right * x + up * y, to, .25)
            if np.linalg.norm(p - mid) > 2.2 * math.hypot(x, y) + .03:
                p = mid + right * x + up * y  # fell off an edge: stay in the plane
            pts.append(p + to * (lift + up2))
        m = len(ring)
        f = [(0, 1 + i, 1 + (i + 1) % m) for i in range(m)]
        for i in range(m):
            j = (i + 1) % m
            f += [(1 + i, 1 + m + i, 1 + m + j), (1 + i, 1 + m + j, 1 + j)]
        pts = np.array(pts)
        if np.dot(np.cross(pts[f[0][1]] - pts[0], pts[f[0][2]] - pts[0]), to) < 0:
            f = [t[::-1] for t in f]
        base = s.grad(mid[None])[0]
        return s.mesh(pts, f, colour, bone, normals=np.tile(unit(base * .4 + to), (len(pts), 1)) if not dome else None)

    def eyes(s, at, w, h, look=None, iris=None, ink='#1b1830', angry=.35, brow='#3a2433', lashes=False, glint=1.0, bone='head', big=1.0, brow_up=1.0):
        """Two eyes at (+-x, y, z) facing `look`; each on its own bone, so they blink. `angry` tips the brows (0: none)."""
        x, y, z = at
        look = look or (.32, .08, 1)
        for side, tag in ((-1, 'l'), (1, 'r')):
            to = unit((look[0] * side, look[1], look[2]))
            mid = s.hit((x * side, y, z), to)
            eye = s.bone('eye_' + tag, bone, mid)
            s.decal((x * side, y, z), to, w, h, ink, eye, .008, 16, dome=.012)
            if iris:
                s.decal(mid - A(0, h * .28, 0), to, w * .68, h * .56, iris, eye, .022, 12)
            s.decal(mid + A(-w * .30, h * .36, 0), to, w * .34 * glint, h * .30 * glint, '#ffffff', eye, .028, 8)
            s.decal(mid + A(w * .34, -h * .42, 0), to, w * .16 * glint, h * .14 * glint, '#ffffff', eye, .028, 6)
            if angry:
                right = unit(np.cross(A(0, 1, 0), to))
                b = s.bone('brow_' + tag, bone, mid + A(0, h * 1.2 * brow_up, 0))
                tip = [mid + right * (dx * w * 1.25) + A(0, h * (1.18 * brow_up + angry * dx * side + .16 * (1 - dx * dx)), 0) for dx in (-1, -.3, .3, 1)]
                path = [s.hit(p, to, .3) + to * .02 for p in tip]
                s.tube(path, [h * .13, h * .19, h * .19, h * .13], brow, b, 5)
        return s

    def tube(s, pts, radii, colour, bone='body', n=6, flat=False, open_=False):
        """`open_`: without its end caps (they are inside the body, or a point)."""
        pts = [A(*p) for p in pts]
        V, F = [], []
        side = None
        for i, p in enumerate(pts):
            t = unit((pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]))
            side = np.cross(t, side if side is not None else (A(0, 1, 0) if abs(t[1]) < .9 else A(0, 0, 1)))
            side = unit(side)
            other = np.cross(t, side)
            for j in range(n):
                a = TAU * j / n
                V.append(p + (side * math.cos(a) + other * math.sin(a)) * radii[i])
            side = np.cross(side, t)  # carried along, so the ring never twists
        for i in range(len(pts) - 1):
            for j in range(n):
                a, b, c, d = i * n + j, i * n + (j + 1) % n, (i + 1) * n + j, (i + 1) * n + (j + 1) % n
                F += [(a, b, d), (a, d, c)]
        side_faces = len(F)
        for i, sgn in ((0, 1), (len(pts) - 1, -1)):
            V.append(pts[i])
            k = len(V) - 1
            for j in range(n):
                t = (k, i * n + (j + 1) % n, i * n + j)
                F.append(t if sgn > 0 else t[::-1])
        return s._out(V, F, colour, bone, flat, keep=side_faces if open_ else None)

    def _out(s, V, F, colour, bone, flat=False, light=1.0, keep=None):
        """Turns the faces outwards (closed shapes) and keeps them (or the first `keep`)."""
        V = np.array(V)
        vol = sum(np.dot(V[a], np.cross(V[b], V[c])) for a, b, c in F)
        F = F[:keep]
        return s.mesh(V, F if vol > 0 else [t[::-1] for t in F], colour, bone, flat, light)

    def spike(s, base, tip, r, colour, bone='body', n=6, bend=None):
        base, tip = A(*base), A(*tip)
        if bend is None:
            return s.tube([base, base + (tip - base) * .5, tip], [r, r * .62, .002], colour, bone, n, open_=True)
        mid = (base + tip) / 2 + A(*bend)
        return s.tube([base, base * .3 + mid * .7, mid * .35 + tip * .65, tip], [r, r * .8, r * .45, .002], colour, bone, n, open_=True)

    def ball(s, c, r, colour, bone='body', n=10, m=6, turn=(0, 0, 0)):
        r = A(r, r, r) if np.isscalar(r) else A(*r)
        R, V, F = rot(*turn), [], []
        for i in range(m + 1):
            for j in range(n):
                a, t = TAU * j / n, math.pi * i / m
                V.append(A(*c) + R @ (A(math.sin(t) * math.cos(a), math.cos(t), math.sin(t) * math.sin(a)) * r))
        for i in range(m):
            for j in range(n):
                a, b, c2, d = i * n + j, i * n + (j + 1) % n, (i + 1) * n + j, (i + 1) * n + (j + 1) % n
                if i:
                    F.append((a, b, d))
                if i < m - 1:
                    F.append((a, d, c2))
        return s._out(V, F, colour, bone)

    def plate(s, outline, thick, at, right, up, colour, bone='body', bend=0.0, rim=None, belly=0.0):
        """A leaf, fin, feather or wing: an outline (x along `right`, y along `up`) given thickness; `bend` curls it, `belly` domes it."""
        right, up = unit(right), unit(up)
        out = unit(np.cross(right, up))
        o = np.array(outline, float)
        mid = o.mean(0)
        L = max(1e-6, np.abs(o[:, 0]).max())
        place = lambda p, z: A(*at) + right * p[0] + up * p[1] + out * (z + bend * (p[0] / L) ** 2)
        n = len(o)
        V = [place(mid, thick / 2 + belly)] + [place(p, thick * .22) for p in o] + [place(mid, -thick / 2 + belly)] + [place(p, -thick * .22) for p in o]
        F = []
        for i in range(n):
            j = (i + 1) % n
            F += [(0, 1 + i, 1 + j), (n + 1, n + 2 + j, n + 2 + i), (1 + i, n + 2 + i, n + 2 + j), (1 + i, n + 2 + j, 1 + j)]
        return s._out(V, F, colour, bone)

    def crown(s, at, r, h, bone='head', gold='#ffc21f', gem='#ff2d5e', gem2='#28b8ff', points=5, tilt=(0, 0, 0)):
        R, V, F = rot(*tilt), [], []
        n = points * 4
        for ring, (rr, base) in enumerate(((1.0, 0), (1.06, .42), (.90, .42), (.86, 0))):
            for j in range(n):
                a = TAU * j / n
                peak = abs(((j / 4) % 1) - .5) * 2  # 1 at a point, 0 between
                y = base * h + (h * .62 * (1 - peak) if ring in (1, 2) else 0)
                k = rr * (1 + (.12 * (1 - peak) if ring in (1, 2) else 0))
                V.append(A(*at) + R @ A(math.cos(a) * r * k, y, math.sin(a) * r * k))
        for q in range(4):
            for j in range(n):
                a, b, c, d = q * n + j, q * n + (j + 1) % n, ((q + 1) % 4) * n + j, ((q + 1) % 4) * n + (j + 1) % n
                F += [(a, c, d), (a, d, b)]
        s._out(V, F, gold, bone, flat=False)
        for i in range(points):
            a = TAU * (i + .5) / points
            s.ball(A(*at) + R @ A(math.cos(a) * r * 1.2, h * 1.08, math.sin(a) * r * 1.2), r * .15, '#fff2b0', bone, 7, 4)
            a = TAU * i / points
            s.ball(A(*at) + R @ A(math.cos(a) * r * 1.05, h * .2, math.sin(a) * r * 1.05), (r * .15, r * .2, r * .15), gem if i % 2 else gem2, bone, 6, 4)
        return s

    # ------------------------------------------------------------ the surface
    def surface(s, reduce):
        lo = np.min([v.box()[0] for v in s.vols if not v.cut], 0) - s.cell * 2.5
        hi = np.max([v.box()[1] for v in s.vols if not v.cut], 0) + s.cell * 2.5
        c = s.cell
        nx = int(math.ceil(max(-lo[0], hi[0]) / c))
        xs = np.arange(-nx, nx + 1) * c  # mirrored about x = 0
        ys, zs = (lo[i] + np.arange(int((hi[i] - lo[i]) / c) + 2) * c for i in (1, 2))
        G = np.stack(np.meshgrid(xs, ys, zs, indexing='ij'), -1)
        D = s.field(G, cull=True)
        V, F = nets(D, G[0, 0, 0], c)
        V = s.settle(V, 2)
        V, F = reduce(V, F, s.tris)
        V = s.settle(V, 3)
        return V, F

    def classes(s, P):
        """Per point: the index of its colour (nearest volume, then the paints over it)."""
        names = list(s.colours)
        best, col = np.full(len(P), 1e9), np.zeros(len(P), int)
        for v in s.vols:
            if v.cut:
                m = np.zeros(len(P), bool)
                e = -v.dist(P)
                m = e > -.004  # the wall a cut left
                if v.colour != '#cut':
                    col[m] = names.index(v.colour)
                    best[m] = -1e9
                continue
            e = v.dist(P)
            m = e < best
            best[m] = e[m]
            col[m] = names.index(v.colour)
        for v, only in s.paints:
            m = v.dist(P) < 0
            if only:
                m &= np.isin(col, [names.index(o) for o in only if o in names])
            col[m] = names.index(v.colour)
        return col

    def borders(s):
        """The fields whose zero lines are colour borders."""
        names = {v.colour for v in s.vols if not v.cut}
        out = []
        if len(names) > 1:
            for c in sorted(names)[:-1] if len(names) == 2 else sorted(names):
                mine, rest = [v for v in s.vols if v.colour == c and not v.cut], [v for v in s.vols if v.colour != c and not v.cut]
                out.append(lambda P, a=mine, b=rest: np.min([v.dist(P) for v in a], 0) - np.min([v.dist(P) for v in b], 0))
        for v in s.vols:
            if v.cut:
                out.append(lambda P, v=v: v.dist(P) - .004)
        for v, _ in s.paints:
            out.append(v.dist)
        return out

    def weights(s, P):
        """The four strongest bones per point, from how near each volume is."""
        W = np.zeros((len(P), len(s.names)))
        D = np.stack([v.dist(P) for v in s.vols if not v.cut], 0)
        near = D.min(0)
        for v, d in zip([v for v in s.vols if not v.cut], D):
            w = np.exp(-np.maximum(d - near, 0) / max(.012, s.blend * .33))
            if len(v.bones) == 2:
                t = v.share(P)
                t = t * t * (3 - 2 * t)
                W[:, v.bones[0]] = np.maximum(W[:, v.bones[0]], w * (1 - t))
                W[:, v.bones[1]] = np.maximum(W[:, v.bones[1]], w * t)
            else:
                W[:, v.bones[0]] = np.maximum(W[:, v.bones[0]], w)
        top = np.argsort(-W, 1)[:, :4]
        w = np.take_along_axis(W, top, 1)
        w[w < w[:, :1] * .06] = 0
        return top, w / w.sum(1, keepdims=True)

    def light(s, P, N):
        """How much light reaches a point: 1 in the open, less in folds and under the belly."""
        o = np.zeros(len(P))
        k = 1.0
        for h in (.03, .07, .13, .22, .34):
            o += k * np.maximum(h - s.field(P + N * h), 0) / h
            k *= .72
        open_ = np.clip(1 - o * .42, 0, 1)
        return open_ * (.86 + .14 * np.clip(N[:, 1] * .7 + .55, 0, 1))

    # ------------------------------------------------------------ all of it
    def build(s, reduce):
        V, F = s.surface(reduce)
        for f in s.borders():
            V, F = cut_along(V, F, f, s)
        F = F[np.linalg.norm(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]), axis=1) > 1e-7]
        N = s.grad(V)
        fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
        bad = (fn * (N[F[:, 0]] + N[F[:, 1]] + N[F[:, 2]])).sum(1) < 0
        F[bad] = F[bad][:, ::-1]
        col = s.classes(V[F].mean(1) - .0 * fn)
        names = list(s.colours)
        L, (J, W) = s.light(V, N), s.weights(V)
        keys, index = {}, []
        out = dict(p=[], n=[], c=[], j=[], w=[])
        for t, c in zip(F, col):
            for i in t:
                key = (int(i), int(c))
                if key not in keys:
                    keys[key] = len(keys)
                    out['p'].append(V[i])
                    out['n'].append(N[i])
                    out['c'].append(s.tone(s.colours[names[c]], L[i], N[i]))
                    out['j'].append(J[i])
                    out['w'].append(W[i])
                index.append(keys[key])
        for m in s.solid:
            f, v = np.array(m['f']), m['v']
            fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
            keep = np.linalg.norm(fn, axis=1) > 1e-9
            f, fn = f[keep], fn[keep]
            base = len(out['p'])
            if m['flat']:
                v, n = v[f].reshape(-1, 3), np.repeat(fn / np.linalg.norm(fn, axis=1, keepdims=True), 3, 0)
                f = np.arange(len(v)).reshape(-1, 3)
            elif m['n'] is not None:
                n = m['n']
            else:
                n = np.zeros_like(v)
                for i in range(3):
                    np.add.at(n, f[:, i], fn)
                n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
            for p, q in zip(v, n):
                out['p'].append(p)
                out['n'].append(q)
                out['c'].append(s.tone(s.colours[m['c']], m['light'] if m['n'] is not None else m['light'] * (.9 + .1 * q[1]), q))
                out['j'].append([m['b'], 0, 0, 0])
                out['w'].append([1, 0, 0, 0])
            index += [base + int(i) for i in f.reshape(-1)]
        return dict(id=s.id, index=np.array(index, np.uint32), **{k: np.array(v) for k, v in out.items()})

    def tone(s, c, light, n):
        """A colour in this light: shade keeps its strength and turns towards the cool side, never grey."""
        k = s.shade + (1 - s.shade) * light
        dark = c * s.tint
        t = (1 - k) / max(1e-6, 1 - s.shade)
        return np.clip((c * (1 - t) + dark * t) * (k * .55 + .45), 0, 1)


def nets(D, origin, c):
    """Naive surface nets: one corner per cell the surface crosses."""
    S = D < 0
    nx, ny, nz = D.shape
    cells = np.zeros((nx - 1, ny - 1, nz - 1), int)
    corner = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]
    for i, j, k in corner:
        cells += S[i:nx - 1 + i, j:ny - 1 + j, k:nz - 1 + k]
    at = np.argwhere((cells > 0) & (cells < 8))
    ids = -np.ones(cells.shape, int)
    ids[tuple(at.T)] = np.arange(len(at))
    acc, cnt = np.zeros((len(at), 3)), np.zeros(len(at))
    for a in corner:
        for ax in range(3):
            if a[ax]:
                continue
            b = list(a)
            b[ax] = 1
            pa, pb = at + a, at + b
            da, db = D[tuple(pa.T)], D[tuple(pb.T)]
            m = (da < 0) != (db < 0)
            t = np.where(m, da / np.where(m, da - db, 1), 0)
            p = pa.astype(float)
            p[:, ax] += t
            acc[m] += p[m]
            cnt[m] += 1
    V = acc / cnt[:, None] * c + origin
    F = []
    for ax in range(3):
        u, v = (ax + 1) % 3, (ax + 2) % 3
        sl = [slice(None)] * 3
        sl2 = [slice(None)] * 3
        sl[ax], sl2[ax] = slice(0, -1), slice(1, None)
        e = np.argwhere(S[tuple(sl)] != S[tuple(sl2)])
        e = e[(e[:, u] > 0) & (e[:, v] > 0) & (e[:, u] < D.shape[u] - 1) & (e[:, v] < D.shape[v] - 1)]
        if not len(e):
            continue
        q = []
        for du, dv in ((0, 0), (1, 0), (1, 1), (0, 1)):
            p = e.copy()
            p[:, u] -= du
            p[:, v] -= dv
            q.append(ids[tuple(p.T)])
        q = np.stack(q, 1)
        flip = S[tuple(sl)][tuple(e.T)]
        q[~flip] = q[~flip][:, ::-1]
        F.append(q)
    return V, np.concatenate(F)


def cut_along(V, F, f, body):
    """Splits triangles along the zero line of f; corners almost on it are moved onto it first, so no slivers appear."""
    g = f(V)
    near = np.abs(g) < 1e-7
    E = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1), axis=0)
    ga, gb = g[E[:, 0]], g[E[:, 1]]
    m = (ga * gb < 0)
    if not m.any():
        return V, F
    V = V.copy()
    moved = np.zeros(len(V), bool)
    for (a, b), x, y in zip(E[m], ga[m], gb[m]):
        t = x / (x - y)
        for i, o, w in ((a, b, t), (b, a, 1 - t)):
            if w < .3 and not moved[i]:
                V[i] = V[i] + (V[o] - V[i]) * w
                moved[i] = True
                break
    g = np.where(moved | near, 0, f(V))
    g[np.abs(g) < 1e-6] = 0
    verts, mids, out = list(V), {}, []

    def mid(a, b):
        k = (a, b) if a < b else (b, a)
        if k not in mids:
            t = g[k[0]] / (g[k[0]] - g[k[1]])
            mids[k] = len(verts)
            verts.append(verts[k[0]] + (verts[k[1]] - verts[k[0]]) * t)
        return mids[k]
    for t in F:
        s = [int(np.sign(g[i])) for i in t]
        if min(s) >= 0 or max(s) <= 0:
            out.append(tuple(t))
            continue
        if 0 in s:
            i = s.index(0)
            a, b, c = t[i], t[(i + 1) % 3], t[(i + 2) % 3]
            m = mid(b, c)
            out += [(a, b, m), (a, m, c)]
            continue
        i = next(i for i in range(3) if s[i] != s[(i + 1) % 3] and s[i] != s[(i + 2) % 3])
        a, b, c = t[i], t[(i + 1) % 3], t[(i + 2) % 3]
        p, q = mid(a, b), mid(a, c)
        out += [(a, p, q), (p, b, c), (p, c, q)]
    V2 = np.array(verts)
    if len(V2) > len(V):
        new = V2[len(V):]
        V2[len(V):] = body.settle(new, 1)
    return V2, np.array(out)


# ==================================================================== the file
def write_glb(path, built, creatures):
    """One node per creature; its bones travel in the node's extras (names, parents, resting places)."""
    J = dict(asset=dict(version='2.0', generator='Zoo Garden sculpt.py'), extensionsUsed=['KHR_mesh_quantization'],
             extensionsRequired=['KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[],
             materials=[dict(name='Creature colours', pbrMetallicRoughness=dict(baseColorFactor=[1, 1, 1, 1], metallicFactor=0, roughnessFactor=.5))],
             accessors=[], bufferViews=[], buffers=[])
    data = bytearray()

    def put(arr, target, ctype, kind, normalized=False, stride=None, bounds=None):
        while len(data) % 4:
            data.append(0)
        J['bufferViews'].append(dict(buffer=0, byteOffset=len(data), byteLength=arr.nbytes, target=target, **(dict(byteStride=stride) if stride else {})))
        data.extend(arr.tobytes())
        a = dict(bufferView=len(J['bufferViews']) - 1, componentType=ctype, count=len(arr) if kind != 'SCALAR' else arr.size, type=kind)
        if normalized:
            a['normalized'] = True
        if bounds is not None:
            a['min'], a['max'] = bounds
        J['accessors'].append(a)
        return len(J['accessors']) - 1
    for g, cr in zip(built, creatures):
        used, index = np.unique(g['index'], return_inverse=True)  # corners no triangle uses stay out of the file
        g = dict({k: np.asarray(g[k])[used] for k in ('p', 'n', 'c', 'w', 'j')}, index=index.reshape(-1))
        p = g['p'].astype(np.float32)
        lin = np.round(g['c'] * 255).astype(np.uint8)  # sRGB bytes: the game turns them into linear light (rig.ts)
        rgba = np.concatenate([lin, np.full((len(lin), 1), 255, np.uint8)], 1)
        w = np.round(g['w'] * 255).astype(int)
        w[:, 0] += 255 - w.sum(1)
        # The very tip of a horn or a tail end has no direction of its own: it takes that of the triangles round it.
        nn, tri = np.array(g['n'], float), g['index'].reshape(-1, 3)
        lost = np.linalg.norm(nn, axis=1) < .5
        if lost.any():
            face, near = np.cross(p[tri[:, 1]] - p[tri[:, 0]], p[tri[:, 2]] - p[tri[:, 0]]), np.zeros_like(nn)
            for k in range(3):
                np.add.at(near, tri[:, k], face)
            size = np.linalg.norm(near, axis=1, keepdims=True)
            nn[lost] = np.where(size > 1e-12, near / np.maximum(size, 1e-12), [0, 1, 0])[lost]
        n = np.zeros((len(p), 4), np.int8)
        n[:, :3] = np.clip(np.round(nn * 127), -127, 127)
        prim = dict(material=0, indices=put(g['index'].astype(np.uint16), 34963, 5123, 'SCALAR'), attributes=dict(
            POSITION=put(p, 34962, 5126, 'VEC3', bounds=(p.min(0).tolist(), p.max(0).tolist())),
            NORMAL=put(n, 34962, 5120, 'VEC3', True, 4),
            COLOR_0=put(rgba, 34962, 5121, 'VEC4', True),
            JOINTS_0=put(np.where(w > 0, g['j'], 0).astype(np.uint8), 34962, 5121, 'VEC4'),
            WEIGHTS_0=put(w.astype(np.uint8), 34962, 5121, 'VEC4', True)))
        J['meshes'].append(dict(name=cr.id + '_body', primitives=[prim]))
        bones = [[n, q] + [round(float(x), 4) for x in at] for n, q, at in zip(cr.names, cr.parents, cr.pivots)]
        J['nodes'].append(dict(name=cr.id, mesh=len(J['meshes']) - 1, extras=dict(bones=bones, **cr.info)))
        J['scenes'][0]['nodes'].append(len(J['nodes']) - 1)
    while len(data) % 4:
        data.append(0)
    J['buffers'].append(dict(byteLength=len(data)))
    js = json.dumps(J, separators=(',', ':')).encode()
    js += b' ' * (-len(js) % 4)
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(data)))
        f.write(struct.pack('<II', len(js), 0x4E4F534A) + js)
        f.write(struct.pack('<II', len(data), 0x004E4942) + bytes(data))


def blender_reduce(V, F, target):
    """Simplifies with Blender's collapse decimate, mirrored about x = 0."""
    import bpy
    me = bpy.data.meshes.new('t')
    me.from_pydata(V.tolist(), [], F.tolist())
    ob = bpy.data.objects.new('t', me)
    bpy.context.scene.collection.objects.link(ob)
    tris = len(F) * 2
    m = ob.modifiers.new('d', 'DECIMATE')
    m.ratio = min(1.0, target / tris)
    m.use_collapse_triangulate = True
    m.use_symmetry = True
    m.symmetry_axis = 'X'
    dg = bpy.context.evaluated_depsgraph_get()
    e = ob.evaluated_get(dg).to_mesh()
    e.calc_loop_triangles()
    v = np.array([x.co[:] for x in e.vertices])
    f = np.array([t.vertices[:] for t in e.loop_triangles])
    bpy.data.objects.remove(ob)
    bpy.data.meshes.remove(me)
    return v, f
