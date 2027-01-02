// The story on the page (src/story/play.ts and what it stands on): where the talk bar goes, the calm guardians in the
// world, chapters that wait for their places, and the small hooks in the start code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import * as M from '../src/model.ts';
import * as D from '../src/story/deeds.ts';
import { dayLine, today } from '../src/story/days.ts';
import { HOME } from '../src/maps/home.ts';
import { freshStart, SOUP_PLANTS, TUTORIAL_GROW_MS, tutorialFightStep } from '../src/first-run.ts';
import { rescue } from '../src/friends.ts';
import { mainHarness } from './support/main-harness.mjs';
import { readFileSync } from 'node:fs';
import { Matrix4, Vector3, type BufferAttribute } from 'three';
import { creatureArt, moverOf } from '../src/creature-art.ts';
import type { Cue } from '../src/creatures/bodies.ts';
import { realCreatures } from './support/creature-kit.ts';
import type { World, Enemy } from '../src/world.ts';
registerHooks({ load(url, context, next) { return url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : next(url, context); } });
const { findSpot } = await import('../src/story/talk-bar.ts');
const { Guardians } = await import('../src/story/calm.ts');
const { feastSpot } = await import('../src/story/feast.ts');

const M4 = new Matrix4();
const host: D.TaleHost = { gainXp: (s, n) => M.gainXp(s, n), xpNeeded: M.xpNeeded, give: (s, id, n) => M.stowItem(s, id, n) };
const box = (left: number, top: number, right: number, bottom: number) => ({ left, top, right, bottom });
const clear = (a: { left: number; top: number; right: number; bottom: number }, list: { left: number; top: number; right: number; bottom: number }[]) => list.every(b => a.left >= b.right || a.right <= b.left || a.top >= b.bottom || a.bottom <= b.top);

test('the talk bar finds the lowest free spot in the middle, narrows when it must, and gives up the hero last', () => {
  const view = { width: 390, height: 844 }, sizes = [{ width: 378, height: 80 }, { width: 290, height: 110 }];
  const stick = box(16, 668, 144, 796), skills = box(204, 620, 380, 830), tracker = box(8, 66, 195, 98), hero = box(160, 340, 230, 430);
  const at = findSpot(view, sizes, [stick, skills, tracker], [hero])!; assert.ok(clear(at, [stick, skills, tracker, hero])); assert.equal(at.right - at.left, 378); assert.ok(at.top > 430, 'under the hero, over the skills');
  const wall = [box(0, 0, 40, 844), box(360, 0, 390, 844)]; const thin = findSpot(view, sizes, wall, [])!; assert.equal(thin.right - thin.left, 290); assert.ok(clear(thin, wall));
  const only = findSpot(view, [{ width: 300, height: 100 }], [box(0, 0, 390, 330), box(0, 440, 390, 844)], [hero])!; assert.ok(only, 'over the hero rather than over a button'); assert.ok(!clear(only, [hero]));
  assert.equal(findSpot(view, sizes, [box(0, 0, 390, 844)]), null);
});

