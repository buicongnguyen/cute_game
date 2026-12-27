import { MORNING, NIGHT } from '../src/story/actor.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import * as T from 'three';
import { flashMaterialsOf } from '../src/flash-materials.ts';
import { KitLibrary } from '../src/assets.ts';
import { CREATURE_FILES, creatureArt, creatureFile, creatureKit, loadBodies, moverOf, planetCreatures } from '../src/creature-art.ts';
import { MOVES } from '../src/creatures/moves.ts';
import { ENEMY_TYPES } from '../src/enemy-types.ts';
import { TITANS } from '../src/titan-content.ts';
import { PLANETS } from '../src/content.ts';
import { World } from '../src/world.ts';
import { newGame } from '../src/model.ts';
import { EnvironmentSimulation, createEnvironmentLayout } from '../src/environments.ts';
import { creatureScene, fillCreatureKit, realCreatures } from './support/creature-kit.ts';

const kit = await realCreatures(), WILD = Object.keys(ENEMY_TYPES).filter(id => !Object.hasOwn(TITANS, id) && !id.startsWith('dg_'));
type Body = { bones: [string, number, number, number, number][]; tips: Record<string, number[]> };

test('every wild creature has one skinned body with the bones its movement needs, within its triangle budget', () => {
  for (const id of WILD) {
    const def = ENEMY_TYPES[id], parts = kit.parts(id); assert.ok(parts, `${id} is in the files`); assert.equal(parts.length, 1, `${id}: one mesh, one draw`); assert.ok(MOVES[id], `${id} knows how to move`);
    const g = parts[0].geometry, body = g.userData.body as Body, triangles = g.index!.count / 3, names = body.bones.map(b => b[0]);
    assert.ok(triangles >= 900 && triangles <= (def.boss ? 5100 : 2800), `${id}: ${triangles} triangles`);
    assert.ok(names.length <= 36, `${id}: ${names.length} bones`); assert.equal(new Set(names).size, names.length, `${id}: a name twice`);
    body.bones.forEach(([name, parent], i) => assert.ok(parent < i, `${id}.${name}: a bone comes after the one it hangs on`));
    const skin = g.getAttribute('skinIndex'), weight = g.getAttribute('skinWeight'), used = new Set<number>();
    for (let i = 0; i < skin.count; i++) { let sum = 0; for (let k = 0; k < 4; k++) { const w = weight.getComponent(i, k); sum += w; if (w > 0) used.add(skin.getComponent(i, k)); } assert.ok(Math.abs(sum - 1) < .02, `${id}: corner ${i} hangs on ${sum}`); }
    assert.ok(Math.max(...used) < names.length, `${id}: a corner on a bone that is not there`);
    g.computeBoundingBox(); assert.ok(g.boundingBox!.min.y > -.15 && (def.flying || g.boundingBox!.min.y < .15), `${id} stands on the ground (${g.boundingBox!.min.y.toFixed(2)})`);
  }
});

test('home\'s common creatures come with the first visit, its guardians, every other planet\'s, each titan and the Vault\'s on their own', () => {
  assert.equal(CREATURE_FILES.length, 20);
  const name = (url?: string) => url?.split('/').pop()!.split('?')[0], disk = readdirSync(new URL('../public/assets/models', import.meta.url)).filter(f => f.startsWith('creatures')).sort();
  assert.deepEqual([...CREATURE_FILES, NIGHT, MORNING].map(name).sort(), disk, 'no file without a use, no use without a file');
  for (const id of PLANETS.home.bosses) if (!Object.hasOwn(TITANS, id)) assert.equal(name(creatureFile(id)), 'creatures-guards.glb');
  assert.equal(name(planetCreatures('home')), 'creatures.glb'); assert.equal(name(planetCreatures('ice')), 'creatures-ice.glb');
  for (const [id, planet] of Object.entries(PLANETS)) for (const type of new Set(planet.spawns.map(s => s[0]))) { const file = creatureFile(type); if (file) assert.ok([planetCreatures(id), creatureKit && planetCreatures('home')].includes(file), `${type} on ${id} is in ${name(file)}`); }
  assert.equal(name(creatureFile('titan_whale')), 'creatures-titan-cloud.glb', 'a titan has a file of its own'); assert.equal(name(creatureFile('dg_owl')), 'creatures-vault.glb'); assert.equal(creatureFile('nobody'), undefined);
  const size = (f: string) => statSync(new URL('../public/assets/models/' + f, import.meta.url)).size; for (const f of disk) assert.ok(size(f) < (f.includes('titan') ? 60_000 : f.includes('vault') ? 320_000 : 180_000), `${f}: ${size(f)} bytes`);
});

