"""Zoo Garden people: the villagers of people.py, sculpted into people.glb. See CONTRACT.md, "People".

Run from the repository root (people can be made at the same time):

    blender -b --factory-startup --python art/blender/kit/sculpt_people.py -- [--only pepper]
    blender -b --factory-startup --python art/blender/kit/sculpt_people.py -- --pack [--models DIR]

The first form writes `person-<id>.pickle` to art/generated/kit/creatures; `--pack` joins them into people.glb in
public/assets/models. Then `npm run art:compress`.

`--heads [boy]` makes the explorer's four heads (people.HEADS) into art/generated/kit/hero-heads.glb; art/put-hero-heads.mjs puts
them on the explorer's files.

The file holds one node per person with the explorer's tree under it: body, head (with head-leaf and the three faces
mood-calm, mood-worry and mood-joy), arm-left, arm-right (with hand-left, hand-right) and both legs. Every part is a rigid mesh
about its own joint; its corners carry the finished colours as sRGB bytes, like the creatures'.
"""
import json
import os
import pickle
import struct
import sys
import time

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import people  # noqa: E402
import sculpt  # noqa: E402

REPO = os.path.normpath(os.path.join(HERE, '..', '..', '..'))
OUT = os.path.join(REPO, 'art', 'generated', 'kit', 'creatures')
MODELS = os.path.join(REPO, 'public', 'assets', 'models')
ON_HEAD = ('head-leaf',) + tuple('mood-' + m for m in people.MOODS)


def option(name, default=''):
    return (sys.argv[sys.argv.index(name) + 1:] or [default])[0] if name in sys.argv else default


def drawing(c):
    """A part that is only flat shapes (a face): no volumes to walk through."""
    p, n, col, index = [], [], [], []
    for m in c.solid:
        v, f = np.asarray(m['v'], float), np.array(m['f'])
        want = np.asarray(m['n'] if m['n'] is not None else np.tile([0, 0, 1.0], (len(v), 1)), float)
        fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
        back = (fn * want[f[:, 0]]).sum(1) < 0
        f[back] = f[back][:, ::-1]
        f = f[np.linalg.norm(fn, axis=1) > 1e-10]
        index += [len(p) + int(i) for i in f.reshape(-1)]
        p += list(v)
        n += list(want)
        col += [c.colours[m['c']]] * len(v)
    return dict(p=np.array(p), n=np.array(n), c=np.array(col), index=np.array(index, np.uint32))


def made(c):
    return c.build(sculpt.blender_reduce) if c.vols else drawing(c)


def joined(parts):
    """One drawing out of several."""
    n = np.cumsum([0] + [len(g['p']) for g in parts.values()])
    return dict(index=np.concatenate([np.asarray(g['index']).reshape(-1) + k for g, k in zip(parts.values(), n)]), **{key: np.concatenate([np.asarray(g[key], float) for g in parts.values()]) for key in 'pnc'})


