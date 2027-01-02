// The second review (January 2027): what it found in the saves, the fights, the modes and the story, one test each.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import * as M from '../src/model.ts';
import { ANIMALS, productCount } from '../src/farm.ts';
import { refusalReason } from '../src/refusals.ts';
import { VI_PACK } from '../src/locales/vi-pack.ts';
import { World } from '../src/world.ts';
import { EnvironmentSimulation, createEnvironmentLayout } from '../src/environments.ts';
import * as D from '../src/story/deeds.ts';
import * as S from '../src/story/scenes.ts';
import { SCRIPT } from '../src/story/lines.ts';

const reload = (s: M.SaveState) => M.parseSave(JSON.stringify(s))!;
const YEAR = 365 * 86400000;
const fullBag = (s: M.SaveState, but: string[]) => { for (const id of Object.keys(M.ITEMS)) { if (Object.keys(s.bag).length >= M.bagCapacity(s)) break; if (!but.includes(id) && !s.bag[id]) s.bag[id] = 1; } assert.ok(!M.canAddItem(s, but[0]), 'the bag is full'); };

test('a clock that ran a year ahead freezes nothing once it is right again', () => {
  const s = M.newGame(), now = Date.now(), ahead = now + YEAR;
  Object.assign(s.plots[0], { crop: 'carrot', plantedAt: ahead });
  s.worldRewards.mineReadyAt.candy = [ahead, now + 5000]; s.worldRewards.giftReadyAt.toy = [ahead]; s.worldRewards.resourceReadyAt.ore = ahead;
  const grow = ANIMALS.chicken.growMs, hen = (uid: number, acquiredAt: number, bornAt: number, cycleAt: number) => ({ uid, kind: 'chicken', acquiredAt, bornAt, cycleAt, timerVersion: 2 });
  (s.farm as unknown as { animals: unknown[] }).animals = [hen(1, ahead, ahead, ahead + grow), hen(2, now - 1000, now - 1000 - grow, ahead), hen(3, now, now, now + grow)];
  const back = reload(s), soon = now + 11 * 60000;
  assert.equal(M.cropProgress(back.plots[0], now + back.plots[0].growDuration! + 5000), 1);
  assert.ok(M.mineAvailable(back, 'candy', 0, soon)); assert.equal(back.worldRewards.mineReadyAt.candy![1], now + 5000, 'a right stamp stays');
  assert.ok(M.giftAvailable(back, 'toy', 0, soon)); assert.ok(back.worldRewards.resourceReadyAt.ore <= Date.now() + 86400000);
  const [late, collected, chick] = back.farm!.animals; assert.equal(back.farm!.animals.length, 3, 'no animal is lost');
  for (const a of [late, collected]) assert.ok(productCount(a, now + grow + ANIMALS.chicken.productMs * 2) > 0, `hen ${a.uid} lays again`);
  assert.deepEqual([chick.acquiredAt, chick.bornAt, chick.cycleAt], [now, now, now + grow], 'a chick bought just now is as it was');
});

test('food never shortens an equal effect, and food that would change nothing stays in the bag', () => {
  const t0 = 1_700_000_000_000, left = (s: M.SaveState, key: 'regen' | 'speed') => (s.buffs[key]!.expiresAt - t0) / 1000;
  const s = M.newGame(); s.hp = M.maxHp(s); M.addBuff(s, { regen: 4, time: 210 }, 'grape', t0); M.addBuff(s, { regen: 4, time: 30 }, 'water', t0); assert.equal(left(s, 'regen'), 210);
  M.addBuff(s, { regen: 4, time: 200 }, 'grape', t0); assert.equal(left(s, 'regen'), 305, 'a longer one still adds up');
  const e = M.newGame(); e.hp = M.maxHp(e); e.bag.cooked_carrot = 1; e.bag.carrot = 2; const now = Date.now();
  assert.ok(M.eat(e, 'cooked_carrot', now)); assert.equal(M.eat(e, 'carrot', now + 1000), false); assert.equal(e.bag.carrot, 2);
  const why = refusalReason('eat', e, { itemId: 'carrot', id: 'carrot' }) as string; assert.equal(why, 'A stronger effect is still working.'); assert.ok(VI_PACK[why]);
  e.hp = Math.floor(M.maxHp(e) / 2); assert.ok(M.eat(e, 'carrot', now + 1000), 'hurt: it heals'); assert.equal(e.bag.carrot, 1);
});

