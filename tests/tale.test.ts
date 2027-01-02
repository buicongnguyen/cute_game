// The story's rules (docs/REDESIGN.md): warm places, the save's story record, deeds, scenes and guardians.
import { mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as M from '../src/model.ts';
import { applyGameAction } from '../src/actions.ts';
import { claimProgress, progressEntries } from '../src/progression.ts';
import { SaveGuard, SUPPORTED_CONTENT, isNewerSave } from '../src/save-guard.ts';
import { parseTale } from '../src/tale-save.ts';
import { isWarm, warmPlaces, guardianSettled, REGIONS, GUARDIANS } from '../src/warmth.ts';
import * as D from '../src/story/deeds.ts';
import * as G from '../src/story/guardians.ts';
import * as S from '../src/story/scenes.ts';
import * as L from '../src/story/lines.ts';
import { DAY_LINES } from '../src/story/days.ts';
import { WELCOME_ENERGY, cageState, rescue } from '../src/friends.ts';
import { ENEMY_TYPES } from '../src/enemy-types.ts';
import { BOOK } from '../src/story/book.ts';
import VI from '../src/features-vi/story.ts';
import VI_AWAY from '../src/features-vi/story-away.ts';
import { VI_PACK } from '../src/locales/vi-pack.ts';

const raw = (name: string) => readFileSync(new URL(`../promo/${name}.json`, import.meta.url), 'utf8');
/** An old save; its tree is fed already (the deeds of the land have a test of their own), except in `bare`. */
/** Read at the time it was saved: stamps ahead of the clock are pulled back (farm.ts notAfter). */
const then = <T>(name: string, run: () => T) => { mock.timers.enable({ apis: ['Date'], now: JSON.parse(raw(name)).savedAt }); try { return run(); } finally { mock.timers.reset(); } };
const bare = (name: string) => then(name, () => M.parseSave(raw(name))!);
const load = (name: string) => { const s = bare(name); if (name !== 'save-new') s.land = { forest: { n: 2, f: 0, t: 0 } }; return s; };
const again = (s: M.SaveState) => M.parseSave(JSON.stringify(s))!;
const host: D.TaleHost = { gainXp: (s, n) => M.gainXp(s, n), xpNeeded: M.xpNeeded, give: (s, id, n) => M.stowItem(s, id, n) };
const AWAY = D.DEEDS.filter(d => d.planet || d.id === 'p.soot').map(d => d.id);
/** Opens the story with the soot and the planets behind it: they have tests of their own (the whole way, below, and story-away.test.ts). */
const open = (s: M.SaveState, kept: string | null = null) => {
  const changed = D.openTale(s, kept), done = new Set([...s.tale!.done, ...AWAY]); s.tale!.done = D.DEEDS.filter(d => done.has(d.id)).map(d => d.id);
  for (const x of S.SCENES) if (AWAY.includes(x.deed) && !s.tale!.seen.includes(x.id)) s.tale!.seen.push(x.id);
  return changed;
};
const step = (s: M.SaveState) => D.advance(s, host).map(x => x.deed.id);
const current = (s: M.SaveState) => D.currentDeed(s)?.id ?? null;
const crops = (s: M.SaveState) => ['carrot', 'radish'].map(id => ({ id, count: M.pantry(s, id) })).filter(x => x.count);
const cook = (s: M.SaveState) => D.makeMeal(s, crops(s), (id, n) => M.usePantry(s, id, n));
const solo = { online: false };

test('warm places: a new game is cold, the mid save has a warm village, the late saves are warm where they earned it', () => {
  assert.deepEqual(warmPlaces(load('save-new')), { village: false, forest: false, canyon: false, swamp: false, meadow: false });
  assert.deepEqual(warmPlaces(load('save-mid')), { village: true, forest: false, canyon: false, swamp: false, meadow: false });
  assert.deepEqual(warmPlaces(load('save-late')), { village: true, forest: true, canyon: true, swamp: true, meadow: true });
  // No list of beaten bosses and story step 0: the friends at home are the proof.
  assert.deepEqual(warmPlaces(load('save')), { village: true, forest: true, canyon: true, swamp: false, meadow: false });
});
test('the first harvest warms the village, each guardian its own region, and story step 21 everything', () => {
  const s = M.newGame(); s.counters.harvests = 1; assert.equal(isWarm(s, 'village'), true);
  for (const r of REGIONS) { const x = M.newGame(); x.bosses = [`home:${GUARDIANS[r].boss}`]; assert.deepEqual(REGIONS.filter(q => isWarm(x, q)), [r]); }
  const toy = M.newGame(); toy.bosses = ['toy:treant']; assert.equal(isWarm(toy, 'forest'), false);
  s.progression.story.index = 20; assert.equal(isWarm(s, 'swamp'), false); s.progression.story.index = 21; assert.equal(isWarm(s, 'swamp'), true);
});

test('save content 4: old saves are read and written as 4, and a build that knows only 3 must not write over them', () => {
  assert.equal(SUPPORTED_CONTENT, 4);
  for (const name of ['save-new', 'save-mid', 'save-late', 'save']) {
    assert.match(raw(name), /"contentVersion":3/, 'the file is a save from before the story');
    const s = load(name), old = JSON.parse(raw(name)); assert.equal(s.contentVersion, 4); assert.equal(s.tale, undefined);
    D.openTale(s); const back = then(name, () => again(s)); assert.deepEqual(back, s, name + ': nothing is lost on the way through the store');
    for (const key of ['bag', 'chest', 'plots', 'decorations', 'friends', 'energy', 'level', 'progression', 'quest', 'counters', 'placeFlags'] as const) assert.deepEqual(back[key], load(name)[key], `${name}: ${key}`);
    assert.equal(back.level, old.level); assert.equal(back.energy, old.energy);
  }
  const data = new Map([['k', JSON.stringify(M.newGame())]]), store = { get length() { return data.size; }, key: () => null, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: () => {} };
  const guard = new SaveGuard(store); assert.equal(guard.load('k', M.parseSave).status, 'ok', 'this build reads its own');
  assert.equal(isNewerSave(JSON.stringify({ ...M.newGame(), contentVersion: 5 })), true);
});
test('the story record survives the server and actions, and a reset starts it again', () => {
  const s = M.newGame(); s.tale!.choices.ending = 'soothe'; s.tale!.hurt.treant = .4; s.tale!.done = ['p.ember', 'c9.future'];
  applyGameAction(s, { type: 'settings', payload: { name: 'Mia' } });
  assert.deepEqual(again(s).tale, s.tale); assert.ok(again(s).tale!.done.includes('c9.future'), 'a deed of a later chapter is kept');
  applyGameAction(s, { type: 'reset' }); assert.deepEqual(s.tale!.done, []);
});
test('a corrupt story record is filled again from the save and never breaks it', () => {
  for (const tale of [7, 'x', [], null, {}, { done: 'all' }, { v: 1, seen: ['a'] }]) {
    const s = M.parseSave(JSON.stringify({ ...load('save-late'), tale }))!; assert.ok(s, JSON.stringify(tale)); assert.equal(s.tale, undefined);
    open(s); assert.equal(current(s), 'f.feast');
  }
  assert.deepEqual(parseTale({ done: ['p.ember', 'p.ember', 5, '<b>'], seen: 3, choices: { a: 'b', c: 4 }, settled: null, hurt: { treant: .5, bear: 9, croc: 'x' } }), { v: 1, done: ['p.ember'], seen: [], notes: [], choices: { a: 'b' }, settled: [], hurt: { treant: .5 } });
});

test('old saves are filled once, unpaid, and go on where their story stands', () => {
  const at = (name: string) => { const s = load(name), energy = s.energy, changed = open(s); assert.equal(s.energy, energy, 'filling pays nothing'); assert.equal(D.openTale(s), false, 'only once'); return { s, changed }; };
  const fresh = at('save-new'); assert.equal(fresh.changed, false); assert.equal(current(fresh.s), 'p.ember');
  const mid = at('save-mid'); assert.equal(mid.changed, true); assert.equal(current(mid.s), 'c1.pepper'); assert.deepEqual(step(mid.s), []);
  const late = at('save-late'); assert.equal(current(late.s), 'f.feast'); assert.deepEqual(late.s.tale!.settled, ['treant', 'bear']);
  const other = at('save'); assert.equal(current(other.s), 's.croc');
  for (const { s } of [mid, late, other]) assert.deepEqual(S.owedScenes(s, current(s), true).filter(id => id !== 'changed' && !['theft', 'feast-ready', 'swamp-cold', 'come-see'].includes(id)), [], 'no scene for things long done');
});
test('the Treant beaten but Sprout still caged: only the way home is left, long ago or just now', () => {
  for (const level of [8, 40]) {
    const s = load('save-mid'); s.level = level; s.bosses = ['home:treant']; open(s);
    assert.equal(current(s), 'c1.home'); assert.equal(isWarm(s, 'forest'), true); assert.equal(cageState(s, 'sprout'), 'open');
    assert.deepEqual(D.deedTarget(s, D.currentDeed(s)!), { kind: 'cage', id: 'sprout', x: -98, z: 11 });
    assert.equal(G.guardianMode(s, 'treant', solo), 'calm');
    rescue(s, 'sprout'); assert.deepEqual(step(s), []); assert.equal(D.deedTarget(s, D.currentDeed(s)!).kind, 'place');
    s.friends!.find(f => f.id === 'sprout')!.home = true; assert.deepEqual(step(s), ['c1.home']); assert.equal(current(s), 'c2.pepper');
  }
});
test('story step 21 without Sprout: the lands are warm, she still has to be brought home, and the Treant is still a fight', () => {
  const s = load('save-mid'); s.progression.story.index = 21; open(s);
  assert.equal(isWarm(s, 'forest'), true); assert.equal(current(s), 'c1.treant'); assert.equal(G.guardianMode(s, 'treant', solo), 'cold');
  assert.equal(cageState(s, 'sprout'), 'locked');
});
test('an unclaimed old story reward is still there and still pays', () => {
  const s = load('save-mid'); s.bosses = ['home:treant']; s.progression.story.progress = 1; open(s); step(s);
  const back = again(s), entry = progressEntries(back, 'story')[0]; assert.equal(entry.complete, true);
  const energy = back.energy; assert.ok(claimProgress(back, 'story', entry.id)); assert.ok(back.energy > energy); assert.equal(back.progression.story.index, 13);
});

test('a new game from the first harvest to the morning', () => {
  D.landingLevels(id => M.PLANETS[id].level);
  try {
    const s = M.newGame(); let scenes: string[] = [];
    const next = () => { const r = D.advance(s, host); scenes.push(...S.scenesAfter(r, current(s))); return r.map(x => x.deed.id); }, note = (...x: string[]) => { s.tale!.notes.push(...x); }, target = () => D.deedTarget(s, D.currentDeed(s)!).kind;
    /** Plays the deeds of one planet, the pointer checked at each. */
    const away = (planet: M.PlanetId, ...ids: string[]) => {
      for (const id of ids) {
        const d = D.currentDeed(s)!, f = d.finish; assert.equal(d.id, id); assert.equal(d.planet, planet);
        if ('fly' in f) { assert.equal(target(), 'rocket'); s.planet = planet; }
        else if ('find' in f) { assert.equal(target(), 'page'); note(f.find); }
        else if ('beat' in f) { assert.equal(target(), 'foe'); note(D.beaten('home', f.beat)); assert.deepEqual(next(), [], 'only on its own planet'); note(D.beaten(planet, f.beat)); }
        else if ('catch' in f) { assert.equal(target(), 'nib'); note('caught:1', 'caught:2'); assert.equal(D.trackerView(s).count, '2/3'); note('caught:3'); }
        else if ('meet' in f) { assert.equal(target(), f.meet); note('meet:' + f.meet); }
        assert.deepEqual(next(), [id]);
      }
      assert.equal(target(), 'rocket', 'on to the next place, or home'); s.planet = 'home';
    };
    assert.equal(D.trackerView(s).count, '0/1'); assert.deepEqual(next(), []);
    s.counters.harvests = 1; const energy = s.energy; assert.deepEqual(next(), ['p.ember']); assert.equal(s.energy, energy + 40); assert.deepEqual(next(), [], 'paid once');
    s.gear.weapon = 'sword_wood'; assert.deepEqual(next(), ['p.weapon']); s.counters.kills = 3; assert.deepEqual(next(), ['p.gate']);
    assert.equal(current(s), 'p.soot'); assert.equal(target(), 'page'); note('page-1'); assert.deepEqual(next(), ['p.soot']);
    assert.equal(current(s), 'l.plant'); s.land = { canyon: { n: 1, f: 0, t: 0 } }; assert.deepEqual(next(), ['l.plant']);
    assert.equal(D.talk(s, 'sprout'), false); assert.equal(D.talk(s, 'pepper'), true); assert.deepEqual(next(), ['c1.pepper']);
    assert.equal(`${D.trackerView(s).count} ${D.trackerView(s).goal}`, '0/1 Find Sprout');
    assert.equal(D.visit(s, 0, 0), null); assert.equal(D.visit(s, -66, -22), 'wood-camp'); assert.equal(D.visit(s, -66, -22), null); assert.deepEqual(next(), ['c1.camp']);
    s.attackUp = 6; s.healthUp = 3; assert.equal(D.trackerView(s).count, '9/10'); s.healthUp = 4; assert.deepEqual(next(), ['c1.strong']);
    s.bag.carrot = 2; assert.equal(D.trackerView(s, 2).count, '2/3'); assert.equal(cook(s), null); assert.equal(s.bag.carrot, 2, 'too few crops: nothing is taken');
    s.chest.radish = 4; assert.equal(cook(s), 'soup'); assert.equal(s.bag.carrot, undefined); assert.equal(s.chest.radish, 3); assert.deepEqual(next(), ['c1.soup']); assert.equal(cook(s), null);
    M.grantDefeat(s, 'treant', 10, true, () => .5); assert.deepEqual(next(), ['c1.treant']); rescue(s, 'sprout'); s.friends!.at(-1)!.home = true; assert.deepEqual(next(), ['c1.home']);
    assert.equal(D.trackerView(s).goal, 'Feed the tree'); s.land!.canyon!.n = 2; s.level = 1; assert.deepEqual(next(), ['l.grow']);
    assert.equal(current(s), 'c2.pepper', 'no house is asked for while no tree is big enough, and no planet that is too hard yet'); s.land!.canyon!.n = 4; assert.equal(D.trackerView(s).goal, 'Build a treehouse'); assert.equal(target(), 'tree'); s.land!.canyon!.h = { v: 0, d: 0 };
    s.level = 25; assert.deepEqual(next(), ['l.home']); away('toy', 't1.fly', 't1.page', 't1.nib', 't1.robot'); s.level = 5;
    D.talk(s, 'pepper'); next(); D.visit(s, 60, -38); next(); assert.equal(cook(s), 'honeycake'); next(); assert.equal(D.trackerView(s).count, '10/25'); s.defenseUp = 15; assert.deepEqual(next(), ['c2.strong']); M.grantDefeat(s, 'bear', 10, true, () => .5); next(); rescue(s, 'clover'); s.friends!.at(-1)!.home = true; s.level = 25; next();
    away('candy', 'k1.fly', 'k1.page', 'k1.cake', 'k1.nib');
    assert.equal(current(s), 's.croc'); M.grantDefeat(s, 'mushking', 10, true, () => .5); assert.deepEqual(next(), ['s.mushking'], 'the side guardians in any order');
    M.grantDefeat(s, 'croc', 10, true, () => .5); next(); assert.equal(D.landsWarm(s), 4); away('jungle', 'j1.fly', 'j1.page', 'j1.gorilla'); away('ice', 'i1.fly', 'i1.page', 'i1.yeti');
    assert.equal(D.trackerView(s).title, 'The feast'); D.talk(s, 'pepper'); assert.deepEqual(next(), ['f.feast']);
    away('ocean', 'o1.fly', 'o1.page', 'o1.leviathan'); away('lava', 'v1.fly', 'v1.page', 'v1.golem'); away('cloud', 'w1.fly', 'w1.page', 'w1.phoenix'); away('shadow', 'd1.fly', 'd1.wick', 'd1.lord');
    assert.equal(current(s), 'm.light'); assert.equal(target(), 'hand'); note('light'); assert.deepEqual(next(), ['m.light']); assert.equal(D.trackerView(s).title, D.ENDING.title); assert.equal(current(s), null);
    const told = new Set(scenes), silent = S.SCENES.filter(x => (x.on === 'deed' || x.on === 'done') && !told.has(x.id)).map(x => x.id);
    assert.deepEqual(silent, ['theft', 'ember-out', 'meadow-cold'], 'every scene but the opening, which owedScenes gives, and the call to the meadow, which was warm already');
    assert.deepEqual(again(s).tale, s.tale);
  } finally { D.landingLevels(() => 1); }
});
test('whoever beats a guardian first is not sent back for the soup, and is paid for the skipped deeds once', () => {
  const s = load('save-mid'); open(s); s.bosses = ['home:treant'];
  const r = D.advance(s, host); assert.deepEqual(r.map(x => x.deed.id), ['c1.pepper', 'c1.camp', 'c1.strong', 'c1.soup', 'c1.treant']);
  assert.deepEqual(S.scenesAfter(r, current(s)), ['treant-calm'], 'only the last one speaks');
  s.bosses.push('home:bear'); assert.equal(step(s).at(-1), 'c2.bear'); assert.equal(current(s), 'c1.home', 'the first open deed stays on the tracker');
});
test('a save without Pepper is never stuck: the stone hand takes her place', () => {
  const s = load('save-mid'); s.friends = undefined; open(s); assert.equal(current(s), 'c1.pepper'); assert.equal(D.deedTarget(s, D.currentDeed(s)!).kind, 'hand');
  assert.equal(D.talk(s, 'hand'), true); assert.deepEqual(step(s), ['c1.pepper']);
});
test('a record lost to an old tab comes back from the copy, without what the save itself no longer shows', () => {
  const s = load('save-mid'); open(s); D.talk(s, 'pepper'); step(s); D.visit(s, -68, -24); step(s); s.tale!.seen.push('camp'); s.tale!.hurt.treant = .4; s.tale!.choices.a = 'b';
  const back = load('save-mid'); assert.equal(open(back, D.keepTale(s)), false, 'no "what changed" again'); assert.equal(back.energy, load('save-mid').energy, 'nothing is paid twice');
  assert.equal(current(back), 'c1.strong'); assert.deepEqual({ ...back.tale, done: [...back.tale!.done].sort() }, { ...s.tale, done: [...s.tale!.done].sort() }); assert.deepEqual(step(back), []);
  // The Treant had been beaten and Sprout was home, and the old tab's save knows neither: the fight is open again, nothing is stuck.
  s.bosses = ['home:treant']; rescue(s, 'sprout'); s.friends!.at(-1)!.home = true; step(s);
  const lost = load('save-mid'); open(lost, D.keepTale(s)); assert.equal(current(lost), 'c1.treant'); assert.equal(G.guardianMode(lost, 'treant', solo), 'cold'); assert.equal(G.gifted(lost, 'treant'), true);
  for (const bad of ['{', 'null', '7', '{"tale":5}', D.keepTale({ ...s, name: 'Somebody else' })]) { const x = load('save-mid'); assert.equal(open(x, bad), true); assert.equal(current(x), 'c1.pepper'); }
  const fresh = load('save-new'); D.openTale(fresh, D.keepTale(s)); assert.deepEqual(fresh.tale!.done, []); assert.notEqual(D.taleKey('k'), 'k');
});
test('the land leads every save to its seed first, and holds nobody up', () => {
  for (const name of ['save-mid', 'save-late', 'save']) {
    const s = bare(name), energy = s.energy; open(s); assert.equal(current(s), 'l.plant', name); assert.deepEqual(D.deedTarget(s, D.currentDeed(s)!).kind, 'tree'); assert.deepEqual(step(s), []);
    s.land = { swamp: { n: 1, f: 0, t: 0 } }; assert.deepEqual(step(s), ['l.plant']); assert.equal(s.energy, energy + 80); assert.notEqual(current(s), 'l.plant');
  }
  const lazy = bare('save-mid'); open(lazy); assert.equal(D.talk(lazy, 'pepper'), true, 'Pepper talks to whoever leaves the seed alone'); assert.deepEqual(step(lazy), ['c1.pepper']); D.visit(lazy, -68, -24); step(lazy); lazy.attackUp = 99; step(lazy); assert.equal(D.mealWanted(lazy), 'soup');
  const late = bare('save-late'); open(late); assert.equal(D.talk(late, 'pepper'), true); assert.deepEqual(step(late), ['f.feast'], 'the feast does not wait for a tree');
});
test('the feast waits for everyone', () => {
  const s = load('save'); open(s); assert.equal(D.talk(s, 'pepper'), false); s.tale!.notes.push('talk:f.feast'); assert.deepEqual(step(s), []);
  s.bosses = ['home:croc', 'home:mushking']; assert.deepEqual(step(s), ['s.croc', 's.mushking', 'f.feast']);
});
test('rewards are small beside the welcome gift', () => {
  const all = D.DEEDS.reduce((n, d) => n + d.reward[0], 0); assert.ok(all < WELCOME_ENERGY * 1.1, `${all} for the whole story, twenty levels long`); assert.ok(D.DEEDS.every(d => d.reward[0] <= WELCOME_ENERGY * .15)); assert.ok(D.DEEDS.every(d => d.reward[1] <= .5));
  const s = load('save-late'); open(s); D.talk(s, 'pepper'); const xp = D.advance(s, host)[0].xp; assert.equal(xp, Math.round(M.xpNeeded(12) * .5), 'EXP is counted at level 12 at most');
});

test('guardians: only in solo play at home, easier with the gift, wounds stay, calm for good', () => {
  const s = M.newGame();
  for (const type of ['treant', 'bear', 'croc', 'mushking']) assert.ok(ENEMY_TYPES[type].boss && G.isGuardian(type));
  assert.equal(G.guardianMode(s, 'treant', { online: true }), 'wild'); assert.equal(G.guardianMode(s, 'treant', { online: false, mode: true }), 'wild'); assert.equal(G.guardianMode(s, 'titan_turtle', solo), 'wild'); assert.equal(G.guardianMode(s, 'mushroom', solo), 'wild');
  assert.equal(G.respawns('wild'), true); assert.equal(G.restingShare(s, 'treant', solo), 1);
  s.tale!.done.push('c1.soup', 'c2.cake'); assert.equal(G.restingShare(s, 'treant', solo), .85); assert.equal(G.restingShare(s, 'bear', solo), .7); assert.equal(G.restingShare(s, 'bear', { online: true }), 1);
  assert.equal(G.keepDamage(s, 'bear', .9, solo), false, 'never more health than before'); assert.equal(G.keepDamage(s, 'bear', .42, solo), true); assert.equal(G.restingShare(again(s), 'bear', solo), .42);
  assert.equal(G.keepDamage(s, 'bear', .5, solo), false); assert.equal(G.keepDamage(s, 'bear', .01, solo), true); assert.equal(G.restingShare(s, 'bear', solo), G.LEAST_LEFT);
  assert.equal(G.keepDamage(s, 'treant', .3, { online: true }), false); assert.equal(G.keepDamage(s, 'treant', 0, solo), false);
  s.bosses = ['home:bear']; step(s); assert.equal(s.tale!.hurt.bear, undefined); assert.equal(guardianSettled(s, 'bear'), true);
  assert.equal(G.guardianMode(s, 'bear', solo), 'calm'); assert.equal(G.respawns('calm'), false); assert.equal(G.guardianMode(s, 'bear', solo, true), 'rematch'); assert.equal(G.restingShare(s, 'bear', solo), 1);
  assert.equal(G.rematchReady(undefined, 5), true); assert.equal(G.rematchReady(1000, 90_999), false); assert.equal(G.rematchReady(1000, 91_000), true);
});

test('scenes: one at a time, never while busy, once per save, skippable', () => {
  const s = M.newGame(), q = new S.SceneQueue(() => s), over: string[] = []; q.onDone = id => over.push(id);
  assert.deepEqual(S.owedScenes(s, current(s), false), ['theft', 'ember-out']); q.add('ember-out'); // the film has a test of its own
  assert.equal(q.add('ember-out'), false, 'already in line'); q.add('first-coal'); q.add('sprout-home');
  assert.equal(q.tick(.1, true), null, 'a fight or a dialog'); const p = q.tick(.1, false)!; assert.equal(p.scene, 'ember-out'); assert.equal(p.lines.length, 1); assert.equal(q.tick(.1, false), p, 'the same object while nothing changes');
  assert.equal(q.tick(60, true), null); assert.equal(q.tick(.1, false), p, 'it goes on after the fight'); assert.deepEqual(s.tale!.seen, []);
  q.next(); assert.deepEqual(s.tale!.seen, ['ember-out']); assert.equal(q.tick(.1, false), null, 'a breath in between'); assert.equal(q.tick(1, false)!.scene, 'first-coal');
  q.say(['pepper', 'Hm.']); q.say(['pepper', 'Hm.']);
  for (let i = 0; i < 200 && q.playing === 'first-coal'; i++) q.tick(.1, false); assert.deepEqual(over, ['ember-out', 'first-coal'], 'it turns by itself after a while');
  q.tick(1, false); q.skip(); assert.deepEqual(over.at(-1), 'sprout-home'); assert.equal(q.tick(1, false)!.scene, null, 'a passing remark'); q.next(); assert.equal(q.busy, false, 'said once'); assert.deepEqual(s.tale!.seen, ['ember-out', 'first-coal', 'sprout-home']); assert.equal(q.add('sprout-home'), false, 'once per save');
  assert.equal(new S.SceneQueue(() => again(s)).add('ember-out'), false);
});
test('scenes: long ones have pages, a moment that passed is dropped, and a reload brings back what was cut short', () => {
  const s = M.newGame(), q = new S.SceneQueue(() => s); q.add('feast'); const one = q.tick(0, false)!; assert.equal(one.pages, 5, 'one speaker a page'); q.next(); const two = q.tick(0, false)!; assert.equal(two.page, 1); assert.notDeepEqual(two.lines, one.lines); for (let i = 1; i < 5; i++) { q.next(); q.tick(0, false); } assert.ok(s.tale!.seen.includes('feast'));
  q.add('get-strong'); q.tick(5, false); q.tick(1, false); assert.equal(q.playing, 'get-strong'); q.expire(); assert.equal(q.playing, 'get-strong'); s.tale!.done.push('c1.strong'); q.expire(); assert.equal(q.playing, null, 'its deed was finished under its words'); s.tale!.done = []; q.tick(5, false);
  q.add('fence'); s.tale!.done.push('p.ember', 'p.weapon', 'p.gate'); assert.equal(q.tick(5, false), null); assert.equal(q.tick(5, false), null);
  assert.deepEqual(S.owedScenes(s, 'c1.pepper', false), ['theft', 'dream', 'fence-saved', 'come-see'], 'whoever was past the first night sees it once');
  assert.deepEqual(S.owedScenes(load('save-mid'), 'c1.pepper', true), ['changed', 'come-see']);
});
test('a caged friend calls: the gift first, then never the same twice in a row', () => {
  for (const c of Object.values(L.CALLS)) {
    assert.equal(S.pickCall(c, 0, .9, true), c.gift); assert.notEqual(S.pickCall(c, 0, .9, false), c.gift);
    for (const share of [.9, .2]) for (let i = 1; i < 12; i++) assert.notEqual(S.pickCall(c, i, share, true), S.pickCall(c, i + 1, share, true));
  }
});

test('the story is complete data: ids, scenes and every word in both languages, at most 90 characters', () => {
  assert.equal(new Set(D.DEEDS.map(d => d.id)).size, D.DEEDS.length);
  assert.deepEqual(S.SCENES.map(x => x.id).concat('changed', 'dream').sort(), Object.keys(L.SCRIPT).sort(), 'every script has its moment');
  for (const x of S.SCENES) assert.ok(D.DEEDS.some(d => d.id === x.deed), x.id);
  const lines = [...Object.values(L.SCRIPT as L.Script).flatMap(x => x.flatMap(l => 'ask' in l ? l.options.map(o => o[1]) : [l[1]])), ...Object.values(L.CALLS).flatMap(c => [c.gift, ...c.any, ...c.low]), ...L.AFTER_DEFEAT, L.OLD_NEWS, ...Object.values(L.VISITS).flat(), ...Object.values(DAY_LINES).flat()];
  const texts = [...lines, L.REMATCH, D.ENDING.title, D.ENDING.reason, ...Object.values(L.SPEAKERS).filter(Boolean), ...Object.values(D.CHAPTER_NAMES), ...D.DEEDS.flatMap(d => [d.title, d.goal, d.reason])], pages = BOOK.flatMap(p => p.lines), table: Record<string, string> = { ...VI_PACK, ...VI, ...VI_AWAY };
  for (const text of new Set(texts)) {
    assert.ok(table[text], `no Vietnamese for "${text}"`); assert.ok(text.length <= 90, `${text.length}: ${text}`); assert.ok(table[text].length <= 90, `${table[text].length}: ${table[text]}`);
  }
  for (const text of pages) { assert.ok(table[text], `no Vietnamese for "${text}"`); assert.ok(text.length <= 150 && table[text].length <= 150, text); }
  for (const d of D.DEEDS) assert.ok(d.goal.length <= 17 && table[d.goal].length <= 15, `the tracker of a phone cuts "${d.goal}" / "${table[d.goal]}"`);
  // What the page itself says, and nothing dead in the table.
  const page = ['story/play.ts', 'story/stage.ts', 'story/cast.ts', 'story/talk-bar.ts', 'main.ts', 'action-prompt.ts', 'model.ts'].map(f => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8')).join('\n');
  for (const [, text] of page.slice(0, page.indexOf('import * as M')).matchAll(/'((?:[A-Z]|\p{Extended_Pictographic})[^'\\]*[a-z][^'\\]*)'/gu)) if (!/^(Enter|NumpadEnter|Space|KeyF|Escape|DEV)$/.test(text)) assert.ok(table[text], `no Vietnamese for "${text}"`);
  assert.deepEqual(Object.keys({ ...VI, ...VI_AWAY }).filter(k => !texts.includes(k) && !pages.includes(k) && !page.includes(k) && !page.includes(k.replaceAll("'", "\\'"))), [], 'no dead Vietnamese');
});