def write(path, folk):
    J = dict(asset=dict(version='2.0', generator='Zoo Garden sculpt_people.py'), extensionsUsed=['KHR_mesh_quantization'],
             extensionsRequired=['KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[],
             materials=[dict(name='Person colours', pbrMetallicRoughness=dict(baseColorFactor=[1, 1, 1, 1], metallicFactor=0, roughnessFactor=.5))],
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

    def node(name, at, children=(), g=None):
        entry = dict(name=name, translation=[round(float(x), 5) for x in at])
        children = list(children)
        if g is not None:
            used, index = np.unique(g['index'], return_inverse=True)
            p = (np.asarray(g['p'])[used] - people.PIVOTS['head' if name in ON_HEAD else name]).astype(np.float32)
            n = np.zeros((len(p), 4), np.int8)
            nn = np.asarray(g['n'], float)[used]
            nn = np.where(np.linalg.norm(nn, axis=1, keepdims=True) < .5, [0, 1, 0], nn)
            n[:, :3] = np.clip(np.round(nn * 127), -127, 127)
            rgba = np.concatenate([np.round(np.clip(np.asarray(g['c'])[used], 0, 1) * 255).astype(np.uint8), np.full((len(p), 1), 255, np.uint8)], 1)
            J['meshes'].append(dict(name=name, primitives=[dict(material=0, indices=put(index.reshape(-1).astype(np.uint16), 34963, 5123, 'SCALAR'), attributes=dict(
                POSITION=put(p, 34962, 5126, 'VEC3', bounds=(p.min(0).tolist(), p.max(0).tolist())), NORMAL=put(n, 34962, 5120, 'VEC3', True, 4),
                COLOR_0=put(rgba, 34962, 5121, 'VEC4', True)))]))
            J['nodes'].append(dict(name=name + '-skin', mesh=len(J['meshes']) - 1))
            children.append(len(J['nodes']) - 1)
        if children:
            entry['children'] = children
        J['nodes'].append(entry)
        return len(J['nodes']) - 1

    P = people.PIVOTS
    for who, parts in folk.items():
        if 'body' not in parts:  # a head of the explorer's
            J['scenes'][0]['nodes'].append(node(who, (0, 0, 0), [node('head', (0, 0, 0), g=joined(parts))]))
            continue
        head = node('head', P['head'], [node(k, (0, 0, 0), g=parts[k]) for k in ON_HEAD], parts['head'])
        kids = [node('body', P['body'], g=parts['body']), head]
        for side in ('left', 'right'):
            hand = node('hand-' + side, np.subtract(P['hand-' + side], P['arm-' + side]))
            kids += [node('arm-' + side, P['arm-' + side], [hand], parts['arm-' + side]), node('leg-' + side, P['leg-' + side], g=parts['leg-' + side])]
        J['scenes'][0]['nodes'].append(node(who, (0, 0, 0), kids))
    while len(data) % 4:
        data.append(0)
    J['buffers'].append(dict(byteLength=len(data)))
    js = json.dumps(J, separators=(',', ':')).encode()
    js += b' ' * (-len(js) % 4)
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(data)))
        f.write(struct.pack('<II', len(js), 0x4E4F534A) + js)
        f.write(struct.pack('<II', len(data), 0x004E4942) + bytes(data))


def main():
    os.makedirs(OUT, exist_ok=True)
    stash = lambda who: os.path.join(OUT, 'person-%s.pickle' % who)
    if '--heads' in sys.argv:
        for who in [option('--heads')] if option('--heads') in people.HEADS else people.HEADS:
            pickle.dump({k: made(c) for k, c in people.HEADS[who]().items()}, open(stash('head-' + who), 'wb'))
        heads = {who: pickle.load(open(stash('head-' + who), 'rb')) for who in people.HEADS if os.path.exists(stash('head-' + who))}
        write(os.path.join(REPO, 'art', 'generated', 'kit', 'hero-heads.glb'), heads)
        print('HEADS', {who: {k: len(g['index']) // 3 for k, g in parts.items()} for who, parts in heads.items()})
        return
    if '--pack' in sys.argv:
        folk = {who: pickle.load(open(stash(who), 'rb')) for who in people.PEOPLE}
        write(os.path.join(option('--models', MODELS), 'people.glb'), folk)
        print('PACK people.glb', {who: sum(len(g['index']) // 3 for k, g in parts.items() if k not in ('mood-worry', 'mood-joy')) for who, parts in folk.items()})
        return
    for who in option('--only', ','.join(people.PEOPLE)).split(','):
        t, parts = time.time(), {}
        for k, c in people.PEOPLE[who]().items():
            parts[k] = made(c)
        pickle.dump(parts, open(stash(who), 'wb'))
        print('MADE', who, {k: len(g['index']) // 3 for k, g in parts.items()}, '%.1fs' % (time.time() - t), flush=True)


main()
