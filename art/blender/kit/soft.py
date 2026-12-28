"""Scenery with leaves: small shapes laid like shingles, each corner carrying its own baked light.

A piece is a handful of primitives (leaf clumps, blades, tubes, chiselled stones), written straight in the game's axes:
x right, y up, z towards the camera, metres, ground at y = 0. Every primitive names a material, so the game can still
recolour a tree for another world (planet-palette.ts `kit`), and every corner gets a tone: what the maker gave it, times
how much open sky it sees (rays against the piece itself and the ground). The tone goes into COLOR_0 and the game
multiplies it into the baked colours once (assets.ts), so all this depth costs no draw, no texture and no shader.
"""
import json
import math
import random
import struct

import bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

TAU = math.tau
#: What a colour turns into in full shade (linear light, per channel): cool and still strong, never grey.
SHADE = {'leaf': (.20, .42, .40), 'pink': (.62, .30, .52), 'warm': (.55, .30, .34), 'stone': (.40, .42, .62), 'white': (.42, .56, .86), 'dark': (.45, .45, .62), 'glow': (.62, .62, .80)}


def linear(h):
    h = h.lstrip('#')
    return [(c / 12.92 if c < .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))]


def V(*v):
    return np.array(v, float)


def unit(v):
    v = np.asarray(v, float)
    return v / max(1e-9, np.linalg.norm(v))


def frame(d):
    """Two directions square to d."""
    d = unit(d)
    a = unit(np.cross(d, V(0, 1, 0) if abs(d[1]) < .9 else V(1, 0, 0)))
    return a, np.cross(d, a)


