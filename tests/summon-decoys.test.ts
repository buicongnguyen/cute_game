// Summons creatures can fight (combat.ts SUMMON_HP): the ninja's paper doll draws attacks, every hittable summon has hit
// points and pops at 0, the server shares only checked decoys (shareableDecoys). World-level checks use the real World with
// real Three objects (no WebGL).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { CombatSimulation, DZ, DECOY, SUMMON_HP, shareableDecoys, decoyPoint, type CombatEffect, type CombatTarget, type DecoyPose } from '../src/combat.ts';
import { World } from '../src/world.ts';
import { newGame } from '../src/model.ts';
import { EnvironmentSimulation, createEnvironmentLayout } from '../src/environments.ts';
import { makeSummon, summonHealth } from '../src/summon-art.ts';

function arena(targets: CombatTarget[] = [{ id: 'a', x: 0, z: 3, hp: 1e6, maxHp: 1e6, radius: .5, facing: Math.PI }]) {
  const p = { x: 0, z: 0 }, effects: CombatEffect[] = [], hits: { id: string; amount: number }[] = [], statuses: { id: string; kind: string; d: number }[] = [];
  let facing = 0;
  const sim = new CombatSimulation({ position: () => p, facing: () => facing, face: a => { facing = a; }, targets: () => targets, weapon: () => ({ kind: 'fist' }), stats: () => ({ attack: 10, critChance: 0, maxHp: 200 }),
    move: (x, z) => { p.x += x; p.z += z; }, hit: (tg, h) => { hits.push({ id: tg.id, amount: h.amount }); tg.hp -= h.amount; return h.amount; },
    effect: e => effects.push(e), status: (tg, kind, d) => statuses.push({ id: tg.id, kind, d }) }, () => .5);
  const run = (seconds: number) => { for (let i = 0; i < seconds * 40; i++) sim.update(.025); };
  return { sim, p, effects, hits, statuses, targets, run };
}

test('the paper doll: one of it, 60% of your health, taunting; a new one takes the place of the old', () => {
  const a = arena(); assert.equal(a.sim.disguise('dz_ninja', 1), true);
  const doll = a.sim.allies[0]; assert.equal(a.sim.allies.length, 1); assert.equal(doll.maxHp, 120, '60% of 200'); assert.equal(doll.hp, 120);
  assert.deepEqual(a.sim.decoys().map(d => [d.kind, d.taunt]), [['doll', true]]);
  a.run(1); a.sim.disguise('dz_ninja', 1); assert.equal(a.sim.allies.length, 1); assert.notEqual(a.sim.allies[0].id, doll.id);
});

test('the doll takes the blows aimed at it; destroyed or out of time it bursts into confetti, once', () => {
  const near: CombatTarget = { id: 'near', x: 0, z: -1.5, hp: 1e6, maxHp: 1e6, radius: .5 }, a = arena([near]); a.sim.disguise('dz_ninja', 1); a.run(.5); a.sim.statuses.stealth = 0;
  const doll = a.sim.allies[0]; assert.equal(a.sim.hurtAlly(doll.id, 20), true); assert.equal(doll.hp, 100); assert.ok((doll.hurt ?? 0) > 0, 'a short flash after the blow'); assert.equal(a.hits.length, 0);
  a.effects.length = 0; a.sim.hurtAlly(doll.id, 500); assert.equal(a.sim.allies.length, 0, 'destroyed at 0');
  assert.ok(a.effects.some(e => e.look === 'poof' && e.x === doll.x && e.z === doll.z && e.radius === DZ.shadowswap.burst)); assert.deepEqual(a.hits, [{ id: 'near', amount: 10 }]);
  assert.equal(a.sim.hurtAlly(doll.id, 5), false, 'a gone doll cannot be hit again'); a.run(DZ.shadowswap.life); assert.equal(a.hits.length, 1, 'no second burst at the end of its time');
  // Left alone it bursts when its time runs out.
  const b = arena([{ ...near }]); b.sim.disguise('dz_ninja', 1); b.run(DZ.shadowswap.life - .2); assert.equal(b.hits.length, 0); b.run(.4); assert.equal(b.hits.length, 1); assert.equal(b.sim.allies.length, 0);
});