test('chapters open with their places on the map, and nobody is sent to a place that is not there', () => {
  const ids = HOME.places.map(p => p.id); D.placesOnMap(ids);
  try {
    for (const d of D.DEEDS) assert.ok(D.chapterOpen(d.chapter), d.id);
    for (const [id, p] of Object.entries(D.STORY_PLACES)) { const on = HOME.places.find(x => x.id === id); if (on) assert.ok(Math.hypot(on.x - p.x, on.z - p.z) < 1 && on.r === p.r, `${id} is where the map has it`); }
    D.placesOnMap(ids.filter(id => id !== 'farmer-cart'));
    for (const d of D.DEEDS) if (D.chapterOpen(d.chapter)) assert.ok(d.place === 'village' || d.place === 'away' || ids.includes(d.place), d.id);
    const s = M.newGame(); s.counters.harvests = 3; s.counters.kills = 9; s.gear.weapon = 'sword_wood'; s.bosses = ['home:treant']; s.land = { forest: { n: 2, f: 0, t: 0 } }; rescue(s, 'pepper'); D.advance(s, host); s.friends = [{ id: 'sprout', role: 'garden', rescuedAt: 1, gear: {}, home: true }]; D.advance(s, host);
    assert.equal(s.tale!.done.at(-1), 'c1.home');
    s.tale!.done.push('s.croc', 's.mushking', ...D.DEEDS.filter(d => d.planet || d.id === 'p.soot' || d.id === 'm.light').map(d => d.id)); assert.equal(D.currentDeed(s), null); assert.equal(D.trackerView(s).title, D.ENDING.title);
    s.bosses.push('home:bear'); assert.deepEqual(D.advance(s, host), [], 'what is done early waits'); assert.equal(D.landsWarm(s), 2, 'its land is warm at once');
    D.placesOnMap(ids); assert.equal(D.advance(s, host).at(-1)!.deed.id, 'c2.bear', 'and is paid when the chapter opens'); assert.equal(D.currentDeed(s)!.id, 'c2.home');
  } finally { D.placesOnMap(null); }
});
test('looking for finished deeds changes nothing', () => {
  const s = M.newGame(); s.counters.harvests = 1; const before = JSON.stringify(s); assert.deepEqual(D.due(s).map(x => x.deed.id), ['p.ember']); assert.equal(JSON.stringify(s), before);
});

test('crops for the soup grow in 20 s on a new save, a dozen at most, and only then', () => {
  const s = freshStart(M.newGame()); s.level = 4; s.progression.story.index = 6; s.counters.harvests = 5;
  assert.ok(M.plant(s, 0, 'carrot', 0)); assert.ok(M.cropDuration(s.plots[0]) > TUTORIAL_GROW_MS, 'an ordinary day');
  s.tale!.done = ['p.ember', 'p.weapon', 'p.gate', 'c1.pepper', 'c1.camp', 'c1.strong']; M.wakeGarden(s); assert.equal(s.plots.length, 9);
  let quick = 0; for (let round = 0; round < 3; round++) for (let i = 1; i < s.plots.length; i++) { s.plots[i].crop = null; assert.ok(M.plant(s, i, 'carrot', 0)); if (M.cropDuration(s.plots[i]) === TUTORIAL_GROW_MS) quick++; }
  assert.equal(quick, SOUP_PLANTS);
  s.firstRun = {}; s.plots[1].crop = null; M.plant(s, 1, 'pumpkin', 0); assert.ok(M.cropDuration(s.plots[1]) > TUTORIAL_GROW_MS, 'first-level crops only');
  s.tale!.done.push('c1.soup'); s.plots[2].crop = null; M.plant(s, 2, 'carrot', 0); assert.ok(M.cropDuration(s.plots[2]) > TUTORIAL_GROW_MS);
});
test('the creatures at the fence come with their deed, and with the old step where the story is not told', () => {
  const s = freshStart(M.newGame()); assert.equal(tutorialFightStep(s), false); s.progression.story.index = 4; assert.equal(tutorialFightStep(s), true, 'the old step');
  s.tale!.done = ['p.ember']; assert.equal(tutorialFightStep(s), false); s.tale!.done.push('p.weapon'); assert.equal(tutorialFightStep(s), true); s.tale!.done.push('p.gate'); assert.equal(tutorialFightStep(s), false);
});