test('a full backpack: the whole find goes to the chest, and an old save keeps the gear a friend wears', () => {
  const s = M.newGame(); fullBag(s, ['mcrystal', 'firecore', 'obsidian', 'coral', 'pearl']);
  const world = Object.assign(Object.create(World.prototype), { state: s, onEnvironmentEvent() {} }) as World, before = { ...s.bag };
  assert.ok(world.grantEnvironmentReward('meteor:1', [{ id: 'mcrystal', count: 3 }, { id: 'firecore', count: 1 }]));
  assert.equal(s.chest.mcrystal, 3); assert.equal(s.chest.firecore, 1); assert.deepEqual(s.bag, before);
  // A clam's third strike, with every chance coming true: two corals and the pearl.
  Object.assign(world, { environment: {}, burst() {}, refreshEnvironmentNodes() {} }); const random = Math.random; Math.random = () => .25;
  try { world.interactEnvironment({ id: 'clam:1', kind: 'clam', x: 0, z: 0, mesh: { userData: { hits: 2 } } } as unknown as Parameters<World['interactEnvironment']>[0]); } finally { Math.random = random; }
  assert.ok(s.chest.coral >= 1); assert.equal(s.chest.pearl, 1, 'the pearl too'); assert.deepEqual(s.bag, before);
  const old = M.newGame(); fullBag(old, ['hat_wizard']); old.friends = [{ id: 'pepper', gear: { hat: 'hat_wizard' } }] as unknown as M.SaveState['friends'];
  const back = reload(old); assert.equal(back.chest.hat_wizard, 1); assert.equal(back.friends![0].borrowed, true); assert.equal(reload(back).chest.hat_wizard, 1, 'once');
});

function world() {
  const w = Object.assign(Object.create(World.prototype), {
    state: M.newGame(), scene: new T.Scene(), camera: new T.OrthographicCamera(-3, 3, 3, -3, .1, 20), root: new T.Group(), player: new T.Group(), companion: new T.Group(), position: new T.Vector3(),
    destination: null, route: [], selected: null, obstacles: [], entities: [], enemies: [], plotMeshes: [], cropSignatures: [], particles: [], keys: new Set<string>(), facing: 0, time: 0, planet: 'home', hazardTimer: 0,
    marker: new T.Mesh(), ring: new T.Mesh(), cameraTarget: new T.Vector3(), sun: new T.DirectionalLight(), raycaster: new T.Raycaster(), onInteract() {}, onAttackEnemy() {}, onDamage() {}, onZone() {},
  }) as World & { enemyShots: unknown[] };
  w.environment = new EnvironmentSimulation(createEnvironmentLayout('home')); return w;
}
test('knocked out by a shot while others fly: the world is rebuilt and the step ends there', () => {
  const w = world(); let hits = 0; w.position.set(22, 0, 0);
  w.enemyShots = [30, 31, 22.2].map((x, i) => { const mesh = new T.Mesh(new T.SphereGeometry(.17), new T.MeshBasicMaterial()); mesh.position.set(x, 1, 0); w.scene.add(mesh); return { id: 's' + i, ownerId: 'e', mesh, vx: -1, vz: 0, life: 2, damage: 9 }; });
  w.onDamage = () => { hits++; w.enemyShots = []; w.environment = new EnvironmentSimulation(createEnvironmentLayout('home')); w.position.set(0, 0, 0); };
  assert.doesNotThrow(() => w.update(.025, true, false)); assert.equal(hits, 1);
});

test('the Colossus waits behind an open panel when the explorer is alone', async () => {
  const { ColossusEvent } = await import('../src/colossus.ts'), step = (ColossusEvent.prototype as unknown as { step(dt: number): void }).step;
  const run = (online: boolean, paused: boolean) => { const c = { time: 0, h: { online: () => online, paused: () => paused, get world(): never { throw new Error('went on'); } } }; try { step.call(c, .1); } catch (e) { assert.match(String(e), /went on/); } return c.time; };
  assert.equal(run(false, true), 0); assert.equal(run(false, false), .1); assert.equal(run(true, true), .1, 'a shared fight goes on');
});