test('the sandbag wall has hit points; the broken wall gives no more cover', () => {
  const wall = arena([]); wall.sim.disguise('dz_army', 1); assert.equal(wall.sim.defenseBonus, DZ.sandbag.defence);
  const bags = wall.sim.allies[0]; assert.equal(bags.ring, DZ.sandbag.radius); assert.equal(bags.maxHp, Math.round(200 * SUMMON_HP.sandbag.hp)); assert.equal(wall.sim.decoys()[0].taunt, false, 'attacked only as the nearest target');
  wall.sim.hurtAlly(bags.id, 1e4); assert.equal(wall.sim.defenseBonus, 0, 'no cover once the wall falls'); assert.equal(wall.sim.allies.length, 0);
  // Online health from the server lands on the same summon.
  const t = arena([]); t.sim.disguise('dz_army', 1); const own = t.sim.allies[0]; t.sim.setAllyHp(own.id, 10); assert.equal(own.hp, 10); t.sim.setAllyHp(own.id, 0); assert.equal(t.sim.allies.length, 0);
  // The model shows it: a bar over it and a smaller, lower body as it weakens.
  const model = makeSummon('doll'); summonHealth(model, 'doll', .3, 0); const bar = model.getObjectByName('hp-bar')!; assert.ok(bar.visible); assert.ok(model.scale.y < 1);
  summonHealth(model, 'doll', 1, 0); assert.equal(bar.visible, false, 'no bar at full health');
});

test('server checks on shared decoys: at most four, decoys first, inside their lifetime, sane numbers', () => {
  const at = { x: 10, z: 10 }, doll = (id: number, x: number, z: number, life = 5): Partial<DecoyPose> => ({ id, kind: 'doll', x, z, hp: 30, maxHp: 50, life }), wall = (id: number, x: number): Partial<DecoyPose> => ({ id, kind: 'sandbag', x, z: 10, hp: 30, maxHp: 50, life: 5 });
  const list = [wall(1, 10), wall(2, 12), wall(3, 14), wall(4, 16), doll(5, 11.5, 10), doll(7, 10, 11, 99),
    { id: 8, kind: 'dragon', x: 10, z: 10, hp: 5, maxHp: 5, life: 1 }, { id: 9, kind: 'doll', x: NaN, z: 10, hp: 5, maxHp: 5, life: 1 }, { id: 10, kind: 'sandbag', x: 10, z: 10, hp: 0, maxHp: 5, life: 1 }];
  const shared = shareableDecoys(list, at);
  assert.equal(DECOY.max, 4); assert.deepEqual(shared.map(d => d.id), [5, 1, 2, 3], 'the decoy first, then the nearest walls; not the one past its lifetime, the unknown kind, NaN or no hit points');
  assert.equal(shared[0].taunt, true); assert.equal(shared[1].ring, DZ.sandbag.radius);
  // A hittable summon's strike point: its centre, or the nearest point of the sandbag ring.
  assert.deepEqual(decoyPoint({ x: 0, z: 0, ring: 2.6 }, { x: 10, z: 0 }), { x: 2.6, z: 0 });
});

// ---- The creatures' side (world.ts): who they go for, and who their blows land on.
function world(log: { player: number[]; decoy: [string | null, number, number, string][] }) {
  const w = Object.assign(Object.create(World.prototype), {
    state: newGame(), scene: new T.Scene(), camera: new T.OrthographicCamera(-3, 3, 3, -3, .1, 20),
    root: new T.Group(), player: new T.Group(), companion: new T.Group(), position: new T.Vector3(),
    destination: null, route: [], selected: null, obstacles: [], entities: [], enemies: [], plotMeshes: [], cropSignatures: [],
    particles: [], keys: new Set<string>(), facing: 0, time: 0, planet: 'home', hazardTimer: 0,
    marker: new T.Mesh(), ring: new T.Mesh(), cameraTarget: new T.Vector3(), sun: new T.DirectionalLight(), raycaster: new T.Raycaster(),
    onInteract() {}, onAttackEnemy() {}, onDamage(n: number) { log.player.push(n); }, onZone() {},
  }) as World;
  w.environment = new EnvironmentSimulation(createEnvironmentLayout('home'));
  w.onDecoyDamage = (owner, id, amount, source) => { log.decoy.push([owner, id, amount, source]); };
  return w;
}
const target = (w: World, e: unknown) => (w as unknown as { enemyTarget(e: unknown): { x: number; z: number; decoy?: { owner: string | null; id: number } } | undefined }).enemyTarget(e);
const refresh = (w: World) => (w as unknown as { refreshDecoys(): void }).refreshDecoys();

