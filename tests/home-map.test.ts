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
import { ENEMY_TYPES, creatureTravelPace } from '../src/enemy-types.ts';
import { HOME } from '../src/maps/home.ts';
import { bakeMap, bankDistance, besideWalls, cellAt, clearWay, homeMap, namedPlace, roadDistance, WALL, WATER } from '../src/maps/bake.ts';
import { placePieces } from '../src/maps/dress.ts';
import { HOME_DRESS } from '../src/maps/home-dress.ts';
import type { PlaceDress } from '../src/maps/types.ts';
import { mapProblems } from '../src/maps/check.ts';
import { planDecor } from '../src/biomes.ts';
import { createEnvironmentLayout } from '../src/environments.ts';
import { SwimState, SWIM } from '../src/swim-rules.ts';

/** A world without a renderer: enough to build a planet. */
function world(state = M.newGame()) {
  return Object.assign(Object.create(World.prototype), { state, scene: new T.Scene(), camera: new T.PerspectiveCamera(40, 4 / 3, .5, 300), root: new T.Group(), player: new T.Group(), companion: new T.Group(), position: new T.Vector3(), destination: null, route: [], selected: null, obstacles: [], entities: [], enemies: [], plotMeshes: [], cropSignatures: [], particles: [], keys: new Set<string>(), facing: 0, time: 0, planet: 'home', hazardTimer: 0, marker: new T.Mesh(), ring: new T.Mesh(), cameraTarget: new T.Vector3(), sun: new T.DirectionalLight(), raycaster: new T.Raycaster(), onInteract() {}, onAttackEnemy() {}, onDamage() {}, onZone() {} }) as World;
}
/** Home as it stands after Start: with the walls and pieces of its places (features/home-map.ts). */
const dress = (map = homeMap(), looks: Record<string, PlaceDress> = HOME_DRESS) => placePieces(map, looks, { roadDistance, bankDistance }, HOME_CREATURES.map(([, type, x, z]) => ({ type, x, z })));
const built = (state?: M.SaveState) => { const w = world(state); w.placePieces = () => dress(); w.build('home'); return w; };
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

test('nothing reaches a new explorer on the road out before the danger sign has been read', () => {
  // The sign stands 14.5 m out (features/tutorial-fight.ts WARN.from). Everyone runs straight at the walker from the moment it is seen.
  const speed = M.activeStats(M.newGame()).speed;
  for (const road of HOME.roads.filter(r => r.id === 'east' || r.id === 'north')) {
    const [gx, gz] = road.line[0], way = [[gx * 14.5 / 17.6, gz * 14.5 / 17.6], ...road.line.slice(0, 9)], dt = .05;
    for (const [index, type, homeX, homeZ] of HOME_CREATURES) {
      const def = ENEMY_TYPES[type]; let x = homeX, z = homeZ, awake = false, leg = 0, [hx, hz] = way[0], t = 0;
      for (; t < 3.2; t += dt) {
        for (let go = speed * dt; go > 0 && leg < way.length - 1;) { const [bx, bz] = way[leg + 1], l = Math.hypot(bx - hx, bz - hz), k = Math.min(1, go / Math.max(l, 1e-6)); hx += (bx - hx) * k; hz += (bz - hz) * k; go -= l; if (k === 1) leg++; }
        const far = Math.hypot(hx - x, hz - z); awake ||= far < def.sight; if (!awake) continue;
        assert.ok(far - def.radius > def.reach, `${type} ${index} is on the explorer ${t.toFixed(1)} s after the sign`);
        const go = def.speed * creatureTravelPace(type, def.boss) * dt / far; x += (hx - x) * go; z += (hz - z) * go;
      }
    }
  }
});

test('the map can be played: every place, crossing and creature is reachable, nothing overlaps', () => {
  assert.deepEqual(mapProblems(HOME, HOME_CREATURES), []);
  // And the check does find what it is for.
  const bad = { ...HOME, crossings: [], places: [...HOME.places, { id: 'camp', name: 'x', icon: '', region: 'meadow' as const, x: -66, z: -20, r: 9, hint: '' }] };
  const said = mapProblems(bad, [[0, 'boar', -42, 40]]).join('|');
  for (const word of ['camp overlaps', 'camp: the id', 'not in meadow', 'old-bridge cannot be reached', 'runs through water', 'stands in water', 'shut in']) assert.ok(said.includes(word.replace('camp overlaps', 'overlaps camp')), word + ' in ' + said);
});

