// The places that grow in the lands the player has won (src/story/groves.ts): the rules, the two notes in the save, and where they are.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import * as M from '../src/model.ts';
import { World } from '../src/world.ts';
import { terrainHeight } from '../src/environments.ts';
import { cageCandidates } from '../src/cage-spots.ts';
import { HOME } from '../src/maps/home.ts';
import { WALL, WATER, bankDistance, cellAt, homeMap, roadDistance } from '../src/maps/bake.ts';
import { placePieces } from '../src/maps/dress.ts';
import { HOME_DRESS } from '../src/maps/home-dress.ts';
import { HOME_CREATURES } from '../src/maps/home-spawns.ts';
import { foods } from '../src/land/grow.ts';
import { newTale, parseTale } from '../src/tale-save.ts';
import { BIGS, CALL, bigs, holdOf } from '../src/story/call-rules.ts';
import { DEEDS, deedProgress } from '../src/story/deeds.ts';
import * as G from '../src/story/grove-rules.ts';

const MIN = 60_000, NOW = 30_000_000 * MIN, HOMES = G.GROVE_IDS.filter(id => G.GROVES[id].planet === 'home'), AWAY = G.GROVE_IDS.filter(id => G.GROVES[id].planet !== 'home');
/** Where each guardian rests (src/story/calm.ts). */
const BEDS = { forest: [-98, 9], canyon: [104, -69.5], swamp: [9, -113], meadow: [-32, 102] } as Record<string, [number, number]>;
const key = (id: G.GroveId) => `${G.GROVES[id].planet}:${G.GROVES[id].boss}`;
const won = (...ids: G.GroveId[]) => { const s = M.newGame('A', M.COLORS[0]); s.tale = newTale(); s.bosses = ids.map(key); return s; };
const mine = (s: M.SaveState) => s.tale!.notes.filter(n => /^(grove|picked):/.test(n)).sort();
const again = (s: M.SaveState) => M.parseSave(JSON.stringify(s))!;
/** A world without a renderer: enough to build a planet. */
function world(planet: M.PlanetId) {
  const state = M.newGame(); state.planet = planet;
  const w = Object.assign(Object.create(World.prototype), { state, scene: new T.Scene(), camera: new T.PerspectiveCamera(40, 4 / 3, .5, 300), root: new T.Group(), player: new T.Group(), companion: new T.Group(), position: new T.Vector3(), destination: null, route: [], selected: null, obstacles: [], entities: [], enemies: [], plotMeshes: [], cropSignatures: [], particles: [], keys: new Set<string>(), facing: 0, time: 0, planet, hazardTimer: 0, marker: new T.Mesh(), ring: new T.Mesh(), cameraTarget: new T.Vector3(), sun: new T.DirectionalLight(), raycaster: new T.Raycaster(), onInteract() {}, onAttackEnemy() {}, onDamage() {}, onZone() {} }) as World;
  w.placePieces = () => placePieces(homeMap(), HOME_DRESS, { roadDistance, bankDistance }, HOME_CREATURES.map(([, type, x, z]) => ({ type, x, z }))); w.build(planet); return w;
}

test('twelve places, one for everybody big who can be calmed, each bearing an item of the game', () => {
  assert.deepEqual(G.GROVE_IDS.map(id => G.GROVES[id].boss).sort(), Object.keys(BIGS).sort()); assert.equal(new Set(G.GROVE_IDS).size, 12);
  for (const id of G.GROVE_IDS) { assert.equal(BIGS[G.GROVES[id].boss].planet, G.GROVES[id].planet); assert.ok(M.ITEMS[G.BEARS[id]], id); assert.ok(M.ITEMS[G.BEARS[id]].sell! <= 25, `${id} bears nothing precious`); }
  for (const list of [G.GROVE_REACH, G.GROVE_XP]) assert.equal(list.length, G.GROWN + 1);
});

test('an old save with calm bosses has their seeds waiting, and only theirs', () => {
  const s = M.newGame('A', M.COLORS[0]); s.bosses = ['home:croc', 'ice:yeti']; s.friends = [{ id: 'sprout', role: 'garden', rescuedAt: 1, home: true }] as M.SaveState['friends'];
  const old = again(s); old.tale ??= newTale(); // story/deeds.ts openTale makes the record
  assert.deepEqual(G.GROVE_IDS.filter(id => G.groveWon(old, id)), ['forest', 'swamp', 'ice'], 'the forest by the friend its guardian held');
  assert.deepEqual(G.GROVE_IDS.filter(id => G.groveWon(old, id)).map(id => G.GROVES[id].boss).sort(), bigs(old).sort(), 'the same big ones as come when called');
  assert.ok(G.GROVE_IDS.every(id => G.groveSize(old, id) === 0 && G.bearsIn(old, id, NOW) === Infinity)); assert.equal(G.plantGrove(old, 'toy'), false, 'nobody gave a seed there'); assert.equal(G.plantGrove(old, 'ice'), true);
  const none = won('toy'); delete none.tale; assert.equal(G.plantGrove(none, 'toy'), false, 'without a record nothing is planted, and nothing breaks');
});

