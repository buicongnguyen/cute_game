// A new garden starts with four beds and wakes to six and nine with the story; every other garden keeps its beds.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.ts';
import { freshStart, GARDEN_WAKES, WAKE_ORDER, bedsAwake, parseFirstRun } from '../src/first-run.ts';

const fresh = () => { const s = freshStart(M.newGame('Mai')); s.energy = 1e5; return s; };
const again = (s: M.SaveState) => M.parseSave(JSON.stringify(s))!;
const apart = (s: M.SaveState) => s.plots.forEach((_, i) => s.plots.forEach((_, j) => { if (i < j) { const a = M.bedPosition(s, i), b = M.bedPosition(s, j); assert.ok(Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z)) >= M.BED_GAP - 1e-9, `beds ${i} and ${j}`); } }));

test('four beds, then six with the Ember, then all nine with the gate; nothing twice', () => {
  const s = fresh(); assert.equal(s.plots.length, 4); assert.equal(M.sleepingBeds(s), 5); assert.equal(M.sleepingSpots(s).length, 5); assert.equal(M.wakeGarden(s), 0);
  assert.equal(new Set(s.plots.map(p => p.x)).size, 2, 'a square of two by two'); assert.equal(new Set(s.plots.map(p => p.z)).size, 2);
  M.plant(s, 0, 'carrot', 0);
  s.tale!.done.push('p.ember'); assert.equal(M.wakeGarden(s), 2); assert.equal(s.plots.length, 6); assert.equal(M.wakeGarden(s), 0); assert.equal(s.plots[0].crop, 'carrot');
  const t = again(s); assert.equal(t.plots.length, 6); assert.equal(t.firstRun!.beds, 6);
  t.tale!.done.push('p.weapon', 'p.gate'); assert.equal(M.wakeGarden(t), 3); assert.equal(t.plots.length, 9); assert.equal(t.firstRun!.beds, undefined); assert.deepEqual(M.sleepingSpots(t), []); apart(t);
  const spots = (g: M.SaveState) => g.plots.map(p => p.x + ',' + p.z).sort(); assert.deepEqual(spots(t), spots(M.newGame()), 'the nine spots every garden has'); assert.equal(again(t).plots.length, 9);
});
test('who leaves the story alone gets the same beds by level', () => {
  const s = fresh(); s.level = 3; assert.equal(M.wakeGarden(s), 2); s.level = 5; assert.equal(M.wakeGarden(s), 3); assert.equal(s.plots.length, 9);
  assert.equal(bedsAwake({ level: 1, tale: { done: [] } }), 4); assert.deepEqual([...WAKE_ORDER].sort(), [0, 1, 2, 3, 4, 5, 6, 7, 8]); assert.equal(GARDEN_WAKES.at(-1)!.beds, M.newGame().plots.length);
});
test('saves from before keep every bed, and so does an account on the server', () => {
  for (const firstRun of [undefined, {}, { plants: 3 }]) { const s = again({ ...M.newGame('Old'), firstRun }); assert.equal(s.plots.length, 9); assert.equal(M.sleepingBeds(s), 0); assert.equal(M.wakeGarden(s), 0); }
  for (const beds of [0, 3, 9, 99, 4.5, '4']) assert.equal(parseFirstRun({ beds })!.beds, undefined, String(beds));
});
test('a bed bought early costs the same as later, leaves the sleeping spots free and never takes a place from them', () => {
  const s = fresh(); assert.equal(M.gardenSize(s), 9);
  for (const price of [60, 80, 100]) { assert.equal(M.gardenExpansionCost(s), price); const had = s.energy; assert.ok(M.expandGarden(s)); assert.equal(had - s.energy, price); }
  assert.equal(M.gardenSize(s), 12); assert.equal(M.sleepingSpots(s).length, 5); assert.ok(M.isExtraBed(s, 4)); assert.ok(!M.isExtraBed(s, 3));
  while (M.expandGarden(s)); assert.equal(M.gardenSize(s), M.MAX_PLOTS); assert.equal(M.kitPrice(s), null); s.level = 5; assert.equal(M.wakeGarden(s), 5); assert.equal(s.plots.length, M.MAX_PLOTS); apart(s);
});
test('a sleeping spot the player has built on: the bed wakes beside it', () => {
  const s = fresh(), at = M.sleepingSpots(s)[0]; s.decorations.push({ uid: 'd1', id: 'deco_lamp', x: at.x, z: at.z, rotation: 0 } as M.SaveState['decorations'][number]); assert.ok(M.sleepingSpots(s).length < 5);
  s.level = 5; assert.equal(M.wakeGarden(s), 5); assert.equal(s.plots.length + (s.bag.plot_kit ?? 0), 9); apart(s);
});