test('a new place changes nothing outside its own ground', () => {
  const plan = (map = homeMap(), looks: Record<string, PlaceDress> = HOME_DRESS) => [...planDecor({ planet: 'home', layout: createEnvironmentLayout('home'), random: () => .5, free: (x, z) => Math.hypot(x, z) > 20, clearings: HOME_CREATURES.map(([, type, x, z]) => ({ type, x, z })), map }), ...dress(map, looks).pieces];
  const place = { id: 'owl-stump', name: 'Owl Stump', icon: '', region: 'forest' as const, x: -108, z: -55, r: 9, hint: '' }, look: PlaceDress = { props: [['stump_seat', 0, 0]], cover: [['fern', 9, 2, 8]] };
  const before = plan(), after = plan(bakeMap({ ...HOME, places: [...HOME.places, place] }), { ...HOME_DRESS, 'owl-stump': look }), key = (p: DecorPlacement) => JSON.stringify(p), inside = (p: DecorPlacement) => Math.hypot(p.x - place.x, p.z - place.z) < place.r;
  const old = new Set(before.map(key)), now = new Set(after.map(key));
  const gone = before.filter(p => !now.has(key(p))), made = after.filter(p => !old.has(key(p)));
  assert.ok(gone.length > 5 && gone.every(inside), 'only pieces inside it made way'); assert.ok(made.length > 5 && made.every(inside), 'only its own pieces are new');
});

const M4 = (w: any) => w as { position: T.Vector3; obstacles: { x: number; z: number; r: number }[]; enemies: any[]; move(x: number, z: number): void; walkTo(x: number, z: number): void; route: T.Vector3[]; destination: T.Vector3 | null; moveCreature(e: any, x: number, z: number): void; playerFlying: boolean; waterPass: boolean; shotObstacles(): { water?: boolean; soft?: boolean }[]; syncDropped(): void; entities: any[] };
const stuck = (w: ReturnType<typeof M4>, x: number, z: number, r = .3) => w.obstacles.some(o => Math.hypot(x - o.x, z - o.z) < o.r + r);