test('a creature is one body and its outline: the shape is shared, the bones are its own', () => {
  const a = creatureArt('wolf', kit)!, b = creatureArt('wolf', kit)!, mesh = (g: T.Group) => g.children[0] as T.SkinnedMesh;
  const meshes: T.Mesh[] = []; a.traverse(o => { if (o instanceof T.Mesh) meshes.push(o); }); assert.equal(meshes.length, 2);
  assert.equal(mesh(a).geometry, mesh(b).geometry); assert.equal(mesh(a).geometry.userData.sharedKit, true, 'the world never disposes it'); assert.equal(mesh(a).material, mesh(b).material);
  assert.notEqual(mesh(a).skeleton, mesh(b).skeleton); assert.notEqual(moverOf(a), moverOf(b));
  assert.equal((a.userData.outlines as T.Mesh[]).length, 1);
});

test('no body while the file or the code is missing: the world shows a stand-in in the creature\'s colours', async () => {
  const missing = new KitLibrary(['creatures.glb'], async () => { throw new Error('offline'); });
  assert.equal(creatureArt('boar', missing), null, 'not loaded yet'); await missing.load(); assert.equal(creatureArt('boar', missing), null, 'the file is missing');
  assert.equal(creatureArt('nobody', kit), null);
});

function world() {
  const w = Object.assign(Object.create(World.prototype), {
    state: newGame(), scene: new T.Scene(), camera: new T.OrthographicCamera(-3, 3, 3, -3, .1, 20),
    root: new T.Group(), player: new T.Group(), companion: new T.Group(), position: new T.Vector3(),
    destination: null, route: [], selected: null, obstacles: [], entities: [], enemies: [], plotMeshes: [], cropSignatures: [],
    particles: [], keys: new Set<string>(), facing: 0, time: 0, planet: 'home', hazardTimer: 0,
    marker: new T.Mesh(), ring: new T.Mesh(), cameraTarget: new T.Vector3(), sun: new T.DirectionalLight(), raycaster: new T.Raycaster(),
    onInteract() {}, onAttackEnemy() {}, onDamage() {}, onZone() {},
  }) as World;
  w.environment = new EnvironmentSimulation(createEnvironmentLayout('home'));
  return w;
}

test('creatures that spawned before their file arrived get their body in place, keeping their entity, pose and scale', async () => {
  const w = world(), boar = w.spawnSpecies('boar', 40, 0, 0)!, bear = w.spawnSpecies('bear', 44, 0, 1)!, root = boar.mesh, scale = root.scale.x;
  assert.equal(root.userData.creatureArt, false, 'a stand-in until the file is there'); assert.equal(moverOf(root), undefined);
  await fillCreatureKit([planetCreatures('home')]); // the first visit's file only
  w.update(.025, true, false);
  root.rotation.y = 1.2; boar.hp = 30; const at = root.position.clone();
  w.restyleCreatures();
  assert.equal(boar.mesh, root, 'same entity root'); assert.equal(root.userData.creatureArt, true); assert.ok(moverOf(root), 'and what moves it');
  assert.equal(root.rotation.y, 1.2); assert.ok(root.position.equals(at)); assert.equal(root.scale.x, scale); assert.equal(boar.hp, 30);
  const parts = root.userData.flashMeshes as T.Mesh[]; // hit flash copies are made on the first hit (flash-materials.ts), so the parts are what must point at the new body
  assert.ok(parts.length >= 1 && parts.every(m => { let p: T.Object3D | null = m; while (p && p !== root) p = p.parent; return p === root; }), 'a hit flashes the new body');
  assert.ok(flashMaterialsOf(root).length >= 1 && flashMaterialsOf(root).every(m => parts.some(p => p.material === m)));
  assert.equal((root.userData.outlines as T.Mesh[]).length, 1);
  assert.equal(bear.mesh.userData.creatureArt, false, 'a guardian waits for its own file');
  w.update(.025, true, false);
  assert.equal(w.spawnSpecies('boar', 48, 0, 2)!.mesh.userData.creatureArt, true, 'the next one has it straight away');
});

test('the colours of a file are screen colours, turned into light once', async () => {
  await loadBodies(); const fresh = new KitLibrary(['creatures.glb'], creatureScene); await fresh.load(); const g = fresh.parts('frog')![0].geometry, before = g.getAttribute('color').getX(0);
  creatureArt('frog', fresh); const once = g.getAttribute('color').getX(0); creatureArt('frog', fresh); assert.equal(g.getAttribute('color').getX(0), once);
  assert.ok(Math.abs(once - new T.Color().setRGB(before, 0, 0, T.SRGBColorSpace).r) < .005);
});

test('the sculpting scripts list the same creatures the game asks for', () => {
  const src = ['creatures_home.py', 'creatures_away.py'].map(f => readFileSync(new URL('../art/blender/kit/' + f, import.meta.url), 'utf8')).join('\n');
  for (const id of WILD) assert.ok(src.includes(`Creature('${id}'`) || src.includes(`'${id}'`), id);
});