// ---------------------------------------------------------------- The story
const upTo = (id: string) => { const s = M.newGame(); s.level = 30; s.counters.harvests = 1; s.tale = { v: 1, done: D.DEEDS.slice(0, D.DEEDS.findIndex(d => d.id === id)).map(d => d.id), seen: [], notes: [], choices: {}, settled: [], hurt: {} }; return s; };
const without = (s: M.SaveState, ...ids: string[]) => { s.tale!.done = s.tale!.done.filter(x => !ids.includes(x)); return s; };
const host: D.TaleHost = { gainXp: (s, n) => M.gainXp(s, n), xpNeeded: M.xpNeeded, give: (s, id, n) => M.stowItem(s, id, n) };
test('an unfed tree or a missing treehouse leads at home, but never stands in the story\'s way', () => {
  const toy = without(upTo('t1.page'), 'l.grow', 'l.home'); toy.land = { forest: { n: 1, f: 0, t: 0 } } as M.SaveState['land']; toy.planet = 'toy';
  assert.equal(D.leadDeed(toy)!.id, 't1.page', 'on the planet the story leads'); assert.equal(D.storyDeed(toy)!.id, 't1.page');
  toy.land!.forest!.n = 4; assert.equal(D.leadDeed(toy)!.id, 't1.page'); toy.planet = 'home'; assert.equal(D.trackerView(toy).deed, D.currentDeed(toy)!.id);
  const seed = upTo('l.plant'); assert.equal(D.leadDeed(seed)!.id, 'l.plant'); assert.equal(D.storyDeed(seed)!.id, 'c1.pepper'); assert.ok(D.talk(seed, 'pepper'));
});
test('three creatures before the first harvest: the fence waits for the Ember and Pepper\'s hello', () => {
  const s = M.newGame(); D.openTale(s); s.counters.kills = 3; assert.deepEqual(D.advance(s, host), []); assert.equal(D.currentDeed(s)!.id, 'p.ember');
  s.counters.harvests = 1; const done = D.advance(s, host); assert.deepEqual(done.map(d => d.deed.id), ['p.ember', 'p.weapon', 'p.gate']); assert.deepEqual(S.scenesAfter(done, null).slice(0, 2), ['first-coal', 'fence-saved']);
});
test('a friend still in a cage, or still unknown, has no say', () => {
  for (const [id, guardian, friend, deed] of [['mushking-calm', 'mushking', 'clover', 'c2.home'], ['croc-calm', 'croc', 'nib', 'k1.nib']] as const) {
    const who = (done: string[]) => S.pagesOf(SCRIPT[id], {}, done).map(p => p.lines[0][0]); assert.deepEqual(who([]), [guardian]); assert.deepEqual(who([deed]), [guardian, friend]); assert.ok(D.DEEDS.some(d => d.id === deed));
  }
});
test('a planet\'s big one beaten before its turn comes back for its words, beside the explorer', async () => {
  const s = upTo('t1.nib'); s.planet = 'toy'; s.tale!.notes = ['caught:1', 'caught:2', 'caught:3', D.beaten('toy', 'robot')];
  assert.deepEqual(D.advance(s, host).filter(d => !d.swept && 'beat' in d.deed.finish).map(d => d.deed.id), ['t1.robot'], 'paid in the same moment as the thief');
  const { Cast } = await import('../src/story/cast.ts').catch(() => ({ Cast: null })); if (!Cast) return; // needs a page
  const calls: unknown[] = [], cast = (peace: unknown) => Object.assign(Object.create(Cast.prototype), { w: { position: { x: 0, z: 0 }, environment: { layout: createEnvironmentLayout('toy') }, blocked: () => false }, peace, fell: null, calmed: (...a: unknown[]) => calls.push(a) });
  cast(null).calmedNear('robot', 'robot-calm'); assert.equal(calls.length, 1); cast({ type: 'robot', actor: { x: 60, z: 0 } }).calmedNear('robot', 'robot-calm'); assert.equal(calls.length, 2, 'it kneels far away');
  cast({ type: 'robot', actor: { x: 9, z: 0 } }).calmedNear('robot', 'robot-calm'); assert.equal(calls.length, 2, 'it still kneels in sight')
});