class Piece:
    def __init__(s, name, seed=1):
        s.name, s.rng, s.parts, s.graft = name, random.Random(seed), [], None  # graft: see swap()

    def mesh(s, verts, faces, mat, tone=1.0, normals=None, flat=False, ao=1.0):
        """tone: one number or one per corner. normals: given, else smooth (or flat: one per face)."""
        v, f = np.asarray(verts, float), np.asarray(faces, int)
        t = np.full(len(v), float(tone)) if np.isscalar(tone) else np.asarray(tone, float)
        fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
        keep = np.linalg.norm(fn, axis=1) > 1e-10
        f, fn = f[keep], fn[keep]
        if flat:
            v, t, normals = v[f].reshape(-1, 3), t[f].reshape(-1), np.repeat(fn / np.linalg.norm(fn, axis=1, keepdims=True), 3, 0)
            f = np.arange(len(v)).reshape(-1, 3)
        elif normals is None:
            normals = np.zeros_like(v)
            for i in range(3):
                np.add.at(normals, f[:, i], fn)
            normals /= np.maximum(np.linalg.norm(normals, axis=1, keepdims=True), 1e-9)
        s.parts.append(dict(v=v, f=f, n=np.asarray(normals, float), t=t, m=mat, ao=ao))
        return s

    # -------------------------------------------------------------- leaves
    def clump(s, at, out, r, mat, high=.55, points=6, centre=None, round_=.42, droop=.16, spin=None, tones=(1.0, .90, .60, .36), notch=.74, squash=1.0):
        """A tuft of leaves: a low dome whose edge ends in `points` leaf tips. `out`: where it faces."""
        at, out = V(*at), unit(out)
        a, b = frame(out)
        spin = s.rng.random() * TAU if spin is None else spin
        verts, tone = [at + out * r * high], [tones[0]]
        for i in range(points):
            t = spin + TAU * i / points
            verts.append(at + (a * math.cos(t) + b * math.sin(t) * squash) * r * .58 + out * r * high * .74)
            tone.append(tones[1])
        for i in range(points * 2):
            t = spin + TAU * (i - .5) / (points * 2)
            tip = i % 2 == 1
            k = (1.0 if tip else notch) * (1 + (s.rng.random() - .5) * .10)
            p = at + (a * math.cos(t) + b * math.sin(t) * squash) * r * k + out * r * high * (-.10 if tip else .10)
            p[1] -= r * droop * (1.0 if tip else .4)
            verts.append(p)
            tone.append(tones[2] if tip else tones[3])
        f = []
        for i in range(points):
            j = (i + 1) % points
            r0, r1, r2 = 1 + points + 2 * i, 1 + points + 2 * i + 1, 1 + points + (2 * i + 2) % (points * 2)
            f += [(0, 1 + i, 1 + j), (1 + i, r0, r1), (1 + i, r1, r2), (1 + i, r2, 1 + j)]
        verts = np.array(verts)
        fn = np.cross(verts[f[0][1]] - verts[0], verts[f[0][2]] - verts[0])
        if fn @ out < 0:
            f = [t[::-1] for t in f]
        c = V(*centre) if centre is not None else at - out * r
        rad = verts - c
        rad /= np.maximum(np.linalg.norm(rad, axis=1, keepdims=True), 1e-9)
        dome = verts - (at - out * r * .35)
        dome /= np.maximum(np.linalg.norm(dome, axis=1, keepdims=True), 1e-9)
        n = rad * round_ + dome * (1 - round_)
        return s.mesh(verts, f, mat, tone, n / np.linalg.norm(n, axis=1, keepdims=True))

    def crown(s, lobes, mats, r, core=None, low=-.30, up=.55, sun=.16, jitter=.07, **kw):
        """Leaf clumps over a few round lobes ((centre, radii, how many), ...), laid like shingles: each one's lower edge
        stands off the clump below it. `mats`: the sunny one, then the shady one. Clumps that would sit inside another
        lobe are left out."""
        lobes = [(V(*c), V(*q) if not np.isscalar(q) else V(q, q, q), n) for c, q, n in lobes]
        top = max(c[1] + q[1] for c, q, _ in lobes)
        foot = min(c[1] + q[1] * low for c, q, _ in lobes)
        mid = sum(c * n for c, _, n in lobes) / sum(n for *_, n in lobes)
        tones = kw.pop('tones', (1.0, .90, .60, .36))
        for c, q, count in lobes:
            for i in range(count):
                y = 1 - (i + .4) / count * (1 - low)
                t = i * 2.399963 + s.rng.random() * .5
                k = math.sqrt(max(0, 1 - y * y))
                d = V(k * math.cos(t), y, k * math.sin(t))
                at = c + d * q * .84
                if any(np.linalg.norm((at - o) / w) < .80 for o, w, _ in lobes if o is not c):
                    continue
                height = (at[1] - foot) / max(1e-6, top - foot)
                lit = (1 - sun * (1 - height)) * (1 - jitter * s.rng.random())
                mat = mats[0] if height + (s.rng.random() - .5) * .30 > .42 or len(mats) == 1 else mats[1]
                size = r * (.88 + .26 * s.rng.random()) * (.8 + .2 * min(1.0, float(q.mean()) / float(max(w.mean() for _, w, _ in lobes))))
                s.clump(at, unit(d / q * q.mean() + V(0, up, 0)), size, mat, centre=mid * .4 + c * .6, tones=tuple(x * lit for x in tones), **kw)
            if core:
                s.ball(c, q * .84, core, 5, 3, tone=.30, ao=0)
        return s

    def ball(s, c, r, mat, n=8, m=6, tone=1.0, wob=0.0, foot=None, ao=1.0):
        c, r = V(*c), (V(r, r, r) if np.isscalar(r) else V(*r))
        verts, f = [c + V(0, r[1], 0)], []
        for i in range(1, m):
            for j in range(n):
                a, t = TAU * (j + .5 * (i % 2)) / n, math.pi * i / m
                k = 1 + wob * (s.rng.random() - .5) * 2
                verts.append(c + V(math.sin(t) * math.cos(a), math.cos(t), math.sin(t) * math.sin(a)) * r * k)
        verts.append(c - V(0, r[1], 0))
        for j in range(n):
            f.append((0, 1 + (j + 1) % n, 1 + j))
        for i in range(m - 2):
            for j in range(n):
                a, b = 1 + i * n + j, 1 + i * n + (j + 1) % n
                p, q = a + n, b + n
                f += [(a, b, p), (b, q, p)] if i % 2 else [(a, q, p), (a, b, q)]
        last = len(verts) - 1
        for j in range(n):
            f.append((last, 1 + (m - 2) * n + j, 1 + (m - 2) * n + (j + 1) % n))
        verts = np.array(verts)
        if foot is not None:
            verts[:, 1] = np.maximum(verts[:, 1], foot)
        f = outward(verts, f, c)
        t = np.array([tone * (1 - .22 * (.5 - .5 * (p[1] - c[1]) / r[1])) for p in verts])
        return s.mesh(verts, f, mat, t, ao=ao)

    def blade(s, base, tip, width, mat, bend=0.0, fold=.25, tones=(.55, .85, 1.0), wide=.4, segs=2, side=None):
        """A leaf or grass blade from base to tip: a folded strip, widest at `wide`."""
        base, tip = V(*base), V(*tip)
        along = tip - base
        side = unit(np.cross(along, V(0, 1, 0))) if side is None else unit(side)
        up = unit(np.cross(side, along))
        if up[1] < 0:
            up = -up
        pts, tone, f = [], [], []
        for i in range(segs + 1):
            t = i / segs
            w = width * (t / wide if t < wide else (1 - t) / (1 - wide)) if 0 < t < 1 else 0
            if i == 0:
                w = width * .32
            mid = base + along * t + up * bend * math.sin(math.pi * t) * np.linalg.norm(along)
            k = tones[0] + (tones[1] - tones[0]) * min(1, t * 2) if t < .5 else tones[1] + (tones[2] - tones[1]) * (t - .5) * 2
            if i == segs:
                pts.append(mid)
                tone.append(k)
            else:
                pts += [mid - side * w + up * w * fold, mid, mid + side * w + up * w * fold]
                tone += [k, k * .86, k]
        for i in range(segs):
            a = i * 3
            if i == segs - 1:
                t = len(pts) - 1
                f += [(a, a + 1, t), (a + 1, a + 2, t)]
            else:
                f += [(a, a + 1, a + 4), (a, a + 4, a + 3), (a + 1, a + 2, a + 5), (a + 1, a + 5, a + 4)]
        pts = np.array(pts)
        fn = np.cross(pts[f[0][1]] - pts[f[0][0]], pts[f[0][2]] - pts[f[0][0]])
        if fn @ up < 0:
            f = [t[::-1] for t in f]
        n = np.tile(unit(up * .75 + V(0, .5, 0)), (len(pts), 1))
        return s.mesh(pts, f, mat, tone, n, ao=.5)

    # ---------------------------------------------------- stems and stones
    def tube(s, pts, radii, mat, n=6, tones=None, cap=False, spin=0.0, ao=1.0):
        pts = [V(*p) for p in pts]
        tones = tones or [1.0] * len(pts)
        verts, tone, f, side = [], [], [], None
        for i, p in enumerate(pts):
            t = unit(pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)])
            side = frame(t)[0] if side is None else unit(np.cross(t, np.cross(side, t)))
            other = np.cross(t, side)
            for j in range(n):
                a = TAU * j / n + spin
                verts.append(p + (side * math.cos(a) + other * math.sin(a)) * radii[i])
                tone.append(tones[i])
        for i in range(len(pts) - 1):
            for j in range(n):
                a, b = i * n + j, i * n + (j + 1) % n
                f += [(a, b, b + n), (a, b + n, a + n)]
        verts = np.array(verts)
        mid = np.array(pts)[:, :].mean(0)
        q = verts[[f[0][0], f[0][1], f[0][2]]]
        if np.cross(q[1] - q[0], q[2] - q[0]) @ (q.mean(0) - pts[0]) < 0:
            f = [t[::-1] for t in f]
        s.mesh(verts, f, mat, tone, ao=ao)
        if cap:
            c = pts[-1]
            ring = verts[-n:]
            g = [(0, 1 + j, 1 + (j + 1) % n) for j in range(n)]
            w = np.vstack([c, ring])
            if np.cross(w[1] - w[0], w[2] - w[0]) @ (pts[-1] - pts[-2]) < 0:
                g = [t[::-1] for t in g]
            s.mesh(w, g, cap if isinstance(cap, str) else mat, tones[-1], flat=True, ao=ao)
        return s

    def stone(s, c, half, mat, cuts=9, bevel=.07, seed=3, foot=0.0, top=1.0, low=.50, crisp=.8, depth=(.70, .92), turn=0.0, sides=7, taper=.80, dome=.42):
        """A chiselled stone: a block of `sides` uneven walls, narrower at the top by `taper`, rounded off to `dome` on top (0: flat), with corners sliced off by `cuts` planes and its edges worn; each face takes its
        light from where it looks."""
        rng = random.Random(seed)
        c, half = V(*c), V(*half)
        bm = bmesh.new()
        rim = [(TAU * (i + (rng.random() - .5) * .55) / sides + turn, .90 + .16 * rng.random()) for i in range(sides)]
        rings = [[bm.verts.new((math.cos(t) * k * q, y, math.sin(t) * k * q)) for t, k in rim] for y, q in (((-1.0, .97), (.05, 1.0), (.70, taper), (1.0, dome)) if dome else ((-1.0, .96), (-.05, 1.0), (1.0, taper)))]
        for a, b in zip(rings, rings[1:]):
            for i in range(sides):
                bm.faces.new((a[i], b[i], b[(i + 1) % sides], a[(i + 1) % sides]))
        bm.faces.new(rings[-1][::-1])
        bm.faces.new(rings[0])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        for i in range(cuts):
            t = i * 2.399963 + rng.random() * .8 + turn
            y = (.55, .15, .80, -.05, .40)[i % 5] + (rng.random() - .5) * .25
            k = math.sqrt(max(.05, 1 - y * y))
            n = Vector((k * math.cos(t), y, k * math.sin(t))).normalized()
            far = depth[0] + (depth[1] - depth[0]) * rng.random()
            far *= 1.22 if y < .3 else 1.05
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=n * far, plane_no=n, clear_outer=True)
            edges = [e for e in bm.edges if e.is_boundary]
            if edges:
                bmesh.ops.holes_fill(bm, edges=edges, sides=0)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.06)
        for v in bm.verts:
            p = c + V(*v.co) * half
            v.co = (p[0], max(p[1], foot - .02), p[2])
        if bevel:
            bmesh.ops.bevel(bm, geom=[e for e in bm.edges if max(v.co.y for v in e.verts) > foot + .01], offset=bevel * float(np.mean(half)), segments=1, profile=.6, affect='EDGES', clamp_overlap=True)
        bmesh.ops.triangulate(bm, faces=bm.faces)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.normal_update()
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.y < -.7], context='FACES')
        bm.normal_update()
        bm.verts.index_update()
        verts = np.array([v.co[:] for v in bm.verts])
        faces = np.array([[v.index for v in f.verts] for f in bm.faces])
        fv = verts[faces].reshape(-1, 3)
        fn = np.repeat(np.array([f.normal[:] for f in bm.faces]), 3, 0)
        sn = np.array([v.normal[:] for v in bm.verts])[faces].reshape(-1, 3)
        n = fn * crisp + sn * (1 - crisp)
        n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
        span = max(1e-6, verts[:, 1].max() - verts[:, 1].min())
        tone = np.array([low + (top - low) * (.66 * max(0, m[1]) ** .8 + .34 * (q[1] - verts[:, 1].min()) / span) for q, m in zip(fv, fn)])
        bm.free()
        return s.mesh(fv, np.arange(len(fv)).reshape(-1, 3), mat, tone, n)

    def prism(s, base, tip, r, mat, n=6, point=.28, tones=(.55, .92, 1.0), spin=.3, squash=1.0):
        """A crystal: a prism that ends in a point, one light for each face."""
        base, tip = V(*base), V(*tip)
        d = tip - base
        a, b = frame(d)
        ring = lambda p, k: [p + (a * math.cos(TAU * j / n + spin) + b * math.sin(TAU * j / n + spin) * squash) * r * k for j in range(n)]
        lo, hi = ring(base, .82), ring(base + d * (1 - point), 1.0)
        verts, tone, f = [], [], []
        for j in range(n):
            q = (j + 1) % n
            shine = .82 + .18 * ((j * 5) % n) / (n - 1)
            k = len(verts)
            verts += [lo[j], lo[q], hi[q], hi[j], hi[j], hi[q], tip]
            tone += [tones[0] * shine, tones[0] * shine, tones[1] * shine, tones[1] * shine, tones[2] * shine, tones[2] * shine, 1.0]
            f += [(k, k + 1, k + 2), (k, k + 2, k + 3), (k + 4, k + 5, k + 6)]
        verts = np.array(verts)
        f = outward(verts, f, (base + tip) / 2)
        return s.mesh(verts, f, mat, tone, flat=True)

    def disc(s, c, r, mat, n=8, up=(0, 1, 0), tone=1.0, squash=1.0, spin=0.0, dome=0.0, star=None):
        c, up = V(*c), unit(up)
        a, b = frame(up)
        k = lambda i: (star[i % len(star)] if star else 1.0)
        v = np.array([c + up * dome] + [c + (a * math.cos(TAU * i / n + spin) + b * math.sin(TAU * i / n + spin) * squash) * r * k(i) for i in range(n)])
        f = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)]
        if np.cross(v[1] - v[0], v[2] - v[0]) @ up < 0:
            f = [t[::-1] for t in f]
        return s.mesh(v, f, mat, tone, np.tile(up, (len(v), 1)), ao=.4)

    # -------------------------------------------------------------- finish
    def tris(s):
        return sum(len(p['f']) for p in s.parts)

    def size(s):
        v = np.vstack([p['v'] for p in s.parts])
        return v.min(0), v.max(0)

    def light(s, rays=48, ground=True):
        """Multiplies every corner's tone by how much sky it sees."""
        verts, polys, base = [], [], 0
        for p in s.parts:
            verts += [Vector(x) for x in p['v']]
            polys += [tuple(int(i) + base for i in t) for t in p['f']]
            base += len(p['v'])
        lo, hi = s.size()
        reach = max(.12, float(np.linalg.norm(hi - lo)) * .34)
        tree = BVHTree.FromPolygons(verts, polys, all_triangles=True)
        dirs = []
        for i in range(rays):
            y = 1 - (i + .5) / rays
            t = i * 2.399963
            q = math.sqrt(1 - y * y)
            dirs.append(V(q * math.cos(t), y, q * math.sin(t)))
        dirs = np.array(dirs)
        for p in s.parts:
            if p['ao'] <= 0:
                continue
            seen = {}
            for i, (v, n) in enumerate(zip(p['v'], p['n'])):
                key = tuple(np.round(np.concatenate([v, n]), 3))
                if key not in seen:
                    a, b = frame(n)
                    hit = total = 0.0
                    at = Vector(v + n * reach * .035)
                    for d in dirs:
                        w = a * d[0] + n * d[1] + b * d[2]
                        k = d[1]
                        total += k
                        got = tree.ray_cast(at, Vector(w), reach)
                        if got[0] is not None:
                            hit += k * (1 - got[3] / reach) ** .7
                        elif ground and w[1] < 0 and at.y / max(1e-6, -w[1]) < reach:
                            hit += k * .55
                    seen[key] = 1 - hit / total
                p['t'][i] *= 1 - p['ao'] * (1 - seen[key]) * .85
        return s