test('planting is free and done once; each size is fed in one go, or nothing is taken', () => {
  const s = won('toy'), use = (item: string, n: number) => M.usePantry(s, item, n), list = () => G.larder(M.ITEMS, id => M.pantry(s, id)), energy = s.energy; s.bag = {};
  assert.ok(G.plantGrove(s, 'toy')); assert.equal(G.plantGrove(s, 'toy'), false); assert.equal(s.energy, energy); assert.equal(G.groveSize(s, 'toy'), 1); assert.equal(G.groveNeed(s, 'toy'), 6);
  s.bag.carrot = 2; s.bag.potion = 9; s.bag.cooked_carrot = 9; assert.deepEqual(list().map(f => f.id), ['carrot'], 'no potions, no cooked meals'); assert.equal(G.feedGrove(s, 'toy', list(), use), 0); assert.equal(s.bag.carrot, 2, 'too little: it stays in the bag');
  s.bag.carrot = 400; const each = list()[0].value; assert.equal(G.feedGrove(s, 'toy', list(), use), 2); assert.equal(s.bag.carrot, 400 - Math.ceil(6 / each)); const left = s.bag.carrot!;
  assert.equal(G.feedGrove(s, 'toy', list(), use), 3); assert.equal(s.bag.carrot, left - Math.ceil(20 / each)); assert.equal(G.groveNeed(s, 'toy'), 0); assert.equal(G.feedGrove(s, 'toy', list(), use), 0, 'grown'); assert.equal(s.bag.carrot, left - Math.ceil(20 / each));
  assert.equal(holdOf(s, 'robot'), CALL.hold[3], 'and its big one holds a boss longer');
});

test("food is worth here what it is worth on the player's own land, the cheapest first", () => {
  const count = (id: string) => id.length, land = foods(M.ITEMS, count).filter(f => !f.cooked), here = G.larder(M.ITEMS, count);
  assert.deepEqual(here, land.map(({ id, count, value }) => ({ id, count, value }))); const meal = G.mealFor(here, 20)!; assert.ok(G.worth(meal) >= 20); assert.equal(G.mealFor(here.slice(0, 1), 1e6), null); assert.deepEqual(G.mealFor(here, 0), []);
});

test('it bears as many as its size every quarter of an hour; with no room nothing is lost', () => {
  const s = won('toy'), got: [string, number][] = [], stow = (item: string, n: number) => { got.push([item, n]); return 'bag' as const; }; G.plantGrove(s, 'toy');
  assert.equal(G.bearsIn(s, 'toy', NOW), 0, 'a new tree has something at once'); assert.equal(G.pickGrove(s, 'toy', NOW, () => false), false); assert.equal(G.bearsIn(s, 'toy', NOW), 0, 'still on the tree');
  assert.equal(G.pickGrove(s, 'toy', NOW, stow), 'bag'); assert.equal(G.bearsIn(s, 'toy', NOW), 15); assert.equal(G.pickGrove(s, 'toy', NOW + 14 * MIN, stow), false); assert.equal(G.bearsIn(s, 'toy', NOW + 14 * MIN), 1);
  G.setGrove(s, 'toy', 3); assert.equal(G.pickGrove(s, 'toy', NOW + 15 * MIN, stow), 'bag'); assert.deepEqual(got, [['gear', 1], ['gear', 3]]); assert.equal(G.bearsIn(s, 'toy', NOW - 99 * MIN), 0, 'a clock that ran ahead holds nothing back');
});

