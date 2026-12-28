"""Zoo Garden creatures: everything the explorer meets in the wild, sculpted as one smooth skinned body each.

The designs are in creatures_home.py and creatures_away.py (planets), creatures_titans.py, creatures_vault.py, creatures_story.py and creatures_pets.py (the first seven companions); sculpt.py turns a design into triangles, colours and bone
weights. One creature is one mesh with one material, so it costs one draw (plus its outline and its shadow) however many
legs, jaws and tails it has. See CONTRACT.md, "Creatures".

Run from the repository root (parts of the list can run at the same time):

    blender -b --factory-startup --python art/blender/kit/sculpt_creatures.py -- [--only wolf,bear] [--set home]
    blender -b --factory-startup --python art/blender/kit/sculpt_creatures.py -- --pack [--set night,morning] [--models DIR]

The first form writes one `<id>.pickle` per creature to art/generated/kit/creatures; `--pack` joins them into
creatures.glb (home), creatures-guards.glb (its four guardians), creatures-<planet>.glb, creatures-titan-<planet>.glb (one titan each) creatures-vault.glb, creatures-night.glb and creatures-morning.glb (the people of the story)
and pets.glb in public/assets/models. Then `npm run art:compress`.
"""
import os
import pickle
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import sculpt  # noqa: E402
import creatures_away  # noqa: E402
import creatures_home  # noqa: E402
import creatures_pets  # noqa: E402
import creatures_story  # noqa: E402
import creatures_titans  # noqa: E402
import creatures_vault  # noqa: E402

REPO = os.path.normpath(os.path.join(HERE, '..', '..', '..'))
OUT = os.path.join(REPO, 'art', 'generated', 'kit', 'creatures')
MODELS = os.path.join(REPO, 'public', 'assets', 'models')
SETS = {'home': creatures_home.HOME, 'guards': creatures_home.GUARDS, **creatures_away.SETS, 'vault': creatures_vault.VAULT, 'night': creatures_story.NIGHT, 'morning': creatures_story.MORNING, 'pets': creatures_pets.PETS, **{'titan-' + p: [m] for p, m in creatures_titans.TITANS.items()}}


def option(name, default=''):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default


def stash(planet, c):
    """A creature's working file (the companion `bunny` and the candy planet's share a name)."""
    return os.path.join(OUT, ('companion-' if planet == 'pets' else '') + c.id + '.pickle')


def main():
    os.makedirs(OUT, exist_ok=True)
    sets = option('--set').split(',') if '--set' in sys.argv else SETS
    if '--pack' in sys.argv:
        for planet, makers in SETS.items():
            if planet not in sets:
                continue
            pairs = [(m(), stash(planet, m())) for m in makers]
            pairs = [(c, pickle.load(open(p, 'rb'))) for c, p in pairs if os.path.exists(p)]
            name = {'home': 'creatures.glb', 'pets': 'pets.glb'}.get(planet, 'creatures-%s.glb' % planet)
            sculpt.write_glb(os.path.join(option('--models', MODELS), name), [g for _, g in pairs], [c for c, _ in pairs])
            print('PACK', name, [(c.id, len(g['index']) // 3, len(c.names)) for c, g in pairs])
        return
    only = option('--only').split(',') if '--only' in sys.argv else None
    for planet, makers in SETS.items():
        if planet not in sets:
            continue
        for m in makers:
            c = m()
            if only and c.id not in only:
                continue
            t = time.time()
            g = c.build(sculpt.blender_reduce)
            lo, hi = g['p'].min(0), g['p'].max(0)
            print('MADE %-14s %5d tris %5d corners %2d bones  %.2f x %.2f x %.2f m, lowest %.2f  %.1fs' % (c.id, len(g['index']) // 3, len(g['p']), len(c.names), *(hi - lo), lo[1], time.time() - t), flush=True)
            pickle.dump(g, open(stash(planet, c), 'wb'))


main()