test('taunt targeting: a creature near the doll goes for the doll, not you; far from it, for you', () => {
  const log = { player: [] as number[], decoy: [] as [string | null, number, number, string][] }, w = world(log);
  w.position.set(40, 0, 0); const wolf = w.spawnSpecies('wolf', 44, 0, 0)!;
  let decoys: DecoyPose[] = [{ id: 7, kind: 'doll', x: 47, z: 0, r: .45, hp: 40, maxHp: 50, taunt: true, life: 5 }];
  w.localDecoys = () => decoys; refresh(w);
  assert.deepEqual(target(w, wolf)?.decoy, { owner: null, id: 7 }, 'the doll 3 m away, even with you 4 m away');
  decoys = [{ id: 7, kind: 'doll', x: 60, z: 0, r: .45, hp: 40, maxHp: 50, taunt: true, life: 5 }]; refresh(w);
  assert.equal(target(w, wolf)?.decoy, undefined, 'a doll 16 m away does not pull it from you');
  // A wall (no taunt) is attacked only while it is the nearest.
  decoys = [{ id: 3, kind: 'sandbag', x: 45, z: 0, r: .7, hp: 40, maxHp: 50, taunt: false, life: 5 }]; refresh(w);
  assert.equal(target(w, wolf)?.decoy?.id, 3);
  decoys = [{ id: 3, kind: 'sandbag', x: 50, z: 0, r: .7, hp: 40, maxHp: 50, taunt: false, life: 5 }]; refresh(w);
  assert.equal(target(w, wolf)?.decoy, undefined);
  // Another explorer's decoy, from their pose, counts too.
  decoys = []; w.addRemotePlayer('friend', { x: 52, z: 0, decoys: [{ id: 2, kind: 'doll', x: 46, z: 1, r: .7, hp: 60, maxHp: 120, taunt: true, life: 4 }] }); refresh(w);
  assert.deepEqual(target(w, wolf)?.decoy, { owner: 'friend', id: 2 });
});

test('damage redirected: the blow, the shot and the area land on the summon, not on you', () => {
  const log = { player: [] as number[], decoy: [] as [string | null, number, number, string][] }, w = world(log);
  w.position.set(40, 0, 0); w.localDecoys = () => [{ id: 7, kind: 'doll', x: 41.5, z: 0, r: .45, hp: 40, maxHp: 50, taunt: true, life: 5 }];
  const wolf = w.spawnSpecies('wolf', 42.5, 0, 0)!; wolf.cooldown = 0;
  for (let i = 0; i < 160; i++) w.update(.025, true, false);
  assert.ok(log.decoy.some(([owner, id, amount, source]) => owner === null && id === 7 && amount > 0 && source === 'melee'), 'the wolf bit the doll');
  assert.deepEqual(log.player, [], 'and never you');
  // A shot flying at you passes the doll first.
  const log2 = { player: [] as number[], decoy: [] as [string | null, number, number, string][] }, w2 = world(log2);
  w2.position.set(40, 0, 0); w2.localDecoys = () => [{ id: 9, kind: 'doll', x: 43, z: 0, r: .7, hp: 40, maxHp: 50, taunt: true, life: 5 }];
  const mesh = new T.Mesh(new T.SphereGeometry(.17), new T.MeshBasicMaterial()); mesh.position.set(50, 1, 0); w2.scene.add(mesh);
  (w2 as unknown as { enemyShots: unknown[] }).enemyShots = [{ id: 's', ownerId: 'e', mesh, vx: -13, vz: 0, life: 2, damage: 9 }];
  for (let i = 0; i < 60; i++) w2.update(.025, true, false);
  assert.deepEqual(log2.decoy.map(d => [d[1], d[2], d[3]]), [[9, 9, 'shot']]); assert.deepEqual(log2.player, []);
  // An area that covers both hurts both (each once).
  const log3 = { player: [] as number[], decoy: [] as [string | null, number, number, string][] }, w3 = world(log3);
  w3.position.set(40, 0, 0); w3.localDecoys = () => [{ id: 4, kind: 'sandbag', x: 41, z: 0, r: .8, hp: 40, maxHp: 50, taunt: false, life: 5 }];
  const boss = w3.spawnSpecies('wolf', 42, 1, 0)!; refresh(w3);
  (w3 as unknown as { areaDamage(e: unknown, x: number, z: number, r: number, m: number): void }).areaDamage(boss, 41, 0, 3, 1);
  assert.equal(log3.decoy.length, 1); assert.equal(log3.player.length, 1);
});