test('hedges and the river stop the explorer, who can always get out again', () => {
  const w = M4(built());
  // Into the east hedge of the hollow and across the river, on foot: neither gives way, however hard the push.
  w.position.set(-90, 0, 9); for (let i = 0; i < 200; i++) w.move(.2, 0); assert.ok(w.position.x < -82.9, `stopped at ${w.position.x}`);
  w.position.set(-36, 0, -30); for (let i = 0; i < 200; i++) w.move(-.2, 0); assert.ok(w.position.x > -41.6, `stopped at ${w.position.x}`);
  // The bridge carries over.
  w.position.set(-36, 0, 2); for (let i = 0; i < 80; i++) w.move(-.2, 0); assert.ok(w.position.x < -50);
  // Put down inside a hedge or the river (a flight that ended there): the next step leads out of it.
  for (const s of homeMap().solids) for (const d of [-.4, 0, .4]) {
    w.position.set(s.x + s.nx * d, 0, s.z + s.nz * d);
    for (let i = 0; i < 12; i++) w.move(.05, .03);
    assert.ok(!stuck(w, w.position.x, w.position.z), `free from ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
  }
  // Flying passes over both.
  w.playerFlying = true; w.position.set(-36, 0, -30); for (let i = 0; i < 80; i++) w.move(-.2, 0); assert.ok(w.position.x < -50); w.playerFlying = false;
});

test('a tap on a hedge, the river or beyond them walks to a free spot', () => {
  const w = M4(built());
  for (const [from, to, near] of [[[-90, 9], [-82.2, 9], 2.5], [[-36, -30], [-44, -30], 6], [[-98, 20], [-98, 40], .5], [[-36, 20], [-52, 20], .5], [[0, 24], [-98, 14], .5], [[20, 0], [104, -58], .5], [[20, 0], [94, 62], .5], [[0, -20], [9, -107], .5], [[0, 24], [-32, 110], .5], [[104, -58], [120, -64], .5]] as const) {
    w.position.set(from[0], 0, from[1]); w.walkTo(to[0], to[1]);
    assert.ok(w.route.length, `a way from ${from} to ${to}`);
    const end = w.route[w.route.length - 1]; assert.ok(!stuck(w, end.x, end.z), `${to} ends free`); assert.ok(Math.hypot(end.x - to[0], end.z - to[1]) <= near, `${to}: ${end.x}, ${end.z}`);
    let [ax, az]: readonly number[] = from; for (const p of w.route) { for (let k = 0; k <= 10; k++) assert.ok(!stuck(w, ax + (p.x - ax) * k / 10, az + (p.z - az) * k / 10, .3), 'the whole way is free'); ax = p.x; az = p.z; }
  }
});

test('creatures thrown at a wall or into the river stay on free ground', () => {
  const w = M4(built());
  for (const id of [147, 5, 27, 8, 23, 146, 148, 149, 150, 134, 139, 102]) {
    const e = w.enemies[id];
    for (let a = 0; a < 16; a++) { e.x = e.homeX; e.z = e.homeZ; for (let i = 0; i < 60; i++) w.moveCreature(e, Math.cos(a / 8 * Math.PI) * .5, Math.sin(a / 8 * Math.PI) * .5); const cell = cellAt(e.x, e.z); assert.ok(!(cell & (WATER | WALL)), `${e.type} ${id} at ${e.x}, ${e.z}`); }
  }
  // One that is inside after all is put out on its next step.
  const t = w.enemies[147]; t.x = -82; t.z = 9; w.moveCreature(t, 0, 0); assert.ok(!stuck(w, t.x, t.z, 1.2), `${t.x}, ${t.z}`);
});

test('shots pass over water and hedges but not through trees and cliffs', () => {
  const w = M4(built()), list = w.shotObstacles();
  assert.ok(!list.some(o => o.water || o.soft)); assert.ok(list.length > 500);
  // A cliff stops both a walker and a shot.
  const at = (x: number, z: number) => list.some(o => Math.hypot(x - o.x, z - o.z) < o.r);
  for (const [x, z] of [[29, -9], [104.5, -81], [104, 44.5]]) assert.ok(at(x, z), `${x}, ${z} is rock`);
  assert.ok(!at(19, -98) && !at(-82, 9), 'the creek and the hedge of the hollow let shots by');
});

test('a bag dropped long ago where the river runs now lies on its bank, and the save keeps its numbers', () => {
  const s = M.newGame(); s.deathBags = [{ id: 'old', planet: 'home', x: -43, z: 20, items: { carrot: 1 }, at: Date.now(), until: Date.now() + 1e7 } as never];
  const w = M4(built(s)), bag = w.entities.find(e => e.kind === 'dropped');
  assert.ok(bag, 'it is there'); assert.ok(!stuck(w, bag.x, bag.z, .8)); assert.ok(Math.hypot(bag.x + 43, bag.z - 20) < 5);
  assert.deepEqual([s.deathBags![0].x, s.deathBags![0].z], [-43, 20]);
  // One that lies in the bear's den now: beside it.
  const s2 = M.newGame(); s2.deathBags = [{ id: 'den', planet: 'home', x: 104, z: -76, items: { carrot: 1 }, at: Date.now(), until: Date.now() + 1e7 } as never];
  const w2 = M4(built(s2)), bag2 = w2.entities.find(e => e.kind === 'dropped'); assert.ok(!stuck(w2, bag2.x, bag2.z, .2), `${bag2.x}, ${bag2.z}`); assert.ok(Math.hypot(bag2.x - 104, bag2.z + 76) < 5);
  for (const o of homeMap().solids) { const p = besideWalls(o.x, o.z); assert.ok(!homeMap().solids.some(q => Math.hypot(p.x - q.x, p.z - q.z) < q.r + .8)); }
  assert.deepEqual(besideWalls(5, 5), { x: 5, z: 5 });
});

test('a swimmer crosses the river, and one out of breath comes out on a bank', () => {
  const pools = homeMap().solids.filter(o => o.water).map(o => ({ x: o.x, z: o.z, r: o.r - SWIM.lip, nx: o.nx, nz: o.nz })), s = new SwimState(), at = { x: -40.9, z: -31 }; let swam = false;
  for (let i = 0; i < 400 && at.x > -48; i++) { const step = s.step(.05, { pools, ...at, pushX: -1, pushZ: 0, enabled: true }); swam ||= step.mode === 'swim'; if (step.pass) at.x -= .1; }
  assert.ok(swam && at.x <= -47, `across at ${at.x}`); s.step(.05, { pools, ...at, pushX: 0, pushZ: 0, enabled: true }); assert.equal(s.mode, 'land');
  at.x = -44; s.step(.05, { pools, ...at, pushX: 0, pushZ: 0, enabled: true }); s.stamina = .001;
  const out = s.step(.05, { pools, ...at, pushX: 0, pushZ: 0, enabled: true }).pulled; assert.ok(out && !pools.some(p => Math.hypot(out.x - p.x, out.z - p.z) < p.r + SWIM.lip + .3));
});

test('places have names, and walkers know when the river is between', () => {
  assert.equal(namedPlace(-98, 12)?.name, "Sprout's Hollow"); assert.equal(namedPlace(-42, 2)?.id, 'old-bridge'); assert.equal(namedPlace(60, 0), undefined);
  assert.equal(clearWay(-36, -20, -50, -20), false); assert.equal(clearWay(-36, 2, -50, 3), true);
});