test('a place keeps two notes, replaced and never added to, in front of a full record, and they survive a reload', () => {
  const s = won(...G.GROVE_IDS); s.tale!.notes = Array.from({ length: 300 }, (_, i) => `old:${i}`);
  for (let round = 0; round < 5; round++) for (const id of G.GROVE_IDS) { if (!round) G.plantGrove(s, id); else if (round < 3) G.setGrove(s, id, round + 1); assert.ok(G.pickGrove(s, id, NOW + round * 20 * MIN, () => 'bag')); }
  assert.equal(mine(s).length, 24); assert.equal(s.tale!.notes.length, 324); const back = again(s); assert.deepEqual(mine(back), mine(s)); assert.equal(back.tale!.notes.length, 300);
  for (const id of G.GROVE_IDS) { assert.equal(G.groveSize(back, id), 3); assert.equal(G.bearsIn(back, id, NOW + 80 * MIN), 15); }
  for (const bad of ['grove:toy:9', 'grove:toy:x', 'grove:toy:-1', 'grove:toy:']) assert.equal(G.groveSize({ tale: { ...newTale(), notes: [bad] } }, 'toy'), 0, bad); assert.equal(parseTale({ v: 1, done: [], notes: [`picked:canyon:${NOW / MIN}`] })!.notes.length, 1);
});

test("the story's deeds of the player's own land are not touched by a place", () => {
  const s = won(...G.GROVE_IDS), deeds = DEEDS.filter(d => d.id.startsWith('l.')), now = () => JSON.stringify(deeds.map(d => deedProgress(s, d))), before = now(); assert.ok(deeds.length >= 3);
  for (const id of G.GROVE_IDS) { G.plantGrove(s, id); G.setGrove(s, id, 3); G.pickGrove(s, id, NOW, () => 'bag'); } assert.equal(now(), before); assert.equal(s.land, undefined); assert.deepEqual(s.tale!.done, []);
});

test('the four places at home are near their guardian, on free, dry ground off the road, and can be walked to', () => {
  const w = world('home');
  for (const id of HOMES) {
    const [x, z] = G.GROVE_SPOTS[id], [bx, bz] = BEDS[id], row = HOME_CREATURES.find(c => c[1] === G.GROVES[id].boss)!, far = Math.hypot(x - bx, z - bz), to = (p: { x: number; z: number }) => Math.hypot(p.x - x, p.z - z);
    assert.ok(far > 9.5 && far < 13.5, `${id}: ${far} m from its guardian`); assert.ok(to({ x: row[2], z: row[3] }) > 8.5, `${id}: where its guardian wakes`); assert.ok(roadDistance(x, z) > 4, `${id}: the road`);
    for (const c of cageCandidates(row[2], row[3])) assert.ok(to(c) > 2.5, `${id}: a cage`); for (const p of HOME.places) if (p.flag) assert.ok(to({ x: p.x + p.flag[0], z: p.z + p.flag[1] }) > 2.5, `${id}: the flag of ${p.id}`);
    for (const o of w.obstacles) assert.ok(to(o) > o.r + 1.6, `${id}: something solid at ${o.x}, ${o.z}`); for (const e of w.entities) if (e.kind !== 'enemy') assert.ok(to(e) > e.radius + 2.5, `${id}: ${e.name}`);
    for (let a = 0; a < 16; a++) for (const r of [0, 1, 2, 3]) assert.equal(cellAt(x + Math.cos(a * .393) * r, z + Math.sin(a * .393) * r) & (WALL | WATER), 0, `${id}: water or a wall`);
    const seen = new Set<string>(), open = [[x + 1.5, z]]; let there = false; // from beside the tree to the guardian's side
    while (open.length && !there) { const [px, pz] = open.pop()!, k = `${px},${pz}`; if (seen.has(k) || Math.hypot(px - bx, pz - bz) > 26 || w.blocked(px, pz)) continue; seen.add(k); there = roadDistance(px, pz) < 2; for (const [dx, dz] of [[.5, 0], [-.5, 0], [0, .5], [0, -.5]]) open.push([px + dx, pz + dz]); }
    assert.ok(there, `${id}: no way to the road`);
  }
});

test('on the planets a place is in sight of the landing place, clear of the ship, the veins and every drop', () => {
  for (const id of AWAY) {
    const w = world(G.GROVES[id].planet), [x, z] = G.GROVE_SPOTS[id], far = Math.hypot(x, z); assert.ok(far >= 7 && far <= 10, `${id}: ${far} m from the ship`); assert.ok(Math.hypot(x, z - 3.6) > 6, `${id}: the landing point`);
    for (const o of w.obstacles) assert.ok(Math.hypot(o.x - x, o.z - z) > o.r + 2, `${id}: something solid at ${o.x}, ${o.z}`); for (const e of w.entities) if (e.kind !== 'enemy') assert.ok(Math.hypot(e.x - x, e.z - z) > e.radius + 2.5, `${id}: ${e.name}`);
    for (let a = 0; a < 16; a++) assert.equal(terrainHeight(w.environment.layout, { x: x + Math.cos(a * .393) * 5.5, z: z + Math.sin(a * .393) * 5.5 }), 0, `${id}: flat and dry as far as the flowers reach`);
  }
});
