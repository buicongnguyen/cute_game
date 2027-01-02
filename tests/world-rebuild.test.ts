// A world is taken down and built again many times in one visit (a bed bought online, a trip, a new planet). What the
// explorer brings along must survive it, and so must the other explorers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { KitLibrary } from '../src/assets.ts';
import { loadBodies } from '../src/creature-art.ts';
import { babyPet, FIRST_PETS } from '../src/pet-body.ts';
import { World } from '../src/world.ts';
import { newGame } from '../src/model.ts';
import { creatureScene } from './support/creature-kit.ts';
import { EnvironmentSimulation, createEnvironmentLayout } from '../src/environments.ts';

const kit = new KitLibrary(['pets.glb'], creatureScene); await kit.load(); await loadBodies();

/** A world without a canvas: what the browser would supply is left out. */
function world() {
  const w = Object.assign(Object.create(World.prototype), {
    state: newGame(), scene: new T.Scene(), camera: new T.PerspectiveCamera(40, 1, .5, 300), root: new T.Group(), player: new T.Group(), companion: new T.Group(), companion2: new T.Group(),
    position: new T.Vector3(0, 0, -4.4), destination: null, route: [], selected: null, obstacles: [], entities: [], enemies: [], plotMeshes: [], cropSignatures: [],
    particles: [], keys: new Set<string>(), facing: 0, time: 0, planet: 'home', hazardTimer: 0, zoom: 1, remoteRoot: new T.Group(),
    marker: new T.Mesh(), ring: new T.Mesh(), cameraTarget: new T.Vector3(), sun: new T.DirectionalLight(), raycaster: new T.Raycaster(),
    onInteract() {}, onAttackEnemy() {}, onDamage() {}, onZone() {}, resize() {}, authoritativeAction() {},
  }) as any;
  w.environment = new EnvironmentSimulation(createEnvironmentLayout('home')); w.scene.add(w.root); return w;
}
const pose = { id: 'a', x: 5, z: 5, facing: 0, y: 0, planet: 'home', gear: {}, color: '#88aaff' };

test('a companion with bones keeps them when the world is built again', () => {
  const w = world(), skeletons: T.Skeleton[] = []; w.companion = babyPet(FIRST_PETS[0], kit); w.root.add(w.companion);
  w.companion.traverse((o: T.Object3D) => { if (o instanceof T.SkinnedMesh) skeletons.push(o.skeleton); }); assert.ok(skeletons.length);
  let disposed = 0; for (const s of skeletons) { const old = s.dispose.bind(s); s.dispose = () => { disposed++; old(); }; }
  for (let i = 0; i < 2; i++) { try { w.build('home'); } catch { /* the parts that need a page come after the old root is gone */ } assert.equal(disposed, 0, 'its bones are not thrown away'); }
});

test('another explorer\'s arms come down after a swim, and both pets stay after a change of clothes', () => {
  const w = world(); w.addRemotePlayer('a', pose); const mesh = w.remotePlayers.get('a').mesh, arms = ['arm-left', 'arm-right'].map(n => mesh.getObjectByName(n)); w.animateRemotes(1 / 60); const rest = arms.map(a => a.rotation.z);
  arms[0].rotation.set(-2.2, 0, -.9); arms[1].rotation.set(-2.2, 0, .9); for (let i = 0; i < 300; i++) w.animateRemotes(1 / 60);
  arms.forEach((a, i) => assert.ok(Math.abs(a.rotation.z - rest[i]) < .02, `arm ${i} rests`));
  const pets = () => w.remotePlayers.get('b').mesh.children.filter((o: T.Object3D) => o.name === 'remote-pet').length, two = { ...pose, id: 'b', gear: { pet: FIRST_PETS[0] }, pets: [FIRST_PETS[1]] };
  w.addRemotePlayer('b', two); assert.equal(pets(), 2); w.updateRemotePlayer('b', { ...two, gear: { ...two.gear, hat: 'hat_cowboy' } }); assert.equal(pets(), 2);
});

test('a creature the server wakes up again starts afresh', () => {
  const w = world(), e: any = { id: 'home:enemy:1', hp: 0, maxHp: 10, fled: true, enraged: true, x: 30, z: 30, homeX: 50, homeZ: 50, mesh: new T.Group(), respawn: 1 }; w.enemies = [e];
  w.applyAuthoritativeEnemyHealth({ id: e.id, hp: 10, maxHp: 10, respawn: 0, x: 50, z: 50 }); assert.equal(e.hp, 10); assert.ok(!e.fled && !e.enraged);
});