function stage(save = M.newGame()) {
  const root = {}, make = (type: string, x: number, z: number, hp: number, boss = true) => ({ id: type, kind: 'enemy', type, name: type, icon: '👑', boss, x, z, homeX: x, homeZ: z, radius: 1.4, hp, maxHp: hp, baseMaxHp: hp, phase: 'idle', statuses: {}, mesh: { userData: {}, parent: root, visible: true, traverse: () => {}, position: { y: 0 }, scale: { x: 1, y: 1, z: 1 }, rotation: { x: 0, z: 0 } } }) as unknown as Enemy;
  let drawn = 0;
  const w = { root, planet: 'home', time: 0, interior: null, position: { x: 0, y: 0, z: 0 }, obstacles: [] as object[], selected: null, ring: { visible: false }, route: [], destination: null, lastHit: null, enemies: [] as Enemy[], entities: [] as unknown[], restyled: 0, resolveOverlap() {}, updateEnemyVisual() { drawn++; }, restyleCreatures() { this.restyled = this.enemies.length; } };
  const build = () => { w.enemies = [make('treant', -98, 9, 3640), make('bear', 107, -46, 10816), make('mushroom', 5, 5, 100, false)]; w.entities = [...w.enemies]; w.obstacles = []; };
  build(); const at = { online: false, mode: false }, g = new Guardians(w as unknown as World, () => save, () => at); g.built();
  return { w, g, save, build, at, treant: () => w.entities[0] as Enemy, drawn: () => drawn };
}
test('a cold guardian starts with what the soup and the last try left it, and is told apart only by that', () => {
  const { g, save, treant, w, build } = stage(); assert.equal(treant().maxHp, 3640); assert.equal(treant().part ?? 1, 1);
  save.tale!.done.push('c1.soup'); g.sync(); assert.equal(treant().maxHp, 3094); assert.equal(treant().hp, 3094); assert.equal(treant().part, .85); g.sync(); assert.equal(treant().maxHp, 3094, 'once');
  treant().hp = 3094 * .4; assert.equal(g.fell(), true); assert.equal(save.tale!.hurt.treant, .34, 'a part of its full health');
  build(); g.built(); assert.equal(treant().maxHp, Math.round(3640 * .34)); assert.equal(w.enemies.length, 3);
  treant().hp -= 5; g.sync(); assert.equal(treant().maxHp, Math.round(3640 * .34), 'never touched in the middle of a fight');
});
test('a beaten guardian leaves the enemies, kneels as a thing to visit, and is whole again for a friendly match', () => {
  const { g, save, treant, w, build, drawn } = stage(); const e = treant(); e.hp = 0; save.bosses = ['home:treant']; w.position.x = -98; w.position.z = 12; g.sync();
  assert.ok(!w.enemies.includes(e)); assert.equal(e.kind, 'guardian'); assert.equal(e.hp, 3640); assert.equal(w.obstacles.length, 1); assert.equal(g.of(e), e);
  for (let i = 0; i < 40; i++) g.frame(.05); assert.equal(g.calm.get(e), 1); assert.ok(drawn() >= 40); assert.equal(e.mesh.userData.calm, 1, 'lying down');
  w.restyleCreatures(); assert.equal(w.restyled, 3, 'late models dress it too'); assert.equal(w.enemies.length, 2);
  assert.ok(g.ready(e, 5)); g.rematch(e); assert.ok(w.enemies.includes(e)); assert.equal(e.kind, 'enemy'); assert.equal(w.obstacles.length, 0); g.sync(); assert.ok(w.enemies.includes(e), 'the match goes on'); assert.equal(g.fell(), false, 'a friendly match leaves no wounds');
  e.hp = 0; assert.equal(g.beaten(e, 1000), true); g.sync(); assert.ok(g.of(e)); assert.equal(g.ready(e, 2000), false); assert.equal(g.ready(e, 92_000), true);
  g.rematch(e); w.position.x = 0; g.frame(.05); assert.ok(g.of(e), 'walking away ends it');
  build(); g.built(); assert.ok(g.of(treant()), 'and after a rebuild it rests at home');
});
test('a guardian beaten away from its place kneels there without closing the way, then walks home and stays', () => {
  const { g, save, treant, w } = stage(), e = treant(); e.hp = 0; e.x = -90; e.z = 20; save.bosses = ['home:treant']; w.position.x = -91; w.position.z = 21; g.sync();
  assert.ok(g.of(e)); assert.equal(w.obstacles.length, 0, 'the explorer can pass'); for (let i = 0; i < 100; i++) g.frame(.05); assert.equal(e.x, -90, 'on its knees at first');
  for (let i = 0; i < 260; i++) g.frame(.05); assert.deepEqual([e.x, e.z], [-98, 9]); assert.equal(w.obstacles.length, 1); assert.equal(g.calm.get(e), 1);
});
test('the feast finds free ground before the hand, and leaves the things of the player alone', () => {
  assert.deepEqual(feastSpot([{ x: 0, z: 0, r: 1.6 }]), { x: 0, z: 4.5 });
  const beds = [-3, 0, 3].map(x => ({ x, z: 5, r: 1 })), at = feastSpot(beds); for (const b of beds) assert.ok(Math.abs(b.x - at.x) > 3.7 + .7 || Math.abs(b.z - at.z) > 1.7 + .7);
});
test('slow crops are warmed when the pot waits for them: only what it lacks, and not for ever', () => {
  const s = M.newGame(), now = 5_000_000; s.tale = { v: 1, done: D.DEEDS.slice(0, D.DEEDS.findIndex(d => d.id === 'c2.cake')).map(d => d.id), seen: [], notes: [], choices: {}, settled: [], hurt: {} }; assert.equal(D.currentDeed(s)?.id, 'c2.cake');
  const beds = (n: number, grow: number) => { s.plots.length = 0; for (let i = 0; i < 9; i++) s.plots.push(i < n ? { crop: 'star', plantedAt: now - 1000 * i, growDuration: grow } as M.Plot : { crop: null, plantedAt: 0 } as M.Plot); };
  beds(2, 800_000); assert.deepEqual(D.warmBeds(s, 0, now), [], 'there are beds to plant first');
  beds(9, 800_000); assert.equal(D.soonRipe(s, now), 0); assert.deepEqual(D.warmBeds(s, 1, now), [8, 7], 'the two that were nearest'); assert.equal(D.soonRipe(s, now), 2); assert.deepEqual(D.warmBeds(s, 1, now), []);
  assert.ok(M.cropProgress(s.plots[8], now + 20_000) >= 1); assert.ok(M.cropProgress(s.plots[6], now + 20_000) < .1);
  for (let i = 0; i < 9; i++) { beds(9, 800_000); D.warmBeds(s, 0, now); } beds(9, 800_000); assert.deepEqual(D.warmBeds(s, 0, now), [], 'three times a meal');
  s.tale.done.push('c2.cake'); beds(9, 800_000); assert.deepEqual(D.warmBeds(s, 0, now), []);
});
test('every day has its own line, in turn', () => {
  const day = today(new Date(2026, 11, 26, 0, 5)); assert.equal(today(new Date(2026, 11, 26, 23, 55)), day); assert.equal(today(new Date(2026, 11, 27, 0, 5)), day + 1);
  for (const who of ['pepper', 'sprout', 'clover'] as const) { const week = [0, 1, 2, 3, 4, 5, 6].map(i => dayLine(who, day + i)); assert.equal(new Set(week).size, 7, who); }
});
test('a calm guardian shuts its eyes and lies still; an awake one looks at you', async () => {
  const kit = await realCreatures(), at = new Vector3(), CUE = { dt: 1 / 60, time: 0, seed: 1, windup: 0, strike: 0, charge: false, stun: false, broken: 0, calm: 0, hurt: 0, weak: false, angry: false, aim: 0, away: 5, air: 0, spent: false } as Cue;
  for (const type of ['treant', 'bear', 'croc', 'mushking']) {
    const open = (calm: number) => { const root = creatureArt(type, kit)!, rig = moverOf(root)!.rig, eye = rig.shape.names.indexOf('eye_l'), sizes: number[] = []; assert.ok(eye >= 0, type); for (let k = 0; k < 240; k++) { moverOf(root)!.pose(root, 0, 0, { ...CUE, calm, time: k / 60 }); rig.finish(root); if (k > 60) sizes.push(at.setFromMatrixColumn(rig.matrixOf(eye, M4), 1).length()); } return Math.max(...sizes); };
    // Every corner of the sleeper, by the bone that holds it most: none under the ground, and lower than it stood.
    const root = creatureArt(type, kit)!, rig = moverOf(root)!.rig, g = kit.parts(type)![0].geometry, p = g.getAttribute('position'), bone = g.getAttribute('skinIndex'), reach = (calm: number) => { for (let k = 0; k < 60; k++) { moverOf(root)!.pose(root, 0, 0, { ...CUE, calm, time: k / 60 }); rig.finish(root); } let low = 9, high = -9; for (let i = 0; i < p.count; i++) { at.fromBufferAttribute(p as BufferAttribute, i).applyMatrix4(rig.matrixOf(bone.getX(i), M4)); low = Math.min(low, at.y); high = Math.max(high, at.y); } return { low, high }; };
    const up = reach(0), down = reach(1); assert.ok(down.low > -.3, `${type} sinks to ${down.low.toFixed(2)} m`); assert.ok(down.high < up.high - .1, `${type} lies down: ${up.high.toFixed(2)} to ${down.high.toFixed(2)} m`);
    assert.ok(open(1) < .3 && open(0) > .8, `${type}: ${open(1).toFixed(2)} asleep, ${open(0).toFixed(2)} awake`);
  }
});
test('online every guardian is the boss it was', () => {
  const { g, save, treant, w, at } = stage(); save.bosses = ['home:treant']; g.sync(1); assert.ok(g.of(treant())); at.online = true; g.sync(); assert.equal(treant().kind, 'enemy'); assert.ok(w.enemies.includes(treant()));
});