def outward(verts, faces, centre):
    out = []
    for t in faces:
        a, b, c = verts[t[0]], verts[t[1]], verts[t[2]]
        out.append(t if np.cross(b - a, c - a) @ ((a + b + c) / 3 - np.asarray(centre)) >= 0 else t[::-1])
    return out


# ==================================================================== the file
def read_glb(path):
    with open(path, 'rb') as fh:
        data = fh.read()
    n = struct.unpack_from('<I', data, 12)[0]
    doc = json.loads(data[20:20 + n])
    at = 20 + n
    size = struct.unpack_from('<I', data, at)[0]
    return doc, bytearray(data[at + 8:at + 8 + size])


def read(doc, blob, i):
    a = doc['accessors'][i]
    view = doc['bufferViews'][a['bufferView']]
    kind, width = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}[a['componentType']], {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]
    at, step = view.get('byteOffset', 0) + a.get('byteOffset', 0), view.get('byteStride', 0) or np.dtype(kind).itemsize * width
    rows = np.array([np.frombuffer(bytes(blob[at + step * k:at + step * k + np.dtype(kind).itemsize * width]), kind) for k in range(a['count'])])
    return rows.reshape(-1) if width == 1 else rows


def turned(q):
    """The matrix of a glTF rotation."""
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def swap(path, pieces, materials, single=()):
    """Puts `pieces` into the (plain) GLB at `path` under their names and drops what nothing uses any more.

    A piece with `graft` = {material: smallest area} grows on the model already there: that model loses those materials'
    triangles from that size up (0: all of them) and keeps the rest."""
    doc, blob = read_glb(path)
    names = {m['name']: i for i, m in enumerate(doc['materials'])}

    def material(name):
        if name not in names:
            names[name] = len(doc['materials'])
            doc['materials'].append(dict(name=name, pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=.55)))
        if name in materials:
            colour, _, glow = materials[name]
            m = doc['materials'][names[name]]
            if name in single:
                m.pop('doubleSided', None)
            if colour is None:  # keeps the look (and glow) it has in the file
                return names[name]
            m.setdefault('pbrMetallicRoughness', {})['baseColorFactor'] = linear(colour) + [1]
            m['pbrMetallicRoughness'].setdefault('metallicFactor', 0)
            if glow:
                m['emissiveFactor'] = [c * glow for c in linear(colour)]
        return names[name]

    def put(arr, target, ctype, kind, **more):
        while len(blob) % 4:
            blob.append(0)
        doc['bufferViews'].append(dict(buffer=0, byteOffset=len(blob), byteLength=arr.nbytes, target=target, **({'byteStride': more.pop('stride')} if 'stride' in more else {})))
        blob.extend(arr.tobytes())
        doc['accessors'].append(dict(bufferView=len(doc['bufferViews']) - 1, componentType=ctype, count=arr.size if kind == 'SCALAR' else len(arr), type=kind, **more))
        return len(doc['accessors']) - 1
    for piece in pieces:
        node = next((n for n in doc['nodes'] if n.get('name') == piece.name), None)
        if node is None:
            node = dict(name=piece.name)
            doc['nodes'].append(node)
            doc['scenes'][0]['nodes'].append(len(doc['nodes']) - 1)
        above = [node]
        if 'mesh' not in node and len(node.get('children', [])) == 1:
            node = doc['nodes'][node['children'][0]]
            above.append(node)
        spin = np.eye(3)
        if piece.graft is not None:  # the old model may stand turned under its name: write in its own axes
            assert not any(k in n for n in above for k in ('translation', 'scale', 'matrix')), above
            for n in above:
                spin = spin @ turned(n.get('rotation', (0, 0, 0, 1)))
        prims, groups = [], {}
        for p in piece.parts:
            groups.setdefault(p['m'], []).append(p)
        for name, parts in groups.items():
            shade = np.array(SHADE[materials[name][1]])
            keys, index, pos, nor, col = {}, [], [], [], []
            for p in parts:
                t = np.clip(p['t'], 0, 1)[:, None]
                pv, pn = np.round(p['v'] @ spin, 3), p['n'] @ spin
                rgb = np.minimum(255, np.round((shade + (1 - shade) * t ** 1.25) * 255 / 8) * 8).astype(int)  # 32 steps pack well and look the same
                for tri in p['f']:
                    for i in tri:
                        n8 = np.clip(np.round(pn[i] * 127), -127, 127).astype(int)
                        k = (*np.round(pv[i], 4), *n8, *rgb[i])
                        if k not in keys:
                            keys[k] = len(pos)
                            pos.append(pv[i])
                            nor.append(pn[i])
                            col.append([*rgb[i], 255])
                        index.append(keys[k])
            pos = np.array(pos, np.float32)
            prims.append(dict(material=material(name), indices=put(np.array(index, np.uint16), 34963, 5123, 'SCALAR'), attributes=dict(
                POSITION=put(pos, 34962, 5126, 'VEC3', min=pos.min(0).tolist(), max=pos.max(0).tolist()),
                NORMAL=put(np.array(nor, np.float32), 34962, 5126, 'VEC3'),
                COLOR_0=put(np.array(col, np.uint8), 34962, 5121, 'VEC4', normalized=True))))
        if piece.graft is not None:
            for old in doc['meshes'][node['mesh']]['primitives']:
                least = piece.graft.get(doc['materials'][old['material']]['name'])
                if least is None:
                    prims.append(old)
                elif least > 0:
                    pos, idx = (read(doc, blob, old[k] if k == 'indices' else old['attributes'][k]) for k in ('POSITION', 'indices'))
                    tri = idx.reshape(-1, 3)
                    area = np.linalg.norm(np.cross(pos[tri[:, 1]] - pos[tri[:, 0]], pos[tri[:, 2]] - pos[tri[:, 0]]), axis=1) / 2
                    prims.append({**old, 'indices': put(tri[area < least].reshape(-1).astype(np.uint16), 34963, 5123, 'SCALAR')})
        doc['meshes'].append(dict(name=piece.name, primitives=prims))
        if piece.graft is None:
            for n in above:
                for k in ('translation', 'rotation', 'scale', 'matrix'):
                    n.pop(k, None)
        node['mesh'] = len(doc['meshes']) - 1
    # What nothing uses goes: meshes, then their accessors, views and bytes, then materials.
    def prune(key, used):
        used = sorted(used)
        doc[key] = [doc[key][i] for i in used]
        return {old: new for new, old in enumerate(used)}
    ids = prune('meshes', {n['mesh'] for n in doc['nodes'] if 'mesh' in n})
    for n in doc['nodes']:
        if 'mesh' in n:
            n['mesh'] = ids[n['mesh']]
    prims = [p for m in doc['meshes'] for p in m['primitives']]
    ids = prune('materials', {p['material'] for p in prims if 'material' in p})
    for p in prims:
        p['material'] = ids[p['material']]
    ids = prune('accessors', {a for p in prims for a in [p['indices'], *p['attributes'].values()]})
    for p in prims:
        p['indices'] = ids[p['indices']]
        p['attributes'] = {k: ids[a] for k, a in p['attributes'].items()}
    # Each accessor alone in a tight view of its own: only those can be packed (art/compress-models.mjs).
    views, out = [], bytearray()
    for a in doc['accessors']:
        view = doc['bufferViews'][a['bufferView']]
        row = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4}[a['componentType']] * {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
        step, at = view.get('byteStride', row), view.get('byteOffset', 0) + a.pop('byteOffset', 0)
        wide = row if view.get('target') == 34963 else row + (-row % 4)
        a['bufferView'] = len(views)
        views.append(dict(buffer=0, byteOffset=len(out), byteLength=wide * a['count'], target=view.get('target', 34962), **({'byteStride': wide} if wide != row else {})))
        for k in range(a['count']):
            out += blob[at + step * k:at + step * k + row] + b'\0' * (wide - row)
        while len(out) % 4:
            out.append(0)
    doc['bufferViews'] = views
    doc['buffers'] = [dict(byteLength=len(out))]
    js = json.dumps(doc, separators=(',', ':')).encode()
    js += b' ' * (-len(js) % 4)
    with open(path, 'wb') as fh:
        fh.write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(out)))
        fh.write(struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(out), 0x004E4942) + bytes(out))
