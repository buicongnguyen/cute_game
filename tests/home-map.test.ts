import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as T from 'three';
import * as M from '../src/model.ts';
import { World } from '../src/world.ts';
import type { DecorPlacement } from '../src/biomes.ts';
import { zoneAt } from '../src/environments.ts';
import { HOME_CREATURES } from '../src/maps/home-spawns.ts';
import { enemyRoster } from '../src/enemy-roster.ts';

/** A world without a renderer: enough to build a planet. */
function world(state = M.newGame()) {
  return Object.assign(Object.create(World.prototype), { state, scene: new T.Scene(), camera: new T.PerspectiveCamera(40, 4 / 3, .5, 300), root: new T.Group(), player: new T.Group(), companion: new T.Group(), position: new T.Vector3(), destination: null, route: [], selected: null, obstacles: [], entities: [], enemies: [], plotMeshes: [], cropSignatures: [], particles: [], keys: new Set<string>(), facing: 0, time: 0, planet: 'home', hazardTimer: 0, marker: new T.Mesh(), ring: new T.Mesh(), cameraTarget: new T.Vector3(), sun: new T.DirectionalLight(), raycaster: new T.Raycaster(), onInteract() {}, onAttackEnemy() {}, onDamage() {}, onZone() {} }) as World;
}
const built = (state?: M.SaveState) => { const w = world(state); w.build('home'); return w; };
const beyond = (list: readonly DecorPlacement[]) => list.filter(p => Math.hypot(p.x, p.z) > 20);

test('the home world builds the same twice, and a garden full of beds moves nothing outside the village', () => {
  const a = built(), b = built(), late = M.newGame(); late.level = 60; late.energy = 1e9; while (M.expandGarden(late)) { /* one more bed */ }
  const c = built(late);
  assert.deepEqual(a.decor, b.decor); assert.deepEqual(a.obstacles, b.obstacles);
  assert.deepEqual(beyond(a.decor), beyond(c.decor));
  assert.ok(late.plots.length > 20);
});

test('every home creature stands at its fixed row, with the identity and region the server knows', () => {
  const w = built(), roster = enemyRoster('home');
  assert.equal(HOME_CREATURES.length, w.enemies.length);
  HOME_CREATURES.forEach(([index, type, x, z], i) => {
    assert.equal(index, i, 'an index is its place in the list');
    const e = w.enemies[i], r = roster[i];
    assert.deepEqual([e.id, e.type, e.homeX, e.homeZ], [`home:enemy:${i}`, type, x, z]);
    assert.deepEqual([r.id, r.type, r.zone, r.level, r.baseMaxHp], [e.id, type, zoneAt({ x, z }), e.level, e.baseMaxHp]);
    assert.ok(Math.hypot(x, z) >= 22 && Math.hypot(x, z) < 148, `${type} ${i} is outside the village`);
  });
  // Species and regions of the first 157 may never change: saves, bounties and the server know them by number.
  const print = createHash('sha256').update(roster.slice(0, 157).map(r => `${r.index}${r.type}${r.zone}`).join()).digest('hex').slice(0, 16);
  assert.equal(print, '57dfb5a8acf0a40f');
});