// Pieces of main.ts, run for real (tests/support/main-harness.mjs).
const pieces = await mainHarness({ functions: ['questTarget', 'walkToQuest', 'checkDefeat'], variables: ['dying'] });
test('the tracker walks to the deed; without the story it walks to the old step', () => {
  const calls: unknown[] = [], bed = { kind: 'plot', x: 9, z: 0, radius: 1, index: 0 }, spot = { kind: 'story', x: -68, z: -24, radius: 3 };
  const state = M.newGame(), world: Record<string, unknown> = { planet: 'home', state, enemies: [], entities: [bed], position: { x: 0, z: 0 }, select: (e: unknown) => calls.push(['select', e]) };
  const ctx = pieces.context({ started: true, visiting: null, state, world, fightNear: () => false, setGuideOff: () => {}, tone: () => {}, closeDialog: () => calls.push('close'), go: (kind: string) => calls.push(['go', kind]), questWalk: { start: (e: unknown, s?: true) => calls.push(['walk', e, s]) } });
  assert.equal(ctx.questTarget().place, 'plot', 'the old step');
  world.story = { target: (walk?: true) => (calls.push(['asked', walk]), { place: 'story', target: spot, label: 'Camp', spot: true }) };
  assert.equal(ctx.walkToQuest(), true); assert.deepEqual(calls, [['asked', true], 'close', ['walk', spot, true]]);
  world.story = { target: () => null }; assert.equal(ctx.questTarget(), null, 'nothing to walk to: the old step does not take over'); assert.equal(ctx.walkToQuest(), false, 'the Journal opens then');
});
test('a fall tells the story before the save and the world change', () => {
  const order: string[] = [], state = M.newGame(); state.hp = 0;
  const ctx = pieces.context({ started: true, state, dungeonApi: null, ctfApi: null, rescueApi: null, actionHandler: null, world: { position: { x: 0, z: 0 }, story: { fell: () => order.push('story') }, refreshPlayer() {} }, endFishing() {}, resetCombat() {}, change: () => { order.push('die'); }, rebuildHomePresentation: () => order.push('build'), deathDialog: () => order.push('card') });
  assert.equal(ctx.checkDefeat(), true); assert.deepEqual(order, ['story', 'die', 'build', 'card']);
});
